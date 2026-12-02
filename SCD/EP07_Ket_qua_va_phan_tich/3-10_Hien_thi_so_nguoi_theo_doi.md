<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Trang chủ, thông báo và số liệu của Talent

Khi AI coach bắt đầu (Manager bấm 「登録完了」) thì đưa ngay 3 chủ đề và チャレンジ đầu tiên, không đợi sáng hôm sau. Trước khi AI coach bắt đầu, ホーム hiện lời kiểu 「モモが準備しています。準備ができたらお知らせします」. Dải thông báo chung ngay dưới header ở các màn có menu dưới khi chưa nối SNS, SNS bị ngắt, hoặc không xác nhận được thanh toán: bấm mở T-07 hoặc T-19; mỗi lúc chỉ một dải, ưu tiên lỗi thanh toán; tự ẩn khi xử lý xong; vẫn gửi thông báo ở T-18. Nhắc nối SNS ở ホーム dùng chính dải này, không hiện trùng. T-19 hiện thông báo lỗi thanh toán, văn bản kiểu 「お支払いを確認できなかったため、ご利用を止めています。お支払いを確認できたら、自動で再開します」 (việc dừng theo No.63). T-18: thông báo chưa đọc có nền hồng và chấm; chỉ chuyển đã đọc khi bấm từng thông báo. T-17: hiện tổng 4 số (見られた回数・いいね・コメント・保存) và mở ra bảng từng SNS; SNS không lấy được ghi 「—」, tổng chỉ cộng các SNS lấy được. Lọc và sắp xếp ở T-16/T-17/T-18: làm nếu trong ngân sách. T-08 thôi hiện 「続けて投稿（◯日）」 (số ngày đăng liên tục), thay bằng 「目標達成（%）」 (mức đạt mục tiêu); số ngày đăng liên tục vẫn tính để dùng ở chỗ khác.

**Phần còn mở/giới hạn:** Cách tính 目標達成(%) chưa có: mục tiêu theo từng SNS (No.145) nên đội phải trình cách tính kèm thiết kế. No.133 phụ thuộc ngân sách. Cột Status vẫn Open.

Căn cứ: QA `Q&A!A115:J115 (No.115); Q&A!A116:J116 (No.116); Q&A!A117:J117 (No.117); Q&A!A124:J124 (No.124); Q&A!A125:J125 (No.125); Q&A!A126:J126 (No.126); Q&A!A133:J133 (No.133); Q&A!A135:J135 (No.135); Q&A!A146:J146 (No.146)`; `EV-1382` / `DEC-0044`.

### Màn quản lý: số hiệu màn, danh sách, số liệu và mục tiêu

Số hiệu màn quản lý theo 要件定義書; 全画面案1 (bản vẽ màn quản lý 20/11) chỉ dùng làm giao diện; số hiệu và cấu trúc màn theo 要件定義書 và 画面定義書, là chuẩn cho thiết kế, phát triển, kiểm thử, nghiệm thu. Không làm M-11 「使ってはいけない言葉が入っていた投稿の確認」 của 全画面案1 (業務要件13-2). M-14 (thêm, đổi nhóm) và M-17 (nhập chỉ thị qua hội thoại AI) của 要件定義書 làm đúng mục màn. Giá ước tính mỗi lần tạo video: ô nhập số ở màn 全体の設定 (cài đặt chung), hiển thị ở T-14, không hiện số giây. M-06 hiện người đang chờ duyệt với trạng thái 「申し込み中」 (cột trạng thái và bộ lọc); bấm mở M-03; thẻ đơn ở M-02 mở M-06 đã lọc; duyệt thì thành 利用前, từ chối thì không hiện. M-11 đổi 「今月のご利用」 thành 「月ごとのご利用」 có chọn tháng, mặc định tháng hiện tại. M-07 「SNS の接続」 hiện tên tài khoản lấy lúc nối; 接続切れ (mất kết nối) vẫn hiện tên của lần nối cuối. Mục tiêu follower giữ theo từng SNS (mặc định 1 vạn mỗi SNS, Manager đổi theo Talent); thanh tiến độ ở M-07/T-08 so với mục tiêu từng SNS; không làm mục tiêu chung. Làm nếu trong ngân sách (vượt thì báo công việc và chi phí trước khi làm): bảng số liệu theo ngày và theo SNS ở M-07 (7/30/90 ngày, phân trang, xuất CSV); thẻ chỉ xem 「タレントのアプリの設定」 ở M-11.

**Phần còn mở/giới hạn:** Thiết kế Figma hiện vẽ mục tiêu chung (デザインFB mục SEQ 25) — phải sửa lại theo từng SNS. Giờ chốt số follower trong thiết kế ghi 6:00, khác ghi chú "0:00 mỗi ngày" (mục SEQ 8) — chưa quyết. Bảng theo ngày (No.139) cần job lấy số liệu mỗi ngày theo SNS, đã thuộc 業務要件6-5 nhưng phần màn có điều kiện ngân sách.

Căn cứ: QA `Q&A!A110:J110 (No.110); Q&A!A139:J139 (No.139); Q&A!A140:J140 (No.140); Q&A!A142:J142 (No.142); Q&A!A143:J143 (No.143); Q&A!A144:J144 (No.144); Q&A!A145:J145 (No.145)`; `EV-1384` / `DEC-0046`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

# 3-10 Hiển thị số người theo dõi

## Đối chiếu nguồn hiện hành — 20/11/2026

Mục tiêu ban đầu 10000 mỗi SNS; Manager đổi theo Talent. Follower hiện tại có thể giảm; tổng bài là lũy kế; bài cũ xem được. Chỉ số thực tế giới hạn theo dịch vụ.

Streak/reset hẹn quyết khi vận hành; không tự lấy số trong hình làm giá trị khách duyệt.

Căn cứ: `T19:11,23;M19:11,15;BF19:13` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0563;EV-0575;EV-0596;EV-0600;EV-0625`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP07 – Kết quả và phân tích |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-11, chức năng 3-10; 別紙B (phụ lục B) số 20; 別紙C (phụ lục C) |
| Màn hình [AG] | T-06; M-06, M-07 |
| Tên trong mã nguồn | Follower Tracking |
| Mức sẵn sàng | 🟡 Vàng – giao agent được |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ⚠ S07-04 | ✅ | ⚠ chưa có ô tổng | ✅ | ⚠ đội đề xuất | ⚠ 8-7, 2-4 |

## Mục đích

Hiện số người theo dõi từng mạng và mức đạt so với mục tiêu, trên ứng dụng và màn hình quản trị (§6-11 chức năng 3-10). 別紙B số 20 và 別紙C gọi chức năng này là "フォロワー数の合算の表示" (hiện **tổng** số người theo dõi), nên hiện thêm tổng (S07-04).

## Luồng chính

1. Lấy số mới nhất từ `follower_snapshots` (8-7) và mục tiêu từ `talent_goals` (2-4).
2. **T-06:** mỗi mạng một dòng "3,100 / 10,000人" kèm thanh tiến độ; thêm một dòng tổng 3 mạng (không có thanh, vì mục tiêu đặt theo từng mạng).
3. **M-06:** cột "フォロワー数 IG/TT/YT" như [AG], thêm số tổng.
4. **M-07:** từng mạng: số hiện tại / mục tiêu, thanh tiến độ, mức tăng 7 ngày ("直近7日 +52"), hạn đạt.
5. Ghi "số liệu tính đến …" (S07-02).

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Mạng chưa kết nối | Hiện "—", không tính vào tổng | [AG] M-06 |
| Số người theo dõi TikTok | Lấy `followers_daily` của Audience Insights (`GET /api/uploadposts/audience`), vì trang thống kê không trả số này. Lỗi `tiktok_reconnect_required` thì hiện "—" và chạy luồng mất kết nối (8-6) | Bộ Upload-Post §13.2a |
| Chưa có số liệu | Hiện "—" | [AG] M-06 |
| Đã vượt mục tiêu | Thanh đầy, hiện số thật (ví dụ 12,300 / 10,000) | [Đề xuất nội bộ] |

## Quy tắc và giá trị

| Quy tắc | Loại | Nguồn |
|---|---|---|
| Hiện từng mạng và mức đạt | Chốt | §6-11 |
| Hiện thêm tổng 3 mạng; mục tiêu vẫn theo từng mạng | Đề xuất | S07-04, 別紙B số 20 |

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho IG 3,100, TT 2,400, YT 700, mục tiêu 10,000 mỗi mạng, thì T-06 hiện 3 dòng đúng số, 3 thanh 31%, 24%, 7%, và tổng 6,200.
2. Cho YouTube chưa kết nối, thì YouTube hiện "—" và tổng chỉ cộng 2 mạng.
3. M-07 hiện mức tăng 7 ngày bằng số hôm nay trừ số 7 ngày trước.

## Phụ thuộc

8-7, 2-4, 1-5 (tài năng chỉ thấy của mình).

## Câu hỏi mở

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S07-04 | Hiện thêm tổng 3 mạng | Không | Như đề xuất |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP07: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-11 (3-10), 別紙B số 20, 別紙C. [AG] trang 3 (T-06), trang 7 (M-06, M-07).
