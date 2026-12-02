# Kiến trúc lưu trữ: Postgres và Supabase Storage

**Bản 1.3 — 30/11/2026.** Hệ thống chỉ dùng hai kho: **Supabase Postgres** cho mọi dữ liệu có cấu trúc (kể cả chỉ thị và kiến thức của agent) và **Supabase Storage** cho ảnh, video. **OneDrive đã bỏ hẳn** (quyết định người dùng 30/11/2026; khách chốt 02/12/2026): không đọc, không ghi, không xuất bản sao. Migration `20261130000100_drop_onedrive` xóa các bảng và cột OneDrive.

| Dữ liệu | Kho | Ghi chú |
|---|---|---|
| System prompt của agent (vai trò, luật an toàn, cách dùng công cụ) | Code: `apps/api/src/ai/prompts/registry.ts`, có phiên bản | Đội kỹ thuật sửa qua PR |
| Chỉ thị AI chung, theo nhóm, riêng từng tài năng (kể cả kiến thức nghề, mẹo thuật toán) | Postgres: `ai_instructions` (`scope_kind` = `global` / `category` / `talent`, theo `situation`) + `ai_instruction_versions` | Manager sửa ở màn quản trị, chat (đề xuất → bấm lưu) hoặc ChatGPT (MCP); mọi đường đều qua lệnh ghi của Control Plane |
| Hồ sơ tài năng | Postgres: `talent_profiles` + `talent_profile_versions` | Như trên |
| Điều AI học được | Postgres: bảng mới `talent_memories` (cần migration) | Agent ghi qua lệnh ghi của Control Plane |
| Mục tiêu, số liệu, bài đăng, Challenge, lịch, hội thoại, thông báo, nhật ký | Postgres: các bảng nghiệp vụ | Agent đọc qua công cụ; quản lý xem ở màn quản trị, số liệu tải CSV |
| Ảnh, video (Talent tải lên, Manager gửi thay, video AI, ảnh thu nhỏ) | Supabase Storage, bucket private, bản gốc lâu dài | Upload-Post, fal.ai lấy tệp bằng signed URL có hạn |
| Mật khẩu, token, secret | Supabase Auth / kho bí mật của nơi triển khai | Không vào DB nghiệp vụ, Storage, log hay context của AI |

**Sao lưu:** bản sao lưu DB của Supabase gồm chỉ thị, hồ sơ và lịch sử phiên bản. Byte trong Storage không nằm trong bản sao lưu DB, cần phương án sao lưu riêng.

**Xóa khi 退会:** sau 6 tháng xóa dữ liệu trong DB và ảnh, video trên Storage, không khôi phục ([KS] 確認55/56).

**Còn khác với tài liệu khách:** [YK2] §6-4 (2-1…2-4), §6-7 (6-4), §6-11 (8-8), §7-2 và YK3 §2-5 vẫn mô tả thư mục OneDrive cho từng tài năng. Căn cứ để bỏ: QA No.101 (agent đọc/ghi Supabase), QA No.8 (ảnh/video có thể lưu ở Supabase). Khách đã chốt 02/12/2026 không dùng OneDrive (báo qua người dùng; chờ văn bản xác nhận).

**Còn mở:** gói Supabase và dung lượng/egress theo số video; giới hạn kích thước/định dạng; chính sách xóa media cũ; sao lưu Storage; migration P-24 (tham chiếu Storage cho `media_assets`).

**Thiết kế chi tiết Storage** (bucket, khóa đối tượng, signed URL, TUS, quyền, vòng đời): [supabase-storage-agent-spec](supabase-storage-agent-spec/HUONG_DAN_TICH_HOP_VI.md). Bản 1.0 (23/11/2026, thiết kế OneDrive + Supabase) đã bỏ 01/12/2026; xem lịch sử git của file `KIEN_TRUC_LUU_TRU_ONEDRIVE_VA_SUPABASE.md`.
