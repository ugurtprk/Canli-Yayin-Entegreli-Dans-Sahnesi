import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS,
  applyGift,
  findGift,
  fromBridge,
  initialState,
  sanitizeConfig,
} from '../engine.mjs';
const ids = Array.from({ length: 14 }, (_, i) => 'demo-' + i);
const prices = ids.map((_, i) => i + 1);
test('Temiz kurulumda adlar numaralı, eşleşmeler ve bağlantı boş', () => {
  const c = sanitizeConfig(DEFAULTS);
  assert.equal(c.enabled, false);
  assert.equal(c.bridge, '');
  c.gifts.forEach((g, i) => {
    assert.equal(g.name, 'Hediye ' + (i + 1));
    assert.deepEqual(g.aliases, []);
    assert.equal(g.giftId, '');
    assert.equal(g.expectedCoins, 0);
  });
  assert.throws(() => sanitizeConfig({ ...c, enabled: true }));
  assert.throws(() => sanitizeConfig({ ...c, bridge: 'ws://127örnek/' }));
});
test('14 hediye için yerel kaynak kimliği, test paneli ve yayın aynı işlemi yapar', () => {
  const catalog = structuredClone(DEFAULTS);
  catalog.gifts.forEach((g, i) => {
    g.giftId = ids[i];
    g.testPrice = prices[i];
  });
  const live = initialState(100),
    testState = initialState(100);
  assert.equal(catalog.gifts.length, 14);
  for (const [i, id] of ids.entries()) {
    const g = catalog.gifts[i];
    assert.equal(g.testPrice, prices[i]);
    const e = fromBridge({
      event: 'gift',
      data: {
        userId: '1',
        nickname: 'Deneme',
        gift_id: id,
        diamond_count: prices[i],
        repeat_count: 2,
        repeatEnd: true,
      },
    });
    assert.equal(findGift(catalog, e)?.key, g.key);
    assert.equal(findGift(catalog, { giftName: g.name, coins: g.testPrice, count: 1 })?.key, g.key);
    const a = applyGift(live, catalog, e, 100 + i);
    const b = applyGift(
      testState,
      catalog,
      {
        userId: '1',
        name: 'Deneme',
        source: 'test',
        giftKey: g.key,
        count: 2,
        coins: g.testPrice * 2,
      },
      100 + i,
    );
    assert.equal(a.row.result, b.row.result);
    assert.equal(a.row.coins, b.row.coins);
    for (const k of ['scores', 'active', 'leader', 'pending'])
      assert.deepEqual(live[k], testState[k]);
  }
});
test('Eski sürümün bağlantısı ve hediye eşleştirmeleri kullanılmaz', () => {
  const c = sanitizeConfig({
    enabled: true,
    bridge: 'ws://localhost:1234/',
    gifts: [
      { key: 's4', name: 'Eski', aliases: ['Yedek'], giftId: 'old', audio: '/media/demo.mp3' },
    ],
  });
  assert.equal(c.enabled, false);
  assert.equal(c.bridge, '');
  assert.equal(c.gifts[8].name, 'Hediye 9');
  assert.equal(c.gifts[8].audio, '/media/demo.mp3');
  assert.equal(c.gifts[8].giftId, '');
  assert.deepEqual(c.gifts[8].aliases, []);
});
test('Özel isim, alternatif ad, kimlik ve platformdan bağımsız olay', () => {
  const raw = structuredClone(DEFAULTS);
  Object.assign(raw.gifts[0], {
    name: 'Bilet',
    aliases: ['Giriş'],
    giftId: 'join-1',
    testPrice: 3,
  });
  const c = sanitizeConfig(raw);
  for (const data of [{ giftName: 'Bilet' }, { giftName: 'giriş' }, { giftId: 'join-1' }]) {
    const e = fromBridge({ userId: 'demo', name: 'Ada', count: 2, coins: 6, ...data });
    assert.equal(e.count, 2);
    assert.equal(e.coins, 6);
    assert.equal(e.name, 'Ada');
    assert.equal(findGift(c, e).key, 'g1');
  }
  assert.equal(findGift(c, { giftName: 'Bilet', giftId: 'other' }), undefined);
  assert.deepEqual(sanitizeConfig(c), c);
});
test('Dokuz boş müzik alanı ve kullanıcı referansının kalıcılığı', () => {
  const c = sanitizeConfig({});
  const tracks = c.gifts.filter((g) => g.kind === 'music');
  assert.equal(tracks.length, 9);
  assert.ok(tracks.every((g) => !g.reference && !g.audio));
  tracks[0].reference = 'https://example.org/1';
  assert.deepEqual(sanitizeConfig(c), c);
});

test('Program adı boş bırakılınca varsayılan ad geri gelir', () => {
  assert.equal(sanitizeConfig({ programName: '  ' }).programName, 'Program İsmi Belirle');
  assert.equal(sanitizeConfig({ programName: '  Yeni Sahne ' }).programName, 'Yeni Sahne');
});
