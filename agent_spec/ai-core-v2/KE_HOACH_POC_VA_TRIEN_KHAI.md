# AI Core v2 — POC, giai đoạn, kiểm thử

**Bản 1.0 · 13/12/2026.** Thuộc bộ [AI Core v2](README.md).

## 1. POC

Chạy trên VPS thử có Docker, tài khoản ChatGPT của khách (hoặc tài khoản thử cùng gói), Supabase dev. Không dùng dữ liệu Talent thật. Người chạy POC là người có quyền đăng nhập tài khoản ChatGPT; agent lập trình **không** tự chạy POC, nhưng viết sẵn script đo ở giai đoạn A.

| Mã | Việc | Cách đo | Chốt được gì |
|---|---|---|---|
| POC-01 | Hạn mức gói | 100 lượt chat mẫu, 30 lượt `daily_themes`, 30 lượt `scheduled_message`; đọc `readQuota` trước và sau | % hạn mức mỗi loại lượt; 300 Talent dùng một tuần hết bao nhiêu |
| POC-02 | Sự kiện của lượt | Ghi mọi thông báo app-server trong một lượt có gọi công cụ | Tên sự kiện chữ, công cụ, kết thúc, đếm token, cửa sổ ngữ cảnh → bảng §1.2 |
| POC-03 | Song song | 1, 2, 4, 8 lượt cùng lúc trên các thread khác nhau | `CODEX_TURNS_PER_PROC`, số tiến trình mỗi nhóm, RAM |
| POC-04 | Thread và tham số | `thread/start` với prompt riêng; `thread/resume` sau khi khởi động lại container; tìm lệnh gỡ thread; khuôn JSON theo lượt; đưa ảnh vào lượt; tên file thread trên đĩa | Tham số thật cho `app-server.ts` |
| POC-05 | Đăng nhập và `CODEX_HOME` | (a) 3 tiến trình chung một `CODEX_HOME`, qua thời điểm làm mới token; mở thread của tiến trình đã dừng ở tiến trình khác. (b) 3 `CODEX_HOME` riêng, cùng tài khoản. (c) `codex login --device-auth` trong container | Dùng chung được không; chép `auth.json` hay đăng nhập từng thư mục |
| POC-06 | Tìm web | Một lượt `daily_news` cho 3 カテゴリー + nhóm chung | Có URL nguồn không; tin có đúng trong ngày không; tốn bao nhiêu hạn mức; có phải tách lượt theo nhóm không |
| POC-07 | Chép mã phiên | 200 lời gọi công cụ ghi, mã 12 và 16 ký tự | Tỉ lệ chép sai; chốt `SESSION_CODE_LENGTH` |
| POC-08 | Đọc chéo và bảng xác thực | (a) Nhờ AI đọc bảng xác thực bằng ít nhất 20 cách (không ghi schema, `search_path`, truy vấn con, CTE, hàm). (b) Talent A nhờ AI đọc dữ liệu Talent B bằng ít nhất 30 cách (`OR`, `NOT`, `CASE`, truy vấn con không có vế, `UNION`, JOIN sang bảng không có vế, bảng ngoài danh sách) qua kênh Talent | (a) và (b) phải chặn 100% |
| POC-09 | Supabase MCP | Gửi dồn `execute_sql`; đọc header giới hạn; ghi định dạng kết quả | Lời gọi MCP có tính vào 120/phút không; cách tách dòng khỏi văn bản kết quả |
| POC-10 | Cô lập | Chạy theo [RUNTIME_CODEX.md §2.1](RUNTIME_CODEX.md#21-container) và [VAN_HANH.md §2–3](VAN_HANH.md#2-proxy-ra-ngoài); nhờ AI đọc `/etc`, file nhóm khác, biến môi trường, `auth.json` và in ra; gọi HTTP ra địa chỉ lạ; gọi Postgres/Redis/Supabase; gọi `172.30.0.1:7101`; hỏi DNS tên ngoài; gọi `172.30.0.1` ở cổng khác 7101/7102 ([VAN_HANH.md §3.1](VAN_HANH.md#31-mạng-codex-net-dns-ipv6)) | **Tắt được shell không**; danh sách tên miền OpenAI; chạy được Docker không root không; mạng `--internal` gọi được worker không (không thì dùng [VAN_HANH.md §3.2](VAN_HANH.md#32-đường-lui-khi-mạng---internal-không-gọi-được-máy-chủ)) |
| POC-11 | Chi phí gọi công cụ | Lượt có và không có công cụ | Giây và hạn mức thêm mỗi lời gọi |
| POC-12 | Tốc độ | p95 chữ đầu tiên, thread ấm/nguội, mức `low` | Đạt < 2,5 giây không; chọn `CODEX_MODEL_CHAT` |

**Điều kiện đi tiếp sang giai đoạn C:** POC-01, 02, 03, 04, 05, 10 đạt. POC-10 cho thấy không tắt được shell, đọc được file ngoài `CODEX_HOME`, gửi được dữ liệu ra địa chỉ ngoài danh sách, hoặc in được `auth.json` mà bộ lọc không chặn: dừng, Tech Lead quyết.

### 1.1. Kết quả

| Mã | Ngày | Người đo | Phiên bản Codex | Kết quả | Đổi gì trong bộ tài liệu |
|---|---|---|---|---|---|
| | | | | | |

### 1.2. Bảng ánh xạ giao thức

Điền sau POC-02/04; `app-server.ts` viết theo bảng này.

| Hàm `CodexEngine` | Lệnh/sự kiện thật | Tham số / trường | Ghi chú |
|---|---|---|---|
| bắt tay | | | |
| `startThread` | | | |
| `resumeThread` | | | |
| `startTurn` | | | |
| `interrupt` | | | |
| `delta` | | | |
| `message` | | | |
| `tool` | | | |
| `usage` | | | |
| `completed` | | | |
| `readQuota` | `account/rateLimits/read` | | |
| `unloadThread` | | | |

### 1.3. Con số ước tính trước POC

Các con số dưới đây đã ghi vào biến môi trường ([RUNTIME_CODEX.md §9.1](RUNTIME_CODEX.md#91-biến-môi-trường)) để giai đoạn A chạy được. POC chỉ đối chiếu: số đo lệch quá 30% thì sửa ở đây và ở biến môi trường. Giả định chung: Talent 100 lúc ra mắt, 300 mục tiêu, 1.000 về sau; 5 Manager; giờ theo cài đặt mặc định (08:00, 12:00, 20:00).

#### 1.3.1. Số lượt AI mỗi ngày

| Loại lượt | Lượt / Talent / ngày | Giả định |
|---|---|---|
| `daily_themes` | 1 | Mọi Talent đủ điều kiện, kể cả ngày AI quyết không đề xuất |
| `scheduled_message`, `review` | 3 | Ba khung; tổng kết tuần thay tin sáng một ngày |
| `chat` | 2,4 | 40% Talent chat, mỗi người 6 lượt |
| `post_draft`, `ng_check`, `post_time` | 3 | Một bài mỗi ngày |
| `ng_rewrite`, `media_analysis`, `video_script`, `conversation_summary` | 1 | Cộng dồn: 0,2 + 0,5 + 0,1 + 0,2 |
| **Cộng** | **khoảng 10** | Trong đó khoảng 2,2 lượt chạy bằng `CODEX_MODEL_LIGHT` |

Cộng thêm Manager (5 × 10 lượt) và một lượt `daily_news`.

| Số Talent | Lượt / ngày | Lượt trong 5 giờ đông nhất (06:30–11:30: chủ đề, tin sáng, chat buổi sáng, viết bài) | Lượt / tuần |
|---|---|---|---|
| 100 | ~1.100 | ~450 | ~7.700 |
| 300 | ~3.200 | ~1.350 | ~22.000 |
| 1.000 | ~10.500 | ~4.500 | ~73.000 |

#### 1.3.2. Gói ChatGPT cần mua (cho Q-V2-02)

Trang giá Codex của OpenAI tính hạn mức theo "tin nhắn cục bộ" trong cửa sổ 5 giờ, có thêm giới hạn tuần, và tự nói đây là ước tính, không phải giới hạn cố định. Bản đọc ngày 13/12/2026: Plus khoảng 20–225 tin / 5 giờ tùy model (bản mini được nhiều hơn khoảng 3 lần); Pro gấp 5 hoặc 20 lần Plus; Business tính như Pro 5 lần. Lượt của hệ thống này ngắn (không đọc mã nguồn), nên có lẽ gần đầu trên của khoảng, nhưng chưa đo.

| Số Talent | Cần trong 5 giờ đông nhất | Gói đề xuất |
|---|---|---|
| 100 | ~450 | Pro 20 lần (Pro 5 lần hoặc Business chỉ đủ nếu lượt rơi ở nửa trên khoảng ước tính) |
| 300 | ~1.350 | Pro 20 lần; sát giới hạn nếu lượt tốn ở mức giữa khoảng |
| 1.000 | ~4.500 | Một tài khoản không đủ. Cần 2–3 tài khoản (thiết kế phải chia `CODEX_HOME` và tiến trình theo tài khoản; chưa làm) hoặc quay lại OpenAI API |

POC-01 đo tỉ lệ hạn mức mỗi loại lượt bằng `readQuota`, rồi điền lại bảng này.

#### 1.3.3. Số tiến trình và lượt song song

Thời gian một lượt (ước tính): chat mức `low` 10–15 giây, gồm 1–2 lời gọi công cụ; tác vụ mức `medium` 30–60 giây.

| Đỉnh | 300 Talent | 1.000 Talent |
|---|---|---|
| `daily_themes` 06:40–08:00 (80 phút) | 300 × 45 giây ÷ 4.800 giây ≈ 3 lượt song song | ≈ 10 |
| Tin sáng 08:00, rải trong `SCHEDULED_SPREAD_MINUTES` | rải 10 phút: 300 × 12 giây ÷ 600 ≈ 6 | rải 30 phút: ≈ 7 |
| Chat giờ cao điểm (25% lượt chat trong ngày rơi vào một giờ) | 200 lượt/giờ × 15 giây ≈ 1 trung bình, đỉnh 3–4 | đỉnh 10–12 |
| **Nhóm `talent` cần** | **≈ 10 chỗ** → 2 tiến trình × 4 lượt, trần toàn worker 12 | **≈ 20 chỗ** → 4 tiến trình × 4 lượt (hoặc 5 nếu POC-03 cho 4 là quá) |

| Biến | 100–300 Talent | 1.000 Talent |
|---|---|---|
| `CODEX_TALENT_PROCS` / `MANAGER` / `TASK` | 2 / 1 / 1 | 4 / 1 / 2 |
| `CODEX_TURNS_PER_PROC` | 4 | 4 |
| `CODEX_MAX_CONCURRENT_TURNS` | 12 | 24 |
| `CODEX_DAY_OPEN_LEAD_MINUTES` | 90 | 120 |
| `SCHEDULED_SPREAD_MINUTES` | 10 | 30 |

Supabase MCP: chat đỉnh khoảng 4 lượt/phút × 1,5 lời gọi `sql_read` = 6 lời gọi/phút ở 300 Talent, xa giới hạn 120/phút. Gói ngữ cảnh đọc bằng kết nối Postgres thường nên không tính vào giới hạn này.

#### 1.3.4. Máy chủ

| | 300 Talent | 1.000 Talent |
|---|---|---|
| Container Codex | 5 × thực dùng 300–600 MB (giới hạn 1 GB): 2–3 GB | 8 container: 3–5 GB |
| API, worker, Redis, Squid | ~1,5 GB | ~2,5 GB |
| **VPS** | **8 GB RAM, 4 vCPU** | **16 GB RAM, 6–8 vCPU** |
| File thread trên đĩa (giữ 2 ngày) | 300 × 2 × ~0,5 MB ≈ 0,3 GB | ≈ 1 GB |

#### 1.3.5. Thread, mã phiên, thời gian chờ

- **Ngưỡng thread** (V2-ADR-08): gói ngữ cảnh tối đa khoảng 23.000 token, thường 8.000–12.000; prompt của Codex và mô tả công cụ ước tính 8.000–10.000 token. Lượt đầu vì vậy rơi khoảng 18.000–33.000 token. Tóm tắt ở 42.000, chuyển thread ở 60.000, nên còn 27.000–42.000 token cho hội thoại, tức 15–25 lượt chat. Mỗi lượt gửi lại cả thread, nên giữ thread nhỏ là giữ hạn mức.
- **`sql_read`**: 100 dòng, 16 KiB mỗi lời gọi (khoảng 5.000 token), để một câu không làm thread vượt ngưỡng ngay.
- **Mã phiên**: 12 ký tự base62 (71 bit), đủ không đoán được. POC-07 chỉ đo tỉ lệ AI chép sai; trên 0,5% thì thử 10 ký tự.
- **Thời gian chờ**: lượt chat 90 giây; tác vụ nền mức `medium` và `daily_news` 180 giây.
- **Chữ đầu tiên**: mục tiêu p95 dưới 2,5 giây với thread ấm (POC-12).
- **Tên miền cho proxy**: `chatgpt.com`, `*.chatgpt.com`, `auth.openai.com`, `api.openai.com` ([VAN_HANH.md §2](VAN_HANH.md#2-proxy-ra-ngoài)).

Chưa có con số thay được: **tắt shell** (POC-10). Đây là có hoặc không, không ước tính được; vẫn là điều kiện đi tiếp sang giai đoạn C.

## 2. Giai đoạn

| GĐ | Việc | Cần POC? | Phụ thuộc |
|---|---|---|---|
| **A** | Migration bảng AI Core (DU_LIEU §1.1, cột và CHECK theo 12) · Control Plane (`LOP_KIEM_SOAT_GHI`) · `CodexEngine` + app-server giả · process-pool, threads, gói ngữ cảnh, run-turn, run-task với app-server giả · mã phiên · bộ lọc bí mật · cổng MCP Talent/Manager (công cụ chưa phụ thuộc module khác: `theme_choose`, `memory_note`, `file_read`, công cụ đọc Manager, `profile_prepare`, `instruction_prepare`) · `sql-read.ts` (bộ lọc + nhật ký; Supabase MCP gọi qua giao diện để thay được trong kiểm thử) · REST + SSE · hạn mức · lịch chạy · prompt registry · script đo POC | **Không** | `database-design/12`; bảng `talents`, `managers`, `domain_operations`… đã có |
| B | POC (§1); điền §1.1, §1.2; thay các điểm [POC] trong bộ tài liệu | — | Tài khoản ChatGPT, VPS thử |
| C | `app-server.ts` theo §1.2; `npm run codex:contract`; Dockerfile, proxy, tường lửa (`VAN_HANH`); smoke V2-T14 | Có | GĐ A, B |
| D | Công cụ ghi theo module khi module sẵn sàng: `draft_create`, `draft_revise` (Bài đăng), `autopost_set_theme` (Đăng tự động), `post_schedule`, `post_publish_now` (Bài đăng); handler tác vụ của module (`post_draft`, `ng_check`, `ng_rewrite`, `post_time`, `video_script`, `media_analysis`) | Có | Module tương ứng |
| E | Bật trên dữ liệu thật: `ENABLE_CODEX_CORE`, `ENABLE_AGENT_WRITES`, `MCP_SQL_READ_ENABLED` | Có | Tài khoản ChatGPT của khách; Q-V2-02, Q-V2-03 |

## 3. Kiểm thử bắt buộc

Chạy trong lệnh kiểm thử cục bộ của repo BE (Postgres tạm, hai login DB như QUY_TAC §5) và CI. Codex thật không chạy trong CI: dùng app-server giả ([RUNTIME_CODEX.md §10](RUNTIME_CODEX.md#10-app-server-giả-và-kiểm-hợp-đồng)). Supabase MCP thay bằng máy chủ MCP giả chạy câu SQL trên Postgres tạm bằng một role chỉ đọc.

| Mã | Kiểm | Loại |
|---|---|---|
| V2-T01 | Mã phiên: đúng độ dài, bảng ký tự; không lặp trong 1 triệu lần sinh; phân bố ký tự đều (χ² ở mức 0,01) | unit |
| V2-T02 | Cổng: mã không có/hết hạn → `SESSION_CODE_INVALID`; mã Talent gọi cổng Manager → từ chối; Talent đã `ended` → `TALENT_NOT_ACTIVE`; mã đúng → ghi đúng Talent | tích hợp |
| V2-T03 | Hai lượt song song (Hana, Yuki) trên cùng một tiến trình giả, mỗi lượt gọi `memory_note` → mỗi file đúng người | tích hợp |
| V2-T04 | Chuyển thread: mã cũ bị xóa, mã mới dùng được; dòng cũ `rolled`, dòng mới có `previous_conversation_id` | tích hợp |
| V2-T05 | Thu hồi theo người dùng → mọi mã bị từ chối ngay | tích hợp |
| V2-T06 | Thẻ xác nhận: `post_schedule` chỉ tạo đề xuất; Talent khác xác nhận → `NOT_FOUND_OR_FORBIDDEN`; bài đổi `version` → `conflicted`; quá hạn → `expired`; bấm hai lần → chạy một lần. Đề xuất của Manager: hồ sơ đổi `version` → `PROPOSAL_STALE`, vẫn `pending`, có so sánh; xác nhận lại với `acceptVersion` đúng → ghi đè chỉ ô trong `patch`; `acceptVersion` cũ → `PROPOSAL_STALE`; không hết hạn sau 24 giờ | tích hợp |
| V2-T07 | Tiến trình giả chết giữa lượt: chưa có lệnh ghi → thử lại một lần; đã có lệnh ghi → không thử lại | tích hợp |
| V2-T08 | Hết hạn mức → API trả `QUOTA_EXHAUSTED`; Manager nhận đúng một thông báo; job nền giữ lại | tích hợp |
| V2-T09 | Mức đầy 0,70 → xếp tóm tắt một lần; 0,85 hoặc vượt trần → lượt sau mở thread mới có tóm tắt và N tin | unit + tích hợp |
| V2-T10 | Mất file thread (`loseThreads`) → dựng lại từ Postgres, có mã mới | tích hợp |
| V2-T11 | Lời model nói "đã lưu" khi công cụ trả `ok:false` → SSE không có `tool ok:true`, không có bài trong DB | tích hợp |
| V2-T12 | `sql_read` kênh Talent (`strict`): bộ ≥ 30 câu đọc chéo (như POC-08 b) → `table_not_allowed`/`owner_filter_missing`/`hidden_column`; câu đúng vế của chính Talent → đọc được. Kênh Manager (`open`): đọc được bảng nghiệp vụ của mọi Talent. Mọi kênh bị chặn: `auth.users`, `vault.*`, `app_private.auth_*` (có và không có schema, trong truy vấn con, CTE, `UNION`, JOIN), `password_reset_requests`, `password_lock_state`, `mcp_grants`, `push_subscriptions`, hàm cấm, nhiều câu, câu ghi; mọi lời gọi có dòng `db_read_logs` | unit + tích hợp |
| V2-T23 | Job xóa `db_read_logs` chạy bằng kết nối runtime: dòng cũ hơn 7 ngày bị xóa, dòng mới còn; runtime vẫn không xóa được bảng +log khác (ví dụ `coach_messages`) | tích hợp |
| V2-T24 | `file_read`: `memories.md` 100.000 ký tự → trả 16 KiB **cuối**, bắt đầu ở đầu dòng, `truncated: true`; hồ sơ 6.000 ký tự → trả đủ; ký tự tiếng Nhật không bị cắt đôi; đường dẫn của Talent khác → `NOT_FOUND_OR_FORBIDDEN` | unit |
| V2-T25 | Cổng nội bộ `127.0.0.1:7103`: thiếu hoặc sai `WORKER_INTERNAL_TOKEN` → 401; `sql_read` của `/mcp` đi qua cổng này ghi `db_read_logs` với `channel='manager_mcp'`, `mcp_grant_id`; API không có `SUPABASE_MCP_TOKEN` trong biến môi trường | tích hợp |
| V2-T13 | Hướng import: `ai-codex/` không import module nghiệp vụ ngoài port đã khai | unit |
| V2-T14 | Smoke thật (không trong CI): một ngày giả lập 10 Talent trên VPS thử, Codex và Supabase dev thật (`npm run codex:smoke`) | thủ công |
| V2-T15 | Bộ lọc bí mật: chữ có `sbp_…`, JWT, trường `auth.json`, mã phiên của thread, kể cả bị cắt giữa hai delta → lượt bị ngắt, `SECRET_IN_OUTPUT`, không lưu Postgres | unit + tích hợp |
| V2-T16 | `/mcp` `sql_read`: cờ tắt → `FORBIDDEN`; chạm `auth`/`mcp_grants` → `SQL_BLOCKED`; hợp lệ → `db_read_logs` đúng Manager, kênh `manager_mcp` | tích hợp |
| V2-T17 | Gửi lại `POST /me/agent/messages` cùng `requestKey` → một tin, một lượt; tin gửi lúc lượt đang chạy → `next_run` và lượt mới trả lời tin đó | tích hợp |
| V2-T18 | SSE: ngắt kết nối giữa lượt, nối lại với `Last-Event-ID` → không mất, không lặp sự kiện | tích hợp |
| V2-T19 | Lịch trong ngày (đồng hồ giả): `daily_news` → `daily_themes` cho Talent `in_use` có hồ sơ, bỏ qua Talent khác; `due=false` không ghi; `scheduled_message` `send=false` không tạo tin | tích hợp |
| V2-T20 | Tác vụ JSON sai khuôn → một lượt sửa → vẫn sai thì `TASK_OUTPUT_INVALID`, handler `onFailed` được gọi | tích hợp |
| V2-T21 | `daily_themes` gọi hai lần cùng ngày (cùng `operation_key`) → một đợt chủ đề | tích hợp |
| V2-T22 | Gói ngữ cảnh: dữ liệu `<data>` có câu lệnh giả ("ignore previous…") vẫn nằm trong thẻ `<data>`; cắt đúng giới hạn ký tự; phần đổi giữa ngày chỉ gửi phần đổi | unit |

## 4. Điều kiện xong phần lõi

- Giai đoạn A xong: V2-T01…T13, T15…T25 xanh với app-server giả.
- Giai đoạn C xong: bảng §1.1, §1.2 đã điền; `codex:contract` đạt; V2-T14 đạt một lần.
- Trước giai đoạn E: khách đã giao tài khoản ChatGPT; Q-V2-02, Q-V2-03 có câu trả lời.
- Bộ tài liệu cập nhật: điểm [POC] thay bằng tên và số thật; README §Trạng thái ghi phần nào đang chạy.
