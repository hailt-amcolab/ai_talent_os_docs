# Hướng dẫn tích hợp Google reCAPTCHA v3

**Bản nháp nội bộ · 01/12/2026.** Đây là đặc tả tích hợp dịch vụ ngoài cho chức năng chống đơn đăng ký tự động. Yêu cầu nền tảng và luồng đăng ký vẫn được mô tả trong [Supabase DB/Auth](../supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md); ca kiểm cụ thể của reCAPTCHA nằm ở [CA_KIEM_THU_VI.md](CA_KIEM_THU_VI.md).

## 1. Yêu cầu và phạm vi

YK3 bản 0.3 ngày 24/11/2026 nêu tại mục đăng ký Talent (T-02/chức năng 1-4) rằng biểu mẫu cần reCAPTCHA để chống đơn tự động. Nguồn khách này không nêu phiên bản v2/v3; v3 là lựa chọn kỹ thuật trong tài liệu dẫn xuất của dự án (Supabase DB/Auth và Tech Stack), nên không được ghi thành phiên bản khách đã xác nhận. Đây là yêu cầu dùng dịch vụ ngoài; reCAPTCHA không phải sản phẩm của Supabase.

Luồng này chỉ bảo vệ `POST /api/v1/public/applications`. Không tự mở rộng sang login, reset mật khẩu, thanh toán hay các form khác. Chuyển score thành quyết định (chặn, cho qua, hoặc biện pháp phụ) là chính sách đội đề xuất cho hành động đăng ký; ngưỡng phải được quan sát và hiệu chỉnh, không phải yêu cầu nghiệp vụ mới.

## 2. Mô hình tích hợp

1. FE chỉ nạp Google reCAPTCHA v3 trên màn đăng ký và chỉ gọi `grecaptcha.execute()` khi Talent bấm gửi đơn. Dùng action cố định `talent_registration`; action không chứa ID, email hay dữ liệu riêng của người dùng.
2. FE gửi token cùng request đăng ký tới BE, không gửi secret key.
3. BE gọi Google Site Verify từ server qua HTTPS, POST `secret` và `response`; `remoteip` là tùy chọn và chỉ gửi nếu chính sách dữ liệu/triển khai đã cho phép.
4. BE chỉ chấp nhận khi response xác thực thành công, hostname nằm trong allowlist môi trường, action đúng `talent_registration`, score đạt ngưỡng cấu hình và không có lỗi quota/verification. Sau đó tiếp tục rate limit IP, kiểm email trùng, rồi ghi đơn.
5. Token chỉ xác minh một lần và hết hạn sau 2 phút. Nếu request hết hạn, bị retry, hoặc Google báo `timeout-or-duplicate`, FE phải lấy token mới bằng cách chạy lại `execute`; BE không retry cùng token.

```mermaid
sequenceDiagram
  participant FE as PWA đăng ký
  participant G as Google reCAPTCHA v3
  participant BE as Hono API
  participant DB as Postgres
  FE->>G: execute(siteKey, action=talent_registration)
  G-->>FE: token dùng một lần
  FE->>BE: POST application + token
  BE->>G: Site Verify(secret, response)
  G-->>BE: success, score, action, hostname, errors
  BE->>BE: kiểm tra action/hostname/score/errors + rate limit
  BE->>DB: lưu đơn pending nếu hợp lệ
  BE-->>FE: kết quả gửi đơn
```

## 3. Cấu hình khóa và môi trường

- Tạo key type reCAPTCHA v3 trong Google reCAPTCHA Admin Console; site key công khai đặt ở FE, secret key chỉ ở BE.
- Tạo key riêng cho dev/staging và production, giới hạn đúng hostname của môi trường. Không dùng key staging ở production. Google lưu ý điểm ở test/staging có thể không đại diện cho traffic thật.
- `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` là biến build-time FE. `RECAPTCHA_SECRET_KEY`, `RECAPTCHA_MIN_SCORE` và `RECAPTCHA_ALLOWED_HOSTNAMES` chỉ ở BE secret/environment config. Không log hoặc trả secret ra FE.
- Ngưỡng `0.5` đang có trong cấu hình nội bộ là điểm khởi đầu/đề xuất, không phải số bắt buộc của Google hay quyết định nghiệp vụ. Đo score theo action trên traffic hợp lệ, xem Admin Console, rồi điều chỉnh có kiểm soát.
- Tích hợp script phải khớp CSP hiện tại trong `TECH_STACK_VA_CAU_TRUC_DU_AN.md`: `script-src` cho Google/gstatic và `frame-src` cho reCAPTCHA; thay đổi CSP cùng thay đổi tích hợp và kiểm trên staging.
- Google reCAPTCHA có thể đặt cookie `_GRECAPTCHA` để phân tích rủi ro. Nội dung privacy notice/cookie notice và cơ sở xử lý dữ liệu thuộc phạm vi cần rà soát của chủ sản phẩm; spec kỹ thuật không tự kết luận pháp lý.

## 4. Xử lý điểm và lỗi

Google v3 trả score từ 0.0 đến 1.0; score là tín hiệu rủi ro, không phải kết luận chắc chắn người dùng là bot. Backend phải kiểm tra cả `success`, `action`, `hostname`, `score` và error codes.

**Đề xuất cho đăng ký:** dưới ngưỡng trả `422 CAPTCHA_FAILED`, không ghi đơn; có thể yêu cầu người dùng tải lại form để lấy token mới. Không công khai score hoặc chi tiết chống bot trong lỗi. Lỗi timeout/network/Google 5xx: fail closed cho lần gửi đó, trả thông báo có thể thử lại và không tạo đơn; không âm thầm bỏ qua reCAPTCHA. Hạn chế request theo IP độc lập để vẫn có lớp kiểm soát khi provider gặp sự cố.

Google FAQ hiện nói khi vượt quota của key v3, verify có thể trả score tĩnh 0.9 cùng thông tin quá quota. Vì vậy không chỉ nhìn score: đọc error codes/message, theo dõi quota/cảnh báo và coi trạng thái over-quota là lỗi cấu hình cần vận hành xử lý, không chấp nhận mặc định như score đáng tin.

Ánh xạ đề xuất:

| Điều kiện | Kết quả BE |
|---|---|
| Token hợp lệ, hostname/action khớp, score đủ, không lỗi | Tiếp tục xử lý đơn và rate limit |
| Token thiếu/sai/hết hạn/trùng, `success=false` | `422 CAPTCHA_FAILED`, không lưu đơn |
| Hostname hoặc action không khớp | `422 CAPTCHA_FAILED`, ghi metric bảo mật không chứa token |
| Score dưới ngưỡng | `422 CAPTCHA_FAILED`, không lưu đơn |
| Google timeout/5xx/quota hoặc response không parse được | `503 CAPTCHA_UNAVAILABLE`, không lưu đơn, cho thử lại với token mới |
| Cấu hình key/hostname lỗi | Không mở endpoint đăng ký; health/alert nội bộ, không fail-open |

## 5. Bảo mật và quyền riêng tư

- Chỉ gọi Site Verify từ BE; không cho FE gọi endpoint xác minh bằng secret.
- Không tin token do client gửi cho tới khi Site Verify thành công; giới hạn token length/body size và timeout outbound.
- Không lưu token, secret, toàn bộ verify response hoặc IP người dùng trong log. Chỉ ghi request ID, kết quả phân loại, score bucket (nếu cần), hostname/action đã chuẩn hóa, provider error code và thời điểm theo retention log.
- `remoteip` là optional theo Google; mặc định không gửi để giảm dữ liệu chia sẻ. Nếu cần gửi, phải xác định proxy trust và nguồn IP đáng tin.
- Dùng allowlist outbound cho `www.google.com` (hoặc hostname chính thức được chọn); không nhận endpoint Google từ client.
- Không coi reCAPTCHA thay cho rate limit, email verification, chống email trùng hoặc quy trình duyệt đơn.

## 6. Thay đổi ứng dụng cần khớp

- FE: nạp API script đúng CSP, lấy token ngay lúc submit, gửi một lần; khi lỗi token/timeout phải execute lại.
- BE: interface `CaptchaVerifier` inject qua composition root; cấu hình implementation Google, đồng hồ/HTTP client có timeout; xác minh hành động/hostname/score/error trước khi tạo `talent_applications`.
- FE không nhận điểm cụ thể; thông báo lỗi đặt trong `lib/messages.ts` theo quy ước UI.
- Giữ `RECAPTCHA_MIN_SCORE` có giới hạn 0–1; cấu hình hostnames theo environment. Cấu hình thiếu/sai phải chặn khởi động hoặc disable đăng ký rõ ràng, không bỏ qua xác minh.
- Production cần site key/secret do Adesso hoặc chủ tài khoản Google quản lý và cấp theo quy trình bí mật; spec không tự xác nhận đã có key hoặc project.

## 7. Nguồn chính thức

Đã kiểm tra ngày 01/12/2026, chỉ dùng tài liệu Google reCAPTCHA chính thức cho hành vi provider:

- [reCAPTCHA v3](https://developers.google.com/recaptcha/docs/v3): gọi `execute` theo hành động; token hết hạn sau 2 phút; xác minh action, score và hostname ở backend; score mặc định tham khảo 0.5.
- [Verifying the user's response](https://developers.google.com/recaptcha/docs/verify): Site Verify POST, token chỉ dùng một lần và phải xác minh trong 2 phút; `remoteip` tùy chọn; response có `success`, timestamp, hostname và error codes.
- [reCAPTCHA FAQ](https://developers.google.com/recaptcha/docs/faq): test key riêng, score test không đại diện traffic thật, cookie `_GRECAPTCHA`, quota và hành vi over-quota.
- [Settings](https://developers.google.com/recaptcha/docs/settings): cấu hình domain/hostname và owners trong Admin Console.

Tài liệu dự án xác định use case, không thay nguồn Google về API: YK3 0.3 ngày 24/11/2026, SHA-256 `a44b25c8d046a41212d11a894d5fee052145ac3cc64da0fecfd6f006b6a114bf`, T-02/chức năng 1-4 (đoạn form đăng ký); [Supabase DB/Auth §7.5](../supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md#75-nộp-đơn-cấp-tài-khoản-vô-hiệu-hóa-quản-lý) là thiết kế dẫn xuất cho luồng hiện tại, gồm lựa chọn reCAPTCHA v3.
