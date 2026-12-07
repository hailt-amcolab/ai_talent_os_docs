<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### ID của Talent dạng 「E0001」

Mỗi Talent có một ID dạng 「E」 + 4 chữ số (E0001…). ID chỉ hiện ở màn quản lý, không hiện trong app của Talent (họp 02/12). Họp 04/12: ID hiện trong hồ sơ ở M-07; M-06 có cột ID và ô tìm theo cả tên và ID; Talent 申し込み中 (đang chờ duyệt) chưa có ID. AMCOLAB quyết nội bộ 06/12: 事務所アカウント (tài khoản văn phòng) cũng được cấp ID, cùng dãy số với Talent (Figma: dòng văn phòng ở M-06 là E0005).

**Phần còn mở/giới hạn:** No.148 vẫn Open: có sửa được ID không, ID của Talent 利用終了 (dừng dùng) có dùng lại không, chữ 「E」 nghĩa là gì chưa chốt. Thời điểm cấp mới suy ra được là khi duyệt ở M-03 (vì 申し込み中 chưa có ID). Ví dụ của アデッソ ở デザインFB SEQ 42 là 「A001」; nhận xét của FCP ở `Schedule_List scope.xlsx` (SP1_Scope, AC-1-7-04) ghi 「A0001」, còn No.148 và BR-1-7-05 ghi 「E0001」: cần FCP chốt một dạng. Việc cấp ID của 事務所アカウント là quyết định nội bộ, chưa hỏi khách. ID không có trong [YK2], 要件定義書 0.3版 và 御見積書 (báo giá) nên ảnh hưởng phạm vi cần đánh giá.

Căn cứ: QA `Q&A!A148:J148 (No.148); デザインFB!A38:K38 (SEQ 42)`; `EV-1387` / `DEC-0048`.

### Thông báo: màn đích và câu chữ email

Họp 02/12: bấm thông báo thì đi tới màn liên quan (SEQ 7). No.153 (đề xuất của AMCOLAB, chưa trả lời) liệt kê màn mở khi bấm từng loại thông báo của Talent (T-18 và thông báo đẩy) và của Manager (M-02). Sheet お知らせ・メール文章 (câu chữ thông báo và email) ngày 07/12 có 6 bản email nháp do AMCOLAB soạn, chờ アデッソ duyệt: (1) báo Manager có đơn đăng ký mới; (2) duyệt đơn, gửi mật khẩu tạm không hạn; (3) từ chối, câu cố định, không ghi lý do; (4) tạo Manager mới, gửi mật khẩu tạm, lần đầu đăng ký 2FA (xác thực hai bước), không gửi lại; (5) đặt lại mật khẩu, link 60 phút, dùng một lần, chung cho Talent, 事務所アカウント và Manager; (6) tạo 事務所アカウント, gửi mật khẩu tạm.

**Phần còn mở/giới hạn:** Tất cả còn Open. Bản số (6) trái với nhận xét FCP ở SP1_Scope AC-1-4-17, AC-9-1-01, AC-9-1-03: khi tạo 事務所アカウント không gửi mail, mật khẩu đầu đặt qua 「パスワードを忘れたとき」. Cần chốt một cách. Câu chính thức là mốc 16 của lịch trình, chưa có hạn.

Căn cứ: QA `Q&A!A153:J153 (No.153); デザインFB!A8:K8 (SEQ 7); お知らせ・メール文章!A2:K7 (No.1–6)`; `EV-1396` / `DEC-0057`.

### Nhiều 事務所アカウント: đăng qua 「AIとの会話」 thay cho chuyển tài khoản

アデッソ có khoảng 8 事務所アカウント (sau này thêm Talent là AI アバター) và muốn chuyển qua lại không phải đăng xuất. Chuyển tài khoản trên điện thoại cần sửa lớn và phải lưu thông tin tài khoản trên máy (rủi ro bảo mật). Trước mắt không làm chức năng chuyển: Manager đăng bài cho 事務所アカウント bằng cách chỉ thị trong 「AIとの会話」 ở màn quản lý, kèm ảnh, video. FCP xem xét chức năng chuyển tài khoản.

**Phần còn mở/giới hạn:** No.152 Open. 「AIとの会話」 làm được tới đâu cho 事務所アカウント (đính kèm ảnh, video, chỉ định giờ đăng) chưa chốt. M-17 đã có nút đính kèm (SEQ 47) nhưng định dạng, dung lượng, số lượng, thời hạn giữ chưa định. Theo cách này AI phía Manager cần công cụ ghi để tạo và đặt lịch bài cho 事務所アカウント; thiết kế AI Core hiện chưa có công cụ này.

Căn cứ: QA `Q&A!A152:J152 (No.152); デザインFB!A42:K42 (SEQ 47)`; `EV-1397` / `DEC-0058`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### 事務所アカウント không có tạm dừng

事務所アカウント không có trạng thái 一時停止 (tạm dừng) (phương án A): giữ 3 trạng thái 利用前・利用中・利用終了 như No.66. Không có 支払い待ち (chờ thanh toán) vì không đăng ký phương thức thanh toán. Cần tạm ngừng đăng thì Manager dùng 「投稿の停止」 ở M-11 như với Talent.

**Phần còn mở/giới hạn:** Cột Status vẫn Open.

Căn cứ: QA `Q&A!A147:J147 (No.147)`; `EV-1385` / `DEC-0047`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- QA26112026 -->
## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Tài khoản office và lưu dữ liệu

Manager nhập email khi tạo office, đăng nhập app office để nối SNS; hiện trong danh sách Talent với nhãn 事務所. Manager sửa email ở quản trị, mật khẩu đặt lại qua Quên mật khẩu. Kết thúc office huỷ lịch, khoá đăng nhập, gỡ SNS. Giữ dữ liệu 6 tháng rồi tự xoá như Talent theo phương án A của No.94; FCP sẽ bổ sung yêu cầu12-4.

**Phần còn mở/giới hạn:** Office là loại riêng miễn phí tháng; không áp 支払い待ち chỉ vì các trạng thái tài khoản dùng chung. Phần dữ liệu thu tiền giữ riêng vẫn No.98.

Căn cứ: QA `Q&A!A66:J66 (No.66); Q&A!A67:J67 (No.67); Q&A!A94:J94 (No.94)`; `EV-1344` / `DEC-0028`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

# 9-1 Đăng bài bằng tài khoản công ty

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Manager sửa và xác nhận TikTok — PROPOSAL của nguồn:** Đề nghị chỉ Talent xác nhận bài TikTok; Manager vẫn hủy lịch được; nội dung Manager sửa hoặc xác nhận thay cần Talent đồng ý lại. **Giới hạn:** Khác GJ19§12/QA No.90 về Manager sửa rồi đi tiếp; phải xét tài khoản office. Không tự xóa các quyền Manager đã nêu trong nguồn khác. Nguồn `ISS22-P PDFtrang3; ADV22 PDFtrang6`; EV `EV-1243;EV-1257`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Phí video office:** Nguồn quyết định20/11 ghi không tính tiền tạo video của tài khoản văn phòng. **Còn mở/giới hạn:** Không thu tiền tài khoản office không đồng nghĩa chi phí provider bằng0. Đối chiếu QA No.48 cũ về quyết toán nội bộ; chưa tự xóa thống kê lượt. Nguồn `KS 確認事項!K112`; bằng chứng `EV-0985`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

Office nhập tên/email ở M-12; tạo folder ngay; Manager login app Talent bằng office, tự nối SNS; không thanh toán/không phí tháng/không duyệt; phí video nội bộ. Unit là office, hiện cùng Talent list.

Vòng đời kết thúc/xóa office cần No.66; không suy ngoại lệ streak/nhắc ngày không đăng từ việc miễn phí.

Căn cứ: `T19:5,9,25,30;M19:10,17;BF19:20` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0557;EV-0561;EV-0577;EV-0582;EV-0595;EV-0602;EV-0632`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP06 – Phê duyệt và đăng lên mạng xã hội |
| 優先順位 (ưu tiên) | 中 (trung bình) |
| Mục [YK2] | §6-10, chức năng 9-1; UC-12, UC-12 前提; §3-1 |
| Màn hình [AG] | M-12 (tạo, thuộc 1-2), M-06 (nhãn 事務所); dùng toàn bộ màn của ứng dụng tài năng |
| Tên trong mã nguồn | Office Account Posting |
| Mức sẵn sàng | 🔴 Đỏ – [YK2] tự mâu thuẫn về nơi thao tác (A1) và về việc duyệt (A2). Theo đề xuất của đội thì hầu như chỉ dùng lại luồng có sẵn |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ⚠ A1 | ✅ | ✅ | ✅ | ⚠ A1 | ✅ | ⚠ đội đề xuất | ⚠ 1-2, EP03–EP06 |

## Mục đích

Đăng bài lên tài khoản mạng xã hội của công ty アデッソ bằng cùng các chức năng như tài năng (§6-10 chức năng 9-1, UC-12).

## Luồng chính

1. Manager tạo office ở M-12, nhập tên/email; hệ thống tạo folder ngay (SD-M19 trang17).
2. Manager đăng nhập app Talent tại T-03 bằng ID office; mở T-08, bỏ kiểm đăng ký thanh toán.
3. Manager nối SNS tại T-07 và dùng các bước soạn/tư liệu/video/chấp nhận/đăng trong app; bài office không cần duyệt.
4. Office hiện cùng danh sách Talent; không phí tháng; video có đếm để công ty quyết toán nội bộ, không thu qua cổng.
5. Không hỏi lại chọn app hay quản trị. Vòng đời kết thúc/xóa và ngoại lệ nhắc không đăng của office chưa được tự coi giống Talent thường; tiếp tục No.66.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Quản lý quên đăng xuất tài khoản công ty trên máy cá nhân | Phiên giữ 30 ngày như tài năng (1-4); đổi mật khẩu thì mọi phiên bị đăng xuất | [Đề xuất nội bộ] |
| Nhiều quản lý dùng chung một tài khoản công ty | Cho phép; nhật ký ghi theo tài khoản công ty, không biết quản lý nào | S06-07 |

## Quy tắc và giá trị

| Quy tắc | Loại | Nguồn |
|---|---|---|
| Không thu phí tháng | Chốt | §3-1, UC-12 前提 |
| Phí video quyết toán nội bộ, chỉ hiện số lần | Chốt | UC-12 前提 |
| Không duyệt | Giả định (確認52), đề xuất A2 | — |
| Thao tác trong ứng dụng tài năng | Đề xuất A1 | UC-12 前提 |

## Dữ liệu

`talents.account_type = office` (1-2). Không cần bảng riêng.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho tài khoản công ty, thì hướng dẫn lần đầu không có bước thanh toán.
2. Cho tài khoản công ty tạo video, thì số lần hiện ở M-06, M-10 và không vào hóa đơn GMO.
3. Cho tài khoản công ty chấp nhận bài, thì không có ô xin duyệt và bài được hẹn ngay.
4. Cho tài khoản công ty không đăng 7 ngày, thì không có thông báo cho quản lý.

## Ngoài phạm vi của chức năng này

- Màn hình đăng bài riêng cho tài khoản công ty trong màn hình quản trị (A1).

## Phụ thuộc

1-2, 2-2, 8-2 và toàn bộ luồng EP03–EP06.

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認27, 52.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| A1 | Thao tác ở ứng dụng tài năng hay màn hình quản trị | Có | Ứng dụng tài năng |
| A2 | Có duyệt không | Không | Không duyệt |
| B10 | Nhắc và báo không đăng | Không | Không |
| S06-07 | Nhiều quản lý dùng chung tài khoản công ty | Không | Cho phép, báo khách hạn chế của nhật ký |

Câu hỏi gửi khách, danh sách kiểm chứng Upload-Post, đề xuất và kiểm tra phạm vi của cả EP06: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §3-1, §6-10 (9-1), §12-5, UC-12, UC-12 前提, 確認27, 52. [AG] trang 7 (M-06), trang 8 (M-12). [File 15](../../Phan_tich/15_Cau_hoi_lam_ro_luong.xlsx) A1, A2, B10.

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.20 (đã chốt): quản lý đăng nhập lại từng tài khoản công ty; thông tin nhập qua ChatGPT; không duyệt.
- Q&A No.66 (đang hỏi): quản lý nhập email khi tạo; hiện trong danh sách tài năng với nhãn 事務所; dùng chung 3 trạng thái.


</details>

</details>
