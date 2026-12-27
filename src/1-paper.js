/* ===== 1. 기본 도구: 난수, 노이즈, 캔버스 ===== */
const TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function rng(s) {
  s = (s >>> 0) || 1;
  return () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function noise(seed) {
  const r = rng(seed), v = Array.from({ length: 512 }, () => r() * 2 - 1);
  return x => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return v[i & 511] * (1 - u) + v[(i + 1) & 511] * u;
  };
}
function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
function poly(pts) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
  p.closePath();
  return p;
}
const pick = (a, r) => a[Math.floor(r() * a.length)];

/* 종이 결: 한 번 만들어 계속 재사용 */
const GRAIN = (() => {
  const c = mk(220, 220), x = c.getContext('2d'), d = x.createImageData(220, 220), r = rng(77);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = r();
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 0;
    d.data[i + 3] = Math.abs(v - .5) * 90;
  }
  x.putImageData(d, 0, 0);
  return c;
})();
function grain(c, x, y, w, h, a) {
  c.save();
  c.globalAlpha = a;
  c.fillStyle = c.createPattern(GRAIN, 'repeat');
  c.translate(x, y);
  c.scale(.7, .7);
  c.fillRect(0, 0, w / .7, h / .7);
  c.restore();
}

/* ===== 2. 오리기 엔진: 찢기, 가위, 모양 ===== */

/* 손으로 찢은 종이. out = 하얀 종이 끝, inn = 사진이 인쇄된 끝 */
function torn(w, h, seed, rough = 1, lip = 1) {
  const r = rng(seed), out = [], inn = [];
  const sides = [
    [-w / 2, -h / 2, 1, 0, 0, -1, w], [w / 2, -h / 2, 0, 1, 1, 0, h],
    [w / 2, h / 2, -1, 0, 0, 1, w], [-w / 2, h / 2, 0, -1, -1, 0, h]
  ];
  const thick = sides.map(() => r() < .55 ? 1 : .22);
  thick[Math.floor(r() * 4)] = 1.15;
  const amp = Math.min(w, h);
  sides.forEach(([x, y, dx, dy, nx, ny, L], k) => {
    const n = noise(seed + k * 97 + 1), m = noise(seed + k * 97 + 50);
    for (let s = 0; s <= L; s += 2.2) {
      const d = (n(s / 130) * amp * .02 + n(s / 32 + 9) * 4.4 + n(s / 7 + 40) * 1.8 + (r() - .5) * 1.3) * rough - 4;
      const l = (1.8 + Math.max(0, m(s / 58) * .7 + .55) * 13 * thick[k] + Math.abs(m(s / 8 + 70)) * 2.6 + r()) * lip;
      out.push([x + dx * s + nx * d, y + dy * s + ny * d]);
      if (s > 9 && s < L - 9) inn.push([x + dx * s + nx * (d - l), y + dy * s + ny * (d - l)]);
    }
  });
  return { out, inn };
}
/* 찢긴 종이 한 장을 그리고 안쪽을 fill 로 채운다 */
function paintTorn(c, w, h, seed, fill, { rough = 1, lip = 1, edge = '#fbf9f3' } = {}) {
  const t = torn(w, h, seed, rough, lip), po = poly(t.out), pi = poly(t.inn);
  c.fillStyle = edge;
  c.fill(po);
  c.save();
  c.clip(po);
  grain(c, -w / 2 - 20, -h / 2 - 20, w + 40, h + 40, .2);
  c.strokeStyle = 'rgba(82,70,58,.28)';
  c.lineWidth = 2;
  c.stroke(po);
  c.save();
  c.clip(pi);
  fill();
  c.restore();
  c.strokeStyle = edge;
  c.lineWidth = 1.5;
  c.setLineDash([3, 2, 1, 4, 6, 3]);
  c.stroke(pi);
  c.restore();
}
/* 가위로 자른 다각형 */
function scissor(w, h, seed, j = .03) {
  const r = rng(seed), m = Math.min(w, h) * j, J = () => (r() - .5) * 2 * m;
  const q = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [x + J(), y + J()]);
  const out = [];
  q.forEach((a, i) => {
    const b = q[(i + 1) % 4], n = r() < .55 ? 1 : 2;
    out.push(a);
    for (let k = 1; k <= n; k++) {
      const t = (k + (r() - .5) * .5) / (n + 1);
      out.push([a[0] + (b[0] - a[0]) * t + J() * .32, a[1] + (b[1] - a[1]) * t + J() * .32]);
    }
  });
  return out;
}
/* 모양 오리기: 매끈한 곡선을 가위질하듯 짧은 직선으로 */
const SHAPES = {
  circle: t => [Math.cos(t), Math.sin(t)],
  heart: t => [Math.pow(Math.sin(t), 3) * 1.0, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15.2 + -.08],
  flower: t => { const k = .8 + .2 * Math.cos(6 * t); return [k * Math.cos(t), k * Math.sin(t)]; },
  cloud: t => { const k = .84 + .13 * Math.abs(Math.sin(t * 3.5 + .4)); return [k * Math.cos(t) * 1.05, k * Math.sin(t)]; },
  star: t => {
    const a = ((t / TAU * 10) % 10 + 10) % 10, i = Math.floor(a), f = a - i, R = n => n % 2 ? .5 : 1.06;
    const A = n => [R(n) * Math.sin(n * TAU / 10), -R(n) * Math.cos(n * TAU / 10)], p = A(i), q = A(i + 1);
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  }
};
function shapePts(kind, w, h, seed) {
  const r = rng(seed), n = kind === 'star' ? 40 : 64, f = SHAPES[kind], out = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = f((i + (kind === 'star' ? 0 : (r() - .5) * .3)) / n * TAU), k = 1 + (r() - .5) * .018;
    out.push([x * w / 2 * k, y * h / 2 * k]);
  }
  return out;
}
/* 손으로 그린 듯 살짝 일그러진 타원 */
function blobPts(w, h, seed) {
  const n = noise(seed), out = [];
  for (let i = 0; i < 90; i++) {
    const t = i / 90 * TAU, k = 1 + n(3 + Math.cos(t) * 1.4 + Math.sin(t) * 1.1) * .035;
    out.push([Math.cos(t) * w / 2 * k, Math.sin(t) * h / 2 * k]);
  }
  return out;
}

/* ===== 3. 사진 느낌(필터) ===== */
const FILTERS = { tone: '디자인 색감', none: '원본', bw: '흑백', film: '필름', fade: '바랜 색', cool: '차가운 색', half: '인쇄 망점' };
function applyFilter(cv, f, ink, paper, ppu, tone) {
  if (!f || f === 'none') return;
  const x = cv.getContext('2d', { willReadFrequently: true });
  const W = cv.width, H = cv.height, im = x.getImageData(0, 0, W, H), d = im.data;
  if (f === 'half') {
    /* 어두운 사진도 뭉개지지 않게 밝기를 고르게 편다 */
    const hist = new Uint32Array(256); let cnt = 0;
    for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 128) { hist[(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) | 0]++; cnt++; }
    const pct = q => { let s = 0; for (let i = 0; i < 256; i++) { s += hist[i]; if (s >= cnt * q) return i / 255; } return 1; };
    const lo = pct(.04), hi = Math.max(lo + .08, pct(.95)), md = clamp((pct(.5) - lo) / (hi - lo), .06, .94), gm = Math.log(.56) / Math.log(md);
    const g = 6.2 * ppu, a = .4, cs = Math.cos(a), sn = Math.sin(a);
    const hadAlpha = d[3] < 250;
    x.save();
    if (hadAlpha) x.globalCompositeOperation = 'source-atop';
    x.fillStyle = paper; x.fillRect(0, 0, W, H);
    x.fillStyle = ink;
    x.beginPath();
    const R = Math.hypot(W, H);
    for (let v = -R; v < R; v += g) for (let u = -R; u < R; u += g) {
      const px = u * cs - v * sn + W / 2, py = u * sn + v * cs + H / 2;
      if (px < -g || py < -g || px > W + g || py > H + g) continue;
      const i = (clamp(py | 0, 0, H - 1) * W + clamp(px | 0, 0, W - 1)) * 4;
      const l = Math.pow(clamp(((d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255 - lo) / (hi - lo), 0, 1), gm), q = Math.sqrt(clamp(1.08 - l * 1.05, 0, 1)) * g * .72;
      if (q > .25) { x.moveTo(px + q, py); x.arc(px, py, q, 0, TAU); }
    }
    x.fill();
    x.restore();
    return;
  }
  if (f === 'tone') {
    /* 어둡거나 뿌연 사진을 펴 주고, 디자인마다 정해 둔 색감으로 맞춘다 */
    const hist = new Uint32Array(256); let cnt = 0;
    for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 128) { hist[(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) | 0]++; cnt++; }
    const pct = q => { let s = 0; for (let i = 0; i < 256; i++) { s += hist[i]; if (s >= cnt * q) return i; } return 255; };
    const lo = pct(.012) * .7, hi = 255 - (255 - pct(.988)) * .7, { lift = 10, sat = .95, warm = 0, con = .15 } = tone || {}, gm = clamp(Math.log(.47) / Math.log(clamp((pct(.5) - lo) / Math.max(40, hi - lo), .12, .88)), .72, 1.25);
    const lut = new Float32Array(256); for (let i = 0; i < 256; i++) { let v = Math.pow(clamp((i - lo) / Math.max(40, hi - lo), 0, 1), 1 + (gm - 1) * .6); v = v * (1 - con) + v * v * (3 - 2 * v) * con; lut[i] = lift + v * (250 - lift); }
    for (let i = 0; i < d.length; i += 4) { const r = lut[d[i]], g = lut[d[i + 1]], b = lut[d[i + 2]], l = r * .3 + g * .59 + b * .11; d[i] = l + (r - l) * sat + warm; d[i + 1] = l + (g - l) * sat + warm * .35; d[i + 2] = l + (b - l) * sat - warm * .8; }
    x.putImageData(im, 0, 0); return;
  }
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const l = r * .3 + g * .59 + b * .11;
    if (f === 'bw') {
      let v = l / 255; v = v * v * (3 - 2 * v) * .62 + v * .38; v = 14 + v * 232;
      r = v * 1.01; g = v; b = v * .97;
    } else if (f === 'film') {
      r = 20 + (r * .92 + l * .08) * .95; g = 15 + (g * .92 + l * .08) * .91; b = 20 + (b * .84 + l * .16) * .8;
    } else if (f === 'fade') {
      r = 46 + (r * .62 + l * .38) * .8; g = 43 + (g * .62 + l * .38) * .79; b = 42 + (b * .6 + l * .4) * .76;
    } else if (f === 'cool') {
      r = 6 + (r * .72 + l * .28) * .9; g = 12 + (g * .82 + l * .18) * .95; b = 26 + (b * .86 + l * .14) * .96;
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  x.putImageData(im, 0, 0);
}

/* ===== 4. 종이 조각 무늬와 마스킹테이프 ===== */
/* 신문 조각 본문: 윤동주 「서시」(저작권 만료) */
const NEWS = '죽는 날까지 하늘을 우러러 한 점 부끄럼이 없기를, 잎새에 이는 바람에도 나는 괴로워했다. 별을 노래하는 마음으로 모든 죽어 가는 것을 사랑해야지. 그리고 나한테 주어진 길을 걸어가야겠다. 오늘 밤에도 별이 바람에 스치운다. ';
const PAPER = {
  news(c, w, h, r) {
    c.fillStyle = '#ebe4d4'; c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = 'rgba(38,32,26,.86)';
    c.font = '15px "Gowun Batang", serif'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    let k = Math.floor(r() * NEWS.length);
    const cols = Math.max(1, Math.round(w / 230)), cw = w / cols;
    for (let i = 0; i < cols; i++) for (let y = -h / 2 + 18; y < h / 2 + 12; y += 23) {
      let s = '', x0 = -w / 2 + i * cw + 9;
      while (s.length * 11.5 < cw - 20) { s += NEWS[k++ % NEWS.length]; }
      c.fillText(s, x0, y, cw - 18);
    }
    c.strokeStyle = 'rgba(38,32,26,.4)'; c.lineWidth = 1;
    for (let i = 1; i < cols; i++) { c.beginPath(); c.moveTo(-w / 2 + i * cw, -h / 2); c.lineTo(-w / 2 + i * cw, h / 2); c.stroke(); }
  },
  lined(c, w, h, r, col = '#f7f6f2') {
    c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h);
    c.lineWidth = 1.2; c.strokeStyle = 'rgba(98,122,168,.5)';
    for (let y = -h / 2 + 34; y < h / 2; y += 33) { c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y + 1.5); c.stroke(); }
    c.strokeStyle = 'rgba(208,88,92,.45)'; c.beginPath(); c.moveTo(-w / 2 + 46, -h / 2); c.lineTo(-w / 2 + 45, h / 2); c.stroke();
  },
  gridp(c, w, h, r, col = '#f8f6ef') {
    c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h);
    c.lineWidth = 1; c.strokeStyle = 'rgba(94,110,150,.34)'; c.beginPath();
    for (let x = -w / 2; x < w / 2; x += 21) { c.moveTo(x, -h / 2); c.lineTo(x, h / 2); }
    for (let y = -h / 2; y < h / 2; y += 21) { c.moveTo(-w / 2, y); c.lineTo(w / 2, y); }
    c.stroke();
  },
  kraft(c, w, h, r, col = '#b98f63') {
    c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h);
    for (let i = 0; i < w * h / 520; i++) {
      c.strokeStyle = r() < .5 ? 'rgba(80,50,25,.22)' : 'rgba(255,235,205,.26)'; c.lineWidth = .8;
      const x = (r() - .5) * w, y = (r() - .5) * h, a = r() * TAU, l = 3 + r() * 8;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
  },
  burlap(c, w, h, r) {
    c.fillStyle = '#8f6e58'; c.fillRect(-w / 2, -h / 2, w, h);
    for (let y = -h / 2, k = 0; y < h / 2; y += 5.2, k++) for (let x = -w / 2 + (k % 2) * 4, q = 0; x < w / 2; x += 8, q++) {
      const v = r();
      c.fillStyle = v < .5 ? 'rgba(226,196,170,.92)' : 'rgba(202,166,138,.92)';
      c.fillRect(x, y + (v - .5) * .9, 5.8, 3.4);
    }
  },
  /* 글자 없는 인쇄 종이: 점이 한쪽으로 갈수록 굵어진다 */
  half(c, w, h, r, col = '#f1ece0') {
    c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h); c.fillStyle = 'rgba(38,34,30,.62)';
    const s = 9, a = r() * TAU, ax = Math.cos(a), ay = Math.sin(a), m = Math.hypot(w, h) / 2; c.beginPath();
    for (let y = -h / 2, k = 0; y < h / 2 + s; y += s * .866, k++) for (let x = -w / 2 + (k % 2) * s / 2; x < w / 2 + s; x += s) { const q = clamp((x * ax + y * ay) / m * .62 + .3, 0, 1) * s * .52; if (q > .5) { c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); } }
    c.fill();
  },
  color(c, w, h, r, col) { c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h); }
};
const TAPES = {
  mask: ['마스킹', '#dfcb97'], stripe: ['줄무늬', '#f2a7ac'], dot: ['물방울', '#a9cfc0'],
  check: ['체크', '#f0cf6a'], clear: ['투명', '#ffffff'], black: ['검정', '#2b2b2d']
};
function paintTape(c, w, h, seed, kind, col) {
  const r = rng(seed), p = [], z = h / 7;
  for (let x = -w / 2; x <= w / 2; x += 14) p.push([x, -h / 2 + (r() - .5) * 1.4]);
  for (let y = -h / 2, k = 0; y <= h / 2; y += z, k++) p.push([w / 2 + (k % 2 ? 4 : -2) + (r() - .5) * 4, y]);
  for (let x = w / 2; x >= -w / 2; x -= 14) p.push([x, h / 2 + (r() - .5) * 1.4]);
  for (let y = h / 2, k = 0; y >= -h / 2; y -= z, k++) p.push([-w / 2 - (k % 2 ? 4 : -2) + (r() - .5) * 4, y]);
  const path = poly(p);
  c.save();
  c.globalAlpha = kind === 'clear' ? .42 : .9;
  c.fillStyle = col || TAPES[kind][1];
  c.fill(path);
  c.clip(path);
  c.globalAlpha = 1;
  if (kind === 'stripe') { c.strokeStyle = 'rgba(255,255,255,.62)'; c.lineWidth = 7; for (let x = -w; x < w; x += 19) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h * 2, -h); c.stroke(); } }
  if (kind === 'dot') { c.fillStyle = 'rgba(255,255,255,.75)'; for (let x = -w / 2, k = 0; x < w / 2; x += 13, k++) for (let y = -h / 2 + (k % 2) * 8 + 4; y < h / 2; y += 16) { c.beginPath(); c.arc(x, y, 3.1, 0, TAU); c.fill(); } }
  if (kind === 'check') { c.fillStyle = 'rgba(255,255,255,.4)'; for (let x = -w / 2; x < w / 2; x += 22) c.fillRect(x, -h / 2, 11, h); for (let y = -h / 2; y < h / 2; y += 22) c.fillRect(-w / 2, y, w, 11); }
  for (let i = 0; i < w / 26; i++) {
    const x = (r() - .5) * w, k = (r() - .5) * 16;
    c.strokeStyle = r() < .5 ? 'rgba(255,255,255,.3)' : 'rgba(70,48,16,.13)'; c.lineWidth = .8 + r() * 1.8;
    c.beginPath(); c.moveTo(x, -h / 2); c.lineTo(x + k, h / 2); c.stroke();
  }
  grain(c, -w / 2 - 6, -h / 2, w + 12, h, .14);
  c.restore();
}

/* ===== 5. 배경 ===== */
function creases(c, W, H, r, n, lo, hi) {
  for (let i = 0; i < n; i++) {
    let x = r() * W, y = r() * H, a = r() * TAU; const pts = [[x, y]];
    for (let k = 0; k < 7; k++) { a += (r() - .5) * .9; x += Math.cos(a) * (40 + r() * 90); y += Math.sin(a) * (40 + r() * 90); pts.push([x, y]); }
    [[lo, 0, 2.4], [hi, 1.8, 1.3]].forEach(([s, o, w]) => {
      c.strokeStyle = s; c.lineWidth = w; c.beginPath();
      pts.forEach(([px, py], j) => j ? c.lineTo(px + o, py + o) : c.moveTo(px + o, py + o)); c.stroke();
    });
  }
}
function mottle(c, W, H, r, n, dark, light) {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, R = 60 + r() * 240, g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, r() < .5 ? dark : light); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2);
  }
}
const BG = {
  quiet(c, W, H, w, r) {
    c.fillStyle = w.bg; c.fillRect(0, 0, W, H);
    const right = r() < .5, bw = W * (.4 + r() * .14), y = H * (.56 + r() * .08); c.fillStyle = w.block; c.fillRect(right ? W - bw : 0, y, bw, H - y);
    mottle(c, W, H, r, 10, 'rgba(90,70,40,.035)', 'rgba(255,255,255,.12)'); grain(c, 0, 0, W, H, .13);
  },
  film(c, W, H, w, r) {
    c.fillStyle = w.bg; c.fillRect(0, 0, W, H); const dark = !isLight(w.bg);
    mottle(c, W, H, r, 18, 'rgba(0,0,0,.14)', dark ? 'rgba(255,226,190,.045)' : 'rgba(255,255,255,.3)');
    for (let i = 0; i < 46; i++) { c.fillStyle = dark ? 'rgba(255,245,230,' + (.05 + r() * .2) + ')' : 'rgba(60,50,40,' + (.04 + r() * .14) + ')'; c.beginPath(); c.arc(r() * W, r() * H, .6 + r() * 1.5, 0, TAU); c.fill(); }
    grain(c, 0, 0, W, H, .2);
  },
  scrap(c, W, H, w, r) {
    c.fillStyle = w.bg; c.fillRect(0, 0, W, H);
    mottle(c, W, H, r, 46, 'rgba(0,0,0,.16)', 'rgba(255,255,255,.06)');
    creases(c, W, H, r, 22, 'rgba(0,0,0,.22)', 'rgba(255,255,255,.1)');
    grain(c, 0, 0, W, H, .3);
  },
  hand(c, W, H, w, r) {
    c.fillStyle = w.bg; c.fillRect(0, 0, W, H);
    mottle(c, W, H, r, 14, 'rgba(0,0,0,.05)', 'rgba(255,255,255,.04)');
    grain(c, 0, 0, W, H, .16);
  },
  diary(c, W, H, w, r) {
    c.fillStyle = w.bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = w.line; c.lineWidth = 1.3; c.beginPath();
    for (let x = 14; x < W; x += 29) { c.moveTo(x, 0); c.lineTo(x, H); }
    for (let y = 14; y < H; y += 29) { c.moveTo(0, y); c.lineTo(W, y); }
    c.stroke();
    grain(c, 0, 0, W, H, .1);
  },
  magazine(c, W, H, w, r) {
    c.fillStyle = w.bg; c.fillRect(0, 0, W, H);
    c.fillStyle = w.a;
    c.fill(poly([[0, H * (.46 + r() * .1)], [W, H * (.3 + r() * .12)], [W, H * .82], [0, H * .98]]));
    const cx = W * (r() < .5 ? .14 : .86), cy = H * .13, R = Math.min(W, H) * .4;
    c.fillStyle = w.b; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    c.fillStyle = w.ink; const dx = W * .5, dy = H * .9;
    for (let y = -14; y < 15; y++) for (let x = -34; x < 35; x++) {
      const k = 1 - Math.hypot(x / 34, y / 14); if (k <= 0) continue;
      c.beginPath(); c.arc(dx + x * 17 + (y % 2 ? 8.5 : 0), dy + y * 15, k * 6.6, 0, TAU); c.fill();
    }
    grain(c, 0, 0, W, H, .22);
  },
  cork(c, W, H, w, r) {
    c.fillStyle = w.bg; c.fillRect(0, 0, W, H);
    mottle(c, W, H, r, 40, 'rgba(70,38,12,.12)', 'rgba(255,232,196,.12)');
    for (let i = 0; i < W * H / 64; i++) {
      const v = r(); c.fillStyle = v < .42 ? w.lo : v < .84 ? w.hi : 'rgba(58,30,10,.42)';
      c.beginPath(); c.ellipse(r() * W, r() * H, 1 + r() * 4.4, .8 + r() * 2.4, r() * 3, 0, TAU); c.fill();
    }
    const f = 26;
    [[0, 0, W, f], [0, H - f, W, f], [0, 0, f, H], [W - f, 0, f, H]].forEach(([x, y, ww, hh]) => {
      c.save(); c.beginPath(); c.rect(x, y, ww, hh); c.clip(); c.fillStyle = w.frame; c.fillRect(x, y, ww, hh);
      const hor = ww > hh;
      for (let i = 0; i < 16; i++) {
        c.strokeStyle = r() < .6 ? 'rgba(50,25,8,.2)' : 'rgba(255,235,205,.22)'; c.lineWidth = .8 + r() * 1.6;
        const o = r() * f, q = (r() - .5) * 6; c.beginPath();
        if (hor) { c.moveTo(x, y + o); c.bezierCurveTo(x + ww * .3, y + o + q, x + ww * .6, y + o - q, x + ww, y + o); }
        else { c.moveTo(x + o, y); c.bezierCurveTo(x + o + q, y + hh * .3, x + o - q, y + hh * .6, x + o, y + hh); }
        c.stroke();
      }
      c.restore();
    });
    [[8, .16], [4, .22]].forEach(([l, a]) => { c.strokeStyle = 'rgba(40,18,4,' + a + ')'; c.lineWidth = l; c.strokeRect(f + l / 2, f + l / 2, W - 2 * f - l, H - 2 * f - l); });
    c.strokeStyle = 'rgba(255,240,215,.35)'; c.lineWidth = 2; c.strokeRect(1, 1, W - 2, H - 2);
  }
};
