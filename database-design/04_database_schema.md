# 04. Schema vật lý

> **Cập nhật 08/12/2026:** DB thật là migration của repo BE `ai-talent-os-be` (19 bảng, từ điển ở `05`). Thiết kế đầy đủ để Dexxa làm theo: `12_schema_hoan_chinh.md` (thắng tài liệu này khi khác nhau). Đối chiếu BE với tài liệu: `11`. Đoạn nào dưới đây nhắc migration `apps/api` là lịch sử của DB demo.

> **Trạng thái 30/11/2026:** thiết kế cho DB thật. Không có bảng demo/test; OneDrive đã bỏ (dữ liệu ở Postgres, ảnh/video ở Supabase Storage). Khách đã chốt 02/12/2026 không dùng OneDrive (báo qua người dùng; chờ văn bản xác nhận). Nguồn nghiệp vụ: 54 chức năng [YK2] ch.6, Q&A/KS 26/11, sheet BR & AC của báo giá (`source_requiments/AC&BR/`). Migration trong `apps/api/prisma/migrations/` là DB dev (còn bảng demo), không dùng làm chuẩn cho DB thật.

Khối DDL tham khảo của bản 1.0 (25 bảng, trước khi sửa phạm vi) đã bỏ khỏi tài liệu; nó chính là migration `20261117000000_init`, các thay đổi sau đó nằm ở các migration tiếp theo.

## 1. Quy ước

| Mục | Quy ước | Ví dụ |
|---|---|---|
| DB | PostgreSQL 17 trên Supabase. `public`: dữ liệu nghiệp vụ. `app_private`: danh tính, phiên, runtime và nghiệp vụ agent cần bảo vệ; không mở trực tiếp ra ngoài. `auth`: do Supabase quản lý, migration không được tạo/sửa/xóa gì trong đó | — |
| Bảng | snake_case, số nhiều | `talents`, `post_deliveries` |
| Cột | snake_case | `scheduled_at` |
| Khóa chính | `id`. UUID (`gen_random_uuid()`) cho dữ liệu nghiệp vụ; `bigint GENERATED ALWAYS AS IDENTITY` cho bảng chỉ thêm, nhiều dòng (nhật ký, ảnh chụp số liệu, tin nhắn) | — |
| Khóa ngoại | `<thực thể>_id`; vai trò khác thì thêm tiền tố: `created_by_manager_id`. Bảo đảm cùng chủ bằng khóa ngoại kép (`id`, `talent_id`) (D-18) | `fk_post_media_media_owner` |
| Tham chiếu tới `auth.users` | Khóa ngoại thật, ON DELETE RESTRICT. Prisma đọc được nhờ khai báo `auth.users` là bảng bên ngoài (preview `externalTables`, `tools/prisma-safe.ts`) | `fk_talents_auth_user_id` |
| Boolean | `is_`, `has_`, `can_` | `is_counted` |
| Thời gian | `timestamptz`; `created_at`, `updated_at` (trigger `set_updated_at`); ngày thuần dùng `date` | — |
| Tiền | `numeric`, không dùng `float` | `ai_usage_events.cost_amount` |
| Tên ràng buộc | `pk_<bảng>`, `fk_<bảng>_<cột>`, `uq_<bảng>_<cột>`, `chk_<bảng>_<ý nghĩa>`, `idx_<bảng>_<cột>` | — |
| Liệt kê | `text` + CHECK (D-16) | — |
| Khóa lạc quan | Cột `version`; trigger bắt mỗi UPDATE tăng đúng 1; dịch vụ vẫn phải `WHERE version = :expected` | `talents`, `posts` |
| Quyền | Mọi bảng bật RLS (trigger sự kiện `evt_enable_rls_on_new_table` tự bật cho bảng mới), không quyền cho `anon`/`authenticated`. BE dùng nhóm `talent_runtime` với GRANT + policy tường minh từng bảng | — |
| Xóa | Không xóa mềm (không có yêu cầu). Dữ liệu tài năng giữ lại khi ngừng ([YK2] §7-3); khóa ngoại tới `talents` là RESTRICT | — |
| Múi giờ | Lưu UTC (`timestamptz`). Các mốc nghiệp vụ theo ngày (chủ đề mỗi sáng, ảnh chụp số liệu) dùng ngày theo giờ Nhật (`Asia/Tokyo`), do tầng dịch vụ tính | Giả định kỹ thuật: [YK2] không nói múi giờ |

Ràng buộc được đánh dấu trong `05`/migration:
- **[NV]**: ràng buộc nghiệp vụ, có mã BR ở `01` §4.
- **[KT]**: ràng buộc kỹ thuật, giữ dữ liệu nhất quán.
- **PROPOSED**: chưa đưa vào schema vì yêu cầu chưa xác nhận hoặc tải thực tế chưa rõ (§4).

## 2. Migration hiện hành (DB thật, repo `ai-talent-os-be`, commit `6c84a27`, 08/12/2026)

Migration của DB demo `apps/api` (`20261117…`–`20261130…`) không còn là chuẩn; lịch sử của chúng xem git. Không sửa migration đã áp; thay đổi bằng migration mới trong repo BE (QUY_TAC §10).

| Migration | Nội dung | Story/nguồn |
|---|---|---|
| `20261201000000_base_security` | Schema `app_private`, role `talent_runtime`, quyền mặc định, event trigger tự bật RLS `evt_enable_rls_on_new_table`, hàm `set_updated_at`, `bump_version`, `reject_deferred_write` | FD-DATA-001/002 |
| `20261201010000_identity_and_sessions` | `auth_principals`, `auth_session_registry`, `auth_challenges`, `auth_mfa_enrollments`, `auth_login_identifiers`, `password_lock_state`, `auth_rate_buckets`, `password_reset_requests` | HD-Auth §5.4, FD-AUTH |
| `20261201020000_accounts_logs_and_push` | `managers`, `talent_applications`, `talents`, `talent_manager_assignments`, `talent_status_events`, `activity_logs`, `manager_view_logs`, `push_subscriptions` | FD-DATA-005 |
| `20261201030000_background_work` | `domain_operations`, `outbox_events`, `email_deliveries` | FD-ARCH-008, INT-12 |
| `20261201040000_account_triggers` | `trg_auth_sessions_immutable`, `trg_talents_revoke_ended`, `trg_managers_revoke_disabled`, `trg_sessions_detach_push`; constraint trigger hoãn "mỗi talent luôn có một manager phụ trách" | HD-Auth §5.4; Q&A No.88 |
| `20261201050000_rate_bucket_cleanup` | Cho runtime xóa `auth_rate_buckets` cũ | — |
| `20261201060000_manager_invite_mail_failed_at` | `managers.invite_mail_failed_at` | Dona #39297 |
| `20261202000000_talent_conversation_notice` | `talents.conversation_notice_acknowledged_at` | US-01 R-2 |
| `20261202010000_application_submission_columns` | `talent_applications.guardian_consent` (đã bỏ về nghiệp vụ, `11` §5 mục 1), `assignee_manager_id`, `result_mail_failed_at`, `account_failed_at` | US-04 |
| `20261207000000_login_identifier_principal_kind` | `auth_login_identifiers.principal_kind` + FK kép, UNIQUE (`email_hash`, `principal_kind`) | Dona #39598, QUY_TAC §11 |

Không còn bảng chặn ghi trong DB thật: các bảng của luồng chưa làm (đăng bài, video, thanh toán…) **chưa được tạo**, thay vì tạo rồi chặn ghi như DB demo. QUY_TAC §9 áp khi một bảng được tạo trước khi luồng của nó được mở.

## 3. Bảng tổng hợp (19 bảng đã có)

| Bảng | Khóa chính | Khóa ngoại tới | UNIQUE | Ràng buộc chính | Ước lượng số dòng |
|---|---|---|---|---|---|
| `app_private.auth_principals` | auth_user_id | auth.users | (auth_user_id, principal_kind) | principal_kind | = số manager + tài năng |
| `app_private.auth_session_registry` | session_id | auth_principals | (session_id, auth_user_id) | purpose; cột gốc bất biến (trigger) | Mỗi lần đăng nhập một dòng |
| `app_private.auth_challenges` | uuid | auth_session_registry (FK kép) | — | purpose, state | Mỗi lần xác minh TOTP |
| `app_private.auth_mfa_enrollments` | auth_user_id | auth_session_registry (FK kép) | — | `enrolled` thì có factor_id | ≤ số manager |
| `app_private.auth_login_identifiers` | uuid | auth_principals (FK kép theo loại) | (email_hash, principal_kind) | email_hash 64 hex | ≥ số tài khoản (giữ email cũ) |
| `app_private.password_lock_state` | email_hmac | — | — | failed_count ≥ 1 | Theo email đang bị đếm |
| `app_private.auth_rate_buckets` | bucket_key | — | — | count ≥ 0 | Theo khóa đang hoạt động |
| `app_private.password_reset_requests` | uuid | — | — | kind | Vài dòng, xóa sau khi gửi |
| `managers` | uuid | auth_principals (FK kép), managers | auth_user_id | is_active ⇔ deactivated_at NULL | ~5 |
| `talent_applications` | uuid | managers | email_normalized | status, quyết định, lỗi thư/tài khoản | ≈ số người gửi đơn |
| `talents` | uuid | auth_principals (FK kép), talent_applications | auth_user_id, application_id, (id, auth_user_id) | 5 trạng thái, account_type, office ⇔ application_id NULL | 30 → 1.000 |
| `talent_manager_assignments` | uuid | talents, managers | (talent_id) WHERE ended_at IS NULL | ended_at ≥ assigned_at; luôn có một dòng hiện hành | ≈ số tài năng × số lần đổi |
| `talent_status_events` | bigint | talents, managers | — | from ≠ to; chỉ thêm | Theo số lần đổi |
| `activity_logs` | bigint | — | — | actor_id NULL ⇔ system; chỉ thêm | Lớn |
| `manager_view_logs` | bigint | managers, talents | — | chỉ thêm | Theo số lần xem |
| `push_subscriptions` | uuid | talents + phiên (FK kép) | endpoint | is_active ⇔ deactivated_at NULL | ≈ 1–2 × tài năng |
| `app_private.domain_operations` | uuid | — | operation_key | state, lease | Theo số lệnh |
| `app_private.outbox_events` | uuid | domain_operations | — | state, lease | Theo số lệnh |
| `app_private.email_deliveries` | uuid | domain_operations | — | recipient_ref dạng `<loại>:<uuid>` | Theo số thư |

Chi tiết từng cột, ràng buộc, chỉ mục, trigger, quyền runtime: `05_data_dictionary.md`. Bảng chưa có: `12_schema_hoan_chinh.md`.

## 4. Đề xuất chưa đưa vào schema chính thức (PROPOSED)

| Mã | Đề xuất | Lý do chưa đưa vào | Khi nào đưa vào |
|---|---|---|---|
| P-01 | UNIQUE có điều kiện cho tài khoản đang kết nối theo (`talent_id`, `platform`) | Một tài khoản mỗi SNS đã có quyết định [KS] 確認10; không tiếp tục chờ chốt số lượng | Khi thiết kế reconnect/disconnect và xử lý dữ liệu trùng; không tự gỡ trigger chặn ghi |
| P-02 | CHECK độ dài tin nhắn của tài năng ≤ 1.000 ký tự | Con số §6 là giả định (R03-02) | Khi chốt trên màn hình |
| P-03 | Snapshot giá/consent/usage/charge ledger theo09 §8 và10 | Nơi đặt giá ước tính đã rõ; hiệu lực giá thực/adjustment cònQA62 | Thiết kế được ngay; chỉ mở billable writer khi policy/provider proof đủ |
| P-04 | Giới hạn định dạng, dung lượng tư liệu; số tư liệu mỗi bài; số ảnh mỗi loại video | UNKNOWN (R05-04) | Khi chốt S 05-01, S 05-07 |
| P-05 | Giá trị `skipped` cho `post_deliveries.provider_state` | U-06 | Khi thiết kế lại luồng đăng (`07` §3) |
| P-06 | Lý do hủy `returned`, trạng thái "giữ lại khi đang dừng" | U-03, U-04 ([QA] No.51, No.58, No.60) | Khi các câu này đóng và thiết kế lại luồng đăng (`07` §3) |
| P-07 | Chỉ mục trigram trên `talents.display_name` cho tìm theo tên | R02-05 cần tìm theo tên; với ≤ 1.000 dòng, quét tuần tự vẫn nhanh | Khi số tài năng vượt vài nghìn |
| ~~P-08~~ | Khóa ngoại kép để DB tự đảm bảo cùng tài năng | **Đã làm** ở migration `20261117000300` (thêm `talent_id` vào bảng con, BR-21) | — |
| P-09 | Chia bảng theo tháng (partition) cho `coach_messages`, `ai_usage_events`, `activity_logs`, `post_metric_snapshots` | Tải thực tế chưa rõ; thời gian giữ dữ liệu chưa chốt (U-09) | Khi có số liệu tải và chính sách giữ dữ liệu |
| P-11 | `approval_round` ở `posts` và `post_approval_decisions`, UNIQUE (`post_id`, `approval_round`) | Chỉ cần nếu [QA] No.58 chốt "gửi duyệt lại là cùng bài" (U-03) | Khi [QA] No.58 đóng theo hướng đó |
| P-12 | Tách preference confirm/no-confirm khỏi period autopost; daily/autopost có thể cùng dùng. Period có theme/version/start/end/media set; post nối period; adoption gate theo preference | YK3 P247/P436–457/P545; KS確認19/25; nhánh QA70/83 còn mở | Đội thiết kế theo §5; rút enum auto/confirm gộp hai trục. Không chờ hỏi lại luồng NG đã rõ |
| P-13 | **RÚT đề xuất giới hạn 2 lần**; không tạo rewrite_count/CHECK giới hạn | KS `確認事項!K65`20/11 và DEC-0001 xác định không giới hạn | Không có migration giới hạn 2 lần trong repository để DROP; revision/audit là nhu cầu khác P-23 |
| P-14 | `system_settings`: thêm giờ khung trưa và khung tối | [KS] 確認18; giờ chờ Q&A No.73 (đề xuất 8, 12, 20 giờ) | Khi có giờ |
| P-15 | Nhóm và membership; phân công Manager theo Talent cho yêu cầu duyệt | KS K77/K93 đã rõ nơi nhận duyệt; No.87/88 còn vận hành phân công, No.99 còn ưu tiên đa nhóm | Thiết kế cardinality, hiệu lực và thay người; không dùng nhóm Manager làm hàng rào quyền xem |
| P-16 | Người nhận thông báo; tách trạng thái read/handled khi chính sách được chốt | Yêu cầu duyệt tới người phụ trách từng Talent; các thông báo khác No.87/88, đọc/xử lý No.97 còn mở | Trước mở notification Manager/EP06; giữ lịch sử người nhận, không suy từ assignment hiện tại cho mọi sự kiện cũ |
| P-17 | Profile/instruction/history đã có SQL 25/11; bổ sung category, Challenge/progress/memory trong DB và export refs | KS K27 và F30/F31: mẫu không là danh mục đóng. QA72 ngày26/11 chấp thuận bộ trạng thái, chỉ một thử thách đang thực hiện và tiêu chí đếm bằng số; xác nhận prompt Nonaka còn chờ27/11 | Thiết kế ranh giới nội dung/trạng thái, precedence No.99, version/audit; không tự chốt enum dự phòng |
| P-18 | Tài năng đã ngừng: trigger chặn `talents.status` đổi từ `ended`; việc định kỳ xóa dữ liệu khi `status = 'ended'` và `status_changed_at` quá 6 tháng (phải quyết xóa hẳn hay ẩn danh với FK RESTRICT và bảng nhật ký chỉ ghi thêm) | [KS] 確認55, 56; U-09; Q&A No.69 (phạm vi xóa, đăng ký lại trong 6 tháng) | Chưa triển khai trong đợt tài liệu. Kiểm cơ chế ended hiện có và thiết kế retention theo No.69/94/98, quyền/FK/log trước migration |
| P-19 | Rút đề xuất trigger office-only cho gửi media/tạo video thay Talent | YK3 P305; QA追加要件 CR02 hiện hành | Đội giữ actor và subject, kiểm quyền riêng cho adopt/đăng/duyệt; không thêm hạn chế cũ từ KS27 |
| P-20 | Bỏ (30/11/2026): không còn OneDrive | — | — |
| P-10 | Mã hóa ở tầng ứng dụng cho `push_subscriptions.p256dh_key`, `auth_secret` | [YK2] §10-2 yêu cầu mã hóa dữ liệu lưu; Supabase đã mã hóa ổ đĩa. Mã hóa thêm ở ứng dụng là lựa chọn | Khi đánh giá bảo mật yêu cầu |

### Bổ sung thiết kế sau đợt 23/11 — chưa có DDL

| Mã | Đề xuất nội bộ cần đánh giá | Nguồn / giới hạn |
|---|---|---|
| P-21 | **Đã làm** (BE, 5 trạng thái + `talent_status_events`). Mở rộng trạng thái Talent cho 一時停止; lịch sử hiệu lực và actor, tách khỏi autopost pause | KS K116/F32; vẫn thu phí. Tên token SQL, login, quyền chuyển và xử lý lịch đang chờ là thiết kế chưa chốt; cần kiểm dữ liệu, trigger thu hồi phiên và mọi reader trước migration |
| P-22 | Hủy lịch bởi Talent/Manager: xác minh chủ từ phiên, ghi actor/reason/operation, xử lý optimistic version và hủy provider bất đồng bộ | KS K84/F12. Không dùng cancel_reason hiện có để thay danh tính actor; callback trễ không được phục hồi lịch đã hủy |
| P-23 | Revision/review/plan/effect được thiết kế chi tiết tại09–10; từng đích SNS, từng transport observation | KS20261122 G4:I4/G20:H20 đã thay đề nghị22/11: AI sửaNG không duyệt lại, TikTok direct. Phần QA58/59/95/96 còn mở giữ đúng nhánh; chưa có migration |
| P-24 | Tham chiếu tài sản theo nơi lưu, ownership, version/readiness; ảnh chân dung và URL Adesso. Từ 30/11/2026 nơi lưu media là Supabase Storage: thay `onedrive_item_id`/`temp_object_path` và CHECK `chk_media_assets_location` bằng khóa object Storage bắt buộc | QA No.8 G9/H 9; quyết định người dùng 30/11/2026; UI-M20 p 27. Không lưu public URL vĩnh viễn thay quyền; không tự fetch URL nhập vào. Chưa chốt field bắt buộc hay nơi lưu hồ sơ |
| P-25 | Không tạo bảng đồng ý phụ huynh; ranking/voice ngoài phase; so sánh liên Talent/KPI giữ đề nghị riêng | UI-M20 p 28–29; ISS22-P p 5–6/p 8–10; FND-0051/0052/0053. Cần quyết định phạm vi, quyền, mục đích dùng và retention; không dùng JSON tùy ý để né quyết định |
| P-26 | AI sửa NG rồi đặt lịch không Talent xác nhận lại; ghi phiên bản bộ NG và kết quả theo revision | QA No.96; KS K59. QA96 ngày26/11 chọn A: NG mới áp từ lần kiểm sau thay đổi; không quét lại lịch đã kiểm, Manager muốn dừng thì huỷ |
| P-27 | Bảng chỉ thêm `app_private.db_read_logs` (Manager, run, tool, SQL, bị guardrail chặn hay không; migration `20261130000000_db_read_logs`, chưa áp Supabase dev) cho trợ lý Manager kết nối thẳng **MCP chính thức của Supabase** (`read_only`, `project_ref`, `features=database`). Không tạo role mới: Supabase chạy SQL bằng user chỉ đọc của Supabase, không chặn được bảng/cột ở tầng DB | yêu cầu của khách truyền đạt qua team ngày 30/11/2026, chưa ghi trong Q&A表; `agent_spec/ai-core` ADR-18 và DATABASE_DESIGN §5a. RLS có áp cho user của Supabase MCP hay không: phải thử trên project dev. Dự phòng nếu khách không chấp nhận giới hạn (Q-AI-05): role `agent_reader` chỉ đọc + MCP tự dựng. Thay nguyên tắc "model không nhận SQL" ở `09` §2 cho riêng trợ lý Manager |
| P-28 | `posts.status` đủ 8 trạng thái theo BR-06-08 (`draft`, `awaiting_approval`, `returned`, `scheduled`, `on_hold`, `published`, `failed`, `not_posted`); bỏ `cancelled` (hủy lịch đưa về `draft`, BR-06-04); sửa `chk_posts_adopted` cho 自動投稿 | BR & AC (báo giá) BR-06-08, BR-06-04, BR-07-10; QA No.60/61 | Trước khi mở luồng đăng bài |
| P-29 | **Đã làm** ở CHECK (BE); luồng thu lỗi làm ở S7. `talents.status` thêm `payment_waiting` 支払い待ち (dừng AI coach, tạo video, đăng bài; vẫn đăng nhập; trả thành công thì về `in_use`) | BR-11-05; QA No.63/86 | Khi làm thanh toán |
| P-30 | Bảng `app_private.talent_memories`: điều AI học được theo Talent, có nguồn (hội thoại, kết quả bài), agent ghi qua lệnh ghi của Control Plane | BR-06-06; QA No.101 | Khi làm self-improve (3-2) |
| P-31 | Cờ 「登録完了」 của M-08 (`talent_profile_readiness` hoặc `talents.profile_completed_at`): chưa có thì AI chưa đưa 投稿案 | BR-02-05; QA No.54/92 | Trước khi mở đề xuất bài |
| P-32 | Khóa cài đặt trong `system_settings`: khung giờ nhắn 8/12/20, nhắc gửi ảnh trước giờ đăng 2 giờ, nhắc sau 3 ngày / báo Manager sau 7 ngày không đăng, ngày tổng kết tuần, đơn giá tạo video | BR-04-01, BR-06-07, BR-10-04, BR-08-02, BR-14-07; QA No.73 | Khi làm màn cài đặt M-18 |
| P-33 | Đăng ký trùng email: chặn cả email của Talent 利用終了 còn trong 6 tháng giữ dữ liệu | AC-01-02-B; QA No.69 | Khi làm duyệt đơn |
| P-34 | Manager và tài khoản văn phòng dùng chung email: `auth_login_identifiers.principal_kind` + FK kép + UNIQUE (`email_hash`, `principal_kind`); `password_lock_state` theo (email, loại màn); văn phòng mang địa chỉ nội bộ trong `auth.users` | Dona #39598, FD-AUTH-013 (đã duyệt 07/12); ghi chú FCP AC-9-1-07 | **Đã làm** ở `ai-talent-os-be` PR #59 (merge 07/12); chờ 3 phép kiểm Supabase dev trước khi triển khai. Chi tiết QUY_TAC §11 |
| P-35 | Đánh dấu email cũ trong `auth_login_identifiers` bằng cột `retired_at` + UNIQUE có điều kiện (`auth_user_id`, `principal_kind`) `WHERE retired_at IS NULL`, để DB bảo đảm mỗi tài khoản đúng một email đăng nhập hiện hành | Hiện bảng giữ cả email cũ (để chống trùng) mà không phân biệt cũ/mới. BE (PR #59) giữ quy tắc "email cũ không đăng nhập được" bằng cách so thêm với `managers.email`/`talents.email` khi đăng nhập (`src/modules/auth/login.ts` `readSnapshot`); chạy đúng, nhưng mọi chỗ tra email mới đều phải nhớ so thêm | Khi làm Story #39112 hoặc khi đổi email talent/văn phòng (Q&A No.66); không bắt buộc |

P-12 cần cập nhật theo KS K73/F18/F19: media có trước, chọn theo chủ đề, không FIFO hoặc tự sinh media AI; quan hệ khoảng đăng–media là thiết kế nội bộ. P-18 không cho phép tùy ý xóa/ẩn danh nhật ký: phạm vi Talent/office, ngoại lệ công nợ, bản sao và dữ liệu provider phải đối chiếu No.69/94/98 trước thiết kế dọn. P-20 là tích hợp nghiệp vụ dự kiến, khác hai bảng OneDrive demo đã có migration.

## 5. Thiết kế đích theo các quyết định đã rõ 25/11

Các trường/quan hệ sau là **PROPOSAL nội bộ, chưa có migration** trừ nơi ghi SQL hiện có. Khách đã quyết hành vi không có nghĩa SQL đã tồn tại; đội có trách nhiệm hoàn thiện DDL, không chờ khách chọn tên bảng/kiểu cột. Không dùng đoạn này thay 05/các migration để truy vấn DB hiện tại.

| Quyết định và nguồn | Mapping hiện có | Thiết kế đích cần triển khai |
|---|---|---|
| Agent/DB/backup, QA G101:H 101 |13 bảng AI tại 02 §8; operation/outbox dùng tiếp | Hoàn thiện invariant/checkpoint/ACL, context manifest và usage theo từng model call. Không tạo hệ queue nghiệp vụ thứ hai; backup policy/restore do đội thiết kế |
| Profile và instruction version, YK3 P728–744/QA101 | `talent_profiles`, `talent_profile_versions`, `ai_instructions`, `ai_instruction_versions` | DB authoritative (không xuất OneDrive). Category catalog/membership N:N và scope refs còn thiếu; không mở category khi chưa có toàn vẹn tham chiếu |
| Challenge/progress, QA101/YK3 P296/P709–722 | Chưa có bảng | Instance theo Talent với nội dung/mục tiêu/period revision; quyết định nhận/từ chối; progress event có nguồn và khóa chống cộng trùng; completion/praise receipt. Model quyết theo instruction; enum/scoring là thiết kế cần review, không bịa quy tắc khách |
| Tạm dừng vẫn thu phí, YK3 P661/P667 | `talents.status` còn 3 giá trị; pause đăng là cờ riêng | Đề xuất token `paused`; status history có actor/effective time/version. Giữ eligibility phí tháng khi paused, dừng lời nhắc. Không suy login bị khóa hoặc schedule bị hủy nếu nhánh đó chưa rõ; không gộp với ended/delinquency |
| Giờ riêng từng SNS, KS20261122 G16:I 16/YK3 P250 | `posts.scheduled_at` chưa đủ; delivery hiện mỗi bài/mạng | Plan theo delivery/platform có planned_at, version, context/instruction refs; actor agent lưu plan, worker thực thi qua outbox. Đích ảnh IG/TikTok, video 3 SNS; attempts/effects và cancel ack theo từng đích |
| Review preference và autopost, YK3 P247/P436/P545 | Chưa có preference/period canonical | Preference confirm/no-confirm có version; period start/end/theme revision và media set; posts nối period nullable. Hai trục riêng, không một enum auto/confirm; autopost/office không thêm Manager approval |
| NG, KS20261122 G4:I 4 | `ng_words` và timestamp bài | Rule revision/check result theo post content revision, AI rewrite lineage. Không thêm Talent re-confirm hoặc Manager editor. Vòng AI sửa vẫn lỗi cần thiết kế; QA96 đã chốt NG mới không quét lại lịch đã kiểm (26/11) |
| Square, KS action No.16/G17 | `billing_accounts.provider_member_ref` | Provider adapter/ref và billing-cycle/charge/payment/adjustment ledger; không lưu thẻ. Đội kiểm capability Square, không tự gán supporting-carrier=true hoặc auto-lock sau nợ |
| Không lưu đồng ý phụ huynh, KS20261122 G18:H 18 | Không có bảng | Tiếp tục không lưu liên hệ/consent phụ huynh; điều khoản app ghi riêng theo R01-04 |
| Điều khoản app, YK3 P116/P148 | Chưa có cột | Consent time +terms version/hash/ref trên application hoặc record liên kết; nơi mở điều khoản còn確認57, không chặn thiết kế dữ liệu consent |
| Catalog thông báo YK3 phụ lục B | Inbox/push có; recipient/email chưa đủ |16 trigger: kết quả đơn/email; đơn mới; activation; media reminder; approval request/queue; approval/return; quá hạn duyệt; publish success/failure; video success/failure; SNS disconnect; payment unconfirmed; không đăng nhiều ngày; goal achieved; period ended/chat. Bỏ severe-consultation alert; read/handled còn QA97 |
| Giá video ước tính, YK3 P803–809 | `system_settings` chưa có giá video | Cài đặt giá ước tính với currency/version và actor; request chụp disclosure/consent refs. Giá thực thu/đổi giá/điều chỉnh kỳ vẫn No.62; không lấy setting hiện tại tính lại quá khứ |

Không thêm bảng ranking, voice hoặc đồng ý phụ huynh để đón đầu đề nghị 22/11. TikTok dùng hướng direct Upload-Post theo KS20261122 G20:H 20; không thiết kế inbox thành baseline. Năng lực/điều khoản provider cần kiểm riêng.

## 6. Phương án kỹ thuật chi tiết

[09](09_technical_design.md) chốt phương án đề xuất cho nhóm đội/provider; [10](10_target_data_dictionary.md) có bảng/cột/kiểu/null/FK/index; [contract JSON](technical-design-contracts-2026-11-25.json) là bản máy đọc cùng nội dung. Những hướng P-01/P-03/P-11/P-12/P-15–P-18/P-20–P-26 được chi tiết hóa tại đó; không chờ khách chọn cấu trúc bảng. Chỉ giữ mở chính sách thuộc đúngQA và năng lực provider chưa kiểm. Đây chưa là SQL migration.
