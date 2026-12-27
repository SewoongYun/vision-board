/* ===== 11. 사람·사물만 오리기(배경 지우기) =====
   MediaPipe 가 기기 안에서 계산한다. 사진은 밖으로 나가지 않는다.
   모델을 받을 수 없는 곳(인터넷 차단 등)에서는 null 을 돌려주고, 손으로 그려 오리게 한다. */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite';
let segP = null, segBad = false;
const late = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
function loadSeg() {
  if (!segP) segP = late((async () => {
    const v = await import(MP + '/vision_bundle.mjs');
    const fs = await v.FilesetResolver.forVisionTasks(MP + '/wasm');
    return v.InteractiveSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL }, outputCategoryMask: false, outputConfidenceMasks: true });
  })(), 40000).catch(e => { segBad = true; throw e; });
  return segP;
}
function shrink(cv, max) {
  const k = Math.min(1, max / Math.max(cv.width, cv.height)), o = mk(Math.round(cv.width * k), Math.round(cv.height * k)), c = o.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, o.width, o.height); return o;
}
/* 결과: {w, h, a: Float32Array(0~1)} */
async function maskAt(cv, pt) {
  if (!segBad) {
    try {
      const seg = await loadSeg(), sm = shrink(cv, 640), res = seg.segment(sm, { keypoint: { x: pt[0], y: pt[1] } });
      const ms = res.confidenceMasks, m = ms[ms.length - 1], a = Float32Array.from(m.getAsFloat32Array()), o = { w: m.width, h: m.height, a };
      ms.forEach(q => q.close());
      const i = clamp(Math.round(pt[1] * o.h), 0, o.h - 1) * o.w + clamp(Math.round(pt[0] * o.w), 0, o.w - 1);
      if (ms.length === 1 && a[i] < .5) for (let k = 0; k < a.length; k++) a[k] = 1 - a[k];
      return o;
    } catch (e) { segBad = true; console.warn('배경 지우기 모델을 쓸 수 없습니다.', e); }
  }
  return null;
}
/* 누른 곳과 이어진 덩어리만 남기고 구멍을 메운 뒤, 가위로 오린 듯 매끈하게 */
function tidy(m, pt) {
  const { w: W, h: H } = m, N = W * H, on = new Uint8Array(N), id = new Int32Array(N).fill(-1), sizes = [];
  for (let i = 0; i < N; i++) on[i] = m.a[i] > .5 ? 1 : 0;
  const flood = (start, val, tag) => { const st = [start]; id[start] = tag; let n = 0; while (st.length) { const i = st.pop(); n++; const x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && id[j] < 0 && on[j] === val) { id[j] = tag; st.push(j); } } return n; };
  for (let i = 0; i < N; i++) if (on[i] && id[i] < 0) sizes.push([flood(i, 1, sizes.length), sizes.length]);
  if (!sizes.length) return null;
  const top = Math.max(...sizes.map(s => s[0])), at = clamp(Math.round(pt[1] * H), 0, H - 1) * W + clamp(Math.round(pt[0] * W), 0, W - 1);
  const keep = new Set(sizes.filter(s => s[0] > top * .12 || s[1] === id[at]).map(s => s[1]));
  for (let i = 0; i < N; i++) if (on[i] && !keep.has(id[i])) on[i] = 0;
  id.fill(-1); const holes = []; for (let i = 0; i < N; i++) if (!on[i] && id[i] < 0) { const x0 = i, n = flood(i, 0, holes.length); holes.push(n); }
  for (let i = 0; i < N; i++) if (!on[i] && holes[id[i]] < N * .006) on[i] = 1;
  let area = 0; for (let i = 0; i < N; i++) area += on[i];
  if (area < N * .015 || area > N * .93) return null;
  const c0 = mk(W, H), x0 = c0.getContext('2d'), im = x0.createImageData(W, H);
  for (let i = 0; i < N; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = on[i] * 255; }
  x0.putImageData(im, 0, 0);
  return smooth(c0);
}
function smooth(c0) {
  const k = 720 / Math.max(c0.width, c0.height), W = Math.round(c0.width * k), H = Math.round(c0.height * k), c1 = mk(W, H), x = c1.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  const b = 5; for (let i = -b; i <= b; i += 2.5) for (let j = -b; j <= b; j += 2.5) { x.globalAlpha = 1 / 25; x.globalCompositeOperation = 'lighter'; x.drawImage(c0, i, j, W, H); }
  const im = x.getImageData(0, 0, W, H), d = im.data;
  for (let i = 3; i < d.length; i += 4) { const v = clamp((d[i] / 255 - .46) / .16, 0, 1); d[i - 1] = d[i - 2] = d[i - 3] = 255; d[i] = v * 255; }
  x.putImageData(im, 0, 0);
  return c1;
}
function lassoMask(cv, pts) {
  const k = 720 / Math.max(cv.width, cv.height), m = mk(cv.width * k, cv.height * k), c = m.getContext('2d');
  c.fillStyle = '#fff'; c.fill(poly(pts.map(([x, y]) => [x * m.width, y * m.height])));
  return smooth(m);
}
function cutWith(cv, mask) {
  const m = shrink(mask, 260), d = m.getContext('2d').getImageData(0, 0, m.width, m.height).data; let a = 1e9, b = 1e9, e = -1, f = -1;
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (d[(y * m.width + x) * 4 + 3] > 20) { a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); }
  if (e < 0) return null;
  const kx = cv.width / m.width, ky = cv.height / m.height, X = Math.max(0, (a - 1) * kx), Y = Math.max(0, (b - 1) * ky), W = Math.min(cv.width, (e + 2) * kx) - X, H = Math.min(cv.height, (f + 2) * ky) - Y;
  const k = Math.min(1, 1100 / Math.max(W, H)), o = mk(W * k, H * k), c = o.getContext('2d'); c.imageSmoothingQuality = 'high';
  c.drawImage(cv, X, Y, W, H, 0, 0, o.width, o.height); c.globalCompositeOperation = 'destination-in';
  c.drawImage(mask, X / cv.width * mask.width, Y / cv.height * mask.height, W / cv.width * mask.width, H / cv.height * mask.height, 0, 0, o.width, o.height);
  return o;
}
/* 두 선택 영역을 더하거나(add) 뺀다 */
function mix(a, b, add) {
  if (!a || a.a.length !== b.a.length) return b;
  const o = new Float32Array(a.a.length);
  for (let i = 0; i < o.length; i++) o[i] = add ? Math.max(a.a[i], b.a[i]) : Math.min(a.a[i], 1 - b.a[i]);
  return { w: a.w, h: a.h, a: o };
}
const touches = (m, x, y) => m.a[clamp(Math.round(y * m.h), 0, m.h - 1) * m.w + clamp(Math.round(x * m.w), 0, m.w - 1)] > .5;
function measure(m) {
  let n = 0, e = 0; for (let i = 0; i < m.a.length; i++) if (m.a[i] > .5) n++;
  for (let y = 0; y < m.h; y++) e += (m.a[y * m.w] > .5) + (m.a[y * m.w + m.w - 1] > .5); for (let x = 0; x < m.w; x++) e += m.a[x] > .5;
  return { area: n / m.a.length, edge: e / (2 * m.h + m.w) };
}
function near(a, b) { /* 두 영역이 맞닿아 있는가 */
  const g = Math.max(2, Math.round(a.w / 90)); let n = 0;
  for (let y = g; y < a.h - g; y += 2) for (let x = g; x < a.w - g; x += 2) { const i = y * a.w + x; if (b.a[i] > .5 && (a.a[i] > .5 || a.a[i - g] > .5 || a.a[i + g] > .5 || a.a[i - g * a.w] > .5 || a.a[i + g * a.w] > .5)) n++; }
  return n > a.w / 14;
}
/* 가운데 있는 것을 찾고, 위아래로 맞닿은 부분(윗옷과 바지, 얼굴과 몸)을 이어 붙인다 */
async function autoRaw(cv) {
  let raw = null;
  for (const pt of [[.5, .5], [.5, .66], [.5, .34]]) { const m = await maskAt(cv, pt); if (!m) return null; if (tidy(m, pt)) { raw = m; break; } }
  if (!raw) return raw;
  for (const pt of [[.5, .36], [.5, .66], [.5, .22]]) {
    if (touches(raw, ...pt)) continue;
    const m = await maskAt(cv, pt); if (!m) break; const q = measure(m); if (q.area < .4 && q.edge < .16 && near(raw, m)) raw = mix(raw, m, true);
  }
  return raw;
}
async function autoMask(cv) { const m = await autoRaw(cv); return m && tidy(m, [.5, .5]); }

/* ===== 12. 저장: JPG, PDF, 드라이브 제출 ===== */
async function ensureFonts(st) {
  const jobs = [];
  st.items.forEach(it => {
    if (it.t === 'text') (it.style === 'ransom' ? (/\d/.test(it.text) ? ['han', 'classic', 'serif', 'dohyeon', 'euljiro'] : []).concat(/\D/.test(it.text) ? ['han', 'batang', 'dohyeon', 'pen'] : []) : [it.font]).concat(it.style === 'ticket' ? ['dohyeon'] : []).forEach(f => jobs.push(document.fonts.load(fontCss(f, 40), (it.text || '') + 'NO.0123456789')));
    if (it.txt) jobs.push(document.fonts.load(fontCss(it.tf && FONTS[it.tf] ? it.tf : 'gaegu', 40), it.txt));
    if (it.kind === 'mark') jobs.push(document.fonts.load('15px "Do Hyeon"', '0123456789'));
    if (it.cap) jobs.push(document.fonts.load(fontCss('pen', 40), it.cap));
    if (it.kind === 'news') jobs.push(document.fonts.load('15px "Gowun Batang"', NEWS));
  });
  await late(Promise.allSettled(jobs), 9000).catch(() => {});
}
/* 연도와 제목 글꼴이 먼저 있어야 크기를 바르게 잰다 */
let primed = null;
const prime = () => primed || (primed = late(Promise.allSettled([...new Set(Object.values(THEMES).map(t => t.title.font)), 'han', 'serif', 'dohyeon', 'classic', 'euljiro'].map(f => document.fonts.load(fontCss(f, 40), '0123456789'))), 6000).catch(() => {}).then(() => { fontV++; }));
/* toBlob 은 브라우저가 한가해질 때까지 미뤄서 몇 초씩 걸리기도 한다. 바로 바꾸는 쪽을 쓴다 */
function jpgOf(cv) {
  const u = cv.toDataURL('image/jpeg', .92), s = atob(u.slice(u.indexOf(',') + 1)), v = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) v[i] = s.charCodeAt(i);
  return new Blob([v], { type: 'image/jpeg' });
}
async function exportJpg(st) {
  await ensureFonts(st);
  const z = SIZES[st.size]; let k = z.out;
  for (; ;) {
    const cv = mk(z.W * k, z.H * k), c = cv.getContext('2d');
    if (c) { paintBoard(c, st, k, null); const b = jpgOf(cv); cv.width = cv.height = 1; if (b && b.size > 5000) return { blob: b, w: Math.ceil(z.W * k), h: Math.ceil(z.H * k) }; }
    k *= .75; if (k < .6) throw new Error('이미지를 만들지 못했습니다');
  }
}
/* JPG 한 장을 담은 한 쪽짜리 PDF */
async function pdfOf(jpg, [pw, ph]) {
  const img = new Uint8Array(await jpg.blob.arrayBuffer()), enc = new TextEncoder(), parts = [], off = []; let len = 0;
  const put = s => { const b = typeof s === 'string' ? enc.encode(s) : s; parts.push(b); len += b.length; }, obj = s => { off.push(len); put(s); };
  const draw = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q';
  put('%PDF-1.4\n');
  obj('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
  obj('2 0 obj\n<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n');
  obj('3 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + pw + ' ' + ph + ']/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>\nendobj\n');
  obj('4 0 obj\n<</Type/XObject/Subtype/Image/Width ' + jpg.w + '/Height ' + jpg.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + img.length + '>>\nstream\n'); put(img); put('\nendstream\nendobj\n');
  obj('5 0 obj\n<</Length ' + draw.length + '>>\nstream\n' + draw + '\nendstream\nendobj\n');
  const x = len; put('xref\n0 6\n0000000000 65535 f \n' + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF');
  return new Blob(parts, { type: 'application/pdf' });
}
const inClaude = !!(window.claude && window.claude.use);
const gas = () => window.google && google.script && google.script.run ? google.script.run : null;
/* 깃허브처럼 구글 밖에서 열었을 때는 save-url 에 적힌 웹 앱 주소로 보낸다 */
const saveUrl = (() => { const m = document.querySelector('meta[name=save-url]'), u = m ? m.content.trim() : ''; return !inClaude && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u) ? u : ''; })();
const canSend = () => !!(gas() || saveUrl);
async function ask(fn, data) {
  if (gas()) return new Promise((ok, no) => { const g = google.script.run.withSuccessHandler(ok).withFailureHandler(no); data ? g[fn](data) : g[fn](); });
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 120000);
  /* 머리글을 붙이지 않아야 구글이 다른 주소에서 온 요청을 받아 준다 */
  try { return await (await fetch(saveUrl, { method: 'POST', body: JSON.stringify({ ...data, fn }), signal: stop.signal })).json(); } finally { clearTimeout(t); }
}
let dl = null; if (inClaude) window.claude.use('downloads').then(d => { dl = d; }).catch(() => {});
async function saveFile(blob, name) {
  if (inClaude) { if (!dl) return 'none'; try { await dl.save({ filename: name, data: blob }); return 'ok'; } catch (e) { return e && e.code === 'declined' ? 'no' : 'none'; } }
  const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return 'ok';
}
const b64 = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });

/* ===== 13. 이 기기에 자동 저장 (IndexedDB) ===== */
const DB = {
  open() { return this.p || (this.p = new Promise((ok, no) => { const q = indexedDB.open('class-visionboard', 1); q.onupgradeneeded = () => { q.result.createObjectStore('kv'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); })); },
  async run(mode, f) { const d = await this.open(); return new Promise((ok, no) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); },
  get(k) { return this.run('readonly', s => s.get(k)); }, set(k, v) { return this.run('readwrite', s => s.put(v, k)); }, clear() { return this.run('readwrite', s => s.clear()); }, keys() { return this.run('readonly', s => s.getAllKeys()); }, del(k) { return this.run('readwrite', s => s.delete(k)); }
};
const toBlob = (cv, type, q) => new Promise(ok => cv.toBlob(ok, type, q));
async function keepImage(id) {
  try { const m = IMG[id]; if (!m || m.sample) return; await DB.set('img:' + id, await toBlob(m.cv, 'image/jpeg', .9)); if (m.cut) await DB.set('cut:' + id, await toBlob(m.cut, 'image/png')); } catch (e) { /* 저장 공간이 없어도 편집은 계속된다 */ }
}
async function blobCanvas(b, max) {
  let src; try { src = await createImageBitmap(b, { imageOrientation: 'from-image' }); } catch (e) {
    const u = URL.createObjectURL(b); try { src = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); }
  }
  const W = src.naturalWidth || src.width, H = src.naturalHeight || src.height, k = Math.min(1, max / Math.max(W, H)), o = mk(Math.round(W * k), Math.round(H * k)), c = o.getContext('2d');
  c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, o.width, o.height); if (src.close) src.close(); return o;
}
