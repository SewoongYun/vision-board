/* ===== 9. 보드 상태와 그리기 =====
   단위: 보드 가로 1000(세로형). 화면, 미리보기, 저장이 모두 같은 함수를 쓴다. */
const SIZES = {
  a4p: { n: 'A4 세로', W: 1000, H: 1414, pdf: [595.28, 841.89], out: 2.3 },
  a4l: { n: 'A4 가로', W: 1414, H: 1000, pdf: [841.89, 595.28], out: 2.3 },
  phone: { n: '휴대폰 배경', W: 1000, H: 2100, pdf: [400.9, 841.89], out: 1.44 }
};
const CUTS = {
  tear: '찢기', scissor: '가위', cutout: '사람·사물만', polaroid: '폴라로이드', stamp: '우표', film: '필름', plain: '네모',
  circle: '동그라미', heart: '하트', star: '별', cloud: '구름', flower: '꽃'
};
const IMG = {};           /* 사진 저장소: id -> {cv, cut, v, sample} */
let S = null;             /* 현재 보드 */
let uid = Date.now() % 1e7;
const nid = () => 'i' + (uid++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
/* way -1: 학생 사진에서 뽑은 두 색(st.hue)으로 만든 조합 */
const MW = {};
const wayOf = st => { if (st.way === -1 && st.hue && MINE[st.theme]) { const k = st.theme + st.hue; return MW[k] || (MW[k] = MINE[st.theme](...st.hue)); } return THEMES[st.theme].ways[st.way] || THEMES[st.theme].ways[0]; };
const colOf = (st, k) => !k ? k : k[0] === '#' ? k : (wayOf(st)[k] || '#222');
const isLight = hex => { const n = parseInt(hex.slice(1, 7), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) > 150; };

/* ----- 글씨 크기 재기 ----- */
const mx = mk(4, 4).getContext('2d');
const PADS = { plain: [.18, .12], tape: [.8, .26], wtape: [.8, .26], strip: [.42, .2], note: [1.0, .78], torn: [.85, .62], blob: [1.05, .95], ransom: [0, 0], cut: [0, 0], flat: [0, 0], puff: [0, 0], sketch: [0, 0], memo: [.65, .6], ticket: [1.5, .55] };
/* 한 글자씩 따로 오려 붙이는 글씨: [글자 사이, 기울기, 위아래 흔들림, 테두리] */
const GLY = { flat: [.012, 0, 0, .012], cut: [.02, .075, .035, .05], puff: [.055, .07, .03, .075], sketch: [.05, .1, .05, .05] };
let fontV = 0;
const TM = new Map();
function layText(it) {
  const key = [it.text, it.font, it.fs, it.style, it.seed, fontV].join('|');
  if (TM.has(key)) return TM.get(key);
  if (TM.size > 300) TM.clear();
  const fs = it.fs, lines = (it.text || ' ').split('\n'), lh = fs * FONTS[it.font][2], [px, py] = PADS[it.style] || PADS.plain;
  let o;
  if (it.style === 'ransom') {
    const r = rng(it.seed + 3), tiles = []; let W = 0, y = 0, c0 = -1;
    const rows = lines.map(l => {
      let x = 0; const row = [];
      for (const ch of l) {
        if (ch === ' ') { x += fs * .34; continue; }
        const f = pick(/\d/.test(ch) ? ['han', 'classic', 'serif', 'dohyeon', 'euljiro', 'han'] : ['han', 'batang', 'dohyeon', 'han', 'pen'], r), k = fs * (.86 + r() * .3) * (f === 'pen' ? 1.25 : 1);
        mx.font = fontCss(f, k);
        const w = mx.measureText(ch).width + fs * (.2 + r() * .16), h = fs * (1.12 + r() * .24);
        row.push({ ch, f, k, w, h, x: x + w / 2, dy: (r() - .5) * fs * .16, rot: (r() - .5) * .2, c: c0 = (c0 + 1 + Math.floor(r() * (c0 < 0 ? 5 : 4))) % 5, s: Math.floor(r() * 9999) });
        x += w - fs * .03;
      }
      W = Math.max(W, x);
      return { row, w: x };
    });
    rows.forEach((q, i) => q.row.forEach(t => { t.x -= q.w / 2; t.y = (i - (rows.length - 1) / 2) * fs * 1.28 + t.dy; tiles.push(t); }));
    o = { w: W + fs * .1, h: rows.length * fs * 1.28 + fs * .12, tiles, lines, lh };
  } else if (GLY[it.style]) {
    const [gap, tilt, hop, edge] = GLY[it.style], r = rng(it.seed + 7), b = edge * fs, tiles = []; let W = 0, up = 0, dn = 0, n = 0;
    mx.font = fontCss(it.font, fs); mx.textAlign = 'left';
    const rows = lines.map(l => { let x = 0; const row = []; for (const ch of l) { if (ch === ' ') { x += fs * .34; continue; } const g = mx.measureText(ch), a = -g.actualBoundingBoxLeft, w = g.actualBoundingBoxRight + g.actualBoundingBoxLeft; up = Math.max(up, g.actualBoundingBoxAscent); dn = Math.max(dn, g.actualBoundingBoxDescent); row.push({ ch, a, w, x: x + w / 2, dy: (n % 2 ? 1 : -1) * (.3 + r() * .7) * hop * fs * .5, rot: (r() - .5) * tilt, i: n++, s: Math.floor(r() * 9999) }); x += w + gap * fs; } W = Math.max(W, x - gap * fs); return { row, w: x - gap * fs }; });
    const lh2 = (up + dn) + fs * .16;
    rows.forEach((q, i) => q.row.forEach(t => { t.x -= q.w / 2; t.y = (i - (rows.length - 1) / 2) * lh2 + t.dy; tiles.push(t); }));
    o = { w: Math.max(W, fs * .4) + 2.6 * b, h: rows.length * lh2 - fs * .16 + 2.6 * b + hop * fs, tiles, lines, lh: lh2, mid: (up - dn) / 2, up, dn, b };
  } else {
    mx.font = fontCss(it.font, fs);
    const ws = lines.map(l => mx.measureText(l).width), g = mx.measureText('가나');
    const mid = ((g.actualBoundingBoxAscent || fs * .8) - (g.actualBoundingBoxDescent || fs * .1)) / 2;
    o = { w: Math.max(...ws, fs * .5) + 2 * px * fs, h: lines.length * lh + 2 * py * fs, lines, ws, lh, mid };
    if (it.style === 'memo') { o.h = Math.max(o.h, o.w * .6) + fs * .3; o.mid += fs * .2; }
    if (it.style === 'note') o.h = Math.max(o.h, o.w * .74);
  }
  TM.set(key, o);
  return o;
}
function sizeOf(it) {
  if (it.t === 'text') { const m = layText(it); return [m.w, m.h]; }
  return [it.w, it.h];
}

/* ----- 사진 채우기 ----- */
/* 세로로 긴 사진은 얼굴이 위쪽에 있을 때가 많아 위를 기준으로 자른다 */
const cyOf = (it, img) => it.cy != null ? it.cy : img && img.width / img.height < .85 ? .16 : .42;
function photoCanvas(st, it, img, w, h, ppu) {
  const cv = mk(w * ppu, h * ppu), c = cv.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingQuality = 'high';
  const z = (it.zoom || 1) * Math.max(cv.width / img.width, cv.height / img.height), dw = img.width * z, dh = img.height * z;
  const ox = (it.cx == null ? .5 : it.cx), oy = cyOf(it, img);
  c.drawImage(img, (cv.width - dw) * ox, (cv.height - dh) * oy, dw, dh);
  const w0 = wayOf(st);
  applyFilter(cv, it.fil, w0.pop, w0.paper, ppu, THEMES[st.theme].tone);
  return cv;
}
function putPhoto(c, st, it, x, y, w, h, ppu) {
  const im = IMG[it.src]; if (!im) { c.fillStyle = '#ccc'; c.fillRect(x, y, w, h); return; }
  c.drawImage(photoCanvas(st, it, im.cv, w, h, ppu), x, y, w, h);
  grain(c, x, y, w, h, .1);
}
/* 실루엣을 사방으로 밀어 그려 두꺼운 종이 테두리를 만든다 */
function dieCut(c, art, x, y, w, h, b, col) {
  const s = mk(art.width, art.height), q = s.getContext('2d');
  q.drawImage(art, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, s.width, s.height);
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; c.drawImage(s, x + Math.cos(a) * b, y + Math.sin(a) * b, w, h); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.drawImage(s, x + Math.cos(a) * b * .5, y + Math.sin(a) * b * .5, w, h); }
}

function paintPhoto(c, st, it, ppu) {
  const { w, h } = it, w0 = wayOf(st), bor = colOf(st, it.bor);
  if (it.cut === 'cutout' && IMG[it.src] && IMG[it.src].cut) {
    const cut = IMG[it.src].cut, cv = photoCanvas(st, { fil: it.fil }, cut, w, h, ppu);
    if (it.fil === 'half') { const q = cv.getContext('2d'); q.globalCompositeOperation = 'destination-in'; q.drawImage(cut, 0, 0, cv.width, cv.height); }
    if (bor) dieCut(c, cv, -w / 2, -h / 2, w, h, 8, bor);
    c.drawImage(cv, -w / 2, -h / 2, w, h);
  } else if (it.cut === 'tear') {
    paintTorn(c, w, h, it.seed, () => putPhoto(c, st, it, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, ppu), { edge: bor || '#fbf9f3' });
  } else if (it.cut === 'polaroid') {
    const m = Math.min(w, h) * .055, bt = h * .17;
    c.fillStyle = bor || '#fcfaf4'; c.fillRect(-w / 2, -h / 2, w, h);
    grain(c, -w / 2, -h / 2, w, h, .1);
    putPhoto(c, st, it, -w / 2 + m, -h / 2 + m, w - 2 * m, h - m - bt, ppu);
    c.strokeStyle = 'rgba(40,30,20,.24)'; c.lineWidth = 1; c.strokeRect(-w / 2 + m, -h / 2 + m, w - 2 * m, h - m - bt); c.strokeRect(-w / 2 + .5, -h / 2 + .5, w - 1, h - 1);
    if (it.cap) {
      let fs = bt * .66; c.font = fontCss('pen', fs); const tw = c.measureText(it.cap).width; if (tw > w - 3 * m) fs *= (w - 3 * m) / tw;
      c.font = fontCss('pen', fs); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = isLight(bor || '#fcfaf4') ? '#2d2a33' : '#fff'; c.fillText(it.cap, 0, h / 2 - bt * .47);
    }
  } else if (it.cut === 'film') {
    /* 필름 한 칸: 긴 쪽을 따라 구멍이 난다 */
    const side = h > w * 1.08, L = side ? h : w, D = side ? w : h, t = clamp(Math.min(w, h) * .105, 13, 36), n = Math.max(4, Math.round(L / (t * 1.02))), at = (a, b, p, q) => side ? [b, a, q, p] : [a, b, p, q];
    c.fillStyle = '#12100e'; c.fillRect(-w / 2, -h / 2, w, h); grain(c, -w / 2, -h / 2, w, h, .2);
    c.fillStyle = '#ece3d2'; c.beginPath(); for (let i = 0; i < n; i++) for (const e of [-1, 1]) c.roundRect(...at(-L / 2 + (i + .5) * L / n - t * .22, e * (D / 2 - t * .5) - t * .28, t * .44, t * .56), t * .1); c.fill();
    c.save(); c.beginPath(); c.roundRect(...at(-L / 2 + t * .32, -D / 2 + t, L - t * .64, D - 2 * t), t * .16); c.clip(); putPhoto(c, st, it, ...at(-L / 2 + t * .3, -D / 2 + t - 1, L - t * .6, D - 2 * t + 2), ppu); c.restore();
  } else if (it.cut === 'stamp') {
    const n = [Math.max(5, Math.round(w / 23)), Math.max(5, Math.round(h / 23))];
    c.fillStyle = bor || '#fff'; c.fillRect(-w / 2, -h / 2, w, h); grain(c, -w / 2, -h / 2, w, h, .1);
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.beginPath();
    for (let i = 0; i <= n[0]; i++) for (const y of [-h / 2, h / 2]) { const x = -w / 2 + i * w / n[0]; c.moveTo(x + 6.5, y); c.arc(x, y, 6.5, 0, TAU); }
    for (let i = 0; i <= n[1]; i++) for (const x of [-w / 2, w / 2]) { const y = -h / 2 + i * h / n[1]; c.moveTo(x + 6.5, y); c.arc(x, y, 6.5, 0, TAU); }
    c.fill(); c.globalCompositeOperation = 'source-over';
    putPhoto(c, st, it, -w / 2 + 17, -h / 2 + 17, w - 34, h - 34, ppu);
    c.strokeStyle = 'rgba(30,30,40,.25)'; c.lineWidth = 1; c.strokeRect(-w / 2 + 17, -h / 2 + 17, w - 34, h - 34);
  } else {
    const pts = SHAPES[it.cut] ? shapePts(it.cut, w, h, it.seed) : scissor(w, h, it.seed, it.cut === 'plain' ? .004 : .034), p = poly(pts);
    if (bor) { c.strokeStyle = c.fillStyle = bor; c.lineWidth = 18; c.lineJoin = 'round'; c.stroke(p); c.fill(p); }
    c.save(); c.clip(p); putPhoto(c, st, it, -w / 2 - 12, -h / 2 - 12, w + 24, h + 24, ppu);
    if (!bor) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.stroke(p); }
    c.restore();
  }
  if (it.fix && it.fix !== 'none') paintFix(c, it.fix, h, it.seed, w0);
}

/* 큰 글자: 종이에서 오린 글자(cut), 풍선 글자(puff), 분필 글자(sketch) */
function paintGlyphs(c, st, it, m, ppu) {
  const w0 = wayOf(st), fs = it.fs, r0 = rng(it.seed + 21), mixed = it.col === 'mix', fg = mixed ? w0.pop : colOf(st, it.col), light = isLight(w0.pop) ? '#fdfbf4' : w0.sun;
  const k0 = Math.floor(r0() * 4);
  const font = fontCss(it.font, fs), H = m.up + m.dn;
  m.tiles.forEach(t => {
    const pad = m.b * 2 + 6, tw = t.w + 2 * pad, th = H + 2 * pad, q = mk(tw * ppu, th * ppu), x = q.getContext('2d'), ox = pad - t.a, oy = pad + m.up;
    const pen = (cx, dx = 0, dy = 0) => { cx.font = font; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.lineJoin = cx.lineCap = 'round'; return [ox + dx * fs, oy + dy * fs]; };
    x.scale(ppu, ppu);
    c.save(); c.translate(t.x, t.y); c.rotate(t.rot);
    const lay = () => c.drawImage(q, -tw / 2, -th / 2, tw, th), under = (col, wd) => { const e = mk(q.width, q.height), y = e.getContext('2d'); y.scale(ppu, ppu); const [a, b] = pen(y); y.strokeStyle = y.fillStyle = col; y.lineWidth = wd; y.strokeText(t.ch, a, b); y.fillText(t.ch, a, b); c.save(); c.shadowColor = 'rgba(20,10,4,.42)'; c.shadowBlur = fs * .035 * ppu; c.shadowOffsetX = fs * .008 * ppu; c.shadowOffsetY = fs * .018 * ppu; c.drawImage(e, -tw / 2, -th / 2, tw, th); c.restore(); };
    const [a, b] = pen(x);
    if (it.style === 'flat') {
      x.fillStyle = fg; x.fillText(t.ch, a, b); x.globalCompositeOperation = 'destination-out'; grain(x, 0, 0, tw, th, .2); lay();
    } else if (it.style === 'cut') {
      /* 한 글자만 강조색, 나머지는 같은 색 종이 */
      const kind = 'color', col = mixed ? (t.i % 4 === k0 ? w0.pop : w0.ink) : fg, r = rng(t.s);
      under('#fffdf7', m.b * 2);
      x.fillStyle = '#000'; x.fillText(t.ch, a, b); x.globalCompositeOperation = 'source-atop'; x.save(); x.translate(tw / 2, th / 2); x.rotate((r() - .5) * .3); PAPER[kind === 'check' ? 'color' : kind](x, tw * 1.4, th * 1.4, r, col); if (kind === 'check') { const q = fs * .085; x.fillStyle = isLight(col) ? 'rgba(120,60,20,.2)' : 'rgba(255,255,255,.26)'; for (let i = -12; i < 12; i++) { x.fillRect(i * q * 2, -th, q, th * 2); x.fillRect(-tw, i * q * 2, tw * 2, q); } } x.restore();
      const g = x.createLinearGradient(0, 0, tw, th); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = g; x.fillRect(0, 0, tw, th); grain(x, 0, 0, tw, th, .16);
      x.strokeStyle = 'rgba(40,24,12,.34)'; x.lineWidth = Math.max(1, fs * .007); x.strokeText(t.ch, a, b); lay();
    } else if (it.style === 'puff') {
      const col = fg, crescent = (dx, dy, tone, al) => { const e = mk(q.width, q.height), y = e.getContext('2d'); y.scale(ppu, ppu); let [p, z] = pen(y, dx * .5, dy * .5); y.fillStyle = y.strokeStyle = tone; y.lineWidth = fs * .02; y.fillText(t.ch, p, z); y.strokeText(t.ch, p, z); y.globalCompositeOperation = 'destination-out'; [p, z] = pen(y, dx * 1.35, dy * 1.35); y.lineWidth = fs * .035; y.fillText(t.ch, p, z); y.strokeText(t.ch, p, z); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = al; x.drawImage(e, 0, 0); x.restore(); };
      under('#ffffff', m.b * 2);
      x.fillStyle = x.strokeStyle = col; x.lineWidth = fs * .075; x.strokeText(t.ch, a, b); x.fillText(t.ch, a, b);
      x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, 0, tw * .3, th); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(70,10,40,.2)'); x.fillStyle = g; x.fillRect(0, 0, tw, th); x.globalCompositeOperation = 'source-over';
      crescent(-.03, -.036, '#5a2036', .2); crescent(.03, .036, '#ffffff', .85); lay();
    } else {
      const r = rng(t.s); x.fillStyle = fg; x.fillText(t.ch, a, b); x.globalCompositeOperation = 'source-in'; x.clearRect(0, 0, 0, 0);
      const e = mk(q.width, q.height), y = e.getContext('2d'); y.scale(ppu, ppu); y.strokeStyle = fg; y.lineWidth = fs * .013; y.lineCap = 'round'; for (let i = -th; i < tw + th; i += fs * .034) { y.globalAlpha = .35 + r() * .45; y.beginPath(); y.moveTo(i + (r() - .5) * 4, th); y.lineTo(i + th * .8 + (r() - .5) * 4, 0); y.stroke(); }
      x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(e, 0, 0); x.globalCompositeOperation = 'source-over'; x.scale(ppu, ppu);
      x.strokeStyle = fg; for (const [dx, dy, wd, al] of [[0, 0, .026, .95], [.007, -.006, .014, .8], [.034, .03, .012, .55]]) { x.globalAlpha = al; x.lineWidth = fs * wd; const [p, z] = pen(x, dx, dy); x.strokeText(t.ch, p, z); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; grain(x, 0, 0, tw, th, .55); lay();
    }
    c.restore();
  });
}

function paintText(c, st, it, ppu) {
  const m = layText(it), { w, h } = m, w0 = wayOf(st), fg = colOf(st, it.col), bg = colOf(st, it.bg), fs = it.fs, r = rng(it.seed);
  if (GLY[it.style]) return paintGlyphs(c, st, it, m, ppu);
  if (it.style === 'ransom') {
    const hit = [w0.pop, isLight(w0.pop) ? w0.ink : '#fff'], set = [[w0.paper, w0.ink], hit, [w0.ink, w0.paper], ['#ffffff', w0.ink], [w0.ink, '#ffffff']];
    m.tiles.forEach(t => {
      const [b, f] = set[t.c]; c.save(); c.translate(t.x, t.y); c.rotate(t.rot);
      const p = poly(scissor(t.w, t.h, t.s, .09));
      c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 5 * ppu; c.shadowOffsetY = 2 * ppu; c.fillStyle = b; c.fill(p); c.restore();
      c.save(); c.clip(p); grain(c, -t.w, -t.h, t.w * 2, t.h * 2, .16); c.restore();
      c.font = fontCss(t.f, t.k); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = f;
      const g = c.measureText(t.ch); c.fillText(t.ch, 0, (g.actualBoundingBoxAscent - g.actualBoundingBoxDescent) / 2);
      c.restore();
    });
    return;
  }
  const line = i => (i - (m.lines.length - 1) / 2) * m.lh;
  if (it.style === 'tape' || it.style === 'wtape') paintTape(c, w, h, it.seed, it.style === 'tape' ? 'mask' : pick(['stripe', 'dot', 'check'], r), bg);
  if (it.style === 'strip') m.lines.forEach((l, i) => {
    const lw = m.ws[i] + fs * .84, lh = m.lh + fs * .3; c.save(); c.translate(0, line(i)); c.rotate((r() - .5) * .02);
    const p = poly(scissor(lw, lh, it.seed + i, .05)); c.fillStyle = bg || '#fff'; c.fill(p); c.clip(p); grain(c, -lw / 2, -lh, lw, lh * 2, .12); c.restore();
  });
  if (it.style === 'note') paintTorn(c, w, h, it.seed, () => PAPER.lined(c, w + 30, h + 30, r, bg), { rough: .85 });
  if (it.style === 'torn') paintTorn(c, w, h, it.seed, () => PAPER.color(c, w + 30, h + 30, r, bg), { rough: .8, lip: st.theme === 'hand' ? .3 : .9, edge: st.theme === 'hand' ? bg : '#fffdf8' });
  if (it.style === 'blob') { const p = poly(blobPts(w * 1.02, h * 1.04, it.seed)); c.fillStyle = bg; c.fill(p); c.save(); c.clip(p); grain(c, -w, -h, w * 2, h * 2, .1); c.restore(); }
  if (it.style === 'memo') {
    const p = poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2 - 5], [w * .18, h / 2 + 1], [-w / 2, h / 2 + 2]]); c.fillStyle = bg; c.fill(p); c.save(); c.clip(p); grain(c, -w / 2, -h / 2, w, h + 4, .1);
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(0,0,0,.08)'); g.addColorStop(.18, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,255,255,.2)'); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h + 4); c.restore();
    if (st.theme === 'cork') paintFix(c, 'pin', h - 6, it.seed, { ...w0, pins: [w0.pop, '#2f62b5', '#3d8a5c', '#e8b02e'] });
  }
  if (it.style === 'ticket') {
    c.fillStyle = bg; c.fillRect(-w / 2, -h / 2, w, h); grain(c, -w / 2, -h / 2, w, h, .14);
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); const n = Math.max(4, Math.round(h / 15));
    for (let i = 0; i <= n; i++) for (const x of [-w / 2, w / 2]) { const y = -h / 2 + i * h / n; c.moveTo(x + 4.6, y); c.arc(x, y, 4.6, 0, TAU); } c.fill(); c.globalCompositeOperation = 'source-over';
    const mark = w0.pop === bg ? fg : w0.pop; c.strokeStyle = mark; c.lineWidth = 2.6; c.strokeRect(-w / 2 + 14, -h / 2 + 9, w - 28, h - 18);
    c.setLineDash([6, 5]); c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * (w / 2 - fs * 1.02), -h / 2 + 9); c.lineTo(s * (w / 2 - fs * 1.02), h / 2 - 9); } c.stroke(); c.setLineDash([]);
    c.fillStyle = mark; c.font = fontCss('dohyeon', Math.min(fs * .46, h * .22)); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const s of [-1, 1]) { c.save(); c.translate(s * (w / 2 - fs * .66), 0); c.rotate(s * -Math.PI / 2); c.fillText('NO. ' + st.year, 0, 0); c.restore(); }
  }
  c.font = fontCss(it.font, fs); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = fg;
  if (it.style === 'plain') { c.save(); c.shadowColor = isLight(fg) ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.55)'; c.shadowBlur = 8 * ppu; c.strokeStyle = isLight(fg) ? (isLight(w0.ink) ? '#22242c' : w0.ink) : '#ffffff'; c.globalAlpha = .78; c.lineJoin = 'round'; c.lineWidth = fs * .2; m.lines.forEach((l, i) => c.strokeText(l, 0, line(i) + m.mid)); c.restore(); }
  m.lines.forEach((l, i) => c.fillText(l, 0, line(i) + m.mid));
}

/* 스티커 위 글씨: 칸에 맞춰 줄을 나누고 크기를 정한다 */
const HOLLOW = ['ring', 'frame', 'dheart', 'dstar', 'under', 'arrow', 'swirl', 'crown', 'mark'];
const sayBox = it => (STK[it.kind] && STK[it.kind].say) || SAY[it.kind] || (PAPER[it.kind] ? SAY.paper : [0, 0, .74, .5]);
const FS = new Map();
function fitSay(text, font, bw, bh) {
  const key = [text, font, bw.toFixed(1), bh.toFixed(1), fontV].join('|'); if (FS.has(key)) return FS.get(key); if (FS.size > 200) FS.clear();
  const lh = FONTS[font][2], wide = t => mx.measureText(t).width; let broke = false;
  const wrap = fs => { mx.font = fontCss(font, fs); broke = false; const out = []; for (const para of text.split('\n')) { let line = ''; for (const word of para.split(/(?<=\s)/)) { if (wide((line + word).trimEnd()) <= bw) { line += word; continue; } if (line.trim()) out.push(line.trim()); line = ''; if (wide(word.trim()) <= bw) line = word; else { broke = true; for (const ch of word) { if (line && wide(line + ch) > bw) { out.push(line); line = ''; } line += ch; } } } out.push(line.trim()); } return out; };
  const best = soft => { let lo = 4, hi = bh * 1.1; for (let i = 0; i < 12; i++) { const k = (lo + hi) / 2, n = wrap(k); if (n.length * lh * k <= bh * 1.04 && (soft || !broke)) lo = k; else hi = k; } return lo; };
  let fs = best(false); const f2 = best(true); if (fs < f2 * .5) fs = f2; const o = { fs, lines: wrap(fs) }; FS.set(key, o); return o;
}
function sayCol(st, it) {
  if (it.tc) return colOf(st, it.tc);
  if (HOLLOW.includes(it.kind)) return colOf(st, it.col);
  if (it.kind === 'book') return '#2b2833';
  const k = it.kind === 'news' || it.kind === 'kraft' || it.kind === 'burlap' ? '#d8c8ae' : colOf(st, it.col) || (it.kind === 'tape' ? (TAPES[it.pat || 'mask'] || TAPES.mask)[1] : '#f8f6ef'); return isLight(k) ? '#2b2833' : '#ffffff';
}
function paintSay(c, st, it) {
  if (!it.txt || !it.txt.trim()) return;
  const [x, y, bw, bh] = sayBox(it), f = it.tf && FONTS[it.tf] ? it.tf : 'gaegu', k = it.ts || 1, col = sayCol(st, it), m = fitSay(it.txt, f, it.w * bw, it.h * bh), fs = m.fs * k, lh = fs * FONTS[f][2];
  c.save(); c.translate(x * it.w, y * it.h); c.font = fontCss(f, fs); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  const g = c.measureText('가나'), mid = ((g.actualBoundingBoxAscent || fs * .8) - (g.actualBoundingBoxDescent || fs * .1)) / 2, at = i => (i - (m.lines.length - 1) / 2) * lh + mid;
  if (!(STK[it.kind] && STK[it.kind].say && it.kind !== 'frame') && it.kind !== 'tape' && it.kind !== 'color') { c.strokeStyle = isLight(col) ? 'rgba(30,26,34,.55)' : 'rgba(255,255,255,.8)'; c.lineWidth = fs * .17; m.lines.forEach((l, i) => c.strokeText(l, 0, at(i))); }
  c.fillStyle = col; m.lines.forEach((l, i) => c.fillText(l, 0, at(i))); c.restore();
}
/* 손으로 쓴 획: 조각 너비를 1로 본 좌표라 조각과 함께 커지고 돌아간다 */
function paintInk(c, list, k = 1) {
  c.lineCap = c.lineJoin = 'round';
  for (const s of list) { const p = s.p; c.strokeStyle = c.fillStyle = s.c; c.lineWidth = s.k * k; if (p.length < 4) { c.beginPath(); c.arc(p[0] * k, p[1] * k, s.k * k / 2, 0, TAU); c.fill(); continue; } c.beginPath(); c.moveTo(p[0] * k, p[1] * k); for (let i = 2; i < p.length - 2; i += 2) c.quadraticCurveTo(p[i] * k, p[i + 1] * k, (p[i] + p[i + 2]) / 2 * k, (p[i + 1] + p[i + 3]) / 2 * k); c.lineTo(p[p.length - 2] * k, p[p.length - 1] * k); c.stroke(); }
}
function paintSticker(c, st, it, ppu) {
  const { w, h } = it, col = colOf(st, it.col), r = rng(it.seed);
  if (it.kind === 'tape') { paintTape(c, w, h, it.seed, it.pat || 'mask', col); paintSay(c, st, it); return; }
  if (PAPER[it.kind]) { paintTorn(c, w, h, it.seed, () => PAPER[it.kind](c, w + 30, h + 30, r, col || undefined), {}); paintSay(c, st, it); return; }
  const k = STK[it.kind]; if (!k) return;
  const art = mk(w * ppu, h * ppu), a = art.getContext('2d'); a.scale(w * ppu / 100, h * ppu / 100);
  k.d(a, col, r);
  if (k.out) { dieCut(c, art, -w / 2, -h / 2, w, h, 6.2, k.line || '#ffffff'); if (k.line) dieCut(c, art, -w / 2, -h / 2, w, h, 5, '#ffffff'); }
  c.drawImage(art, -w / 2, -h / 2, w, h);
  paintSay(c, st, it);
}

/* ----- 조각 한 장을 그림으로 만들어 보관 ----- */
const PAD = 40, BC = new Map();
const SHADOW = it => it.t === 'ink' || it.style === 'sketch' || it.style === 'flat' ? null : GLY[it.style] ? [.26, 9, 2, 5] : it.t === 'photo' ? [.42, 13, 3, 7] : it.t === 'sticker' ? (PAPER[it.kind] ? [.36, 11, 2, 5] : it.kind === 'tape' ? [.2, 4, 1, 2] : [.3, 7, 2, 4]) : it.style === 'plain' ? null : it.style === 'ransom' ? [.2, 4, 1, 2] : it.style === 'tape' || it.style === 'wtape' ? [.24, 5, 1, 3] : [.38, 11, 2, 5];
function keyOf(st, it) {
  const { x, y, rot, id, auto, uCut, uFil, uBor, uFix, uSty, link, role, ...o } = it;
  return JSON.stringify(o) + st.theme + st.way + (st.way < 0 ? st.hue : '') + fontV + (it.src && IMG[it.src] ? IMG[it.src].v : '');
}
function bitmap(st, it, ppu, cache) {
  const k = keyOf(st, it) + ppu.toFixed(3), old = cache && cache.get(it.id);
  if (old && old.k === k) return old;
  const [w, h] = sizeOf(it), cv = mk((w + 2 * PAD) * ppu, (h + 2 * PAD) * ppu), c = cv.getContext('2d');
  c.translate(cv.width / 2, cv.height / 2); c.scale(ppu, ppu);
  c.imageSmoothingQuality = 'high';
  if (it.t !== 'ink') (it.t === 'photo' ? paintPhoto : it.t === 'text' ? paintText : paintSticker)(c, st, it, ppu);
  if (it.ink) paintInk(c, it.ink, w);
  const e = { k, cv, w, h, sh: null }, s = SHADOW(it);
  if (s) {
    const q = Math.min(ppu, .7), sp = PAD + 26, sh = mk((w + 2 * sp) * q, (h + 2 * sp) * q), x = sh.getContext('2d');
    x.shadowColor = 'rgba(18,10,4,' + s[0] + ')'; x.shadowBlur = s[1] * 2 * q; x.shadowOffsetX = 9000;
    x.drawImage(cv, 26 * q - 9000, 26 * q, (w + 2 * PAD) * q, (h + 2 * PAD) * q);
    e.sh = sh; e.sp = sp; e.sx = s[2]; e.sy = s[3];
  }
  if (cache) cache.set(it.id, e);
  return e;
}
const BGC = new Map();
function background(st, ppu) {
  const z = SIZES[st.size], k = [st.theme, st.way, st.way < 0 ? st.hue : '', st.size, st.bgSeed, ppu.toFixed(3)].join();
  if (BGC.has(k)) return BGC.get(k);
  const cv = mk(z.W * ppu, z.H * ppu), c = cv.getContext('2d');
  c.scale(ppu, ppu); BG[st.theme](c, z.W, z.H, wayOf(st), rng(st.bgSeed));
  if (BGC.size > 24) BGC.delete(BGC.keys().next().value);
  if (ppu < 2) BGC.set(k, cv);
  return cv;
}
/* 다 붙인 뒤 얹는 빛: 필름에 스민 빛(leak), 창문으로 드는 빛(window), 가장자리 그늘(film) */
const GLOW = new Map();
function glow(c, st, W, H) {
  const T = THEMES[st.theme], k = st.theme + st.size + st.bgSeed % 7; if (!T.light && !T.film) return;
  let e = GLOW.get(k);
  if (!e) {
    if (GLOW.size > 12) GLOW.clear();
    const q = T.light === 'window' ? .05 : .16, cv = mk(W * q, H * q), x = cv.getContext('2d'), r = rng(st.bgSeed % 7 + 3), side = r() < .5 ? 0 : 1; x.scale(q, q);
    const spot = (px, py, R, a) => { const g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, a); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); };
    if (T.light === 'window') { x.fillStyle = '#7a7a7e'; x.fillRect(0, 0, W, H); x.save(); x.translate(W * (side ? .1 : .3), -H * .1); x.transform(1, .16, side ? .5 : -.5, 1, side ? 0 : W * .5, 0); x.fillStyle = '#c2bbae'; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) x.fillRect(i * W * .3, j * H * .3, W * .26, H * .27); x.restore(); }
    else { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); if (T.light) { spot(side ? W : 0, H * (.1 + r() * .3), W * .62, 'rgba(255,122,48,.3)'); spot(side ? W * .2 : W * .8, H, W * .5, 'rgba(255,92,110,.14)'); } }
    e = { cv, op: T.light === 'window' ? 'soft-light' : 'screen' }; GLOW.set(k, e);
  }
  c.save(); if (T.light) { c.globalCompositeOperation = e.op; c.globalAlpha = T.light === 'window' ? .55 : 1; c.drawImage(e.cv, 0, 0, W, H); }
  if (T.film) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.hypot(W, H) * .56); g.addColorStop(0, 'rgba(20,10,4,0)'); g.addColorStop(1, 'rgba(20,10,4,.2)'); c.fillStyle = g; c.fillRect(0, 0, W, H); grain(c, 0, 0, W, H, .07); }
  c.restore();
}
/* live: 손으로 늘이는 중인 조각은 다시 그리지 않고 늘려서만 보여 준다 */
function paintBoard(c, st, ppu, cache, live) {
  const z = SIZES[st.size];
  c.save(); c.imageSmoothingQuality = 'high';
  c.drawImage(background(st, ppu), 0, 0);
  c.scale(ppu, ppu);
  c.beginPath(); c.rect(0, 0, z.W, z.H); c.clip();
  for (const it of st.items) {
    let e = live && live === it.id && cache ? cache.get(it.id) : null; if (!e) e = bitmap(st, it, ppu, cache);
    const [w] = sizeOf(it), k = w / e.w;
    if (e.sh) { c.save(); c.translate(it.x + e.sx, it.y + e.sy); c.rotate(it.rot); c.scale(k, k); c.drawImage(e.sh, -e.w / 2 - e.sp, -e.h / 2 - e.sp, e.w + 2 * e.sp, e.h + 2 * e.sp); c.restore(); }
    c.save(); c.translate(it.x, it.y); c.rotate(it.rot); c.scale(k, k); c.drawImage(e.cv, -e.w / 2 - PAD, -e.h / 2 - PAD, e.w + 2 * PAD, e.h + 2 * PAD); c.restore();
  }
  glow(c, st, z.W, z.H);
  c.restore();
}

/* ===== 10. 자동 꾸미기: 디자인에 맞춰 오리고, 겹쳐서 배치 ===== */
function dress(st, seed) {
  const T = THEMES[st.theme], r = rng(seed), k = Math.floor(r() * 97), ph = st.items.filter(i => i.t === 'photo');
  ph.forEach((p, i) => {
    if (!p.uCut) {
      p.cut = st.cutAll === 'mix' ? T.cuts[(k + i) % T.cuts.length] : st.cutAll;
      if (p.cut === 'cutout' && !IMG[p.src].cut) p.cut = 'scissor';
      const im = IMG[p.src].cv, a = im.width / im.height; if (st.cutAll === 'mix' && SHAPES[p.cut] && (a < .74 || a > 1.6)) p.cut = T.cuts.find(c => !SHAPES[c]);
    }
    if (!p.uFil) p.fil = T.fils[(k + i) % T.fils.length];
    if (!p.uBor) p.bor = p.cut === 'cutout' ? (st.theme === 'hand' ? 'pop' : '#ffffff') : p.cut === 'tear' ? '#fbf9f3' : p.cut === 'polaroid' ? '#fcfaf4' : p.cut === 'stamp' ? '#ffffff' : T.bor[(k + i) % T.bor.length];
    if (!p.uFix) p.fix = p.cut === 'cutout' ? 'none' : T.fix[(k + i) % T.fix.length];
    p.seed = Math.floor(r() * 1e6);
  });
  st.items.forEach(t => {
    if (t.t !== 'text' || t.auto) return;
    t.seed = Math.floor(r() * 1e6);
    if (!t.uSty) { const q = T[t.role] || T.phrase; t.style = q.style; t.font = q.font; t.col = q.col; t.bg = q.bg; }
  });
}
function aspectOf(p) {
  const im = IMG[p.src]; if (!im) return 1;
  const c = p.cut === 'cutout' && im.cut ? im.cut : im.cv; return c.width / c.height;
}
/* 칸(cw x ch)에 맞춰 사진 크기를 정한다 */
function fitPhoto(p, cw, ch) {
  const a = aspectOf(p);
  if (p.cut === 'cutout') { const k = Math.min(cw * 1.08 / a, ch * 1.08); p.h = k; p.w = k * a; return; }
  if (p.cut === 'polaroid') { const w = Math.min(cw, ch * .86); p.w = w; p.h = w * 1.18; return; }
  if (SHAPES[p.cut]) { const s = Math.min(cw * 1.06, ch * 1.06); p.w = s * (p.cut === 'cloud' ? 1.12 : 1); p.h = s * (p.cut === 'heart' ? .95 : p.cut === 'cloud' ? .86 : 1); return; }
  p.w = Math.min(cw, ch * a * 1.55); p.h = Math.min(ch, cw / a * 1.55);
}
/* 칸 나누기: 사진마다 정한 비중대로 자리를 반씩 쪼갠다 */
function carve(box, list, r, out) {
  if (list.length === 1) { out.push([box, list[0]]); return; }
  const [x, y, w, h] = box, n = list.length, k = n < 4 ? 1 + Math.floor(r() * (n - 1)) : Math.round(n * (.32 + r() * .36)), a = list.slice(0, k), b = list.slice(k), sum = l => l.reduce((t, q) => t + q.g, 0), q = clamp(sum(a) / (sum(a) + sum(b)), .27, .73);
  if (w > h * (.72 + r() * .62)) { carve([x, y, w * q, h], a, r, out); carve([x + w * q, y, w * (1 - q), h], b, r, out); } else { carve([x, y, w, h * q], a, r, out); carve([x, y + h * q, w, h * (1 - q)], b, r, out); }
}
const wantOf = p => p.cut === 'polaroid' ? .85 : SHAPES[p.cut] ? 1 : clamp(aspectOf(p), .62, 1.6);
/* 큰 연도를 가운데 두고, 사진은 그 둘레에 크고 작게. 여러 배치를 만들어 보고 사진 비율에 가장 잘 맞는 것을 고른다 */
function relayout(st, seed) {
  const T = THEMES[st.theme], { W, H } = SIZES[st.size], r = rng(seed + 11), land = W > H;
  st.items = st.items.filter(i => !i.auto);
  st.bgSeed = seed % 1000 + 1;
  const title = st.items.find(i => i.role === 'title'), sub = st.items.find(i => i.role === 'sub'), ph = st.items.filter(i => i.t === 'photo');
  const free = st.items.filter(i => i.t !== 'photo' && i !== title && i !== sub), n = ph.length, mg = T.margin; let Y = null;
  if (title) {
    title.fs = 100; const [w, h] = sizeOf(title); title.fs = 100 * Math.min(W * (land ? .42 : .68) / w, H * (land ? .4 : .28) / h);
    const [w2, h2] = sizeOf(title); title.rot = (r() - .5) * .05; title.x = W / 2; title.y = H * (!land && n === 1 ? .57 : .5) + (r() - .5) * H * .016; Y = [title.x, title.y, w2, h2];
  }
  /* 사진이 들어갈 자리: 세로 보드는 위아래, 가로 보드는 네 둘레 */
  const zones = []; let boxes = [], spare = [];
  if (!Y) zones.push([mg, mg, W - 2 * mg, H - 2 * mg]);
  else {
    const t = Y[1] - Y[3] / 2 + T.tuck * Y[3], b = Y[1] + Y[3] / 2 - T.tuck * Y[3] * .4;
    if (!land) zones.push([mg, mg, W - 2 * mg, t - mg], [mg, b, W - 2 * mg, H - mg - b]);
    else { const lx = Y[0] - Y[2] / 2 + T.tuck * Y[3] * .7, rx = W - lx; zones.push([mg, mg, lx - mg, H - 2 * mg], [rx, mg, W - mg - rx, H - 2 * mg]); if (n > 2) zones.push([lx, mg, rx - lx, t - mg]); if (n > 3) zones.push([lx, b, rx - lx, H - mg - b]); }
  }
  if (n) {
    let best = 1e9; const zs = zones.slice(0, Math.max(1, Math.min(n, zones.length))), size = zs.map(z => z[2] * z[3]), all = size.reduce((a, b) => a + b, 0), small = Math.min(W, H) * (n > 12 ? .15 : .2); spare = zones.slice(zs.length);
    for (let go = 0; go < 260; go++) {
      const list = ph.map(p => ({ p, k: r() })).sort((a, b) => a.k - b.k); list.forEach((q, i) => { q.g = n < 3 ? 1 : i === 0 ? T.hero || 2.3 : i === 1 && n > 4 ? 1.65 : .85 + r() * .4; }); list.sort(() => r() - .5);
      const cnt = zs.map(() => 1); let left = n - zs.length; while (left-- > 0) { let m = 0, v = -1; cnt.forEach((c, i) => { const q = size[i] / all / c * (.8 + r() * .4); if (q > v) { v = q; m = i; } }); cnt[m]++; }
      const out = []; let i = 0; zs.forEach((z, j) => { carve(z, list.slice(i, i + cnt[j]), r, out); i += cnt[j]; });
      let cost = 0; for (const [[, , w, h], q] of out) { const d = Math.abs(Math.log(w / h / wantOf(q.p))); cost += Math.max(0, d - .16) ** 2 * (q.g > 1.5 ? 1.6 : 1); if (Math.min(w, h) < small) cost += 1.5; }
      cost /= n; if (cost < best) { best = cost; boxes = out; }
    }
  }
  const spots = [];
  boxes.forEach(([[x, y, w, h], q]) => {
    const p = q.p; const big = q.g > 1.5, air = big ? 1 : 1 - r() * (T.air || 0); fitPhoto(p, w * T.over * air, h * T.over * air); /* 칸보다 작게 넣은 만큼 한쪽으로 붙여 여백을 만든다 */
    p.x = x + w / 2 + (T.air ? (r() < .5 ? -1 : 1) * Math.max(0, w * T.over - p.w) / 2 : (r() - .5) * w * .05); p.y = y + h / 2 + (T.air ? (r() < .5 ? -1 : 1) * Math.max(0, h * T.over - p.h) / 2 : (r() - .5) * h * .05); p.rot = (r() - .5) * 2 * T.rot * (q.g > 1.5 ? .55 : 1) * Math.PI / 180; spots.push([p.x, p.y, p.w, p.h]);
  });
  const inside = it => { const [w, h] = sizeOf(it), c = Math.abs(Math.cos(it.rot)), s = Math.abs(Math.sin(it.rot)), hw = (w * c + h * s) / 2 + 10, hh = (w * s + h * c) / 2 + 10; it.x = clamp(it.x, Math.min(hw, W / 2), Math.max(W - hw, W / 2)); it.y = clamp(it.y, Math.min(hh, H / 2), Math.max(H - hh, H / 2)); };
  const busy = [], off = (px, py, w, h, b, k = 1) => Math.abs(px - b[0]) < (w + b[2]) / 2 * k && Math.abs(py - b[1]) < (h + b[3]) / 2 * k;
  if (Y) busy.push([Y[0], Y[1], Y[2] * .94, Y[3] * .86]);
  if (sub && Y) {
    sub.fs = 100; const w = sizeOf(sub)[0]; sub.fs = clamp(100 * Y[2] * .36 / w, 24, Y[3] * .3); const [w2, h2] = sizeOf(sub), sd = r() < .5 ? -1 : 1;
    sub.x = Y[0] + sd * (Y[2] / 2 - w2 * .56); sub.y = Y[1] + Y[3] / 2 + h2 * .12; sub.rot = -sd * (.02 + r() * .035); inside(sub); busy.push([sub.x, sub.y, w2, h2]);
  }
  free.forEach(i => { inside(i); const [w, h] = sizeOf(i); busy.push([i.x, i.y, w, h]); });
  /* 바닥에 까는 종이 조각 */
  const under = [], paper = (kind, x, y, w, h, tilt) => under.push({ id: nid(), t: 'sticker', kind, auto: 1, seed: Math.floor(r() * 1e6), w, h, x, y, rot: (r() - .5) * tilt, ...(kind === 'color' ? { col: (T.cols || ['pop', 'sun', 'paper', 'tape'])[Math.floor(r() * 4)] } : {}) });
  if (n) T.under.forEach((k, i) => { const w = Math.min(W, H) * (.32 + r() * .22), a = [[.12, .1], [.9, .22], [.08, .84], [.9, .92], [.06, .36], [.94, .66]][i % 6]; paper(k, W * a[0] + (r() - .5) * 110, H * a[1] + (r() - .5) * 130, w, w * (.62 + r() * .5), .9); });
  if (T.under.length) spare.forEach(z => [0, 1, 2].forEach(i => paper(T.under[i % T.under.length], z[0] + z[2] * (.22 + i * .28), z[1] + z[3] * (.4 + r() * .25), z[2] * (z[2] > z[3] ? .46 : .9), Math.min(z[3] * .8, z[2] * .9), .3)));
  const bw = Y && (land ? Y[2] : Math.max(Y[2], W * .88));
  if (Y) T.base.forEach((k, i) => paper(k, Y[0] + (i ? .17 : -.13) * bw, Y[1] + (i ? .1 : -.02) * Y[3], bw * (i ? .74 : .92), Y[3] * (i ? 1.2 : 1.4), .1));
  /* 사진 모서리에 얹는 작은 스티커 */
  const deco = []; let tries = 0; const i0 = Math.floor(r() * T.deco.length), nd = Math.min(T.nd, 2 + n);
  while (deco.length < nd && tries++ < 320) {
    const s = pick(spots.length ? spots : [[W / 2, H / 2, W * .7, H * .7]], r), sx = r() < .5 ? -1 : 1, sy = r() < .5 ? -1 : 1;
    const kd = T.deco[(i0 + deco.length) % T.deco.length], a = STK[kd].asp || 1, w = (88 + r() * 54) * Math.sqrt(a), h = w / a;
    const px = clamp(s[0] + sx * s[2] * (.44 + r() * .1), w * .5 + 14, W - w * .5 - 14), py = clamp(s[1] + sy * s[3] * (.44 + r() * .1), h * .5 + 14, H - h * .5 - 14);
    if (busy.some(b => off(px, py, w, h, b, .96)) || deco.some(d => Math.hypot(d.x - px, d.y - py) < Math.min(W, H) * .27)) continue;
    const c = ['star', 'arrow', 'ring', 'under', 'spark', 'dheart', 'dstar', 'crown', 'swirl'].includes(kd) ? (st.theme === 'hand' || T.dc ? 'pop' : 'sun') : kd === 'brush' ? 'pop' : STK[kd].col;
    deco.push({ id: nid(), t: 'sticker', kind: kd, auto: 1, seed: Math.floor(r() * 1e6), w, h, x: px, y: py, rot: (r() - .5) * .6, col: c });
  }
  /* 겹치는 순서: 종이, 큰 사진, 작은 사진, 배경 지운 사진, 연도, 스티커, 학생이 쓴 것 */
  const byBig = ph.filter(p => p.cut !== 'cutout').sort((a, b) => b.w * b.h - a.w * a.h), cuts = ph.filter(p => p.cut === 'cutout');
  st.items = [...under, ...byBig, ...cuts, ...(title ? [title] : []), ...(sub ? [sub] : []), ...deco, ...free];
  st.manual = false;
}
/* 사진들에서 가장 많이 보이는 색 두 가지를 찾는다 */
function huesOf(ids) {
  const v = new Float32Array(24), c = mk(24, 24), x = c.getContext('2d', { willReadFrequently: true });
  for (const id of ids) { if (!IMG[id]) continue; x.drawImage(IMG[id].cv, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data; for (let i = 0; i < d.length; i += 4) { const a = Math.max(d[i], d[i + 1], d[i + 2]), b = Math.min(d[i], d[i + 1], d[i + 2]), s = a ? (a - b) / a : 0; if (s < .18 || a < 40) continue; const q = a - b, h = a === d[i] ? ((d[i + 1] - d[i + 2]) / q + 6) % 6 : a === d[i + 1] ? (d[i + 2] - d[i]) / q + 2 : (d[i] - d[i + 1]) / q + 4; v[Math.floor(h * 4) % 24] += s * a / 255; } }
  const s = [...v].map((q, i) => q + (v[(i + 1) % 24] + v[(i + 23) % 24]) * .6), top = Math.max(...s); if (!top) return [28, 205];
  const h = s.indexOf(top); let q = -1, m = 0; s.forEach((w, i) => { const d = Math.min((i - h + 24) % 24, (h - i + 24) % 24); if (d >= 4 && w > m) { m = w; q = i; } });
  return [h * 15 + 7, (m > top * .12 ? q * 15 + 7 : h * 15 + 187) % 360];
}
const reseed = () => Math.floor(Math.random() * 1e9);
