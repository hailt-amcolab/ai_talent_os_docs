# AI Core v2 — Bộ chạy Codex (worker)

**Bản 1.0 · 13/12/2026.** Thuộc bộ [AI Core v2](README.md).

Quy ước: **[POC]** đánh dấu tên lệnh, tên sự kiện, khóa cấu hình hoặc hành vi của Codex chưa có trong tài liệu chính thức. README app-server (đọc lại 13/12/2026) chỉ nêu tên `thread/start`, `thread/resume`, `turn/start`, `thread/archive`, `account/rateLimits/read`, `item/started`, `item/completed`, `thread/started`, `thread/closed`; không mô tả tham số, sự kiện chữ stream, sự kiện kết thúc lượt, sự kiện đếm token, lệnh gỡ thread, cách tắt shell hay đưa ảnh vào lượt. Vì vậy mọi chỗ chạm Codex đi qua **một** giao diện `CodexEngine` (§1). Code còn lại viết và kiểm theo giao diện đó với app-server giả (§10); phần cài đặt thật viết sau POC-02/04/05/10.

Ghim phiên bản Codex CLI trong image. Không tự nâng phiên bản; nâng thì chạy lại POC-02/04 và bộ kiểm hợp đồng (§10.2).

## 1. Giao diện `CodexEngine`

Một tiến trình app-server ứng với một đối tượng `CodexEngine`. Chỉ file `ai-codex/engine/app-server.ts` biết tên lệnh JSON-RPC.

```ts
type Effort = 'low' | 'medium' | 'high'

type ThreadOptions = {
  instructions: string          // prompt hệ thống (PROMPT_VA_TAC_VU.md §1), thay chỉ dẫn lập trình mặc định
  model: string                 // CODEX_MODEL_CHAT hoặc CODEX_MODEL_TASK
  effort: Effort
}

type TurnInput = {
  text: string                  // đầu vào đã dựng (PROMPT_VA_TAC_VU.md §3)
  images?: { localPath: string }[]   // [POC] chỉ dùng cho media_analysis
}

type TurnOptions = {
  effort?: Effort
  outputSchema?: object         // JSON Schema; [POC] nếu không hỗ trợ thì bỏ qua, worker kiểm bằng zod
  timeoutMs: number
}

type EngineEvent =
  | { kind: 'delta'; text: string }                                   // chữ đang viết của tin trả lời
  | { kind: 'tool'; name: string; phase: 'start' | 'end'; ok?: boolean }
  | { kind: 'message'; text: string }                                 // một tin trả lời đã xong
  | { kind: 'usage'; inputTokens: number; cachedInputTokens: number; outputTokens: number;
      reasoningTokens: number; contextWindow: number | null }          // của LƯỢT NÀY
  | { kind: 'quota'; remainingPercent: number; resetsAt: Date }       // nếu sự kiện lượt có
  | { kind: 'completed'; status: 'ok' | 'interrupted' | 'failed'; errorCode?: EngineErrorCode; turnRef: string }

type EngineErrorCode = 'QUOTA_EXHAUSTED' | 'AUTH_FAILED' | 'CONTEXT_OVERFLOW' | 'PROTOCOL' | 'UNKNOWN'

interface TurnHandle {
  turnRef: string               // ID lượt phía Codex → ai_runs.engine_ref, ai_usage_events.request_ref
  events: AsyncIterable<EngineEvent>   // kết thúc sau sự kiện 'completed'
  interrupt(): Promise<void>
}

interface CodexEngine {
  readonly procId: string       // ví dụ 'talent-1'
  readonly group: 'talent' | 'manager' | 'task' | 'news'
  start(): Promise<{ codexVersion: string }>       // docker run + bắt tay
  startThread(o: ThreadOptions): Promise<{ threadRef: string }>
  resumeThread(threadRef: string, o: ThreadOptions): Promise<void>   // lỗi → ThreadLostError
  startTurn(threadRef: string, input: TurnInput, o: TurnOptions): Promise<TurnHandle>
  unloadThread?(threadRef: string): Promise<void>  // có hay không: POC-04
  readQuota(): Promise<{ remainingPercent: number; resetsAt: Date; exhausted: boolean }>
  readonly exited: Promise<{ code: number | null }>
  stop(): Promise<void>
}
```

Bảng ánh xạ dự kiến, **phải điền lại theo POC** (ghi vào [Kế hoạch §1.2](KE_HOACH_POC_VA_TRIEN_KHAI.md#12-bảng-ánh-xạ-giao-thức)):

| Hàm | Lệnh / sự kiện Codex dự kiến |
|---|---|
| bắt tay trong `start` | `initialize` [POC] |
| `startThread` | `thread/start` (tham số chỉ dẫn hệ thống, model, mức suy luận: [POC]) |
| `resumeThread` | `thread/resume` |
| `startTurn` | `turn/start` (khuôn JSON đầu ra: [POC]) |
| `interrupt` | `turn/interrupt` [POC] |
| `delta`, `message` | thông báo chữ của tin agent [POC]; `item/completed` loại tin agent |
| `tool` | `item/started` / `item/completed` loại `mcpToolCall` |
| `usage` | thông báo đếm token [POC] |
| `completed` | thông báo kết thúc lượt [POC] |
| `readQuota` | `account/rateLimits/read` (`remainingPercent`, `resetsAt`, `spendControlReached`) |
| `unloadThread` | chưa thấy trong README; không có thì khởi động lại tiến trình theo vòng (§2) |

Khi bắt đầu POC: chạy `codex app-server --help` trong image đã ghim. Nếu bản đó có lệnh xuất kiểu TypeScript hoặc JSON Schema của giao thức, sinh kiểu từ đó, lưu vào `ai-codex/engine/protocol-types/` cùng số phiên bản, và viết `app-server.ts` theo kiểu đã sinh.

## 2. Quản lý tiến trình (`process-pool.ts`)

- Worker chạy trên máy chủ dưới PM2, user hệ thống `talentos-worker` (thuộc nhóm `docker`). Lý do không chạy trong container: worker phải gọi `docker run`, và không được mount `/var/run/docker.sock` vào container nào ([VAN_HANH.md §5](VAN_HANH.md#5-worker-và-pm2)).
- Lúc khởi động: tạo `CODEX_TALENT_PROCS` + `CODEX_MANAGER_PROCS` + `CODEX_TASK_PROCS` + 1 (tìm tin) engine, gọi `start()` song song. Engine nào lỗi thì thử lại với giãn cách 1, 2, 4… tối đa 60 giây.
- `exited` resolve: đánh dấu engine chết; lượt đang chạy trên nó kết thúc lỗi `CODEX_PROCESS_EXITED` (§7); xóa các thread của nó khỏi bảng nóng; spawn lại.
- **Bảng nóng** trong RAM của worker: `threadRef → { procId, lastUsedAt, busy }`. Một thread chỉ ở một tiến trình tại một lúc. Muốn mở thread ở tiến trình khác thì tiến trình đang giữ phải đã gỡ nó hoặc đã chết; nếu không, hai tiến trình cùng ghi một file thread.
- Chọn tiến trình cho lượt: tiến trình đang giữ thread nếu còn sống; không thì tiến trình cùng nhóm có ít lượt đang chạy nhất.
- Mỗi tiến trình tối đa `CODEX_TURNS_PER_PROC` lượt song song (chốt sau POC-03). Tổng toàn worker tối đa `CODEX_MAX_CONCURRENT_TURNS`.
- Thread rảnh quá `CODEX_IDLE_UNLOAD_MINUTES`: gọi `unloadThread` nếu có. Nếu không có: khởi động lại tiến trình theo vòng lúc 03:00, hoặc khi RAM container vượt 80% `--memory`; trước khi dừng, đợi lượt đang chạy xong (tối đa 60 giây), chuyển lượt mới sang tiến trình khác.
- Chỉ chạy **một** worker (người dùng chốt 13/12/2026). Cần thêm sức thì tăng số tiến trình Codex, không thêm worker. Không đặt PM2 `instances` > 1: bảng nóng, tên container, việc dọn container lúc khởi động, cổng MCP và job 03:00 đều giả định một worker.

### 2.1. Container

Lệnh worker dùng để chạy một tiến trình (giá trị lấy từ biến môi trường; image, proxy, mạng ở [VAN_HANH.md](VAN_HANH.md)):

```bash
docker run -i --rm --name codex-talent-1 \
  --read-only --tmpfs /tmp:rw,size=64m \
  --user "$(id -u talentos-worker):$(id -g talentos-worker)" \
  --cap-drop=ALL --security-opt no-new-privileges \
  --memory=1g --cpus=1 --pids-limit=256 \
  --network codex-net --dns 192.0.2.1 \
  -e CODEX_HOME=/codex -e CODEX_LOCAL_MCP_TOKEN \
  -e HTTPS_PROXY=http://172.30.0.2:3128 -e NO_PROXY=172.30.0.1 \
  -v /var/lib/talentos/codex/talent:/codex:rw \
  "$CODEX_IMAGE" codex app-server
```

| Điểm | Cách làm |
|---|---|
| Image | Chỉ có Codex CLI ghim phiên bản. Không mã nguồn, `.env`, `git`, `curl` |
| Hệ thống file | Gốc chỉ đọc; `/codex` (CODEX_HOME của đúng nhóm) ghi được; `/tmp` là tmpfs |
| Quyền | Cùng UID với `talentos-worker` (không root) để worker xóa được file thread; bỏ mọi capability |
| Biến môi trường | Chỉ `CODEX_HOME`, `CODEX_LOCAL_MCP_TOKEN`, proxy. **Không** có `SUPABASE_MCP_TOKEN` hay secret khác |
| Mạng | `codex-net` là mạng `--internal`, không IPv6, không DNS ra ngoài (`--dns 192.0.2.1`); ra ngoài chỉ qua `codex-egress` tới tên miền OpenAI; vào được cổng MCP của worker ở `172.30.0.1` |
| Nhóm | Container nhóm nào chỉ mount `CODEX_HOME` của nhóm đó (`talent`, `manager`, `task`, `news`) |
| `CODEX_HOME` dùng chung trong nhóm | Theo thiết kế: các tiến trình cùng nhóm dùng chung thư mục. Nếu POC-05 cho thấy không an toàn: mỗi tiến trình một thư mục (`…/talent/1`…), thread gắn cố định với tiến trình mở nó; tiến trình chết thì dựng lại thread từ Postgres thay vì mở từ đĩa |

## 3. Cấu hình từng nhóm

Worker sinh `config.toml` vào `CODEX_HOME` của từng nhóm lúc khởi động (ghi đè), từ mẫu sau. **Tên khóa [POC]**: đối chiếu tài liệu cấu hình của bản Codex đã ghim.

```toml
model = "<CODEX_MODEL_CHAT>"
model_reasoning_effort = "low"
approval_policy = "never"
sandbox_mode = "read-only"
web_search = "disabled"                       # nhóm tìm tin: "live"
model_auto_compact_token_limit = <95% cửa sổ ngữ cảnh>

[mcp_servers.talent_tools]                    # chỉ nhóm Talent; nhóm Manager: manager_tools, cổng MANAGER_MCP_PORT
url = "http://172.30.0.1:<TALENT_MCP_PORT>/mcp"
bearer_token_env_var = "CODEX_LOCAL_MCP_TOKEN"
```

| Nhóm | MCP | `web_search` | Model | Mức suy luận mặc định |
|---|---|---|---|---|
| `talent` | `talent_tools` | `disabled` | `CODEX_MODEL_CHAT` | `low` |
| `manager` | `manager_tools` | `disabled` | `CODEX_MODEL_CHAT` | `low` |
| `task` | không | `disabled` | `CODEX_MODEL_TASK` | theo tác vụ |
| `news` | không | `live` | `CODEX_MODEL_TASK` | `medium` |

Tắt công cụ shell và sửa file nếu bản Codex cho phép **[POC-10]**. Đây là điều kiện đi tiếp ([BAO_MAT_VA_RUI_RO.md §3](BAO_MAT_VA_RUI_RO.md#3-prompt-injection-và-ai-tự-hành-động)).

## 4. Thread (`threads.ts`)

| Hàm | Làm gì |
|---|---|
| `ensureDaily(talentId, now)` | §2.2 của [KIEN_TRUC.md](KIEN_TRUC.md#22-mỗi-lượt-chat-tìm-thread-thế-nào). Trả `{ conversationId, threadRef, procId, sessionCode, sentManifest }` |
| `ensureManager(managerId, conversationId)` | Như trên cho hội thoại M-17 |
| `openTask(kind, subject)` | Tạo `ai_conversations` `kind='task'` + `startThread` trên nhóm `task` (hoặc `news`) |
| `rollover(conversationId)` | §5 |
| `recordFill(conversationId, usage)` | §5 |

Mở thread mới gồm, theo thứ tự: tạo dòng `ai_conversations` (`state='active'`, `day` nếu `daily`) → cấp mã phiên ([CONG_CU_VA_MA_PHIEN.md §1](CONG_CU_VA_MA_PHIEN.md#1-mã-phiên)) → dựng gói ngữ cảnh → `startThread` với prompt hệ thống → ghi `engine_ref`, `context_manifest`. Gói ngữ cảnh đi vào **lượt đầu** cùng đầu vào của lượt đó, không phải một lượt riêng.

Hai yêu cầu cùng mở thread ngày cho một Talent: khóa `pg_advisory_xact_lock(hashtext('aic:daily:' || talentId))` khi tạo dòng; partial UNIQUE (`talent_id`, `day`) của 12 §5.2a là lớp chặn thứ hai.

## 5. Đo mức đầy và chuyển thread

```
mức đầy = (inputTokens + outputTokens của LƯỢT VỪA CHẠY) ÷ contextWindow
```

Dùng số của lượt cuối, không cộng dồn: mỗi lượt Codex gửi lại cả thread, nên `inputTokens` của lượt cuối chính là kích thước thread.

- Tính **sau khi lượt xong**. Lưu `last_input_tokens`, `last_output_tokens`, `fill_ratio` vào `ai_conversations`.
Ngưỡng tính theo **số token tuyệt đối**, vì cửa sổ ngữ cảnh của model Codex (khoảng 200.000 token trở lên) lớn hơn nhiều so với mức thread nên giữ để tiết kiệm hạn mức. Tỉ lệ theo cửa sổ chỉ là lưới an toàn. Cách ra con số: [KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3](KE_HOACH_POC_VA_TRIEN_KHAI.md#13-con-số-ước-tính-trước-poc).

- `last_input_tokens ≥ CODEX_SUMMARY_AT_TOKENS` (42.000) hoặc mức đầy ≥ 0,70: xếp `conversation_summary` (một lần mỗi hội thoại) vào `ai-tasks`. Đầu vào là các tin cũ hơn N tin gần nhất; kết quả ghi `ai_conversations.summary`.
- `last_input_tokens ≥ CODEX_THREAD_MAX_TOKENS` (60.000) hoặc mức đầy ≥ 0,85: `rollover_pending = true`.
- Chống lặp: thread vừa được tạo do chuyển thread thì không chuyển tiếp trong 3 lượt đầu. Lượt đầu của thread mới đã ≥ `CODEX_SUMMARY_AT_TOKENS`: gửi cảnh báo vận hành (gói ngữ cảnh quá lớn), không chuyển.
- `rollover`: chờ tóm tắt tối đa 2 giây (đọc lại `summary`); dòng cũ `state='rolled'`, `closed_at`; dòng mới `previous_conversation_id` = cũ, `summary` chép từ dòng cũ; mở thread mới như §4; xóa mã phiên cũ.
- Codex không báo `contextWindow`: dùng `CODEX_CONTEXT_WINDOW`. Không báo token: ước lượng 1 token cho 1,2 ký tự tiếng Nhật đã gửi và nhận, dùng 90% các ngưỡng token ở trên.

## 6. Một lượt, từ đầu đến cuối

Mã ở `run-turn.ts`.

```ts
async function runChatTurn(runId: string) {
  const run = await runs.claim(runId)                 // UPDATE ai_runs SET state='running', lease_token, lease_until=now()+60s
                                                      //   WHERE id=$1 AND state='pending' RETURNING …; không được → bỏ
  if (await quota.isExhausted()) return runs.finish(run, 'failed', 'QUOTA_EXHAUSTED')
  let t = await threads.ensureDaily(run.talentId, now())   // hoặc ensureManager
  if (t.rolloverPending) t = await threads.rollover(t.conversationId)
  const code = await sessionCodes.ensure(t)           // cấp mới nếu Redis mất; trả { code, isNew }
  const pending = await messages.unanswered(run)      // tin của người dùng chưa vào lượt nào
  const changes = await context.diff(t)               // phần gói ngữ cảnh đã đổi
  const input = render.turnInput({ firstTurn: t.isNew, pack: t.isNew ? await context.build(t) : null,
                                   code: code.isNew ? code.code : null, changes, pending })
  await redis.set(`aic:thread-run:${t.threadRef}`, run.id, 'EX', 600)
  await runs.markStarted(run, { conversationId: t.conversationId, manifest: changes.manifest, inputMessageIds: pending.ids })
  const turn = await pool.engineFor(t).startTurn(t.threadRef, { text: input }, { effort: 'low', timeoutMs: AGENT_COMPUTE_TIMEOUT_MS })
  const filter = secretFilter.create()
  const heartbeat = setInterval(() => runs.heartbeat(run, turn), 5000)   // gia hạn lease, đọc cancel_requested_at
  try {
    for await (const ev of turn.events) {
      if (ev.kind === 'delta') { const r = filter.push(ev.text); if (r.blocked) { await turn.interrupt(); throw new SecretLeak() }
                                 if (r.text) sse.publish(run.id, { type: 'delta', text: r.text }) }
      if (ev.kind === 'tool') sse.publish(run.id, { type: 'tool', name: ev.name, phase: ev.phase, ok: ev.ok })
      if (ev.kind === 'message') { const r = filter.final(ev.text); if (r.blocked) { await turn.interrupt(); throw new SecretLeak() }
                                   await messages.appendCoach(run, t, r.text) }   // trong giao dịch có kiểm lease
      if (ev.kind === 'usage') usage = ev
      if (ev.kind === 'completed') done = ev
    }
  } finally { clearInterval(heartbeat) }
  await runs.finishWithUsage(run, done, usage)        // ai_runs.state, engine_ref, ai_usage_events; kiểm lease_token
  await threads.recordFill(t.conversationId, usage)
  const next = await followUp.enqueueIfUnanswered(run)   // tin gửi trong lúc lượt chạy → lượt mới
  if (next) sse.publish(run.id, { type: 'next_run', runId: next.runId })
  sse.publish(run.id, { type: 'done', state: … })
}
```

Quy tắc:

- **Lease:** 60 giây, heartbeat 5 giây gia hạn. Mọi ghi kết thúc lượt có `WHERE lease_token = $token`; không khớp thì bỏ kết quả (một worker khác đã nhận lại). Lượt `running` quá `lease_until` 2 phút: job dọn đặt `state='unknown'`, `error_code='LEASE_EXPIRED'`.
- **Hủy:** heartbeat thấy `cancel_requested_at` → `turn.interrupt()`; kết thúc với `state='failed'`, `error_code='CANCELLED'`. Chữ đã stream được lưu thành tin nếu đã có sự kiện `message`.
- **Bộ lọc bí mật** ([BAO_MAT_VA_RUI_RO.md §3.1](BAO_MAT_VA_RUI_RO.md#31-bộ-lọc-bí-mật)): giữ lại `SECRET_FILTER_TAIL` (128) ký tự cuối chưa đẩy, để bắt mẫu bị cắt giữa hai delta. Trúng mẫu: ngắt lượt, gửi SSE `error` `SECRET_IN_OUTPUT`, **không** lưu chữ đã chặn, ghi `activity_logs` (`actor_kind='system'`, `action='ai.secret_blocked'`, `metadata` chỉ có tên mẫu), gửi cảnh báo vận hành.
- **Văn bản xác nhận:** lời model "đã lưu" không phải bằng chứng. App hiện kết quả công cụ từ sự kiện `tool` / `proposal`. Tin lưu vào `coach_messages` là lời model đã lọc.
- **Tin chưa trả lời:** tin của người dùng có `created_at` sau mốc của lượt trước và không nằm trong `inputMessageIds` của lượt nào (`ai_runs.context_manifest.inputMessageIds`). Xong lượt mà còn tin như vậy thì tạo lượt `chat` mới (`operation_key = chat.followup:<runId>`), gửi SSE `next_run { runId }` trên luồng của lượt cũ **trước** `done`. Thứ tự trong code: kết thúc lượt cũ (giao dịch 1, trạng thái `succeeded`) → tạo lượt mới (giao dịch 2, partial UNIQUE giờ cho phép) → `next_run` → `done`.
- **Kết thúc lượt** ghi một dòng `ai_usage_events` (`talent_id` hoặc NULL với Manager, `ai_run_id`, `model`, token, `request_ref = turnRef`, `quota_remaining_percent` nếu biết, `cost_amount` NULL).

## 7. Lỗi và phục hồi

| Lỗi | Phát hiện | Xử lý |
|---|---|---|
| Hết hạn mức | `completed.errorCode='QUOTA_EXHAUSTED'` hoặc `readQuota().exhausted` | Cờ `aic:quota:exhausted` tới `resetsAt`; lượt `failed` `QUOTA_EXHAUSTED`; thông báo Manager một lần; job nền giữ lại (BullMQ `delay` tới `resetsAt`) |
| Đạt 80% | `readQuota` mỗi 5 phút | Thông báo Manager một lần mỗi tuần (`aic:quota:notified:<tuần>`) |
| Tiến trình chết giữa lượt | `exited` | `CODEX_PROCESS_EXITED`. Nếu lượt chưa có lệnh ghi nào (`domain_operations` theo khóa `tool:<runId>:%` rỗng): thử lại **một** lần trên tiến trình khác, mở thread từ đĩa hoặc dựng lại. Có lệnh ghi rồi: không thử lại, báo lỗi cho người dùng |
| Quá giờ | `AGENT_COMPUTE_TIMEOUT_MS` (90 giây chat, 300 giây tác vụ) | `interrupt`, `TIMEOUT` |
| Mất file thread | `resumeThread` ném `ThreadLostError` | Dựng lại từ Postgres (KIEN_TRUC §2.2 bước 3) |
| Lỗi đăng nhập ChatGPT | `AUTH_FAILED` | `CODEX_AUTH_FAILED`; cờ `aic:auth:failed`; dừng lấy job mới ở mọi nhóm; API trả `AI_UNAVAILABLE`; thông báo Manager và cảnh báo vận hành; cần đăng nhập lại ([VAN_HANH.md §4](VAN_HANH.md#4-đăng-nhập-chatgpt)) |
| Bộ lọc bí mật trúng | `secretFilter` | Như §6. Nếu mẫu là trường của `auth.json`: đăng nhập lại ChatGPT để vô hiệu phiên cũ |
| Mã phiên bị từ chối | cổng trả `SESSION_CODE_INVALID` | AI tự gọi lại với mã trong thread. Lượt sau worker kiểm và cấp mã mới nếu cần (§6) |
| JSON sai khuôn (tác vụ) | zod | Gửi lượt sửa trên cùng thread: "前回の出力は形式が正しくありません。JSONのみで再出力してください。" kèm lỗi zod. Vẫn sai → `TASK_OUTPUT_INVALID` |
| Ngữ cảnh tràn | `CONTEXT_OVERFLOW` | Chuyển thread ngay, chạy lại lượt một lần |

Lệnh nghiệp vụ có chống chạy lặp và kiểm `version` ([LOP_KIEM_SOAT_GHI.md §4](LOP_KIEM_SOAT_GHI.md#4-chống-chạy-lặp)), nên lượt chạy lại không ghi trùng.

## 8. Tác vụ nền

### 8.1. Cổng cho module khác

```ts
interface AiTaskPort {
  // Gọi trong giao dịch của module. Tạo ai_runs(pending) + domain_operations + outbox 'ai.task_requested'.
  enqueue(tx: Tx, req: {
    kind: TaskKind; talentId: string | null; managerId?: string | null
    subject: { type: string; id: string }          // ví dụ { type: 'post_revision', id }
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

Module đăng ký handler ở composition root. Chưa có handler cho một `kind` thì worker không lấy job loại đó (job nằm chờ), và `enqueue` trả `FEATURE_NOT_READY`.

### 8.2. Chạy một tác vụ (`run-task.ts`)

1. Lấy job `ai-tasks` → `runs.claim`.
2. `threads.openTask` trên nhóm `task` (`daily_news` trên nhóm `news`; `daily_themes`, `scheduled_message`, `review` trên thread ngày của Talent ở nhóm `talent`).
3. Dựng đầu vào theo [PROMPT_VA_TAC_VU.md §5](PROMPT_VA_TAC_VU.md#5-tác-vụ-nền) (worker đọc dữ liệu cần thiết; thread nhóm `task` không có công cụ).
4. `startTurn` với `outputSchema` và mức suy luận của tác vụ. Gom các sự kiện `message`; văn bản cuối phải là JSON.
5. Parse JSON → zod. Sai: một lượt sửa (§7).
6. Một giao dịch: handler `apply` + `ai_runs` `succeeded` + `ai_usage_events`. Thread `task`: `ai_conversations.state='closed'`; file thread để job dọn.

Ưu tiên trong hàng `ai-tasks` (BullMQ `priority`, số nhỏ trước): `ng_check`/`ng_rewrite`/`post_time` = 1 (Talent đang chờ đặt lịch); `scheduled_message`/`review`/`daily_themes` = 2; `post_draft`/`video_script`/`media_analysis`/`instruction_test` = 3; `conversation_summary` = 4; `daily_news` = 2.

## 9. Cấu trúc mã

Repo đích: `ai-talent-os-be` (Node.js, TypeScript strict, Hono, Prisma, BullMQ, Redis, zod; phiên bản theo lockfile của repo). Thư mục mới:

```
src/ai-codex/
  engine/
    types.ts            CodexEngine, EngineEvent… (§1)
    app-server.ts       cài đặt thật: JSON-RPC qua stdin/stdout của docker run (sau POC)
    fake.ts             app-server giả cho kiểm thử (§10)
    protocol-types/     kiểu sinh từ bản Codex đã ghim (nếu có)
  process-pool.ts       §2
  threads.ts            §4, §5
  context/
    build.ts            gói 8 phần (KIEN_TRUC §3)
    diff.ts             manifest và phần đổi
    render.ts           định dạng (PROMPT_VA_TAC_VU §2–3)
  prompts/
    registry.ts         prompt theo tên@phiên bản (PROMPT_VA_TAC_VU §1)
  session-code.ts       CONG_CU_VA_MA_PHIEN §1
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
    sql-read.ts         CONG_CU §5: phân tích, lọc, ghi db_read_logs, gọi Supabase MCP
    internal.ts         cổng nội bộ 127.0.0.1:7103 cho sql_read của /mcp (CONG_CU §3.3)
  worker-main.ts        điểm vào của worker
src/control/            Control Plane (LOP_KIEM_SOAT_GHI); dùng lại thành phần giao dịch, outbox, activity log nếu repo đã có
src/http/agent.ts       REST + SSE (API_VA_SU_KIEN)
```

Hướng import: `ai-codex/` chỉ gọi module nghiệp vụ qua port đã khai (`AiTaskResultHandler`, các port đọc của `context/build.ts`); module nghiệp vụ không import `ai-codex/` ngoài `AiTaskPort`. Thêm kiểm hướng import vào kiểm kiến trúc của repo (V2-T13).

### 9.1. Biến môi trường

| Biến | Mặc định | Ai đọc |
|---|---|---|
| `ENABLE_CODEX_CORE` | `false` | API, worker: tắt thì API trả `AI_UNAVAILABLE`, worker không chạy engine |
| `ENABLE_AGENT_WRITES` | `false` | Cổng MCP: tắt thì không liệt kê công cụ ghi |
| `DB_READ_LOG_RETENTION_DAYS` | 7 | worker: job xóa `db_read_logs` |
| `CODEX_IMAGE` | — | worker |
| `CODEX_NETWORK` | `codex-net` | worker |
| `CODEX_HOME_ROOT` | `/var/lib/talentos/codex` | worker |
| `CODEX_TALENT_PROCS`, `CODEX_MANAGER_PROCS`, `CODEX_TASK_PROCS` | 2, 1, 1 | worker (đủ tới 300 Talent; 1.000 Talent: 4, 1, 2; [KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3](KE_HOACH_POC_VA_TRIEN_KHAI.md#13-con-số-ước-tính-trước-poc)) |
| `CODEX_TURNS_PER_PROC` | 4 | worker (ước tính; POC-03 kiểm) |
| `CODEX_MAX_CONCURRENT_TURNS` | 12 | worker |
| `CODEX_MODEL_CHAT`, `CODEX_MODEL_TASK` | model đa dụng chuẩn của gói (không dùng bản `-codex`, vì việc ở đây là hội thoại tiếng Nhật, không phải viết code); lấy tên từ danh sách model của bản Codex đã ghim | worker |
| `CODEX_MODEL_LIGHT` | bản `mini` của model trên (tốn hạn mức ít hơn khoảng 3 lần) | worker: tác vụ nhẹ ([PROMPT_VA_TAC_VU.md §4](PROMPT_VA_TAC_VU.md#4-mức-suy-luận-và-model)) |
| `CODEX_CONTEXT_WINDOW` | — | worker, khi Codex không báo |
| `CODEX_SUMMARY_AT_TOKENS` | 42000 | worker |
| `CODEX_THREAD_MAX_TOKENS` | 60000 | worker |
| `CODEX_IDLE_UNLOAD_MINUTES` | 15 | worker |
| `CODEX_DAY_OPEN_LEAD_MINUTES` | 90 | worker |
| `SCHEDULED_SPREAD_MINUTES` | 10 | worker: rải tin theo giờ cho đỡ dồn |
| `CODEX_GATEWAY_HOST` | `172.30.0.1` | worker |
| `TALENT_MCP_PORT`, `MANAGER_MCP_PORT` | 7101, 7102 | worker |
| `WORKER_INTERNAL_LISTEN` | `127.0.0.1:7103` | worker (nghe), API (gọi `sql_read` của `/mcp`) |
| `WORKER_INTERNAL_TOKEN` | — (32 byte ngẫu nhiên) | API, worker |
| `CODEX_EGRESS_PROXY` | `http://172.30.0.2:3128` (theo IP, container không có DNS; [VAN_HANH.md §3.1](VAN_HANH.md#31-mạng-codex-net-dns-ipv6)) | worker (truyền vào container) |
| `CODEX_LOCAL_MCP_TOKEN` | — (32 byte ngẫu nhiên) | worker, container |
| `SESSION_CODE_LENGTH` | 12 | worker |
| `AGENT_COMPUTE_TIMEOUT_MS` | 90000 | worker: lượt chat |
| `TASK_COMPUTE_TIMEOUT_MS` | 180000 | worker: tác vụ nền mức `medium`, `daily_news` |
| `AGENT_RATE_PER_MINUTE`, `AGENT_RATE_PER_DAY` | 6, 200 | API |
| `CONTEXT_RECENT_MESSAGES` | 20 | worker |
| `SQL_READ_MAX_ROWS` | 100 | worker |
| `FILE_READ_MAX_BYTES` | 16384 | worker, API: `file_read` (Talent, Manager, `/mcp`); ghi nhớ trả phần cuối |
| `SQL_READ_MAX_BYTES` | 16384 | worker: khoảng 5.000 token; một lời gọi không được chiếm quá 1/10 thread |
| `SUPABASE_MCP_URL` | `https://mcp.supabase.com/mcp` | worker |
| `SUPABASE_MCP_TOKEN`, `SUPABASE_PROJECT_REF` | — | **chỉ** worker |
| `STORAGE_BUCKET` | — | API, worker |
| `API_LISTEN` | `127.0.0.1:8080` | API ([VAN_HANH.md §9](VAN_HANH.md#9-đường-vào-https-sse-mcp)) |
| `CORS_ORIGINS` | — (tên miền Vercel, cách nhau bằng dấu phẩy) | API |
| `OPS_ALERT_EMAIL` | — | worker |

Không có `OPENAI_API_KEY`.

## 10. App-server giả và kiểm hợp đồng

### 10.1. App-server giả (`engine/fake.ts`)

Cài đặt `CodexEngine` không cần Docker hay mạng, chạy theo kịch bản. Dùng trong mọi kiểm thử tự động (Codex thật không chạy trong CI).

```ts
type FakeScript = {
  // Theo thứ tự lượt trên mỗi thread; không có thì trả "OK".
  turns: Array<{
    match?: RegExp                       // khớp với input.text (tùy chọn)
    steps: Array<
      | { delta: string }
      | { callTool: { server: 'talent_tools' | 'manager_tools'; name: string; args: object } }  // gọi THẬT vào cổng MCP
      | { message: string }
      | { usage: { input: number; output: number; window: number } }
      | { sleepMs: number }
      | { crash: true }                  // giả tiến trình chết
      | { fail: EngineErrorCode }
    >
  }>
  quota?: { remainingPercent: number; resetsAt: string; exhausted?: boolean }
  loseThreads?: boolean                  // resumeThread luôn ném ThreadLostError
}
```

`callTool` gọi máy chủ MCP thật của worker bằng MCP client, nên kiểm thử đi qua mã phiên, Control Plane và DB thật.

### 10.2. Kiểm hợp đồng (chạy tay, không trong CI)

`npm run codex:contract` chạy cùng một bộ kịch bản trên engine thật (`app-server.ts`) và kiểm: có `delta` trước `completed`; `usage` có số; `tool` có `start`/`end` khi gọi công cụ; `resumeThread` sau khi khởi động lại container; `interrupt` dừng được; `outputSchema` (nếu hỗ trợ) ép được JSON. Chạy khi viết xong `app-server.ts` và mỗi lần đổi phiên bản Codex.
