<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Thanh toán: キャリア決済, phí video, 支払い待ち

アデッソ cần キャリア決済 (thanh toán qua nhà mạng); Square không hỗ trợ nên phải gấp rút tìm đơn vị trung gian thanh toán khác có hỗ trợ (04/12, No.157, 159). T-06 hiện cả nút キャリア決済 và nút thẻ tín dụng (02/12, No.4, SEQ 39). Tiêu chí nghiệm thu 11-4 (別紙A (phụ lục A) 1-1) đổi thành "các phương thức mà đơn vị trung gian hỗ trợ" (No.159 phương án A; FCP đã sửa). Tạo video tính 1 lượt khi gửi yêu cầu; video không tạo được thì không tính lượt, không thu tiền (No.158 phương án A; FCP đã sửa 要件定義書 cho thống nhất). T-14 bỏ chữ 「（目安）」 (ước tính) vì thu đúng số tiền đặt ở M-18 (SEQ 53). M-07 hiện rõ nhãn 「月額の支払い済み」 (đã trả phí tháng) (04/12, SEQ 45).

**Phần còn mở/giới hạn:** Phí video thu gộp cuối tháng hay thu mỗi lần: chưa chốt, quyết sau khi chọn đơn vị trung gian (No.49, 157). No.151 (bài đã đặt lịch có đăng trong lúc 支払い待ち (chờ thanh toán) không) ghi chưa chốt trên sheet Q&A; nhưng nhận xét FCP ở `Schedule_List scope.xlsx` (SP1_Scope, AC-1-4-04) trích 業務要件11-7: tháng đầu 支払い待ち vẫn dùng bình thường; quá 1 tháng thì dừng AIコーチ, tạo video và đặt lịch mới, còn bài đã đặt lịch vẫn đăng. Như vậy là phương án B cộng thêm 1 tháng ân hạn, khác No.86 ② và khác No.63; cần FCP xác nhận để đóng No.151. Lịch trình ghi mốc 1 (chọn đơn vị trung gian, nộp hồ sơ Square) là 完了 (xong), nay phải mở lại. Câu 「ご請求の金額は、表示の金額と変わる場合があります」 và tên mục ở M-18 chưa đổi.

Căn cứ: QA `Q&A!A5:J5 (No.4); Q&A!A50:J50 (No.49); Q&A!A151:J151 (No.151); Q&A!A157:J157 (No.157); Q&A!A158:J158 (No.158); Q&A!A159:J159 (No.159); デザインFB!A13:K13 (SEQ 12); デザインFB!A36:K36 (SEQ 39); デザインFB!A40:K40 (SEQ 45); デザインFB!A48:K48 (SEQ 53)`; `EV-1393` / `DEC-0054`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Màn quản lý: số hiệu màn, danh sách, số liệu và mục tiêu

Số hiệu màn quản lý theo 要件定義書; 全画面案1 (bản vẽ màn quản lý 20/11) chỉ dùng làm giao diện; số hiệu và cấu trúc màn theo 要件定義書 và 画面定義書, là chuẩn cho thiết kế, phát triển, kiểm thử, nghiệm thu. Không làm M-11 「使ってはいけない言葉が入っていた投稿の確認」 của 全画面案1 (業務要件13-2). M-14 (thêm, đổi nhóm) và M-17 (nhập chỉ thị qua hội thoại AI) của 要件定義書 làm đúng mục màn. Giá ước tính mỗi lần tạo video: ô nhập số ở màn 全体の設定 (cài đặt chung), hiển thị ở T-14, không hiện số giây. M-06 hiện người đang chờ duyệt với trạng thái 「申し込み中」 (cột trạng thái và bộ lọc); bấm mở M-03; thẻ đơn ở M-02 mở M-06 đã lọc; duyệt thì thành 利用前, từ chối thì không hiện. M-11 đổi 「今月のご利用」 thành 「月ごとのご利用」 có chọn tháng, mặc định tháng hiện tại. M-07 「SNS の接続」 hiện tên tài khoản lấy lúc nối; 接続切れ (mất kết nối) vẫn hiện tên của lần nối cuối. Mục tiêu follower giữ theo từng SNS (mặc định 1 vạn mỗi SNS, Manager đổi theo Talent); thanh tiến độ ở M-07/T-08 so với mục tiêu từng SNS; không làm mục tiêu chung. Làm nếu trong ngân sách (vượt thì báo công việc và chi phí trước khi làm): bảng số liệu theo ngày và theo SNS ở M-07 (7/30/90 ngày, phân trang, xuất CSV); thẻ chỉ xem 「タレントのアプリの設定」 ở M-11.

**Phần còn mở/giới hạn:** Thiết kế Figma hiện vẽ mục tiêu chung (デザインFB mục SEQ 25) — phải sửa lại theo từng SNS. Giờ chốt số follower trong thiết kế ghi 6:00, khác ghi chú "0:00 mỗi ngày" (mục SEQ 8) — chưa quyết. Bảng theo ngày (No.139) cần job lấy số liệu mỗi ngày theo SNS, đã thuộc 業務要件6-5 nhưng phần màn có điều kiện ngân sách.

Căn cứ: QA `Q&A!A110:J110 (No.110); Q&A!A139:J139 (No.139); Q&A!A140:J140 (No.140); Q&A!A142:J142 (No.142); Q&A!A143:J143 (No.143); Q&A!A144:J144 (No.144); Q&A!A145:J145 (No.145)`; `EV-1384` / `DEC-0046`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- QA26112026 -->
## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Đơn giá, ghi lượt và điều chỉnh phí video

Manager đặt một đơn giá video chung tại cài đặt toàn hệ thống M-18 ❺; Adesso quyết giá cụ thể sau kiểm Kling. Lượt tính theo giá tại thời điểm 依頼, đổi giá không tính lại lượt cũ. Lỗi dịch vụ trừ lượt ngay khi báo lỗi; nếu đã tổng hợp thì trừ vào kỳ sau. Yêu cầu sau ngày chốt kỳ vào kỳ sau, theo ngày 依頼. Tổng hợp phí video tháng vào cuối hoặc đầu tháng để chuyển Square.

**Phần còn mở/giới hạn:** No.2 vẫn Open về số tiền; No.4/49 còn chờ khả năng Square và ngày chốt cụ thể. Không đồng nhất đơn giá thu Talent với chi phí provider.

Căn cứ: QA `Q&A!A3:J3 (No.2); Q&A!A62:J62 (No.62)`; `EV-1342` / `DEC-0026`.

### Chu kỳ và nhà cung cấp còn mở

Square là hướng tích hợp đang được FCP xem xét theo trả lời26/11; phí tháng cố định trả trước, không chia theo ngày. Ngày thu tháng, ngày bắt đầu thu và ngày tổng hợp phí video chưa chốt; xác định sau kiểm khả năng cổng.

**Phần còn mở/giới hạn:** Không chốt GMO, không khẳng định Square hỗ trợ carrier hoặc phí video hậu trả. No.4/49 vẫn Open; việc kiểm kỹ thuật thuộc FCP/provider. No.53 Close không đồng nghĩa đã chốt ngày bắt đầu thu.

Căn cứ: QA `Q&A!A5:J5 (No.4); Q&A!A50:J50 (No.49); Q&A!A53:J53 (No.53)`; `EV-1343` / `DEC-0027`.

### Kết thúc sử dụng và khoản phí cuối

Talent đã 利用終了 không trở lại 利用中 trực tiếp; email còn đăng ký không được đăng ký lại trong thời gian giữ dữ liệu. Dữ liệu Talent/office giữ 6 tháng rồi tự xoá. Có phí đã phát sinh chưa thu vẫn được kết thúc ngay; thu khoản cuối (phí tháng cuối và video) một lần ở lần thu tiếp theo, sau đó ngừng thu.

**Phần còn mở/giới hạn:** No.98 mới chấp thuận việc kết thúc và khoản thu cuối; có lưu lịch sử thu tiền riêng trong OS và giữ bao lâu còn chờ Adesso (KS20261122 No.36). Không tự xoá hoặc giữ vô hạn dữ liệu tài chính.

Căn cứ: QA `Q&A!A69:J69 (No.69); Q&A!A94:J94 (No.94); Q&A!A98:J98 (No.98)`; `EV-1345` / `DEC-0029`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

<!-- DELIVERY24112026 -->
## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. [Báo cáo và hash](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). Chưa là baseline/AC đã duyệt.

### Cổng thanh toán

G17 ghi khách thông báo qua điện thoại sau họp sẽ chọn Square; GMO trong YK3 §2-4-11 và sheet dự án là ứng viên cũ.

**Còn mở/giới hạn:** Ngày cuộc điện thoại chưa rõ; chưa chứng minh đã ký/xét duyệt. Đội/provider kiểm Square đáp ứng nhà mạng, trả trước, phí biến đổi, giữa kỳ, quá hạn và lịch sử. Không mặc định Square hỗ trợ các yêu cầu này. Căn cứ: `KS アクション一覧!B17:G17 (No.16)`; `EV-1312`; QA No.46;QA No.49;QA No.86;TR-1-1;TR-5-4.

### Giới hạn chi tiêu dưới18

Nguồn ghi quyết định24/11: không đặt trần chi tiêu riêng cho Talent dưới18.

**Còn mở/giới hạn:** Không suy bỏ kiểm soát sử dụng kỹ thuật hoặc điều kiện tuổi của SNS/provider; không phải xác nhận pháp lý. Căn cứ: `KS 20261122!G5:I5 (No.4)`; `EV-1316`; QA No.60;TR-5-4.

### YK3: video tính lượt

Nguồn vừa nói thời điểm tính lượt còn chờ kiểm chứng, vừa mô tả nút tạo tính1lượt lúc yêu cầu; mục thanh toán loại video tạo lỗi khỏi số lượt.

**Còn mở/giới hạn:** Giữ điểm chưa nhất quán về ghi nhận/đảo lượt/phí khi lỗi; không tự chọn lúc request hay thành công. Tiếp tục No.60 và thiết kế provider. Căn cứ: `YK3 §2-4-8 w:p475,485; §2-4-11 w:p644`; `EV-1330`; QA No.60;TR-5-4;TR-5-1.

<!-- /DELIVERY24112026 -->

# 5-4 Đếm số lần tạo video và thu gộp với phí tháng

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Đồng ý phụ huynh và trần phí theo tuổi — PROPOSAL của nguồn:** Đề nghị quản lý liên hệ và ghi nhận đồng ý phụ huynh cho dưới 18 tuổi, phạm vi sử dụng media, trần phí và mục tiêu khác cho dưới 16 tuổi. **Giới hạn:** Khác KS確認事項 F38: Adesso lấy đồng ý ngoài app, hệ thống không lưu. Khách/chuyên trách cần quyết quyền, retention và chính sách tuổi; chưa xác minh toàn bộ nhận định pháp lý hoặc triển khai lưu. Nguồn `ISS22-P PDFtrang6; ISS22-P PDFtrang10; ADV22 PDFtrang3; ADV22 PDFtrang10`; EV `EV-1246;EV-1250;EV-1254;EV-1261`.

**Trần phí và nhận định đã giải quyết thanh toán — FACT của nguồn:** Bảng hiện trạng mới ghi có trần video/tháng; phần so sánh ghi thanh toán đã giải quyết bằng thẻ. **Giới hạn:** QA No.3/17 và CR-12/16 nói không có trần video/AI tự dừng. Không dùng mô tả hồi tố để đảo chính sách. KS F25 chỉ ghi GMO là ứng viên; có phương thức thẻ không chứng minh cổng đã ký hoặc tích hợp. Nguồn `ISS22-P PDFtrang2; ISS22-P PDFtrang7`; EV `EV-1242;EV-1247`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Trả trước và quá hạn:** Phí tháng theo hướng trả trước; nguồn ghi đang xem xét dừng sử dụng nếu1tháng chưa thanh toán. **Còn mở/giới hạn:** “検討します” chưa chốt tự khóa sau1tháng. Chu kỳ cụ thể, khả năng cổng và No.46/49/86 còn mở; không tự xây retry hay thu sau. Nguồn `KS 確認事項!K104;20261120!F24`; bằng chứng `EV-0978`.

- **Phí video office:** Nguồn quyết định20/11 ghi không tính tiền tạo video của tài khoản văn phòng. **Còn mở/giới hạn:** Không thu tiền tài khoản office không đồng nghĩa chi phí provider bằng0. Đối chiếu QA No.48 cũ về quyết toán nội bộ; chưa tự xóa thống kê lượt. Nguồn `KS 確認事項!K112`; bằng chứng `EV-0985`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

Phí tháng cộng phí video; giá AI video từ lượt đầu; tạo lại tính thêm, lỗi dịch vụ không tính. Không lưu thẻ; đổi thanh toán/lịch sử qua nhà cung cấp.

Chưa chốt trả trước/sau, ngày bắt đầu tính phí, cổng chính thức; Square ở H105 là nhận định cần provider kiểm, không tự chọn GMO hay Square/thu ngay/ngày 1/thử lại 3 ngày.

Căn cứ: `T19:9,20,21,25,26;M19:15;BF19:15;KS:20261120:23,24,25,26` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0561;EV-0572;EV-0573;EV-0577;EV-0578;EV-0600;EV-0627`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP08 – Thu phí |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-3, chức năng 5-4; §5-4 (hình 5-3); UC-06 前提 (tiền đề) |
| Màn hình [AG] | T-11, T-12, T-15; M-06, M-10 (今月のご利用: 動画生成回数) |
| Tên trong mã nguồn | Video Usage Billing |
| Mức sẵn sàng | 🔴 Đỏ – chưa có đơn giá; chưa rõ đơn giá cố định hay theo chi phí thật (B9); chưa có chỗ nhập đơn giá (S08-06) |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ❌ đơn giá, B9 | ✅ | ⚠ S08-06 | ⚠ GMO (1-1) | ⚠ đội đề xuất | ⚠ 5-1, 1-1 |

## Mục đích

Hiện đơn giá mỗi lần tạo video trên màn tạo video. Tính một lần khi tài năng xác nhận yêu cầu; tạo lại cũng tính; dịch vụ tạo lỗi thì không tính. Cộng phí video của tháng vào phí tháng. Tài năng xem số lần và tổng tiền trong ứng dụng; quản lý xem theo từng tài năng; tài khoản công ty chỉ đếm, không thu (§6-3 chức năng 5-4).

## Luồng chính

1. 5-1 tạo một lần tạo, lưu `unit_price_jpy` tại thời điểm yêu cầu, `billable = true`.
2. Lỗi phía dịch vụ xác định không tính lượt. Timeout15phút là ngưỡng kỹ thuật đề xuất, không tự biến kết quả chưa rõ thành không tính phí; tiếp tục No.62 và đối soát đội.
3. Tổng tháng = số lần `billable` trong tháng × đơn giá đã lưu ở từng lần (B9: đơn giá cố định).
4. T-11, T-12: số lần tháng này; T-15: tổng dự kiến (phí tháng + phí video).
5. M-06, M-10: số lần và tiền tháng này của từng tài năng; tài khoản công ty hiện số lần, không có tiền phải thu.
6. Ngày thu/kỳ video và ghép phí chờ quyết định ở1-1; không mặc định thu tháng trước vào ngày1.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Đổi đơn giá giữa tháng | Lần tạo trước đó giữ giá cũ | [Đề xuất nội bộ] |
| Quản lý tạo thay | Tính cho tài năng đó, ghi người bấm | B8 |
| Lần tạo bắc qua cuối tháng | Tính vào tháng của thời điểm yêu cầu | [Đề xuất nội bộ] |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Tính từ lần đầu, không có lượt miễn phí, không có trần tháng | — | Chốt | §5-4 |
| Tạo lại cũng tính; dịch vụ lỗi không tính | — | Chốt | §5-4, §6-3 |
| Đơn giá | アデッソ quyết | ❌ chưa có | UC-06 前提 |
| Cảnh báo "số tiền thu có thể khác" | Bỏ nếu đơn giá cố định | Đề xuất | B9 |
| Chỗ nhập đơn giá | M-17, một mức chung | Đề xuất | S08-06 |

## Dữ liệu

`video_jobs` (5-1): `billable`, `unit_price_jpy`, `requested_at`. `invoices` (1-1): `video_count`, `video_jpy`. Đơn giá: cài đặt chung (C-02).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho 3 lần tạo, 1 lần lỗi, đơn giá 500, thì T-15 hiện phí video 1.000 yên và M-10 hiện 2 lần.
2. Cho đổi đơn giá từ 500 sang 600 giữa tháng, thì lần trước giữ 500, lần sau 600.
3. Cho tài khoản công ty tạo 4 lần, thì M-06 hiện 4 lần và không có hóa đơn.

## Phụ thuộc

5-1, 1-1, C-02.

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認49, 51.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| — | Đơn giá mỗi lần | Có | Hiện "¥—" |
| B9 | Đơn giá cố định, bỏ cảnh báo | Có | Cố định |
| S08-06 | Nhập đơn giá ở M-17 | Không | Như đề xuất |
| B8 | Quản lý tạo thay thì tính cho tài năng | Không | Như B8 |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP08: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §5-4 (hình 5-3), §6-3 (5-4), UC-06 前提, 確認49, 51. [AG] trang 4 (T-11, T-12), trang 5 (T-15), trang 8 (M-10).

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.1, No.3 (đã chốt): đếm lúc gửi yêu cầu, tạo lại cũng tính, lỗi phía dịch vụ không tính; không lượt miễn phí, không trần. CR-09: video quản lý tạo thay tính cho tài năng đó.
- Q&A No.62 (đang hỏi): tính theo đơn giá tại lúc gửi yêu cầu; lượt lỗi trừ ngay khi dịch vụ báo lỗi.


</details>

</details>
