# 12. Schema hoàn chỉnh của AI育成OS — tài liệu để Dexxa thiết kế migration

> **Phiên bản 08/12/2026.** Gốc: DB thật ở repo `ai-talent-os-be` commit `6c84a27` (10 migration, 19 bảng; đã đối chiếu migration thứ 10 với `05_data_dictionary.md` ngày 08/12). Nghiệp vụ lấy từ `ai-talent-os-docs` (`requirements/model/` commit `ef44b53`, BA Spec US-01…US-14) và Q&A表 bản 08/12. Tài liệu này thay mọi bản đề xuất schema cũ.
>
> **Bổ sung 14/12/2026** (hội thoại có thẻ theo bản mẫu SP3, `agent_spec/ai-core-v2` V2-ADR-20; người dùng chốt): cột `coach_messages.ui_blocks` (§5.1); `theme_suggestions.deselected_at` để chọn lại chủ đề (§6.2); `video_generations` thêm trạng thái `planned`, `superseded` và cột `theme_suggestion_id`, `post_id`, `ai_run_id`, `consent_message_id` (§9.1); `auto_post_periods.state = 'draft'` cho chủ đề bàn trong hội thoại trước khi bắt đầu kỳ (§8.4); `business_proposals.command_type` thêm `office_post.create` (§5.4) và bảng mới `manager_ai_message_attachments` (§5.1d) cho bài của 事務所アカウント tạo qua M-17 ([v0.6] 15-6). `coach_messages` đã có trong repo BE (kiểm migration mới nhất `20261210020000_follower_goals_write`): `ui_blocks` là ALTER vào bảng chính, người dùng chốt 14/12/2026; `theme_suggestions`, `video_generations` chưa có trong DB thật. **Lưu ý:** repo BE nay có 32 model Prisma (không còn 19); các bảng tạo sau 08/12 như `coach_messages`, `coach_message_attachments`, `media_assets`, `posts`, `post_revisions`, `post_deliveries`, `post_metric_snapshots` vẫn mang nhãn ĐÍCH ở đây và **chưa được đối chiếu cột** (ví dụ `posts` thật chưa có `theme_suggestion_id`, `auto_post_period_id`; `post_revisions` thật chưa có `ai_run_id`). Theo §0, migration đã chạy thắng tài liệu này.
>
> **Bổ sung 16/12/2026** (bộ chạy AI là **AI Core v1**: OpenAI API bằng khóa API của khách; người dùng chốt 16/12/2026 sau khi khách gửi khóa ngày 15/12/2026; thiết kế ở `agent_spec/ai-core/`). Repo BE đã tạo 28 bảng còn lại theo tài liệu này trong migration `20261214000000_complete_db_schema` (PR #40417, kiểm trên `main` commit `e83b204`), runtime chỉ SELECT; migration đó chưa có các bổ sung 14/12 (`ui_blocks`, `deselected_at`, trạng thái `planned`/`superseded` và 4 cột mới của `video_generations`). Sửa theo AI Core v1: chỉ mục run chat chỉ tính `pending` (§5.2); thêm `ai_runs.input`, `ai_runs.guides` (§5.2), `theme_suggestions.suggested_on`, `reason` (§6.2), 4 cột `ai_*` của `media_assets` (§6.1); `video_generations.operation_id` cho phép NULL không kèm CHECK, `consent_message_id` UNIQUE (§9.1); ảnh gốc video giữ ở `video_generation_inputs`, không dùng cột mảng (§9.1). Migration sửa tương ứng: `agent_spec/ai-core/DATABASE_DESIGN.md` §3 (đã thử trên Postgres 17 tạm với toàn bộ migration của `main`). Nhãn **ĐÍCH** của các bảng đã tạo chưa đổi sang **CÓ** vì `05_data_dictionary.md` chưa sinh lại.
>
> **Bổ sung 23/12/2026** (đăng bài qua Upload-Post): `social_accounts` thêm `handle`, `restriction_reason`, `restricted_until` (§7.1); `post_deliveries` thêm `first_sent_at`, `external_post_url` (§7.2). Hai bảng đã có trong DB thật nên đây là ALTER; migration đầy đủ, gồm cả mở quyền ghi, ở `agent_spec/upload-post-agent-spec/HUONG_DAN_TICH_HOP_VI.md` §4.2 (đã thử trên PostgreSQL 17 tạm, chưa có trong repo BE).

## 0. Cách dùng

**Nguồn của mỗi bảng:** chức năng phải có trong tài liệu của khách: báo giá, 要件定義書 (bản 0.3 ngày 24/11 hoặc 0.6 ngày 03/12, ghi "v0.3"/"v0.6" kèm số màn của bản đó), Q&A表 hoặc 確認シート [KS]. Chức năng có màn thì ghi thêm node Figma (file `qUCrpSP6DtIg2n2enTkYEB`), lấy theo bản đồ màn `ai-talent-os-docs/requirements/model/screens-flows.md` (đọc 08/12); mã màn dùng mã SCR của bản đồ này. Chức năng không có màn (MCP qua ChatGPT, xử lý nền, ghi phí) dựa vào báo giá, không cần Figma.

Chức năng còn là CR (CR_CANDIDATE trong `scope.md`) chỉ ở mức "thay đổi của khách" thì **không** thiết kế bảng; danh sách ở §12.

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

**Nhãn của từng bảng:**

| Nhãn | Nghĩa |
|---|---|
| **CÓ** | Đã có trong DB thật; chi tiết cột ở `05_data_dictionary.md` |
| **DEXXA** | Dexxa đã thiết kế trong Story Technical Design đã duyệt; tài liệu này theo |
| **ĐÍCH** | Có trong tài liệu khách, chưa có trong DB. Làm lúc nào, tách migration ra sao: Dexxa quyết |

Thuật ngữ: 投稿案 (bản nháp bài), 採用 (chọn dùng), 予約済み (đã đặt lịch), 承認待ち (chờ duyệt), 差し戻し (trả lại), 期限切れ (quá hạn duyệt), 停止中のため保留 (giữ vì đang dừng), 投稿しない (không đăng), 投稿済み (đã đăng), 失敗 (lỗi), 事務所アカウント (tài khoản văn phòng), 担当 (phụ trách).

## 1. Tổng quan theo nhóm chức năng

Tài liệu này là thiết kế tổng thể. Không quy định Sprint: Dexxa tự chia bảng vào Story và Sprint.

| Nhóm | Bảng | Chức năng (機能番号) |
|---|---|---|
| Đã có (CÓ) | 19 bảng (§2) | F-1-4…F-1-7, F-7-3, F-9-1 |
| Danh sách talent, カテゴリー, thông tin talent, mục tiêu | Sửa `talents`, `talent_manager_assignments`, `talent_applications`, `activity_logs` (§3); mới: `talent_code_counters`, `categories`, `talent_category_memberships`, `talent_profiles` (nội dung là file), `follower_goals` (§4) | F-7-1, F-7-8, F-2-3/CR19, F-2-4, F-7-5, F-7-6, F-1-6 |
| AIコーチ, chỉ thị AI, MCP (AI Core v1) | `coach_messages`, `coach_message_attachments`, `manager_ai_messages`, `ai_conversations`, `ai_runs`, `ai_usage_events`, `daily_news`, `ai_instructions` (nội dung là file), `mcp_grants`, `business_proposals`, `db_read_logs` (§5) | F-3-1, F-3-4, F-2-1, F-3-5, F-2-5, F-2-3, F-2-6 |
| Tư liệu, bản nháp, từ cấm | `media_assets`, `theme_suggestions`, `posts`, `post_revisions`, `post_media`, `ng_words`, `post_ng_checks` (§6) | F-4-1, F-4-2, F-4-4, F-6-3, F-6-4, F-6-6 |
| SNS, đăng bài, duyệt | `social_accounts`, `post_deliveries`, `post_reviews`, `provider_callbacks`; cột Upload-Post ở `talents` (§7) | F-8-2, F-8-3, F-7-7 |
| Số liệu, đăng tự động | `follower_snapshots`, `post_metric_snapshots`, `goal_achievements`, `auto_post_periods`, `auto_post_period_media`; `talents.post_confirmation_mode` (§8) | F-8-5, F-8-7, F-4-5 |
| Video, thanh toán, thông báo, cài đặt chung | `video_generations`, `video_generation_inputs`, `billing_accounts`, `billing_charges`, `payment_attempts`, `notifications`, `push_deliveries`, `system_settings` (§9) | F-5-1…F-5-5, F-1-1, F-6-1, F-7-4, F-7-9 |
| Khác | Xóa dữ liệu 6 tháng; ghi nhớ của AI (file) (§10) | F-3-2, F-7-3 (利用終了) |

Không tạo bảng sớm chỉ để làm đích cho FK: cột FK tới một bảng thêm trong migration tạo bảng đó.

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

| # | Bảng | Thay đổi | Nguồn (tài liệu khách / Figma) |
|---|---|---|---|
| C-1 | `talents` | Thêm `code text NOT NULL UNIQUE CHECK (code ~ '^E[0-9]{4,}$')`, do trigger `BEFORE INSERT` cấp từ `app_private.talent_code_counters` (§4.1); điền cho dòng cũ theo `created_at` | v0.6 2-4-1 (ID không hiện trên màn; bản này ghi「A0001」); Q&A表 No.148, họp 02/12: dạng「E0001」, chỉ hiện ở màn quản lý; PM xác nhận「E」(OI-213). Figma: cột ID ở SCR-M06 `24:858` (US-07 R-1, G-1). Thời điểm cấp, 事務所アカウント, dùng lại ID theo đề xuất A của No.148, mục 1–5 khách chưa trả lời |
| C-2 | `talents` | Thêm `is_posting_stopped boolean NOT NULL DEFAULT false`. Người và thời điểm dừng/mở ghi ở `activity_logs` | v0.3 M-11 (dừng đăng của talent); Q&A表 No.60; Figma SCR-M10 `25:1178` nút「このタレントの投稿を止める」 |
| C-3 | `talents` | CHECK `account_type = 'office' OR birth_date IS NOT NULL`; CHECK `btrim(display_name) <> ''` (cả `managers`, `talent_applications`) | Ngày sinh bắt buộc ở đơn (v0.3 T-01, Figma `47:2`); nhãn dưới 18 tuổi [KS] 確認2 |
| C-4 | `talent_manager_assignments` | **Bỏ** hai constraint trigger "talent luôn có người phụ trách" (`trg_talents_require_assignment`, `trg_assignments_require_assignment`) và hàm `require_current_assignment`. Giữ partial UNIQUE "tối đa một dòng hiện hành". 担当なし (không phụ trách) = không có dòng hiện hành | 「担当なし」do PM quyết nội bộ (OI-238, 07/12), **khách chưa xác nhận**, Figma frame `1076:18073` chưa có lựa chọn này. Tài liệu khách: Q&A表 No.88 (FCP 26/11) "担当は、タレントごとに1人のマネージャー"; No.88 ① và No.138: vô hiệu manager thì **phải** chuyển talent sang manager khác. Vì vậy: (1) chỉ bỏ trigger khi khách xác nhận 担当なし và Figma có lựa chọn này; (2) luồng vô hiệu manager vẫn bắt buộc chọn người phụ trách mới |
| C-5 | `talent_applications` | Bỏ ghi `guardian_consent` ở code, rồi `DROP COLUMN guardian_consent` | Q&A表 No.136; [KS] G18:H18 (không lưu đồng ý phụ huynh); BA US-04 07/12 |
| C-6 | `activity_logs` | Thêm `result text CHECK (result IN ('succeeded','failed'))` cho phép NULL; index (`target_type`, `target_id`, `created_at`) để đọc lịch sử thiết lập theo talent | [YK2] nhật ký có kết quả xử lý (QUY_TAC §5); v0.6 M-11 ❾ 変更の履歴 (lịch sử thay đổi thiết lập) |
| C-7 | `domain_operations`, `outbox_events`, `email_deliveries` | CHECK danh sách cho `operation_type`, `event_type`, `template_code`; mỗi loại mới thêm vào CHECK trong migration của Story đó. `attempts >= 0` | QUY_TAC §3 (kỹ thuật) |
| C-8 | `outbox_events` | Thêm `generation integer NOT NULL DEFAULT 1 CHECK (generation > 0)` và UNIQUE (`operation_id`, `generation`, `event_type`) | Đăng lại chỉ SNS lỗi: Q&A表 No.59, Figma SCR-T17 `54:427`「投稿し直す」; QUY_TAC §10 mục 7 |
| C-9 | `domain_operations` | Thêm `actor_kind`, `actor_id` (người ra lệnh, giống `activity_logs`) và `talent_id` cho phép NULL, FK `talents` | Tra lệnh theo talent (kỹ thuật, QUY_TAC §6) |
| C-10 | `auth_challenges`, `auth_mfa_enrollments`, `auth_session_registry`, `push_subscriptions` | UNIQUE `provider_challenge_id`, UNIQUE `factor_id`; CHECK 3 cột MFA cùng có/cùng trống; CHECK `endpoint LIKE 'https://%'` | Kỹ thuật: bảng xác thực thiếu ràng buộc |
| C-11 | `talents` | Thêm `posting_service_profile_ref text UNIQUE`, `posting_service_registered_at timestamptz` (cùng có/cùng trống) | Báo giá dòng 31 (Upload-Post một profile mỗi talent); Figma SCR-T07 `48:252` |
| C-12 | `talents` | Thêm `post_confirmation_mode text NOT NULL DEFAULT 'confirm' CHECK (… IN ('confirm','no_confirm'))` — 投稿の前に確認 / 確認しないで投稿, áp cho cả bài hằng ngày và đăng tự động | v0.3 T-08 ❺; Q&A表 No.71; [KS] (hai chế độ đăng do talent chọn, 17/11); Figma SCR-T08 `50:261` chữ「投稿の前の確認」 |
| C-14 | `domain_operations` | Thêm `result_ref jsonb NULL CHECK (result_ref IS NULL OR jsonb_typeof(result_ref) = 'object')`: chỉ ID và `version` của đối tượng kết quả, không có nội dung hay dữ liệu cá nhân. Gọi lặp cùng `operation_key` trả lại kết quả này | AI Core v2 (`agent_spec/ai-core-v2/LOP_KIEM_SOAT_GHI.md` §4), người dùng duyệt 13/12/2026 (kỹ thuật) |
| C-13 | `talents` | Thêm `data_purged_at timestamptz` (xóa dữ liệu 6 tháng sau 利用終了) | [KS] 確認55, 56; v0.6 保存期間 (giữ nửa năm rồi tự xóa); Figma SCR-M10 (đổi trạng thái) |

## 4. Danh sách talent, カテゴリー, thông tin talent, mục tiêu

### 4.1. `app_private.talent_code_counters` — DEXXA

Bộ đếm cấp mã E0001… cho `talents.code` (C-1).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | smallint | Không | PK, CHECK `id = 1` | Một dòng |
| `last_value` | integer | Không | CHECK ≥ 0 | Số đã cấp gần nhất |

Trigger `BEFORE INSERT ON talents` đọc dòng này với `FOR UPDATE` rồi tăng. Giao dịch hủy thì không để lại lỗ. Runtime: SELECT, UPDATE (không `SECURITY DEFINER`).

### 4.2. `public.categories` — DEXXA

カテゴリー (nhóm) chung cho mọi manager. Nguồn: v0.6 M-13; [KS] (CR-17 trong phạm vi, 17/11); Figma SCR-M13 `26:1345`.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `name` | text | Không | | Tên. Không rỗng, tối đa 30 ký tự (PARAM.US13.NAME_MAX_CHARS, OI-220): kiểm ở service của US-13, DB không CHECK (task #39717 §4.1) |
| `color` | text | Không | CHECK `color ~ '^#[0-9A-Fa-f]{6}$'` | Màu (một trong 18 màu của Figma 06/12) |
| `sort_order` | integer | Không | CHECK ≥ 0 | Thứ tự hiển thị (SCR-M13, tab SCR-M06, popup SCR-M10) |
| +chuẩn | | | | |

- Xóa được cả khi đang gắn (OI-215): trong một giao dịch xóa các dòng `talent_category_memberships` của nó rồi xóa `categories`, và ghi `activity_logs` cho từng talent bị gỡ (OI-238 (2)). Đây là xóa thật, không xóa mềm. Nếu còn `ai_instructions` theo カテゴリー này thì xóa luôn các chỉ thị đó trong cùng giao dịch (FK RESTRICT buộc làm theo thứ tự con → cha).
- Đổi thứ tự: cập nhật `sort_order` của mọi dòng trong một giao dịch, khóa các dòng theo `id` tăng dần.
- Runtime: SELECT, INSERT, UPDATE, DELETE.

### 4.3. `public.talent_category_memberships` — DEXXA

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `talent_id` | uuid | Không | FK `talents`; UNIQUE (`talent_id`, `category_id`) | |
| `category_id` | uuid | Không | FK `categories`; index | |
| `created_at` | timestamptz | Không | DEFAULT now() | |

Theo task Dexxa #39717 §4.1. Người gắn/gỡ ghi ở `activity_logs` (§4.7). Gỡ = DELETE dòng. Runtime: SELECT, INSERT, DELETE.

Một talent gắn được nhiều カテゴリー (Figma SCR-M10「＋付ける」). Không có cột thứ tự: họp với アデッソ 02/12 (Q&A表 No.99) bỏ mục đặt thứ tự カテゴリー; chỉ thị mâu thuẫn giữa các カテゴリー thì AI tự quyết.

### 4.4. `public.talent_profiles` — ĐÍCH (US-09)

Thông tin talent cho AIコーチ. Nguồn: 要件定義書 (24/11) M-08 (プロフィール、方向性、趣味・特技、将来の目標、口調) và câu「タレントの情報は、OneDrive のタレント別のフォルダに保存する。OneDrive のファイルは、直接変更しない。」; §データ「タレントの情報、目標、ノウハウ、実績、写真・動画：… タレント別のフォルダに保存する」; quyết định khách 02/12 thay OneDrive bằng Supabase Storage, mỗi talent một thư mục; Figma M-08 (Dexxa SCR-M21) `27:2324`.

**Nội dung nằm trong file trên Storage, không nằm trong DB** (quyết định 08/12, thay OI-203). Mỗi lần「保存する」ghi một **file mới**, không ghi đè: `talents/<talent_id>/profile/v<version>.json`, gồm 5 khóa `profile`, `direction`, `hobbies_skills`, `future_goals`, `tone` (cùng `schema_version`). Storage không có phiên bản file, nên mỗi bản một file để giữ được 変更の履歴 và so sánh hai bản. File không sửa bằng tay; chỉ ghi qua M-08, đề xuất M-17 hoặc lệnh ChatGPT đã được manager xác nhận. Thông tin ngoài 5 ô (ngày sinh, lịch xuất hiện…, Q&A表 No.92) ghi vào ô `profile`, không có file riêng (§10).

DB chỉ giữ con trỏ tới bản hiện tại và khóa chống ghi đè:

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `talent_id` | uuid | Không | PK; FK `talents` | Một dòng mỗi talent hoặc tài khoản văn phòng |
| `storage_path` | text | Không | UNIQUE; CHECK bắt đầu bằng `talents/<talent_id>/profile/` | File của bản hiện tại |
| `first_saved_at` | timestamptz | Không | | Lần「保存する」đầu tiên. Đây là mốc AIコーチ bắt đầu đưa 投稿案 (M-08 ❷, OI-214); không đổi về sau |
| `updated_by_manager_id` | uuid | Không | FK `managers` | Người lưu gần nhất |
| +chuẩn | | | | `version` dùng cho xung đột hai manager (BR-US09-09 → 409) và làm số bản trong tên file |

- Lưu: (1) BE tải file bản mới lên Storage; (2) trong một giao dịch `UPDATE … WHERE version = :v` (lần đầu INSERT) và ghi `activity_logs` (§4.5). Bước 2 lỗi 409 thì xóa file vừa tải; file mồ côi còn sót do sập giữa chừng thì job dọn theo `storage_path` không có trong DB.
- Chưa có dòng = chưa nhập. Giới hạn 10.000 ký tự mỗi ô (PARAM.US09.FIELD_MAX_CHARS) kiểm ở service.
- SQL không đọc được nội dung file; AI nhận nội dung qua gói ngữ cảnh do BE dựng theo `storage_path` (§5.5). Xóa dữ liệu 6 tháng sau 利用終了 phải xóa cả thư mục `talents/<talent_id>/`.

### 4.5. Lịch sử thay đổi thông tin talent — không tạo bảng

M-08 ❹ 変更の履歴 (ngày, manager, nội dung thay đổi); BR-US09-04. Mỗi lần lưu có ít nhất một ô khác bản trước thì ghi một dòng `activity_logs`, cùng giao dịch với `talent_profiles`: `action = 'talent.profile_update'`, `target_type = 'talent'`, `target_id = talents.id`, `actor_kind`/`actor_id` = manager, `metadata` = `{"version": n, "changed_fields": [...], "storage_path": "..."}`. Nội dung từng bản nằm trong file của bản đó (§4.4), không chép vào DB. Màn đọc lịch sử bằng index (`target_type`, `target_id`, `created_at`) của C-6.

### 4.6. `public.follower_goals` — ĐÍCH (US-12)

Mục tiêu follower theo từng SNS (F-2-4). Nguồn: v0.6 2-4 (manager nhập mục tiêu, mục tiêu theo SNS, % đạt ở マイページ); [YK2] mặc định 10.000; Figma SCR-M10 `25:1178`, SCR-T08 `50:261`.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `talent_id` | uuid | Không | FK `talents`; UNIQUE (`talent_id`, `platform`) | |
| `platform` | text | Không | CHECK `IN ('instagram','tiktok','youtube')` | |
| `target_count` | integer | Không | CHECK `BETWEEN 1 AND 100000000` (PARAM.US12.GOAL_MAX) | |
| `deadline_on` | date | Có | | Hạn (ngày Nhật); NULL = không hạn |
| `updated_by_manager_id` | uuid | Không | FK `managers` | |
| +chuẩn | | | | |

- Chưa có dòng = mục tiêu mặc định 10.000. BE đọc bằng `COALESCE`, không ghi sẵn dòng mặc định.
- Lưu cả khối 3 SNS trong một giao dịch (BR-US12-03). Xung đột hai manager dùng `version` của các dòng có sẵn: nếu một dòng đã đổi → 409. Lần lưu đầu chưa có dòng nên không có `version`: hai manager cùng INSERT thì người sau gặp lỗi UNIQUE (`23505`) trên (`talent_id`, `platform`), BE đổi thành `409 VERSION_CONFLICT`. Mỗi thay đổi ghi `activity_logs` (lịch sử US-12).

### 4.7. Lịch sử thiết lập talent (v0.6 M-11 ❾, US-12 BR-10) — không tạo bảng mới

- Trạng thái lấy từ `talent_status_events`.
- Người phụ trách lấy từ `talent_manager_assignments` (cả dòng đã kết thúc).
- Dừng đăng, gắn/gỡ カテゴリー, mục tiêu, thông tin talent (§4.5): ghi `activity_logs`. Quy ước: `target_type = 'talent'`, `target_id = talents.id`, `action` ∈ `talent.posting_stop`, `talent.posting_resume`, `talent.category_attach`, `talent.category_detach`, `talent.goal_update`, `talent.profile_update`, `metadata` = trước/sau; ghi qua ChatGPT thêm `metadata.channel = 'manager_mcp'` (§5.4). Thay đổi do hệ thống: `actor_kind = 'system'` (v0.6 M-11 ❾ ghi「システム」).

Màn đọc hợp ba nguồn theo thời gian. Đây là lựa chọn ít bảng nhất. Nếu cần phân trang lớn thì mới gộp thành một bảng sự kiện.

### 4.8. Dữ liệu mẫu, dữ liệu kiểm thử — không có bảng mẫu

Quyết định 08/12: **không tạo bảng mẫu** (bỏ `talent_sns_samples`, `talent_activity_samples` của US-07 G-2). Mọi dữ liệu mẫu và dữ liệu kiểm thử nạp thẳng vào **bảng chính**, bằng lệnh nạp riêng (seed) chạy với quyền owner, chỉ ở môi trường dev/kiểm thử.

Màn cần số liệu của bảng chưa làm (US-07 SCR-M06; US-10/US-11/US-12: bài đăng, hội thoại, mức dùng theo tháng) chọn một trong hai cách, Tech Lead duyệt (mức B, §11):
- Tạo sớm **bảng thật** đúng thiết kế ở §5–§9, nạp mẫu, rồi gắn trigger `app_private.reject_deferred_write` cho mọi INSERT/UPDATE/DELETE của runtime tới khi Story của luồng đó mở chặn (QUY_TAC §9). Khi luồng thật làm xong, màn không phải đổi nguồn đọc.
- Hoặc để trống cột đó trên màn (hiện「—」) tới khi có bảng thật.

Cột của SCR-M06 và bảng thật tương ứng: kết nối SNS → `social_accounts`; follower, tăng 7 ngày → `follower_snapshots`; số bài tháng, ngày từ bài gần nhất, số ngày không đăng → `posts`; bài lỗi → `post_deliveries`; đang đăng tự động → `auto_post_periods`; đã đăng ký thanh toán → `billing_accounts`. Lưu ý: tạo sớm `posts` kéo theo các bảng nó tham chiếu (`post_revisions`, `theme_suggestions`, `ai_runs`, `media_assets`), nên chỉ tạo sớm phần thật sự cần cho màn. Số liệu chưa có thiết kế ổn định (mức dùng theo tháng, OI-229) để trống.

## 5. AIコーチ, chỉ thị AI, MCP (AI Core v1)

Bộ chạy AI là **AI Core v1** (chốt 16/12/2026): AIコーチ gọi OpenAI API (Agents SDK cho hội thoại, Responses API cho tác vụ một lần gọi), thiết kế ở `agent_spec/ai-core/`. Phương án **v2** (Codex app-server, tài khoản ChatGPT, `agent_spec/ai-core-v2/`) không dùng nữa; bảng thiết kế chung cho cả hai nên các cột riêng của v2 vẫn nằm trong DB thật (migration `20261214000000_complete_db_schema`) nhưng v1 không ghi.

Quy ước:

- Cột có nhãn **[v2]** v1 không dùng: để NULL hoặc giá trị mặc định. Không xóa cột (đã có trong DB thật; xóa là mức B, §11).
- `engine_ref` giữ ID phía bộ chạy để đối chiếu: v2 là ID thread hoặc lượt do app-server trả; v1 là ID response của OpenAI.
- Postgres là nguồn thật của hội thoại ở cả hai bản. v2 dùng file thread trên đĩa VPS làm bộ nhớ đệm. v1 không lưu nguyên item của SDK: lời gọi công cụ chỉ sống trong một lượt, lịch sử giữa các lượt dựng từ chữ trong `coach_messages`/`manager_ai_messages`.

### 5.1. `public.coach_messages` — ĐÍCH · +log

Tin giữa talent và AIコーチ. Nguồn: v0.6 T-11 (hội thoại bằng chữ, tối đa 1.000 ký tự mỗi lần talent nhập, không giới hạn số lần); v0.6 M-10 (manager chỉ đọc); Figma SCR-T11 `52:404`, SCR-M09 `25:946`.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `talent_id` | uuid | Không | FK `talents`; index (`talent_id`, `created_at`, `id`) | |
| `sender` | text | Không | CHECK `IN ('talent','coach')` | |
| `origin_kind` | text | Không | CHECK `IN ('chat','scheduled','reminder','review','system')` | Tin chat, tin nhắn theo giờ (朝/昼/晩, Q&A表 No.73), nhắc gửi ảnh (No.73), tổng kết tuần ([YK2] 5-2), hệ thống. Không đặt tên cột là `trigger` (trùng từ khóa SQL) |
| `body` | text | Không | CHECK `char_length <= 10000`; tin của talent thêm CHECK `sender <> 'talent' OR char_length(body) <= 1000` (v0.6 T-11) | Nội dung (giữ nguyên xuống dòng, emoji) |
| `ai_run_id` | uuid | Có | FK `ai_runs` | Lượt AI sinh ra tin (tin của coach) |
| `conversation_id` | uuid | Có | FK `ai_conversations` | Hội thoại chứa tin (v1: hội thoại trong ngày; v2: thread Codex lúc có tin); dùng để dựng lịch sử và tóm tắt |
| `ui_blocks` | jsonb | Có | CHECK `ui_blocks IS NULL OR jsonb_typeof(ui_blocks) = 'array'` | Bổ sung 14/12/2026 (bản mẫu SP3, người dùng chốt ghi vào bảng chính): thẻ và nút trong T-11. Phần tử `{ kind: 'card', card, refId, actions }` (thẻ AI cho hiện hoặc thẻ của sự kiện module; `card` ∈ `theme_pick`, `upload`, `draft`, `video_plan`, `video_status`, `video_review`, `schedule_info`, `proposal`, `choices`; tối đa 3 `actions`) hoặc `{ kind: 'action', action, refId }` (nút talent đã bấm, ví dụ `confirm_video`). Không lưu chữ hiển thị; FE vẽ thẻ từ bản ghi `refId`. Kiểm phần tử ở service (`agent_spec/ai-core/FLOW_AND_CARDS.md`) |

Thêm UNIQUE (`id`, `talent_id`) để làm FK kép chủ. Không sửa, không xóa: runtime chỉ SELECT/INSERT. Phân trang ngược theo (`created_at`, `id`) (BR-US11-03).

### 5.1b. `public.coach_message_attachments` — ĐÍCH

Ảnh, file đính kèm trong hội thoại. Nguồn: v0.6 T-11 ❽ "入力欄の左の印から、写真やファイル（PDF など）を選び、メッセージに添えて送る"; PM chọn làm (OI-237). Figma: Designer đang vẽ thêm (OI-237).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `message_id` | bigint | Không | PK (`message_id`, `position`); FK kép chủ → `coach_messages` | |
| `talent_id` | uuid | Không | | |
| `media_asset_id` | uuid | Không | FK kép chủ → `media_assets` | Ảnh hoặc file (PDF…) |
| `position` | smallint | Không | CHECK ≥ 1 | |

Cần `media_assets` (FK). Loại file và dung lượng: v0.6 容量制限 để thiết kế chi tiết quyết.

### 5.1d. `public.manager_ai_message_attachments` — ĐÍCH (bổ sung 14/12/2026)

Ảnh Manager đưa cho AI ở M-17 để làm bài cho 事務所アカウント. Nguồn: [v0.6] §2-4-15 15-6, M-17 (「画像を渡せる」); Q&A表 No.152.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `message_id` | bigint | Không | PK (`message_id`, `position`); FK → `manager_ai_messages` | Tin của Manager |
| `talent_id` | uuid | Không | | 事務所アカウント sở hữu ảnh |
| `media_asset_id` | uuid | Không | FK kép chủ (`media_asset_id`, `talent_id`) → `media_assets` | Ảnh/video đã tải vào thư mục tài khoản văn phòng |
| `position` | smallint | Không | CHECK 1–4 | |

Service kiểm `talents.account_type = 'office'` khi ghi (CHECK không đọc được bảng khác). Không sửa, không xóa; xóa theo `media_assets` khi dọn dữ liệu.

### 5.1c. `public.manager_ai_messages` — ĐÍCH · +log

Hội thoại giữa manager và AI ở **M-17「AIと会話して指示を入れる」** (manager nói với AI để nhập chỉ thị và thông tin talent). Nguồn: 要件定義書 (24/11) M-17 (優先順位：低), M-16 ❸「AIと会話して入れる」; Q&A表 No.101 (khách xác nhận 24/11: nhập chỉ thị qua hội thoại ở M-17 nằm trong phạm vi), No.92; Figma menu「AIと会話」. AI không ghi thẳng: mọi thay đổi thành đề xuất `business_proposals` (`channel = 'manager_chat'`), manager xác nhận mới ghi.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `manager_id` | uuid | Không | FK `managers`; index (`manager_id`, `created_at`, `id`) | Manager của hội thoại |
| `conversation_id` | uuid | Không | FK `ai_conversations` | Hội thoại của tin |
| `sender` | text | Không | CHECK `IN ('manager','ai')` | |
| `body` | text | Không | CHECK `char_length <= 10000` | |
| `ai_run_id` | uuid | Có | FK `ai_runs` | Lượt AI sinh ra tin (tin của AI) |

Không sửa, không xóa. Không có bảng "cuộc hội thoại" riêng: bắt đầu hội thoại mới = đóng dòng `ai_conversations` đang dùng và mở dòng mới (`kind = 'manager'`).

### 5.2a. `app_private.ai_conversations` — ĐÍCH (kỹ thuật, dùng chung v1 và v2)

Một dòng là một hội thoại với AI. v1: hội thoại trong ngày của talent, hội thoại M-17 của manager; lịch sử gửi cho model dựng từ tin nhắn của hội thoại. v2: mỗi dòng ứng với một thread Codex, mỗi talent mỗi ngày một thread; ngữ cảnh đầy 85% hoặc quá 60.000 token (`CODEX_THREAD_MAX_TOKENS`, V2-ADR-08) thì chuyển sang thread mới kèm tóm tắt.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `kind` | text | Không | CHECK `IN ('daily','manager','task')` | Hội thoại ngày của talent; hội thoại M-17 của manager; tác vụ nền. v1 không tạo dòng `task` (tác vụ nền là một lần gọi, không có hội thoại) |
| `talent_id` | uuid | Có | FK `talents`; bắt buộc khi `daily` | |
| `manager_id` | uuid | Có | FK `managers`; bắt buộc khi `manager` | |
| `day` | date | Có | Có khi và chỉ khi `daily` | Ngày Nhật của hội thoại |
| `engine_ref` | text | Có | Partial UNIQUE `WHERE engine_ref IS NOT NULL` | v2: ID thread do app-server trả (bắt buộc ở v2). v1: NULL |
| `previous_conversation_id` | uuid | Có | FK `ai_conversations` | Hội thoại trước khi chuyển (v2: chuyển thread khi đầy; v1: tách hội thoại dài nếu cần) |
| `state` | text | Không | CHECK `IN ('active','rolled','closed')`; DEFAULT `'active'` | `rolled`: đã chuyển sang dòng mới |
| `context_manifest` | jsonb | Có | CHECK `jsonb_typeof = 'object'` | **[v2]** Phiên bản prompt, `version` hồ sơ và chỉ thị đã nạp lúc mở thread; không chứa nội dung. v1 ghi manifest theo từng lượt ở `ai_runs` |
| `summary` | text | Có | | Tóm tắt phần hội thoại cũ, nạp vào hội thoại kế tiếp (v2: làm sẵn từ mức 70%; v1: dùng khi mở hội thoại ngày mới hoặc khi cắt lịch sử) |
| `last_input_tokens`, `last_output_tokens` | integer | Có | CHECK ≥ 0 | Token của lượt cuối |
| `fill_ratio` | numeric(4,3) | Có | CHECK 0–1 | **[v2]** Mức đầy ngữ cảnh của thread |
| `rollover_pending` | boolean | Không | DEFAULT false | **[v2]** Lượt kế tiếp phải chuyển sang thread mới |
| `closed_at` | timestamptz | Có | Có khi và chỉ khi `state <> 'active'` | |
| +chuẩn | | | Partial UNIQUE (`talent_id`, `day`) `WHERE kind = 'daily' AND state = 'active'`; partial UNIQUE (`manager_id`) `WHERE kind = 'manager' AND state = 'active'` | |

- **[v2] Mã phiên (session code) không lưu ở DB**: chỉ ở Redis và trong thread. v1 không có mã phiên: danh tính lấy từ `RunContext` phía máy chủ.
- Dựng lại khi mất bộ nhớ đệm (v2) hoặc dựng lịch sử mỗi lượt (v1): gói ngữ cảnh đọc mới + `summary` + N tin gần nhất của `coach_messages`/`manager_ai_messages`. Không lưu nguyên dạng từng item của bộ chạy (lời gọi công cụ, kết quả).
- Runtime: SELECT, INSERT, UPDATE.

### 5.2. `app_private.ai_runs` — ĐÍCH (kỹ thuật)

Một lượt chạy AI (v1: một lần `Runner` hoặc `runTask`; v2: một turn Codex trên một thread): trả lời chat, tin theo giờ, đề xuất 3 chủ đề, viết bài, viết lại vì từ cấm, tổng kết tuần, hội thoại M-17, tác vụ nền. ChatGPT của manager qua `/mcp` chạy ở phía OpenAI, không tạo lượt ở đây.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `conversation_id` | uuid | Có | FK `ai_conversations` | Hội thoại của lượt. v2: luôn có (tác vụ nền chạy trên hội thoại `kind = 'task'`); v1: NULL với tác vụ nền |
| `engine_ref` | text | Có | | ID phía bộ chạy: v2 là turn id của app-server; v1 là ID response cuối của OpenAI trong lượt |
| `talent_id` | uuid | Có | FK `talents` | Talent được phục vụ |
| `manager_id` | uuid | Có | FK `managers` | Manager của hội thoại M-17. CHECK: có đúng một trong `talent_id`/`manager_id`, trừ `kind = 'daily_news'` thì cả hai NULL |
| `input` | jsonb | Không | DEFAULT `'{}'`; CHECK `jsonb_typeof = 'object'` | Bổ sung 16/12/2026 (AI Core v1): đầu vào của lượt (id tin cần trả lời, tham số tác vụ); không chứa bí mật |
| `guides` | text[] | Không | DEFAULT `'{}'` | Bổ sung 16/12/2026: tên các hướng dẫn prompt đã nạp ở lượt (`theme`, `draft`…), để tra lại |
| `kind` | text | Không | CHECK danh sách: `chat`, `manager_chat`, `scheduled_message`, `daily_news`, `daily_themes`, `post_draft`, `ng_check`, `ng_rewrite`, `post_time`, `review`, `video_script`, `instruction_test`, `media_analysis`, `conversation_summary` | `daily_news`: tìm tin tức trong ngày cho một カテゴリー (§5.2c); `ng_check`: kiểm từ cấm theo ngữ cảnh; `post_time`: AI chọn giờ đăng (Q&A表 No.56); `instruction_test`:「試してみる」ở M-16 (không gửi cho talent; chủ là manager: `manager_id` có, `talent_id` NULL, talent mẫu nằm trong `input`); `media_analysis`: xem ảnh/video; `conversation_summary`: tóm tắt hội thoại cũ (v2: khi chuyển thread; v1: khi mở hội thoại ngày mới). Không có tác vụ phát hiện chuyện sức khỏe/muốn nghỉ để báo manager: khách bỏ thông báo này (Q&A表 No.93). Thêm tác vụ mới = thêm giá trị (mức A, §11) |
| `operation_id` | uuid | Có | FK `domain_operations` | Lệnh sinh ra lượt chạy (idempotency) |
| `state` | text | Không | CHECK `IN ('pending','running','succeeded','failed','unknown')`; DEFAULT `'pending'` | v1 không dùng `unknown` |
| `lease_token`, `lease_until` | uuid, timestamptz | Có | CHECK `(state = 'running') = (cả hai có)` | Worker giữ lượt; kết thúc hoặc trả lượt về thì xóa |
| `prompt_version` | text | Không | | Phiên bản prompt trong code |
| `model` | text | Có | | |
| `context_manifest` | jsonb | Có | CHECK `jsonb_typeof = 'object'` | ID + version của dữ liệu đã đưa vào lượt này (v1: cả gói ngữ cảnh dựng ở lượt; v2: phần vừa đổi gửi thêm), không chứa nội dung |
| `error_code` | text | Có | | |
| `cancel_requested_at` | timestamptz | Có | | Talent/manager bấm dừng; heartbeat của worker thấy thì dừng lượt (v1: AbortSignal của `Runner`; v2: `turn/interrupt`) |
| `finished_at` | timestamptz | Có | | |
| +chuẩn | | | Partial UNIQUE (`talent_id`) `WHERE state = 'pending' AND kind = 'chat'`; partial UNIQUE (`manager_id`) `WHERE state = 'pending' AND kind = 'manager_chat'`; index (`talent_id`, `created_at`) | Mỗi người chỉ một lượt chat **đang chờ**; tin gửi thêm gộp vào lượt đó (`INSERT … ON CONFLICT DO NOTHING`). Sửa 16/12/2026: bản cũ tính cả `running` nên tin gửi trong lúc AI đang trả lời không tạo được lượt (lỗi 500 ở code mẫu). Chỉ một lượt chạy mỗi người là việc của khóa Redis theo talent (`agent_spec/ai-core/AI_RUNTIME_DESIGN.md` §4) |

### 5.2b. `public.ai_usage_events` — ĐÍCH · +log

Mức dùng AI theo talent và tháng. v1 (OpenAI API): mỗi request model một dòng, tính được `cost_amount`. v2 (gói ChatGPT cố định): không có giá theo lượt, theo dõi token và **hạn mức tuần** của gói thay cho tiền. Nguồn: báo giá No.22 (F-3-5「AI の利用料の管理」, IN, CONFIRMED); Q&A表 No.17 (không có trần tự dừng); v0.6 M-11 ❼「月ごとのご利用」(OI-217, OI-229). Không có màn riêng.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `talent_id` | uuid | Có | FK `talents`; index (`talent_id`, `created_at`) | NULL với lượt của manager |
| `ai_run_id` | uuid | Có | FK `ai_runs` | |
| `model` | text | Không | | |
| `input_tokens`, `cached_input_tokens`, `output_tokens`, `reasoning_tokens` | integer | Không | DEFAULT 0, CHECK ≥ 0 | |
| `cost_amount` | numeric(20,8) | Có | CHECK ≥ 0 | NULL khi không tính được theo lượt (ví dụ dùng gói ChatGPT) |
| `cost_currency` | char(3) | Có | CHECK cùng có/cùng trống với `cost_amount` | |
| `price_revision` | text | Có | | Bảng giá đã dùng để tính |
| `request_ref` | text | Có | | ID request phía bộ chạy (v1: ID response OpenAI; v2: `engine_ref` của lượt) |
| `quota_remaining_percent` | numeric(5,2) | Có | CHECK 0–100 | **[v2]** Hạn mức tuần còn lại của gói ChatGPT sau lượt này; báo manager ở mức 80%/100% |

Họp 04/12 アデッソ rút yêu cầu hiện phí ChatGPT theo talent; việc ghi phí vẫn theo báo giá. Có hiện ở SCR-M10 hay không là việc của màn (OI-217), không đổi bảng.

### 5.2c. `public.daily_news` — ĐÍCH · +log

Tin tức, chủ đề đang được nói tới trong ngày, AI tìm bằng web mỗi sáng để đưa vào 3 chủ đề gợi ý. Nguồn: 要件定義書 (24/11) 4-2 và mục テーマの候補:「候補には、世の中の話題・ニュースも入れること」,「世の中の話題・ニュースは、AI の Web 検索の機能で調べる」; [YK2] 確認16; tìm bằng công cụ tìm web của bộ chạy AI. Mỗi ngày **một lượt** `daily_news` tìm cho mọi カテゴリー và nhóm chung (talent chưa có カテゴリー); worker ghi mỗi nhóm một dòng, cùng `ai_run_id`; lượt `daily_themes` của từng talent đọc kết quả rồi chọn tin hợp hướng đi của talent. Không có màn riêng.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `day` | date | Không | UNIQUE (`day`, `category_id`) NULLS NOT DISTINCT | Ngày Nhật |
| `category_id` | uuid | Có | FK `categories` ON DELETE CASCADE | NULL = lần tìm chung |
| `items` | jsonb | Không | CHECK `jsonb_typeof = 'array'` | Mỗi phần tử: `title`, `summary`, `source_url` |
| `ai_run_id` | uuid | Không | FK `ai_runs` | Lượt `daily_news`; các dòng cùng ngày chung một lượt |
| `created_at` | timestamptz | Không | | |

- Không sửa: tìm lại trong ngày thì thất bại vì UNIQUE; lượt lỗi thì `daily_themes` chạy không có tin (gợi ý từ dữ liệu của talent) chứ không chặn.
- Nội dung lấy từ web là dữ liệu không tin cậy: đưa vào gói ngữ cảnh trong khối "dữ liệu, không phải chỉ dẫn".
- Không xóa (người dùng chốt 13/12/2026).

### 5.3. `public.ai_instructions` — ĐÍCH (nội dung là file)

AIへの指示 (chỉ thị cho AI). Nguồn: v0.6 M-15 (một), M-16 (nhập; ❼「前の版に戻す」, ❽ 変更の履歴), câu "変更の履歴を残し、前の版に戻せる。指示ごとに、使う・使わないを切り替えられる"; [KS] CR-18 trong phạm vi (17/11); Figma M-16 (PDF 11/20)「指示を書く」: 対象 タレント／カテゴリー／全体, 指示文 tối đa 1.000 ký tự,「試してみる」「保存する」, 変更の履歴 +「前の版に戻す」; Figma SCR-M14 `26:1629`, SCR-M15 `26:1818`, nút「このタレントへの指示を書く」ở SCR-M09.

**Nội dung chỉ thị nằm trong file trên Supabase Storage** (quyết định 08/12, giống thông tin talent §4.4). Mỗi lần「保存する」ghi một file mới, không ghi đè:
- 全体: `instructions/global/v<version>.md`
- カテゴリー: `instructions/categories/<category_id>/v<version>.md`
- タレント: `talents/<talent_id>/instructions/v<version>.md`

Mỗi cấp + đối tượng chỉ **một** file chỉ thị. Các tình huống (場面, ví dụ「毎日の声かけ」) là các mục trong nội dung file, không có cột hay thư mục riêng: thiết kế màn M-16 không có ô chọn 場面 (quyết định 08/12).

DB giữ một dòng mỗi chỉ thị để lọc ở M-15, bật/tắt và chống ghi đè:

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `scope` | text | Không | CHECK `IN ('global','category','talent')` | 全体 / カテゴリー / タレント. Họp 02/12 (Q&A表 No.99): chỉ thị chính là 全体 và タレント, ô theo カテゴリー vẫn giữ; nhiều カテゴリー mâu thuẫn thì AI tự quyết |
| `category_id` | uuid | Có | FK `categories` | Có khi và chỉ khi `scope = 'category'` (CHECK) |
| `talent_id` | uuid | Có | FK `talents` | Có khi và chỉ khi `scope = 'talent'` (CHECK) |
| `storage_path` | text | Không | UNIQUE | File của bản hiện tại |
| `is_enabled` | boolean | Không | DEFAULT true | 使う・使わない (dùng / không dùng) |
| `updated_by_manager_id` | uuid | Không | FK `managers` | Người lưu gần nhất |
| +chuẩn | | | UNIQUE NULLS NOT DISTINCT (`scope`, `category_id`, `talent_id`) | `version` chống ghi đè (409) và là số bản trong tên file |

- Nội dung không rỗng, tối đa 1.000 ký tự (Figma M-16): kiểm ở service.
- Lưu: tải file bản mới lên trước, rồi `UPDATE … WHERE version = :v` và ghi `activity_logs` trong một giao dịch; lỗi 409 thì xóa file vừa tải.
- **Không có bảng `ai_instruction_revisions`.** 変更の履歴 ghi ở `activity_logs`: `action` ∈ `ai_instruction.create`, `ai_instruction.update`, `ai_instruction.enable`, `ai_instruction.disable`, `ai_instruction.revert`; `target_type = 'ai_instruction'`, `target_id = ai_instructions.id`; `metadata` = `{"version": n, "storage_path": "..."}`.「前の版に戻す」= ghi file bản mới có nội dung của file bản trước, không sửa file cũ.
- Xóa カテゴリー thì xóa luôn chỉ thị của nó (§4.2) và thư mục `instructions/categories/<category_id>/`. Xóa dữ liệu 6 tháng sau 利用終了 xóa cả `talents/<talent_id>/instructions/`.
- AIコーチ nhận nội dung qua gói ngữ cảnh do BE dựng theo `storage_path`, chỉ lấy chỉ thị có `is_enabled = true`.

- Mục chuẩn trong nội dung chỉ thị (bổ sung 14/12/2026, `agent_spec/ai-core-v2` V2-ADR-21; không đổi bảng): `## テーマ`, `## 下書き`, `## 動画`, `## 投稿時間`, `## 毎日の声かけ`, `## その他`. AI đọc mục theo nghiệp vụ; chỉ thị không chia mục áp cho mọi nghiệp vụ. Giới hạn 1.000 ký tự cho cả file: hỏi khách (Q-V2-07).
- Khung giờ đăng (Q&A表 No.56: AI chọn giờ trong khung アデッソ ghi ở chỉ thị) và nhịp đề xuất ([KS] 確認14) nằm trong nội dung chỉ thị, không có cột riêng. Nội dung lời nhắn buổi trưa cũng nằm trong chỉ thị, ở mục「毎日の声かけ」của file (Q&A表 No.73).
- **Giờ** nhắn sáng/trưa/tối và giờ nhắc gửi ảnh **không** nằm trong chỉ thị: đó là giá trị cài đặt chung ở v0.6 M-18 ❶❷ (Q&A表 No.73, FCP 26/11), xem §9.4.

### 5.4. Đề xuất, MCP qua ChatGPT, nhật ký đọc SQL — ĐÍCH

Nguồn: báo giá No.10 (F-2-3, IN, CONFIRMED) và tiền đề A4「マネージャーはChatGPT(MCP)経由でAIを調整」; Q&A表 No.45, No.101; `chatgpt-mcp-spec` bản 1.4. ChatGPT của manager (SCR-X03) không có màn Figma.

**Đăng nhập OAuth của ChatGPT: dữ liệu nằm ở đâu** (thiết kế đầy đủ: `agent_spec/chatgpt-mcp-spec/HUONG_DAN_TICH_HOP_VI.md` §5). Máy chủ cấp quyền là Supabase OAuth 2.1 Server của chính project (beta, mọi gói, không tính phí thêm; cần chạy thử trước khi dùng).

| Dữ liệu | Nơi lưu | Ghi chú |
|---|---|---|
| Client OAuth "ChatGPT" (`client_id`, bí mật client, redirect URI) | Supabase Auth (đăng ký tay ở Dashboard, tắt tự đăng ký DCR) | Bí mật client chỉ nhập vào ChatGPT và kho bí mật của dự án; **không** ở DB nghiệp vụ, không ở `.env` của BE |
| Mã cấp quyền, phiên OAuth, refresh token | Supabase Auth (schema `auth`, bảng nội bộ) | Hệ thống không đọc, không FK vào bảng nội bộ của Supabase |
| Access token, refresh token phía người dùng | ChatGPT (OpenAI) | BE không lưu token |
| Kết nối của từng Manager (lúc đồng ý, hạn, thu hồi) | `app_private.mcp_grants` (dưới đây) | Mọi lời gọi `/mcp` đọc lại |
| Cấu hình | Biến môi trường BE: `MCP_RESOURCE_URI`, `MCP_AUTH_ISSUER`, `MCP_OAUTH_CLIENT_ID`, `MCP_GRANT_DAYS`, `MCP_SQL_READ_ENABLED` | Không chứa bí mật (JWKS công khai) |
| Đếm tần suất theo Manager | Redis | |
| Lịch sử cấp, thu hồi | `activity_logs` (`mcp.grant_create`, `mcp.grant_revoke`); mỗi lần ghi qua ChatGPT ghi `action` như màn hình, `metadata.channel = 'manager_mcp'` | |

`app_private.mcp_grants` — mỗi dòng là một lần Manager kết nối ChatGPT (đăng nhập M-01 + TOTP qua đường `/admin/oauth/consent`, không có màn hình riêng). Nguồn: báo giá mục 10 và tiền đề A4 (mỗi Manager một thông tin xác thực, hệ thống xác định người dùng); Dexxa `integrations.md` INT-04. Bản tối thiểu 08/12/2026: không có danh sách quyền theo kết nối, không gắn phiên OAuth.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `manager_id` | uuid | Không | FK `managers` | Manager đã kết nối; phải trùng `sub` của token |
| `oauth_client_id` | text | Không | | `client_id` của client ChatGPT trong Supabase; phải trùng claim `client_id` của token |
| `consented_at` | timestamptz | Không | | Lúc đồng ý (phiên `aal2`, TOTP trong 5 phút) |
| `expires_at` | timestamptz | Không | CHECK `> consented_at` | Hết hạn thì phải kết nối lại. Mặc định 30 ngày (`MCP_GRANT_DAYS`, đề xuất, hỏi khách) |
| `last_used_at` | timestamptz | Có | | Cập nhật tối đa 1 lần/phút |
| `revoked_at` | timestamptz | Có | | |
| `revoke_reason` | text | Có | Cùng có/cùng trống với `revoked_at`; CHECK `IN ('replaced','manager_disabled')` | |
| +chuẩn | | | Partial UNIQUE (`manager_id`, `oauth_client_id`) `WHERE revoked_at IS NULL` | Mỗi Manager một kết nối đang hiệu lực; kết nối lại thì thu hồi dòng cũ (`replaced`) trong cùng giao dịch |

- **Mỗi lời gọi `/mcp` kiểm:** chữ ký JWKS, `iss`, `aud = MCP_RESOURCE_URI`, `exp`, `client_id = MCP_OAUTH_CLIENT_ID` → `sub` là Manager còn hiệu lực → có grant (`manager_id`, `client_id`) chưa thu hồi, chưa hết hạn. Mọi Manager dùng cùng bộ công cụ (QA No.88); `sql_read` theo cờ chung `MCP_SQL_READ_ENABLED`.
- **Vô hiệu hóa Manager** thu hồi mọi grant của người đó (`manager_disabled`) trong cùng giao dịch.
- **Ngược lại:** guard REST thường của BE từ chối mọi token có claim `client_id`, để token của ChatGPT không gọi được `/api/v1/*`.
- **Ghi qua ChatGPT không dùng `business_proposals`:** Manager xác nhận trong ChatGPT, công cụ ghi chạy ngay (hồ sơ, chỉ thị: điều kiện `version = expectedVersion`), ghi `activity_logs` với `metadata.channel = 'manager_mcp'` (`chatgpt-mcp-spec` §6–§8).
- Runtime: SELECT, INSERT, UPDATE. `mcp_grants` nằm trong danh sách chặn của `sql_read`.

`app_private.business_proposals`: đề xuất thay đổi do AI tạo trong hệ thống (chat của talent, M-17); người có quyền xác nhận mới ghi. ChatGPT qua `/mcp` không dùng bảng này.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `actor_kind`, `actor_id` | text, uuid | Không | CHECK `actor_kind IN ('talent','manager')` | Người đang trò chuyện với AI |
| `channel` | text | Không | CHECK `IN ('talent_chat','manager_chat')` | Chat của talent (thẻ xác nhận), M-17 |
| `ai_run_id` | uuid | Không | FK `ai_runs` | Lượt AI đã tạo đề xuất |
| `command_type` | text | Không | CHECK danh sách: `talent_profile.update`, `ai_instruction.write`, `office_post.create`, `post.schedule_change`, `post.publish_now` | Hai loại `post.*` là thẻ xác nhận của talent (đề xuất, khách chưa xác nhận). `office_post.create` (bổ sung 14/12/2026): Manager nhờ AI ở M-17 tạo và đặt lịch bài cho 事務所アカウント ([v0.6] 15-6); `target_id` = `posts.id` cấp trước |
| `target_type`, `target_id` | text | Không | | |
| `base_version` | bigint | Có | | `version` của đối tượng lúc đề xuất |
| `patch` | jsonb | Không | schema theo `command_type` | |
| `payload_hash` | text | Không | | |
| `state` | text | Không | CHECK `IN ('pending','confirmed','rejected','expired','conflicted')` | `conflicted`: thẻ của talent mà đối tượng đã đổi `version` lúc xác nhận |
| `decided_by_kind`, `decided_by_id` | text, uuid | Có | Cùng có/cùng trống với `decided_at`; `decided_by_kind IN ('talent','manager')` | Talent tự xác nhận thẻ của mình; manager xác nhận đề xuất của manager |
| `decided_at` | timestamptz | Có | | |
| `expires_at` | timestamptz | Có | CHECK `channel = 'manager_chat' OR expires_at IS NOT NULL` | Thẻ của talent: 10 phút. Đề xuất của manager: NULL, không hết hạn; lúc xác nhận mà đối tượng đã đổi `version` thì đề xuất vẫn `pending`, manager chọn cập nhật đè hoặc hủy (người dùng chốt 13/12/2026) |
| +chuẩn | | | | |

Xác nhận chạy trong một giao dịch, dùng `domain_operations` làm biên nhận với `operation_key = 'proposal.confirm:<id>:<expectedVersion>'`: bấm lại không chạy lần hai, nên **không cần** bảng idempotency riêng. Mọi kiểm của màn hình (từ cấm, duyệt của manager, tài khoản SNS, trạng thái talent) vẫn chạy khi thực hiện đề xuất.

`app_private.db_read_logs` (+log): mỗi lần AI đọc DB bằng `sql_read`. Giữ 7 ngày. **Ngoại lệ của +log:** runtime (`talent_runtime`) được cấp thêm DELETE trên riêng bảng này để job hằng ngày xóa dòng cũ (người dùng chốt 13/12/2026, `agent_spec/ai-core-v2/DU_LIEU.md` D-5).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `actor_kind`, `actor_id` | text, uuid | Không | CHECK `actor_kind IN ('talent','manager')` | Ai đang dùng AI |
| `channel` | text | Không | CHECK `IN ('talent_chat','manager_chat','manager_mcp')` | AI Core v1 hiện chỉ ghi `talent_chat` (AIコーチ của talent dùng `sql_read`) |
| `talent_id` | uuid | Có | FK `talents` | Talent của hội thoại (kênh talent) |
| `conversation_id` | uuid | Có | FK `ai_conversations` | NULL với `manager_mcp` |
| `ai_run_id` | uuid | Có | FK `ai_runs` | |
| `mcp_grant_id` | uuid | Có | FK `mcp_grants`; có khi `channel = 'manager_mcp'` | |
| `tool` | text | Không | | `sql_read` |
| `sql_text` | text | Không | | Câu SQL |
| `is_blocked` | boolean | Không | | Bộ lọc của cổng đã chặn |
| `row_count` | integer | Có | | NULL khi bị chặn |

Giữ **7 ngày** rồi xóa bằng job (quyết định 13/12/2026). Job chạy bằng kết nối runtime: migration cấp `GRANT DELETE ON app_private.db_read_logs TO talent_runtime` (ngoại lệ còn lại duy nhất: `video_generation_inputs`, §9.1) (D-5 của `agent_spec/ai-core-v2/DU_LIEU.md` §1.4, mức B, §11; ngoại lệ của quy tắc +log). ChatGPT của manager đọc SQL (cờ `MCP_SQL_READ_ENABLED`): người dùng chốt bật ngày 13/12/2026.

### 5.5. AI đọc dữ liệu thế nào

| Nguồn | AI Core v1 |
|---|---|
| Gói ngữ cảnh | Dựng mỗi lượt từ Postgres và file trên Storage; phần tĩnh đặt đầu để trúng prompt caching; ghi `ai_runs.context_manifest` |
| Bảng nghiệp vụ, phía talent | Công cụ `sql_read` của worker: lọc câu SQL (chỉ `SELECT`, chỉ bảng trong danh sách, bắt buộc điều kiện `talent_id` của talent đang trò chuyện), rồi gửi Supabase MCP chế độ chỉ đọc; token chỉ ở worker (`agent_spec/ai-core/TOOLS_AND_COMMANDS.md` §5) |
| Bảng nghiệp vụ, phía manager | Chưa làm (M-17, ChatGPT qua `/mcp`: `agent_spec/chatgpt-mcp-spec/`) |
| File trên Storage (thông tin talent §4.4, chỉ thị §5.3, ghi nhớ §10) | SQL không đọc được nội dung; nạp vào gói ngữ cảnh |

- Cổng SQL: mọi AI agent đọc được DB (quyết định 13/12/2026). Kênh Talent chỉ đọc dữ liệu của chính Talent; kênh Manager và ChatGPT (khi làm) đọc mọi thông tin. Mọi kênh chặn bảng xác thực và bảng bí mật: schema `auth`, `vault`; `app_private.*`; `public.push_subscriptions`. Mỗi câu ghi `db_read_logs`. DB không có view hay role riêng cho AI.
- Phần "tin tức trong ngày" của gói ngữ cảnh đọc `daily_news` của các カテゴリー talent thuộc về (hoặc dòng chung).
- Nạp hồ sơ một talent vào ngữ cảnh của manager là "xem": ghi `manager_view_logs`.

## 6. Tư liệu, bản nháp, từ cấm

### 6.1. `public.media_assets` — ĐÍCH

Ảnh, video của talent. Nguồn: v0.3 T-13; Q&A表 No.56 (AI dùng lại ảnh đã lưu, không giới hạn lần); quyết định khách 02/12 (Supabase Storage, mỗi talent một thư mục); Figma SCR-T13 `53:304`. File gốc ở bucket riêng tư, đọc bằng URL ký ngắn hạn.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | Gồm tài khoản văn phòng (manager dùng app talent bằng tài khoản đó) |
| `kind` | text | Không | CHECK `IN ('image','video','document')` | `document`: file (PDF…) gửi trong hội thoại (§5.1b) |
| `source` | text | Không | CHECK `IN ('upload','ai_video')` | Talent gửi (SCR-T13) hoặc video AI tạo (SCR-T15) |
| `storage_path` | text | Không | UNIQUE; CHECK bắt đầu bằng `talents/<talent_id>/` | Khóa object trong bucket |
| `mime_type` | text | Không | | |
| `size_bytes` | bigint | Không | CHECK > 0 | |
| `width`, `height`, `duration_ms` | integer | Có | CHECK > 0 | |
| `state` | text | Không | CHECK `IN ('uploading','ready','failed')` | Tải lên dạng TUS cho video |
| `ai_summary` | text | Có | CHECK ≤ 300 ký tự | Bổ sung 16/12/2026 (AI Core v1): AI tả ảnh/video sau khi tải lên, để viết bài không phải xem lại |
| `ai_tags` | text[] | Có | CHECK tối đa 10 phần tử | Thẻ nội dung |
| `ai_issues` | text[] | Có | CHECK ⊆ `blurry`, `dark`, `face_hidden`, `text_heavy`, `other` | Lỗi chụp AI thấy |
| `ai_analyzed_at` | timestamptz | Có | | Lúc phân tích xong |
| +chuẩn | | | | |

Dung lượng tối đa mỗi file: v0.6 容量制限 để "詳細設計で検討" (bàn ở thiết kế chi tiết); đặt trong cấu hình bucket, không phải CHECK.

### 6.2. `public.theme_suggestions` — ĐÍCH

Mỗi lần đề xuất có 3 chủ đề. Nguồn: v0.6 T-09 (今日のテーマの候補); Q&A表 No.9; Figma SCR-T09 `50:379` nút「選ぶ」. Nhịp đề xuất theo chỉ thị AI, không cố định mỗi ngày ([KS] 確認14).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | |
| `batch_id` | uuid | Không | UNIQUE (`batch_id`, `position`) | Một lần đề xuất |
| `suggested_on` | date | Không | index (`talent_id`, `suggested_on`) | Bổ sung 16/12/2026 (AI Core v1): ngày Nhật của lô; code chỉ cho chọn chủ đề của lô hôm nay |
| `position` | smallint | Không | CHECK 1–3 | |
| `title` | text | Không | | Chủ đề |
| `reason` | text | Có | | Bổ sung 16/12/2026: lý do AI gợi ý (hiện trên thẻ chọn chủ đề) |
| `ai_run_id` | uuid | Không | FK `ai_runs` | |
| `selected_at` | timestamptz | Có | | Lúc talent chọn (lần gần nhất) |
| `deselected_at` | timestamptz | Có | CHECK `deselected_at IS NULL OR selected_at IS NOT NULL`; partial UNIQUE (`batch_id`) `WHERE selected_at IS NOT NULL AND deselected_at IS NULL` | Bổ sung 14/12/2026: talent chọn lại chủ đề khác trong đợt (「テーマから選び直す」, bản mẫu SP3, người dùng chốt). Mỗi đợt tối đa **một chủ đề đang chọn**. Chọn lại chủ đề đã bỏ: `selected_at = now()`, `deselected_at = NULL` |
| +chuẩn | | | | Bảng có cập nhật (`selected_at`, `deselected_at`) nên cần `updated_at`, `version` (QUY_TAC §3, §4) |

Chọn lại chỉ được khi chủ đề đang chọn chưa có bài `scheduled`/`awaiting_approval`/`published` và không có video `generating`/`awaiting_review` (kiểm ở service, `agent_spec/ai-core/TOOLS_AND_COMMANDS.md` §3.1). Bỏ chọn và chọn mới trong một giao dịch; ghi `activity_logs` (`theme.rechoose`). Bản nháp của chủ đề cũ giữ nguyên.

### 6.3. `public.posts` — ĐÍCH

Bài đăng, một dòng từ 投稿案 tới khi kết thúc. Nguồn: báo giá dòng 26, 43, 45, 47; v0.3 T-12, T-16, T-17, M-05, M-09; Q&A表 No.51, 56, 58–61, 63, 71, 86; Figma SCR-T12 `52:439`, SCR-T16 `54:330`, SCR-T17 `54:427`, SCR-M04 `23:814`, SCR-M05 `24:549`, SCR-M08 `24:1387`.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | Gồm tài khoản văn phòng |
| `origin` | text | Không | CHECK `IN ('daily','auto_period')` | Bài hằng ngày hay bài của kỳ đăng tự động (§8.4) |
| `auto_post_period_id` | uuid | Có | FK kép chủ → `auto_post_periods`; có khi và chỉ khi `origin = 'auto_period'` | Kỳ đăng tự động sinh ra bài (§8.4) |
| `theme_suggestion_id` | uuid | Có | FK kép chủ → `theme_suggestions` | |
| `content_type` | text | Không | CHECK `IN ('photo','video')` | |
| `status` | text | Không | CHECK `IN ('draft','awaiting_approval','returned','expired','scheduled','on_hold','published','failed','not_posted')` | 投稿案, 承認待ち, 差し戻し, 期限切れ, 予約済み, 停止中のため保留, 投稿済み, 失敗, 投稿しない |
| `current_revision_id` | bigint | Có | FK kép (`current_revision_id`, `id`) → `post_revisions` (`id`, `post_id`), DEFERRABLE vì tham chiếu vòng (QUY_TAC §10 mục 5) | Bản nội dung đang dùng; FK kép để chỉ trỏ được tới bản của chính bài này |
| `destinations` | text[] | Không | DEFAULT `'{instagram,tiktok,youtube}'`; CHECK `cardinality(destinations) BETWEEN 1 AND 3 AND destinations <@ ARRAY['instagram','tiktok','youtube']::text[]` | Nơi đăng talent chọn ở SCR-T12「投稿先」, giữ theo từng bài; AI sửa bài không đổi cột này. Nơi đăng thật = `destinations` bỏ `youtube` khi bài không có video, rồi bỏ mạng chưa kết nối. Nguồn: OI-306, BR-4-2-08 (PM chốt 16/12/2026, `CR_CANDIDATE`, khách chưa xác nhận); migration: `agent_spec/ai-core/DATABASE_DESIGN.md` §3 mục G |
| `is_approval_requested` | boolean | Không | DEFAULT false | Talent tick「仕事の投稿のため、マネージャーに承認を依頼する」(v0.3 T-12 ❼, Figma SCR-T12) |
| `scheduled_at` | timestamptz | Có | CHECK có khi `status IN ('scheduled','on_hold','awaiting_approval')` | Giờ đăng; AI chọn trong khung giờ ở chỉ thị (Q&A表 No.56) |
| `adopted_at` | timestamptz | Có | | 採用 |
| `not_posted_reason` | text | Có | CHECK có khi và chỉ khi `not_posted`; danh sách `not_adopted`, `no_media`, `stopped`, `payment_waiting` | Chưa 採用 tới giờ (No.71), không có ảnh/video (No.56), đang dừng (No.86), 支払い待ち (No.63, No.86) |
| +chuẩn | | | | |

- Đường chuyển trạng thái theo STATE.POST.01–33 (domain-states.md); kiểm ở service bằng bảng cho phép, cập nhật kèm `WHERE status = :from AND version = :v`.
- **Hủy lịch** (talent: v0.3 T-16 ❹, Figma「取り消す」; manager: v0.3 M-09 ❹): bài quay về `draft`, xóa `scheduled_at` (Q&A表 No.61: bài hủy về 投稿案). Người hủy và thời điểm ghi `activity_logs`. Không giữ dòng「取消済み」riêng: chỉ Figma `1087:22923` có, tài liệu khách không có (OI-228).
- 差し戻し: manager trả lại kèm lý do (v0.3 M-05 ❻, Figma SCR-M05「差し戻す」); talent sửa rồi xin duyệt lại cùng bài (Q&A表 No.58). Lý do ở `post_reviews.reason`.
- Không có `rewrite_count` (AI viết lại không giới hạn: v0.3 T-12 ❺, BR-AI-14). Index: (`talent_id`, `created_at`), partial (`scheduled_at`) `WHERE status = 'scheduled'`.

### 6.4. `public.post_revisions` — ĐÍCH · +log

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `post_id` | uuid | Không | FK kép chủ → `posts`; UNIQUE (`post_id`, `revision_no`); UNIQUE (`id`, `post_id`) làm đích cho các FK kép trỏ về bản nội dung | |
| `talent_id` | uuid | Không | | |
| `revision_no` | integer | Không | CHECK ≥ 1 | |
| `author` | text | Không | CHECK `IN ('ai','talent','ai_ng_rewrite')` | AI viết; talent tự sửa (v0.3 T-12 ❺「文章を自分で直す」, [KS] 確認29, Figma `52:439`); AI viết lại vì từ cấm (Q&A表 No.71) |
| `caption` | text | Không | | |
| `hashtags` | text[] | Không | DEFAULT `'{}'` | |
| `shot_guide` | text | Có | | Hướng dẫn chụp |
| `video_script` | text | Có | | Kịch bản (bài video) |
| `ai_run_id` | uuid | Có | FK `ai_runs`; có khi `author <> 'talent'` | |

### 6.5. `public.post_media` — ĐÍCH

`post_id`, `talent_id`, `media_asset_id` (FK kép chủ tới `posts` và `media_assets`), `position smallint`. PK (`post_id`, `media_asset_id`), UNIQUE (`post_id`, `position`). Không có ảnh/video thì không 採用 được (v0.3 業務要件 4-7, T-12 ❹).

### 6.6. `public.ng_words` và `public.post_ng_checks` — ĐÍCH

Nguồn: v0.3 M-19 (danh sách chung); Q&A表 No.71, No.96; Figma SCR-M18 `27:1660`.

`ng_words`: `id`, `word text` (UNIQUE `lower(btrim(word))`), `created_by_manager_id`, +chuẩn.

`post_ng_checks` (+log), mỗi lần AI kiểm một bản nội dung:

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `post_id` | uuid | Không | FK kép chủ (`post_id`, `talent_id`) → `posts` | |
| `post_revision_id` | bigint | Không | FK kép (`post_revision_id`, `post_id`) → `post_revisions` (`id`, `post_id`) | Bản được kiểm |
| `talent_id` | uuid | Không | | |
| `ng_list_hash` | char(64) | Không | | Băm danh sách từ cấm lúc kiểm: đổi danh sách chỉ áp cho lần kiểm sau (Q&A表 No.96) |
| `result` | text | Không | CHECK `IN ('pass','hit')` | |
| `rewritten_revision_id` | bigint | Có | FK kép (`rewritten_revision_id`, `post_id`) → `post_revisions` (`id`, `post_id`); có khi và chỉ khi `hit` | Bản AI viết lại khi `hit` (không báo manager, Q&A表 No.71) |
| `ai_run_id` | uuid | Không | FK `ai_runs` | |

## 7. SNS, Upload-Post, duyệt

### 7.1. `public.social_accounts` — ĐÍCH

Nguồn: báo giá dòng 31; v0.3 T-07; [KS] 確認10 (một tài khoản mỗi SNS); Q&A表 No.95 (Close: T-07 có nút「接続を解除」, còn bài 予約済み thì hiện danh sách để talent hủy trước); Figma SCR-T07 `48:252` (「つなぐ」「つなぎ直す」), thông báo「YouTube の接続が切れました」ở SCR-T18.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`); UNIQUE (`id`, `talent_id`, `platform`) | UNIQUE ba cột là đích của FK từ `post_deliveries` |
| `talent_id` | uuid | Không | FK `talents` | |
| `platform` | text | Không | CHECK `IN ('instagram','tiktok','youtube')` | |
| `status` | text | Không | CHECK `IN ('connected','lost','disconnected')` | 接続済み / 接続切れ / đã ngắt (接続を解除, No.95) |
| `external_account_ref` | text | Có | | Tài khoản phía SNS (qua Upload-Post) |
| `handle` | text | Có | | Tên @ để hiện trên màn hình; không dùng để so tài khoản (dùng `external_account_ref`). Bổ sung 23/12 |
| `restriction_reason` | text | Có | CHECK `restricted_until IS NULL OR restriction_reason IS NOT NULL` | Lý do Upload-Post tạm dừng tài khoản này. Bổ sung 23/12 |
| `restricted_until` | timestamptz | Có | | Chưa tới mốc này thì không gửi bài lên SNS đó. Bổ sung 23/12 |
| `connected_at`, `lost_at`, `disconnected_at`, `last_checked_at` | timestamptz | Có | | |
| +chuẩn | | | Partial UNIQUE (`talent_id`, `platform`) `WHERE status <> 'disconnected'` | Một tài khoản mỗi SNS; ngắt xong nối tài khoản khác thì tạo dòng mới |

Ngắt kết nối = chuyển `disconnected`, không xóa dòng: `post_deliveries`, `follower_snapshots` đang tham chiếu (FK RESTRICT) và quy tắc không xóa mềm. Còn bài 予約済み trên SNS đó thì chặn (No.95), kiểm ở service.

### 7.2. `public.post_deliveries` — ĐÍCH

Kết quả theo từng SNS; đăng lại chỉ SNS lỗi. Nguồn: báo giá dòng 45, 47; Q&A表 No.59; Figma SCR-T17 (「投稿し直す」, thông báo「TikTok に投稿できませんでした」), SCR-M08 (「予約し直す」).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `post_id` | uuid | Không | FK kép chủ → `posts` | |
| `talent_id` | uuid | Không | | |
| `social_account_id` | uuid | Không | FK (`social_account_id`, `talent_id`, `platform`) → `social_accounts` (`id`, `talent_id`, `platform`) | Cùng chủ và cùng SNS với tài khoản |
| `platform` | text | Không | CHECK 3 SNS; UNIQUE (`post_id`, `platform`, `attempt_no`) | |
| `attempt_no` | integer | Không | CHECK ≥ 1 | Lần đặt lịch thứ mấy (投稿し直す/予約し直す) |
| `operation_id` | uuid | Không | FK `domain_operations`; UNIQUE | Khóa idempotency gửi Upload-Post; một operation ứng với một lần gửi |
| `state` | text | Không | CHECK `IN ('pending','submitted','published','failed','cancel_requested','cancelled','unknown')` | `unknown` thì đối soát, không gửi lại mù (QUY_TAC §6) |
| `provider_job_ref` | text | Có | | ID lịch phía Upload-Post |
| `external_post_ref` | text | Có | | ID bài trên SNS |
| `external_post_url` | text | Có | | Đường dẫn bài đã đăng. Bổ sung 23/12 |
| `scheduled_at` | timestamptz | Không | | |
| `first_sent_at` | timestamptz | Có | | Ghi **trước** khi gọi Upload-Post. `pending` mà đã có giá trị: có thể đã gửi, phải đối soát, không gửi lại mù. Bổ sung 23/12 |
| `published_at` | timestamptz | Có | | |
| `failure_code` | text | Có | | |
| +chuẩn | | | | |

### 7.3. `public.post_reviews` — ĐÍCH · +log

Lịch sử duyệt (F-7-7). Nguồn: báo giá dòng 43; v0.3 M-05 ❺❻; câu v0.6 "差し戻された投稿をタレントが直して承認を依頼し直した場合は、同じ投稿として扱い、承認の履歴を残す"; Figma SCR-M05 (「承認する」「差し戻す」), SCR-T16「マネージャーからの理由を見る」. Yêu cầu duyệt gửi manager phụ trách (Q&A表 No.88).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `post_id` | uuid | Không | FK kép chủ → `posts`; index | |
| `talent_id` | uuid | Không | | |
| `post_revision_id` | bigint | Không | FK kép (`post_revision_id`, `post_id`) → `post_revisions` (`id`, `post_id`) | Bản đã duyệt |
| `decision` | text | Không | CHECK `IN ('approved','returned')` | |
| `reason` | text | Có | CHECK có khi và chỉ khi `returned` | |
| `manager_id` | uuid | Không | FK `managers` | Người đầu tiên thao tác thắng (khóa `posts.version`) |

### 7.4. `app_private.provider_callbacks` — ĐÍCH (kỹ thuật)

Hộp nhận webhook có chữ ký của Upload-Post, fal.ai, cổng thanh toán (phục vụ §7.2, §9.1, §9.2).

| Cột | Kiểu | Null | Ràng buộc |
|---|---|---|---|
| `id` | uuid | Không | PK |
| `provider` | text | Không | CHECK danh sách |
| `provider_event_id` | text | Không | UNIQUE (`provider`, `provider_event_id`) |
| `payload` | jsonb | Không | Không bí mật |
| `processed_at` | timestamptz | Có | |
| `error_code` | text | Có | |
| +chuẩn | | | `created_at` là lúc nhận; bảng có cập nhật (`processed_at`) nên cần `updated_at`, `version` |

## 8. Số liệu, đăng tự động

### 8.1. `public.follower_snapshots` — ĐÍCH · +log

Nguồn: v0.6 "SNS ごとのフォロワー数と、目標に対する割合を、タレントのアプリと管理画面に表示する"; báo giá (kết quả mỗi sáng); Figma SCR-T08 `50:261`, SCR-M07 `24:1063`.

`social_account_id` + `talent_id` (FK kép chủ), `captured_on date` (ngày Nhật), `follower_count integer CHECK ≥ 0`. UNIQUE (`social_account_id`, `captured_on`). Gắn với tài khoản SNS, không gắn thẳng talent (D-14).

### 8.2. `public.post_metric_snapshots` — ĐÍCH · +log

Nguồn: v0.3 T-17 (kết quả bài đã đăng); v0.6 M-07 ❼❽ (diễn biến theo ngày, CSV); Figma SCR-T17 `54:427`.

`post_delivery_id` + `talent_id` (FK kép chủ), `captured_on`, `views`, `likes`, `comments`, `saves`, `shares` (integer, cho phép NULL: chỉ có mục dịch vụ trả về). UNIQUE (`post_delivery_id`, `captured_on`).

### 8.3. `public.goal_achievements` — ĐÍCH · +log

Báo đạt mục tiêu một lần. Nguồn: Q&A表 No.73 (lời nhắn buổi tối báo đạt mục tiêu); Figma SCR-T18 `54:508`.

`talent_id`, `platform`, `target_count`, `follower_snapshot_id` (FK), `achieved_at`. UNIQUE (`talent_id`, `platform`, `target_count`).

### 8.4. `public.auto_post_periods` và `public.auto_post_period_media` — ĐÍCH

自動投稿 (đăng tự động). Nguồn: v0.3 T-10, 別紙A 4-5; [KS] (hai chế độ đăng do talent chọn, kỳ 1–2 tuần, 17/11); Q&A表 No.70, No.83; Figma SCR-T10 `52:329` (「AIコーチと会話してテーマを決める」「写真・動画を追加する」「この内容で始める」).

`auto_post_periods`:

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | |
| `theme` | text | Không | | Chủ đề (quyết qua hội thoại với AIコーチ) |
| `starts_on`, `ends_on` | date | Có | CHECK `ends_on >= starts_on`; CHECK `state = 'draft' OR (starts_on IS NOT NULL AND ends_on IS NOT NULL)` | NULL chỉ khi `draft` |
| `state` | text | Không | CHECK `IN ('draft','scheduled','running','ended')`; partial UNIQUE (`talent_id`) WHERE `state = 'draft'` | `draft` (bổ sung 14/12/2026) = nháp của T-10: chủ đề đã bàn với AIコーチ, chưa bấm 「この内容で始める」 ([v0.6] 7-2, T-10 ❶❷); bấm thì thành `scheduled` hoặc `running` |
| +chuẩn | | | | |

`auto_post_period_media`: `period_id` + `talent_id` (FK kép chủ), `media_asset_id` (FK kép chủ), `used_by_post_id` (cho phép NULL). PK (`period_id`, `media_asset_id`): không dùng một ảnh hai lần trong kỳ (BR-07 của bảng báo giá).

Liên quan: `posts.auto_post_period_id`, giá trị `auto_period` của `posts.origin` (§6.3), `talents.post_confirmation_mode` (C-12). Có cho hai kỳ chồng nhau không: Q&A表 No.70 chưa trả lời, nên DB không đặt ràng buộc này.

## 9. Video, thanh toán, thông báo, cài đặt chung

### 9.1. `public.video_generations` và `public.video_generation_inputs` — ĐÍCH

Nguồn: báo giá (video qua fal.ai, tính phí mỗi lần); v0.3 T-14, T-15; Q&A表 No.62; Figma SCR-T14 `53:350`, SCR-T15 `53:402` (「この動画で投稿案を作る」「作り直す」「使わない」). Bổ sung 14/12/2026: ý tưởng video được lưu trước khi tạo (`planned`) để hiện trong hội thoại kèm giá; talent bấm 「この内容で動画を作る」 thì AIコーチ gọi công cụ tạo ngay (bản mẫu SP3, người dùng chốt; AI Core v1: `agent_spec/ai-core/TOOLS_AND_COMMANDS.md` §3.3–§3.4).

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK; UNIQUE (`id`, `talent_id`) | |
| `talent_id` | uuid | Không | FK `talents` | |
| `plan` | jsonb | Không | CHECK `jsonb_typeof = 'object'`; schema có `schema_version` | 動画の案: tiêu đề, chuyển động từng cảnh |
| `status` | text | Không | CHECK `IN ('planned','superseded','generating','awaiting_review','adopted','discarded','failed')` | 動画の案 (chưa tạo, chưa tính phí), 案 bị thay, 作成中, 確認待ち, 採用済み, 不採用, 失敗. `planned → superseded` khi có ý tưởng mới hoặc chọn lại chủ đề; `planned → generating` khi tạo |
| `theme_suggestion_id` | uuid | Có | FK kép chủ → `theme_suggestions` | Chủ đề của video (để biết video thuộc việc đăng nào trong ngày) |
| `post_id` | uuid | Có | FK kép chủ → `posts` | Bài làm ra ý tưởng (nếu có) |
| `ai_run_id` | uuid | Có | FK `ai_runs` | Lượt AI viết ý tưởng |
| `consent_message_id` | bigint | Có | UNIQUE; FK kép chủ (`consent_message_id`, `talent_id`) → `coach_messages`; CHECK `consent_message_id IS NULL OR status NOT IN ('planned','superseded')` | Tin có nút 「この内容で動画を作る」/「作り直す」 mà talent bấm (`ui_blocks` §5.1); tạo từ màn T-14 thì NULL. UNIQUE: một lần bấm tạo tối đa một video (AI Core v1 chống tạo trùng bằng cột này) |
| `unit_price` | bigint | Không | CHECK ≥ 0 | `planned`: giá 目安 (ước tính) hiện trên thẻ; từ `generating`: giá lúc 依頼, không tính lại. Giá 目安 đặt ở v0.6 M-18 ❺ (BR-BILL-15, Q&A表 No.62) |
| `currency` | char(3) | Không | CHECK `currency = 'JPY'` | Yên Nhật, số mũ 0 |
| `is_billable` | boolean | Không | DEFAULT false | Đặt lúc `generating`. Lỗi thì không tính (Q&A表 No.62); tài khoản văn phòng không thu qua app |
| `remade_from_id` | uuid | Có | FK kép chủ (`remade_from_id`, `talent_id`) → `video_generations` | 作り直す. AI Core v1 không ghi: làm lại = phương án mới, video cũ `discarded` |
| `operation_id` | uuid | Có | FK `domain_operations`; UNIQUE | AI Core v1 để NULL: chống trùng bằng `consent_message_id` và khóa Redis của job fal. Sửa 16/12/2026: bỏ CHECK "có khi không `planned`/`superseded`" |
| `provider_job_ref`, `failure_code` | text | Có | | ID job của fal.ai (webhook tìm video theo cột này); mã hoặc lý do lỗi ngắn (≤ 300 ký tự, code cắt) |
| `result_media_asset_id` | uuid | Có | FK kép chủ → `media_assets`; UNIQUE | |
| `completed_at` | timestamptz | Có | | |
| +chuẩn | | | | |

`video_generation_inputs`: `video_generation_id`, `talent_id`, `media_asset_id` (FK kép chủ), `position`; PK (`video_generation_id`, `media_asset_id`), UNIQUE (`video_generation_id`, `position`). Ảnh gốc của video (1–4 ảnh, kiểm ở service; số ảnh tối đa còn chờ khách: 確認62). Chốt 16/12/2026 giữ bảng này, không dùng cột mảng `source_media_asset_ids` của code mẫu: mảng không có khóa ngoại (QUY_TAC §3). Đổi ảnh khi video còn `planned`: xóa hết dòng rồi thêm lại trong một giao dịch có khóa dòng video; runtime được cấp thêm DELETE trên riêng bảng này.

### 9.2. Thanh toán — ĐÍCH

Nguồn: báo giá (phí tháng + phí video, GMO); [KS] (chu kỳ từ ngày đăng ký); v0.6 11-6 (đổi phương thức và xem lịch sử thu ở màn của dịch vụ thanh toán); Q&A表 No.63, No.86; Figma SCR-T06 `48:69`, SCR-T19 `54:553`.

| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `public.billing_accounts` | `talent_id` (PK, FK), `provider` CHECK, `provider_customer_ref` UNIQUE, `method_status` CHECK (`unregistered`/`registered`/`failed`), `registered_at`, `cycle_anchor_on date`, `billing_stopped_at`, +chuẩn | Không lưu số thẻ. Tài khoản văn phòng không có dòng. STATE.BILL.* |
| `public.billing_charges` | `id`, `talent_id`, `cycle_start_on`, `cycle_end_on`, `kind` CHECK (`monthly_fee`/`video`), `video_generation_id` (FK kép chủ (`video_generation_id`, `talent_id`) → `video_generations`, có khi và chỉ khi `video`), `amount bigint`, `currency` CHECK `= 'JPY'`, `status` CHECK (`pending`/`charged`/`failed`/`waived`), +chuẩn; UNIQUE NULLS NOT DISTINCT (`talent_id`, `cycle_start_on`, `kind`, `video_generation_id`) | Phí tháng không 日割り (tính theo ngày); phí cuối thu ở kỳ kế tiếp (BR-BILL-19) |
| `public.payment_attempts` (+log) | `charge_id` (FK), `operation_id`, `result` CHECK, `provider_payment_ref`, `failure_code` | Thu thất bại → `talents.status = 'payment_waiting'` (Figma SCR-T18「お支払いを確認できませんでした」) |

### 9.3. `public.notifications` và `app_private.push_deliveries` — ĐÍCH

Một bảng cho thông báo của cả talent và manager. Nguồn: báo giá dòng 30 (trong app + Web Push); v0.6 10-3 và M-02 ❸ (manager mở お知らせ thì thành「対応済み」); Figma SCR-T18 `54:508`, SCR-M02 `23:414`, SCR-T06「通知を許可する」.

| Cột | Kiểu | Null | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | PK | |
| `recipient_kind` | text | Không | CHECK `IN ('talent','manager')` | |
| `recipient_talent_id` | uuid | Có | FK `talents`; có khi và chỉ khi `talent` | |
| `recipient_manager_id` | uuid | Có | FK `managers`; có khi và chỉ khi `manager` | Gửi theo người phụ trách (Q&A表 No.88) |
| `subject_talent_id` | uuid | Có | FK `talents` | Talent liên quan |
| `kind` | text | Không | CHECK danh mục thông báo của 要件定義書 | |
| `subject_type`, `subject_id` | text | Có | | Bài, đơn, video… |
| `title`, `body` | text | Không | | Câu chữ do アデッソ cấp |
| `target_path` | text | Có | | Màn mở khi bấm |
| `event_key` | text | Không | UNIQUE (`event_key`, `recipient_kind`, `recipient_talent_id`, `recipient_manager_id`) NULLS NOT DISTINCT | Chống tạo trùng |
| `read_at` | timestamptz | Có | | |
| `handled_at`, `handled_by_manager_id` | | Có | CHECK cùng có/cùng trống | 対応済み. Hai manager cùng bấm: cập nhật kèm `WHERE handled_at IS NULL AND version = :v`, số dòng khác 1 → 409 |
| +chuẩn | | | | Bảng có cập nhật (`read_at`, `handled_at`) nên cần `updated_at`, `version` |

`push_deliveries`: `notification_id`, `subscription_id`, `state` CHECK (`pending`/`sent`/`gone`/`failed`), `attempts` (0–3), `last_error_code`; UNIQUE (`notification_id`, `subscription_id`).

### 9.4. `public.system_settings` — ĐÍCH

全体の設定 (cài đặt chung). Nguồn: v0.3 M-18, 別紙A 7-9; Q&A表 No.62, No.73; Figma SCR-M17 `26:2016` (「全体の設定（時刻と日数）」). Một dòng (`id smallint PK CHECK (id = 1)`):
- `morning_time`, `noon_time`, `evening_time` (`time`, mặc định 08:00/12:00/20:00): M-18 ❶, Q&A表 No.73;
- `media_reminder_hours_before` (2): M-18 ❷, No.73; `coach_no_post_days` (3), `manager_no_post_days` (7): [KS] 確認19; `weekly_review_weekday` (1 = thứ Hai): [YK2] 5-2;
- `video_price_estimate` (`bigint`) + `currency` (`JPY`): M-18 ❺, BR-BILL-15;
- `updated_by_manager_id`, +chuẩn.

Giá thật lúc 依頼 chụp vào `video_generations.unit_price`, không tính lại theo cài đặt hiện tại. Nếu tin nhắn theo giờ làm trước bảng này, BE dùng hằng số bằng các giá trị mặc định ở trên.

## 10. Khác

| Bảng / cột | Nội dung | Nguồn |
|---|---|---|
| Ghi nhớ của AIコーチ — **file, không có bảng** (quyết định 08/12) | Điều AI học được về từng talent lưu trong một file Markdown `talents/<talent_id>/memories.md` trên Storage, mỗi mục một dòng kèm loại, nguồn (`message:<id>` / `post:<id>`) và nhãn「AI の推測」(AI suy luận). Chỉ ghi qua công cụ `memory_note` của AI: **chỉ thêm, không sửa, không xóa**; ghi trong `pg_advisory_xact_lock` theo `talent_id` để hai lượt AI không ghi đè nhau. Xóa 6 tháng sau 利用終了 xóa cùng thư mục talent | Báo giá No.19 (F-3-2「やり取りと実績からの改善」, IN, CONFIRMED); 要件定義書 (24/11) §データ: ノウハウ lưu ở thư mục của từng talent; không có màn |
| Thông tin talent ngoài 5 ô của M-08 — **không có bảng, không có file riêng** | Ngày sinh, lịch xuất hiện… manager nói với AI ở M-17 (đề xuất `talent_profile.update`, ghi sau khi manager xác nhận) hoặc nhập qua ChatGPT (`profile_update`, `chatgpt-mcp-spec` §7): thêm vào ô `profile` của file hồ sơ (§4.4), thành bản mới, 変更の履歴 có dòng `talent.profile_update`. M-08 hiện ngay, manager sửa hay xóa được ở đó. Mâu thuẫn với chỉ thị thì chỉ thị thắng | Q&A表 No.92 (FCP 26/11, Close) |
| `talents.data_purged_at` | Job xóa dữ liệu nghiệp vụ 6 tháng sau 利用終了 (thời điểm lấy từ `talent_status_events`). Giữ `auth.users`, `auth_principals`, `auth_login_identifiers`, dòng `talents` để chặn đăng ký lại (FD-DATA-005). FK RESTRICT đòi xóa theo thứ tự con → cha | [KS] 確認55, 56; v0.6 保存期間; Figma SCR-M10 (chuyển 利用終了) |

## 11. Cách Dexxa dùng tài liệu này và khi nào được làm khác

Tài liệu này là **thiết kế gốc**, không phải bản phải chép từng chữ. Dexxa được làm khác khi gặp tình huống thực tế, theo ba mức:

| Mức | Ví dụ | Cách làm |
|---|---|---|
| **A. Tự quyết, chỉ ghi lại** | Đổi tên cột; thêm cột, index, CHECK; đổi độ dài, giới hạn theo PARAM đã chốt; tách thêm bảng phụ không đổi nghĩa | Ghi vào mục "Khác với 12" của Story Technical Design |
| **B. Tech Lead duyệt trước khi viết migration** | Bỏ hoặc gộp bảng; đổi danh sách trạng thái; đổi quan hệ, khóa duy nhất, FK; cách lưu lịch sử khác §4.7 | Ghi lý do và phương án trong Story Technical Design; Tech Lead duyệt trên Dona |
| **C. Không được làm khác** nếu chưa có quyết định của khách hoặc PM | Trái quy tắc "Phải/Không" của QUY_TAC (RLS, quyền, FK kép chủ, không xóa mềm, không float cho tiền, không bí mật trong DB, operation + outbox); trái quyết định của khách đã ghi ở đây (ví dụ một tài khoản mỗi SNS, kết quả theo từng SNS, giá video chụp lúc 依頼); thêm bảng cho chức năng ở §12 | Hỏi qua Dona (`[BA Gate] Q&A:`), chờ trả lời |

Việc cụ thể:

1. Mỗi Story có DB: dẫn chiếu "theo 12 §x" trong Story Technical Design, kèm mục **"Khác với 12"** (liệt kê từng điểm, mức A/B, lý do; không có thì ghi "Không").
2. C-4: chỉ bỏ trigger bắt buộc người phụ trách khi khách xác nhận「担当なし」và Figma có lựa chọn này. Trước đó, màn SCR-M10 không đưa ra「担当なし」.
3. Task siết ràng buộc: C-3, C-6, C-7 trong một migration (thêm ràng buộc và cột cho phép NULL, kiểm dữ liệu dev trước). C-5 là task riêng, hai bước: gỡ code ghi `guardian_consent` trước, sau đó migration `DROP COLUMN`.
4. Sau mỗi migration merge: báo trên Dona (số PR, migration, danh sách "Khác với 12"). Phía tài liệu sinh lại `05_data_dictionary.md` từ DB thật, sửa tài liệu này theo điểm đã duyệt, đổi nhãn bảng sang **CÓ**, rồi gửi lại bản mới.
5. Thấy tài liệu này sai hoặc thiếu so với BA Spec hay quyết định mới: báo trên Dona, không tự sửa tài liệu này.

## 12. Không thiết kế bảng

Chức năng còn là CR (CR_CANDIDATE trong `scope.md`) chỉ ở mức thay đổi của khách, và điểm không cần cho DB. Khi khách ký CR hoặc quyết định khác, thêm vào tài liệu này theo §11 mục 4.

| Chức năng | Bảng/cột không tạo | Lý do |
|---|---|---|
| チャレンジ (thử thách) (F-3-11) | `challenges`, `challenge_events` | CR_CANDIDATE (Q&A表 No.72) |
| Manager gửi ảnh, video hoặc tạo video thay talent (F-CR06) | `media_assets.uploaded_by_kind`, `uploaded_by_manager_id`; `video_generations.requested_by_kind`, `requested_by_manager_id` | CR_CANDIDATE; Q&A表 No.43 rút phương án này |
| Thu thập xu hướng trên toàn SNS (bài, hashtag, nhạc đang lên) | bảng xu hướng SNS | 要件定義書 (24/11) xếp「SNS 全体で流行しているものの収集」vào「機能を足す」(làm sau). Khác với tin tức trong ngày cho 3 chủ đề (§5.2c, đã có) |
| Talent dừng đăng tự động giữa kỳ | `auto_post_periods.ended_reason` | Thuộc phần CR của F-4-5; nút「自動投稿を止める」chưa có trên Figma (OI-125) |
| Giữ dòng「取消済み」khi hủy lịch | trạng thái `cancelled`, `posts.cancelled_at`, `cancelled_by_kind`, `cancelled_by_id`, `replaced_by_post_id` | Tài liệu khách (Q&A表 No.61) chỉ nói bài hủy về 投稿案; dòng này là quyết định nội bộ OI-228. Hủy lịch ghi `activity_logs`. **Báo PM**: OI-228 đã chọn giữ dòng này cho SCR-M08 |
| Chọn「担当なし」(OI-238) | bỏ trigger ở C-4 | Khách chưa xác nhận; Figma chưa có lựa chọn |
