# AI Core v1 — Cơ sở dữ liệu

Postgres (Supabase) là nguồn sự thật duy nhất. Redis chỉ giữ thứ mất được (transcript trong ngày, trạng thái run, khóa, idempotency; [AI_CORE_ARCHITECTURE.md](AI_CORE_ARCHITECTURE.md) §7). Storage giữ ảnh, video, file trí nhớ, hồ sơ và chỉ thị.

## 1. Nguyên tắc

- **Schema đích của cả hệ thống** là `database-design/12_schema_hoan_chinh.md` (repo tài liệu TalentOS, §5–§9 là phần AI). Repo BE đã tạo mọi bảng của AI Core theo tài liệu đó trong migration `20261214000000_complete_db_schema` (PR #40417; kiểm trên `main` commit `e83b204`, 15/12/2026), nhưng runtime chỉ được `SELECT` và trigger `*_reject_deferred_write` chặn mọi lệnh ghi. AI Core **không tạo lại bảng**: chỉ thêm một migration sửa (§3). Code mẫu chạy trên DB dev dựng bằng file SQL tay, nên tên vài cột khác (§3.3).
- Hai login: owner (`DIRECT_URL`) chỉ để chạy migration và sinh mô tả bảng; runtime (`DATABASE_URL`, thành viên của role `talent_runtime`) cho API và worker. Runtime chỉ có đúng quyền liệt kê ở §3.
- Các bảng đã bật RLS, có policy `backend_runtime … TO talent_runtime USING (true) WITH CHECK (true)`. Cô lập Talent nằm ở code (mọi truy vấn có `talent_id`), không ở RLS ([SECURITY_DESIGN.md](SECURITY_DESIGN.md) §1).
- **Không cấp `DELETE`** cho runtime, trừ `db_read_logs` (dọn theo hạn, §6) và `video_generation_inputs` (đổi ảnh gốc khi video còn `planned`, §3.1).
- Mọi SQL viết tay bằng `$queryRaw`/`$executeRaw` có tham số; không ghép chuỗi.
- Bảng có `version` đều có trigger `set_updated_at`/`bump_version`: `version` luôn thành giá trị cũ + 1 dù code gửi gì, nên code không cần tự tăng (code mẫu tự tăng, vô hại).
- Sau mỗi migration đụng tới bảng `sql_read` đọc được: `npm run ai:sql-schema` (§7).

## 2. Bảng nghiệp vụ AI Core dùng

| Bảng | Cột AI Core dùng | AI Core làm gì |
|---|---|---|
| `public.talents` | `id`, `status` (`before_use, in_use, paused, payment_waiting, ended`), `birth_date`, `display_name` | Đọc. `isMinor` = `birth_date > hôm nay JST − 18 năm`. Chỉ phục vụ Talent `in_use` |
| `public.talent_profiles` | `talent_id`, `storage_path`, `version` | Đọc; nội dung là file JSON ở Storage (§5) |
| `public.follower_goals` | `talent_id`, `platform`, `target_count`, `deadline_on` | Đọc (gói `goals`) |
| `public.categories`, `public.talent_category_memberships` | `id`, `name`, `sort_order`; `talent_id`, `category_id` | Đọc (tin tức theo danh mục, thứ tự chỉ thị) |
| `public.coach_messages` | `id` (bigint), `talent_id`, `sender` (`talent, coach`), `origin_kind` (`chat, scheduled, reminder, review, system`), `body` (Talent ≤ 1.000, coach ≤ 10.000), `ai_run_id`, `conversation_id`, `created_at` + `ui_blocks` (§3) | Ghi tin Talent và coach |
| `public.coach_message_attachments` | `message_id`, `talent_id`, `media_asset_id`, `position` (từ 1) | Ghi ảnh đính kèm tin |
| `public.media_assets` | `id`, `talent_id`, `kind` (`image, video, document`), `source` (`upload, ai_video`), `storage_path` (phải bắt đầu `talents/<talent_id>/`), `mime_type`, `size_bytes`, `state` (`uploading, ready, failed`), `file_name` + 4 cột `ai_*` (§3) | Ghi video AI, ghi kết quả phân tích |
| `public.posts` | `id`, `talent_id`, `origin` (`daily`), `content_type` (`photo, video`), `status` (`draft, awaiting_approval, returned, expired, scheduled, on_hold, published, failed, not_posted`), `current_revision_id`, `is_approval_requested`, `scheduled_at`, `adopted_at` | Tạo bài nháp, hẹn giờ, hủy hẹn giờ |
| `public.post_revisions` | `post_id`, `talent_id`, `revision_no`, `author` (`ai, talent, ai_ng_rewrite`), `caption`, `hashtags`, `shot_guide`, `video_script`, `ai_run_id` (bắt buộc khi `author <> 'talent'`) | Mỗi lần sửa thêm một dòng; `posts.current_revision_id` trỏ bản mới nhất (khóa ngoại hoãn tới cuối giao dịch) |
| `public.post_deliveries`, `public.post_metric_snapshots` | `post_id`, `platform`, `state`, `published_at`, `scheduled_at`, `failure_code`; `post_delivery_id`, `captured_on`, `views`, `likes`, `comments`, `saves`, `shares` | Đọc (gói `results_7d`, thẻ `kpi`). Module đăng bài ghi |

## 3. Migration AI Core

Một migration Prisma (ví dụ `prisma/migrations/<timestamp>_ai_core_writes/migration.sql`), chạy bằng login owner, sau `20261214000000_complete_db_schema`.

```sql
SET LOCAL lock_timeout = '5s';

-- A. Mở ghi cho runtime ở các bảng AI Core ghi
DROP TRIGGER trg_coach_messages_reject_deferred_write ON public.coach_messages;
DROP TRIGGER trg_coach_message_attachments_reject_deferred_write ON public.coach_message_attachments;
DROP TRIGGER trg_media_assets_reject_deferred_write ON public.media_assets;
DROP TRIGGER trg_posts_reject_deferred_write ON public.posts;
DROP TRIGGER trg_post_revisions_reject_deferred_write ON public.post_revisions;
DROP TRIGGER trg_post_media_reject_deferred_write ON public.post_media;
DROP TRIGGER trg_ai_conversations_reject_deferred_write ON app_private.ai_conversations;
DROP TRIGGER trg_ai_runs_reject_deferred_write ON app_private.ai_runs;
DROP TRIGGER trg_daily_news_reject_deferred_write ON public.daily_news;
DROP TRIGGER trg_theme_suggestions_reject_deferred_write ON public.theme_suggestions;
DROP TRIGGER trg_video_generations_reject_deferred_write ON public.video_generations;
DROP TRIGGER trg_video_generation_inputs_reject_deferred_write ON public.video_generation_inputs;
DROP TRIGGER trg_business_proposals_reject_deferred_write ON app_private.business_proposals;
DROP TRIGGER trg_db_read_logs_reject_deferred_write ON app_private.db_read_logs;
DROP TRIGGER trg_notifications_reject_deferred_write ON public.notifications;

GRANT INSERT ON public.coach_messages, public.coach_message_attachments, public.post_revisions,
  public.post_media, public.daily_news TO talent_runtime;
GRANT INSERT, UPDATE ON public.media_assets, public.posts, app_private.ai_conversations, app_private.ai_runs,
  public.theme_suggestions, public.video_generations, app_private.business_proposals TO talent_runtime;
GRANT INSERT, DELETE ON public.video_generation_inputs, app_private.db_read_logs TO talent_runtime;
GRANT INSERT, UPDATE (read_at) ON public.notifications TO talent_runtime;

-- B. Hội thoại trong ngày và run
ALTER TABLE app_private.ai_conversations ALTER COLUMN state SET DEFAULT 'active';

ALTER TABLE app_private.ai_runs
  ALTER COLUMN state SET DEFAULT 'pending',
  ADD COLUMN input jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(input) = 'object'),
  ADD COLUMN guides text[] NOT NULL DEFAULT '{}';
-- Chỉ mục cũ tính cả 'running': tin gửi trong lúc AI đang trả lời không tạo được run (lỗi 500).
-- Mỗi người chỉ một run chat đang CHỜ; tin mới gộp vào đó.
DROP INDEX app_private.ai_runs_talent_chat_active_key;
DROP INDEX app_private.ai_runs_manager_chat_active_key;
CREATE UNIQUE INDEX ai_runs_talent_chat_pending_key ON app_private.ai_runs (talent_id)
  WHERE kind = 'chat' AND state = 'pending';
CREATE UNIQUE INDEX ai_runs_manager_chat_pending_key ON app_private.ai_runs (manager_id)
  WHERE kind = 'manager_chat' AND state = 'pending';
CREATE INDEX ai_runs_talent_id_created_at_idx ON app_private.ai_runs (talent_id, created_at);

ALTER TABLE public.coach_messages
  ADD COLUMN ui_blocks jsonb CHECK (ui_blocks IS NULL OR jsonb_typeof(ui_blocks) = 'array');

-- C. Chủ đề (bảng đang trống vì runtime chưa ghi được, nên thêm cột NOT NULL được)
ALTER TABLE public.theme_suggestions
  ADD COLUMN suggested_on date NOT NULL,
  ADD COLUMN reason text,
  ADD COLUMN deselected_at timestamptz CHECK (deselected_at IS NULL OR selected_at IS NOT NULL);
DROP INDEX public.theme_suggestions_batch_selected_key;
CREATE UNIQUE INDEX theme_suggestions_batch_selected_key ON public.theme_suggestions (batch_id)
  WHERE selected_at IS NOT NULL AND deselected_at IS NULL;
-- Một lô mỗi Talent mỗi ngày: batch chạy lại không tạo lô thứ hai (ghi bằng ON CONFLICT DO NOTHING).
CREATE UNIQUE INDEX theme_suggestions_talent_day_position_key
  ON public.theme_suggestions (talent_id, suggested_on, position);

-- D. Kết quả phân tích ảnh/video
ALTER TABLE public.media_assets
  ADD COLUMN ai_summary text CHECK (ai_summary IS NULL OR char_length(ai_summary) <= 300),
  ADD COLUMN ai_tags text[] CHECK (ai_tags IS NULL OR cardinality(ai_tags) <= 10),
  ADD COLUMN ai_issues text[] CHECK (ai_issues IS NULL OR ai_issues <@ ARRAY['blurry','dark','face_hidden','text_heavy','other']),
  ADD COLUMN ai_analyzed_at timestamptz;

-- E. Video AI: phương án trước khi tạo, nút đồng ý có giá
ALTER TABLE public.video_generations
  DROP CONSTRAINT video_generations_status_check,
  ADD CONSTRAINT video_generations_status_check
    CHECK (status IN ('planned','superseded','generating','awaiting_review','adopted','discarded','failed')),
  ALTER COLUMN currency SET DEFAULT 'JPY',
  ALTER COLUMN is_billable SET DEFAULT false,
  ALTER COLUMN operation_id DROP NOT NULL,
  ADD COLUMN theme_suggestion_id uuid,
  ADD COLUMN post_id uuid,
  ADD COLUMN ai_run_id uuid REFERENCES app_private.ai_runs (id) ON DELETE RESTRICT,
  ADD COLUMN consent_message_id bigint UNIQUE,
  ADD FOREIGN KEY (theme_suggestion_id, talent_id) REFERENCES public.theme_suggestions (id, talent_id) ON DELETE RESTRICT,
  ADD FOREIGN KEY (post_id, talent_id) REFERENCES public.posts (id, talent_id) ON DELETE RESTRICT,
  ADD FOREIGN KEY (consent_message_id, talent_id) REFERENCES public.coach_messages (id, talent_id) ON DELETE RESTRICT,
  -- Có tiền chỉ khi có tin bấm nút đồng ý, và phương án đã rời trạng thái nháp.
  ADD CHECK (consent_message_id IS NULL OR status NOT IN ('planned','superseded'));
CREATE INDEX video_generations_talent_id_created_at_idx ON public.video_generations (talent_id, created_at);

-- F. Thẻ xác nhận, nhật ký sql_read
CREATE INDEX business_proposals_actor_target_pending_idx ON app_private.business_proposals (actor_id, target_id)
  WHERE state = 'pending';
CREATE INDEX db_read_logs_created_at_idx ON app_private.db_read_logs (created_at);

-- G. Nơi đăng theo bài (BR-4-2-08, OI-306); bài có sẵn nhận cả ba. Bỏ trùng ở code.
ALTER TABLE public.posts
  ADD COLUMN destinations text[] NOT NULL DEFAULT '{instagram,tiktok,youtube}'
    CHECK (cardinality(destinations) BETWEEN 1 AND 3
      AND destinations <@ ARRAY['instagram','tiktok','youtube']::text[]);
```

`video_generations.operation_id` để `NULL` trong AI Core v1: chống tạo trùng bằng `consent_message_id` (UNIQUE, một lần bấm một video) và khóa Redis `aic:fal:<videoId>`, không qua `domain_operations`.

**Tạo run chat an toàn khi hai tin tới cùng lúc:**

```sql
INSERT INTO app_private.ai_runs (kind, talent_id, prompt_version, input)
VALUES ('chat', $1, $2, $3)
ON CONFLICT (talent_id) WHERE kind = 'chat' AND state = 'pending' DO NOTHING
RETURNING id;
-- không có dòng trả về → SELECT id … WHERE talent_id=$1 AND kind='chat' AND state='pending' → merged = true
```

### 3.1. Cột AI Core dùng ở các bảng AI

| Bảng | Cột AI Core ghi/đọc | Ràng buộc cần nhớ |
|---|---|---|
| `app_private.ai_conversations` | `id`, `kind` (`daily`), `talent_id`, `day`, `state`, `context_manifest`, `last_input_tokens`, `last_output_tokens`, `closed_at` | `(state <> 'active') = (closed_at IS NOT NULL)`; một hội thoại `active` mỗi Talent mỗi ngày. Cột `engine_ref`, `summary`, `fill_ratio`, `rollover_pending`, `previous_conversation_id` không dùng |
| `app_private.ai_runs` | `id`, `conversation_id`, `talent_id`, `kind` (`chat, scheduled_message, daily_news, daily_themes, media_analysis`), `input`, `state` (`pending, running, succeeded, failed`), `lease_token`, `lease_until`, `prompt_version`, `model`, `context_manifest`, `guides`, `engine_ref` (id response cuối), `error_code`, `finished_at` | `(state = 'running') = (có lease)`: kết thúc hay trả về phải xóa `lease_*`. `daily_news` không có `talent_id`. `manager_id`, `operation_id`, `cancel_requested_at` không dùng |
| `public.theme_suggestions` | `id`, `talent_id`, `batch_id`, `suggested_on`, `position` (1–3), `title`, `reason`, `selected_at`, `deselected_at`, `ai_run_id` (bắt buộc) | Một chủ đề đang chọn mỗi lô; một lô mỗi Talent mỗi ngày (UNIQUE `talent_id, suggested_on, position`) |
| `public.daily_news` | `day`, `category_id` (NULL = chung), `items`, `ai_run_id` | UNIQUE (`day`, `category_id`) |
| `public.post_media` | `post_id`, `talent_id`, `media_asset_id`, `position` | PK (`post_id`, `media_asset_id`): một media không lặp trong bài |
| `public.video_generations` | `id`, `talent_id`, `plan`, `status`, `theme_suggestion_id`, `post_id`, `ai_run_id`, `consent_message_id`, `unit_price`, `currency`, `is_billable`, `provider_job_ref` (id job fal), `failure_code` (mã hoặc lý do ngắn, ≤ 300 ký tự, code cắt), `result_media_asset_id`, `completed_at` | `remade_from_id` không dùng (làm lại = phương án mới) |
| `public.video_generation_inputs` | `video_generation_id`, `talent_id`, `media_asset_id`, `position` (1…số ảnh tối đa của model video) | Ảnh gốc của video, thứ tự theo `position`. Đổi ảnh: trong một giao dịch khóa dòng video (`FOR UPDATE`, phải `planned`), xóa hết rồi thêm lại |
| `app_private.business_proposals` | `id`, `actor_kind` (`talent`), `actor_id`, `channel` (`talent_chat`), `ai_run_id`, `command_type` (`post.schedule_change`), `target_type` (`post`), `target_id`, `base_version` (`posts.version`), `patch`, `payload_hash`, `state`, `decided_by_kind`, `decided_by_id`, `decided_at`, `expires_at` | `ai_run_id`, `payload_hash` (sha256 hex của `patch` dạng JSON), `expires_at` bắt buộc; ba cột `decided_*` cùng có hoặc cùng trống |
| `app_private.db_read_logs` | `actor_kind` (`talent`), `actor_id`, `channel` (`talent_chat`), `talent_id`, `conversation_id`, `ai_run_id`, `tool`, `sql_text`, `is_blocked`, `row_count` | `id` là bigint tự tăng |

### 3.2. Danh sách quyền runtime sau migration

`SELECT` ở mọi bảng trên (đã có); `INSERT` ở `coach_messages`, `coach_message_attachments`, `post_revisions`, `post_media`, `daily_news`; `INSERT, UPDATE` ở `media_assets`, `posts`, `ai_conversations`, `ai_runs`, `theme_suggestions`, `video_generations`, `business_proposals`; `INSERT, DELETE` ở `video_generation_inputs`, `db_read_logs`; `INSERT, UPDATE (read_at)` ở `notifications`. Khi thêm Manager hay MCP: chỉ thêm quyền, không cần đổi bảng.

### 3.3. Chỗ code mẫu phải đổi theo schema này

Code mẫu chạy trên DB dev dựng bằng file SQL tay (`tools/sql/demo-ai-core-v2*.sql`), khác bảng thật ở các điểm sau. **Chưa chạy thật**, kiểm khi dựng:

| Chỗ | Code mẫu | Bản thật |
|---|---|---|
| Ảnh gốc của video | Cột mảng `video_generations.source_media_asset_ids` | Bảng `video_generation_inputs` (`position` 1…n); đọc bằng `array_agg(media_asset_id ORDER BY position)`; `setVideoSource` xóa rồi thêm lại trong giao dịch có khóa dòng video |
| Id job fal | `provider_request_id` | `provider_job_ref` (webhook tìm video theo cột này) |
| Lý do lỗi video | `failure_reason` | `failure_code`, cùng nội dung (mã hoặc lý do ngắn ≤ 300 ký tự) |
| Bản nháp do AI viết | `post_revisions` không ghi `ai_run_id` | Ghi `ai_run_id` = run hiện tại (CHECK bắt buộc khi `author <> 'talent'`) |
| Tạo thẻ xác nhận | Không ghi `ai_run_id`, `payload_hash` | Ghi `ai_run_id` = run hiện tại, `payload_hash`, nên ghi `base_version` = `posts.version` |
| Quyết định thẻ | Chỉ đặt `decided_at` | Đặt cả `decided_by_kind = 'talent'`, `decided_by_id = talentId`, `decided_at` (CHECK cùng có) |
| Chỉ mục run chat | `ai_runs_one_chat … WHERE state IN ('pending','running')` | `ai_runs_talent_chat_pending_key` chỉ trên `pending` (§3) |
| Quyền | `DELETE` ở nhiều bảng cho nút Reset | Như §3.2 |

## 4. Bảng của module khác (AI Core chỉ đọc)

Đã có trong repo BE (migration `20261214000000_complete_db_schema`, chi tiết cột ở `database-design/12` §5.3, §6.6, §7.1, §8.1). Runtime chỉ `SELECT`; module quản trị và đăng bài ghi.

| Bảng | Cột AI Core đọc | Dùng làm gì |
|---|---|---|
| `public.ng_words` | `word` | Một danh sách toàn hệ thống; so khớp sau khi chuẩn hóa ([SECURITY_DESIGN.md](SECURITY_DESIGN.md)) |
| `public.ai_instructions` | `scope` (`global, category, talent`), `category_id`, `talent_id`, `storage_path`, `is_enabled`, `version` | Chỉ lấy `is_enabled = true`; nội dung là file ở Storage (§5) |
| `public.social_accounts` | `id`, `talent_id`, `platform`, `status` | SNS đã nối (gói ngữ cảnh) |
| `public.follower_snapshots` | `social_account_id`, `talent_id`, `captured_on`, `follower_count` | Số follower theo ngày (gói `goals`, thẻ `kpi`) |
| `public.system_settings` | `video_price_estimate`, `currency` | Giá một lần tạo video (JPY, Manager đặt ở M-18), chép vào `video_generations.unit_price` lúc lưu phương án |

## 5. Storage

Một bucket riêng tư `talent-media`. Runtime đọc/ghi bằng service key của BE (chỉ ở server); người dùng chỉ nhận link ký ngắn hạn.

| Đường dẫn | Nội dung | Ai ghi |
|---|---|---|
| `talents/<talentId>/<mediaId>` | Ảnh/video Talent tải lên và video AI (`media_assets.storage_path`) | FE/API khi tải lên; worker khi nhận video fal.ai |
| `talents/<talentId>/memories.md` | Trí nhớ dài hạn: mỗi dòng `- [YYYY-MM-DD] [<loại>] <ghi chú> (source: message:<id>) 「AI の推測」`, chỉ thêm cuối ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §3.8) | Công cụ `memory_note` |
| `talents/<talentId>/profile/v<N>-<uuid>.json` | Hồ sơ Talent: `{schema_version:1, profile, direction, hobbies_skills, future_goals, tone}` (`talent_profiles.storage_path`) | Màn quản trị (module hồ sơ) |
| `ai_instructions.storage_path`, ví dụ `talents/<talentId>/instructions/v<N>.md` | Chỉ thị Markdown, chia mục `## テーマ` `## 下書き` `## 動画` `## 投稿時間` `## 毎日の声かけ` `## その他`; đổi nội dung = file mới + tăng `version` | Màn quản trị (module chỉ thị) |

Link ký: hạn 1 giờ, tạo ngay khi cần (dữ liệu thẻ, danh sách ảnh, ảnh gửi model, ảnh gửi fal.ai). Không ghi link ký vào log hay DB.

## 6. Thời hạn lưu và dọn dẹp

| Dữ liệu | Thời hạn | Cách dọn |
|---|---|---|
| `app_private.db_read_logs` | 7 ngày (`DB_READ_LOG_RETENTION_DAYS`) | Worker mỗi giờ: `DELETE … WHERE id IN (SELECT id … WHERE created_at < now() - make_interval(days => $1) LIMIT 5000)`, lặp tới khi xóa < 5.000 dòng |
| Redis `aic:tx:*` | 36 giờ | TTL |
| Redis `aic:idem:*`, `aic:event:*` | 24 giờ, 7 ngày | TTL |
| Bảng còn lại và mọi file dưới `talents/<talentId>/` ở Storage (ảnh, video, hồ sơ, chỉ thị, `memories.md`) | Theo vòng đời Talent (xóa sau 6 tháng 退会, rút lui) | Module tài khoản, chưa làm; Storage xóa theo tiền tố thư mục (AC-3-1-28) |

## 7. Sau khi đổi schema

1. Áp migration bằng login owner.
2. `npm run ai:sql-schema` → sinh lại `sql-schema.generated.ts` (danh sách bảng/cột trong prompt, [PROMPTS.md](PROMPTS.md) §1.3). Commit file sinh ra. Prompt đổi nên transcript trong ngày tự mở lại.
3. Bảng mới mà `sql_read` cần đọc: thêm vào danh sách bảng đọc được ([HUONG_DAN_MO_RONG.md](HUONG_DAN_MO_RONG.md) §6) rồi làm lại bước 2.
