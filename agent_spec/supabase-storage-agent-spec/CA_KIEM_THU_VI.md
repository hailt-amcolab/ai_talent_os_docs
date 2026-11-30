# Ca kiểm thử tích hợp Supabase Storage

**Bản nháp nội bộ · 01/12/2026.** Ca kiểm này cần chạy trên project thử nghiệm và cấu hình gần production. Không dùng media thật của Talent nếu chưa có quyền.

## 1. Điều kiện và dữ liệu thử

- Project Supabase dev riêng, bucket private, storage policies đúng thiết kế, key/credential dev; tuyệt đối không dùng service-role key trong FE.
- Hai Talent giả A/B, một Manager, asset ảnh JPEG/PNG hợp lệ, ảnh giả MIME, video nhỏ và video lớn hơn 6 MB, file sai định dạng, file quá giới hạn bucket.
- FE và BE dùng phiên bản SDK/lockfile đã chọn; thời gian hệ thống đồng bộ. TUS client được cấu hình endpoint Supabase Storage theo tài liệu chính thức.
- Kiểm tra cả signed upload URL và signed download URL. Tài liệu Supabase hiện nêu signed upload URL có hạn 2 giờ; URL/session của TUS có vòng đời riêng (tối đa 24 giờ). Ca hết hạn cần dùng clock/control test phù hợp hoặc sandbox cấp URL TTL nhỏ nếu API cho phép.

## 2. Ca chức năng

| ID | Kịch bản | Kết quả mong đợi |
|---|---|---|
| ST-01 | Talent A xin upload ảnh hợp lệ | BE xác thực actor/quyền/size, tạo asset `pending`, ký URL cho path opaque thuộc A; bucket không public. |
| ST-02 | Upload ảnh bằng signed upload URL rồi gọi complete | Storage nhận file; BE kiểm tra object, owner/path, content type và size rồi mới chuyển asset `ready`. |
| ST-03 | Talent A xin signed download URL cho ảnh của mình | URL chỉ đọc đúng object, hoạt động tới TTL, không yêu cầu session khi gọi URL. URL không xuất hiện trong log. |
| ST-04 | Talent A xin read grant cho asset Talent B hoặc ID không tồn tại | BE từ chối đồng nhất, không tiết lộ object có tồn tại hay không; không tạo signed URL. |
| ST-05 | Manager xin asset ngoài phạm vi quyền theo policy nghiệp vụ | BE từ chối; không dựa riêng vào role `authenticated` hoặc biết path. |
| ST-06 | Xin upload video lớn hơn 6 MB qua TUS + signed token | Upload có progress; khi mạng ngắt có thể resume trong hạn TUS; asset chỉ `ready` sau kiểm tra complete. |
| ST-07 | Grant upload hoặc TUS URL hết hạn giữa chừng | Upload không tiếp tục trái phép; FE yêu cầu BE kiểm lại quyền và cấp grant/session mới theo luồng được hỗ trợ. Không chuyển sang public bucket. |
| ST-08 | Đưa signed download URL vào provider job để provider đọc ảnh/video | Provider fetch thành công với TTL thực tế; xác minh header/redirect/range nếu provider cần. Nếu provider không đọc được URL thì job dừng rõ ràng, không mở quyền bucket. |
| ST-09 | fal.ai trả file video và worker lưu vào Storage | Worker kiểm MIME/size, ghi object key mới và liên kết đúng Talent/generation; URL tạm của fal.ai không dùng làm nguồn gốc dài hạn. |
| ST-10 | Upload cùng object path hai lần hoặc gọi complete lặp | Không ghi đè tài sản hiện có; thao tác lặp idempotent hoặc trả conflict; không tạo hai asset ready cho cùng một upload. |
| ST-11 | Xóa asset hai lần, object đã bị xóa trước, hoặc DB lỗi sau delete | Xử lý idempotent; ghi trạng thái/audit; reconciler phát hiện chênh lệch và hoàn tất hoặc báo lỗi vận hành. |
| ST-12 | Talent kết thúc đủ thời hạn retention | Job xóa metadata và object theo policy đã duyệt; lỗi một phía được ghi nhận để retry; không để orphan ngoài chính sách. |

## 3. Ca bảo mật

| ID | Kịch bản | Kết quả mong đợi |
|---|---|---|
| ST-SEC-01 | Mở private object bằng public URL không xác thực | Từ chối truy cập. |
| ST-SEC-02 | Dùng signed URL sai path, sửa token hoặc dùng sau expiry | Bị từ chối. Signed URL hợp lệ chỉ cho phép tài nguyên và hành động được ký. |
| ST-SEC-03 | Thu hồi quyền user sau khi đã phát signed URL | Ghi nhận rằng signed URL có thể còn dùng tới expiry; luồng cấp URL phải có TTL ngắn. Không tuyên bố việc revoke session thu hồi URL đã ký. |
| ST-SEC-04 | Cố gọi delete/list/update hoặc tạo signed URL bằng user khác | Storage policy và BE từ chối; kiểm riêng từng operation. |
| ST-SEC-05 | FE bundle/network kiểm tra secrets | Không thấy secret/service-role key hay signing key. Publishable key (nếu dùng) không thay cho kiểm quyền nghiệp vụ. |
| ST-SEC-06 | Tải MIME giả, file quá lớn, tên/path traversal, URL downloader trỏ localhost/private network | Từ chối trước khi media được đánh dấu ready; không có SSRF hoặc truy cập object khác. |
| ST-SEC-07 | Tìm signed URL trong application/API/proxy/worker logs, traces và error payload | Không ghi URL/token đầy đủ; log chỉ có asset ID, thao tác, expiry và mã lỗi cần thiết. |
| ST-SEC-08 | Rotate/revoke signing key thử nghiệm | Kiểm ảnh hưởng diện rộng theo tài liệu Supabase; không dùng rotate như thao tác thu hồi URL đơn lẻ. Xác minh CDN cache behavior trước khi coi URL cũ đã bị vô hiệu hoàn toàn. |

## 4. Lỗi và phục hồi

- Mạng FE ngắt trước, trong và ngay sau upload: kiểm tra asset pending/ready theo trạng thái object thật; retry không overwrite.
- Supabase trả 401/403, 404, 409, 413, 429, timeout và 5xx: API map lỗi rõ; retry/backoff chỉ với trường hợp tạm thời.
- Worker chết sau khi provider fetch URL nhưng trước khi lưu metadata: retry không tạo asset trùng; reconciler khớp provider operation ID và asset ID.
- DB tạm ngừng khi object đã upload/xóa: có trạng thái trung gian/outbox để reconcile; không âm thầm bỏ qua file mồ côi.
- Khôi phục DB không tự khôi phục byte Storage. Chạy riêng backup/restore media và ghi thời gian, số asset, object thiếu, RPO/RTO thực tế.

## 5. Bằng chứng cần lưu

Mỗi lần chạy ghi: commit/phiên bản ứng dụng, project/bucket (không ghi secret), policy revision, phiên bản SDK/TUS client, ID ca kiểm, asset IDs giả, thời điểm cấp và TTL grant, dung lượng/định dạng, kết quả, mã lỗi và log đã redact. Không lưu signed URL hoặc nội dung file thật trong báo cáo.

Kết quả của ca kiểm kỹ thuật không tự xác nhận lựa chọn nhà cung cấp, chính sách retention, thương mại hay phê duyệt khách.

## 6. Tài liệu Supabase tham chiếu

- [Buckets fundamentals](https://supabase.com/docs/guides/storage/buckets/fundamentals)
- [Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Serving assets and signed download URLs](https://supabase.com/docs/guides/storage/serving/downloads)
- [JavaScript `createSignedUrl`](https://supabase.com/docs/reference/javascript/file-buckets-createsignedurl)
- [JavaScript `createSignedUploadUrl`](https://supabase.com/docs/reference/javascript/file-buckets-createsigneduploadurl)
- [Standard upload and signed upload](https://supabase.com/docs/guides/storage/uploads/standard-uploads)
- [Resumable uploads with TUS and signed token](https://supabase.com/docs/guides/storage/uploads/resumable-uploads)
- [Upload FAQ: policy check, expiry and partial uploads](https://supabase.com/docs/guides/storage/uploads/faq)
- [URL signing keys and revocation](https://supabase.com/docs/guides/storage/security/signing-keys)
