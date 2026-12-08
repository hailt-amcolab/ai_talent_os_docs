# AI Core v2 — Dữ liệu: Postgres, Redis, đĩa

**Bản 0.2 · 08/12/2026** (bản 0.1 ngày 03/12 dựa trên bảng của v1). Thuộc bộ [AI Core v2](README.md).

## 1. Postgres

**Nguồn duy nhất cho thiết kế bảng là [`database-design/12_schema_hoan_chinh.md`](../../database-design/12_schema_hoan_chinh.md) §5** (từ điển từng cột: [`13_tu_dien_day_du.md`](../../database-design/13_tu_dien_day_du.md); quy tắc: [`QUY_TAC_THIET_KE_DB.md`](../../database-design/QUY_TAC_THIET_KE_DB.md)). Mục này chỉ nói AI Core v2 dùng bảng nào vào việc gì. Hai nơi khác nhau thì theo 12.

Nguyên tắc giữ nguyên: Postgres là nguồn thật (QA No.101); file thread trên đĩa VPS chỉ là bộ nhớ đệm (V2-ADR-04); bảng kỹ thuật ở `app_private`, bật RLS, role `talent_runtime`; FK `RESTRICT`; `version` + trigger.

### 1.1. Bảng v2 dùng

| Việc của v2 | Bảng (12) |
|---|---|
| Thread Codex: thread ngày của talent, hội thoại M-17 của manager, tác vụ nền; tóm tắt và chuyển thread (V2-ADR-03, V2-ADR-08) | `app_private.ai_conversations` (§5.2a; ID thread Codex ở `engine_ref`) |
| Lượt (turn) Codex, lease của worker, chống chạy trùng | `app_private.ai_runs` (§5.2) |
| Tin nhắn talent ↔ AIコーチ (phần 7 gói ngữ cảnh, dựng lại thread) | `public.coach_messages` (§5.1) |
| Tin nhắn manager ↔ AI ở M-17 | `public.manager_ai_messages` (§5.1c) |
| Tin tức trong ngày theo カテゴリー (lượt `daily_news`) | `public.daily_news` (§5.2c) |
| Token và hạn mức tuần của gói ChatGPT | `public.ai_usage_events` (§5.2b): `request_ref` = `engine_ref` của lượt (turn id), `quota_remaining_percent`, `cost_amount` để NULL |
| Thẻ xác nhận của talent (`post.schedule_change`, `post.publish_now`), đề xuất ở M-17 (ChatGPT qua `/mcp` không dùng bảng này) | `app_private.business_proposals` (§5.4): `channel` `talent_chat` / `manager_chat`, trạng thái `conflicted`, `decided_by_kind`/`decided_by_id` |
| Lệnh ghi trực tiếp của talent (mức 2: `draft_create`…) và biên nhận khi xác nhận đề xuất | `app_private.domain_operations` + `outbox_events` (khóa xác nhận `proposal.confirm:<id>`) |
| Nhật ký `sql_read` của talent, manager, ChatGPT | `app_private.db_read_logs` (§5.4) |
| Kết nối ChatGPT qua `/mcp` của từng Manager: lúc đồng ý, hạn, thu hồi (token OAuth nằm ở Supabase Auth và ChatGPT, không ở DB nghiệp vụ) | `app_private.mcp_grants` (§5.4); thiết kế OAuth: `chatgpt-mcp-spec/HUONG_DAN_TICH_HOP_VI.md` §5 |
| Chủ đề buổi sáng | `public.theme_suggestions` (§6.2) |
| Manager xem dữ liệu talent | `public.manager_view_logs` (đã có) |

### 1.2. Dữ liệu nằm trong file trên Supabase Storage

SQL không đọc được nội dung các file này. Worker nạp chúng vào gói ngữ cảnh lúc mở thread (phần 2), và gửi bản mới vào lượt kế tiếp khi `version` đổi. Cổng MCP có công cụ đọc file, chỉ cho phép `talents/<talent_id của mã phiên>/…` và `instructions/…` (12 §5.5).

| File | Nội dung | Con trỏ trong DB |
|---|---|---|
| `talents/<id>/profile/v<n>.json` | Thông tin talent (5 ô của M-08; thông tin ngoài 5 ô nhập qua M-17/ChatGPT nằm ở ô `profile`, QA No.92) | `talent_profiles.storage_path` |
| `instructions/…/v<n>.md`, `talents/<id>/instructions/…/v<n>.md` | Chỉ thị AI | `ai_instructions.storage_path` |
| `talents/<id>/memories.md` | Ghi nhớ của AI (`memory_note`: chỉ thêm, nhãn「AI の推測」) | Không |

### 1.3. Không dùng nữa

Bảng của v1 trong `apps/api` **không** dùng cho v2: `agent_conversations`, `agent_session_items`, `agent_runs`, `ai_task_runs`, `business_commands`, `idempotency_requests`. Đề xuất `agent_threads` của bản 0.1 nay là `ai_conversations` của 12 (đổi tên từ `ai_conversations` ngày 08/12/2026 để dùng chung với v1; ID thread Codex ở cột `engine_ref`).

**Không làm:** thu thập xu hướng trên toàn SNS: 要件定義書 (24/11) xếp「SNS 全体で流行しているものの収集」vào「機能を足す」(làm sau) (12 §12). Tin tức trong ngày cho 3 chủ đề thì có: bảng `daily_news` (12 §5.2c).

### 1.4. Đường đọc

Theo V2-ADR-07: AI đọc mọi bảng nghiệp vụ qua `sql_read` (cổng của worker → Supabase MCP chỉ đọc). DB không có view hay role riêng cho AI. Danh sách bảng cổng chặn: 12 §5.5.

### 1.5. Retention

- Xóa 6 tháng sau 利用終了 ([KS] 確認55/56, 12 §10): gồm `ai_conversations`, `ai_runs`, `coach_messages` của talent và thư mục `talents/<talent_id>/` trên Storage.
- Thời hạn giữ `db_read_logs`: hỏi khách (Q-AI-06).

## 2. Redis

| Khóa | Giá trị | TTL | Ai ghi / đọc |
|---|---|---|---|
| `aic:code:<mã>` | JSON `{actorKind, userId, talentId, managerId, threadId, issuedAt}` | Talent: tới 23:59 JST; Manager: rảnh 2 giờ, tối đa 12 giờ | Bộ chạy ghi; cổng MCP đọc |
| `aic:thread-code:<threadId>` | mã | như trên | Bộ chạy: xóa mã khi chuyển thread |
| `aic:actor-codes:<userId>` | SET các mã | dài nhất trong các mã | Thu hồi hết khi rút lui hoặc gỡ quyền |
| `aic:thread-run:<threadId>` | `runId` | 10 phút | Bộ chạy ghi lúc gửi lượt; cổng đọc để gắn `ai_run_id` |
| `aic:hot:<threadId>` | `procId` | rảnh 15 phút | Bảng nóng (bản chính nằm trong RAM bộ chạy; Redis dùng khi có nhiều worker) |
| `aic:quota:exhausted` | `resetsAt` | tới `resetsAt` | Bộ chạy ghi; API đọc để trả "tạm ngưng" ngay |
| `aic:quota:notified:<tuần>` | `80` / `100` | 8 ngày | Mỗi mức chỉ báo Manager một lần |
| `aic:code-reject:<procId>:<phút>` | đếm | 2 phút | Cảnh báo khi > 20 lần/phút |

Mã phiên **không** lưu ở Postgres: lưu ở DB sẽ biến bảng thành nơi lộ danh tính.

BullMQ (`agent-interactive`, `ai-tasks`) và pub/sub SSE giữ như v1; Redis chỉ chuyển ID, trạng thái thật ở Postgres (QUY_TAC §6).

Cấu hình Redis:
- Bật lưu xuống đĩa (AOF), để giảm khả năng mất mã khi Redis khởi động lại. Mất mã vẫn không sao: chỉ làm lời gọi bị từ chối cho tới khi cấp mã mới.
- `maxmemory-policy noeviction` cho DB chứa mã phiên. Mã không được bị đẩy ra im lặng.

## 3. Đĩa VPS

| Đường dẫn (đề xuất) | Nội dung | Dọn |
|---|---|---|
| `/var/lib/talentos/codex/talent/` | `CODEX_HOME` nhóm Talent: `config.toml` (worker sinh lúc khởi động), `auth.json` (**[POC-05]** chép riêng hay dùng chung), file rollout. Nếu POC-05 cho thấy không dùng chung được thì chia thư mục con theo tiến trình (`talent/1`, `talent/2`…) | Bộ chạy xóa rollout sau 1–2 ngày; xóa ngay các thread của Talent rút lui |
| `/var/lib/talentos/codex/manager/` | `CODEX_HOME` nhóm Manager | Rollout của hội thoại đã đóng: sau 2 ngày |
| `/var/lib/talentos/codex/news/` | `CODEX_HOME` tiến trình tìm tin | Sau 1 ngày |

- Quyền thư mục `0700`, chủ là user `talentos-worker`; container Codex chạy bằng đúng UID này, nên worker trên máy chủ xóa được file thread. Mỗi container chỉ mount thư mục của đúng nhóm mình ([RUNTIME_CODEX.md §2.1](RUNTIME_CODEX.md#21-container)).
- Không sao lưu file rollout: Postgres là nguồn thật. Có sao lưu `auth.json` hay không do khách quyết. Khi mất file, đăng nhập lại.
- Mã phiên nằm trong file rollout tới khi hết hạn. Xem [Bảo mật §1](BAO_MAT_VA_RUI_RO.md#1-tài-sản-và-mối-đe-dọa).
