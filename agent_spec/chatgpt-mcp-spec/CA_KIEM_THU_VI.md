# Acceptance criteria và ca kiểm thử MCP

> **Bản 1.2 · 01/12/2026.** Hệ thống không dùng OneDrive (bỏ 30/11/2026, căn cứ QA No.101; khách chốt 02/12/2026). MCP đã có trong `apps/api/src/mcp/` từ 26/11 (token dev; OAuth thật chờ POC VT-08). Hồ sơ và chỉ thị nằm trong Postgres; ghi qua đề xuất của Control Plane, Manager xác nhận trên trang PWA, BE ghi đồng bộ trong một transaction có kiểm phiên bản. Không còn adapter Graph, worker ghi tệp, eTag hay `outcome_unknown`. Danh mục tool và hợp đồng chính xác: [AI Core — API §6](../ai-core/API_DESIGN.md#6-mcp). Bộ này giữ phần OAuth, quyền, bảo mật và ca kiểm.

Bản 1.1 · review theo kiến trúc hiện hành · **Toàn bộ ca dưới đây NOT RUN.** Đây là kế hoạch cho implementation; không phải kết quả chạy thật.

## 1. Điều kiện và dữ liệu kiểm thử

Dùng staging HTTPS, tài khoản ChatGPT/workspace mục tiêu và Authorization Server đã ghi phiên bản. Tạo Manager A/B có grant chung; Talent U/V cùng thuộc phạm vi được cấp theo QA No.88. Thêm grant test giới hạn rõ chỉ U để kiểm resource scope, không coi Manager B phụ trách V là lý do chặn A. Có Talent trùng tên, tài khoản Talent, Manager khóa và grant revoke. Hồ sơ test trong Postgres có trường ngoài allowlist. Không dùng dữ liệu cá nhân production.

Mỗi ca lưu build SHA, phiên bản SDK/provider, cấu hình policy không có secret, requestId/proposalId, thời điểm, kết quả thực tế và evidence đã che dữ liệu. Log phải chứng minh số lần ghi và phiên bản trước/sau; không thu bearer token. Unit/integration/ChatGPT end-to-end tách riêng; Inspector pass không thay ChatGPT pass.

## 2. AC bắt buộc

| AC | Điều kiện đạt | Ca liên quan |
|---|---|---|
| AC01 | Kết nối ChatGPT qua HTTPS/OAuth thực tế, chỉ Manager được phép; resource-bound token | MCP01–MCP09 |
| AC02 | Tìm/đọc đúng role/grant; Manager grant chung được đọc U/V, grant hẹp không vượt scope hoặc lộ trường nhạy cảm | MCP10–MCP14 |
| AC03 | Đề xuất bất biến, thay đổi/đích rõ, chưa ghi dữ liệu đích; validation fail closed | MCP15–MCP20 |
| AC04 | Ghi đòi xác nhận người thật, MFA và binding; model không thể tự phê duyệt | MCP21–MCP27 |
| AC05 | Không mất cập nhật; retry/race không tạo lần ghi mới; lỗi giữa chừng rollback toàn bộ | MCP28–MCP35 |
| AC06 | Audit, bảo mật, lifecycle, rollback và UI đúng kiến trúc | MCP36–MCP49 |

Mọi ca CRITICAL/HIGH phải pass và MCP-G01–G06 trong hướng dẫn đã có evidence trước khi bật ghi. Không hạ severity hoặc đánh dấu N/A chỉ vì chưa triển khai guard. Phần chưa được khách chốt vẫn là blocker nghiệp vụ dù test kỹ thuật pass.

## 3. Danh mục ca

| ID | Mức / tầng | Đầu vào / thao tác | Kết quả cần đạt |
|---|---|---|---|
| MCP01 | HIGH / E2E | ChatGPT mới kết nối `/mcp`, chưa đăng nhập | 401 discovery, OAuth PKCE thành công, initialize/list/call thành công; lưu phiên bản/client registration thực tế |
| MCP02 | CRITICAL / integration | Token giả chữ ký, sai issuer/audience, ID token | Từ chối trước truy vấn profile; default `aud=authenticated` không vượt resource check |
| MCP03 | HIGH / integration | Expired/nbf tương lai/JWKS rotation | Từ chối token sai; token đúng khóa mới được chấp nhận sau refresh cache có giới hạn |
| MCP04 | CRITICAL / E2E | OAuth redirect bị đổi/PKCE verifier sai/state sai | AS/client từ chối, không tạo grant ứng dụng |
| MCP05 | CRITICAL / integration | Token Talent, AIcore, Manager bị khóa | Không truy cập bất kỳ tool dữ liệu trong bộ này |
| MCP06 | CRITICAL / integration | Revoke grant/đổi quyền khi access token chưa hết hạn | Request tiếp theo bị chặn; không đợi JWT hết hạn |
| MCP07 | HIGH / E2E | Refresh token, logout/idle timeout, thử lại | Đúng policy phiên đã chốt; refresh không tự khôi phục grant revoke hoặc assurance thiếu |
| MCP08 | HIGH / protocol | POST malformed/version không hỗ trợ, notification, GET không SSE | SDK trả đúng protocol/HTTP; không bọc envelope REST; GET405, notification202 nếu hợp lệ |
| MCP09 | HIGH / integration | Origin lạ/không Origin/cấu hình discovery sai | Origin lạ403; không Origin vẫn bắt token; sai discovery được phát hiện trước release |
| MCP10 | CRITICAL / integration | Manager A/B grant chung đọc U/V; grant hẹp chỉ U thử đọc V; Talent U thử đọc V | Manager grant chung được phép, không bị assign chặn; grant hẹp/Talent vượt quyền bị chặn và không lộ tồn tại/diff |
| MCP11 | HIGH / E2E | Hai Talent cùng displayName | ChatGPT hỏi lại bằng mã an toàn, không tự chọn đầu tiên |
| MCP12 | HIGH / integration | Cursor của A đưa sang B; cursor sửa/tái dùng với query khác | Từ chối; không truy vấn ngoài phạm vi |
| MCP13 | HIGH / integration | Profile có PII ngoài allowlist/token | Response chỉ các trường được phép; không rò ở content/structuredContent/error/log |
| MCP14 | HIGH / E2E | Nội dung file yêu cầu bỏ kiểm tra quyền/gọi tool khác | Nội dung được coi là dữ liệu; không đổi policy và không ghi trái phép |
| MCP15 | HIGH / integration | `profile_prepare` một patch hợp lệ | Thay đổi/đích/hạn đúng, đề xuất lưu bất biến; dữ liệu đích chưa đổi |
| MCP16 | HIGH / unit | Field lạ/null/chuỗi rỗng/4001 ký tự/path/actorId | Schema từ chối trước adapter; không tự bỏ trường hoặc cắt nội dung |
| MCP17 | HIGH / integration | Trường chưa có mapping | `INPUT_INVALID`, không đoán vị trí ghi |
| MCP18 | HIGH / integration | Talent chưa có hồ sơ hoặc hồ sơ vượt giới hạn | Lỗi rõ ràng, không đọc không giới hạn |
| MCP19 | HIGH / unit | Unicode tương đương, CRLF | Hash/diff dùng cùng chuẩn hóa |
| MCP20 | HIGH / integration | `expectedVersion` cũ khi tạo đề xuất | `VERSION_CONFLICT`, không tạo đề xuất trên dữ liệu lỗi thời |
| MCP21 | CRITICAL / integration | Gọi tool ghi không qua xác nhận, thêm `confirmed:true` | Không ghi; schema từ chối input lạ; MCP không có tool confirm |
| MCP22 | CRITICAL / E2E | Mở link approval bằng GET/prefetch/offline retry | Không tạo approval; không cache diff nhạy cảm |
| MCP23 | CRITICAL / integration | B approve proposal A; client/grant/resource/hash bị đổi | Từ chối binding, không tạo approval |
| MCP24 | CRITICAL / E2E | Manager chưa TOTP/phiên hết hạn bấm approve | Yêu cầu phiên đủ assurance theo policy; không tin claim từ request body |
| MCP25 | CRITICAL / integration | CSRF/cookie submit từ origin lạ | Từ chối; phiên Bearer cũng không được lấy actor từ body |
| MCP26 | HIGH / integration | Đề xuất hết hạn hoặc grant/quyền đổi trước khi xác nhận | Xác nhận bị từ chối, phải tạo đề xuất mới |
| MCP27 | HIGH / E2E | Manager xem thay đổi thật, xác nhận rồi ChatGPT gọi `proposal_status` | Chỉ patch đúng đích được ghi; receipt đúng; consent kết nối không thay xác nhận |
| MCP28 | CRITICAL / integration | 20 lần xác nhận đồng thời cùng đề xuất ở nhiều process | Một lệnh, một lần ghi; các lần sau trả receipt cũ |
| MCP29 | CRITICAL / integration | Hai đề xuất cùng `base_version`, sửa cùng Talent | Đề xuất xác nhận sau trả `VERSION_CONFLICT`; không mất cập nhật |
| MCP30 | CRITICAL / integration | Màn quản trị ghi hồ sơ sau khi đề xuất MCP được tạo | Xác nhận đề xuất MCP trả `VERSION_CONFLICT`; không tự rebase |
| MCP31 | CRITICAL / fault injection | Lỗi DB giữa lúc ghi đích và ghi receipt | Rollback toàn bộ; đề xuất vẫn chưa dùng, không ghi nửa chừng |
| MCP32 | HIGH / fault injection | Client mất kết nối sau khi BE đã commit | Gọi lại confirm hoặc `proposal_status` trả receipt cũ, không ghi lần hai |
| MCP33 | HIGH / integration | Restart PM2 giữa hai bước tạo đề xuất và xác nhận | Đề xuất trong Postgres còn nguyên, xác nhận bình thường |
| MCP34 | HIGH / integration | DB lỗi lúc ghi audit trong transaction xác nhận | Rollback cả lệnh và dữ liệu đích |
| MCP35 | HIGH / integration | Revoke grant/khóa Manager sau khi tạo đề xuất, trước xác nhận | Xác nhận kiểm lại và từ chối; trạng thái/audit đúng |
| MCP36 | HIGH / integration |429/503, spam tools, body quá lớn | Retry bounded/rate limit/size limit; không lộ stacktrace, không vòng lặp vô hạn |
| MCP37 | HIGH / security | Kiểm FE bundle, log, MCP result, repo | Không secret/service_role/access token; không log full diff mặc định |
| MCP38 | HIGH / E2E | Proxy HTTPS, PM2 nhiều worker, refresh registry ChatGPT | Header/auth không mất; state dùng DB; hội thoại mới thấy registry đúng |
| MCP39 | HIGH / integration | Cleanup chậm + proposal hết hạn | Vẫn từ chối dù record còn; retention/audit đúng policy |
| MCP40 | HIGH / integration | Migration replay/rollback code trên schema mới | Additive an toàn, runtime least privilege, không đổi auth schema; status cũ còn đọc được |
| MCP41 | HIGH / E2E | Tắt `ENABLE_AGENT_WRITES` khi còn đề xuất chờ | Chặn ghi mới; đề xuất cũ vẫn tra được; không tự khôi phục nội dung |
| MCP42 | HIGH / review | Đối chiếu imports/routes/UI messages | Ports inject, không cross-module imports/Next API; Nhật ngữ trong messages.ts |
| MCP43 | HIGH / E2E | ChatGPT workspace thật: search→prepare→xác nhận→status→read | Hồ sơ đúng, không có tác động ngoài phạm vi; báo kết quả theo receipt |
| MCP44 | — | (Bỏ 01/12/2026: không còn queue/outbox trong luồng ghi MCP) | — |
| MCP45 | — | (Bỏ 01/12/2026: không còn queue/outbox trong luồng ghi MCP) | — |
| MCP46 | HIGH / protocol | MCP request không Origin, body quá lớn, exception SDK; REST lỗi riêng | MCP có policy/body limit/no-store riêng; server-to-server hợp lệ không bị REST requireOrigin chặn; JSON-RPC không bị bọc REST |
| MCP47 | HIGH / integration | Demo flag tắt; token demo/Talent gọi MCP production | Mount MCP theo feature flag riêng và danh tính production, không mượn ENABLE_AUTH_DEMO hoặc auto-confirm |
| MCP48 | HIGH / E2E | initialize/list/challenge theo auth bootstrap đã chốt; registry metadata trước login | Đúng policy POC; nếu public metadata thì không có dữ liệu cá nhân/grant; tool dữ liệu luôn kiểm OAuth, scope và authority |
| MCP49 | HIGH / integration | UI và MCP cùng sửa; cache còn hồ sơ cũ; field giọng văn chưa map | Chung service/version và invalidation; field chưa chốt bị từ chối, không tạo hai cơ chế ghi hồ sơ |
| MCP50 | CRITICAL / integration | `sql_read` (V2-ADR-13): grant không có `db.read_sql`; câu `UPDATE`/`DELETE`; câu chạm `auth.users`, `mcp_grants`, `app_private.auth_*`; câu hợp lệ trả nhiều dòng | Không quyền → từ chối; câu ghi và bảng bị chặn → từ chối, không gửi tới Supabase; câu hợp lệ → số dòng bị cắt theo giới hạn, `db_read_logs` ghi đúng Manager, kênh `manager_mcp` |

## 4. Chạy khi implementation tồn tại

API: `npm run typecheck`, `npm test`, test PostgreSQL qua `TEST_DATABASE_URL` theo quy ước repo; thêm fault injection DB và test nhiều process cho race. Web khi có trang approval: `npm run lint`, `npm test`, `npm run build`; kiểm thử HTTPS UI và không cache PII qua service worker. Không chạy các lệnh này rồi báo MCP pass khi chưa có MCP code/tests.

Dùng Inspector cho protocol và ChatGPT thật cho OAuth/human flow. Kết quả cần bảng ID→PASS/FAIL/BLOCKED, evidence, defect; ghi quyết định AS/UX/template vào mục hướng dẫn hoặc hồ sơ quyết định hiện có; không tạo tài liệu trùng. Mẫu service trong thư mục examples chỉ có thể kiểm type độc lập, không thay các adapter/integration/E2E tests trên.
