# AI Core v2 — Control Plane (lớp kiểm soát ghi)

**Bản 1.2 · 14/12/2026.** Thuộc bộ [AI Core v2](README.md).

Control Plane là thư viện dùng chung trong API và worker. Mọi thay đổi dữ liệu do AI gây ra, và mọi lần xác nhận đề xuất, đều đi qua đây. Màn hình và `/mcp` dùng **cùng** command handler, để lệnh từ AI không có đường tắt so với nút trên màn hình (`chatgpt-mcp-spec` §6 mục 3).

Quy tắc DB bắt buộc: `database-design/QUY_TAC_THIET_KE_DB.md` §4 (version), §6 (operation + outbox), §7 (thứ tự khóa).

**Dùng lại `src/control/` của repo BE** (kiểm 14/12/2026), không viết lại: `transaction.ts` (giao dịch, chạy lại khi `40P01`/`40001`), `advisory-lock.ts` (`lockInTransaction`, thêm giá trị mới vào `LockSpace` cho AI Core), `canonical-json.ts`, `idempotency.ts` (lệnh từ REST), `version.ts`, `outbox.ts`, `activity-log.ts`, `rate-limit.ts`. CommandBus ở đây là lớp mỏng gom các mảnh đó cho lệnh từ AI; tên hàm thật theo repo.

## 1. ActorContext

Dựng lại từ DB ở **mỗi** lệnh. Không tin dữ liệu trong Redis, token hay lời model hơn mức cần thiết.

```ts
type Channel =
  | 'talent_app'    // Talent bấm trên PWA
  | 'admin_web'     // Manager bấm trên màn quản lý
  | 'talent_chat'   // AI trong thread của Talent, qua cổng MCP Talent
  | 'manager_chat'  // AI ở M-17, qua cổng MCP Manager
  | 'manager_mcp'   // ChatGPT của Manager qua /mcp
  | 'system'        // lịch chạy, worker

type ActorContext = {
  kind: 'talent' | 'manager' | 'system'
  authUserId: string | null     // null khi system
  talentId: string | null       // có khi kind = 'talent'
  managerId: string | null      // có khi kind = 'manager'
  channel: Channel
  aal: 'aal1' | 'aal2' | null   // mức xác thực của phiên (Manager phải aal2 ở admin_web)
  runId: string | null          // ai_runs.id khi lệnh đến từ AI
  requestId: string             // để lần vết, ghi vào activity_logs.request_id
}
```

Kiểm khi dựng:

| Actor | Điều kiện | Lỗi |
|---|---|---|
| Talent | `talents.status = 'in_use'` (§4.1 của [KIEN_TRUC.md](KIEN_TRUC.md#41-talent-nào-được-mở-thread-nhận-tin)) | `TALENT_NOT_ACTIVE` |
| Manager | `managers.is_active = true`; kênh `admin_web` cần `aal2` | `FORBIDDEN`, `MFA_REQUIRED` |
| Từ mã phiên | Mã có trong Redis; `userId` trong mã trùng người dùng của Talent/Manager trong DB | `SESSION_CODE_INVALID` |

## 2. Bảng quyền (capability)

Một hàm `assertCapability(actor, capability, target?)`. Không có quyền → `NOT_FOUND_OR_FORBIDDEN` khi có đối tượng cụ thể (không lộ đối tượng có tồn tại hay không), `FORBIDDEN` khi không có. `NOT_FOUND_OR_FORBIDDEN` là tên trong Control Plane; ra REST và MCP là `NOT_FOUND` (404) của BE.

| Capability | Talent | Manager | System | Kiểm đối tượng |
|---|---|---|---|---|
| `agent.chat` | ✓ (của mình) | ✓ (M-17 của mình) | | |
| `theme.choose` | ✓ | | | `theme_suggestions.talent_id = actor.talentId` |
| `post.draft_write` | ✓ | | ✓ | `posts.talent_id = actor.talentId` |
| `post.schedule_propose`, `post.publish_propose` | ✓ | | | như trên |
| `proposal.confirm` | ✓ chỉ `channel='talent_chat'`, `actor_id` = mình | ✓ chỉ `channel='manager_chat'`, `actor_id` = mình | | |
| `video.plan_save` | ✓ | | | bài, chủ đề, ảnh gốc thuộc Talent |
| `video.generate` | ✓ chỉ khi lượt đang trả lời tin có nút `confirm_video`/`regenerate` đúng `refId`, trong 10 phút ([CONG_CU_VA_MA_PHIEN.md §3.1](CONG_CU_VA_MA_PHIEN.md#31-công-cụ-của-talent)) | | | ý tưởng/video thuộc Talent |
| `ui.show` | ✓ | | | `refId` thuộc Talent; bước nằm trong `allowedActions` ([CONG_CU_VA_MA_PHIEN.md §6](CONG_CU_VA_MA_PHIEN.md#6-thẻ-trong-hội-thoại-và-bước-được-phép)) |
| `conversation.event` | | | ✓ | module gọi `ConversationEventPort` |
| `autopost.set_theme` | ✓ | | | `auto_post_periods.talent_id` |
| `memory.append` | ✓ | | | thư mục của chính Talent |
| `file.read` | ✓ chỉ đường dẫn của mình ([CONG_CU_VA_MA_PHIEN.md §3.1](CONG_CU_VA_MA_PHIEN.md#31-công-cụ-của-talent)) | ✓ mọi Talent (Q&A表 No.7), chỉ hồ sơ, chỉ thị, ghi nhớ; không đọc ảnh/video | ✓ | |
| `sql.read` | ✓ | ✓ | | Talent: `strict`; Manager: `open` ([CONG_CU_VA_MA_PHIEN.md §5.3](CONG_CU_VA_MA_PHIEN.md#53-bộ-lọc-sql-readts)) |
| `talent.read` (`talent_search`, `context_read`) | | ✓ | | ghi `manager_view_logs` |
| `profile.propose`, `instruction.propose` | | ✓ | | |
| `office_post.propose` | | ✓ chỉ `channel='manager_chat'` | | `talents.account_type='office'`; ảnh/video thuộc tài khoản đó ([v0.6] 15-6) |
| `instruction.test` | | ✓ | | |
| `ai.status.read` | | ✓ | | |
| `ai.task.enqueue` | | | ✓ | |

Mọi Manager đang hoạt động thấy mọi Talent và sửa được mọi Talent (Q&A表 No.7, No.88). Nhận thông báo theo người phụ trách là việc của module thông báo, không phải quyền ở đây.

## 3. Lệnh

```ts
type Command<T extends string, P> = {
  type: T                 // ví dụ 'post.draft_create'
  operationKey: string    // do server sinh, xem §4
  payload: P              // đã parse zod strict
}

type CommandResult =
  | { ok: true; replayed: boolean; target: { type: string; id: string; version?: number }; data?: unknown }
  | { ok: false; code: ErrorCode; messageKey: string; retryable: boolean; issues?: unknown }

interface CommandBus {
  execute(actor: ActorContext, cmd: Command<string, unknown>): Promise<CommandResult>
}
```

`execute` làm theo thứ tự, **trong một giao dịch**:

1. Parse `payload` bằng schema zod `strict()` của loại lệnh. Sai → `INPUT_INVALID` kèm `issues`.
2. `assertCapability`.
3. Tính `payload_hash` bằng `canonicalJson` của BE (cùng cách băm với `idempotency.ts`).
4. Chống chạy lặp, **cùng thứ tự như `idempotency.ts`**: `lockInTransaction(tx, LockSpace.Idempotency, sha256(operation_key))` trước mọi khóa khác, rồi đọc `domain_operations` theo `operation_key`:
   - Chưa có: chạy tiếp; handler ghi dòng `domain_operations` (`operation_type`, `payload_hash`, `actor_kind`, `actor_id`, `talent_id`) trước outbox.
   - Đã có, cùng `payload_hash`: trả lại kết quả lần trước (`replayed: true`, dựng từ `result_ref`, §4). Không chạy lại.
   - Đã có, khác `payload_hash`: `IDEMPOTENCY_KEY_REUSED` (409).
   - **Điều kiện trước:** migration ALTER `domain_operations` (C-9 `actor_kind`/`actor_id`/`talent_id`, C-14 `result_ref`; [DU_LIEU.md §1.1](DU_LIEU.md#11-migration-của-ai-core)) đã chạy. Chưa có thì CommandBus không khởi động.
5. Khóa theo thứ tự QUY_TAC §7. Chạy handler của loại lệnh. Handler cập nhật bảng nghiệp vụ với `WHERE version = :expectedVersion` khi lệnh có `expectedVersion`; số dòng khác 1 → `VERSION_CONFLICT`.
6. Ghi `activity_logs` (`actor_kind`, `actor_id`, `action` = tên hành động của màn hình tương ứng, `target_type`, `target_id`, `request_id`, `metadata` có `channel` và `ai_run_id` khi từ AI, trước/sau khi cần).
7. Ghi `outbox_events` nếu lệnh có hiệu ứng ngoài (ví dụ gửi push, đặt lịch Upload-Post). `payload` chỉ chứa ID.
8. Ghi `result_ref`; `state` theo quy ước BE: `pending` khi lệnh có ghi outbox (vòng outbox chuyển tiếp), `succeeded` khi không. Commit.

Lỗi giữa chừng: rollback toàn bộ, kể cả dòng `domain_operations`. Gặp `40P01`/`40001`: chạy lại cả giao dịch, tối đa 3 lần (QUY_TAC §7; `transaction.ts` của BE).

**Lệnh từ REST** (Talent bấm trên PWA, Manager bấm trên màn quản lý, kể cả xác nhận đề xuất): route dùng `idempotency.run` của BE với header `Idempotency-Key`. Khi đó `operation_key` là băm của (actor, phương thức, mẫu đường dẫn, khóa của client) do `idempotency.ts` sinh, và lần gửi lại dựng kết quả từ dữ liệu hiện tại qua hàm `replay` của lệnh. Bước 4 ở trên chỉ áp cho lệnh **không** đến từ REST: công cụ AI, tác vụ theo lịch, tác vụ do module gọi.

Lệnh ghi file trên Storage (hồ sơ, chỉ thị, ghi nhớ): tải file lên **trước** giao dịch, vào đường dẫn mới; giao dịch lỗi thì xóa file vừa tải; còn sót thì job dọn xóa file không có con trỏ sau 1 ngày (12 §4.4, §5.3).

### 3.1. Danh sách lệnh của AI Core

Giá trị `operation_type` phải được thêm vào CHECK của `domain_operations` trong migration (12 C-7).

| `operation_type` | Handler làm gì | Nguồn |
|---|---|---|
| `agent.chat_send` | Ghi `coach_messages` / `manager_ai_messages` của người gửi, tạo `ai_runs` (`pending`), xếp job | 12 §5.1, §5.2 |
| `agent.chat_followup` | Tạo lượt `chat` nối tiếp cho tin chưa trả lời ([RUNTIME_CODEX.md §6.4](RUNTIME_CODEX.md)) | 12 §5.2 |
| `theme.choose` | `theme_suggestions.selected_at = now()` với điều kiện `version`; chọn lại: chủ đề cũ `deselected_at = now()` trong cùng giao dịch, khi bước hiện tại cho `rechoose_theme`; partial UNIQUE chặn hai chủ đề đang chọn trong một đợt | 12 §6.2 |
| `post.draft_create` | Tạo `posts` (`origin='daily'`, `status='draft'`) + `post_revisions` số 1 + `post_media`; đặt `current_revision_id` | 12 §6.3–6.5 |
| `post.draft_revise` | Thêm `post_revisions` mới, đổi `current_revision_id`, điều kiện `posts.version`; chỉ khi `status IN ('draft','returned')` | 12 §6.3, §6.4 |
| `autopost.set_theme` | Không có `periodId`: tạo hoặc sửa kỳ `draft` của Talent (một kỳ `draft` mỗi Talent). Có `periodId`: `auto_post_periods.theme`, điều kiện `version`, chỉ khi `state IN ('draft','scheduled','running')` | 12 §8.4; [v0.6] 7-2 |
| `memory.append` | Thêm một dòng vào `talents/<id>/memories.md` dưới `pg_advisory_xact_lock` theo `talent_id` | 12 §10 |
| `proposal.prepare` | Tạo `business_proposals` (`pending`) | 12 §5.4 |
| `proposal.confirm`, `proposal.reject` | §5 | 12 §5.4 |
| `ai.task_enqueue` | Tạo `ai_runs` (`pending`) + `ai_conversations` `kind='task'` cho tác vụ nền | 12 §5.2 |
| `conversation.event` | Ghi tin `system` kèm `ui_blocks` khi module báo sự kiện ([RUNTIME_CODEX.md §8.3](RUNTIME_CODEX.md#83-cổng-sự-kiện-hội-thoại)); `operation_key = conv.event:<eventKey>` | 12 §5.1, V2-ADR-20 |
| `talent_profile.update`, `ai_instruction.write` | Lệnh của màn M-08/M-16; AI Core chỉ gọi khi xác nhận đề xuất M-17 | 12 §4.4, §5.3 |
| `post.schedule`, `post.publish_now` | Lệnh của module Bài đăng; AI Core chỉ gọi khi xác nhận thẻ của Talent | 12 §6.3, §7.2 |
| `video.plan_save`, `video.generate` | Lệnh của module Video; AI Core gọi từ công cụ `video_plan_save`, `video_generate` | 12 §9.1, V2-ADR-20 |

Ba dòng cuối thuộc module khác. Nếu module đó chưa có: xác nhận đề xuất trả `FEATURE_NOT_READY` và đề xuất giữ `pending` (thẻ của Talent tới khi hết 10 phút; đề xuất của Manager tới khi Manager hủy). Không viết tạm handler thay module.

## 4. Chống chạy lặp

`operation_key` do server sinh, không bao giờ do model hay client đặt nguyên văn. Mọi khóa (kể cả khóa dài) được băm SHA-256 trước khi khóa advisory; cột lưu khóa theo cách của bảng (BE lưu băm hex):

| Nguồn lệnh | `operation_key` |
|---|---|
| Talent/Manager gửi tin, xác nhận / từ chối trên màn hình | Do `idempotency.ts` sinh từ header `Idempotency-Key` (§3) |
| Lượt nối tiếp | `chat.followup:<runId>` |
| Công cụ AI | `tool:<runId>:<tên công cụ>:<payload_hash 16 ký tự đầu>` |
| Tác vụ theo lịch | `ai.<kind>:<chủ thể>:<ngày JST>` (ví dụ `ai.daily_themes:<talentId>:2026-12-14`) |
| Tác vụ do module gọi | do module đặt, phải ổn định cho cùng ý định (ví dụ `ai.ng_check:<postRevisionId>:<ng_list_hash>`) |

Vì khóa công cụ có `runId`, cùng một lời gọi lặp trong một lượt không ghi hai lần; lượt khác thì là ý định khác.

**Người dùng duyệt 13/12/2026, đã ghi vào 12 (C-14):** cột `domain_operations.result_ref jsonb NULL` (`CHECK jsonb_typeof = 'object'`), chỉ chứa ID và `version` của đối tượng kết quả (không có nội dung, không có dữ liệu cá nhân). Dùng để trả lại kết quả khi gọi lặp.

Tra lệnh của một lượt: khóa đã băm nên không tìm theo tiền tố; dùng `activity_logs.metadata->>'ai_run_id'` (bước 6 của §3).

## 5. Đề xuất và xác nhận

Bảng `app_private.business_proposals` (12 §5.4).

### 5.1. Tạo (`proposal.prepare`)

| Trường | Giá trị |
|---|---|
| `actor_kind`, `actor_id` | Người đang trò chuyện với AI |
| `channel` | `talent_chat` / `manager_chat` |
| `ai_run_id` | Lượt đang chạy (từ `aic:thread-run:<threadRef>`) |
| `command_type` | `post.schedule_change`, `post.publish_now` (Talent); `talent_profile.update`, `ai_instruction.write`, `office_post.create` (Manager) |
| `target_type`, `target_id`, `base_version` | Đối tượng và `version` lúc đề xuất |
| `patch` | Tham số của lệnh sẽ chạy, schema theo `command_type` ([CONG_CU_VA_MA_PHIEN.md §4](CONG_CU_VA_MA_PHIEN.md#4-thẻ-xác-nhận-và-đề-xuất)) |
| `payload_hash` | SHA-256 của (`command_type`, `target_id`, `base_version`, `patch`) |
| `expires_at` | Talent: `now() + 10 phút`. Manager: `NULL`, không hết hạn theo giờ (người dùng chốt 13/12/2026; §5.2.1) |

Trước khi tạo, chạy **kiểm trước** của lệnh đích (ví dụ bài đang ở trạng thái đặt lịch được, có ảnh/video, độ dài chỉ thị ≤ 1.000 ký tự). Kiểm trước lỗi thì trả lỗi đó cho AI, không tạo đề xuất.

Mỗi người (Talent hoặc Manager) có tối đa một đề xuất `pending` cho cùng `target_id`: tạo cái mới thì cái cũ chuyển `expired`.

### 5.2. Xác nhận (`proposal.confirm`)

Một giao dịch, qua `idempotency.run` với header `Idempotency-Key` (§3). Bấm lại cùng khóa không chạy lần hai; lần xác nhận đè (§5.2.1) là lần bấm mới, khóa mới, nên chạy được. `expectedVersion` là `base_version`, hoặc `acceptVersion` khi Manager chọn cập nhật đè.

1. `SELECT … FOR UPDATE` đề xuất. Không thấy, hoặc `actor_id` ≠ người bấm, hoặc kênh không khớp → `NOT_FOUND_OR_FORBIDDEN`.
2. `state ≠ 'pending'`: nếu `confirmed` và chính người này đã xác nhận → trả lại kết quả (bấm lại). Khác → `PROPOSAL_ALREADY_DECIDED`.
3. `expires_at IS NOT NULL AND expires_at < now()` → `state='expired'`, trả `PROPOSAL_EXPIRED`. (Chỉ thẻ của Talent có hạn.)
4. Chạy lệnh đích qua `CommandBus.execute` **trong cùng giao dịch**, actor là người bấm, `channel` của màn (`talent_app` / `admin_web`), `expectedVersion` như trên. Lệnh đích chạy mọi kiểm như khi bấm trên màn hình (từ cấm, duyệt của Manager, tài khoản SNS, trạng thái Talent).
5. Lệnh đích trả `VERSION_CONFLICT`:
   - Thẻ của Talent: `state='conflicted'`, commit, trả `PROPOSAL_CONFLICTED` (Talent nhờ AI làm lại).
   - Đề xuất của Manager: rollback, đề xuất **giữ `pending`**, trả `PROPOSAL_STALE` kèm so sánh (§5.2.1).

   Lỗi khác → rollback, đề xuất giữ `pending`, trả lỗi.
6. Thành công → `state='confirmed'`, `decided_by_kind`, `decided_by_id`, `decided_at`. Commit.
7. Sau commit: nếu hội thoại còn mở, ghi tin hệ thống vào hội thoại (`coach_messages` `origin_kind='system'` hoặc `manager_ai_messages` `sender='ai'`) với câu cố định theo `messageKey` (ví dụ 「予約しました」), để lượt sau của AI biết; tin của Talent kèm thẻ và nút bước tiếp do `flow.ts` tính, ghi ở `coach_messages.ui_blocks` (V2-ADR-20). **Không** tạo lượt AI mới.

#### 5.2.1. Đề xuất của Manager khi dữ liệu đã đổi

Người dùng chốt 13/12/2026: đề xuất của Manager **không hết hạn theo giờ**. Thay vào đó, lúc xác nhận hệ thống phát hiện đối tượng đã đổi phiên bản và để Manager tự quyết.

- `GET /admin/proposals/{id}` trả thêm `currentVersion`. Khác `base_version` thì M-17 hiện cảnh báo 「提案のあとに内容が変更されています」 trước khi Manager bấm.
- `PROPOSAL_STALE` (409) có `details`: `baseVersion`, `currentVersion`, `changedAt`, `changedBy` (tên người sửa, lấy từ dòng `activity_logs` mới nhất của đối tượng; không có thì bỏ trống), và `compare`: với từng ô trong `patch`, giá trị lúc đề xuất, giá trị hiện tại, giá trị đề xuất. Chỉ thị AI (`ai_instruction.write`) so cả văn bản.
- M-17 cho ba lựa chọn:
  1. 「このまま更新する」: gọi lại `confirm` với thân `{ acceptVersion: currentVersion }` và `Idempotency-Key` mới. Ghi đè **chỉ các ô trong `patch`**; ô khác giữ bản mới của người kia. Nếu giữa lúc xem và lúc bấm có người sửa nữa → lại `PROPOSAL_STALE` với số mới.
  2. 「AIに作り直してもらう」: `reject` đề xuất, rồi gửi tin vào hội thoại M-17 nhờ AI đọc bản mới và đề xuất lại.
  3. 「取り消す」: `reject`.
- `acceptVersion` nhỏ hơn `base_version`, hoặc khác `currentVersion` lúc chạy → `PROPOSAL_STALE`, không ghi.
- Danh sách chờ không phình: mỗi Manager có tối đa một đề xuất `pending` cho cùng `target_id` (§5.1).

### 5.3. Từ chối, hết hạn

- `proposal.reject`: `state='rejected'` + người quyết.
- Job mỗi phút: `UPDATE … SET state='expired' WHERE state='pending' AND expires_at < now()`. SSE của hội thoại đó (nếu đang mở) nhận sự kiện `proposal_state`.

## 6. Giới hạn tần suất

Đếm cửa sổ cố định trong Redis (`INCR` + `EXPIRE`), theo người:

| Giới hạn | Mặc định | Biến |
|---|---|---|
| Tin chat mỗi phút | 6 | `AGENT_RATE_PER_MINUTE` |
| Tin chat mỗi ngày | 200 | `AGENT_RATE_PER_DAY` |
| Lời gọi `sql_read` mỗi lượt | 8 (giới hạn cứng; prompt Talent khuyên 3, [PROMPT_VA_TAC_VU.md §1.1](PROMPT_VA_TAC_VU.md)) | `SQL_READ_PER_TURN` |
| Lời gọi công cụ ghi mỗi lượt | 5 | `TOOL_WRITES_PER_TURN` |

Vượt → `RATE_LIMITED` kèm `details.retryAfterSeconds`. Redis lỗi khi đếm: cho qua và ghi cảnh báo (giới hạn tần suất không được làm sập chat). `rate-limit.ts` của BE (bảng `auth_rate_buckets`) dành cho đăng nhập; không dùng cho chat, vì mỗi tin sẽ thêm một lần ghi Postgres.

## 7. Mã lỗi chung

Dùng chung cho REST, cổng MCP và `/mcp`. Danh sách đầy đủ và mã HTTP: [API_VA_SU_KIEN.md §4](API_VA_SU_KIEN.md#4-mã-lỗi).
