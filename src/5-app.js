/* ===== 14. 화면과 조작 =====
   한 번에 한 가지만: 아무것도 고르지 않았을 때는 할 일 다섯 개, 조각을 고르면 그 조각에 쓸 것 한 줄만 보인다. */
const LINES = ['좋은 일이 오고 있어', '천천히, 그래도 꾸준히', '오늘의 나를 믿어 보자', '실패해도 다시 하면 돼', '작은 습관이 나를 만든다', '나답게, 끝까지', '할 수 있다!'];
const STYLES = { plain: '글씨만', cut: '오린 글자', puff: '풍선 글자', ransom: '잡지 글자', strip: '오린 띠', tape: '테이프', torn: '찢은 종이', memo: '메모지', note: '줄 공책', ticket: '티켓' };
const FACES = ['shine', 'gaegu', 'euljiro', 'kyuri', 'han', 'syong', 'pen', 'classic', 'polar', 'yeon', 'maru', 'daheng', 'kirang', 'night', 'abril', 'marker'];
const cv = $('board'), ctx = cv.getContext('2d');
let strip = '', sel = null, ppu = 1, css = 1, live = null, undoS = [], redoS = [], raf = 0, tT = 0, saveT = 0, thumbT = 0, pen = null, told = false;
const now = new Date(), YEAR = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
const cur = () => S.items.find(i => i.id === sel);
const icon = n => '<svg class="i" aria-hidden="true"><use href="#' + n + '"/></svg>';
const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');

function toast(t, stay) { const e = $('toast'); e.textContent = t; e.hidden = !t; clearTimeout(tT); if (t && !stay) tT = setTimeout(() => { e.hidden = true; }, 3200); }

/* ----- 그리기 ----- */
function fit() {
  const m = $('mat').getBoundingClientRect(), z = SIZES[S.size], pad = m.width < 600 ? 22 : 56;
  css = Math.max(.05, Math.min((m.width - pad) / z.W, (m.height - pad) / z.H));
  /* 조각 위에 손으로 쓸 때는 그 조각을 화면 가득 크게 보여 준다 */
  const d = Math.min(window.devicePixelRatio || 1, 2), it = pen && S.items.find(i => i.id === pen.to), [w, h] = it ? sizeOf(it) : [0, 0], near = it ? clamp(Math.min(m.width * .8 / (w * css), m.height * .74 / (h * css)), 1, 5) : 1;
  $('stage').style.transform = near > 1 ? 'translate(' + (z.W / 2 - near * it.x) * css + 'px,' + (z.H / 2 - near * it.y) * css + 'px) scale(' + near + ')' : '';
  ppu = css * d * Math.min(near, 2); cv.width = Math.round(z.W * ppu); cv.height = Math.round(z.H * ppu);
  cv.style.width = z.W * css + 'px'; cv.style.height = z.H * css + 'px';
  draw();
}
function draw() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paintBoard(ctx, S, ppu, BC, live); if (pen) { ctx.save(); ctx.scale(ppu, ppu); paintInk(ctx, pen.s); ctx.restore(); } box(); }); }
function box() {
  const it = cur(), b = $('sel'); b.hidden = !it || !!pen; if (b.hidden) return;
  const [w, h] = sizeOf(it), W = w * css + 8, H = h * css + 8;
  b.style.width = W + 'px'; b.style.height = H + 'px';
  b.style.transform = 'translate(' + (it.x * css - W / 2) + 'px,' + (it.y * css - H / 2) + 'px) rotate(' + it.rot + 'rad)';
  /* 손잡이는 화면 밖으로 나가지 않는 모서리에 둔다 */
  if (live) return; const z = SIZES[S.size], mw = $('mat').clientWidth, mh = $('mat').clientHeight, ox = (mw - z.W * css) / 2 + it.x * css, oy = (mh - z.H * css) / 2 + it.y * css, c = Math.cos(it.rot), s = Math.sin(it.rot);
  $('hSize').dataset.c = [['br', 1, 1], ['bl', -1, 1], ['tr', 1, -1], ['tl', -1, -1]].map(([k, a, d]) => { const x = ox + (a * W * c - d * H * s) / 2, y = oy + (a * W * s + d * H * c) / 2; return [k, Math.min(x, y, mw - x, mh - y)]; }).reduce((p, q) => p[1] >= 14 || p[1] >= q[1] ? p : q)[0];
}
function syncFonts() { ensureFonts(S).then(() => { fontV++; draw(); }); }

/* ----- 되돌리기, 자동 저장 ----- */
const freeze = () => JSON.stringify(S);
function snap() { undoS.push(freeze()); if (undoS.length > 60) undoS.shift(); redoS = []; buttons(); }
function buttons() { $('bUndo').disabled = !undoS.length; $('bRedo').hidden = !redoS.length; }
function keep() {
  clearTimeout(saveT); saveT = setTimeout(async () => {
    if (S.sample) return;
    try { await DB.set('state', freeze()); } catch (e) { /* 저장 공간이 없어도 계속 */ }
  }, 500);
}
function done(panel = true) { draw(); keep(); if (panel) render(); }
function change(f, panel = true) { snap(); f(); done(panel); }
function travel(from, to) { if (!from.length) return; to.push(freeze()); const size = S.size; S = JSON.parse(from.pop()); if (!cur()) sel = null; buttons(); syncFonts(); size !== S.size ? fit() : 0; done(); }
const own = it => { delete it.auto; S.manual = true; };

/* ----- 만들기 ----- */
const txt = (role, text, more) => { const q = THEMES[S.theme][role] || THEMES[S.theme].phrase; return { id: nid(), t: 'text', role, text, style: q.style, font: q.font, col: q.col, bg: q.bg, fs: 50, x: 500, y: 500, rot: 0, seed: reseed() % 1e6, ...more }; };
const pho = src => ({ id: nid(), t: 'photo', src, cut: 'tear', fil: 'tone', bor: '', fix: 'none', w: 400, h: 400, x: 500, y: 500, rot: 0, seed: reseed() % 1e6 });
const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => (b % 36).toString(36)).join('');
const heads = () => [txt('title', String(YEAR))];
function blank(srcs) {
  const old = S || {}; S = { v: 3, size: old.size || 'a4p', theme: 'scrap', way: 0, cutAll: 'mix', bgSeed: 3, year: YEAR, bid: newId(), who: old.who || '', items: [], manual: false };
  S.items.push(...heads(), ...srcs.map(pho));
}
function starter() { S = null; blank(SAMPLES.map((s, i) => 'smp' + i)); S.sample = true; dress(S, BEST.scrap); relayout(S, BEST.scrap); }
function samples() { SAMPLES.forEach((s, i) => { const c = mk(s.w, s.h); s.d(c.getContext('2d'), s.w, s.h); grain(c.getContext('2d'), 0, 0, s.w, s.h, .3); IMG['smp' + i] = { cv: c, v: 1, sample: true }; }); }
async function addPhotos(files) {
  const list = [...files].filter(f => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name || '')); if (!list.length) { say('사진 파일을 골라 주세요.'); return; }
  const first = S.sample, room = 24 - (first ? 0 : S.items.filter(i => i.t === 'photo').length), got = []; let bad = 0;
  for (const f of list.slice(0, Math.max(0, room))) {
    say('사진 ' + Math.min(list.length, room) + '장 중 ' + (got.length + bad + 1) + '장째 여는 중', true);
    try { const c = await blobCanvas(f, 1400), id = nid(); IMG[id] = { cv: c, v: 1 }; got.push(id); keepImage(id); } catch (e) { bad++; }
  }
  const note = bad ? bad + '장은 열 수 없었어요. JPG나 PNG 사진으로 넣어 주세요.' : list.length > room ? '사진은 24장까지 넣을 수 있어요.' : '';
  if (!got.length) { say(note); return; }
  if (first) { blank(got); undoS = []; redoS = []; BC.clear(); sel = null; S.hue = huesOf(got); say(note); openPick(true); return; }
  if (S.cutAll === 'cutout') await cutMany(got);
  snap(); const fresh = got.map(pho); S.hue = huesOf(S.items.filter(i => i.src).map(i => i.src).concat(got));
  if (S.manual) {
    const tmp = { ...S, items: fresh }; dress(tmp, reseed()); const { W, H } = SIZES[S.size];
    fresh.forEach(p => { fitPhoto(p, W * .38, W * .42); p.x = W * (.35 + Math.random() * .3); p.y = H * (.35 + Math.random() * .3); p.rot = (Math.random() - .5) * .16; own(p); S.items.push(p); });
  } else { S.items.push(...fresh); const k = reseed(); dress(S, k); relayout(S, k); }
  sel = null; done(); toast(note || got.length + '장을 오려 붙였어요.');
}
/* 첫 화면이 열려 있으면 그 안에, 아니면 보드 아래에 알린다 */
function say(t, stay) { if ($('start').hidden) toast(t, stay); else $('startmsg').textContent = t; }

/* ----- 첫 화면과 보드 고르기 ----- */
const PLANS = [['quiet', -1], ['film', 0], ['scrap', -1], ['magazine', 0], ['diary', -1], ['cork', 1], ['hand', -1], ['quiet', 0], ['film', 1], ['scrap', 0], ['magazine', 1], ['cork', 0], ['quiet', 1], ['diary', 1], ['film', -1], ['scrap', 1], ['hand', 1], ['magazine', -1], ['quiet', 2], ['film', 2], ['scrap', 2], ['diary', 2], ['cork', 2], ['quiet', 4]];
let plans = [], page = 0, fromStart = false, drawing = 0;
const planOf = (theme, way, seed) => { const st = JSON.parse(freeze()); st.theme = theme; st.way = way; st.items = st.items.filter(i => !i.auto); dress(st, seed); relayout(st, seed); return st; };
function paintTo(c, st, H) { const z = SIZES[st.size], d = Math.min(devicePixelRatio || 1, 2), q = H / z.H; c.width = z.W * q * d; c.height = H * d; paintBoard(c.getContext('2d'), st, q * d, null); }
/* 만들던 보드가 있으면 이어서 할지 먼저 묻는다. 여러 학생이 한 기기를 돌려 쓸 때 앞 사람 보드가 불쑥 열리지 않게 */
function openStart(saved) {
  $('start').hidden = false; $('app').inert = true; $('startmsg').textContent = '';
  $('startT').textContent = saved ? '만들던 비전보드가 있어요' : '사진만 고르면 비전보드가 돼요'; $('startP').textContent = saved ? '이어서 할까요, 새로 만들까요?' : '알아서 오려 붙인 보드 중에 마음에 드는 걸 고르세요.';
  $('goOn').hidden = $('goNew').hidden = !saved; $('goPick').hidden = !!saved;
  const all = [...$('fan').children], ks = saved ? [''] : ['cork', 'film', 'scrap', 'quiet', 'magazine'], cs = saved ? [all[2]] : all, H = Math.min(430, innerHeight * .42), of = k => { const st = k ? planOf(k, 0, BEST[k]) : S; if (k) st.size = 'a4p'; return st; }; all.forEach(c => { c.hidden = !cs.includes(c); });
  const show = () => { let i = 0; const step = () => { if (i >= cs.length || $('start').hidden) return; const st = of(ks[i]); cs[i].style.aspectRatio = SIZES[st.size].W + '/' + SIZES[st.size].H; cs[i].style.height = st.size === 'a4l' ? '62%' : ''; paintTo(cs[i++], st, H); requestAnimationFrame(step); }; step(); };
  prime().then(() => Promise.all(ks.map(k => ensureFonts(of(k))))).then(() => { fontV++; show(); });
}
const closeStart = () => { $('start').hidden = true; $('app').inert = false; fit(); render(); syncFonts(); };
function openPick(first) { fromStart = first; choose(null); $('start').hidden = true; $('pick').hidden = false; $('app').inert = true; $('pickX').hidden = first; $('pickP').hidden = first; morePlans(true); }
/* 더 보기를 눌러도 앞에서 본 보드는 그대로 두고 아래에 이어 붙인다 */
async function morePlans(fresh) {
  const me = ++drawing, n = 6; await prime(); if (me !== drawing) return; if (fresh) { page = 0; plans = []; $('picks').innerHTML = ''; }
  const from = plans.length; plans.push(...Array.from({ length: n }, (_, i) => { const [t, w] = PLANS[(page * n + i) % PLANS.length]; return planOf(t, w < 0 && !S.hue ? 0 : w, reseed()); })); page++;
  $('picksize').innerHTML = Object.entries(SIZES).map(([k, z]) => chip('psize', k, z.n, k === S.size)).join('');
  const z = SIZES[S.size]; $('picks').insertAdjacentHTML('beforeend', plans.slice(from).map((p, i) => '<button data-p="' + (from + i) + '"><canvas width="' + z.W / 10 + '" height="' + z.H / 10 + '"></canvas><span>' + THEMES[p.theme].n + '</span></button>').join('')); $('picks').dataset.wide = S.size;
  if (fresh) $('pick').scrollTop = 0; else $('picks').children[from].scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  const cs = [...$('picks').querySelectorAll('canvas')], show = async () => { for (let i = from; i < from + n; i++) { await new Promise(r => setTimeout(r, 16)); if (me !== drawing || $('pick').hidden) return; paintTo(cs[i], plans[i], cs[i].clientWidth * z.H / z.W); } };
  const fonts = Promise.all(plans.slice(from).map(ensureFonts)); await show(); await fonts; fontV++; if (me === drawing) await show();
}
function closePick() { drawing++; plans = []; $('picks').innerHTML = ''; $('pick').hidden = true; $('app').inert = false; fit(); render(); syncFonts(); }
$('picks').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; if (!fromStart) snap(); S = plans[+b.dataset.p]; BC.clear(); closePick(); keep(); };
$('pickMore').onclick = () => morePlans(); $('pickX').onclick = closePick;
$('picksize').onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.dataset.v === S.size) return; if (!fromStart) snap(); S = resized(S, b.dataset.v, reseed()); morePlans(true); };
$('goPick').onclick = () => $('file').click(); $('goOn').onclick = closeStart; $('goNew').onclick = () => $('askdlg').showModal();
async function cutMany(ids) {
  let miss = 0; const todo = ids.filter(id => IMG[id] && !IMG[id].cut);
  for (let i = 0; i < todo.length; i++) { toast('배경 지우는 중: ' + todo.length + '장 중 ' + (i + 1) + '장', true); await new Promise(r => setTimeout(r, 30)); const m = await autoMask(IMG[todo[i]].cv); if (m) { IMG[todo[i]].cut = cutWith(IMG[todo[i]].cv, m); IMG[todo[i]].v++; keepImage(todo[i]); } else miss++; }
  toast(!miss ? '' : segBad ? '여기서는 자동으로 배경을 지울 수 없어요. 사진을 눌러 직접 그려서 오려 보세요.' : miss + '장은 배경을 지우지 못해 가위로 오렸어요.');
  return miss;
}

/* ----- 아래 도구 ----- */
const chip = (a, v, l, on) => '<button class="chip" data-a="' + a + '" data-v="' + esc(v) + '"' + (on == null ? '' : ' aria-pressed="' + !!on + '"') + '>' + esc(l) + '</button>';
const dot = (a, v, c, l, on, t) => '<button class="dot" data-a="' + a + '" data-v="' + v + '" aria-label="' + esc(l) + '" aria-pressed="' + !!on + '"><i style="background:' + c + (t ? ';color:' + t : '') + '">' + (t ? '가' : '') + '</i></button>';
const pic = (a, v, l, on, show) => '<button class="pic" data-a="' + a + '" data-v="' + v + '" aria-label="' + esc(l) + '" aria-pressed="' + !!on + '"><canvas data-' + a + '="' + v + '"></canvas>' + (show ? l : '') + '</button>';
const INKS = { pop: '디자인 색', sun: '디자인 밝은색', '#ffffff': '흰색', '#1b1b1d': '검정', '#c8402f': '빨강', '#e2798c': '분홍', '#e8b02e': '노랑', '#3d8a5c': '초록', '#2f62b5': '파랑', '#7a5aa6': '보라' };
/* 종이 위 글씨는 종이색과 글씨색을 한 번에 고른다 */
const PAIRS = [['paper', 'ink'], ['pop', 'paper'], ['#ffffff', '#1b1b1d'], ['#1b1b1d', '#ffffff'], ['#f7dc6f', '#1b1b1d'], ['#f6c9d0', '#5a2230'], ['#cfe3d2', '#1f3d2a'], ['#cddcf2', '#1c2f55'], ['#c8402f', '#ffffff'], ['#2f62b5', '#ffffff'], ['#3d8a5c', '#ffffff'], ['#7a5aa6', '#ffffff']];
const inks = (a, now, many) => (many ? dot(a, 'mix', 'conic-gradient(#c8402f,#f0d56b,#3d8a5c,#2f62b5,#c8402f)', '알록달록', now === 'mix') : '') + Object.entries(INKS).map(([k, l]) => dot(a, k, colOf(S, k), l, now === k)).join('');
const faces = (a, now, t) => (FACES.includes(now) ? FACES : [now, ...FACES]).map(k => '<button class="chip face" data-a="' + a + '" data-v="' + k + '" data-f="' + k + '" aria-label="' + FONTS[k][1] + '" aria-pressed="' + (now === k) + '">' + esc((t || '').split('\n')[0].slice(0, 7) || '글씨') + '</button>').join('');
const MAIN = [['add', 'plus', '사진'], ['write', 'type', '글씨'], ['pen', 'pen', '손글씨'], ['stickers', 'smile', '스티커'], ['plans', 'grid', '디자인']];
const FIRST = { photo: 'cut', text: 'style', ink: 'icol', sticker: 'scol' };
/* 조각마다 쓸 수 있는 것: [이름, 그림, 글자, 한 줄이 열리는지] */
const tools = it => (it.t === 'photo' ? [['cut', 'scis', '모양', 1], ['fil', 'half', '느낌', 1], it.cut === 'cutout' ? ['recut', 'pen', '다시 오리기'] : ['pan', 'lens', '확대', 1], it.cut === 'polaroid' && ['edit', 'type', '글씨']]
  : it.t === 'text' ? [['edit', 'type', '고치기'], ['style', 'smile', '모양', 1], it.style !== 'ransom' && ['font', 'aa', '글씨체', 1], it.style !== 'ransom' && ['col', 'pal', '색', 1]]
  : it.t === 'ink' ? [['icol', 'pal', '색', 1], ['pen', 'pen', '이어 쓰기']]
  : [['edit', 'type', it.txt ? '고치기' : '글씨'], it.txt && ['sfont', 'aa', '글씨체', 1], ['scol', 'pal', '색', 1], PAPER[it.kind] && ['down', 'down', '뒤로']]).filter(Boolean).concat([['bin', 'bin', '지우기'], ['ok', 'ok', '완료']]);
const STRIP = {
  cut: it => Object.entries(CUTS).map(([k, l]) => pic('cut', k, l, it.cut === k, 1)).join('') + '<button class="chip" data-a="cutall">모든 사진을<br>이 모양으로</button>',
  fil: it => Object.entries(FILTERS).map(([k, l]) => pic('fil', k, l, it.fil === k, 1)).join(''),
  pan: it => '<div class="zoom"><label for="zoom">사진 확대</label><input type="range" id="zoom" min="1" max="3" step=".02" value="' + (it.zoom || 1) + '"><p class="tip">사진을 끌면 보이는 부분이 바뀌어요.</p></div>',
  style: it => (STYLES[it.style] ? '' : pic('style', it.style, '지금 모양', 1)) + Object.entries(STYLES).map(([k, l]) => pic('style', k, l, it.style === k)).join(''),
  font: it => faces('font', it.font, it.text), sfont: it => faces('sfont', it.tf || 'gaegu', it.txt),
  col: it => it.style === 'plain' || GLY[it.style] ? inks('col', it.col, GLY[it.style] && it.style !== 'sketch') : PAIRS.map(([b, c]) => dot('pair', b + ' ' + c, colOf(S, b), '종이와 글씨 색', it.bg === b && it.col === c, colOf(S, c))).join(''),
  icol: it => inks('icol', Object.keys(INKS).find(k => colOf(S, k) === it.ink[0].c)), scol: it => inks('scol', it.col)
};
const penStrip = () => [[5, '얇게'], [10, '보통'], [20, '굵게']].map(([k, l]) => '<button class="dot" data-a="pk" data-v="' + k + '" aria-label="' + l + '" aria-pressed="' + (pen.k === k) + '"><i class="nib"><b style="width:' + (4 + k * .8) + 'px;height:' + (4 + k * .8) + 'px"></b></i></button>').join('') + '<hr>' + inks('pc', Object.keys(INKS).find(k => colOf(S, k) === pen.c));
const tool = ([k, i, l, s]) => '<button data-' + (s ? 's' : 'a') + '="' + k + '"' + (s ? ' aria-pressed="' + (strip === k) + '"' : '') + (k === 'ok' || k === 'penok' ? ' class="done"' : '') + '>' + icon(i) + '<span>' + l + '</span></button>';
const heldKey = () => pen ? 'pen' : sel || '';
function choose(id) { if (sel !== id) strip = ''; sel = id; draw(); render(); }
function render() {
  const it = cur(), s = $('strip'); if (it && !tools(it).some(t => t[3] && t[0] === strip)) strip = FIRST[it.t];
  const key = heldKey() + (it && !pen ? strip : ''), same = s.dataset.k === key, at0 = [s.scrollLeft, s.scrollTop];
  $('panel').dataset.m = pen ? 'pen' : it ? 'edit' : 'main'; $('panel').dataset.id = heldKey();
  s.innerHTML = pen ? penStrip() : it ? STRIP[strip](it) : '<p class="hint">조각을 끌면 움직이고, 누르면 고칠 수 있어요.</p>';
  $('bar').innerHTML = (pen ? [['penback', 'undo', '한 획 지우기'], ['penno', 'x', '그만두기'], ['penok', 'ok', '다 썼어요']] : it ? tools(it) : MAIN).map(tool).join('');
  s.dataset.k = key; if (same) [s.scrollLeft, s.scrollTop] = at0; else { const p = s.querySelector('[aria-pressed=true]'); s.scrollTop = 0; s.scrollLeft = p ? p.offsetLeft - (s.clientWidth - p.offsetWidth) / 2 : 0; }
  s.querySelectorAll('[data-f]').forEach(e => { e.style.fontFamily = '"' + FONTS[e.dataset.f][0] + '"'; });
  if ($('zoom')) { const t = $('zoom'); let first = true; t.oninput = () => { if (first) { snap(); first = false; } it.zoom = +t.value; own(it); draw(); keep(); }; }
  clearTimeout(thumbT); thumbT = setTimeout(() => pics(s), 30);
  if (it && !pen && !told) { told = true; toast(matchMedia('(pointer:coarse)').matches ? '두 손가락을 벌리면 커지고, 돌리면 돌아가요.' : '모서리 손잡이를 끌면 커지고 돌아가요.'); }
}
/* 작은 그림들도 실제 엔진으로 그린다 */
function put(c, it, bw, bh = bw) {
  const d = Math.min(devicePixelRatio || 1, 2), [w, h] = sizeOf(it), k = Math.min(bw / (w + 16), bh / (h + 16)); c.width = bw * d; c.height = bh * d; c.style.width = bw + 'px'; c.style.height = bh + 'px';
  const e = bitmap(S, it, k * d, null), x = c.getContext('2d'); x.drawImage(e.cv, (c.width - e.cv.width) / 2, (c.height - e.cv.height) / 2);
}
function pics(root) {
  const it = pen ? null : cur(), each = (a, f) => root.querySelectorAll('canvas[data-' + a + ']').forEach(c => f(c, c.dataset[a]));
  each('stk', (c, k) => put(c, { id: 't', t: 'sticker', kind: k, w: 100, h: 100 / (STK[k].asp || 1), seed: 7, col: STK[k].col }, 62));
  each('tape', (c, k) => put(c, { id: 't', t: 'sticker', kind: 'tape', pat: k, w: 130, h: 40, seed: 7 }, 62));
  each('scrap', (c, k) => put(c, { id: 't', t: 'sticker', kind: k, w: 190, h: 170, seed: 7, col: k === 'color' ? 'pop' : undefined }, 62));
  if (it && it.t === 'photo') {
    const a = aspectOf({ ...it, cut: 'tear' });
    each('cut', (c, k) => { const p = { ...it, id: 't', ink: null, cut: k, fix: 'none', bor: k === 'scissor' || k === 'plain' ? it.bor : '#ffffff', cap: '' }; if (k === 'cutout' && !IMG[p.src].cut) p.cut = 'circle'; fitPhoto(p, 220, 220 / clamp(a, .8, 1.3)); put(c, p, 58); });
    each('fil', (c, k) => put(c, { ...it, id: 't', ink: null, cut: 'plain', bor: '', fix: 'none', fil: k, w: 190, h: 190 }, 58));
  }
  if (it && it.t === 'text') {
    const of = k => { const n = { ...it, id: 't', ink: null, fs: 50, rot: 0, text: it.text.trim().split('\n')[0].slice(0, 4) || '글씨' }; if (k !== it.style) restyle(n, k); return n; }, go = () => each('style', (c, k) => put(c, of(k), 88, 66));
    if (root.querySelector('canvas[data-style]')) { go(); ensureFonts({ items: Object.keys(STYLES).map(of) }).then(() => { fontV++; if (cur() === it) go(); }); }
  }
}
const wayFor = k => S.hue && !S.sample && MINE[k] ? -1 : 0;
const BEST = { quiet: 3, film: 4, scrap: 41, hand: 5, diary: 41, magazine: 5, cork: 8 };

/* ----- 버튼 동작 ----- */
/* 새 조각은 연도나 먼저 붙인 글씨, 스티커를 가리지 않는 자리에 놓는다 */
function place(it) {
  const { W, H } = SIZES[S.size], [w, h] = sizeOf(it), old = S.items.filter(i => !i.auto && i.t !== 'photo').map(i => [i.x, i.y, ...sizeOf(i)]); let best = 1e9;
  for (const y of [.72, .27, .86, .13, .6, .4]) for (const x of [.5, .28, .72]) { const px = clamp(W * x, Math.min(w / 2 + 16, W / 2), Math.max(W - w / 2 - 16, W / 2)), py = clamp(H * y, h / 2 + 16, H - h / 2 - 16), hid = old.reduce((s, [a, b, c, d]) => s + Math.max(0, (w + c) / 2 - Math.abs(px - a)) * Math.max(0, (h + d) / 2 - Math.abs(py - b)), 0); if (hid < best - 1) { best = hid; it.x = px; it.y = py; } }
}
const pop = it => { place(it); it.rot = (Math.random() - .5) * .12; own(it); change(() => { S.items.push(it); strip = ''; sel = it.id; }); syncFonts(); };
function restyle(i, v) { i.style = v; i.uSty = 1; if (!i.bg && v !== 'plain') i.bg = 'paper'; if (v === 'cut') i.col = 'mix'; else if (i.col === 'mix' && v !== 'ransom') i.col = 'ink'; if (GLY[v] && i.col === 'ink') i.col = 'pop'; if (v !== 'plain' && v !== 'ransom' && !GLY[v] && colOf(S, i.col) === colOf(S, i.bg)) i.col = isLight(colOf(S, i.bg)) ? '#1b1b1d' : '#ffffff'; }
const mark = (k, v, u) => change(() => { const i = cur(); i[k] = v; if (u) i[u] = 1; else own(i); });
const ACT = {
  add: () => $('file').click(), plans: () => openPick(false), write: () => openWrite(null), edit: () => openWrite(cur()),
  stickers: () => { $('stkdlg').showModal(); $('stkdlg').scrollTop = 0; pics($('stkbody')); },
  stk: v => { const a = STK[v].asp || 1, k = STK[v].say ? 290 : 170; pop({ id: nid(), t: 'sticker', kind: v, w: k * Math.sqrt(a), h: k / Math.sqrt(a), seed: reseed() % 1e6, col: STK[v].col }); if (STK[v].say) openWrite(cur()); },
  tape: v => pop({ id: nid(), t: 'sticker', kind: 'tape', pat: v, w: 220, h: 46, seed: reseed() % 1e6, col: TAPES[v][1] }),
  scrap: v => pop({ id: nid(), t: 'sticker', kind: v, w: 330, h: 260, seed: reseed() % 1e6, col: v === 'color' ? 'pop' : undefined }),
  down: () => order(-1), ok: () => choose(null),
  bin: () => change(() => { S.items = S.items.filter(i => i.id !== sel); S.manual = true; sel = null; }),
  cut: v => { const it = cur(); if (v === 'cutout' && !IMG[it.src].cut) { openCut(it); return; } change(() => shape(it, v)); },
  async cutall() { const v = cur().cut, ph = S.items.filter(i => i.t === 'photo'); if (v === 'cutout') await cutMany([...new Set(ph.map(i => i.src))]); change(() => ph.forEach(p => { const k = v === 'cutout' && !IMG[p.src].cut ? 'scissor' : v; if (p.cut !== k) shape(p, k); own(p); })); },
  recut: () => openCut(cur()), fil: v => mark('fil', v, 'uFil'),
  style: v => { change(() => restyle(cur(), v)); syncFonts(); },
  font: v => { mark('font', v, 'uSty'); syncFonts(); }, sfont: v => { mark('tf', v); syncFonts(); },
  col: v => mark('col', v, 'uSty'), scol: v => mark('col', v), pair: v => change(() => { const i = cur(); [i.bg, i.col] = v.split(' '); i.uSty = 1; }),
  icol: v => change(() => { const i = cur(), c = colOf(S, v); i.ink.forEach(q => { q.c = c; }); own(i); }),
  pen: () => { const it = cur(); pen = { s: [], to: sel, c: it && it.t === 'sticker' ? sayCol(S, it) : it && it.t === 'ink' ? it.ink[0].c : '#1b1b1d', k: 10 }; fit(); render(); toast(it ? '고른 조각 위에 손가락으로 쓰세요.' : '보드에 손가락으로 쓰세요.'); },
  penback: () => { pen.s.pop(); draw(); }, penno: () => { pen = null; fit(); done(); }, penok: () => endPen(), pk: v => { pen.k = +v; render(); }, pc: v => { pen.c = colOf(S, v); render(); }
};
/* 다 쓴 획을 고른 조각에 붙이거나, 새 조각 하나로 만든다 */
function endPen() {
  const { s, to } = pen, q = v => Math.round(v * 1e4) / 1e4; pen = null; fit(); if (!s.length) { done(); return; }
  const it = S.items.find(i => i.id === to);
  change(() => {
    if (it) { const c = Math.cos(-it.rot), n = Math.sin(-it.rot); it.ink = (it.ink || []).concat(s.map(l => { const p = []; for (let i = 0; i < l.p.length; i += 2) { const dx = l.p[i] - it.x, dy = l.p[i + 1] - it.y; p.push(q((dx * c - dy * n) / it.w), q((dx * n + dy * c) / it.w)); } return { c: l.c, k: q(l.k / it.w), p }; })); own(it); return; }
    let a = 1e9, b = 1e9, e = -1e9, f = -1e9; s.forEach(l => { for (let i = 0; i < l.p.length; i += 2) { a = Math.min(a, l.p[i] - l.k); e = Math.max(e, l.p[i] + l.k); b = Math.min(b, l.p[i + 1] - l.k); f = Math.max(f, l.p[i + 1] + l.k); } });
    const w = Math.max(30, e - a), h = Math.max(30, f - b), x = (a + e) / 2, y = (b + f) / 2, n = { id: nid(), t: 'ink', x, y, w, h, rot: 0, ink: s.map(l => ({ c: l.c, k: q(l.k / w), p: l.p.map((v, i) => q((v - (i % 2 ? y : x)) / w)) })) }; S.items.push(n); own(n); sel = n.id;
  });
}
function order(d) { change(() => { const i = S.items.findIndex(q => q.id === sel), it = S.items[i], hit = (a, b) => { const [w, h] = sizeOf(a), [p, q] = sizeOf(b); return Math.abs(a.x - b.x) < (w + p) / 2 && Math.abs(a.y - b.y) < (h + q) / 2; }; let j = i + d; while (S.items[j] && !hit(it, S.items[j])) j += d; if (!S.items[j]) j = d > 0 ? S.items.length - 1 : 0; S.items.splice(i, 1); S.items.splice(j, 0, it); own(it); }); }
function shape(it, v) { const area = it.w * it.h; it.cut = v; it.uCut = 1; if (!it.uBor) it.bor = v === 'cutout' ? (S.theme === 'hand' ? 'pop' : '#ffffff') : v === 'plain' || v === 'tear' ? '' : '#ffffff'; if (v === 'cutout') it.fix = 'none'; const side = Math.sqrt(area); fitPhoto(it, side * 1.12, side * 1.12); }
function resized(st, size, seed) { const n = JSON.parse(JSON.stringify(st)), a = SIZES[st.size], b = SIZES[size]; n.size = size; n.items.forEach(i => { i.x *= b.W / a.W; i.y *= b.H / a.H; }); relayout(n, seed); return n; }

$('panel').addEventListener('click', e => { const s = e.target.closest('[data-s]'); if (s) { strip = s.dataset.s; draw(); render(); return; } const b = e.target.closest('[data-a]'); if (b) ACT[b.dataset.a](b.dataset.v); });
$('bUndo').onclick = () => { if (pen) ACT.penback(); else travel(undoS, redoS); }; $('bRedo').onclick = () => travel(redoS, undoS);
$('file').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) addPhotos(f); };
addEventListener('paste', e => { const f = [...(e.clipboardData ? e.clipboardData.files : [])]; if (f.length) addPhotos(f); });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) addPhotos(e.dataTransfer.files); });

/* ----- 글씨 쓰는 창: 보드 글씨, 스티커 글씨, 폴라로이드 글씨가 모두 여기서 ----- */
let WR = null;
function openWrite(it) {
  const key = !it || it.t === 'text' ? 'text' : it.t === 'photo' ? 'cap' : 'txt', t = $('wtext'); WR = { id: it && it.id, key };
  $('writeT').textContent = it && it[key] ? '글씨 고치기' : '무슨 말을 쓸까요?'; t.maxLength = key === 'cap' ? 24 : 120; t.value = it ? it[key] || '' : '';
  $('wlines').hidden = key === 'cap' || !!t.value; $('wpen').hidden = key !== 'txt'; $('writedlg').showModal(); t.focus();
}
/* 길게 쓴 한 줄은 띄어쓰기에서 나눠 읽기 좋게 하고, 보드보다 넓어지면 줄인다 */
const folded = v => v.split('\n').map(l => { if (l.length <= 15) return l; const m = Math.ceil(l.length / Math.ceil(l.length / 13)), o = ['']; for (const w of l.split(' ')) { const k = o.length - 1; if (o[k] && (o[k] + ' ' + w).length > m + 1) o.push(w); else o[k] += (o[k] ? ' ' : '') + w; } return o.join('\n'); }).join('\n');
const fitText = it => { const { W, H } = SIZES[S.size], [w, h] = sizeOf(it); it.fs *= Math.min(1, W * .86 / w, H * .5 / h); };
$('wok').onclick = async () => {
  const { id, key } = WR, v = $('wtext').value.trim(), it = S.items.find(i => i.id === id); $('writedlg').close(); if (id ? !it || v === (it[key] || '') : !v) return;
  if (key === 'text' && !v) { ACT.bin(); return; }
  if (key !== 'text') { change(() => { it[key] = v; if (key === 'cap') it.uCut = 1; else { own(it); strip = v ? 'sfont' : ''; } }); syncFonts(); return; }
  const n = it ? { ...it, text: folded(v) } : txt('phrase', folded(v), { fs: 64 }); await late(ensureFonts({ items: [n] }), 1500).catch(() => {}); fontV++; fitText(n);
  if (it) { change(() => { it.text = n.text; it.fs = n.fs; own(it); }); syncFonts(); } else pop(n);
};
$('wno').onclick = () => $('writedlg').close(); $('wpen').onclick = () => { $('writedlg').close(); ACT.pen(); };
$('wlines').innerHTML = LINES.map(t => chip('line', t, t)).join(''); $('wlines').onclick = e => { const b = e.target.closest('[data-v]'); if (b) $('wtext').value = b.dataset.v; };

/* ----- 스티커 창 ----- */
{
  const grid = (a, ks) => '<div class="stk">' + ks.map(([k, l]) => '<button data-a="' + a + '" data-v="' + k + '" aria-label="' + l + '"><canvas data-' + a + '="' + k + '"></canvas></button>').join('') + '</div>', name = k => [k, STK[k].n], all = Object.keys(STK);
  const plain = ['heart', 'star', 'spark', 'daisy', 'pflower', 'tulip', 'sprig', 'leaf', 'bfly', 'bow', 'smile', 'sun', 'cloud', 'bolt', 'dheart', 'dstar', 'crown', 'arrow', 'ring', 'under', 'book', 'pencil', 'cap', 'medal', 'cup', 'camera', 'note', 'phones', 'ball', 'shoe', 'globe', 'jet', 'plane', 'drink', 'seal'];
  $('stkbody').innerHTML = '<h3>글씨를 쓸 수 있는 스티커</h3>' + grid('stk', all.filter(k => STK[k].say).map(name)) + '<h3>꾸미는 스티커</h3>' + grid('stk', plain.map(name)) + '<h3>테이프와 종이</h3>' + grid('tape', Object.entries(TAPES).map(([k, s]) => [k, s[0] + ' 테이프'])) + grid('scrap', Object.entries({ half: '점무늬 종이', lined: '줄 공책', gridp: '모눈종이', kraft: '크라프트지', news: '신문지', color: '색종이' }));
  $('stkbody').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; $('stkdlg').close(); ACT[b.dataset.a](b.dataset.v); }; $('stkX').onclick = () => $('stkdlg').close();
}

/* ----- 손가락과 마우스 ----- */
const one = mk(1, 1).getContext('2d', { willReadFrequently: true });
function hit(x, y) {
  for (let i = S.items.length - 1; i >= 0; i--) {
    const it = S.items[i], [w, h] = sizeOf(it), c = Math.cos(-it.rot), s = Math.sin(-it.rot), dx = x - it.x, dy = y - it.y, lx = dx * c - dy * s, ly = dx * s + dy * c;
    if (Math.abs(lx) > w / 2 + 8 || Math.abs(ly) > h / 2 + 8) continue;
    if (it.t === 'text' || it.t === 'ink' || it.id === sel) return it;
    const e = BC.get(it.id); if (!e) return it;
    one.clearRect(0, 0, 1, 1); one.drawImage(e.cv, (lx + e.w / 2 + PAD) / (e.w + 2 * PAD) * e.cv.width - 3, (ly + e.h / 2 + PAD) / (e.h + 2 * PAD) * e.cv.height - 3, 6, 6, 0, 0, 1, 1);
    if (one.getImageData(0, 0, 1, 1).data[3] > 25) return it;
  }
  return null;
}
const pts = new Map(); let g = null;
const at = e => { const b = cv.getBoundingClientRect(); const k = b.width / SIZES[S.size].W; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };
const base = it => ({ x: it.x, y: it.y, w: it.w, h: it.h, fs: it.fs, rot: it.rot, cx: it.cx == null ? .5 : it.cx, cy: cyOf(it, it.src && IMG[it.src] && IMG[it.src].cv) });
const grow = (it, b, k) => { if (it.t === 'text') it.fs = clamp(b.fs * k, 14, 760); else { k = clamp(k, 44 / Math.min(b.w, b.h), 2600 / Math.max(b.w, b.h)); it.w = b.w * k; it.h = b.h * k; } };
/* 종이를 집었다 놓으면 위로 올라온다. 다만 사진은 글씨와 스티커를 덮지 않는다 */
const floor = i => PAPER[i.kind] ? 0 : i.t === 'photo' ? 1 : i.t === 'sticker' ? 2 : 3;
function raise(it) { const i = S.items.indexOf(it); let j = i; for (let k = i + 1; k < S.items.length; k++) if (floor(S.items[k]) <= floor(it)) j = k; if (j > i) { S.items.splice(i, 1); S.items.splice(j, 0, it); } }
const begin = () => { if (g && !g.on) { undoS.push(freeze()); redoS = []; buttons(); g.on = true; own(cur()); if (!g.in) raise(cur()); } };
const inside = () => strip === 'pan' && !pen && !!cur();
cv.addEventListener('pointerdown', e => {
  const p = at(e); cv.setPointerCapture(e.pointerId); if (pen) { toast(''); if (!pen.id) { pen.id = e.pointerId; pen.s.push({ c: pen.c, k: pen.k, p: [...p] }); draw(); } return; } pts.set(e.pointerId, p);
  /* 두 손가락은 어디에 대도 지금 고른 조각을 키우고 돌린다 */
  if (pts.size === 2 && cur()) { const [a, b] = [...pts.values()], it = cur(); g = { k: 'pinch', in: inside(), z: it.zoom || 1, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, r: Math.atan2(b[1] - a[1], b[0] - a[0]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b: base(it), on: g && g.on }; return; }
  if (pts.size > 1) return;
  const it = inside() ? cur() : hit(...p), was = sel; if (it && !sel) { sel = it.id; strip = ''; draw(); }
  g = { k: !it ? 'none' : inside() ? 'pan' : 'move', in: inside(), id: it && it.id, p, b: it && base(it), again: !!it && was === it.id }; cv.focus({ preventScroll: true, focusVisible: false });
});
cv.addEventListener('pointermove', e => {
  if (pen) { if (pen.id !== e.pointerId) return; const l = pen.s[pen.s.length - 1].p; for (const q of e.getCoalescedEvents ? [...e.getCoalescedEvents(), e] : [e]) { const p = at(q); if (Math.hypot(p[0] - l[l.length - 2], p[1] - l[l.length - 1]) > 2.4) l.push(...p); } draw(); return; }
  if (!pts.has(e.pointerId)) return; const p = at(e); pts.set(e.pointerId, p); if (!g) return;
  if (g.k === 'pinch') {
    const it = cur(); if (pts.size < 2 || !it) return; const [a, b] = [...pts.values()], k = Math.hypot(a[0] - b[0], a[1] - b[1]) / g.d; begin(); if (g.in) { it.zoom = clamp(g.z * k, 1, 3); draw(); return; }
    live = it.id; grow(it, g.b, k); it.rot = g.b.rot + Math.atan2(b[1] - a[1], b[0] - a[0]) - g.r; it.x = g.b.x + (a[0] + b[0]) / 2 - g.m[0]; it.y = g.b.y + (a[1] + b[1]) / 2 - g.m[1]; draw(); return;
  }
  const dx = p[0] - g.p[0], dy = p[1] - g.p[1]; if (!g.on && Math.hypot(dx, dy) * css < 6) return; if (g.k === 'none') { g.far = true; return; }
  if (g.id !== sel) { sel = g.id; strip = ''; } const it = cur(); if (!it) return; begin();
  if (g.k === 'pan') { const c = Math.cos(-it.rot), s = Math.sin(-it.rot), im = IMG[it.src].cv, q = (it.zoom || 1) * Math.max(it.w / im.width, it.h / im.height), ex = im.width * q - it.w, ey = im.height * q - it.h, lx = dx * c - dy * s, ly = dx * s + dy * c; if (ex > 2) it.cx = clamp(g.b.cx - lx / ex, 0, 1); if (ey > 2) it.cy = clamp(g.b.cy - ly / ey, 0, 1); }
  else { const { W, H } = SIZES[S.size]; it.x = clamp(g.b.x + dx, -20, W + 20); it.y = clamp(g.b.y + dy, -20, H + 20); }
  draw();
});
/* 움직이지 않고 뗐을 때: 빈 곳이면 고르기를 끝내고, 다른 조각이면 그 조각을 고르고, 고른 글씨를 또 누르면 고쳐 쓴다 */
function tapped() {
  if (g.k === 'none') { choose(null); return; } if (g.k === 'pan') { const h = hit(...g.p); if (!h || h.id !== sel) choose(h ? h.id : null); return; }
  if (g.id !== sel) { choose(g.id); return; } const it = cur(); if (g.again && it && (it.t === 'text' || it.t === 'sticker' && (it.txt || STK[it.kind] && STK[it.kind].say))) openWrite(it);
}
const end = e => {
  if (pen) { if (pen.id === e.pointerId) pen.id = 0; return; } if (!pts.delete(e.pointerId)) return;
  if (pts.size === 1 && g && g.k === 'pinch') { const it = cur(); live = null; if (it) g = { k: g.in ? 'pan' : 'move', in: g.in, id: it.id, p: [...pts.values()][0], b: base(it), on: g.on, two: true }; draw(); return; }
  if (pts.size || !g) return; if (e.type === 'pointerup' && !g.on && !g.far && !g.two && g.k !== 'pinch') tapped();
  const on = g.on; g = null; live = null; if (on) keep(); draw(); if ($('panel').dataset.id !== heldKey() || on && strip === 'pan') render();
};
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
{
  const h = $('hSize'); let q = null;
  h.addEventListener('pointerdown', e => { const it = cur(), p = at(e); if (!it) return; e.preventDefault(); h.setPointerCapture(e.pointerId); snap(); own(it); q = { b: base(it), d: Math.hypot(p[0] - it.x, p[1] - it.y) || 1, r: Math.atan2(p[1] - it.y, p[0] - it.x) }; live = it.id; });
  h.addEventListener('pointermove', e => { const it = cur(); if (!q || !it) return; const p = at(e); grow(it, q.b, Math.hypot(p[0] - it.x, p[1] - it.y) / q.d); let r = q.b.rot + Math.atan2(p[1] - it.y, p[0] - it.x) - q.r; const n = Math.round(r / (Math.PI / 2)) * Math.PI / 2; if (Math.abs(r - n) < .035) r = n; it.rot = r; draw(); });
  const fin = () => { if (q) { q = null; live = null; draw(); keep(); } }; h.addEventListener('pointerup', fin); h.addEventListener('pointercancel', fin);
}
addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,dialog')) return; if (pen || $('app').inert) return; const it = cur(), k = e.key, c = e.ctrlKey || e.metaKey;
  if (c && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? travel(redoS, undoS) : travel(undoS, redoS); return; } if (c && k.toLowerCase() === 'y') { e.preventDefault(); travel(redoS, undoS); return; }
  if (k === 'Enter' && document.activeElement === cv) { const i = S.items.findIndex(q => q.id === sel); choose(S.items.length ? S.items[(i + 1) % S.items.length].id : null); return; }
  if (!it) return;
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); ACT.bin(); } else if (k === 'Escape') ACT.ok();
  else if (k.startsWith('Arrow') && document.activeElement === cv) { e.preventDefault(); const d = e.shiftKey ? 20 : 4; change(() => { it.x += k === 'ArrowLeft' ? -d : k === 'ArrowRight' ? d : 0; it.y += k === 'ArrowUp' ? -d : k === 'ArrowDown' ? d : 0; own(it); }, false); }
});

/* ----- 사람·사물만 오리기 창 ----- */
let CT = null; const cc = $('cutcv'), cx2 = cc.getContext('2d');
function cutDraw() {
  const { im, mask, path } = CT; cx2.clearRect(0, 0, cc.width, cc.height); cx2.drawImage(im, 0, 0, cc.width, cc.height);
  if (mask) { const t = mk(cc.width, cc.height), x = t.getContext('2d'); x.fillStyle = 'rgba(12,16,34,.74)'; x.fillRect(0, 0, t.width, t.height); x.globalCompositeOperation = 'destination-out'; x.drawImage(mask, 0, 0, t.width, t.height); cx2.drawImage(t, 0, 0); }
  if (path && path.length > 1) { cx2.strokeStyle = '#fff'; cx2.lineWidth = cc.width / 110; cx2.lineJoin = 'round'; cx2.setLineDash([cc.width / 50, cc.width / 70]); cx2.beginPath(); path.forEach(([x, y], i) => i ? cx2.lineTo(x * cc.width, y * cc.height) : cx2.moveTo(x * cc.width, y * cc.height)); cx2.stroke(); cx2.setLineDash([]); }
}
async function cutFind(pt) {
  const me = CT; $('cutmsg').textContent = '오릴 부분을 찾고 있어요.'; $('cutOk').disabled = true; await new Promise(r => setTimeout(r, 40));
  let raw; if (pt) { const q = await maskAt(me.im, pt); raw = q && me.raw ? mix(me.raw, q, !touches(me.raw, ...pt)) : q; } else raw = await autoRaw(me.im);
  const m = raw && tidy(raw, pt || [.5, .5]); if (CT !== me) return; if (segBad) { byHand('자동으로 찾는 기능을 쓸 수 없는 곳이에요. 오릴 부분의 바깥을 따라 한 바퀴 그려 주세요.'); return; } me.raw = m ? raw : null; me.mask = m || null; cutDraw(); $('cutOk').disabled = !m;
  $('cutmsg').textContent = m ? '밝은 부분만 오려져요. 어두운 곳을 누르면 더해지고, 밝은 곳을 누르면 빠집니다.' : '자동으로 찾지 못했어요. 오릴 부분을 누르거나 직접 그려 주세요.';
}
function openCut(it) {
  const im = IMG[it.src].cv; CT = { id: it.id, src: it.src, im, mask: null, path: null }; const k = Math.min(1, 900 / Math.max(im.width, im.height)); cc.width = im.width * k; cc.height = im.height * k;
  const mh = innerHeight * .52, r = Math.min(1, mh / cc.height); cc.style.width = cc.width * r + 'px'; $('cutLasso').setAttribute('aria-pressed', 'false'); cutDraw(); $('cutdlg').showModal(); cutFind();
}
const lasso = () => $('cutLasso').getAttribute('aria-pressed') === 'true', cp = e => { const b = cc.getBoundingClientRect(); return [clamp((e.clientX - b.left) / b.width, 0, 1), clamp((e.clientY - b.top) / b.height, 0, 1)]; };
function byHand(t) { $('cutLasso').setAttribute('aria-pressed', 'true'); $('cutmsg').textContent = t; CT.mask = null; CT.raw = null; $('cutOk').disabled = true; cutDraw(); }
$('cutLasso').onclick = () => { if (!lasso()) { byHand('오릴 부분의 바깥을 따라 한 바퀴 그려 주세요.'); return; } $('cutLasso').setAttribute('aria-pressed', 'false'); cutFind(); };
cc.addEventListener('pointerdown', e => { if (!CT) return; if (!lasso()) { cutFind(cp(e)); return; } cc.setPointerCapture(e.pointerId); CT.path = [cp(e)]; CT.mask = null; CT.down = true; });
cc.addEventListener('pointermove', e => { if (CT && CT.down) { CT.path.push(cp(e)); cutDraw(); } });
cc.addEventListener('pointerup', () => { if (!CT || !CT.down) return; CT.down = false; const p = CT.path; CT.path = null; if (p.length > 8) { CT.mask = lassoMask(CT.im, p); $('cutOk').disabled = false; $('cutmsg').textContent = '밝은 부분만 오려집니다. 마음에 안 들면 다시 그려 주세요.'; } cutDraw(); });
$('cutNo').onclick = () => $('cutdlg').close(); $('cutdlg').addEventListener('close', () => { CT = null; });
$('cutOk').onclick = () => { const t = CT, it = S.items.find(i => i.id === t.id), c = cutWith(t.im, t.mask); $('cutdlg').close(); if (!c || !it) return; IMG[t.src].cut = c; IMG[t.src].v++; keepImage(t.src); change(() => shape(it, 'cutout')); };

/* ----- 저장 창 ----- */
let SV = null; const altOf = () => S.size === 'phone' ? 'a4p' : 'phone', mName = (ext, size) => { const w = $('who').value.trim().replace(/[\\/:*?"<>|]/g, ''); return (w ? w + '_' : '') + '비전보드_' + YEAR + (size === 'phone' ? '_휴대폰' : '') + '.' + ext; };
/* 같은 크기는 한 번만 만든다 */
const make = (me, size) => me.made[size] || (me.made[size] = (async () => { const st = size === S.size ? S : resized(S, size, me.seed), jpg = await exportJpg(st), pdf = await pdfOf(jpg, SIZES[size].pdf); return { jpg: jpg.blob, pdf, size, url: URL.createObjectURL(jpg.blob) }; })().catch(e => { delete me.made[size]; throw e; }));
async function view(size) {
  const me = SV, go = on => { for (const i of ['sPdf', 'sJpg', 'sAlt', 'sSend']) $(i).disabled = !on; }; go(false); $('shot').hidden = true; $('shotmsg').textContent = '고화질로 만드는 중이에요.'; await new Promise(r => setTimeout(r, 50));
  try { const m = await make(me, size); if (SV !== me) return null; $('shot').src = m.url; $('shot').hidden = false; $('shotmsg').textContent = ''; go(true); $('sSend').disabled = sending; return m; } catch (e) { $('shotmsg').textContent = '그림을 만들지 못했어요. 창을 닫고 다시 눌러 주세요.'; console.error(e); return null; }
}
const tip = t => { $('saveTip').textContent = t; };
$('bSave').onclick = async () => {
  if (pen) endPen(); choose(null); dropShot(); $('sSend').textContent = '선생님께 저장'; $('sendmsg').dataset.ok = ''; SV = { seed: reseed(), made: {} }; $('who').value = S.who || ''; tip(inClaude ? '선생님 드라이브로 바로 저장하는 기능은 선생님이 나눠 준 주소에서 작동해요.' : ''); $('sAlt').textContent = altOf() === 'phone' ? '휴대폰 배경화면' : 'A4 인쇄용';
  $('sendmsg').textContent = S.who ? '선생님 드라이브에 저장할 준비를 하고 있어요.' : '번호와 이름을 쓰고 누르면 선생님께 바로 가요.'; $('savedlg').showModal();
  if (await view(S.size) && canSend() && S.who && !(needCode && !$('code').value.trim())) sendUp();
};
$('who').oninput = () => { S.who = $('who').value.trim(); keep(); };
const grab = async (k, size) => { const m = await view(size); if (!m) return; const r = await saveFile(m[k], mName(k, size)); tip(r === 'ok' ? '이 기기에 받았어요. 다운로드 폴더나 파일 앱을 확인해 보세요.' : r === 'no' ? '받기를 취소했어요.' : '이 화면에서는 파일로 받을 수 없어요. 그림을 길게 누르거나 오른쪽 클릭해서 저장해 주세요.'); };
$('sPdf').onclick = () => grab('pdf', S.size); $('sJpg').onclick = () => grab('jpg', S.size); $('sAlt').onclick = () => grab(altOf() === 'phone' ? 'jpg' : 'pdf', altOf());
$('sNo').onclick = () => $('savedlg').close(); $('sNew').onclick = () => { $('savedlg').close(); $('askdlg').showModal(); };
const dropShot = () => { if (SV) Object.values(SV.made).forEach(p => p.then(m => URL.revokeObjectURL(m.url)).catch(() => {})); SV = null; };
/* 닫자마자 다시 열면 닫힘 신호가 늦게 온다. 그때는 새 창의 그림을 지우지 않는다 */
$('savedlg').addEventListener('close', () => { if (!$('savedlg').open) dropShot(); });
/* 드라이브와 이어져 있을 때: 저장을 누르면 선생님 드라이브로 바로 올라간다 */
let needCode = false, sending = false;
const codeBox = on => { needCode = on; $('codebox').hidden = !on; };
if (canSend()) {
  $('send').hidden = false; $('sJpg').className = 'chip';
  /* 주소 끝에 #코드 를 붙여 나눠 주면 학생이 코드를 쓰지 않아도 된다. 한 번 맞은 코드는 이 기기가 기억한다 */
  let inLink = ''; try { inLink = decodeURIComponent(location.hash.slice(1)).trim().slice(0, 30); } catch (e) { /* 알 수 없는 주소 끝은 넘긴다 */ }
  const known = inLink ? Promise.resolve(inLink) : DB.get('code').catch(() => ''); known.then(c => { if (c && !$('code').value) $('code').value = c; });
  Promise.all([ask('getConfig'), known]).then(([c, k]) => codeBox(!!(c && c.needCode) && !k)).catch(() => {});
}
const post = data => ask('saveBoard', data);
const jobs = new Map(), note = (t, ok) => { $('sendmsg').textContent = t; $('sendmsg').dataset.ok = ok ? 1 : ''; if (!$('savedlg').open) toast(t); };
async function sendUp() {
  const who = $('who').value.trim(), me = SV; if (!me) return; if (!who) { note('번호와 이름을 먼저 써 주세요.'); $('who').focus(); return; }
  const size = S.size, bid = S.bid, f = await make(me, size).catch(() => null); if (!f) return;
  /* 보내는 중에 고쳐서 다시 저장하면 줄을 세워 마지막 것까지 보낸다 */
  jobs.set(bid + size, { who, code: $('code').value.trim(), id: bid, kind: size, f });
  $('sSend').disabled = true; if (sending) note('앞에 저장한 보드를 보내는 중이에요. 끝나면 이어서 저장할게요.'); else sendJobs();
}
async function sendJobs() {
  sending = true; let last = '', fine = false;
  while (jobs.size) {
    const [k, j] = jobs.entries().next().value; jobs.delete(k); note('선생님 드라이브에 저장하고 있어요.');
    try {
      const [pdf, jpg] = await Promise.all([b64(j.f.pdf), b64(j.f.jpg)]), data = { name: j.who, code: j.code, id: j.id, kind: j.kind, pdf, jpg }; let r;
      /* 한꺼번에 몰려 실패하면 조금 기다렸다가 두 번까지 다시 보낸다 */
      for (let i = 0; ; i++) { try { r = await post(data); break; } catch (e) { if (i > 1) throw e; note('연결이 바빠서 다시 보내고 있어요.'); await new Promise(q => setTimeout(q, 1500 + Math.random() * 3500)); } }
      if (r && r.ok && j.code) DB.set('code', j.code).catch(() => {}); if (r && r.need === 'code') codeBox(true);
      fine = !!(r && r.ok); last = fine ? '선생님께 저장했어요! 고친 뒤 다시 저장하면 새 그림으로 바뀌어요.' : (r && r.message) || '저장하지 못했어요. 다시 눌러 주세요.';
    } catch (e) { fine = false; last = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'; }
  }
  sending = false; note(last, fine); $('sSend').disabled = false; if (fine) $('sSend').textContent = '다시 저장';
}
$('sSend').onclick = sendUp;
$('askNo').onclick = () => $('askdlg').close();
$('askOk').onclick = async () => { $('askdlg').close(); clearTimeout(saveT); try { const c = await DB.get('code'); await DB.clear(); if (c) await DB.set('code', c); } catch (e) { /* 저장소가 없으면 지울 것도 없다 */ } Object.keys(IMG).forEach(k => { if (!IMG[k].sample) delete IMG[k]; }); undoS = []; redoS = []; BC.clear(); sel = null; pen = null; starter(); S.who = ''; buttons(); fit(); render(); openStart(); };

/* ----- 시작 ----- */
async function restore() {
  try {
    const t = await late(DB.get('state'), 3000); if (!t) return false; const st = JSON.parse(t); if (!THEMES[st.theme] || !SIZES[st.size]) return false;
    const used = new Set(st.items.filter(i => i.src).map(i => i.src));
    for (const id of used) { const b = await DB.get('img:' + id); if (!b) continue; IMG[id] = { cv: await blobCanvas(b, 1400), v: 1 }; const c = await DB.get('cut:' + id); if (c) IMG[id].cut = await blobCanvas(c, 1100); }
    st.items = st.items.filter(i => !i.src || IMG[i.src]); S = st; if (!S.bid) S.bid = newId(); const old = S.items.find(i => i.role === 'title' && /^\d{4}\n비전보드$/.test(i.text)); if (old) S.items[S.items.indexOf(old)] = { ...old, role: 'phrase' };
    /* 전에는 자동으로 글씨가 들어갔다. 학생이 손대지 않은 것만 치운다 */
    if ((S.v || 0) < 3) { S.items = S.items.filter(i => !(i.role === 'sub' && i.text === 'VISION BOARD') && !(i.auto && (i.kind === 'code' || i.kind === 'mark'))); S.items.forEach(i => { if (i.auto && i.kind === 'news') i.kind = 'half'; }); S.v = 3; }
    for (const k of await DB.keys()) if (/^(img|cut):/.test(k) && !used.has(k.slice(4))) DB.del(k); return true;
  } catch (e) { return false; }
}
(async () => {
  samples(); starter(); prime().then(() => { if (S.sample) { relayout(S, BEST[S.theme]); draw(); } }); buttons(); fit(); render(); new ResizeObserver(() => fit()).observe($('mat'));
  if (await restore()) { BC.clear(); fit(); render(); openStart(true); } else openStart();
})();
