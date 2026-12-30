import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGift,
  initialState,
  DEFAULTS,
  tick,
  pause,
  resume,
  publicState,
  sanitizeConfig,
} from '../engine.mjs';
import { stagePlan } from '../public/scene.js';
const gift = (s, id, giftName, at = 1000, count = 1, eventId) =>
  applyGift(
    s,
    DEFAULTS,
    { userId: String(id), name: 'K' + id, giftName, coins: count * 5, count, eventId },
    at,
  );
function start(n) {
  const s = initialState(1000);
  for (let i = 0; i < n; i++) gift(s, i, 'Hediye 1');
  return s;
}
test('Eski ayarlar, dışarıdan ve sıradan Hediye 5', () => {
  const s = start(15);
  assert.equal(
    sanitizeConfig({ gifts: DEFAULTS.gifts.filter((g) => g.kind !== 'show') }).gifts.filter(
      (g) => g.kind === 'show',
    ).length,
    1,
  );
  const q = structuredClone(s.queue);
  for (const id of [14, 15]) gift(s, id, 'Hediye 5');
  assert.equal(s.active.length, 14);
  assert.deepEqual(s.queue, q);
  assert.equal(s.scores['15'].coins, 5);
  assert.ok(s.active.every((p) => !p.showUntil));
});
test('Şov ortadaki boşluğu kapatır ve 15 dakika sonunda liderli sırasına döner', () => {
  const s = start(14);
  gift(s, 6, 'Hediye 4');
  for (let i = 0; i < 14; i++) if (i !== 4) gift(s, i, 'Hediye 2');
  const order = (now) =>
    stagePlan(s, now)
      .filter((p) => !p.solo)
      .map((p) => p.a.userId);
  const old = order(1000);
  gift(s, 4, 'Hediye 5', 2000);
  assert.deepEqual(
    order(2050),
    old.filter((id) => id !== '4'),
  );
  assert.equal(s.active[4].endAt, 1081000);
  assert.equal(s.active[4].showUntil - s.active[4].showStart, 900000);
  tick(s, DEFAULTS, 902900);
  assert.deepEqual(order(902900), old);
  assert.equal(s.leader, '6');
});
test('Tekrar, seri, duraklatma ve yinelenen olay', () => {
  const s = start(2);
  gift(s, 0, 'Hediye 5', 2000, 2, 'combo');
  gift(s, 0, 'Hediye 5', 2000, 2, 'combo');
  gift(s, 0, 'Hediye 5', 5000);
  pause(s, 6000);
  resume(s, 16000);
  assert.equal(s.active[0].showUntil, 2712900);
  assert.equal(s.active[0].endAt, 2891000);
  assert.equal(publicState(s, DEFAULTS).ringStart, 11000);
});
test('14 eşzamanlı şov, 6 bekleyen, 3 dans ve dört saniyelik adım', () => {
  const s = start(20);
  for (const dance of ['dans1', 'dans2', 'dans3']) {
    const v = { ...s, track: { dance } };
    assert.deepEqual(stagePlan(v, 5000)[1].point, stagePlan(v, 1000)[0].point);
  }
  for (let i = 0; i < 14; i++) gift(s, i, 'Hediye 5');
  assert.equal(stagePlan(s, 2000).filter((p) => p.solo).length, 14);
  assert.equal(s.queue.length, 6);
  assert.ok(s.active.every((p) => p.endAt === 1081000));
  tick(s, DEFAULTS, 901900);
  assert.equal(
    stagePlan(s, 901900).some((p) => p.solo),
    false,
  );
});
test('0–14 şov, 64 saniyelik tur boyunca hedefler ayrı kalır', () => {
  const s = start(14);
  for (let n = 0; n <= 14; n++) {
    if (n) s.active[n - 1].showUntil = 80000;
    for (let t = 1000; t < 65000; t += 125) {
      const list = stagePlan(s, t);
      for (const p of list)
        for (const q of list.slice(p.i + 1)) {
          const w = (x) => (x.compact ? 59 : x.solo ? 72 : 80);
          assert.ok(Math.hypot(p.point[0] - q.point[0], p.point[1] - q.point[1]) > 45);
          assert.ok(
            Math.abs(p.tag[0] - q.tag[0]) >= (w(p) + w(q)) / 2 ||
              Math.abs(p.tag[1] - q.tag[1]) >= 36,
          );
        }
    }
  }
});
