import { danslar } from './public/danslar.js';
import { reference } from './music.mjs';
import { randomUUID } from 'node:crypto';
const MAX = 14;
// Anahtarlar kayıtlar için sabittir. Yayındaki adlar ve dış kimlikler panelden değişir.
function gift(number, kind, settings = {}) {
  return {
    key: number <= 5 ? 'g' + number : 's' + (number - 5),
    kind,
    name: 'Hediye ' + number,
    aliases: [],
    giftId: '',
    icon: String(number),
    iconUrl: '/icons/' + number + '.svg',
    testPrice: 1,
    expectedCoins: 0,
    ...settings,
  };
}
const dances = ['dans1', 'dans1', 'dans1', 'dans2', 'dans3', 'dans1', 'dans3', 'dans1', 'dans1'];
export const DEFAULTS = {
  catalogVersion: 'generic-v1',
  programName: 'Program İsmi Belirle',
  volume: 65,
  shuffle: true,
  delay: 10,
  bridge: '',
  enabled: false,
  quality: 'high',
  safeRight: 4.2,
  safeBottom: 3.2,
  gifts: [
    gift(1, 'join', { minutes: 3, priority: false }),
    gift(2, 'join', { minutes: 15, priority: false }),
    gift(3, 'join', { minutes: 120, priority: true }),
    gift(4, 'leader'),
    gift(5, 'show'),
    ...dances.map((dance, i) =>
      gift(i + 6, 'music', {
        title: 'Parça ' + (i + 1),
        reference: '',
        dance,
        bpm: 120,
        audio: '',
        duration: 180,
      }),
    ),
  ],
};
function normalize(v) {
  return String(v ?? '')
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{So}]/gu, '');
}
const finite = (v, d, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : d;
const safe = (v, n = 128) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .slice(0, n);
export function sanitizeConfig(raw = {}) {
  let c = structuredClone(DEFAULTS);
  c.volume = finite(raw.volume, 65, 0, 100);
  c.delay = finite(raw.delay, 10, 1, 120);
  c.shuffle = raw.shuffle !== false;
  c.enabled = raw.enabled === true;
  c.programName =
    Array.from(safe(raw.programName, 128).trim().replace(/\s+/gu, ' ')).slice(0, 32).join('') ||
    DEFAULTS.programName;
  c.quality = raw.quality === 'low' ? 'low' : 'high';
  c.safeRight = finite(raw.safeRight, 4.2, 3, 18);
  c.safeBottom = finite(raw.safeBottom, 3.2, 2, 18);
  // Eski sürümün kayıtlı bağlantısını kendiliğinden etkinleştirme.
  if (raw.catalogVersion === DEFAULTS.catalogVersion) {
    const address = String(raw.bridge ?? '').trim();
    if (address) {
      const u = URL.canParse(address) ? new URL(address) : null;
      if (
        !u ||
        u.protocol !== 'ws:' ||
        !['localhost', '127.0.0.1', '[::1]'].includes(u.hostname) ||
        u.username ||
        u.password ||
        u.hash
      )
        throw Error(
          'Aynı bilgisayardaki kaynağın gerçek ws:// adresini girin. Örnek metin bir bağlantı adresi değildir.',
        );
      c.bridge = u.href;
    }
    if (c.enabled && !c.bridge)
      throw Error('Bağlantıyı açmadan önce yerel WebSocket adresini girin.');
  } else c.enabled = false;
  for (const g of c.gifts) {
    const x = raw.gifts?.find?.((a) => a.key === g.key);
    if (!x) continue;
    if (raw.catalogVersion === DEFAULTS.catalogVersion) {
      g.name = safe(x.name, 80).trim() || g.name;
      g.aliases = Array.isArray(x.aliases)
        ? x.aliases
            .map((a) => safe(a, 80))
            .filter(Boolean)
            .slice(0, 12)
        : g.aliases;
      g.giftId = safe(x.giftId, 40).trim();
      g.testPrice = Math.round(finite(x.testPrice, 1, 1, 1000000));

      g.expectedCoins = finite(x.expectedCoins, g.expectedCoins, 0, 1000000);
      g.icon = safe(x.icon, 12) || g.icon;
      g.iconUrl = /^\/media\/[\w.-]+$/.test(x.iconUrl ?? '') ? x.iconUrl : g.iconUrl;
      if (g.kind === 'join') {
        g.minutes = finite(x.minutes, g.minutes, 1, 1440);
        g.priority = x.priority === true;
      }
    }
    if (g.kind === 'music') {
      g.reference = reference(x.reference);
      g.title = safe(x.title, 90) || g.title;
      g.bpm = finite(x.bpm, g.bpm, 40, 240);
      g.duration = finite(x.duration, g.duration, 10, 3600);
      g.dance = danslar.some(([id]) => id === x.dance) ? x.dance : g.dance;
      g.audio = /^\/media\/[\w.-]+$/.test(x.audio ?? '') ? x.audio : '';
    }
  }
  return c;
}
export function initialState(now = Date.now()) {
  return {
    version: 1,
    id: randomUUID(),
    startedAt: now,
    active: [],
    queue: [],
    leader: null,
    scores: {},
    seen: {},
    log: [],
    track: null,
    pending: null,
    played: [],
    sequence: 0,
    revision: 0,
    lastAt: now,
    mode: 'live',
    paused: false,
  };
}
export function findGift(c, e) {
  if (e.source === 'test' && e.giftKey) return c.gifts.find((g) => g.key === e.giftKey);
  const id = safe(e.giftId, 40);
  const name = normalize(e.giftName);
  return (
    (id && c.gifts.find((g) => g.giftId && g.giftId === id)) ||
    c.gifts.find(
      (g) =>
        name &&
        (!g.giftId || !id) &&
        (!g.expectedCoins ||
          (e.coins !== null &&
            e.coins !== undefined &&
            e.coins / (e.count || 1) === g.expectedCoins)) &&
        [g.name, ...g.aliases].some((n) => normalize(n) === name),
    )
  );
}
export function fromBridge(data) {
  const d = data?.data ?? data;
  if (data?.event && data.event !== 'gift') return null;
  if (!d || typeof d !== 'object') return null;
  const kind = Number(d.giftType ?? d.gift_type ?? d.gift?.gift_type ?? d.giftDetails?.giftType);
  const end = d.repeatEnd ?? d.repeat_end ?? d.gift?.repeat_end;
  if (
    d.streaking === true ||
    ((kind === 1 || end !== undefined) &&
      [false, 0, '0', 'false'].includes(end) &&
      (!Number.isFinite(kind) || kind === 1))
  )
    return null;
  const user = d.user ?? {};
  const id = safe(d.userId ?? user.userId ?? user.id ?? d.uniqueId ?? user.uniqueId, 128);
  if (!id) return null;
  const giftId = safe(
    d.giftId ??
      d.gift_id ??
      d.gift?.id ??
      d.gift?.gift_id ??
      d.giftDetails?.id ??
      d.giftDetails?.giftId ??
      d.extendedGiftInfo?.id,
    40,
  );
  const group = safe(d.groupId ?? d.comboId, 80);
  const msg = safe(d.msgId ?? d.messageId ?? d.common?.msgId ?? d.eventId ?? d.transactionId, 100);
  const repeat = Math.round(finite(d.repeatCount ?? d.repeat_count ?? d.count, 1, 1, 100000));
  const diamond =
    d.diamondCount ??
    d.diamond_count ??
    d.gift?.diamondCount ??
    d.giftDetails?.diamond_count ??
    d.gift?.diamond_count ??
    d.giftDetails?.diamondCount ??
    d.extendedGiftInfo?.diamond_count;
  const total = d.totalDiamonds ?? d.totalCoins ?? d.coins;
  return {
    eventId:
      group && group !== '0' && kind === 1 ? `g:${id}:${giftId}:${group}` : msg ? `m:${msg}` : null,
    userId: id,
    name: safe(d.nickname ?? d.name ?? user.nickname ?? d.uniqueId ?? user.uniqueId ?? id, 128),
    giftName: safe(
      d.giftName ??
        d.gift_name ??
        d.gift?.name ??
        d.giftDetails?.name ??
        d.giftDetails?.giftName ??
        d.extendedGiftInfo?.name,
      100,
    ),
    giftId,
    count: repeat,
    coins:
      total !== undefined
        ? Math.floor(finite(total, 0))
        : diamond !== undefined
          ? Math.floor(finite(diamond, 0) * repeat)
          : null,
    source: 'bridge',
  };
}
export function mayor(s) {
  return (
    Object.values(s.scores).sort((a, b) => b.coins - a.coins || a.reached - b.reached)[0] ?? null
  );
}
function freeSlot(s) {
  return Array.from({ length: MAX }, (_, i) => i).find((i) => !s.active.some((a) => a.slot === i));
}
function admit(s, p, now) {
  if (!s.active.length) s.ringStart = now;
  s.active.push({ ...p, slot: freeSlot(s), endAt: now + p.duration * 1000, joinedAt: now });
}
function orderQueue(s) {
  s.queue.sort((a, b) => Number(b.priority) - Number(a.priority) || a.order - b.order);
}
function promote(s, now) {
  orderQueue(s);
  while (s.active.length < MAX && s.queue.length) {
    const person = s.queue.shift();
    admit(s, person, now);
    const row = s.log.find(
      (r) =>
        r.userId === person.userId &&
        (r.result === 'Bekleme sırasında' || r.result === 'Öncelikli sırada'),
    );
    if (row) {
      row.result = 'Sıradan dansa katıldı';
      row.joinedAt = now;
    }
  }
}
function switchTrack(s, c, key, now) {
  const g = c.gifts.find((g) => g.key === key && g.kind === 'music');
  if (!g) return false;
  s.track = { key: g.key, startAt: now, endAt: now + g.duration * 1000, serial: ++s.sequence };
  if (!s.played.includes(key)) s.played.push(key);
  return true;
}
function nextTrack(s, c, now) {
  let all = c.gifts.filter((g) => g.kind === 'music');
  const available = all.filter((g) => g.audio);
  if (available.length) all = available;
  if (!all.length) return;
  let candidate;
  if (c.shuffle) {
    let bag = all.filter((g) => !s.played.includes(g.key));
    if (!bag.length) {
      s.played = [];
      bag = all.filter((g) => g.key !== s.track?.key);
      if (!bag.length) bag = all;
    }
    candidate = bag[Math.floor(Math.random() * bag.length)];
  } else {
    let i = all.findIndex((g) => g.key === s.track?.key);
    candidate = all[(i + 1) % all.length];
  }
  switchTrack(s, c, candidate.key, now);
}
export function tick(s, c, now = Date.now()) {
  if (s.paused) return false;
  let changed = false;
  const active = s.active.filter((a) => a.endAt > now);
  if (active.length !== s.active.length) {
    s.active = active;
    if (!s.active.some((a) => a.userId === s.leader)) s.leader = null;
    promote(s, now);
    changed = true;
  }
  for (const person of s.active) {
    if (person.showUntil && person.showUntil <= now) {
      delete person.showUntil;
      delete person.showStart;
      changed = true;
    }
  }
  if (s.pending && s.pending.at <= now) {
    switchTrack(s, c, s.pending.key, now);
    s.pending = null;
    changed = true;
  } else if (!s.track || s.track.endAt <= now) {
    nextTrack(s, c, now);
    changed = true;
  }
  if (changed) {
    s.revision++;
    s.lastAt = now;
  }
  return changed;
}
export function applyGift(s, c, e, now = Date.now()) {
  if (s.paused) return { accepted: false, reason: 'Oturum duraklatıldı' };
  const id = safe(e.userId, 128);
  if (!id) return { accepted: false, reason: 'Kullanıcı kimliği eksik' };
  const count = Math.floor(finite(e.count, 1, 1, 100000));
  const eventId = e.eventId ? safe(e.eventId, 250) : null;
  if (eventId && Object.hasOwn(s.seen, eventId))
    return { accepted: false, reason: 'Tekrarlanan olay' };
  tick(s, c, now);
  const g = findGift(c, e);
  const name = safe(e.name, 128) || id;
  const coins = e.coins === null || e.coins === undefined ? null : Math.floor(finite(e.coins, 0));
  if (eventId) s.seen[eventId] = now;
  let result = 'Yalnızca muhtar puanı';
  if (coins > 0) {
    const current = Object.hasOwn(s.scores, id) ? s.scores[id] : null;
    Object.defineProperty(s.scores, id, {
      value: { userId: id, name, coins: (current?.coins ?? 0) + coins, reached: ++s.sequence },
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  let a = s.active.find((a) => a.userId === id),
    q = s.queue.find((a) => a.userId === id);
  if (a) a.name = name;
  if (q) q.name = name;
  if (g?.kind === 'join') {
    const duration = Math.floor(g.minutes * 60 * count);
    if (a) {
      a.endAt += duration * 1000;
      a.duration += duration;
      result = 'Aktif süre eklendi';
    } else if (q) {
      q.duration += duration;
      if (g.priority && !q.priority) {
        q.priority = true;
        q.order = ++s.sequence;
      }
      orderQueue(s);
      result = 'Bekleme süresi eklendi';
    } else {
      const p = { userId: id, name, duration, priority: g.priority, order: ++s.sequence };
      if (s.active.length < MAX) {
        admit(s, p, now);
        result = 'Dansa katıldı';
      } else {
        s.queue.push(p);
        orderQueue(s);
        result = g.priority ? 'Öncelikli sırada' : 'Bekleme sırasında';
      }
    }
  } else if (g?.kind === 'show') {
    if (!a) result = 'Sahnede değil; yalnızca puan';
    else {
      const bonus = count * 900;
      a.duration += bonus;
      a.endAt += bonus * 1000;
      // Allow time to reach center without exceeding the paid participation time.
      if (!a.showUntil) a.showStart = Math.min(now + 900, a.endAt - bonus * 1000);
      a.showUntil = (a.showUntil || a.showStart) + bonus * 1000;
      result = 'Şov başlasın! +' + bonus / 60 + ' dk';
    }
  } else if (g?.kind === 'leader') {
    if (a) {
      s.leader = id;
      result = 'Dans Lideri';
    } else result = 'Sahnede değil; yalnızca puan';
  } else if (g?.kind === 'music') {
    s.pending = { key: g.key, at: now + c.delay * 1000, by: name };
    result = 'Müzik isteği';
  }
  const row = {
    at: now,
    session: s.id,
    source: e.source ?? 'test',
    userId: id,
    name,
    giftName: safe(e.giftName, 100) || g?.name || 'Bilinmeyen',
    giftId: safe(e.giftId, 40),
    count,
    coins,
    result,
    eventId,
  };
  s.log.unshift(row);
  if (s.log.length > 500) s.log.length = 500;
  s.revision++;
  s.lastAt = now;
  return { accepted: true, row };
}
export function trackEnded(s, c, serial, now = Date.now()) {
  if (s.track?.serial !== serial) return false;
  if (s.pending && s.pending.at <= now) {
    switchTrack(s, c, s.pending.key, now);
    s.pending = null;
  } else nextTrack(s, c, now);
  s.revision++;
  s.lastAt = now;
  return true;
}
export function pause(s, now = Date.now()) {
  if (!s.paused) {
    s.paused = true;
    s.pausedAt = now;
    s.revision++;
  }
}
export function shiftClocks(s, delta) {
  s.ringStart = (s.ringStart ?? s.startedAt) + delta;
  for (const a of s.active) {
    a.endAt += delta;
    if (a.showUntil) {
      a.showStart += delta;
      a.showUntil += delta;
    }
  }
  if (s.track) {
    s.track.startAt += delta;
    s.track.endAt += delta;
  }
  if (s.pending) s.pending.at += delta;
}
export function resume(s, now = Date.now()) {
  if (s.paused) {
    let delta = Math.max(0, now - s.pausedAt);
    shiftClocks(s, delta);
    s.paused = false;
    s.revision++;
    s.lastAt = now;
  }
}
// Kaynak bağlantısı yalnızca yönetim panelinde kullanılır.
function displayGift(gift) {
  if (gift.kind !== 'music') return gift;
  const copy = { ...gift };
  delete copy.reference;
  return copy;
}
export function publicState(s, c, now = Date.now()) {
  const track = c.gifts.find((g) => g.key === s.track?.key);
  const pending = c.gifts.find((g) => g.key === s.pending?.key);
  return {
    ringStart: s.ringStart ?? s.startedAt,
    id: s.id,
    revision: s.revision,
    now: s.paused ? s.pausedAt : now,
    paused: s.paused,
    mode: s.mode,
    active: s.active.map((a) => ({ ...a })),
    queue: s.queue.slice(0, 6),
    queueLength: s.queue.length,
    leader: s.leader,
    mayor: mayor(s),
    track: s.track && track ? { ...s.track, ...displayGift(track) } : null,
    pending: s.pending && pending ? { ...s.pending, title: pending.title } : null,
    gifts: c.gifts.map(displayGift),
    volume: c.volume,
    programName: c.programName,
    quality: c.quality,
    safeRight: c.safeRight,
    safeBottom: c.safeBottom,
  };
}

// Yönetim işlemleri hediye, puan veya müzik olayı oluşturmaz.
export function editStage(s, request, now = Date.now()) {
  if (request?.session !== s.id) throw Error('Oturum değişti. Listeyi yenileyin.');
  const at = s.paused ? s.pausedAt : now;
  if (request.action === 'add') {
    if (s.active.length >= MAX || s.queue.length)
      throw Error('Sahne dolu veya sırada bekleyen var.');
    const name = typeof request.name === 'string' ? request.name.trim() : '';
    const minutes = request.minutes;
    if (!name || name.length > 128 || /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(name))
      throw Error('Geçerli bir isim girin.');
    if (!Number.isSafeInteger(minutes) || minutes < 1 || minutes > 1440)
      throw Error('1 ile 1440 arasında tam dakika girin.');
    admit(
      s,
      {
        userId: 'manual:' + randomUUID(),
        name,
        manual: true,
        duration: minutes * 60,
        priority: false,
      },
      at,
    );
  } else if (request.action === 'remove') {
    const index = s.active.findIndex(
      (p) => p.userId === request.userId && p.joinedAt === request.joinedAt && p.endAt > at,
    );
    if (index < 0) throw Error('Bu katılımcı artık sahnede yok.');
    const [person] = s.active.splice(index, 1);
    if (person.userId === s.leader) s.leader = null;
    promote(s, at);
  } else throw Error('Geçersiz sahne işlemi.');
  s.revision++;
  s.lastAt = at;
}
