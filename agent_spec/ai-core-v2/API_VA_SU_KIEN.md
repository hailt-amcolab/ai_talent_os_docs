# AI Core v2 — REST, SSE, mã lỗi, thông báo

**Bản 1.2 · 14/12/2026.** Thuộc bộ [AI Core v2](README.md).

API là Hono (`@hono/zod-openapi`) trong repo BE, tiền tố `/api/v1`, một module mới `src/modules/ai-agent/` đăng ký route như các module đang có. Xác thực, phiên, kiểm `aal2` của Manager: dùng đúng cơ chế BE đang có. Mọi phản hồi có `Cache-Control: no-store`.

**Theo quy ước của BE** (người dùng chốt 14/12/2026, V2-ADR-19):
- Thành công: trả thẳng đối tượng JSON (không bọc `{ ok, data }`).
- Lỗi: khuôn của `src/http/errors.ts`: `{ "error": { "code": "…", "requestId": "…", "details"?: { … } } }`. Thông tin thêm (`retryAfterSeconds`, `fields`, so sánh của `PROPOSAL_STALE`…) đặt trong `details`; mở rộng kiểu `ErrorDetails` của `src/core/errors.ts` khi cần. FE chọn câu tiếng Nhật theo `code`; API không trả câu hiển thị.
- Chống gửi trùng: header `Idempotency-Key` (UUID do client sinh mỗi lần bấm), qua `src/control/idempotency.ts`. Không đặt khóa trong thân request.

## 1. Talent

| Phương thức, đường dẫn | Thân yêu cầu | Trả về | Ghi chú |
|---|---|---|---|
| `GET /me/agent/status` | — | `{ available: boolean, reason: null \| 'quota_exhausted' \| 'ai_unavailable' \| 'talent_not_active', resumesAt?: string }` | App gọi khi mở màn chat |
| `POST /me/agent/warmup` | — | 204 | Xem §1.2 |
| `GET /me/agent/messages?before=<cursor>&limit=<1–50>` | — | `{ items: [{ id, sender, originKind, body, uiBlocks, createdAt, aiRunId }], nextCursor }` | Phân trang ngược theo (`created_at`, `id`) (12 §5.1). Tin hệ thống của thẻ xác nhận và của sự kiện module có `originKind='system'`. `uiBlocks` = `coach_messages.ui_blocks` hoặc `[]` |
| `POST /me/agent/messages` | `{ body?: string /* 1–1000 */, attachmentMediaAssetIds?: uuid[] /* ≤4 */, action?: { type: ActionName, refId?: uuid } }`, ít nhất `body` hoặc `action`; header `Idempotency-Key` bắt buộc | 202 `{ messageId, runId, merged: boolean }` | §1.1. Gửi lại cùng khóa trả lại kết quả cũ |
| `GET /me/agent/runs/{runId}/stream` | — | SSE (§3) | Hỗ trợ `Last-Event-ID` |
| `POST /me/agent/runs/{runId}/cancel` | — | 202 | Đặt `cancel_requested_at` |
| `GET /me/proposals/{id}` | — | `{ id, commandType, state, expiresAt, target: { type, id, version }, display: { … } }` | Chỉ đề xuất của chính Talent |
| `POST /me/proposals/{id}/confirm` | —; header `Idempotency-Key` | `{ state: 'confirmed', result: { … } }` | [LOP_KIEM_SOAT_GHI.md §5.2](LOP_KIEM_SOAT_GHI.md#52-xác-nhận-proposalconfirm) |
| `POST /me/proposals/{id}/reject` | — | `{ state: 'rejected' }` | |
| `GET /me/theme-suggestions/latest` | — | `{ batchId, createdAt, items: [{ id, position, title, version, selectedAt }] } \| null` | Màn T-09 |
| `POST /me/theme-suggestions/{id}/select` | `{ expectedVersion }` | `{ id, version }` | Cùng lệnh `theme.choose` với công cụ |

Nút loại `screen` trên thẻ ([CONG_CU_VA_MA_PHIEN.md §6.2](CONG_CU_VA_MA_PHIEN.md#62-bước-nút)) gọi REST của module Bài đăng, Video (T-12, T-15); các đường đó thuộc module, không thuộc bộ này.

### 1.1. `POST /me/agent/messages`

Trong một giao dịch:
1. Kiểm `ENABLE_CODEX_CORE`, `aic:auth:failed` → `AI_UNAVAILABLE`; `aic:quota:exhausted` → `QUOTA_EXHAUSTED`. Talent không ở `in_use` → `TALENT_NOT_ACTIVE`.
2. Giới hạn tần suất ([LOP_KIEM_SOAT_GHI.md §6](LOP_KIEM_SOAT_GHI.md#6-giới-hạn-tần-suất)); chỉ đếm khi không phải gửi lại cùng `Idempotency-Key`.
3. Có `action`: `type` phải là bước loại `say` (hoặc `screen → say`) và nằm trong `allowedActions` tính lúc này bằng `flow.ts`; `refId` (nếu có) thuộc Talent. Sai → `ACTION_NOT_ALLOWED`, không ghi gì. Không có `body` thì API ghi câu cố định của bước (tệp câu chữ của BE, ví dụ 「写真で投稿案を見る」).
4. `INSERT coach_messages` (`sender='talent'`, `origin_kind='chat'`; có `action` thì `ui_blocks = [{ kind: 'action', action, refId }]`) + đính kèm (`coach_message_attachments`; tư liệu phải là của Talent, `state='ready'`).
5. Có `ai_runs` `kind='chat'` `state='pending'` của Talent: dùng lượt đó (`merged=true`). Không: `INSERT ai_runs` (`kind='chat'`, `state='pending'`, `prompt_version`, `operation_id` = dòng `domain_operations` của request). Vi phạm partial UNIQUE (đang có lượt `running`) thì vẫn lưu tin, trả `runId` của lượt đang chạy, `merged=false`; worker tự tạo lượt tiếp ([RUNTIME_CODEX.md §6.4](RUNTIME_CODEX.md#64-quy-tắc)).
6. Commit, rồi thêm job BullMQ `agent-interactive` `{ runId }` với `jobId = runId`.

### 1.2. `POST /me/agent/warmup`

- Tối đa một lần mỗi phút mỗi Talent (`aic:warm:<talentId>`, `SET NX EX 60`); vượt thì vẫn trả 204, không làm gì.
- Thêm job `agent-interactive` tên `warmup`, `jobId = warm:<talentId>:<phút>`. Không tạo `ai_runs`.
- Worker: Talent có dòng `ai_conversations` `daily` `active` của hôm nay mà thread chưa nóng → `resumeThread` trên tiến trình rảnh nhất của nhóm. Chưa có thread hôm nay → không làm gì (không mở thread chỉ vì Talent mở app). Lỗi thì bỏ qua.

## 2. Manager

Mọi đường dẫn cần Manager đang hoạt động, phiên `aal2` (theo guard đang có của BE).

| Phương thức, đường dẫn | Thân yêu cầu | Trả về | Ghi chú |
|---|---|---|---|
| `GET /admin/ai/status` | — | `{ available, reason, quota: { remainingPercent, resetsAt } \| null, lastCheckedAt }` | |
| `GET /admin/agent/conversation` | — | `{ conversationId, startedAt } \| null` | Hội thoại M-17 đang mở |
| `POST /admin/agent/conversation` | — | `{ conversationId }` | Đóng hội thoại đang mở (`state='closed'`), mở dòng mới (12 §5.1c) |
| `GET /admin/agent/messages?conversationId=&before=&limit=` | — | như Talent, nguồn `manager_ai_messages` | Chỉ hội thoại của chính mình |
| `POST /admin/agent/messages` | `{ body /* 1–4000 */, attachmentMediaAssetIds?: uuid[] /* ≤4 */ }`; header `Idempotency-Key` | 202 `{ messageId, runId, conversationId, merged }` | Như Talent, `kind='manager_chat'`. Chưa có hội thoại thì tạo. Đính kèm: ảnh/video đã tải vào thư mục của một 事務所アカウント (REST tải lên của module Tư liệu cho Manager, `media_assets.talent_id` = tài khoản văn phòng, `source='upload'`), `state='ready'`; khác → `NOT_FOUND`. Ghi `manager_ai_message_attachments` (12 §5.1d); lượt thấy `<attachment mediaAssetId=… officeTalentId=…>` ([v0.6] 15-6) |
| `GET /admin/agent/runs/{runId}/stream` | — | SSE | |
| `POST /admin/agent/runs/{runId}/cancel` | — | 202 | |
| `GET /admin/proposals/{id}` | — | như Talent, thêm `currentVersion` | Chỉ đề xuất `manager_chat` của chính mình |
| `POST /admin/proposals/{id}/confirm` | `{ acceptVersion?: number }`; header `Idempotency-Key` | `{ state, result }` | Dữ liệu đã đổi → `PROPOSAL_STALE`, Manager chọn cập nhật đè bằng `acceptVersion` ([LOP_KIEM_SOAT_GHI.md §5.2.1](LOP_KIEM_SOAT_GHI.md#521-đề-xuất-của-manager-khi-dữ-liệu-đã-đổi)) |
| `POST /admin/proposals/{id}/reject` | — | `{ state }` | |
| `POST /admin/ai/instruction-tests` | `{ sampleTalentId: uuid, scope, scopeId?, text: string /* 1–1000 */, purpose?: 'chat' \| 'theme' \| 'draft' \| 'video' \| 'greeting', sampleMessage?: string /* ≤1000 */ }` | 202 `{ runId }` | M-16「試してみる」: tác vụ `instruction_test` (§2.1) |
| `GET /admin/talents/{talentId}/coach-messages?before=&limit=` | — | như `GET /me/agent/messages` | M-10 (chỉ đọc). Ghi `manager_view_logs` (`screen='conversation'`) mỗi lần mở trang đầu |

### 2.1. `instruction_test`

`ai_runs` của lượt này có `manager_id` = Manager bấm, `talent_id` = NULL (CHECK của 12 §5.2: đúng một trong hai). Talent mẫu nằm trong `input.sampleTalentId` của tác vụ và trong `context_manifest`. SSE kiểm chủ bằng `manager_id`. Lượt thử ghép đủ ba cấp chỉ thị của Talent mẫu, chỉ thay cấp đang thử, và dùng các mục 「役割」「事務所の指示」「守ること」 của prompt AIコーチ ([PROMPT_VA_TAC_VU.md §5.10](PROMPT_VA_TAC_VU.md#510-instruction_test)); `scope` không áp được cho Talent mẫu → `INPUT_INVALID`. Không ghi nghiệp vụ; ghi `manager_view_logs` (`screen='ai_instruction_test'`) cho Talent mẫu.

## 3. SSE

Nguồn sự kiện (người dùng chốt 13/12/2026): Redis Stream `aic:run-events:<runId>` (`XADD … MAXLEN ~ 2000`, `EXPIRE` 15 phút sau `done`). API đọc bằng `XREAD BLOCK`; `id` của sự kiện SSE là ID của mục trong Stream, nên `Last-Event-ID` đọc tiếp đúng chỗ. Gửi `: ping` mỗi 15 giây. Header, cách FE đọc luồng, yêu cầu reverse proxy: [VAN_HANH.md §9](VAN_HANH.md#9-đường-vào-https-sse-mcp). Đóng luồng sau `done`.

Tin `system` do module báo ngoài lượt AI (video xong, bỏ video, đã đặt lịch; [RUNTIME_CODEX.md §8.3](RUNTIME_CODEX.md#83-cổng-sự-kiện-hội-thoại)) không có luồng SSE: app nhận push (module gửi) hoặc khi màn T-11 được mở lại / lấy lại tiêu điểm thì gọi `GET /me/agent/messages`.

Trước khi mở luồng, API kiểm `ai_runs` thuộc người gọi (Talent: `talent_id`; Manager: `manager_id`). Không → `NOT_FOUND`.

| `event` | `data` | Ai phát | Khi |
|---|---|---|---|
| `queued` | `{ position: number }` | **API**, không ghi vào Stream | Mở luồng hoặc đang mở mà chưa có `started` quá 3 giây; cập nhật mỗi 3 giây. `position` = vị trí của job `runId` trong hàng `agent-interactive` (chờ + trễ), 0 khi đang chờ khóa thread |
| `started` | `{}` | worker | Lượt bắt đầu chạy (RUNTIME §6.2) |
| `delta` | `{ text }` | worker | Chữ đã qua bộ lọc bí mật (chỉ lượt chat) |
| `tool` | `{ name, phase: 'start' \| 'end', ok?: boolean }` | worker | AI gọi công cụ; app hiện 「保存しています…」 / 「確認しています…」 |
| `proposal` | `{ proposalId, commandType, expiresAt }` | cổng MCP (trong worker), ghi vào Stream của `runId` lấy từ `aic:thread-run` | Công cụ tạo thẻ xác nhận; app gọi `GET /me/proposals/{id}` để vẽ thẻ |
| `proposal_state` | `{ proposalId, state }` | job hết hạn, API khi quyết | Thẻ hết hạn hoặc đã quyết ở nơi khác |
| `card` | `{ cardId, card, refId, actions }` | cổng MCP (trong worker), ghi vào Stream của `runId` lấy từ `aic:thread-run` | AI gọi `ui_show`; app vẽ thẻ ngay ([CONG_CU_VA_MA_PHIEN.md §6](CONG_CU_VA_MA_PHIEN.md#6-thẻ-trong-hội-thoại-và-bước-được-phép)) |
| `message` | `{ messageId, body, uiBlocks }` | worker | Một tin trả lời đã lưu, kèm các thẻ đã gắn |
| `result` | `{ reply }` | worker | Chỉ tác vụ `instruction_test` |
| `next_run` | `{ runId }` | worker | Có tin gửi trong lúc lượt chạy; app mở luồng của `runId` mới sau `done` |
| `error` | `{ code }` | worker | Lỗi trước khi xong (`SECRET_IN_OUTPUT`, `TIMEOUT`, `QUOTA_EXHAUSTED`…); luôn theo sau là `done` |
| `done` | `{ state: 'succeeded' \| 'failed', errorCode?: string }` | worker | Kết thúc |

## 4. Mã lỗi

Dùng mã đang có của `src/core/errors.ts` khi trùng nghĩa; mã mới thêm vào đó. Cổng MCP dùng cùng tên mã (khuôn kết quả MCP ở [CONG_CU_VA_MA_PHIEN.md §2](CONG_CU_VA_MA_PHIEN.md#2-hai-cổng-mcp)).

| Mã | HTTP | Thử lại được | Nghĩa |
|---|---|---|---|
| `INPUT_INVALID` (có) | 422 | không | Sai khuôn (BE trả 422 cho mọi lỗi zod và thiếu `Idempotency-Key`); tên trường ở `details.fields` |
| `AUTH_REQUIRED` (có) | 401 | không | Chưa đăng nhập |
| `AAL2_REQUIRED` / `MFA_REQUIRED` (có) | 403 | không | Manager chưa qua TOTP: dùng mã mà guard của BE đang trả |
| `FORBIDDEN` (có) | 403 | không | Không có quyền, hoặc cờ tính năng tắt |
| `NOT_FOUND` (có) | 404 | không | Không có hoặc không được xem (không phân biệt hai trường hợp). Trong Control Plane gọi là `NOT_FOUND_OR_FORBIDDEN`, ra REST là `NOT_FOUND` |
| `TALENT_NOT_ACTIVE` (mới) | 403 | không | Talent không ở `in_use` |
| `VERSION_CONFLICT` (có) | 409 | không | Dữ liệu đã đổi; đọc lại |
| `IDEMPOTENCY_KEY_REUSED` (có) | 409 | không | Cùng khóa, khác nội dung |
| `THEME_ALREADY_CHOSEN`, `POST_NOT_EDITABLE`, `PERIOD_NOT_EDITABLE` (mới) | 409 | không | Trạng thái không cho phép |
| `ACTION_NOT_ALLOWED` (mới) | 409 | không | Bước không nằm trong `allowedActions` lúc này (REST `action`, công cụ `ui_show`) |
| `CONSENT_REQUIRED`, `VIDEO_PRICE_CHANGED` (mới) | — (chỉ trong MCP) | không | `video_generate`: lượt không trả lời tin có nút tạo video; giá đã đổi so với thẻ |
| `PROPOSAL_EXPIRED`, `PROPOSAL_CONFLICTED`, `PROPOSAL_ALREADY_DECIDED` (mới) | 409 | không | Thẻ xác nhận |
| `PROPOSAL_STALE` (mới) | 409 | không | Đề xuất của Manager: dữ liệu đã đổi; `details` có so sánh, đề xuất vẫn `pending` |
| `NOT_OFFICE_ACCOUNT`, `SNS_NOT_CONNECTED`, `SCHEDULE_IN_PAST` (mới) | 409 | không | `office_post_prepare` và xác nhận `office_post.create`: không phải 事務所アカウント, chưa nối SNS, giờ đăng đã qua (đề xuất vẫn `pending`) |
| `RATE_LIMITED` (có) | 429 | có | `details.retryAfterSeconds` |
| `QUOTA_EXHAUSTED` (mới) | 503 | có | Hết hạn mức tuần; `details.retryAfterSeconds` tới `resetsAt` |
| `AI_UNAVAILABLE` (mới) | 503 | có | Cờ tắt hoặc lỗi đăng nhập ChatGPT |
| `FEATURE_NOT_READY` (mới) | 501 | không | Module phụ thuộc chưa có |
| `DECISION_REQUIRED` (mới) | 501 | không | Chờ quyết định của khách (QUY_TAC §1) |
| `SESSION_CODE_INVALID` | — (chỉ trong MCP) | có | Mã phiên sai/hết hạn |
| `SQL_BLOCKED`, `DB_READ_BUSY`, `DB_READ_FAILED` | — (chỉ trong MCP) | không / có / có | [CONG_CU_VA_MA_PHIEN.md §5.5](CONG_CU_VA_MA_PHIEN.md#55-mã-lỗi) |
| `TIMEOUT`, `CODEX_PROCESS_EXITED`, `CODEX_AUTH_FAILED`, `SECRET_IN_OUTPUT`, `TASK_OUTPUT_INVALID`, `CANCELLED`, `LEASE_EXPIRED` | — (chỉ `ai_runs.error_code` và SSE) | | [RUNTIME_CODEX.md §7](RUNTIME_CODEX.md#7-lỗi-và-phục-hồi) |
| `INTERNAL_ERROR` (có) | 500 | có | Không trả stacktrace |

## 5. Thông báo

Ghi bằng bảng `notifications` + `push_deliveries` (12 §9.3) qua outbox, cùng giao dịch với việc sinh ra nó; `event_key` chống tạo trùng. Nếu module thông báo chưa có, AI Core vẫn ghi `coach_messages` và bỏ qua push (ghi `activity_logs` `ai.notify_skipped`).

| `kind` (thêm vào CHECK) | Người nhận | `event_key` | Khi |
|---|---|---|---|
| `coach_message` | Talent | `coach:<coach_messages.id>` | Tin nhắn theo giờ, tổng kết tuần |
| `ai_quota_warning` | Mọi Manager đang hoạt động | `ai_quota:<năm-tuần ISO>:80` | Còn ≤ 20% hạn mức |
| `ai_quota_exhausted` | Mọi Manager đang hoạt động | `ai_quota:<năm-tuần ISO>:100` | Hết hạn mức |
| `ai_unavailable` | Mọi Manager đang hoạt động | `ai_auth:<ngày>` | Lỗi đăng nhập ChatGPT |

`title`, `body` là câu do アデッソ (công ty quản lý tài năng, khách hàng) cấp (Q&A表 sheet お知らせ・メール文章, chưa trả lời). Trước khi có câu thật, dùng câu tạm trong tệp câu chữ của BE, đánh dấu chờ khách.

Cảnh báo cho AMCOLAB (lỗi đăng nhập, bộ lọc bí mật trúng, mã phiên bị đoán, cầu nối từ chối kết nối, Supabase 429 liên tục): email tới `OPS_ALERT_EMAIL` qua luồng email đang có của BE (`email_deliveries`), mỗi loại tối đa một thư mỗi giờ, và ghi log mức `error`.
