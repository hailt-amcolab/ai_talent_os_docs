<!-- QA08122026 -->
## Nội dung hiện hành theo Q&A — 08/12/2026

Áp dụng file Q&A nhận ngày 08/12/2026 (ghi họp với アデッソ 02/12, họp định kỳ 04/12, sheet デザインFB (phản hồi thiết kế) đến 06/12) theo yêu cầu cập nhật tài liệu của người dùng. Đây là FACT về phản hồi nguồn, không phải phê duyệt thiết kế, thương mại hay G7/G8. Các câu No.148–162 đều còn Open trên cột Status; nội dung họp do AMCOLAB ghi, chưa có văn bản của khách. Khối 02/12 và 26/11 bên dưới vẫn hiệu lực ở chủ đề không bị thay.

### Chỉ thị AI: một bản cho mỗi Talent, không chia 「場面」; category

Bỏ cách chọn 「場面」 (tình huống: lời nhắn hằng ngày, viết bài…) ở M-16 rồi viết chỉ thị riêng cho từng tình huống. Mỗi Talent có một bản chỉ thị gộp (tính cách, định hướng, khung giờ đăng…), AIコーチ làm theo bản đó; vẫn giữ chỉ thị toàn bộ (No.149). Figma 12/03 đã bỏ 「場面」 ở M-15, M-16, M-17 (chỉ bản máy tính; SEQ 31, 50). Category (nhóm): giữ đăng ký nhóm và ô chỉ thị theo nhóm, nhưng chỉ thị toàn bộ và chỉ thị theo Talent là chính. Talent thuộc nhiều nhóm mà chỉ thị mâu thuẫn thì AI tự chọn; không có mục đặt thứ tự nhóm, không có màn xem chỉ thị cuối cùng (No.99 bổ sung 02/12, SEQ 24). Câu này thay câu trả lời 26/11 "theo thứ tự Manager đặt". Muốn nhắn chung cho mọi người trong một nhóm thì chỉ thị qua 「AIとの会話」 (M-17). FCP giải thích 04/12 (No.155): chỉ thị cho từng Talent được soạn bằng ChatGPT (gói cố định) ở phía màn quản lý, từ đó tạo file và chỉ thị đưa cho AIコーチ, nên bản dài khoảng 3 trang không phải lần nào cũng gửi nguyên sang AIコーチ; FCP ghi giải thích này vào 要件定義書.

**Phần còn mở/giới hạn:** No.99, 149, 155 vẫn Open; No.99 đang chờ アデッソ xác nhận cách mới. Giới hạn số ký tự chưa chốt (0.6版 ghi 1.000; AMCOLAB đề xuất 5.000 ở No.149 và khoảng 10.000 ở No.155). Có giữ chức năng thử, lịch sử lưu, quay về bản cũ không chưa chốt (Figma vẫn có 「前の版に戻す」 ở M-16, SEQ 67). DEC-0041 (Talent > nhóm > toàn bộ) vẫn đúng cho Talent và toàn bộ; riêng phần "giữa các nhóm" nay giao cho AI. No.155 mô tả AIコーチ chạy bằng OpenAI API, khác giả định của AI Core v2 (xem báo cáo tiếp nhận 08/12).

Căn cứ: QA `Q&A!A149:J149 (No.149); Q&A!A99:J99 (No.99); Q&A!A155:J155 (No.155); デザインFB!A25:K25 (SEQ 24); デザインFB!A31:K31 (SEQ 31); デザインFB!A45:K45 (SEQ 50)`; `EV-1388` / `DEC-0049`.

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

<!-- DELIVERY24112026 -->
> **30/11/2026: OneDrive đã bỏ hẳn** (quyết định người dùng, căn cứ QA No.101; khách chốt 02/12/2026). Mọi chỗ nhắc OneDrive trong file này hết hiệu lực: hồ sơ, chỉ thị, kiến thức, mục tiêu, số liệu chỉ ở Postgres; ảnh, video ở Supabase Storage. [YK2] còn ghi OneDrive, cần báo khách.

## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. [Báo cáo và hash](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). Chưa là baseline/AC đã duyệt.

### AI agent và dữ liệu

G/H ghi xác nhận24/11: AI Coach là agent đọc/ghi Supabase; nhận chỉ thị, khen, đề xuất và ghi tiến độ Challenge, nhập chỉ thị qua hội thoại M-17 trong phạm vi; dữ liệu trong DB có backup; Adesso trả token và chỉnh prompt; không bảo đảm phán đoán đúng. J101 là phân vai NỘI BỘ25/11: OS nhập dữ liệu dịch vụ ngoài; agent quyết định giờ rồi ghi lịch để OS thực thi.

**Còn mở/giới hạn:** YK3 §2-5/3-3/3-8/AC chưa đồng bộ. Không suy agent được SQL tùy ý hoặc bỏ kiểm quyền. Byte ảnh/video chốt lưu ở Supabase Storage private (quyết định người dùng 30/11/2026, trong phạm vi QA No.8 cho phép); Không có OneDrive: hồ sơ, chỉ thị, số liệu nằm trong Postgres. Căn cứ: `QA Q&A!G101:J101 (No.101)`; `EV-1311`; QA No.101;TR-2-1;TR-2-2;TR-2-3;TR-2-4;TR-3-1;TR-3-2;TR-3-5;TR-8-8.

<!-- /DELIVERY24112026 -->

# 3-1 Hiểu tài năng và thuật toán

## Đợt23112026 — đề nghị và điểm cần đối chiếu

**Không tự thay quyết định20/11 bằng đề nghị/hình minh họa mới.** Các mục dưới ghi nội dung nguồn mới và phần còn mở; chưa là AC hoặc phạm vi được phê duyệt.

**Chống giống nhau và phân tích chéo Talent — PROPOSAL của nguồn:** Đề nghị cá nhân hóa giọng/chủ đề và so nội dung/ý tưởng video của 200 Talent trước khi đăng, đề xuất khác khi giống nhau. **Giới hạn:** Cá nhân hóa đã có hướng; so chéo 200 người là phần dữ liệu/chi phí khác, không bảo đảm bằng một prompt. Không đưa dữ liệu Talent khác vào hội thoại/output hoặc tự nới quyền truy cập. Nguồn `ISS22-P PDFtrang5; ADV22 PDFtrang3; ADV22 PDFtrang11`; EV `EV-1245;EV-1254;EV-1262`.

[Đối chiếu và phân tuyến](../../docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md).


## Đối chiếu nguồn hiện hành — 20/11/2026

Chỉ thị toàn bộ/category/Talent, ưu tiên Talent > category > toàn bộ; mọi trường hợp vẫn kiểm từ cấm. Có thử trên Talent, lưu, lịch sử và quay một phiên bản; sửa qua quản trị hoặc ChatGPT.

Nhiều category xung đột và hiệu lực thay chỉ thị với bài đã tạo vẫn cần phương án đội.

Căn cứ: `M19:19,20,27;BF19:18` (T19=SD-T19, M19=SD-M19; số sau dấu hai chấm là trang PDF thực tế; KS là sheet/mục). Bằng chứng: `EV-0604;EV-0605;EV-0612;EV-0630`. Nội dung mới là mô tả/đề xuất nguồn trong phạm vi nêu trên, chỉ DEC-0001 là quyết định trực tiếp của người dùng. Các mã màn gắn [AG] và các mục nguồn bên dưới giữ để tra lịch sử; chưa có G5/G8 cho bản sửa.

| Mục | Giá trị |
|---|---|
| Module | EP03 – Huấn luyện viên AI |
| 優先順位 (ưu tiên) | 高 (cao) |
| Mục [YK2] | §6-5, chức năng 3-1; §5-5; §7-5; UC-02 前提 (tiền đề) |
| Màn hình [AG] | Không có màn riêng |
| Tên trong mã nguồn | Talent & Algorithm Understanding |
| Mức sẵn sàng | 🟡 Vàng – giao agent được. Nơi đặt chỉ thị giọng văn là đề xuất (S03-01) |

## Đánh giá

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|
| ✅ | ✅ | ⚠ đội đề xuất | ⚠ giới hạn độ dài là tham số | ⚠ đội đề xuất | ✅ không cần màn | ✅ OpenAI | ⚠ đội đề xuất | ⚠ 2-1 |

## Mục đích

Mỗi lần AIコーチ nhắn tin hoặc tạo bản nháp đều dùng đủ ngữ cảnh: thông tin tài năng, mục tiêu, kiến thức nghề, chỉ dẫn thuật toán, hội thoại trước đó, kết quả. Nếu アデッソ có chỉ dẫn thì chỉ dẫn đó được ưu tiên hơn gợi ý của AI (§6-5 chức năng 3-1).

## Tác nhân

Hệ thống (phần ghép ngữ cảnh, dùng chung cho 3-4, 3-6, 3-8, 3-9, 4-1, 4-2).

## Luồng chính

Ghép lời nhắc (prompt) gửi OpenAI theo thứ tự ưu tiên từ cao xuống thấp:

1. **Quy tắc cố định của hệ thống:** giới hạn chủ đề và cách xử lý chuyện nghiêm trọng (3-3), không dùng thông tin của tài năng khác (1-5).
2. **Chỉ dẫn của アデッソ:** `共通/ノウハウ.md`, `共通/アルゴリズム対策.md`, chỉ thị giọng văn `共通/AIへの指示.md` (S03-01). Ghi rõ trong lời nhắc: "chỉ dẫn này ưu tiên hơn ý của AI".
3. **Riêng tài năng:** `プロフィール.md` (kể cả mục `個別の指示`), `目標.md`.
4. **Điều AI đã học:** `AIメモ.md` (3-2).
5. **Kết quả:** tóm tắt kết quả gần đây do hệ thống tính (8-7).
6. **Hội thoại gần đây:** các tin nhắn gần nhất trong giới hạn độ dài.

Nội dung 2–4 lấy từ bản đọc buổi sáng (2-1). Trong ngày không đọc lại hồ sơ từ kho cho mỗi tin nhắn.

## Luồng lỗi và trường hợp biên

| Tình huống | Xử lý | Nguồn |
|---|---|---|
| Tổng ngữ cảnh vượt giới hạn | Cắt theo thứ tự ngược: bớt hội thoại cũ trước, rồi kết quả, rồi `AIメモ.md`. Không bao giờ cắt phần 1 và 2 | [Đề xuất nội bộ] |
| Chưa có hồ sơ | Không tạo bản nháp (UC-01 前提). Vẫn trả lời hội thoại ở mức chung | UC-01 前提; [Đề xuất nội bộ] |
| Chỉ dẫn của アデッソ mâu thuẫn với hồ sơ tài năng | `個別の指示` của tài năng ưu tiên hơn chỉ dẫn chung | UC-02 前提 ("特定のタレントだけに伝えたい内容は…書き足します") |

## Quy tắc và giá trị

| Quy tắc | Giá trị | Loại | Nguồn |
|---|---|---|---|
| Chỉ dẫn của アデッソ ưu tiên hơn gợi ý của AI | — | Chốt | §6-5 |
| Giọng văn do chỉ thị cho AI quyết | — | Chốt | §5-5, §7-5 |
| Số tin nhắn hội thoại đưa vào | 30 tin gần nhất | Tham số [Đề xuất nội bộ] | — |
| Mô hình OpenAI | Đội chọn khi thiết kế | Tham số | §8 |

## Dữ liệu

Chỉ đọc: `talent_context_snapshots` (2-1), hội thoại (3-4), tóm tắt kết quả (8-7).

## Tích hợp

OpenAI: tắt việc dùng dữ liệu để huấn luyện (§8, §10-2). Mỗi lần gọi chỉ đưa dữ liệu của một tài năng.

## Tiêu chí chấp nhận [Đề xuất nội bộ]

1. Cho `共通/ノウハウ.md` ghi "thứ Hai đăng về luyện tập", thì chủ đề gợi ý thứ Hai có ít nhất một chủ đề về luyện tập.
2. Cho `AIへの指示.md` ghi "dùng giọng thân mật", thì tin nhắn dùng giọng thân mật.
3. Cho ngữ cảnh vượt giới hạn, thì phần chỉ dẫn của アデッソ vẫn còn nguyên trong lời nhắc.
4. Cho lời nhắc của tài năng A, thì không chứa nội dung từ thư mục của tài năng khác.

## Ngoài phạm vi của chức năng này

- Màn chỉ thị cho AI theo nhóm (M-14, M-15): chờ 確認6–8.

## Phụ thuộc

2-1 (bản đọc buổi sáng). 8-7 (kết quả, dùng dữ liệu giả tới khi có).

## Câu hỏi mở

Các 確認 liên quan (trạng thái theo bảng xác nhận 17/11/2026, `Phan_tich/21`): 確認6–8.

| Mã | Nội dung | Chặn? | Giả định tạm dùng |
|---|---|---|---|
| S03-01 | Chỉ thị giọng văn đặt ở `共通/AIへの指示.md` và mục `個別の指示`; quản lý viết qua ChatGPT (MCP) theo báo giá, Q&A câu 45 | Không | Như đề xuất |

Câu hỏi gửi khách, đề xuất và kiểm tra phạm vi của cả EP03: [00_Cau_hoi_cho_khach.md](00_Cau_hoi_cho_khach.md).

## Nguồn

- [YK2] §5-5, §6-5 (3-1), §7-5, §8, §10-2, UC-01 前提, UC-02 前提.
