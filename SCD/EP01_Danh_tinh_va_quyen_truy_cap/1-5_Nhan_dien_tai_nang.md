<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### ID của Talent dạng 「E0001」

Mỗi Talent có một ID dạng 「E」 + 4 chữ số (E0001…). ID chỉ hiện ở màn quản lý, không hiện trong app của Talent (họp 02/12). Họp 04/12: ID hiện trong hồ sơ ở M-07; M-06 có cột ID và ô tìm theo cả tên và ID; Talent 申し込み中 (đang chờ duyệt) chưa có ID. AMCOLAB quyết nội bộ 06/12: 事務所アカウント (tài khoản văn phòng) cũng được cấp ID, cùng dãy số với Talent (Figma: dòng văn phòng ở M-06 là E0005).

**Phần còn mở/giới hạn:** No.148 vẫn Open: có sửa được ID không, ID của Talent 利用終了 (dừng dùng) có dùng lại không, chữ 「E」 nghĩa là gì chưa chốt. Thời điểm cấp mới suy ra được là khi duyệt ở M-03 (vì 申し込み中 chưa có ID). Ví dụ của アデッソ ở デザインFB SEQ 42 là 「A001」; nhận xét của FCP ở `Schedule_List scope.xlsx` (SP1_Scope, AC-1-7-04) ghi 「A0001」, còn No.148 và BR-1-7-05 ghi 「E0001」: cần FCP chốt một dạng. Việc cấp ID của 事務所アカウント là quyết định nội bộ, chưa hỏi khách. ID không có trong [YK2], 要件定義書 0.3版 và 御見積書 (báo giá) nên ảnh hưởng phạm vi cần đánh giá.

Căn cứ: QA `Q&A!A148:J148 (No.148); デザインFB!A38:K38 (SEQ 42)`; `EV-1387` / `DEC-0048`.

### Tài khoản và hồ sơ Talent: tên, email, モモ, điều khoản, đầu trang

Đăng ký bằng nghệ danh hay tên thật đều được; アデッソ muốn đổi được tên hiển thị vì nghệ danh có thể đổi (No.111). Email: アデッソ muốn Talent tự đổi email, hệ thống gửi mail xác nhận tới địa chỉ mới (No.112 phương án B); nhận xét FCP ở SP1_Scope AC-1-4-20 coi việc này đã quyết ở họp 02/12, cùng việc đổi mật khẩu từ menu T-08 (No.113 phương án B). Tên nhân vật giữ 「モモ」; icon đổi được nếu アデッソ chuẩn bị nhiều icon theo dáng モモ, không giới hạn số; đang chờ アデッソ gửi hình (No.129). Bỏ ô đồng ý của phụ huynh ở T-01 và dòng 「保護者の同意」 ở M-03; M-03 chỉ ghi 「18歳未満」 (Figma 12/03, SEQ 48). Bỏ màn T-02 trong app; điều khoản mở trang web không công khai do アデッソ làm, URL chưa có (SEQ 49). Đầu trang app Talent: bên trái là tên màn, bên phải là tên Talent, chuông, ☰; T-08 ghi 「ENTAMA」, tên nằm trong hồ sơ (SEQ 52, thay SEQ 44 và 46). M-07 gộp một thẻ: phần trên 「タレントの登録情報」 (ID, tên, ngày sinh, email; Manager không sửa), phần dưới 「AIコーチに伝えている情報」; M-08 ô hồ sơ cao khoảng 20 dòng, xem được toàn văn (04/12, SEQ 58, 66, 69).

**Phần còn mở/giới hạn:** No.111 chờ khách chọn: A (Manager đổi tên ở M-08) hay B (Talent tự đổi ở T-08). SEQ 58 ghi "Manager không sửa được ID, tên, ảnh, ngày sinh, email (đã xác nhận)": trái với phương án A của No.111, và với No.66 (Manager sửa email của 事務所アカウント). Cần chốt ai sửa tên. No.112 vẫn Open trên sheet dù nhận xét FCP coi là đã quyết. Câu chữ M-07 khi chưa có dữ liệu là bản AMCOLAB soạn (SEQ 51), chờ duyệt.

Căn cứ: QA `Q&A!A111:J111 (No.111); Q&A!A112:J112 (No.112); Q&A!A129:J129 (No.129); デザインFB!A39:K39 (SEQ 44); デザインFB!A41:K41 (SEQ 46); デザインFB!A43:K43 (SEQ 48); デザインFB!A44:K44 (SEQ 49); デザインFB!A46:K46 (SEQ 51); デザインFB!A47:K47 (SEQ 52); デザインFB!A53:K53 (SEQ 58); デザインFB!A61:K61 (SEQ 66); デザインFB!A64:K64 (SEQ 69)`; `EV-1394` / `DEC-0055`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Đăng ký của người dưới 18 tuổi và mật khẩu tạm

T-01 không có ô 「保護者の同意を得ています」 (đã có đồng ý của phụ huynh). Đồng ý của phụ huynh do アデッソ lấy khi ký hợp đồng với Talent; AI育成OS không lưu bản ghi đồng ý (họp 24/11; 前提 UC-03-8; YK 3-6). M-03 chỉ hiện tham khảo "dưới 18 tuổi" tính từ ngày sinh. Mật khẩu tạm gửi sau khi duyệt không có hạn dùng và không có nút gửi lại; mất email thì Talent dùng 「パスワードを忘れたとき」 ở màn đăng nhập.

**Phần còn mở/giới hạn:** No.137 là quyết định nội bộ AMCOLAB, chưa báo khách; mật khẩu tạm không hết hạn là rủi ro bảo mật đội cần đánh giá. Thiết kế đã vẽ ô đồng ý ở T-01 và dòng đồng ý ở M-03 phải bỏ.

Căn cứ: QA `Q&A!A136:J136 (No.136); Q&A!A137:J137 (No.137)`; `EV-1383` / `DEC-0045`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

# 1-5 Nhận diện tài năng

> **30/11/2026: OneDrive đã bỏ hẳn** (quyết định người dùng, căn cứ QA No.101; khách chốt 02/12/2026). Mọi chỗ nhắc OneDrive trong file này hết hiệu lực: hồ sơ, chỉ thị, kiến thức, mục tiêu, số liệu chỉ ở Postgres; ảnh, video ở Supabase Storage. [YK2] còn ghi OneDrive, cần báo khách.

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Chống giống nhau và phân tích chéo Talent — PROPOSAL của nguồn:** Đề nghị cá nhân hóa giọng/chủ đề và so nội dung/ý tưởng video của 200 Talent trước khi đăng, đề xuất khác khi giống nhau. **Giới hạn:** Cá nhân hóa đã có hướng; so chéo 200 người là phần dữ liệu/chi phí khác, không bảo đảm bằng một prompt. Không đưa dữ liệu Talent khác vào hội thoại/output hoặc tự nới quyền truy cập. Nguồn `ISS22-P PDFtrang5; ADV22 PDFtrang3; ADV22 PDFtrang11`; EV `EV-1245;EV-1254;EV-1262`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Đối chiếu nguồn hiện hành — 20/11/2026

Talent chỉ xem dữ liệu của mình; mọi Manager xem mọi Talent và toàn bộ hội thoại. Phạm vi nhận thông báo khác phạm vi xem dữ liệu.

Không phát sinh quyết định nghiệp vụ mới từ phần nguồn này; các đề xuất kỹ thuật cũ vẫn là đề xuất.

Căn cứ: `T19:11,23;M19:1,10,13` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0563;EV-0575;EV-0586;EV-0595;EV-0598`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP01 – Danh tính và quyền truy cập |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-1, chức năng 1-5; §3-2; §10-1 |
| Màn hình [AG] | Không có màn riêng. Áp dụng cho mọi màn của tài năng |
| Tên trong mã nguồn | Talent Identification & Data Isolation |
| Mức sẵn sàng | 🟢 Xanh – chỉ cần đội chốt thiết kế, không chờ khách |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ✅ | ⚠ đội đề xuất | ✅ không cần màn | ✅ | ⚠ đội đề xuất | ⚠ cần 1-4, 2-2 |

## Mục đích

Hệ thống luôn biết đang phục vụ tài năng nào. Mọi câu trả lời của AIコーチ và mọi bản nháp chỉ dùng dữ liệu của đúng tài năng đó. Nhiều tài năng dùng cùng lúc cũng không lộ thông tin của nhau (§6-1 chức năng 1-5).

## Tác nhân và quyền

- Hệ thống (API và worker): xác định tài năng, chỉ đọc và ghi dữ liệu của tài năng đó.
- Tài năng: chỉ thấy bản nháp, hội thoại, kết quả của mình (§3-2, §10-1).
- Quản lý: thấy mọi tài năng (§3-2, 確認41). Quyền của quản lý do chức năng 1-6 lo.

## Điều kiện trước, kết quả sau

- **Trước:** tài năng đã đăng nhập (1-4). Hồ sơ của tài năng nằm trong Postgres và Supabase Storage (không còn thư mục OneDrive, 2-2 bỏ).
- **Sau:** mỗi yêu cầu, mỗi việc nền đều gắn đúng một tài năng.

## Luồng chính

1. **Yêu cầu từ ứng dụng:** lấy người dùng từ phiên đăng nhập, tìm bản ghi tài năng tương ứng. Mọi truy vấn chạy với quyền của người dùng đó, và RLS (bảo mật theo dòng) của Postgres lọc dữ liệu.
2. **Việc nền trên worker:** mỗi việc mang theo đúng một mã tài năng. Worker chỉ đọc dữ liệu của tài năng đó trong cơ sở dữ liệu và Supabase Storage.
3. **Gọi OpenAI:** mỗi lần gọi chỉ đưa dữ liệu của một tài năng. Không dùng chung luồng hội thoại hay bộ nhớ đệm giữa các tài năng.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Không có phiên đăng nhập, hoặc phiên hết hạn | Trả lỗi chưa đăng nhập, về T-02 | [Đề xuất nội bộ] |
| Tài năng gọi API với mã dữ liệu của tài năng khác | RLS trả về rỗng, hoặc lỗi không có quyền. Không tiết lộ dữ liệu có tồn tại hay không | §10-1 |
| Tài năng chưa có thư mục, hoặc quản lý chưa nhập hồ sơ | Không gọi AI để tạo bản nháp | UC-01 前提 |
| Việc nền không có mã tài năng, hoặc thư mục không khớp | Dừng việc, ghi nhật ký xử lý, không chạy tiếp | [Đề xuất nội bộ] |
| Tài khoản công ty | Đối xử như một tài năng | §3-1 |

## Quy tắc và giá trị

| Quy tắc | Nguồn |
|---|---|
| Tài năng chỉ thấy dữ liệu của mình | §3-2, §10-1 |
| Mọi quản lý thấy mọi tài năng | §3-2, 確認41 |
| Chỉ gửi AI phần dữ liệu cần cho lần trả lời hoặc lần tạo bản nháp đó | §10-2 |

## Dữ liệu [Đề xuất nội bộ]

- Mọi bảng chứa dữ liệu tài năng có cột `talent_id` bắt buộc, kèm chính sách RLS: tài năng chỉ đọc và ghi dòng có `talent_id` của mình; quản lý (vai trò `manager`) đọc mọi dòng.
- Không còn `talents.onedrive_folder_id` (bỏ 30/11/2026, migration `20261130000100`): phạm vi đọc của worker là bản ghi của tài năng đó.
- Khóa quản trị (service role) chỉ dùng trên worker và máy chủ, không bao giờ xuống trình duyệt (file 18 mục 7).

## Màn hình

Không có màn riêng.

## Tích hợp

- **Truy cập tệp:** chỉ theo khóa đối tượng của tài năng trong Supabase Storage, không liệt kê cả bucket.
- **OpenAI:** mỗi lần gọi một tài năng.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho tài năng A và B, khi A gọi API đọc hội thoại, bản nháp, kết quả bằng mã của B, thì không nhận được dữ liệu nào của B.
2. Cho mọi bảng có cột `talent_id`, thì đều có chính sách RLS. Kiểm thử tự động liệt kê bảng thiếu chính sách và báo lỗi.
3. Cho A và B trò chuyện với AIコーチ cùng lúc, thì câu trả lời cho A không chứa thông tin trong hồ sơ của B, và ngược lại.
4. Cho một việc nền của A, khi chạy, thì worker chỉ đọc dữ liệu và tệp của A.
5. Cho quản lý đã đăng nhập, thì đọc được dữ liệu của mọi tài năng.

## Ngoài phạm vi của chức năng này

- Đăng nhập (1-4, 1-6). Ghi nhật ký quản lý xem thông tin (7-6).

## Phụ thuộc

- 1-4 (phiên đăng nhập của tài năng). 2-2 (bỏ 02/12/2026; thay bằng bucket Supabase Storage theo tài năng). Viết mã được trước, dùng bucket dev.

## Câu hỏi mở

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| 確認41 | Mọi quản lý thấy mọi tài năng | Không | Đúng như [YK2] |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP01: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §3-2, §6-1 (1-5), §10-1, §10-2, UC-01 前提, 確認41.
- [File 04](../../Phan_tich/04_Yeu_cau_chuc_nang.md) module 1. [File 18](../../Phan_tich/18_Ha_tang_he_thong.md) mục 4 và 7.
