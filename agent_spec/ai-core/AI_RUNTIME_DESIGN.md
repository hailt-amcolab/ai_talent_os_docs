# AI Core v1 — Thiết kế runtime

## 1. Sự thật về nền tảng (đã kiểm với `@openai/agents@0.22.0`)

| Sự thật | Hệ quả trong thiết kế |
|---|---|
| Trace của SDK bật mặc định và `traceIncludeSensitiveData` mặc định `true` (gửi cả đầu vào/đầu ra và tham số công cụ). Chỉ đặt được ở `new Runner({...})`, không đặt được qua `run()` mặc định | Một `Runner` chung với `traceIncludeSensitiveData:false`; không bao giờ dùng `run()` mặc định |
| Responses API lưu response 30 ngày nếu không đặt `store:false` | Mọi lần gọi `store:false` |
| Với `store:false`, mục suy luận (`reasoning`) không gửi lại được ở lượt sau | Bỏ mục `reasoning` trước khi lưu transcript |
| Cache prompt tự động khi phần đầu đầu vào giống hệt lần trước (từ 1.024 token); `prompt_cache_key` gom các request cùng nhóm | Prompt tĩnh đặt **làm mục đầu tiên** của đầu vào (không dùng `instructions`, vì model mới đặt `instructions` sau đầu vào); phần ít đổi trước, phần đổi mỗi lượt sau cùng |
| `runContext.usage.requestUsageEntries[]` cho từng lần gọi: `inputTokens`, `outputTokens`, `inputTokensDetails.cached_tokens` | Đếm token và token cache theo từng lần gọi |
| Retry của SDK là tùy chọn và không retry khi đã phát chữ | Bật retry cho lỗi mạng/429/5xx trước khi có chữ |
| Model nhận ảnh (`input_image`: URL, base64); chưa nhận video trực tiếp | Video gửi dưới dạng khung hình JPEG |
| Prompt lưu ở OpenAI (`prompt:{id,version}`) đang khai tử | Prompt trong code ([PROMPTS.md](PROMPTS.md)) |

## 2. Hai cách gọi model (`llm.ts`)

### 2.1. `runTurn` — một run của Agents SDK

```ts
const runner = new Runner({ traceIncludeSensitiveData: false, workflowName: 'aic' });
const agent = new Agent({
  name, model: AI_COACH_MODEL, tools,
  // chat: dừng ngay khi ui_show trả ok:true; công cụ bị từ chối thì kết quả quay về model để sửa
  toolUseBehavior: stopAtTools ? (_, results) => /* ok:true của công cụ trong stopAtTools → isFinalOutput */ : undefined,
  outputType: outputSchema ? { type: 'json_schema', name, strict: true, schema } : undefined, // tác vụ
  modelSettings: {
    store: false, parallelToolCalls: false, reasoning: { effort: 'low' },
    providerData: { prompt_cache_key: cacheKey },
    text: { verbosity: 'low' },        // chỉ chat
    maxTokens: 1200,                    // chỉ chat
    toolChoice,                         // 'none' ở lần gọi bổ sung (§4 bước 12, 13)
    retry: { maxRetries: 2, backoff: { initialDelayMs: 500, maxDelayMs: 4000, multiplier: 2, jitter: true },
      policy: retryPolicies.any(retryPolicies.networkError(), retryPolicies.httpStatus([429, 500, 502, 503])) },
  },
});
const streamed = await runner.run(agent, input, { stream: true, maxTurns: AGENT_MODEL_MAX_STEPS, signal });
```

- Đọc sự kiện: `raw_model_stream_event` loại `output_text_delta` → `onDelta(delta)` (ghi thời điểm chữ đầu tiên); `run_item_stream_event` tên `tool_called`/`tool_output` → `onTool(name, 'start'|'end')`.
- Hạn giờ bằng `AbortController`; quá hạn → mã `TIMEOUT`.
- Chữ trả về: khi dừng ở công cụ, lấy **tin nhắn cuối cùng** (`message_output_item`) model viết trong run (model hay viết một câu trước và một câu sau công cụ, ghép lại thành nói hai lần); khi không, lấy `finalOutput` (chuỗi, hoặc JSON hóa).
- Trả `{ ok, text, responseId: lastResponseId, tokens, stats, errorCode, history }`; `history` = đầu vào + mọi thứ model và công cụ thêm (để lưu transcript và để gọi bổ sung).
- Token: cộng từ `requestUsageEntries` (cả khi lỗi giữa chừng, vì vẫn bị tính tiền); `stats = { calls, cacheWrite (mọi khóa chứa "write" trong inputTokensDetails), ttftMs, ms }`.

### 2.2. `runTask` — một lần gọi Responses API

```ts
client.responses.create({
  model: AI_TASK_MODEL, instructions, store: false, prompt_cache_key: name,
  input: [{ role: 'user', content }],          // phần ảnh {type:'input_image', image} đổi thành image_url
  text: { format: { type: 'json_schema', name, strict: true, schema } },
  tools,                                         // daily_news: [{ type: 'web_search' }]
  reasoning: { effort },
}, { timeout });
```

Trả `{ ok:true, json: JSON.parse(output_text), responseId, tokens }` hoặc `{ ok:false, errorCode, tokens }`.

### 2.3. Phân loại lỗi (`classify`)

| Lỗi | Mã |
|---|---|
| `MaxTurnsExceededError` | `MODEL_LIMIT_REACHED` |
| `ModelRefusalError`, mã `content_policy_violation`/`content_filter` | `MODEL_REFUSED` |
| mã `insufficient_quota`, `billing_hard_limit_reached` | `QUOTA_EXHAUSTED` |
| HTTP 401/403 | `MODEL_AUTH` |
| HTTP 404 | `MODEL_NOT_FOUND` |
| HTTP 429 | `MODEL_RATE_LIMITED` |
| HTTP ≥ 500, `APIConnectionError`, `APIConnectionTimeoutError` | `MODEL_UNAVAILABLE` |
| khác | `RUN_FAILED` |

## 3. Loại run

| `kind` | Hàng đợi | Cách gọi | Đầu vào | Kết quả ghi vào |
|---|---|---|---|---|
| `chat` | `agent-interactive` | `runThreadTurn` + 10 công cụ | Transcript + phần đổi + tin mới + ảnh | `coach_messages` (kèm `ui_blocks`), transcript |
| `daily_themes` | `ai-tasks` | `runThreadTurn`, không công cụ, JSON `MORNING_SCHEMA` | Cả gói ngữ cảnh + `<task kind="morning">` | `theme_suggestions`, tin buổi sáng |
| `scheduled_message` | `ai-tasks` | `runThreadTurn`, JSON `MESSAGE_SCHEMA` | Cả gói + `<task kind="scheduled_message" band>` | tin theo khung giờ |
| `daily_news` | `ai-tasks` | `runTask` + `web_search`, `effort:'medium'`, hạn gấp đôi | `<task kind="daily_news">` + danh sách nhóm | `daily_news` |
| `media_analysis` | `ai-tasks` | `runTask` với ảnh/khung hình, `effort:'low'` | Ảnh | `media_assets.ai_*` |

## 4. Vòng đời run

- **Tạo:** `INSERT INTO app_private.ai_runs (kind, talent_id, prompt_version, input)` rồi đẩy job `{runId}` với `jobId = runId`, `attempts:1`, xóa job khi xong. Không tự thử lại; lỗi được báo cho Talent và tin của Talent vẫn chờ được trả lời.
- **Khóa Talent trước** (chỉ `chat`, `daily_themes`, `scheduled_message`): đọc `talent_id, kind` của run; `SET aic:thread-busy:daily:<talentId> <runId> PX 120000 NX`. Bận → run **giữ nguyên `pending`** (không đụng DB), `job.moveToDelayed(now+1000, token)`, ném `DelayedError` (không tính là lần thử).
- **Giành:** `UPDATE ai_runs SET state='running', lease_token=<uuid mới>, lease_until=now()+60s WHERE id=$1 AND state='pending' RETURNING …`. Không giành được thì nhả khóa Talent (nếu đã lấy) và bỏ job.
- **Nhịp tim:** mỗi 5 giây gia hạn `lease_until` (điều kiện `lease_token` khớp) và gia hạn khóa Talent.
- **Kết thúc:** `UPDATE … SET state, finished_at=now(), lease_token=NULL, lease_until=NULL, error_code, engine_ref (id response cuối), guides, conversation_id WHERE id AND lease_token=<của mình>`.
- Không có bước "trả run về `pending`". Code mẫu giành run trước rồi mới lấy khóa, gặp khóa thì trả về `pending`; với chỉ mục chỉ một run chat **đang chờ** ([DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3) bước trả về đó có thể đụng run chờ mới tạo, nên bản thật lấy khóa trước.
- **Bộ quét** (worker, mỗi 60 giây, một worker chạy nhờ khóa `SET aic:sweeper 1 PX 55000 NX`):
  1. Run `running` có `lease_until < now() - 30s` (worker chết giữa chừng): `UPDATE … SET state='failed', error_code='LEASE_EXPIRED', finished_at=now(), lease_token=NULL, lease_until=NULL WHERE id AND state='running' AND lease_until < now() - 30s`; xóa khóa Talent nếu đang trỏ đúng run này (so giá trị rồi mới xóa); với run hội thoại thì ghi tin lỗi `AI_BUSY` (§11) cho Talent, tin của Talent vẫn chờ trả lời.
  2. Run `pending` tạo quá 2 phút mà BullMQ không còn job `jobId = runId` (Redis mất dữ liệu): đẩy lại job cùng `jobId` (trùng thì BullMQ bỏ qua).
  3. Video `generating` có `provider_job_ref` mà không có trong `aic:video-due`, và video `failed` `DOWNLOAD_FAILED` còn `aic:fal:<videoId>`: đưa lại vào `aic:video-due` (đến hạn ngay). Cũng chạy một lần khi worker khởi động.
  Mỗi lần xử lý ghi log `warn` kèm `runId`/`videoId`.

## 5. Một lượt của hội thoại trong ngày (`runThreadTurn`)

Áp cho `chat`, `daily_themes`, `scheduled_message`. Mọi Talent có đúng một hội thoại `daily` đang mở mỗi ngày JST (`ai_conversations`).

1. **Khóa Talent:** đã lấy lúc giành run (§4); nhả khi kết thúc (kể cả khi lỗi).
2. **Đọc song song:** `computeFlow` ([FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §1), danh sách từ cấm, hội thoại hôm nay (`ensureDaily`: đọc dòng `active` của hôm nay; không có thì đóng dòng `active` các ngày khác rồi `INSERT … ON CONFLICT DO NOTHING` và đọc lại).
3. Tác vụ mà giai đoạn là `not_ready` → kết thúc `failed TALENT_NOT_READY`.
4. `guides = chat ? guidesFor(flow) : []`.
5. **Mốc đã trả lời** `since` = `context_manifest.lastMsgId` của hội thoại; chưa có thì id lớn nhất của tin `coach` có `origin_kind <> 'system'`.
6. **Tin mới** (chỉ chat): tối đa 30 tin sau `since`, bỏ tin `coach` không phải `system` (giữ tin Talent và sự kiện hệ thống). Không có tin Talent nào → đã được lượt trước gộp trả lời: kết thúc `succeeded`, phát `completed {messageId:null}`. Tác vụ không lấy tin mới (tin Talent gửi lúc đó thuộc về run chat của nó).
7. **Transcript** (chỉ chat): đọc `aic:tx:<talentId>`; chỉ dùng nếu `day` = hôm nay và `version` khớp (§7).
8. **Đọc song song:** ngày chủ đề gần nhất trước hôm nay (tác vụ); 30 tin gần nhất có id ≤ `since` (chỉ khi chưa có transcript); tin `coach` `origin_kind='scheduled'` sau `tx.lastMsgId` (khi có transcript, để model biết tin buổi sáng). Rồi dựng gói ngữ cảnh (§6).
9. **Ghi trạng thái run:** `aic:run:<runId>` = `{runId, talentId, answeredMessageIds: id tin Talent mới, cards:0}` (1 giờ); `aic:thread-run:<talentId>` = runId; xóa `aic:run-cards:<runId>`; ghi `ai_runs.conversation_id`, `model`, `context_manifest = {inputMessageIds, recentMessages, guides, transcript:'opened'|'continued'|'none'}`. Phát `started`.
10. **Ảnh của lượt** (chat): ảnh/video đính kèm các tin mới → `turnImages` (§8).
11. **Dựng đầu vào.** Mục đầu luôn là `{role:'system', content: TALENT_PROMPT}`.
    - Chat, chưa có transcript: tạo `tx = {day, version, lastMsgId: since, items: [system, {role:'user', content: các phần ngày nối bằng "\n\n"}], hashes: băm các phần ngày}`.
    - Chat: `changedParts(phần ngày + phần lượt, tx.hashes)` → các phần đổi. Lượt mở đầu ghi nguyên khối; lượt sau bọc `<update kind="<tên>">\n…\n</update>`. Nội dung user mới = phần đổi + dòng tin buổi sáng + `<session>` + dòng tin mới + ghi chú khung hình, kèm ảnh. Đầu vào = `[...tx.items, user mới]`.
    - Tác vụ: `[system, {role:'user', content: mọi phần + <task> + <session>}]`.
12. **Gọi model:** `runTurn` với tên `talent_coach` hoặc `task_<kind>`, `cacheKey = 'chat:<talentId>'` hoặc `'<kind>:<talentId>'`, `effort:'low'`, hạn (tác vụ `daily_themes`: hạn tác vụ; còn lại: hạn chat). Chat: `verbosity:'low'`, `maxTokens:1200`, `stopAtTools:['ui_show']`, 10 công cụ, chữ chạy qua bộ lọc (§10). Tác vụ: `outputSchema`. Công cụ phát `tool {name, phase}`.
    - Chat dừng ở thẻ mà **chưa viết câu nào** (chữ rỗng) → gọi thêm một lần: đầu vào = `history`, không dừng ở công cụ, cùng công cụ nhưng `toolChoice:'none'` (giữ prefix cache), cộng token.
13. **Từ cấm trong câu trả lời:** có từ cấm → phát `retract`, gọi lại một lần với `history` + tin `user` chứa lời nhắc viết lại ([PROMPTS.md](PROMPTS.md) §6) (chat: `toolChoice:'none'`). Vẫn còn → tác vụ ném `NG_WORD`; chat phát `retract` lần nữa và thay bằng câu an toàn cố định.
14. Xóa `aic:thread-run`; gộp `{tokens, stats}` vào `ai_runs.context_manifest`.
15. **Bí mật:** câu trả lời chứa `OPENAI_API_KEY` hoặc `SUPABASE_MCP_TOKEN` (không phân biệt hoa thường) → ném `SECRET_IN_OUTPUT`. Không chặn thì phát nốt phần chữ đang giữ. `ok:false` → ném mã lỗi.
16. **Ghi kết quả (chat):** thẻ đã hiện = `aic:run-cards:<runId>`; `pressed` = nút của tin Talent nếu lượt này **chỉ có đúng một** tin Talent và tin đó là nút; nếu không, có ảnh đính kèm → `send_media`; còn lại `null`. `cards = finishCards(shown, {pressed, before: flow, after: computeFlow lại})`. Ghi tin `coach` `origin_kind='chat'`, `body = text || '…'`, `ui_blocks = cards`, `ai_run_id`. Lưu transcript `{...tx, items: keepable(history), hashes, lastMsgId: id tin mới}`.
17. Cập nhật hội thoại: `context_manifest = {promptVersion, lastMsgId}`, `last_input_tokens`, `last_output_tokens`. Chat: kết thúc `succeeded`, phát `completed {messageId}`. Tác vụ: trả chữ JSON cho `tasks.ts` áp (§9), `tasks.ts` kết thúc run.
18. **Lỗi bất kỳ:** xóa `aic:thread-run`; mã = 60 ký tự đầu của thông báo lỗi; kết thúc `failed`; ghi sự kiện hội thoại `run.failed:<runId>` với câu theo loại lỗi (§11); phát `failed {code: loại}`. `lastMsgId` không đổi nên lượt sau trả lời luôn tin này.
19. **Luôn:** dừng nhịp tim; nhả khóa bằng Lua so-rồi-xóa (`if get==runId then del`).

## 6. Gói ngữ cảnh (`context.ts`)

Mọi văn bản không đáng tin (dữ liệu, tin nhắn, tên, tóm tắt) đi qua `escapeData`: `<` → `＜`, `>` → `＞` (không đóng/mở được thẻ). Cắt chuỗi theo **điểm mã** (không theo `slice`, vì cắt đôi emoji tạo nửa cặp surrogate và OpenAI trả 400 "invalid JSON"); khi cắt thêm `…（省略）` (đã lược). Phần rỗng ghi `（なし）` (không có).

**Phần ngày** (theo thứ tự, ít đổi trước):

| Tên | Khối | Nội dung | Giới hạn |
|---|---|---|---|
| `news` | `<data name="news">` | Tin hôm nay của các danh mục của Talent; không có thì nhóm chung. Dòng `- 「tiêu đề」 tóm tắt (url)` | 2.000 ký tự |
| `agency_instructions` | `<agency_instructions>` | Các chỉ thị đang bật, thứ tự Talent → danh mục (theo `sort_order`) → toàn bộ; mỗi cái `<instruction scope="…" name="<tên danh mục>" version="N">nội dung</instruction>`; nội dung đọc từ Storage | 1.000 ký tự mỗi chỉ thị |
| `profile` | `<data name="profile" version="N" isMinor="true|false">` | `プロフィール:` `方向性:` `趣味・特技:` `将来の目標:` `口調:` (hồ sơ, định hướng, sở thích, mục tiêu tương lai, giọng nói); `isMinor` = ngày sinh trong 18 năm gần nhất (JST) | 6.000 ký tự |
| `goals` | `<data name="goals">` | Mỗi SNS (`instagram`, `tiktok`, `youtube`) có mục tiêu hoặc có số đo: `instagram: 目標 10,000（期限 2027-03-31） / 現在 2,430（7日で +120） / 達成率 24%`; mục tiêu mặc định 10.000; chưa có số đo → `現在 不明` | — |
| `results_7d` | `<data name="results_7d">` | Mỗi bài có lượt đăng trong 7 ngày (theo `published_at`, không có thì `scheduled_at`): `ngày loại「30 ký tự đầu caption」 instagram: 閲覧 N いいね N コメント N 保存 N / tiktok: 失敗 (mã)` — số đo mới nhất mỗi lượt đăng | 3.000 ký tự |
| `ng_words` | `<data name="ng_words">` | Mảng JSON các từ cấm | — |
| `memories` | `<data name="memories">` | 50 dòng cuối file trí nhớ, đánh số `1.` `2.` … (để công cụ chỉ ra dòng trùng); quá dài thì giữ phần cuối | 4.000 ký tự |
| `recent_messages` | `<data name="recent_messages">` | 30 tin trước mốc, mỗi dòng `[MM-DD HH:MM タレント|コーチ|システム] nội dung [thẻ…, 押した:nút]` | — |

**Phần lượt:**

| Tên | Khối | Nội dung |
|---|---|---|
| `pending` | `<data name="pending">` | Dòng chủ đề: `今日のテーマ候補 (batchId=…): 1.「…」 id=… / 2.… / 選択: 2`; bài hôm nay: id, trạng thái, loại, số ảnh, `mediaAssetIds`, **toàn văn** caption, hashtag, gợi ý chụp, kịch bản (công cụ không giữ giữa các lượt nên đây là bản duy nhất model thấy khi sửa); video: id, trạng thái, tiêu đề, giá, `sourceMediaAssetIds` (kèm lời dặn giữ nguyên khi lưu lại), từng cảnh `n.「mô tả」動き:… N秒` |
| `media` | `<data name="media">` | Tối đa 30 ảnh/video `ready` mới nhất: `mediaAssetId=… image アップロード|AIで作った動画 <tên file> 内容: <tóm tắt> タグ: … 問題: …`; chưa phân tích → `内容: 未確認（中身はまだ見ていない）` (chưa xem) |
| `flow` | `<data name="flow">` | `stage`, `postingMode`, `themeSuggestionId`, `postId … status=…`, `videoPlanId` (khi `planned`) / `videoGenerationId … status=… resultMediaAssetId=…`, `allowedActions`, `dayEnded: true` nếu có |
| `guides` | nhiều `<guide name="…" version="2">` | Hướng dẫn theo giai đoạn ([FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §5) |

**Khối cuối của mỗi lượt:** `<session>\ntalentId: …\ntoday: YYYY-MM-DD JST\nnow: HH:MM\n</session>` (luôn cuối để không phá prefix).

**Tin mới trong đầu vào:**

- Tin Talent có nút: `<user_action at="YYYY-MM-DD HH:MM" type="<nút>" refId="…" messageId="…"/>` (không kèm chữ).
- Tin Talent chữ: `<user_message at="…" messageId="…">nội dung</user_message>`.
- Mỗi ảnh đính kèm: `<attachment mediaAssetId="…" note="ユーザーが添付（写真か動画かは media を見る）"/>`.
- Tin hệ thống: `<system_event at="…">nội dung</system_event>`.
- Tin buổi sáng chưa có trong transcript: dòng như `recent_messages`.

**Khối tác vụ:**

- `daily_themes`: `<task kind="morning" lastSuggestedOn="YYYY-MM-DD|なし">` + đề bài buổi sáng gộp + `</task>`.
- `scheduled_message`: `<task kind="scheduled_message" band="morning|noon|evening" reason="band" daysWithoutPost="0">` + đề bài tin theo khung + `</task>`.

## 7. Transcript trong ngày (`transcript.ts`)

- Khóa `aic:tx:<talentId>`, giá trị `{day, version, items, hashes, lastMsgId}`, hạn 36 giờ.
- `version = "<phiên bản prompt>|<model>|<12 ký tự đầu sha256 của prompt tĩnh>"`: đổi prompt hay model thì mở transcript mới.
- `hashes`: sha256 (16 ký tự) của khối từng phần như model thấy lần cuối. Mỗi lượt chỉ gửi phần có băm khác.
- `recent_messages` **không theo dõi**: chỉ dùng khi mở transcript; sau đó transcript chính là cuộc trò chuyện.
- `agency_instructions` và `profile` theo dõi băm như các phần khác: đổi giữa ngày thì lượt kế tiếp gửi bản mới (D10, BR-AI-17, OI-311). Mỗi lượt đọc lại hồ sơ và chỉ thị từ DB/Storage, không lưu tạm.
- Trước khi lưu (`keepable`): bỏ mục `reasoning`; trong nội dung `user`, thay mỗi `input_image` bằng chữ `［画像: このターンだけ添付。中身は上の返事と <data name="media"> を見る］` (ảnh chỉ đính kèm lượt đó; link ký hết hạn, khung hình nặng).
- Quá 150.000 ký tự JSON (~50.000 token) → xóa; lượt sau mở mới từ gói ngữ cảnh (một lần trượt cache).
- Lượt tác vụ không dùng transcript; tin buổi sáng vào transcript ở lượt chat kế tiếp (bước 8).

## 8. Ảnh trong lượt (`media.ts`)

- Ảnh: link ký 1 giờ của Storage (cache trong bộ nhớ 50 phút mỗi tiến trình), `detail:'auto'`.
- Video: tải về thư mục tạm, `ffprobe` lấy thời lượng, `ffmpeg` cắt khung ở giữa mỗi phần tư (`(i+0.5)×d/n`, tránh khung đen), cạnh dài ≤ 1024 px, JPEG `-q:v 3`, gửi dạng `data:image/jpeg;base64,…`; video < 1 giây → 1 khung. Xóa thư mục tạm ngay sau đó.
- Số khung mỗi video = `max(1, min(4, floor((20 − số ảnh) / số video)))` (một lượt ≤ 20 ảnh).
- Mỗi video thêm ghi chú `<video_frames mediaAssetId="…" images="a-b">画像は同じ動画から時間順に切り出したコマです。動画全体の内容として1つにまとめてください。</video_frames>` (các ảnh là khung theo thời gian của cùng một video, hãy tóm thành một).

## 9. Tác vụ nền (`tasks.ts`)

**`daily_news`**

1. Nhóm = các danh mục có Talent đang dùng + `{categoryId:null, name:'一般'}`.
2. `runTask` với đề bài tin tức (prompt tác vụ, thay câu "không dùng công cụ" bằng "chỉ dùng công cụ tìm web"), công cụ `web_search`, `effort:'medium'`, hạn = 2 × hạn tác vụ.
3. Kiểm bằng zod (`newsOutput`): mỗi nhóm ≤ 5 tin, tiêu đề 1–120, tóm tắt ≤ 400, `sourceUrl` là URL `https://`. Sai khuôn → `failed TASK_OUTPUT_INVALID`.
4. Bỏ nhóm có `categoryId` lạ; `INSERT INTO daily_news (day, category_id, items[{title, summary, source_url}], ai_run_id) ON CONFLICT (day, category_id) DO NOTHING`.
5. Xong (thành công hay lỗi) → tạo run `daily_themes` cho Talent (trường `input.forTalent` trong bản demo; bản thật: mọi Talent đến lượt).

**`daily_themes`** (lượt hội thoại, §5) → JSON `{due, themes[], message:{send, body}}`:

- `themesOutput`: `due` true thì đúng 3 chủ đề (tiêu đề 1–100, lý do ≤ 300, `newsUrl` hoặc null), false thì 0.
- `due` → một `batch_id` mới, 3 dòng `theme_suggestions` (vị trí 1–3, `suggested_on` hôm nay, `ai_run_id`) trong một giao dịch, ghi bằng `ON CONFLICT (talent_id, suggested_on, position) DO NOTHING`: hôm nay đã có lô (run chạy lại) thì không thêm lô thứ hai, tin buổi sáng dùng lô có sẵn.
- `message.send` → ghi tin `coach` `origin_kind='scheduled'` với thẻ `kpi` (luôn) và `theme_pick` (khi hôm nay có lô chủ đề và `choose_theme` được phép); rồi đặt `lastMsgId` của hội thoại = tin này (`advanceThread`), để lượt chat sau không coi nó là tin mới.
- JSON hỏng/khuôn sai → `failed TASK_OUTPUT_INVALID`. Chấp nhận JSON bọc trong khối ```` ```json ````.

**`scheduled_message`** → `{send, body}` (≤ 1000 ký tự), áp như phần tin nhắn ở trên.

**`media_analysis`**

1. Lấy `media_assets` `ready` của Talent theo `input.mediaAssetId`; không phải ảnh/video → `failed NOT_FOUND`.
2. `turnImages` (video ra khung hình); `runTask` với `instructions` = đầu đề tác vụ ảnh + đề bài, nội dung `<task kind="media_analysis"/>` + ghi chú khung hình + ảnh; `effort:'low'`.
3. `mediaOutput`: `summary` 1–300, `tags` ≤ 10 (mỗi cái ≤ 30), `issues` ⊂ `blurry|dark|face_hidden|text_heavy|other`.
4. `UPDATE media_assets SET ai_summary, ai_tags, ai_issues, ai_analyzed_at=now()`.

Mọi tác vụ: ghi `ai_runs.model` và gộp `{tokens}` vào `context_manifest`; `engine_ref` = id response.

Ai tạo run `media_analysis`: API sau khi tải lên; worker sau khi gắn video AI; bước buổi sáng quét ảnh `ready` chưa phân tích và chưa có run chờ.

## 10. Lọc chữ chạy và từ cấm

**Từ cấm (`ng-words.ts`).** Danh sách toàn hệ thống ở `public.ng_words`, đọc mỗi lượt (có hiệu lực ngay). So khớp sau chuẩn hóa từng ký tự (giữ nguyên vị trí): chữ thường; ký tự ASCII toàn chiều rộng `U+FF01–FF5E` → ASCII; katakana `U+30A1–30F6` → hiragana. Có ba lớp:

1. Chữ chạy: bộ lọc giữ lại, gặp từ cấm thì ngừng phát (Talent không thấy cả khi đang chạy).
2. Câu trả lời cuối: viết lại một lần, vẫn còn thì câu an toàn cố định (§5 bước 13).
3. Tham số công cụ (trừ `sql_read`): có từ cấm → `{ok:false, code:'NG_WORD', retryable:true, words, message}` để model viết lại rồi gọi lại.

Đây là lớp chặn chắc chắn bằng so khớp. Việc kiểm bài đăng theo ngữ cảnh bằng AI là việc khác, chưa làm.

**Bí mật (`secret-filter.ts`).** Danh sách bí mật = `OPENAI_API_KEY`, `SUPABASE_MCP_TOKEN` (bỏ giá trị ngắn hơn 8 ký tự). Bộ lọc chữ chạy: mỗi `delta` nối vào toàn văn; nếu toàn văn chứa bí mật hoặc từ cấm → chặn, không phát gì nữa; nếu không, phát tới trước **đuôi có thể là đầu của một bí mật/từ cấm** (giữ lại đuôi đó). `flush()` phát nốt phần giữ, chỉ gọi sau khi câu trả lời cuối qua `containsSecret`.

## 11. Lỗi báo cho Talent (`events.ts`)

| Mã lỗi | Loại | Câu (mẫu tiếng Việt của demo; thay bằng tiếng Nhật ở bản thật) |
|---|---|---|
| `SECRET_IN_OUTPUT` | `SECRET_IN_OUTPUT` | "… vì câu trả lời bị chặn để bảo vệ thông tin hệ thống. Bạn nhắn lại cho Momo nhé." |
| `QUOTA_EXHAUSTED` | `QUOTA_EXHAUSTED` | "… vì hệ thống AI đã dùng hết lượt cho giai đoạn này. Momo sẽ hoạt động lại khi lượt được mở lại. Bài đã hẹn giờ vẫn được đăng bình thường." |
| `MODEL_REFUSED`, `NG_WORD` | `CONTENT_BLOCKED` | "… vì nội dung bị bộ lọc an toàn chặn." + (chat) "Bạn diễn đạt lại theo cách khác giúp Momo nhé." / (khác) "Bạn nhắn cho Momo để thử lại nhé." |
| `MODEL_RATE_LIMITED`, `MODEL_UNAVAILABLE`, `TIMEOUT`, `MODEL_LIMIT_REACHED` | `AI_BUSY` | "… vì hệ thống AI đang quá tải hoặc phản hồi chậm. Bạn nhắn lại cho Momo sau 1–2 phút nhé, Momo sẽ trả lời cả tin trước. Bài đã hẹn giờ vẫn được đăng bình thường." |
| còn lại (`MODEL_AUTH`, `MODEL_NOT_FOUND`, …) | `AI_UNAVAILABLE` | "… vì hệ thống AI đang gặp sự cố. Bài đã hẹn giờ vẫn được đăng bình thường. Bạn thử lại sau ít phút nhé." |

"…" là phần đầu theo loại run: `daily_themes` "Momo chưa chuẩn bị được chủ đề hôm nay", `chat` "Momo chưa trả lời được tin nhắn vừa rồi", khác "Momo chưa gửi được tin nhắn theo lịch".

**Sự kiện hội thoại** (`postConversationEvent(db, redis, talentId, {eventKey, body, uiBlocks})`): `SET aic:event:<eventKey> 1 EX 7 ngày NX`; đã có thì bỏ qua. Ghi tin `coach` `origin_kind='system'`, phát `{type:'message', messageId}` lên `aic:talent:<talentId>`. Tin hệ thống không làm mốc `since` dịch chuyển; lượt chat sau thấy nó dưới dạng `<system_event>`.

## 12. Đo lường

- `ai_runs.context_manifest`: `{inputMessageIds, recentMessages, guides, transcript, tokens:{input, cached, output}, stats:{calls, cacheWrite, ttftMs, ms}}`.
- `ai_conversations.last_input_tokens`, `last_output_tokens`: lượt cuối.
- Thời gian trả lời hiển thị cạnh tin coach = `coach_messages.created_at` − (`ai_runs.input.requestedAt` nếu có, không thì `ai_runs.created_at`). `requestedAt` đi theo chuỗi buổi sáng từ lúc bấm Start.
- Log một dòng mỗi lượt: `[runner] <kind> <runId> stage=… guides=… tx=opened|continued|none items=N fresh=N`; công cụ: `[tools] <tên> → ok|<mã>`. Không log nội dung, SQL kết quả, link ký.
- Số đo chuẩn (16/12/2026, 5 Talent cùng lúc, 65 lượt): trung bình 7,2 s, p50 7,1 s, p95 10,0 s; vào 30.955 token, 92% cache; ra ~190 token. Buổi sáng 10–25 s mỗi Talent.

## 13. Hội thoại của Manager (M-17)

### 13.1. Hội thoại và lịch sử

- Mỗi Manager có một hội thoại đang mở: `app_private.ai_conversations` với `kind='manager'`, `manager_id`. Nút "hội thoại mới" đóng dòng cũ (`closed`) và mở dòng mới.
- Tin lưu ở `public.manager_ai_messages` (`sender` = `manager` hoặc `ai`); ảnh đính kèm lưu ở `manager_ai_message_attachments` (chỉ cho bài của tài khoản văn phòng). Không sửa, không xóa. Thời hạn giữ: chữ 1 năm, ảnh/video 3 tháng ([v0.6] mục 扱うデータ).
- Lịch sử gửi cho model: tối đa 30 tin gần nhất của hội thoại đang mở, lấy từ DB. Không dùng transcript Redis theo ngày như Talent, vì Manager không có "ngày làm việc".
  `ponytail:` cắt theo số tin; khi hội thoại dài làm vượt ngữ cảnh thì thêm tóm tắt (`kind='conversation_summary'` đã có trong `ai_runs`).
- Khóa: một lượt chạy cùng lúc cho mỗi Manager, khóa Redis `aic:mlock:<managerId>`. Đang chạy mà gửi tin nữa → `409 RUN_IN_PROGRESS`.
- Không có tin chủ động: AI chỉ trả lời khi Manager gửi.

### 13.2. Một lượt

1. `POST /api/v1/admin/ai-chat/messages` `{ text, attachmentIds? }`. Quyền `requireManager` (đã đăng nhập, đã qua TOTP, còn hiệu lực).
2. API lưu tin Manager, tạo `ai_runs` (`kind='manager_chat'`), đẩy job vào `agent-interactive`.
3. Worker dựng đầu vào:
   - lịch sử (§13.1);
   - khối `<session managerId=… now=…>`;
   - khối `<data name="pending_proposals">`: các đề xuất `pending` của hội thoại;
   - ảnh đính kèm (link ký tạm).
4. `runTurn` với `MANAGER_PROMPT` và công cụ ở [TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §6.1. Không dùng `flow.ts`.
5. Lưu tin AI kèm `ui_blocks` (thẻ đề xuất, thẻ kết quả). Phát SSE như phía Talent.

## 14. 「試してみる」 ở M-16

Không phải chat, chạy như tác vụ một lần (`ai_runs.kind='instruction_test'`):

1. `POST /api/v1/admin/ai-instructions/test` `{ scope, scopeId?, text, talentId }`. Không lưu gì ngoài `ai_runs` ([TĐ] AC-2-5-05).
2. Dựng gói ngữ cảnh của talent đã chọn như AIコーチ. Thay chỉ thị cùng phạm vi bằng `text` đang soạn.
3. Gọi `runTask` với prompt Talent ([PROMPTS.md](PROMPTS.md) §1) và một khối `<task kind="instruction_test">`. Yêu cầu trả JSON `{ reply, draft: { caption, hashtags[] } }`, không công cụ.
4. Trả về để màn hình hiện ở ❻. Ghi `manager_view_logs` cho talent đó.

Prompt Talent đổi thì kết quả thử đổi theo, nên tính phiên bản theo `PROMPT_VERSION.talent`.
