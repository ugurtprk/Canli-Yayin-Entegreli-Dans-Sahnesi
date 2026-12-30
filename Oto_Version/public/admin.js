import { danslar } from './danslar.js';
const $ = (id) => document.getElementById(id);
const base = location.origin;
let loaded = null,
  dirty = false,
  page = 'dashboard',
  timer;
const el = (tag, cls, txt) => {
  let a = document.createElement(tag);
  if (cls) a.className = cls;
  if (txt !== undefined) a.textContent = txt;
  return a;
};
const num = (n) => new Intl.NumberFormat('tr-TR').format(n);
const dt = (ms) => (ms ? new Date(ms).toLocaleString('tr-TR') : '—');
async function api(url, data) {
  const r = await fetch(
    url,
    data === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        },
  );
  const out = await r.json();
  if (!r.ok) throw Error(out.error || 'İşlem başarısız');
  return out;
}
function toast(msg, error = false) {
  $('toast').textContent = msg;
  $('toast').classList.toggle('error', error);
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').hidden = true), 5000);
}
function safeCall(fn) {
  return async () => {
    try {
      await fn();
    } catch (err) {
      toast(err.message, true);
    }
  };
}
const titles = {
  stage: 'Sahne yönetimi',
  dashboard: 'Yayın durumu',
  gifts: 'Hediyeler & müzik',
  settings: 'Ayarlar',
  history: 'Geçmiş',
  test: 'Test ortamı',
};
for (const b of document.querySelectorAll('.nav'))
  b.addEventListener('click', () => {
    page = b.dataset.tab;
    document.querySelectorAll('.nav').forEach((n) => n.classList.toggle('active', n === b));
    document.querySelectorAll('.tab').forEach((n) => n.classList.toggle('active', n.id === page));
    $('pageTitle').textContent = titles[page];
    $('save').hidden = !['gifts', 'settings'].includes(page) && !dirty;
  });
$('obsLink').textContent = base + '/live';
$('openLive').onclick = () => window.open('/live', '_blank', 'noopener');
$('copyObs').onclick = safeCall(async () => {
  await navigator.clipboard.writeText(base + '/live');
  toast('OBS bağlantısı kopyalandı');
});
function mark() {
  dirty = true;
  $('save').hidden = false;
  $('save').textContent = 'Ayarları kaydet *';
}
function inputField(parent, title, value, change, type = 'text', attrs = {}) {
  let l = el('label', '', title),
    d = el('input');
  d.type = type;
  d.value = value ?? '';
  for (const [k, v] of Object.entries(attrs)) d.setAttribute(k, v);
  d.addEventListener('input', () => {
    change(type === 'number' ? Number(d.value) : d.value);
    mark();
  });
  l.append(d);
  parent.append(l);
  return d;
}
function selectField(parent, title, value, options, change) {
  let l = el('label', '', title),
    d = el('select');
  for (const [k, v] of options) {
    let o = el('option', '', v);
    o.value = k;
    d.append(o);
  }
  d.value = String(value);
  d.onchange = () => {
    change(d.value);
    mark();
  };
  l.append(d);
  parent.append(l);
}
async function upload(file) {
  const r = await fetch('/api/upload?name=' + encodeURIComponent(file.name), {
    method: 'POST',
    body: file,
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data.url;
}
function fileDuration(file) {
  return new Promise((resolve) => {
    const a = new Audio(),
      url = URL.createObjectURL(file);
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      resolve(v);
    };
    a.onloadedmetadata = () => finish(Number.isFinite(a.duration) ? a.duration : null);
    a.onerror = () => finish(null);
    a.src = url;
    setTimeout(() => finish(null), 5000);
  });
}
function previewPrice() {
  const key = $('testGift').value;
  const custom = key === 'other';
  const count = $('testCount');
  const coins = $('testCoins');
  count.parentElement.hidden = custom;
  coins.readOnly = !custom;
  coins.disabled = !custom;
  const gift = loaded.config.gifts.find((g) => g.key === key);
  const unit = gift?.testPrice || 0;
  const box = $('testPreview');
  box.replaceChildren();
  if (gift) {
    const img = el('img');
    img.src = gift.iconUrl;
    img.alt = gift.name;
    const action =
      gift.kind === 'music'
        ? gift.title
        : gift.kind === 'join'
          ? gift.minutes + ' dk katılım'
          : gift.kind === 'leader'
            ? 'Dans lideri'
            : '15 dk şov ve +15 dk katılım';
    box.append(
      img,
      el(
        'span',
        '',
        gift.name + ' · ID ' + (gift.giftId || '—') + ' · ' + unit + ' puan · ' + action,
      ),
    );
  }
  $('priceLabel').textContent = custom
    ? 'Toplam puan (sadece muhtarlık)'
    : 'Toplam puan · adet başına ' + unit;
  if (!custom) coins.value = unit * Number(count.value);
}
$('testGift').onchange = () => {
  if ($('testGift').value === 'other') $('testCoins').value = 1;
  previewPrice();
};
$('testCount').oninput = previewPrice;

function showProgramName(name) {
  document.title = name + ' · Yönetim';
  $('logoName').textContent = name;
  $('headerName').textContent = name;
  const words = name.split(' ');
  $('initials').textContent = (
    words.length > 1
      ? words.slice(0, 2).map((word) => Array.from(word)[0])
      : Array.from(name).slice(0, 2)
  )
    .join('')
    .toLocaleUpperCase('tr-TR');
}
function drawConfig() {
  if (!loaded) return;
  const config = loaded.config;
  $('joinConfig').replaceChildren();
  $('musicConfig').replaceChildren();
  $('testGift').replaceChildren();
  for (const g of config.gifts) {
    const card = el('article', 'gift-card'),
      ico = el('div', 'icon', g.icon),
      right = el('div'),
      h = el(
        'h3',
        '',
        g.name +
          ' · ' +
          { join: 'Katılım', leader: 'Dans lideri', show: '15 dk şov ve ek süre', music: g.title }[
            g.kind
          ],
      ),
      grid = el('div', 'form-grid');
    if (g.iconUrl) {
      ico.textContent = '';
      const i = el('img');
      i.src = g.iconUrl;
      i.alt = g.name;
      ico.append(i);
    }
    right.append(h, grid);
    inputField(grid, 'Hediye adı', g.name, (v) => (g.name = v));
    inputField(grid, 'Hediye ID (opsiyonel)', g.giftId, (v) => (g.giftId = v));
    inputField(grid, 'Birim test puanı', g.testPrice, (v) => (g.testPrice = v), 'number', {
      min: 1,
      max: 1000000,
    });
    inputField(
      grid,
      'Ad eşleşmesi için birim puan (0 = filtre yok)',
      g.expectedCoins,
      (v) => (g.expectedCoins = v),
      'number',
      { min: 0 },
    );
    inputField(
      grid,
      'Alternatif isimler (virgülle)',
      g.aliases.join(', '),
      (v) =>
        (g.aliases = v
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)),
    );
    if (g.kind === 'join') {
      inputField(grid, 'Katılım süresi (dk)', g.minutes, (v) => (g.minutes = v), 'number', {
        min: 1,
        max: 1440,
      });
      selectField(
        grid,
        'Sıra önceliği',
        g.priority,
        [
          ['true', 'Öncelikli'],
          ['false', 'Normal'],
        ],
        (v) => (g.priority = v === 'true'),
      );
    }
    if (g.kind === 'music') {
      inputField(grid, 'Şarkı adı', g.title, (v) => (g.title = v), 'text', { maxlength: 90 });
      selectField(
        grid,
        'Dans türü',
        g.dance,
        danslar,
        (v) => (g.dance = v),
      );
      inputField(grid, 'Animasyon BPM (yaklaşık)', g.bpm, (v) => (g.bpm = v), 'number', {
        min: 40,
        max: 240,
      });
      const dur = inputField(
        grid,
        'Müzik süresi (sn)',
        g.duration,
        (v) => (g.duration = v),
        'number',
        { min: 10, max: 3600 },
      );
      inputField(
        grid,
        'Referans bağlantısı (isteğe bağlı)',
        g.reference,
        (v) => (g.reference = v.trim()),
        'url',
        { placeholder: 'https://…', maxlength: 2048 },
      );
      right.append(
        el(
          'small',
          '',
          'Kendi YouTube veya kaynak bağlantınızı yazın. Ses için ayrıca dosya yükleyin.',
        ),
      );
      if (g.reference) {
        const link = el('a', '', 'Kaydedilen referansı aç ↗');
        link.href = g.reference;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        right.append(link);
      }
      const row = el('div', 'upload-row'),
        f = el('input');
      f.type = 'file';
      f.accept = 'audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac';
      const stat = el('span', '', g.audio ? 'Ses dosyası hazır' : 'Ses dosyası yüklenmedi');
      f.onchange = safeCall(async () => {
        const file = f.files[0];
        if (!file) return;
        stat.textContent = 'Yükleniyor…';
        const duration = await fileDuration(file);
        if (!duration) throw Error('Ses dosyası okunamadı. MP3 veya WAV deneyin.');
        g.audio = await upload(file);
        g.duration = Math.max(10, Math.round(duration));
        dur.value = g.duration;
        stat.textContent = 'Hazır: ' + file.name;
        mark();
        toast('Ses dosyası eklendi. Ayarları kaydet.');
      });
      row.append(f, stat);
      right.append(row);
    }
    const iconRow = el('div', 'upload-row'),
      iconFile = el('input'),
      stat = el('span', '', '');
    iconFile.type = 'file';
    iconFile.accept = 'image/png,image/webp,image/jpeg';
    iconFile.onchange = safeCall(async () => {
      if (!iconFile.files[0]) return;
      g.iconUrl = await upload(iconFile.files[0]);
      ico.textContent = '';
      const img = el('img');
      img.src = g.iconUrl;
      img.alt = g.name;
      ico.append(img);
      stat.textContent = 'Hediye görseli yüklendi';
      mark();
    });
    iconRow.append(el('span', '', 'Hediye simgesi (isteğe bağlı)'), iconFile, stat);
    right.append(iconRow);
    card.append(ico, right);
    $(g.kind === 'music' ? 'musicConfig' : 'joinConfig').append(card);
    let opt = el('option', '', g.name + (g.kind === 'music' ? ' → ' + g.title : ''));
    opt.value = g.key;
    $('testGift').append(opt);
  }
  const other = el('option', '', 'Listede olmayan hediye');
  other.value = 'other';
  $('testGift').append(other);
  previewPrice();
  for (const [id, key] of [
    ['programName', 'programName'],
    ['bridgeInput', 'bridge'],
    ['enabled', 'enabled'],
    ['volume', 'volume'],
    ['delay', 'delay'],
    ['shuffle', 'shuffle'],
    ['quality', 'quality'],
    ['safeRight', 'safeRight'],
    ['safeBottom', 'safeBottom'],
  ]) {
    $(id).value = String(config[key]);
    $(id).oninput = () => {
      const v = $(id).value;
      config[key] =
        key === 'enabled' || key === 'shuffle'
          ? v === 'true'
          : ['volume', 'delay', 'safeRight', 'safeBottom'].includes(key)
            ? Number(v)
            : v;
      mark();
    };
  }
}
$('save').onclick = safeCall(async () => {
  const result = await api('/api/config', loaded.config);
  loaded.config = result.config;
  showProgramName(result.config.programName);
  dirty = false;
  $('save').textContent = 'Ayarları kaydet';
  $('save').hidden = !['gifts', 'settings'].includes(page);
  drawConfig();
  toast('Ayarlar kaydedildi');
});
function rows(node, items, empty) {
  node.replaceChildren(
    ...(items.length
      ? items.map(([name, val]) => {
          let row = el('div', 'list-row');
          row.append(el('span', '', name), el('span', '', val));
          return row;
        })
      : [el('span', 'muted', empty)]),
  );
}
function display(a) {
  const s = a.state;
  $('statActive').textContent = s.active.length + '/14';
  $('statQueue').textContent = s.queueLength;
  $('statMayor').textContent = s.mayor?.name || '—';
  $('statMode').textContent =
    (s.mode === 'test' ? 'Test' : 'Gerçek') + (s.paused ? ' · Duraklatıldı' : '');
  $('bridgeBadge').textContent = '● ' + a.bridge.status;
  $('bridgeStatus').textContent = a.bridge.status;
  $('bridgeStatus').classList.toggle('offline', a.bridge.status !== 'yerel bağlantı açık');
  $('bridgeDetail').textContent =
    a.bridge.lastError ||
    (a.bridge.lastEvent ? 'Son hediye: ' + dt(a.bridge.lastEvent) : 'Henüz hediye olayı yok');
  $('sessionInfo').textContent =
    'Oturum: ' + s.id.slice(0, 8) + ' • ' + (s.paused ? 'Duraklatıldı' : 'Aktif');
  $('nowPlaying').textContent = s.track?.audio ? s.track.title : 'Ses dosyası eklenmedi';
  $('pendingSong').textContent = s.pending
    ? 'Sıradaki: ' +
      s.pending.title +
      ' • ' +
      Math.max(0, Math.ceil((s.pending.at - s.now) / 1000)) +
      ' sn'
    : '';
  let ready = a.config.gifts.filter((g) => g.kind === 'music' && g.audio).length;
  $('musicReady').textContent =
    ready +
    '/9 ses dosyası hazır. ' +
    (ready === 9 ? '' : 'Eksik şarkılara ses dosyası yüklenmeli.');
  rows(
    $('queueList'),
    a.fullQueue.map((q, i) => [
      `${i + 1}. ${q.priority ? '★ ' : ''}${q.name}`,
      `${Math.round(q.duration / 60)} dk`,
    ]),
    'Bekleyen yok',
  );
  rows(
    $('ranking'),
    a.ranking.slice(0, 10).map((q, i) => [`${i + 1}. ${q.name}`, num(q.coins) + ' puan']),
    'Puan yok',
  );
  $('giftLogs').replaceChildren(
    ...a.logs.slice(0, 200).map((l) => {
      let row = el('tr');
      for (const v of [
        dt(l.at),
        l.name,
        `${l.giftName}${l.giftId ? ' (#' + l.giftId + ')' : ''}`,
        l.count,
        l.coins === null ? 'Bilinmiyor' : num(l.coins),
        l.result,
      ])
        row.append(el('td', '', String(v)));
      return row;
    }),
  );
  rows(
    $('historyList'),
    a.history.map((h) => [
      `${dt(h.startedAt)} · ${h.mode === 'test' ? 'Test' : 'Gerçek'}`,
      h.mayor?.name || 'Muhtar yok',
    ]),
    'Önceki yayın yok',
  );
  $('restoreLive').hidden = !a.hasSuspended || s.mode !== 'test';
  $('sendTest').disabled = s.mode !== 'test';
  $('fillTest').disabled = s.mode !== 'test';
}
async function refresh() {
  try {
    const next = await api('/api/admin');
    showProgramName(next.config.programName);
    if (loaded && !dirty) {
      loaded.config.programName = next.config.programName;
      $('programName').value = next.config.programName;
    }
    if (!loaded) {
      loaded = next;
      drawConfig();
    } else {
      next.config = loaded.config;
      loaded = next;
    }
    display(next);
    drawStage(next.state);
  } catch (err) {
    $('bridgeBadge').textContent = '● Sunucu bağlantısı yok';
    $('bridgeStatus').classList.add('offline');
    $('bridgeStatus').textContent = 'Sunucu bağlantısı yok';
    console.error(err);
  }
}
async function action(name, confirmText) {
  if (confirmText && !confirm(confirmText)) return;
  await api('/api/session', { action: name });
  toast('Oturum güncellendi');
  await refresh();
}
$('newLive').onclick = safeCall(() =>
  action(
    'new-live',
    'Yeni gerçek yayın başlatılsın mı? Mevcut oturum arşivlenir ve puanlar sıfırlanır.',
  ),
);
$('newTest').onclick = safeCall(() =>
  action(
    'new-test',
    'Yeni test yayını başlatılsın mı? Varsa gerçek oturum duraklatılıp korunur; test verileri ayrıdır.',
  ),
);
$('pause').onclick = safeCall(() =>
  action('pause', 'Gerçek yayın açıksa yeni hediyeler işlenmez. Duraklatılsın mı?'),
);
$('restoreLive').onclick = safeCall(() => action('restore-live'));
$('resume').onclick = safeCall(() => action('resume'));
$('sendTest').onclick = safeCall(async () => {
  const r = await api('/api/test', {
    name: $('testName').value,
    key: $('testGift').value,
    count: Number($('testCount').value),
    coins: $('testGift').value === 'other' ? Number($('testCoins').value) : undefined,
  });
  $('testStatus').textContent = r.row?.result || r.reason;
  await refresh();
});
$('fillTest').onclick = safeCall(async () => {
  for (let i = 1; i <= 20; i++)
    await api('/api/test', {
      name: 'Misafir' + String(i).padStart(2, '0'),
      key: 'g1',
      count: 1,
      coins: 5,
    });
  toast('20 test hediyesi işlendi');
  await refresh();
});
window.addEventListener('beforeunload', (e) => {
  if (dirty) e.preventDefault();
});
refresh();
setInterval(refresh, 2000);

let stageBusy = false;
const confirmBox = $('stageConfirm');
const stageRows = Array.from({ length: 14 }, (_, i) => {
  const row = el('li');
  const name = el('strong'),
    kind = el('small'),
    clock = el('span');
  const remove = el('button', '', 'Çıkart');
  row.append(el('b', '', String(i + 1).padStart(2, '0')), name, kind, clock, remove);
  $('stageList').append(row);
  return { row, name, kind, clock, remove };
});

function drawStage(s) {
  const people = s.active.slice();
  const head = people.findIndex((p) => p.userId === s.leader);
  if (head > 0) people.unshift(...people.splice(head, 1));
  const full = people.length >= stageRows.length;
  $('stageCount').textContent = 'Dans sırası · ' + people.length + '/14';
  $('stageAdd').disabled = stageBusy || full;
  $('stageHint').textContent = [
    s.mode === 'test' ? 'Test yayını' : 'Gerçek oturum',
    s.paused ? 'Duraklatıldı' : '',
    full
      ? 'Sahne dolu. Yer açıldığında sıradaki kişi katılır.'
      : 'Manuel ekleme hediye veya muhtarlık puanı oluşturmaz.',
  ]
    .filter(Boolean)
    .join(' · ');
  stageRows.forEach(({ row, name, kind, clock, remove }, i) => {
    const p = people[i];
    row.classList.toggle('vacant', !p);
    name.textContent = p ? p.name : 'Boş';
    kind.textContent = !p
      ? ''
      : p.showUntil > s.now
        ? 'Şovda'
        : p.userId === s.leader
          ? 'Dans lideri'
          : p.manual
            ? 'Manuel'
            : s.mode === 'test'
              ? 'Test'
              : 'Katılımcı';
    const seconds = p ? Math.max(0, Math.ceil((p.endAt - s.now) / 1000)) : 0;
    clock.textContent = p
      ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
      : '—';
    remove.disabled = !p || stageBusy;
    remove.onclick = !p
      ? null
      : () => {
          $('stageQuestion').textContent =
            '“' + p.name + '” adlı kişiyi çıkartmak istediğinize emin misiniz?';
          $('stageDetail').textContent =
            'Kalan süre silinir. Bekleyen varsa sıradaki kişi katılır. Muhtarlık puanı korunur.';
          $('stageYes').onclick = () => {
            confirmBox.close();
            sendStage({ action: 'remove', session: s.id, userId: p.userId, joinedAt: p.joinedAt });
          };
          confirmBox.showModal();
        };
  });
}
$('stageNo').onclick = () => confirmBox.close();
$('stageForm').onsubmit = (event) => {
  event.preventDefault();
  if (loaded)
    sendStage({
      action: 'add',
      session: loaded.state.id,
      name: $('stageName').value.trim(),
      minutes: Number($('stageMinutes').value),
    });
};
async function sendStage(data) {
  if (stageBusy) return;
  stageBusy = true;
  $('stageAdd').disabled = true;
  try {
    await api('/api/stage', data);
    if (data.action === 'add') {
      $('stageName').value = '';
      $('stageName').focus();
    }
    toast(data.action === 'add' ? 'Karakter eklendi' : 'Katılımcı çıkarıldı');
  } catch (err) {
    toast(err.message, true);
  } finally {
    stageBusy = false;
    await refresh();
  }
}
