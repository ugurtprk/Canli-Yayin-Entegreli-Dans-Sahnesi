import { randomUUID } from 'node:crypto';
export const MAX = 17;
export function fresh(now = Date.now()) {
  return { active: [], queue: [], leader: null, ringStart: now };
}
function promote(s, t) {
  s.queue ??= [];
  while (s.active.length < MAX && s.queue.length) {
    const { userId, name, minutes } = s.queue.shift();
    const slot = Array.from({ length: MAX }, (_, i) => i).find(
      (i) => !s.active.some((a) => a.slot === i),
    );
    if (!s.active.length) s.ringStart = t;
    s.active.push({ userId, name, slot, joinedAt: t, endAt: t + minutes * 60000 });
  }
}
export function expire(s, t) {
  s.active = s.active.filter((p) => p.endAt > t);
  if (!s.active.some((p) => p.userId === s.leader)) s.leader = null;
  for (const p of s.active)
    if (p.showUntil <= t) {
      delete p.showUntil;
      delete p.showStart;
    }
  promote(s, t);
}
export function manage(s, { action, name, minutes, userId }, now = Date.now()) {
  expire(s, now);
  if (action === 'reset') {
    Object.assign(s, fresh(now));
    return;
  }
  if (action === 'dequeue') {
    const i = s.queue.findIndex((p) => p.userId === userId);
    if (i < 0) throw Error('Kişi artık sırada değil. Dans listesini kontrol et.');
    s.queue.splice(i, 1);
    return;
  }
  if (action === 'add' || action === 'enqueue') {
    name = String(name ?? '')
      .trim()
      .replace(/^@/, '')
      .trim();
    if (!name || name.length > 64) throw Error('İsim 1–64 karakter olmalı.');
    if (action === 'add' && s.active.length >= MAX)
      throw Error('17 kişi sahnede. Önce bir yer açılmalı.');
    if (
      [...s.active, ...s.queue].some(
        (a) => a.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'),
      )
    )
      throw Error('Bu isim zaten sahnede veya sırada.');
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)
      throw Error('1–1440 arasında tam dakika gir.');
    s.queue.push({ userId: randomUUID(), name, minutes });
    promote(s, now);
    return;
  }
  const a = s.active.find((p) => p.userId === userId);
  if (!a) throw Error('Katılımcı artık sahnede değil.');
  switch (action) {
    case 'remove':
      s.active.splice(s.active.indexOf(a), 1);
      if (s.leader === userId) s.leader = null;
      promote(s, now);
      break;
    case 'leader':
      s.leader = userId;
      break;
    case 'show':
      if (!a.showUntil) a.showStart = now;
      a.showUntil = (a.showUntil || now) + 900000;
      a.endAt += 900000;
      break;
    case 'stop':
      delete a.showUntil;
      delete a.showStart;
      break;
    default:
      throw Error('İşlem kapalı.');
  }
}
