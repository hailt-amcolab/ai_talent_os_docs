# AI Core v2 — Quyết định kiến trúc

**Bản 1.0 · 13/12/2026.** Thuộc bộ [AI Core v2](README.md). ADR là bản ghi quyết định kiến trúc. **Người dùng duyệt cả 18 mục V2-ADR-00…17 ngày 13/12/2026.** Phần ghi "chờ POC" trong từng ADR chỉ là con số hoặc tên lệnh cần đo; hướng thiết kế đã chốt. Số đo lệch quá 30% so với ước tính ([KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3](KE_HOACH_POC_VA_TRIEN_KHAI.md#13-con-số-ước-tính-trước-poc)) thì sửa con số, không mở lại ADR.

### V2-ADR-00 — Nguyên tắc giữ từ thiết kế trước

- Modular monolith: API và worker trong một repo BE, module giao tiếp qua port.
- Control Plane dùng chung cho màn hình, AI và `/mcp`; xác nhận đề xuất là lệnh đồng bộ trong một giao dịch ([LOP_KIEM_SOAT_GHI.md](LOP_KIEM_SOAT_GHI.md)).
- Postgres giữ hội thoại; phục hồi ở mức lượt; prompt nằm trong code có phiên bản.
- SSE cho chữ stream; kiểm tất định bằng code; không dùng vector DB.
- `/mcp` cho ChatGPT của Manager theo `chatgpt-mcp-spec`.

### V2-ADR-01 — Codex app-server thay OpenAI API

- **Trạng thái:** người dùng chốt v2 ngày 13/12/2026; khách đang chuẩn bị tài khoản ChatGPT (gói thuê bao).
- **Bối cảnh:** khách không đăng ký OpenAI API key; dùng gói ChatGPT. Điều kiện A3 của báo giá (OpenAI API) và Q&A表 No.155 là thông tin cũ hơn quyết định này.
- **Quyết định:** mọi lượt AI chạy qua `codex app-server` trên VPS, một tài khoản ChatGPT dùng chung.
- **Hệ quả:** chi phí là hạn mức tuần, không tính theo token; phụ thuộc giao thức mới được mô tả một phần (R7) và điều khoản gói (R3).
- **Đã bỏ:** `codex exec` (khởi động lại mỗi lần, chậm).

### V2-ADR-02 — Ít tiến trình, nhiều thread; bốn nhóm

- **Trạng thái:** nhóm thứ tư (tác vụ nền, không MCP) do người dùng chốt ngày 13/12/2026. Không thay bằng cách tắt công cụ theo từng thread: cách đó hỏng theo hướng mở (quên truyền tham số ở lượt sửa, lượt thử lại, `thread/resume` thì công cụ hiện lại), và tài liệu Codex chưa nói tắt được MCP khai trong `config.toml`. Chỉ xem lại nếu RAM của VPS không đủ.
- **Quyết định:** nhóm Talent, nhóm Manager, nhóm tác vụ nền (không MCP), một tiến trình tìm tin (`web_search="live"`). Không cấp tiến trình cho mỗi người.
- **Lý do:** cấu hình MCP và tìm web đặt theo tiến trình, nên bộ công cụ khác nhau phải là tiến trình khác nhau. Tác vụ nền (kiểm từ cấm…) phải độc lập và không có công cụ ghi, nên cần nhóm riêng không MCP.
- **Chờ POC-03:** số lượt song song mỗi tiến trình.

### V2-ADR-03 — Mỗi Talent một thread mỗi ngày

- **Quyết định:** mở thread ngày trước `morning_time`, nạp gói ngữ cảnh 8 phần một lần; lượt sau chỉ gửi tin mới và phần đổi (so manifest).
- **Lý do:** đỡ nạp lại hồ sơ, số liệu mỗi lượt → nhanh hơn, ít hạn mức hơn; giữ mạch trong ngày.

### V2-ADR-04 — Postgres là nguồn thật; file thread là bộ nhớ đệm

- **Quyết định:** mọi tin ở `coach_messages` / `manager_ai_messages`; thread, tóm tắt, mức đầy ở `ai_conversations`. File thread giữ 1–2 ngày; mất thì dựng lại từ gói ngữ cảnh + `summary` + N tin.
- **Lý do:** Q&A表 No.101; xóa 6 tháng sau 利用終了 ([KS] 確認55/56) chỉ làm được trên Postgres.

### V2-ADR-05 — Danh tính công cụ bằng mã phiên lưu Redis

- **Quyết định:** mã ngẫu nhiên 12–16 ký tự đặt vào thread; Redis giữ mã → người. Công cụ Talent không có `talentId`.
- **Đã bỏ:** bảng "tiến trình đang chạy cho ai" (một tiến trình chạy nhiều người); mã ký HMAC (dài, khó thu hồi); `talentId` do AI điền.

### V2-ADR-06 — Ghi qua Control Plane; đặt lịch và đăng phải qua thẻ xác nhận

- **Quyết định:** công cụ là adapter mỏng gọi `CommandBus.execute` hoặc tạo đề xuất. `post_schedule`, `post_publish_now` chỉ tạo đề xuất `talent_chat`; Talent bấm trên app mới chạy.
- **Lý do:** mã phiên chứng minh "của ai", không chứng minh "muốn làm"; AI có thể bị nội dung lạ điều khiển.

### V2-ADR-07 — AI đọc bằng `sql_read` qua cổng SQL của worker

- **Quyết định:** đọc bằng Supabase MCP là chỉ đạo của team. Codex không nối thẳng `mcp.supabase.com`; gọi `sql_read` trên cổng MCP của worker; cổng lọc, ghi `db_read_logs`, chuyển sang Supabase MCP. Không tạo view hay role riêng cho AI (12 §5.5).
- **Lý do:** token Supabase không vào container; lọc và nhật ký gắn đúng người chỉ làm được ở worker.
- **Hệ quả:** DB không bảo đảm Talent chỉ đọc dữ liệu của mình (R1). Người dùng chốt 13/12/2026: mọi AI agent đọc được DB; tạm thời bộ lọc chỉ chặn bảng xác thực (V2-ADR-15).

### V2-ADR-08 — Chuyển thread theo mức đầy của lượt cuối

- **Quyết định:** 42.000 token (hoặc 70% cửa sổ) thì tóm tắt; 60.000 token (hoặc 85% cửa sổ) thì chuyển thread ở lượt sau; 95% cửa sổ thì Codex tự nén. Đo bằng token của lượt cuối. Ngưỡng tuyệt đối là chính, vì cửa sổ của model lớn hơn nhiều so với mức nên giữ; cách tính ở [KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3](KE_HOACH_POC_VA_TRIEN_KHAI.md#13-con-số-ước-tính-trước-poc).
- **Chờ POC-02:** sự kiện đếm token.

### V2-ADR-09 — Tác vụ nền là một lượt trên thread riêng không có công cụ

- **Quyết định:** mỗi tác vụ một lượt trên thread dùng một lần ở nhóm tác vụ nền; đầu ra JSON kiểm bằng zod; module sở hữu dữ liệu ghi kết quả qua `AiTaskResultHandler` trong giao dịch kết thúc lượt. Riêng chủ đề, tin nhắn theo giờ, tổng kết tuần chạy trên thread ngày.
- **Chờ POC-04:** ép khuôn JSON theo lượt.

### V2-ADR-10 — Tìm web chỉ ở tiến trình tìm tin

- **Quyết định:** `web_search="live"` chỉ ở tiến trình tìm tin, không có MCP; một lượt `daily_news` mỗi ngày cho mọi カテゴリー và nhóm chung.
- **Căn cứ:** 要件定義書 (24/11) 4-2「候補には、世の中の話題・ニュースも入れること」, mục テーマの候補「世の中の話題・ニュースは、AI の Web 検索の機能で調べる」; [YK2] 確認16.
- **Không gồm:** thu thập xu hướng toàn SNS (12 §12).

### V2-ADR-11 — Hết hạn mức: ngưng rõ ràng, báo một lần

- **Quyết định:** 80% báo Manager; hết thì app hiện tạm ngưng, Manager nhận một thông báo; việc nền giữ lại.

### V2-ADR-12 — Mỗi tiến trình Codex trong container riêng, chặn mạng ra ngoài

- **Bối cảnh:** `sandbox_mode="read-only"` vẫn cho đọc file.
- **Quyết định:** container tối thiểu, gốc chỉ đọc, không root, chỉ mount `CODEX_HOME` của nhóm; mạng `--internal`, ra ngoài qua proxy chỉ tới OpenAI; không secret ngoài `auth.json`; bộ lọc bí mật trên câu trả lời; worker chạy trên máy chủ, không mount `docker.sock` vào container nào ([RUNTIME_CODEX.md §2.1](RUNTIME_CODEX.md#21-container), [VAN_HANH.md](VAN_HANH.md)).
- **Hệ quả:** AI vẫn đọc được `auth.json` của chính container → phải tắt được shell (POC-10) và có bộ lọc bí mật. User `talentos-worker` gần bằng root vì thuộc nhóm `docker`.
- **Đã bỏ:** chỉ dùng user hệ điều hành riêng + sandbox của Codex.

### V2-ADR-13 — ChatGPT của Manager đọc SQL qua cổng SQL dùng chung

- **Quyết định (team, 03/12/2026):** thêm `sql_read {query}` vào `/mcp`, dùng chung `sql-read.ts` (luật Manager). Danh tính từ OAuth/grant của `/mcp`.
- **Trạng thái:** người dùng chốt 13/12/2026: ChatGPT của Manager đọc được DB qua `/mcp`.
- **Hệ quả:** thay quy tắc cũ "ChatGPT không có SQL" (R13); dùng chung giới hạn 120 lời gọi/phút.
- **Đã bỏ:** role + view riêng cho Manager (tốn công chọn cột; làm sau nếu khách đòi).

### V2-ADR-14 — ChatGPT của Manager: không thêm màn hình, xác nhận trong ChatGPT

- **Quyết định (người dùng, 08/12/2026):** theo `chatgpt-mcp-spec` §5–§8, §17: đăng nhập qua M-01 + TOTP, không có màn kết nối; công cụ ghi chạy ngay có `expectedVersion`, không dùng `business_proposals`; `sql_read` bật chung bằng cờ `MCP_SQL_READ_ENABLED`.

### V2-ADR-15 — Bộ lọc `sql_read` theo cây cú pháp; `strict` cho Talent, `open` cho Manager

- **Trạng thái:** người dùng chốt 13/12/2026: kênh Talent dùng `strict`; kênh Manager (M-17) và `/mcp` dùng `open` (đọc mọi thông tin trừ bảng xác thực và bảng bí mật). Chế độ gắn cố định theo kênh, làm ở giai đoạn A.

- **Bối cảnh:** lọc theo chữ không chặn được `talent_id = X OR true`.
- **Quyết định:** phân tích bằng parser của Postgres; luật chung cho mọi kênh (chỉ SELECT, hàm cấm, bảng xác thực bị chặn); thêm cho Talent: chỉ đọc bảng trong danh sách; mỗi bảng có cột chủ sở hữu phải có vế `= <talentId>` ở mức AND cao nhất trong mọi câu SELECT con; ẩn email, ngày sinh ([CONG_CU_VA_MA_PHIEN.md §5.3](CONG_CU_VA_MA_PHIEN.md#53-bộ-lọc-sql-readts)).
- **Hệ quả:** AIコーチ chỉ đọc được dữ liệu của chính Talent (R1 Trung bình); AI của Manager đọc mọi Talent, đúng Q&A表 No.7. Cần thư viện `libpg-query`. Câu thiếu vế `talent_id` bị chặn, AI phải viết lại.
- **Đã bỏ:** lọc bằng regex (dễ lách); view/role riêng (12 §5.5 đã chọn không làm).

### V2-ADR-16 — Mọi lệnh Codex đi qua giao diện `CodexEngine`, kiểm bằng app-server giả

- **Bối cảnh:** tài liệu app-server chưa mô tả tham số, sự kiện chữ, kết thúc lượt, đếm token.
- **Quyết định:** một giao diện `CodexEngine` ([RUNTIME_CODEX.md §1](RUNTIME_CODEX.md#1-giao-diện-codexengine)); chỉ `app-server.ts` biết tên lệnh. Mọi phần khác viết và kiểm theo app-server giả. `app-server.ts` viết sau POC; kiểm hợp đồng chạy tay mỗi lần đổi phiên bản.
- **Lý do:** làm được phần lớn code trước POC; đổi phiên bản Codex chỉ sửa một file.

### V2-ADR-17 — Giờ nhắn từ cài đặt chung; nhịp đề xuất do AI đọc từ chỉ thị

- **Bối cảnh:** 12 §5.3 và §9.4 (Q&A表 No.73): giờ sáng/trưa/tối là cài đặt chung ở M-18; nhịp đề xuất ([KS] 確認14), nội dung lời nhắn và khung giờ đăng (No.56) nằm trong văn bản chỉ thị.
- **Quyết định:** lịch chạy dùng giờ ở `system_settings`. Code không phân tích văn bản chỉ thị: lượt `daily_themes` trả `due`, lượt `scheduled_message` trả `send`, lượt `post_time` chọn giờ; AI tự đọc chỉ thị.
- **Hệ quả:** mỗi Talent đủ điều kiện tốn một lượt mỗi khung, kể cả khi AI quyết không nhắn (chấp nhận; đo ở POC-01).
- **Đã bỏ:** cột cấu hình nhịp đề xuất (12 không có; [KS] 確認14 đặt trong chỉ thị).
