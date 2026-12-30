import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, applyGift, tick, DEFAULTS } from '../engine.mjs';

for (const priority of [false, true])
  test('20 kişi, sıra geçişi ve geçmiş, öncelik ' + priority, () => {
    const s = initialState(0);
    s.mode = 'test';
    for (let i = 1; i <= 20; i++) {
      const special = i === 20 && priority;
      applyGift(
        s,
        DEFAULTS,
        {
          userId: 'u' + i,
          name: 'Misafir' + i,
          giftKey: special ? 'g3' : 'g1',
          source: 'test',
          coins: special ? 129 : 5,
          count: 1,
        },
        i * 1000,
      );
    }
    assert.equal(s.active.length, 14);
    assert.equal(s.queue.length, 6);
    const scores = JSON.stringify(s.scores);
    const first = priority ? 'u20' : 'u15';
    assert.equal(s.queue[0].userId, first);
    tick(s, DEFAULTS, 181000);
    assert.equal(s.active.length, 14);
    assert.equal(s.queue.length, 5);
    assert.equal(s.active.at(-1).userId, first);
    assert.equal(s.log.find((r) => r.userId === first).result, 'Sıradan dansa katıldı');
    assert.equal(s.log.filter((r) => r.joinedAt).length, 1);
    tick(s, DEFAULTS, 194000);
    assert.equal(s.log.filter((r) => r.joinedAt).length, 6);
    assert.equal(s.log.length, 20);
    assert.equal(s.queue.length, 0);
    assert.equal(JSON.stringify(s.scores), scores);
  });
