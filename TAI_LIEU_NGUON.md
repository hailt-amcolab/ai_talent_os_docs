> **Hiện hành — Q&A kiểm 08/12/2026:** QA thêm No.148–162 (đều Open), sheet デザインFB lên 65 mục, sheet お知らせ・メール文章 có 6 email nháp; 161 câu chính: **102 Close / 59 Open**. Trả lời mới là ghi chép AMCOLAB về họp 02/12 và 04/12, cột Status chưa đổi. Thêm DEC-0048–0058, EV-1387–1400. Nguồn mới `Schedule_List scope.xlsx` (lịch và BR/AC theo Sprint). Tám xung đột, trong đó lịch và No.155 vẫn dùng OpenAI API, trái giả định AI Core v2. [Báo cáo](docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md). G1/G5/G7/G8 chưa PASS.

> **Hiện hành — Q&A kiểm02/12/2026:** QA thêm No.102–147 và sheet デザインFB (29 mục 01/12); 146 câu chính: **102 Close / 44 Open**, trong đó 39 câu Open đã có trả lời 「2026/12/02 FCP」 (cột Status chưa đổi). Chưa trả lời: No.2, 4, 49, 99, 112. No.87/88/137 đóng bằng quyết định nội bộ AMCOLAB, không phải khách. Thêm DEC-0037–0047; EV QA26/11 STALE có kế nhiệm. No.102/132 dẫn 要件定義書 0.4版 chưa có trong repo. [Nội dung, hash và phần còn mở](docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-02.md). G1/G5/G7/G8 chưa PASS. Thông báo cũ bên dưới là lịch sử ở phần đã thay.

> **Hiện hành — Q&A/KS kiểm26/11/2026:** 23 tệp nguồn; đủ5sheet mỗi workbook; QA100câu chính: **93 Close / 7 Open**. Đã cập nhật tài liệu theo từng ý trả lời/chấp thuận; No.24/34 chỉ đổi Close, chưa dùng làm bằng chứng trả lời. KS24 là snapshot cũ, không còn trùng byte KS sống. No.87/88/98/99 còn phần chờ Adesso; No.2/4/49 còn đầu vào giá/provider/chu kỳ. [Nội dung đã sửa, hash và giới hạn](docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-26.md). G1 BLOCKED chờ duyệt phạm vi; G2–G4 phụ thuộc nguồn cũ STALE; G5/G7/G8 chưa PASS. Các thông báo cũ bên dưới là lịch sử ở phần đã được thay.

## Tiếp nhận 08/12/2026

| Mã | Nguồn | Phiên bản và giới hạn |
|---|---|---|
| SCHED | [Schedule_List scope.xlsx](source_requiments/Schedule_List%20scope.xlsx) | Nhận 08/12/2026; 4 sheet: `Schedule Phase 1` (lịch, mốc ★1–21 của khách), `Scope` (734 BR/AC theo 機能番号 (mã chức năng)), `SP1_Scope`, `SP2_Scope` (BR/AC của Sprint 1, 2; SP1 có nhận xét FCP). Mã BR/AC là của bộ Dexxa (`ai-talent-os-docs`), không phải mã trong sổ của repo này. Nhận xét FCP là văn bản của FCP, chưa phải khách アデッソ duyệt. |
| QA (bản 08/12) | [AI-Talent-OS_Q&A表.xlsx](source_requiments/Q&A/AI-Talent-OS_Q&A表.xlsx) | No.1–162 (102 Close / 59 Open), ghi họp 02/12 và 04/12; [báo cáo tiếp nhận](docs/requirement-review/corrections-2026-11-19/QA_UPDATE_2026-12-08.md). Được nhắc nhưng chưa có trong repo: 要件定義書 0.6版 (03/12), 確認事項の一覧 (03/12), biên bản 02/12 và 04/12. |

## Tiếp nhận24112026 — kiểm25/11/2026

| Mã | Nguồn mới | Phiên bản và giới hạn |
|---|---|---|
| YK3 | [AI育成OS_要件定義書.docx](source_requiments/24112026/AI育成OS_要件定義書.docx) | 0.3,24/11/2026;1411đoạn XML gồm đoạn trống;57ảnh;16luồng; mô tả yêu cầu, còn chờ rà/duyệt |
| EXT24 | [AI育成OS_外部サービスの比較_20261124.pptx](source_requiments/24112026/AI育成OS_外部サービスの比較_20261124.pptx) | 14slide,24/11/2026;13ảnh minh họa; so sánh do FCP trình, không tự xác nhận giá/quy định/provider |
| KS24 | [要件定義確認シート_AI育成OS.xlsx](source_requiments/24112026/要件定義確認シート_AI育成OS.xlsx) | 5sheet, trùng byte KS trong Q&A; không tính là hai xác nhận |

QA hiện hành100câu chính (53Close/47Open); No.50 đã bỏ khỏi保留, không là quyết định đóng. KS có確認事項,20261120,20261122,プロジェクトを進めるために決める事項,アクション一覧. Ngày thư mục không tự là ngày quyết định; J101 là phân vai nội bộ25/11.

> **Hiện hành — nguồn24/11, kiểm25/11/2026:** 23 tệp; QA đủ5sheet, KS đủ5sheet. YK3 bản0.3 và14slide EXT24; KS24 trùng byte KS đang sống. QA No.101 xác nhận agent/DB/backup; actionKS No.16 ghi Square sau họp. CR hiện hành01–14 đổi nghĩa so với snapshot cũ. [Kết quả, phần còn mở và tác động](docs/requirement-review/corrections-2026-11-19/DELIVERY_24112026_REVIEW.md). G1 BLOCKED, phần phụ thuộc G2–G4 STALE, G5/G6 BLOCKED; chưa cấp G7/G8 PASS. Những thông báo “hiện hành” cũ bên dưới là lịch sử ở phần đã thay.

> **Hiện hành — đợt23112026:** Có 20 tệp nguồn; đã đọc bốn tệp mới gồm 52 trang PDF và DOCX 356 đoạn. UI-M20 lập20/11; báo cáo/slide lập22/11 để chuẩn bị24/11. TikTok nháp, xác nhận lại bài AI sửa, ranking, lưu đồng ý phụ huynh và pilot là các đề nghị chưa được duyệt phạm vi. [Kết quả, locator và giới hạn](docs/requirement-review/corrections-2026-11-19/DELIVERY_23112026_REVIEW.md). G1 BLOCKED chờ duyệt phạm vi; G2–G4 STALE ở nhánh bị ảnh hưởng, G5/G6 BLOCKED; chưa có G7/G8 PASS. Các đợt trước giữ làm lịch sử.

## Nguồn nhận trong23112026 — hiện hành20 tệp

| Mã | Tệp | Ngày trong nội dung | Phạm vi/thẩm quyền |
|---|---|---|---|
| UI-M20 | [AI育成OS_管理画面_全画面案1.pdf](source_requiments/23112026/AI育成OS_管理画面_全画面案1.pdf) | 2026-11-20 | Đề xuất màn Manager, không là screen definition đã duyệt — 29 trang PDF; không tự duyệt phạm vi |
| ISS22-D | [AI育成OS_開発に向けた問題点と確認事項.docx](source_requiments/23112026/AI育成OS_開発に向けた問題点と確認事項.docx) | 2026-11-22 | Đề nghị/đánh giá và câu hỏi trước họp24/11, DOCX — 356 đoạn, không ảnh; không tự duyệt phạm vi |
| ISS22-P | [AI育成OS_開発に向けた問題点と確認事項.pdf](source_requiments/23112026/AI育成OS_開発に向けた問題点と確認事項.pdf) | 2026-11-22 | Bản PDF cùng báo cáo đề nghị; không tính như xác nhận thứ hai — 11 trang PDF; không tự duyệt phạm vi |
| ADV22 | [★ｎ11.22AI育成OS_問題点の整理と確認事項.pdf](source_requiments/23112026/★ｎ11.22AI育成OS_問題点の整理と確認事項.pdf) | 2026-11-22 | Slide 9 lời khuyên, 7 vấn đề và 8 ưu tiên; đề nghị chuẩn bị24/11 — 12 trang PDF; không tự duyệt phạm vi |

Ngày thư mục23/11 là ngày tiếp nhận; UI không đổi thành bản23/11 hoặc SD-M23. DOCX/PDF cùng báo cáo không tạo hai lần xác nhận. [Kiểm kê20tệp](docs/requirement-review/source-inventory-current.json). Nội dung bên dưới là lịch sử các đợt trước cho phần đã có cập nhật.

> **Hiện hành — tiếp nhận23/11/2026:** đã rà QA đủ5sheet và KS đủ3sheet, so với kiểm kê20/11. QA thêm No.93–99; No.87/88 mở lại; KS thêm18ô quyết địnhK và33ô trả lời ở20261120. [Kết quả và giới hạn](docs/requirement-review/corrections-2026-11-19/QA_KS_UPDATE_2026-11-23.md). Bốn câu nội bộ đã có tại No.93–96, không xuất câu hỏi trùng. G1 BLOCKED chờ duyệt snapshot mới; G2–G4 STALE, G5/G6 BLOCKED; chưa cấp G7/G8 PASS. Các số liệu/phát biểu hiện hành20/11 bên dưới là lịch sử cho phần bị thay.

> **Cập nhật QA mới — 2026-11-20:** đã lọc trùng 5 sheet; bản nháp còn 2 câu, rút thêm 24 câu (gồm 6 câu phí/thanh toán theo yêu cầu). Các số đếm và gate ở nội dung đợt trước bên dưới là lịch sử; G1–G4 hiện STALE, G5/G6 BLOCKED. Bản chính: `docs/requirement-review/qa-drafting-2026-11-19/qa-draft.md`.

# Danh mục nguồn yêu cầu gốc

> **Bản đối chiếu hiện hành20/11:** đã đọc81trang PDF19/11 bằng chữ và hình, biên bản GJ19, QA5sheet và KS3sheet. Các thông báo chờ kiểm kê bên dưới là lịch sử. Đã cập nhật bản chính và phân tuyến36Q&A thành26câu nháp/10câu rút. Số trang mục lục/KS có chỗ lệch trang thực tế; luôn dùng locator PDF thực tế. Xem [kết quả và giới hạn](docs/requirement-review/corrections-2026-11-19/NEW_DELIVERY_IMPACT.md).

> **DEC-0001 ngày20/11:** người dùng đã chốt H65: không giới hạn số lần AI viết lại; không còn chờ quyết định số lượt hoặc yêu cầu Tech Lead chọn giữa2lần/không giới hạn. Chỉ thay đúng chủ đề; các phần nguồn khác và Independent Verification vẫn theo gate hiện hành. [Bản ghi](docs/requirement-review/corrections-2026-11-19/REPORT.md).

> **Cập nhật QA/KS ngày 20/11/2026:** vẫn16tệp;14tệp giữ hash kiểm kê trước, hai workbook đổi hash. QA không đổi giá trị/công thức cả5sheet; KS có2ô sửa, thêm2sheet và bình luận FCP, chưa có trả lời trong các cột trả lời mới. Các số liệu/hash12nguồn bên dưới là lịch sử. Kiểm kê hiện hành và phạm vi G1 STALE tại [hồ sơ tiếp nhận](docs/requirement-review/corrections-2026-11-19/NEW_DELIVERY_IMPACT.md).

## Tiếp nhận bổ sung ngày20/11/2026

Hiện có **16 tệp**:12 tệp snapshot19/11 bên dưới giữ nguyên hash và4 tệp mới trong `source_requiments/19112926/`. Không đổi tên thư mục; nội dung các tệp mới ghi ngày19/11/2026. Kiểm kê hiện hành: [source-inventory-current.json](docs/requirement-review/source-inventory-current.json).

| Mã | Tệp | Vai trò/giới hạn |
|---|---|---|
| GJ19 | [20261119_AMCOLAB様打ち合わせ_画面定義書の確認_議事録.md](source_requiments/19112926/20261119_AMCOLAB様打ち合わせ_画面定義書の確認_議事録.md) | Biên bản FCP–AMCOLAB, chưa chứng minh khách アデッソ duyệt. |
| BF19 | [業務フロー_AI育成OS.pdf](source_requiments/19112926/業務フロー_AI育成OS.pdf) | 21trang; tài liệu lập19/11, cần đối chiếu theo từng ý; mã màn khác18/11. |
| SD-T19 | [画面定義書_タレントのアプリ_AI育成OS.pdf](source_requiments/19112926/画面定義書_タレントのアプリ_AI育成OS.pdf) | 33trang; tài liệu lập19/11, cần đối chiếu theo từng ý; mã màn khác18/11. |
| SD-M19 | [画面定義書_管理画面_AI育成OS.pdf](source_requiments/19112926/画面定義書_管理画面_AI育成OS.pdf) | 27trang; tài liệu lập19/11, cần đối chiếu theo từng ý; mã màn khác18/11. |

Nguồn mới không tự thay toàn bộ tài liệu cũ hoặc đóng Q&A. Bộ sửa FV-001–012 được hoàn tất theo snapshot trước; cần đối chiếu đợt mới trước duyệt lại/gửi khách. [Tác động tiếp nhận](docs/requirement-review/corrections-2026-11-19/NEW_DELIVERY_IMPACT.md). Phần danh mục12tệp dưới là snapshot lịch sử.

Cập nhật ngày **19/11/2026** theo chỉ định mới của người dùng: **`source_requiments/` là nơi lưu tài liệu khách cung cấp ban đầu, các đợt bổ sung và nhật ký Q&A**. Giữ nguyên tên thư mục này. Danh mục chín nguồn ngày 18/11 là một bản ghi lịch sử, không còn là danh sách giới hạn nguồn hiện hành.

Kiến thức dự án được lưu trong repository để các phiên sau đọc lại. Tài liệu nằm trong bộ nguồn không đồng nghĩa mọi câu chữ đã được khách phê duyệt: cần phân biệt tài liệu do FutureCore lập, thiết kế đề xuất, ghi chú khách, câu hỏi và quyết định có căn cứ.

## 1. Cách tổ chức và tra cứu

| Thư mục | Cách sử dụng |
|---|---|
| `source_requiments/base/` | Tài liệu ban đầu và thiết kế lịch sử; dùng đối chiếu quá trình thay đổi, không phục hồi quy tắc đã được thay thế. |
| `source_requiments/16112026/` | Nhóm lưu trữ yêu cầu v2 và phương án màn hình [AG]. Tên thư mục không phải ngày ban hành của từng tài liệu: bìa DOCX ghi 13/11, PDF [AG] ghi 12/11. |
| `source_requiments/17112026/` | Biên bản họp 17/11: quyết định, việc được giao và điểm còn chờ. |
| `source_requiments/18112026/` | Hai bản định nghĩa màn hình lập ngày 18/11, gồm màn và luồng nghiệp vụ. Đọc khi rà soát màn/luồng hiện hành, đồng thời đối chiếu quyết định và Q&A. |
| `source_requiments/Q&A/` | Nhật ký hỏi đáp và bảng xác nhận. Phải đọc lại phiên bản đang có khi xử lý câu hỏi; không cố định trạng thái theo báo cáo cũ. |

Hiện kiểm kê **12 tệp**. Mã ở bảng dưới là mã tra cứu nội bộ, không phải mã yêu cầu mới của khách.

## 2. Danh mục hiện hành

| Mã | Tệp nguồn | Vai trò và giới hạn |
|---|---|---|
| QA | [AI-Talent-OS_Q&A表.xlsx](source_requiments/Q&A/AI-Talent-OS_Q&A表.xlsx) | Nhật ký Q&A. Đọc cả năm sheet: `Q&A`, `保留` (bảo lưu), `デザインFB` (góp ý thiết kế), `お知らせ・メール文章` (nội dung thông báo/thư), `追加要件` (yêu cầu bổ sung). Phân biệt câu hỏi/đề xuất E/F, trả lời G/H, trạng thái I và ghi chú; `Close` không tự xác nhận thiết kế, thương mại hoặc phát hành. |
| KS | [要件定義確認シート_AI育成OS.xlsx](source_requiments/Q&A/要件定義確認シート_AI育成OS.xlsx) | Sheet `確認事項` (các mục xác nhận): dấu OK, ghi chú, ý kiến và quyết định 17/11. Có OK không đồng nghĩa mọi ghi chú đã được giải nghĩa hoặc mọi chi tiết đã chốt. |
| YK2 | [AI育成OS_概要要件定義書_v2.docx](source_requiments/16112026/AI育成OS_概要要件定義書_v2.docx) | Yêu cầu tổng quan và hình luồng. Bìa vẫn ghi bản 0.1 ngày 13/11; dùng đường dẫn/tên phiên bản và nội dung, không suy ngày từ thư mục. Các mục cần xác nhận chưa mặc nhiên được duyệt. |
| AG | [アプリ画面案_AI育成OS.pdf](source_requiments/16112026/アプリ画面案_AI育成OS.pdf) | Phương án màn hình 12 trang ngày 12/11, T-01–T-15/M-01–M-19 theo QA No.30/68. Giữ mã [AG] cho các trích dẫn lịch sử; không dùng nhầm với mã trong định nghĩa màn hình 18/11. |
| GJ | [20261117_アデッソ様定例会_確認シートの読み合わせ_議事録.md](source_requiments/17112026/20261117_アデッソ様定例会_確認シートの読み合わせ_議事録.md) | Biên bản 17/11. Phân biệt mục quyết định với việc sẽ đề xuất, hỏi provider hoặc xác nhận sau. |
| SD-T18 | [画面定義書_タレントのアプリ_AI育成OS.pdf](source_requiments/18112026/画面定義書_タレントのアプリ_AI育成OS.pdf) | Định nghĩa màn Talent ngày 18/11: **28 trang, 16 màn T-01–T-16**, tám luồng ở trang 21–28. Trang 1 nói phản ánh nội dung đến cuộc họp 17/11; phần hình minh họa chứa tên/số/chữ tạm, mục `要確認` (cần xác nhận) vẫn còn mở. |
| SD-M18 | [画面定義書_管理画面_AI育成OS.pdf](source_requiments/18112026/画面定義書_管理画面_AI育成OS.pdf) | Định nghĩa màn Manager ngày 18/11: **34 trang, 20 màn M-01–M-20**, 11 luồng ở trang 24–34. Có M-20 nhập thông tin Talent; mô tả màn mới không tự đóng No.74 hoặc xác nhận phạm vi/chi phí. Đọc cảnh báo và cách đọc ở trang 1. |
| YK1 | [AI育成OS_概要要件定義書.docx](source_requiments/base/AI育成OS_概要要件定義書.docx) | DOCX ban đầu, được bổ sung vào danh mục nguồn lịch sử theo cách tổ chức mới. Bìa cũng ghi bản 0.1 ngày 13/11; không đồng nhất với YK2 chỉ vì bìa trùng. Không ưu tiên hơn nội dung đã được thay thế. |
| GT | [画面遷移図と画面案_AI育成OS.pdf](source_requiments/base/画面遷移図と画面案_AI育成OS.pdf) | Sơ đồ chuyển màn cũ tám trang ngày 11/11; không dùng lại mã/lựa chọn cũ đã được thay thế. |
| SM | [要件説明資料_AI育成OS.pdf](source_requiments/base/要件説明資料_AI育成OS.pdf) | Tài liệu giải thích cũ 42 trang; còn LINE, lượt miễn phí và phân loại cũ. Dùng tra lịch sử. |
| TK-T | [Thiết kế Talent](source_requiments/base/★AI育成OS_タレントアプリ画面_かわいい版.pdf) | Thiết kế trực quan ban đầu 12 trang, bộ mã L. Nội dung cũ có thể đã được yêu cầu/quyết định/màn mới thay thế. |
| TK-M | [Thiết kế Manager](source_requiments/base/★AI育成OS_マネージャー管理画面_PC_携帯_カテゴリー_AI指示.pdf) | Thiết kế trực quan ban đầu 18 trang; bộ mã M khác các bộ sau, có nội dung đề xuất nhóm/chỉ thị. Không đồng nhất mã chỉ vì cùng số. |

## 3. Những điểm cần nhớ sau đợt bổ sung 18/11

- **Mã Talent đã thay đổi:** [SD-T18] T-08 là thiết lập đăng tự động (trang 12); T-09 là hội thoại AI (trang 13); T-10 là chi tiết nháp (trang 14); thông báo chuyển sang T-15 (trang 19), phí sang T-16 (trang 20). Không tự thay ý nghĩa [AG] T-08/T-09 trong các trích dẫn cũ.
- **Manager có màn mới và màn đổi nghĩa:** [SD-M18] M-15 là nhập chỉ thị AI (trang 18), M-20 là nhập thông tin Talent (trang 23). M-20 còn đánh dấu cần xác nhận các trường nhập, đồng thời mô tả có thể xem/sửa qua ChatGPT. Phải đối chiếu No.74 (`Q&A!E74:I74`), không gửi lại lựa chọn cũ như thể chưa có tài liệu này.
- **Định nghĩa mới không tự khép câu còn mở:** cách đăng tự động ở [SD-T18] trang 12/23 còn nội dung sẽ đề xuất; QA No.70/71 vẫn `Open` trong bản hiện tại. Luồng office ở [SD-M18] trang 33 mô tả đăng nhập app, nhưng QA No.66 vẫn `Open` và cập nhật No.43 ở `Q&A!H44` vẫn dẫn tới No.66. Cần ghi khác biệt, không tự đóng câu.
- **Q&A chưa có thay đổi nội dung so với bản đã đối chiếu ngày 18/11:** SHA-256 của cả QA và KS trùng bản cũ. Snapshot 19/11: sheet `Q&A` có 76 câu, 43 `Close`/33 `Open`; No.50 nằm riêng trong `保留` và còn `Open`; `追加要件` có 25 dòng CR. Các con số này không thay việc đọc log khi file được cập nhật.

Chi tiết kiểm kê, chỉ mục màn và các điểm phải đối chiếu: [bản cập nhật nguồn 28](Phan_tich/28_Cap_nhat_danh_muc_nguon_19-11-2026.md). Đường dẫn và SHA-256 của toàn bộ nguồn: [bản kiểm kê JSON](Phan_tich/28_Kiem_ke_nguon_19-11-2026.json).

## 4. Quy tắc sử dụng và cập nhật

1. Đọc danh mục này, nguồn liên quan trong `source_requiments/` và lịch sử Q&A trước khi phân tích yêu cầu, rà luồng, soạn câu hỏi hoặc sửa đặc tả. Không tiếp tục áp dụng giới hạn “chỉ chín nguồn” của ngày 18/11.
2. `Phan_tich/`, `SCD/`, `agent_spec/`, thiết kế DB, `AGENTS.md` và `CLAUDE.md` là tài liệu dẫn xuất/hướng dẫn nội bộ. Nhiều bản lặp cùng một ý không tạo thêm bằng chứng khách đã đồng ý. Code, demo, `.env` và kết quả chạy thử không xác nhận yêu cầu khách.
3. Trích dẫn đúng mã nguồn, đường dẫn/phiên bản và vị trí: mục/hình DOCX; trang PDF **kèm mã màn của đúng bản**; sheet/No./ô Excel; mục biên bản. Ngày thư mục, ngày tạo PDF và ngày quyết định là ba thông tin khác nhau. `imageN.png` chỉ là tên ảnh nhúng, không phải số mục nghiệp vụ.
4. Quyết định mới có ngày, cùng chủ đề, thay nội dung cũ trong đúng phạm vi của nó. Tệp mới không tự thắng mọi nội dung cũ; bản vẽ mới hoặc ô đề xuất không tự trở thành câu trả lời. Nếu còn khác nhau thì ghi xung đột và phần cần xác nhận.
5. Tách bốn việc: khách chốt hành vi; đội chốt thiết kế; hai bên chốt phạm vi/giá/lịch; chủ dự án chốt phát hành. Q&A `Close` hoặc việc khách gửi bản màn không tự đóng cả bốn. Im lặng không được coi là phê duyệt.
6. Trong bộ nguồn hiện tại chưa có bản hợp đồng/SOW/báo giá ký độc lập. Việc nguồn có nhắc các văn bản đó không chứng minh đã đối chiếu bản ký hoặc được duyệt thương mại.
7. Giữ nguyên tệp trong `source_requiments/`. Ghi kết quả đối chiếu ở tài liệu dẫn xuất. Khi người dùng thêm/thay nguồn, cập nhật danh mục, ngày/phạm vi, số trang/sheet và hash; không lặng lẽ đổi mã nguồn cũ sang tài liệu mới.
8. Với câu hỏi, chỉ đưa quyết định nghiệp vụ/phạm vi thật sự cần khách. Câu có No. tiếp tục phân rã tại No. đó, không cấp số Q&A mới/gửi lặp. Việc đội/provider xử lý được phải có người và đầu ra riêng. Trước khi dùng bộ câu hỏi cũ, đối chiếu tài liệu 18/11, nhất là No.70/71/74 và bộ mã màn.

## 5. Cách đọc workbook15

`Phan_tich/15_Cau_hoi_lam_ro_luong.xlsx` là bảng theo dõi nội bộ, không phải nhật ký Q&A gốc. `Luong` và `Chi_tiet` là danh mục đầy đủ; `Gui_khach` là các quyết định dự thảo còn mở, có lựa chọn/ảnh hưởng/căn cứ; `Noi_bo` là việc đội chuẩn bị và đồng bộ. Không tự coi bản dự thảo là đã gửi/được duyệt. Giữ nguyên các dòng `確認` (mục cần xác nhận) trong `Luong`; câu trả lời khách phải có căn cứ ngược về nguồn gốc hiện hành.
