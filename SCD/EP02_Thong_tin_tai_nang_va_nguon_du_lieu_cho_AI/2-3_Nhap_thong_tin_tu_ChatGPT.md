<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Chỉ thị AI: một bản cho mỗi Talent, không chia 「場面」; category

Bỏ cách chọn 「場面」 (tình huống: lời nhắn hằng ngày, viết bài…) ở M-16 rồi viết chỉ thị riêng cho từng tình huống. Mỗi Talent có một bản chỉ thị gộp (tính cách, định hướng, khung giờ đăng…), AIコーチ làm theo bản đó; vẫn giữ chỉ thị toàn bộ (No.149). Figma 12/03 đã bỏ 「場面」 ở M-15, M-16, M-17 (chỉ bản máy tính; SEQ 31, 50). Category (nhóm): giữ đăng ký nhóm và ô chỉ thị theo nhóm, nhưng chỉ thị toàn bộ và chỉ thị theo Talent là chính. Talent thuộc nhiều nhóm mà chỉ thị mâu thuẫn thì AI tự chọn; không có mục đặt thứ tự nhóm, không có màn xem chỉ thị cuối cùng (No.99 bổ sung 02/12, SEQ 24). Câu này thay câu trả lời 26/11 "theo thứ tự Manager đặt". Muốn nhắn chung cho mọi người trong một nhóm thì chỉ thị qua 「AIとの会話」 (M-17). FCP giải thích 04/12 (No.155): chỉ thị cho từng Talent được soạn bằng ChatGPT (gói cố định) ở phía màn quản lý, từ đó tạo file và chỉ thị đưa cho AIコーチ, nên bản dài khoảng 3 trang không phải lần nào cũng gửi nguyên sang AIコーチ; FCP ghi giải thích này vào 要件定義書.

**Phần còn mở/giới hạn:** No.99, 149, 155 vẫn Open; No.99 đang chờ アデッソ xác nhận cách mới. Giới hạn số ký tự chưa chốt (0.6版 ghi 1.000; AMCOLAB đề xuất 5.000 ở No.149 và khoảng 10.000 ở No.155). Có giữ chức năng thử, lịch sử lưu, quay về bản cũ không chưa chốt (Figma vẫn có 「前の版に戻す」 ở M-16, SEQ 67). DEC-0041 (Talent > nhóm > toàn bộ) vẫn đúng cho Talent và toàn bộ; riêng phần "giữa các nhóm" nay giao cho AI. No.155 mô tả AIコーチ chạy bằng OpenAI API, khác giả định của AI Core v2 (xem báo cáo tiếp nhận 08/12).

Căn cứ: QA `Q&A!A149:J149 (No.149); Q&A!A99:J99 (No.99); Q&A!A155:J155 (No.155); デザインFB!A25:K25 (SEQ 24); デザインFB!A31:K31 (SEQ 31); デザインFB!A45:K45 (SEQ 50)`; `EV-1388` / `DEC-0049`.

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

# 2-3 Nhập thông tin từ ChatGPT

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Ảnh chân dung và liên kết profile Adesso — PROPOSAL của nguồn:** M-21 thêm một ảnh cận mặt, trường URL profile Adesso và nút mở profile; vẫn có năm nhóm thông tin, lịch sử và chỉnh qua ChatGPT. **Giới hạn:** SD-M19 p26 chưa nêu hai đầu vào này. Chưa chốt tính bắt buộc, định dạng/quyền ảnh, nơi lưu, URL chỉ mở hay được AI đọc. Không tự fetch/crawl URL hoặc mở quyền ghi ảnh qua MCP. Nguồn `UI-M20 PDFtrang27`; EV `EV-1237`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Đối chiếu nguồn hiện hành — 20/11/2026

M-21 (SD-M19 trang 26) nhập hồ sơ, định hướng, sở thích/sở trường, mục tiêu tương lai, giọng văn; có lưu/hủy/lịch sử. Xem/sửa được từ quản trị và ChatGPT, không sửa trực tiếp tệp hồ sơ ngoài hệ thống.

Năm mục là danh sách dự kiến tại KS 20261120 No.39, chưa có trả lời; trường bắt buộc để AI chạy còn No.54. Không hỏi lại màn nhập có tồn tại không.

Căn cứ: `M19:11,26;BF19:18` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0596;EV-0611;EV-0630`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP02 – Thông tin tài năng và nguồn dữ liệu cho AI |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-4, chức năng 2-3; UC-01 前提, UC-02, UC-02 前提; §7-1, §7-5; §8 |
| Màn hình [AG] | Không có màn trong hệ thống. Thao tác trên ChatGPT; kết quả xem ở M-07 |
| Tên trong mã nguồn | ChatGPT-based Info Registration |
| Mức sẵn sàng | 🟡 Vàng – hướng đã đổi (02/12/2026): ChatGPT ghi qua cổng MCP vào Postgres. Còn kiểm chứng OAuth trên gói ChatGPT của khách (S02-01, VT-08) |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ⚠ phụ thuộc phương án | ⚠ | ✅ | ⚠ S02-04 | ✅ không cần màn | ❌ S02-01 | ⚠ đội đề xuất | ⚠ 2-2 |

## Mục đích

Quản lý trò chuyện với ChatGPT để nhập và sửa thông tin tài năng (hồ sơ, định hướng, sở thích, sở trường, mục tiêu tương lai). Nội dung được ghi vào file trong thư mục của tài năng. Trước khi ghi, ChatGPT cho quản lý thấy sẽ ghi gì cho tài năng nào, quản lý xác nhận rồi mới ghi (§6-4 chức năng 2-3).

## Tác nhân và quyền

- Quản lý: trò chuyện trên ChatGPT, xác nhận trước khi ghi.
- Tài năng: không sửa được thông tin của mình (UC-02 前提).

## Vấn đề kỹ thuật chính

[YK2] tả cách làm là "mỗi tài năng một dự án ChatGPT, gắn với thư mục OneDrive của tài năng" (UC-01 前提, UC-02 前提). Theo hiểu biết của đội, kết nối OneDrive có sẵn của ChatGPT chỉ để **đọc và tìm**. Muốn ChatGPT **ghi** vào file thì ChatGPT phải gọi một API do hệ thống cung cấp. Ba phương án:

| Phương án | Cách làm | Ưu | Nhược |
|---|---|---|---|
| **A (đề xuất)** | Một connector **MCP** dùng chung trên ChatGPT gọi API ghi của hệ thống (dự phòng: GPT tùy chỉnh có Action). Quản lý gọi tên tài năng trong hội thoại | Không phải tạo dự án cho từng tài năng; biết quản lý nào ghi; kiểm soát định dạng | Phải xem gói ChatGPT của khách có cho dùng không. Khác với cách tả trong UC-01 前提 |
| B | Mỗi tài năng một dự án ChatGPT như [YK2], cộng thêm công cụ ghi của A | Đúng như [YK2] | Thêm việc tạo dự án cho mỗi tài năng (100–1.000 người) mà không có lợi gì thêm |
| C (dự phòng) | ChatGPT chỉ soạn nội dung theo mẫu; quản lý tự dán vào file trên OneDrive | Không cần tích hợp | Dễ sai định dạng; không ai xác nhận "tài năng nào" |

**Căn cứ MCP:** 御見積書 (bản báo giá) 前提条件A4 「マネージャーはChatGPT(MCP)経由でAIを調整」, trích ở file Q&A câu số 45. Theo [YK2] §1, báo giá đứng trên [YK2] khi mâu thuẫn, nên MCP có căn cứ hợp đồng; câu 45 chưa có trả lời về phạm vi chính xác. Thiết kế máy chủ MCP đề xuất ở [bộ đặc tả ChatGPT → MCP](../../agent_spec/chatgpt-mcp-spec/README.md); chưa triển khai/kiểm chứng và không thay các quyết định còn chờ khách.

Cả ba đều là cách làm của 2-3, không thêm chức năng, nên đều **trong phạm vi**. Phương án A đổi tiền đề của UC-01 nên cần khách đồng ý (S02-01). Câu này chi tiết hóa câu C4 ở file 15.

## Luồng chính (phương án A)

1. Quản lý mở công cụ AI育成OS trên ChatGPT, đăng nhập bằng tài khoản quản lý của hệ thống (OAuth) ở lần đầu.
2. Quản lý nói tên tài năng và nội dung, ví dụ "タレントAの趣味にダンスを追加".
3. ChatGPT gọi API tìm tài năng theo tên. Nhiều người trùng tên thì hỏi lại quản lý.
4. ChatGPT gọi API "xem trước": hệ thống trả về đoạn hồ sơ trước và sau khi sửa, theo đúng mẫu (S02-04).
5. ChatGPT cho quản lý thấy: tài năng nào, mục nào, nội dung trước và sau. Quản lý xác nhận.
6. ChatGPT gọi API "ghi". Hệ thống ghi vào `プロフィール.md`, ghi nhật ký thao tác: quản lý, tài năng, mục, thời điểm (C-03).
7. Sáng hôm sau, AIコーチ dùng nội dung mới (2-1). M-07 hiện ngay khi mở.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Quản lý chưa xác nhận mà ChatGPT gọi "ghi" | API ghi đòi proposal còn hạn và approval người dùng được BE xác minh, gắn đúng Manager/client/Talent/nội dung/eTag. Mã xem trước hoặc `confirmed:true` từ mô hình không phải bằng chứng xác nhận. UX xác nhận độc lập còn cần thống nhất với khách | [Đề xuất nội bộ], §6-4 (xác nhận trước khi ghi) |
| File bị sửa bởi người khác giữa bước 4 và 6 | So sánh phiên bản file (eTag). Khác thì báo và làm lại bước 4 | [Đề xuất nội bộ] |
| Tên tài năng không tìm thấy hoặc trùng | Trả danh sách gợi ý, không ghi | [Đề xuất nội bộ] |
| Tài năng chưa có thư mục (2-2 chưa xong) | Từ chối, báo "chưa có thư mục" | UC-01 前提 |
| Nội dung không thuộc mục nào của mẫu | Ghi vào mục 個別の指示 (chỉ dẫn riêng) hoặc hỏi lại quản lý | [Đề xuất nội bộ] |
| Microsoft Graph lỗi | Báo lỗi trong ChatGPT, không ghi một phần | §9-3 |

## Quy tắc và giá trị

| Quy tắc | Nguồn |
|---|---|
| Phải cho quản lý thấy tài năng nào, nội dung gì trước khi ghi | §6-4 chức năng 2-3 |
| Thêm và sửa cũng làm theo cách này | §6-4 chức năng 2-3 |
| Chỉ quản lý được sửa; tài năng không sửa trong ứng dụng | UC-02 前提 |
| Chưa có hồ sơ thì AIコーチ không đưa bản nháp | UC-01 前提 |

## Dữ liệu

`プロフィール.md` có các mục cố định (mẫu do đội đưa, S02-04): `## プロフィール`, `## 方向性`, `## 趣味・特技`, `## 将来の目標`, `## チャレンジ`, `## 日付` (sinh nhật, ngày kỷ niệm, lịch diễn, §7-5), `## 個別の指示`. M-07 đọc theo các mục này.

## Màn hình

Không có màn trong hệ thống. Quản lý xem kết quả ở M-07.

## Tích hợp

- **ChatGPT:** connector MCP (theo báo giá); dự phòng GPT tùy chỉnh có Action. Gói ChatGPT của khách có cho connector MCP tự làm ghi dữ liệu không thì phải kiểm chứng (S02-01).
- **API của hệ thống:** `tìm tài năng`, `đọc hồ sơ`, `xem trước`, `ghi`. Xác thực bằng OAuth với tài khoản quản lý, để biết ai ghi và để quản lý bị vô hiệu hóa (1-6) không ghi được nữa.
- **Microsoft Graph:** ghi file có kiểm tra phiên bản.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho quản lý nói "thêm ダンス vào sở thích của タレントA", thì ChatGPT hiện nội dung trước và sau, và chỉ ghi sau khi quản lý xác nhận.
2. Cho API ghi được gọi mà không có mã xem trước, thì bị từ chối.
3. Cho hai tài năng trùng tên, thì ChatGPT hỏi lại, không tự chọn.
4. Cho quản lý đã bị vô hiệu hóa, khi dùng công cụ, thì không ghi được.
5. Cho một lần ghi thành công, thì M-07 hiện nội dung mới và nhật ký thao tác có một dòng.

## Ngoài phạm vi của chức năng này

- Màn sửa hồ sơ trong màn hình quản trị: M-07 chỉ để xem ([AG] M-07 ghi "この画面では書き換えません").
- Màn chỉ thị cho AI theo nhóm (M-14, M-15): chờ 確認6–8, chưa thuộc chức năng nào.

## Phụ thuộc

- 2-2 (thư mục và file mẫu). 1-6 (tài khoản quản lý để xác thực).

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認5 (チャレンジ, tức thử thách, do ai nhập), 確認6–8 (màn chỉ thị cho AI).

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S02-01 | Dùng phương án A (một công cụ chung) thay cho dự án riêng từng tài năng; gói ChatGPT có cho dùng không | Có | Viết API của hệ thống trước; phần ChatGPT làm sau khi kiểm chứng |
| S02-04 | Mẫu file hồ sơ | Không | Như mục Dữ liệu |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP02: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §6-4 (2-3), §7-1, §7-5, §8 (ChatGPT, khoảng 5 người dùng), UC-01 前提, UC-02 前提, 確認5–8.
- [AG] trang 7 (M-07). [File 15](../../Phan_tich/15_Cau_hoi_lam_ro_luong.xlsx) C4. [File 11](../../Phan_tich/11_Edge_case_va_rui_ro.md) rủi ro T2.

</details>
