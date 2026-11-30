# Hướng dẫn tích hợp Supabase Database và Auth

Hướng dẫn dựng đăng nhập, phiên, xác thực hai bước bằng ứng dụng xác thực (TOTP), cấp tài khoản và lớp truy cập DB. Ca kiểm thử ở [CA_KIEM_THU_VI.md](CA_KIEM_THU_VI.md). Cấu trúc mã, biến môi trường chung và triển khai ở [TECH_STACK_VA_CAU_TRUC_DU_AN.md](../TECH_STACK_VA_CAU_TRUC_DU_AN.md); quy tắc thiết kế DB và migration ở `QUY_TAC_THIET_KE_DB.md`.

Đường dẫn mã tính từ gốc repo: BE là repo `ai-talent-os-be`, FE là repo `ai-talent-os-fe`. Bảng, trigger và hàm DB nhắc tới trong tài liệu này do migration của dự án tạo ra.

---

## 1. Quy tắc

| Mục | Quy tắc |
|---|---|
| Đăng nhập bằng mật khẩu | **Chỉ BE** gọi Supabase Auth (`POST /api/v1/auth/login`). Trình duyệt không gọi `signInWithPassword` |
| Tài năng | Email + mật khẩu, không bắt MFA (xác thực nhiều yếu tố) |
| Quản lý | Email + mật khẩu, rồi **bắt buộc** TOTP 6 số; lần đầu đăng ký bằng mã QR |
| Phương thức khác | Không có SMS, OTP qua email, đăng nhập mạng xã hội, magic link, mã dự phòng |
| Khóa sau sai mật khẩu | Sai 5 lần liên tiếp → khóa 15 phút, đếm ở BE |
| Phiên tài năng | Hết hạn tuyệt đối sau 30 ngày kể từ lúc đăng nhập |
| Phiên quản lý | Không thao tác 30 phút → phải nhập lại mật khẩu + TOTP. Hạn tuyệt đối là cấu hình `MANAGER_SESSION_MAX_HOURS` (mặc định 720) |
| Xóa dữ liệu 6 tháng sau `ended` | Chỉ xóa dữ liệu nghiệp vụ (bài đăng, ảnh/video, hồ sơ, hội thoại, số liệu…). **Giữ** tài khoản Auth và danh tính đăng nhập để chặn đăng ký lại; người đó vẫn không đăng nhập được (guard trả `ACCOUNT_DISABLED`). Luồng xóa thiết kế ở sprint tương ứng |
| Trạng thái tài năng | 5 giá trị: `before_use` (利用前 – trước khi dùng), `in_use` (利用中 – đang dùng), `paused` (一時停止 – tạm dừng), `payment_waiting` (支払い待ち – chờ thanh toán), `ended` (利用終了 – kết thúc). Chỉ `ended` bị chặn đăng nhập và thu hồi phiên; các trạng thái khác đăng nhập được, route nghiệp vụ tự kiểm trạng thái |
| Nộp đơn | Tài năng nộp đơn ở màn đăng ký (tên, email, ngày sinh, đồng ý điều khoản), có reCAPTCHA v3. Tắt tự đăng ký công khai ở Supabase |
| Email đã có trong hệ thống | **Không đăng ký lại được**, trong cả 4 trường hợp: đơn đang chờ duyệt, đơn đã bị từ chối, tài khoản đang có, tài năng đã `ended`. Màn đăng ký hiện 「既に登録されています」 (đã đăng ký rồi). Chặn **mãi mãi**, kể cả sau khi dữ liệu tài năng `ended` bị xóa (6 tháng): việc xóa 6 tháng **không xóa tài khoản đăng nhập** (`auth.users`, `auth_principals`, `auth_login_identifiers` giữ lại), nên email vẫn bị nhận ra (quyết định 30/11; báo khách để ghi vào điều khoản sử dụng) |
| Tạo tài khoản tài năng | Khi quản lý duyệt đơn: BE gọi `auth.admin.createUser`, người duyệt thành Manager phụ trách |
| Mật khẩu tạm | Không có hạn, gửi thư **một lần**, không có nút gửi lại. Mất thư thì dùng 「パスワードを忘れた方」 (quên mật khẩu). Đăng nhập bằng mật khẩu tạm chỉ được đổi mật khẩu |
| Tạo tài khoản quản lý | Quản lý tạo quản lý khác (tên, email). Người mới nhận thư mật khẩu tạm, lần đầu đăng nhập đổi mật khẩu rồi đăng ký TOTP. Mất thư thì dùng quên mật khẩu ở màn đăng nhập quản lý, không có nút gửi lại |
| Tài khoản công ty (事務所アカウント – tài khoản văn phòng) | Quản lý tạo (tên, email đăng nhập), trạng thái `in_use` ngay, **không gửi thư**. Người dùng tự đặt mật khẩu đầu bằng quên mật khẩu. Có Manager phụ trách như tài năng (mặc định người tạo) |
| Manager phụ trách | Mỗi tài năng và tài khoản văn phòng có **đúng 1** Manager phụ trách đang hiệu lực (Q&A表 No.88, 26/11), lưu ở bảng gán riêng. **Mặc định:** quản lý duyệt đơn của tài năng thành phụ trách; tài khoản văn phòng thì quản lý tạo nó. Đổi bằng tay ở màn chi tiết tài năng (M-11 ❺, Q&A表 No.87 ②), quản lý nào cũng đổi được. Phụ trách chỉ quyết định ai nhận thông báo và yêu cầu duyệt; mọi quản lý xem và thao tác được mọi tài năng |
| Vô hiệu hóa quản lý | Trước khi vô hiệu hóa phải chuyển các tài năng người đó phụ trách sang quản lý khác (Q&A表 No.88 ①). Không tự vô hiệu hóa mình, không vô hiệu hóa quản lý đang hiệu lực cuối cùng (Q&A表 No.67, 26/11). Bị vô hiệu hóa thì mất đăng nhập ngay, không nhận thông báo |
| Quản lý mất máy xác thực | Quản lý khác đặt lại xác thực hai bước trên màn quản trị (「二段階認証のリセット」, Q&A表 No.67, 26/11); quên mật khẩu thì tự đặt lại qua email (§7.6, §7.7) |
| Gửi thư | **Mọi thư do BE gửi** qua SMTP của nhà cung cấp khách đã có (kết quả đơn, mật khẩu tạm, đặt lại mật khẩu). Supabase không gửi thư nào |

---

## 2. Kiến trúc

```mermaid
flowchart LR
  FE["FE (PWA tài năng, /admin)"] -- "Bearer access token" --> BE["BE (Hono)"]
  FE -- "chỉ làm mới token" --> AUTH["Supabase Auth"]
  BE -- "đăng nhập, MFA, quản trị người dùng,<br/>tạo link đặt lại mật khẩu" --> AUTH
  BE -- "mọi thư" --> SMTP["SMTP của khách"]
  BE -- "LOGIN talent_api (quyền hẹp)" --> DB[("Supabase Postgres")]
  MIG["Prisma Migrate"] -- "postgres (chủ sở hữu)" --> DB
```

1. **FE chỉ giữ phiên.** FE dùng `@supabase/supabase-js` để lưu và tự làm mới token (`setSession`, `getSession`, `autoRefreshToken`). Mọi thao tác nghiệp vụ, kể cả đăng nhập và MFA, đi qua BE. FE không đọc DB (không dùng Data API).
2. **BE là nơi duy nhất cấp quyền.** Mỗi request: xác minh chữ ký JWT → tra **sổ phiên** (`app_private.auth_session_registry`) → tra danh tính (`app_private.auth_principals` + `managers`/`talents`) → kiểm MFA, hạn phiên. JWT hợp lệ chưa đủ: phiên phải có trong sổ và chưa bị thu hồi, vì JWT đã phát vẫn dùng được tới khi hết hạn dù người dùng đã đăng xuất.
3. **Hai tài khoản DB.** `DATABASE_URL` = LOGIN `talent_api` (thuộc nhóm `talent_runtime`, chỉ đọc ghi các bảng được cấp). `DIRECT_URL` = `postgres`, chỉ cho migration. API từ chối khởi động nếu `DATABASE_URL` là tài khoản quyền cao.
4. **Không lưu bí mật của Auth.** Không lưu mật khẩu, mã TOTP, secret TOTP, mã QR, refresh token vào DB hay nhật ký. Bảng `auth.*` do Supabase quản lý; migration của dự án không sửa schema `auth`, chỉ tham chiếu `auth.users(id)` bằng khóa ngoại.

---

## 3. Cấu hình Supabase (Dashboard)

Làm cho **từng** project (dev, staging, production).

| Mục trong Dashboard | Đặt | Vì sao |
|---|---|---|
| Authentication → Sign In / Providers → Email | Bật Email; **tắt "Allow new users to sign up"** | Tài khoản chỉ tạo khi quản lý duyệt (§7.5) |
| Authentication → Sign In / Providers → Phone | Tắt | Không làm SMS |
| Authentication → Multi-Factor | TOTP: **Enabled**; Phone: Disabled | |
| Project Settings → JWT Keys | Dùng **khóa ký bất đối xứng** (ECC P-256 hoặc RSA) | `getClaims()` kiểm chữ ký tại chỗ bằng JWKS, không gọi mạng mỗi request |
| Authentication → Rate Limits | Giảm giới hạn đăng nhập và xác minh MFA về mức thấp nhất dùng được | Bù cho việc gọi thẳng Auth bỏ qua bộ đếm của BE (§7.2) |
| Authentication → URL Configuration | Site URL = URL FE; Redirect URLs chỉ gồm `https://<FE>/reset-password` và `https://<FE>/admin/reset-password` | Không cho chuyển hướng ra trang ngoài |
| Authentication → Emails | **Không cấu hình SMTP, không sửa template.** BE không gọi hàm nào khiến Supabase gửi thư (`signUp`, `resetPasswordForEmail`, `inviteUserByEmail`, `signInWithOtp`) | Mọi thư do BE gửi (§7.6); câu chữ chỉ giữ ở một nơi |
| Authentication → Emails → Email OTP Expiration | Thời hạn link đặt lại mật khẩu (mặc định 3600 giây) | Link do `generateLink` tạo dùng hạn này |
| Project Settings → API Keys | Publishable key cho FE và BE; **secret key chỉ ở BE** | |

---

## 4. Biến môi trường

Khai báo trong `src/config/env.ts` (zod) và `.env.example` của BE. Không đọc `process.env` rải rác.

```dotenv
# .env của BE
DATABASE_URL="postgresql://talent_api.<project-ref>:<mật-khẩu>@<pooler-host>:6543/postgres"   # LOGIN runtime
DIRECT_URL="postgresql://postgres.<project-ref>:<mật-khẩu>@<pooler-host>:5432/postgres"       # chỉ migration
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...            # tạo người dùng khi duyệt đơn; không bao giờ gửi cho FE
LOGIN_HMAC_KEY=<32 byte ngẫu nhiên, base64>   # băm email cho bộ đếm khóa; đổi khóa = mất bộ đếm hiện tại
TALENT_SESSION_MAX_DAYS=30
MANAGER_IDLE_MINUTES=30
MANAGER_SESSION_MAX_HOURS=720
MFA_POLICY_VERSION=totp-v1                    # đổi khi đổi chính sách MFA; phiên cũ phải xác minh lại
TRUST_PROXY=true                              # chạy sau nginx: lấy IP client từ X-Forwarded-For cho giới hạn tần suất
SMTP_HOST=<máy chủ SMTP của khách>
SMTP_PORT=587
SMTP_USER=<tài khoản SMTP>
SMTP_PASSWORD=<mật khẩu SMTP>
MAIL_FROM="AI育成OS <no-reply@<tên miền của khách>>"
APP_PUBLIC_URL=https://<FE>                    # gốc URL FE, dùng dựng link trong thư
RECAPTCHA_SECRET_KEY=<khóa bí mật reCAPTCHA v3>
RECAPTCHA_MIN_SCORE=0.5
```

```dotenv
# .env.local của FE (gắn lúc build; trên Vercel đặt trong Environment Variables)
NEXT_PUBLIC_API_URL=https://<api>
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=<khóa công khai reCAPTCHA v3>
```

```ts
// src/config/env.ts (BE) — phần của auth trong object Env
SUPABASE_URL: z.string().url(),
SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
SUPABASE_SECRET_KEY: z.string().min(1),
LOGIN_HMAC_KEY: z.string().min(32),
TALENT_SESSION_MAX_DAYS: z.coerce.number().int().min(1).default(30),
MANAGER_IDLE_MINUTES: z.coerce.number().int().min(1).default(30),
MANAGER_SESSION_MAX_HOURS: z.coerce.number().int().min(1).default(720),
MFA_POLICY_VERSION: z.string().min(1).default('totp-v1'),
TRUST_PROXY: z.enum(['true', 'false']).default('false').transform(v => v === 'true'),
SMTP_HOST: z.string().min(1),
SMTP_PORT: z.coerce.number().int().default(587),
SMTP_USER: z.string().min(1),
SMTP_PASSWORD: z.string().min(1),
MAIL_FROM: z.string().min(1),
APP_PUBLIC_URL: z.string().url(),
RECAPTCHA_SECRET_KEY: z.string().min(1),
RECAPTCHA_MIN_SCORE: z.coerce.number().min(0).max(1).default(0.5),
```

---

## 5. Lớp DB

### 5.1. Kết nối và tài khoản

- Một `PrismaClient` cho mỗi tiến trình, tạo trong `container.ts` bằng `connectDatabase(env.DATABASE_URL)`. Hàm này kiểm tài khoản đang kết nối thuộc `talent_runtime` và **không** có quyền chủ sở hữu, BYPASSRLS, CREATEROLE…; sai thì API dừng với `DATABASE_RUNTIME_ROLE_REQUIRED`.
- Cấp LOGIN cho môi trường mới (chạy bằng `postgres`, mật khẩu do kho bí mật sinh, không ghi vào Git):

```sql
CREATE ROLE talent_api LOGIN PASSWORD '<mật khẩu sinh ngẫu nhiên>'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT CONNECT ON DATABASE postgres TO talent_api;
GRANT talent_runtime TO talent_api;
```

  Chuỗi kết nối qua pooler dạng `talent_api.<project-ref>`. Đổi mật khẩu: `\password talent_api` trong psql (psql gửi bản băm, mật khẩu gốc không vào nhật ký DB).

### 5.2. Thêm bảng mới

Quy tắc ở `QUY_TAC_THIET_KE_DB.md` §10. Tóm tắt:

1. Sửa `prisma/schema.prisma`.
2. `npm run db:dev -- --create-only --name <tên>`. Không dùng `prisma migrate dev` trực tiếp: dự án viết lệnh bọc `tools/prisma-safe.ts`, đọc danh sách bảng và enum của schema `auth` qua `DIRECT_URL` rồi khai báo chúng là bảng bên ngoài (Prisma externalTables), để Prisma tham chiếu `auth.users` mà không đề xuất tạo hay xóa bảng của Supabase. Lệnh bọc chỉ cho `migrate dev`, `migrate diff`, `db pull --print`.
3. Thêm tay vào SQL những gì Prisma không diễn đạt được, **kèm quyền cho runtime**:

```sql
-- CHECK, trigger updated_at, chỉ mục theo biểu thức nếu có
CREATE TRIGGER trg_<bảng>_updated_at BEFORE UPDATE ON public.<bảng>
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
-- RLS tự bật (trigger sự kiện) và anon/authenticated không có quyền (quyền mặc định đã bỏ).
-- Runtime CHỈ có quyền khi cấp rõ, kèm policy cho đúng role:
GRANT SELECT, INSERT, UPDATE ON public.<bảng> TO talent_runtime;   -- chỉ những lệnh thật sự cần
CREATE POLICY backend_runtime ON public.<bảng> TO talent_runtime USING (true) WITH CHECK (true);
```

4. `npm run db:dev` (áp lên dev), `npm run prisma:generate`. Môi trường khác: `npm run db:migrate`.
5. Kiểm: không bảng nào tắt RLS; `anon`, `authenticated` không có quyền:

```sql
SELECT n.nspname, c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
 WHERE c.relkind IN ('r','p') AND n.nspname IN ('public','app_private') AND NOT c.relrowsecurity;      -- phải rỗng
SELECT grantee, table_schema, table_name, privilege_type FROM information_schema.role_table_grants
 WHERE grantee IN ('anon','authenticated','PUBLIC') AND table_schema IN ('public','app_private');     -- phải rỗng
```

`USING (true)` nghĩa là runtime thấy mọi dòng: **quyền theo người dùng nằm ở BE** (§6). Không tạo policy cho `anon`, `authenticated`. Không mở endpoint nhận tên bảng hay điều kiện tự do từ client.

### 5.3. Viết truy vấn

- Ưu tiên Prisma client có kiểu. SQL thuần chỉ dùng `$queryRaw`/`$executeRaw` dạng **tagged template** (tham số tự ràng buộc). Không dùng `$queryRawUnsafe` với dữ liệu người dùng.
- Không giữ giao dịch DB trong lúc gọi Supabase Auth hay dịch vụ ngoài. Gọi ngoài trước hoặc sau, có bước đối soát nếu một bên lỗi.
- Đổi trạng thái có tranh chấp (duyệt đơn, đổi trạng thái tài năng) dùng cột `version` (khóa lạc quan): `UPDATE … WHERE id = $1 AND version = $2`, 0 dòng → `VERSION_CONFLICT` (409).
- Bảng của tính năng chưa chốt bị **chặn ghi** bằng trigger `reject_deferred_write` (`QUY_TAC_THIET_KE_DB.md` §9). Ghi vào sẽ lỗi SQLSTATE 55000: không gỡ trigger để chạy cho được.

### 5.4. Các bảng dùng cho Auth

| Bảng | Dùng để | Cột chính |
|---|---|---|
| `app_private.auth_principals` | Một danh tính ứng dụng cho mỗi người dùng Auth | `auth_user_id` (khóa, FK `auth.users`), `principal_kind` ('manager'/'talent'), `must_change_password`, `security_version`, `mfa_enrollment_allowed` |
| `public.managers` / `public.talents` | Hồ sơ nghiệp vụ, khóa ngoại kép (`auth_user_id`, `principal_kind`) tới `auth_principals` | `email` (bản chép để hiển thị, không dùng kiểm trùng); `managers.is_active`; `talents.status` ('before_use','in_use','paused','payment_waiting','ended'), `account_type` ('talent','office') |
| `public.talent_applications` | Đơn đăng ký | `email_normalized` (trim + chữ thường) **UNIQUE trên mọi trạng thái**, `status` ('pending','approved','rejected'), `version` |
| `public.talent_manager_assignments` | Gán Manager phụ trách, giữ lịch sử | `talent_id`, `manager_id`, `assigned_at`, `ended_at`; UNIQUE một dòng đang hiệu lực (`ended_at IS NULL`) cho mỗi `talent_id` (cả tài khoản văn phòng). Đổi phụ trách: trong một giao dịch, ghi `ended_at` cho dòng cũ rồi thêm dòng mới |
| `app_private.auth_session_registry` | **Sổ phiên**: một dòng cho mỗi `session_id` trong JWT | `purpose` ('full','first_password','recovery','mfa_setup'), `security_version_at_issue`, `auth_time`, `absolute_expires_at`, `admin_last_activity_at`, `mfa_factor_id`, `mfa_verified_at`, `mfa_policy_version`, `revoked_at` |
| `app_private.auth_challenges` | Lượt xác minh TOTP đang chờ, gắn phiên và factor | `provider_challenge_id`, `factor_id`, `purpose`, `state`, `attempts_used`, `expires_at` |
| `app_private.auth_mfa_enrollments` | Chặn hai lượt đăng ký TOTP cùng lúc | `session_id`, `auth_user_id` (duy nhất), `factor_id`, `state`, `expires_at` |
| `app_private.auth_login_identifiers` | Email đã băm → `auth_user_id`: đếm sai mật khẩu trước khi biết người dùng, và **kiểm email đã có tài khoản** (tài năng, kể cả `ended`; văn phòng; quản lý) | `email_hash` (64 ký tự hex, UNIQUE), `auth_user_id` |
| `app_private.password_lock_state` | Bộ đếm sai mật khẩu | `consecutive_failures`, `blocked_until`, `last_failed_at` |
| `app_private.auth_rate_buckets` | Giới hạn tần suất theo khóa (IP, phiên…) | `bucket_key` (băm), `count`, `window_started_at` |
| `app_private.password_reset_requests` | Email cần gửi link đặt lại, giữ tới khi worker gửi xong (§7.6) | `id`, `email`, `kind` ('talent'/'manager'), `created_at`; xóa sau khi gửi, dọn dòng quá 1 ngày |

Trigger nằm trong DB (viết trong migration), không viết lại ở BE:
- `trg_auth_sessions_immutable`: không sửa được `session_id`, `auth_user_id`, `auth_time`, `absolute_expires_at`, `security_version_at_issue`, và không bỏ thu hồi được.
- `trg_managers_revoke_disabled` / `trg_talents_revoke_ended`: vô hiệu quản lý hoặc chuyển tài năng sang `ended` thì tăng `security_version` và thu hồi mọi phiên ngay.
- `trg_sessions_detach_push`: thu hồi phiên thì tắt mọi đăng ký thông báo đẩy gắn với phiên đó.

---

## 6. Kiểm quyền mỗi request (guard)

Mọi route cần đăng nhập gọi `authenticate()` trước khi đọc dữ liệu.

### 6.1. Cổng (port) Auth

Để kiểm thử không cần Supabase, use case chỉ biết interface; adapter Supabase nằm ở `infra/`.

```ts
// src/core/auth.ts
export interface TokenPair { access_token: string; refresh_token: string; expires_at: number }
export interface VerifiedToken { userId: string; sessionId: string; aal: 'aal1' | 'aal2' }
export interface AuthFactor { id: string; factor_type: string; status: 'verified' | 'unverified' }
export interface AuthProvider {
  login(email: string, password: string): Promise<TokenPair>          // lỗi: AUTH_INVALID | RATE_LIMITED | AUTH_PROVIDER_UNAVAILABLE
  verifyToken(token: string): Promise<VerifiedToken>                  // kiểm chữ ký + iss + aud
  factors(token: string): Promise<AuthFactor[]>
  enrollTotp(token: string): Promise<{ factorId: string; qr: string; secret: string }>
  removeFactor(token: string, factorId: string): Promise<void>
  challenge(token: string, factorId: string): Promise<{ id: string; expiresAt: Date }>
  verify(token: string, factorId: string, challengeId: string, code: string): Promise<TokenPair>
  updatePassword(token: string, password: string): Promise<void>
  signOut(token: string): Promise<void>
  createUser(email: string, password: string): Promise<{ userId: string }> // dùng secret key
  setPassword(userId: string, password: string): Promise<void>            // dùng secret key; sinh lại mật khẩu tạm khi gửi thư lỗi
  recoveryToken(email: string): Promise<string | null>                     // dùng secret key; null nếu email không có tài khoản
  verifyRecovery(tokenHash: string): Promise<TokenPair>                    // đổi token trong link đặt lại lấy phiên khôi phục
  findUserByEmail(email: string): Promise<{ userId: string } | null>       // dùng secret key; tra lại sau khi createUser hết giờ chờ
  deleteTotpFactors(userId: string): Promise<void>                         // dùng secret key; đặt lại TOTP cho quản lý mất máy (§7.7)
}
```

### 6.2. Adapter Supabase

```ts
// src/infra/auth/supabase.ts
import { createClient } from '@supabase/supabase-js'
import type { AuthProvider, AuthFactor, TokenPair } from '../../core/auth.ts'
import { AppError, unauthorized } from '../../core/errors.ts'

export function createAuthProvider(url: string, publishableKey: string, secretKey: string): AuthProvider {
  // Không giữ phiên trong tiến trình: mỗi lời gọi mang token của chính người dùng.
  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  const verifier = createClient(url, publishableKey, options)
  const admin = createClient(url, secretKey, options)

  // REST Auth với Bearer của người dùng (MFA, đổi mật khẩu, đăng xuất). Hết giờ sau 12 giây.
  async function request(path: string, token: string, method = 'GET', body?: object) {
    let res: Response
    try {
      res = await fetch(`${url}/auth/v1${path}`, {
        method,
        headers: { apikey: publishableKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(12_000),
      })
    } catch { throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503) }
    const data = await res.json().catch(() => ({})) as Record<string, unknown>
    if (res.status === 429) throw new AppError('RATE_LIMITED', 429)
    if (res.status >= 500) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
    if (!res.ok) throw new AppError('AUTH_INVALID', 401)
    return data
  }
  const pair = (s: { access_token: string; refresh_token: string; expires_at?: number; expires_in?: number }): TokenPair => ({
    access_token: s.access_token, refresh_token: s.refresh_token,
    expires_at: s.expires_at ?? Math.floor(Date.now() / 1000) + (s.expires_in ?? 0),
  })

  return {
    async login(email, password) {
      // Client mới cho mỗi lần đăng nhập: hai người đăng nhập cùng lúc không dùng chung phiên.
      const { data, error } = await createClient(url, publishableKey, options).auth.signInWithPassword({ email, password })
      if (error?.status === 429) throw new AppError('RATE_LIMITED', 429)
      if (error && (!error.status || error.status >= 500)) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
      if (error || !data.session) throw new AppError('AUTH_INVALID', 401)
      return pair(data.session)
    },
    async verifyToken(token) {
      // getClaims: kiểm chữ ký bằng JWKS khi project dùng khóa bất đối xứng.
      const { data, error } = await verifier.auth.getClaims(token)
      const c = data?.claims
      if (error || !c || c.iss !== `${url}/auth/v1` || c.aud !== 'authenticated'
        || typeof c.sub !== 'string' || typeof c.session_id !== 'string' || !['aal1', 'aal2'].includes(String(c.aal))) throw unauthorized()
      return { userId: c.sub, sessionId: c.session_id, aal: c.aal as 'aal1' | 'aal2' }
    },
    async factors(token) {
      const data = await request('/user', token)
      return ((Array.isArray(data.factors) ? data.factors : []) as AuthFactor[]).filter(f => f.factor_type === 'totp')
    },
    async enrollTotp(token) {
      const data = await request('/factors', token, 'POST', {
        factor_type: 'totp', issuer: 'AI Talent OS', friendly_name: `TOTP ${crypto.randomUUID().slice(0, 8)}`,
      })
      const totp = data.totp as { qr_code?: string; secret?: string } | undefined
      // qr_code là chuỗi SVG. Bỏ phần khai báo XML rồi đóng gói thành data URL cho thẻ <img>.
      const svg = (totp?.qr_code ?? '').trimStart().replace(/^(?:(?:<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>)\s*)+/, '')
      if (typeof data.id !== 'string' || !/^<svg[\s>]/.test(svg) || !totp?.secret) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
      return { factorId: data.id, qr: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'), secret: totp.secret }
    },
    async removeFactor(token, factorId) { await request(`/factors/${encodeURIComponent(factorId)}`, token, 'DELETE') },
    async challenge(token, factorId) {
      const data = await request(`/factors/${encodeURIComponent(factorId)}/challenge`, token, 'POST', {})
      if (typeof data.id !== 'string' || typeof data.expires_at !== 'number') throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
      return { id: data.id, expiresAt: new Date(data.expires_at * 1000) }
    },
    async verify(token, factorId, challengeId, code) {
      const data = await request(`/factors/${encodeURIComponent(factorId)}/verify`, token, 'POST', { challenge_id: challengeId, code })
      if (typeof data.access_token !== 'string' || typeof data.refresh_token !== 'string') throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
      return pair(data as never)
    },
    async updatePassword(token, password) { await request('/user', token, 'PUT', { password }) },
    async signOut(token) { await request('/logout?scope=local', token, 'POST') },
    async createUser(email, password) {
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
      if (error?.status === 422) throw new AppError('EMAIL_ALREADY_REGISTERED', 409)
      if (error || !data.user) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
      return { userId: data.user.id }
    },
    async setPassword(userId, password) {
      const { error } = await admin.auth.admin.updateUserById(userId, { password })
      if (error) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
    },
    async recoveryToken(email) {
      // generateLink KHÔNG gửi thư: trả token để BE tự dựng link và gửi qua SMTP của BE.
      const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email })
      if (error?.status === 404 || error?.status === 422) return null
      if (error || !data.properties?.hashed_token) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
      return data.properties.hashed_token
    },
    async verifyRecovery(tokenHash) {
      const { data, error } = await createClient(url, publishableKey, options).auth.verifyOtp({ type: 'recovery', token_hash: tokenHash })
      if (error?.status === 429) throw new AppError('RATE_LIMITED', 429)
      if (error && (!error.status || error.status >= 500)) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
      if (error || !data.session) throw new AppError('RECOVERY_LINK_INVALID', 400)
      return pair(data.session)
    },
    async findUserByEmail(email) {
      // ponytail: quét danh sách người dùng (vài trăm người, chỉ gọi khi createUser hết giờ chờ). Đổi sang tra theo email nếu số người dùng lên hàng chục nghìn.
      const target = email.trim().toLowerCase()
      for (let page = 1; ; page++) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
        if (error) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
        const u = data.users.find(x => x.email?.toLowerCase() === target)
        if (u) return { userId: u.id }
        if (data.users.length < 1000) return null
      }
    },
    async deleteTotpFactors(userId) {
      const { data, error } = await admin.auth.admin.mfa.listFactors({ userId })
      if (error) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
      for (const f of data.factors.filter(x => x.factor_type === 'totp')) {
        const r = await admin.auth.admin.mfa.deleteFactor({ userId, id: f.id })
        if (r.error) throw new AppError('AUTH_PROVIDER_UNAVAILABLE', 503)
      }
    },
  }
}
```

- Supabase xác minh TOTP thành công thì phát **cặp token mới cùng `session_id`, `aal` = `aal2`**. BE phải kiểm lại token mới có đúng người dùng, đúng `session_id` và `aal2` (§7.4).
- BE đọc `aal` từ claims đã xác minh, không dùng `getAuthenticatorAssuranceLevel()` (hàm phía trình duyệt).

### 6.3. Hàm `authenticate`

```ts
// src/modules/auth/guard.ts
import type { Database } from '../../infra/database/client.ts'
import type { AuthProvider } from '../../core/auth.ts'
import { AppError } from '../../core/errors.ts'

export type Kind = 'talent' | 'manager'
export type Purpose = 'full' | 'first_password' | 'recovery' | 'mfa_setup'
export interface Actor { userId: string; sessionId: string; kind: Kind; purpose: Purpose }
export interface Need { kind: Kind; purposes?: Purpose[]; allowAal1?: boolean } // allowAal1: chỉ 2 route TOTP (§7.4)
type Row = { purpose: Purpose; revoked: boolean; expired: boolean; idle: boolean | null; mfa_ok: boolean; version_ok: boolean; kind: Kind; active: boolean }

export async function authenticate(
  db: Database, provider: AuthProvider, token: string, need: Need,
  cfg: { idleMinutes: number; mfaPolicyVersion: string },
): Promise<Actor> {
  const t = await provider.verifyToken(token)                       // 1. chữ ký, iss, aud
  const rows = await db.$queryRaw<Row[]>`
    SELECT r.purpose,
           r.revoked_at IS NOT NULL                                  AS revoked,
           r.absolute_expires_at <= now()                            AS expired,
           p.principal_kind = 'manager'
             AND r.admin_last_activity_at < now() - make_interval(mins => ${cfg.idleMinutes}) AS idle,
           r.mfa_verified_at IS NOT NULL AND r.mfa_policy_version = ${cfg.mfaPolicyVersion} AS mfa_ok,
           r.security_version_at_issue = p.security_version          AS version_ok,
           p.principal_kind                                          AS kind,
           COALESCE(m.is_active, t.status <> 'ended', false)         AS active
      FROM app_private.auth_session_registry r
      JOIN app_private.auth_principals p ON p.auth_user_id = r.auth_user_id
      LEFT JOIN public.managers m ON m.auth_user_id = p.auth_user_id
      LEFT JOIN public.talents  t ON t.auth_user_id = p.auth_user_id
     WHERE r.session_id = ${t.sessionId}::uuid AND r.auth_user_id = ${t.userId}::uuid`
  const r = rows[0]
  // 2. phiên phải do BE tạo lúc đăng nhập; đăng nhập thẳng vào Supabase không có dòng này
  if (!r || r.revoked || r.expired || !r.version_ok) throw new AppError('SESSION_REVOKED', 401)
  if (!r.active) throw new AppError('ACCOUNT_DISABLED', 403)        // 3. tài khoản còn dùng được
  if (r.kind !== need.kind) throw new AppError('FORBIDDEN', 403)     // 4. đúng loại người dùng
  if (!(need.purposes ?? ['full']).includes(r.purpose)) {           // 5. mật khẩu tạm, đặt lại, chưa có TOTP
    throw new AppError(r.purpose === 'mfa_setup' ? 'MFA_ENROLLMENT_REQUIRED' : 'PASSWORD_CHANGE_REQUIRED', 403)
  }
  if (r.kind === 'manager') {
    if (r.idle) {                                                    // 6. quá 30 phút không thao tác
      await db.$executeRaw`UPDATE app_private.auth_session_registry SET revoked_at = now()
                            WHERE session_id = ${t.sessionId}::uuid AND revoked_at IS NULL`
      throw new AppError('REAUTH_REQUIRED', 401)
    }
    if (!need.allowAal1 && (t.aal !== 'aal2' || !r.mfa_ok)) throw new AppError('MFA_REQUIRED', 403) // 7. TOTP của chính phiên này
    await db.$executeRaw`UPDATE app_private.auth_session_registry SET admin_last_activity_at = now()
                          WHERE session_id = ${t.sessionId}::uuid`
  }
  return { userId: t.userId, sessionId: t.sessionId, kind: r.kind, purpose: r.purpose }
}
```

Gắn vào Hono như middleware theo nhóm route:

```ts
// src/http/auth.ts
import { createMiddleware } from 'hono/factory'
export const requireActor = (deps: AppDeps, need: Need) => createMiddleware<{ Variables: { actor: Actor } }>(async (c, next) => {
  c.set('actor', await authenticate(deps.db, deps.authProvider, bearer(c), need, deps.authConfig))
  await next()
})
// app.use('/api/v1/me/*', requireActor(deps, { kind: 'talent' }))
// app.use('/api/v1/admin/*', requireActor(deps, { kind: 'manager' }))
// trong handler: const actor = c.get('actor')
```

Trạng thái tài năng: guard chỉ chặn `ended` (cột `active`). `paused`, `before_use`, `payment_waiting` vẫn qua guard; route nghiệp vụ nào cần chặn theo trạng thái thì tự kiểm (ví dụ `paused` → 403 `ACCOUNT_PAUSED`).

Quy tắc khi dùng `actor`:
- Lấy `talent_id` của người gọi từ DB theo `actor.userId`, **không** nhận `talentId` hay vai trò từ body hay query.
- Quản lý xem dữ liệu riêng của tài năng (hồ sơ, hội thoại, số liệu) thì ghi `manager_view_logs` trong cùng giao dịch, trước khi trả dữ liệu. Không ghi được nhật ký thì không trả dữ liệu.
- Chỉ đồng hồ của DB (`now()`) quyết định hết hạn; không tin giờ của client.
- Chỉ thao tác thật của quản lý mới gia hạn thời gian chờ: không viết request định kỳ chạy nền chỉ để giữ phiên.

---

## 7. Các luồng

### 7.1. API

| Phương thức | Đường dẫn | Ai | Kết quả |
|---|---|---|---|
| POST | `/api/v1/auth/login` | Công khai | `{ session, next }` với `next` ∈ `home`, `change-password`, `mfa-setup`, `mfa-verify` |
| POST | `/api/v1/auth/password` | Phiên `first_password`/`recovery`/`full` | 204; mọi phiên cũ bị thu hồi, phải đăng nhập lại |
| POST | `/api/v1/auth/password-reset` | Công khai | 202 chung, không cho biết email có tồn tại; BE gửi thư chứa link (§7.6) |
| POST | `/api/v1/auth/password-reset/verify` | Công khai | Nhận `tokenHash` từ link; trả `{ session, next: 'change-password' }` (phiên `recovery`) |
| GET | `/api/v1/auth/state` | Mọi phiên trong sổ | `{ kind, purpose, next }` để FE chọn màn |
| POST | `/api/v1/auth/mfa/enroll` | Quản lý, phiên `mfa_setup` | `{ factorId, qr, secret }` (chỉ trả một lần) |
| DELETE | `/api/v1/auth/mfa/enroll` | Quản lý, phiên `mfa_setup` | Hủy lượt đăng ký dở |
| POST | `/api/v1/auth/mfa/challenges` | Quản lý (`mfa_setup` hoặc `full` chưa xác minh) | `{ challengeRef, expiresAt }` |
| POST | `/api/v1/auth/mfa/challenges/{ref}/verify` | Như trên | `{ session, next: 'home' }` |
| POST | `/api/v1/auth/logout` | Mọi phiên | 204 |
| POST | `/api/v1/public/applications` | Công khai, có reCAPTCHA | 202; email đã có → 409 `EMAIL_ALREADY_REGISTERED` (§7.5) |
| POST | `/api/v1/admin/applications/{id}/approve` | Quản lý `full` | 202; tạo tài khoản theo §7.5 |
| POST | `/api/v1/admin/applications/{id}/reject` | Quản lý `full` | 204; thư từ chối câu cố định |
| POST | `/api/v1/admin/office-accounts` | Quản lý `full` | 201; tạo tài khoản văn phòng (§7.5) |
| POST | `/api/v1/admin/managers` | Quản lý `full` | 202; tạo quản lý, gửi thư mật khẩu tạm (§7.5) |
| POST | `/api/v1/admin/managers/{id}/disable` | Quản lý `full` | 204; nhận `transferToManagerId` (§7.5) |
| POST | `/api/v1/admin/managers/{id}/mfa/reset` | Quản lý `full` | 204; đặt lại TOTP cho quản lý khác (§7.7) |

Mọi route `/api/*`: `Cache-Control: no-store`; kiểm `Origin` thuộc `CORS_ORIGINS` với lệnh ghi; dữ liệu vào kiểm bằng zod `.strict()` (trường lạ → 422).

### 7.2. Đăng nhập và khóa 5 lần sai

```ts
// src/modules/auth/service.ts (trích)
import { createHmac } from 'node:crypto'

type Next = 'home' | 'change-password' | 'mfa-setup' | 'mfa-verify'
const emailHash = (key: string, email: string) => createHmac('sha256', key).update(email.trim().toLowerCase()).digest('hex')

async login(email: string, password: string, ip: string) {           // ip: clientAddress(c), theo TRUST_PROXY
  await this.rateLimit('login-ip:' + ip, 20, 60)                       // 20 lần / phút / IP
  const hash = emailHash(this.cfg.loginHmacKey, email)
  const known = await this.db.$queryRaw<Array<{ user_id: string; blocked: boolean }>>`
    SELECT i.auth_user_id AS user_id, COALESCE(s.blocked_until > now(), false) AS blocked
      FROM app_private.auth_login_identifiers i
      LEFT JOIN app_private.password_lock_state s ON s.auth_user_id = i.auth_user_id
     WHERE i.email_hash = ${hash}`
  if (known[0]?.blocked) throw new AppError('ACCOUNT_LOCKED', 429)     // không gọi Supabase khi đang khóa

  let tokens: TokenPair
  try { tokens = await this.provider.login(email, password) }
  catch (e) {
    if (e instanceof AppError && e.code === 'AUTH_INVALID' && known[0]) await this.recordFailure(known[0].user_id)
    throw e                                                           // lỗi 503 của Supabase không tính là sai mật khẩu
  }
  const t = await this.provider.verifyToken(tokens.access_token)
  await this.db.$executeRaw`UPDATE app_private.password_lock_state
                              SET consecutive_failures = 0, blocked_until = NULL WHERE auth_user_id = ${t.userId}::uuid`
  const next = await this.openSession(t, tokens)                       // §7.3
  return { session: tokens, next }
}

// Nguyên tử trong một câu lệnh. Đang khóa thì không tới đây, nên không kéo dài thời gian khóa.
private async recordFailure(userId: string) {
  await this.db.$executeRaw`
    INSERT INTO app_private.password_lock_state (auth_user_id, consecutive_failures, last_failed_at)
    VALUES (${userId}::uuid, 1, now())
    ON CONFLICT (auth_user_id) DO UPDATE SET
      consecutive_failures = CASE WHEN password_lock_state.blocked_until <= now() THEN 1
                                  ELSE password_lock_state.consecutive_failures + 1 END,
      blocked_until = CASE WHEN (CASE WHEN password_lock_state.blocked_until <= now() THEN 1
                                      ELSE password_lock_state.consecutive_failures + 1 END) >= 5
                           THEN now() + interval '15 minutes' END,
      last_failed_at = now()`
}
```

- `auth_login_identifiers` được ghi khi tạo tài khoản (§7.5). Email chưa có trong bảng vẫn bị giới hạn theo IP.
- Ai biết URL Auth và publishable key vẫn thử mật khẩu thẳng với Supabase mà bộ đếm của BE không thấy. Giới hạn tần suất ở Supabase (§3) bù cho điểm này.

### 7.3. Mở phiên sau khi đăng nhập

```ts
private async openSession(t: VerifiedToken, tokens: TokenPair): Promise<Next> {
  const p = await this.db.$queryRaw<Array<{ kind: Kind; must_change: boolean; version: bigint; active: boolean }>>`
    SELECT p.principal_kind AS kind, p.must_change_password AS must_change, p.security_version AS version,
           COALESCE(m.is_active, t.status <> 'ended', false) AS active
      FROM app_private.auth_principals p
      LEFT JOIN public.managers m ON m.auth_user_id = p.auth_user_id
      LEFT JOIN public.talents  t ON t.auth_user_id = p.auth_user_id
     WHERE p.auth_user_id = ${t.userId}::uuid`
  if (!p[0] || !p[0].active) {                                         // người dùng Auth chưa gắn hồ sơ hoặc đã ngừng
    await this.provider.signOut(tokens.access_token).catch(() => {})
    throw new AppError(p[0] ? 'ACCOUNT_DISABLED' : 'ACCOUNT_NOT_PROVISIONED', 403)
  }
  const { kind, must_change, version } = p[0]
  const hasTotp = kind === 'manager' && (await this.provider.factors(tokens.access_token)).some(f => f.status === 'verified')
  const purpose: Purpose = must_change ? 'first_password' : kind === 'manager' && !hasTotp ? 'mfa_setup' : 'full'
  const maxHours = kind === 'talent' ? this.cfg.talentDays * 24 : this.cfg.managerMaxHours
  await this.db.$executeRaw`
    INSERT INTO app_private.auth_session_registry
      (session_id, auth_user_id, purpose, security_version_at_issue, auth_time, absolute_expires_at,
       admin_last_activity_at, password_verified_at)
    VALUES (${t.sessionId}::uuid, ${t.userId}::uuid, ${purpose}, ${version}, now(),
            now() + make_interval(hours => ${maxHours}), ${kind === 'manager' ? new Date() : null}, now())`
  if (purpose === 'first_password') return 'change-password'
  if (purpose === 'mfa_setup') return 'mfa-setup'
  return kind === 'manager' ? 'mfa-verify' : 'home'
}
```

`session_id` là khóa chính: cùng một phiên không mở hai lần. Sau khi làm mới token, `session_id` giữ nguyên nên sổ phiên vẫn khớp.

### 7.4. TOTP của quản lý

Lần đầu (phiên `mfa_setup`):

1. `POST /mfa/enroll`: chặn nếu đã có factor `verified` (`MFA_ENROLLMENT_NOT_ALLOWED`) hoặc đang có lượt dở (`MFA_SETUP_PENDING`, dùng `INSERT … ON CONFLICT DO NOTHING` vào `auth_mfa_enrollments`, hạn 10 phút). Gọi `enrollTotp`, trả `qr` và `secret` **một lần**, không lưu, không ghi nhật ký.
2. FE hiện QR (thẻ `<img src={qr}>`) và nút hiện `secret` để nhập tay; người dùng nhập mã 6 số.
3. `POST /mfa/challenges` rồi `POST /mfa/challenges/{ref}/verify` như lần sau.
4. Muốn làm lại: `DELETE /mfa/enroll` chỉ xóa factor **chưa xác minh** của chính người đó.

Mỗi lần đăng nhập (đã có TOTP):

```ts
async challenge(token: string, factorId: string) {
  const a = await this.authenticate(token, { kind: 'manager', purposes: ['mfa_setup', 'full'], allowAal1: true })
  if (!(await this.provider.factors(token)).some(f => f.id === factorId)) throw new AppError('FACTOR_NOT_ALLOWED', 403)
  await this.rateLimit('mfa-challenge:' + a.sessionId, 10, 60)
  const c = await this.provider.challenge(token, factorId)
  const [row] = await this.db.$queryRaw<Array<{ id: string }>>`
    INSERT INTO app_private.auth_challenges (session_id, auth_user_id, factor_id, provider_challenge_id, purpose, expires_at)
    VALUES (${a.sessionId}::uuid, ${a.userId}::uuid, ${factorId}, ${c.id},
            ${a.purpose === 'mfa_setup' ? 'enrollment' : 'login'}, ${c.expiresAt}) RETURNING id`
  return { challengeRef: row!.id, expiresAt: c.expiresAt.toISOString() }
}

async verify(token: string, ref: string, code: string) {
  const a = await this.authenticate(token, { kind: 'manager', purposes: ['mfa_setup', 'full'], allowAal1: true })
  const [ch] = await this.db.$queryRaw<Array<{ factor_id: string; provider_challenge_id: string; usable: boolean }>>`
    UPDATE app_private.auth_challenges SET attempts_used = attempts_used + 1
     WHERE id = ${ref}::uuid AND session_id = ${a.sessionId}::uuid AND state = 'pending'
     RETURNING factor_id, provider_challenge_id, (expires_at > now() AND attempts_used <= 5) AS usable`
  if (!ch) throw new AppError('CHALLENGE_CONSUMED', 409)
  if (!ch.usable) throw new AppError('CHALLENGE_EXPIRED', 409)
  const tokens = await this.provider.verify(token, ch.factor_id, ch.provider_challenge_id, code) // sai mã → AUTH_INVALID
  const t = await this.provider.verifyToken(tokens.access_token)
  if (t.userId !== a.userId || t.sessionId !== a.sessionId || t.aal !== 'aal2') throw new AppError('MFA_PROOF_INVALID', 401)
  await this.db.$transaction([
    this.db.$executeRaw`UPDATE app_private.auth_challenges SET state = 'verified', verified_at = now() WHERE id = ${ref}::uuid`,
    this.db.$executeRaw`UPDATE app_private.auth_session_registry
        SET purpose = 'full', mfa_factor_id = ${ch.factor_id}, mfa_verified_at = now(),
            mfa_policy_version = ${this.cfg.mfaPolicyVersion}, admin_last_activity_at = now()
      WHERE session_id = ${a.sessionId}::uuid`,
    this.db.$executeRaw`DELETE FROM app_private.auth_mfa_enrollments WHERE session_id = ${a.sessionId}::uuid`,
  ])
  return { session: tokens, next: 'home' as const }
}
```

- `allowAal1: true` chỉ dùng cho đúng hai route này: chúng là nơi phiên `aal1` đi lên `aal2`.
- Bằng chứng MFA lấy từ challenge do server lưu và token `aal2` mới, **không** từ thông tin client gửi lên.
- Bộ đếm sai TOTP tách khỏi bộ đếm sai mật khẩu.

### 7.5. Nộp đơn, cấp tài khoản, vô hiệu hóa quản lý

**Kiểm email đã có** (dùng chung cho nộp đơn, duyệt đơn, tạo tài khoản văn phòng, tạo quản lý): email chuẩn hóa (trim + chữ thường) đã có trong `talent_applications.email_normalized` (mọi trạng thái) **hoặc** HMAC của nó đã có trong `auth_login_identifiers` → 409 `EMAIL_ALREADY_REGISTERED`, FE hiện 「既に登録されています」. UNIQUE ở hai cột này là lớp chặn cuối khi hai request đến cùng lúc.

**Nộp đơn** (`POST /api/v1/public/applications`): kiểm reCAPTCHA v3 ở BE (gọi `https://www.google.com/recaptcha/api/siteverify` với `RECAPTCHA_SECRET_KEY`; điểm dưới `RECAPTCHA_MIN_SCORE` hoặc sai `action` → 422 `CAPTCHA_FAILED`), giới hạn tần suất theo IP, kiểm email đã có, rồi ghi đơn `pending`.

**Duyệt đơn.** Gọi Supabase Auth không nằm trong giao dịch DB được, nên làm theo các bước có thể làm lại:

1. Giao dịch 1: khóa đơn (`version`, `status='pending'`), kiểm lại email đã có trong `auth_login_identifiers` (có thể đã thành tài khoản văn phòng hoặc quản lý sau khi đơn nộp): có → 409 `EMAIL_ALREADY_REGISTERED`, đơn **giữ `pending`**, quản lý tự từ chối. Không có thì chuyển `approved`, ghi người duyệt, `domain_operations` + `outbox_events` (chỉ chứa mã tham chiếu, không chứa mật khẩu).
2. Worker: sinh mật khẩu ngẫu nhiên (`crypto.randomBytes(18).toString('base64url')`), gọi `createUser`. Hết giờ chờ thì tra lại bằng email trước khi gọi lại; email đã thuộc người dùng khác ngoài luồng này → dừng ở trạng thái lỗi, quản lý xử lý tay.
3. Giao dịch 2: `auth_principals` (`principal_kind='talent'`, `must_change_password=true`) → `talents` (`before_use`, chép `email`) → `talent_manager_assignments` (người duyệt) → `auth_login_identifiers` (băm email như §7.2).
4. Gửi thư chứa mật khẩu tạm **một lần** qua SMTP của BE, trong cùng lần chạy của worker. Mật khẩu chỉ ở bộ nhớ, không vào DB, nhật ký hay outbox. Gửi lỗi do SMTP thì lần thử lại sinh mật khẩu mới (`setPassword`) rồi gửi lại, tối đa 3 lần; vẫn lỗi thì ghi trạng thái lỗi để màn duyệt đơn hiện cho quản lý, tài năng dùng quên mật khẩu. Không có nút gửi lại.

Từ chối: giao dịch chuyển `rejected` + outbox; worker gửi thư câu cố định, không nêu lý do. Email đó không nộp lại được.

**Tài khoản văn phòng** (quản lý tạo): kiểm email đã có → `createUser` với mật khẩu ngẫu nhiên không ai biết (không gửi, không lưu) → `auth_principals` (`must_change_password=false`) → `talents` (`account_type='office'`, `status='in_use'`) → `talent_manager_assignments` (người tạo) → `auth_login_identifiers`. Không gửi thư. Người dùng vào màn đăng nhập tài năng, bấm quên mật khẩu để đặt mật khẩu đầu.

**Quản lý mới** (quản lý tạo, tên + email): như duyệt đơn bước 2–4 với `principal_kind='manager'`, `managers.is_active=true`, `must_change_password=true`. Lần đầu đăng nhập: đổi mật khẩu → đăng nhập lại → đăng ký TOTP (phiên `mfa_setup`).

**Vô hiệu hóa quản lý** (một giao dịch): khóa dòng quản lý đích và các quản lý đang hiệu lực theo `id` tăng dần (`FOR UPDATE`); đích là chính người gọi → 409 `CANNOT_DISABLE_SELF`; đích là quản lý hiệu lực cuối cùng → 409 `LAST_ACTIVE_MANAGER`; chuyển mọi dòng `talent_manager_assignments` đang hiệu lực của đích sang `transferToManagerId` (phải là quản lý đang hiệu lực khác đích); `is_active=false`; ghi nhật ký thao tác. Trigger `trg_managers_revoke_disabled` thu hồi mọi phiên của người đó.

Không dùng trigger trên `auth.users` để tự cấp vai trò.

### 7.6. Đổi mật khẩu, quên mật khẩu, đăng xuất

```ts
async changePassword(token: string, password: string, kind: Kind) {
  const a = await this.authenticate(token, { kind, purposes: ['first_password', 'recovery', 'full'] })
  await this.provider.updatePassword(token, password)                    // Supabase kiểm độ mạnh theo cấu hình
  await this.db.$transaction([
    this.db.$executeRaw`UPDATE app_private.auth_principals
        SET must_change_password = false, security_version = security_version + 1 WHERE auth_user_id = ${a.userId}::uuid`,
    this.db.$executeRaw`UPDATE app_private.auth_session_registry SET revoked_at = now()
        WHERE auth_user_id = ${a.userId}::uuid AND revoked_at IS NULL`,
  ])
  await this.provider.signOut(token).catch(() => {})                    // FE chuyển về màn đăng nhập
}

async logout(token: string) {
  const t = await this.provider.verifyToken(token)
  // Thu hồi trong DB trước: trigger tắt luôn đăng ký thông báo đẩy của phiên này.
  await this.db.$executeRaw`UPDATE app_private.auth_session_registry SET revoked_at = now()
      WHERE session_id = ${t.sessionId}::uuid AND auth_user_id = ${t.userId}::uuid AND revoked_at IS NULL`
  await this.provider.signOut(token).catch(() => {})                    // Supabase lỗi thì quyền ở app vẫn đã bị chặn
}
```

Quên mật khẩu (Supabase không gửi thư; BE gửi):

1. `POST /auth/password-reset` (`{ email, kind }`): giới hạn tần suất theo IP và theo email đã băm, ghi `app_private.password_reset_requests` + `domain_operations` + `outbox_events` (outbox chỉ chứa `id` của dòng yêu cầu; email đã băm chỉ dùng làm khóa giới hạn tần suất) rồi **trả 202 ngay**. Thời gian trả lời như nhau dù email có tài khoản hay không, nên không đoán được email tồn tại qua thời gian. Worker gọi `recoveryToken(email)`; có token thì dựng link `APP_PUBLIC_URL + '/reset-password#token_hash=' + token` (quản lý: `/admin/reset-password`) và gửi qua SMTP của BE; không có token (email không có tài khoản) thì không gửi gì. Token đặt sau `#` (fragment) nên trình duyệt không gửi lên máy chủ: không vào nhật ký request của Vercel hay nginx.
2. Màn đặt lại ở FE đọc `token_hash` từ `location.hash`, xóa nó khỏi thanh địa chỉ (`history.replaceState`), gửi `POST /auth/password-reset/verify`. BE gọi `verifyRecovery`, mở phiên trong sổ như §7.3 nhưng `purpose='recovery'`, trả token. Link hết hạn theo "Email OTP Expiration" (§3); đã dùng hoặc hết hạn → 400 `RECOVERY_LINK_INVALID` (không dùng 401 để FE không nhầm với phiên bị thu hồi rồi đăng xuất).
3. FE `setSession` rồi gọi `POST /auth/password`; phiên `recovery` chỉ được đổi mật khẩu. Quản lý sau khi đặt lại vẫn phải qua TOTP.

Tài khoản văn phòng đặt mật khẩu đầu cũng bằng luồng này. Email thô không nằm trong payload outbox: request ghi vào `app_private.password_reset_requests` (`id`, `email`, `kind`, `created_at`), outbox chỉ chứa `id`; worker đọc, gửi xong thì xóa dòng đó (runtime có SELECT, INSERT, DELETE trên bảng này; dòng quá 1 ngày bị dọn).

### 7.7. Đặt lại TOTP cho quản lý mất máy

Quản lý `full` (`aal2`) đặt lại cho **quản lý khác** (`POST /api/v1/admin/managers/{id}/mfa/reset`, có `Idempotency-Key`):

1. Đích là chính người gọi → 409 `CANNOT_RESET_SELF`; đích không tồn tại hoặc đã bị vô hiệu hóa → 404.
2. Gọi `deleteTotpFactors(userId của đích)`.
3. Giao dịch: `auth_principals.security_version + 1` (thu hồi mọi phiên của đích), ghi nhật ký thao tác (người làm, quản lý đích).
4. Lần đăng nhập sau, đích vào phiên `mfa_setup` và quét QR mới (§7.4).

Không có route tự đặt lại TOTP cho chính mình; mất máy thì nhờ quản lý khác.

---

## 8. Phía FE

```ts
// lib/auth/client.ts — client Supabase CHỈ để lưu và làm mới phiên
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
const clients = new Map<string, SupabaseClient>()
export function authClient(storageKey: 'ai-talent-auth' | 'ai-talent-admin-auth' = 'ai-talent-auth') {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('AUTH_NOT_CONFIGURED')
  let client = clients.get(storageKey)
  if (!client) {
    // detectSessionInUrl: false — link đặt lại mật khẩu do BE dựng và BE đổi lấy phiên (§7.6), SDK không tự đọc URL.
    client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey } })
    clients.set(storageKey, client)
  }
  return client
}
```

```ts
// Đăng nhập: BE đăng nhập hộ, FE chỉ nhận token rồi giao cho SDK giữ.
const result = await authApi.login(email, password)          // POST /api/v1/auth/login
await authClient().auth.setSession(result.session)
router.replace({ home: '/home', 'change-password': '/password', 'mfa-setup': '/admin/mfa/setup', 'mfa-verify': '/admin/mfa' }[result.next])

// Mỗi request tới BE: lấy token còn hạn (SDK tự làm mới).
const { data } = await authClient().auth.getSession()
await apiFetch('/api/v1/...', { token: data.session?.access_token })
```

- Trong callback `onAuthStateChange` **không** `await` hàm của SDK (SDK giữ khóa; dùng `setTimeout(…, 0)`).
- Lỗi 401 `SESSION_REVOKED`/`REAUTH_REQUIRED` → `signOut({ scope: 'local' })` rồi về màn đăng nhập. 403 `MFA_REQUIRED` → màn nhập TOTP.
- Đăng xuất: hủy đăng ký thông báo đẩy ở BE → `POST /auth/logout` → hủy đăng ký ở trình duyệt → `signOut({ scope: 'local' })` (thứ tự ở hướng dẫn PWA §6.4).
- PWA trên iPhone và Safari giữ phiên riêng: mở từ màn hình chính phải đăng nhập lại.
- Màn quản trị (`/admin`) dùng `storageKey` khác (`ai-talent-admin-auth`) để phiên quản lý và tài năng trên cùng máy không đè nhau.

---

## 9. Mã lỗi

Mọi lỗi trả `{ "error": { "code": "...", "requestId": "..." } }`. FE dịch `code` sang câu tiếng Nhật trong `lib/messages.ts`; không hiện thông điệp gốc của Supabase.

| Mã | HTTP | Khi nào |
|---|---|---|
| `INPUT_INVALID` | 422 | Dữ liệu vào sai, có trường lạ |
| `AUTH_INVALID` | 401 | Sai email/mật khẩu, sai mã TOTP. Không phân biệt email có tồn tại hay không |
| `ACCOUNT_LOCKED` | 429 | Đang trong 15 phút khóa |
| `RATE_LIMITED` | 429 | Vượt giới hạn tần suất |
| `AUTH_REQUIRED` | 401 | Thiếu hoặc sai token |
| `SESSION_REVOKED` | 401 | Phiên không có trong sổ, đã thu hồi, hết hạn tuyệt đối, hoặc `security_version` đã đổi |
| `REAUTH_REQUIRED` | 401 | Quản lý quá 30 phút không thao tác |
| `MFA_REQUIRED` | 403 | Quản lý chưa xác minh TOTP trong phiên này |
| `MFA_ENROLLMENT_REQUIRED` | 403 | Quản lý chưa đăng ký TOTP |
| `PASSWORD_CHANGE_REQUIRED` | 403 | Phiên mật khẩu tạm hoặc đặt lại gọi route nghiệp vụ |
| `MFA_ENROLLMENT_NOT_ALLOWED` / `MFA_SETUP_PENDING` | 403 / 409 | Đã có TOTP / đang có lượt đăng ký dở |
| `FACTOR_NOT_ALLOWED` | 403 | `factorId` không thuộc người gọi |
| `CHALLENGE_EXPIRED` / `CHALLENGE_CONSUMED` | 409 | Lượt xác minh hết hạn, hết số lần thử / đã dùng |
| `MFA_PROOF_INVALID` | 401 | Token sau xác minh không đúng người, đúng phiên hoặc không phải `aal2` |
| `ACCOUNT_DISABLED` / `ACCOUNT_NOT_PROVISIONED` | 403 | Tài khoản bị vô hiệu, đã ngừng / người dùng Auth chưa có hồ sơ |
| `FORBIDDEN` | 403 | Sai loại người dùng cho route |
| `VERSION_CONFLICT` | 409 | Khóa lạc quan thất bại |
| `EMAIL_ALREADY_REGISTERED` | 409 | Email đã có (đơn mọi trạng thái hoặc tài khoản, §7.5). FE hiện 「既に登録されています」 |
| `CAPTCHA_FAILED` | 422 | reCAPTCHA v3 không đạt |
| `RECOVERY_LINK_INVALID` | 400 | Link đặt lại mật khẩu sai, đã dùng hoặc hết hạn |
| `ACCOUNT_PAUSED` | 403 | Tài năng `paused` gọi route nghiệp vụ bị chặn khi tạm dừng |
| `CANNOT_DISABLE_SELF` / `LAST_ACTIVE_MANAGER` | 409 | Vô hiệu hóa chính mình / quản lý hiệu lực cuối cùng |
| `CANNOT_RESET_SELF` | 409 | Đặt lại TOTP cho chính mình |
| `AUTH_PROVIDER_UNAVAILABLE` | 503 | Supabase Auth lỗi hoặc hết giờ chờ. Không tính là sai mật khẩu |

---

## 10. Không được làm

- Gọi `signInWithPassword` từ trình duyệt; đưa secret key vào FE hoặc biến `NEXT_PUBLIC_*`.
- Phân quyền theo `user_metadata`, `app_metadata` do client ghi, hoặc giải mã JWT không kiểm chữ ký (`jwt-decode`).
- Dùng `postgres` làm `DATABASE_URL`; tắt kiểm chứng chỉ TLS; gỡ trigger chặn ghi để chạy cho được.
- Lưu hoặc ghi nhật ký mật khẩu, mã TOTP, secret, QR, token, email thô trong khóa giới hạn tần suất.
- Tạo policy cho `anon`/`authenticated`; mở Data API cho FE đọc bảng.
- Sửa migration đã áp. Thay đổi đi bằng migration mới.

---

## 11. Thứ tự làm và tiêu chí xong

1. Cấu hình Supabase (§3), biến môi trường (§4), LOGIN `talent_api` (§5.1). Xong khi: `/health` trả `database: up` với `talent_api`.
2. Cổng + adapter Auth (§6.1–6.2). Xong khi: SB-01…SB-03 đạt trên Supabase dev.
3. `authenticate` + middleware (§6.3). Xong khi: AU-G01…AU-G12 đạt.
4. Đăng nhập, khóa, mở phiên (§7.2–7.3). Xong khi: AU-L01…AU-L13 đạt.
5. TOTP quản lý (§7.4), đặt lại TOTP (§7.7). Xong khi: AU-M01…AU-M13 đạt, và thử tay bằng Google Authenticator hoặc 1Password trên Supabase dev.
6. Đổi mật khẩu, đăng xuất, quên mật khẩu (§7.6), nộp đơn, cấp tài khoản, vô hiệu hóa quản lý (§7.5). Xong khi: AU-P01…AU-P08, AU-R01…AU-R10 đạt.
7. FE (§8). Xong khi: E2E-A01…E2E-A07 đạt.

Mỗi bước: `npm run typecheck`, `npm test`, `npm run test:local` (API) và `npm run lint`, `npm test` (web) sạch.
