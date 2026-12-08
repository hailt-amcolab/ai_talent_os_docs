# AI Core v2 — Kiến trúc

**Bản 0.1 · 03/12/2026.** Thuộc bộ [AI Core v2](README.md). Số liệu thời gian và tải trong file này là **ước lượng, chờ POC**.

## 1. Thành phần

| Thành phần | Chạy ở | Vai trò |
|---|---|---|
| PWA Talent, màn quản lý | Vercel | Chat, xem SSE, bấm thẻ xác nhận. Không đổi so với v1 |
| API (Hono) | VPS / Vercel | `/me/agent/*`, `/admin/agent/*`, xếp việc vào BullMQ, nhận lệnh bấm nút. Không gọi Codex trực tiếp |
| Control Plane `src/control/` | Trong API và worker | Kiểm quyền, lọc theo Talent, phiên bản (CAS), chống chạy lặp, lệnh ngay hoặc chờ xác nhận |
| Redis + BullMQ | VPS | Hai làn ưu tiên (`agent-interactive`, `ai-tasks`), pub/sub cho SSE, **mã phiên** |
| Lịch chạy (scheduler) | Worker | Đầu ngày: tìm tin tức trong ngày, rồi mở thread ngày. Gửi tin theo khung sáng/trưa/tối trong chỉ thị AI; nhắc nhở |
| **Bộ chạy Codex** (worker Node.js) | VPS | Khởi động và giám sát các tiến trình app-server. Giữ bảng "thread nào đang nóng ở tiến trình nào". Tạo mã phiên. Nạp gói ngữ cảnh. Chuyển sự kiện thành SSE và lưu Postgres. Đo mức đầy, chuyển thread. Giới hạn C lượt chạy cùng lúc |
| Nhóm Codex Talent | VPS, 1..N container | `codex app-server`, dùng chung, nhiều lượt song song; MCP: cổng Talent (công cụ ghi + `sql_read`); `web_search="disabled"` |
| Nhóm Codex Manager | VPS, 1..M container | Bộ công cụ riêng: cổng Manager (công cụ Manager + `sql_read`); `web_search="disabled"`. Không cấp một tiến trình cho mỗi Manager |
| Tiến trình tìm tin | VPS, 1 container | `web_search="live"`, không có MCP; trả JSON, worker ghi `daily_news` |
| Cổng MCP Talent, cổng MCP Manager | Trong worker, nghe trên địa chỉ máy chủ trong mạng Docker `codex-net`, không mở ra ngoài VPS | Tra mã phiên trong Redis, gọi Control Plane. Công cụ `sql_read` lọc câu SQL, ghi `db_read_logs`, rồi chuyển sang Supabase MCP ([CONG_CU_VA_MA_PHIEN.md](CONG_CU_VA_MA_PHIEN.md)) |
| Bộ lọc bí mật | Trong worker | Quét chữ trả lời trước khi đẩy SSE; thấy dạng token hay nội dung `auth.json` thì cắt lượt và báo AMCOLAB ([BAO_MAT_VA_RUI_RO.md §3](BAO_MAT_VA_RUI_RO.md#3-prompt-injection-và-ai-tự-hành-động)) |
| Supabase MCP (chính thức) | `mcp.supabase.com` | `read_only`, `features=database`, chỉ `list_tables` và `execute_sql`; một token, **chỉ worker giữ**. Codex không nối thẳng |
| Proxy ra ngoài | VPS, 1 container | Đường ra Internet duy nhất của `codex-net`; chỉ cho tới tên miền OpenAI mà Codex dùng |
| OpenAI (qua Codex) | Ngoài | Một tài khoản ChatGPT dùng chung (`auth.json` trên VPS) |
| Supabase Postgres | Ngoài | Nguồn thật: hội thoại, mã thread, hồ sơ, số liệu, đề xuất, lệnh, nhật ký |

```mermaid
flowchart LR
  PWA[PWA Talent] -- chat / SSE --> API
  ADM[Màn quản lý] -- chat / xác nhận --> API
  API -- xếp việc --> Q[(Redis · BullMQ)]
  API -- lệnh bấm nút --> CP[Control Plane]
  Q --> R[Bộ chạy Codex]
  R -- tạo mã phiên --> Q
  R -- nạp ngữ cảnh / lưu hội thoại --> CP
  R <--> T[Nhóm Codex Talent]
  R <--> M[Nhóm Codex Manager]
  R <--> N[Codex tìm tin]
  T -- công cụ ghi + mã phiên --> GT[Cổng MCP Talent]
  M -- công cụ Manager + mã phiên --> GM[Cổng MCP Manager]
  GT -- tra mã --> Q
  GM -- tra mã --> Q
  GT --> CP
  GM -- chỉ tạo đề xuất --> CP
  T -- sql_read + mã phiên --> GT
  M -- sql_read + mã phiên --> GM
  GT & GM -- SQL đã lọc, có nhật ký --> S[Supabase MCP]
  T & M & X -- model, qua proxy ra ngoài --> O[OpenAI qua gói ChatGPT]
  R -- lọc bí mật rồi đẩy SSE --> Q
  CP --> DB[(Supabase Postgres)]
  S --> DB
```

## 2. Thread và tiến trình

- **Thread** là sổ ghi hội thoại của một Talent (hoặc một hội thoại Manager, hoặc một tác vụ nền). 300 Talent là 300 thread, gần như không tốn tài nguyên.
- **Tiến trình** chỉ bận vài giây khi AI đang trả lời. Lúc Talent đọc hoặc gõ, tiến trình rảnh và phục vụ người khác.
- Một lượt có thể chạy trên bất kỳ tiến trình nào trong đúng nhóm. Bộ chạy ưu tiên tiến trình đang giữ thread đó nóng trong RAM.

### 2.1. Ba chỗ giữ thread

| Chỗ | Nội dung | Thời gian giữ | Mất thì sao |
|---|---|---|---|
| RAM của tiến trình | Thread đang nóng (lúc cao điểm vài chục) | Rảnh 15 phút thì gỡ | Mở lại từ đĩa, vài chục ms |
| Đĩa VPS (`CODEX_HOME` của từng nhóm) | File rollout, mỗi thread một file | 1–2 ngày; xóa ngay khi Talent rút lui | Dựng lại từ Postgres |
| Postgres | Mọi tin nhắn, mã thread, hồ sơ, số liệu | Theo quy định dữ liệu | Không được mất (nguồn thật) |

Codex không tự dọn RAM hay đĩa; bộ chạy dọn. Nếu app-server không có lệnh gỡ thread khỏi RAM **[POC]**, bộ chạy khởi động lại tiến trình theo vòng: mỗi đêm, hoặc khi RAM vượt ngưỡng.

### 2.2. Mỗi lượt chat tìm thread thế nào

0. Thread ngày đang có thuộc ngày hôm trước (Talent chat sau 00:00)? Mở thread ngày mới như bước 3, không dùng thread cũ: mã phiên của thread cũ đã hết hạn lúc 23:59.
1. Thread có trong RAM của tiến trình nào trong nhóm? Có thì gửi lượt ngay (thường gặp nhất).
2. Không có: file trên đĩa còn? Còn thì mở lại vào một tiến trình rảnh (`thread/resume` **[POC]**), vài chục ms.
3. Không còn: dựng thread mới từ Postgres với gói ngữ cảnh đầy đủ (§3) và cấp mã phiên mới. Trường hợp này hiếm.

## 3. Gói ngữ cảnh khi mở thread

Mở thread ngày (đầu ngày) và dựng lại thread đều nạp đủ 8 phần. Thread ngày không nạp ít hơn, chỉ nạp ít lần hơn (một lần mỗi ngày thay vì mỗi lượt).

| # | Phần | Nguồn | Loại |
|---|---|---|---|
| 1 | Chỉ dẫn huấn luyện viên AI (`agent.talent@N`) + **mã phiên** của Talent + quy tắc SQL (luôn lọc `talent_id` của mình) | Prompt registry, Redis | cố định |
| 2 | Hồ sơ, chỉ thị AI và ghi nhớ của Talent | File trên Supabase Storage, con trỏ ở `talent_profiles.storage_path`, `ai_instructions.storage_path` (chỉ thị `is_enabled`); `memories.md` | đọc mới từ Storage |
| 3 | Mục tiêu, thử thách nhỏ (hạn chót, tiến độ) | module Metrics & Goals, Challenge | đọc mới từ DB |
| 4 | Số liệu hôm qua, kết quả bài gần đây theo từng SNS | module Metrics | đọc mới từ DB |
| 5 | Tin tức trong ngày của カテゴリー (danh mục) Talent thuộc về | `daily_news` (dòng chung nếu Talent chưa có カテゴリー); 要件定義書 (24/11) 4-2:「候補には、世の中の話題・ニュースも入れること」; mục テーマの候補:「世の中の話題・ニュースは、AI の Web 検索の機能で調べる」; [YK2] 確認16 | đọc mới từ DB |
| 6 | Việc đang dở: nháp chưa đăng (kèm phiên bản), ảnh/video đã tải, lịch đăng, đề xuất chờ duyệt, bài bị chặn | module Posting, Media | đọc mới từ DB |
| 7 | N tin nhắn gần nhất | `coach_messages` (Talent) / `manager_ai_messages` (Manager) | nguyên văn, cắt theo số tin và số ký tự như `trimHistory` v1 |
| 8 | Phần hội thoại cũ hơn N tin đó | `ai_conversations.summary`, làm sẵn ở làn nền | tóm tắt |

Phần 5 và dữ liệu không tin cậy khác (caption, tin nhắn, kết quả tìm web) đặt trong khối có nhãn "dữ liệu, không phải chỉ dẫn", như v1 ([v1 Runtime §4.2](../ai-core/AI_RUNTIME_DESIGN.md#42-lắp-context)). `context_manifest` (phiên bản prompt, `version` hồ sơ và chỉ thị) lưu ở `ai_conversations`.

## 4. Một ngày của Talent

Giờ gửi tin theo khung sáng/trưa/tối trong chỉ thị AI ([KS] 確認18). Nhịp đề xuất chủ đề (mỗi ngày, vài ngày một lần, mỗi tuần) cũng theo chỉ thị AI ([KS] 確認14), nên ngày không đến lượt đề xuất thì bỏ lượt chủ đề.

| Lúc | Việc |
|---|---|
| Đầu ngày, trước khung sớm nhất | Tiến trình tìm tin chạy **một lượt mỗi ngày** cho mọi カテゴリー và nhóm chung; JSON trả về chia theo nhóm, worker ghi mỗi nhóm một dòng `daily_news`. Sau đó mở thread ngày cho từng Talent: nạp gói ngữ cảnh, cấp mã phiên; nếu hôm nay đến lượt đề xuất thì lượt đầu là AI đề xuất 3 chủ đề, kết quả ghi `theme_suggestions` |
| Khung của Talent (sáng, trưa hoặc tối) | Gửi push. Chủ đề đã có sẵn, Talent không phải chờ AI. Trong 30 phút sau đó tạm dừng việc nền để nhường chỗ cho chat |
| Trong ngày | Talent trả lời trong cùng thread; bộ chạy chỉ gửi tin mới và dữ liệu vừa đổi; chữ trả lời chạy ngay |
| 23:59 JST | Mã phiên hết hạn |
| Hôm sau | Thread mới; thread cũ bị xóa khỏi đĩa sau 1–2 ngày; lịch sử vẫn ở Postgres |

## 5. Tính năng nào dùng thread nào

| Tính năng | Thread | Vì sao |
|---|---|---|
| Gợi ý 3 chủ đề | Thread ngày | Lượt đầu tiên, đầu ngày, những ngày đến lượt đề xuất |
| Talent chat với huấn luyện viên AI | Thread ngày | Cần lịch sử trong ngày |
| Viết caption, hashtag, kịch bản (chế độ 要確認 (xác nhận từng bài)) | Thread ngày | Dựa trên chủ đề và lời Talent vừa nói |
| Viết lại (tối đa 2 lần, [KS] 確認28) | Thread ngày | Cần bản trước và góp ý |
| Kiểm từ cấm | Riêng | Phải độc lập, không bị cuộc chat chi phối |
| Phát hiện cần báo Manager (sức khỏe, muốn nghỉ; SCD 3-3) | Riêng, làn nền | Chạy song song, không chặn chat. Không phải công cụ của chat |
| Viết bài đăng tự động (自動投稿 (tự động đăng)) | Riêng | Chạy nền theo lịch |
| Tìm tin tức trong ngày | Riêng, tiến trình tìm tin | Một lượt mỗi ngày cho mọi カテゴリー, trước khi mở thread ngày |
| Đánh giá tuần, tóm tắt hội thoại | Riêng | Tác vụ nền |
| Manager chat | Theo hội thoại | Manager không có vòng lặp theo ngày |
| Thử chỉ thị AI (sandbox) | Riêng | Không lẫn với dữ liệu thật; không ghi gì ngoài usage |

Thread riêng dùng một lần rồi bỏ. Kết quả mà Talent cần biết (ví dụ "bài bị chặn vì từ cấm") được đưa vào thread ngày ở lượt kế tiếp.

## 6. Thread quá dài

Bộ chạy chuyển sang thread mới **giữa hai lượt**, nên Talent không thấy gì. Chi tiết đo ở [RUNTIME_CODEX.md §5](RUNTIME_CODEX.md#5-đo-mức-đầy-và-chuyển-thread).

| Mức đầy | Việc |
|---|---|
| < 70% | Không làm gì |
| ≥ 70% | Xếp việc "tóm tắt phần cũ" vào làn nền |
| ≥ 85%, hoặc thread > ~50.000 token | Lượt kế tiếp mở thread B gồm: gói ngữ cảnh đọc mới, tóm tắt thread A, N tin gần nhất nguyên văn, việc đang dở. Thread B nhận mã phiên mới, mã cũ bị xóa |
| ≥ 95% | Lưới an toàn: mức tự nén của Codex đặt ở đây |

Sang ngày mới cũng làm y hệt: thread ngày mới là thread B, thread hôm qua là thread A.

## 7. Đồng thời và hàng đợi

Lúc đông nhất là 30 phút sau mỗi lần gửi tin theo khung sáng, trưa, tối. Ước lượng: lượt gợi ý chủ đề ~15 giây, lượt chat ~5 giây. Trong 30 phút đó, một nửa số Talent của khung mở app, mỗi người gửi 3 tin, lúc đông nhất gấp 3 lần mức trung bình. Công thức: lượt chạy cùng lúc = số lượt đến mỗi giây × số giây một lượt. Talent nào nhận tin khung nào là theo chỉ thị AI, nên có hai trường hợp:

| Số Talent | Đợt chủ đề đầu ngày xong trong (10 lượt cùng lúc) | Lượt chat cùng lúc: mọi Talent cùng một khung (xấu nhất) | Lượt chat cùng lúc: chia đều ba khung |
|---|---|---|---|
| 30 | < 1 phút | 1 | 1 |
| 100 | 2,5 phút | 2 | 1 |
| 300 | 7,5 phút | 4 | 2 |
| 1.000 | 25 phút | ~13 | ~5 |

Đợt chủ đề đầu ngày phải xong trước khung sớm nhất; vì vậy giờ mở thread ngày tính lùi từ khung đó.

Quy tắc:
- Chạy song song tới giới hạn C; phần vượt xếp hàng. Chờ quá 3 giây thì app hiện "Huấn luyện viên AI đang soạn…" kèm vị trí chờ.
- Mỗi Talent chỉ một lượt tại một lúc (partial UNIQUE trên `ai_runs` đang chạy theo `talent_id`).
- Tin gửi thêm trong lúc AI chưa trả lời xong được gộp thành một lượt.
- Lúc cao điểm, người đang nói dở đi trước người mới mở app.

## 8. Hết hạn mức tuần

- Báo trước cho Manager khi đã dùng 80% hạn mức.
- Khi hết: app hiện "Huấn luyện viên AI tạm ngưng" thay vì đứng im. Manager nhận thông báo **một lần**, không lặp. Việc nền dừng.
- Khi hạn mức hồi lại hoặc khách mua thêm: chạy tiếp, xử lý lại việc nền đến hạn.
- Nguồn số liệu hạn mức: `account/rateLimits/read` (README app-server có các trường `remainingPercent`, `resetsAt`) và/hoặc sự kiện kèm lượt **[POC]**.

## 9. Để trả lời nhanh

Mục tiêu: chữ đầu tiên hiện sau dưới 2,5 giây (p95).

- Chat dùng mức suy luận thấp; suy luận cao chỉ dùng cho việc nền. Đây là yếu tố tác động lớn nhất.
- Thay prompt lập trình mặc định của Codex bằng prompt coach. Tắt công cụ không dùng (shell, sửa file **[POC]**).
- Tiến trình và MCP chạy sẵn từ đầu, không bật khi người dùng đang chờ.
- Khi Talent mở màn chat, app báo trước; bộ chạy mở sẵn thread.
- Trả lời stream ra ngay. Lúc AI đang gọi công cụ, app hiện "đang lưu…".
- Việc phụ (phát hiện cần báo Manager, tóm tắt, nhật ký) chạy ở làn nền.
- Gói ngữ cảnh nạp sẵn phần hay dùng, để bớt lượt gọi công cụ (mỗi lần gọi thêm 1–3 giây).
- Manager: nạp sẵn tổng quan; câu hỏi hay gặp dùng công cụ viết sẵn thay vì SQL.

## 10. Luồng chính

### 10.1. Talent chat, AI lưu nháp

1. PWA gửi `POST /me/agent/…/messages` (có `requestKey`). API ghi tin vào `coach_messages`, tạo `ai_runs` (`pending`) gắn `domain_operations` có khóa là `requestKey` (gửi lại không tạo lượt thứ hai) và xếp job `agent-interactive`.
2. Bộ chạy nhận job, tìm thread ngày (§2.2), gửi lượt (`turn/start` **[POC]**) với tin mới.
3. Chữ trả lời → bộ lọc bí mật → Redis pub/sub → SSE.
4. Codex gọi `draft_create {sessionCode, …}` trên cổng MCP Talent. Cổng tra mã trong Redis → Talent Hana → Control Plane `commands.execute`. Kết quả trả về Codex. Lúc cần đọc dữ liệu, Codex gọi `sql_read {sessionCode, query}` trên cùng cổng ([CONG_CU_VA_MA_PHIEN.md §5](CONG_CU_VA_MA_PHIEN.md#5-đường-đọc-cổng-sql-của-worker)).
5. Lượt xong: bộ chạy lưu tin trả lời vào `coach_messages`, usage vào `ai_usage_events`, mức đầy vào `ai_conversations`, rồi kết thúc `ai_runs`. Nếu có lệnh thì văn bản xác nhận lấy từ kết quả `domain_operations` / `business_proposals` theo `ai_run_id`, không lấy lời model.

### 10.2. Talent nhờ đăng ngay

1. Codex gọi `post_publish_now {sessionCode, draftId, expectedVersion, sns[]}`.
2. Cổng tạo **thẻ xác nhận** (đề xuất kiểu Talent; [CONG_CU_VA_MA_PHIEN.md §4](CONG_CU_VA_MA_PHIEN.md#4-thẻ-xác-nhận-của-talent)), không đăng.
3. App hiện thẻ: bài, phiên bản, giờ, SNS. Talent bấm → API (principal thật của Talent, không qua AI) → Control Plane xác nhận và chạy trong một giao dịch.

### 10.3. Manager sửa chỉ thị

Như v1 ([v1 Kiến trúc §9.2](../ai-core/AI_CORE_ARCHITECTURE.md)), chỉ khác ở hai chỗ:
- danh tính Manager đi bằng mã phiên;
- vòng lặp chạy trên nhóm Codex Manager.

Công cụ `instruction_prepare` chỉ tạo đề xuất. Manager bấm xác nhận trên màn quản lý (TOTP aal2). Xác nhận ghi file chỉ thị bản mới, đổi con trỏ `ai_instructions.storage_path`/`version` và ghi `activity_logs` ([`database-design/12` §5.3](../../database-design/12_schema_hoan_chinh.md)).

### 10.4. Chủ đề đầu ngày

Scheduler tạo `ai_runs` (`kind='daily_themes'`) + operation (`ai.task:daily_topics:<talentId>:<ngày>`). Khác v1: lượt thực thi là **lượt đầu của thread ngày**, kèm khuôn JSON của đầu ra **[POC]**. Service kiểm schema rồi ghi `theme_suggestions` trong cùng giao dịch kết thúc task. Nếu khuôn JSON không ép được theo từng lượt, dùng một thread riêng chỉ để lấy JSON, rồi đưa kết quả vào thread ngày.
