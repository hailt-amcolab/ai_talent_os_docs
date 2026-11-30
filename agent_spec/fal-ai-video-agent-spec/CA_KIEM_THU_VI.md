# Ca kiểm tích hợp fal.ai tạo video

**Trạng thái:** checklist thiết kế; cần chạy trên môi trường staging với model/account đã chọn trước khi production.

> **Phân loại:** các ca kiểm này xác minh triển khai kỹ thuật, không thay cho phê duyệt yêu cầu, privacy/legal, thương mại hay release.

## A. Model và input

| ID | Ca kiểm | Kết quả mong đợi |
|---|---|---|
| MOD-01 | Chọn model ID và đối chiếu input/output schema với model reference chính thức hiện hành. | Payload khớp schema, có version/evidence để truy lại; không suy schema từ model khác. |
| MOD-02 | Worker tạo signed URL Supabase cho object được phép và gửi vào field URL đúng của model. | Model tải được file qua HTTPS trong TTL; không lộ URL đầy đủ trong log; URL hết hạn sau thời gian đã cấu hình. |
| MOD-03 | Thử URL hết hạn, object bị xóa, quyền sai, MIME không hỗ trợ, dung lượng lớn và redirect. | Lỗi được phân loại; không retry mù tạo job mới; không mở quyền bucket để chữa lỗi. |
| MOD-04 | Đưa input không thuộc generation/Talent hoặc không được phép dùng vào yêu cầu. | API từ chối trước khi gửi provider; không lộ nội dung/metadata không cần thiết. |

## B. Submit và queue

| ID | Ca kiểm | Kết quả mong đợi |
|---|---|---|
| QUE-01 | Submit thành công. | Lưu `request_id`, model ID, thời gian và correlation; trả generation ID nội bộ ngay, không đợi inference hoàn tất. |
| QUE-02 | Timeout/lỗi kết nối trước khi biết provider đã nhận request hay chưa. | Đánh dấu `submission_unknown`; không tự submit generation thứ hai; reconcile hoặc chuyển xử lý thủ công. |
| QUE-03 | Queue trả 429, 5xx hoặc lỗi input. | Tuân theo hành vi queue/provider được tài liệu hóa; phân biệt lỗi submit, lỗi inference và lỗi ứng dụng; không suy “không tính phí” nếu không có căn cứ cụ thể. |
| QUE-04 | Người dùng gửi lặp yêu cầu hoặc worker nhận lại cùng job nội bộ. | Unique/idempotency ở tầng nghiệp vụ ngăn tạo generation thứ hai theo policy; không nhầm với idempotency guarantee của fal submit. |
| QUE-05 | Hủy job trước/sau khi provider bắt đầu. | Chỉ báo `cancelled` khi provider xác nhận; trạng thái không hỗ trợ/hủy quá muộn thể hiện đúng; lưu kết quả reconciliation. |
| QUE-06 | Queue hoàn tất nhưng webhook không đến. | Reconciler dùng `request_id` kiểm tra status/result trong thời hạn khả dụng; không tạo submit mới. |

## C. Webhook

| ID | Ca kiểm | Kết quả mong đợi |
|---|---|---|
| WH-01 | Chữ ký hợp lệ trên raw body và timestamp hợp lệ. | JWKS/key ID, payload hash và chữ ký Ed25519 được kiểm theo công thức hiện hành trong tài liệu fal; event được ghi inbox bền vững. |
| WH-02 | Sai chữ ký, thiếu header, body bị thay đổi hoặc timestamp ngoài cửa sổ. | Từ chối; không enqueue xử lý; log chỉ có metadata an toàn, không ghi body nhạy cảm. |
| WH-03 | Gửi cùng webhook/request ID nhiều lần. | Unique constraint/inbox khiến xử lý idempotent; không tải output hoặc cập nhật billing nhiều lần. |
| WH-04 | Gửi webhook out-of-order hoặc `ERROR` sau event khác. | State machine không lùi trạng thái sai; reconcile theo queue khi cần. |
| WH-05 | DB lỗi trước khi inbox commit. | Endpoint không trả 2xx; provider có thể retry. |
| WH-06 | Inbox commit xong nhưng worker xử lý chậm/chết. | Endpoint trả 2xx nhanh sau commit; worker có thể resume từ inbox, không phụ thuộc callback retry để chạy công việc dài. |
| WH-07 | Callback URL redirect, HTTP, private/loopback hoặc TLS lỗi. | Cấu hình deploy bị chặn trong kiểm tra; callback dùng HTTPS public final URL không redirect. |
| WH-08 | Header/key rotation hoặc key ID chưa cache. | JWKS refresh an toàn; cache có TTL; không bỏ qua xác thực khi không lấy được khóa. |

## D. Output, quyền truy cập và lưu trữ

| ID | Ca kiểm | Kết quả mong đợi |
|---|---|---|
| OUT-01 | Nhận result thành công từ queue. | Dùng schema model cụ thể; tải nhanh khi kết quả còn khả dụng; kiểm host, redirect, timeout, size, MIME/container trước khi lưu. |
| OUT-02 | Kết quả chứa URL giả mạo, host ngoài dự kiến, file không phải video hoặc kích thước vượt giới hạn. | Từ chối an toàn; không SSRF, không lưu file; event lỗi có thể truy vết mà không lộ URL bí mật. |
| OUT-03 | fal CDN trả output với ACL mặc định. | Xác nhận URL public/private theo tài khoản; production không vô tình phát hành file nhạy cảm qua URL public. |
| OUT-04 | Cấu hình `initial_acl` private và lifecycle/expiration; thử đọc bằng đúng worker credential/cơ chế được fal hỗ trợ. | Người không có quyền không đọc được; worker lấy được file; expiration hoạt động như dự kiến. |
| OUT-05 | Tải output vào Supabase Storage, worker chết giữa upload và cập nhật DB. | Retry/reconcile không tạo object rác không kiểm soát; asset DB chỉ `ready` sau khi file đã xác minh; xử lý orphan có thể quan sát. |
| OUT-06 | Một user khác thử xem/tải asset. | Backend/Storage policy từ chối theo quyền; signed URL ứng dụng chỉ cấp khi đã xác minh quyền sở hữu. |
| OUT-07 | Xóa generation hoặc hết retention. | Kiểm tra riêng DB, Storage, fal request payload, fal CDN, application logs và backup; kết quả thực tế không được suy từ một header đơn lẻ. |

## E. Bảo mật, chi phí và vận hành

| ID | Ca kiểm | Kết quả mong đợi |
|---|---|---|
| SEC-01 | Quét FE bundle, API response, log, trace, error và database dump. | Không xuất hiện `FAL_KEY`, service credential hoặc nguyên signed URL. |
| SEC-02 | Request không có quyền, vượt quota hoặc dùng model chưa được cho phép. | Từ chối trước provider; quyết định cấu hình được audit. |
| COST-01 | Model có đơn vị giá khác nhau; request lỗi/timeout/retry. | Ghi estimate/actual và nguồn/đơn vị; trạng thái unknown khác 0; không auto fallback model tốn phí hơn. |
| COST-02 | Chạm concurrency, ngân sách, quota hoặc rate limit. | Queue/backpressure đúng; không tạo vòng retry hoặc chi phí vô hạn; cảnh báo và metric có ngưỡng. |
| OPS-01 | Dashboard/metric khi job stuck, webhook invalid, queue error và output download fail. | Có correlation bằng generation ID/`request_id`, không dùng PII hay secret làm label. |
| OPS-02 | Chạy lại worker/reconciler sau deploy hoặc outage. | Xử lý lặp an toàn, không nhân đôi trạng thái tính phí/asset; có khả năng dừng và tiếp tục. |

## F. Privacy và điều kiện bật thật

| ID | Việc xác nhận | Bằng chứng cần lưu |
|---|---|---|
| PRIV-01 | `X-Fal-Store-IO: 0` có được gửi và có tác dụng trên account/model cụ thể không. | Cấu hình và kiểm tra dashboard/provider; không kết luận rằng CDN/log đã bị tắt. |
| PRIV-02 | CDN lifecycle, ACL, xóa file input/output và thời gian hiệu lực. | Kết quả kiểm tra API/account team; xác nhận riêng với request-history retention. |
| PRIV-03 | Nếu yêu cầu ZDR, account team xác nhận phạm vi endpoint, payload, media và logs; model đủ điều kiện. | Xác nhận chính thức của fal.ai; header request đơn lẻ không thay thế xác nhận. |
| PRIV-04 | Quyền sử dụng ảnh/video, dữ liệu nhạy cảm, xử lý xuyên biên giới và người dưới 18 tuổi. | Quyết định/điều khoản của chủ thể có thẩm quyền; checklist kỹ thuật không tự giải quyết. |
| REL-01 | License, commercial-use badge/điều kiện model, giá hiện tại, quota và giới hạn tài khoản. | Model page/pricing/account hiện hành, ngày kiểm tra và người phụ trách. |
| REL-02 | Chạy end-to-end staging: signed input → queue → webhook → private output → Supabase Storage → truy cập có quyền. | Log đã khử bí mật, kết quả test, model ID, thời gian và chi phí; không dùng dữ liệu thật khi chưa được phép. |

## Nguồn đối chiếu

Các ca kiểm provider phải đối chiếu tài liệu chính thức fal.ai được liệt kê trong [HUONG_DAN_TICH_HOP_VI.md](HUONG_DAN_TICH_HOP_VI.md), đặc biệt Queue API, Webhooks, Data Retention & Storage, File Access Controls, Authentication, Reliability và trang reference của model đã chọn. Thay đổi tài liệu provider hoặc model/schema cần cập nhật lại ca kiểm liên quan.

