# ChatGPT → MCP của AI育成OS

> **Bản 1.2 · 01/12/2026.** Hệ thống không dùng OneDrive (bỏ 30/11/2026, căn cứ QA No.101; khách chốt 02/12/2026). MCP đã có trong `apps/api/src/mcp/` từ 26/11 (token dev; OAuth thật chờ POC VT-08). Hồ sơ và chỉ thị nằm trong Postgres; ghi qua đề xuất của Control Plane, Manager xác nhận trên trang PWA, BE ghi đồng bộ trong một transaction có kiểm phiên bản. Không còn adapter Graph, worker ghi tệp, eTag hay `outcome_unknown`. Danh mục tool và hợp đồng chính xác: [AI Core — API §6](../ai-core/API_DESIGN.md#6-mcp). Bộ này giữ phần OAuth, quyền, bảo mật và ca kiểm.

Bản 1.2 · 01/12/2026 · **MCP chạy với token dev; OAuth với ChatGPT thật chưa làm (VT-08).**

Mục đích: để ChatGPT gọi công cụ nghiệp vụ do BE cung cấp; không phải cài Supabase MCP quản trị database vào ChatGPT.

> **AI Core v2 (03/12/2026), V2-ADR-13:** thêm công cụ `sql_read {query}` để Manager hỏi tự do về dữ liệu. Câu SQL chỉ đọc đi qua cổng SQL của worker (lọc, chặn bảng bí mật, cắt số dòng, ghi `db_read_logs`) rồi tới Supabase MCP `read_only`; grant cần quyền `db.read_sql`. Đây là đề xuất, cần khách đồng ý trước khi mở trên dữ liệu thật (rủi ro R13). Chi tiết: [CONG_CU_VA_MA_PHIEN.md §5.2a](../ai-core-v2/CONG_CU_VA_MA_PHIEN.md#52a-chatgpt-của-manager-qua-mcp).

Đọc theo thứ tự:

1. [Hướng dẫn tích hợp](HUONG_DAN_TICH_HOP_VI.md): nguồn, phạm vi, kiến trúc, OAuth, quyền, hợp đồng công cụ, vận hành và điều kiện mở tính năng.
2. [Ca kiểm thử và AC](CA_KIEM_THU_VI.md): đầu vào, kết quả, bằng chứng cần thu; tất cả đang **NOT RUN**.
3. [Cấu hình mẫu](examples/mcp.env.example): tên biến **đề xuất mới**, chưa được env parser của ứng dụng hỗ trợ.

Đọc trước [kiến trúc chung](../TECH_STACK_VA_CAU_TRUC_DU_AN.md), [Auth](../supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md), [danh mục nguồn](../../TAI_LIEU_NGUON.md). Không triển khai các mục đang chờ khách bằng cách tự chọn một câu trả lời.


## Mức sẵn sàng

MCP đã chạy với token dev (`MCP_DEV_TOKENS`, bị từ chối ở production). Chưa bật production.

- Ghi hồ sơ/chỉ thị: đề xuất → Manager xác nhận trên `/pwa/confirm/[proposalId]` → ghi đồng bộ trong Postgres, kiểm phiên bản. Không OneDrive, không worker cho luồng này.
- Manager có quyền cập nhật chung theo QA No.88; phân công thông báo không phải ACL Talent mặc định.
- Còn phải POC Authorization Server/OAuth với ChatGPT (VT-08), chốt mapping trường và UX xác nhận với khách. Không tự phê duyệt hoặc ký Independent Verification.

Các ca trong bộ kiểm thử chưa chạy với ChatGPT thật; phần đã có test tự động ở `apps/api/src/mcp/mcp.integration.test.ts` và `src/control/control.integration.test.ts`.
