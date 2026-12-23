# AI Core v1 — AI phía Manager trên màn quản trị

**Bản 1.0 · 23/12/2026 · chưa có code.** Tài liệu gốc để dựng hai phần AI của Manager:

- **M-17「AIと会話して指示を入れる」** (nói chuyện với AI để nhập chỉ thị; US-26, chức năng 2-6): §2–§9.
- **「試してみる」 ở M-16** (thử chỉ thị trước khi lưu; US-25, chức năng 2-5) và phần lưu chỉ thị mà M-17 dùng chung: §10–§11.

ChatGPT của Manager qua `/mcp` là phần khác: [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §6. Prompt: [PROMPTS.md](PROMPTS.md) §9–§10. SQL: [DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3.4. Thay toàn bộ thiết kế Manager bản 0.1 (17/12/2026).

Nguồn: `ai-talent-os-docs` commit `cf0e4f7` (`ba-specs/US-25…`, `US-26…`, `requirements/model/rules.md` BR-AI-16 đến BR-AI-27, bản mẫu `entama-m17-ai-chat-2026-12-18.html`), góp ý của Dexxa Gate trên Dona #41070, #41072 (22/12/2026).

**Nhãn:** không ghi gì = theo yêu cầu đã có. **[Chờ duyệt]** = chưa được chốt, xem §13. **[Khác US]** = cố ý khác bản thiết kế US-25/US-26, lý do ở §12.

## 1. Nguyên tắc

| # | Nguyên tắc | Vì sao |
|---|---|---|
| M1 | **AI không có đường ghi.** Công cụ của AI chỉ đọc hoặc soạn đề xuất. Lưu và đặt lịch do **code** làm khi Manager gửi đúng câu「保存して」/「予約して」 | AI hiểu sai chữ "ok", hoặc bị tài liệu chèn lệnh, cũng không làm đổi dữ liệu |
| M2 | **Đối tượng do code khóa theo hội thoại**, không phải tham số công cụ | Hội thoại của talent A không thể ghi vào talent B |
| M3 | **AI chỉ nhận dữ liệu của đúng hội thoại**: 30 tin gần nhất, tệp được phép, chỉ thị và ghi chú của đối tượng đó. Không hồ sơ, không số liệu, không hội thoại của talent, không `sql_read` | Quyết định D-2 của Gate. Ít dữ liệu cá nhân ra ngoài |
| M4 | **Mỗi hội thoại một lượt AI và một đề xuất đang chờ**, DB chặn bằng chỉ mục duy nhất | Không lưu nhầm bản nháp cũ |
| M5 | **Một hàm lưu chỉ thị duy nhất** cho M-16, M-17 và `/mcp` | Phiên bản, khóa, nhật ký không lệch nhau |
| M6 | **Thẻ do FE vẽ từ dòng đề xuất trong DB**, AI không viết chữ trên thẻ ngoài nội dung nháp | Thẻ cũ luôn hiện đúng trạng thái |

## 2. Phạm vi

| Đối tượng của hội thoại (`kind`) | Chỉ thị | Ghi chú bổ sung | Ảnh, video | Tài liệu tham khảo | Bài đăng |
|---|---|---|---|---|---|
| `shared`: 全体・カテゴリー (toàn bộ và danh mục) | Của 全体 và từng カテゴリー | — | Từ chối | Có | — |
| `talent`: từng talent | Của talent đó | Thêm, xem, sửa, xóa | Đưa vào「送ったもの」(đồ đã gửi) của talent | Có | — (talent tự làm trong app) |
| `office`: 事務所アカウント (tài khoản văn phòng) | Của tài khoản đó (cấp `talent`) | — | Để tạo bài | Có | Tạo 投稿案 (bản nháp bài) và lưu lịch |

**Không làm trong chat**, AI trả lời lịch sự và chỉ chỗ làm: xóa chỉ thị (OI-358), bật tắt 使う／使わない (dùng / không dùng), quay về bản trước (cả ba ở M-15/M-16); sửa ngày sinh; sửa 5 ô hồ sơ M-08; hỏi số liệu hay hội thoại của talent (BR-AI-20); tạo video AI; sửa hoặc hủy bài đã 予約済み (đã đặt lịch; OI-354); duyệt bài, trạng thái, mục tiêu, cài đặt, thanh toán.

チャレンジ (thử thách) được giao bằng cách viết nó thành chỉ thị (BR-AI-25). Không gửi thông báo cho talent trong mọi trường hợp (OI-357).

## 3. Quyền và nhật ký

- Mọi đường `/api/v1/admin/ai-chat/*` và `/api/v1/admin/ai-instructions*` qua `requireManager` (đã qua TOTP, còn hiệu lực). Chưa đăng nhập `401`; talent và tài khoản văn phòng `403`.
- `managerId` chỉ lấy từ phiên. Hội thoại, tin, run, tệp của Manager khác trả `404 NOT_FOUND`.
- Mọi Manager mở được mọi talent. Talent không phụ trách có nhãn「担当外」 (ngoài phụ trách). `status='ended'` (利用終了, đã ngừng) không có trong danh sách và bị từ chối khi gửi, tải tệp hay xác nhận: `409 ACTION_NOT_ALLOWED`.
- **Nhật ký xem (D-1 của Gate).** Mở hội thoại `talent`/`office` ghi `manager_view_logs` (`screen='SCR-M14-CHAT'`) và trả `viewId`. Trang tin cũ hơn và link xem tệp bắt buộc `viewId` còn trong 12 giờ, nếu không `409 VIEW_EXPIRED`. Hội thoại `shared` không có talent nên không cần. `assertConversationView` của BE đang cố định `SCR-M09`: thêm tham số mã màn.
- Gửi tin ở hội thoại `talent`/`office` cũng ghi một dòng `manager_view_logs`.
- Mỗi lần xác nhận ghi một dòng `activity_logs` với `metadata.channel='manager_chat'`. Không ghi nội dung chỉ thị, ghi chú, caption vào nhật ký hay log.

## 4. Hội thoại, tin, tệp

### 4.1. Hội thoại

- Một dòng `app_private.ai_conversations` (`kind='manager'`, `state='active'`) cho mỗi cặp (`manager_id`, `talent_id`); `talent_id NULL` là `shared`. Tạo khi có tin hoặc tệp đầu tiên, bằng `INSERT … ON CONFLICT DO NOTHING` rồi đọc lại. Không có nút "hội thoại mới".
- `target` trong API: `global` hoặc `talent:<uuid>` (tài khoản văn phòng cũng là `talent:<uuid>`; code lấy `kind` từ `talents.account_type`).
- **Danh sách bên cạnh**, theo thứ tự nhóm: 事務所アカウント → 担当のタレント (talent phụ trách) → 担当外 đã từng nói chuyện → 全体・カテゴリー. Ô tìm kiếm tìm trên mọi đối tượng. Mỗi dòng có tin cuối, giờ, và nhãn「予約前」 (chưa đặt lịch) khi đang có 投稿案 chờ (G-22).
- **Mở mặc định:** `?target=` trên URL; không có thì hội thoại có tin mới nhất; chưa có tin nào thì 全体・カテゴリー.

### 4.2. Tin

- `public.manager_ai_messages`: `sender` = `manager` | `ai`; `ai_run_id` chỉ có ở tin AI do run viết; `ui_blocks` cho thẻ. Không sửa.
- Tin Manager tối đa 2.000 ký tự; được để trống khi có tệp. Lưu nguyên văn, FE hiện dạng chữ, không dựng HTML.
- `ai_runs.input` chỉ giữ `{messageId}`. **Không** chép nội dung tin, tài liệu vào `ai_runs`, vì bảng đó không bị dọn theo hạn.

### 4.3. Tệp

Bảng `public.manager_chat_attachments`, file ở `manager-chat/<managerId>/<id>`. Tệp chỉ thành tư liệu của talent (`media_assets`) sau khi xác nhận.

| Loại | Nhận ở | Giới hạn mỗi tin |
|---|---|---|
| Ảnh JPEG/PNG/WebP/HEIC | `talent`, `office` | ≤ 10 MB mỗi ảnh |
| Video MP4/MOV/WebM | `talent`, `office` | ≤ 1 video, ≤ 100 MB |
| Tài liệu PDF, `.docx`, `.txt` (UTF-8, Shift_JIS) | Mọi hội thoại | ≤ 1 tệp, ≤ 10 MB (OI-361) |

Tổng ≤ 10 tệp. Vượt giới hạn thì từ chối cả lô.

**Luồng:** `POST /uploads` tạo dòng `uploading` và cấp địa chỉ tải → trình duyệt tải thẳng lên Storage (video dùng TUS) → `POST /uploads/{id}/complete` kiểm file thật rồi đặt `ready` hoặc `failed` (xóa file). Ảnh/video dùng lại bước chốt của tư liệu talent (kiểm chữ ký file, đổi HEIC, bỏ vị trí GPS), nhưng không tạo `media_assets` và không chạy `media_analysis`.

**Đọc tài liệu** (trong `complete`, ngoài giao dịch) **[Chờ duyệt G-9]**: `unpdf` cho PDF, `fflate` cho `.docx`. Chạy trong một `worker_threads` riêng, hủy sau 20 giây, bộ nhớ ≤ 256 MB, mỗi tiến trình một tệp một lúc. PDF ≤ 100 trang; `.docx` ≤ 1.000 mục, giải nén ≤ 50 MB (đếm khi giải nén, không tin số trong tiêu đề zip). Chữ lấy được lưu ở `extracted_text`, tối đa 30.000 ký tự; dài hơn thì cắt và đặt `is_text_truncated`.

Từ chối trả `422 INPUT_INVALID` kèm `reason`; FE hiện `ERR.UPLOAD.TOO_LARGE` với lý do tương ứng:

| `reason` | Khi nào |
|---|---|
| `UNSUPPORTED_TYPE` | Sai định dạng, gồm `.doc` cũ; ảnh/video ở `shared`; đuôi không khớp nội dung |
| `TOO_LARGE` | Quá dung lượng, quá 100 trang, quá giới hạn giải nén |
| `TOO_MANY` | Hai tài liệu, hai video, hơn 10 tệp (G-21) |
| `UNREADABLE` | 0 byte, hỏng, quá 20 giây |
| `PASSWORD_PROTECTED` | PDF có mật khẩu; `.docx` có đầu file OLE |
| `NO_TEXT` | Không có chữ (PDF scan) |

## 5. Gửi tin: cổng xác nhận và lượt AI

### 5.1. `POST /messages`, theo đúng thứ tự

1. Kiểm `Idempotency-Key`, giới hạn 30 tin/phút mỗi Manager.
2. Mở giao dịch, khóa Manager đang gọi rồi dòng hội thoại (`FOR UPDATE`). Đối tượng `ended` → từ chối.
3. Hội thoại có run `pending`/`running` → `409 CHAT_BUSY`, **kể cả câu xác nhận**: AI có thể đang soạn bản mới, xác nhận lúc này sẽ lưu bản cũ. **[Khác US]**
4. Tệp kèm theo phải `ready`, cùng Manager và hội thoại, `message_id` còn trống.
5. Lưu tin Manager, gắn tệp (`message_id`, `position`).
6. So **câu cố định** (§5.2). Trúng thì code xử lý, lưu tin AI, trả `{messageId, reply}`; không gọi OpenAI. Câu xác nhận có chép tệp thì theo §7.1: chép **trước** khi mở giao dịch này.
7. Không trúng: tạo run `manager_chat`, commit, đẩy job vào `agent-interactive`, trả `{messageId, runId}`.

### 5.2. Câu cố định

Chuẩn hóa trước khi so: NFKC, bỏ khoảng trắng hai đầu, bỏ `。` `！` `!` ở cuối.

| Tin | Điều kiện | Code làm |
|---|---|---|
| `保存して` có kèm ảnh/video (không có tài liệu) | `talent` | Lưu ngay các tệp của tin này vào「送ったもの」(AC-2-6-07). Đề xuất đang chờ giữ nguyên |
| `保存して`, không tệp | Đề xuất chờ là chỉ thị, ghi chú, ảnh/video | Xác nhận (§7) |
| | Đề xuất chờ là 投稿案 | Trả câu nhắc dùng「予約して」 |
| | Không có đề xuất chờ | 「保存対象がありません。」 |
| `予約して`, không tệp | Đề xuất chờ là 投稿案 | Xác nhận (§7) |
| | Đề xuất chờ loại khác / không có | Trả câu nhắc dùng「保存して」/「予約対象がありません。」 |
| `やめる` | — | Đề xuất chờ → `rejected`, trả「わかりました。保存しません。」(投稿案:「この投稿は予約しません。」) |
| **Bắt đầu bằng** `やめる` rồi tới `。 、 ！ ? ,` hoặc khoảng trắng, còn chữ phía sau (ví dụ「やめる。もう少し様子を見る」) | — | Đề xuất chờ → `rejected` **trước**, rồi vẫn tạo run để AI trả lời phần còn lại (G-11) |
| `今使っている指示を教えて`, `今使っている全体の指示を教えて` (chữ của nút「今の指示を見る」) | — | Code liệt kê chỉ thị từ DB, kèm thẻ `instruction_link` (§8.1). Thử thật: để AI trả lời thì có lượt bỏ sót chỉ thị đang tắt |

「はい」「OK」「保存してください」 không phải câu cố định: đi vào AI, và prompt dặn AI nhắc Manager gửi「保存して」hoặc bấm nút. Nút nhanh gửi đúng chữ của nút nên luôn trúng bảng trên.

### 5.3. Một lượt AI (`kind='manager_chat'`)

1. Worker giành run như [AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §4, không cần khóa Redis: chỉ mục duy nhất theo hội thoại đã bảo đảm một lượt. `prompt_version` = `agent.manager@2`.
2. Dựng đầu vào (§5.4), gọi `runTurn` với `MANAGER_PROMPT`, công cụ theo `kind` (§6), `effort:'low'`, `verbosity:'low'`, `store:false`, tối đa 6 vòng, hạn 30 giây như chat Talent.
3. Công cụ `*_propose` **chỉ kiểm và giữ một bản nháp trong bộ nhớ của run**, chưa ghi DB. Gọi lại cho cùng đối tượng thì bản sau thay bản trước; cho đối tượng hay loại khác thì `ONE_AT_A_TIME` (§6.2). **[Khác US]**
4. Lọc bí mật như chat Talent. Không lọc từ cấm: từ cấm kiểm ở đầu ra cho talent và khi đăng bài. Thay `؟` (dấu hỏi Ả Rập) bằng `？` trong câu trả lời và trong bản nháp: model gõ nhầm ở 7–10% lượt thử.
5. Tin của lượt có tài liệu bị cắt → code thêm vào cuối câu trả lời câu ở §9, không trông vào AI.
6. Kết thúc, trong **một giao dịch**: có bản nháp → đề xuất chờ cũ thành `rejected`, thêm đề xuất mới `pending` (`actor_kind='manager'`, `conversation_id`, `ai_run_id`, `expires_at NULL`); lưu tin AI với `ui_blocks`; run `succeeded`. Phát `completed {messageId}`.
7. Lượt kết thúc mà đề xuất **cũ** vẫn đang chờ (AI chỉ trả lời câu hỏi) → tin AI kèm lại thẻ của đề xuất đó, để nút「保存して」luôn nằm ở tin cuối.

Nhờ bước 3 và 6, lượt bị lỗi giữa chừng không để lại đề xuất mà Manager chưa nhìn thấy.

**Lỗi:** run `failed`, phát `failed {code}`, FE hiện `ERR.AI.UNAVAILABLE` ở tin vừa gửi với nút「もう一度送る」(gửi lại) → `POST /messages/{id}/retry` tạo run mới cho **đúng tin đó**. Không thêm tin, không chuyển tệp (G-20). **[Khác US]** Chỉ cho tin Manager cuối cùng, có run gần nhất `failed`; khác đi thì `409 ACTION_NOT_ALLOWED`. Bộ quét ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §4) xử lý run `manager_chat` mồ côi giống run chat, nhưng không ghi tin lỗi: FE đọc `lastRun`.

### 5.4. Dữ liệu gửi cho AI (danh sách đóng, G-13)

Mục `system` = `MANAGER_PROMPT`; rồi tối đa 30 tin gần nhất của **hội thoại này** thành mục `user`/`assistant` (chỉ chữ; tin có tệp thêm dòng `［添付: 写真2枚・動画1本］`); mục `user` cuối gồm các khối dưới đây và tin mới. Mọi chữ đi qua `escapeData`.

| Khối | Có ở | Nội dung |
|---|---|---|
| `<target kind name/>` | Mọi | `shared` \| `talent` \| `office` và tên hiển thị |
| `<data name="instructions">` | Mọi | `talent`, `office`: chỉ thị của đối tượng → của các カテゴリー của họ → của 全体. `shared`: chỉ của 全体. Mỗi cái `<instruction scope name enabled>…</instruction>`, **gồm cả bản đang tắt**. Không bao giờ có nền ẩn |
| `<data name="categories">` | `shared` | `- id=… モデル（8人） 指示: あり・使う` |
| `<data name="notes">` | `talent` | `- id=… <nội dung>` |
| `<data name="pending_proposal">` | Mọi | Loại và nội dung đề xuất đang chờ, hoặc `（なし）` |
| `<data name="attachments">` | `talent`, `office` | Tệp sẽ được dùng theo §6.3. Video ghi `（中身は見えない）` |
| `<document name truncated>` | Mọi | Chữ của tài liệu **mới nhất** trong 30 tin, gửi lại ở mọi lượt sau đó để sửa nhiều vòng |
| Ảnh | Chỉ `office` | Các ảnh ở §6.3, thu nhỏ cạnh dài 1.024 px, không có vị trí **[Chờ duyệt G-8]**. Video không gửi. Ở `talent`, AI không cần xem ảnh nên **không gửi** |
| `<session>` | Mọi | Ngày giờ JST |
| `<manager_message>` | Mọi | Tin mới |

`MANAGER_PROMPT` không chứa `BASE_GUIDE` hay prompt Talent, nên nền ẩn (BR-AI-24) không thể lộ dù AI bị lừa.

## 6. Công cụ của AI

Khuôn JSON strict: `MANAGER_TOOLS` trong [prompt-de-xuat/prompts.mjs](prompt-de-xuat/prompts.mjs), chép ở [PROMPTS.md](PROMPTS.md) §9.2. Worker chỉ đưa công cụ của đúng `kind`; kiểm lại đối tượng khi chạy.

### 6.1. Danh sách

| Công cụ | `kind` | Vào | Trả về khi được |
|---|---|---|---|
| `instruction_read` | `shared` | `{categoryId}` | `{ok, enabled, content}` (chỉ đọc) |
| `instruction_propose` | `shared` | `{scope, categoryId, content, changeSummary}` | `{ok, isNew, enabled, length}` |
| `instruction_propose` | `talent`, `office` | `{content, changeSummary}` | như trên |
| `note_propose` | `talent` | `{action: add\|update\|delete, noteId, content}` | `{ok}` |
| `media_save_propose` | `talent` | `{}` | `{ok, photos, videos}` |
| `office_post_propose` | `office` | `{caption, hashtags, scheduledAt}` | `{ok, scheduledAt, destinations}` |

### 6.2. Code kiểm gì

| Lỗi trả cho AI | Khi nào |
|---|---|
| `TOO_LONG {length, max}` | Chỉ thị hoặc ghi chú > 1.000 ký tự (đếm theo điểm mã, sau khi đổi `\r\n` thành `\n`) |
| `EMPTY` | Nội dung rỗng |
| `NO_CHANGE` | Chỉ thị trùng từng byte với bản đang lưu |
| `ONE_AT_A_TIME` | Lượt này đã có bản nháp cho đối tượng hoặc loại khác. AI phải nói phần còn lại làm sau. Thử thật: nhờ hai việc trong một câu thì có lượt AI soạn cả hai, và bản đầu sẽ mất |
| `READ_FIRST {enabled, content}` | カテゴリー đã có chỉ thị mà lượt này AI chưa gọi `instruction_read` và đề xuất chờ không phải của カテゴリー đó. Trả luôn bản hiện tại để AI làm lại. Thử thật: thiếu luật này, có lượt AI **viết đè mất chỉ thị cũ** |
| `TARGET_UNCLEAR` | Ở `shared`, các tin Manager kể từ lần xác nhận/hủy gần nhất (tối đa 5 tin, gồm tin này) không nêu đối tượng: `global` cần một trong `全体, すべて, 全て, 全員, 全タレント, みんな, 共通`; `category` cần tên カテゴリー đó. Bỏ qua khi đề xuất chờ đã cùng đối tượng. Thử thật: chỉ dặn trong prompt thì sai 4/4 khi 全体 đã có chỉ thị gần giống (AC-2-6-18) |
| `CATEGORY_NOT_FOUND`, `NOTE_NOT_FOUND` | Mã không có, hoặc ghi chú không thuộc talent của hội thoại |
| `NOTE_LIMIT` | Talent đã có 30 ghi chú (số đề xuất, để ngữ cảnh AIコーチ không phình) |
| `NO_MEDIA`, `MEDIA_EXPIRED` | Không có tệp dùng được theo §6.3 / tệp đã bị dọn |
| `TIME_INVALID` | `scheduledAt` sai khuôn hoặc không phải ngày có thật |
| `CAPTION_LIMIT` | Vượt giới hạn chữ, hashtag của bản nháp bài (dùng lại `draft-limits.ts`) |

`scheduledAt = null`: giữ giờ của 投稿案 đang chờ; chưa có thì 19:00 kế tiếp (JST). Giờ đã qua vẫn nhận ở Sprint 4 (AC-2-6-28).

### 6.3. Tệp nào được dùng

Code chọn, AI không truyền mã tệp: **mọi ảnh/video của tin Manager mới nhất có ảnh/video**, trong 30 tin gần nhất, `state='ready'`, `saved_media_asset_id IS NULL`. Đề xuất lưu danh sách mã tệp; thẻ hiện ảnh nhỏ để Manager thấy đúng tệp nào sẽ dùng.

### 6.4. `patch` của đề xuất

| `command_type` | `target_type` / `target_id` | `base_version` | `patch` |
|---|---|---|---|
| `ai_instruction.write` | `ai_instruction` / `global`, `category:<id>`, `talent:<id>` | `version` hiện tại, NULL khi chưa có | `{content, changeSummary}` |
| `talent_note.write` | `talent_note` / mã ghi chú (cấp sẵn khi thêm mới) | `version`, NULL khi thêm | `{action, content}` |
| `talent_media.save` | `talent` / mã talent | NULL | `{attachmentIds}` |
| `office_post.create` | `post` / mã bài cấp sẵn | NULL | `{caption, hashtags, scheduledAt, attachmentIds}` |

`payload_hash` = sha256 của `patch`.

## 7. Xác nhận đề xuất

### 7.1. Các bước

1. **Trước giao dịch:** đọc đề xuất chờ; ghi file mới (chỉ thị) hoặc chép tệp (ảnh, video) trong Storage. Chép bằng lệnh `copy` của Storage trong cùng bucket, không tải về server: thêm `MediaStorage.copy(from, to)`, **chưa chạy thật** với video 100 MB.
2. **Một giao dịch**, khóa theo thứ tự: Manager đang gọi → hội thoại → đề xuất `FOR UPDATE` → đối tượng (`talents`/`categories`) → `LockSpace.AiInstruction`. Kiểm đề xuất vẫn `pending` và vẫn là dòng đã đọc ở bước 1, đối tượng chưa `ended`; ghi nghiệp vụ (§7.2); đề xuất → `confirmed` với `decided_*`; `activity_logs`; tin AI trả lời.
3. Giao dịch lỗi → xóa file vừa tạo ở bước 1. Đề xuất vẫn `pending`; tin Manager và câu báo lỗi lưu ở một giao dịch riêng.

Bấm đúp: lần hai thấy đề xuất đã `confirmed` nên trả「保存対象がありません。」. Khóa dòng và trạng thái là đủ, không cần thêm `domain_operations`. **[Khác US]**

| Kết quả | Đề xuất | Trả lời |
|---|---|---|
| Được | `confirmed` | Câu ở §9 |
| Lỗi tạm thời (Storage, DB) | Giữ `pending` | `ERR.INSTR.CHAT_SAVE_FAILED`, kèm lại thẻ |
| `version` đã đổi (người khác vừa sửa) | Giữ `pending`, đặt `base_version` = bản mới, `changeSummary` = NULL | Báo vừa có người sửa, kèm lại thẻ với phần khác so với **bản mới**. Lần「保存して」sau mới ghi đè;「やめる」thì bỏ |
| Ghi chú đã bị xóa, tệp đã bị dọn, カテゴリー không còn | `rejected` | Báo lý do, mời làm lại |

### 7.2. Ghi gì

- **`ai_instruction.write`**: gọi hàm lưu chung (§10.2) với `channel='manager_chat'`. Bản mới 使う; bản cũ **giữ nguyên** 使う／使わない, đang tắt thì câu trả lời nói rõ (OI-352).
- **`talent_note.write`**: thêm, sửa, xóa một dòng `public.talent_notes`. Sửa, xóa theo `version`. `activity_logs`: `talent_note.create|update|delete`, `target_id` = mã ghi chú, không có nội dung.
- **`talent_media.save`**: chép sang `talents/<talentId>/<mã mới>`; thêm `media_assets` (`source='upload'`, `state='ready'`); đặt `saved_media_asset_id`; tạo run `media_analysis`. Không bài nháp, không thông báo. Đường "gửi ảnh kèm「保存して」" dùng cùng hàm, không có đề xuất, và khóa các dòng tệp `FOR UPDATE` với điều kiện `saved_media_asset_id IS NULL`.
- **`office_post.create`**: chép tệp như trên sang kho của tài khoản văn phòng; thêm `posts` (`id` = `target_id`, `origin='manager_chat'`, `content_type='video'` nếu có video, còn lại `photo`), `post_revisions` (`author='ai'`, `ai_run_id`), `post_media` theo thứ tự tệp; rồi `status='scheduled'`, `scheduled_at`, `adopted_at`. Nơi đăng: ảnh → Instagram, TikTok; có video → thêm YouTube. **Không** tạo `post_deliveries`, không kiểm từ cấm ở Sprint 4: việc đăng thật và kiểm từ cấm trước khi đăng thuộc Sprint 5 (OI-345).

### 7.3. AIコーチ dùng gì sau khi lưu

- Chỉ thị: có hiệu lực ở lượt chat kế tiếp của talent (D10, BR-AI-17), nhờ gói ngữ cảnh đọc lại mỗi lượt.
- Ghi chú: thêm phần ngày `notes` vào gói ngữ cảnh ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §6), chỉ ghi chú của đúng talent, dạng **dữ liệu**, không phải chỉ thị.

## 8. API

Quy ước chung ở [API_DESIGN.md](API_DESIGN.md) §1. Thân request zod `.strict()`, mọi trả lời `Cache-Control: no-store`. Tiền tố `/api/v1/admin/ai-chat`.

| Đường | Vào | Ra |
|---|---|---|
| `GET /targets` | — | `items[{target, kind, name, isAssignedToMe, lastMessage, lastMessageAt, hasPendingPost}]`; `lastMessage` ≤ 80 ký tự, NULL khi chưa nói chuyện |
| `GET /messages` | `target`, `before?`, `viewId?` | `{items[], nextBefore, viewId, lastRun}`; 30 tin mỗi trang |
| `POST /messages` + `Idempotency-Key` | `{target, text, attachmentIds[]}` | `{messageId, runId}` hoặc `{messageId, reply}` (`reply` cùng khuôn với một `items[]`) |
| `POST /messages/{id}/retry` | — | `{messageId, runId}` |
| `GET /runs/{runId}/stream` | — | SSE, cùng sự kiện với chat Talent ([API_DESIGN.md](API_DESIGN.md) §3) |
| `GET /attachments/{id}/url` | `viewId` (trừ `shared`) | `{url, expiresAt}`, ký 300 giây |
| `POST /uploads` | `{target, files[{fileName, mimeType, sizeBytes}]}` | `items[{id, upload}]` |
| `POST /uploads/{id}/complete` | — | `{id, kind, state}`; gọi lại trên dòng `ready` trả cùng kết quả |
| `DELETE /uploads/{id}` | — | `204`; chỉ tệp chưa gửi |

`items[]`: `{id, sender, body, createdAt, attachments[{id, kind, fileName, sizeBytes, expired}], uiBlocks[]}`. `lastRun`: `{id, state, messageId}` hoặc NULL, để tải lại trang vẫn nối tiếp SSE hoặc hiện nút gửi lại.

Lỗi: `404 NOT_FOUND`; `409 CHAT_BUSY`, `ACTION_NOT_ALLOWED`, `VIEW_EXPIRED`, `UPLOAD_NOT_COMPLETED`, `IDEMPOTENCY_KEY_REUSED`; `422 INPUT_INVALID {reason?}`; `429 RATE_LIMITED`; `503 STORAGE_UNAVAILABLE`.

### 8.1. `uiBlocks` (G-14, G-15)

DB lưu phần không có `data`. API ghép `data` và `state` từ dòng đề xuất lúc đọc.

```ts
type UiBlock =
  | { type: 'proposal'; proposalId: string; kind: 'instruction' | 'note' | 'media' | 'office_post';
      state: 'pending' | 'confirmed' | 'rejected' | 'expired';
      data: InstructionData | NoteData | MediaData | OfficePostData | null;   // null khi expired
      quickReplies: string[] }                       // chữ của nút cũng là chữ được gửi
  | { type: 'instruction_link'; scope: 'global' | 'category' | 'talent'; categoryId: string | null; talentId: string | null };

type InstructionData = { targetLabel: string; isNew: boolean; isEnabled: boolean; content: string;
  changeSummary: string | null; diff: { op: 'same' | 'add' | 'del'; text: string }[] };  // diff theo dòng, code tính so với bản đang lưu
type NoteData = { action: 'add' | 'update' | 'delete'; before: string | null; content: string | null };
type MediaData = { talentName: string; photos: number; videos: number; attachmentIds: string[] };
type OfficePostData = { accountName: string; caption: string; hashtags: string[]; scheduledAt: string;
  platforms: ('instagram' | 'tiktok' | 'youtube')[]; attachmentIds: string[] };
```

`diff` của đề xuất đã `confirmed`/`rejected` là mảng rỗng (bản đang lưu đã đổi nên so lại không còn nghĩa).

| Thẻ | `quickReplies` |
|---|---|
| `instruction` | `保存して`, `文章を短くして`, `やめる` |
| `note`, `media` | `保存して`, `やめる` |
| `office_post` | `予約して`, `文章を短くして`, `時間を21:00にして`, `やめる` |

`instruction_link` phát sau khi lưu chỉ thị và ở câu trả lời「今の指示を見る」; mở M-15 đã lọc theo đối tượng, qua tham số URL `/admin/ai-instructions?scope=…&categoryId=…|talentId=…` (M-15 phải đọc được các tham số này).

### 8.2. Việc của FE

- Nút nhanh chỉ bấm được ở **tin cuối**, khi thẻ còn `pending` và không có lượt đang chạy. Thẻ cũ chỉ để xem, có nhãn 予約前 / 予約済み / 予約しない (chỉ thị, ghi chú, ảnh: 保存前 / 保存済み / 保存しない).
- Component nút nhanh có sẵn là `QuickReplyRow` (`features/talent/chat/chat-quick-replies.tsx`) (G-19).
- Khóa nút gửi khi đang tải tệp, đang gửi, đang chờ AI; Enter khi đang gõ IME không gửi. Lỗi khi gửi (mạng) giữ chữ và tệp, dùng lại `Idempotency-Key`.
- Tệp `expired`: hiện「保存期間が終了しました」. `409 VIEW_EXPIRED`: tải lại hội thoại như mới mở.
- Cảnh báo thời hạn `MSG.M17.RETENTION` luôn hiện trong khung chat.

**Lời chào và nút ví dụ** khi mở hội thoại (FE hiện, không lưu thành tin; chữ theo bản mẫu 18/12):

| `kind` | Lời chào | Nút → việc |
|---|---|---|
| `office` | 「{名}」の会話です。📎 で写真・動画を付けて投稿を頼むと、投稿案を作って、確かめてから予約します。投稿の方針などの指示も伝えられます。 | 写真・動画で投稿する → **mở chọn tệp**, rồi điền「これを使って明日の夜に投稿して」(G-16) · 指示を伝える → điền「投稿の文章は短めにして」· 今の指示を見る → gửi ngay |
| `talent` | 「{名}」さんの会話です。伝えたことは、{名}さんの指示として保存します。📎 で写真・動画を付けると、{名}さんの投稿に使う素材として渡せます。 | 写真・動画を渡す → **mở chọn tệp**, rồi điền「撮影のオフショットです。投稿に使って」· 指示を伝える → điền「ダンスの話題を、テーマの候補に多めに入れて」· 今の指示を見る → gửi ngay |
| `shared` | 全体・カテゴリーの指示の会話です。すべてのタレント、またはカテゴリーごとの指示を伝えられます。 | 全体の指示を伝える → điền「**全体の指示で、**毎日の声かけの口調を、もう少しやわらかくして」· カテゴリーの指示を伝える → điền「モデルのテーマの候補に、季節のコーデを入れて」(thay "モデル" bằng カテゴリー đầu tiên có thật) · 今の指示を見る → gửi ngay |

Câu ví dụ của 全体 thêm「全体の指示で、」so với bản mẫu: không có nó thì luật `TARGET_UNCLEAR` (AC-2-6-18) sẽ hỏi lại chính câu ví dụ.

## 9. Câu cố định do code trả lời

**[Chờ duyệt]** câu chữ, vì chưa có trong danh mục `MSG.*` ngoài các mã đã ghi.

| Khi | Câu |
|---|---|
| Lưu chỉ thị (`MSG.M17.SAVE_EFFECTIVE`) | 保存しました。「{対象}の指示」を更新しました。次の会話から使います。 |
| … mà chỉ thị đang tắt, thay câu cuối bằng | この指示は今「使わない」になっているため、まだ使われません。使うときは、AIへの指示の画面で「使う」に変えてください。 |
| Lưu ghi chú: thêm・sửa / xóa | 補足の情報を保存しました。次の会話から、モモが参考にします。 / 補足の情報を削除しました。 |
| Lưu ảnh, video | 保存しました。写真 {n}枚・動画 {m}本 を、{名}さんの「送ったもの」に入れました。 |
| Lưu lịch bài | 「{名}」の投稿を、{M/D HH:MM} に予約しました。この会話では、予約の変更と取り消しはできません。 |
| Không có gì để lưu / đặt lịch | 保存対象がありません。 / 予約対象がありません。 |
| Dùng nhầm câu | この投稿案は「予約して」と送ると予約します。 / この内容は「保存して」と送ると保存します。 |
| `ERR.INSTR.CHAT_SAVE_FAILED` | 保存できませんでした。内容は残っています。もう一度「保存して」と送ってください。 (投稿案: 予約できませんでした…「予約して」) |
| Người khác vừa sửa | ほかのマネージャーが、先にこの内容を変えました。違いを確かめて、このまま上書きするときは「保存して」と送ってください。 |
| Tài liệu bị cắt | 資料が長いため、最初の30,000文字だけを読みました。 |
| `MSG.M17.RETENTION` | 会話の文章は1年、写真・動画・資料は3か月で自動的に消えます。 |

## 10. Chỉ thị (M-15, M-16): phần AI Core cần

Màn hình và toàn bộ API danh sách do US-25 làm (`/api/v1/admin/ai-instructions*`). Mục này chốt phần AI Core và M-17 phụ thuộc vào.

### 10.1. Nền ẩn và thứ tự ưu tiên

- Thứ tự gửi cho AIコーチ: タレント → カテゴリー (theo `sort_order`) → 全体 → nền ẩn. Chỉ lấy `is_enabled`.
- Nền ẩn luôn được gửi, kể cả khi đã có chỉ thị 全体. Chỉ thị thay nền ẩn theo từng điểm, không tắt cả nền. Nội dung từng tầng và câu chữ cần sửa: [PROMPTS.md](PROMPTS.md) §12 (đề xuất, chờ duyệt).
- **Nền ẩn (BR-AI-24) chỉ nằm trong code**: `BASE_GUIDE` ở `src/ai-core/prompts.ts`, đã nối vào cuối prompt Talent từ `agent.talent@15`. Không thêm `scope='base'` vào DB. **[Khác US]** **[Chờ duyệt G-1]** Lý do: hai bản nền (một trong prompt, một trong DB) sẽ lệch nhau, và mọi API phải nhớ giấu dòng `base`.
- Dòng `global` do lệnh nạp Sprint 3 tạo (`storage_path` bắt đầu `ai-instructions/global/`) phải xóa để M-15 mở ra trống (AC-2-5-01). Đây là **xóa dữ liệu trên DB dùng chung**: chỉ chạy sau khi G-1 được duyệt, không nằm trong SQL ở [DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3.4. Bỏ luôn lệnh `seed-ai-instructions`. Hệ quả: mất câu "không dùng kính ngữ" của bản nạp, giọng mặc định trở về 口調 (giọng nói) trong hồ sơ, hoặc 親しみやすい丁寧語 (lịch sự, gần gũi).

### 10.2. Hàm lưu chung

```ts
saveInstruction(deps, {
  actor: { managerId },
  target: { scope: 'global' } | { scope: 'category'; categoryId } | { scope: 'talent'; talentId },
  content: string,
  expectedVersion: string | null,            // null = đối tượng chưa có chỉ thị
  channel: 'admin_ui' | 'manager_chat' | 'manager_mcp',
  inTransaction?: (tx, saved) => Promise<void>,   // M-17: xác nhận đề xuất và lưu tin trong cùng giao dịch
}): Promise<{ instructionId, version, isEnabled, changed }>
```

- Chuẩn hóa: `\r\n` → `\n`; từ chối `\0`, nửa cặp surrogate, rỗng sau khi cắt trắng, > 1.000 điểm mã.
- File mới, không ghi đè: `ai-instructions/items/<id>/v<N>-<uuid>.md`, `text/markdown; charset=utf-8` (`MediaStorage.create` đang luôn ghi JSON: thêm tham số `contentType`, G-6 của US-25). Tạo trước giao dịch, lỗi thì xóa.
- Mỗi đối tượng một dòng. `expectedVersion` lệch → `VERSION_CONFLICT`. Trùng từng byte → `changed:false`, không tạo phiên bản; `inTransaction` vẫn chạy.
- Tạo mới 使う; sửa giữ nguyên. Talent `ended` → `INSTRUCTION_TARGET_ENDED`.
- `activity_logs`: `ai_instruction.create|update` với `{version, storage_path, previous_version, previous_storage_path, channel}`. Lịch sử và「前の版に戻す」(quay về bản trước) đọc từ đây, không có bảng lịch sử riêng.
- Xóa カテゴリー thì xóa luôn chỉ thị của nó trong cùng giao dịch (OI-353); đề xuất chờ nhắm vào カテゴリー đó sẽ ra lỗi "đối tượng không còn" lúc xác nhận.

## 11. 「試してみる」 ở M-16

Một lần gọi AI, không lưu, không gửi cho talent (AC-2-5-06, OI-341, OI-362).

`POST /api/v1/admin/ai-instructions/test` `{scope, categoryId?, talentId?, testTalentId, content}` → `{testTalentId, testTalentName, reply, sampleDraft}`.

1. Kiểm như §10.2. `scope='talent'` thì `testTalentId` phải trùng `talentId`. Talent `ended` → `409 INSTRUCTION_TARGET_ENDED`.
2. Giao dịch 1: ghi `manager_view_logs` (`screen='SCR-M15'`) và tạo `ai_runs` (`kind='instruction_test'`, `manager_id`, `talent_id NULL`, `state='running'`, **có `lease_token` và `lease_until = now() + hạn AI + 30 giây`**: CHECK của bảng bắt buộc, G-5 của US-25). Đang có lượt khác của Manager này → chỉ mục duy nhất báo → `409 CHAT_BUSY`.
3. Ngoài giao dịch: dựng gói ngữ cảnh của talent được chọn (`packParts` với `instructionOverride`). **Nội dung đang soạn thay cho bản đã lưu ở đúng cấp, và luôn có mặt** kể cả khi đối tượng chưa có dòng nào, dòng đang tắt, hoặc talent không thuộc カテゴリー đó (G-7 của US-25), với `trial="true"`. Các chỉ thị khác đang bật giữ nguyên. Bỏ các phần `recent_messages`, `pending`, `media`, `flow`.
4. `runTurn` với prompt Talent, không công cụ, `store:false`, khối `<task kind="instruction_test">` = `INSTRUCTION_TEST_TASK`, khuôn `INSTRUCTION_TEST_SCHEMA` `{greeting, themes[3], draft{caption, hashtags}}`. Hạn 30 giây.
5. Có từ cấm → viết lại một lần (`ngRewrite`); vẫn có → `reply = NG_SAFE_REPLY`, `sampleDraft = ''`.
6. Code ghép: `reply` = `greeting` + dòng trống + `今日のテーマの候補` + ba dòng `1. …`; `sampleDraft` = `caption` + dòng trống + hashtag có `#`. Đúng 3 chủ đề là do khuôn JSON bảo đảm.
7. Giao dịch 2: đóng run `succeeded`/`failed`. AI lỗi → `503 AI_UNAVAILABLE`. Tiến trình chết giữa chừng thì bộ quét đóng run khi hết `lease_until`.

**Chạy ở đâu [Chờ duyệt G-3]:** ngay trong tiến trình `api`, vì Manager đang chờ trên màn hình và không cần hàng đợi. Khi đó `api` cũng phải có `OPENAI_API_KEY`, khác nguyên tắc "khóa OpenAI chỉ ở worker" ([AI_CORE_ARCHITECTURE.md](AI_CORE_ARCHITECTURE.md) §1). `prompt_version` = `PROMPT_VERSION.talent + '+itest2'`.

## 12. Chỗ cố ý khác bản thiết kế US-25/US-26

| Chỗ | Bản thiết kế 22/12 | Ở đây | Vì sao |
|---|---|---|---|
| Gửi khi AI đang chạy | Gộp vào run `pending`; chỉ mục chỉ trên `pending` | `409 CHAT_BUSY`; chỉ mục trên `pending` và `running` | FE đã khóa nút khi chờ. Cho xác nhận lúc AI đang soạn sẽ lưu nhầm bản cũ |
| Lúc ghi đề xuất | Trong công cụ | Cuối lượt, cùng giao dịch với tin AI | Lượt lỗi không để lại đề xuất không ai nhìn thấy |
| Gửi lại sau lỗi AI | FE trả chữ và tệp về ô nhập, gửi thành tin mới | `POST /messages/{id}/retry` | Không lặp tin, không chuyển tệp (G-20) |
| `domain_operations` khi xác nhận | Có | Không | Khóa dòng đề xuất và trạng thái đã chống chạy hai lần, cùng cách với đề xuất của Talent |
| Cột `business_proposals.conversation_id` và chỉ mục một đề xuất chờ | Không có, chỉ nêu bằng lời | Có | DB tự bảo đảm quy tắc |
| Công cụ `note_list`; `instruction_read` ở `talent`/`office` | Có | Bỏ, dữ liệu nằm sẵn trong ngữ cảnh | Bớt một vòng gọi AI ở việc hay làm nhất |
| 「今の指示を見る」 | AI trả lời | Code trả lời | Không bỏ sót, không tốn lượt AI |
| Tệp quá 3 tháng | Xóa dòng, nhưng API lại trả `expired` | Giữ dòng với `state='expired'`, xóa file và `extracted_text` | Bản thiết kế tự mâu thuẫn (G-17) |
| Nền ẩn | `scope='base'` trong DB | Chỉ `BASE_GUIDE` trong code | §10.1 |
| Đường thử chỉ thị | `/trial` | `/test` | Cùng tên với `instruction_test`, theo góp ý G-10 của US-25 |

## 13. Chờ duyệt

| Mã | Việc | Đang viết theo | Ai quyết |
|---|---|---|---|
| US-25 G-1 | Nền ẩn chỉ ở code; xóa dòng nạp sẵn; mất câu "không dùng kính ngữ" | A | Lê Thanh Hải; giọng nói cần Phạm Ngọc Sơn đồng ý |
| US-25 G-2 | Quyền ghi `ai_instructions` | A: `INSERT`, `UPDATE` ba cột, `DELETE` chỉ khi xóa カテゴリー | Lê Thanh Hải |
| US-25 G-3 | `api` gọi thẳng OpenAI cho 「試してみる」 | A | Lê Thanh Hải |
| US-26 G-6 | Tự xóa chat Manager theo hạn (không lấy lại được) | A | Lê Thanh Hải |
| US-26 G-7 | Quyền ghi bốn bảng của M-17 | A | Lê Thanh Hải |
| US-26 G-8 | Gửi ảnh thu nhỏ cho OpenAI khi tạo bài văn phòng | A | Lê Thanh Hải |
| US-26 G-9 | Thêm `unpdf`, `fflate`; cả hai giấy phép MIT (npm, 23/12/2026) | A | Lê Thanh Hải |
| US-26 G-10 | Ticket dọn dữ liệu cũ ngoài màn này | Ngoài tài liệu này | Lê Thanh Hải |
| OI-102, OI-340 | M-17 còn là ứng viên yêu cầu thay đổi, chưa có trong báo giá | — | Phạm Ngọc Sơn, khách |
| Mới | Câu cố định ở §9; giới hạn 30 ghi chú mỗi talent; những chỗ [Khác US] ở §12 | Như đã viết | Lê Thanh Hải |

## 14. Dọn dữ liệu

Job hằng ngày `ai-chat.retention-purge` trong worker, theo lô, chạy lại được **[Chờ duyệt G-6]**:

1. Tệp chưa gửi quá 24 giờ: xóa file rồi xóa dòng.
2. Tệp quá 3 tháng: xóa file, rồi `state='expired'`, `extracted_text = NULL`.
3. Đề xuất quá 1 năm: `pending` → `expired`, `patch = '{}'`.
4. Tin quá 1 năm: xóa dòng tệp gắn với tin, rồi xóa tin. Policy của DB chặn xóa tin chưa đủ 1 năm.
5. `activity_logs` một dòng `system` với số lượng đã xóa.

Xóa file lỗi thì giữ dòng, lần sau thử lại. Không đụng `media_assets`, `posts`, `coach_messages`. Khi xóa dữ liệu talent 6 tháng sau 利用終了, module tài khoản phải xóa cả `talent_notes` và các hội thoại, tin, tệp Manager gắn talent đó.

## 15. Bố cục mã và thứ tự làm

`src/ai-core/manager/`: `prompt.ts` (prompt, khuôn công cụ), `context.ts` (§5.4), `tools.ts` (§6), `turn.ts` (§5.3), `gate.ts` (§5.2, §7.1), `commands.ts` (§7.2), `routes.ts` (§8), `documents.ts` (§4.3), `retention.ts` (§14). Lưu và thử chỉ thị: `src/modules/ai-instructions/`.

| # | Việc | Cần trước |
|---|---|---|
| 1 | Migration ([DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3.4) | US-25 G-2, US-26 G-6 và G-7 |
| 2 | `saveInstruction`, API M-15/M-16 | 1 |
| 3 | Hội thoại, gửi tin, lượt AI, cổng xác nhận, chỉ thị ở mọi `kind` | 1, 2 |
| 4 | Ghi chú và phần `notes` của AIコーチ | 3 |
| 5 | Tệp: tài liệu, ảnh, video; 「送ったもの」 | 3, US-26 G-9 |
| 6 | Bài của tài khoản văn phòng | 5, US-26 G-8 |
| 7 | 「試してみる」 | 2, US-25 G-3 |
| 8 | Dọn dữ liệu | 1, US-26 G-6 |

Kiểm thử: [TEST_RUNBOOK.md](TEST_RUNBOOK.md) §5.
