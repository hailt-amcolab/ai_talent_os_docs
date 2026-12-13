# AI Core v2 — Vận hành trên VPS

**Bản 1.0 · 13/12/2026.** Thuộc bộ [AI Core v2](README.md).

VPS chạy Linux có systemd, Docker Engine, Node.js (bản LTS theo repo BE), PM2, Redis, Nginx (dev tự cấu hình, §9), nftables. Kích thước máy: [KE_HOACH_POC_VA_TRIEN_KHAI.md §1.3.4](KE_HOACH_POC_VA_TRIEN_KHAI.md#134-máy-chủ). Các lệnh dưới đây là mẫu; giá trị đánh dấu **[POC-10]** chốt sau POC.

## 1. Image Codex

`deploy/codex/Dockerfile` trong repo BE:

```dockerfile
# Phiên bản ghim; đổi = chạy lại POC-02/04 và npm run codex:contract
FROM node:22-bookworm-slim
ARG CODEX_VERSION
RUN npm install -g @openai/codex@${CODEX_VERSION} \
 && npm cache clean --force \
 && rm -rf /usr/share/doc /usr/share/man /root/.npm
# Không có git, curl, mã nguồn dự án hay .env
ENV CODEX_HOME=/codex
ENTRYPOINT []
```

- Build: `docker build --build-arg CODEX_VERSION=<x.y.z> -t talentos/codex:<x.y.z> deploy/codex`. `CODEX_IMAGE=talentos/codex:<x.y.z>`.
- Gói npm và cách cài Codex CLI: kiểm lại ở POC (gói có thể là bản nhị phân; khi đó chép nhị phân vào image tối thiểu thay vì cài Node).

## 2. Proxy ra ngoài

Container `codex-egress` chạy Squid, nối cả mạng thường và `codex-net`, chỉ cho phép `CONNECT` tới tên miền OpenAI.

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

```bash
# mạng codex-net: tạo theo §3.1
docker run -d --name codex-egress --restart unless-stopped --network bridge \
  -v /etc/talentos/squid.conf:/etc/squid/squid.conf:ro ubuntu/squid:<ghim>
docker network connect --ip 172.30.0.2 codex-net codex-egress
```

Danh sách trên là ước tính: `chatgpt.com` cho lượt AI khi đăng nhập bằng tài khoản ChatGPT, `auth.openai.com` cho làm mới token, `api.openai.com` dự phòng. Tìm web của nhóm `news` chạy phía OpenAI nên không cần thêm tên miền. POC-10 chạy Codex qua proxy, đọc `access_log`: tên miền bị chặn mà làm hỏng lượt thì thêm vào; tên miền chỉ dùng cho đo đạc (telemetry) thì để bị chặn.

## 3. Tường lửa

Một bảng nftables riêng `inet talentos`, nạp sau Docker. **Không** dùng `flush ruleset`: lệnh đó xóa luật của Docker. Bảng `inet` áp cho cả IPv4 và IPv6. Gói bị `drop` ở bất kỳ bảng nào là bị bỏ, nên bảng riêng không làm yếu luật của Docker.

`/etc/nftables.d/talentos.nft`:

```
table inet talentos {
  set admin_ips { type ipv4_addr; flags interval; elements = { <IP của đội vận hành> } }

  chain input {
    type filter hook input priority filter; policy drop;
    iif "lo" accept
    ct state established,related accept
    ct state invalid drop
    meta l4proto { icmp, ipv6-icmp } limit rate 10/second accept
    tcp dport 22 ip saddr @admin_ips accept                     # SSH chỉ từ IP của đội
    tcp dport { 80, 443 } accept                                # Nginx (§9); 80 chỉ để cấp chứng chỉ và chuyển sang 443
    iifname "br-codexnet" ip saddr 172.30.0.0/24 tcp dport { 7101, 7102 } accept   # cổng MCP của worker
    iifname "br-codexnet" drop                                  # container Codex không gọi được gì khác trên máy chủ
  }
}
```

- Nạp: `nft -f /etc/nftables.d/talentos.nft` trong một unit systemd chạy `After=docker.service`.
- Không mở cổng nào khác: API (`127.0.0.1:8080`), cổng nội bộ của worker (`127.0.0.1:7103`), Redis (`127.0.0.1:6379`) chỉ nghe nội bộ.
- **Không** publish cổng container (`-p`, `ports:`). Docker tự thêm luật cho cổng publish và luật đó đi vòng qua tường lửa của máy. Kiểm sau mỗi lần triển khai: `docker ps --format '{{.Names}} {{.Ports}}'` không có cột cổng nào chứa `0.0.0.0` hay `::`.
- Đặt tên cầu nối cố định khi tạo mạng: `-o com.docker.network.bridge.name=br-codexnet` (§3.1).

### 3.1. Mạng `codex-net`: DNS, IPv6

```bash
docker network create --internal --subnet 172.30.0.0/24 --gateway 172.30.0.1 \
  -o com.docker.network.bridge.name=br-codexnet codex-net
```

- **Không bật IPv6** cho mạng này (không có `--ipv6`). Luật ở §3 dùng bảng `inet` nên IPv6 cũng bị chặn nếu ai đó bật.
- **Không cần DNS:** container gọi proxy và worker bằng IP (`HTTPS_PROXY=http://172.30.0.2:3128`, MCP ở `172.30.0.1`). Squid tự phân giải tên miền OpenAI. Chạy container với `--dns 192.0.2.1` (địa chỉ dành cho tài liệu, không có máy nào): DNS nội bộ của Docker vẫn trả tên container, nhưng câu hỏi tên ngoài bị chuyển tới địa chỉ chết. Mục đích: AI không gửi dữ liệu ra ngoài qua câu hỏi DNS.
- **[POC-10]** từ trong container: `getent hosts example.com` phải lỗi; gọi `172.30.0.1:7101` được; gọi `172.30.0.1:22`, `:6379`, `:8080` không được; gọi thẳng một IP ngoài không được.

### 3.2. Đường lui khi mạng `--internal` không gọi được máy chủ

Một số bản Docker không cho container trong mạng `--internal` tới địa chỉ cổng nối (`172.30.0.1`). Nếu POC-10 gặp trường hợp này:

1. Tạo `codex-net` **không** có `--internal` (giữ subnet, gateway, tên cầu nối).
2. Chặn mọi gói từ subnet đi ra ngoài trong chuỗi `DOCKER-USER` (Docker đi qua chuỗi này trước luật của nó):

   ```bash
   iptables -I DOCKER-USER 1 -s 172.30.0.0/24 ! -d 172.30.0.0/24 -j DROP
   ip6tables -I DOCKER-USER 1 -i br-codexnet -j DROP
   ```

   Gói tới proxy (`172.30.0.2`) đi trong cùng cầu nối nên không bị chặn. Gói tới worker (`172.30.0.1`) đi qua chuỗi `input` của §3, nên chỉ vào được cổng 7101 và 7102. Proxy ra Internet bằng card mạng ở mạng `bridge` thường, không bị luật này chặn.
3. Đưa hai lệnh vào unit systemd của §3 (Docker không giữ luật `DOCKER-USER` qua lần khởi động lại máy).
4. Chạy lại các phép thử của §3.1.

## 4. Đăng nhập ChatGPT

Codex lưu đăng nhập trong `CODEX_HOME/auth.json`. Đăng nhập một lần cho mỗi `CODEX_HOME`, bằng cách đăng nhập không cần trình duyệt trên máy chủ (mã thiết bị) **[POC-05]**:

```bash
sudo -u talentos-worker docker run -it --rm \
  --user "$(id -u talentos-worker):$(id -g talentos-worker)" \
  --network codex-net --dns 192.0.2.1 -e HTTPS_PROXY=http://172.30.0.2:3128 \
  -e CODEX_HOME=/codex -v /var/lib/talentos/codex/talent:/codex:rw \
  "$CODEX_IMAGE" codex login --device-auth
```

- Người của khách (chủ tài khoản) nhập mã trên trình duyệt của họ. AMCOLAB không giữ mật khẩu ChatGPT.
- Lặp cho `manager`, `task`, `news`, hoặc chép `auth.json` sang các thư mục kia nếu POC-05 cho thấy dùng chung được. Quyền file `0600`.
- Sau khi đăng nhập lại (đổi tài khoản, lỗi đăng nhập, bộ lọc bí mật bắt được `auth.json`): `redis-cli DEL aic:auth:failed`, rồi `pm2 restart talentos-worker`.
- Sau khi lộ `auth.json`: đăng xuất mọi phiên trong cài đặt tài khoản ChatGPT, rồi đăng nhập lại như trên.

## 5. Worker và PM2

- User hệ thống `talentos-worker`, thuộc nhóm `docker`. Không đăng nhập shell được (`/usr/sbin/nologin`). Quyền nhóm `docker` gần bằng root; chấp nhận vì worker vốn giữ mọi secret của hệ thống. Không mount `/var/run/docker.sock` vào container nào.
- `ecosystem.config.cjs`:

```js
module.exports = { apps: [
  { name: 'talentos-api', script: 'dist/server.js', instances: 1, user: 'talentos-api', env: { NODE_ENV: 'production' } },
  { name: 'talentos-worker', script: 'dist/ai-codex/worker-main.js', instances: 1,
    kill_timeout: 70000,                     // đợi lượt đang chạy xong (RUNTIME §2)
    user: 'talentos-worker', env: { NODE_ENV: 'production' } },
] }
```

- Worker nhận `SIGTERM`: ngừng lấy job, đợi lượt đang chạy tối đa 60 giây, `docker stop` các container, thoát.
- Worker khởi động: dọn container cũ tên `codex-*` còn sót (`docker rm -f`), sinh `config.toml`, chạy engine.
- Chỉ **một** worker (người dùng chốt 13/12/2026; RUNTIME §2).

## 6. Redis

`redis.conf`: `appendonly yes`, `appendfsync everysec`, `maxmemory-policy noeviction`, `bind 127.0.0.1`, `requirepass` (đọc từ `REDIS_URL`). Không mở ra ngoài VPS; container Codex không tới được Redis (mạng `--internal`).

## 7. Giám sát

| Đo | Ngưỡng cảnh báo | Cách |
|---|---|---|
| Hạn mức còn lại | ≤ 20%, = 0 | `aic:quota:last`, thông báo Manager (API §5) |
| `ai_runs` `failed` theo `error_code` | > 5% trong 15 phút | truy vấn định kỳ của worker, email vận hành |
| Thời gian chữ đầu tiên p95 | > 5 giây trong 15 phút | worker đo từ `startTurn` tới `delta` đầu, ghi log |
| Hàng `agent-interactive` chờ | > 30 job hoặc job cũ nhất > 60 giây | BullMQ |
| Tiến trình Codex khởi động lại | > 3 lần/giờ | process-pool |
| RAM mỗi container | > 80% `--memory` | `docker stats` mỗi phút |
| Supabase MCP 429 | > 0 trong 5 phút | sql-read |
| `SECRET_IN_OUTPUT`, `CODEX_AUTH_FAILED` | bất kỳ | email vận hành ngay |

Log dạng JSON một dòng, có `runId`, `conversationId`, `procId`, `requestId`. **Không** ghi nội dung tin nhắn, câu SQL đầy đủ (đã có ở `db_read_logs`), mã phiên hay token vào log.

## 8. Triển khai và đổi phiên bản

Lần đầu dựng VPS, theo thứ tự: §10 (giờ, SSH, secret, log) → §3 (tường lửa) → §3.1 (mạng `codex-net`) → §2 (proxy) → §1 (image) → §6 (Redis) → Nginx (dev, theo yêu cầu ở §9) → §4 (đăng nhập ChatGPT) → §5 (PM2) → các bước dưới.

1. Migration (theo QUY_TAC §10).
2. Build image Codex mới nếu đổi phiên bản; chạy `npm run codex:contract` trên VPS thử.
3. `pm2 reload talentos-api`; `pm2 restart talentos-worker` (worker đợi lượt đang chạy).
4. Bật cờ theo thứ tự: `ENABLE_CODEX_CORE` → `ENABLE_AGENT_WRITES` → `MCP_SQL_READ_ENABLED` (ChatGPT của Manager đọc DB, người dùng chốt 13/12/2026).

## 9. Đường vào: HTTPS, SSE, `/mcp`

Nginx trên VPS (HTTPS, chứng chỉ, tên miền) do dev tự cấu hình. Mục này chỉ nêu những gì AI Core cần từ nó.

| Đường | Ai gọi | Tới |
|---|---|---|
| `/api/v1/*` | PWA và màn quản lý trên Vercel | API `127.0.0.1:8080` (`API_LISTEN`) |
| `/mcp`, `/.well-known/oauth-protected-resource/mcp` | ChatGPT của Manager (máy chủ OpenAI) | API, theo `chatgpt-mcp-spec` |
| `/health` | Giám sát | API |

### 9.1. Những gì Nginx phải có để AI Core chạy

Dev tự chọn cách viết. Cột "Chỉ thị gợi ý" là tên chỉ thị của Nginx để tra, không phải cấu hình bắt buộc. Thiếu một dòng ở mức **Bắt buộc** thì tính năng ở cột "Hỏng gì" không chạy.

| # | Yêu cầu | Áp cho | Chỉ thị gợi ý | Hỏng gì nếu thiếu | Mức |
|---|---|---|---|---|---|
| N1 | HTTPS với chứng chỉ hợp lệ (không tự ký); chuyển HTTP sang HTTPS | mọi đường | `listen 443 ssl`, `ssl_certificate`, `return 301` | ChatGPT không thêm được kết nối `/mcp`; PWA trên Vercel (HTTPS) bị trình duyệt chặn gọi API HTTP | Bắt buộc |
| N2 | Chuyển tới API `127.0.0.1:8080` | `/api/v1/*`, `/mcp`, `/.well-known/oauth-protected-resource/mcp`, `/health` | `proxy_pass http://127.0.0.1:8080` | Đường nào thiếu thì trả 404 từ Nginx | Bắt buộc |
| N3 | Dùng HTTP/1.1 tới API, giữ kết nối | mọi đường tới API | `proxy_http_version 1.1`, `proxy_set_header Connection ""` | Luồng SSE và `/mcp` bị cắt hoặc không chảy | Bắt buộc |
| N4 | **Tắt bộ đệm** phản hồi | SSE `/api/v1/(me\|admin)/agent/runs/{id}/stream`, `/mcp` | `proxy_buffering off`, `proxy_cache off` | Chữ của AI không hiện dần mà đến một cục sau khi lượt xong; thẻ xác nhận đến chậm | Bắt buộc (API đã gửi `X-Accel-Buffering: no` làm lớp đỡ thứ hai) |
| N5 | Thời gian chờ đọc **≥ 1 giờ** | SSE, `/mcp` | `proxy_read_timeout 1h`, `proxy_send_timeout 1h` | Mặc định 60 giây: luồng bị cắt giữa lượt dài, FE phải nối lại liên tục | Bắt buộc |
| N6 | **Không nén** phản hồi SSE | SSE, `/mcp` | `gzip off` (hoặc không đưa `text/event-stream` vào `gzip_types`) | Nén gom dữ liệu lại, mất hiệu ứng chữ chảy | Bắt buộc |
| N7 | Giữ nguyên header `Authorization`, `Last-Event-ID`, `Mcp-Session-Id`, `MCP-Protocol-Version` (mặc định Nginx đã chuyển; không được xóa) | mọi đường | không dùng `proxy_set_header` ghi đè các header này | Mất đăng nhập; SSE nối lại từ đầu; ChatGPT báo lỗi phiên MCP | Bắt buộc |
| N8 | Truyền `WWW-Authenticate` từ API ra ngoài nguyên vẹn, kể cả với 401 | `/mcp` | mặc định; không dùng `proxy_intercept_errors on` cho `/mcp` | ChatGPT không tìm được trang OAuth, không kết nối được | Bắt buộc |
| N9 | Ghi đè `X-Forwarded-For` bằng IP thật của client (không nối thêm giá trị client gửi); gửi `X-Forwarded-Proto https`, `Host` | mọi đường | `proxy_set_header X-Forwarded-For $remote_addr` | Giới hạn tần suất và nhật ký ghi sai IP; client giả được IP | Bắt buộc |
| N10 | Không cache phản hồi API | mọi đường tới API | không bật `proxy_cache` | Talent thấy dữ liệu của lần trước, hoặc của người khác | Bắt buộc |
| N11 | Giới hạn thân request khoảng 1 MB | `/api/v1/*`, `/mcp` | `client_max_body_size 1m` | Không hỏng chức năng (ảnh và video đi thẳng lên Supabase Storage); chỉ để chặn request quá lớn | Nên có |
| N12 | Thời gian chờ đọc REST khoảng 120 giây | `/api/v1/*` trừ SSE | `proxy_read_timeout 120s` | REST không chờ lượt AI nên ít khi chạm; để mặc định 60 giây cũng chạy | Nên có |
| N13 | HSTS, ẩn phiên bản Nginx | mọi đường | `add_header Strict-Transport-Security …`, `server_tokens off` | Không hỏng chức năng | Nên có |
| N14 | **Không** cấu hình CORS ở Nginx | mọi đường | không thêm `add_header Access-Control-*` | Header CORS bị lặp (Nginx và API cùng thêm), trình duyệt từ chối | Bắt buộc |

Không cần: WebSocket (`Upgrade`), sticky session (một API), mở cổng cho worker hay Codex (chỉ nội bộ, §3).

### 9.2. Phía API và FE
- API nghe `127.0.0.1:8080`, chỉ tin `X-Forwarded-For` khi request đến từ `127.0.0.1`.
- Phản hồi SSE có `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no` (Nginx tắt bộ đệm cho đúng phản hồi này kể cả khi cấu hình quên), và gửi `: ping` mỗi 15 giây ([API_VA_SU_KIEN.md §3](API_VA_SU_KIEN.md#3-sse)).
- Nếu xác thực bằng header `Authorization`, FE đọc SSE bằng `fetch` có luồng (đọc `response.body`), không dùng `EventSource` vì `EventSource` không gửi được header. FE tự gửi lại `Last-Event-ID` khi nối lại.
- CORS: `CORS_ORIGINS` chỉ gồm tên miền của PWA và màn quản lý trên Vercel, không dùng ký tự đại diện. `/mcp` và `/.well-known/*` không cần CORS.
### 9.3. Kiểm sau khi dev cấu hình xong

| Kiểm | Lệnh | Đạt khi | Ứng với |
|---|---|---|---|
| HTTPS, chuyển hướng | `curl -I http://<tên miền API>/health` | `301` sang `https://`; `curl https://…/health` trả `200` | N1, N2 |
| SSE chảy từng đoạn | `curl -N -H "Authorization: Bearer <token>" https://…/api/v1/me/agent/runs/<id>/stream` với một lượt thật | `event: delta` đến từng đoạn trong lúc AI viết, không dồn cục ở cuối | N3, N4, N6 |
| SSE không bị cắt | Giữ lệnh trên mở khi không có lượt | Thấy `: ping` mỗi 15 giây; luồng còn sau 5 phút | N5 |
| Nối lại | Gọi lại với `-H "Last-Event-ID: <id vừa nhận>"` | Chỉ nhận sự kiện sau id đó | N7 |
| `/mcp` chưa đăng nhập | `curl -i -X POST https://…/mcp` | `401` có header `WWW-Authenticate: Bearer resource_metadata="…"` | N8 |
| IP thật | Gọi với `-H "X-Forwarded-For: 1.2.3.4"` rồi xem log API | Log ghi IP thật của máy gọi, không phải `1.2.3.4` | N9 |
| CORS | `curl -i -H "Origin: https://<tên miền Vercel>" https://…/api/v1/…` | Đúng một header `Access-Control-Allow-Origin` | N14 |
| ChatGPT | Thêm kết nối `/mcp` trong ChatGPT theo `chatgpt-mcp-spec` | Kết nối xong, gọi được `talent_search` | N1, N7, N8 |

## 10. Giờ, log, secret, sao lưu, SSH

| Việc | Cách làm | Vì sao |
|---|---|---|
| Đồng bộ giờ | `systemd-timesyncd` hoặc `chrony` bật; giám sát lệch > 1 giây | Mã phiên hết hạn 00:05, lease 60 giây, lịch 06:30. Giờ máy để UTC; code luôn đổi sang `Asia/Tokyo` |
| Log PM2 | `pm2 install pm2-logrotate`; `max_size 50M`, `retain 10`, nén | Không đầy đĩa |
| Log Docker | `/etc/docker/daemon.json`: `{ "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "3" } }` | Squid ghi log ra stdout, nên log đi theo Docker |
| Secret | Hai file riêng: `/etc/talentos/api.env` (chủ `talentos-api`) và `/etc/talentos/worker.env` (chủ `talentos-worker`), quyền `0600`. `SUPABASE_MCP_TOKEN` chỉ ở file của worker. Không để `.env` trong thư mục mã | Lộ API không lộ token đọc cả DB |
| `auth.json` của Codex | **Không** sao lưu ra chỗ khác. Mất file thì đăng nhập lại như §4 (cần chủ tài khoản ChatGPT nhập mã) | Sao lưu là thêm một chỗ có thể lộ |
| Sao lưu cấu hình | `/etc/nftables.d/`, `ecosystem.config.cjs` vào kho cấu hình riêng (không có file `.env`) | Dựng lại VPS nhanh |
| Dữ liệu | Postgres và Storage do Supabase giữ. Redis mất thì chỉ mất mã phiên, luồng SSE đang mở, bộ đếm: mã phiên cấp lại ở lượt sau | Không cần sao lưu Redis |
| File thread | Không sao lưu. Mất thì dựng lại thread từ Postgres (KIEN_TRUC §2.2) | Postgres là nguồn thật |
| SSH | Chỉ khóa, không mật khẩu; `PermitRootLogin no`; chỉ từ `admin_ips` (§3) | |
| Cập nhật bảo mật | `unattended-upgrades` cho gói bảo mật của hệ điều hành; **không** tự nâng Docker, Node, Codex (nâng theo §8) | Nâng Codex phải chạy lại kiểm hợp đồng |
