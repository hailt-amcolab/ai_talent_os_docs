> **Bản 1.5 · 13/12/2026.** Bộ này đi cùng [AI Core v2](../ai-core-v2/README.md) và `database-design/12`; **không** dựa trên code demo (`apps/`) hay bộ AI Core v1. Danh mục công cụ dùng chung, quyền, lệnh ghi: [CONG_CU_VA_MA_PHIEN.md §3.2–3.3, §5](../ai-core-v2/CONG_CU_VA_MA_PHIEN.md#33-mcp-cho-chatgpt-của-manager), [LOP_KIEM_SOAT_GHI.md](../ai-core-v2/LOP_KIEM_SOAT_GHI.md). Chưa có code ở repo đích; OAuth chưa POC (VT-08).
<!-- DELIVERY24112026 -->
> **Bản 1.4 · 08/12/2026.** Hướng tối thiểu: không thêm màn hình (đăng nhập qua M-01, đường đồng ý không có giao diện, cắt kết nối bằng hết hạn hoặc vô hiệu hóa Manager); Manager xác nhận ngay trong ChatGPT, công cụ ghi chạy trực tiếp có `expectedVersion`; bỏ trang xác nhận PWA, `proposal_status`, capability theo kết nối và việc gắn phiên OAuth; giữ `sql_read` sau cờ `MCP_SQL_READ_ENABLED` (§5–§8, §17).
> **Bản 1.3 · 08/12/2026.** Có thiết kế OAuth: Supabase OAuth 2.1 Server làm máy chủ cấp quyền, quyền nghiệp vụ ở `app_private.mcp_grants`, token chỉ ở Supabase và ChatGPT ([Hướng dẫn §5](HUONG_DAN_TICH_HOP_VI.md#5-oauth-máy-chủ-cấp-quyền-và-nơi-lưu-bản-14-08122026)). Chưa chạy POC VT-08.
> **Bản 1.2 · 01/12/2026.** Hệ thống không dùng OneDrive (bỏ 30/11/2026, căn cứ QA No.101; khách chốt 02/12/2026). Hồ sơ và chỉ thị nằm trong Postgres và Storage, ghi đồng bộ trong một transaction có kiểm phiên bản. Không còn adapter Graph, worker ghi tệp, eTag hay `outcome_unknown`. (Luồng đề xuất và trang xác nhận PWA của bản này đã thay ở bản 1.4.)

## Cập nhật nguồn24/11 — đối chiếu25/11/2026

Phần cập nhật này thay nhận định cũ trên đúng chủ đề bên dưới; giữ nội dung trước để truy vết. Báo cáo và hash nằm ở `docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md` của repo tài liệu (lịch sử; agent không cần đọc). Chưa là baseline/AC đã duyệt.

### AI agent và dữ liệu

G/H ghi xác nhận24/11: AI Coach là agent đọc/ghi Supabase; nhận chỉ thị, khen, đề xuất và ghi tiến độ Challenge, nhập chỉ thị qua hội thoại M-17 trong phạm vi; dữ liệu trong DB có backup; Adesso trả token và chỉnh prompt; không bảo đảm phán đoán đúng. J101 là phân vai NỘI BỘ25/11: OS nhập dữ liệu dịch vụ ngoài; agent quyết định giờ rồi ghi lịch để OS thực thi.

**Còn mở/giới hạn:** YK3 §2-5/3-3/3-8/AC chưa đồng bộ. Không suy agent được SQL tùy ý hoặc bỏ kiểm quyền. Byte ảnh/video chốt lưu ở Supabase Storage private (quyết định người dùng 30/11/2026, trong phạm vi QA No.8 cho phép); Hệ thống không dùng OneDrive (bỏ 30/11/2026; khách chốt 02/12/2026); hồ sơ, chỉ thị, số liệu chỉ nằm trong Postgres. Căn cứ: `QA Q&A!G101:J101 (No.101)`; `EV-1311`; QA No.101;TR-2-1;TR-2-2;TR-2-3;TR-2-4;TR-3-1;TR-3-2;TR-3-5;TR-8-8.

<!-- /DELIVERY24112026 -->

# Hướng dẫn triển khai MCP để gọi từ ChatGPT

Bản 1.5 · 13/12/2026 (đi cùng AI Core v2); bản gốc 19/11/2026 · **Chưa có code ở repo đích; chưa kiểm chứng kết nối ChatGPT thật (VT-08).**

## 0. Kết quả review và mức sẵn sàng

**Chưa có code ở repo đích.** Cần viết: `/mcp` (Streamable HTTP, SDK MCP chính thức `@modelcontextprotocol/sdk`), bảng `app_private.mcp_grants` (12 §5.4), xác minh token OAuth (§5.4), công cụ theo §7 qua Control Plane của AI Core v2. Chưa có Authorization Server và token OAuth thật (VT-08). Code demo trong repo tài liệu (`apps/`) không phải căn cứ.

| Điểm kiểm | Kết luận hiện hành |
|---|---|
| Backend | Hono/TypeScript trong repo BE đích (`ai-talent-os-be`), cùng process API ([AI Core v2 KIEN_TRUC §1](../ai-core-v2/KIEN_TRUC.md#1-thành-phần)); MCP endpoint và màn hình dùng chung service hồ sơ. FE không có API routes/server actions. |
| MCP server và Agent | MCP SDK phía server cung cấp tool cho ChatGPT. AI của hệ thống chạy bằng Codex trong AI Core v2 (V2-ADR-01), tách khỏi `/mcp`. `/mcp` không gọi model nào: ChatGPT của Manager tự là AI, BE chỉ chạy công cụ. |
| Quyền Manager | QA hiện hành No.88 G88/H88: mọi Manager cùng cập nhật mọi Talent. Không tạo ACL theo assign/category để chặn cập nhật mặc định. Từ bản 1.4 grant không mang danh sách quyền riêng: mọi Manager còn hiệu lực dùng cùng bộ công cụ (§5.4). No.87/88 còn lệch cách gửi thông báo. |
| UI và dữ liệu mới | BF19 trang PDF18, SD-M19 M-15 trang20/M-21 trang26 đã mô tả quản trị và ChatGPT cùng cập nhật; dữ liệu nằm trong Postgres, không có file ngoài để sửa trực tiếp. Mapping năm nhóm thông tin/giọng văn và điều kiện AI chạy còn KS No.39/QA No.92; không tự mở thêm field từ hình màn. |
| Ghi dữ liệu | Xác nhận chạy lệnh Control Plane đồng bộ trong một transaction Postgres, kiểm `expectedVersion` ([AI Core v2 LOP_KIEM_SOAT_GHI §3](../ai-core-v2/LOP_KIEM_SOAT_GHI.md#3-lệnh)). Không queue, worker hay outbox cho việc ghi hồ sơ/chỉ thị. |
| Protocol/client | 2025-11-25 là baseline có chủ đích, không tuyên bố phiên bản mới nhất. POC ghi protocol thực tế, SDK, cơ chế discovery và khả năng của workspace ChatGPT mục tiêu; không nâng revision bằng suy đoán. |
| Mỗi Talent một Project | Đây là mô tả workflow nguồn cần giữ theo phạm vi. Không coi MCP tự tạo, nhận diện hoặc ràng buộc ChatGPT Project; Project không phải chứng cứ quyền. Hỗ trợ thực tế phải kiểm với workspace/khách theo MCP-G02. |

Phần còn chặn ghi production: AS/client registration/resource audience chưa POC; template/field mapping chưa chốt; hành vi hộp xác nhận của ChatGPT chưa POC (§6); chưa kiểm parser, DB/outbox/worker và reconciliation. Nội dung này là review của tác giả, không ký Independent Verification hoặc làm gate PASS.

## 1. Căn cứ và giới hạn

| Nội dung | Nguồn gốc | Kết luận dùng trong đặc tả |
|---|---|---|
| Manager nhập/sửa hồ sơ, định hướng, sở thích, sở trường, mục tiêu tương lai qua ChatGPT | YK2 §2-6, §6-4 chức năng 2-3, §7-1 | Phạm vi nghiệp vụ có căn cứ; không đồng nghĩa đã chốt template và validation |
| Hiện đích và nội dung, Manager xác nhận trước khi ghi | YK2 §6-4 chức năng 2-3 | Điều kiện bắt buộc của thao tác ghi |
| Chỉ Manager thay đổi thông tin | YK2 UC-02, §7-1 | Talent và AIcore không tự được quyền gọi công cụ ghi |
| Mỗi Talent một Project ChatGPT liên kết OneDrive | YK2 §2-6, UC-01/UC-02 phần 前提 | Phần liên kết OneDrive không còn áp dụng (bỏ OneDrive 30/11/2026, QA No.101; khách chốt 02/12/2026); không tự thay bằng một connector chung mà coi như khách đã chốt |
| Hướng MCP | QA sheet Q&A No.45, dẫn báo giá 前提条件A4 | Có căn cứ định hướng; chưa đối chiếu bản báo giá ký độc lập; không kết luận phạm vi thương mại |
| Màn nhập thông tin trong ứng dụng | SD-M19 M-21 trang PDF26, M-15 trang20; BF19 trang18; KS sheet20261120 No.39; QA No.92 | UI và ChatGPT gọi cùng service; mapping/validation còn mở, không coi màn nhập chưa tồn tại về mặt yêu cầu |

Tên nguồn (YK2, SD-M19, BF19, KS, QA) là tài liệu của khách trong repo tài liệu; agent không cần đọc. SCD 2-3, S02-01/S02-04 và workbook15 là truy vết nội bộ, không phải bằng chứng duyệt. OAuth, tên tool, hạn mức và bảng lưu dưới đây là **quyết định thiết kế đề xuất của đội**, cần review kỹ thuật. Xác nhận trong ChatGPT và việc không thêm màn hình là quyết định của người dùng ngày 08/12/2026, cần báo khách.

## 2. Phạm vi tối thiểu

Xây MCP nghiệp vụ trên BE hiện có: tìm Talent được phép, đọc phần hồ sơ cần sửa, ghi sau khi Manager xác nhận trong ChatGPT (§6). Hồ sơ là file trên Storage, con trỏ ở `talent_profiles` (`database-design/12` §4.4); lịch sử ở `activity_logs`.

Đề xuất allowlist trường: `profile`, `direction`, `hobbies`, `skills`, `futureGoal` (văn bản mục tiêu dài hạn, không phải chỉ tiêu followers). Năm nhóm dự kiến của SD-M19 M-21 còn có giọng văn; `hobbies`/`skills` là cách tách kỹ thuật, chưa coi tương đương mọi trường nguồn. Bản 1.4 thêm chỉ thị AI (`instruction_update`, theo [SD-M18]); thông tin ngoài 5 ô (QA No.92) ghi vào ô `profile` bằng `profile_update`, không có công cụ hay file ghi chú riêng; giọng văn chưa hỗ trợ nếu chưa có mapping. Mapping sang template phải được chốt theo S02-04, KS No.39 và QA No.92 trước khi mở ghi. Chưa có mapping thì preview trả `PROFILE_TEMPLATE_UNAVAILABLE`, không đoán vị trí.

Không cung cấp ghi đè thô bản ghi, sửa quyền, duyệt đơn, thanh toán, đăng SNS, đổi KPI, challenge, AI memory hoặc xuất dữ liệu hàng loạt (danh mục hiện hành: §7). Mở rộng sau bằng công cụ được review riêng. Không dùng tên Project hoặc lời nhắn của mô hình để xác định quyền.

**Phần mở rộng chưa thuộc MVP:** mục tiêu/challenge và thống kê SNS có căn cứ riêng nhưng phải thêm schema/AC theo từng use case. Việc chưa có tool trong MVP không có nghĩa khách đã bỏ chức năng. Dùng cùng service với quản trị; `sql_read` chỉ đọc, không thay công cụ ghi còn thiếu.

## 3. Kiến trúc và vị trí mã khi triển khai

```mermaid
sequenceDiagram
  actor M as Manager
  participant C as ChatGPT
  participant A as Supabase Auth (AS)
  participant B as Hono MCP /mcp
  participant P as Command handler (chung với màn hình)
  participant D as Postgres + Storage
  M->>C: Yêu cầu sửa hồ sơ/chỉ thị Talent
  C->>A: OAuth + PKCE, Manager đăng nhập M-01 + TOTP (§5.3)
  A-->>C: Access token cho resource MCP
  C->>B: talent_search / context_read (trả version)
  C->>M: Hộp xác nhận của ChatGPT: talent, nội dung mới
  M->>C: Đồng ý
  C->>B: profile_update (expectedVersion, patch)
  B->>P: Kiểm token + grant + Manager → lệnh
  P->>D: File bản mới + đổi con trỏ nếu version = expectedVersion + activity_logs
  P-->>B: version mới hoặc VERSION_CONFLICT
  B-->>C: Kết quả
```

| Vị trí trong repo BE đích (cần viết) | Trách nhiệm |
|---|---|
| `src/mcp/server.ts` | Registry công cụ kênh `manager_mcp`, transport Streamable HTTP, error handler của SDK |
| `src/mcp/auth.ts` | Xác minh token OAuth và `mcp_grants` ở mỗi lời gọi (§5.4) |
| `src/ai-codex/mcp-gateway/read-core.ts` | `talent_search`, `context_read`, `file_read` dùng chung với công cụ của M-17 ([AI Core v2 RUNTIME §9](../ai-core-v2/RUNTIME_CODEX.md#9-cấu-trúc-mã)) |
| `sql_read` | API chuyển câu SQL sang cổng nội bộ của worker; worker lọc, ghi `db_read_logs`, gọi Supabase MCP ([CONG_CU_VA_MA_PHIEN.md §3.3](../ai-core-v2/CONG_CU_VA_MA_PHIEN.md#33-mcp-cho-chatgpt-của-manager)). Token Supabase chỉ ở worker |
| `src/control/` | ActorContext, bảng quyền, CommandBus ([LOP_KIEM_SOAT_GHI.md](../ai-core-v2/LOP_KIEM_SOAT_GHI.md)); lệnh `talent_profile.update`, `ai_instruction.write` ghi có điều kiện `version` |
| Điểm gắn của app (composition root) | Mount `/mcp` khi `ENABLE_MANAGER_MCP=true` và có bộ xác minh OAuth |
| FE: đường dẫn `/admin/oauth/consent` | Chỉ điều hướng: chưa đăng nhập → M-01, rồi gọi approve (§5.3); không có giao diện riêng |
| Tệp câu chữ của FE | Toàn bộ câu hiển thị |

Giữ Node/TypeScript/Hono theo kiến trúc. Module MCP không import trực tiếp module Auth hay module nghiệp vụ; đi qua Control Plane và inject ở composition root. FE chỉ gọi REST BE qua một client API duy nhất; không thêm Next API routes/server actions. Secret và token chỉ ở BE. Không cần OpenAI API key để ChatGPT gọi endpoint MCP này; tính năng AI khác có cấu hình riêng.

Dùng SDK MCP chính thức, khóa phiên bản tương thích Node hiện hữu trong lockfile khi làm POC. Không đưa dependency vào app chỉ để hoàn thành tài liệu. Không tự viết parser JSON-RPC/OAuth server.

## 4. Transport và HTTP contract

Baseline kiểm thử ban đầu (không khẳng định mới nhất): MCP revision **2025-11-25**, Streamable HTTP, endpoint canonical ví dụ `https://api.example.jp/mcp`. SDK thương lượng version; từ chối version không hỗ trợ, không giả định client luôn gửi bản mới nhất.

- `POST /mcp`: JSON-RPC theo SDK, nhận `application/json`, hỗ trợ negotiation `Accept: application/json, text/event-stream`. Không bọc response bằng envelope REST.
- Đợt đầu chọn stateless, không cần server push: `GET /mcp` trả 405 nếu không triển khai SSE; notification hợp lệ có thể trả 202 rỗng. Không dùng SSE transport cũ làm mặc định.
- Public discovery: `GET /.well-known/oauth-protected-resource/mcp`. Trả `resource` bằng chính canonical MCP URI và `authorization_servers` từ cấu hình đã kiểm chứng. Không yêu cầu đăng nhập để đọc discovery.
- Chính sách bootstrap: chọn và kiểm bằng POC giữa bảo vệ toàn endpoint bằng OAuth hoặc chỉ công khai metadata/initialize/list cho client discovery. Nếu có registry công khai thì chỉ trả mô tả tĩnh, không dữ liệu Talent/capability cá nhân; mọi tool dữ liệu vẫn bắt token/quyền. Không để SDK tự trả danh sách khác scope mà không có chủ đích. Tool `securitySchemes` và OAuth scopes phải phản ánh AS thực tế, không tạo scope mới chỉ để client hiển thị consent.
- Thiếu/sai token khi truy cập phần được bảo vệ: HTTP401 kèm `WWW-Authenticate: Bearer resource_metadata="https://api.example.jp/.well-known/oauth-protected-resource/mcp"`. Không trả HTML login hoặc redirect thay JSON-RPC.
- Kiểm tra Origin khi có; Origin ngoài allowlist trả403. Client server-to-server không có Origin vẫn phải xác thực. CORS không thay authorization; không wildcard credentials.
- Reverse proxy phải chuyển Authorization, Accept và các MCP header, không cache response riêng tư hoặc buffer stream nếu bật SSE sau này. JSON-RPC malformed/unknown method dùng lỗi protocol do SDK; tham số tool sai bị schema từ chối.

[Chuẩn transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) và [authorization](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization) là chuẩn tham chiếu, không phải bằng chứng endpoint dự án đã đáp ứng.

## 5. OAuth: máy chủ cấp quyền và nơi lưu (bản 1.4, 08/12/2026)

**Hướng tối thiểu (người dùng chốt 08/12/2026):** không thêm màn hình nào ngoài màn đã có trong [SD-M18]. Căn cứ phạm vi: báo giá mục 10 「ChatGPT からの情報の登録」 (機能番号 2-3) và tiền đề A4 ghi「マネージャーごとにMCP接続用の認証情報を発行して、AI育成OS側で利用者を特定します」, nên hệ thống **phải biết Manager nào đang gọi**; báo giá không có màn hình riêng cho việc kết nối.

ChatGPT là OAuth client, `/mcp` là resource server, **Supabase OAuth 2.1 Server của chính project** là máy chủ cấp quyền (AS). Supabase chỉ đóng vai kiểm đăng nhập, vì tài khoản Manager (mật khẩu, TOTP) nằm ở đó; ChatGPT không nối thẳng vào database, mọi lần đọc ghi đều qua BE. Tài liệu chính thức đã đọc ngày 08/12/2026:
- Supabase: [getting started](https://supabase.com/docs/guides/auth/oauth-server/getting-started), [oauth-flows](https://supabase.com/docs/guides/auth/oauth-server/oauth-flows), [token-security](https://supabase.com/docs/guides/auth/oauth-server/token-security), [mcp-authentication](https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication).
- OpenAI: [Authentication](https://developers.openai.com/apps-sdk/build/auth), [Connect from ChatGPT](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt).

Các trang này không ghi ngày. Supabase ghi rõ OAuth 2.1 Server **đang beta**, có ở mọi gói, không tính phí thêm. Vì vậy mọi điểm dưới đây phải qua POC VT-08 trước khi dùng dữ liệu thật.

### 5.1. ChatGPT cần gì, Supabase có gì, mình làm gì

| ChatGPT cần | Supabase (theo tài liệu) | Cách làm |
|---|---|---|
| Luồng authorization code + PKCE `S256`; metadata AS phải có `code_challenge_methods_supported` chứa `S256` | OAuth 2.1 (bắt PKCE). Metadata ở `https://<ref>.supabase.co/.well-known/oauth-authorization-server/auth/v1` | **[POC]** đọc metadata thật, kiểm có `S256` |
| Đăng ký client: CIMD, DCR, hoặc client định sẵn | Không có CIMD. Có DCR nhưng cho **mọi** client tự đăng ký. Có đăng ký tay (Dashboard → Authentication → OAuth Apps) | Đăng ký tay **một** client `confidential` "ChatGPT (AI育成OS)". **Tắt DCR.** `client_id` và bí mật chỉ nhập vào ChatGPT |
| Callback `https://chatgpt.com/connector_platform_oauth_redirect` nếu AS trả `iss` (RFC 9207); nếu không, mỗi kết nối một địa chỉ `https://chatgpt.com/connector/oauth/{callback_id}` | Redirect URI phải khớp chính xác | **[POC]** xem metadata có `authorization_response_iss_parameter_supported`. Không có thì AMCOLAB chép callback ChatGPT hiện ra vào client. Khuyến nghị một kết nối cấp workspace (ChatGPT Business, gói báo giá dự tính) → một callback |
| Gửi `resource=<URL MCP>`; token phải có `aud` = resource | `aud` mặc định `authenticated`. Custom Access Token Hook nhận `client_id`, đổi được `aud` | Hook: `client_id` = client ChatGPT thì `aud = MCP_RESOURCE_URI`; token khác giữ nguyên. Đã có hook thì gộp vào cùng hàm. **[POC]** Supabase có nhận tham số `resource` không |
| Scope trong `scopes_supported` | Chỉ `openid`, `email`, `profile`, `phone`; không có scope tùy biến | Khai `scopes_supported: ["email"]`. Quyền nghiệp vụ = quyền Manager, không ở scope |
| Token hết hạn, làm mới | Access token 3.600 giây; có refresh token | ChatGPT tự làm mới. BE không lưu token |

### 5.2. Dữ liệu nằm ở đâu

| Dữ liệu | Nơi lưu | Ai đọc |
|---|---|---|
| Client "ChatGPT": `client_id`, bí mật, redirect URI | Supabase Auth | Bí mật chỉ ở ChatGPT và kho bí mật của AMCOLAB; không ở DB nghiệp vụ, `.env` của BE hay FE |
| Mã cấp quyền, phiên OAuth, refresh token | Supabase Auth (bảng nội bộ schema `auth`) | Chỉ Supabase. Hệ thống không đọc, không FK vào |
| Access token, refresh token phía người dùng | ChatGPT (OpenAI) | — |
| Kết nối của từng Manager: lúc đồng ý, hạn, thu hồi | `app_private.mcp_grants` (`database-design/12` §5.4) | BE, mọi lời gọi `/mcp` |
| Cấu hình | Biến môi trường BE: `MCP_RESOURCE_URI`, `MCP_AUTH_ISSUER`, `MCP_OAUTH_CLIENT_ID`, `MCP_GRANT_DAYS`, `MCP_SQL_READ_ENABLED` | Không có bí mật: JWKS công khai |
| Đếm tần suất | Redis, khóa theo `manager_id` | BE |
| Lịch sử kết nối và thay đổi | `activity_logs`: `mcp.grant_create`, `mcp.grant_revoke`; mỗi lần ghi qua ChatGPT ghi `action` như màn hình (`talent.profile_update`, `ai_instruction.*`) với `metadata.channel = 'manager_mcp'` | Màn nhật ký có sẵn |
| Nhật ký xem talent, nhật ký SQL | `manager_view_logs` (QA No.7); `db_read_logs` kênh `manager_mcp` | Màn nhật ký có sẵn |

### 5.3. Luồng kết nối (không thêm màn hình)

```mermaid
sequenceDiagram
  actor M as Manager
  participant C as ChatGPT
  participant S as Supabase Auth (AS)
  participant F as FE màn quản lý
  participant B as BE (Hono)
  C->>B: POST /mcp (chưa có token)
  B-->>C: 401 + WWW-Authenticate resource_metadata
  C->>S: /auth/v1/oauth/authorize (PKCE S256, resource)
  S-->>F: /admin/oauth/consent?authorization_id=… (đường dẫn không có giao diện)
  F->>M: M-01 ログイン（二段階認証）: mật khẩu + TOTP
  F->>B: POST /api/v1/admin/mcp/authorizations/{id}/approve
  B->>B: kiểm Manager, TOTP trong 5 phút; tạo mcp_grants, thu hồi dòng cũ
  B->>S: approve (token của Manager)
  S-->>F: redirect_url → ChatGPT
  C->>S: /auth/v1/oauth/token (code + verifier + resource)
  S-->>C: access token (aud = /mcp) + refresh token
  C->>B: POST /mcp (Bearer)
```

1. **Một lần, AMCOLAB làm:** bật OAuth Server; đặt authorization path `/admin/oauth/consent` (Supabase ghép với Site URL; **[POC]** nếu Site URL là origin của app Talent thì đường dẫn đặt ở đó, chỉ Manager dùng được); đăng ký client; tắt DCR; cài hook `aud`.
2. **Mỗi Manager một lần (lặp lại khi hết hạn):** thêm kết nối trong ChatGPT (URL `https://<api>/mcp`, OAuth, `client_id` và bí mật; với kết nối cấp workspace thì admin workspace nhập một lần, Manager chỉ bấm liên kết).
3. ChatGPT nhận `401`, đọc Protected Resource Metadata (PRM) và metadata AS, mở trình duyệt tới Supabase; Supabase chuyển tới `/admin/oauth/consent`.
4. **`/admin/oauth/consent` không có giao diện riêng.** FE chỉ điều hướng:
   - Chưa có phiên Manager, hoặc lần xác minh TOTP đã quá 5 phút (`auth_session_registry.mfa_verified_at`): đưa sang **M-01** (đăng nhập + TOTP, màn đã có trong [SD-M18]) kèm đường quay lại. Có thể thêm một dòng chữ 「ChatGPTと連携します」 trên M-01 khi đi từ đường này **[Đề xuất]**; không bắt buộc.
   - Có phiên đủ điều kiện: gọi `approve`, rồi chuyển trình duyệt tới `redirect_url` Supabase trả về.
   - Talent, tài khoản văn phòng, Manager bị vô hiệu hóa: BE gọi `deny`, FE hiện trang lỗi chung có sẵn.
5. `approve`: một giao dịch tạo `mcp_grants` mới (`expires_at = now + MCP_GRANT_DAYS`), thu hồi dòng còn hiệu lực cũ của cùng Manager (`replaced`), ghi `activity_logs`; sau đó gọi Supabase. Supabase lỗi thì dòng mới vẫn vô hại: không có token nào đi kèm.

**Vì sao đồng ý tự động vẫn chấp nhận được:** client đăng ký tay, redirect URI chỉ là địa chỉ của chatgpt.com, bí mật client chỉ AMCOLAB và admin workspace ChatGPT của khách giữ, và Manager phải tự nhập TOTP trong 5 phút trước đó. Phần còn lại: ai có bí mật client và lừa được Manager đăng nhập qua link của họ thì nhận được quyền của Manager đó. Giữ bí mật client như mật khẩu quản trị; nghi lộ thì đổi bí mật trên Supabase (mọi kết nối phải liên kết lại).

**[POC]** BE gọi được `getAuthorizationDetails`, `approveAuthorization`, `denyAuthorization` từ phía server bằng access token của Manager. Quy tắc dự án là chỉ BE gọi Supabase Auth (`supabase-db-auth-spec` §1). Nếu Supabase chỉ cho gọi từ trình duyệt, cần ngoại lệ có Tech Lead duyệt cho riêng đường dẫn này.

### 5.4. Kiểm ở mỗi lời gọi `/mcp`

Bộ xác minh riêng cho `/mcp`, **không** dùng guard REST (guard REST đòi `auth_session_registry`, phiên OAuth không có ở đó).

1. JWT trong header `Authorization`: chữ ký JWKS của Supabase (có cache), `RS256`/`ES256`, `iss = MCP_AUTH_ISSUER`, `aud = MCP_RESOURCE_URI`, `exp`/`nbf`, `client_id = MCP_OAUTH_CLIENT_ID`. Sai → HTTP `401` + `WWW-Authenticate: Bearer resource_metadata="<origin>/.well-known/oauth-protected-resource"`.
2. `sub` là Manager còn hiệu lực (đọc DB mỗi lần). Không → `403`.
3. Có `mcp_grants` của Manager đó, đúng `client_id`, chưa thu hồi, chưa hết hạn. Không → `401` như bước 1, để ChatGPT mời liên kết lại.
4. Đếm tần suất theo Manager (Redis). Cập nhật `last_used_at` tối đa 1 lần/phút.

Mọi Manager còn hiệu lực dùng được mọi công cụ ở §7 (QA No.88: mọi Manager cùng cập nhật mọi talent); riêng `sql_read` theo cờ `MCP_SQL_READ_ENABLED` chung cho mọi Manager. Không có danh sách quyền riêng cho từng kết nối.

**Chiều ngược lại:** guard REST của `/api/v1/*` từ chối mọi token có claim `client_id`, để token của ChatGPT không gọi được API của màn hình.

### 5.5. Hết hạn và cắt kết nối (không có màn hình riêng)

| Tình huống | Làm gì | Hiệu lực |
|---|---|---|
| Hết `expires_at` | Lời gọi nhận `401`, ChatGPT mời liên kết lại, Manager đăng nhập M-01 | Mặc định 30 ngày (`MCP_GRANT_DAYS`, **[Đề xuất]**, hỏi khách cùng MCP-G05) |
| Manager bị vô hiệu hóa (màn quản lý Manager đã có) | Cùng giao dịch vô hiệu hóa: thu hồi mọi grant của người đó (`manager_disabled`) | Ngay (§5.4 bước 2) |
| Manager liên kết lại | Dòng cũ `replaced` | Kết nối mới dùng được ngay |
| Sự cố, cần cắt mọi kết nối | Tắt `ENABLE_MANAGER_MCP` (hoặc chỉ `MCP_SQL_READ_ENABLED`); nghi lộ bí mật client thì đổi bí mật trên Supabase | Ngay |

Không có màn danh sách kết nối hay nút ngắt riêng cho từng kết nối. Cần thêm thì là yêu cầu thay đổi, hỏi khách trong MCP-G04 (No.45).

### 5.6. Endpoint của BE

| Endpoint | Ai gọi | Nội dung |
|---|---|---|
| `GET /.well-known/oauth-protected-resource` và `/.well-known/oauth-protected-resource/mcp` | ChatGPT, không cần đăng nhập | `{ "resource": MCP_RESOURCE_URI, "authorization_servers": [MCP_AUTH_ISSUER], "scopes_supported": ["email"], "bearer_methods_supported": ["header"] }` |
| `POST /mcp` | ChatGPT | §4, kiểm §5.4 |
| `POST /api/v1/admin/mcp/authorizations/{authorizationId}/approve` · `/deny` | Đường dẫn `/admin/oauth/consent` (phiên Manager `aal2`) | Trả `redirect_url` của Supabase |

`MCP_RESOURCE_URI` là URL đầy đủ của endpoint, ví dụ `https://api.<tên miền>/mcp`. **[POC]** ChatGPT gửi `resource` đúng chuỗi này hay origin không có `/mcp`; hook đặt `aud` theo đúng chuỗi ChatGPT gửi và PRM trả.

### 5.7. Khi POC không đạt

Chặn phát hành nếu một trong các điểm sau không đạt: metadata không có `S256`; Supabase từ chối tham số `resource`; hook không đặt được `aud` riêng cho client ChatGPT; không gọi được hàm đồng ý (từ BE hoặc theo ngoại lệ được duyệt).

Khi chặn, lập ADR chọn một AS có sẵn chuẩn (hỗ trợ RFC 8707, RFC 9207, CIMD), nối với tài khoản Supabase qua OIDC. `mcp_grants` giữ nguyên nghĩa. Không tự viết OAuth server trong Hono, không tắt kiểm `aud`.

### 5.8. Việc của POC VT-08

1. Bật OAuth Server trên Supabase dev; đọc metadata thật (`S256`, `authorization_response_iss_parameter_supported`, `registration_endpoint`).
2. Đăng ký client tay; cài hook `aud`; chạy luồng bằng MCP Inspector rồi bằng ChatGPT thật. Ghi callback thực tế, `resource` ChatGPT gửi, claim của token (`aud`, `client_id`, `sub`).
3. Gọi các hàm đồng ý từ BE bằng token của Manager; đường `/admin/oauth/consent` → M-01 → quay lại chạy đúng.
4. Hết hạn grant, vô hiệu hóa Manager: lời gọi kế tiếp bị từ chối.
5. **Xác nhận trong ChatGPT (§6):** công cụ ghi có hiện hộp xác nhận kèm tham số trước khi gọi không; Manager có tự tắt được việc hỏi lại không ("luôn cho phép"); ghi lại theo gói ChatGPT của khách.
6. Gói ChatGPT của アデッソ (báo giá dự tính ChatGPT Business, 5 Manager; có cho tạo kết nối MCP có ghi không): hỏi khách theo MCP-G02.

Ghi kết quả vào ADR (issuer, endpoint, client, callback, scope, hành vi xác nhận, phiên bản Supabase/SDK). Không ghi bí mật vào ADR.

## 6. Quyền và xác nhận của con người

Mỗi lời gọi công cụ kiểm theo §5.4. Danh tính Manager lấy từ token, **không** từ tham số; không nhận `actorId`, `managerId`, tên Project hay lời của mô hình làm căn cứ quyền (báo giá mục 10: 「ChatGPTから任意のマネージャーIDやOneDriveの保存先を指定する方式にはしません」). Talent, tài khoản văn phòng, AIコーチ bị từ chối cả danh mục. ID không tồn tại và ID ngoài quyền trả cùng `NOT_FOUND_OR_FORBIDDEN`.

**Xác nhận ngay trong ChatGPT (người dùng chốt 08/12/2026).** Nguồn: [YK2] §6-4 chức năng 2-3 (hiện đích và nội dung, Manager xác nhận rồi mới ghi); Dexxa PERM-18 cùng nghĩa.

1. Công cụ ghi (`profile_update`, `instruction_update`) **không** khai `readOnlyHint`, để ChatGPT hiện hộp xác nhận kèm tham số trước khi gọi. Mô tả công cụ yêu cầu ChatGPT nêu tên và mã talent, phần sẽ đổi và nội dung mới trước khi gọi.
2. `profile_update` và `instruction_update` bắt buộc `expectedVersion` (lấy từ `context_read` hoặc `file_read`). BE ghi với điều kiện `version = expectedVersion`. Gọi lại cùng tham số sau khi đã ghi → `VERSION_CONFLICT`, không ghi lần hai. Vì vậy không cần bảng đề xuất hay khóa chống gọi lặp.
3. Mọi kiểm của màn hình vẫn chạy như khi bấm lưu ở M-08/M-15/M-16 (giới hạn 1.000 ký tự của chỉ thị, từ cấm nếu màn có kiểm). Lệnh từ ChatGPT dùng chung command handler với màn hình, không đi đường tắt.
4. Kết quả trả về: talent, phần đã đổi, `version` mới. ChatGPT báo lại theo kết quả này.

**Giới hạn phải ghi nhận:** BE không chứng minh được Manager đã bấm đồng ý trong ChatGPT; hộp xác nhận là của ChatGPT, và Manager có thể đặt "luôn cho phép" (kiểm ở POC §5.8 bước 5). Bù lại: chỉ Manager đã đăng nhập M-01 + TOTP mới có token; mọi lần ghi có `activity_logs` (ai, `metadata.channel = 'manager_mcp'`, trước/sau); chỉ thị AI quay về bản cũ được ở M-16; hồ sơ và ghi chú là file theo phiên bản, không ghi đè. Không có trang xác nhận ngoài ChatGPT.

## 7. Danh mục công cụ và dữ liệu

Phạm vi theo báo giá mục 10 (đăng ký, cập nhật thông tin talent) và [SD-M18] (thông tin talent và chỉ thị AI 「ChatGPT からも確認と変更ができます」), cộng `sql_read` (V2-ADR-13, ngoài báo giá, bật khi khách đồng ý). Dùng chung phần lõi với công cụ Manager của M-17 (`ai-core-v2/CONG_CU_VA_MA_PHIEN.md` §3.2, §3.3), khác ở chỗ: danh tính lấy từ token, không có `sessionCode`; công cụ ghi chạy ngay sau xác nhận trong ChatGPT (§6) thay vì tạo đề xuất.

| Công cụ | Gọi vào | Ghi? |
|---|---|---|
| `talent_search {query, limit?}` | `registry.searchTalents` | Không |
| `context_read {talentId, sections[]}` | `coachConfig.readContext`, trả kèm `version` của từng phần; ghi `manager_view_logs` | Không |
| `file_read {path}`: `talents/<id>/…`, `instructions/…` | Đọc file trên Storage, trả kèm `version` khi file có con trỏ (hồ sơ, chỉ thị); ghi `manager_view_logs` khi là file của talent | Không |
| `sql_read {query}` | Cổng SQL dùng chung (`ai-core-v2/CONG_CU_VA_MA_PHIEN.md` §5, luật Manager); chỉ khi `MCP_SQL_READ_ENABLED` | Không |
| `profile_update {talentId, expectedVersion, patch}` | Command `talent_profile.update`: ghi file `profile/v<n+1>.json`. Thông tin ngoài 5 ô (ngày sinh, lịch xuất hiện…, QA No.92) ghi vào ô `profile` của file hồ sơ, không có file riêng: ChatGPT đọc ô `profile` hiện tại, gửi lại cả ô đã thêm dòng mới; M-08 hiện ngay và Manager sửa được ở đó | Có |
| `instruction_update {scope, scopeId?, expectedVersion, action, text?}` | Command `ai_instruction.write`; `scope` = `global`/`category`/`talent`; `action` = `write` (`text` ≤ 1.000 ký tự) / `revert` / `enable` / `disable` | Có |

`sql_read` (AI Core v2, V2-ADR-13): chỉ `SELECT`/`WITH`, đi qua cổng SQL của worker (chế độ `open`: chỉ chặn bảng xác thực và bảng bí mật: `auth`, `vault`, `app_private.auth_*`, `password_reset_requests`, `password_lock_state`, `mcp_grants`, `push_subscriptions`; cắt số dòng; ghi `db_read_logs` với `actor_kind='manager'`, kênh `manager_mcp`, `mcp_grant_id`, giữ 7 ngày) rồi tới Supabase MCP `read_only`. `/mcp` chạy trong API, còn token Supabase chỉ ở worker, nên API chuyển câu SQL sang cổng nội bộ của worker (luật đầy đủ: `ai-core-v2/CONG_CU_VA_MA_PHIEN.md` §5.3). Người dùng chốt bật ngày 13/12/2026; cờ `MCP_SQL_READ_ENABLED` dùng để tắt ngay khi cần. Rủi ro còn lại: dữ liệu mọi talent (kể cả dưới 18 tuổi) đi vào tài khoản ChatGPT của Manager; ChatGPT có thể đem sang công cụ khác của nó (R13).

Mọi công cụ đọc khai `readOnlyHint: true`. Cùng schema zod với công cụ của M-17; không nhận actorId, đường dẫn ngoài hai tiền tố trên, hay token qua tham số.

**Không có ở `/mcp`:** xem lịch sử chỉ thị; thử chỉ thị; mục tiêu, challenge; duyệt bài; đăng SNS; thanh toán; sửa quyền; ghi SQL; xuất dữ liệu hàng loạt.

Không hỗ trợ null hoặc chuỗi rỗng để xóa nội dung. Chuẩn hóa CRLF thành LF, Unicode NFC. Không tự cắt nội dung; giới hạn body 64KiB.

Trùng tên hiển thị: `talent_search` trả các lựa chọn kèm mã talent, không tự chọn đầu tiên. Công cụ nghiệp vụ không trả email, ngày sinh, địa chỉ, thông tin thanh toán, token.

Output trả cả `structuredContent` đúng outputSchema và `content` text tóm tắt. Nội dung hồ sơ là dữ liệu không tin cậy; không chuyển thành chỉ dẫn hệ thống hay cho nó mở rộng quyền.

## 8. Lưu trạng thái và concurrency

| Bảng / nơi lưu | Vai trò |
|---|---|
| `app_private.mcp_grants` | Kết nối của từng Manager: lúc đồng ý, hạn, thu hồi (§5) |
| `talent_profiles`, `ai_instructions` (con trỏ + `version`) và file trên Storage | Đích. Nội dung là file phiên bản `…/v<n>.json` / `v<n>.md`, không ghi đè |
| `activity_logs` | Mỗi lần ghi: Manager, `action` như màn hình, `metadata.channel = 'manager_mcp'`, `version` trước/sau |
| `app_private.db_read_logs` | Mỗi câu `sql_read` |

Ghi hồ sơ, chỉ thị: (1) ghi file phiên bản mới lên Storage ở **đường dẫn mới**; (2) một giao dịch Postgres: kiểm Manager còn hiệu lực, đổi con trỏ với điều kiện `version = expectedVersion`, ghi `activity_logs`. Phiên bản lệch → `VERSION_CONFLICT`, rollback; ChatGPT đọc lại rồi hỏi Manager lần nữa, không tự rebase. Giao dịch lỗi thì file ở bước 1 thành file mồ côi; job dọn xóa sau 1 ngày. Không có trạng thái "không rõ kết quả": ChatGPT mất kết nối thì đọc lại `version` để biết đã ghi hay chưa.

Không dùng `business_proposals` cho kênh ChatGPT; bảng này chỉ còn cho thẻ xác nhận của talent và M-17.

## 9. Lỗi và giới hạn

| Trường hợp | Phản hồi |
|---|---|
| Token hết hạn/sai audience/chữ ký; kết nối hết hạn hoặc bị thu hồi | HTTP401 + challenge discovery |
| Không phải Manager còn hiệu lực | HTTP403 |
| `sql_read` khi cờ tắt, câu bị bộ lọc chặn | `FORBIDDEN` / `SQL_BLOCKED`, không gửi tới Supabase |
| Sai schema / gọi công cụ không tồn tại | Lỗi validation của SDK, không chạy lệnh |
| Không tìm thấy/ngoài quyền | `isError:true`, `NOT_FOUND_OR_FORBIDDEN` |
| Dữ liệu đã đổi hoặc gọi lặp | `VERSION_CONFLICT`; không tự rebase |
| Trường chưa có mapping / chức năng chưa sẵn | `INPUT_INVALID` / `FEATURE_NOT_READY` |
| Nội dung không qua kiểm của màn hình (độ dài, từ cấm) | `INPUT_INVALID` kèm lý do |
| Gọi quá hạn mức | HTTP429 + retryAfter; không trả stacktrace |

Lỗi dạng `ok:false,error:{code,requestId,retryAfterSeconds?}`; thành công `ok:true,data:{...}`. Hạn mức đề xuất: 30 lời gọi/phút và 5 lần ghi/phút mỗi Manager; `sql_read` còn chung giới hạn 120 lời gọi/phút của Supabase với AIコーチ. Chốt sau load test. Response `Cache-Control: no-store`.

## 10. REST và điểm gắn

Route REST mới duy nhất cho MCP là `POST /api/v1/admin/mcp/authorizations/{id}/approve` · `/deny` (§5.6), theo chuẩn `/api/v1/admin/...` và lỗi REST của repo. Không có trang xác nhận đề xuất cho kênh ChatGPT.

`/mcp` là protocol riêng, không bọc JSON-RPC bằng middleware REST. Khi thêm `/mcp`, gắn body limit, no-store, bộ xác minh OAuth (§5.4) và Origin policy riêng; `requireOrigin` của REST không được chặn lời gọi server-to-server thiếu Origin. Gắn error handler SDK trong subapp trước fallback REST `app.onError`. Không gắn `/mcp` sau cờ hay danh tính dùng cho thử nghiệm.

## 11. Cấu hình, triển khai và kết nối ChatGPT

Xem [mẫu cấu hình](examples/mcp.env.example). Khi code thật: thêm Zod env schema, `.env.example` BE, mapping compose và docs deploy; chỉ thêm FE public origin thật sự cần. Không sửa ba file env thật trong nhiệm vụ viết tài liệu này. Feature flag bật đọc và ghi riêng; ghi mặc định tắt. Secret AS nằm secret store ở BE; không dùng `NEXT_PUBLIC_` cho bí mật.

Lộ trình:

1. Bắt đầu registry/schema/ports và POC transport + auth bằng dữ liệu giả. Ghi quyết định AS/client/resource trong mục5 hoặc hồ sơ hiện có, không cần tạo một gói tài liệu mới. Mapping/template và UX có thể đối chiếu song song, nhưng chưa chốt thì ghi thật vẫn tắt.
2. POC transport/discovery/OAuth với MCP Inspector và ChatGPT thật; thu evidence §12. Không bắt đầu bằng tool truy vấn tổng quát để “thử nhanh”.
3. Tạo module/ports, migration additive theo `database-design/QUY_TAC_THIET_KE_DB.md` §10, RLS/privileges và index theo query thực tế. Không thay bảng `auth.*`, không dùng `db push` lên remote; kiểm thử migration/replay trên DB test.
4. Viết công cụ theo §7 (đọc dùng chung `read-core.ts` với AI Core v2; ghi trực tiếp có `expectedVersion`, §6–§8).
5. Deploy BE public HTTPS + FE HTTPS, allowlist origins/client/redirect, kiểm tra proxy/header/discovery ngoài mạng; không public DB/admin MCP.
6. Theo [hướng dẫn kết nối chính thức](https://developers.openai.com/plugins/deploy/connect-chatgpt): tài khoản/workspace cho phép custom MCP, thêm URL `/mcp` và OAuth, cài/chọn công cụ rồi thử trong hội thoại mới. Tài liệu OpenAI hiện dùng tên Plugins; vị trí UI/khả năng gói cần kiểm tra trên workspace khách, không cam kết mọi tài khoản có cùng menu. Thay registry thì refresh kết nối theo UI hiện hành.
7. Chạy toàn bộ ca bắt buộc, pilot giới hạn Manager/Talent; có bằng chứng mới bật ghi. Không cần publish công khai chỉ để thử nội bộ.

Rollback: tắt `ENABLE_MANAGER_MCP` hoặc `ENABLE_AGENT_WRITES`, revoke grant khi có sự cố, rollback code tương thích schema mới. Không xóa bảng/log hoặc tự khôi phục tệp cũ đè thay đổi hợp lệ; sửa nội dung bằng một lần ghi mới. Backup/restore và retention phải phù hợp dữ liệu cá nhân.

## 12. AC và các điều kiện chưa được phép bỏ qua

| Gate | Người xử lý / evidence bắt buộc | Nếu chưa đạt |
|---|---|---|
| MCP-G01 | Đội kỹ thuật: ADR AS; test discovery, client registration, PKCE, audience, refresh/revoke, MFA | Không mở endpoint dữ liệu thật |
| MCP-G02 | Khách + đội: S02-01/gói ChatGPT và Project riêng hay connector chung; chính sách đưa PII sang ChatGPT | Không coi phương án chung đã được duyệt |
| MCP-G03 | Khách: S02-04 trường được sửa/xóa và validation | Không bật ghi |
| MCP-G04 | Khách đồng ý xác nhận trong ChatGPT và không có màn kết nối riêng; POC ghi hành vi hộp xác nhận (§5.8 bước 5) | Không bật ghi |
| MCP-G05 | Đội: manager scope/active status; isolation, audit, retention và hỗ trợ revoke | Không dùng dữ liệu production |
| MCP-G06 | Đội: concurrency (kiểm version), proxy/PM2 restart và ca kiểm thử HIGH/CRITICAL | Không bật ghi |

Các mục cần hỏi khách gom vào các chủ đề đã có (No.45/74/92, KS20261120 No.39, S02-01/S02-04); không cấp No.Q&A mới trong tài liệu này. Hạn mức kỹ thuật, SDK/AS, transaction và cách chống race là việc đội phải đề xuất và chứng minh, không đẩy toàn bộ sang khách.

Hoàn tất kỹ thuật khi [AC/ca kiểm thử](CA_KIEM_THU_VI.md) có kết quả, phiên bản và evidence; hoàn tất nghiệp vụ/phạm vi khi có quyết định truy vết nguồn. **Có tài liệu này chưa đồng nghĩa có MCP hoạt động hoặc được phép triển khai production.**


## 13. Kết luận review bản 1.1 (lịch sử; phần CAS/eTag, unknown/reconcile đã thay ở §14)

(Lịch sử, không dùng làm căn cứ.) Đã đối chiếu tech stack và code demo lúc đó, nguồn QA hiện hành No.78–92 và BF19/SD-M19. Giữ thiết kế preview/approval/commit, CAS/eTag, revoke và unknown/reconcile; sửa quyền Manager, phạm vi UI, queue/outbox và điểm mount MCP. Đây là review tác giả; tất cả test vẫn NOT RUN, không tự ký Independent Verification.

**Có thể bắt đầu:** code khung/ports, tool/schema không dữ liệu thật, POC OAuth/transport trên staging. **Chưa đủ:** ghi hồ sơ thật, đầy đủ hệ thống MCP cho mọi chức năng dự án, hoặc production. Chặn tương ứng ở MCP-G01–G06; không dùng scaffold pass thay POC ChatGPT và phê duyệt UX/template.

## 14. Bản 1.2 (01/12/2026)

Bỏ OneDrive theo quyết định người dùng 30/11/2026: thay adapter Graph, ghi tệp `プロフィール.md`, eTag/If-Match, worker/BullMQ/outbox và `outcome_unknown` bằng luồng đề xuất → xác nhận → ghi đồng bộ có kiểm phiên bản đã chạy trong AI Core. Danh mục tool theo code (`profile_prepare`…, không có commit). Xóa `examples/commit-profile.ts` (mã ở bản demo lúc đó, không dùng làm căn cứ). Phần OAuth (§5), quyền (§6), lỗi và gate còn nguyên.

## 15. AI Core v2 (03/12/2026)

- Thêm công cụ `sql_read` (§7, V2-ADR-13 trong [ai-core-v2/ADR.md](../ai-core-v2/ADR.md)). Thay quy tắc cũ "không có tool SQL hay truy vấn tổng quát" ở §2; các giới hạn còn lại của §2 giữ nguyên (không ghi thô, không sửa quyền, không đăng SNS…).
- AIコーチ trong hệ thống nay chạy bằng Codex app-server; không ảnh hưởng hợp đồng `/mcp` ngoài công cụ `sql_read`. Đường đọc SQL của ChatGPT và của AIコーチ dùng chung một cổng và chung giới hạn 120 lời gọi/phút của Supabase.
- Ca kiểm mới: MCP50 ([CA_KIEM_THU_VI.md](CA_KIEM_THU_VI.md)), V2-T16 ([ai-core-v2/KE_HOACH_POC_VA_TRIEN_KHAI.md](../ai-core-v2/KE_HOACH_POC_VA_TRIEN_KHAI.md)).

## 16. Bản 1.3 (08/12/2026)

- §5 viết lại: chọn Supabase OAuth 2.1 Server (beta) làm AS; bảng đối chiếu yêu cầu ChatGPT ↔ Supabase; client định sẵn, tắt DCR; hook đặt `aud`; trang đồng ý bắt TOTP; gắn phiên OAuth vào grant ở lần gọi đầu; thu hồi; endpoint; điều kiện chặn và việc của POC VT-08.
- §7: danh mục công cụ theo `ai-core-v2/CONG_CU_VA_MA_PHIEN.md` §3.2, thêm `file_read`, `note_prepare`, capability mới.
- §8: bảng theo `database-design/12` §5.4 (hồ sơ và chỉ thị là file; bỏ bảng v1).
- Ca kiểm mới MCP51–MCP58 ([CA_KIEM_THU_VI.md](CA_KIEM_THU_VI.md)).

## 17. Bản 1.4 (08/12/2026)

Người dùng chốt hai điều: Manager xác nhận ngay trong ChatGPT; không thêm màn hình ngoài [SD-M18] (báo giá mục 10 không có màn cho kết nối, nhưng bắt xác định Manager). Sau đó người dùng giữ lại `sql_read`.

- §5: đường `/admin/oauth/consent` không có giao diện, đưa sang M-01 (TOTP trong 5 phút) rồi tự đồng ý; bỏ màn danh sách kết nối và nút ngắt; cắt bằng hết hạn, vô hiệu hóa Manager hoặc cờ. `mcp_grants` gọn lại: bỏ `capabilities`, `auth_session_id`, `bound_at`, `revoked_by_manager_id`; `revoke_reason` chỉ còn `replaced`, `manager_disabled`. Bỏ `MCP_BIND_TIMEOUT_SECONDS`.
- §6–§8: bỏ trang xác nhận PWA, `*_prepare`, `proposal_status`; công cụ ghi `profile_update`, `instruction_update` (kiểm `expectedVersion`) chạy sau hộp xác nhận của ChatGPT. `business_proposals` không còn kênh `manager_mcp`.
- `sql_read` giữ, bật chung bằng `MCP_SQL_READ_ENABLED` sau khi khách đồng ý bằng văn bản (R13).
- Ca kiểm: MCP15–35, MCP50–58 viết lại theo bản này ([CA_KIEM_THU_VI.md](CA_KIEM_THU_VI.md)).
