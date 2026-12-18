# Ca kiểm thử Upload-Post

Đi kèm [HUONG_DAN_TICH_HOP_VI.md](HUONG_DAN_TICH_HOP_VI.md) (viết tắt HD).

**Loại kiểm thử:**
- **ĐV** (đơn vị): `npm test` trong repo `ai-talent-os-be`, với Upload-Post giả (hàm `fetch` giả); chạy được không cần mạng.
- **TH** (tích hợp BE): `node:test` + PostgreSQL cục bộ (`npm run test:local`), chạy dưới LOGIN `talent_api` thuộc `talent_runtime`, Upload-Post giả. Cần migration UP-D1〜D6 và bật ghi các bảng đăng bài (HD §4).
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
| UP-U07 | 401 | `auth`; không gọi thêm lần nào |
| UP-U08 | 403 (`TEAM_SEAT_SUSPENDED`, vượt số hồ sơ) | `plan`, giữ `providerCode` |
| UP-U09 | 429 kèm `X-RateLimit-Reset` | `rate_limited`, `retryAfterSeconds` ≥ 5 |
| UP-U10 | 429 `SCHEDULED_POSTS_LIMIT`; 429 kèm `violations`; 429 "monthly limit" | `quota` cả ba |
| UP-U11 | 409 `IDEMPOTENCY_KEY_IN_USE` | `conflict` |
| UP-U12 | Thân lỗi không phải JSON | Vẫn phân loại theo mã HTTP, không ném lỗi parse |
| UP-U13 | `startConnect` nhận `authorize_url` không phải `https://` | `unavailable` (`BAD_RESPONSE`) |
| UP-U14 | `cancelSchedule('a/b')` | Đường dẫn là `/api/uploadposts/schedule/a%2Fb` |
| UP-U15 | Log của adapter (bắt `console.*`) | Không có API key, `authorize_url`, chú thích, email |

**Form gửi lịch** (HD §7.2):

| Mã | Kiểm | Kết quả mong đợi |
|---|---|---|
| UP-U16 | Giờ đăng đã qua | `SCHEDULE_TIME_PASSED`; không có form nào được tạo |
| UP-U17 | Bài ảnh cho YouTube | `PLATFORM_NOT_APPLICABLE` |
| UP-U18 | YouTube | `title` = tiêu đề (≤ 100 ký tự), `description` = chú thích; tiêu đề 101 ký tự → `PLATFORM_INPUT_INVALID` |
| UP-U19 | Instagram, TikTok | Chú thích ở `title`; không có `description` |
| UP-U20 | TikTok thiếu `tiktokPrivacy` | `PLATFORM_INPUT_INVALID` |
| UP-U21 | Video AI cho từng mạng | TikTok `is_aigc`, Instagram `is_ai_generated`, YouTube `containsSyntheticMedia` = `true`; tư liệu không phải AI thì không có trường nào |
| UP-U22 | `scheduled_date` | ISO-8601 UTC có `Z`; không có trường `timezone` |
| UP-U23 | Mọi form | Đúng một `platform[]`; có `async_upload=true`, `request_id`, `external_id` |
| UP-U24 | Gọi gửi | Header `Idempotency-Key` = khóa của delivery; không đặt `Content-Type` bằng tay |

**Chữ ký webhook** (HD §8.1):

| Mã | Kiểm | Kết quả mong đợi |
|---|---|---|
| UP-U25 | Chữ ký đúng với bí mật mới, danh sách `[cũ, mới]` | `ok` |
| UP-U26 | Chữ ký tính bằng bí mật không có trong danh sách | `bad_signature` |
| UP-U27 | Timestamp lệch 301 giây (cả hai phía) | `stale` |
| UP-U28 | Thiếu header; không có tiền tố `sha256=`; timestamp không phải số | `missing` |
| UP-U29 | Hex không hợp lệ hoặc sai độ dài | `bad_signature`, không ném lỗi |
| UP-U30 | Thân bị sửa một byte | `bad_signature` |

**Phân loại lỗi mạng xã hội** (HD §9; mẫu chuỗi chốt sau UP-K08):

| Mã | Kiểm | Kết quả mong đợi |
|---|---|---|
| UP-U31 | Các chuỗi mất phiên và `tiktok_reconnect_required` | `reauth_required` |
| UP-U32 | `account_checkpoint_required` | Lý do riêng: "mở Instagram để xác nhận", không phải `reauth_required` |
| UP-U33 | `account_restricted` kèm `restricted_until` | Lưu thời điểm hết tạm dừng, không thử lại trước đó |
| UP-U34 | `content_rejected` (`spam_risk_text`) | `publish_failed`, gợi ý sửa chú thích; không gửi lại |
| UP-U35 | Chuỗi lỗi lạ | `publish_failed`, lý do "không rõ", vào đối soát tay |

---

## 3. Ca tích hợp (TH)

Thứ tự theo HD §14.

| Mã | Kiểm | Kết quả mong đợi |
|---|---|---|
| UP-I01 | `social.provision` chạy 2 lần cho cùng tài năng | Một lần `POST /users`; tên hồ sơ không đổi |
| UP-I02 | Tạo hồ sơ bị quá hạn chờ, hồ sơ thật đã có | Đọc lại cùng tên, đánh dấu `active`; không tạo tên khác |
| UP-I03 | Tài năng chưa 利用中 bấm kết nối | 409/403, không gọi Upload-Post |
| UP-I04 | Tài năng A gọi `verify` cho tài năng B / quản lý gọi route `me` | 404/403; không lộ dữ liệu |
| UP-I05 | URL trả về `connect_status=success` nhưng hồ sơ chưa có mạng đó | Không lưu `connected` |
| UP-I06 | Kết nối lại ra tài khoản khác khi còn lịch | Chặn gửi mới cho mạng đó; lịch cũ không gắn sang tài khoản mới |
| UP-I06b | Tài năng ngắt tài khoản mạng còn 2 lịch | 409 `SOCIAL_ACCOUNT_HAS_SCHEDULES`; không gọi Upload-Post; trả danh sách 2 lịch. Hủy xong thì ngắt được |
| UP-I07 | Webhook hợp lệ | Một hàng hộp thư + một sự kiện outbox trong cùng giao dịch; trả 200 |
| UP-I08 | Cùng `X-Upload-Post-Delivery` gửi 2 lần; cùng mã mà thân khác | Lần 2: 200, không thêm hàng. Thân khác: 409, không ghi đè |
| UP-I09 | DB lỗi khi ghi hộp thư | 5xx (để Upload-Post gửi lại); không trả 200 |
| UP-I10 | `upload_completed` đến trước khi lưu `job_id`; gửi lại thủ công (mã mới, `Redelivery-Of`) | `unmatched` rồi ghép được sau; chỉ một thông báo |
| UP-I11 | Sự kiện lỗi cũ đến sau sự kiện thành công | Delivery giữ `published` |
| UP-I12 | Bài `awaiting_approval` | Không có request gửi lịch nào |
| UP-I13 | Bài ảnh, ba mạng đã nối | Hai delivery (Instagram, TikTok); YouTube không gửi |
| UP-I14 | Hai worker nhận cùng `publishing.submit` | Đúng một POST; khóa chống trùng là UNIQUE trong DB |
| UP-I15 | POST quá hạn chờ, rồi worker chạy lại | Không POST mới; đối soát tìm thấy `job_id` → `submitted` |
| UP-I16 | Công tắc dừng bật giữa lúc ghi ý định và lúc Upload-Post trả 202 | Sinh `publishing.cancel` bù ngay |
| UP-I17 | Tài năng chấp nhận bài thứ 4 trong ngày | Không bị chặn vì trần số bài (không có trần); vẫn kiểm các điều kiện khác |
| UP-I18 | Quản lý hủy bài đã gửi ba mạng | Ba DELETE; bài `cancelled`, `manager_cancelled`; có nhật ký thao tác |
| UP-I19 | DELETE trả 200 nhưng đối soát thấy đã đăng | Giữ `published`, báo "hủy không kịp" |
| UP-I20 | Dừng đăng của một tài năng có 10 bài đã hẹn, 2 lần DELETE lỗi | Lệnh dừng chưa xong; màn quản trị hiện 2 bài chưa hủy; không gửi bài mới; mở lại không khôi phục bài đã hủy |
| UP-I21 | Đổi tài năng sang 退会 | Như UP-I20 với `talent_ended`; xóa hồ sơ chỉ sau khi hủy xong |
| UP-I22 | Lấy số liệu 2 lần cùng ngày | Một hàng mỗi tài khoản mỗi ngày |
| UP-I23 | Thiếu số người theo dõi TikTok ở `analytics` | Lấy từ `audience.followers_daily`; không có thì `null` kèm lý do, không phải 0 |
| UP-I24 | Lỗi ở một mạng | Hai mạng còn lại vẫn lưu |
| UP-I25 | Tài năng hoặc quản lý ra lệnh đăng lại bài lỗi ở một mạng | Chỉ mạng lỗi; `generation` mới; khóa mới; giờ do AI chọn ở khung kế tiếp; có người ra lệnh |
| UP-I26 | Tài năng gọi API hủy lịch; bài lỗi mà không ai ra lệnh | Hủy: 403. Bài lỗi: không có lần đăng lại nào |

---

## 4. Ca Upload-Post thật (UP)

Chạy theo UP-K01〜K11 (HD §15.2). Mỗi ca lưu bằng chứng đã lược (mã HTTP, các trường liên quan, ảnh màn hình nếu là luồng giao diện).

| Mã | Kiểm | Kết quả cần ghi |
|---|---|---|
| UP-M01 | Tạo, đọc, xóa hồ sơ; tạo vượt số hồ sơ của gói | Mã 403 và thân lỗi khi vượt |
| UP-M02 | Kết nối Instagram (doanh nghiệp), TikTok, YouTube trên máy tính | `connect_status`, hồ sơ đọc lại có tài khoản |
| UP-M03 | Như UP-M02 trên PWA đã cài, chia 4 ô: iPhone / Android × **có** / **không** cài app TikTok (làm lại cho Instagram, YouTube). Mỗi ô: bấm kết nối ở màn kết nối, đăng nhập, cho phép | Trang đăng nhập mở ở đâu (khung trình duyệt / app TikTok / Safari, Chrome); sau khi cho phép thì về đâu; trang `/sns/return` có phiên không; quay lại PWA thì `verify` tự chạy và màn kết nối hiện 接続済み; tài khoản TikTok tạo bằng Apple/Google/số điện thoại có đăng nhập được trên web không (HD §6.2, §6.2a) |
| UP-M04 | Từ chối cấp quyền; để quá 15 phút rồi mới mở URL | `ACCESS_DENIED`; `INVALID_STATE` |
| UP-M05 | Instagram cá nhân; YouTube có nhiều kênh; nối cùng tài khoản vào hồ sơ thứ hai | Lỗi trả về; kênh được chọn; `account_moved` và webhook của hồ sơ cũ |
| UP-M06 | Hẹn giờ video và ảnh cho từng mạng; nhiều ảnh; chú thích dài | 202 + `job_id`; bài đăng đúng giờ; trường chú thích của bài ảnh |
| UP-M07 | Gửi lại cùng `Idempotency-Key` (cùng nội dung, khác nội dung) | Có nhận lại việc cũ không; có trường nào báo việc cũ |
| UP-M08 | Ngắt mạng ngay sau khi gửi POST | `status`/`history` theo `request_id` có thấy không, sau bao lâu |
| UP-M09 | Hủy trước giờ 1 giờ; hủy trước giờ 1 phút; hủy 5 bài liên tiếp | Kết quả DELETE, bài có lên không |
| UP-M10 | Webhook đủ bốn sự kiện; kiểm chữ ký thật; gửi lại thủ công | Header thật, payload thật (đã lược), thứ tự |
| UP-M11 | Thu hồi quyền ứng dụng trên mạng rồi đăng | Chuỗi lỗi thật từng mạng; có `social_account_reauth_required` không |
| UP-M12 | Video gắn nhãn AI trên ba mạng | Nhãn có hiện trên bài không |
| UP-M13 | Lịch tương lai, không xóa tệp trên Supabase Storage sau khi gửi (bản gốc lâu dài) | Upload-Post đã chép tư liệu hay lỗi lúc đăng |
| UP-M14 | `posts/retry` sau khi một mạng lỗi | Mã việc mới, tư liệu dùng lại, có bị chặn trùng 48 giờ không |
| UP-M15 | `analytics`, `post-analytics`, `audience`, `best-times` cho tài khoản thử | Chỉ số có thật, `confidence`, độ trễ số liệu |
| UP-M16 | Đọc `X-RateLimit-*`, `api_usage.count` trên gói đang dùng | Hạn mức thật so với bảng HD §12 |
