const W = 760,
  H = 720,
  TAU = Math.PI * 2;
const palette = [
  ['#963d3a', '#e6ba67', '#3f3031'],
  ['#265b61', '#e9c98c', '#28353d'],
  ['#ba7042', '#ffe296', '#56413b'],
  ['#415d94', '#d7b168', '#2f324e'],
  ['#337c5a', '#e0ac6f', '#333c32'],
  ['#9a5481', '#f1bf82', '#4b3449'],
  ['#76539a', '#dbb871', '#3a304e'],
  ['#b55349', '#f7bf79', '#4d3a32'],
  ['#305c72', '#ffd080', '#29333d'],
  ['#a14965', '#efc77e', '#5a2940'],
  ['#536e59', '#f2c988', '#393f36'],
  ['#c58c3c', '#ffe3a5', '#573a2d'],
  ['#5f76ae', '#fae2a5', '#3a405b'],
  ['#956a57', '#e2a86a', '#4b3c36'],
];
const female = new Set([2, 5, 7, 10, 13]);
function poly(c, pts, fill, stroke = null) {
  c.beginPath();
  for (let i = 0; i < pts.length; i++) i ? c.lineTo(...pts[i]) : c.moveTo(...pts[i]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 1;
    c.stroke();
  }
}
function ellipse(c, x, y, rx, ry, fill) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function shade(hex, f) {
  const v = parseInt(hex.replace('#', ''), 16);
  return (
    '#' +
    [(v >> 16) & 255, (v >> 8) & 255, v & 255]
      .map((x) =>
        Math.max(0, Math.min(255, Math.round(x * f)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
const { sin, cos, PI } = Math;
function rect(c, x, y, w, h, color, r = 0) {
  c.fillStyle = color;
  if (!r) return c.fillRect(x, y, w, h);
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function line(c, x, y, X, Y, color, w = 2) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  rect(c, x - r, y - r, 2 * r, 2 * r, g);
}
function mix(a, b, k) {
  return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';
}
function proj(x, y, z = 0) {
  const s = 1 / (1 + y * 0.055);
  return [W / 2 + x * 83 * s, 620 * 0.88 - y * 47 * s - z * 86 * s, s];
}
function P(x, y, z = 0) {
  return proj(x, y, z).slice(0, 2);
}
function worldPoly(c, pts, col, stroke) {
  poly(
    c,
    pts.map((p) => P(...p)),
    col,
    stroke,
  );
}

function tree(c, x, y, s) {
  const [u, v, d] = proj(x, y);
  c.save();
  c.translate(u, v);
  c.scale(d * s, d * s);
  ellipse(c, 4, 3, 41, 12, '#45352955');
  ellipse(c, 0, -5, 32, 10, '#604433');
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14,
      b = a + 0.42;
    const pt = (t, r, h) => [r * cos(t), r * 0.33 * sin(t) + h];
    poly(
      c,
      [pt(a, 35, -6), pt(b, 35, -6), pt(b, 35, 2), pt(a, 35, 2)],
      i % 2 ? '#907865' : '#a28e7c',
    );
    poly(
      c,
      [pt(a, 35, -6), pt(b, 35, -6), pt(b, 26, -6), pt(a, 26, -6)],
      i % 2 ? '#e1ccab' : '#d1b899',
    );
  }
  poly(
    c,
    [
      [-8, -5],
      [-4, -35],
      [-7, -78],
      [4, -76],
      [5, -28],
      [9, -5],
    ],
    '#685038',
  );
  limb(c, -3, -7, -2, -69, 4, '#986947');
  for (const k of [-1, 1]) limb(c, 0, -42, k * 26, -74, 6, '#74543d');
  for (const [a, b, r, col] of [
    [0, -83, 45, '#335c50'],
    [-25, -85, 28, '#487653'],
    [25, -83, 27, '#396850'],
    [12, -109, 30, '#578458'],
    [-14, -109, 30, '#71935b'],
    [-30, -98, 19, '#86a465'],
    [1, -81, 23, '#648e57'],
    [30, -99, 15, '#649258'],
  ]) {
    const pts = Array.from({ length: 9 }, (_, i) => [
      a + r * cos((i * TAU) / 9),
      b + r * 0.88 * sin((i * TAU) / 9),
    ]);
    for (let i = 0; i < 9; i++)
      poly(
        c,
        [[a - 4, b], pts[i], pts[(i + 1) % 9]],
        shade(col, 0.96 - 0.11 * sin((i * TAU) / 9) + 0.035 * cos(i * 4)),
      );
  }
  c.restore();
}
function lamp(c, x, y) {
  let [a, b, s] = proj(x, y, 0),
    [u, v] = P(x, y, 2.65);
  c.strokeStyle = '#36343b';
  c.lineWidth = 4 * s;
  c.beginPath();
  c.moveTo(a, b);
  c.lineTo(u, v);
  c.stroke();
  ellipse(c, u, v, 18 * s, 18 * s, '#ffd27c22');
  poly(
    c,
    [
      [u - 8 * s, v - 5 * s],
      [u + 8 * s, v - 5 * s],
      [u + 5 * s, v + 9 * s],
      [u - 5 * s, v + 9 * s],
    ],
    '#ffe7a5',
  );
  poly(
    c,
    [
      [u - 11 * s, v - 6 * s],
      [u, v - 13 * s],
      [u + 11 * s, v - 6 * s],
    ],
    '#41363a',
  );
}
// Meydan ve çevresindeki sabit öğeler.
function background(c) {
  const sky = c.createLinearGradient(0, 0, 0, 620);
  sky.addColorStop(0, '#514b77');
  sky.addColorStop(0.31, '#c98e88');
  sky.addColorStop(0.56, '#f5bc8e');
  sky.addColorStop(1, '#8a7666');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  ellipse(c, 592, 89, 35, 35, '#ffe3a8');
  poly(
    c,
    [
      [0, 174],
      [105, 91],
      [192, 139],
      [284, 78],
      [384, 166],
      [484, 100],
      [613, 150],
      [700, 82],
      [760, 140],
      [760, 330],
      [0, 330],
    ],
    '#796583',
  );
  poly(
    c,
    [
      [0, 213],
      [90, 150],
      [164, 196],
      [280, 122],
      [406, 207],
      [520, 160],
      [670, 180],
      [760, 133],
      [760, 370],
      [0, 370],
    ],
    '#685d72',
  );
  poly(
    c,
    [
      [0, 280],
      [760, 280],
      [760, 620],
      [0, 620],
    ],
    '#aa9080',
  );
  const ground = c.createLinearGradient(0, 280, 0, 620);
  ground.addColorStop(0, '#b5a18e');
  ground.addColorStop(1, '#7e7775');
  c.fillStyle = ground;
  c.fillRect(0, 280, 760, 340);
  for (let j = -3; j < 20; j++) {
    let y = j * 0.66;
    for (let i = -12; i < 12; i++) {
      let x = i * 0.75 + (j % 2) * 0.375;
      let f = 0.93 + ((i * 17 + j * 31 + 1600) % 7) * 0.018;
      worldPoly(
        c,
        [
          [x, y, 0],
          [x + 0.7, y, 0],
          [x + 0.7, y + 0.62, 0],
          [x, y + 0.62, 0],
        ],
        shade('#a69a8c', f),
        '#8f8275',
      );
    }
  }
  const day = 0.28,
    light = 0.95;
  c.save();
  c.translate(0, 47);
  for (let i = 0; i < 8; i++) {
    const x = i * 100 - 20,
      y = 114 + Math.round(22 * sin(i * 2.3)),
      col = [
        '#e4b096',
        '#d59776',
        '#78a9af',
        '#e5c392',
        '#ce8374',
        '#8caaa1',
        '#e8bf83',
        '#9fa7bf',
      ][i];
    rect(c, x, y, 100, 214 - y, shade(col, light));
    rect(c, x + 85, y, 15, 214 - y, '#29233933');
    poly(
      c,
      [
        [x - 5, y],
        [x + 15, y - 24],
        [x + 80, y - 24],
        [x + 103, y],
      ],
      shade('#a34d40', light),
    );
    rect(c, x - 4, y, 108, 5, shade('#603c36', light));
    for (let j = 0; j < 3; j++) {
      const X = x + 9 + 26 * j;
      rect(c, X, y + 13, 19, 27, '#59454a', 2);
      rect(c, X + 2, y + 15, 15, 22, mix([255, 185, 91], [169, 204, 211], day));
      line(c, X + 10, y + 15, X + 10, y + 38, '#66463c', 2);
      rect(c, X - 2, y + 39, 23, 3, '#ffdda9');
      if (day < 0.5) glow(c, X + 9, y + 24, 26, '#ffb03b55');
    }
    rect(c, x + 9, 173, 70, 40, '#493743');
    rect(c, x + 14, 179, 39, 29, shade('#c98355', 1.12 - day * 0.45));
    for (let j = 0; j < 8; j++)
      rect(c, x + 5 + j * 10, 168, 10, 12, j % 2 ? '#ffe6bb' : '#b55144', 2);
  }
  c.restore();
  for (const p of [
    [-6, 8.6, 1.1],
    [5.6, 8.6, 1.1],
    [-6.6, 5, 1.05],
    [6.9, 5, 1.05],
  ])
    tree(c, ...p);
  for (const p of [
    [-4.8, 9.1],
    [4.8, 9.1],
    [-5.8, 4.8],
    [5.8, 4.8],
  ])
    lamp(c, ...p);
  // Festoon lighting, sagging cables.

  for (const side of [-1, 1]) {
    const y = P(0, side < 0 ? 8.7 : 5, 2.95)[1];
    const height = (x) => y + 19 - 22 * ((x - 380) / 350) ** 2;
    c.beginPath();
    c.moveTo(-40, height(-40));
    c.quadraticCurveTo(380, 2 * height(380) - height(-40), 800, height(800));
    c.strokeStyle = '#453842';
    c.lineWidth = 1.8;
    c.stroke();
    for (let x = 13; x < 780; x += 40) {
      const v = height(x) + 4;
      ellipse(c, x, v, 8, 8, '#ffdda42b');
      ellipse(c, x, v, 3.5, 3.5, x % 3 ? '#ffe5aa' : '#ffc994');
    }
  }
}
function backdrop(c) {
  c.save();
  c.scale(1, 720 / 620);
  background(c);
  c.restore();
}
function limb(c, x1, y1, x2, y2, w, col) {
  let dx = x2 - x1,
    dy = y2 - y1,
    len = Math.hypot(dx, dy) || 1,
    nx = ((-dy / len) * w) / 2,
    ny = ((dx / len) * w) / 2;
  poly(
    c,
    [
      [x1 + nx, y1 + ny],
      [x2 + nx, y2 + ny],
      [x2 - nx, y2 - ny],
      [x1 - nx, y1 - ny],
    ],
    col,
  );
  poly(
    c,
    [
      [x1, y1],
      [x2, y2],
      [x2 - nx, y2 - ny],
      [x1 - nx, y1 - ny],
    ],
    shade(col, 0.81),
  );
}

// Ayak konumu ve merkeze doğru bakış açısı (derece).
const path = [
  [188, 575, 97],
  [147, 495, 87],
  [157, 419, 65],
  [214, 365, 37],
  [298, 350, 15],
  [385, 346, 0],
  [472, 350, -16],
  [554, 367, -40],
  [606, 428, -67],
  [623, 510, -89],
  [581, 582, -115],
  [538, 641, -143],
  [454, 653, -161],
  [370, 655, -177],
];
// İki boş yer, mendil ile son dansçı arasındaki açıklığı korur.
path.push([291, 648, 154], [229, 620, 125]);
const blendNumber = (a, b, t) => a + (b - a) * t;
const wrap = (x) => ((x % path.length) + path.length) % path.length;
function around(points, phase) {
  const i = Math.floor(wrap(phase)),
    t = wrap(phase) - i;
  return points[i].map((a, j) => {
    const b = points[(i + 1) % path.length][j];
    return j === 2 ? a + (((b - a + 540) % 360) - 180) * t : blendNumber(a, b, t);
  });
}
const tags = [
  [54, 551],
  [47, 464],
  [47, 377],
  [133, 229],
  [227, 204],
  [321, 192],
  [415, 192],
  [509, 202],
  [700, 357],
  [713, 451],
  [706, 548],
  [610, 676],
  [518, 676],
  [426, 676],
  [334, 676],
  [242, 676],
];
// Sahne düzeni ayrı tutulur; katılımcı sırası ve koltuk kimlikleri değişmez.
// Şovdaki katılımcılar ortada, kalanlar açık halka üzerinde yerleşir.
export function stagePlan(state, now) {
  const team = state.active.slice();
  const h = team.findIndex((a) => a.userId === state.leader);
  if (h > 0) team.unshift(...team.splice(h, 1));
  const show = team
    .filter((a) => a.showUntil > now)
    .sort((a, b) => a.showStart - b.showStart || a.slot - b.slot);
  const ring = team.filter((a) => !(a.showUntil > now));
  // Noktalar saat yönünde sıralı. İndeksi azaltınca ön sıra sağa gider.
  const steps = (now - (state.ringStart ?? now)) / 4000;
  const phase = wrap(-steps);
  const plan = ring.map((a, i) => {
    const point = around(path, i + phase);
    if (show.length) {
      point[0] += (point[0] - 380) * 0.06;
      if (point[1] > 520) point[1] = Math.min(661, point[1] + (point[1] - 520) * 0.28);
    }
    return { a, i, point, tag: around(tags, i + phase) };
  });
  const n = show.length,
    rows = n <= 4 ? 1 : n <= 10 ? 2 : 3;
  const scale =
    n === 1 ? 1.13 : n === 2 ? 1 : n <= 4 ? 0.84 : n <= 8 ? 0.66 : n <= 10 ? 0.61 : 0.51;
  let index = 0;
  for (let r = 0; r < rows; r++) {
    const count = Math.ceil((n - index) / (rows - r));
    const spacing = Math.min(116, (rows === 3 ? 244 : 296) / Math.max(count - 1, 1));
    for (let j = 0; j < count; j++) {
      const a = show[index++];
      const x = 380 + (j - (count - 1) / 2) * spacing;
      const y = rows === 1 ? 494 : rows === 2 ? 432 + r * 102 : 412 + r * 91;
      plan.push({
        a,
        i: plan.length,
        solo: true,
        scale,
        compact: rows === 3,
        point: [x, y, 0],
        tag: [x, y + 5],
      });
    }
  }
  return plan;
}
function soloMotion(p, entry, now) {
  const age = Math.max(0, (now - p.a.showStart) / 1000);
  const bar = age * PI * 2,
    section = Math.floor(age / 2) % 5;
  const pulse = sin(bar * 2),
    rock = sin(bar),
    high = Math.max(0, pulse);
  const spin = section === 3 ? TAU * (0.5 - 0.5 * cos((PI * (age % 2)) / 2)) : 0;
  const heading = spin + 0.32 * rock;
  p.compact = entry.compact;
  p.solo = true;
  p.free = true;
  p.dans2 = false;
  p.scale = entry.scale;
  p.face = cos(heading);
  p.turn = sin(heading);
  p.sway = rock * 7 * p.scale;
  p.side = rock;
  p.step = pulse;
  p.lift = section === 2 ? -9 * high : 3 * pulse + 4 * high;
  p.x = p.X + p.sway;
  p.y = p.Y - p.lift * p.scale;
  p.move = section;
  p.flourish = high;
  p.b = bar;
}
function spotlight(c, p, now) {
  const r = p.scale,
    t = (now - p.a.showStart) / 1000;
  ellipse(c, p.X, p.Y, 48 * r, 12 * r, '#ffe08b55');
  c.beginPath();
  c.ellipse(p.X, p.Y, 43 * r, 10 * r, 0, 0, TAU);
  c.strokeStyle = '#ffe39d';
  c.lineWidth = 1.6;
  c.stroke();
  for (let j = 0; j < 6; j++) {
    const f = (((t * 0.65 + j / 6) % 1) + 1) % 1;
    const x = p.X + (j % 2 ? 1 : -1) * (32 + 10 * sin(f * 6 + j)) * r;
    const y = p.Y - r * (14 + f * 106);
    c.save();
    c.translate(x, y);
    c.rotate(f * 6 + j);
    c.globalAlpha = sin(f * PI);
    rect(c, -5 * r, -2.5 * r, 10 * r, 5 * r, j % 2 ? '#ffeb9d' : '#bde3a4', 1);
    c.restore();
  }
}

function pose(a, i, point, beat, style, leader, cam) {
  const [u, v, angle] = point;
  const X = u - cam * (6 + (v - 346) * 0.045),
    Y = v + cam * (u - 380) * 0.045;
  const yaw = ((angle + cam * 6) * PI) / 180;
  const b = beat * TAU + a.slot * 0.043,
    phrase = (beat * PI) / 8;
  const dans2 = style === 'dans2',
    free = style === 'dans3';
  const accent = (1 + sin(phrase)) / 2,
    side = sin(b / 2),
    step = sin(b);
  const scale = 0.88 + (Y - 300) / 1600;
  // Her sekiz vuruşta ağırlık aktarımı, diz çekişi ve kol vurgusu değişir.
  const segment = Math.floor(beat / 8) % 3;
  const emphasis = sin((PI * (beat % 8)) / 8) ** 2;
  const flourish = segment === 0 ? 0 : emphasis;
  const sway =
    side * (free ? 9 : 4) +
    sin(phrase * 2) * (leader ? 10 : 4) +
    (segment === 1 ? flourish * step * 5 : 0);
  const lift =
    (dans2 ? 5 : 3) * sin(dans2 ? 2 * b : b) +
    accent * 3 -
    (segment === 2 ? flourish * (leader ? 13 : 7) : 0);
  return {
    turn: sin(yaw),
    face: cos(yaw),
    i,
    a,
    X,
    Y,
    scale,
    leader,
    free,
    dans2,
    b,
    accent,
    step,
    side,
    sway,
    lift,
    segment,
    flourish,
    x: X + sway,
    y: Y - lift * scale,
    arm:
      (free ? 70 + 18 * sin(b / 2) : dans2 ? 65 + 14 * sin(phrase) : 51 + 7 * step) +
      (segment === 2 ? flourish * 26 : 0),
  };
}
function draw(c, p, left, right) {
  const { a, x, y, scale, leader, free, dans2, b, accent, side, step, lift } = p;
  const [cloth, trim, pants] = palette[a.slot],
    woman = female.has(a.slot);
  const skin = ['#dca67f', '#d7a079', '#e6b991', '#bc8b6b', '#e2b38c'][a.slot % 5],
    hair = ['#322831', '#48342e', '#61473b'][a.slot % 3];
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const turn = p.turn,
    depth = Math.abs(turn);
  const anchor = -p.sway / scale;
  ellipse(c, anchor, lift, 26, 6, '#40243244');
  for (const k of [-1, 1]) {
    const kick = Math.max(0, k * side) ** 2;
    const reach =
      kick * (p.solo ? (p.move === 1 ? -18 : 10) : dans2 ? 8 : 5) + kick * p.flourish * 5;
    const ground = lift - k * turn * 5;
    const fx = anchor + k * (10 * p.face + turn * 4) + reach * (turn * 0.85 + k * (1 - depth));
    const fy =
      ground - 4 - kick * ((p.solo ? 15 : 7) + accent * 5 + (leader ? 4 : 0) + p.flourish * 6);
    const kneeX = (k * 8 * p.face + fx) / 2 + turn * (3 + kick * 5) + k * kick * 2;
    const kneeY = (-37 + fy) / 2 - kick * 3;
    limb(c, k * 8 * p.face, -37, kneeX, kneeY, 12, pants);
    limb(c, kneeX, kneeY, fx, fy, 9, pants);
    ellipse(c, fx, ground, 9, 2, '#30263435');
    c.save();
    c.translate(fx, fy);
    c.rotate(-turn * kick * 0.24);
    ellipse(c, k * 1.5 + turn * 3, 0, 8, 4, '#302634');
    line(c, -4, -4, 4, -4, trim, 2);
    c.restore();
  }

  // Sol kol bir sonraki dansçıya, sağ kol bir öncekine uzanır.
  function arm(k, q) {
    const shoulder = k * 15 * p.face;
    let hx = k * (32 + 6 * side) * p.face + turn * 17,
      hy = -p.arm + k * step * 7 - k * turn * 12;
    if (!free && q && Math.hypot(x - q.x, y - q.y) < 137) {
      const front = q.Y > p.Y ? q : p;
      const t = Math.min(1, Math.max(0, (Math.abs(q.Y - p.Y) - 30) / 32));
      const offset = front.face < 0 ? -29 : 36;
      const jointX = ((x + q.x) / 2) * (1 - t) + (front.x + front.turn * offset) * t;
      hx = (jointX - x) / scale;
      const jointY = (y + q.y - p.arm * scale - q.arm * q.scale) / 2;
      hy = (jointY - y + t * 13) / scale;
    }
    if (p.solo) {
      const wave = sin(b + k * 1.25);
      hx = k * (p.move === 2 ? 21 : 35) * p.face + turn * 14;
      hy = [
        -74 + wave * 22,
        -50 + k * step * 18,
        -88 + step * 12,
        -64 + wave * 8,
        -71 + k * side * 29,
      ][p.move];
    } else if (leader && k === -1) {
      hx = -41 * p.face + turn * 24 + 7 * cos(b / 2);
      hy = -55 + 19 * sin(b / 2) + 8 * step;
      c.save();
      c.translate(hx, hy);
      c.scale(hx < 0 ? -1 : 1, 1);
      c.translate(-hx, -hy);
      const wave = 11 * sin(b + 0.6) + 6 * sin(b * 0.5);
      poly(
        c,
        [
          [hx, hy],
          [hx + 22, hy + wave - 12],
          [hx + 42, hy - wave - 6],
          [hx + 35, hy - wave + 12],
          [hx + 17, hy + wave + 3],
        ],
        '#dc373b',
      );
      line(c, hx + 22, hy + wave - 11, hx + 40, hy - wave - 5, '#ffe89d', 3);
      c.restore();
    }
    const sy = -61 - k * turn * 9,
      ax = hx - shoulder,
      ay = hy - sy;
    const bend = Math.min(12, Math.max(3, 20 - Math.hypot(ax, ay) * 0.35));
    const ex =
      (shoulder + hx) / 2 + (Math.sign(shoulder) * bend * Math.abs(ay)) / (Math.hypot(ax, ay) || 1);
    const ey = (sy + hy) / 2 + (bend * Math.abs(ax)) / (Math.hypot(ax, ay) || 1);
    limb(c, shoulder, sy, ex, ey, 10, cloth);
    ellipse(c, ex, ey, 4.8, 4.8, cloth);
    limb(c, ex, ey, hx, hy, 8, cloth);
    ellipse(c, hx, hy, 4.8, 4.8, skin);
  }
  const near = turn >= 0 ? -1 : 1;
  arm(-near, near < 0 ? left : right);
  c.save();
  c.scale(1 - 0.31 * depth, 1);
  if (woman) {
    poly(
      c,
      [
        [-15, -44],
        [15, -44],
        [23, -15],
        [0, -12],
        [-23, -15],
      ],
      cloth,
    );
    poly(
      c,
      [
        [0, -44],
        [15, -44],
        [23, -15],
        [0, -12],
      ],
      shade(cloth, 0.77),
    );
    poly(
      c,
      [
        [-20, -20],
        [19, -20],
        [23, -15],
        [0, -12],
        [-23, -15],
      ],
      trim,
    );
  } else {
    poly(
      c,
      [
        [-15, -42],
        [15, -42],
        [13, -27],
        [-13, -27],
      ],
      pants,
    );
  }
  c.translate(0, -39);
  c.rotate((p.solo ? 0.17 : 0.055) * side + (leader ? 0.09 * step : 0));
  c.translate(0, 39);

  if (p.face > -0.15) {
    poly(
      c,
      [
        [-16, -66],
        [0, -70],
        [16, -66],
        [14, -41],
        [0, -37],
        [-14, -41],
      ],
      cloth,
    );
    poly(
      c,
      [
        [0, -65],
        [16, -66],
        [14, -41],
        [0, -37],
      ],
      shade(cloth, 0.77),
    );
    poly(
      c,
      [
        [-15, -65],
        [0, -70],
        [16, -66],
        [0, -62],
      ],
      shade(cloth, 1.19),
    );
    poly(
      c,
      [
        [-5, -67],
        [0, -61],
        [5, -67],
        [2, -45],
        [-2, -45],
      ],
      trim,
    );
    poly(
      c,
      [
        [-14, -45],
        [14, -45],
        [14, -40],
        [0, -37],
        [-14, -40],
      ],
      trim,
    );
    for (const z of [-57, -51]) ellipse(c, 0, z, 1.5, 1.5, '#ffdc95');
    poly(
      c,
      [
        [-5, -75],
        [5, -75],
        [5, -68],
        [-5, -68],
      ],
      skin,
    );
  } else {
    poly(
      c,
      [
        [-16, -66],
        [0, -70],
        [16, -66],
        [14, -39],
        [-14, -39],
      ],
      cloth,
    );
    poly(
      c,
      [
        [0, -70],
        [16, -66],
        [14, -39],
        [0, -39],
      ],
      shade(cloth, 0.81),
    );
    rect(c, -14, -44, 28, 5, trim);
    line(c, -12, -65, 12, -65, trim, 2);
  }
  c.restore();
  c.save();
  c.translate(turn * 4, -82);
  c.scale(turn < 0 ? -1 : 1, 1);
  const rear = p.face < -0.18;
  poly(
    c,
    [
      [-14, -8],
      [-6, -15],
      [8, -14],
      [14, -7],
      [14, 5],
      [7, 11],
      [-8, 10],
      [-14, 3],
    ],
    rear ? hair : skin,
  );
  if (!rear) {
    const offset = depth * 8;
    poly(
      c,
      [
        [-14, -8],
        [-6, -15],
        [-3 + offset, -9],
        [-5 + offset, 7],
        [-13, 3],
      ],
      shade(skin, 0.84),
    );
    if (depth > 0.55) {
      poly(
        c,
        [
          [12, -4],
          [17, 1],
          [12, 2],
        ],
        skin,
      );
      ellipse(c, -4, 0, 3, 4, skin);
    }
    const eyes = depth > 0.69 ? [9] : [offset - 5, offset + 5];
    for (const ex of eyes) ellipse(c, ex, -1, 1.5, 1.7, '#302c30');
    line(c, offset - 2, 5, offset + 4, 4, '#995e4d', 1.3);
    if (!woman && a.slot % 3 === 0) line(c, offset - 3, 3, offset + 4, 3, hair, 2);
  }
  poly(
    c,
    [
      [-14, 2],
      [-14, -12],
      [-4, -17],
      [10, -14],
      [14, -9],
      [3, -10],
      [-10 + depth * 10, -7],
      [-10 + depth * 8, 3],
    ],
    hair,
  );
  if (woman) {
    poly(
      c,
      [
        [-15, -11],
        [-1, -21],
        [15, -14],
        [15, -8],
        [-12, -8],
        [-14, 11],
        [-18, 15],
      ],
      trim,
    );
    if (rear)
      poly(
        c,
        [
          [-14, -10],
          [14, -10],
          [13, 7],
          [0, 19],
          [-14, 8],
        ],
        shade(trim, 0.9),
      );
  } else if (a.slot % 2 === 0)
    poly(
      c,
      [
        [-13, -12],
        [-10, -22],
        [10, -22],
        [14, -12],
      ],
      shade(pants, 1.2),
    );
  c.restore();
  arm(near, near < 0 ? right : left);
  c.restore();
}
function label(c, p, now) {
  const { a, X, Y, scale, leader } = p;
  const chars = Array.from(a.name);
  const name = chars.length > 12 ? chars.slice(0, 12).join('') + '..' : a.name;
  const seconds = Math.max(0, Math.ceil((a.endAt - now) / 1000));
  const time = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');

  const [x, y] = p.tag;
  if (p.solo) {
    const w = p.compact ? 59 : 72;
    rect(c, x - w / 2, y, w, 27, '#40283bf5', 6);
    c.textAlign = 'center';
    c.font = 'bold 13px sans-serif';
    c.fillStyle = '#ffebaa';
    c.fillText(name, x, y + 12, w - 4);
    c.fillStyle = '#fff';
    c.fillText(time, x, y + 24, w - 4);
    return;
  }
  const width = 80;
  if (x < 110 || x > 650) line(c, X, Y - 52 * scale, x, y + 18, '#46313ba6', 1.8);
  c.save();
  c.translate(x, y);
  rect(c, -width / 2, 0, width, 36, leader ? '#773326f5' : '#211a2ae6', 7);
  if (leader) {
    c.strokeStyle = '#ffe49f';
    c.lineWidth = 2;
    c.stroke();
  }
  c.textAlign = 'center';
  c.fillStyle = '#fffbef';
  c.font = 'bold 15px sans-serif';
  c.fillText(name, 0, 15, width - 6);
  c.fillStyle = '#ffdb88';
  c.font = 'bold 15px sans-serif';
  c.fillText(time, 0, 31, width - 6);
  c.restore();
}
export function createScene(canvas) {
  const c = canvas.getContext('2d', { alpha: false }),
    bg = document.createElement('canvas');
  bg.width = W;
  bg.height = H;
  const buffer = bg.getContext('2d');
  let state,
    received = 0,
    last = 0,
    sky = -1,
    beat = 0;
  const moving = new URLSearchParams(globalThis.location?.search).get('camera') !== '0';
  let elapsed = 0;
  const poses = new Map();
  const resize = new ResizeObserver(() => {
    const d = window.devicePixelRatio || 1;
    canvas.width = Math.min(1600, Math.round(canvas.clientWidth * d));
    canvas.height = Math.min(1600, Math.round(canvas.clientHeight * d));
  });
  resize.observe(canvas);
  function frame(t) {
    requestAnimationFrame(frame);
    if (!state || !canvas.width || !canvas.height || t - last < (state.quality === 'low' ? 33 : 16))
      return;
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    const now = state.now + (state.paused ? 0 : t - received);
    if (!state.paused) beat += (dt * (state.track?.bpm || 112)) / 60;
    if (sky === -1) {
      sky = Math.floor(now / 1000);
      backdrop(buffer, sky);
    }
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    if (!state.paused) elapsed += dt;
    const cam = moving ? (1 - cos((TAU * elapsed) / 240)) / 2 : 0;
    c.drawImage(bg, -16 * cam, -6 * cam, W + 16 * cam, H + 8 * cam);
    const plan = stagePlan(state, now);
    for (const id of poses.keys()) if (!plan.some((e) => e.a.userId === id)) poses.delete(id);
    const group = plan.map((entry) => {
      const { a, i, point, tag } = entry;
      const p = pose(a, i, point, beat, state.track?.dance, a.userId === state.leader, cam);
      if (entry.solo) soloMotion(p, entry, now);
      else if (plan.at(-1)?.solo) p.scale *= 0.89;
      p.tag = [
        tag[0] + (entry.solo ? p.X - point[0] : 0),
        tag[1] + (entry.solo ? p.Y - point[1] : 0),
      ];
      const prev = poses.get(a.userId);
      if (prev) {
        const k = state.paused ? 1 : Math.exp(-dt * 4.5);
        const dx = (prev.X - p.X) * k,
          dy = (prev.Y - p.Y) * k;
        p.X += dx;
        p.Y += dy;
        p.x += dx;
        p.y += dy;
        if (!p.solo || !prev.solo) {
          const old = Math.atan2(prev.turn, prev.face),
            target = Math.atan2(p.turn, p.face);
          const angle = target + Math.atan2(sin(old - target), cos(old - target)) * k;
          p.turn = sin(angle);
          p.face = cos(angle);
        }
        p.scale = blendNumber(p.scale, prev.scale, k);
        p.tag = p.tag.map((v, j) => blendNumber(v, prev.tag[j], k));
        p.inTransit = Math.hypot(dx, dy) > 24;
      }
      poses.set(a.userId, p);
      return p;
    });
    for (const p of group) if (p.solo) spotlight(c, p, now);
    for (const p of group.slice().sort((a, b) => a.Y - b.Y)) {
      const next = group[p.i + 1];
      draw(c, p, next?.solo ? null : next, group[p.i - 1]);
    }
    for (const p of group) if (!p.inTransit) label(c, p, now);
  }
  requestAnimationFrame(frame);
  return {
    setState(next) {
      state = next;
      received = performance.now();
    },
  };
}
