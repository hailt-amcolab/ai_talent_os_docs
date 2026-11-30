<!-- DELIVERY24112026 -->
> **30/11/2026: OneDrive đã bỏ hẳn** (quyết định người dùng, căn cứ QA No.101). Mọi chỗ nhắc OneDrive trong file này hết hiệu lực: hồ sơ, chỉ thị, kiến thức, mục tiêu, số liệu chỉ ở Postgres; ảnh, video ở Supabase Storage. [YK2] còn ghi OneDrive, cần báo khách.

## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. [Báo cáo và hash](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). Chưa là baseline/AC đã duyệt.

### Ảnh AI và gửi trong chat

Không làm chức năng AI tạo ảnh; đặt nút ảnh/camera trong chat để đưa ảnh chụp vào hội thoại.

**Còn mở/giới hạn:** Không đồng nhất chức năng tạo video theo yêu cầu với tự sinh media trong autopost. CR-11 ghi làm trong giá hợp đồng hiện tại, không thêm phí. Căn cứ: `KS 20261122!G10:I10 (No.9)`; `EV-1314`; QA No.56;QA No.83;CR-11;TR-6-3;TR-3-4.

<!-- /DELIVERY24112026 -->

# 6-3 Gửi ảnh và video

## Đối chiếu nguồn hiện hành — 20/11/2026

T-13 chọn từ thiết bị hoặc tư liệu đã gửi; xem trước/sắp thứ tự và gửi gắn vào bài. Định dạng/dung lượng do thiết kế, không lấy placeholder làm yêu cầu.

Màn 19/11 không mô tả thẻ chụp mới; không coi tính năng chụp/quay ngay của YK2 đã bị hủy chỉ vì màn không vẽ.

Căn cứ: `T19:19;BF19:7,10,11` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0571;EV-0619;EV-0622;EV-0623`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP05 – Tư liệu và video AI |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-7, chức năng 6-3; UC-05 |
| Màn hình [AG] | T-10 (gửi), T-09 (bản nháp đã gắn tư liệu), M-08 (nút 写真・動画を送る, chỉ cho tài khoản công ty, [KS] 確認27) |
| Tên trong mã nguồn | Media Upload |
| Mức sẵn sàng | 🟡 Vàng – giao agent được. Định dạng, dung lượng là tham số (S05-01); cách tải qua nơi lưu tạm chờ khách đồng ý (C2) |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ⚠ S05-01 | ⚠ đội đề xuất | ✅ M-08 chỉ cho tài khoản công ty ([KS] 確認27) | ⚠ C2 | ⚠ đội đề xuất | ⚠ 4-1, 6-4 |

## Mục đích

Tài năng chọn ảnh, video trong máy hoặc chụp ngay rồi gửi. Quá dung lượng thì báo lý do; mất mạng thì báo và cho gửi lại. Quản lý cũng gửi được từ màn hình quản trị (§6-7 chức năng 6-3).

## Tác nhân và quyền

- Tài năng: gửi cho bản nháp của mình.
- Quản lý: gửi ở M-08 (§6-7), **chỉ cho tài khoản công ty** ([KS] 確認27).

## Luồng chính

1. Từ T-09 (nút 写真・動画を送る), T-08 hoặc menu dưới (nút 送る), mở T-10 với ba thẻ: 端末から選ぶ (chọn trong máy), 撮影する (chụp ngay), 送ったもの (đã gửi, xem 6-4).
2. Chọn một hoặc nhiều tệp (ảnh cho bài nhiều ảnh, hoặc một video). Kiểm tra định dạng, dung lượng, độ dài **ngay trên máy** trước khi gửi.
3. Xin máy chủ đường dẫn tải lên có ký (signed URL); điện thoại tải **thẳng** lên Supabase Storage, video dùng kiểu tải tiếp được khi đứt mạng (C2, file 18 mục 4).
4. Tải xong: máy chủ kiểm tệp (kích thước, loại, hash), tạo bản ghi tư liệu, gắn vào bản nháp đang mở. Không chép sang OneDrive (6-4, quyết định người dùng 30/11/2026).
5. Ô "自分で作った動画として保存する" (lưu làm video tự làm): đánh dấu video vào hàng chờ của 6-4, không gắn vào bản nháp hôm nay.
6. Xong thì về T-09.

**Quản lý gửi thay:** không áp dụng cho Talent thường theo KS確認27; Manager thao tác app bằng office. Phần Manager cấp tư liệu dùng trong kỳ tự động còn KS20261120 No.19; không tự mở luồng gửi thay Talent từ M-08.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Sai định dạng, quá dung lượng hoặc độ dài | Báo lý do cụ thể, không gửi | §6-7 |
| Mất mạng giữa chừng | Báo, giữ tệp đã chọn, nút gửi lại; video tải tiếp từ chỗ đứt | §6-7 |
| Ảnh HEIC của iPhone | Đổi sang JPEG trên worker | [Đề xuất nội bộ] |
| Bài ảnh mà gửi thêm video, hoặc ngược lại | Hỏi tài năng muốn đổi loại bài không (4-1, B2) | [Đề xuất nội bộ] |
| Bản nháp đã chấp nhận | Không gắn thêm được (S04-09) | 4-3 |
| Lưu sang OneDrive lỗi | Vẫn dùng được bản trên Supabase để đăng; 6-4 thử lại | §9-3 |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Định dạng | Ảnh: JPEG, PNG, HEIC. Video: MP4, MOV | Tham số | S05-01 |
| Dung lượng mỗi tệp | Ảnh 20 MB, video **300 MB** (Instagram Reels tối đa 300 MB) | Tham số | S05-01; bộ Upload-Post §7.4, §12 |
| Độ dài video | **3 giây đến 3 phút** (Instagram cần ít nhất 3 giây; TikTok thường cho 3 phút) | Tham số | S05-01; bộ Upload-Post §7.4, §12 |
| Chuẩn hóa trước khi đăng | Worker đổi ảnh HEIC sang JPEG và nén ảnh dưới 8 MB; video sang MP4 H.264 + AAC (`yuv420p`, `+faststart`). Không tự thêm viền hay cắt: Upload-Post tự làm cho Instagram, TikTok | Đề xuất nội bộ | Bộ Upload-Post §8.4a (U20, U21) |
| Số ảnh mỗi bài | Tối đa 10 | Tham số, kiểm chứng | S05-01, B2 |

§6-7 để định dạng và dung lượng "quyết khi thiết kế" nên các con số trên là đề xuất của đội.

## Dữ liệu [Đề xuất nội bộ]

`media`: `id`, `talent_id`, `kind` (`photo`, `video`), `source` (`upload`, `camera`, `ai_generated`, `self_made`), `storage_path` (Supabase, bản gốc lâu dài), ~~`onedrive_item_id`~~ (bỏ từ 30/11/2026), `width`, `height`, `duration_sec`, `size_bytes`, `uploaded_by` (tài năng hoặc quản lý), `created_at`. `draft_media`: `draft_id`, `media_id`, `order`.

## Màn hình

T-10: ba thẻ, lưới chọn có số thứ tự, "3件を選択中", ô lưu video tự làm, nút 送る, câu "mất mạng thì báo và gửi lại được; quá dung lượng thì hiện lý do" ([AG] trang 4). M-08: nút 写真・動画を送る (khung đỏ).

## Tích hợp

Supabase Storage (đường dẫn ký sẵn, tải tiếp được). Worker đổi HEIC, đọc kích thước, độ dài.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho ảnh 25 MB, thì không gửi được và có lý do.
2. Cho video 200 MB, mất mạng ở 50%, thì khi có mạng lại tải tiếp từ chỗ đứt.
3. Cho chọn 3 ảnh và gửi, thì T-09 hiện 3 ảnh theo đúng thứ tự đã chọn.
4. Cho Manager gửi ảnh thay, chỉ chấp nhận owner là tài khoản công ty và ghi người thực hiện nếu đi qua phiên Manager; không cho gửi thay Talent thường theo GJ xác nhận27/QA No.43. Nơi thao tác office (app hay quản trị) chờ No.66.
5. Không có yêu cầu tải lên nào đi qua hàm của Vercel với tệp lớn hơn 4 MB.

## Ngoài phạm vi của chức năng này

- Chỉnh sửa ảnh, video trong ứng dụng (cắt, lọc màu): không có chức năng.

## Phụ thuộc

4-1 (bản nháp), 6-4 (lưu), C2 (nơi lưu tạm).

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認26, 27.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S05-01 | Định dạng, dung lượng, độ dài, số ảnh | Không | Như bảng |
| C2 | Tải thẳng lên Supabase Storage | Không (chặn chạy thật) | Như C2 |
| B2 | Số ảnh tối đa mỗi bài | Không | 10 |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP05: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-7 (6-3), §9-3, UC-05, 確認26, 27. [AG] trang 4 (T-10), trang 7 (M-08).
- [File 18](../../Phan_tich/18_Ha_tang_he_thong.md) mục 4. [File 15](../../Phan_tich/15_Cau_hoi_lam_ro_luong.xlsx) B2, C2.

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Quyền làm thay theo GJ xác nhận27/QA No.43 chỉ dành tài khoản công ty. CR-09 cũ không còn là căn cứ cho Manager gửi thay Talent thường; thao tác office từ quản trị hay app còn No.66, không chốt hộ màn từ CR cũ.
- Q&A No.8 (19/11: Supabase hoặc OneDrive), CR-10: từ 30/11/2026 ảnh, video lưu lâu dài ở Supabase Storage private (quyết định người dùng); không chuyển sang OneDrive. fal.ai và Upload-Post lấy tệp bằng signed URL có hạn. Không cần liên kết công khai của OneDrive. [YK2] §6-7 6-4 còn ghi OneDrive, cần báo khách.
