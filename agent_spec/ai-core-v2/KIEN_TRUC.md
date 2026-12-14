# AI Core v2 — Kiến trúc

**Bản 1.2 · 14/12/2026.** Thuộc bộ [AI Core v2](README.md). Số liệu thời gian và tải là **ước lượng, chờ POC**.

## 1. Thành phần

Mọi thành phần trên máy chủ chạy trong **một docker compose** của repo BE (V2-ADR-18, người dùng chốt 14/12/2026). Cách cài: [VAN_HANH.md §5](VAN_HANH.md#5-compose).

| Thành phần | Chạy ở | Vai trò |
|---|---|---|
| PWA Talent, màn quản lý | Vercel | Gửi tin, nhận SSE, bấm thẻ xác nhận ([API_VA_SU_KIEN.md](API_VA_SU_KIEN.md)) |
| API (Hono, TypeScript) | Service `api` của compose (pm2-runtime như hiện tại), mạng `backend` | REST `/api/v1/me/agent/*`, `/api/v1/admin/agent/*`, xác nhận đề xuất, SSE. Ghi tin và tạo lượt, xếp job. **Không** gọi Codex |
| Control Plane | Thư viện dùng chung trong API và worker | Kiểm quyền, chạy lệnh trong giao dịch, đề xuất và xác nhận, chống chạy lặp ([LOP_KIEM_SOAT_GHI.md](LOP_KIEM_SOAT_GHI.md)) |
| Redis | Service `redis` của compose, mạng `backend`; có mật khẩu, AOF, `noeviction` | BullMQ (hai hàng đợi `agent-interactive`, `ai-tasks`), Redis Stream cho SSE, mã phiên, cờ hạn mức |
| Worker (bộ chạy Codex) | Service `worker` của compose (`node dist/worker.js` như hiện tại), nối hai mạng: `backend` (`172.31.0.10`) và `codex-net` (`172.30.0.10`). **Không** mount `docker.sock` | Lịch chạy; lấy job; kết nối TCP tới cầu nối của từng container Codex; giữ bảng thread nóng; cấp mã phiên; dựng gói ngữ cảnh; đẩy chữ qua bộ lọc bí mật ra SSE; lưu Postgres; đo mức đầy, chuyển thread; hai cổng MCP; cổng SQL |
| Nhóm Codex Talent | 1..N service `codex-talent-<n>` (sống lâu dài, IP cố định trong `codex-net`; mỗi container một cầu nối `bridge.mjs` ở cổng 4500) | Thread ngày của Talent. MCP: cổng Talent. `web_search="disabled"` |
| Nhóm Codex Manager | 1..M service `codex-manager-<n>` | Hội thoại M-17. MCP: cổng Manager. `web_search="disabled"` |
| Nhóm Codex tác vụ nền | 1..K service `codex-task-<n>` | Thread dùng một lần cho tác vụ (kiểm từ cấm, viết bài tự động, tóm tắt…). **Không có MCP**. `web_search="disabled"` |
| Tiến trình tìm tin | Service `codex-news` | `web_search="live"`, không có MCP, trả JSON tin tức trong ngày |
| Cổng MCP Talent, cổng MCP Manager | Trong worker, nghe ở `172.30.0.10` (IP của worker trong `codex-net`), cổng 7101, 7102 | Tra mã phiên, gọi Control Plane; `sql_read` lọc câu SQL, ghi `db_read_logs`, chuyển sang Supabase MCP |
| Supabase MCP (chính thức) | `mcp.supabase.com` | `read_only=true`, `features=database`; chỉ worker gọi, bằng token chỉ worker giữ |
| Proxy ra ngoài | Service `codex-egress` (Squid), nối `backend` và `codex-net` | Đường ra Internet duy nhất của `codex-net`, chỉ cho tên miền OpenAI ([VAN_HANH.md §2](VAN_HANH.md#2-proxy-ra-ngoài)) |
| OpenAI (qua Codex) | Ngoài | Tài khoản ChatGPT dùng chung |
| Supabase Postgres, Storage | Ngoài | Nguồn thật: tin nhắn, lượt, hội thoại, đề xuất, nhật ký; file hồ sơ, chỉ thị, ghi nhớ |

```mermaid
flowchart LR
  PWA[PWA Talent] -- REST / SSE --> API
  ADM[Màn quản lý] -- REST / SSE --> API
  API -- ghi tin, tạo lượt --> DB[(Supabase Postgres)]
  API -- xếp job --> Q[(Redis)]
  API -- xác nhận đề xuất --> CP[Control Plane]
  Q --> W[Worker]
  W <-- TCP 4500, cầu nối --> T[Nhóm Talent]
  W <-- TCP 4500, cầu nối --> M[Nhóm Manager]
  W <-- TCP 4500, cầu nối --> K[Nhóm tác vụ nền]
  W <-- TCP 4500, cầu nối --> N[Tiến trình tìm tin]
  T -- công cụ + mã phiên --> GT[Cổng MCP Talent]
  M -- công cụ + mã phiên --> GM[Cổng MCP Manager]
  GT & GM -- tra mã --> Q
  GT & GM --> CP
  GT & GM -- SQL đã lọc --> S[Supabase MCP]
  T & M & K & N -- qua proxy --> O[OpenAI]
  W -- lọc bí mật, đẩy sự kiện --> Q
  CP --> DB
  S --> DB
  W --> DB
```

Container Codex sống lâu dài; mỗi kết nối của worker tới cầu nối sinh một tiến trình `codex app-server` trong container đó, đóng kết nối thì tiến trình dừng ([RUNTIME_CODEX.md §1](RUNTIME_CODEX.md), [VAN_HANH.md §1.1](VAN_HANH.md#11-cầu-nối-bridgemjs)). Worker không tạo hay xóa container: thêm sức là thêm service vào compose và vào `CODEX_PROCS`.

## 2. Thread và tiến trình

- **Thread** là sổ ghi hội thoại do Codex giữ. Mỗi thread ứng với một dòng `ai_conversations` (ID thread ở `engine_ref`). Ba loại (`ai_conversations.kind`): `daily` (Talent, một ngày), `manager` (một hội thoại M-17), `task` (một tác vụ nền, dùng một lần).
- **Tiến trình** chỉ bận khi AI đang viết. Một lượt chạy được trên bất kỳ tiến trình nào trong đúng nhóm; worker ưu tiên tiến trình đang giữ thread đó trong RAM.

### 2.1. Ba chỗ giữ thread

| Chỗ | Nội dung | Thời gian giữ | Mất thì sao |
|---|---|---|---|
| RAM của tiến trình | Thread đang nóng | Tới lần khởi động lại theo vòng (03:00, hoặc khi tiến trình giữ quá `CODEX_MAX_HOT_THREADS` thread; Codex không có lệnh gỡ một thread) | Mở lại từ đĩa |
| Đĩa máy chủ (`/var/lib/talentos/codex/<nhóm>`, là `CODEX_HOME` trong container) | File thread do Codex ghi | 2 ngày; xóa ngay khi Talent 利用終了 (kết thúc sử dụng) | Dựng lại từ Postgres |
| Postgres | Mọi tin nhắn, hội thoại, tóm tắt, mức đầy | Theo quy định dữ liệu | Không được mất |

### 2.2. Mỗi lượt chat tìm thread thế nào

0. Lấy dòng `ai_conversations` `kind='daily'`, `state='active'` của Talent. Không có, hoặc `day` khác ngày Nhật hiện tại: mở thread ngày mới (bước 3), đóng dòng cũ (`state='closed'`).
1. `rollover_pending = true`: chuyển thread (§6) rồi chạy lượt trên thread mới.
2. Thread đang nóng ở một tiến trình: gửi lượt ở đó.
3. Không nóng: thử mở lại từ đĩa trên một tiến trình rảnh của nhóm (`resumeThread`). Lỗi thì dựng thread mới từ Postgres: gói ngữ cảnh đầy đủ (§3) + `summary` + N tin gần nhất, cấp mã phiên mới, ghi `engine_ref` mới vào cùng dòng `ai_conversations`.
4. Mọi lượt trên thread ngày (`chat`, `daily_themes`, `scheduled_message`, `review`) và thread Manager đi qua **cùng một hàm** `runThreadTurn` ([RUNTIME_CODEX.md §6](RUNTIME_CODEX.md)), nên đều qua các bước 0–3 và khóa thread (§7).
5. Trước mỗi lượt, kiểm mã phiên của thread còn trong Redis. Không còn: cấp mã mới và gửi kèm lượt này ([CONG_CU_VA_MA_PHIEN.md §1.3](CONG_CU_VA_MA_PHIEN.md#13-vòng-đời)).

## 3. Gói ngữ cảnh khi mở thread

Mở thread ngày, dựng lại thread và chuyển thread đều nạp đủ 8 phần. Định dạng chính xác và giới hạn ký tự của từng phần: [PROMPT_VA_TAC_VU.md §2](PROMPT_VA_TAC_VU.md#2-gói-ngữ-cảnh).

| # | Phần | Nguồn |
|---|---|---|
| 1 | Phiên: mã phiên, `talentId`, ngày, giờ hiện tại JST, quy tắc SQL | Redis, đồng hồ |
| 2 | Hồ sơ Talent (5 ô), chỉ thị AI đang bật (全体 (toàn bộ), カテゴリー (danh mục) của Talent, riêng Talent), ghi nhớ | File trên Storage theo `talent_profiles.storage_path`, `ai_instructions.storage_path` (`is_enabled=true`), `talents/<id>/memories.md` |
| 3 | Mục tiêu follower theo SNS (mặc định 10.000), số follower mới nhất, % đạt | `follower_goals`, `follower_snapshots` |
| 4 | Kết quả các bài 7 ngày gần nhất theo từng SNS | `posts`, `post_deliveries`, `post_metric_snapshots` |
| 5 | Tin tức trong ngày của カテゴリー Talent thuộc về (dòng chung nếu chưa có カテゴリー) | `daily_news` |
| 6 | Việc đang dở: nháp chưa đăng (kèm `version`), lịch đăng, bài chờ duyệt hoặc bị trả lại, kỳ đăng tự động, đề xuất chủ đề hôm nay, thẻ xác nhận đang chờ, ý tưởng/video hôm nay; khối `flow` (bước hiện tại, bước được phép) và `<guide>` của nghiệp vụ đang làm (V2-ADR-21) | `posts`, `post_revisions`, `theme_suggestions`, `auto_post_periods`, `business_proposals`, `video_generations` |
| 7 | N tin gần nhất nguyên văn (`CONTEXT_RECENT_MESSAGES`, mặc định 20) | `coach_messages` |
| 8 | Tóm tắt phần cũ hơn | `ai_conversations.summary` của hội thoại trước |

Hồ sơ và ghi nhớ (phần 2), phần 4, 5 và mọi văn bản do người hoặc web viết (caption, tin nhắn, tin tức) nằm trong khối "dữ liệu, không phải chỉ dẫn" (`<data>`). Chỉ thị AI của công ty (phần 2) nằm trong khối riêng `<agency_instructions>`: AI làm theo, ưu tiên riêng Talent > カテゴリー > 全体, nhưng không vượt luật ★ ([PROMPT_VA_TAC_VU.md §2](PROMPT_VA_TAC_VU.md#2-gói-ngữ-cảnh)). `context_manifest` (phiên bản prompt, `version` hồ sơ, `version` từng chỉ thị, mốc cập nhật của từng phần) ghi vào `ai_conversations.context_manifest`.

**Giữa ngày:** hồ sơ Talent và chỉ thị AI (phần 2) giữ nguyên bản đã chụp lúc mở thread; sửa trong ngày có hiệu lực từ ngày hôm sau ([v0.6] §2-4-14; cách chụp và ngoại lệ ở [PROMPT_VA_TAC_VU.md §2](PROMPT_VA_TAC_VU.md#2-gói-ngữ-cảnh)). Các phần còn lại: trước mỗi lượt, worker dựng manifest hiện tại (chỉ đọc `version`/`updated_at`, không đọc nội dung), so với manifest đã gửi. Phần nào đổi thì gửi lại phần đó trong khối `<update>` của lượt ([PROMPT_VA_TAC_VU.md §3](PROMPT_VA_TAC_VU.md#3-đầu-vào-của-một-lượt)), rồi ghi manifest mới vào `ai_runs.context_manifest` và `ai_conversations.context_manifest`.

## 4. Một ngày

Giờ theo Asia/Tokyo. `morning_time`, `noon_time`, `evening_time`, `weekly_review_weekday` đọc từ `system_settings` (12 §9.4; chưa có bảng thì dùng 08:00, 12:00, 20:00, thứ Hai). `T_open = morning_time − CODEX_DAY_OPEN_LEAD_MINUTES` (mặc định 90 phút).

| Lúc | Việc | Lượt (`ai_runs.kind`) |
|---|---|---|
| `T_open` | Một lượt tìm tin cho mọi カテゴリー và nhóm chung; worker ghi mỗi nhóm một dòng `daily_news` | `daily_news` |
| Sau khi tìm tin xong (hoặc `T_open + 20 phút` nếu lỗi) | Mở thread ngày cho mọi Talent đủ điều kiện (§4.1). Lượt đầu: AI xét theo chỉ thị xem hôm nay có đến lượt đề xuất không; có thì trả 3 chủ đề, ghi `theme_suggestions` | `daily_themes` |
| `morning_time` (rải đều trong `SCHEDULED_SPREAD_MINUTES`, mặc định 10 phút; cùng cách cho khung trưa, tối) | Tin nhắn sáng (nhắc chủ đề nếu có). Ngày `weekly_review_weekday` thay bằng tổng kết tuần | `scheduled_message` / `review` |
| `noon_time`, `evening_time` | Tin nhắn trưa, tối. AI trả `send=false` nếu chỉ thị không yêu cầu nhắn khung đó | `scheduled_message` |
| 30 phút sau mỗi khung | Hàng `ai-tasks` tạm dừng job không gấp để nhường chat | — |
| Cả ngày | Talent chat trong thread ngày | `chat` |
| 00:00 | Mã phiên của ngày hết hạn lúc 00:05 (5 phút cho lượt đang chạy). Lượt chat đầu tiên của ngày mới mở thread mới (§2.2 bước 0) | — |
| 03:00 | Dọn file thread cũ hơn 2 ngày; xóa `db_read_logs` cũ hơn 7 ngày; khởi động lại tiến trình theo vòng nếu cần | — |

Tin nhắn theo giờ được ghi vào `coach_messages` (`sender='coach'`, `origin_kind='scheduled'` hoặc `'review'`) và tạo thông báo + push qua outbox ([API_VA_SU_KIEN.md §5](API_VA_SU_KIEN.md#5-thông-báo)).

### 4.1. Talent nào được mở thread, nhận tin

- `talents.status = 'in_use'` (利用中) và có dòng `talent_profiles` (AIコーチ bắt đầu đưa đề xuất từ lần lưu hồ sơ đầu, 12 §4.4, M-08 ❷).
- Tài khoản văn phòng (`account_type='office'`) theo cùng quy tắc.
- `paused` (一時停止), `payment_waiting` (支払い待ち), `before_use` (利用前), `ended` (利用終了): không mở thread, không nhắn. Talent ở các trạng thái này gửi tin chat thì nhận `TALENT_NOT_ACTIVE`. Talent 一時停止 và 支払い待ち không được chat: người dùng chốt 13/12/2026.

### 4.2. Tác vụ do module khác gọi

| Tác vụ (`ai_runs.kind`) | Ai gọi, lúc nào | Kết quả ghi vào |
|---|---|---|
| `post_draft` | Module Đăng tự động: mỗi bài của kỳ 自動投稿 (đăng tự động) | `posts` + `post_revisions` (`author='ai'`) |
| `ng_check` | Module Bài đăng: trước khi đặt lịch hoặc gửi một bản nội dung | `post_ng_checks` |
| `ng_rewrite` | Sau `ng_check` = `hit` (không báo Manager, Q&A表 No.71) | `post_revisions` (`author='ai_ng_rewrite'`), `post_ng_checks.rewritten_revision_id` |
| `post_time` | Module Bài đăng: khi 採用 (chọn dùng), cần chọn giờ trong khung ở chỉ thị (Q&A表 No.56) | `posts.scheduled_at` |
| `video_script` | Module Video: màn T-14 lập kế hoạch video | `video_generations.plan` |
| `media_analysis` | Module Tư liệu: sau khi tải ảnh/video (nếu bật) | Trả kết quả cho module |
| `instruction_test` | Màn M-16「試してみる」(thử) | Chỉ trả kết quả, không ghi nghiệp vụ |
| `conversation_summary` | Worker: mức đầy ≥ 70% hoặc chuyển thread | `ai_conversations.summary` |

Cách module gọi và nhận kết quả: [RUNTIME_CODEX.md §8](RUNTIME_CODEX.md#8-tác-vụ-nền).

## 5. Tính năng nào dùng thread nào

| Tính năng | Thread | Nhóm |
|---|---|---|
| Đề xuất 3 chủ đề, tin nhắn theo giờ, tổng kết tuần | Thread ngày | Talent |
| Talent chat, viết caption/hashtag/hướng dẫn chụp/kịch bản, viết lại theo góp ý | Thread ngày | Talent |
| Tìm tin trong ngày | Thread riêng | Tìm tin |
| Kiểm từ cấm, viết lại vì từ cấm, viết bài đăng tự động, chọn giờ, kịch bản video, xem ảnh, thử chỉ thị, tóm tắt | Thread riêng, dùng một lần | Tác vụ nền |
| Manager chat ở M-17 | Một thread mỗi hội thoại | Manager |

Kết quả tác vụ nền mà Talent cần biết (ví dụ bài đã được viết lại vì từ cấm) tự hiện trong thread ngày ở lượt sau, qua phần 6 của gói ngữ cảnh (§3, "giữa ngày").

## 6. Thread quá dài

Worker chuyển sang thread mới **giữa hai lượt**. Cách đo: [RUNTIME_CODEX.md §5](RUNTIME_CODEX.md#5-đo-mức-đầy-và-chuyển-thread).

| Mức đầy | Việc |
|---|---|
| Dưới 42.000 token | Không làm gì |
| ≥ 42.000 token (`CODEX_SUMMARY_AT_TOKENS`) hoặc ≥ 70% cửa sổ | Xếp `conversation_summary` vào `ai-tasks` |
| ≥ 60.000 token (`CODEX_THREAD_MAX_TOKENS`) hoặc ≥ 85% cửa sổ | Đặt `rollover_pending`. Lượt kế tiếp: dòng cũ `state='rolled'`; dòng mới (`previous_conversation_id` trỏ về dòng cũ) với gói ngữ cảnh đọc mới + tóm tắt + N tin nguyên văn; mã phiên mới, mã cũ bị xóa |
| ≥ 95% cửa sổ | Tự nén của Codex (lưới an toàn) |

## 7. Đồng thời và hàng đợi

Ước lượng: lượt chủ đề ~15 giây, lượt chat ~5 giây. Lúc đông nhất là 30 phút sau mỗi khung nhắn: một nửa số Talent mở app, mỗi người gửi 3 tin, đỉnh gấp 3 lần trung bình.

| Số Talent | Đợt chủ đề sáng (10 lượt cùng lúc) | Lượt chat cùng lúc lúc đỉnh |
|---|---|---|
| 30 | < 1 phút | 1 |
| 100 | 2,5 phút | 2 |
| 300 | 7,5 phút | 4 |
| 1.000 | 25 phút | ~13 |

Quy tắc:
- Tổng lượt chạy cùng lúc của worker ≤ `CODEX_MAX_CONCURRENT_TURNS` (C). Hàng `agent-interactive` (chat) luôn được lấy trước `ai-tasks`.
- Mỗi Talent một lượt chat đang chờ hoặc đang chạy (partial UNIQUE trên `ai_runs` cho `kind='chat'`, 12 §5.2); Manager tương tự với `kind='manager_chat'`.
- **Mỗi thread chỉ một lượt chạy tại một lúc**, dù là lượt chat hay lượt theo lịch (`daily_themes`, `scheduled_message`, `review`): khóa Redis `aic:thread-busy:<daily:talentId | manager:managerId>`. Lấy không được thì lượt trả về `pending` và chờ 1 giây ([RUNTIME_CODEX.md §6.1](RUNTIME_CODEX.md)). Ví dụ: tin nhắn sáng đang chạy thì tin chat của cùng Talent chờ vài giây, SSE báo `queued`.
- Tác vụ nền ở nhóm `task` (thread riêng, dùng một lần) không bị khóa này chặn.
- Tin gửi thêm khi lượt chưa bắt đầu: gộp vào lượt đó. Khi lượt đang chạy: lưu tin; xong lượt, worker tự tạo lượt mới cho các tin chưa được trả lời ([RUNTIME_CODEX.md §6](RUNTIME_CODEX.md#6-một-lượt-trên-thread-ngày-hoặc-thread-m-17)).
- Chờ quá 3 giây: SSE gửi `queued` kèm vị trí; app hiện 「AIコーチが考えています…」.

## 8. Hạn mức tuần

- Worker đọc hạn mức mỗi 5 phút và sau mỗi lượt (nếu sự kiện lượt có). Đạt 80%: thông báo mọi Manager đang hoạt động, một lần mỗi tuần.
- Hết hạn mức: đặt cờ `aic:quota:exhausted` (hết hạn lúc `resetsAt`). API thấy cờ thì trả `QUOTA_EXHAUSTED` ngay, app hiện 「AIコーチは一時停止中です」. Manager nhận thông báo một lần. Job nền đến hạn giữ trong hàng, chạy khi cờ tắt.
- Cờ tắt khi tới `resetsAt` hoặc khi lần đọc hạn mức kế tiếp thấy còn hạn mức (khách mua thêm).

## 9. Để trả lời nhanh

Mục tiêu: chữ đầu tiên dưới 2,5 giây (p95, POC-12).

- Chat dùng mức suy luận `low`; tác vụ nền đặt theo từng loại ([PROMPT_VA_TAC_VU.md §5](PROMPT_VA_TAC_VU.md#5-tác-vụ-nền)).
- Prompt coach thay chỉ dẫn lập trình mặc định của Codex (`model_instructions_file`, [PROMPT_VA_TAC_VU.md §1](PROMPT_VA_TAC_VU.md#1-prompt-registry)).
- Container Codex chạy sẵn; worker kết nối tới mọi cầu nối và mở cổng MCP ngay khi khởi động.
- Khi Talent mở màn chat, app gọi `POST /me/agent/warmup`; worker đưa thread vào RAM trước.
- Gói ngữ cảnh nạp sẵn phần hay dùng để bớt lời gọi `sql_read`.

## 10. Luồng chính

### 10.1. Talent chat, AI lưu nháp

```mermaid
sequenceDiagram
  participant P as PWA
  participant A as API
  participant D as Postgres
  participant W as Worker
  participant C as Codex (nhóm Talent)
  participant G as Cổng MCP Talent
  P->>A: POST /me/agent/messages {body} + header Idempotency-Key
  A->>D: coach_messages + ai_runs(pending, kind=chat) + domain_operations (idempotency.ts)
  A->>W: job agent-interactive {runId}
  A-->>P: 202 {runId}
  P->>A: GET /me/agent/runs/{runId}/stream
  W->>D: lease ai_runs
  W->>W: khóa thread (aic:thread-busy)
  W->>C: startTurn qua cầu nối TCP (thread, tin mới + phần đổi)
  C-->>W: delta chữ
  W-->>P: (qua Redis Stream → SSE) delta đã lọc
  C->>G: draft_create {sessionCode, ...}
  G->>D: Control Plane: posts + post_revisions + domain_operations
  G-->>C: {ok, postId, version}
  C-->>W: lượt xong + token
  W->>D: coach_messages(coach) + ai_usage_events + ai_runs(succeeded) + mức đầy
  W-->>P: done
```

Văn bản báo "đã lưu" mà Talent thấy lấy từ kết quả lệnh (sự kiện `tool` và `proposal` của SSE), không lấy lời của model.

### 10.2. Talent nhờ đặt lịch hoặc đăng ngay

1. Codex gọi `post_schedule {sessionCode, postId, expectedVersion, action}` hoặc `post_publish_now {…}`.
2. Cổng tạo **thẻ xác nhận** (`business_proposals`, `channel='talent_chat'`), không làm gì khác. SSE gửi `proposal`.
3. App hiện thẻ (bài, phiên bản, giờ, SNS). Talent bấm → `POST /api/v1/me/proposals/{id}/confirm` bằng phiên đăng nhập của chính Talent → Control Plane chạy lệnh trong một giao dịch ([LOP_KIEM_SOAT_GHI.md §5](LOP_KIEM_SOAT_GHI.md#5-đề-xuất-và-xác-nhận)).

### 10.3. Manager sửa chỉ thị ở M-17

1. Manager chat; Codex (nhóm Manager) đọc bằng `context_read` / `file_read` / `sql_read`.
2. Codex gọi `instruction_prepare` → đề xuất `ai_instruction.write`, `channel='manager_chat'`.
3. Manager bấm xác nhận trên M-17 (phiên `aal2`, tức đã qua TOTP) → Control Plane ghi file bản mới, đổi con trỏ `ai_instructions` với điều kiện `version`, ghi `activity_logs` (12 §5.3).

### 10.4. Chủ đề buổi sáng

Lịch chạy tạo `ai_runs` (`kind='daily_themes'`) với operation `ai.daily_themes:<talentId>:<ngày>`. Lượt chạy qua `runThreadTurn` như lượt chat (khóa thread, mã phiên), là lượt đầu của thread ngày, có khuôn JSON ([PROMPT_VA_TAC_VU.md §5.2](PROMPT_VA_TAC_VU.md#52-daily_themes)). Worker kiểm khuôn rồi ghi `theme_suggestions` (một `batch_id`, 3 dòng) trong cùng giao dịch kết thúc lượt. Nếu POC-04 cho thấy không ép được khuôn JSON trên thread có công cụ: chạy lượt trên thread riêng ở nhóm tác vụ nền với cùng gói ngữ cảnh, rồi gửi 3 chủ đề vào thread ngày ở lượt kế tiếp.


### 10.5. Từ chủ đề tới video trong hội thoại (bản mẫu SP3, V2-ADR-20)

Khách chưa chốt luồng này; bước cụ thể ở [CONG_CU_VA_MA_PHIEN.md §6](CONG_CU_VA_MA_PHIEN.md#6-thẻ-trong-hội-thoại-và-bước-được-phép).

1. Sáng: `daily_themes` ghi 3 chủ đề; lượt đó gọi `ui_show theme_pick` (`stage=theme_pending`).
2. Talent bấm 「選ぶ」 → REST chọn chủ đề → `say choose_theme` → AI nhờ gửi ảnh (`ui_show upload`) hoặc gợi ý video.
3. Talent gửi ảnh (`send_media`) → AI `draft_create` → `ui_show draft` với `open_draft`, `revise_draft`, `make_video_plan`.
4. `make_video_plan` → AI viết ý tưởng → `video_plan_save` → thẻ `video_plan` (giá) → Talent bấm 「この内容で動画を作る」 (`say confirm_video`) → AI gọi `video_generate` ngay trong lượt đó; cổng kiểm tin có nút. Muốn chủ đề khác: `rechoose_theme` → thẻ `theme_pick` → chọn lại.
5. Video xong → module gọi `ConversationEventPort` → tin `system` + thẻ `video_review` + push. Không có lượt AI.
6. `use_video` → REST Video + `say` → AI viết bản nháp có video. `regenerate` → AI gọi `video_generate { remakeOfId }`. `discard` → REST Video → tin `system` + `choices` (`photo_draft`, `revise_video_plan`, `rechoose_theme`).
7. Talent 採用 (chọn dùng) ở T-12 → module Bài đăng báo `post.scheduled` → thẻ `schedule_info` (giờ từng SNS) + `choices` có `make_video_same_theme` nếu bài là ảnh.

Nút tốn tiền (`confirm_video`, `regenerate`) nằm trên thẻ có giá; AI chỉ tạo video khi đang trả lời đúng lần bấm đó. Đặt lịch, đăng đi qua thẻ xác nhận hoặc màn của module.
