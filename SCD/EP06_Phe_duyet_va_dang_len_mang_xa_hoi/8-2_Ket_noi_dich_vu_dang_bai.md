<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Tài khoản, màn 設定 và khung chung của app Talent

Talent không tự sửa tên, ngày sinh, ảnh đại diện; chỉ Manager đăng ký và sửa (前提 UC-02-4 (tiền đề của UC-02)). Đổi mật khẩu khi đang đăng nhập (nhập mật khẩu hiện tại và mới, quy tắc như T-04): làm nếu nằm trong ngân sách, nếu không phải báo khách trước khi làm. Có đăng xuất trong menu, có hộp xác nhận, sau đó về T-03. Nút ☰ ở T-08 mở màn 「設定」 (cài đặt) gom: đổi mật khẩu, đổi email (theo kết quả No.112), SNS の接続 (T-07), ご利用とお支払い (T-19), モモのアイコン (icon モモ), ログアウト; không có đổi hồ sơ. Bỏ nút 「SNS の接続」「ご利用とお支払い」 khỏi T-08 và bỏ nút 「SNS の接続」 khỏi T-19; mở các việc này từ 設定. Mọi màn có menu dưới (T-08, T-09, T-11, T-13, T-16, T-17) dùng header chung: tên màn bên trái, chuông (mở T-18) và ☰ (mở 設定) bên phải; header T-08 ghi 「ENTAMA」 (tên app chốt họp 27/11, chữ đặt cạnh logo). Nút của SNS đã nối ở T-07 ghi 「接続を解除」. Icon モモ chọn ở hai chỗ (nút ở T-11 và mục ở 設定); đổi thì áp dụng cho mọi chỗ hiện モモ.

**Phần còn mở/giới hạn:** No.112 (Talent đổi email đăng nhập) chưa có trả lời: FCP còn hỏi アデッソ có cần đổi không và ai đổi; hiện chỉ Manager đổi email của 事務所アカウント (tài khoản văn phòng) (No.66). No.113 phụ thuộc ngân sách. Số mẫu icon モモ (đề xuất 3) và quy cách file (đề xuất PNG nền trong, vuông từ 512×512) còn chờ アデッソ.

Căn cứ: QA `Q&A!A108:J108 (No.108); Q&A!A111:J111 (No.111); Q&A!A112:J112 (No.112); Q&A!A113:J113 (No.113); Q&A!A114:J114 (No.114); Q&A!A118:J118 (No.118); Q&A!A127:J127 (No.127); Q&A!A128:J128 (No.128); Q&A!A129:J129 (No.129); Q&A!A131:J131 (No.131); Q&A!A135:J135 (No.135)`; `EV-1381` / `DEC-0043`.

### Màn quản lý: số hiệu màn, danh sách, số liệu và mục tiêu

Số hiệu màn quản lý theo 要件定義書; 全画面案1 (bản vẽ màn quản lý 20/11) chỉ dùng làm giao diện; số hiệu và cấu trúc màn theo 要件定義書 và 画面定義書, là chuẩn cho thiết kế, phát triển, kiểm thử, nghiệm thu. Không làm M-11 「使ってはいけない言葉が入っていた投稿の確認」 của 全画面案1 (業務要件13-2). M-14 (thêm, đổi nhóm) và M-17 (nhập chỉ thị qua hội thoại AI) của 要件定義書 làm đúng mục màn. Giá ước tính mỗi lần tạo video: ô nhập số ở màn 全体の設定 (cài đặt chung), hiển thị ở T-14, không hiện số giây. M-06 hiện người đang chờ duyệt với trạng thái 「申し込み中」 (cột trạng thái và bộ lọc); bấm mở M-03; thẻ đơn ở M-02 mở M-06 đã lọc; duyệt thì thành 利用前, từ chối thì không hiện. M-11 đổi 「今月のご利用」 thành 「月ごとのご利用」 có chọn tháng, mặc định tháng hiện tại. M-07 「SNS の接続」 hiện tên tài khoản lấy lúc nối; 接続切れ (mất kết nối) vẫn hiện tên của lần nối cuối. Mục tiêu follower giữ theo từng SNS (mặc định 1 vạn mỗi SNS, Manager đổi theo Talent); thanh tiến độ ở M-07/T-08 so với mục tiêu từng SNS; không làm mục tiêu chung. Làm nếu trong ngân sách (vượt thì báo công việc và chi phí trước khi làm): bảng số liệu theo ngày và theo SNS ở M-07 (7/30/90 ngày, phân trang, xuất CSV); thẻ chỉ xem 「タレントのアプリの設定」 ở M-11.

**Phần còn mở/giới hạn:** Thiết kế Figma hiện vẽ mục tiêu chung (デザインFB mục SEQ 25) — phải sửa lại theo từng SNS. Giờ chốt số follower trong thiết kế ghi 6:00, khác ghi chú "0:00 mỗi ngày" (mục SEQ 8) — chưa quyết. Bảng theo ngày (No.139) cần job lấy số liệu mỗi ngày theo SNS, đã thuộc 業務要件6-5 nhưng phần màn có điều kiện ngân sách.

Căn cứ: QA `Q&A!A110:J110 (No.110); Q&A!A139:J139 (No.139); Q&A!A140:J140 (No.140); Q&A!A142:J142 (No.142); Q&A!A143:J143 (No.143); Q&A!A144:J144 (No.144); Q&A!A145:J145 (No.145)`; `EV-1384` / `DEC-0046`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- QA26112026 -->
## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Ngắt hoặc đổi SNS còn lịch

Chặn ngắt kết nối hoặc đổi tài khoản của đúng SNS còn bài đã đặt lịch. Hiện danh sách bài liên quan để Talent tự huỷ trước rồi mới ngắt; không bắt buộc chỉ Manager huỷ. T-07 có nút 「接続を解除」. SNS không có lịch không chịu chặn này.

**Phần còn mở/giới hạn:** Không áp dụng thao tác người dùng này để suy cách xử lý SNS tự hết hạn/mất kết nối; cơ chế phát hiện do đội/provider.

Căn cứ: QA `Q&A!A95:J95 (No.95)`; `EV-1346` / `DEC-0030`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

<!-- DELIVERY24112026 -->
## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. [Báo cáo và hash](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). Chưa là baseline/AC đã duyệt.

### TikTok: giữ đăng trực tiếp

Nguồn ghi tiếp tục đăng trực tiếp qua Upload-Post, không gửi nháp; giữ lịch/autopost và không thêm ô Talent chọn phạm vi công khai từng bài. Nguồn đồng thời ghi câu trả lời TikTok và Upload-Post khác nhau.

**Còn mở/giới hạn:** Đây là hướng đi và lời thuật lại của nguồn, không chứng minh TikTok duyệt mô hình. Giữ rủi ro hạn chế bài/tài khoản và kiểm provider; không ghi tuân thủ đã xác minh. Căn cứ: `KS 20261122!G20:H24 (No.19–23)`; `EV-1320`; QA No.70;QA No.71;TR-8-2;TR-8-3;TR-8-4.

<!-- /DELIVERY24112026 -->

# 8-2 Kết nối dịch vụ đăng bài

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**TikTok: tách gửi nháp và đăng công khai — PROPOSAL của nguồn:** Đề nghị gửi TikTok vào inbox/nháp để Talent hoàn tất trong app, thay nhánh tự động không xác nhận; nguồn đề nghị Instagram/YouTube giữ hai chế độ. **Giới hạn:** Chưa chọn phương án thay thế quyết định hai chế độ đã có. Gửi nháp chưa phải đã đăng; cần kiểm đồng ý trước khi gửi, quyền upload, ảnh/video, lịch, caption và đối soát. Draft không tự giải quyết điều kiện sử dụng cho agency. Nguồn `ISS22-P PDFtrang2; ISS22-P PDFtrang3; ADV22 PDFtrang5; ADV22 PDFtrang10`; EV `EV-1242;EV-1243;EV-1256;EV-1261`.

**Đồng ý và quyền riêng tư theo từng SNS — PROPOSAL của nguồn:** Đề nghị hiện tài khoản TikTok, cho người dùng chọn mức công khai không chọn sẵn, cấu hình tương tác/nội dung thương mại và ghi nhận nội dung, media, SNS, thời điểm đồng ý. **Giới hạn:** OAuth kết nối không đồng nghĩa đồng ý cho từng nội dung. Cần UI và phiên bản nội dung được xác nhận; chưa tự thêm schema/API hoặc quyền Manager xác nhận thay. Nguồn `ISS22-P PDFtrang3; ISS22-P PDFtrang7; ISS22-P PDFtrang10`; EV `EV-1243;EV-1247;EV-1250`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Đối chiếu nguồn hiện hành — 20/11/2026

Mở màn login/cho phép của từng SNS, không mở giao diện dịch vụ đăng; quay về T-07. Một tài khoản mỗi SNS; business/creator Instagram; không cần nối đủ 3 SNS.

Luồng nhà cung cấp/48 h là thiết kế tích hợp phải kiểm, không hỏi khách chọn API hoặc khẳng định đã kiểm tài khoản thật.

Căn cứ: `T19:10,26;BF19:5` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0562;EV-0578;EV-0617`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP06 – Phê duyệt và đăng lên mạng xã hội |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-10, chức năng 8-2; §8; UC-03, UC-08 前提 |
| Màn hình [AG] | T-05 (kết nối), T-04 (bước 4), T-06; M-06, M-07 (trạng thái kết nối) |
| Tên trong mã nguồn | Posting Service Connection |
| Mức sẵn sàng | 🔴 Đỏ – chưa kiểm chứng luồng kết nối của Upload-Post; chưa chốt lúc nào đăng ký tài năng (S06-02) |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ⚠ S06-02 | ⚠ đội đề xuất | ✅ | ⚠ đội đề xuất | ✅ | ❌ kiểm chứng | ⚠ đội đề xuất | ⚠ 1-1 |

## Mục đích

Đăng ký tài năng với Upload-Post, rồi cho tài năng tự đăng nhập Instagram, TikTok, YouTube để kết nối qua màn kết nối riêng của Upload-Post. Trạng thái kết nối hiện ở ứng dụng và màn hình quản trị (§6-10 chức năng 8-2).

## Luồng chính

1. Tạo mapping với dịch vụ đăng theo thiết kế đội; mốc tạo profile/phí cần kiểm provider, không suy đã được khách duyệt.
2. Talent chọn nối/nối lại ở T-07 (SD-T19 trang10). Hệ thống phối hợp dịch vụ đăng qua API, mở màn đăng nhập/cho phép của chính SNS. Không mô tả Talent đăng nhập trên giao diện Upload-Post.
3. Talent cho phép SNS; quay T-07, hiển thị trạng thái hoặc lý do thất bại. Instagram cần business/creator.
4. Mỗi SNS một tài khoản; không buộc nối đủ ba; unit được coi là office.
5. Thời hạn/link riêng48giờ trong YK2 là điểm thiết kế cần đối chiếu với cơ chế mới, không đặt như hành vi khách bắt buộc ở màn19/11.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Đường dẫn hết hạn | Bấm lại để tạo đường dẫn mới | §6-10 |
| Tạo hồ sơ trên Upload-Post lỗi | Thử lại qua hàng đợi; nút SNS をつなぐ tạm khóa, ghi "đang chuẩn bị" | §9-3 |
| Instagram là tài khoản cá nhân | Upload-Post báo lỗi; hiện hướng dẫn chuyển sang tài khoản doanh nghiệp hoặc nhà sáng tạo | [AG] T-05 |
| Kết nối 2 tài khoản cùng một mạng | Không cho; chỉ một tài khoản mỗi mạng | §6-10, [KS] 確認10 |
| Chỉ nối 1–2 mạng | Vẫn dùng được; chỉ đăng lên mạng đã nối | 確認11 (giả định) |
| Không đọc được trạng thái khi quay về | Hỏi lại định kỳ vài phút; nút "cập nhật" ở T-05 | [Đề xuất nội bộ] |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Hạn đường dẫn kết nối | 48 giờ | Chốt (giá trị của Upload-Post, kiểm chứng) | §6-10 |
| Mỗi mạng một tài khoản; tài khoản của nhóm (ユニット) coi là tài khoản công ty | — | Chốt ([KS] 確認10) | §6-10 |
| Phí Upload-Post theo số tài năng đã đăng ký | — | Chốt | UC-08 前提 |

## Dữ liệu [Đề xuất nội bộ]

`uploadpost_profiles`: `talent_id`, `profile_id`, `created_at`, `deleted_at`. `sns_connections`: `talent_id`, `platform`, `status` (`connected`, `not_connected`, `disconnected`), `account_name`, `checked_at`.

## Màn hình

T-05: ba dòng mạng kèm trạng thái, nút SNS をつなぐ, câu "đường dẫn dùng được 48 giờ" ([AG] trang 3).

## Tích hợp

Upload-Post: tạo và xóa hồ sơ, tạo đường dẫn kết nối, đọc trạng thái kết nối. Tất cả phải kiểm chứng (danh sách ở file câu hỏi).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho tài năng vừa đăng ký thanh toán, thì có hồ sơ trên Upload-Post và nút SNS をつなぐ dùng được.
2. Cho tài năng nối Instagram và TikTok, thì T-05 và M-07 hiện hai mạng 接続済み, YouTube これから.
3. Cho đường dẫn quá 48 giờ, thì bấm lại được đường dẫn mới.
4. Cho tài năng chuyển sang 利用終了, thì hồ sơ trên Upload-Post bị xóa.

## Phụ thuộc

1-1 (sự kiện thanh toán), 6-2 (bước 4 của hướng dẫn), 7-3 (利用終了).

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認9, 10, 11.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S06-02 | Đăng ký tài năng với Upload-Post lúc nào | Có | Khi chuyển sang 利用中 |
| S01-03 | Xóa hồ sơ khi tài năng ngừng | Không | Xóa |

Câu hỏi gửi khách, danh sách kiểm chứng Upload-Post, đề xuất và kiểm tra phạm vi của cả EP06: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-10 (8-2), §8, §9-3, UC-03, UC-08 前提, 確認9–11. [AG] trang 2 (T-04), trang 3 (T-05).

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.23, CR-20: **không làm** ([KS] 確認10). Mỗi mạng một tài khoản; tài khoản của nhóm (ユニット) coi là tài khoản công ty.

</details>
