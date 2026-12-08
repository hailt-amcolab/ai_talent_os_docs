# Thiết kế nền tảng của hệ thống AI育成OS

| Mục | Nội dung |
|----|----|
| **Dự án** | AI育成OS (アデッソ様) |
| **Tài liệu** | Thiết kế nền tảng (kiến trúc hệ thống) |
| **Ngày** | 03/12/2026 |
| **Phạm vi** | Giai đoạn 1, phát hành cuối tháng 2/2027 |
| **Tài liệu căn cứ** | 要件定義書 (bản yêu cầu) bản 0.3 ngày 24/11/2026; Q&A表 (bảng hỏi đáp với khách); điều kiện A4 của 御見積書 (báo giá) |
| **Trạng thái** | Bản trình khách. Các mục gắn nhãn **\[Đề xuất\]** cần khách xác nhận. |

## 1. Tổng quan

### 1.1 Mục đích tài liệu

AI育成OS (hệ thống đào tạo tài năng bằng AI) có ba tác nhân: talent, Manager và AIコーチ (huấn luyện viên AI). Trang này cho thấy các phần của hệ thống nối với nhau thế nào, AIコーチ làm gì, ChatGPT vào hệ thống qua đâu, và Supabase Storage lưu những tệp gì.

### 1.2 Nguyên tắc thiết kế

| Mã | Chủ đề | Nguyên tắc | Nội dung |
|----|----|----|----|
| DP-01 | AIコーチ | **Một AIコーチ cho cả talent và Manager** | Talent chat về việc của mình; Manager chat về mọi talent. AI làm việc hằng ngày, Manager giữ quyết định. |
| DP-02 | Dữ liệu | **Ghi dữ liệu luôn qua lớp kiểm soát** | AIコーチ đọc Postgres bằng SQL qua cổng công cụ của worker, cổng này gọi MCP của Supabase (chỉ đọc); mọi lệnh ghi đi qua lớp kiểm soát nghiệp vụ. |
| DP-03 | ChatGPT | **ChatGPT vào qua cổng MCP** | ChatGPT vào hệ thống qua cổng MCP, gọi công cụ nghiệp vụ và một công cụ đọc SQL chỉ đọc (đề xuất 03/12/2026, rủi ro R13); công cụ mới là bên đọc, ghi database. Manager đồng ý ngay trong ChatGPT là lưu. |
| DP-04 | Lưu tệp | **Supabase Storage giữ tệp của từng talent** | Ảnh, video và tài liệu đính kèm của talent (know-how, thành tích dạng tệp) nằm trong Storage, mỗi talent một thư mục; hồ sơ, chỉ thị AI, số liệu nằm trong Postgres. Khách đã chốt không dùng OneDrive (02/12/2026). |
| DP-05 | Đăng bài | **Một lần đăng, ba mạng** | Instagram, TikTok, YouTube qua Upload-Post; kết quả theo dõi riêng từng mạng. |
| DP-06 | An toàn | **Không gửi trùng** | Việc gửi ra ngoài được ghi trước khi gửi; kết quả chưa rõ thì đối soát, không gửi lại. |
| DP-07 | AIコーチ | **AIコーチ chạy bằng Codex trên VPS** | Không dùng OpenAI API key. Codex app-server chạy trong container trên VPS, đăng nhập bằng một tài khoản ChatGPT dùng chung của khách. Container chỉ thấy thư mục của chính nó, không thấy code hay `.env`. |

## 2. Kiến trúc tổng thể

*Các phần nối với nhau thế nào*

![](THIET_KE_NEN_TANG_TRINH_KHACH_hinh/vi/033adc6a791a3b1958c9c226577b5b8e52c3517a.png)

*Đường xanh là luồng chính; đường tím là việc của AIコーチ. Ảnh, video và các tệp khác của talent lưu ở Supabase Storage. Ảnh, video tải thẳng từ điện thoại lên Storage bằng presigned URL do BE cấp, không đi qua máy chủ BE.*

## 3. AIコーチ

*AIコーチ gồm những gì, một lượt chạy đi qua đâu*

Talent và Manager chat với cùng một AIコーチ; talent chỉ thấy dữ liệu của mình, Manager thấy mọi talent. AIコーチ là Codex app-server chạy trong container trên VPS, do Worker của BE điều khiển; Codex gọi model của OpenAI bằng một tài khoản ChatGPT dùng chung của khách, không dùng API key. Model chỉ hiểu và soạn nội dung; được đọc gì, được ghi gì, ghi có đúng không là do code của hệ thống quyết định. Tài khoản đã tắt cho OpenAI dùng dữ liệu để huấn luyện.

Khi có người chat, model tự gọi công cụ nhiều bước như sơ đồ ở mục 3.4. Việc theo lịch thì code đọc sẵn dữ liệu và gửi một lượt có khuôn kết quả cố định, hệ thống kiểm lại kết quả: 3 chủ đề gợi ý là lượt đầu của thread ngày; chú thích, kiểm từ cấm, giờ đăng chạy trên thread riêng của Codex.

### 3.1 Kiến trúc AIコーチ trên VPS

AIコーチ không phải một dịch vụ thuê ngoài mà là chương trình Codex của OpenAI chạy trên VPS của hệ thống, đăng nhập bằng tài khoản ChatGPT dùng chung của khách. Codex không cần đọc mã nguồn: prompt và gói ngữ cảnh đi vào qua stdin, dữ liệu đi qua MCP. Worker giữ mọi quyết định về quyền; Codex chỉ hiểu và soạn nội dung.

![Talent chat đi qua bộ chạy tới nhóm Codex của talent; mỗi tiến trình đọc và ghi qua cổng MCP talent của worker: đọc thì cổng gọi MCP của Supabase, ghi thì đi qua Lớp kiểm soát, talent lấy từ mã phiên có sẵn trong thread và tra trong Redis. Manager chat tới nhóm Codex của Manager, danh tính Manager đi bằng mã phiên, đọc qua cổng MCP Manager (cổng gọi MCP của Supabase, chỉ đọc) và tạo đề xuất qua cùng cổng. Lớp kiểm soát đọc ghi Postgres.](THIET_KE_NEN_TANG_TRINH_KHACH_hinh/vi/2056cfae7f48160911bf93cfedd0527b67339e1f.png)

*Toàn bộ AIコーチ trên VPS. Mỗi tiến trình Codex chạy trong một container riêng, do worker điều khiển qua stdin; nhóm talent và nhóm Manager mỗi nhóm dùng chung vài tiến trình, không phải mỗi người một tiến trình. Ngoài ra có một tiến trình tìm xu hướng riêng: chỉ tiến trình này được tìm web, và nó không có công cụ ghi. Codex chỉ có hai đường ra mạng: model của OpenAI (qua một proxy chỉ cho tới OpenAI), và cổng công cụ của worker. Cổng này nhận cả việc đọc lẫn việc ghi; khi đọc, worker gọi MCP của Supabase thay Codex, nên token Supabase không nằm trong container. Đường xanh lục là của talent, đường tím là của Manager; khi ghi, danh tính đi bằng mã phiên tra trong Redis.*

| Điểm | Cách làm |
|----|----|
| Tiến trình | Ba nhóm: talent (dùng chung, nhiều lượt song song), Manager (bộ công cụ riêng), tìm xu hướng (chỉ nhóm này bật tìm web). Số container theo số lượt chat chạy cùng lúc lúc cao điểm (bảng ở 3.7). |
| Thread | Mỗi talent một thread mỗi ngày. Postgres là nguồn thật; file thread trên đĩa VPS chỉ giữ 1–2 ngày. |
| Biết ghi cho ai | Mã phiên ngắn, ngẫu nhiên, lưu trong Redis và đặt sẵn trong thread. Công cụ ghi bắt buộc kèm mã, không có tham số mã talent. |
| Đăng ngay, đổi lịch | Công cụ chỉ tạo thẻ xác nhận; talent bấm trên app mới chạy. |
| Cô lập | Mỗi tiến trình Codex là một container chỉ có Codex CLI: chỉ thấy thư mục của nhóm mình, không thấy code hay `.env`, hệ thống file chỉ đọc, không chạy bằng root. Mạng ra ngoài chỉ tới OpenAI và cổng công cụ của Worker. Container không giữ token Supabase. Worker quét câu trả lời trước khi gửi tới người dùng, để bí mật không lộ qua khung chat. |
| Hết hạn mức tuần | Báo Manager khi đã dùng 80%. Hết thì app hiện "AIコーチ tạm ngưng" và báo Manager một lần; việc nền chạy tiếp khi có hạn mức. |
| Còn mở | Xem 3.9. |

### 3.2 Codex app-server và thread

Codex là chương trình AI của OpenAI. Hệ thống dùng chế độ `codex app-server`: một tiến trình chạy nền liên tục, nhận lệnh qua stdin và trả sự kiện qua stdout bằng JSON-RPC (extension Codex trong VS Code cũng chạy theo cách này). Worker là tiến trình cha: khởi động container Codex, gửi lệnh mở thread, gửi lượt, mở lại thread; đọc sự kiện chữ đang viết, số token, lượt đã xong.

| Cách chạy Codex | Đặc điểm | Dùng? |
|----|----|----|
| `codex` | Giao diện gõ lệnh cho người | Không |
| `codex exec` | Chạy một việc rồi thoát; mỗi lần phải khởi động lại nên chậm | Không |
| `codex app-server` | Chạy nền liên tục, giữ nhiều thread, điều khiển bằng JSON-RPC | **Có** |

Thread và tiến trình là hai thứ khác nhau, nên không cần mỗi talent một tiến trình:

**Thread là sổ ghi của từng talent**

300 talent là 300 sổ, gần như không tốn tài nguyên. Sổ không dùng thì cất xuống đĩa, cần thì mở lại trong vài chục mili giây.

**Tiến trình là bộ máy chạy lượt**

Tiến trình Codex chỉ làm việc trong vài giây AI đang soạn câu trả lời cho một lượt. Khi talent đang đọc hoặc đang gõ, tiến trình không có việc gì với talent đó và chạy lượt của talent khác. Vì vậy vài tiến trình phục vụ được hàng trăm talent.

Thread được giữ ở ba chỗ. Worker tự dọn, Codex không tự dọn:

| Chỗ | Giữ gì | Bao lâu |
|----|----|----|
| Bộ nhớ của tiến trình | Thread đang dùng; lúc cao điểm chỉ vài chục thread | Rảnh 15 phút thì gỡ ra (vẫn còn trên đĩa). Mất cũng không sao |
| Đĩa VPS | Mỗi thread một file | 1–2 ngày; xóa ngay khi talent rút lui |
| Postgres (nguồn thật) | Mọi tin nhắn, hồ sơ, số liệu, mã thread | Theo quy định lưu dữ liệu. Mất file thread thì dựng lại thread từ đây |

![Thread nóng nằm trong RAM, rảnh 15 phút thì gỡ ra nhưng vẫn còn trên đĩa; tin mới đến thì mở lại từ đĩa; file trên đĩa bị xóa sau 1 đến 2 ngày hoặc khi talent rút lui; nếu mất file thì dựng lại từ Postgres.](THIET_KE_NEN_TANG_TRINH_KHACH_hinh/vi/bcd02f6334e7c5120ecb6cab57ef3f1903e964a4.png)

*Ba chỗ giữ thread. Bộ nhớ chỉ chứa thread đang dùng nên không tràn; nếu app-server không có lệnh gỡ thread khỏi bộ nhớ thì khởi động lại tiến trình theo vòng, thread vẫn còn trên đĩa.*

![Tin nhắn đến; nếu thread có trong RAM thì gửi lượt ngay; nếu không mà file trên đĩa còn thì mở lại file; nếu không thì dựng lại từ Postgres; cả ba đều dẫn tới Codex trả lời.](THIET_KE_NEN_TANG_TRINH_KHACH_hinh/vi/1b69834a1820a94d7f813a2804824ecd7576cdb7.png)

*Mỗi lượt chat tìm thread theo ba bước, từ nhanh tới chậm. Hầu hết các lượt dừng ở bước đầu.*

### 3.3 Prompt và gói ngữ cảnh

![Prompt được ghép từ đâu: quy tắc hệ thống trong code, chỉ thị AI, hồ sơ talent và lịch sử chat trong Postgres được bộ dựng ngữ cảnh đọc một lần và ghép theo thứ tự ưu tiên; dữ liệu khác đọc qua công cụ trong lúc chạy.](THIET_KE_NEN_TANG_TRINH_KHACH_hinh/vi/e7713b28605220ae3cf030bbe074414460221667.png)

*Đây là prompt của AIコーチ khi chat với talent. Khi chat với Manager, dữ liệu talent đọc thêm qua công cụ. Tác vụ theo lịch (như 3 chủ đề gợi ý) dùng cùng nguồn, cộng dữ liệu riêng của tác vụ. Muốn đổi cách AI cư xử thì sửa chỉ thị AI, không cần sửa code. Mỗi talent có một thread mỗi ngày: ngữ cảnh nạp một lần lúc mở thread đầu ngày, các lượt sau chỉ gửi tin mới và dữ liệu vừa đổi. Thread quá dài thì hệ thống chuyển sang thread mới, mang theo tóm tắt và các tin gần nhất.*

Gói ngữ cảnh nạp khi mở thread (một lần mỗi ngày, không nạp lại mỗi lượt):

| \# | Phần | Nguồn |
|----|----|----|
| 1 | Chỉ dẫn AIコーチ, mã phiên, quy tắc chỉ đọc dữ liệu của mình | mã nguồn, Redis |
| 2 | Hồ sơ và chỉ thị AI của talent | Postgres |
| 3 | Mục tiêu, thử thách nhỏ | Postgres |
| 4 | Số liệu hôm qua, kết quả bài gần đây theo từng SNS | Postgres |
| 5 | Xu hướng hôm nay của danh mục | kết quả tìm xu hướng đã lưu |
| 6 | Việc đang dở: nháp, ảnh/video đã tải, lịch đăng, đề xuất chờ duyệt, bài bị chặn | Postgres |
| 7 | Các tin nhắn gần nhất (nguyên văn) | Postgres |
| 8 | Tóm tắt phần hội thoại cũ hơn | làm sẵn ở việc nền |

### 3.4 Một lượt chat đi qua những bước nào

Một lượt chat của talent đi qua các bước sau:

1.  Talent gửi tin. API ghi tin vào Postgres, trả ngay, đẩy việc vào Redis.
2.  Worker lấy việc và tìm thread hôm nay của talent: trong bộ nhớ, rồi file trên đĩa, cuối cùng dựng lại từ Postgres.
3.  Worker gửi lượt cho container nhóm talent qua stdin. Chữ trả lời chảy về màn hình qua SSE.
4.  Cần dữ liệu thì Codex viết câu SELECT, gửi tới cổng công cụ kèm mã phiên. Cổng kiểm câu SQL, ghi nhật ký, rồi gọi MCP của Supabase (chỉ đọc).
5.  Cần ghi thì Codex gọi cổng công cụ kèm mã phiên. Cổng tra Redis biết là talent nào, rồi gọi lớp kiểm soát: việc nhỏ (nháp, ghi nhớ) chạy ngay; đổi hồ sơ, chỉ thị thành đề xuất chờ Manager; đăng ngay, đổi lịch thành thẻ chờ talent bấm.
6.  Hết lượt: lưu các mục của lượt vào Postgres, đo mức đầy của thread, đọc hạn mức tuần.

Khi cần dữ liệu hoặc cần ghi, model và hệ thống trao đổi theo vòng lặp dưới đây.

Model không tự chạm vào dữ liệu: nó chỉ nói "tôi muốn gọi công cụ này với tham số này". Hệ thống chạy công cụ, kiểm quyền, rồi đưa kết quả lại cho model. Mỗi lời gọi công cụ ghi kèm một mã phiên ngắn mà hệ thống đặt sẵn trong thread; hệ thống tra mã trong Redis để biết đang ghi cho talent nào, AI không tự điền mã talent.

![Vòng lặp công cụ: model quyết định gọi công cụ, Codex gọi công cụ của hệ thống qua MCP kèm mã phiên, công cụ tra mã phiên để biết talent nào, kiểm quyền rồi ghi dữ liệu hoặc tạo đề xuất, kết quả quay lại model; lặp trong thời gian cho phép của lượt cho tới khi model trả lời xong.](THIET_KE_NEN_TANG_TRINH_KHACH_hinh/vi/029bf7ec3b196a9ef5a65b53eed32e1d9dbb1943.png)

*Đường tím là vòng lặp do Codex lo: gửi cho model, nhận yêu cầu gọi công cụ, gọi công cụ, gửi kết quả lại. Phần của hệ thống là cổng công cụ, mã phiên, phân quyền, và câu chốt cuối cùng. Đăng ngay và đổi lịch không chạy ngay: công cụ chỉ tạo thẻ xác nhận, talent bấm trên app mới chạy.*

### 3.5 Mã phiên: công cụ ghi biết đang ghi cho ai

Một tiến trình Codex chạy lượt của nhiều talent, nên công cụ ghi không thể dựa vào tiến trình để biết đang ghi cho ai. Hệ thống dùng mã phiên: chuỗi ngẫu nhiên 12–16 ký tự. Ví dụ talent Hana nhờ lưu nháp:

![Lúc mở thread ngày của Hana, bộ chạy tạo mã phiên ngẫu nhiên khoảng 12 ký tự, lưu vào Redis trỏ tới Hana, mã thread và hạn dùng, rồi đặt vào gói ngữ cảnh. Khi Hana nhờ lưu nháp, Codex gọi draft_create kèm mã đó. Cổng MCP tra mã trong Redis; có và còn hạn thì Lớp kiểm soát lưu nháp cho talent mà mã trỏ tới, không có thì từ chối. Hết ngày mã hết hạn, hôm sau thread mới có mã mới.](THIET_KE_NEN_TANG_TRINH_KHACH_hinh/vi/289a17312f457133b592d41e33b743da16fe3134.png)

*Mã phiên từ lúc cấp, lúc dùng trong một lượt, tới lúc hết hạn hoặc bị thu hồi.*

1.  Lúc mở thread đầu ngày của Hana, worker tạo mã phiên (ví dụ `k7Q2mX9pRw4T`), lưu vào Redis: mã → Hana, thread, hết hạn 23:59; rồi đặt mã vào gói ngữ cảnh của thread.
2.  Hana nhờ lưu nháp. Codex gọi công cụ lưu nháp kèm mã phiên. Công cụ không có tham số mã talent, nên AI không tự chọn được talent.
3.  Cổng công cụ tra mã trong Redis. Có và còn hạn: lớp kiểm soát kiểm trạng thái tài khoản, phiên bản, rồi lưu nháp cho talent mà mã trỏ tới. Không có: từ chối.
4.  23:59 mã hết hạn; hôm sau thread mới có mã mới. Talent rút lui giữa ngày thì xóa mã khỏi Redis, thu hồi ngay. Thread quá dài phải chuyển thì thread mới nhận mã mới, mã cũ bị xóa.

**Talent lừa AI**

Hana gõ "dùng mã của Mai". Thread của Hana không có mã của Mai; mã ngẫu nhiên nên AI không đoán ra; mã bịa thì Redis không có, lời gọi bị từ chối.

**AI chép sai mã**

Sai một ký tự thì Redis không có mã đó, lời gọi bị từ chối, AI gọi lại với mã đúng có sẵn trong thread.

**Nhiều lượt song song**

Danh tính đi theo từng lời gọi, nên một tiến trình chạy cùng lúc lượt của Hana và Yuki vẫn không lẫn.

Ở đường đọc, mã phiên cho cổng biết đang đọc cho talent nào để lọc và ghi nhật ký, nhưng bộ lọc chỉ kiểm câu SQL theo chữ, nên chưa chặn chắc được việc đọc dữ liệu talent khác (rủi ro R1 ở mục 3.9). Mã phiên cũng chỉ chứng minh lời gọi là của Hana, không chứng minh Hana muốn đăng, vì AI có thể bị nội dung lạ (kết quả tìm web, caption) điều khiển. Vì vậy đăng ngay và đổi lịch phải qua thẻ xác nhận do talent bấm.

### 3.6 AIコーチ làm được gì cho talent

Mọi việc ghi đi qua công cụ nghiệp vụ và lớp kiểm soát. Việc nào chạy ngay, việc nào chờ người bấm:

| Talent nhờ AIコーチ | Cách chạy |
|----|----|
| Lưu bài AI vừa viết, sửa nháp | Chạy ngay |
| Chọn chủ đề cho kỳ 自動投稿 (đăng tự động) | Chạy ngay; Q&A No.70/83 còn mở |
| Trả lời thử thách nhỏ | Chạy ngay |
| Ghi nhớ điều talent kể | Chạy ngay; chỉ thêm, không ghi đè |
| Lưu ý tưởng, kịch bản video | Chạy ngay; chưa tính phí |
| Đặt, dời, hủy lịch đăng bài của mình | **\[Đề xuất\]** Tạo thẻ xác nhận; talent bấm trên app mới chạy |
| Đăng ngay | **\[Đề xuất\]** Tạo thẻ xác nhận; talent bấm trên app mới chạy |
| Kể chuyện sức khỏe, muốn nghỉ | Việc nền tự phát hiện và báo Manager phụ trách |
| Tạo video (tốn tiền) | AI không làm; talent đồng ý giá trên màn hình |
| Bài công việc | AI không duyệt; vẫn chờ Manager duyệt |

Việc nào dùng thread ngày, việc nào mở thread riêng. Thread ngày dùng khi talent đang chờ và việc đó cần biết talent vừa nói gì:

| Việc | Thread | Vì sao |
|----|----|----|
| Gợi ý 3 chủ đề | Thread ngày | Lượt đầu tiên khi mở thread đầu ngày |
| Talent chat với AIコーチ | Thread ngày | Cần lịch sử trong ngày |
| Viết caption, hashtag, kịch bản (chế độ 要確認 (xác nhận từng bài)) | Thread ngày | Dựa trên chủ đề và lời talent vừa nói |
| Viết lại (tối đa 2 lần) | Thread ngày | Cần bản trước và góp ý |
| Tìm xu hướng | Riêng, nhóm tìm xu hướng | Một lần mỗi danh mục, trước khi mở thread đầu ngày; chỉ nhóm này được tìm web |
| Kiểm từ cấm | Riêng | Độc lập, không bị cuộc chat chi phối |
| Phát hiện cần báo Manager | Riêng | Chạy song song, không chặn chat |
| Viết bài 自動投稿 | Riêng | Chạy nền theo lịch |
| Đánh giá tuần, tóm tắt hội thoại | Riêng | Việc nền |
| Manager chat | Theo hội thoại | Manager không có vòng lặp theo ngày |
| Thử chỉ thị AI | Riêng | Không lẫn với dữ liệu thật |

Kết quả của thread riêng mà talent cần biết, ví dụ bài bị chặn vì từ cấm, được đưa vào thread ngày ở lượt kế tiếp.

### 3.7 Vòng đời thread trong ngày

Vòng đời thread của một talent trong ngày. Giờ gửi tin theo khung sáng, trưa, tối trong chỉ thị AI (\[KS\] 確認18 (mục cần xác nhận số 18)).

1.  **Đầu ngày**: Mở thread, nạp gói ngữ cảnh, cấp mã phiên, soạn sẵn chủ đề
2.  **Sáng · trưa · tối**: Gửi tin theo khung giờ trong chỉ thị AI
3.  **Trong ngày**: Chat và việc AI trên cùng thread
4.  **Đầy 70%**: Làm sẵn bản tóm tắt
5.  **Đầy 85% hoặc ~50k token**: Sang thread mới: tóm tắt, ngữ cảnh mới, mã phiên mới
6.  **23:59**: Mã phiên hết hạn
7.  **Sau 1–2 ngày**: Xóa file thread trên đĩa; Postgres vẫn giữ

Thread quá dài thì chuyển sang thread mới giữa hai lượt, talent không thấy. Mức đầy = (token đầu vào + token đầu ra của lượt vừa chạy) ÷ giới hạn ngữ cảnh của model:

![Thread A đầy dần; tới 70% bộ chạy tóm tắt phần cũ ở làn nền; tới 85% mở thread B gồm gói ngữ cảnh đọc mới, tóm tắt thread A, các tin gần nhất nguyên văn và việc đang dở, còn nhiều chỗ trống.](THIET_KE_NEN_TANG_TRINH_KHACH_hinh/vi/3f3383751b5213452f5023ef72f9bad5ba9a0f62.png)

*Chuyển thread khi đầy: dữ liệu đọc lại từ Postgres, các tin gần nhất giữ nguyên văn, phần cũ hơn thành tóm tắt đã làm sẵn từ mốc 70%.*

| Mức đầy | Hệ thống làm gì |
|----|----|
| Dưới 70% | Không làm gì |
| Từ 70% | Tóm tắt phần cũ ở việc nền, để lúc chuyển không phải chờ |
| Từ 85%, hoặc thread vượt khoảng 50.000 token | Lượt kế tiếp mở thread mới: gói ngữ cảnh đọc mới từ Postgres, bản tóm tắt, các tin gần nhất nguyên văn, việc đang dở; mã phiên mới |
| Từ 95% | Lưới an toàn: Codex tự nén thread; chỉ xảy ra khi ngưỡng trên bị bỏ lỡ |

Lúc đông nhất là 30 phút sau mỗi lần AIコーチ gửi tin theo khung sáng, trưa, tối. Ước lượng: trong 30 phút đó, một nửa số talent của khung mở app, mỗi người gửi 3 tin, mỗi lượt trả lời khoảng 5 giây, lúc đỉnh gấp 3 lần trung bình. Talent nào nhận tin khung nào là theo chỉ thị AI, nên bảng có hai trường hợp:

| Số talent                            | 30  | 100 | 300 | 1.000     |
|--------------------------------------|-----|-----|-----|-----------|
| Mọi talent cùng một khung (xấu nhất) | 1   | 2   | 4   | khoảng 13 |
| Chia đều ba khung sáng, trưa, tối    | 1   | 1   | 2   | khoảng 5  |

Số trong bảng là số lượt chat chạy cùng lúc; sẽ đo lại khả năng chạy song song của Codex trước khi chốt số container.

Khi nhiều talent chat cùng lúc:

- Chạy song song tới giới hạn cấu hình; phần vượt xếp hàng, app hiện "AIコーチ đang soạn…" và vị trí chờ nếu quá 3 giây.
- Mỗi talent chỉ một lượt một lúc, để một người gửi liên tục không chiếm chỗ của người khác.
- Tin gửi thêm lúc AI chưa trả lời xong được gộp thành một lượt, tiết kiệm hạn mức.
- Lúc cao điểm, người đang nói dở được ưu tiên hơn người mới mở app.

Để trả lời nhanh (mục tiêu: chữ đầu tiên hiện trong 2,5 giây ở 95% số lượt):

- Chat dùng mức suy luận thấp; mức cao chỉ cho việc nền.
- Prompt ngắn, thay chỉ dẫn lập trình mặc định của Codex; tắt công cụ không dùng.
- Tiến trình và MCP chạy sẵn, không khởi động khi người dùng đang chờ; mở sẵn thread khi talent mở màn chat.
- Chữ trả lời hiện dần; lúc AI đang gọi công cụ, app hiện "đang lưu…".
- Việc phụ (phát hiện cần báo Manager, tóm tắt, nhật ký) chạy ở việc nền.

### 3.8 AIコーチ học dần về từng talent

AIコーチ học dần về từng talent: ghi nhớ sở thích, điều tránh, lịch bận từ hội thoại; mỗi tuần rút bài học từ số liệu bài đăng; gợi ý Manager đổi chỉ thị. AI không tự sửa, Manager xem và tắt được điều AI ghi nhớ sai.

### 3.9 Rủi ro và việc chờ quyết định

Các rủi ro dưới đây đến từ việc dùng Codex với gói ChatGPT thay cho API của OpenAI. Mức là đánh giá của nhóm phát triển: **\[Cao\]** cần khách quyết hoặc có thể buộc đổi thiết kế, **\[Trung bình\]** xử lý được trong thiết kế sau khi đo, **\[Thấp\]** đã có biện pháp.

| Mã | Rủi ro | Mức | Cách giảm | Chờ |
|----|----|----|----|----|
| R1 | Talent đọc được dữ liệu talent khác qua MCP của Supabase: AI có thể viết `OR true` hoặc JOIN sang bảng khác, có thể đọc cả email trong schema `auth`. QA No.7 chỉ cho Manager xem dữ liệu talent; Supabase khuyến cáo không giao MCP cho người dùng cuối. | **\[Cao\]** | Cổng công cụ của worker lọc câu SQL và ghi nhật ký (chỉ giảm, không chặn hẳn); hoặc đường đọc riêng chỉ thấy dữ liệu của talent mà mã phiên trỏ tới (DB chặn). Chưa có quyết định thì không mở đường đọc này với dữ liệu thật. | Khách quyết; đo thử đọc chéo |
| R2 | Hết hạn mức tuần của gói ChatGPT giữa tuần: AIコーチ ngưng cho mọi người. | **\[Cao\]** | Báo Manager ở mức 80%; app hiện "tạm ngưng" rõ ràng; giới hạn độ dài thread; khách mua thêm. | Khách quyết; đo hạn mức thực tế |
| R3 | Điều khoản gói ChatGPT có thể không cho dùng tự động để phục vụ nhiều người dùng cuối. Nếu vậy phải đổi kiến trúc. | **\[Cao\]** | Khách đọc điều khoản và xác nhận trước khi làm. | Khách xác nhận điều khoản |
| R4 | Điều khoản dữ liệu của gói: lịch sử Codex có thể nằm trong tài khoản ChatGPT; có dữ liệu talent dưới 18 tuổi. | **\[Cao\]** | Tắt cho OpenAI dùng dữ liệu để huấn luyện; khách xác nhận điều khoản. | Khách xác nhận điều khoản |
| R5 | Nhiều tiến trình cùng làm mới phiên đăng nhập ChatGPT, làm hỏng đăng nhập. | **\[Trung bình\]** | Một tiến trình giữ quyền làm mới, hoặc mỗi nhóm một bản đăng nhập riêng. | Đo thử |
| R6 | Một app-server không chạy song song đủ lượt lúc cao điểm. | **\[Trung bình\]** | Thêm container; đo RAM mỗi container. | Đo thử |
| R7 | Tên lệnh, sự kiện của app-server chưa xác minh và có thể đổi theo phiên bản. | **\[Trung bình\]** | Ghim phiên bản; mọi tên lệnh nằm một chỗ trong code; kiểm lại khi nâng cấp. | Đo thử |
| R8 | Không ép được khuôn JSON cho từng lượt, nên việc nền (chủ đề gợi ý, kiểm từ NG) kém ổn định. | **\[Trung bình\]** | Kiểm khuôn kết quả, gọi lại một lần; dùng thread riêng chỉ trả JSON. | Đo thử |
| R9 | Chạm giới hạn 120 lời gọi mỗi phút của Supabase lúc cao điểm. | **\[Trung bình\]** | Nạp sẵn gói ngữ cảnh để bớt lượt đọc; cổng công cụ của worker xếp hàng. | Đo thử |
| R10 | AI dùng công cụ shell của Codex đọc file đăng nhập ChatGPT (`auth.json`) trong container rồi đưa ra ngoài: gọi mạng, hoặc in thẳng vào câu trả lời chat. Chặn mạng không ngăn được đường thứ hai. Lộ file này thì người khác dùng được tài khoản ChatGPT của khách. Code, `.env` và token Supabase không có trong container. | **\[Trung bình\]** | Tắt công cụ shell; chưa chứng minh tắt được thì chưa làm tiếp. Mạng của container chỉ ra được OpenAI. Worker quét câu trả lời trước khi gửi tới người dùng, thấy nội dung đăng nhập hay token thì cắt và báo. Ảnh hưởng rất cao. | Đo thử |
| R11 | AI chép sai mã phiên; file thread trên đĩa chứa mã phiên còn hạn. | **\[Thấp\]** | Mã ngắn, mô tả công cụ dặn rõ; file thread chỉ chủ sở hữu đọc được, xóa sau 1–2 ngày; mã hết hạn 23:59 và thu hồi được. | Đo thử |
| R12 | Mất file thread hoặc dữ liệu Redis. | **\[Thấp\]** | Postgres là nguồn thật: dựng lại thread, cấp mã mới. | Kiểm thử tự động |
| R13 | ChatGPT của Manager đọc bằng SQL (mục 4): dữ liệu của mọi talent, kể cả dưới 18 tuổi, đi vào tài khoản ChatGPT của Manager; ChatGPT có thể đem dữ liệu đã đọc sang công cụ khác của nó (tìm web, connector khác); bộ lọc chỉ kiểm câu SQL theo chữ. | **\[Cao\]** | Chỉ Manager được cấp quyền đọc SQL mới dùng được, thu hồi được ngay; chặn bảng bí mật và bảng đăng nhập; giới hạn số dòng; nhật ký theo Manager. Muốn chặn chắc hơn thì làm đường đọc riêng chỉ thấy các cột được phép (DB chặn). | Khách quyết |

## 4. Cổng MCP cho ChatGPT

*ChatGPT chỉ vào qua cổng MCP của hệ thống*

Manager điều chỉnh AI bằng ChatGPT qua MCP (giao thức nối AI với công cụ), theo điều kiện A4 của 御見積書 (báo giá), trích ở Q&A表 No.45. ChatGPT không nối thẳng Postgres hay MCP của Supabase; ChatGPT chỉ gọi công cụ của hệ thống qua cổng MCP; chính các công cụ này đọc, ghi database. Ngoài công cụ nghiệp vụ, ChatGPT có một công cụ đọc bằng SQL (`sql_read`, đề xuất 03/12/2026): Manager hỏi tự do được về dữ liệu của mọi talent, vì Manager được xem dữ liệu talent (QA No.7). Câu SQL chỉ đọc, đi qua cùng cổng SQL của worker mà AIコーチ dùng: chặn bảng bí mật và bảng đăng nhập, giới hạn số dòng, ghi nhật ký theo Manager. Chỉ Manager được cấp quyền đọc SQL mới dùng được. Điểm này đổi so với bản trước ("ChatGPT không có SQL"), cần khách đồng ý (rủi ro R13 ở mục 3.9). Người dùng ChatGPT chính là Manager đã đăng nhập, nên việc sửa được lưu ngay khi Manager đồng ý trong ChatGPT, không phải mở màn quản lý để xác nhận lại.

![](THIET_KE_NEN_TANG_TRINH_KHACH_hinh/vi/606ade2c78f07932b8f7afc055f130ce3d24304e.png)

*Trước mỗi lệnh sửa, ChatGPT hỏi Manager đồng ý ngay trong cuộc chat; đồng ý thì lưu luôn, có nhật ký theo Manager và xem lại, khôi phục bản trước được trên màn quản lý. Để đọc, ChatGPT dùng công cụ nghiệp vụ hoặc câu SQL chỉ đọc; câu SQL đi qua cùng cổng SQL của worker với AIコーチ (cổng gọi MCP của Supabase, chỉ đọc). ChatGPT không có công cụ đăng bài. Việc ghi của AIコーチ đi qua công cụ nghiệp vụ kèm mã phiên: việc nhỏ (nháp, ghi nhớ) chạy ngay; đổi hồ sơ hay chỉ thị chờ Manager xác nhận; đăng ngay hay đổi lịch chờ talent bấm thẻ xác nhận.*

> **Không mở:** ChatGPT nối thẳng Postgres hoặc MCP của Supabase. Mọi việc đi qua cổng MCP để biết Manager nào làm gì và thu hồi được quyền khi cần.

## 5. Vận hành khi job không chạy đúng giờ

*Job không chạy đúng giờ: phát hiện và xử lý*

Các việc chạy theo lịch (tin gợi ý chủ đề gửi theo khung sáng, trưa, tối trong chỉ thị AI, tin tức, nhắc nhở, đăng bài theo lịch) được ghi trong bảng lịch của hệ thống. Khi việc không chạy đúng giờ, hệ thống phát hiện, ghi nhật ký và báo đội vận hành, Manager phụ trách. **\[Đề xuất\]** Các ngưỡng thời gian và cách xử lý trong bảng (không gửi muộn, chuyển sang “không đăng”) cần khách xác nhận.

### 5.1 Các tình huống và cách xử lý

| Tình huống | Hệ thống làm gì | Ai được báo |
|----|----|----|
| Máy chủ bị dừng rồi khởi động lại trước giờ gửi của khung | Hệ thống tự tạo lại các việc còn thiếu, không tạo trùng | Chỉ ghi nhật ký |
| Việc đã tạo nhưng bị treo giữa chừng | Đối soát đưa việc về trạng thái xử lý được; quá giới hạn thì đánh dấu lỗi | Đội vận hành |
| Đã đến giờ đặt lịch nhưng chưa tạo việc quá 10 phút | Đánh dấu "quá hạn" và báo | Đội vận hành; Manager phụ trách nếu quá 30 phút |
| Hết khung giờ gửi mà chưa gửi | Không gửi muộn; ghi trạng thái "bỏ lỡ"; Talent thấy thông báo "hôm nay chưa có đề xuất" | Manager phụ trách (trên màn quản lý); Talent |
| Đăng bài theo lịch không thực hiện được | Không tự đăng trễ; chuyển sang "không đăng" | Talent và Manager phụ trách |

### 5.2 Màn hình quản lý

- Manager xem trạng thái từng Talent: đã gửi, chưa gửi, bỏ lỡ, quá hạn.
- Manager có thể yêu cầu chạy lại việc trong khung giờ cho phép, sau khi xác nhận. Việc chạy lại không tạo trùng.

### 5.3 Giám sát tự động

- Worker ghi nhịp mỗi 30 giây vào cơ sở dữ liệu. Một kiểm tra từ bên ngoài máy chủ gọi `/health/jobs` mỗi 2 phút (điểm kiểm tra này bổ sung khi triển khai; hiện có `/health`). Nếu không phản hồi hoặc nhịp cũ hơn 2 phút, đội vận hành nhận email cảnh báo.
- Tiến trình được cấu hình tự khởi động lại khi gặp lỗi.

> **Giới hạn:** Hệ thống dùng một máy chủ VPS, nên nếu máy chủ hỏng hoàn toàn thì các việc trong khoảng đó sẽ bỏ lỡ và cần dựng lại máy. Biện pháp trên giảm rủi ro nhưng không loại bỏ hoàn toàn. Nếu cần bảo đảm cao hơn phải thêm máy dự phòng, có chi phí riêng.

## 6. Đặc tả thành phần

Mỗi thành phần được đặc tả theo cùng một khuôn: vai trò, dịch vụ sử dụng, chức năng trong hệ thống, cấu hình chính, kết nối với thành phần khác và cách xử lý khi thành phần gặp sự cố.

### 6.0 Danh sách thành phần

| Mã | Thành phần | Nơi chạy | Vai trò |
|----|----|----|----|
| [CMP-01](#cmp-01) | Giao diện web (Vercel) | Vercel | Màn hình cho talent (PWA cài trên điện thoại) và màn quản lý cho Manager. |
| [CMP-02](#cmp-02) | nginx (cổng vào của VPS) | VPS Xserver | Cổng HTTPS duy nhất của máy chủ BE. |
| [CMP-03](#cmp-03) | API (Hono, PM2 cluster) | VPS Xserver | Tiếp nhận mọi yêu cầu từ màn hình, kiểm quyền; là đường duy nhất để màn hình đọc, ghi dữ liệu. Việc nền do worker làm. |
| [CMP-04](#cmp-04) | Worker (xử lý nền) | VPS Xserver | Chạy mọi việc không cần người chờ: AIコーチ, lịch theo giờ, đối soát, gửi việc ra ngoài. |
| [CMP-05](#cmp-05) | Redis (hàng đợi) | VPS Xserver | Chuyển việc từ API sang worker; giữ mã phiên của AIコーチ và cờ hết hạn mức. Không lưu dữ liệu nghiệp vụ. |
| [CMP-06](#cmp-06) | Supabase Postgres (dữ liệu nghiệp vụ) | Supabase (vùng Tokyo) | Nguồn sự thật duy nhất cho dữ liệu có cấu trúc: hồ sơ, chỉ thị AI, hội thoại, lịch, bài đăng, số liệu, nhật ký. |
| [CMP-07](#cmp-07) | Supabase Storage (tệp của talent) | Supabase (vùng Tokyo) | Lưu lâu dài tệp của talent: bản gốc ảnh, video và tài liệu đính kèm (know-how, thành tích dạng tệp), mỗi talent một thư mục. Dữ liệu có cấu trúc nằm ở Postgres. |
| [CMP-08](#cmp-08) | Supabase Auth (đăng nhập) | Supabase (vùng Tokyo) | Xác thực danh tính cho talent và Manager. |
| [CMP-09](#cmp-09) | OpenAI qua Codex (AIコーチ) | VPS Xserver (container) + OpenAI | Model của AIコーチ, chạy qua Codex app-server bằng gói ChatGPT của khách: hiểu và soạn nội dung; đọc dữ liệu bằng SQL qua cổng công cụ của worker (chỉ đọc); không tự ghi dữ liệu. |
| [CMP-10](#cmp-10) | Upload-Post (đăng lên Instagram, TikTok, YouTube) | Dịch vụ ngoài | Đăng bài và lấy số liệu từ ba mạng xã hội. |
| [CMP-11](#cmp-11) | fal.ai (tạo video AI) | Dịch vụ ngoài | Tạo video theo yêu cầu của talent. |
| [CMP-12](#cmp-12) | GMO (thanh toán) | Dịch vụ ngoài | Thu phí hằng tháng và phí tạo video. |
| [CMP-13](#cmp-13) | Email (SMTP) và thông báo đẩy (Web Push) | Dịch vụ ngoài | Gửi thư cho người dùng và thông báo trên điện thoại. |

### 6.1 Giao diện web (Vercel)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-01 |
| **Vai trò** | Màn hình cho talent (PWA cài trên điện thoại) và màn quản lý cho Manager. |
| **Dịch vụ / công nghệ** | Next.js 16, PWA (manifest, service worker, thông báo đẩy), Vercel gói trả phí. |
| **Chức năng trong hệ thống** | • Hiển thị hồ sơ, bài đăng, lịch, chat với AIコーチ, màn xác nhận đề xuất, màn quản lý talent. • Gửi ảnh, video thẳng lên Supabase Storage bằng đường dẫn có hạn do BE cấp. • Nhận thông báo đẩy và hiển thị khi có cập nhật. |
| **Cấu hình chính** | • Chỉ là giao diện: không có API route, không giữ khóa bí mật, không có logic nghiệp vụ. • Mọi lời gọi tới BE đi qua một lớp client duy nhất. |
| **Kết nối** | • Gọi BE qua HTTPS (REST, SSE) với token đăng nhập. • Gọi Supabase Auth để giữ và làm mới phiên. |
| **Khi gặp sự cố** | Giao diện không tải được thì talent không dùng được app; dữ liệu và việc nền không bị ảnh hưởng. |

### 6.2 nginx (cổng vào của VPS)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-02 |
| **Vai trò** | Cổng HTTPS duy nhất của máy chủ BE. |
| **Dịch vụ / công nghệ** | nginx cài trên máy chủ, chứng chỉ Let's Encrypt gia hạn bằng certbot. |
| **Chức năng trong hệ thống** | • Nhận yêu cầu từ trình duyệt, ChatGPT (/mcp) và các dịch vụ gửi webhook (Upload-Post, GMO, fal.ai). • Chuyển tiếp đến API; ghi IP thật của người dùng để giới hạn đăng nhập theo IP. |
| **Cấu hình chính** | • Chỉ mở cổng 80 (chuyển sang HTTPS) và 443. • Chuyển đến 127.0.0.1:8080, API không mở ra Internet. • TRUST_PROXY bật để lấy IP đúng. |
| **Kết nối** | • Vào: Internet (80, 443). Ra: API ở cổng nội bộ 8080. |
| **Khi gặp sự cố** | nginx dừng thì toàn bộ BE không truy cập được; worker vẫn chạy và việc đã xếp hàng vẫn được xử lý. |

### 6.3 API (Hono, PM2 cluster)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-03 |
| **Vai trò** | Tiếp nhận mọi yêu cầu từ màn hình, kiểm quyền; là đường duy nhất để màn hình đọc, ghi dữ liệu. Việc nền do worker làm. |
| **Dịch vụ / công nghệ** | Node.js 22, Hono, PM2 cluster 4 tiến trình, Prisma, BullMQ. |
| **Chức năng trong hệ thống** | • Đăng ký, duyệt đơn, đăng nhập, quản lý talent và Manager; kiểm quyền theo vai trò. • Chat với AIコーチ: /api/v1/me/agent/\* (talent), /api/v1/admin/agent/\* (Manager, cần TOTP). Trả ngay, tiến trình gửi qua SSE. • Xác nhận đề xuất của AIコーチ (chỉ con người bấm): Manager tại /api/v1/admin/proposals/{id}/confirm; talent bấm thẻ xác nhận đăng ngay, đổi lịch tại /api/v1/me/proposals/{id}/confirm. Chỉnh chỉ thị AI, thử chỉ thị trước khi lưu. • Nhận webhook từ Upload-Post, GMO, fal.ai (xác minh chữ ký trước khi xử lý). • MCP cho ChatGPT tại /mcp: công cụ nghiệp vụ và công cụ đọc SQL chỉ đọc qua cổng SQL của worker, chỉ cho Manager được cấp quyền (đề xuất, R13) (giai đoạn sau, cần OAuth). • Kiểm tra sức khỏe: GET /health. |
| **Cấu hình chính** | • Giới hạn 10 tin nhắn mỗi phút và 200 tin mỗi ngày cho mỗi người. • Giới hạn chờ: 120 giây cho một lượt AI (Codex). • Biến môi trường và khóa bí mật chỉ nằm trong file .env của máy chủ. |
| **Kết nối** | • Vào: nginx (127.0.0.1:8080). Ra: Postgres (Prisma), Redis (đẩy việc), Supabase Auth và Storage, dịch vụ ngoài khi cần. |
| **Khi gặp sự cố** | API dừng thì không nhận yêu cầu mới; PM2 tự khởi động lại. Việc đã ghi vào DB vẫn an toàn. |

### 6.4 Worker (xử lý nền)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-04 |
| **Vai trò** | Chạy mọi việc không cần người chờ: AIコーチ, lịch theo giờ, đối soát, gửi việc ra ngoài. |
| **Dịch vụ / công nghệ** | Node.js 22, BullMQ, Redis, Docker (chạy các container Codex app-server, điều khiển qua stdin/stdout). |
| **Chức năng trong hệ thống** | • Hàng đợi chat: gửi từng lượt cho Codex, giữ thread nóng, đẩy chữ trả lời ra màn hình; số lượt chạy cùng lúc cấu hình được. • Cổng công cụ: nhận lời gọi công cụ từ Codex, tra mã phiên trong Redis, gọi lớp kiểm soát. • Hàng đợi tác vụ AI: chủ đề gợi ý, tin tức chung; số tác vụ chạy cùng lúc theo số tiến trình Codex còn trống, lúc cao điểm nhường cho chat. • Lịch: tìm xu hướng và tin tức trước khi mở thread đầu ngày; soạn chủ đề trước giờ gửi của khung sáng, trưa, tối theo chỉ thị AI; quét mỗi phút. • Đối soát mỗi 10 giây: đưa việc bị treo về trạng thái xử lý được; lượt đã gửi cho Codex mà mất kết quả thì đánh dấu lỗi, không tự gửi lại. • Gửi ra ngoài: đẩy thông báo, email, đăng bài (Upload-Post), tạo video (fal.ai), thu phí. |
| **Cấu hình chính** | • Không mở cổng ra Internet; cổng công cụ chỉ mở trong mạng Docker nội bộ cho các container Codex. • Worker là một tiến trình Node; mỗi tiến trình Codex là một container riêng do worker khởi động. Thêm container khi đo thấy thiếu năng lực. • Giới hạn: 120 giây cho mỗi lượt, 10 giây cho mỗi công cụ; thread quá dài thì chuyển sang thread mới. |
| **Kết nối** | • Vào: Redis (nhận việc). Ra: Postgres, container Codex (stdin/stdout; Codex tự nối OpenAI qua proxy), MCP của Supabase (thay Codex, chỉ đọc), Supabase Storage, Upload-Post, fal.ai, GMO, SMTP, Web Push. |
| **Khi gặp sự cố** | Worker dừng thì việc chờ trong hàng đợi và trong bảng lịch vẫn còn. Khi chạy lại, hệ thống tiếp tục; việc quá khung giờ thì ghi "bỏ lỡ", không gửi muộn. |

### 6.5 Redis (hàng đợi)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-05 |
| **Vai trò** | Chuyển việc từ API sang worker; giữ mã phiên của AIコーチ và cờ hết hạn mức. Không lưu dữ liệu nghiệp vụ. |
| **Dịch vụ / công nghệ** | Redis 7.4, BullMQ. |
| **Chức năng trong hệ thống** | • Hàng đợi chat (agent-interactive) và hàng đợi tác vụ AI (ai-tasks). • Chuyển luồng sự kiện để trình duyệt nhận tiến trình trả lời theo thời gian thực. • Mã phiên của AIコーチ: mã trỏ tới talent hoặc Manager; mã của talent hết hạn lúc 23:59, của Manager hết sau 2 giờ không dùng (tối đa 12 giờ); xóa mã là thu hồi ngay. • Cờ hết hạn mức tuần, để API trả "tạm ngưng" ngay. |
| **Cấu hình chính** | • Chạy trên cùng VPS, chỉ API và worker nối được; không mở cổng ra Internet. • Lưu xuống đĩa mỗi giây (AOF everysec); giới hạn 256 MB; chính sách noeviction (không tự xóa job hay mã phiên). |
| **Kết nối** | • Vào: API và worker. Không có kết nối ra ngoài. |
| **Khi gặp sự cố** | Redis mất dữ liệu thì dispatcher đọc lại việc từ Postgres và đưa vào hàng đợi lại. Việc vẫn không mất. Mất mã phiên thì công cụ ghi bị từ chối cho tới khi worker cấp mã mới cho thread. |

### 6.6 Supabase Postgres (dữ liệu nghiệp vụ)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-06 |
| **Vai trò** | Nguồn sự thật duy nhất cho dữ liệu có cấu trúc: hồ sơ, chỉ thị AI, hội thoại, lịch, bài đăng, số liệu, nhật ký. |
| **Dịch vụ / công nghệ** | PostgreSQL 17 trên Supabase, vùng Tokyo, Prisma để quản lý schema. |
| **Chức năng trong hệ thống** | • Lưu toàn bộ dữ liệu nghiệp vụ và trạng thái việc nền (outbox, lượt chạy, đề xuất). • RLS bật trên mọi bảng; worker và API dùng vai trò runtime riêng, không dùng quyền chủ. Đường đọc của AIコーチ đi qua cổng công cụ của worker rồi tới MCP của Supabase, chạy ở chế độ chỉ đọc, không dựa vào RLS. Cổng lọc câu truy vấn và ghi nhật ký đọc; dù vậy, talent vẫn có thể đọc được dữ liệu talent khác (rủi ro R1 ở mục 3.9). • Ghi nhật ký xem của Manager trong cùng giao dịch khi xem dữ liệu talent. • Đề xuất đổi hồ sơ, chỉ thị của AIコーチ lưu trong bảng đề xuất, Manager xác nhận mới thực hiện. Thẻ xác nhận đăng ngay, đổi lịch cũng nằm ở bảng này, talent bấm mới chạy. |
| **Cấu hình chính** | • Migration chỉ thêm mới; không sửa migration đã áp dụng. • Khóa lạc quan (version) trên bảng sửa được; xung đột trả về 409. • Số kết nối: tối đa 40 giai đoạn đầu, 80 giai đoạn mở rộng (tính cho mọi tiến trình). |
| **Kết nối** | • Vào: API, worker (kết nối DB), MCP của Supabase (worker gọi cho AIコーチ, chỉ đọc). |
| **Khi gặp sự cố** | Postgres không truy cập được thì API và worker dừng việc ghi; dữ liệu đã ghi vẫn an toàn. Sao lưu theo gói Supabase; khôi phục theo thời điểm cần gói riêng (còn mở). |

### 6.7 Supabase Storage (tệp của talent)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-07 |
| **Vai trò** | Lưu lâu dài tệp của talent: bản gốc ảnh, video và tài liệu đính kèm (know-how, thành tích dạng tệp), mỗi talent một thư mục. Dữ liệu có cấu trúc nằm ở Postgres. |
| **Dịch vụ / công nghệ** | Bucket riêng tư trên Supabase Storage; tải video lớn theo phương thức TUS (tiếp tục khi gián đoạn). |
| **Chức năng trong hệ thống** | • Nhận ảnh, video tải thẳng từ điện thoại. • Cấp đường dẫn ký có hạn để xem, tải, và để Upload-Post, fal.ai lấy tệp khi đăng. • Lưu tệp video do fal.ai tạo ra sau khi webhook báo xong. |
| **Cấu hình chính** | • Bucket không công khai; không có liên kết công khai mặc định. • Đường dẫn có hạn, gắn với tài sản và phiên bản. • Giới hạn kích thước và loại tệp sẽ chốt khi triển khai. |
| **Kết nối** | • Vào: trình duyệt (tải lên), worker (lưu video). Ra: Upload-Post, fal.ai (đọc bằng đường dẫn ký). |
| **Khi gặp sự cố** | Storage không truy cập được thì không đăng bài và không xem được tệp; hồ sơ và số liệu vẫn có trong Postgres. |

### 6.8 Supabase Auth (đăng nhập)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-08 |
| **Vai trò** | Xác thực danh tính cho talent và Manager. |
| **Dịch vụ / công nghệ** | Supabase Auth; TOTP cho Manager. |
| **Chức năng trong hệ thống** | • Đăng nhập, đổi mật khẩu, làm mới phiên. • Manager bắt buộc TOTP (mã xác thực hai lớp) khi đăng nhập và khi xác nhận đề xuất. • Talent không dùng TOTP. |
| **Cấu hình chính** | • Khóa tài khoản tạm thời sau 5 lần nhập sai (kiểm tra ở BE). • Không dùng SMS hay email để gửi mã đăng nhập. |
| **Kết nối** | • Vào: trình duyệt. Ra: không có. |
| **Khi gặp sự cố** | Auth không truy cập được thì không đăng nhập mới; phiên đang có vẫn dùng được trong thời gian ngắn. |

### 6.9 OpenAI qua Codex (AIコーチ)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-09 |
| **Vai trò** | Model của AIコーチ, chạy qua Codex app-server trên VPS bằng gói ChatGPT của khách: hiểu và soạn nội dung; đọc dữ liệu bằng SQL qua cổng công cụ của worker (chỉ đọc); không tự ghi dữ liệu. |
| **Dịch vụ / công nghệ** | Codex CLI (app-server, JSON-RPC qua stdin/stdout, ghim phiên bản) chạy trong container Docker; một tài khoản ChatGPT dùng chung, không có OpenAI API key; tìm web có sẵn của Codex (chỉ nhóm tìm xu hướng); MCP chính thức của Supabase (chế độ chỉ đọc), do worker gọi. |
| **Chức năng trong hệ thống** | • Trả lời chat của talent và Manager; sinh chủ đề gợi ý, tin tức, bản nháp bài. • Đọc dữ liệu: tự viết câu SELECT, gửi qua cổng công cụ của worker; cổng lọc, ghi nhật ký rồi gọi MCP của Supabase; chỉ đọc. Với talent, việc chỉ xem dữ liệu của mình hiện chỉ dựa vào prompt và bộ lọc theo chữ; cách chặn chắc chắn chờ khách chọn (rủi ro R1 ở mục 3.9). • Ghi dữ liệu: chỉ qua công cụ nghiệp vụ của hệ thống, kèm mã phiên. Đăng ngay, đổi lịch chỉ tạo thẻ chờ talent bấm; sửa hồ sơ, chỉ thị chỉ tạo đề xuất chờ Manager xác nhận. |
| **Cấu hình chính** | • Ba nhóm tiến trình: talent, Manager, tìm xu hướng; tìm web chỉ bật ở nhóm tìm xu hướng. • Mỗi tiến trình một container: chỉ thấy thư mục của nhóm mình, hệ thống file chỉ đọc, không chạy bằng root; mạng ra ngoài chỉ tới OpenAI (qua proxy) và cổng công cụ của Worker; không giữ token Supabase; câu trả lời được Worker quét bí mật trước khi tới người dùng. • Tài khoản ChatGPT đã tắt cho OpenAI dùng dữ liệu để huấn luyện. • Mỗi talent một thread mỗi ngày; thread quá dài thì chuyển sang thread mới. |
| **Kết nối** | • Worker điều khiển Codex qua stdin/stdout của container. Codex gọi OpenAI qua HTTPS (qua proxy) bằng tài khoản ChatGPT, gọi cổng công cụ của Worker để đọc và ghi; Worker gọi MCP của Supabase (mcp.supabase.com) thay Codex. OpenAI không gọi ngược vào hệ thống. |
| **Khi gặp sự cố** | Container dừng thì Worker chạy lại; lượt chưa ghi gì được thử lại một lần. Hết hạn mức tuần thì AIコーチ tạm ngưng, Manager được báo một lần, việc nền chạy tiếp khi có hạn mức. Đăng nhập ChatGPT hết hiệu lực thì cần đăng nhập lại trên VPS. Không gửi bản nháp lỗi. |

### 6.10 Upload-Post (đăng lên Instagram, TikTok, YouTube)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-10 |
| **Vai trò** | Đăng bài và lấy số liệu từ ba mạng xã hội. |
| **Dịch vụ / công nghệ** | API Upload-Post; mỗi mạng một yêu cầu riêng. |
| **Chức năng trong hệ thống** | • Đăng bài hẹn giờ và đăng ngay; lấy số liệu sau khi đăng. • Nhận webhook kết quả từng mạng (thành công hay lỗi). |
| **Cấu hình chính** | • Mỗi yêu cầu có khóa idempotency; không gửi lại khi không rõ kết quả. • Kết quả chưa rõ được đối soát, không gửi lại mù. |
| **Kết nối** | • Worker gửi bài tới Upload-Post; Upload-Post đọc tệp bằng đường dẫn ký có hạn và báo kết quả từng mạng qua webhook (qua nginx). |
| **Khi gặp sự cố** | Upload-Post lỗi thì bài được đánh dấu lỗi theo từng mạng; không đăng trùng; Talent và Manager được báo. |

### 6.11 fal.ai (tạo video AI)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-11 |
| **Vai trò** | Tạo video theo yêu cầu của talent. |
| **Dịch vụ / công nghệ** | API fal.ai (Kling); kết quả qua webhook. |
| **Chức năng trong hệ thống** | • Nhận yêu cầu tạo video, chờ webhook báo xong, lưu video vào Storage. • Đếm số lần tạo để tính phí hằng tháng. |
| **Cấu hình chính** | • Chi phí theo số lần tạo; giá theo thời điểm yêu cầu. |
| **Kết nối** | • Worker gửi yêu cầu tạo video; fal.ai đọc tệp gốc bằng đường dẫn ký có hạn và báo xong qua webhook (qua nginx); worker tải video về, lưu vào Storage. |
| **Khi gặp sự cố** | fal.ai lỗi thì yêu cầu đánh dấu lỗi; talent được báo; phí không tính cho lần lỗi. |

### 6.12 GMO (thanh toán)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-12 |
| **Vai trò** | Thu phí hằng tháng và phí tạo video. |
| **Dịch vụ / công nghệ** | Cổng GMO (thẻ và phương thức thanh toán nội địa); thông báo kết quả qua webhook. |
| **Chức năng trong hệ thống** | • Tạo yêu cầu thanh toán; nhận kết quả thành công hoặc thất bại. • Không lưu số thẻ trong hệ thống. |
| **Cấu hình chính** | • Thu lỗi: đánh dấu, báo, không khóa tài khoản ngay. |
| **Kết nối** | • Worker gọi GMO để tạo yêu cầu thanh toán; GMO báo kết quả qua webhook (qua nginx). |
| **Khi gặp sự cố** | GMO lỗi thì không thu được tiền trong kỳ; báo quản lý; không mất dữ liệu. |

### 6.13 Email (SMTP) và thông báo đẩy (Web Push)

| Mục | Nội dung |
|----|----|
| **Mã** | CMP-13 |
| **Vai trò** | Gửi thư cho người dùng và thông báo trên điện thoại. |
| **Dịch vụ / công nghệ** | SMTP của khách cho email; Web Push với khóa VAPID cho thông báo. |
| **Chức năng trong hệ thống** | • Email: duyệt đơn, mật khẩu tạm, nhắc nhở và báo cho Manager. • Web Push: nhắc việc, đề xuất mới, kết quả đăng bài. iPhone cần iOS 16.4 trở lên và ứng dụng đã được thêm vào màn hình chính. |
| **Cấu hình chính** | • Mọi email đi qua SMTP của BE. • Mỗi thông báo có mã duy nhất để không gửi trùng. |
| **Kết nối** | • Vào: worker. Ra: máy chủ SMTP, dịch vụ đẩy của trình duyệt. |
| **Khi gặp sự cố** | Email lỗi thì thử lại theo lịch; thông báo đẩy không đến thì vẫn hiển thị trong ứng dụng. |

Tài liệu yêu cầu: 要件定義書 bản 0.3 ngày 24/11/2026. Q&A表 là bảng hỏi đáp với khách.
