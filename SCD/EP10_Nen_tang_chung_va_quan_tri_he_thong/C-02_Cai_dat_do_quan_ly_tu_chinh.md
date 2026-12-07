<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Chỉ thị AI: một bản cho mỗi Talent, không chia 「場面」; category

Bỏ cách chọn 「場面」 (tình huống: lời nhắn hằng ngày, viết bài…) ở M-16 rồi viết chỉ thị riêng cho từng tình huống. Mỗi Talent có một bản chỉ thị gộp (tính cách, định hướng, khung giờ đăng…), AIコーチ làm theo bản đó; vẫn giữ chỉ thị toàn bộ (No.149). Figma 12/03 đã bỏ 「場面」 ở M-15, M-16, M-17 (chỉ bản máy tính; SEQ 31, 50). Category (nhóm): giữ đăng ký nhóm và ô chỉ thị theo nhóm, nhưng chỉ thị toàn bộ và chỉ thị theo Talent là chính. Talent thuộc nhiều nhóm mà chỉ thị mâu thuẫn thì AI tự chọn; không có mục đặt thứ tự nhóm, không có màn xem chỉ thị cuối cùng (No.99 bổ sung 02/12, SEQ 24). Câu này thay câu trả lời 26/11 "theo thứ tự Manager đặt". Muốn nhắn chung cho mọi người trong một nhóm thì chỉ thị qua 「AIとの会話」 (M-17). FCP giải thích 04/12 (No.155): chỉ thị cho từng Talent được soạn bằng ChatGPT (gói cố định) ở phía màn quản lý, từ đó tạo file và chỉ thị đưa cho AIコーチ, nên bản dài khoảng 3 trang không phải lần nào cũng gửi nguyên sang AIコーチ; FCP ghi giải thích này vào 要件定義書.

**Phần còn mở/giới hạn:** No.99, 149, 155 vẫn Open; No.99 đang chờ アデッソ xác nhận cách mới. Giới hạn số ký tự chưa chốt (0.6版 ghi 1.000; AMCOLAB đề xuất 5.000 ở No.149 và khoảng 10.000 ở No.155). Có giữ chức năng thử, lịch sử lưu, quay về bản cũ không chưa chốt (Figma vẫn có 「前の版に戻す」 ở M-16, SEQ 67). DEC-0041 (Talent > nhóm > toàn bộ) vẫn đúng cho Talent và toàn bộ; riêng phần "giữa các nhóm" nay giao cho AI. No.155 mô tả AIコーチ chạy bằng OpenAI API, khác giả định của AI Core v2 (xem báo cáo tiếp nhận 08/12).

Căn cứ: QA `Q&A!A149:J149 (No.149); Q&A!A99:J99 (No.99); Q&A!A155:J155 (No.155); デザインFB!A25:K25 (SEQ 24); デザインFB!A31:K31 (SEQ 31); デザインFB!A45:K45 (SEQ 50)`; `EV-1388` / `DEC-0049`.

### Từ cấm và bước Talent xác nhận trước khi đăng

Bài có từ cấm: AI viết lại rồi đặt lịch; không dừng đăng, không chuyển về 承認待ち (chờ duyệt) (02/12, SEQ 23, theo No.71). Talent đã chọn 「投稿の前に確認」 (xem trước khi đăng) được xem câu AI đã sửa trước khi 採用 (chấp nhận); Talent chọn 「確認しないで投稿」 giữ như No.71 ③ (No.154 phương án A, 04/12). FCP sửa câu "không có bước Talent xem lại" ở 0.6版 13-2 và T-12 ❹. Cài đặt 「投稿の前に確認」 chỉ dùng cho đăng tự động; bài đăng thường (tạo qua hội thoại với AIコーチ) luôn do Talent xác nhận. M-11 hiện 「└ 投稿の前に確認」 ngay dưới dòng đăng tự động, chỉ khi đăng tự động đang dùng (04/12, Figma 06/12, SEQ 60).

**Phần còn mở/giới hạn:** No.154 vẫn Open dù đã có trả lời 04/12. SEQ 60 thay câu của khối 26/11 "T-08 ❺ chọn xác nhận trước khi đăng và áp dụng cho cả hai cách". 0.6版 chưa có trong repo nên chưa đối chiếu được câu đã sửa.

Căn cứ: QA `Q&A!A154:J154 (No.154); デザインFB!A24:K24 (SEQ 23); デザインFB!A55:K55 (SEQ 60)`; `EV-1391` / `DEC-0052`.

### Màn quản lý: M-06, M-07b, M-09, mục tiêu, nhóm, lịch sử thay đổi

M-06 đã xem trên màn hình 04/12: tổng follower và số tăng trong 1 tuần, follower từng SNS, số bài tháng này (sắp xếp được), bài cuối và số ngày không đăng (từ 3 ngày liền thì màu cam), Manager phụ trách ("-" nếu chưa có), có dùng đăng tự động không, trạng thái kết nối SNS (mất kết nối vẫn hiện số cuối), ID, và cả Talent 申し込み中 (đang chờ duyệt). Talent 利用終了 (dừng dùng) mặc định không hiện, chỉ hiện khi chọn ở lọc trạng thái (SEQ 56). Trên danh sách có tab 「全員」 (tất cả) và tab từng nhóm kèm số người; vẫn giữ cột nhóm (SEQ 57). Lọc 「投稿の方法」 đã bị bỏ khỏi Figma (SEQ 55, chưa hỏi アデッソ). Mục tiêu theo từng SNS (mặc định 10.000 mỗi SNS), tỉ lệ đạt theo từng SNS; ô tổng follower kèm tổng mục tiêu của 3 SNS; một hạn chung cho cả 3 mục tiêu (No.145 02/12; SEQ 25 04/12). Chi tiết Talent có 5 tab 情報・投稿・推移・会話・設定; màn mới M-07b 「推移」 (diễn biến follower và bài theo ngày, 7/30/90 ngày, xuất CSV) — số hiệu tạm của AMCOLAB (SEQ 70). M-09 tách cột kết quả thành 表示・いいね・コメント・保存 (lượt xem, thích, bình luận, lưu) và thêm cột 「気になること」 (điểm cần chú ý) (SEQ 71). Màu nhóm tăng lên 18; thứ tự nhóm kéo thả chỉ để hiển thị (SEQ 61). Quyền Manager vẫn một loại (02/12, SEQ 26). Lịch sử thay đổi dùng một khung chung ở M-08, M-11, M-16 (SEQ 67); M-11 ghi ai, lúc nào, đổi gì, kể cả thay đổi do hệ thống; không cần màn xem lịch sử các thao tác khác (02/12, SEQ 28). Cả Manager và Talent đều dừng và huỷ được bài đăng tự động, ghi vào lịch sử M-11 (02/12, SEQ 2). Chỉ thị đã lưu dùng từ ngày hôm sau, không có nút 「適用開始」 (bắt đầu áp dụng) (02/12, SEQ 3). アデッソ bỏ yêu cầu hiện phí ChatGPT theo từng Talent; xem mức dùng qua lịch sử hội thoại (04/12, SEQ 65).

**Phần còn mở/giới hạn:** No.161 Open: tỉ lệ so với tháng trước và cột 「連続投稿」 (số ngày đăng liên tục) chưa được bàn trong họp. M-07b và các cột mới của M-09 là phần thêm so với 0.3版: FCP cần thêm vào 画面定義書 (định nghĩa màn hình), ảnh hưởng ngân sách chưa đánh giá. Bảng theo ngày (No.139, trước "trong ngân sách") nay chuyển sang M-07b. Giờ chốt số follower 6:00 hay 0:00 vẫn mở (SEQ 8). Nhóm con (サブカテゴリー) được nhắc 04/12 nhưng chưa rõ phạm vi. Ý kiến xem hội thoại theo phụ trách (SEQ 27) vẫn 「On Hold」.

Căn cứ: QA `Q&A!A145:J145 (No.145); Q&A!A161:J161 (No.161); デザインFB!A3:K3 (SEQ 2); デザインFB!A4:K4 (SEQ 3); デザインFB!A9:K9 (SEQ 8); デザインFB!A26:K26 (SEQ 25); デザインFB!A27:K27 (SEQ 26); デザインFB!A29:K29 (SEQ 28); デザインFB!A50:K50 (SEQ 55); デザインFB!A51:K51 (SEQ 56); デザインFB!A52:K52 (SEQ 57); デザインFB!A56:K56 (SEQ 61); デザインFB!A60:K60 (SEQ 65); デザインFB!A62:K62 (SEQ 67); デザインFB!A65:K65 (SEQ 70); デザインFB!A66:K66 (SEQ 71)`; `EV-1395` / `DEC-0056`.

### Nhiều 事務所アカウント: đăng qua 「AIとの会話」 thay cho chuyển tài khoản

アデッソ có khoảng 8 事務所アカウント (sau này thêm Talent là AI アバター) và muốn chuyển qua lại không phải đăng xuất. Chuyển tài khoản trên điện thoại cần sửa lớn và phải lưu thông tin tài khoản trên máy (rủi ro bảo mật). Trước mắt không làm chức năng chuyển: Manager đăng bài cho 事務所アカウント bằng cách chỉ thị trong 「AIとの会話」 ở màn quản lý, kèm ảnh, video. FCP xem xét chức năng chuyển tài khoản.

**Phần còn mở/giới hạn:** No.152 Open. 「AIとの会話」 làm được tới đâu cho 事務所アカウント (đính kèm ảnh, video, chỉ định giờ đăng) chưa chốt. M-17 đã có nút đính kèm (SEQ 47) nhưng định dạng, dung lượng, số lượng, thời hạn giữ chưa định. Theo cách này AI phía Manager cần công cụ ghi để tạo và đặt lịch bài cho 事務所アカウント; thiết kế AI Core hiện chưa có công cụ này.

Căn cứ: QA `Q&A!A152:J152 (No.152); デザインFB!A42:K42 (SEQ 47)`; `EV-1397` / `DEC-0058`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Thứ tự ưu tiên chỉ thị AI

Khi chỉ thị AI ở các tầng trùng nhau: theo Talent > theo カテゴリー (nhóm) > toàn bộ. Giữa các nhóm của cùng một Talent: theo thứ tự nhóm Manager đặt cho từng Talent (No.99, dự kiến).

**Phần còn mở/giới hạn:** No.99 vẫn Open: chưa nhận kết quả xác nhận アデッソ ngày 27/11; ngày 01/12 AMCOLAB hỏi thêm (gắn nhiều nhóm; đặt thứ tự ở M-11 theo Talent hay ở M-13 chung; thứ tự mặc định là thứ tự lúc gắn). Ghi chú thiết kế "chỉ thị đã lưu dùng từ lời nhắn và bản nháp ngày hôm sau" (デザインFB mục SEQ 3) là đội suy ra từ YK3 0.3 §2-4-14, chưa có xác nhận khách. Màn xem chỉ thị cuối cùng được áp dụng (mục SEQ 24) là đề xuất giao diện mới, chưa vào phạm vi.

Căn cứ: QA `Q&A!A107:J107 (No.107); Q&A!A99:J99 (No.99)`; `EV-1379` / `DEC-0041`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- QA26112026 -->
## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Kiểm và sửa từ cấm

Kiểm từ cấm trước khi đặt lịch; phát hiện thì AI viết lại rồi đặt lịch. Không dùng nhánh Manager sửa, không thông báo Manager vì phát hiện này và không bắt Talent xác nhận lại sau AI sửa. Danh sách từ cấm mới chỉ áp dụng từ lần kiểm tiếp theo; bài đã kiểm và đặt lịch giữ nguyên, Manager muốn dừng thì huỷ lịch. Không tự quét lại toàn bộ lịch khi sửa danh sách.

**Phần còn mở/giới hạn:** Quy tắc26/11 thay đề nghị22/11 yêu cầu xác nhận lại và nhánh Manager sửa tại QA90/GJ19 trên đúng chủ đề. Số vòng tự sửa nếu vẫn không sạch/lỗi AI là thiết kế lỗi còn cần đội xác định; không tự đặt bảo đảm AI sửa luôn thành công.

Căn cứ: QA `Q&A!A57:J57 (No.57); Q&A!A71:J71 (No.71); Q&A!A96:J96 (No.96)`; `EV-1337` / `DEC-0021`.

### Đơn giá, ghi lượt và điều chỉnh phí video

Manager đặt một đơn giá video chung tại cài đặt toàn hệ thống M-18 ❺; Adesso quyết giá cụ thể sau kiểm Kling. Lượt tính theo giá tại thời điểm 依頼, đổi giá không tính lại lượt cũ. Lỗi dịch vụ trừ lượt ngay khi báo lỗi; nếu đã tổng hợp thì trừ vào kỳ sau. Yêu cầu sau ngày chốt kỳ vào kỳ sau, theo ngày 依頼. Tổng hợp phí video tháng vào cuối hoặc đầu tháng để chuyển Square.

**Phần còn mở/giới hạn:** No.2 vẫn Open về số tiền; No.4/49 còn chờ khả năng Square và ngày chốt cụ thể. Không đồng nhất đơn giá thu Talent với chi phí provider.

Căn cứ: QA `Q&A!A3:J3 (No.2); Q&A!A62:J62 (No.62)`; `EV-1342` / `DEC-0026`.

### Khung lời nhắn hằng ngày

Giờ sáng/trưa/tối chỉnh ở M-18 ❶, mặc định 8/12/20. Sáng có kết quả hôm trước, chuỗi ngày, gợi ý chủ đề và thử thách. Trưa AI quyết nội dung theo chỉ thị 毎日の声かけ, không mặc định trưa là nhắc gửi ảnh. Tối nhắc nhiều ngày không đăng và báo đạt mục tiêu. Nhắc ảnh/video theo M-18 ❷, trước giờ đăng2giờ. Bài đăng auto không có lời nhắn theo7-7.

**Phần còn mở/giới hạn:** Không diễn giải ngoại lệ lời nhắn của bài auto thành dừng mọi hội thoại hay mọi báo cáo của Talent dùng auto.

Căn cứ: QA `Q&A!A73:J73 (No.73)`; `EV-1348` / `DEC-0032`.

### Thay danh sách từ cấm sau đặt lịch

Phương án A: danh sách sửa đổi chỉ áp dụng cho lần kiểm diễn ra sau thay đổi. Bài đã kiểm và đặt lịch không bị dừng hay tự quét lại; Manager cần dừng thì huỷ lịch.

**Phần còn mở/giới hạn:** Không khôi phục nhánh Manager sửa từ cấm của No.90; quy tắc hiện hành là No.71.

Căn cứ: QA `Q&A!A96:J96 (No.96)`; `EV-1352` / `DEC-0036`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

# C-02 Cài đặt do quản lý tự chỉnh

## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Bỏ dừng đăng toàn hệ thống:** Không có chức năng dừng tự động toàn hệ thống; vẫn dừng theo từng Talent. Khi cần dừng toàn bộ thì vận hành dừng hệ thống. **Còn mở/giới hạn:** Thay đề xuất giữ nút toàn bộ ở QA No.77/91; không suy người thao tác, cơ chế hạ tầng hay SLA dừng. Cách xử lý lịch đã gửi còn cần thiết kế/provider. Nguồn `KS 確認事項!K85;20261120!F33`; bằng chứng `EV-0981`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

M-17 cấu hình giờ chung, nhắc tư liệu 2 giờ và ngày 3/7 ban đầu, ngày tổng kết; M-18 danh sách từ cấm. Mục tiêu/quyền duyệt/dừng theoTalent tại M-10.

Đơn giá video không tự đặt vào M-17 vì bản mới không có mục giá, chờ No.62.

Căn cứ: `M19:15,22,23;BF19:18` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0600;EV-0607;EV-0608;EV-0630`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP10 – Nền tảng chung và quản trị hệ thống |
| Mã | C-02 (mã nội bộ) |
| Mục [YK2] | §5-2, §5-6; §6-6 chức năng 4-4 |
| Màn hình [AG] | M-17 (全体の設定), M-10 (cài đặt từng tài năng) |
| Mức sẵn sàng | 🟢 Xanh – giao agent được |

## Mục đích

Những giá trị quản lý tự đổi trên màn hình quản trị mà không cần sửa mã (§5-6), cùng các tham số kỹ thuật chỉ đội vận hành đổi.

## 1. Quản lý đổi trên màn hình [Chốt, §5-6]

| Cài đặt | Mặc định | Màn | Dùng ở |
|---|---|---|---|
| Giờ AIコーチ nhắn theo khung | Sáng 8:00; trưa, tối chưa có giờ ([KS] 確認18; Q&A No.73 đề xuất 12 giờ và 20 giờ) | M-17 | 3-4 |
| Nhắc gửi tư liệu, trước giờ đăng | 2 giờ | M-17 | 6-5 |
| Số ngày không đăng thì AIコーチ hỏi han | 3 | M-17 | 3-9 |
| Số ngày không đăng thì báo quản lý | 7 | M-17 | 3-9 |
| Ngày gửi tổng kết tuần | Thứ Hai | M-17 | 3-8 |
| Danh sách từ cấm | Mẫu của đội | M-17 | 4-4 |
| Dừng toàn bộ đăng tự động | Đang chạy | M-16 | 7-5 |
| Có duyệt bài (từng tài năng) | Tắt | M-10 | 7-7 |
| Dừng đăng tự động (từng tài năng) | Đang chạy | M-10 | 7-5 |
| Mục tiêu người theo dõi (từng tài năng) | 10.000 mỗi mạng | M-10 | 2-4 |
| Đơn giá tạo video | Chưa có | M-17 (đề xuất S08-06) | 5-4 |
| Phí tháng (nếu mỗi tài năng một mức) | Chưa có | M-10 (đề xuất S08-01) | 1-1 |

## 2. Tham số kỹ thuật (không có trên màn hình) [Đề xuất nội bộ]

Ví dụ: giờ bắt đầu lô buổi sáng (5:00), giờ lấy số liệu (4:00), các giới hạn chống khóa tài khoản (8-4), giới hạn tệp (6-3), thời gian giữ thông báo và bản tạm, mô hình OpenAI. Lưu trong bảng cấu hình, đổi bởi đội vận hành, có nhật ký.

## Luồng chính

1. Quản lý sửa ở M-17 hoặc M-10, bấm 保存する (lưu).
2. Kiểm tra giá trị (giờ hợp lệ, số nguyên dương, mốc 2 lớn hơn mốc 1).
3. Lưu, ghi nhật ký thao tác (C-03): ai, giá trị cũ, giá trị mới.
4. Áp dụng từ lần chạy tiếp theo của việc liên quan; không gửi bù trong ngày (3-9, 6-5).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho đổi giờ nhắn buổi sáng thành 9:00, thì hôm sau tin buổi sáng đến lúc 9:00.
2. Cho nhập mốc báo quản lý nhỏ hơn mốc hỏi han, thì không lưu được.
3. Mỗi lần lưu có một dòng nhật ký với giá trị cũ và mới.

## Dữ liệu [Đề xuất nội bộ]

`settings`: `key`, `value`, `scope` (`ui`, `ops`), `updated_by`, `updated_at`. Cài đặt từng tài năng nằm ở `talents` và `talent_goals`.

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP10: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §5-2, §5-6, §6-6 (4-4), §6-10 (7-5). [AG] trang 8 (M-10), trang 9 (M-16), trang 10 (M-17).

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.41, CR-07 (đã chốt): màn cài đặt chung có giờ nhắn, giờ nhắc, số ngày không đăng, danh sách từ cấm. Q&A No.2, No.62: thêm **đơn giá video**. Q&A No.25: giờ nhắn chung theo khung sáng, trưa, tối; đổi theo từng tài năng xem xét sau khi vận hành ([KS] 確認18).


</details>

</details>
