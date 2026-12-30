import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, DEFAULTS, editStage, applyGift, tick, pause, resume } from '../engine.mjs';
const add = (s, minutes = 2) =>
  editStage(s, { action: 'add', session: s.id, name: 'Deniz', minutes }, 1000);
const remove = (s, p) =>
  editStage(
    s,
    { action: 'remove', session: s.id, userId: p.userId, joinedAt: p.joinedAt },
    s.lastAt,
  );
test('Bağımsız süre, aynı isim, eski onay ve puansız ekleme', () => {
  const s = initialState(1000);
  add(s);
  add(s, 10);
  const [a, b] = s.active;
  assert.notEqual(a.userId, b.userId);
  assert.equal(s.log.length, 0);
  assert.deepEqual(s.scores, {});
  tick(s, DEFAULTS, 121000);
  assert.throws(() => remove(s, a));
  assert.deepEqual(s.active, [b]);
  assert.equal(b.endAt, 601000);
  remove(s, b);
  assert.equal(s.active.length, 0);
});
test('Dolu sahne, dans lideri, sıradan giriş ve eski oturum', () => {
  const s = initialState(1000);
  const gift = (i, giftKey) =>
    applyGift(
      s,
      DEFAULTS,
      { userId: String(i), name: 'D' + i, source: 'test', giftKey, count: 1, coins: 5 },
      1000,
    );
  for (let i = 1; i <= 20; i++) gift(i, 'g1');
  gift(4, 'g4');
  assert.throws(() => add(s));
  const p = s.active[3];
  assert.throws(() => editStage(s, { ...p, action: 'remove', session: 'old' }, 1000));
  remove(s, p);
  assert.equal(s.active.length, 14);
  assert.equal(s.queue.length, 5);
  assert.equal(s.active.at(-1).userId, '15');
  assert.equal(s.leader, null);
  assert.equal(s.scores['4'].coins, 10);
  assert.equal(s.log.find((x) => x.userId === '15').result, 'Sıradan dansa katıldı');
});
test('Süre doğrulama ve duraklatma', () => {
  const s = initialState(1000);
  pause(s, 1000);
  for (const n of [0, -1, 1.5, 1441]) assert.throws(() => add(s, n));
  add(s);
  resume(s, 5000);
  assert.equal(s.active[0].endAt, 125000);
});
