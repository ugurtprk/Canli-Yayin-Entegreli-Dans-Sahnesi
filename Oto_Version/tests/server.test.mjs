import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn) {
  for (let i = 0; i < 70; i++) {
    try {
      let v = await fn();
      if (v) return v;
    } catch {}
    await delay(100);
  }
  throw Error('Zaman aşımı');
}
function frame(obj) {
  const b = Buffer.from(JSON.stringify(obj));
  return b.length < 126
    ? Buffer.concat([Buffer.from([0x81, b.length]), b])
    : Buffer.concat([Buffer.from([0x81, 126, b.length >> 8, b.length & 255]), b]);
}
test('HTTP, local bridge, restart persistence, isolated test and restore', async () => {
  let data = fs.mkdtempSync(path.join(os.tmpdir(), 'kasaba-'));
  let peer, child;
  const mock = http.createServer();
  mock.on('upgrade', (req, socket) => {
    const accept = createHash('sha1')
      .update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
      .digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' +
        accept +
        '\r\n\r\n',
    );
    peer = socket;
    socket.on('error', () => {});
    socket.on('close', () => {
      if (peer === socket) peer = null;
    });
  });
  mock.listen(0, '127.0.0.1');
  await once(mock, 'listening');
  const bridgePort = mock.address().port;
  const tempPort = http.createServer();
  tempPort.listen(0, '127.0.0.1');
  await once(tempPort, 'listening');
  const port = tempPort.address().port;
  await new Promise((r) => tempPort.close(r));
  let url = 'http://127.0.0.1:' + port;
  const get = async (p) => (await fetch(url + p)).json();
  const post = async (p, x) => {
    const r = await fetch(url + p, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(x),
    });
    if (!r.ok) throw Error(await r.text());
    return r.json();
  };
  let errors = '';
  function start() {
    child = spawn(process.execPath, ['server.mjs'], {
      cwd: new URL('..', import.meta.url),
      env: { ...process.env, PORT: String(port), KASABA_DATA: data },
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    child.stderr.on('data', (d) => (errors += d));
  }
  async function stop() {
    let p = child;
    if (p && !p.killed && p.exitCode === null) {
      p.kill('SIGTERM');
      await once(p, 'exit');
    }
    child = null;
  }
  try {
    start();
    const a = await waitFor(() => get('/api/admin'));
    assert.equal((await fetch(url + '/live')).status, 200);
    assert.equal((await fetch(url + '/admin')).status, 200);
    const config = {
      ...a.config,
      programName: 'Örnek Yayın',
      enabled: true,
      bridge: `ws://127.0.0.1:${bridgePort}/`,
    };
    await post('/api/config', config);
    await waitFor(() => peer);
    peer.write(
      frame({
        event: 'gift',
        data: {
          userId: '123',
          nickname: 'GerçekKişi',
          giftName: 'Hediye 1',
          giftId: 'demo-1',
          giftType: 1,
          repeatEnd: true,
          repeatCount: 2,
          diamondCount: 5,
          groupId: 'g1',
        },
      }),
    );
    await waitFor(async () => {
      const b = await get('/api/admin');
      return b.state.active.length === 1 && b.state.mayor?.coins === 10;
    });
    await post('/api/session', { action: 'new-test' });
    await post('/api/test', { name: 'test', key: 'g1', coins: 10, count: 1 });
    assert.equal((await get('/api/state')).mode, 'test');
    const fixed = await post('/api/test', { name: 'test2', key: 's3', coins: 3000, count: 2 });
    assert.equal(fixed.row.coins, 2);
    const other = await post('/api/test', { name: 'other', key: 'other', coins: 3012, count: 3 });
    assert.equal(other.row.coins, 3012);
    const testState = await get('/api/state');
    assert.equal(testState.active.length, 1);
    assert.equal(testState.mayor.name, 'other');
    assert.equal(testState.pending.key, 's3');
    for (const g of config.gifts) {
      const icon = await fetch(url + g.iconUrl);
      assert.equal(icon.headers.get('content-type'), 'image/svg+xml');
      assert.match(await icon.text(), /^<svg /);
      const r = await post('/api/test', { name: 'pilot', key: g.key, count: 1 });
      assert.equal(r.row.giftId, g.giftId);
      assert.equal(r.row.coins, g.testPrice);
      const state = await get('/api/state');
      if (g.kind === 'music') assert.equal(state.pending.key, g.key);
      if (g.kind === 'leader') assert.equal(state.leader, 'test:pilot');
      if (g.kind === 'show') {
        const p = state.active.find((a) => a.name === 'pilot');
        assert.equal(p.duration, 153 * 60);
        assert.equal(p.showUntil - p.showStart, 900000);
      }
    }
    await post('/api/session', { action: 'restore-live' });
    assert.equal((await get('/api/state')).active[0].name, 'GerçekKişi');
    await stop();
    start();
    const restored = await waitFor(() => get('/api/state'));
    assert.equal(restored.active[0].name, 'GerçekKişi');
    assert.equal(restored.programName, 'Örnek Yayın');
    assert.equal(restored.mayor.coins, 10);
    assert.ok(fs.readFileSync(path.join(data, 'gifts.jsonl'), 'utf8').includes('GerçekKişi'));
    const res = await fetch(url + '/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.equal(res.status, 409);
    assert.equal(errors, '');
  } finally {
    await stop();
    peer?.destroy();
    mock.close();
    fs.rmSync(data, { recursive: true, force: true });
  }
});
