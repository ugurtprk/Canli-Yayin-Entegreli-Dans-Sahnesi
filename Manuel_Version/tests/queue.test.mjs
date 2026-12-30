import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, manage, expire } from '../engine.mjs';
const add = (s, name, minutes, action = 'enqueue', now = 1000) =>
  manage(s, { action, name, minutes }, now);
function full() {
  const s = fresh(1000);
  for (let i = 0; i < 17; i++) add(s, 'K' + i, i < 2 ? 1 : 20, 'add');
  add(s, 'Ada', 3);
  add(s, 'Efe', 8);
  add(s, 'Can', 12);
  return s;
}
test('Aynı anda iki yer açılır, herkes tam süresini alır', () => {
  const s = full();
  expire(s, 60999);
  assert.equal(s.queue.length, 3);
  assert.ok(!s.queue[0].endAt);
  expire(s, 61000);
  assert.equal(s.active.length, 17);
  assert.deepEqual(
    s.active.slice(-2).map((p) => [p.name, p.joinedAt, p.endAt]),
    [
      ['Ada', 61000, 241000],
      ['Efe', 61000, 541000],
    ],
  );
  assert.equal(s.queue[0].name, 'Can');
  expire(s, 241000);
  assert.equal(s.active.at(-1).name, 'Can');
  assert.equal(s.active.at(-1).endAt, 961000);
});
test('Elle çıkarma, sıra iptali ve boşalan yerin yeniden kullanılması', () => {
  const s = full();
  manage(s, { action: 'dequeue', userId: s.queue[1].userId }, 2000);
  const userId = s.active[5].userId;
  manage(s, { action: 'leader', userId }, 3000);
  manage(s, { action: 'remove', userId }, 5000);
  assert.equal(s.leader, null);
  assert.equal(s.active.at(-1).slot, 5);
  assert.equal(s.active.at(-1).name, 'Ada');
  assert.equal(s.active.at(-1).endAt, 185000);
  assert.equal(s.queue[0].name, 'Can');
  assert.equal(s.active.length, 17);
  assert.throws(() => manage(s, { action: 'dequeue', userId: s.active.at(-1).userId }, 5100));
});
test('Eski oturum, boş sahne, yinelenen isimler ve sıfırlama', () => {
  const s = fresh();
  delete s.queue;
  add(s, 'Ali', 5);
  assert.equal(s.active.length, 1);
  const f = full();
  assert.throws(() => add(f, '@ada', 10));
  assert.throws(() => add(f, 'K1', 4));
  assert.throws(() => add(f, 'Aslı', 0));
  manage(f, { action: 'reset' }, 3000);
  assert.equal(f.active.length + f.queue.length, 0);
});
