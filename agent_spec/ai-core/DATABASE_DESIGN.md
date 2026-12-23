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
| `public.posts` | `id`, `talent_id`, `origin` (`daily`; bài của tài khoản văn phòng tạo từ chat Manager là `manager_chat`, §3.4), `content_type` (`photo, video`), `status` (`draft, awaiting_approval, returned, expired, scheduled, on_hold, published, failed, not_posted`), `current_revision_id`, `is_approval_requested`, `scheduled_at`, `adopted_at` | Tạo bài nháp, hẹn giờ, hủy hẹn giờ |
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
-- Mỗi Talent chỉ một run chat đang CHỜ; tin mới gộp vào đó.
DROP INDEX app_private.ai_runs_talent_chat_active_key;
CREATE UNIQUE INDEX ai_runs_talent_chat_pending_key ON app_private.ai_runs (talent_id)
  WHERE kind = 'chat' AND state = 'pending';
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

`SELECT` ở mọi bảng trên (đã có); `INSERT` ở `coach_messages`, `coach_message_attachments`, `post_revisions`, `post_media`, `daily_news`; `INSERT, UPDATE` ở `media_assets`, `posts`, `ai_conversations`, `ai_runs`, `theme_suggestions`, `video_generations`, `business_proposals`; `INSERT, DELETE` ở `video_generation_inputs`, `db_read_logs`; `INSERT, UPDATE (read_at)` ở `notifications`. Phần Manager thêm quyền và bảng riêng ở §3.4.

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

### 3.4. Migration phần Manager

Một migration riêng, chạy sau §3. Thiết kế dùng nó: [MANAGER_DESIGN.md](MANAGER_DESIGN.md). **Chưa áp ở đâu ngoài máy thử:** ngày 23/12/2026 đã áp trên Postgres 16 tạm, sau đủ 33 migration của BE `main` (`d83b6eb`), và 14 phép thử ràng buộc, quyền đều đúng. Chưa thử trên Postgres 17 hay Supabase. Cần duyệt US-25 G-2, US-26 G-6 và G-7 trước khi áp ([MANAGER_DESIGN.md](MANAGER_DESIGN.md) §13).

Trước khi áp trên DB có dữ liệu, kiểm hai điều: không có hai hội thoại `manager` `active` cùng Manager và cùng `talent_id`; mọi dòng `business_proposals` cũ đều có `channel='talent_chat'` và `expires_at`.

```sql
SET LOCAL lock_timeout = '5s';

-- A. Mở ghi cho runtime
DROP TRIGGER IF EXISTS trg_manager_ai_messages_reject_deferred_write ON public.manager_ai_messages;
DROP TRIGGER IF EXISTS trg_business_proposals_reject_deferred_write ON app_private.business_proposals;
DROP TRIGGER IF EXISTS trg_ai_instructions_reject_deferred_write ON public.ai_instructions;
GRANT INSERT, DELETE ON public.manager_ai_messages TO talent_runtime;
GRANT INSERT, UPDATE ON app_private.business_proposals TO talent_runtime;
-- DELETE chỉ dùng khi xóa カテゴリー (OI-353). Không cấp UPDATE scope, category_id, talent_id.
GRANT INSERT, DELETE ON public.ai_instructions TO talent_runtime;
GRANT UPDATE (storage_path, is_enabled, updated_by_manager_id) ON public.ai_instructions TO talent_runtime;

-- B. Một hội thoại mỗi cặp Manager và đối tượng (talent_id NULL = 全体・カテゴリー); một lượt mỗi hội thoại
DROP INDEX app_private.ai_conversations_manager_active_key;
CREATE UNIQUE INDEX ai_conversations_manager_target_active_key
  ON app_private.ai_conversations (manager_id, talent_id) NULLS NOT DISTINCT
  WHERE kind = 'manager' AND state = 'active';
DROP INDEX IF EXISTS app_private.ai_runs_manager_chat_active_key;
CREATE UNIQUE INDEX ai_runs_manager_chat_active_key ON app_private.ai_runs (conversation_id)
  WHERE kind = 'manager_chat' AND state IN ('pending', 'running');
-- Mỗi Manager một lượt「試してみる」cùng lúc
CREATE UNIQUE INDEX ai_runs_instruction_test_running_key ON app_private.ai_runs (manager_id)
  WHERE kind = 'instruction_test' AND state = 'running';
ALTER TABLE app_private.ai_runs
  ADD CONSTRAINT ai_runs_manager_chat_conversation_check
    CHECK (kind <> 'manager_chat' OR conversation_id IS NOT NULL);

-- C. Tin nhắn: thẻ, chỉ xóa được tin quá 1 năm
ALTER TABLE public.manager_ai_messages
  ADD COLUMN ui_blocks jsonb CHECK (ui_blocks IS NULL OR jsonb_typeof(ui_blocks) = 'array');
CREATE INDEX manager_ai_messages_conversation_id_id_idx ON public.manager_ai_messages (conversation_id, id);
DROP POLICY backend_runtime ON public.manager_ai_messages;
CREATE POLICY backend_runtime_select ON public.manager_ai_messages FOR SELECT TO talent_runtime USING (true);
CREATE POLICY backend_runtime_insert ON public.manager_ai_messages FOR INSERT TO talent_runtime WITH CHECK (true);
CREATE POLICY backend_runtime_delete ON public.manager_ai_messages FOR DELETE TO talent_runtime
  USING (created_at < now() - interval '1 year');

-- D. Đề xuất: gắn hội thoại, mỗi hội thoại một đề xuất đang chờ, của Manager không hết hạn
ALTER TABLE app_private.business_proposals
  DROP CONSTRAINT business_proposals_command_type_check,
  ADD CONSTRAINT business_proposals_command_type_check CHECK (command_type IN (
    'talent_profile.update', 'ai_instruction.write', 'post.schedule_change', 'post.publish_now',
    'talent_note.write', 'talent_media.save', 'office_post.create')),
  ALTER COLUMN expires_at DROP NOT NULL,
  ADD COLUMN conversation_id uuid REFERENCES app_private.ai_conversations (id) ON DELETE RESTRICT,
  ADD CONSTRAINT business_proposals_channel_fields_check CHECK (
    (channel = 'manager_chat' AND conversation_id IS NOT NULL)
    OR (channel = 'talent_chat' AND expires_at IS NOT NULL));
CREATE UNIQUE INDEX business_proposals_manager_pending_key ON app_private.business_proposals (conversation_id)
  WHERE channel = 'manager_chat' AND state = 'pending';

-- E. Tệp của chat Manager
CREATE TABLE public.manager_chat_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id uuid NOT NULL REFERENCES public.managers (id) ON DELETE RESTRICT,
  conversation_id uuid NOT NULL REFERENCES app_private.ai_conversations (id) ON DELETE RESTRICT,
  message_id bigint REFERENCES public.manager_ai_messages (id) ON DELETE RESTRICT,
  position smallint CHECK (position BETWEEN 1 AND 10),
  kind text NOT NULL CHECK (kind IN ('image', 'video', 'document')),
  state text NOT NULL DEFAULT 'uploading' CHECK (state IN ('uploading', 'ready', 'failed', 'expired')),
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 255),
  extracted_text text CHECK (char_length(extracted_text) <= 30000),
  is_text_truncated boolean NOT NULL DEFAULT false,
  saved_media_asset_id uuid REFERENCES public.media_assets (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version bigint NOT NULL DEFAULT 1,
  CHECK (starts_with(storage_path, 'manager-chat/' || manager_id || '/')),
  CHECK ((message_id IS NULL) = (position IS NULL)),
  CHECK (extracted_text IS NULL OR (kind = 'document' AND state = 'ready')),
  UNIQUE (message_id, position)
);
CREATE INDEX manager_chat_attachments_conversation_id_idx ON public.manager_chat_attachments (conversation_id);
CREATE INDEX manager_chat_attachments_created_at_idx ON public.manager_chat_attachments (created_at)
  WHERE state <> 'expired';
ALTER TABLE public.manager_chat_attachments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.manager_chat_attachments FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.manager_chat_attachments TO talent_runtime;
GRANT UPDATE (message_id, position, state, mime_type, size_bytes, extracted_text, is_text_truncated, saved_media_asset_id)
  ON public.manager_chat_attachments TO talent_runtime;
CREATE POLICY backend_runtime_select ON public.manager_chat_attachments FOR SELECT TO talent_runtime USING (true);
CREATE POLICY backend_runtime_insert ON public.manager_chat_attachments FOR INSERT TO talent_runtime WITH CHECK (true);
CREATE POLICY backend_runtime_update ON public.manager_chat_attachments FOR UPDATE TO talent_runtime USING (true) WITH CHECK (true);
-- Chỉ xóa được tệp chưa gửi, hoặc dòng quá 1 năm (xóa cùng tin)
CREATE POLICY backend_runtime_delete ON public.manager_chat_attachments FOR DELETE TO talent_runtime
  USING (message_id IS NULL OR created_at < now() - interval '1 year');
CREATE TRIGGER trg_manager_chat_attachments_set_updated_at BEFORE UPDATE ON public.manager_chat_attachments
  FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER trg_manager_chat_attachments_bump_version BEFORE UPDATE ON public.manager_chat_attachments
  FOR EACH ROW EXECUTE FUNCTION app_private.bump_version();

-- F. Ghi chú bổ sung về Talent (BR-AI-27)
CREATE TABLE public.talent_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id uuid NOT NULL REFERENCES public.talents (id) ON DELETE RESTRICT,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 1000),
  updated_by_manager_id uuid NOT NULL REFERENCES public.managers (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version bigint NOT NULL DEFAULT 1
);
CREATE INDEX talent_notes_talent_id_created_at_idx ON public.talent_notes (talent_id, created_at);
ALTER TABLE public.talent_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.talent_notes FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.talent_notes TO talent_runtime;
GRANT UPDATE (content, updated_by_manager_id) ON public.talent_notes TO talent_runtime;
CREATE POLICY backend_runtime ON public.talent_notes TO talent_runtime USING (true) WITH CHECK (true);
CREATE TRIGGER trg_talent_notes_set_updated_at BEFORE UPDATE ON public.talent_notes
  FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER trg_talent_notes_bump_version BEFORE UPDATE ON public.talent_notes
  FOR EACH ROW EXECUTE FUNCTION app_private.bump_version();

-- G. Bài tạo từ chat của Manager
ALTER TABLE public.posts
  DROP CONSTRAINT posts_origin_check,
  ADD CONSTRAINT posts_origin_check CHECK (origin IN ('daily', 'auto_period', 'manager_chat'));
```

| Bảng | Cột phần Manager dùng | Ràng buộc cần nhớ |
|---|---|---|
| `app_private.ai_conversations` | `kind='manager'`, `manager_id`, `talent_id` (NULL = 全体・カテゴリー), `state='active'` | Một dòng `active` mỗi cặp (Manager, đối tượng) |
| `app_private.ai_runs` | `kind` = `manager_chat` (có `conversation_id`) hoặc `instruction_test` (có `manager_id`); `input` chỉ `{messageId}` | Một `manager_chat` `pending`/`running` mỗi hội thoại; một `instruction_test` `running` mỗi Manager |
| `public.manager_ai_messages` | `conversation_id`, `sender`, `body`, `ai_run_id`, `ui_blocks` | Không có `UPDATE`; chỉ xóa được tin quá 1 năm |
| `app_private.business_proposals` | `channel='manager_chat'`, `conversation_id`, `command_type`, `patch`… ([MANAGER_DESIGN.md](MANAGER_DESIGN.md) §6.4) | Một dòng `pending` mỗi hội thoại; `expires_at` NULL |
| `public.manager_chat_attachments` (mới) | Tệp của chat; `saved_media_asset_id` khi đã thành tư liệu | `message_id` và `position` cùng có hoặc cùng trống |
| `public.talent_notes` (mới) | Ghi chú bổ sung, 1–1.000 ký tự | Sửa, xóa theo `version` |
| `public.ai_instructions` | Tạo; sửa `storage_path`, `is_enabled`, `updated_by_manager_id` | Không sửa được đối tượng của chỉ thị |

Bảng `public.talent_notes` mới và cột mới không đưa vào mô tả `sql_read` của Talent: ghi chú đến AIコーチ qua gói ngữ cảnh.

## 4. Bảng của module khác (AI Core chỉ đọc)

Đã có trong repo BE (migration `20261214000000_complete_db_schema`, chi tiết cột ở `database-design/12` §5.3, §6.6, §7.1, §8.1). AIコーチ chỉ đọc; module quản trị và đăng bài ghi (riêng `ai_instructions`: qua hàm lưu chung, [MANAGER_DESIGN.md](MANAGER_DESIGN.md) §10.2).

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
| `ai-instructions/items/<id>/v<N>-<uuid>.md` (`ai_instructions.storage_path`) | Chỉ thị Markdown, chia mục `## テーマ` `## 下書き` `## 動画` `## 投稿時間` `## 毎日の声かけ` `## その他`; đổi nội dung = file mới + tăng `version` | Hàm lưu chung ([MANAGER_DESIGN.md](MANAGER_DESIGN.md) §10.2) |
| `manager-chat/<managerId>/<id>` | Tệp gửi trong chat Manager (`manager_chat_attachments`) | Trình duyệt tải lên qua địa chỉ API cấp |

Link ký: hạn 1 giờ, tạo ngay khi cần (dữ liệu thẻ, danh sách ảnh, ảnh gửi model, ảnh gửi fal.ai). Không ghi link ký vào log hay DB.

## 6. Thời hạn lưu và dọn dẹp

| Dữ liệu | Thời hạn | Cách dọn |
|---|---|---|
| `app_private.db_read_logs` | 7 ngày (`DB_READ_LOG_RETENTION_DAYS`) | Worker mỗi giờ: `DELETE … WHERE id IN (SELECT id … WHERE created_at < now() - make_interval(days => $1) LIMIT 5000)`, lặp tới khi xóa < 5.000 dòng |
| Redis `aic:tx:*` | 36 giờ | TTL |
| Redis `aic:idem:*`, `aic:event:*` | 24 giờ, 7 ngày | TTL |
| Chat Manager: tin 1 năm; tệp 3 tháng; tệp chưa gửi 24 giờ; đề xuất 1 năm | Theo cột trái | Job `ai-chat.retention-purge` ([MANAGER_DESIGN.md](MANAGER_DESIGN.md) §14) **[Chờ duyệt US-26 G-6]** |
| Bảng còn lại và mọi file dưới `talents/<talentId>/` ở Storage (ảnh, video, hồ sơ, `memories.md`), cùng `talent_notes`, chỉ thị của Talent đó (`ai-instructions/items/…`) và hội thoại Manager gắn Talent đó | Theo vòng đời Talent (xóa sau 6 tháng 退会, rút lui) | Module tài khoản, chưa làm; Storage xóa theo tiền tố thư mục (AC-3-1-28) |

## 7. Sau khi đổi schema

1. Áp migration bằng login owner.
2. `npm run ai:sql-schema` → sinh lại `sql-schema.generated.ts` (danh sách bảng/cột trong prompt, [PROMPTS.md](PROMPTS.md) §1.3). Commit file sinh ra. Prompt đổi nên transcript trong ngày tự mở lại.
3. Bảng mới mà `sql_read` cần đọc: thêm vào danh sách bảng đọc được ([HUONG_DAN_MO_RONG.md](HUONG_DAN_MO_RONG.md) §6) rồi làm lại bước 2.
