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

### Màn quản lý: M-06, M-07b, M-09, mục tiêu, nhóm, lịch sử thay đổi

M-06 đã xem trên màn hình 04/12: tổng follower và số tăng trong 1 tuần, follower từng SNS, số bài tháng này (sắp xếp được), bài cuối và số ngày không đăng (từ 3 ngày liền thì màu cam), Manager phụ trách ("-" nếu chưa có), có dùng đăng tự động không, trạng thái kết nối SNS (mất kết nối vẫn hiện số cuối), ID, và cả Talent 申し込み中 (đang chờ duyệt). Talent 利用終了 (dừng dùng) mặc định không hiện, chỉ hiện khi chọn ở lọc trạng thái (SEQ 56). Trên danh sách có tab 「全員」 (tất cả) và tab từng nhóm kèm số người; vẫn giữ cột nhóm (SEQ 57). Lọc 「投稿の方法」 đã bị bỏ khỏi Figma (SEQ 55, chưa hỏi アデッソ). Mục tiêu theo từng SNS (mặc định 10.000 mỗi SNS), tỉ lệ đạt theo từng SNS; ô tổng follower kèm tổng mục tiêu của 3 SNS; một hạn chung cho cả 3 mục tiêu (No.145 02/12; SEQ 25 04/12). Chi tiết Talent có 5 tab 情報・投稿・推移・会話・設定; màn mới M-07b 「推移」 (diễn biến follower và bài theo ngày, 7/30/90 ngày, xuất CSV) — số hiệu tạm của AMCOLAB (SEQ 70). M-09 tách cột kết quả thành 表示・いいね・コメント・保存 (lượt xem, thích, bình luận, lưu) và thêm cột 「気になること」 (điểm cần chú ý) (SEQ 71). Màu nhóm tăng lên 18; thứ tự nhóm kéo thả chỉ để hiển thị (SEQ 61). Quyền Manager vẫn một loại (02/12, SEQ 26). Lịch sử thay đổi dùng một khung chung ở M-08, M-11, M-16 (SEQ 67); M-11 ghi ai, lúc nào, đổi gì, kể cả thay đổi do hệ thống; không cần màn xem lịch sử các thao tác khác (02/12, SEQ 28). Cả Manager và Talent đều dừng và huỷ được bài đăng tự động, ghi vào lịch sử M-11 (02/12, SEQ 2). Chỉ thị đã lưu dùng từ ngày hôm sau, không có nút 「適用開始」 (bắt đầu áp dụng) (02/12, SEQ 3). アデッソ bỏ yêu cầu hiện phí ChatGPT theo từng Talent; xem mức dùng qua lịch sử hội thoại (04/12, SEQ 65).

**Phần còn mở/giới hạn:** No.161 Open: tỉ lệ so với tháng trước và cột 「連続投稿」 (số ngày đăng liên tục) chưa được bàn trong họp. M-07b và các cột mới của M-09 là phần thêm so với 0.3版: FCP cần thêm vào 画面定義書 (định nghĩa màn hình), ảnh hưởng ngân sách chưa đánh giá. Bảng theo ngày (No.139, trước "trong ngân sách") nay chuyển sang M-07b. Giờ chốt số follower 6:00 hay 0:00 vẫn mở (SEQ 8). Nhóm con (サブカテゴリー) được nhắc 04/12 nhưng chưa rõ phạm vi. Ý kiến xem hội thoại theo phụ trách (SEQ 27) vẫn 「On Hold」.

Căn cứ: QA `Q&A!A145:J145 (No.145); Q&A!A161:J161 (No.161); デザインFB!A3:K3 (SEQ 2); デザインFB!A4:K4 (SEQ 3); デザインFB!A9:K9 (SEQ 8); デザインFB!A26:K26 (SEQ 25); デザインFB!A27:K27 (SEQ 26); デザインFB!A29:K29 (SEQ 28); デザインFB!A50:K50 (SEQ 55); デザインFB!A51:K51 (SEQ 56); デザインFB!A52:K52 (SEQ 57); デザインFB!A56:K56 (SEQ 61); デザインFB!A60:K60 (SEQ 65); デザインFB!A62:K62 (SEQ 67); デザインFB!A65:K65 (SEQ 70); デザインFB!A66:K66 (SEQ 71)`; `EV-1395` / `DEC-0056`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md).
<!-- /QA08122026 -->

<!-- QA02122026 -->
## Nội dung hiện hành theo Q&A — 02/12/2026

Áp dụng trả lời trong file Q&A nhận ngày 02/12/2026 theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Nhiều câu đã có trả lời 「2026/12/02 FCP」 nhưng cột Status vẫn ghi Open; nội dung trả lời có ngày được dùng, trạng thái cột thì không. Mục ghi "trong ngân sách" chưa phải đã vào phạm vi. Khối 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Màn quản lý: số hiệu màn, danh sách, số liệu và mục tiêu

Số hiệu màn quản lý theo 要件定義書; 全画面案1 (bản vẽ màn quản lý 20/11) chỉ dùng làm giao diện; số hiệu và cấu trúc màn theo 要件定義書 và 画面定義書, là chuẩn cho thiết kế, phát triển, kiểm thử, nghiệm thu. Không làm M-11 「使ってはいけない言葉が入っていた投稿の確認」 của 全画面案1 (業務要件13-2). M-14 (thêm, đổi nhóm) và M-17 (nhập chỉ thị qua hội thoại AI) của 要件定義書 làm đúng mục màn. Giá ước tính mỗi lần tạo video: ô nhập số ở màn 全体の設定 (cài đặt chung), hiển thị ở T-14, không hiện số giây. M-06 hiện người đang chờ duyệt với trạng thái 「申し込み中」 (cột trạng thái và bộ lọc); bấm mở M-03; thẻ đơn ở M-02 mở M-06 đã lọc; duyệt thì thành 利用前, từ chối thì không hiện. M-11 đổi 「今月のご利用」 thành 「月ごとのご利用」 có chọn tháng, mặc định tháng hiện tại. M-07 「SNS の接続」 hiện tên tài khoản lấy lúc nối; 接続切れ (mất kết nối) vẫn hiện tên của lần nối cuối. Mục tiêu follower giữ theo từng SNS (mặc định 1 vạn mỗi SNS, Manager đổi theo Talent); thanh tiến độ ở M-07/T-08 so với mục tiêu từng SNS; không làm mục tiêu chung. Làm nếu trong ngân sách (vượt thì báo công việc và chi phí trước khi làm): bảng số liệu theo ngày và theo SNS ở M-07 (7/30/90 ngày, phân trang, xuất CSV); thẻ chỉ xem 「タレントのアプリの設定」 ở M-11.

**Phần còn mở/giới hạn:** Thiết kế Figma hiện vẽ mục tiêu chung (デザインFB mục SEQ 25) — phải sửa lại theo từng SNS. Giờ chốt số follower trong thiết kế ghi 6:00, khác ghi chú "0:00 mỗi ngày" (mục SEQ 8) — chưa quyết. Bảng theo ngày (No.139) cần job lấy số liệu mỗi ngày theo SNS, đã thuộc 業務要件6-5 nhưng phần màn có điều kiện ngân sách.

Căn cứ: QA `Q&A!A110:J110 (No.110); Q&A!A139:J139 (No.139); Q&A!A140:J140 (No.140); Q&A!A142:J142 (No.142); Q&A!A143:J143 (No.143); Q&A!A144:J144 (No.144); Q&A!A145:J145 (No.145)`; `EV-1384` / `DEC-0046`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- QA26112026 -->
> **30/11/2026: OneDrive đã bỏ hẳn** (quyết định người dùng, căn cứ QA No.101; khách chốt 02/12/2026). Mọi chỗ nhắc OneDrive trong file này hết hiệu lực: hồ sơ, chỉ thị, kiến thức, mục tiêu, số liệu chỉ ở Postgres; ảnh, video ở Supabase Storage. [YK2] còn ghi OneDrive, cần báo khách.

## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Nhập thông tin và ưu tiên chỉ thị

Manager nhập/sửa 5 nhóm thông tin tại M-08 (YK3 bản 0.3), có lịch sử thay đổi; ChatGPT cũng xem/sửa cùng thông tin. Thông tin ngoài M-08 như sinh nhật/lịch xuất hiện được truyền qua hội thoại M-17 và lưu trong Postgres (hồ sơ, chỉ thị); không có thao tác sửa tệp ngoài hệ thống. Khi thông tin Talent mâu thuẫn chỉ thị AI, ưu tiên chỉ thị AI.

**Phần còn mở/giới hạn:** No.74 là đối chiếu YK3 ngày25/11; No.92 là trả lời FCP26/11. Giữ QA101 về DB và backup: không suy toàn bộ dữ liệu cần sao lưu riêng ngoài Postgres/Storage; phạm vi đồng bộ DB/MD là thiết kế đội cần làm rõ. Phạm vi/chi phí màn mới chưa tự được duyệt thương mại.

Căn cứ: QA `Q&A!A74:J74 (No.74); Q&A!A92:J92 (No.92)`; `EV-1332` / `DEC-0016`.

### Quyền, phân công và khôi phục Manager

Mọi Manager có thể duyệt và cập nhật mọi Talent. Mỗi Talent có một Manager phụ trách, gán thủ công tại M-11 ❺, không gán theo category. Trước khi vô hiệu hoá Manager phải chuyển Talent sang người khác; chặn tự vô hiệu hoá và vô hiệu hoá Manager cuối. Quên mật khẩu đặt lại qua email; mất thiết bị xác thực thì Manager khác đặt lại 2FA. Lần đăng nhập đầu M-01: sau kiểm mật khẩu hiện QR và ô mã 6 số. M-02/M-04 mặc định chỉ hiện Talent phụ trách, có lọc xem tất cả.

**Phần còn mở/giới hạn:** Yêu cầu duyệt gửi Manager phụ trách; dự phòng khi nghỉ/bỏ sót và nơi nhận các thông báo khác vẫn chờ Adesso tại No.87/88, KS20261122 No.35. Quyền thao tác mọi Talent không đồng nghĩa gửi thông báo cho mọi Manager. FCP còn phải bổ sung màn QR.

Căn cứ: QA `Q&A!A7:J7 (No.6); Q&A!A67:J67 (No.67); Q&A!A87:J87 (No.87); Q&A!A88:J88 (No.88); Q&A!A89:J89 (No.89)`; `EV-1333` / `DEC-0017`.

### Phạm vi ranking và video xếp tuần tự

Ranking không làm ở giai đoạn1: bỏ màn がんばっているタレント và nút menu/home khỏi phạm vi thiết kế giai đoạn này.

**Phần còn mở/giới hạn:** Không đồng nghĩa đã duyệt mọi cách lọc/sắp xếp mới của danh sách Talent hoặc chi phí giai đoạn sau.

Căn cứ: QA `Q&A!A38:J38 (No.37); Q&A!A100:J100 (No.100)`; `EV-1351` / `DEC-0035`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

# 7-1 Xem thông tin tài năng

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Nhiều category và phân công Manager — FACT của nguồn:** M-13 cho gán nhiều category, M-19 hiện category Manager, M-10 có Manager phụ trách; M-14 nhắc ưu tiên Talent > category > toàn hệ thống. **Giới hạn:** UI vẫn thể hiện nhiều category trong khi QA No.99 hỏi lựa chọn và xử lý xung đột. Không tự chốt một category hoặc dùng category Manager làm rào cản quyền chung. Nguồn `UI-M20 PDFtrang17; UI-M20 PDFtrang20; UI-M20 PDFtrang21; UI-M20 PDFtrang22; UI-M20 PDFtrang25`; EV `EV-1227;EV-1230;EV-1231;EV-1232;EV-1235`.

**Manager responsive và phạm vi tablet — PROPOSAL của nguồn:** Đề xuất PC đầy đủ, smartphone bốn tab Home/duyệt/Talent/menu, tablet có danh sách và chi tiết cạnh nhau, menu bên trái và home chia ưu tiên. **Giới hạn:** Trang 29 vẫn hỏi xác nhận bốn tab và phạm vi tablet. Giữ quyết định PC là chính, duyệt/chỉ thị AI dùng trên smartphone; chưa coi hình là UX đã duyệt hoặc chọn breakpoint. Nguồn `UI-M20 PDFtrang1; UI-M20 PDFtrang2; UI-M20 PDFtrang3; UI-M20 PDFtrang5; UI-M20 PDFtrang6; UI-M20 PDFtrang29`; EV `EV-1211;EV-1212;EV-1213;EV-1215;EV-1216;EV-1239`.

**Đồng ý phụ huynh và trần phí theo tuổi — PROPOSAL của nguồn:** Đề nghị quản lý liên hệ và ghi nhận đồng ý phụ huynh cho dưới 18 tuổi, phạm vi sử dụng media, trần phí và mục tiêu khác cho dưới 16 tuổi. **Giới hạn:** Khác KS確認事項 F38: Adesso lấy đồng ý ngoài app, hệ thống không lưu. Khách/chuyên trách cần quyết quyền, retention và chính sách tuổi; chưa xác minh toàn bộ nhận định pháp lý hoặc triển khai lưu. Nguồn `ISS22-P PDFtrang6; ISS22-P PDFtrang10; ADV22 PDFtrang3; ADV22 PDFtrang10`; EV `EV-1246;EV-1250;EV-1254;EV-1261`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Manager nhận yêu cầu duyệt:** Gán Manager phụ trách theo từng Talent; yêu cầu duyệt gửi người phụ trách. Mọi Manager vẫn xem dữ liệu Talent; trả bài có lý do để Talent sửa. **Còn mở/giới hạn:** Không suy mọi loại thông báo cùng người nhận. No.87/88 mở lại: người nhận thông báo chung, cách gán, chuyển phụ trách khi vô hiệu hóa và nhắc quá hạn chưa chốt. Nguồn `KS 確認事項!K77;確認事項!K93;20261120!F11`; bằng chứng `EV-0969`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

Danh sách gồm Talent và office; lọc tên/trạng thái/ngày không đăng/category/người phụ trách. M-07 có nút sang M-21 để sửa hồ sơ; không còn mô tả hồ sơ chỉ nhập qua ChatGPT.

Loại phân công theo category hay cá nhân vẫn KS 20261120 No.10/QA No.6.

Căn cứ: `M19:10,11,13,15,26` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0595;EV-0596;EV-0598;EV-0600;EV-0611`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP02 – Thông tin tài năng và nguồn dữ liệu cho AI |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-4, chức năng 7-1; UC-10 |
| Màn hình [AG] | M-06, M-07, M-09 (hội thoại); màn hình quản trị trên điện thoại (trang 11) |
| Tên trong mã nguồn | Talent Info Dashboard |
| Mức sẵn sàng | 🟡 Vàng – giao agent được. Các cột dùng số liệu của module khác thì dùng dữ liệu giả tới khi có |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ⚠ đội đề xuất | ⚠ S02-06 | ⚠ đội đề xuất | ✅ lọc theo nhóm ([KS] 確認47) | ✅ | ⚠ đội đề xuất | ⚠ 3-10, 8-2, 8-7, 3-4 |

## Mục đích

Quản lý xem danh sách tài năng, tìm, lọc, rồi mở chi tiết: thông tin đã nhập, mục tiêu, trạng thái kết nối mạng xã hội, hội thoại với AIコーチ (§6-4 chức năng 7-1).

## Tác nhân và quyền

- Quản lý: xem mọi tài năng. Chỉ xem, không sửa thông tin ở đây.
- Mỗi lần mở M-07, M-08, M-09 được ghi nhật ký xem (7-6).

## Luồng chính

1. M-06 liệt kê cả Talent và office; tìm tên và lọc trạng thái/ngày không đăng/category/phụ trách. Mọi Manager xem mọi Talent.
2. M-07 xem hồ sơ, thử thách, mục tiêu/follower từng SNS, kết nối; nút sửa mở M-21.
3. M-21 nhập năm nhóm thông tin dự kiến, lưu/hủy/lịch sử; cũng sửa được qua ChatGPT. Không ghi hồ sơ chỉ sửa bằng ChatGPT hoặc M-07 không có đường sửa.
4. M-09 chỉ đọc hội thoại, không sửa; mở thông tin/hội thoại/kết quả phải ghi nhật ký xem.
5. Căn cứ SD-M19 trang10–13,26. Trường bắt buộc để AI chạy còn No.54, danh sách dự kiến tại KS20261120 No.39 chưa có trả lời.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Đọc hồ sơ lỗi khi mở M-07 | Hiện bản đọc gần nhất của 2-1, kèm thời điểm đọc | [Đề xuất nội bộ] |
| Chưa có hồ sơ | Hiện "chưa có thông tin, nhập qua ChatGPT" | UC-01 前提 |
| Hồ sơ thiếu mục hoặc sai mẫu | Mục thiếu thì để trống; nội dung ngoài mẫu không hiện ở M-07 nhưng AI vẫn đọc | S02-04 |
| Tài năng chưa có số liệu (mới vào) | Hiện "—" như [AG] | [AG] M-06 |
| Danh sách lớn (1.000 tài năng) | Phân trang. Tìm và lọc chạy ở máy chủ | §9-2 |
| Ghi nhật ký xem lỗi | Không hiện dữ liệu (7-6) | 7-6 |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Tìm theo tên; lọc theo trạng thái và số ngày không đăng | — | Chốt | §6-4 |
| Mốc lọc số ngày không đăng | Theo cài đặt ở M-17 (mặc định 3 và 7) | Đề xuất | S02-06, §5-6 |
| Thứ tự mặc định | Số ngày không đăng, giảm dần | Đề xuất | S02-06 |
| Số dòng mỗi trang | 50 | Tham số [Đề xuất nội bộ] | — |

## Dữ liệu

Chỉ đọc: `talents`, `talent_goals`, trạng thái kết nối (8-2), số người theo dõi (8-7), bài đăng gần nhất (7-2), hội thoại (3-4), `talent_context_snapshots` (2-1). Số ngày không đăng tính từ ngày đăng thành công gần nhất (cách đếm dùng chung với 3-9).

## Màn hình

M-06, M-07, M-09 ([AG] trang 7, 8). Màn trên điện thoại ([AG] trang 11). Bộ lọc カテゴリー (nhóm tài năng) khung đỏ **không làm** tới khi có 確認47.

## Tích hợp

Microsoft Graph: đọc `プロフィール.md` khi mở M-07.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho lọc "từ 7 ngày", thì chỉ hiện tài năng có số ngày không đăng từ 7 trở lên.
2. Cho tìm "タレントA", thì hiện tài năng có tên chứa chuỗi đó.
3. Cho tài khoản công ty, thì dòng có nhãn 事務所.
4. Cho hồ sơ có mục 趣味・特技 = "カフェ巡り、ダンス", thì M-07 hiện đúng nội dung đó ở dòng 趣味・特技.
5. Cho lỗi đọc hồ sơ khi mở M-07, thì vẫn hiện bản gần nhất, kèm thời điểm đọc.
6. Cho mở M-07 hoặc M-09, thì nhật ký xem có thêm một dòng (7-6).
7. Cho 1.000 tài năng, thì danh sách tải trong vòng 2 giây.

## Ngoài phạm vi của chức năng này

- Sửa thông tin (2-3, qua ChatGPT). Sửa cài đặt (M-10: 2-4, 7-3, 7-5, 7-7). Tab bài đăng M-08 (7-2).
- (Lọc theo nhóm tài năng nay **làm**: CR-17, [KS] 確認47; xem bộ lọc ở M-06.)

## Phụ thuộc

- 2-1 (bản đọc gần nhất), 2-4 (mục tiêu), 3-10 và 8-7 (số người theo dõi), 8-2 (kết nối), 3-4 (hội thoại), 7-6 (nhật ký xem). Các phần chưa có thì dùng dữ liệu giả.

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認2 (nhãn dưới 18 tuổi), 確認41, 42 (xem mọi tài năng và hội thoại), 確認44 (nhật ký xem), 確認47 (lọc theo nhóm).

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S02-03 | Hiện trạng thái thư mục ở M-06, M-07 | Không | Như đề xuất |
| S02-04 | Mẫu file hồ sơ để M-07 đọc theo mục | Không | Như 2-3 |
| S02-06 | Cột, mốc lọc, thứ tự của danh sách | Không | Theo [AG] cộng đề xuất |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP02: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §5-6, §6-4 (7-1), §9-2, UC-10, UC-01 前提, 確認2, 41, 42, 44, 47.
- [AG] trang 7 (M-06, M-07), trang 8 (M-09), trang 11.

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.22: màn chi tiết tài năng có thêm ô **tình trạng đọc hồ sơ** (xem 2-1; OneDrive đã bỏ, khách chốt 02/12/2026).
- Q&A No.7 (đóng 17/11): quản lý xem toàn bộ hội thoại, tài năng được báo lần đầu mở ứng dụng (確認13, 42). Không làm hội thoại riêng tư (CR-24).


</details>

</details>
