/* ===== 6. 스티커: 모두 100 x 100 상자 안에 그린 종이 오림 그림 =====
   out: 하얀 테두리를 두르는 스티커, col: 처음 색 */
const P2 = {};
const pth = d => P2[d] || (P2[d] = new Path2D(d));
function F(c, d, fill, stroke, lw = 2) {
  if (fill) { c.fillStyle = fill; c.fill(pth(d)); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.stroke(pth(d)); }
}
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const INK = '#2a2d3a';
function petals(c, n, R, w, col, vein, r) {
  for (let i = 0; i < n; i++) {
    c.save(); c.translate(50, 50); c.rotate(i / n * TAU + (r() - .5) * .22);
    const L = R * (.9 + r() * .18), W = w * (.88 + r() * .24);
    c.fillStyle = col; c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(-W, -L * .3, -W * 1.1, -L * .95, -W * .12, -L); c.lineTo(0, -L * .93); c.lineTo(W * .12, -L);
    c.bezierCurveTo(W * 1.1, -L * .95, W, -L * .3, 0, 0); c.fill();
    if (vein) { c.strokeStyle = vein; c.lineWidth = .7; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(k * W * .2, -L * .5, k * W * .3, -L * .84); c.stroke(); } }
    c.restore();
  }
}
const STK = {
  bubble: { n: '말풍선', col: '#ffffff', asp: 1.4, out: 1, line: '#2a2d3a', say: [0, -.1, .8, .5], d(c, k) { F(c, 'M12 8 C36 5 66 5 88 8 C95 9 97 14 97 22 L97 56 C97 66 94 70 86 71 L45 72 L24 94 L28 72 L14 71 C6 70 3 66 3 56 L3 22 C3 13 6 9 12 8 Z', k); } },
  burst: { n: '뾰족 말풍선', col: '#f6cf4d', out: 1, asp: 1.25, say: [0, 0, .62, .46], d(c, k, r) { c.fillStyle = k; c.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, q = i % 2 ? 35 : 44 + r() * 5; c.lineTo(50 + Math.cos(a) * q, 50 + Math.sin(a) * q); } c.fill(); } },
  badge: { n: '배지', col: '#d8402f', say: [0, 0, .62, .46], d(c, k) { for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; disc(c, 50 + Math.cos(a) * 41, 50 + Math.sin(a) * 41, 7, k); } disc(c, 50, 50, 42, k); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.beginPath(); c.arc(50, 50, 36, 0, TAU); c.stroke(); c.setLineDash([]); } },
  banner: { n: '리본 띠', col: '#e2798c', asp: 3, say: [0, -.07, .62, .5], d(c, k) { F(c, 'M1 34 L24 34 L24 90 L1 90 L8 62 Z M99 34 L76 34 L76 90 L99 90 L92 62 Z', k); F(c, 'M1 34 L24 34 L24 90 L1 90 L8 62 Z M99 34 L76 34 L76 90 L99 90 L92 62 Z', 'rgba(0,0,0,.18)'); F(c, 'M16 76 L24 76 L24 90 Z M84 76 L76 76 L76 90 Z', 'rgba(0,0,0,.4)'); F(c, 'M16 10 C38 6 62 6 84 10 L84 76 C62 72 38 72 16 76 Z', k); F(c, 'M16 10 C38 6 62 6 84 10 L84 18 C62 14 38 14 16 18 Z', 'rgba(255,255,255,.2)'); } },
  label: { n: '라벨', col: '#fbf7ec', asp: 1.9, say: [0, 0, .74, .54], d(c, k) { c.save(); c.scale(1 / 1.9, 1); F(c, 'M16 4 L174 4 L186 16 L186 84 L174 96 L16 96 L4 84 L4 16 Z', k); F(c, 'M20 11 L170 11 L179 20 L179 80 L170 89 L20 89 L11 80 L11 20 Z', null, '#b5473c', 2.4); F(c, 'M22 15 L168 15 L175 22 L175 78 L168 85 L22 85 L15 78 L15 22 Z', null, '#b5473c', .9); c.restore(); } },
  ptag: { n: '꼬리표', col: '#d2ab7c', asp: 1.9, say: [.07, 0, .66, .58], d(c, k) { c.save(); c.scale(1 / 1.9, 1); F(c, 'M36 8 L186 8 L186 92 L36 92 L6 66 L6 34 Z', k); disc(c, 26, 50, 8.5, '#f3ead8'); c.globalCompositeOperation = 'destination-out'; disc(c, 26, 50, 4.6, '#000'); c.globalCompositeOperation = 'source-over'; F(c, 'M26 50 C14 44 8 30 2 12', null, '#c9423a', 2.6); c.restore(); } },
  sticky: { n: '메모지', col: '#f7dc6f', say: [0, .02, .8, .7], d(c, k) { F(c, 'M4 4 L96 4 L96 78 L78 96 L4 96 Z', k); F(c, 'M4 4 L96 4 L96 18 L4 18 Z', 'rgba(0,0,0,.05)'); F(c, 'M96 78 L78 96 L80 80 Z', 'rgba(0,0,0,.18)'); } },
  frame: { n: '손그림 네모', col: '#d8402f', asp: 1.7, say: [0, 0, .76, .56], d(c, k) { c.save(); c.scale(1 / 1.7, 1); F(c, 'M12 14 C60 8 118 10 160 13 C163 40 161 66 159 88 C110 92 58 91 10 87 C8 60 9 36 13 10 M18 9 C70 13 120 6 164 17', null, k, 3); c.restore(); } },
  sprig: { n: '안개꽃', col: '#f6f1e6', d(c, k, r) { for (let i = 0; i < 9; i++) { const x = 14 + r() * 72, y = 6 + r() * 46; c.strokeStyle = '#7d8a68'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(50, 97); c.quadraticCurveTo(50 + (x - 50) * .2, 60, x, y); c.stroke(); for (let q = 0; q < 6; q++) { const a = x + (r() - .5) * 19, b = y + (r() - .5) * 17; for (let z = 0; z < 5; z++) disc(c, a + Math.cos(z * 1.26) * 2.3, b + Math.sin(z * 1.26) * 2.3, 1.9, k); disc(c, a, b, 1.3, '#d9b76a'); } } } },
  tulip: { n: '튤립', col: '#d9635f', d(c, k) { F(c, 'M50 96 C52 74 51 60 50 42', null, '#6d8658', 3); F(c, 'M50 88 C30 82 22 64 24 48 C40 56 50 70 50 88 Z', '#7f9a66'); F(c, 'M51 90 C66 82 74 70 74 56 C60 62 52 74 51 90 Z', '#6d8658'); F(c, 'M32 10 C28 34 36 48 50 48 C64 48 72 34 68 10 C62 14 58 18 57 22 C54 14 52 8 50 5 C48 8 46 14 43 22 C42 18 38 14 32 10 Z', k); F(c, 'M50 5 C46 18 45 34 50 48 C55 34 54 18 50 5 Z', 'rgba(255,255,255,.24)'); } },
  lace: { n: '레이스 종이', col: '#fbf8f1', d(c, k) { c.fillStyle = k; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; disc(c, 50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40, 8.6, k); } disc(c, 50, 50, 41, k); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; disc(c, 50 + Math.cos(a) * 41, 50 + Math.sin(a) * 41, 2.9, '#000'); const b = a + .157; c.save(); c.translate(50 + Math.cos(b) * 32, 50 + Math.sin(b) * 32); c.rotate(b); c.beginPath(); c.ellipse(0, 0, 4.4, 2, 0, 0, TAU); c.fill(); c.restore(); disc(c, 50 + Math.cos(a) * 25, 50 + Math.sin(a) * 25, 1.7, '#000'); } c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(140,120,95,.3)'; c.lineWidth = .8; c.beginPath(); c.arc(50, 50, 20, 0, TAU); c.stroke(); } },
  seal: { n: '실링 왁스', col: '#a83a35', d(c, k, r) { const n = noise(9); c.fillStyle = k; c.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, q = 41 + n(3 + Math.cos(a) * 1.6 + Math.sin(a) * 1.3) * 7; c.lineTo(50 + Math.cos(a) * q, 50 + Math.sin(a) * q); } c.fill(); disc(c, 50, 50, 30, 'rgba(0,0,0,.2)'); disc(c, 51, 51.5, 28.5, k); F(c, 'M50 68 C34 56 30 46 33 39 C37 32 46 33 50 41 C54 33 63 32 67 39 C70 46 66 56 50 68 Z', 'rgba(0,0,0,.24)'); F(c, 'M51 69 C36 57 32 48 34 41 C38 35 46 35 50.500 43 C55 35 63 34 67 41 C70 47 66 57 51 69 Z', 'rgba(255,255,255,.22)'); F(c, 'M20 34 C26 20 40 13 54 13', null, 'rgba(255,255,255,.42)', 3.4); } },
  button: { n: '단추', col: '#c9a27a', d(c, k) { disc(c, 50, 50, 42, k); disc(c, 50, 50, 42, 'rgba(0,0,0,.14)'); disc(c, 48.5, 48, 40, k); disc(c, 50, 50, 29, 'rgba(0,0,0,.12)'); disc(c, 51, 51.5, 28, k); for (const [x, y] of [[42, 42], [58, 42], [42, 58], [58, 58]]) disc(c, x, y, 4.2, 'rgba(40,22,10,.75)'); F(c, 'M42 42 L58 58 M58 42 L42 58', null, '#f4ead8', 2.6); F(c, 'M16 40 C20 24 34 13 50 13', null, 'rgba(255,255,255,.5)', 2.6); } },
  mark: { n: '우체국 소인', col: '#3a3f55', asp: 1.7, d(c, k) { c.save(); c.scale(1 / 1.7, 1); c.globalAlpha = .82; c.strokeStyle = c.fillStyle = k; for (const [q, w] of [[42, 2.6], [29, 1.6]]) { c.lineWidth = w; c.beginPath(); c.arc(48, 50, q, 0, TAU); c.stroke(); } c.lineWidth = 2; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; c.beginPath(); c.moveTo(48 + Math.cos(a) * 33, 50 + Math.sin(a) * 33); c.lineTo(48 + Math.cos(a) * 38, 50 + Math.sin(a) * 38); c.stroke(); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '20px "Do Hyeon"'; c.fillText(String(new Date().getMonth() >= 9 ? new Date().getFullYear() + 1 : new Date().getFullYear()), 48, 51); c.lineWidth = 2.4; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(94, 26 + i * 12); c.bezierCurveTo(108, 18 + i * 12, 118, 34 + i * 12, 132, 26 + i * 12); c.bezierCurveTo(142, 20 + i * 12, 152, 32 + i * 12, 166, 26 + i * 12); c.stroke(); } c.restore(); } },
  brush: { n: '붓 자국', col: '#c8402f', asp: 3, d(c, k, r) { c.save(); c.scale(1 / 3, 1); c.strokeStyle = k; c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const y = 14 + i * 1.6; c.globalAlpha = .55 + r() * .45; c.lineWidth = 1.4 + r() * 2.6; const a = 8 + r() * 22, b = 292 - r() * r() * 90; c.beginPath(); c.moveTo(a, y + 5); c.bezierCurveTo(90, y - 6, 200, y + 6, b, y - 4); c.stroke(); } c.restore(); } },
  dheart: { n: '손그림 하트', col: '#d8402f', d(c, k) { F(c, 'M50 88 C22 66 6 48 11 28 C16 10 40 10 50 32 C56 10 82 6 90 26 C96 46 78 66 52 90 M50 82 C30 64 16 48 19 32', null, k, 3.6); } },
  dstar: { n: '손그림 별', col: '#f0d56b', d(c, k) { F(c, 'M50 7 L64 88 L8 36 L92 34 L34 92 L52 8', null, k, 3.8); } },
  crown: { n: '손그림 왕관', col: '#f0d56b', d(c, k) { F(c, 'M12 80 L8 30 L31 54 L50 16 L68 54 L93 28 L88 80 Z M14 90 L87 89', null, k, 4); } },
  swirl: { n: '손그림 돌돌이', col: '#f0d56b', asp: 2.4, d(c, k) { c.save(); c.scale(1 / 2.4, 1); F(c, 'M6 60 C20 10 50 14 42 60 C36 92 14 80 34 46 C52 14 92 18 84 60 C78 92 56 80 76 46 C94 14 134 18 126 60 C120 92 98 80 118 46 C136 14 176 18 168 60 C164 82 190 76 234 40', null, k, 4); c.restore(); } },
  code: { n: '바코드', col: '#ffffff', asp: 1.6, d(c, k) { c.fillStyle = k; c.fillRect(2, 4, 96, 92); const r = rng(31); let x = 10; c.fillStyle = '#1d1d20'; while (x < 88) { const w = .6 + r() * 2.2; c.fillRect(x, 14, w, 72); x += w + .7 + r() * 1.7; } } },
  star: { n: '별', col: '#f0d56b', d(c, k) { F(c, 'M51 5 L62 35 L95 36 L70 57 L80 92 L50 72 L21 94 L30 58 L5 39 L38 36 Z', k, k, 5); F(c, 'M51 5 L62 35 L50 52 L38 36 Z', 'rgba(255,255,255,.2)'); } },
  heart: { n: '하트', col: '#d8402f', d(c, k) { F(c, 'M50 92 L22 66 L7 42 L9 22 L24 9 L40 12 L51 27 L63 11 L80 9 L93 24 L92 45 L76 68 Z', k); F(c, 'M50 92 L51 27 L63 11 L80 9 L93 24 L92 45 L76 68 Z', 'rgba(0,0,0,.09)'); } },
  pflower: { n: '말린 꽃', col: '#d9839f', d(c, k, r) { petals(c, 5, 46, 21, k, 'rgba(110,30,60,.34)', r); disc(c, 50, 50, 7, 'rgba(120,34,40,.75)'); for (let i = 0; i < 15; i++) { const a = r() * TAU, l = 8 + r() * 9; c.strokeStyle = 'rgba(130,45,35,.8)'; c.lineWidth = .9; c.beginPath(); c.moveTo(50, 50); c.lineTo(50 + Math.cos(a) * l, 50 + Math.sin(a) * l); c.stroke(); disc(c, 50 + Math.cos(a) * l, 50 + Math.sin(a) * l, 1.5, '#e8b34a'); } } },
  daisy: { n: '데이지', col: '#fffdf6', d(c, k, r) { petals(c, 11, 45, 9, k, 'rgba(120,120,140,.22)', r); disc(c, 50, 50, 13, '#efb730'); disc(c, 47, 47, 8, 'rgba(255,255,255,.22)'); }, out: 1, line: '#8fae82' },
  leaf: { n: '잎사귀', col: '#6f8f5a', d(c, k, r) { F(c, 'M50 97 C49 70 52 40 50 8', null, k, 2.6); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { c.save(); c.translate(50, 84 - i * 13); c.rotate(s * (.95 - i * .06)); c.fillStyle = k; c.beginPath(); c.ellipse(0, -15 + i, 5.6 - i * .4, 14.5 - i * 1.2, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -25 + i * 2); c.stroke(); c.restore(); } } },
  bfly: { n: '나비', col: '#4b6fae', out: 1, d(c, k) { for (const s of [1, -1]) { c.save(); c.translate(50, 0); c.scale(s, 1); F(c, 'M2 48 C10 18 34 8 45 16 C50 30 38 50 4 54 Z', k); F(c, 'M3 54 C24 54 40 64 34 80 C26 92 10 80 2 60 Z', k); F(c, 'M10 44 C18 28 32 20 40 22 C41 32 28 44 10 48 Z', 'rgba(255,255,255,.35)'); F(c, 'M12 62 C22 62 30 68 27 76 C20 80 14 72 10 64 Z', 'rgba(255,255,255,.3)'); disc(c, 40, 17, 2.4, '#fff'); c.restore(); } F(c, 'M50 36 L50 76', null, INK, 5); F(c, 'M50 36 C47 26 42 20 38 18 M50 36 C53 26 58 20 62 18', null, INK, 1.6); } },
  sun: { n: '해', col: '#eeb340', d(c, k, r) { for (let i = 0; i < 14; i++) { c.save(); c.translate(50, 50); c.rotate(i / 14 * TAU); c.fillStyle = k; const l = i % 2 ? 40 : 48; c.beginPath(); c.moveTo(-3.4, -27); c.lineTo(3.6, -27); c.lineTo(.6, -l); c.fill(); c.restore(); } disc(c, 50, 50, 23, k); disc(c, 46, 46, 14, 'rgba(255,255,255,.22)'); } },
  cloud: { n: '구름', col: '#ffffff', out: 1, line: '#9db4cf', d(c, k) { F(c, 'M20 72 C4 72 4 50 20 49 C20 32 40 26 49 38 C58 24 80 30 79 48 C96 48 97 72 80 72 Z', k, '#9db4cf', 1.6); F(c, 'M26 66 C40 69 62 69 76 66', null, 'rgba(120,150,185,.4)', 2.4); } },
  spark: { n: '반짝임', col: '#f4e3a0', d(c, k) { F(c, 'M50 3 C53 36 62 46 97 50 C62 54 53 64 50 97 C47 64 38 54 3 50 C38 46 47 36 50 3 Z', k); } },
  arrow: { n: '손그림 화살표', col: '#f0d56b', d(c, k) { F(c, 'M10 18 C44 8 78 30 74 84 M52 66 C60 74 68 80 74 87 C80 78 86 70 92 62', null, k, 5.5); } },
  ring: { n: '동그라미 표시', col: '#d8402f', asp: 1.5, d(c, k) { F(c, 'M70 16 C30 8 5 26 6 50 C8 82 40 90 62 86 C90 80 98 56 90 38 C80 16 48 10 26 20', null, k, 3.4); } },
  under: { n: '밑줄', col: '#d8402f', asp: 2.6, d(c, k) { F(c, 'M4 40 C30 30 64 30 96 36 C70 40 40 46 18 56 C46 50 70 52 88 58', null, k, 4); } },
  plane: { n: '종이비행기', col: '#ffffff', out: 1, line: '#8ba3c4', d(c, k) { F(c, 'M4 50 L96 8 L70 86 L44 62 Z', k); F(c, 'M44 62 L96 8 L36 56 Z', '#c3d0e2'); F(c, 'M44 62 L42 88 L56 73 Z', '#9fb2cd'); F(c, 'M4 50 L96 8 L36 56 Z', '#eef2f8'); F(c, 'M4 50 L96 8 L70 86 L44 62 Z', null, '#7f95b5', 1.2); } },
  jet: { n: '비행기', col: '#e9e6ee', out: 1, d(c, k) { F(c, 'M6 58 C20 50 62 40 86 40 C98 40 98 50 88 54 C64 62 26 70 14 68 Z', k); F(c, 'M46 48 L30 14 L40 14 L66 46 Z', '#c3bccf'); F(c, 'M44 60 L34 90 L44 90 L68 56 Z', '#aaa2b8'); F(c, 'M12 58 L4 36 L13 36 L26 54 Z', '#8f6fae'); F(c, 'M22 58 C44 51 64 47 80 46', null, '#5b5568', 2.2); c.fillStyle = '#5b5568'; F(c, 'M86 43 L94 46 L87 48 Z', '#5b5568'); } },
  book: { n: '책', col: '#c4452f', out: 1, d(c, k) { F(c, 'M6 26 C22 16 38 18 50 28 C62 18 78 16 94 26 L94 82 C78 74 62 76 50 84 C38 76 22 74 6 82 Z', k); F(c, 'M12 24 C26 17 40 20 50 28 L50 78 C40 70 26 69 12 75 Z', '#fbf7ec'); F(c, 'M88 24 C74 17 60 20 50 28 L50 78 C60 70 74 69 88 75 Z', '#efe8d8'); for (let i = 0; i < 5; i++) { const y = 34 + i * 8; F(c, 'M19 ' + y + ' C28 ' + (y - 4) + ' 36 ' + (y - 2) + ' 43 ' + (y + 3), null, 'rgba(60,50,45,.45)', 1.6); F(c, 'M81 ' + y + ' C72 ' + (y - 4) + ' 64 ' + (y - 2) + ' 57 ' + (y + 3), null, 'rgba(60,50,45,.45)', 1.6); } } },
  pencil: { n: '연필', col: '#efb23c', out: 1, d(c, k) { c.save(); c.translate(50, 50); c.rotate(.72); c.translate(-50, -50); F(c, 'M39 14 L61 14 L61 72 L50 94 L39 72 Z', '#f2d9b4'); F(c, 'M39 18 L61 18 L61 72 L56 68 L50 73 L44 68 L39 72 Z', k); F(c, 'M46 18 L54 18 L54 70 L50 73 L46 70 Z', 'rgba(255,255,255,.28)'); F(c, 'M46 86 L54 86 L50 94 Z', INK); F(c, 'M39 12 L61 12 L61 20 L39 20 Z', '#b9bdc4'); F(c, 'M40 3 C44 0 56 0 60 3 L60 12 L40 12 Z', '#e88b90'); c.restore(); } },
  cap: { n: '학사모', col: '#2f3a5c', out: 1, d(c, k) { F(c, 'M26 48 L26 68 C36 80 64 80 74 68 L74 48 Z', k); F(c, 'M26 48 L26 68 C36 80 64 80 74 68 L74 48 Z', 'rgba(0,0,0,.2)'); F(c, 'M50 20 L97 42 L50 64 L3 42 Z', k); F(c, 'M50 20 L97 42 L50 42 L3 42 Z', 'rgba(255,255,255,.12)'); F(c, 'M50 42 L84 50 L84 74', null, '#e6b640', 2.6); F(c, 'M80 73 L88 73 L90 90 L78 90 Z', '#e6b640'); } },
  medal: { n: '메달', col: '#e8b53f', out: 1, d(c, k) { F(c, 'M28 4 L46 4 L58 46 L42 50 Z', '#3f63ad'); F(c, 'M72 4 L54 4 L42 46 L58 50 Z', '#d9473a'); disc(c, 50, 68, 27, k); disc(c, 50, 68, 20, 'rgba(255,255,255,.28)'); F(c, 'M50 53 L54.5 63 L65 64 L57 71 L59.500 82 L50 76 L40.500 82 L43 71 L35 64 L45.500 63 Z', '#b27b16'); } },
  camera: { n: '카메라', col: '#39404f', out: 1, d(c, k) { F(c, 'M8 30 L30 30 L36 18 L64 18 L70 30 L92 30 L92 80 L8 80 Z', k, k, 5); F(c, 'M6 42 L94 42 L94 68 L6 68 Z', '#c9a57c'); disc(c, 50, 55, 22, '#e7e4dd'); disc(c, 50, 55, 17, '#20242e'); disc(c, 50, 55, 10, '#46618c'); disc(c, 45, 49, 4, 'rgba(255,255,255,.75)'); disc(c, 82, 35, 3.4, '#e2574a'); } },
  note: { n: '음표', col: '#2a2d3a', out: 1, d(c, k) { F(c, 'M36 74 L36 18 L82 8 L82 62', null, k, 6); F(c, 'M36 18 L82 8 L82 22 L36 32 Z', k); c.fillStyle = k; for (const [x, y] of [[26, 76], [72, 65]]) { c.beginPath(); c.ellipse(x, y, 13, 9.5, -.35, 0, TAU); c.fill(); } } },
  phones: { n: '헤드폰', col: '#5b6ca3', out: 1, d(c, k) { F(c, 'M16 62 C10 -6 90 -6 84 62', null, k, 9); F(c, 'M16 62 C10 -6 90 -6 84 62', null, 'rgba(255,255,255,.25)', 2.4); for (const s of [0, 1]) { c.save(); if (s) { c.translate(100, 0); c.scale(-1, 1); } F(c, 'M8 54 C8 44 30 44 31 54 L32 84 C31 94 9 94 8 84 Z', k); F(c, 'M24 50 C36 48 36 90 24 88 Z', '#262b3c'); disc(c, 17, 69, 6, 'rgba(255,255,255,.3)'); c.restore(); } } },
  ball: { n: '축구공', col: '#ffffff', out: 1, line: '#7c8290', d(c, k) { disc(c, 50, 50, 42, INK); disc(c, 50, 50, 40, k); F(c, 'M50 34 L65 45 L59 62 L41 62 L35 45 Z', INK); for (let i = 0; i < 5; i++) { c.save(); c.translate(50, 50); c.rotate(i / 5 * TAU); F(c, 'M0 -16 L0 -30', null, INK, 2); F(c, 'M0 -30 L12 -38 L0 -41 L-12 -38 Z', INK); c.restore(); } } },
  globe: { n: '지구본', col: '#4a86b8', out: 1, d(c, k) { F(c, 'M74 14 C96 34 90 70 62 82', null, '#9a7446', 4.5); disc(c, 48, 46, 33, k); F(c, 'M30 24 C40 18 52 20 54 28 C48 36 40 34 36 44 C28 46 22 36 30 24 Z', '#8cbf77'); F(c, 'M56 44 C68 40 76 46 74 56 C66 70 58 66 54 58 Z', '#8cbf77'); F(c, 'M34 58 C42 56 46 66 40 72 C32 70 28 64 34 58 Z', '#8cbf77'); F(c, 'M50 80 L50 88 M30 92 L70 92', null, '#9a7446', 5.5); disc(c, 37, 33, 8, 'rgba(255,255,255,.22)'); } },
  bow: { n: '리본', col: '#ecd9a0', d(c, k) { F(c, 'M46 46 L24 92 L36 88 L42 94 L54 52 Z', k); F(c, 'M54 46 L76 90 L65 87 L60 94 L47 52 Z', k); F(c, 'M50 46 C34 18 8 16 6 34 C4 58 30 62 50 50 Z', k); F(c, 'M50 46 C66 18 92 16 94 34 C96 58 70 62 50 50 Z', k); F(c, 'M46 44 C34 32 20 28 13 34 C18 46 32 50 46 49 Z', 'rgba(90,60,10,.2)'); F(c, 'M54 44 C66 32 80 28 87 34 C82 46 68 50 54 49 Z', 'rgba(90,60,10,.2)'); F(c, 'M42 40 C46 37 54 37 58 40 L58 56 C54 59 46 59 42 56 Z', k); F(c, 'M42 40 C46 37 54 37 58 40 L58 56 C54 59 46 59 42 56 Z', 'rgba(255,255,255,.28)'); } },
  bolt: { n: '번개', col: '#f1c53a', out: 1, d(c, k) { F(c, 'M58 3 L20 56 L46 56 L36 97 L82 38 L54 38 Z', k); } },
  smile: { n: '스마일', col: '#f6cf4d', out: 1, d(c, k) { disc(c, 50, 50, 42, k); c.fillStyle = INK; for (const x of [36, 64]) { c.beginPath(); c.ellipse(x, 41, 4.4, 7.5, 0, 0, TAU); c.fill(); } F(c, 'M26 58 C34 78 66 78 74 58', null, INK, 4.6); } },
  shoe: { n: '운동화', col: '#e4573d', out: 1, asp: 1.2, d(c, k) { F(c, 'M8 34 L34 28 C40 44 54 52 78 54 C94 56 96 66 95 74 L8 74 Z', k); F(c, 'M6 72 L96 72 C96 82 92 84 86 84 L14 84 C7 84 6 80 6 72 Z', '#fbfaf5'); F(c, 'M36 34 L46 28 M42 42 L52 35 M50 48 L59 41', null, '#fff', 3.6); F(c, 'M10 60 C28 62 40 58 46 50', null, '#fff', 4); F(c, 'M8 34 L20 31 L22 50 L8 54 Z', 'rgba(0,0,0,.16)'); } },
  cup: { n: '트로피', col: '#e9b63c', out: 1, d(c, k) { F(c, 'M26 20 C4 18 8 50 34 50 M74 20 C96 18 92 50 66 50', null, k, 5.5); F(c, 'M24 8 L76 8 C76 40 66 60 50 60 C34 60 24 40 24 8 Z', k); F(c, 'M34 12 C34 34 38 46 44 52 C34 48 29 30 29 12 Z', 'rgba(255,255,255,.45)'); F(c, 'M46 58 L54 58 L56 78 L44 78 Z', '#c08e20'); F(c, 'M30 78 L70 78 L73 94 L27 94 Z', '#5a3b28'); } },
  drink: { n: '음료', col: '#b98a62', out: 1, d(c, k) { F(c, 'M58 4 L50 34', null, '#e2574a', 4.5); F(c, 'M24 30 L76 30 L68 96 L32 96 Z', k); F(c, 'M24 30 L76 30 L74 46 L26 46 Z', '#f3e6d3'); F(c, 'M20 24 L80 24 L80 32 L20 32 Z', '#fbfaf5'); F(c, 'M34 50 L37 90', null, 'rgba(255,255,255,.4)', 4); } }
};

const SAY = { heart: [0, -.08, .62, .4], star: [0, .06, .48, .3], cloud: [0, .02, .7, .4], bolt: [0, 0, .4, .3], sun: [0, 0, .4, .34], smile: [0, -.28, .5, .2], lace: [0, 0, .5, .42], seal: [0, 0, .46, .4], daisy: [0, 0, .24, .2], ring: [0, 0, .7, .5], book: [0, 0, .74, .4], brush: [0, 0, .82, .5], dheart: [0, -.06, .6, .4], pflower: [0, 0, .6, .4], tape: [0, 0, .9, .82], paper: [0, 0, .82, .76] };
/* 고정 도구: 사진 위에 붙는 테이프, 압정, 클립 */
function paintFix(c, kind, h, seed, w) {
  const r = rng(seed + 5), y = -h / 2;
  c.save();
  c.translate((r() - .5) * 26, y);
  if (kind === 'tape') { c.rotate((r() - .5) * .2); c.translate(0, 3); paintTape(c, 112, 34, seed, 'mask', w.tape); }
  if (kind === 'washi') { c.rotate((r() - .5) * .2); c.translate(0, 3); paintTape(c, 118, 32, seed, pick(['stripe', 'dot', 'check'], r), pick([w.tape, w.pop2 || w.tape], r)); }
  if (kind === 'pin') {
    const k = pick(w.pins || ['#d43c2f', '#2f62b5', '#e8b02e', '#3d8a5c'], r);
    c.translate(0, 16);
    c.fillStyle = 'rgba(30,14,2,.32)'; c.beginPath(); c.ellipse(8, 11, 14, 8, .5, 0, TAU); c.fill();
    disc(c, 0, 0, 13, k); disc(c, 0, 0, 13, 'rgba(0,0,0,.16)'); disc(c, -1.5, -2.5, 10.5, k); disc(c, -4.5, -6, 3.4, 'rgba(255,255,255,.75)');
  }
  if (kind === 'clip') {
    c.rotate((r() - .5) * .2); c.translate(0, 6);
    const d = 'M-7 22 L-7 -20 C-7 -31 9 -31 9 -20 L9 26 C9 36 -13 36 -13 24 L-13 -8';
    F(c, d, null, 'rgba(0,0,0,.25)', 4.4); c.translate(-1, -1.4); F(c, d, null, w.clip || '#c9a24a', 3.4); F(c, d, null, 'rgba(255,255,255,.5)', 1);
  }
  c.restore();
}

/* ===== 7. 예시 사진: 처음 화면을 채우는 그림. 학생 사진을 넣으면 사라진다 ===== */
const lin = (c, y0, y1, ...s) => { const g = c.createLinearGradient(0, y0, 0, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
function ridge(c, W, H, y, amp, seed, fill) {
  const n = noise(seed); c.fillStyle = fill; c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 5) c.lineTo(x, y + n(x / 120) * amp + n(x / 40 + 9) * amp * .34 + n(x / 12 + 30) * amp * .1);
  c.lineTo(W, H); c.fill();
}
/* 작게 그린 뒤 늘려서 흐릿하게 만든다. 어느 기기에서나 똑같이 나온다 */
function soft(c, W, H, k, draw) { const q = mk(Math.ceil(W / k), Math.ceil(H / k)), x = q.getContext('2d'); x.scale(1 / k, 1 / k); draw(x); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(q, 0, 0, W, H); }
const blobAt = (c, x, y, R, a, b) => { const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); };
const SAMPLES = [
  /* 비행기 창 */
  { w: 640, h: 760, d(c, W, H) {
    c.fillStyle = lin(c, 0, H, '#dfdad2', '#a9a29b'); c.fillRect(0, 0, W, H);
    const win = new Path2D(); win.roundRect(120, 90, 400, 570, 190); c.save(); c.shadowColor = 'rgba(40,30,30,.5)'; c.shadowBlur = 34; c.fillStyle = '#87807b'; c.fill(win); c.restore();
    c.save(); c.clip(win); soft(c, W, H, 8, x => { x.fillStyle = lin(x, 90, 660, '#4b6687', '#8fa0b3', '#dcb79d', '#eccfa6'); x.fillRect(0, 0, W, H); const r = rng(4); for (let i = 0; i < 80; i++) blobAt(x, r() * W, 450 + r() * 230, 30 + r() * 70, 'rgba(255,240,224,.5)', 'rgba(255,228,206,0)'); });
    c.fillStyle = lin(c, 430, 560, '#f0ece8', '#b9b4b6'); c.beginPath(); c.moveTo(560, 566); c.lineTo(226, 442); c.lineTo(262, 432); c.lineTo(560, 500); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 6; c.stroke(win); } },
  /* 벽에 비친 햇빛과 잎 그림자 */
  { w: 620, h: 780, d(c, W, H) {
    c.fillStyle = lin(c, 0, H, '#a8957f', '#857260'); c.fillRect(0, 0, W, H);
    soft(c, W, H, 9, x => { x.save(); x.transform(1, .2, -.34, 1, 250, -30); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { x.fillStyle = '#f3dfbd'; x.fillRect(i * 200, 90 + j * 220, 182, 200); } x.restore();
      const r = rng(17); x.strokeStyle = x.fillStyle = 'rgba(112,92,72,.86)'; x.lineCap = 'round'; for (let k = 0; k < 4; k++) { x.save(); x.translate(470 - k * 86, 800); x.rotate(-.42 + k * .17); x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -520 - k * 34); x.stroke(); for (let i = 0; i < 15; i++) { const y = -90 - i * 31, l = 82 - i * 2.8, d = i % 2 ? 1 : -1; x.save(); x.translate(0, y); x.rotate(d * (.95 + r() * .2)); x.beginPath(); x.ellipse(0, -l / 2, 10 + r() * 5, l / 2, 0, 0, TAU); x.fill(); x.restore(); } x.restore(); } });
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(60,40,24,.34)'); g.addColorStop(.5, 'rgba(60,40,24,0)'); g.addColorStop(1, 'rgba(50,34,20,.4)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } },
  /* 테니스 코트 */
  { w: 720, h: 620, d(c, W, H) {
    c.fillStyle = '#b3623f'; c.fillRect(0, 0, W, H); const r = rng(9); for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? 'rgba(70,28,12,.13)' : 'rgba(255,214,176,.13)'; c.fillRect(r() * W, r() * H, 1 + r() * 2.6, 1 + r() * 2.6); }
    c.save(); c.translate(W * .5, H * .5); c.rotate(-.44); c.fillStyle = '#f1e8da'; c.fillRect(-900, -46, 1800, 34); c.fillRect(-196, -900, 34, 860); c.restore();
    soft(c, W, H, 7, x => { x.fillStyle = 'rgba(52,18,8,.62)'; x.save(); x.translate(474, 424); x.rotate(.5); x.beginPath(); x.ellipse(64, 0, 116, 33, 0, 0, TAU); x.fill(); x.restore(); });
    const b = c.createRadialGradient(396, 362, 6, 420, 392, 62); b.addColorStop(0, '#eef08a'); b.addColorStop(.6, '#c6cf4c'); b.addColorStop(1, '#7f8a2a'); c.fillStyle = b; c.beginPath(); c.arc(420, 392, 54, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(420, 392, 54, 0, TAU); c.clip(); c.strokeStyle = 'rgba(250,250,226,.85)'; c.lineWidth = 5; c.beginPath(); c.arc(360, 350, 60, -.5, 1.7); c.stroke(); c.beginPath(); c.arc(488, 436, 58, 2.6, 4.9); c.stroke(); grain(c, 366, 338, 108, 108, .5); c.restore();
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,232,196,.3)'); g.addColorStop(1, 'rgba(46,14,6,.34)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } },
  /* 해 질 녘 달 */
  { w: 640, h: 800, d(c, W, H) {
    c.fillStyle = lin(c, 0, H, '#2f4260', '#6d7896', '#b796a0', '#e2b9a0'); c.fillRect(0, 0, W, H); soft(c, W, H, 10, x => { const r = rng(5); for (let i = 0; i < 26; i++) blobAt(x, r() * W, 480 + r() * 260, 60 + r() * 120, 'rgba(255,214,190,.2)', 'rgba(255,214,190,0)'); });
    blobAt(c, 396, 250, 150, 'rgba(255,240,216,.34)', 'rgba(255,240,216,0)'); disc(c, 396, 250, 47, '#fbf1dc'); soft(c, W, H, 4, x => { x.save(); x.beginPath(); x.arc(396, 250, 46, 0, TAU); x.clip(); for (const [a, b, R] of [[380, 236, 15], [408, 262, 19], [414, 228, 9]]) blobAt(x, a, b, R, 'rgba(186,164,140,.55)', 'rgba(186,164,140,0)'); x.restore(); });
    ridge(c, W, H, 706, 26, 12, '#3b3346'); ridge(c, W, H, 746, 18, 23, '#221d2b'); } },
  /* 햇빛이 부서지는 바다 */
  { w: 760, h: 600, d(c, W, H) {
    c.fillStyle = lin(c, 0, 210, '#e9d9c0', '#f0cfa9'); c.fillRect(0, 0, W, 214); blobAt(c, 430, 170, 300, 'rgba(255,250,232,.9)', 'rgba(255,246,224,0)'); c.fillStyle = lin(c, 210, H, '#8f9f9e', '#46636c', '#24404c'); c.fillRect(0, 210, W, H);
    const r = rng(14); for (let i = 0; i < 1500; i++) { const q = r(), y = 212 + q * q * 388, d = (y - 212) / 388, x = 430 + (r() + r() + r() - 1.5) * (150 + d * 520), l = 2 + d * 26 * r() + 3; c.fillStyle = 'rgba(255,' + (232 + r() * 20 | 0) + ',' + (196 + r() * 40 | 0) + ',' + (.18 + r() * .62) * (1 - d * .35) + ')'; c.beginPath(); c.ellipse(x, y, l, .7 + d * 2.2, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 90; i++) { const y = 230 + r() * 370, d = (y - 212) / 388; c.strokeStyle = 'rgba(18,40,50,' + (.1 + r() * .18) + ')'; c.lineWidth = 1 + d * 4; const x = r() * W; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 40 + d * 60, y - 3 - d * 7, x + 90 + d * 140, y); c.stroke(); } } },
  /* 안개 낀 산 */
  { w: 760, h: 580, d(c, W, H) {
    c.fillStyle = lin(c, 0, 420, '#b9c2c4', '#dfdcd2', '#efe4d2'); c.fillRect(0, 0, W, H); const fog = (y, a) => { c.fillStyle = (() => { const g = c.createLinearGradient(0, y - 60, 0, y + 90); g.addColorStop(0, 'rgba(236,230,218,0)'); g.addColorStop(1, 'rgba(236,230,218,' + a + ')'); return g; })(); c.fillRect(0, y - 60, W, H); };
    ridge(c, W, H, 230, 74, 31, '#a9b4b5'); fog(290, .8); ridge(c, W, H, 316, 62, 45, '#7f9193'); fog(380, .72); ridge(c, W, H, 410, 48, 52, '#586e6d'); fog(470, .5); ridge(c, W, H, 500, 34, 61, '#324a48'); } },
  /* 책장 */
  { w: 660, h: 720, d(c, W, H) {
    c.fillStyle = '#2c221b'; c.fillRect(0, 0, W, H); const r = rng(12), cs = ['#8d4a3a', '#c2a26d', '#46566a', '#d9cfba', '#5f6f5c', '#6e4c50', '#a9754c', '#2e3a44', '#bdb5a2', '#e4dccb'];
    for (let q = 0; q < 3; q++) { const y = 226 + q * 238; let x = 4; while (x < W) { const w = 20 + r() * 36, h = 140 + r() * 66, k = pick(cs, r), lean = r() < .08 ? .1 : 0; c.save(); c.translate(x, y); c.rotate(lean); c.fillStyle = k; c.fillRect(0, -h, w, h); const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.3, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.36)'); c.fillStyle = g; c.fillRect(0, -h, w, h); c.fillStyle = isLight(k) ? 'rgba(60,44,30,.45)' : 'rgba(240,226,196,.5)'; c.fillRect(w * .2, -h + 18, w * .6, 2); c.fillRect(w * .2, -26, w * .6, 2); c.restore(); x += w + 1 + lean * 150; } c.fillStyle = '#5a4230'; c.fillRect(0, y, W, 18); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, y + 18, W, 12); }
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,214,150,.42)'); g.addColorStop(.45, 'rgba(255,214,150,.04)'); g.addColorStop(1, 'rgba(14,6,0,.6)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } },
  /* 초점이 나간 밤 도시 */
  { w: 760, h: 620, d(c, W, H) {
    c.fillStyle = lin(c, 0, H, '#1b2132', '#3a2f3c', '#1c1720'); c.fillRect(0, 0, W, H); const r = rng(33); for (let i = 0; i < 74; i++) { const y = 150 + r() * 400, R = 16 + r() * 34 * (.5 + y / H), x = r() * W, k = pick(['255,196,122', '255,160,104', '236,112,92', '180,204,226', '255,226,178'], r), a = .12 + r() * .42; c.fillStyle = 'rgba(' + k + ',' + a + ')'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.strokeStyle = 'rgba(' + k + ',' + a * .7 + ')'; c.lineWidth = 2; c.stroke(); }
    soft(c, W, H, 12, x => { for (let i = 0; i < 16; i++) blobAt(x, r() * W, 250 + r() * 300, 90, 'rgba(255,176,110,.12)', 'rgba(255,176,110,0)'); }); } }
];

/* ===== 8. 디자인 5종과 색 조합 ===== */
const THEMES = {
  quiet: {
    n: '여백 매거진', ways: [
      { n: '아이보리', bg: '#f4f0e7', block: '#dfd5c2', ink: '#1f1d1a', pop: '#1f1d1a', paper: '#fffdf7', tape: '#e4d9c0', sun: '#b9512f' },
      { n: '코발트', bg: '#efeee9', block: '#cfd5e2', ink: '#1b2140', pop: '#2442a6', paper: '#ffffff', tape: '#cdd6ea', sun: '#d9a441' },
      { n: '버건디', bg: '#f3ebe4', block: '#dcc3ba', ink: '#2c1518', pop: '#6f1f2c', paper: '#fffaf5', tape: '#e2c6bc', sun: '#c98d5a' },
      { n: '올리브', bg: '#f0eee2', block: '#c9ccae', ink: '#22261a', pop: '#4d5a2c', paper: '#fdfcf3', tape: '#d6d8bd', sun: '#c98a3c' },
      { n: '버터', bg: '#faf3da', block: '#f0d98c', ink: '#2a2415', pop: '#a8381f', paper: '#fffdf2', tape: '#f1e0a4', sun: '#3f5f8a' }
    ],
    title: { style: 'flat', font: 'bodoni', col: 'pop', bg: '' }, sub: { style: 'plain', font: 'bodoni', col: 'ink', bg: '' }, tuck: -.12, base: [], phrase: { style: 'strip', font: 'maru', col: 'ink', bg: '#ffffff' },
    cuts: ['plain'], fils: ['tone', 'tone', 'bw', 'tone', 'tone'], bor: [''], fix: ['none'],
    margin: 58, over: .955, air: .24, hero: 3.1, rot: 0, under: [], deco: ['sprig'], nd: 0,
    tone: { lift: 20, sat: .76, warm: 5, con: .16 }, light: 'window'
  },
  film: {
    n: '필름', ways: [
      { n: '암실', bg: '#1d1a18', ink: '#0f0d0c', pop: '#e5532f', paper: '#f2eadb', tape: '#d9c79c', sun: '#e5532f' },
      { n: '라이트박스', bg: '#ece8de', ink: '#161412', pop: '#c8321f', paper: '#fffdf6', tape: '#d9cfb8', sun: '#c8321f' },
      { n: '짙은 초록', bg: '#1d2a25', ink: '#0d1411', pop: '#f0b94a', paper: '#f1ecdc', tape: '#cfc79c', sun: '#f0b94a' },
      { n: '밤파랑', bg: '#182338', ink: '#0b111d', pop: '#f2c7a4', paper: '#f1ede4', tape: '#c9cdd6', sun: '#f2c7a4' }
    ],
    title: { style: 'flat', font: 'marker', col: 'pop', bg: '' }, sub: { style: 'plain', font: 'scrawl', col: 'pop', bg: '' }, tuck: -.02, base: [], phrase: { style: 'strip', font: 'pen', col: 'ink', bg: 'paper' },
    cuts: ['film', 'plain', 'film', 'film', 'plain', 'film'], fils: ['tone', 'bw', 'tone', 'tone', 'bw'], bor: ['paper'], fix: ['none'],
    margin: 40, over: .97, air: .1, hero: 2.4, rot: 2.6, under: [], deco: ['ring', 'under', 'arrow'], dc: 'pop', nd: 2,
    tone: { lift: 16, sat: .8, warm: 9, con: .26 }, film: 1
  },
  scrap: {
    n: '찢은 종이', ways: [
      { n: '먹색', bg: '#38342f', ink: '#241f1b', pop: '#c8402f', paper: '#f7f5ee', tape: '#dcc88f', sun: '#f0d56b' },
      { n: '크라프트', bg: '#b0906b', ink: '#33241a', pop: '#a8412b', paper: '#fbf6ea', tape: '#efe2bd', sun: '#f3d98b' },
      { n: '와인', bg: '#512a34', ink: '#2c161c', pop: '#b23a50', paper: '#fbf3ee', tape: '#e2c3a6', sun: '#efcf9a' },
      { n: '남색', bg: '#2a3a55', ink: '#1a2438', pop: '#cf5a3c', paper: '#f5f4ee', tape: '#d9cfae', sun: '#f1d77d' }
    ],
    title: { style: 'cut', font: 'abril', col: 'mix', bg: '' }, sub: { style: 'strip', font: 'type', col: 'ink', bg: '#ffffff' }, tuck: .2, base: ['kraft', 'lined'], label: { style: 'tape', font: 'gaegu', col: 'ink', bg: 'tape' }, phrase: { style: 'strip', font: 'shine', col: 'ink', bg: 'paper' },
    cuts: ['tear'], fils: ['tone', 'tone', 'bw', 'tone'], bor: ['#fbf9f3'], fix: ['none'],
    margin: 22, over: 1.06, hero: 2.8, rot: 3, under: ['lined', 'kraft', 'half', 'gridp', 'kraft', 'lined'], deco: ['sprig', 'dheart', 'leaf'], nd: 2,
    tone: { lift: 18, sat: .74, warm: 6, con: .24 }, light: 'leak', film: 1
  },
  hand: {
    n: '손글씨', ways: [
      { n: '초록', bg: '#475945', ink: '#34432f', pop: '#ead36c', paper: '#ead36c', tape: '#ead36c', sun: '#f3e08c' },
      { n: '파랑', bg: '#2d4a7c', ink: '#23395f', pop: '#f4c3a0', paper: '#f4c3a0', tape: '#f4c3a0', sun: '#f8d9c2' },
      { n: '벽돌', bg: '#93422f', ink: '#6e2e1f', pop: '#f5e2b8', paper: '#f5e2b8', tape: '#f5e2b8', sun: '#fbefd2' },
      { n: '칠판', bg: '#26302e', ink: '#26302e', pop: '#a9dbd0', paper: '#a9dbd0', tape: '#a9dbd0', sun: '#d7f0ea' }
    ],
    title: { style: 'sketch', font: 'yeon', col: 'pop', bg: '' }, sub: { style: 'plain', font: 'shine', col: 'pop', bg: '' }, tuck: .06, base: [], label: { style: 'plain', font: 'gaegu', col: 'pop', bg: '' }, phrase: { style: 'torn', font: 'pen', col: 'ink', bg: 'paper' },
    cuts: ['plain', 'scissor', 'plain', 'circle', 'plain'], fils: ['tone'], bor: ['', '', '', '', ''], fix: ['none'],
    margin: 58, over: .98, air: .12, hero: 2.6, rot: 3.4, under: [], deco: ['swirl', 'dstar', 'dheart', 'arrow'], nd: 3,
    tone: { lift: 18, sat: .78, warm: 7, con: .18 }
  },
  diary: {
    n: '파스텔 다이어리', ways: [
      { n: '로즈', bg: '#fbf5f1', line: 'rgba(200,150,146,.24)', ink: '#54424a', pop: '#c9828a', pop2: '#b9c7b4', paper: '#f4e0dc', tape: '#e3bdb9', sun: '#ecd39a' },
      { n: '세이지', bg: '#f5f7f1', line: 'rgba(130,155,130,.24)', ink: '#3f4c42', pop: '#7d9a80', pop2: '#e2bfa5', paper: '#dfe7d8', tape: '#bccdb8', sun: '#ecd9a0' },
      { n: '하늘', bg: '#f4f6f9', line: 'rgba(130,152,185,.24)', ink: '#414d61', pop: '#7d99bf', pop2: '#e3bfc0', paper: '#dde5ef', tape: '#b7c8de', sun: '#ecd9a2' },
      { n: '버터', bg: '#fcf8e9', line: 'rgba(196,172,110,.24)', ink: '#554b36', pop: '#cfa552', pop2: '#b5c3a4', paper: '#f7ebc4', tape: '#ecd694', sun: '#dfa27a' }
    ],
    title: { style: 'cut', font: 'syong', col: 'pop', bg: '' }, sub: { style: 'wtape', font: 'melody', col: 'ink', bg: 'tape' }, tuck: .16, base: ['gridp', 'color'], label: { style: 'wtape', font: 'kyuri', col: 'ink', bg: 'tape' }, phrase: { style: 'strip', font: 'melody', col: 'pop', bg: '#ffffff' },
    cuts: ['scissor', 'stamp', 'tear', 'polaroid', 'plain', 'circle', 'stamp'], fils: ['tone'], bor: ['#ffffff'], fix: ['none', 'washi', 'none', 'clip', 'washi'],
    margin: 44, over: .97, air: .12, hero: 2.6, rot: 3, under: ['color', 'gridp', 'color'], cols: ['paper', 'paper', 'tape', 'sun'], deco: ['dheart', 'sprig', 'spark'], nd: 2,
    tone: { lift: 34, sat: .74, warm: 4, con: .04 }, light: 'window'
  },
  magazine: {
    n: '잡지 콜라주', ways: [
      { n: '빨강과 파랑', bg: '#efe9db', a: '#d93a26', b: '#2448a8', ink: '#17171a', pop: '#d93a26', pop2: '#2448a8', paper: '#f7f2e4', tape: '#2448a8', sun: '#f3c22f' },
      { n: '초록과 분홍', bg: '#f3eee2', a: '#f08ea5', b: '#15694a', ink: '#142019', pop: '#15694a', pop2: '#f08ea5', paper: '#fbf5e8', tape: '#15694a', sun: '#f3c93f' },
      { n: '검정과 노랑', bg: '#f4d13a', a: '#1b1b1d', b: '#f7f3e6', ink: '#1b1b1d', pop: '#1b1b1d', pop2: '#e0462b', paper: '#fbf7ea', tape: '#1b1b1d', sun: '#e0462b' }
    ],
    title: { style: 'ransom', font: 'han', col: 'mix', bg: '' }, sub: { style: 'strip', font: 'serif', col: 'paper', bg: 'ink' }, tuck: .26, base: ['half'], label: { style: 'strip', font: 'han', col: 'paper', bg: 'ink' }, phrase: { style: 'strip', font: 'batang', col: 'ink', bg: 'paper' },
    cuts: ['scissor', 'circle', 'tear', 'scissor', 'plain', 'scissor'], fils: ['tone', 'half', 'tone', 'bw', 'tone'], bor: ['#fbf8ee', '', '#fbf8ee', '', ''], fix: ['none'],
    margin: 34, over: 1.02, hero: 3, rot: 3.5, under: ['color', 'half', 'color'], deco: ['dstar', 'swirl', 'under'], nd: 2,
    tone: { lift: 10, sat: .84, warm: 3, con: .34 }, film: 1
  },
  cork: {
    n: '코르크 폴라로이드', ways: [
      { n: '코르크', bg: '#c4966080', base: '#c49660', lo: 'rgba(120,74,30,.36)', hi: 'rgba(240,205,150,.42)', frame: '#8a5a34', ink: '#33261c', pop: '#c43c2d', pins: ['#c43c2d', '#efe7d6', '#c43c2d'], paper: '#fdf6d8', tape: '#e9dcb4', sun: '#f5d567' },
      { n: '하얀 판', bg: '#e9e3d8', base: '#e9e3d8', lo: 'rgba(150,130,105,.2)', hi: 'rgba(255,255,255,.6)', frame: '#f6f3ee', ink: '#37332e', pop: '#3c6fae', pins: ['#3c6fae', '#c9a24a'], paper: '#fffdf5', tape: '#bcd3e6', sun: '#f2c65d' },
      { n: '짙은 나무', bg: '#6b4630', base: '#6b4630', lo: 'rgba(40,20,8,.4)', hi: 'rgba(196,146,100,.32)', frame: '#3d261a', ink: '#2c1f17', pop: '#c8553a', pins: ['#c8553a', '#e9dcc0'], paper: '#fbeecb', tape: '#e3cfa0', sun: '#f0c75c' }
    ],
    title: { style: 'cut', font: 'classic', col: 'mix', bg: '' }, sub: { style: 'strip', font: 'type', col: 'ink', bg: '#ffffff' }, tuck: .16, base: ['kraft'], label: { style: 'memo', font: 'pen', col: 'ink', bg: 'paper' }, phrase: { style: 'memo', font: 'pen', col: 'ink', bg: 'sun' },
    cuts: ['polaroid', 'polaroid', 'plain', 'polaroid'], fils: ['tone', 'tone', 'tone', 'bw'], bor: ['#fcfaf4'], fix: ['pin', 'pin', 'tape', 'pin'],
    margin: 56, over: .99, air: .1, hero: 2.4, rot: 5, under: ['kraft', 'lined'], deco: ['sprig', 'leaf'], nd: 1,
    tone: { lift: 24, sat: .76, warm: 9, con: .12 }, light: 'window'
  }
};
THEMES.cork.ways[0].bg = '#c49660';

/* 학생 사진에서 뽑은 색으로 만드는 색 조합 */
const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; const a = s * Math.min(l, 1 - l), g = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + g(0) + g(8) + g(4); };
const MINE = {
  quiet: (h, q) => ({ bg: hsl(h, .22, .945), block: hsl(q, .3, .82), ink: hsl(h, .28, .13), pop: hsl(h, .52, .3), paper: '#fffdf8', tape: hsl(q, .32, .83), sun: hsl(q, .5, .5) }),
  film: (h, q) => ({ bg: hsl(h, .16, .11), ink: hsl(h, .2, .06), pop: hsl(q, .74, .64), paper: '#f2ebdd', tape: hsl(q, .3, .74), sun: hsl(q, .74, .64) }),
  scrap: (h, q) => ({ bg: hsl(h, .24, .21), ink: hsl(h, .24, .13), pop: hsl(q, .56, .45), paper: '#f7f5ee', tape: hsl(h, .3, .77), sun: hsl(q, .72, .74) }),
  hand: (h, q) => ({ bg: hsl(h, .34, .3), ink: hsl(h, .36, .21), pop: hsl(q, .78, .8), paper: hsl(q, .78, .8), tape: hsl(q, .78, .8), sun: hsl(q, .8, .88) }),
  diary: (h, q) => ({ bg: hsl(h, .3, .965), line: hsl(h, .28, .7) + '3d', ink: hsl(h, .16, .28), pop: hsl(h, .36, .62), pop2: hsl(q, .28, .77), paper: hsl(h, .4, .9), tape: hsl(h, .36, .81), sun: hsl(q, .55, .76) }),
  magazine: (h, q) => ({ bg: '#f1ebdd', a: hsl(h, .72, .5), b: hsl(q, .62, .36), ink: '#17171a', pop: hsl(h, .72, .46), pop2: hsl(q, .62, .36), paper: '#f8f3e6', tape: hsl(q, .62, .36), sun: hsl(h + 40, .8, .62) })
};
/* [글꼴 이름, 보이는 이름, 줄 높이, 굵기] */
const own2 = k => 'm-' + k + '", "f-' + k;
const FONTS = {
  shine: [own2('shine'), '빛나는별', 1.12], kyuri: [own2('kyuri'), '규리일기', 1.1], daheng: [own2('daheng'), '다행', 1.1], polar: [own2('polar'), '북극성', 1.1], night: [own2('night'), '고운밤', 1.15],
  pen: ['Nanum Pen Script', '펜글씨', 1.0], gaegu: ['Gaegu', '연필', 1.12, 700], melody: ['Hi Melody', '동글동글', 1.1], scrawl: ['Reenie Beanie", "Nanum Pen Script', 'scribble', .82],
  euljiro: [own2('euljiro'), '을지로', 1.12], yeon: [own2('yeon'), '연성', 1.08], kirang: [own2('kirang'), '기랑', 1.0], syong: [own2('syong'), '숑숑', 1.15], han: ['Black Han Sans', '굵은글씨', 1.12], dohyeon: ['Do Hyeon', '간판', 1.12], marker: ['Permanent Marker", "East Sea Dokdo', 'Marker', 1.0], dokdo: ['East Sea Dokdo', '붓펜', .95],
  bodoni: ['Bodoni Moda", "Gowun Batang', 'Bodoni', 1.16, 600], abril: ['Abril Fatface", "Gowun Batang', 'Fatface', 1.12], anton: ['Anton", "Black Han Sans', 'Anton', 1.2],
  classic: [own2('classic'), '클래식', 1.2], maru: [own2('maru'), '마루부리', 1.35], batang: ['Gowun Batang', '바탕', 1.35, 700], serif: ['DM Serif Display", "Gowun Batang', 'Magazine', 1.08], type: ['Special Elite", "Gowun Batang', 'Typewriter', 1.18]
};
const FONT_SETS = { '손글씨': ['shine', 'kyuri', 'daheng', 'polar', 'night', 'pen', 'gaegu', 'melody', 'scrawl'], '제목': ['euljiro', 'yeon', 'kirang', 'syong', 'han', 'dohyeon', 'anton', 'marker', 'dokdo'], '책과 타자기': ['classic', 'maru', 'batang', 'serif', 'bodoni', 'abril', 'type'] };
const fontCss = (k, px) => (FONTS[k][3] || 400) + ' ' + px + 'px "' + FONTS[k][0] + '"';
