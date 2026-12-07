<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Chỉ thị AI: một bản cho mỗi Talent, không chia 「場面」; category

Bỏ cách chọn 「場面」 (tình huống: lời nhắn hằng ngày, viết bài…) ở M-16 rồi viết chỉ thị riêng cho từng tình huống. Mỗi Talent có một bản chỉ thị gộp (tính cách, định hướng, khung giờ đăng…), AIコーチ làm theo bản đó; vẫn giữ chỉ thị toàn bộ (No.149). Figma 12/03 đã bỏ 「場面」 ở M-15, M-16, M-17 (chỉ bản máy tính; SEQ 31, 50). Category (nhóm): giữ đăng ký nhóm và ô chỉ thị theo nhóm, nhưng chỉ thị toàn bộ và chỉ thị theo Talent là chính. Talent thuộc nhiều nhóm mà chỉ thị mâu thuẫn thì AI tự chọn; không có mục đặt thứ tự nhóm, không có màn xem chỉ thị cuối cùng (No.99 bổ sung 02/12, SEQ 24). Câu này thay câu trả lời 26/11 "theo thứ tự Manager đặt". Muốn nhắn chung cho mọi người trong một nhóm thì chỉ thị qua 「AIとの会話」 (M-17). FCP giải thích 04/12 (No.155): chỉ thị cho từng Talent được soạn bằng ChatGPT (gói cố định) ở phía màn quản lý, từ đó tạo file và chỉ thị đưa cho AIコーチ, nên bản dài khoảng 3 trang không phải lần nào cũng gửi nguyên sang AIコーチ; FCP ghi giải thích này vào 要件定義書.

**Phần còn mở/giới hạn:** No.99, 149, 155 vẫn Open; No.99 đang chờ アデッソ xác nhận cách mới. Giới hạn số ký tự chưa chốt (0.6版 ghi 1.000; AMCOLAB đề xuất 5.000 ở No.149 và khoảng 10.000 ở No.155). Có giữ chức năng thử, lịch sử lưu, quay về bản cũ không chưa chốt (Figma vẫn có 「前の版に戻す」 ở M-16, SEQ 67). DEC-0041 (Talent > nhóm > toàn bộ) vẫn đúng cho Talent và toàn bộ; riêng phần "giữa các nhóm" nay giao cho AI. No.155 mô tả AIコーチ chạy bằng OpenAI API, khác giả định của AI Core v2 (xem báo cáo tiếp nhận 08/12).

Căn cứ: QA `Q&A!A149:J149 (No.149); Q&A!A99:J99 (No.99); Q&A!A155:J155 (No.155); デザインFB!A25:K25 (SEQ 24); デザインFB!A31:K31 (SEQ 31); デザインFB!A45:K45 (SEQ 50)`; `EV-1388` / `DEC-0049`.

### Thời hạn giữ ảnh, video và hội thoại

Ảnh và video dùng để đăng được giữ 3 tháng rồi tự xoá. App của Talent và màn quản lý phải báo cho người dùng biết dữ liệu sẽ bị xoá. Quy tắc này tách khỏi quy tắc xoá dữ liệu 6 tháng sau 退会 (rút lui) (No.29).

**Phần còn mở/giới hạn:** No.150 Open. Thời hạn giữ chữ (lịch sử hội thoại, nội dung bài) chưa chốt: trong họp nói cả 6 tháng và 1 năm (lời アデッソ bị cắt giữa chừng). Câu thông báo và nơi hiển thị chưa chốt (AMCOLAB đề xuất ở T-11 và M-17). Chưa rõ 3 tháng tính từ lúc tải lên hay lúc đăng, có áp cho video AI tạo và tư liệu còn chưa dùng của kỳ đăng tự động không: cần hỏi thêm. Cần thêm việc xoá định kỳ trong Supabase Storage.

Căn cứ: QA `Q&A!A150:J150 (No.150); デザインFB!A32:K32 (SEQ 34)`; `EV-1389` / `DEC-0050`.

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
> **30/11/2026: OneDrive đã bỏ hẳn** (quyết định người dùng, căn cứ QA No.101; khách chốt 02/12/2026). Mọi chỗ nhắc OneDrive trong file này hết hiệu lực: hồ sơ, chỉ thị, kiến thức, mục tiêu, số liệu chỉ ở Postgres; ảnh, video ở Supabase Storage. [YK2] còn ghi OneDrive, cần báo khách.

## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Thử thách và chuỗi ngày

Chấp thuận cả ba điểm: chỉ tự xác định đạt cho thử thách đếm được bằng số (ngày liên tục, số bài, follower tăng); loại khác là lời nhắn, không tự chúc mừng đạt. Trạng thái: đề xuất/đã nhận/từ chối/đang thực hiện/đạt/hết hạn; AI đặt hạn khi đề xuất, chỉ một thử thách đang thực hiện. Chuỗi ngày đếm ngày có ít nhất một bài thành công trên một SNS đã nối; ngắt ngày thì lần tiếp theo về ngày1. FCP cho tiếp tục mà không chờ văn bản của Nonaka.

**Phần còn mở/giới hạn:** FCP vẫn xác nhận với Adesso ngày27/11 việc prompt đã nhận có đúng quan điểm thử thách của Nonaka. Không coi câu đó chặn ba quy tắc đã được chấp thuận; không tuyên bố prompt đã được Adesso xác nhận. QA101 về agent ghi tiến độ vẫn giữ.

Căn cứ: QA `Q&A!A72:J72 (No.72)`; `EV-1347` / `DEC-0031`.

### Khung lời nhắn hằng ngày

Giờ sáng/trưa/tối chỉnh ở M-18 ❶, mặc định 8/12/20. Sáng có kết quả hôm trước, chuỗi ngày, gợi ý chủ đề và thử thách. Trưa AI quyết nội dung theo chỉ thị 毎日の声かけ, không mặc định trưa là nhắc gửi ảnh. Tối nhắc nhiều ngày không đăng và báo đạt mục tiêu. Nhắc ảnh/video theo M-18 ❷, trước giờ đăng2giờ. Bài đăng auto không có lời nhắn theo7-7.

**Phần còn mở/giới hạn:** Không diễn giải ngoại lệ lời nhắn của bài auto thành dừng mọi hội thoại hay mọi báo cáo của Talent dùng auto.

Căn cứ: QA `Q&A!A73:J73 (No.73)`; `EV-1348` / `DEC-0032`.

### Giới hạn hội thoại và tâm sự nghiêm trọng

Không giới hạn số lượt hội thoại; yêu cầu ngoài bài đăng được chuyển về chủ đề bài đăng theo chỉ thị AI. Không có chức năng báo Manager khi Talent tâm sự nghiêm trọng; phạm vi ứng xử nằm trong phần giới hạn hội thoại của chỉ thị. Không khôi phục nhãn/cảnh báo cũ chỉ vì còn trong màn18/11.

**Phần còn mở/giới hạn:** Không suy thông báo đã có phê duyệt thương mại hoặc AI luôn phát hiện/ứng xử đúng. No.93 là đối chiếu0.3 ngày25/11, không tự gán là khách chọn toàn bộ câu chữ phương án B.

Căn cứ: QA `Q&A!A76:J76 (No.76); Q&A!A93:J93 (No.93)`; `EV-1350` / `DEC-0034`.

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

### Ảnh AI và gửi trong chat

Không làm chức năng AI tạo ảnh; đặt nút ảnh/camera trong chat để đưa ảnh chụp vào hội thoại.

**Còn mở/giới hạn:** Không đồng nhất chức năng tạo video theo yêu cầu với tự sinh media trong autopost. CR-11 ghi làm trong giá hợp đồng hiện tại, không thêm phí. Căn cứ: `KS 20261122!G10:I10 (No.9)`; `EV-1314`; QA No.56;QA No.83;CR-11;TR-6-3;TR-3-4.

### Nhân vật và mobile Manager

CR-13 ghi làm mobile cho hai nhóm màn: M-04/M-05 duyệt và M-15/M-16 chỉ thị; màn khác dùng hiển thị PC có cuộn ngang. CR-14 ghi chọn từ nhân vật do Adesso chuẩn bị, gồm hình/cách nói; không thêm phí.

**Còn mở/giới hạn:** Không hiểu “2 màn” thành chỉ hai mã màn. Đổi tên nhân vật còn mở; YK3 §2-3 ghi cố định Momo phải sửa phần bị thay. Căn cứ: `QA 追加要件!D14:N15 (CR-13/14)`; `EV-1325`; CR-13;CR-14.

<!-- /DELIVERY24112026 -->

# 3-4 Trò chuyện với huấn luyện viên AI

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**PWA: kiểm tra thông báo và phương án thay thế — PROPOSAL của nguồn:** Đề nghị hướng dẫn mở Safari, thêm màn hình chính, mở từ icon, cho phép và nhận thông báo thử; không cho phép thì báo trong app hoặc email; mở lại vẫn thấy lời nhắn. **Giới hạn:** PWA cơ bản đã có trong phạm vi; email dự phòng cho Talent và bước thử cần đối chiếu. 7:30 là ví dụ, không thay lịch cấu hình sáng/trưa/tối; tài liệu hỗ trợ WebPush không chứng minh thiết bị đã được kiểm thử. Nguồn `ISS22-P PDFtrang4; ADV22 PDFtrang3`; EV `EV-1244;EV-1254`.

**Rải giờ và tối ưu theo chu kỳ 30 ngày — PROPOSAL của nguồn:** Đề nghị rải phút theo Talent/SNS, tránh giờ tròn, thử các khung trong 30 ngày rồi dùng kết quả cho 30 ngày tiếp; mục tiêu hiệu quả, phân tải và có thời gian giao lưu. **Giới hạn:** Không coi ví dụ 19:07/20:23 hoặc chu kỳ 30 ngày là mốc đã chốt. Dữ liệu watch time chưa được kiểm; chỉ thị AI không tự bảo đảm scheduler phân tải hoặc tuân thủ cap. Nguồn `ISS22-P PDFtrang5; ADV22 PDFtrang8; ADV22 PDFtrang11`; EV `EV-1245;EV-1259;EV-1262`.

**Nhắc tương tác sau đăng — PROPOSAL của nguồn:** Đề nghị nhắc xem phản hồi sau 30 phút, trả lời/giao lưu vài giờ sau, phân tích hôm sau và báo cáo/thử thách hằng tuần; nhắc bình luận chưa trả lời. **Giới hạn:** Nhắc chung qua chỉ thị khác chức năng phát hiện từng bình luận chưa trả lời. Không tự mở API comment/auto-like/auto-follow; các mốc nhắc chưa được duyệt. Nguồn `ISS22-P PDFtrang6; ISS22-P PDFtrang8; ADV22 PDFtrang11`; EV `EV-1246;EV-1248;EV-1262`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Đối chiếu nguồn hiện hành — 20/11/2026

Mỗi sáng báo kết quả hôm trước, follower tăng,3 chủ đề và thử thách; nhắc tư liệu trong ngày; kết quả sau đăng; tổng kết tuần. Giờ chung chỉnh tại M-17.

Không chốt giờ 8/12/19 từ hình minh họa; giờ vận hành là cấu hình, số liệu SNS có thể chậm.

Căn cứ: `T19:12,13,16,27;M19:22` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0564;EV-0565;EV-0568;EV-0579;EV-0607`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP03 – Huấn luyện viên AI |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-5, chức năng 3-4; §5-2; §5-5; UC-04, UC-04 前提; 別紙A (phụ lục A) |
| Màn hình [AG] | T-08 (trò chuyện), T-07 (trang chủ), M-09 (quản lý đọc) |
| Tên trong mã nguồn | AI Coach Chat |
| Mức sẵn sàng | 🟡 Vàng – giao agent được. Nội dung tin nhắn buổi sáng còn chờ 確認14, 15, 20, 21 nhưng đều là nội dung lời nhắc, không đổi cấu trúc |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ⚠ đội đề xuất | ⚠ tham số | ⚠ đội đề xuất | ✅ | ✅ OpenAI | ⚠ đội đề xuất | ⚠ 3-1, 4-1, 8-3 |

## Mục đích

Tài năng nhắn tin với AIコーチ trong ứng dụng. Mỗi sáng AIコーチ chủ động gửi kết quả hôm qua và chủ đề hôm nay. Khi đăng bài thành công thì báo đã đăng và số ngày đăng liên tục (§6-5 chức năng 3-4).

## Tác nhân và quyền

- Tài năng: nhắn tin, xem lại hội thoại cũ.
- Quản lý: chỉ đọc hội thoại ở M-09 (7-1).
- Điều kiện dùng: trạng thái 利用中 (đang dùng) và đã đăng ký thanh toán (6-2), trừ tài khoản công ty.

## Luồng chính

**A. Tài năng nhắn tin (T-08)**
1. Tài năng nhập tối đa 1.000 ký tự, bấm 送信 (gửi).
2. Hệ thống lưu tin nhắn, kiểm tra chủ đề và chuyện nghiêm trọng (3-3).
3. Ghép ngữ cảnh (3-1), gọi OpenAI, trả lời theo kiểu chữ chạy dần (stream). Lưu câu trả lời.
4. Nếu tài năng chọn chủ đề (bấm "選ぶ" ở T-07 hoặc trả lời "1にします"), chuyển sang tạo bản nháp (4-1, EP04).

**B. Tin nhắn buổi sáng**
5. Lô trước giờ nhắn (2-1) chuẩn bị nội dung. Tin gửi theo khung sáng (mặc định 8:00, §5-2), trưa, tối ([KS] 確認18; giờ và nội dung từng khung chờ Q&A No.73, AMCOLAB đề xuất sáng 8 giờ: kết quả hôm qua, chủ đề, nhiệm vụ; trưa 12 giờ: nhắc gửi ảnh; tối 20 giờ: hỏi han khi 3 ngày không đăng, báo đạt mục tiêu). Tin của khung sáng gồm:
   - kết quả hôm qua và điểm cải thiện (3-6);
   - 3 chủ đề gợi ý (4-1), khi tài năng dùng cách đăng 要確認 và tới lượt đề xuất theo nhịp ở chỉ thị cho AI ([KS] 確認14, 19);
   - nhiệm vụ hôm nay và tiến độ thử thách (UC-04, T-07 "今日のミッション");
   - thứ Hai thêm tổng kết tuần (3-8, S03-06);
   - ngày thứ 3 không đăng thì thêm lời hỏi han (3-9).
6. Gửi thông báo đẩy loại 毎朝の声かけ (lời chào buổi sáng, 別紙A).

**C. Sau khi đăng bài**
7. Khi 8-3 báo đăng thành công trên ít nhất một mạng, gửi tin "đã đăng" kèm số ngày đăng liên tục, và thông báo 達成のお祝い (chúc mừng, 別紙A).

**D. Xem lại**
8. Cuộn lên để xem hội thoại cũ, tải dần từng trang.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| OpenAI lỗi khi trả lời | Hiện "AIコーチ đang bận, thử lại sau", giữ tin nhắn của tài năng, có nút gửi lại | §6-5 |
| Tin nhắn buổi sáng tạo lỗi | Thử lại trong lô. Đến giờ nhắn mà vẫn lỗi thì gửi muộn khi tạo được, ghi nhật ký xử lý | §9-3; [Đề xuất nội bộ] |
| Quá 1.000 ký tự | Không cho gửi, hiện số ký tự | §6-5 |
| Gửi tin nhắn mới khi câu trả lời trước chưa xong | Khóa nút gửi tới khi xong | [Đề xuất nội bộ] |
| Tài năng gửi ảnh vào hội thoại | Không hỗ trợ; chỉ có chữ (UC-04 前提). Ảnh, video gửi qua T-10 (6-3) | UC-04 前提 |
| Tài năng chưa đăng ký thanh toán, hoặc không ở 利用中 | Chặn, nhắc quay lại T-04 (6-2) | 6-2 |
| Đăng thành công nhiều bài trong ngày | Chỉ tăng số ngày liên tục một lần mỗi ngày; mỗi bài vẫn có tin "đã đăng" | 確認22 (giả định) |
| Tài khoản công ty | Vẫn có tin nhắn buổi sáng | B10 |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Độ dài tối đa mỗi tin | 1.000 ký tự | Tham số | §6-5 |
| Giờ tin nhắn | Khung sáng 8:00; trưa, tối chưa có giờ | Tham số (M-17) | §5-2, [KS] 確認18 |
| Số lần nhắn mỗi ngày | Không giới hạn | Giả định (確認23); khách ghi muốn đặt giới hạn, chưa chốt | — |
| Ngày đăng liên tục | Ngày có ít nhất 1 bài đăng thành công; một ngày không đăng thì tính lại từ 1 | Giả định; quyết khi vận hành ([KS] 確認22) | — |
| Ngày tính theo | Giờ Nhật (JST), từ 0:00 đến 24:00 | [Đề xuất nội bộ] | — |

## Dữ liệu [Đề xuất nội bộ]

- `coach_messages`: `id`, `talent_id`, `role` (`talent`, `coach`), `kind` (`chat`, `morning`, `posted`, `nudge`, `refusal`), `content`, `flags` (kết quả 3-3), `created_at`. RLS theo `talent_id` (1-5). Hội thoại lưu trong hệ thống (§7-2).
- `morning_briefs`: `talent_id`, `date`, `content`, `status` (`prepared`, `sent`, `failed`).

## Màn hình

- T-08: lịch sử hội thoại, ô nhập "メッセージ（1,000文字まで）", nút 送信, các nút trong tin của AI ("投稿案を見る", "写真・動画を送る").
- T-07: nhiệm vụ hôm nay, 3 chủ đề gợi ý, "自分で投稿したいテーマを伝える".
- M-09: hội thoại chỉ đọc (7-1).

## Tích hợp

- OpenAI: trả lời dạng chữ chạy dần.
- Web Push (6-1): 毎朝の声かけ, 達成のお祝い.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho tài năng gửi tin 1.001 ký tự, thì không gửi được.
2. Cho tài năng hỏi về cách chụp ảnh, thì nhận câu trả lời và cả hai tin được lưu.
3. Cho OpenAI lỗi, thì hiện thông báo lỗi, tin của tài năng còn nguyên, bấm gửi lại thì nhận được trả lời khi dịch vụ chạy lại.
4. Cho giờ nhắn là 8:00, thì tài năng ở 利用中 nhận tin buổi sáng trong khoảng 8:00 đến 8:10, kèm thông báo đẩy.
5. Cho thứ Hai, thì tin buổi sáng có phần tổng kết tuần.
6. Cho bài đăng thành công, thì tài năng nhận tin "đã đăng" và số ngày liên tục tăng 1 (chỉ một lần mỗi ngày).
7. Cho tài năng chưa đăng ký thanh toán, thì không mở được T-08 để nhắn.

## Ngoài phạm vi của chức năng này

- Gửi ảnh trong hội thoại. Hội thoại bằng giọng nói (§13, xem xét sau).
- Tạo bản nháp (4-1), gửi tư liệu (6-3).

## Phụ thuộc

3-1 (ngữ cảnh), 3-3 (kiểm tra chủ đề), 4-1 (chủ đề gợi ý), 8-3 (sự kiện đăng thành công), 6-1 (thông báo đẩy), 2-1 (lô buổi sáng).

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認14, 15, 18, 20, 21, 22, 23.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S03-06 | Thứ Hai gộp tổng kết tuần vào tin buổi sáng | Không | Gộp |
| S03-09 | Chỉ nhắn bằng chữ, không gửi ảnh trong hội thoại | Không | Chỉ chữ |
| A8 | Lô buổi sáng chỉ chuẩn bị chủ đề gợi ý, chưa tạo bản nháp | Không | Như A8 |
| B10 | Tài khoản công ty có tin buổi sáng không | Không | Có |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP03: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §5-2, §5-5, §6-5 (3-4), §7-2, §13, UC-04, UC-04 前提, 別紙A, 確認14, 15, 18, 20–23.
- [AG] trang 3 (T-07, T-08), trang 8 (M-09).

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.7 (đóng 17/11): quản lý xem toàn bộ hội thoại, tài năng được báo lần đầu mở ứng dụng (確認13, 42). Không làm hội thoại riêng tư (CR-24).

</details>
