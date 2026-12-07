<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Từ cấm và bước Talent xác nhận trước khi đăng

Bài có từ cấm: AI viết lại rồi đặt lịch; không dừng đăng, không chuyển về 承認待ち (chờ duyệt) (02/12, SEQ 23, theo No.71). Talent đã chọn 「投稿の前に確認」 (xem trước khi đăng) được xem câu AI đã sửa trước khi 採用 (chấp nhận); Talent chọn 「確認しないで投稿」 giữ như No.71 ③ (No.154 phương án A, 04/12). FCP sửa câu "không có bước Talent xem lại" ở 0.6版 13-2 và T-12 ❹. Cài đặt 「投稿の前に確認」 chỉ dùng cho đăng tự động; bài đăng thường (tạo qua hội thoại với AIコーチ) luôn do Talent xác nhận. M-11 hiện 「└ 投稿の前に確認」 ngay dưới dòng đăng tự động, chỉ khi đăng tự động đang dùng (04/12, Figma 06/12, SEQ 60).

**Phần còn mở/giới hạn:** No.154 vẫn Open dù đã có trả lời 04/12. SEQ 60 thay câu của khối 26/11 "T-08 ❺ chọn xác nhận trước khi đăng và áp dụng cho cả hai cách". 0.6版 chưa có trong repo nên chưa đối chiếu được câu đã sửa.

Căn cứ: QA `Q&A!A154:J154 (No.154); デザインFB!A24:K24 (SEQ 23); デザインFB!A55:K55 (SEQ 60)`; `EV-1391` / `DEC-0052`.

### Không có AI tạo ảnh; chọn ảnh trực tiếp từ máy

AI không tạo và không sửa ảnh; câu "AI が作った画像" trong biên bản 02/12 là ghi nhầm. Trước khi đăng, Talent xem bản nháp gồm ảnh mình gửi và câu chữ AI viết (No.156 phương án A, 04/12; SEQ 37). Khi chọn ảnh, app mở thẳng thư viện ảnh của máy; bài ảnh được 「この案で採用」 (chấp nhận bản này) mà không cần tạo video (02/12, SEQ 36).

**Phần còn mở/giới hạn:** No.156 vẫn Open. FCP còn phải sửa 2-4-4 và T-12 ❷ của 要件定義書.

Căn cứ: QA `Q&A!A156:J156 (No.156); デザインFB!A33:K33 (SEQ 36); デザインFB!A34:K34 (SEQ 37)`; `EV-1392` / `DEC-0053`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Hội thoại, sửa bản nháp và gợi ý video

ホーム T-09 hiện 「動画の案」 (gợi ý video) trong khung riêng, bấm mở T-14; app báo việc tạo video có phí (họp 27/11). Từ T-12 bấm 「AIコーチに直しを依頼」 sang T-11: hội thoại hiện 投稿案 cần sửa (văn bản và hashtag); AI sửa ghi đè 投稿案 gốc, không thêm bản mới; quay lại T-12 bằng nút ④「投稿案を見る」, nút này hiện cả khi AI vừa sửa xong. Khi AI đề xuất チャレンジ (thử thách) ở T-11 có hai nút 「やってみる」「今回はやめておく」, vẫn gõ trả lời được. Talent tự sửa văn bản ở T-12: giới hạn ký tự lấy mức nhỏ nhất trong các SNS đã nối, có bộ đếm. T-11 có nút ảnh: chụp bằng camera và đưa thẳng vào hội thoại; không gửi video hay PDF. Ảnh gửi qua hội thoại lưu làm tư liệu đăng bài như ảnh gửi ở T-13, cùng giới hạn số lượng và dung lượng.

**Phần còn mở/giới hạn:** No.102/132 dẫn 要件定義書 0.4版 (T-09 ❻, mục 2-4-4); bản 0.4 chưa có trong source_requiments (mới có 0.3 ở 24112026/). Khách sẽ bổ sung T-11/T-12 theo No.109 — cần kiểm khi nhận bản mới. Giới hạn ký tự cụ thể từng SNS phải lấy từ tài liệu chính thức của SNS. Cột Status của các số FCP 02/12 vẫn Open.

Căn cứ: QA `Q&A!A102:J102 (No.102); Q&A!A109:J109 (No.109); Q&A!A121:J121 (No.121); Q&A!A122:J122 (No.122); Q&A!A132:J132 (No.132)`; `EV-1380` / `DEC-0042`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

# 6-6 Xem trước bài đăng

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Đồng ý và quyền riêng tư theo từng SNS — PROPOSAL của nguồn:** Đề nghị hiện tài khoản TikTok, cho người dùng chọn mức công khai không chọn sẵn, cấu hình tương tác/nội dung thương mại và ghi nhận nội dung, media, SNS, thời điểm đồng ý. **Giới hạn:** OAuth kết nối không đồng nghĩa đồng ý cho từng nội dung. Cần UI và phiên bản nội dung được xác nhận; chưa tự thêm schema/API hoặc quyền Manager xác nhận thay. Nguồn `ISS22-P PDFtrang3; ISS22-P PDFtrang7; ISS22-P PDFtrang10`; EV `EV-1243;EV-1247;EV-1250`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Đối chiếu nguồn hiện hành — 20/11/2026

Chấp nhận yêu cầu có ảnh/video; xin duyệt chỉ hiện cho Talent bật tính năng. Đang chờ Manager duyệt thì không sửa; trả lại có lý do thì sửa rồi xin duyệt lại.

Thiếu tư liệu trong chế độ kiểm tra còn KS No.8; bài đến muộn còn No.56; không chốt mọi giao điểm duyệt/từ cấm cho tự động.

Căn cứ: `T19:17,18,22,30;BF19:7,8` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0569;EV-0570;EV-0574;EV-0582;EV-0619;EV-0620`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP04 – Tạo nội dung bài đăng |
| 優先順位 (ưu tiên) | 中 (trung bình) |
| Mục [YK2] | §6-6, chức năng 6-6 |
| Màn hình [AG] | T-09 |
| Tên trong mã nguồn | Post Preview |
| Mức sẵn sàng | 🟢 Xanh – giao agent được |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ không có | ⚠ đội đề xuất | ⚠ 4-1, 6-3 |

## Mục đích

Trước khi chấp nhận, hiện ảnh hoặc video cùng chú thích trên một màn hình để tài năng thấy bài sẽ trông thế nào (§6-6 chức năng 6-6).

## Luồng chính

T-09 hiện từ trên xuống ([AG] trang 4):
1. Tên tài năng, giờ đăng dự kiến, biểu tượng các mạng sẽ đăng (chỉ mạng đã kết nối; bài ảnh không có YouTube).
2. Ảnh hoặc video đã gắn (nhiều ảnh thì vuốt ngang; video phát được). Chưa có thì hiện chỗ trống và nút gửi.
3. Chú thích và hashtag (phiên bản mới nhất, 4-2). Tiêu đề YouTube hiện nhỏ bên dưới nếu bài là video.
4. Hướng dẫn chụp ("何を撮るか"); kịch bản nếu là video.
5. Các nút: 採用 (4-3), 直しを依頼 (4-2), 写真・動画を送る (6-3), 動画を作る (5-1); ô xin duyệt (4-3).

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Ảnh, video tải chậm hoặc lỗi | Hiện khung chờ; lỗi thì nút tải lại | §6-14 (hiện trạng thái tải, lỗi) |
| Bản nháp đã chấp nhận | Hiện ở chế độ chỉ xem, kèm trạng thái (đã hẹn, chờ duyệt, dính từ cấm) | [Đề xuất nội bộ] |

## Quy tắc và giá trị

Không có giá trị riêng. Hiện đúng nội dung sẽ được gửi sang Upload-Post.

## Dữ liệu

Chỉ đọc: `drafts`, `draft_versions` (4-1, 4-2), tư liệu (6-3), trạng thái kết nối (8-2).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho bản nháp có 3 ảnh, thì T-09 vuốt được qua cả 3 ảnh.
2. Cho bài ảnh, thì không có biểu tượng YouTube.
3. Cho tài năng chỉ nối Instagram, thì chỉ có biểu tượng Instagram.
4. Cho bản nháp vừa được sửa, thì T-09 hiện phiên bản mới nhất.
5. Chú thích hiện ở T-09 trùng từng ký tự với nội dung gửi sang Upload-Post.

## Phụ thuộc

4-1, 4-2, 6-3, 8-2.

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP04: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-6 (6-6), §6-10 (8-3), §6-14. [AG] trang 4 (T-09).
