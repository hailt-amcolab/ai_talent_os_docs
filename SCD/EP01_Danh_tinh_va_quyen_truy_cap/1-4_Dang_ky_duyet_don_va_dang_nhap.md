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

### Thông báo: màn đích và câu chữ email

Họp 02/12: bấm thông báo thì đi tới màn liên quan (SEQ 7). No.153 (đề xuất của AMCOLAB, chưa trả lời) liệt kê màn mở khi bấm từng loại thông báo của Talent (T-18 và thông báo đẩy) và của Manager (M-02). Sheet お知らせ・メール文章 (câu chữ thông báo và email) ngày 07/12 có 6 bản email nháp do AMCOLAB soạn, chờ アデッソ duyệt: (1) báo Manager có đơn đăng ký mới; (2) duyệt đơn, gửi mật khẩu tạm không hạn; (3) từ chối, câu cố định, không ghi lý do; (4) tạo Manager mới, gửi mật khẩu tạm, lần đầu đăng ký 2FA (xác thực hai bước), không gửi lại; (5) đặt lại mật khẩu, link 60 phút, dùng một lần, chung cho Talent, 事務所アカウント và Manager; (6) tạo 事務所アカウント, gửi mật khẩu tạm.

**Phần còn mở/giới hạn:** Tất cả còn Open. Bản số (6) trái với nhận xét FCP ở SP1_Scope AC-1-4-17, AC-9-1-01, AC-9-1-03: khi tạo 事務所アカウント không gửi mail, mật khẩu đầu đặt qua 「パスワードを忘れたとき」. Cần chốt một cách. Câu chính thức là mốc 16 của lịch trình, chưa có hạn.

Căn cứ: QA `Q&A!A153:J153 (No.153); デザインFB!A8:K8 (SEQ 7); お知らせ・メール文章!A2:K7 (No.1–6)`; `EV-1396` / `DEC-0057`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Phân công Manager phụ trách và chuyển giao khi vô hiệu hoá

Có đơn đăng ký sử dụng mới thì báo cho mọi Manager. Manager bấm 「承認する」 (duyệt) đơn tại M-03 tự trở thành Manager phụ trách của Talent đó; đổi lại được tại M-11 タレントの詳細（設定） (chi tiết Talent, phần cài đặt). Yêu cầu duyệt bài gửi Manager phụ trách (FCP 26/11). Không có thông báo bổ sung cho Manager không phụ trách. Vô hiệu hoá một Manager đang phụ trách Talent: hộp xác nhận 「使えなくする」 bắt chọn 「新しい担当のマネージャー」 (Manager phụ trách mới); toàn bộ Talent của người đó chuyển sang người được chọn.

**Phần còn mở/giới hạn:** No.87/88 đóng ngày 01/12 bằng quyết định nội bộ AMCOLAB, không phải câu trả lời của FCP hay アデッソ. Câu FCP định hỏi アデッソ (dự phòng khi Manager phụ trách nghỉ hoặc bỏ sót: hiện 「承認待ち」 cho mọi người hay gửi yêu cầu cho mọi Manager) không còn được hỏi; nguy cơ bài quá giờ vì Manager phụ trách vắng mặt cần báo khách. Ý kiến thiết kế muốn chia hai cấp quyền Manager và giới hạn xem hội thoại theo phụ trách (sheet デザインFB mục SEQ 26–27) đang 「On Hold」, không đổi quy tắc một loại quyền.

Căn cứ: QA `Q&A!A87:J87 (No.87); Q&A!A88:J88 (No.88); Q&A!A138:J138 (No.138)`; `EV-1375` / `DEC-0037`.

### Tài khoản, màn 設定 và khung chung của app Talent

Talent không tự sửa tên, ngày sinh, ảnh đại diện; chỉ Manager đăng ký và sửa (前提 UC-02-4 (tiền đề của UC-02)). Đổi mật khẩu khi đang đăng nhập (nhập mật khẩu hiện tại và mới, quy tắc như T-04): làm nếu nằm trong ngân sách, nếu không phải báo khách trước khi làm. Có đăng xuất trong menu, có hộp xác nhận, sau đó về T-03. Nút ☰ ở T-08 mở màn 「設定」 (cài đặt) gom: đổi mật khẩu, đổi email (theo kết quả No.112), SNS の接続 (T-07), ご利用とお支払い (T-19), モモのアイコン (icon モモ), ログアウト; không có đổi hồ sơ. Bỏ nút 「SNS の接続」「ご利用とお支払い」 khỏi T-08 và bỏ nút 「SNS の接続」 khỏi T-19; mở các việc này từ 設定. Mọi màn có menu dưới (T-08, T-09, T-11, T-13, T-16, T-17) dùng header chung: tên màn bên trái, chuông (mở T-18) và ☰ (mở 設定) bên phải; header T-08 ghi 「ENTAMA」 (tên app chốt họp 27/11, chữ đặt cạnh logo). Nút của SNS đã nối ở T-07 ghi 「接続を解除」. Icon モモ chọn ở hai chỗ (nút ở T-11 và mục ở 設定); đổi thì áp dụng cho mọi chỗ hiện モモ.

**Phần còn mở/giới hạn:** No.112 (Talent đổi email đăng nhập) chưa có trả lời: FCP còn hỏi アデッソ có cần đổi không và ai đổi; hiện chỉ Manager đổi email của 事務所アカウント (tài khoản văn phòng) (No.66). No.113 phụ thuộc ngân sách. Số mẫu icon モモ (đề xuất 3) và quy cách file (đề xuất PNG nền trong, vuông từ 512×512) còn chờ アデッソ.

Căn cứ: QA `Q&A!A108:J108 (No.108); Q&A!A111:J111 (No.111); Q&A!A112:J112 (No.112); Q&A!A113:J113 (No.113); Q&A!A114:J114 (No.114); Q&A!A118:J118 (No.118); Q&A!A127:J127 (No.127); Q&A!A128:J128 (No.128); Q&A!A129:J129 (No.129); Q&A!A131:J131 (No.131); Q&A!A135:J135 (No.135)`; `EV-1381` / `DEC-0043`.

### Đăng ký của người dưới 18 tuổi và mật khẩu tạm

T-01 không có ô 「保護者の同意を得ています」 (đã có đồng ý của phụ huynh). Đồng ý của phụ huynh do アデッソ lấy khi ký hợp đồng với Talent; AI育成OS không lưu bản ghi đồng ý (họp 24/11; 前提 UC-03-8; YK 3-6). M-03 chỉ hiện tham khảo "dưới 18 tuổi" tính từ ngày sinh. Mật khẩu tạm gửi sau khi duyệt không có hạn dùng và không có nút gửi lại; mất email thì Talent dùng 「パスワードを忘れたとき」 ở màn đăng nhập.

**Phần còn mở/giới hạn:** No.137 là quyết định nội bộ AMCOLAB, chưa báo khách; mật khẩu tạm không hết hạn là rủi ro bảo mật đội cần đánh giá. Thiết kế đã vẽ ô đồng ý ở T-01 và dòng đồng ý ở M-03 phải bỏ.

Căn cứ: QA `Q&A!A136:J136 (No.136); Q&A!A137:J137 (No.137)`; `EV-1383` / `DEC-0045`.

### Màn quản lý: số hiệu màn, danh sách, số liệu và mục tiêu

Số hiệu màn quản lý theo 要件定義書; 全画面案1 (bản vẽ màn quản lý 20/11) chỉ dùng làm giao diện; số hiệu và cấu trúc màn theo 要件定義書 và 画面定義書, là chuẩn cho thiết kế, phát triển, kiểm thử, nghiệm thu. Không làm M-11 「使ってはいけない言葉が入っていた投稿の確認」 của 全画面案1 (業務要件13-2). M-14 (thêm, đổi nhóm) và M-17 (nhập chỉ thị qua hội thoại AI) của 要件定義書 làm đúng mục màn. Giá ước tính mỗi lần tạo video: ô nhập số ở màn 全体の設定 (cài đặt chung), hiển thị ở T-14, không hiện số giây. M-06 hiện người đang chờ duyệt với trạng thái 「申し込み中」 (cột trạng thái và bộ lọc); bấm mở M-03; thẻ đơn ở M-02 mở M-06 đã lọc; duyệt thì thành 利用前, từ chối thì không hiện. M-11 đổi 「今月のご利用」 thành 「月ごとのご利用」 có chọn tháng, mặc định tháng hiện tại. M-07 「SNS の接続」 hiện tên tài khoản lấy lúc nối; 接続切れ (mất kết nối) vẫn hiện tên của lần nối cuối. Mục tiêu follower giữ theo từng SNS (mặc định 1 vạn mỗi SNS, Manager đổi theo Talent); thanh tiến độ ở M-07/T-08 so với mục tiêu từng SNS; không làm mục tiêu chung. Làm nếu trong ngân sách (vượt thì báo công việc và chi phí trước khi làm): bảng số liệu theo ngày và theo SNS ở M-07 (7/30/90 ngày, phân trang, xuất CSV); thẻ chỉ xem 「タレントのアプリの設定」 ở M-11.

**Phần còn mở/giới hạn:** Thiết kế Figma hiện vẽ mục tiêu chung (デザインFB mục SEQ 25) — phải sửa lại theo từng SNS. Giờ chốt số follower trong thiết kế ghi 6:00, khác ghi chú "0:00 mỗi ngày" (mục SEQ 8) — chưa quyết. Bảng theo ngày (No.139) cần job lấy số liệu mỗi ngày theo SNS, đã thuộc 業務要件6-5 nhưng phần màn có điều kiện ngân sách.

Căn cứ: QA `Q&A!A110:J110 (No.110); Q&A!A139:J139 (No.139); Q&A!A140:J140 (No.140); Q&A!A142:J142 (No.142); Q&A!A143:J143 (No.143); Q&A!A144:J144 (No.144); Q&A!A145:J145 (No.145)`; `EV-1384` / `DEC-0046`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- DELIVERY24112026 -->
> **30/11/2026: OneDrive đã bỏ hẳn** (quyết định người dùng, căn cứ QA No.101; khách chốt 02/12/2026). Mọi chỗ nhắc OneDrive trong file này hết hiệu lực: hồ sơ, chỉ thị, kiến thức, mục tiêu, số liệu chỉ ở Postgres; ảnh, video ở Supabase Storage. [YK2] còn ghi OneDrive, cần báo khách.

## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. [Báo cáo và hash](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). Chưa là baseline/AC đã duyệt.

### Đồng ý phụ huynh

Adesso lấy đồng ý khi ký với Talent; H18 ghi đã lấy đầy đủ; ứng dụng không giữ hồ sơ đồng ý.

**Còn mở/giới hạn:** Thay đề nghị lưu hồ sơ phụ huynh tại ISS22/ADV22 đúng chủ đề này; không tự kết luận đủ điều kiện pháp lý. Căn cứ: `KS 20261122!G18:H18 (No.17)`; `EV-1317`; QA No.69;TR-1-4.

<!-- /DELIVERY24112026 -->

# 1-4 Đăng ký, duyệt đơn và đăng nhập

## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Email duyệt đơn và từ chối:** Manager duyệt/từ chối thì tự gửi email; email duyệt có mật khẩu tạm. Adesso cung cấp câu chữ, đội chuẩn bị bảng điền. Từ chối dùng cho người ngoài nhận được link; nguồn nói không trao đổi với người bị từ chối. **Còn mở/giới hạn:** Không suy từ đây quy tắc nộp lại hoặc quyền đảo quyết định; No.65/78 còn phải đối chiếu. Nguồn `KS 20261120!F3:F4`; bằng chứng `EV-0963`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

Đơn chờ không có hạn; nộp lại lúc chờ thì báo đã nộp và báo Manager lần nữa. Email đã đăng ký (kể cả đang ngừng) chuyển đăng nhập, không gửi thông báo đơn mới. Đơn sau từ chối được tiếp nhận như đơn mới; trao đổi trước xét qua email ngoài app. Sau đặt mật khẩu phải quay về đăng nhập.

Chưa chốt đổi quyết định trên chính đơn từ chối; chưa chốt toàn bộ vòng đời đăng ký lại sau nghỉ/xóa 6 tháng. Điều khoản dùng trang ngoài còn KS 20261120 No.33.

Căn cứ: `T19:3,5,6,7;M19:7;BF19:3` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0555;EV-0557;EV-0558;EV-0559;EV-0592;EV-0615`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP01 – Danh tính và quyền truy cập |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-1, chức năng 1-4; UC-01, UC-01 前提 (tiền đề), UC-03, UC-13 前提 |
| Màn hình [AG] | T-01, T-02, T-03, M-02, M-03. Thiếu màn đặt lại mật khẩu |
| Tên trong mã nguồn | Talent Sign-up & Login |
| Mức sẵn sàng | 🟡 Vàng – giao agent được. Dịch vụ gửi thư (C1) chưa chọn nên viết qua một lớp gửi thư dùng chung, chạy thử bằng hộp thư giả |

## Đánh giá

| R1 Mục đích | R2 Luồng chính | R3 Luồng lỗi | R4 Giá trị | R5 Dữ liệu | R6 Màn hình | R7 Tích hợp | R8 Tiêu chí | R9 Phụ thuộc |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ⚠ đội đề xuất | ⚠ giả định, làm tham số | ⚠ đội đề xuất | ⚠ thiếu màn đặt lại mật khẩu | ❌ C1 | ⚠ đội đề xuất | ⚠ 7-4, C-01 dùng tạm |

## Mục đích

Người muốn dùng gửi đơn ngay trong ứng dụng. Chỉ người được quản lý duyệt mới đăng nhập được. Tài năng đăng nhập bằng email và mật khẩu, tự đặt và tự đặt lại mật khẩu.

## Tác nhân và quyền

| Tác nhân | Được làm | Không được làm |
|---|---|---|
| Người đăng ký (chưa có tài khoản) | Gửi đơn ở T-01 | Mọi thao tác khác |
| Quản lý (mọi quản lý, §3-3) | Duyệt hoặc từ chối đơn ở M-03. Khi duyệt thì chọn có dùng duyệt bài không | — |
| Tài năng | Đăng nhập, đặt mật khẩu lần đầu, tự đặt lại mật khẩu | Vào màn hình quản trị (§3-2) |

Tài khoản công ty không đi qua luồng này. Quản lý tạo trực tiếp ở M-12 (chức năng 1-2).

## Điều kiện trước, kết quả sau

- **Trước:** người đăng ký có email nhận được thư.
- **Sau khi duyệt:** có tài khoản đăng nhập dùng mật khẩu tạm, có bản ghi tài năng ở trạng thái 利用前 (chưa dùng), tài năng hiện ở M-06 ([AG] M-03).
- **Sau khi từ chối:** người đăng ký nhận thư báo không được duyệt và không đăng nhập được.

## Luồng chính

**A. Gửi đơn (T-01)**
1. Người đăng ký nhập tên (nghệ danh hoặc tên thật), email, ngày sinh; đọc điều khoản và tích đồng ý (UC-01 前提, 確認1).
2. Bấm 申し込む (gửi đơn). Hệ thống lưu đơn ở trạng thái chờ duyệt, hiện câu "quản lý sẽ xem đơn, được duyệt thì thư có mật khẩu tạm sẽ được gửi".
3. Hệ thống tạo thông báo loại 利用の申し込み (có người xin dùng) cho Manager phụ trách theo nguồn19/11 (7-4, 別紙A tức phụ lục A).

**B. Duyệt đơn (M-03)**
4. Quản lý mở thông báo và vào M-03. Màn hình hiện tên, email, ngày sinh, tuổi kèm nhãn dưới 18 tuổi ([KS] 確認2; chỉ để tham khảo, 確認2), giờ gửi, đã đồng ý điều khoản.
5. Quản lý bật hoặc tắt 投稿の承認を使う (dùng duyệt bài). Đổi được sau ở M-10.
6. Bấm 承認する (duyệt): tạo tài khoản đăng nhập kèm mật khẩu tạm, tạo bản ghi tài năng (利用前, loại "tài năng trả phí"), gửi thư có mật khẩu tạm, quay về M-02.
7. Hoặc bấm 拒否する (từ chối): gửi thư mẫu báo không được duyệt, **không ghi lý do** (UC-01 前提), quay về M-02.

**C. Đăng nhập lần đầu (T-02 → T-03)**
8. Tài năng nhập email và mật khẩu tạm ở T-02, được chuyển bắt buộc sang T-03.
9. Ở T-03, tài năng nhập mật khẩu mới hai lần và tích xác nhận "quản lý đọc được hội thoại với AIコーチ" (確認13). Bấm 設定して進む (đặt và tiếp tục) để quay lại T-03 đăng nhập bằng mật khẩu riêng, rồi đến T-06 bản19/11 (SD-T19 trang6).

**D. Đăng nhập thường (T-02)**
10. Nhập email/mật khẩu tại T-03 bản19/11: chưa đăng ký thanh toán thì T-06; hoàn tất khởi tạo thì T-08 Mypage. B13 chọn Home làm màn mở đầu hết hiệu lực trước SD-T19 trang5,11.
11. Đăng nhập được giữ 30 ngày trên cùng thiết bị. Đổi máy thì đăng nhập lại và dùng tiếp như cũ (UC-13 前提).

**E. Quên mật khẩu**
12. Ở T-02 bấm パスワードを忘れたとき (quên mật khẩu), nhập email, nhận thư có đường dẫn, rồi đặt mật khẩu mới.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Chưa tích đồng ý điều khoản | Nút gửi đơn bị khóa | [AG] T-01 |
| Ngày sinh không hợp lệ hoặc ở tương lai | Báo lỗi ngay tại ô nhập | [Đề xuất nội bộ] |
| Email đã dùng (đơn chờ duyệt, đơn bị từ chối, hoặc đã có tài khoản) | Không tạo đơn. Hiện "email này không gửi đơn được, vui lòng liên hệ công ty" | §6-4 chức năng 2-2 (同じメールアドレスでは、申し込めません), S01-06 |
| Hai quản lý cùng xử lý một đơn | Người bấm trước quyết. Người sau thấy "đơn đã được xử lý bởi …" | [Đề xuất nội bộ], cùng nguyên tắc với 確認34 |
| Gửi thư lỗi | Thử lại qua hàng đợi, tối đa 3 lần, rồi ghi nhật ký xử lý (C-03) và cảnh báo đội vận hành | [Đề xuất nội bộ], §9-3 |
| Sai mật khẩu 5 lần liên tiếp | Khóa đăng nhập tài khoản đó 15 phút, hiện câu báo như T-02 | §6-1 |
| Mật khẩu tạm hết hạn (7 ngày, S01-05) | Không đăng nhập được bằng mật khẩu tạm. Tài năng dùng "quên mật khẩu" | [Đề xuất nội bộ] |
| Tài năng ở trạng thái 利用終了 (đã ngừng) | Từ chối đăng nhập | §6-2 chức năng 7-3, 確認54 |
| Một địa chỉ gửi quá nhiều đơn | Giới hạn số đơn theo địa chỉ IP và theo email trong một khoảng thời gian | [Đề xuất nội bộ], chặn đăng ký rác (file 04) |

## Quy tắc và giá trị

Mọi giá trị số ở chương 6 của [YK2] là giả định của FutureCore, sẽ chốt khi khách xem màn hình thật (file 04, điểm chưa rõ chung số 9). Vì vậy tất cả để ở **tham số cài đặt**, không viết cứng trong mã.

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Mã đăng nhập | Email | Chốt | UC-01 前提 |
| Độ dài, thành phần mật khẩu | Ít nhất 8 ký tự, có cả chữ và số | Tham số | §6-1 |
| Khóa khi sai | 5 lần liên tiếp, khóa 15 phút | Tham số | §6-1 |
| Nơi đếm và khóa | Ở BE, mọi đăng nhập đi qua `POST /api/v1/auth/login`; gọi thẳng Supabase Auth không bị đếm (rủi ro đã chấp nhận, vì hook kiểm tra mật khẩu cần gói Team) | Quyết định nội bộ 17/11/2026 | Bộ Supabase AU05 |
| Thời gian giữ đăng nhập | 30 ngày trên cùng thiết bị | Tham số | §6-1 |
| Hạn mật khẩu tạm | 7 ngày | Tham số [Đề xuất nội bộ] | — |
| Thư từ chối | Mẫu cố định, không có lý do | Chốt | UC-01 前提 |
| Nhãn dưới 18 tuổi | Dưới 18, tính từ ngày sinh, chỉ để tham khảo | Chốt | [KS] 確認2 (livestream TikTok cần 18 tuổi trở lên; không dùng mốc 未成年 (vị thành niên) theo luật) |
| Loại tài khoản khi duyệt | Tài năng trả phí | Chốt | §6-3 chức năng 1-2 |

## Dữ liệu [Đề xuất nội bộ]

- `signup_applications`: `id`, `display_name`, `email`, `birth_date`, `tos_version`, `tos_agreed_at`, `status` (`pending` → `approved` hoặc `rejected`, chỉ đổi một lần), `approval_required` (chọn khi duyệt), `decided_by`, `decided_at`, `created_at`.
- `talents`: `id`, `auth_user_id`, `application_id`, `display_name`, `email`, `birth_date`, `account_type` (`talent` hoặc `office`), `status` (theo C-01), `approval_required`, `must_change_password`, `created_at`.
- Đếm số lần sai và thời điểm hết khóa: `failed_login_count`, `locked_until`. Supabase Auth không có sẵn kiểu khóa theo tài khoản này (file 18 mục 7).
- Mật khẩu chỉ nằm trong Supabase Auth, bảng của mình không lưu.

## Màn hình

| Màn [AG] | Phần tử chính |
|---|---|
| T-01 | Tên, email, ngày sinh, ô tích đồng ý kèm đường dẫn điều khoản, nút gửi, đường dẫn "đã có thư duyệt thì đăng nhập" |
| T-02 | Email, mật khẩu, nút đăng nhập, "quên mật khẩu", câu báo khóa 15 phút, đường dẫn "lần đầu thì xin dùng" |
| T-03 | Mật khẩu mới hai lần, quy tắc mật khẩu, ô xác nhận "quản lý đọc được hội thoại" (確認13) |
| M-03 | Thông tin đơn, nhãn dưới 18 tuổi, nút bật duyệt bài, nút duyệt và từ chối |
| Đặt lại mật khẩu | **Chưa có trong [AG]** (file 14 §3.2 điểm 11). Tạm dùng màn đơn giản cùng kiểu với T-02 |

Thư và thông báo phát ra: thư mật khẩu tạm, thư từ chối, thư đặt lại mật khẩu, thông báo quản lý loại 利用の申し込み.

## Tích hợp

- **Supabase Auth:** tạo người dùng kèm mật khẩu tạm bằng khóa quản trị, chỉ chạy phía máy chủ. Đặt lại mật khẩu dùng luồng có sẵn của Supabase.
- **Dịch vụ gửi thư (C1, chưa chọn):** cấu hình làm SMTP riêng cho Supabase Auth và dùng để gửi thư mẫu. Trong mã chỉ gọi một lớp gửi thư dùng chung. Khi chạy trên máy dùng hộp thư giả của Supabase CLI.
- **Chống gửi trùng:** việc gửi thư đặt khóa theo `application_id` và loại thư. Thử lại không gửi thư hai lần.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho người chưa tích đồng ý điều khoản, khi bấm gửi đơn, thì không gửi được.
2. Cho đơn hợp lệ, khi gửi, thì đơn ở trạng thái chờ duyệt và mọi quản lý thấy thông báo 利用の申し込み ở M-02.
3. Cho đơn chờ duyệt, khi quản lý duyệt và bật duyệt bài, thì người đăng ký nhận thư có mật khẩu tạm, tài năng hiện ở M-06 với trạng thái 利用前, và cài đặt duyệt bài đang bật.
4. Cho đơn chờ duyệt, khi quản lý từ chối, thì người đăng ký nhận thư mẫu không có lý do và không đăng nhập được.
5. Cho hai quản lý cùng mở một đơn, khi cả hai bấm, thì chỉ lần bấm đầu có hiệu lực.
6. Cho tài năng đăng nhập bằng mật khẩu tạm, thì không vào được màn nào khác trước khi xong T-03.
7. Cho mật khẩu mới chỉ 7 ký tự, hoặc không có chữ số, thì bị từ chối kèm câu giải thích.
8. Cho 5 lần sai liên tiếp, thì lần thứ 6 bị từ chối kể cả khi đúng mật khẩu, cho tới khi hết 15 phút.
9. Cho tài năng đã đăng nhập, khi mở lại ứng dụng trên cùng thiết bị trong vòng 30 ngày, thì không phải đăng nhập lại.
10. Cho tài năng ở trạng thái 利用終了, khi đăng nhập, thì bị từ chối.
11. Cho tài năng quên mật khẩu, khi làm theo thư đặt lại, thì đăng nhập được bằng mật khẩu mới và mật khẩu cũ không dùng được nữa.
12. Cho email đã từng gửi đơn (kể cả đơn bị từ chối), khi gửi đơn mới bằng email đó, thì không tạo đơn.

## Ngoài phạm vi của chức năng này

- Tạo thư mục OneDrive: chức năng 2-2 (bỏ 30/11/2026; không còn việc này).
- Đăng ký thanh toán: chức năng 1-1. Hướng dẫn lần đầu: chức năng 6-2.
- Tài khoản công ty: chức năng 1-2. Đăng nhập của quản lý: chức năng 1-6.
- Đổi email của tài năng: không làm chức năng. 7-1 chỉ hiển thị, nên màn sửa là ngoài phạm vi. Đội hỗ trợ sửa theo yêu cầu bằng văn bản (S01-06).

## Phụ thuộc

- C-01 (trạng thái tài năng): tạm dùng ba giá trị 利用前, 利用中, 利用終了.
- 7-4 (danh sách thông báo quản lý): tạm ghi vào bảng thông báo, chưa cần màn M-02 hoàn chỉnh.
- Dịch vụ gửi thư (C1): dùng hộp thư giả tới khi khách chọn.

## Câu hỏi mở

| Mã | Nội dung | Chặn? | Giả định tạm dùng khi viết mã |
|---|---|---|---|
| 確認1 | Đọc và tích đồng ý điều khoản khi gửi đơn; người ngoài công ty đi cùng luồng | Không | Ô tích kèm đường dẫn điều khoản. Lưu phiên bản điều khoản và thời điểm đồng ý |
| 確認2 | Nhãn tuổi từ ngày sinh, chỉ để tham khảo | Không | Đã chốt ([KS]): dưới 18 thì hiện nhãn dưới 18 tuổi |
| 確認13 | Báo "quản lý đọc được hội thoại" và cho tài năng xác nhận | Không | Đặt ở T-03 như [AG] |
| C1 | Dùng dịch vụ gửi thư nào | Không chặn viết mã. Chặn chạy thật | Lớp gửi thư dùng chung |
| File 14 §3.2 điểm 11 | [AG] thiếu màn đặt lại mật khẩu | Không | Màn đơn giản cùng kiểu với T-02 |
| B11, S01-06 | Đơn bị từ chối và đổi thông tin cơ bản | Không | Không cho gửi lại bằng email đã dùng; không làm chức năng sửa email |
| B13 | Màn mở đầu sau đăng nhập | Không | T-07, đặt thành tham số |
| File 04 | Có cho đăng nhập một tài khoản trên nhiều thiết bị cùng lúc không | Không | Cho phép |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP01: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-1 (1-4), §6-4 (2-2: không gửi đơn bằng email đã dùng), §3-2, §3-3, UC-01, UC-01 前提, UC-03, UC-13 前提, 確認1, 2, 13.
- [AG] trang 2 (T-01 đến T-04), trang 6 (M-01 đến M-04).
- [File 04](../../Phan_tich/04_Yeu_cau_chuc_nang.md) module 1. [File 18](../../Phan_tich/18_Ha_tang_he_thong.md) mục 4 và 7. [File 15](../../Phan_tich/15_Cau_hoi_lam_ro_luong.xlsx), lọc cột Module = EP01.

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.11, CR-01 (đã chốt): tự đăng ký, quản lý duyệt.
- Q&A No.65 (đang hỏi): mật khẩu tạm hạn 7 ngày, quản lý bấm gửi lại; email bị từ chối vẫn bị chặn, quản lý xóa đơn để người đó đăng ký lại.


</details>
