# AI Core v1 — Giai đoạn, nút và thẻ

Code (`flow.ts`) tính bài đăng hôm nay đang ở giai đoạn nào và Talent được bấm những nút nào. AI chỉ được bày nút trong danh sách đó; công cụ và REST kiểm lại. Thẻ là khối giao diện FE vẽ từ bản ghi; AI chỉ chọn loại thẻ, id bản ghi và nút.

## 1. Tính giai đoạn (`computeFlow`)

Dữ liệu đọc (song song, mỗi truy vấn ~40 ms tới Supabase):

| Dữ liệu | Cách lấy |
|---|---|
| `themes` | Lô chủ đề **mới nhất** của hôm nay (JST): `theme_suggestions` có `suggested_on` = hôm nay, lấy `batch_id` của dòng mới nhất |
| `theme` | Dòng trong lô có `selected_at` và không có `deselected_at` |
| `batchId` | `batch_id` của lô, hoặc null |
| `post` | Bài `origin='daily'` mới nhất tạo từ lúc chọn chủ đề (không có chủ đề: từ 00:00 JST), kèm bản chữ hiện tại và danh sách media |
| `video` | Có chủ đề: video mới nhất của chủ đề đó có `status <> 'superseded'`. Không có chủ đề: video mới nhất hôm nay không gắn chủ đề, `status <> 'superseded'` |
| `status` | `talents.status` |
| có hồ sơ | Có dòng `talent_profiles` |
| `dayEnded` | Nút cuối cùng Talent bấm hôm nay là `end_day` |

`postingMode` luôn là `'confirm'` (要確認, xác nhận từng bài). Chế độ `no_confirm` có trong prompt nhưng chưa có code.

Thứ tự quyết định (dừng ở điều kiện đầu tiên đúng):

| # | Điều kiện | Giai đoạn |
|---|---|---|
| 1 | `status <> 'in_use'` hoặc chưa có hồ sơ | `not_ready` |
| 2 | video `generating` | `video_generating` |
| 3 | video `awaiting_review` | `video_review` |
| 4 | video `planned` | `video_quote` (trước `scheduled`: phương án video làm sau khi đã đặt lịch bài ảnh vẫn phải bấm được) |
| 5 | bài `scheduled` hoặc `awaiting_approval` | `scheduled` |
| 6 | video `discarded` và chưa có bài | `video_discarded` |
| 7 | bài `draft` hoặc `returned` | `draft_ready` |
| 8 | có chủ đề, chưa có bài | `theme_chosen` |
| 9 | có lô, chưa chọn | `theme_pending` |
| 10 | còn lại | `idle` |

## 2. Nút được phép theo giai đoạn

Các cờ phụ:

- `canRechoose` = có lô và đã chọn chủ đề.
- `openDraft` = bài `draft` hoặc `returned`.
- `photoDraft` = `openDraft` và bài là ảnh.
- `videoDiscarded` = video `discarded`.
- `photoWithoutVideo` = bài là ảnh và không có video nào trừ video `discarded`/`failed`.

"+ r" nghĩa là thêm `rechoose_theme` khi `canRechoose`.

| Giai đoạn | Nút |
|---|---|
| `not_ready`, `video_generating` | (không có) |
| `video_review` | `use_video`, `regenerate`, `discard` |
| `video_quote` | `proceed_plan`, `confirm_video`, `revise_video_plan`, `self_video`, [`open_draft` nếu `openDraft`], [`post_photo` nếu `photoDraft`] + r |
| `scheduled` | `open_schedule`, `cancel_schedule`, [`make_video_same_theme` nếu `photoWithoutVideo`], [`revise_video_plan` nếu `videoDiscarded`], `another_theme`, `end_day` |
| `video_discarded` | `photo_draft`, `revise_video_plan` + r |
| `draft_ready` | `open_draft`, `revise_draft`, `make_video_plan`, `send_media`, [`post_photo` nếu `photoDraft`], [`revise_video_plan` nếu `videoDiscarded`] + r |
| `theme_chosen` | `send_media`, `make_video_plan`, `self_video` + r |
| `theme_pending` | `choose_theme`, `send_media`, `make_video_plan`, `self_video` |
| `idle` | `send_media`, `make_video_plan`, `self_video` |

`isAllowed(flow, action)`: như bảng, thêm một ngoại lệ: `choose_theme` cũng được khi `rechoose_theme` hoặc `another_theme` có trong danh sách (thẻ chủ đề hiện lại; bài thứ hai trong ngày).

**Tắt đặt lịch** (`ENABLE_POST_SCHEDULE` khác `true`, Sprint 3): bỏ `cancel_schedule` khỏi mọi danh sách; `POST /posts/{id}/adopt` và `POST /proposals/{id}/confirm` trả `409 SCHEDULING_DISABLED`; không nạp công cụ `post_schedule` và bỏ các dòng prompt chứa `post_schedule` (cùng cách `withoutSqlRead`, [PROMPTS.md](PROMPTS.md) §1.2). Bài không vào được `scheduled`; T-12 chỉ lưu nơi đăng (BR-4-2-08).

`stageOptions` và `stageActions` là hàm thuần (không đọc DB) để test và bộ ca kiểm dùng chung.

## 3. Danh sách nút

Nhãn là chữ lưu làm nội dung tin của Talent khi bấm (FE tự vẽ nhãn trên nút). Cột "Cách chạy": **nói** = tin nhắn có nút gửi qua `POST messages`, AI làm việc bằng công cụ; **màn hình** = FE gọi REST làm việc trước, rồi gửi tin có nút để AI trả lời.

| Nút | Nhãn (demo) | Cách chạy | AI làm gì |
|---|---|---|---|
| `choose_theme` | Chọn chủ đề này | nói (hoặc màn hình `POST /theme-suggestions/{id}/select`) | `theme_choose`, mời gửi ảnh → thẻ `upload` |
| `rechoose_theme` | Chọn lại chủ đề | nói | thẻ `theme_pick` cùng lô |
| `send_media` | Gửi ảnh/video | FE mở bộ chọn ảnh; tin kèm ảnh | `draft_create` → thẻ `draft`; ảnh lạc đề → thẻ `upload` |
| `open_draft` | Đặt lịch với bản nháp này | FE mở màn bản nháp | — |
| `revise_draft` | Sửa lại bản nháp giúp mình | nói | Chỉ hỏi "sửa chỗ nào?", không công cụ, không thẻ |
| `make_video_plan` | Tạo video | nói | `video_plan_save` (3 cảnh, 1 tới số ảnh tối đa của model video) → thẻ `video_plan` |
| `proceed_plan` | Làm theo kế hoạch này | nói | thẻ `video_confirm` (không gọi công cụ) |
| `confirm_video` | Tạo video theo nội dung này | nói | `video_generate` → thẻ `video_status` |
| `revise_video_plan` | Sửa kế hoạch video | nói | Hỏi chỗ cần đổi; thẻ `video_plan` |
| `self_video` | Đăng bằng video tự quay | nói | thẻ `upload` |
| `use_video` | Làm bản nháp với video này | màn hình `POST /videos/{id}/use` | `draft_create` với video → thẻ `draft` |
| `regenerate` | Tạo lại | nói | Lưu lại phương án, hỏi chỗ đổi → thẻ `video_plan` (không tạo ngay) |
| `discard` | Không dùng | màn hình `POST /videos/{id}/discard` | Thẻ `choices` theo tình huống |
| `photo_draft` | Làm bản nháp bằng ảnh | nói | `draft_create` với ảnh |
| `post_photo` | Lần này đăng bằng ảnh | nói | thẻ `draft` |
| `make_video_same_theme` | Làm thêm video cùng chủ đề | nói | như `make_video_plan` |
| `open_schedule` | Xem lịch đăng | FE mở lịch | — |
| `cancel_schedule` | Huỷ lịch đăng | nói | `post_schedule {action:'cancel'}` → thẻ `proposal` |
| `another_theme` | Đăng thêm chủ đề khác | nói | thẻ `theme_pick` cùng lô (không tạo chủ đề mới) |
| `end_day` | Hôm nay đến đây thôi | nói | Một câu ghi nhận, không thẻ |

Việc AI phải làm cho từng nút ghi chi tiết trong prompt ([PROMPTS.md](PROMPTS.md) §2.3, "ボタンごとの返事とカード", câu trả lời và thẻ cho từng nút); bảng trên là tóm tắt.

`POST messages` với nút: kiểm `isAllowed`; riêng `use_video`/`discard` cũng nhận khi video `refId` đã ở trạng thái `adopted`/`discarded` (REST màn hình chạy trước nên giai đoạn đã đổi).

## 4. Thẻ

`ui_blocks` của một tin là mảng:

```ts
type UiBlock =
  | { kind: 'card'; card: CardKind; refId: string | null; actions: string[] }
  | { kind: 'action'; action: string; refId: string | null };   // tin Talent: nút đã bấm
```

| Thẻ | `refId` | Ai đặt | Dữ liệu FE nhận ([API_DESIGN.md](API_DESIGN.md) §4) |
|---|---|---|---|
| `theme_pick` | `batch_id` (code tự điền) | AI, tin buổi sáng | 3 chủ đề, cái đang chọn |
| `upload` | null | AI, code | (chỉ nút) |
| `draft` | `postId` | AI, code | Bài: ảnh, chữ, giờ từng SNS |
| `schedule_info` | `postId` | AI, sự kiện đặt lịch | Như `draft` |
| `choices` | `postId` hoặc null | AI, code | (chỉ nút) |
| `video_plan` | id video | AI, code | Phương án, giá, ảnh gốc |
| `video_confirm` | id video | AI, code | Như trên + ảnh có thể chọn làm ảnh gốc |
| `video_status` | id video | AI, code | Trạng thái |
| `video_review` | id video | sự kiện video xong | Video kết quả, chữ bài kèm theo |
| `proposal` | id đề xuất | AI | Việc cần xác nhận, hạn |
| `kpi` | null | tin buổi sáng | Số liệu ngày đăng gần nhất, chuỗi ngày |

Luật của `ui_show` (kiểm ở công cụ, [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §2): tối đa 3 thẻ một lượt, 0–3 nút mỗi thẻ, nút phải được phép, bản ghi phải của Talent, không `refId` thì lấy bài/video hôm nay, `theme_pick` cần có lô, sau `end_day` chỉ được `theme_pick`. Lượt chat dừng ngay khi `ui_show` thành công.

## 5. Hướng dẫn theo giai đoạn (`guidesFor`)

| Giai đoạn | Hướng dẫn |
|---|---|
| `not_ready` | (không) |
| `theme_pending` | `theme` |
| `theme_chosen` | `theme`, `draft` |
| `draft_ready` | `draft` |
| `video_quote`, `video_generating`, `video_review`, `video_discarded` | `video` |
| `scheduled` | `schedule` |
| `idle` | `theme`, `draft` nếu `send_media` được phép, không thì không |

Thêm `video` nếu danh sách nút có `make_video_plan` hoặc `self_video` mà chưa có `video`. Chỉ lượt chat có hướng dẫn; tác vụ không có.

## 6. Thẻ do code quyết định (`finishCards`)

Chạy sau mỗi lượt chat với `shown` (thẻ AI đã hiện), `pressed` (§ bước 16 của [AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md)), `before` (giai đoạn đầu lượt), `after` (giai đoạn sau lượt).

1. `pressed = 'revise_draft'` → **không thẻ** (câu hỏi "sửa chỗ nào?" không có thẻ).
2. AI không hiện thẻ nào → thử thẻ mặc định (`defaultCard`, dưới đây).
3. Có **bài ảnh mới** trong lượt (id bài sau ≠ id bài trước, `post_photo` được phép), chưa có video, có thẻ `draft` và chưa có `choices` → thêm `choices {refId: postId, actions:['make_video_plan','post_photo']}` (mời làm video).

`defaultCard` (đo 16/12/2026: không có lớp này thì khoảng một nửa số lượt sau khi bấm nút không có thẻ):

| # | Điều kiện | Thẻ |
|---|---|---|
| 1 | `after.dayEnded`, hoặc `pressed` là `end_day`/`discard` | không |
| 2 | `pressed` là `rechoose_theme`/`another_theme` và có lô | `theme_pick {refId: batchId, actions:['choose_theme']}` |
| 3 | `after.stage='theme_chosen'` và (`before.stage='theme_chosen'` hoặc `pressed='send_media'`) | `upload {actions:['send_media']}` (đã chọn chủ đề mà chưa có bài: bước kế duy nhất là gửi ảnh; cũng là trường hợp ảnh lạc đề) |
| 4 | `pressed='proceed_plan'`, `after.stage='video_quote'` | `video_confirm {refId: videoId, actions:['confirm_video']}` |
| 5 | Không có gì "di chuyển" (giai đoạn, id bài, id video, trạng thái video, caption, chuỗi hashtag đều như cũ) | không |
| 6 | Theo `after.stage`: `theme_chosen` → `upload`; `draft_ready` → `draft {open_draft}`; `video_quote` → `video_plan {proceed_plan, self_video}`; `video_generating` → `video_status`; khác → không | |

## 7. Bài thứ hai trong ngày

Sau khi đặt lịch, sự kiện hội thoại hỏi bước tiếp ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §3.6). `another_theme` cho chọn lại từ lô hôm nay; chọn xong thì bài mới được tính từ lúc chọn chủ đề (bài cũ đã `scheduled` không còn là "bài hôm nay" của giai đoạn).
