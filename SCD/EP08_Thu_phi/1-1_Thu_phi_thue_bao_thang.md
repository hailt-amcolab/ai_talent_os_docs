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

### Trang chủ, thông báo và số liệu của Talent

Khi AI coach bắt đầu (Manager bấm 「登録完了」) thì đưa ngay 3 chủ đề và チャレンジ đầu tiên, không đợi sáng hôm sau. Trước khi AI coach bắt đầu, ホーム hiện lời kiểu 「モモが準備しています。準備ができたらお知らせします」. Dải thông báo chung ngay dưới header ở các màn có menu dưới khi chưa nối SNS, SNS bị ngắt, hoặc không xác nhận được thanh toán: bấm mở T-07 hoặc T-19; mỗi lúc chỉ một dải, ưu tiên lỗi thanh toán; tự ẩn khi xử lý xong; vẫn gửi thông báo ở T-18. Nhắc nối SNS ở ホーム dùng chính dải này, không hiện trùng. T-19 hiện thông báo lỗi thanh toán, văn bản kiểu 「お支払いを確認できなかったため、ご利用を止めています。お支払いを確認できたら、自動で再開します」 (việc dừng theo No.63). T-18: thông báo chưa đọc có nền hồng và chấm; chỉ chuyển đã đọc khi bấm từng thông báo. T-17: hiện tổng 4 số (見られた回数・いいね・コメント・保存) và mở ra bảng từng SNS; SNS không lấy được ghi 「—」, tổng chỉ cộng các SNS lấy được. Lọc và sắp xếp ở T-16/T-17/T-18: làm nếu trong ngân sách. T-08 thôi hiện 「続けて投稿（◯日）」 (số ngày đăng liên tục), thay bằng 「目標達成（%）」 (mức đạt mục tiêu); số ngày đăng liên tục vẫn tính để dùng ở chỗ khác.

**Phần còn mở/giới hạn:** Cách tính 目標達成(%) chưa có: mục tiêu theo từng SNS (No.145) nên đội phải trình cách tính kèm thiết kế. No.133 phụ thuộc ngân sách. Cột Status vẫn Open.

Căn cứ: QA `Q&A!A115:J115 (No.115); Q&A!A116:J116 (No.116); Q&A!A117:J117 (No.117); Q&A!A124:J124 (No.124); Q&A!A125:J125 (No.125); Q&A!A126:J126 (No.126); Q&A!A133:J133 (No.133); Q&A!A135:J135 (No.135); Q&A!A146:J146 (No.146)`; `EV-1382` / `DEC-0044`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- QA26112026 -->
## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Chờ thanh toán và khôi phục

Khi Square thanh toán lại mà vẫn chưa xác nhận được thanh toán, báo Talent và Manager rồi tự chuyển 支払い待ち (Chờ thanh toán). Dừng AI coach, tạo video và đăng bài; vẫn thu phí tháng. Talent vẫn đăng nhập để đổi phương thức thanh toán. Xác nhận đã thanh toán thì tự trở lại 利用中. Trong lúc dừng không đăng; các bài lỡ giờ không tự đăng bù sau mở lại. Dùng cơ chế thu lại của cổng nếu có, không làm cơ chế thu lại riêng.

**Phần còn mở/giới hạn:** Thay đúng câu trả lời No.46 về không tự dừng. Không tự đặt số lần/ngày thu lại vì No.4/49 còn chờ kiểm Square. H86 bản Việt nói rõ bài tương lai tiếp tục; G86 không mô tả riêng chi tiết đó, không suy phục hồi các bài đã huỷ vì lý do khác.

Căn cứ: QA `Q&A!A63:J63 (No.63); Q&A!A86:J86 (No.86)`; `EV-1341` / `DEC-0025`.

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

<!-- /DELIVERY24112026 -->

# 1-1 Thu phí thuê bao tháng

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Trần phí và nhận định đã giải quyết thanh toán — FACT của nguồn:** Bảng hiện trạng mới ghi có trần video/tháng; phần so sánh ghi thanh toán đã giải quyết bằng thẻ. **Giới hạn:** QA No.3/17 và CR-12/16 nói không có trần video/AI tự dừng. Không dùng mô tả hồi tố để đảo chính sách. KS F25 chỉ ghi GMO là ứng viên; có phương thức thẻ không chứng minh cổng đã ký hoặc tích hợp. Nguồn `ISS22-P PDFtrang2; ISS22-P PDFtrang7`; EV `EV-1242;EV-1247`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Cổng thanh toán và đầu việc provider:** Có thanh toán nhà mạng; GMO là ứng viên, cần quyết sớm. Nhà mạng không hỗ trợ thì dùng thẻ hoặc PayPay theo nguồn. Đội tổng hợp câu hỏi cổng về trả trước, phí biến đổi, giữa kỳ và chưa thanh toán, đổi phương thức/lịch sử. **Còn mở/giới hạn:** GMO chưa được chọn/ký; không suy PayPay đã được duyệt toàn bộ hoặc tích hợp đã hoạt động. Nguồn `KS 確認事項!K100;確認事項!K105;20261120!F25:F27`; bằng chứng `EV-0979`.

- **Trả trước và quá hạn:** Phí tháng theo hướng trả trước; nguồn ghi đang xem xét dừng sử dụng nếu1tháng chưa thanh toán. **Còn mở/giới hạn:** “検討します” chưa chốt tự khóa sau1tháng. Chu kỳ cụ thể, khả năng cổng và No.46/49/86 còn mở; không tự xây retry hay thu sau. Nguồn `KS 確認事項!K104;20261120!F24`; bằng chứng `EV-0978`.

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
| Mục [YK2] | §6-3, chức năng 1-1; §5-4 (hình 5-3); UC-11, UC-11 前提 (tiền đề); §8 |
| Màn hình [AG] | T-04 (bước 3), T-15 (ご利用とお支払い); M-02 (支払いの失敗), M-10 |
| Tên trong mã nguồn | Monthly Subscription Billing |
| Mức sẵn sàng | 🔴 Đỏ – chưa biết GMO có thu được số tiền thay đổi mỗi tháng không (chờ 確認49), chưa có mức phí, ngày chốt, ngày thu (S08-01, S08-02) |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ⚠ S08-02 | ⚠ S08-03 | ❌ S08-01, S08-02 | ⚠ đội đề xuất | ✅ | ❌ GMO chưa kiểm chứng | ⚠ đội đề xuất | ⚠ 5-4 |

## Mục đích

Thu phí tháng của tài năng qua GMO Payment Gateway (thanh toán qua nhà mạng hoặc thẻ). Hóa đơn tháng = phí tháng + số lần tạo video × đơn giá (hình 5-3). Thu lỗi thì báo tài năng và quản lý, không tự dừng sử dụng. Tài năng đổi được cách thanh toán; xem lịch sử ở trang của GMO (§6-3 chức năng 1-1).

## Tác nhân và quyền

- Tài năng: đăng ký và đổi cách thanh toán trên trang của GMO; xem số tiền dự kiến ở T-15.
- Hệ thống: tính tiền, gửi yêu cầu thu, nhận kết quả.
- Quản lý: nhận báo thu lỗi, quyết có dừng sử dụng không (UC-11).
- Tài khoản công ty: không bị thu (1-2).

## Luồng chính

1. Đăng ký/đổi thanh toán và xem lịch sử tại trang nhà cung cấp; hệ thống không lưu số thẻ. Chưa chọn cổng chính thức: GMO trong tài liệu là dự kiến, Square tại KS H105 mới là ghi chú cần kiểm.
2. Đăng ký phương thức xong tự kích hoạt và tạo folder theo SD-T19 trang8–9; không suy đăng ký đồng nghĩa đã thu tiền.
3. Tổng hóa đơn gồm phí tháng và phí video hợp lệ. Trả trước/sau, ngày bắt đầu/kỳ thu, khả năng thu số tiền biến đổi còn KS20261120 No.23–26 và QA No.4/53.
4. Không chốt thu ngay kỳ đầu, ngày1 hay thử lại sau3ngày từ giả định cũ. Đội đề xuất lịch/đối soát sau khi có quyết định và bằng chứng provider.
5. Thu lỗi báo Talent/Manager; Manager quyết định dừng. Tạm dừng nợ và phí trong thời gian dừng còn No.63.
6. Talent xem dự kiến, lượt video và link đổi thanh toán/lịch sử tại T-19 (SD-T19 trang25).

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| GMO không thu được số tiền thay đổi qua nhà mạng | Thu phí tháng bằng thu định kỳ cố định; phí video thu riêng một lần mỗi tháng | S08-04 (phương án dự phòng); chờ 確認49 |
| Tài năng hủy ở trang GMO | Bước 3 của hướng dẫn chưa xong; AIコーチ chưa dùng được | 6-2 |
| Kết quả từ GMO đến hai lần | Xử lý một lần (khóa theo mã giao dịch) | [Đề xuất nội bộ] |
| Tài năng chuyển sang 利用終了 giữa tháng | Không thu tháng sau; tháng này đã thu trọn (khách ghi đồng ý ở 確認50, chưa chốt). Phí video tháng đó thu vào lần thu cuối | S08-05 |
| GMO ngừng dịch vụ | Không đăng ký thanh toán mới được; lần thu tháng dời tới khi GMO chạy lại | §9-3 |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Hóa đơn tháng | Phí tháng + số lần tạo video × đơn giá | Chốt | §5-4 (hình 5-3) |
| Phí tháng | Theo hợp đồng giữa アデッソ và tài năng | ❌ chưa có số | Hình 5-3, §2-3, S08-01 |
| Cách thanh toán | Qua nhà mạng hoặc thẻ, một công ty thanh toán | Chốt | §5-4 |
| Tháng đầu thu trọn | — | Chốt | §5-4 |
| Ngày chốt và ngày thu | Ngày 1 hằng tháng | Đề xuất | S08-02 |
| Thu lỗi không tự dừng | — | Chốt | §6-3 |
| Không giữ thông tin thẻ | — | Chốt | §10-2 |

## Dữ liệu [Đề xuất nội bộ]

- `billing_accounts`: `talent_id`, `gmo_member_id`, `method` (`carrier`, `card`), `registered_at`, `monthly_fee_jpy` (S08-01).
- `invoices`: `talent_id`, `month`, `subscription_jpy`, `video_count`, `video_jpy`, `total_jpy`, `status` (theo C-01: `pending`, `charging`, `paid`, `failed`), `gmo_order_id`, `attempts`, `updated_at`.

## Màn hình

T-04 bước 3; T-15 ([AG] trang 5); M-02 (支払いの失敗); M-10 (phí tháng của tài năng nếu S08-01 chọn mỗi người một mức).

## Tích hợp

GMO Payment Gateway: đăng ký thành viên và cách thanh toán qua trang của GMO, thu định kỳ hoặc thu theo lần, nhận kết quả. Kiểm chứng trên môi trường thử của GMO (§12-4).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho tài năng đăng ký thẻ trên trang GMO, thì tài năng sang 利用中 và hệ thống không lưu số thẻ ở đâu cả.
2. Cho ngày 1, tài năng có 3 lần tạo video tháng trước, đơn giá 500 yên, phí tháng 3.000 yên, thì yêu cầu thu là 4.500 yên.
3. Cho thu lỗi, thì tài năng và mọi quản lý được báo, tài năng vẫn dùng được.
4. Cho tài năng đổi thẻ sau khi thu lỗi, thì hệ thống thu lại ngay.
5. Cho tài khoản công ty, thì không có hóa đơn.

## Ngoài phạm vi của chức năng này

- Màn lịch sử hóa đơn trong ứng dụng: xem ở trang của GMO (UC-11 前提). Hoàn tiền, giảm giá: không có trong [YK2].
- Nội dung điều khoản sử dụng, cách hiện phí, thông tin theo luật bán hàng (特定商取引法): アデッソ quyết (§11).

## Phụ thuộc

6-2, 5-4, 7-3, 2-2, 8-2, 7-4, 6-1, câu I5 (file 18).

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認48, 49, 50.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S08-01 | Phí tháng: một mức chung hay mỗi tài năng một mức | Có | Một mức chung là tham số |
| S08-02 | Ngày chốt, ngày thu | Có | Ngày 1 hằng tháng |
| S08-03 | Thu lại khi lỗi | Không | Khi đổi cách thanh toán và sau 3 ngày |
| S08-04 | Dự phòng nếu GMO không thu được số tiền thay đổi | Không | Tách hai lần thu |
| S08-05 | Phí video của tháng ngừng | Không | Thu ở lần thu cuối |
| B7 | Thu lỗi thì dừng thế nào | Không | Phương án A |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP08: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §2-3, §5-4 (hình 5-3), §6-3 (1-1), §8, §10-2, §11, §12-4, UC-11, UC-11 前提, 確認48–50.
- [AG] trang 2 (T-04), trang 5 (T-15). [File 18](../../Phan_tich/18_Ha_tang_he_thong.md) câu I5.

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.46 (đã chốt): tháng đầu thu đủ 1 tháng; thu lỗi thì báo tài năng và quản lý, không tự dừng.
- Q&A No.49, No.53 (đang hỏi): đề xuất cũ "thu cùng ngày cuối tháng" **trái** với [KS] 確認48 (kỳ một tháng tính từ ngày đăng ký); làm theo [KS]. Phần "tính phí từ ngày đăng ký thanh toán" vẫn khớp.


</details>

</details>
