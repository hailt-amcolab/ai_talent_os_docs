# AI Core — bộ tài liệu

> **AI Core v2 (03/12/2026):** kiến trúc đích là Codex app-server (gói ChatGPT dùng chung, không API key), ở [../ai-core-v2/](../ai-core-v2/README.md), chưa có code. Từ nay thiết kế mới và tính năng AI mới theo v2. Bộ này chỉ còn mô tả code v1 đang chạy trong `apps/api`, dùng khi sửa code đó hoặc khi chuyển sang v2. Bộ v2 (bản 1.0, 13/12/2026) đứng một mình, không còn bảng đối chiếu v1 → v2: [ai-core-v2/README.md](../ai-core-v2/README.md).

**Bản 1.2 · 01/12/2026.** AI Core là phần AI của AI育成OS (hệ điều hành đào tạo tài năng bằng AI) trong `apps/api`: agent hội thoại (Agents SDK), tác vụ AI một lần gọi (Responses API), Business Control Plane (mọi lệnh ghi nghiệp vụ) và MCP cho Manager. Bộ tài liệu mô tả **hệ thống đang chạy**; khi tài liệu và code/SQL khác nhau, code đúng và tài liệu phải sửa. Trạng thái chỉ ghi ở mục [Trạng thái](#trạng-thái) dưới đây; các file khác trỏ về đây.

## Đọc theo thứ tự

| # | Tài liệu | Đọc khi |
|---|---|---|
| 0 | [KIEN_TRUC_AI_CORE.html](KIEN_TRUC_AI_CORE.html) | Trình bày cho người ngoài nhóm: sơ đồ, bốn luồng, công cụ theo tính năng, mức ghi (bản tóm tắt dẫn xuất từ các file dưới) |
| 1 | [AI_CORE_ARCHITECTURE.md](AI_CORE_ARCHITECTURE.md) | Lần đầu: ba chế độ thực thi, sơ đồ, ranh giới module, luồng chính, job nền, quan sát, triển khai |
| 2 | [HUONG_DAN_MO_RONG.md](HUONG_DAN_MO_RONG.md) | **Làm tính năng mới:** thêm tool, AI task, lệnh nghiệp vụ; file phải chạm, test phải có |
| 3 | [AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) | Agent Mode, AI Task Mode, context và memory, prompt registry, phục hồi, chi phí, eval |
| 4 | [DATABASE_DESIGN.md](DATABASE_DESIGN.md) | Bảng, ERD, quyền DB, retention, quy tắc đổi schema |
| 5 | [API_DESIGN.md](API_DESIGN.md) | REST, SSE, đề xuất/xác nhận, MCP |
| 6 | [SECURITY_DESIGN.md](SECURITY_DESIGN.md) | Xác thực, phân quyền, cô lập Talent, MCP, prompt injection, dữ liệu nhạy cảm, câu hỏi cho khách |
| 7 | [ARCHITECTURE_DECISIONS.md](ARCHITECTURE_DECISIONS.md) | Muốn biết vì sao: ADR-01…18 (ADR: bản ghi quyết định kiến trúc) |
| 8 | [BUSINESS_MODULES.md](BUSINESS_MODULES.md) | Ranh giới các module nghiệp vụ, luồng đăng bài, ca kiểm toàn hệ thống, ma trận bao phủ yêu cầu |
| 9 | [TEST_RUNBOOK.md](TEST_RUNBOOK.md) | Chạy kiểm thử (`npm run test:local`), việc kiểm chờ đầu vào |
| 10 | [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Cấu trúc mã, việc còn lại, ánh xạ ca kiểm |
| 11 | [TECHNICAL_RISK_REGISTER.md](TECHNICAL_RISK_REGISTER.md) | Rủi ro R-01…18, việc kiểm chứng VT-01…10 |
| 12 | [LICH_SU_TRIEN_KHAI.md](LICH_SU_TRIEN_KHAI.md) | Chỉ khi cần lịch sử: code demo cũ, P0–P4, điểm lệch so với thiết kế ban đầu, migration đã gộp/bỏ |

## Năm quyết định chính

1. **Agents SDK cho vòng lặp agent** (ADR-02); không tự viết runner, ledger, resume.
2. **Xác nhận là lệnh đồng bộ của Control Plane** (ADR-04); run agent kết thúc khi đã tạo đề xuất, không chờ, không đánh thức lại.
3. **Phục hồi ở mức run** (ADR-07); lệnh nghiệp vụ mới cần chính xác tuyệt đối, và nó được bảo vệ bằng idempotency + CAS.
4. **Business Control Plane dùng chung** cho REST, MCP, agent, scheduler (ADR-11), kèm idempotency HTTP chung.
5. **Tác vụ có biên rõ gọi Responses API một lần** (ADR-03); prompt quản lý trong repo (ADR-08).

## Trạng thái

Cập nhật 01/12/2026. Lịch sử từng giai đoạn: [LICH_SU_TRIEN_KHAI.md](LICH_SU_TRIEN_KHAI.md).

| Phần | Trạng thái | Ghi chú |
|---|---|---|
| Business Control Plane (`control/`) | **Chạy** | Đề xuất/xác nhận, lệnh, idempotency HTTP, giới hạn tần suất |
| Agent Mode: `talent_coach`, `manager_assistant` | **Chạy** | 5 tool; prompt `agent.talent@1`, `agent.manager@3` |
| AI Task Mode: `daily_topics` | **Chạy** | Một khung buổi sáng (06:00–08:00 JST); từ 27/11 (`task.daily_topics@2`) có thứ trong tuần và tin tức trong ngày, mỗi chủ đề có `sourceUrl` (chỉ giữ link có trong tin); khung sáng/trưa/tối theo chỉ thị là việc sau |
| Trợ lý Manager kết nối thẳng Supabase MCP (chính thức, `read_only`) | **Code demo** (30/11, ADR-18), chưa chạy với Supabase MCP thật | Theo yêu cầu khách truyền đạt qua team 30/11, chưa ghi trong Q&A表; `src/ai/mcp/supabase.ts`, prompt `agent.manager@3`; migration `20261130000000_db_read_logs` (P-27) đã kiểm trên DB tạm, **chưa áp Supabase dev**; bật bằng `SUPABASE_MCP_TOKEN` + `SUPABASE_PROJECT_REF`; giới hạn của Supabase MCP và câu hỏi Q-AI-04…07 ở Bảo mật; kiến trúc và hướng dẫn setup: [KIEN_TRUC_AI_CORE.html](KIEN_TRUC_AI_CORE.html); việc T8.1–T8.4 |
| AI Task Mode: `daily_trends` | **Chạy** (27/11, `task.daily_trends@2`) | Web search một lần/ngày JST từ 05:00, dùng chung mọi Talent, chỉ giữ tin có URL được trích dẫn; kết quả trong `ai_task_runs.output`. Chạy thật 27/11 với `gpt-6-luna`: `web_search` + khuôn JSON strict dùng được cùng nhau; ~10 giây, ~12.800 token vào / ~900 ra, 7 tin đều có URL được trích dẫn; chủ đề @2 dùng tin đúng link. Bản @1 hỏng vì model suy luận dùng hết 1.500 token đầu ra cho suy luận → thêm `reasoning.effort:low`, 4.000 token, tối đa 2 lần tìm |
| Coach Configuration (profile, chỉ thị) | **Chạy** | Postgres là nơi lưu duy nhất, không xuất OneDrive (bỏ 30/11). Category bị chặn (`FEATURE_NOT_READY`) tới khi có bảng category |
| MCP cho Manager | **Chạy với token dev** | OAuth thật với ChatGPT chờ VT-08 |
| SSE | **Chạy** BE + FE `/pwa/coach` | FE đọc stream bằng `fetch`, lỗi/đóng sớm thì quay về polling |
| Sandbox thử chỉ thị | **Chạy** | |
| DB | **Áp Supabase dev 15/17** | 15 migration đã áp 27/11 (`db:diff` lúc đó "No difference detected"). **Chưa áp:** `20261130000000_db_read_logs` (P-27, Supabase MCP) và `20261130000100_drop_onedrive` (xóa bảng, cột OneDrive); đã viết, cần `npm run db:migrate` lên Supabase dev |
| Kiểm tự động | **Đạt** (27/11, sau khi thêm tin tức) | `test:local`: tích hợp 41/41, owner 47/0 lỗi, unit 26 (có kiểm hướng import AIC-T38), typecheck; smoke đạt lần chạy 26/11. Bộ eval AI đã bỏ 30/11 |
| CI | **Đã có** `.github/workflows/ci.yml` | API: `test:local`; web: lint, test, build. Không gọi model thật. Chưa chạy trên GitHub |
| Limiter hàng đợi | **Có, mặc định tắt** | `AGENT_JOBS_PER_MINUTE`, `AI_TASK_JOBS_PER_MINUTE` (số job/phút); giới hạn chi tiêu đặt ở trang OpenAI |
| Cờ bật | `ENABLE_AGENT_CORE`, `ENABLE_AGENT_WRITES`, `ENABLE_MANAGER_MCP` (mặc định tắt); chỉ mount cùng Auth demo | Auth production theo `supabase-db-auth-spec` |

**Chưa làm (lõi):** OAuth MCP (VT-08); đo tải buổi sáng thật (VT-09, cũng là lúc chọn giá trị limiter); job dọn `idempotency_requests` (chờ CR08); review bảo mật, backup/restore. Chi tiết: [Kế hoạch §3](IMPLEMENTATION_PLAN.md#3-việc-còn-lại).

**Tối ưu token và cache (đề xuất 16/12/2026, chưa sửa mã):** 8 chỗ nên sửa (cắt lịch sử theo khối, thứ tự input `daily_topics`, `prompt_cache_key`, bỏ lượt model thừa sau tool ghi, bỏ `context_read` ở kênh Talent, tính giá token cached, `verbosity`/`reasoning.effort`, tóm tắt schema cho Manager) ở [Runtime §8.5](AI_RUNTIME_DESIGN.md#85-những-chỗ-nên-sửa-để-tối-ưu-token-và-cache-rà-16122026).

**Chờ đặc tả module (P5):** caption, kiểm từ cấm, giờ đăng, phân tích media, tự đăng bài, thử thách, kịch bản video, metrics ([Kế hoạch §3.2](IMPLEMENTATION_PLAN.md#32-theo-module-nghiệp-vụ-p5-24-ngày-mỗi-module)).

## Việc cần người quyết

- **Khách (quản trị dữ liệu):** Q-AI-01…03 ở [Bảo mật §9](SECURITY_DESIGN.md#9-dữ-liệu-ở-nhà-cung-cấp-và-câu-hỏi-cho-khách).
- **Nghiệp vụ ảnh hưởng AI Core** (giữ nguyên số QA/確認 (mục cần xác nhận); không tự đặt luật; theo [hồ sơ cập nhật 26/11](../../docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md), chưa tự duyệt G7/G8 hoặc thương mại):
  - *Đã chốt:* agent đọc/ghi DB, DB là nguồn (QA101); Manager một loại quyền (QA88); không tự đăng lại bài lỗi (YK3 đoạn 387); Talent không xem dữ liệu người khác; chưa có profile thì không đề xuất bài; hai chế độ đăng 自動投稿/要確認 (tự động đăng / xác nhận từng bài) (KS); AI sửa từ cấm không cần Talent xác nhận lại (KS `20261122!G4`); không dùng vector/embedding (quyết định nội bộ 26/11/2026).
  - *Đã cập nhật theo trả lời 26/11:* hoàn tất hồ sơ bằng 登録完了 (đăng ký xong), không trường M-08 bắt buộc (QA54/92); đổi chủ đề kỳ qua hội thoại, đổi xác nhận không đổi lịch đã có (QA70/83); daily/auto dùng cùng lúc, xác nhận là trục riêng, auto không Manager duyệt (QA71/84); Challenge có tiêu chí số và chuỗi ngày (QA72); giờ mặc định 8/12/20 và nhắc ảnh trước 2 giờ (QA73); chặn đổi/ngắt SNS còn lịch cho tới khi Talent huỷ (QA95); NG list mới không quét lại lịch cũ (QA96).
  - *Còn mở:* nhiều category và thứ tự ưu tiên (QA99, Adesso 27/11); fallback Manager/đích tin ngoài duyệt (QA87/88); giữ lịch sử tài chính trong OS và thời hạn (QA98); xác nhận prompt Nonaka (QA72); số tiền video/ngày thu/khả năng Square (QA2/4/49). Các nhánh lỗi AI/provider vẫn cần thiết kế, không lấy Close làm bảo đảm.
- **Tech Lead:** ADR-14 (MCP) còn chờ POC OAuth (VT-08); các ADR khác đã chấp nhận.

## Căn cứ

Tài liệu chính thức đọc ngày 26/11/2026: [OpenAI Agents SDK JS](https://openai.github.io/openai-agents-js/) và [OpenAI API docs](https://developers.openai.com/api/docs/). Điểm chưa xác minh ghi là VT-xx; không thiết kế dựa trên hành vi SDK chưa được tài liệu hóa.
