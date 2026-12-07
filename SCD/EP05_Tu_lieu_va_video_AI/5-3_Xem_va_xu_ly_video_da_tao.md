<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Thời hạn giữ ảnh, video và hội thoại

Ảnh và video dùng để đăng được giữ 3 tháng rồi tự xoá. App của Talent và màn quản lý phải báo cho người dùng biết dữ liệu sẽ bị xoá. Quy tắc này tách khỏi quy tắc xoá dữ liệu 6 tháng sau 退会 (rút lui) (No.29).

**Phần còn mở/giới hạn:** No.150 Open. Thời hạn giữ chữ (lịch sử hội thoại, nội dung bài) chưa chốt: trong họp nói cả 6 tháng và 1 năm (lời アデッソ bị cắt giữa chừng). Câu thông báo và nơi hiển thị chưa chốt (AMCOLAB đề xuất ở T-11 và M-17). Chưa rõ 3 tháng tính từ lúc tải lên hay lúc đăng, có áp cho video AI tạo và tư liệu còn chưa dùng của kỳ đăng tự động không: cần hỏi thêm. Cần thêm việc xoá định kỳ trong Supabase Storage.

Căn cứ: QA `Q&A!A150:J150 (No.150); デザインFB!A32:K32 (SEQ 34)`; `EV-1389` / `DEC-0050`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

# 5-3 Xem và xử lý video đã tạo

## Đối chiếu nguồn hiện hành — 20/11/2026

Video tạo xong được xem/dùng/tạo lại/không dùng; tạo lại tính thêm; lỗi dùng thông báo cố định dễ hiểu thay mã lỗi provider.

Video không tạo được không tính lượt; timeout/kết quả muộn chưa được nguồn quyết định tài chính đầy đủ.

Căn cứ: `T19:21;BF19:12` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0573;EV-0624`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP05 – Tư liệu và video AI |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-8, chức năng 5-3 |
| Màn hình [AG] | T-12 |
| Tên trong mã nguồn | Video Review |
| Mức sẵn sàng | 🟡 Vàng – giao agent được |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ⚠ đội đề xuất | ✅ | ✅ | ✅ | ✅ không có | ⚠ đội đề xuất | ⚠ 5-1, 5-4 |

## Mục đích

Tài năng phát video đã tạo trong ứng dụng, rồi chọn dùng cho bài, tạo lại, hoặc không dùng (§6-8 chức năng 5-3).

## Luồng chính

1. Mở T-12 từ thông báo "video đã xong" hoặc từ bản nháp.
2. Phát video. Hiện tên chủ đề và loại, số lần tạo và phí tháng này (5-4).
3. Ba nút:
   - この動画を投稿に使う (dùng cho bài): gắn video vào bản nháp, về T-09.
   - 作り直す（1回に数えます）(tạo lại, tính một lần): về T-11 với lựa chọn cũ.
   - 使わない (không dùng): về T-07; video vẫn ở danh sách tư liệu (S05-09).

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Video tạo lỗi | T-12 hiện lý do và "không tính lần" | [AG] T-12, §6-8 |
| Bản nháp đã chấp nhận trước khi video xong | Không gắn tự động; video vào danh sách tư liệu | [Đề xuất nội bộ] |
| Dùng một video cho bản nháp khác về sau | Chọn ở thẻ 送ったもの (6-4), không tính lần thêm | S05-09 |

## Quy tắc và giá trị

| Quy tắc | Loại | Nguồn |
|---|---|---|
| Ba lựa chọn: dùng, tạo lại, không dùng | Chốt | §6-8 |
| Tạo lại tính một lần | Chốt | §6-3 chức năng 5-4 |
| Video không dùng vẫn được giữ | Đề xuất | S05-09 |

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho bấm この動画を投稿に使う, thì T-09 hiện video đó.
2. Cho bấm 作り直す và xác nhận, thì số lần tháng này tăng 1.
3. Cho bấm 使わない, thì video vẫn có ở 送ったもの với nhãn AI.

## Phụ thuộc

5-1, 6-4, 4-1, 5-4.

## Câu hỏi mở

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S05-09 | Video không dùng vẫn giữ và dùng lại được | Không | Như đề xuất |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP05: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-3 (5-4), §6-8 (5-3). [AG] trang 4 (T-12).
