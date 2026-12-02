# Hướng dẫn tích hợp Supabase Storage cho ảnh và video

**Bản nháp nội bộ · 01/12/2026 · Trạng thái: thiết kế đề xuất, chưa triển khai/kiểm chứng tenant thật.**

Đây là thiết kế kỹ thuật nội bộ. Quyết định dùng Supabase Storage làm kho media đích ngày 30/11 không đồng nghĩa khách đã duyệt thay đổi so với YK2/YK3, vốn còn mô tả OneDrive. Khách đã chốt 02/12/2026 không dùng OneDrive (báo qua người dùng; chờ văn bản xác nhận).

## 1. Mục tiêu và phạm vi

Lưu ảnh, video do Talent/Manager tải lên, video sinh bởi AI, thumbnail và bản media cần xem hoặc chuyển cho dịch vụ đăng bài. Dùng bucket private. Ảnh và video có thể được truy cập bằng **signed URL/presigned URL có thời hạn** cho preview, tải xuống hoặc cung cấp cho dịch vụ ngoài; URL này là quyền truy cập dạng bearer, ai có URL có thể dùng trong thời hạn hiệu lực.

Đặc tả không chọn gói thương mại, quota, egress, giới hạn dung lượng sản phẩm hoặc retention cuối cùng; không cho AI model truy cập bucket tùy ý; không tự di chuyển dữ liệu OneDrive cũ.

## 2. Căn cứ và trạng thái

| Nhãn | Kết luận |
|---|---|
| FACT — nguồn dự án | QA hiện hành No.8 cho phép xem xét Supabase hoặc OneDrive làm nơi lưu ảnh/video; No.101 nói AI Coach đọc/ghi DB và DB được backup. Điều đó không nói file Storage nằm trong backup DB. |
| PROPOSAL — nội bộ | Dùng Supabase Storage private cho media. Kiểm tra quyền qua BE trước khi cấp signed upload/download URL. |
| CHỜ XÁC MINH | Project/region/plan, quota/egress, giới hạn file, backup/restore media, policies trên project thật, trải nghiệm TUS, và khả năng fal.ai/Upload-Post lấy file qua signed URL. |
| FACT — tài liệu Supabase | Private bucket hỗ trợ truy cập bằng signed URL có giới hạn thời gian. Supabase kiểm tra policy lúc tạo URL; yêu cầu upload/download bằng URL đã ký không chạy lại policy. Vì vậy việc đổi policy sau khi phát URL không thu hồi URL đó. |

Nguồn dự án: YK3 0.3 ngày 24/11, SHA-256 `a44b25c8d046a41212d11a894d5fee052145ac3cc64da0fecfd6f006b6a114bf`, §2-5/§3-3/§3-8; EXT24 SHA-256 `255bf76e74cc621ce4d2bafa4f408edc89aec07f80806e5076d823f7b51ddbd0`, slide 11–12; QA sống SHA-256 `289f6964364caccd63593ab8555b1ebdc1ecc8d3fd668a7dbaa07b3bbf2ac7cf`, `Q&A` No.8/101. Chọn Supabase Storage là quyết định kỹ thuật nội bộ, không nâng thành khách duyệt.

Tài liệu Supabase chính thức được kiểm tra ngày 01/12/2026: [Storage buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals), [Access Control](https://supabase.com/docs/guides/storage/security/access-control), [Serving assets / signed URL](https://supabase.com/docs/guides/storage/serving/downloads), [JavaScript `createSignedUrl`](https://supabase.com/docs/reference/javascript/file-buckets-createsignedurl), [JavaScript `createSignedUploadUrl`](https://supabase.com/docs/reference/javascript/file-buckets-createsigneduploadurl), [Standard uploads](https://supabase.com/docs/guides/storage/uploads/standard-uploads), [Resumable/TUS uploads](https://supabase.com/docs/guides/storage/uploads/resumable-uploads), [Upload FAQ: policy timing và hạn signed upload](https://supabase.com/docs/guides/storage/uploads/faq), [URL signing keys](https://supabase.com/docs/guides/storage/security/signing-keys).

Đã kiểm tra [Supabase changelog](https://supabase.com/changelog.md) ngày 01/12/2026. Changelog có thông báo ngày 12/10 về việc tắt một nhóm cipher TLS 1.2 trên HTTP APIs (bao gồm Storage) từ 10/11/2026; môi trường Node 22 của dự án cần được xác nhận hỗ trợ cipher hiện hành khi kiểm thử kết nối. Không thấy mục breaking change Storage-specific mới hơn trong changelog tại ngày kiểm tra. Đây là tài liệu thiết kế, chưa chạy với project thật; trước khi triển khai phải đối chiếu version `@supabase/supabase-js` trong lockfile với JavaScript API docs.

## 3. Kiến trúc và ranh giới

- FE gọi API của BE để xin grant upload/download; API xác thực session, trạng thái Talent và quyền nghiệp vụ trước khi phát grant. FE tải byte thẳng tới Storage bằng signed upload URL khi được cấp. Không gửi secret/service-role key xuống trình duyệt.
- Bucket private; object key do server sinh bằng ID ngẫu nhiên/opaque, không chứa email, tên hoặc dữ liệu dễ đoán. Postgres lưu owner, purpose, MIME đã xác minh, dung lượng, checksum, object key và trạng thái upload.
- Worker kiểm quyền nghiệp vụ rồi cấp signed download URL chỉ cho asset/job cần thiết để gửi tới fal.ai hoặc Upload-Post. Không đưa URL đầy đủ vào prompt, log, analytics hoặc lỗi trả cho người dùng.
- Dịch vụ ngoài chỉ nhận URL cần dùng. URL hết hạn ngắn nhất nhưng vẫn đủ cho provider tải xong. Supabase xác thực quyền tại lúc ký URL; sau đó URL hoạt động độc lập với session người dùng cho tới khi hết hạn hoặc object không còn truy cập được.
- Sau khi fal.ai trả video, worker tải kết quả, kiểm tra nội dung và lưu thành object mới trong Storage. Không dùng URL tạm của provider làm bản lưu gốc lâu dài.

```mermaid
sequenceDiagram
  participant FE as PWA
  participant API as Hono API
  participant DB as Postgres
  participant ST as Supabase Storage private
  participant WK as Worker
  participant EXT as fal.ai / Upload-Post
  FE->>API: xin upload grant cho ảnh/video
  API->>DB: xác thực actor, quyền, quota; tạo asset pending
  API->>ST: tạo signed upload URL cho object key cố định
  API-->>FE: upload URL + assetId
  FE->>ST: upload ảnh hoặc video
  FE->>API: báo upload hoàn thành
  API->>ST: kiểm object/metadata; xác nhận asset
  WK->>DB: kiểm quyền và mục đích provider
  WK->>ST: tạo signed download URL ngắn hạn
  WK->>EXT: gửi URL để provider tải
```

## 4. Upload ảnh và video

### 4.1 Ảnh nhỏ

Với ảnh nhỏ, có thể dùng standard upload qua `@supabase/supabase-js`. Nếu FE không nên nhận Storage JWT lâu dài hoặc cần API áp giới hạn nghiệp vụ trước, BE cấp signed upload URL cho đúng bucket/path sau khi xác thực actor. FE dùng `uploadToSignedUrl(path, token, file)` theo SDK hiện hành.

Standard upload phù hợp file nhỏ. Tài liệu Supabase khuyên dùng TUS resumable khi file lớn hơn 6 MB để tăng độ tin cậy; kích thước tối đa thật vẫn chịu bucket limit và cấu hình project.

### 4.2 Video lớn hoặc mạng không ổn định

Dùng TUS resumable upload cho video lớn hoặc khi cần resume/progress. Supabase hỗ trợ signed token cho TUS: tạo signed upload token sau khi BE kiểm quyền, rồi gửi token theo header `x-signature` trong quá trình upload TUS. Upload URL TUS có vòng đời riêng; tài liệu hiện hành nêu upload session URL tối đa 24 giờ, trong khi signed upload grant có hạn 2 giờ. TUS client phải xử lý grant hết hạn bằng cách xin grant/session mới theo khả năng của SDK, không được tự chuyển sang key public.

Chọn thư viện hỗ trợ TUS theo lockfile FE (ví dụ `tus-js-client` hoặc Uppy nếu phù hợp). Pin phiên bản và kiểm thử thực tế với `@supabase/supabase-js` hiện có trước khi chốt cách tạo token/URL; không tự suy ra signature API từ ví dụ phiên bản khác.

### 4.3 Hoàn tất upload

Signed upload URL cấp quyền cho một path và cho phép upload mà không cần xác thực bổ sung. API hoàn tất phải kiểm tra object thật trong Storage, kích thước, content type/magic bytes và owner/path khớp asset `pending`; chỉ sau đó mới chuyển `ready`. Callback phía FE không tự chứng minh upload thành công. Upload grant của Supabase hiện có hạn 2 giờ; policy được đánh giá khi tạo signed URL, không đánh giá lại khi URL được dùng.

Không dùng `upsert` mặc định. Mỗi phiên bản media có object key mới để tránh ghi đè byte của media đã duyệt/đăng và tránh cache cũ. Nếu cần replace thì tạo version mới, cập nhật tham chiếu nghiệp vụ có kiểm soát.

## 5. Signed URL / presigned URL cho đọc media

Supabase gọi cơ chế này là **signed URL**. Với private bucket, server dùng `createSignedUrl(path, expiresIn)` sau khi kiểm quyền nghiệp vụ để tạo URL tải ảnh/video. Dịch vụ ngoài có thể nhận URL này để fetch trực tiếp nếu API provider hỗ trợ URL nguồn; khả năng fetch của từng provider phải được kiểm tra riêng.

```ts
// Ví dụ khái niệm phía server; kiểm quyền asset trước khi gọi.
const { data, error } = await supabase.storage
  .from(bucket)
  .createSignedUrl(objectPath, expiresInSeconds)
if (error || !data?.signedUrl) throw new Error('STORAGE_SIGN_URL_FAILED')
return data.signedUrl
```

- Chỉ ký đúng object key đã đọc từ DB; không nhận bucket/path do client hoặc model tự chọn.
- Chọn TTL đủ cho tác vụ nhưng ngắn nhất có thể. URL phải được coi như credential; tránh query string trong log/proxy/access analytics.
- Signed URL không gắn với user session sau khi được cấp. Thu hồi một URL riêng lẻ không được hỗ trợ. Rotate/revoke signing key có ảnh hưởng diện rộng; xóa/di chuyển object có thể chặn nguồn gốc nhưng cần tính tới CDN cache theo tài liệu Supabase.
- Với ảnh/video trong app, dùng signed download URL; có thể thêm transform ảnh nếu cần và nếu gói hỗ trợ. Không chuyển bucket sang public chỉ để tiện preview.
- Với provider job, tạo URL ngay trước khi gửi tác vụ, lưu thời điểm hết hạn (không lưu token đầy đủ), tránh URL hết hạn trước khi provider tải. Không mặc định fal.ai/Upload-Post xử lý được redirect, `Range`, `HEAD`, hoặc mọi định dạng URL; cần integration check với từng dịch vụ.

## 6. Bảo mật và lưu trữ

1. Không bucket public cho ảnh/video Talent. Không đưa secret/service-role key vào FE. Supabase ghi rõ secret/service-role key bypass RLS; nếu dùng credential này để ký URL, BE bắt buộc tự kiểm session, owner, purpose, trạng thái, path và quyền của asset trước mỗi lần ký. Không coi Storage policy là lớp kiểm soát thay cho authorization ở API trong trường hợp này.
2. Storage access policies kiểm soát upload, download, list, move, copy, update, delete và việc tạo signed URL. Không giả định `authenticated` đồng nghĩa được quyền truy cập Talent nào đó; policy phải bám mô hình phân quyền thực tế.
3. Khi dùng signed URL, quyền được quyết định tại thời điểm ký. Hạn chế thời hạn, không cache URL, không ghi log, không đặt trong nội dung AI, và không phát URL nếu asset chưa ready hoặc user mất quyền.
4. Allowlist MIME; kiểm tra magic bytes, size, codec và định dạng; không tin extension/client metadata. Chặn URL do client/model/provider đưa vào downloader để tránh SSRF.
5. Tách quyền upload, preview, provider-read, delete theo mục đích. Không chấp nhận overwrite lên asset đang được bài đã duyệt hoặc đang xử lý.
6. Retention 6 tháng cho tài khoản kết thúc cần dọn cả Postgres metadata và object Storage. Phạm vi xóa ở provider, log và backup vẫn là điểm cần làm rõ; không tuyên bố xóa toàn bộ nếu chưa có bằng chứng.
7. Backup Postgres không bao gồm byte file trong Storage. Có runbook riêng cho backup/restore media; đặt và kiểm RPO/RTO trước production.

## 7. Hợp đồng adapter nội bộ

Các tên dưới đây là interface của dự án, không phải tên API Supabase:

```ts
interface MediaStorage {
  createUploadGrant(input: {
    actorId: string
    purpose: MediaPurpose
    mimeType: string
    sizeBytes: number
  }): Promise<{ assetId: string; path: string; signedUrl: string; token?: string; expiresAt: Date }>

  completeUpload(input: { actorId: string; assetId: string }): Promise<MediaAsset>

  createReadGrant(input: {
    actorId: string
    assetId: string
    purpose: 'preview' | 'provider-job'
    expiresInSeconds: number
  }): Promise<{ signedUrl: string; expiresAt: Date }>

  remove(input: { actorId: string; assetId: string; reason: string }): Promise<void>
}
```

`purpose` là allowlist. API không nhận path tùy ý. `completeUpload`, `createReadGrant` và `remove` kiểm quyền ở server, dùng DB làm nguồn owner/asset state.

## 8. Lỗi và vận hành

- Lỗi 401/403, grant hết hạn, file sai loại/quá cỡ, object đã có, conflict TUS, 429/quota, timeout và 5xx cần mã lỗi nội bộ khác nhau.
- Retry chỉ với lỗi tạm thời và có backoff; không retry upload hoàn tất mơ hồ bằng cách ghi đè. Đọc trạng thái object trước khi cấp upload grant thay thế.
- Signed URL hết hạn: API kiểm session/quyền lại rồi cấp URL mới; không dùng URL cũ hoặc kéo dài TTL mặc định.
- Theo dõi upload pending, TUS session lỗi/hết hạn, asset orphan, chênh lệch DB/object, lỗi xóa, dung lượng và egress.
- Cấu hình tách dev/staging/production theo project/bucket/credential. Xác minh region ở Dashboard; không kết luận vị trí dữ liệu từ slide so sánh.

## 9. Điều kiện bật production

Project/region/plan và giới hạn đã được xác minh; quyền bucket/policies được review; signed URL upload/download đã test cả ảnh lẫn video; TUS resume và grant expiry được kiểm; fal.ai/Upload-Post fetch hoạt động với TTL đã chọn; quota/egress được ước lượng; retention và backup/restore Storage có runbook. Đây là checklist kỹ thuật, không thay phê duyệt thương mại hoặc release.
