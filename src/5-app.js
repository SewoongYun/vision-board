/* ===== 14. 화면과 조작 ===== */
const LINES = ['좋은 일이 오고 있어', '천천히, 그래도 꾸준히', '오늘의 나를 믿어 보자', '실패해도 다시 하면 돼', '작은 습관이 나를 만든다', '한 걸음 더', '나답게, 끝까지', '할 수 있다!', 'VISION BOARD'];
const STYLES = { plain: '글씨만', tape: '테이프', wtape: '무늬 테이프', strip: '오린 띠', torn: '찢은 종이', note: '줄 공책', memo: '메모지', blob: '동그란 종이', ransom: '잡지 글자', flat: '인쇄 글자', cut: '오린 글자', puff: '풍선 글자', sketch: '분필 글자', ticket: '티켓' };
const FIXES = { none: '없음', tape: '테이프', washi: '무늬 테이프', pin: '압정', clip: '클립' };
const cv = $('board'), ctx = cv.getContext('2d');
let tab = 'photo', sel = null, ppu = 1, css = 1, live = null, panning = false, undoS = [], redoS = [], raf = 0, tT = 0, saveT = 0, thumbT = 0, pen = null;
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
}
function syncFonts() { ensureFonts(S).then(() => { fontV++; draw(); }); }

/* ----- 되돌리기, 자동 저장 ----- */
const freeze = () => JSON.stringify(S);
function snap() { undoS.push(freeze()); if (undoS.length > 60) undoS.shift(); redoS = []; buttons(); }
function buttons() { $('bUndo').disabled = !undoS.length; $('bRedo').disabled = !redoS.length; }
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
  if (first) { blank(got); undoS = []; redoS = []; BC.clear(); sel = null; tab = 'photo'; S.hue = huesOf(got); say(note); openPick(true); return; }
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

/* ----- 첫 화면과 완성안 고르기 ----- */
const PLANS = [['quiet', -1], ['film', 0], ['scrap', -1], ['magazine', 0], ['diary', -1], ['cork', 1], ['hand', -1], ['quiet', 0], ['film', 1], ['scrap', 0], ['magazine', 1], ['cork', 0], ['quiet', 1], ['diary', 1], ['film', -1], ['scrap', 1], ['hand', 1], ['magazine', -1], ['quiet', 2], ['film', 2], ['scrap', 2], ['diary', 2], ['cork', 2], ['quiet', 4]];
let plans = [], page = 0, fromStart = false, drawing = 0;
const planOf = (theme, way, seed) => { const st = JSON.parse(freeze()); st.theme = theme; st.way = way; st.items = st.items.filter(i => !i.auto); dress(st, seed); relayout(st, seed); return st; };
function paintTo(c, st, H) { const z = SIZES[st.size], d = Math.min(devicePixelRatio || 1, 2), q = H / z.H; c.width = z.W * q * d; c.height = H * d; paintBoard(c.getContext('2d'), st, q * d, null); }
function openStart() {
  $('start').hidden = false; $('app').inert = true; $('startmsg').textContent = '';
  const cs = [...$('fan').children], ks = ['cork', 'film', 'scrap', 'quiet', 'magazine'], H = Math.min(430, innerHeight * .42), show = () => { let i = 0; const step = () => { if (i >= cs.length || $('start').hidden) return; const k = ks[i], st = planOf(k, 0, BEST[k]); st.size = 'a4p'; paintTo(cs[i++], st, H); requestAnimationFrame(step); }; step(); };
  prime().then(() => Promise.all(ks.map(k => ensureFonts(planOf(k, 0, BEST[k]))))).then(() => { fontV++; show(); });
}
function openPick(first) { fromStart = first; page = 0; $('start').hidden = true; $('pick').hidden = false; $('app').inert = true; $('pickX').hidden = first; morePlans(); }
async function morePlans() {
  const me = ++drawing, n = 6; await prime(); if (me !== drawing) return; plans = Array.from({ length: n }, (_, i) => { const [t, w] = PLANS[(page * n + i) % PLANS.length]; return planOf(t, w < 0 && !S.hue ? 0 : w, reseed()); }); page++;
  $('picksize').innerHTML = Object.entries(SIZES).map(([k, z]) => chip('psize', k, z.n, k === S.size)).join('');
  const z = SIZES[S.size]; $('picks').innerHTML = plans.map((p, i) => '<button data-p="' + i + '" aria-label="' + (i + 1) + '번 ' + THEMES[p.theme].n + '"><canvas width="' + z.W / 10 + '" height="' + z.H / 10 + '"></canvas></button>').join(''); $('picks').dataset.wide = S.size; $('pick').scrollTop = 0;
  const cs = [...$('picks').querySelectorAll('canvas')], show = async () => { for (let i = 0; i < n; i++) { await new Promise(r => setTimeout(r, 16)); if (me !== drawing || $('pick').hidden) return; paintTo(cs[i], plans[i], cs[i].clientWidth * z.H / z.W); } };
  const fonts = Promise.all(plans.map(ensureFonts)); await show(); await fonts; fontV++; if (me === drawing) await show();
}
function closePick() { drawing++; $('pick').hidden = true; $('app').inert = false; fit(); render(); syncFonts(); }
$('picks').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; if (!fromStart) snap(); S = plans[+b.dataset.p]; BC.clear(); sel = null; closePick(); keep(); toast('조각을 누르면 고칠 수 있어요. 끌면 움직여요.'); };
$('pickMore').onclick = () => morePlans(); $('pickX').onclick = closePick;
$('picksize').onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.dataset.v === S.size) return; if (!fromStart) snap(); S = resized(S, b.dataset.v, reseed()); page = 0; morePlans(); };
$('goPick').onclick = () => $('file').click(); $('goTry').onclick = () => { $('start').hidden = true; $('app').inert = false; fit(); render(); syncFonts(); };
async function cutMany(ids) {
  let miss = 0; const todo = ids.filter(id => IMG[id] && !IMG[id].cut);
  for (let i = 0; i < todo.length; i++) { toast('배경 지우는 중: ' + todo.length + '장 중 ' + (i + 1) + '장', true); await new Promise(r => setTimeout(r, 30)); const m = await autoMask(IMG[todo[i]].cv); if (m) { IMG[todo[i]].cut = cutWith(IMG[todo[i]].cv, m); IMG[todo[i]].v++; keepImage(todo[i]); } else miss++; }
  toast(!miss ? '' : segBad ? '여기서는 자동으로 배경을 지울 수 없어요. 사진을 눌러 직접 그려서 오려 보세요.' : miss + '장은 배경을 지우지 못해 가위로 오렸어요.');
  return miss;
}

/* ----- 패널 ----- */
const sec = (t, h) => '<section>' + (t ? '<h2>' + t + '</h2>' : '') + h + '</section>';
const chip = (a, v, l, on) => '<button class="chip" data-a="' + a + '" data-v="' + esc(v) + '"' + (on == null ? '' : ' aria-pressed="' + !!on + '"') + '>' + esc(l) + '</button>';
const dot = (a, v, c, l, on) => '<button class="dot" data-a="' + a + '" data-v="' + v + '" aria-label="' + esc(l) + '" aria-pressed="' + !!on + '"><i' + (c ? ' style="background:' + c + '"' : ' class="no"') + '></i></button>';
const chips = (a, o, now) => '<div class="row">' + Object.entries(o).map(([k, l]) => chip(a, k, Array.isArray(l) ? l[1] : l, now === k)).join('') + '</div>';
const stickers = ks => '<div class="stk">' + ks.map(k => '<button data-a="stk" data-v="' + k + '" aria-label="' + STK[k].n + '"><canvas data-stk="' + k + '"></canvas></button>').join('') + '</div>';
const fonts = (a, now) => Object.entries(FONT_SETS).map(([n, ks]) => '<p class="tip">' + n + '</p><div class="slide">' + ks.map(k => '<button class="chip" data-a="' + a + '" data-v="' + k + '" data-f="' + k + '" aria-pressed="' + (now === k) + '">' + FONTS[k][1] + '</button>').join('') + '</div>').join('');
const VIEWS = {
  design() {
    const T = THEMES[S.theme];
    return (S.sample ? '' : '<button class="hot big" data-a="plans">완성안 다시 고르기</button>') + sec('디자인', '<div class="slide wrap">' + Object.entries(THEMES).map(([k, t]) => '<button class="pic" data-a="theme" data-v="' + k + '" aria-pressed="' + (k === S.theme) + '"><canvas data-th="' + k + '"></canvas>' + t.n + '</button>').join('') + '</div>') +
      sec('색', '<div class="row">' + (S.hue && MINE[S.theme] ? [[-1, { n: '내 사진 색', ...MINE[S.theme](...S.hue) }]] : []).concat(T.ways.map((w, i) => [i, w])).map(([i, w]) => '<button class="chip" data-a="way" data-v="' + i + '" aria-pressed="' + (i === S.way) + '" style="display:flex;gap:8px;align-items:center"><i style="width:20px;height:20px;border-radius:50%;border:1.5px solid var(--line);background:linear-gradient(135deg,' + (w.a || w.bg) + ' 50%,' + (w.b || w.pop) + ' 50%)"></i>' + w.n + '</button>').join('') + '</div>') +
      sec('크기', '<div class="row">' + Object.entries(SIZES).map(([k, z]) => chip('size', k, z.n, k === S.size)).join('') + '</div>') +
      sec('', '<button class="quiet" data-a="reset">모두 지우고 새로 시작</button>');
  },
  photo() {
    const o = { mix: '디자인에 맞게', tear: '찢기', scissor: '가위', cutout: '사람·사물만', polaroid: '폴라로이드', stamp: '우표', film: '필름', plain: '네모' };
    return sec('', '<button class="hot big" data-a="add">' + icon('plus') + (S.sample ? '내 사진 넣기' : '사진 더 넣기') + '</button><p class="tip">' + (S.sample ? '지금 보이는 사진은 예시예요. 내 사진을 넣으면 바뀝니다.' : '보드의 사진을 누르면 한 장씩 바꿀 수 있어요.') + '</p>') + sec('모든 사진 오리는 방법', chips('cutall', o, S.cutAll));
  },
  text() {
    return sec('', '<div class="pair"><button class="hot big" data-a="write">글씨 쓰기</button><button class="chip big" data-a="pen">' + icon('pen') + '손으로 쓰기</button></div>') +
      sec('글씨 쓰는 스티커', stickers(Object.keys(STK).filter(k => STK[k].say))) + sec('문구 고르기', '<div class="row">' + LINES.map(t => chip('line', t, t)).join('') + '</div>') +
      '<details><summary>글꼴 출처</summary><p class="tip">을지로체, 연성체, 기랑해랑체: 우아한형제들<br>클래식타입, 고운밤, 빛나는별, 숑숑: 카페24<br>다행체, 규리의 일기, 북극성, 마루 부리: 네이버<br>그 밖의 글꼴: 구글 폰트<br>모두 무료로 쓰고 다시 나눌 수 있도록 허락된 글꼴입니다.</p></details>';
  },
  deco() {
    return '<p class="tip">붙인 스티커를 누르면 그 위에 글씨를 쓸 수 있어요.</p>' + sec('스티커', stickers(Object.keys(STK).filter(k => !STK[k].say))) +
      sec('마스킹테이프', '<div class="stk">' + Object.entries(TAPES).map(([k, s]) => '<button data-a="tape" data-v="' + k + '" aria-label="' + s[0] + ' 테이프"><canvas data-tape="' + k + '"></canvas></button>').join('') + '</div>') +
      sec('종이 조각', '<div class="stk">' + Object.entries({ half: '점무늬 인쇄지', news: '신문지', lined: '줄 공책', gridp: '모눈종이', kraft: '크라프트지', burlap: '삼베', color: '색종이' }).map(([k, l]) => '<button data-a="scrap" data-v="' + k + '" aria-label="' + l + '"><canvas data-scrap="' + k + '"></canvas></button>').join('') + '</div>');
  }
};
const acts = () => '<div class="acts">' + [['up', '앞으로'], ['down', '뒤로'], ['copy', '복제'], ['bin', '지우기'], ['ok', '완료']].map(([k, l]) => '<button data-a="' + k + '"' + (k === 'ok' ? ' class="done"' : '') + '>' + icon(k) + l + '</button>').join('') + '</div>';
const INKS = { ink: '글씨색', paper: '종이색', pop: '포인트색', sun: '밝은색', '#ffffff': '흰색', '#1b1b1d': '검정', '#c8402f': '빨강', '#e2798c': '분홍', '#e8b02e': '노랑', '#3d8a5c': '초록', '#2f62b5': '파랑', '#7a5aa6': '보라' };
const inks = (a, now, none, many) => '<div class="row" style="gap:0">' + (none ? dot(a, '', '', '없음', !now) : '') + (many ? dot(a, 'mix', 'conic-gradient(#c8402f,#f0d56b,#3d8a5c,#2f62b5,#c8402f)', '알록달록', now === 'mix') : '') + Object.entries(INKS).map(([k, l]) => dot(a, k, colOf(S, k), l, now === k)).join('') + '</div>';
function editView(it) {
  if (it.t === 'photo') {
    return acts() + sec('오리는 모양', '<div class="slide wrap">' + Object.entries(CUTS).map(([k, l]) => '<button class="pic" data-a="cut" data-v="' + k + '" aria-pressed="' + (it.cut === k) + '"><canvas data-cut="' + k + '"></canvas>' + l + '</button>').join('') + '</div>' + (it.cut === 'cutout' ? '<button class="quiet" data-a="recut">오린 부분 다시 고르기</button>' : '')) +
      sec('사진 느낌', '<div class="slide wrap">' + Object.entries(FILTERS).map(([k, l]) => '<button class="pic" data-a="fil" data-v="' + k + '" aria-pressed="' + (it.fil === k) + '"><canvas data-fil="' + k + '"></canvas>' + l + '</button>').join('') + '</div>') +
      (it.cut === 'cutout' ? '' : sec('사진 안쪽 맞추기', '<label for="zoom">크게 보기</label><input type="range" id="zoom" min="1" max="3" step=".02" value="' + (it.zoom || 1) + '">' + chip('pan', '1', panning ? '다 맞췄어요' : '사진 안에서 옮기기', panning))) +
      (it.cut === 'polaroid' ? sec('', '<label for="cap">폴라로이드 글씨</label><input type="text" id="cap" maxlength="24">') : '') +
      sec('', '<button class="chip" data-a="pen">사진 위에 손으로 쓰기</button>') + sec('테두리', inks('bor', it.bor, 1)) + sec('붙이는 방법', chips('fix', FIXES, it.fix || 'none'));
  }
  if (it.t === 'text') return acts() + sec('', '<label for="txt">글씨</label><textarea id="txt" maxlength="120" rows="2"></textarea>') + sec('모양', chips('style', STYLES, it.style)) + (it.style === 'ransom' ? '' : sec('글씨체', fonts('font', it.font)) + sec('글씨 색', inks('col', it.col, 0, GLY[it.style] && it.style !== 'sketch')) + (it.style === 'plain' || GLY[it.style] ? '' : sec('종이 색', inks('bg', it.bg))));
  if (it.t === 'ink') return acts() + sec('색', inks('icol', it.ink[0].c)) + sec('', '<button class="chip" data-a="pen">이어서 쓰기</button>');
  return acts() + sec('', '<label for="stx">여기에 쓸 글씨</label><textarea id="stx" maxlength="120" rows="2" placeholder="쓰고 싶은 말을 자유롭게"></textarea><button class="quiet" data-a="pen">손으로 쓰기</button>') + sec('글씨체', fonts('sfont', it.tf || 'gaegu')) + sec('', '<label for="ssize">글씨 크기</label><input type="range" id="ssize" min=".4" max="1.8" step=".05" value="' + (it.ts || 1) + '">') + sec('글씨 색', inks('stc', it.tc || '', 1)) + sec('스티커 색', inks('scol', it.col));
}
const penView = () => '<div class="acts"><button data-a="penback">' + icon('undo') + '한 획 지우기</button><button data-a="penno">' + icon('x') + '그만두기</button><button class="done" data-a="penok">' + icon('ok') + '다 썼어요</button></div>' + sec('', '<p class="tip">' + (pen.to ? '고른 조각 위에 손가락이나 펜으로 쓰세요.' : '보드에 손가락이나 펜으로 쓰세요.') + '</p>') + sec('굵기', chips('pk', { 4: '얇게', 8: '보통', 14: '굵게', 26: '아주 굵게' }, String(pen.k))) + sec('색', inks('pc', pen.c));
function render() {
  const it = cur(), b = $('body'), top = b.scrollTop, key = pen ? 'pen' : it ? it.id : tab, same = b.dataset.k === key;
  $('tabs').innerHTML = [['design', '디자인'], ['photo', '사진'], ['text', '글씨'], ['deco', '꾸미기']].map(([k, l]) => '<button role="tab" data-tab="' + k + '" aria-selected="' + (!it && !pen && tab === k) + '">' + l + '</button>').join('');
  const slides = same ? [...b.querySelectorAll('.slide')].map(s => s.scrollLeft) : [];
  b.innerHTML = pen ? penView() : it ? editView(it) : VIEWS[tab](); b.dataset.k = key; b.scrollTop = same ? top : 0;
  b.querySelectorAll('.slide').forEach((s, i) => { s.scrollLeft = slides[i] || 0; });
  if ($('txt')) { const t = $('txt'); t.value = it.text; let first = true; t.oninput = () => { if (first) { snap(); first = false; } it.text = t.value; own(it); draw(); keep(); syncFonts(); }; }
  b.querySelectorAll('[data-f]').forEach(e => { e.style.fontFamily = '"' + FONTS[e.dataset.f][0] + '"'; e.style.fontSize = '19px'; });
  if ($('stx')) { const t = $('stx'); t.value = it.txt || ''; let first = true; t.oninput = () => { if (first) { snap(); first = false; } it.txt = t.value; own(it); draw(); keep(); syncFonts(); }; }
  if ($('ssize')) { const t = $('ssize'); let first = true; t.oninput = () => { if (first) { snap(); first = false; } it.ts = +t.value; own(it); draw(); keep(); }; }
  if ($('cap')) { const t = $('cap'); t.value = it.cap || ''; let first = true; t.oninput = () => { if (first) { snap(); first = false; } it.cap = t.value; it.uCut = 1; draw(); keep(); syncFonts(); }; }
  if ($('zoom')) { const t = $('zoom'); let first = true; t.oninput = () => { if (first) { snap(); first = false; } it.zoom = +t.value; draw(); keep(); }; }
  clearTimeout(thumbT); thumbT = setTimeout(pics, 30);
}
/* 패널 속 작은 그림들도 실제 엔진으로 그린다 */
function put(c, it, box, st = S) {
  const d = Math.min(devicePixelRatio || 1, 2), [w, h] = sizeOf(it), k = Math.min(box / (w + 16), box / (h + 16)); c.width = c.height = box * d; c.style.width = c.style.height = box + 'px';
  const e = bitmap(st, it, k * d, null), x = c.getContext('2d'); x.drawImage(e.cv, (c.width - e.cv.width) / 2, (c.height - e.cv.height) / 2);
}
function pics() {
  const it = pen ? null : cur(), b = $('body');
  b.querySelectorAll('[data-stk]').forEach(c => put(c, { id: 't', t: 'sticker', kind: c.dataset.stk, w: 100, h: 100 / (STK[c.dataset.stk].asp || 1), seed: 7, col: c.dataset.stk === 'daisy' ? '#fffdf6' : STK[c.dataset.stk].col }, 54));
  b.querySelectorAll('[data-tape]').forEach(c => put(c, { id: 't', t: 'sticker', kind: 'tape', pat: c.dataset.tape, w: 130, h: 40, seed: 7 }, 54));
  b.querySelectorAll('[data-scrap]').forEach(c => put(c, { id: 't', t: 'sticker', kind: c.dataset.scrap, w: 190, h: 170, seed: 7, col: c.dataset.scrap === 'color' ? 'pop' : undefined }, 54));
  if (it && it.t === 'photo') {
    const a = aspectOf({ ...it, cut: 'tear' });
    b.querySelectorAll('[data-cut]').forEach(c => { const p = { ...it, id: 't', ink: null, cut: c.dataset.cut, fix: 'none', bor: c.dataset.cut === 'scissor' || c.dataset.cut === 'plain' ? it.bor : '#ffffff', cap: '' }; if (p.cut === 'cutout' && !IMG[p.src].cut) p.cut = 'circle'; fitPhoto(p, 220, 220 / clamp(a, .8, 1.3)); put(c, p, 62); });
    b.querySelectorAll('[data-fil]').forEach(c => { const p = { ...it, id: 't', ink: null, cut: 'plain', bor: '', fix: 'none', fil: c.dataset.fil, w: 190, h: 190 }; put(c, p, 62); });
  }
  const th = [...b.querySelectorAll('[data-th]')];
  const step = () => {
    const c = th.shift(); if (!c || !c.isConnected) return;
    const k = c.dataset.th, st = JSON.parse(freeze()), z = SIZES[st.size], d = Math.min(devicePixelRatio || 1, 2), H = innerWidth >= 900 ? 122 : 112, q = H / z.H; st.theme = k; if (k !== S.theme) { st.way = wayFor(k); st.items = st.items.filter(i => !i.auto); dress(st, BEST[k]); relayout(st, BEST[k]); }
    c.width = z.W * q * d; c.height = H * d; c.style.width = z.W * q + 'px'; c.style.height = H + 'px'; paintBoard(c.getContext('2d'), st, q * d, null); requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const wayFor = k => S.hue && !S.sample && MINE[k] ? -1 : 0;
const BEST = { quiet: 3, film: 4, scrap: 41, hand: 5, diary: 41, magazine: 5, cork: 8 };

/* ----- 버튼 동작 ----- */
const focusText = all => { const t = $('stx') || $('txt'); if (t) { t.focus(); if (all) t.select(); } };
const pop = it => { const { W, H } = SIZES[S.size]; it.x = W / 2 + (Math.random() - .5) * W * .16; it.y = H * .76 + (Math.random() - .5) * H * .08; it.rot = (Math.random() - .5) * .2; change(() => { S.items.push(it); sel = it.id; }); syncFonts(); };
const ACT = {
  add: () => $('file').click(), plans: () => openPick(false), reset: () => $('askdlg').showModal(),
  theme: v => { change(() => { S.theme = v; S.way = wayFor(v); const s = S.sample ? BEST[v] : reseed(); dress(S, s); relayout(S, s); }); syncFonts(); },
  way: v => change(() => { S.way = +v; }),
  size: v => { if (v === S.size) return; change(() => { S = resized(S, v, S.sample ? 41 : reseed()); }); fit(); },
  async cutall(v) { if (v === 'cutout') await cutMany([...new Set(S.items.filter(i => i.t === 'photo').map(i => i.src))]); change(() => { S.cutAll = v; S.items.forEach(i => { if (i.t === 'photo') delete i.uCut; }); const s = reseed(); dress(S, s); relayout(S, s); }); },
  write: () => { pop(txt('phrase', '여기에 쓰기')); focusText(true); },
  line: v => pop(txt('phrase', v)),
  stk: v => { const a = STK[v].asp || 1, k = STK[v].say ? 290 : 160; pop({ id: nid(), t: 'sticker', kind: v, w: k * Math.sqrt(a), h: k / Math.sqrt(a), seed: reseed() % 1e6, col: STK[v].col }); if (STK[v].say) focusText(); },
  tape: v => pop({ id: nid(), t: 'sticker', kind: 'tape', pat: v, w: 200, h: 42, seed: reseed() % 1e6, col: TAPES[v][1] }),
  scrap: v => pop({ id: nid(), t: 'sticker', kind: v, w: 330, h: 260, seed: reseed() % 1e6, col: v === 'color' ? 'pop' : undefined }),
  up: () => order(1), down: () => order(-1), ok: () => { sel = null; panning = false; done(); },
  copy: () => { const it = cur(), n = { ...it, id: nid(), x: it.x + 46, y: it.y + 46, role: it.role === 'title' ? 'phrase' : it.role }; change(() => { own(n); S.items.push(n); sel = n.id; }); },
  bin: () => change(() => { S.items = S.items.filter(i => i.id !== sel); S.manual = true; sel = null; panning = false; }),
  cut: v => { const it = cur(); if (v === 'cutout' && !IMG[it.src].cut) { openCut(it); return; } setCut(it, v); },
  recut: () => openCut(cur()), fil: v => change(() => { const i = cur(); i.fil = v; i.uFil = 1; }), bor: v => change(() => { const i = cur(); i.bor = v; i.uBor = 1; }), fix: v => change(() => { const i = cur(); i.fix = v; i.uFix = 1; }),
  pan: () => { panning = !panning; render(); if (panning) toast('보드에서 사진을 끌어 보세요.'); },
  style: v => { change(() => { const i = cur(); i.style = v; i.uSty = 1; if (!i.bg && v !== 'plain') i.bg = 'paper'; if (v === 'cut') i.col = 'mix'; else if (i.col === 'mix' && v !== 'ransom') i.col = 'ink'; if (GLY[v] && i.col === 'ink') i.col = 'pop'; if (v !== 'plain' && v !== 'ransom' && !GLY[v] && colOf(S, i.col) === colOf(S, i.bg)) i.col = isLight(colOf(S, i.bg)) ? '#1b1b1d' : '#ffffff'; }); syncFonts(); },
  font: v => { change(() => { const i = cur(); i.font = v; i.uSty = 1; }); syncFonts(); }, col: v => change(() => { const i = cur(); i.col = v; i.uSty = 1; }), bg: v => change(() => { const i = cur(); i.bg = v; i.uSty = 1; }), scol: v => change(() => { const i = cur(); i.col = v; own(i); }),
  sfont: v => { change(() => { const i = cur(); i.tf = v; own(i); }); syncFonts(); }, stc: v => change(() => { const i = cur(); i.tc = v; own(i); }), icol: v => change(() => { const i = cur(), c = colOf(S, v); i.ink.forEach(q => { q.c = c; }); own(i); }),
  pen: () => { pen = { s: [], to: sel, c: '#1b1b1d', k: 8 }; const it = cur(); if (it && it.t === 'sticker') pen.c = sayCol(S, it); else if (it && it.t === 'photo') pen.c = '#ffffff'; fit(); render(); },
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
function setCut(it, v) { change(() => { const area = it.w * it.h; it.cut = v; it.uCut = 1; if (!it.uBor) it.bor = v === 'cutout' ? (S.theme === 'hand' ? 'pop' : '#ffffff') : v === 'plain' || v === 'tear' ? '' : '#ffffff'; if (v === 'cutout') it.fix = 'none'; const side = Math.sqrt(area); fitPhoto(it, side * 1.12, side * 1.12); }); }
function resized(st, size, seed) { const n = JSON.parse(JSON.stringify(st)), a = SIZES[st.size], b = SIZES[size]; n.size = size; n.items.forEach(i => { i.x *= b.W / a.W; i.y *= b.H / a.H; }); relayout(n, seed); return n; }

$('panel').addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) { if (pen) endPen(); tab = t.dataset.tab; sel = null; panning = false; draw(); render(); return; } const b = e.target.closest('[data-a]'); if (b) ACT[b.dataset.a](b.dataset.v, b); });
$('bUndo').onclick = () => travel(undoS, redoS); $('bRedo').onclick = () => travel(redoS, undoS);
$('bMix').onclick = () => { change(() => { const s = reseed(); dress(S, s); relayout(S, s); sel = null; }); };
$('file').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) addPhotos(f); };
$('hDel').onclick = () => ACT.bin();
addEventListener('paste', e => { const f = [...(e.clipboardData ? e.clipboardData.files : [])]; if (f.length) addPhotos(f); });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) addPhotos(e.dataTransfer.files); });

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
const begin = () => { if (g && !g.on) { undoS.push(freeze()); redoS = []; buttons(); g.on = true; own(cur()); } };
cv.addEventListener('pointerdown', e => {
  const p = at(e); cv.setPointerCapture(e.pointerId); if (pen) { if (!pen.id) { pen.id = e.pointerId; pen.s.push({ c: pen.c, k: pen.k, p: [...p] }); draw(); } return; } pts.set(e.pointerId, p);
  if (pts.size === 2 && cur()) { const [a, b] = [...pts.values()], it = cur(); g = { k: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, r: Math.atan2(b[1] - a[1], b[0] - a[0]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b: base(it), on: g && g.on }; return; }
  if (pts.size > 1) return;
  const it = panning && cur() ? cur() : hit(...p); const was = sel; sel = it ? it.id : null; if (sel !== was) { panning = false; render(); }
  g = it ? { k: panning ? 'pan' : 'move', p, b: base(it), again: was === sel } : null; draw(); cv.focus({ preventScroll: true });
});
cv.addEventListener('pointermove', e => {
  if (pen) { if (pen.id !== e.pointerId) return; const l = pen.s[pen.s.length - 1].p; for (const q of e.getCoalescedEvents ? [...e.getCoalescedEvents(), e] : [e]) { const p = at(q); if (Math.hypot(p[0] - l[l.length - 2], p[1] - l[l.length - 1]) > 2.4) l.push(...p); } draw(); return; }
  if (!pts.has(e.pointerId)) return; const p = at(e); pts.set(e.pointerId, p); const it = cur(); if (!g || !it) return;
  if (g.k === 'pinch') { if (pts.size < 2) return; const [a, b] = [...pts.values()], k = Math.hypot(a[0] - b[0], a[1] - b[1]) / g.d; begin(); live = it.id; grow(it, g.b, k); it.rot = g.b.rot + Math.atan2(b[1] - a[1], b[0] - a[0]) - g.r; it.x = g.b.x + (a[0] + b[0]) / 2 - g.m[0]; it.y = g.b.y + (a[1] + b[1]) / 2 - g.m[1]; draw(); return; }
  const dx = p[0] - g.p[0], dy = p[1] - g.p[1]; if (!g.on && Math.hypot(dx, dy) * css < 5) return; begin();
  if (g.k === 'pan') { const c = Math.cos(-it.rot), s = Math.sin(-it.rot), im = IMG[it.src].cv, q = (it.zoom || 1) * Math.max(it.w / im.width, it.h / im.height), ex = im.width * q - it.w, ey = im.height * q - it.h, lx = dx * c - dy * s, ly = dx * s + dy * c; if (ex > 2) it.cx = clamp(g.b.cx - lx / ex, 0, 1); if (ey > 2) it.cy = clamp(g.b.cy - ly / ey, 0, 1); }
  else { const { W, H } = SIZES[S.size]; it.x = clamp(g.b.x + dx, -20, W + 20); it.y = clamp(g.b.y + dy, -20, H + 20); }
  draw();
});
const end = e => { if (pen && pen.id === e.pointerId) { pen.id = 0; return; } if (!pts.delete(e.pointerId)) return; if (e.type === 'pointerup' && g && g.k === 'move' && !g.on && g.again) focusText(); if (pts.size === 1 && g && g.k === 'pinch') { const it = cur(); live = null; if (it) g = { k: 'move', p: [...pts.values()][0], b: base(it), on: g.on }; draw(); return; } if (!pts.size) { const on = g && g.on; g = null; live = null; if (on) { draw(); keep(); } } };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
{
  const h = $('hTurn'); let q = null;
  h.addEventListener('pointerdown', e => { const it = cur(), p = at(e); if (!it) return; e.preventDefault(); h.setPointerCapture(e.pointerId); snap(); own(it); q = { b: base(it), d: Math.hypot(p[0] - it.x, p[1] - it.y) || 1, r: Math.atan2(p[1] - it.y, p[0] - it.x) }; live = it.id; });
  h.addEventListener('pointermove', e => { const it = cur(); if (!q || !it) return; const p = at(e); grow(it, q.b, Math.hypot(p[0] - it.x, p[1] - it.y) / q.d); let r = q.b.rot + Math.atan2(p[1] - it.y, p[0] - it.x) - q.r; const n = Math.round(r / (Math.PI / 2)) * Math.PI / 2; if (Math.abs(r - n) < .035) r = n; it.rot = r; draw(); });
  const fin = () => { if (q) { q = null; live = null; draw(); keep(); } }; h.addEventListener('pointerup', fin); h.addEventListener('pointercancel', fin);
}
addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,dialog')) return; if (pen || $('app').inert) return; const it = cur(), k = e.key, c = e.ctrlKey || e.metaKey;
  if (c && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? travel(redoS, undoS) : travel(undoS, redoS); return; } if (c && k.toLowerCase() === 'y') { e.preventDefault(); travel(redoS, undoS); return; }
  if (k === 'Enter' && document.activeElement === cv) { const i = S.items.findIndex(q => q.id === sel); sel = S.items.length ? S.items[(i + 1) % S.items.length].id : null; draw(); render(); return; }
  if (!it) return;
  if (c && k.toLowerCase() === 'd') { e.preventDefault(); ACT.copy(); } else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); ACT.bin(); } else if (k === 'Escape') ACT.ok();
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
$('cutOk').onclick = () => { const t = CT, it = S.items.find(i => i.id === t.id), c = cutWith(t.im, t.mask); $('cutdlg').close(); if (!c || !it) return; IMG[t.src].cut = c; IMG[t.src].v++; keepImage(t.src); setCut(it, 'cutout'); };

/* ----- 저장 창 ----- */
let SV = null; const mName = ext => { const w = $('who').value.trim().replace(/[\\/:*?"<>|]/g, ''); return (w ? w + '_' : '') + '비전보드_' + YEAR + (SV.size === 'phone' ? '_휴대폰' : '') + '.' + ext; };
async function shoot(size) {
  const me = SV = { size, seed: SV ? SV.seed : reseed(), made: SV ? SV.made : {} }, alt = S.size === 'phone' ? 'a4p' : 'phone';
  $('saveKind').innerHTML = [[S.size, '지금 보드'], [alt, alt === 'phone' ? '휴대폰 배경화면' : 'A4 인쇄용']].map(([k, l]) => '<button class="chip" data-k="' + k + '" aria-pressed="' + (k === size) + '">' + l + '</button>').join('');
  const go = on => { for (const i of ['sPdf', 'sJpg', 'sSend']) $(i).disabled = !on; }; go(false); $('shot').hidden = true; $('shotmsg').textContent = '고화질로 만드는 중이에요.';
  await new Promise(r => setTimeout(r, 50));
  try {
    if (!me.made[size]) { const st = size === S.size ? S : resized(S, size, me.seed), jpg = await exportJpg(st), pdf = await pdfOf(jpg, SIZES[size].pdf); me.made[size] = { jpg: jpg.blob, pdf, url: URL.createObjectURL(jpg.blob) }; }
    if (SV !== me) return; $('shot').src = me.made[size].url; $('shot').hidden = false; $('shotmsg').textContent = ''; go(true); return true;
  } catch (e) { $('shotmsg').textContent = '이미지를 만들지 못했어요. 창을 닫고 다시 눌러 주세요.'; console.error(e); }
}
const tip = t => { $('saveTip').textContent = t; };
$('bSave').onclick = async () => {
  if (pen) endPen(); sel = null; draw(); render(); dropShot(); $('who').value = S.who || ''; tip(S.sample ? '아직 예시 사진이 들어 있어요.' : inClaude ? '선생님 드라이브로 바로 저장하는 기능은 선생님이 나눠 준 주소에서 작동해요.' : '');
  $('sendmsg').textContent = S.sample ? '내 사진을 넣으면 선생님께 저장할 수 있어요.' : S.who ? '선생님 드라이브에 저장할 준비를 하고 있어요.' : '번호와 이름을 쓰고 저장을 누르면 선생님 드라이브에 저장돼요.'; $('savedlg').showModal();
  if (await shoot(S.size) && canSend() && S.who && !S.sample && !(needCode && !$('code').value.trim())) sendUp();
};
$('saveKind').onclick = e => { const b = e.target.closest('[data-k]'); if (b && b.dataset.k !== SV.size) shoot(b.dataset.k); };
$('who').oninput = () => { S.who = $('who').value.trim(); keep(); };
const grab = async k => { const r = await saveFile(SV.made[SV.size][k], mName(k)); tip(r === 'ok' ? '저장했어요. 다운로드 폴더나 파일 앱을 확인해 보세요.' : r === 'no' ? '저장을 취소했어요.' : '이 화면에서는 파일로 저장할 수 없어요. 그림을 길게 누르거나 오른쪽 클릭해서 저장해 주세요.'); };
$('sPdf').onclick = () => grab('pdf'); $('sJpg').onclick = () => grab('jpg'); $('sNo').onclick = () => $('savedlg').close();
const dropShot = () => { if (SV) Object.values(SV.made).forEach(m => URL.revokeObjectURL(m.url)); SV = null; };
/* 닫자마자 다시 열면 닫힘 신호가 늦게 온다. 그때는 새 창의 그림을 지우지 않는다 */
$('savedlg').addEventListener('close', () => { if (!$('savedlg').open) dropShot(); });
/* 드라이브와 이어져 있을 때: 저장을 누르면 선생님 드라이브로 바로 올라간다 */
let needCode = false, sending = false;
const codeBox = on => { needCode = on; $('codebox').hidden = !on; };
if (canSend()) {
  $('send').hidden = false; for (const i of ['sPdf', 'sJpg']) $(i).className = 'chip';
  /* 주소 끝에 #코드 를 붙여 나눠 주면 학생이 코드를 쓰지 않아도 된다. 한 번 맞은 코드는 이 기기가 기억한다 */
  let inLink = ''; try { inLink = decodeURIComponent(location.hash.slice(1)).trim().slice(0, 30); } catch (e) { /* 알 수 없는 주소 끝은 넘긴다 */ }
  const known = inLink ? Promise.resolve(inLink) : DB.get('code').catch(() => ''); known.then(c => { if (c && !$('code').value) $('code').value = c; });
  Promise.all([ask('getConfig'), known]).then(([c, k]) => codeBox(!!(c && c.needCode) && !k)).catch(() => {});
}
const post = data => ask('saveBoard', data);
const jobs = new Map(), note = t => { $('sendmsg').textContent = t; if (!$('savedlg').open) toast(t); };
function sendUp() {
  const who = $('who').value.trim(), f = SV && SV.made[SV.size];
  if (!f) return; if (!who) { note('번호와 이름을 먼저 써 주세요.'); $('who').focus(); return; } if (S.sample) { note('내 사진을 넣은 뒤에 저장해 주세요.'); return; }
  /* 보내는 중에 고쳐서 다시 저장하면 줄을 세워 마지막 것까지 보낸다 */
  jobs.set(S.bid + SV.size, { who, code: $('code').value.trim(), id: S.bid, kind: SV.size, f });
  $('sSend').disabled = true; if (sending) note('앞에 저장한 보드를 보내는 중이에요. 끝나면 이어서 저장할게요.'); else sendJobs();
}
async function sendJobs() {
  sending = true; let last = '';
  while (jobs.size) {
    const [k, j] = jobs.entries().next().value; jobs.delete(k); note('선생님 드라이브에 저장하고 있어요.');
    try {
      const [pdf, jpg] = await Promise.all([b64(j.f.pdf), b64(j.f.jpg)]), data = { name: j.who, code: j.code, id: j.id, kind: j.kind, pdf, jpg }; let r;
      /* 한꺼번에 몰려 실패하면 조금 기다렸다가 두 번까지 다시 보낸다 */
      for (let i = 0; ; i++) { try { r = await post(data); break; } catch (e) { if (i > 1) throw e; note('연결이 바빠서 다시 보내고 있어요.'); await new Promise(q => setTimeout(q, 1500 + Math.random() * 3500)); } }
      if (r && r.ok && j.code) DB.set('code', j.code).catch(() => {}); if (r && r.need === 'code') codeBox(true);
      last = r && r.ok ? '선생님 드라이브에 저장했어요. 고친 뒤 다시 저장하면 새 그림으로 바뀝니다.' : (r && r.message) || '저장하지 못했어요. 다시 눌러 주세요.';
    } catch (e) { last = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'; }
  }
  sending = false; note(last); $('sSend').disabled = !(SV && SV.made[SV.size]);
}
$('sSend').onclick = sendUp;
$('askNo').onclick = () => $('askdlg').close();
$('askOk').onclick = async () => { $('askdlg').close(); clearTimeout(saveT); try { await DB.clear(); } catch (e) { /* 저장소가 없으면 지울 것도 없다 */ } Object.keys(IMG).forEach(k => { if (!IMG[k].sample) delete IMG[k]; }); undoS = []; redoS = []; BC.clear(); sel = null; pen = null; tab = 'photo'; starter(); buttons(); fit(); render(); openStart(); };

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
  if (await restore()) { BC.clear(); fit(); render(); syncFonts(); toast('지난번에 만들던 보드를 불러왔어요.'); } else openStart();
})();
