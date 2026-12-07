# 05. Từ điển dữ liệu

> **Trạng thái 08/12/2026:** từ điển các bảng **đã có trong DB thật**, **sinh tự động** từ catalog sau khi chạy đủ migration của repo BE `ai-talent-os-be` (commit `6c84a27`, 10 migration; script `gen_tu_dien.py`; sửa mô tả trong script rồi chạy lại, đừng sửa tay phần bảng). Bản trước (30/11) sinh từ DB demo `apps/api` và đã bị thay. Bảng chưa có trong BE: thiết kế đích ở `12_schema_hoan_chinh.md`. Đối chiếu và các điểm BE còn thiếu: `11_doi_chieu_schema_BE_2026-12-08.md`. Cột "Yêu cầu" dùng mã ở `01_confirmed_requirements.md` hoặc mã Spec của Dexxa; "KT" là cột kỹ thuật.

Viết tắt: PK khóa chính, FK khóa ngoại (mọi khóa ngoại là ON DELETE RESTRICT trừ khi DDL ghi khác), FK kép = khóa ngoại nhiều cột (thường là `id` + `talent_id` để bảo đảm cùng chủ), UQ duy nhất, CK CHECK. "Quyền runtime" là quyền của nhóm `talent_runtime` (LOGIN `talent_api` của BE). "**Chặn ghi**" = trigger `reject_deferred_write` từ chối INSERT/UPDATE/DELETE (SQLSTATE 55000). Mọi bảng bật RLS; `anon`, `authenticated` không có quyền.

## Mục lục

- **Danh tính và phiên**: [`app_private.auth_principals`](#app_privateauth_principals), [`public.managers`](#managers), [`public.talent_applications`](#talent_applications), [`public.talents`](#talents), [`app_private.auth_session_registry`](#app_privateauth_session_registry), [`app_private.auth_challenges`](#app_privateauth_challenges), [`app_private.auth_mfa_enrollments`](#app_privateauth_mfa_enrollments), [`app_private.auth_login_identifiers`](#app_privateauth_login_identifiers), [`app_private.password_lock_state`](#app_privatepassword_lock_state), [`app_private.auth_rate_buckets`](#app_privateauth_rate_buckets), [`app_private.password_reset_requests`](#app_privatepassword_reset_requests)
- **Phân công và trạng thái tài năng**: [`public.talent_manager_assignments`](#talent_manager_assignments), [`public.talent_status_events`](#talent_status_events)
- **Thông báo**: [`public.push_subscriptions`](#push_subscriptions)
- **Tác vụ bên ngoài (operation, outbox, email)**: [`app_private.domain_operations`](#app_privatedomain_operations), [`app_private.outbox_events`](#app_privateoutbox_events), [`app_private.email_deliveries`](#app_privateemail_deliveries)
- **Nhật ký**: [`public.manager_view_logs`](#manager_view_logs), [`public.activity_logs`](#activity_logs)

---

**Danh tính và phiên**

## app_private.auth_principals

Danh tính ứng dụng: một dòng cho mỗi người dùng Supabase Auth được cấp quyền. Quyết định là quản lý hay tài năng; buộc đổi mật khẩu; `security_version` tăng thì mọi phiên cũ hết hiệu lực.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| auth_user_id | uuid | Không |  | FK `auth.users`; PK; UQ (auth_user_id, principal_kind) | Người dùng Supabase Auth (khóa ngoại tới `auth.users`) | R01-07, R01-09 |
| principal_kind | text | Không |  | CK `auth_principals_principal_kind_check`; UQ (auth_user_id, principal_kind) | `manager` hoặc `talent`; một người dùng chỉ một vai trò | R01-07, R01-09 |
| must_change_password | boolean | Không |  |  | true: phiên mở ra chỉ được đổi mật khẩu (mật khẩu tạm) | R01-07, R01-09 |
| mfa_enrollment_allowed | boolean | Không |  |  | Cho phép đăng ký TOTP (dùng khi đặt lại MFA cho quản lý) | R01-07, R01-09 |
| security_version | bigint | Không | 1 |  | Tăng khi đổi mật khẩu, đổi MFA, vô hiệu: mọi phiên có version cũ bị từ chối | R01-07, R01-09 |
| created_at | timestamp with time zone | Không | now() |  |  | R01-07, R01-09 |
| updated_at | timestamp with time zone | Không | now() |  |  | R01-07, R01-09 |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | R01-07, R01-09 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
auth_principals_principal_kind_check: CHECK ((principal_kind = ANY (ARRAY['manager'::text, 'talent'::text])))
auth_principals_auth_user_id_fkey: FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE RESTRICT
auth_principals_pkey: PRIMARY KEY (auth_user_id)
auth_principals_auth_user_id_principal_kind_key: UNIQUE (auth_user_id, principal_kind)
TRIGGER trg_auth_principals_bump_version → bump_version()
TRIGGER trg_auth_principals_set_updated_at → set_updated_at()
```

</details>

## managers

Quản lý (một loại quyền, [QA] No.5). Giữ bản chép `email` để hiển thị và gửi thư (không UNIQUE; chống trùng ở `auth_login_identifiers`). Vô hiệu thì trigger thu hồi mọi phiên.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | KT |
| auth_user_id | uuid | Không |  | FK kép (auth_user_id, principal_kind) `app_private.auth_principals`; UQ | Người dùng Auth; tới `auth.users` qua `auth_principals` (FK kép), không có FK thẳng | R01-09, R01-10 |
| principal_kind | text | Không | 'manager'::text | CK `managers_principal_kind_check`; FK kép (auth_user_id, principal_kind) `app_private.auth_principals` | Luôn `manager`; cùng `auth_user_id` tạo khóa ngoại kép tới `auth_principals` | KT |
| display_name | text | Không |  |  | Tên hiển thị | KT |
| email | text | Không |  |  | Email thật (bản chép để hiển thị, gửi thư) | KT |
| is_active | boolean | Không |  | CK `managers_deactivation_check` | false: không đăng nhập, không nhận thông báo | R01-09 |
| deactivated_at | timestamp with time zone | Có |  | CK `managers_deactivation_check` | Lúc bị vô hiệu | R01-09 |
| deactivated_by_manager_id | uuid | Có |  | FK `managers` | Manager đã vô hiệu người này | KT |
| created_at | timestamp with time zone | Không | now() |  |  | KT |
| updated_at | timestamp with time zone | Không | now() |  |  | KT |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | KT |
| invite_mail_failed_at | timestamp with time zone | Có |  |  | Lúc gửi email mật khẩu tạm thất bại; NULL là chưa lỗi | KT |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
managers_deactivation_check: CHECK ((is_active = (deactivated_at IS NULL)))
managers_principal_kind_check: CHECK ((principal_kind = 'manager'::text))
managers_auth_user_id_principal_kind_fkey: FOREIGN KEY (auth_user_id, principal_kind) REFERENCES app_private.auth_principals(auth_user_id, principal_kind) ON DELETE RESTRICT
managers_deactivated_by_manager_id_fkey: FOREIGN KEY (deactivated_by_manager_id) REFERENCES managers(id) ON DELETE RESTRICT
managers_pkey: PRIMARY KEY (id)
managers_auth_user_id_key: UNIQUE (auth_user_id)
INDEX managers_deactivated_by_manager_id_idx ON public.managers USING btree (deactivated_by_manager_id)
TRIGGER trg_managers_bump_version → bump_version()
TRIGGER trg_managers_revoke_disabled → revoke_account_sessions()
TRIGGER trg_managers_set_updated_at → set_updated_at()
```

</details>

## talent_applications

Đơn đăng ký tự gửi từ PWA (T-01); manager duyệt hoặc từ chối. `email_normalized` UNIQUE trên mọi trạng thái: email đã nộp không nộp lại được.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | KT |
| display_name | text | Không |  |  | Tên (nghệ danh hoặc tên thật) | R01-02 |
| email | text | Không |  |  | Email gửi đơn; sau khi duyệt thành email đăng nhập ở Auth. BE kiểm thêm không trùng người dùng đã có ở Auth | R01-02, R01-03 |
| email_normalized | text | Không |  | CK `talent_applications_email_normalized_check`; UQ | Email đã trim + chữ thường; UNIQUE mọi trạng thái | KT |
| birth_date | date | Không |  |  | Ngày sinh | R01-02 |
| terms_version | text | Không |  |  | Phiên bản điều khoản đã đồng ý | KT |
| terms_agreed_at | timestamp with time zone | Không |  |  | Lúc đồng ý điều khoản | KT |
| status | text | Không | 'pending'::text | CK `talent_applications_account_failed_check`; CK `talent_applications_decision_check`; CK `talent_applications_result_mail_failed_check`; CK `talent_applications_status_check` | Trạng thái đơn | R01-01 |
| decided_by_manager_id | uuid | Có |  | CK `talent_applications_decision_check`; FK `managers` | Quản lý đã duyệt hoặc từ chối | R01-01, R06-06 |
| decided_at | timestamp with time zone | Có |  | CK `talent_applications_decision_check` | Lúc quản lý duyệt hoặc từ chối; NULL khi còn `pending` | R01-01 |
| created_at | timestamp with time zone | Không | now() |  |  | KT |
| updated_at | timestamp with time zone | Không | now() |  |  | KT |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | KT |
| guardian_consent | boolean | Có |  |  | Ô đồng ý của phụ huynh — **đã bỏ** (Q&A No.136, BA US-04 07/12/2026; [KS] G18:H18 không lưu). Cột và code ghi còn ở BE, cần gỡ | KT |
| assignee_manager_id | uuid | Có |  | FK `managers` | Manager phụ trách đơn (người nhận thông báo, mặc định phụ trách talent sau duyệt) | KT |
| result_mail_failed_at | timestamp with time zone | Có |  | CK `talent_applications_result_mail_failed_check` | Lúc gửi email kết quả đơn thất bại | KT |
| account_failed_at | timestamp with time zone | Có |  | CK `talent_applications_account_failed_check` | Lúc tạo tài khoản sau duyệt thất bại (đơn `approved`) | KT |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
talent_applications_account_failed_check: CHECK (((account_failed_at IS NULL) OR (status = 'approved'::text)))
talent_applications_decision_check: CHECK (
CASE
    WHEN (status = 'pending'::text) THEN ((decided_by_manager_id IS NULL) AND (decided_at IS NULL))
    ELSE ((decided_by_manager_id IS NOT NULL) AND (decided_at IS NOT NULL))
END)
talent_applications_email_normalized_check: CHECK ((email_normalized = lower(btrim(email_normalized))))
talent_applications_result_mail_failed_check: CHECK (((result_mail_failed_at IS NULL) OR (status <> 'pending'::text)))
talent_applications_status_check: CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))
talent_applications_assignee_manager_id_fkey: FOREIGN KEY (assignee_manager_id) REFERENCES managers(id) ON DELETE RESTRICT
talent_applications_decided_by_manager_id_fkey: FOREIGN KEY (decided_by_manager_id) REFERENCES managers(id) ON DELETE RESTRICT
talent_applications_pkey: PRIMARY KEY (id)
talent_applications_email_normalized_key: UNIQUE (email_normalized)
INDEX talent_applications_assignee_manager_id_idx ON public.talent_applications USING btree (assignee_manager_id)
INDEX talent_applications_decided_by_manager_id_idx ON public.talent_applications USING btree (decided_by_manager_id)
TRIGGER trg_talent_applications_bump_version → bump_version()
TRIGGER trg_talent_applications_set_updated_at → set_updated_at()
```

</details>

## talents

Tài năng và tài khoản văn phòng (`account_type`). `talent` đến từ đơn đã duyệt (`application_id`), `office` do manager tạo (`application_id` NULL). Giữ bản chép `email` (email thật, kể cả khi tài khoản văn phòng mang địa chỉ nội bộ ở Auth). Chuyển sang `ended` thì trigger thu hồi mọi phiên. Mỗi tài năng luôn có đúng một manager phụ trách (constraint trigger).

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK; UQ (id, auth_user_id) |  | KT |
| auth_user_id | uuid | Không |  | FK kép (auth_user_id, principal_kind) `app_private.auth_principals`; UQ; UQ (id, auth_user_id) | Người dùng Auth; tới `auth.users` qua `auth_principals` (FK kép), không có FK thẳng | R01-07 |
| principal_kind | text | Không | 'talent'::text | CK `talents_principal_kind_check`; FK kép (auth_user_id, principal_kind) `app_private.auth_principals` | Luôn `talent` (kể cả tài khoản công ty) | KT |
| display_name | text | Không |  |  | Tên hiển thị; tìm theo tên ở danh sách | R01-02, R02-05 |
| email | text | Không |  |  | Email thật (bản chép để hiển thị, gửi thư); tài khoản văn phòng vẫn là email thật | KT |
| status | text | Không |  | CK `talents_status_check` | `before_use` 利用前, `in_use` 利用中, `paused` 一時停止, `payment_waiting` 支払い待ち, `ended` 利用終了 (FD-DATA-007) | R01-11 |
| account_type | text | Không |  | CK `talents_account_type_check`; CK `talents_application_check` | `talent` hoặc `office` (事務所アカウント) | R08-01, R06-14 |
| birth_date | date | Có |  |  | Ngày sinh (tính dưới 18 tuổi); NULL với văn phòng (DB chưa bắt buộc với talent) | R01-06 |
| application_id | uuid | Có |  | CK `talents_application_check`; FK `talent_applications`; UQ | Đơn đã duyệt; NULL khi và chỉ khi `office` | R01-01 |
| created_at | timestamp with time zone | Không | now() |  |  | KT |
| updated_at | timestamp with time zone | Không | now() |  |  | KT |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | KT |
| conversation_notice_acknowledged_at | timestamp with time zone | Có |  |  | Lúc talent xác nhận đã biết manager xem được hội thoại (US-01 R-2) | KT |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
talents_account_type_check: CHECK ((account_type = ANY (ARRAY['talent'::text, 'office'::text])))
talents_application_check: CHECK (((account_type = 'office'::text) = (application_id IS NULL)))
talents_principal_kind_check: CHECK ((principal_kind = 'talent'::text))
talents_status_check: CHECK ((status = ANY (ARRAY['before_use'::text, 'in_use'::text, 'paused'::text, 'payment_waiting'::text, 'ended'::text])))
talents_application_id_fkey: FOREIGN KEY (application_id) REFERENCES talent_applications(id) ON DELETE RESTRICT
talents_auth_user_id_principal_kind_fkey: FOREIGN KEY (auth_user_id, principal_kind) REFERENCES app_private.auth_principals(auth_user_id, principal_kind) ON DELETE RESTRICT
talents_pkey: PRIMARY KEY (id)
trg_talents_require_assignment: TRIGGER DEFERRABLE INITIALLY DEFERRED
talents_application_id_key: UNIQUE (application_id)
talents_auth_user_id_key: UNIQUE (auth_user_id)
talents_id_auth_user_id_key: UNIQUE (id, auth_user_id)
TRIGGER trg_talents_bump_version → bump_version()
TRIGGER trg_talents_require_assignment → require_current_assignment()
TRIGGER trg_talents_revoke_ended → revoke_account_sessions()
TRIGGER trg_talents_set_updated_at → set_updated_at()
```

</details>

## app_private.auth_session_registry

Sổ phiên: một dòng cho mỗi `session_id` trong JWT, do BE tạo lúc đăng nhập. Guard đọc bảng này mỗi request (HD-Auth §6.3).

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| session_id | uuid | Không |  | PK; UQ (session_id, auth_user_id) | `session_id` trong JWT đã xác minh chữ ký | R01-08, R01-10 |
| auth_user_id | uuid | Không |  | FK `app_private.auth_principals`; UQ (session_id, auth_user_id) | Chủ phiên | R01-08, R01-10 |
| purpose | text | Không |  | CK `auth_session_registry_purpose_check` | `full` dùng được nghiệp vụ; `first_password`/`recovery` chỉ đổi mật khẩu; `mfa_setup` chỉ đăng ký TOTP | R01-08, R01-10 |
| security_version_at_issue | bigint | Không |  |  | Bản sao `security_version` lúc mở phiên | R01-08, R01-10 |
| auth_time | timestamp with time zone | Không |  | CK `auth_session_registry_expiry_check` | Lúc đăng nhập bằng mật khẩu (bất biến) | R01-08, R01-10 |
| absolute_expires_at | timestamp with time zone | Không |  | CK `auth_session_registry_expiry_check` | Hạn tuyệt đối của phiên (bất biến; tài năng 30 ngày) | R01-08, R01-10 |
| password_verified_at | timestamp with time zone | Có |  |  | Lúc xác minh mật khẩu gần nhất trong phiên | R01-08, R01-10 |
| admin_last_activity_at | timestamp with time zone | Có |  |  | Thao tác gần nhất của quản lý; quá 30 phút thì phải đăng nhập lại | R01-08, R01-10 |
| mfa_factor_id | text | Có |  |  | Factor TOTP đã xác minh trong phiên | R01-08, R01-10 |
| mfa_verified_at | timestamp with time zone | Có |  |  | Lúc xác minh TOTP | R01-08, R01-10 |
| mfa_policy_version | text | Có |  |  | Phiên bản chính sách MFA lúc xác minh; đổi chính sách thì phải xác minh lại | R01-08, R01-10 |
| revoked_at | timestamp with time zone | Có |  |  | Lúc thu hồi; đã đặt thì không bỏ được | R01-08, R01-10 |
| created_at | timestamp with time zone | Không | now() |  |  | R01-08, R01-10 |
| updated_at | timestamp with time zone | Không | now() |  |  | R01-08, R01-10 |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | R01-08, R01-10 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
auth_session_registry_expiry_check: CHECK ((absolute_expires_at > auth_time))
auth_session_registry_purpose_check: CHECK ((purpose = ANY (ARRAY['full'::text, 'first_password'::text, 'recovery'::text, 'mfa_setup'::text])))
auth_session_registry_auth_user_id_fkey: FOREIGN KEY (auth_user_id) REFERENCES app_private.auth_principals(auth_user_id) ON DELETE RESTRICT
auth_session_registry_pkey: PRIMARY KEY (session_id)
auth_session_registry_session_id_auth_user_id_key: UNIQUE (session_id, auth_user_id)
INDEX auth_session_registry_active_idx ON app_private.auth_session_registry USING btree (auth_user_id) WHERE (revoked_at IS NULL)
INDEX auth_session_registry_auth_user_id_idx ON app_private.auth_session_registry USING btree (auth_user_id)
TRIGGER trg_auth_session_registry_bump_version → bump_version()
TRIGGER trg_auth_session_registry_set_updated_at → set_updated_at()
TRIGGER trg_auth_sessions_immutable → guard_session_registry()
TRIGGER trg_sessions_detach_push → detach_session_push()
```

</details>

## app_private.auth_challenges

Lượt xác minh TOTP do server tạo, gắn đúng phiên, người dùng, factor.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | R01-10 |
| session_id | uuid | Không |  | FK kép (session_id, auth_user_id) `app_private.auth_session_registry` | Phiên tạo challenge | R01-10 |
| auth_user_id | uuid | Không |  | FK kép (session_id, auth_user_id) `app_private.auth_session_registry` | Chủ phiên | R01-10 |
| factor_id | text | Không |  |  | Factor TOTP được challenge | R01-10 |
| provider_challenge_id | text | Không |  |  | Mã challenge do Supabase Auth trả | R01-10 |
| purpose | text | Không |  | CK `auth_challenges_purpose_check` | `login` hoặc `enrollment` | R01-10 |
| state | text | Không | 'pending'::text | CK `auth_challenges_state_check`; CK `auth_challenges_verified_check` | `pending` → `verified`; hết hạn đọc từ `expires_at` | R01-10 |
| attempts_used | integer | Không | 0 | CK `auth_challenges_attempts_used_check` | Số lần đã thử mã | R01-10 |
| expires_at | timestamp with time zone | Không |  |  | Hạn của challenge (theo Supabase) | R01-10 |
| verified_at | timestamp with time zone | Có |  | CK `auth_challenges_verified_check` | Lúc xác minh thành công | R01-10 |
| created_at | timestamp with time zone | Không | now() |  |  | R01-10 |
| updated_at | timestamp with time zone | Không | now() |  |  | R01-10 |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | R01-10 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
auth_challenges_attempts_used_check: CHECK ((attempts_used >= 0))
auth_challenges_purpose_check: CHECK ((purpose = ANY (ARRAY['enrollment'::text, 'login'::text])))
auth_challenges_state_check: CHECK ((state = ANY (ARRAY['pending'::text, 'verified'::text])))
auth_challenges_verified_check: CHECK (((state = 'verified'::text) = (verified_at IS NOT NULL)))
auth_challenges_session_id_auth_user_id_fkey: FOREIGN KEY (session_id, auth_user_id) REFERENCES app_private.auth_session_registry(session_id, auth_user_id) ON DELETE RESTRICT
auth_challenges_pkey: PRIMARY KEY (id)
INDEX auth_challenges_session_id_auth_user_id_idx ON app_private.auth_challenges USING btree (session_id, auth_user_id)
TRIGGER trg_auth_challenges_bump_version → bump_version()
TRIGGER trg_auth_challenges_set_updated_at → set_updated_at()
```

</details>

## app_private.auth_mfa_enrollments

Lượt đăng ký TOTP đang dở của một phiên; chặn hai lượt cùng lúc.

Quyền runtime: SELECT, INSERT, UPDATE, DELETE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| auth_user_id | uuid | Không |  | FK kép (session_id, auth_user_id) `app_private.auth_session_registry`; PK | Người đăng ký; khóa chính: mỗi người một lượt | R01-10 |
| session_id | uuid | Không |  | FK kép (session_id, auth_user_id) `app_private.auth_session_registry` | Phiên đang đăng ký | R01-10 |
| factor_id | text | Có |  | CK `auth_mfa_enrollments_factor_check` | Factor chưa xác minh do Supabase tạo | R01-10 |
| state | text | Không | 'pending'::text | CK `auth_mfa_enrollments_factor_check`; CK `auth_mfa_enrollments_state_check` | `pending` → `enrolled` (khi đó phải có `factor_id`) | R01-10 |
| expires_at | timestamp with time zone | Không |  |  | Hết hạn lượt đăng ký dở | R01-10 |
| created_at | timestamp with time zone | Không | now() |  |  | R01-10 |
| updated_at | timestamp with time zone | Không | now() |  |  | R01-10 |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | R01-10 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
auth_mfa_enrollments_factor_check: CHECK (((state <> 'enrolled'::text) OR (factor_id IS NOT NULL)))
auth_mfa_enrollments_state_check: CHECK ((state = ANY (ARRAY['pending'::text, 'enrolled'::text])))
auth_mfa_enrollments_session_id_auth_user_id_fkey: FOREIGN KEY (session_id, auth_user_id) REFERENCES app_private.auth_session_registry(session_id, auth_user_id) ON DELETE RESTRICT
auth_mfa_enrollments_pkey: PRIMARY KEY (auth_user_id)
INDEX auth_mfa_enrollments_session_id_auth_user_id_idx ON app_private.auth_mfa_enrollments USING btree (session_id, auth_user_id)
TRIGGER trg_auth_mfa_enrollments_bump_version → bump_version()
TRIGGER trg_auth_mfa_enrollments_set_updated_at → set_updated_at()
```

</details>

## app_private.auth_login_identifiers

Băm HMAC của email thật → người dùng Auth, theo loại tài khoản. Tra khi đăng nhập/đặt lại mật khẩu và chống trùng email. Giữ cả email cũ (đã đổi) để chống trùng; email cũ không đăng nhập được vì BE so thêm với email đang lưu. Một email tối đa một `manager` + một `talent` (chỉ được là tài khoản văn phòng) — QUY_TAC §11, FD-AUTH-013.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | R01-08 |
| email_hash | text | Không |  | CK `auth_login_identifiers_email_hash_check`; UQ (email_hash, principal_kind) | HMAC-SHA256 hex của email thật đã chuẩn hóa (trim, chữ thường) | R01-08 |
| auth_user_id | uuid | Không |  | FK kép (auth_user_id, principal_kind) `app_private.auth_principals` | Người dùng Auth ứng với email (một người có thể nhiều dòng: email cũ) | R01-08 |
| created_at | timestamp with time zone | Không | now() |  |  | R01-08 |
| principal_kind | text | Không |  | FK kép (auth_user_id, principal_kind) `app_private.auth_principals`; UQ (email_hash, principal_kind) | `manager` hoặc `talent` (văn phòng là `talent`); cùng `auth_user_id` tạo FK kép tới `auth_principals` | R01-08 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
auth_login_identifiers_email_hash_check: CHECK ((email_hash ~ '^[0-9a-f]{64}$'::text))
auth_login_identifiers_auth_user_id_principal_kind_fkey: FOREIGN KEY (auth_user_id, principal_kind) REFERENCES app_private.auth_principals(auth_user_id, principal_kind) ON DELETE RESTRICT
auth_login_identifiers_pkey: PRIMARY KEY (id)
auth_login_identifiers_email_hash_principal_kind_key: UNIQUE (email_hash, principal_kind)
INDEX auth_login_identifiers_auth_user_id_idx ON app_private.auth_login_identifiers USING btree (auth_user_id)
```

</details>

## app_private.password_lock_state

Bộ đếm sai mật khẩu (5 lần / 15 phút) theo (loại màn, email), kể cả email chưa có tài khoản, để không lộ email nào đã đăng ký (FD-AUTH-005, QUY_TAC §11).

Quyền runtime: SELECT, INSERT, UPDATE, DELETE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| email_hmac | text | Không |  | CK `password_lock_state_email_hmac_check`; PK | HMAC hex của chuỗi `lock:<kind>:<email>` (kind = màn đăng nhập). Khác `auth_login_identifiers.email_hash` của cùng email | R01-08 |
| failed_count | integer | Không |  | CK `password_lock_state_failed_count_check` | Số lần sai liên tiếp | R01-08 |
| last_failed_at | timestamp with time zone | Không |  |  | Lần sai gần nhất | R01-08 |
| locked_until | timestamp with time zone | Có |  |  | Hết khóa lúc này; NULL là không khóa | R01-08 |
| created_at | timestamp with time zone | Không | now() |  |  | R01-08 |
| updated_at | timestamp with time zone | Không | now() |  |  | R01-08 |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | R01-08 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
password_lock_state_email_hmac_check: CHECK ((email_hmac ~ '^[0-9a-f]{64}$'::text))
password_lock_state_failed_count_check: CHECK ((failed_count >= 1))
password_lock_state_pkey: PRIMARY KEY (email_hmac)
TRIGGER trg_password_lock_state_bump_version → bump_version()
TRIGGER trg_password_lock_state_set_updated_at → set_updated_at()
```

</details>

## app_private.auth_rate_buckets

Giới hạn tần suất theo khóa đã băm (IP, phiên, người dùng) và cửa sổ thời gian.

Quyền runtime: SELECT, INSERT, UPDATE, DELETE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| bucket_key | text | Không |  | PK | Băm SHA-256 của khóa (mục đích + IP/phiên…); không chứa email thô | R01-08 |
| count | integer | Không |  | CK `auth_rate_buckets_count_check` | Số lần trong cửa sổ hiện tại | R01-08 |
| window_started_at | timestamp with time zone | Không |  |  | Đầu cửa sổ đếm | R01-08 |
| created_at | timestamp with time zone | Không | now() |  |  | R01-08 |
| updated_at | timestamp with time zone | Không | now() |  |  | R01-08 |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | R01-08 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
auth_rate_buckets_count_check: CHECK ((count >= 0))
auth_rate_buckets_pkey: PRIMARY KEY (bucket_key)
TRIGGER trg_auth_rate_buckets_bump_version → bump_version()
TRIGGER trg_auth_rate_buckets_set_updated_at → set_updated_at()
```

</details>

## app_private.password_reset_requests

Email cần gửi link đặt lại mật khẩu, giữ tới khi worker gửi xong rồi xóa; dọn dòng quá 1 ngày. Bảng duy nhất giữ email thô chờ gửi; outbox chỉ chứa `id` (HD-Auth §5.4, §7.6).

Quyền runtime: SELECT, INSERT, DELETE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | R01-07 |
| email | text | Không |  |  | Email người dùng gõ (thô); xóa sau khi gửi | R01-07 |
| kind | text | Không |  | CK `password_reset_requests_kind_check` | Màn yêu cầu: `talent` hoặc `manager` | R01-07 |
| created_at | timestamp with time zone | Không | now() |  |  | R01-07 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
password_reset_requests_kind_check: CHECK ((kind = ANY (ARRAY['talent'::text, 'manager'::text])))
password_reset_requests_pkey: PRIMARY KEY (id)
INDEX password_reset_requests_created_at_idx ON app_private.password_reset_requests USING btree (created_at)
```

</details>

---

**Phân công và trạng thái tài năng**

## talent_manager_assignments

Manager phụ trách từng tài năng/tài khoản văn phòng, giữ lịch sử ([QA] No.88). Đúng một dòng hiện hành (`ended_at` NULL) mỗi tài năng: partial UNIQUE + constraint trigger hoãn tới commit.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | QA No.87/88 |
| talent_id | uuid | Không |  | FK `talents` | Tài năng hoặc tài khoản văn phòng | QA No.87/88 |
| manager_id | uuid | Không |  | FK `managers` | Manager phụ trách | QA No.87/88 |
| assigned_at | timestamp with time zone | Không | now() | CK `talent_manager_assignments_period_check` | Bắt đầu phụ trách | QA No.87/88 |
| ended_at | timestamp with time zone | Có |  | CK `talent_manager_assignments_period_check` | Kết thúc; NULL là đang phụ trách | QA No.87/88 |
| assigned_by_manager_id | uuid | Có |  | FK `managers` | Người gán; dòng đầu của văn phòng = manager tạo tài khoản | QA No.87/88 |
| ended_by_manager_id | uuid | Có |  | FK `managers` | Người kết thúc phân công | QA No.87/88 |
| created_at | timestamp with time zone | Không | now() |  |  | QA No.87/88 |
| updated_at | timestamp with time zone | Không | now() |  |  | QA No.87/88 |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | QA No.87/88 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
talent_manager_assignments_period_check: CHECK ((ended_at >= assigned_at))
talent_manager_assignments_assigned_by_manager_id_fkey: FOREIGN KEY (assigned_by_manager_id) REFERENCES managers(id) ON DELETE RESTRICT
talent_manager_assignments_ended_by_manager_id_fkey: FOREIGN KEY (ended_by_manager_id) REFERENCES managers(id) ON DELETE RESTRICT
talent_manager_assignments_manager_id_fkey: FOREIGN KEY (manager_id) REFERENCES managers(id) ON DELETE RESTRICT
talent_manager_assignments_talent_id_fkey: FOREIGN KEY (talent_id) REFERENCES talents(id) ON DELETE RESTRICT
talent_manager_assignments_pkey: PRIMARY KEY (id)
trg_assignments_require_assignment: TRIGGER DEFERRABLE INITIALLY DEFERRED
INDEX talent_manager_assignments_assigned_by_manager_id_idx ON public.talent_manager_assignments USING btree (assigned_by_manager_id)
INDEX talent_manager_assignments_current_manager_idx ON public.talent_manager_assignments USING btree (manager_id) WHERE (ended_at IS NULL)
INDEX talent_manager_assignments_ended_by_manager_id_idx ON public.talent_manager_assignments USING btree (ended_by_manager_id)
INDEX talent_manager_assignments_manager_id_idx ON public.talent_manager_assignments USING btree (manager_id)
INDEX talent_manager_assignments_talent_id_idx ON public.talent_manager_assignments USING btree (talent_id)
UNIQUE INDEX talent_manager_assignments_current_talent_key ON public.talent_manager_assignments USING btree (talent_id) WHERE (ended_at IS NULL)
TRIGGER trg_assignments_require_assignment → require_current_assignment()
TRIGGER trg_talent_manager_assignments_bump_version → bump_version()
TRIGGER trg_talent_manager_assignments_set_updated_at → set_updated_at()
```

</details>

## talent_status_events

Lịch sử đổi trạng thái tài năng; chỉ thêm. Actor NULL là hệ thống.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | bigint | Không | identity | PK |  | BR-DATA-12 |
| talent_id | uuid | Không |  | FK `talents` | Tài năng | BR-DATA-12 |
| from_status | text | Không |  | CK `talent_status_events_change_check`; CK `talent_status_events_from_status_check` | Trạng thái trước | BR-DATA-12 |
| to_status | text | Không |  | CK `talent_status_events_change_check`; CK `talent_status_events_to_status_check` | Trạng thái sau | BR-DATA-12 |
| actor_manager_id | uuid | Có |  | FK `managers` | Manager đổi; NULL là hệ thống | BR-DATA-12 |
| created_at | timestamp with time zone | Không | now() |  |  | BR-DATA-12 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
talent_status_events_change_check: CHECK ((from_status <> to_status))
talent_status_events_from_status_check: CHECK ((from_status = ANY (ARRAY['before_use'::text, 'in_use'::text, 'paused'::text, 'payment_waiting'::text, 'ended'::text])))
talent_status_events_to_status_check: CHECK ((to_status = ANY (ARRAY['before_use'::text, 'in_use'::text, 'paused'::text, 'payment_waiting'::text, 'ended'::text])))
talent_status_events_actor_manager_id_fkey: FOREIGN KEY (actor_manager_id) REFERENCES managers(id) ON DELETE RESTRICT
talent_status_events_talent_id_fkey: FOREIGN KEY (talent_id) REFERENCES talents(id) ON DELETE RESTRICT
talent_status_events_pkey: PRIMARY KEY (id)
INDEX talent_status_events_actor_manager_id_idx ON public.talent_status_events USING btree (actor_manager_id)
INDEX talent_status_events_talent_id_idx ON public.talent_status_events USING btree (talent_id)
```

</details>

---

**Thông báo**

## push_subscriptions

Đăng ký thông báo đẩy của từng máy, gắn với tài năng và phiên đăng nhập tạo ra nó (HD-PWA §6.3).

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | KT |
| talent_id | uuid | Không |  | FK kép (talent_id, owner_auth_user_id) `talents` | Tham chiếu `talents` | R09-01 |
| endpoint | text | Không |  | UQ | Địa chỉ nhận của máy chủ đẩy | R09-01 |
| p256dh_key | text | Không |  |  | Khóa công khai của máy (Web Push) | KT |
| auth_secret | text | Không |  |  | Khóa mã hóa của đăng ký Web Push | R09-01, R10-06 |
| owner_session_id | uuid | Không |  | FK kép (owner_session_id, owner_auth_user_id) `app_private.auth_session_registry` | Phiên đăng nhập đã tạo đăng ký; thu hồi phiên thì đăng ký bị tắt (trigger) | KT |
| owner_auth_user_id | uuid | Không |  | FK kép (owner_session_id, owner_auth_user_id) `app_private.auth_session_registry`; FK kép (talent_id, owner_auth_user_id) `talents` | Người dùng Auth của phiên chủ; khớp với tài năng (khóa ngoại kép) | KT |
| is_active | boolean | Không | true | CK `push_subscriptions_deactivation_check` | false khi đăng xuất, tắt thông báo, hoặc máy chủ đẩy trả 404/410 | R09-01 |
| deactivated_at | timestamp with time zone | Có |  | CK `push_subscriptions_deactivation_check` | Lúc tắt; có khi và chỉ khi `is_active = false` | KT |
| last_success_at | timestamp with time zone | Có |  |  | Lần gửi thành công gần nhất | KT |
| created_at | timestamp with time zone | Không | now() |  |  | KT |
| updated_at | timestamp with time zone | Không | now() |  |  | KT |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | KT |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
push_subscriptions_deactivation_check: CHECK ((is_active = (deactivated_at IS NULL)))
push_subscriptions_owner_session_id_owner_auth_user_id_fkey: FOREIGN KEY (owner_session_id, owner_auth_user_id) REFERENCES app_private.auth_session_registry(session_id, auth_user_id) ON DELETE RESTRICT
push_subscriptions_talent_id_owner_auth_user_id_fkey: FOREIGN KEY (talent_id, owner_auth_user_id) REFERENCES talents(id, auth_user_id) ON DELETE RESTRICT
push_subscriptions_pkey: PRIMARY KEY (id)
push_subscriptions_endpoint_key: UNIQUE (endpoint)
INDEX push_subscriptions_active_session_idx ON public.push_subscriptions USING btree (owner_session_id) WHERE is_active
INDEX push_subscriptions_owner_session_id_owner_auth_user_id_idx ON public.push_subscriptions USING btree (owner_session_id, owner_auth_user_id)
INDEX push_subscriptions_talent_id_owner_auth_user_id_idx ON public.push_subscriptions USING btree (talent_id, owner_auth_user_id)
TRIGGER trg_push_subscriptions_bump_version → bump_version()
TRIGGER trg_push_subscriptions_set_updated_at → set_updated_at()
```

</details>

---

**Tác vụ bên ngoài (operation, outbox, email)**

## app_private.domain_operations

Lệnh nghiệp vụ có tác động ra ngoài, có khóa idempotency và lease. Dạng chung: loại lệnh ở `operation_type`, không gắn khóa ngoại tới chủ thể.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | KT |
| operation_key | text | Không |  | UQ | Khóa idempotency do server tạo; cùng khóa khác `payload_hash` là xung đột | KT |
| operation_type | text | Không |  |  | Loại lệnh (chưa có CHECK danh sách) | KT |
| payload_hash | text | Không |  | CK `domain_operations_payload_hash_check` | Băm của dữ liệu lệnh không bí mật | KT |
| state | text | Không | 'pending'::text | CK `domain_operations_lease_check`; CK `domain_operations_state_check` | `pending` → `leased` → `succeeded` / `failed` / `unknown` | KT |
| attempts | integer | Không | 0 |  | Số lần đã thử | KT |
| lease_token | uuid | Có |  | CK `domain_operations_lease_check` | Token của worker đang giữ | KT |
| lease_until | timestamp with time zone | Có |  | CK `domain_operations_lease_check` | Hết hạn giữ | KT |
| last_error_code | text | Có |  |  | Mã lỗi gần nhất (không chứa nội dung, bí mật) | KT |
| created_at | timestamp with time zone | Không | now() |  |  | KT |
| updated_at | timestamp with time zone | Không | now() |  |  | KT |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 | KT |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
domain_operations_lease_check: CHECK (((state = 'leased'::text) = ((lease_token IS NOT NULL) AND (lease_until IS NOT NULL))))
domain_operations_payload_hash_check: CHECK ((payload_hash ~ '^[0-9a-f]{64}$'::text))
domain_operations_state_check: CHECK ((state = ANY (ARRAY['pending'::text, 'leased'::text, 'succeeded'::text, 'failed'::text, 'unknown'::text])))
domain_operations_pkey: PRIMARY KEY (id)
domain_operations_operation_key_key: UNIQUE (operation_key)
TRIGGER trg_domain_operations_bump_version → bump_version()
TRIGGER trg_domain_operations_set_updated_at → set_updated_at()
```

</details>

## app_private.outbox_events

Ý định gọi dịch vụ ngoài, ghi cùng giao dịch với dữ liệu nghiệp vụ; worker lấy theo lease. `payload` chỉ chứa ID.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | KT |
| operation_id | uuid | Có |  | FK `app_private.domain_operations` | Lệnh sinh ra sự kiện | KT |
| event_type | text | Không |  |  | Loại sự kiện (chưa có CHECK danh sách) | KT |
| payload | jsonb | Không |  | CK `outbox_events_payload_check` | Chỉ chứa ID tham chiếu, không dữ liệu cá nhân | KT |
| available_at | timestamp with time zone | Không | now() |  | Sớm nhất được lấy (giãn cách thử lại) | KT |
| state | text | Không | 'pending'::text | CK `outbox_events_lease_check`; CK `outbox_events_state_check` | `pending` → `leased` → `succeeded` / `failed` / `unknown` | KT |
| attempts | integer | Không | 0 |  | Số lần đã thử | KT |
| lease_token | uuid | Có |  | CK `outbox_events_lease_check` | Token của worker đang giữ; hoàn tất phải khớp token | KT |
| lease_until | timestamp with time zone | Có |  | CK `outbox_events_lease_check` | Hết hạn giữ | KT |
| last_error_code | text | Có |  |  | Mã lỗi gần nhất (không chứa nội dung, bí mật) | KT |
| created_at | timestamp with time zone | Không | now() |  |  | KT |
| updated_at | timestamp with time zone | Không | now() |  |  | KT |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | KT |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
outbox_events_lease_check: CHECK (((state = 'leased'::text) = ((lease_token IS NOT NULL) AND (lease_until IS NOT NULL))))
outbox_events_payload_check: CHECK ((jsonb_typeof(payload) = 'object'::text))
outbox_events_state_check: CHECK ((state = ANY (ARRAY['pending'::text, 'leased'::text, 'succeeded'::text, 'failed'::text, 'unknown'::text])))
outbox_events_operation_id_fkey: FOREIGN KEY (operation_id) REFERENCES app_private.domain_operations(id) ON DELETE RESTRICT
outbox_events_pkey: PRIMARY KEY (id)
INDEX outbox_events_leased_idx ON app_private.outbox_events USING btree (lease_until) WHERE (state = 'leased'::text)
INDEX outbox_events_operation_id_idx ON app_private.outbox_events USING btree (operation_id)
INDEX outbox_events_pending_idx ON app_private.outbox_events USING btree (available_at, id) WHERE (state = 'pending'::text)
TRIGGER trg_outbox_events_bump_version → bump_version()
TRIGGER trg_outbox_events_set_updated_at → set_updated_at()
```

</details>

## app_private.email_deliveries

Một lần gửi email của một operation. Người nhận ghi bằng tham chiếu `<loại>:<uuid>`, không chép địa chỉ email.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |  | INT-12 |
| operation_id | uuid | Không |  | FK `app_private.domain_operations` | Lệnh sinh ra lần gửi | INT-12 |
| template_code | text | Không |  |  | Mã mẫu thư | INT-12 |
| recipient_ref | text | Không |  | CK `email_deliveries_recipient_ref_check` | Người nhận dạng `<loại>:<uuid>`; BE đọc email thật từ bảng nghiệp vụ | INT-12 |
| state | text | Không | 'pending'::text | CK `email_deliveries_state_check` | `pending` → `sent` / `failed` / `unknown` | INT-12 |
| attempts | integer | Không | 0 |  | Số lần đã thử | INT-12 |
| provider_message_id | text | Có |  |  | Mã thư do SMTP trả | INT-12 |
| last_error_code | text | Có |  |  | Mã lỗi gần nhất | INT-12 |
| created_at | timestamp with time zone | Không | now() |  |  | INT-12 |
| updated_at | timestamp with time zone | Không | now() |  |  | INT-12 |
| version | bigint | Không | 1 |  | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE | INT-12 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
email_deliveries_recipient_ref_check: CHECK ((recipient_ref ~ '^[a-z][a-z_]*:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'::text))
email_deliveries_state_check: CHECK ((state = ANY (ARRAY['pending'::text, 'sent'::text, 'failed'::text, 'unknown'::text])))
email_deliveries_operation_id_fkey: FOREIGN KEY (operation_id) REFERENCES app_private.domain_operations(id) ON DELETE RESTRICT
email_deliveries_pkey: PRIMARY KEY (id)
INDEX email_deliveries_operation_id_idx ON app_private.email_deliveries USING btree (operation_id)
TRIGGER trg_email_deliveries_bump_version → bump_version()
TRIGGER trg_email_deliveries_set_updated_at → set_updated_at()
```

</details>

---

**Nhật ký**

## manager_view_logs

Nhật ký manager xem dữ liệu riêng của tài năng; ghi cùng giao dịch trước khi trả dữ liệu (BR-DATA-04). Chỉ thêm.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | bigint | Không | identity | PK |  | KT |
| manager_id | uuid | Không |  | FK `managers` | Ai xem | R01-14 |
| talent_id | uuid | Không |  | FK `talents` | Xem của ai | R01-14 |
| screen | text | Không |  |  | Màn đã mở: thông tin, hội thoại, kết quả | R01-14 |
| viewed_at | timestamp with time zone | Không | now() |  | Lúc xem | R01-14 |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
manager_view_logs_manager_id_fkey: FOREIGN KEY (manager_id) REFERENCES managers(id) ON DELETE RESTRICT
manager_view_logs_talent_id_fkey: FOREIGN KEY (talent_id) REFERENCES talents(id) ON DELETE RESTRICT
manager_view_logs_pkey: PRIMARY KEY (id)
INDEX manager_view_logs_manager_id_idx ON public.manager_view_logs USING btree (manager_id)
INDEX manager_view_logs_talent_id_idx ON public.manager_view_logs USING btree (talent_id)
```

</details>

## activity_logs

Nhật ký thao tác; chỉ thêm (runtime chỉ SELECT/INSERT). Người thực hiện đa hình (`actor_kind` + `actor_id`), không khóa ngoại.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả | Yêu cầu |
|---|---|---|---|---|---|---|
| id | bigint | Không | identity | PK |  | KT |
| actor_kind | text | Không |  | CK `activity_logs_actor_check`; CK `activity_logs_actor_kind_check` | `manager`, `talent`, `system` | KT |
| actor_id | uuid | Có |  | CK `activity_logs_actor_check` | ID manager/talent; NULL khi và chỉ khi `system` | KT |
| action | text | Không |  |  | Tên hành động, ví dụ `post.approve`, `talent.status_change`, `auto_posting.pause`, `metrics.import`, `video.generate`, `billing.charge` | R10-04, R02-07 |
| target_type | text | Có |  |  | Đối tượng (tham chiếu mềm, D-11) | R10-04 |
| target_id | text | Có |  |  | Đối tượng (tham chiếu mềm, D-11) | R10-04 |
| request_id | text | Có |  |  | Mã request HTTP để lần vết | KT |
| metadata | jsonb | Có |  | CK `activity_logs_metadata_check` | Chi tiết dạng object; không chứa bí mật | KT |
| created_at | timestamp with time zone | Không | now() |  |  | KT |

<details><summary>Ràng buộc, chỉ mục, trigger (định nghĩa đầy đủ)</summary>

```sql
activity_logs_actor_check: CHECK (((actor_id IS NULL) = (actor_kind = 'system'::text)))
activity_logs_actor_kind_check: CHECK ((actor_kind = ANY (ARRAY['manager'::text, 'talent'::text, 'system'::text])))
activity_logs_metadata_check: CHECK ((jsonb_typeof(metadata) = 'object'::text))
activity_logs_pkey: PRIMARY KEY (id)
```

</details>
