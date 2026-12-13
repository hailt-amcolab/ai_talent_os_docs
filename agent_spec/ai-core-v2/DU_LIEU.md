# AI Core v2 — Dữ liệu: Postgres, Storage, Redis, đĩa

**Bản 1.0 · 13/12/2026.** Thuộc bộ [AI Core v2](README.md).

## 1. Postgres

**Nguồn duy nhất cho bảng, cột, ràng buộc là `database-design/12_schema_hoan_chinh.md`**; bảng đã có trong DB thật ở `database-design/05_data_dictionary.md`; quy tắc ở `database-design/QUY_TAC_THIET_KE_DB.md`. Mục này chỉ nói AI Core v2 dùng bảng nào, ghi gì, và những điểm cần thêm. Hai nơi khác nhau thì theo 12.

### 1.1. Bảng AI Core tạo migration

Theo 12 §5. Mỗi bảng tạo trong migration của Story dùng tới nó (QUY_TAC §9), đúng cột ở 12.

| Bảng (12) | AI Core ghi gì |
|---|---|
| `public.coach_messages` (§5.1) | Tin Talent (API), tin AI (worker), tin hệ thống của thẻ xác nhận |
| `public.coach_message_attachments` (§5.1b) | Đính kèm tin Talent (cần `media_assets`) |
| `public.manager_ai_messages` (§5.1c) | Tin M-17 |
| `app_private.ai_conversations` (§5.2a) | Mỗi thread một dòng; `engine_ref` = ID thread Codex |
| `app_private.ai_runs` (§5.2) | Mỗi lượt một dòng |
| `public.ai_usage_events` (§5.2b) | Mỗi lượt một dòng |
| `public.daily_news` (§5.2c) | Lượt `daily_news` |
| `app_private.business_proposals` (§5.4) | Thẻ xác nhận của Talent, đề xuất M-17 |
| `app_private.db_read_logs` (§5.4) | Mỗi lời gọi `sql_read` |
| `public.theme_suggestions` (§6.2) | Lượt `daily_themes`; `selected_at` do `theme_choose` |

`mcp_grants` do Story `/mcp` tạo (`chatgpt-mcp-spec`). `ai_instructions`, `talent_profiles` do Story M-15/M-16, M-08 tạo; AI Core chỉ đọc con trỏ và ghi qua lệnh của các màn đó khi xác nhận đề xuất.

### 1.2. Bảng của module khác mà AI Core đọc hoặc gọi lệnh

`talents`, `managers`, `categories`, `talent_category_memberships`, `talent_profiles`, `ai_instructions`, `follower_goals`, `follower_snapshots`, `posts`, `post_revisions`, `post_media`, `post_deliveries`, `post_metric_snapshots`, `media_assets`, `auto_post_periods`, `ng_words`, `post_ng_checks`, `video_generations`, `notifications`, `system_settings`, `activity_logs`, `manager_view_logs`, `domain_operations`, `outbox_events`. Bảng nào chưa có (Story chưa làm): phần gói ngữ cảnh tương ứng ghi `（なし）`, công cụ ghi tương ứng trả `FEATURE_NOT_READY`. AI Core **không** tạo trước bảng của module khác.

### 1.3. Giá trị CHECK cần thêm

| Bảng, cột | Giá trị AI Core dùng | Ghi chú |
|---|---|---|
| `domain_operations.operation_type` | `agent.chat_send`, `theme.choose`, `post.draft_create`, `post.draft_revise`, `autopost.set_theme`, `memory.append`, `proposal.prepare`, `proposal.confirm`, `proposal.reject`, `ai.task_enqueue` | 12 C-7 |
| `outbox_events.event_type` | `ai.task_requested`, `ai.notify` | 12 C-7 |
| `notifications.kind` | `coach_message`, `ai_quota_warning`, `ai_quota_exhausted`, `ai_unavailable` | 12 §9.3 |
| `activity_logs.action` (không có CHECK) | `ai.secret_blocked`, `ai.notify_skipped`, `ai_instruction.*`, `talent.profile_update` (của màn) | |

### 1.4. Đề xuất khác với 12 (ghi vào mục "Khác với 12" của Story)

| # | Thay đổi | Mức (12 §11) | Lý do |
|---|---|---|---|
| D-1 | `domain_operations.result_ref jsonb NULL`, CHECK `jsonb_typeof = 'object'`; chỉ ID và `version`. **Người dùng duyệt 13/12/2026; đã ghi vào 12 (C-14)** | A | Trả lại kết quả khi gọi lặp ([LOP_KIEM_SOAT_GHI.md §4](LOP_KIEM_SOAT_GHI.md#4-chống-chạy-lặp)) |
| D-2 | Danh sách chặn của `sql_read` theo quyết định 13/12/2026: chặn chung bảng xác thực và bảng bí mật ([CONG_CU_VA_MA_PHIEN.md §5.3.1](CONG_CU_VA_MA_PHIEN.md#531-luật-chung-mọi-kênh)); kênh Talent còn bị giới hạn ở danh sách cho phép và ẩn `talents.email`, `talents.birth_date` (§5.3.2). Khác 12 §5.5: thêm `password_lock_state`, `push_subscriptions`; **bỏ chặn** `storage` và `db_read_logs`. **Người dùng duyệt 13/12/2026; đã ghi vào 12 §5.5** | A | Quyết định của người dùng; QUY_TAC §5 |
| D-5 | `db_read_logs`: giữ 7 ngày. Migration cấp `GRANT DELETE ON app_private.db_read_logs TO talent_runtime` (role runtime đang dùng chung), chỉ bảng này. **Người dùng chốt 13/12/2026; đã ghi vào 12 §5.4** | B | Ngoại lệ của quy tắc +log (runtime chỉ SELECT, INSERT) |
| D-6 | `business_proposals.expires_at` cho phép NULL (đề xuất của Manager không hết hạn theo giờ). **Người dùng chốt 13/12/2026; đã ghi vào 12 §5.4** | A | [LOP_KIEM_SOAT_GHI.md §5.2.1](LOP_KIEM_SOAT_GHI.md#521-đề-xuất-của-manager-khi-dữ-liệu-đã-đổi) |
| D-3 | Index `ai_runs (state, lease_until) WHERE state = 'running'` cho job dọn lease; `ai_runs (conversation_id, created_at)` | A | Truy vấn thật |
| D-4 | `ai_conversations.kind='task'` cho mọi tác vụ nền, kể cả `daily_news` (không có `talent_id`/`manager_id`) | A | 12 §5.2a đã cho `task`; ghi rõ cả hai NULL |

### 1.5. Máy trạng thái

`ai_runs.state`:

```mermaid
stateDiagram-v2
  [*] --> pending: API / lịch chạy / module
  pending --> running: worker claim (lease)
  running --> succeeded: lượt xong, kết quả đã ghi
  running --> failed: lỗi xác định (TIMEOUT, QUOTA_EXHAUSTED, CANCELLED, TASK_OUTPUT_INVALID…)
  running --> pending: CODEX_PROCESS_EXITED, chưa có lệnh ghi, còn lượt thử lại
  running --> unknown: lease hết hạn quá 2 phút
  pending --> failed: hết hạn mức quá 7 ngày, hoặc người dùng hủy trước khi chạy
```

`ai_conversations.state`: `active` → `rolled` (chuyển thread) / `closed` (sang ngày, Manager mở hội thoại mới, tác vụ xong).

`business_proposals.state`: `pending` → `confirmed` / `rejected` / `expired` / `conflicted`. Không có đường quay lại `pending`. Đề xuất của Manager không vào `conflicted`: dữ liệu đã đổi thì vẫn `pending` để Manager quyết (`PROPOSAL_STALE`).

### 1.6. Xóa dữ liệu

- 6 tháng sau 利用終了 (12 §10, [KS] 確認55/56): job xóa của module tài khoản xóa `coach_messages`, `coach_message_attachments`, `ai_usage_events` (của Talent), `ai_runs`, `ai_conversations`, `theme_suggestions`, `business_proposals` (actor là Talent), `db_read_logs` (theo `talent_id`) của Talent đó, theo thứ tự con → cha (FK RESTRICT), và thư mục `talents/<talent_id>/` trên Storage. AI Core cung cấp hàm `purgeTalentAiData(tx, talentId)` để module đó gọi.
- Lúc Talent chuyển 利用終了: AI Core thu hồi mã phiên ([CONG_CU_VA_MA_PHIEN.md §1.3](CONG_CU_VA_MA_PHIEN.md#13-vòng-đời)) và xóa file thread của Talent trên đĩa.
- `daily_news`: **không xóa** (người dùng chốt 13/12/2026). Mỗi ngày một dòng cho mỗi カテゴリー (danh mục) và một dòng chung, nên bảng tăng chậm.
- `db_read_logs`: giữ **7 ngày** (người dùng chốt 13/12/2026). Job mỗi ngày lúc 03:00 xóa dòng có `created_at < now() - DB_READ_LOG_RETENTION_DAYS`, theo lô 5.000 dòng. Job chạy bằng kết nối runtime thường: role `talent_runtime` được cấp DELETE trên **đúng bảng này** (D-5, ngoại lệ của quy tắc +log). Hệ quả chấp nhận: ai chiếm được API hoặc worker có thể xóa nhật ký đọc SQL; các bảng +log khác vẫn không xóa được.

## 2. Storage

Bucket riêng tư `STORAGE_BUCKET`. API và worker đọc/ghi bằng khóa phía máy chủ; trình duyệt và container Codex không có khóa.

| Đường dẫn | Nội dung | Con trỏ | AI Core |
|---|---|---|---|
| `talents/<id>/profile/v<n>.json` | 5 ô hồ sơ + `schema_version` (12 §4.4) | `talent_profiles.storage_path` | Đọc; ghi khi xác nhận đề xuất M-17 |
| `instructions/global/v<n>.md`, `instructions/categories/<cid>/v<n>.md`, `talents/<id>/instructions/v<n>.md` | Chỉ thị AI (12 §5.3) | `ai_instructions.storage_path` | Đọc bản `is_enabled`; ghi khi xác nhận |
| `talents/<id>/memories.md` | Ghi nhớ (12 §10) | không | Đọc; thêm dòng bằng `memory_note` |

Ghi file: đường dẫn mới mỗi bản, không ghi đè (trừ `memories.md`: tải về, thêm dòng, tải lên, dưới khóa advisory theo `talent_id`).

## 3. Redis

Một Redis, `maxmemory-policy noeviction`, bật AOF ([VAN_HANH.md §6](VAN_HANH.md#6-redis)).

| Khóa | Giá trị | TTL | Ghi / đọc |
|---|---|---|---|
| `aic:code:<mã>` | JSON ([CONG_CU_VA_MA_PHIEN.md §1.3](CONG_CU_VA_MA_PHIEN.md#13-vòng-đời)) | Talent: tới 00:05 JST hôm sau; Manager: rảnh 2 giờ, tối đa 12 giờ | worker / cổng MCP |
| `aic:thread-code:<threadRef>` | mã | như mã | worker |
| `aic:actor-codes:<userId>` | SET mã | ≥ mã dài hạn nhất | worker, API (thu hồi) |
| `aic:thread-run:<threadRef>` | `runId` | 10 phút | worker / cổng MCP |
| `aic:run-events:<runId>` | Redis Stream sự kiện SSE | 15 phút sau `done` | worker / API |
| `aic:quota:exhausted` | `resetsAt` | tới `resetsAt` | worker / API |
| `aic:quota:last` | JSON `{remainingPercent, resetsAt, checkedAt}` | 1 giờ | worker / API |
| `aic:quota:notified:<năm-tuần>` | `80`, `100` | 8 ngày | worker |
| `aic:auth:failed` | thời điểm | không (xóa tay sau khi đăng nhập lại) | worker / API |
| `aic:code-reject:<phút>` | đếm | 2 phút | cổng MCP |
| `aic:rate:<userId>:m:<phút>`, `aic:rate:<userId>:d:<ngày>` | đếm | 2 phút / 2 ngày | API |
| `aic:sqlrate:<phút>` | đếm lời gọi Supabase MCP | 2 phút | worker |
| `aic:warm:<talentId>` | 1 | 60 giây | API (chống gọi `warmup` dày) |
| BullMQ `agent-interactive`, `ai-tasks` | ID job = `runId` | theo BullMQ | API, worker |

Mã phiên **không** lưu ở Postgres. Redis chỉ chuyển ID; trạng thái thật ở Postgres (QUY_TAC §6). Mất Redis: mã bị từ chối tới khi cấp lại; job BullMQ mất thì job dọn mỗi phút xếp lại `ai_runs` `pending` cũ hơn 1 phút.

## 4. Đĩa VPS

| Đường dẫn | Nội dung | Dọn |
|---|---|---|
| `/var/lib/talentos/codex/talent/` | `CODEX_HOME` nhóm Talent: `config.toml` (worker sinh), `auth.json`, file thread | File thread cũ hơn 2 ngày; thread của Talent 利用終了 xóa ngay |
| `/var/lib/talentos/codex/manager/` | Nhóm Manager | Hội thoại đã đóng: sau 2 ngày |
| `/var/lib/talentos/codex/task/` | Nhóm tác vụ nền; `tmp/<runId>/` cho ảnh của `media_analysis` | File thread: sau 1 ngày; `tmp/<runId>/` xóa ngay sau lượt |
| `/var/lib/talentos/codex/news/` | Tiến trình tìm tin | Sau 1 ngày |

- Quyền thư mục `0700`, chủ `talentos-worker`. Container chạy bằng đúng UID này.
- Worker biết file nào thuộc thread nào bằng cách tìm `engine_ref` trong tên file (định dạng tên file: POC-04). Không tìm được thì dọn theo thời gian sửa file.
- Không sao lưu file thread. `auth.json`: không sao lưu ra ngoài VPS; mất thì đăng nhập lại.
