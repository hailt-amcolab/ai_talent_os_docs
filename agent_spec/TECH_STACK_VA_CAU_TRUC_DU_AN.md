# Tech stack và cấu trúc dự án

Tài liệu này mô tả codebase: công nghệ, cấu trúc, mẫu thiết kế, quy ước và cách triển khai. Dự án có **hai repo riêng**: `ai-talent-os-be` (BE, triển khai lên VPS) và `ai-talent-os-fe` (FE, triển khai lên Vercel); mọi đường dẫn mã trong tài liệu tính từ gốc repo tương ứng. Phiên bản thư viện lấy theo lockfile của từng repo. Tính năng nghiệp vụ làm theo `SCD/`; đặc tả từng dịch vụ ở các bộ khác trong `agent_spec/`. Phần AI theo kiến trúc **AI Core v2** ([ai-core-v2/](ai-core-v2/README.md), bản 1.1 ngày 14/12/2026): Codex app-server trong container trên VPS, đăng nhập bằng một tài khoản ChatGPT dùng chung, không có OpenAI API key.

## 1. Kiến trúc tổng thể

```mermaid
flowchart LR
  subgraph V["Vercel"]
    W["FE (ai-talent-os-fe)<br/>Next.js PWA (chỉ giao diện)"]
  end
  subgraph S["VPS"]
    P["nginx<br/>reverse proxy HTTPS"]
    A["api<br/>Hono, PM2 cluster (compose)"]
    K["worker<br/>dist/worker.js (compose)"]
    R[("redis<br/>BullMQ")]
    CX["Container Codex (compose)<br/>bridge.mjs + app-server, mạng codex-net"]
    EG["proxy ra ngoài<br/>chỉ tới OpenAI"]
    P --> A
    A <--> R
    K <--> R
    K -- "TCP 4500 qua cầu nối" --> CX
    CX -- "cổng MCP của worker<br/>(ghi + sql_read)" --> K
    CX --> EG
  end
  B["Trình duyệt / PWA<br/>của Talent, Manager"] -- "Tải trang, JS, sw.js" --> W
  B -- "HTTPS, JSON, SSE<br/>Authorization: Bearer" --> P
  B -- "Giữ / làm mới phiên" --> SA["Supabase Auth"]
  CG["ChatGPT (MCP)"] -- "/mcp" --> P
  A --> DB[("Supabase Postgres<br/>(Prisma)")]
  K --> DB
  A --> ST[("Supabase Storage<br/>ảnh, video")]
  K --> ST
  EG --> OA["OpenAI<br/>(gói ChatGPT, qua Codex)"]
  K --> SM["Supabase MCP<br/>chỉ đọc"]
  K --> X["Dịch vụ ngoài<br/>Upload-Post, fal.ai,<br/>SMTP của khách, Web Push"]
  A --> X
  X -- "Webhook" --> P
```

- **Hai nơi triển khai, hai tên miền.** FE trên Vercel, BE (nginx + API + worker + Redis) trên VPS. Ví dụ `app.<tên miền>` và `api.<tên miền>`. Trình duyệt gọi thẳng BE theo `NEXT_PUBLIC_API_URL`, không đi qua Vercel.
- **nginx** là cửa vào duy nhất của VPS: giữ chứng chỉ HTTPS, chuyển request tới `api` ở `127.0.0.1:8080`. Cấu hình bắt buộc ở mục 7.3.
- **Xác thực bằng Bearer token, không dùng cookie** (`lib/api/client.ts` của FE), nên khác tên miền vẫn chạy. SSE đọc bằng `fetch` (`apiStream`) vì `EventSource` không gửi được header Authorization.
- **BE chỉ nhận request từ FE đã khai báo:** CORS theo `CORS_ORIGINS`, và `requireOrigin` chặn request ghi có `Origin` lạ (`src/http/app.ts`, `src/http/auth.ts`).
- **FE chỉ có giao diện.** Không có route API, server action, middleware hay rewrite `/api`. Không đặt khóa bí mật hay logic nghiệp vụ trên Vercel.
- **BE là nơi duy nhất** đọc/ghi dữ liệu ứng dụng, cấp quyền nghiệp vụ, giữ khóa bí mật, nhận webhook và mở `/mcp`. FE chỉ gọi Supabase Auth để giữ/làm mới phiên; đăng nhập mật khẩu đi qua BE.
- **Supabase:** Postgres (dữ liệu nghiệp vụ), Auth, Storage (ảnh, video, bucket private, bản gốc lâu dài). Hồ sơ, chỉ thị AI, kiến thức, mục tiêu, số liệu chỉ nằm trong Postgres; hệ thống không dùng OneDrive (khách chốt 02/12/2026).
- **Một VPS** chạy `nginx` cài trên máy, còn lại **hết trong Docker Compose** của repo BE (V2-ADR-18, 14/12/2026): `migrate`, `api` (PM2 cluster), `worker`, `redis`, proxy ra ngoài `codex-egress` và các container Codex sống lâu dài (`codex-talent-<n>`, `codex-manager-<n>`, `codex-task-<n>`, `codex-news`) trong mạng `internal` `codex-net`. Worker nói với Codex qua cầu nối TCP `bridge.mjs` trong mỗi container; không container nào mount `docker.sock`, không có PM2 hay user hệ thống riêng cho worker trên máy ([ai-core-v2/VAN_HANH.md](ai-core-v2/VAN_HANH.md)). VPS chỉ giữ dữ liệu Redis (hàng đợi); hỏng VPS thì dựng lại được, reconciler của worker đọc lại trạng thái từ Postgres.

## 2. Tech stack

### 2.1. FE (repo `ai-talent-os-fe`)

| Thành phần | Phiên bản | Vai trò |
|---|---|---|
| Node.js | 22.20 (tối thiểu 22.18) | Chạy build, dev, kiểm thử |
| Next.js (App Router, Turbopack) | 16.4.6 | Khung giao diện; bật `cacheComponents`, `partialPrefetching`. `output: 'standalone'` chỉ dùng cho image Docker local, Vercel bỏ qua |
| React / React DOM | 19.3.0 | Giao diện |
| TypeScript | 5.9.3 | Kiểu tĩnh, `strict` |
| ESLint + eslint-config-next | 9.39.5 / 16.4.6 | Lint (có luật React Compiler như `set-state-in-effect`) |
| Vitest + Testing Library (`@testing-library/react`, `jsdom`, `@vitejs/plugin-react`) | 5.1.2 / 16.3.3 / 31.0.1 / 6.3.0 | Kiểm thử FE, một bộ chạy cho cả `lib/` và component (`node:test` không chạy được `.tsx`). BE vẫn dùng `node:test` |
| TanStack Query (`@tanstack/react-query`) | 5.108.4 | Quản lý dữ liệu lấy từ BE ở component: đang tải, lỗi, thử lại, cache, làm mới. Hàm gọi vẫn là `lib/api/<tính năng>.ts` |
| MSW (Mock Service Worker) | 3.0.8 | Chỉ khi dev: giả lập API ở tầng mạng để làm FE trước BE. Bật bằng `NEXT_PUBLIC_API_MOCKING=enabled`; không bao giờ bật ở bản build production |
| Web API của trình duyệt | — | Service worker, Push API, Notification, Badging API, Web App Manifest |
| Tailwind CSS (+ `@tailwindcss/postcss`) | 4.3.5 | Kiểu dáng. Design token là biến CSS đặt tên giống hệt Figma (`--text-primary`, `--brand-default`…) khai trong `app/globals.css` rồi đưa vào `@theme`; đổi màu theo khách chỉ sửa một tệp |
| Radix UI (`radix-ui`) | 1.8.1 | Phần hành vi khó của component (Dialog, Popover, Select, Tabs, Switch, Toast): bàn phím, focus, ARIA. Giao diện tự dựng theo Figma, không dùng theme của thư viện |
| `@supabase/supabase-js` | 2.119.0 | Giữ/làm mới phiên; tải ảnh, video lên Supabase Storage (TUS cho video) |
| `openapi-typescript` | 7.13.0 | Sinh `lib/api/schema.d.ts` từ `lib/api/openapi.json` (`npm run api:types`) |

**Next.js 16 khác bản cũ ở những điểm ảnh hưởng tới mã FE:**

| Điểm | Áp dụng trong dự án |
|---|---|
| Turbopack mặc định cho `next dev` và `next build` | Không thêm cờ `--turbopack`; không dùng cấu hình webpack riêng |
| `params`, `searchParams`, `cookies()`, `headers()` chỉ dùng bất đồng bộ | Luôn `await props.params`, `await props.searchParams`; kiểu là `Promise<…>` |
| `cacheComponents: true` (thay cờ PPR cũ) | Trang là Server Component tĩnh; dữ liệu của người dùng lấy phía trình duyệt qua `lib/api/`. Server Component nào đọc dữ liệu thay đổi theo request phải bọc trong `<Suspense>` |
| `middleware.ts` đổi tên thành `proxy.ts` | Dự án không dùng (FE không có middleware/proxy) |
| `next lint` đã bỏ; `next build` không còn chạy lint | Lint bằng `npm run lint` (`eslint`, cấu hình flat `eslint.config.mjs`); chạy `npm run lint` và `npm run build` ở máy trước khi mở PR |
| `serverRuntimeConfig`, `publicRuntimeConfig` đã bỏ | Chỉ dùng biến môi trường (`NEXT_PUBLIC_*`, mục 6.1) |
| Parallel route bắt buộc có `default.tsx` | Dùng slot `@…` thì thêm `default.tsx`, không thì build lỗi |
| `instrumentation-client.ts` chạy trước khi React gắn | Nơi đăng ký service worker và bắt `beforeinstallprompt` |
| Yêu cầu tối thiểu | Node 20.9+, TypeScript 5.1+; trình duyệt Chrome/Edge/Firefox 111+, Safari 16.4+ (khớp yêu cầu iOS 16.4 của PWA) |

### 2.2. BE (repo `ai-talent-os-be`)

| Thành phần | Phiên bản | Vai trò |
|---|---|---|
| Node.js | 22.20 (tối thiểu 22.18) | Chạy thẳng tệp `.ts` khi dev (bỏ kiểu), chạy `dist/` khi production |
| TypeScript | 5.9.3 | `module: nodenext`, `rewriteRelativeImportExtensions`, `erasableSyntaxOnly` (không dùng enum, namespace, tham số thuộc tính) |
| Hono | 4.13.19 | Khung HTTP; middleware: CORS, header bảo mật, giới hạn thân request, request id |
| @hono/node-server | 2.1.8 | Chạy Hono trên Node |
| @hono/zod-openapi | 1.6.3 | Khai báo API bằng `createRoute` + zod: tự kiểm đầu vào, suy kiểu, sinh `/openapi.json` |
| zod | 4.6.7 | Kiểm dữ liệu (biến môi trường, đầu vào API) |
| Prisma ORM + @prisma/adapter-pg + pg | 7.10.1 / 8.23.1 | Truy cập Postgres, migration; client sinh vào `src/generated/prisma` |
| web-push | 3.6.7 | Gửi Web Push bằng VAPID |
| PM2 | 7.1.2 | Quản lý tiến trình: cluster cho API, tự khởi động lại, chờ request xong mới tắt |
| dotenv | 18.0.10 | Chỉ cho Prisma CLI đọc `.env` (`prisma.config.ts`) |
| BullMQ + ioredis; Redis | 6.7.8 + 5.11.1; image `redis:7.4-alpine` | Hàng đợi `agent-interactive`, `ai-tasks` và lịch chạy của worker |
| Codex CLI (`codex app-server`) | ghim phiên bản, chốt sau POC | Bộ máy AI duy nhất (AI Core v2): chat của Talent và Manager, tác vụ nền, tìm xu hướng. Chạy trong container của compose; worker nói JSON-RPC qua TCP tới cầu nối `bridge.mjs`, cầu nối nối với stdin/stdout của `codex app-server` (`src/ai-codex/`, `deploy/codex/`), bật bằng cờ `ENABLE_CODEX_CORE`. Không dùng `@openai/agents` hay `openai`, không có OpenAI API key |
| Docker Engine + Compose (trên VPS) | bản ổn định | Chạy mọi service của BE, kể cả container Codex và proxy ra ngoài; mạng `codex-net` khai `internal: true` trong compose |
| `@modelcontextprotocol/sdk` | 1.32.2 | Máy chủ MCP cho ChatGPT của Manager tại `/mcp` (`src/mcp/`, có thêm `sql_read`); cổng MCP của worker cho Codex (`src/ai-codex/mcp-gateway/`: công cụ ghi + `sql_read`); kết nối Supabase MCP chỉ đọc từ worker (`mcp-gateway/sql-read.ts`) |
| `@supabase/supabase-js` | 2.119.0 | Kiểm JWT (`getClaims()`), tra user và phiên; Supabase Storage (signed URL cho ảnh, video) |
| Upload-Post | gọi bằng `fetch` | Đăng bài SNS, số liệu |
| `@fal-ai/client` | 1.11.0 | Client chính thức của fal.ai để tạo video AI (Kling): gửi job vào hàng đợi của fal (`fal.queue.submit`), nhận kết quả qua webhook hoặc hỏi trạng thái; chỉ gọi từ worker, khóa `FAL_KEY` chỉ ở BE |
| Nodemailer | 10.6.2 | Gửi mọi thư (kết quả đơn, mật khẩu tạm, đặt lại mật khẩu, thông báo cho Manager) qua SMTP của nhà cung cấp khách đã có; chỉ gọi từ worker hoặc BE. Supabase Auth không gửi thư nào |

### 2.3. Hạ tầng và vận hành

| Thành phần | Vai trò |
|---|---|
| Vercel | Chứa FE (repo `ai-talent-os-fe`), build và phục vụ PWA qua HTTPS. Cấu hình ở mục 7.2 |
| VPS Xserver | Chứa BE: `nginx` cài trên máy; mọi thứ khác trong Docker Compose: `migrate` (chạy một lần trước `api`), `api` (PM2), `worker`, `redis`, `codex-egress`, các container Codex |
| nginx | Reverse proxy HTTPS trước `api`; chứng chỉ cho tên miền BE. Webhook, Web Push và `/mcp` đều cần HTTPS |
| Docker Compose (`docker-compose.yml` ở gốc repo BE) | `migrate`, `api`, `worker`, `redis` (có mật khẩu, AOF), `codex-egress`, `codex-*`; hai mạng `backend` và `codex-net` ([ai-core-v2/VAN_HANH.md §5](ai-core-v2/VAN_HANH.md#5-compose)); `db` PostgreSQL 17 local là tùy chọn (profile `local-db`) |
| Image Codex (`talentos/codex:<phiên bản>`), image proxy ra ngoài (Squid) | Node + Codex CLI ghim phiên bản + `bridge.mjs`; proxy chỉ cho tên miền OpenAI. Thiết kế ở [ai-core-v2/VAN_HANH.md §1–§2](ai-core-v2/VAN_HANH.md#1-image-codex) |
| Image `node:22.20-alpine` | Build nhiều tầng, chạy bằng user `node`, có healthcheck |
| Supabase (Postgres, Auth, Storage) | Dữ liệu nghiệp vụ, đăng nhập, ảnh và video |

## 3. Cấu trúc thư mục

BE và FE là hai repo độc lập: mỗi repo có `package.json`, lockfile, cấu hình build và nơi triển khai riêng, không import mã của nhau. FE chỉ biết BE qua hợp đồng `openapi.json`. Cây thư mục dưới đây là gốc của từng repo.

### 3.1. BE (repo `ai-talent-os-be` → VPS)

```
ai-talent-os-be/
├─ src/
│  ├─ server.ts                     Điểm vào HTTP: đọc env → createContainer → createApp → serve; tắt êm khi nhận SIGTERM
│  ├─ worker.ts                     Điểm vào worker (không HTTP): hàng đợi BullMQ, lịch chạy, reconciler, outbox
│  ├─ container.ts                  Composition root: tạo mọi phụ thuộc dùng chung một lần
│  ├─ config/
│  │  └─ env.ts                     Kiểm biến môi trường bằng zod
│  ├─ core/
│  │  └─ errors.ts                  AppError và các hàm tạo lỗi
│  ├─ http/
│  │  ├─ app.ts                     Dựng app Hono: middleware, CORS, gắn module, dạng lỗi, OpenAPI
│  │  └─ auth.ts                    Guard xác thực, requireOrigin, IP client
│  ├─ control/                      Lớp kiểm soát nghiệp vụ: actor, phân quyền, lệnh ghi, đề xuất, idempotency, rate limit, transaction
│  ├─ ai/                           Phần dùng chung của AI (không phụ thuộc bộ máy)
│  │  ├─ prompts/                   Prompt có phiên bản (agent.talent@N, agent.manager@N, task.*@N)
│  │  ├─ tools/                     Danh mục công cụ Manager (gọi qua control/)
│  │  └─ context/                   Dựng gói ngữ cảnh 8 phần từ Postgres
│  ├─ ai-codex/                     AI Core v2: bộ chạy Codex (cây đầy đủ ở ai-core-v2/RUNTIME_CODEX.md §9)
│  │  ├─ engine/                    CodexEngine; app-server.ts (TCP tới cầu nối, chỗ duy nhất biết tên lệnh); fake.ts
│  │  ├─ process-pool.ts            Kết nối tới các container Codex, giám sát, bảng thread nóng
│  │  ├─ threads.ts, thread-lock.ts Mở, chuyển, dựng lại thread; đo mức đầy; mỗi thread một lượt
│  │  ├─ session-code.ts            Mã phiên trong Redis
│  │  ├─ run-turn.ts, run-task.ts   Một lượt chat; một tác vụ nền
│  │  ├─ quota.ts                   Hạn mức tuần của gói ChatGPT
│  │  ├─ secret-filter.ts           Quét bí mật trong câu trả lời
│  │  └─ mcp-gateway/               Cổng MCP cho Codex: talent.ts, manager.ts, sql-read.ts
│  ├─ mcp/                          Máy chủ MCP cho ChatGPT của Manager tại /mcp
│  ├─ modules/                      Một thư mục cho mỗi tính năng (EP01–EP10)
│  │  ├─ <tính năng>/
│  │  │  ├─ schemas.ts              Schema zod của đầu vào/đầu ra
│  │  │  ├─ service.ts              Nghiệp vụ, nhận phụ thuộc qua constructor
│  │  │  ├─ routes.ts               API (createRoute + handler mỏng)
│  │  │  ├─ jobs.ts                 Việc chạy nền của tính năng (nếu có), worker đăng ký
│  │  │  └─ *.test.ts               Kiểm thử của tính năng
│  │  ├─ system/                    /health
│  │  ├─ auth/                      Đăng nhập, TOTP, đặt lại mật khẩu
│  │  ├─ registrations/             Đơn đăng ký, duyệt/từ chối
│  │  ├─ talents/                   Tài khoản Talent, trạng thái, dừng đăng tự động
│  │  ├─ profiles/                  Hồ sơ và chỉ thị AI (có phiên bản)
│  │  ├─ goals/                     Mục tiêu follower, thử thách
│  │  ├─ coach/                     Hội thoại với AI coach, chủ đề mỗi sáng
│  │  ├─ posts/                     Bản nháp, viết lại, chấp nhận, đăng tự động
│  │  ├─ approvals/                 Xin duyệt, duyệt/trả lại theo nhóm, người phụ trách
│  │  ├─ media/                     Ảnh, video trên Supabase Storage
│  │  ├─ videos/                    Tạo video AI (fal.ai)
│  │  ├─ publishing/                Kết nối Instagram/TikTok/YouTube (hồ sơ Upload-Post), đặt lịch, đăng 3 SNS, webhook
│  │  ├─ metrics/                   Thu số liệu, tải CSV cho quản lý
│  │  ├─ notifications/             Thông báo trong app, Web Push, email
│  │  ├─ ng-words/                  Danh sách từ cấm
│  │  ├─ categories/                Nhóm Talent
│  │  ├─ settings/                  Cài đặt chung
│  │  └─ audit/                     Nhật ký thao tác, nhật ký xem
│  ├─ infra/                        Adapter dịch vụ ngoài, không biết gì về module và HTTP
│  │  ├─ database/                  PrismaClient, cấu hình TLS, pool
│  │  ├─ queue/                     Kết nối Redis, BullMQ
│  │  ├─ auth/                      Supabase Auth
│  │  ├─ storage/                   Supabase Storage (upload, signed URL)
│  │  ├─ upload-post/               Upload-Post
│  │  ├─ fal/                       fal.ai
│  │  ├─ email/                     SMTP
│  │  └─ push/                      Web Push
│  └─ generated/prisma/             Mã Prisma sinh tự động (không commit, không sửa tay)
├─ prisma/
│  ├─ schema.prisma
│  └─ migrations/
├─ tools/                           Script vận hành và kiểm thử (export-openapi, prisma-safe…)
├─ certs/                           CA công khai của Supabase
├─ ecosystem.config.cjs             Cấu hình PM2 cho api
├─ deploy/codex/                    Dockerfile của image Codex, bridge.mjs, squid.conf
├─ tools/deploy.sh                  Triển khai lên VPS qua SSH (`npm run deploy`)
├─ Dockerfile                       Tầng migration và tầng runtime (api, worker)
├─ docker-compose.yml               migrate, api, worker, redis, codex-egress, codex-* (+ db local tùy chọn)
├─ prisma.config.ts
├─ tsconfig.json
├─ package.json
└─ .env.example
```

### 3.2. FE (repo `ai-talent-os-fe` → Vercel)

```
ai-talent-os-fe/
├─ app/                             Route của App Router
│  ├─ layout.tsx                    Khung HTML, metadata cho iPhone
│  ├─ page.tsx                      `/`: chuyển hướng tới `/home`
│  ├─ manifest.ts                   Manifest PWA (`start_url: /home`)
│  ├─ (talent)/                     App của Talent (PWA trên điện thoại). Route group: ngoặc đơn không vào URL,
│  │  │                             nên màn nằm ở gốc: `/home`, `/coach`, `/posts`…
│  │  ├─ layout.tsx                 Banner cài đặt, banner cập nhật
│  │  ├─ login/, register/          Đăng nhập, đăng ký
│  │  ├─ home/                      Màn chính
│  │  ├─ coach/                     Trò chuyện với AI coach
│  │  ├─ posts/                     Chủ đề, bản nháp, lịch đăng
│  │  ├─ media/                     Gửi và xem ảnh, video
│  │  ├─ mypage/                    Hồ sơ, mục tiêu, kết nối SNS, cài đặt
│  │  └─ offline/                   Trang mất mạng
│  └─ admin/                        Màn quản trị của Manager (PC trước, đọc được trên điện thoại)
│     ├─ layout.tsx                 Menu trái (PC), menu dưới (điện thoại)
│     ├─ login/, mfa/               Đăng nhập + TOTP
│     ├─ talents/                   Danh sách, chi tiết, hồ sơ, chỉ thị AI
│     ├─ approvals/                 Đơn đăng ký, bài chờ duyệt
│     ├─ posts/                     Lịch đăng, hủy lịch
│     ├─ confirm/[proposalId]/      Xác nhận đề xuất từ AI/ChatGPT
│     └─ settings/                  Từ cấm, nhóm, cài đặt chung
├─ components/                      Component theo tính năng: components/<tính năng>/
├─ mocks/                           MSW (chỉ dev): handlers.ts, browser.ts, fixtures/ (kiểu lấy từ lib/api/schema.d.ts)
├─ lib/
│  ├─ config.ts                     Tên, màu ứng dụng; API_URL; khóa công khai VAPID
│  ├─ messages.ts                   Toàn bộ chữ giao diện
│  ├─ query.ts                      QueryClient và quy ước query key
│  ├─ api/
│  │  ├─ client.ts                  apiFetch, apiStream, apiBlob, ApiError: lớp gọi BE duy nhất
│  │  ├─ <tính năng>.ts             Hàm gọi BE của từng tính năng
│  │  ├─ openapi.json               Hợp đồng API, xuất từ BE
│  │  └─ schema.d.ts                Kiểu sinh từ openapi.json
│  ├─ auth/                         Phiên Supabase phía trình duyệt
│  └─ pwa/                          Nhận biết máy, cài đặt, đăng ký push
├─ public/
│  ├─ sw.js                         Service worker (chỉ cache tài nguyên tĩnh, không cache API)
│  └─ icons/
├─ instrumentation-client.ts        Đăng ký service worker (sw.js của app, hoặc MSW khi dev bật giả lập)
├─ vitest.config.ts
├─ next.config.ts                   Header bảo mật, CSP (mục 5.1), header cho /sw.js
├─ postcss.config.mjs               Plugin Tailwind
├─ eslint.config.mjs
├─ tsconfig.json
├─ package.json
└─ .env.example
```

## 4. BE: kiến trúc và mẫu thiết kế

### 4.1. Các lớp và chiều phụ thuộc

Kiến trúc là **modular monolith** (một ứng dụng, chia module theo tính năng):

```
server.ts / worker.ts ──► container.ts ──► infra/*  (DB, push, dịch vụ ngoài)
        │                       │
        └──► http/app.ts ──► modules/<tính năng>/routes.ts ──► service.ts ──► infra/*, core/*
```

Quy tắc phụ thuộc:
- `modules/*` được dùng `core/`, `infra/`, `config/`; **không** import module khác trực tiếp. Cần thì nhận service của module kia qua `AppDeps`.
- `infra/*` không biết gì về module và HTTP.
- `core/*` không phụ thuộc gì trong dự án.
- Chỉ `container.ts` tạo đối tượng dùng chung. Không có singleton import ngầm (ví dụ không `export const db = new PrismaClient()`).

### 4.2. Mẫu thiết kế

| Mẫu | Ở đâu | Vì sao |
|---|---|---|
| Composition root + truyền phụ thuộc qua tham số | `container.ts`, `AppDeps`, `createApp(deps)`, `systemModule(deps)` | Một nơi tạo phụ thuộc; kiểm thử thay bằng đồ giả dễ dàng (xem `http/app.test.ts`) |
| Application factory | `createApp(deps)` tách khỏi `server.ts` | Kiểm thử bằng `app.request()` không mở cổng |
| Module theo tính năng | `modules/<tên>/routes.ts` (+ `service.ts`) | Mỗi tính năng (EP01–EP10) một chỗ, dễ giao cho agent |
| Controller mỏng | `routes.ts` chỉ khai báo API, kiểm đầu vào, gọi service, trả JSON | Nghiệp vụ không dính HTTP |
| Adapter cho dịch vụ ngoài | `infra/push`, `infra/storage`, `infra/upload-post`… | Đổi nhà cung cấp hoặc làm đồ giả mà không sửa nghiệp vụ |
| Lỗi nghiệp vụ có mã | `core/errors.ts` → `onError` ở `http/app.ts` | Mọi lỗi cùng dạng `{ error: { code, requestId } }`; lỗi lạ thành 500, không lộ chi tiết |
| Cấu hình kiểm chặt khi khởi động | `config/env.ts` | Sai biến môi trường thì dừng ngay, không chạy nửa vời |
| Contract-first | `createRoute` + zod → `/openapi.json` | FE sinh client và kiểu từ tài liệu API, không dùng chung mã |
| Repository | Chỉ khi một truy vấn phức tạp lặp lại ở nhiều service | Mặc định service gọi Prisma trực tiếp |
| State machine | Bài đăng, video (`SCD/EP10…/C-01`) | Chuyển trạng thái rõ ràng, kiểm được |
| Transactional outbox | Ghi dữ liệu nghiệp vụ và sự kiện trong cùng một giao dịch; worker đọc sự kiện để gửi push, gọi dịch vụ ngoài | Không mất hoặc trùng tác động ngoài |
| Idempotency | Header `Idempotency-Key` (`src/control/idempotency.ts`, bảng `domain_operations`); gửi lại cùng khóa thì dựng lại kết quả từ dữ liệu hiện tại, cùng khóa khác nội dung thì `IDEMPOTENCY_KEY_REUSED` | Bấm hai lần không ghi hai lần |

### 4.3. Thêm một module mới (ví dụ: thông báo, 6-1)

1. Tạo `src/modules/notifications/`:
   - `schemas.ts`: các schema zod của đầu vào và đầu ra (có `.openapi('Tên')`).
   - `service.ts`: lớp `NotificationService` nhận phụ thuộc qua constructor (`db`, adapter push…), ném `AppError` khi lỗi nghiệp vụ.
   - `routes.ts`: hàm `notificationsModule(deps)` trả về `OpenAPIHono`; mỗi API là một `createRoute` + `app.openapi(route, handler)`.
2. Tạo service trong `container.ts` và thêm vào `AppDeps`.
3. Gắn trong `http/app.ts`, mục "Modules": `app.route('/', notificationsModule(deps))`.
4. Biến môi trường mới: thêm vào `config/env.ts` và `.env.example`.
5. Bảng mới: đọc `QUY_TAC_THIET_KE_DB.md` trước (§10: quy tắc migration); dùng `npm run db:dev -- --name <tên>`. Không sửa migration đã áp hoặc chạy reset trên DB dùng chung.
6. Kiểm thử: `routes` kiểm bằng `app.request()` với service giả; `service` kiểm với DB thử (`TEST_DATABASE_URL`).

Đường dẫn API: `/api/v1/me/...` cho dữ liệu của người đang đăng nhập; `/api/v1/admin/...` cho màn quản trị; `/api/v1/webhooks/<dịch vụ>` cho webhook; `/api/v1/dev/...` chỉ cho công cụ phát triển, luôn có cờ tắt ở production.

### 4.4. Xác thực

- Đăng nhập mật khẩu đi qua BE; FE dùng `setSession()` và làm mới phiên. Adapter `src/infra/auth/supabase.ts` gọi `getClaims()`; `AuthService.authenticate()` kiểm user, phiên và MFA.
- Guard kiểm danh tính Talent/Manager, trạng thái sử dụng, phiên và quyền nghiệp vụ; JWT hợp lệ chưa đủ. Manager bắt buộc TOTP; Talent không bắt MFA. Chi tiết: `agent_spec/supabase-db-auth-spec/`.

### 4.5. Worker

- `src/worker.ts` (dispatcher, BullMQ `agent-interactive` + `ai-tasks`, lịch, reconciler, bộ chạy Codex) dùng chung `container.ts` với API. Chạy là service `worker` của compose (`node dist/worker.js`, một tiến trình, user `node`), nối hai mạng `backend` (`172.31.0.10`) và `codex-net` (`172.30.0.10`). Không có quyền Docker. Thiết kế runtime ở [AI Core v2](ai-core-v2/RUNTIME_CODEX.md).
- Worker không mở cổng HTTP ra Internet. Chỉ mở cổng MCP cho Codex trên `172.30.0.10` (mạng `codex-net`) và cổng nội bộ cho `sql_read` của `/mcp` trên `172.31.0.10` (mạng `backend`, chỉ `api` gọi). Một luật nft chặn container Codex gọi vào máy chủ ([ai-core-v2/VAN_HANH.md §3](ai-core-v2/VAN_HANH.md#3-mạng-và-tường-lửa)). Worker ra Internet tới Upload-Post, fal.ai, Supabase (kể cả Supabase MCP); OpenAI do Codex gọi qua proxy. Webhook luôn vào `api` qua nginx.
- Redis chỉ trong mạng `backend` của compose, có mật khẩu; cổng `127.0.0.1:6379` của máy chủ chỉ để dev, có thể bỏ trên server.
- Retry lỗi kỹ thuật phải chống trùng; retry job không được biến thành tự đăng lại bài lỗi.

## 5. FE: kiến trúc và quy ước

| Quy ước | Nội dung |
|---|---|
| Chỉ giao diện | Không `app/api/`, không server action, không middleware, không rewrite `/api` sang BE |
| Gọi BE | Chỉ qua `lib/api/client.ts` (`apiFetch`, `apiStream`, `apiBlob`, `ApiError`), gọi thẳng `NEXT_PUBLIC_API_URL` với `Authorization: Bearer`. Không dùng cookie để xác thực BE. Mỗi tính năng một tệp `lib/api/<tính năng>.ts`; component không gọi `fetch` tới BE. Không thêm tầng repository hay interface riêng: hàm trong `lib/api/` chính là lớp dữ liệu |
| Dữ liệu ở component | Dùng `useQuery`/`useMutation` của TanStack Query bọc hàm `lib/api/`; query key theo quy ước ở `lib/query.ts`. Trạng thái đang tải, rỗng, lỗi hiển thị bằng component `StateView` dùng chung |
| Giả lập API (MSW) | Chỉ khi dev, `NEXT_PUBLIC_API_MOCKING=enabled`. MSW chặn ở tầng mạng nên khi có BE chỉ cần tắt biến, không sửa màn. Dữ liệu giả dùng kiểu từ `schema.d.ts`. MSW chạy bằng service worker riêng (`public/mockServiceWorker.js`) cùng phạm vi `/` với `sw.js`; một phạm vi chỉ có một service worker, nên khi bật MSW thì **không** đăng ký `sw.js` (PWA, push không thử được trong chế độ này) |
| Kiểu dữ liệu API | Sinh từ `openapi.json` của BE bằng `openapi-typescript` (`npm run api:types`), không chép tay. Commit cả `lib/api/openapi.json` và `schema.d.ts`, vì repo FE không chứa mã BE. Đổi API: PR ở BE xuất `openapi.json` mới, PR ở FE chép file đó vào và chạy `npm run api:types` |
| Chữ giao diện | Tiếng Nhật (`<html lang="ja">`), tất cả ở `lib/messages.ts`; component không viết chữ cứng. Câu chữ do khách duyệt |
| Kiểu dáng | Tailwind CSS 4: dùng class tiện ích và token từ `@theme`; không viết màu, cỡ chữ cứng ngoài token. Component có hành vi phức tạp dựng trên Radix UI |
| Chống XSS | Cấm `dangerouslySetInnerHTML` (lint `react/no-danger` ở mức lỗi). Nội dung do AI và người dùng tạo hiển thị dạng chữ thuần; nếu cần markdown thì không cho HTML thô. `href`/`src` lấy từ dữ liệu chỉ nhận `https:`. Không nhúng script bên thứ ba ngoài reCAPTCHA |
| Server và Client Component | Trang và khung tĩnh là Server Component; phần dùng API của trình duyệt (quyền, push, cài) là Client Component (`'use client'`) |
| Trạng thái theo trình duyệt | Dùng `useSyncExternalStore` (không `setState` đồng bộ trong `useEffect`; lint chặn) |
| Thư mục | `components/<tính năng>/`, `lib/<tính năng>/`; màn của Talent đặt dưới `app/(talent)/` (URL ở gốc, không có tiền tố), màn của Manager dưới `app/admin/` (URL `/admin/...`) |
| Import | `@/` từ thư mục gốc của repo |
| Kiểm thử | Vitest: `lib/**/*.test.ts` (logic) và `components/**/*.test.tsx` (component, môi trường `jsdom`, Testing Library). Component có trạng thái hoặc tương tác (StateView, form, dialog) phải có test; test component dùng MSW (`msw/node`) khi cần dữ liệu |
| PWA | `lib/pwa/` và `components/pwa/`; quy tắc ở `agent_spec/pwa-platform-spec/` (không lưu HTML đã đăng nhập; push nào cũng phải hiện thông báo…) |

### 5.1. CSP (Content Security Policy – chính sách nguồn nội dung)

Token đăng nhập nằm ở `localStorage` (SDK Supabase giữ phiên), nên FE đặt CSP để giới hạn nơi trang được tải script và gửi dữ liệu tới. CSP **tĩnh** trong `headers()` của `next.config.ts`: không dùng nonce (nonce cần `proxy.ts` và render động, không dùng chung được với `cacheComponents`), nên FE vẫn không có `proxy.ts`. Chuỗi dựng từ biến môi trường để mỗi môi trường đúng tên miền:

```ts
// next.config.ts (FE) — trong headers(), áp cho source: '/(.*)'
const api = new URL(process.env.NEXT_PUBLIC_API_URL!).origin
const supa = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin
const dev = process.env.NODE_ENV === 'development'
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''} https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${supa}`,
  `media-src 'self' blob: ${supa}`,
  `connect-src 'self' ${api} ${supa}`,
  "font-src 'self'",
  'frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/',
  "worker-src 'self'", "manifest-src 'self'",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ...(dev ? [] : ['upgrade-insecure-requests']),   // local: FE https gọi BE http://localhost:8080, chỉ thị này sẽ đổi sang https và hỏng
].join('; ')
// headers: Content-Security-Policy = csp; X-Content-Type-Options = nosniff; Referrer-Policy = strict-origin-when-cross-origin
```

- Bật chặn ngay (`Content-Security-Policy`). Khi dựng khung FE, thử một lượt trên staging với DevTools mở: đăng ký (reCAPTCHA), đăng nhập tài năng, đăng nhập Manager + TOTP, cài PWA, tải lên và xem ảnh/video, đăng xuất. Không có vi phạm là xong.
- `'unsafe-inline'` ở `script-src` là bắt buộc khi không có nonce (Next.js chèn script inline). CSP này chặn script tải từ tên miền lạ và gửi dữ liệu ra tên miền lạ, **không** chặn script chèn thẳng vào trang; phần đó dựa vào quy tắc "Chống XSS" ở bảng trên.
- Vercel Preview: tắt Vercel Toolbar, hoặc thêm `https://vercel.live` vào `script-src` và `frame-src` chỉ khi `VERCEL_ENV=preview`.
- Thêm dịch vụ ngoài mới ở FE (theo dõi lỗi, CDN ảnh…) thì sửa CSP trong cùng PR.

Thêm một màn: tạo `app/(talent)/<route>/page.tsx` (Talent) hoặc `app/admin/<route>/page.tsx` (Manager), component trong `components/<tính năng>/`, chữ trong `lib/messages.ts`, lời gọi BE trong `lib/api/<tính năng>.ts`.

## 6. Biến môi trường

### 6.1. FE: đặt trong Vercel (Project Settings → Environment Variables)

Mọi biến FE là `NEXT_PUBLIC_*`, được **gắn vào mã lúc build**: đổi giá trị trên Vercel thì phải Redeploy. Chỉ chứa giá trị công khai. Local đặt trong `.env.local` của repo FE.

| Biến | Bắt buộc | Ý nghĩa | Giá trị trên Vercel |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | **Có** | URL trình duyệt dùng gọi BE | `https://api.<tên miền>` (nginx trên VPS), không có `/` cuối. Mặc định trong code là `http://localhost:8080`, nên quên đặt thì production gọi sai |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Có** | Supabase Auth giữ/làm mới phiên | Khóa publishable, không phải secret key |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Cho push | Khóa công khai VAPID | Phải trùng `VAPID_PUBLIC_KEY` của BE |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | Cho màn đăng ký | Khóa công khai reCAPTCHA v3 | Khóa tạo bằng tài khoản Google của khách |
| `NEXT_PUBLIC_API_MOCKING` | Không | `enabled` thì bật MSW (chỉ khi `next dev`) | **Không đặt** trên Vercel (Production và Preview) |

Tách giá trị theo môi trường Vercel: Production trỏ BE production; Preview trỏ BE staging.

### 6.2. BE: đặt trong `.env` của repo BE trên VPS

Biến cần cho tính năng auth (đăng nhập, đăng ký, TOTP, đặt lại mật khẩu, thư). Biến của tính năng khác thêm vào bảng này khi làm tính năng đó. `config/env.ts` kiểm, sai thì dừng khi khởi động. Chi tiết luồng auth ở `agent_spec/supabase-db-auth-spec/`.

| Biến | Bắt buộc | Ý nghĩa |
|---|---|---|
| `NODE_ENV` | Không (mặc định `development`; compose đặt theo `APP_ENV`, mặc định `production`) | `production` thì ẩn `/openapi.json` và tắt các route `/api/v1/dev/...` |
| `PORT` | Không (8080) | Cổng API; chỉ nginx gọi tới (`127.0.0.1:8080`), không mở ra Internet |
| `API_INSTANCES` | Không (1) | Số tiến trình API trong PM2 cluster |
| `CORS_ORIGINS` | **Có** | Địa chỉ FE được gọi API, cách nhau bằng dấu phẩy, so khớp chính xác: `https://app.<tên miền>` và địa chỉ staging. Dùng cho cả CORS và `requireOrigin` |
| `TRUST_PROXY` | **Có** khi chạy sau nginx | Bật thì BE lấy IP client từ `X-Forwarded-For` do nginx ghi, để giới hạn đăng ký/đăng nhập theo IP thật (mục 7.3) |
| `DATABASE_URL` | **Có** | LOGIN `talent_api` qua Supabase transaction pooler (6543); API từ chối chạy bằng role owner. Lưu bộ đếm sai mật khẩu, khóa tài khoản, giới hạn tần suất |
| `DIRECT_URL` | Cho migration | Owner `postgres`, session pooler (5432) hoặc direct; chỉ service `migrate` dùng |
| `DATABASE_POOL_MAX`, `DATABASE_CA_CERT` | Không | Số kết nối mỗi tiến trình (mặc định 5, tối đa 20); đường dẫn CA thay cho `certs/supabase-ca.crt` |
| `SUPABASE_URL` | **Có** | URL project Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | **Có** | Khóa publishable: đăng nhập mật khẩu, kiểm JWT (`getClaims()`) |
| `SUPABASE_SECRET_KEY` | **Có** | Khóa bí mật: tạo tài khoản khi duyệt đơn, đặt mật khẩu tạm, quản lý user. Chỉ ở BE |
| `LOGIN_HMAC_KEY` | **Có** | 32 byte ngẫu nhiên, băm email cho bộ đếm sai mật khẩu. Đổi khóa = mất bộ đếm hiện tại |
| `TALENT_SESSION_MAX_DAYS` | Không (30) | Hạn tuyệt đối phiên tài năng |
| `MANAGER_IDLE_MINUTES` | Không (30) | Quản lý không thao tác quá số phút này thì phải đăng nhập lại |
| `MANAGER_SESSION_MAX_HOURS` | Không (720) | Hạn tuyệt đối phiên quản lý |
| `MFA_POLICY_VERSION` | Không (`totp-v1`) | Đổi khi đổi chính sách MFA; phiên cũ phải xác minh TOTP lại |

| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | **Có** | SMTP của nhà cung cấp khách đã có. Mọi thư do BE gửi |
| `MAIL_FROM` | **Có** | Người gửi, ví dụ `AI育成OS <no-reply@<tên miền của khách>>`; tên miền phải có SPF, DKIM |
| `APP_PUBLIC_URL` | **Có** | Gốc URL FE, dùng dựng link trong thư (link đặt lại mật khẩu) |
| `RECAPTCHA_SECRET_KEY` | **Có** | Khóa bí mật reCAPTCHA v3, kiểm ở BE khi nộp đơn |
| `RECAPTCHA_MIN_SCORE` | Không (0.5) | Điểm tối thiểu để nhận đơn |
| `REDIS_URL` | **Có** | Redis của compose: `redis://:${REDIS_PASSWORD}@redis:6379` trong compose, `redis://127.0.0.1:6379` khi dev chạy `npm run dev`; worker gửi thư kết quả đơn và mật khẩu tạm qua hàng đợi |
| `ENABLE_CODEX_CORE`, `CODEX_*`, `TALENT_MCP_PORT`, `MANAGER_MCP_PORT`, `WORKER_INTERNAL_*`, `SESSION_CODE_LENGTH`… | Khi bật AI | Biến của AI Core v2, danh sách và ý nghĩa ở [ai-core-v2/RUNTIME_CODEX.md §9.1](ai-core-v2/RUNTIME_CODEX.md#91-biến-môi-trường). Không có `OPENAI_API_KEY`. Secret tách ba file ([ai-core-v2/VAN_HANH.md §10](ai-core-v2/VAN_HANH.md#10-giờ-secret-sao-lưu)): `.env` (api + worker), `.env.worker` (chỉ worker: `SUPABASE_MCP_TOKEN`, `SUPABASE_PROJECT_REF`, `CODEX_BRIDGE_TOKEN`, `CODEX_LOCAL_MCP_TOKEN`), `.env.codex` (chỉ container Codex: hai token nội bộ). `SUPABASE_MCP_TOKEN` là PAT của một tài khoản Supabase riêng cho máy chủ |

Supabase Auth **không** gửi thư: không cấu hình SMTP hay template trong Supabase Dashboard. Link đặt lại mật khẩu do BE tạo bằng `auth.admin.generateLink` rồi gửi qua SMTP của BE (chi tiết ở `supabase-db-auth-spec/`).

Không bao giờ đặt khóa bí mật trong biến `NEXT_PUBLIC_*` hoặc trong Environment Variables của Vercel: FE không cần khóa bí mật nào.

## 7. Chạy và triển khai

### 7.1. Chạy local

| Cách | Lệnh |
|---|---|
| BE | Trong repo BE: `docker compose up -d redis` (thêm `--profile local-db up -d db` nếu dùng Postgres local), rồi `npm run dev` (http://localhost:8080) và `npm run worker`. Phần AI kiểm bằng app-server giả, không cần Codex thật; Codex thật chỉ chạy trên server thử (ai-core-v2/KE_HOACH_POC_VA_TRIEN_KHAI.md) |
| FE | Trong repo FE: `npm run dev:https` (https://localhost:3000), `NEXT_PUBLIC_API_URL=http://localhost:8080` |
| Thử trên điện thoại | Đường hầm HTTPS (ngrok, cloudflared) tới FE và BE; thêm URL FE vào `CORS_ORIGINS` của BE |

### 7.2. FE lên Vercel

| Mục cấu hình | Giá trị |
|---|---|
| Root Directory | Gốc repo (mặc định) |
| Framework | Next.js (tự nhận); Build Command `npm run build`; Install Command `npm ci` |
| Node.js | 22.x (khớp Node 22.20 ở máy lập trình và VPS) |
| Environment Variables | Mục 6.1, tách Production và Preview |
| Tên miền | Gắn tên miền riêng cho Production; thêm đúng địa chỉ đó vào `CORS_ORIGINS` của BE |
| Preview | Dùng một tên miền staging cố định, có trong `CORS_ORIGINS` của BE staging; không mở mẫu địa chỉ ký tự đại diện ở production |

Vercel áp header từ `next.config.ts` (CSP, header bảo mật, `sw.js` không cache).

### 7.3. BE lên VPS

| Bước | Lệnh / việc |
|---|---|
| Chuẩn bị | Docker + Compose và nginx cài trên máy VPS; thư mục `/var/lib/talentos/codex/{talent,manager,task,news}` (UID 1000, `0700`); `.env` theo mục 6.2 (có `APP_ENV=production`), `.env.worker`, `.env.codex`; một luật nft cho cầu nối `br-codexnet`; đăng nhập Codex bằng mã thiết bị ([ai-core-v2/VAN_HANH.md §3–§4, §8](ai-core-v2/VAN_HANH.md#8-triển-khai)) |
| Chạy | Từ máy lập trình: `npm run deploy` (`tools/deploy.sh`: gửi mã qua SSH, `docker compose up -d --build --wait`, giữ bản trước ở `.old`). `db` chỉ khi dùng Postgres local |
| nginx | Cài trên máy VPS (không chạy trong compose), làm reverse proxy HTTPS trước `127.0.0.1:8080`; chứng chỉ Let's Encrypt lấy và tự gia hạn bằng certbot. Cấu hình bên dưới |
| Migration | Service `migrate` của compose chạy tự động trước `api`; xem trạng thái: `docker compose run --rm migrate npm run db:status` |

Cấu hình nginx bắt buộc:
- Chứng chỉ HTTPS cho tên miền BE (certbot, tự gia hạn); chuyển HTTP sang HTTPS. Chỉ nginx mở cổng 80/443 ra Internet.
- `proxy_pass http://127.0.0.1:8080`; giữ nguyên header `Origin` và `Authorization`.
- Ghi `X-Forwarded-For` bằng `$remote_addr` (ghi đè, không nối giá trị client gửi lên) và bật `TRUST_PROXY` ở BE, để giới hạn đăng ký/đăng nhập tính theo IP thật của từng người.
- Đường dẫn `…/runs/{id}/stream` (SSE): `proxy_buffering off`, `proxy_read_timeout` đủ dài, nếu không chữ trả lời bị dồn hoặc kết nối bị ngắt.
- `client_max_body_size` khớp với giới hạn thân request của BE.

Triển khai BE: `npm run deploy`. Sau mỗi lần triển khai có phần AI: kiểm mạng (`npm run codex:netcheck`, không có cổng nào ở `0.0.0.0`).

## 8. Kiểm thử

| App | Lệnh | Phạm vi |
|---|---|---|
| BE | `npm test` (`node --test 'src/**/*.test.ts'`), `npm run typecheck`; tất cả kiểm thử tự động trên Postgres tạm: `npm run test:local` | App, CORS, OpenAPI, biến môi trường, DB, push; Control Plane, runtime agent, morning task, MCP (tích hợp); chiều import (`architecture.test.ts`) |
| FE | `npm test` (`vitest run`), `npm run lint`, `npm run build` | Logic trong `lib/` (nhận biết máy và trình duyệt, lớp gọi BE, định dạng); component có trạng thái hoặc tương tác |
| Máy thật | Ca máy thật trong `pwa-platform-spec/CA_KIEM_THU_VI.md` | Cài, push, cập nhật, mất mạng trên iPhone và Android |

Dự án **không có CI**. Trước khi mở PR, người hoặc agent code chạy đủ ở máy: repo BE `npm run typecheck && npm test && npm run test:local`; repo FE `npm run lint && npm test && npm run build`. Ghi kết quả vào mô tả PR.
