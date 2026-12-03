# AI Core v2 — Dữ liệu: Postgres, Redis, đĩa

**Bản 0.1 · 03/12/2026.** Thuộc bộ [AI Core v2](README.md). Mọi thay đổi Postgres ở đây là **đề xuất, chưa có migration**.

Khi viết migration, theo các quy tắc sau:
- Quy tắc của v1: [v1 Dữ liệu §7](../ai-core/DATABASE_DESIGN.md#7-quy-tắc-khi-đổi-schema-ai-core).
- Bộ quy tắc thiết kế DB chung: [QUY_TAC_THIET_KE_DB.md](../../database-design/QUY_TAC_THIET_KE_DB.md).
- Theo kiểu expand → contract. Không sửa migration đã áp. Dùng `npm run db:dev|db:diff`, không dùng `prisma migrate dev`.

## 1. Postgres (đề xuất, chưa có migration)

Nguyên tắc v1 giữ nguyên:
- Postgres là nguồn thật (QA101).
- Bảng ở `app_private`, bật RLS, dùng role `talent_runtime`, không có DELETE.
- Dùng `version` + trigger.
- FK là `RESTRICT`.

### 1.1. Bảng mới `app_private.agent_threads`

Mỗi dòng là một thread Codex. Một hội thoại có thể có nhiều thread, vì mỗi ngày một thread và mỗi lần chuyển thread lại sinh thread mới.

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `conversation_id` | uuid NULL | FK `agent_conversations`; NULL với thread của tác vụ nền |
| `task_run_id` | uuid NULL | FK `ai_task_runs`; có ⇔ `kind='task'` |
| `talent_id` | uuid NULL | FK `talents` |
| `kind` | text | `daily` / `manager` / `task` |
| `pool` | text | `talent` / `manager` / `trends` |
| `codex_thread_id` | text | ID thread do app-server trả; UNIQUE |
| `day` | date NULL | Ngày JST; có ⇔ `kind='daily'` |
| `previous_thread_id` | uuid NULL | FK chính bảng: thread A khi chuyển sang B |
| `state` | text | `active` / `rolled` / `closed` |
| `context_manifest` | jsonb | Phiên bản prompt, hồ sơ, chỉ thị đã nạp (như `agent_runs.context_manifest` v1) |
| `summary` | text NULL | Tóm tắt phần cũ, làm sẵn từ mức 70% |
| `last_input_tokens`, `last_output_tokens` | int NULL | Của lượt cuối |
| `fill_ratio` | numeric(4,3) NULL | 0–1 |
| `rollover_pending` | boolean | mặc định false |
| `closed_at` | timestamptz NULL | Có ⇔ `state <> 'active'` |

Chỉ mục:
- `uq_agent_threads_daily (talent_id, day) WHERE kind='daily' AND state='active'`: mỗi Talent một thread ngày đang dùng.
- `(conversation_id) WHERE state='active'`.

**Mã phiên không lưu ở Postgres.** Mã chỉ nằm trong Redis (§2) và trong thread. Lưu mã ở DB sẽ biến bảng thành nơi lộ danh tính.

### 1.2. Bảng có sẵn: thay đổi

| Bảng | Thay đổi | Lý do |
|---|---|---|
| `agent_runs` | Thêm `thread_id uuid FK agent_threads`, `codex_turn_id text NULL`. `trace_id` không dùng nữa (giữ cột, NULL) | Biết lượt chạy trên thread nào |
| `agent_session_items` | CHECK `source` thêm `codex`; `item jsonb` lưu item Codex nguyên dạng; thêm `thread_id uuid NULL FK` | Dựng lại thread từ Postgres; hiển thị UI vẫn dùng `display_text` |
| `ai_task_runs` | Thêm `thread_id uuid NULL FK`. CHECK `task_key` thêm `task.thread_summary`, `task.escalation_detect` | Tác vụ chạy trên thread riêng |
| `public.ai_usage_events` | `request_ref` = `codex_turn_id`. Thêm `quota_remaining_percent numeric NULL`. `cost_amount` để NULL (gói cố định, không có giá theo lượt); `payer='adesso'` | Theo dõi hạn mức tuần thay vì tiền |
| `business_proposals` | CHECK `channel` thêm `talent`. CHECK `command_type` thêm `post.schedule_change`, `post.publish_now` | Thẻ xác nhận của Talent ([CONG_CU_VA_MA_PHIEN.md §4](CONG_CU_VA_MA_PHIEN.md#4-thẻ-xác-nhận-của-talent)) |
| `business_commands` | CHECK `command_type` thêm như trên, kèm các lệnh ghi của Talent (`draft.create`, `draft.revise`, `memory.note`…) khi module có | Lệnh trực tiếp mức 2 |
| `app_private.db_read_logs` (P-27, chưa áp) | Đổi `manager_id NOT NULL` thành `actor_kind` + `actor_user_id`, thêm `talent_id NULL`, `thread_id NULL`, `row_count int NULL` | Ghi nhật ký SQL của cả Talent ([CONG_CU_VA_MA_PHIEN.md §5](CONG_CU_VA_MA_PHIEN.md#5-đường-đọc-cổng-sql-của-worker)). P-27 chưa áp, nên sửa thẳng migration chưa áp đó |
| `domain_operations.kind`, `outbox_events.event_type` | Thêm `ai.thread.summarize` | Job tóm tắt ở làn nền |

Quyền `talent_runtime` trên `agent_threads`: SELECT, INSERT, UPDATE. Không có DELETE.

### 1.3. Giữ nguyên

`agent_conversations`, `idempotency_requests`, `mcp_grants` (MCP ChatGPT của Manager), `talent_profiles*`, `ai_instructions*`, `theme_suggestions`, `manager_view_logs`.

### 1.4. Retention

Theo v1 §6:
- Dữ liệu AI của Talent rút lui bị xóa sau 6 tháng, không khôi phục ([KS] 確認55/56). Thêm `agent_threads` vào manifest xóa.
- Thời hạn lưu `db_read_logs` hỏi khách (Q-AI-06 của v1).

## 2. Redis

| Khóa | Giá trị | TTL | Ai ghi / đọc |
|---|---|---|---|
| `aic:code:<mã>` | JSON `{actorKind, userId, talentId, managerId, conversationId, threadId, issuedAt}` | Talent: tới 23:59 JST; Manager: rảnh 2 giờ, tối đa 12 giờ | Bộ chạy ghi; cổng MCP đọc |
| `aic:thread-code:<threadId>` | mã | như trên | Bộ chạy: xóa mã khi chuyển thread |
| `aic:actor-codes:<userId>` | SET các mã | dài nhất trong các mã | Thu hồi hết khi rút lui hoặc gỡ quyền |
| `aic:thread-run:<threadId>` | `runId` | 10 phút | Bộ chạy ghi lúc gửi lượt; cổng đọc để gắn `run_id` |
| `aic:hot:<threadId>` | `procId` | rảnh 15 phút | Bảng nóng (bản chính nằm trong RAM bộ chạy; Redis dùng khi có nhiều worker) |
| `aic:quota:exhausted` | `resetsAt` | tới `resetsAt` | Bộ chạy ghi; API đọc để trả "tạm ngưng" ngay |
| `aic:quota:notified:<tuần>` | `80` / `100` | 8 ngày | Mỗi mức chỉ báo Manager một lần |
| `aic:code-reject:<procId>:<phút>` | đếm | 2 phút | Cảnh báo khi > 20 lần/phút |

BullMQ (`agent-interactive`, `ai-tasks`) và pub/sub SSE giữ như v1.

Cấu hình Redis:
- Bật lưu xuống đĩa (AOF), để giảm khả năng mất mã khi Redis khởi động lại. Mất mã vẫn không sao: chỉ làm lời gọi bị từ chối cho tới khi cấp mã mới.
- `maxmemory-policy noeviction` cho DB chứa mã phiên. Mã không được bị đẩy ra im lặng.

## 3. Đĩa VPS

| Đường dẫn (đề xuất) | Nội dung | Dọn |
|---|---|---|
| `/var/lib/talentos/codex/talent/` | `CODEX_HOME` nhóm Talent: `config.toml` (worker sinh lúc khởi động), `auth.json` (**[POC-05]** chép riêng hay dùng chung), file rollout. Nếu POC-05 cho thấy không dùng chung được thì chia thư mục con theo tiến trình (`talent/1`, `talent/2`…) | Bộ chạy xóa rollout sau 1–2 ngày; xóa ngay các thread của Talent rút lui |
| `/var/lib/talentos/codex/manager/` | `CODEX_HOME` nhóm Manager | Rollout của hội thoại đã đóng: sau 2 ngày |
| `/var/lib/talentos/codex/trends/` | `CODEX_HOME` tiến trình xu hướng | Sau 1 ngày |

- Quyền thư mục `0700`, chủ là user `talentos-worker`; container Codex chạy bằng đúng UID này, nên worker trên máy chủ xóa được file thread. Mỗi container chỉ mount thư mục của đúng nhóm mình ([RUNTIME_CODEX.md §2.1](RUNTIME_CODEX.md#21-container)); worker trên máy chủ dọn file trực tiếp.
- Không sao lưu file rollout: Postgres là nguồn thật. Có sao lưu `auth.json` hay không do khách quyết. Khi mất file, đăng nhập lại.
- Mã phiên nằm trong file rollout tới khi hết hạn. Xem [Bảo mật §1](BAO_MAT_VA_RUI_RO.md#1-tài-sản-và-mối-đe-dọa).
