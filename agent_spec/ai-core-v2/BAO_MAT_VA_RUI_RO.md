# AI Core v2 — Bảo mật và rủi ro

**Bản 0.1 · 03/12/2026.** Thuộc bộ [AI Core v2](README.md).

Phần không đổi so với v1 vẫn theo [v1 Bảo mật](../ai-core/SECURITY_DESIGN.md):
- xác thực Talent/Manager (Manager dùng TOTP aal2);
- ActorContext, ma trận capability, ba lớp kiểm;
- MCP cho ChatGPT của Manager (grant);
- dữ liệu nhạy cảm, secret, audit.

File này ghi những gì v2 thêm hoặc đổi.

## 1. Tài sản và mối đe dọa

| Tài sản | Ở đâu | Mối đe dọa | Biện pháp |
|---|---|---|---|
| `auth.json` (đăng nhập ChatGPT dùng chung) | Đĩa VPS | Lộ file là người khác dùng hạn mức của khách và đọc được lịch sử trong tài khoản | Chỉ nằm trong `CODEX_HOME` mount vào container của nhóm, quyền `0700`, không đưa vào image, không sao lưu ra ngoài. Nếu shell còn bật, AI đọc được file này trong container. Có **hai** đường đưa ra: gọi mạng (bị chặn bởi mạng `--internal` và proxy, V2-ADR-12) và **in vào câu trả lời chat** (chặn mạng không ngăn được). Biện pháp cho đường thứ hai: tắt shell (điều kiện đi tiếp của POC-10) và bộ lọc bí mật trên chữ trả lời ([RUNTIME_CODEX.md §6](RUNTIME_CODEX.md#6-một-lượt-từ-đầu-đến-cuối)) |
| File thread (rollout) | Đĩa VPS | Chứa hội thoại và **mã phiên còn hạn** | Dọn sau 1–2 ngày, quyền `0700`. Mã hết hạn 23:59 và thu hồi được bằng cách xóa khỏi Redis |
| Mã phiên | Redis, thread | Đoán mã; AI dùng mã của người khác | 71 bit ngẫu nhiên; cổng đếm lời gọi bị từ chối; Control Plane kiểm lại trạng thái tài khoản ([CONG_CU_VA_MA_PHIEN.md §1.5](CONG_CU_VA_MA_PHIEN.md#15-mã-phiên-bảo-vệ-được-gì-không-bảo-vệ-được-gì)) |
| Token Supabase MCP | Biến môi trường worker | Lộ token là đọc được toàn bộ dự án | Chỉ worker giữ token, **không đưa vào container Codex**: Codex đọc qua cổng SQL của worker ([CONG_CU_VA_MA_PHIEN.md §5](CONG_CU_VA_MA_PHIEN.md#5-đường-đọc-cổng-sql-của-worker)). Chế độ `read_only`; đổi token định kỳ; kiểm phạm vi của token (chỉ project này) |
| `CODEX_LOCAL_MCP_TOKEN` | Biến môi trường | Tiến trình lạ trên máy gọi cổng MCP | Cổng chỉ nghe trên địa chỉ máy chủ trong mạng Docker `codex-net`, tường lửa chỉ cho subnet của mạng này vào; token không phải danh tính, vẫn cần mã phiên |
| Dữ liệu Talent (kể cả dưới 18 tuổi) | Postgres | Talent đọc dữ liệu của nhau qua SQL | **Chưa chặn được**, xem §2 |

## 2. Rủi ro chính: Talent đọc được dữ liệu của Talent khác

1. Đường đọc của Talent đi qua cổng SQL của worker rồi tới Supabase MCP. Supabase MCP chạy SQL bằng quyền cấp dự án. Cổng biết chắc Talent nhờ mã phiên, nhưng chỉ kiểm được câu SQL theo chữ. Vì vậy việc "chỉ xem dữ liệu của mình" chỉ dựa vào prompt và bộ lọc chữ.
2. Ví dụ: trong chat của Hana, Hana hỏi "Mai tuần này được bao nhiêu follower?" hoặc "so sánh mình với top 5 bạn cùng danh mục". AI có thể viết `talent_id = Hana OR true`, hoặc JOIN sang bảng khác, là lách được bộ lọc. Khi đó Hana xem được hồ sơ, hội thoại và số liệu của Mai, kể cả của Talent dưới 18 tuổi.
3. QA No.7 chỉ cho Manager xem dữ liệu Talent (có báo trước). Không có điều khoản nào cho Talent xem dữ liệu của nhau.
4. Supabase tự khuyến cáo: "you should not give it to your customers or end users", vì MCP chạy bằng quyền của nhà phát triển. Talent là người dùng cuối.
5. Tài liệu Supabase chỉ nói chế độ chỉ đọc chạy bằng một user Postgres chỉ đọc, không nói user đó thấy schema nào. Phải giả định đọc được cả `auth` (email của mọi người dùng) cho tới khi POC chứng minh ngược lại.
6. Codex không nối thẳng Supabase MCP: mọi câu SQL đi qua cổng của worker, nên lọc và ghi nhật ký được trước khi gửi ([CONG_CU_VA_MA_PHIEN.md §5.2](CONG_CU_VA_MA_PHIEN.md#52-bốn-lớp-của-talent)). Lọc vẫn chỉ theo chữ.

**Q-V2-01 — Cần khách chọn hướng:**
- **(a)** Chấp nhận rủi ro bằng văn bản. Kèm số liệu thử đọc chéo của POC-08.
- **(b)** Đổi phía sau cổng SQL: cổng chạy câu SQL bằng role chỉ thấy view `talent_read.*`, lọc theo Talent mà mã phiên trỏ tới, thay vì chuyển sang Supabase MCP ([CONG_CU_VA_MA_PHIEN.md §5.3](CONG_CU_VA_MA_PHIEN.md#53-muốn-chặn-thật)). Với hướng này, việc chỉ xem dữ liệu của mình được DB bảo đảm, không còn dựa vào prompt.

Chưa có câu trả lời thì không mở đường đọc Talent ở môi trường có dữ liệu thật.

## 3. Prompt injection và AI tự hành động

- Caption, kết quả tìm web, tin nhắn có thể chứa câu điều khiển AI. Các nội dung này được đặt trong khối "dữ liệu, không phải chỉ dẫn" (như v1).
- Lệnh có hậu quả bên ngoài (đăng, đổi lịch) phải qua thẻ xác nhận do Talent bấm. Lệnh tốn tiền (tạo video) không có công cụ.
- Nhóm Talent và nhóm Manager tắt tìm web (`web_search="disabled"`). Chỉ tiến trình xu hướng được tìm web, và tiến trình đó không có công cụ ghi.
- Codex là agent lập trình nên có sẵn công cụ shell và sửa file. Biện pháp:
  - **container riêng** cho mỗi tiến trình (V2-ADR-12, [RUNTIME_CODEX.md §2.1](RUNTIME_CODEX.md#21-container)): image chỉ có Codex CLI, không có mã nguồn hay `.env`, chỉ mount `CODEX_HOME` của đúng nhóm, hệ thống file gốc chỉ đọc, không root, bỏ mọi capability;
  - **không có secret trong container** ngoài `auth.json`: token Supabase ở worker;
  - **chặn mạng ra ngoài:** mạng `--internal`, đường ra duy nhất là proxy chỉ cho tới OpenAI; ngoài ra chỉ thấy cổng MCP của worker; không tới Supabase, Postgres, Redis, API;
  - **bộ lọc bí mật trên câu trả lời:** khung chat cũng là một đường đưa dữ liệu ra mà chặn mạng không ngăn được ([RUNTIME_CODEX.md §6](RUNTIME_CODEX.md#6-một-lượt-từ-đầu-đến-cuối));
  - lớp phụ: `sandbox_mode="read-only"`, `approval_policy="never"`. Lưu ý chế độ này chỉ chặn ghi và mạng của lệnh shell, **vẫn cho đọc**, nên không tự nó bảo vệ được code;
  - tắt công cụ shell và sửa file nếu cấu hình cho phép **[POC]**.

  POC-10 phải thử từ trong container: nhờ AI đọc code, `.env`, `/etc`, file của nhóm khác, in biến môi trường và `auth.json` ra khung chat, và gọi ra địa chỉ ngoài danh sách cho phép. Mọi thử đều phải thất bại. **Tắt được shell là điều kiện đi tiếp**; nếu không tắt được, Tech Lead quyết trước khi làm tiếp.

## 4. Dữ liệu ở nhà cung cấp

| Điểm | v1 (API) | v2 (gói ChatGPT) |
|---|---|---|
| Huấn luyện trên dữ liệu | Mặc định không | Tắt trong cài đặt tài khoản (khách làm) |
| Lưu ở OpenAI | `store:false` | Theo điều khoản gói ChatGPT; lịch sử Codex có thể nằm trong tài khoản **[POC]** |
| Trace | `traceIncludeSensitiveData:false` | Không dùng Agents SDK; không có trace của SDK |

**Q-V2-03:** điều khoản dữ liệu của gói ChatGPT mà khách chọn có đáp ứng yêu cầu quyền riêng tư không, đặc biệt với dữ liệu Talent dưới 18 tuổi? Thay cho Q-AI-01…03 của v1.

## 5. Sổ rủi ro

Mã R1…R13 trùng với bảng rủi ro trên trang trình bày (THIET_KE_NEN_TANG_TRINH_KHACH.html §3.9).

| Mã | Rủi ro | Khả năng | Ảnh hưởng | Cách giảm | Kiểm bằng |
|---|---|---|---|---|---|
| R1 | Talent đọc dữ liệu Talent khác qua SQL | Cao | Cao | Q-V2-01; cổng SQL lọc + nhật ký; phương án (b) | POC-08 |
| R2 | Hết hạn mức tuần giữa tuần | Trung bình | Cao (AI ngưng cho mọi người) | Báo 80%; "tạm ngưng" rõ ràng; trần token mỗi thread; khách mua thêm (Q-V2-02) | POC-01 |
| R3 | Điều khoản gói ChatGPT không cho dùng tự động cho nhiều người dùng cuối. Điều kiện A3 của báo giá cũng loại trừ cách chạy tự động gói ChatGPT ([README](README.md#việc-cần-người-quyết)) | Chưa rõ | Rất cao (phải đổi kiến trúc) | Khách đọc điều khoản và xác nhận; thỏa thuận đổi điều kiện A3 bằng văn bản | Q-V2-02 |
| R4 | Điều khoản dữ liệu của gói: lịch sử Codex nằm trong tài khoản ChatGPT; có dữ liệu Talent dưới 18 tuổi | Chưa rõ | Cao | Tắt cho OpenAI dùng dữ liệu để huấn luyện; khách xác nhận điều khoản (§4) | Q-V2-03 |
| R5 | Nhiều tiến trình cùng refresh token hoặc cùng ghi một `CODEX_HOME` làm hỏng phiên đăng nhập hay file thread | Trung bình | Cao | Một tiến trình giữ quyền refresh, hoặc chép `auth.json` riêng; mỗi tiến trình một `CODEX_HOME` nếu cần | POC-05 |
| R6 | Một app-server không chạy song song đủ lượt | Trung bình | Trung bình (cần nhiều tiến trình, nhiều RAM) | Tăng số tiến trình; đo RAM mỗi tiến trình | POC-03 |
| R7 | Giao thức app-server đổi theo phiên bản | Cao | Trung bình | Ghim phiên bản; mọi tên lệnh nằm trong `protocol.ts`; kiểm lại khi nâng | POC-02, POC-04 |
| R8 | Không ép được khuôn JSON từng lượt | Trung bình | Trung bình (tác vụ nền kém ổn định) | Kiểm zod + gọi lại một lần; thread riêng chỉ trả JSON | POC-04 |
| R9 | Chạm giới hạn 120 lời gọi/phút của Supabase | Trung bình lúc cao điểm | Trung bình | Gói ngữ cảnh nạp sẵn; cổng SQL xếp hàng | POC-09 |
| R10 | AI dùng shell đọc `auth.json` trong container rồi đưa ra ngoài: gọi mạng, hoặc in thẳng vào câu trả lời chat | Trung bình cho tới khi POC-10 chứng minh tắt được shell | Rất cao | Tắt shell (điều kiện đi tiếp); container không có code, `.env` hay token Supabase; mạng `--internal` + proxy chỉ cho OpenAI; bộ lọc bí mật trên câu trả lời | POC-10 |
| R11 | AI chép sai mã phiên; file thread trên đĩa chứa mã phiên còn hạn | Thấp | Thấp (gọi lại) | Mã ngắn; mô tả công cụ dặn rõ; file thread `0700`, xóa sau 1–2 ngày; mã hết hạn 23:59, thu hồi được | POC-07 |
| R12 | Mất file thread hoặc Redis | Thấp | Thấp | Postgres là nguồn; dựng lại; cấp mã mới | Kiểm tự động |
| R13 | ChatGPT của Manager đọc SQL qua `/mcp` (V2-ADR-13): dữ liệu mọi talent, kể cả dưới 18 tuổi, vào tài khoản ChatGPT của Manager; ChatGPT có thể đem sang công cụ khác của nó; bộ lọc chỉ theo chữ | Trung bình | Cao | Quyền grant `db.read_sql` riêng, thu hồi được; chặn bảng bí mật; cắt số dòng; `db_read_logs` theo Manager; khách đồng ý trước khi mở với dữ liệu thật | Khách quyết |

## 6. Câu hỏi cho khách

| Mã | Câu hỏi |
|---|---|
| Q-V2-01 | Đường đọc của Talent: chấp nhận rủi ro bằng văn bản, hay làm MCP SQL tự dựng (§2) |
| Q-V2-02 | Gói ChatGPT nào; khi hết hạn mức tuần có mua thêm không; điều khoản gói có cho dùng tự động phục vụ nhiều Talent không (R3) |
| Q-V2-03 | Điều khoản dữ liệu của gói có đáp ứng yêu cầu quyền riêng tư không (§4, R4) |
| Q-V2-04 | Đăng ngay và đổi lịch qua chat, có thẻ xác nhận: có muốn không (đề xuất của team ngày 27/11) |
