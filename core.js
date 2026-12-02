/* Tilawa web: shared data, cache, router, list screens */
let Q = null;          // quran.json: [{n,name,a:[...]}]
let REC = null;        // reciters.json
let FULL = null;       // full_sources.json: rid -> {id, folder_url} (fallback source)
let curReciter = +(localStorage.getItem('reciter') || 0);
const ACACHE = 'tilawa-audio-v1';
const $ = s => document.querySelector(s);
const view = $('#view');

function fname(s, a) { return String(s).padStart(3, '0') + String(a).padStart(3, '0') + '.mp3'; }
function aurl(r, s, a) { return 'https://everyayah.com/data/' + REC[r].folder + '/' + fname(s, a); }
function hasBas(s0) { return s0 !== 0 && s0 !== 8; }
function norm(t) { return t.replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }

async function boot() {
  const [q, r, f] = await Promise.all([
    fetch('data/quran.json').then(x => x.json()),
    fetch('data/reciters.json').then(x => x.json()),
    fetch('data/full_sources.json').then(x => x.json()).catch(() => ({}))
  ]);
  Q = q; REC = r; FULL = f;
  if (!REC[curReciter]) curReciter = 0;
  updateReciterBtn();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.addEventListener('hashchange', route);
  route();
}

function updateReciterBtn() { $('#reciterBtn').textContent = '🎙 ' + REC[curReciter].ar; }

/* ---------- reciter picker ---------- */
function pickReciter(cb) {
  const ov = document.createElement('div'); ov.className = 'pick';
  const box = document.createElement('div');
  box.innerHTML = '<h2 class="title">اختر القارئ</h2>';
  REC.forEach((r, i) => {
    const b = document.createElement('button'); b.className = 'prow';
    b.innerHTML = '<span class="snum">' + (i + 1) + '</span><span class="sname">' + r.ar + '<small>' + r.en + '</small></span>' + (i === curReciter ? '✓' : '');
    b.onclick = () => { curReciter = i; localStorage.setItem('reciter', i); updateReciterBtn(); ov.remove(); cb && cb(i); };
    box.appendChild(b);
  });
  ov.appendChild(box);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
}
$('#reciterBtn').onclick = () => pickReciter(i => { Player.stop(); route(); });

/* ---------- favorites ---------- */
function favs() { try { return JSON.parse(localStorage.getItem('favs') || '[]'); } catch (e) { return []; } }
function isFav(s0) { return favs().includes(s0); }
function toggleFav(s0) { let f = favs(); f = isFav(s0) ? f.filter(x => x !== s0) : f.concat(s0); localStorage.setItem('favs', JSON.stringify(f)); }

/* ---------- audio fetch with offline cache ---------- */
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

/* ---------- router ---------- */
function route() {
  const h = location.hash || '#/';
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.go === h || (h === '#/' && t.dataset.go === '#/')));
  if (h.startsWith('#/s/')) return surahView(+h.slice(4));
  if (h === '#/fav') return favView();
  if (h === '#/dl') return dlView();
  if (h === '#/video') return videoView();
  if (h === '#/card') return cardView();
  if (h === '#/about') return aboutView();
  return homeView();
}
document.querySelectorAll('.tab').forEach(t => t.onclick = () => location.hash = t.dataset.go);

/* ---------- drawer ---------- */
{
  const d = $('#drawer');
  $('#burger').onclick = () => d.classList.remove('hidden');
  d.querySelector('.dmask').onclick = () => d.classList.add('hidden');
  d.querySelectorAll('a').forEach(a => a.onclick = () => d.classList.add('hidden'));
}

/* ---------- home: surah list + search ---------- */
function surahRow(s0) {
  const b = document.createElement('button'); b.className = 'srow';
  b.innerHTML = '<span class="snum">' + (s0 + 1) + '</span><span class="sname">' + Q[s0].name.replace('سُورَةُ ', '') +
    '<small>' + Q[s0].a.length + ' آية</small></span><span class="icobtn' + (isFav(s0) ? ' fav' : '') + '">★</span>';
  b.onclick = e => {
    if (e.target.classList.contains('icobtn')) { toggleFav(s0); e.target.classList.toggle('fav', isFav(s0)); return; }
    location.hash = '#/s/' + s0;
  };
  return b;
}
function homeView() {
  view.innerHTML = '';
  const inp = document.createElement('input'); inp.className = 'search'; inp.placeholder = 'ابحث باسم سورة أو نص آية…';
  const list = document.createElement('div');
  view.append(inp, list);
  const draw = q => {
    list.innerHTML = '';
    if (!q) { Q.forEach((s, i) => list.appendChild(surahRow(i))); return; }
    const nq = norm(q);
    Q.forEach((s, i) => { if (norm(s.name).includes(nq) || String(i + 1) === q.trim()) list.appendChild(surahRow(i)); });
    let hits = 0;
    if (nq.length > 2) {
      const hr = document.createElement('h2'); hr.className = 'title'; hr.textContent = 'نتائج في نص الآيات'; list.appendChild(hr);
      outer: for (let i = 0; i < 114; i++) for (let a = 0; a < Q[i].a.length; a++) {
        if (norm(Q[i].a[a]).includes(nq)) {
          const d = document.createElement('div'); d.className = 'result';
          d.innerHTML = Q[i].a[a] + ' <span class="mark">﴿' + (a + 1) + '﴾</span><small>' + Q[i].name.replace('سُورَةُ ', '') + ' · آية ' + (a + 1) + '</small>';
          d.onclick = () => location.hash = '#/s/' + i;
          list.appendChild(d);
          if (++hits >= 20) break outer;
        }
      }
      if (!hits && !list.children.length) list.innerHTML = '<p class="muted" style="text-align:center">لا نتائج</p>';
    }
  };
  inp.oninput = () => draw(inp.value.trim());
  draw('');
}

/* ---------- favorites ---------- */
function favView() {
  view.innerHTML = '<h2 class="title">المفضلة</h2>';
  const f = favs();
  if (!f.length) { view.innerHTML += '<p class="muted" style="text-align:center">لا مفضلات بعد. اضغط ★ بجانب أي سورة.</p>'; return; }
  f.forEach(s0 => view.appendChild(surahRow(s0)));
}

/* ---------- downloads ---------- */
function dlView() {
  view.innerHTML = '<h2 class="title">التنزيلات (بدون إنترنت)</h2>';
  const d = dlList(), ks = Object.keys(d);
  if (!ks.length) { view.innerHTML += '<p class="muted" style="text-align:center">لا تنزيلات. افتح سورة واضغط «تنزيل».</p>'; return; }
  ks.forEach(k => {
    const [folder, s] = [k.slice(0, k.lastIndexOf('/')), +k.slice(k.lastIndexOf('/') + 1)];
    const ri = REC.findIndex(r => r.folder === folder), s0 = s - 1;
    const c = document.createElement('div'); c.className = 'card';
    c.innerHTML = '<b>' + Q[s0].name.replace('سُورَةُ ', '') + '</b> · ' + (REC[ri] ? REC[ri].ar : folder) +
      '<div class="muted">' + d[k].n + ' مقطعًا · ' + (d[k].size / 1048576).toFixed(1) + ' ميجا</div>';
    const row = document.createElement('div'); row.style.marginTop = '8px';
    const play = document.createElement('button'); play.className = 'btn ghost'; play.textContent = 'تشغيل';
    play.onclick = () => { curReciter = ri >= 0 ? ri : curReciter; updateReciterBtn(); location.hash = '#/s/' + s0; };
    const del = document.createElement('button'); del.className = 'btn'; del.textContent = 'حذف'; del.style.marginRight = '8px';
    del.onclick = async () => { await removeDownload(ri >= 0 ? ri : 0, s0); dlView(); toast('تم الحذف'); };
    row.append(play, del); c.appendChild(row); view.appendChild(c);
  });
}

/* ---------- about ---------- */
function aboutView() {
  view.innerHTML = '<h2 class="title">عن تِلاوة</h2>' +
    '<div class="card" style="text-align:center"><p>تطبيق تلاوة من تصميم <b>حازم عيد الفيومي</b> (حازم الزوز)</p>' +
    '<p class="muted" style="margin-top:8px">هذا التطبيق صدقة جارية على روح عمي <b>ربيع يحي الفيومي</b> وجدي <b>الحج يحي ابراهيم الفيومي</b>. نرجو الدعاء لهما بالرحمة والمغفرة.</p>' +
    '<p style="margin-top:10px"><a href="https://youtube.com/@hazem_ai" style="color:var(--g2)">يوتيوب</a> · <a href="https://www.facebook.com/share/1EJWqJAvGz/" style="color:var(--g2)">فيسبوك</a> · <a href="tel:+201129180821" dir="ltr" style="color:var(--g2)">01129180821</a></p></div>' +
    '<div class="card muted">الصوت: تسجيلات everyayah.com · النص: مشروع تنزيل (CC BY 3.0) بدون تعديل · بدون موسيقى وبدون إعلانات.<br>نسخة الويب تعمل في المتصفح ويمكن تثبيتها كتطبيق (PWA). لتثبيتها: من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية».</div>';
}

boot();
