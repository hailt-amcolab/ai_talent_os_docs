# AI Core v2 — Quyết định kiến trúc

**Bản 0.1 · 03/12/2026.** Thuộc bộ [AI Core v2](README.md). ADR là bản ghi quyết định kiến trúc. Mọi ADR ở đây có trạng thái **Đề xuất**, chờ Tech Lead duyệt. Những ADR ghi "chờ POC" chỉ chốt sau khi có số đo.

Các ADR của v1 vẫn còn hiệu lực:
- ADR-01 (modular monolith);
- ADR-04 (xác nhận là lệnh đồng bộ của Control Plane);
- ADR-05 (session ở Postgres; v2 đổi nội dung item);
- ADR-07 (phục hồi ở mức lượt);
- ADR-08 (prompt registry);
- ADR-11 (Control Plane dùng chung);
- ADR-14 (MCP cho ChatGPT của Manager);
- ADR-15 (SSE);
- ADR-16 (guardrail tất định);
- ADR-17 (không vector).

Bị thay: ADR-02, ADR-03, ADR-06, ADR-10, ADR-12 (gọi model trực tiếp bằng API), ADR-18 (Supabase MCP: nay cả Talent cũng đọc, và Codex đọc qua cổng SQL của worker thay vì nối thẳng).

### V2-ADR-01 — Codex app-server thay Agents SDK và Responses API

- **Bối cảnh:** khách không đăng ký OpenAI API key và sẽ không đăng ký. Khách có gói ChatGPT.
- **Quyết định:** mọi lượt AI (chat, tác vụ nền, tìm tin tức trong ngày) chạy qua `codex app-server` trên VPS, đăng nhập bằng một tài khoản ChatGPT dùng chung.
- **Hệ quả:**
  - Không có `store:false` và trace của SDK.
  - Chi phí là hạn mức tuần của gói, không tính tiền theo token.
  - Phụ thuộc vào một giao thức mà tài liệu mới mô tả một phần (R7).
  - Phụ thuộc vào điều khoản gói (R3).
- **Phương án đã bỏ:**
  - `codex exec`: khởi động lại mỗi lần, chậm.
  - ChatGPT MCP cho Talent: không phải là thứ cần thay.

### V2-ADR-02 — Ít tiến trình, nhiều thread; ba nhóm

- **Quyết định:**
  - Nhóm Talent dùng chung, nhiều lượt song song.
  - Nhóm Manager dùng chung, có bộ công cụ riêng.
  - Một tiến trình tìm tin có `web_search="live"` (V2-ADR-10).
  - Không cấp một tiến trình cho mỗi người.
- **Lý do:**
  - Cấu hình MCP và tìm web đặt theo tiến trình, nên nhóm khác bộ công cụ phải là tiến trình khác.
  - Tiến trình chỉ bận lúc AI đang viết; 300 Talent cần khoảng 4 lượt chạy cùng lúc nếu mọi người cùng một khung giờ, khoảng 2 nếu chia đều ba khung ([KIEN_TRUC.md §7](KIEN_TRUC.md#7-đồng-thời-và-hàng-đợi)).
- **Chờ POC-03:** số lượt song song của một tiến trình quyết định cần 2–3 hay 8–10 tiến trình.

### V2-ADR-03 — Mỗi Talent một thread mỗi ngày

- **Quyết định:** mở thread ngày lúc đầu ngày (trước khung gửi tin sớm nhất), nạp gói ngữ cảnh 8 phần một lần; các lượt sau chỉ gửi tin mới và dữ liệu vừa đổi.
- **Lý do:** mỗi lượt không phải nạp lại hồ sơ và số liệu, nên trả lời nhanh hơn và tốn ít hạn mức hơn. Mạch trò chuyện trong ngày được giữ.
- **Hệ quả:** dữ liệu đổi giữa ngày (nháp mới, lịch mới) phải được bộ chạy gửi kèm ở lượt kế tiếp.

### V2-ADR-04 — Postgres là nguồn thật; file thread là bộ nhớ đệm

- **Quyết định:** mọi tin nhắn được ghi vào `coach_messages` (Talent) hoặc `manager_ai_messages` (Manager); thread, tóm tắt và mức đầy ở `ai_conversations` (`database-design/12` §5). File rollout chỉ giữ 1–2 ngày; mất file thì dựng lại từ Postgres bằng gói ngữ cảnh + `summary` + N tin gần nhất. Item lời gọi công cụ không lưu.
- **Lý do:** QA101; xóa sau 6 tháng ([KS] 確認55/56) chỉ làm được trên Postgres; đĩa VPS không phải nơi lưu lâu dài.

### V2-ADR-05 — Danh tính công cụ bằng mã phiên ngắn lưu Redis

- **Quyết định:** khi mở thread, bộ chạy tạo mã ngẫu nhiên 12–16 ký tự, lưu Redis (mã → người, thread, hạn) và đặt mã vào thread. Mọi công cụ ghi bắt buộc kèm mã. Không có tham số `talentId` cho Talent.
- **Phương án đã bỏ:**
  - **Bảng gán "tiến trình đang chạy cho ai":** một tiến trình chạy song song nhiều người, nên bảng gán bị lẫn.
  - **Mã đã ký HMAC:** dài, AI dễ chép sai; không thu hồi được trước hạn.
  - **`talentId` do AI điền:** Talent nhờ AI điền mã người khác là xong.
- **Hệ quả:** thu hồi tức thì bằng cách xóa khóa; mã nằm trong file thread tới khi hết hạn (Bảo mật §1).

### V2-ADR-06 — Ghi luôn qua Control Plane; đăng và đổi lịch phải qua thẻ xác nhận

- **Quyết định:** công cụ là adapter mỏng gọi `commands.execute` hoặc `proposals.prepare`. `schedule_change` và `post_publish_now` tạo đề xuất kênh `talent_chat`; Talent bấm trên app (API, không qua AI) thì mới chạy.
- **Lý do:** mã phiên chứng minh "của ai", không chứng minh "muốn làm"; AI có thể bị nội dung lạ điều khiển.

### V2-ADR-07 — Talent đọc bằng SQL qua Supabase MCP chỉ đọc, đi qua cổng SQL của worker

- **Quyết định:**
  - Đọc bằng Supabase MCP là chỉ đạo của team. Talent đọc tùy ý bằng SQL. Các công cụ đọc của Talent bị bỏ.
  - Codex không nối thẳng `mcp.supabase.com`. AI gọi `sql_read {sessionCode, query}` trên cổng MCP của worker; cổng tra mã phiên, lọc câu SQL, ghi `db_read_logs`, rồi chuyển sang Supabase MCP. Manager dùng cùng cổng.
- **Lý do:**
  - Token Supabase không nằm trong container Codex, nên AI không in được token ra khung chat (R10).
  - Lọc trước khi gửi và nhật ký gắn đúng Talent chỉ làm được ở phía worker.
  - Dùng lại kết nối có sẵn của v1 (`ai/mcp/supabase.ts`).
- **Hệ quả:** vẫn không chặn chắc được việc đọc dữ liệu Talent khác (R1). Phải hỏi khách (Q-V2-01). Không tạo view hay role riêng cho AI: rủi ro được khách chấp nhận bằng văn bản (Q-V2-01).
- **Phương án đã bỏ:** Codex nối thẳng Supabase MCP. Token phải nằm trong container, và worker không lọc được câu SQL trước khi gửi.

### V2-ADR-08 — Chuyển thread theo mức đầy của lượt cuối và trần tuyệt đối

- **Quyết định:**
  - 70%: tóm tắt trước, ở làn nền.
  - 85% hoặc vượt ~50.000 token: chuyển sang thread mới ở lượt kế tiếp.
  - 95%: tự nén của Codex làm lưới an toàn.
  - Đo bằng token của lượt cuối, không dùng tổng cộng dồn.
- **Chờ POC-02:** sự kiện đếm token có những trường nào.

### V2-ADR-09 — Tác vụ nền là một lượt trên thread riêng

- **Quyết định:** thay `runTask` (Responses API) bằng một lượt Codex trên thread riêng, không có MCP ghi; đầu ra kiểm bằng zod. Service của module ghi kết quả như v1. Riêng gợi ý chủ đề buổi sáng là lượt đầu của thread ngày.
- **Chờ POC-04:** ép khuôn JSON theo từng lượt.

### V2-ADR-10 — Tìm web chỉ ở tiến trình tìm tin

- **Quyết định:** `web_search="live"` chỉ đặt cho tiến trình tìm tin. Tiến trình này chạy **một lượt** `daily_news` mỗi ngày cho mọi カテゴリー (danh mục) và nhóm chung (Talent chưa có カテゴリー), lúc đầu ngày trước khi mở thread ngày; JSON chia theo nhóm, worker ghi mỗi nhóm một dòng `daily_news` (`database-design/12` §5.2c). Nhóm Talent và nhóm Manager đặt `"disabled"`.
- **Căn cứ:** 要件定義書 (24/11) 4-2:「候補には、世の中の話題・ニュースも入れること」; mục テーマの候補:「世の中の話題・ニュースは、AI の Web 検索の機能で調べる」; [YK2] 確認16.
- **Lý do:**
  - Tin trong ngày cần `live` (mặc định `cached`).
  - Giảm đường đưa nội dung lạ vào thread có công cụ ghi: tiến trình tìm tin không có MCP.
  - Tiết kiệm hạn mức: một lượt mỗi ngày, không theo từng カテゴリー hay từng Talent.
  - Lượt lỗi thì thử lại cả lượt; vẫn lỗi thì `daily_themes` chạy không có tin. Nếu POC-06 cho thấy một lượt bị nông hoặc vượt trần token thì tách lượt theo nhóm, bảng không đổi.
- **Không gồm:** thu thập xu hướng trên toàn SNS (bài, hashtag, nhạc đang lên): 要件定義書 xếp vào「機能を足す」(làm sau).

### V2-ADR-11 — Hết hạn mức: ngưng rõ ràng, báo một lần

- **Quyết định:**
  - Đạt 80% thì báo Manager.
  - Hết hạn mức thì app hiện "Huấn luyện viên AI tạm ngưng" và báo Manager một lần.
  - Việc nền giữ lại, chạy khi hạn mức hồi lại hoặc khi khách mua thêm.
- **Lý do:** gói chỉ có giới hạn tuần; mua thêm hay không là việc của khách (Q-V2-02).

### V2-ADR-12 — Mỗi tiến trình Codex chạy trong container riêng, chặn mạng ra ngoài

- **Bối cảnh:** `sandbox_mode="read-only"` của Codex chỉ chặn ghi file và mạng của lệnh shell, **vẫn cho đọc**. Nếu Codex chạy cùng máy, cùng quyền với dự án thì AI có thể chạy shell để đọc code, `.env`, file của nhóm khác.
- **Quyết định:**
  - **Container:** mỗi tiến trình app-server là một container Docker. Worker spawn bằng `docker run -i …`, nên vẫn điều khiển qua stdin/stdout như cũ ([RUNTIME_CODEX.md §2.1](RUNTIME_CODEX.md#21-container)).
  - **Image tối thiểu:** chỉ có Codex CLI (phiên bản ghim). Không có mã nguồn, `.env`, ổ dự án hay công cụ thừa.
  - **Mount:** chỉ một thư mục `CODEX_HOME` của đúng nhóm đó (`config.toml`, `auth.json`, file thread). Hệ thống file gốc `--read-only`; `/tmp` là tmpfs.
  - **Quyền:** user không phải root, `--cap-drop=ALL`, `--security-opt no-new-privileges`, giới hạn RAM và CPU.
  - **Secret:** container không có biến môi trường bí mật nào ngoài token nội bộ của cổng MCP; token Supabase ở worker (V2-ADR-07).
  - **Mạng:** mạng Docker `--internal`. Đường ra duy nhất là một container proxy chỉ cho tới OpenAI. Ngoài ra chỉ thấy cổng MCP của worker. Không tới Supabase, Postgres, Redis, API nội bộ hay Internet khác.
  - **Bộ lọc bí mật:** worker quét câu trả lời trước khi đẩy tới người dùng.
  - **Điều khiển Docker:** worker chạy trên máy chủ, user `talentos-worker` thuộc nhóm `docker`; không mount `docker.sock` vào container nào.
  - **Lớp phụ:** `sandbox_mode="read-only"`, `approval_policy="never"`; tắt công cụ shell và sửa file nếu cấu hình cho phép **[POC]**.
- **Lý do:** đọc tới code hay `.env` là việc phải không thể xảy ra, chứ không chỉ là việc bị cấm. Container làm cho các file đó không tồn tại trong tầm nhìn của AI. Codex không cần hiểu code: prompt và gói ngữ cảnh do worker gửi qua stdin, đọc và ghi dữ liệu đi qua MCP.
- **Hệ quả:**
  - Codex vẫn phải đọc được `auth.json` của chính container. Chặn mạng chỉ ngăn gửi file đi qua mạng; AI vẫn có thể in nội dung vào câu trả lời chat. Vì vậy phải tắt được shell (POC-10) và có bộ lọc bí mật.
  - Cổng MCP của worker phải nghe trên địa chỉ cổng nối của `codex-net` thay vì `127.0.0.1`.
  - VPS phải cài Docker; user `talentos-worker` gần bằng root vì thuộc nhóm `docker`.
- **Phương án đã bỏ:** chỉ dùng user hệ điều hành riêng và sandbox của Codex. Cách này vẫn đọc được mọi file mà user đó có quyền đọc, và mạng không bị giới hạn.
- **Chờ POC-10:** từ trong container, AI không đọc được code hay `.env`, không gọi được địa chỉ ngoài danh sách cho phép, không in được biến môi trường hay `auth.json` ra khung chat. Tắt được shell là điều kiện đi tiếp.

### V2-ADR-13 — ChatGPT của Manager đọc SQL qua cổng SQL dùng chung

- **Bối cảnh:** team muốn ChatGPT của Manager hỏi được toàn bộ dữ liệu, không chỉ qua công cụ nghiệp vụ. Manager được xem dữ liệu mọi talent (QA No.7).
- **Quyết định (team, 03/12/2026):** thêm `sql_read {query}` vào `/mcp`, gọi cùng phần lõi với cổng SQL của V2-ADR-07 (lọc theo chữ, `db_read_logs`, chuyển sang Supabase MCP chỉ đọc). Danh tính từ OAuth/grant của `/mcp`; từ 08/12/2026 bật chung bằng cờ `MCP_SQL_READ_ENABLED` thay cho quyền `db.read_sql` theo kết nối (V2-ADR-14; [CONG_CU_VA_MA_PHIEN.md §5.2a](CONG_CU_VA_MA_PHIEN.md#52a-chatgpt-của-manager-qua-mcp)).
- **Lý do:** ít công nhất; không phải tạo view và role riêng.
- **Hệ quả:**
  - Thay quy tắc cũ "ChatGPT không có SQL" (ADR-14/18 của v1, trang khách mục 4, `chatgpt-mcp-spec`). Cần khách đồng ý.
  - Bộ lọc chỉ theo chữ; dữ liệu, kể cả của talent dưới 18 tuổi, đi vào tài khoản ChatGPT của Manager; ChatGPT có thể đem dữ liệu sang công cụ khác của nó.
  - Dùng chung giới hạn 120 lời gọi/phút của Supabase với AIコーチ.
- **Phương án đã bỏ:**
  - Role `manager_reader` + view `manager_read.*`: DB bảo đảm giới hạn cột, nhưng tốn công chọn cột cho từng view. Làm sau nếu khách đòi chặn chắc hơn.
  - Connector Supabase gắn thẳng vào ChatGPT: mỗi Manager cần tài khoản Supabase quyền developer; không biết Manager nào đọc gì.

### V2-ADR-14 — ChatGPT của Manager: không thêm màn hình, xác nhận ngay trong ChatGPT

- **Bối cảnh:** báo giá mục 10 (機能番号 2-3, 4,0 ngày công) và tiền đề A4 bắt hệ thống xác định Manager nào gọi (「マネージャーごとにMCP接続用の認証情報を発行して、AI育成OS側で利用者を特定します」) nhưng không có màn hình cho việc kết nối. [SD-M18] chỉ ghi 「ChatGPT からも確認と変更ができます」 ở màn thông tin talent và chỉ thị AI. Thiết kế 1.3 cần trang đồng ý, màn danh sách kết nối và trang xác nhận PWA, đều ngoài [SD-M18].
- **Quyết định (người dùng, 08/12/2026):**
  - Đăng nhập dùng M-01 (mật khẩu + TOTP); đường `/admin/oauth/consent` không có giao diện, tự đồng ý khi TOTP trong 5 phút. Không có màn danh sách kết nối; cắt bằng hết hạn (30 ngày, đề xuất), vô hiệu hóa Manager hoặc cờ.
  - Manager xác nhận ngay trong ChatGPT: công cụ ghi không khai `readOnlyHint`, chạy trực tiếp (hồ sơ, chỉ thị: điều kiện `version = expectedVersion`; ghi chú: chỉ thêm, bỏ qua gọi lặp trong 10 phút); không dùng `business_proposals` cho `/mcp`.
  - `mcp_grants` bỏ danh sách quyền và việc gắn phiên OAuth; mọi Manager cùng bộ công cụ (QA No.88). `sql_read` giữ, bật chung bằng cờ sau khi khách đồng ý bằng văn bản (R13).
- **Lý do:** giữ trong phạm vi báo giá; xác nhận trong ChatGPT khớp [YK2] §6-4 chức năng 2-3 và Dexxa PERM-18.
- **Hệ quả:**
  - BE không chứng minh được Manager đã bấm đồng ý trong ChatGPT; Manager có thể đặt "luôn cho phép". Bù bằng `activity_logs`, file theo phiên bản, quay về bản cũ ở M-16. POC VT-08 ghi hành vi thực tế.
  - Không ngắt được riêng một kết nối khi Manager vẫn đang làm việc; cần thì là yêu cầu thay đổi (MCP-G04, No.45).
  - Người có bí mật client và lừa được Manager đăng nhập qua link của họ sẽ nhận quyền của Manager đó; bí mật client giữ như mật khẩu quản trị.
  - Code `apps/api/src/mcp/` hiện có (26/11: `*_prepare`, `proposal_status`, trang `/pwa/confirm`) phải đổi khi làm thật.
- **Phương án đã bỏ:**
  - Không xác định Manager (kết nối không xác thực hoặc khóa dùng chung): trái báo giá mục 10, ai biết địa chỉ `/mcp` cũng đọc được dữ liệu.
  - Thiết kế 1.3 (trang đồng ý có nội dung, màn kết nối, trang xác nhận PWA): ngoài [SD-M18].

