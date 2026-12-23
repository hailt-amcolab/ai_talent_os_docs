// Replays chats through the real API. usage: node replay.mjs <outdir> <scenario>...   (runs in parallel)
import fs from 'node:fs'; import { randomUUID } from 'node:crypto';
const B = process.env.BASE ?? 'http://api:8080/api/v1', D = '/app/eval', P = '/app/photos/';
const pw = fs.readFileSync(D + '/pw', 'utf8').trim();
const talents = Object.fromEntries(JSON.parse(fs.readFileSync(D + '/talents.json', 'utf8')).map((t) => [t.name, t]));
const scen = JSON.parse(fs.readFileSync(D + '/scenarios.json', 'utf8'));
const [out, ...names] = process.argv.slice(2); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function run(name) {
  const sc = scen[name], t = talents[sc.talent ?? name]; const log = [];
  const save = () => fs.writeFileSync(`${out}/${name}.json`, JSON.stringify(log, null, 1));
  let login; for (let i = 0; i < 8; i++) { login = await (await fetch(B + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:13000' }, body: JSON.stringify({ email: t.email, password: pw, kind: 'talent' }) })).json(); if (login.error?.code !== 'RATE_LIMITED') break; await sleep(15000); }
  if (!login.session) { console.log(name, 'login', JSON.stringify(login)); return; }
  const H = { Authorization: 'Bearer ' + login.session.access_token, 'Content-Type': 'application/json', Origin: 'http://localhost:13000' };
  const api = async (m, p, body, extra = {}) => { const r = await fetch(B + p, { method: m, headers: { ...H, ...extra }, ...(body && { body: JSON.stringify(body) }) }); return { s: r.status, j: await r.json().catch(() => null) }; };
  const send = async (p, body) => { for (let i = 0; i < 20; i++) { const r = await api('POST', p, body, { 'Idempotency-Key': randomUUID() }); if (r.s !== 409 || r.j?.error?.code !== 'CHAT_BUSY') return r; await sleep(1500); } };
  const upload = async (f) => {
    const buf = fs.readFileSync(P + f + '.jpg');
    const u = (await api('POST', '/me/media/uploads', { purpose: 'post_material', files: [{ clientRef: f, mimeType: 'image/jpeg', sizeBytes: buf.length }] })).j.files[0];
    const put = await fetch(u.upload.url, { method: 'PUT', headers: u.upload.headers, body: buf });
    const c = await api('POST', `/me/media/uploads/${u.mediaId}/complete`, {});
    if (!put.ok || c.j?.state !== 'ready') console.log(name, 'upload', put.status, JSON.stringify(c));
    return u.mediaId;
  };
  let last;
  for (const turn of sc.turns) {
    const e = { turn }; log.push(e); let r; const t00 = Date.now();
    try {
      if (turn.photo) { const ids = []; for (const f of [turn.photo].flat()) ids.push(await upload(f)); e.uploadMs = Date.now() - t00; e.t0 = Date.now(); r = await send('/me/media/submissions', { mediaIds: ids }); }
      else if (turn.press) {
        const blocks = (last?.items ?? []).flatMap((m) => m.uiBlocks); e.t0 = Date.now();
        const card = blocks.find((b) => b.isActive !== false && (b.activeActions ?? []).includes(turn.press));
        const q = blocks.filter((b) => b.kind === 'quick_replies').flatMap((b) => b.items ?? []).find((i) => i.action === turn.press);
        if (!card && !q) { e.missing = turn.press; save(); continue; }
        const ref = card?.refId ?? q?.refId;
        r = turn.press === 'adopt' ? await api('POST', `/me/posts/${ref}/adopt`, {}) : await send('/me/agent/messages', { body: turn.words ?? turn.press, action: { type: turn.press, ...(ref && { refId: ref }) } });
      } else if (turn.theme) { const h = await api('GET', '/me/home'); const th = JSON.stringify(h.j).match(/"id":"([0-9a-f-]{36})","(?:position":\d,")?title":"([^"]+)"/g); const id = (th ?? [])[turn.theme - 1]?.match(/[0-9a-f-]{36}/)?.[0]; e.t0 = Date.now(); r = await send('/me/agent/messages', { action: { type: 'choose_theme', refId: id } }); }
      else { e.t0 = Date.now(); r = await send('/me/agent/messages', { body: turn.say }); }
      e.http = r.s; if (r.s >= 300) { e.err = r.j; save(); continue; }
      const runId = r.j.runId;
      if (runId) {
        const res = await fetch(`${B}/me/agent/runs/${runId}/stream`, { headers: H, signal: AbortSignal.timeout(120000) }); let buf = '';
        e.tools = [];
        outer: for await (const ch of res.body) { buf += Buffer.from(ch).toString(); let i; while ((i = buf.indexOf('\n\n')) >= 0) { const ev = buf.slice(0, i); buf = buf.slice(i + 2); const type = ev.match(/^event: ?(.*)$/m)?.[1]; const data = ev.match(/^data: ?(.*)$/m)?.[1];
          if (type === 'delta' && !e.firstMs) e.firstMs = Date.now() - e.t0; if (type === 'tool') e.tools.push(data); if (type === 'completed' || type === 'failed') { e.doneMs = Date.now() - e.t0; e.end = type; break outer; } } }
      }
      const h = await api('GET', '/me/agent/messages?limit=50'); last = h.j; let items = h.j.items; const li = items.findLastIndex((m) => m.sender === 'talent');
      e.replies = items.slice(li + 1).map((m) => ({ body: m.body, blocks: m.uiBlocks.map((b) => ({ kind: b.kind, refId: b.refId, active: b.activeActions, items: b.items?.map((x) => x.label ?? x), data: b.data ?? b.post ?? b.themes ?? undefined, raw: b })) }));
      last = { items: items.slice(li + 1) };
      e.oldDrafts = items.slice(0, li).flatMap((m) => m.uiBlocks.filter((b) => b.kind === 'draft').map((b) => ({ msg: m.id, b })));
    } catch (x) { e.exc = String(x); }
    save(); await sleep(400);
  }
  save(); console.log(name, 'done', log.length);
}
await Promise.all(names.map((n) => run(n).catch((x) => console.log(n, String(x)))));
