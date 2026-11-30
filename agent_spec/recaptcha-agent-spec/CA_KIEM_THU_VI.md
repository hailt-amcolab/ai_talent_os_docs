# Ca kiểm thử tích hợp reCAPTCHA v3

**Bản nháp nội bộ · 01/12/2026.** Unit/integration test dùng `CaptchaVerifier` giả; staging dùng key riêng. Không dùng key production hoặc token thật trong test tự động.

## 1. Điều kiện

- FE/BE dùng site key/secret đúng môi trường; hostname staging đã được đăng ký trong Google Admin Console.
- Unit test kiểm BE bằng verifier giả để chủ động tạo `success`, `score`, `action`, `hostname`, `error-codes` và timeout; không gọi Google thật trong CI.
- Staging smoke test dùng key v3 riêng; traffic ít có thể cho score không đại diện. Xem Google Admin Console để đánh giá trước khi chốt ngưỡng.
- Có rate limit IP độc lập với CAPTCHA và kiểm tra CSP khi script Google được tải.

## 2. Ca kiểm backend

| ID | Kịch bản | Kết quả mong đợi |
|---|---|---|
| RC-01 | Token hợp lệ, `success=true`, action=`talent_registration`, hostname allowlisted, score trên ngưỡng | API tiếp tục rate limit/email checks và tạo đúng một đơn `pending`. |
| RC-02 | Token thiếu, rỗng hoặc sai định dạng | `422 CAPTCHA_FAILED`; không gọi/lưu đơn. |
| RC-03 | Google trả `success=false` hoặc `timeout-or-duplicate` | Từ chối; cùng token không được retry; FE phải lấy token mới. |
| RC-04 | Token được verify lần hai | Lần thứ hai bị từ chối; không tạo đơn trùng. |
| RC-05 | Score đúng ngưỡng, dưới ngưỡng, ngoài [0,1] hoặc không có | Chấp nhận đúng theo rule cấu hình ở ngưỡng; dưới/ngoài/thiếu bị từ chối hoặc phân loại provider error, không suy score mặc định. |
| RC-06 | Action khác với `talent_registration` | Từ chối kể cả `success=true` và score cao. |
| RC-07 | Hostname không khớp environment allowlist | Từ chối; không ghi đơn. |
| RC-08 | Google trả response thiếu field, JSON hỏng hoặc error code | Không coi là thành công; trả lỗi an toàn và metric provider error. |
| RC-09 | Google timeout, DNS/network error, HTTP 429/5xx | `503 CAPTCHA_UNAVAILABLE`, fail closed, không có đơn; response FE không lộ thông tin hệ thống. |
| RC-10 | Cấu hình thiếu site key/secret/hostname | Health/config báo lỗi; endpoint không được chạy với bypass ngầm. |
| RC-11 | Quota error/over-quota response dù score cao | Phân loại lỗi quota; không chấp nhận đơn dựa riêng vào score 0.9. Cảnh báo vận hành được ghi. |
| RC-12 | Gửi IP từ header giả mạo qua proxy | `remoteip` bỏ qua hoặc dùng đúng IP sau trusted proxy; không tin header client nếu chưa bật cấu hình proxy tin cậy. |
| RC-13 | CAPTCHA hợp lệ nhưng email trùng hoặc vượt rate limit | CAPTCHA không bỏ qua kiểm tra khác; hành vi theo auth/application contract hiện tại. |

## 3. Ca FE và trình duyệt

| ID | Kịch bản | Kết quả mong đợi |
|---|---|---|
| RC-FE-01 | Vào màn đăng ký, script tải thành công; submit form | `execute` chỉ chạy lúc submit, action cố định; token được gửi ngay cùng request. |
| RC-FE-02 | Submit chậm khiến token hết hạn hoặc bị từ chối | FE chạy lại `execute` để lấy token mới; không gửi lặp token cũ. |
| RC-FE-03 | JavaScript Google không tải hoặc CSP chặn | Người dùng thấy trạng thái lỗi/thử lại; không gửi đơn qua nhánh bypass. DevTools không có CSP violation ngoài dự kiến. |
| RC-FE-04 | Kiểm tra production bundle/network | Chỉ site key công khai có thể xuất hiện; secret không có trong bundle, HTML, request FE hoặc source map. |
| RC-FE-05 | Domain preview/staging và production | Mỗi môi trường dùng đúng key/hostname; key staging không hoạt động như cấu hình production. |
| RC-FE-06 | CSP headers | `script-src` cho `www.google.com/recaptcha/` và `www.gstatic.com/recaptcha/`; frame policy theo cấu hình reCAPTCHA hiện hành; không mở wildcard ngoài nhu cầu. |

## 4. Staging smoke và vận hành

1. Nộp vài đơn thử nghiệm hợp lệ và kiểm backend log đã redact, application rows và Google Admin Console.
2. Xem phân phối score theo action; không kết luận từ một hoặc vài request test. Điều chỉnh ngưỡng chỉ qua thay đổi cấu hình có kiểm soát.
3. Giả lập endpoint Google timeout và quota error bằng mock; bảo đảm không có đơn được tạo.
4. Kiểm cảnh báo khi provider lỗi, key/domain sai hoặc quota bất thường. Không ghi token/secret/IP vào dashboard hoặc log chung.
5. Kiểm privacy/cookie notice cho `_GRECAPTCHA` với nội dung do chủ sản phẩm cung cấp/duyệt.

## 5. Bằng chứng chạy

Lưu commit, môi trường, key ID (không ghi key), hostname, phiên bản FE/BE, ngưỡng, action, ID ca, request ID, kết quả phân loại và thời điểm. Không lưu token reCAPTCHA, secret, toàn bộ IP hoặc response nhạy cảm.

## 6. Nguồn chính thức

- [Google reCAPTCHA v3 guide](https://developers.google.com/recaptcha/docs/v3)
- [Google Site Verify API](https://developers.google.com/recaptcha/docs/verify)
- [Google reCAPTCHA FAQ](https://developers.google.com/recaptcha/docs/faq)
- [Google reCAPTCHA settings](https://developers.google.com/recaptcha/docs/settings)
