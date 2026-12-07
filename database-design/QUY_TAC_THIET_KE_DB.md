# Quy tắc thiết kế DB — AI育成OS (hệ điều hành đào tạo tài năng bằng AI)

> **Trạng thái 30/11/2026:** bộ quy tắc duy nhất để agent thiết kế và viết migration cho DB thật. Không có bảng demo/test; OneDrive đã bỏ (khách chốt 02/12/2026), ảnh và video nằm ở Supabase Storage. Đường dẫn mã tính từ gốc repo BE (`ai-talent-os-be`); cách dựng lớp DB và Auth ở `supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md` §5.

Ký hiệu: **Phải** = bắt buộc; **Không** = cấm; **Nên** = mặc định, đổi được nếu có lý do ghi lại.

## 1. Phạm vi và schema

- PostgreSQL 17 trên Supabase.
- `public`: dữ liệu nghiệp vụ. `app_private`: danh tính, phiên, dữ liệu chạy nền, dữ liệu AI agent và dữ liệu nghiệp vụ cần bảo vệ thêm.
- `auth`: Supabase quản lý. Migration **không** tạo, sửa, xóa gì trong `auth`. FK thật tới `auth.users` khai báo qua Prisma externalTables (`tools/prisma-safe.ts`), `ON DELETE RESTRICT`.
- Danh tính dùng lại `auth_principals`/vai trò sẵn có; **không** tạo bảng xác thực thứ hai.
- Ảnh, video: file gốc ở bucket riêng tư Supabase Storage; DB chỉ lưu đường dẫn object và metadata.
- Nhà cung cấp ngoài (Upload-Post, fal.ai, OpenAI, cổng thanh toán) chỉ là năng lực, không quyết định nghiệp vụ. Thiếu quyết định của khách → trả `DECISION_REQUIRED` kèm mã theo dõi; **không** dùng cấu hình để hợp thức hóa hành vi chưa chốt.

## 2. Đặt tên

| Đối tượng | Quy tắc | Ví dụ |
|---|---|---|
| Bảng | snake_case, số nhiều | `talent_applications` |
| Cột | snake_case | `decided_at` |
| FK | `<thực thể>_id`, thêm tiền tố vai trò khi cần | `created_by_manager_id` |
| Boolean | `is_` / `has_` / `can_` | `is_active` |
| Ràng buộc, index | Để Postgres tự đặt tên (`<bảng>_pkey`, `<bảng>_<cột>_key`, `<bảng>_<cột>_fkey`, `<bảng>_<cột>_check`, `<bảng>_<cột>_idx`) như các migration của BE đang làm; CHECK nhiều cột hoặc có ý nghĩa nghiệp vụ thì đặt tên `<bảng>_<ý nghĩa>_check`. Tên cũ `pk_/fk_/uq_/chk_` (DB demo) bỏ từ 08/12/2026 | `talents_application_check` |

## 3. Khóa và kiểu dữ liệu

- **PK** cột `id`: dữ liệu nghiệp vụ dùng `uuid DEFAULT gen_random_uuid()`; bảng chỉ ghi thêm, số lượng lớn (log, sự kiện) dùng `bigint GENERATED ALWAYS AS IDENTITY`.
- **FK** luôn có; mặc định `ON DELETE RESTRICT`, chỉ khác khi đã xem xét luồng xóa (ví dụ xóa dữ liệu sau 6 tháng 退会 (rút lui)). FK tới `talents` luôn RESTRICT.
- **FK kép cùng chủ sở hữu**: bảng con của một Talent tham chiếu `(id, talent_id)` của bảng cha (bảng cha có UNIQUE `(id, talent_id)`), để DB chặn việc gắn dữ liệu của Talent này vào Talent khác.
- **Không** CHECK bằng subquery hoặc hàm đọc bảng khác. Quan hệ đa hình, tham chiếu trong JSON, loại người thực hiện → kiểm trong service hoặc constraint trigger trong cùng transaction.
- CHECK phải xử lý NULL tường minh (NULL không được lọt qua như dữ liệu hợp lệ). Mọi cột khai báo rõ NULL/NOT NULL.
- **Enum**: `text` + CHECK, không dùng kiểu enum của Postgres (đổi giá trị dễ hơn).
- **Thời gian**: `timestamptz`, lưu UTC; mọi bảng có `created_at`, bảng sửa được có `updated_at` (trigger `set_updated_at`). Ngày thuần dùng `date`. Ngày nghiệp vụ tính theo Asia/Tokyo ở service.
- **Tiền**: chi phí AI/nhà cung cấp `numeric(20,8)`; số tiền thu của khách `bigint` đơn vị nhỏ nhất + mã tiền tệ + số mũ + quy tắc làm tròn đã duyệt. **Không** dùng float.
- **JSONB** chỉ cho nội dung có schema kiểm soát, có phiên bản (manifest, bằng chứng, payload chuẩn hóa). Trạng thái, tính duy nhất, quyền và quan hệ cần FK **không** để trong JSON. **Không** chứa bí mật.
- **Không xóa mềm** (soft delete). Lịch sử, biên nhận là bất biến; sửa sai bằng bản sửa mới (revision) hoặc sự kiện bù.

## 4. Khóa lạc quan (version)

- Bảng sửa được có cột `version bigint NOT NULL DEFAULT 1`, trigger tăng đúng 1 mỗi lần UPDATE.
- Service cập nhật với `WHERE version = :expected`; số dòng khác 1 → `409 VERSION_CONFLICT`.

```ts
const n = await db.$executeRaw`
  UPDATE public.talent_applications
  SET status = 'approved', decided_by_manager_id = ${managerId}::uuid, decided_at = now()
  WHERE id = ${id}::uuid AND version = ${expectedVersion} AND status = 'pending'`
if (n !== 1) throw new AppError('VERSION_CONFLICT', 409)
```

## 5. Quyền và RLS

- **Mọi bảng bật RLS** (event trigger `evt_enable_rls_on_new_table` tự bật cho bảng mới).
- **Không** cấp quyền DML cho `PUBLIC`, `anon`, `authenticated`. Trình duyệt không đọc/ghi DB trực tiếp; chỉ qua Hono API.
- Hai login DB: `DIRECT_URL` = owner `postgres`, chỉ chạy migration; `DATABASE_URL` = `talent_api` (thành viên `talent_runtime`). API từ chối khởi động nếu dùng owner/role nâng quyền.
- `talent_runtime`: GRANT tường minh từng bảng + policy `USING (true)`. RLS không tự lọc theo Talent, nên service **phải** lấy chủ sở hữu từ phiên đã xác thực và kiểm owner ở mọi truy vấn; FK kép là lớp chặn thứ hai.
- Bảng log/nhật ký: `talent_runtime` chỉ SELECT/INSERT.
- Manager xem dữ liệu Talent → ghi `manager_view_logs` trong cùng transaction.
- Role tối thiểu cho tác vụ nền (ví dụ `talent_dispatcher` chỉ đụng outbox).
- **Không** dùng owner, `BYPASSRLS`, `SECURITY DEFINER` để né thiếu quyền.
- **Không** lưu bí mật dạng rõ. Bảng chứa bí mật phải thêm vào danh sách bảng bị chặn trong bộ lọc SQL của cổng `sql_read`, để model không đọc được.
- Đường đọc bằng SQL (AI Core v2, 03/12/2026, [CONG_CU_VA_MA_PHIEN.md §5](../agent_spec/ai-core-v2/CONG_CU_VA_MA_PHIEN.md)): AIコーチ của talent, AIコーチ của Manager và ChatGPT của Manager (`/mcp`) đều gọi `sql_read` trên cổng của worker; cổng chỉ cho `SELECT`/`WITH`, lọc theo chữ (không thay được quyền DB), ghi `db_read_logs` (người đọc, talent, câu SQL, số dòng), rồi chuyển sang Supabase MCP chế độ `read_only`. Token Supabase chỉ ở worker. Với talent, việc chỉ đọc dữ liệu của mình **chưa** được DB bảo đảm (rủi ro R1).

## 6. Thao tác có hiệu ứng ngoài: operation + outbox

Redis/BullMQ chỉ chuyển ID; trạng thái thật nằm trong Postgres. Không tạo hàng đợi nghiệp vụ thứ hai.

1. `operation_key` do server sinh; cùng key mà `payload_hash` khác → 409.
2. Ghi nghiệp vụ + operation + outbox trong **một** transaction.
3. Nhận việc bằng `FOR UPDATE SKIP LOCKED`, đặt `lease_token`, `lease_until` (giờ của DB), **commit trước** khi gọi HTTP.
4. Hoàn tất chỉ khi `WHERE state = 'leased' AND lease_token = $token`.
5. Không rõ kết quả → trạng thái `unknown` + đối soát, **không** gửi lại mù.
6. Dùng id operation làm idempotency key của nhà cung cấp; không có thì đối soát/bù. Không hứa "đúng một lần".
7. Payload đọc lại theo tham chiếu; outbox **không** chứa bí mật hay dữ liệu cá nhân.
8. Thông báo trong app + push ghi cùng transaction, UNIQUE `event_key`.
9. Ghi qua AI (Control Plane): model chỉ gọi tool trong danh sách cho phép, không nhận SQL ghi hay credential. Đề xuất ghi vào `business_proposals`; Manager xác nhận → `business_commands` chạy trong một transaction.

## 7. Thứ tự khóa

Khóa theo thứ tự sau, bỏ qua bước không có, không quay ngược:

hội thoại agent → đơn đăng ký → manager/talent → principal → phiên → thử thách → tài nguyên (bài đăng, media; theo `(loại, id)`) → đề xuất → operation/run → lệnh/lịch sử/nhật ký → outbox.

- Cùng loại: khóa theo id tăng dần.
- Callback không khóa tài nguyên rồi mới khóa hội thoại; báo/đánh thức qua outbox. Dispatcher chỉ khóa outbox rồi commit.
- Gặp `40P01`/`40001`: chạy lại cả transaction với cùng key, có giới hạn số lần; không gọi HTTP bên trong vòng thử lại.

## 8. Index

- Index theo truy vấn thật: chủ sở hữu/thời gian/trạng thái, partial index cho bản ghi đang hoạt động, lịch sử theo `(cha, revision)`; phân trang keyset `(timestamp, id)`.
- Cột FK nguồn cần index đúng truy vấn; không tạo trùng với PK/UNIQUE.
- UNIQUE có cột NULL: dùng `NULLS NOT DISTINCT` hoặc khóa biểu thức rõ ràng.
- **Không** partition hay GIN cho mọi JSON trước khi đo truy vấn.

## 9. Bảng của tính năng chưa làm

- DB thật (repo BE) **không tạo trước** bảng của luồng chưa làm; bảng được tạo trong migration của Story dùng tới nó, theo `12_schema_hoan_chinh.md`. Danh sách bảng chặn ghi cũ (`billing_accounts`, `social_accounts`…) là của DB demo `apps/api`, không còn áp dụng.
- Nếu buộc phải tạo bảng trước khi luồng được mở (ví dụ để nạp dữ liệu mẫu), gắn trigger `app_private.reject_deferred_write` (SQLSTATE `55000`, đã có trong migration nền) cho thao tác chưa được phép. Mở chặn: khách quyết định → cập nhật tài liệu → migration mới → test. **Không** gỡ trigger chỉ để code chạy được.

## 10. Quy tắc migration

1. Chỉ thêm migration mới; **không** sửa migration đã áp. **Không** `prisma db push`, `migrate reset`, `migrate dev` trực tiếp trên Supabase.
2. Dùng `npm run db:dev | db:diff | db:pull`, là lệnh bọc `tools/prisma-safe.ts` do dự án viết: đọc danh sách bảng của schema `auth` qua `DIRECT_URL` rồi khai báo là bảng bên ngoài (Prisma externalTables), chỉ cho `migrate dev`, `migrate diff`, `db pull --print`. Migration không đụng schema `auth`.
3. Viết tay những gì Prisma không sinh: CHECK, trigger `updated_at`/`version`, index biểu thức, GRANT + POLICY cho `talent_runtime`.
4. `SET LOCAL lock_timeout = '5s'`. Kiểm dữ liệu trước khi thêm ràng buộc. Thay đổi lớn theo 3 bước: thêm cột cho phép NULL → điền dữ liệu → `VALIDATE`/`NOT NULL`. Không sửa dữ liệu thật theo phỏng đoán.
5. Vòng tham chiếu (ví dụ bài đăng ↔ bản sửa): FK `DEFERRABLE` hoặc tạo cha với NULL → tạo con → cập nhật trong cùng transaction, kiểm khi commit.
6. Kiểm tra: chạy lại toàn bộ migration trên Postgres local (`npm run test:local`), chạy thử trong transaction có `ROLLBACK` trên Supabase dev, xác nhận RLS và quyền.
7. Đổi luồng đọc/ghi: đọc được cả dữ liệu cũ và mới trước khi bật ghi kiểu mới; không để hai nơi ghi độc lập; không phát lại outbox cũ như thế hệ mới.

## 11. Danh tính và email đăng nhập (08/12/2026)

Nguồn: Dona #39598 (US-06, tài khoản văn phòng bằng email của manager), quyết định của Tech Lead ở journal 247686, 247783, 247813 ngày 07/12/2026; tài liệu nền `ai-talent-os-docs/foundation-design/FD-AUTH.md` mục FD-AUTH-013 (đã duyệt 07/12); yêu cầu khách là ghi chú FCP ngày 07/12 ở dòng AC-9-1-07, tab SP1_Scope của `Schedule_List scope.xlsx`. Code đã merge ở PR #59 của `ai-talent-os-be` (commit `6c84a27`, migration `20261207000000_login_identifier_principal_kind`); đã đối chiếu ngày 08/12, kết quả ở `11_doi_chieu_schema_BE_2026-12-08.md`.

**Quy tắc nghiệp vụ.** Một email dùng cho tối đa 2 tài khoản, và chỉ được là cặp 1 manager + 1 tài khoản văn phòng (事務所アカウント). Mọi trường hợp khác vẫn là trùng, báo 「このメールアドレスは既に登録されています」 (email này đã được đăng ký):

| Email đã thuộc về | Tạo tài khoản văn phòng bằng email đó | Talent tự đăng ký ở T-01 |
|---|---|---|
| Manager đang dùng, đã bị vô hiệu, hoặc chính manager đang thao tác | Cho | Từ chối |
| Talent ở mọi trạng thái (利用前/利用中/一時停止/支払い待ち/利用終了), kể cả sau khi xóa dữ liệu 6 tháng | Từ chối | Từ chối |
| Tài khoản văn phòng khác, kể cả 利用終了 | Từ chối | Từ chối |
| Đơn đăng ký 承認待ち (chờ duyệt) hoặc 拒否済み (đã từ chối) | Từ chối | Từ chối |
| Manager với manager | Không đổi: từ chối | — |

Đổi email tài khoản văn phòng trên màn quản lý (Q&A No.66) theo cùng bảng. Chiều ngược lại (thêm hoặc sửa manager bằng email của tài khoản văn phòng) thuộc Story #39112; trước khi Story đó xong thì vẫn từ chối.

**Cách lưu.**

- Mỗi tài khoản vẫn là một người dùng riêng trong `auth.users` (giữ D-19: một người dùng Auth đúng một vai trò). Manager và talent mang email thật. Tài khoản văn phòng **luôn** mang địa chỉ nội bộ không nhận thư `office-<32 hex>@office.ai-talent-os.invalid`, kể cả khi không trùng email với ai, để chỉ có một nhánh xử lý và manager không bao giờ mang địa chỉ nội bộ (tên tài khoản trong ứng dụng TOTP luôn là email thật).
- Email thật nằm ở hai chỗ đã có: `talents.email` / `managers.email` (để hiển thị, gửi thư) và `app_private.auth_login_identifiers.email_hash` (để tra khi đăng nhập, chống trùng). **Không** tạo bảng mới, **không** ghi email thật vào `user_metadata`/`app_metadata` (không đặt được UNIQUE, và nằm trong JWT gửi xuống trình duyệt).
- `auth_login_identifiers` thêm cột `principal_kind text NOT NULL` (`manager`/`talent`; tài khoản văn phòng là `talent`), FK kép `(auth_user_id, principal_kind)` → `auth_principals` như `managers`/`talents`; UNIQUE `(email_hash)` đổi thành UNIQUE `(email_hash, principal_kind)`. Cột phải nằm ngay trong bảng này vì Postgres không cho UNIQUE trải qua hai bảng.
- UNIQUE mới tự chặn talent–talent, talent–văn phòng, văn phòng–văn phòng (cùng `talent`) và manager–manager. Nó **không** chặn talent thường–manager (khác loại), nên BE vẫn phải kiểm "loại `talent` dùng chung email với manager thì phải là `account_type = 'office'`" trong cùng giao dịch ghi, sau khóa `lockInTransaction(LockSpace.Email, email_hash)` (`src/control/email.ts`). Đây là kiểm trên hai bảng nên không làm bằng CHECK (§3).
- Mã lỗi: tên ràng buộc UNIQUE mới phải có trong danh sách ràng buộc được đổi thành `409 EMAIL_ALREADY_REGISTERED` (`src/control/email.ts`, hiện liệt kê `auth_login_identifiers_email_hash_key`).

**Đăng nhập, đặt lại mật khẩu, đếm sai.**

- Đăng nhập: FE gửi `{email thật, mật khẩu, kind}` (app talent `talent`, màn quản lý `manager`) → BE tra `(email_hash, principal_kind)` → `auth_user_id` → đọc email của người dùng đó trong `auth.users` → đăng nhập Supabase bằng địa chỉ đó.
- Đặt lại mật khẩu: tra như trên, tạo link recovery theo địa chỉ trong `auth.users`, gửi tới email thật qua SMTP của BE. Mật khẩu tạm của tài khoản văn phòng gửi tới email thật.
- Đếm sai mật khẩu theo `(email, loại màn)`: khóa ở app talent không khóa màn quản lý và ngược lại. `password_lock_state` có khóa chính `email_hmac` (đếm cả email chưa có tài khoản). BE đã làm bằng cách ghép loại vào chuỗi băm, không thêm cột: `email_hmac = hmac("lock:<kind>:<email>")` (`src/control/email.ts` `lockKey`). Vì vậy `email_hmac` của bảng này **không** bằng `auth_login_identifiers.email_hash` của cùng email.
- Email cũ của manager (đã đổi) vẫn giữ trong `auth_login_identifiers` để chống trùng, nhưng **không** đăng nhập, không nhận link đặt lại. Sửa email dở dang (Supabase đã đổi, DB chưa lưu): đăng nhập bằng email đang lưu (journal 247813, câu 2).
- **Không** lấy email từ phiên hoặc JWT để hiển thị hay gửi thư; luôn đọc từ bảng nghiệp vụ. `email_deliveries.recipient_ref` dạng `<kind>:<uuid>` đã đúng hướng này. Không API, thư, log nào được trả địa chỉ nội bộ; API đọc phiên trả thêm `account.email` (email thật) cho màn 設定 (cài đặt) của app talent (#39743).

**Migration và triển khai** (theo §10, mở rộng rồi thu hẹp):

1. Thêm `principal_kind` cho phép NULL → điền từ `auth_principals` theo `auth_user_id` → kiểm không còn NULL → `NOT NULL` → thêm FK kép.
2. Đổi UNIQUE `(email_hash)` thành `(email_hash, principal_kind)`; đổi khóa `password_lock_state` như trên.
3. Lệnh chạy một lần chuyển tài khoản văn phòng đang có sang địa chỉ nội bộ (`admin.updateUserById`, `email_confirm: true`): chạy lại được, bỏ qua tài khoản đã chuyển, ghi `activity_logs` từng tài khoản; đổi địa chỉ xong mà ghi log lỗi thì giữ địa chỉ mới và báo ID (DexxaGate D-9), nên phải lưu kết quả lệnh.
4. DB, API và worker lên cùng lúc. Lệnh ở bước 3 chỉ chạy khi #39743 đã lên và đã tắt thông báo bảo mật của Supabase (đổi mật khẩu, đổi email) ở môi trường đó; nếu không, Supabase gửi thư tới email thật cũ.
5. Sau khi đã có email dùng chung thì **không** quay về UNIQUE `(email_hash)` được.

Kết quả kiểm Supabase dev ngày 07/12 (Tech Lead, script tạm): tạo người dùng với địa chỉ `.invalid`, `generateLink(recovery)` + `verifyOtp`, đổi mật khẩu trong phiên recovery, chuyển email thật sang địa chỉ nội bộ đều ĐẠT. **Còn chưa kiểm** (điều kiện "Xong khi" của #39598, DexxaGate ACCEPT_ESCALATE 07/12): đọc lại địa chỉ nội bộ sau đăng nhập, đăng nhập sau khi đặt mật khẩu bằng quyền quản trị, và Auth logs không có thư nào gửi đi.

## Phụ lục: đối chiếu BR & AC của báo giá (30/11/2026)

> **08/12/2026:** cột "Bảng" và các "bảng đích" dưới đây là đề xuất cũ. Thiết kế bảng hiện hành nằm ở `12_schema_hoan_chinh.md`; bảng đã có ở `05_data_dictionary.md`. Phụ lục chỉ còn dùng để tra quy tắc BR của báo giá.

Nguồn: sheet "BR & AC" và "BR & AC Dexxa" của `source_requiments/AC&BR/【AMCOLAB】見積用機能一覧_AI育成OS_PWAバージョン-2.xlsx` (bảng danh sách chức năng dùng báo giá; 107 quy tắc, 16 nhóm). "Bảng đích" = bảng chưa có migration, cần thiết kế khi làm tính năng. Thuật ngữ: 投稿案 (bản nháp bài đăng), 採用 (chọn dùng), 利用前/利用中/利用終了 (trước khi dùng/đang dùng/kết thúc), 支払い待ち (chờ thanh toán), 投稿しない (không đăng), 停止中のため保留 (tạm giữ vì đang dừng), 依頼 (yêu cầu), 事務所 (văn phòng), 登録完了 (đăng ký xong).

| Nhóm | Quy tắc chính | Bảng | Còn thiếu / chờ khách |
|---|---|---|---|
| 1. Đăng ký, duyệt | BR-01-01…06: đơn qua URL/QR, email là Login ID, báo Manager (UI + email), duyệt gửi mật khẩu tạm, từ chối dùng mẫu cố định | `talent_applications` (`email_normalized` UNIQUE mọi trạng thái), `auth_principals`, `auth_login_identifiers`, `talents`; đích: `application_consents`, `email_deliveries` | Email đã có (đơn chờ, đơn bị từ chối, tài khoản đang có, tài năng 利用終了) không đăng ký lại, hiện 「既に登録されています」 (quyết định 30/11). Sau khi xóa dữ liệu 6 tháng vẫn chặn: việc xóa không xóa tài khoản Auth và `auth_login_identifiers` (quyết định 30/11, báo khách ghi vào điều khoản) |
| 2. Onboarding | BR-02-01…09: đổi mật khẩu, đăng ký thanh toán, thêm PWA; 利用前 → 利用中; AI chưa đưa 投稿案 tới khi M-08 「登録完了」 | `talents.status`, `billing_accounts`; đích: `billing_agreements` | Cờ 「登録完了」 (`profile_completed_at`) |
| 3. Kết nối SNS | BR-03-01…06: tự kết nối, tối đa 1 tài khoản mỗi SNS, IG Business/Creator, mất kết nối báo lại, không ngắt khi còn lịch | `social_accounts` (UNIQUE talent + platform) | Trạng thái `reauth_required`, thử với tài khoản thật |
| 4. Đề xuất, viết bài | BR-04-01…11: nhắn sáng/trưa/tối, 3 chủ đề, AI chọn ảnh đã lưu, xác nhận áp cho cả daily và auto, sửa không giới hạn, không đăng bài chỉ có chữ, ẩn 投稿案 chưa 採用 sau 7 ngày | `theme_suggestions`, `posts`, `post_media`, `media_assets`; đích: `post_content_revisions`, `talent_posting_preferences` | Khóa cài đặt khung giờ; BR-04-11 còn ghi media trên OneDrive (mâu thuẫn; khách chốt 02/12/2026 dùng Supabase Storage, cần báo khách sửa BR) |
| 5. Duyệt bài | BR-05-01…05: Talent tự đánh dấu bài công việc, gửi Manager phụ trách, trả lại có lý do, chưa duyệt tới giờ thì 投稿しない; auto và tài khoản công ty không qua duyệt | `post_approval_decisions`; đích: `post_reviews`, `talent_manager_assignments` (đúng 1 Manager phụ trách đang hiệu lực mỗi Talent và tài khoản công ty, Q&A表 No.88; mặc định người duyệt đơn / người tạo) | Trạng thái `returned`, `not_posted` |
| 6. Đăng, kết quả | BR-06-01…09: 8 trạng thái bài, lỗi theo từng SNS, đăng lại chỉ SNS lỗi (giờ AI chọn), hủy về 投稿案, kết quả mỗi sáng, tổng kết tuần | `posts`, `post_deliveries`, `post_metric_snapshots`, `follower_snapshots` | 8 trạng thái; `generation` cho lần đăng lại; ngày tổng kết tuần |
| 7. Auto Posting | BR-07-01…10: dùng song song với daily, chủ đề đổi qua chat, kỳ có ngày đầu/cuối, không dùng 1 ảnh 2 lần trong kỳ, nút dừng hủy lịch, 停止中のため保留 | đích: `auto_post_periods`, `auto_post_period_media` (UNIQUE kỳ + media) | Trạng thái `on_hold` |
| 8. Video AI | BR-08-01…08: giá theo thời điểm 依頼, xác nhận giá, tạo bất đồng bộ, dùng/tạo lại/bỏ, tính phí từ lần đầu, lỗi được trừ, nhãn AI | `video_generations`, `video_generation_inputs`; đích: `video_proposals`, `price_revisions`, `video_cost_consents`, `video_usage_entries` | Đơn giá chưa chốt (QA No.3/5/50); độ dài, chất lượng cần POC (thử nghiệm) nhà cung cấp |
| 9. Kết quả, mục tiêu | BR-09-01…04: chỉ xem của mình, mục tiêu mặc định 10.000/SNS, báo khi đạt; không xếp hạng | `follower_goals`; đích: `follower_goal_revisions`, `goal_achievements` | — |
| 10. Thông báo | BR-10-01…05: trong app + push cho Talent, dashboard + email cho Manager phụ trách, đánh dấu đã xử lý, 3 ngày nhắc / 7 ngày báo Manager | `talent_notifications`, `manager_notifications`, `push_subscriptions`, `push_deliveries`; đích: `notification_events`, `manager_notification_recipients`, `email_deliveries` | Người nhận khi Manager phụ trách nghỉ hoặc bỏ sót (QA No.87) |
| 11. Thu phí | BR-11-01…05: phí tháng + phí video theo kỳ, tài khoản công ty không trả, thu lỗi → 支払い待ち | `billing_accounts`; đích: `billing_agreements`, `billing_cycles`, `billing_charge_lines`, `billing_invoices`, `payment_attempts`, `payment_settlements` | Trạng thái `payment_waiting`; Paid/Free (BR-11-03) chưa chốt; lưu lịch sử thu (QA No.98) còn hỏi |
| 12. Dừng sử dụng | BR-12-01…04: 利用終了 dừng AI, hủy lịch, chặn đăng nhập, không quay lại, xóa sau 6 tháng | `talents.status`; đích: `talent_status_events`, `lifecycle_actions`, `retention_cases`, `retention_receipts` | Xóa 6 tháng chỉ xóa dữ liệu nghiệp vụ, giữ tài khoản Auth để chặn đăng ký lại (quyết định 30/11) |
| 13. Từ cấm | BR-13-01…03: AI kiểm theo ngữ cảnh trước khi đặt lịch, tự viết lại, đổi danh sách chỉ áp lần kiểm sau | `ng_words`; đích: `ng_rule_revisions`, `post_ng_checks` | — |
| 14. Chỉ thị, category | BR-14-01…09: category gán Talent, chỉ thị Global/Category/Talent (Talent > Category > Global), thử trước khi lưu, sửa qua UI hoặc ChatGPT, Manager phụ trách, cài đặt, thử thách 6 trạng thái | `ai_instructions` (+versions), `talent_profiles` (+versions), `business_proposals`, `business_commands`; đích: `categories`, `talent_category_memberships`, `talent_manager_assignments`, `challenges`, `challenge_events`, `talent_memories` | Nhiều category và thứ tự (QA No.99); BR-14-05/QA No.92 ghi MD trên OneDrive (mâu thuẫn; khách chốt 02/12/2026 dùng Supabase Storage, cần báo khách sửa BR) |
| 15. Tài khoản công ty | BR-15-01…08: Manager tạo, nhãn 事務所, không trả phí, Manager kết nối SNS hộ | `talents.account_type = 'office'` | Điều kiện 利用前 → 利用中 (BR-15-08) chưa trả lời |
| 16. Manager | BR-16-01…05: thêm/vô hiệu Manager (không tự vô hiệu, không vô hiệu người cuối, chuyển Talent trước), TOTP lần đầu bằng QR, một loại quyền, nhật ký xem bất biến | `managers`, `auth_*`, `manager_view_logs` | Vô hiệu hóa phải chuyển Talent phụ trách sang Manager khác trước (Q&A表 No.88 ①). Đặt lại TOTP khi mất máy (BR-16-02) cần thiết kế luồng |
