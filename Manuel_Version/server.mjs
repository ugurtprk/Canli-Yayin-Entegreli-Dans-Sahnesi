import { danslar } from './public/danslar.js';
import { json, body, parse, sendFile } from './http.mjs';
import { reference } from './music.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { MAX, manage, expire, fresh } from './engine.mjs';
const ROOT = path.dirname(fileURLToPath(import.meta.url)),
  DATA = process.env.KASABA_DATA || path.join(ROOT, 'data'),
  PUB = path.join(ROOT, 'public'),
  MEDIA = path.join(DATA, 'media');
fs.mkdirSync(MEDIA, { recursive: true });
const port = Number(process.env.PORT) || 8766;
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
const clients = new Set();

function media(url) {
  return typeof url === 'string' &&
    /^\/media\/[\w.-]+$/.test(url) &&
    !url.includes('..') &&
    fs.existsSync(path.join(MEDIA, path.basename(url)))
    ? url
    : '';
}
const dances = danslar.map(([id]) => id);
const defaults = [0, 0, 0, 1, 2, 0, 2, 0, 0].map((i) => dances[i]);
const config = read('manual-settings.json', null) ?? {
  volume: 65,
  tracks: Array.from({ length: 9 }, (_, i) => ({
    title: 'Parça ' + (i + 1),
    reference: '',
    audio: '',
    duration: 180,
    bpm: 112,
    dance: defaults[i],
  })),
};
function settings(input) {
  const text = (value, fallback, limit) =>
    typeof value === 'string'
      ? Array.from(value.trim()).slice(0, limit).join('') || fallback
      : fallback;
  return {
    obsText: text(input.obsText, '', 250),
    programName: text(input.programName, 'Program İsmi Belirle', 32),
    leaderName: text(input.leaderName, 'Hediye 1', 20),
    showName: text(input.showName, 'Hediye 2', 20),
    quality: input.quality === 'low' ? 'low' : 'high',
  };
}
config.settings = settings(config.settings ?? {});
process.title = config.settings.programName;
const defaultIcon = (i) => '/icons/' + i + '.svg';
const iconPattern = /^\/media\/gift-[12]-[a-f0-9-]{36}\.png$/;
config.icons ??= {};
for (const i of [1, 2]) {
  const src = media(config.icons[i]);
  config.icons[i] = iconPattern.test(src) ? src : defaultIcon(i);
}

function saveSettings(input) {
  const next = settings(input);
  const icons = { ...config.icons };
  const files = [];
  for (const i of [1, 2]) {
    const image = input.images?.[i];
    if (image === undefined) continue;
    icons[i] = defaultIcon(i);
    if (image === null) continue;
    const bytes = Buffer.from(String(image).split('data:image/png;base64,')[1] || '', 'base64');
    if (
      bytes.length < 45 ||
      bytes.length > 85000 ||
      bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
      bytes.readUInt32BE(16) !== 128 ||
      bytes.readUInt32BE(20) !== 128
    )
      throw Error('Geçersiz görsel.');
    const name = 'gift-' + i + '-' + randomUUID() + '.png';
    files.push([path.join(MEDIA, name), bytes]);
    icons[i] = '/media/' + name;
  }
  try {
    for (const [file, bytes] of files) fs.writeFileSync(file, bytes);
    write('manual-settings.json', { ...config, settings: next, icons });
  } catch (error) {
    for (const [file] of files) fs.rmSync(file, { force: true });
    throw error;
  }
  const previous = config.icons;
  Object.assign(config, { settings: next, icons });
  for (const old of Object.values(previous)) {
    if (iconPattern.test(old) && !Object.values(icons).includes(old))
      fs.rm(path.join(MEDIA, path.basename(old)), { force: true }, (err) => {
        if (err) console.warn(err.message);
      });
  }
  process.title = next.programName;
}
for (const [i, song] of config.tracks.entries()) {
  song.audio = media(song.audio);
  if (!dances.includes(song.dance)) song.dance = defaults[i] ?? dances[0];
}
let state = read('manual-session.json', fresh());
state.queue ??= [];
let persisted = JSON.stringify(state);
function persist() {
  const snapshot = JSON.stringify(state);
  if (snapshot !== persisted) {
    write('manual-session.json', state);
    persisted = snapshot;
  }
}
let track = null,
  serial = Date.now(),
  index = -1;
function advance() {
  track = null;
  for (let i = 0; i < config.tracks.length; i++) {
    index = (index + 1) % config.tracks.length;
    const song = config.tracks[index];
    if (media(song.audio)) {
      track = {
        title: song.title,
        bpm: song.bpm,
        dance: song.dance,
        duration: song.duration,
        audio: song.audio,
        serial: ++serial,
        startAt: Date.now(),
      };
      break;
    }
  }
}
function sync() {
  const now = Date.now();
  expire(state, now);
  persist();
  if (track && now >= track.startAt + track.duration * 1000) advance();
  return {
    ...state,
    icons: config.icons,
    settings: config.settings,
    now,
    track,
    volume: config.volume,
    max: MAX,
  };
}
function emit() {
  const msg = 'data: ' + JSON.stringify(sync()) + '\n\n';
  for (const c of clients) if (!c.destroyed && c.writableLength < 500000) c.write(msg);
}
advance();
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
      res.write(`data: ${JSON.stringify(sync())}\n\n`);
      req.on('close', () => clients.delete(res));
      return;
    }
    if (req.method === 'GET' && u.pathname === '/api/state') return json(res, sync());
    if (req.method === 'GET' && u.pathname === '/api/admin')
      return json(res, { state: sync(), config });
    if (req.method === 'POST') {
      if (u.pathname === '/api/settings') {
        saveSettings(await parse(req));
        emit();
        return json(res, sync());
      }
      if (u.pathname === '/api/stage') {
        const x = await parse(req);
        sync();
        manage(state, x);
        persist();
        emit();
        return json(res, sync());
      }
      if (u.pathname === '/api/music') {
        const { slot, title, reference: link, bpm, dance } = await parse(req);
        if (
          !Number.isInteger(slot) ||
          !config.tracks[slot] ||
          typeof title !== 'string' ||
          !title.trim() ||
          title.length > 90 ||
          !Number.isInteger(bpm) ||
          bpm < 40 ||
          bpm > 240 ||
          !dances.includes(dance)
        )
          throw Error('Parça adını, dansı ve tempoyu kontrol edin.');
        const info = { title: title.trim(), reference: reference(link), bpm, dance };
        Object.assign(config.tracks[slot], info);
        if (track && index === slot) Object.assign(track, { title: info.title, dance, bpm });
        write('manual-settings.json', config);
        emit();
        return json(res, { ok: true });
      }
      if (u.pathname === '/api/volume') {
        const { volume } = await parse(req);
        if (!Number.isInteger(volume) || volume < 0 || volume > 100)
          throw Error('Ses düzeyi geçersiz.');
        config.volume = volume;
        write('manual-settings.json', config);
        emit();
        return json(res, { ok: true });
      }
      if (u.pathname === '/api/track-ended') {
        const x = await parse(req);
        if (track && track.serial === x.serial && Date.now() - track.startAt > 500) {
          advance();
          emit();
        }
        return json(res, { ok: true });
      }
      if (u.pathname === '/api/upload') {
        const i = Number(u.searchParams.get('slot')),
          duration = Number(u.searchParams.get('duration'));
        const ext = path.extname(u.searchParams.get('name') || '').toLowerCase();
        if (
          !config.tracks[i] ||
          !Number.isFinite(duration) ||
          duration < 1 ||
          duration > 14400 ||
          !['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac'].includes(ext)
        )
          throw Error('Ses dosyası geçersiz.');
        const b = await body(req, 80 * 1024 * 1024);
        if (!b.length) throw Error('Boş dosya.');
        const name = randomUUID() + ext;
        fs.writeFileSync(path.join(MEDIA, name), b);
        Object.assign(config.tracks[i], { audio: '/media/' + name, duration });
        write('manual-settings.json', config);
        if (!track || index === i) {
          index = i - 1;
          advance();
        }
        emit();
        return json(res, { ok: true });
      }
      return json(res, { error: 'İşlem kapalı.' }, 404);
    }
    if (u.pathname.startsWith('/media/')) {
      const name = u.pathname.slice(7);
      if (!/^[\w.-]+$/.test(name) || name.includes('..'))
        return json(res, { error: 'Geçersiz yol' }, 400);
      return sendFile(req, res, path.join(MEDIA, name));
    }
    if (/^\/icons\/[12]\.svg$/.test(u.pathname))
      return sendFile(req, res, path.join(PUB, u.pathname));
    const routes = {
      '/': 'admin.html',
      '/admin': 'admin.html',
      '/live': 'live.html',
      '/live.css': 'live.css',
      '/live.js': 'live.js',
      '/queue.js': 'queue.js',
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
setInterval(emit, 1000);
server.listen(port, '127.0.0.1', () =>
  console.log(config.settings.programName + ' • Manuel 1.11  http://127.0.0.1:' + port + '/admin'),
);
