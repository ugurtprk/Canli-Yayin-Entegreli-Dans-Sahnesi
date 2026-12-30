import { waitingRenderer } from './queue.js';
import { createScene } from './scene.js';

const $ = (id) => document.getElementById(id);
const scene = createScene($('scene'));
const muted = new URLSearchParams(location.search).get('mute') === '1';

let s = null;
let trackSerial = null;
let audio = null;
let fadeTimer = null;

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
  } catch (err) {
    // Tarayıcı otomatik oynatmayı engellerse yayın görüntüsüne düğme ekleme.
    // Operatör ekrana tıklayarak sesi etkinleştirebilir.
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

  if (tr.serial !== trackSerial) {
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
        playAudio(a);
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
}

// Normal tarayıcı veya OBS Interact ekranında bir kez tıklamak yeterli.
// Sessiz yönetim paneli önizlemelerinde bu işlem devre dışı kalır.
document.addEventListener('click', () => {
  if (muted || !audio || !audio.paused) return;
  audio.volume = (s?.volume ?? 65) / 100;
  playAudio(audio);
});
const showWaiting = waitingRenderer(document);
const feed = new EventSource('/events');
feed.onmessage = (e) => {
  s = JSON.parse(e.data);
  for (const i of [1, 2]) {
    const img = $('gift' + i);
    if (img.getAttribute('src') !== s.icons[i]) img.src = s.icons[i];
  }
  const { programName, leaderName, showName, quality } = s.settings;
  document.title = programName + ' · Yayın';
  $('brand').textContent = programName;
  $('brand').style.fontSize = Math.min(5.4, 105 / programName.length) + 'cqw';
  $('leaderName').textContent = leaderName;
  $('showName').textContent = showName;
  scene.setState({ ...s, quality });
  showWaiting(s.queue || []);
  $('count').textContent = s.active.length + ' / ' + s.max;
  audioSync();
};
