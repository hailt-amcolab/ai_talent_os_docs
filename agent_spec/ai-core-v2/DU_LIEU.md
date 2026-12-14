# AI Core v2 — Dữ liệu: Postgres, Storage, Redis, đĩa

**Bản 1.2 · 14/12/2026.** Thuộc bộ [AI Core v2](README.md).

## 1. Postgres

**Thiết kế bảng, cột, ràng buộc theo `database-design/12_schema_hoan_chinh.md`**; quy tắc ở `database-design/QUY_TAC_THIET_KE_DB.md`. **Bảng nào đã có trong DB thật thì xem `prisma/schema.prisma` và `prisma/migrations/` của repo BE**, không xem `database-design/05_data_dictionary.md` (sinh ngày cũ, thiếu các bảng tạo từ 09/12/2026). Mục này chỉ nói AI Core v2 dùng bảng nào, ghi gì, và những điểm cần thêm. Thiết kế ở đây khác 12 thì theo 12; bảng thật khác 12 thì ghi vào mục "Khác với 12" của Story và báo Tech Lead.

### 1.1. Migration của AI Core

Kiểm ngày 14/12/2026 trên repo BE (migration mới nhất `20261210020000_follower_goals_write`). Mỗi thay đổi nằm trong migration của Story dùng tới nó (QUY_TAC §9). **Trước khi viết migration, agent đọc lại `schema.prisma`**: Story khác có thể đã tạo hoặc sửa bảng sau ngày kiểm này.

**Bảng đã có, phải ALTER (không tạo lại):**

| Bảng | Đang có | AI Core thêm (theo 12) |
|---|---|---|
| `app_private.domain_operations` | `operation_key`, `operation_type`, `payload_hash`, `state`, `attempts`, lease, `last_error_code`, `version` | `actor_kind`, `actor_id`, `talent_id` (12 C-9); `result_ref` (12 C-14, D-1); giá trị mới của `operation_type` (§1.3) |
| `public.coach_messages` | `id`, `talent_id`, `sender`, `origin_kind`, `body`, `created_at` | `ai_run_id` (FK `ai_runs`), `conversation_id` (FK `ai_conversations`), cả hai cho phép NULL (12 §5.1); `ui_blocks` (D-8, 12 §5.1); kiểm CHECK của `origin_kind` có đủ giá trị ở 12 §5.1 |
| `public.coach_message_attachments` | đủ theo 12 §5.1b | không |
| `public.post_revisions` | chưa có `ai_run_id` | `ai_run_id` (12 §6.4) thuộc Story Bài đăng. AI Core **không** chờ cột này: chưa có thì lượt sinh bản nháp chỉ ghi trong `activity_logs.metadata.ai_run_id` |
| `public.posts` | chưa có `theme_suggestion_id` | Thuộc Story Bài đăng. AI Core **không** cần: `flow.ts` nhận bài của chủ đề theo thời điểm chọn; `draft_create` có cột thì ghi, không có thì bỏ qua |

**Bảng mới AI Core tạo:**

| Bảng (12) | AI Core ghi gì |
|---|---|
| `app_private.ai_conversations` (§5.2a) | Mỗi thread một dòng; `engine_ref` = ID thread Codex |
| `app_private.ai_runs` (§5.2) | Mỗi lượt một dòng |
| `public.manager_ai_messages` (§5.1c) | Tin M-17 |
| `public.manager_ai_message_attachments` (§5.1d) | Ảnh Manager đính kèm ở M-17 cho bài của 事務所アカウント (sau `manager_ai_messages`) |
| `public.ai_usage_events` (§5.2b) | Mỗi lượt một dòng |
| `public.daily_news` (§5.2c) | Lượt `daily_news` |
| `app_private.business_proposals` (§5.4) | Thẻ xác nhận của Talent, đề xuất M-17 |
| `app_private.db_read_logs` (§5.4) | Mỗi lời gọi `sql_read` |
| `public.theme_suggestions` (§6.2) | Lượt `daily_themes`; `selected_at`, `deselected_at` do `theme_choose` |

Thứ tự vì FK: `ai_conversations` → `ai_runs` → các bảng còn lại và ALTER `coach_messages`.

`mcp_grants` do Story `/mcp` tạo (`chatgpt-mcp-spec`). `ai_instructions` do Story M-15/M-16 tạo; `talent_profiles` đã có. AI Core chỉ đọc con trỏ và ghi qua lệnh của các màn đó khi xác nhận đề xuất.

### 1.2. Bảng của module khác mà AI Core đọc hoặc gọi lệnh

`talents`, `managers`, `categories`, `talent_category_memberships`, `talent_profiles`, `ai_instructions`, `follower_goals`, `follower_snapshots`, `posts`, `post_revisions`, `post_media`, `post_deliveries`, `post_metric_snapshots`, `media_assets`, `auto_post_periods`, `ng_words`, `post_ng_checks`, `video_generations`, `notifications`, `system_settings`, `activity_logs`, `manager_view_logs`, `domain_operations`, `outbox_events`. Bảng nào chưa có (Story chưa làm): phần gói ngữ cảnh tương ứng ghi `（なし）` (không có), công cụ ghi tương ứng trả `FEATURE_NOT_READY`. AI Core **không** tạo trước bảng của module khác.

### 1.3. Giá trị CHECK cần thêm

| Bảng, cột | Giá trị AI Core dùng | Ghi chú |
|---|---|---|
| `domain_operations.operation_type` (repo BE chưa có CHECK trên cột này, kiểm 14/12/2026; thêm CHECK theo 12 C-7 với đủ các giá trị bên phải) | `agent.chat_send`, `agent.chat_followup`, `theme.choose`, `post.draft_create`, `post.draft_revise`, `autopost.set_theme`, `memory.append`, `proposal.prepare`, `proposal.confirm`, `proposal.reject`, `ai.task_enqueue`, `conversation.event`; lệnh của module Video `video.plan_save`, `video.generate`; lệnh của module Bài đăng `office_post.create` | 12 C-7. `agent.chat_followup`: lượt nối tiếp ([RUNTIME_CODEX.md §6.4](RUNTIME_CODEX.md)) |
| `outbox_events.event_type` | `ai.task_requested`, `ai.notify` | 12 C-7 |
| `notifications.kind` | `coach_message`, `ai_quota_warning`, `ai_quota_exhausted`, `ai_unavailable` | 12 §9.3 |
| `activity_logs.action` (không có CHECK) | `ai.secret_blocked`, `ai.notify_skipped`, `ai_instruction.*`, `talent.profile_update` (của màn) | |
| `ai_runs.kind` | thêm `instruction_test` với `manager_id` NOT NULL, `talent_id` NULL | Đúng CHECK "đúng một chủ" của 12 §5.2; Talent mẫu nằm trong `input.sampleTalentId` ([API_VA_SU_KIEN.md §2.1](API_VA_SU_KIEN.md)) |

### 1.4. Đề xuất khác với 12 (ghi vào mục "Khác với 12" của Story)

| # | Thay đổi | Mức (12 §11) | Lý do |
|---|---|---|---|
| D-1 | `domain_operations.result_ref jsonb NULL`, CHECK `jsonb_typeof = 'object'`; chỉ ID và `version`. **Người dùng duyệt 13/12/2026; đã ghi vào 12 (C-14)** | A | Trả lại kết quả khi gọi lặp ([LOP_KIEM_SOAT_GHI.md §4](LOP_KIEM_SOAT_GHI.md#4-chống-chạy-lặp)) |
| D-2 | Danh sách chặn của `sql_read` theo quyết định 13/12/2026: chặn chung bảng xác thực và bảng bí mật ([CONG_CU_VA_MA_PHIEN.md §5.3.1](CONG_CU_VA_MA_PHIEN.md#531-luật-chung-mọi-kênh)); kênh Talent còn bị giới hạn ở danh sách cho phép và ẩn `talents.email`, `talents.birth_date` (§5.3.2). Khác 12 §5.5: thêm `password_lock_state`, `push_subscriptions`; **bỏ chặn** `storage` và `db_read_logs`. **Người dùng duyệt 13/12/2026; đã ghi vào 12 §5.5** | A | Quyết định của người dùng; QUY_TAC §5 |
| D-5 | `db_read_logs`: giữ 7 ngày. Migration cấp `GRANT DELETE ON app_private.db_read_logs TO talent_runtime` (role runtime đang dùng chung), chỉ bảng này. **Người dùng chốt 13/12/2026; đã ghi vào 12 §5.4** | B | Ngoại lệ của quy tắc +log (runtime chỉ SELECT, INSERT) |
| D-6 | `business_proposals.expires_at` cho phép NULL (đề xuất của Manager không hết hạn theo giờ). **Người dùng chốt 13/12/2026; đã ghi vào 12 §5.4** | A | [LOP_KIEM_SOAT_GHI.md §5.2.1](LOP_KIEM_SOAT_GHI.md#521-đề-xuất-của-manager-khi-dữ-liệu-đã-đổi) |
| D-3 | Index `ai_runs (state, lease_until) WHERE state = 'running'` cho job dọn lease; `ai_runs (conversation_id, created_at)` | A | Truy vấn thật |
| D-4 | `ai_conversations.kind='task'` cho mọi tác vụ nền, kể cả `daily_news` (không có `talent_id`/`manager_id`) | A | 12 §5.2a đã cho `task`; ghi rõ cả hai NULL |
| D-8 | `coach_messages.ui_blocks jsonb NULL` (ALTER bảng đang có; người dùng chốt 14/12/2026: cập nhật thẳng vào bảng chính, không làm bảng phụ). CHECK `ui_blocks IS NULL OR jsonb_typeof(ui_blocks) = 'array'`. Phần tử: `{ kind: 'card', card, refId, actions }` hoặc `{ kind: 'action', action, refId }` (tin của Talent). Chỉ loại thẻ, ID, tên bước: không chữ hiển thị, không dữ liệu cá nhân. Ghi trong cùng INSERT của tin (bảng chỉ SELECT/INSERT). **Đã ghi vào 12 §5.1** | A | Vẽ lại thẻ khi tải lịch sử; cổng `video_generate` đọc nút Talent đã bấm ([CONG_CU_VA_MA_PHIEN.md §6](CONG_CU_VA_MA_PHIEN.md#6-thẻ-trong-hội-thoại-và-bước-được-phép)) |
| D-7 | Xóa dữ liệu AI của Talent sau 6 tháng (§1.6) cần quyền DELETE trên các bảng +log của AI Core. Không cấp cho `talent_runtime`; job xóa của module tài khoản chạy bằng role riêng có DELETE trên đúng các bảng ở §1.6 | B, **Tech Lead quyết** | Quy tắc +log; job xóa chạy một ngày một lần |

### 1.5. Máy trạng thái

`ai_runs.state`:

```mermaid
stateDiagram-v2
  [*] --> pending: API / lịch chạy / module
  pending --> running: worker claim (lease)
  running --> pending: không lấy được khóa thread (không tính lần thử)
  running --> succeeded: lượt xong, kết quả đã ghi
  running --> failed: lỗi xác định (TIMEOUT, QUOTA_EXHAUSTED, CANCELLED, TASK_OUTPUT_INVALID…)
  running --> pending: CODEX_PROCESS_EXITED, chưa có lệnh ghi, attempts < 2
  running --> unknown: lease hết hạn quá 2 phút
  pending --> failed: người dùng hủy trước khi chạy
```

- `running → pending`: xóa lease (`lease_owner`, `lease_until` = NULL). Lần thử lại do tiến trình chết tăng `domain_operations.attempts` của lượt đó ([RUNTIME_CODEX.md §7](RUNTIME_CODEX.md)); lần trả về vì đang khóa thread thì không tăng.
- Hết hạn mức: lượt đang chạy vào `failed` `QUOTA_EXHAUSTED`; job nền chưa chạy nằm chờ (BullMQ `delay` tới `resetsAt`), không có đường `pending → failed` theo thời gian.

`ai_conversations.state`: `active` → `rolled` (chuyển thread) / `closed` (sang ngày, Manager mở hội thoại mới, tác vụ xong).

`business_proposals.state`: `pending` → `confirmed` / `rejected` / `expired` / `conflicted`. Không có đường quay lại `pending`. Đề xuất của Manager không vào `conflicted`: dữ liệu đã đổi thì vẫn `pending` để Manager quyết (`PROPOSAL_STALE`).

### 1.6. Xóa dữ liệu

- 6 tháng sau 利用終了 (kết thúc sử dụng; 12 §10, [KS] 確認55/56): job xóa của module tài khoản xóa `coach_messages`, `coach_message_attachments`, `ai_usage_events` (của Talent), `ai_runs`, `ai_conversations`, `theme_suggestions`, `business_proposals` (actor là Talent), `db_read_logs` (theo `talent_id`) của Talent đó, theo thứ tự con → cha (FK RESTRICT), và thư mục `talents/<talent_id>/` trên Storage. AI Core cung cấp hàm `purgeTalentAiData(tx, talentId)` để module đó gọi trong giao dịch của nó, **với kết nối của role xóa riêng (D-7)**. Kết nối runtime gọi hàm này thì lỗi quyền; đó là hành vi đúng.
- Lúc Talent chuyển 利用終了: AI Core thu hồi mã phiên ([CONG_CU_VA_MA_PHIEN.md §1.3](CONG_CU_VA_MA_PHIEN.md#13-vòng-đời)) và xóa file thread của Talent trên đĩa (§4).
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

Redis của compose, `maxmemory-policy noeviction`, bật AOF, có mật khẩu ([VAN_HANH.md §6](VAN_HANH.md#6-redis)). Repo BE hiện chạy Redis không mật khẩu, không AOF: Story đầu tiên của AI Core sửa compose.

| Khóa | Giá trị | TTL | Ghi / đọc |
|---|---|---|---|
| `aic:code:<mã>` | JSON ([CONG_CU_VA_MA_PHIEN.md §1.3](CONG_CU_VA_MA_PHIEN.md#13-vòng-đời)) | Talent: tới 00:05 JST hôm sau; Manager: rảnh 2 giờ, tối đa 12 giờ | worker / cổng MCP |
| `aic:thread-code:<threadRef>` | mã | như mã | worker |
| `aic:actor-codes:<userId>` | SET mã | ≥ mã dài hạn nhất | worker, API (thu hồi) |
| `aic:thread-busy:<daily:talentId \| manager:managerId>` | `runId` đang giữ thread | PX 120000, heartbeat gia hạn; xóa bằng so-rồi-xóa khi xong | worker ([RUNTIME_CODEX.md §6.1](RUNTIME_CODEX.md)) |
| `aic:thread-run:<threadRef>` | `runId` | PX 120000, heartbeat gia hạn; xóa khi xong lượt | worker / cổng MCP |
| `aic:run-events:<runId>` | Redis Stream sự kiện SSE | 15 phút sau `done` | worker / API |
| `aic:run-cards:<runId>` | LIST thẻ do `ui_show` thêm trong lượt | 15 phút | cổng MCP / worker (lấy ra khi ghi tin trả lời) |
| `aic:quota:exhausted` | `resetsAt` | tới `resetsAt` | worker / API |
| `aic:quota:last` | JSON `{remainingPercent, resetsAt, checkedAt}` | 1 giờ | worker / API |
| `aic:quota:notified:<năm-tuần>` | `80`, `100` | 8 ngày | worker |
| `aic:auth:failed` | thời điểm | không (xóa tay sau khi đăng nhập lại) | worker / API |
| `aic:code-reject:<phút>` | đếm | 2 phút | cổng MCP |
| `aic:rate:<userId>:m:<phút>`, `aic:rate:<userId>:d:<ngày>` | đếm | 2 phút / 2 ngày | API |
| `aic:sqlrate:<phút>` | đếm lời gọi Supabase MCP | 2 phút | worker |
| `aic:warm:<talentId>` | 1 | 60 giây | API (chống gọi `warmup` dày) |
| BullMQ `agent-interactive`, `ai-tasks` | ID job = `runId` (warmup: `warm:<talentId>:<phút>`) | theo BullMQ | API, worker |

Mã phiên **không** lưu ở Postgres. Redis chỉ chuyển ID; trạng thái thật ở Postgres (QUY_TAC §6). Mất Redis: mã bị từ chối tới khi cấp lại; job BullMQ mất thì job dọn mỗi phút xếp lại `ai_runs` `pending` cũ hơn 1 phút.

## 4. Đĩa máy chủ

Một thư mục trên máy chủ `/var/lib/talentos/codex/`, chủ UID 1000, quyền `0700` ([VAN_HANH.md §5](VAN_HANH.md)). Worker mount cả thư mục ở `/codex-homes`; mỗi container Codex mount đúng thư mục nhóm của nó ở `/codex`.

| Máy chủ | Trong worker | Trong container Codex | Nội dung | Dọn |
|---|---|---|---|---|
| `…/codex/talent/` | `/codex-homes/talent/` | `/codex/` (mọi `codex-talent-*`) | `config.toml`, `prompt.md` (worker sinh), `auth.json`, file thread | File thread cũ hơn 2 ngày; thread của Talent 利用終了 xóa ngay |
| `…/codex/manager/` | `/codex-homes/manager/` | `/codex/` | Nhóm Manager | Hội thoại đã đóng: sau 2 ngày |
| `…/codex/task/` | `/codex-homes/task/` | `/codex/` | Nhóm tác vụ nền | File thread: sau 1 ngày |
| `…/codex/task/tmp/<runId>/` | `/codex-homes/task/tmp/<runId>/` | `/codex/tmp/<runId>/` | Ảnh của `media_analysis` (`images.containerPath`) | Xóa ngay sau lượt |
| `…/codex/news/` | `/codex-homes/news/` | `/codex/` | Tiến trình tìm tin | Sau 1 ngày |

- Mọi container (worker, Codex) chạy bằng user `node`, UID 1000, nên không cần chỉnh quyền khi chia thư mục.
- Thư mục ghi nhớ và CSDL trạng thái của Codex (`memories/`, file sqlite) phải tắt hoặc không được dùng chung giữa các Talent ([RUNTIME_CODEX.md §3](RUNTIME_CODEX.md), POC-10). Kết quả POC cho thấy Codex vẫn ghi thì worker xóa chúng mỗi lần khởi động lại tiến trình.
- Worker biết file nào thuộc thread nào bằng cách tìm `engine_ref` trong tên file (định dạng tên file: POC-04). Không tìm được thì dọn theo thời gian sửa file.
- Không sao lưu file thread. `auth.json`: không sao lưu ra ngoài máy chủ; mất thì đăng nhập lại.
