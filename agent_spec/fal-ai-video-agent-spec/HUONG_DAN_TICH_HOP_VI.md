# Đặc tả tích hợp fal.ai tạo video

**Trạng thái:** bản nháp thiết kế nội bộ; chưa xác nhận tài khoản, model, hợp đồng, chi phí hoặc chấp thuận xử lý dữ liệu.  
**Cập nhật:** 01/12/2026.

## 1. Mục tiêu và ranh giới

Đặc tả cách backend gửi tác vụ tạo video tới fal.ai, nhận kết quả bất đồng bộ và lưu video hoàn tất vào Supabase Storage. Model có thể là Kling, MiniMax H3 hoặc model khác; chưa có model được chốt. Mỗi model có input/output schema, điều kiện sử dụng và đơn giá riêng, vì vậy phải đối chiếu trang tài liệu/model đang được triển khai trước khi cấu hình.

Đặc tả này không chốt số lượt miễn phí, giá Talent, model cuối, quyền sử dụng ảnh, xử lý dữ liệu xuyên biên giới, đối tượng dưới 18 tuổi, hay việc tự đăng video. Không coi tài liệu thiết kế này là xác nhận của khách hàng hoặc phê duyệt thương mại.

## 2. Nguồn và mức độ chắc chắn

| Loại | Nội dung |
|---|---|
| Nguồn dự án | EXT24 slide 4–6, 13–14 giới thiệu fal.ai, việc thử các cách tạo video và chi phí thay đổi theo model. Đây là nội dung trình bày FCP, không phải phê duyệt thương mại hoặc bằng chứng về cấu hình hiện tại của tài khoản fal. |
| Nguồn dự án | YK3 §2-5/§3-6/§3-8 và báo cáo rà soát dịch vụ ngoài ngày 26/11 nêu các điểm cần đối chiếu về dữ liệu, riêng tư, người chưa thành niên và lưu/xóa dữ liệu. Đây không phải tài liệu kỹ thuật fal.ai. |
| Tài liệu provider chính thức | Các quy tắc API, queue, webhook, xác thực, lưu trữ, ACL và giá bên dưới được dẫn trực tiếp tới tài liệu fal.ai tại mục 8. Đây là căn cứ thiết kế provider, không chứng minh các điều kiện đã được đội dự án hay khách hàng chấp thuận. |
| Đề xuất nội bộ | Dùng queue + worker + webhook; lưu media bền vững ở bucket riêng; bao fal.ai sau interface provider; chỉ chuyển asset đã kiểm tra sang bước nghiệp vụ tiếp theo. |
| Chờ kiểm tra provider | Tài khoản và quyền API, model ID/schema, quota, URL input được model chấp nhận, thời hạn URL/kết quả, ACL/CDN, retention, xóa, điều khoản/giấy phép model và giá thực tế. |
| Chờ quyết định dự án | Model/tính năng cuối, số lần thử và giới hạn chi phí sản phẩm, quyền sử dụng media, thông báo/chấp thuận xử lý dữ liệu và chính sách Talent chưa thành niên. Theo dõi trong finding/Q&A hiện hành, không mở câu hỏi trùng. |

Nguồn dự án phải được ghi đúng phiên bản/vị trí/hash trong hồ sơ rà soát hiện hành; tài liệu agent spec này là tài liệu dẫn xuất. Không tự gán ngày thư mục thành ngày phê duyệt. EXT24 không phải phê duyệt thương mại.

## 3. Luồng tích hợp đề xuất

1. PWA tải ảnh/video lên bucket Supabase Storage riêng theo [đặc tả Storage](../supabase-storage-agent-spec/HUONG_DAN_TICH_HOP_VI.md), rồi gọi API backend để yêu cầu tạo video.
2. Backend xác thực quyền sở hữu và trạng thái generation, kiểm tra quota/policy đã cấu hình, tạo một generation nghiệp vụ và job nội bộ. Không gửi khóa fal.ai xuống trình duyệt.
3. Worker cấp signed URL Supabase ngắn hạn cho đúng object input. Chỉ gửi URL nếu schema model đã chọn nhận URL và endpoint fal có thể truy cập URL qua HTTPS. Kiểm tra thử URL ký với model thật; không giả định mọi model nhận cùng kiểu URL, định dạng, dung lượng hoặc thời hạn.
4. Worker gửi request qua fal queue API/SDK và lưu `request_id` ngay khi được chấp nhận. Request async phù hợp với tác vụ dài; không giữ HTTP request từ người dùng mở để đợi inference.
5. fal gọi webhook khi tác vụ hoàn tất. Webhook xác thực chữ ký trên raw request body, ghi inbox bền vững và trả 2xx nhanh. Worker xử lý inbox idempotent, lấy kết quả queue khi còn khả dụng, tải file an toàn, kiểm tra MIME/size, rồi lưu vào Storage.
6. Backend chỉ đánh dấu generation `succeeded` sau khi object output được lưu và kiểm tra xong. URL CDN của fal là URL provider, không dùng làm URL lưu lâu dài trong sản phẩm. Trả nội dung qua cơ chế truy cập Storage phù hợp quyền người dùng.
7. Luồng đăng/chia sẻ (nếu sau này được duyệt) chỉ nhận asset đã sẵn sàng và đã qua kiểm tra/quy trình duyệt tương ứng.

```mermaid
sequenceDiagram
  participant P as PWA
  participant A as API
  participant D as DB
  participant W as Worker
  participant S as Supabase Storage
  participant F as fal.ai Queue
  P->>A: yêu cầu generation
  A->>D: tạo generation/job
  A-->>P: generationId + trạng thái
  W->>S: tạo signed URL input ngắn hạn
  W->>F: submit model request + webhook URL
  F-->>A: webhook hoàn tất
  A->>D: xác minh + ghi inbox bền vững
  A-->>F: 2xx sau khi lưu inbox
  W->>F: lấy kết quả theo request_id
  W->>S: lưu output đã kiểm tra
  W->>D: cập nhật trạng thái và tham chiếu asset
```

## 4. Queue, trạng thái và xử lý lặp

fal Queue có trạng thái provider riêng (`IN_QUEUE`, `IN_PROGRESS`, `COMPLETED` và lỗi); webhook dùng kết quả `OK` hoặc `ERROR`. Ánh xạ các trạng thái này sang trạng thái nội bộ, không dùng lẫn tên trạng thái của hai giao thức. Lưu `request_id`, model ID/version nếu có, thời điểm submit và correlation metadata cần thiết.

Trạng thái nội bộ đề xuất: `queued → submitting → submitted → processing → succeeded | failed | cancelled | submission_unknown | reconciliation_required`. Chuyển trạng thái có kiểm soát và lưu lịch sử sự kiện. `submission_unknown` dùng khi request timeout sau khả năng provider đã nhận nhưng ứng dụng chưa nhận được `request_id`; phải reconcile theo khả năng có sẵn hoặc đưa ra xử lý thủ công. Tài liệu hiện có không thiết lập bảo đảm idempotency cho thao tác submit; không retry mù trong tình huống này vì có thể tạo tác vụ/chi phí thứ hai.

`request_id` là khóa chống xử lý webhook lặp ở ứng dụng, không chứng minh submit được dedupe. Ghi event vào inbox có unique key thích hợp, xác thực trước khi ghi, acknowledge sau khi dữ liệu được lưu bền vững. Có thể nhận callback trùng/out-of-order; handler phải chịu được. fal retry webhook khi không nhận phản hồi 2xx; do đó handler không nên tải video hoặc chạy công việc dài trước khi acknowledge. Nếu webhook bị lỡ, reconciler có thể truy vấn status/result trong khoảng thời gian fal còn giữ kết quả.

Retry tự động của queue cho các điều kiện provider nêu trong tài liệu không đồng nghĩa ứng dụng nên gửi lại request mới. Retry, hủy và trạng thái hoàn tất phải lưu bằng chứng provider; `cancel` chỉ là best effort nếu endpoint/model hỗ trợ, không báo `cancelled` khi chưa được xác nhận.

## 5. Xác minh webhook và bảo vệ endpoint

- Dùng quy trình xác minh chính thức fal.ai: lấy các header chữ ký được tài liệu liệt kê; dùng raw body nguyên bytes; tra khóa public từ JWKS chính thức; tính SHA-256 body; dựng chuỗi ký đúng định dạng và kiểm Ed25519. Không parse rồi serialize JSON lại trước khi tính hash.
- Kiểm tra timestamp trong cửa sổ dung sai do fal công bố, chữ ký, định dạng header, kích thước body và `request_id`; chống replay/duplicate bằng inbox bền vững. Cache JWKS có thời hạn và làm mới khi key id chưa biết.
- Callback cần HTTPS có thể truy cập công khai. Tài liệu fal không gửi webhook tới địa chỉ private/loopback; URL callback phải là URL cuối vì redirect có thể làm delivery thất bại.
- Handler chỉ xác nhận đã nhận sau khi inbox được commit. Lỗi DB trả lỗi để provider retry; lỗi công việc downstream được retry nội bộ từ inbox.
- Không tin URL, đường dẫn object hoặc metadata trong payload trước khi kiểm tra. Khi tải media, giới hạn host/redirect/size/time và validate loại file; không biến URL do người dùng/model cung cấp thành fetch tùy ý (SSRF).

## 6. Media, signed URL, quyền truy cập và retention

- Input của Supabase phải là signed URL thời hạn ngắn, chỉ cấp đúng object và chỉ cho worker dùng. Signed URL là bearer credential: không ghi nguyên giá trị vào log/trace. Thời hạn phải dài đủ để queue/model lấy input; đo với model thật và xử lý trường hợp URL hết hạn.
- Khả năng dùng signed URL Supabase cho input là một lựa chọn tích hợp có điều kiện, không phải bảo đảm chung cho mọi model. Mỗi endpoint có schema riêng; xác nhận field URL, khả năng fal/model tải URL HTTPS, redirect, dung lượng và định dạng bằng model reference chính thức và staging.
- fal tách lưu request payload khỏi lưu media trên CDN. Theo tài liệu hiện tại, payload trong request history mặc định được lưu 90 ngày; `X-Fal-Store-IO: 0` tắt phần lưu payload request-history. Header này **không** tự xóa file input/output CDN, log của ứng dụng/model, hoặc dữ liệu do ứng dụng lưu.
- Media tải lên/tạo ra được lưu trên fal CDN; FAQ của fal nói media output có sẵn ít nhất 7 ngày theo mặc định. Cấu hình lifecycle/expiration riêng bằng `X-Fal-Object-Lifecycle-Preference` hoặc làm việc với account team; tải output về kho của sản phẩm sớm. Xác minh chính sách/khả năng xóa thực tế.
- Tài liệu fal ghi URL media công khai theo mặc định, ai có URL đều có thể đọc đến khi hết hạn. Nếu cần riêng tư, đặt ACL `initial_acl` phù hợp khi tạo file; cài lifecycle cùng header khi cần. ACL file input được thiết lập lúc upload input; header của request inference không hồi tố ACL input đã upload.
- Chỉ dùng `X-Fal-Store-IO: 0` hoặc lifecycle header không đủ để tuyên bố ZDR. ZDR không bật mặc định và cần account team xác nhận phạm vi model/endpoint, payload, media CDN và logs. Không gửi dữ liệu thật trước khi điều kiện dữ liệu/quyền đã được giải quyết.
- Ưu tiên tải output về bucket riêng rồi phục vụ theo quyền truy cập của ứng dụng. Nếu dùng file fal private, phải chứng minh worker có thể lấy file theo cơ chế token/signed read URL chính thức mà không đưa FAL key vào browser.

## 7. Khóa, chi phí và cấu hình

`FAL_KEY` là secret backend, lưu trong secret manager, có quyền tối thiểu phù hợp; không đưa vào FE, `NEXT_PUBLIC_*`, log, prompt hay DB dạng rõ. Dùng credential và callback tách biệt theo môi trường. Chỉ định model bằng cấu hình đã duyệt, không tự động fallback sang model khác có giá/điều khoản khác.

Đơn vị tính và giá khác nhau theo model, có thể thay đổi. Đọc model page/pricing API hoặc hóa đơn hiện tại; không hard-code số liệu từ slide vào runtime. Ghi provider request ID, model, ước lượng và actual nếu có; biểu diễn rõ giá trị chưa biết. Áp quota/concurrency/timeout và hạn mức ngân sách từ cấu hình. Lỗi 5xx, queue wait, inference error và việc có tính phí phải xử lý theo tài liệu/response và account thực tế, không tự suy rộng một quy tắc phí chung.

Tên env đề xuất, cần đồng bộ với ứng dụng khi triển khai:

```dotenv
FAL_KEY=<secret>
FAL_WEBHOOK_BASE_URL=https://api.example.invalid/api/v1/webhooks/fal
FAL_DEFAULT_MODEL=<model-id-duoc-duyet>
FAL_MAX_CONCURRENCY=<gioi-han-da-xac-minh>
FAL_JOB_TIMEOUT_SECONDS=<gioi-han-da-do>
```

## 8. Tài liệu fal.ai chính thức

- [Queue API](https://fal.ai/docs/model-apis/model-endpoints/queue) — submit, status/result, queue request ID và xử lý tác vụ bất đồng bộ.
- [Webhooks](https://fal.ai/docs/model-apis/model-endpoints/webhooks) — header/chữ ký, JWKS, xác minh, status, retry và yêu cầu endpoint callback.
- [Data Retention & Storage](https://fal.ai/docs/documentation/model-apis/media-expiration) — request-history retention, CDN lifecycle, xóa và giới hạn của `X-Fal-Store-IO`/ZDR.
- [File Access Controls](https://fal.ai/docs/documentation/model-apis/file-access-controls) — ACL public/private, quyền file input/output và URL/token đọc file.
- [Authentication](https://fal.ai/docs/documentation/setting-up/authentication) — API key và cách bảo vệ credential.
- [Reliability](https://fal.ai/docs/documentation/model-apis/inference/reliability) — retry/độ tin cậy của queue và lỗi provider.
- [Pricing](https://fal.ai/docs/documentation/model-apis/pricing) — đơn vị billing và nguồn tra giá model.
- [FAQ](https://fal.ai/docs/documentation/model-apis/faq) — thời hạn CDN mặc định, URL public, billing và license theo model.
- [Model API reference](https://fal.ai/docs/model-apis) — tìm schema đúng của endpoint/model được chọn. Đây là phần bắt buộc phải chốt theo model; spec này không giả định schema cụ thể.

Các trang trên là tài liệu provider chính thức. Điều khoản, license, ZDR và cấu hình thực tế của account vẫn cần kiểm tra riêng trước khi bật production.

## 9. Điều kiện trước production

Chưa bật production cho đến khi model/schema/license và giá được kiểm; input URL Supabase đã thử trên model thật; luồng webhook/chữ ký/retry/inbox/reconciliation đạt; output private được lưu vào Storage và kiểm soát quyền; account team làm rõ retention/ZDR nếu cần; và các quyết định dự án về quyền media, dữ liệu, người chưa thành niên, commercial scope và chi phí có chủ sở hữu/phê duyệt phù hợp. Checklist kỹ thuật ở [CA_KIEM_THU_VI.md](CA_KIEM_THU_VI.md).
