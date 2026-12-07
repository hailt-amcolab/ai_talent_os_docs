<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Duyệt bài: quá hạn vẫn duyệt được, duyệt theo từng SNS

Bài cần Manager duyệt mà đã quá giờ đăng vẫn hiện nút 「承認」 (duyệt); Manager duyệt thì đăng ngay, như bài đang chờ duyệt; không dùng luồng 「予約し直す」 (đặt lịch lại) (họp 04/12, SEQ 29). Figma 12/06: M-09 có trạng thái 「承認期限切れ」 (quá hạn duyệt), mô tả 「承認するとすぐに投稿します」, nút 「承認へ」 mở M-05. Phần này thay phần "huỷ lịch, Talent 採用 (chấp nhận) lại, 予約し直す" của DEC-0038. Một bài đăng lên nhiều SNS được tách thành từng dòng theo SNS ở M-04, M-05, M-09; giờ đăng và việc duyệt tính theo từng dòng; số 「承認待ち」 (chờ duyệt) trên menu đếm theo SNS (No.162 phương án A, 04/12; SEQ 64). Cách đếm (04/12, SEQ 6): số chờ duyệt đếm mọi bài, không theo phụ trách; số thông báo là số chưa đọc của chính Manager đó. Lọc mặc định ở M-02, M-04, M-06 là 「自分の担当」 (Talent mình phụ trách), có lựa chọn 「担当なし」 (chưa có người phụ trách) (AMCOLAB 06/12, SEQ 62). App Talent ghi 「再確認」 (xem lại) thay cho 「差し戻し」 (trả lại); màn quản lý giữ 「差し戻し」 (SEQ 59). Ô 「マネージャーの確認が必要」 ở T-12 đặt nhỏ ở phía dưới, không dùng hộp bật lên (02/12, SEQ 38).

**Phần còn mở/giới hạn:** No.141 vẫn Open và cột G còn để khách chọn A/B; quyết định chỉ có trong ghi chú họp 04/12 ở sheet デザインFB, chưa có câu trả lời FCP ở cột G. Theo hướng này, thông báo 「承認の期限切れ」/「承認されなかった投稿」 có còn hay không chưa ghi rõ (No.153 phụ thuộc). Số trên M-02, M-04 trong Figma chưa sửa theo cách đếm 04/12. Cách đếm 04/12 khác quy tắc 01/12 (chỉ đếm Talent phụ trách). Rủi ro: bài liên quan công việc có thể đăng muộn hơn giờ đã đặt.

Căn cứ: QA `Q&A!A141:J141 (No.141); Q&A!A162:J162 (No.162); デザインFB!A7:K7 (SEQ 6); デザインFB!A30:K30 (SEQ 29); デザインFB!A35:K35 (SEQ 38); デザインFB!A54:K54 (SEQ 59); デザインFB!A57:K57 (SEQ 62); デザインFB!A59:K59 (SEQ 64)`; `EV-1390` / `DEC-0051`.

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

### Bài cần Manager duyệt mà quá giờ đăng

Bài cần Manager duyệt mà tới giờ đăng vẫn chưa duyệt thì không đăng: huỷ lịch; muốn đăng thì Talent 採用 (chấp nhận) lại (phương án A, theo 確認36 (mục cần xác nhận số 36)). M-02 thêm loại thông báo 「承認の期限切れ」 (hết hạn duyệt), bấm vào mở M-09 của Talent đó; đây chính là thông báo 「承認されなかった投稿」 trong 別紙B (phụ lục B), gửi cả Talent và Manager. M-09 thêm trạng thái 「期限切れ」 (nhãn xám), cột kết quả ghi 「承認されなかったため、投稿していません」, có nút 「予約し直す」 (đặt lịch lại).

**Phần còn mở/giới hạn:** Câu trả lời trước qua Chatwork (giữ chờ duyệt, duyệt xong mới đăng) bị phương án A thay. Bấm 「予約し直す」 với bài hết hạn thì quay về chờ duyệt và đặt hạn duyệt mới hay không còn mở (デザインFB mục SEQ 29). Văn bản thông báo chờ アデッソ cung cấp. Cột Status của No.103/141 vẫn ghi Open dù đã có trả lời.

Căn cứ: QA `Q&A!A103:J103 (No.103); Q&A!A141:J141 (No.141)`; `EV-1376` / `DEC-0038`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md).
<!-- /QA02122026 -->

<!-- QA26112026 -->
## Nội dung hiện hành theo Q&A — 26/11/2026

Áp dụng các trả lời và phần chấp thuận được nêu dưới đây theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn; chưa tự cấp G7/G8, phê duyệt thiết kế hoặc thương mại. Phần lịch sử chỉ còn hiệu lực ở chủ đề không bị thay. Mã màn trong trả lời25–26/11 theo YK3 bản0.3, không đổi mã SD18/SD19.

### Dừng đăng, mở lại và huỷ lịch

Manager dừng/mở lại việc đặt lịch theo từng Talent; dừng huỷ lịch đã có. Không có nút dừng toàn hệ thống; vận hành dừng hệ thống phải xử lý huỷ lịch ngoài theo KS20261122 No.29/34. Trong lúc chỉ dừng đăng, AI coach vẫn chạy, Talent vẫn 採用 được; bài mới ở 停止中のため保留. Mở lại: bài giữ còn kịp thì đặt lịch, bài quá giờ cần Talent 採用 lại. Bài đã huỷ không tự phục hồi; báo Talent trong app và đưa về nháp để 採用 lại. T-10 có nút Talent dừng kỳ auto, huỷ lịch theo kỳ đó.

**Phần còn mở/giới hạn:** Chỉ dừng đăng khác 支払い待ち (No.63/86: dừng cả AI/video) và khác kết thúc sử dụng. No.77/91 là đối chiếu0.3 ngày25/11, không áp phần câu hỏi cũ về nút dừng toàn bộ.

Căn cứ: QA `Q&A!A60:J60 (No.60); Q&A!A61:J61 (No.61); Q&A!A70:J70 (No.70); Q&A!A77:J77 (No.77); Q&A!A91:J91 (No.91)`; `EV-1340` / `DEC-0024`.

### Thông báo, email và thao tác mở

Thông báo Manager hiện trong quản trị và gửi email theo mô tả0.3; yêu cầu duyệt có danh sách chờ duyệt. Adesso cung cấp câu chữ và địa chỉ email nhận. Bấm dòng thông báo mở màn liên quan và tự đánh dấu 対応済み; bỏ tick 未対応 xem cả đã mở. Không thêm nút xử lý thủ công hoặc hai trạng thái nghiệp vụ đọc/xử lý độc lập. Đạt mục tiêu báo Talent và Manager.

**Phần còn mở/giới hạn:** No.87/88 ngày26/11 còn hỏi người nhận các loại ngoài duyệt và fallback, nên không coi mặc định Manager phụ trách ở No.75 là chốt mọi ngoại lệ. Thiết kế email rộng hơn đề xuất cũ cần xử lý thương mại riêng. Gửi thành công là trạng thái kỹ thuật khác thao tác mở.

Căn cứ: QA `Q&A!A75:J75 (No.75); Q&A!A76:J76 (No.76); Q&A!A97:J97 (No.97)`; `EV-1349` / `DEC-0033`.

### Giới hạn hội thoại và tâm sự nghiêm trọng

Không giới hạn số lượt hội thoại; yêu cầu ngoài bài đăng được chuyển về chủ đề bài đăng theo chỉ thị AI. Không có chức năng báo Manager khi Talent tâm sự nghiêm trọng; phạm vi ứng xử nằm trong phần giới hạn hội thoại của chỉ thị. Không khôi phục nhãn/cảnh báo cũ chỉ vì còn trong màn18/11.

**Phần còn mở/giới hạn:** Không suy thông báo đã có phê duyệt thương mại hoặc AI luôn phát hiện/ứng xử đúng. No.93 là đối chiếu0.3 ngày25/11, không tự gán là khách chọn toàn bộ câu chữ phương án B.

Căn cứ: QA `Q&A!A76:J76 (No.76); Q&A!A93:J93 (No.93)`; `EV-1350` / `DEC-0034`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

# C-05 Danh mục thông báo

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Ứng xử tối thiểu với tâm sự nghiêm trọng — PROPOSAL của nguồn:** Không đề nghị khôi phục thông báo Manager; đề nghị Momo hướng dẫn liên hệ phụ huynh/Manager/kênh hỗ trợ và lưu dấu có hội thoại. **Giới hạn:** Không tự thêm lại cảnh báo Manager đã bị loại bởi KS F22. Câu chữ, loại dấu vết, quyền xem và retention còn No.93; nguồn không cung cấp địa chỉ hỗ trợ cụ thể đã được xác minh. Nguồn `ISS22-P PDFtrang7; ADV22 PDFtrang7`; EV `EV-1247;EV-1258`.

**Thông báo: mở là xử lý và hình cảnh báo cũ — FACT của nguồn:** M-02 mới vẫn ghi mở thông báo là 対応済み; hình tablet/PC vẫn có cảnh báo tâm sự nghiêm trọng và từ cấm. **Giới hạn:** QA No.97 vẫn Open, không tự chọn A/B. Hình không khôi phục chức năng KS F22 đã bỏ; email và người phụ trách còn No.75/87/88. Nguồn `UI-M20 PDFtrang5; UI-M20 PDFtrang9; UI-M20 PDFtrang29`; EV `EV-1215;EV-1219;EV-1239`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Không báo tâm sự nghiêm trọng:** Không làm chức năng báo Manager khi có tâm sự nghiêm trọng. Hội thoại phục vụ tăng follower, tập trung hoạt động nghệ thuật/công việc và cảm quan; không tư vấn tình yêu. Ban đầu chưa đặt ranh giới quá chi tiết. **Còn mở/giới hạn:** No.93 còn Open, không tự chọn trọn phương ánB vì nguồn chỉ loại thông báo, chưa quy định đầy đủ cách tiếp nhận/chuyển hướng. Không suy số lượt chat không giới hạn từ đây. Nguồn `KS 20261120!F22;確認事項!K56;20261120!F28:F29`; bằng chứng `EV-0977`.

- **Manager nhận yêu cầu duyệt:** Gán Manager phụ trách theo từng Talent; yêu cầu duyệt gửi người phụ trách. Mọi Manager vẫn xem dữ liệu Talent; trả bài có lý do để Talent sửa. **Còn mở/giới hạn:** Không suy mọi loại thông báo cùng người nhận. No.87/88 mở lại: người nhận thông báo chung, cách gán, chuyển phụ trách khi vô hiệu hóa và nhắc quá hạn chưa chốt. Nguồn `KS 確認事項!K77;確認事項!K93;20261120!F11`; bằng chứng `EV-0969`.

- **Talent đăng lại bài lỗi:** Lỗi lúc tới giờ đăng thì thông báo Talent; Talent đợi rồi đăng lại. Lỗi SNS hoặc mạng của Talent không cần thông báo Adesso. **Còn mở/giới hạn:** Không đồng nhất Adesso với mọi tài khoản Manager nếu chưa rõ. Không tự đặt thời gian chờ, số lần thử hoặc đích SNS; No.59 còn mở. Quyền Manager đăng lại trong bản19/11 chưa bị xóa bằng suy luận. Nguồn `KS 確認事項!K87;20261120!F13`; bằng chứng `EV-0971`.

- **Bỏ dừng đăng toàn hệ thống:** Không có chức năng dừng tự động toàn hệ thống; vẫn dừng theo từng Talent. Khi cần dừng toàn bộ thì vận hành dừng hệ thống. **Còn mở/giới hạn:** Thay đề xuất giữ nút toàn bộ ở QA No.77/91; không suy người thao tác, cơ chế hạ tầng hay SLA dừng. Cách xử lý lịch đã gửi còn cần thiết kế/provider. Nguồn `KS 確認事項!K85;20261120!F33`; bằng chứng `EV-0981`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

Bỏ nút đánh dấu xử lý; mở dòng thông báo sang màn liên quan thì đánh dấu đã xử lý và bỏ khỏi số chưa xử lý. Lọc mặc định chưa mở, bỏ lọc xem cả đã mở. Yêu cầu duyệt nằm danh sách M-04 riêng. Thông báo và email gửi Manager phụ trách, không mọi người.

Phân công category/cá nhân và fallback vẫn No.6; email loại nào và câu chữ còn cần rà mẫu. Không tự chốt đã xử lý chung hay riêng từng Manager.

Căn cứ: `M19:6,8;BF19:14;GJ19:6,7` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0591;EV-0593;EV-0626;EV-0639;EV-0640`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP10 – Nền tảng chung và quản trị hệ thống |
| Mã | C-05 (mã nội bộ) |
| Mục [YK2] | §6-13; 別紙A (phụ lục A, 17 loại) |
| Màn hình [AG] | T-14, M-02 |
| Mức sẵn sàng | 🟡 Vàng – 17 loại của 別紙A đã có; phần thêm và bớt chờ A6, A7 |

## Mục đích

Danh mục duy nhất các loại thông báo: gửi cho ai, khi nào, qua kênh nào, mở ra màn nào. 6-1 và 7-4 dùng danh mục này. Câu chữ cụ thể "xác nhận trên màn hình thật" (§6-13).

Ký hiệu kênh: **Ứng dụng** = T-14 cộng thông báo đẩy nếu được phép; **Quản trị** = M-02; **Thư** = thư điện tử.

## 1. 17 loại của 別紙A [Chốt]

| # | Loại | Người nhận | Khi nào | Kênh | Mở màn | Chức năng |
|---|---|---|---|---|---|---|
| 1 | 毎朝の声かけ (tin buổi sáng) | Tài năng | Giờ nhắn buổi sáng | Ứng dụng | T-08 | 3-4 |
| 2 | 達成のお祝い (chúc mừng) | Tài năng | Đăng thành công; hoàn thành thử thách | Ứng dụng | T-08 | 3-4, 3-7 |
| 3 | 写真・動画の催促 (nhắc gửi tư liệu) | Tài năng | Giờ nhắc, chưa có tư liệu | Ứng dụng | T-10 | 6-5 |
| 4 | 承認の結果 (kết quả duyệt) | Tài năng | Được duyệt hoặc bị trả lại | Ứng dụng | T-13 | 7-7 |
| 5 | 翌日・週次の振り返り (nhận xét hôm qua, tổng kết tuần) | Tài năng | Sáng sau ngày đăng; ngày tổng kết | Ứng dụng | T-08 | 3-6, 3-8 |
| 6 | フォロワーの増加 (người theo dõi tăng) | Tài năng | "Theo điều kiện đã định" | Ứng dụng | T-06 | 3-7 — **giữ mốc25/50/75% theo đề xuất QA No.14, khách xác nhận trên màn**; L23-09 theo dõi phần còn thiếu |
| 7 | 投稿がない日の声かけ (hỏi han khi không đăng) | Tài năng | Đủ mốc 1 | Ứng dụng | T-08 | 3-9 |
| 8 | 投稿の失敗 (đăng lỗi) | Tài năng, quản lý | Đăng lỗi | Ứng dụng; Quản trị | T-13; M-08 | 8-5 |
| 9 | SNS の接続切れ (mất kết nối) | Tài năng, quản lý | Mất kết nối | Ứng dụng; Quản trị | T-05; M-07 | 8-6 |
| 10 | 支払いの失敗 (thu tiền lỗi) | Tài năng, quản lý | Thu lỗi | Ứng dụng; Quản trị | T-15; M-10 | 1-1 |
| 11 | 申し込みの結果 (kết quả đơn) | Người đăng ký | Duyệt hoặc từ chối | Thư | — | 1-4 |
| 12 | 利用の申し込み (có đơn mới) | Quản lý | Có đơn | Quản trị | M-03 | 1-4 |
| 13 | 承認の依頼 (yêu cầu duyệt) | Quản lý | Tài năng xin duyệt | Quản trị | M-05 | 7-7 |
| 14 | 使ってはいけない言葉の検出 (dính từ cấm) | Quản lý | Bài dính từ cấm | Quản trị | M-11 | 4-4 |
| 15 | 深刻な相談 (chuyện nghiêm trọng) | Quản lý | AI phát hiện | Quản trị | M-09 | 3-3 |
| 16 | 投稿のない日が続いたタレント (lâu không đăng) | Quản lý | Đủ mốc 2 | Quản trị | M-07 | 3-9 |
| 17 | 目標の達成 (đạt mục tiêu) | Tài năng, quản lý | Đạt mục tiêu một mạng | Ứng dụng; Quản trị | T-06; M-07 | 3-7 |

## 2. Loại các chức năng cần nhưng 別紙A chưa có [Đề xuất, A6]

| Loại | Người nhận | Khi nào | Kênh | Chức năng |
|---|---|---|---|---|
| 動画ができました (video đã xong) | Tài năng | Tạo video xong | Ứng dụng | 5-1 ([AG] T-14 đã có) |
| 動画を作れませんでした (tạo video lỗi) | Tài năng | Tạo video lỗi | Ứng dụng | 5-1 |
| 承認の期限切れ (quá hạn duyệt) | Tài năng, quản lý | Quá giờ đăng chưa duyệt | Ứng dụng; Quản trị | 7-7 |
| 予約の取り消し (bài bị hủy) | Tài năng | Quản lý hủy, hoặc dừng đăng tự động | Ứng dụng | 7-2, 7-5 |
| 使ってはいけない言葉の検出 (phía tài năng) | Tài năng | Bài bị chặn, kèm lý do | Ứng dụng | 4-4 (S04-07) |
| パスワードの再設定 (đặt lại mật khẩu) | Tài năng, quản lý | Yêu cầu đặt lại | Thư | 1-4, 1-6 |
| マネージャーの招待 (mời quản lý) | Quản lý mới | Được thêm | Thư | 1-6 (S01-08) |

## Quy tắc

- Thông báo cho quản lý chỉ ở màn hình quản trị (giả định 確認45; khách ghi muốn thêm email, chưa chốt).
- Một số loại không tạo trùng khi đã có thông báo chưa xử lý của cùng tài năng (15: S03-10).
- Câu chữ viết bằng tiếng Nhật, khách duyệt trên màn hình thật (§6-13).

## Dữ liệu

`notification_types` (bảng hằng số trong mã): `code`, `recipients`, `channels`, `link_template`, `dedupe`.

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP10: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-13, 別紙A, 確認45. [AG] trang 5 (T-14), trang 6 (M-02). [File 15](../../Phan_tich/15_Cau_hoi_lam_ro_luong.xlsx) A6, A7.


</details>

</details>
