# 12. Schema hoàn chỉnh của AI育成OS — tài liệu để Dexxa thiết kế migration

> **Phiên bản 08/12/2026.** Gốc: DB thật ở repo `ai-talent-os-be` commit `6c84a27` (10 migration, 19 bảng). Nghiệp vụ lấy từ `ai-talent-os-docs` (`requirements/model/` commit `ef44b53`, BA Spec US-01…US-14) và Q&A表 bản 08/12. Tài liệu này thay cột "Bảng" và các "bảng đích" trong phụ lục BR & AC của `QUY_TAC_THIET_KE_DB.md`, và mọi bản đề xuất schema cũ.

## 0. Cách dùng

**Thứ tự ưu tiên khi các nguồn khác nhau:**
1. Migration đã chạy trong repo BE.
2. Quyết định của Tech Lead hoặc PM trên Dona/OI (decisions.md) mới hơn tài liệu này.
3. Tài liệu này.

Gặp trường hợp 2 thì làm theo quyết định đó và báo theo §11.

**Quy tắc chung:** theo `QUY_TAC_THIET_KE_DB.md`; không nhắc lại ở từng bảng. Ký hiệu dùng trong bảng cột:
- **+chuẩn**: có `created_at`, `updated_at`, `version bigint DEFAULT 1`, hai trigger `app_private.set_updated_at()` và `app_private.bump_version()`, cùng GRANT + `POLICY backend_runtime … USING (true) WITH CHECK (true)` cho `talent_runtime`. Đây là mẫu của 19 bảng hiện có.
- **+log**: bảng chỉ ghi thêm. `id bigint GENERATED ALWAYS AS IDENTITY`, `created_at`, runtime chỉ SELECT, INSERT.
- **FK kép chủ**: bảng con của một talent có cột `talent_id` và FK (`<cha>_id`, `talent_id`) → cha (`id`, `talent_id`). Cha phải có UNIQUE (`id`, `talent_id`) (QUY_TAC §3).
- Mọi FK là `ON DELETE RESTRICT`, trừ chỗ ghi khác. Liệt kê dùng `text` + CHECK. Tên ràng buộc để Postgres tự đặt (QUY_TAC §2).

**Nhãn trạng thái của từng bảng:**

| Nhãn | Nghĩa |
|---|---|
| **CÓ** | Đã có trong DB thật; chi tiết cột ở `05_data_dictionary.md` |
| **S2-DEXXA** | Dexxa đã thiết kế trong Story Technical Design đã duyệt; tài liệu này theo |
| **ĐÍCH** | Nghiệp vụ đã CONFIRMED/DECIDED; làm theo khi tới Sprint |
| **ĐÍCH\*** | Có phần phụ thuộc điểm chưa chốt (ghi ở mục "Chờ"); phần đã chốt làm được |
| **CR** | Chức năng còn là CR_CANDIDATE trong `scope.md` (chờ khách ký); chỉ tạo khi PM xếp Sprint |

Thuật ngữ: 投稿案 (bản nháp bài), 採用 (chọn dùng), 予約済み (đã đặt lịch), 承認待ち (chờ duyệt), 差し戻し (trả lại), 期限切れ (quá hạn duyệt), 停止中のため保留 (giữ vì đang dừng), 投稿しない (không đăng), 投稿済み (đã đăng), 失敗 (lỗi), 事務所アカウント (tài khoản văn phòng), 担当 (phụ trách).

## 1. Tổng quan theo Sprint

| Sprint | Bảng | Chức năng (機能番号) |
|---|---|---|
| S1 (xong) | 19 bảng **CÓ** (§2) | F-1-4…F-1-7, F-7-3, F-9-1 |
| S2 (07–11/12) | Sửa `talents`, `talent_manager_assignments`, `talent_applications`, `activity_logs` (§3); mới: `talent_code_counters`, `categories`, `talent_category_memberships`, `talent_profiles`, `talent_profile_revisions`, `follower_goals`, hai bảng mẫu (§4) | F-7-1, F-7-8, F-2-3/CR19, F-2-4, F-7-3S2, F-7-5S2, F-7-6S2, F-1-6S2 |
| S3 | `coach_messages`, `coach_message_attachments`, `ai_runs`, `ai_usage_events`; CR: `ai_instructions`, `ai_instruction_revisions`; nếu MCP được duyệt: `mcp_grants`, `business_proposals`, `db_read_logs` (§5) | F-3-1, F-3-4, F-2-1, F-3-5, F-2-5, F-2-3 |
| S4 | `media_assets`, `theme_suggestions`, `posts`, `post_revisions`, `post_media`, `ng_words`, `post_ng_checks` (§6) | F-4-1, F-4-2, F-4-4, F-6-3, F-6-4, F-6-6 |
| S5 | `social_accounts`, `post_deliveries`, `post_reviews`, `provider_callbacks`; cột Upload-Post ở `talents` (§7) | F-8-2, F-8-3, F-7-7 |
| S6 | `follower_snapshots`, `post_metric_snapshots`, `goal_achievements`; CR: `auto_post_periods`, `auto_post_period_media` (§8) | F-8-5, F-8-7, F-4-5 |
| S7 | `video_generations`, `video_generation_inputs`, `billing_accounts`, `billing_charges`, `payment_attempts`, `notifications`, `push_deliveries`; CR: `system_settings` (§9) | F-5-1…F-5-5, F-1-1, F-6-1, F-7-4, F-7-9 |
| Chưa xếp | `talent_memories`, `challenges`, `challenge_events`, cột xóa dữ liệu 6 tháng (§10) | F-3-2, F-3-11, F-7-3 (利用終了) |

```mermaid
erDiagram
  AUTH_PRINCIPALS ||--o| MANAGERS : ""
  AUTH_PRINCIPALS ||--o| TALENTS : ""
  TALENT_APPLICATIONS o|--o| TALENTS : ""
  TALENTS ||--o{ TALENT_MANAGER_ASSIGNMENTS : ""
  TALENTS ||--o{ TALENT_CATEGORY_MEMBERSHIPS : ""
  CATEGORIES ||--o{ TALENT_CATEGORY_MEMBERSHIPS : ""
  TALENTS ||--o| TALENT_PROFILES : ""
  TALENTS ||--o{ FOLLOWER_GOALS : ""
  TALENTS ||--o{ COACH_MESSAGES : ""
  TALENTS ||--o{ AI_RUNS : ""
  AI_RUNS ||--o{ AI_USAGE_EVENTS : ""
  TALENTS ||--o{ MEDIA_ASSETS : ""
  TALENTS ||--o{ POSTS : ""
  POSTS ||--o{ POST_REVISIONS : ""
  POSTS ||--o{ POST_MEDIA : ""
  MEDIA_ASSETS ||--o{ POST_MEDIA : ""
  POSTS ||--o{ POST_REVIEWS : ""
  POSTS ||--o{ POST_DELIVERIES : ""
  TALENTS ||--o{ SOCIAL_ACCOUNTS : ""
  SOCIAL_ACCOUNTS ||--o{ POST_DELIVERIES : ""
  SOCIAL_ACCOUNTS ||--o{ FOLLOWER_SNAPSHOTS : ""
  POST_DELIVERIES ||--o{ POST_METRIC_SNAPSHOTS : ""
  TALENTS ||--o{ AUTO_POST_PERIODS : ""
  TALENTS ||--o{ VIDEO_GENERATIONS : ""
  TALENTS ||--o| BILLING_ACCOUNTS : ""
  TALENTS ||--o{ BILLING_CHARGES : ""
  TALENTS ||--o{ NOTIFICATIONS : ""
  MANAGERS ||--o{ NOTIFICATIONS : ""
```

## 2. Bảng đã có (CÓ) — 19 bảng

Chi tiết cột, ràng buộc, quyền: `05_data_dictionary.md` (sinh từ catalog của BE). Không thiết kế lại các bảng này; chỉ sửa theo §3.

| Miền | Bảng |
|---|---|
| Danh tính, phiên | `app_private.auth_principals`, `auth_session_registry`, `auth_challenges`, `auth_mfa_enrollments`, `auth_login_identifiers`, `password_lock_state`, `auth_rate_buckets`, `password_reset_requests` |
| Tài khoản | `public.managers`, `talent_applications`, `talents`, `talent_manager_assignments`, `talent_status_events` |
| Nhật ký | `public.activity_logs`, `manager_view_logs` |
| Thông báo đẩy | `public.push_subscriptions` |
| Chạy nền | `app_private.domain_operations`, `outbox_events`, `email_deliveries` |

Quy tắc email dùng chung (một manager + một tài khoản văn phòng): QUY_TAC §11.

## 3. Thay đổi trên bảng đã có

| # | Bảng | Thay đổi | Lý do / nguồn | Khi nào |
|---|---|---|---|---|
| C-1 | `talents` | Thêm `code text NOT NULL UNIQUE CHECK (code ~ '^E[0-9]{4,}$')`, do trigger `BEFORE INSERT` cấp từ `app_private.talent_code_counters` (§4.1); điền cho dòng cũ theo `created_at` | US-07 R-1, G-1 (S2-DEXXA); OI-209 (2) | S2 |
| C-2 | `talents` | Thêm `is_posting_stopped boolean NOT NULL DEFAULT false`. Người và thời điểm dừng/mở ghi ở `activity_logs` | US-07 R-2, US-12 BR-07 (S2-DEXXA); OBJ-19 | S2 |
| C-3 | `talents` | CHECK `account_type = 'office' OR birth_date IS NOT NULL`; CHECK `btrim(display_name) <> ''` (cả `managers`, `talent_applications`) | Hiện chưa có CHECK, dữ liệu thiếu vẫn ghi được | S2 (task siết ràng buộc) |
| C-4 | `talent_manager_assignments` | **Bỏ** hai constraint trigger "talent luôn có người phụ trách" (`trg_talents_require_assignment`, `trg_assignments_require_assignment`) và hàm `require_current_assignment`. Giữ partial UNIQUE "tối đa một dòng hiện hành". 担当なし (không phụ trách) = không có dòng hiện hành | US-12 BR-US12-06, OI-238 (DECIDED) cho chọn「担当なし」; trigger hiện tại sẽ chặn. Cần Tech Lead xác nhận lại FD-DATA-008 ("đúng một") và luồng vô hiệu manager (có được để talent về 担当なし không) | S2, trước US-12 |
| C-5 | `talent_applications` | Bỏ ghi `guardian_consent` ở code, rồi `DROP COLUMN guardian_consent` | Q&A No.136; BA US-04 07/12; [KS] G18:H18 | Ngay |
| C-6 | `activity_logs` | Thêm `result text CHECK (result IN ('succeeded','failed'))` cho phép NULL; index (`target_type`, `target_id`, `created_at`) để đọc lịch sử thiết lập theo talent (US-12 BR-10) | Nhật ký cần kết quả thao tác (QUY_TAC §5); US-12 | S2 |
| C-7 | `domain_operations`, `outbox_events`, `email_deliveries` | CHECK danh sách cho `operation_type`, `event_type`, `template_code`; mỗi loại mới thêm vào CHECK trong migration của Story đó. `attempts >= 0` | QUY_TAC §3 | S2 (task siết ràng buộc) |
| C-8 | `outbox_events` | Thêm `generation integer NOT NULL DEFAULT 1 CHECK (generation > 0)` và UNIQUE (`operation_id`, `generation`, `event_type`) | QUY_TAC §10 mục 7; gửi lại theo từng SNS | S5 |
| C-9 | `domain_operations` | Thêm `actor_kind`, `actor_id` (người ra lệnh, giống `activity_logs`) và `talent_id` cho phép NULL, FK `talents` | Tra lệnh theo talent; lệnh qua AI (QUY_TAC §6 mục 9) | S3 |
| C-10 | `auth_challenges`, `auth_mfa_enrollments`, `auth_session_registry`, `push_subscriptions` | UNIQUE `provider_challenge_id`, UNIQUE `factor_id`; CHECK 3 cột MFA cùng có/cùng trống; CHECK `endpoint LIKE 'https://%'` | Bảng xác thực thiếu ràng buộc duy nhất và ràng buộc cùng có/cùng trống | Ưu tiên thấp |
| C-11 | `talents` | Thêm `posting_service_profile_ref text UNIQUE`, `posting_service_registered_at timestamptz` (cùng có/cùng trống) | INT-01; Upload-Post một profile mỗi talent | S5 |
| C-12 | `talents` | Thêm `post_confirmation_mode text NOT NULL DEFAULT 'confirm' CHECK (… IN ('confirm','no_confirm'))` — 投稿の前に確認 / 確認しないで投稿, áp cho cả bài hằng ngày và đăng tự động | F-CR14 (**CR**); STATE.POST.21 | Khi F-CR14 được xếp Sprint |
| C-13 | `talents` | Thêm `data_purged_at timestamptz` (xóa dữ liệu 6 tháng sau 利用終了) | §10 | Chưa xếp |

## 4. Sprint 2

### 4.1. `app_private.talent_code_counters` — S2-DEXXA

Bộ đếm cấp mã E0001… cho `talents.code` (US-07 R-1).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | smallint | Không | PK, CHECK `id = 1` | Một dòng |
| `last_value` | integer | Không | CHECK ≥ 0 | Số đã cấp gần nhất |

Trigger `BEFORE INSERT ON talents` đọc dòng này với `FOR UPDATE` rồi tăng. Giao dịch hủy thì không để lại lỗ. Runtime: SELECT, UPDATE (không `SECURITY DEFINER`).

### 4.2. `public.categories` — S2-DEXXA

カテゴリー (nhóm) chung cho mọi manager (US-13).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `name` | text | Không | CHECK `btrim(name) <> ''` và `char_length(name) <= PARAM.US13.NAME_MAX_CHARS` | Tên |
| `color` | text | Không | CHECK `color ~ '^#[0-9A-Fa-f]{6}$'` | Màu (một trong bảng màu PARAM) |
| `sort_order` | integer | Không | CHECK ≥ 0 | Thứ tự hiển thị (SCR-M13, tab SCR-M06, popup SCR-M10) |
| +chuẩn | | | | |

- Xóa được cả khi đang gắn (OI-215): trong một giao dịch xóa các dòng `talent_category_memberships` của nó rồi xóa `categories`, và ghi `activity_logs` cho từng talent bị gỡ (lịch sử US-12). Đây là xóa thật, không xóa mềm.
- Đổi thứ tự: cập nhật `sort_order` của mọi dòng trong một giao dịch, khóa các dòng theo `id` tăng dần.
- Runtime: SELECT, INSERT, UPDATE, DELETE.

### 4.3. `public.talent_category_memberships` — S2-DEXXA

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `talent_id` | uuid | Không | PK (`talent_id`, `category_id`); FK `talents` | |
| `category_id` | uuid | Không | FK `categories`; index | |
| `created_by_manager_id` | uuid | Không | FK `managers` | Người gắn |
| `created_at` | timestamptz | Không | DEFAULT now() | |

Gỡ = DELETE dòng (lịch sử ở `activity_logs`). Runtime: SELECT, INSERT, DELETE.

### 4.4. `public.talent_profiles` — ĐÍCH (S2, US-09)

Thông tin talent cho AIコーチ (SCR-M21). Lưu trong DB, không dùng OneDrive (OI-203).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `talent_id` | uuid | Không | PK; FK `talents` | Một dòng mỗi talent hoặc tài khoản văn phòng |
| `profile` | text | Không | DEFAULT `''`; CHECK `char_length <= 10000` | プロフィール |
| `direction` | text | Không | như trên | 方向性 |
| `hobbies_skills` | text | Không | như trên | 趣味・特技 |
| `future_goals` | text | Không | như trên | 将来の目標 |
| `tone` | text | Không | như trên | 口調（文体） |
| `first_saved_at` | timestamptz | Không | | Lần「保存する」đầu tiên. Đây là mốc AIコーチ bắt đầu đưa 投稿案 (OI-214); không đổi về sau |
| `updated_by_manager_id` | uuid | Không | FK `managers` | Người lưu gần nhất |
| +chuẩn | | | | `version` dùng cho xung đột hai manager (BR-US09-09 → 409) |

- Dòng được tạo ở lần lưu đầu tiên; chưa có dòng = chưa nhập.
- 10.000 là PARAM.US09.FIELD_MAX_CHARS (ASSUMED). Đổi giá trị thì đổi CHECK bằng migration.
- Đây là nguồn mà AI đọc (F-2-1), thay `talent_profiles.profile jsonb` của DB demo: 5 trường cố định nên dùng 5 cột.

### 4.5. `public.talent_profile_revisions` — ĐÍCH (S2, US-09) · +log

Lịch sử thay đổi (BR-US09-04). Chỉ ghi khi ít nhất một ô khác bản trước.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `talent_id` | uuid | Không | FK `talent_profiles(talent_id)` | |
| `profile_version` | bigint | Không | UNIQUE (`talent_id`, `profile_version`) | `version` của `talent_profiles` sau lần lưu |
| `changed_fields` | text[] | Không | CHECK không rỗng và `<@ ARRAY['profile','direction','hobbies_skills','future_goals','tone']` | Ô đã đổi, để hiện「<tên ô>を変更」 |
| `profile`, `direction`, `hobbies_skills`, `future_goals`, `tone` | text | Không | | Nội dung sau lần lưu (để xem lại, quay về) |
| `manager_id` | uuid | Không | FK `managers` | Người lưu |

### 4.6. `public.follower_goals` — ĐÍCH (S2, US-12)

Mục tiêu follower theo từng SNS (F-2-4, OBJ-13).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `talent_id` | uuid | Không | FK `talents`; UNIQUE (`talent_id`, `platform`) | |
| `platform` | text | Không | CHECK `IN ('instagram','tiktok','youtube')` | |
| `target_count` | integer | Không | CHECK `BETWEEN 1 AND 100000000` (PARAM.US12.GOAL_MAX) | |
| `deadline_on` | date | Có | | Hạn (ngày Nhật); NULL = không hạn |
| `updated_by_manager_id` | uuid | Không | FK `managers` | |
| +chuẩn | | | | |

- Chưa có dòng = mục tiêu mặc định 10.000 (PARAM, [YK2]). BE đọc bằng `COALESCE`, không ghi sẵn dòng mặc định.
- Lưu cả khối 3 SNS trong một giao dịch (BR-US12-03). Xung đột hai manager dùng `version` của các dòng có sẵn: nếu một dòng đã đổi → 409. Mỗi thay đổi ghi `activity_logs` (lịch sử US-12).

### 4.7. Lịch sử thiết lập talent (US-12 BR-10) — không tạo bảng mới

- Trạng thái lấy từ `talent_status_events`.
- Người phụ trách lấy từ `talent_manager_assignments` (cả dòng đã kết thúc).
- Dừng đăng, gắn/gỡ カテゴリー, mục tiêu: ghi `activity_logs`. Quy ước: `target_type = 'talent'`, `target_id = talents.id`, `action` ∈ `talent.posting_stop`, `talent.posting_resume`, `talent.category_attach`, `talent.category_detach`, `talent.goal_update`, `metadata` = trước/sau.

Màn đọc hợp ba nguồn theo thời gian. Đây là lựa chọn ít bảng nhất. Nếu cần phân trang lớn thì mới gộp thành một bảng sự kiện.

### 4.8. Bảng dữ liệu mẫu — S2-DEXXA, tạm thời

`talent_sns_samples`, `talent_activity_samples` (US-07 R-2, ngoại lệ G-2 của QUY_TAC). Khi S5/S6 có `social_accounts`, `follower_snapshots`, `posts` thật thì chuyển màn sang bảng thật rồi DROP hai bảng này.

**Khuyến nghị cho US-10/US-11/US-12** (bài đăng mẫu, hội thoại mẫu, mức dùng theo tháng): nạp dữ liệu mẫu vào **bảng thật** của §5–§6 (`coach_messages`, `posts`…) tạo sớm với đúng thiết kế ở đây, thay vì thêm bảng mẫu mới. Như vậy S3/S4 không phải đổi nguồn đọc. Chỉ dùng bảng mẫu riêng cho số liệu chưa có thiết kế ổn định (mức dùng theo tháng, OI-229).

## 5. Sprint 3 — AIコーチ

Kiến trúc AI chưa thống nhất: Dexxa INT-02 ghi OpenAI API; repo này đề xuất AI Core v2 chạy Codex app-server, không có API key, chờ khách đồng ý. Các bảng dưới **không phụ thuộc** cách gọi model. Trạng thái riêng của runtime (thread, session của SDK) không lưu ở đây, hoặc lưu ở cột `provider_state` của `ai_runs`.

### 5.1. `public.coach_messages` — ĐÍCH · +log

Tin giữa talent và AIコーチ (OBJ-10). Màn SCR-M09 (US-11) và app talent đọc bảng này.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `talent_id` | uuid | Không | FK `talents`; index (`talent_id`, `created_at`, `id`) | |
| `sender` | text | Không | CHECK `IN ('talent','coach')` | |
| `trigger` | text | Không | CHECK `IN ('chat','scheduled','reminder','review','system')` | Tin chat, tin nhắn theo giờ (朝/昼/夜), nhắc, tổng kết, hệ thống |
| `body` | text | Không | CHECK `char_length <= 10000` | Nội dung (giữ nguyên xuống dòng, emoji) |
| `ai_run_id` | uuid | Có | FK `ai_runs` | Lượt AI sinh ra tin (tin của coach) |

Thêm UNIQUE (`id`, `talent_id`) để làm FK kép chủ. Không sửa, không xóa: runtime chỉ SELECT/INSERT. Phân trang ngược theo (`created_at`, `id`) (BR-US11-03).

### 5.2. `public.coach_message_attachments` — ĐÍCH\*

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `message_id` | bigint | Không | PK (`message_id`, `position`); FK kép chủ → `coach_messages` | |
| `talent_id` | uuid | Không | | |
| `media_asset_id` | uuid | Không | FK kép chủ → `media_assets` | Ảnh hoặc file (PDF…) |
| `position` | smallint | Không | CHECK ≥ 1 | |

Chờ: loại file được gửi và giới hạn (OI-237, P-04).

### 5.3. `app_private.ai_runs` — ĐÍCH

Một lượt AI: trả lời chat, tin theo giờ, đề xuất 3 chủ đề, viết bài, viết lại vì từ cấm, tổng kết. Gộp `agent_runs` và `ai_task_runs` của DB demo.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `talent_id` | uuid | Có | FK `talents` | NULL khi lượt không thuộc talent (trợ lý manager) |
| `kind` | text | Không | CHECK danh sách: `chat`, `scheduled_message`, `daily_themes`, `post_draft`, `ng_rewrite`, `review`, `manager_assistant` | |
| `operation_id` | uuid | Có | FK `domain_operations` | Lệnh sinh ra lượt chạy (idempotency) |
| `state` | text | Không | CHECK `IN ('pending','running','succeeded','failed','unknown')` | |
| `lease_token`, `lease_until` | uuid, timestamptz | Có | CHECK cùng có khi `running` | Worker giữ lượt |
| `prompt_version` | text | Không | | Phiên bản prompt trong code |
| `model` | text | Có | | |
| `context_manifest` | jsonb | Có | CHECK `jsonb_typeof = 'object'` | Danh sách nguồn ngữ cảnh đã dùng (ID + version), không chứa nội dung |
| `provider_state` | jsonb | Có | như trên | Trạng thái riêng của runtime (thread id…), không bí mật |
| `error_code` | text | Có | | |
| `finished_at` | timestamptz | Có | | |
| +chuẩn | | | | |

### 5.4. `public.ai_usage_events` — ĐÍCH · +log

Phí dùng AI theo talent và tháng (F-3-5, OBJ-15; không có trần, Q&A No.17).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `talent_id` | uuid | Có | FK `talents`; index (`talent_id`, `created_at`) | |
| `ai_run_id` | uuid | Có | FK `ai_runs` | |
| `model` | text | Không | | |
| `input_tokens`, `cached_input_tokens`, `output_tokens`, `reasoning_tokens` | integer | Không | DEFAULT 0, CHECK ≥ 0 | |
| `cost_amount` | numeric(20,8) | Có | CHECK ≥ 0 | NULL khi không tính được theo lượt (ví dụ dùng gói ChatGPT) |
| `cost_currency` | char(3) | Có | CHECK cùng có/cùng trống với `cost_amount` | |
| `price_revision` | text | Có | | Bảng giá đã dùng để tính |

Chờ: OI-217 (SCR-M10 còn hiện phí AI không); kiến trúc AI (dòng đầu §5).

### 5.5. `public.ai_instructions` và `public.ai_instruction_revisions` — CR (F-2-5)

AIへの指示 (chỉ thị cho AI) theo 3 cấp và các tình huống (場面), có thử, lịch sử, quay về, bật/tắt.

`ai_instructions`:

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `scope` | text | Không | CHECK `IN ('global','category','talent')` | 全体 / カテゴリー / タレント; ưu tiên talent > category > global |
| `category_id` | uuid | Có | FK `categories` | Có khi và chỉ khi `scope = 'category'` (CHECK) |
| `talent_id` | uuid | Có | FK `talents` | Có khi và chỉ khi `scope = 'talent'` (CHECK) |
| `situation` | text | Không | CHECK danh sách 8 場面 theo M-15/M-16 bản 0.6 (mã chờ BA chốt) | |
| `body` | text | Không | CHECK `char_length <= PARAM` | |
| `is_enabled` | boolean | Không | DEFAULT true | |
| `updated_by_manager_id` | uuid | Không | FK `managers` | |
| +chuẩn | | | UNIQUE NULLS NOT DISTINCT (`scope`, `category_id`, `talent_id`, `situation`) | |

`ai_instruction_revisions` (+log): `instruction_id` (FK), `instruction_version` (UNIQUE cùng `instruction_id`), `body`, `is_enabled`, `manager_id`. Quay về bản cũ = ghi bản mới có nội dung cũ (không sửa lịch sử).

- Xóa カテゴリー đang có chỉ thị: FK RESTRICT chặn. Cần BA quyết: xóa luôn chỉ thị, hay chặn xóa.
- Khung giờ đăng, nhịp đề xuất, giờ nhắn nằm trong nội dung chỉ thị (Q&A No.56, [KS] 確認14/18), không có cột riêng.

### 5.6. MCP và lệnh qua AI — CR, chỉ khi khách duyệt MCP

| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `app_private.mcp_grants` | `id`, `manager_id` FK, `client_id`, `capabilities text[]`, `issued_at`, `expires_at`, `revoked_at` | Đọc lại mỗi lần gọi |
| `app_private.business_proposals` | `id`, `actor_kind`/`actor_id`, `channel` CHECK, `ai_run_id`, `command_type` CHECK, `target_type`, `target_id`, `base_version`, `patch jsonb` (schema theo `command_type`), `payload_hash`, `state` CHECK (`pending`/`confirmed`/`rejected`/`expired`), `decided_by_manager_id`, `decided_at`, `expires_at`, +chuẩn | AI chỉ đề xuất, manager xác nhận mới ghi (F-2-3 qua ChatGPT, F-2-6, QUY_TAC §6 mục 9). Thực thi trong một giao dịch, dùng `domain_operations` làm biên nhận |
| `app_private.db_read_logs` (+log) | `manager_id`, `ai_run_id`, `tool`, `sql_text`, `is_blocked`, `row_count` | Chỉ khi cho trợ lý đọc DB bằng SQL (V2-ADR-13, rủi ro R13) |

## 6. Sprint 4 — Tư liệu, bản nháp, từ cấm

### 6.1. `public.media_assets` — ĐÍCH\*

Ảnh, video, file của talent. File gốc ở bucket riêng tư của Supabase Storage, mỗi talent một thư mục (quyết định khách 02/12). Đọc bằng URL ký ngắn hạn.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | |
| `kind` | text | Không | CHECK `IN ('image','video','document')` | |
| `source` | text | Không | CHECK `IN ('upload','ai_video')` | |
| `uploaded_by_kind` | text | Không | CHECK `IN ('talent','manager','system')` | Manager gửi thay (F-CR06) |
| `uploaded_by_manager_id` | uuid | Có | FK `managers`; có khi và chỉ khi `uploaded_by_kind = 'manager'` | |
| `storage_path` | text | Không | UNIQUE; CHECK bắt đầu bằng `talents/<talent_id>/` | Khóa object trong bucket |
| `mime_type` | text | Không | | |
| `size_bytes` | bigint | Không | CHECK > 0 | |
| `width`, `height`, `duration_ms` | integer | Có | CHECK > 0 | |
| `state` | text | Không | CHECK `IN ('uploading','ready','failed')` | Tải lên dạng TUS cho video |
| +chuẩn | | | | |

Chờ: định dạng, dung lượng, số tư liệu mỗi bài (P-04); xóa tư liệu cũ, giữ sau 6 tháng (§10).

### 6.2. `public.theme_suggestions` — ĐÍCH

Mỗi lần đề xuất có 3 chủ đề (F-4-1, Q&A No.9). Nhịp đề xuất theo chỉ thị AI, không cố định mỗi ngày.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | |
| `batch_id` | uuid | Không | UNIQUE (`batch_id`, `position`) | Một lần đề xuất |
| `position` | smallint | Không | CHECK 1–3 | |
| `title` | text | Không | | Chủ đề |
| `ai_run_id` | uuid | Không | FK `ai_runs` | |
| `selected_at` | timestamptz | Có | | Talent chọn |
| `created_at` | timestamptz | Không | | |

### 6.3. `public.posts` — ĐÍCH\*

Bài đăng (OBJ-03, OBJ-04), một dòng từ 投稿案 tới khi kết thúc.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | Gồm tài khoản văn phòng (F-9-1P) |
| `origin` | text | Không | CHECK `IN ('daily','auto_period')` | Bài hằng ngày hay đăng tự động |
| `auto_post_period_id` | uuid | Có | FK kép chủ → `auto_post_periods`; có khi và chỉ khi `origin = 'auto_period'` | |
| `theme_suggestion_id` | uuid | Có | FK kép chủ → `theme_suggestions` | |
| `content_type` | text | Không | CHECK `IN ('photo','video')` | |
| `status` | text | Không | CHECK `IN ('draft','awaiting_approval','returned','expired','scheduled','on_hold','published','failed','not_posted','cancelled')` | 投稿案, 承認待ち, 差し戻し, 期限切れ, 予約済み, 停止中のため保留, 投稿済み, 失敗, 投稿しない, 取消済み |
| `current_revision_id` | bigint | Có | FK → `post_revisions` (DEFERRABLE, vì tham chiếu vòng, QUY_TAC §10 mục 5) | Bản nội dung đang dùng |
| `is_approval_requested` | boolean | Không | DEFAULT false | Talent tick 承認の依頼 (theo từng bài) |
| `scheduled_at` | timestamptz | Có | CHECK có khi `status IN ('scheduled','on_hold','awaiting_approval')` | Giờ đăng; AI chọn theo khung trong chỉ thị (Q&A No.56) |
| `adopted_at` | timestamptz | Có | | 採用 |
| `not_posted_reason` | text | Có | CHECK có khi và chỉ khi `not_posted`; danh sách `not_adopted`, `no_media`, `stopped`, `payment_waiting` | STATE.POST.25/27/28/29 |
| `cancelled_at`, `cancelled_by_kind`, `cancelled_by_id` | | Có | CHECK có khi và chỉ khi `cancelled` | Manager/talent hủy lịch |
| `replaced_by_post_id` | uuid | Có | FK `posts` | Hủy lịch: dòng cũ thành `cancelled` (giữ dòng 取消済み, OI-228), sinh bài `draft` mới để talent 採用 lại |
| +chuẩn | | | | |

- Đường chuyển trạng thái theo STATE.POST.01–33 (domain-states.md); kiểm ở service bằng bảng cho phép, cập nhật kèm `WHERE status = :from AND version = :v`.
- Không có `rewrite_count` (AI viết lại không giới hạn, P-13). Index: (`talent_id`, `created_at`), partial (`scheduled_at`) `WHERE status = 'scheduled'`.
- Chờ: 差し戻し và nộp lại là CR (STATE.POST.07/20, Q&A No.58); talent tự hủy là CR (F-CR15); OI-228 khách chưa xác nhận dòng 取消済み.

### 6.4. `public.post_revisions` — ĐÍCH · +log

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `post_id` | uuid | Không | FK kép chủ → `posts`; UNIQUE (`post_id`, `revision_no`) | |
| `talent_id` | uuid | Không | | |
| `revision_no` | integer | Không | CHECK ≥ 1 | |
| `author` | text | Không | CHECK `IN ('ai','talent','ai_ng_rewrite')` | AI viết, talent tự sửa (F-CR05), AI viết lại vì từ cấm |
| `caption` | text | Không | | |
| `hashtags` | text[] | Không | DEFAULT `'{}'` | |
| `shot_guide` | text | Có | | Hướng dẫn chụp |
| `video_script` | text | Có | | Kịch bản (bài video) |
| `ai_run_id` | uuid | Có | FK `ai_runs`; có khi `author <> 'talent'` | |

### 6.5. `public.post_media` — ĐÍCH

`post_id`, `talent_id`, `media_asset_id` (FK kép chủ tới `posts` và `media_assets`), `position smallint`. PK (`post_id`, `media_asset_id`), UNIQUE (`post_id`, `position`). Không có ảnh/video thì không 採用 được (STATE.POST.03).

### 6.6. `public.ng_words` và `public.post_ng_checks` — ĐÍCH

`ng_words`: `id`, `word text` (UNIQUE `lower(btrim(word))`), `created_by_manager_id`, +chuẩn. Danh sách chung (OBJ-12).

`post_ng_checks` (+log), mỗi lần AI kiểm một bản nội dung:

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `post_revision_id` | bigint | Không | FK `post_revisions` | Bản được kiểm |
| `talent_id` | uuid | Không | | |
| `ng_list_hash` | char(64) | Không | | Băm danh sách từ cấm lúc kiểm: đổi danh sách chỉ áp cho lần kiểm sau (Q&A No.96) |
| `result` | text | Không | CHECK `IN ('pass','hit')` | |
| `rewritten_revision_id` | bigint | Có | FK `post_revisions` | Bản AI viết lại khi `hit` (không báo manager, Q&A No.71) |
| `ai_run_id` | uuid | Không | FK `ai_runs` | |

## 7. Sprint 5 — SNS, Upload-Post, duyệt

### 7.1. `public.social_accounts` — ĐÍCH

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | |
| `platform` | text | Không | CHECK `IN ('instagram','tiktok','youtube')` | |
| `status` | text | Không | CHECK `IN ('connected','lost','disconnected')` | 接続済み / 接続切れ / đã gỡ |
| `external_account_ref` | text | Có | | Tài khoản phía SNS (qua Upload-Post) |
| `connected_at`, `lost_at`, `disconnected_at`, `last_checked_at` | timestamptz | Có | | |
| +chuẩn | | | Partial UNIQUE (`talent_id`, `platform`) `WHERE status <> 'disconnected'` | Một tài khoản mỗi SNS ([KS] 確認10) |

Gỡ khi còn bài 予約済み trên SNS đó thì chặn (Q&A No.95), kiểm ở service.

### 7.2. `public.post_deliveries` — ĐÍCH

Kết quả theo từng SNS. Đăng lại chỉ các SNS bị lỗi.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `post_id` | uuid | Không | FK kép chủ → `posts` | |
| `talent_id` | uuid | Không | | |
| `social_account_id` | uuid | Không | FK kép chủ → `social_accounts` | |
| `platform` | text | Không | CHECK 3 SNS; UNIQUE (`post_id`, `platform`, `attempt_no`) | |
| `attempt_no` | integer | Không | CHECK ≥ 1 | Lần đặt lịch thứ mấy (投稿し直す/予約し直す, Q&A No.59) |
| `operation_id` | uuid | Không | FK `domain_operations` | Khóa idempotency gửi Upload-Post |
| `state` | text | Không | CHECK `IN ('pending','submitted','published','failed','cancel_requested','cancelled','unknown')` | `unknown` thì đối soát, không gửi lại mù (QUY_TAC §6) |
| `provider_job_ref` | text | Có | | ID lịch phía Upload-Post |
| `external_post_ref` | text | Có | | ID bài trên SNS |
| `scheduled_at` | timestamptz | Không | | |
| `published_at` | timestamptz | Có | | |
| `failure_code` | text | Có | | |
| +chuẩn | | | | |

### 7.3. `public.post_reviews` — ĐÍCH\* · +log

Lịch sử duyệt (F-7-7). Yêu cầu tới manager phụ trách; 担当なし thì gửi mọi manager (BR-US12-06).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `post_id` | uuid | Không | FK kép chủ → `posts`; index | |
| `talent_id` | uuid | Không | | |
| `post_revision_id` | bigint | Không | FK `post_revisions` | Bản đã duyệt |
| `decision` | text | Không | CHECK `IN ('approved','returned')` | |
| `reason` | text | Có | CHECK có khi và chỉ khi `returned` | |
| `manager_id` | uuid | Không | FK `managers` | Người đầu tiên thao tác thắng (khóa `posts.version`) |

Chờ: `returned` là CR (F-CR04).

### 7.4. `app_private.provider_callbacks` — ĐÍCH

Hộp nhận webhook có chữ ký (Upload-Post, sau này fal.ai, thanh toán).

| Cột | Kiểu | Null | Ràng buộc |
|---|---|---|---|
| `id` | uuid | Không | PK |
| `provider` | text | Không | CHECK danh sách |
| `provider_event_id` | text | Không | UNIQUE (`provider`, `provider_event_id`) |
| `payload` | jsonb | Không | Không bí mật |
| `received_at` | timestamptz | Không | |
| `processed_at` | timestamptz | Có | |
| `error_code` | text | Có | |

## 8. Sprint 6 — Số liệu, đăng tự động

### 8.1. `public.follower_snapshots` — ĐÍCH · +log

`social_account_id` + `talent_id` (FK kép chủ), `captured_on date` (ngày Nhật), `follower_count integer CHECK ≥ 0`. UNIQUE (`social_account_id`, `captured_on`). Gắn với tài khoản SNS, không gắn thẳng talent (D-14).

### 8.2. `public.post_metric_snapshots` — ĐÍCH · +log

`post_delivery_id` + `talent_id` (FK kép chủ), `captured_on`, `views`, `likes`, `comments`, `saves`, `shares` (integer, cho phép NULL: chỉ có mục dịch vụ trả về, OBJ-14). UNIQUE (`post_delivery_id`, `captured_on`). Tab「推移」(F-CR20) đọc hai bảng này.

### 8.3. `public.goal_achievements` — ĐÍCH · +log

`talent_id`, `platform`, `target_count`, `follower_snapshot_id` (FK), `achieved_at`. UNIQUE (`talent_id`, `platform`, `target_count`): một mục tiêu báo một lần.

### 8.4. `public.auto_post_periods` và `public.auto_post_period_media` — CR (F-4-5, F-CR14)

`auto_post_periods`:

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | |
| `theme` | text | Không | | Chủ đề (đổi được giữa kỳ qua hội thoại) |
| `starts_on`, `ends_on` | date | Không | CHECK `ends_on >= starts_on` | |
| `state` | text | Không | CHECK `IN ('scheduled','running','ended')` | |
| `ended_reason` | text | Có | CHECK có khi và chỉ khi `ended`: `period_end`, `stopped_by_talent` | |
| +chuẩn | | | | |

`auto_post_period_media`: `period_id` + `talent_id` (FK kép chủ), `media_asset_id` (FK kép chủ), `used_by_post_id` (cho phép NULL). PK (`period_id`, `media_asset_id`): không dùng một ảnh hai lần trong kỳ (BR-07).

Chờ: có cho hai kỳ chồng nhau không (STATE.AUTOPERIOD.04/07 OPEN, Q&A No.70). Nếu không cho thì thêm partial UNIQUE (`talent_id`) `WHERE state <> 'ended'`.

## 9. Sprint 7 — Video, thanh toán, thông báo, cài đặt chung

### 9.1. `public.video_generations` và `public.video_generation_inputs` — ĐÍCH\*

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | |
| `requested_by_kind` | text | Không | CHECK `IN ('talent','manager')` | |
| `requested_by_manager_id` | uuid | Có | FK `managers` | |
| `plan` | jsonb | Không | CHECK `jsonb_typeof = 'object'`; schema có `schema_version` | 動画の案: tiêu đề, chuyển động từng cảnh |
| `status` | text | Không | CHECK `IN ('generating','awaiting_review','adopted','discarded','failed')` | 作成中, 確認待ち, 採用済み, 不採用, 失敗 |
| `unit_price` | bigint | Không | CHECK ≥ 0 | Giá lúc 依頼 (đơn vị nhỏ nhất) |
| `currency` | char(3) | Không | | |
| `is_billable` | boolean | Không | | Lỗi thì không tính (Q&A No.62); tài khoản văn phòng không thu qua app |
| `remade_from_id` | uuid | Có | FK `video_generations` | 作り直す |
| `operation_id` | uuid | Không | FK `domain_operations` | Idempotency với fal.ai |
| `provider_job_ref`, `failure_code` | text | Có | | |
| `result_media_asset_id` | uuid | Có | FK kép chủ → `media_assets`; UNIQUE | |
| `completed_at` | timestamptz | Có | | |
| +chuẩn | | | | |

`video_generation_inputs`: `video_generation_id`, `talent_id`, `media_asset_id` (FK kép chủ), `position`; PK (`video_generation_id`, `media_asset_id`).

Chờ: độ dài, chất lượng (確認61), đơn giá (Q&A No.3/5/50), nhãn AI (F-5-5).

### 9.2. Thanh toán — ĐÍCH\*

| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `public.billing_accounts` | `talent_id` (PK, FK), `provider` CHECK, `provider_customer_ref` UNIQUE, `method_status` CHECK (`unregistered`/`registered`/`failed`), `registered_at`, `cycle_anchor_on date` (chu kỳ từ ngày đăng ký, [KS]), `billing_stopped_at`, +chuẩn | Không lưu số thẻ. Tài khoản văn phòng không có dòng. STATE.BILL.* |
| `public.billing_charges` | `id`, `talent_id`, `cycle_start_on`, `cycle_end_on`, `kind` CHECK (`monthly_fee`/`video`), `video_generation_id` (FK, có khi và chỉ khi `video`), `amount bigint`, `currency`, `status` CHECK (`pending`/`charged`/`failed`/`waived`), +chuẩn; UNIQUE NULLS NOT DISTINCT (`talent_id`, `cycle_start_on`, `kind`, `video_generation_id`) | Phí tháng không 日割り (tính theo ngày); phí cuối thu ở kỳ kế tiếp (BR-BILL-19) |
| `public.payment_attempts` (+log) | `charge_id` (FK), `operation_id`, `result` CHECK, `provider_payment_ref`, `failure_code` | Thu lại thất bại → `talents.status = 'payment_waiting'` |

Chờ: nhà cung cấp (GMO hay Square, OI-97); giá; có lưu lịch sử thu không (Q&A No.98).

### 9.3. `public.notifications` và `app_private.push_deliveries` — ĐÍCH\*

Một bảng cho thông báo của cả talent và manager (OBJ-08, phụ lục B).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `recipient_kind` | text | Không | CHECK `IN ('talent','manager')` | |
| `recipient_talent_id` | uuid | Có | FK `talents`; có khi và chỉ khi `talent` | |
| `recipient_manager_id` | uuid | Có | FK `managers`; có khi và chỉ khi `manager` | Gửi theo người phụ trách; 担当なし thì một dòng cho mỗi manager đang dùng được |
| `subject_talent_id` | uuid | Có | FK `talents` | Talent liên quan |
| `kind` | text | Không | CHECK danh mục phụ lục B | |
| `subject_type`, `subject_id` | text | Có | | Bài, đơn, video… |
| `title`, `body` | text | Không | | Câu chữ do アデッソ cấp |
| `target_path` | text | Có | | Màn mở khi bấm |
| `event_key` | text | Không | UNIQUE (`event_key`, `recipient_kind`, `recipient_talent_id`, `recipient_manager_id`) NULLS NOT DISTINCT | Chống tạo trùng |
| `read_at` | timestamptz | Có | | |
| `handled_at`, `handled_by_manager_id` | | Có | | 対応済み (STATE.NTF) |
| `created_at` | timestamptz | Không | | |

`push_deliveries`: `notification_id`, `subscription_id`, `state` CHECK (`pending`/`sent`/`gone`/`failed`), `attempts` (0–3), `last_error_code`; UNIQUE (`notification_id`, `subscription_id`). Email cho manager dùng `email_deliveries` đã có.

Chờ: email cho manager vượt báo giá (OI-105); đã đọc và đã xử lý (Q&A No.97).

### 9.4. `public.system_settings` — CR (F-7-9)

Một dòng (`id smallint PK CHECK (id = 1)`):
- `morning_time`, `noon_time`, `evening_time` (`time`, mặc định 08:00/12:00/20:00, Q&A No.73);
- `media_reminder_hours_before` (2), `coach_no_post_days` (3), `manager_no_post_days` (7), `weekly_review_weekday` (1 = thứ Hai);
- `video_price_estimate` (`bigint`) + `currency`;
- `updated_by_manager_id`, +chuẩn.

Giá thật lúc 依頼 chụp vào `video_generations.unit_price`, không tính lại theo cài đặt hiện tại.

## 10. Chưa xếp Sprint

| Bảng / cột | Nội dung | Chờ |
|---|---|---|
| `public.talent_memories` | Điều AI học được theo talent (F-3-2), có nguồn (`coach_message_id` / `post_id`), `body`, `is_active`, ghi qua lệnh của BE | F-3-2 chưa xếp |
| `public.challenges`, `public.challenge_events` | チャレンジ (F-3-11, OBJ-21): một thử thách đang chạy mỗi talent (partial UNIQUE), mục tiêu đếm bằng số, hạn, sự kiện tiến độ có khóa chống cộng trùng | CR |
| `talents.data_purged_at` | Job xóa dữ liệu nghiệp vụ 6 tháng sau 利用終了 (thời điểm lấy từ `talent_status_events`). Giữ `auth.users`, `auth_principals`, `auth_login_identifiers`, dòng `talents` để chặn đăng ký lại (FD-DATA-005) | Phạm vi xóa (Q&A No.69/94/98); FK RESTRICT đòi xóa theo thứ tự con → cha |

## 11. Cách Dexxa dùng tài liệu này và khi nào được làm khác

Tài liệu này là **thiết kế gốc**, không phải bản phải chép từng chữ. Dexxa được làm khác khi gặp tình huống thực tế, theo ba mức:

| Mức | Ví dụ | Cách làm |
|---|---|---|
| **A. Tự quyết, chỉ ghi lại** | Đổi tên cột; thêm cột, index, CHECK; đổi độ dài, giới hạn theo PARAM đã chốt; tách thêm bảng phụ không đổi nghĩa | Ghi vào mục "Khác với 12" của Story Technical Design |
| **B. Tech Lead duyệt trước khi viết migration** | Bỏ hoặc gộp bảng; đổi danh sách trạng thái; đổi quan hệ, khóa duy nhất, FK; chọn khác ở bảng ĐÍCH\* hoặc CR; cách lưu lịch sử khác §4.7 | Ghi lý do và phương án trong Story Technical Design; Tech Lead duyệt trên Dona |
| **C. Không được làm khác** nếu chưa có quyết định của khách hoặc PM | Trái quy tắc "Phải/Không" của QUY_TAC (RLS, quyền, FK kép chủ, không xóa mềm, không float cho tiền, không bí mật trong DB, operation + outbox); trái quyết định của khách đã ghi ở đây (ví dụ một tài khoản mỗi SNS, kết quả theo từng SNS, giá video chụp lúc 依頼) | Hỏi qua Dona (`[BA Gate] Q&A:`), chờ trả lời |

Việc cụ thể:

1. Mỗi Story có DB: dẫn chiếu "theo 12 §x" trong Story Technical Design, kèm mục **"Khác với 12"** (liệt kê từng điểm, mức A/B, lý do; không có thì ghi "Không").
2. Trước S2/US-12: làm C-4 (bỏ trigger bắt buộc người phụ trách). Nếu không, chọn「担当なし」sẽ lỗi khi commit.
3. Task siết ràng buộc Sprint 1: C-3, C-5, C-6, C-7 (một migration chỉ thêm ràng buộc, kiểm dữ liệu dev trước).
4. Sau mỗi migration merge: báo trên Dona (số PR, migration, danh sách "Khác với 12"). Phía tài liệu sinh lại `05_data_dictionary.md` từ DB thật, sửa tài liệu này theo điểm đã duyệt, đổi nhãn bảng sang **CÓ**, rồi gửi lại bản mới.
5. Thấy tài liệu này sai hoặc thiếu so với BA Spec hay quyết định mới: báo trên Dona, không tự sửa tài liệu này.
