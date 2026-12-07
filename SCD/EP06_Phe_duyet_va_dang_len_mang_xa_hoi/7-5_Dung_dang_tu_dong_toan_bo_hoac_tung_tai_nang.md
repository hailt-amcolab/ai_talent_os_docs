<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Từ cấm và bước Talent xác nhận trước khi đăng

Bài có từ cấm: AI viết lại rồi đặt lịch; không dừng đăng, không chuyển về 承認待ち (chờ duyệt) (02/12, SEQ 23, theo No.71). Talent đã chọn 「投稿の前に確認」 (xem trước khi đăng) được xem câu AI đã sửa trước khi 採用 (chấp nhận); Talent chọn 「確認しないで投稿」 giữ như No.71 ③ (No.154 phương án A, 04/12). FCP sửa câu "không có bước Talent xem lại" ở 0.6版 13-2 và T-12 ❹. Cài đặt 「投稿の前に確認」 chỉ dùng cho đăng tự động; bài đăng thường (tạo qua hội thoại với AIコーチ) luôn do Talent xác nhận. M-11 hiện 「└ 投稿の前に確認」 ngay dưới dòng đăng tự động, chỉ khi đăng tự động đang dùng (04/12, Figma 06/12, SEQ 60).

**Phần còn mở/giới hạn:** No.154 vẫn Open dù đã có trả lời 04/12. SEQ 60 thay câu của khối 26/11 "T-08 ❺ chọn xác nhận trước khi đăng và áp dụng cho cả hai cách". 0.6版 chưa có trong repo nên chưa đối chiếu được câu đã sửa.

Căn cứ: QA `Q&A!A154:J154 (No.154); デザインFB!A24:K24 (SEQ 23); デザインFB!A55:K55 (SEQ 60)`; `EV-1391` / `DEC-0052`.

### Màn quản lý: M-06, M-07b, M-09, mục tiêu, nhóm, lịch sử thay đổi

M-06 đã xem trên màn hình 04/12: tổng follower và số tăng trong 1 tuần, follower từng SNS, số bài tháng này (sắp xếp được), bài cuối và số ngày không đăng (từ 3 ngày liền thì màu cam), Manager phụ trách ("-" nếu chưa có), có dùng đăng tự động không, trạng thái kết nối SNS (mất kết nối vẫn hiện số cuối), ID, và cả Talent 申し込み中 (đang chờ duyệt). Talent 利用終了 (dừng dùng) mặc định không hiện, chỉ hiện khi chọn ở lọc trạng thái (SEQ 56). Trên danh sách có tab 「全員」 (tất cả) và tab từng nhóm kèm số người; vẫn giữ cột nhóm (SEQ 57). Lọc 「投稿の方法」 đã bị bỏ khỏi Figma (SEQ 55, chưa hỏi アデッソ). Mục tiêu theo từng SNS (mặc định 10.000 mỗi SNS), tỉ lệ đạt theo từng SNS; ô tổng follower kèm tổng mục tiêu của 3 SNS; một hạn chung cho cả 3 mục tiêu (No.145 02/12; SEQ 25 04/12). Chi tiết Talent có 5 tab 情報・投稿・推移・会話・設定; màn mới M-07b 「推移」 (diễn biến follower và bài theo ngày, 7/30/90 ngày, xuất CSV) — số hiệu tạm của AMCOLAB (SEQ 70). M-09 tách cột kết quả thành 表示・いいね・コメント・保存 (lượt xem, thích, bình luận, lưu) và thêm cột 「気になること」 (điểm cần chú ý) (SEQ 71). Màu nhóm tăng lên 18; thứ tự nhóm kéo thả chỉ để hiển thị (SEQ 61). Quyền Manager vẫn một loại (02/12, SEQ 26). Lịch sử thay đổi dùng một khung chung ở M-08, M-11, M-16 (SEQ 67); M-11 ghi ai, lúc nào, đổi gì, kể cả thay đổi do hệ thống; không cần màn xem lịch sử các thao tác khác (02/12, SEQ 28). Cả Manager và Talent đều dừng và huỷ được bài đăng tự động, ghi vào lịch sử M-11 (02/12, SEQ 2). Chỉ thị đã lưu dùng từ ngày hôm sau, không có nút 「適用開始」 (bắt đầu áp dụng) (02/12, SEQ 3). アデッソ bỏ yêu cầu hiện phí ChatGPT theo từng Talent; xem mức dùng qua lịch sử hội thoại (04/12, SEQ 65).

**Phần còn mở/giới hạn:** No.161 Open: tỉ lệ so với tháng trước và cột 「連続投稿」 (số ngày đăng liên tục) chưa được bàn trong họp. M-07b và các cột mới của M-09 là phần thêm so với 0.3版: FCP cần thêm vào 画面定義書 (định nghĩa màn hình), ảnh hưởng ngân sách chưa đánh giá. Bảng theo ngày (No.139, trước "trong ngân sách") nay chuyển sang M-07b. Giờ chốt số follower 6:00 hay 0:00 vẫn mở (SEQ 8). Nhóm con (サブカテゴリー) được nhắc 04/12 nhưng chưa rõ phạm vi. Ý kiến xem hội thoại theo phụ trách (SEQ 27) vẫn 「On Hold」.

Căn cứ: QA `Q&A!A145:J145 (No.145); Q&A!A161:J161 (No.161); デザインFB!A3:K3 (SEQ 2); デザインFB!A4:K4 (SEQ 3); デザインFB!A9:K9 (SEQ 8); デザインFB!A26:K26 (SEQ 25); デザインFB!A27:K27 (SEQ 26); デザインFB!A29:K29 (SEQ 28); デザインFB!A50:K50 (SEQ 55); デザインFB!A51:K51 (SEQ 56); デザインFB!A52:K52 (SEQ 57); デザインFB!A56:K56 (SEQ 61); デザインFB!A60:K60 (SEQ 65); デザインFB!A62:K62 (SEQ 67); デザインFB!A65:K65 (SEQ 70); デザインFB!A66:K66 (SEQ 71)`; `EV-1395` / `DEC-0056`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Đăng tự động, đổi chủ đề và kết thúc kỳ

Đăng tự động tạo bài từng ngày, không tạo trước cho cả kỳ (vì chủ đề có thể đổi giữa chừng). Đổi chủ đề giữa kỳ: bài đã đặt lịch giữ chủ đề cũ, bài tạo sau dùng chủ đề mới. Đăng hằng ngày (T-09): Talent đổi được chủ đề đã chọn cho tới khi 投稿案 (bản nháp) được 採用 và đặt lịch; sau đó không đổi (phương án C). Hết kỳ, T-10 hiện 「自動投稿の期間が終わりました」 kèm số bài đã đăng, giữ chủ đề và ảnh cũ, có nút 「もう一度設定する」 (đặt lại) (phương án A).

**Phần còn mở/giới hạn:** Ngày trả lời của No.104/105 chưa rõ. No.119/120 vẫn ghi Open ở cột Status.

Căn cứ: QA `Q&A!A104:J104 (No.104); Q&A!A105:J105 (No.105); Q&A!A119:J119 (No.119); Q&A!A120:J120 (No.120)`; `EV-1377` / `DEC-0039`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- QA26112026 -->
## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Đăng hằng ngày, tự động theo kỳ và cài đặt xác nhận

Đăng hằng ngày luôn dùng được; đăng tự động theo kỳ chỉ chạy khi bắt đầu ở T-10; hai cách dùng đồng thời, không có cài đặt chuyển độc quyền giữa hai cách. T-08 ❺ chọn xác nhận trước khi đăng hay không và áp dụng cả hai. Auto lấy chủ đề qua hội thoại, tư liệu thêm tại T-10 ❹, nhịp theo chỉ thị. AI chọn ảnh hợp chủ đề rồi tạo chữ/hashtag; không dùng thứ tự tải lên và không dùng lại cùng ảnh/video hai lần trong kỳ. Tạo bài hằng ngày trước ngày đăng, không tạo tất cả từ đầu. Chủ đề đổi qua hội thoại trong kỳ. Báo khi còn tư liệu cho 2 ngày; ngày thiếu bỏ qua, thêm tư liệu thì chạy tiếp từ hôm sau. Hết kỳ kết thúc và báo Talent đặt kỳ mới. Đổi cài đặt xác nhận giữ lịch đã có, áp cài đặt mới từ bài chưa đặt lịch. Talent chưa xác nhận tới giờ thì không đăng và báo Talent.

**Phần còn mở/giới hạn:** Mã T-08/T-10 ở đây theo YK3 được câu trả lời26/11 dẫn chiếu, không đổi mã lịch sử SD18/SD19. Auto không có Manager duyệt theo No.71/84; xác nhận Talent và duyệt Manager là hai việc khác nhau.

Căn cứ: QA `Q&A!A70:J70 (No.70); Q&A!A71:J71 (No.71); Q&A!A83:J83 (No.83)`; `EV-1336` / `DEC-0020`.

### Dừng đăng, mở lại và huỷ lịch

Manager dừng/mở lại việc đặt lịch theo từng Talent; dừng huỷ lịch đã có. Không có nút dừng toàn hệ thống; vận hành dừng hệ thống phải xử lý huỷ lịch ngoài theo KS20261122 No.29/34. Trong lúc chỉ dừng đăng, AI coach vẫn chạy, Talent vẫn 採用 được; bài mới ở 停止中のため保留. Mở lại: bài giữ còn kịp thì đặt lịch, bài quá giờ cần Talent 採用 lại. Bài đã huỷ không tự phục hồi; báo Talent trong app và đưa về nháp để 採用 lại. T-10 có nút Talent dừng kỳ auto, huỷ lịch theo kỳ đó.

**Phần còn mở/giới hạn:** Chỉ dừng đăng khác 支払い待ち (No.63/86: dừng cả AI/video) và khác kết thúc sử dụng. No.77/91 là đối chiếu0.3 ngày25/11, không áp phần câu hỏi cũ về nút dừng toàn bộ.

Căn cứ: QA `Q&A!A60:J60 (No.60); Q&A!A61:J61 (No.61); Q&A!A70:J70 (No.70); Q&A!A77:J77 (No.77); Q&A!A91:J91 (No.91)`; `EV-1340` / `DEC-0024`.

### Chờ thanh toán và khôi phục

Khi Square thanh toán lại mà vẫn chưa xác nhận được thanh toán, báo Talent và Manager rồi tự chuyển 支払い待ち (Chờ thanh toán). Dừng AI coach, tạo video và đăng bài; vẫn thu phí tháng. Talent vẫn đăng nhập để đổi phương thức thanh toán. Xác nhận đã thanh toán thì tự trở lại 利用中. Trong lúc dừng không đăng; các bài lỡ giờ không tự đăng bù sau mở lại. Dùng cơ chế thu lại của cổng nếu có, không làm cơ chế thu lại riêng.

**Phần còn mở/giới hạn:** Thay đúng câu trả lời No.46 về không tự dừng. Không tự đặt số lần/ngày thu lại vì No.4/49 còn chờ kiểm Square. H86 bản Việt nói rõ bài tương lai tiếp tục; G86 không mô tả riêng chi tiết đó, không suy phục hồi các bài đã huỷ vì lý do khác.

Căn cứ: QA `Q&A!A63:J63 (No.63); Q&A!A86:J86 (No.86)`; `EV-1341` / `DEC-0025`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

<!-- DELIVERY24112026 -->
## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. [Báo cáo và hash](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). Chưa là baseline/AC đã duyệt.

### Dừng hệ thống và lịch ngoài

Sau họp24/11 xác nhận không làm nút hủy toàn bộ lịch; dừng từng Talent vẫn có. Dừng hệ thống phải hủy cả lịch đã gửi Upload-Post, vì tắt OS không tự hủy lịch ngoài.

**Còn mở/giới hạn:** Đội thiết kế trình tự hủy/đối soát trước shutdown và xử lý thất bại, không hứa tắt VPS là dừng được mọi bài. Căn cứ: `KS 20261122!G30:H30;G35:I35 (No.29,34)`; `EV-1321`; QA No.77;QA No.91;TR-7-5.

<!-- /DELIVERY24112026 -->

# 7-5 Dừng đăng tự động, toàn bộ hoặc từng tài năng

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Dừng hệ thống và lịch bên dịch vụ — FACT của nguồn:** Nguồn giữ quyết định không có nút dừng toàn bộ, yêu cầu kiểm lịch đã gửi có dừng khi hệ thống ngừng không; bảng kỹ thuật vẫn liệt kê dừng toàn bộ/từng người/SNS. **Giới hạn:** Không khôi phục nút global từ bảng khái quát. Tắt API/worker không chứng minh lịch bên dịch vụ đã hủy; chưa cam kết dừng khi provider không truy cập được hoặc bài đang publish. Nguồn `ISS22-P PDFtrang2; ISS22-P PDFtrang7; ADV22 PDFtrang8; ADV22 PDFtrang10`; EV `EV-1242;EV-1247;EV-1259;EV-1261`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Bỏ dừng đăng toàn hệ thống:** Không có chức năng dừng tự động toàn hệ thống; vẫn dừng theo từng Talent. Khi cần dừng toàn bộ thì vận hành dừng hệ thống. **Còn mở/giới hạn:** Thay đề xuất giữ nút toàn bộ ở QA No.77/91; không suy người thao tác, cơ chế hạ tầng hay SLA dừng. Cách xử lý lịch đã gửi còn cần thiết kế/provider. Nguồn `KS 確認事項!K85;20261120!F33`; bằng chứng `EV-0981`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

Dừng riêng hoặc toàn bộ ngăn lịch mới và hủy lịch đã có; chạy lại không phục hồi bài đã hủy; tự làm video cũng dừng theo BF19 trang 19.

Phần này có mô tả rõ nhưng KS 20261120 No.32 vẫn chưa trả lời; tiếp tục theo dõi tại đó, không tạo câu hỏi trùng. Bài mới trong lúc dừng còn No.60.

Căn cứ: `M19:15,21;BF19:19;KS:20261120:32` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0600;EV-0606;EV-0631`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP06 – Phê duyệt và đăng lên mạng xã hội |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-10, chức năng 7-5; §5-6; UC-08 前提 |
| Màn hình [AG] | M-16 (toàn bộ), M-10 (từng tài năng: 自動投稿 動作中, nút 止める) |
| Tên trong mã nguồn | Auto-posting Stop/Resume |
| Mức sẵn sàng | 🟡 Vàng – giao agent được; hủy hàng loạt trên Upload-Post phải kiểm chứng |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ⚠ đội đề xuất | ✅ | ⚠ C-01 | ✅ | ⚠ kiểm chứng | ⚠ đội đề xuất | ⚠ 7-2 |

## Mục đích

Quản lý dừng hoặc chạy lại toàn bộ việc đăng tự động, hoặc riêng cho một tài năng. Khi dừng, không hẹn bài mới và hủy cả bài đã hẹn; bài đã hủy không đăng lại sau khi chạy lại (§6-10 chức năng 7-5, UC-08 前提).

## Tác nhân và quyền

Mọi quản lý (một loại quyền, 1-6).

## Luồng chính

1. **Toàn bộ (M-16):** bấm すべての自動投稿を止める, xác nhận ở hộp thoại ghi rõ hậu quả.
2. Ghi cờ dừng toàn bộ. Hủy mọi bài "đã hẹn giờ" trên Upload-Post (qua 7-2), bài sang "đã hủy".
3. M-16 hiện "đang dừng" và nút 再開する (chạy lại); bảng "lịch sử dừng và chạy lại" (ngày giờ, thao tác, người làm).
4. **Từng tài năng (M-10):** nút 止める, 再開する; hậu quả như trên nhưng chỉ cho tài năng đó.
5. Trong lúc dừng: AIコーチ vẫn nhắn và tạo bản nháp (S06-06); bài được chấp nhận giữ ở "đã chấp nhận, chưa hẹn giờ" (B6).
6. Chạy lại: bài "đã chấp nhận, chưa hẹn giờ" mà chưa quá giờ thì hẹn; quá giờ thì hủy và báo tài năng (B6). Bài đã hủy lúc dừng không đăng lại.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Hủy trên Upload-Post lỗi với một số bài | Đánh dấu "hủy lỗi", thử lại; M-16 hiện số bài chưa hủy được. Không gửi bài mới trong lúc đó | [Đề xuất nội bộ] |
| Một bài đang được Upload-Post đăng đúng lúc dừng | Có thể đã đăng; ghi theo kết quả thật | [Đề xuất nội bộ] |
| Dừng toàn bộ trong khi một tài năng cũng đang dừng riêng | Chạy lại toàn bộ không chạy lại tài năng đó | [Đề xuất nội bộ] |
| Đếm ngày không đăng (3-9) | Không tính ngày đang dừng | S03-05 |

## Quy tắc và giá trị

| Quy tắc | Loại | Nguồn |
|---|---|---|
| Có màn xác nhận | Chốt | §6-10 |
| Dừng thì hủy cả bài đã hẹn; bài đã hủy không đăng lại | Chốt | §6-10, UC-08 前提 |
| Dừng toàn bộ và dừng từng tài năng là cài đặt quản lý chỉnh | Chốt | §5-6 |

## Dữ liệu [Đề xuất nội bộ]

`autopost_switches`: `scope` (`global`, `talent`), `talent_id`, `enabled`, `changed_by`, `changed_at`. Lịch sử thao tác ghi nhật ký (C-03) và hiện ở M-16.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho 10 bài đã hẹn, khi dừng toàn bộ, thì cả 10 bài "đã hủy" và Upload-Post không còn lịch.
2. Cho đang dừng, khi tài năng chấp nhận bài, thì bài không được hẹn.
3. Cho chạy lại, thì 10 bài đã hủy không đăng.
4. Cho dừng riêng tài năng A, thì bài của B vẫn đăng bình thường.
5. M-16 có một dòng lịch sử cho mỗi lần dừng và chạy lại, ghi người làm.

## Phụ thuộc

7-2 (hủy), 4-3, 8-3, C-03.

## Câu hỏi mở

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S06-06 | Khi dừng, AIコーチ vẫn nhắn và tạo bản nháp | Không | Như đề xuất |
| B6 | Bài chấp nhận trong lúc dừng | Không | Như B6 |
| A6 | Báo tài năng khi bài bị hủy do dừng | Không | Chờ A6 |

Câu hỏi gửi khách, danh sách kiểm chứng Upload-Post, đề xuất và kiểm tra phạm vi của cả EP06: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §5-6, §6-10 (7-5), UC-08 前提. [AG] trang 8 (M-10), trang 9 (M-16).

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.60 (đang hỏi): khi đang dừng, AI vẫn chạy, tài năng vẫn chấp nhận được, bài ở trạng thái giữ lại; mở lại thì hẹn giờ nếu còn kịp.
- Q&A No.61 (đang hỏi): báo tài năng khi bài bị hủy; bài bị hủy về lại bản nháp.


</details>

</details>
