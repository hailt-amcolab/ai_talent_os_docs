# Hướng dẫn tích hợp Upload-Post

Hướng dẫn dựng phần đăng bài qua Upload-Post:
- đăng ký từng tài năng với Upload-Post, cho tài năng tự kết nối Instagram, TikTok, YouTube (SCD 8-2);
- gửi lịch đăng cùng một tư liệu và chú thích lên các mạng đã kết nối, theo dõi kết quả **riêng từng mạng** (8-3);
- hủy lịch, dừng đăng tự động, báo đăng lỗi và mất kết nối (7-2, 7-5, 8-5, 8-6);
- lấy số liệu mỗi ngày và khung giờ tương tác (8-7, 8-9, 3-10).

**Cập nhật 18/12/2026:** theo các quyết định Close đến 08/12 trong `AI-Talent-OS_Q&A表.xlsx` (No.70, 77, 95, 103, 106, 134, 151, 152, 162) và trang công khai của Upload-Post đọc ngày 17/12 (giá, giới hạn). Mã nguồn đặt trong repo BE `ai-talent-os-be` (thư mục `apps/` cũ đã bỏ).

Ca kiểm thử ở [CA_KIEM_THU_VI.md](CA_KIEM_THU_VI.md) (viết tắt **CK**). Đăng nhập, phiên, quyền ở [../supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md](../supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md); thông báo push ở [../pwa-platform-spec/HUONG_DAN_TICH_HOP_VI.md](../pwa-platform-spec/HUONG_DAN_TICH_HOP_VI.md); nơi lưu ảnh, video ở [../KIEN_TRUC_LUU_TRU_SUPABASE.md](../KIEN_TRUC_LUU_TRU_SUPABASE.md).

**Đọc trước:**
- [TECH_STACK_VA_CAU_TRUC_DU_AN.md](../TECH_STACK_VA_CAU_TRUC_DU_AN.md): chỗ đặt mã, worker, mẫu outbox;
- `database-design/07_implementation_scope_and_rules.md`: các bảng đăng bài **đang bị chặn ghi**, quy tắc migration;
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
| Lúc đăng ký hồ sơ Upload-Post | Khi tài năng sang 利用中 (đang dùng, đã đăng ký thanh toán); tài khoản công ty khi được tạo. Phí Upload-Post tính theo số hồ sơ |
| Hai cách đăng | 自動投稿 (đăng tự động: chọn chủ đề, tải tư liệu một lần cho một khoảng, hệ thống tự viết và hẹn giờ, không qua quản lý duyệt) và 要確認 (xác nhận từng bài). Phần Upload-Post giống nhau, chỉ khác nơi phát lệnh hẹn giờ. Đăng tự động: AI chọn ảnh hợp chủ đề (không theo thứ tự tải lên), thiếu ảnh xử lý theo No.83; T-10 có nút「自動投稿を止める」, bấm thì hủy các lịch đã hẹn của khoảng đó ([QA] No.70) |
| Bài chờ duyệt | Giữ ở hệ thống, **chưa gửi** Upload-Post; chỉ gửi khi đã duyệt. Duyệt **theo từng mạng**: mỗi mạng một dòng ở M-04, M-09, M-05, duyệt hay trả về từng mạng; mạng nào duyệt thì gửi mạng đó ([QA] No.162) |
| Quá giờ mà chưa duyệt | Delivery chuyển **「期限切れ」 (hết hạn)**, chưa gửi Upload-Post; báo talent và quản lý. Quản lý vẫn duyệt được sau đó; duyệt xong thì **đăng ngay** (gửi không có `scheduled_date`, §7.1). Không còn quy tắc "hủy khi hết hạn" ([QA] No.103, Close 08/12 theo 0.6版 M-04) |
| Từ cấm | AI viết lại rồi đặt lịch; không thêm bước tài năng xác nhận lại. Danh sách từ cấm đổi không quét lại lịch đã kiểm |
| Giờ đăng | Hệ thống chọn (AI theo số liệu, rồi tới chỉ thị của công ty); nhịp, khoảng cách giữa hai bài và khung giờ nằm trong chỉ thị cho AI, không viết cứng trong mã |
| Trần số bài/ngày | **Không đặt**. Chỉ còn giới hạn của Upload-Post và từng mạng (§12) |
| TikTok | Đăng trực tiếp (`DIRECT_POST`), không gửi nháp; không thêm ô để tài năng chọn phạm vi công khai từng bài |
| Đăng lại bài lỗi | Không tự đăng lại. Khi người dùng ra lệnh: chỉ đăng lại **mạng lỗi**, giờ mới do AI chọn ở khung kế tiếp (§10.3) |
| Hủy lịch | Quản lý hủy ở màn quản trị (M-09); **tài năng cũng hủy được ở T-16** tới trước giờ đăng ([QA] No.95, 106). Hệ thống hủy cả bên Upload-Post. Bài bị hủy quay về 投稿案 (bản nháp), không tự hẹn lại; muốn đăng thì tài năng 採用 lại. Bài của đăng tự động bị hủy chỉ bỏ lượt đó, ảnh vẫn dùng được cho ngày khác ([QA] No.61, 134). Tài năng không chọn hay đổi giờ đăng ([QA] No.106) |
| Dừng đăng tự động | Công tắc từng tài năng; dừng thì hủy cả lịch đã hẹn; mở lại không khôi phục bài đã hủy. Không có nút hủy toàn bộ lịch |
| Dừng hệ thống (bảo trì, sự cố) | Không có nút dừng toàn bộ đăng tự động; khi cần thì dừng chính hệ thống ([QA] No.77). Phải hủy cả lịch đã gửi Upload-Post trước: tắt hệ thống không tự hủy lịch ở Upload-Post (§10.2) |
| Chờ thanh toán (支払い待ち) | Tháng đầu dùng bình thường. Sau đó dừng AIコーチ, tạo video và **đặt lịch mới**; lịch **đã gửi vẫn đăng** ([QA] No.151, Close 08/12 theo 0.6版 11-7) |
| Tài khoản văn phòng (事務所アカウント) | Khoảng 8 tài khoản, mỗi tài khoản một hồ sơ Upload-Post. Không có chuyển tài khoản trong PWA; bài được tạo và đặt lịch qua M-17「AIと会話」, có ảnh và giờ đăng ([QA] No.152). Gửi Upload-Post qua cùng đường `publishing.submit`, không qua duyệt |
| Mất kết nối | Báo tài năng và quản lý, mỗi lần mất một lần |
| Số liệu | Lấy mỗi ngày một lần; lỗi thì lấy lại ở lần sau |
| Nhãn nội dung AI | Video do AI tạo phải gắn nhãn theo từng mạng |
| 退会 (rút khỏi hệ thống) | Hủy lịch, ngừng tính phí; không quay lại 利用中; dữ liệu tự xóa sau 6 tháng |
| Sự cố dịch vụ ngoài | Chỉ tắt chức năng liên quan, báo bài lỗi |

### 1.1. Ngoài phạm vi

Không làm:
- OAuth trực tiếp với từng mạng;
- tự đăng lại bài lỗi, tự xóa bài đã đăng;
- trả lời tin nhắn hay bình luận tự động, quảng cáo, nhạc thịnh hành;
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
| Adapter | `src/infra/upload-post/` (`client.ts`, `form.ts`, `webhook.ts`) | Gọi HTTP, phân loại lỗi, kiểm chữ ký. Không biết gì về nghiệp vụ |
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
UPLOAD_POST_SETTINGS_BASE_URL=https://app.upload-post.com   # cấu hình webhook tài khoản dùng host này
UPLOAD_POST_API_KEY=                 # bí mật
UPLOAD_POST_WEBHOOK_SECRETS=         # bí mật; "mới,cũ" trong lúc xoay, xong thì bỏ cũ
UPLOAD_POST_PROFILE_PREFIX=dev       # dev | stg | prod: tách hồ sơ giữa môi trường trên cùng tài khoản
UPLOAD_POST_TIMEOUT_MS=15000         # lệnh điều khiển; upload tư liệu dùng hạn riêng theo dung lượng
UPLOAD_POST_CONNECT_RETURN_URL=https://app.<tên miền>/sns/return   # trang FE trên Vercel, trong phạm vi PWA
UPLOAD_POST_PUBLISHING_ENABLED=false # công tắc kỹ thuật; tắt thì không gửi lịch mới (khác công tắc nghiệp vụ 7-5)
```

- URL webhook đăng ký ở Upload-Post: `https://api.<tên miền>/api/v1/webhooks/upload-post` (qua nginx trên VPS).
- Không để môi trường xem trước (Preview của Vercel, staging) dùng API key production hay nhận webhook production.
- Gói Upload-Post phải từ **Basic** trở lên: gói Free bị 403 với TikTok.

---

## 4. Cơ sở dữ liệu

### 4.1. Bảng đã có (**đang chặn ghi**)

| Bảng | Dùng cho | Ghi chú |
|---|---|---|
| `posts` | Bài, 6 trạng thái nghiệp vụ theo hình 5-1: `draft`, `awaiting_approval`, `scheduled`, `published`, `failed`, `cancelled`; `cancel_reason` ∈ `manager_cancelled`, `approval_expired`, `auto_posting_paused`, `talent_ended` | Runtime chỉ ghi được `draft`. `chk_posts_adopted` buộc bài đã hẹn phải có `adopted_at`, nên **trái với 自動投稿**: sửa theo P-12 |
| `social_accounts` | Một hàng mỗi mạng mỗi tài năng; `status` ∈ `connected`, `disconnected` | |
| `post_deliveries` | Một hàng mỗi bài mỗi mạng; `provider_state` ∈ `not_submitted`, `submitted`, `submit_failed`, `cancel_requested`, `cancelled`, `cancel_failed`, `published`, `publish_failed`; `provider_job_ref`, `external_post_ref`, `failure_reason`, `published_at` | `UNIQUE (post_id, platform)`: đăng lại mạng lỗi phải thêm `generation` (UP-D3) |
| `post_metric_snapshots`, `follower_snapshots` | Số liệu bài, số người theo dõi theo ngày (giờ Nhật) | `metrics` giữ nguyên tên chỉ số gốc |
| `app_private.domain_operations`, `app_private.outbox_events` | Lệnh nghiệp vụ và sự kiện cho worker (lease, số lần thử, `unknown`) | Danh sách `kind` / `event_type` cho phép nằm trong CHECK; phải thêm loại mới (UP-D5) |

Bật ghi các bảng trên là một migration riêng (`database-design/07`). Không tắt trigger chặn ghi để thử.

### 4.2. Bổ sung cần migration (đưa vào `database-design/04` thành P-xx khi làm)

| Mã | Nội dung | Lý do |
|---|---|---|
| UP-D1 | `talents.upload_post_profile` (text, UNIQUE, NULL khi chưa đăng ký) + `upload_post_profile_state` (`pending`, `active`, `deleting`, `deleted`) | Tên hồ sơ cố định, không suy từ email hay tên: `<prefix>_t_<uuid không gạch>`. Mất phản hồi khi tạo thì đọc lại đúng tên đó |
| UP-D2 | `social_accounts`: thêm `status = 'reauth_required'`, `external_account_id` (ID của mạng, chuỗi), `handle`, `restricted_until`, `restriction_reason`, `last_verified_at`, `version` | Phân biệt mất kết nối với bị tạm dừng; nhận ra khi kết nối lại ra **tài khoản khác** |
| UP-D3 | `post_deliveries`: thêm `generation` (đổi UNIQUE thành `(post_id, platform, generation)`), `request_id`, `idempotency_key` UNIQUE, `payload_hash`, `first_sent_at`, `outcome_unknown_since`, `skip_reason`, `version`; trạng thái `outcome_unknown`, `skipped` | Ghi ý định **trước** HTTP; timeout không sinh khóa mới; đăng lại mạng lỗi là một lần đăng mới có người ra lệnh |
| UP-D4 | `app_private.upload_post_webhook_inbox` (`delivery_id` UNIQUE, `redelivery_of`, `event`, `body_hash`, `body` mã hóa hoặc đã lược, `state` ∈ `pending`, `processed`, `unmatched`, `quarantined`, `received_at`) | Ghi bền trước khi trả 200; sự kiện đến trước khi lưu xong mã lịch thì thử ghép lại sau |
| UP-D5 | `domain_operations.kind` thêm `social.provision`, `publishing.submit`, `publishing.cancel`, `publishing.stop`, `publishing.reconcile`, `metrics.collect`; `outbox_events.event_type` thêm tương ứng và `publishing.webhook` | Dùng lại hàng đợi đã có, không thêm hệ thống hàng đợi thứ hai |
| UP-D6 | Công tắc đăng của từng tài năng (`stopped`, `epoch`, người đổi, lúc đổi) trong `talents`; `epoch` tăng mỗi lần đổi | Worker kiểm trước khi gửi và sau khi Upload-Post nhận; epoch đổi thì hủy bù |

Ánh xạ trạng thái bài từ các delivery:
- `scheduled`: còn ít nhất một delivery đang chờ;
- `published`: mọi delivery không bị bỏ qua đều `published`;
- `failed`: có delivery `publish_failed` và không còn delivery chờ.

UI luôn hiện kết quả **từng mạng** (màn lịch đăng của tài năng và của quản lý), không chỉ trạng thái gộp.

---

## 5. Adapter Upload-Post

Tất cả request: `Authorization: Apikey <API key>`, host cố định trong cấu hình, không theo chuyển hướng (`redirect: 'manual'`), có hạn chờ.

```ts
// infra/upload-post/client.ts: chỉ BE và worker gọi. Không log API key, URL có chữ ký, chú thích.
import { AppError } from '../../core/errors.ts'

export type Platform = 'instagram' | 'tiktok' | 'youtube'
export const PLATFORMS: readonly Platform[] = ['instagram', 'tiktok', 'youtube']
export type UploadPostConfig = { apiBase: string; settingsBase: string; apiKey: string; timeoutMs: number }

// kind quyết định bước tiếp theo; worker đọc kind, không đọc message của nhà cung cấp.
export type FailureKind =
  | 'outcome_unknown' // lệnh ghi có thể đã được nhận: đối soát, KHÔNG gửi lại bằng khóa mới
  | 'rate_limited'    // chờ tới retryAfterSeconds
  | 'quota'           // hết hạn mức gói / số bài 24 giờ / số lịch chờ: không thử lại vòng ngắn
  | 'auth'            // API key sai: mở cầu dao, không thử lại (10 lần sai liên tiếp bị chặn IP)
  | 'plan'            // 403: vượt số profile, TikTok trên gói Free, ghế bị khóa
  | 'invalid' | 'not_found' | 'conflict' | 'unavailable'

export class UploadPostError extends AppError {
  readonly kind: FailureKind
  readonly providerCode: string | null
  readonly retryAfterSeconds: number | null
  constructor(kind: FailureKind, providerCode: string | null = null, retryAfterSeconds: number | null = null) {
    super(`UPLOAD_POST_${kind.toUpperCase()}`, kind === 'invalid' ? 422 : kind === 'not_found' ? 404 : kind === 'conflict' ? 409 : 503)
    this.kind = kind
    this.providerCode = providerCode
    this.retryAfterSeconds = retryAfterSeconds
  }
}

type Body = Record<string, unknown>
const text = (v: unknown) => (typeof v === 'string' ? v : null)

// Trạng thái HTTP + thân lỗi → FailureKind. write=true với POST/DELETE/PATCH.
export function classify(status: number, body: Body, headers: Headers, write: boolean): UploadPostError {
  const code = text(body.error_code) ?? text(body.code)
  if (status === 401) return new UploadPostError('auth', code)
  if (status === 403) return new UploadPostError('plan', code)
  if (status === 404) return new UploadPostError('not_found', code)
  if (status === 409) return new UploadPostError('conflict', code) // IDEMPOTENCY_KEY_IN_USE: đợi rồi đối soát cùng khóa
  if (status === 429) {
    const message = text(body.message) ?? ''
    if (code === 'SCHEDULED_POSTS_LIMIT' || Array.isArray(body.violations) || /monthly limit/i.test(message)) return new UploadPostError('quota', code)
    const reset = Number(headers.get('X-RateLimit-Reset'))
    const wait = Number.isFinite(reset) && reset > 0 ? Math.max(5, Math.ceil(reset - Date.now() / 1000)) : 60
    return new UploadPostError('rate_limited', code, wait)
  }
  if (status === 400 || status === 422) return new UploadPostError('invalid', code)
  return new UploadPostError(write ? 'outcome_unknown' : 'unavailable', code)
}

type CallOptions = { json?: unknown; form?: FormData; query?: Record<string, string>; idempotencyKey?: string; base?: 'api' | 'settings' }

export class UploadPostClient {
  private readonly cfg: UploadPostConfig
  private readonly http: typeof fetch
  constructor(cfg: UploadPostConfig, http: typeof fetch = fetch) { this.cfg = cfg; this.http = http }

  // path cố định trong mã (ví dụ '/api/upload'); id do người dùng gửi phải qua encodeURIComponent.
  async call<T extends Body>(method: 'GET' | 'POST' | 'DELETE' | 'PATCH', path: string, o: CallOptions = {}): Promise<T> {
    if (!path.startsWith('/api/')) throw new Error('UPLOAD_POST_PATH_INVALID')
    const url = new URL(path, o.base === 'settings' ? this.cfg.settingsBase : this.cfg.apiBase)
    for (const [k, v] of Object.entries(o.query ?? {})) url.searchParams.set(k, v)
    const headers: Record<string, string> = { Authorization: `Apikey ${this.cfg.apiKey}`, Accept: 'application/json' }
    if (o.idempotencyKey) headers['Idempotency-Key'] = o.idempotencyKey
    let body: BodyInit | undefined
    if (o.form) body = o.form // để fetch tự đặt Content-Type kèm boundary
    else if (o.json !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(o.json) }
    const write = method !== 'GET'
    let res: Response
    try {
      // redirect 'manual': không mang Authorization sang host khác
      res = await this.http(url, { method, headers, body, redirect: 'manual', signal: AbortSignal.timeout(this.cfg.timeoutMs) })
    } catch {
      throw new UploadPostError(write ? 'outcome_unknown' : 'unavailable', 'NETWORK')
    }
    const parsed = (await res.json().catch(() => ({}))) as Body
    if (res.status >= 300 && res.status < 400) throw new UploadPostError('unavailable', 'REDIRECT')
    if (!res.ok) throw classify(res.status, parsed, res.headers, write)
    return parsed as T
  }

  // Connect API: URL đăng nhập mạng xã hội, hạn 900 giây, state dùng một lần.
  async startConnect(profile: string, platform: Platform, redirectUrl: string) {
    const r = await this.call('POST', `/api/uploadposts/oauth/${platform}/start`, { json: { profile, redirect_url: redirectUrl } })
    const authorizeUrl = text(r.authorize_url)
    if (!authorizeUrl?.startsWith('https://')) throw new UploadPostError('unavailable', 'BAD_RESPONSE')
    return { authorizeUrl, expiresInSeconds: typeof r.expires_in === 'number' ? r.expires_in : 900 }
  }

  async cancelSchedule(jobId: string) {
    await this.call('DELETE', `/api/uploadposts/schedule/${encodeURIComponent(jobId)}`)
  }
}
```

Endpoint dùng trong hệ thống (host `api.upload-post.com` trừ khi ghi khác):

| Việc | Method, đường dẫn | Ghi chú |
|---|---|---|
| Tạo / đọc / liệt kê / xóa hồ sơ | `POST` / `GET /{username}` / `GET` / `DELETE` `/api/uploadposts/users` | 403 khi vượt số hồ sơ của gói |
| Bắt đầu kết nối | `POST /api/uploadposts/oauth/{platform}/start` | body `profile`, `redirect_url` |
| Ngắt một mạng | `DELETE /api/uploadposts/users/social` | Chỉ khi tài khoản không còn lịch (§1) |
| Quyền đăng của TikTok | `GET /api/uploadposts/tiktok/settings` (tham số `profile`) | Đọc mức riêng tư cho phép trước khi gửi |
| Gửi video / ảnh | `POST /api/upload` / `POST /api/upload_photos` (multipart) | §7.2 |
| Trạng thái, lịch sử | `GET /api/uploadposts/status` (`request_id` hoặc `job_id`), `GET /api/uploadposts/history` | Đối soát |
| Lịch: danh sách, một lịch, hủy | `GET /api/uploadposts/schedule`, `GET` / `DELETE /api/uploadposts/schedule/{job_id}` | Không dùng `PATCH` |
| Đăng lại mạng lỗi | `POST /api/uploadposts/posts/retry` | Chỉ đăng lại mạng lỗi, dùng lại tư liệu cũ; chỉ gọi khi có lệnh đăng lại (§10.3) |
| Webhook | `GET/POST/DELETE https://app.upload-post.com/api/uploadposts/users/notifications`; `/api/uploadposts/users/profile-webhook`; nhật ký `/api/uploadposts/webhooks/deliveries` (giữ 7 ngày), gửi lại `…/{id}/redeliver`; xoay bí mật `POST /api/uploadposts/users/webhook-secret` | Thao tác vận hành, không mở ra FE |
| Số liệu | `GET /api/analytics/{profile_username}`, `GET /api/uploadposts/post-analytics/{request_id}`, `GET /api/uploadposts/audience`, `GET /api/uploadposts/best-times`, `GET /api/uploadposts/me` | §11 |

---

## 6. Kết nối mạng xã hội (SCD 8-2)

### 6.1. Đăng ký hồ sơ

Khi tài năng sang 利用中 (hoặc khi tạo tài khoản công ty), giao dịch đổi trạng thái ghi thêm lệnh `social.provision`. Worker:
1. Nếu `upload_post_profile_state = active` thì xong.
2. Ghi tên hồ sơ cố định (UP-D1) với `pending`, commit.
3. `POST /api/uploadposts/users`. Kết quả:
   - 2xx: đọc lại hồ sơ để xác nhận;
   - lỗi mạng hoặc 5xx: đọc lại hồ sơ cùng tên;
   - 409: chỉ nhận nếu đúng tên của hệ thống;
   - 403: sự cố gói, báo vận hành;
   - 401: cầu dao tích hợp.
4. Đánh dấu `active`. Không tự tạo tên khác để tránh lỗi; không tự xóa hồ sơ trùng.

Trong lúc chưa `active`, nút SNSをつなぐ (kết nối mạng xã hội) ở màn kết nối của tài năng tạm khóa, ghi "đang chuẩn bị".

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
  A->>A: Kiểm phiên, tài năng 利用中, hồ sơ active, mạng hợp lệ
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
| Instagram tài khoản cá nhân | Hiện hướng dẫn chuyển sang doanh nghiệp hoặc nhà sáng tạo; giữ chưa kết nối |
| YouTube nhiều kênh | Lưu kênh thật đọc được từ hồ sơ; POC phải thử tài khoản có nhiều kênh |
| Chỉ nối 1–2 mạng | Vẫn dùng được, chỉ đăng lên mạng đã nối |

---

## 7. Gửi lịch đăng (SCD 8-3)

### 7.1. Điều kiện gửi

Lệnh `publishing.submit` được ghi khi:
- 要確認: tài năng chấp nhận bài (4-3), hoặc quản lý duyệt **mạng đó** của bài (7-7, [QA] No.162);
- 自動投稿: hệ thống soạn xong bài của khoảng (P-12);
- tài khoản văn phòng: quản lý bấm đặt lịch ở M-17 ([QA] No.152);
- duyệt sau khi hết hạn ([QA] No.103): lệnh mang `publishNow = true`.

Worker gửi **một delivery** khi đủ cả các điều kiện dưới, kiểm ngay trước HTTP:
- tài năng 利用中 và chưa quá tháng đầu của 支払い待ち (lệnh **mới**; delivery đã `submitted` thì không hủy vì chờ thanh toán, [QA] No.151); công tắc đăng của tài năng đang bật (đọc `epoch`);
- mạng nằm trong `posts.destinations`; nếu bài cần duyệt thì mạng đó đã được duyệt;
- bài đúng `version` đã chấp nhận hoặc đã duyệt, không dính từ cấm (4-4);
- tư liệu sẵn sàng, đúng loại cho mạng (bài ảnh không gửi YouTube);
- mạng đã `connected`, chưa bị tạm dừng (`restricted_until` đã qua), tài khoản trùng tài khoản lúc lập delivery;
- giờ đăng ở tương lai và không quá 365 ngày (trừ `publishNow`).

Thiếu một điều kiện thì không gửi, ghi lý do, báo theo 8-5. **Giờ đăng đã qua thì không bỏ `scheduled_date` để thành "đăng ngay"**; ngoại lệ duy nhất là delivery được duyệt sau khi hết hạn (`publishNow`), gửi không có `scheduled_date`.

### 7.2. Trường gửi đi

| Trường | Giá trị |
|---|---|
| `user` | Tên hồ sơ Upload-Post (UP-D1), không phải tên tài khoản mạng xã hội |
| `platform[]` | Đúng một mạng |
| `video` / `photos[]` | Tệp từ tư liệu đã kiểm (§7.4); không nhận URL do trình duyệt gửi |
| `title` | Instagram, TikTok: chú thích + hashtag (Upload-Post bỏ qua `description` ở hai mạng này). YouTube: tiêu đề ≤ 100 ký tự |
| `description` | YouTube: chú thích |
| `scheduled_date` | ISO-8601 UTC có `Z`; không gửi `timezone` để khỏi hiểu hai lần. Không gửi khi `publishNow` (duyệt sau hết hạn) |
| `async_upload` | `true` (upload đồng bộ hết hạn sau 59 giây) |
| `request_id`, `external_id` | Tự đặt và lưu **trước** HTTP; `external_id` ≤ 255 ký tự, chỉ để tương quan |
| Header `Idempotency-Key` | Cố định cho delivery (UP-D3); hiệu lực 24 giờ ở Upload-Post |
| `privacy_level` (TikTok) | Luôn gửi rõ, lấy trong các mức tài khoản cho phép (đọc settings); mức không có thì lỗi `tiktok_privacy_unavailable` |
| Nhãn AI | §7.3 |

Bài ảnh: trường chú thích của `/api/upload_photos` cho từng mạng phải kiểm lại trong POC (UP-K04).

```ts
// infra/upload-post/form.ts: một submission = một mạng. Đầu vào lấy từ DB (bản đã chấp nhận), không từ request.
import type { Platform } from './client.ts'

export type Submission = {
  idempotencyKey: string   // = id submission, gửi lại đúng khóa này khi đối soát cho phép
  requestId: string        // tự đặt trước HTTP, để đối soát qua /status và /history
  externalId: string       // nhãn tương quan (≤ 255 ký tự), không chống trùng
  profileUsername: string  // hồ sơ Upload-Post của tài năng, không phải tên tài khoản mạng xã hội
  platform: Platform
  kind: 'video' | 'photo'
  caption: string          // chú thích + hashtag, dùng chung cho các mạng
  youtubeTitle?: string    // bắt buộc với YouTube, ≤ 100 ký tự
  scheduledAt: Date
  publishNow?: boolean     // chỉ khi duyệt sau 「期限切れ」 ([QA] No.103): gửi không có scheduled_date
  aiGenerated: boolean     // lấy từ nguồn gốc tư liệu (5-5), không suy ra từ chú thích do AI viết
  tiktokPrivacy?: 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS' | 'FOLLOWER_OF_CREATOR' | 'SELF_ONLY'
  files: { name: string; blob: Blob }[]
}

export const endpointFor = (s: Submission) => (s.kind === 'video' ? '/api/upload' : '/api/upload_photos')

export function buildUploadForm(s: Submission, now = new Date()): FormData {
  if (!s.publishNow && s.scheduledAt.getTime() <= now.getTime()) throw new Error('SCHEDULE_TIME_PASSED') // không bỏ giờ để thành "đăng ngay"
  if (s.kind === 'photo' && s.platform === 'youtube') throw new Error('PLATFORM_NOT_APPLICABLE')
  if (s.files.length === 0 || (s.kind === 'video' && s.files.length !== 1)) throw new Error('MEDIA_NOT_READY')
  const f = new FormData()
  f.set('user', s.profileUsername)
  f.append('platform[]', s.platform)
  for (const file of s.files) f.append(s.kind === 'video' ? 'video' : 'photos[]', file.blob, file.name)
  if (s.platform === 'youtube') {
    if (!s.youtubeTitle || [...s.youtubeTitle].length > 100) throw new Error('PLATFORM_INPUT_INVALID')
    f.set('title', s.youtubeTitle)
    f.set('description', s.caption)
  } else {
    f.set('title', s.caption) // Instagram, TikTok: chú thích nằm ở title; description bị bỏ qua
  }
  if (!s.publishNow) f.set('scheduled_date', s.scheduledAt.toISOString()) // UTC có Z; không gửi timezone để khỏi hiểu hai lần
  f.set('async_upload', 'true')
  f.set('request_id', s.requestId)
  f.set('external_id', s.externalId)
  if (s.platform === 'tiktok') {
    if (!s.tiktokPrivacy) throw new Error('PLATFORM_INPUT_INVALID') // luôn gửi rõ, lấy từ mức tài khoản cho phép
    f.set('privacy_level', s.tiktokPrivacy)
  }
  if (s.aiGenerated) f.set(s.platform === 'youtube' ? 'containsSyntheticMedia' : s.platform === 'tiktok' ? 'is_aigc' : 'is_ai_generated', 'true')
  return f
}
```

Gọi: `client.call('POST', endpointFor(s), { form: buildUploadForm(s), idempotencyKey: s.idempotencyKey })`.

### 7.3. Nhãn nội dung AI (SCD 5-5)

| Mạng | Trường | Lưu ý |
|---|---|---|
| TikTok | `is_aigc` (tên khác `tiktok_is_ai_generated`) | Áp dụng khi đăng thẳng (`post_mode=DIRECT_POST`, mặc định) |
| Instagram | `is_ai_generated` | Hiện nhãn "AI info"; **không gỡ được sau khi đăng** |
| YouTube | `containsSyntheticMedia` (hoặc `is_ai_generated`) | — |

Nhãn lấy từ nguồn gốc tư liệu (video do fal.ai tạo), không suy ra từ việc chú thích do AI viết. Không bỏ nhãn để chữa lỗi đăng.

### 7.4. Tư liệu

- Worker đọc tệp từ Supabase Storage (bucket private, nơi lưu lâu dài của ảnh/video). Tệp không còn thì không gửi, báo lỗi tư liệu. Gửi dạng luồng (stream), không đọc cả video vào RAM.
- Nếu dùng signed URL của Supabase thay cho tệp thì URL phải còn hạn tới khi Upload-Post tải xong. Upload-Post chép tư liệu lúc nhận hay lúc tới giờ đăng: kiểm trong POC (UP-K03).
- Trước khi gửi:
  - ảnh HEIC đổi sang JPEG;
  - ảnh > 8 MB nén xuống (giới hạn của Instagram);
  - video chuẩn hóa MP4 H.264 + AAC, `yuv420p`, `+faststart` để Upload-Post khỏi chuyển mã lâu;
  - không tự cắt ảnh hay thêm viền: Upload-Post tự làm và ghi vào trường `changes`.
- Giới hạn tải lên phía ứng dụng (video 3 giây – 3 phút, ≤ 300 MB) theo SCD 6-3. Giới hạn chữ: SCD 4-1.

### 7.5. Thuật toán gửi

```text
nhận outbox 'publishing.submit' bằng lease
đọc delivery; nếu đã có provider_job_ref hoặc đang outcome_unknown → chuyển sang đối soát, KHÔNG POST mới
kiểm lại §7.1 (đọc epoch); thiếu điều kiện → kết thúc với lý do
ghi first_sent_at, request_id, idempotency_key, payload_hash (giao dịch riêng, commit)
POST /api/upload hoặc /api/upload_photos (ngoài giao dịch)
  202 + job_id        → provider_state = submitted, lưu provider_job_ref
  outcome_unknown     → provider_state = outcome_unknown, lên lịch đối soát
  invalid / plan      → submit_failed + failure_reason, báo 8-5
  quota / rate_limited→ chưa gửi được; giữ việc tới mốc chờ, không đổi khóa
đọc lại epoch; nếu đã dừng trong lúc gửi → ghi 'publishing.cancel' bù ngay
```

Khi Upload-Post đã nhận lịch, việc của worker xong. Worker không ngồi chờ tới giờ đăng.

---

## 8. Kết quả và đối soát

### 8.1. Webhook

Đăng ký đúng bốn sự kiện: `upload_completed`, `social_account_connected`, `social_account_disconnected`, `social_account_reauth_required`. Không bật sự kiện khác (tin nhắn, bình luận, duyệt bài của Upload-Post).

Đặc điểm của webhook Upload-Post:
- Chữ ký nằm ở `X-Upload-Post-Signature: sha256=<hex>`: HMAC-SHA256 của chuỗi `<X-Upload-Post-Timestamp>.<thân thô>`.
- Bỏ các request có timestamp lệch quá 5 phút.
- Mã lần gửi `X-Upload-Post-Delivery` giữ nguyên qua các lần gửi lại.
- Gửi **ít nhất một lần**, thứ tự không bảo đảm.
- Thử lại khi gặp 5xx, 408, 429 hoặc quá hạn chờ (tối đa 6 lần, khoảng 8,5 giờ). 4xx khác thì không thử lại; 3xx coi như đã nhận.
- Gửi lại thủ công tạo mã lần gửi mới, kèm `X-Upload-Post-Redelivery-Of`.

```ts
// infra/upload-post/webhook.ts: kiểm chữ ký webhook.
// X-Upload-Post-Signature: sha256=<hex HMAC-SHA256 của "<timestamp>.<thân thô>">, X-Upload-Post-Timestamp: giây Unix.
import { createHmac, timingSafeEqual } from 'node:crypto'

export type SignatureCheck = { ok: true } | { ok: false; reason: 'missing' | 'stale' | 'bad_signature' }

// secrets: bí mật hiện hành, cộng bí mật cũ trong lúc xoay (nhận cả hai, rồi bỏ cũ).
export function verifySignature(raw: Uint8Array, signature: string | undefined, timestamp: string | undefined,
  secrets: readonly string[], nowSeconds = Math.floor(Date.now() / 1000), windowSeconds = 300): SignatureCheck {
  if (!signature?.startsWith('sha256=') || !timestamp || !/^\d{1,12}$/.test(timestamp)) return { ok: false, reason: 'missing' }
  if (Math.abs(nowSeconds - Number(timestamp)) > windowSeconds) return { ok: false, reason: 'stale' }
  const given = Buffer.from(signature.slice('sha256='.length), 'hex')
  for (const secret of secrets) {
    const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(raw).digest()
    if (given.length === expected.length && timingSafeEqual(given, expected)) return { ok: true }
  }
  return { ok: false, reason: 'bad_signature' }
}
```

```ts
// modules/publishing/webhook-routes.ts: chỉ kiểm chữ ký, ghi hộp thư + outbox trong một giao dịch, trả 200.
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { verifySignature } from '../../infra/upload-post/webhook.ts'

export type WebhookDeps = {
  secrets: () => readonly string[]
  // INSERT ... ON CONFLICT (delivery_id) DO NOTHING + outbox 'publishing.webhook' cùng giao dịch.
  // Trả 'conflict' khi cùng delivery_id mà thân khác (sự cố, không ghi đè).
  record: (e: { deliveryId: string; redeliveryOf: string | null; event: string; raw: Uint8Array }) => Promise<'stored' | 'duplicate' | 'conflict'>
}

export function uploadPostWebhook(deps: WebhookDeps) {
  return new Hono().post('/api/v1/webhooks/upload-post', bodyLimit({ maxSize: 256 * 1024 }), async c => {
    const raw = new Uint8Array(await c.req.arrayBuffer()) // thân thô: không parse JSON trước khi kiểm chữ ký
    const check = verifySignature(raw, c.req.header('X-Upload-Post-Signature'), c.req.header('X-Upload-Post-Timestamp'), deps.secrets())
    // 4xx: Upload-Post không gửi lại. Mất sự kiện do lỗi chữ ký thì gửi lại thủ công từ nhật ký (giữ 7 ngày).
    if (!check.ok) return c.json({ error: { code: 'WEBHOOK_SIGNATURE_INVALID' } }, 401)
    const deliveryId = c.req.header('X-Upload-Post-Delivery')
    const event = c.req.header('X-Upload-Post-Event')
    if (!deliveryId || !event) return c.json({ error: { code: 'WEBHOOK_HEADERS_MISSING' } }, 400)
    // Lỗi DB ném ra → 5xx → Upload-Post gửi lại (tối đa 6 lần trong khoảng 8,5 giờ).
    const r = await deps.record({ deliveryId, redeliveryOf: c.req.header('X-Upload-Post-Redelivery-Of') ?? null, event, raw })
    if (r === 'conflict') return c.json({ error: { code: 'WEBHOOK_DELIVERY_CONFLICT' } }, 409)
    return c.json({ ok: true })
  })
}
```

Route webhook không qua `requireOrigin` (không có `Origin` của FE); xác thực bằng chữ ký. nginx phải chuyển nguyên thân request, không nén lại hay đổi header.

Worker xử lý hộp thư (`publishing.webhook`):
- ghép bằng `request_id`, `job_id`, `external_id`, `profile_username` + `platform`; chưa ghép được thì `unmatched`, thử lại sau (sự kiện có thể đến trước khi lưu xong mã lịch);
- áp trạng thái theo §8.2 bằng `version`. Bài đã `published` không lùi về lỗi vì sự kiện cũ;
- gửi lại cùng sự kiện (mã lần gửi mới) không tạo thông báo lần hai: chống trùng theo delivery + mạng + kết quả.

### 8.2. Ánh xạ kết quả

| Quan sát | `post_deliveries.provider_state` |
|---|---|
| Gửi lịch trả 202 + `job_id` | `submitted` (chưa phải đã đăng) |
| `upload_completed`, `result.success = true` | `published`, lưu `result.url`, mã bài, `published_at` |
| `upload_completed`, `result.success = false` | `publish_failed` + lý do đã phân loại (§9); báo 8-5 |
| HTTP 200 tổng thể | Chỉ là request được xử lý; xem kết quả **từng mạng** |
| `pending`, `queued`, `processing` | Chưa xong; hỏi lại sau |
| Mất phản hồi, quá hạn chờ | `outcome_unknown` (UP-D3); đối soát §8.3 |
| TikTok trả mã tạm (`publish_id`) | Chưa phải mã bài công khai; mã thật có thể về muộn mà không có webhook mới, nên đối soát tiếp |

### 8.3. Đối soát khi không rõ

1. Có `job_id` thì hỏi `status` theo `job_id`, không thì theo `request_id`.
2. Chưa thấy thì tìm trong `history` (lọc theo hồ sơ, `request_id`/`external_id`); bài tương lai thì liệt kê `schedule` có phân trang.
3. Thấy đúng một bản ghi thì gắn vào delivery. Thấy nhiều bản ghi là sự cố trùng: báo vận hành, không tự xóa bài đã đăng.
4. Một lần không thấy chưa chứng minh là chưa nhận. Hỏi giãn dần: chờ 5 giây, rồi 10 giây khi đang xử lý, bài hẹn giờ tới 60 giây; tối thiểu 5 giây vì kết quả có cache.
5. Chỉ gửi lại khi còn trong 24 giờ hiệu lực của khóa, cùng khóa và cùng nội dung. Hết 24 giờ mà vẫn không rõ thì chuyển xử lý tay; **không** tự gửi bằng khóa mới.

Webhook không tính vào hạn mức request, nên ưu tiên webhook; hỏi định kỳ chỉ để dự phòng. Không nhận kết quả sau giờ đăng 1 giờ thì hỏi Upload-Post; vẫn không rõ thì cảnh báo vận hành.

---

## 9. Bảng lỗi

Mã lỗi Upload-Post không trả thẳng ra giao diện. Lỗi phiên kết nối thường chỉ là chuỗi chữ, nên phân loại theo mẫu chuỗi đã kiểm trong POC (UP-K08).

| Tình huống | Hệ thống làm | Thử lại? |
|---|---|---|
| 401 API key | Mở cầu dao tích hợp, báo vận hành; không bắt tài năng kết nối lại | Không (10 lần sai liên tiếp → IP bị chặn 5 phút) |
| 403 gói / số hồ sơ / `TEAM_SEAT_SUSPENDED` | Sự cố gói; chặn đăng ký hồ sơ mới | Không |
| 400/422 dữ liệu sai | `submit_failed`, ghi trường lỗi; sửa adapter hoặc dữ liệu | Không |
| 429 tốc độ gọi | Chờ tới `X-RateLimit-Reset` (bộ giới hạn chung cho mọi worker) | Có, sau mốc |
| 429 kèm `violations` (`hard_cap`, vượt số bài 24 giờ của một mạng) | Lỗi đúng mạng đó, báo 8-5; không thử lại trong 24 giờ | Không |
| 429 `SCHEDULED_POSTS_LIMIT`, hết số upload trong tháng | Sự cố hạn mức, báo vận hành | Không |
| 409 `IDEMPOTENCY_KEY_IN_USE` | Đợi vài giây rồi đối soát **cùng khóa** | Đối soát |
| 5xx / quá hạn chờ khi gửi | `outcome_unknown`, đối soát | Chỉ cùng khóa |
| Mất phiên: "session has expired", "Token expired and refresh failed", "Error validating access token", "user changed their password", "User has not authorized application", `tiktok_reconnect_required` | `social_accounts` → `reauth_required` (UP-D2), báo 8-6 một lần | Không |
| Instagram `account_checkpoint_required` | Báo tài năng **mở Instagram** xác nhận cảnh báo bảo mật; kết nối lại không giúp | Không |
| Instagram `account_reauth_required` (`failure_stage: precheck`) | Tự hết khi Meta thôi báo; giữ kết nối, báo nhẹ | Không |
| Tài khoản bị mạng chặn: YouTube "account … is suspended", Instagram "restricted or inactive", TikTok `spam_risk_user_banned_from_posting` | Báo quản lý; gợi ý dừng đăng tự động của tài năng đó (7-5) | Không |
| `account_restricted` (Upload-Post tự tạm dừng; `restriction_reason`, `restricted_until`) | Lưu theo tài khoản mạng (UP-D2); không gửi cho mạng đó tới hết hạn, hai mạng kia vẫn đăng. **Không dùng kết nối lại để lách** | Sau `restricted_until` |
| TikTok `content_rejected` (`spam_risk`, `spam_risk_text`) | Không gửi lại nguyên bài; báo tài năng sửa chú thích qua AI (4-2) | Không |
| Lỗi tư liệu ("Invalid image aspect ratio", "rejected the media format", "could not be fetched", "too small") | `publish_failed`; sửa tư liệu trước | Không |
| Lỗi tạm phía mạng ("Temporary issue…", 503, "Fatal", "Rate limit reached") | Theo dõi; Upload-Post có thể đã tự thử lại | Không gửi thêm |
| Lỗi không nhận ra (quyền riêng tư, bản quyền, nội dung trùng…) | `publish_failed` với lý do "không rõ", đưa vào đối soát tay | Không |

`restriction_reason`:

| Lý do | Thời gian tạm dừng |
|---|---|
| Instagram `spam_restricted` | 24 giờ |
| Instagram `publish_limit` | 30 phút |
| YouTube `daily_upload_limit` | 2 giờ; Upload-Post tự thử lại bài đó, adapter không gửi thêm |
| YouTube `permission_denied` | 24 giờ |
| TikTok `spam_risk_user_banned_from_posting` | 7 ngày |
| TikTok `spam_risk_too_many_posts` | 1 giờ |

Mã lỗi ứng dụng ổn định cho FE: `UPLOAD_POST_NOT_CONFIGURED`, `PUBLISHING_STOPPED`, `APPROVAL_REQUIRED`, `POST_VERSION_CONFLICT`, `NO_ELIGIBLE_DESTINATION`, `MEDIA_NOT_READY`, `PLATFORM_INPUT_INVALID`, `SCHEDULE_TIME_PASSED`, `PUBLICATION_OUTCOME_UNKNOWN`, `SOCIAL_REAUTH_REQUIRED`, `SOCIAL_ACCOUNT_HAS_SCHEDULES`, `CONNECT_ATTEMPT_EXPIRED`, `UPLOAD_POST_UNAVAILABLE`. Thông báo do FE dịch, lấy chữ từ `lib/messages.ts`.

---

## 10. Hủy, dừng, đăng lại, rút khỏi hệ thống

### 10.1. Hủy một bài (SCD 7-2; quản lý ở M-09, tài năng ở T-16)

- Cùng một luồng cho quản lý và tài năng; nhật ký ghi ai hủy. Tài năng chỉ hủy được bài của mình, tới trước giờ đăng ([QA] No.95, 106).
- Sau khi hủy: bài quay về 投稿案, không tự hẹn lại; quản lý hủy thì báo tài năng ([QA] No.61, 134).
- Bài `awaiting_approval`, 「期限切れ」 hoặc chưa gửi: hủy ở hệ thống, không gọi Upload-Post.
- Bài đã gửi: `cancel_requested` → `DELETE /api/uploadposts/schedule/{job_id}` cho **từng delivery** → `cancelled`. Ghi nhật ký thao tác (C-03). `posts.cancel_reason = manager_cancelled` hoặc `talent_cancelled` (giá trị mới, thêm vào CHECK khi làm migration).
- Hủy sát giờ: DELETE trả 200 vẫn chưa chứng minh bài chưa đăng. Đối soát lại; nếu đã đăng thì giữ `published` và báo "hủy không kịp". Không gọi xóa bài đã đăng để che.
- DELETE trả 404: đối soát `status`/`history` (có thể đã chạy hoặc sai mã); không mặc định đã hủy.
- Lỗi hủy: `cancel_failed`, bài vẫn hiện "đã hẹn", cho thử lại.

### 10.2. Dừng đăng tự động của một tài năng (SCD 7-5)

1. Trong một giao dịch: đặt `stopped = true`, tăng `epoch` (UP-D6), tạo `domain_operations` `publishing.stop`, ghi nhật ký. Mọi lệnh gửi mới của tài năng đó bị từ chối (`PUBLISHING_STOPPED`) ngay sau khi commit.
2. Delivery chưa gửi: hủy ở hệ thống. Delivery `submitted` hoặc `outcome_unknown`: tạo lệnh hủy như §10.1.
3. Quét danh sách lịch ở Upload-Post theo hồ sơ để bắt lịch đã gửi mà mất phản hồi. Không xóa lịch không do hệ thống tạo.
4. Lệnh dừng chỉ xong khi mọi delivery có kết quả rõ; màn quản trị hiện số bài chưa hủy được.
5. Mở lại: chỉ mở cổng, **không** khôi phục bài đã hủy. `cancel_reason = auto_posting_paused`.

Trong lúc dừng, AIコーチ vẫn nhắn và tạo bản nháp.

**Dừng hệ thống** (bảo trì, sự cố): trước khi tắt worker, chạy `publishing.stop` cho mọi tài năng có lịch, chờ có kết quả hủy, rồi mới tắt. Tắt VPS mà chưa hủy thì Upload-Post vẫn đăng đúng giờ. Hủy nhiều tài năng không nguyên tử: không báo "đã dừng hết" khi còn lịch chưa hủy xong.

### 10.3. Đăng lại bài lỗi (SCD 8-5)

- Chỉ khi người dùng ra lệnh (tài năng hoặc quản lý). Không bao giờ tự động.
- Chỉ các mạng lỗi, một lần đăng mới với `generation` mới (UP-D3) và khóa chống trùng mới. Giờ mới do AI chọn ở khung đăng kế tiếp.
- Có hai cách:
  - (a) gửi lại như delivery mới;
  - (b) `POST /api/uploadposts/posts/retry`: chỉ đăng lại mạng lỗi, dùng lại tư liệu cũ.

  Chọn sau POC (UP-K07). Không dùng (b) khi delivery còn `outcome_unknown`.
- Upload-Post có kiểm nội dung gần giống trong 48 giờ trên cùng tài khoản và mạng, nhưng trang của họ (17/12) ghi kiểm này **đang tắt** và không từ chối bài. Không dựa vào nó; nếu sau này bị từ chối vì trùng thì báo cụ thể, không thử vòng.

### 10.4. Rút khỏi hệ thống (退会, SCD 7-3)

- Đổi sang 退会 → cùng luồng dừng từng tài năng (§10.2), `cancel_reason = talent_ended`.
- Xóa hồ sơ Upload-Post (`DELETE /api/uploadposts/users`) chỉ sau khi mọi lịch đã hủy xong, để thôi tính phí. Số liệu và bài trong DB xóa theo việc xóa sau 6 tháng (P-18), không xóa lúc ngừng.

---

## 11. Số liệu (SCD 8-7, 8-9, 3-10, 8-1)

- Lệnh `metrics.collect` một lần mỗi ngày cho mỗi tài năng, khóa `(tài năng, ngày giờ Nhật)`; chạy trước lượt đề xuất chủ đề buổi sáng. Lỗi một mạng không bỏ số của hai mạng kia; lần sau lấy lại.
- Ghi `follower_snapshots`, `post_metric_snapshots` (giữ nguyên tên chỉ số gốc). Thiếu số là `null` kèm lý do, **không phải 0**. Không coi `reach` = `views`.

| Số liệu | Nguồn |
|---|---|
| Người theo dõi Instagram, YouTube (YouTube là người đăng ký kênh) | `GET /api/analytics/{profile_username}` |
| Người theo dõi TikTok | **Không có** ở trang thống kê; lấy `followers_daily` của `GET /api/uploadposts/audience` (chỉ TikTok, tối đa 60 ngày, ngày cuối trước hôm nay) |
| Số liệu từng bài | `GET /api/uploadposts/post-analytics/{request_id}` (cache 5 phút) |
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
| Bài mỗi tài khoản mạng trong 24 giờ trượt | Instagram 50, TikTok 15 (tính chung mọi ứng dụng đăng qua API; thêm trần 6 bài/phút), YouTube 30. Chỉ bài thành công bị tính; bài hẹn giờ được kiểm lại lúc tới giờ | Đọc `violations` trả về, không viết cứng con số |
| Lịch chờ mỗi tài khoản Upload-Post | Basic 20.000, Professional 30.000, Advanced 40.000, Business 50.000 (chỉ tính bài hẹn xa hơn 15 phút). Mỗi lịch giữ trước 1 lượt upload cho mỗi mạng; hủy trước giờ thì trả lại lượt (gói trả phí: không giới hạn lượt) | `SCHEDULED_POSTS_LIMIT` → sự cố hạn mức |
| Nội dung trùng | Kiểm gần giống 48 giờ cùng hồ sơ, cùng mạng: **đang tắt**, không từ chối bài. Upload y hệt (cùng hồ sơ, mạng, mã băm nội dung) trong "một khoảng ngắn" trả lại request cũ. Gửi lại cùng `Idempotency-Key` trong 24 giờ nhận lại việc cũ **kể cả khi nội dung khác**; trùng khóa đang xử lý → 409 | Khóa gắn đúng một delivery, không dùng lại cho nội dung khác |
| Chữ | Instagram 2.200 ký tự, ≤ 30 hashtag, ≤ 20 lần gắn @; TikTok 2.200 đơn vị UTF-16; YouTube tiêu đề 100, mô tả 5.000 | Kiểm trước khi gửi; không tự cắt |
| Video | Instagram MP4/MOV ≤ 300 MB, 3 giây – 15 phút; TikTok 3 giây – 10 phút | §7.4 |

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
- Gửi Upload-Post một bài (hay một mạng của bài) đang chờ duyệt hoặc 「期限切れ」 chưa duyệt, dính từ cấm, ngoài `posts.destinations`, khi công tắc dừng của tài năng đang bật, hoặc lịch mới khi đã quá tháng đầu chờ thanh toán.
- Tự đăng lại bài lỗi; đổi `Idempotency-Key` để vượt chống trùng; gửi POST mới khi delivery đang `outcome_unknown`.
- Bỏ `scheduled_date` để "đăng ngay" khi giờ đã qua (trừ delivery được duyệt sau 「期限切れ」, §7.1).
- Đặt trần số bài/ngày trong mã.
- Lấy HTTP 200 tổng thể làm kết quả của cả ba mạng.
- Tin `connect_status` trên URL trả về mà không đọc lại hồ sơ.
- Parse JSON webhook trước khi kiểm chữ ký; trả 200 trước khi ghi bền hộp thư.
- Dùng kết nối lại để lách tạm dừng của Upload-Post hay của mạng.
- Gọi `PATCH` lịch, xóa bài đã đăng, xóa hồ sơ khi còn lịch chưa hủy xong; cho ngắt tài khoản mạng còn lịch.
- Tắt worker hoặc VPS để "dừng đăng" mà chưa hủy lịch ở Upload-Post.
- Tắt trigger chặn ghi để thử; chạy ca UP với tài khoản mạng xã hội thật của tài năng khi chưa được phép.

---

## 14. Thứ tự làm và tiêu chí xong

| Bước | Việc | Xong khi |
|---|---|---|
| 1 | POC với tài khoản thử (UP-K01〜K11, §15) | Có kết quả ghi theo CK §4, đã lược dữ liệu nhạy cảm |
| 2 | Migration UP-D1〜D6 + bật ghi bảng đăng bài | `npm run db:diff` sạch; test TH quyền và ràng buộc |
| 3 | `infra/upload-post` (client, form, webhook) + đồ giả | CK §2 qua với `fetch` giả |
| 4 | Hồ sơ + Connect API + màn kết nối | CK UP-I01〜I06 |
| 5 | Webhook + hộp thư + đối soát | CK UP-I07〜I11 |
| 6 | Lập delivery + gửi lịch (要確認 trước; tài khoản văn phòng qua M-17; 自動投稿 sau P-12); duyệt từng mạng, 「期限切れ」 và đăng ngay sau duyệt | CK UP-I12〜I17 |
| 7 | Hủy, dừng, 退会 | CK UP-I18〜I21 |
| 8 | Số liệu | CK UP-I22〜I24 |
| 9 | Đăng lại bài lỗi | CK UP-I25, UP-I26 |

Tiêu chí xong chung:
- không có bí mật ở FE, log, mã nguồn;
- gửi lặp hoặc worker sập giữa chừng không tạo bài thứ hai;
- bài chờ duyệt không có lịch ở Upload-Post; bài ảnh không gửi YouTube;
- kết quả độc lập từng mạng;
- dừng và hủy không báo xong trước khi có bằng chứng;
- số thiếu không thành 0.

---

## 15. Việc kiểm chứng với tài khoản thử

| Mã | Kiểm chứng | Dùng cho |
|---|---|---|
| UP-K01 | Kết nối cả ba mạng trên máy tính, PWA iPhone, Android; hủy, lỗi, đóng tab | §6 |
| UP-K02 | Instagram cá nhân; YouTube nhiều kênh; TikTok riêng tư/công khai; `account_moved` | §6.3 |
| UP-K03 | Lịch tương lai: Upload-Post chép tư liệu lúc nhận hay lúc đăng; signed URL hết hạn sau khi gửi | §7.4 |
| UP-K04 | Trường chú thích của bài ảnh cho Instagram và TikTok; bài nhiều ảnh | §7.2 |
| UP-K05 | Quá hạn chờ hoặc sập sau POST: `Idempotency-Key` + `request_id` có đủ đối soát không | §8.3 |
| UP-K06 | Hủy trước giờ và hủy sát giờ; hủy nhiều bài | §10 |
| UP-K07 | `posts/retry` so với gửi mới: mã mới, tư liệu, chống trùng 48 giờ | §10.3 |
| UP-K08 | Đủ bốn sự kiện webhook; chuỗi lỗi mất phiên thật của từng mạng | §8.1, §9 |
| UP-K09 | Số liệu từng mạng, `audience`, `best-times` với tài khoản thật | §11 |
| UP-K10 | Gói tối thiểu cho Connect API; hạn mức thật cho 100 hồ sơ | §12 |
| UP-K11 | Quy định giao diện đăng thẳng của TikTok (chọn quyền riêng tư, cho sửa chữ trước khi đăng, tài khoản do một nhóm quản lý): rủi ro hạn chế bài hoặc tài khoản khi đăng qua Upload-Post | §1, §7.2 |
