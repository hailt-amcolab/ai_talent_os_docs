# AI Core v2 — REST, SSE, mã lỗi, thông báo

**Bản 1.0 · 13/12/2026.** Thuộc bộ [AI Core v2](README.md).

API là Hono trong repo BE, tiền tố `/api/v1`. Xác thực theo cách chung của BE (phiên Supabase Auth; Talent và Manager là hai loại principal). Màn quản lý gọi `/admin/*` phải ở phiên `aal2` (đã qua TOTP), không thì `MFA_REQUIRED`. Mọi phản hồi có `Cache-Control: no-store`.

Khuôn phản hồi:
- Thành công: `{ "ok": true, "data": { … } }`
- Lỗi: `{ "ok": false, "error": { "code": "…", "messageKey": "…", "requestId": "…", "retryAfterSeconds"?: n, "issues"?: [...] } }`

`messageKey` để FE chọn câu tiếng Nhật; API không trả câu hiển thị.

## 1. Talent

| Phương thức, đường dẫn | Thân yêu cầu | Trả về | Ghi chú |
|---|---|---|---|
| `GET /me/agent/status` | — | `{ available: boolean, reason: null \| 'quota_exhausted' \| 'ai_unavailable' \| 'talent_not_active', resumesAt?: string }` | App gọi khi mở màn chat |
| `POST /me/agent/warmup` | — | 204 | Xếp job nhẹ để worker đưa thread ngày vào RAM (§9 KIEN_TRUC). Tối đa 1 lần/phút; không tạo `ai_runs` |
| `GET /me/agent/messages?before=<cursor>&limit=<1–50>` | — | `{ items: [{ id, sender, originKind, body, createdAt, aiRunId }], nextCursor }` | Phân trang ngược theo (`created_at`, `id`) (12 §5.1). Tin hệ thống của thẻ xác nhận có `originKind='system'` |
| `POST /me/agent/messages` | `{ requestKey: uuid, body: string /* 1–1000 */, attachmentMediaAssetIds?: uuid[] /* ≤4 */ }` | 202 `{ messageId, runId, merged: boolean }` | Lệnh `agent.chat_send`. `merged=true` khi tin được gộp vào lượt đang chờ. Gửi lại cùng `requestKey` trả lại kết quả cũ |
| `GET /me/agent/runs/{runId}/stream` | — | SSE (§3) | Hỗ trợ `Last-Event-ID` |
| `POST /me/agent/runs/{runId}/cancel` | — | 202 | Đặt `cancel_requested_at` |
| `GET /me/proposals/{id}` | — | `{ id, commandType, state, expiresAt, target: { type, id, version }, display: { … } }` | Chỉ đề xuất của chính Talent |
| `POST /me/proposals/{id}/confirm` | `{ requestKey: uuid }` | `{ state: 'confirmed', result: { … } }` | [LOP_KIEM_SOAT_GHI.md §5.2](LOP_KIEM_SOAT_GHI.md#52-xác-nhận-proposalconfirm) |
| `POST /me/proposals/{id}/reject` | — | `{ state: 'rejected' }` | |
| `GET /me/theme-suggestions/latest` | — | `{ batchId, createdAt, items: [{ id, position, title, version, selectedAt }] } \| null` | Màn T-09 |
| `POST /me/theme-suggestions/{id}/select` | `{ expectedVersion }` | `{ id, version }` | Cùng lệnh `theme.choose` với công cụ |

`POST /me/agent/messages`, trong một giao dịch:
1. Kiểm `aic:quota:exhausted`, `aic:auth:failed`, `ENABLE_CODEX_CORE` → `QUOTA_EXHAUSTED` / `AI_UNAVAILABLE`.
2. Giới hạn tần suất ([LOP_KIEM_SOAT_GHI.md §6](LOP_KIEM_SOAT_GHI.md#6-giới-hạn-tần-suất)).
3. `INSERT coach_messages` (`sender='talent'`, `origin_kind='chat'`) + đính kèm (`coach_message_attachments`; ảnh phải là của Talent, `state='ready'`).
4. Có `ai_runs` `kind='chat'` `state='pending'` của Talent: dùng lượt đó (`merged=true`). Không: `INSERT ai_runs` (`kind='chat'`, `state='pending'`, `prompt_version`). Gặp vi phạm partial UNIQUE (đang có lượt `running`) thì vẫn lưu tin, trả `runId` của lượt đang chạy và `merged=false`; worker tự tạo lượt tiếp ([RUNTIME_CODEX.md §6](RUNTIME_CODEX.md#6-một-lượt-từ-đầu-đến-cuối)).
5. Commit, rồi thêm job BullMQ `agent-interactive` `{ runId }` với `jobId = runId` (thêm trùng không tạo job thứ hai).

## 2. Manager

Mọi đường dẫn cần Manager đang hoạt động, phiên `aal2`.

| Phương thức, đường dẫn | Thân yêu cầu | Trả về | Ghi chú |
|---|---|---|---|
| `GET /admin/ai/status` | — | `{ available, reason, quota: { remainingPercent, resetsAt } \| null, lastCheckedAt }` | |
| `GET /admin/agent/conversation` | — | `{ conversationId, startedAt } \| null` | Hội thoại M-17 đang mở |
| `POST /admin/agent/conversation` | — | `{ conversationId }` | Đóng hội thoại đang mở (`state='closed'`), mở dòng mới (12 §5.1c) |
| `GET /admin/agent/messages?conversationId=&before=&limit=` | — | như Talent, nguồn `manager_ai_messages` | Chỉ hội thoại của chính mình |
| `POST /admin/agent/messages` | `{ requestKey, body /* 1–4000 */ }` | 202 `{ messageId, runId, conversationId, merged }` | Như Talent, `kind='manager_chat'`. Chưa có hội thoại thì tạo |
| `GET /admin/agent/runs/{runId}/stream` | — | SSE | |
| `POST /admin/agent/runs/{runId}/cancel` | — | 202 | |
| `GET /admin/proposals/{id}` | — | như Talent, thêm `currentVersion` | Chỉ đề xuất `manager_chat` của chính mình |
| `POST /admin/proposals/{id}/confirm` | `{ requestKey, acceptVersion?: number }` | `{ state, result }` | Dữ liệu đã đổi → `PROPOSAL_STALE`, Manager chọn cập nhật đè bằng `acceptVersion` ([LOP_KIEM_SOAT_GHI.md §5.2.1](LOP_KIEM_SOAT_GHI.md#521-đề-xuất-của-manager-khi-dữ-liệu-đã-đổi)) |
| `POST /admin/proposals/{id}/reject` | — | `{ state }` | |
| `POST /admin/ai/instruction-tests` | `{ talentId: uuid, scope, scopeId?, text: string /* 1–1000 */, sampleMessage?: string /* ≤1000 */ }` | 202 `{ runId }` | M-16「試してみる」: tác vụ `instruction_test`, không ghi nghiệp vụ. Kết quả qua SSE `result` |
| `GET /admin/talents/{talentId}/coach-messages?before=&limit=` | — | như `GET /me/agent/messages` | M-10 (chỉ đọc). Ghi `manager_view_logs` (`screen='conversation'`) mỗi lần mở trang đầu |

## 3. SSE

Nguồn sự kiện (người dùng chốt 13/12/2026): Redis Stream `aic:run-events:<runId>` (`XADD … MAXLEN ~ 2000`, `EXPIRE` 15 phút sau `done`). API đọc bằng `XREAD BLOCK`; `id` của sự kiện SSE là ID của mục trong Stream, nên `Last-Event-ID` đọc tiếp đúng chỗ. Gửi dòng chú thích `: ping` mỗi 15 giây. Header, cách FE đọc luồng và cấu hình proxy: [VAN_HANH.md §9](VAN_HANH.md#9-đường-vào-https-sse-mcp). Đóng luồng sau `done` hoặc `error`.

Trước khi mở luồng, API kiểm `ai_runs` thuộc người gọi (Talent: `talent_id`; Manager: `manager_id`). Không → 404.

| `event` | `data` | Khi |
|---|---|---|
| `queued` | `{ position: number }` | Lượt chờ quá 3 giây; cập nhật mỗi 3 giây |
| `started` | `{}` | Worker nhận lượt |
| `delta` | `{ text }` | Chữ đã qua bộ lọc bí mật |
| `tool` | `{ name, phase: 'start' \| 'end', ok?: boolean }` | AI gọi công cụ; app hiện 「保存しています…」 / 「確認しています…」 |
| `proposal` | `{ proposalId, commandType, expiresAt }` | Công cụ tạo thẻ xác nhận; app gọi `GET /me/proposals/{id}` để vẽ thẻ |
| `proposal_state` | `{ proposalId, state }` | Thẻ hết hạn hoặc đã quyết ở nơi khác |
| `message` | `{ messageId, body }` | Một tin trả lời đã lưu |
| `result` | `{ … }` | Chỉ tác vụ `instruction_test`: `{ reply }` |
| `next_run` | `{ runId }` | Có tin gửi trong lúc lượt này chạy; worker đã tạo lượt tiếp. App mở luồng của `runId` mới sau `done` |
| `done` | `{ state: 'succeeded' \| 'failed', errorCode?: string }` | Kết thúc |
| `error` | `{ code }` | Lỗi trước khi xong (`SECRET_IN_OUTPUT`, `TIMEOUT`, `QUOTA_EXHAUSTED`…); luôn theo sau là `done` |

## 4. Mã lỗi

| Mã | HTTP | `retryable` | Nghĩa |
|---|---|---|---|
| `INPUT_INVALID` | 400 | không | Sai khuôn; có `issues` |
| `UNAUTHENTICATED` | 401 | không | Chưa đăng nhập |
| `MFA_REQUIRED` | 403 | không | Manager chưa ở `aal2` |
| `FORBIDDEN` | 403 | không | Không có quyền, hoặc cờ tính năng tắt |
| `NOT_FOUND_OR_FORBIDDEN` | 404 | không | Không có hoặc không được xem |
| `TALENT_NOT_ACTIVE` | 403 | không | Talent không ở `in_use` |
| `VERSION_CONFLICT` | 409 | không | Dữ liệu đã đổi; đọc lại |
| `IDEMPOTENCY_CONFLICT` | 409 | không | Cùng khóa, khác nội dung |
| `THEME_ALREADY_CHOSEN`, `POST_NOT_EDITABLE`, `PERIOD_NOT_EDITABLE` | 409 | không | Trạng thái không cho phép |
| `PROPOSAL_EXPIRED`, `PROPOSAL_CONFLICTED`, `PROPOSAL_ALREADY_DECIDED` | 409 | không | Thẻ xác nhận |
| `PROPOSAL_STALE` | 409 | không | Đề xuất của Manager: dữ liệu đã đổi; `details` có so sánh, đề xuất vẫn `pending` |
| `RATE_LIMITED` | 429 | có | Có `retryAfterSeconds` |
| `QUOTA_EXHAUSTED` | 503 | có | Hết hạn mức tuần; có `retryAfterSeconds` tới `resetsAt` |
| `AI_UNAVAILABLE` | 503 | có | Cờ tắt hoặc lỗi đăng nhập ChatGPT |
| `FEATURE_NOT_READY` | 501 | không | Module phụ thuộc chưa có |
| `DECISION_REQUIRED` | 501 | không | Chờ quyết định của khách (QUY_TAC §1) |
| `SESSION_CODE_INVALID` | — (chỉ trong MCP) | có | Mã phiên sai/hết hạn |
| `SQL_BLOCKED`, `DB_READ_BUSY`, `DB_READ_FAILED` | — (chỉ trong MCP) | không / có / có | [CONG_CU_VA_MA_PHIEN.md §5.5](CONG_CU_VA_MA_PHIEN.md#55-mã-lỗi) |
| `TIMEOUT`, `CODEX_PROCESS_EXITED`, `CODEX_AUTH_FAILED`, `SECRET_IN_OUTPUT`, `TASK_OUTPUT_INVALID`, `CANCELLED`, `LEASE_EXPIRED` | — (chỉ trong `ai_runs.error_code` và SSE) | | [RUNTIME_CODEX.md §7](RUNTIME_CODEX.md#7-lỗi-và-phục-hồi) |
| `INTERNAL` | 500 | có | Không trả stacktrace |

## 5. Thông báo

Ghi bằng bảng `notifications` + `push_deliveries` (12 §9.3) qua outbox, cùng giao dịch với việc sinh ra nó; `event_key` chống tạo trùng. Nếu module thông báo chưa có, AI Core vẫn ghi `coach_messages` và bỏ qua push (ghi `activity_logs` `ai.notify_skipped`).

| `kind` (thêm vào CHECK) | Người nhận | `event_key` | Khi |
|---|---|---|---|
| `coach_message` | Talent | `coach:<coach_messages.id>` | Tin nhắn theo giờ, tổng kết tuần |
| `ai_quota_warning` | Mọi Manager đang hoạt động | `ai_quota:<năm-tuần ISO>:80` | Còn ≤ 20% hạn mức |
| `ai_quota_exhausted` | Mọi Manager đang hoạt động | `ai_quota:<năm-tuần ISO>:100` | Hết hạn mức |
| `ai_unavailable` | Mọi Manager đang hoạt động | `ai_auth:<ngày>` | Lỗi đăng nhập ChatGPT |

`title`, `body` là câu do アデッソ cấp (Q&A表 sheet お知らせ・メール文章, chưa trả lời). Trước khi có câu thật, dùng khóa câu (`messageKey`) và câu tạm trong tệp câu chữ của BE, đánh dấu chờ khách.

Cảnh báo cho AMCOLAB (lỗi đăng nhập, bộ lọc bí mật trúng, mã phiên bị đoán, Supabase 429 liên tục): gửi email tới `OPS_ALERT_EMAIL` qua luồng email sẵn có của BE (`email_deliveries`), mỗi loại tối đa một thư mỗi giờ, và ghi log mức `error`.
