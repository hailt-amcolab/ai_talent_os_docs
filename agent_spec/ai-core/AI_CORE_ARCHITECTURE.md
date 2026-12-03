# AI Talent OS — Kiến trúc AI Core

> **AI Core v2 (03/12/2026):** kiến trúc đích đã chuyển sang Codex app-server, xem [ai-core-v2](../ai-core-v2/README.md). File này mô tả code v1 còn chạy trong `apps/api` tới khi chuyển xong. Kiến trúc mới: [KIEN_TRUC.md](../ai-core-v2/KIEN_TRUC.md). Giữ nguyên: Control Plane, Proposal, idempotency, SSE, MCP `/mcp`. Bị thay: Agents SDK, `Runner`, AI Task Mode, đường Supabase MCP của trợ lý Manager.

**Bản 1.2 · 27/11/2026.** Tài liệu này mô tả kiến trúc: các khối, ranh giới, luồng chính và lý do. Nó không mô tả cách hiện thực từng phần. Phần nào đã chạy, phần nào là đích xem ở [README §Trạng thái](README.md#trạng-thái); lý do chọn từng phương án xem ở [Quyết định kiến trúc](ARCHITECTURE_DECISIONS.md).

## 1. Tóm tắt

AI Core không tự viết bộ khung agent (vòng lặp model/tool, chờ xác nhận rồi đánh thức lại run). Nó dùng thư viện có sẵn và chỉ tự viết phần cần chính xác tuyệt đối: ghi dữ liệu nghiệp vụ. Có bốn khối:

- **Hội thoại (Agent Mode):** dùng **OpenAI Agents SDK** cho vòng lặp model/tool, session và giới hạn lượt.
- **Tác vụ AI có đầu vào/đầu ra rõ (AI Task Mode):** gọi **Responses API** một lần với đầu ra theo schema cố định; không có vòng agent.
- **Nghiệp vụ tất định (Workflow Mode):** service + outbox (bảng sự kiện ghi cùng transaction) + hàng đợi; không dùng LLM.
- **Business Control Plane (lớp kiểm soát nghiệp vụ):** một lớp chung, độc lập với AI, sở hữu quyền, đề xuất, xác nhận, lệnh ghi, chống ghi trùng, audit và biên nhận. Mọi việc ghi của AI đi qua đây.
- **Kết nối thẳng MCP của Supabase (đề xuất 30/11, ADR-18):** trợ lý của Manager nối thẳng MCP server chính thức của Supabase ở chế độ `read_only`, tự viết `SELECT`; không qua lớp kiểm soát vì không ghi. Coach của Talent vẫn đọc qua tool; ChatGPT chưa nối.

Điểm then chốt: **Manager xác nhận thì lệnh được thực hiện ngay trong request xác nhận**, bởi Control Plane, không đánh thức lại run agent. Run agent kết thúc khi đã tạo đề xuất; không có trạng thái chờ, không có tool commit (ADR-04). Tool ghi chia ba mức: đọc; ghi không cần cấp phép (dữ liệu của chính người đang chat, ghi thẳng qua Control Plane); ghi cần cấp phép (cấu hình coach, tiền, duyệt: chỉ tạo đề xuất). Chi tiết ở [Runtime §2.4](AI_RUNTIME_DESIGN.md#24-danh-mục-tool).

## 2. Bối cảnh và ràng buộc

### 2.1. Tác nhân

| Tác nhân | Kênh | Quyền liên quan AI |
|---|---|---|
| Talent | PWA (ứng dụng web cài lên màn hình chính) | Chỉ dữ liệu của mình; chat với coach, chọn chủ đề, sửa nháp |
| Office account (tài khoản văn phòng) | Quản trị, Manager thao tác thay | Như Talent |
| Manager (~5) | Màn quản trị (TOTP), ChatGPT | Một loại quyền, xem/sửa mọi Talent |
| Hệ thống | Worker theo lịch | Chủ đề buổi sáng, nhắc, tổng kết |
| ChatGPT thay mặt Manager | MCP (giao thức nối công cụ cho LLM) | Trong phạm vi quyền Manager đã cấp |

Chỉ có một khách hàng (Adesso), nên "cô lập dữ liệu" ở đây nghĩa là cô lập theo **Talent**, không phải đa khách hàng.

### 2.2. Ràng buộc nghiệp vụ chi phối kiến trúc

- DB là nguồn duy nhất; agent đọc/ghi qua DB (QA101). Hệ thống không dùng OneDrive (bỏ 30/11/2026).
- Thay đổi profile/chỉ thị AI do Manager đề xuất qua chat phải được Manager xác nhận mới lưu.
- Talent chưa có profile thì không đề xuất bài.
- Không dùng vector/embedding (quyết định nội bộ 26/11/2026).
- Việc còn chờ khách trả lời: xem [README §Việc cần người quyết](README.md#việc-cần-người-quyết).

### 2.3. Yêu cầu phi chức năng

| Yêu cầu | Hệ quả kiến trúc |
|---|---|
| 30 → 300 → 1.000 Talent | Một monolith + một worker cho giai đoạn đầu; hàng đợi cho phép thêm worker |
| Việc chuẩn bị phải xong trước khung giờ nhắn sáng/trưa/tối | AI Task chạy trước giờ, hàng đợi riêng, có hạn chót |
| Dịch vụ ngoài lỗi chỉ dừng chức năng đó | Mỗi adapter có timeout; chat không phụ thuộc video/push |
| Nhật ký thao tác và kết quả xử lý | Audit nằm trong DB; trace của OpenAI chỉ để gỡ lỗi |
| Chỉ gửi AI phần dữ liệu cần thiết | Context builder chỉ lấy các trường được phép |
| Go-live cuối 2/2027 | Giảm mã tự viết, dùng SDK chính thức |

## 3. Nguyên tắc kiến trúc

1. **Code tất định quyết định quyền và trạng thái.** Model chỉ đề xuất hoặc gọi tool; tool gọi Control Plane; Control Plane kiểm và ghi.
2. **Việc ảnh hưởng rộng hoặc tốn tiền cần cấp phép.** Thay đổi cấu hình coach, video, bài công việc: AI chỉ tạo đề xuất, người có quyền xác nhận qua kênh đã xác thực. Việc của chính người đang chat (nháp, lịch, đăng bài, ghi nhớ): tool ghi thẳng qua Control Plane khi người đó yêu cầu.
3. **Lệnh đã xác nhận chạy được không cần model.** Xác nhận là một transaction DB, không phụ thuộc run agent còn sống.
4. **DB là nguồn.** Hội thoại, session, profile, chỉ thị, lệnh, biên nhận đều ở Postgres; OpenAI không giữ trạng thái nghiệp vụ.
5. **Dùng thứ có sẵn trước.** Chỉ tự viết phần SDK không làm được và có yêu cầu thật.
6. **Tác vụ có biên rõ thì gọi model một lần**, không bọc trong agent.
7. **Không framework AI chung chung.** Mỗi agent, task, tool tồn tại vì một ca dùng cụ thể.

## 4. Ba chế độ thực thi

| | Agent Mode | AI Task Mode | Workflow Mode |
|---|---|---|---|
| Dùng cho | Talent chat với coach; Manager chat để sửa profile/chỉ thị | Chủ đề buổi sáng, caption, viết lại, kiểm từ cấm, phân tích ảnh, chọn giờ đăng, tổng kết, sandbox chỉ thị | Lịch, đăng SNS, thông báo, thanh toán, metrics |
| Gọi model | Nhiều lượt, có giới hạn | Một lần, đầu ra theo schema | Không |
| Tool | Có, gọi Control Plane | Không | — |
| Ghi dữ liệu | Qua tool → Control Plane: ghi thẳng việc của chính người đang chat; cấu hình coach chỉ tạo đề xuất | Service gọi task tự ghi kết quả | Service ghi |
| Phục hồi | Theo run, không resume giữa chừng | Theo job, chạy lại an toàn | Outbox + đối soát |
| Kích hoạt | Tin nhắn người dùng | Lịch hoặc service nghiệp vụ | Sự kiện, lịch, webhook |

## 5. Sơ đồ bối cảnh hệ thống

Chú giải: nét liền = đã chạy trên dev; nét đứt = đích, chưa chạy thật.

```mermaid
flowchart LR
  subgraph ACT["Người dùng"]
    direction TB
    T(["Talent<br/>PWA trên điện thoại"])
    M(["Manager ~5<br/>quản trị PC/mobile · TOTP"])
    GPT(["ChatGPT<br/>thay mặt Manager"])
  end

  SYS["<b>AI Talent OS</b>"]

  subgraph AIX["AI"]
    OAI["OpenAI"]
  end
  subgraph OUT["Dịch vụ ngoài"]
    direction TB
    PUSH["Web Push / Email"]
    UP["Upload-Post<br/>Instagram · TikTok · YouTube"]
    FAL["fal.ai<br/>tạo video"]
    PAY["Cổng thanh toán"]
  end

  T -->|"chat coach, chọn chủ đề"| SYS
  M -->|"chat, xác nhận đề xuất"| SYS
  M -.-> GPT
  GPT -.->|"MCP"| SYS
  SYS <-->|"không lưu dữ liệu ở OpenAI"| OAI
  SYS --> PUSH
  SYS -.-> UP
  SYS -.-> FAL
  SYS -.-> PAY

  classDef actor fill:#eef4ff,stroke:#3b6fd8,color:#1b2a4a
  classDef core fill:#1f3a68,stroke:#1f3a68,color:#ffffff
  classDef ai fill:#f3ecff,stroke:#7a4fd0,color:#2d1b4e
  classDef ext fill:#f6f6f6,stroke:#9a9a9a,color:#333333
  class T,M,GPT actor
  class SYS core
  class OAI ai
  class PUSH,UP,FAL,PAY ext
```

## 6. Sơ đồ container

```mermaid
flowchart LR
  subgraph CL["Phía người dùng"]
    direction TB
    PWA["<b>Web PWA</b><br/>Talent + quản trị<br/>không chứa logic nghiệp vụ"]
    GPT["ChatGPT"]
  end

  subgraph VPS["Máy chủ ứng dụng — một codebase"]
    direction TB
    API["<b>API server</b><br/>REST · MCP · webhook<br/>ghi lệnh + outbox, trả ngay"]
    WK["<b>Worker</b><br/>chạy agent và AI Task<br/>lịch · đối soát · gửi ra ngoài"]
    R[("<b>Redis</b><br/>hàng đợi · đẩy luồng chữ<br/>không là nguồn dữ liệu")]
  end

  subgraph SB["Supabase"]
    direction TB
    PG[("<b>Postgres</b><br/>nguồn sự thật")]
    AU["Auth · Storage"]
  end

  OAI["<b>OpenAI</b>"]
  EXT["Dịch vụ ngoài"]
  DBR["<b>Supabase MCP</b> (chính thức)<br/>read_only · project_ref · features=database<br/>(đề xuất, ADR-18)"]

  PWA -->|"HTTPS"| API
  API -->|"luồng trả lời"| PWA
  GPT -.->|"MCP"| API
  API -->|"transaction"| PG
  API --- AU
  WK -->|"nhận việc từ outbox"| PG
  WK <-->|"job"| R
  R -->|"luồng chữ"| API
  WK -->|"agent + AI Task"| OAI
  API -.->|"sandbox chỉ thị"| OAI
  WK --> EXT
  EXT -.->|"webhook"| API
  WK -.->|"trợ lý Manager: list_tables, execute_sql"| DBR
  DBR -.->|"SELECT bằng user chỉ đọc của Supabase"| PG

  classDef fe fill:#eef4ff,stroke:#3b6fd8,color:#1b2a4a
  classDef app fill:#1f3a68,stroke:#1f3a68,color:#ffffff
  classDef store fill:#e9f7ef,stroke:#2e8b57,color:#173d2a
  classDef ai fill:#f3ecff,stroke:#7a4fd0,color:#2d1b4e
  classDef ext fill:#f6f6f6,stroke:#9a9a9a,color:#333333
  class PWA,GPT fe
  class API,WK app
  class R,PG,AU store
  class OAI ai
  class EXT ext
  class DBR app
```

Một codebase, hai tiến trình (API, worker), không microservice. API không gọi model trong luồng chat; mọi việc gọi model chạy ở worker, trừ sandbox chỉ thị (không ghi nghiệp vụ).

## 7. Sơ đồ thành phần

Năm tầng, đọc từ trên xuống. Nhãn trên mũi tên là luồng: **A** chat (§9.1), **B** Manager xác nhận đề xuất (§9.2), **C** ChatGPT qua MCP (§9.3), **D** chủ đề buổi sáng (§9.4), **S** sandbox chỉ thị, **E** Manager hỏi dữ liệu tự do qua MCP chính thức của Supabase (đề xuất, ADR-18). Nét đứt = phụ thuộc đảo chiều (Control Plane không biết module cụ thể; module tự đăng ký vào nó) hoặc phần đích.

```mermaid
flowchart TB
  subgraph L1["① Lối vào"]
    direction LR
    RCHAT["REST chat<br/>Talent · Manager"]
    RCONF["REST xác nhận đề xuất<br/>Manager, TOTP"]
    RSBX["REST sandbox chỉ thị"]
    MCPS["MCP server<br/>không có quyền xác nhận"]
  end

  subgraph L2["② Worker"]
    direction LR
    DISP["Dispatcher<br/>outbox → hàng đợi"]
    SCH["Scheduler<br/>quét bảng lịch đến hạn"]
    REC["Reconciler<br/>đối soát việc kẹt"]
    HB["Nhịp & kiểm tra<br/>heartbeat 30 giây<br/>GET /health/jobs"]
    EFF["Effects<br/>gửi ra dịch vụ ngoài"]
  end

  subgraph L3["③ AI Core"]
    direction LR
    subgraph AGM["Agent Mode"]
      direction TB
      RT["runtime<br/>chạy một run agent"]
      AG["agents<br/>coach Talent · trợ lý Manager"]
      SES["session<br/>lịch sử trong Postgres"]
      CTX["context builder<br/>chỉ trường được phép"]
    end
    TL["tools<br/>adapter mỏng"]
    subgraph TKM["AI Task Mode"]
      direction TB
      TK["tasks<br/>một lần gọi, schema cố định"]
    end
    PR["prompts<br/>có version"]
  end

  subgraph L4["④ Business Control Plane"]
    direction LR
    ACC["Phân quyền<br/>theo năng lực × kênh"]
    PRO["Đề xuất<br/>tạo · xác nhận · hết hạn"]
    CMD["Lệnh ghi<br/>chống trùng · audit<br/>outbox · biên nhận"]
    RL["Giới hạn tần suất"]
  end

  subgraph L5["⑤ Module nghiệp vụ"]
    direction LR
    CONV["Hội thoại coach"]
    CFG["Cấu hình coach<br/>profile · chỉ thị AI"]
    DAILY["Chủ đề buổi sáng"]
    FUT["Đăng bài · media<br/>tự động đăng · challenge<br/>(đích)"]
  end

  DB[("Postgres — nguồn sự thật")]
  DBR["Supabase MCP (chính thức)<br/>read_only · chỉ list_tables, execute_sql<br/>(đề xuất)"]
  OAI["OpenAI"]

  RCHAT -->|"A: ghi run + outbox"| CONV
  CONV --> RL
  DISP -->|"A"| RT
  RT --> AG
  RT --> SES
  RT --> CTX
  AG --> PR
  AG -->|"A"| TL
  MCPS -->|"C: cùng tool"| TL
  TL --> ACC
  TL -->|"A/C: chỉ tạo đề xuất"| PRO
  TL -->|"đọc trong quyền"| CFG
  CTX -->|"đọc"| CFG
  RCONF -->|"B"| PRO
  PRO --> CMD
  CMD -.->|"B: ghi profile/chỉ thị"| CFG
  PRO -.->|"B: biên nhận vào hội thoại"| CONV
  SCH -->|"D"| DAILY
  DISP -->|"D"| DAILY
  DAILY --> TK
  RSBX -->|"S: không ghi"| TK
  TK --> PR
  EFF --> CFG
  REC -.-> CONV
  REC -.-> DAILY
  REC -.-> PRO
  FUT -.-> TK

  AG -.->|"E: chỉ trợ lý Manager, qua guardrail"| DBR
  DBR -.->|"SELECT chỉ đọc"| DB
  RT ==> OAI
  TK ==> OAI
  L4 --- DB
  L5 --- DB

  classDef entry fill:#eef4ff,stroke:#3b6fd8,color:#1b2a4a
  classDef worker fill:#fff4e5,stroke:#d98a1c,color:#4a2f08
  classDef ai fill:#f3ecff,stroke:#7a4fd0,color:#2d1b4e
  classDef cp fill:#1f3a68,stroke:#1f3a68,color:#ffffff
  classDef mod fill:#e9f7ef,stroke:#2e8b57,color:#173d2a
  classDef todo fill:#ffffff,stroke:#9a9a9a,stroke-dasharray:4 3,color:#666666
  classDef ext fill:#f6f6f6,stroke:#9a9a9a,color:#333333
  class RCHAT,RCONF,RSBX,MCPS entry
  class DISP,SCH,REC,EFF,HB worker
  class RT,AG,SES,CTX,TL,TK,PR ai
  class ACC,PRO,CMD,RL cp
  class CONV,CFG,DAILY mod
  class FUT todo
  class DB,OAI ext
```

Ba điều sơ đồ cần cho thấy:

1. **Model không chạm tầng ④/⑤ trực tiếp.** Mọi đường từ OpenAI vào dữ liệu đều đi qua `tools` rồi qua phân quyền. Tool sửa cấu hình coach chỉ tạo đề xuất; tool ghi việc của chính người đang chat (sắp có) đi thẳng tới lệnh ghi, cùng kiểm tra như UI.
2. **Ghi dữ liệu nghiệp vụ chỉ có một cửa:** xác nhận đề xuất → lệnh ghi, chạy trong request xác nhận (luồng B). Không có mũi tên nào từ B quay về runtime, vì không đánh thức run.
3. **MCP và agent nội bộ dùng chung `tools`** (luồng C), nên quyền và đề xuất giống hệt nhau. MCP không có LLM nội bộ.

## 8. Ranh giới module và quy tắc phụ thuộc

| Tầng | Được phụ thuộc vào | Không được phụ thuộc vào |
|---|---|---|
| Lõi, hạ tầng | thư viện ngoài | mọi tầng khác |
| Control Plane | lõi, hạ tầng | AI, lối vào, module (module đăng ký handler ghi vào Control Plane) |
| Module nghiệp vụ | lõi, Control Plane, AI Task + prompt, phần đọc của module khác | agent, tool, runtime; phần ghi của module khác |
| AI Task, prompt, context | lõi, phần đọc của module | phần ghi, lối vào |
| Tool, agent, runtime, session | như trên + Control Plane (đề xuất, phân quyền) | lối vào |
| Lối vào (REST, MCP) | Control Plane, module, tool (MCP), AI Task (sandbox) | truy vấn DB trực tiếp |
| Kết nối Supabase MCP (`ai/mcp/supabase.ts`, đề xuất) | `@openai/agents` (`MCPServerStreamableHttp`), `core`, ghi `db_read_logs` qua kết nối runtime | Control Plane, module; không đưa `SUPABASE_MCP_TOKEN` cho model hay FE |

Hệ quả: logic nghiệp vụ không phụ thuộc OpenAI; đổi nhà cung cấp model chỉ chạm tầng AI. MCP và REST dùng chung Control Plane, không đi qua agent.

## 9. Luồng chính

### 9.1. Talent chat

```mermaid
sequenceDiagram
  participant P as PWA
  participant A as API
  participant DB as Postgres
  participant W as Worker
  participant O as OpenAI
  P->>A: gửi tin nhắn
  A->>DB: transaction: kiểm tần suất + tạo run chờ + outbox
  A-->>P: 202 đã nhận
  W->>DB: nhận run từ outbox (giữ quyền xử lý)
  W->>DB: dựng context trong quyền của Talent
  W->>O: chạy agent coach
  O-->>W: gọi tool đọc dữ liệu
  W->>DB: tool đọc qua phân quyền
  W->>O: kết quả tool
  O-->>W: câu trả lời (luồng chữ)
  W-->>P: đẩy luồng chữ qua Redis
  W->>DB: lưu session + kết thúc run + chi phí
```

### 9.2. Manager đề xuất sửa chỉ thị qua chat và xác nhận

```mermaid
sequenceDiagram
  participant U as Manager
  participant A as API
  participant W as Worker (agent)
  participant CP as Control Plane
  participant DB as Postgres
  U->>A: "đổi giọng văn cho Talent A"
  A->>DB: tạo run chờ + outbox
  W->>CP: tool chuẩn bị sửa chỉ thị
  CP->>DB: kiểm quyền/version → lưu đề xuất bất biến
  CP-->>W: mã đề xuất + bản so sánh
  W->>DB: kết thúc run
  U->>A: xem thẻ đề xuất
  U->>A: xác nhận
  A->>CP: confirm (Manager đã qua TOTP)
  CP->>DB: một transaction: chống trùng + kiểm version + ghi chỉ thị + biên nhận + audit + outbox + ghi biên nhận vào hội thoại
  CP-->>A: biên nhận
  A-->>U: "Đã lưu v5"
```

Không có bước đánh thức run. Lượt chat sau, agent thấy biên nhận trong hội thoại.

### 9.3. Manager dùng ChatGPT qua MCP

ChatGPT gọi tool qua MCP → Control Plane tạo đề xuất → trả đường dẫn xác nhận → Manager mở trang xác nhận trong PWA (đăng nhập + TOTP) → xác nhận như §9.2 → ChatGPT hỏi trạng thái đề xuất để biết đã lưu. Không có LLM nội bộ trong luồng; ChatGPT không tự xác nhận được.

### 9.4. Chủ đề buổi sáng

```mermaid
sequenceDiagram
  participant S as Scheduler
  participant DB as Postgres
  participant Q as Hàng đợi AI Task
  participant T as Task chủ đề
  participant O as OpenAI
  S->>DB: với mỗi Talent đủ điều kiện: tạo việc (khóa theo Talent + ngày) + outbox
  DB->>Q: dispatcher giao việc
  Q->>T: job
  T->>DB: đọc profile, chỉ thị, chủ đề gần đây
  T->>O: một lần gọi: 3 chủ đề + lời chào
  O-->>T: kết quả đúng schema
  T->>DB: lưu chủ đề + chi phí + đánh dấu xong
```

Talent chưa có profile thì không tạo chủ đề. Việc quá giờ khung nhắn thì bỏ, không gửi muộn.

### 9.5. Talent tạo bài từ hội thoại (đích)

Agent gọi tool tạo nháp → module Đăng bài gọi AI Task viết caption → lưu nháp → tool trả bản xem trước. Talent chấp nhận nháp trên giao diện, không qua model. Đặt lịch và đăng SNS là Workflow Mode. Phụ thuộc đặc tả module Đăng bài ([Module nghiệp vụ §4](BUSINESS_MODULES.md#4-luồng-talent-từ-hội-thoại-đến-đăng-sns)).

### 9.6. Manager hỏi dữ liệu tự do qua MCP chính thức của Supabase (đề xuất, ADR-18)

Manager hỏi trong M-17 → worker chạy agent `manager_assistant` có `mcpServers: [supabase]` → model gọi `list_tables` → tự viết `SELECT` → guardrail ở worker kiểm câu SQL (chặn `auth`, `storage`, `vault`, bảng bí mật) → `execute_sql` chạy trên Supabase bằng user chỉ đọc → worker ghi `db_read_logs` → model trả lời kèm câu SQL đã dùng. Không có bước ghi; muốn sửa dữ liệu vẫn đi đường §9.2. Coach của Talent và ChatGPT không có các tool này.

## 10. Kiến trúc job nền

| Hàng | Nội dung | Thử lại |
|---|---|---|
| Hội thoại | Run chat Talent/Manager | Không thử lại ở hàng đợi; phục hồi theo trạng thái trong DB |
| AI Task | Chủ đề buổi sáng; sau: caption, kiểm từ cấm, phân tích media, tổng kết | Service tự thử lại có giới hạn; chạy lại an toàn theo khóa việc |
| Effects | Push, email, Upload-Post, fal.ai (sắp có) | Theo outbox |

- **Outbox là nguồn giao việc.** API ghi việc cùng transaction với dữ liệu; dispatcher đọc outbox rồi đẩy vào hàng đợi. Redis mất job thì giao lại từ DB.
- **Lịch nghiệp vụ nằm trong DB**, scheduler chỉ quét việc đến hạn.
- **Reconciler** đưa run/task/outbox bị kẹt (worker chết giữa chừng) về trạng thái xử lý được, và cho đề xuất quá hạn hết hiệu lực.

### 10.1. Job đến hạn mà không chạy

Mục này trả lời câu hỏi: lịch đã cài tới giờ nhưng không chạy thì sao. Có bốn trường hợp, mỗi trường hợp có cơ chế riêng.

| Trường hợp | Ví dụ | Đã có trong code | Cần thêm (đề xuất) |
|---|---|---|---|
| A. Việc đã nhận, worker chết giữa chừng | worker tắt khi đang gọi model | Lease hết hạn; reconciler mỗi 10 giây đưa run chưa gọi model về `pending`, run đã gọi model thành `WORKER_LOST`; AI Task thử lại tối đa 3 lần (`MAX_ATTEMPTS`) | Không cần thêm |
| B. Đến giờ nhưng chưa có việc được tạo | worker chết cả khung giờ, hoặc scheduler không chạy | Scheduler quét mỗi 60 giây, chỉ trong khung JST: chủ đề từ 6h đến trước 8h, tin tức từ 5h. Ngoài khung thì không tạo. Không có bảng lịch riêng nên không biết mục nào đã bị bỏ lỡ | Bảng lịch có `due_at` và trạng thái; phát hiện mục quá hạn; cảnh báo |
| C. Việc đã tạo nhưng không ai xử lý | Redis mất job, job kẹt `pending` | Dispatcher giao lại từ outbox trong DB, không dựa vào Redis; outbox hết lease thì về `pending` | Đo độ trễ outbox để cảnh báo |
| D. Việc đã hết hạn xử lý | worker sống lại sau 8h | Job đến sau deadline ghi `MISSED_WINDOW`, không gửi bù (`service.ts`, "không gửi muộn") | Ghi nhật ký có mã để đếm được |

**Nguyên tắc:**

1. **Lịch là dữ liệu trong DB, không là timer trong bộ nhớ.** Mỗi mục lịch (chủ đề một Talent một ngày, tin tức một ngày, lần đăng bài) có `due_at`, `deadline_at`, trạng thái `scheduled` → `created` → `done` | `missed`. Mục `scheduled` đã quá `due_at` mà chưa được tạo việc là dấu hiệu bị bỏ lỡ, và có thể tìm bằng một truy vấn.
2. **Tạo việc luôn idempotent** theo khóa nghiệp vụ (Talent + ngày + loại việc, UNIQUE). Quét lại nhiều lần hoặc chạy bù không tạo trùng.
3. **Không gửi muộn mặc định.** Mỗi loại việc có chính sách bù riêng, bảng dưới. Bù chỉ được làm khi chính sách cho phép và trong thời hạn của nó.
4. **Phát hiện bằng hai lớp.** Worker ghi nhịp (heartbeat) vào DB mỗi 30 giây. Một kiểm tra từ bên ngoài worker (cron trên máy khác hoặc dịch vụ theo dõi uptime) gọi `GET /health/jobs`, và báo nếu có một trong các điều kiện: heartbeat cũ hơn 2 phút, mục `scheduled` quá `due_at` hơn 10 phút, outbox `pending` quá 5 phút, hoặc có mục `missed` trong ngày. Kiểm tra này không chạy trong cùng tiến trình worker nên không mất khi worker chết.
5. **Không dùng cron của hệ điều hành làm nguồn sự thật.** Redis và timer chỉ là cơ chế đánh thức. Trạng thái thật nằm trong DB.

**Chính sách bù theo loại việc** (đề xuất, cần khách hoặc Tech Lead chốt ngưỡng):

| Loại việc | Khi bỏ lỡ | Bù muộn |
|---|---|---|
| Chủ đề buổi sáng (AI Task) | Ghi `MISSED_WINDOW`; Talent thấy "hôm nay chưa có chủ đề" | Không tự động. Talent có thể yêu cầu trong chat, chỉ trong ngày |
| Tin tức chung | Dùng bản gần nhất có sẵn | Không |
| Thông báo nhắc (push, email) | Gửi nếu trễ dưới 30 phút, kèm giờ thực tế; trễ hơn thì bỏ và ghi nhật ký | Không quá 30 phút |
| Đăng bài theo lịch (module Đăng bài, chưa có) | Không đăng trễ quá ngưỡng; chuyển `missed`, báo Talent và Manager phụ trách | Không tự động. Theo BR-05: chưa được duyệt đến giờ thì không đăng |
| Video AI theo yêu cầu | Không phải lịch. Thử lại theo outbox | Có, vì do người dùng yêu cầu |

**Chạy bù có kiểm soát:** Manager có thể yêu cầu chạy lại một loại việc cho một ngày (qua đề xuất và xác nhận như §9.2). Việc chạy lại dùng cùng khóa nghiệp vụ, vẫn áp dụng deadline và chính sách ở bảng trên.

**Trạng thái hiện tại** (đối chiếu code, 02/12/2026): có A, C, D và scheduler theo khung giờ; **chưa có** bảng lịch riêng, heartbeat, `GET /health/jobs`, cảnh báo cho trường hợp B, và lệnh chạy bù.

**Kiểm thử cần có:**
- Tắt worker suốt khung giờ → không tạo việc; bật lại sau deadline → ghi `MISSED_WINDOW`, không gửi.
- Tắt worker trong khung giờ rồi bật lại → tạo đúng một việc (chạy hai lần quét không tạo trùng).
- Worker bị giết khi đang gọi model → reconciler xử lý đúng theo A.
- Kiểm tra `GET /health/jobs` báo đúng khi heartbeat cũ hoặc có mục quá hạn.

## 11. Quan sát hệ thống

| Lớp | Nơi lưu | Nguồn sự thật? |
|---|---|---|
| Audit nghiệp vụ (ai làm gì, biên nhận, nhật ký xem) | Postgres | **Có** |
| Thực thi AI (run, task, model, prompt version, chi phí) | Postgres | **Có** (chi phí) |
| Trace AI để gỡ lỗi | OpenAI Tracing, không gửi nội dung prompt/tool | Không |
| Log kỹ thuật | stdout, không chứa prompt/dữ liệu cá nhân | Không |

## 12. Triển khai

| Thành phần | Nơi chạy |
|---|---|
| Web PWA | Vercel hoặc VPS (chưa chốt) |
| API server, worker, Redis | VPS, hai tiến trình riêng |
| Postgres, Auth, Storage | Supabase (gói trả phí) |
| OpenAI | Project riêng cho từng môi trường |

Một VPS 4 vCPU/8 GB ước tính đủ cho ≤ 300 Talent; cần đo lại bằng thử tải. Hạ tầng chi tiết: [Phan_tich/18](../../Phan_tich/18_Ha_tang_he_thong.md).

## 13. Chiến lược chi phí

- Ít mã tự viết ở runtime AI, giảm chi phí bảo trì.
- Chọn model theo tác vụ: model nhỏ cho chat và caption; model mạnh hơn chỉ khi đánh giá chất lượng cho thấy cần.
- Đặt phần tĩnh của prompt ở đầu để tận dụng cache của OpenAI.
- Giới hạn số lượt, độ dài đầu ra, kích thước context.
- Không dùng Batch API cho chủ đề buổi sáng vì cần đúng giờ (ADR-12).
