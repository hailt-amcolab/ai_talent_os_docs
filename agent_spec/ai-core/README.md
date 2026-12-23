# AI Core v1 — bộ tài liệu dựng lại

**Bản 2.0 · 16/12/2026.** AI Core là phần AI của AI育成OS (hệ thống nuôi dưỡng tài năng bằng AI): AIコーチ (huấn luyện viên AI, tên hiển thị "Momo") trò chuyện với từng Talent trong ứng dụng PWA (ứng dụng web cài lên màn hình chính), giúp chọn chủ đề, viết bài đăng SNS, làm video bằng AI và đặt lịch đăng. Bản v1 chạy trên **OpenAI API** (Agents SDK cho hội thoại, Responses API cho tác vụ một lần gọi), nằm trong repo BE (Hono + TypeScript, Prisma, Postgres của Supabase, Redis + BullMQ, Supabase Storage).

Bộ tài liệu này **tự đủ**: một agent chỉ cần đọc bộ này và repo BE là dựng lại được toàn bộ AI Core phía Talent; phía Manager đã có thiết kế, chưa có code: chat trên màn quản trị (M-17) và「試してみる」 (M-16) ở [MANAGER_DESIGN.md](MANAGER_DESIGN.md), ChatGPT qua `/mcp` ở [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §6. Mọi hành vi phía Talent ghi ở đây đã chạy thật trên code mẫu (16/12/2026, 5 Talent thử, xem [TEST_RUNBOOK.md](TEST_RUNBOOK.md) §4), trừ vài chỗ tài liệu cố ý sửa lỗi của code mẫu (mục "Chỗ khác code mẫu" bên dưới). Khi code và tài liệu khác nhau, sửa cho khớp rồi mới làm tiếp; không tự đoán.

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
| 11 | [BAO_CAO_PROMPT.md](BAO_CAO_PROMPT.md) | Cấu trúc prompt, dùng prompt nào khi nào, toàn văn 10 mục P-01 đến P-10 (P-01, P-03, P-10 đã ở BE `main`; còn lại là đề xuất, bản gốc ở `prompt-de-xuat/prompts.mjs`). Danh sách đang dùng: [CSV](DANH_SACH_PROMPT_DANG_DUNG.csv) |
| 12 | [PROMPT_HIEN_TAI.md](PROMPT_HIEN_TAI.md) | Prompt theo từng tầng, **bản đang dùng**: chép nguyên chữ từ code BE `9ae66c0` (`agent.talent@24+auto23`) và chỉ thị chung bản 3 trên dev, 23/12/2026 |
| 13 | [MANAGER_DESIGN.md](MANAGER_DESIGN.md) | AI phía Manager trên màn quản trị: chat M-17 và「試してみる」 ở M-16 (chưa có code) |
| 14 | [EVAL_DESIGN.md](EVAL_DESIGN.md) | Bộ đánh giá hội thoại của モモ: 42 ca, cách chấm, luật chặn khi đổi prompt hoặc model (đề xuất, chưa có code) |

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

**Chưa có code, ngoài bộ này:** phía Manager (trợ lý chat M-17 và ChatGPT qua `/mcp`: thiết kế ở [MANAGER_DESIGN.md](MANAGER_DESIGN.md) và mục "Phía Manager" bên dưới; duyệt bài), bộ hẹn giờ thật (code mẫu dùng nút Start), giờ đăng do AI chọn (code mẫu cố định 19:00), đăng thật qua Upload-Post, tự động đăng (自動投稿), đăng ngay, thử thách (チャレンジ). Bảng và cột đã chừa chỗ ở những nơi cần (xem [DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3).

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
| Chặn gửi tin | Không chặn `not_ready`, không giới hạn tần suất | `409 TALENT_NOT_READY`, `429 RATE_LIMITED` ([API_DESIGN.md](API_DESIGN.md) §2.2) |
| Hồ sơ, chỉ thị đổi giữa ngày | Giữ bản đầu ngày | Hiệu lực ở lượt kế tiếp (D10) |
| Hạn | Lượt chat 90 giây, video 900 giây | 30 giây, 600 giây (OI-311) |
| Giá video | Biến môi trường `VIDEO_UNIT_PRICE` | `system_settings.video_price_estimate` |
| Video về muộn, thông báo | Bỏ video về sau khi `failed`; không ghi `notifications` | [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §3.4 |
| Dùng lại video đã bỏ | Từ chối | Tạo thêm bài mới (BR-5-3-02, [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §3.4) |
| Nơi đăng, chủ đề hết hạn, đọc video theo id, phân trang ảnh, cờ đặt lịch, chặn lô trùng | Chưa có | [API_DESIGN.md](API_DESIGN.md) §4–§5, [FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §2, [DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3 |
| Prompt | `agent.talent@4` (tài liệu: `@5`, thêm luật từ chối nội dung người lớn/bạo lực, Dona #40646), thiếu 2 câu (chỉ thị hơn hồ sơ, không xóa trí nhớ trong chat); có thêm luật demo về sửa bản nháp và `NO_CHANGE` của `draft_revise` (17/12) chưa đưa vào tài liệu | `agent.talent@4` ([PROMPTS.md](PROMPTS.md) §2.1, §7) |

Giới hạn còn lại: [SECURITY_DESIGN.md](SECURITY_DESIGN.md) §8. Dòng prompt cũ đã biết: [PROMPTS.md](PROMPTS.md) §7.

## Phía Manager (thiết kế, chưa có code)

Bản 1.0, 23/12/2026 (thay bản 0.1 ngày 17/12), theo US-25, US-26 và góp ý của Dexxa Gate. Manager dùng AI qua hai đường (quyết định của người dùng, 17/12/2026):

| Đường | Tài liệu | Trạng thái |
|---|---|---|
| Màn quản trị: chat M-17「AIと会話して指示を入れる」 và nút「試してみる」 ở M-16 | [MANAGER_DESIGN.md](MANAGER_DESIGN.md) (thiết kế đầy đủ, đọc file này là đủ để bắt đầu), [PROMPTS.md](PROMPTS.md) §9–§11, [DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3.4, [TEST_RUNBOOK.md](TEST_RUNBOOK.md) §5 | Dựng được sau khi duyệt các mục ở [MANAGER_DESIGN.md](MANAGER_DESIGN.md) §13 |
| ChatGPT của Manager qua `/mcp` (MCP, giao thức cho ChatGPT gọi công cụ của hệ thống) | [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §6, [AI_CORE_ARCHITECTURE.md](AI_CORE_ARCHITECTURE.md) §10 | Làm sau, chờ V2 |

Ký hiệu nguồn:
- **[v0.6]**: 要件定義書 0.6版 (bản yêu cầu 0.6, 03/12/2026), bản Markdown chỉ đọc ở `ai-talent-os-docs/requirements/sources/customer-docs/requirements-definition-v0.6.md`.
- **[QA]**: `source_requiments/Q&A/AI-Talent-OS_Q&A表.xlsx`, sheet Q&A, bản đọc ngày 17/12, gồm No.1–163.
- **[TĐ]**: `source_requiments/開発進捗.xlsx` (tiến độ phát triển), sheet `Scope` (mã BR/AC của Dexxa) và `Schedule Phase 1`.
- **[BG]**: 御見積書 (báo giá), bản Markdown ở `ai-talent-os-docs/requirements/sources/estimate/`.

### Việc Manager được làm qua AI

Chỉ những việc dưới đây có nguồn cho phép làm qua AI. Mọi việc khác của Manager làm trên màn hình ([SECURITY_DESIGN.md](SECURITY_DESIGN.md) §10).

| # | Việc | M-17 | ChatGPT `/mcp` | Nguồn | Trạng thái nguồn |
|---|---|---|---|---|---|
| A1 | Hỏi chỉ thị AI (AIへの指示) đang dùng | Có | Có | [v0.6] M-17; 14-4; [TĐ] BR-2-6-03 | M-17: V1 bên dưới |
| A2 | Thêm hoặc sửa chỉ thị (全体 toàn bộ / カテゴリー danh mục / タレント từng talent) | Có: AI đưa bản nháp, Manager gửi「保存して」thì code mới lưu. **Không** bật tắt, quay về bản trước hay xóa: làm ở M-15/M-16 | Có, gồm bật tắt và quay về bản trước: Manager đồng ý trong ChatGPT thì ghi | [v0.6] M-17 ❷❸, 14-4; BR-AI-16, BR-AI-23; [QA] No.101; [BG] A4 | ChatGPT: CONFIRMED |
| A3 | Thông tin talent | Chỉ **ghi chú bổ sung** (lịch xuất hiện, sở thích, điều cần chú ý), lưu ở `talent_notes`. 5 ô hồ sơ và ngày sinh sửa ở M-08 | Đọc và sửa 5 ô (プロフィール, 方向性, 趣味・特技, 将来の目標, 口調) | M-17: BR-AI-27, [QA] No.92; `/mcp`: [v0.6] 14-4, [TĐ] BR-2-3-03/04, [BG] No.10 | CONFIRMED |
| A4 | Tạo và đặt lịch bài cho 事務所アカウント (tài khoản văn phòng); chuyển ảnh, video cho talent | Có: đặt lịch khi Manager gửi「予約して」. Sprint 4 chỉ lưu lịch, đăng thật ở Sprint 5 | **Không** | [v0.6] 15-6, M-17 ❺; BR-AI-22, BR-AI-23; [QA] No.152; [TĐ] BR-9-1-16 | CONFIRMED |
| A5 | Hỏi về tình hình của talent (follower, bài đăng, kết quả, hội thoại) | **Không** (BR-AI-20): AI chỉ tới màn của talent | Có (đọc) | BR-AI-20; `/mcp`: [QA] No.101, quyết định người dùng 13/12 | `/mcp` mâu thuẫn với [v0.6] §3-5, xem V2 |
| A6 | Viết bản nháp chỉ thị dài, từ tài liệu tham khảo | Có (A2), đọc được PDF, `.docx`, `.txt` | Có (A2) | [TĐ] BR-2-5-02; BR-AI-26 | Gộp vào A2 |

Không có nguồn, nên không làm qua AI: duyệt hoặc trả bài (承認・差し戻し), đổi trạng thái talent, dừng đăng, hủy lịch, mục tiêu follower, カテゴリー, cài đặt chung, từ cấm, quản lý Manager, thanh toán, tạo video, gửi tin cho talent, đăng bài thay talent thường ([TĐ] BR-4-5-08: chỉ tài khoản văn phòng). Muốn thêm việc nào phải hỏi khách trước.

Một việc AI khác của Manager, không phải chat: nút「試してみる」 (thử) ở M-16 ([v0.6] M-16 ❹; [TĐ] BR-2-5-05, AC-2-5-05), mô tả ở [MANAGER_DESIGN.md](MANAGER_DESIGN.md) §11.

### Việc còn mở phía Manager

| # | Việc | Nguồn | Cần ai |
|---|---|---|---|
| V1 | 2-6 (M-17) còn nhãn CR_CANDIDATE (ứng viên yêu cầu thay đổi) trong [TĐ] BR-2-6-*, trong khi [QA] No.101 Close xác nhận thuộc phạm vi, No.110 bảo làm theo 要件定義書, No.152 Close giao bài của tài khoản văn phòng cho M-17. Lịch [TĐ] S4–S7 không ghi M-17; S5 ghi「事務所アカウントでの投稿」, S6 ghi「ChatGPT 経由のタレント情報の登録」. Phải chốt sprint của M-17 | Dexxa OI-98, OI-261 | PM |
| V2 | [v0.6] §3-5 không cho xem thông tin cá nhân của talent chỉ qua chức năng kết nối, nhưng người dùng đã chốt `sql_read` chế độ `open` cho `/mcp` (13/12). Đã chặn cột cá nhân ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §6.2) và để cờ mặc định tắt. Vẫn cần khách đồng ý việc dữ liệu talent (cả người dưới 18 tuổi) vào tài khoản ChatGPT của Manager | Dexxa OI-263 (OPEN) | Khách, Tech Lead |
| V3 | Cách ghi 閲覧の記録 (nhật ký xem) khi AI đọc tổng hợp nhiều talent | OI-263 | Tech Lead |
| V4 | [TĐ] AC-2-3-04 "từ chối ghi vào talent ngoài phụ trách" là ASSUMED, ngược với BR-1-6-04 và BR-7-1-01 (một quyền, xem mọi talent). Thiết kế theo BR-1-6-04: chỉ từ chối talent không tồn tại; talent 利用終了 (đã dừng) thì từ chối ghi | [TĐ] | PM |
| V5 | Gói ChatGPT của khách (mốc ★6, hạn 18/12) chưa xác nhận là gói nào. Gói đó phải cho phép MCP tự thêm có ghi ([BG] A4) | [TĐ] Schedule | Khách |
| V6 | Có kiểm từ cấm trên nội dung chỉ thị không. [v0.6] M-15 chỉ nói luôn kiểm khi dùng chỉ thị, tức kiểm đầu ra | [v0.6] M-15 | PM |
| V7 | M-17 có được hỏi "tình hình talent" (A5) không. **Đã chốt: không** (BR-AI-20, Gate US-26 D-2) | `ai-talent-os-docs` | Xong |
| V8 | Đề xuất của Manager không hết hạn; `version` lệch lúc lưu thì hiện lại khác biệt và hỏi lại ([MANAGER_DESIGN.md](MANAGER_DESIGN.md) §7.1). Bị xóa nội dung sau 1 năm cùng với tin | `database-design/12` §5.4 | Không |
| V9 | Các mục chờ duyệt của US-25, US-26 | [MANAGER_DESIGN.md](MANAGER_DESIGN.md) §13 | Tech Lead, PM |

## Việc còn mở

| Việc | Ai quyết | Mặc định cho tới khi có trả lời |
|---|---|---|
| Báo khách (không cần trả lời): OpenAI giữ log giám sát lạm dụng tới 30 ngày, không xin ZDR. Trước khi mở cho Talent thật, kiểm tài khoản OpenAI của khách không bật chia sẻ dữ liệu | Người vận hành | `store:false`, trace không có nội dung ([SECURITY_DESIGN.md](SECURITY_DESIGN.md) §9) |
| Model video: khách duyệt 3 model (Kling O3, Kling 4.0, MiniMax H3; 16/12/2026) | Khách | Kling O3 Pro reference-to-video (rẻ nhất), 9:16, có tiếng |
| Số ảnh tối đa làm một video (確認62, mục cần xác nhận số 62) và nhiều ảnh thì một video dùng thế nào | Khách | Theo giới hạn của model (Kling O3 Pro: 4 ảnh), gửi hết cho fal.ai |
| Ảnh không hợp chủ đề: yêu cầu 4-4 bản 24/11 nói "làm lại theo chủ đề hợp ảnh"; code mẫu giữ chủ đề, mời gửi ảnh khác, Talent vẫn dùng thì viết theo ảnh | Khách | Theo code mẫu |
| Văn bản cố định (lỗi, sự kiện, nhãn nút) bằng tiếng Nhật | Khách/BA | Code mẫu đang dùng tiếng Việt cho demo |
| Các tầng chỉ thị: System → タレント → カテゴリー → 全体 → Base Coach, Base bị thay theo từng điểm ([PROMPTS.md](PROMPTS.md) §12) | Quản lý AMCOLAB, PM | Theo BR-AI-24: Base luôn áp dụng, chỉ thị được ưu tiên |
| Bộ hẹn giờ thật (05:00 tin tức, khung sáng/trưa/tối) | Đội BE | Nút Start của demo |
