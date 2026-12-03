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
- **Quyết định:** mọi lượt AI (chat, tác vụ nền, tìm xu hướng) chạy qua `codex app-server` trên VPS, đăng nhập bằng một tài khoản ChatGPT dùng chung.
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
  - Một tiến trình tìm xu hướng có `web_search="live"`.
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

- **Quyết định:** mọi tin nhắn và item được ghi vào `agent_session_items`. File rollout chỉ giữ 1–2 ngày; mất file thì dựng lại từ Postgres.
- **Lý do:** QA101; xóa sau 6 tháng ([KS] 確認55/56) chỉ làm được trên Postgres; đĩa VPS không phải nơi lưu lâu dài.

### V2-ADR-05 — Danh tính công cụ bằng mã phiên ngắn lưu Redis

- **Quyết định:** khi mở thread, bộ chạy tạo mã ngẫu nhiên 12–16 ký tự, lưu Redis (mã → người, thread, hạn) và đặt mã vào thread. Mọi công cụ ghi bắt buộc kèm mã. Không có tham số `talentId` cho Talent.
- **Phương án đã bỏ:**
  - **Bảng gán "tiến trình đang chạy cho ai":** một tiến trình chạy song song nhiều người, nên bảng gán bị lẫn.
  - **Mã đã ký HMAC:** dài, AI dễ chép sai; không thu hồi được trước hạn.
  - **`talentId` do AI điền:** Talent nhờ AI điền mã người khác là xong.
- **Hệ quả:** thu hồi tức thì bằng cách xóa khóa; mã nằm trong file thread tới khi hết hạn (Bảo mật §1).

### V2-ADR-06 — Ghi luôn qua Control Plane; đăng và đổi lịch phải qua thẻ xác nhận

- **Quyết định:** công cụ là adapter mỏng gọi `commands.execute` hoặc `proposals.prepare`. `schedule_change` và `post_publish_now` tạo đề xuất kênh `talent`; Talent bấm trên app (API, không qua AI) thì mới chạy.
- **Lý do:** mã phiên chứng minh "của ai", không chứng minh "muốn làm"; AI có thể bị nội dung lạ điều khiển.

### V2-ADR-07 — Talent đọc bằng SQL qua Supabase MCP chỉ đọc, đi qua cổng SQL của worker

- **Quyết định:**
  - Đọc bằng Supabase MCP là chỉ đạo của team. Talent đọc tùy ý bằng SQL. Các công cụ đọc của Talent bị bỏ.
  - Codex không nối thẳng `mcp.supabase.com`. AI gọi `sql_read {sessionCode, query}` trên cổng MCP của worker; cổng tra mã phiên, lọc câu SQL, ghi `db_read_logs`, rồi chuyển sang Supabase MCP. Manager dùng cùng cổng.
- **Lý do:**
  - Token Supabase không nằm trong container Codex, nên AI không in được token ra khung chat (R10).
  - Lọc trước khi gửi và nhật ký gắn đúng Talent chỉ làm được ở phía worker.
  - Dùng lại kết nối có sẵn của v1 (`ai/mcp/supabase.ts`).
- **Hệ quả:** vẫn không chặn chắc được việc đọc dữ liệu Talent khác (R1). Phải hỏi khách (Q-V2-01). Nếu khách chọn phương án (b), chỉ đổi phía sau cổng sang role chỉ thấy view `talent_read.*`.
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

### V2-ADR-10 — Tìm web chỉ ở tiến trình xu hướng

- **Quyết định:** `web_search="live"` chỉ đặt cho tiến trình xu hướng, chạy một lần cho mỗi danh mục lúc đầu ngày, trước khi mở thread ngày. Nhóm Talent và nhóm Manager đặt `"disabled"`.
- **Lý do:**
  - Tin trong ngày cần `live` (mặc định `cached`).
  - Giảm đường đưa nội dung lạ vào thread có công cụ ghi.
  - Tiết kiệm hạn mức.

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
- **Quyết định (team, 03/12/2026):** thêm `sql_read {query}` vào `/mcp`, gọi cùng phần lõi với cổng SQL của V2-ADR-07 (lọc theo chữ, `db_read_logs`, chuyển sang Supabase MCP chỉ đọc). Danh tính từ OAuth/grant của `/mcp`; grant cần quyền `db.read_sql` ([CONG_CU_VA_MA_PHIEN.md §5.2a](CONG_CU_VA_MA_PHIEN.md#52a-chatgpt-của-manager-qua-mcp)).
- **Lý do:** ít công nhất; không phải tạo view và role riêng.
- **Hệ quả:**
  - Thay quy tắc cũ "ChatGPT không có SQL" (ADR-14/18 của v1, trang khách mục 4, `chatgpt-mcp-spec`). Cần khách đồng ý.
  - Bộ lọc chỉ theo chữ; dữ liệu, kể cả của talent dưới 18 tuổi, đi vào tài khoản ChatGPT của Manager; ChatGPT có thể đem dữ liệu sang công cụ khác của nó.
  - Dùng chung giới hạn 120 lời gọi/phút của Supabase với AIコーチ.
- **Phương án đã bỏ:**
  - Role `manager_reader` + view `manager_read.*`: DB bảo đảm giới hạn cột, nhưng tốn công chọn cột cho từng view. Làm sau nếu khách đòi chặn chắc hơn.
  - Connector Supabase gắn thẳng vào ChatGPT: mỗi Manager cần tài khoản Supabase quyền developer; không biết Manager nào đọc gì.
