# Hướng dẫn tích hợp Upload-Post

Hướng dẫn dựng phần đăng bài qua Upload-Post:
- đăng ký từng tài năng với Upload-Post, cho tài năng tự kết nối Instagram, TikTok, YouTube (SCD 8-2);
- gửi lịch đăng cùng một tư liệu và chú thích lên các mạng đã kết nối, theo dõi kết quả **riêng từng mạng** (8-3);
- hủy lịch, dừng đăng tự động, báo đăng lỗi và mất kết nối (7-2, 7-5, 8-5, 8-6);
- lấy số liệu mỗi ngày và khung giờ tương tác (8-7, 8-9, 3-10).

**Cập nhật 23/12/2026:** đối chiếu lại với tài liệu Upload-Post (bản 20/12), migration thật của `ai-talent-os-be` và Sprint 5 của `ai-talent-os-docs`. Thay đổi chính so với bản 18/12:
- §4 viết lại theo bảng thật, bỏ UP-D1〜D6;
- sửa chú thích bài ảnh TikTok, nháp TikTok, phân loại lỗi 401/403/409/429, tham số số liệu;
- thêm hạn mức YouTube dùng chung (§7.6), nhạc bản quyền (§7.7), việc chờ quyết định (§16).

Mã mẫu đã qua kiểm kiểu trên bản sao của `ai-talent-os-be` và kiểm tra với dữ liệu giả. SQL ở §4.2 đã chạy trên PostgreSQL 17 tạm, sau mọi migration của `main`. **Chưa gọi Upload-Post thật** vì chưa có khóa API.

Ca kiểm thử ở [CA_KIEM_THU_VI.md](CA_KIEM_THU_VI.md) (viết tắt **CK**). Đăng nhập, phiên, quyền ở [../supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md](../supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md); thông báo push ở [../pwa-platform-spec/HUONG_DAN_TICH_HOP_VI.md](../pwa-platform-spec/HUONG_DAN_TICH_HOP_VI.md); nơi lưu ảnh, video ở [../KIEN_TRUC_LUU_TRU_SUPABASE.md](../KIEN_TRUC_LUU_TRU_SUPABASE.md).

**Đọc trước:**
- [TECH_STACK_VA_CAU_TRUC_DU_AN.md](../TECH_STACK_VA_CAU_TRUC_DU_AN.md): chỗ đặt mã, worker, mẫu outbox;
- [QUY_TAC_THIET_KE_DB.md](../../database-design/QUY_TAC_THIET_KE_DB.md): quy tắc migration, thứ tự khóa;
- Story S5-01〜S5-10 trong `ai-talent-os-docs/requirements/model/scope.md`;
- SCD EP06 (7-2, 7-5, 7-7, 8-2〜8-6, 9-1) và EP07 (3-10, 8-1, 8-7〜8-9).

---

## 1. Yêu cầu

| Mục | Quy tắc |
|---|---|
| Mạng | Instagram, TikTok, YouTube. Cùng tư liệu và chú thích cho cả ba; bài chỉ có ảnh thì bỏ YouTube; mạng chưa kết nối thì bỏ qua. Talent chọn mạng sẽ đăng ở T-12 (`posts.destinations`, xem `ai-core/TOOLS_AND_COMMANDS.md` §3.2): chỉ lập delivery cho mạng vừa được chọn vừa đã kết nối |
| Số tài khoản | Một tài khoản mỗi mạng cho mỗi tài năng; tài khoản của nhóm (ユニット, nhóm nghệ sĩ) coi là tài khoản công ty |
| Ai kết nối | Tài năng tự đăng nhập mạng xã hội. Instagram phải là tài khoản doanh nghiệp hoặc nhà sáng tạo |
| Cách kết nối | **Connect API** (`oauth/{platform}/start`, hạn 15 phút, màn do mình dựng). Adapter phải đổi được sang trang kết nối dựng sẵn hạn 48 giờ (`generate-jwt`) mà không sửa nghiệp vụ |
| Đổi, ngắt tài khoản mạng | Chặn khi tài khoản đó còn lịch đăng; hiện danh sách lịch để tài năng tự hủy trước |
| Lúc đăng ký hồ sơ Upload-Post | Khi bấm kết nối lần đầu (S5-01; chờ chốt, UP-Q01 ở §16). Phí Upload-Post tính theo số hồ sơ |
| Hai cách đăng | 自動投稿 (đăng tự động: chọn chủ đề, tải tư liệu một lần cho một khoảng, hệ thống tự viết và hẹn giờ, không qua quản lý duyệt) và 要確認 (xác nhận từng bài). Phần Upload-Post giống nhau, chỉ khác nơi phát lệnh hẹn giờ. Đăng tự động: AI chọn ảnh hợp chủ đề (không theo thứ tự tải lên), thiếu ảnh xử lý theo No.83; T-10 có nút「自動投稿を止める」, bấm thì hủy các lịch đã hẹn của khoảng đó ([QA] No.70) |
| Bài chờ duyệt | Giữ ở hệ thống, **chưa gửi** Upload-Post; chỉ gửi khi đã duyệt. [QA] No.162 ghi duyệt **theo từng mạng**; DB thật và S5-08 duyệt theo bài: chờ chốt (UP-Q03, §16) |
| Quá giờ mà chưa duyệt | Bài chuyển **「期限切れ」 (hết hạn, `expired`)**, chưa gửi Upload-Post; báo talent và quản lý. Quản lý vẫn duyệt được sau đó; duyệt xong thì **đăng ngay** (gửi không có `scheduled_date`, §7.1). Không còn quy tắc "hủy khi hết hạn" ([QA] No.103, Close 08/12 theo 0.6版 M-04) |
| Từ cấm | AI viết lại rồi đặt lịch; không thêm bước tài năng xác nhận lại. Danh sách từ cấm đổi không quét lại lịch đã kiểm |
| Giờ đăng | Hệ thống chọn (AI theo số liệu, rồi tới chỉ thị của công ty); nhịp, khoảng cách giữa hai bài và khung giờ nằm trong chỉ thị cho AI, không viết cứng trong mã. Mỗi mạng một giờ, lệch vài phút giữa các tài năng, bài thứ hai trong ngày cách ít nhất 3 giờ (S5-03) |
| Trần số bài/ngày | **Không đặt**. Chỉ còn giới hạn của Upload-Post và từng mạng (§12) |
| TikTok | Đăng trực tiếp (`DIRECT_POST`), không gửi nháp; không thêm ô để tài năng chọn phạm vi công khai từng bài. Còn chờ TikTok trả lời về quy định (OI-108) |
| Đăng lại bài lỗi | Không tự đăng lại. Khi người dùng ra lệnh: chỉ đăng lại **mạng lỗi**, giờ mới do AI chọn ở khung kế tiếp (§10.3) |
| Hủy lịch | Quản lý hủy ở màn quản trị (M-09); **tài năng cũng hủy được ở T-16** tới trước giờ đăng ([QA] No.95, 106). Hệ thống hủy cả bên Upload-Post. Bài bị hủy quay về 投稿案 (bản nháp), không tự hẹn lại; muốn đăng thì tài năng 採用 lại. Bài của đăng tự động bị hủy chỉ bỏ lượt đó, ảnh vẫn dùng được cho ngày khác ([QA] No.61, 134). Tài năng không chọn hay đổi giờ đăng ([QA] No.106) |
| Dừng đăng tự động | Công tắc từng tài năng; dừng thì hủy cả lịch đã hẹn, mở lại không khôi phục bài đã hủy. Bài chấp nhận **trong lúc dừng** được giữ chờ, mở lại thì gửi nếu còn kịp giờ ([QA] No.60, §10.2). Không có nút hủy toàn bộ lịch |
| Tạm nghỉ (一時停止) | Hủy cả lịch đã hẹn (S5-04) |
| Dừng hệ thống (bảo trì, sự cố) | Không có nút dừng toàn bộ đăng tự động; khi cần thì dừng chính hệ thống ([QA] No.77). Phải hủy cả lịch đã gửi Upload-Post trước: tắt hệ thống không tự hủy lịch ở Upload-Post (§10.2) |
| Chờ thanh toán (支払い待ち) | Tháng đầu dùng bình thường. Sau đó dừng AIコーチ, tạo video và **đặt lịch mới**; lịch **đã gửi vẫn đăng** ([QA] No.151, Close 08/12 theo 0.6版 11-7; Dexxa còn hỏi lại khách, UP-Q04 ở §16) |
| Tài khoản văn phòng (事務所アカウント) | Khoảng 8 tài khoản, mỗi tài khoản một hồ sơ Upload-Post. Không có chuyển tài khoản trong PWA. Đăng nhập ứng dụng bằng chính tài khoản đó để kết nối mạng và đăng bài như tài năng (S5-10), hoặc quản lý tạo và đặt lịch qua M-17「AIと会話」 ([QA] No.152). Gửi Upload-Post qua cùng đường `publishing.submit`, không qua duyệt |
| Mất kết nối | Kiểm mỗi ngày một lần, cộng webhook. Báo tài năng và quản lý, mỗi lần mất một lần |
| Báo đăng lỗi | Lỗi do mạng xã hội hoặc đường truyền chỉ báo tài năng; lỗi khác báo cả quản lý (§9.2) |
| Nhạc | Không gắn nhạc qua API; video AI chỉ dùng nhạc miễn phí bản quyền (§7.7) |
| Số liệu | Lấy mỗi ngày một lần; lỗi thì lấy lại ở lần sau |
| Nhãn nội dung AI | Video do AI tạo phải gắn nhãn theo từng mạng |
| 退会 (rút khỏi hệ thống) | Hủy lịch, ngừng tính phí; không quay lại 利用中; dữ liệu tự xóa sau 6 tháng |
| Sự cố dịch vụ ngoài | Chỉ tắt chức năng liên quan, báo bài lỗi |

### 1.1. Ngoài phạm vi

Không làm:
- OAuth trực tiếp với từng mạng;
- tự đăng lại bài lỗi, tự xóa bài đã đăng;
- trả lời tin nhắn hay bình luận tự động, chạy quảng cáo, gắn nhạc thịnh hành qua API (§7.7);
- sửa lịch bằng `PATCH` (đổi nội dung thì hủy rồi hẹn lại).

Upload-Post có nhiều khả năng khác; thấy có endpoint không phải lý do để mở thêm tính năng.

---

## 2. Kiến trúc và vị trí mã

```mermaid
flowchart LR
  PWA["PWA tài năng / màn quản trị"] -->|"REST, phiên đăng nhập"| API["api (Hono, repo ai-talent-os-be)"]
  API --> DB[("Supabase Postgres<br/>bảng nghiệp vụ + outbox")]
  WK["worker"] --> DB
  API -->|"bắt đầu kết nối, đọc hồ sơ"| UP["Upload-Post"]
  WK -->|"gửi lịch, hủy, đối soát, số liệu"| UP
  UP --> SNS["Instagram / TikTok / YouTube"]
  UP -.->|"webhook có chữ ký, qua nginx"| API
  WK -->|"tư liệu đọc từ Supabase Storage"| UP
```

| Phần | Chỗ đặt | Việc |
|---|---|---|
| Adapter | `src/infra/upload-post/` (`client.ts`, `form.ts`, `webhook.ts`, `result.ts`) | Gọi HTTP, phân loại lỗi, kiểm chữ ký. Không biết gì về nghiệp vụ |
| Kết nối mạng | `src/modules/publishing/social-accounts.ts` | Hồ sơ Upload-Post, Connect API, trạng thái kết nối, chặn ngắt khi còn lịch. Route `/api/v1/me/social-accounts/*` |
| Đăng bài | `src/modules/publishing/` (các file còn lại) | Lập delivery, gửi lịch, hủy, dừng, webhook, đối soát |
| Số liệu | `src/modules/metrics/` | Lấy số liệu mỗi ngày, lưu DB |
| Worker | `src/worker.ts` | Đọc `app_private.outbox_events`, gọi Upload-Post ngoài giao dịch |

Quy tắc:
- **API key chỉ ở BE và worker.** Trình duyệt không nhận API key, profile JWT hay token mạng xã hội.
- Route không chứa quy tắc đăng; adapter không tự hẹn lịch hay gửi thông báo.
- Một request Upload-Post chỉ nhắm **một mạng**. Một bài video tạo tối đa ba delivery độc lập, để hủy, đối soát và báo lỗi theo từng mạng. Upload-Post cho gửi nhiều mạng một lần, nhưng làm vậy thì không tách được kết quả và khóa chống trùng.
- Upload-Post giữ lịch và tự đăng đúng giờ. Hệ thống **không** có bộ hẹn giờ thứ hai tự đăng lúc tới giờ.
- Không giữ giao dịch DB mở trong lúc chờ HTTP: nhận việc (lease) trong giao dịch ngắn → gọi HTTP → lưu kết quả trong giao dịch mới có kiểm `version`.

---

## 3. Cấu hình

Biến môi trường (file env của BE trên VPS, chỉ ở `api` và `worker`). Thiếu biến bắt buộc thì API không khởi động và báo tên biến, không in giá trị. Chưa cấu hình thì các route đăng bài trả 503 `UPLOAD_POST_NOT_CONFIGURED`.

```dotenv
UPLOAD_POST_API_BASE_URL=https://api.upload-post.com
UPLOAD_POST_API_KEY=                 # bí mật
UPLOAD_POST_WEBHOOK_SECRETS=         # bí mật; "mới,cũ" trong lúc xoay, xong thì bỏ cũ
UPLOAD_POST_PROFILE_PREFIX=dev       # dev | stg | prod: tách hồ sơ giữa môi trường trên cùng tài khoản
UPLOAD_POST_TIMEOUT_MS=30000         # đủ cho cả bài nhiều ảnh; video gửi bằng URL nên trả lời nhanh
UPLOAD_POST_CONNECT_RETURN_URL=https://app.<tên miền>/sns/return   # trang FE trên Vercel, trong phạm vi PWA
UPLOAD_POST_PUBLISHING_ENABLED=false # công tắc kỹ thuật; tắt thì không gửi lịch mới (khác công tắc nghiệp vụ 7-5)
```

- URL webhook đăng ký ở Upload-Post: `https://api.<tên miền>/api/v1/webhooks/upload-post` (qua nginx trên VPS).
- Không để môi trường xem trước (Preview của Vercel, staging) dùng API key production hay nhận webhook production.
- Gói Upload-Post phải từ **Basic** trở lên: gói Free bị 403 với TikTok và chỉ được 1 video YouTube mỗi 30 ngày.
- Khai báo biến trong `src/config/env.ts` như các biến `FAL_*`.

---

## 4. Cơ sở dữ liệu

Phần này viết theo migration thật của `ai-talent-os-be` (`main`, 23/12/2026) và [12_schema_hoan_chinh.md](../../database-design/12_schema_hoan_chinh.md) §6.3, §7, §8. Hai nguồn khác nhau thì lấy migration thật.

### 4.1. Bảng đã có

| Bảng | Cột dùng ở đây | Ghi được chưa |
|---|---|---|
| `talents` | `status` ∈ `before_use`, `in_use` (利用中), `paused` (一時停止), `payment_waiting` (支払い待ち), `ended` (利用終了); `posting_service_profile_ref` (tên hồ sơ Upload-Post, UNIQUE), `posting_service_registered_at` (hai cột cùng có hoặc cùng trống), `is_posting_stopped`, `post_confirmation_mode` ∈ `confirm`, `no_confirm` | Được |
| `posts` | `status` ∈ `draft`, `awaiting_approval`, `returned`, `expired`, `scheduled`, `on_hold`, `published`, `failed`, `not_posted`; `not_posted_reason` ∈ `not_adopted`, `no_media`, `stopped`, `payment_waiting` (có khi và chỉ khi `not_posted`); `destinations`, `scheduled_at`, `adopted_at`, `current_revision_id`, `is_approval_requested`, `origin`, `auto_post_period_id` | Được, trừ `not_posted_reason` |
| `social_accounts` | `platform`, `status` ∈ `connected`, `lost`, `disconnected`; `external_account_ref`, `connected_at`, `lost_at`, `disconnected_at`, `last_checked_at`. Mỗi tài năng tối đa một hàng chưa ngắt cho mỗi mạng | **Chặn ghi** |
| `post_deliveries` | `platform`, `attempt_no`, `state` ∈ `pending`, `submitted`, `published`, `failed`, `cancel_requested`, `cancelled`, `unknown`; `operation_id`, `social_account_id`, `provider_job_ref`, `external_post_ref`, `scheduled_at`, `published_at`, `failure_code`. UNIQUE (`post_id`, `platform`, `attempt_no`) và UNIQUE (`operation_id`) | **Chặn ghi** |
| `post_reviews`, `post_metric_snapshots`, `follower_snapshots` | Duyệt bài; số liệu bài; số người theo dõi theo ngày (giờ Nhật) | **Chặn ghi** |
| `app_private.provider_callbacks` | Hộp nhận webhook: `provider`, `provider_event_id` (UNIQUE cùng `provider`), `payload`, `processed_at`, `error_code` | **Chặn ghi** |
| `app_private.domain_operations`, `app_private.outbox_events` | Lệnh nghiệp vụ, sự kiện cho worker. `operation_type`, `event_type` là chữ tự do, **không có CHECK**: thêm loại mới không cần migration | Được |

Quy ước dùng cột có sẵn, để không thêm cột trùng:

| Cần | Dùng |
|---|---|
| Tên hồ sơ Upload-Post | Tính được từ id: `<prefix>_t_<uuid không gạch>`. Chỉ ghi vào `talents` sau khi Upload-Post xác nhận hồ sơ có thật |
| `request_id`, `external_id` gửi Upload-Post | `post_deliveries.id` |
| `Idempotency-Key` | `post_deliveries.operation_id` |
| Mã băm nội dung đã gửi | `domain_operations.payload_hash` |
| Lần đăng lại | `attempt_no` + 1, hàng mới |
| Trạng thái "mất kết nối" | `social_accounts.status = 'lost'` |
| Kết nối lại ra tài khoản khác | So `external_account_ref`: lưu trường `username` của Upload-Post, là mã cố định (TikTok là `open_id`), không phải tên @ |

### 4.2. Migration cần thêm

Các mã UP-D1〜D6 của bản trước **bỏ hết**: DB thật đã có phần tương ứng. Còn lại một migration:

```sql
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.social_accounts
  ADD COLUMN handle text,                    -- tên @ để hiện cho người dùng; external_account_ref là mã cố định
  ADD COLUMN restriction_reason text,
  ADD COLUMN restricted_until timestamptz,
  ADD CHECK (restricted_until IS NULL OR restriction_reason IS NOT NULL);

ALTER TABLE public.post_deliveries
  ADD COLUMN first_sent_at timestamptz,      -- ghi TRƯỚC khi gọi HTTP; có giá trị nghĩa là có thể đã gửi
  ADD COLUMN external_post_url text;

-- Mở ghi: giữ trigger cùng tên, chỉ còn chặn DELETE.
DROP TRIGGER trg_social_accounts_reject_deferred_write ON public.social_accounts;
CREATE TRIGGER trg_social_accounts_reject_deferred_write BEFORE DELETE ON public.social_accounts
  FOR EACH ROW EXECUTE FUNCTION app_private.reject_runtime_deferred_write();
DROP TRIGGER trg_post_deliveries_reject_deferred_write ON public.post_deliveries;
CREATE TRIGGER trg_post_deliveries_reject_deferred_write BEFORE DELETE ON public.post_deliveries
  FOR EACH ROW EXECUTE FUNCTION app_private.reject_runtime_deferred_write();
DROP TRIGGER trg_provider_callbacks_reject_deferred_write ON app_private.provider_callbacks;
CREATE TRIGGER trg_provider_callbacks_reject_deferred_write BEFORE DELETE ON app_private.provider_callbacks
  FOR EACH ROW EXECUTE FUNCTION app_private.reject_runtime_deferred_write();

GRANT INSERT, UPDATE ON public.social_accounts TO talent_runtime;
GRANT INSERT, UPDATE ON public.post_deliveries TO talent_runtime;
GRANT INSERT, UPDATE ON app_private.provider_callbacks TO talent_runtime;
GRANT UPDATE (not_posted_reason) ON public.posts TO talent_runtime;
```

- `post_reviews` mở ở Story duyệt bài; `follower_snapshots`, `post_metric_snapshots` mở ở Story số liệu (chỉ INSERT và UPDATE cùng ngày). Không mở sớm trong migration này.
- `src/modules/talent-admin/sns.ts` đang lấy `external_account_ref` làm tên tài khoản hiện cho quản lý. Đổi sang `handle`, nếu không TikTok sẽ hiện một chuỗi mã.
- Không tắt trigger chặn ghi để thử.

### 4.3. Trạng thái bài và delivery

Một delivery là một lần gửi của một bài lên **một mạng**.

| Trạng thái delivery | Nghĩa |
|---|---|
| `pending`, `first_sent_at` trống | Chưa gửi |
| `pending`, `first_sent_at` có giá trị | Đang gửi, hoặc worker chết giữa chừng: đối soát trước, không POST ngay |
| `submitted` | Upload-Post đã nhận; chưa đăng |
| `unknown` | Không rõ Upload-Post đã nhận hay chưa: đối soát (§8.3) |
| `published`, `failed`, `cancelled` | Kết quả cuối |
| `cancel_requested` | Đang hủy |

Trạng thái bài theo STATE.POST của `ai-talent-os-docs/requirements/model/domain-states.md`:
- còn delivery chưa có kết quả cuối: `scheduled`;
- mọi delivery đều `published`: `published`;
- có ít nhất một delivery `failed` và không còn delivery đang chờ: `failed`;
- hủy lịch: bài về `draft`, xóa `scheduled_at` (không có trạng thái "đã hủy" cho bài).

Màn hình luôn hiện kết quả **từng mạng**, không chỉ trạng thái gộp.

Thứ tự khóa theo [QUY_TAC_THIET_KE_DB.md](../../database-design/QUY_TAC_THIET_KE_DB.md) §7. Mọi cập nhật delivery kèm `WHERE state = :from AND version = :v`.

---

## 5. Adapter Upload-Post

Tất cả request: `Authorization: Apikey <API key>`, host cố định trong cấu hình, không theo chuyển hướng (`redirect: 'manual'`), có hạn chờ.

```ts
// infra/upload-post/client.ts: chỉ BE và worker gọi. Không log API key, URL có chữ ký, chú thích.
export type Platform = 'instagram' | 'tiktok' | 'youtube';
export type UploadPostConfig = { apiBase: string; apiKey: string; timeoutMs: number };

// kind quyết định bước tiếp theo; worker đọc kind, không đọc message của nhà cung cấp.
export type FailureKind =
  | 'outcome_unknown' // lệnh ghi có thể đã được nhận: đối soát, KHÔNG gửi lại bằng khóa mới
  | 'conflict'        // trùng Idempotency-Key đang xử lý: đối soát cùng khóa
  | 'too_late'        // hủy lịch khi bài đang đăng, đã đăng hoặc còn dưới 60 giây
  | 'rate_limited'    // chờ retryAfterSeconds
  | 'daily_cap'       // hết số bài 24 giờ của MỘT mạng của một hồ sơ
  | 'quota'           // hết hạn mức gói hoặc số lịch chờ của cả tài khoản
  | 'account'         // tài khoản mạng xã hội của MỘT tài năng mất phiên hoặc thiếu quyền
  | 'auth'            // API key sai hoặc IP bị chặn: mở cầu dao (10 lần sai liên tiếp bị chặn IP)
  | 'plan'            // 403: đủ số hồ sơ, TikTok trên gói Free, ghế hoặc hồ sơ bị khóa
  | 'invalid' | 'not_found' | 'unavailable';

// Lỗi của adapter, không phải lỗi API: route đổi sang AppError với mã của mình.
export class UploadPostError extends Error {
  readonly kind: FailureKind;
  readonly providerCode: string | null;
  readonly retryAfterSeconds: number | null;
  constructor(kind: FailureKind, providerCode: string | null = null, retryAfterSeconds: number | null = null) {
    super(`UPLOAD_POST_${kind.toUpperCase()}`);
    this.kind = kind;
    this.providerCode = providerCode;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

type Body = Record<string, unknown>;
const text = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);

// Mất phiên hoặc thiếu quyền của một tài khoản mạng xã hội. Có thể đến với 400, 401, 403 hay 409.
const ACCOUNT_CODE = /(reauth|reconnect)_required$|^(account|instagram)_permission_(denied|missing)$/;

function retryAfter(body: Body, headers: Headers): number {
  const direct = Number(body.retry_after_seconds ?? body.retry_after ?? headers.get('Retry-After'));
  if (Number.isFinite(direct) && direct > 0) return Math.ceil(direct);
  const reset = Number(headers.get('X-RateLimit-Reset'));
  return Number.isFinite(reset) && reset > 0 ? Math.max(5, Math.ceil(reset - Date.now() / 1000)) : 60;
}

// Trạng thái HTTP + thân lỗi → FailureKind. write=true với POST/DELETE. error_code xét trước mã HTTP.
export function classify(status: number, body: Body, headers: Headers, write: boolean): UploadPostError {
  const code = text(body.error_code) ?? text(body.code);
  if (status < 500 && (body.reauth_required === true || (code !== null && ACCOUNT_CODE.test(code)))) return new UploadPostError('account', code);
  if (status === 401 || code === 'api_key_ip_not_allowed') return new UploadPostError('auth', code);
  if (status === 403) return new UploadPostError('plan', code);
  if (status === 404) return new UploadPostError('not_found', code);
  if (status === 409) return new UploadPostError(code === 'scheduled_post_in_progress' ? 'too_late' : 'conflict', code);
  if (status === 429) {
    if ('used_last_24h' in body || code === 'daily_cap_reached') return new UploadPostError('daily_cap', code);
    if (code === 'SCHEDULED_POSTS_LIMIT' || 'usage' in body || /monthly limit/i.test(text(body.message) ?? '')) return new UploadPostError('quota', code);
    return new UploadPostError('rate_limited', code, retryAfter(body, headers));
  }
  if (status === 400 || status === 422) return new UploadPostError('invalid', code);
  return new UploadPostError(write ? 'outcome_unknown' : 'unavailable', code);
}

type CallOptions = { json?: unknown; form?: FormData; query?: Record<string, string>; idempotencyKey?: string };

export class UploadPostClient {
  private readonly cfg: UploadPostConfig;
  private readonly http: typeof fetch;
  constructor(cfg: UploadPostConfig, http: typeof fetch = fetch) { this.cfg = cfg; this.http = http; }

  // path cố định trong mã (ví dụ '/api/upload'); id đưa vào path phải qua encodeURIComponent.
  async call(method: 'GET' | 'POST' | 'DELETE', path: string, o: CallOptions = {}): Promise<Body> {
    if (!path.startsWith('/api/')) throw new Error('UPLOAD_POST_PATH_INVALID');
    const url = new URL(path, this.cfg.apiBase);
    for (const [k, v] of Object.entries(o.query ?? {})) url.searchParams.set(k, v);
    const headers: Record<string, string> = { Authorization: `Apikey ${this.cfg.apiKey}`, Accept: 'application/json' };
    if (o.idempotencyKey) headers['Idempotency-Key'] = o.idempotencyKey;
    let body: FormData | string | null = null;
    if (o.form) body = o.form; // để fetch tự đặt Content-Type kèm boundary
    else if (o.json !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(o.json); }
    const write = method !== 'GET';
    let res: Response;
    try {
      // redirect 'manual': không mang Authorization sang host khác
      res = await this.http(url, { method, headers, body, redirect: 'manual', signal: AbortSignal.timeout(this.cfg.timeoutMs) });
    } catch {
      throw new UploadPostError(write ? 'outcome_unknown' : 'unavailable', 'NETWORK');
    }
    const parsed = (await res.json().catch(() => ({}))) as Body;
    if (res.status >= 300 && res.status < 400) throw new UploadPostError('unavailable', 'REDIRECT');
    if (!res.ok) throw classify(res.status, parsed, res.headers, write);
    return parsed;
  }

  // Connect API: URL đăng nhập mạng xã hội, hạn 900 giây, state dùng một lần.
  async startConnect(profile: string, platform: Platform, redirectUrl: string) {
    const r = await this.call('POST', `/api/uploadposts/oauth/${platform}/start`, { json: { profile, redirect_url: redirectUrl } });
    const authorizeUrl = text(r.authorize_url);
    if (!authorizeUrl?.startsWith('https://')) throw new UploadPostError('unavailable', 'BAD_RESPONSE');
    return { authorizeUrl, expiresInSeconds: Number(r.expires_in) || 900 };
  }

  async cancelSchedule(jobId: string): Promise<void> {
    await this.call('DELETE', `/api/uploadposts/schedule/${encodeURIComponent(jobId)}`);
  }
}
```

Endpoint dùng trong hệ thống (tất cả trên `api.upload-post.com`):

| Việc | Method, đường dẫn | Ghi chú |
|---|---|---|
| Tạo / đọc / liệt kê / xóa hồ sơ | `POST` / `GET /{username}` / `GET` / `DELETE` `/api/uploadposts/users` | 403 `PROFILE_LIMIT_REACHED` khi vượt số hồ sơ của gói |
| Bắt đầu kết nối | `POST /api/uploadposts/oauth/{platform}/start` | body `profile`, `redirect_url`. Instagram: `force_reauth` mặc định `true` (luôn hiện màn đăng nhập), giữ mặc định |
| Ngắt một mạng | `DELETE /api/uploadposts/users/social` | body `profile_username`, `social_platform`. Chỉ khi tài khoản không còn lịch (§1) |
| Quyền đăng của TikTok | `GET /api/uploadposts/tiktok/settings` (tham số `user`) | Mức riêng tư, độ dài video tối đa (§7.2) |
| Gửi video / ảnh | `POST /api/upload` / `POST /api/upload_photos` (multipart) | §7.2 |
| Trạng thái, lịch sử | `GET /api/uploadposts/status` (`request_id` hoặc `job_id`), `GET /api/uploadposts/history` | §8.2, §8.3 |
| Lịch: danh sách, hủy | `GET /api/uploadposts/schedule`, `DELETE /api/uploadposts/schedule/{job_id}` | Không dùng `PATCH` |
| Kiểm bản quyền Instagram | `GET /api/uploadposts/instagram/media/{media_id}/copyright` (`profile`) | Chỉ video và Reels (§7.7) |
| Webhook | `GET/POST/DELETE /api/uploadposts/users/notifications`; nhật ký `GET /api/uploadposts/webhooks/deliveries`, gửi lại `POST …/{id}/redeliver`; xoay bí mật `POST /api/uploadposts/users/webhook-secret` | Thao tác vận hành, không mở ra FE |
| Số liệu | `GET /api/analytics/{profile_username}`, `GET /api/uploadposts/post-analytics/{request_id}`, `GET /api/uploadposts/audience`, `GET /api/uploadposts/best-times`, `GET /api/uploadposts/me` | §11 |

`POST /api/uploadposts/posts/retry` **không dùng**: xem §10.3.

---

## 6. Kết nối mạng xã hội (SCD 8-2)

### 6.1. Đăng ký hồ sơ

Hàm `ensureProfile(talentId)` chạy lại được nhiều lần, gọi **khi tài năng hoặc tài khoản văn phòng bấm kết nối lần đầu** (S5-01). Đây là giả định của Dexxa (OI-379, chờ chốt ở §16); nếu chốt đăng ký lúc sang 利用中 (đang sử dụng) thì chỉ thêm một chỗ gọi. Phí tính theo số hồ sơ, nên đăng ký muộn không tốn phí cho người chưa dùng.

1. `talents.posting_service_profile_ref` đã có thì xong.
2. Tính tên hồ sơ từ id (§4.1), `POST /api/uploadposts/users`. Kết quả:
   - 2xx, 409, lỗi mạng hoặc 5xx: đọc lại `GET /api/uploadposts/users/{username}`; thấy đúng tên thì ghi hai cột vào `talents`;
   - 403: đủ số hồ sơ của gói (`PROFILE_LIMIT_REACHED`) hoặc hồ sơ bị khóa: báo vận hành, hiện "chưa kết nối được, thử lại sau";
   - 401: cầu dao tích hợp.
3. Không tự tạo tên khác để tránh lỗi; không tự xóa hồ sơ trùng.

**Tắt `auto-upgrade`** trong phần thanh toán của Upload-Post, nếu không việc tạo hồ sơ vượt gói có thể tự phát sinh phí.

### 6.2. Luồng kết nối

```mermaid
sequenceDiagram
  actor T as Tài năng
  participant F as PWA (màn kết nối mạng xã hội)
  participant A as api
  participant U as Upload-Post
  participant S as Mạng xã hội
  T->>F: Bấm SNSをつなぐ cho một mạng
  F->>A: POST /api/v1/me/social-accounts/{platform}/connect
  A->>A: Kiểm phiên, tài năng 利用中, mạng hợp lệ, ensureProfile
  A->>U: POST oauth/{platform}/start (profile, redirect_url)
  U-->>A: authorize_url, state, expires_in 900
  A-->>F: authorizeUrl (không lưu vào log)
  F->>S: Chuyển trang, tài năng đăng nhập và cấp quyền
  S->>U: Trả mã cấp quyền
  U-->>F: Về redirect_url (/sns/return) kèm connect_status, platform, error_code
  F->>A: POST /api/v1/me/social-accounts/{platform}/verify
  A->>U: GET hồ sơ, đọc tài khoản thật đã nối
  A->>A: Lưu social_accounts nếu đọc được, so với tài khoản cũ
  A-->>F: Đã kết nối, hoặc cần xử lý
```

- **Không tin tham số trên URL trả về.** `connect_status=success` chỉ là gợi ý; trạng thái lưu vào DB lấy từ việc đọc hồ sơ ở Upload-Post.
- `state` dùng một lần, hạn 15 phút. Hết hạn thì bấm lại để tạo lần mới, không kéo dài.
- `error_description` là chữ tự do, tối đa 200 ký tự: không phân tích, không hiện nguyên dạng HTML.
- Trang trả về: `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, xóa query khỏi thanh địa chỉ sau khi đọc. Phiên hết hạn thì đăng nhập lại rồi gọi `verify`; không dùng lại URL cũ.

**Không dựa vào việc tài năng quay về đúng PWA** (kiểm bằng UP-M03). Từ PWA đã cài, trang đăng nhập của mạng xã hội mở ở nơi do hệ điều hành quyết định:
- iPhone: khung trình duyệt phủ lên PWA. Xong thì trang trả về hiện ngay trong khung đó; tài năng phải bấm "Xong" mới về PWA.
- Android: khung trình duyệt phủ lên PWA, hoặc app của mạng xã hội. Có thể về PWA, có thể về Chrome.
- Nếu app mạng xã hội bật lên thì đường về thường là Safari hoặc Chrome. Ở đó **không có phiên đăng nhập của PWA** (iPhone tách bộ nhớ giữa Safari và PWA).

Vì vậy:
1. Trang trả về (`/sns/return`) **không cần phiên đăng nhập**. Nó chỉ hiện "Đã xong, hãy quay lại ứng dụng". Có phiên thì gọi `verify` luôn.
2. PWA tự gọi `verify` khi tài năng quay lại app (`visibilitychange` sang `visible`, hoặc khi mở màn kết nối) nếu còn lượt kết nối chưa xác nhận. Kết quả đúng dù tài năng quay về bằng đường nào.
3. Màn kết nối có câu "Cho phép xong trên mạng xã hội thì quay lại ứng dụng này" và nút "Kiểm tra lại kết nối".
4. Mở `authorizeUrl` bằng `location.assign` trong cùng cửa sổ, không dùng `window.open` (cửa sổ mới dễ bị chặn và lạc khỏi PWA).

### 6.2a. TikTok

- Upload-Post dùng **đăng nhập TikTok trên web** (Login Kit for Web): chưa đăng nhập thì đưa tới trang web TikTok để đăng nhập, cho phép xong thì chuyển về `redirect_uri` kèm `code` và `state`.
- **Không cam kết được app TikTok sẽ mở.** Thường tài năng đăng nhập TikTok ngay trên trang web, trong khung trình duyệt; trên iPhone, khung này thường chưa có phiên TikTok. Chuyển hẳn sang app TikTok chỉ chắc chắn với SDK gốc của TikTok cho iOS/Android, mà PWA không dùng được.
- Tài khoản TikTok tạo bằng Apple, Google hay số điện thoại vẫn đăng nhập được trên trang web, nhưng phải thử (UP-M03).
- `ACCESS_DENIED` khi tài năng đóng khung giữa chừng: xử lý như §6.2. `INVALID_STATE` khi để quá 15 phút: bấm kết nối lại.

| `connect_status` / `error_code` | Hệ thống làm |
|---|---|
| `success` | Gọi `verify`; đọc được tài khoản thì `connected` |
| `cancelled` / `ACCESS_DENIED` | Không đổi kết nối đang có; hiện "đã hủy" |
| `error` / `INVALID_STATE` | Cho bấm lại (lần mới) |
| `error` / `PROVIDER_ERROR`, `CONNECTION_FAILED` | Báo lỗi, cho thử lại; vẫn gọi `verify` vì có thể đã nối |
| Không quay về (đóng tab) | Lần mở màn kết nối sau gọi `verify` |

### 6.3. Trường hợp đặc biệt

| Tình huống | Hành vi |
|---|---|
| Tài năng muốn đổi hoặc ngắt tài khoản mạng còn lịch | Chặn (`SOCIAL_ACCOUNT_HAS_SCHEDULES`); hiện các lịch còn lại để tự hủy trước (§1) |
| Kết nối lại ra **tài khoản khác** tài khoản cũ | Không tự chuyển lịch cũ sang tài khoản mới; chặn gửi mới cho mạng đó tới khi xử lý lịch cũ |
| Tài khoản mạng đang nối ở hồ sơ Upload-Post khác (`account_moved: true`) | Upload-Post **chuyển** tài khoản sang hồ sơ vừa nối; hồ sơ cũ mất kết nối. Hệ thống: báo quản lý, tài năng cũ chuyển `disconnected` qua webhook hoặc đối soát |
| Đọc tài khoản đã nối | `username` là mã cố định, lưu vào `external_account_ref`; `handle` là tên @ để hiện. `reauth_required: true` thì `lost` |
| TikTok để riêng tư | Kết nối được nhưng báo ngay: phải mở công khai thì bài mới đăng được (§7.2) |
| Kiểm mỗi ngày (S5-01) | `GET /api/uploadposts/users` một lần cho mọi hồ sơ, cập nhật `status`, `handle`, `last_checked_at`; bắt được webhook bị mất. Mất kết nối giữa chừng thì lịch đã gửi vẫn để nguyên: nối lại trước giờ là đăng được |
| Instagram tài khoản cá nhân | Hiện hướng dẫn chuyển sang doanh nghiệp hoặc nhà sáng tạo; giữ chưa kết nối |
| YouTube nhiều kênh | Lưu kênh thật đọc được từ hồ sơ; POC phải thử tài khoản có nhiều kênh |
| Chỉ nối 1–2 mạng | Vẫn dùng được, chỉ đăng lên mạng đã nối |

---

## 7. Gửi lịch đăng (SCD 8-3)

### 7.1. Điều kiện gửi

Lệnh `publishing.submit` được ghi khi:
- 要確認 (xác nhận từng bài): tài năng 採用 (chấp nhận bài), hoặc quản lý duyệt;
- 自動投稿 (đăng tự động) và chế độ không xác nhận: hệ thống soạn xong bài;
- tài khoản văn phòng: chấp nhận bài trong ứng dụng, hoặc đặt lịch ở M-17 ([QA] No.152);
- duyệt sau khi hết hạn ([QA] No.103): lệnh mang `publishNow = true`.

Danh sách mạng = `effectiveDestinations(posts.destinations, loại tư liệu)` (hàm có sẵn ở `src/ai-core/post-destinations.ts`) bỏ mạng chưa `connected`. Rỗng thì không đặt lịch, báo `NO_ELIGIBLE_DESTINATION` và dẫn sang màn kết nối. Giờ từng mạng lấy từ `publishTimes` (`src/ai-core/post-times.ts`), không cộng tay.

Worker gửi **một delivery** khi đủ các điều kiện dưới, kiểm ngay trước HTTP:
- tài năng đang 利用中; chưa quá tháng đầu của 支払い待ち (chờ thanh toán). Delivery đã `submitted` thì không hủy vì chờ thanh toán ([QA] No.151; còn OI-377, §16);
- `is_posting_stopped = false`. Đang dừng thì bài thành `on_hold`, không gửi (§10.2);
- bài đang `scheduled`, đúng bản đã chấp nhận hoặc đã duyệt, không dính từ cấm;
- tư liệu sẵn sàng (§7.4);
- mạng đang `connected`, `restricted_until` đã qua, tài khoản đúng là `social_account_id` của delivery;
- giờ đăng ở tương lai và không quá 365 ngày (trừ `publishNow`).

Thiếu một điều kiện thì không gửi, ghi `failure_code`, báo theo 8-5. **Giờ đăng đã qua thì không bỏ `scheduled_date` để thành "đăng ngay"**; ngoại lệ duy nhất là `publishNow`.

Bài của tài khoản văn phòng đặt từ Sprint 4 mà giờ đã qua: không tự đăng, quản lý đặt lại giờ (S5-10).

### 7.2. Trường gửi đi

| Trường | Giá trị |
|---|---|
| `user` | Tên hồ sơ Upload-Post, không phải tên tài khoản mạng xã hội |
| `platform[]` | Đúng một mạng |
| `video` / `photos[]` | §7.4; không nhận URL do trình duyệt gửi |
| `scheduled_date` | ISO-8601 UTC có `Z`; không gửi `timezone` để khỏi hiểu hai lần. Không gửi khi `publishNow` |
| `async_upload` | `true` (upload đồng bộ hết hạn sau 59 giây) |
| `request_id`, `external_id` | `post_deliveries.id` |
| Header `Idempotency-Key` | `post_deliveries.operation_id`; hiệu lực 24 giờ ở Upload-Post |
| `privacy_level`, `disable_inbox_fallback` | Chỉ TikTok, xem dưới |
| Nhãn AI, nhãn quảng cáo | §7.3 |

**Chữ của bài:** mỗi mạng đọc trường khác nhau. Dùng trường riêng của mạng, không dùng `title` chung.

| Mạng | Trường | Giới hạn |
|---|---|---|
| Instagram (ảnh, video) | `instagram_description` | 2.200 ký tự |
| TikTok video | `tiktok_title` | 2.200 đơn vị UTF-16 |
| TikTok ảnh | `tiktok_description`; **không gửi `title`**, vì `title` của bài ảnh chỉ được 90 ký tự | 4.000 ký tự, 30 lần gắn @ |
| YouTube | `title` + `description` | 100 và 5.000 ký tự |

Thứ tự ưu tiên của Instagram: `instagram_description`, `instagram_title`, `description`, `title`.

**TikTok:**
- Đọc `GET /api/uploadposts/tiktok/settings?user=<hồ sơ>` trước khi gửi, lấy `privacy_level_options` và `max_video_post_duration_sec`.
- Tài khoản để riêng tư không có `PUBLIC_TO_EVERYONE`. **Không tự đăng ở mức hẹp hơn**: delivery `failed` với `TIKTOK_ACCOUNT_PRIVATE`, báo tài năng mở công khai tài khoản. Nên kiểm và báo ngay ở màn kết nối.
- Luôn gửi `disable_inbox_fallback=true`. Thiếu trường này, khi TikTok hết hạn mức người dùng trong ngày, bài có thể chỉ vào **hộp nháp** của tài năng mà kết quả vẫn là `success: true`.

```ts
// infra/upload-post/form.ts: một submission = một mạng. Đầu vào lấy từ DB (bản đã chấp nhận), không từ request.
import type { Platform } from './client.ts';

export type TiktokPrivacy = 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS' | 'FOLLOWER_OF_CREATOR' | 'SELF_ONLY';

export type Submission = {
  deliveryId: string;      // request_id + external_id: đối soát qua /status, /history kể cả khi mất phản hồi
  operationId: string;     // Idempotency-Key: gửi lại đúng khóa này khi đối soát cho phép
  profileUsername: string; // hồ sơ Upload-Post của tài năng, không phải tên tài khoản mạng xã hội
  platform: Platform;
  kind: 'video' | 'photo';
  caption: string;         // chú thích + hashtag, dùng chung cho các mạng
  youtubeTitle?: string;   // bắt buộc với YouTube, ≤ 100 ký tự
  scheduledAt: Date;
  publishNow?: boolean;    // chỉ khi duyệt sau 「期限切れ」 (hết hạn): gửi không có scheduled_date
  aiGenerated: boolean;    // lấy từ nguồn gốc tư liệu (5-5), không suy ra từ chú thích do AI viết
  tiktokPrivacy?: TiktokPrivacy;
  media: ({ url: string } | { name: string; blob: Blob })[]; // video: signed URL; ảnh: tệp JPEG đã chuẩn hóa
};

export class SubmissionInvalid extends Error {}

export const endpointFor = (s: Submission) => (s.kind === 'video' ? '/api/upload' : '/api/upload_photos');

const AI_LABEL = { instagram: 'is_ai_generated', tiktok: 'is_aigc', youtube: 'containsSyntheticMedia' } as const;

export function buildUploadForm(s: Submission, now = new Date()): FormData {
  // Không bỏ giờ để thành "đăng ngay".
  if (!s.publishNow && s.scheduledAt.getTime() <= now.getTime()) throw new SubmissionInvalid('SCHEDULE_TIME_PASSED');
  if (s.kind === 'photo' && s.platform === 'youtube') throw new SubmissionInvalid('PLATFORM_NOT_APPLICABLE');
  if (s.media.length === 0 || (s.kind === 'video' && s.media.length !== 1)) throw new SubmissionInvalid('MEDIA_NOT_READY');

  const f = new FormData();
  // .length đếm đơn vị UTF-16, đúng cách TikTok đếm; với mạng khác thì chặt hơn một chút khi có emoji.
  const setText = (field: string, value: string, max: number) => {
    if (value.length > max) throw new SubmissionInvalid('PLATFORM_INPUT_INVALID');
    f.set(field, value);
  };

  f.set('user', s.profileUsername);
  f.append('platform[]', s.platform);
  for (const m of s.media) {
    const field = s.kind === 'video' ? 'video' : 'photos[]';
    if ('url' in m) f.append(field, m.url);
    else f.append(field, m.blob, m.name);
  }

  if (s.platform === 'youtube') {
    if (!s.youtubeTitle) throw new SubmissionInvalid('PLATFORM_INPUT_INVALID');
    setText('title', s.youtubeTitle, 100);
    setText('description', s.caption, 5000);
  } else if (s.platform === 'instagram') {
    setText('instagram_description', s.caption, 2200);
  } else {
    if (!s.tiktokPrivacy) throw new SubmissionInvalid('PLATFORM_INPUT_INVALID'); // luôn gửi rõ, lấy từ mức tài khoản cho phép
    if (s.kind === 'video') setText('tiktok_title', s.caption, 2200);
    else setText('tiktok_description', s.caption, 4000); // title của bài ảnh chỉ được 90 ký tự
    f.set('privacy_level', s.tiktokPrivacy);
    f.set('disable_inbox_fallback', 'true');
  }

  if (!s.publishNow) f.set('scheduled_date', s.scheduledAt.toISOString()); // UTC có Z
  f.set('async_upload', 'true');
  f.set('request_id', s.deliveryId);
  f.set('external_id', s.deliveryId);
  if (s.aiGenerated) f.set(AI_LABEL[s.platform], 'true');
  return f;
}
```

Gọi: `client.call('POST', endpointFor(s), { form: buildUploadForm(s), idempotencyKey: s.operationId })`.

### 7.3. Nhãn nội dung AI và nhãn quảng cáo

**Nhãn AI (SCD 5-5):**

| Mạng | Trường | Lưu ý |
|---|---|---|
| TikTok | `is_aigc` (tên khác `tiktok_is_ai_generated`) | Áp dụng khi đăng thẳng (`post_mode=DIRECT_POST`, mặc định) |
| Instagram | `is_ai_generated` | Hiện nhãn "AI info"; **không gỡ được sau khi đăng** |
| YouTube | `containsSyntheticMedia` (hoặc `is_ai_generated`) | — |

Nhãn lấy từ nguồn gốc tư liệu (`media_assets.source = 'ai_video'`), không suy ra từ việc chú thích do AI viết. Không bỏ nhãn để chữa lỗi đăng.

**Nhãn quảng cáo (案件, bài được tài trợ): chờ khách chốt** ai bật và ở màn nào (UP-Q06, §16). Chưa chốt thì không gửi và không để AI tự đoán. Trường sẽ dùng:

| Mạng | Trường | Lưu ý |
|---|---|---|
| TikTok | `brand_content_toggle` | Không đi cùng mức `SELF_ONLY` (`commercial_disclosure_privacy_conflict`) |
| YouTube | `hasPaidProductPlacement` | — |
| Instagram | `instagram_paid_partnership`, thêm `instagram_sponsor_ids` (tối đa 2 nhãn hàng) | Tham số chung `paid_partnership` **không** bật nhãn của Instagram |

### 7.4. Tư liệu

- **Video:** gửi signed URL của Supabase Storage (bucket riêng tư) ở trường `video`. Với `async_upload=true`, Upload-Post trả lời sau vài giây rồi tự tải ở nền, nên worker không giữ video trong RAM. Hạn URL: 6 giờ.
- Theo tài liệu, bài hẹn giờ được chép tư liệu lúc nhận request, nên URL không cần sống tới giờ đăng. Kiểm lại bằng UP-K03 trước khi bật production.
- **Ảnh:** backend nhận JPEG, PNG, WebP (HEIC đã thành JPEG lúc tải lên), tối đa 10 MB. Trước khi gửi, dùng `sharp` có sẵn đổi mọi ảnh thành JPEG ≤ 8 MB: TikTok không nhận PNG, Instagram không nhận WebP và giới hạn 8 MB. Gửi dạng tệp, không ghi thêm bản mới vào kho.
- Không tự cắt ảnh hay thêm viền: Upload-Post tự làm và ghi vào trường `changes`.
- Backend nhận video MP4, MOV, WebM tối đa 100 MB và không chuyển mã. Instagram chỉ nhận MP4/MOV: video WebM thì delivery Instagram `failed` với `MEDIA_FORMAT_UNSUPPORTED`, hai mạng kia vẫn gửi. Video HEVC của iPhone: kiểm bằng UP-K03, lỗi mới thêm bước chuyển mã.
- Độ dài: Instagram 3 giây – 15 phút; TikTok 3 giây – `max_video_post_duration_sec`; YouTube Shorts ≤ 3 phút.

### 7.5. Thuật toán gửi

Outbox của backend có ba điểm quyết định cách viết handler (`src/control/outbox.ts`):
- payload chỉ chứa UUID: dùng `{ deliveryId }`;
- `unknown` là kết thúc, **không bao giờ chạy lại**: muốn đối soát thì `finish` phải ghi sự kiện `publishing.reconcile` mới;
- `retry` chỉ dùng khi chắc chắn chưa có gì xảy ra bên ngoài.

```text
publishing.submit { deliveryId }, maxAttempts = 10
đọc delivery:
  state khác 'pending'                    → succeeded (không làm gì)
  first_sent_at có giá trị                → lần trước chết giữa chừng: ghi 'unknown' + publishing.reconcile, KHÔNG POST
kiểm lại §7.1; thiếu điều kiện            → failed + failure_code (đang dừng đăng: §10.2)
UPDATE first_sent_at = now() WHERE state = 'pending' AND first_sent_at IS NULL AND version = :v
  0 hàng                                  → có lệnh hủy hoặc worker khác: succeeded, không POST
POST (ngoài giao dịch)
  202 + job_id                            → submitted, lưu provider_job_ref
  200 + request_id (publishNow)           → submitted, provider_job_ref trống; hỏi status theo request_id
  outcome_unknown, conflict               → unknown + publishing.reconcile
  rate_limited                            → xóa first_sent_at, retry sau retryAfterSeconds
  daily_cap, quota, plan, auth, account, invalid → failed + failure_code (§9)
lưu kết quả bằng UPDATE ... WHERE state = 'pending'
  0 hàng vì đã thành 'cancel_requested'   → vẫn lưu provider_job_ref, ghi publishing.cancel
khi submitted: ghi publishing.reconcile với availableAt = giờ đăng + 1 giờ (lưới an toàn nếu mất webhook)
```

Handler hết giờ được outbox tính là `unknown`, nên `finish` xử lý `HANDLER_TIMEOUT` giống `outcome_unknown`.

Khi Upload-Post đã nhận lịch, việc của worker xong. Worker không ngồi chờ tới giờ đăng.

### 7.6. Hạn mức YouTube dùng chung

YouTube giới hạn số video mỗi ngày cho **toàn bộ khách hàng** của Upload-Post, không mua thêm được. Hạn mức đặt lại lúc 0 giờ giờ Thái Bình Dương: **17:00 giờ Nhật** (mùa đông), 16:00 (mùa hè).

| Trường hợp | Hệ thống làm |
|---|---|
| `youtube_project_daily_upload_limit` **có** `retry_at` | Upload-Post tự đăng lại lúc đó. Delivery vẫn `submitted`, `scheduled_at` = `retry_at`, `provider_job_ref` = `job_id` trong sự kiện `upload_deferred`; báo tài năng giờ mới. **Không gửi lại**: sẽ thành hai video |
| Như trên, **không có** `retry_at` | `failed` với `YOUTUBE_PROJECT_DAILY_UPLOAD_LIMIT`; người dùng ra lệnh đăng lại, giờ mới sau mốc đặt lại |
| Hủy hoặc dừng khi đang bị dời | Hủy như lịch thường, bằng `job_id` mới |

Bài YouTube mặc định 20:00 giờ Nhật nằm trong khoảng Upload-Post khuyên tải lên (17:15〜21:00). Bài buổi sáng và trưa dễ bị dời tới sau 17:00 nhất.

**Bản đầu chấp nhận bị dời.** Cách khác là tải sớm bằng `youtube_publish_at` (video để riêng tư tới giờ), nhưng khi đó hủy lịch phải gỡ video đã nằm trên YouTube, trái quy tắc không xóa bài. Chỉ xem lại khi số bài bị dời nhiều (UP-Q05).

### 7.7. Nhạc bản quyền

**Phạm vi hiện tại:** 要件定義書 (định nghĩa yêu cầu) bản 0.6 mục 2-4-8 ghi nhạc trong video AI chỉ dùng loại miễn phí bản quyền; muốn dùng bài thịnh hành thì tài năng tự gắn trong ứng dụng của từng mạng. Hệ thống **không gắn nhạc qua API**. Nguồn nhạc cho video AI còn mở (OI-317); tới khi chốt, video AI không ghép nhạc (OI-92).

Vì sao không dùng một bản nhạc cho cả ba mạng:

| Mạng | Giới hạn |
|---|---|
| Instagram | Meta cấm dùng nhạc cho mục đích thương mại hoặc phi cá nhân nếu không có giấy phép phù hợp |
| TikTok | Người đăng phải có quyền với cả tác phẩm lẫn bản ghi âm. Nhạc trong thư viện thương mại của TikTok **chỉ được dùng trong TikTok** |
| YouTube | Short **trên 1 phút** có khiếu nại bản quyền bị chặn toàn cầu. Thư viện âm thanh của YouTube không xác nhận quyền dùng ngoài YouTube |

Làm ở bản đầu:

| Việc | Chi tiết |
|---|---|
| Xác nhận quyền khi tải video | Một ô xác nhận "video không có nhạc bản quyền, hoặc tôi có quyền dùng". Thêm màn và cột `media_assets.rights_confirmed_at`: **chờ khách chốt** (UP-Q07) |
| Nhắc video dài | Bài video có YouTube và dài trên 60 giây: hiện câu "nếu có nhạc bản quyền, YouTube có thể chặn video". Chỉ nhắc, không chặn. Độ dài lấy từ `media_assets.duration_ms` |
| Kiểm bản quyền sau khi đăng (Instagram) | Sau khi Reel `published` 1 giờ, gọi `GET /api/uploadposts/instagram/media/{external_post_ref}/copyright?profile=…`. `status` chưa `completed` thì hỏi lại sau, tối đa 24 giờ. `matches_found = true`: báo tài năng và quản lý kèm tên chủ sở hữu, chặn hay tắt tiếng. `instagram_reconnect_required`: bỏ qua, không báo lỗi |
| TikTok, YouTube | Không thấy endpoint kiểm bản quyền trong tài liệu Upload-Post. Chỉ biết khi bài bị gỡ, tắt tiếng hoặc chặn |

Hệ thống không tự nhận ra nhạc trong video trước khi đăng, và không tự gỡ bài. Video đã có bài hát thì gắn thêm nhạc thư viện **không** xóa được vi phạm: phải bỏ âm thanh gốc.

**Nếu khách đồng ý gắn nhạc qua API** (thay đổi phạm vi, UP-Q08):

| | Instagram | TikTok | YouTube |
|---|---|---|---|
| Tìm nhạc | `GET /api/uploadposts/instagram/audio` (`profile`, `q`, `audio_type`; bỏ `q` là thịnh hành) | `GET /api/uploadposts/tiktok/music/trending` (`country_code=JP`), `/tiktok/music/search` (chỉ tìm trong bảng thịnh hành) | Không có |
| Trường khi đăng | `instagram_audio_id`, `instagram_audio_volume`, `instagram_video_volume` (1–100) | `tiktok_music_id`, `tiktok_music_volume`, `tiktok_music_start`/`end` (mili giây), `tiktok_original_sound_volume` | — |
| Loại bài | Chỉ Reels; ảnh và nhiều ảnh thì lỗi `instagram_audio_reels_only` | Video; bài ảnh chỉ nhận `tiktok_music_id` | — |
| `capabilities` cần có | `audio`. Thiếu: **bài lỗi**, `instagram_reconnect_required` | `music`. Thiếu: **vẫn đăng nhưng không có nhạc**, chỉ có `warnings` | — |

- Giữ một video gốc không nhạc, gắn nhạc riêng từng mạng. Cách một request mỗi mạng đã hỗ trợ sẵn.
- `audio_name` chỉ đặt tên cho âm thanh có sẵn trong video, không gắn nhạc.
- Tài khoản Instagram nối trước khi có tính năng này phải nối lại một lần. Dự án chưa có tài khoản nào, nên chỉ cần kiểm `capabilities`.
- Tài liệu không nói rõ: bài hát bị gỡ trước giờ đăng thì sao; có cần Trang Facebook không (trang của Meta ghi cần, Upload-Post không nhắc). Kiểm bằng UP-K12.

---

## 8. Kết quả và đối soát

### 8.1. Webhook

Đăng ký **năm** sự kiện, liệt kê rõ trong `webhook_events`:

| Sự kiện | Dùng để |
|---|---|
| `upload_completed` | Bài đã đăng hoặc lỗi |
| `upload_deferred` | YouTube dời giờ (§7.6). Phải bật riêng, để trống `webhook_events` thì **không** nhận. Chưa phải kết quả cuối: `upload_completed` vẫn tới sau `retry_at` |
| `social_account_connected`, `social_account_disconnected`, `social_account_reauth_required` | Đọc lại hồ sơ, cập nhật kết nối |

Không bật sự kiện khác (tin nhắn, bình luận, duyệt bài của Upload-Post).

Đặc điểm của webhook Upload-Post:
- Chữ ký nằm ở `X-Upload-Post-Signature: sha256=<hex>`: HMAC-SHA256 của chuỗi `<X-Upload-Post-Timestamp>.<thân thô>`.
- Bỏ các request có timestamp lệch quá 5 phút.
- Mã lần gửi `X-Upload-Post-Delivery` giữ nguyên qua các lần gửi lại; `X-Upload-Post-Attempt` là lần thứ mấy.
- Gửi **ít nhất một lần**, thứ tự không bảo đảm. Phải trả lời trong 15 giây.
- Thử lại khi gặp 5xx, 408, 429 hoặc quá hạn chờ (tối đa 6 lần, khoảng 8,5 giờ). 4xx khác thì không thử lại; 3xx coi như đã nhận.
- Lỗi 5 lần liên tiếp thì Upload-Post ngừng gửi 30 phút, vẫn giữ sự kiện; chờ quá 24 giờ thì bỏ. Cần cảnh báo vận hành khi không nhận webhook nào mà có bài đã tới giờ.
- Nhật ký lần gửi giữ 7 ngày. Gửi lại thủ công tạo mã mới, kèm `X-Upload-Post-Redelivery-Of`.

**Webhook chỉ là tín hiệu, không phải kết quả.** Payload mẫu của `upload_completed` không có `error_code`, `fallback_to_inbox` và `warnings`. Nhận tín hiệu xong, worker gọi `GET /status` một lần rồi mới ghi trạng thái (§8.2). Nhờ vậy cũng không phải lưu tiêu đề, chú thích hay email có trong payload.

```ts
// infra/upload-post/webhook.ts: kiểm chữ ký webhook và rút gọn thân.
// X-Upload-Post-Signature: sha256=<hex HMAC-SHA256 của "<timestamp>.<thân thô>">, X-Upload-Post-Timestamp: giây Unix.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export type SignatureCheck = { ok: true } | { ok: false; reason: 'missing' | 'stale' | 'bad_signature' };

// secrets: bí mật hiện hành, cộng bí mật cũ trong lúc xoay (nhận cả hai, rồi bỏ cũ).
export function verifySignature(raw: Uint8Array, signature: string | undefined, timestamp: string | undefined,
  secrets: readonly string[], nowSeconds = Math.floor(Date.now() / 1000), windowSeconds = 300): SignatureCheck {
  if (!signature?.startsWith('sha256=') || !timestamp || !/^\d{1,12}$/.test(timestamp)) return { ok: false, reason: 'missing' };
  if (Math.abs(nowSeconds - Number(timestamp)) > windowSeconds) return { ok: false, reason: 'stale' };
  const given = Buffer.from(signature.slice('sha256='.length), 'hex');
  for (const secret of secrets) {
    const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(raw).digest();
    if (given.length === expected.length && timingSafeEqual(given, expected)) return { ok: true };
  }
  return { ok: false, reason: 'bad_signature' };
}

const KEPT = ['request_id', 'job_id', 'external_id', 'profile_username', 'platform', 'error_code', 'retry_at'] as const;

// Chỉ giữ mã tham chiếu: bỏ email, tiêu đề, chú thích. body_sha256 để nhận ra cùng mã lần gửi mà thân khác.
export function reducePayload(event: string, redeliveryOf: string | null, raw: Uint8Array): Record<string, string> {
  const body: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new Error('WEBHOOK_BODY_INVALID');
  const out: Record<string, string> = { event, body_sha256: createHash('sha256').update(raw).digest('hex') };
  if (redeliveryOf) out.redelivery_of = redeliveryOf;
  for (const key of KEPT) {
    const value = (body as Record<string, unknown>)[key];
    if (typeof value === 'string' && value !== '') out[key] = value;
  }
  return out;
}
```

```ts
// modules/publishing/webhook-routes.ts: kiểm chữ ký, ghi provider_callbacks + outbox trong một giao dịch, trả 200.
import { bodyLimit } from 'hono/body-limit';
import { AppError, ErrorCode } from '../../core/errors.ts';
import { createRouter } from '../../http/router.ts';
import { reducePayload, verifySignature } from '../../infra/upload-post/webhook.ts';

export type WebhookDeps = {
  secrets: () => readonly string[];
  // INSERT provider_callbacks (provider = 'upload_post', provider_event_id = deliveryId) ON CONFLICT DO NOTHING
  // + outbox 'publishing.webhook' { callbackId } cùng giao dịch.
  // 'conflict' khi cùng deliveryId mà body_sha256 khác (sự cố, không ghi đè).
  record: (deliveryId: string, payload: Record<string, string>) => Promise<'stored' | 'duplicate' | 'conflict'>;
};

export function uploadPostWebhookModule(deps: WebhookDeps) {
  const router = createRouter();
  router.post('/api/v1/webhooks/upload-post', bodyLimit({ maxSize: 256 * 1024 }), async (c) => {
    const raw = new Uint8Array(await c.req.arrayBuffer()); // thân thô: không parse JSON trước khi kiểm chữ ký
    const check = verifySignature(raw, c.req.header('X-Upload-Post-Signature'), c.req.header('X-Upload-Post-Timestamp'), deps.secrets());
    // 4xx: Upload-Post không gửi lại. Mất sự kiện do lỗi chữ ký thì gửi lại thủ công từ nhật ký (giữ 7 ngày).
    if (!check.ok) throw new AppError(ErrorCode.SignatureInvalid, 401);
    const deliveryId = c.req.header('X-Upload-Post-Delivery');
    const event = c.req.header('X-Upload-Post-Event');
    if (!deliveryId || !event) throw new AppError(ErrorCode.InputInvalid, 422);
    let payload: Record<string, string>;
    try {
      payload = reducePayload(event, c.req.header('X-Upload-Post-Redelivery-Of') ?? null, raw);
    } catch {
      throw new AppError(ErrorCode.InputInvalid, 422);
    }
    // Lỗi DB ném ra → 5xx → Upload-Post gửi lại (tối đa 6 lần trong khoảng 8,5 giờ).
    const result = await deps.record(deliveryId, payload);
    if (result === 'conflict') throw new AppError(ErrorCode.VersionConflict, 409);
    return c.json({ ok: true });
  });
  return router;
}
```

Route webhook không qua kiểm `Origin` (không có `Origin` của FE); xác thực bằng chữ ký, giống webhook của fal.ai trong `src/ai-core/fal-webhook.ts`. nginx phải chuyển nguyên thân request, không nén lại hay đổi header.

Worker xử lý `publishing.webhook` `{ callbackId }`:
- `upload_completed`: tìm delivery bằng `external_id` hoặc `request_id` (đều là `post_deliveries.id`), sau đó `job_id`; rồi đọc kết quả theo §8.2;
- `upload_deferred`: §7.6;
- `social_account_*`: đọc lại hồ sơ theo `profile_username`, cập nhật như §6.3;
- không ghép được: ghi `error_code = 'UNMATCHED'`, thử lại sau; hết lượt thì cảnh báo vận hành. Sự kiện của lịch không do hệ thống tạo thì bỏ qua;
- xong thì ghi `processed_at`. Chống thông báo trùng theo delivery + kết quả, vì gửi lại thủ công có mã mới.

### 8.2. Đọc kết quả

Nguồn duy nhất là `GET /api/uploadposts/status`, hỏi theo `job_id` nếu có, không thì theo `request_id`. `results` ở đây là **mảng**; ở câu trả lời của upload đồng bộ là đối tượng.

```ts
// infra/upload-post/result.ts: thân của GET /status → kết quả của một delivery (một mạng).
import type { Platform } from './client.ts';

export type Outcome =
  | { state: 'waiting' }
  | { state: 'deferred'; retryAt: string }                              // YouTube dời giờ, Upload-Post tự đăng lại
  | { state: 'published'; postRef: string | null; postUrl: string | null } // postRef null: TikTok chưa trả mã thật
  | { state: 'failed'; code: string }
  | { state: 'unknown'; code: string };                                 // không được gửi lại khi chưa kiểm tra

type Row = Record<string, unknown>;
const text = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);

export function readOutcome(body: Row, platform: Platform): Outcome {
  const overall = text(body.status);
  const rows = Array.isArray(body.results) ? (body.results as Row[]) : [];
  const r = rows.find((row) => row.platform === platform);
  if (!r) {
    if (overall === 'completed' || overall === 'failed' || overall === 'retryable') return { state: 'unknown', code: 'NO_PLATFORM_RESULT' };
    return { state: 'waiting' };
  }
  const code = text(r.error_code);
  if (r.skipped === true || r.status === 'skipped') return { state: 'failed', code: 'ACCOUNT_NOT_CONNECTED' };
  const retryAt = text(r.retry_at);
  if (code === 'youtube_project_daily_upload_limit' && retryAt) return { state: 'deferred', retryAt };
  // Kết quả từng mạng có thể là success: true, "Queued" khi việc chưa xong: chỉ tin khi có dấu hiệu kết thúc.
  const rawUrl = text(r.post_url) ?? text(r.url);
  const url = rawUrl?.startsWith('https://') ? rawUrl : null; // "Video sent to Inbox (No Public URL)" không phải URL
  const isFinal = overall === 'completed' || overall === 'failed' || overall === 'retryable' || r.status === 'completed' || r.status === 'failed';
  if (!isFinal && !(r.success === true && url)) return { state: 'waiting' };
  if (r.fallback_to_inbox === true) return { state: 'failed', code: 'TIKTOK_SENT_TO_INBOX' };
  if (r.success === true) {
    // Chưa có URL công khai thì platform_post_id của TikTok chỉ là mã tạm: chưa lưu.
    const ref = text(r.platform_post_id) ?? text(r.post_id);
    return { state: 'published', postRef: platform === 'tiktok' && !url ? null : ref, postUrl: url };
  }
  // TikTok báo lỗi nội bộ nhưng có thể vẫn đăng sau đó.
  if (platform === 'tiktok' && /internal error/i.test(text(r.error) ?? text(r.message) ?? '')) return { state: 'unknown', code: 'TIKTOK_INTERNAL_ERROR' };
  return { state: 'failed', code: (code ?? 'UNRECOGNIZED').toUpperCase() };
}
```

| Kết quả đọc được | Hệ thống làm |
|---|---|
| `waiting` | Giữ nguyên, hỏi lại sau |
| `deferred` | §7.6 |
| `published` | Lưu `external_post_ref`, `external_post_url`, `published_at`. TikTok chưa có mã thật: vẫn `published`, tiếp tục hỏi tới 24 giờ vì **không có webhook mới**; quá 24 giờ thì thôi, số liệu bài đó để trống |
| `failed` | `failure_code`; báo 8-5 theo §9 |
| `TIKTOK_SENT_TO_INBOX` | Bài **chưa lên**: báo tài năng mở ứng dụng TikTok để đăng hoặc bỏ nháp. Không cho đăng lại tới khi tài năng xác nhận, để khỏi có hai bài |
| `unknown` | Giữ `unknown`, đối soát tiếp |
| HTTP 404 (`not_found`) | §8.3 |

- Bài đã `published` không lùi về lỗi vì sự kiện cũ.
- Đọc cả `warnings`: đăng được nhưng thiếu nhãn, thiếu nhạc, bị đổi kích thước. Ghi log vận hành, không báo tài năng.
- Các trạng thái duyệt của Upload-Post (`pending_approval`, `draft`, `approving`, `rejected`, `withdrawn`, `expired`) không được xuất hiện: hệ thống không dùng tính năng đó. Gặp thì cảnh báo vận hành.

### 8.3. Đối soát khi không rõ

`publishing.reconcile { deliveryId }` chỉ đọc, nên được phép trả `retry`. Dùng cho cả ba việc: delivery `unknown`, bài quá giờ 1 giờ mà chưa có webhook, và TikTok chưa có mã thật.

1. Hỏi `status` theo `job_id`, không có thì theo `request_id`.
2. Chưa thấy thì tìm trong `GET /api/uploadposts/history`, rồi liệt kê `GET /api/uploadposts/schedule` có phân trang, khớp `external_id`.
3. Thấy đúng một bản ghi thì gắn vào delivery. Thấy nhiều bản ghi là sự cố trùng: báo vận hành, không tự xóa.
4. Một lần không thấy chưa chứng minh là chưa nhận. Hỏi giãn dần:

```ts
// Tuổi tính từ lần gửi, hoặc từ giờ đăng nếu giờ đăng đã qua. 10 giây lúc đầu (kết quả có cache tới 8 giây), tối đa 1 giờ.
export const reconcileDelaySeconds = (ageSeconds: number): number => Math.min(3600, Math.max(10, Math.ceil(ageSeconds / 2)));
```

   Đặt `maxAttempts = 60`, đủ cho 24 giờ.
5. Đã tìm ít nhất ba lần không thấy, giờ đăng còn ở tương lai, và chưa quá 23 giờ từ `first_sent_at`: gửi lại **cùng khóa, cùng nội dung**. Quá 23 giờ thì chuyển xử lý tay; **không** tự gửi bằng khóa mới.
6. `TIKTOK_INTERNAL_ERROR`: TikTok có thể đăng muộn sau khi kiểm duyệt. Hỏi tới 24 giờ; vẫn không rõ thì `failed`, và nút đăng lại phải nhắc tài năng xem trang TikTok trước.

Webhook không tính vào hạn mức request, nên ưu tiên webhook; hỏi định kỳ chỉ để dự phòng.

---

## 9. Bảng lỗi

Mã lỗi Upload-Post không trả thẳng ra giao diện. Upload-Post có [danh mục mã lỗi](https://docs.upload-post.com/api/error-codes) ổn định: **xét `error_code` trước**, chỉ dùng mẫu chuỗi khi không có mã. Ngoài `error_code` còn có `failure_stage`, `restriction_reason`, `restricted_until`, `retry_after_seconds`.

### 9.1. Lỗi khi gọi API

| Tình huống (`kind`) | Hệ thống làm | Thử lại? |
|---|---|---|
| `auth`: 401 khóa API sai, 403 `api_key_ip_not_allowed` | Mở cầu dao tích hợp, báo vận hành; không bắt tài năng kết nối lại | Không (10 lần sai liên tiếp → IP bị chặn 5 phút) |
| `account`: `*_reauth_required`, `*_reconnect_required`, `reauth_required: true`, thiếu quyền; có thể đến với mã 400, 401, 403 hoặc 409 | **Chỉ tài khoản đó**: `social_accounts` → `lost`, báo 8-6 một lần. Không mở cầu dao | Không |
| `plan`: đủ số hồ sơ, `TEAM_SEAT_SUSPENDED`, `PROFILE_BLOCKED`, TikTok trên gói Free | Sự cố gói, báo vận hành | Không |
| `invalid`: 400/422 dữ liệu sai | `failed`, ghi trường lỗi; sửa adapter hoặc dữ liệu | Không |
| `rate_limited`: 429 tốc độ gọi | Chờ theo `retry_after_seconds`, `Retry-After`, rồi `X-RateLimit-Reset` (bộ giới hạn chung cho mọi worker) | Có, sau mốc |
| `daily_cap`: 429 có `platform`, `used_last_24h`, `cap` | Lỗi đúng mạng đó, báo 8-5 | Không tự; người dùng đăng lại ở khung sau |
| `quota`: 429 `SCHEDULED_POSTS_LIMIT`, hết số upload trong tháng | Sự cố hạn mức, báo vận hành | Không |
| `conflict`: 409 trùng `Idempotency-Key` đang xử lý | Đối soát **cùng khóa** | Đối soát |
| `too_late`: 409 `scheduled_post_in_progress` khi hủy | §10.1 | Không |
| `outcome_unknown`: 5xx, quá hạn chờ khi gửi | Đối soát §8.3 | Chỉ cùng khóa |

### 9.2. Lỗi trong kết quả đăng

Cột "Báo": T = tài năng, Q = quản lý. Lỗi do mạng xã hội hoặc đường truyền chỉ báo tài năng (BR-POST-25 của Dexxa); vận hành luôn có log.

| `error_code` | Nghĩa và cách xử lý | Báo |
|---|---|---|
| `account_reauth_required` | Mất phiên: `lost`, mời kết nối lại. Riêng Instagram kèm `failure_stage: precheck` sau một lần `account_checkpoint_required`: tự hết khi Meta thôi cảnh báo, giữ `connected` | T, Q |
| `account_checkpoint_required` | Mạng đòi xác nhận bảo mật: hướng dẫn mở ứng dụng Instagram để xác nhận; kết nối lại không giúp | T |
| `account_permission_denied` | Thiếu quyền: mời kết nối lại và cho phép đủ quyền | T |
| `profile_platform_mapping_invalid`, kết quả `skipped` | Mạng chưa kết nối lúc tới giờ. Vì mỗi request chỉ có một mạng, trạng thái chung khi đó là `failed` | T |
| `account_restricted` | Upload-Post tạm dừng tài khoản: lưu `restriction_reason`, `restricted_until`; không gửi mạng đó tới hết hạn, hai mạng kia vẫn đăng. **Không dùng kết nối lại để lách** | T |
| `spam_risk_user_banned_from_posting`, YouTube "account … is suspended", Instagram "restricted or inactive" | Tài khoản bị mạng chặn: gợi ý quản lý dừng đăng của tài năng (7-5) | T, Q |
| `content_rejected` (`spam_risk`, `spam_risk_text`) | Không gửi lại nguyên bài; mời sửa chú thích hoặc tư liệu | T |
| `reached_active_user_cap` | TikTok hết hạn mức người dùng trong ngày; đăng lại ngày sau | T |
| `tiktok_privacy_unavailable` | Tài khoản đổi sang riêng tư: mời mở công khai | T |
| `tiktok_media_rejected`, `media_invalid_format` | Tư liệu sai yêu cầu của mạng | T |
| `media_download_failed` | Upload-Post không tải được signed URL: kiểm hạn URL, báo vận hành | T |
| `tiktok_publish_failed` | TikTok nhận rồi không đăng được. Người dùng có thể ra lệnh đăng lại | T |
| `daily_cap_reached`, `instagram_publishing_limit_reached`, `youtube_channel_daily_limit` | Hết số bài trong ngày của tài khoản | T |
| `youtube_project_daily_upload_limit` | §7.6 | T |
| `youtube_api_quota_exceeded`, `platform_rate_limited`, `platform_unavailable`, `platform_integration_paused` | Lỗi tạm phía mạng hoặc Upload-Post; đăng lại sau | T |
| `account_blocked`, `account_pending_deletion`, `profile_blocked_by_plan` | Tài khoản Upload-Post của hệ thống có vấn đề: mở cầu dao, báo vận hành ngay | T, Q |
| `profile_not_found` | Hồ sơ mất: sự cố dữ liệu, báo vận hành, không tự tạo lại | Q |
| Khác | `failed` với `UNRECOGNIZED`, vào xử lý tay | T, Q |

`restriction_reason`:

| Lý do | Thời gian tạm dừng |
|---|---|
| Instagram `spam_restricted` | 24 giờ |
| Instagram `publish_limit` | 30 phút |
| YouTube `daily_upload_limit` | 2 giờ; Upload-Post tự thử lại bài đó, adapter không gửi thêm |
| YouTube `permission_denied` | 24 giờ |
| TikTok `spam_risk_user_banned_from_posting` | 7 ngày |
| TikTok `spam_risk_too_many_posts` | 1 giờ |

Không viết cứng các thời gian này: luôn lấy `restricted_until`.

Mã lỗi ứng dụng cho FE (thêm vào `src/core/errors.ts`): `UPLOAD_POST_NOT_CONFIGURED`, `UPLOAD_POST_UNAVAILABLE`, `POSTING_STOPPED`, `NO_ELIGIBLE_DESTINATION`, `PLATFORM_INPUT_INVALID`, `SCHEDULE_TIME_PASSED`, `CANCEL_TOO_LATE`, `PUBLICATION_OUTCOME_UNKNOWN`, `SOCIAL_REAUTH_REQUIRED`, `SOCIAL_ACCOUNT_HAS_SCHEDULES`. Mã đã có thì dùng lại: `VERSION_CONFLICT`, `MEDIA_NOT_READY`, `SIGNATURE_INVALID`. Thông báo do FE dịch.

---

## 10. Hủy, dừng, đăng lại, rút khỏi hệ thống

### 10.1. Hủy một bài (SCD 7-2; quản lý ở M-09, tài năng ở T-16)

- Cùng một luồng cho quản lý và tài năng; nhật ký ghi ai hủy. Tài năng chỉ hủy được bài của mình, tới trước giờ đăng ([QA] No.95, 106).
- Sau khi hủy: bài quay về 投稿案 (bản nháp), xóa `scheduled_at`, không tự hẹn lại; quản lý hủy thì báo tài năng ([QA] No.61, 134).

Trong một giao dịch, với từng delivery chưa có kết quả cuối:

| Delivery | Làm |
|---|---|
| `pending`, `first_sent_at` trống | → `cancelled`, không gọi Upload-Post |
| `pending` đã có `first_sent_at`, `submitted`, `unknown` | → `cancel_requested`, ghi `publishing.cancel { deliveryId }` |

Worker xử lý `publishing.cancel`. Chưa có `provider_job_ref` thì đối soát để tìm trước. Có rồi thì gọi `DELETE /api/uploadposts/schedule/{job_id}`:

| Trả về | Làm |
|---|---|
| 200 | Đọc lại `status`: chưa đăng thì `cancelled`; đã đăng thì `published` |
| 409 `scheduled_post_in_progress` (đang đăng, đã đăng, hoặc còn dưới 60 giây) | **Không hủy được nữa**. Chờ kết quả đăng thật |
| 404 | Đối soát `status`/`history`; không mặc định là đã hủy |
| Mất mạng, 5xx | Gọi lại được: hủy hai lần không gây hại |

- Bài chỉ về `draft` khi mọi delivery đã `cancelled`. Có mạng đã đăng thì bài theo kết quả thật và báo "hủy không kịp ở <mạng>".
- Màn hình ẩn nút hủy khi còn dưới 2 phút tới giờ đăng của mạng sớm nhất. Đây chỉ là gợi ý cho người dùng; quyết định vẫn ở kết quả của `DELETE`.
- Không gọi xóa bài đã đăng để che. Upload-Post cũng không xóa được bài Instagram và TikTok qua API.

### 10.2. Dừng đăng của một tài năng (SCD 7-5; [QA] No.60)

**Khi dừng**, trong cùng giao dịch của `setPostingStop` (`src/modules/talent-admin/posting-stop.ts`):
1. `is_posting_stopped = true`, ghi nhật ký (đã có).
2. Mọi bài `scheduled` của tài năng: hủy như §10.1, bài về `draft`, báo tài năng.

**Trong lúc dừng:** AIコーチ (trợ lý AI) vẫn nhắn và tạo bản nháp; tài năng vẫn chấp nhận bài được, bài thành `on_hold` (停止中のため保留, giữ chờ vì đang dừng), không lập delivery. Tới giờ mà vẫn dừng: `not_posted`, lý do `stopped`.

**Khi mở lại:** bài `on_hold` còn kịp giờ thì `scheduled` và gửi. Bài đã bị hủy lúc dừng **không** tự khôi phục; tài năng chấp nhận lại.

Hai tình huống sát nhau đã được khóa bằng trạng thái delivery, không cần thêm cột đếm:
- worker chưa ghi `first_sent_at`: lệnh dừng đổi delivery thành `cancelled`, lệnh ghi của worker khớp 0 hàng và không POST;
- worker đang POST: delivery thành `cancel_requested`, worker lưu `job_id` rồi ghi `publishing.cancel` (§7.5).

Quản trị hiện số delivery còn `cancel_requested` hoặc `unknown`; chưa về 0 thì chưa báo "đã dừng xong".

Công tắc này có áp cho tài khoản văn phòng không: chờ chốt (UP-Q02, §16).

**Dừng hệ thống** (bảo trì, sự cố): trước khi tắt worker, hủy lịch của mọi tài năng và chờ có kết quả, rồi mới tắt. Tắt VPS mà chưa hủy thì Upload-Post vẫn đăng đúng giờ. Bảo trì ngắn thì không cần hủy: Upload-Post tự đăng, webhook được gửi lại.

### 10.3. Đăng lại bài lỗi (SCD 8-5)

- Chỉ khi người dùng ra lệnh (tài năng ở T-17 hoặc quản lý ở M-09). Không bao giờ tự động.
- Chỉ các mạng `failed`: thêm hàng delivery mới với `attempt_no` + 1, `operation_id` mới. Giờ mới do AI chọn ở khung đăng kế tiếp. Delivery cũ giữ nguyên làm lịch sử.
- **Gửi như delivery mới, không dùng `posts/retry`:** bản gốc luôn còn trong Supabase Storage, còn `posts/retry` lỗi `retry_media_expired` khi Upload-Post đã xóa tư liệu, sinh `request_id` khác và phải theo dõi riêng.
- Không cho đăng lại khi mạng đó còn delivery `unknown`, `submitted` hoặc `cancel_requested`.
- `TIKTOK_INTERNAL_ERROR`, `TIKTOK_SENT_TO_INBOX`: hỏi tài năng đã xem trang TikTok chưa rồi mới cho đăng lại.

### 10.4. Tạm nghỉ và rút khỏi hệ thống

- 一時停止 (tạm nghỉ) và 利用終了/退会 (kết thúc sử dụng) đều hủy mọi lịch như §10.1 (S5-04). Bài về `draft`. Mở lại sau tạm nghỉ không tự hẹn lại.
- Kết thúc sử dụng: xóa hồ sơ Upload-Post (`DELETE /api/uploadposts/users`) chỉ sau khi mọi delivery có kết quả cuối, để thôi tính phí. Số liệu và bài trong DB xóa theo việc xóa sau 6 tháng, không xóa lúc ngừng.
- Tạm nghỉ thì giữ hồ sơ, vì xóa là mất kết nối cả ba mạng.

---

## 11. Số liệu (SCD 8-7, 8-9, 3-10, 8-1)

- Lệnh `metrics.collect` một lần mỗi ngày cho mỗi tài năng, khóa `(tài năng, ngày giờ Nhật)`; chạy trước lượt đề xuất chủ đề buổi sáng. Lỗi một mạng không bỏ số của hai mạng kia; lần sau lấy lại.
- Ghi `follower_snapshots`, `post_metric_snapshots` (chỉ 5 cột `views`, `likes`, `comments`, `saves`, `shares`). Thiếu số là `null` kèm lý do, **không phải 0**. Không coi `reach` = `views`.
- Tài khoản mất phiên vẫn có thể trả HTTP 200, với `success: false` và "Reauth required" **bên trong khóa của mạng đó**: ghi `null`, chuyển tài khoản sang `lost`.
- Số liệu ở Upload-Post mất sau 30 ngày (BR-DATA-06), nên không được bỏ lỡ nhiều ngày liền.

| Số liệu | Nguồn |
|---|---|
| Người theo dõi Instagram, YouTube (YouTube là người đăng ký kênh) | `GET /api/analytics/{profile_username}?platforms=instagram,youtube` (`platforms` **bắt buộc**) |
| Người theo dõi TikTok | **Không có** ở trang thống kê; lấy `followers_daily` của `GET /api/uploadposts/audience` (chỉ TikTok, tối đa 60 ngày, ngày cuối trước hôm nay) |
| Số liệu từng bài | `GET /api/uploadposts/post-analytics/{request_id}`, `request_id` = `post_deliveries.id` (cache 5 phút) |
| Khung giờ tương tác (8-9) | `GET /api/uploadposts/best-times` (`profile_username`, `platform`, `timezone=Asia/Tokyo`): `best_times`, `by_hour`, `by_day_hour`, `confidence`, `warnings`; cache 24 giờ. YouTube chỉ có theo ngày. Instagram cần ≥ 100 người theo dõi |
| Số lần upload đã dùng trong tháng | `GET /api/uploadposts/me` → `api_usage.count`; cảnh báo khi tới 80% |

8-1 (chọn giờ đăng):
- dùng `best_times` khi độ tin cậy từ trung bình trở lên;
- độ tin cậy thấp, hoặc với YouTube, thì so giờ đăng các bài trước của tài năng, rồi tới chỉ thị thuật toán của công ty;
- ghi `confidence`, `warnings` vào lý do chọn giờ.

---

## 12. Giới hạn, gói và chi phí

Số liệu theo trang công bố của Upload-Post; kiểm lại khi chọn gói (UP-K10).

| Giới hạn | Giá trị | Hệ thống làm |
|---|---|---|
| Request API theo gói | Basic 60/phút (300/10 phút); Professional 100 (500); Advanced 200 (1.000); Business 500 (2.500); mỗi hồ sơ +2/phút (+10/10 phút); trần 1.000/phút, 5.000/10 phút | Bộ giới hạn chung trong DB; đọc `X-RateLimit-*`; không suy hạn mức từ tên gói |
| Bài mỗi tài khoản mạng trong 24 giờ trượt | Instagram 50, TikTok 15 (tính chung mọi ứng dụng đăng qua API; thêm trần 6 bài/phút), YouTube 30. Chỉ bài thành công bị tính; bài hẹn giờ được kiểm lại lúc tới giờ | Đọc `cap`, `used_last_24h` trả về, không viết cứng con số |
| Video YouTube mỗi ngày, **chung cho mọi khách của Upload-Post** | Không công bố con số; đặt lại 17:00 giờ Nhật (mùa hè 16:00) | §7.6 |
| Lịch chờ mỗi tài khoản Upload-Post | Basic 20.000, Professional 30.000, Advanced 40.000, Business 50.000 (chỉ tính bài hẹn xa hơn 15 phút). Mỗi lịch giữ trước 1 lượt upload cho mỗi mạng; hủy trước giờ thì trả lại lượt (gói trả phí: không giới hạn lượt) | `SCHEDULED_POSTS_LIMIT` → sự cố hạn mức |
| Nội dung trùng | Kiểm gần giống 48 giờ cùng hồ sơ, cùng mạng: **đang tắt**, không từ chối bài. Upload y hệt (cùng hồ sơ, mạng, mã băm nội dung) trong "một khoảng ngắn" trả lại request cũ. Gửi lại cùng `Idempotency-Key` trong 24 giờ nhận lại việc cũ **kể cả khi nội dung khác**; trùng khóa đang xử lý → 409 | Khóa gắn đúng một delivery, không dùng lại cho nội dung khác |
| Chữ | Instagram 2.200 ký tự, ≤ 30 hashtag, ≤ 20 lần gắn @; TikTok video 2.200 đơn vị UTF-16, TikTok ảnh 4.000 (mô tả) và 90 (tiêu đề); YouTube tiêu đề 100, mô tả 5.000 | Kiểm trước khi gửi; không tự cắt |
| Tư liệu | Video: Instagram MP4/MOV ≤ 300 MB, 3 giây – 15 phút; TikTok 3 giây – 10 phút. Ảnh: Instagram ≤ 8 MB; TikTok JPEG/WebP ≤ 20 MB, ≤ 35 ảnh | §7.4 |

Gói (giá công bố ngày 17/12/2026, chưa thuế; trả năm rẻ hơn):

| Gói | Giá tháng | Hồ sơ có sẵn | Ghi chú |
|---|---|---|---|
| Free | 0 | 2 | Không đăng được TikTok |
| Basic | 24 USD (trả năm 16) | 5 | Không có white-label (tích hợp mang thương hiệu riêng). Mua thêm +5 hồ sơ 15 USD, +10 hồ sơ 25 USD |
| Professional | 50 USD (trả năm 33) | 25 | Có white-label. Thêm +15 hồ sơ 35 USD, +25 hồ sơ 55 USD |
| Advanced | 147 USD (trả năm 118) | 75 | Thêm +25 hồ sơ 65 USD, +50 hồ sơ 115 USD |
| Business | 438 USD (trả năm 350) | 225 | Hồ sơ thêm 1 USD/tháng |

Ước tính (số hồ sơ = tài năng + khoảng 8 tài khoản văn phòng; mỗi môi trường dev/stg dùng thêm hồ sơ trên cùng tài khoản): 100 tài năng ≈ 108 hồ sơ ≈ Advanced + 50 hồ sơ (262 USD/tháng) hoặc Business (438); 300 tài năng ≈ 308 hồ sơ ≈ Business + 83 hồ sơ (≈ 521 USD/tháng). Phí theo số hồ sơ, nên xóa hồ sơ của tài năng 退会 (§10.4). Connect API có cần gói có white-label không: trang giá không nói, hỏi Upload-Post (UP-K10).

---

## 13. Không được làm

- Đưa API key, profile JWT hay token mạng xã hội ra trình duyệt, log, fixture, PR.
- Log URL đăng nhập (`authorize_url`), URL tải có chữ ký, email, toàn bộ chú thích.
- Gửi Upload-Post một bài đang chờ duyệt hoặc 「期限切れ」 (hết hạn) chưa duyệt, dính từ cấm, ngoài danh sách mạng đã chọn, khi đang dừng đăng, hoặc lịch mới khi đã quá tháng đầu chờ thanh toán.
- Tự đăng lại bài lỗi hoặc bài YouTube đang bị dời; đổi `Idempotency-Key` để vượt chống trùng; gửi POST mới khi delivery đang `unknown`.
- Bỏ `scheduled_date` để "đăng ngay" khi giờ đã qua (trừ delivery được duyệt sau 「期限切れ」, §7.1).
- Đặt trần số bài/ngày trong mã.
- Coi `success: true` là đã lên bài mà chưa qua `readOutcome` (§8.2).
- Coi mọi 401 là khóa API hỏng: một tài khoản mất phiên sẽ làm dừng cả hệ thống.
- Tin `connect_status` trên URL trả về mà không đọc lại hồ sơ.
- Parse JSON webhook trước khi kiểm chữ ký; trả 200 trước khi ghi bền `provider_callbacks`; lưu email, tiêu đề, chú thích từ webhook.
- Dùng kết nối lại để lách tạm dừng của Upload-Post hay của mạng.
- Gọi `PATCH` lịch, `posts/retry`, xóa bài đã đăng, xóa hồ sơ khi còn lịch chưa hủy xong; cho ngắt tài khoản mạng còn lịch.
- Gắn nhạc qua API, bật nhãn quảng cáo, khi UP-Q06 và UP-Q08 chưa chốt.
- Tắt worker hoặc VPS để "dừng đăng" mà chưa hủy lịch ở Upload-Post.
- Tắt trigger chặn ghi để thử; chạy ca UP với tài khoản mạng xã hội thật của tài năng khi chưa được phép.

---

## 14. Thứ tự làm và tiêu chí xong

| Bước | Việc | Xong khi |
|---|---|---|
| 1 | `infra/upload-post` (client, form, webhook, result) + đồ giả | CK §2 qua với `fetch` giả. Không cần khóa API |
| 2 | Migration §4.2 | Test TH quyền và ràng buộc |
| 3 | Hồ sơ + Connect API + màn kết nối | CK UP-I01〜I06 |
| 4 | Webhook + `provider_callbacks` + đối soát | CK UP-I07〜I11, UP-I27〜I30 |
| 5 | Lập delivery + gửi lịch (要確認 trước; tài khoản văn phòng; 自動投稿) | CK UP-I12〜I17 |
| 6 | Hủy, dừng, tạm nghỉ, kết thúc | CK UP-I18〜I21, UP-I31〜I33 |
| 7 | Đăng lại bài lỗi | CK UP-I25, UP-I26 |
| 8 | Số liệu, kiểm bản quyền Instagram | CK UP-I22〜I24, UP-I34 |
| 9 | Thử với tài khoản thật (UP-K01〜K12, §15) | Có kết quả ghi theo CK §4, đã lược dữ liệu nhạy cảm |

Bước 9 cần khóa API và tài khoản thử ba mạng (OI-375). Có sớm thì làm ngay, song song từ bước 1. **Chưa xong bước 9 thì không bật `UPLOAD_POST_PUBLISHING_ENABLED` ở production.**

Tiêu chí xong chung:
- không có bí mật ở FE, log, mã nguồn;
- gửi lặp hoặc worker sập giữa chừng không tạo bài thứ hai;
- bài chờ duyệt không có lịch ở Upload-Post; bài ảnh không gửi YouTube;
- kết quả độc lập từng mạng; một tài khoản hỏng không ảnh hưởng tài năng khác;
- dừng và hủy không báo xong trước khi có bằng chứng;
- số thiếu không thành 0.

---

## 15. Việc kiểm chứng với tài khoản thử

| Mã | Kiểm chứng | Dùng cho |
|---|---|---|
| UP-K01 | Kết nối cả ba mạng trên máy tính, PWA iPhone, Android; hủy, lỗi, đóng tab | §6 |
| UP-K02 | Instagram cá nhân; YouTube nhiều kênh; TikTok riêng tư/công khai; `account_moved`; `capabilities` thật của từng mạng | §6.3, §7.2 |
| UP-K03 | Lịch tương lai bằng signed URL hết hạn trước giờ đăng; video HEVC của iPhone; video WebM | §7.4 |
| UP-K04 | Chú thích của bài ảnh TikTok dài hơn 90 ký tự gửi qua `tiktok_description`, không có `title`; Instagram qua `instagram_description`; bài nhiều ảnh | §7.2 |
| UP-K05 | Quá hạn chờ hoặc sập sau POST: `Idempotency-Key` + `request_id` có đủ đối soát không | §8.3 |
| UP-K06 | Hủy trước giờ 1 giờ, 90 giây, 30 giây; hủy nhiều bài; mã 409 thật | §10.1 |
| UP-K07 | Gửi lại một bài lỗi như delivery mới: có bị coi là trùng không | §10.3 |
| UP-K08 | Đủ năm sự kiện webhook; `error_code` thật khi mất phiên của từng mạng | §8.1, §9 |
| UP-K09 | Số liệu từng mạng, `audience`, `best-times` với tài khoản thật | §11 |
| UP-K10 | Gói tối thiểu cho Connect API; hạn mức thật cho 100 hồ sơ | §12 |
| UP-K11 | Quy định giao diện đăng thẳng của TikTok (chọn quyền riêng tư, cho sửa chữ trước khi đăng, tài khoản do một nhóm quản lý): rủi ro hạn chế bài hoặc tài khoản khi đăng qua Upload-Post | §1, §7.2 |
| UP-K12 | Reel có và không có nhạc: kết quả kiểm bản quyền; tài khoản Nhật có `audio` không, có cần Trang Facebook không; bài hát bị gỡ trước giờ đăng | §7.7 |

`upload_deferred` và `fallback_to_inbox` không tạo được theo ý muốn: chỉ thử bằng dữ liệu giả, và ghi lại payload thật khi gặp lần đầu.

---

## 16. Việc chờ quyết định

Cột "Tạm làm" là cách agent làm trong lúc chờ. Không coi đó là quyết định đã chốt.

| Mã | Câu hỏi | Hỏi ai | Tạm làm |
|---|---|---|---|
| UP-Q01 | Đăng ký hồ sơ Upload-Post lúc bấm kết nối lần đầu (OI-379) hay lúc sang 利用中? | Dexxa | Lúc bấm kết nối (§6.1) |
| UP-Q02 | Công tắc dừng đăng có áp cho tài khoản văn phòng không? (OI-379 giả định là không) | Dexxa | Không áp, theo OI-379 |
| UP-Q03 | Duyệt **theo từng mạng** ([QA] No.162) hay theo bài (S5-08)? DB thật chỉ duyệt theo bài: `posts.status` và `post_reviews` không có cột mạng | Dexxa, khách | Theo bài, đúng DB thật. Chốt theo mạng thì phải thêm cột mạng vào `post_reviews` và trạng thái duyệt vào delivery |
| UP-Q04 | Bài đã hẹn của tài năng chờ thanh toán: vẫn đăng ([QA] No.151) hay không đăng ([QA] No.63, 86)? (OI-377) | Khách | Vẫn đăng, theo bản mới hơn |
| UP-Q05 | Bài YouTube buổi sáng, trưa có được phép bị dời sang tối không (§7.6)? | Khách | Chấp nhận bị dời, báo tài năng |
| UP-Q06 | Bài quảng cáo (案件): ai bật nhãn, ở màn nào? | Khách | Không gửi nhãn; tài năng tự ghi trong chú thích |
| UP-Q07 | Có thêm ô xác nhận quyền dùng nhạc khi tải video không (§7.7)? | Khách | Chưa làm màn và cột |
| UP-Q08 | Có gắn nhạc thư viện của Instagram, TikTok qua API không? Bài của tài năng có phải mục đích thương mại không? Nên hỏi chuyên gia pháp lý | Khách | Không gắn nhạc |

---

## 17. Nguồn

Đọc ngày 23/12/2026:
- Upload-Post: [mã lỗi](https://docs.upload-post.com/api/error-codes), [webhook](https://docs.upload-post.com/api/webhooks), [trạng thái](https://docs.upload-post.com/api/upload-status), [hạn mức YouTube](https://docs.upload-post.com/guides/youtube-upload-limit), [hạn mức người dùng TikTok](https://docs.upload-post.com/guides/reached-active-user-cap-error), [nhạc Instagram](https://docs.upload-post.com/api/instagram-audio), [nhãn quảng cáo](https://docs.upload-post.com/guides/paid-partnership).
- Meta: [API âm thanh Instagram](https://developers.facebook.com/documentation/instagram-platform/content-publishing/audio-api), [quy định về nhạc](https://www.facebook.com/legal/music_guidelines).
- TikTok: [thư viện nhạc thương mại](https://www.tiktok.com/legal/page/global/commercial-music-library-user-terms/en), [xác nhận sử dụng nhạc](https://www.tiktok.com/legal/page/global/music-usage-confirmation/en).
- YouTube: [Shorts ba phút](https://support.google.com/youtube/answer/15424877?hl=en), [thư viện âm thanh](https://support.google.com/youtube/answer/3376882?hl=en).

Tên màn hình, S5-xx, OI-xxx, BR-xxx, STATE.xxx là mã của kho `ai-talent-os-docs`.
