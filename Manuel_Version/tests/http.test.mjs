import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
test('Temiz kurulum, müzik ayarları, manuel panel ve yayın bağlantısı', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kasaba-check-'));
  const cwd = dir;
  for (const f of ['engine.mjs', 'music.mjs', 'http.mjs', 'server.mjs', 'public'])
    fs.cpSync(new URL('../' + f, import.meta.url), path.join(cwd, f), { recursive: true });
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise((r) => probe.close(r));
  const env = { ...process.env, PORT: String(port) };
  delete env.KASABA_DATA;
  let child = spawn(process.execPath, ['server.mjs'], { cwd, env });
  try {
    await Promise.race([
      once(child.stdout, 'data'),
      once(child, 'exit').then(() => {
        throw Error('Sunucu açılamadı');
      }),
    ]);
    const api = (p, x) =>
      fetch('http://127.0.0.1:' + port + p, x ? { method: 'POST', body: JSON.stringify(x) } : {});
    const defaultSettings = (await (await api('/api/state')).json()).settings;
    assert.deepEqual(defaultSettings, {
      obsText: '',
      programName: 'Program İsmi Belirle',
      leaderName: 'Hediye 1',
      showName: 'Hediye 2',
      quality: 'high',
    });
    const custom = {
      obsText: 'A',
      programName: 'Dans',
      leaderName: 'Lider',
      showName: 'Sahne',
      quality: 'low',
    };
    assert.deepEqual((await (await api('/api/settings', custom)).json()).settings, custom);
    assert.deepEqual(
      (await (await api('/api/settings', { programName: '  ' })).json()).settings,
      defaultSettings,
    );
    for (const name of ['1', '2']) {
      const icon = await api('/icons/' + name + '.svg');
      assert.equal(icon.headers.get('content-type'), 'image/svg+xml');
      assert.deepEqual(
        Buffer.from(await icon.arrayBuffer()),
        fs.readFileSync(path.join(cwd, 'public/icons', name + '.svg')),
      );
    }
    const initial = await (await api('/api/admin')).json();
    assert.equal(initial.config.tracks.length, 9);
    assert.ok(initial.config.tracks.every((t) => !t.audio && !t.reference));
    const info = {
      slot: 0,
      title: 'Deneme',
      reference: 'https://example.org/a',
      bpm: 120,
      dance: 'dans2',
    };
    assert.equal((await api('/api/music', { ...info, reference: 'bad' })).status, 400);
    assert.equal((await api('/api/music', info)).status, 200);
    assert.equal(
      (await api('/api/upload?slot=0&duration=60&name=sample.mp3', 'fixture')).status,
      200,
    );
    const { state } = await (await api('/api/admin')).json();
    assert.equal(state.track.title, info.title);
    for (const route of [
      '/live',
      '/admin',
      '/live.css',
      '/live.js',
      '/scene.js',
      '/admin.js',

      state.track.audio,
    ])
      assert.equal((await api(route)).status, 200);
    await api('/api/track-ended', { serial: state.track.serial + 1 });
    assert.equal((await api('/api/stage', { key: 'heart', count: 1 })).status, 400);
    const run = async (x) => (await api('/api/stage', x)).json();
    const a = (await run({ action: 'add', name: 'Ada', minutes: 10 })).active[0];
    assert.equal((await run({ action: 'leader', userId: a.userId })).leader, a.userId);
    assert.equal(
      (await run({ action: 'show', userId: a.userId })).active[0].endAt,
      a.endAt + 900000,
    );
    assert.equal((await (await api('/api/state')).json()).active.length, 1);
    for (let i = 1; i < 17; i++) await run({ action: 'add', name: 'Test' + i, minutes: 4 });
    const q = await run({ action: 'enqueue', name: 'Sıradaki', minutes: 7 });
    assert.equal(q.queue.length, 1);
    child.kill();
    await once(child, 'exit');
    child = spawn(process.execPath, ['server.mjs'], { cwd, env });
    await once(child.stdout, 'data');
    const restored = await (await api('/api/state')).json();
    assert.equal(restored.queue[0].minutes, 7);
    const next = await run({ action: 'remove', userId: a.userId });
    assert.equal(next.active.length, 17);
    assert.equal(next.active.at(-1).name, 'Sıradaki');
    assert.equal(next.queue.length, 0);
    assert.equal(next.active.at(-1).endAt - next.active.at(-1).joinedAt, 420000);
    assert.equal((await run({ action: 'reset' })).active.length, 0);
    assert.equal((await api('/api/session', { action: 'new-test' })).status, 404);
  } finally {
    child.kill();
    if (child.exitCode === null && child.signalCode === null) await once(child, 'exit');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
