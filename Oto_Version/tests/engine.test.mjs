import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS,
  initialState,
  applyGift,
  tick,
  mayor,
  fromBridge,
  publicState,
  pause,
  resume,
  findGift,
  trackEnded,
} from '../engine.mjs';
const c = structuredClone(DEFAULTS),
  T = 1000000;
let id = 0;
const event = (u, name = 'Hediye 1', coins = 5, count = 1) => ({
  userId: u,
  name: u,
  giftName: name,
  coins,
  count,
  eventId: 'evt' + ++id,
});
const give = (s, u, name = 'Hediye 1', coins = 5, count = 1, t = T) =>
  applyGift(s, c, event(u, name, coins, count), t);
test('14 active, queue and priority FIFO; duration starts when admitted', () => {
  let s = initialState(T);
  for (let i = 0; i < 14; i++) give(s, 'u' + i);
  give(s, 'normal');
  give(s, 'p1', 'Hediye 3');
  give(s, 'p2', 'Hediye 3');
  assert.equal(s.active.length, 14);
  assert.deepEqual(
    s.queue.map((x) => x.userId),
    ['p1', 'p2', 'normal'],
  );
  tick(s, c, T + 180000);
  assert.equal(s.active.length, 3);
  assert.equal(s.active[0].userId, 'p1');
  assert.equal(s.active[0].endAt, T + 180000 + 7200000);
  assert.equal(s.queue.length, 0);
});
test('same participant receives duration, not duplicate avatar', () => {
  let s = initialState(T);
  give(s, 'a');
  give(s, 'a', 'Hediye 2', 20, 2, T + 1000);
  assert.equal(s.active.length, 1);
  assert.equal(s.active[0].endAt, T + 180000 + 1800000);
  assert.equal(mayor(s).coins, 25);
});
test('queued repeat adds duration; priority promotion', () => {
  let s = initialState(T);
  for (let i = 0; i < 14; i++) give(s, 'u' + i);
  give(s, 'x');
  give(s, 'y');
  give(s, 'y', 'Hediye 3');
  assert.equal(s.queue[0].userId, 'y');
  assert.equal(s.queue[0].duration, 7380);
  assert.equal(s.queue.length, 2);
});
test('Leader only active, last valid wins, leaves when expired', () => {
  let s = initialState(T);
  give(s, 'a');
  give(s, 'b');
  give(s, 'a', 'Hediye 4', 15);
  give(s, 'stranger', 'Hediye 4', 15);
  assert.equal(s.leader, 'a');
  assert.equal(s.active.length, 2);
  assert.equal(s.scores.stranger.coins, 15);
  give(s, 'b', 'Hediye 4', 15);
  assert.equal(s.leader, 'b');
  tick(s, c, T + 180000);
  assert.equal(s.leader, null);
});
test('latest music request restarts 10 second debounce', () => {
  let s = initialState(T);
  tick(s, c, T);
  let init = s.track.serial;
  give(s, 'a', 'Hediye 6', 10, 1, T + 1000);
  give(s, 'b', 'Hediye 9', 10, 1, T + 4000);
  tick(s, c, T + 11000);
  assert.equal(s.track.serial, init);
  tick(s, c, T + 14000);
  assert.equal(s.track.key, 's4');
  assert.equal(s.pending, null);
  assert.equal(publicState(s, c, T + 14000).track.dance, 'dans2');
});
test('all gifts influence mayor; first reaches tie; duplicate ignored', () => {
  let s = initialState(T),
    e = event('a', 'unknown', 10);
  applyGift(s, c, e, T);
  assert.equal(applyGift(s, c, e, T).accepted, false);
  give(s, 'b', 'unknown', 10);
  assert.equal(mayor(s).name, 'a');
  give(s, 'b', 'unknown', 1);
  assert.equal(mayor(s).name, 'b');
  assert.equal(s.active.length, 0);
});
test('only final streak is processed, total not doubled, group dedup', () => {
  let base = {
    event: 'gift',
    data: {
      userId: '42',
      nickname: 'A',
      giftId: 'demo-1',
      giftName: 'Hediye 1',
      giftType: 1,
      repeatCount: 3,
      diamondCount: 5,
      groupId: 'abc',
    },
  };
  assert.equal(fromBridge({ ...base, data: { ...base.data, repeatEnd: false } }), null);
  let e = fromBridge({ ...base, data: { ...base.data, repeatEnd: true } });
  assert.equal(e.coins, 15);
  assert.equal(e.count, 3);
  let s = initialState(T);
  applyGift(s, c, e, T);
  applyGift(s, c, e, T);
  assert.equal(s.active.length, 1);
  assert.equal(s.active[0].endAt, T + 540000);
  assert.equal(mayor(s).coins, 15);
});
test('only first six exposed, entire queue retained', () => {
  let s = initialState(T);
  for (let i = 0; i < 25; i++) give(s, 'u' + i);
  assert.equal(s.queue.length, 11);
  assert.equal(publicState(s, c, T).queue.length, 6);
  assert.equal(publicState(s, c, T).queueLength, 11);
});
test('pause freezes time and resumes remaining duration', () => {
  let s = initialState(T);
  give(s, 'a');
  pause(s, T + 30000);
  tick(s, c, T + 300000);
  assert.equal(s.active.length, 1);
  resume(s, T + 330000);
  assert.equal(s.active[0].endAt, T + 480000);
});
test('İsteğe bağlı puan filtresi ve kimlik önceliği', () => {
  const c = structuredClone(DEFAULTS);
  c.gifts[7].expectedCoins = 10;
  assert.equal(findGift(c, event('a', 'Hediye 8', 1)), undefined);
  assert.equal(findGift(c, event('a', 'Hediye 8', 10)).key, 's3');
  let custom = structuredClone(c);
  custom.gifts.find((g) => g.key === 's3').giftId = '123';
  assert.equal(
    findGift(custom, { giftId: '123', giftName: 'other', coins: 1, count: 1 }).key,
    's3',
  );
});
test('empty dance still starts randomized music; stale ended ignored', () => {
  let s = initialState(T);
  tick(s, c, T);
  assert.ok(s.track);
  let serial = s.track.serial;
  assert.equal(trackEnded(s, c, serial - 1, T), false);
  assert.equal(trackEnded(s, c, serial, T), true);
  assert.notEqual(s.track.serial, serial);
});
