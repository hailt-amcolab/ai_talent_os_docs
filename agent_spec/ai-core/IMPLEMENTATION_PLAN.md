# AI Talent OS — Kế hoạch triển khai AI Core

> **AI Core v2 (03/12/2026):** kiến trúc đích đã chuyển sang Codex app-server, xem [ai-core-v2](../ai-core-v2/README.md). File này mô tả code v1 còn chạy trong `apps/api` tới khi chuyển xong. Kế hoạch mới: [KE_HOACH_POC_VA_TRIEN_KHAI.md](../ai-core-v2/KE_HOACH_POC_VA_TRIEN_KHAI.md) (POC trước, rồi giai đoạn 1–6). Việc T8.x (Supabase MCP của trợ lý Manager) chuyển thành cổng SQL của worker.

**Bản 1.1 · 26/11/2026.** Thuộc bộ [AI Core](README.md). Lõi AI Core (P0–P4, một phần P6) **đã làm xong** ngày 26/11/2026; các giai đoạn đã xong, đánh giá code demo cũ và cách chuyển đổi nằm ở [Lịch sử triển khai](LICH_SU_TRIEN_KHAI.md). File này giữ: cấu trúc mã hiện tại, quy tắc phụ thuộc, việc còn lại và ánh xạ ca kiểm. Muốn thêm tool, task hay lệnh mới: [Hướng dẫn mở rộng](HUONG_DAN_MO_RONG.md). Ước lượng tính bằng ngày công, sai số ±30%, không phải cam kết lịch phát hành.

## 1. Cấu trúc mã hiện tại

```
apps/api/
  src/
    server.ts, worker.ts, container.ts     # container nối control/, ai/, mcp/; worker: dispatcher, 2 lane BullMQ, scheduler, reconciler, export
    config/env.ts                          # AI_COACH_MODEL, ENABLE_AGENT_*, AGENT_*, ENABLE_MANAGER_MCP, MCP_*
    core/errors.ts, core/hash.ts           # AppError; sha256 + JSON chuẩn hóa
    control/                               # Business Control Plane (ADR-11), không import module nào
      actor.ts        # Actor (talent|manager), dựng từ phiên/grant; kiểm còn hoạt động
      access.ts       # Capability, Channel, ma trận ALLOWED, assertCapability, assertActive
      commands.ts     # execute(): idempotency key, CAS (qua handler), receipt, audit, outbox, một transaction
      proposals.ts    # ProposalService + interface ProposalHandler: prepare / view / confirm / reject / expireDue
      idempotency.ts  # once(): idempotency_requests cho POST
      rate-limit.ts, tx.ts
    ai/
      agents.ts       # agentFor(channel): talent_coach | manager_assistant
      tools/          # define.ts (defineTool, sdkTools, toolError), index.ts (TOOLS)
      tasks/          # define.ts (runTask), daily-topics.ts
      prompts/        # registry.ts: agent.talent@1, agent.manager@2 (task.daily_topics@1 nằm trong tasks/daily-topics.ts)
      context/        # builder.ts (ContextPack + manifest)
      session/        # prisma-session.ts, history.ts (cắt lịch sử)
      runtime/        # run-agent.ts (runAgentEvent)
    modules/
      coach-config/        # model.ts, reader.ts (đọc), handlers.ts (handler lệnh)
      coach-conversation/  # store.ts (hội thoại, run: submit/claim/lease/finish/cancel/reconcile), items.ts, events.ts (Redis pub/sub)
      coach-daily/         # service.ts (DailyTopicsService: schedule/lease/run/reconcile)
      auth/, pwa/, system/, upload-post/
    mcp/              # server.ts (/mcp), auth.ts (TokenVerifier, grant)
    http/             # app.ts, agent.ts (REST + SSE), proposals.ts, ai-sandbox.ts
  tools/                                   # agent-smoke.ts, load-morning.ts, test-local.sh, ai-talent.ts
apps/web/
  lib/api/agent.ts                         # client agent + proposals
  components/demo/AgentDemo.tsx, ProposalConfirm.tsx
  app/pwa/coach/, app/pwa/confirm/[proposalId]/
```

## 2. Đồ thị phụ thuộc

```mermaid
flowchart LR
  http --> control
  http --> modules
  http --> airt["ai/runtime (submit)"]
  mcp --> control
  mcp --> modules
  airt --> agents["ai/agents"] --> tools["ai/tools"] --> control
  tools --> ports["port đọc của modules"]
  airt --> session["ai/session"]
  airt --> ctx["ai/context"] --> ports
  modules --> tasks["ai/tasks"] --> prompts["ai/prompts"]
  agents --> prompts
  modules --> control
  control --> infra
  modules --> infra
  ai_all["ai/*"] --> infra
```

Quy tắc chi tiết: [Kiến trúc §8](AI_CORE_ARCHITECTURE.md#8-ranh-giới-module-và-quy-tắc-phụ-thuộc). Kiểm bằng `apps/api/src/architecture.test.ts` (chạy trong `npm test` và CI); phần "ghi của module khác" và "lối vào không truy vấn DB" vẫn giữ bằng review. Quy tắc cứng nhất: `control/` không import `modules/` hay `ai/` (module đăng ký handler qua `container.ts`).

## 3. Việc còn lại

### 3.1. Lõi (không phụ thuộc đặc tả module)

| Mã | Việc | Tiêu chí chấp nhận | Chờ gì |
|---|---|---|---|
| T4.1 | VT-08: POC OAuth với ChatGPT (authorization server, PKCE, audience, refresh, revoke); cắm verifier thật vào `createApp(deps, verifier)`; cách cấp `mcp_grants` | Kết nối thật thành công; quyết định ghi vào ADR-14 | URL HTTPS công khai, tài khoản ChatGPT ([Runbook §3.1](TEST_RUNBOOK.md)) |
| T6.2 | VT-09 đo thật: 300 Talent giả, model thật | Mọi task xong trước hạn khung, dư ≥ 30% | Staging + hạn mức OpenAI (script `npm run load:morning` đã có) |
| T6.3b | ~~BullMQ limiter~~ **Đã làm 27/11**: limiter số job/phút mỗi lane (`AGENT_JOBS_PER_MINUTE`, `AI_TASK_JOBS_PER_MINUTE`, mặc định tắt); TPM để backoff 429 của SDK; giới hạn chi tiêu đặt ở trang OpenAI | Không vượt RPM khi tải đỉnh (đo cùng VT-09) | Giá trị chọn khi đo VT-09 |
| T6.4 | Review bảo mật theo [SECURITY_DESIGN](SECURITY_DESIGN.md); backup/restore staging (AIC-T16) | Biên bản review | Staging |
| T6.6 | ~~FE dùng SSE~~ **Đã làm 27/11**: `agentApi.stream` + `parseSse` (có unit test), `/pwa/coach` hiện chữ đang viết, lỗi/đóng sớm → polling | AIC-T37 ở FE | Kiểm tay trên trình duyệt |
| T6.7 | ~~Lint import + eval CI~~ **Đã làm 27/11**: `src/architecture.test.ts` (quét import theo §8, không dùng ESLint) trong `npm test`; `.github/workflows/ci.yml` (API `test:local`, web lint/test/build); eval **không** đưa vào CI (tốn token, quyết định 27/11) | CI đỏ khi import sai hướng | Lần chạy CI đầu |
| T7.1 | Task `daily_trends` — **code + test xong 27/11** (lưu trong `ai_task_runs.output`, không thêm bảng). Chạy thật với OpenAI đạt và migration đã áp Supabase dev (27/11). Còn: eval `daily_topics` @2 (ca d21–d25, chưa chạy theo quyết định 27/11); lưu link nguồn vào chủ đề cho màn hiển thị; đo phí web search trên hóa đơn OpenAI | Eval ≥ ngưỡng khi chạy | Màn hiển thị chủ đề |
| T7.2 | Bổ sung đầu vào `daily_topics`: ~~thứ trong tuần~~ (xong 27/11); tóm tắt hội thoại 24 giờ; thông tin Manager đăng ký có ngày (sinh nhật, lịch xuất hiện) | Chỉ thị "theo thứ" áp dụng đúng; sự kiện sắp tới xuất hiện trong chủ đề | Quyết định nơi lưu "thông tin bổ sung có ngày" |
| T7.3 | Điều kiện bắt đầu chủ đề theo dấu 登録完了 (QA54/92) thay cho "trường profile không rỗng" | Talent chưa 登録完了 không có chủ đề; đã 登録完了 dù hồ sơ trống vẫn có | Cột/màn 登録完了 |
| T8.1 | **Xong 30/11 (code + DB tạm):** migration P-27 `20261130000000_db_read_logs`; còn áp Supabase dev (ADR-18) | `db:diff` rỗng; `talent_runtime` chỉ SELECT/INSERT | Chốt Q-AI-04/05 |
| T8.2 | **Code xong 30/11, chưa chạy thật:** kết nối Supabase MCP trong worker (`ai/mcp/supabase.ts`): `MCPServerStreamableHttp`, `toolFilter`, `toolInputGuardrails`, ghi `db_read_logs`; gắn vào `manager_assistant`; prompt `agent.manager@3` | Ca kiểm của ADR-18 đạt trên project dev | PAT Supabase giới hạn theo project dev; T8.1 |
| T8.3 | Thử trên project dev: read_only chặn ghi, RLS có áp không, guardrail chặn đủ, tải | Biên bản thử; cập nhật ADR-18 | T8.2 |
| T8.4 | Cập nhật hướng dẫn setup (tab "Setup MCP Supabase" trong `KIEN_TRUC_AI_CORE.html`) theo kết quả thử | Làm lại được từ đầu | T8.3 |
| T6.8 | Job dọn `idempotency_requests` quá hạn | Dòng quá `expires_at` bị xóa bằng role riêng | Chính sách retention (CR08) |

### 3.2. Theo module nghiệp vụ (P5, 2–4 ngày mỗi module)

| Task | Phụ thuộc | Nội dung |
|---|---|---|
| T5.1 | Đặc tả Posting, mở ghi `posts` ngoài `draft` | Task `caption`, `caption_rewrite`, `ng_check`, `post_time`; tool `draft_create/revise`, `post_delivery_read` |
| T5.2 | Đặc tả Media, VT-06 | Task `media_analysis`; tool `media_read` |
| T5.3 | Đặc tả autopost theo trả lời QA70/83 ngày26/11 | Bật `autopost_set_theme` |
| T5.4 | Đặc tả Challenge theo ba điểm QA72 chấp thuận26/11; prompt Nonaka còn xác nhận27/11 | `challenge_suggest`, `challenge_respond` |
| T5.5 | 確認61/62 | `video_script` |
| T5.6 | Metrics canonical mở ghi | `context_read` section `metrics`; `daily_review`, `weekly_review`; đưa bài phản hồi tốt + kết quả hôm qua, số ngày liên tiếp, follower tăng vào `daily_topics` và lời chào |


## 4. Ánh xạ ca kiểm hồi quy

Cột "So với test demo" là lịch sử (test demo đã xóa); cột "Trạng thái" là hiện tại. Test ở `apps/api/src/**/*.integration.test.ts`, chạy bằng `npm run test:local`. Ca toàn hệ thống AIC-T22–T35 ở [module nghiệp vụ §5](BUSINESS_MODULES.md#5-ca-kiểm-toàn-hệ-thống).

| Mã | Ca | So với test demo | Trạng thái |
|---|---|---|---|
| AIC-T01 | Gửi trùng requestKey | Giữ | Đạt |
| AIC-T02 | Talent đọc Talent khác, actor giả trong args | Giữ | Đạt |
| AIC-T03 | Xác nhận proposal A với hash/đích khác; grant đã thu hồi | Giữ, đổi sang `/admin/proposals/*` | Đạt |
| AIC-T04 | Hai kênh cùng sửa một chỉ thị | Giữ | Đạt |
| AIC-T05 | Crash sau tool ghi | **Viết lại:** tool ghi gọi lại cùng tham số trong run → một lệnh; worker chết sau lệnh → lệnh còn, run failed | Đạt |
| AIC-T06 | Crash ở bước model | **Viết lại:** chết khi đang gọi model → `WORKER_LOST`, item của run bị discard; chết trước `model_started_at` → requeue một lần | Đạt |
| AIC-T07 | Redis mất job | Giữ | Đạt |
| AIC-T08 | Mất lease rồi kết quả về muộn | **Viết lại:** `finishRun` của worker cũ bị fence từ chối | Đạt |
| AIC-T09 | Xác nhận, crash, hai xác nhận đồng thời | **Viết lại:** confirm đồng bộ ghi đúng một lần; confirm đồng thời → một lệnh; confirm vs hết hạn | Đạt |
| AIC-T10 | Usage nhiều request, Manager không gắn Talent, chi phí chưa rõ | Giữ (một dòng mỗi request) | Đạt |
| AIC-T11 | Thiếu adapter, profile rỗng, xung đột category | Giữ | Đạt |
| AIC-T12 | Model nói đã lưu khi bị từ chối | Giữ | Đạt (test + eval) |
| AIC-T13 | Reload, hủy, đăng nhập lại | Giữ | Đạt |
| AIC-T14 | MCP sai issuer/aud/revoke | Giữ (P4) | Đạt với verifier dev; OAuth thật chờ VT-08 |
| AIC-T15 | Production và route demo | Giữ | Có (cờ demo bị chặn ở production, `config/env.ts`) |
| AIC-T16 | Backup/restore | Giữ (P6) | Chưa (T6.4) |
| AIC-T17 | Model gửi sai tham số rồi sửa | **Viết lại:** lỗi strict schema của SDK trả cho model; bị chặn bởi `maxTurns` | Đạt (test + eval) |
| AIC-T18 | Replay confirm/cancel cùng key | **Viết lại:** dùng `idempotency_requests` | Đạt |
| AIC-T20 | OneDrive mất kết nối khi lưu profile | Bỏ (30/11/2026) | Không còn OneDrive |
| AIC-T21 | Ngôn ngữ UI, AAL1/AAL2, demo ở production | Giữ | Chờ kiểm tay giao diện |
| AIC-T36 | Run lỗi giữa chừng → lượt sau không gặp `function_call` mồ côi | Mới | Đạt |
| AIC-T37 | SSE ngắt giữa chừng; mở stream của run đã xong | Mới | Đạt ở BE; FE đã làm (T6.6), chưa kiểm tay |
| AIC-T38 | Import sai hướng bị CI chặn | Mới | Đạt: `src/architecture.test.ts` bắt cả 3 dạng import (thử gài vi phạm) |
| AIC-T39 | Eval dưới ngưỡng chặn PR đổi prompt/model | Mới | Bỏ (30/11/2026): đã xóa bộ eval |
| AIC-T40 | MCP không xác nhận được nếu không qua phiên Manager AAL2 | Mới | Đạt |
| AIC-T41 | `daily_topics` chạy lại cùng Talent/ngày/khung → không tạo trùng; quá hạn khung → `MISSED_WINDOW` | Mới | Đạt |

## 5. Điều kiện hoàn tất phần lõi

- Các việc ở §3.1 đạt tiêu chí; mọi ca ở §4 không thuộc P5 đạt.
- Mỗi run/task có `prompt_version`, `model`, usage; trace không chứa nội dung.
- Q-AI-01…03 có trả lời hoặc đang ở mặc định đã ghi.
