# AI Core v1 — Hướng dẫn mở rộng

Công thức cho các thay đổi hay gặp. Mỗi công thức kết thúc bằng phần kiểm; chưa xanh thì chưa xong. File nói ở đây nằm trong `src/ai-core/` ([AI_CORE_ARCHITECTURE.md](AI_CORE_ARCHITECTURE.md) §2).

Luật chung:

- Việc có hậu quả (ghi dữ liệu, tốn tiền, đổi lịch) phải kiểm ở **code** (lệnh, công cụ, REST); prompt chỉ hướng dẫn ([SECURITY_DESIGN.md](SECURITY_DESIGN.md)).
- `talentId` không bao giờ là tham số công cụ hay tham số URL.
- Đổi bất kỳ chữ nào gửi cho model → tăng phiên bản prompt (§7).

## 1. Thêm công cụ cho AI

1. Viết lệnh nghiệp vụ trong `commands.ts` nếu công cụ ghi dữ liệu: nhận `(db, talentId, input)`, kiểm quyền sở hữu và trạng thái, ném `CommandError('<MÃ>')` khi sai, ghi trong một giao dịch. REST cũng gọi đúng lệnh này nếu màn hình cần.
2. Thêm một phần tử vào mảng `tools` của `gateway.ts`: `name` (snake_case), `description` **tiếng Nhật** (khi nào dùng, khi nào không), `inputSchema` (JSON Schema, có `required`; khóa thêm không làm lỗi), `run(deps, talentId, args, run)` trả `{ok:true, …}` hoặc `{ok:false, code}`.
3. Cổng tự làm: kiểm trường bắt buộc (`INPUT_INVALID` + `issues`), kiểm từ cấm trong tham số (`NG_WORD`), đổi `CommandError` thành `{ok:false, code}`, đính `flow` mới sau khi ghi thành công ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §1). Không viết lại các kiểm này trong `run`.
4. Việc tốn tiền: yêu cầu tin bấm nút trong lượt (cách `video_generate` tìm `confirm_video` trong `answeredMessageIds`). Việc khó quay lại: tạo đề xuất và để Talent bấm "はい" ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §3.5).
5. Prompt: thêm dòng dùng công cụ vào hướng dẫn của giai đoạn liên quan hoặc vào `SP3_FLOW_RULE` ([PROMPTS.md](PROMPTS.md) §2.3, §3). Tăng phiên bản.
6. Mã lỗi mới: thêm vào bảng mã lỗi ([TOOLS_AND_COMMANDS.md](TOOLS_AND_COMMANDS.md) §2) và nói trong prompt model phải làm gì khi gặp.
7. Kiểm: test đơn vị cho lệnh (ca đúng, ca của Talent khác → `NOT_FOUND`, ca sai trạng thái); kiểm thật một kịch bản dùng công cụ ([TEST_RUNBOOK.md](TEST_RUNBOOK.md) §4).

## 2. Thêm nút (`action`)

1. `flow.ts`: thêm tên vào `ACTIONS`, nhãn vào `ACTION_LABELS` (chữ lưu làm nội dung tin của Talent), thêm vào danh sách nút của các giai đoạn cho phép ([FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §2).
2. Quyết định cách chạy:
   - **nói**: FE gửi `POST messages` với `action`; AI làm việc bằng công cụ. Viết việc AI phải làm cho nút này trong `SP3_FLOW_RULE`.
   - **màn hình**: thêm REST gọi lệnh (§1 bước 1) để làm ngay; FE gọi REST rồi gửi nút để AI nói tiếp. Nếu REST làm giai đoạn đổi khiến nút không còn trong `allowedActions`, thêm ngoại lệ "màn hình → lời nói" ở `POST messages` ([API_DESIGN.md](API_DESIGN.md) §2.2 bước 4).
3. Nếu sau nút này thẻ phải cố định (không để AI chọn), thêm luật vào `finishCards` ([FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §6).
4. FE: vẽ nút trên thẻ tương ứng.
5. Kiểm: `flow.test.ts` (nút xuất hiện đúng giai đoạn, không xuất hiện ở giai đoạn khác); `POST messages` với nút ở giai đoạn sai → `409 ACTION_NOT_ALLOWED`; kiểm thật lượt bấm nút.

## 3. Thêm thẻ (`card`)

1. `store.ts`: thêm tên vào `CARD_KINDS`.
2. `gateway.ts` (`ui_show`): thêm tên vào enum `card`; viết `ownsRef` (bản ghi phải của Talent) và `defaultRef` (bản ghi mặc định khi AI không đưa `refId`).
3. `routes.ts` (`resolveCard`): đọc dữ liệu thẻ từ DB theo `talentId` + `refId`, trả `null` khi không có. Ghi khuôn dữ liệu vào [API_DESIGN.md](API_DESIGN.md) §4.
4. Prompt: nói khi nào hiện thẻ (`SP3_FLOW_RULE` hoặc hướng dẫn giai đoạn).
5. FE: vẽ thẻ từ `data`; không vẽ chữ AI viết.
6. Kiểm: `ui_show` với `refId` của Talent khác bị từ chối; `GET messages` trả `data` đúng.

## 4. Thêm giai đoạn (`stage`)

1. `flow.ts` (`computeFlow`): thêm điều kiện vào **đúng vị trí** trong thứ tự ưu tiên ([FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §1); thêm danh sách nút của giai đoạn.
2. `context.ts` (`guidesFor`): chọn hướng dẫn cho giai đoạn ([FLOW_AND_CARDS.md](FLOW_AND_CARDS.md) §5). Cần hướng dẫn mới thì thêm vào `GUIDES` ([PROMPTS.md](PROMPTS.md) §3).
3. `finishCards`/`defaultCard`: thẻ khi câu trả lời không có thẻ mà giai đoạn đổi sang giai đoạn mới.
4. Kiểm: `flow.test.ts` cho từng điều kiện vào/ra giai đoạn; kiểm thật kịch bản đi qua giai đoạn.

## 5. Thêm tác vụ nền

1. Migration: thêm tên vào CHECK `ai_runs.kind` ([DATABASE_DESIGN.md](DATABASE_DESIGN.md) §3); bảng kết quả nếu cần: thiết kế theo `database-design/12` và `database-design/QUY_TAC_THIET_KE_DB.md` (RLS, policy `backend_runtime`, trigger `set_updated_at`/`bump_version` nếu có `version`, chỉ cấp quyền cần dùng, §3.2 của file đó).
2. `prompts.ts`: đề bài tiếng Nhật, khuôn JSON strict (mọi khóa `required`, `additionalProperties:false`), khuôn zod với giới hạn độ dài, hằng phiên bản `task.<tên>@1` trong `PROMPT_VERSION`.
3. `tasks.ts`: bộ xử lý: đọc đầu vào (theo `run.input`, không theo tham số model), gọi `runTask` (một lần Responses API), kiểm zod (sai → `failed TASK_OUTPUT_INVALID`), ghi kết quả, gộp token vào `context_manifest`. Cần ngữ cảnh hội thoại thì chạy như một lượt hội thoại (`runThreadTurn` với khối `<task>`), như `daily_themes`.
4. `queues.ts`: đẩy vào `ai-tasks` với độ ưu tiên ([AI_CORE_ARCHITECTURE.md](AI_CORE_ARCHITECTURE.md) §8). Ai tạo run: bộ hẹn giờ, API hoặc bước trước.
5. Ghi toàn văn đề bài và khuôn vào [PROMPTS.md](PROMPTS.md) §4–5.
6. Kiểm: kiểm zod với JSON đúng/sai; kiểm thật một lần, ghi kết quả chuẩn vào [TEST_RUNBOOK.md](TEST_RUNBOOK.md) §4.

## 6. Cho `sql_read` đọc thêm bảng

1. `sql-read.ts`: thêm bảng vào danh sách đọc được kèm **cột chủ** (cột phải bằng `talentId`; `null` = dữ liệu dùng chung, chỉ dành cho bảng không có dữ liệu riêng của ai). Cột nhạy cảm thêm vào cột ẩn.
2. Bảng có dữ liệu người khác hoặc bí mật (xác thực, push, nhật ký, Manager) **không** thêm.
3. `npm run ai:sql-schema` → commit `sql-schema.generated.ts` ([DATABASE_DESIGN.md](DATABASE_DESIGN.md) §7). Nối bảng qua khóa ngoại nhiều cột thì thêm dòng nối viết tay ([PROMPTS.md](PROMPTS.md) §1.3).
4. Kiểm: thêm vào `sql-read.test.ts` một ca đọc của mình (được phép) và một ca thiếu điều kiện chủ (bị chặn); test mô tả bảng phải xanh.

## 7. Đổi prompt

1. Sửa chữ trong `prompts.ts`/`prompts.guides.ts` và cùng lúc sửa [PROMPTS.md](PROMPTS.md) cho khớp từng chữ.
2. Tăng số phiên bản (`agent.talent@2`…). Transcript trong ngày tự mở lại vì khóa có phiên bản và sha256 của prompt; lần gọi đầu sau khi đổi không trúng cache.
3. Giữ phần đầu prompt ổn định: thứ đổi theo ngày/lượt đi trong tin `user`, không vào `instructions` ([AI_RUNTIME_DESIGN.md](AI_RUNTIME_DESIGN.md) §6).
4. Chạy lại toàn bộ kiểm thật ([TEST_RUNBOOK.md](TEST_RUNBOOK.md) §4) và so với số chuẩn; ghi số mới.

## 8. Đổi model

1. Đổi biến môi trường model chat/tác vụ ([AI_CORE_ARCHITECTURE.md](AI_CORE_ARCHITECTURE.md) §6). Transcript tự mở lại (khóa có tên model).
2. Kiểm model có hỗ trợ `reasoning.effort`, `text.verbosity`, khuôn JSON strict, `web_search`, ảnh đầu vào; thiếu cái nào thì bỏ tham số đó cho model này.
3. Chạy lại toàn bộ kiểm thật, so độ trễ, tỉ lệ cache, token.
