<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Màn quản lý: M-06, M-07b, M-09, mục tiêu, nhóm, lịch sử thay đổi

M-06 đã xem trên màn hình 04/12: tổng follower và số tăng trong 1 tuần, follower từng SNS, số bài tháng này (sắp xếp được), bài cuối và số ngày không đăng (từ 3 ngày liền thì màu cam), Manager phụ trách ("-" nếu chưa có), có dùng đăng tự động không, trạng thái kết nối SNS (mất kết nối vẫn hiện số cuối), ID, và cả Talent 申し込み中 (đang chờ duyệt). Talent 利用終了 (dừng dùng) mặc định không hiện, chỉ hiện khi chọn ở lọc trạng thái (SEQ 56). Trên danh sách có tab 「全員」 (tất cả) và tab từng nhóm kèm số người; vẫn giữ cột nhóm (SEQ 57). Lọc 「投稿の方法」 đã bị bỏ khỏi Figma (SEQ 55, chưa hỏi アデッソ). Mục tiêu theo từng SNS (mặc định 10.000 mỗi SNS), tỉ lệ đạt theo từng SNS; ô tổng follower kèm tổng mục tiêu của 3 SNS; một hạn chung cho cả 3 mục tiêu (No.145 02/12; SEQ 25 04/12). Chi tiết Talent có 5 tab 情報・投稿・推移・会話・設定; màn mới M-07b 「推移」 (diễn biến follower và bài theo ngày, 7/30/90 ngày, xuất CSV) — số hiệu tạm của AMCOLAB (SEQ 70). M-09 tách cột kết quả thành 表示・いいね・コメント・保存 (lượt xem, thích, bình luận, lưu) và thêm cột 「気になること」 (điểm cần chú ý) (SEQ 71). Màu nhóm tăng lên 18; thứ tự nhóm kéo thả chỉ để hiển thị (SEQ 61). Quyền Manager vẫn một loại (02/12, SEQ 26). Lịch sử thay đổi dùng một khung chung ở M-08, M-11, M-16 (SEQ 67); M-11 ghi ai, lúc nào, đổi gì, kể cả thay đổi do hệ thống; không cần màn xem lịch sử các thao tác khác (02/12, SEQ 28). Cả Manager và Talent đều dừng và huỷ được bài đăng tự động, ghi vào lịch sử M-11 (02/12, SEQ 2). Chỉ thị đã lưu dùng từ ngày hôm sau, không có nút 「適用開始」 (bắt đầu áp dụng) (02/12, SEQ 3). アデッソ bỏ yêu cầu hiện phí ChatGPT theo từng Talent; xem mức dùng qua lịch sử hội thoại (04/12, SEQ 65).

**Phần còn mở/giới hạn:** No.161 Open: tỉ lệ so với tháng trước và cột 「連続投稿」 (số ngày đăng liên tục) chưa được bàn trong họp. M-07b và các cột mới của M-09 là phần thêm so với 0.3版: FCP cần thêm vào 画面定義書 (định nghĩa màn hình), ảnh hưởng ngân sách chưa đánh giá. Bảng theo ngày (No.139, trước "trong ngân sách") nay chuyển sang M-07b. Giờ chốt số follower 6:00 hay 0:00 vẫn mở (SEQ 8). Nhóm con (サブカテゴリー) được nhắc 04/12 nhưng chưa rõ phạm vi. Ý kiến xem hội thoại theo phụ trách (SEQ 27) vẫn 「On Hold」.

Căn cứ: QA `Q&A!A145:J145 (No.145); Q&A!A161:J161 (No.161); デザインFB!A3:K3 (SEQ 2); デザインFB!A4:K4 (SEQ 3); デザインFB!A9:K9 (SEQ 8); デザインFB!A26:K26 (SEQ 25); デザインFB!A27:K27 (SEQ 26); デザインFB!A29:K29 (SEQ 28); デザインFB!A50:K50 (SEQ 55); デザインFB!A51:K51 (SEQ 56); デザインFB!A52:K52 (SEQ 57); デザインFB!A56:K56 (SEQ 61); デザインFB!A60:K60 (SEQ 65); デザインFB!A62:K62 (SEQ 67); デザインFB!A65:K65 (SEQ 70); デザインFB!A66:K66 (SEQ 71)`; `EV-1395` / `DEC-0056`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

# 8-8 Ghi số liệu vào file

> **Chức năng này BỎ (30/11/2026):** không còn OneDrive (quyết định người dùng, căn cứ QA No.101). Số liệu ở DB; quản lý xem ở màn quản trị và tải CSV. [YK2] còn ghi chức năng này, cần báo khách. Phần dưới giữ để truy vết.

## Đối chiếu nguồn hiện hành — 20/11/2026

Lấy số liệu/follower 1 lần ngày trong phạm vi dịch vụ; ghi kết quả vào file Talent, sáng hôm sau AI dùng.

Phải kiểm tài khoản provider thật; lịch chạy số liệu/khung giờ là thiết kế, không tự xác nhận khả năng từ tài liệu nguồn.

Căn cứ: `T19:23,27;M19:12;BF19:9,13` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0575;EV-0579;EV-0597;EV-0621;EV-0625`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP07 – Kết quả và phân tích |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-11, chức năng 8-8; §7-2; §7-5 |
| Màn hình [AG] | Không có |
| Tên trong mã nguồn | Metrics Write-back |
| Mức sẵn sàng | 🟡 Vàng – giao agent được; định dạng file là đề xuất (S07-03) |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ✅ | ⚠ S07-03 | ✅ không cần màn | ⚠ S02-02 | ⚠ đội đề xuất | ⚠ 8-7, 2-2 |

## Mục đích

Ghi số liệu đã lấy vào file trong thư mục tài năng, để AIコーチ dùng từ sáng hôm sau (§6-11 chức năng 8-8). Kết quả được lưu trong thư mục tài năng theo §7-2.

## Luồng chính

1. Sau 8-7, với mỗi tài năng, tạo hai file trong `実績/` (S07-03):
   - `サマリー.md` (ghi đè mỗi ngày): số người theo dõi từng mạng và tổng, mức tăng 7 ngày và 30 ngày, các bài 30 ngày gần nhất kèm chỉ số, 3 bài tốt nhất. AI đọc file này (2-1).
   - `YYYY-MM.csv` (thêm dòng mỗi ngày): số liệu thô theo ngày, để quản lý mở bằng Excel.
2. Ghi file có kiểm tra phiên bản.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Ghi OneDrive lỗi | Thử lại; lô buổi sáng vẫn dùng số liệu trong cơ sở dữ liệu | §9-3 |
| Quản lý sửa tay `サマリー.md` | Bị ghi đè lần sau; ghi rõ ở đầu file "file do hệ thống tạo, không sửa" | [Đề xuất nội bộ] |

## Dữ liệu

Đọc `follower_snapshots`, `post_metrics` (8-7). Ghi file trong `実績/` (cấu trúc thư mục ở 2-2).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Sau lần lấy số liệu sáng nay, thì `サマリー.md` có số người theo dõi hôm nay.
2. Sau 3 ngày, thì `YYYY-MM.csv` của tháng có 3 dòng cho mỗi mạng.
3. Cho OneDrive lỗi, thì tin buổi sáng vẫn có số liệu hôm qua.

## Phụ thuộc

8-7, 2-2, 2-1.

## Câu hỏi mở

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S07-03 | Định dạng file kết quả | Không | Như trên |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP07: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-11 (8-8), §7-2, §7-5, §9-3.
