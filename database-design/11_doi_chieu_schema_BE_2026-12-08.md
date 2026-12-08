# 11. Đối chiếu schema của BE thật với database-design (08/12/2026)

## 1. Phạm vi và nguồn

- **BE thật:** repo `ai-talent-os-be`, nhánh `main`, commit `6c84a27` (merge PR #59, 07/12/2026). Có 10 migration trong `prisma/migrations/` (`20261201000000_base_security` … `20261207000000_login_identifier_principal_kind`) và **19 bảng**. Bản đọc là clone ở máy khác (`/home/legion/works/ai-talent-os-be`). Ngày 08/12 đã fetch clone đặt cạnh repo này trên máy `amcolab` (`works/ai-talent-os-be/`): `origin/main` = `6c84a27`, có đủ 10 migration. Đọc migration `20261207000000_login_identifier_principal_kind` bằng `git show origin/main:…`: cột `principal_kind`, FK kép tới `auth_principals`, UNIQUE (`email_hash`, `principal_kind`) khớp `05_data_dictionary.md`; `src/control/email.ts` đã đổi danh sách ràng buộc sang `auth_login_identifiers_email_hash_principal_kind_key`. Thư mục làm việc của clone đó chưa cập nhật (`git pull` dừng vì có thay đổi chưa commit của người dùng máy đó, không động vào).
- **Tài liệu đem so:**
  - `05_data_dictionary.md`: từ điển sinh từ catalog DB demo `apps/api`, bản 30/11;
  - `04_database_schema.md` §2–§4;
  - `10_target_data_dictionary.md` với các bảng BE đã làm;
  - `QUY_TAC_THIET_KE_DB.md`;
  - `01_confirmed_requirements.md` §4 (BR).
- **Không xét:** 30 bảng có trong 05 mà BE chưa có (bài đăng, media, video, thanh toán, AI agent…), theo yêu cầu.

Ký hiệu đánh giá:
- **BE đúng hơn**: tài liệu phải sửa theo BE.
- **Tài liệu đúng hơn**: BE thiếu, nên bổ sung.
- **Cần quyết**: hai bên đều có lý, Tech Lead chọn.
- **Tương đương**: khác cách làm, cùng kết quả.

## 2. Nguyên nhân chung của việc lệch

| Mã | Nguyên nhân | Bằng chứng |
|---|---|---|
| N1 | **Dexxa không nhận bộ 01–10.** Ngày 30/11 Tech Lead chỉ gửi 6 file Drive: `QUY_TAC_THIET_KE_DB.md` (SRC-DB), hai file của `supabase-db-auth-spec` (SRC-AUTH), hai file của `pwa-platform-spec` (SRC-PWA) và `TECH_STACK…`. Không có migration gốc để chép, nên Sprint 1 viết lại toàn bộ migration theo quy tắc, không theo từ điển 05 | `ai-talent-os-docs/foundation-design/S1-README.md` (bảng "Nguồn đã đọc"); `S1-foundation-review.md` mục A3; `FD-DATA.md` FD-DATA-001 (Compatibility) |
| N2 | **04/05/10 không được cập nhật theo các quyết định 30/11.** 05 là ảnh chụp catalog DB demo `apps/api` (để ở chế độ chỉ đọc); 10 là đề xuất ngày 25/11. Trong khi đó SRC-AUTH §5.4 đã sửa ngày 30/11 (5 trạng thái talent, bảng `talent_manager_assignments` ở `public`, `password_reset_requests`). BE theo SRC-AUTH nên khớp SRC-AUTH, lệch 05 | `agent_spec/supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md` §5.4; header của 04/05/10 vẫn ghi "Trạng thái 30/11" và lấy `apps/api/prisma/migrations` làm gốc |
| N3 | **Quyết định mới đi qua Dona và Spec của Dexxa, không quay về database-design.** Các quyết định này gồm: Tech Lead chốt trên Dona/Texxa (khóa đếm theo email 01/12, dùng chung email 07/12); BA Spec US-03/04/06; Q&A表 No.88, No.136 | FD-DATA-005 … 008; Dona #39598, #39112; BA Spec US-04 (07/12) |
| N4 | **Dexxa chỉ làm phần Sprint 1 cần và đơn giản hóa kỹ thuật.** Không tạo cột của luồng chưa làm (đăng bài, duyệt bài, Upload-Post). Bảng chạy nền viết dạng chung, không gắn từng loại lệnh. Trigger `version` tự tăng thay vì bắt client gửi `version + 1` | FD-DATA-005 (bảng của Sprint 1), FD-ARCH-008 |

## 3. Tổng quan 19 bảng

| Bảng | Kết quả | Nguyên nhân chính |
|---|---|---|
| `app_private.auth_principals` | Khớp, BE thêm `version` | — |
| `app_private.auth_session_registry` | Lệch nhỏ (thiếu 2 CHECK) | N1 |
| `app_private.auth_challenges` | Lệch nhỏ (bớt giá trị liệt kê, thiếu UNIQUE) | N1, N4 |
| `app_private.auth_mfa_enrollments` | Lệch vừa (đổi khóa chính, đổi trạng thái) | N1, N4 |
| `app_private.auth_login_identifiers` | Lệch lớn (khóa chính, nhiều dòng một người, thêm `principal_kind`) | N3 |
| `app_private.password_lock_state` | Lệch lớn (đếm theo email + loại màn, đổi tên cột) | N3 |
| `app_private.auth_rate_buckets` | Khớp, BE thêm `version`/`updated_at` | — |
| `app_private.password_reset_requests` | Mới, không có trong 05/10 | N2 |
| `public.managers` | Lệch vừa | N2, N3 |
| `public.talent_applications` | Lệch vừa, có **1 cột trái quyết định khách** | N3 |
| `public.talents` | Lệch lớn | N2, N3, N4 |
| `public.talent_manager_assignments` | Khác 10 (schema, tên cột); khớp SRC-AUTH | N2 |
| `public.talent_status_events` | Khác 10 (schema, ít cột) | N2, N4 |
| `public.activity_logs` | Lệch lớn (cách lưu người thực hiện, bỏ `result`) | N1, N4 |
| `public.manager_view_logs` | Khớp cột; thiếu trigger chỉ thêm | N1 |
| `public.push_subscriptions` | Lệch nhỏ | N1 |
| `app_private.domain_operations` | Lệch lớn (dạng chung, bỏ FK chủ thể) | N4 |
| `app_private.outbox_events` | Lệch lớn (bỏ `generation`, bỏ CHECK loại sự kiện) | N4 |
| `app_private.email_deliveries` | Khác 10 (đơn giản hơn nhiều) | N2, N4 |

## 4. Chi tiết từng bảng

### 4.1. Danh tính và phiên

**`auth_login_identifiers`**

| Điểm | 05 | BE | Nguyên nhân | Đánh giá |
|---|---|---|---|---|
| Khóa chính | `email_hash` | `id uuid`; `email_hash` không còn là khóa | N3: sửa email manager giữ email cũ để chống trùng (Dona #39112 journal 242883, G-4 A), nên một người có nhiều dòng | BE đúng hơn |
| Một người một dòng | UNIQUE `auth_user_id` | Chỉ có index | Như trên | BE đúng hơn |
| Loại tài khoản | Không có | `principal_kind` NOT NULL, FK kép tới `auth_principals`, UNIQUE (`email_hash`, `principal_kind`) | N3: Dona #39598, FD-AUTH-013 | BE đúng hơn (đã ghi QUY_TAC §11) |
| Email cũ hay hiện hành | — | Không có cột phân biệt; khi đăng nhập, BE so thêm với `managers.email`/`talents.email` (`src/modules/auth/login.ts` `readSnapshot`) | N4 | Cần quyết: xem P-35 ở 04 |

**`password_lock_state`**

| Điểm | 05 | BE | Nguyên nhân | Đánh giá |
|---|---|---|---|---|
| Khóa | `auth_user_id` (FK principal) | `email_hmac` (không FK) | N3: đếm cả email chưa có tài khoản để không lộ email nào đã đăng ký (FD-AUTH-005, Tech Lead 01/12) | BE đúng hơn |
| Tách theo loại màn | — | Ghép loại vào chuỗi băm: `hmac("lock:<kind>:<email>")` (`src/control/email.ts` `lockKey`), không thêm cột | N3: Dona #39598 G-2 | Tương đương. Tên cột `email_hmac` nay sai nghĩa: nó chứa băm của (loại, email), khác `auth_login_identifiers.email_hash`. Nên ghi chú cột |
| Tên cột | `consecutive_failures`, `blocked_until` | `failed_count`, `locked_until` | N1 | Tài liệu sửa theo BE |

**`auth_session_registry`, `auth_challenges`, `auth_mfa_enrollments`**

| Bảng | 05 có, BE không | BE khác | Nguyên nhân | Đánh giá |
|---|---|---|---|---|
| `auth_session_registry` | CHECK ba cột MFA (`mfa_factor_id`, `mfa_verified_at`, `mfa_policy_version`) cùng có hoặc cùng trống; CHECK `security_version_at_issue > 0` | Index một phần `WHERE revoked_at IS NULL` | N1 | Tài liệu đúng hơn: hai CHECK rẻ, chặn dữ liệu nửa vời |
| `auth_challenges` | UNIQUE `provider_challenge_id`; giá trị `factor_change`, `expired`, `failed` | Chỉ `enrollment`/`login`, `pending`/`verified` | N4: Sprint 1 không có đổi factor; hết hạn đọc từ `expires_at` | Tương đương với phần giá trị liệt kê. UNIQUE `provider_challenge_id`: tài liệu đúng hơn |
| `auth_mfa_enrollments` | Khóa chính `session_id` + UNIQUE `auth_user_id` + UNIQUE `factor_id`; trạng thái `creating`/`pending`/`unknown` | Khóa chính `auth_user_id`; `pending`/`enrolled`; CHECK `enrolled` thì có `factor_id` | N1 | Tương đương về "một lượt mỗi người". Thiếu UNIQUE `factor_id` |
| Cả ba bảng + `auth_principals`, `auth_rate_buckets` | — | Thêm `version` + `updated_at` | N1: QUY_TAC §4 | BE đúng hơn |

**`password_reset_requests`** (chỉ BE có): giữ email thô tới khi worker gửi link đặt lại, xóa sau khi gửi, dọn dòng quá 1 ngày. Nguồn: SRC-AUTH §5.4, §7.6 (Tech Lead chọn A, 30/11 17:56). Nguyên nhân N2: 04/05 chưa ghi. Hợp QUY_TAC §6 mục 7 (outbox chỉ chứa `id`). **BE đúng hơn**; thêm vào 02/04.

### 4.2. Tài khoản

**`managers`**

| Điểm | 05 | BE | Nguyên nhân | Đánh giá |
|---|---|---|---|---|
| `display_name`, `email` | Không có | Có (bản chép để hiển thị và gửi thư; không UNIQUE) | N2: DB demo lấy email từ Auth. SRC-AUTH §5.4 và FD-DATA-005 giữ `email` | BE đúng hơn; bắt buộc từ khi văn phòng mang địa chỉ nội bộ (QUY_TAC §11) |
| Người tạo | `created_by_manager_id` | Không có; thay bằng `deactivated_by_manager_id`, `invite_mail_failed_at` | N4: người tạo nằm ở `activity_logs` | Cần quyết: [YK2] §6-2 1-6 không đòi lưu người tạo trên dòng. Chấp nhận BE nếu nhật ký đủ |
| `display_name` không rỗng | — | Không có CHECK | N1 | Tài liệu đúng hơn (05 có CHECK này ở `talents`, `talent_applications`) |

**`talent_applications`**

| Điểm | 05 | BE | Nguyên nhân | Đánh giá |
|---|---|---|---|---|
| Chống trùng email | UNIQUE index biểu thức `lower(btrim(email))` | Cột `email_normalized` UNIQUE + CHECK đã chuẩn hóa | N1 | Tương đương. Cách BE đọc rõ hơn và dùng chung chuẩn hóa với `auth_login_identifiers` |
| Điều khoản | 10 tách bảng `application_consents` (bản điều khoản, hash, nơi lưu) | `terms_version`, `terms_agreed_at` trên đơn | N4 | Cần quyết: BE thiếu hash và nơi lưu nội dung điều khoản. Đủ nếu `terms_version` trỏ được tới đúng văn bản |
| **`guardian_consent`** | Không có; 01 R10-07 và 04 P-25: **không lưu đồng ý phụ huynh** ([KS] `20261122!G18:H18`) | Cột boolean (migration 02/12). `src/modules/applications/submit.ts` vẫn ghi `true` cho người dưới 18 tuổi | N3: thêm theo Figma/Spec ngày 02/12; ngày 07/12 BA Spec US-04 đã bỏ ô 保護者の同意 (đồng ý của phụ huynh) theo Q&A No.136, nhưng code và cột chưa gỡ | **Lệch quyết định khách.** Cần task BE: bỏ ghi, rồi migration xóa cột |
| Người phụ trách, lỗi gửi thư, lỗi tạo tài khoản | — | `assignee_manager_id`, `result_mail_failed_at`, `account_failed_at` + 2 CHECK | N3: US-04, Q&A No.88 | BE đúng hơn |
| UNIQUE (`id`, `status`) cho FK kép | Có | Không | N4: BE bỏ FK kép "talent chỉ trỏ tới đơn đã duyệt", để luồng duyệt giữ quy tắc (chú thích trong migration) | Cần quyết: QUY_TAC §3 cho phép kiểm ở service. FK kép của 05 chặn được ở DB và không tốn gì |

**`talents`**

| Điểm | 05 | BE | Nguyên nhân | Đánh giá |
|---|---|---|---|---|
| Trạng thái | 3 giá trị | 5 giá trị (`paused`, `payment_waiting`) | N2: P-21/P-29 ở 04 vẫn ghi là đề xuất; SRC-AUTH §5.4 và FD-DATA-007 đã chốt 30/11 | BE đúng hơn; 04 đánh dấu P-21, P-29 đã làm |
| Nguồn gốc văn phòng | `created_by_manager_id` bắt buộc với văn phòng (BR-03 ở 01; CHECK `chk_talents_origin`) | Không có cột; CHECK `(account_type = 'office') = (application_id IS NULL)`; manager tạo là dòng phân công đầu tiên (`talent_manager_assignments.assigned_by_manager_id`, FD-DATA-008) | N3 | Tương đương; 01 BR-03 phải sửa |
| Ngày sinh | CHECK: talent thường phải có `birth_date` | Không có CHECK | N1 | **Tài liệu đúng hơn.** Nhãn 18歳未満 (dưới 18 tuổi, [KS] 確認2) dựa vào cột này |
| `display_name` không rỗng | CHECK | Không có | N1 | Tài liệu đúng hơn |
| Cột của luồng sau | `is_approval_required`, `is_auto_posting_paused`, `posting_service_profile_ref`, `posting_service_registered_at` | Không có | N4 | Đúng theo Sprint; thêm khi làm EP06 |
| `status_changed_at` | Có | Không; dùng `talent_status_events` | N4 | Tương đương, nhưng việc xóa dữ liệu 6 tháng sau 利用終了 (P-18) phải đọc thời điểm từ `talent_status_events`. Cần index (`talent_id`, `created_at`) hoặc lọc theo `to_status = 'ended'` khi làm |
| Mới ở BE | — | `email`, `conversation_notice_acknowledged_at` (US-01 R-2) | N3 | BE đúng hơn |
| Khóa lạc quan | `version integer` + trigger bắt client gửi `version + 1` | `version bigint` + trigger tự tăng | N4 | Tương đương; cả hai hợp QUY_TAC §4 |
| UNIQUE (`id`, `account_type`) | Có | Không | N4 | Thêm khi có bảng con chỉ dành cho văn phòng |

**`talent_manager_assignments`** (10 thiết kế là bảng NEW ở `app_private`). BE đặt ở `public`, với tên cột `assigned_at`/`ended_at` thay `valid_from`/`valid_to`, và `assigned_by_manager_id` cho phép NULL. BE có partial UNIQUE "một dòng hiện hành mỗi talent" cộng constraint trigger hoãn tới commit "ít nhất một dòng". Nguyên nhân N2: BE theo SRC-AUTH §5.4 bản 30/11 và FD-DATA-005, 10 chưa sửa. **BE đúng hơn**; 10 sửa theo.

**`talent_status_events`** (10 là NEW ở `app_private`, 11 cột gồm `operation_id`, `reason`, `policy_revision`, `resource_version`, `actor_user_id` NOT NULL). BE ở `public`, 6 cột, `id bigint`, actor là manager hoặc NULL (hệ thống). Nguyên nhân N2, N4. **Cần quyết**: `reason` có thể cần khi chuyển 一時停止/利用終了 (màn M-11 có ô lý do không?). Các cột còn lại của 10 là đề xuất nội bộ, không bắt buộc.

### 4.3. Nhật ký

**`activity_logs`**

| Điểm | 05 | BE | Nguyên nhân | Đánh giá |
|---|---|---|---|---|
| Người thực hiện | `actor_type` + `actor_manager_id`/`actor_talent_id` có FK, CHECK đúng một bên | `actor_kind` + `actor_id` không FK (đa hình) | N1 | Cần quyết. QUY_TAC §3 cho phép kiểm ở service; mất lớp chặn ở DB |
| Kết quả xử lý | `result` (`succeeded`/`failed`) | Không có cột; có `request_id`, `metadata` | N4 | **Tài liệu đúng hơn**: [YK2] yêu cầu nhật ký có kết quả xử lý. Nếu giữ trong `metadata` thì phải có quy ước khóa cố định |
| Thời điểm | `occurred_at` | `created_at` | N1 | Tương đương |
| Chỉ thêm | Trigger `trg_activity_logs_append_only` | Chỉ GRANT SELECT/INSERT cho runtime | N1 | Cần quyết: runtime không sửa được, nhưng owner/migration sửa được. BR-DATA-04 ghi nhật ký xem "không sửa được"; trigger là lớp thứ hai rẻ |

**`manager_view_logs`**: cột khớp. Thiếu trigger chỉ thêm (như trên).

**`push_subscriptions`**: BE chặt hơn (`owner_session_id`, `owner_auth_user_id` NOT NULL, có `version`). Thiếu CHECK `endpoint LIKE 'https://%'`. Nguyên nhân N1. Thêm CHECK khi làm Sprint thông báo.

### 4.4. Chạy nền

**`domain_operations`**

| Điểm | 05 | BE | Nguyên nhân | Đánh giá |
|---|---|---|---|---|
| Loại lệnh | `kind` + CHECK danh sách | `operation_type text`, **không CHECK** | N4: FD-ARCH-008 viết dạng chung | **Trái QUY_TAC §3** (liệt kê = `text` + CHECK). Thêm CHECK |
| Chủ thể | FK `actor_auth_user_id`, `application_id`, `talent_id`, `notification_id`; partial UNIQUE "một lệnh cấp tài khoản mỗi đơn" | Không có; `operation_key` = sha256 của các phần của request (`src/control/idempotency.ts`) | N4 | Cần quyết. Không tra được "lệnh nào của talent nào" bằng SQL; chống cấp tài khoản hai lần dựa vào cách dựng khóa. Nên thêm ít nhất `actor_auth_user_id` khi làm lệnh qua AI (QUY_TAC §6 mục 9) |
| Thuê (lease) | Ở outbox | Có ở cả operation | N4 | Tương đương |
| Trạng thái | `accepted/running/completed/failed/unknown` | `pending/leased/succeeded/failed/unknown` | N1 | Tương đương |

**`outbox_events`**

| Điểm | 05 | BE | Nguyên nhân | Đánh giá |
|---|---|---|---|---|
| Thế hệ gửi | `generation` + UNIQUE (`operation_id`, `generation`, `event_type`) | Không có | N4 | Tài liệu đúng hơn khi có gửi lại (QUY_TAC §10 mục 7: không phát lại outbox cũ như thế hệ mới). Bắt buộc trước khi làm đăng bài/Upload-Post |
| Loại sự kiện | CHECK danh sách | `event_type` không CHECK | N4 | Trái QUY_TAC §3 |
| Payload | Không | `payload jsonb` (chú thích: chỉ ID) | N4 | Hợp QUY_TAC §6 mục 7 nếu giữ đúng chú thích; DB không chặn được |

**`email_deliveries`** (10: NEW, 13 cột, gắn `event_id`, `effect_id`, `manager_id`/`application_id`, `template_revision`). BE có 12 cột: `operation_id`, `template_code`, `recipient_ref` dạng `<loại>:<uuid>` (CHECK regex, không chứa email), 4 trạng thái. Nguyên nhân N2, N4. **BE đủ cho Sprint 1**, và cách `recipient_ref` khớp QUY_TAC §11 (không lấy email từ JWT). Thiếu CHECK cho `template_code` và `attempts >= 0`.

## 5. Việc nên làm, theo thứ tự ưu tiên

| # | Việc | Bên làm | Mức |
|---|---|---|---|
| 1 | Gỡ `guardian_consent`: bỏ ghi trong `submit.ts`/`review.ts`/input, rồi migration xóa cột. Trái [KS] G18:H18, Q&A No.136, BA Spec US-04 ngày 07/12 | BE (task Dona) | Cao |
| 2 | CHECK cho `domain_operations.operation_type`, `outbox_events.event_type`, `email_deliveries.template_code` theo QUY_TAC §3 | BE | Vừa |
| 3 | CHECK `talents`: talent thường phải có `birth_date`; `display_name` không rỗng ở `talents`, `managers`, `talent_applications` | BE | Vừa |
| 4 | `generation` + UNIQUE ở `outbox_events`, trước khi làm EP06 (đăng bài) | BE, lúc thiết kế Sprint S5 | Vừa |
| 5 | `activity_logs`: quy ước ghi kết quả xử lý (cột `result` hoặc khóa cố định trong `metadata`) | Tech Lead quyết, BE làm | Vừa |
| 6 | UNIQUE `auth_challenges.provider_challenge_id`, `auth_mfa_enrollments.factor_id`; hai CHECK của `auth_session_registry`; CHECK `endpoint` https | BE | Thấp |
| 7 | Trigger chỉ thêm cho `activity_logs`, `manager_view_logs` | Tech Lead quyết | Thấp |
| 8 | Sửa tài liệu theo BE: sinh lại 05 từ migration của `ai-talent-os-be` bằng `gen_tu_dien.py`; viết lại 04 §2–§3 theo 10 migration của BE; trong 10 đánh dấu `talent_manager_assignments`, `talent_status_events`, `email_deliveries` là đã làm (và theo BE); 01 BR-03 theo CHECK mới; 04 P-21, P-29 đã làm | Đội tài liệu (repo này) | **Đã làm 08/12** |
| 9 | Từ nay gửi Dexxa cả các đề xuất đích của 10 cho Story liên quan, hoặc ghi rõ 10 chỉ là tham khảo, để tránh N1 lặp lại ở Sprint 2–7 | Tech Lead | Vừa |

Mục 1–7 là thay đổi trong repo Dexxa: chỉ đề xuất ở đây, phải tạo task qua Dona, không sửa trực tiếp.

## 6. Sửa BE hay sửa tài liệu

Nguyên tắc chọn:
1. Bảng đã có migration chạy thật thì **migration là chuẩn**. Tài liệu chép theo, trừ trường hợp 2 và 3.
2. BE trái **quyết định của khách** → sửa BE, task riêng, làm ngay.
3. BE trái **QUY_TAC** (Dexxa đã nhận, FD-DATA-001 ghi là bắt buộc) → sửa BE. Gộp vào một migration chỉ thêm ràng buộc, kiểm dữ liệu trước (QUY_TAC §10 mục 4).
4. Phần 05 có mà BE không có, nhưng chỉ phục vụ luồng chưa làm → không sửa bây giờ. Đưa vào thiết kế của Sprint dùng tới nó.
5. Khác cách làm, cùng kết quả → sửa tài liệu theo BE.

| Điểm lệch | Quyết định | Khi nào |
|---|---|---|
| `talent_applications.guardian_consent` vẫn ghi cho người dưới 18 tuổi | **Sửa BE**: bỏ ghi, rồi migration xóa cột (nguyên tắc 2) | Ngay, task riêng |
| `operation_type`, `event_type`, `template_code` không CHECK | **Sửa BE** (nguyên tắc 3). Mỗi loại mới sau này thêm vào CHECK cùng migration của Story đó | Task "siết ràng buộc Sprint 1" |
| Talent thường không bắt buộc `birth_date`; `display_name` có thể rỗng | **Sửa BE** (CHECK rẻ, dữ liệu đơn đã có ngày sinh NOT NULL) | Cùng task trên |
| UNIQUE `provider_challenge_id`, `factor_id`; hai CHECK của sổ phiên; `attempts >= 0` | **Sửa BE**, ưu tiên thấp | Cùng task trên |
| `activity_logs` không có kết quả xử lý | **Sửa BE**: thêm cột `result` cho phép NULL (QUY_TAC §3: trạng thái không để trong JSON) | Cùng task trên, sau khi Tech Lead đồng ý |
| Trigger "talent luôn có người phụ trách" chặn「担当なし」(OI-238) | Chưa sửa: OI-238 là quyết định nội bộ, khách chưa xác nhận; Q&A表 No.88 ghi mỗi talent một manager phụ trách, No.88 ① / No.138 bắt buộc chuyển talent khi vô hiệu manager. Xem 12 §3 C-4 | Trước US-12, sau khi PM xác nhận với khách |
| `outbox_events` không có `generation` | Sửa BE **khi làm** đăng bài, Upload-Post (nguyên tắc 4) | S5 |
| `domain_operations` không có người thực hiện, chủ thể | Sửa BE **khi làm** lệnh qua AI (Control Plane) | S3 |
| CHECK `endpoint` https của push | Sửa BE khi làm gửi push | S7 |
| Cột đăng bài/Upload-Post của `talents` | Thêm khi làm luồng đó | S4–S6 |
| `auth_login_identifiers`, `password_lock_state` (khóa, tên cột, băm theo loại màn) | **Sửa tài liệu** | Khi sinh lại 05 |
| `managers` có `email`, `display_name`, không có `created_by_manager_id` | **Sửa tài liệu** | Như trên |
| `talents`: 5 trạng thái, nguồn gốc văn phòng qua `application_id`, không `status_changed_at` | **Sửa tài liệu**, gồm 01 BR-03 và 04 P-21, P-29 | Như trên |
| `talent_applications.email_normalized`, cột điều khoản trên đơn, bỏ FK kép đơn đã duyệt | **Sửa tài liệu** (10 bỏ bảng `application_consents`) | Như trên |
| `talent_manager_assignments`, `talent_status_events`, `email_deliveries`, `password_reset_requests` | **Sửa tài liệu** (10 ghi "đã làm, xem 05") | Như trên |
| `activity_logs` người thực hiện đa hình, không FK; hai bảng nhật ký không có trigger chỉ thêm | **Sửa tài liệu**. Runtime không có quyền UPDATE/DELETE, đủ cho BR-DATA-04; trigger chỉ chặn được owner, mà owner cũng gỡ được trigger | Như trên |
| `version` tự tăng thay vì bắt client gửi `version + 1`; tên trạng thái của operation/outbox; khóa chính `auth_mfa_enrollments` | **Sửa tài liệu** | Như trên |
| `talent_status_events` không có `reason` | Chưa sửa bên nào: hỏi BA màn M-11 có nhập lý do không | Khi BA trả lời |

## 7. Cần cung cấp gì để Dexxa theo sát database-design

Hiện Dexxa chỉ đọc 6 file Drive do Tech Lead cấp (`S1-README.md`) và tài liệu nền FD-DATA của chính họ. database-design 01–10 không nằm trong luồng đó, nên dù sửa đúng họ cũng không đọc. Cần bốn thứ:

1. **Một bản database-design đã khớp BE** (đã làm 08/12: 05 sinh lại, 01/02/03/04/10 và QUY_TAC §2/§9/§11 đã sửa; thiết kế đầy đủ ở `12_schema_hoan_chinh.md`). Bản trước 08/12 theo schema demo, không được gửi.
2. **Thiết kế đích theo Sprint, đánh số theo ID của Dexxa.** Mỗi bảng chưa có trong BE ghi: Sprint (S2…S7), Story (US-xx), 機能番号 (số chức năng) n-m, mã BR/AC của `Schedule_List scope.xlsx`; bỏ cột của luồng chưa làm. **Gấp nhất là bảng của S2 đang chạy (07–11/12)**: category, membership, hồ sơ và chỉ thị AI có phiên bản, mục tiêu follower (US-07…US-14). Bảng của các Sprint sau làm trước khi Sprint đó bắt đầu.
3. **Đưa vào đúng kênh của Dexxa.** Tech Lead tải lên Drive như các file SRC-* khác, đặt mã (ví dụ SRC-DB-DESIGN). Sau đó qua Dona giao DexxaTech: thêm vào bảng "Nguồn đã đọc" của `S1-README.md` và ghi vào FD-DATA quy tắc "bảng mới theo SRC-DB-DESIGN; lệch thì ghi lý do và báo Tech Lead". Repo này không được sửa `ai-talent-os-docs` trực tiếp.
4. **Vòng phản hồi một chiều.** Mỗi khi migration mới merge vào BE hoặc Tech Lead chốt một thay đổi schema trên Dona, repo này cập nhật database-design trong tuần đó. Có thể dùng chính cách đối chiếu của báo cáo này: so bảng và cột từ migration với 05. Nếu không có vòng này, tài liệu sẽ lệch lại sau 1–2 Sprint như lần này.

Thứ tự: 1 → 2 (phần S2) → 3, rồi 2 cho các Sprint sau, và 4 chạy định kỳ.
