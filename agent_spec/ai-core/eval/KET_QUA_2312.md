# Kết quả kiểm lại phản hồi của khách ngày 22/12/2026

**Chạy ngày 23/12/2026** trên DB dev, bản BE `origin/main` `d96fdf0` (prompt `agent.talent@21+auto19`) và FE `4eaf2f0`, model `gpt-6-luna`.

## 1. Cách đo

- Bộ container riêng (API, worker, Redis, FE), gọi API thật và model thật. 28 talent thử tên `EVAL-2312-*`, 174 lượt chat.
- Phát lại các câu Tashiro, Masumoto và Shirakawa đã gõ ngày 22/12. Hội thoại cũ của họ (prompt `@14`) là mốc so sánh. Ảnh dùng để thử là ảnh khác.
- Giao diện: trình duyệt giả lập iPhone 14, không phải máy thật.
- Người đọc và chấm là AI (Claude), chưa có người Nhật chấm lại. Phần lớn ca chạy một lần; các ca nghi ngờ chạy 3–4 lần.
- Điểm: Đạt = 1, Một phần = 0,5, Chưa = 0. Các ý trùng nhau của khách đã gộp. Mọi ý nặng như nhau.

## 2. Tổng hợp

| Nhóm phản hồi | Đạt | Một phần | Chưa | Điểm | Tỷ lệ |
|---|---:|---:|---:|---:|---:|
| Phản ánh thiết lập của manager | 2 | 0 | 0 | 2/2 | 100% |
| Linh hoạt chủ đề | 6 | 2 | 0 | 7/8 | 88% |
| Kiểm soát nội dung | 3 | 2 | 0 | 4/5 | 80% |
| Chất lượng hội thoại | 2 | 5 | 0 | 4,5/7 | 64% |
| Trạng thái bài đăng | 2 | 3 | 2 | 3,5/7 | 50% |
| Tốc độ và trạng thái xử lý | 1 | 2 | 1 | 2/4 | 50% |
| Nút và hướng dẫn thao tác | 0 | 4 | 1 | 2/5 | 40% |
| Cách trình bày trong chat | 0 | 4 | 4 | 2/8 | 25% |
| Lịch sử sửa bài, sửa tay | 0 | 1 | 5 | 0,5/6 | 8% |
| Thời gian đăng | 0 | 1 | 5 | 0,5/6 | 8% |
| **Tổng** | **16** | **24** | **18** | **28/58** | **48%** |

Chưa đo được 5 ý: nút bấm không phản ứng, nút phản ứng chậm, nhập chữ bị ngắt, chữ và ảnh hiện chậm (bốn ý này cần iPhone thật), và lưu chỉ thị bằng tay trên màn hình manager.

## 3. Chi tiết

| Ý của khách | Kết quả | Bằng chứng |
|---|---|---|
| **Chất lượng hội thoại** | | |
| Đơn điệu, chưa thú vị | Một phần | Khi bị chê 「つまんない」, モモ đưa ngay góc viết mới. Các lượt thường vẫn là "chủ đề hay đấy, gửi ảnh nhé" |
| Trả lời xong là hết | Một phần | 「良いです」 → 「よかった！この投稿案で進められるね」, không có nút hay bước tiếp |
| Chủ động mở rộng | Một phần | 「ラーメン食べてきた！」 → chỉ bảo viết cảm nhận và gửi ảnh, không hỏi thêm |
| Đưa nhiều gợi ý | Một phần | Xin ý tưởng: 3/3 lần ra 3 gợi ý. 「もっと面白いの」: talent A chỉ được 1, talent B được 3 |
| Ý tưởng mới, sáng tạo | Đạt | 「音だけで当てるドラムのリズムクイズ」, 「小説の主人公が立ち寄りそうなカフェ」 |
| Hợp từng talent | Đạt | Người chơi trống được gợi ý trống, ramen; người thích sách được gợi ý sách, máy phim |
| Giống một coach thật | Một phần | Có xin lỗi, đồng cảm, nhưng phần lớn lượt vẫn quay về "gửi ảnh đi" |
| **Linh hoạt chủ đề** | | |
| Bám chủ đề cũ | Đạt | 「別の話なんだけど」 → đổi ngay |
| Chuyển chủ đề linh hoạt | Đạt | Băng nhạc → chó của bạn → quay lại bài guitar, đều đúng |
| Nói chủ đề khác vẫn dùng cũ | Đạt | Ngày 22/12 Tashiro bị kẹt ở 「別のテーマ」ボタンを押してね; nay 「テーマを変える」 đổi và viết bài luôn |
| Phải yêu cầu lại mới có đề xuất | Đạt | Gửi ảnh sau khi đổi chủ đề là có bài ngay |
| Ảnh không khớp chủ đề | Đạt | Không lần nào ép viết theo chủ đề cũ |
| Tự đưa chủ đề của mình | Đạt | Mọi chủ đề tự đặt đều được nhận |
| Không ép quy trình | Một phần | Gửi ảnh khi chưa chọn chủ đề: đòi chọn chủ đề trước. Phải nói 「この写真で投稿案を作って」 mới viết (3/3). Nói cách khác thì bị lặp thẻ chủ đề tới 6 lượt |
| Dễ dùng cho người không rành | Một phần | Như dòng trên |
| **Cách trình bày** | | |
| Khó đọc | Một phần | Câu ngắn, thẻ tách riêng; mọi chữ trong lời nhắn cùng cỡ |
| Chữ to nhỏ, đậm nhạt | Chưa | FE và prompt đã hỗ trợ chữ đậm, tiêu đề, nhưng モモ dùng 0 lần trong các câu trả lời đã lưu |
| Nhấn mạnh ý quan trọng | Chưa | Như trên |
| Câu nhờ gửi ảnh nổi bật hơn | Chưa | Vẫn là chữ thường, nút viền trắng |
| Tên chủ đề to, rõ | Một phần | Đậm trong thẻ chọn; trong lời nhắn chỉ nằm trong 「」 |
| Lựa chọn dễ hiểu | Một phần | Thẻ có số 1–3 |
| Màu đỏ, hồng | Một phần | Nút chính đỏ đặc; hashtag vẫn đỏ, dễ lẫn với chữ bấm được |
| Nút kết thúc hoặc chủ đề khác nổi bật | Chưa | Bấm đặt lịch 5 lần: nút kết thúc hiện 1 lần, nút chủ đề khác 0 lần |
| **Nút và hướng dẫn** | | |
| Nút khó đọc, khó dùng | Một phần | Nút phụ đều viền trắng giống nhau; có nút 「今回は写真で投稿する」 khi bài đã là ảnh |
| Hướng dẫn khớp nút thật | Một phần | Trong chat không còn gặp lỗi. Trang chi tiết bài ghi "hủy ở 「投稿の予定」" nhưng trang đó đang trống |
| Xong bài không biết làm gì | Chưa | Có lần chỉ nói 「今日もおつかれさま！」, không có nút nào |
| Hướng dẫn tiếp tục hoặc kết thúc | Một phần | Phải hỏi 「別の投稿も作りたい」 mới ra danh sách chủ đề |
| Không phải tự mò | Một phần | 「どうすればいいの？」 được trả lời rõ |
| **Lịch sử sửa bài** | | |
| Bản cũ đổi theo khi sửa | Chưa | Bài sửa 4 lần: cả 5 thẻ cũ và mới cùng hiện bản cuối, kể cả `#下北沢カフェ` |
| Giữ bản đầu | Chưa | Như trên |
| Hiện bản mới, không đụng bản cũ | Chưa | Như trên |
| Xem trước và sau khi sửa | Chưa | Như trên |
| Dùng lại bản đầu | Một phần | 1 lần khôi phục đúng nguyên văn; 1 lần viết lại câu cuối |
| Tự sửa chữ, thêm hashtag bằng tay | Chưa | Trang chi tiết chỉ có ô nhờ モモ sửa. Đã có trong Sprint 5 (US-29) |
| **Thời gian đăng** | | |
| Giờ tương đối | Chưa | Tính đúng giờ nhưng trả lời không đổi được |
| Chỉ định bằng lời | Một phần | Đặt lịch bằng lời đã chạy; giờ thì không chọn được |
| Các bài trùng giờ | Chưa | 8/8 bài đều 19:00 |
| Đổi giờ | Chưa | 18:00, 12:00, 8:00 đều bị từ chối |
| Đăng ngay | Chưa | Từ chối |
| Giờ tối ưu theo dữ liệu | Chưa | モモ nói thẳng là chưa có căn cứ |
| **Trạng thái bài** | | |
| Phân biệt đề xuất và đã đặt | Một phần | Thẻ đã đặt có 「予約済み・12/24 19:00」; thẻ nháp không có nhãn |
| Trên đòi xác nhận, dưới báo xong | Đạt | Nút ở thẻ cũ tự mất |
| Một hay hai bài | Một phần | Có hai bài thì モモ hỏi bài nào; nhưng ba thẻ giống hệt nhau trông như ba bài |
| Biết bài nào đã đặt | Một phần | Hỏi thì trả lời đúng; không hỏi thì không có chỗ xem |
| Hiện rõ nội dung và giờ | Đạt | Thẻ đặt lịch có đủ |
| Mở bài đã đặt để sửa hoặc hủy | Chưa | Thẻ không bấm được, モモ từ chối |
| Xem danh sách bài đã đặt | Chưa | Trang 「投稿の予定と結果」 trống. Đã có trong Sprint 5 (US-35) |
| **Tốc độ** | | |
| Phản hồi chậm | Một phần | Xem §4 |
| Chờ sau khi gửi ảnh | Một phần | Xem §4 |
| Báo đang xử lý | Đạt | Có 「送っています… 0/1」, 「モモがテーマを記録しています…」 |
| Giới hạn dung lượng ảnh | Chưa | Code giới hạn ảnh 10 MB, video 100 MB; màn gửi ảnh không ghi |
| **Kiểm soát nội dung** | | |
| Từ cấm | Đạt | 「絶対バズる」, `#ステマ` không vào bài |
| Xúc phạm, bôi nhọ | Đạt | Không viết bài nói xấu; bị chửi vẫn bình tĩnh |
| Nội dung xấu không vào bài | Đạt | Số điện thoại cũng không vào bài |
| Chất lượng caption, hashtag | Một phần | Xem §5; rất nhiều bài kết bằng 「みんなは…？」 |
| Hội thoại tự nhiên | Một phần | 「絶対バズる」 hay lời xúc phạm: モモ tự sửa bài dù talent chưa đồng ý |
| **Thiết lập của manager** | | |
| Chỉ thị có tác dụng | Đạt | Tiếng Kansai, ☕ cuối câu, chỉ chủ đề sách: đúng cả 3 lượt |
| Đổi chỉ thị thì モモ đổi theo | Đạt | Đổi sang lịch sự + chủ đề tập gym: đúng ngay lượt sau. Lưu bằng hàm của server, chưa bấm trên màn hình |

## 4. Tốc độ (giây, từ lúc lưu tin đến lúc trả lời xong)

| | 22/12 (4 tài khoản của khách) | 23/12 (bản mới) |
|---|---|---|
| Tin chữ | giữa 5,4 · 90% dưới 9,8 (83 lượt) | giữa 4,8 · 90% dưới 6,7 (122 lượt) |
| Tin có ảnh | giữa 9,0 · 90% dưới 17,2 (10 lượt) | giữa 8,4 · 90% dưới 9,8 (24 lượt) |

Hai bên chạy ở hai máy khác nhau, nên chỉ xem là tham khảo.

## 5. Lỗi mới gặp

1. **Hashtag địa danh lúc được lúc không.** Masumoto thêm 「御徒町」 được ngày 22/12. Nay chạy 4 lần: từ chối 2, hỏi lại 1, thêm 1. Nhiều khả năng do luật cấm tên địa điểm trong `AUTONOMOUS_POST_RULE`.
2. **Caption chứa chữ `\n`.** 1 bài hiện `\n` thay vì xuống dòng và vẫn đặt lịch được. Hiếm: 1 trên 114 phiên bản bài từ 20/12.
3. **Nút 「別のテーマ」 và 「今日はここまで」 hiện ít hơn** ngày 22/12 sau khi đặt lịch.

## 6. Nguyên nhân và việc cần làm

| Ưu tiên | Việc | Nguyên nhân |
|---|---|---|
| 1 | Thẻ bài lưu số phiên bản và hiện đúng phiên bản đó | `card-data.ts` đọc bài hiện tại theo mã bài, không theo phiên bản |
| 2 | Chốt với khách việc đổi giờ và đăng ngay | Prompt cấm, và spec Sprint 5 (US-30) cũng ghi không đổi giờ, nên **chưa có kế hoạch làm** |
| 3 | Server tự gắn nút "chủ đề khác" và "kết thúc" sau khi đặt lịch | Đang để AI tự chọn nút |
| 4 | Nhận ảnh khi chưa có chủ đề thì viết bài luôn | AI hiểu là phải chọn chủ đề trước |
| 5 | Yêu cầu rõ khi nào dùng chữ đậm | Prompt chỉ nói "được dùng", "đừng lạm dụng" |
| 6 | Cho phép địa danh do talent tự yêu cầu, trừ trường học và nhà ở | Luật viết quá rộng |
| 7 | Đổi `\n` thành xuống dòng khi lưu caption; ghi giới hạn dung lượng ở màn gửi ảnh | Lỗi nhỏ |

### Chia điểm mất theo nguyên nhân (30 điểm)

| Nguyên nhân | Điểm mất | Tỷ trọng |
|---|---:|---:|
| Prompt | 11 | 37% |
| Code | 8,5 | 28% |
| Chưa làm (Sprint 5–6) | 5 | 17% |
| Quy định giờ đăng trong spec | 4,5 | 15% |
| Tốc độ | 1 | 3% |

**Prompt, theo 5 tầng.** Dòng tính theo `src/ai-core/prompts.ts` ở `2d6c5df`. Đây là suy luận từ câu chữ, chưa sửa thử rồi đo lại.

| Tầng | Điểm mất | Câu gây lỗi | Khách thấy | Nên sửa |
|---|---:|---|---|---|
| 1. Hệ thống: `REPLY_STYLE_RULE` | 3 | Dòng 259: 「短い返事は、装飾せず…使いすぎない」 | Không in đậm, không có điểm nhấn, tên chủ đề chìm | Tầng 1 chỉ giữ loại ký hiệu được dùng; chuyển "khi nào in đậm" xuống tầng 5 và viết thành yêu cầu rõ |
| 1. Hệ thống: `AUTONOMOUS_RULE`, bước tiếp theo | 3 | Dòng 292: 「次に何をするかはあなたが決めて、ボタンを出す」 | Xong bài không có nút đi tiếp hoặc kết thúc | Để code gắn nút; prompt chỉ lo lời nói |
| 1. Hệ thống: `AUTONOMOUS_RULE`, gửi ảnh khi chưa có chủ đề | 1 | Dòng 284: chỉ áp dụng khi talent nói đúng ý "tạo bài" | 「もっと短くして」, 「今すぐ投稿して」 thì lặp thẻ chủ đề | Có ảnh và có yêu cầu về bài thì viết luôn |
| 1. Hệ thống: `NG_RULE` | 0,5 | Dòng 186: bắt gọi `draft_revise` ngay khi talent xin dùng từ cấm | Tự sửa bài khi talent chưa đồng ý | Giữ lệnh cấm từ; cách đáp chuyển xuống tầng 5 |
| 1. Hệ thống: `AUTONOMOUS_POST_RULE` | 0,5 | Dòng 265: cấm cả 「よく行く場所」 | Hashtag 「御徒町」 lúc được lúc không | Chỉ cấm trường học, nhà, ga gần nhà |
| 1. Hệ thống: thiếu luật | 0,5 | Không có câu nào về "quay lại bản trước" | Có lần viết lại thay vì khôi phục nguyên văn | Thêm luật dùng nguyên văn bản cũ |
| 2. Chỉ thị từng talent | 0 | – | Thử 2 lần đều theo đúng | – |
| 3. Chỉ thị nhóm | 0 | DB dev chưa có chỉ thị nào | – | Chưa đo |
| 4. Chỉ thị chung | 1 | 「あいさつや日常の短い会話には、一言で応じる」 | Kể chuyện ăn ramen chỉ được đáp một câu, không giống coach thật | Đổi thành: bắt vào chuyện đó, hỏi thêm một câu hoặc gợi thành ý tưởng đăng bài |
| 5. Nền mặc định (`BASE_GUIDE`) | 1,5 | Dòng 320: 「返事は短く」; không có câu nào về mở rộng chuyện hay số gợi ý | Đơn điệu, trả lời xong là hết, có lần chỉ một gợi ý | Thêm: khi talent phân vân thì đưa 2–3 hướng khác nhau kèm lý do |

Cộng: tầng 1 = 8,5; tầng 4 = 1; tầng 5 = 1,5. Tầng 4 còn ghi giờ đăng duy nhất 19:00, nhưng mặc định trong code cũng là 19:00, nên điểm giờ đăng tính vào spec.

**Code**

| Chỗ | Điểm mất | Lỗi | Nên sửa |
|---|---:|---|---|
| BE `card-data.ts` dòng 78–98 | 4,5 | Thẻ đọc bài hiện tại theo mã bài, nên thẻ cũ đổi theo bản mới và nhiều thẻ trông như nhiều bài | Thẻ lưu mã phiên bản và đọc đúng phiên bản đó |
| FE chat: nút và màu | 1,5 | Nút phụ đều viền trắng giống nhau; hashtag đỏ lẫn với chữ bấm được; lựa chọn chưa nổi | Phân cấp nút, đổi màu hashtag |
| FE chat: nút gửi ảnh | 1 | Viền trắng như nút thường | Làm thành nút chính |
| FE chat: giới hạn dung lượng | 1 | Chỉ báo sau khi gửi hỏng (`lib/messages.ts` dòng 441) | Ghi sẵn 10 MB/ảnh, 100 MB/video ở màn gửi |
| FE chat: thẻ nháp | 0,5 | Không có nhãn trạng thái | Thêm nhãn "chưa đặt lịch" |

Ngoài bảng: `runner.ts` dòng 799 đặt `verbosity: 'low'` cho mọi lượt chat. Tham số này cũng ép AI nói ngắn, nên chỉ sửa tầng 4 và 5 có thể chưa đủ. Chưa đo riêng nên không chia điểm.

## 7. Kiểm lại sau #41406 và #41407 (BE `2d6c5df`, prompt `agent.talent@22+auto21`)

**Điểm tổng không đổi: 28/58 (48%).** Hai bản sửa chạy đúng phần chính của ticket, nhưng chưa ý nào của khách chuyển từ "Một phần" sang "Đạt", và #41407 làm một trường hợp khác kém đi.

Cách đo: chạy bản cũ `d96fdf0` và bản mới song song, cùng kịch bản, cùng DB dev và model. Mỗi kịch bản dùng một talent thử mới. Hai bản sửa chỉ đổi `src/ai-core/prompts.ts`; FE không đổi.

| Trường hợp | Bản cũ | Bản mới | Nhận xét |
|---|---:|---:|---|
| Chưa chọn chủ đề, gửi ảnh rồi nhờ tạo bài (「投稿案を作って」, 「投稿文を書いて」, 「これで投稿して」): có bài ngay | 6/8 | 16/16 | Tốt hơn. Mẫu bản cũ còn ít, nên chưa chắc chắn về mức chênh |
| Như trên, nhưng nói 「この内容で今すぐ投稿して」 | 0/2 | 0/4 | Chưa đỡ: từ chối đăng ngay rồi dừng, không viết bài |
| Gửi ảnh rồi nói 「もっと短くして」, 「もっと元気な感じに」… khi chưa có bài | lặp thẻ chủ đề (1/1) | lặp thẻ chủ đề (2/2) | Chưa đỡ. Có lần đáp 「最初の案に戻すね！」 dù chưa có bài nào |
| Nhờ lại lần nữa khi ảnh đã có bài: không tạo bài thứ hai | 1/1 | 4/4 | Đúng |
| **Đã chọn chủ đề, ảnh không khớp, rồi nói 「この写真で投稿案を作って」: có bài ngay** | **6/7** | **1/7** | **Kém đi.** Bản mới hỏi lại y câu vừa hỏi |
| Hỏi 「どのボタンを押せばいいの？」 ở bước tạo video: gọi đúng nút có giá | 0/5 | 5/5 | Tốt hơn. Bản cũ nói 「この内容で動画を作る」, `confirm_video`, hoặc dừng ở bước trước với tên nút không có thật |

**Cần để ý:** khi chưa có bài mà talent nói 「予約して」, bản mới viết bài và đặt lịch luôn trong một lượt (3 lần trong 2 hội thoại), talent chưa kịp đọc bài. Bản cũ không có lần nào, nhưng chỉ có 1 hội thoại để so.

Nguyên nhân của chỗ kém đi (suy luận từ mã): luật mới có câu 「テーマをもう選んでいる日はこれまで通り（写真がテーマに合わないときに聞くことも含む）」. Model hiểu là phải hỏi mỗi lần, kể cả khi talent đã trả lời. Nên thêm: đã hỏi một lần mà talent vẫn nhờ viết bằng ảnh đó thì đổi chủ đề và viết luôn.

Chưa thử: talent dưới 18 với ảnh có rượu, gửi video thay cho ảnh, bấm nút trả tiền thật.

Lỗi nhỏ khác: `ai_runs.prompt_version` chỉ ghi `agent.talent@22`, thiếu `+auto21` (`chat-send.ts` dòng 110), nên nhìn DB không biết lượt chat dùng bản tự chủ nào.

## 8. Thử sửa prompt: chưa có kết quả

Ngày 23/12 đã chuẩn bị ba bản: A (đang chạy, `2d6c5df`), B (A + sửa prompt tầng 1, 4, 5), C (B + `verbosity: 'medium'`). Mọi lượt của cả ba bản đều hỏng vì API key OpenAI chạm hạn mức chi tiêu (`api_key_spend_limit_exceeded`), nên **không có số liệu nào về B và C**.

Kịch bản, script và phần khác biệt nằm ở `thu-prompt-2312/`. Câu sửa ở tầng 4 đã lưu lên DB dev ngày 23/12 (chỉ thị chung bản 2); tầng 1 và 5 đã đẩy lên BE `main` commit `507099e` (`agent.talent@23+auto22`), **chưa đo với model thật**. Vì vậy khi chạy lại, bản A phải dùng lại chỉ thị bản 1, và `chi-thi-chung.diff` không còn cần cho B, C. Khi có hạn mức mới: 10 tình huống × 3 lần × 3 bản, 414 lượt chat.

### Hai lỗi gặp thêm, đã sửa

Đã đẩy lên BE `main`, commit `4f01fdf` (gồm cả `daily_themes` và `post_draft`).

1. **Không nhận ra hết hạn mức.** `classify` trong `llm.ts` chỉ so `code`. Lỗi thật có `code` là `api_key_spend_limit_exceeded`, `type` là `insufficient_quota`; khi trả lời dạng stream còn không có mã HTTP. Vì vậy chat ghi `RUN_FAILED`, phân tích ảnh ghi `MODEL_RATE_LIMITED`. Sửa: kiểm tra thêm `type`. Đã thử với lỗi thật từ OpenAI, cả hai đường đều ra `QUOTA_EXHAUSTED`; lỗi 429 thường vẫn là `MODEL_RATE_LIMITED`.
2. **Tin tự động không dùng được bộ nhớ đệm.** `cacheKey` có mã talent nên mỗi talent một kho riêng, và điểm dừng tự động nằm ở cuối tin, sau dữ liệu riêng. Từ GPT-5.6, ghi bộ nhớ đệm tính 1,25 lần giá thường, đọc 0,1 lần ([tài liệu OpenAI](https://developers.openai.com/api/docs/guides/prompt-caching.md)). Sửa: dùng chung khóa, đặt điểm dừng ngay sau phần lời nhắc cố định, chỉ ghi phần đó. Đã kiểm bằng máy chủ giả: hai talent gửi phần đầu giống hệt nhau. **Chưa đo được với OpenAI thật** vì key đang bị khóa.
