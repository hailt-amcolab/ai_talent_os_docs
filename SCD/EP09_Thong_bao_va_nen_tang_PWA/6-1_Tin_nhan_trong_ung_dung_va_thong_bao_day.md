<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Thông báo: màn đích và câu chữ email

Họp 02/12: bấm thông báo thì đi tới màn liên quan (SEQ 7). No.153 (đề xuất của AMCOLAB, chưa trả lời) liệt kê màn mở khi bấm từng loại thông báo của Talent (T-18 và thông báo đẩy) và của Manager (M-02). Sheet お知らせ・メール文章 (câu chữ thông báo và email) ngày 07/12 có 6 bản email nháp do AMCOLAB soạn, chờ アデッソ duyệt: (1) báo Manager có đơn đăng ký mới; (2) duyệt đơn, gửi mật khẩu tạm không hạn; (3) từ chối, câu cố định, không ghi lý do; (4) tạo Manager mới, gửi mật khẩu tạm, lần đầu đăng ký 2FA (xác thực hai bước), không gửi lại; (5) đặt lại mật khẩu, link 60 phút, dùng một lần, chung cho Talent, 事務所アカウント và Manager; (6) tạo 事務所アカウント, gửi mật khẩu tạm.

**Phần còn mở/giới hạn:** Tất cả còn Open. Bản số (6) trái với nhận xét FCP ở SP1_Scope AC-1-4-17, AC-9-1-01, AC-9-1-03: khi tạo 事務所アカウント không gửi mail, mật khẩu đầu đặt qua 「パスワードを忘れたとき」. Cần chốt một cách. Câu chính thức là mốc 16 của lịch trình, chưa có hạn.

Căn cứ: QA `Q&A!A153:J153 (No.153); デザインFB!A8:K8 (SEQ 7); お知らせ・メール文章!A2:K7 (No.1–6)`; `EV-1396` / `DEC-0057`.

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

### Khung lời nhắn hằng ngày

Giờ sáng/trưa/tối chỉnh ở M-18 ❶, mặc định 8/12/20. Sáng có kết quả hôm trước, chuỗi ngày, gợi ý chủ đề và thử thách. Trưa AI quyết nội dung theo chỉ thị 毎日の声かけ, không mặc định trưa là nhắc gửi ảnh. Tối nhắc nhiều ngày không đăng và báo đạt mục tiêu. Nhắc ảnh/video theo M-18 ❷, trước giờ đăng2giờ. Bài đăng auto không có lời nhắn theo7-7.

**Phần còn mở/giới hạn:** Không diễn giải ngoại lệ lời nhắn của bài auto thành dừng mọi hội thoại hay mọi báo cáo của Talent dùng auto.

Căn cứ: QA `Q&A!A73:J73 (No.73)`; `EV-1348` / `DEC-0032`.

### Thông báo, email và thao tác mở

Thông báo Manager hiện trong quản trị và gửi email theo mô tả0.3; yêu cầu duyệt có danh sách chờ duyệt. Adesso cung cấp câu chữ và địa chỉ email nhận. Bấm dòng thông báo mở màn liên quan và tự đánh dấu 対応済み; bỏ tick 未対応 xem cả đã mở. Không thêm nút xử lý thủ công hoặc hai trạng thái nghiệp vụ đọc/xử lý độc lập. Đạt mục tiêu báo Talent và Manager.

**Phần còn mở/giới hạn:** No.87/88 ngày26/11 còn hỏi người nhận các loại ngoài duyệt và fallback, nên không coi mặc định Manager phụ trách ở No.75 là chốt mọi ngoại lệ. Thiết kế email rộng hơn đề xuất cũ cần xử lý thương mại riêng. Gửi thành công là trạng thái kỹ thuật khác thao tác mở.

Căn cứ: QA `Q&A!A75:J75 (No.75); Q&A!A76:J76 (No.76); Q&A!A97:J97 (No.97)`; `EV-1349` / `DEC-0033`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

# 6-1 Tin nhắn trong ứng dụng và thông báo đẩy

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**PWA: kiểm tra thông báo và phương án thay thế — PROPOSAL của nguồn:** Đề nghị hướng dẫn mở Safari, thêm màn hình chính, mở từ icon, cho phép và nhận thông báo thử; không cho phép thì báo trong app hoặc email; mở lại vẫn thấy lời nhắn. **Giới hạn:** PWA cơ bản đã có trong phạm vi; email dự phòng cho Talent và bước thử cần đối chiếu. 7:30 là ví dụ, không thay lịch cấu hình sáng/trưa/tối; tài liệu hỗ trợ WebPush không chứng minh thiết bị đã được kiểm thử. Nguồn `ISS22-P PDFtrang4; ADV22 PDFtrang3`; EV `EV-1244;EV-1254`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Đối chiếu nguồn hiện hành — 20/11/2026

Thông báo trong app luôn dùng được; push khi có quyền; nhấn mở màn liên quan. Không cấp quyền push vẫn đọc trong app.

Danh mục/câu chữ cuối cần đầu mối khách duyệt; cơ chế push không bảo đảm giao nhận.

Căn cứ: `T19:24,33;BF19:14` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0576;EV-0585;EV-0626`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP09 – Thông báo và nền tảng PWA |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-12, chức năng 6-1; §6-13; 別紙A (phụ lục A); §9-1; §11 |
| Màn hình [AG] | T-14 (お知らせ), biểu tượng chuông ở T-06, T-07 |
| Tên trong mã nguồn | In-app & Push Notifications |
| Mức sẵn sàng | 🟡 Vàng – giao agent được theo đề xuất Web Push (C6) |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ⚠ đội đề xuất | ✅ | ⚠ đội đề xuất | ✅ | ⚠ C6, kiểm chứng iOS | ⚠ đội đề xuất | ⚠ C-05, 6-8 |

## Mục đích

Thông báo cho tài năng hiện ở màn お知らせ trong ứng dụng. Máy đã cho phép thì gửi thêm thông báo đẩy. Mở thông báo thì vào màn liên quan. Máy chưa cho phép vẫn xem được khi mở ứng dụng (§6-12 chức năng 6-1).

## Luồng chính

1. Module nào cần báo tài năng thì gọi một hàm chung `notify(talent_id, type, payload)`; `type` theo danh mục C-05.
2. Lưu thông báo (chưa đọc). Biểu tượng chuông hiện số chưa đọc.
3. Nếu tài năng có đăng ký Web Push còn hiệu lực: worker gửi thông báo đẩy kèm đường dẫn tới màn liên quan (C-05).
4. T-14: danh sách mới nhất trước; chạm vào thì đánh dấu đã đọc và mở màn liên quan (T-08, T-12, T-13, T-05, T-15…).
5. Đăng ký Web Push: tạo ở bước 2 của hướng dẫn (6-2); một tài năng có thể có nhiều máy.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Máy chưa cho phép, hoặc iPhone dưới iOS 16.4, hoặc chưa thêm vào màn hình chính | Chỉ có trong T-14 | §9-1, 確認12 (giả định) |
| Đăng ký Web Push hết hạn (máy chủ đẩy báo không còn) | Xóa đăng ký đó, không thử lại | [Đề xuất nội bộ] |
| Gửi thông báo đẩy lỗi tạm thời | Thử lại ít lần; vẫn còn trong T-14 | §11 (không cam kết luôn tới) |
| Nhiều máy | Gửi tới mọi máy; đọc ở một máy thì máy khác cũng hết số chưa đọc | [Đề xuất nội bộ] |
| Thông báo cũ | Giữ 90 ngày rồi xóa | S09-01 |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Kênh | Trong ứng dụng; thêm thông báo đẩy nếu được phép | Chốt | §6-12 |
| Cơ chế đẩy | Web Push (khóa VAPID), không dùng dịch vụ ngoài | Đề xuất | C6, file 18 mục 4 |
| Danh mục loại | Theo C-05 | Chốt + đề xuất | §6-13, 別紙A, A6, A7 |
| Thời gian giữ | 90 ngày | Tham số | S09-01 |
| Thư điện tử cho tài năng | Chỉ kết quả đăng ký và đặt lại mật khẩu | Chốt | 別紙A |

## Dữ liệu [Đề xuất nội bộ]

- `talent_notifications`: `id`, `talent_id`, `type`, `title`, `body`, `link`, `read_at`, `created_at`.
- `push_subscriptions`: `talent_id`, `endpoint`, `keys`, `user_agent`, `created_at`, `last_success_at`.

## Tích hợp

Web Push qua máy chủ đẩy của Apple, Google (thư viện web-push trên worker). Kiểm chứng trên iPhone iOS 16.4 trở lên đã thêm vào màn hình chính.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho tài năng đã cho phép, thì nhận thông báo đẩy "写真・動画を送りましょう" và chạm vào mở đúng màn.
2. Cho tài năng chưa cho phép, thì vẫn thấy thông báo ở T-14.
3. Cho 3 thông báo chưa đọc, thì chuông hiện 3; đọc một cái thì còn 2.
4. Cho iPhone iOS 16.4 đã thêm vào màn hình chính, thì nhận được thông báo đẩy.

## Ngoài phạm vi của chức năng này

- Giờ yên lặng, tắt từng loại thông báo: không có trong [YK2].
- Thông báo cho quản lý (7-4).

## Phụ thuộc

C-05 (danh mục), 6-8 (service worker), 6-2 (đăng ký).

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認12, 38, 39.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| C6 | Cơ chế thông báo đẩy | Không | Web Push |
| A6 | Các loại còn thiếu trong 別紙A | Không | Theo C-05 |
| S09-01 | Giữ thông báo 90 ngày | Không | Như đề xuất |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP09: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-12 (6-1), §6-13, §9-1, §11, 別紙A, 確認12. [AG] trang 5 (T-14). [File 18](../../Phan_tich/18_Ha_tang_he_thong.md) mục 4.

Đặc tả kỹ thuật thông báo đẩy (VAPID, xin quyền, nhận và bấm thông báo, mã lỗi khi gửi): [`agent_spec/pwa-platform-spec/HUONG_DAN_TICH_HOP_VI.md`](../../agent_spec/pwa-platform-spec/HUONG_DAN_TICH_HOP_VI.md) mục 5–6.

</details>
