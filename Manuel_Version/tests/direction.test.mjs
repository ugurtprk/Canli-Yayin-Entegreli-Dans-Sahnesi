import test from 'node:test';
import assert from 'node:assert/strict';
import { stagePlan } from '../public/scene.js';
import { reference } from '../music.mjs';
test('Saat yönünün tersine dönüş: ön sağa, sağ yukarı, arka sola, sol aşağı', () => {
  const state = { active: [{ userId: 'u', slot: 0 }], ringStart: 1000 };
  const point = (i) => stagePlan(state, 1000 + i * 4000)[0].point;
  const points = Array.from({ length: 19 }, (_, i) => point(i));
  for (const [axis, extreme, sign] of [
    [1, Math.max, 1],
    [0, Math.max, -1],
    [1, Math.min, -1],
    [0, Math.min, 1],
  ]) {
    const edge = extreme(...points.map((p) => p[axis]));
    const i = points.findIndex((p) => p[axis] === edge);
    assert.ok(sign * (point(i + 1)[1 - axis] - point(i)[1 - axis]) > 0);
  }
  assert.deepEqual(point(19), point(0));
});
test('Referans isteğe bağlıdır ve yalnızca HTTPS kabul eder', () => {
  assert.equal(reference('  '), '');
  assert.equal(reference(' https://example.org/a '), 'https://example.org/a');
  for (const s of ['javascript:void(0)', 'geçersiz', 'http://example.org'])
    assert.throws(() => reference(s));
});
