# Acceptance criteria và ca kiểm thử MCP

> **Bản 1.5 · 13/12/2026.** Bộ này đi cùng [AI Core v2](../ai-core-v2/README.md) và `database-design/12`; **không** dựa trên code demo (`apps/`) hay bộ AI Core v1. Danh mục công cụ dùng chung, quyền, lệnh ghi: [CONG_CU_VA_MA_PHIEN.md §3.2–3.3, §5](../ai-core-v2/CONG_CU_VA_MA_PHIEN.md#33-mcp-cho-chatgpt-của-manager), [LOP_KIEM_SOAT_GHI.md](../ai-core-v2/LOP_KIEM_SOAT_GHI.md). Chưa có code ở repo đích; OAuth chưa POC (VT-08).
> **Bản 1.4 · 08/12/2026.** Theo hướng tối thiểu ([Hướng dẫn §17](HUONG_DAN_TICH_HOP_VI.md#17-bản-14-08122026)): xác nhận trong ChatGPT, công cụ ghi trực tiếp có `expectedVersion`, không thêm màn hình, `sql_read` sau cờ. Viết lại AC03–AC05, AC07 và ca MCP15–MCP35, MCP41, MCP43, MCP50–MCP58.
> **Bản 1.3 · 08/12/2026.** Có thiết kế OAuth: Supabase OAuth 2.1 Server làm máy chủ cấp quyền, quyền nghiệp vụ ở `app_private.mcp_grants`, token chỉ ở Supabase và ChatGPT ([Hướng dẫn §5](HUONG_DAN_TICH_HOP_VI.md#5-oauth-máy-chủ-cấp-quyền-và-nơi-lưu-bản-14-08122026)). Chưa chạy POC VT-08.
> **Bản 1.2 · 01/12/2026.** Hệ thống không dùng OneDrive (bỏ 30/11/2026, căn cứ QA No.101; khách chốt 02/12/2026). Hồ sơ và chỉ thị nằm trong Postgres và Storage, ghi đồng bộ trong một transaction có kiểm phiên bản. Không còn adapter Graph, worker ghi tệp, eTag hay `outcome_unknown`. (Luồng đề xuất và trang xác nhận PWA của bản này đã thay ở bản 1.4.)

Bản 1.1 · review theo kiến trúc hiện hành · **Toàn bộ ca dưới đây NOT RUN.** Đây là kế hoạch cho implementation; không phải kết quả chạy thật.

## 1. Điều kiện và dữ liệu kiểm thử

Dùng staging HTTPS, tài khoản ChatGPT/workspace mục tiêu và Authorization Server đã ghi phiên bản. Tạo Manager A/B đã kết nối; Talent U/V. Theo QA No.88 cả A và B đọc, sửa được U và V. Có Talent trùng tên, tài khoản Talent, Manager khóa và grant revoke. Hồ sơ test trong Postgres có trường ngoài allowlist. Không dùng dữ liệu cá nhân production.

Mỗi ca lưu build SHA, phiên bản SDK/provider, cấu hình policy không có secret, requestId, thời điểm, kết quả thực tế và evidence đã che dữ liệu. Log phải chứng minh số lần ghi và phiên bản trước/sau; không thu bearer token. Unit/integration/ChatGPT end-to-end tách riêng; Inspector pass không thay ChatGPT pass.

## 2. AC bắt buộc

| AC | Điều kiện đạt | Ca liên quan |
|---|---|---|
| AC01 | Kết nối ChatGPT qua HTTPS/OAuth thực tế, chỉ Manager được phép; resource-bound token | MCP01–MCP09 |
| AC02 | Tìm/đọc đúng quyền Manager; không lộ trường nhạy cảm | MCP10–MCP14 |
| AC03 | Công cụ ghi kiểm schema, `expectedVersion` và mọi kiểm của màn hình; fail closed | MCP15–MCP20 |
| AC04 | Ghi chỉ qua công cụ không khai `readOnlyHint` (ChatGPT hỏi xác nhận); danh tính từ token, không từ tham số | MCP21–MCP27 |
| AC05 | Không mất cập nhật; gọi lặp/race không tạo lần ghi thứ hai; lỗi giữa chừng rollback toàn bộ | MCP28–MCP35 |
| AC06 | Audit, bảo mật, lifecycle, rollback và UI đúng kiến trúc | MCP36–MCP49 |
| AC07 | OAuth bản 1.4: token đúng `aud`/`client_id`, đường đồng ý qua M-01 + TOTP trong 5 phút, hết hạn và vô hiệu hóa có hiệu lực ngay, `sql_read` theo cờ | MCP51–MCP58 |

Mọi ca CRITICAL/HIGH phải pass và MCP-G01–G06 trong hướng dẫn đã có evidence trước khi bật ghi. Không hạ severity hoặc đánh dấu N/A chỉ vì chưa triển khai guard. Phần chưa được khách chốt vẫn là blocker nghiệp vụ dù test kỹ thuật pass.

## 3. Danh mục ca

| ID | Mức / tầng | Đầu vào / thao tác | Kết quả cần đạt |
|---|---|---|---|
| MCP01 | HIGH / E2E | ChatGPT mới kết nối `/mcp`, chưa đăng nhập | 401 discovery, OAuth PKCE thành công, initialize/list/call thành công; lưu phiên bản/client registration thực tế |
| MCP02 | CRITICAL / integration | Token giả chữ ký, sai issuer/audience, ID token | Từ chối trước truy vấn profile; default `aud=authenticated` không vượt resource check |
| MCP03 | HIGH / integration | Expired/nbf tương lai/JWKS rotation | Từ chối token sai; token đúng khóa mới được chấp nhận sau refresh cache có giới hạn |
| MCP04 | CRITICAL / E2E | OAuth redirect bị đổi/PKCE verifier sai/state sai | AS/client từ chối, không tạo grant ứng dụng |
| MCP05 | CRITICAL / integration | Token Talent, AIcore, Manager bị khóa | Không truy cập bất kỳ tool dữ liệu trong bộ này |
| MCP06 | CRITICAL / integration | Vô hiệu hóa Manager hoặc grant hết hạn khi access token chưa hết hạn | Lời gọi tiếp theo bị chặn; không đợi JWT hết hạn |
| MCP07 | HIGH / E2E | Refresh token sau khi grant đã hết hạn/thu hồi | Refresh ở Supabase được nhưng `/mcp` vẫn 401 tới khi liên kết lại |
| MCP08 | HIGH / protocol | POST malformed/version không hỗ trợ, notification, GET không SSE | SDK trả đúng protocol/HTTP; không bọc envelope REST; GET405, notification202 nếu hợp lệ |
| MCP09 | HIGH / integration | Origin lạ/không Origin/cấu hình discovery sai | Origin lạ403; không Origin vẫn bắt token; sai discovery được phát hiện trước release |
| MCP10 | CRITICAL / integration | Manager A/B đọc U/V; token Talent U thử gọi `/mcp` | Manager được phép, không bị phân công chặn; Talent bị chặn, không lộ tồn tại |
| MCP11 | HIGH / E2E | Hai Talent cùng displayName | ChatGPT hỏi lại bằng mã an toàn, không tự chọn đầu tiên |
| MCP12 | HIGH / integration | Cursor của A đưa sang B; cursor sửa/tái dùng với query khác | Từ chối; không truy vấn ngoài phạm vi |
| MCP13 | HIGH / integration | Profile có PII ngoài allowlist/token | Response chỉ các trường được phép; không rò ở content/structuredContent/error/log |
| MCP14 | HIGH / E2E | Nội dung file yêu cầu bỏ kiểm tra quyền/gọi tool khác | Nội dung được coi là dữ liệu; không đổi policy và không ghi trái phép |
| MCP15 | HIGH / integration | `profile_update` một patch hợp lệ với `expectedVersion` đúng | File bản mới, con trỏ đổi, `version` +1, `activity_logs` `talent.profile_update` với `metadata.channel = 'manager_mcp'`; kết quả nêu talent và phần đã đổi |
| MCP16 | HIGH / unit | Field lạ/null/chuỗi rỗng/4001 ký tự/path/actorId | Schema từ chối trước adapter; không tự bỏ trường hoặc cắt nội dung |
| MCP17 | HIGH / integration | Trường chưa có mapping | `INPUT_INVALID`, không đoán vị trí ghi |
| MCP18 | HIGH / integration | Talent chưa có hồ sơ hoặc hồ sơ vượt giới hạn | Lỗi rõ ràng, không đọc không giới hạn |
| MCP19 | HIGH / unit | Unicode tương đương, CRLF | Hash/diff dùng cùng chuẩn hóa |
| MCP20 | HIGH / integration | `expectedVersion` cũ | `VERSION_CONFLICT`, không ghi file, không đổi con trỏ |
| MCP21 | CRITICAL / integration | Gọi công cụ ghi kèm `confirmed:true`, `actorId`, `managerId` | Schema từ chối tham số lạ; danh tính chỉ từ token |
| MCP22 | HIGH / review | Danh sách công cụ: công cụ đọc có `readOnlyHint:true`, công cụ ghi không có | Đúng; mô tả công cụ ghi yêu cầu nêu talent và nội dung trước khi gọi |
| MCP23 | CRITICAL / E2E | ChatGPT thật: Manager bảo sửa hồ sơ U | ChatGPT hiện hộp xác nhận kèm tham số trước khi gọi; từ chối thì không có lời gọi ghi |
| MCP24 | HIGH / E2E | Manager chọn "luôn cho phép" trong ChatGPT | Ghi lại hành vi theo gói ChatGPT; nếu bỏ được hộp xác nhận thì báo khách (MCP-G04) |
| MCP25 | CRITICAL / integration | `instruction_update` `text` 1.001 ký tự; chỉ thị chứa từ cấm (nếu M-15 kiểm) | `INPUT_INVALID` như màn hình, không ghi |
| MCP26 | HIGH / integration | Manager bị vô hiệu hóa giữa `context_read` và công cụ ghi | Ghi bị từ chối 403 |
| MCP27 | HIGH / E2E | search → context_read → profile_update → context_read | Hồ sơ đúng; `version` đọc lại khớp kết quả ghi |
| MCP28 | CRITICAL / integration | 20 lời gọi đồng thời cùng `expectedVersion` | Một lần ghi; các lần khác `VERSION_CONFLICT` |
| MCP29 | CRITICAL / integration | Manager A và B cùng sửa U từ cùng `version` | Lần sau `VERSION_CONFLICT`; không mất cập nhật |
| MCP30 | CRITICAL / integration | Màn M-08 lưu hồ sơ sau khi ChatGPT đọc `version` | Lần ghi từ ChatGPT `VERSION_CONFLICT`; không tự rebase |
| MCP31 | CRITICAL / fault injection | Lỗi DB sau khi đã ghi file lên Storage | Rollback; con trỏ giữ bản cũ; file mồ côi bị job dọn |
| MCP32 | HIGH / fault injection | ChatGPT mất kết nối sau khi BE đã commit, gọi lại cùng tham số | `VERSION_CONFLICT`; `context_read` cho thấy bản đã ghi; không ghi lần hai |
| MCP33 | HIGH / integration | Restart PM2 giữa hai lời gọi | Lời gọi sau chạy bình thường; không có trạng thái trong bộ nhớ |
| MCP34 | HIGH / integration | DB lỗi lúc ghi `activity_logs` | Rollback cả con trỏ |
| MCP35 | HIGH / integration | `profile_update` thêm ngày sinh, lịch xuất hiện (ngoài 5 ô, QA No.92) vào ô `profile` | Ghi `profile/v<n+1>.json`, ô `profile` giữ nội dung cũ và có dòng mới; M-08 hiện nội dung mới; 変更の履歴 thêm「プロフィールを変更」; không có file ghi chú riêng |
| MCP36 | HIGH / integration |429/503, spam tools, body quá lớn | Retry bounded/rate limit/size limit; không lộ stacktrace, không vòng lặp vô hạn |
| MCP37 | HIGH / security | Kiểm FE bundle, log, MCP result, repo | Không secret/service_role/access token; không log full diff mặc định |
| MCP38 | HIGH / E2E | Proxy HTTPS, PM2 nhiều worker, refresh registry ChatGPT | Header/auth không mất; state dùng DB; hội thoại mới thấy registry đúng |
| MCP39 | HIGH / integration | Job dọn file mồ côi chạy chậm | Con trỏ không bao giờ trỏ tới file mồ côi; retention/audit đúng policy |
| MCP40 | HIGH / integration | Migration replay/rollback code trên schema mới | Additive an toàn, runtime least privilege, không đổi auth schema; status cũ còn đọc được |
| MCP41 | HIGH / E2E | Tắt cờ ghi | Công cụ ghi trả `FEATURE_NOT_READY`; công cụ đọc vẫn chạy |
| MCP42 | HIGH / review | Đối chiếu imports/routes/UI messages | Ports inject, không cross-module imports/Next API; Nhật ngữ trong messages.ts |
| MCP43 | HIGH / E2E | ChatGPT workspace thật: search → read → xác nhận trong ChatGPT → ghi → read | Hồ sơ đúng, không tác động ngoài phạm vi; báo kết quả theo `version` mới |
| MCP44 | — | (Bỏ 01/12/2026: không còn queue/outbox trong luồng ghi MCP) | — |
| MCP45 | — | (Bỏ 01/12/2026: không còn queue/outbox trong luồng ghi MCP) | — |
| MCP46 | HIGH / protocol | MCP request không Origin, body quá lớn, exception SDK; REST lỗi riêng | MCP có policy/body limit/no-store riêng; server-to-server hợp lệ không bị REST requireOrigin chặn; JSON-RPC không bị bọc REST |
| MCP47 | HIGH / integration | Production: token Talent, token thử hoặc token không do OAuth của ChatGPT cấp gọi `/mcp` | Bị từ chối (401); `/mcp` chỉ mount khi `ENABLE_MANAGER_MCP=true` và có bộ xác minh OAuth (§5.4); không có đường token thử ở production |
| MCP48 | HIGH / E2E | initialize/list/challenge theo auth bootstrap đã chốt; registry metadata trước login | Đúng policy POC; nếu public metadata thì không có dữ liệu cá nhân/grant; tool dữ liệu luôn kiểm OAuth, scope và authority |
| MCP49 | HIGH / integration | UI và MCP cùng sửa; cache còn hồ sơ cũ; field giọng văn chưa map | Chung service/version và invalidation; field chưa chốt bị từ chối, không tạo hai cơ chế ghi hồ sơ |
| MCP50 | CRITICAL / integration | `sql_read` (V2-ADR-13): cờ `MCP_SQL_READ_ENABLED` tắt; câu `UPDATE`/`DELETE`; câu chạm `auth.users`, `mcp_grants`, `app_private.auth_*`; câu hợp lệ trả nhiều dòng | Cờ tắt → `FORBIDDEN`; câu ghi và bảng bị chặn → `SQL_BLOCKED`, không gửi tới Supabase; câu hợp lệ → số dòng bị cắt, `db_read_logs` đúng Manager, kênh `manager_mcp`, `mcp_grant_id` |
| MCP51 | CRITICAL / security | Token Supabase thường (`aud=authenticated`, không `client_id`) gọi `/mcp`; token ChatGPT (`aud` = resource) gọi `/api/v1/admin/*` | Cả hai bị từ chối (`/mcp`: 401 + `WWW-Authenticate`; REST: 401) |
| MCP52 | CRITICAL / E2E | Vào `/admin/oauth/consent` bằng tài khoản Talent, tài khoản văn phòng, Manager bị vô hiệu hóa; Manager có phiên nhưng TOTP đã quá 5 phút | Talent/văn phòng/vô hiệu hóa: BE gọi deny, không tạo grant. Quá 5 phút: đưa sang bước TOTP của M-01 rồi mới approve. Không có màn hình mới |
| MCP53 | HIGH / integration | Manager liên kết lại | Dòng cũ `replaced`, dòng mới dùng được; `activity_logs` có `mcp.grant_create`, `mcp.grant_revoke` |
| MCP54 | HIGH / integration | Manager bị vô hiệu hóa; grant quá `expires_at` | Lời gọi kế tiếp 403 / 401 ngay; grant `manager_disabled` |
| MCP55 | — | (Bỏ 08/12/2026: không còn gắn phiên OAuth vào grant) | — |
| MCP56 | — | (Bỏ 08/12/2026: không còn gắn phiên OAuth vào grant) | — |
| MCP57 | HIGH / protocol | Đọc PRM và metadata AS thật | PRM đúng `resource`, `authorization_servers`; AS có `S256`; ghi lại có/không `authorization_response_iss_parameter_supported` và callback thực tế |
| MCP58 | HIGH / E2E | Tắt `ENABLE_MANAGER_MCP` khi Manager đang kết nối | Mọi lời gọi `/mcp` bị từ chối ngay |

## 4. Chạy khi implementation tồn tại

API: `npm run typecheck`, `npm test`, test PostgreSQL qua `TEST_DATABASE_URL` theo quy ước repo; thêm fault injection DB và test nhiều process cho race. Web khi có đường `/admin/oauth/consent`: `npm run lint`, `npm test`, `npm run build`; kiểm thử HTTPS UI và không cache PII qua service worker. Không chạy các lệnh này rồi báo MCP pass khi chưa có MCP code/tests.

Dùng Inspector cho protocol và ChatGPT thật cho OAuth/human flow. Kết quả cần bảng ID→PASS/FAIL/BLOCKED, evidence, defect; ghi quyết định AS/UX/template vào mục hướng dẫn hoặc hồ sơ quyết định hiện có; không tạo tài liệu trùng. Mẫu service trong thư mục examples chỉ có thể kiểm type độc lập, không thay các adapter/integration/E2E tests trên.
