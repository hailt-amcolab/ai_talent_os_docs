# AI Core v2 — Bộ chạy Codex (worker)

**Bản 1.2 · 14/12/2026.** Thuộc bộ [AI Core v2](README.md).

Quy ước: **[POC]** đánh dấu tên lệnh, tên sự kiện, khóa cấu hình hoặc hành vi của Codex chưa có trong tài liệu chính thức; agent chốt bằng POC trên server thử và ghi vào [Kế hoạch §1.2](KE_HOACH_POC_VA_TRIEN_KHAI.md#12-bảng-ánh-xạ-giao-thức).

Tài liệu Codex đọc lại ngày 14/12/2026 (README app-server, trang cấu hình, trang đăng nhập):

- **Có trong tài liệu:** `thread/start`, `thread/resume`, `thread/settings/update`, `turn/start`, `turn/settings/update`, `thread/archive` (từ chối thread đang chạy), `thread/delete`, `model/list`, `account/read`, `account/rateLimits/read`; thông báo `thread/started`, `thread/closed`, `item/started`, `item/completed`. Khóa cấu hình `features.shell_tool`, `model_instructions_file`, `developer_instructions`, `web_search`, `approval_policy`, `sandbox_mode`, `model_reasoning_effort`, `model_auto_compact_token_limit`, `cli_auth_credentials_store`, `mcp_servers.<id>.url`, `mcp_servers.<id>.bearer_token_env_var`.
- **Chưa thấy:** tham số prompt hệ thống, model, mức suy luận, khuôn JSON của `thread/start`/`turn/start`; thông báo chữ stream, kết thúc lượt, đếm token; tên lệnh ngắt lượt; lệnh gỡ thread khỏi RAM; cách tắt công cụ sửa file; cách đưa ảnh vào lượt; lệnh xuất kiểu giao thức.

Vì vậy mọi chỗ chạm Codex đi qua **một** giao diện `CodexEngine` (§1). Code còn lại viết và kiểm theo giao diện đó với app-server giả (§10); phần cài đặt thật viết sau khi POC-02/04/05/10 cho kết quả.

Ghim phiên bản Codex CLI trong image. Không tự nâng; nâng thì chạy lại POC-02/04 và bộ kiểm hợp đồng (§10.2).

## 1. Giao diện `CodexEngine`

Một tiến trình app-server ứng với một đối tượng `CodexEngine`, nối qua cầu nối TCP của container ([VAN_HANH.md §1.1](VAN_HANH.md#11-cầu-nối-bridgemjs)). Chỉ file `ai-codex/engine/app-server.ts` biết tên lệnh JSON-RPC.

```ts
type Effort = 'low' | 'medium' | 'high'
type Group = 'talent' | 'manager' | 'task' | 'news'

type ThreadOptions = {
  model: string                 // [POC] tham số thread/start hoặc thread/settings/update; không có thì dùng model của config.toml
  effort: Effort
  // Prompt hệ thống KHÔNG truyền ở đây: nạp theo nhóm bằng model_instructions_file (§3)
}

type TurnInput = {
  text: string                  // đầu vào đã dựng (PROMPT_VA_TAC_VU.md §3)
  images?: { containerPath: string }[]   // [POC] chỉ media_analysis; đường dẫn TRONG container, ví dụ /codex/tmp/<runId>/1.jpg
}

type TurnOptions = {
  effort?: Effort               // [POC] turn/settings/update; không đổi được thì dùng mức của thread
  outputSchema?: object         // [POC]; không hỗ trợ thì bỏ qua, worker kiểm bằng zod
  timeoutMs: number
}

type EngineEvent =
  | { kind: 'delta'; text: string }
  | { kind: 'tool'; name: string; phase: 'start' | 'end'; ok?: boolean }
  | { kind: 'message'; text: string }
  | { kind: 'usage'; inputTokens: number; cachedInputTokens: number; outputTokens: number;
      reasoningTokens: number; contextWindow: number | null }          // của LƯỢT NÀY
  | { kind: 'quota'; remainingPercent: number; resetsAt: Date }
  | { kind: 'completed'; status: 'ok' | 'interrupted' | 'failed'; errorCode?: EngineErrorCode; turnRef: string }

type EngineErrorCode = 'QUOTA_EXHAUSTED' | 'AUTH_FAILED' | 'CONTEXT_OVERFLOW' | 'PROTOCOL' | 'UNKNOWN'

interface TurnHandle {
  turnRef: string               // → ai_runs.engine_ref, ai_usage_events.request_ref
  events: AsyncIterable<EngineEvent>   // kết thúc sau 'completed'
  interrupt(): Promise<void>
}

interface CodexEngine {
  readonly procId: string       // ví dụ 'talent-1'
  readonly group: Group
  readonly endpoint: string     // ví dụ '172.30.0.21:4500'
  start(): Promise<{ codexVersion: string }>   // kết nối TCP + 'AUTH <token>' + bắt tay JSON-RPC
  startThread(o: ThreadOptions): Promise<{ threadRef: string }>
  resumeThread(threadRef: string, o: ThreadOptions): Promise<void>   // lỗi → ThreadLostError
  startTurn(threadRef: string, input: TurnInput, o: TurnOptions): Promise<TurnHandle>
  readQuota(): Promise<{ remainingPercent: number; resetsAt: Date; exhausted: boolean }>
  readonly exited: Promise<{ reason: 'socket_closed' | 'stopped' }>
  stop(): Promise<void>         // đóng socket: cầu nối dừng tiến trình con
}
```

Bảng ánh xạ dự kiến, **điền lại theo POC**:

| Hàm | Lệnh / sự kiện Codex dự kiến |
|---|---|
| bắt tay trong `start` | `initialize` [POC] |
| `startThread` | `thread/start`; model, mức suy luận: tham số [POC] hoặc `thread/settings/update` |
| `resumeThread` | `thread/resume` |
| `startTurn` | `turn/start`; mức suy luận theo lượt: `turn/settings/update` [POC]; khuôn JSON [POC] |
| `interrupt` | [POC] (README nói có ngắt lượt, chưa nêu tên lệnh) |
| `delta`, `message` | thông báo chữ [POC]; `item/completed` loại tin agent |
| `tool` | `item/started` / `item/completed` loại gọi công cụ MCP |
| `usage` | thông báo đếm token [POC] |
| `completed` | thông báo kết thúc lượt [POC] |
| `readQuota` | `account/rateLimits/read` |
| gỡ thread | không có lệnh: ngắt và kết nối lại tiến trình (§2) |

Khi bắt đầu POC: chạy `codex app-server --help` trong image đã ghim. Nếu có lệnh xuất kiểu TypeScript hoặc JSON Schema của giao thức, sinh kiểu vào `ai-codex/engine/protocol-types/` cùng số phiên bản. Không có thì ghi lại các thông báo thật của một lượt (POC-02) làm mẫu.

## 2. Quản lý tiến trình (`process-pool.ts`)

- Danh sách tiến trình cố định, khớp các service Codex của compose ([VAN_HANH.md §5](VAN_HANH.md#5-compose)): `CODEX_PROCS` = `talent-1=172.30.0.21:4500,talent-2=172.30.0.22:4500,manager-1=172.30.0.31:4500,task-1=172.30.0.41:4500,news=172.30.0.51:4500`. Phần trước dấu `-` cuối là nhóm (`news` không có số).
- Lúc khởi động: sinh `config.toml` và file prompt cho từng nhóm (§3), rồi `start()` song song. Lỗi kết nối thì thử lại với giãn cách 1, 2, 4… tối đa 60 giây.
- `exited` resolve (socket đóng: tiến trình con chết, container khởi động lại, bị OOM): đánh dấu engine chết; lượt đang chạy kết thúc lỗi `CODEX_PROCESS_EXITED` (§7); xóa các thread của nó khỏi bảng nóng; kết nối lại (tiến trình mới).
- **Bảng nóng** trong RAM của worker: `threadRef → { procId, lastUsedAt }`. Một thread chỉ ở một tiến trình tại một lúc; muốn mở ở tiến trình khác thì tiến trình đang giữ phải đã được khởi động lại hoặc đã chết, nếu không hai tiến trình cùng ghi một file thread.
- Chọn tiến trình cho lượt: tiến trình đang giữ thread nếu còn sống; không thì tiến trình cùng nhóm có ít lượt đang chạy nhất.
- Mỗi tiến trình tối đa `CODEX_TURNS_PER_PROC` lượt song song (chốt sau POC-03). Tổng toàn worker tối đa `CODEX_MAX_CONCURRENT_TURNS`.
- **Khởi động lại theo vòng** (thay cho gỡ thread): lúc 03:00, và khi một tiến trình giữ hơn `CODEX_MAX_HOT_THREADS` (mặc định 150) thread: ngừng giao lượt mới cho nó, đợi lượt đang chạy xong (tối đa 60 giây), `stop()` rồi `start()`. Thread của nó mở lại từ đĩa ở lượt sau.
- Chỉ chạy **một** worker (người dùng chốt 13/12/2026). Cần thêm sức thì thêm service Codex, không thêm worker.

## 3. Cấu hình từng nhóm

Worker ghi đè lúc khởi động, vào `/codex-homes/<nhóm>/` (trong container Codex là `/codex/`):

```toml
model = "<CODEX_MODEL_CHAT>"                  # nhóm task/news: CODEX_MODEL_TASK
model_reasoning_effort = "low"
model_instructions_file = "/codex/prompt.md"  # prompt hệ thống của nhóm (PROMPT_VA_TAC_VU.md §1), thay chỉ dẫn lập trình mặc định
approval_policy = "never"
sandbox_mode = "read-only"
web_search = "disabled"                       # nhóm news: "live". Phải ghi rõ: mặc định là "cached"
cli_auth_credentials_store = "file"
model_auto_compact_token_limit = <95% cửa sổ ngữ cảnh>

[features]
shell_tool = false                            # tắt lệnh shell (POC-10 kiểm)
# [POC-10] tắt công cụ sửa file (apply_patch) và tính năng ghi nhớ của Codex ($CODEX_HOME/memories) nếu có khóa

[mcp_servers.talent_tools]                    # chỉ nhóm talent; nhóm manager: manager_tools, cổng MANAGER_MCP_PORT
url = "http://172.30.0.10:<TALENT_MCP_PORT>/mcp"
bearer_token_env_var = "CODEX_LOCAL_MCP_TOKEN"
```

| Nhóm | `prompt.md` | MCP | `web_search` | Model | Mức suy luận mặc định |
|---|---|---|---|---|---|
| `talent` | `agent.talent@n` | `talent_tools` | `disabled` | `CODEX_MODEL_CHAT` | `low` |
| `manager` | `agent.manager@n` | `manager_tools` | `disabled` | `CODEX_MODEL_CHAT` | `low` |
| `task` | phần đầu chung của `task.*` | không | `disabled` | `CODEX_MODEL_TASK` | theo tác vụ |
| `news` | phần đầu chung + `task.daily_news` | không | `live` | `CODEX_MODEL_TASK` | `medium` |

- **Prompt theo nhóm, không theo thread:** tài liệu Codex chỉ cho thay prompt hệ thống bằng khóa cấu hình. Đổi phiên bản prompt = ghi lại `prompt.md` rồi khởi động lại theo vòng các tiến trình của nhóm (§2). Thread đang mở giữ prompt cũ tới khi chuyển thread; `ai_runs.prompt_version` ghi phiên bản của tiến trình chạy lượt.
- Phần riêng của từng tác vụ nền nằm trong khối `<task>` của lượt (PROMPT_VA_TAC_VU §1.3).
- **Ghi nhớ của Codex phải tắt:** Codex có thư mục ghi nhớ và DB trạng thái trong `CODEX_HOME`. Một `CODEX_HOME` phục vụ nhiều Talent, nên ghi nhớ của Codex có thể đem chuyện của Talent này sang thread của Talent khác. POC-10 tìm khóa tắt và kiểm; không tắt được thì dừng, Tech Lead quyết.
- Tắt shell là điều kiện đi tiếp ([BAO_MAT_VA_RUI_RO.md §3](BAO_MAT_VA_RUI_RO.md#3-prompt-injection-và-ai-tự-hành-động)).

## 4. Thread (`threads.ts`)

| Hàm | Làm gì |
|---|---|
| `ensureDaily(talentId, now)` | [KIEN_TRUC.md §2.2](KIEN_TRUC.md#22-mỗi-lượt-chat-tìm-thread-thế-nào). Trả `{ conversationId, threadRef, procId, sessionCode, isNew, rolloverPending }` |
| `ensureManager(managerId)` | Như trên cho hội thoại M-17 đang mở của Manager |
| `openTask(kind, subject)` | Tạo `ai_conversations` `kind='task'` + `startThread` trên nhóm `task` (hoặc `news`) |
| `rollover(conversationId)` | §5 |
| `recordFill(conversationId, usage)` | §5 |

Mở thread mới, theo thứ tự: tạo dòng `ai_conversations` (`state='active'`, `day` nếu `daily`) → cấp mã phiên ([CONG_CU_VA_MA_PHIEN.md §1](CONG_CU_VA_MA_PHIEN.md#1-mã-phiên)) → dựng gói ngữ cảnh → `startThread` → ghi `engine_ref`, `context_manifest`. Gói ngữ cảnh đi vào **lượt đầu** cùng đầu vào của lượt đó, không phải một lượt riêng.

Hai yêu cầu cùng mở thread ngày cho một Talent: khóa `pg_advisory_xact_lock(hashtext('aic:daily:' || talentId))` khi tạo dòng; partial UNIQUE (`talent_id`, `day`) của 12 §5.2a là lớp chặn thứ hai.

## 5. Đo mức đầy và chuyển thread

```
mức đầy = (inputTokens + outputTokens của LƯỢT VỪA CHẠY) ÷ contextWindow
```

Dùng số của lượt cuối, không cộng dồn: mỗi lượt Codex gửi lại cả thread, nên `inputTokens` của lượt cuối chính là kích thước thread.

- Tính **sau khi lượt xong**. Lưu `last_input_tokens`, `last_output_tokens`, `fill_ratio` vào `ai_conversations`.
- Ngưỡng tính theo **số token tuyệt đối**, vì cửa sổ ngữ cảnh của model (khoảng 200.000 token trở lên) lớn hơn nhiều mức thread nên giữ để tiết kiệm hạn mức. Tỉ lệ theo cửa sổ chỉ là lưới an toàn. Cách ra con số: [KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3](KE_HOACH_POC_VA_TRIEN_KHAI.md#13-con-số-ước-tính-trước-poc).
- `last_input_tokens ≥ CODEX_SUMMARY_AT_TOKENS` (42.000) hoặc mức đầy ≥ 0,70: xếp `conversation_summary` (một lần mỗi hội thoại) vào `ai-tasks`. Đầu vào là các tin cũ hơn N tin gần nhất; kết quả ghi `ai_conversations.summary`.
- `last_input_tokens ≥ CODEX_THREAD_MAX_TOKENS` (60.000) hoặc mức đầy ≥ 0,85: `rollover_pending = true`.
- Chống lặp: thread vừa tạo do chuyển thread thì không chuyển tiếp trong 3 lượt đầu. Lượt đầu của thread mới đã ≥ `CODEX_SUMMARY_AT_TOKENS`: gửi cảnh báo vận hành (gói ngữ cảnh quá lớn), không chuyển.
- `rollover`: chờ tóm tắt tối đa 2 giây (đọc lại `summary`); dòng cũ `state='rolled'`, `closed_at`; dòng mới `previous_conversation_id` = cũ, `summary` chép từ dòng cũ; mở thread mới như §4; xóa mã phiên cũ.
- Codex không báo `contextWindow`: dùng `CODEX_CONTEXT_WINDOW`. Không báo token: ước lượng 1 token cho 1,2 ký tự tiếng Nhật đã gửi và nhận, dùng 90% các ngưỡng trên.

## 6. Một lượt trên thread ngày hoặc thread M-17

`run-turn.ts`. Dùng cho **mọi** lượt chạy trên thread ngày (`chat`, `daily_themes`, `scheduled_message`, `review`) và thread M-17 (`manager_chat`). Tác vụ trên thread dùng một lần đi theo §8.2.

### 6.1. Mỗi thread một lượt tại một lúc

Codex không chạy hai lượt song song trên một thread, và `aic:thread-run` chỉ giữ một `runId`. Vì vậy trước khi chạy, worker giữ khóa theo **chủ** của thread (không theo `threadRef`, để khóa còn đúng qua lần chuyển thread):

- Khóa: `SET aic:thread-busy:<daily:talentId | manager:managerId> <runId> NX PX 120000`. Heartbeat (§6.3) gia hạn; xong lượt thì xóa bằng so-rồi-xóa (script Lua: chỉ xóa nếu giá trị là `runId` của mình).
- Không lấy được khóa: trả lượt về `pending` và đưa job về hàng đợi với độ trễ 1 giây (BullMQ `moveToDelayed`, không tính là một lần thử). Lượt `chat` đứng ở hàng `agent-interactive` nên được lấy trước tác vụ theo lịch.
- Hệ quả: tin nhắn sáng đang chạy thì lượt chat của cùng Talent chờ vài giây; SSE gửi `queued` (API §3).

### 6.2. Trình tự

```ts
async function runThreadTurn(runId: string, job: Job) {
  const run = await runs.claim(runId)            // UPDATE ai_runs SET state='running', lease_token, lease_until=now()+60s
                                                 //   WHERE id=$1 AND state='pending' RETURNING …; không được → bỏ
  if (!run) return
  if (!(await threadLock.acquire(run))) { await runs.unclaim(run); return job.moveToDelayed(Date.now() + 1000) }
  try {
    if (await quota.isExhausted()) return runs.finish(run, 'failed', 'QUOTA_EXHAUSTED')
    let t = run.talentId ? await threads.ensureDaily(run.talentId, now()) : await threads.ensureManager(run.managerId)
    if (t.rolloverPending) t = await threads.rollover(t.conversationId)
    const code = await sessionCodes.ensure(t)                       // { code, isNew }
    const isChat = run.kind === 'chat' || run.kind === 'manager_chat'
    const pending = isChat ? await messages.unanswered(run) : null
    const changes = await context.diff(t)
    const input = render.turnInput({ pack: t.isNew ? await context.build(t) : null,
                                     code: code.isNew ? code.code : null, changes,
                                     task: isChat ? null : taskBlock(run), pending })
    await redis.set(`aic:thread-run:${t.threadRef}`, run.id, 'PX', 120000)
    await runs.markStarted(run, { conversationId: t.conversationId, manifest: changes.manifest,
                                  inputMessageIds: pending?.ids ?? [] })
    sse.publish(run.id, { type: 'started' })
    const turn = await pool.engineFor(t).startTurn(t.threadRef, { text: input },
                   { effort: effortOf(run.kind), timeoutMs: timeoutOf(run.kind) })
    const { done, usage, collected } = await stream(run, t, turn, isChat)   // §6.3
    if (isChat) await runs.finishWithUsage(run, done, usage)               // kiểm lease_token
    else await taskResult.finishOnThread(run, done, usage, collected)       // §8.2 bước 5–6
    await threads.recordFill(t.conversationId, usage)
    await redis.del(`aic:thread-run:${t.threadRef}`)
    const next = isChat && done.status === 'ok' ? await followUp.enqueueIfUnanswered(run) : null
    if (next) sse.publish(run.id, { type: 'next_run', runId: next.runId })
    sse.publish(run.id, { type: 'done', state: done.status === 'ok' ? 'succeeded' : 'failed', errorCode: done.errorCode })
  } finally { await threadLock.release(run) }
}
```

### 6.3. Đọc sự kiện của lượt

```ts
for await (const ev of turn.events) {
  if (ev.kind === 'delta')   { const r = filter.push(ev.text); if (r.blocked) { await turn.interrupt(); throw new SecretLeak() }
                               if (r.text && isChat) sse.publish(run.id, { type: 'delta', text: r.text }) }
  if (ev.kind === 'tool')    sse.publish(run.id, { type: 'tool', name: ev.name, phase: ev.phase, ok: ev.ok })
  if (ev.kind === 'message') { const r = filter.final(ev.text); if (r.blocked) { await turn.interrupt(); throw new SecretLeak() }
                               if (isChat) { if (held) await saveAi(held)                 // tin trước: ghi kèm thẻ gọi trước nó
                                             held = { text: r.text, cards: await cards.take(run.id) } }
                               else collected.push(r.text) }                                       // tác vụ: văn bản là JSON
  if (ev.kind === 'usage')   usage = ev
  if (ev.kind === 'completed') done = ev
}
if (isChat && held) await saveAi({ ...held, cards: [...held.cards, ...await cards.take(run.id)] })  // tin cuối + thẻ gọi sau nó
// saveAi: messages.appendAi(run, t, text, cards): INSERT coach_messages kèm ui_blocks = cards, trong giao dịch có kiểm lease, rồi SSE { type: 'message', messageId, body, uiBlocks }
```

Tin cuối của lượt chỉ được ghi khi lượt xong, để gắn được cả thẻ AI gọi sau câu trả lời (`coach_messages` chỉ INSERT, không sửa `ui_blocks` được sau). Chữ vẫn chạy qua `delta` như cũ; thẻ đã hiện qua sự kiện `card`. `cards.take` đọc và xóa `aic:run-cards:<runId>`. Lượt thất bại: tin đang giữ vẫn ghi (như quy tắc hủy ở §6.4), thẻ thì bỏ.

Heartbeat mỗi 5 giây chạy song song: gia hạn lease của `ai_runs`, khóa thread (§6.1), `aic:thread-run`; đọc `cancel_requested_at`.

### 6.4. Quy tắc

- **Lease:** 60 giây, heartbeat 5 giây. Mọi ghi kết thúc lượt có `WHERE lease_token = $token`; không khớp thì bỏ kết quả. Lượt `running` quá `lease_until` 2 phút: job dọn mỗi phút đặt `state='unknown'`, `error_code='LEASE_EXPIRED'`, xóa khóa thread nếu còn giữ `runId` đó.
- **Hủy:** heartbeat thấy `cancel_requested_at` → `turn.interrupt()`; kết thúc `failed`, `CANCELLED`. Tin đã có sự kiện `message` vẫn được lưu.
- **Bộ lọc bí mật** ([BAO_MAT_VA_RUI_RO.md §3.1](BAO_MAT_VA_RUI_RO.md#31-bộ-lọc-bí-mật)): giữ lại `SECRET_FILTER_TAIL` (128) ký tự cuối chưa đẩy, để bắt mẫu bị cắt giữa hai delta. Trúng mẫu: ngắt lượt, SSE `error` `SECRET_IN_OUTPUT`, **không** lưu chữ đã chặn, ghi `activity_logs` (`actor_kind='system'`, `action='ai.secret_blocked'`, `metadata` chỉ có tên mẫu), cảnh báo vận hành.
- **Văn bản xác nhận:** lời model "đã lưu" không phải bằng chứng. App hiện kết quả công cụ từ sự kiện `tool` / `proposal`.
- **Tin chưa trả lời:** tin của người dùng không nằm trong `inputMessageIds` của lượt nào (`ai_runs.context_manifest.inputMessageIds`). Chỉ khi lượt chat **thành công** mà còn tin như vậy thì tạo lượt `chat` mới (`operation_key = chat.followup:<runId>`), gửi `next_run` trước `done`. Thứ tự: kết thúc lượt cũ (giao dịch 1) → tạo lượt mới (giao dịch 2; partial UNIQUE giờ cho phép) → `next_run` → `done`. Lượt `failed`/`unknown`: tin trong lượt đó coi như đã xử lý; app hiện lỗi và nút gửi lại (tin mới, `Idempotency-Key` mới).
- **Kết thúc lượt** ghi một dòng `ai_usage_events` (`talent_id`, NULL với Manager; `ai_run_id`, `model`, token, `request_ref = turnRef`, `quota_remaining_percent` nếu biết, `cost_amount` NULL).
- Lượt theo lịch (`daily_themes`, `scheduled_message`, `review`) chạy trên thread ngày nên **có** công cụ và mã phiên như chat; AI gọi công cụ ghi trong lượt này thì lệnh ghi bình thường.

## 7. Lỗi và phục hồi

| Lỗi | Phát hiện | Xử lý |
|---|---|---|
| Hết hạn mức | `completed.errorCode='QUOTA_EXHAUSTED'` hoặc `readQuota().exhausted` | Cờ `aic:quota:exhausted` tới `resetsAt`; lượt `failed` `QUOTA_EXHAUSTED`; thông báo Manager một lần; job nền giữ lại (BullMQ `delay` tới `resetsAt`) |
| Đạt 80% | `readQuota` mỗi 5 phút | Thông báo Manager một lần mỗi tuần (`aic:quota:notified:<tuần>`) |
| Tiến trình chết giữa lượt | `exited` | `CODEX_PROCESS_EXITED`. Nếu lượt chưa có lệnh ghi nào (`domain_operations` theo khóa `tool:<runId>:%` rỗng) **và** `attempts` của dòng `domain_operations` sinh ra lượt (`ai_runs.operation_id`) < 2: tăng `attempts`, đưa lượt về `pending` (xóa `lease_token`, `lease_until`), xếp lại job; lượt chạy lại trên tiến trình khác, mở thread từ đĩa hoặc dựng lại. Ngược lại: `failed`, báo lỗi cho người dùng |
| Quá giờ | `AGENT_COMPUTE_TIMEOUT_MS` (`chat`, `manager_chat`, `scheduled_message`: 90 giây) hoặc `TASK_COMPUTE_TIMEOUT_MS` (mọi loại khác: 180 giây) | `interrupt`, `TIMEOUT` |
| Mất file thread | `resumeThread` ném `ThreadLostError` | Dựng lại từ Postgres (KIEN_TRUC §2.2 bước 3) |
| Lỗi đăng nhập ChatGPT | `AUTH_FAILED` | `CODEX_AUTH_FAILED`; cờ `aic:auth:failed`; dừng lấy job mới ở mọi nhóm; API trả `AI_UNAVAILABLE`; thông báo Manager và cảnh báo vận hành; cần đăng nhập lại ([VAN_HANH.md §4](VAN_HANH.md#4-đăng-nhập-chatgpt)) |
| Cầu nối từ chối kết nối | không nhận `OK` | Cảnh báo vận hành (sai `CODEX_BRIDGE_TOKEN` hoặc có kết nối lạ đang giữ); thử lại như §2 |
| Bộ lọc bí mật trúng | `secretFilter` | Như §6.4. Mẫu là trường của `auth.json`: đăng nhập lại ChatGPT để vô hiệu phiên cũ |
| Mã phiên bị từ chối | cổng trả `SESSION_CODE_INVALID` | AI tự gọi lại với mã trong thread. Lượt sau worker kiểm và cấp mã mới nếu cần |
| JSON sai khuôn (tác vụ) | zod | Gửi lượt sửa trên cùng thread: "前回の出力は形式が正しくありません。JSONのみで再出力してください。" kèm lỗi zod. Vẫn sai → `TASK_OUTPUT_INVALID` |
| Ngữ cảnh tràn | `CONTEXT_OVERFLOW` | Chuyển thread ngay, chạy lại lượt một lần |

Lệnh nghiệp vụ có chống chạy lặp và kiểm `version` ([LOP_KIEM_SOAT_GHI.md §4](LOP_KIEM_SOAT_GHI.md#4-chống-chạy-lặp)), nên lượt chạy lại không ghi trùng.

## 8. Tác vụ nền

### 8.1. Cổng cho module khác

```ts
interface AiTaskPort {
  // Gọi trong giao dịch của module. Tạo domain_operations + ai_runs(pending) + outbox 'ai.task_requested'.
  enqueue(tx: Tx, req: {
    kind: TaskKind; talentId: string | null; managerId?: string | null   // đúng MỘT trong hai, trừ daily_news (12 §5.2)
    subject: { type: string; id: string }
    operationKey: string                            // ổn định cho cùng ý định
    input: Record<string, unknown>                  // chỉ ID và tham số, không nội dung dài
  }): Promise<{ runId: string; replayed: boolean }>
}

interface AiTaskResultHandler<K extends TaskKind> {
  kind: K
  // Worker gọi trong GIAO DỊCH kết thúc lượt, sau khi output qua zod. Ném lỗi → rollback, lượt failed.
  apply(tx: Tx, run: AiRun, output: TaskOutput<K>): Promise<void>
  // Lượt thất bại hẳn (TASK_OUTPUT_INVALID, TIMEOUT…). Module tự quyết bước tiếp.
  onFailed(tx: Tx, run: AiRun, errorCode: string): Promise<void>
}
```

Module đăng ký handler ở composition root (`src/container.ts` của repo BE). Chưa có handler cho một `kind` thì worker không lấy job loại đó (job nằm chờ), và `enqueue` trả `FEATURE_NOT_READY`.

Outbox `ai.task_requested` đi qua vòng quét outbox đang có của worker BE; xử lý sự kiện là thêm job `ai-tasks` với `jobId = runId`.

### 8.3. Cổng sự kiện hội thoại

V2-ADR-20. Module Bài đăng, Video báo việc vừa xảy ra để hội thoại T-11 có tin và nút bước tiếp, **không** tạo lượt AI.

```ts
interface ConversationEventPort {
  // Gọi trong giao dịch của module. Lệnh `conversation.event`, operation_key = conv.event:<eventKey> (gọi lặp không ghi hai lần).
  // Ghi coach_messages (sender='coach', origin_kind='system', body = câu cố định theo messageKey,
  //   ui_blocks = [thẻ của sự kiện nếu có, thẻ `choices` với allowedActions do flow.ts tính sau sự kiện]).
  // Hội thoại không mở hoặc Talent không in_use: vẫn ghi tin, không làm gì khác.
  post(tx: Tx, ev: {
    talentId: string
    eventKey: string                                   // ví dụ video.completed:<videoGenerationId>
    messageKey: string                                 // câu trong tệp câu chữ của BE
    card?: { card: CardKind; refId: string }
  }): Promise<{ messageId: string; replayed: boolean }>
}
```

| Sự kiện (module) | `messageKey` (câu theo bản mẫu, tạm) | `card` |
|---|---|---|
| `video.completed` (Video) | 「動画ができたよ！確認してね」 | `video_review` |
| `video.failed` (Video) | câu báo lỗi, không tính phí (Q&A表 No.62) | không |
| `video.discarded` (Video) | câu xác nhận đã bỏ | không (nút ở `choices`) |
| `post.scheduled` (Bài đăng) | 「予約しました」 | `schedule_info` |

Push cho sự kiện do module gửi như hiện nay (nội dung push không thuộc bộ này). Lượt AI sau thấy tin này dưới dạng `<system_event>` ([PROMPT_VA_TAC_VU.md §3](PROMPT_VA_TAC_VU.md#3-đầu-vào-của-một-lượt)).


### 8.2. Chạy một tác vụ (`run-task.ts`)

1. Lấy job `ai-tasks` → `runs.claim`.
2. `daily_themes`, `scheduled_message`, `review`: chạy bằng `runThreadTurn` (§6), rồi làm bước 5–6 với văn bản đã gom. Loại khác: `threads.openTask` trên nhóm `task` (`daily_news` trên nhóm `news`).
3. Dựng đầu vào theo [PROMPT_VA_TAC_VU.md §5](PROMPT_VA_TAC_VU.md#5-tác-vụ-nền) (worker đọc dữ liệu cần thiết; thread nhóm `task` không có công cụ).
4. `startTurn` với `outputSchema` và mức suy luận của tác vụ. Gom các sự kiện `message`; văn bản cuối phải là JSON.
5. Parse JSON → zod. Sai: một lượt sửa (§7).
6. Một giao dịch: handler `apply` + `ai_runs` `succeeded` + `ai_usage_events`. Thread `task`: `ai_conversations.state='closed'`; file thread để job dọn.

Ưu tiên trong hàng `ai-tasks` (BullMQ `priority`, số nhỏ trước): `ng_check`/`ng_rewrite`/`post_time` = 1 (Talent đang chờ đặt lịch); `scheduled_message`/`review`/`daily_themes`/`daily_news` = 2; `post_draft`/`video_script`/`media_analysis`/`instruction_test` = 3; `conversation_summary` = 4.

## 9. Cấu trúc mã

Repo đích: `ai-talent-os-be` (Node.js 22, TypeScript strict, Hono + `@hono/zod-openapi`, Prisma 7, BullMQ, ioredis, zod; phiên bản theo lockfile). **Dùng lại** những gì repo đã có, không viết lại:

| Có sẵn trong repo BE | Dùng cho |
|---|---|
| `src/control/transaction.ts`, `advisory-lock.ts`, `canonical-json.ts`, `version.ts` | Giao dịch, khóa, băm payload, kiểm `version` của Control Plane |
| `src/control/idempotency.ts` (header `Idempotency-Key`, `domain_operations`) | Chống gửi trùng ở REST |
| `src/control/outbox.ts`, `activity-log.ts`, `email-delivery.ts` | Outbox, nhật ký, email vận hành |
| `src/control/rate-limit.ts` | Chỉ cho đăng nhập (bảng `auth_rate_buckets`); giới hạn chat dùng Redis (LOP_KIEM_SOAT_GHI §6) |
| `src/core/errors.ts`, `src/http/errors.ts` | Mã lỗi và khuôn lỗi REST (API_VA_SU_KIEN §4) |
| `src/infra/queue/queue.ts`, `src/worker-runtime.ts` | BullMQ (thêm hàng `agent-interactive`, `ai-tasks`), vòng đời worker |
| `src/infra/storage/` | Đọc/ghi Storage |
| `src/architecture.test.ts` | Thêm kiểm hướng import (V2-T13) |

Thư mục mới:

```
src/ai-codex/
  engine/
    types.ts            CodexEngine, EngineEvent… (§1)
    app-server.ts       cài đặt thật: TCP tới cầu nối + JSON-RPC (sau POC)
    fake.ts             app-server giả cho kiểm thử (§10)
    protocol-types/     kiểu sinh từ bản Codex đã ghim (nếu có)
  process-pool.ts       §2
  codex-config.ts       sinh config.toml + prompt.md (§3)
  threads.ts            §4, §5
  thread-lock.ts        §6.1
  context/              build.ts (gói 8 phần), diff.ts, render.ts
  prompts/registry.ts   prompt theo tên@phiên bản (PROMPT_VA_TAC_VU §1)
  prompts/guides/       guide.<nghiệp vụ>@n và bảng stage → guide (PROMPT_VA_TAC_VU §1.4)
  prompts/evals/        <tên>.jsonl bộ ca thử từng phần; tools/codex-eval.ts chạy bằng `npm run codex:eval -- <tên>` (PROMPT_VA_TAC_VU §1.5)
  session-code.ts       CONG_CU_VA_MA_PHIEN §1
  flow.ts               stage + allowedActions (CONG_CU_VA_MA_PHIEN §6.3), hàm thuần
  cards.ts              aic:run-cards, kiểm thẻ của ui_show
  conversation-events.ts ConversationEventPort (§8.3)
  run-turn.ts           §6
  run-task.ts           §8
  tasks/<kind>.ts       schema zod + dựng đầu vào của từng tác vụ
  scheduler.ts          lịch trong ngày (KIEN_TRUC §4)
  quota.ts              §7, KIEN_TRUC §8
  secret-filter.ts      BAO_MAT §3.1
  sse.ts                Redis Stream (API_VA_SU_KIEN §3)
  mcp-gateway/
    server.ts           hai máy chủ MCP Streamable HTTP, xác thực bearer
    talent-tools.ts     CONG_CU §3.1
    manager-tools.ts    CONG_CU §3.2
    read-core.ts        talent_search, context_read, file_read dùng chung với /mcp
    sql-read.ts         CONG_CU §5
    internal.ts         cổng nội bộ cho sql_read của /mcp (CONG_CU §3.3)
  start.ts              gắn mọi thứ trên vào worker đang có (worker-runtime), chỉ khi ENABLE_CODEX_CORE=true
src/control/            Control Plane (LOP_KIEM_SOAT_GHI), mở rộng thư mục đang có
src/modules/ai-agent/   REST + SSE (API_VA_SU_KIEN), đăng ký route như các module khác ở src/http/app.ts
deploy/codex/           Dockerfile, bridge.mjs, squid.conf (VAN_HANH)
```

Worker vẫn là **một** tiến trình `node dist/worker.js` (service `worker` của compose): vòng outbox đang có và phần AI chạy chung. `ENABLE_CODEX_CORE=false` thì `start.ts` không chạy, worker như cũ.

Hướng import: `ai-codex/` chỉ gọi module nghiệp vụ qua port đã khai (`AiTaskResultHandler`, các port đọc của `context/build.ts`); module nghiệp vụ không import `ai-codex/` ngoài `AiTaskPort` và `ConversationEventPort`.

### 9.1. Biến môi trường

| Biến | Mặc định | Ai đọc |
|---|---|---|
| `ENABLE_CODEX_CORE` | `false` | API, worker: tắt thì API trả `AI_UNAVAILABLE`, worker không chạy phần AI |
| `ENABLE_AGENT_WRITES` | `false` | Cổng MCP: tắt thì không liệt kê công cụ ghi. Đổi giá trị cần khởi động lại worker (worker khởi động lại tiến trình Codex, vì Codex đọc danh sách công cụ lúc khởi động) |
| `MCP_SQL_READ_ENABLED` | `false` | API: `/mcp` có `sql_read` (`chatgpt-mcp-spec`) |
| `DB_READ_LOG_RETENTION_DAYS` | 7 | worker |
| `CODEX_PROCS` | xem §2 | worker |
| `CODEX_HOMES_DIR` | `/codex-homes` | worker: thư mục cha của `CODEX_HOME` các nhóm (mount từ `/var/lib/talentos/codex`) |
| `CODEX_BRIDGE_TOKEN` | — (32 byte ngẫu nhiên) | worker, container Codex |
| `CODEX_LOCAL_MCP_TOKEN` | — (32 byte ngẫu nhiên) | worker, container Codex |
| `CODEX_TURNS_PER_PROC` | 4 | worker (POC-03 kiểm) |
| `CODEX_MAX_CONCURRENT_TURNS` | 12 | worker |
| `CODEX_MAX_HOT_THREADS` | 150 | worker (§2) |
| `CODEX_MODEL_CHAT`, `CODEX_MODEL_TASK` | model đa dụng chuẩn của gói (không dùng bản `-codex`); tên lấy từ `model/list` của bản đã ghim | worker |
| `CODEX_MODEL_LIGHT` | bản `mini` của model trên | worker: tác vụ nhẹ (PROMPT_VA_TAC_VU §4) |
| `CODEX_CONTEXT_WINDOW` | — | worker, khi Codex không báo |
| `CODEX_SUMMARY_AT_TOKENS` | 42000 | worker |
| `CODEX_THREAD_MAX_TOKENS` | 60000 | worker |
| `CODEX_DAY_OPEN_LEAD_MINUTES` | 90 | worker |
| `SCHEDULED_SPREAD_MINUTES` | 10 | worker |
| `CODEX_GATEWAY_HOST` | `172.30.0.10` | worker: địa chỉ nghe của hai cổng MCP |
| `TALENT_MCP_PORT`, `MANAGER_MCP_PORT` | 7101, 7102 | worker |
| `WORKER_INTERNAL_LISTEN` | `172.31.0.10:7103` | worker |
| `WORKER_INTERNAL_URL` | `http://172.31.0.10:7103` | API (gọi `sql_read` của `/mcp`) |
| `WORKER_INTERNAL_TOKEN` | — (32 byte ngẫu nhiên) | API, worker |
| `SESSION_CODE_LENGTH` | 12 | worker |
| `AGENT_COMPUTE_TIMEOUT_MS` | 90000 | worker: `chat`, `manager_chat`, `scheduled_message` |
| `TASK_COMPUTE_TIMEOUT_MS` | 180000 | worker: mọi loại lượt khác |
| `AGENT_RATE_PER_MINUTE`, `AGENT_RATE_PER_DAY` | 6, 200 | API |
| `SQL_READ_PER_TURN` | 8 | cổng MCP (giới hạn cứng; prompt dặn 3) |
| `TOOL_WRITES_PER_TURN` | 5 | cổng MCP |
| `SECRET_FILTER_TAIL` | 128 | worker |
| `CONTEXT_RECENT_MESSAGES` | 20 | worker |
| `SQL_READ_MAX_ROWS` | 100 | worker |
| `SQL_READ_MAX_BYTES` | 16384 | worker |
| `FILE_READ_MAX_BYTES` | 16384 | worker, API |
| `SUPABASE_MCP_URL` | `https://mcp.supabase.com/mcp` | worker |
| `SUPABASE_MCP_TOKEN`, `SUPABASE_PROJECT_REF` | — | **chỉ** worker (`.env.worker`; VAN_HANH §10.1) |
| `OPS_ALERT_EMAIL` | — | worker |

Redis, Storage, DB, CORS: dùng biến đang có của BE (`REDIS_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`…). Không có `OPENAI_API_KEY`.

## 10. App-server giả và kiểm hợp đồng

### 10.1. App-server giả (`engine/fake.ts`)

Cài đặt `CodexEngine` không cần Docker hay mạng, chạy theo kịch bản. Dùng trong mọi kiểm thử tự động (Codex thật không chạy trong CI).

```ts
type FakeScript = {
  turns: Array<{
    match?: RegExp
    steps: Array<
      | { delta: string }
      | { callTool: { server: 'talent_tools' | 'manager_tools'; name: string; args: object } }  // gọi THẬT vào cổng MCP
      | { message: string }
      | { usage: { input: number; output: number; window: number } }
      | { sleepMs: number }
      | { crash: true }
      | { fail: EngineErrorCode }
    >
  }>
  quota?: { remainingPercent: number; resetsAt: string; exhausted?: boolean }
  loseThreads?: boolean
}
```

`callTool` gọi máy chủ MCP thật của worker bằng MCP client, nên kiểm thử đi qua mã phiên, Control Plane và DB thật.

### 10.2. Kiểm hợp đồng (chạy tay trên server thử, không trong CI)

`npm run codex:contract` chạy cùng một bộ kịch bản trên engine thật và kiểm: có `delta` trước `completed`; `usage` có số; `tool` có `start`/`end` khi gọi công cụ; `resumeThread` sau khi khởi động lại tiến trình; `interrupt` dừng được; `outputSchema` (nếu hỗ trợ) ép được JSON; prompt từ `model_instructions_file` có hiệu lực (hỏi model vai trò của nó). Chạy khi viết xong `app-server.ts` và mỗi lần đổi phiên bản Codex.

### 10.3. Cầu nối

Kiểm thử đơn vị của `bridge.mjs` (thay `codex` bằng một tiến trình giả lặp lại stdin): sai token → đóng; kết nối thứ hai khi đang có kết nối → đóng; tiến trình con không thấy `CODEX_BRIDGE_TOKEN`; ngắt socket → tiến trình con dừng trong 5 giây.
