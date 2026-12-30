import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, manage, expire } from '../engine.mjs';
import { stagePlan, createScene } from '../public/scene.js';
function fill(n = 17) {
  const s = fresh(0);
  for (let i = 0; i < n; i++) manage(s, { action: 'add', name: 'Kişi' + i, minutes: 10 }, 0);
  return s;
}
test('17 ayrı yer, kapasite, çıkar ve tekrar ekle', () => {
  const s = fill();
  const add = () => manage(s, { action: 'add', name: 'Yeni', minutes: 5 }, 1);
  assert.throws(add);
  manage(s, { action: 'remove', userId: s.active[5].userId }, 1);
  add();
  assert.equal(new Set(s.active.map((a) => a.slot)).size, 17);
  assert.throws(() => manage(s, { action: 'heart' }, 1));
  manage(s, { action: 'reset' }, 2);
  assert.equal(s.active.length, 0);
});
test('Lider, Şov, ek süre, normal sıraya dönüş ve zaman aşımı', () => {
  const s = fill(2);
  const [a, b] = s.active;
  const run = (action, p) => manage(s, { action, userId: p.userId }, 100);
  run('leader', b);
  assert.equal(stagePlan(s, 100)[0].a, b);
  run('show', b);
  assert.equal(b.endAt, 1500000);
  assert.equal(b.showUntil, 900100);
  run('show', b);
  assert.equal(b.showUntil, 1800100);
  run('stop', b);
  assert.ok(!b.showUntil);
  run('leader', a);
  expire(s, 600000);
  assert.equal(s.leader, null);
  assert.equal(s.active.length, 1);
});
test('Ön sıra ekranın sağına gider', () => {
  const s = fill();
  assert.ok(stagePlan(s, 4000)[16].point[0] > stagePlan(s, 0)[16].point[0]);
});
test('0–17 şov, 76 saniyelik turda tüm isimler ayrı ve sahne içinde', () => {
  const s = fill();
  for (let n = 0; n <= 17; n++) {
    if (n) manage(s, { action: 'show', userId: s.active[n - 1].userId }, 0);
    for (let t = 0; t < 76000; t += 125) {
      const list = stagePlan(s, t);
      const width = (x) => (x.compact ? 48 : x.solo ? 68 : 74);
      for (const a of list) {
        assert.ok(
          a.tag[0] >= width(a) / 2 && a.tag[0] + width(a) / 2 <= 760 && a.tag[1] + 36 <= 720,
        );
        for (const b of list.slice(a.i + 1)) {
          assert.ok(
            Math.abs(a.tag[0] - b.tag[0]) >= (width(a) + width(b)) / 2 ||
              Math.abs(a.tag[1] - b.tag[1]) >= 36,
          );
        }
      }
    }
  }
});
test('17 kişi, üç dans ve şov çizim döngüsü', () => {
  let frame;
  const noop = () => {};
  const ctx = new Proxy(
    {},
    {
      get: (_, k) =>
        k === 'createLinearGradient' || k === 'createRadialGradient'
          ? () => ({ addColorStop: noop })
          : noop,
    },
  );
  const canvas = { getContext: () => ctx, clientWidth: 760, clientHeight: 720 };
  globalThis.document = { createElement: () => ({ ...canvas }) };
  globalThis.window = { devicePixelRatio: 1 };
  globalThis.ResizeObserver = class {
    constructor(fn) {
      this.observe = fn;
    }
  };
  globalThis.requestAnimationFrame = (f) => (frame = f);
  const view = createScene(canvas);
  const s = fill();
  for (const dance of ['dans1', 'dans2', 'dans3']) {
    s.track = { dance, bpm: 110 };
    s.now = 0;
    view.setState(s);
    frame(performance.now() + 100);
    manage(s, { action: 'show', userId: s.active[14].userId }, 1);
    frame(performance.now() + 500);
  }
});
