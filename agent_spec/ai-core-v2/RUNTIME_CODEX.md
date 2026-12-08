# AI Core v2 — Bộ chạy Codex

**Bản 0.1 · 03/12/2026.** Thuộc bộ [AI Core v2](README.md).

Quy ước: **[POC]** đánh dấu tên lệnh, tên sự kiện, khóa cấu hình hoặc hành vi chưa có trong tài liệu chính thức đã đọc. Trước khi viết code dựa vào một điểm như vậy, phải kiểm trên bản Codex cài thật và ghi kết quả vào [Kế hoạch §1](KE_HOACH_POC_VA_TRIEN_KHAI.md#1-poc-phải-đo-trước-khi-chốt). Ghim phiên bản Codex CLI; không tự nâng phiên bản.

## 1. Codex app-server

`codex app-server` là một lệnh của Codex CLI. Nó chạy nền liên tục, nhận lệnh qua stdin và trả sự kiện qua stdout bằng JSON-RPC. Extension Codex của VS Code cũng dùng cách này.

| Lệnh | Cách chạy | Dùng? |
|---|---|---|
| `codex` | Giao diện gõ lệnh cho người | Không |
| `codex exec` | Chạy một việc rồi thoát; mỗi lần khởi động lại nên chậm | Không |
| `codex app-server` | Chạy nền liên tục, điều khiển bằng JSON-RPC | **Có** |

## 2. Giám sát tiến trình

Bộ chạy (worker Node.js, `src/ai-codex/` đề xuất, §9) là tiến trình cha. Worker chạy **trên máy chủ** dưới PM2, bằng user hệ thống riêng `talentos-worker`, không chạy trong container (lý do ở §2.1):

- Spawn app-server lúc khởi động theo cấu hình nhóm: `CODEX_TALENT_PROCS`, `CODEX_MANAGER_PROCS`, 1 tiến trình tìm tin.
- Tiến trình chết thì spawn lại, có backoff. Thread đang chạy trên tiến trình đó: lượt bị đánh dấu lỗi `CODEX_PROCESS_EXITED`, có thể thử lại (§7).
- Mỗi tiến trình có hàng đợi lệnh và bảng ánh xạ `request id → Promise`. Sự kiện được định tuyến theo `threadId`.
- Bảng nóng: `threadId → procId, lastUsedAt`. Thread rảnh 15 phút thì gỡ khỏi RAM, hoặc đưa vào danh sách chờ khởi động lại tiến trình theo vòng.
- Mỗi tiến trình app-server là **một container riêng** (V2-ADR-12, §2.1). Mỗi nhóm một `CODEX_HOME` riêng trên máy chủ (`/var/lib/talentos/codex/{talent,manager,news}`), mount vào container. Các tiến trình cùng nhóm dùng chung thư mục này.
- **Một thread chỉ nằm ở một tiến trình tại một lúc.** Bảng nóng là khóa: muốn mở lại thread ở tiến trình khác thì tiến trình đang giữ phải gỡ thread đó khỏi RAM, hoặc đã chết. Nếu không, hai tiến trình cùng ghi một file rollout và hai bản thread lệch nhau.
- **[POC-05]** Nhiều app-server cùng ghi một `CODEX_HOME` (file rollout, file trạng thái, refresh token) có an toàn không. Không an toàn thì mỗi tiến trình một `CODEX_HOME` riêng (`…/talent/1`, `…/talent/2`); thread gắn cố định với tiến trình đã mở nó; tiến trình đó chết thì dựng lại thread từ Postgres (§2.2 bước 3 của KIEN_TRUC) thay vì mở lại từ đĩa.
- `auth.json` của tài khoản ChatGPT dùng chung: **[POC]** chép cho từng `CODEX_HOME` hay dùng chung một file. Phải kiểm việc nhiều tiến trình cùng refresh token có làm hỏng phiên không (POC-05).

### 2.1. Container

Codex không cần hiểu code của dự án. Prompt và gói ngữ cảnh do worker gửi qua stdin; đọc và ghi dữ liệu đều qua cổng MCP của worker. Vì vậy container không chứa gì của dự án, và không giữ token nào ngoài đăng nhập ChatGPT.

Tạo mạng một lần khi cài VPS:

```bash
# mạng nội bộ: container không có đường ra Internet trực tiếp
docker network create --internal --subnet 172.30.0.0/24 codex-net
# proxy ra ngoài nối cả codex-net và mạng thường; chỉ cho tên miền OpenAI
docker run -d --name codex-egress --network bridge talentos/egress-proxy:<phiên bản ghim>
docker network connect codex-net codex-egress
```

```bash
docker run -i --rm --name codex-talent-1 \
  --read-only --tmpfs /tmp:rw,size=64m \
  --user "$(id -u talentos-worker):$(id -g talentos-worker)" \
  --cap-drop=ALL --security-opt no-new-privileges \
  --memory=1g --cpus=1 --pids-limit=256 \
  --network codex-net \
  -e CODEX_HOME=/codex -e CODEX_LOCAL_MCP_TOKEN \
  -e HTTPS_PROXY=http://codex-egress:3128 -e NO_PROXY=172.30.0.1 \
  -v /var/lib/talentos/codex/talent:/codex:rw \
  talentos/codex:<phiên bản ghim> codex app-server
```

| Điểm | Cách làm |
|---|---|
| Image | Chỉ có Codex CLI phiên bản ghim, dựa trên image gốc tối thiểu. Không có mã nguồn, `.env`, Node của dự án, `git`, `curl` |
| Hệ thống file | Gốc chỉ đọc. Chỉ `/codex` (CODEX_HOME của đúng nhóm) ghi được, để Codex lưu file thread và refresh token. `/tmp` là tmpfs |
| Quyền | Cùng UID với `talentos-worker` (không phải root), để worker tự xóa được file thread. Bỏ mọi capability, cấm leo quyền, giới hạn RAM/CPU/số tiến trình (giá trị chốt sau POC-03) |
| Biến môi trường | Chỉ `CODEX_HOME`, `CODEX_LOCAL_MCP_TOKEN`, cấu hình proxy. **Không** có `SUPABASE_MCP_TOKEN` hay secret nào khác. `CODEX_LOCAL_MCP_TOKEN` lộ ra cũng không dùng được từ ngoài, vì cổng chỉ nghe trong `codex-net` |
| Mạng `codex-net` | Mạng Docker `--internal`: không có đường ra Internet trực tiếp. Đường ra duy nhất là container `codex-egress` (Codex phải đi qua proxy theo `HTTPS_PROXY` **[POC-10]**; nếu không, Codex không gọi được OpenAI, tức là hỏng rõ ràng chứ không lọt ra ngoài), chỉ cho tới máy chủ OpenAI mà Codex dùng **[POC-10]: lấy danh sách tên miền thật**. Không tới `mcp.supabase.com` (worker đọc thay), Postgres, Redis, API |
| Cổng MCP của worker | Worker chạy trên máy chủ, nên cổng nghe trên địa chỉ cổng nối của mạng `codex-net` trên máy chủ (`172.30.0.1`), không nghe trên địa chỉ công khai; tường lửa máy chủ chỉ cho subnet `172.30.0.0/24` vào hai cổng này. **[POC-10]** kiểm container trong mạng `--internal` gọi được địa chỉ này. Vẫn cần `CODEX_LOCAL_MCP_TOKEN` và mã phiên |
| Quyền điều khiển Docker | Worker gọi `docker run`, nên user `talentos-worker` thuộc nhóm `docker`. Quyền này gần bằng root trên máy chủ: chấp nhận vì worker vốn đã giữ mọi secret của hệ thống. **Không** mount `/var/run/docker.sock` vào container nào; vì vậy worker không chạy trong docker-compose. Muốn giảm quyền thì dùng Docker không root (rootless) **[POC-10]** |
| Prompt | Gửi qua tham số khi mở thread. Nếu bản Codex chỉ nhận prompt từ file **[POC-04]**: worker ghi file prompt vào `CODEX_HOME`, container đọc |
| Dọn file thread | Worker (trên máy chủ, cùng UID với container) xóa trực tiếp trong `/var/lib/talentos/codex/<nhóm>/` |
| Nhóm khác nhau | Container nhóm Talent không mount `CODEX_HOME` của nhóm Manager và ngược lại |

Container chết thì worker chạy lại `docker run` (§2). Thời gian khởi động container cộng app-server đo ở POC-03. Vì tiến trình chạy sẵn từ đầu, thời gian này không rơi vào lúc người dùng đang chờ.

## 3. Cấu hình từng nhóm

`config.toml` mẫu cho nhóm Talent. **Tên khóa [POC]**, đối chiếu với tài liệu cấu hình của bản Codex cài. Chưa chắc Codex đọc được biến môi trường trong file này, nên worker sinh `config.toml` từ mẫu lúc khởi động, điền sẵn giá trị thật (địa chỉ, cổng); chỉ token đọc từ biến môi trường bằng `bearer_token_env_var`:

```toml
model = "<model chat, chọn sau POC>"
model_reasoning_effort = "low"          # chat: thấp; tác vụ nền đặt theo từng lượt
approval_policy = "never"               # không có người ngồi duyệt
sandbox_mode = "read-only"              # không ghi file, không mạng từ shell
web_search = "disabled"                 # tiến trình tìm tin: "live"
model_auto_compact_token_limit = <95% giới hạn ngữ cảnh>   # lưới an toàn, xem §5

[mcp_servers.talent_tools]              # cổng MCP Talent trong worker: công cụ ghi + sql_read
url = "http://172.30.0.1:7101/mcp"      # worker điền lúc sinh file (TALENT_MCP_PORT)
bearer_token_env_var = "CODEX_LOCAL_MCP_TOKEN"
# không có [mcp_servers.supabase]: Codex không nối thẳng Supabase
```

| Nhóm | MCP | `web_search` | Ghi chú |
|---|---|---|---|
| Talent | `talent_tools` (công cụ ghi + `sql_read`, [CONG_CU_VA_MA_PHIEN.md §5](CONG_CU_VA_MA_PHIEN.md#5-đường-đọc-cổng-sql-của-worker)) | `disabled` | |
| Manager | `manager_tools` (công cụ Manager + `sql_read`) | `disabled` | Không có công cụ xác nhận |
| Tìm tin | không có | `live` | Trả JSON theo khuôn; worker ghi `daily_news`. Lệnh tìm web do OpenAI chạy, proxy vẫn chỉ mở tên miền OpenAI |

Mức đặt theo tiến trình là đủ: việc tìm web đã chạy trên tiến trình riêng, và mỗi thread phải nằm trong một tiến trình mới chạy được.

**Prompt:** thay chỉ dẫn lập trình mặc định của Codex bằng prompt coach (`agent.talent@N`, `agent.manager@N`, `task.*@N` trong prompt registry v1). Cách đặt **[POC]**: tham số khi mở thread (base/developer instructions), hoặc khóa trong `config.toml`. Prompt hệ thống càng ngắn càng tốt; tắt công cụ shell và sửa file nếu Codex cho phép **[POC]**.

## 4. Lệnh và sự kiện dùng tới

README app-server (đọc 03/12/2026) nêu tên `thread/start`, `thread/resume`, `turn/start`, `thread/archive`, `account/rateLimits/read`, thông báo `thread/started`, `thread/closed`, và loại item `mcpToolCall`. README **không** mô tả tham số của chúng, cũng không mô tả sự kiện chữ stream, sự kiện kết thúc lượt hay sự kiện đếm token. Mọi cột "tên" dưới đây đều **[POC]**.

| Việc của bộ chạy | Lệnh / sự kiện (dự kiến) | Cần lấy được |
|---|---|---|
| Bắt tay | `initialize` | phiên bản, khả năng |
| Mở thread ngày / thread riêng | `thread/start` | `threadId`; đặt prompt, model, mức suy luận |
| Mở lại thread từ đĩa | `thread/resume` | thread nóng lại trong RAM |
| Gửi một lượt | `turn/start` (input: tin mới + dữ liệu vừa đổi) | `turnId`; khuôn JSON đầu ra cho tác vụ nền |
| Dừng lượt (người dùng hủy, mất lease, quá giờ) | `turn/interrupt` | |
| Chữ đang viết | thông báo delta của tin nhắn agent | qua bộ lọc bí mật (§6) → Redis pub/sub → SSE |
| Gọi công cụ | item `mcpToolCall` bắt đầu / xong | hiện "đang lưu…"; đối chiếu nhật ký SQL (`db_read_logs`). Item lời gọi công cụ không lưu Postgres |
| Lượt xong | thông báo kết thúc lượt | trạng thái, văn bản cuối |
| Số token | thông báo đếm token | token vào/ra **của lượt cuối**, giới hạn ngữ cảnh |
| Hạn mức gói | `account/rateLimits/read` (README có `remainingPercent`, `resetsAt`, `spendControlReached`) | phần trăm còn lại, giờ hồi |
| Gỡ thread khỏi RAM | không có trong README | nếu không có: khởi động lại tiến trình theo vòng |

Lớp bọc giao thức đặt trong một file (`protocol.ts`): nếu tên đổi theo phiên bản Codex thì chỉ sửa chỗ đó.

## 5. Đo mức đầy và chuyển thread

```
mức đầy = (token vào + token ra của LƯỢT VỪA CHẠY) ÷ giới hạn ngữ cảnh của model
```

Dùng số của lượt cuối, không dùng tổng cộng dồn. Mỗi lượt Codex gửi lại cả thread, nên token vào của lượt cuối chính là kích thước thread hiện tại; cộng dồn thì đếm lặp nhiều lần.

- So với ngưỡng **sau khi lượt xong**, nên Talent không phải chờ.
- Lưu `fill_ratio` và `last_input_tokens` vào `ai_conversations` ([DU_LIEU.md](DU_LIEU.md), `database-design/12` §5.2a), để lượt sau không phải tính lại.
- ≥ 70%: xếp job `thread.summarize` vào làn nền. Job tóm tắt phần cũ hơn N tin, lưu `ai_conversations.summary`.
- ≥ 85% **hoặc** `last_input_tokens` > `CODEX_THREAD_MAX_TOKENS` (khởi đầu 50.000; thread dài tốn hạn mức và trả lời chậm): đánh dấu `rollover_pending`. Lượt kế tiếp mở thread B gồm gói ngữ cảnh đọc mới, tóm tắt, N tin nguyên văn và việc đang dở. Thread B có mã phiên mới; mã của thread A bị xóa khỏi Redis. 15% còn lại để dự phòng lượt dài (kịch bản video).
- Tóm tắt chưa xong lúc phải chuyển: chờ tối đa 2 giây, quá thì chuyển chỉ với N tin nguyên văn.
- Nếu app-server không báo token: ước lượng từ số ký tự đã gửi và nhận (tiếng Nhật khoảng 1 token cho 1–1,5 ký tự) và hạ ngưỡng xuống 60% / 75%.

## 6. Một lượt, từ đầu đến cuối

```typescript
// mã giả; tên lệnh Codex là [POC]
const c = await store.claim(eventId)                      // lease ai_runs
const t = await threads.ensure(c)                         // §2.2 KIEN_TRUC: RAM → đĩa → dựng lại; cấp mã phiên khi mở mới
if (t.rolloverPending) t = await threads.rollover(t)      // §5
await store.markStarted(c, { threadId: t.id, manifest: t.manifest })
const turn = await pool.of(t).turnStart(t.codexThreadId, inputFor(c, t.sinceLastTurn), { effort: 'low' })
for await (const ev of turn.events) {
  if (ev.kind === 'delta') publish(c.runId, secretFilter.push(ev.text))  // SSE; giữ lại đuôi ngắn để bắt token bị cắt giữa hai delta
  if (ev.kind === 'tool') publish(c.runId, { tool: ev.name, phase: ev.phase })
  if (ev.kind === 'message_done') await messages.append(c, ev.text)   // coach_messages / manager_ai_messages, fence lease
}
const done = await turn.completed
await store.finish(c, outcomeFrom(done, c.runId), usageOf(done))   // ai_runs.state + ai_usage_events
await threads.recordFill(t, done.usage)                    // §5
```

- **Bộ lọc bí mật:** mọi chữ trả lời, kể cả văn bản cuối và tin lưu Postgres, đi qua bộ lọc trước khi tới người dùng. Mẫu: tiền tố token Supabase (`sbp_`), JWT (`eyJ…` dài), các trường của `auth.json` (`refresh_token`, `access_token`, `id_token`), giá trị của `CODEX_LOCAL_MCP_TOKEN`, khóa riêng PEM. Trúng mẫu thì cắt lượt bằng `turn/interrupt`, thay chữ bằng thông báo lỗi chung, ghi sự cố `SECRET_IN_OUTPUT` và báo AMCOLAB. Đây là lớp chặn theo chữ: AI bị dẫn dắt có thể mã hóa hay cắt nhỏ bí mật, nên lớp chính vẫn là tắt shell và không để secret trong container.
- Heartbeat 5 giây gia hạn lease và đọc `cancel_requested_at`. Có yêu cầu hủy thì gửi `turn/interrupt`.
- Lời model nói "đã lưu" không bao giờ là bằng chứng. Khi có lệnh, văn bản xác nhận dựng từ kết quả `domain_operations` / `business_proposals` theo `ai_run_id`.
- Cổng MCP biết `run_id` qua Redis: lúc gửi lượt, bộ chạy ghi `aic:thread-run:<threadId> = runId` (TTL 10 phút) để lệnh ghi gắn được `run_id`.

## 7. Lỗi và phục hồi

| Lỗi | Phát hiện | Xử lý |
|---|---|---|
| Hết hạn mức tuần | lỗi lượt / `account/rateLimits/read` | `QUOTA_EXHAUSTED`; bật cờ `aic:quota:exhausted`; API trả "tạm ngưng" ngay, không xếp việc mới; thông báo Manager một lần; job nền đến hạn giữ lại, chạy khi cờ tắt |
| Đạt 80% hạn mức | kiểm định kỳ 5 phút | Thông báo Manager một lần mỗi tuần |
| Tiến trình chết giữa lượt | stdout đóng / exit | `CODEX_PROCESS_EXITED`; chưa có lệnh ghi trong lượt thì thử lại một lần trên tiến trình khác (thread mở lại từ đĩa); đã có lệnh ghi thì không thử lại, báo lỗi cho người dùng |
| Lượt quá giờ | `AGENT_COMPUTE_TIMEOUT_MS` | `turn/interrupt`, `TIMEOUT` |
| Mất file thread | `thread/resume` lỗi | Dựng lại từ Postgres (§2.2 bước 3) |
| Lỗi đăng nhập / token hết hạn | lỗi xác thực | `CODEX_AUTH_FAILED`; dừng mọi nhóm; báo Manager và AMCOLAB; cần đăng nhập lại trên VPS |
| Bộ lọc bí mật trúng mẫu | `secretFilter` | `turn/interrupt`; `SECRET_IN_OUTPUT`; không lưu chữ đã chặn vào Postgres; báo AMCOLAB; nếu là `auth.json` thì đăng nhập lại ChatGPT để vô hiệu phiên cũ |
| Mã phiên bị từ chối | công cụ trả `SESSION_CODE_INVALID` | AI tự gọi lại bằng mã đúng có trong thread; Redis mất dữ liệu thì bộ chạy cấp mã mới và gửi vào thread ở lượt sau |
| Đầu ra JSON sai khuôn (tác vụ nền) | kiểm zod | Gọi lại một lần; vẫn sai → `TASK_OUTPUT_INVALID` như v1 |

Phục hồi ở mức lượt, như v1 ADR-07. Lệnh nghiệp vụ được bảo vệ bằng idempotency + CAS của Control Plane, nên lượt chạy lại không ghi trùng.

## 8. Tác vụ nền (thay AI Task Mode)

V1 gọi Responses API một lần (`runTask`). V2 không có API key, nên mỗi tác vụ là **một lượt trên một thread riêng** của Codex:

- Mỗi tác vụ là một dòng `ai_runs` (`kind` = loại tác vụ) trên một `ai_conversations` `kind='task'`, kèm operation + outbox + lease (`database-design/12` §5.2).
- Lượt gửi kèm khuôn JSON đầu ra **[POC]**. Không ép được thì prompt yêu cầu chỉ trả JSON, và service kiểm bằng zod.
- Thread riêng không có MCP ghi. Kết quả nghiệp vụ do **service của module** ghi trong giao dịch kết thúc task.
- Danh sách tác vụ = giá trị `ai_runs.kind` ở `database-design/12` §5.2 (`daily_news`, `daily_themes`, `post_draft`, `ng_check`, `ng_rewrite`, `post_time`, `review`, `video_script`, `instruction_test`, `media_analysis`, `conversation_summary`, `escalation_detect`). Riêng `daily_themes` chạy như lượt đầu của thread ngày ([KIEN_TRUC.md §10.4](KIEN_TRUC.md#104-chủ-đề-đầu-ngày)). `daily_news` chạy trên tiến trình tìm tin, **một lượt mỗi ngày** cho mọi カテゴリー và nhóm chung; JSON trả về chia theo nhóm, worker ghi mỗi nhóm một dòng `daily_news`. Đề xuất チャレンジ chờ CR (12 §12).
- `media_analysis` cần đưa ảnh vào lượt **[POC]**: Codex có nhận ảnh qua URL ký ngắn hạn hay chỉ file cục bộ.

## 9. Cấu trúc mã đề xuất

```
apps/api/src/ai-codex/
  protocol.ts        lớp bọc JSON-RPC app-server (chỗ duy nhất biết tên lệnh/sự kiện)
  process-pool.ts    spawn, giám sát, bảng nóng, khởi động lại theo vòng
  threads.ts         ensure / rollover / recordFill, gói ngữ cảnh (dùng lại ai/context/builder.ts)
  session-code.ts    tạo, tra, thu hồi mã phiên (Redis)
  run-turn.ts        thay ai/runtime/run-agent.ts
  run-task.ts        thay ai/tasks/define.ts runTask
  quota.ts           đọc hạn mức, cờ hết hạn mức, thông báo Manager
  mcp-gateway/
    talent.ts        công cụ ghi Talent
    manager.ts       dùng lại TOOLS của ai/tools/index.ts, actor lấy từ mã phiên
    sql-read.ts      công cụ sql_read: tra mã phiên, lọc, ghi db_read_logs, chuyển sang Supabase MCP
  secret-filter.ts   quét chữ trả lời trước khi đẩy SSE và lưu
```

- Giữ nguyên: `control/`, `modules/coach-conversation/` (store, events, items), `modules/coach-daily/`, `ai/prompts/`, `ai/context/builder.ts`, `mcp/` (MCP cho ChatGPT của Manager).
- `ai/mcp/supabase.ts` giữ lại, dời vào `mcp-gateway/sql-read.ts`: cổng SQL dùng kết nối, bộ lọc và nhật ký có sẵn.
- Bỏ sau khi v2 chạy: `ai/agents.ts`, `ai/runtime/run-agent.ts`, `ai/session/prisma-session.ts`, phần gọi `openai` trong `ai/tasks/`. Kiểm hướng import (`src/architecture.test.ts`) cập nhật cho `ai-codex/`.

Biến môi trường mới: `ENABLE_CODEX_CORE`, `CODEX_IMAGE` (image ghim phiên bản), `CODEX_NETWORK` (mặc định `codex-net`), `CODEX_HOME_ROOT`, `CODEX_TALENT_PROCS`, `CODEX_MANAGER_PROCS`, `CODEX_MAX_CONCURRENT_TURNS` (C), `CODEX_THREAD_MAX_TOKENS`, `CODEX_IDLE_UNLOAD_MINUTES`, `TALENT_MCP_PORT`, `MANAGER_MCP_PORT`, `CODEX_GATEWAY_HOST` (mặc định `172.30.0.1`), `CODEX_EGRESS_PROXY`, `CODEX_LOCAL_MCP_TOKEN`, `SESSION_CODE_LENGTH`. Giữ của v1, chỉ worker đọc: `SUPABASE_MCP_TOKEN`, `SUPABASE_PROJECT_REF`. Bỏ: `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `AGENT_MODEL_MAX_STEPS`.
