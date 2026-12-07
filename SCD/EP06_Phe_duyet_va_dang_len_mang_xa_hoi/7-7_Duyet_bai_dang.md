<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Duyệt bài: quá hạn vẫn duyệt được, duyệt theo từng SNS

Bài cần Manager duyệt mà đã quá giờ đăng vẫn hiện nút 「承認」 (duyệt); Manager duyệt thì đăng ngay, như bài đang chờ duyệt; không dùng luồng 「予約し直す」 (đặt lịch lại) (họp 04/12, SEQ 29). Figma 12/06: M-09 có trạng thái 「承認期限切れ」 (quá hạn duyệt), mô tả 「承認するとすぐに投稿します」, nút 「承認へ」 mở M-05. Phần này thay phần "huỷ lịch, Talent 採用 (chấp nhận) lại, 予約し直す" của DEC-0038. Một bài đăng lên nhiều SNS được tách thành từng dòng theo SNS ở M-04, M-05, M-09; giờ đăng và việc duyệt tính theo từng dòng; số 「承認待ち」 (chờ duyệt) trên menu đếm theo SNS (No.162 phương án A, 04/12; SEQ 64). Cách đếm (04/12, SEQ 6): số chờ duyệt đếm mọi bài, không theo phụ trách; số thông báo là số chưa đọc của chính Manager đó. Lọc mặc định ở M-02, M-04, M-06 là 「自分の担当」 (Talent mình phụ trách), có lựa chọn 「担当なし」 (chưa có người phụ trách) (AMCOLAB 06/12, SEQ 62). App Talent ghi 「再確認」 (xem lại) thay cho 「差し戻し」 (trả lại); màn quản lý giữ 「差し戻し」 (SEQ 59). Ô 「マネージャーの確認が必要」 ở T-12 đặt nhỏ ở phía dưới, không dùng hộp bật lên (02/12, SEQ 38).

**Phần còn mở/giới hạn:** No.141 vẫn Open và cột G còn để khách chọn A/B; quyết định chỉ có trong ghi chú họp 04/12 ở sheet デザインFB, chưa có câu trả lời FCP ở cột G. Theo hướng này, thông báo 「承認の期限切れ」/「承認されなかった投稿」 có còn hay không chưa ghi rõ (No.153 phụ thuộc). Số trên M-02, M-04 trong Figma chưa sửa theo cách đếm 04/12. Cách đếm 04/12 khác quy tắc 01/12 (chỉ đếm Talent phụ trách). Rủi ro: bài liên quan công việc có thể đăng muộn hơn giờ đã đặt.

Căn cứ: QA `Q&A!A141:J141 (No.141); Q&A!A162:J162 (No.162); デザインFB!A7:K7 (SEQ 6); デザインFB!A30:K30 (SEQ 29); デザインFB!A35:K35 (SEQ 38); デザインFB!A54:K54 (SEQ 59); デザインFB!A57:K57 (SEQ 62); デザインFB!A59:K59 (SEQ 64)`; `EV-1390` / `DEC-0051`.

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

### Quyền, phân công và khôi phục Manager

Mọi Manager có thể duyệt và cập nhật mọi Talent. Mỗi Talent có một Manager phụ trách, gán thủ công tại M-11 ❺, không gán theo category. Trước khi vô hiệu hoá Manager phải chuyển Talent sang người khác; chặn tự vô hiệu hoá và vô hiệu hoá Manager cuối. Quên mật khẩu đặt lại qua email; mất thiết bị xác thực thì Manager khác đặt lại 2FA. Lần đăng nhập đầu M-01: sau kiểm mật khẩu hiện QR và ô mã 6 số. M-02/M-04 mặc định chỉ hiện Talent phụ trách, có lọc xem tất cả.

**Phần còn mở/giới hạn:** Yêu cầu duyệt gửi Manager phụ trách; dự phòng khi nghỉ/bỏ sót và nơi nhận các thông báo khác vẫn chờ Adesso tại No.87/88, KS20261122 No.35. Quyền thao tác mọi Talent không đồng nghĩa gửi thông báo cho mọi Manager. FCP còn phải bổ sung màn QR.

Căn cứ: QA `Q&A!A7:J7 (No.6); Q&A!A67:J67 (No.67); Q&A!A87:J87 (No.87); Q&A!A88:J88 (No.88); Q&A!A89:J89 (No.89)`; `EV-1333` / `DEC-0017`.

### Đăng hằng ngày, tự động theo kỳ và cài đặt xác nhận

Đăng hằng ngày luôn dùng được; đăng tự động theo kỳ chỉ chạy khi bắt đầu ở T-10; hai cách dùng đồng thời, không có cài đặt chuyển độc quyền giữa hai cách. T-08 ❺ chọn xác nhận trước khi đăng hay không và áp dụng cả hai. Auto lấy chủ đề qua hội thoại, tư liệu thêm tại T-10 ❹, nhịp theo chỉ thị. AI chọn ảnh hợp chủ đề rồi tạo chữ/hashtag; không dùng thứ tự tải lên và không dùng lại cùng ảnh/video hai lần trong kỳ. Tạo bài hằng ngày trước ngày đăng, không tạo tất cả từ đầu. Chủ đề đổi qua hội thoại trong kỳ. Báo khi còn tư liệu cho 2 ngày; ngày thiếu bỏ qua, thêm tư liệu thì chạy tiếp từ hôm sau. Hết kỳ kết thúc và báo Talent đặt kỳ mới. Đổi cài đặt xác nhận giữ lịch đã có, áp cài đặt mới từ bài chưa đặt lịch. Talent chưa xác nhận tới giờ thì không đăng và báo Talent.

**Phần còn mở/giới hạn:** Mã T-08/T-10 ở đây theo YK3 được câu trả lời26/11 dẫn chiếu, không đổi mã lịch sử SD18/SD19. Auto không có Manager duyệt theo No.71/84; xác nhận Talent và duyệt Manager là hai việc khác nhau.

Căn cứ: QA `Q&A!A70:J70 (No.70); Q&A!A71:J71 (No.71); Q&A!A83:J83 (No.83)`; `EV-1336` / `DEC-0020`.

### Kiểm và sửa từ cấm

Kiểm từ cấm trước khi đặt lịch; phát hiện thì AI viết lại rồi đặt lịch. Không dùng nhánh Manager sửa, không thông báo Manager vì phát hiện này và không bắt Talent xác nhận lại sau AI sửa. Danh sách từ cấm mới chỉ áp dụng từ lần kiểm tiếp theo; bài đã kiểm và đặt lịch giữ nguyên, Manager muốn dừng thì huỷ lịch. Không tự quét lại toàn bộ lịch khi sửa danh sách.

**Phần còn mở/giới hạn:** Quy tắc26/11 thay đề nghị22/11 yêu cầu xác nhận lại và nhánh Manager sửa tại QA90/GJ19 trên đúng chủ đề. Số vòng tự sửa nếu vẫn không sạch/lỗi AI là thiết kế lỗi còn cần đội xác định; không tự đặt bảo đảm AI sửa luôn thành công.

Căn cứ: QA `Q&A!A57:J57 (No.57); Q&A!A71:J71 (No.71); Q&A!A96:J96 (No.96)`; `EV-1337` / `DEC-0021`.

### Duyệt bài và trả lại

Auto theo kỳ không có bước Manager duyệt. Với bài hằng ngày của Talent chọn không cần xác nhận, vẫn mở lịch T-16 → chi tiết T-12 rồi tick T-12 ❼ để chuyển từ đặt lịch sang chờ Manager duyệt. Duyệt xong đăng giờ đã định; trả lại có lý do, Talent sửa và gửi lại. Gửi duyệt lại là cùng một bài, giữ lịch sử; giữ giờ nếu còn kịp, quá giờ chuyển khung tiếp theo.

**Phần còn mở/giới hạn:** Không mặc định mọi bài công việc auto phải qua Manager. Fallback người nhận khi Manager vắng mặt vẫn No.87.

Căn cứ: QA `Q&A!A58:J58 (No.58); Q&A!A71:J71 (No.71); Q&A!A84:J84 (No.84)`; `EV-1338` / `DEC-0022`.

[Phiên bản nguồn, hash và phạm vi kiểm](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md).
<!-- /QA26112026 -->

<details>
<summary>Nội dung trước cập nhật26/11 — giữ để truy vết; phần mâu thuẫn đã được thay ở trên</summary>

<!-- DELIVERY24112026 -->
## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. [Báo cáo và hash](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). Chưa là baseline/AC đã duyệt.

### PR

Talent tự thêm PR vào bài; OS không tự phân loại bài công việc hoặc xác định bài cần PR. Nguồn báo đã thử nhãn video AI qua provider.

**Còn mở/giới hạn:** Không dùng nguồn này để tự xác nhận kết quả thử hoặc tuân thủ pháp lý; duyệt bài công việc vẫn do Talent yêu cầu. Căn cứ: `KS 20261122!G33:I33 (No.32)`; `EV-1322`; TR-7-7;TR-5-5.

<!-- /DELIVERY24112026 -->

# 7-7 Duyệt bài đăng

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Manager sửa và xác nhận TikTok — PROPOSAL của nguồn:** Đề nghị chỉ Talent xác nhận bài TikTok; Manager vẫn hủy lịch được; nội dung Manager sửa hoặc xác nhận thay cần Talent đồng ý lại. **Giới hạn:** Khác GJ19§12/QA No.90 về Manager sửa rồi đi tiếp; phải xét tài khoản office. Không tự xóa các quyền Manager đã nêu trong nguồn khác. Nguồn `ISS22-P PDFtrang3; ADV22 PDFtrang6`; EV `EV-1243;EV-1257`.

**Xác nhận lại bài AI sửa từ cấm — PROPOSAL của nguồn:** Đề nghị bài có từ cấm phải được Talent xem lại sau AI sửa dù đang chọn không xác nhận từng bài. UI-M20 M-11 vẫn vẽ Manager sửa rồi AI kiểm lại. **Giới hạn:** Có ba nhánh: KS K59 AI sửa/đặt lịch; báo cáo 22/11 thêm Talent xác nhận; UI M-11 Manager sửa. Không tự chọn hoặc đóng No.57/71/90/96 bằng hình minh họa. Nguồn `ISS22-P PDFtrang7; ADV22 PDFtrang7; ADV22 PDFtrang10; UI-M20 PDFtrang18`; EV `EV-1247;EV-1258;EV-1261;EV-1228`.

**Nhiều category và phân công Manager — FACT của nguồn:** M-13 cho gán nhiều category, M-19 hiện category Manager, M-10 có Manager phụ trách; M-14 nhắc ưu tiên Talent > category > toàn hệ thống. **Giới hạn:** UI vẫn thể hiện nhiều category trong khi QA No.99 hỏi lựa chọn và xử lý xung đột. Không tự chốt một category hoặc dùng category Manager làm rào cản quyền chung. Nguồn `UI-M20 PDFtrang17; UI-M20 PDFtrang20; UI-M20 PDFtrang21; UI-M20 PDFtrang22; UI-M20 PDFtrang25`; EV `EV-1227;EV-1230;EV-1231;EV-1232;EV-1235`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Cập nhật nguồn tiếp nhận23/11/2026

**FACT về nội dung nguồn; bản tác giả chưa qua G5/G8.** Phần này thay mô tả cũ bên dưới cho đúng chủ đề có căn cứ; không kế thừa màu sẵn sàng/AC cũ hoặc xác nhận thương mại.

- **Duyệt bài công việc:** Chỉ bài liên quan công việc cần Manager duyệt. Với tự động, không thêm bước duyệt để phòng dùng nhầm ảnh công việc. **Còn mở/giới hạn:** Giữ hai phạm vi riêng; không suy mọi bài công việc được tự động bỏ duyệt. No.71/84 cần phản ánh ngoại lệ đã ghi; nhận diện bài công việc và chuyển nhánh chưa đủ chi tiết. Nguồn `KS 確認事項!K74;20261120!F10;20261120!F15`; bằng chứng `EV-0968`.

- **Manager nhận yêu cầu duyệt:** Gán Manager phụ trách theo từng Talent; yêu cầu duyệt gửi người phụ trách. Mọi Manager vẫn xem dữ liệu Talent; trả bài có lý do để Talent sửa. **Còn mở/giới hạn:** Không suy mọi loại thông báo cùng người nhận. No.87/88 mở lại: người nhận thông báo chung, cách gán, chuyển phụ trách khi vô hiệu hóa và nhắc quá hạn chưa chốt. Nguồn `KS 確認事項!K77;確認事項!K93;20261120!F11`; bằng chứng `EV-0969`.

Đối chiếu/hash và khác biệt nguồn: [báo cáo23/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md).

<details>
<summary>Đặc tả trước tiếp nhận23/11 — giữ để truy vết; không dùng phần mâu thuẫn làm hành vi hiện hành</summary>


## Đối chiếu nguồn hiện hành — 20/11/2026

Duyệt bài công việc khi Talent xin duyệt; trả lại phải có lý do; chờ duyệt không sửa theoGJ19§13. Quá giờ chưa duyệt thì không đăng/hủy và báo cả hai bên.

Bật tính năng có áp mọi bài không, đích category/cá nhân và phê duyệt trên đường tự động vẫn KS 20261120 No.9,10,14.

Căn cứ: `T19:18,22,30;M19:8,9;BF19:8` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0570;EV-0574;EV-0582;EV-0593;EV-0594;EV-0620`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP06 – Phê duyệt và đăng lên mạng xã hội |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-9, chức năng 7-7; §5-3; UC-07, UC-07 前提 (tiền đề) |
| Màn hình [AG] | T-09 (ô xin duyệt), T-13 (承認待ち, 差し戻し); M-02, M-04 (danh sách chờ duyệt), M-05 (duyệt), M-10 (bật duyệt bài) |
| Tên trong mã nguồn | Post Approval |
| Mức sẵn sàng | 🔴 Đỏ – nơi nhận yêu cầu đã chốt theo nhóm hoặc quản lý phụ trách ([KS] 確認34), trả lại và quá hạn khách đồng ý giả định (確認35, 36); bộ trạng thái bài chưa có (C-01). Phần cài đặt, gửi yêu cầu, danh sách và duyệt làm được ngay |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ⚠ 確認35, 36 | ⚠ đội đề xuất | ✅ | ❌ C-01 | ✅ | ⚠ S06-01 | ⚠ đội đề xuất | ⚠ 4-3, 8-3, 7-4 |

## Mục đích

Bài công việc cần khách hàng của tài năng cho phép thì tài năng xin quản lý duyệt. Quản lý duyệt thì bài được đăng đúng giờ; trả lại thì phải ghi lý do. Đến giờ đăng mà chưa duyệt thì không đăng, báo cả hai bên (§6-9 chức năng 7-7).

## Tác nhân và quyền

- Quản lý: bật hoặc tắt duyệt bài cho từng tài năng (M-10, hoặc khi duyệt đơn ở M-03); duyệt hoặc trả lại (M-05). Mọi quản lý đều nhận yêu cầu (§3-3).
- Tài năng: chọn xin duyệt khi chấp nhận (4-3). AI không tự đoán bài công việc (§5-3).
- Tài khoản công ty: không duyệt (A2).

## Luồng chính

1. Tài năng chấp nhận bài có tích xin duyệt (4-3). Bài sang "chờ duyệt". **Chưa gửi sang Upload-Post** (S06-01).
2. Tạo thông báo 承認の依頼 (yêu cầu duyệt) cho quản lý của nhóm (カテゴリー) của tài năng hoặc quản lý phụ trách tài năng (7-4, [KS] 確認34). M-04 liệt kê bài chờ duyệt, xếp theo giờ đăng gần nhất, kèm kết quả kiểm tra từ cấm.
3. Quản lý mở M-05: ảnh, video, chú thích, mạng sẽ đăng, giờ đăng (cũng là hạn duyệt).
4. Bấm 承認する (duyệt): bài sang "đã hẹn giờ", gửi lịch sang Upload-Post (8-3). Báo tài năng 承認の結果 (kết quả duyệt).
5. Bấm 差し戻す (trả lại): bắt buộc nhập lý do. Bài sang "bị trả lại". Tài năng thấy lý do ở T-13, nhờ AI sửa (4-2) rồi chấp nhận và xin duyệt lại (4-3) (giả định 確認35).
6. Đến giờ đăng mà vẫn "chờ duyệt": bài sang "quá hạn duyệt" (không đăng). Báo tài năng và quản lý (giả định 確認36). Muốn đăng thì tài năng chấp nhận lại.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Hai quản lý cùng bấm | Người bấm trước quyết; người sau thấy "đã được xử lý bởi …" | [KS] 確認34 |
| Duyệt đúng lúc vừa quá hạn | Kiểm tra lại trạng thái trong cùng giao dịch; đã quá hạn thì báo không duyệt được | [Đề xuất nội bộ] |
| Duyệt nhưng Upload-Post hẹn giờ lỗi | Như 4-3: "hẹn giờ lỗi", thử lại, rồi báo như 8-5 | §9-3 |
| Quản lý tắt duyệt bài khi tài năng còn bài chờ | Bài đang chờ vẫn phải xử lý; chỉ áp dụng cho lần chấp nhận sau | [Đề xuất nội bộ] |
| Đăng tự động đang dừng khi duyệt | Bài sang "đã chấp nhận, chưa hẹn giờ" (B6) | B6 |
| Quản lý muốn sửa chú thích hay đổi giờ khi duyệt | Không có; chỉ duyệt hoặc trả lại | S06-10, [AG] M-05 |
| Sắp tới hạn mà chưa ai duyệt | Không thêm thông báo; M-04 tô màu bài còn dưới 2 giờ | S06-09 |

## Quy tắc và giá trị

| Quy tắc | Loại | Nguồn |
|---|---|---|
| Có duyệt hay không: cài cho từng tài năng | Chốt | §6-9, UC-07 前提 |
| Trả lại phải có lý do | Chốt | §6-9 |
| Hạn duyệt = giờ đăng; quá hạn thì không đăng | Chốt | §6-9, §5-3 |
| Quản lý của nhóm hoặc quản lý phụ trách nhận yêu cầu, người bấm trước quyết | Chốt ([KS] 確認34) | §3-3 |
| Cách gửi và khi chưa có người phụ trách | cách nào (theo nhóm hay theo quản lý phụ trách từng tài năng) và khi chưa có người phụ trách thì gửi ai: chờ Q&A No.6; AMCOLAB đề xuất lấy quản lý phụ trách từng tài năng làm cơ bản (có trong báo giá No.42, 前提条件A9) | Chưa rõ | Q&A No.6 |
| Tài khoản công ty không duyệt | Đề xuất | A2 |

## Dữ liệu [Đề xuất nội bộ]

`approval_requests`: `post_id`, `requested_at`, `deadline` (giờ đăng), `decision` (`approved`, `returned`, `expired`), `reason`, `decided_by`, `decided_at`. `talents.approval_required` (1-4). Trạng thái bài theo C-01.

## Màn hình

M-04 (danh sách: tài năng, giờ yêu cầu, giờ đăng = hạn, mạng, kết quả từ cấm, nút 確認する); M-05 (nội dung, ô lý do, 承認する, 差し戻す); M-10 (công tắc 投稿の承認を使う); T-13 (承認待ち, 差し戻し kèm lý do).

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho tài năng xin duyệt, thì quản lý của nhóm hoặc quản lý phụ trách thấy bài ở M-04 và có thông báo 承認の依頼; Upload-Post chưa có lịch.
2. Cho quản lý duyệt trước hạn, thì bài được hẹn đúng giờ đăng và tài năng nhận 承認の結果.
3. Cho trả lại không ghi lý do, thì không lưu được.
4. Cho trả lại có lý do, thì T-13 hiện 差し戻し và lý do.
5. Cho quá giờ đăng chưa duyệt, thì bài không đăng, tài năng và quản lý được báo.
6. Cho hai quản lý bấm gần như cùng lúc, thì chỉ một quyết định được lưu.

## Ngoài phạm vi của chức năng này

- AI tự đoán bài công việc (§5-3 không làm). Quản lý sửa bài hoặc đổi giờ khi duyệt (S06-10).

## Phụ thuộc

4-3, 4-2, 8-3, 7-4, 6-1, C-01 (🔴).

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認33, 34, 35, 36, 52.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S06-01 | Bài chờ duyệt chưa gửi sang Upload-Post | Không | Như đề xuất |
| S06-09 | Không thêm nhắc khi sắp tới hạn | Không | M-04 tô màu |
| S06-10 | Duyệt không sửa nội dung, không đổi giờ | Không | Như [AG] M-05 |
| A2 | Tài khoản công ty không duyệt | Không | Như A2 |
| A6 | Thông báo "quá hạn duyệt" chưa có trong 別紙A | Không | Dùng thông báo kết quả duyệt |

Câu hỏi gửi khách, danh sách kiểm chứng Upload-Post, đề xuất và kiểm tra phạm vi của cả EP06: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §3-3, §5-3, §6-9 (7-7), UC-07, UC-07 前提, 確認33–36, 52.
- [AG] trang 4 (T-09), trang 5 (T-13), trang 6 (M-04), trang 7 (M-05), trang 8 (M-10).

## Quyết định từ Q&A (bản ngày 15/11/2026)

- Q&A No.35, CR-03 (đã chốt): có trả lại kèm lý do, tài năng sửa và xin duyệt lại.
- Q&A No.58 (đang hỏi): đề xuất trong Q&A là **bài xin duyệt lại vẫn là cùng một bài**, giữ lịch sử duyệt và giữ giờ cũ nếu còn kịp. Đặc tả này và C-01 đang cho bài bị trả lại sang 取り消し và tạo bài mới. Phải thống nhất trước khi làm.
- Q&A No.6, CR-19: **làm** ([KS] 確認34): yêu cầu duyệt gửi theo nhóm hoặc theo quản lý phụ trách.


</details>

</details>
