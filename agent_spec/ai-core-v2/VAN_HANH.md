# AI Core v2 — Vận hành trên máy chủ

**Bản 1.1 · 14/12/2026.** Thuộc bộ [AI Core v2](README.md).

**Mọi thành phần chạy trong Docker** (V2-ADR-18, người dùng chốt 14/12/2026): API, worker, Redis, proxy ra ngoài và các tiến trình Codex là service của `docker-compose.yml` trong repo BE. Không còn PM2 hay Redis cài trên máy chủ, không có user hệ thống `talentos-*`, không có tiến trình nào giữ `docker.sock`. Kích thước máy: [KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3.4](KE_HOACH_POC_VA_TRIEN_KHAI.md#134-máy-chủ). Giá trị đánh dấu **[POC-xx]** chốt khi chạy POC trên server thử.

## 0. Agent tự thao tác trên server: đọc trước

Agent lập trình triển khai và chạy POC trực tiếp trên server thử (người dùng chốt 14/12/2026). Mục này là luật cứng.

### 0.1. Hiện trạng phải xem trước khi đổi gì

Repo BE đã triển khai bằng `npm run deploy` (`tools/deploy.sh` của repo BE): gửi mã nguồn qua SSH tới host `ai_talent_dev` (cổng SSH mặc định trong script là **2222**), thư mục `~/ai-talent-os-be`, chạy `docker compose up -d --build --wait`; bản trước giữ ở `~/ai-talent-os-be.old`. Compose hiện có `migrate`, `api` (mở `127.0.0.1:8080`), `worker` (vòng quét outbox, BullMQ hàng `outbox`, `schedule`), `redis` (mở `127.0.0.1:6379`, chưa có mật khẩu, chưa AOF).

Trước lần đổi đầu tiên, agent chạy và ghi lại kết quả vào [Kế hoạch §1.1](KE_HOACH_POC_VA_TRIEN_KHAI.md#11-kết-quả):

```bash
ss -tlnp                      # cổng đang nghe, gồm cổng SSH thật
docker version; docker compose version; docker compose ls; docker ps -a
nft list ruleset | head -50; systemctl is-enabled nftables ufw 2>/dev/null
free -g; nproc; df -h /var/lib
ls -l ~/ai-talent-os-be/.env*  # chỉ xem tên, không in nội dung
```

Server dùng reverse proxy nào (Nginx trên máy, container, của nhà cung cấp) thì giữ nguyên, chỉ kiểm yêu cầu ở §9.

### 0.2. Không được làm

| Không | Lý do |
|---|---|
| Sửa cấu hình SSH, đổi cổng SSH, thêm luật tường lửa có `policy drop` trên chuỗi `input` | Mất đường vào server |
| `nft flush ruleset`, bật `nftables.service` với `/etc/nftables.conf` mặc định (file này có `flush ruleset`) | Xóa luật của Docker, mất mạng của mọi container |
| `docker system prune`, `docker volume rm`, xóa container hay volume không thuộc dự án | Mất dữ liệu, ảnh hưởng dự án khác trên cùng máy |
| In, chép, gửi nội dung `.env*`, `auth.json`, token | Lộ bí mật |
| Chạy migration hay `sql_read` vào DB khác Supabase **dev**; dùng dữ liệu Talent thật | POC chỉ trên dữ liệu thử |
| Tự nâng phiên bản Docker, Codex, Node | Phải chạy lại kiểm hợp đồng (§8) |

### 0.3. Phải dừng và hỏi người

- Cần người của khách: bật đăng nhập bằng mã thiết bị trong cài đặt bảo mật ChatGPT, rồi nhập mã (§4).
- Cần giá trị bí mật: `SUPABASE_MCP_TOKEN` (§10.1), mật khẩu Redis mới, tên miền/chứng chỉ.
- POC-10 không đạt; POC-08 có câu đọc chéo lọt; bước nào ở §8 lỗi mà quay lại bản trước cũng lỗi.
- Phải đổi một quyết định trong [README §Quyết định](README.md) hay [ADR.md](ADR.md).

### 0.4. Quay lại

- Mã và compose: `~/ai-talent-os-be.old` (lệnh in ở cuối `tools/deploy.sh` khi lỗi).
- Tường lửa: §3.2, luật tự gỡ sau 2 phút nếu không xác nhận.
- Tắt AI: `ENABLE_CODEX_CORE=false` trong `.env` rồi `docker compose up -d api worker`.

## 1. Image Codex

`deploy/codex/Dockerfile` trong repo BE:

```dockerfile
# Phiên bản ghim; đổi = chạy lại POC-02/04 và npm run codex:contract
FROM node:22-bookworm-slim
ARG CODEX_VERSION
RUN npm install -g @openai/codex@${CODEX_VERSION} \
 && npm cache clean --force \
 && rm -rf /usr/share/doc /usr/share/man /root/.npm
COPY bridge.mjs /opt/bridge/bridge.mjs
# Không có git, curl, mã nguồn dự án hay .env
ENV CODEX_HOME=/codex HOME=/codex
USER node
ENTRYPOINT ["node", "/opt/bridge/bridge.mjs"]
```

- `HOME=/codex`: gốc chỉ đọc, user `node` (UID 1000) không có thư mục nhà ghi được, mà Codex có thể ghi vào `HOME`.
- Gói npm và cách cài: kiểm ở POC (gói có thể là bản nhị phân; khi đó chép nhị phân vào image tối thiểu).
- Build trong compose (`build: deploy/codex`, `args: CODEX_VERSION`), tag `talentos/codex:<x.y.z>`.

### 1.1. Cầu nối `bridge.mjs`

Worker không gọi `docker run`. Mỗi container Codex chạy lâu dài một cầu nối nhỏ (Node, chỉ dùng thư viện chuẩn, khoảng 60 dòng, ở `deploy/codex/bridge.mjs` của repo BE):

1. Nghe TCP `0.0.0.0:4500` (container chỉ ở mạng `codex-net`). Đọc `CODEX_BRIDGE_TOKEN` từ biến môi trường lúc khởi động.
2. Nhận **một** kết nối tại một lúc; kết nối thứ hai bị đóng ngay.
3. Dòng đầu tiên phải là `AUTH <token>\n`, so bằng `crypto.timingSafeEqual`. Sai, hoặc quá 5 giây chưa có: đóng kết nối, ghi log `bridge.auth_failed` (không ghi token).
4. Đúng: trả `OK\n`, rồi `spawn('codex', ['app-server'])` với biến môi trường **đã bỏ** `CODEX_BRIDGE_TOKEN`; nối socket ↔ stdin/stdout của tiến trình con (JSON-RPC đi nguyên vẹn); stderr của tiến trình con ra log container.
5. Socket đóng → `SIGTERM` tiến trình con, sau 5 giây `SIGKILL`. Tiến trình con thoát → đóng socket.

Hệ quả: mỗi lần worker kết nối là một tiến trình `codex app-server` mới; worker ngắt kết nối là dừng tiến trình. Khởi động lại tiến trình (gỡ thread khỏi RAM, đổi prompt, phục hồi sau lỗi) chỉ cần ngắt rồi kết nối lại, không cần quyền Docker. Nếu bản Codex đã ghim có sẵn chế độ nghe qua mạng, vẫn dùng cầu nối: cần xác thực bằng token và một tiến trình mỗi kết nối.

## 2. Proxy ra ngoài

Service `codex-egress` chạy Squid, nối mạng `backend` (ra Internet) và `codex-net` (IP cố định `172.30.0.2`), chỉ cho `CONNECT` tới tên miền OpenAI.

`deploy/codex/squid.conf`:

```
http_port 3128
acl codex_src src 172.30.0.0/24
acl SSL_ports port 443
acl CONNECT method CONNECT
acl openai dstdomain chatgpt.com .chatgpt.com auth.openai.com api.openai.com   # ước tính; POC-10 đối chiếu access_log
http_access deny !codex_src
http_access deny CONNECT !SSL_ports
http_access allow CONNECT openai
http_access deny all
access_log stdio:/dev/stdout
cache deny all
```

`chatgpt.com` cho lượt AI khi đăng nhập bằng tài khoản ChatGPT, `auth.openai.com` cho đăng nhập và làm mới token, `api.openai.com` dự phòng. Tìm web của nhóm `news` chạy phía OpenAI nên không cần thêm tên miền. POC-10 đọc `access_log`: tên miền bị chặn mà làm hỏng lượt thì thêm; tên miền chỉ dùng cho đo đạc (telemetry) thì để bị chặn.

## 3. Mạng và tường lửa

### 3.1. Hai mạng của compose

| Mạng | Kiểu | Subnet | Thành viên (IP cố định) |
|---|---|---|---|
| `backend` | bridge thường | `172.31.0.0/24` | `api`, `worker` (`172.31.0.10`), `redis`, `codex-egress`, `migrate` |
| `codex-net` | `internal: true`, tên cầu nối `br-codexnet`, không IPv6 | `172.30.0.0/24` | `codex-egress` (`.2`), `worker` (`.10`), `codex-talent-1…` (`.21…`), `codex-manager-1` (`.31`), `codex-task-1…` (`.41…`), `codex-news` (`.51`) |

Subnet trùng mạng khác trên server thì đổi cả hai, ghi vào biến môi trường (§5.1).

- Container Codex **không** ở mạng `backend`: không tới được Redis, API, Postgres, Internet; ra ngoài chỉ qua `codex-egress`.
- Worker nghe cổng MCP (`7101`, `7102`) **chỉ** trên `172.30.0.10`, và cổng nội bộ `7103` **chỉ** trên `172.31.0.10`. Container Codex chỉ thấy hai cổng MCP của worker.
- Container Codex thấy cổng `4500` của nhau trên `codex-net`. Bảo vệ bằng token của cầu nối, một kết nối mỗi lúc (worker luôn giữ kết nối), và tắt shell (§5.2).
- Không có DNS ra ngoài: container Codex chạy với `dns: [192.0.2.1]` (địa chỉ dành cho tài liệu, không có máy nào); gọi proxy và worker bằng IP. Mục đích: AI không gửi dữ liệu ra ngoài qua câu hỏi DNS.

### 3.2. Tường lửa máy chủ: một luật

Mạng `internal` vẫn có thể cho container gọi vào địa chỉ của máy chủ trên cầu nối (`172.30.0.1`), tức gọi được SSH, reverse proxy… Chặn bằng **một** bảng riêng, chính sách `accept`, không đụng luật khác:

`/etc/nftables.d/talentos.nft`:

```
table inet talentos {
  chain input {
    type filter hook input priority filter; policy accept;
    iifname "br-codexnet" drop     # container Codex không gọi được gì trên máy chủ
  }
}
```

Áp lần đầu, có tự quay lại:

```bash
sudo systemd-run --on-active=120 --unit talentos-nft-revert nft delete table inet talentos
sudo nft -f /etc/nftables.d/talentos.nft
# Mở một phiên SSH MỚI để chắc vẫn vào được, rồi:
sudo systemctl stop talentos-nft-revert.timer
```

Giữ qua lần khởi động lại: unit systemd riêng `talentos-nft.service` (`Type=oneshot`, `After=docker.service`, `ExecStart=/usr/sbin/nft -f /etc/nftables.d/talentos.nft`). **Không** dùng `nftables.service`.

- Không publish cổng nào ra `0.0.0.0` (`ports:` chỉ `127.0.0.1:…`): Docker tự thêm luật cho cổng publish và luật đó đi vòng qua tường lửa. Kiểm sau mỗi lần triển khai: `docker ps --format '{{.Names}} {{.Ports}}'` không có `0.0.0.0` hay `::`.
- **[POC-10]** từ trong `codex-talent-1` (`docker compose exec`): `getent hosts example.com` lỗi; gọi `172.30.0.10:7101` được; `172.30.0.1:<cổng SSH>`, `172.31.0.10:7103`, `redis:6379` không được; gọi thẳng một IP ngoài không được.

## 4. Đăng nhập ChatGPT

Codex lưu đăng nhập trong `CODEX_HOME/auth.json` (`cli_auth_credentials_store = "file"`, RUNTIME §3). Đăng nhập không cần trình duyệt bằng mã thiết bị. Tài liệu Codex (đọc 14/12/2026) ghi cách này đang **beta** và **chủ tài khoản phải bật trước** trong cài đặt bảo mật của ChatGPT (hoặc quyền của workspace nếu là gói Business).

```bash
cd ~/ai-talent-os-be
docker compose run --rm --no-deps --entrypoint codex codex-talent-1 login --device-auth
```

- Người của khách nhập mã hiện ra trên trình duyệt của họ. AMCOLAB không giữ mật khẩu ChatGPT. Agent dừng ở bước này và báo người (§0.3).
- Lặp cho `codex-manager-1`, `codex-task-1`, `codex-news` (mỗi nhóm một `CODEX_HOME`), hoặc chép `auth.json` sang thư mục nhóm khác nếu POC-05 cho thấy dùng chung được. Quyền file `0600`, chủ UID 1000.
- Sau khi đăng nhập lại (đổi tài khoản, lỗi đăng nhập, bộ lọc bí mật bắt được `auth.json`): `docker compose exec redis redis-cli -a "$REDIS_PASSWORD" DEL aic:auth:failed`, rồi `docker compose restart worker`.
- Sau khi lộ `auth.json`: đăng xuất mọi phiên trong cài đặt tài khoản ChatGPT, rồi đăng nhập lại.

## 5. Compose

Thêm vào `docker-compose.yml` của repo BE. Mẫu rút gọn (dev viết đầy đủ, giữ các service đang có):

```yaml
x-codex: &codex
  build: { context: deploy/codex, args: { CODEX_VERSION: "${CODEX_VERSION}" } }
  image: talentos/codex:${CODEX_VERSION}
  env_file: [{ path: .env.codex, required: true }]   # chỉ CODEX_BRIDGE_TOKEN, CODEX_LOCAL_MCP_TOKEN
  environment:
    HTTPS_PROXY: http://172.30.0.2:3128
    NO_PROXY: 172.30.0.10
  read_only: true
  tmpfs: ["/tmp:size=64m"]
  cap_drop: [ALL]
  security_opt: ["no-new-privileges:true"]
  mem_limit: 1g
  cpus: 1
  pids_limit: 256
  dns: [192.0.2.1]
  restart: unless-stopped

services:
  codex-talent-1:
    <<: *codex
    volumes: ["/var/lib/talentos/codex/talent:/codex:rw"]
    networks: { codex-net: { ipv4_address: 172.30.0.21 } }
  # codex-talent-2 (.22), codex-manager-1 (.31, thư mục manager), codex-task-1 (.41, task), codex-news (.51, news)

  codex-egress:
    image: ubuntu/squid:<ghim>
    volumes: ["./deploy/codex/squid.conf:/etc/squid/squid.conf:ro"]
    networks: { backend: {}, codex-net: { ipv4_address: 172.30.0.2 } }
    restart: unless-stopped

  worker:
    # giữ phần đang có, thêm:
    env_file: [{ path: .env, required: false }, { path: .env.worker, required: true }]
    volumes: ["/var/lib/talentos/codex:/codex-homes:rw"]
    networks: { backend: { ipv4_address: 172.31.0.10 }, codex-net: { ipv4_address: 172.30.0.10 } }
    depends_on: [redis, codex-egress, codex-talent-1, codex-manager-1, codex-task-1, codex-news]
    stop_grace_period: 75s

  redis:
    command: ["redis-server", "--appendonly", "yes", "--appendfsync", "everysec",
              "--maxmemory-policy", "noeviction", "--requirepass", "${REDIS_PASSWORD}"]
    volumes: ["redis-data:/data"]
    networks: [backend]

networks:
  backend: { ipam: { config: [{ subnet: 172.31.0.0/24 }] } }
  codex-net:
    internal: true
    driver_opts: { com.docker.network.bridge.name: br-codexnet }
    ipam: { config: [{ subnet: 172.30.0.0/24 }] }
```

- `api` và `migrate` vào mạng `backend`. `REDIS_URL` của `api`, `worker` đổi sang `redis://:${REDIS_PASSWORD}@redis:6379` (hiện đang viết cứng trong compose).
- Thư mục `/var/lib/talentos/codex/{talent,manager,task,news}` tạo trên máy chủ, chủ UID 1000, quyền `0700`. Worker (image BE chạy bằng user `node`, UID 1000) mount thư mục cha để sinh `config.toml`, file prompt, dọn file thread, đặt ảnh cho `media_analysis`.
- Thêm tiến trình Codex = thêm service (IP kế tiếp) và thêm địa chỉ vào `CODEX_PROCS` cho khớp. Không dùng `deploy.replicas` (cần IP cố định).
- Một worker duy nhất (`worker` không scale). Worker này chạy cả vòng outbox đang có và phần AI (RUNTIME §9).
- `tools/deploy.sh` hiện chỉ chép `.env`, `.env.migrate` sang bản mới: thêm `.env.worker`, `.env.codex`.

### 5.1. Biến môi trường mạng của worker

`CODEX_GATEWAY_HOST=172.30.0.10`, `WORKER_INTERNAL_LISTEN=172.31.0.10:7103`, `WORKER_INTERNAL_URL=http://172.31.0.10:7103` (API gọi), danh sách địa chỉ tiến trình theo RUNTIME §2.

### 5.2. `config.toml` do worker sinh

Worker ghi `config.toml` và file prompt vào `/codex-homes/<nhóm>/` lúc khởi động, **trước** khi kết nối cầu nối (tiến trình Codex đọc cấu hình lúc chạy). Nội dung: [RUNTIME_CODEX.md §3](RUNTIME_CODEX.md#3-cấu-hình-từng-nhóm).

## 6. Redis

Như §5: AOF, `noeviction`, mật khẩu, volume `redis-data`. Cổng `127.0.0.1:6379` của máy chủ chỉ để dev chạy `npm run dev`; trên server có thể bỏ. Container Codex không tới được Redis (không ở mạng `backend`).

## 7. Giám sát

| Đo | Ngưỡng cảnh báo | Cách |
|---|---|---|
| Hạn mức còn lại | ≤ 20%, = 0 | `aic:quota:last`, thông báo Manager (API §5) |
| `ai_runs` `failed` theo `error_code` | > 5% trong 15 phút | truy vấn định kỳ của worker, email vận hành |
| Thời gian chữ đầu tiên p95 | > 5 giây trong 15 phút | worker đo từ `startTurn` tới `delta` đầu, ghi log |
| Hàng `agent-interactive` chờ | > 30 job hoặc job cũ nhất > 60 giây | BullMQ |
| Tiến trình Codex khởi động lại ngoài lịch | > 3 lần/giờ | process-pool (kết nối cầu nối bị đóng) |
| RAM container Codex | > 80% `mem_limit` | người vận hành: `docker stats` (worker không có quyền Docker) |
| Supabase MCP 429 | > 0 trong 5 phút | sql-read |
| `SECRET_IN_OUTPUT`, `CODEX_AUTH_FAILED`, `bridge.auth_failed` | bất kỳ | email vận hành ngay |

Log dạng JSON một dòng, có `runId`, `conversationId`, `procId`, `requestId`. **Không** ghi nội dung tin nhắn, câu SQL đầy đủ (đã có ở `db_read_logs`), mã phiên hay token vào log. Giới hạn log Docker (`/etc/docker/daemon.json`, `max-size 10m`, `max-file 3`) cần khởi động lại Docker: hỏi người trước.

## 8. Triển khai

Lần đầu trên server thử, theo thứ tự; mỗi bước kiểm xong mới sang bước sau:

1. §0.1 (xem hiện trạng, ghi lại).
2. Tạo thư mục `/var/lib/talentos/codex/*` (§5), các file `.env.worker`, `.env.codex` (§10).
3. `npm run deploy` với compose mới (§5): image Codex, proxy, mạng, Redis có mật khẩu; `ENABLE_CODEX_CORE=false`.
4. §3.2 (một luật tường lửa, có tự quay lại) và phép thử mạng của POC-10.
5. §4 (đăng nhập ChatGPT, cần người).
6. Migration (QUY_TAC §10; service `migrate` chạy trong `deploy`).
7. `docker compose exec worker npm run codex:contract`.
8. Bật cờ theo thứ tự: `ENABLE_CODEX_CORE` → `ENABLE_AGENT_WRITES` → `MCP_SQL_READ_ENABLED`, mỗi lần `docker compose up -d api worker`.

Đổi phiên bản Codex: đổi `CODEX_VERSION`, `npm run deploy`, chạy lại `codex:contract` và POC-02/04.

## 9. Đường vào: HTTPS, SSE, `/mcp`

Reverse proxy (HTTPS, chứng chỉ, tên miền) là cái server đang dùng; dev tự cấu hình. API nghe trong container ở `8080`, publish `127.0.0.1:8080`.

| Đường | Ai gọi | Tới |
|---|---|---|
| `/api/v1/*` | PWA và màn quản lý trên Vercel | `127.0.0.1:8080` |
| `/mcp`, `/.well-known/oauth-protected-resource/mcp` | ChatGPT của Manager (máy chủ OpenAI) | API, theo `chatgpt-mcp-spec` |
| `/health` | Giám sát | API |

### 9.1. Những gì reverse proxy phải có

Tên chỉ thị theo Nginx để tra; dùng proxy khác thì tìm chỉ thị tương đương. Thiếu một dòng **Bắt buộc** thì tính năng ở cột "Hỏng gì" không chạy.

| # | Yêu cầu | Áp cho | Chỉ thị gợi ý | Hỏng gì nếu thiếu | Mức |
|---|---|---|---|---|---|
| N1 | HTTPS với chứng chỉ hợp lệ (không tự ký); chuyển HTTP sang HTTPS | mọi đường | `listen 443 ssl`, `ssl_certificate`, `return 301` | ChatGPT không thêm được kết nối `/mcp`; PWA (HTTPS) bị trình duyệt chặn gọi API HTTP | Bắt buộc |
| N2 | Chuyển tới `127.0.0.1:8080` | `/api/v1/*`, `/mcp`, `/.well-known/oauth-protected-resource/mcp`, `/health` | `proxy_pass http://127.0.0.1:8080` | Đường nào thiếu thì 404 | Bắt buộc |
| N3 | HTTP/1.1 tới API, giữ kết nối | mọi đường | `proxy_http_version 1.1`, `proxy_set_header Connection ""` | SSE và `/mcp` bị cắt hoặc không chảy | Bắt buộc |
| N4 | **Tắt bộ đệm** phản hồi | SSE `/api/v1/(me\|admin)/agent/runs/{id}/stream`, `/mcp` | `proxy_buffering off`, `proxy_cache off` | Chữ của AI đến một cục sau khi lượt xong | Bắt buộc (API đã gửi `X-Accel-Buffering: no`) |
| N5 | Thời gian chờ đọc **≥ 1 giờ** | SSE, `/mcp` | `proxy_read_timeout 1h`, `proxy_send_timeout 1h` | Luồng bị cắt sau 60 giây | Bắt buộc |
| N6 | **Không nén** SSE | SSE, `/mcp` | `gzip off` | Mất hiệu ứng chữ chảy | Bắt buộc |
| N7 | Giữ header `Authorization`, `Last-Event-ID`, `Idempotency-Key`, `Mcp-Session-Id`, `MCP-Protocol-Version` | mọi đường | không ghi đè các header này | Mất đăng nhập; SSE nối lại từ đầu; gửi trùng; ChatGPT lỗi phiên MCP | Bắt buộc |
| N8 | Truyền `WWW-Authenticate` nguyên vẹn, kể cả với 401 | `/mcp` | không dùng `proxy_intercept_errors on` | ChatGPT không tìm được trang OAuth | Bắt buộc |
| N9 | Ghi đè `X-Forwarded-For` bằng IP thật; gửi `X-Forwarded-Proto https`, `Host` | mọi đường | `proxy_set_header X-Forwarded-For $remote_addr` | Giới hạn tần suất, nhật ký sai IP | Bắt buộc |
| N10 | Không cache phản hồi API | mọi đường | không bật `proxy_cache` | Talent thấy dữ liệu cũ hoặc của người khác | Bắt buộc |
| N11 | Giới hạn thân request khoảng 1 MB | `/api/v1/*`, `/mcp` | `client_max_body_size 1m` | Chỉ để chặn request quá lớn | Nên có |
| N12 | Chờ đọc REST khoảng 120 giây | `/api/v1/*` trừ SSE | `proxy_read_timeout 120s` | REST không chờ lượt AI nên ít khi chạm | Nên có |
| N13 | HSTS, ẩn phiên bản | mọi đường | `Strict-Transport-Security`, `server_tokens off` | Không hỏng chức năng | Nên có |
| N14 | **Không** thêm CORS ở reverse proxy | mọi đường | không `add_header Access-Control-*` | Header CORS lặp, trình duyệt từ chối | Bắt buộc |

### 9.2. Phía API và FE

- API chỉ tin `X-Forwarded-For` khi request đến từ reverse proxy (theo cách BE đang làm).
- SSE có `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`, gửi `: ping` mỗi 15 giây ([API_VA_SU_KIEN.md §3](API_VA_SU_KIEN.md#3-sse)).
- Xác thực bằng header `Authorization` thì FE đọc SSE bằng `fetch` có luồng, không dùng `EventSource`; FE tự gửi lại `Last-Event-ID` khi nối lại.
- CORS: theo cấu hình đang có của BE.

### 9.3. Kiểm sau khi cấu hình

| Kiểm | Lệnh | Đạt khi | Ứng với |
|---|---|---|---|
| HTTPS | `curl -I http://<tên miền API>/health` | `301` sang `https://`; `https://…/health` trả `200` | N1, N2 |
| SSE chảy | `curl -N -H "Authorization: Bearer <token>" https://…/api/v1/me/agent/runs/<id>/stream` với một lượt thật | `event: delta` đến từng đoạn | N3, N4, N6 |
| SSE không bị cắt | Giữ lệnh trên mở khi không có lượt | `: ping` mỗi 15 giây; còn sau 5 phút | N5 |
| Nối lại | Gọi lại với `-H "Last-Event-ID: <id>"` | Chỉ nhận sự kiện sau id đó | N7 |
| `/mcp` chưa đăng nhập | `curl -i -X POST https://…/mcp` | `401` có `WWW-Authenticate: Bearer resource_metadata="…"` | N8 |
| IP thật | `-H "X-Forwarded-For: 1.2.3.4"` rồi xem log API | Log ghi IP thật | N9 |
| CORS | `curl -i -H "Origin: https://<tên miền Vercel>" https://…/api/v1/…` | Đúng một `Access-Control-Allow-Origin` | N14 |

## 10. Giờ, secret, sao lưu

| Việc | Cách làm | Vì sao |
|---|---|---|
| Đồng bộ giờ | `timedatectl` báo đồng bộ; lệch > 1 giây thì báo người | Mã phiên hết hạn 00:05, lease 60 giây. Giờ máy để UTC; code luôn đổi sang `Asia/Tokyo` |
| Secret | `.env` (api và worker dùng chung, như hiện tại; thêm `WORKER_INTERNAL_TOKEN`, `REDIS_PASSWORD`); `.env.worker` (chỉ worker: `SUPABASE_MCP_TOKEN`, `SUPABASE_PROJECT_REF`, `CODEX_BRIDGE_TOKEN`, `CODEX_LOCAL_MCP_TOKEN`); `.env.codex` (chỉ container Codex: `CODEX_BRIDGE_TOKEN`, `CODEX_LOCAL_MCP_TOKEN`). Quyền `0600` | API bị chiếm không lộ token đọc cả DB; container Codex không có secret nào khác |
| `auth.json` | **Không** sao lưu ra chỗ khác. Mất thì đăng nhập lại (§4) | Sao lưu là thêm một chỗ có thể lộ |
| Dữ liệu | Postgres và Storage do Supabase giữ. Redis mất thì chỉ mất mã phiên, luồng SSE đang mở, bộ đếm | Không cần sao lưu Redis |
| File thread | Không sao lưu. Mất thì dựng lại từ Postgres (KIEN_TRUC §2.2) | Postgres là nguồn thật |
| Cập nhật hệ điều hành | Không tự nâng Docker, Node, Codex (§0.2) | Nâng Codex phải chạy lại kiểm hợp đồng |

### 10.1. Token Supabase MCP

Personal access token của Supabase có quyền trên **mọi project mà tài khoản thấy** trong các tổ chức của nó; tham số `project_ref` chỉ chọn project cho máy chủ MCP, không giới hạn token. Vì vậy:

- Tạo một tài khoản Supabase riêng cho máy chủ, chỉ là thành viên của tổ chức chứa đúng project của môi trường đó.
- Nếu project dev và prod cùng một tổ chức, token để trên server thử **đọc được DB prod**: báo người, không dùng token đó.
- Đổi token mỗi 90 ngày; lộ thì thu hồi ngay trong Dashboard.
