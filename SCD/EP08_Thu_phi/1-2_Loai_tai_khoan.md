<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### ID của Talent dạng 「E0001」

Mỗi Talent có một ID dạng 「E」 + 4 chữ số (E0001…). ID chỉ hiện ở màn quản lý, không hiện trong app của Talent (họp 02/12). Họp 04/12: ID hiện trong hồ sơ ở M-07; M-06 có cột ID và ô tìm theo cả tên và ID; Talent 申し込み中 (đang chờ duyệt) chưa có ID. AMCOLAB quyết nội bộ 06/12: 事務所アカウント (tài khoản văn phòng) cũng được cấp ID, cùng dãy số với Talent (Figma: dòng văn phòng ở M-06 là E0005).

**Phần còn mở/giới hạn:** No.148 vẫn Open: có sửa được ID không, ID của Talent 利用終了 (dừng dùng) có dùng lại không, chữ 「E」 nghĩa là gì chưa chốt. Thời điểm cấp mới suy ra được là khi duyệt ở M-03 (vì 申し込み中 chưa có ID). Ví dụ của アデッソ ở デザインFB SEQ 42 là 「A001」; nhận xét của FCP ở `Schedule_List scope.xlsx` (SP1_Scope, AC-1-7-04) ghi 「A0001」, còn No.148 và BR-1-7-05 ghi 「E0001」: cần FCP chốt một dạng. Việc cấp ID của 事務所アカウント là quyết định nội bộ, chưa hỏi khách. ID không có trong [YK2], 要件定義書 0.3版 và 御見積書 (báo giá) nên ảnh hưởng phạm vi cần đánh giá.

Căn cứ: QA `Q&A!A148:J148 (No.148); デザインFB!A38:K38 (SEQ 42)`; `EV-1387` / `DEC-0048`.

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

# 1-2 Loại tài khoản

## Đối chiếu nguồn hiện hành — 20/11/2026

Office nhập tên/email ở M-12; tạo folder ngay; Manager login app Talent bằng office, tự nối SNS; không thanh toán/không phí tháng/không duyệt; phí video nội bộ. Unit là office, hiện cùng Talent list.

Vòng đời kết thúc/xóa office cần No.66; không suy ngoại lệ streak/nhắc ngày không đăng từ việc miễn phí.

Căn cứ: `T19:5,9,25,30;M19:10,17;BF19:20` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0557;EV-0561;EV-0577;EV-0582;EV-0595;EV-0602;EV-0632`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP08 – Thu phí |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-3, chức năng 1-2 (tên trong [YK2]: 有償と無償の区分); §3-1; §5-4; UC-12 前提 |
| Màn hình [AG] | M-12 (tạo tài khoản công ty), M-06 (nhãn 事務所) |
| Tên trong mã nguồn | Account Type (Paid / Office) |
| Mức sẵn sàng | 🟡 Vàng – giao agent được |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ⚠ đội đề xuất | ✅ | ✅ | ✅ | ✅ | ⚠ đội đề xuất | ⚠ 1-4, 2-2, 8-2 |

## Mục đích

Mọi người xin dùng qua ứng dụng đều là tài năng trả phí. Quản lý tạo tài khoản công ty trên màn hình quản trị: không có bước thanh toán, không thu phí tháng, dùng đủ chức năng như tài năng. Tài năng không tự chọn hay đổi loại (§6-3 chức năng 1-2, §5-4). Không có gói miễn phí.

## Luồng chính

1. Người được duyệt qua 1-4: `account_type = talent`.
2. Quản lý bấm ＋事務所アカウント ở M-06, mở M-12, nhập tên và email đăng nhập, bấm 作る (tạo).
3. Hệ thống tạo tài khoản đăng nhập (gửi thư có mật khẩu tạm như 1-4), `account_type = office`, trạng thái 利用中, tạo thư mục (2-2), đăng ký Upload-Post (8-2).
4. M-06 hiện dòng có nhãn 事務所.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Email đã dùng | Không tạo; báo lỗi | §6-4 chức năng 2-2 |
| Muốn đổi tài khoản công ty thành trả phí | Không đổi; đăng ký mới như tài năng | §5-4 |

## Quy tắc và giá trị

| Quy tắc | Loại | Nguồn |
|---|---|---|
| Không có phân loại trả phí và miễn phí | Chốt | §5-4, UC-11 前提 |
| Tài khoản công ty không bị thu phí tháng, phí video quyết toán nội bộ | Chốt | §3-1, UC-12 前提 |
| Tài năng không đổi loại | Chốt | §6-3 |

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho quản lý tạo tài khoản công ty, thì có thư mục, hồ sơ Upload-Post, nhãn 事務所 ở M-06, và hướng dẫn lần đầu không có bước thanh toán.
2. Cho tài khoản tài năng, khi gọi API đổi loại, thì bị từ chối.

## Phụ thuộc

1-4, 2-2, 8-2, 9-1.

## Câu hỏi mở

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| A1 | Tài khoản công ty thao tác ở đâu | Không (thuộc 9-1) | Ứng dụng tài năng |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP08: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §3-1, §5-4, §6-3 (1-2), UC-11 前提, UC-12 前提. [AG] trang 7 (M-06), trang 8 (M-12).

</details>
