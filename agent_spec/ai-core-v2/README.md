# AI Core v2: huấn luyện viên AI chạy bằng Codex

**Bản 1.0 · 13/12/2026 · Trạng thái: đặc tả để lập trình. Chưa có code, chưa POC.**

AI Core v2 là phần AI của AI育成OS (hệ điều hành đào tạo tài năng bằng AI): AIコーチ (huấn luyện viên AI) của từng Talent, trợ lý AI của Manager ở màn M-17, và các tác vụ AI chạy nền. Mọi lượt AI chạy trên **Codex app-server** cài trên VPS, đăng nhập bằng **một tài khoản ChatGPT dùng chung** của khách. Không dùng OpenAI API key.

## Bộ tài liệu này đứng một mình

Agent lập trình chỉ nhận ba bộ tài liệu:

| Bộ | Dùng để |
|---|---|
| `agent_spec/ai-core-v2/` (bộ này) | Toàn bộ hành vi, hợp đồng, luồng, kiểm thử của AI Core v2 |
| `database-design/` | Thiết kế bảng: `12_schema_hoan_chinh.md` (nguồn duy nhất cho bảng), `05_data_dictionary.md` (bảng đã có trong DB thật), `QUY_TAC_THIET_KE_DB.md` (quy tắc bắt buộc) |
| `agent_spec/chatgpt-mcp-spec/` | Máy chủ MCP `/mcp` cho ChatGPT của Manager (OAuth, công cụ, lỗi). Bộ này chỉ quy định phần lõi dùng chung với `/mcp` (công cụ đọc, `sql_read`) |

Không có code mẫu. Mọi thứ agent cần để viết code nằm trong ba bộ trên. Chỗ nào bộ này nói "đã có trong repo đích" thì chỉ là gợi ý dùng lại; nếu repo đích chưa có thì làm theo hợp đồng ghi ở đây. Câu trích tài liệu của khách (Q&A表 No., [KS] 確認 (mục cần xác nhận), 要件定義書 (bản định nghĩa yêu cầu)) là căn cứ, không phải tài liệu agent phải đọc.

Khi bộ này và `database-design/12` khác nhau về bảng hay cột, theo 12. Khi bộ này và `chatgpt-mcp-spec` khác nhau về `/mcp`, theo `chatgpt-mcp-spec`. Gặp chỗ hai bên mâu thuẫn mà không rõ bên nào đúng: dừng và hỏi Tech Lead, không tự chọn.

## Đọc theo thứ tự

| # | Tài liệu | Nội dung |
|---|---|---|
| 1 | [KIEN_TRUC.md](KIEN_TRUC.md) | Thành phần, nhóm tiến trình, thread, gói ngữ cảnh, lịch trong ngày, luồng chính, đồng thời, hạn mức |
| 2 | [LOP_KIEM_SOAT_GHI.md](LOP_KIEM_SOAT_GHI.md) | Control Plane (lớp kiểm soát ghi): ActorContext, bảng quyền, cách chạy lệnh, đề xuất và xác nhận, chống chạy lặp, giới hạn tần suất |
| 3 | [RUNTIME_CODEX.md](RUNTIME_CODEX.md) | Bộ chạy (worker): lớp bọc giao thức, quản lý tiến trình và container, một lượt từ đầu đến cuối, chuyển thread, lỗi, tác vụ nền, cấu trúc mã |
| 4 | [CONG_CU_VA_MA_PHIEN.md](CONG_CU_VA_MA_PHIEN.md) | Mã phiên, hai cổng MCP, hợp đồng từng công cụ, thẻ xác nhận, cổng SQL `sql_read` |
| 5 | [API_VA_SU_KIEN.md](API_VA_SU_KIEN.md) | REST cho PWA và màn quản lý, sự kiện SSE, mã lỗi, thông báo |
| 6 | [PROMPT_VA_TAC_VU.md](PROMPT_VA_TAC_VU.md) | Nội dung prompt, định dạng gói ngữ cảnh, khuôn JSON đầu ra của từng tác vụ |
| 7 | [DU_LIEU.md](DU_LIEU.md) | Bảng dùng tới và đề xuất thêm (theo 12), khóa Redis, file trên đĩa, máy trạng thái |
| 8 | [VAN_HANH.md](VAN_HANH.md) | Image Codex, proxy ra ngoài, tường lửa, đăng nhập ChatGPT, PM2, Redis, giám sát |
| 9 | [BAO_MAT_VA_RUI_RO.md](BAO_MAT_VA_RUI_RO.md) | Mối đe dọa, rủi ro, câu hỏi cho khách |
| 10 | [ADR.md](ADR.md) | Vì sao chọn như vậy: V2-ADR-01…17 (ADR: bản ghi quyết định kiến trúc) |
| 11 | [KE_HOACH_POC_VA_TRIEN_KHAI.md](KE_HOACH_POC_VA_TRIEN_KHAI.md) | POC, giai đoạn, việc làm được trước POC, kiểm thử bắt buộc, điều kiện xong |

## Quyết định chính

1. **Codex app-server là bộ máy AI duy nhất** (V2-ADR-01). Một tài khoản ChatGPT cho mọi tiến trình.
2. **Bốn nhóm tiến trình, nhiều thread** (V2-ADR-02): Talent, Manager, tác vụ nền, tìm tin. Không cấp một tiến trình cho mỗi người.
3. **Mỗi Talent một thread mỗi ngày** (V2-ADR-03). Gói ngữ cảnh nạp một lần lúc mở thread; giữa ngày chỉ gửi phần đổi. Postgres là nguồn thật (V2-ADR-04).
4. **Danh tính công cụ đi bằng mã phiên** lưu ở Redis (V2-ADR-05). Công cụ của Talent không có tham số `talentId`.
5. **Mọi lệnh ghi qua Control Plane** (V2-ADR-06). Đặt lịch và đăng ngay chỉ tạo thẻ xác nhận; Talent bấm trên app mới chạy.
6. **Mọi AI agent đọc DB bằng `sql_read`** (AIコーチ, AI ở M-17, ChatGPT của Manager qua `/mcp`) qua cổng SQL của worker, cổng này chuyển sang Supabase MCP chỉ đọc (V2-ADR-07, V2-ADR-13). Bộ lọc theo kênh (V2-ADR-15): AIコーチ chỉ đọc dữ liệu của chính Talent (`strict`); AI của Manager và ChatGPT đọc mọi thông tin trừ bảng xác thực và bảng bí mật (`open`).
7. **Mỗi tiến trình Codex chạy trong container riêng**, mạng chỉ ra được OpenAI qua proxy, không có secret nào ngoài đăng nhập ChatGPT (V2-ADR-12). Câu trả lời đi qua bộ lọc bí mật trước khi tới người dùng.
8. **Mọi tên lệnh Codex nằm sau một lớp bọc** (`CodexEngine`, V2-ADR-16). Code còn lại viết theo lớp bọc và kiểm bằng app-server giả; lớp bọc thật viết sau POC.

## Giả định (chưa xác minh)

- Khách dùng gói ChatGPT có hạn mức đủ cho số Talent. Hạn mức tính theo cửa sổ 5 giờ và theo tuần; ước tính nhu cầu ở [KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3.2](KE_HOACH_POC_VA_TRIEN_KHAI.md#132-gói-chatgpt-cần-mua-cho-q-v2-02). Chọn gói là việc của khách (Q-V2-02).
- Tài khoản đã tắt cho OpenAI dùng dữ liệu để huấn luyện.
- Khách giữ tài khoản. AMCOLAB đăng nhập trên VPS; khách đổi tài khoản thì AMCOLAB đăng nhập lại ([VAN_HANH.md §4](VAN_HANH.md#4-đăng-nhập-chatgpt)).
- Giờ nhắn sáng/trưa/tối là cài đặt chung ở `system_settings` (12 §9.4, Q&A表 No.73). Nhịp đề xuất chủ đề và khung giờ đăng nằm trong nội dung chỉ thị AI (12 §5.3, [KS] 確認14, Q&A表 No.56); AI tự đọc, code không phân tích văn bản chỉ thị.

## Phạm vi

**Trong bộ này:** chat Talent ↔ AIコーチ, chat Manager ↔ AI ở M-17, đề xuất 3 chủ đề, tin nhắn theo giờ, tổng kết tuần, tìm tin tức trong ngày, các tác vụ AI mà module khác gọi (viết bài đăng tự động, kiểm từ cấm, viết lại vì từ cấm, chọn giờ đăng, kịch bản video, xem ảnh, thử chỉ thị, tóm tắt), hạn mức, cổng MCP, `sql_read`.

**Không trong bộ này (module khác làm, AI Core chỉ cung cấp cổng):** màn hình, vòng đời bài đăng, gửi lên Upload-Post, tạo video bằng fal.ai, thanh toán, gửi push. Bộ này ghi rõ hợp đồng ở chỗ giao nhau.

**Không làm:** phát hiện chuyện sức khỏe hay muốn nghỉ để báo Manager (khách bỏ, Q&A表 No.93, 12 §5.2); チャレンジ (thử thách) (CR, 12 §12); thu thập xu hướng toàn SNS (12 §12).

## Trạng thái và điều kiện trước khi viết code

| Phần | Trạng thái |
|---|---|
| Đặc tả | Bản 1.0. Đã duyệt 13/12/2026: V2-ADR-00…17, D-1 `result_ref`, D-2 danh sách chặn, thư viện `libpg-query`, đề xuất của Manager không hết hạn mà phát hiện đổi phiên bản (D-6) |
| POC | Chưa làm ([Kế hoạch §1](KE_HOACH_POC_VA_TRIEN_KHAI.md#1-poc)) |
| Code | Chưa có |
| Migration | Chưa viết; bảng theo 12 §5 |

Phải có trước khi đưa lên môi trường có dữ liệu thật (không chặn việc viết code ở giai đoạn A, [Kế hoạch §2](KE_HOACH_POC_VA_TRIEN_KHAI.md#2-giai-đoạn)):

- **Tài khoản:** khách giao tài khoản ChatGPT (đang chuẩn bị gói thuê bao).
- **Khách:** Q-V2-02 (hạn mức, mua thêm, điều khoản dùng tự động), Q-V2-03 (điều khoản dữ liệu), Q-V2-06 (khung giờ đăng dự phòng). Chi tiết ở [BAO_MAT_VA_RUI_RO.md §6](BAO_MAT_VA_RUI_RO.md#6-câu-hỏi-cho-khách).
- **Tech Lead:** đối chiếu số đo POC với con số ước tính ở [KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3](KE_HOACH_POC_VA_TRIEN_KHAI.md#13-con-số-ước-tính-trước-poc) (lệch quá 30% thì sửa).

## Quyết định của người dùng ngày 13/12/2026

| Việc | Quyết định | Áp vào |
|---|---|---|
| Bộ máy AI | Chốt v2 (Codex + tài khoản ChatGPT); khách đang chuẩn bị tài khoản thuê bao. Thay điều kiện A3 của báo giá (OpenAI API) và Q&A表 No.155 | V2-ADR-01 |
| Đọc DB | Mọi AI agent đọc được DB (AIコーチ, M-17, ChatGPT của Manager) | V2-ADR-07, V2-ADR-13 |
| Bộ lọc SQL | Talent: `strict` (chỉ dữ liệu của mình, ẩn email/ngày sinh). Manager và ChatGPT: `open` (mọi thông tin trừ bảng xác thực) | [CONG_CU_VA_MA_PHIEN.md §5.3](CONG_CU_VA_MA_PHIEN.md#53-bộ-lọc-sql-readts), V2-ADR-15 |
| Đặt lịch, đăng ngay qua chat | Có, bằng thẻ xác nhận | [CONG_CU_VA_MA_PHIEN.md §3.1](CONG_CU_VA_MA_PHIEN.md#31-công-cụ-của-talent) |
| Talent 一時停止 (tạm dừng), 支払い待ち (chờ thanh toán) | Không được chat | [KIEN_TRUC.md §4.1](KIEN_TRUC.md#41-talent-nào-được-mở-thread-nhận-tin) |
| `db_read_logs` | Giữ 7 ngày; role runtime đang dùng được cấp DELETE trên riêng bảng này | [DU_LIEU.md §1.6](DU_LIEU.md#16-xóa-dữ-liệu) |
| Mã phiên Talent | Hết hạn 00:05 JST hôm sau | [CONG_CU_VA_MA_PHIEN.md §1.3](CONG_CU_VA_MA_PHIEN.md#13-vòng-đời) |
| Nhóm tiến trình thứ tư (tác vụ nền, không MCP) | Giữ | V2-ADR-02 |
| Số worker | Một worker duy nhất; tăng tải bằng số tiến trình Codex trong worker đó | [RUNTIME_CODEX.md §2](RUNTIME_CODEX.md#2-quản-lý-tiến-trình-process-poolts) |
| Đường SSE | Qua Redis Stream, đọc tiếp bằng `Last-Event-ID` | [API_VA_SU_KIEN.md](API_VA_SU_KIEN.md) |
| `daily_news` | Không xóa | [DU_LIEU.md §1.6](DU_LIEU.md#16-xóa-dữ-liệu) |
| Đề xuất của Manager | Không hết hạn theo giờ; dữ liệu đổi thì Manager chọn cập nhật đè hoặc hủy | [LOP_KIEM_SOAT_GHI.md §5.2.1](LOP_KIEM_SOAT_GHI.md#521-đề-xuất-của-manager-khi-dữ-liệu-đã-đổi) |
| D-1 `result_ref`, D-2 danh sách chặn, thư viện `libpg-query` | Duyệt | [DU_LIEU.md §1.4](DU_LIEU.md#14-đề-xuất-khác-với-12-ghi-vào-mục-khác-với-12-của-story) |

Đây là quyết định người dùng báo trong phiên làm việc; văn bản xác nhận của khách (đổi A3, đọc DB, dữ liệu dưới 18 tuổi) chưa có trong repo. Khi có, ghi vào sổ quyết định của khách.

## Lịch sử

- 0.1 (03/12/2026): thiết kế đầu, dựa vào bộ v1 và code demo.
- 0.2 (08/12/2026): bảng theo `database-design/12`.
- 1.0 (13/12/2026): bộ đứng một mình. Bỏ mọi chỗ dựa vào bộ v1 và code demo; thêm Control Plane, REST/SSE, prompt và khuôn JSON, vận hành, lớp bọc giao thức. Sửa theo 12: bỏ tác vụ phát hiện báo Manager (No.93), viết lại không giới hạn (12 §6.3), giờ nhắn lấy từ `system_settings`, partial UNIQUE chỉ cho lượt chat, thêm nhóm tiến trình tác vụ nền. Trang HTML cũ `TRANG_KIEN_TRUC_CODEX.html` đã bỏ khỏi bộ (còn trong lịch sử git).
