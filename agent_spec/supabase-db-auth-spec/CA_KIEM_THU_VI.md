# Ca kiểm thử Supabase Database và Auth

Đi kèm [HUONG_DAN_TICH_HOP_VI.md](HUONG_DAN_TICH_HOP_VI.md) (viết tắt HD). Mỗi nhóm ca ghi mục HD tương ứng.

Loại kiểm thử:
- **TH** (tích hợp): `node:test` + PostgreSQL cục bộ thật đã chạy đủ migration + Auth **giả** (cài `AuthProvider` trong bộ nhớ). Không bao giờ trỏ tới Supabase.
- **SB** (Supabase thật): chạy tay hoặc bằng script với project **dev**; tài khoản thử tạo riêng rồi xóa.
- **E2E**: kiểm tay trên trình duyệt thật với FE + BE + Supabase dev.

Ca nào chưa chạy được thì ghi `CHƯA CHẠY` kèm lý do, không ghi đạt.

---

## 1. Chuẩn bị

### 1.1. Postgres cục bộ cho TH

```bash
npm run test:local   # trong repo BE
```

Script dựng một Postgres tạm dưới `/tmp`, chạy đủ migration, tạo `auth.users` giả và LOGIN `talent_api` (thuộc `talent_runtime`), chạy các bộ test rồi xóa DB. Test nhận hai chuỗi kết nối:
- `TEST_DATABASE_URL`: LOGIN runtime `talent_api`, dùng để kiểm quyền thật của runtime (DB-04…DB-07 và mọi ca qua API).
- `TEST_OWNER_DATABASE_URL`: chủ sở hữu, chỉ để tạo dữ liệu mẫu và thử dữ liệu sai.

Script `tools/test-local.sh` do dự án viết. File test auth (`src/modules/auth/auth.integration.test.ts`) phải nằm trong danh sách bộ tích hợp của script này. Bộ gửi thư và reCAPTCHA dùng bản giả (ghi lại thư đã gửi, trả điểm cấu hình được), không gọi SMTP hay Google thật.

### 1.2. Khung test

```ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { AuthProvider, AuthFactor, VerifiedToken } from '../../core/auth.ts'
import { AppError } from '../../core/errors.ts'
import { createDatabase } from '../../infra/database/client.ts'

const url = process.env.TEST_DATABASE_URL, ownerUrl = process.env.TEST_OWNER_DATABASE_URL
const local = !!url && !!ownerUrl && [url, ownerUrl].every(u => ['localhost', '127.0.0.1'].includes(new URL(u).hostname))

// Auth giả: token là chuỗi ngẫu nhiên ánh xạ sang claims. Mã TOTP đúng là '012345'.
function fakeAuth(owner: ReturnType<typeof createDatabase>) {   // auth.users chỉ owner ghi được
  const users = new Map<string, { id: string; password: string; factors: AuthFactor[] }>()
  const tokens = new Map<string, VerifiedToken>()
  const recovery = new Map<string, string>()   // token trong link đặt lại → userId, dùng một lần
  const issue = (userId: string, sessionId = randomUUID(), aal: 'aal1' | 'aal2' = 'aal1') => {
    const access_token = randomUUID(); tokens.set(access_token, { userId, sessionId, aal })
    return { access_token, refresh_token: randomUUID(), expires_at: Math.floor(Date.now() / 1000) + 3600 }
  }
  const claim = (t: string) => { const c = tokens.get(t); if (!c) throw new AppError('AUTH_REQUIRED', 401); return c }
  const userOf = (t: string) => [...users.values()].find(u => u.id === claim(t).userId)!
  const provider: AuthProvider = {
    async createUser(email, password) {
      const id = randomUUID(); await owner.$executeRaw`INSERT INTO auth.users(id) VALUES (${id}::uuid)`
      users.set(email, { id, password, factors: [] }); return { userId: id }
    },
    async login(email, password) { const u = users.get(email); if (!u || u.password !== password) throw new AppError('AUTH_INVALID', 401); return issue(u.id) },
    async verifyToken(t) { return claim(t) },
    async factors(t) { return userOf(t).factors },
    async enrollTotp(t) { const id = randomUUID(); userOf(t).factors.push({ id, factor_type: 'totp', status: 'unverified' }); return { factorId: id, qr: 'data:image/svg+xml;base64,PHN2Zy8+', secret: 'TEST' } },
    async removeFactor(t, id) { userOf(t).factors = userOf(t).factors.filter(f => f.id !== id) },
    async challenge() { return { id: randomUUID(), expiresAt: new Date(Date.now() + 300_000) } },
    async verify(t, factorId, _challengeId, code) {
      if (code !== '012345') throw new AppError('AUTH_INVALID', 401)
      userOf(t).factors.find(f => f.id === factorId)!.status = 'verified'
      const c = claim(t); return issue(c.userId, c.sessionId, 'aal2')       // cùng session_id, aal2 (HD §6.2)
    },
    async updatePassword(t, p) { userOf(t).password = p },
    async signOut() {},
    async setPassword(id, p) { const u = [...users.values()].find(x => x.id === id)!; u.password = p },
    async recoveryToken(email) { const u = users.get(email); if (!u) return null; const h = randomUUID(); recovery.set(h, u.id); return h },
    async findUserByEmail(email) { const u = users.get(email.trim().toLowerCase()); return u ? { userId: u.id } : null },
    async deleteTotpFactors(id) { const u = [...users.values()].find(x => x.id === id); if (u) u.factors = u.factors.filter(f => f.factor_type !== 'totp') },
    async verifyRecovery(h) { const id = recovery.get(h); if (!id) throw new AppError('RECOVERY_LINK_INVALID', 400); recovery.delete(h); return issue(id) },
  }
  return { provider, users, tokens, issue }
}

test('auth', { skip: !local }, async t => {
  const db = createDatabase(url!), owner = createDatabase(ownerUrl!)   // owner: chỉ dữ liệu mẫu
  try {
    // Dữ liệu mẫu: createUser → auth_principals → managers/talents → auth_login_identifiers (HD §7.5)
    await t.test('AU-L01 tài năng đăng nhập đúng', async () => { /* … */ })
  } finally { await db.$disconnect(); await owner.$disconnect() }   // mỗi ca dùng email ngẫu nhiên; không xóa dữ liệu ngoài ca
})
```

Thử "đã qua 30 phút" mà không phải chờ: sửa thẳng dòng trong DB cục bộ bằng kết nối owner (`UPDATE app_private.auth_session_registry SET admin_last_activity_at = now() - interval '31 minutes'`). Cột `absolute_expires_at` không sửa được (trigger), nên muốn thử hết hạn thì INSERT dữ liệu mẫu với `auth_time` và `absolute_expires_at` đã qua.

---

## 2. Ca tích hợp (TH)

### 2.1. DB và quyền (HD §5)

| Mã | Bước | Kết quả mong đợi |
|---|---|---|
| DB-01 | Khởi động API với `DATABASE_URL` = `postgres` | Dừng ngay với `DATABASE_RUNTIME_ROLE_REQUIRED` |
| DB-02 | Khởi động API với LOGIN thuộc `talent_runtime` | `/health` trả `{"ok":true,"database":"up"}` |
| DB-03 | Liệt kê bảng trong `public`, `app_private` | Mọi bảng bật RLS; `anon`, `authenticated` không có quyền nào |
| DB-04 | Bằng LOGIN runtime: `ALTER TABLE public.talents ADD COLUMN x int` | Lỗi 42501 (không đủ quyền) |
| DB-05 | Bằng LOGIN runtime: `UPDATE public.activity_logs …` hoặc `TRUNCATE` | Lỗi 42501 |
| DB-06 | Bằng LOGIN runtime: `INSERT` vào `public.social_accounts` | Lỗi 55000 (bảng đang chặn ghi) hoặc 42501 |
| DB-07 | Thêm bảng theo HD §5.2 nhưng bỏ `GRANT`/`POLICY` | Runtime lỗi 42501 hoặc đọc ra 0 dòng: chứng minh bước cấp quyền là bắt buộc |
| DB-08 | Tạo `managers` với `auth_user_id` không có trong `auth.users` | Lỗi 23503 (khóa ngoại) |
| DB-09 | Xóa người dùng trong `auth.users` còn `auth_principals` | Lỗi 23503 |
| DB-10 | Hai giao dịch cùng `UPDATE talent_applications … WHERE version = 1` | Đúng một giao dịch đổi 1 dòng; bên kia 0 dòng → `VERSION_CONFLICT` |

### 2.2. Guard (HD §6.3)

| Mã | Bước | Kết quả mong đợi |
|---|---|---|
| AU-G01 | Gọi route tài năng không có `Authorization` | 401 `AUTH_REQUIRED` |
| AU-G02 | Token hợp lệ nhưng `session_id` không có trong sổ phiên (đăng nhập thẳng vào Supabase) | 401 `SESSION_REVOKED` |
| AU-G03 | Phiên đã có `revoked_at` | 401 `SESSION_REVOKED` |
| AU-G04 | Phiên có `absolute_expires_at` đã qua | 401 `SESSION_REVOKED` |
| AU-G05 | Tăng `auth_principals.security_version` sau khi mở phiên | 401 `SESSION_REVOKED` |
| AU-G06 | Chuyển tài năng sang `ended` | Mọi phiên bị thu hồi (trigger); request kế tiếp 401 |
| AU-G07 | Token tài năng gọi route quản lý, và ngược lại | 403 `FORBIDDEN` |
| AU-G08 | Phiên `first_password` gọi route nghiệp vụ | 403 `PASSWORD_CHANGE_REQUIRED`; `POST /auth/password` vẫn gọi được |
| AU-G09 | Quản lý `full`, token `aal1` gọi `/admin/*` | 403 `MFA_REQUIRED` |
| AU-G10 | Quản lý `full` `aal2`, `admin_last_activity_at` lùi 31 phút | 401 `REAUTH_REQUIRED`, phiên bị thu hồi. Lùi 29 phút thì qua và mốc được cập nhật |
| AU-G11 | Đổi `MFA_POLICY_VERSION` rồi gọi bằng phiên cũ | 403 `MFA_REQUIRED` |
| AU-G12 | Body chứa `talentId` của người khác | 422 (trường lạ) hoặc bị bỏ qua; chỉ dữ liệu của người gọi được trả |

### 2.3. Đăng nhập và khóa (HD §7.2, §7.3)

| Mã | Bước | Kết quả mong đợi |
|---|---|---|
| AU-L01 | Tài năng đăng nhập đúng | 200, `next='home'`; sổ phiên có 1 dòng `purpose='full'`, hạn = bây giờ + 30 ngày |
| AU-L02 | Sai mật khẩu 4 lần rồi đúng | Đăng nhập được; bộ đếm về 0 |
| AU-L03 | Sai 5 lần liên tiếp | Lần 5 trả `AUTH_INVALID`; lần 6 (kể cả mật khẩu đúng) trả 429 `ACCOUNT_LOCKED` **mà không gọi** `provider.login` |
| AU-L04 | Đang khóa, thử thêm 3 lần | `blocked_until` không đổi |
| AU-L05 | Khóa đã hết hạn, sai 1 lần | Bộ đếm = 1, chưa khóa |
| AU-L06 | 5 request sai gửi song song | Bộ đếm = 5 và đã khóa (không mất lượt do tranh chấp) |
| AU-L07 | Auth trả 503 khi đăng nhập | 503 `AUTH_PROVIDER_UNAVAILABLE`; bộ đếm không tăng |
| AU-L08 | Người dùng Auth chưa có `auth_principals` | 403 `ACCOUNT_NOT_PROVISIONED`; không có dòng sổ phiên |
| AU-L09 | Tài năng có `must_change_password=true` | `next='change-password'`, `purpose='first_password'` |
| AU-L10 | Quản lý chưa có TOTP / đã có TOTP | `next='mfa-setup'` / `next='mfa-verify'` |
| AU-L11 | 21 lần đăng nhập trong một phút từ một IP | Lần 21 trả 429 `RATE_LIMITED` |
| AU-L12 | Body có thêm trường `role` | 422 `INPUT_INVALID` |
| AU-L13 | Lệnh ghi không có `Origin` hợp lệ | 403; header `Cache-Control: no-store` |

### 2.4. TOTP quản lý (HD §7.4)

| Mã | Bước | Kết quả mong đợi |
|---|---|---|
| AU-M01 | Phiên `mfa_setup` gọi `enroll` | Trả `qr` (data URL SVG) và `secret`; không cột nào trong DB chứa hai giá trị này |
| AU-M02 | Gọi `enroll` lần hai khi lượt đầu chưa xong | 409 `MFA_SETUP_PENDING` |
| AU-M03 | Đã có TOTP `verified` mà gọi `enroll` | 403 `MFA_ENROLLMENT_NOT_ALLOWED` |
| AU-M04 | Challenge với `factorId` của người khác | 403 `FACTOR_NOT_ALLOWED` |
| AU-M05 | Verify mã sai | 401 `AUTH_INVALID`; `attempts_used` tăng; phiên vẫn chưa qua MFA |
| AU-M06 | Verify mã đúng | Token mới `aal2`, cùng `session_id`; sổ phiên `purpose='full'`, có `mfa_factor_id`, `mfa_verified_at`, `mfa_policy_version` |
| AU-M07 | Verify cùng `challengeRef` lần hai | 409 `CHALLENGE_CONSUMED` |
| AU-M08 | Quá 5 lần thử hoặc quá hạn | 409 `CHALLENGE_EXPIRED` |
| AU-M09 | Auth giả trả token `aal2` của **phiên khác** | 401 `MFA_PROOF_INVALID`; sổ phiên không đổi |
| AU-M10 | Challenge tạo ở phiên A, verify ở phiên B cùng người | 409 `CHALLENGE_CONSUMED` (không tìm thấy theo phiên B) |
| AU-M11 | Đăng nhập lại sau khi đã có TOTP | Bắt buộc qua TOTP; không có đường bỏ qua |
| AU-M12 | Quản lý A đặt lại TOTP cho quản lý B | 204; B không còn factor TOTP; mọi phiên của B bị thu hồi; có dòng nhật ký thao tác; B đăng nhập lại → `next='mfa-setup'` |
| AU-M13 | Quản lý đặt lại TOTP cho chính mình | 409 `CANNOT_RESET_SELF`; factor không đổi |

### 2.5. Đổi mật khẩu, đăng xuất (HD §7.6)

| Mã | Bước | Kết quả mong đợi |
|---|---|---|
| AU-P01 | Phiên `first_password` đổi mật khẩu | 204; `must_change_password=false`; `security_version` tăng; mọi phiên của người đó bị thu hồi |
| AU-P02 | Dùng token cũ sau AU-P01 | 401 `SESSION_REVOKED` |
| AU-P03 | Đăng xuất | Phiên bị thu hồi; đăng ký thông báo đẩy của phiên đó có `is_active=false` (trigger) |
| AU-P04 | Đăng xuất khi Auth lỗi | 204; token cũ vẫn bị app từ chối |
| AU-P05 | Hai máy cùng tài khoản, đăng xuất máy 1 | Máy 2 vẫn dùng được |
| AU-P06 | Quên mật khẩu với email có và không có | Cả hai trả 202 ngay (thư gửi ở worker), nội dung giống nhau; chỉ email có tài khoản nhận thư, thư chứa link `APP_PUBLIC_URL/reset-password#token_hash=…` (token sau `#`) |
| AU-P07 | `password-reset/verify` với token đúng | Trả phiên `purpose='recovery'`, `next='change-password'`; gọi route nghiệp vụ → 403 `PASSWORD_CHANGE_REQUIRED` |
| AU-P08 | Dùng lại token ở AU-P07, hoặc token sai | 400 `RECOVERY_LINK_INVALID` |

### 2.6. Nộp đơn, cấp tài khoản, vô hiệu hóa quản lý (HD §7.5)

| Mã | Bước | Kết quả mong đợi |
|---|---|---|
| AU-R01 | Nộp đơn hợp lệ, reCAPTCHA đạt | 202; đơn `pending`, `email_normalized` là email đã trim, chữ thường |
| AU-R02 | Nộp đơn với điểm reCAPTCHA dưới ngưỡng | 422 `CAPTCHA_FAILED`; không có đơn |
| AU-R03 | Nộp lại cùng email (khác hoa thường, có khoảng trắng) khi đơn trước đang `pending`, đã `rejected`; email của tài năng đang dùng, của tài năng `ended`, của tài khoản văn phòng, của quản lý | Cả 6 trường hợp 409 `EMAIL_ALREADY_REGISTERED`; không có đơn mới |
| AU-R04 | Hai request nộp cùng email gửi song song | Đúng một đơn được tạo; request kia 409 |
| AU-R05 | Duyệt đơn | Đơn `approved`; có `auth_principals` (`must_change_password=true`), `talents` (`before_use`), một dòng `talent_manager_assignments` là người duyệt, `auth_login_identifiers`; đúng 1 thư mật khẩu tạm; mật khẩu không có trong DB, nhật ký, outbox |
| AU-R06 | Duyệt đơn khi SMTP giả lỗi 3 lần liên tiếp | Mỗi lần thử sinh mật khẩu mới; sau 3 lần ghi trạng thái lỗi; không có API gửi lại |
| AU-R07 | Tạo tài khoản văn phòng | `talents` `account_type='office'`, `status='in_use'`; không có thư; đúng một dòng `talent_manager_assignments` là người tạo; quên mật khẩu với email đó gửi được link |
| AU-R08 | Vô hiệu hóa quản lý: chính mình; quản lý hiệu lực cuối cùng; quản lý khác kèm `transferToManagerId` | 409 `CANNOT_DISABLE_SELF`; 409 `LAST_ACTIVE_MANAGER`; trường hợp 3: mọi tài năng người đó phụ trách chuyển sang quản lý mới (dòng cũ có `ended_at`), mọi phiên của người đó bị thu hồi |
| AU-R09 | Duyệt đơn khi email của đơn đã thành tài khoản văn phòng (tạo sau khi đơn nộp) | 409 `EMAIL_ALREADY_REGISTERED`; đơn vẫn `pending`, không tạo người dùng Auth |
| AU-R10 | Tài năng `ended` đã bị xóa dữ liệu nghiệp vụ (còn `auth_principals`, `auth_login_identifiers`) nộp đơn lại bằng email cũ; rồi đăng nhập | Nộp đơn: 409 `EMAIL_ALREADY_REGISTERED`. Đăng nhập: 403 `ACCOUNT_DISABLED`, không có dòng sổ phiên |

---

## 3. Ca trên Supabase dev (SB)

| Mã | Bước | Kết quả mong đợi |
|---|---|---|
| SB-01 | Đăng nhập thử bằng adapter (HD §6.2) | Nhận cặp token; `verifyToken` trả `aal1`, có `session_id` |
| SB-02 | Sửa một ký tự phần chữ ký của access token rồi `verifyToken` | Từ chối |
| SB-03 | Token của project Supabase khác | Từ chối (`iss` sai) |
| SB-04 | `enrollTotp` → quét QR bằng Google Authenticator → challenge → verify | Token mới `aal2`, cùng `session_id` |
| SB-05 | Làm mới token sau SB-04 | `session_id` giữ nguyên, `aal` vẫn `aal2` |
| SB-06 | Gọi `POST /auth/v1/signup` bằng publishable key ở staging | Bị từ chối (đã tắt tự đăng ký) |
| SB-07 | `createUser` với email đã có | 409 `EMAIL_ALREADY_REGISTERED` |
| SB-10 | `recoveryToken` cho email có tài khoản → `verifyRecovery` | Không có thư nào từ Supabase; nhận phiên khôi phục. Gọi `verifyRecovery` lần hai với cùng token → từ chối |
| SB-11 | `recoveryToken` cho email không có tài khoản | Trả `null`, không lỗi |
| SB-08 | Gọi `verifyToken` 100 lần | Không có lời gọi mạng tới Auth mỗi lần (khóa ký bất đối xứng, HD §3) |
| SB-09 | Dọn dữ liệu thử | Chỉ xóa đúng người dùng thử tạo trong lượt chạy |

---

## 4. Ca E2E

| Mã | Bước | Kết quả mong đợi |
|---|---|---|
| E2E-A01 | Tài năng đăng nhập trên PWA → về màn chính → tải lại trang | Vẫn đăng nhập (SDK giữ phiên) |
| E2E-A02 | Tài năng đăng nhập bằng mật khẩu tạm | Chỉ thấy màn đổi mật khẩu; đổi xong phải đăng nhập lại |
| E2E-A03 | Quản lý lần đầu: đăng nhập → quét QR → nhập mã | Vào màn quản trị |
| E2E-A04 | Quản lý để yên 31 phút rồi bấm | Về màn đăng nhập, phải nhập mật khẩu + TOTP |
| E2E-A05 | Sai mật khẩu 5 lần trên màn đăng nhập | Hiện thông báo khóa; sau 15 phút đăng nhập được |
| E2E-A06 | Đăng xuất | Về màn đăng nhập; bấm quay lại trên trình duyệt không hiện dữ liệu cũ |
| E2E-A07 | Mở DevTools → Application → Storage | Không có mật khẩu, secret TOTP; chỉ có phiên của SDK |
| E2E-A08 | Quên mật khẩu: nhập email → mở link trong thư (SMTP của khách) → đặt mật khẩu mới | Thư đến từ `MAIL_FROM`, câu chữ tiếng Nhật; đặt xong phải đăng nhập lại; mở lại link → báo link không dùng được |
| E2E-A09 | Đăng ký với email đã có | Hiện 「既に登録されています」 |

Các ca E2E chạy tay trên trình duyệt thật.
