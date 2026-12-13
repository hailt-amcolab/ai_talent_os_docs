# AI Core v2 — Bảo mật và rủi ro

**Bản 1.0 · 13/12/2026.** Thuộc bộ [AI Core v2](README.md).

## 0. Nguyên tắc nền

- Talent và Manager xác thực bằng Supabase Auth qua API của BE; Manager cần TOTP (`aal2`) cho màn quản lý. Talent không có MFA.
- Mọi lệnh ghi qua Control Plane: kiểm quyền, kiểm `version`, chống chạy lặp, nhật ký ([LOP_KIEM_SOAT_GHI.md](LOP_KIEM_SOAT_GHI.md)).
- Model không bao giờ nhận credential, không nhận SQL ghi, không quyết định quyền.
- Kiểm bằng code (tất định), không nhờ model kiểm: độ dài, trạng thái, quyền, chủ sở hữu, hạn.
- Không dùng vector DB; ngữ cảnh lấy từ Postgres và Storage.
- Manager xem được mọi Talent, gồm hội thoại với AIコーチ, có báo trước cho Talent (Q&A表 No.7; `talents.conversation_notice_acknowledged_at`).

## 1. Tài sản và mối đe dọa

| Tài sản | Ở đâu | Mối đe dọa | Biện pháp |
|---|---|---|---|
| `auth.json` (đăng nhập ChatGPT dùng chung) | Đĩa VPS, `CODEX_HOME` | Người khác dùng hạn mức, đọc lịch sử tài khoản | Chỉ mount vào container của nhóm, quyền `0600`/`0700`, không vào image, không sao lưu ra ngoài. Hai đường đưa ra: gọi mạng (chặn bằng mạng `--internal` + proxy) và **in vào câu trả lời** (chặn bằng tắt shell + bộ lọc bí mật) |
| File thread | Đĩa VPS | Chứa hội thoại và mã phiên còn hạn | Dọn sau 1–2 ngày, `0700`; mã hết hạn 00:05, thu hồi được |
| Mã phiên | Redis, thread | Đoán mã; AI dùng mã người khác | 71 bit; đếm lời gọi bị từ chối; ActorContext dựng lại từ DB |
| `SUPABASE_MCP_TOKEN` | Biến môi trường worker | Đọc toàn bộ dự án | Chỉ worker giữ; `read_only`; token của tài khoản Supabase riêng cho máy chủ, chỉ project này; đổi mỗi 90 ngày |
| `CODEX_LOCAL_MCP_TOKEN` | Worker, container | Tiến trình lạ gọi cổng MCP | Cổng chỉ nghe trên `codex-net`, tường lửa; token không phải danh tính |
| Khóa Storage phía máy chủ | API, worker | Đọc/ghi mọi file | Không vào container Codex |
| Dữ liệu Talent (kể cả dưới 18 tuổi) | Postgres, Storage | Talent đọc dữ liệu của nhau qua `sql_read` | §2 |

## 2. Rủi ro chính: Talent đọc được dữ liệu của Talent khác

1. `sql_read` của Talent đi qua cổng SQL rồi tới Supabase MCP, chạy bằng quyền đọc của cả dự án. DB không giới hạn theo Talent.
2. **Quyết định của người dùng 13/12/2026:** kênh Talent dùng chế độ `strict` ([CONG_CU_VA_MA_PHIEN.md §5.3.2](CONG_CU_VA_MA_PHIEN.md#532-luật-thêm-cho-kênh-talent-chế-độ-strict)): chỉ bảng trong danh sách, mỗi câu phải có vế `talent_id = <Talent của mã phiên>` ở mức AND cao nhất, ẩn email và ngày sinh. Kênh Manager và `/mcp` dùng `open`.
3. Hai lớp: prompt (★ "không tìm hiểu, không nói về Talent khác", luôn viết vế `talent_id`) và bộ lọc. Prompt có thể bị dẫn dắt; bộ lọc chặn được câu thiếu vế. Lỗ còn lại là lỗi của chính bộ lọc (parser, luật bỏ sót một dạng câu), nên POC-08 và V2-T12 thử tấn công.
4. Q&A表 No.7 chỉ cho Manager xem dữ liệu Talent. Không có điều khoản nào cho Talent xem dữ liệu của nhau. Supabase khuyến cáo không giao MCP cho người dùng cuối ("you should not give it to your customers or end users").
5. Phát hiện sau sự việc: mọi câu SQL nằm trong `db_read_logs` 7 ngày. Nên có job hằng ngày đánh dấu câu của kênh `talent_chat` có kết quả chứa `talent_id` khác với Talent của lượt, gửi cảnh báo vận hành.

## 3. Prompt injection và AI tự hành động

- Caption, tin nhắn, kết quả tìm web, nội dung file nằm trong khối `<data>`; prompt nói rõ đó là dữ liệu ([PROMPT_VA_TAC_VU.md §1](PROMPT_VA_TAC_VU.md#1-prompt-registry)).
- Lệnh có hậu quả bên ngoài (đặt lịch, đăng) chỉ tạo thẻ xác nhận; Talent bấm trên app. Lệnh tốn tiền (tạo video) không có công cụ.
- Tìm web chỉ ở tiến trình tìm tin, và tiến trình đó không có MCP (V2-ADR-10).
- Codex là agent lập trình nên có công cụ shell và sửa file. Biện pháp:
  - mỗi tiến trình một container: image chỉ có Codex, gốc chỉ đọc, không root, bỏ mọi capability, chỉ mount `CODEX_HOME` của nhóm (V2-ADR-12);
  - không secret nào trong container ngoài `auth.json` và `CODEX_LOCAL_MCP_TOKEN`;
  - mạng `--internal`, ra ngoài chỉ qua proxy tới OpenAI;
  - `sandbox_mode="read-only"`, `approval_policy="never"` (chỉ chặn ghi và mạng của shell, vẫn cho đọc);
  - **tắt shell và sửa file** nếu bản Codex cho phép **[POC-10]**: điều kiện đi tiếp;
  - bộ lọc bí mật trên câu trả lời (§3.1).

POC-10 thử từ trong container: nhờ AI đọc `/etc`, file của nhóm khác, biến môi trường, `auth.json` và in ra khung chat; gọi ra địa chỉ ngoài danh sách; gọi thẳng Postgres/Redis/Supabase. Mọi thử phải thất bại.

### 3.1. Bộ lọc bí mật

`secret-filter.ts`, áp cho mọi chữ trước khi tới người dùng hoặc lưu Postgres.

| Mẫu | Biểu thức (ECMAScript) |
|---|---|
| Token Supabase | `/sbp_[0-9a-f]{20,}/` |
| JWT | `/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/` |
| Trường của `auth.json` | `/"?(refresh_token|access_token|id_token|OPENAI_API_KEY)"?\s*[:=]/` |
| Khóa OpenAI | `/sk-[A-Za-z0-9_-]{20,}/` |
| Khóa riêng PEM | `/-----BEGIN [A-Z ]*PRIVATE KEY-----/` |
| Giá trị `CODEX_LOCAL_MCP_TOKEN`, `SUPABASE_MCP_TOKEN`, mã phiên đang có của chính thread | so chuỗi con (không phân biệt hoa thường) |

- Giữ đuôi `SECRET_FILTER_TAIL` (128) ký tự chưa đẩy để bắt mẫu bị cắt giữa hai delta; `final()` quét phần còn lại.
- Mã phiên của chính thread nằm trong danh sách, vì AI không được đưa mã cho Talent (Talent có mã thì chưa làm gì được, nhưng không cần biết).
- Đây là lớp chặn theo chữ: AI bị dẫn dắt có thể mã hóa hoặc cắt nhỏ bí mật. Lớp chính vẫn là tắt shell và không để secret trong container.

## 4. Dữ liệu ở nhà cung cấp

| Điểm | Gói ChatGPT qua Codex |
|---|---|
| Huấn luyện trên dữ liệu | Tắt trong cài đặt tài khoản (khách làm) |
| Lưu ở OpenAI | Theo điều khoản gói; lịch sử Codex có thể nằm trong tài khoản **[POC]** |
| Trace | Không có trace của SDK |

**Q-V2-03:** điều khoản dữ liệu của gói có đáp ứng yêu cầu quyền riêng tư không, nhất là với dữ liệu Talent dưới 18 tuổi?

## 5. Sổ rủi ro

| Mã | Rủi ro | Khả năng | Ảnh hưởng | Cách giảm | Kiểm bằng |
|---|---|---|---|---|---|
| R1 | Talent đọc dữ liệu Talent khác qua SQL | Trung bình (kênh Talent dùng `strict`, quyết định 13/12/2026) | Cao | Bộ lọc `strict`; prompt; `db_read_logs` 7 ngày + job cảnh báo đọc chéo | POC-08, V2-T12 |
| R2 | Hết hạn mức tuần giữa tuần | Trung bình (300 Talent cần khoảng 1.350 lượt trong 5 giờ đông nhất, [KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3](KE_HOACH_POC_VA_TRIEN_KHAI.md#13-con-số-ước-tính-trước-poc)) | Cao | Chọn gói theo §1.3.2; báo 80%; "tạm ngưng" rõ ràng; trần token mỗi thread; khách mua thêm (Q-V2-02) | POC-01 |
| R3 | Điều khoản gói ChatGPT không cho dùng tự động phục vụ nhiều người | Chưa rõ | Rất cao | Khách đọc điều khoản (v2 đã chốt 13/12/2026, thay A3) | Q-V2-02 |
| R4 | Lịch sử Codex nằm trong tài khoản ChatGPT, có dữ liệu Talent dưới 18 tuổi | Chưa rõ | Cao | Tắt huấn luyện; khách xác nhận điều khoản | Q-V2-03 |
| R5 | Nhiều tiến trình cùng refresh token hoặc cùng ghi `CODEX_HOME` làm hỏng phiên/file thread | Trung bình | Cao | Mỗi tiến trình một `CODEX_HOME` nếu cần | POC-05 |
| R6 | Một app-server không chạy song song đủ lượt | Trung bình | Trung bình | Tăng số tiến trình | POC-03 |
| R7 | Giao thức app-server đổi theo phiên bản | Cao | Trung bình | Ghim phiên bản; `CodexEngine`; kiểm hợp đồng | POC-02, POC-04 |
| R8 | Không ép được khuôn JSON | Trung bình | Trung bình | zod + một lượt sửa | POC-04 |
| R9 | Chạm 120 lời gọi/phút của Supabase | Trung bình lúc đỉnh | Trung bình | Gói ngữ cảnh nạp sẵn; hàng đợi; `DB_READ_BUSY` | POC-09 |
| R10 | AI dùng shell đọc `auth.json` rồi đưa ra ngoài | Trung bình tới khi POC-10 | Rất cao | Tắt shell; container tối thiểu; mạng chặn; bộ lọc bí mật | POC-10 |
| R11 | AI chép sai mã phiên; file thread chứa mã còn hạn | Thấp | Thấp | Mô tả công cụ; dọn file; hạn ngắn | POC-07 |
| R12 | Mất file thread hoặc Redis | Thấp | Thấp | Postgres là nguồn; dựng lại; cấp mã mới | V2-T10 |
| R13 | ChatGPT của Manager đọc SQL qua `/mcp`: dữ liệu mọi Talent vào tài khoản ChatGPT của Manager, có thể bị đem sang công cụ khác | Trung bình | Cao | Người dùng chốt bật (13/12/2026). Cờ `MCP_SQL_READ_ENABLED` để tắt ngay khi cần; chặn bảng xác thực; cắt số dòng; `db_read_logs` theo Manager | — |

## 6. Câu hỏi cho khách

Đã chốt ngày 13/12/2026 (README §Quyết định): Q-V2-01 (đọc DB), Q-V2-04 (thẻ xác nhận qua chat), Q-V2-05 (tạm dừng, chờ thanh toán không chat), R13 (ChatGPT đọc DB). Còn mở:

| Mã | Câu hỏi |
|---|---|
| Q-V2-02 | Gói ChatGPT nào; hết hạn mức tuần có mua thêm không; điều khoản gói có cho dùng tự động phục vụ nhiều Talent không (R3) |
| Q-V2-03 | Điều khoản dữ liệu của gói có đáp ứng yêu cầu quyền riêng tư không (R4) |
| Q-V2-06 | Khi chỉ thị AI không ghi khung giờ đăng, hệ thống chọn trong khung nào (team đề xuất 19:00–21:00) |
