import { danslar } from './danslar.js';
const $ = (id) => document.getElementById(id);
const el = (tag, label) => {
  const e = document.createElement(tag);
  e.textContent = label;
  return e;
};
let busy = false,
  last = '';
const report = (t) => ($('msg').textContent = t);
async function send(path, data) {
  const r = await fetch('/api/' + path, {
    method: 'POST',
    body: data instanceof File ? data : JSON.stringify(data),
  });
  const x = await r.json();
  if (!r.ok) throw Error(x.error);
  return x;
}
async function act(data) {
  if (busy) return;
  busy = true;
  try {
    const s = await send('stage', data);
    render(s);
    if (data.action === 'add') {
      $('name').value = '';
      $('name').focus();
    }
    if (data.action === 'enqueue') {
      $('waitingName').value = '';
      $('waitingName').focus();
      const n = data.name.trim().replace(/^@/, '').trim();
      const pos = s.queue.findIndex((p) => p.name === n);
      report(
        pos < 0
          ? n + ' boş yer olduğu için hemen katıldı.'
          : n + ' sıraya eklendi • ' + (pos + 1) + '. sıra',
      );
      return;
    }
    report(
      {
        dequeue: 'Sıradan çıkarıldı.',
        add: 'Katılımcı eklendi.',
        remove: 'Katılımcı çıkarıldı.',
        leader: 'Dans lideri değişti.',
        show: 'Şov ve katılım süresi uzatıldı.',
        stop: 'Şov sona erdi. Ek süre korundu.',
        reset: 'Sahne temizlendi.',
      }[data.action],
    );
  } catch (e) {
    report(e.message);
  } finally {
    busy = false;
  }
}
$('add').onsubmit = (e) => {
  e.preventDefault();
  act({ action: 'add', name: $('name').value, minutes: Number($('mins').value) });
};
$('enqueue').onsubmit = (e) => {
  e.preventDefault();
  act({
    action: 'enqueue',
    name: $('waitingName').value,
    minutes: Number($('waitingMinutes').value),
  });
};
let previousQueue = null;
$('reset').onclick = () => {
  if (confirm('Sahnedeki ve bekleyen herkes çıkarılsın mı?')) act({ action: 'reset' });
};
const clock = (ms) => {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
};
let lastSettings = '';
function render(s) {
  for (const i of [1, 2]) {
    const preview = $('preview' + i);
    if (!(i in pendingImages) && preview.getAttribute('src') !== s.icons[i])
      preview.src = s.icons[i];
  }
  const key = JSON.stringify(s.settings);
  if (key !== lastSettings) {
    lastSettings = key;
    for (const [name, value] of Object.entries(s.settings)) $(name).value = value;
    $('obsUrl').textContent = s.settings.obsText || defaultObs;
    $('brand').textContent = s.settings.programName;
    document.title = s.settings.programName + ' · Manuel';
    $('leaderText').textContent = s.settings.leaderName;
    $('showText').textContent = s.settings.showName;
  }
  $('total').textContent = s.active.length + ' / ' + s.max;
  $('submit').disabled = s.active.length >= s.max;
  const sig = JSON.stringify([s.active, s.leader, s.queue, key]);
  if (previousQueue) {
    const joined = previousQueue.filter((q) => s.active.some((p) => p.userId === q.userId));
    if (joined.length)
      report(
        'Sıradan katıldı • ' + joined.map((p) => p.name + ' (' + p.minutes + ' dk)').join(', '),
      );
  }
  previousQueue = s.queue;
  if (last !== sig) {
    last = sig;
    $('hint').textContent =
      s.active.length === s.max
        ? 'Yer açılınca ilk kişi otomatik katılır. Süre sahnede başlar.'
        : 'Boş yer var. Sıraya yazdığın kişi hemen katılır.';
    $('waitingCount').textContent = s.queue.length + ' kişi';
    const queue = $('queue');
    queue.replaceChildren();
    s.queue.forEach((p, i) => {
      const row = el('div', '');
      row.className = 'row';
      const who = el('div', p.name);
      who.className = 'who';
      const remove = el('button', 'Sıradan çıkar');
      remove.onclick = () => {
        if (confirm(p.name + ' sıradan çıkarılsın mı?'))
          act({ action: 'dequeue', userId: p.userId });
      };
      row.append(el('b', i + 1 + '.'), who, el('span', p.minutes + ' dk'), remove);
      queue.append(row);
    });
    const list = $('list');
    list.replaceChildren();
    if (!s.active.length) list.append(el('p', 'Sahne boş. İlk ismi yazıp Enter’a bas.'));
    for (const a of s.active) {
      const row = el('div', '');
      row.className = 'row';
      const who = el('div', a.name);
      who.className = 'who';
      if (s.leader === a.userId) who.append(el('b', ' • Baş'));
      row.append(who, el('span', ''));
      function button(action, title) {
        const b = el('button', title);
        b.onclick = () => {
          if (action !== 'remove' || confirm(a.name + ' çıkarılsın mı?'))
            act({ action, userId: a.userId });
        };
        row.append(b);
      }
      button('leader', s.settings.leaderName);
      button('show', s.settings.showName);
      if (a.showUntil) button('stop', 'Şovu bitir');
      button('remove', 'Çıkar');
      list.append(row);
    }
  }
  s.active.forEach(
    (a, i) =>
      ($('list').children[i].querySelector('span').textContent =
        clock(a.endAt - s.now) + (a.showUntil ? ' · Şov ' + clock(a.showUntil - s.now) : '')),
  );
}
const events = new EventSource('/events');
events.onmessage = (e) => {
  $('status').textContent = '● Sahne bağlı';
  render(JSON.parse(e.data));
};
events.onerror = () => ($('status').textContent = 'Bağlantı bekleniyor…');
$('volume').onchange = () =>
  send('volume', { volume: +$('volume').value }).catch((e) => report(e.message));
async function music() {
  const { config } = await (await fetch('/api/admin')).json();
  $('ready').textContent = config.tracks.filter((t) => t.audio).length + '/' + config.tracks.length;
  $('volume').value = config.volume;
  $('tracks').replaceChildren();
  config.tracks.forEach((t, i) => {
    const card = el('div', '');
    card.className = 'track-card';
    const heading = el('strong', '');
    const status = el('small', '');
    status.setAttribute('role', 'status');
    const link = el('a', 'Kaynağı aç ↗');
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    function updateHeading() {
      heading.textContent = (t.audio ? '✓ ' : '') + (i + 1) + ' · ' + t.title;
      link.hidden = !t.reference;
      if (t.reference) link.href = t.reference;
      else link.removeAttribute('href');
    }
    updateHeading();
    card.append(heading, link);
    function field(text, name, type, value) {
      const label = el('label', text);
      const control = el(type === 'select' ? 'select' : 'input', '');
      control.name = name;
      if (type === 'select') {
        for (const [id, caption] of danslar) control.add(new Option(caption, id));
      } else control.type = type;
      control.value = value;
      label.append(control);
      card.append(label);
      return control;
    }
    const title = field('Parça adı', 'title', 'text', t.title);
    title.maxLength = 90;
    const source = field(
      'Referans bağlantısı (isteğe bağlı)',
      'reference',
      'url',
      t.reference || '',
    );
    source.placeholder = 'https://…';
    source.maxLength = 2048;
    const dance = field('Dans', 'dance', 'select', t.dance);
    const bpm = field('Tempo (BPM)', 'bpm', 'number', t.bpm);
    bpm.min = 40;
    bpm.max = 240;
    const save = el('button', 'Parça bilgilerini kaydet');
    save.type = 'button';
    save.onclick = async () => {
      const info = {
        slot: i,
        title: title.value.trim(),
        reference: source.value.trim(),
        dance: dance.value,
        bpm: Number(bpm.value),
      };
      try {
        save.disabled = true;
        await send('music', info);
        Object.assign(t, info);
        updateHeading();
        status.textContent = 'Bilgiler kaydedildi.';
      } catch (e) {
        status.textContent = e.message;
      } finally {
        save.disabled = false;
      }
    };
    const label = el('label', 'Ses dosyası');
    const input = el('input', '');
    input.type = 'file';
    input.accept = 'audio/*';
    input.onchange = () => {
      const file = input.files[0];
      if (!file) return;
      const a = new Audio(URL.createObjectURL(file));
      a.onerror = () => {
        URL.revokeObjectURL(a.src);
        status.textContent = 'Dosya okunamadı.';
      };
      a.onloadedmetadata = async () => {
        URL.revokeObjectURL(a.src);
        try {
          await send(
            'upload?slot=' +
              i +
              '&duration=' +
              a.duration +
              '&name=' +
              encodeURIComponent(file.name),
            file,
          );
          t.audio = true;
          updateHeading();
          $('ready').textContent =
            config.tracks.filter((t) => t.audio).length + '/' + config.tracks.length;
          status.textContent = 'Ses dosyası kaydedildi.';
        } catch (e) {
          status.textContent = e.message;
        }
      };
    };
    label.append(input);
    card.append(label, save, status);
    $('tracks').append(card);
  });
}
music().catch((e) => report(e.message));
const defaultObs = 'OBS • ' + location.origin + '/live';
$('obsText').placeholder = defaultObs;
const pendingImages = {};
for (const i of [1, 2]) {
  const input = $('image' + i);
  const preview = $('preview' + i);
  $('reset' + i).onclick = () => {
    input.value = '';
    pendingImages[i] = null;
    preview.src = '/icons/' + i + '.svg';
    $('saved').textContent = 'Değişikliği kaydedin.';
  };
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.disabled = $('reset' + i).disabled = true;
    try {
      if (
        file.size > 5 * 1024 * 1024 ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
      )
        throw Error();
      const image = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const ratio = 128 / Math.max(image.width, image.height);
      const w = image.width * ratio,
        h = image.height * ratio;
      canvas.getContext('2d').drawImage(image, (128 - w) / 2, (128 - h) / 2, w, h);
      image.close();
      pendingImages[i] = canvas.toDataURL('image/png');
      preview.src = pendingImages[i];
      $('saved').textContent = 'Değişikliği kaydedin.';
    } catch {
      input.value = '';
      $('saved').textContent = 'Görsel okunamadı. En fazla 5 MB PNG, JPG veya WebP seçin.';
    } finally {
      input.disabled = $('reset' + i).disabled = false;
    }
  };
}

$('settings').onsubmit = async (event) => {
  event.preventDefault();
  try {
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if ($('image1').disabled || $('image2').disabled)
      throw Error('Görsel hazırlanıyor. Tekrar kaydedin.');
    const state = await send('settings', { ...values, images: pendingImages });
    for (const i of [1, 2]) {
      delete pendingImages[i];
      $('image' + i).value = '';
    }
    lastSettings = '';
    render(state);
    $('saved').textContent = 'Ayarlar kaydedildi.';
  } catch (error) {
    $('saved').textContent = error.message;
  }
};
$('settings').oninput = () => {
  $('saved').textContent = '';
};
