# Hướng dẫn tích hợp PWA và thông báo đẩy (Web Push)

PWA (ứng dụng web cài lên màn hình chính) là ứng dụng của tài năng. Tài liệu này hướng dẫn dựng: tệp mô tả ứng dụng (manifest), cài lên màn hình chính, service worker (tiến trình chạy nền của trình duyệt), trang mất mạng, cập nhật phiên bản, và thông báo đẩy từ BE tới máy. Ca kiểm thử ở [CA_KIEM_THU_VI.md](CA_KIEM_THU_VI.md). Đăng nhập và phiên ở [../supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md](../supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md) (viết tắt **HD-Auth**).

**Đọc trước:** [TECH_STACK_VA_CAU_TRUC_DU_AN.md](../TECH_STACK_VA_CAU_TRUC_DU_AN.md) (cấu trúc FE, các điểm khác của Next.js 16, CSP).

Đường dẫn mã tính từ gốc repo: FE là repo `ai-talent-os-fe`, BE là repo `ai-talent-os-be`.

---

## 1. Yêu cầu

| Mục | Nội dung |
|---|---|
| Hình thức | PWA, thêm vào màn hình chính, không qua kho ứng dụng |
| Thông báo | Tin trong ứng dụng + thông báo đẩy |
| iPhone | Thông báo đẩy cần iOS 16.4+ **và** đã thêm vào màn hình chính |
| Hướng dẫn lần đầu | Thêm vào màn hình chính → cho phép thông báo → thanh toán → kết nối mạng xã hội. Màn hướng dẫn cài (§3) làm độc lập, không phụ thuộc thanh toán và kết nối mạng xã hội; các bước đó nối vào khi có tính năng |
| Quyền thông báo | Cài ứng dụng **không** tự cấp quyền thông báo. iPhone và Chrome chỉ cho xin quyền ngay sau một lần chạm của người dùng (§6.2), nên tài năng luôn phải bấm nút cho phép một lần |
| Cơ chế đẩy | Web Push chuẩn + khóa VAPID (khóa định danh máy chủ gửi), thư viện `web-push`. Không dịch vụ ngoài, không phí, không cần tài khoản Apple Developer |
| Tên, logo, màu | Của ứng dụng アデッソ hiện có, khách gửi; đặt ở `lib/config.ts` và `public/icons/` |
| Đường dẫn | Màn của tài năng ở gốc (`app/(talent)/`: `/home`, `/coach`…); màn quản trị ở `/admin`. Service worker **không** xử lý `/admin/*` và `/api/*` |
| Màn mở đầu | `/home`. Đổi màn mở đầu được, không đổi `id` của manifest |
| Ngôn ngữ giao diện | Tiếng Nhật (`<html lang="ja">`, manifest `lang: 'ja'`); mọi chữ ở `lib/messages.ts`, câu chữ do khách duyệt |

**Tiêu chí "đạt PWA"** dùng để nghiệm thu:
1. Android, Chrome: có nút cài; cài xong mở toàn màn hình, đúng tên và biểu tượng.
2. iPhone, Safari 16.4+: thêm được vào màn hình chính; mở toàn màn hình.
3. Cho phép thông báo; nhận được thông báo khi ứng dụng đang đóng; bấm vào mở đúng màn.
4. Có bản mới: ứng dụng báo, tải lại khi tài năng đồng ý.
5. Mất mạng: mở được và thấy trang báo mất mạng, không lộ dữ liệu cũ.

Máy hỗ trợ:

| Máy | Cài | Thông báo đẩy |
|---|---|---|
| iPhone iOS 16.4+, Safari | Thủ công: Chia sẻ → Add to Home Screen | Có, chỉ sau khi cài |
| iPhone, Chrome/Edge/Firefox | Không ổn định | Hướng dẫn mở bằng Safari |
| iPhone dưới 16.4 | Cài được | Không; chỉ xem tin trong ứng dụng |
| Android, Chrome | Nút cài (`beforeinstallprompt`) | Có, kể cả chưa cài |
| Trình duyệt nhúng trong Instagram, TikTok (bấm link trong ứng dụng) | **Không** | Không; hướng dẫn mở bằng trình duyệt thật |

---

## 2. Manifest và biểu tượng

```ts
// app/manifest.ts — Next.js tự phục vụ ở /manifest.webmanifest
import type { MetadataRoute } from 'next'
import { APP } from '@/lib/config'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',                    // KHÔNG đổi sau khi phát hành: đổi = trình duyệt coi là ứng dụng khác
    name: APP.name,
    short_name: APP.shortName,
    description: APP.description,
    start_url: '/home',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    lang: 'ja',
    background_color: APP.backgroundColor,
    theme_color: APP.themeColor,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
```

```tsx
// app/layout.tsx — thẻ riêng cho iPhone qua Metadata API
export const metadata: Metadata = {
  title: APP.name, description: APP.description,
  appleWebApp: { capable: true, title: APP.shortName, statusBarStyle: 'default' },
}
export const viewport: Viewport = { themeColor: APP.themeColor, width: 'device-width', initialScale: 1 }
```

- Biểu tượng: `public/icons/` (192, 512, maskable 512, badge 72 đơn sắc) và `app/apple-icon.png` (180×180, iPhone dùng). Ảnh tạm sinh bằng `npm run icons` (`scripts/gen-icons.mjs`); khi khách gửi logo thì thay ảnh, giữ tên tệp.
- Điều kiện để Chrome cho cài: HTTPS, manifest có `name`/`short_name`, biểu tượng 192 và 512, `start_url`, `display`.

---

## 3. Cài lên màn hình chính

### 3.1. Nhận biết môi trường

Nhận biết bằng user agent **chỉ để chọn câu hướng dẫn**. Có hỗ trợ hay không thì kiểm tính năng (`'PushManager' in window`).

```ts
// lib/pwa/platform.ts
export type InstallGuide = 'installed' | 'in-app' | 'ios-safari' | 'ios-other' | 'android' | 'desktop'
export interface Env { ua: string; standalone: boolean; maxTouchPoints?: number }

// Trình duyệt nhúng của Instagram (dùng chung nhân Facebook: FBAN/FBAV/FB_IAB) và TikTok (musical_ly, BytedanceWebview).
// Không cài PWA và không nhận thông báo đẩy được trong đó. Kiểm trên máy thật: ca PW-04
const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok/i

export const isIOS = (e: Env) => /iPhone|iPad|iPod/.test(e.ua) || (/Macintosh/.test(e.ua) && (e.maxTouchPoints ?? 0) > 1) // iPadOS giả làm Mac
export function installGuide(e: Env): InstallGuide {
  if (e.standalone) return 'installed'
  if (IN_APP.test(e.ua)) return 'in-app'
  if (isIOS(e)) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(e.ua) ? 'ios-other' : 'ios-safari'
  return /Android/.test(e.ua) ? 'android' : 'desktop'
}
export const pushNeedsInstall = (e: Env) => isIOS(e) && !e.standalone
export function iosTooOldForPush(e: Env) {
  const m = e.ua.match(/OS (\d+)[_.](\d+)/)
  return isIOS(e) && !!m && Number(m[1]) + Number(m[2]) / 100 < 16.04
}
export const currentEnv = (): Env => ({
  ua: navigator.userAgent,
  standalone: matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
  maxTouchPoints: navigator.maxTouchPoints,
})
export const supportsPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
```

### 3.2. Nút cài trên Android

Chrome bắn `beforeinstallprompt` sớm, có thể trước khi component hiện. Bắt ở `instrumentation-client.ts` (chạy trước khi React gắn) và giữ trong một kho nhỏ:

```ts
// lib/pwa/install-prompt.ts
let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
export function rememberInstallPrompt(e: BeforeInstallPromptEvent) { deferred = e; listeners.forEach(l => l()) }
export const canPromptInstall = () => deferred !== null
export function onInstallPromptChange(l: () => void) { listeners.add(l); return () => listeners.delete(l) }
export async function promptInstall() {
  if (!deferred) return false
  const e = deferred; deferred = null                     // mỗi sự kiện chỉ prompt được một lần
  await e.prompt()
  const { outcome } = await e.userChoice
  listeners.forEach(l => l())
  return outcome === 'accepted'
}

// instrumentation-client.ts
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); rememberInstallPrompt(e as BeforeInstallPromptEvent) })
```

Component `components/pwa/InstallGuide.tsx` đọc kho bằng `useSyncExternalStore` (tránh lệch giữa lần dựng ở server và trình duyệt), hiện:
- `installed`: một dòng "đang chạy từ màn hình chính";
- `in-app`: câu hướng dẫn mở bằng trình duyệt thật + nút sao chép link (`navigator.clipboard.writeText(location.href)`);
- `ios-other`: bảo mở bằng Safari;
- `ios-safari`: 4 bước (Chia sẻ → Add to Home Screen → Add → mở từ biểu tượng và **đăng nhập lại**);
- `android`/`desktop`: nút cài nếu `canPromptInstall()`, không thì câu hướng dẫn dùng menu ⋮.

### 3.3. iPhone: phải đăng nhập lại sau khi cài

Ứng dụng đã thêm vào màn hình chính trên iPhone có bộ nhớ riêng, không chung với Safari: đăng nhập trong Safari rồi mở từ biểu tượng vẫn phải đăng nhập lại. Hệ quả:
- Đổi mật khẩu tạm trong Safari, rồi mới hướng dẫn cài.
- Bước cuối của hướng dẫn cài nói rõ phải đăng nhập lại.
- Cho phép thông báo **trong ứng dụng đã cài** (iPhone bắt buộc).
- Kiểm bằng ca PW-03; iOS mới chia sẻ đăng nhập thì bỏ câu nhắc.

---

## 4. Service worker

### 4.1. Đăng ký

Tệp ở `/sw.js` (thư mục `public/`), phạm vi `/`. Đăng ký trong `instrumentation-client.ts`:

```ts
// instrumentation-client.ts
if ('serviceWorker' in navigator) {
  void navigator.serviceWorker
    .register('/sw.js', { scope: '/', updateViaCache: 'none' })   // luôn tải sw.js mới từ mạng
    .catch(() => {})
}
```

Phạm vi `/` bao cả `/admin`, nên service worker tự bỏ qua `/admin/*` và `/api/*` (§4.2): màn quản trị luôn đi thẳng mạng như trang web thường (PW-18).

Header cho `sw.js`:

```ts
// next.config.ts — trong headers()
{
  source: '/sw.js',
  headers: [
    { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
    { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
    { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
  ],
},
```

### 4.2. Mã service worker

Nguyên tắc lưu:
- **Không bao giờ** lưu API, phản hồi đăng nhập, RSC (dữ liệu trang của Next.js), mã QR, HTML có dữ liệu riêng.
- Chỉ lưu tệp tĩnh có băm trong tên (`/_next/static/`) và biểu tượng. Điều hướng luôn đi mạng; mất mạng thì trả trang `/offline` đã lưu sẵn.

```js
// public/sw.js
const VERSION = 'v1'                                  // tăng khi đổi mã sw.js
const CACHE = `talent-static-${VERSION}`
const OFFLINE = '/offline'
const HOME = '/home'
// Đường dẫn của ứng dụng tài năng: mọi thứ trừ màn quản trị và API.
const isTalentPath = p => !(p === '/admin' || p.startsWith('/admin/') || p.startsWith('/api/'))

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll([OFFLINE]))) })
// KHÔNG gọi skipWaiting() ở install: bản mới chỉ chạy khi người dùng đồng ý (§4.3)
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('talent-static-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('Authorization')
      || req.headers.has('RSC') || url.searchParams.has('_rsc')) return            // để trình duyệt tự xử lý
  if (req.mode === 'navigate') {
    if (!isTalentPath(url.pathname)) return                                       // /admin: không chặn, không trang offline
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE)))
  } else if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy))) }
      return res
    })))
  }
})
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting() })

// Thông báo đẩy (§6.5)
self.addEventListener('push', e => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch {}                 // nội dung hỏng vẫn phải hiện một thông báo
  if (!d || typeof d !== 'object') d = {}
  const jobs = [
    self.registration.showNotification(typeof d.title === 'string' ? d.title : 'Notification', {
      body: typeof d.body === 'string' ? d.body : '',
      icon: '/icons/icon-192.png', badge: '/icons/badge-72.png',
      tag: typeof d.tag === 'string' ? d.tag : undefined,           // cùng tag thì thay thông báo cũ
      data: { url: d.url },
    }),
    self.clients.matchAll({ type: 'window' }).then(list => list.forEach(c => c.postMessage({ type: 'NOTIFICATION_RECEIVED' }))),
  ]
  if (Number.isInteger(d.badgeCount) && d.badgeCount >= 0 && self.navigator.setAppBadge)
    jobs.push(d.badgeCount > 0 ? self.navigator.setAppBadge(d.badgeCount) : self.navigator.clearAppBadge())
  e.waitUntil(Promise.all(jobs))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  let target = location.origin + HOME
  try {                                                            // chỉ mở trang của ứng dụng tài năng, cùng origin
    const url = new URL(e.notification.data?.url || target, location.origin)
    if (url.origin === location.origin && isTalentPath(url.pathname)) target = url.href
  } catch {}
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async list => {
    for (const c of list) {
      const u = new URL(c.url)
      if (u.origin === location.origin && isTalentPath(u.pathname) && 'focus' in c) { await c.navigate(target); return c.focus() }
    }
    return self.clients.openWindow(target)                         // ứng dụng đang mở thì chuyển màn, không mở cửa sổ mới
  }))
})
```

iPhone: mỗi sự kiện `push` **phải** hiện một thông báo; không hiện nhiều lần thì Safari có thể thu hồi đăng ký. Vì vậy nội dung hỏng vẫn hiện thông báo mặc định.

### 4.3. Cập nhật phiên bản

Bản mới cài xong thì ở trạng thái chờ. Hiện thanh 「新しいバージョンがあります」 (có bản mới; câu tạm, khách duyệt); người dùng bấm thì gửi `SKIP_WAITING`, rồi tải lại khi có `controllerchange`. Đang tải ảnh, video hay đang gửi biểu mẫu thì không tải lại.

```ts
// lib/pwa/busy.ts — màn đang bận gọi const done = markBusy(); … done()
let count = 0
export function markBusy() { count++; let released = false; return () => { if (!released) { released = true; count-- } } }
export const isBusy = () => count > 0
```

```tsx
// components/pwa/UpdateBanner.tsx (rút gọn)
useEffect(() => {
  let hadController = !!navigator.serviceWorker.controller, reloading = false
  const onChange = () => { if (!hadController) { hadController = true; return } if (!reloading) { reloading = true; location.reload() } }
  navigator.serviceWorker.addEventListener('controllerchange', onChange)
  navigator.serviceWorker.getRegistration('/').then(reg => {
    if (!reg) return
    if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting)
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing
      sw?.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) setWaiting(sw) })
    })
  })
  return () => navigator.serviceWorker.removeEventListener('controllerchange', onChange)
}, [])
// bấm nút: if (isBusy()) return alert(t.update.busy); waiting.postMessage('SKIP_WAITING')
```

`UpdateBanner` chỉ đặt trong `app/(talent)/layout.tsx`, không đặt ở màn quản trị.

### 4.4. Trang mất mạng

`app/(talent)/offline/page.tsx` (URL `/offline`): trang tĩnh, chỉ có chữ từ `t.offline`, không gọi API, không đọc phiên. Đây là trang duy nhất được lưu.

---

## 5. Khóa VAPID

```bash
npx web-push generate-vapid-keys      # một cặp cho mỗi môi trường (dev, staging, production)
```

```dotenv
# .env.local (trên Vercel: Environment Variables)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<khóa công khai>
# .env
VAPID_PUBLIC_KEY=<cùng khóa công khai>
VAPID_PRIVATE_KEY=<khóa bí mật>        # chỉ BE/worker; không bao giờ ở biến NEXT_PUBLIC_*
VAPID_SUBJECT=mailto:<email vận hành>  # hoặc https://<tên miền>; máy chủ đẩy dùng để liên hệ
```

- FE và BE phải dùng **cùng** khóa công khai. Lệch thì đăng ký được nhưng không gửi được (máy chủ đẩy trả 403).
- **Đổi khóa = mọi đăng ký cũ mất hiệu lực**: FE tự phát hiện và đăng ký lại (§6.2); BE tắt đăng ký cũ khi nhận 404/410.
- BE thiếu một trong ba biến thì tính năng đẩy tắt (`PUSH_NOT_CONFIGURED`, 503), phần còn lại vẫn chạy.

---

## 6. Thông báo đẩy

### 6.1. Luồng

```mermaid
sequenceDiagram
  participant U as Tài năng
  participant FE as PWA
  participant SW as Service worker
  participant BE as BE
  participant W as Worker
  participant PS as Máy chủ đẩy (Apple / Google / Mozilla)
  U->>FE: Bấm 「通知を許可する」
  FE->>FE: Notification.requestPermission() (ngay trong onClick)
  FE->>PS: pushManager.subscribe(applicationServerKey)
  PS-->>FE: endpoint + khóa p256dh, auth
  FE->>BE: POST /api/v1/me/push-subscriptions
  BE->>BE: kiểm endpoint, khóa, rồi lưu, gắn với phiên đăng nhập
  Note over BE: sự kiện nghiệp vụ → talent_notifications + outbox (cùng giao dịch)
  W->>PS: web-push (mã hóa bằng p256dh/auth, ký VAPID)
  PS-->>SW: sự kiện push
  SW->>U: showNotification
```

### 6.2. FE: xin quyền và đăng ký

```ts
// lib/pwa/push.ts
import { VAPID_PUBLIC_KEY } from '../config.ts'

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}
const sameKey = (cur: ArrayBuffer | null | undefined, want: Uint8Array) =>
  !!cur && new Uint8Array(cur).length === want.length && new Uint8Array(cur).every((b, i) => b === want[i])

export async function currentSubscription() {
  if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return null
  return (await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()) ?? null
}

// Gọi TRỰC TIẾP trong onClick: Safari chỉ cho xin quyền ngay sau thao tác của người dùng.
export async function subscribePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !VAPID_PUBLIC_KEY) return { status: 'unsupported' as const }
  if (await Notification.requestPermission() !== 'granted') return { status: 'denied' as const }
  const reg = await navigator.serviceWorker.ready
  const key = urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
  let sub = await reg.pushManager.getSubscription()
  if (sub && !sameKey(sub.options.applicationServerKey, key)) { await sub.unsubscribe(); sub = null }   // đã đổi khóa VAPID
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  return { status: 'subscribed' as const, subscription: sub }
}

export async function unsubscribePush() {
  const sub = await currentSubscription()
  if (sub && !(await sub.unsubscribe())) throw new Error('UNSUBSCRIBE_FAILED')
}
```

Component `components/pwa/PushToggle.tsx`:
- Trạng thái suy từ trình duyệt: iOS quá cũ → câu báo; iPhone chưa cài → "Add the app to your Home Screen…"; không hỗ trợ → câu báo; đã từ chối (`denied`) → hướng dẫn bật trong Cài đặt, **không** hỏi lại.
- Khi mở màn: có đăng ký ở trình duyệt thì hỏi BE (`POST …/state`); BE chưa có (ví dụ sau khi đăng nhập lại) thì gửi lại.
- Chỉ báo "đã bật" **sau khi BE lưu xong**. Lỗi thì hiện "Please try again".

### 6.3. BE: lưu đăng ký

Đăng ký gắn với **tài năng** và **phiên đăng nhập** tạo ra nó (cột `owner_session_id`, `owner_auth_user_id` của `public.push_subscriptions`). Thu hồi phiên thì trigger `trg_sessions_detach_push` tắt đăng ký đó: máy dùng chung không nhận thông báo của người đã đăng xuất (PW-12).

Kiểm đầu vào:

```ts
// src/modules/notifications/schemas.ts — DTO
const Subscription = z.object({
  endpoint: z.url().max(2048),
  label: z.string().trim().min(1).max(80).optional(),
  keys: z.object({ p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}$/), auth: z.string().regex(/^[A-Za-z0-9_-]{22}$/) }).strict(),
}).strict()

// src/infra/push/endpoint.ts — chỉ gửi tới máy chủ đẩy thật, chặn SSRF (máy chủ bị lợi dụng gọi URL tùy ý)
const ALLOWED = [/^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /^fcm\.googleapis\.com$/,
                 /^updates\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/]
export function isAllowedPushEndpoint(endpoint: string) {
  let u: URL; try { u = new URL(endpoint) } catch { return false }
  return u.protocol === 'https:' && u.port === '' && !u.username && !u.password && !u.hash && ALLOWED.some(r => r.test(u.hostname))
}

// Khóa: p256dh là điểm P-256 hợp lệ 65 byte, auth 16 byte; sai → PUSH_KEY_INVALID (422)
function assertValidKeys(keys: { p256dh: string; auth: string }) {
  try {
    if (Buffer.from(keys.auth, 'base64url').length !== 16 || Buffer.from(keys.p256dh, 'base64url').length !== 65) throw new Error()
    ECDH.convertKey(Buffer.from(keys.p256dh, 'base64url'), 'prime256v1')   // ném lỗi nếu không phải điểm hợp lệ
  } catch { throw new AppError('PUSH_KEY_INVALID', 422) }
}
```

Lưu vào bảng:

```ts
// src/modules/notifications/push-subscriptions.ts
async subscribe(actor: Actor, input: PushInput) {          // actor từ authenticate(..., { kind: 'talent' }) (HD-Auth §6.3)
  if (!this.vapid) throw new AppError('PUSH_NOT_CONFIGURED', 503)
  if (!isAllowedPushEndpoint(input.endpoint)) throw new AppError('PUSH_ENDPOINT_INVALID', 422)
  assertValidKeys(input.keys)
  await this.db.$transaction(async tx => {
    // Khóa dòng phiên trước: request đăng ký đến muộn sau khi đã đăng xuất không thể bật lại đăng ký.
    const s = await tx.$queryRaw<Array<{ ok: boolean }>>`
      SELECT revoked_at IS NULL AS ok FROM app_private.auth_session_registry
       WHERE session_id = ${actor.sessionId}::uuid AND auth_user_id = ${actor.userId}::uuid FOR UPDATE`
    if (!s[0]?.ok) throw new AppError('SESSION_REVOKED', 401)
    // Guard đã bảo đảm người gọi là tài năng có hồ sơ, nên SELECT dưới luôn ra đúng 1 dòng.
    const n = await tx.$executeRaw`
      INSERT INTO public.push_subscriptions (talent_id, endpoint, p256dh_key, auth_secret, owner_session_id, owner_auth_user_id)
      SELECT t.id, ${input.endpoint}, ${input.keys.p256dh}, ${input.keys.auth}, ${actor.sessionId}::uuid, ${actor.userId}::uuid
        FROM public.talents t WHERE t.auth_user_id = ${actor.userId}::uuid
      ON CONFLICT (endpoint) DO UPDATE SET
        talent_id = EXCLUDED.talent_id, p256dh_key = EXCLUDED.p256dh_key, auth_secret = EXCLUDED.auth_secret,
        owner_session_id = EXCLUDED.owner_session_id, owner_auth_user_id = EXCLUDED.owner_auth_user_id,
        is_active = true, deactivated_at = NULL, updated_at = now()
      -- máy đang gắn với NGƯỜI KHÁC và còn bật thì không cướp
      WHERE push_subscriptions.owner_auth_user_id = EXCLUDED.owner_auth_user_id OR NOT push_subscriptions.is_active`
    if (n !== 1) throw new AppError('DEVICE_ALREADY_BOUND', 409)
  })
  return { active: true }
}

async unsubscribe(actor: Actor, endpoint: string) {
  await this.db.$executeRaw`UPDATE public.push_subscriptions SET is_active = false, deactivated_at = now(), updated_at = now()
     WHERE endpoint = ${endpoint} AND owner_auth_user_id = ${actor.userId}::uuid AND owner_session_id = ${actor.sessionId}::uuid AND is_active`
}

async state(actor: Actor, endpoint: string) {
  const r = await this.db.$queryRaw<Array<{ active: boolean }>>`SELECT is_active AS active FROM public.push_subscriptions
     WHERE endpoint = ${endpoint} AND owner_auth_user_id = ${actor.userId}::uuid AND owner_session_id = ${actor.sessionId}::uuid`
  return { active: r[0]?.active ?? false }
}
```

| Phương thức | Đường dẫn | Kết quả |
|---|---|---|
| POST | `/api/v1/me/push-subscriptions` | `{ active: true }`; lỗi `PUSH_ENDPOINT_INVALID`, `PUSH_KEY_INVALID`, `DEVICE_ALREADY_BOUND`, `SESSION_REVOKED`, `PUSH_NOT_CONFIGURED` |
| POST | `/api/v1/me/push-subscriptions/state` | `{ active }` của máy này trong phiên này (dùng POST vì endpoint dài, không đưa lên URL) |
| DELETE | `/api/v1/me/push-subscriptions` (body `{ endpoint }`) | 204 |

Bảng `push_subscriptions` có CHECK `is_active = (deactivated_at IS NULL)`: bật lại phải đặt `deactivated_at = NULL`, tắt phải ghi thời điểm.

### 6.4. Đăng xuất trên máy có thông báo

Thứ tự bắt buộc (`lib/auth/store.ts`, hàm `logout`):

1. `DELETE /api/v1/me/push-subscriptions` với endpoint của máy (BE tắt trước).
2. `POST /api/v1/auth/logout` (BE thu hồi phiên; trigger tắt nốt nếu bước 1 lỗi).
3. `unsubscribePush()` ở trình duyệt.
4. `authClient().auth.signOut({ scope: 'local' })`, `navigator.clearAppBadge()`.

Làm ngược (hủy ở trình duyệt trước) thì BE còn giữ đăng ký và có thể gửi tiếp tới máy đó.

### 6.5. Gửi

Gửi một thông báo:

```ts
// src/infra/push/sender.ts
import webpush from 'web-push'
export interface PushPayload { title: string; body: string; url?: string; tag?: string; badgeCount?: number }
export type SendOutcome = 'sent' | 'gone' | 'retry' | 'payload-too-large' | 'config-error'

export function classifyStatus(status: number): SendOutcome {
  if (status >= 200 && status < 300) return 'sent'
  if (status === 404 || status === 410) return 'gone'              // đăng ký hết hạn: tắt bản ghi
  if (status === 413) return 'payload-too-large'                   // sửa nội dung, không thử lại
  if (status === 429 || status >= 500) return 'retry'              // thử lại có giới hạn
  return 'config-error'                                            // 400, 403: khóa VAPID hoặc cấu hình
}

export async function sendPush(vapid: { subject: string; publicKey: string; privateKey: string },
                               sub: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: PushPayload) {
  try {
    const res = await webpush.sendNotification(sub, JSON.stringify(payload), {
      vapidDetails: vapid,
      TTL: 6 * 60 * 60,                                            // máy đang tắt: giữ tối đa 6 giờ
      urgency: 'normal',                                           // 'high' cho việc gấp
      timeout: 15_000,
      topic: payload.tag?.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || undefined, // cùng topic: máy chỉ nhận bản mới nhất
    })
    return { outcome: classifyStatus(res.statusCode), status: res.statusCode }
  } catch (err) {
    if (err instanceof webpush.WebPushError) return { outcome: classifyStatus(err.statusCode), status: err.statusCode }
    return { outcome: 'retry' as const }                           // lỗi mạng
  }
}
```

Quy tắc nội dung:
- **Không** đưa thông tin cá nhân hay nội dung riêng vào `title`/`body`: thông báo hiện trên màn khóa. Ví dụ: "Your theme ideas for today are ready", không ghi tên hay nội dung bài.
- `url` chỉ là đường dẫn của ứng dụng tài năng, không phải `/admin` (service worker cũng chặn).
- Giữ nội dung dưới khoảng 3 KB (máy chủ đẩy giới hạn khoảng 4 KB sau mã hóa).
- Câu chữ chính thức do khách duyệt.

Gửi theo nghiệp vụ (worker):

1. Use case nghiệp vụ ghi `public.talent_notifications` (tin trong ứng dụng) + `app_private.outbox_events` **trong cùng giao dịch**. Push không đến thì tài năng vẫn thấy tin khi mở ứng dụng.
2. Worker lấy sự kiện (`FOR UPDATE SKIP LOCKED`), với mỗi đăng ký `is_active` của tài năng ghi một dòng `app_private.push_deliveries` (UNIQUE `event_id`, `subscription_id`: chạy lại không gửi hai lần).
3. Trước khi gửi, kiểm lại đăng ký còn bật và phiên chủ chưa thu hồi. Gửi bằng `sendPush`.
4. `sent` → `state='sent'`, cập nhật `push_subscriptions.last_success_at`. `gone` → tắt đăng ký. `retry` → thử lại tối đa 3 lần (cột `attempts`), giãn cách tăng dần, trong TTL. `config-error` → báo vận hành, không thử lại từng máy.
5. Giờ gửi (sáng/trưa/tối…) do worker quyết; máy có thể nhận trễ. Push không bảo đảm đúng giờ.

### 6.6. Số trên biểu tượng (badge)

Gửi `badgeCount` trong payload; service worker gọi `navigator.setAppBadge(n)` hoặc `clearAppBadge()` (Badging API). Mở màn thông báo thì FE gọi `navigator.clearAppBadge()` hoặc đặt bằng số chưa đọc. iPhone chỉ hiện số khi đã cài và đã cho phép thông báo.

### 6.7. Declarative Web Push (iOS 18.4+)

Safari 18.4+ nhận được thông báo khai báo sẵn trong payload (`"web_push": 8030`, khối `notification`) mà không cần service worker. Không dùng, vì phải hỗ trợ iOS 16.4. Thêm sau được; máy cũ vẫn đi qua sự kiện `push`.

---

## 7. Chạy thử

| Việc | Cách |
|---|---|
| HTTPS trên máy lập trình | `npm run dev:https` (`next dev --experimental-https`) |
| Thử trên điện thoại | Đường hầm HTTPS (ngrok, cloudflared) tới FE và BE; thêm URL FE vào `CORS_ORIGINS` của BE; build lại FE vì `NEXT_PUBLIC_*` gắn lúc build |
| ngrok bản miễn phí | Chặn `GET` từ trình duyệt bằng trang cảnh báo (`ERR_NGROK_6024`, không có CORS). `lib/api/client.ts` tự gửi header `ngrok-skip-browser-warning` khi API nằm sau tên miền ngrok; BE cho phép header này |
| Xem service worker | Chrome DevTools → Application → Service Workers / Manifest / Cache Storage |
| iPhone | Thêm vào màn hình chính, mở từ biểu tượng, đăng nhập lại, rồi mới bật thông báo |

Gỡ lỗi thường gặp: không có nút cài → kiểm manifest và HTTPS; đăng ký được nhưng không nhận → so khóa công khai VAPID ở FE và BE; iPhone không hiện nút bật → chưa mở từ biểu tượng màn hình chính.

---

## 8. Không được làm

- Lưu API, HTML có dữ liệu riêng, mã QR hay phản hồi đăng nhập vào cache của service worker.
- Để service worker chặn hoặc trả trang offline cho `/admin/*`.
- Gọi `skipWaiting()` ở sự kiện `install` (tải lại giữa lúc người dùng đang thao tác).
- Xin quyền thông báo tự động khi mở trang (Safari từ chối; Chrome đánh dấu là phiền) hoặc hỏi lại sau khi đã bị từ chối.
- Gửi push tới URL không thuộc danh sách máy chủ đẩy; đưa khóa bí mật VAPID ra FE.
- Đưa tên, nội dung riêng của tài năng vào nội dung thông báo.
- Mở `url` ngoài ứng dụng tài năng (khác origin hoặc `/admin`) khi bấm thông báo.
- Đổi `id` của manifest sau khi phát hành.

---

## 9. Thứ tự làm và tiêu chí xong

1. Manifest, biểu tượng tạm, metadata iPhone (§2). Xong khi: PW-01, PW-02 đạt.
2. `sw.js`, trang mất mạng, header (§4.1, §4.2, §4.4). Xong khi: PW-15, PW-17, PW-18 và PW-U05…PW-U10 đạt.
3. Hướng dẫn cài (§3). Xong khi: PW-03, PW-04 và PW-U01…PW-U04 đạt.
4. Cập nhật phiên bản (§4.3). Xong khi: PW-13, PW-14 đạt.
5. Khóa VAPID, đăng ký ở FE, lưu ở BE (§5, §6.2, §6.3); cần đăng nhập (HD-Auth). Xong khi: PW-05…PW-07, PW-B01…PW-B08 đạt.
6. Gửi và bấm thông báo, badge (§6.5, §6.6). Xong khi: PW-08…PW-12, PW-16, PW-B09…PW-B12 đạt.

Bước 1–4 không cần nghiệp vụ, làm được ngay. Mỗi bước: `npm test`, `npm run lint`, `npm run build` (web) và `npm test`, `npm run typecheck` (API) sạch.
