import { danslar } from './danslar.js';
import { createScene } from './scene.js';

const $ = (id) => document.getElementById(id);
const scene = createScene($('scene'));
const muted = new URLSearchParams(location.search).get('mute') === '1';

let s = null;
let stamp = performance.now();
let catalogSig = '';
let trackSerial = null;
let audioPath = '';
let paused = false;
let audio = null;
let fadeTimer = null;
let unlock = false;

const short = (value) => {
  const chars = Array.from(value || '');
  return chars.length > 12 ? chars.slice(0, 12).join('') + '..' : chars.join('');
};
const format = (n) => new Intl.NumberFormat('tr-TR').format(n);
const danceNames = Object.fromEntries(danslar);

function el(tag, cls, txt) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (txt !== undefined) node.textContent = txt;
  return node;
}

// Hediye seçeneklerini yalnızca katalog değiştiğinde yeniden çiz.
function gifts(g) {
  const key = JSON.stringify(g);
  if (key === catalogSig) return;
  catalogSig = key;

  for (const id of ['musicOptions', 'joinOptions']) {
    $(id).replaceChildren();
  }

  for (const item of g) {
    const row = el('div', 'gift-row');
    const ico = el('div', 'gift-ico');
    const txt = el('div', 'gift-text');

    if (item.iconUrl) {
      const im = el('img');
      im.src = item.iconUrl;
      im.alt = item.name;
      ico.append(im);
    } else {
      ico.textContent = item.icon;
    }

    const name = item.kind === 'music' ? item.title : item.name;
    const description =
      item.kind === 'music'
        ? item.name
        : item.kind === 'show'
          ? 'Şov · +15 dk'
          : item.kind === 'leader'
            ? 'Dans Lideri'
            : `${item.minutes} dk${item.priority ? ' • öncelikli' : ''}`;

    txt.append(el('strong', '', name), el('small', '', description));
    row.dataset.key = item.key;
    row.append(ico, txt);
    $(item.kind === 'music' ? 'musicOptions' : 'joinOptions').append(row);
  }
}

// Eski ve yeni ses arasında kısa bir yumuşak geçiş yap.
function fade(old, next, target) {
  clearInterval(fadeTimer);
  const start = performance.now();
  const initial = old?.volume ?? 0;

  fadeTimer = setInterval(() => {
    const p = Math.min(1, (performance.now() - start) / 700);
    if (old) old.volume = initial * (1 - p);
    if (next) next.volume = target * p;

    if (p >= 1) {
      clearInterval(fadeTimer);
      fadeTimer = null;
      if (old) {
        old.pause();
        old.src = '';
      }
    }
  }, 35);
}

async function playAudio(a) {
  if (muted) return;
  try {
    await a.play();
    unlock = false;
  } catch (err) {
    // Tarayıcı otomatik oynatmayı engellerse yayın görüntüsüne düğme ekleme.
    // Operatör ekrana tıklayarak sesi etkinleştirebilir.
    unlock = true;
    console.info('Ses başlatılamadı; otomatik oynatma engellenmiş olabilir.', err.name);
  }
}

function notifyTrackEnded(a, serial) {
  if (a !== audio || serial !== s?.track?.serial) return;
  fetch('/api/track-ended', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ serial }),
  }).catch(console.error);
}

function audioSync() {
  if (muted || !s?.track) return;
  const tr = s.track;

  if (tr.serial !== trackSerial || audioPath !== tr.audio) {
    audioPath = tr.audio;
    trackSerial = tr.serial;
    const old = audio;
    audio = null;

    if (tr.audio) {
      const a = new Audio(tr.audio);
      a.preload = 'auto';
      a.volume = 0;
      audio = a;
      const serial = tr.serial;

      a.addEventListener('loadedmetadata', () => {
        if (a !== audio) return;
        try {
          a.currentTime = Math.min(
            Math.max(0, (s.now - tr.startAt) / 1000),
            Math.max(0, a.duration - 0.05),
          );
        } catch {
          // Başlangıç konumu desteklenmiyorsa normal oynatmaya devam et.
        }
        if (!s.paused) playAudio(a);
      });

      a.addEventListener('error', () => notifyTrackEnded(a, serial));
      a.addEventListener('ended', () => notifyTrackEnded(a, serial));
      fade(old, a, s.volume / 100);
    } else {
      fade(old, null, 0);
    }
  } else if (audio && !fadeTimer) {
    audio.volume = s.volume / 100;
  }

  if (audio && s.paused && !paused) audio.pause();
  if (audio && !s.paused && paused && !unlock) playAudio(audio);
  paused = s.paused;
}

// Normal tarayıcı veya OBS Interact ekranında bir kez tıklamak yeterli.
// Sessiz yönetim paneli önizlemelerinde bu işlem devre dışı kalır.
document.addEventListener('click', () => {
  if (muted || !audio || !audio.paused || s?.paused) return;
  audio.volume = (s?.volume ?? 65) / 100;
  playAudio(audio);
});

function render(next) {
  if (next.programName !== s?.programName) {
    document.title = next.programName + ' · Yayın';
    const title = $('liveName');
    title.textContent = next.programName;
    title.style.fontSize =
      Math.min(5.6, Math.max(2.6, 80 / Array.from(next.programName).length)) + 'cqw';
  }
  s = next;
  stamp = performance.now();
  $('broadcast').style.paddingRight = `calc(var(--u) * ${s.safeRight ?? 4.2})`;
  $('broadcast').style.paddingBottom = `calc(var(--u) * ${s.safeBottom ?? 3.2})`;

  scene.setState(s);
  gifts(s.gifts);

  $('capacity').textContent = `${s.active.length} / 14`;
  $('mayorName').textContent = s.mayor?.name || 'Henüz yok';
  $('mayorCoins').textContent = s.mayor ? `${format(s.mayor.coins)} puan` : '—';
  $('empty').hidden = s.active.length > 0;

  const lead = s.active.find((a) => a.userId === s.leader);
  $('leader').textContent = lead ? `♛ ${short(lead.name)}` : '';
  $('test').hidden = s.mode !== 'test';
  $('queueCount').textContent = `${s.queueLength} bekliyor`;

  $('queue').replaceChildren(
    ...Array.from({ length: 6 }, (_, i) => {
      const row = el('div', 'queue-item');
      const q = s.queue[i];
      row.append(
        el('b', '', `${i + 1}.`),
        el('span', '', q ? `${q.priority ? '★ ' : ''}${short(q.name)}` : '—'),
      );
      return row;
    }),
  );

  $('trackName').textContent = s.track?.audio ? s.track.title : 'Ses dosyası eklenmedi';
  $('trackLabel').textContent = s.track?.audio ? 'ŞU AN ÇALAN' : 'SAHNE';
  $('trackMode').textContent = s.track
    ? `${danceNames[s.track.dance]}${s.paused ? ' • duraklatıldı' : ''}`
    : '';

  audioSync();
  update();
}

function update() {
  if (!s) return;
  const now = s.paused ? s.now : s.now + performance.now() - stamp;
  $('pending').hidden = !s.pending;
  if (s.pending) {
    const countdown = Math.max(0, Math.ceil((s.pending.at - now) / 1000));
    $('pending').textContent = `Sıradaki: ${s.pending.title} · ${countdown} sn`;
  }
}

const event = new EventSource('/events');
event.onmessage = (e) => {
  try {
    render(JSON.parse(e.data));
    $('status').style.color = '#8cddab';
  } catch (err) {
    console.error(err);
  }
};
event.onerror = () => {
  $('status').style.color = '#ff9b91';
};

setInterval(update, 250);
