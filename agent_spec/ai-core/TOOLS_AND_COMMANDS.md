# AI Core v1 — Công cụ của AI và lệnh nghiệp vụ

## 1. Cổng công cụ (`gateway.ts`)

- Công cụ là function tool của Agents SDK, tạo mới cho từng lượt: `agentTools({db, redis}, talentId)`. **`talentId` đóng trong closure, không phải tham số**; AI không chỉ định được Talent khác.
- Schema tham số là JSON Schema **không strict** (`strict:false`, `additionalProperties:true`) vì có trường tùy chọn. Trường bắt buộc kiểm trong code: thiếu, rỗng hoặc `null` (trừ trường cho phép null) → `{ok:false, code:'INPUT_INVALID', retryable:true, issues:[{path, message:'必須'}]}` để model gọi lại cho đúng.
- Tham số của mọi công cụ trừ `sql_read` được kiểm từ cấm (JSON hóa toàn bộ tham số) → `{ok:false, code:'NG_WORD', retryable:true, words, message:'この言葉を使わずに書き直して、もう一度呼ぶ'}` (viết lại không dùng từ này rồi gọi lại).
- Run hiện tại đọc từ Redis: `aic:thread-run:<talentId>` → `aic:run:<runId>` (`{runId, talentId, answeredMessageIds, cards}`); không có → `null` (công cụ cần run trả `NO_ACTIVE_TURN`).
- Công cụ ghi thành công (mọi công cụ trừ `ui_show`, `sql_read`) → kết quả kèm `flow: {stage, allowedActions}` mới, để `ui_show` ngay sau đó chọn nút đúng.
- `CommandError(code)` → `{ok:false, code}`; lỗi khác → log và `{ok:false, code:'INTERNAL_ERROR'}`. Kết quả trả model dưới dạng chuỗi JSON.
- Không có `SUPABASE_MCP_TOKEN` → không đưa `sql_read` cho model (và prompt bỏ luật về nó, [PROMPTS.md](PROMPTS.md) §1).
- Log mỗi lần gọi `[tools] <tên> → ok|<mã>`.

## 2. Mười công cụ

Mô tả (description) là chữ gửi cho model, giữ nguyên văn tiếng Nhật; dòng tiếng Việt bên dưới là nghĩa.

### 2.1. `theme_choose`

- Mô tả: `今日のテーマ候補から1つ選ぶ（選び直しも同じ）。` (chọn một chủ đề trong danh sách hôm nay; chọn lại cũng dùng công cụ này)
- Tham số: `suggestionId` (uuid, bắt buộc).
- Kiểm `isAllowed(flow, 'choose_theme')`, không được → `THEME_ALREADY_CHOSEN`. Gọi `chooseTheme` (§3.1).
- Trả `{ok, suggestionId, title}`.

### 2.2. `draft_create`

- Mô tả: `書いた投稿案（キャプション・ハッシュタグ・撮影のポイント）を保存する。写真・動画は mediaAssetIds で渡す。` (lưu bản nháp đã viết; ảnh/video truyền bằng `mediaAssetIds`)
- Tham số: `contentType` (`photo|video`, bắt buộc), `caption` (1–2200, bắt buộc), `hashtags` (≤ 30, bắt buộc; bỏ dấu `#` đầu), `shotGuide` (≤ 2000), `videoScript` (≤ 4000), `mediaAssetIds` (≤ 10 uuid), `themeSuggestionId` (bỏ qua).
- Gọi `createDraft` (§3.2). Trả `{ok, postId, revisionNo:1}`.

### 2.3. `draft_revise`

- Mô tả: `投稿案を直す。送らない項目は今のまま。` (sửa bản nháp; trường không gửi giữ nguyên)
- Tham số: `postId` (bắt buộc), `caption`, `hashtags`, `shotGuide`, `videoScript`.
- Gọi `reviseDraft` (§3.2). Trả `{ok, postId, revisionNo}`. Không giới hạn số lần.

### 2.4. `memory_note`

- Mô tả: `タレントが話した、長く覚えておく価値のあること（好み・苦手・予定・目標・スタイル）を日本語の1行で記録する。<data name="memories"> とプロフィールに同じ意味のことがあれば記録しない。` (ghi một dòng tiếng Nhật điều đáng nhớ lâu Talent nói; đã có cùng nghĩa trong trí nhớ/hồ sơ thì không ghi)
- Tham số (đều bắt buộc):
  - `kind`: `preference|fact|goal|style|other`.
  - `text`: 1–300 ký tự; mô tả `必ず日本語（会話がベトナム語でも）。呼ぶ前に <data name="memories"> を見て、同じ意味の行があれば呼ばない。` (luôn tiếng Nhật dù hội thoại tiếng Việt; xem trí nhớ trước, có dòng cùng nghĩa thì không gọi).
  - `duplicateOf`: số nguyên hoặc `null`; mô tả `<data name="memories"> に同じ意味の行があれば、その行の番号（言葉や言語が違っても同じ意味なら）。なければ null。番号を入れたら記録されない。` (số dòng trùng nghĩa dù khác chữ/khác ngôn ngữ; có số thì không ghi).
- `duplicateOf` là số → `{ok, written:false, duplicateOf}` (không ghi: code không tự thấy được trùng nghĩa).
- Nguồn = tin Talent cuối cùng của lượt (`answeredMessageIds` cuối), không lấy từ model; không có (lượt tác vụ) → `NO_SOURCE_MESSAGE`.
- Gọi `appendMemory` (§3.8). Trả `{ok, written}`.

### 2.5. `video_plan_save`

- Mô tả: `動画の案を保存して値段を返す。まだ動画は作らず、料金もかからない。保存したら ui_show video_plan で見せる。作り直し（regenerate）もまずこれで案を保存し直す。` (lưu phương án video, trả giá; chưa tạo, chưa tính tiền; lưu xong hiện thẻ `video_plan`; làm lại cũng lưu lại phương án trước)
- Tham số: `plan` (bắt buộc), `sourceMediaAssetIds` (1–`falMaxImages(FAL_VIDEO_MODEL)` uuid, bắt buộc; Kling O3 Pro: 4), `postId`, `themeSuggestionId`.
  - `plan = {title ≤ 60, prompt ≤ 1500, scenes[1..6]: {order, description, motion, durationSec 1–10}}`.
  - Mô tả của `prompt`: `動画を作るモデルに渡す英語の指示。写真（何枚でも）の人やものを主役に、全部の場面の動き・カメラ・雰囲気を時間順に1つにまとめる。最後に音（その場の音・効果音）を1文で書く。音楽・歌・セリフは入れない。文字・ロゴは入れない。` (lệnh tiếng Anh cho model video: người hoặc vật trong các ảnh là chính, gộp chuyển động, máy quay, không khí của mọi cảnh theo thời gian; câu cuối tả âm thanh tại chỗ hoặc hiệu ứng; không nhạc, hát, lời thoại; không chữ, không logo).
- Chỉ ở giai đoạn `theme_pending`, `theme_chosen`, `draft_ready`, `video_quote`, `video_review`, `video_discarded`, `scheduled`, `idle`; khác → `ACTION_NOT_ALLOWED`.
- `themeSuggestionId` **lấy từ giai đoạn** (chủ đề đang chọn), chỉ khi không có mới dùng của model. Thiếu bước này thì phương án không gắn chủ đề, giai đoạn không thấy nó và `proceed_plan` bị từ chối.
- Gọi `saveVideoPlan` (§3.3). Trả `{ok, videoPlanId, unitPrice, currency:'JPY'}`.

### 2.6. `video_generate`

- Mô tả: `動画を作る（料金がかかる）。タレントが値段つきのカード（video_confirm）のボタン confirm_video を押した <user_action> に答えるときだけ呼ぶ。` (tạo video, tốn tiền; chỉ gọi khi trả lời việc Talent bấm `confirm_video` trên thẻ có giá)
- Tham số: `videoPlanId` (bắt buộc).
- **Kiểm đồng ý:** trong các tin Talent mà lượt này trả lời (`answeredMessageIds`), có tin ≤ 600 giây tuổi chứa khối `{kind:'action', action:'confirm_video', refId: videoPlanId}`. Không có → `CONSENT_REQUIRED`.
- Gọi `generateVideo` với id tin đó (§3.4). Trả `{ok, videoGenerationId, status:'generating', replayed}`.

### 2.7. `video_review_decide`

- Mô tả: `できた動画を使うか（use）、使わないか（discard）を決める。タレントが文字ではっきり言ったときだけ。discard は元に戻せない。use のあとは、その動画で draft_create する。` (quyết dùng hay bỏ video đã xong; chỉ khi Talent nói rõ bằng chữ; bỏ thì không quay lại; dùng xong thì `draft_create` với video đó)
- Tham số: `videoGenerationId`, `decision` (`use|discard`).
- Gọi `useVideo`/`discardVideo` (§3.4). Trả `{ok, videoGenerationId, decision}`.

### 2.8. `post_schedule`

- Mô tả: `予約（adopt）または予約の取り消し（cancel）の確認カードを作る。タレントが「はい」を押すまで実行されない。作ったら ui_show proposal で見せる。` (tạo thẻ xác nhận đặt lịch hoặc huỷ lịch; Talent bấm "có" mới chạy; tạo xong hiện thẻ `proposal`)
- Tham số: `postId`, `action` (`adopt|cancel`), `requestApproval` (boolean).
- Gọi `prepareProposal` (§3.5). Trả `{ok, proposalId, expiresAt}`.
- Không nạp khi `ENABLE_POST_SCHEDULE` tắt ([FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §2).

### 2.9. `sql_read`

- Mô tả: `DB を読む（SELECT だけ）。テーブル名にはスキーマを付け、WHERE に「<テーブル>.talent_id = '<talentId>'」を AND で入れる。結果は最大100行。` (đọc DB, chỉ SELECT; tên bảng kèm schema; WHERE có điều kiện chủ sở hữu nối bằng AND; tối đa 100 dòng)
- Tham số: `query` (1–8000 ký tự). Chi tiết §5.

### 2.10. `ui_show`

- Mô tả: `会話にカードとボタンを出す。actions は <data name="flow"> の allowedActions からだけ選ぶ（0〜3個）。文言は渡さない。` (hiện thẻ và nút; nút chỉ chọn trong `allowedActions`, 0–3 cái; không truyền chữ)
- Tham số: `card` (một trong 11 loại, bắt buộc), `refId`, `actions` (≤ 3).
- Kiểm theo thứ tự:
  1. Không có run → `NO_ACTIVE_TURN`.
  2. Đã hiện 3 thẻ → `INPUT_INVALID`.
  3. Tính lại giai đoạn. `refId` rỗng thì lấy mặc định: `draft`/`schedule_info`/`choices` → bài hôm nay; `video_*` → video hôm nay.
  4. Nút không được phép → `{ok:false, code:'ACTION_NOT_ALLOWED', actions, allowedActions}`.
  5. Bản ghi không phải của Talent → `NOT_FOUND`. `upload`, `choices`, `theme_pick` không cần bản ghi; `proposal` phải có `actor_id` = Talent.
  6. `theme_pick` mà hôm nay chưa có lô → `NOT_FOUND`.
  7. `dayEnded` và thẻ khác `theme_pick` → `DAY_ENDED`.
- Thành công: `refId` của `theme_pick` = `batchId`; tăng đếm thẻ; `RPUSH aic:run-cards:<runId>`; phát sự kiện SSE `card`. Trả `{ok, shown}`.
- `ui_show` thành công làm run dừng ngay ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §2.1).

### Mã lỗi công cụ

| Mã | Khi nào | `retryable` |
|---|---|---|
| `INPUT_INVALID` | Thiếu trường bắt buộc, quá 3 thẻ | có (thiếu trường) |
| `NG_WORD` | Tham số có từ cấm | có |
| `NOT_FOUND` | Bản ghi không có hoặc không của Talent | — |
| `ACTION_NOT_ALLOWED` | Nút/giai đoạn không cho phép | — |
| `THEME_ALREADY_CHOSEN`, `POST_NOT_EDITABLE`, `MEDIA_REQUIRED` | Trạng thái không cho phép | — |
| `THEME_EXPIRED` | Chủ đề không phải của hôm nay (JST) | — |
| `SCHEDULING_DISABLED` | Đặt lịch đang tắt (Sprint 3) | — |
| `CONSENT_REQUIRED` | Chưa bấm nút có giá trong lượt này | — |
| `VIDEO_PRICE_CHANGED` | Giá đã đổi so với lúc báo giá | — |
| `VIDEO_NEEDS_PHOTO`, `VIDEO_FAILED` | Không gửi được cho fal.ai | — |
| `DAY_ENDED` | Talent đã bấm `end_day` | — |
| `NO_ACTIVE_TURN`, `NO_SOURCE_MESSAGE` | Gọi ngoài lượt chat | — |
| `RATE_LIMITED` | Quá số `sql_read` mỗi run | không |
| `SQL_BLOCKED` (kèm `reason`) | Bộ lọc SQL chặn | — |
| `DB_READ_BUSY`, `TIMEOUT` | Supabase MCP bận/chậm | có |
| `DB_READ_FAILED` (kèm `message` đã làm sạch) | Lỗi Postgres/MCP | không |
| `UNKNOWN_TOOL`, `INTERNAL_ERROR` | — | — |

## 3. Lệnh nghiệp vụ (`commands.ts`)

Dùng chung cho công cụ AI và REST màn hình. Lỗi ném `CommandError(code)`. Mọi truy vấn đều có `talent_id = <Talent>`.

### 3.1. Chủ đề

`chooseTheme(talentId, suggestionId)`: chủ đề phải của Talent (`NOT_FOUND`) và có `suggested_on` = hôm nay JST (`THEME_EXPIRED`; FE hiện「このテーマは終了しました」, AC-4-1-18). Chọn lại đúng cái đang chọn thì không làm gì. Trong một giao dịch: cái cũ `deselected_at = now()`; các video `planned` của chủ đề cũ → `superseded`; cái mới `selected_at = now(), deselected_at = NULL`. Có tăng `version` ở các bảng có cột này.

### 3.2. Bản nháp

- `createDraft(input)`:
  - Media phải đủ và `ready` của Talent (`NOT_FOUND`), tối đa 10 (`INPUT_INVALID`).
  - `content_type`: không có media → theo model; có video → `video`; chỉ ảnh → `photo`.
  - Một giao dịch:
    - `posts (origin 'daily', status 'draft')`, `theme_suggestion_id` = chủ đề đang chọn hôm nay của cùng Talent (`theme_suggestions` có `talent_id` = Talent của run, `suggested_on` = hôm nay JST, `selected_at IS NOT NULL`, `deselected_at IS NULL`), đọc trong chính giao dịch này; không có (Talent tự nêu chủ đề ngoài bộ, hoặc chưa chọn) → `NULL`, bài vẫn được tạo, thẻ bài lấy dòng đầu của caption làm tiêu đề. Không nhận id chủ đề từ tham số của AI (quyết định Q1 = A, Lê Thanh Hải 17/12/2026, Dona #40385, #40808);
    - `post_revisions` số 1, `author 'ai'`, `ai_run_id` = run hiện tại; `posts.current_revision_id`;
    - `post_media` vị trí 1…n;
    - video AI `adopted` chưa gắn bài mà có `result_media_asset_id` trong danh sách media → gắn `post_id`.
- `reviseDraft(postId, patch)`: bài phải `draft`/`returned` (`POST_NOT_EDITABLE`). Bản mới = bản hiện tại + các trường gửi; `revision_no = max + 1`, `author 'ai'`, `ai_run_id` = run hiện tại; cập nhật `current_revision_id`.
- `talentEditDraft(postId, caption, hashtags)` (REST, Talent tự sửa, không giới hạn): như trên, `author 'talent'`, giữ gợi ý chụp và kịch bản.
- `setPostDestinations(postId, platforms)` (REST, T-12): bài phải `draft`/`returned` (`POST_NOT_EDITABLE`); ghi `posts.destinations` (bỏ trùng), tăng `version`. AI sửa bài không đổi cột này.

### 3.3. Phương án video

`saveVideoPlan({themeSuggestionId?, postId?, plan, sourceMediaAssetIds})`:

1. Ảnh gốc phải đủ, của Talent, đều là `image` (`NOT_FOUND`); chủ đề (nếu có) phải trong lô hôm nay.
2. Một giao dịch:
   - mọi video `planned` của Talent → `superseded`;
   - video `awaiting_review` → `discarded` (làm lại: video cũ vẫn tính phí, vẫn nằm trong "đã gửi");
   - thêm `video_generations (status 'planned', plan, theme_suggestion_id, post_id, ai_run_id, unit_price)`, `unit_price` = `system_settings.video_price_estimate` đọc lúc này và mỗi ảnh gốc một dòng `video_generation_inputs (position 1…n)`.
3. Trả `{videoPlanId, unitPrice}`.

`setVideoSource(videoId, mediaIds)` (REST, Talent chọn ảnh gốc): 1–`falMaxImages` ảnh của Talent; chỉ khi video `planned` (`ACTION_NOT_ALLOWED`). Một giao dịch: khóa dòng video (`SELECT … FOR UPDATE`), xóa hết `video_generation_inputs` của video rồi thêm lại theo thứ tự.

### 3.4. Tạo video và vòng đời

`generateVideo({videoPlanId, consentMessageId})`:

1. Đã có video mang `consent_message_id` này → trả nó, `replayed:true` (một lần bấm tạo tối đa một video).
2. Phương án phải có (`NOT_FOUND`), đang `planned` (`CONSENT_REQUIRED`), giá = `system_settings.video_price_estimate` hiện hành (`VIDEO_PRICE_CHANGED`).
3. `UPDATE … SET status='generating', consent_message_id, is_billable=true WHERE status='planned'` (tính phí từ lần đầu, kể cả làm lại).
4. Không có `FAL_KEY` → `ZADD aic:video-due <now + FAKE_VIDEO_SECONDS> "<talentId>:<videoId>"`. Có → gửi fal.ai (dưới).

Gửi fal.ai (`submitToFal`):

- Lấy mọi ảnh trong `video_generation_inputs` theo `position`, tối đa `falMaxImages(FAL_VIDEO_MODEL)` (model chỉ nhận 1 ảnh thì lấy ảnh đầu); không có → video `failed NO_SOURCE_PHOTO`, ném `VIDEO_NEEDS_PHOTO`.
- Link ký 1 giờ cho từng ảnh (không log). fal.ai xếp hàng, nên link phải sống lâu hơn thời gian chờ.
- `falSubmit` một lần (§4); thành công:
  - ghi `provider_job_ref` (id job của fal);
  - `SET aic:fal:<videoId>` (2 ngày);
  - `ZADD aic:video-due`: 2 phút nếu có webhook, 10 giây nếu không.
- Lỗi gửi → video `failed` với mã (`SUBMIT_REJECTED`/`SUBMISSION_UNKNOWN`/`PROVIDER_BUSY`/`PROVIDER_QUOTA`), `is_billable=false`, ném `VIDEO_FAILED`. **Không gửi lại khi không rõ kết quả** (có thể đã tạo một job tốn tiền).

Vòng kiểm của worker (mỗi 2 giây, `start.ts`): lấy các mục `aic:video-due` đến hạn, xóa khỏi tập, có `aic:fal:<videoId>` thì `checkFalVideo`, không thì `finishFakeVideo`.

`checkFalVideo`:

1. Video không còn `generating`: nếu `failed` với `failure_code='TIMEOUT'` thì xử lý như **video về muộn** (dưới); còn lại bỏ qua.
2. Quá `FAL_JOB_TIMEOUT_SECONDS` từ lúc gửi → thất bại `TIMEOUT`. Vẫn giữ `aic:fal:<videoId>` để nhận video về muộn: có webhook thì chờ webhook; không có thì kiểm lại mỗi 2 phút tới khi job fal kết thúc hoặc quá 24 giờ.
3. Có `aic:fal-hook:<videoId>` (webhook đã về) thì dùng; không thì `falPoll`. Lỗi mạng → kiểm lại sau 20 giây.
4. `waiting` → kiểm lại; `failed` → thất bại với lý do.
5. `done` → `falDownload` → `attachVideo`. Lỗi tải → thất bại.

Thất bại (`failFalVideo`):

- `status='failed'`, `is_billable=false`, `failure_code` (mã hoặc lý do ngắn, cắt còn ≤ 300 ký tự).
- Sự kiện `video.failed:<videoId>`: "Lần này chưa tạo được video. Video này không tính phí. Bạn có thể sửa kế hoạch rồi thử lại, hoặc tự quay video nhé." + thẻ `upload {actions:['self_video','make_video_plan']}`. Riêng `PROVIDER_BUSY`, `PROVIDER_QUOTA`: "Hệ thống làm video đang bận nên lần này chưa tạo được. Video này không tính phí. Bạn thử lại sau ít phút, hoặc tự quay video nhé." (cùng thẻ). Không nói chuyện hết tiền với Talent.
- `PROVIDER_QUOTA`: báo mọi Manager đang hoạt động (`public.notifications`, `recipient_kind 'manager'`, `kind 'system_alert'`, `event_key 'fal.quota:<ngày JST>'`, chữ: cần nạp tiền tài khoản fal.ai) và ghi log `error`; khóa `SET aic:alert:fal-quota 1 EX 3600 NX` để một giờ báo tối đa một lần. `kind 'system_alert'` chưa có trong danh sách loại thông báo của US-24: thêm khi làm.
- Cùng giao dịch đổi trạng thái: ghi `public.notifications` (`recipient_kind 'talent'`, `kind 'video_failed'`, `subject_type 'video_generation'`, `subject_id` = id video, `target_path`, `event_key 'video.failed:<videoId>'`; chữ theo US-24).

`attachVideo(bytes, mime)`:

1. Ghi Storage `talents/<talentId>/<mediaId mới>`.
2. Một giao dịch:
   - `media_assets (kind 'video', source 'ai_video', state 'ready')`;
   - video → `awaiting_review`, `result_media_asset_id`;
   - `public.notifications` `kind 'video_completed'`, `event_key 'video.completed:<videoId>'` (các cột khác như khi lỗi; chữ theo US-24).
3. Đẩy run `media_analysis` cho video mới (để lượt viết bài sau biết video có gì).
4. Sự kiện `video.completed:<videoId>`: "Video xong rồi! Bạn xem thử nhé." + thẻ `video_review {use_video, regenerate, discard}`.

`finishFakeVideo`: như trên với file video mẫu của repo.

**Video về muộn** (BR-6-1-05): video `failed` vì `TIMEOUT` mà fal.ai vẫn trả kết quả → `falDownload` → `attachVideo` với điều kiện `WHERE status='failed' AND failure_code='TIMEOUT'`: chuyển `awaiting_review`, `failure_code = NULL`, `is_billable` như video tạo thành công; ghi thông báo và sự kiện `video.completed` như trên. Thông báo lỗi cũ giữ nguyên. Lỗi khác (fal từ chối, lỗi tải) vẫn `failed`.

`useVideo`: `awaiting_review` → `adopted`; `adopted` hoặc `discarded` → giữ nguyên, vẫn trả ok để AI tạo thêm một bài mới với video đó (BR-5-3-02). `discardVideo`: `status IN ('awaiting_review','discarded')` → `discarded` (gọi lại vẫn được, REST bấm trước, AI gọi sau). Khác → `ACTION_NOT_ALLOWED`.

### 3.5. Đề xuất (thẻ xác nhận)

`prepareProposal({postId, action, requestApproval})`:

1. `adopt` cần bài `draft`/`returned`; `cancel` cần `scheduled`/`awaiting_approval` (`POST_NOT_EDITABLE`).
2. Một giao dịch:
   - đề xuất `pending` cũ cùng bài của Talent → `expired`;
   - thêm `business_proposals` với `actor_kind 'talent'`, `channel 'talent_chat'`, `command_type 'post.schedule_change'`, `target_type 'post'`, `patch {action, requestApproval}`, `ai_run_id` = run hiện tại, `base_version` = `posts.version`, `payload_hash` = sha256 hex của `patch` dạng JSON và hạn 10 phút.

`decideProposal(proposalId, accept)` (REST):

1. Kiểm: phải của Talent (`NOT_FOUND`), đang `pending` (`PROPOSAL_ALREADY_DECIDED`), chưa hết hạn (quá hạn → `expired`, `PROPOSAL_EXPIRED`).
2. Đặt `confirmed`/`rejected`, `decided_by_kind='talent'`, `decided_by_id`, `decided_at` bằng `UPDATE … WHERE id=$1 AND state='pending'`; 0 dòng → `PROPOSAL_ALREADY_DECIDED` (hai lần bấm cùng lúc chỉ một lần chạy).
3. `confirmed` thì chạy `adoptPost` hoặc `cancelPost`. Bước 2 và 3 nên cùng một giao dịch; code mẫu chạy tách và không có điều kiện `state='pending'` ở bước 2 (giới hạn đã biết, [SECURITY_DESIGN.md](SECURITY_DESIGN.md) §8).

### 3.6. Đặt lịch và huỷ

`adoptPost(postId, requestApproval)` (từ đề xuất hoặc REST màn hình bản nháp):

1. Bài phải `draft`/`returned` (`POST_NOT_EDITABLE`), có media (`MEDIA_REQUIRED`).
2. Giờ đăng = `nextPostTime()`: 19:00 JST gần nhất cách ít nhất 30 phút (tạm thay cho việc AI chọn giờ).
3. Mọi video `planned` của Talent → `superseded` (để giai đoạn không kẹt ở `video_quote`).
4. Bài → `scheduled` (hoặc `awaiting_approval` nếu xin duyệt), `scheduled_at`, `adopted_at`, `is_approval_requested`.
5. Sự kiện `post.scheduled:<postId>:<thời điểm>`: "Đặt lịch xong rồi! Mỗi SNS sẽ đăng theo giờ bên dưới nhé." (xin duyệt: "Momo đã nhờ manager duyệt rồi. Duyệt xong, bài sẽ được đặt lịch theo giờ bên dưới nhé.") + thẻ `schedule_info`.
6. Sự kiện `post.next:<postId>:<thời điểm>` hỏi bước tiếp. Đếm số bài `daily` đã đặt lịch/chờ duyệt hôm nay:

| Tình huống | Câu | Nút |
|---|---|---|
| Bài đầu, là ảnh, `make_video_same_theme` được phép | "Cùng chủ đề này, bạn đăng thêm video nữa không? Dùng luôn ảnh vừa gửi nên không cần tải lên lại đâu." | `make_video_same_theme`, `end_day` |
| Bài đầu, khác | "Tuyệt lắm! Bạn muốn đăng thêm một chủ đề khác không?" | `another_theme`, `end_day` |
| Bài thứ hai trở đi | "Sáng mai Momo sẽ báo kết quả nhé. Hôm nay bạn vất vả rồi!" | `open_schedule` |

(thẻ `choices`, `refId = postId`)

`cancelPost(postId)`: `scheduled`/`awaiting_approval` → `draft`, xóa `scheduled_at`, `adopted_at` (`POST_NOT_EDITABLE` nếu không khớp); sự kiện "Đã huỷ lịch đăng."

Giờ từng SNS hiển thị (tạm): Instagram = giờ đăng, TikTok +30 phút, YouTube +60 phút; bài ảnh không đăng YouTube.

### 3.7. Sự kiện hội thoại

Xem [AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §11. Khóa sự kiện: `run.failed:<runId>`, `video.failed:<videoId>`, `video.completed:<videoId>`, `post.scheduled:<postId>:<ms>`, `post.next:<postId>:<ms>`, `post.cancelled:<postId>:<ms>`.

### 3.8. Trí nhớ dài hạn

- File `talents/<talentId>/memories.md` trong Storage, chỉ ghi thêm.
- Mỗi dòng: `- [YYYY-MM-DD] [<kind>] <text> (source: message:<id>) 「AI の推測」` (nhãn "suy đoán của AI"). `text` gộp khoảng trắng về một, cắt 300 điểm mã.
- `appendMemory` chạy trong giao dịch có `pg_advisory_xact_lock(hashtext('memory:<talentId>'))` (Storage không có so-rồi-ghi; hai lượt của cùng Talent không làm mất dòng của nhau), hạn 20 giây.
- Đọc file: chưa có → rỗng; lỗi khác → ném (không bao giờ ghi đè file bằng một dòng).
- Đã có dòng cùng `text` (sau khi bỏ phần ngày/loại/nguồn) → `written:false`. Ghi lại cả file với kiểu `text/markdown`.
- Gói ngữ cảnh đọc 50 dòng cuối ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §6).
- Không có lệnh xóa. Talent nhờ quên thì AI nói trong chat không xóa được ([PROMPTS.md](PROMPTS.md) §2.1, AC-3-1-29). File bị xóa cùng thư mục `talents/<talentId>/` khi xóa dữ liệu Talent sau 6 tháng 退会 (rút lui) ([DATABASE_DESIGN.md](DATABASE_DESIGN.md) §6, AC-3-1-28).

## 4. fal.ai (`fal.ts`)

- Hàng đợi `https://queue.fal.run/<FAL_VIDEO_MODEL>`; có webhook thì thêm `?fal_webhook=<FAL_WEBHOOK_BASE_URL>/api/v1/webhooks/fal`.
- Header: `Authorization: Key <FAL_KEY>`, `X-Fal-Store-IO: 0` (fal không giữ bản sao lịch sử request), `X-Fal-Object-Lifecycle-Preference: {"expiration_duration_seconds":86400}` (file kết quả trên CDN của fal hết hạn sau 1 ngày; mình chép về ngay).
- Lệnh cho model: `plan.prompt` nếu có; không thì các cảnh theo thứ tự `"<description>. <motion>"` nối bằng `" Then "`. Thời lượng = tổng `durationSec`.
- Thân request theo họ model:

| Tiền tố model | Thân |
|---|---|
| `fal-ai/kling-video/o3/<bản>/reference-to-video` (mặc định bản `pro`) | `{prompt: "Reference images: @Image1, @Image2…. " + lệnh, image_urls: link các ảnh (tối đa 4; bản `4k`: 7), duration: làm tròn, kẹp 3–15, dạng chuỗi, aspect_ratio:'9:16', generate_audio: FAL_VIDEO_AUDIO}` |
| `minimax/h3-max` | `{prompt, image_url, duration: kẹp 1–15, resolution:'768P', prompt_expansion_mode:'balanced'}` |
| `alibaba/happy-wan` | `{prompt, start_image_url, duration: làm tròn, kẹp 2–45, resolution:'720p', aspect_ratio:'adaptive', audio:false}` |
| khác (họ Kling) | `{prompt, image_url, duration: '10' nếu > 7 giây, không thì '5'}` |

- `falSubmit`: hạn 30 giây, không thử lại. Lỗi mạng hoặc HTTP ≥ 500 → `SUBMISSION_UNKNOWN`; HTTP 429 → `PROVIDER_BUSY`; HTTP 4xx do tài khoản fal (hết số dư, tài khoản bị khóa: 401/402/403, hoặc thân có chữ `balance`/`locked`; kiểm lại chữ thật khi chạy thật) → `PROVIDER_QUOTA`; HTTP 4xx khác → `SUBMIT_REJECTED`. Ba mã 4xx này chắc chắn fal **chưa nhận job**, nên không tốn tiền. Thân trả về phải có `request_id`, `status_url`, `response_url` cùng bắt đầu bằng `https://queue.fal.run/` (dùng các địa chỉ này, không tự đoán từ tên model).
- `falPoll`: GET `status_url` (15 s). Khác `COMPLETED` → chờ; có `error` → thất bại; GET `response_url` → `video.url`. Lỗi tạm thời khi hỏi (mạng, quá 15 s, HTTP 429 hoặc ≥ 500) **không làm video hỏng**: giữ `generating`, hỏi lại ở lần sau (`ZADD aic:video-due` sau 30 s, 60 s, 120 s… tối đa 5 phút); chỉ tính là hỏng khi quá `FAL_JOB_TIMEOUT_SECONDS` (thành `TIMEOUT`, vẫn nhận video về muộn). HTTP 4xx khác 429 khi hỏi → thất bại `POLL_REJECTED`.
- `falDownload` gặp lỗi tạm thời như trên: thử lại tối đa 3 lần (cách 30 s, cùng cách hẹn lại); hết lần thì video `failed` `DOWNLOAD_FAILED` nhưng giữ `aic:fal:<videoId>` để bộ quét video (AI_RUNTIME_DESIGN.md §4) thử lại; vẫn không tính phí cho tới khi có video.
- `falDownload`: chỉ `https:` và máy chủ `fal.media` hoặc `*.fal.media`, cấm chuyển hướng, `content-type` `video/*`, ≤ 100 MB (cả header lẫn thực tế), hạn 120 s.
- Chữ của nhà cung cấp đưa vào log/DB bị bỏ mọi URL (link ký là chìa khóa) và cắt 300 ký tự.
- **Webhook** (`POST /api/v1/webhooks/fal`, ở `api`):
  1. Chữ ký Ed25519 trên `"<request-id>\n<user-id>\n<timestamp>\n<sha256 hex của thân thô>"` với header `x-fal-webhook-request-id`, `-user-id`, `-timestamp` (lệch ≤ 300 s), `-signature` (hex). Khóa lấy từ `https://rest.fal.ai/.well-known/jwks.json` (khóa OKP Ed25519, trường `x`), cache 1 giờ; không khớp thì lấy lại khóa tối đa 1 lần/phút rồi thử lại.
  2. Không lấy được khóa → 503 (fal gửi lại); sai chữ ký → 401 `SIGNATURE_INVALID`.
  3. `request_id` trong thân phải bằng header (422). Tìm video theo `provider_job_ref`; chưa có (webhook đến trước khi kịp ghi) → 404 (fal gửi lại).
  4. Ghi `aic:fal-hook:<videoId>` (`NX`, lần đầu thắng): `status:'OK'` + `payload.video.url` → xong, khác → thất bại. `ZADD aic:video-due <now>`. Trả `{ok:true}`. Việc tải video do worker làm.

## 5. `sql_read`

### 5.1. Luồng

1. `query` 1–8000 ký tự (`INPUT_INVALID`); phải có run (`NO_ACTIVE_TURN`).
2. Đếm `INCR aic:sql-reads:<runId>` (hạn 1 giờ); quá `SQL_READ_PER_TURN` → `RATE_LIMITED`. Redis lỗi thì cho qua.
3. Lọc (`filterSql(query, 'strict', talentId, SQL_READ_MAX_ROWS)`); bị chặn → ghi log (`is_blocked=true`) và `{ok:false, code:'SQL_BLOCKED', reason}`.
4. Chạy qua Supabase MCP (§5.3). Lỗi → ghi log rồi trả mã.
5. Cắt còn `SQL_READ_MAX_ROWS` dòng; bỏ dòng cuối cho tới khi JSON ≤ `SQL_READ_MAX_BYTES` byte; `truncated` nếu có cắt.
6. Ghi `db_read_logs` (`actor_kind 'talent'`, `channel 'talent_chat'`, `talent_id`, `conversation_id` và `ai_run_id` lấy từ run, `tool 'sql_read'`, `sql_text` = câu gốc, `is_blocked`, `row_count`).
7. Trả `{ok:true, rows, rowCount, truncated}`.

### 5.2. Bộ lọc (`sql-read.ts`)

Phân tích bằng parser thật của Postgres (`libpg-query`), không dùng regex. Chế độ `strict` (kênh Talent) áp luật 1–8; chế độ `open` (dành cho kênh Manager sau này) áp 1–5.

| # | Luật | Lý do chặn |
|---|---|---|
| 1 | Đúng **một** câu lệnh | `multiple_statements` |
| 2 | Gốc là `SELECT`; mọi nút lồng (kể cả CTE) không có câu lệnh khác; không `INTO`, không `FOR UPDATE/SHARE` | `not_select` |
| 3 | Chỉ hàm trong danh sách cho phép, không schema hoặc `pg_catalog`; cấm hàm bảng `XMLTABLE`/`JSON_TABLE` | `forbidden_function` |
| 4 | Cấm schema `auth`, `vault`; cấm bảng `app_private.auth_*`, `app_private.password_reset_requests`, `app_private.password_lock_state`, `app_private.mcp_grants`, `public.push_subscriptions` | `forbidden_schema`, `blocked_table` |
| 5 | Câu gốc lấy theo vị trí byte của parser, bọc `SELECT * FROM (\n<câu>\n) AS q LIMIT <max+1>` (xuống dòng để chú thích `--` cuối không nuốt dấu đóng ngoặc) | — |
| 6 | Chỉ bảng trong danh sách đọc được (dưới); tên trùng CTE là CTE | `table_not_allowed` |
| 7 | **Mọi** SELECT ở **mọi** cấp: mỗi bảng có chủ sở hữu trong `FROM/JOIN` của SELECT đó phải có điều kiện `<alias hoặc tên>.<cột chủ> = '<talentId>'` (hoặc `'<talentId>'::uuid`, hai phía như nhau) là một vế **AND cấp cao nhất** của `WHERE` của chính SELECT đó. Vế nằm trong `OR`/`NOT`/`CASE` không tính; `ON a.talent_id = b.talent_id` không tính | `owner_filter_missing` |
| 8 | Có `public.talents` trong câu: cấm cột `email`, `birth_date`; cấm `*` không chỉ bảng hoặc `talents.*`; cấm dùng cả dòng (`to_jsonb(t)`) | `hidden_column` |

Không phân tích được → `parse_error`.

Hàm cho phép:

- Gộp và cửa sổ: `count sum avg min max string_agg array_agg json_agg jsonb_agg bool_and bool_or percentile_cont percentile_disc mode stddev variance row_number rank dense_rank lag lead first_value last_value ntile`.
- Số: `round floor ceil ceiling abs trunc div mod power sqrt`.
- Chữ: `lower upper length char_length left right substring substr position strpos trim btrim ltrim rtrim replace concat concat_ws split_part initcap lpad rpad starts_with to_char to_number`.
- Ngày giờ: `now date_trunc date_part extract age to_date to_timestamp make_date make_interval timezone date_bin`.
- JSON và mảng: `jsonb_array_elements jsonb_array_elements_text jsonb_array_length jsonb_build_object json_build_object jsonb_object_keys jsonb_extract_path_text to_jsonb row_to_json unnest array_length cardinality array_to_string array_position generate_series`.

(Danh sách cho phép thay cho danh sách cấm: `table_to_xml('auth.users')`, `schema_to_xml`, `ts_stat('<sql>')` từng lọt qua danh sách cấm. Cần hàm mới thì thêm vào đây.)

Bảng đọc được và cột chủ:

| Bảng | Cột chủ |
|---|---|
| `public.talents` | `id` |
| `public.talent_profiles`, `follower_goals`, `follower_snapshots`, `goal_achievements`, `social_accounts`, `theme_suggestions`, `posts`, `post_revisions`, `post_media`, `post_reviews`, `post_ng_checks`, `post_deliveries`, `post_metric_snapshots`, `media_assets`, `auto_post_periods`, `auto_post_period_media`, `coach_messages`, `video_generations`, `video_generation_inputs`, `talent_category_memberships` (đều `public.`) | `talent_id` |
| `public.notifications` | `recipient_talent_id` |
| `public.categories`, `public.daily_news` | (dùng chung, không cần điều kiện) |

Bảng chưa có trong DB vẫn để trong danh sách; bộ sinh mô tả bỏ qua chúng.

Export cho file khác bằng hàm trả bản sao: `readableTables(): [table, ownerColumn|null][]`, `hiddenColumns(): string[]`.

### 5.3. Supabase MCP client (`supabase-mcp.ts`)

- Transport Streamable HTTP tới `SUPABASE_MCP_URL?project_ref=<ref>&read_only=true&features=database`, header `Authorization: Bearer <SUPABASE_MCP_TOKEN>`. Một client dùng chung, kết nối lười; lỗi thì kết nối lại lần sau.
- Chỉ gọi công cụ `execute_sql {query}`, hạn 15 giây (lỗi chứa "timeout" → `TIMEOUT`).
- Giới hạn: tối đa 4 lời gọi song song (hàng chờ trong tiến trình); 120 lời gọi/phút, còn dưới 10 (theo đếm của mình hoặc header `x-ratelimit-remaining`) → `DB_READ_BUSY`.
- Kết quả: nếu là JSON `{"result":"…"}` thì lấy chuỗi bên trong; tìm đoạn giữa dòng `<untrusted-data-XXX>` và dòng `</untrusted-data-XXX>` (thẻ đứng riêng một dòng), `JSON.parse` thành mảng dòng; không phải mảng → `DB_READ_FAILED`. `isError` → `DB_READ_FAILED` với thông báo đã bỏ chuỗi kết nối (`postgres://…` → `[conn]`) và tên máy (`*.supabase.co|com` → `[host]`), cắt 300 ký tự.

### 5.4. Mô tả bảng trong prompt (`gen-sql-schema.ts`)

Chạy `npm run ai:sql-schema` (login owner `DIRECT_URL`) sau mỗi migration đụng tới bảng đọc được. Đọc `information_schema.columns` và khóa ngoại một cột, sinh `sql-schema.generated.ts`:

- `SQL_SCHEMA_TABLES`: danh sách bảng có thật.
- `SQL_SCHEMA_PROMPT`: mỗi bảng một dòng `- public.posts（本人の条件: talent_id）: id uuid, talent_id uuid→talents, …` (bỏ cột ẩn; kiểu viết gọn `timestamptz→time`, `int4/int8→int`, `bool`, `_text→text[]`, `_uuid→uuid[]`; `→bảng` là khóa ngoại), bảng dùng chung ghi `（みんなで使う）`, và các dòng nối bảng viết tay ([PROMPTS.md](PROMPTS.md) §1.3).

Prompt có mô tả này (khi bật `sql_read`) thì model viết SQL đúng ngay lần đầu (trước đó model đoán `caption` ở `posts`, thật ra ở `post_revisions`).

## 6. Công cụ của Manager

Thiết kế, chưa có code. Phạm vi việc: [README.md](README.md) mục "Phía Manager".

### 6.1. Công cụ của M-17

Danh tính Manager lấy từ run, không bao giờ là tham số. Với Manager, `talentId` là tham số bình thường (mọi Manager xem mọi talent). ID không tồn tại trả `NOT_FOUND`.

| Công cụ | Vào | Ghi? | Ghi chú |
|---|---|---|---|
| `talent_search` | `{ query, limit? }` | Không | Tìm theo tên hoặc mã. Trả `talentId`, mã, tên, trạng thái, loại tài khoản, カテゴリー, người phụ trách, `isMinor`. Không trả email, ngày sinh. Trùng tên thì trả hết, không tự chọn |
| `context_read` | `{ talentId, sections[] }`, `sections` ⊂ `profile, goals, metrics, posts, recent_messages` | Không | Mỗi phần kèm `version`. Ghi `manager_view_logs` (`screen='ai_context'`) |
| `instruction_read` | `{ scope, scopeId? }` hoặc `{ talentId, effective: true }` | Không | `effective`: các chỉ thị đang áp cho talent đó (タレント > カテゴリー > 全体, chỉ `is_enabled`), kèm `version` |
| `sql_read` | `{ query }` | Không | §6.2 |
| `instruction_prepare` | `{ scope, scopeId?, expectedVersion\|null, action: write\|revert\|enable\|disable, text? }` | Đề xuất | `text` 1–1.000 ký tự ([TĐ] BR-2-5-04). Tạo `business_proposals` `command_type='ai_instruction.write'`. Trả `proposalId` và `diff` (khác với bản hiện tại) |
| `profile_prepare` | `{ talentId, expectedVersion\|null, patch }` | Đề xuất | `patch` ⊂ 5 ô, mỗi ô ≤ 10.000 ký tự. Thông tin ngoài 5 ô: AI ghép vào ô `profile` hiện tại rồi gửi cả ô ([QA] No.92) |
| `office_post_prepare` | `{ officeTalentId, contentType, mediaAssetIds[], caption, hashtags[], scheduledAt? }` | Đề xuất | Giữ đúng thiết kế ở `ai-core-v2/CONG_CU_VA_MA_PHIEN.md` §3.2 (kiểm `account_type='office'`, ảnh `ready`, có SNS đã nối, giờ sau hiện tại 10 phút). Chưa có lệnh `office_post.create` → `FEATURE_NOT_READY` |
| `proposal_confirm` | `{ proposalId }` | **Có** | Chỉ cho đề xuất **chỉ thị** và **thông tin talent**. Chỉ chạy khi tin Manager của chính lượt này là lời đồng ý lưu ([v0.6] M-17 ❷「マネージャーが「保存して」と伝えると、指示を保存する」). Đề xuất bài của tài khoản văn phòng chỉ xác nhận bằng nút ([API_DESIGN.md](API_DESIGN.md) §8) |
| `ui_show` | `{ card: 'proposal'\|'saved', refId }` | Không | Thẻ đề xuất: đích, nội dung mới, phần khác, nút「保存する」「やめる」. Thẻ kết quả: tên chỉ thị đã lưu, đã có ở M-15 ([v0.6] M-17 ❸) |

Vì sao `proposal_confirm` qua lời nói được: [v0.6] ghi rõ Manager *nói*「保存して」. Chỉ thị và thông tin talent quay về bản trước được, nên rủi ro thấp. Code vẫn kiểm:
- đề xuất thuộc hội thoại này và đang `pending`;
- lượt này bắt đầu bằng tin chữ của Manager, không phải tin hệ thống;
- `version` của đối tượng chưa đổi. Nếu đã đổi thì trả `VERSION_CONFLICT`; AI đọc lại và đưa đề xuất mới.

Model hiểu sai lời đồng ý thì vẫn có lớp sau: lịch sử phiên bản và nút「前の版に戻す」 ở M-16. Bài đăng lên SNS thì không quay lại được, nên chỉ xác nhận bằng nút.

Lệnh khi xác nhận (dùng chung với màn hình, một giao dịch, biên nhận `domain_operations`):
- `ai_instruction.write`: [database-design/12](../../database-design/12_schema_hoan_chinh.md) §5.3 (ghi file `v<n+1>.md`, đổi con trỏ, `activity_logs` có `metadata.channel='manager_chat'`).
- `talent_profile.update`: §4.4 của database-design/12. Lần lưu đầu tiên đặt `first_saved_at`, mốc AIコーチ bắt đầu đưa 投稿案 (bản nháp bài).
- `office_post.create`: tạo bài, rồi đặt lịch như 採用 (chọn dùng). Luôn kiểm từ cấm, không qua duyệt ([TĐ] BR-7-7-08 OPEN).

### 6.2. `sql_read` cho Manager

Chế độ `open` của `sql-read.ts` (§5.2), dùng cho cả M-17 (`channel='manager_chat'`) và `/mcp` (`channel='manager_mcp'`):

- **Áp:** luật 1–5 (một câu `SELECT`, danh sách hàm cho phép, chặn schema `auth`, `vault` và các bảng xác thực hoặc bí mật, giới hạn số dòng).
- **Áp thêm luật 8 (cột ẩn) cho mọi bảng**: chặn `talents.email`, `talents.birth_date`, `managers.email`, và `*` hay `to_jsonb(...)` trên các bảng đó. Lý do: [v0.6] §3-5「連携機能のみでタレントの個人情報が閲覧できる状態にはしません」 (không để thông tin cá nhân của talent xem được chỉ qua chức năng kết nối). Tuổi dùng `isMinor` từ `talent_search`.
- **Bỏ:** luật 6–7 (chỉ một talent).
- **Ghi:** `db_read_logs` với `actor_kind='manager'`, `actor_id`, `channel`; `mcp_grant_id` khi đi qua `/mcp`.
- **`manager_view_logs`:** câu có lọc theo một `talent_id` cụ thể thì ghi `screen='ai_sql'` cho talent đó. Câu tổng hợp nhiều talent không ghi theo từng talent (README, V3).
- **Cờ:** `MCP_SQL_READ_ENABLED` cho `/mcp` (mặc định `false` cho tới khi xong README, V2); M-17 dùng `MANAGER_SQL_READ_ENABLED`.

Mô tả bảng cho prompt: chạy `gen-sql-schema.ts` với danh sách bảng của Manager (thêm `managers` không có email, `ai_instructions`, `activity_logs`). Ghi vào `MANAGER_SQL_SCHEMA_PROMPT`.

### 6.3. ChatGPT qua `/mcp`

Kết nối, OAuth, `mcp_grants`, mã lỗi, hạn mức: giữ nguyên [chatgpt-mcp-spec/HUONG_DAN_TICH_HOP_VI.md](../chatgpt-mcp-spec/HUONG_DAN_TICH_HOP_VI.md) §4–§9. Mục này thay danh mục công cụ ở §7 của spec đó:

| Công cụ | Giống M-17? | Ghi chú |
|---|---|---|
| `talent_search`, `context_read`, `instruction_read`, `sql_read` | Cùng `manager-core.ts` | Khai `readOnlyHint: true` |
| `profile_update {talentId, expectedVersion, patch}` | Cùng lệnh `talent_profile.update` | Ghi ngay. Không khai `readOnlyHint`, nên ChatGPT hỏi Manager trước khi gọi ([TĐ] AC-2-3-03) |
| `instruction_update {scope, scopeId?, expectedVersion, action, text?}` | Cùng lệnh `ai_instruction.write` | Như trên |

- Không có ở `/mcp`: bài của tài khoản văn phòng, thử chỉ thị, mọi việc ở README mục "Phía Manager", dòng "Không có nguồn".
- Gọi lại cùng tham số sau khi đã ghi thì trả `VERSION_CONFLICT`, nên không cần bảng chống gọi lặp.
- `activity_logs.metadata.channel='manager_mcp'`.

**Giới hạn đã biết:** BE không chứng minh được Manager đã bấm đồng ý trong ChatGPT, vì Manager có thể đặt "luôn cho phép". Bù lại bằng phiên bản file, nút「前の版に戻す」 và nhật ký.

Sửa `chatgpt-mcp-spec` cho khớp v1 khi làm Sprint 6: bỏ chữ "AI Core v2", "Codex", "`sessionCode`"; trỏ danh mục công cụ về mục này.
