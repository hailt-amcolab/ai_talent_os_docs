# Ca kiểm thử Upload-Post

Đi kèm [HUONG_DAN_TICH_HOP_VI.md](HUONG_DAN_TICH_HOP_VI.md) (viết tắt HD). Cập nhật 23/12/2026 cùng bản hướng dẫn. Mã ca cũ giữ nguyên số; ca mới nối tiếp từ UP-U36 và UP-I27.

**Loại kiểm thử:**
- **ĐV** (đơn vị): `npm test` trong repo `ai-talent-os-be`, với Upload-Post giả (hàm `fetch` giả); chạy được không cần mạng.
- **TH** (tích hợp BE): `node:test` + PostgreSQL cục bộ (`npm run test:local`), chạy dưới LOGIN `talent_api` thuộc `talent_runtime`, Upload-Post giả. Cần migration ở HD §4.2.
- **UP** (Upload-Post thật): tài khoản thử với tài khoản mạng xã hội thử. Ghi kết quả kèm môi trường, ngày giờ, `requestId` nội bộ, `request_id`/`job_id` của Upload-Post; lược tên tài khoản và URL đăng nhập.

**Nguyên tắc ghi kết quả:**
- Ca chạy với giả **không** chứng minh Upload-Post thật chấp nhận. Ca UP phải gọi Upload-Post thật.
- Ca nào chưa chạy thì ghi `CHƯA CHẠY` kèm lý do.

---

## 1. Dựng môi trường TH

Dùng `npm run test:local` (xem `../supabase-db-auth-spec/CA_KIEM_THU_VI.md` §1): Postgres tạm, đủ migration, LOGIN runtime. Thêm:
- Upload-Post giả là một `fetch` giả nhận vào `UploadPostClient`. Không dựng máy chủ HTTP giả ra mạng.
- Webhook thử bằng `app.request()` của Hono với chữ ký tự tính từ bí mật giả.

Không chạy test TH với `DATABASE_URL` của Supabase.

---

## 2. Ca đơn vị (ĐV)

**Adapter** (HD §5):

| Mã | Kiểm | Kết quả mong đợi |
|---|---|---|
| UP-U01 | Mọi request | Có `Authorization: Apikey …`; host đúng cấu hình; `redirect: 'manual'`; có hạn chờ |
| UP-U02 | `path` không bắt đầu bằng `/api/` | Ném lỗi, không gọi `fetch` |
| UP-U03 | Upload-Post trả 3xx | `unavailable`, không theo chuyển hướng |
| UP-U04 | POST bị lỗi mạng hoặc quá hạn chờ | `outcome_unknown` (không phải `unavailable`) |
| UP-U05 | GET bị lỗi mạng; GET 500 | `unavailable` |
| UP-U06 | POST 500 | `outcome_unknown` |
| UP-U07 | 401 không có mã; 403 `api_key_ip_not_allowed` | `auth`; không gọi thêm lần nào |
| UP-U08 | 403 (`TEAM_SEAT_SUSPENDED`, `PROFILE_LIMIT_REACHED`) | `plan`, giữ `providerCode` |
| UP-U09 | 429 kèm `retry_after_seconds`; chỉ có `Retry-After`; chỉ có `X-RateLimit-Reset`; không có gì | `rate_limited`; lấy theo đúng thứ tự đó, cuối cùng là 60 giây |
| UP-U10 | 429 `SCHEDULED_POSTS_LIMIT`; 429 "monthly limit" có `usage`. 429 có `used_last_24h` và `cap` | Hai ca đầu `quota`; ca sau `daily_cap`, **không phải** `rate_limited` |
| UP-U11 | 409 `IDEMPOTENCY_KEY_IN_USE`; 409 `scheduled_post_in_progress` | `conflict`; `too_late` |
| UP-U12 | Thân lỗi không phải JSON | Vẫn phân loại theo mã HTTP, không ném lỗi parse |
| UP-U13 | `startConnect` nhận `authorize_url` không phải `https://` | `unavailable` (`BAD_RESPONSE`) |
| UP-U14 | `cancelSchedule('a/b')` | Đường dẫn là `/api/uploadposts/schedule/a%2Fb` |
| UP-U15 | Log của adapter (bắt `console.*`) | Không có API key, `authorize_url`, chú thích, email |
| UP-U36 | 401 `instagram_reauth_required`; 400 `instagram_reconnect_required`; 409 có `reauth_required: true`; 403 `account_permission_denied` | `account` cả bốn, **không phải** `auth`: cầu dao không mở |

**Form gửi lịch** (HD §7.2):

| Mã | Kiểm | Kết quả mong đợi |
|---|---|---|
| UP-U16 | Giờ đăng đã qua | `SCHEDULE_TIME_PASSED`; không có form nào được tạo |
| UP-U17 | Bài ảnh cho YouTube | `PLATFORM_NOT_APPLICABLE` |
| UP-U18 | YouTube | `title` = tiêu đề (≤ 100 ký tự), `description` = chú thích; tiêu đề 101 ký tự → `PLATFORM_INPUT_INVALID` |
| UP-U19 | Chú thích 200 ký tự cho: Instagram; TikTok video; TikTok ảnh | Lần lượt nằm ở `instagram_description`; `tiktok_title`; `tiktok_description`. Không form nào có `title` |
| UP-U20 | TikTok thiếu `tiktokPrivacy` | `PLATFORM_INPUT_INVALID` |
| UP-U21 | Video AI cho từng mạng | TikTok `is_aigc`, Instagram `is_ai_generated`, YouTube `containsSyntheticMedia` = `true`; tư liệu không phải AI thì không có trường nào |
| UP-U22 | `scheduled_date` | ISO-8601 UTC có `Z`; không có trường `timezone` |
| UP-U23 | Mọi form | Đúng một `platform[]`; có `async_upload=true`; `request_id` = `external_id` = id của delivery |
| UP-U37 | TikTok, cả ảnh và video | Có `disable_inbox_fallback=true` |
| UP-U38 | `publishNow` khi giờ đã qua | Tạo được form, không có `scheduled_date` |
| UP-U39 | Chú thích vượt giới hạn: Instagram 2.201, TikTok ảnh 4.001 | `PLATFORM_INPUT_INVALID`; không tự cắt |
| UP-U40 | Ảnh PNG, WebP, JPEG 10 MB | Trước khi gửi đều thành JPEG ≤ 8 MB |
| UP-U24 | Gọi gửi | Header `Idempotency-Key` = `operation_id` của delivery; không đặt `Content-Type` bằng tay |

**Chữ ký webhook** (HD §8.1):

| Mã | Kiểm | Kết quả mong đợi |
|---|---|---|
| UP-U25 | Chữ ký đúng với bí mật mới, danh sách `[cũ, mới]` | `ok` |
| UP-U26 | Chữ ký tính bằng bí mật không có trong danh sách | `bad_signature` |
| UP-U27 | Timestamp lệch 301 giây (cả hai phía) | `stale` |
| UP-U28 | Thiếu header; không có tiền tố `sha256=`; timestamp không phải số | `missing` |
| UP-U29 | Hex không hợp lệ hoặc sai độ dài | `bad_signature`, không ném lỗi |
| UP-U30 | Thân bị sửa một byte | `bad_signature` |
| UP-U41 | `reducePayload` với payload mẫu của Upload-Post | Chỉ còn mã tham chiếu và `body_sha256`; không có email, `title`, `caption` |

**Đọc kết quả** (`readOutcome`, HD §8.2):

| Mã | Kiểm | Kết quả mong đợi |
|---|---|---|
| UP-U31 | `error_code` = `account_reauth_required` | `failed` với mã đó; service chuyển tài khoản sang `lost` |
| UP-U32 | `account_checkpoint_required` | Lý do riêng: "mở Instagram để xác nhận"; tài khoản vẫn `connected` |
| UP-U33 | `account_restricted` kèm `restricted_until` | Lưu thời điểm hết tạm dừng, không thử lại trước đó |
| UP-U34 | `content_rejected` | `failed`, gợi ý sửa chú thích; không gửi lại |
| UP-U35 | Lỗi không có `error_code` | `failed` với `UNRECOGNIZED`, vào xử lý tay |
| UP-U42 | `success: true`, `message: "Queued"`, trạng thái chung `in_progress` | `waiting`, chưa phải đã đăng |
| UP-U43 | `success: true` kèm `fallback_to_inbox: true` | `failed` với `TIKTOK_SENT_TO_INBOX` |
| UP-U44 | TikTok `success: true`, `post_url: null` | `published`, `postRef` = `null` (mã tạm không được lưu) |
| UP-U45 | `youtube_project_daily_upload_limit` có và không có `retry_at` | `deferred`; `failed` |
| UP-U46 | `skipped: true`, trạng thái chung `failed` | `failed` với `ACCOUNT_NOT_CONNECTED` |
| UP-U47 | TikTok báo "internal error" | `unknown`, không phải `failed` |
| UP-U48 | Trạng thái chung `failed`, `results` rỗng | `unknown` với `NO_PLATFORM_RESULT` |
| UP-U49 | Kết quả của mạng là `retryable`, trạng thái chung `processing` | `waiting` |
| UP-U50 | Cộng dồn `reconcileDelaySeconds` từ 0 tới 24 giờ | Không quá 60 lần |

---

## 3. Ca tích hợp (TH)

Thứ tự theo HD §14.

| Mã | Kiểm | Kết quả mong đợi |
|---|---|---|
| UP-I01 | `ensureProfile` chạy 2 lần cho cùng tài năng | Một lần `POST /users`; tên hồ sơ không đổi |
| UP-I02 | Tạo hồ sơ bị quá hạn chờ, hồ sơ thật đã có | Đọc lại cùng tên, ghi hai cột vào `talents`; không tạo tên khác |
| UP-I03 | Tài năng chưa 利用中 bấm kết nối | 409/403, không gọi Upload-Post |
| UP-I04 | Tài năng A gọi `verify` cho tài năng B / quản lý gọi route `me` | 404/403; không lộ dữ liệu |
| UP-I05 | URL trả về `connect_status=success` nhưng hồ sơ chưa có mạng đó | Không lưu `connected` |
| UP-I06 | Kết nối lại ra tài khoản khác khi còn lịch | Chặn gửi mới cho mạng đó; lịch cũ không gắn sang tài khoản mới |
| UP-I06b | Tài năng ngắt tài khoản mạng còn 2 lịch | 409 `SOCIAL_ACCOUNT_HAS_SCHEDULES`; không gọi Upload-Post; trả danh sách 2 lịch. Hủy xong thì ngắt được |
| UP-I07 | Webhook hợp lệ | Một hàng `provider_callbacks` + một sự kiện outbox trong cùng giao dịch; trả 200 |
| UP-I08 | Cùng `X-Upload-Post-Delivery` gửi 2 lần; cùng mã mà thân khác | Lần 2: 200, không thêm hàng. Thân khác: 409, không ghi đè |
| UP-I09 | DB lỗi khi ghi `provider_callbacks` | 5xx (để Upload-Post gửi lại); không trả 200 |
| UP-I10 | `upload_completed` đến trước khi lưu `job_id`; gửi lại thủ công (mã mới, `Redelivery-Of`) | Ghép được bằng `external_id`; chỉ một thông báo |
| UP-I11 | Sự kiện lỗi cũ đến sau sự kiện thành công | Delivery giữ `published` |
| UP-I12 | Bài `awaiting_approval` | Không có request gửi lịch nào |
| UP-I13 | Bài ảnh, ba mạng đã nối | Hai delivery (Instagram, TikTok); YouTube không gửi |
| UP-I14 | Hai worker nhận cùng `publishing.submit` | Đúng một POST; khóa chống trùng là UNIQUE trong DB |
| UP-I15 | POST quá hạn chờ, rồi worker chạy lại; worker chết sau khi ghi `first_sent_at` | Cả hai: không POST mới, delivery `unknown`, có sự kiện `publishing.reconcile`; đối soát tìm thấy `job_id` → `submitted` |
| UP-I16 | Công tắc dừng bật: (a) trước khi ghi `first_sent_at`; (b) sau đó, trước khi Upload-Post trả 202 | (a) delivery `cancelled`, không POST. (b) `cancel_requested`, vẫn lưu `job_id`, rồi có `publishing.cancel` |
| UP-I17 | Tài năng chấp nhận bài thứ 4 trong ngày | Không bị chặn vì trần số bài (không có trần); vẫn kiểm các điều kiện khác |
| UP-I18 | Quản lý hủy bài đã gửi ba mạng | Ba DELETE; ba delivery `cancelled`; bài về `draft`, `scheduled_at` trống; có nhật ký thao tác |
| UP-I19 | DELETE trả 200 nhưng đối soát thấy đã đăng | Giữ `published`, báo "hủy không kịp" |
| UP-I20 | Dừng đăng của một tài năng có 10 bài đã hẹn, 2 lần DELETE lỗi | Quản trị hiện 2 lịch chưa hủy xong; không gửi bài mới; mở lại không khôi phục bài đã hủy |
| UP-I21 | Đổi tài năng sang `ended`; đổi sang `paused` | Đều hủy hết lịch. `ended`: xóa hồ sơ chỉ sau khi hủy xong. `paused`: giữ hồ sơ |
| UP-I22 | Lấy số liệu 2 lần cùng ngày | Một hàng mỗi tài khoản mỗi ngày |
| UP-I23 | Thiếu số người theo dõi TikTok ở `analytics` | Lấy từ `audience.followers_daily`; không có thì `null` kèm lý do, không phải 0 |
| UP-I24 | Một mạng trả HTTP 200 nhưng bên trong là `success: false`, "Reauth required" | Số của mạng đó `null`, tài khoản `lost`; hai mạng còn lại vẫn lưu. Request có tham số `platforms` |
| UP-I25 | Tài năng hoặc quản lý ra lệnh đăng lại bài lỗi ở một mạng | Chỉ mạng lỗi; hàng mới `attempt_no` + 1, `operation_id` mới; giờ do AI chọn ở khung kế tiếp; không gọi `posts/retry` |
| UP-I26 | Bài lỗi mà không ai ra lệnh; tài năng hủy bài của người khác | Không có lần đăng lại nào; 404, không gọi Upload-Post |
| UP-I27 | Webhook `upload_deferred` có `retry_at` và `job_id` mới | Delivery vẫn `submitted`; `scheduled_at`, `provider_job_ref` đổi theo; báo tài năng một lần; không POST. Hủy sau đó dùng `job_id` mới |
| UP-I28 | Một tài khoản trả 401 `instagram_reauth_required` | Chỉ tài khoản đó `lost`; tài năng khác vẫn gửi được |
| UP-I29 | TikTok đăng xong nhưng mã bài về sau 3 giờ, không có webhook mới | Đối soát lấy được mã và URL; quá 24 giờ thì dừng hỏi |
| UP-I30 | Mất webhook hoàn toàn | Sau giờ đăng 1 giờ, `publishing.reconcile` tự lấy được kết quả |
| UP-I31 | Hủy lúc còn 30 giây, DELETE trả 409 `scheduled_post_in_progress` | Không ghi `cancelled`; chờ kết quả thật; báo "hủy không kịp" |
| UP-I32 | Đang dừng: tài năng chấp nhận bài, rồi (a) mở lại trước giờ; (b) tới giờ vẫn dừng | Bài `on_hold`, không có delivery. (a) thành `scheduled` và gửi. (b) `not_posted`, lý do `stopped` |
| UP-I33 | Hủy bài ba mạng, một mạng đã đăng xong | Mạng đó `published`, hai mạng kia `cancelled`; bài không về `draft` |
| UP-I34 | Reel đã đăng 1 giờ, kiểm bản quyền trả `matches_found: true`; trả `instagram_reconnect_required` | Báo tài năng và quản lý một lần; ca sau bỏ qua, không báo lỗi |
| UP-I35 | TikTok để riêng tư (không có `PUBLIC_TO_EVERYONE`) | `failed` với `TIKTOK_ACCOUNT_PRIVATE`; không gửi mức hẹp hơn; hai mạng kia vẫn gửi |
| UP-I36 | Quyền của LOGIN `talent_api` | Ghi được `social_accounts`, `post_deliveries`, `provider_callbacks`; DELETE ba bảng này bị từ chối |

---

## 4. Ca Upload-Post thật (UP)

Chạy theo UP-K01〜K12 (HD §15). Mỗi ca lưu bằng chứng đã lược (mã HTTP, các trường liên quan, ảnh màn hình nếu là luồng giao diện).

| Mã | Kiểm | Kết quả cần ghi |
|---|---|---|
| UP-M01 | Tạo, đọc, xóa hồ sơ; tạo vượt số hồ sơ của gói (đã tắt `auto-upgrade`) | Mã 403 và thân lỗi khi vượt; không phát sinh phí |
| UP-M02 | Kết nối Instagram (doanh nghiệp), TikTok, YouTube trên máy tính | `connect_status`, hồ sơ đọc lại có tài khoản |
| UP-M03 | Như UP-M02 trên PWA đã cài, chia 4 ô: iPhone / Android × **có** / **không** cài app TikTok (làm lại cho Instagram, YouTube). Mỗi ô: bấm kết nối ở màn kết nối, đăng nhập, cho phép | Trang đăng nhập mở ở đâu (khung trình duyệt / app TikTok / Safari, Chrome); sau khi cho phép thì về đâu; trang `/sns/return` có phiên không; quay lại PWA thì `verify` tự chạy và màn kết nối hiện 接続済み; tài khoản TikTok tạo bằng Apple/Google/số điện thoại có đăng nhập được trên web không (HD §6.2, §6.2a) |
| UP-M04 | Từ chối cấp quyền; để quá 15 phút rồi mới mở URL | `ACCESS_DENIED`; `INVALID_STATE` |
| UP-M05 | Instagram cá nhân; YouTube có nhiều kênh; nối cùng tài khoản vào hồ sơ thứ hai | Lỗi trả về; kênh được chọn; `account_moved` và webhook của hồ sơ cũ |
| UP-M06 | Hẹn giờ video và ảnh cho từng mạng; nhiều ảnh; bài ảnh TikTok có chú thích 300 ký tự | 202 + `job_id`; bài đăng đúng giờ; chú thích hiện đủ chữ |
| UP-M07 | Gửi lại cùng `Idempotency-Key` (cùng nội dung, khác nội dung) | Có nhận lại việc cũ không; có trường nào báo việc cũ |
| UP-M08 | Ngắt mạng ngay sau khi gửi POST | `status`/`history` theo `request_id` có thấy không, sau bao lâu |
| UP-M09 | Hủy trước giờ 1 giờ, 90 giây, 30 giây; hủy 5 bài liên tiếp | Kết quả DELETE (có 409 không), bài có lên không |
| UP-M10 | Webhook đủ năm sự kiện (`upload_deferred` chỉ kiểm là đã đăng ký được); kiểm chữ ký thật; gửi lại thủ công | Header thật, payload thật (đã lược), thứ tự |
| UP-M11 | Thu hồi quyền ứng dụng trên mạng rồi đăng, rồi đọc số liệu | `error_code` thật từng mạng; có `social_account_reauth_required` không |
| UP-M12 | Video gắn nhãn AI trên ba mạng | Nhãn có hiện trên bài không |
| UP-M13 | Lịch tương lai gửi video bằng signed URL hết hạn trước giờ đăng; video HEVC của iPhone; WebM | Bài có lên không; Upload-Post chép tư liệu lúc nào; định dạng nào bị từ chối |
| UP-M14 | Gửi lại một bài lỗi như delivery mới, cùng tư liệu và chú thích | Có bị coi là trùng không |
| UP-M15 | `analytics`, `post-analytics`, `audience`, `best-times` cho tài khoản thử | Chỉ số có thật, `confidence`, độ trễ số liệu |
| UP-M16 | Đọc `X-RateLimit-*`, `api_usage.count` trên gói đang dùng | Hạn mức thật so với bảng HD §12 |
| UP-M17 | Tài khoản TikTok riêng tư và công khai | `privacy_level_options` thật; `capabilities` có gì |
| UP-M18 | Reel có bài hát bản quyền và Reel không có, trên tài khoản thử ở Nhật | Kết quả `copyright`, sau bao lâu thì `completed`; Reel có bị tắt tiếng hoặc chặn không |
| UP-M19 | Đọc `GET /instagram/audio` với tài khoản Nhật (không đăng) | Có `audio` trong `capabilities` không; có phải nối Trang Facebook không; danh sách có nhạc Nhật không |
