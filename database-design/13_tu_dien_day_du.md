# Từ điển đầy đủ: mọi bảng, mọi cột, mỗi cột lưu gì và dùng để làm gì

Trạng thái 08/12/2026; bảng AI (`coach_messages`, `ai_conversations`, `ai_runs`, `db_read_logs`, `media_assets`, `theme_suggestions`, `video_generations`, `video_generation_inputs`) cập nhật 16/12/2026 theo AI Core v1 (12, ghi chú đầu tài liệu). `social_accounts`, `post_deliveries` bổ sung 5 cột ngày 23/12/2026 theo hướng dẫn Upload-Post §4.2. Tài liệu này chỉ để **tra cứu**, không phải nguồn gốc. Khi hai nơi khác nhau thì tin nguồn gốc:

- **Phần 1 (bảng đã có, nhãn CÓ):** lấy từ `05_data_dictionary.md` (sinh từ DB thật, BE `origin/main` = `6c84a27`). Các cột **[C-n]** là cột sẽ thêm hoặc bỏ trên bảng đã có, theo `12_schema_hoan_chinh.md` §3.
- **Phần 2 (bảng sẽ tạo, nhãn ĐÍCH, xếp theo nhóm chức năng):** lấy từ `12_schema_hoan_chinh.md` §4–§10. Không quy định Sprint: Dexxa tự chia. Bảng カテゴリー theo task Dexxa #39717. Các chức năng còn là CR không có bảng (12 §12).

Cách đọc:

- "Bắt buộc" = Có (NOT NULL) / Không (cho phép NULL).
- Cột chuẩn: `created_at` (lúc tạo), `updated_at` (lúc sửa gần nhất, trigger `set_updated_at` tự cập nhật), `version` (khóa lạc quan: trigger `bump_version` tăng 1 mỗi UPDATE; hai người sửa cùng lúc thì người sau nhận lỗi 409).
- Bảng nhật ký (chỉ thêm): khóa `id bigint` tự tăng, có `created_at`; runtime chỉ được SELECT/INSERT.
- "Quyền runtime" = quyền của vai trò `talent_runtime` mà BE dùng khi chạy.
- Khi 05 được sinh lại hoặc 12 thay đổi, phải cập nhật lại tài liệu này.

## Phần 1. Bảng đã có trong DB (19 bảng)

### app_private.auth_principals — CÓ

Danh tính ứng dụng: một dòng cho mỗi người dùng Supabase Auth được cấp quyền. Quyết định là quản lý hay tài năng; buộc đổi mật khẩu; `security_version` tăng thì mọi phiên cũ hết hiệu lực.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `auth_user_id` | uuid | Có | Người dùng Supabase Auth (khóa ngoại tới `auth.users`) |
| `principal_kind` | text | Có | `manager` hoặc `talent`; một người dùng chỉ một vai trò |
| `must_change_password` | boolean | Có | true: phiên mở ra chỉ được đổi mật khẩu (mật khẩu tạm) |
| `mfa_enrollment_allowed` | boolean | Có | Cho phép đăng ký TOTP (dùng khi đặt lại MFA cho quản lý) |
| `security_version` | bigint | Có | Tăng khi đổi mật khẩu, đổi MFA, vô hiệu: mọi phiên có version cũ bị từ chối |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |

### public.managers — CÓ

Quản lý (một loại quyền, [QA] No.5). Giữ bản chép `email` để hiển thị và gửi thư (không UNIQUE; chống trùng ở `auth_login_identifiers`). Vô hiệu thì trigger thu hồi mọi phiên.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `auth_user_id` | uuid | Có | Người dùng Auth; tới `auth.users` qua `auth_principals` (FK kép), không có FK thẳng |
| `principal_kind` | text | Có | Luôn `manager`; cùng `auth_user_id` tạo khóa ngoại kép tới `auth_principals` |
| `display_name` | text | Có | Tên hiển thị |
| `email` | text | Có | Email thật (bản chép để hiển thị, gửi thư) |
| `is_active` | boolean | Có | false: không đăng nhập, không nhận thông báo |
| `deactivated_at` | timestamptz | Không | Lúc bị vô hiệu |
| `deactivated_by_manager_id` | uuid | Không | Manager đã vô hiệu người này |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |
| `invite_mail_failed_at` | timestamptz | Không | Lúc gửi email mật khẩu tạm thất bại; NULL là chưa lỗi |

### public.talent_applications — CÓ

Đơn đăng ký tự gửi từ PWA (T-01); manager duyệt hoặc từ chối. `email_normalized` UNIQUE trên mọi trạng thái: email đã nộp không nộp lại được.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `display_name` | text | Có | Tên (nghệ danh hoặc tên thật) |
| `email` | text | Có | Email gửi đơn; sau khi duyệt thành email đăng nhập ở Auth. BE kiểm thêm không trùng người dùng đã có ở Auth |
| `email_normalized` | text | Có | Email đã trim + chữ thường; UNIQUE mọi trạng thái |
| `birth_date` | date | Có | Ngày sinh |
| `terms_version` | text | Có | Phiên bản điều khoản đã đồng ý |
| `terms_agreed_at` | timestamptz | Có | Lúc đồng ý điều khoản |
| `status` | text | Có | Trạng thái đơn |
| `decided_by_manager_id` | uuid | Không | Quản lý đã duyệt hoặc từ chối |
| `decided_at` | timestamptz | Không | Lúc quản lý duyệt hoặc từ chối; NULL khi còn `pending` |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |
| `guardian_consent` | boolean | Không | Ô đồng ý của phụ huynh — **đã bỏ** (Q&A No.136, BA US-04 07/12/2026; [KS] G18:H18 không lưu). Cột và code ghi còn ở BE, cần gỡ **[C-5: sẽ xóa cột]** |
| `assignee_manager_id` | uuid | Không | Manager phụ trách đơn (người nhận thông báo, mặc định phụ trách talent sau duyệt) |
| `result_mail_failed_at` | timestamptz | Không | Lúc gửi email kết quả đơn thất bại |
| `account_failed_at` | timestamptz | Không | Lúc tạo tài khoản sau duyệt thất bại (đơn `approved`) |

### public.talents — CÓ

Tài năng và tài khoản văn phòng (`account_type`). `talent` đến từ đơn đã duyệt (`application_id`), `office` do manager tạo (`application_id` NULL). Giữ bản chép `email` (email thật, kể cả khi tài khoản văn phòng mang địa chỉ nội bộ ở Auth). Chuyển sang `ended` thì trigger thu hồi mọi phiên. Mỗi tài năng luôn có đúng một manager phụ trách (constraint trigger).

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `auth_user_id` | uuid | Có | Người dùng Auth; tới `auth.users` qua `auth_principals` (FK kép), không có FK thẳng |
| `principal_kind` | text | Có | Luôn `talent` (kể cả tài khoản công ty) |
| `display_name` | text | Có | Tên hiển thị; tìm theo tên ở danh sách |
| `email` | text | Có | Email thật (bản chép để hiển thị, gửi thư); tài khoản văn phòng vẫn là email thật |
| `status` | text | Có | `before_use` 利用前, `in_use` 利用中, `paused` 一時停止, `payment_waiting` 支払い待ち, `ended` 利用終了 (FD-DATA-007) |
| `account_type` | text | Có | `talent` hoặc `office` (事務所アカウント) |
| `birth_date` | date | Không | Ngày sinh (tính dưới 18 tuổi); NULL với văn phòng (DB chưa bắt buộc với talent) |
| `application_id` | uuid | Không | Đơn đã duyệt; NULL khi và chỉ khi `office` |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |
| `conversation_notice_acknowledged_at` | timestamptz | Không | Lúc talent xác nhận đã biết manager xem được hội thoại (US-01 R-2) |
| `code` | text | Có | **[C-1]** Mã nội bộ「E0001」… do trigger cấp từ `talent_code_counters`; chỉ hiện ở màn quản lý (cột ID ở SCR-M06), không trả cho app talent. Sau khi điền cho dòng cũ thì NOT NULL, UNIQUE |
| `is_posting_stopped` | boolean | Có | **[C-2]** true = manager đã bấm「このタレントの投稿を止める」: không đặt lịch mới, bài 採用 vào 停止中のため保留. Người và lúc dừng/mở ghi ở `activity_logs` |
| `posting_service_profile_ref` | text | Không | **[C-11]** Mã profile của talent ở Upload-Post (một profile mỗi talent); UNIQUE |
| `posting_service_registered_at` | timestamptz | Không | **[C-11]** Lúc đăng ký profile ở Upload-Post; cùng có/cùng trống với cột trên |
| `post_confirmation_mode` | text | Có | **[C-12]** `confirm` = 投稿の前に確認 (talent 採用 từng bài), `no_confirm` = 確認しないで投稿 (AI tự đặt lịch). Mặc định `confirm` |
| `data_purged_at` | timestamptz | Không | **[C-13, chưa xếp]** Lúc job đã xóa dữ liệu nghiệp vụ 6 tháng sau 利用終了; NULL = chưa xóa |

### app_private.auth_session_registry — CÓ

Sổ phiên: một dòng cho mỗi `session_id` trong JWT, do BE tạo lúc đăng nhập. Guard đọc bảng này mỗi request (HD-Auth §6.3).

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `session_id` | uuid | Có | `session_id` trong JWT đã xác minh chữ ký |
| `auth_user_id` | uuid | Có | Chủ phiên |
| `purpose` | text | Có | `full` dùng được nghiệp vụ; `first_password`/`recovery` chỉ đổi mật khẩu; `mfa_setup` chỉ đăng ký TOTP |
| `security_version_at_issue` | bigint | Có | Bản sao `security_version` lúc mở phiên |
| `auth_time` | timestamptz | Có | Lúc đăng nhập bằng mật khẩu (bất biến) |
| `absolute_expires_at` | timestamptz | Có | Hạn tuyệt đối của phiên (bất biến; tài năng 30 ngày) |
| `password_verified_at` | timestamptz | Không | Lúc xác minh mật khẩu gần nhất trong phiên |
| `admin_last_activity_at` | timestamptz | Không | Thao tác gần nhất của quản lý; quá 30 phút thì phải đăng nhập lại |
| `mfa_factor_id` | text | Không | Factor TOTP đã xác minh trong phiên |
| `mfa_verified_at` | timestamptz | Không | Lúc xác minh TOTP |
| `mfa_policy_version` | text | Không | Phiên bản chính sách MFA lúc xác minh; đổi chính sách thì phải xác minh lại |
| `revoked_at` | timestamptz | Không | Lúc thu hồi; đã đặt thì không bỏ được |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |

### app_private.auth_challenges — CÓ

Lượt xác minh TOTP do server tạo, gắn đúng phiên, người dùng, factor.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `session_id` | uuid | Có | Phiên tạo challenge |
| `auth_user_id` | uuid | Có | Chủ phiên |
| `factor_id` | text | Có | Factor TOTP được challenge |
| `provider_challenge_id` | text | Có | Mã challenge do Supabase Auth trả |
| `purpose` | text | Có | `login` hoặc `enrollment` |
| `state` | text | Có | `pending` → `verified`; hết hạn đọc từ `expires_at` |
| `attempts_used` | integer | Có | Số lần đã thử mã |
| `expires_at` | timestamptz | Có | Hạn của challenge (theo Supabase) |
| `verified_at` | timestamptz | Không | Lúc xác minh thành công |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |

### app_private.auth_mfa_enrollments — CÓ

Lượt đăng ký TOTP đang dở của một phiên; chặn hai lượt cùng lúc.

Quyền runtime: SELECT, INSERT, UPDATE, DELETE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `auth_user_id` | uuid | Có | Người đăng ký; khóa chính: mỗi người một lượt |
| `session_id` | uuid | Có | Phiên đang đăng ký |
| `factor_id` | text | Không | Factor chưa xác minh do Supabase tạo |
| `state` | text | Có | `pending` → `enrolled` (khi đó phải có `factor_id`) |
| `expires_at` | timestamptz | Có | Hết hạn lượt đăng ký dở |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |

### app_private.auth_login_identifiers — CÓ

Băm HMAC của email thật → người dùng Auth, theo loại tài khoản. Tra khi đăng nhập/đặt lại mật khẩu và chống trùng email. Giữ cả email cũ (đã đổi) để chống trùng; email cũ không đăng nhập được vì BE so thêm với email đang lưu. Một email tối đa một `manager` + một `talent` (chỉ được là tài khoản văn phòng) — QUY_TAC §11, FD-AUTH-013.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `email_hash` | text | Có | HMAC-SHA256 hex của email thật đã chuẩn hóa (trim, chữ thường) |
| `auth_user_id` | uuid | Có | Người dùng Auth ứng với email (một người có thể nhiều dòng: email cũ) |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `principal_kind` | text | Có | `manager` hoặc `talent` (văn phòng là `talent`); cùng `auth_user_id` tạo FK kép tới `auth_principals` |

### app_private.password_lock_state — CÓ

Bộ đếm sai mật khẩu (5 lần / 15 phút) theo (loại màn, email), kể cả email chưa có tài khoản, để không lộ email nào đã đăng ký (FD-AUTH-005, QUY_TAC §11).

Quyền runtime: SELECT, INSERT, UPDATE, DELETE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `email_hmac` | text | Có | HMAC hex của chuỗi `lock:<kind>:<email>` (kind = màn đăng nhập). Khác `auth_login_identifiers.email_hash` của cùng email |
| `failed_count` | integer | Có | Số lần sai liên tiếp |
| `last_failed_at` | timestamptz | Có | Lần sai gần nhất |
| `locked_until` | timestamptz | Không | Hết khóa lúc này; NULL là không khóa |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |

### app_private.auth_rate_buckets — CÓ

Giới hạn tần suất theo khóa đã băm (IP, phiên, người dùng) và cửa sổ thời gian.

Quyền runtime: SELECT, INSERT, UPDATE, DELETE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `bucket_key` | text | Có | Băm SHA-256 của khóa (mục đích + IP/phiên…); không chứa email thô |
| `count` | integer | Có | Số lần trong cửa sổ hiện tại |
| `window_started_at` | timestamptz | Có | Đầu cửa sổ đếm |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |

### app_private.password_reset_requests — CÓ

Email cần gửi link đặt lại mật khẩu, giữ tới khi worker gửi xong rồi xóa; dọn dòng quá 1 ngày. Bảng duy nhất giữ email thô chờ gửi; outbox chỉ chứa `id` (HD-Auth §5.4, §7.6).

Quyền runtime: SELECT, INSERT, DELETE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `email` | text | Có | Email người dùng gõ (thô); xóa sau khi gửi |
| `kind` | text | Có | Màn yêu cầu: `talent` hoặc `manager` |
| `created_at` | timestamptz | Có | Lúc tạo dòng |

### public.talent_manager_assignments — CÓ

Manager phụ trách từng tài năng/tài khoản văn phòng, giữ lịch sử ([QA] No.88). Đúng một dòng hiện hành (`ended_at` NULL) mỗi tài năng: partial UNIQUE + constraint trigger hoãn tới commit.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Tài năng hoặc tài khoản văn phòng |
| `manager_id` | uuid | Có | Manager phụ trách |
| `assigned_at` | timestamptz | Có | Bắt đầu phụ trách |
| `ended_at` | timestamptz | Không | Kết thúc; NULL là đang phụ trách |
| `assigned_by_manager_id` | uuid | Không | Người gán; dòng đầu của văn phòng = manager tạo tài khoản |
| `ended_by_manager_id` | uuid | Không | Người kết thúc phân công |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |

### public.talent_status_events — CÓ

Lịch sử đổi trạng thái tài năng; chỉ thêm. Actor NULL là hệ thống.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `talent_id` | uuid | Có | Tài năng |
| `from_status` | text | Có | Trạng thái trước |
| `to_status` | text | Có | Trạng thái sau |
| `actor_manager_id` | uuid | Không | Manager đổi; NULL là hệ thống |
| `created_at` | timestamptz | Có | Lúc tạo dòng |

### public.push_subscriptions — CÓ

Đăng ký thông báo đẩy của từng máy, gắn với tài năng và phiên đăng nhập tạo ra nó (HD-PWA §6.3).

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Tham chiếu `talents` |
| `endpoint` | text | Có | Địa chỉ nhận của máy chủ đẩy |
| `p256dh_key` | text | Có | Khóa công khai của máy (Web Push) |
| `auth_secret` | text | Có | Khóa mã hóa của đăng ký Web Push |
| `owner_session_id` | uuid | Có | Phiên đăng nhập đã tạo đăng ký; thu hồi phiên thì đăng ký bị tắt (trigger) |
| `owner_auth_user_id` | uuid | Có | Người dùng Auth của phiên chủ; khớp với tài năng (khóa ngoại kép) |
| `is_active` | boolean | Có | false khi đăng xuất, tắt thông báo, hoặc máy chủ đẩy trả 404/410 |
| `deactivated_at` | timestamptz | Không | Lúc tắt; có khi và chỉ khi `is_active = false` |
| `last_success_at` | timestamptz | Không | Lần gửi thành công gần nhất |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |

### app_private.domain_operations — CÓ

Lệnh nghiệp vụ có tác động ra ngoài, có khóa idempotency và lease. Dạng chung: loại lệnh ở `operation_type`, không gắn khóa ngoại tới chủ thể.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `operation_key` | text | Có | Khóa idempotency do server tạo; cùng khóa khác `payload_hash` là xung đột |
| `operation_type` | text | Có | Loại lệnh (chưa có CHECK danh sách) |
| `payload_hash` | text | Có | Băm của dữ liệu lệnh không bí mật |
| `state` | text | Có | `pending` → `leased` → `succeeded` / `failed` / `unknown` |
| `attempts` | integer | Có | Số lần đã thử |
| `lease_token` | uuid | Không | Token của worker đang giữ |
| `lease_until` | timestamptz | Không | Hết hạn giữ |
| `last_error_code` | text | Không | Mã lỗi gần nhất (không chứa nội dung, bí mật) |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 |
| `actor_kind` | text | Không | **[C-9]** Loại người ra lệnh: `manager` / `talent` / `system` |
| `actor_id` | uuid | Không | **[C-9]** ID người ra lệnh; NULL khi `system` |
| `talent_id` | uuid | Không | **[C-9]** Talent mà lệnh tác động (FK `talents`), để tra lệnh theo talent |

### app_private.outbox_events — CÓ

Ý định gọi dịch vụ ngoài, ghi cùng giao dịch với dữ liệu nghiệp vụ; worker lấy theo lease. `payload` chỉ chứa ID.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `operation_id` | uuid | Không | Lệnh sinh ra sự kiện |
| `event_type` | text | Có | Loại sự kiện (chưa có CHECK danh sách) |
| `payload` | jsonb | Có | Chỉ chứa ID tham chiếu, không dữ liệu cá nhân |
| `available_at` | timestamptz | Có | Sớm nhất được lấy (giãn cách thử lại) |
| `state` | text | Có | `pending` → `leased` → `succeeded` / `failed` / `unknown` |
| `attempts` | integer | Có | Số lần đã thử |
| `lease_token` | uuid | Không | Token của worker đang giữ; hoàn tất phải khớp token |
| `lease_until` | timestamptz | Không | Hết hạn giữ |
| `last_error_code` | text | Không | Mã lỗi gần nhất (không chứa nội dung, bí mật) |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |
| `generation` | integer | Có | **[C-8]** Thế hệ gửi: đăng lại SNS lỗi thì tạo sự kiện thế hệ mới, không phát lại sự kiện cũ. Mặc định 1; UNIQUE (`operation_id`, `generation`, `event_type`) |

### app_private.email_deliveries — CÓ

Một lần gửi email của một operation. Người nhận ghi bằng tham chiếu `<loại>:<uuid>`, không chép địa chỉ email.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `operation_id` | uuid | Có | Lệnh sinh ra lần gửi |
| `template_code` | text | Có | Mã mẫu thư |
| `recipient_ref` | text | Có | Người nhận dạng `<loại>:<uuid>`; BE đọc email thật từ bảng nghiệp vụ |
| `state` | text | Có | `pending` → `sent` / `failed` / `unknown` |
| `attempts` | integer | Có | Số lần đã thử |
| `provider_message_id` | text | Không | Mã thư do SMTP trả |
| `last_error_code` | text | Không | Mã lỗi gần nhất |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan; trigger tự tăng 1 mỗi UPDATE |

### public.manager_view_logs — CÓ

Nhật ký manager xem dữ liệu riêng của tài năng; ghi cùng giao dịch trước khi trả dữ liệu (BR-DATA-04). Chỉ thêm.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `manager_id` | uuid | Có | Ai xem |
| `talent_id` | uuid | Có | Xem của ai |
| `screen` | text | Có | Màn đã mở: thông tin, hội thoại, kết quả |
| `viewed_at` | timestamptz | Có | Lúc xem |

### public.activity_logs — CÓ

Nhật ký thao tác; chỉ thêm (runtime chỉ SELECT/INSERT). Người thực hiện đa hình (`actor_kind` + `actor_id`), không khóa ngoại.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `actor_kind` | text | Có | `manager`, `talent`, `system` |
| `actor_id` | uuid | Không | ID manager/talent; NULL khi và chỉ khi `system` |
| `action` | text | Có | Tên hành động, ví dụ `post.approve`, `talent.status_change`, `auto_posting.pause`, `metrics.import`, `video.generate`, `billing.charge` |
| `target_type` | text | Không | Đối tượng (tham chiếu mềm, D-11) |
| `target_id` | text | Không | Đối tượng (tham chiếu mềm, D-11) |
| `request_id` | text | Không | Mã request HTTP để lần vết |
| `metadata` | jsonb | Không | Chi tiết dạng object; không chứa bí mật |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `result` | text | Không | **[C-6]** Kết quả thao tác: `succeeded` / `failed` |

## Phần 2. Bảng sẽ tạo (theo `12_schema_hoan_chinh.md`)

Mọi cột được viết ra đầy đủ, kể cả cột chuẩn. Mọi khóa ngoại dùng ON DELETE RESTRICT. "FK kép chủ" là khóa ngoại có kèm `talent_id`, để DB chặn gắn dữ liệu của talent này vào talent khác.

---

**Danh sách talent, カテゴリー, thông tin talent, mục tiêu**

### app_private.talent_code_counters — ĐÍCH (12 §4.1)

Bộ đếm cấp mã nội bộ「E0001」,「E0002」… cho `talents.code`. Bảng chỉ có một dòng.

Quyền runtime: SELECT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | smallint | Có | Khóa chính, luôn bằng 1 (CHECK) để bảng chỉ có một dòng |
| `last_value` | integer | Có | Số thứ tự đã cấp gần nhất. Trigger `BEFORE INSERT ON talents` khóa dòng, tăng 1 rồi ghép thành `E` + 4 chữ số trở lên. Giao dịch hủy thì số không bị nhảy |

### public.categories — ĐÍCH (12 §4.2)

カテゴリー (nhóm) dùng chung cho mọi manager. Dùng để lọc danh sách talent và gắn chỉ thị AI theo nhóm. Màn SCR-M13.

Quyền runtime: SELECT, INSERT, UPDATE, DELETE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `name` | text | Có | Tên カテゴリー, hiện ở tab của SCR-M06 và popup SCR-M10. Không rỗng, tối đa 30 ký tự (service kiểm, DB không CHECK) |
| `color` | text | Có | Màu nhãn dạng `#RRGGBB`, một trong 18 màu của Figma |
| `sort_order` | integer | Có | Thứ tự hiển thị; số nhỏ đứng trước |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất (trigger `set_updated_at` tự cập nhật) |
| `version` | bigint | Có | Khóa lạc quan, trigger tự tăng 1 mỗi UPDATE. Hai manager sửa cùng lúc thì người sau nhận 409 |

### public.talent_category_memberships — ĐÍCH (12 §4.3)

Talent nào thuộc カテゴリー nào. Một talent thuộc được nhiều カテゴリー, không xếp thứ tự ưu tiên (Q&A表 No.99).

Quyền runtime: SELECT, INSERT, DELETE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Talent (hoặc tài khoản văn phòng) được gắn (FK `talents`) |
| `category_id` | uuid | Có | カテゴリー được gắn (FK `categories`). Cặp (`talent_id`, `category_id`) không được trùng |
| `created_at` | timestamptz | Có | Lúc gắn. Người gắn/gỡ được ghi ở `activity_logs` (`talent.category_attach` / `talent.category_detach`) |

### public.talent_profiles — ĐÍCH (12 §4.4)

Con trỏ tới thông tin talent (M-08). **Nội dung 5 ô nằm trong file trên Supabase Storage**, mỗi lần lưu một file mới `talents/<talent_id>/profile/v<version>.json` (要件定義書 24/11 M-08: lưu vào thư mục riêng của từng talent). DB chỉ giữ bản hiện tại là file nào và khóa chống ghi đè. Mỗi talent một dòng, tạo ở lần lưu đầu tiên. Lịch sử 変更の履歴 ghi ở `activity_logs` (`action = 'talent.profile_update'`, `metadata` có số bản, ô đã đổi, đường dẫn file).

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `talent_id` | uuid | Có | Khóa chính, đồng thời là FK `talents` |
| `storage_path` | text | Có | Đường dẫn file của bản hiện tại. AIコーチ và màn M-08 đọc nội dung từ file này |
| `first_saved_at` | timestamptz | Có | Lần「保存する」đầu tiên. Từ mốc này AIコーチ mới bắt đầu đưa 投稿案 (bản nháp bài); không đổi về sau |
| `updated_by_manager_id` | uuid | Có | Manager lưu gần nhất (FK `managers`) |
| `created_at` | timestamptz | Có | Lúc tạo dòng (= lần lưu đầu) |
| `updated_at` | timestamptz | Có | Lúc lưu gần nhất |
| `version` | bigint | Có | Khóa lạc quan (hai manager cùng sửa thì người sau nhận 409); cũng là số bản trong tên file |

Nội dung file: `profile` プロフィール (hồ sơ), `direction` 方向性 (hướng phát triển), `hobbies_skills` 趣味・特技 (sở thích, tài lẻ), `future_goals` 将来の目標 (mục tiêu tương lai), `tone` 口調（文体） (giọng văn), mỗi ô tối đa 10.000 ký tự, kèm `schema_version`.

### public.follower_goals — ĐÍCH (12 §4.6)

Mục tiêu follower của talent trên từng SNS. Chưa có dòng nghĩa là dùng mục tiêu mặc định 10.000.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Talent (FK `talents`); mỗi talent mỗi SNS một dòng |
| `platform` | text | Có | `instagram` / `tiktok` / `youtube` |
| `target_count` | integer | Có | Số follower mục tiêu (1 tới 100.000.000). Dùng để tính % đạt ở マイページ và báo khi đạt |
| `deadline_on` | date | Không | Hạn đạt (theo ngày Nhật); NULL = không có hạn |
| `updated_by_manager_id` | uuid | Có | Manager đặt mục tiêu gần nhất (FK `managers`) |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

---

**AIコーチ, chỉ thị AI, MCP**

### public.coach_messages — ĐÍCH (12 §5.1)

Mọi tin nhắn giữa talent và AIコーチ. App talent (SCR-T11) và màn manager (SCR-M09, chỉ đọc) đọc bảng này. Chỉ thêm; không sửa, không xóa.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng; ghép với `talent_id` làm đích cho FK kép chủ |
| `talent_id` | uuid | Có | Talent của cuộc hội thoại (FK `talents`) |
| `sender` | text | Có | Người gửi: `talent` hoặc `coach` |
| `origin_kind` | text | Có | Lý do có tin: `chat` (trả lời chat), `scheduled` (tin nhắn sáng/trưa/tối), `reminder` (nhắc gửi ảnh), `review` (tổng kết tuần), `system` (tin hệ thống) |
| `body` | text | Có | Nội dung tin, giữ nguyên xuống dòng và emoji. Tối đa 10.000 ký tự; tin của talent tối đa 1.000 ký tự |
| `ai_run_id` | uuid | Không | Lượt AI đã sinh ra tin (FK `ai_runs`); NULL với tin của talent |
| `conversation_id` | uuid | Không | Hội thoại chứa tin (FK `ai_conversations`; hội thoại trong ngày); dùng để dựng lịch sử và tóm tắt |
| `ui_blocks` | jsonb | Không | Thẻ và nút trong hội thoại (mảng): `{kind:'card', card, refId, actions}` hoặc `{kind:'action', action, refId}` (nút talent đã bấm). Không lưu chữ hiển thị; FE vẽ thẻ từ bản ghi `refId` |
| `created_at` | timestamptz | Có | Lúc gửi; dùng để sắp xếp và phân trang ngược |

### public.coach_message_attachments — ĐÍCH (12 §5.1b)

Ảnh hoặc file (PDF…) talent đính kèm vào tin nhắn. Cần `media_assets` (FK).

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `message_id` | bigint | Có | Tin nhắn chứa file (FK kép chủ → `coach_messages`) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `media_asset_id` | uuid | Có | File đã tải lên (FK kép chủ → `media_assets`) |
| `position` | smallint | Có | Thứ tự file trong tin (bắt đầu từ 1). Khóa chính là (`message_id`, `position`) |

### public.manager_ai_messages — ĐÍCH (12 §5.1c)

Tin nhắn giữa manager và AI ở M-17「AIと会話して指示を入れる」(manager nói với AI để nhập chỉ thị, thông tin talent). AI không ghi thẳng: thay đổi thành đề xuất `business_proposals`, manager xác nhận mới ghi. Chỉ thêm.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `manager_id` | uuid | Có | Manager của hội thoại (FK `managers`) |
| `conversation_id` | uuid | Có | Hội thoại của tin (FK `ai_conversations`). Hội thoại mới = dòng `ai_conversations` mới |
| `sender` | text | Có | `manager` hoặc `ai` |
| `body` | text | Có | Nội dung tin, tối đa 10.000 ký tự |
| `ai_run_id` | uuid | Không | Lượt AI sinh ra tin (FK `ai_runs`); NULL với tin của manager |
| `created_at` | timestamptz | Có | Lúc gửi |

### app_private.ai_conversations — ĐÍCH (12 §5.2a)

Một dòng là một hội thoại với AI (AI Core v1): hội thoại trong ngày của talent, hội thoại M-17 của manager; lịch sử gửi cho model dựng từ tin nhắn. Cột ghi [v2] thuộc phương án Codex đã bỏ: có trong DB nhưng v1 để trống hoặc mặc định.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `kind` | text | Có | `daily` (hội thoại ngày của talent), `manager` (hội thoại M-17), `task` (tác vụ nền; chỉ v2) |
| `talent_id` | uuid | Không | Talent (FK `talents`); bắt buộc khi `daily` |
| `manager_id` | uuid | Không | Manager (FK `managers`); bắt buộc khi `manager` |
| `day` | date | Không | Ngày Nhật; có khi và chỉ khi `daily`. Mỗi talent mỗi ngày chỉ một hội thoại đang dùng |
| `engine_ref` | text | Không | [v2] ID thread của phương án Codex; v1 để trống |
| `previous_conversation_id` | uuid | Không | Hội thoại trước khi chuyển (FK `ai_conversations`) |
| `state` | text | Có | `active` (đang dùng, mặc định), `rolled` (đã chuyển sang dòng mới), `closed` (đã đóng) |
| `context_manifest` | jsonb | Không | [v2] Phiên bản prompt, `version` hồ sơ và chỉ thị đã nạp lúc mở thread; không chứa nội dung. v1 ghi theo từng lượt ở `ai_runs` |
| `summary` | text | Không | Tóm tắt phần hội thoại cũ, nạp vào hội thoại kế tiếp |
| `last_input_tokens` | integer | Không | Token vào của lượt cuối |
| `last_output_tokens` | integer | Không | Token ra của lượt cuối |
| `fill_ratio` | numeric(4,3) | Không | [v2] Mức đầy ngữ cảnh (0–1) |
| `rollover_pending` | boolean | Có | [v2] true: lượt kế tiếp phải mở thread mới; v1 luôn false |
| `closed_at` | timestamptz | Không | Lúc chuyển hoặc đóng; có khi `state` khác `active` |
| `created_at` | timestamptz | Có | Lúc mở hội thoại |
| `updated_at` | timestamptz | Có | Lúc cập nhật gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### app_private.ai_runs — ĐÍCH (12 §5.2)

Mỗi lượt chạy AI là một dòng (một lần `Runner` hoặc `runTask` của AI Core v1): trả lời chat, tin nhắn theo giờ, đề xuất 3 chủ đề, viết bài, viết lại vì từ cấm, tổng kết tuần, hội thoại M-17, tác vụ nền. Dùng để worker nhận việc, chống chạy trùng và lần vết. ChatGPT của manager qua `/mcp` không tạo dòng ở đây.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `conversation_id` | uuid | Không | Hội thoại của lượt (FK `ai_conversations`); trống với tác vụ nền |
| `engine_ref` | text | Không | ID response cuối của OpenAI trong lượt, để đối chiếu |
| `talent_id` | uuid | Không | Talent được phục vụ (FK `talents`) |
| `manager_id` | uuid | Không | Manager của hội thoại M-17 (FK `managers`). Có đúng một trong `talent_id`/`manager_id`; riêng `daily_news` thì cả hai trống |
| `kind` | text | Có | Loại việc: `chat`, `manager_chat` (M-17), `scheduled_message`, `daily_news` (tìm tin tức trong ngày bằng web, theo カテゴリー), `daily_themes`, `post_draft`, `ng_check` (kiểm từ cấm), `ng_rewrite`, `post_time` (chọn giờ đăng), `review`, `video_script`, `instruction_test` (「試してみる」ở M-16), `media_analysis` (xem ảnh/video), `conversation_summary` (tóm tắt hội thoại cũ: v2 khi chuyển thread, v1 khi mở hội thoại ngày mới) |
| `input` | jsonb | Có | Đầu vào của lượt (id tin cần trả lời, tham số tác vụ), mặc định `{}` |
| `guides` | text[] | Có | Tên các hướng dẫn prompt đã nạp ở lượt (`theme`, `draft`…), mặc định rỗng |
| `operation_id` | uuid | Không | Lệnh đã sinh ra lượt chạy (FK `domain_operations`); v1 chưa dùng |
| `state` | text | Có | `pending` (chờ, mặc định) → `running` → `succeeded` / `failed`; `unknown` v1 không dùng. Mỗi người tối đa một lượt `chat`/`manager_chat` **đang chờ** (tin gửi thêm gộp vào đó); đang chạy vẫn tạo được lượt chờ mới |
| `lease_token` | uuid | Không | Mã của worker đang giữ lượt; có khi và chỉ khi `running` |
| `lease_until` | timestamptz | Không | Hạn giữ lượt; quá hạn thì worker khác được nhận lại |
| `prompt_version` | text | Có | Phiên bản prompt trong code đã dùng |
| `model` | text | Không | Tên model AI đã dùng |
| `context_manifest` | jsonb | Không | ID + version của dữ liệu đã đưa vào lượt (v1: cả gói ngữ cảnh; v2: phần vừa đổi gửi thêm). Không chứa nội dung |
| `error_code` | text | Không | Mã lỗi khi thất bại |
| `cancel_requested_at` | timestamptz | Không | Lúc người dùng bấm dừng lượt; worker thấy thì dừng lượt (v1: AbortSignal; v2: `turn/interrupt`) |
| `finished_at` | timestamptz | Không | Lúc chạy xong |
| `created_at` | timestamptz | Có | Lúc tạo lượt |
| `updated_at` | timestamptz | Có | Lúc đổi trạng thái gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.ai_usage_events — ĐÍCH (12 §5.2b)

Mỗi lần dùng AI ghi lại số token và chi phí (v1: mỗi request model một dòng, có chi phí; v2: không có giá theo lượt, theo dõi hạn mức tuần), để tổng hợp phí AI theo talent và theo tháng (báo giá No.22). Chỉ thêm.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `talent_id` | uuid | Không | Talent được tính (FK `talents`); NULL với lượt của manager |
| `ai_run_id` | uuid | Không | Lượt AI phát sinh phí (FK `ai_runs`) |
| `model` | text | Có | Model đã dùng (mỗi model một giá) |
| `input_tokens` | integer | Có | Số token đầu vào |
| `cached_input_tokens` | integer | Có | Số token đầu vào lấy từ cache (giá rẻ hơn) |
| `output_tokens` | integer | Có | Số token đầu ra |
| `reasoning_tokens` | integer | Có | Số token suy luận |
| `cost_amount` | numeric(20,8) | Không | Chi phí tính được; NULL khi không tính theo từng lượt (ví dụ dùng gói ChatGPT) |
| `cost_currency` | char(3) | Không | Mã tiền của chi phí; có khi và chỉ khi có `cost_amount` |
| `price_revision` | text | Không | Bảng giá đã dùng để tính, để tính lại được khi giá đổi |
| `request_ref` | text | Không | ID request phía bộ chạy (v1: ID response OpenAI; v2: `engine_ref` của lượt), để đối chiếu |
| `quota_remaining_percent` | numeric(5,2) | Không | [v2] Hạn mức tuần còn lại của gói ChatGPT sau lượt (0–100); báo manager ở mức 80% và 100% |
| `created_at` | timestamptz | Có | Lúc phát sinh; dùng để gom theo tháng |

### public.daily_news — ĐÍCH (12 §5.2c)

Tin tức, chủ đề đang được nói tới trong ngày, AI tìm bằng web mỗi sáng để đưa vào 3 chủ đề gợi ý (要件定義書 24/11 4-2: 「候補には、世の中の話題・ニュースも入れること」). Một lượt AI mỗi ngày tìm cho mọi カテゴリー; lưu mỗi カテゴリー một dòng, thêm một dòng chung. Chỉ thêm, không sửa.

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính |
| `day` | date | Có | Ngày Nhật. Mỗi (`day`, `category_id`) một dòng |
| `category_id` | uuid | Không | カテゴリー (FK `categories`, xóa カテゴリー thì xóa theo). Trống = lần tìm chung cho talent chưa có カテゴリー |
| `items` | jsonb | Có | Danh sách tin: `title`, `summary`, `source_url`. Lượt `daily_themes` đọc để chọn tin hợp với talent |
| `ai_run_id` | uuid | Có | Lượt `daily_news` đã tìm (FK `ai_runs`); các dòng cùng ngày chung một lượt |
| `created_at` | timestamptz | Có | Lúc lưu. Giữ 30 ngày (đề xuất) |

### public.ai_instructions — ĐÍCH (12 §5.3)

Con trỏ tới AIへの指示 (chỉ thị cho AI) của M-15/M-16, theo cấp (全体 / カテゴリー / タレント); mỗi cấp + đối tượng một chỉ thị. Các tình huống (場面) là mục trong nội dung file, không có cột riêng. **Nội dung chỉ thị nằm trong file trên Supabase Storage**, mỗi lần lưu một file mới. Lịch sử 変更の履歴 và「前の版に戻す」ghi ở `activity_logs` (`action` `ai_instruction.*`).

Quyền runtime: SELECT, INSERT, UPDATE, DELETE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `scope` | text | Có | Cấp áp dụng: `global` (mọi talent), `category` (một カテゴリー), `talent` (một talent) |
| `category_id` | uuid | Không | カテゴリー áp dụng (FK `categories`); có khi và chỉ khi `scope = 'category'` |
| `talent_id` | uuid | Không | Talent áp dụng (FK `talents`); có khi và chỉ khi `scope = 'talent'` |
| `storage_path` | text | Có | File của bản hiện tại (`instructions/global/…`, `instructions/categories/<id>/…` hoặc `talents/<id>/instructions/…`). AI và màn M-16 đọc nội dung từ đây |
| `is_enabled` | boolean | Có | 使う・使わない: true thì AI dùng, false thì AI bỏ qua |
| `updated_by_manager_id` | uuid | Có | Manager lưu gần nhất (FK `managers`) |
| `created_at` | timestamptz | Có | Lúc tạo |
| `updated_at` | timestamptz | Có | Lúc lưu gần nhất |
| `version` | bigint | Có | Khóa lạc quan (hai manager cùng sửa thì người sau nhận 409); cũng là số bản trong tên file |

### app_private.mcp_grants — ĐÍCH (12 §5.4)

Mỗi dòng là một lần manager kết nối ChatGPT của mình vào hệ thống qua MCP (báo giá mục 10, tiền đề A4: hệ thống phải biết manager nào đang gọi). Manager đăng nhập M-01 + TOTP, không có màn hình riêng. Token OAuth do Supabase Auth giữ, phía người dùng do ChatGPT giữ; bảng này chỉ giữ lúc đồng ý, hạn và thu hồi; mọi lời gọi `/mcp` đọc lại.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `manager_id` | uuid | Có | Manager đã đồng ý (FK `managers`); phải trùng người trong token |
| `oauth_client_id` | text | Có | `client_id` của client "ChatGPT" đăng ký trong Supabase; phải trùng claim `client_id` của token |
| `consented_at` | timestamptz | Có | Lúc đồng ý (đăng nhập M-01, TOTP trong 5 phút) |
| `expires_at` | timestamptz | Có | Hết hạn thì phải kết nối lại (đề xuất 30 ngày) |
| `last_used_at` | timestamptz | Không | Lần gọi gần nhất, cập nhật tối đa 1 lần/phút |
| `revoked_at` | timestamptz | Không | Lúc thu hồi; có giá trị thì mọi lời gọi bị từ chối |
| `revoke_reason` | text | Không | `replaced` (kết nối lại), `manager_disabled` (manager bị vô hiệu hóa) |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

Mỗi manager chỉ một kết nối đang hiệu lực (partial UNIQUE (`manager_id`, `oauth_client_id`) khi chưa thu hồi).

### app_private.business_proposals — ĐÍCH (12 §5.4)

Đề xuất thay đổi do AI tạo: từ chat của talent (thẻ xác nhận đặt lịch, đăng ngay) hoặc từ M-17. ChatGPT của manager không dùng bảng này: manager xác nhận trong ChatGPT, công cụ ghi chạy ngay có kiểm `version`. AI không ghi thẳng; người có quyền xác nhận mới thực hiện, trong một giao dịch, `domain_operations` làm biên nhận.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `actor_kind` | text | Có | Người đang trò chuyện với AI: `talent` / `manager` |
| `actor_id` | uuid | Có | ID người đó |
| `channel` | text | Có | `talent_chat` (chat của talent), `manager_chat` (M-17) |
| `ai_run_id` | uuid | Có | Lượt AI đã tạo đề xuất (FK `ai_runs`) |
| `command_type` | text | Có | `talent_profile.update`, `ai_instruction.write`, `post.schedule_change`, `post.publish_now` (thẻ của talent) |
| `target_type` | text | Có | Loại đối tượng sẽ bị sửa |
| `target_id` | text | Có | ID đối tượng sẽ bị sửa |
| `base_version` | bigint | Không | `version` của đối tượng lúc đề xuất; đối tượng đã đổi thì thành `conflicted` |
| `patch` | jsonb | Có | Nội dung thay đổi, theo schema của `command_type` |
| `payload_hash` | text | Có | Băm của `patch`, để chặn xác nhận một đề xuất đã bị sửa |
| `state` | text | Có | `pending`, `confirmed`, `rejected`, `expired`, `conflicted` |
| `decided_by_kind` | text | Không | `talent` (tự xác nhận thẻ của mình) / `manager` |
| `decided_by_id` | uuid | Không | ID người xác nhận hoặc từ chối |
| `decided_at` | timestamptz | Không | Lúc quyết |
| `expires_at` | timestamptz | Có | Hạn; thẻ của talent 10 phút |
| `created_at` | timestamptz | Có | Lúc tạo |
| `updated_at` | timestamptz | Có | Lúc đổi trạng thái gần nhất |
| `version` | bigint | Có | Khóa lạc quan; hai lần bấm cùng lúc thì lần sau nhận 409 |

### app_private.db_read_logs — ĐÍCH (12 §5.4)

Nhật ký mỗi lần AI đọc DB bằng SQL qua công cụ `sql_read` (AIコーチ của talent; sau này AI ở M-17 và ChatGPT của manager khi bật cờ `MCP_SQL_READ_ENABLED`, 12 §5.5). Chỉ thêm; giữ 7 ngày.

Quyền runtime: SELECT, INSERT, DELETE (job xóa dòng quá 7 ngày)

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `actor_kind` | text | Có | Ai đang dùng AI: `talent` / `manager` |
| `actor_id` | uuid | Có | ID người đó |
| `channel` | text | Có | `talent_chat`, `manager_chat`, `manager_mcp` |
| `talent_id` | uuid | Không | Talent của hội thoại (FK `talents`) |
| `conversation_id` | uuid | Không | Hội thoại (FK `ai_conversations`); NULL với `manager_mcp` |
| `ai_run_id` | uuid | Không | Lượt AI liên quan (FK `ai_runs`) |
| `mcp_grant_id` | uuid | Không | Kết nối ChatGPT đã đọc (FK `mcp_grants`); có khi kênh `manager_mcp` |
| `tool` | text | Có | Tên công cụ (`sql_read`) |
| `sql_text` | text | Có | Câu SQL đã gửi |
| `is_blocked` | boolean | Có | true nếu bộ lọc của cổng đã chặn |
| `row_count` | integer | Không | Số dòng trả về; NULL khi bị chặn |
| `created_at` | timestamptz | Có | Lúc đọc |

---

**Ảnh/video, chủ đề, bài đăng, từ cấm**

### public.media_assets — ĐÍCH (12 §6.1)

Ảnh, video và file của talent. File gốc nằm trong bucket riêng tư của Supabase Storage, mỗi talent một thư mục; DB chỉ lưu đường dẫn và thông tin file.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh; ghép với `talent_id` làm đích cho FK kép chủ |
| `talent_id` | uuid | Có | Chủ file (FK `talents`), kể cả tài khoản văn phòng |
| `kind` | text | Có | `image` (ảnh), `video`, `document` (file như PDF gửi trong hội thoại) |
| `source` | text | Có | `upload` (talent gửi ở SCR-T13 hoặc trong chat) hoặc `ai_video` (video do AI tạo) |
| `storage_path` | text | Có | Khóa object trong bucket, bắt đầu bằng `talents/<talent_id>/`, không trùng. Dùng để tạo URL ký ngắn hạn cho Upload-Post, fal.ai và trình duyệt |
| `mime_type` | text | Có | Loại file (ví dụ `image/jpeg`) |
| `size_bytes` | bigint | Có | Dung lượng (byte) |
| `width` | integer | Không | Chiều rộng (ảnh, video) |
| `height` | integer | Không | Chiều cao (ảnh, video) |
| `duration_ms` | integer | Không | Độ dài video (mili giây) |
| `state` | text | Có | `uploading` (đang tải; video tải theo kiểu TUS) / `ready` (dùng được) / `failed` |
| `file_name` | text | Không | Tên file gốc lúc tải lên |
| `ai_summary` | text | Không | AI tả ảnh/video (≤ 300 ký tự), để viết bài không phải xem lại |
| `ai_tags` | text[] | Không | Thẻ nội dung (tối đa 10) |
| `ai_issues` | text[] | Không | Lỗi chụp AI thấy: `blurry`, `dark`, `face_hidden`, `text_heavy`, `other` |
| `ai_analyzed_at` | timestamptz | Không | Lúc phân tích xong |
| `created_at` | timestamptz | Có | Lúc tải lên |
| `updated_at` | timestamptz | Có | Lúc đổi trạng thái gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.theme_suggestions — ĐÍCH (12 §6.2)

Các chủ đề AIコーチ đề xuất cho talent. Mỗi lần đề xuất 3 chủ đề, talent chọn một ở SCR-T09.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Talent được đề xuất (FK `talents`) |
| `batch_id` | uuid | Có | Mã của một lần đề xuất (3 dòng cùng mã) |
| `suggested_on` | date | Có | Ngày Nhật của lần đề xuất; chỉ chọn được chủ đề của hôm nay |
| `position` | smallint | Có | Vị trí 1–3 trong lần đề xuất |
| `title` | text | Có | Nội dung chủ đề |
| `reason` | text | Không | Lý do AI gợi ý |
| `ai_run_id` | uuid | Có | Lượt AI đã tạo đề xuất (FK `ai_runs`) |
| `selected_at` | timestamptz | Không | Lúc talent chọn chủ đề này (lần gần nhất) |
| `deselected_at` | timestamptz | Không | Lúc talent bỏ chủ đề này để chọn lại chủ đề khác. Mỗi lần đề xuất tối đa một chủ đề đang chọn (`selected_at` có, `deselected_at` trống) |
| `created_at` | timestamptz | Có | Lúc đề xuất |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.posts — ĐÍCH (12 §6.3)

Một bài đăng, từ lúc là 投稿案 (bản nháp) tới khi đăng xong hoặc không đăng. Kết quả theo từng SNS nằm ở `post_deliveries`.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Talent hoặc tài khoản văn phòng sở hữu bài (FK `talents`) |
| `origin` | text | Có | `daily` (bài hằng ngày) hoặc `auto_period` (bài của kỳ đăng tự động) |
| `auto_post_period_id` | uuid | Không | Kỳ đăng tự động đã sinh ra bài (FK kép chủ → `auto_post_periods`); có khi và chỉ khi `origin = 'auto_period'` |
| `theme_suggestion_id` | uuid | Không | Chủ đề talent đã chọn để AI viết bài (FK kép chủ → `theme_suggestions`) |
| `content_type` | text | Có | `photo` hoặc `video` |
| `status` | text | Có | `draft` 投稿案, `awaiting_approval` 承認待ち (chờ duyệt), `returned` 差し戻し (bị trả lại), `expired` 期限切れ (quá hạn), `scheduled` 予約済み (đã đặt lịch), `on_hold` 停止中のため保留 (tạm giữ vì đang dừng), `published` 投稿済み, `failed` 失敗, `not_posted` 投稿しない |
| `current_revision_id` | bigint | Không | Bản nội dung đang dùng (FK kép → `post_revisions` của chính bài này) |
| `destinations` | text[] | Có | Nơi đăng talent chọn ở SCR-T12「投稿先」: 1–3 giá trị trong `instagram`, `tiktok`, `youtube`; mặc định cả ba. Đăng thật bỏ `youtube` khi bài không có video và bỏ mạng chưa kết nối. AI sửa bài không đổi cột này (OI-306, BR-4-2-08; khách chưa xác nhận) |
| `is_approval_requested` | boolean | Có | Talent tick「マネージャーに承認を依頼する」(nhờ manager duyệt). true thì sau 採用 bài vào 承認待ち |
| `scheduled_at` | timestamptz | Không | Giờ đăng do AI chọn trong khung giờ ghi ở chỉ thị; bắt buộc khi 予約済み, 停止中のため保留, 承認待ち |
| `adopted_at` | timestamptz | Không | Lúc talent 採用 (chọn dùng) bài |
| `not_posted_reason` | text | Không | Lý do 投稿しない: `not_adopted` (tới giờ chưa 採用), `no_media` (không có ảnh/video), `stopped` (đang dừng đăng), `payment_waiting` (đang chờ thanh toán) |
| `created_at` | timestamptz | Có | Lúc tạo 投稿案 |
| `updated_at` | timestamptz | Có | Lúc đổi trạng thái gần nhất |
| `version` | bigint | Có | Khóa lạc quan; mọi lần đổi trạng thái cập nhật kèm `WHERE status = … AND version = …` |

Hủy lịch (talent ở SCR-T16, manager ở SCR-M08): bài quay về `draft` và xóa `scheduled_at`. Người hủy và thời điểm hủy ghi ở `activity_logs`.

### public.post_revisions — ĐÍCH (12 §6.4)

Từng bản nội dung của bài: AI viết, talent tự sửa, hoặc AI viết lại vì từ cấm. Chỉ thêm; `posts.current_revision_id` trỏ tới bản đang dùng.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `post_id` | uuid | Có | Bài (FK kép chủ → `posts`) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `revision_no` | integer | Có | Số thứ tự bản trong bài (1, 2, …); không trùng trong một bài |
| `author` | text | Có | Người viết bản này: `ai`, `talent` (「文章を自分で直す」tự sửa văn bản), `ai_ng_rewrite` (AI viết lại vì từ cấm) |
| `caption` | text | Có | Văn bản bài đăng |
| `hashtags` | text[] | Có | Danh sách hashtag |
| `shot_guide` | text | Không | Hướng dẫn chụp ảnh/quay video cho talent |
| `video_script` | text | Không | Kịch bản (với bài video) |
| `ai_run_id` | uuid | Không | Lượt AI đã viết (FK `ai_runs`); bắt buộc khi `author` không phải `talent` |
| `created_at` | timestamptz | Có | Lúc tạo bản |

### public.post_media — ĐÍCH (12 §6.5)

Ảnh/video gắn vào bài. Bài không có ảnh/video thì không 採用 được.

Quyền runtime: SELECT, INSERT, DELETE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `post_id` | uuid | Có | Bài (FK kép chủ → `posts`) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `media_asset_id` | uuid | Có | Ảnh/video (FK kép chủ → `media_assets`). Khóa chính là (`post_id`, `media_asset_id`) |
| `position` | smallint | Có | Thứ tự trong bài; không trùng trong một bài |

### public.ng_words — ĐÍCH (12 §6.6)

Danh sách từ cấm dùng chung (SCR-M18). AI kiểm bài theo ngữ cảnh trước khi đặt lịch.

Quyền runtime: SELECT, INSERT, UPDATE, DELETE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `word` | text | Có | Từ cấm; không trùng (không phân biệt hoa thường, bỏ khoảng trắng đầu cuối) |
| `created_by_manager_id` | uuid | Có | Manager đã thêm từ (FK `managers`) |
| `created_at` | timestamptz | Có | Lúc thêm |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.post_ng_checks — ĐÍCH (12 §6.6)

Kết quả mỗi lần AI kiểm từ cấm trên một bản nội dung. Chỉ thêm.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `post_id` | uuid | Có | Bài (FK kép chủ → `posts`) |
| `post_revision_id` | bigint | Có | Bản nội dung được kiểm (FK kép → `post_revisions` của chính bài này) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `ng_list_hash` | char(64) | Có | Băm danh sách từ cấm lúc kiểm. Đổi danh sách chỉ áp dụng từ lần kiểm sau |
| `result` | text | Có | `pass` (không vi phạm) / `hit` (có từ cấm) |
| `rewritten_revision_id` | bigint | Không | Bản AI viết lại khi `hit` (FK kép → `post_revisions`); có khi và chỉ khi `hit`. Không báo manager |
| `ai_run_id` | uuid | Có | Lượt AI đã kiểm (FK `ai_runs`) |
| `created_at` | timestamptz | Có | Lúc kiểm |

---

**Kết nối SNS, đăng bài, duyệt**

### public.social_accounts — ĐÍCH (12 §7.1)

Tài khoản SNS talent đã kết nối (qua Upload-Post) ở SCR-T07. Mỗi SNS chỉ một tài khoản đang dùng.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Talent (FK `talents`) |
| `platform` | text | Có | `instagram` / `tiktok` / `youtube` |
| `status` | text | Có | `connected` 接続済み (đã kết nối), `lost` 接続切れ (mất kết nối, cần「つなぎ直す」kết nối lại), `disconnected` (talent bấm「接続を解除」ngắt kết nối) |
| `external_account_ref` | text | Không | Mã tài khoản phía SNS do Upload-Post trả về |
| `handle` | text | Không | Tên @ của tài khoản, để hiện cho talent và manager. Có thể đổi, nên không dùng để nhận ra tài khoản |
| `restriction_reason` | text | Không | Lý do Upload-Post tạm dừng tài khoản; bắt buộc có khi `restricted_until` có giá trị |
| `restricted_until` | timestamptz | Không | Hết hạn tạm dừng; trước mốc này không gửi bài lên SNS đó, các SNS khác vẫn đăng |
| `connected_at` | timestamptz | Không | Lúc kết nối |
| `lost_at` | timestamptz | Không | Lúc phát hiện mất kết nối |
| `disconnected_at` | timestamptz | Không | Lúc talent ngắt kết nối |
| `last_checked_at` | timestamptz | Không | Lần kiểm trạng thái kết nối gần nhất |
| `created_at` | timestamptz | Có | Lúc tạo dòng |
| `updated_at` | timestamptz | Có | Lúc đổi trạng thái gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.post_deliveries — ĐÍCH (12 §7.2)

Kết quả đăng một bài trên từng SNS; mỗi lần đặt lịch là một dòng. Đăng lại chỉ tạo dòng mới cho SNS bị lỗi.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `post_id` | uuid | Có | Bài (FK kép chủ → `posts`) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `social_account_id` | uuid | Có | Tài khoản SNS đăng lên; FK ba cột bảo đảm cùng talent và cùng SNS |
| `platform` | text | Có | SNS của lần đăng |
| `attempt_no` | integer | Có | Lần đặt lịch thứ mấy (tăng khi「投稿し直す」/「予約し直す」đăng lại, đặt lịch lại) |
| `operation_id` | uuid | Có | Lệnh gửi (FK `domain_operations`, không trùng); dùng làm khóa idempotency khi gửi Upload-Post để không đăng trùng |
| `state` | text | Có | `pending`, `submitted` (đã gửi Upload-Post), `published`, `failed`, `cancel_requested`, `cancelled`, `unknown` (không rõ kết quả, cần đối soát, không gửi lại mù) |
| `provider_job_ref` | text | Không | Mã lịch đăng phía Upload-Post |
| `external_post_ref` | text | Không | Mã bài trên SNS sau khi đăng |
| `external_post_url` | text | Không | Đường dẫn tới bài đã đăng, để mở từ màn hình |
| `scheduled_at` | timestamptz | Có | Giờ đăng đã đặt |
| `first_sent_at` | timestamptz | Không | Lúc bắt đầu gửi, ghi trước khi gọi Upload-Post. Còn `pending` mà đã có giá trị nghĩa là có thể đã gửi: đối soát trước, không gửi lại mù |
| `published_at` | timestamptz | Không | Lúc đăng xong |
| `failure_code` | text | Không | Mã lỗi khi thất bại (để hiện「TikTok に投稿できませんでした」…) |
| `created_at` | timestamptz | Có | Lúc tạo |
| `updated_at` | timestamptz | Có | Lúc đổi trạng thái gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.post_reviews — ĐÍCH (12 §7.3)

Lịch sử duyệt bài của manager ở SCR-M05: 承認 (duyệt) hoặc 差し戻し (trả lại kèm lý do). Chỉ thêm.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `post_id` | uuid | Có | Bài được duyệt (FK kép chủ → `posts`) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `post_revision_id` | bigint | Có | Bản nội dung manager đã xem khi quyết (FK kép → `post_revisions`) |
| `decision` | text | Có | `approved` (承認) / `returned` (差し戻し) |
| `reason` | text | Không | Lý do trả lại; có khi và chỉ khi `returned`. Talent xem ở「マネージャーからの理由を見る」 |
| `manager_id` | uuid | Có | Manager đã quyết (FK `managers`); người thao tác trước thắng |
| `created_at` | timestamptz | Có | Lúc quyết |

### app_private.provider_callbacks — ĐÍCH (12 §7.4)

Hộp nhận webhook có chữ ký từ Upload-Post, fal.ai và cổng thanh toán. Ghi lại trước rồi mới xử lý, để không mất sự kiện và không xử lý trùng.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `provider` | text | Có | Dịch vụ gửi webhook |
| `provider_event_id` | text | Có | Mã sự kiện của dịch vụ. Cặp (`provider`, `provider_event_id`) không trùng để chống xử lý hai lần |
| `payload` | jsonb | Có | Nội dung webhook (không chứa bí mật) |
| `processed_at` | timestamptz | Không | Lúc xử lý xong; NULL = chưa xử lý |
| `error_code` | text | Không | Mã lỗi khi xử lý thất bại |
| `created_at` | timestamptz | Có | Lúc nhận |
| `updated_at` | timestamptz | Có | Lúc cập nhật gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

---

**Số liệu, mục tiêu, đăng tự động**

### public.follower_snapshots — ĐÍCH (12 §8.1)

Số follower của từng tài khoản SNS theo ngày. Là nguồn cho マイページ, màn chi tiết talent và biểu đồ diễn biến. Chỉ thêm.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `social_account_id` | uuid | Có | Tài khoản SNS (FK kép chủ → `social_accounts`) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `captured_on` | date | Có | Ngày lấy số (ngày Nhật); mỗi tài khoản mỗi ngày một dòng |
| `follower_count` | integer | Có | Số follower ngày đó (≥ 0) |
| `created_at` | timestamptz | Có | Lúc ghi |

### public.post_metric_snapshots — ĐÍCH (12 §8.2)

Số liệu của từng bài trên từng SNS theo ngày. Là nguồn cho SCR-T17 và file CSV ở màn chi tiết talent. Chỉ thêm.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `post_delivery_id` | uuid | Có | Lần đăng trên một SNS (FK kép chủ → `post_deliveries`) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `captured_on` | date | Có | Ngày lấy số; mỗi lần đăng mỗi ngày một dòng |
| `views` | integer | Không | Lượt xem; NULL nếu SNS không trả số này |
| `likes` | integer | Không | Lượt thích |
| `comments` | integer | Không | Số bình luận |
| `saves` | integer | Không | Lượt lưu |
| `shares` | integer | Không | Lượt chia sẻ |
| `created_at` | timestamptz | Có | Lúc ghi |

### public.goal_achievements — ĐÍCH (12 §8.3)

Các lần talent đạt mục tiêu follower, để chỉ báo một lần cho mỗi mục tiêu. Chỉ thêm.

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `talent_id` | uuid | Có | Talent (FK `talents`) |
| `platform` | text | Có | SNS đạt mục tiêu |
| `target_count` | integer | Có | Mục tiêu đã đạt. Bộ (`talent_id`, `platform`, `target_count`) không trùng để không báo lại |
| `follower_snapshot_id` | bigint | Có | Bản ghi số follower đã làm đạt mục tiêu (FK `follower_snapshots`) |
| `achieved_at` | timestamptz | Có | Lúc phát hiện đạt |
| `created_at` | timestamptz | Có | Lúc ghi |

### public.auto_post_periods — ĐÍCH (12 §8.4)

Kỳ 自動投稿 (đăng tự động) talent đặt ở SCR-T10, gồm chủ đề, ngày bắt đầu và ngày kết thúc. Trong kỳ, hệ thống tự viết và tự đăng.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Talent (FK `talents`) |
| `theme` | text | Có | Chủ đề của kỳ, chốt qua hội thoại với AIコーチ |
| `starts_on` | date | Có | Ngày bắt đầu |
| `ends_on` | date | Có | Ngày kết thúc (không trước ngày bắt đầu) |
| `state` | text | Có | `scheduled` (chưa tới ngày), `running` (đang chạy), `ended` (đã kết thúc) |
| `created_at` | timestamptz | Có | Lúc tạo |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.auto_post_period_media — ĐÍCH (12 §8.4)

Ảnh/video talent gửi trước cho một kỳ đăng tự động.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `period_id` | uuid | Có | Kỳ đăng tự động (FK kép chủ → `auto_post_periods`) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `media_asset_id` | uuid | Có | Ảnh/video (FK kép chủ → `media_assets`). Khóa chính (`period_id`, `media_asset_id`) bảo đảm một ảnh không dùng hai lần trong kỳ |
| `used_by_post_id` | uuid | Không | Bài đã dùng ảnh này; NULL = chưa dùng |

---

**Video AI, thanh toán, thông báo, cài đặt chung**

### public.video_generations — ĐÍCH (12 §9.1)

Một phương án hoặc một lần tạo video bằng AI (fal.ai), từ hội thoại hoặc SCR-T14; kết quả xem ở SCR-T15.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Talent yêu cầu (FK `talents`) |
| `plan` | jsonb | Có | 動画の案 (phương án video): tiêu đề, chuyển động từng cảnh; có `schema_version` |
| `status` | text | Có | `planned` 動画の案 (phương án, chưa tạo, chưa tính phí), `superseded` (phương án bị thay), `generating` 作成中 (đang tạo), `awaiting_review` 確認待ち (chờ xem), `adopted` 採用済み (đã dùng), `discarded` 不採用 (không dùng), `failed` 失敗 (lỗi) |
| `unit_price` | bigint | Có | Giá một lần tạo tại lúc 依頼 (yêu cầu), tính bằng yên. Không đổi khi cài đặt giá thay đổi sau đó |
| `currency` | char(3) | Có | Luôn là `JPY` |
| `is_billable` | boolean | Có | Có tính phí hay không (mặc định false, thành true lúc bắt đầu tạo): lỗi thì không tính; tài khoản văn phòng không thu qua app |
| `theme_suggestion_id` | uuid | Không | Chủ đề của video (FK kép chủ → `theme_suggestions`) |
| `post_id` | uuid | Không | Bài làm ra phương án (FK kép chủ → `posts`) |
| `ai_run_id` | uuid | Không | Lượt AI viết phương án (FK `ai_runs`) |
| `consent_message_id` | bigint | Không | Tin có nút 「この内容で動画を作る」 talent đã bấm (FK kép chủ → `coach_messages`); không trùng: một lần bấm một video. Trống khi còn `planned`/`superseded` |
| `remade_from_id` | uuid | Không | Lần tạo gốc khi bấm「作り直す」(FK kép chủ → `video_generations`); AI Core v1 không ghi |
| `operation_id` | uuid | Không | Lệnh gửi fal.ai (FK `domain_operations`); AI Core v1 để trống, chống trùng bằng `consent_message_id` |
| `provider_job_ref` | text | Không | Mã việc phía fal.ai; webhook tìm video theo cột này |
| `failure_code` | text | Không | Mã hoặc lý do lỗi ngắn (≤ 300 ký tự) |
| `result_media_asset_id` | uuid | Không | Video kết quả (FK kép chủ → `media_assets`); không trùng |
| `completed_at` | timestamptz | Không | Lúc tạo xong |
| `created_at` | timestamptz | Có | Lúc yêu cầu |
| `updated_at` | timestamptz | Có | Lúc đổi trạng thái gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.video_generation_inputs — ĐÍCH (12 §9.1)

Ảnh gốc dùng để tạo video (1–4 ảnh; số tối đa chờ khách, 確認62). Giữ bảng này, không dùng cột mảng.

Quyền runtime: SELECT, INSERT, DELETE (đổi ảnh khi video còn `planned`: xóa hết rồi thêm lại)

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `video_generation_id` | uuid | Có | Lần tạo video (FK kép chủ → `video_generations`) |
| `talent_id` | uuid | Có | Talent, dùng cho FK kép chủ |
| `media_asset_id` | uuid | Có | Ảnh đầu vào (FK kép chủ → `media_assets`). Khóa chính là (`video_generation_id`, `media_asset_id`) |
| `position` | smallint | Có | Thứ tự ảnh (từ 1, không trùng trong một video); ảnh `position` nhỏ nhất gửi cho fal.ai |

### public.billing_accounts — ĐÍCH (12 §9.2)

Tình trạng đăng ký thanh toán của talent tại cổng thanh toán. Không lưu số thẻ. Tài khoản văn phòng không có dòng.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `talent_id` | uuid | Có | Khóa chính, đồng thời là FK `talents` |
| `provider` | text | Có | Cổng thanh toán (ví dụ GMO) |
| `provider_customer_ref` | text | Có | Mã khách hàng phía cổng thanh toán; không trùng |
| `method_status` | text | Có | `unregistered` (chưa đăng ký), `registered` (đã đăng ký), `failed` (lỗi) |
| `registered_at` | timestamptz | Không | Lúc đăng ký phương thức thanh toán |
| `cycle_anchor_on` | date | Không | Ngày mốc của chu kỳ thu (tính từ ngày đăng ký) |
| `billing_stopped_at` | timestamptz | Không | Lúc dừng thu (ví dụ khi 利用終了 ngừng sử dụng) |
| `created_at` | timestamptz | Có | Lúc tạo |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.billing_charges — ĐÍCH (12 §9.2)

Từng khoản phải thu theo chu kỳ: phí tháng hoặc phí một lần tạo video.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `talent_id` | uuid | Có | Talent phải trả (FK `talents`) |
| `cycle_start_on` | date | Có | Ngày đầu chu kỳ |
| `cycle_end_on` | date | Có | Ngày cuối chu kỳ |
| `kind` | text | Có | `monthly_fee` (phí tháng) / `video` (phí tạo video) |
| `video_generation_id` | uuid | Không | Lần tạo video được tính phí (FK kép chủ → `video_generations`); có khi và chỉ khi `kind = 'video'` |
| `amount` | bigint | Có | Số tiền (yên) |
| `currency` | char(3) | Có | Luôn là `JPY` |
| `status` | text | Có | `pending` (chờ thu), `charged` (đã thu), `failed` (thu lỗi), `waived` (miễn) |
| `created_at` | timestamptz | Có | Lúc tạo khoản |
| `updated_at` | timestamptz | Có | Lúc đổi trạng thái gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.payment_attempts — ĐÍCH (12 §9.2)

Từng lần gọi cổng thanh toán để thu một khoản. Chỉ thêm. Nếu thu thất bại thì talent chuyển sang 支払い待ち (chờ thanh toán).

Quyền runtime: SELECT, INSERT

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | bigint | Có | Khóa chính, số tự tăng |
| `charge_id` | uuid | Có | Khoản đang thu (FK `billing_charges`) |
| `operation_id` | uuid | Có | Lệnh thu (FK `domain_operations`), để không thu trùng |
| `result` | text | Có | Kết quả lần thu (thành công / thất bại / không rõ; danh sách chốt khi thiết kế chi tiết) |
| `provider_payment_ref` | text | Không | Mã giao dịch phía cổng thanh toán |
| `failure_code` | text | Không | Mã lỗi khi thất bại |
| `created_at` | timestamptz | Có | Lúc thu |

### public.notifications — ĐÍCH (12 §9.3)

お知らせ (thông báo) cho cả talent (SCR-T18) và manager (SCR-M02).

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `recipient_kind` | text | Có | Người nhận là `talent` hay `manager` |
| `recipient_talent_id` | uuid | Không | Talent nhận (FK `talents`); có khi và chỉ khi `recipient_kind = 'talent'` |
| `recipient_manager_id` | uuid | Không | Manager nhận (FK `managers`), thường là người phụ trách; có khi và chỉ khi `recipient_kind = 'manager'` |
| `subject_talent_id` | uuid | Không | Talent mà thông báo nói tới (FK `talents`) |
| `kind` | text | Có | Loại thông báo (bài lỗi, 承認されました đã được duyệt, video xong, mất kết nối SNS…) |
| `subject_type` | text | Không | Loại đối tượng liên quan (bài, đơn, video…) |
| `subject_id` | text | Không | ID đối tượng liên quan |
| `title` | text | Có | Tiêu đề hiển thị (câu chữ do アデッソ cung cấp) |
| `body` | text | Có | Nội dung hiển thị (câu chữ do アデッソ cung cấp) |
| `target_path` | text | Không | Màn hình mở ra khi bấm vào thông báo |
| `event_key` | text | Có | Khóa sự kiện. Cùng sự kiện và cùng người nhận thì không tạo thông báo trùng |
| `read_at` | timestamptz | Không | Lúc người nhận đã đọc |
| `handled_at` | timestamptz | Không | Lúc manager xử lý xong (対応済み) |
| `handled_by_manager_id` | uuid | Không | Manager đã xử lý (FK `managers`); có cùng lúc với `handled_at` |
| `created_at` | timestamptz | Có | Lúc tạo thông báo |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất |
| `version` | bigint | Có | Khóa lạc quan. Hai manager cùng bấm thì người sau nhận 409 |

### app_private.push_deliveries — ĐÍCH (12 §9.3)

Từng lần gửi thông báo đẩy (Web Push) của một thông báo tới một thiết bị.

Quyền runtime: SELECT, INSERT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | uuid | Có | Khóa chính, DB tự sinh |
| `notification_id` | uuid | Có | Thông báo cần gửi (FK `notifications`) |
| `subscription_id` | uuid | Có | Thiết bị nhận (FK `push_subscriptions`); cặp với thông báo không trùng |
| `state` | text | Có | `pending` (chờ gửi), `sent` (đã gửi), `gone` (thiết bị đã hủy đăng ký, lỗi 404/410), `failed` |
| `attempts` | integer | Có | Số lần đã thử (0–3) |
| `last_error_code` | text | Không | Mã lỗi gần nhất |
| `created_at` | timestamptz | Có | Lúc tạo |
| `updated_at` | timestamptz | Có | Lúc cập nhật gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

### public.system_settings — ĐÍCH (12 §9.4)

全体の設定 (cài đặt chung) ở SCR-M17, áp dụng cho mọi talent. Bảng chỉ có một dòng.

Quyền runtime: SELECT, UPDATE

| Cột | Kiểu | Bắt buộc | Lưu gì / dùng để làm gì |
|---|---|---|---|
| `id` | smallint | Có | Khóa chính, luôn bằng 1 |
| `morning_time` | time | Có | Giờ AIコーチ nhắn buổi sáng (mặc định 08:00) |
| `noon_time` | time | Có | Giờ nhắn buổi trưa (mặc định 12:00) |
| `evening_time` | time | Có | Giờ nhắn buổi tối (mặc định 20:00) |
| `media_reminder_hours_before` | integer | Có | Nhắc gửi ảnh/video trước giờ đăng bao nhiêu giờ (mặc định 2) |
| `coach_no_post_days` | integer | Có | Không đăng bao nhiêu ngày thì AIコーチ nhắn talent (mặc định 3) |
| `manager_no_post_days` | integer | Có | Không đăng bao nhiêu ngày thì báo manager (mặc định 7) |
| `weekly_review_weekday` | smallint | Có | Ngày gửi tổng kết tuần (1 = thứ Hai) |
| `video_price_estimate` | bigint | Có | Giá 目安 (ước tính) cho một lần tạo video, hiện ở SCR-T14 (yên) |
| `currency` | char(3) | Có | Luôn là `JPY` |
| `updated_by_manager_id` | uuid | Không | Manager sửa gần nhất (FK `managers`) |
| `created_at` | timestamptz | Có | Lúc tạo |
| `updated_at` | timestamptz | Có | Lúc sửa gần nhất |
| `version` | bigint | Có | Khóa lạc quan |

---

**Dữ liệu lưu bằng file trên Supabase Storage (không có bảng)**

| File | Lưu gì / dùng để làm gì |
|---|---|
| `talents/<talent_id>/profile/v<version>.json` | Thông tin talent (5 ô của M-08), mỗi lần lưu một file. Thông tin ngoài 5 ô (ngày sinh, lịch xuất hiện…, Q&A表 No.92) nhập qua M-17 hoặc ChatGPT cũng ghi vào ô `profile`. DB chỉ giữ con trỏ ở `talent_profiles` (12 §4.4) |
| `instructions/global/<場面>/v<n>.md`, `instructions/categories/<category_id>/<場面>/v<n>.md`, `talents/<talent_id>/instructions/<場面>/v<n>.md` | Nội dung chỉ thị cho AI (M-16), mỗi lần lưu một file. DB giữ con trỏ ở `ai_instructions` (12 §5.3) |
| `talents/<talent_id>/memories.md` | Ghi nhớ của AIコーチ về talent (báo giá No.19): mỗi mục một dòng kèm loại, nguồn `message:<id>` / `post:<id>` và nhãn「AI の推測」; chỉ thêm qua công cụ `memory_note`, khóa theo talent khi ghi (12 §10) |
