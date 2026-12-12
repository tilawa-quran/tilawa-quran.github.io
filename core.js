/* Tilawa web: shared data, cache, router, screens — UI mirrors the Android app */
const ACACHE = 'tilawa-audio-v1';
const $ = s => document.querySelector(s);
const view = $('#view');
const ICONS = {
  back: 'M20,11H7.83l5.59,-5.59L12,4l-8,8 8,8 1.41,-1.41L7.83,13H20v-2z',
  book: 'M18,2H6c-1.1,0 -2,0.9 -2,2v16c0,1.1 0.9,2 2,2h12c1.1,0 2,-0.9 2,-2V4c0,-1.1 -0.9,-2 -2,-2zM6,4h5v8l-2.5,-1.5L6,12V4z',
  check: 'M9,16.17L4.83,12l-1.42,1.41L9,19 21,7l-1.41,-1.41z',
  chev: 'M10,6L8.59,7.41 13.17,12l-4.58,4.59L10,18l6,-6z',
  close: 'M19,6.41L17.59,5 12,10.59 6.41,5 5,6.41 10.59,12 5,17.59 6.41,19 12,13.41 17.59,19 19,17.59 13.41,12z',
  delete: 'M6,19c0,1.1 0.9,2 2,2h8c1.1,0 2,-0.9 2,-2V7H6v12zM19,4h-3.5l-1,-1h-5l-1,1H5v2h14V4z',
  download: 'M19,9h-4V3H9v6H5l7,7 7,-7zM5,18v2h14v-2H5z',
  folder: 'M10,4H4c-1.1,0 -1.99,0.9 -1.99,2L2,18c0,1.1 0.9,2 2,2h16c1.1,0 2,-0.9 2,-2V8c0,-1.1 -0.9,-2 -2,-2h-8l-2,-2z',
  heart: 'M12,21.35l-1.45,-1.32C5.4,15.36 2,12.28 2,8.5 2,5.42 4.42,3 7.5,3c1.74,0 3.41,0.81 4.5,2.09C13.09,3.81 14.76,3 16.5,3 19.58,3 22,5.42 22,8.5c0,3.78 -3.4,6.86 -8.55,11.54L12,21.35z',
  heart_o: 'M16.5,3c-1.74,0 -3.41,0.81 -4.5,2.09C10.91,3.81 9.24,3 7.5,3 4.42,3 2,5.42 2,8.5c0,3.78 3.4,6.86 8.55,11.54L12,21.35l1.45,-1.32C18.6,15.36 22,12.28 22,8.5 22,5.42 19.58,3 16.5,3zM12.1,18.55l-0.1,0.1 -0.1,-0.1C7.14,14.24 4,11.39 4,8.5 4,6.5 5.5,5 7.5,5c1.54,0 3.04,0.99 3.57,2.36h1.87C13.46,5.99 14.96,5 16.5,5c2,0 3.5,1.5 3.5,3.5 0,2.89 -3.14,5.74 -7.9,10.05z',
  history: 'M13,3c-4.97,0 -9,4.03 -9,9L1,12l3.89,3.89 0.07,0.14L9,12L6,12c0,-3.87 3.13,-7 7,-7s7,3.13 7,7 -3.13,7 -7,7c-1.93,0 -3.68,-0.79 -4.94,-2.06l-1.42,1.42C8.27,19.99 10.51,21 13,21c4.97,0 9,-4.03 9,-9s-4.03,-9 -9,-9zM12,8v5l4.28,2.54 0.72,-1.21 -3.5,-2.08L13.5,8L12,8z',
  home: 'M10,20v-6h4v6h5v-8h3L12,3 2,12h3v8z',
  info: 'M12,2C6.48,2 2,6.48 2,12s4.48,10 10,10 10,-4.48 10,-10S17.52,2 12,2zM13,17h-2v-6h2v6zM13,9h-2V7h2v2z',
  movie: 'M18,4l2,4h-3l-2,-4h-2l2,4h-3l-2,-4H8l2,4H7L5,4H4c-1.1,0 -1.99,0.9 -1.99,2L2,18c0,1.1 0.9,2 2,2h16c1.1,0 2,-0.9 2,-2V4h-2z',
  next: 'M6,18l8.5,-6L6,6v12zM16,6v12h2V6h-2z',
  pause: 'M6,19h4V5H6v14zm8,-14v14h4V5h-4z',
  person: 'M12,12c2.21,0 4,-1.79 4,-4s-1.79,-4 -4,-4 -4,1.79 -4,4 1.79,4 4,4zM12,14c-2.67,0 -8,1.34 -8,4v2h16v-2c0,-2.66 -5.33,-4 -8,-4z',
  play: 'M8,5v14l11,-7z',
  prev: 'M6,6h2v12H6zm3.5,6l8.5,6V6z',
  repeat: 'M7,7h10v3l4,-4 -4,-4v3H5v6h2V7zM17,17H7v-3l-4,4 4,4v-3h12v-6h-2v4z',
  search: 'M15.5,14h-0.79l-0.28,-0.27C15.41,12.59 16,11.11 16,9.5 16,5.91 13.09,3 9.5,3S3,5.91 3,9.5 5.91,16 9.5,16c1.61,0 3.09,-0.59 4.23,-1.57l0.27,0.28v0.79l5,4.99L20.49,19l-4.99,-5zM9.5,14C7.01,14 5,11.99 5,9.5S7.01,5 9.5,5 14,7.01 14,9.5 11.99,14 9.5,14z',
  share: 'M18,16.08c-0.76,0 -1.44,0.3 -1.96,0.77L8.91,12.7c0.05,-0.23 0.09,-0.46 0.09,-0.7s-0.04,-0.47 -0.09,-0.7l7.05,-4.11c0.54,0.5 1.25,0.81 2.04,0.81 1.66,0 3,-1.34 3,-3s-1.34,-3 -3,-3 -3,1.34 -3,3c0,0.24 0.04,0.47 0.09,0.7L8.04,9.81C7.5,9.31 6.79,9 6,9c-1.66,0 -3,1.34 -3,3s1.34,3 3,3c0.79,0 1.5,-0.31 2.04,-0.81l7.12,4.16c-0.05,0.21 -0.08,0.43 -0.08,0.65 0,1.61 1.31,2.92 2.92,2.92 1.61,0 2.92,-1.31 2.92,-2.92s-1.31,-2.92 -2.92,-2.92z',
  stop: 'M6,6h12v12H6z',
  tune: 'M3,17v2h6v-2H3zM3,5v2h10V5H3zM13,21v-2h8v-2h-8v-2h-2v6h2zM7,9v2H3v2h4v2h2V9H7zM21,13v-2H11v2h10zM15,9h2V7h4V5h-4V3h-2v6z',
  menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
};

function ic(n, s) { s = s || 24; return '<svg class="ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + (ICONS[n] || '') + '"/></svg>'; }

/* ---------- split long ayat (display only, text never changes) ---------- */
const WAQF_RE = /[\u06D6-\u06DC\u06DE\u06DF]/;
function splitAyah(text, mode) {
  const words = text.split(/\s+/).filter(Boolean);
  if (mode === 'waqf') {
    const segs = []; let cur = [];
    for (const w of words) { cur.push(w); if (WAQF_RE.test(w)) { segs.push(cur.join(' ')); cur = []; } }
    if (cur.length) segs.push(cur.join(' '));
    const out = segs.filter(x => x.trim());
    return out.length > 1 ? out : [text];
  }
  const n = mode === '3' ? 3 : mode === '2' ? 2 : 1;
  if (n === 1 || words.length < n * 3) return [text];
  const segs = []; let st = 0;
  for (let k = 1; k < n; k++) { const t = Math.round(words.length * k / n); segs.push(words.slice(st, t).join(' ')); st = t; }
  segs.push(words.slice(st).join(' '));
  return segs.filter(x => x.trim());
}
function splitMode() { return localStorage.getItem('splitMode') || 'whole'; }
const SPLIT_OPTS = [['whole', 'آية كاملة'], ['2', 'جزأين'], ['3', '٣ أجزاء'], ['waqf', 'علامات الوقف']];
function splitChips(onpick) {
  const d = document.createElement('div'); d.className = 'seg';
  SPLIT_OPTS.forEach(o => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (splitMode() === o[0] ? ' on' : '');
    b.textContent = o[1];
    b.onclick = () => { localStorage.setItem('splitMode', o[0]); d.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); b.classList.add('on'); onpick && onpick(o[0]); };
    d.appendChild(b);
  });
  return d;
}


function fname(s, a) { return String(s).padStart(3, '0') + String(a).padStart(3, '0') + '.mp3'; }
function aurl(r, s, a) { return 'https://everyayah.com/data/' + REC[r].folder + '/' + fname(s, a); }
function hasBas(s0) { return s0 !== 0 && s0 !== 8; }
function norm(t) { return t.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
function arNum(n) { return ('' + n).replace(/\d/g, d => String.fromCharCode(0x0660 + +d)); }
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
function el(tag, cls, html) { const d = document.createElement(tag); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; }

/* ---------- data ---------- */
let Q = null, REC = null, curReciter = +(localStorage.getItem('myrec') || 0);
async function boot() {
  try {
    const [q, r] = await Promise.all([fetch('data/quran.json').then(x => x.json()), fetch('data/reciters.json').then(x => x.json())]);
    Q = q; REC = r;
    if (!REC[curReciter]) curReciter = 0;
  } catch (e) { view.innerHTML = '<p class="muted" style="text-align:center;padding:40px">تعذر تحميل البيانات، تحقق من الاتصال وأعد تحميل الصفحة</p>'; return; }
  window.addEventListener('hashchange', route);
  route();
}

/* ---------- top bar ---------- */
function setBar(title, backTo) {
  $('#tbTitle').textContent = title;
  const b = $('#tbBack');
  if (backTo) { b.classList.remove('hidden'); b.onclick = () => { location.hash = backTo; }; }
  else b.classList.add('hidden');
}

/* ---------- favorites / history / last ---------- */
function favs() { try { return JSON.parse(localStorage.getItem('favs') || '[]'); } catch (e) { return []; } }
function isFav(s0) { return favs().includes(s0); }
function toggleFav(s0) { let f = favs(); f = isFav(s0) ? f.filter(x => x !== s0) : f.concat(s0); localStorage.setItem('favs', JSON.stringify(f)); }
function histList() { try { return JSON.parse(localStorage.getItem('hist') || '[]'); } catch (e) { return []; } }
function histAdd(r, s) { let h = histList().filter(x => !(x.r === r && x.s === s)); h.unshift({r, s, ts: Date.now()}); localStorage.setItem('hist', JSON.stringify(h.slice(0, 100))); }
function lastPlay() { try { return JSON.parse(localStorage.getItem('last') || 'null'); } catch (e) { return null; } }
function setLast(r, s, i) { localStorage.setItem('last', JSON.stringify({r, s, i})); histAdd(r, s); }

/* ---------- reciter avatar (initials, green circle + gold ring, like the APK) ---------- */
function initials(r) {
  const w = REC[r].ar.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  let out = '', k = 0;
  for (let x of w) { if (x.startsWith('ال') && x.length > 3) x = x.slice(2); out += (k > 0 ? ' ' : '') + x[0]; if (++k === 2) break; }
  return out;
}
function avatarEl(r, size) {
  const d = el('span', 'avatar', initials(r));
  d.style.cssText = 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.42) + 'px';
  return d;
}

/* ---------- ayah-number ornaments (same 6 shapes as the app) ---------- */
const ORN_NAMES = ['زخرفة قرآنية', 'دائرة', 'نجمة', 'وردة', 'معيّن', 'سداسي'];
function ornSel() { return Math.min(5, +(localStorage.getItem('orn') || 0)); }
function ayahMark(a) { return ' <span class="omark" style="background-image:url(img/orn' + ornSel() + '.png)"><i>' + arNum(a) + '</i></span>'; }
function ornPicker(onpick) {
  const row = el('div', 'orow');
  ORN_NAMES.forEach((nm, i) => {
    const c = el('button', 'ocell' + (i === ornSel() ? ' on' : ''));
    c.innerHTML = '<span class="omark osam" style="background-image:url(img/orn' + i + '.png)"><i>٧</i></span><span class="olab">' + nm + '</span>';
    c.onclick = () => { localStorage.setItem('orn', i); row.querySelectorAll('.ocell').forEach((x, j) => x.classList.toggle('on', j === i)); onpick && onpick(); };
    row.appendChild(c);
  });
  return row;
}

/* ---------- shared row builders ---------- */
function simpleRow(title, sub, icn, onclick, icCls) {
  const b = el('button', 'row');
  b.innerHTML = '<span class="rx"><span class="rt">' + title + '</span>' + (sub ? '<span class="rs" style="display:block">' + sub + '</span>' : '') + '</span>' + (icn ? '<span class="ibtn ' + (icCls || 'acc') + '">' + ic(icn, 22) + '</span>' : '');
  b.onclick = onclick;
  return b;
}
function surahRow(s0, r) {
  const b = el('button', 'row');
  b.innerHTML = '<span class="numbox">' + arNum(s0 + 1) + '</span><span class="rx"><span class="rt">' + Q[s0].name.replace('سُورَةُ ', '') + '</span>' +
    '<span class="rs" style="display:block">' + (window.EN ? EN[s0] : '') + ' • ' + arNum(Q[s0].a.length) + ' آية</span></span>' +
    '<span class="ibtn dl" data-dl>' + ic('download', 22) + '</span>' +
    '<span class="ibtn fv" data-fv>' + ic(isFav(s0) ? 'heart' : 'heart_o', 22) + '</span>';
  const fv = b.querySelector('[data-fv]');
  function drawFav() { fv.innerHTML = ic(isFav(s0) ? 'heart' : 'heart_o', 22); fv.classList.toggle('red', isFav(s0)); fv.classList.toggle('ibtn', true); }
  drawFav();
  b.onclick = e => {
    if (e.target.closest('[data-fv]')) { toggleFav(s0); drawFav(); return; }
    if (e.target.closest('[data-dl]')) { dlRow(r != null ? r : curReciter, s0, b.querySelector('[data-dl]')); return; }
    openPlayer(r != null ? r : curReciter, s0);
  };
  return b;
}
async function dlRow(r, s0, btnEl) {
  const key = dlKey(r, s0);
  if (dlList()[key]) { await removeDownload(r, s0); toast('تم حذف التنزيل'); btnEl.innerHTML = ic('download', 22); btnEl.className = 'ibtn dl'; return; }
  btnEl.innerHTML = ic('stop', 20); 
  try {
    await downloadSurah(r, s0, () => {});
    btnEl.innerHTML = ic('check', 22); btnEl.className = 'ibtn ok';
    toast('تم التنزيل للسماع بدون إنترنت');
  } catch (e) { btnEl.innerHTML = ic('download', 22); btnEl.className = 'ibtn dl'; toast('تعذر التنزيل، تحقق من الاتصال'); }
}
function openPlayer(r, s0, i) { curReciter = r; localStorage.setItem('myrec', r); location.hash = '#/s/' + s0 + (i ? '/' + i : ''); }

async function fetchAudio(url) {
  try {
    const c = await caches.open(ACACHE);
    const hit = await c.match(url);
    if (hit) return await hit.arrayBuffer();
  } catch (e) {}
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('audio ' + resp.status);
  const buf = await resp.arrayBuffer();
  try { const c = await caches.open(ACACHE); c.put(url, new Response(buf.slice(0), {headers: {'Content-Type': 'audio/mpeg'}})); } catch (e) {}
  return buf;
}

/* retry with backoff */
async function fetchRetry(url, tries, cacheIt) {
  let err;
  for (let i = 0; i < (tries || 3); i++) {
    try { return cacheIt === false ? await (await fetch(url)).arrayBuffer().then(b => { if (!b.byteLength) throw 0; return b; }) : await fetchAudio(url); }
    catch (e) { err = e; await new Promise(r => setTimeout(r, 400 * (i + 1))); }
  }
  throw err;
}

/* ---------- fallback source: mp3quran full-surah CDN + per-ayah timing ---------- */
const BR1 = [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0], SR1 = [44100,48000,32000,0], BR2 = [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160,0], SR2 = [22050,24000,16000,0];
function mp3hdr(b, i) {
  if (i < 0 || i + 4 > b.length || b[i] !== 0xFF || (b[i+1] & 0xE0) !== 0xE0) return null;
  const ver = (b[i+1] >> 3) & 3, layer = (b[i+1] >> 1) & 3; if (layer !== 1) return null;
  const bri = (b[i+2] >> 4) & 15, sri = (b[i+2] >> 2) & 3, pad = (b[i+2] >> 1) & 1;
  if (!bri || bri === 15 || sri === 3) return null;
  let br, sr, len;
  if (ver === 3) { br = BR1[bri]; sr = SR1[sri]; len = Math.floor(144000 * br / sr) + pad; }
  else { br = BR2[bri]; sr = SR2[sri]; len = Math.floor(72000 * br / sr) + pad; }
  if (!br || !sr || len < 24) return null;
  return [br, sr, len];
}
function mp3sync(b, from) { for (let i = Math.max(0, from); i < b.length - 4; i++) { const h = mp3hdr(b, i); if (h && mp3hdr(b, i + h[2])) return i; } return -1; }

async function fullTiming(rid, sur) {
  const e = FULL[rid]; if (!e) throw new Error('no fallback');
  const u = 'https://www.mp3quran.net/api/v3/ayat_timing?surah=' + sur + '&read=' + e.id;
  let body;
  try { const c = await caches.open(ACACHE); const hit = await c.match(u); if (hit) body = await hit.json(); } catch (x) {}
  if (!body) {
    const resp = await fetch(u); if (!resp.ok) throw new Error('timing ' + resp.status);
    body = await resp.json();
    try { const c = await caches.open(ACACHE); c.put(u, new Response(JSON.stringify(body))); } catch (x) {}
  }
  const t = {start: [], end: [], introEnd: 0};
  for (const o of body) { if (o.ayah === 0) { t.introEnd = o.end_time; continue; } t.start[o.ayah - 1] = o.start_time; t.end[o.ayah - 1] = o.end_time; }
  return t;
}

/* decode one ayah: everyayah with retries, then mp3quran span as fallback. Returns AudioBuffer. */
let lastSource = 'everyayah';
async function decodeAyah(ac, r, sur, ayah, isBas) {
  try {
    const ab = await fetchRetry(aurl(r, isBas ? 1 : sur, isBas ? 1 : ayah), 3);
    lastSource = 'everyayah';
    return await ac.decodeAudioData(ab.slice(0));
  } catch (e) {}
  const e = FULL[REC[r].id];
  if (!e) throw new Error('لا يوجد مصدر بديل لهذا القارئ');
  const t = await fullTiming(REC[r].id, sur);
  let sMs, eMs;
  if (isBas) { sMs = 0; eMs = t.introEnd > 0 ? t.introEnd : t.start[0]; }
  else { sMs = t.start[ayah - 1]; eMs = t.end[ayah - 1]; }
  if (sMs == null || eMs == null || eMs <= sMs) throw new Error('توقيت غير متاح');
  const url = e.folder_url + String(sur).padStart(3, '0') + '.mp3';
  const head = await fetch(url, {method: 'HEAD'});
  const size = +head.headers.get('content-length');
  if (!size) throw new Error('حجم غير معروف');
  const first = new Uint8Array(await (await fetch(url, {headers: {Range: 'bytes=0-65535'}})).arrayBuffer());
  const h0 = mp3hdr(first, mp3sync(first, 0));
  if (!h0) throw new Error('صيغة صوت غير مدعومة');
  const kbps = h0[0]; // == bits per ms
  const from = Math.max(0, Math.floor(sMs * kbps / 8) - 65536);
  const to = Math.min(size - 1, Math.ceil(eMs * kbps / 8) + 65536);
  const span = new Uint8Array(await (await fetch(url, {headers: {Range: 'bytes=' + from + '-' + to}})).arrayBuffer());
  const so = mp3sync(span, 0);
  if (so < 0) throw new Error('تعذر ضبط الصوت');
  const actualStartMs = (from + so) * 8 / kbps;
  const full = await ac.decodeAudioData(span.slice(so).buffer);
  const sr = full.sampleRate;
  const a = Math.max(0, Math.round((sMs - actualStartMs) / 1000 * sr));
  const b = Math.min(full.length, Math.round((eMs - actualStartMs) / 1000 * sr));
  if (b - a < sr * 0.1) return full;
  const out = ac.createBuffer(full.numberOfChannels, b - a, sr);
  for (let ch = 0; ch < full.numberOfChannels; ch++) out.getChannelData(ch).set(full.getChannelData(ch).subarray(a, b));
  lastSource = 'mp3quran';
  return out;
}

/* ---------- download manager ---------- */
function dlKey(r, s0) { return REC[r].folder + '/' + (s0 + 1); }
function dlList() { try { return JSON.parse(localStorage.getItem('dl') || '{}'); } catch (e) { return {}; } }
function dlSave(d) { localStorage.setItem('dl', JSON.stringify(d)); }
async function downloadSurah(r, s0, onProg) {
  const n = Q[s0].a.length, urls = [];
  if (hasBas(s0)) urls.push(aurl(r, 1, 1));
  for (let a = 1; a <= n; a++) urls.push(aurl(r, s0 + 1, a));
  const c = await caches.open(ACACHE);
  let done = 0, size = 0;
  for (const u of urls) {
    if (!(await c.match(u))) {
      const resp = await fetch(u);
      if (!resp.ok) throw new Error('فشل تنزيل مقطع');
      const buf = await resp.arrayBuffer();
      size += buf.byteLength;
      await c.put(u, new Response(buf, {headers: {'Content-Type': 'audio/mpeg'}}));
    }
    done++; onProg && onProg(done, urls.length);
  }
  const d = dlList(); d[dlKey(r, s0)] = {n: urls.length, size, t: Date.now()}; dlSave(d);
}
async function removeDownload(r, s0) {
  const n = Q[s0].a.length, c = await caches.open(ACACHE);
  if (hasBas(s0)) await c.delete(aurl(r, 1, 1));
  for (let a = 1; a <= n; a++) await c.delete(aurl(r, s0 + 1, a));
  const d = dlList(); delete d[dlKey(r, s0)]; dlSave(d);
}

const EN = ("Al-Fatihah,Al-Baqarah,Aal-Imran,An-Nisa,Al-Ma'idah,Al-An'am,Al-A'raf,Al-Anfal,At-Tawbah,Yunus,Hud,Yusuf,Ar-Ra'd,Ibrahim,Al-Hijr,An-Nahl,Al-Isra,Al-Kahf,Maryam,Ta-Ha,Al-Anbiya,Al-Hajj,Al-Mu'minun,An-Nur,Al-Furqan,Ash-Shu'ara,An-Naml,Al-Qasas,Al-Ankabut,Ar-Rum,Luqman,As-Sajdah,Al-Ahzab,Saba,Fatir,Ya-Sin,As-Saffat,Sad,Az-Zumar,Ghafir,Fussilat,Ash-Shura,Az-Zukhruf,Ad-Dukhan,Al-Jathiyah,Al-Ahqaf,Muhammad,Al-Fath,Al-Hujurat,Qaf,Adh-Dhariyat,At-Tur,An-Najm,Al-Qamar,Ar-Rahman,Al-Waqi'ah,Al-Hadid,Al-Mujadila,Al-Hashr,Al-Mumtahanah,As-Saff,Al-Jumu'ah,Al-Munafiqun,At-Taghabun,At-Talaq,At-Tahrim,Al-Mulk,Al-Qalam,Al-Haqqah,Al-Ma'arij,Nuh,Al-Jinn,Al-Muzzammil,Al-Muddaththir,Al-Qiyamah,Al-Insan,Al-Mursalat,An-Naba,An-Nazi'at,Abasa,At-Takwir,Al-Infitar,Al-Mutaffifin,Al-Inshiqaq,Al-Buruj,Al-Tariq,Al-A'la,Al-Ghashiyah,Al-Fajr,Al-Balad,Ash-Shams,Al-Layl,Ad-Duha,Ash-Sharh,At-Tin,Al-Alaq,Al-Qadr,Al-Bayyinah,Az-Zalzalah,Al-Adiyat,Al-Qari'ah,At-Takathur,Al-Asr,Al-Humazah,Al-Fil,Quraysh,Al-Ma'un,Al-Kawthar,Al-Kafirun,An-Nasr,Al-Masad,Al-Ikhlas,Al-Falaq,An-Nas").split(",");

/* ---------- router ---------- */
function route() {
  try { history.replaceState({ tl: 1 }, '', location.href); } catch (e) {}
  const h = location.hash || '#/';
  Player.onState = Player.onAyah = Player.onTime = null;
  document.querySelectorAll('#topbar .tact').forEach(x => x.remove());
  if (h.startsWith('#/s/')) { const p = h.slice(4).split('/'); return surahView(+p[0], p[1] != null ? +p[1] : 0); }
  if (h === '#/quran') return quranView();
  if (h === '#/reciters') return recitersView(false);
  if (h === '#/pick') return recitersView(true);
  if (h.startsWith('#/r/')) return reciterView(+h.slice(4));
  if (h === '#/fav') return favView();
  if (h === '#/lib') return libView();
  if (h === '#/video') return videoView();
  if (h === '#/settings') return settingsView();
  if (h === '#/about') return aboutView();
  return homeView();
}

/* ---------- drawer ---------- */
{
  const d = $('#drawer');
  $('#burger').innerHTML = ic('menu', 26);
  $('#tbBack').innerHTML = ic('back', 24);
  $('#burger').onclick = () => d.classList.remove('hidden');
  d.querySelector('.dmask').onclick = () => d.classList.add('hidden');
  d.querySelectorAll('a').forEach(a => {
    if (a.dataset.ic) a.innerHTML = ic(a.dataset.ic, 22) + '<span>' + a.textContent + '</span>';
    a.onclick = () => d.classList.add('hidden');
  });
}

/* ---------- android back button: stay inside the app ---------- */
{
  const dr = $('#drawer');
  let lastBack = 0;
  try { history.replaceState({ tl: 1 }, '', location.href); } catch (e) {}
  try { history.pushState({ tl: 1 }, '', location.href); } catch (e) {}
  window.addEventListener('popstate', e => {
    if (!dr.classList.contains('hidden')) {
      dr.classList.add('hidden');
      try { history.pushState({ tl: 1 }, '', location.href); } catch (err) {}
      return;
    }
    if (e.state && e.state.tl) return;
    const now = Date.now();
    if (now - lastBack < 2000) { try { history.back(); } catch (err) {} return; }
    lastBack = now;
    try { history.pushState({ tl: 1 }, '', location.href); } catch (err) {}
    toast('اضغط رجوع مرة أخرى للخروج من التطبيق');
  });
}

/* ---------- home (APK home screen) ---------- */
function homeView() {
  setBar('تِلاوة');
  view.innerHTML = '';
  const head = el('div', 'hhead');
  head.innerHTML = '<img src="img/logo.png" alt=""><div><div class="gr">السلام عليكم</div><div class="nm">تِلاوة | TILAWA</div></div>';
  view.appendChild(head);
  const pad = el('div', 'pad'); view.appendChild(pad);

  const lp = lastPlay();
  const hero = el('div', 'hero');
  if (lp && Q[lp.s] && REC[lp.r]) {
    hero.innerHTML = '<div class="hl">تابع الاستماع</div><div class="ht">' + Q[lp.s].name + '</div><div class="hs">' + REC[lp.r].ar + '</div>';
    const b = el('button', 'btn b-gold', '<span>استكمال</span>');
    b.onclick = () => openPlayer(lp.r, lp.s, lp.i || 0);
    hero.appendChild(b);
  } else {
    hero.innerHTML = '<div class="hl">ابدأ الآن</div><div class="ht">اختر سورة واستمع</div>';
    const b = el('button', 'btn b-gold', '<span>القرآن الكريم</span>');
    b.onclick = () => { location.hash = '#/quran'; };
    hero.appendChild(b);
  }
  pad.appendChild(hero);

  const tiles = el('div', 'tiles');
  [['book', 'القرآن الكريم', '#/quran'], ['person', 'القراء', '#/reciters'], ['movie', 'صانع الفيديو', '#/video'], ['heart', 'المفضلة', '#/fav']].forEach(t => {
    const b = el('button', 'tile', ic(t[0], 28) + '<span>' + t[1] + '</span>');
    b.onclick = () => { location.hash = t[2]; };
    tiles.appendChild(b);
  });
  pad.appendChild(tiles);

  pad.appendChild(el('div', 'sec', '<b style="font-family:Cairo;font-size:18px;color:var(--txt)">القراء</b>'));
  const hs = el('div', 'hs');
  REC.forEach((r, i) => {
    const c = el('button', 'rcard');
    c.appendChild(avatarEl(i, 52));
    c.appendChild(el('span', 'rn', r.ar));
    c.onclick = () => { location.hash = '#/r/' + i; };
    hs.appendChild(c);
  });
  const all = el('button', 'rcard gold', '<span class="avatar" style="width:52px;height:52px;background:var(--muted);box-shadow:none;color:var(--pri)">' + ic('chev', 26) + '</span><span class="rn">كل القراء (' + arNum(REC.length) + ')</span>');
  all.onclick = () => { location.hash = '#/reciters'; };
  hs.appendChild(all);
  pad.appendChild(hs);

  const hist = histList().slice(0, 4);
  if (hist.length) {
    pad.appendChild(el('div', 'sec', '<b style="font-family:Cairo;font-size:18px;color:var(--txt)">آخر ما استمعت إليه</b>'));
    hist.forEach(x => {
      if (!Q[x.s] || !REC[x.r]) return;
      pad.appendChild(simpleRow(Q[x.s].name.replace('سُورَةُ ', ''), REC[x.r].ar, 'play', () => openPlayer(x.r, x.s, 0)));
    });
  }
}

/* ---------- quran tab (surah list) ---------- */
function quranView() {
  setBar('القرآن الكريم');
  view.innerHTML = '';
  const pad = el('div', 'pad'); view.appendChild(pad);
  const chip = el('button', 'btn b-pri block', '<span>القارئ: ' + REC[curReciter].ar + '</span>');
  chip.style.minHeight = '44px'; chip.style.marginBottom = '10px';
  chip.onclick = () => { location.hash = '#/pick'; };
  pad.appendChild(chip);
  const inp = el('input', 'search'); inp.placeholder = 'ابحث باسم السورة أو رقمها';
  pad.appendChild(inp);
  const list = el('div'); pad.appendChild(list);
  const draw = q => {
    list.innerHTML = '';
    const nq = norm(q);
    Q.forEach((s, i) => {
      if (!q || norm(s.name).includes(nq) || EN[i].toLowerCase().includes(q.toLowerCase()) || ('' + (i + 1)) === q || arNum(i + 1) === q) list.appendChild(surahRow(i));
    });
    if (!list.children.length) list.innerHTML = '<p class="muted" style="text-align:center;padding:24px">لا نتائج</p>';
  };
  inp.oninput = () => draw(inp.value.trim());
  draw('');
}

/* ---------- reciters ---------- */
function rGroup(i) { const y = REC[i].by || 0; return y === 0 ? 4 : y < 1950 ? 0 : y < 1970 ? 1 : y < 1980 ? 2 : 3; }
const RG_NAMES = ['وُلدوا قبل 1950', 'مواليد 1950 إلى 1969', 'مواليد 1970 إلى 1979', 'مواليد 1980 فما بعد (الشباب)', 'سنة الميلاد غير مؤكدة'];
function recitersView(pick) {
  setBar(pick ? 'اختر القارئ' : 'القراء', pick ? '#/quran' : '#/');
  view.innerHTML = '';
  const pad = el('div', 'pad'); view.appendChild(pad);
  const inp = el('input', 'search'); inp.placeholder = 'ابحث عن قارئ (' + arNum(REC.length) + ')';
  pad.appendChild(inp);
  const list = el('div'); pad.appendChild(list);
  const draw = q => {
    list.innerHTML = '';
    const nq = norm(q);
    let lastG = -1;
    REC.map((r, i) => i).filter(i => !q || norm(REC[i].ar).includes(nq) || (REC[i].en || '').toLowerCase().includes(q.toLowerCase())).sort((a, b) => a - b).forEach(i => {
      const g = rGroup(i);
      if (g !== lastG && !q) { lastG = g; list.appendChild(el('div', 'rghdr', RG_NAMES[g])); }
      const b = el('button', 'row');
      b.appendChild(avatarEl(i, 46));
      const x = el('span', 'rx'); x.style.padding = '0 12px';
      x.innerHTML = '<span class="rt">' + REC[i].ar + '</span><span class="rs" style="display:block">' + (REC[i].en || '') + '</span>';
      b.appendChild(x);
      b.appendChild(el('span', 'ibtn ' + (i === curReciter ? 'gold' : ''), ic(i === curReciter ? 'check' : 'chev', 22)));
      b.onclick = () => {
        if (pick) { curReciter = i; localStorage.setItem('myrec', i); location.hash = '#/quran'; toast('القارئ الافتراضي: ' + REC[i].ar); }
        else location.hash = '#/r/' + i;
      };
      list.appendChild(b);
    });
    if (!list.children.length) list.innerHTML = '<p class="muted" style="text-align:center;padding:24px">لا نتائج</p>';
  };
  inp.oninput = () => draw(inp.value.trim());
  draw('');
}
function reciterView(r) {
  if (!REC[r]) { location.hash = '#/reciters'; return; }
  setBar(REC[r].ar, '#/reciters');
  view.innerHTML = '';
  const pad = el('div', 'pad'); view.appendChild(pad);
  const hc = el('div', 'hero');
  hc.style.display = 'flex'; hc.style.alignItems = 'center'; hc.style.gap = '14px'; hc.style.borderRadius = '20px';
  hc.appendChild(avatarEl(r, 64));
  const x = el('div');
  x.innerHTML = '<div class="ht" style="font-size:17px">' + REC[r].ar + '</div><div class="hs">' + (REC[r].en || '') + '</div>';
  hc.appendChild(x); pad.appendChild(hc);
  const mine = el('button', 'btn block ' + (r === curReciter ? '' : 'b-gold'), '<span>' + (r === curReciter ? 'قارئي المفضل ✓' : 'اجعله قارئي المفضل') + '</span>');
  mine.style.minHeight = '44px'; mine.style.marginBottom = '8px';
  mine.onclick = () => { curReciter = r; localStorage.setItem('myrec', r); toast('تم'); reciterView(r); };
  pad.appendChild(mine);
  Q.forEach((s, i) => pad.appendChild(surahRow(i, r)));
}

/* ---------- favorites ---------- */
function favView() {
  setBar('المفضلة', '#/');
  view.innerHTML = '';
  const pad = el('div', 'pad'); view.appendChild(pad);
  const f = favs();
  if (!f.length) { pad.innerHTML = '<p class="muted" style="text-align:center;padding:40px 20px">لا توجد مفضلات بعد. اضغط على القلب بجوار أي سورة.</p>'; return; }
  f.forEach(s0 => pad.appendChild(simpleRow(Q[s0].name.replace('سُورَةُ ', ''), null, 'play', () => openPlayer(curReciter, s0, 0))));
}

/* ---------- library (downloads + history) ---------- */
let libTab = +(sessionStorage.getItem('libTab') || 0);
function libView() {
  setBar('مكتبتي');
  view.innerHTML = '';
  const pad = el('div', 'pad'); view.appendChild(pad);
  const seg = el('div', 'seg');
  ['التنزيلات', 'السجل'].forEach((nm, i) => {
    const c = el('button', 'chip' + (i === libTab ? ' on' : ''), nm);
    c.onclick = () => { libTab = i; sessionStorage.setItem('libTab', i); libView(); };
    seg.appendChild(c);
  });
  pad.appendChild(seg);
  if (libTab === 0) {
    const d = dlList(), ks = Object.keys(d);
    if (!ks.length) { pad.appendChild(el('p', 'muted', 'لا توجد سور منزّلة. نزّل سورة من صفحة القرآن لتستمع بدون إنترنت.')).style.cssText = 'text-align:center;padding:40px 20px'; return; }
    ks.forEach(k => {
      const folder = k.slice(0, k.lastIndexOf('/')), s0 = +k.slice(k.lastIndexOf('/') + 1) - 1;
      const ri = REC.findIndex(r => r.folder === folder);
      const b = simpleRow(Q[s0].name.replace('سُورَةُ ', ''), (REC[ri] ? REC[ri].ar : folder) + ' • ' + (d[k].size / 1048576).toFixed(1) + ' ميجا', 'play', () => openPlayer(ri >= 0 ? ri : curReciter, s0, 0));
      const del = el('span', 'ibtn red', ic('delete', 22));
      del.onclick = async e => { e.stopPropagation(); await removeDownload(ri >= 0 ? ri : 0, s0); toast('تم الحذف'); libView(); };
      b.appendChild(del);
      pad.appendChild(b);
    });
  } else {
    const h = histList();
    if (!h.length) { const p = el('p', 'muted', 'السجل فارغ.'); p.style.cssText = 'text-align:center;padding:40px 20px'; pad.appendChild(p); return; }
    const clr = el('button', 'btn block', '<span>مسح السجل</span>'); clr.style.minHeight = '42px'; clr.style.marginBottom = '10px';
    clr.onclick = () => { localStorage.removeItem('hist'); libView(); };
    pad.appendChild(clr);
    h.forEach(x => {
      if (!Q[x.s] || !REC[x.r]) return;
      const dt = new Date(x.ts);
      pad.appendChild(simpleRow(Q[x.s].name.replace('سُورَةُ ', ''), REC[x.r].ar + ' • ' + String(dt.getDate()).padStart(2, '0') + '-' + String(dt.getMonth() + 1).padStart(2, '0') + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0'), 'play', () => openPlayer(x.r, x.s, 0)));
    });
  }
}

/* ---------- settings ---------- */
function settingsView() {
  setBar('الإعدادات');
  view.innerHTML = '';
  const pad = el('div', 'pad'); view.appendChild(pad);

  pad.appendChild(el('div', 'sec', 'شكل رقم الآية'));
  pad.appendChild(ornPicker(() => {}));

  pad.appendChild(el('div', 'sec', 'حجم الآيات في المشغل'));
  const sizes = [['22', 'صغير'], ['27', 'متوسط'], ['32', 'كبير']];
  const cur = localStorage.getItem('qsize') || '27';
  const seg = el('div', 'seg');
  sizes.forEach(s => {
    const c = el('button', 'chip' + (s[0] === cur ? ' on' : ''), s[1]);
    c.onclick = () => { localStorage.setItem('qsize', s[0]); document.documentElement.style.setProperty('--qsize', s[0] + 'px'); settingsView(); };
    seg.appendChild(c);
  });
  pad.appendChild(seg);

  pad.appendChild(el('div', 'sec', 'تقسيم الآيات الطويلة (في القارئ والفيديو)'));
  const seg2 = el('div', 'seg');
  SPLIT_OPTS.forEach(o => {
    const c = el('button', 'chip' + (o[0] === splitMode() ? ' on' : ''), o[1]);
    c.onclick = () => { localStorage.setItem('splitMode', o[0]); settingsView(); };
    seg2.appendChild(c);
  });
  pad.appendChild(seg2);

  pad.appendChild(el('div', 'sec', 'القارئ الافتراضي'));
  pad.appendChild(simpleRow(REC[curReciter].ar, null, 'chev', () => { location.hash = '#/pick'; }));

  pad.appendChild(el('div', 'sec', 'المزيد'));
  pad.appendChild(simpleRow('عن التطبيق', null, 'info', () => { location.hash = '#/about'; }));
  const apk = el('a', 'btn b-pri block', '<span>تحميل تطبيق أندرويد (APK)</span>');
  apk.href = 'https://github.com/tilawa-quran/tilawa-quran.github.io/releases/latest/download/tilawa-v34.apk';
  apk.style.marginTop = '8px';
  pad.appendChild(apk);
}

/* ---------- about (APK about screen) ---------- */
function aboutView() {
  setBar('حول التطبيق', '#/');
  view.innerHTML = '';
  const pad = el('div', 'pad aboutc'); view.appendChild(pad);
  pad.innerHTML =
    '<img class="aph" src="img/about.jpg" alt="حازم عيد">' +
    '<div class="dlab">المصمم</div><div class="dname">حازم عيد</div>' +
    '<a class="btn b-pri block" href="tel:+201129180821"><span>اتصال 01129180821</span></a>' +
    '<a class="btn block" href="https://wa.me/201129180821"><span>WhatsApp</span></a>' +
    '<a class="btn b-pri block" href="https://youtube.com/@hazem_ai"><span>YouTube</span></a>' +
    '<a class="btn b-pri block" href="https://www.facebook.com/share/1EJWqJAvGz/"><span>Facebook</span></a>' +
    '<div class="sec gold" style="font-family:Cairo;font-size:18px;text-align:center">صدقة جارية</div>' +
    '<img class="sadaqaimg" src="img/sadaqa.jpg" alt="">' +
    '<div class="sadaqat">على روح عمي ربيع يحي الفيومي وجدي الحج يحي ابراهيم الفيومي</div>' +
    '<div class="sadaqad">نرجو الدعاء لهما بالرحمة والمغفرة</div>' +
    '<div class="muted">نسخة الويب — تعمل في المتصفح ويمكن تثبيتها كتطبيق من قائمة المتصفح «إضافة إلى الشاشة الرئيسية»</div>';
}

{ const qs = localStorage.getItem('qsize'); if (qs) document.documentElement.style.setProperty('--qsize', qs + 'px'); }
boot();
