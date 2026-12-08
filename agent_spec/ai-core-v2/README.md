# AI Core v2: huấn luyện viên AI chạy bằng Codex

**Bản 0.1 · 03/12/2026 · Trạng thái: THIẾT KẾ, chưa có code, chưa POC.**

AI Core v2 thay phần gọi model của [AI Core v1](../ai-core/README.md) (Agents SDK + Responses API, cần API key) bằng **Codex app-server** cài trên VPS. Codex đăng nhập bằng **một tài khoản ChatGPT dùng chung** của khách. Lý do: khách không đăng ký OpenAI API key, và sẽ không đăng ký.

Bản trình bày cho người ngoài nhóm: phần tiếng Việt của [THIET_KE_NEN_TANG_TRINH_KHACH.html](../THIET_KE_NEN_TANG_TRINH_KHACH.html), đăng tại https://claude.ai/artifact/4uqXdVxzRMmzzHbYYxL5tm (trang cũ 76utNMXH1qrqHTyUADkthX đã xóa ngày 03/12/2026). Bản HTML của trang cũ (đã cũ, chỉ để tra lại): [TRANG_KIEN_TRUC_CODEX.html](TRANG_KIEN_TRUC_CODEX.html). Bộ tài liệu này là bản chi tiết để giao lập trình. Khi trang trình bày và bộ tài liệu khác nhau, bộ tài liệu đúng.

## Đọc theo thứ tự

| # | Tài liệu | Đọc khi |
|---|---|---|
| 1 | [KIEN_TRUC.md](KIEN_TRUC.md) | Lần đầu: thành phần, nhóm tiến trình, thread, gói ngữ cảnh, luồng chính, đồng thời, hết hạn mức |
| 2 | [RUNTIME_CODEX.md](RUNTIME_CODEX.md) | Viết bộ chạy (worker): khởi động app-server, cấu hình từng nhóm, lệnh và sự kiện, đo mức đầy, chuyển thread, lỗi và phục hồi, tác vụ nền |
| 3 | [CONG_CU_VA_MA_PHIEN.md](CONG_CU_VA_MA_PHIEN.md) | Viết cổng MCP: mã phiên trong Redis, công cụ ghi của Talent, công cụ Manager, thẻ xác nhận, Supabase MCP |
| 4 | [DU_LIEU.md](DU_LIEU.md) | Bảng Postgres cần đổi (đề xuất, chưa có migration), khóa Redis, file thread trên đĩa |
| 5 | [BAO_MAT_VA_RUI_RO.md](BAO_MAT_VA_RUI_RO.md) | Mối đe dọa, rủi ro, câu hỏi cho khách |
| 6 | [ADR.md](ADR.md) | Muốn biết vì sao: V2-ADR-01…13 (ADR: bản ghi quyết định kiến trúc) |
| 7 | [KE_HOACH_POC_VA_TRIEN_KHAI.md](KE_HOACH_POC_VA_TRIEN_KHAI.md) | Việc phải đo trước khi chốt, các giai đoạn, kiểm thử bắt buộc |

## So với v1: giữ, thay, bỏ

| Phần của v1 | v2 | Ghi chú |
|---|---|---|
| Business Control Plane `src/control/` (ActorContext, AccessPolicy, CommandBus, ProposalService, idempotency, giới hạn tần suất) | **Giữ nguyên** | Mọi lệnh ghi vẫn đi qua đây ([v1 Kiến trúc](../ai-core/AI_CORE_ARCHITECTURE.md)) |
| REST `/api/v1/me/agent/*`, `/api/v1/admin/agent/*`, SSE qua Redis pub/sub, FE `/pwa/coach` | **Giữ** hợp đồng API | Nguồn chữ stream đổi từ SDK sang sự kiện app-server |
| Hàng đợi BullMQ `agent-interactive`, `ai-tasks`, scheduler, reconciler | **Giữ** | Job gọi bộ chạy Codex thay vì `Runner` |
| Coach Configuration (hồ sơ, chỉ thị AI, phiên bản) | **Giữ** | |
| Prompt registry trong code | **Giữ**, đổi cách nạp | Prompt thay chỉ dẫn lập trình mặc định của Codex |
| MCP Manager cho ChatGPT tại `/mcp` (OAuth, VT-08) | **Giữ**, thêm `sql_read` | Đây là ChatGPT của Manager gọi vào hệ thống, khác Codex trên VPS. Từ 03/12/2026 có thêm công cụ đọc SQL dùng chung cổng SQL ([CONG_CU_VA_MA_PHIEN.md §5.2a](CONG_CU_VA_MA_PHIEN.md#52a-chatgpt-của-manager-qua-mcp), V2-ADR-13). Từ 08/12/2026 (V2-ADR-14): không thêm màn hình, Manager xác nhận ngay trong ChatGPT, công cụ ghi chạy trực tiếp có kiểm phiên bản |
| Agents SDK, `Runner`, `traceConfig`, `PrismaSession`, `runTask` qua Responses API | **Bỏ** | Thay bằng bộ chạy Codex ([RUNTIME_CODEX.md](RUNTIME_CODEX.md)) |
| `OPENAI_API_KEY`, `store:false`, giá theo token | **Bỏ** | Chi phí là gói ChatGPT; đo bằng hạn mức tuần |
| Công cụ đọc của Talent (`context_read`, `media_read`, `post_delivery_read`, `metrics_read`) | **Bỏ cho Talent** | Talent đọc bằng SQL qua cổng SQL của worker, cổng này chuyển tiếp sang Supabase MCP (rủi ro, xem Bảo mật §2) |
| Kết nối Supabase MCP trong worker `ai/mcp/supabase.ts` (bộ lọc, `db_read_logs`) | **Giữ**, chuyển thành cổng SQL | Codex không nối thẳng Supabase; token Supabase chỉ nằm ở worker ([CONG_CU_VA_MA_PHIEN.md §5](CONG_CU_VA_MA_PHIEN.md#5-đường-đọc-cổng-sql-của-worker)) |
| Danh tính công cụ lấy từ `RunContext` của SDK | **Thay** bằng mã phiên lưu Redis | [CONG_CU_VA_MA_PHIEN.md](CONG_CU_VA_MA_PHIEN.md) §1 |

## Bảy quyết định chính

1. **Codex app-server là bộ máy AI duy nhất** (V2-ADR-01). Dùng một tài khoản ChatGPT gói cao nhất cho mọi tiến trình. Không API key.
2. **Ít tiến trình, nhiều thread** (V2-ADR-02). Có ba nhóm tiến trình: nhóm Talent, nhóm Manager và một tiến trình tìm tin tức trong ngày (V2-ADR-10). Không cấp một tiến trình cho mỗi người.
3. **Mỗi Talent một thread mỗi ngày** (V2-ADR-03). Gói ngữ cảnh nạp một lần lúc mở thread đầu ngày. Postgres là nguồn thật; file thread trên đĩa chỉ là bộ nhớ đệm.
4. **Danh tính công cụ ghi đi bằng mã phiên** (V2-ADR-05). Mã là chuỗi ngắn ngẫu nhiên đặt trong thread; Redis giữ mã trỏ tới ai. Không có tham số `talentId`.
5. **Ghi luôn qua Control Plane** (V2-ADR-06). Đăng ngay và đổi lịch chỉ tạo thẻ xác nhận; Talent bấm trên app mới chạy.
6. **Talent đọc bằng SQL qua Supabase MCP chỉ đọc, đi qua cổng SQL của worker** (V2-ADR-07). Đọc bằng Supabase MCP là chỉ đạo của team. Cổng SQL giữ token, lọc câu SQL và ghi nhật ký; Codex không giữ token Supabase. Đường đọc này vẫn **chưa chặn được** việc xem dữ liệu Talent khác, nên phải hỏi khách (Bảo mật §2).
7. **Mỗi tiến trình Codex chạy trong container riêng, chặn mạng ra ngoài** (V2-ADR-12). Container không chứa code, `.env` hay token nào ngoài đăng nhập ChatGPT, chỉ mount `CODEX_HOME` của nhóm. Câu trả lời của AI đi qua bộ lọc bí mật trước khi tới người dùng, vì khung chat cũng là một đường đưa dữ liệu ra. Codex không cần hiểu code: prompt và ngữ cảnh đến qua stdin, dữ liệu qua MCP.

## Giả định (chưa xác minh)

- Khách dùng gói ChatGPT cao nhất. Gói chỉ có giới hạn tuần, có thể mua thêm theo lượng dùng. Việc chọn gói là của khách.
- Tài khoản đã tắt cho OpenAI dùng dữ liệu để huấn luyện.
- Khách giữ tài khoản. AMCOLAB hỗ trợ đăng nhập trên VPS; khi khách đổi tài khoản, AMCOLAB đăng nhập lại.
- Tài liệu không dùng giờ cố định. Giờ gửi tin theo khung sáng/trưa/tối trong chỉ thị AI ([KS] 確認18 (mục cần xác nhận số 18)); "đầu ngày" là trước khung sớm nhất trong ngày.

## Trạng thái

| Phần | Trạng thái |
|---|---|
| Thiết kế | Bản 0.1, chờ review của Tech Lead |
| POC | Chưa làm; danh sách ở [Kế hoạch §1](KE_HOACH_POC_VA_TRIEN_KHAI.md#1-poc-phải-đo-trước-khi-chốt) |
| Code | Chưa có. Code v1 vẫn là code đang chạy |
| Migration | Chưa viết. Đề xuất ở [DU_LIEU.md](DU_LIEU.md) |

## Việc cần người quyết

> **Cập nhật 08/12/2026 — nguồn mới đi ngược giả định "không API key".** Trả lời Q&A No.155 (FCP, họp định kỳ 04/12) mô tả AIコーチ chạy bằng OpenAI API, còn Manager soạn chỉ thị bằng ChatGPT gói cố định ở phía màn quản lý. `source_requiments/Schedule_List scope.xlsx` có mốc 4 「OpenAI API のクレジットの入金」 (khách nạp 20–50 USD để thử, hạn 10/12/2026) và mốc 6 「ChatGPT の有料プランのご契約」 (cho khoảng 5 Manager, dùng với MCP ở S3). Như vậy khách và FCP đang theo điều kiện A3 (OpenAI API), không phải v2. Cần Tech Lead xác nhận lại lý do "khách không đăng ký API key" trước khi viết code v2 hay gỡ v1. Chi tiết: [QA_UPDATE_2026-12-08.md](../../docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md) mục "Xung đột cần xử lý".

- **Khách (trước hết):** điều kiện A3 của 御見積書 (báo giá) ghi "サーバーから自動実行するAIコーチはOpenAI APIを利用します。ChatGPTサブスクリプションを自動実行する方式は採用しません" (AIコーチ chạy tự động từ máy chủ dùng OpenAI API; không dùng cách chạy tự động gói ChatGPT), nguồn `ai-talent-os-docs/requirements/sources/estimate/06-prerequisites.md` dòng A3. V2 làm đúng điều A3 loại trừ. Báo giá đứng trên [YK2], nên trước khi làm v2 phải có thỏa thuận đổi điều kiện A3 với khách, bằng văn bản, kèm phần chi phí vận hành (dòng 7 "OpenAI API" của `04-running-cost.md`) và mục 28 của `03-tech-proposal.md`. Đây là việc thương mại, tách khỏi việc duyệt kỹ thuật.
- **Khách:**
  - Đường đọc Talent qua Supabase MCP: chấp nhận rủi ro bằng văn bản, hay đổi sang MCP SQL tự dựng (Bảo mật §2, Q-V2-01).
  - Gói ChatGPT, mua thêm khi hết hạn mức (Q-V2-02).
  - Điều khoản dữ liệu của gói ChatGPT so với yêu cầu quyền riêng tư (Q-V2-03).
  - Đăng ngay / đổi lịch qua chat, có thẻ xác nhận (Q-V2-04; đây là đề xuất của team ngày 27/11, chưa hỏi khách).
  - ChatGPT của Manager đọc SQL qua `/mcp` (V2-ADR-13, R13): đổi so với điều đã trình là "ChatGPT không có SQL".
- **Tech Lead:**
  - Duyệt V2-ADR-01…13.
  - Chốt sau POC: số tiến trình, độ dài mã phiên, ngưỡng chuyển thread.

## Căn cứ

- Trang kiến trúc cũ (đã xóa), bản HTML lưu ở [TRANG_KIEN_TRUC_CODEX.html](TRANG_KIEN_TRUC_CODEX.html). Mã rủi ro R1…R12 dùng chung giữa trang trình bày và [Bảo mật §5](BAO_MAT_VA_RUI_RO.md#5-sổ-rủi-ro).
- Bộ v1 trong `agent_spec/ai-core/`.
- Tài liệu Codex về `web_search` trong `config.toml` (giá trị `disabled|cached|indexed|live`, mặc định `cached`).
- Tài liệu Supabase về giới hạn Management API (120 lời gọi/phút) và lời khuyến cáo không giao MCP cho người dùng cuối.
- README của app-server (đọc 03/12/2026) chỉ mô tả một phần giao thức. Phần nào chưa có trong tài liệu được đánh dấu **[POC]** và không được thiết kế dựa trên đó trước khi đo.

## Tài liệu phải cập nhật khi áp dụng v2

Đã cập nhật ngày 03/12/2026 theo yêu cầu thay toàn bộ sang v2: tài liệu thiết kế nay mô tả v2 là kiến trúc đích; tài liệu v1 trong [../ai-core/](../ai-core/README.md) giữ nguyên nội dung và có dòng báo đầu file, vì code đang chạy vẫn là v1. Riêng code và cấu hình đang chạy chỉ đổi khi viết code v2. Việc áp dụng thật vẫn chờ Tech Lead duyệt ADR và khách đồng ý đổi điều kiện A3. Tài liệu nguồn của khách, sổ ghi và thư mục `history/` giữ nguyên.

| Tài liệu | Phải đổi gì | Trạng thái |
|---|---|---|
| `CLAUDE.md` (đoạn AI Core trong "Repository state") | Agents SDK, `Runner`/`traceConfig`, `store:false`, `PrismaSession`, AI Task Mode bằng Responses API → bộ chạy Codex; cờ `ENABLE_CODEX_CORE`; Talent đọc qua cổng SQL | Đã cập nhật 03/12/2026 |
| [../ai-core/](../ai-core/README.md) (v1) | README: ghi phần nào bị thay (ADR-02/03/06/10/12/18). `AI_RUNTIME_DESIGN.md`, `AI_CORE_ARCHITECTURE.md`, `SECURITY_DESIGN.md` (bảng quyền Supabase MCP, Q-AI-04: nay cả Talent), `DATABASE_DESIGN.md` §5a, `HUONG_DAN_MO_RONG.md` (công thức thêm tool/task), `TEST_RUNBOOK.md`, `IMPLEMENTATION_PLAN.md` (T8.x), `KIEN_TRUC_AI_CORE.html` | Đã cập nhật 03/12/2026 |
| `agent_spec/TECH_STACK_VA_CAU_TRUC_DU_AN.md` | Dòng thư viện `@openai/agents` + `openai` (bỏ), thêm Codex CLI ghim phiên bản và Docker; cây thư mục `src/ai-codex/`; worker **chạy trên máy chủ dưới PM2**, không còn là service `worker` của `docker-compose.yml` ([RUNTIME_CODEX.md §2.1](RUNTIME_CODEX.md#21-container)) | Chưa đổi: đổi khi viết code v2 |
| `agent_spec/KIEN_TRUC_VPS.html` | Thêm container Codex, mạng `codex-net`, proxy ra ngoài; worker ngoài docker-compose | Đã cập nhật 03/12/2026 |
| `docker-compose.yml`, `apps/api/.env.example` | Bỏ service `worker` (hoặc ghi chạy riêng); bỏ `OPENAI_API_KEY`, `OPENAI_BASE_URL`, biến giới hạn RPM của OpenAI; thêm biến ở [RUNTIME_CODEX.md §9](RUNTIME_CODEX.md#9-cấu-trúc-mã-đề-xuất) | Chưa đổi: đổi khi viết code v2 |
| `Phan_tich/17_Tai_lieu_boi_canh_he_thong.md` (SCD) | Dịch vụ ngoài "OpenAI API" → OpenAI qua Codex, gói ChatGPT; dòng 93 còn nhắc OneDrive | Đã cập nhật 03/12/2026 |
| `Phan_tich/18_Ha_tang_he_thong.md` | Nút "OpenAI API"; VPS cần Docker, container Codex, proxy ra ngoài; phần yêu cầu hạ tầng cho AI Core trỏ sang v2 | Đã cập nhật 03/12/2026 |
| `Phan_tich/08_Tich_hop.md` §4 | "OpenAI API" → Codex app-server + gói ChatGPT; hạn mức tuần thay giá theo token | Đã cập nhật 03/12/2026 |
| `database-design/QUY_TAC_THIET_KE_DB.md` (dòng 62–63), `database-design/09_technical_design.md` (dòng 35, 96) | Đường đọc Supabase MCP nay cho cả Talent và đi qua cổng SQL của worker; bảng bí mật vẫn phải vào danh sách chặn | Đã cập nhật 03/12/2026 |
| `ai-talent-os-docs/requirements/model/integrations.md` (INT-02), `decisions.md` (OI-30: trần chi phí OpenAI API) | Chỉ đổi sau khi khách đồng ý đổi A3; OI-30 chuyển thành hạn mức tuần của gói | Đã thêm ghi chú v2 (03/12/2026); vẫn chờ khách đồng ý đổi A3 |
| `ai-talent-os-docs/foundation-design/` | Không nhắc cách gọi model; xem lại khi giao Dexxa phần AI | Không cần đổi lúc này |
| `agent_spec/THIET_KE_NEN_TANG_TRINH_KHACH.html` | Đã theo v2 và V2-ADR-13 (03/12/2026); mục 4 và R13 ghi rõ là đề xuất, chờ khách đồng ý | Đã cập nhật 03/12/2026 |
| `agent_spec/chatgpt-mcp-spec/` | Thêm công cụ `sql_read`, ca kiểm (V2-ADR-13); bản 1.4: không thêm màn hình, xác nhận trong ChatGPT, `sql_read` sau cờ (V2-ADR-14) | Đã cập nhật 08/12/2026 |

