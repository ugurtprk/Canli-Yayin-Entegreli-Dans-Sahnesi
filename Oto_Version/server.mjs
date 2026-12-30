import { json, body, parse, sendFile } from './http.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import {
  DEFAULTS,
  sanitizeConfig,
  initialState,
  applyGift,
  fromBridge,
  tick,
  publicState,
  trackEnded,
  pause,
  resume,
  mayor,
  editStage,
  shiftClocks,
} from './engine.mjs';
const ROOT = path.dirname(fileURLToPath(import.meta.url)),
  DATA = process.env.KASABA_DATA || path.join(ROOT, 'data'),
  PUB = path.join(ROOT, 'public'),
  MEDIA = path.join(DATA, 'media');
fs.mkdirSync(MEDIA, { recursive: true });
const port = Number(process.env.PORT) || 8765;
const file = (n) => path.join(DATA, n);
function read(n, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file(n), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT')
      throw new Error('Veri dosyası okunamadı: ' + file(n), { cause: error });
    return fallback;
  }
}
function write(n, obj) {
  const t = file(n + '.tmp');
  fs.writeFileSync(t, JSON.stringify(obj));
  fs.renameSync(t, file(n));
}
let config = sanitizeConfig(read('config.json', DEFAULTS));
let state = read('session.json', initialState());
if (!Array.isArray(state.active) || !state.scores || !state.seen || !state.id)
  state = initialState();
if (!state.paused && state.savedAt) {
  const delta = Math.max(0, Date.now() - state.savedAt);
  shiftClocks(state, delta);
}
let history = read('history.json', []);
let bridge = { status: 'bekleniyor', lastEvent: null, lastError: null };
let socket = null,
  retry = null,
  waitMs = 1000;
let clients = new Set();
let seenErrors = 0;
function save() {
  state.savedAt = Date.now();
  write('session.json', state);
}
function append(row) {
  fs.appendFileSync(file('gifts.jsonl'), JSON.stringify(row) + '\n');
}
function emit() {
  const p = JSON.stringify(publicState(state, config));
  for (const res of clients) {
    if (res.destroyed || res.writableEnded) {
      clients.delete(res);
      continue;
    }
    if (res.writableLength > 500000) {
      res.destroy();
      clients.delete(res);
      continue;
    }
    res.write(`data: ${p}\n\n`);
  }
}
function record(e) {
  const result = applyGift(state, config, e);
  if (result.accepted) {
    save();
    append(result.row);
    emit();
  }
  return result;
}
function disconnect() {
  clearTimeout(retry);
  retry = null;
  const old = socket;
  socket = null;
  try {
    old?.close();
  } catch {}
}
function reconnect() {
  if (retry || !config.enabled || state.mode !== 'live') return;
  retry = setTimeout(() => {
    retry = null;
    connect();
  }, waitMs);
  waitMs = Math.min(30000, waitMs * 2);
}
function connect() {
  if (!config.enabled || state.mode !== 'live' || socket) {
    if (!config.enabled || state.mode !== 'live') bridge.status = 'kapalı';
    return;
  }
  try {
    const ws = new WebSocket(config.bridge);
    socket = ws;
    bridge.status = 'bağlanıyor';
    ws.addEventListener('open', () => {
      if (socket !== ws) return;
      bridge.status = 'yerel bağlantı açık';
      bridge.lastError = null;
      waitMs = 1000;
    });
    ws.addEventListener('message', async (ev) => {
      if (socket !== ws || state.mode !== 'live') return;
      try {
        const raw = typeof ev.data === 'string' ? ev.data : await ev.data.text();
        const d = JSON.parse(raw);
        if (d.event === 'gift') {
          bridge.lastEvent = Date.now();
          const e = fromBridge(d);
          if (e) record(e);
        }
      } catch (err) {
        bridge.lastError = String(err.message).slice(0, 160);
      }
    });
    ws.addEventListener('error', () => {
      if (socket === ws) {
        bridge.status = 'bağlantı hatası';
        bridge.lastError = 'Yerel WebSocket kaynağı açık mı? Adres ve portu kontrol edin.';
      }
    });
    ws.addEventListener('close', () => {
      if (socket !== ws) return;
      socket = null;
      bridge.status = 'bağlantı yok';
      reconnect();
    });
  } catch (err) {
    socket = null;
    bridge.status = 'hata';
    bridge.lastError = String(err.message);
    reconnect();
  }
}
function archive(old) {
  if (old && (old.log.length || old.active.length || Object.keys(old.scores).length)) {
    history.unshift({
      id: old.id,
      startedAt: old.startedAt,
      endedAt: Date.now(),
      mode: old.mode,
      mayor: mayor(old),
      giftCount: old.log.length,
    });
    history = history.slice(0, 1000);
    write('history.json', history);
  }
}
function session(mode) {
  if (mode === 'test' && state.mode === 'live') {
    pause(state);
    write('live-suspended.json', state);
  } else archive(state);
  if (mode === 'live' && fs.existsSync(file('live-suspended.json'))) {
    archive(read('live-suspended.json', null));
    fs.unlinkSync(file('live-suspended.json'));
  }
  disconnect();
  state = initialState();
  state.mode = mode;
  tick(state, config);
  save();
  emit();
  connect();
}
function restoreLive() {
  if (state.mode !== 'test') return false;
  const old = read('live-suspended.json', null);
  if (!old) return false;
  archive(state);
  disconnect();
  state = old;
  fs.unlinkSync(file('live-suspended.json'));
  resume(state);
  save();
  emit();
  connect();
  return true;
}
function localOrigin(req) {
  if (!req.headers.origin) return true;
  try {
    const u = new URL(req.headers.origin);
    return (
      ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname) && Number(u.port || 80) === port
    );
  } catch {
    return false;
  }
}
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (!['127.0.0.1:' + port, 'localhost:' + port, '[::1]:' + port].includes(req.headers.host))
      return json(res, { error: 'Yerel adres gerekli' }, 403);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (req.method === 'POST' && !localOrigin(req))
      return json(res, { error: 'Yalnızca yerel erişim' }, 403);
    if (u.pathname === '/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      clients.add(res);
      res.write(`data: ${JSON.stringify(publicState(state, config))}\n\n`);
      req.on('close', () => clients.delete(res));
      return;
    }
    if (u.pathname === '/api/state') return json(res, publicState(state, config));
    if (u.pathname === '/api/admin')
      return json(res, {
        config,
        state: publicState(state, config),
        bridge,
        logs: state.log,
        history,
        hasSuspended: fs.existsSync(file('live-suspended.json')),
        fullQueue: state.queue,
        ranking: Object.values(state.scores)
          .sort((a, b) => b.coins - a.coins || a.reached - b.reached)
          .slice(0, 100),
      });
    if (u.pathname === '/api/history' && req.method === 'GET') {
      if (!fs.existsSync(file('gifts.jsonl'))) return json(res, { rows: [] });
      res.setHeader('Content-Disposition', 'attachment; filename="hediye-gecmisi.jsonl"');
      return sendFile(req, res, file('gifts.jsonl'));
    }
    if (req.method === 'POST') {
      if (u.pathname === '/api/stage') {
        const request = await parse(req);
        try {
          editStage(state, request);
        } catch (err) {
          return json(res, { error: err.message }, 409);
        }
        save();
        emit();
        return json(res, { ok: true });
      }
      if (u.pathname === '/api/config') {
        const x = await parse(req);
        const old = config;
        config = sanitizeConfig(x);
        write('config.json', config);
        if (process.platform === 'win32') process.title = config.programName;
        // İlk ses yüklenince sessiz animasyonun bitmesini bekleme.
        const current = config.gifts.find((g) => g.key === state.track?.key);
        if (!state.paused && !current?.audio && config.gifts.some((g) => g.audio)) {
          state.track = null;
          tick(state, config);
        }
        if (old.bridge !== config.bridge || old.enabled !== config.enabled) {
          disconnect();
          connect();
        }
        save();
        emit();
        return json(res, { ok: true, config });
      }
      if (u.pathname === '/api/session') {
        const x = await parse(req);
        if (x.action === 'new-live') session('live');
        else if (x.action === 'new-test') session('test');
        else if (x.action === 'restore-live') {
          if (!restoreLive()) return json(res, { error: 'Korunan gerçek yayın oturumu yok.' }, 409);
        } else if (x.action === 'pause') {
          pause(state);
          save();
          emit();
        } else if (x.action === 'resume') {
          resume(state);
          save();
          emit();
          connect();
        } else return json(res, { error: 'Geçersiz seçenek' }, 400);
        return json(res, { ok: true });
      }
      if (u.pathname === '/api/test') {
        if (state.mode !== 'test')
          return json(res, { error: 'Önce ayrı test yayını başlatın.' }, 409);
        const x = await parse(req);
        const custom = x.key === 'other';
        const g = custom
          ? { key: 'other', name: 'Listede olmayan hediye', giftId: '' }
          : config.gifts.find((g) => g.key === x.key);
        const count = custom ? 1 : Number(x.count ?? 1);
        const amount = custom ? Number(x.coins) : g?.testPrice;
        if (
          !Number.isSafeInteger(count) ||
          count < 1 ||
          count > 100000 ||
          !Number.isSafeInteger(amount) ||
          amount < 1 ||
          amount > 1000000
        )
          return json(res, { error: 'Adet veya puan geçersiz. Pozitif tam sayı kullan.' }, 400);
        if (!g) return json(res, { error: 'Hediye yok' }, 400);
        const name = String(x.name || 'deneme')
          .trim()
          .slice(0, 128);
        const result = record({
          eventId: randomUUID(),
          userId: 'test:' + name.toLowerCase(),
          name,
          giftName: g.name,
          giftId: g.giftId,
          giftKey: g.key,
          count,
          coins: amount * count,
          source: 'test',
        });
        return json(res, result);
      }
      if (u.pathname === '/api/track-ended') {
        const x = await parse(req);
        if (trackEnded(state, config, Number(x.serial))) {
          save();
          emit();
        }
        return json(res, { ok: true });
      }
      if (u.pathname === '/api/upload') {
        const ext = path.extname(u.searchParams.get('name') || '').toLowerCase();
        if (
          ![
            '.mp3',
            '.wav',
            '.ogg',
            '.m4a',
            '.aac',
            '.flac',
            '.png',
            '.webp',
            '.jpg',
            '.jpeg',
          ].includes(ext)
        )
          return json(res, { error: 'Desteklenmeyen dosya türü' }, 400);
        const b = await body(req, 80 * 1024 * 1024);
        if (!b.length) return json(res, { error: 'Boş dosya' }, 400);
        const name = randomUUID() + ext;
        fs.writeFileSync(path.join(MEDIA, name), b);
        return json(res, { ok: true, url: '/media/' + name });
      }
      return json(res, { error: 'Bilinmeyen işlem' }, 404);
    }
    if (u.pathname.startsWith('/media/')) {
      const name = u.pathname.slice(7);
      if (!/^[\w.-]+$/.test(name) || name.includes('..'))
        return json(res, { error: 'Geçersiz yol' }, 400);
      return sendFile(req, res, path.join(MEDIA, name));
    }
    if (/^\/icons\/([1-9]|1[0-4])\.svg$/.test(u.pathname))
      return sendFile(req, res, path.join(PUB, u.pathname));
    const routes = {
      '/': 'admin.html',
      '/admin': 'admin.html',
      '/live': 'live.html',
      '/live.css': 'live.css',
      '/live.js': 'live.js',
      '/danslar.js': 'danslar.js',
      '/scene.js': 'scene.js',
      '/admin.css': 'admin.css',
      '/admin.js': 'admin.js',
    };
    if (routes[u.pathname]) return sendFile(req, res, path.join(PUB, routes[u.pathname]));
    return json(res, { error: 'Bulunamadı' }, 404);
  } catch (err) {
    if (!res.headersSent) json(res, { error: String(err.message) }, 400);
    else res.end();
  }
});
setInterval(() => {
  try {
    if (tick(state, config)) {
      save();
      emit();
    } else if (clients.size) emit();
    seenErrors = 0;
  } catch (err) {
    if (++seenErrors === 1) console.error('Motor:', err);
  }
}, 1000);
setInterval(() => {
  try {
    save();
  } catch (e) {
    console.error('Kayıt hatası:', e.message);
  }
}, 5000);
function shutdown() {
  try {
    save();
  } catch {}
  disconnect();
  for (const c of clients) c.end();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
if (process.platform === 'win32') process.title = config.programName;
server.listen(port, '127.0.0.1', () => {
  tick(state, config);
  save();
  connect();
  console.log(
    `${config.programName} hazır: http://127.0.0.1:${port}/admin\nOBS: http://127.0.0.1:${port}/live`,
  );
});
