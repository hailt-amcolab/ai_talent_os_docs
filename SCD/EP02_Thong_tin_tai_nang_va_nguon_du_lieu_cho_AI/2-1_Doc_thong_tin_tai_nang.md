<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Tài khoản và hồ sơ Talent: tên, email, モモ, điều khoản, đầu trang

Đăng ký bằng nghệ danh hay tên thật đều được; アデッソ muốn đổi được tên hiển thị vì nghệ danh có thể đổi (No.111). Email: アデッソ muốn Talent tự đổi email, hệ thống gửi mail xác nhận tới địa chỉ mới (No.112 phương án B); nhận xét FCP ở SP1_Scope AC-1-4-20 coi việc này đã quyết ở họp 02/12, cùng việc đổi mật khẩu từ menu T-08 (No.113 phương án B). Tên nhân vật giữ 「モモ」; icon đổi được nếu アデッソ chuẩn bị nhiều icon theo dáng モモ, không giới hạn số; đang chờ アデッソ gửi hình (No.129). Bỏ ô đồng ý của phụ huynh ở T-01 và dòng 「保護者の同意」 ở M-03; M-03 chỉ ghi 「18歳未満」 (Figma 12/03, SEQ 48). Bỏ màn T-02 trong app; điều khoản mở trang web không công khai do アデッソ làm, URL chưa có (SEQ 49). Đầu trang app Talent: bên trái là tên màn, bên phải là tên Talent, chuông, ☰; T-08 ghi 「ENTAMA」, tên nằm trong hồ sơ (SEQ 52, thay SEQ 44 và 46). M-07 gộp một thẻ: phần trên 「タレントの登録情報」 (ID, tên, ngày sinh, email; Manager không sửa), phần dưới 「AIコーチに伝えている情報」; M-08 ô hồ sơ cao khoảng 20 dòng, xem được toàn văn (04/12, SEQ 58, 66, 69).

**Phần còn mở/giới hạn:** No.111 chờ khách chọn: A (Manager đổi tên ở M-08) hay B (Talent tự đổi ở T-08). SEQ 58 ghi "Manager không sửa được ID, tên, ảnh, ngày sinh, email (đã xác nhận)": trái với phương án A của No.111, và với No.66 (Manager sửa email của 事務所アカウント). Cần chốt ai sửa tên. No.112 vẫn Open trên sheet dù nhận xét FCP coi là đã quyết. Câu chữ M-07 khi chưa có dữ liệu là bản AMCOLAB soạn (SEQ 51), chờ duyệt.

Căn cứ: QA `Q&A!A111:J111 (No.111); Q&A!A112:J112 (No.112); Q&A!A129:J129 (No.129); デザインFB!A39:K39 (SEQ 44); デザインFB!A41:K41 (SEQ 46); デザインFB!A43:K43 (SEQ 48); デザインFB!A44:K44 (SEQ 49); デザインFB!A46:K46 (SEQ 51); デザインFB!A47:K47 (SEQ 52); デザインFB!A53:K53 (SEQ 58); デザインFB!A61:K61 (SEQ 66); デザインFB!A64:K64 (SEQ 69)`; `EV-1394` / `DEC-0055`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA26112026 -->
> **30/11/2026: OneDrive đã bỏ hẳn** (quyết định người dùng, căn cứ QA No.101; khách chốt 02/12/2026). Mọi chỗ nhắc OneDrive trong file này hết hiệu lực: hồ sơ, chỉ thị, kiến thức, mục tiêu, số liệu chỉ ở Postgres; ảnh, video ở Supabase Storage. [YK2] còn ghi OneDrive, cần báo khách.

## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Kích hoạt tài khoản và hồ sơ

Talent được duyệt nhưng chưa đăng ký phương thức thanh toán vẫn ở 利用前; mỗi lần đăng nhập mở hướng dẫn khởi tạo. Đăng ký phương thức thanh toán xong tự chuyển 利用中, tạo thư mục riêng và báo Manager. Manager bấm 「登録完了」 để đánh dấu hoàn tất hồ sơ và bắt đầu AI coach; không tự kiểm đủ trường bắt buộc. M-08 của YK3 có hồ sơ, định hướng, sở thích/sở trường, mục tiêu tương lai, giọng điệu; không trường nào bắt buộc.

**Phần còn mở/giới hạn:** Ngày bắt đầu thu và cách xử lý khởi đầu giữa tháng vẫn theo No.49; đăng ký phương thức thanh toán không tự chứng minh đã thu tiền.

Căn cứ: QA `Q&A!A52:J52 (No.52); Q&A!A53:J53 (No.53); Q&A!A54:J54 (No.54); Q&A!A92:J92 (No.92)`; `EV-1331` / `DEC-0015`.

### Nhập thông tin và ưu tiên chỉ thị

Manager nhập/sửa 5 nhóm thông tin tại M-08 (YK3 bản 0.3), có lịch sử thay đổi; ChatGPT cũng xem/sửa cùng thông tin. Thông tin ngoài M-08 như sinh nhật/lịch xuất hiện được truyền qua hội thoại M-17 và lưu trong Postgres (hồ sơ, chỉ thị); không có thao tác sửa tệp ngoài hệ thống. Khi thông tin Talent mâu thuẫn chỉ thị AI, ưu tiên chỉ thị AI.

**Phần còn mở/giới hạn:** No.74 là đối chiếu YK3 ngày25/11; No.92 là trả lời FCP26/11. Giữ QA101 về DB và backup: không suy toàn bộ dữ liệu cần sao lưu riêng ngoài Postgres/Storage; phạm vi đồng bộ DB/MD là thiết kế đội cần làm rõ. Phạm vi/chi phí màn mới chưa tự được duyệt thương mại.

Căn cứ: QA `Q&A!A74:J74 (No.74); Q&A!A92:J92 (No.92)`; `EV-1332` / `DEC-0016`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

<!-- DELIVERY24112026 -->
## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. [Báo cáo và hash](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). Chưa là baseline/AC đã duyệt.

### AI agent và dữ liệu

G/H ghi xác nhận24/11: AI Coach là agent đọc/ghi Supabase; nhận chỉ thị, khen, đề xuất và ghi tiến độ Challenge, nhập chỉ thị qua hội thoại M-17 trong phạm vi; dữ liệu trong DB có backup; Adesso trả token và chỉnh prompt; không bảo đảm phán đoán đúng. J101 là phân vai NỘI BỘ25/11: OS nhập dữ liệu dịch vụ ngoài; agent quyết định giờ rồi ghi lịch để OS thực thi.

**Còn mở/giới hạn:** YK3 §2-5/3-3/3-8/AC chưa đồng bộ. Không suy agent được SQL tùy ý hoặc bỏ kiểm quyền. Byte ảnh/video chốt lưu ở Supabase Storage private (quyết định người dùng 30/11/2026, trong phạm vi QA No.8 cho phép); Không có OneDrive: hồ sơ, chỉ thị, số liệu nằm trong Postgres. Căn cứ: `QA Q&A!G101:J101 (No.101)`; `EV-1311`; QA No.101;TR-2-1;TR-2-2;TR-2-3;TR-2-4;TR-3-1;TR-3-2;TR-3-5;TR-8-8.

<!-- /DELIVERY24112026 -->

# 2-1 Đọc thông tin tài năng

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Ảnh chân dung và liên kết profile Adesso — PROPOSAL của nguồn:** M-21 thêm một ảnh cận mặt, trường URL profile Adesso và nút mở profile; vẫn có năm nhóm thông tin, lịch sử và chỉnh qua ChatGPT. **Giới hạn:** SD-M19 p26 chưa nêu hai đầu vào này. Chưa chốt tính bắt buộc, định dạng/quyền ảnh, nơi lưu, URL chỉ mở hay được AI đọc. Không tự fetch/crawl URL hoặc mở quyền ghi ảnh qua MCP. Nguồn `UI-M20 PDFtrang27`; EV `EV-1237`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Đối chiếu nguồn hiện hành — 20/11/2026

Folder Talent tạo tự động khi đăng ký thanh toán; folder office tạo ngay khi tạo tài khoản. Chưa nhập hồ sơ thì AI không tạo bài. Hồ sơ/chỉ thị đọc từ nguồn tương ứng; không yêu cầu Manager tạo folder thủ công.

Định dạng, chống ghi lặp/đồng thời và khôi phục là việc đội; chưa tự thay kiến trúc lưu trữ đã chốt.

Căn cứ: `T19:9;M19:7,17;BF19:4,18` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0561;EV-0592;EV-0602;EV-0616;EV-0630`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP02 – Thông tin tài năng và nguồn dữ liệu cho AI |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-4, chức năng 2-1; §7-5; §9-2 |
| Màn hình [AG] | Không có |
| Tên trong mã nguồn | Talent Data Loading |
| Mức sẵn sàng | 🟡 Vàng – luồng rõ. Chưa chạy thật được tới khi có quyền Microsoft Graph (S02-02); tốc độ đọc cho 1.000 người phải đo |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ⚠ đội đề xuất | ⚠ giờ bắt đầu là tham số | ⚠ đội đề xuất | ✅ không cần màn | ⚠ S02-02, đo tốc độ | ⚠ đội đề xuất | ⚠ 2-2, 8-8 |

## Mục đích

Mỗi sáng, trước giờ AIコーチ nhắn tin, đọc các file trong thư mục của tài năng và thư mục chung. Nội dung sửa đến hôm trước được dùng cho tin nhắn và bản nháp hôm nay (§6-4 chức năng 2-1, §7-5).

## Tác nhân

Hệ thống (worker, lô buổi sáng).

## Luồng chính

1. Lô buổi sáng bắt đầu ở giờ cài đặt (đề xuất 5:00, file 18 mục 6), sau khi đã lấy và ghi kết quả (8-7, 8-8).
2. Đọc thư mục chung (`共通/`) một lần cho cả lô.
3. Với mỗi tài năng ở trạng thái 利用中 (đang dùng): đọc `プロフィール.md`, `目標.md`, `AIメモ.md` và phần tóm tắt kết quả. Chỉ tải file đã đổi kể từ lần trước (so phiên bản eTag).
4. Lưu nội dung đã đọc vào bảng ảnh chụp ngữ cảnh, kèm thời điểm đọc.
5. Chuyển ngữ cảnh cho phần tạo tin nhắn và bản nháp (3-1, 3-6, 4-1).

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Đọc một file lỗi | Thử lại. Vẫn lỗi thì dùng bản đọc gần nhất, ghi nhật ký xử lý (C-03) | §9-3; S02-07 |
| Chưa có bản nào và chưa có hồ sơ | Không tạo bản nháp cho tài năng này hôm nay | UC-01 前提 |
| Microsoft Graph lỗi cho cả lô | Dùng bản đọc gần nhất cho mọi người, cảnh báo đội vận hành | §9-3 |
| File quá dài | Cắt theo giới hạn ký tự mỗi file, ghi cảnh báo. M-07 hiện "hồ sơ quá dài" | [Đề xuất nội bộ] |
| Quản lý sửa file trong lúc lô đang chạy | Dùng nội dung tại lúc đọc. Phần sửa sau áp dụng ngày mai | §6-4 ("前日までに書き換えた内容") |
| Quản lý sửa `AIメモ.md` | Cho phép, nhưng AI ghi thêm vào file có kiểm tra phiên bản để không đè mất | [Đề xuất nội bộ] |
| Lô không xong trước giờ nhắn | Cảnh báo đội vận hành. Tài năng chưa xử lý vẫn được làm tiếp, nhắn trễ | §9-2; file 18 mục 8 |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Đọc trước giờ nhắn | Khung sáng mặc định 8:00; trưa, tối theo [KS] 確認18 (giờ chưa có) | Tham số | §5-6, §6-4 |
| Giờ bắt đầu lô | 5:00 | Tham số [Đề xuất nội bộ] | — |
| Giới hạn độ dài mỗi file | 20.000 ký tự | Tham số [Đề xuất nội bộ] | — |
| Nội dung sửa đến hôm trước dùng cho hôm nay | — | Chốt | §6-4 |

## Dữ liệu [Đề xuất nội bộ]

`talent_context_snapshots`: `talent_id`, `file_name`, `etag`, `content`, `truncated`, `fetched_at`. Thư mục chung lưu với `talent_id` trống.

## Tích hợp

Microsoft Graph: đọc file theo mã thư mục, dùng eTag hoặc truy vấn thay đổi (delta) để chỉ tải file đã đổi. Đo tốc độ với 1.000 tài năng trước khi chốt giờ bắt đầu (§9-2).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho quản lý sửa `プロフィール.md` lúc 22:00, thì tin nhắn 8:00 hôm sau dùng nội dung mới.
2. Cho file không đổi từ hôm trước, thì lô không tải lại file đó.
3. Cho Microsoft Graph lỗi khi đọc tài năng A, thì A vẫn nhận tin nhắn dựa trên bản đọc gần nhất, và có một dòng nhật ký xử lý.
4. Cho tài năng chưa có hồ sơ, thì không có bản nháp cho tài năng đó.
5. Cho tài năng ở trạng thái 利用終了, thì lô không đọc thư mục của tài năng đó.

## Ngoài phạm vi của chức năng này

- Tạo tin nhắn và bản nháp (EP03, EP04). Ghi kết quả vào thư mục (8-8). AI ghi `AIメモ.md` (3-2).

## Phụ thuộc

- 2-2 (thư mục). 8-7, 8-8 (kết quả ghi trước khi đọc). Lô buổi sáng của worker (EP10, file 18).

## Câu hỏi mở

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S02-02 | (Bỏ 02/12/2026: không còn cần Microsoft Graph) | — | — |
| S02-07 | Đọc lỗi thì dùng bản gần nhất | Không | Như đề xuất |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP02: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §5-6, §6-4 (2-1), §7-5, §9-2, §9-3, UC-01 前提.
- [File 04](../../Phan_tich/04_Yeu_cau_chuc_nang.md) module 4. [File 18](../../Phan_tich/18_Ha_tang_he_thong.md) mục 6.

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.22 (đã chốt): file đọc lỗi định dạng hoặc thiếu thông tin là lỗi trong thiết kế của mình. **Hiện tình trạng đọc file ở màn chi tiết tài năng** (lần đọc gần nhất, thành công hay lỗi, file nào lỗi). Tài năng chưa có thông tin thì AIコーチ không đưa bản nháp ([YK2] UC-01 前提). Đóng S02-07.
- Mẫu file (ひな形) do khách (FutureCore) đưa; S02-04 không cần đề xuất mẫu của mình.
- Q&A No.54 (đang hỏi): có thể thêm nút "đã đăng ký xong" ở màn chi tiết tài năng thay cho việc tự kiểm tra file. Chờ trả lời.

</details>
