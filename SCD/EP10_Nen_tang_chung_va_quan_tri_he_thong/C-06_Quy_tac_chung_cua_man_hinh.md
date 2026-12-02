<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Tài khoản, màn 設定 và khung chung của app Talent

Talent không tự sửa tên, ngày sinh, ảnh đại diện; chỉ Manager đăng ký và sửa (前提 UC-02-4 (tiền đề của UC-02)). Đổi mật khẩu khi đang đăng nhập (nhập mật khẩu hiện tại và mới, quy tắc như T-04): làm nếu nằm trong ngân sách, nếu không phải báo khách trước khi làm. Có đăng xuất trong menu, có hộp xác nhận, sau đó về T-03. Nút ☰ ở T-08 mở màn 「設定」 (cài đặt) gom: đổi mật khẩu, đổi email (theo kết quả No.112), SNS の接続 (T-07), ご利用とお支払い (T-19), モモのアイコン (icon モモ), ログアウト; không có đổi hồ sơ. Bỏ nút 「SNS の接続」「ご利用とお支払い」 khỏi T-08 và bỏ nút 「SNS の接続」 khỏi T-19; mở các việc này từ 設定. Mọi màn có menu dưới (T-08, T-09, T-11, T-13, T-16, T-17) dùng header chung: tên màn bên trái, chuông (mở T-18) và ☰ (mở 設定) bên phải; header T-08 ghi 「ENTAMA」 (tên app chốt họp 27/11, chữ đặt cạnh logo). Nút của SNS đã nối ở T-07 ghi 「接続を解除」. Icon モモ chọn ở hai chỗ (nút ở T-11 và mục ở 設定); đổi thì áp dụng cho mọi chỗ hiện モモ.

**Phần còn mở/giới hạn:** No.112 (Talent đổi email đăng nhập) chưa có trả lời: FCP còn hỏi アデッソ có cần đổi không và ai đổi; hiện chỉ Manager đổi email của 事務所アカウント (tài khoản văn phòng) (No.66). No.113 phụ thuộc ngân sách. Số mẫu icon モモ (đề xuất 3) và quy cách file (đề xuất PNG nền trong, vuông từ 512×512) còn chờ アデッソ.

Căn cứ: QA `Q&A!A108:J108 (No.108); Q&A!A111:J111 (No.111); Q&A!A112:J112 (No.112); Q&A!A113:J113 (No.113); Q&A!A114:J114 (No.114); Q&A!A118:J118 (No.118); Q&A!A127:J127 (No.127); Q&A!A128:J128 (No.128); Q&A!A129:J129 (No.129); Q&A!A131:J131 (No.131); Q&A!A135:J135 (No.135)`; `EV-1381` / `DEC-0043`.

### Trang chủ, thông báo và số liệu của Talent

Khi AI coach bắt đầu (Manager bấm 「登録完了」) thì đưa ngay 3 chủ đề và チャレンジ đầu tiên, không đợi sáng hôm sau. Trước khi AI coach bắt đầu, ホーム hiện lời kiểu 「モモが準備しています。準備ができたらお知らせします」. Dải thông báo chung ngay dưới header ở các màn có menu dưới khi chưa nối SNS, SNS bị ngắt, hoặc không xác nhận được thanh toán: bấm mở T-07 hoặc T-19; mỗi lúc chỉ một dải, ưu tiên lỗi thanh toán; tự ẩn khi xử lý xong; vẫn gửi thông báo ở T-18. Nhắc nối SNS ở ホーム dùng chính dải này, không hiện trùng. T-19 hiện thông báo lỗi thanh toán, văn bản kiểu 「お支払いを確認できなかったため、ご利用を止めています。お支払いを確認できたら、自動で再開します」 (việc dừng theo No.63). T-18: thông báo chưa đọc có nền hồng và chấm; chỉ chuyển đã đọc khi bấm từng thông báo. T-17: hiện tổng 4 số (見られた回数・いいね・コメント・保存) và mở ra bảng từng SNS; SNS không lấy được ghi 「—」, tổng chỉ cộng các SNS lấy được. Lọc và sắp xếp ở T-16/T-17/T-18: làm nếu trong ngân sách. T-08 thôi hiện 「続けて投稿（◯日）」 (số ngày đăng liên tục), thay bằng 「目標達成（%）」 (mức đạt mục tiêu); số ngày đăng liên tục vẫn tính để dùng ở chỗ khác.

**Phần còn mở/giới hạn:** Cách tính 目標達成(%) chưa có: mục tiêu theo từng SNS (No.145) nên đội phải trình cách tính kèm thiết kế. No.133 phụ thuộc ngân sách. Cột Status vẫn Open.

Căn cứ: QA `Q&A!A115:J115 (No.115); Q&A!A116:J116 (No.116); Q&A!A117:J117 (No.117); Q&A!A124:J124 (No.124); Q&A!A125:J125 (No.125); Q&A!A126:J126 (No.126); Q&A!A133:J133 (No.133); Q&A!A135:J135 (No.135); Q&A!A146:J146 (No.146)`; `EV-1382` / `DEC-0044`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

# C-06 Quy tắc chung của màn hình

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Manager responsive và phạm vi tablet — PROPOSAL của nguồn:** Đề xuất PC đầy đủ, smartphone bốn tab Home/duyệt/Talent/menu, tablet có danh sách và chi tiết cạnh nhau, menu bên trái và home chia ưu tiên. **Giới hạn:** Trang 29 vẫn hỏi xác nhận bốn tab và phạm vi tablet. Giữ quyết định PC là chính, duyệt/chỉ thị AI dùng trên smartphone; chưa coi hình là UX đã duyệt hoặc chọn breakpoint. Nguồn `UI-M20 PDFtrang1; UI-M20 PDFtrang2; UI-M20 PDFtrang3; UI-M20 PDFtrang5; UI-M20 PDFtrang6; UI-M20 PDFtrang29`; EV `EV-1211;EV-1212;EV-1213;EV-1215;EV-1216;EV-1239`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Nội dung và hình minh họa:** Adesso cung cấp tài liệu hướng dẫn đăng ký/biểu thị giao dịch và câu chữ email tự động; đội chuẩn bị bảng điền theo tình huống. Nếu có đổi nhân vật thì Adesso cung cấp tranh. **Còn mở/giới hạn:** Câu điều kiện về nhân vật không tự xác nhận cho đổi tên hoặc làm chức năng mới; KS No.34 còn thiếu một phần. Nguồn `KS 20261120!F6;20261120!F35;20261120!F39`; bằng chứng `EV-0982`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

T19 có 19 màn, M19 có 21 màn; đăng nhập xong mở Mypage; thanh điều hướng 5 mục Home/AI/tư liệu/lịch/Mypage; chuông ở Home/Mypage. Số/chữ/tên trong hình là minh họa.

Mục lục các PDF và KS có số trang cũ; trích trang PDF thực tế, không dùng số màn AG/18 thay cho 19.

Căn cứ: `T19:1,32,33;M19:1,4` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0553;EV-0584;EV-0585;EV-0586;EV-0589`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP10 – Nền tảng chung và quản trị hệ thống |
| Mã | C-06 (mã nội bộ) |
| Mục [YK2] | §6-14; §9-1 |
| Màn hình [AG] | Toàn bộ |
| Mức sẵn sàng | 🟡 Vàng – chờ khách gửi logo, mã màu; chờ chốt bộ mã màn hình (A10) |

## Quy tắc [Chốt, §6-14]

1. Ưu tiên dễ dùng hơn đẹp. Căn cứ là định nghĩa màn hình và màn hình thật khách đã xem.
2. Tham khảo thiết kế của アデッソ. Những chỗ thiết kế còn nội dung cũ (LINE, lượt video miễn phí, trần phí tháng, không có trả lại khi duyệt, quyền dừng toàn bộ riêng) thì làm theo [YK2].
3. Ứng dụng tài năng giống Instagram; từ マイページ (trang của tôi) đi tới các màn khác. Nhân vật AIコーチ là "モモ" của アデッソ.
4. Dùng tên, logo, màu của ứng dụng アデッソ hiện có; khách gửi ảnh logo và mã màu.
5. Lỗi, không có dữ liệu, đang tải: luôn hiện rõ đang có chuyện gì.
6. Màn hình quản trị dùng trên máy tính là chính, trên điện thoại phải dễ xem (§9-1, [AG] trang 11).

## Quy ước của đội [Đề xuất nội bộ]

- **Mã màn hình:** dùng bộ mã [AG] (T-01〜T-15, M-01〜M-19) trong mã nguồn và tài liệu (A10). Bảng đối chiếu ở [file 10 mục 8.1](../../Phan_tich/10_Giao_dien.md).
- **Ngôn ngữ giao diện:** tiếng Nhật.
- **Màu, cỡ chữ:** đặt thành biến dùng chung (design token) để đổi một chỗ khi có mã màu của khách.
- **Cơ bản về khả năng tiếp cận:** nút đủ lớn để chạm, chữ đủ tương phản, ảnh có mô tả.

## Ngoài phạm vi (lần này)

- Cho tài năng chọn nhân vật khác ngoài モモ: §6-14 chỉ ghi "検討します" (sẽ xem xét), chưa phải yêu cầu (S10-03).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Mọi màn có trạng thái đang tải, lỗi, không có dữ liệu.
2. Đổi một biến màu chính thì toàn bộ ứng dụng đổi theo.
3. Màn hình quản trị dùng được ở chiều rộng 375px không phải kéo ngang.

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP10: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-14, §9-1. [AG] trang 1 (danh sách màn), trang 11. [File 15](../../Phan_tich/15_Cau_hoi_lam_ro_luong.xlsx) A10.


</details>
