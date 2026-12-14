# AI Core v2 — Quyết định kiến trúc

**Bản 1.2 · 14/12/2026.** Thuộc bộ [AI Core v2](README.md). ADR là bản ghi quyết định kiến trúc. **Người dùng duyệt cả 18 mục V2-ADR-00…17 ngày 13/12/2026; V2-ADR-18, 19, 20, 21 và phần sửa V2-ADR-12 ngày 14/12/2026.** Phần ghi "chờ POC" trong từng ADR chỉ là con số hoặc tên lệnh cần đo; hướng thiết kế đã chốt. Số đo lệch quá 30% so với ước tính ([KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3](KE_HOACH_POC_VA_TRIEN_KHAI.md#13-con-số-ước-tính-trước-poc)) thì sửa con số, không mở lại ADR.

### V2-ADR-00 — Nguyên tắc giữ từ thiết kế trước

- Modular monolith: API và worker trong một repo BE, module giao tiếp qua port.
- Control Plane dùng chung cho màn hình, AI và `/mcp`; xác nhận đề xuất là lệnh đồng bộ trong một giao dịch ([LOP_KIEM_SOAT_GHI.md](LOP_KIEM_SOAT_GHI.md)).
- Postgres giữ hội thoại; phục hồi ở mức lượt; prompt nằm trong code có phiên bản.
- SSE cho chữ stream; kiểm tất định bằng code; không dùng vector DB.
- `/mcp` cho ChatGPT của Manager theo `chatgpt-mcp-spec`.

### V2-ADR-01 — Codex app-server thay OpenAI API

- **Trạng thái:** người dùng chốt v2 ngày 13/12/2026; khách đang chuẩn bị tài khoản ChatGPT (gói thuê bao).
- **Bối cảnh:** khách không đăng ký OpenAI API key; dùng gói ChatGPT. Điều kiện A3 của báo giá (OpenAI API) và Q&A表 No.155 là thông tin cũ hơn quyết định này.
- **Quyết định:** mọi lượt AI chạy qua `codex app-server` trên máy chủ (trong container, V2-ADR-18), một tài khoản ChatGPT dùng chung.
- **Hệ quả:** chi phí là hạn mức tuần, không tính theo token; phụ thuộc giao thức mới được mô tả một phần (R7) và điều khoản gói (R3).
- **Đã bỏ:** `codex exec` (khởi động lại mỗi lần, chậm).

### V2-ADR-02 — Ít tiến trình, nhiều thread; bốn nhóm

- **Trạng thái:** nhóm thứ tư (tác vụ nền, không MCP) do người dùng chốt ngày 13/12/2026. Không thay bằng cách tắt công cụ theo từng thread: cách đó hỏng theo hướng mở (quên truyền tham số ở lượt sửa, lượt thử lại, `thread/resume` thì công cụ hiện lại), và tài liệu Codex chưa nói tắt được MCP khai trong `config.toml`. Chỉ xem lại nếu RAM của máy chủ không đủ.
- **Quyết định:** nhóm Talent, nhóm Manager, nhóm tác vụ nền (không MCP), một tiến trình tìm tin (`web_search="live"`). Không cấp tiến trình cho mỗi người.
- **Lý do:** cấu hình MCP và tìm web đặt theo tiến trình, nên bộ công cụ khác nhau phải là tiến trình khác nhau. Tác vụ nền (kiểm từ cấm…) phải độc lập và không có công cụ ghi, nên cần nhóm riêng không MCP.
- **Chờ POC-03:** số lượt song song mỗi tiến trình.

### V2-ADR-03 — Mỗi Talent một thread mỗi ngày

- **Quyết định:** mở thread ngày trước `morning_time`, nạp gói ngữ cảnh 8 phần một lần; lượt sau chỉ gửi tin mới và phần đổi (so manifest). Hồ sơ Talent và chỉ thị AI **không** đổi trong ngày: chụp lúc mở thread, sửa trong ngày có hiệu lực từ thread ngày hôm sau (sửa 14/12/2026 theo [v0.6] §2-4-14 「前日までに変えた内容を、その日の声かけと投稿案に使う」 và 確認事項の一覧 03/12 mục 3-2 No.11; trước đó gửi `<update>` ngay ở lượt sau). Ngoại lệ: lần lưu hồ sơ đầu tiên.
- **Lý do:** đỡ nạp lại hồ sơ, số liệu mỗi lượt → nhanh hơn, ít hạn mức hơn; giữ mạch trong ngày; câu trả lời trong một ngày theo một bộ chỉ thị.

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
- **Quyết định:** container tối thiểu (Node, Codex, cầu nối), gốc chỉ đọc, user `node`, bỏ mọi capability, chỉ mount `CODEX_HOME` của nhóm; mạng `codex-net` là `internal`, ra ngoài qua proxy chỉ tới OpenAI; không secret ngoài `auth.json`, `CODEX_LOCAL_MCP_TOKEN`, `CODEX_BRIDGE_TOKEN`; `shell_tool=false`; bộ lọc bí mật trên câu trả lời. Container do compose tạo và giữ (V2-ADR-18); không container nào mount `docker.sock` ([VAN_HANH.md §1, §5](VAN_HANH.md#5-compose)).
- **Sửa 14/12/2026:** bản 13/12 để worker chạy trên máy chủ bằng PM2 và gọi `docker run -i`, nên user của worker gần bằng root (nhóm `docker`). Bản 1.1 chuyển sang V2-ADR-18: worker trong container, không có quyền Docker.
- **Hệ quả:** AI vẫn đọc được `auth.json` của chính container nếu có shell → `shell_tool=false` phải có hiệu lực (POC-10) và có bộ lọc bí mật.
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
- **Quyết định:** một giao diện `CodexEngine` ([RUNTIME_CODEX.md §1](RUNTIME_CODEX.md#1-giao-diện-codexengine)); chỉ `app-server.ts` biết tên lệnh. Từ 14/12/2026 `CodexEngine` nói JSON-RPC qua kết nối TCP tới cầu nối (V2-ADR-18), không qua stdin/stdout của tiến trình con. Mọi phần khác viết và kiểm theo app-server giả. `app-server.ts` viết sau POC; kiểm hợp đồng chạy tay mỗi lần đổi phiên bản.
- **Lý do:** làm được phần lớn code trước POC; đổi phiên bản Codex chỉ sửa một file.

### V2-ADR-17 — Giờ nhắn từ cài đặt chung; nhịp đề xuất do AI đọc từ chỉ thị

- **Bối cảnh:** 12 §5.3 và §9.4 (Q&A表 No.73): giờ sáng/trưa/tối là cài đặt chung ở M-18; nhịp đề xuất ([KS] 確認14), nội dung lời nhắn và khung giờ đăng (No.56) nằm trong văn bản chỉ thị.
- **Quyết định:** lịch chạy dùng giờ ở `system_settings`. Code không phân tích văn bản chỉ thị: lượt `daily_themes` trả `due`, lượt `scheduled_message` trả `send`, lượt `post_time` chọn giờ; AI tự đọc chỉ thị.
- **Hệ quả:** mỗi Talent đủ điều kiện tốn một lượt mỗi khung, kể cả khi AI quyết không nhắn (chấp nhận; đo ở POC-01).
- **Đã bỏ:** cột cấu hình nhịp đề xuất (12 không có; [KS] 確認14 đặt trong chỉ thị).

### V2-ADR-18 — Chạy hết trong docker compose; worker nói với Codex qua cầu nối TCP

- **Trạng thái:** người dùng chốt 14/12/2026 ("về kiến trúc thì xem lại có thể triển khai hết trong docker không").
- **Bối cảnh:** máy chủ thật đã chạy BE bằng docker compose (`migrate`, `api`, `worker`, `redis`) qua `tools/deploy.sh` của repo BE. Bản 13/12 đặt worker trên máy chủ bằng PM2 để gọi `docker run -i` cho từng tiến trình Codex: thêm một cách triển khai thứ hai, và user của worker phải thuộc nhóm `docker` (gần bằng root). `codex app-server` chỉ nói qua stdin/stdout.
- **Quyết định:**
  - Worker là service `worker` có sẵn của compose, nối hai mạng `backend` (`172.31.0.10`) và `codex-net` (`172.30.0.10`, `internal`).
  - Mỗi tiến trình Codex là một service sống lâu dài (`codex-talent-<n>`, `codex-manager-<n>`, `codex-task-<n>`, `codex-news`), IP cố định. Trong mỗi container, cầu nối `bridge.mjs` (vài chục dòng Node, không thư viện ngoài) nghe TCP 4500: dòng đầu `AUTH <CODEX_BRIDGE_TOKEN>`, mỗi lúc một kết nối, mỗi kết nối sinh một `codex app-server` và nối stdin/stdout của nó với socket; đóng socket thì dừng tiến trình ([VAN_HANH.md §1.1](VAN_HANH.md#11-cầu-nối-bridgemjs)).
  - Không container nào mount `docker.sock`. Khởi động lại tiến trình = đóng kết nối rồi kết nối lại; khởi động lại container do compose (`restart: unless-stopped`).
  - Tường lửa máy chủ: một luật nft chặn mọi gói từ cầu nối `br-codexnet` vào máy chủ; không đụng luật khác (cổng SSH của máy chủ không phải 22).
- **Hệ quả:** một cách triển khai (`deploy.sh` thêm image Codex, `.env.worker`, `.env.codex`); số tiến trình cố định theo compose, thêm sức là thêm service; cầu nối là mã tự viết phải có kiểm thử ([RUNTIME_CODEX.md §10.3](RUNTIME_CODEX.md)).
- **Đã bỏ:** worker trên máy chủ bằng PM2 + `docker run -i` (quyền Docker); mount `docker.sock` vào worker (tương đương root); cầu nối dùng `socat` (không xác thực được kết nối).

### V2-ADR-19 — REST của AI Core theo quy ước của repo BE

- **Trạng thái:** người dùng chốt 14/12/2026.
- **Quyết định:** thành công trả JSON trần; lỗi theo khuôn `{ error: { code, requestId, details? } }` của `src/http/errors.ts`; chống gửi trùng bằng header `Idempotency-Key` qua `src/control/idempotency.ts`; dùng mã lỗi đang có khi trùng nghĩa (`NOT_FOUND`, `IDEMPOTENCY_KEY_REUSED`, `INPUT_INVALID` 422…) ([API_VA_SU_KIEN.md](API_VA_SU_KIEN.md)).
- **Lý do:** FE đã đọc khuôn này cho mọi màn hình; hai khuôn trong một API thì FE phải có hai đường xử lý lỗi.
- **Đã bỏ:** khuôn `{ ok, data }` và `requestKey` trong thân của bản 1.0.

### V2-ADR-20 — Thẻ trong hội thoại: code giữ luồng, AI chọn bước

- **Trạng thái:** người dùng chốt hướng này ngày 14/12/2026, sau khi xem bản mẫu SP3 「テーマ → 動画（T-11 中心）」 (từ chủ đề tới video, lấy T-11 làm trung tâm). Khách **chưa** chốt bản mẫu: các bước cụ thể nằm trong bảng của `flow.ts` ([CONG_CU_VA_MA_PHIEN.md §6](CONG_CU_VA_MA_PHIEN.md#6-thẻ-trong-hội-thoại-và-bước-được-phép)) để đổi mà không sửa prompt hay cổng.
- **Bối cảnh:** bản mẫu đặt cả chuỗi chủ đề → bản nháp → video trong hội thoại T-11: thẻ chọn chủ đề, ô gửi ảnh/video, thẻ bản nháp, ý tưởng video kèm giá và nút 「この内容で動画を作る」 (làm video với nội dung này), báo video xong ngay trong hội thoại, thẻ xem video, mỗi câu trả lời có nút cho bước tiếp. Bản 1.1 chỉ có chữ, sự kiện công cụ và thẻ xác nhận đặt lịch/đăng ngay; tạo video không có công cụ.
- **Quyết định:**
  - Code tính **bước hiện tại** (`stage`) và **các bước được phép** (`allowedActions`) của Talent từ Postgres (`ai-codex/flow.ts`, hàm thuần). AI nhận kết quả trong `<data name="flow">` và chỉ chọn trong đó.
  - AI cho hiện thẻ bằng công cụ `ui_show` (loại thẻ, ID bản ghi, tên bước). Cổng tính lại `allowedActions` lúc gọi và từ chối bước ngoài danh sách, bản ghi không thuộc Talent. Chữ và nút trên thẻ do FE vẽ từ dữ liệu trong DB, không lấy từ lời model.
  - Thẻ và nút lưu ở cột `coach_messages.ui_blocks` (D-8, 12 §5.1; người dùng chốt cập nhật thẳng vào bảng chính), tải lại lịch sử vẫn vẽ được.
  - Nút có ba loại: `say` (gửi vào hội thoại như một tin, AI trả lời), `confirm` (xác nhận thẻ đề xuất), `screen` (REST hoặc màn của module khác, không qua AI). Đặt lịch, đăng vẫn qua thẻ xác nhận.
  - Tạo video (người dùng chốt 14/12/2026): AI lưu ý tưởng và giá (`video_plan_save`) rồi hiện thẻ; Talent bấm 「この内容で動画を作る」 hoặc 「作り直す」 thì AI gọi `video_generate` và video được tạo ngay trong lượt đó. Cổng chỉ cho chạy khi lượt đang trả lời đúng tin có nút đó (trong 10 phút), một lần bấm một video; giá đổi so với thẻ thì từ chối. Thay câu "không có công cụ tạo video" của bản 1.1.
  - Chọn lại chủ đề trong cùng đợt (「テーマから選び直す」, người dùng chốt 14/12/2026) khi chưa đặt lịch và không có video đang tạo hoặc chờ xem.
  - Sự kiện của module khác (video xong, bỏ video, đã đặt lịch) do code ghi vào hội thoại qua `ConversationEventPort`: tin `system` kèm thẻ và nút bước tiếp do `flow.ts` tính. **Không** đánh thức AI.
- **Lý do:** AI vẫn tự quyết gợi ý gì và nói gì, nhưng không nhảy sang bước sai, không tiêu tiền khi Talent chưa bấm nút có giá, không tự viết chữ trên nút. Đổi luồng theo ý khách chỉ sửa một bảng có kiểm thử. Báo sự kiện bằng code không tốn hạn mức ChatGPT.
- **Hệ quả:** cột `coach_messages.ui_blocks` (D-8); thiết kế đích (chưa có trong BE) đổi ở `video_generations` (`planned`, `superseded`, `theme_suggestion_id`, `consent_message_id`) và `theme_suggestions` (`deselected_at`); sự kiện SSE `card`; mã lỗi `ACTION_NOT_ALLOWED`, `CONSENT_REQUIRED`, `VIDEO_PRICE_CHANGED`; `action` trong `POST /me/agent/messages`; POC-13, V2-T30…T33. Công cụ video phụ thuộc module Video; chưa có thì `FEATURE_NOT_READY`.
- **Đã bỏ:** thẻ xác nhận thứ hai cho video (`video.generate` qua `business_proposals`, bản sáng 14/12): bấm hai lần cho một việc, người dùng chọn tạo ngay; bảng phụ `coach_message_cards` (bản chiều 14/12; người dùng chọn cập nhật vào bảng chính); model sinh HTML/markdown cho nút (không kiểm được, dễ bị chèn lệnh); để chỉ thị AI của Manager điều khiển luồng (chỉ thị là dữ liệu, ★ trong prompt); một lượt AI cho mỗi sự kiện video (tốn hạn mức, chậm hơn).

### V2-ADR-21 — Prompt chat = lõi + guide theo nghiệp vụ; Manager chỉnh bằng mục chuẩn trong chỉ thị

- **Trạng thái:** người dùng chốt 14/12/2026.
- **Bối cảnh:** một `agent.talent@1` gánh cả chủ đề, bản nháp, video, đặt lịch, thẻ. Chỉnh một câu cho video là tăng phiên bản cả prompt, không biết có làm hỏng phần khác không; prompt dài dần thì model dễ bỏ sót luật. Codex chỉ nhận một prompt hệ thống mỗi tiến trình (`model_instructions_file`), nên không tách được thành nhiều prompt hệ thống mà không thêm nhóm tiến trình. Manager cần tinh chỉnh từng nghiệp vụ, nhưng màn M-16 chỉ có đối tượng và một ô 1.000 ký tự.
- **Quyết định:**
  - `agent.talent@n` chỉ giữ phần ít đổi: vai trò, chỉ thị của công ty, luật ★ (gồm luật tiền video), đọc dữ liệu, dẫn hội thoại.
  - Cách làm từng nghiệp vụ nằm trong `guide.theme`, `guide.draft`, `guide.video`, `guide.schedule`: trong code, có phiên bản riêng; worker chọn theo `stage` của `flow.ts` và gửi trong khối `<guide>` của lượt khi tập guide đổi ([PROMPT_VA_TAC_VU.md §1.4](PROMPT_VA_TAC_VU.md#14-guide-theo-nghiệp-vụ-v2-adr-21)). Đổi guide không cần khởi động lại Codex.
  - Mỗi phần (lõi, guide, tác vụ) có bộ ca thử 10–20 ca, chạy bằng `npm run codex:eval` trên server thử; phải đạt trước khi tăng phiên bản (§1.5). Phiên bản guide ghi trong `ai_runs.context_manifest.guides`.
  - **Manager không sửa guide.** Manager chỉnh từng nghiệp vụ bằng sáu mục chuẩn trong nội dung chỉ thị (`## テーマ`, `## 下書き`, `## 動画`, `## 投稿時間`, `## 毎日の声かけ`, `## その他`; §1.6), đúng cách 12 §5.3 đặt "場面" là mục trong file. Guide và lời `<task>` chỉ AI đọc mục tương ứng; ưu tiên riêng Talent > カテゴリー > 全体 theo từng mục. M-16 có mẫu tiêu đề; M-17 sửa đúng mục được nhờ; 「試してみる」 chọn được nghiệp vụ (`purpose`).
- **Lý do:** tách trách nhiệm: Manager chỉnh **nội dung theo ý công ty** (có hiệu lực từ ngày hôm sau, V2-ADR-03; không cần phát hành); lập trình viên chỉnh **cách làm** gắn với công cụ, thẻ và tiền (có ca thử). Sửa sai guide có thể làm AI gọi sai công cụ hay sai luồng tạo video có phí, nên không để trên màn hình. Không cần bảng hay cột mới.
- **Hệ quả:** khối `<guide>` trong lượt; `purpose` trong `POST /admin/ai/instruction-tests`; script `codex:eval` và thư mục `ai-codex/prompts/evals/`; V2-T35; câu hỏi khách Q-V2-07 (giới hạn 1.000 ký tự cho cả sáu mục).
- **Đã bỏ:** một prompt hệ thống cho mỗi nghiệp vụ (cần thêm nhóm tiến trình, mất thread chung trong ngày của Talent); cho Manager sửa guide trên màn hình (dễ hỏng luồng, ngoài màn M-16 khách đã thấy, là CR); cắt chỉ thị theo mục trong code (chỉ thị ngắn, AI đọc cả file vẫn rẻ hơn và không mất câu ngoài mục).

