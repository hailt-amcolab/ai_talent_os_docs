# AI Core v1 — bộ tài liệu dựng lại

**Bản 2.0 · 16/12/2026.** AI Core là phần AI của AI育成OS (hệ thống nuôi dưỡng tài năng bằng AI): AIコーチ (huấn luyện viên AI, tên hiển thị "Momo") trò chuyện với từng Talent trong ứng dụng PWA (ứng dụng web cài lên màn hình chính), giúp chọn chủ đề, viết bài đăng SNS, làm video bằng AI và đặt lịch đăng. Bản v1 chạy trên **OpenAI API** (Agents SDK cho hội thoại, Responses API cho tác vụ một lần gọi), nằm trong repo BE (Hono + TypeScript, Prisma, Postgres của Supabase, Redis + BullMQ, Supabase Storage).

Bộ tài liệu này **tự đủ**: một agent chỉ cần đọc bộ này và repo BE là dựng lại được toàn bộ AI Core phía Talent. Mọi hành vi ghi ở đây đã chạy thật trên code mẫu (16/12/2026, 5 Talent thử, xem [TEST_RUNBOOK.md](TEST_RUNBOOK.md) §4), trừ vài chỗ tài liệu cố ý sửa lỗi của code mẫu (mục "Chỗ khác code mẫu" bên dưới). Khi code và tài liệu khác nhau, sửa cho khớp rồi mới làm tiếp; không tự đoán.

## Đọc theo thứ tự

| # | Tài liệu | Nội dung |
|---|---|---|
| 1 | [AI_CORE_ARCHITECTURE.md](AI_CORE_ARCHITECTURE.md) | Thành phần, bố cục mã, các luồng chính, khóa Redis, cấu hình, triển khai |
| 2 | [AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) | Vòng đời một lượt chạy, gói ngữ cảnh, bản ghi hội thoại trong ngày, tác vụ nền, lỗi, từ cấm, lọc bí mật, đo lường |
| 3 | [FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) | Giai đoạn trong ngày, nút được phép, thẻ, thẻ do code tự thêm, hướng dẫn theo giai đoạn |
| 4 | [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) | 10 công cụ của AI, `sql_read`, lệnh nghiệp vụ, video qua fal.ai, trí nhớ dài hạn |
| 5 | [PROMPTS.md](PROMPTS.md) | Toàn văn prompt, hướng dẫn, đề bài tác vụ, khuôn JSON, văn bản cố định |
| 6 | [DATABASE_DESIGN.md](DATABASE_DESIGN.md) | Bảng dùng lại của BE, migration AI Core (SQL đầy đủ), Storage, thời hạn lưu |
| 7 | [API_DESIGN.md](API_DESIGN.md) | REST, SSE, dữ liệu thẻ, webhook fal.ai |
| 8 | [SECURITY_DESIGN.md](SECURITY_DESIGN.md) | Cô lập Talent, tiền, bí mật, prompt injection (chèn lệnh qua dữ liệu), câu hỏi cho khách |
| 9 | [TEST_RUNBOOK.md](TEST_RUNBOOK.md) | Kiểm tự động phải có, kịch bản kiểm thật, số đo chuẩn |
| 10 | [HUONG_DAN_MO_RONG.md](HUONG_DAN_MO_RONG.md) | Thêm công cụ, nút, thẻ, tác vụ, bảng đọc được; đổi prompt |

## Phạm vi

**Có trong bộ này (đã có code mẫu):**

- Hội thoại Talent ↔ AIコーチ theo từng lượt, trả lời dạng dòng chữ chạy (SSE), kèm thẻ và nút do code kiểm.
- Buổi sáng: tin tức trong ngày (tìm web) → 3 chủ đề gợi ý + tin nhắn buổi sáng.
- Bản nháp bài đăng (caption, hashtag, gợi ý chụp, kịch bản), Talent tự sửa chữ, AI sửa theo yêu cầu.
- Video bằng AI: phương án → báo giá → Talent bấm nút có giá → fal.ai tạo → dùng / làm lại / bỏ.
- Đặt lịch và huỷ lịch qua thẻ xác nhận (Talent bấm "có" mới chạy).
- AI xem ảnh và video Talent gửi (video cắt thành khung hình), ghi tóm tắt nội dung.
- Đọc dữ liệu của chính Talent bằng SQL chỉ đọc (`sql_read`) qua Supabase MCP (giao thức cho AI gọi công cụ) chính thức.
- Trí nhớ dài hạn (mỗi Talent một file ghi chú), từ cấm, lọc bí mật, xử lý lỗi bằng tin nhắn cố định.

**Chưa có code, ngoài bộ này:** phía Manager (trợ lý chat, ChatGPT qua `/mcp`, duyệt bài), bộ hẹn giờ thật (code mẫu dùng nút Start), giờ đăng do AI chọn (code mẫu cố định 19:00), đăng thật qua Upload-Post, tự động đăng (自動投稿), đăng ngay, thử thách (チャレンジ). Bảng và cột đã chừa chỗ ở những nơi cần (xem [DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3).

## Quyết định chính

| # | Quyết định | Lý do |
|---|---|---|
| D1 | Mỗi lượt hội thoại là **một run của Agents SDK** chạy trong worker, công cụ chạy cùng tiến trình | Không tự viết vòng lặp công cụ; SDK lo gọi lại model sau mỗi công cụ |
| D2 | **Không lưu gì ở OpenAI** (`store:false`), trace chỉ có khung, không có nội dung (`traceIncludeSensitiveData:false`) | Dữ liệu Talent (có người dưới 18 tuổi) không nằm lại ở nhà cung cấp |
| D3 | **Postgres là nguồn sự thật**; bản ghi hội thoại trong ngày (transcript) chỉ là bộ nhớ đệm ở Redis để trúng cache prompt; mất thì dựng lại từ Postgres | Prefix (phần đầu) đầu vào không đổi trong ngày → 90–93% token đầu vào là token cache |
| D4 | **Code tính giai đoạn và nút được phép** (`computeFlow`); AI chỉ chọn trong danh sách; cổng công cụ và REST kiểm lại | AI không thể bấm hộ, không thể bày nút sai |
| D5 | **Thẻ do FE vẽ từ bản ghi DB**; AI chỉ đưa tên thẻ, id bản ghi, tên nút | AI không viết chữ trên thẻ; số tiền, giờ, ảnh luôn đúng DB |
| D6 | **Việc tốn tiền chỉ chạy khi Talent bấm nút có giá trong lượt đang trả lời** (kiểm lại ở công cụ); đặt/huỷ lịch qua thẻ xác nhận | AI đọc nhầm chữ "ok" không làm mất tiền |
| D7 | `talentId` lấy từ run, **không phải tham số công cụ** | AI không thể đọc/ghi dữ liệu Talent khác dù bị lừa |
| D8 | `sql_read` qua **bộ lọc SQL bằng parser của Postgres** + Supabase MCP chỉ đọc; token chỉ ở worker | Đọc linh hoạt mà không mở đường đọc dữ liệu người khác |
| D9 | Một Talent chỉ chạy **một lượt tại một thời điểm** (khóa Redis); tin gửi trong lúc chờ gộp vào lượt đang chờ | Không có hai câu trả lời chồng nhau, không ghi đè trạng thái |
| D10 | Hồ sơ, chỉ thị AI, từ cấm và mục tiêu **có hiệu lực ngay ở lượt kế tiếp** | BR-AI-17, BR-US15-02, OI-272 (chốt ở OI-311, 16/12/2026); phần đổi được gửi lại, trượt cache một phần |
| D11 | Tác vụ có biên rõ (tin tức, phân tích ảnh) gọi **Responses API một lần** với khuôn JSON strict | Rẻ, dễ kiểm, không cần vòng lặp agent |
| D12 | Prompt quản lý **trong code**, có số phiên bản; đổi prompt hay model thì transcript mở lại | Không dùng prompt lưu ở OpenAI (đang khai tử) |
| D13 | Không dùng vector hay RAG (tìm theo nghĩa) | Dữ liệu mỗi Talent nhỏ, gói ngữ cảnh + `sql_read` là đủ |

## Thuật ngữ

| Từ | Nghĩa |
|---|---|
| Lượt (turn), run | Một lần AI trả lời. Mỗi run là một dòng `app_private.ai_runs`, một job BullMQ (`jobId = runId`) |
| Gói ngữ cảnh (context pack) | Dữ liệu gửi cho model mỗi lượt: tin tức, chỉ thị, hồ sơ, mục tiêu, kết quả 7 ngày, từ cấm, trí nhớ, tin gần đây, việc đang dở, ảnh/video, giai đoạn, hướng dẫn |
| Transcript | Toàn bộ đầu vào và đầu ra của các lượt chat trong ngày, chỉ dài thêm, lưu ở Redis |
| Giai đoạn (`stage`) | Bước của bài đăng hôm nay (chưa chọn chủ đề, đã chọn, có bản nháp, đang báo giá video…), do code tính |
| Nút (`action`) | Việc Talent bấm trên thẻ, ví dụ `choose_theme`, `confirm_video`. Có danh sách cố định |
| Thẻ (`card`) | Khối giao diện dưới tin nhắn (danh sách chủ đề, bản nháp, báo giá video…). FE vẽ từ bản ghi |
| Hướng dẫn (`guide`) | Đoạn prompt cho việc hiện tại (`theme`, `draft`, `video`, `schedule`), code chọn theo giai đoạn |
| Chỉ thị AI (AI への指示) | Văn bản Manager viết cho AI, ba phạm vi: toàn bộ, theo danh mục, theo Talent; chia mục `## テーマ`, `## 下書き`, `## 動画`, `## 投稿時間`, `## 毎日の声かけ`, `## その他` (chủ đề, bản nháp, video, giờ đăng, lời nhắn mỗi ngày, khác) |
| Đề xuất (proposal) | Thẻ xác nhận cho việc khó quay lại (đặt lịch, huỷ lịch); chỉ chạy khi Talent bấm "có" |
| Sự kiện hội thoại | Tin nhắn hệ thống do code viết (video xong, đặt lịch xong, lỗi), không tốn lượt AI |

## Code mẫu

Code mẫu nằm ở repo BE, nhánh `demo-v1`, thư mục `src/ai-codex/` (tên cũ). Bộ tài liệu gọi thư mục là `src/ai-core/` và cờ bật là `ENABLE_AI_CORE`; code mẫu dùng `ENABLE_CODEX_CORE`. Phần chỉ dành cho demo (nút Start/Reset, sửa từ cấm từ phía Talent, chỉ phục vụ danh sách Talent thử, trả lời tiếng Việt) ghi riêng ở [API_DESIGN.md](API_DESIGN.md) §7 và [PROMPTS.md](PROMPTS.md) §8; bản thật không dựng các phần đó.

## Chỗ khác code mẫu

Tài liệu sửa các lỗi tìm thấy khi đối chiếu; những chỗ này **chưa chạy thật**, kiểm kỹ khi dựng:

| Chỗ | Code mẫu | Tài liệu |
|---|---|---|
| Chỉ mục run chat | Duy nhất trên `pending` **và** `running` → tin gửi lúc AI đang trả lời lỗi 500 | Chỉ `pending`, tạo run bằng `ON CONFLICT DO NOTHING` ([DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3) |
| Khóa Talent | Giành run rồi mới lấy khóa; bận thì trả run về `pending` | Lấy khóa trước, run giữ `pending` ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §4) |
| Xác nhận đề xuất | Đổi trạng thái không điều kiện, tách khỏi việc đặt lịch | `WHERE state='pending'`, cùng giao dịch ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §3.5) |
| Migration | 8 file SQL tay tạo bảng riêng, quyền `DELETE` cho nút Reset | Bảng đã có ở repo BE (`20261214000000_complete_db_schema`, theo `database-design/12`); thêm một migration sửa. Tên vài cột khác code mẫu: ảnh gốc video ở bảng `video_generation_inputs`, `provider_job_ref`, `failure_code`; thẻ xác nhận và bản nháp AI phải ghi `ai_run_id` ([DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3.3) |
| Câu an toàn khi dính từ cấm | Chỉ có tiếng Việt | Đề xuất tiếng Nhật, chờ duyệt ([PROMPTS.md](PROMPTS.md) §6) |

Giới hạn còn lại (chưa có bộ quét run/video treo…): [SECURITY_DESIGN.md](SECURITY_DESIGN.md) §8. Dòng prompt cũ đã biết: [PROMPTS.md](PROMPTS.md) §7.

## Việc còn mở

| Việc | Ai quyết | Mặc định cho tới khi có trả lời |
|---|---|---|
| Lưu nội dung hội thoại ở log giám sát lạm dụng của OpenAI tới 30 ngày, hay đăng ký ZDR (không lưu dữ liệu) | Khách | `store:false`, chưa đăng ký ZDR |
| Gửi trace kỹ thuật (không có nội dung) về OpenAI | Khách | Bật, không có nội dung |
| Model video: ảnh ngang phải ra video dọc; model đang dùng không có tham số tỉ lệ | Khách | `minimax/h3-max/image-to-video`, video theo tỉ lệ ảnh gốc |
| Số ảnh tối đa làm một video (確認62, mục cần xác nhận số 62) và nhiều ảnh thì một video dùng thế nào | Khách | Lưu 1–4 ảnh, chỉ gửi ảnh đầu cho fal.ai |
| Ảnh không hợp chủ đề: yêu cầu 4-4 bản 24/11 nói "làm lại theo chủ đề hợp ảnh"; code mẫu giữ chủ đề, mời gửi ảnh khác, Talent vẫn dùng thì viết theo ảnh | Khách | Theo code mẫu |
| Văn bản cố định (lỗi, sự kiện, nhãn nút) bằng tiếng Nhật | Khách/BA | Code mẫu đang dùng tiếng Việt cho demo |
| Bộ hẹn giờ thật (05:00 tin tức, khung sáng/trưa/tối) | Đội BE | Nút Start của demo |
