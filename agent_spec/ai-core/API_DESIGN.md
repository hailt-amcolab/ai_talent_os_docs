# AI Core v1 — API

REST và SSE cho Talent, cộng webhook fal.ai. Gắn vào app Hono của BE khi `ENABLE_AI_CORE=true` ([AI_CORE_ARCHITECTURE.md](AI_CORE_ARCHITECTURE.md) §2).

## 1. Quy ước

- Mọi đường `/api/v1/me/*` qua `requireTalent` của BE (phiên đăng nhập Talent). Người gọi không phải Talent → `403 FORBIDDEN`. `talentId` luôn lấy từ phiên, không bao giờ từ URL hay thân request.
- Lỗi theo khuôn BE: `{"error":{"code":"…","requestId":"…"}}`.
- Thân request kiểm bằng zod `.strict()` (khóa lạ → lỗi). Sai khuôn → `422 INPUT_INVALID` (đường `messages`) hoặc `422 VALIDATION_FAILED` (các đường lệnh).
- Lệnh nghiệp vụ ném `CommandError(code)`: `NOT_FOUND` → 404, mã khác → 409, thành công → `200 {"ok":true}`. Mã lệnh: [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §3.
- Bản ghi của Talent khác trả `404 NOT_FOUND` (không lộ là có tồn tại).
- Thời gian trả theo ISO 8601 UTC; ngày nghiệp vụ tính theo JST.

| Phương thức | Đường | Mục |
|---|---|---|
| GET | `/api/v1/me/agent/messages` | §2.1 |
| POST | `/api/v1/me/agent/messages` | §2.2 |
| GET | `/api/v1/me/agent/runs/{runId}/stream` | §3 |
| POST | `/api/v1/me/theme-suggestions/{id}/select` | §5 |
| GET | `/api/v1/me/videos/{id}` | §5 |
| POST | `/api/v1/me/videos/{id}/use`, `/discard`, `/source` | §5 |
| GET | `/api/v1/me/posts/{id}` | §5 |
| PUT | `/api/v1/me/posts/{id}/destinations` | §5 |
| POST | `/api/v1/me/posts/{id}/adopt`, `/text` | §5 |
| POST | `/api/v1/me/proposals/{id}/confirm`, `/reject` | §5 |
| GET, POST | `/api/v1/me/media` | §5 |
| POST | `/api/v1/webhooks/fal` | §6 |

## 2. Tin nhắn

### 2.1. `GET /api/v1/me/agent/messages`

Trả 60 tin mới nhất (cũ → mới) và trạng thái hiện tại. FE gọi lại sau mỗi run kết thúc và định kỳ 4 giây (để thấy tin hệ thống như "video xong"). Đọc mọi thẻ **song song, mỗi bản ghi một lần** (cùng `card:refId` dùng chung một lời hứa): đọc từng thẻ tuần tự tốn vài giây vì mỗi truy vấn tới Supabase ~40 ms.

```json
{
  "items": [{
    "id": "123", "sender": "talent|coach", "originKind": "chat|scheduled|reminder|review|system",
    "body": "…", "createdAt": "…",
    "elapsedMs": 7100, "tokens": {"input": 31000, "cached": 28500, "output": 180},
    "uiBlocks": [
      {"kind": "card", "card": "draft", "refId": "<postId>", "actions": ["open_draft"], "data": { … §4 … }},
      {"kind": "action", "action": "choose_theme", "refId": "<themeId>"}
    ],
    "attachments": [{"id": "<mediaId>", "kind": "image|video", "source": "upload|ai_video", "url": "<link ký 1 giờ>"}]
  }],
  "flow": {"stage": "draft_ready", "allowedActions": ["open_draft", "revise_draft", "make_video_plan"]},
  "activeRunId": "<runId chat đang chờ/chạy mới nhất, hoặc null>",
  "pipeline": [{"kind": "daily_news|daily_themes|scheduled_message", "state": "…", "errorCode": null, "createdAt": "…", "finishedAt": "…"}],
  "news": [{"title": "…", "summary": "…", "source_url": "https://…"}]
}
```

- `elapsedMs`, `tokens`: chỉ có ở tin coach do run ghi (`coach_messages.ai_run_id`); `elapsedMs` = `created_at` của tin − (`ai_runs.input.requestedAt` nếu có, không thì `ai_runs.created_at`); `tokens` = `ai_runs.context_manifest.tokens`.
- `data` của thẻ: §4; `null` khi bản ghi không còn hoặc không phải của Talent.
- `activeRunId` khác null → FE mở SSE của run đó (tiếp tục hiển thị sau khi tải lại trang).
- `pipeline`: run nền hôm nay (JST) của Talent và `daily_news` chung, để FE hiện tiến độ buổi sáng.
- `news`: tin hôm nay của các danh mục của Talent; không có thì của nhóm chung (`category_id IS NULL`).

### 2.2. `POST /api/v1/me/agent/messages`

Header `Idempotency-Key` bắt buộc (1–128 ký tự). Thân:

```json
{"body": "1–1000 ký tự", "action": {"type": "<nút>", "refId": "≤64 ký tự"}, "attachmentMediaAssetIds": ["<uuid>", "… tối đa 10"]}
```

Phải có `body` hoặc `action`. Thứ tự xử lý:

1. Thiếu/quá dài `Idempotency-Key` → `422 INPUT_INVALID`.
2. Redis `aic:idem:<talentId>:<key>` có → trả lại đúng kết quả cũ với `202` (không ghi gì).
3. Kiểm thân (sai → 422).
4. Giới hạn tần suất (BR-3-4-15): `INCR aic:msg-rate:<talentId>:<phút hiện tại>` (hạn 120 giây); quá 30 tin/phút → `429 RATE_LIMITED`, không ghi gì. Redis lỗi thì cho qua.
5. `computeFlow`; giai đoạn `not_ready` (chưa `in_use` hoặc chưa có hồ sơ, [FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §1) → `409 TALENT_NOT_READY`, không ghi tin, không tạo run (FE hiện câu "đang chuẩn bị", `MSG.CHAT.PREPARING`).
6. Có `action`: nút không nằm trong `allowedActions` → `409 ACTION_NOT_ALLOWED`. Ngoại lệ "màn hình → lời nói": `use_video`/`discard` có `refId` mà video đã ở `adopted`/`discarded` (vì REST §5 đã đổi trạng thái trước) thì cho qua.
7. Mọi `attachmentMediaAssetIds` phải là `media_assets` của Talent (không trùng); thiếu → `404 NOT_FOUND`.
8. Ghi `coach_messages` (`sender='talent'`, `origin_kind='chat'`, `body` = chữ, hoặc nhãn của nút khi không có chữ ([FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §3; demo dùng nhãn tiếng Việt, bản thật dùng tiếng Nhật), `ui_blocks=[{kind:'action', action, refId}]` khi có nút) và `coach_message_attachments` (vị trí từ 1).
9. Run `chat` đang **chờ** của Talent có → `merged:true`; không có → tạo run và đẩy job (`INSERT … ON CONFLICT … DO NOTHING`, [DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3).
10. Lưu kết quả vào `aic:idem:…` 24 giờ; trả `202 {"messageId":"…","runId":"…","merged":false}`.

## 3. SSE `GET /api/v1/me/agent/runs/{runId}/stream`

- Run không tồn tại hoặc không của Talent → `404`.
- Đăng ký kênh Redis `aic:run:<runId>` **trước**, rồi đọc danh sách `aic:run-events:<runId>` (mọi sự kiện đã phát của run, hạn 1 giờ) và gửi lại; sự kiện trực tiếp trùng với phần đã gửi lại thì bỏ. Nhờ vậy mở muộn hay mở lại vẫn đủ.
- Đóng khi gửi `completed` hoặc `failed`, khi client ngắt, hoặc sau 300 giây.
- Không có sự kiện trong 15 giây → gửi `ping` (`{}`).

| `event` | `data` | Ý nghĩa |
|---|---|---|
| `started` | `{}` | Worker bắt đầu lượt |
| `delta` | `{"text":"…"}` | Chữ chạy (đã qua bộ lọc bí mật/từ cấm, [AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §10) |
| `tool` | `{"name":"draft_create","phase":"start|end"}` | Đang gọi công cụ (FE hiện "đang soạn…") |
| `card` | `{"kind":"card","card":"…","refId":"…","actions":[…]}` | `ui_show` vừa thành công (không có `data`; FE lấy ở §2.1 khi xong) |
| `retract` | `{}` | Xóa chữ đã hiện (câu trả lời dính từ cấm, sẽ viết lại) |
| `completed` | `{"messageId":"…"|null}` | Xong; `null` khi không ghi tin |
| `failed` | `{"code":"AI_BUSY|AI_UNAVAILABLE|CONTENT_BLOCKED|QUOTA_EXHAUSTED|SECRET_IN_OUTPUT"}` | Lỗi; tin hệ thống giải thích đã được ghi |

Mỗi sự kiện được `RPUSH` vào `aic:run-events:<runId>` (đặt hạn 1 giờ) rồi `PUBLISH` lên `aic:run:<runId>`, dạng `{"type":"…","data":…}`. Sự kiện hội thoại (tin hệ thống) còn `PUBLISH` lên `aic:talent:<talentId>` `{"type":"message","messageId":"…"}`; hiện chưa đường nào nghe kênh này (FE hỏi lại định kỳ).

## 4. Dữ liệu thẻ (`data`)

| Thẻ | `refId` | `data` |
|---|---|---|
| `theme_pick` | `batchId` | `{"themes":[{"id","position","title","reason","selected"}]}` (theo `position`) |
| `upload`, `choices` | — | `{}` (chỉ có nút) |
| `draft`, `schedule_info` | `postId` | Dữ liệu bài, dưới |
| `kpi` | — | `{"day":"YYYY-MM-DD"|null,"yesterday":true,"views":0,"likes":0,"streak":0}` |
| `proposal` | `proposalId` | `{"id","state","action":"adopt|cancel","expiresAt","postId","captionHead"}` (`captionHead` = 80 ký tự đầu caption; `pending` đã quá hạn trả `expired`) |
| `video_plan`, `video_confirm`, `video_status`, `video_review` | `videoGenerationId` | Dữ liệu video, dưới |

**Bài** (cũng là kết quả của `GET /posts/{id}`):

```json
{"id","status","contentType":"photo|video","caption","hashtags":[],"shotGuide",
 "scheduledAt":"…|null","media":[{"id","kind","source","url"}],
 "times":[{"platform":"instagram","at":"…"}],"timesArePreview":true,"platforms":["instagram","tiktok"],
 "destinations":["instagram","tiktok","youtube"]}
```

- `destinations`: nơi đăng Talent chọn ở T-12 (`PUT /posts/{id}/destinations`), mặc định cả ba (BR-4-2-08, OI-306).
- `platforms` (nơi sẽ đăng thật) = `destinations`, bỏ `youtube` khi bài không có video.
- `times`: giờ từng SNS = giờ hẹn (`scheduled_at`, chưa có thì 19:00 JST hôm nay, hoặc ngày mai nếu còn chưa tới 30 phút) + lệch cố định `instagram` 0, `tiktok` +30, `youtube` +60 phút; `timesArePreview` = chưa hẹn. (Giờ đăng do AI chọn theo số liệu chưa làm.)

**Video:**

```json
{"id","status","plan":{…},"unitPrice":0,"currency":"JPY",
 "source":[{"id","kind","source","url"}],"month":{"count":0,"total":0},
 "pool":[…tối đa 6 ảnh…],"result":{"id","kind","source","url"}|null,
 "post":{"caption","hashtags"}|null}
```

- `month`: số lần tạo và tổng tiền tháng này (JST) = `video_generations` có `is_billable` và `status <> 'failed'`.
- `pool` (chỉ `video_confirm` khi `planned`): ảnh nguồn đã chọn trước, rồi ảnh `ready` mới nhất chưa chọn, tối đa 6 (để Talent đổi ảnh nguồn).
- `post` (chỉ `video_review` khi video gắn bài): chữ sẽ đăng cùng video.
- `unitPrice`: giá chép từ `system_settings.video_price_estimate` lúc lưu phương án ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §3.3).
- `GET /videos/{id}` (màn T-15) trả thêm `downloadUrl` (link ký 1 giờ có chế độ tải về của Supabase Storage, tên tệp `<id>.mp4`; `null` khi chưa có kết quả) và `allowedActions`: `awaiting_review` → `use_video`, `regenerate`, `discard`; `adopted`, `discarded` → `use_video` (tạo thêm bài mới, BR-5-3-02); khác → rỗng.

## 5. Lệnh từ màn hình

Màn hình gọi REST để làm ngay (không chờ AI), rồi FE gửi nút tương ứng qua §2.2 để AI nói tiếp ("màn hình → lời nói").

| Đường | Thân | Lệnh ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §3) | Lỗi riêng |
|---|---|---|---|
| `POST /theme-suggestions/{id}/select` | — | `chooseTheme` | `choose_theme` không được phép → `409 THEME_ALREADY_CHOSEN`; chủ đề không phải của hôm nay (JST) → `409 THEME_EXPIRED` (FE hiện「このテーマは終了しました」, AC-4-1-18) |
| `GET /videos/{id}` | — | đọc (§4) | `404` |
| `POST /videos/{id}/use` | — | `useVideo` | |
| `POST /videos/{id}/discard` | — | `discardVideo` | |
| `POST /videos/{id}/source` | `{"mediaAssetIds":[1–4 uuid]}` | `setVideoSource` | |
| `GET /posts/{id}` | — | đọc (§4) | `404` |
| `PUT /posts/{id}/destinations` | `{"platforms":[1–3 phần tử, mỗi cái `instagram`, `tiktok` hoặc `youtube`, không trùng]}` | `setPostDestinations` | |
| `POST /posts/{id}/adopt` | `{"requestApproval":bool?}` (thân rỗng được) | `adoptPost` | `ENABLE_POST_SCHEDULE` tắt → `409 SCHEDULING_DISABLED` |
| `POST /posts/{id}/text` | `{"caption":"1–2200","hashtags":[≤30 × 1–100 ký tự]}` (cắt khoảng trắng) | `talentEditDraft` | |
| `POST /proposals/{id}/confirm` | — | `decideProposal(true)` | `ENABLE_POST_SCHEDULE` tắt → `409 SCHEDULING_DISABLED` |
| `POST /proposals/{id}/reject` | — | `decideProposal(false)` | |

**`GET /api/v1/me/media?limit=30&cursor=…`** → `{"items":[{"id","kind","source","url","used"}],"nextCursor":"…|null"}`: ảnh/video `ready` của Talent (bỏ `document`), sắp theo (`created_at`, `id`) giảm dần; `limit` 1–100 (mặc định 30); `cursor` là chuỗi mờ (`created_at` và `id` của dòng cuối trang trước), sai khuôn → `422 VALIDATION_FAILED`; chỉ ký link cho trang trả về; `used` = đã nằm trong `post_media`. Dùng cho bộ chọn ảnh "送ったもの" (đã gửi).

**Tải lên.** Bản thật: FE tải thẳng lên Storage (TUS cho video) theo luồng tải lên của BE, rồi có dòng `media_assets` `ready`; sau đó tạo run `media_analysis` cho ảnh/video đó. Code mẫu có đường tải qua API dùng tạm (`POST /api/v1/me/media`, multipart trường `file`; ảnh `jpeg/png/webp` ≤ 20 MB, video `mp4/quicktime/webm` ≤ 50 MB; sai → `422 VALIDATION_FAILED`; ghi Storage `talents/<talentId>/<id>`, `media_assets` `ready` với `file_name` ≤ 200 ký tự, tạo run `media_analysis`; trả `201 {"id","kind","url"}`).

## 6. Webhook fal.ai `POST /api/v1/webhooks/fal`

Không đăng nhập, không kiểm `Origin`; kiểm bằng chữ ký Ed25519 trên **thân thô** ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §4).

1. Không lấy được khóa JWKS của fal → `503 UNAVAILABLE` (fal gửi lại). Không bao giờ nhận khi chưa kiểm được.
2. Chữ ký sai → `401 SIGNATURE_INVALID`.
3. Thân không phải JSON, hoặc `request_id` trong thân khác header `x-fal-webhook-request-id` → `422 INPUT_INVALID`.
4. Không có `video_generations.provider_job_ref` bằng giá trị đó → `404` (webhook tới trước khi kịp lưu id; fal gửi lại sau).
5. `SET aic:fal-hook:<videoId> <kết quả> EX 86400 NX` (lần đầu thắng; lặp lại vẫn trả 200, không đổi gì), `ZADD aic:video-due <now> <talentId>:<videoId>` để worker xử lý ngay.
6. `200 {"ok":true}`. Tải video, ghi DB, báo Talent đều do worker làm.

## 7. Phụ lục: đường chỉ dành cho demo

**Bản thật không dựng các đường này.** Code mẫu còn giới hạn mọi đường `/me/*` cho danh sách `DEMO_TALENT_IDS` (Talent khác → 403).

| Đường | Việc |
|---|---|
| `POST /api/v1/me/demo/start` | Chạy buổi sáng ngay: có run nền đang chờ/chạy → `409 PIPELINE_RUNNING`; tạo run `media_analysis` cho ảnh chưa phân tích; hôm nay đã có tin tức → run `daily_themes`, không thì run `daily_news` (`input.forTalent`); cả hai mang `input.requestedAt`. Trả `202 {"started":"daily_news|daily_themes"}` |
| `POST /api/v1/me/demo/reset` | Biến hôm nay thành hôm qua để thử lại buổi sáng: lùi một ngày mọi dòng hôm nay, bài đang chờ thành "đã đăng hôm qua" với số liệu giả, nháp dở thành "không đăng", đóng hội thoại, xóa tin tức hôm nay và khóa Redis của Talent |
| `GET`, `PUT /api/v1/me/demo/ng-words` | Xem/thay cả danh sách từ cấm (`{"words":[≤500 × 1–100 ký tự]}`, bỏ trùng không phân biệt hoa thường). Bản thật: chỉ Manager sửa ở màn quản trị |

## 8. API phía Manager

Thiết kế, chưa có code. Luồng: [AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §13.

Theo quy ước của §1, thay `requireTalent` bằng `requireManager`:

| Phương thức | Đường | Việc |
|---|---|---|
| GET | `/api/v1/admin/ai-chat/messages?before=` | Lịch sử hội thoại đang mở (kèm `ui_blocks`, thẻ đề xuất lấy trạng thái mới nhất) |
| POST | `/api/v1/admin/ai-chat/messages` | Gửi tin ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §13.2) |
| POST | `/api/v1/admin/ai-chat/conversations` | Mở hội thoại mới |
| GET | `/api/v1/admin/ai-chat/runs/{runId}/stream` | SSE |
| POST | `/api/v1/admin/ai-chat/proposals/{id}/confirm`, `/reject` | Nút trên thẻ đề xuất. Đề xuất phải do chính Manager này tạo, nếu không thì `404` |
| POST | `/api/v1/admin/ai-chat/media` | Tải ảnh/video vào thư mục của tài khoản văn phòng (cho A4) |
| POST | `/api/v1/admin/ai-instructions/test` | 「試してみる」 ở M-16 ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §14) |
