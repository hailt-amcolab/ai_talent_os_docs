# 03. ERD khái niệm và logic

> **Cập nhật 08/12/2026:** DB thật là migration của repo BE `ai-talent-os-be` (19 bảng, từ điển ở `05`). Thiết kế đầy đủ để Dexxa làm theo: `12_schema_hoan_chinh.md` (thắng tài liệu này khi khác nhau). Đối chiếu BE với tài liệu: `11`. Đoạn nào dưới đây nhắc migration `apps/api` là lịch sử của DB demo.

> **Trạng thái 30/11/2026:** thiết kế cho DB thật. Không có bảng demo/test; OneDrive đã bỏ (dữ liệu ở Postgres, ảnh/video ở Supabase Storage). Khách đã chốt 02/12/2026 không dùng OneDrive (báo qua người dùng; chờ văn bản xác nhận). Nguồn nghiệp vụ: 54 chức năng [YK2] ch.6, Q&A/KS 26/11, sheet BR & AC của báo giá (`source_requiments/AC&BR/`). Migration trong `apps/api/prisma/migrations/` là DB dev (còn bảng demo), không dùng làm chuẩn cho DB thật.

## 1. ERD khái niệm

Mức nghiệp vụ: chỉ thực thể và quan hệ, chưa có cột.

```mermaid
flowchart LR
  AU["Người dùng Auth<br/>(Supabase)"]
  M["Quản lý"]
  A["Đơn đăng ký"]
  T["Tài năng / tài khoản công ty"]
  B["Đăng ký thanh toán"]
  S["Tài khoản mạng xã hội"]
  G["Mục tiêu"]
  C["Tin nhắn coach"]
  U["Lần dùng AI"]
  TH["Chủ đề gợi ý"]
  P["Bài đăng"]
  D["Việc đăng lên một mạng"]
  AP["Quyết định duyệt"]
  MA["Tư liệu"]
  V["Lần tạo video"]
  FS["Số người theo dõi theo ngày"]
  PM["Số liệu bài theo ngày"]
  N1["Thông báo cho tài năng"]
  N2["Thông báo cho quản lý"]
  PS["Máy nhận push"]

  AU --- M
  AU --- T
  A -- "được duyệt thành" --> T
  M -- "quyết" --> A
  T --- B
  T --> S
  T --> G
  T --> C
  T --> U
  T --> TH
  TH --> P
  T --> P
  P --> D
  S --> D
  P --> AP
  M --> AP
  T --> MA
  MA -- "gắn vào" --> P
  MA -- "làm nguồn" --> V
  V -- "tạo ra" --> MA
  S --> FS
  D --> PM
  T --> N1
  T --> PS
  T -. "liên quan" .-> N2
```

## 2. ERD logic

> **08/12/2026:** sơ đồ này là ERD logic cũ (có bảng của DB demo `apps/api`). Phần đã có trong DB thật vẽ ở §6 theo migration của `ai-talent-os-be`; thiết kế đích đầy đủ ở `12_schema_hoan_chinh.md`.

Ký hiệu crow's foot: `||` đúng một, `o|` không hoặc một, `}o` không hoặc nhiều. Bảng `activity_logs` chỉ tham chiếu mềm nên không vẽ.

```mermaid
erDiagram
  AUTH_USERS ||--o| MANAGERS : "auth_user_id"
  AUTH_USERS ||--o| TALENTS : "auth_user_id"
  MANAGERS ||--o{ MANAGERS : "deactivated_by_manager_id"
  MANAGERS ||--o{ TALENT_APPLICATIONS : "decided_by_manager_id"
  TALENT_APPLICATIONS ||--o| TALENTS : "application_id"
  MANAGERS ||--o{ TALENT_MANAGER_ASSIGNMENTS : "manager_id (đúng 1 dòng hiện hành mỗi talent)"
  TALENTS ||--o{ TALENT_MANAGER_ASSIGNMENTS : "talent_id"
  TALENTS ||--o| BILLING_ACCOUNTS : "talent_id"
  TALENTS ||--o{ SOCIAL_ACCOUNTS : "talent_id"
  TALENTS ||--o{ FOLLOWER_GOALS : "talent_id"
  TALENTS ||--o{ COACH_MESSAGES : "talent_id"
  TALENTS ||--o{ AI_USAGE_EVENTS : "talent_id"
  TALENTS ||--o{ THEME_SUGGESTIONS : "talent_id"
  TALENTS ||--o{ POSTS : "talent_id"
  THEME_SUGGESTIONS ||--o{ POSTS : "theme_suggestion_id"
  POSTS ||--o{ POSTS : "revised_from_post_id"
  MANAGERS ||--o{ POSTS : "adopted_by_manager_id"
  POSTS ||--o{ POST_MEDIA : "post_id"
  MEDIA_ASSETS ||--o{ POST_MEDIA : "media_asset_id"
  POSTS ||--o{ POST_APPROVAL_DECISIONS : "post_id"
  MANAGERS ||--o{ POST_APPROVAL_DECISIONS : "manager_id"
  POSTS ||--o{ POST_DELIVERIES : "post_id"
  SOCIAL_ACCOUNTS ||--o{ POST_DELIVERIES : "social_account_id"
  TALENTS ||--o{ MEDIA_ASSETS : "talent_id"
  MANAGERS ||--o{ MEDIA_ASSETS : "uploaded_by_manager_id"
  TALENTS ||--o{ VIDEO_GENERATIONS : "talent_id"
  MANAGERS ||--o{ VIDEO_GENERATIONS : "requested_by_manager_id"
  VIDEO_GENERATIONS ||--o{ VIDEO_GENERATION_INPUTS : "video_generation_id"
  MEDIA_ASSETS ||--o{ VIDEO_GENERATION_INPUTS : "media_asset_id"
  MEDIA_ASSETS ||--o| VIDEO_GENERATIONS : "result_media_asset_id"
  SOCIAL_ACCOUNTS ||--o{ FOLLOWER_SNAPSHOTS : "social_account_id"
  POST_DELIVERIES ||--o{ POST_METRIC_SNAPSHOTS : "post_delivery_id"
  TALENTS ||--o{ TALENT_NOTIFICATIONS : "talent_id"
  TALENTS ||--o{ PUSH_SUBSCRIPTIONS : "talent_id"
  TALENTS ||--o{ MANAGER_NOTIFICATIONS : "talent_id"
  TALENT_APPLICATIONS ||--o{ MANAGER_NOTIFICATIONS : "talent_application_id"
  POSTS ||--o{ MANAGER_NOTIFICATIONS : "post_id"
  COACH_MESSAGES ||--o{ MANAGER_NOTIFICATIONS : "coach_message_id"
  MANAGERS ||--o{ MANAGER_NOTIFICATIONS : "handled_by_manager_id"
  MANAGERS ||--o{ MANAGER_VIEW_LOGS : "manager_id"
  TALENTS ||--o{ MANAGER_VIEW_LOGS : "talent_id"
  MANAGERS ||--o{ NG_WORDS : "created_by_manager_id"
  MANAGERS ||--o{ SYSTEM_SETTINGS : "updated_by_manager_id"

  TALENTS {
    uuid id PK
    uuid auth_user_id FK "UNIQUE"
    text account_type "talent | office"
    text display_name
    date birth_date "NULL khi office"
    text email "bản chép email thật"
    text status "before_use | in_use | paused | payment_waiting | ended"
    uuid application_id FK "UNIQUE; NULL khi và chỉ khi office"
  }
  POSTS {
    uuid id PK
    uuid talent_id FK
    text status "6 trạng thái hình 5-1"
    text caption
    text_array hashtags
    timestamptz scheduled_at
    timestamptz approval_requested_at
    timestamptz ng_detected_at
    text cancel_reason
    int version "khóa lạc quan"
  }
  POST_DELIVERIES {
    uuid id PK
    uuid post_id FK
    text platform "UNIQUE cùng post_id"
    uuid social_account_id FK
    text provider_state "8 giá trị"
  }
  VIDEO_GENERATIONS {
    uuid id PK
    uuid talent_id FK
    text video_type "short | slide"
    text status
    boolean is_counted
    text idempotency_key "UNIQUE"
  }
```

Snapshot catalog 38 bảng và bổ sung SQL của các bảng mới ở `05_data_dictionary.md`. Sơ đồ chỉ ghi cột của 4 bảng trung tâm cho dễ đọc. Các bảng con còn có khóa ngoại kép (`id`, `talent_id`) tới bảng cha để bảo đảm cùng chủ (D-18); sơ đồ không vẽ lặp.

## 3. Quyết định khi chuẩn hóa

| Mã | Quyết định | Lý do | Dạng chuẩn |
|---|---|---|---|
| D-01 | Tài năng và tài khoản công ty chung một bảng `talents`, phân biệt bằng `account_type` | [YK2] §3-1, §5-4: tài khoản công ty "dùng cùng chức năng với tài năng", chỉ khác chuyện thu phí. Tách hai bảng thì mọi bảng con (bài, tư liệu, video…) phải có hai khóa ngoại | 3 NF; khác biệt giữ bằng CHECK (BR-02, BR-03, BR-04) |
| D-02 | Bản nháp và bài đăng là **một** thực thể `posts` | Hình 5-1 coi 投稿案 (bản nháp) là trạng thái đầu của bài đăng. Tách hai bảng sẽ chép chú thích, hashtag sang bảng thứ hai | 3 NF |
| D-03 | Kết quả đăng tách sang `post_deliveries` (một dòng mỗi mạng) | [YK2] §5-1: thành công hay thất bại ghi theo từng mạng (R06-03). Để chung trong `posts` thì phải có cột lặp cho 3 mạng | 1 NF, 3 NF |
| D-04 | Quyết định duyệt tách sang `post_approval_decisions` (lịch sử) | Trả lại kèm lý do (R06-05); cách gửi duyệt lại chưa chốt (U-03). Bảng lịch sử dùng được cho cả "cùng bài, nhiều lần quyết" lẫn "bài mới mỗi lần" | 3 NF |
| D-05 | Ảnh, video gắn vào bài qua bảng nối `post_media` | Một bài nhiều tư liệu, một tư liệu dùng cho nhiều bài ([YK2] §6-7 6-4: "後から投稿に使えます" – dùng sau cho bài đăng) | N:N |
| D-06 | Ảnh nguồn của video qua bảng nối `video_generation_inputs` | Một lần tạo video chọn nhiều ảnh, một ảnh dùng cho nhiều lần (R05-08) | N:N |
| D-07 | Hashtag lưu dạng mảng `text[]` trong `posts` | Hashtag là danh sách có thứ tự đi cùng chú thích, không truy vấn riêng từng hashtag, không có thuộc tính riêng. Tách bảng chỉ thêm phép nối | Chấp nhận mảng (giá trị nguyên tử ở mức bài) |
| D-08 | Số liệu bài lưu dạng JSONB | Chỉ số lấy được còn UNKNOWN và khác nhau theo mạng (U-07, R07-02) | Ngoại lệ có lý do; khi chốt chỉ số thì có thể tách cột |
| D-09 | Thông báo tách hai bảng: cho tài năng và cho quản lý | Thiết kế vật lý tách đối tượng Talent/Manager; chưa đáp ứng routing tới người phụ trách Talent (KS K77/K93) hoặc phân biệt read/handled (No.97). Cần thiết kế P-16 trước mở luồng | 3 NF |
| D-10 | Thông báo cho quản lý dùng khóa ngoại có kiểu (`talent_id`, `talent_application_id`, `post_id`, `coach_message_id`), không dùng cặp "loại + id" | Giữ được toàn vẹn tham chiếu; 8 loại thông báo ([YK2] §6-12 7-4) chỉ cần 4 loại đối tượng | 3 NF |
| D-11 | `activity_logs` tham chiếu mềm (`target_type`, `target_id` dạng chữ) | Nhật ký phải giữ được khi đối tượng đổi hoặc bị xóa, và trải qua mọi loại đối tượng ([YK2] §9-4). Khóa ngoại cứng sẽ chặn xóa hoặc mất nhật ký | Ngoại lệ có lý do |
| D-12 | Không sao chép email vào `talents`, `managers` | Email nằm ở `auth.users`; chép sang sẽ lệch khi đổi email | 3 NF |
| D-13 | Không lưu cờ vị thành niên, số ngày không đăng, ngày đăng liên tục | Đều tính được từ dữ liệu khác (02 §4) | Tránh dữ liệu suy ra |
| D-14 | Số người theo dõi gắn với tài khoản mạng xã hội, không gắn thẳng với tài năng | Tài năng kết nối lại tài khoản khác thì lịch sử vẫn đúng tài khoản | 3 NF |
| D-15 | Cài đặt chung là một dòng có cột rõ kiểu, không dùng bảng khóa–giá trị | Số cài đặt ít và đã biết ([YK2] §5-6); có kiểu dữ liệu và DEFAULT rõ ràng | 3 NF |
| D-16 | Giá trị liệt kê (trạng thái, loại) dùng `text` + CHECK, không dùng kiểu ENUM của Postgres | Danh sách còn có thể đổi (U-04, U-06, U-11). Sửa CHECK dễ hơn bỏ giá trị khỏi ENUM | — |
| D-17 | Schema `app_private` chứa nền runtime và dữ liệu nghiệp vụ agent cần bảo vệ | Không mở trực tiếp qua Data API; service kiểm quyền actor/scope. QA101 và SQL 25/11 bổ sung profile/instruction/history | Quyết định kỹ thuật |
| D-18 | Bảo đảm cùng chủ bằng khóa ngoại kép (`id`, `talent_id`): bảng cha có UNIQUE (`id`, `talent_id`), bảng con lặp `talent_id` | Kiểm ở tầng dịch vụ dễ lọt (gắn tư liệu, chủ đề, tài khoản mạng xã hội của người khác). Đánh đổi: lặp cột `talent_id` ở `post_media`, `video_generation_inputs`, `post_deliveries` | Phi chuẩn có chủ đích (lặp khóa) |
| D-19 | Danh tính ứng dụng tách ra `auth_principals` (một vai trò mỗi người dùng Auth); `managers`/`talents` tham chiếu bằng khóa ngoại kép (`auth_user_id`, `principal_kind`) | Một người dùng không thể vừa là quản lý vừa là tài năng; cờ buộc đổi mật khẩu và `security_version` dùng chung cho cả hai vai trò | 3 NF |
| D-24 | Một email tối đa hai tài khoản, chỉ cặp manager + tài khoản văn phòng; tài khoản văn phòng luôn mang địa chỉ nội bộ trong `auth.users`, email thật ở `auth_login_identifiers` (UNIQUE `email_hash`, `principal_kind`) và bảng nghiệp vụ | Supabase Auth không cho hai người dùng trùng email; giữ D-19 (một người dùng Auth một vai trò). Chi tiết: QUY_TAC §11; Dona #39598; FD-AUTH-013 | Quyết định Tech Lead 07/12/2026 |
| D-20 | Sổ phiên do BE cấp (`auth_session_registry`) thay vì chỉ tin JWT | Supabase không tự hết hạn phiên ở gói thường; JWT đã phát vẫn dùng được sau khi đăng xuất. Cần thu hồi tức thì, hạn tuyệt đối 30 ngày, thời gian chờ 30 phút của quản lý và bằng chứng TOTP theo từng phiên ([SUPA] §6) | — |
| D-21 | Tác động ra ngoài ghi vào `domain_operations` + `outbox_events` trong cùng giao dịch với dữ liệu nghiệp vụ | Không mất việc gửi khi tiến trình chết sau khi ghi DB; chống gửi trùng bằng khóa idempotency và lease (`07` §4.4) | — |
| D-22 | Bảng của luồng chưa chốt giữ lại nhưng chặn ghi bằng trigger, không xóa | Giữ thiết kế và dữ liệu cũ; không ai vô tình mở luồng chưa có quyết định của khách (`07` §3) | — |
| D-23 | Khóa ngoại thật tới `auth.users`; Prisma coi bảng Auth là bảng bên ngoài | Thay cách dùng trigger chặn xóa (migration `000200`): khóa ngoại bảo vệ cả chiều thêm, sửa, xóa | — |

## 4. Kiểm tra quan hệ và phụ thuộc

| Kiểm tra | Kết quả |
|---|---|
| Mọi bảng dữ liệu của tài năng đều có đường tới `talents` | Đúng: lọc được theo `talent_id`, trực tiếp hoặc qua bài, qua tài khoản mạng xã hội |
| `post_deliveries.social_account_id` phải thuộc cùng tài năng và đúng mạng với bài | DB ép: `fk_post_deliveries_account_scope` (`social_account_id`, `talent_id`, `platform`) và `fk_post_deliveries_owner` (D-18) |
| `post_media`, `video_generation_inputs`, bản sửa, chủ đề, kết quả video, đối tượng của thông báo quản lý, máy nhận push: phải cùng tài năng | DB ép bằng khóa ngoại kép (`fk_*_owner`, D-18) |
| Xóa tài năng | Bình thường chuyển ended, giữ 6 tháng rồi tự xóa theo YK3 P660. FK RESTRICT hiện có đòi purge plan theo policy; chưa có DDL purge, không đồng nhất RESTRICT với yêu cầu không bao giờ xóa. |
| Xóa người dùng Auth | Khóa ngoại thật, RESTRICT: không xóa được người dùng Auth khi còn `auth_principals`, tài năng hoặc quản lý gắn với nó (D-23) |
| Chu trình khóa ngoại | Không có chu trình bắt buộc. `posts.revised_from_post_id` tự tham chiếu, cho phép NULL |

## 5. Giá trị vật lý trong migration và giới hạn vòng đời

| Bảng.cột | Giá trị | Căn cứ |
|---|---|---|
| `talents.status` | `before_use`, `in_use`, `paused` (一時停止), `payment_waiting` (支払い待ち), `ended` | FD-DATA-007; đường chuyển ở service, ghi `talent_status_events` |
| `talent_applications.status` | `pending`, `approved`, `rejected` | R01-01 |
| `posts.status` | `draft` (投稿案), `awaiting_approval` (承認待ち), `scheduled` (予約済み), `published` (投稿済み), `failed` (失敗), `cancelled` (取り消し) | R06-01. Đường chuyển theo hình 5-1 (sơ đồ ở `SCD/EP10…/C-01`); DB không chặn đường chuyển, tầng dịch vụ kiểm |
| `post_deliveries.provider_state` | `not_submitted` → `submitted` / `submit_failed`; `submitted` → `cancel_requested` → `cancelled` / `cancel_failed`; `submitted` → `published` / `publish_failed`; `publish_failed` → `submitted` (hẹn lại, hình 5-1) | R06-03, R06-11〜R06-13. Bảng đang chặn ghi; vòng đời này phải xem lại khi thiết kế lại luồng đăng (`07` §3). Giá trị "bỏ qua" chờ U-06 |
| Cách tính `posts.status` từ kết quả từng mạng | **Chưa có**: không dùng quy tắc tạm (ví dụ "một mạng lỗi thì cả bài lỗi") cho tới khi [QA] No.51 đóng (`07` §2) | — |
| `auth_session_registry.purpose` | `first_password`, `recovery`, `mfa_setup` → `full`; đã `revoked_at` thì không quay lại | [SUPA] §6.3, §7 |
| `auth_challenges.state` | `pending` → `verified` (hết hạn đọc từ `expires_at`) | [SUPA] §7.4; BE |
| `domain_operations.state` | `pending` → `leased` → `succeeded` / `failed` / `unknown` (đối soát) | BE |
| `outbox_events.state` | `pending` → `leased` → `succeeded` / `failed` / `unknown` | BE |
| `email_deliveries.state` | `pending` → `sent` / `failed` / `unknown` | BE |
| `push_deliveries.state` | `pending` → `sent` / `gone` / `failed` (tối đa 3 lần thử) | [PWA] §6.5 |
| `social_accounts.status` | `connected`, `disconnected` | R06-09, [YK2] §6-10 8-6 |
| `video_generations.status` | `requested`, `processing`, `succeeded`, `failed` | R05-06〜R05-09. [YK2] §5-1 nói trạng thái video sẽ ghi ở bản cuối; đây là bản tối thiểu |

## 6. ERD phần đã có trong DB thật (BE `6c84a27`, 08/12/2026)

```mermaid
erDiagram
  AUTH_USERS ||--o| AUTH_PRINCIPALS : "auth_user_id (khóa ngoại thật)"
  AUTH_PRINCIPALS ||--o| MANAGERS : "auth_user_id + principal_kind='manager'"
  AUTH_PRINCIPALS ||--o| TALENTS : "auth_user_id + principal_kind='talent'"
  AUTH_PRINCIPALS ||--o{ AUTH_LOGIN_IDENTIFIERS : "auth_user_id + principal_kind"
  AUTH_PRINCIPALS ||--o{ AUTH_SESSION_REGISTRY : "auth_user_id"
  AUTH_SESSION_REGISTRY ||--o{ AUTH_CHALLENGES : "session_id + auth_user_id"
  AUTH_SESSION_REGISTRY ||--o| AUTH_MFA_ENROLLMENTS : "session_id + auth_user_id"
  AUTH_SESSION_REGISTRY ||--o{ PUSH_SUBSCRIPTIONS : "owner_session_id + owner_auth_user_id"
  TALENTS ||--o{ PUSH_SUBSCRIPTIONS : "talent_id + owner_auth_user_id"
  TALENT_APPLICATIONS o|--o| TALENTS : "application_id (NULL khi office)"
  MANAGERS ||--o{ TALENT_APPLICATIONS : "decided_by / assignee_manager_id"
  TALENTS ||--o{ TALENT_MANAGER_ASSIGNMENTS : "talent_id"
  MANAGERS ||--o{ TALENT_MANAGER_ASSIGNMENTS : "manager_id, assigned_by, ended_by"
  TALENTS ||--o{ TALENT_STATUS_EVENTS : "talent_id"
  MANAGERS o|--o{ TALENT_STATUS_EVENTS : "actor_manager_id (NULL = hệ thống)"
  MANAGERS ||--o{ MANAGER_VIEW_LOGS : "manager_id"
  TALENTS ||--o{ MANAGER_VIEW_LOGS : "talent_id"
  DOMAIN_OPERATIONS ||--o{ OUTBOX_EVENTS : "operation_id (cho phép NULL)"
  DOMAIN_OPERATIONS ||--o{ EMAIL_DELIVERIES : "operation_id"
```

- Bảng không có quan hệ: `password_lock_state`, `auth_rate_buckets`, `password_reset_requests` (khóa là chuỗi băm hoặc email chờ gửi), `activity_logs` (người thực hiện đa hình).
- `domain_operations` dạng chung: không có khóa ngoại tới người thực hiện hay chủ thể (xem `11` §4.4).
- Một người dùng Auth đóng đúng một vai trò (D-19). `auth_principals` có thể tồn tại trước dòng `managers`/`talents` trong lúc tạo tài khoản.
- Thu hồi phiên (trigger) tắt luôn các máy nhận push gắn với phiên đó; vô hiệu quản lý hoặc chuyển tài năng sang `ended` thì tăng `security_version` và thu hồi mọi phiên.
- Một email thật có thể ứng với hai người dùng Auth: một manager và một tài khoản văn phòng (D-24). `password_lock_state` và `auth_rate_buckets` không có quan hệ (khóa là chuỗi băm email, cộng loại màn đăng nhập). Bảng demo của DB dev không thuộc DB thật nên không vẽ.
- Bảng có trong DB không có nghĩa luồng đã được mở: xem `07` §2–§3.

Ký hiệu nguồn: [SUPA] = `agent_spec/supabase-db-auth-spec/HUONG_DAN_TICH_HOP_VI.md`; [PWA] = `agent_spec/pwa-platform-spec/HUONG_DAN_TICH_HOP_VI.md`.

## 7. Khoảng lệch với nguồn hiện hành 23/11

ERD trên mô tả cấu trúc nghiệp vụ/danh tính đã có trong repository, không là ERD đích đã duyệt và không bao gồm đầy đủ bảng demo. Không thêm trạng thái/bảng đề xuất vào hình như đã triển khai.

- **D-02:** Một `posts` không đồng nghĩa chỉ ghi đè nội dung. Khi mở duyệt/đăng cần revision và snapshot nội dung/media đã được xác nhận, gắn đúng quyết định/lần gửi (P-23); chuỗi `revised_from_post_id` hiện có chưa tự đủ.
- **D-03:** Một dòng `post_deliveries` mỗi SNS là aggregate hiện có; không thay lịch sử lần thử, callback hoặc bằng chứng đăng. Nguồn mới KS20261122 G20:H 20 giữ TikTok direct; không lấy đề nghị inbox 22/11 làm thiết kế mặc định.
- **D-09:** Người nhận duyệt theo Talent khác quyền Manager xem mọi Talent; không suy từ routing ra hàng rào phân quyền.
- **D-16:** `text + CHECK` vẫn cần migration, kiểm dữ liệu/backfill, tương thích API/worker và thời gian khóa. Không mặc định nới CHECK là thay đổi rủi ro thấp.
- **Trạng thái:** 一時停止 vẫn thu phí, khác `ended` và cờ dừng đăng. Không suy ra dừng login hoặc hủy job provider; `ended` không khôi phục theo KS 確認56, còn cơ chế DB thực hiện cần kiểm riêng P-18.
- **Lưu trữ:** media chốt lưu Supabase Storage (quyết định người dùng 30/11/2026, QA No.8 cho phép), `temp_object_path` là khóa object (P-24 chuẩn hóa tên cột). Profile/history đã có bảng; readiness còn P-24. Mã màn YK3 M-08 khác UI-M20 M-21, không đồng nhất theo số.

Truy vết đầy đủ, đề xuất chưa duyệt và điều kiện triển khai: [06](06_extensibility_review.md), [04 P-21–P-26](04_database_schema.md#bổ-sung-thiết-kế-sau-đợt2311--chưa-có-ddl).

## 8. Quan hệ AI Core đã có

```mermaid
erDiagram
  AUTH_PRINCIPALS ||--o{ AGENT_CONVERSATIONS : actor
  AGENT_CONVERSATIONS ||--o{ AGENT_SESSION_ITEMS : history
  AGENT_CONVERSATIONS ||--o{ AGENT_RUNS : run
  OUTBOX_EVENTS ||--o| AGENT_RUNS : event
  OUTBOX_EVENTS ||--o| AI_TASK_RUNS : event
  TALENTS ||--o{ AI_TASK_RUNS : talent
  AGENT_RUNS o|--o{ BUSINESS_PROPOSALS : run
  BUSINESS_PROPOSALS ||--o| BUSINESS_COMMANDS : confirm
  TALENTS ||--o| TALENT_PROFILES : talent
  TALENT_PROFILES ||--o{ TALENT_PROFILE_VERSIONS : version
  AI_INSTRUCTIONS ||--o{ AI_INSTRUCTION_VERSIONS : version
  MANAGERS ||--o{ MCP_GRANTS : grant
  MANAGERS ||--o{ DB_READ_LOGS : read
```

Chi tiết cột và ràng buộc ở [05](05_data_dictionary.md).

Thiết kế đích cần quan hệ Talent–category N:N; Talent–assignment history; Talent–Challenge/progress; period–media N:N và post–plan theo từng SNS. Đây là PROPOSAL nội bộ theo các quyết định đã rõ, giữ QA99/95/96/98 và nhánh còn mở ở 01; không phải khách chọn tên bảng hoặc khóa.

## 9. ERD đích cho các miền đội thiết kế

Sơ đồ sau là PROPOSAL, không là cấu trúc live. Quan hệ/constraint đầy đủ theo [10](10_target_data_dictionary.md); trạng thái và transaction theo [09](09_technical_design.md).

```mermaid
erDiagram
  TALENTS ||--o{ CHALLENGES : owns
  CHALLENGES ||--o{ CHALLENGE_EVENTS : evidence
  TALENTS ||--o{ TALENT_CATEGORY_MEMBERSHIPS : joins
  CATEGORIES ||--o{ TALENT_CATEGORY_MEMBERSHIPS : contains
  TALENTS ||--o{ TALENT_MANAGER_ASSIGNMENTS : routing_history
  POSTS ||--o{ POST_CONTENT_REVISIONS : immutable_content
  POST_CONTENT_REVISIONS ||--o{ POST_REVIEWS : exact_snapshot
  POST_DELIVERIES ||--o{ POST_DELIVERY_PLANS : plan_revisions
  DOMAIN_OPERATIONS ||--o{ PROVIDER_EFFECTS : external_intent
  PROVIDER_EFFECTS ||--o{ PROVIDER_CALLBACKS : verified_result
  BILLING_CYCLES ||--o{ BILLING_CHARGE_LINES : immutable_charges
  BILLING_CYCLES ||--o{ BILLING_INVOICES : invoice_revisions
  BILLING_INVOICES ||--o{ PAYMENT_SETTLEMENTS : actual_money
  NOTIFICATION_EVENTS ||--o{ MANAGER_NOTIFICATION_RECIPIENTS : recipients
```
