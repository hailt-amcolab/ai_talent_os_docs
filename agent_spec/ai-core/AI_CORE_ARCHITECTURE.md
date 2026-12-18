# AI Core v1 — Kiến trúc

## 1. Thành phần

| Thành phần | Vai trò với AI Core |
|---|---|
| Tiến trình `api` (Hono) | REST và SSE cho Talent ([API_DESIGN.md](API_DESIGN.md)), webhook fal.ai. Ghi tin nhắn, tạo run, đẩy job; **không gọi model** |
| Tiến trình `worker` | Hai hàng đợi BullMQ, gọi OpenAI, chạy công cụ, vòng kiểm video, dọn log. Giữ các bí mật `OPENAI_API_KEY`, `SUPABASE_MCP_TOKEN`, `FAL_KEY` |
| Postgres (Supabase) | Nguồn sự thật: tin nhắn, run, chủ đề, bài đăng, video, đề xuất, tin tức, log đọc. Runtime dùng role `talent_runtime` |
| Redis | Hàng đợi, khóa mỗi Talent, transcript trong ngày, sự kiện SSE, chống gửi lặp, lịch kiểm video |
| Supabase Storage (bucket riêng) | Ảnh/video gốc, hồ sơ Talent, chỉ thị AI, file trí nhớ. Model và FE chỉ nhận link ký tạm 1 giờ |
| OpenAI API | Agents SDK (`@openai/agents`) cho lượt hội thoại; Responses API (`openai`) cho tác vụ một lần gọi; công cụ `web_search` do OpenAI chạy |
| Supabase MCP chính thức | `execute_sql` chỉ đọc cho `sql_read`. Worker là MCP client; token không ra khỏi worker |
| fal.ai | Tạo video từ ảnh (hàng đợi, webhook có chữ ký, kiểm định kỳ) |

```mermaid
flowchart LR
  FE[PWA Talent] -- REST/SSE --> API[api: Hono]
  API -- ghi tin, tạo run --> PG[(Postgres)]
  API -- job, pub/sub --> R[(Redis)]
  R -- job --> W[worker]
  W -- Agents SDK / Responses --> OAI[OpenAI]
  W -- execute_sql chỉ đọc --> MCP[Supabase MCP] --> PG
  W --> PG
  W -- sự kiện --> R -- SSE --> API
  W -- tạo video --> FAL[fal.ai] -- webhook ký Ed25519 --> API
  W & API --> ST[(Storage)]
```

## 2. Bố cục mã

Tất cả nằm trong `src/ai-core/` của repo BE. Chỉ hai chỗ của BE gọi vào: `src/http/app.ts` (gắn route) và `src/worker-process.ts` (khởi động). `ai-core` chỉ import `core/`, `infra/`, `http/` của BE và hàm đọc hồ sơ `readFields` của module quản lý Talent. Test kiến trúc của BE cấm export `Set`/`Map` dùng chung: muốn cho file khác xem thì export hàm trả bản sao.

| File | Việc |
|---|---|
| `config.ts` | Đọc biến môi trường thành đối tượng `aiCore` (§6); hàm `isEnabled()` |
| `start.ts` | Gắn vào worker: hai consumer, vòng kiểm video 2 giây, dọn `db_read_logs` mỗi giờ, đóng gọn khi tắt |
| `queues.ts` | Hàng đợi `agent-interactive` và `ai-tasks`, `enqueueChat`, `enqueueTask`, vị trí trong hàng |
| `store.ts` | Truy vấn dùng chung, kiểu `UiBlock`, danh sách thẻ `CARD_KINDS`, ngày giờ JST, `createRun` |
| `llm.ts` | `runTurn` (một run Agents SDK, stream), `runTask` (một lần Responses API), `classify` lỗi |
| `runner.ts` | `runThreadTurn`: một lượt của hội thoại trong ngày; giành run, nhịp tim, kết thúc; transcript |
| `transcript.ts` | So phần ngữ cảnh đã đổi, phần cố định trong ngày, làm gọn đầu vào trước khi lưu |
| `context.ts` | Gói ngữ cảnh, khối đầu vào của lượt, thoát ký tự, chọn hướng dẫn |
| `flow.ts` | Giai đoạn, nút được phép, thẻ do code thêm, nhãn nút |
| `gateway.ts` | 10 công cụ cho AI, kiểm tham số, kiểm từ cấm, sự kiện run |
| `commands.ts` | Lệnh nghiệp vụ (chủ đề, bản nháp, video, đề xuất, đặt lịch, trí nhớ), vòng đời video |
| `tasks.ts` | Bộ xử lý hai hàng đợi; tin tức; phân tích ảnh; áp kết quả buổi sáng; nối bước |
| `prompts.ts`, `prompts.guides.ts` | Prompt, đề bài tác vụ, khuôn JSON, kiểm bằng zod ([PROMPTS.md](PROMPTS.md)) |
| `sql-read.ts` | Bộ lọc SQL bằng `libpg-query` |
| `supabase-mcp.ts` | MCP client tới Supabase, giới hạn tốc độ, tách dòng kết quả |
| `gen-sql-schema.ts` → `sql-schema.generated.ts` | Sinh mô tả bảng đọc được cho prompt (`npm run ai:sql-schema`) |
| `media.ts` | Storage, link ký có cache, cắt khung hình video bằng ffmpeg |
| `fal.ts` | Client hàng đợi fal.ai, thân request theo họ model, tải kết quả, kiểm chữ ký webhook |
| `ng-words.ts`, `secret-filter.ts` | Từ cấm; lọc bí mật và từ cấm trên dòng chữ chạy |
| `events.ts` | Tin nhắn hệ thống do code viết; phân loại lỗi và câu báo lỗi |
| `memory.ts` | Định dạng dòng trí nhớ, bỏ dòng trùng, cắt chuỗi an toàn với emoji |
| `routes.ts` | REST, SSE, webhook fal.ai |

Gắn vào BE:

- `src/http/app.ts`: khi `isEnabled()` thì `app.route('/', aiCoreModule({ authenticate, database }))`; bỏ kiểm `Origin` cho đường webhook fal.ai (máy chủ gọi máy chủ, kiểm bằng chữ ký); giới hạn thân request 50 MB riêng cho `POST /api/v1/me/media` (chỉ khi tải lên qua API).
- `src/worker-process.ts`: sau khi container sẵn sàng gọi `startAiCore(database)`; lỗi khởi động chỉ ghi log, worker vẫn chạy phần khác; khi tắt gọi hàm dừng trả về.
- `src/core/errors.ts`: thêm mã `ACTION_NOT_ALLOWED`, `THEME_ALREADY_CHOSEN`, `POST_NOT_EDITABLE`, `PROPOSAL_EXPIRED`, `PROPOSAL_ALREADY_DECIDED`.

Thư viện thêm: `@openai/agents@0.22.0`, `openai@7.64.0`, `@modelcontextprotocol/sdk@1.32.2`, `libpg-query@18.3.0` (đã chạy với các bản này). Ảnh Docker của worker cần `ffmpeg` (có `ffprobe`).

## 3. Luồng một tin nhắn chat

1. FE gọi `POST /api/v1/me/agent/messages` (chữ, nút hoặc ảnh đính kèm) với `Idempotency-Key`.
2. API kiểm nút có được phép ở giai đoạn hiện tại, kiểm ảnh là của Talent, ghi `coach_messages` (+ `coach_message_attachments`).
3. Nếu Talent đã có run `chat` đang **chờ** thì tin gộp vào run đó (`merged:true`); nếu không thì tạo run mới và đẩy job `jobId = runId`. Trả `202 {messageId, runId, merged}`.
4. FE mở `GET …/runs/{runId}/stream` (SSE).
5. Worker giành run, lấy khóa Talent, dựng đầu vào (transcript + phần ngữ cảnh đã đổi + tin mới + ảnh), gọi `runTurn` với 10 công cụ. Chữ chạy qua bộ lọc bí mật/từ cấm rồi phát `delta`; công cụ phát `tool`; `ui_show` phát `card`.
6. Kết thúc: kiểm từ cấm (sửa lại một lần), kiểm bí mật, code bổ sung thẻ, ghi tin của coach với `ui_blocks`, lưu transcript, phát `completed {messageId}`.
7. FE tải lại `GET /api/v1/me/agent/messages`; thẻ có dữ liệu do API đọc từ bản ghi.

Lỗi ở bất kỳ bước nào của worker: run `failed`, code ghi một tin hệ thống giải thích (không tốn lượt AI), phát `failed {code}`. Tin của Talent vẫn "chưa được trả lời", lượt sau trả lời luôn.

## 4. Luồng buổi sáng

```mermaid
sequenceDiagram
  participant S as Bộ hẹn giờ / nút Start
  participant Q as ai-tasks
  participant W as worker
  S->>Q: daily_news (dùng chung, talentId rỗng)
  W->>W: Responses API + web_search → daily_news theo danh mục
  W->>Q: daily_themes cho Talent (kể cả khi tin tức lỗi)
  W->>W: một lượt của hội thoại trong ngày → JSON {due, themes[3], message}
  W->>W: ghi theme_suggestions, ghi tin buổi sáng (thẻ kpi + theme_pick)
```

- `daily_news` chạy một lần mỗi ngày cho mọi danh mục có Talent đang dùng + nhóm chung (一般, chung). Nếu hôm nay đã có tin thì bỏ qua và chạy thẳng `daily_themes`.
- `daily_themes` gộp hai việc trong một lần gọi: chủ đề và tin nhắn giới thiệu chủ đề. Không có run `scheduled_message` theo sau.
- `scheduled_message` (khung trưa/tối, tham số `band`) đã có trong runner và bộ áp kết quả; chưa có bộ hẹn giờ gọi.
- Bộ hẹn giờ thật chưa có: cần chạy `daily_news` lúc 05:00 JST và `daily_themes` cho từng Talent `in_use` có hồ sơ, bắt đầu từ 07:30 JST (§8). Code mẫu chạy chuỗi này khi Talent bấm Start.

## 5. Luồng ảnh và video

**Ảnh/video Talent gửi:** FE tải lên Storage (`talents/<talentId>/<mediaId>`), có dòng `media_assets` `ready` → đẩy run `media_analysis` (AI ghi tóm tắt, nhãn, lỗi chụp vào `media_assets.ai_*`). Trong lượt chat có ảnh đính kèm, model **nhìn thẳng ảnh** (link ký) và video (4 khung hình); các lượt sau dùng tóm tắt đã ghi.

**Video bằng AI:**

```mermaid
sequenceDiagram
  participant T as Talent
  participant W as worker
  participant F as fal.ai
  T->>W: bấm confirm_video (tin có nút)
  W->>W: video_generate: kiểm nút trong lượt, giá không đổi → generating, tính phí
  W->>F: gửi một lần (không thử lại)
  F-->>W: webhook (ký) hoặc kiểm định kỳ
  W->>W: tải về Storage, media_assets ai_video, awaiting_review
  W->>T: tin hệ thống + thẻ video_review; run media_analysis
```

Không có `FAL_KEY` thì chạy chế độ giả: sau `FAKE_VIDEO_SECONDS` giây gắn video mẫu. Chi tiết: [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §4.

## 6. Cấu hình

Biến môi trường (đọc thẳng `process.env`, không qua schema env chung):

| Biến | Mặc định | Dùng ở | Ý nghĩa |
|---|---|---|---|
| `ENABLE_AI_CORE` | tắt | api, worker | `true` mới gắn route và consumer |
| `ENABLE_POST_SCHEDULE` | tắt | api, worker | `true` mới cho đặt/huỷ lịch; Sprint 3 tắt ([FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §2) |
| `OPENAI_API_KEY` | — | worker | Bắt buộc |
| `AI_COACH_MODEL` | — | worker | Model hội thoại, bắt buộc (đã chạy với `gpt-6-luna`) |
| `AI_TASK_MODEL` | = `AI_COACH_MODEL` | worker | Model cho tin tức và phân tích ảnh |
| `AI_TASK_CONCURRENCY` | 6 | worker | Số job song song của hàng `ai-tasks` (§8) |
| `AGENT_MODEL_MAX_STEPS` | 8 | worker | Số lần gọi model tối đa trong một run (gồm vòng công cụ) |
| `AGENT_COMPUTE_TIMEOUT_MS` | 30000 | worker | Hạn một lượt chat (BR-3-4-14, OI-311); quá hạn → run `failed`, phản hồi muộn bị bỏ |
| `TASK_COMPUTE_TIMEOUT_MS` | 180000 | worker | Hạn tác vụ; tin tức được gấp đôi |
| `REDIS_URL` | `redis://127.0.0.1:6379` | cả hai | Tiền tố hàng đợi `ai-talent-os` |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | — | cả hai | Storage |
| `SUPABASE_MCP_URL` | `https://mcp.supabase.com/mcp` | worker | |
| `SUPABASE_MCP_TOKEN`, `SUPABASE_PROJECT_REF` | — | worker | Thiếu thì không có công cụ `sql_read` và prompt bỏ luật về nó |
| `SQL_READ_PER_TURN` | 8 | worker | Số lần `sql_read` mỗi run |
| `SQL_READ_MAX_ROWS` | 100 | worker | |
| `SQL_READ_MAX_BYTES` | 16384 | worker | Cắt dòng cho tới khi JSON kết quả nhỏ hơn |
| `DB_READ_LOG_RETENTION_DAYS` | 7 | worker | |
| `FAL_KEY` | rỗng | worker | Rỗng = video giả |
| `FAL_VIDEO_MODEL` | `fal-ai/kling-video/o3/pro/reference-to-video` | worker | Rẻ nhất trong 3 model khách duyệt (16/12/2026); số ảnh tối đa theo model (`falMaxImages`) |
| `FAL_VIDEO_AUDIO` | bật | worker | `0` = video không tiếng (Kling O3; có tiếng giá cao hơn) |
| `FAL_WEBHOOK_BASE_URL` | rỗng | worker | Gốc HTTPS công khai của API; rỗng = chỉ kiểm định kỳ |
| `FAL_JOB_TIMEOUT_SECONDS` | 600 | worker | Quá hạn thì video `failed` (10 phút, BR-5-2-01, OI-311) |
| `FAKE_VIDEO_SECONDS` | 12 | worker | Chế độ giả |

Hằng số trong code: chat tối đa 30 tin/phút mỗi Talent; giá video đọc từ `system_settings.video_price_estimate`; hạn bấm nút có giá 600 giây; chat 4 job song song, tác vụ 2; khóa Talent 120 giây; hợp đồng run 60 giây, nhịp tim 5 giây.

Worker khởi động sẽ từ chối (ghi log, không gắn AI Core) nếu thiếu `OPENAI_API_KEY` hoặc `AI_COACH_MODEL`. Thiếu token MCP chỉ cảnh báo.

## 7. Khóa Redis

| Khóa | Giá trị | Hạn | Ghi / đọc |
|---|---|---|---|
| `bull:*` (tiền tố `ai-talent-os`) | Job, `jobId = runId`, `attempts:1` | xóa khi xong | queues |
| `aic:thread-busy:daily:<talentId>` | runId giữ khóa | 120 s, gia hạn mỗi 5 s | runner; nhả bằng so-rồi-xóa (Lua) |
| `aic:thread-run:<talentId>` | runId đang chạy | 120 s | runner ghi; gateway đọc để biết run hiện tại |
| `aic:run:<runId>` | `{runId, talentId, answeredMessageIds, cards}` | 1 giờ | runner ghi; gateway đọc/ghi (đếm thẻ) |
| `aic:run-cards:<runId>` | danh sách thẻ `ui_show` đã hiện | 1 giờ | gateway ghi; runner đọc |
| `aic:run-events:<runId>` | danh sách sự kiện SSE | 1 giờ | phát lại cho SSE mở muộn |
| kênh `aic:run:<runId>` | sự kiện SSE | — | pub/sub |
| kênh `aic:talent:<talentId>` | `{type:'message', messageId}` | — | tin hệ thống mới |
| `aic:tx:<talentId>` | transcript (JSON) | 36 giờ | runner |
| `aic:sql-reads:<runId>` | bộ đếm `sql_read` | 1 giờ | gateway |
| `aic:idem:<talentId>:<key>` | kết quả `POST messages` | 24 giờ | api |
| `aic:event:<eventKey>` | cờ đã ghi sự kiện | 7 ngày | events (`SET NX`) |
| `aic:video-due` | sorted set `talentId:videoId`, điểm = lúc kiểm | — | commands, webhook; vòng 2 s của worker |
| `aic:fal:<videoId>` | job fal `{requestId, statusUrl, responseUrl, submittedAt}` | 2 ngày | commands |
| `aic:fal-hook:<videoId>` | kết quả webhook | 1 ngày, `NX` | api ghi; worker đọc trước khi hỏi fal |

Redis mất dữ liệu thì: transcript mở lại từ Postgres (một lần trượt cache); run đang chờ mất job thì bộ quét đẩy lại ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §4); video đang tạo mất lịch kiểm (chưa có bộ quét lại từ `video_generations.status='generating'`).

## 8. Đồng thời

- Hàng `agent-interactive` (chat) chạy 4 job song song; hàng `ai-tasks` chạy `AI_TASK_CONCURRENCY` (mặc định 6; code mẫu 2), độ ưu tiên `daily_news`/`daily_themes`/`scheduled_message` = 2, còn lại (`media_analysis`) = 3 (số nhỏ chạy trước).
- Mỗi Talent một khóa, lấy **trước** khi giành run: job gặp khóa đang giữ thì để run `pending` nguyên, dời job 1 giây (`moveToDelayed`, không tính là lần thử) và ném `DelayedError` ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §4).
- Chỉ một run `chat` **đang chờ** cho mỗi Talent (chỉ mục duy nhất một phần). Tin gửi khi run đang chạy tạo run chờ mới; run đó đợi khóa rồi trả lời mọi tin chưa trả lời.
- **Đỉnh buổi sáng:** mỗi Talent một run `daily_themes` 10–25 giây. Với 6 job song song: 100 Talent ≈ 3–7 phút, 300 Talent ≈ 9–21 phút (2 job: 300 Talent tới 1 giờ). Vì vậy bộ hẹn giờ tạo run `daily_themes` từ **07:30 JST**, sắp theo khung giờ gửi của Talent (sáng trước); tin chỉ ghi khi run xong, nên Talent thấy tin trước hoặc quanh 08:00. Token: 6 run song song × ~31.000 token, mỗi run vài lượt gọi, còn xa hạn 2 triệu token/phút; tăng tiếp khi số Talent lớn hơn, đo lại p95 thời gian xong lô (mục tiêu: lô xong trước 08:00).
- Giới hạn OpenAI của dự án khách (đo 16/12/2026): 5.000 request/phút, 2 triệu token/phút. Một lượt chat ≈ 31.000 token vào (92% cache). Muốn chạy nhiều Talent cùng lúc hơn thì tăng concurrency và đo lại.

## 9. Triển khai

- Cùng ảnh Docker cho `api` và `worker`; worker cần `ffmpeg`/`ffprobe`.
- Bí mật của worker để ở file env riêng của worker (`.env.worker`), không đưa cho `api`.
- Thứ tự lần đầu: áp migration ([DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3) bằng login owner → `npm run ai:sql-schema` (sinh lại mô tả bảng nếu schema khác) → bật `ENABLE_AI_CORE=true` ở cả hai → khởi động lại.
- Webhook fal.ai cần đường HTTPS công khai tới `api` (`/api/v1/webhooks/fal`); không có thì để trống `FAL_WEBHOOK_BASE_URL`, worker tự hỏi fal mỗi 10 giây.

## 10. Phía Manager

Việc Manager được làm qua AI: [README.md](README.md) mục "Phía Manager".

### 10.1. Dùng lại gì của AIコーチ, khác gì

| Phần | Dùng lại | Khác ở phía Manager |
|---|---|---|
| Gọi model | `llm.ts` `runTurn`, `runTask`; `store:false`; không gửi nội dung lên trace ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md)) | Prompt riêng `MANAGER_PROMPT` ([PROMPTS.md](PROMPTS.md) §9), không dùng `PROMPTS.md` |
| Hàng đợi, khóa, SSE | `agent-interactive`, nhịp tim run, kênh sự kiện | Khóa và transcript theo `managerId`, không theo `talentId` |
| `sql_read` | `sql-read.ts` chế độ `open`, `supabase-mcp.ts`, `db_read_logs` ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §5) | Bỏ luật 6–7 (một talent), giữ luật 8 (cột ẩn) ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §6.2) |
| Lệnh ghi | Command handler dùng chung với màn hình M-08, M-15/M-16 và module Bài đăng | Không tự viết đường ghi riêng cho AI |
| Đề xuất | `business_proposals` (`channel='manager_chat'`) | Không hết hạn, xác nhận khi đối tượng đã đổi thì hỏi lại (`database-design/12` §5.4) |
| Giai đoạn, nút | Không có | Không có `flow.ts`, `allowedActions`, `<guide>`; chỉ có thẻ đề xuất ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §6.1) |
| Từ cấm | `ng-words.ts` | Câu trả lời cho Manager không lọc; chỉ kiểm nội dung sẽ đăng (bài của tài khoản văn phòng) và, nếu khách muốn, chỉ thị (README, V6) |
| Trí nhớ dài hạn | Không dùng | Không có `memories.md` cho Manager |

Prompt Manager là prompt riêng ([PROMPTS.md](PROMPTS.md) §9), không ghép từ các phần của prompt Talent.

### 10.2. Kiến trúc

```mermaid
flowchart LR
  AD[Màn quản trị M-17] -- REST/SSE --> API[api]
  CG[ChatGPT của Manager] -- OAuth + /mcp --> API
  API -- job manager_chat --> R[(Redis)] --> W[worker]
  W -- Agents SDK --> OAI[OpenAI]
  W -- công cụ Manager --> CORE[manager-core]
  API -- công cụ /mcp --> CORE
  CORE --> PG[(Postgres)] & ST[(Storage)]
  API -- sql_read qua cổng nội bộ --> W -- execute_sql chỉ đọc --> MCP[Supabase MCP]
```

- **M-17**: giống chat của Talent. API ghi tin, tạo run, đẩy job; worker gọi model và chạy công cụ.
- **`/mcp`**: ChatGPT là model. Hệ thống không gọi OpenAI, không có prompt, chỉ cung cấp công cụ. `/mcp` chạy trong API; OAuth, `mcp_grants`, hạn mức theo [chatgpt-mcp-spec/HUONG_DAN_TICH_HOP_VI.md](../chatgpt-mcp-spec/HUONG_DAN_TICH_HOP_VI.md) §4–§5, §9.
- **`sql_read` của `/mcp`**: token Supabase MCP chỉ ở worker, nên API gọi cổng nội bộ `POST /internal/sql-read` của worker (mạng nội bộ, `WORKER_INTERNAL_TOKEN`). Thân request: `{ managerId, mcpGrantId, query }`.

Bố cục mã đề xuất, trong `src/ai-core/manager/`:

| File | Việc |
|---|---|
| `manager-core.ts` | Công cụ đọc dùng chung (`talent_search`, `context_read`, `instruction_read`, `sql_read`) và kiểm tham số. Nhận `actor = { managerId, channel, conversationId?, runId?, mcpGrantId? }` |
| `manager-tools.ts` | Công cụ của M-17 cho Agents SDK: phần đọc + `*_prepare` + `proposal_confirm` + `ui_show` |
| `mcp-tools.ts` | Công cụ của `/mcp`: phần đọc + `profile_update`, `instruction_update` (ghi ngay sau khi ChatGPT hỏi) |
| `manager-runner.ts` | Một lượt M-17: dựng lịch sử, gọi `runTurn`, lưu tin AI |
| `manager-prompt.ts` | `MANAGER_PROMPT`, `MANAGER_PROMPT_VERSION` |
| `manager-routes.ts` | REST và SSE của M-17 ([API_DESIGN.md](API_DESIGN.md) §8) |
