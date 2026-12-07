<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Không có AI tạo ảnh; chọn ảnh trực tiếp từ máy

AI không tạo và không sửa ảnh; câu "AI が作った画像" trong biên bản 02/12 là ghi nhầm. Trước khi đăng, Talent xem bản nháp gồm ảnh mình gửi và câu chữ AI viết (No.156 phương án A, 04/12; SEQ 37). Khi chọn ảnh, app mở thẳng thư viện ảnh của máy; bài ảnh được 「この案で採用」 (chấp nhận bản này) mà không cần tạo video (02/12, SEQ 36).

**Phần còn mở/giới hạn:** No.156 vẫn Open. FCP còn phải sửa 2-4-4 và T-12 ❷ của 要件定義書.

Căn cứ: QA `Q&A!A156:J156 (No.156); デザインFB!A33:K33 (SEQ 36); デザインFB!A34:K34 (SEQ 37)`; `EV-1392` / `DEC-0053`.

### Thanh toán: キャリア決済, phí video, 支払い待ち

アデッソ cần キャリア決済 (thanh toán qua nhà mạng); Square không hỗ trợ nên phải gấp rút tìm đơn vị trung gian thanh toán khác có hỗ trợ (04/12, No.157, 159). T-06 hiện cả nút キャリア決済 và nút thẻ tín dụng (02/12, No.4, SEQ 39). Tiêu chí nghiệm thu 11-4 (別紙A (phụ lục A) 1-1) đổi thành "các phương thức mà đơn vị trung gian hỗ trợ" (No.159 phương án A; FCP đã sửa). Tạo video tính 1 lượt khi gửi yêu cầu; video không tạo được thì không tính lượt, không thu tiền (No.158 phương án A; FCP đã sửa 要件定義書 cho thống nhất). T-14 bỏ chữ 「（目安）」 (ước tính) vì thu đúng số tiền đặt ở M-18 (SEQ 53). M-07 hiện rõ nhãn 「月額の支払い済み」 (đã trả phí tháng) (04/12, SEQ 45).

**Phần còn mở/giới hạn:** Phí video thu gộp cuối tháng hay thu mỗi lần: chưa chốt, quyết sau khi chọn đơn vị trung gian (No.49, 157). No.151 (bài đã đặt lịch có đăng trong lúc 支払い待ち (chờ thanh toán) không) ghi chưa chốt trên sheet Q&A; nhưng nhận xét FCP ở `Schedule_List scope.xlsx` (SP1_Scope, AC-1-4-04) trích 業務要件11-7: tháng đầu 支払い待ち vẫn dùng bình thường; quá 1 tháng thì dừng AIコーチ, tạo video và đặt lịch mới, còn bài đã đặt lịch vẫn đăng. Như vậy là phương án B cộng thêm 1 tháng ân hạn, khác No.86 ② và khác No.63; cần FCP xác nhận để đóng No.151. Lịch trình ghi mốc 1 (chọn đơn vị trung gian, nộp hồ sơ Square) là 完了 (xong), nay phải mở lại. Câu 「ご請求の金額は、表示の金額と変わる場合があります」 và tên mục ở M-18 chưa đổi.

Căn cứ: QA `Q&A!A5:J5 (No.4); Q&A!A50:J50 (No.49); Q&A!A151:J151 (No.151); Q&A!A157:J157 (No.157); Q&A!A158:J158 (No.158); Q&A!A159:J159 (No.159); デザインFB!A13:K13 (SEQ 12); デザインFB!A36:K36 (SEQ 39); デザインFB!A40:K40 (SEQ 45); デザインFB!A48:K48 (SEQ 53)`; `EV-1393` / `DEC-0054`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Hội thoại, sửa bản nháp và gợi ý video

ホーム T-09 hiện 「動画の案」 (gợi ý video) trong khung riêng, bấm mở T-14; app báo việc tạo video có phí (họp 27/11). Từ T-12 bấm 「AIコーチに直しを依頼」 sang T-11: hội thoại hiện 投稿案 cần sửa (văn bản và hashtag); AI sửa ghi đè 投稿案 gốc, không thêm bản mới; quay lại T-12 bằng nút ④「投稿案を見る」, nút này hiện cả khi AI vừa sửa xong. Khi AI đề xuất チャレンジ (thử thách) ở T-11 có hai nút 「やってみる」「今回はやめておく」, vẫn gõ trả lời được. Talent tự sửa văn bản ở T-12: giới hạn ký tự lấy mức nhỏ nhất trong các SNS đã nối, có bộ đếm. T-11 có nút ảnh: chụp bằng camera và đưa thẳng vào hội thoại; không gửi video hay PDF. Ảnh gửi qua hội thoại lưu làm tư liệu đăng bài như ảnh gửi ở T-13, cùng giới hạn số lượng và dung lượng.

**Phần còn mở/giới hạn:** No.102/132 dẫn 要件定義書 0.4版 (T-09 ❻, mục 2-4-4); bản 0.4 chưa có trong source_requiments (mới có 0.3 ở 24112026/). Khách sẽ bổ sung T-11/T-12 theo No.109 — cần kiểm khi nhận bản mới. Giới hạn ký tự cụ thể từng SNS phải lấy từ tài liệu chính thức của SNS. Cột Status của các số FCP 02/12 vẫn Open.

Căn cứ: QA `Q&A!A102:J102 (No.102); Q&A!A109:J109 (No.109); Q&A!A121:J121 (No.121); Q&A!A122:J122 (No.122); Q&A!A132:J132 (No.132)`; `EV-1380` / `DEC-0042`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- QA26112026 -->
## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Đơn giá, ghi lượt và điều chỉnh phí video

Manager đặt một đơn giá video chung tại cài đặt toàn hệ thống M-18 ❺; Adesso quyết giá cụ thể sau kiểm Kling. Lượt tính theo giá tại thời điểm 依頼, đổi giá không tính lại lượt cũ. Lỗi dịch vụ trừ lượt ngay khi báo lỗi; nếu đã tổng hợp thì trừ vào kỳ sau. Yêu cầu sau ngày chốt kỳ vào kỳ sau, theo ngày 依頼. Tổng hợp phí video tháng vào cuối hoặc đầu tháng để chuyển Square.

**Phần còn mở/giới hạn:** No.2 vẫn Open về số tiền; No.4/49 còn chờ khả năng Square và ngày chốt cụ thể. Không đồng nhất đơn giá thu Talent với chi phí provider.

Căn cứ: QA `Q&A!A3:J3 (No.2); Q&A!A62:J62 (No.62)`; `EV-1342` / `DEC-0026`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

<!-- DELIVERY24112026 -->
## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. [Báo cáo và hash](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). Chưa là baseline/AC đã duyệt.

### Video và âm nhạc

Nhạc chỉ dùng loại không bản quyền theo cách gọi của nguồn; video cơ bản làm ảnh Talent chuyển động, một dạng cố định; video cầu kỳ làm ngoài rồi nhập vào. Khi provider không nhận ảnh trẻ em thì dùng video Talent tự quay.

**Còn mở/giới hạn:** Độ dài/chất lượng 確認61 và số ảnh 確認62 vẫn chưa quyết. Nhạc thịnh hành do Talent thêm ở app SNS. Không xác nhận điều khoản bản quyền/provider độc lập trong đợt này. Căn cứ: `KS 20261122!G3:I9 (No.2,5–8)`; `EV-1315`; QA No.36;QA No.60;確認61;確認62;TR-5-1;TR-5-2.

### YK3: video tính lượt

Nguồn vừa nói thời điểm tính lượt còn chờ kiểm chứng, vừa mô tả nút tạo tính1lượt lúc yêu cầu; mục thanh toán loại video tạo lỗi khỏi số lượt.

**Còn mở/giới hạn:** Giữ điểm chưa nhất quán về ghi nhận/đảo lượt/phí khi lỗi; không tự chọn lúc request hay thành công. Tiếp tục No.60 và thiết kế provider. Căn cứ: `YK3 §2-4-8 w:p475,485; §2-4-11 w:p644`; `EV-1330`; QA No.60;TR-5-4;TR-5-1.

<!-- /DELIVERY24112026 -->

# 5-1 Tạo video

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Âm nhạc và hoàn tất trong ứng dụng SNS — PROPOSAL của nguồn:** Đề nghị hai đường: đăng qua API với nhạc gốc/đủ quyền và hoàn tất trong app SNS khi cần nhạc thịnh hành hoặc chỉnh sửa đặc biệt; video AI dùng nhạc phù hợp quyền sử dụng. **Giới hạn:** Không coi nhãn copyright-free là bảo đảm quyền thương mại. Chưa xác minh thao tác bàn giao Instagram/TikTok, tài khoản áp dụng và quyền từng bản nhạc. Nguồn `ISS22-P PDFtrang4; ISS22-P PDFtrang6; ADV22 PDFtrang6`; EV `EV-1244;EV-1246;EV-1257`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Video ngắn và slideshow:** Câu hỏi/đề xuất chỉnh còn video ngắn, bỏ mô tả chọn slideshow và ước tính chi phí slideshow. **Còn mở/giới hạn:** Đây là cột đề xuấtF, chưa có quyết địnhK cho việc xóa slideshow. Giữ khác biệt với QA No.36/CR-04; không ghi giảm phạm vi đã chốt. Nguồn `KS 確認事項!F72;確認事項!F86`; bằng chứng `EV-0986`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

T-14 bản 19/11 chỉ mô tả video ngắn từ ảnh; tạo khi Talent yêu cầu và xem giá trước.

CONFLICT: QA No.36/CR-04 trước có cả video ngắn và slideshow; nguồn 19/11 chỉ nêu short. Không tự xóa slideshow hoặc suy đã duyệt đổi phạm vi.

Căn cứ: `T19:20;BF19:12` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0572;EV-0624`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP05 – Tư liệu và video AI |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-8, chức năng 5-1; §5-7; UC-06, UC-06 前提 |
| Màn hình [AG] | T-11 (tạo video), T-12 (xem), T-14 (thông báo xong); M-08 (nút 動画を作る, chỉ cho tài khoản công ty, [KS] 確認27) |
| Tên trong mã nguồn | AI Video Generation |
| Mức sẵn sàng | 🔴 Đỏ – chưa rõ cách làm video trình chiếu ảnh (S05-05), chưa có đơn giá, chưa kiểm chứng tham số và thời gian tạo của Kling |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ⚠ S05-05 | ⚠ đội đề xuất | ❌ đơn giá | ⚠ đội đề xuất | ✅ | ❌ kiểm chứng Kling | ⚠ đội đề xuất | ⚠ 5-4, 6-3 |

## Mục đích

Tài năng chọn loại video (ショート動画: người trong ảnh chuyển động; スライド動画: các ảnh nối tiếp), chọn ảnh, xem độ dài dự kiến và đơn giá rồi yêu cầu tạo. Tạo xong thì báo. Tạo lỗi thì báo lý do và không tính lần tạo (§6-8 chức năng 5-1, §5-7).

## Tác nhân và quyền

- Tài năng: tạo video cho bài của mình.
- Quản lý: tạo thay ở M-08, **chỉ cho tài khoản công ty** ([KS] 確認27); số lần vẫn đếm cho tài khoản đó, phí do アデッソ quyết toán nội bộ.

## Luồng chính

1. Từ T-09 bấm 動画を作る, mở T-11.
2. Chọn loại: ショート動画 hoặc スライド動画 (確認31). Chọn ảnh từ tư liệu đã gửi (ショート: 1 ảnh; スライド: 2–10 ảnh, theo thứ tự).
3. Hiện độ dài dự kiến, **đơn giá mỗi lần (giá tham khảo)**, câu "số tiền thu có thể khác số hiện ở đây; tạo lại cũng tính một lần", số lần đã tạo trong tháng (5-4).
4. Bấm この内容で動画を作る (tạo video với nội dung này): tạo bản ghi lần tạo ở trạng thái "đang tạo", **tính một lần** (5-4), đưa việc vào hàng đợi. Tài năng đóng ứng dụng được (UC-06 前提).
5. Worker:
   - ショート動画: gửi ảnh và câu mô tả chuyển động sang Kling qua fal.ai. Câu mô tả do hệ thống tạo từ bản nháp (chủ đề, kịch bản), tài năng không nhập (S05-06).
   - スライド動画: cách làm chờ S05-05 (dùng Kling, hay hệ thống tự ghép ảnh).
6. Nhận kết quả qua webhook của fal.ai: chuẩn hóa định dạng (5-2), lưu (6-4, nguồn `ai_generated`), trạng thái "xong".
7. Báo tài năng: thông báo trong ứng dụng và thông báo đẩy "動画ができました" ([AG] T-14; 別紙A chưa có loại này, xem A6). Mở thông báo thì vào T-12 (5-3).

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| fal.ai báo lỗi | Trạng thái "lỗi", hiện lý do, **trả lại** lần đã tính | §6-8, §6-3 chức năng 5-4 |
| Quá 15 phút không có kết quả | Coi là lỗi, trả lại lần đã tính | S05-08 |
| Bấm tạo hai lần liên tiếp | Lần hai bị chặn khi lần một đang tạo | [Đề xuất nội bộ] |
| fal.ai ngừng dịch vụ | Tắt nút tạo video, hiện "tạm thời không tạo được"; các chức năng khác vẫn chạy | §9-3 |
| Ảnh không hợp (không có người, quá nhỏ) | Kiểm tra trước khi gửi; không đạt thì báo, không tính lần | [Đề xuất nội bộ] |
| Webhook đến hai lần | Xử lý một lần (khóa theo mã yêu cầu) | [Đề xuất nội bộ] |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Loại video | ショート動画, スライド動画 | Giả định (確認31) | §5-7 |
| Tính lần | Khi tài năng xác nhận yêu cầu; tạo lại cũng tính; lỗi phía dịch vụ thì không tính | Chốt | §6-3 chức năng 5-4 |
| Đơn giá mỗi lần | アデッソ quyết | ❌ chưa có | UC-06 前提 |
| Không có lượt miễn phí, không có trần tháng | — | Chốt | [AG] T-11 |
| Thời gian chờ tối đa | 15 phút | Tham số | S05-08 |
| Số ảnh | Video ngắn 1 ảnh; trình chiếu 2–10 ảnh | Tham số | S05-07 |

## Dữ liệu [Đề xuất nội bộ]

`video_jobs`: `id`, `talent_id`, `draft_id`, `type` (`short`, `slide`), `source_media_ids[]`, `prompt`, `requested_by` (tài năng hoặc quản lý), `status` (`queued`, `generating`, `done`, `failed`), `fal_request_id`, `result_media_id`, `billable` (true; về false khi lỗi), `unit_price_jpy` (giá lúc yêu cầu), `error_reason`, `requested_at`, `finished_at`.

## Màn hình

T-11: hai loại, lưới ảnh, khung vàng độ dài và giá ("¥—" tới khi có đơn giá), nút この内容で動画を作る, "đóng ứng dụng được, xong sẽ báo", "今月の動画生成回数". M-08: nút 動画を作る (khung đỏ).

## Tích hợp

fal.ai (Kling): gửi theo hàng đợi, nhận kết quả qua webhook. Phải kiểm chứng: mô hình, độ dài (5 hay 10 giây), độ phân giải, thời gian tạo, chi phí thực tế mỗi lần (B9).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho tài năng xác nhận tạo ショート動画, thì số lần trong tháng tăng 1 ngay và có việc ở hàng đợi.
2. Cho fal.ai trả lỗi, thì tài năng thấy lý do và số lần trở về như trước.
3. Cho tạo xong khi tài năng đã đóng ứng dụng, thì có thông báo; mở thông báo vào T-12.
4. Cho Manager yêu cầu tạo thay, chỉ cho tài khoản công ty; đếm lượt phục vụ quyết toán nội bộ, không lập phí phải thu cho Talent thường. Yêu cầu làm thay Talent thường bị từ chối theo GJ xác nhận27/QA No.43; nơi thao tác office còn chờ No.66, không tự khẳng định màn quản trị đã chốt.
5. Cho fal.ai ngừng, thì nút tạo bị tắt và các màn khác vẫn dùng được.

## Ngoài phạm vi của chức năng này

- Tài năng tự viết câu mô tả cho AI (S05-06). Thêm nhạc nền (bản quyền; [YK2] không có).
- Gói lượt miễn phí, trần chi phí tháng: đã bỏ ở v2.

## Phụ thuộc

6-3, 6-4 (tư liệu), 5-2, 5-4 (đếm và thu phí, EP08), 6-1 (thông báo).

## Câu hỏi mở

Video do AI tạo hoặc AI chỉnh phải ghi nhãn theo điều khoản mạng xã hội khi đăng ([KS] 前提 UC-06-3).

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認27, 31.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S05-05 | Cách làm và tính phí video trình chiếu ảnh | Có | — |
| — | Đơn giá mỗi lần (アデッソ quyết) | Có (chạy thật) | Hiện "¥—" |
| B8 | Quản lý tạo thay thì tính cho tài năng | Không | Như B8 |
| B9 | Đơn giá cố định hay theo chi phí thật | Không (thuộc EP08) | Đơn giá cố định |
| S05-06 | Hệ thống tự viết câu mô tả chuyển động | Không | Như đề xuất |
| S05-07 | Số ảnh mỗi loại | Không | 1 và 2–10 |
| S05-08 | Quá 15 phút coi là lỗi | Không | Như đề xuất |
| A6 | Thông báo "video tạo xong" chưa có trong 別紙A | Không | Theo [AG] T-14 |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP05: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §5-7, §6-3 (5-4), §6-8 (5-1), §9-3, UC-06, UC-06 前提, 確認27, 31.
- [AG] trang 4 (T-11, T-12), trang 5 (T-14), trang 7 (M-08). [File 15](../../Phan_tich/15_Cau_hoi_lam_ro_luong.xlsx) A6, B8, B9.

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.36, CR-04 (đã chốt): hai loại video. **Video trình chiếu ảnh làm ở máy chủ bằng cách ghép ảnh, không gọi thêm dịch vụ AI** (không qua fal.ai). Video ngắn vẫn qua Kling. Đóng S05-05.
- CR-09 (đã chốt làm ở SP1): quản lý tạo video thay từ màn quản trị, gọi cùng luồng với tài năng. **Bảng xác nhận 17/11 ([KS] 確認27) thu hẹp: chỉ làm thay cho tài khoản công ty**, nên phần "phí tính vào hóa đơn của tài năng" không còn dùng. Đóng B8.
- Q&A No.2, No.62: đơn giá video là một giá trị cài đặt ở màn quản trị.


</details>

</details>
