/* Tilawa web: in-browser ayah video maker (canvas + MediaRecorder) */
const VFONTS = [
  {id: 'AmiriQuran', ar: 'أميري قرآن', file: 'amiriquran.ttf', builtin: true},
  {id: 'Cairo', ar: 'القاهرة', file: 'cairo.ttf', builtin: true},
  {id: 'Katibeh', ar: 'كاتبة', file: 'katibeh.ttf'},
  {id: 'ElMessiri', ar: 'المسيري', file: 'elmessiri.ttf'},
  {id: 'Lalezar', ar: 'لاله زار', file: 'lalezar.ttf'},
  {id: 'Markazi', ar: 'مركزي', file: 'markazi.ttf'},
  {id: 'Harmattan', ar: 'هارماتان', file: 'harmattan.ttf'}
];
const vfontsLoaded = {};
async function loadVFont(f) {
  if (f.builtin || vfontsLoaded[f.id]) return;
  const face = new FontFace(f.id, 'url(fonts/' + f.file + ')');
  await face.load(); document.fonts.add(face); vfontsLoaded[f.id] = true;
}
const VASPECTS = {'9:16': [720, 1280], '16:9': [1280, 720], '1:1': [720, 720]};
const VQ = {'720p': 1, '1080p': 1.5};

function drawFrame(g, W, H, im, txt, mark, font, fpx, color, t, fade) {
  g.fillStyle = '#0b3d2e'; g.fillRect(0, 0, W, H);
  if (im) { const s = Math.max(W / im.width, H / im.height); const dw = im.width * s, dh = im.height * s; g.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh); }
  g.fillStyle = 'rgba(6,32,24,.45)'; g.fillRect(0, 0, W, H);
  const m = Math.round(W * .05);
  g.strokeStyle = '#d4af37'; g.lineWidth = Math.max(2, W * .004); g.strokeRect(m, m, W - 2 * m, H - 2 * m);
  g.globalAlpha = fade;
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = fpx + 'px ' + font;
  const lines = wrap(g, txt, W - 2 * m - 40);
  const lh = fpx * 1.9, y0 = H / 2 - (lines.length - 1) * lh / 2;
  lines.forEach((ln, i) => g.fillText(ln, W / 2, y0 + i * lh));
  if (mark) { g.font = Math.round(fpx * .55) + 'px ' + font; g.fillStyle = '#d4af37'; g.fillText(mark, W / 2, y0 + lines.length * lh); }
  g.globalAlpha = 1;
}
function wrap(g, txt, maxw) {
  const words = txt.split(' '), lines = [];
  let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxw && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}


const V = {imgs: {}, rec: null, busy: false};
function vImg(src) {
  return V.imgs[src] || (V.imgs[src] = new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }));
}

function videoView() {
  Player.onState = null; Player.onAyah = null; Player.onTime = null;
  view.innerHTML = '<h2 class="title">صانع فيديو الآيات</h2>';
  const c = document.createElement('div'); c.className = 'card'; view.appendChild(c);

  function field(label, el) { const d = document.createElement('div'); d.className = 'field'; const l = document.createElement('label'); l.textContent = label; d.append(l, el); c.appendChild(d); return el; }
  function sel(opts, val) { const s = document.createElement('select'); opts.forEach(o => { const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; s.appendChild(op); }); if (val != null) s.value = val; return s; }

  const sSur = field('السورة', sel(Q.map((s, i) => [i, (i + 1) + ' · ' + s.name.replace('سُورَةُ ', '')]), 0));
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px';
  const sFrom = sel([], '1'), sTo = sel([], '1');
  function fillAyat() {
    const n = Q[+sSur.value].a.length; sFrom.innerHTML = ''; sTo.innerHTML = '';
    for (let a = 1; a <= n; a++) { sFrom.appendChild(new Option('من ' + a, a)); sTo.appendChild(new Option('إلى ' + a, a)); }
    sFrom.value = '1'; sTo.value = Math.min(n, 7);
  }
  fillAyat(); sSur.onchange = () => { fillAyat(); preview(); };
  const f1 = document.createElement('div'); f1.className = 'field'; f1.style.flex = '1'; f1.innerHTML = '<label>من آية</label>'; f1.appendChild(sFrom);
  const f2 = document.createElement('div'); f2.className = 'field'; f2.style.flex = '1'; f2.innerHTML = '<label>إلى آية</label>'; f2.appendChild(sTo);
  row.append(f1, f2); c.appendChild(row);
  sFrom.onchange = sTo.onchange = () => preview();

  const sRec = field('القارئ', sel(REC.map((r, i) => [i, r.ar]), curReciter));
  const sAsp = field('مقاس الفيديو', sel([['9:16', 'عمودي 9:16 (ريلز/ستوري)'], ['16:9', 'أفقي 16:9'], ['1:1', 'مربع 1:1']], '9:16'));
  const sQ = field('الجودة', sel([['720p', '720p (أسرع وأخف)'], ['1080p', '1080p (أعلى جودة)']], '720p'));
  const sFont = field('الخط', sel(VFONTS.map((f, i) => [i, f.ar]), 0));

  const row2 = document.createElement('div'); row2.style.cssText = 'display:flex;gap:8px';
  const sColor = document.createElement('input'); sColor.type = 'color'; sColor.value = '#ffffff';
  const fc = document.createElement('div'); fc.className = 'field'; fc.style.flex = '1'; fc.innerHTML = '<label>لون النص</label>'; fc.appendChild(sColor);
  const sSize = document.createElement('input'); sSize.type = 'range'; sSize.min = 40; sSize.max = 120; sSize.value = 76;
  const fs = document.createElement('div'); fs.className = 'field'; fs.style.flex = '2'; fs.innerHTML = '<label>حجم النص</label>'; fs.appendChild(sSize);
  row2.append(fc, fs); c.appendChild(row2);
  sColor.oninput = sSize.oninput = () => preview();
  sFont.onchange = () => preview();

  const bgBox = document.createElement('div'); bgBox.className = 'bgs';
  const bgf = document.createElement('div'); bgf.className = 'field'; bgf.innerHTML = '<label>الخلفية</label>'; bgf.appendChild(bgBox); c.appendChild(bgf);
  let selBg = 0;
  function fillBgs() {
    bgBox.innerHTML = '';
    const p = sAsp.value === '16:9' ? 'l' : 'p';
    for (let i = 0; i < 4; i++) {
      const im = document.createElement('img'); im.src = 'img/' + p + i + '.jpg'; im.dataset.i = i; im.loading = 'lazy';
      if (i === selBg) im.classList.add('sel');
      im.onclick = () => { selBg = i; bgBox.querySelectorAll('img').forEach(x => x.classList.remove('sel')); im.classList.add('sel'); preview(); };
      bgBox.appendChild(im);
    }
  }
  fillBgs(); sAsp.onchange = () => { fillBgs(); preview(); };

  const prev = document.createElement('canvas'); prev.id = 'vprev';
  const pf = document.createElement('div'); pf.className = 'field'; pf.innerHTML = '<label>معاينة</label>'; pf.appendChild(prev); c.appendChild(pf);

  const bGo = document.createElement('button'); bGo.className = 'btn ghost'; bGo.textContent = '⏺ تصدير الفيديو'; bGo.style.width = '100%';
  c.appendChild(bGo);
  const prog = document.createElement('div'); prog.className = 'progress hidden'; prog.innerHTML = '<i></i>'; c.appendChild(prog);
  const ptxt = document.createElement('p'); ptxt.className = 'muted'; ptxt.style.textAlign = 'center'; c.appendChild(ptxt);
  const out = document.createElement('div'); c.appendChild(out);

  function dims(low) { const [w, h] = VASPECTS[sAsp.value]; const q = low ? 1 : VQ[sQ.value]; return [Math.round(w * q), Math.round(h * q)]; }

  async function preview() {
    const [W, H] = dims();
    prev.width = Math.round(W / 2); prev.height = Math.round(H / 2);
    const g = prev.getContext('2d'); g.scale(.5, .5);
    const f = VFONTS[+sFont.value];
    try { await loadVFont(f); } catch (e) {}
    const s0 = +sSur.value, a = +sFrom.value;
    const txt = (a === 1 && hasBas(s0)) ? Q[0].a[0] : Q[s0].a[a - 1];
    let im = null;
    try { im = await vImg('img/' + (sAsp.value === '16:9' ? 'l' : 'p') + selBg + '.jpg'); } catch (e) {}
    drawFrame(g, W, H, im, txt, (a === 1 && hasBas(s0)) ? '' : '﴿' + a + '﴾', f.id, +sSize.value, sColor.value, 0, 1);
  }
  preview();

  let wl = null;
  async function runExport(lowQ) {
    if (V.busy) return;
    const s0 = +sSur.value, a1 = +sFrom.value, a2 = +sTo.value, r = +sRec.value;
    if (a2 < a1) { toast('«إلى آية» يجب أن تكون بعد «من آية»'); return; }
    V.busy = true; bGo.disabled = true; out.innerHTML = ''; prog.classList.remove('hidden');
    const bar = prog.firstElementChild;
    try {
      const f = VFONTS[+sFont.value]; await loadVFont(f);
      const [W, H] = dims(lowQ);
      const ac = Player.ac();
      const items = [];
      if (a1 === 1 && hasBas(s0)) items.push({s: 1, a: 1, txt: Q[0].a[0], mark: ''});
      for (let a = a1; a <= a2; a++) items.push({s: s0 + 1, a, txt: Q[s0].a[a - 1], mark: '﴿' + a + '﴾'});
      const bufs = [];
      for (let i = 0; i < items.length; i++) {
        ptxt.textContent = 'يجهز الصوت ' + (i + 1) + '/' + items.length;
        bar.style.width = (i / (items.length + 2) * 100) + '%';
        bufs.push(await decodeAyah(ac, r, items[i].s, items[i].a, !!items[i].bas));
      }
      const sr = bufs[0].sampleRate, total = bufs.reduce((t, b) => t + b.duration, 0);
      if (total > 420) { toast('المدة طويلة (أقصى حد 7 دقائق)'); throw new Error('too long'); }
      const mix = ac.createBuffer(1, Math.ceil(total * sr), sr);
      const starts = [];
      let off = 0;
      bufs.forEach(b => {
        starts.push(off);
        mix.getChannelData(0).set(b.getChannelData(0), Math.round(off * sr));
        off += b.duration;
      });
      // memory guard: decoded mono audio is ~176KB per second
      const estMB = total * sr * 4 / 1048576;
      if (estMB > 90) { toast('المقطع طويل على ذاكرة الموبايل (' + Math.round(estMB) + ' ميجا). قلّل عدد الآيات أو المدة'); throw new Error('low memory'); }
      const im = await vImg('img/' + (sAsp.value === '16:9' ? 'l' : 'p') + selBg + '.jpg');
      prev.width = W; prev.height = H;
      const g = prev.getContext('2d');
      const dest = ac.createMediaStreamDestination();
      const src = ac.createBufferSource(); src.buffer = mix; src.connect(dest);
      const stream = prev.captureStream(30);
      dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
      const mimes = lowQ ? ['video/webm;codecs=vp8,opus', 'video/webm'] : ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
      const mime = mimes.find(m => MediaRecorder.isTypeSupported(m)) || '';
      const rec = new MediaRecorder(stream, {mimeType: mime || undefined, videoBitsPerSecond: lowQ ? 3000000 : sQ.value === '1080p' ? 8000000 : 4000000});
      const chunks = [];
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      const done = new Promise(res => rec.onstop = res);
      // keep the screen awake during export so the recorder does not stall
      
      try { wl = await navigator.wakeLock.request('screen'); } catch (e) {}
      const t0 = ac.currentTime + 0.1;
      rec.start(250);
      src.start(t0);
      await new Promise(res => {
        function frame() {
          const t = ac.currentTime - t0;
          if (t >= total) { res(); return; }
          let i = 0; for (let j = 0; j < starts.length; j++) if (starts[j] <= t) i = j;
          const lt = t - starts[i], dur = bufs[i].duration;
          const fade = Math.min(1, lt / .3, (dur - lt) / .25 + .15);
          drawFrame(g, W, H, im, items[i].txt, items[i].mark, f.id, +sSize.value * (W / 720), sColor.value, t, Math.max(0, Math.min(1, fade)));
          bar.style.width = ((items.length + t / total * 2) / (items.length + 2) * 100) + '%';
          ptxt.textContent = 'يسجّل الفيديو… ' + Math.round(t / total * 100) + '% (بنفس طول الصوت)';
          requestAnimationFrame(frame);
        }
        frame();
      });
      src.stop(); rec.stop(); await done;
      if (wl) try { wl.release(); } catch (e) {}
      if (!chunks.length || !chunks.reduce((t, c) => t + c.size, 0)) throw new Error('empty');
      const blob = new Blob(chunks, {type: mime.split(';')[0] || 'video/webm'});
      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'tilawa-' + (s0 + 1) + '-' + a1 + '-' + a2 + '.' + ext;
      a.className = 'btn'; a.textContent = '⬇ تنزيل الفيديو (' + (blob.size / 1048576).toFixed(1) + ' ميجا ' + ext.toUpperCase() + ')'; a.style.width = '100%'; a.style.textAlign = 'center';
      const note = document.createElement('p'); note.className = 'muted'; note.style.marginTop = '8px';
      note.textContent = ext === 'mp4' ? 'صيغة MP4، تشتغل على كل الأجهزة.' : 'صيغة WebM: تشتغل على أندرويد وكروم. لو محتاج MP4 جرّب من متصفح كروم على أندرويد.';
      out.append(a, note);
      ptxt.textContent = 'تم ✔';
      bar.style.width = '100%';
    } catch (e) { V.busy = false; bGo.disabled = false; if (wl) try { wl.release(); } catch (x) {} throw e; }
    V.busy = false; bGo.disabled = false;
    setTimeout(() => prog.classList.add('hidden'), 2500);
  }

  bGo.onclick = async () => {
    if (V.busy) return;
    try { await runExport(false); }
    catch (e1) {
      const m1 = String((e1 && e1.message) || e1);
      if (['low memory', 'too long'].includes(m1) || m1.startsWith('لا يوجد') || m1.startsWith('توقيت')) {
        ptxt.textContent = 'تعذر التصدير: ' + m1;
        return;
      }
      ptxt.textContent = 'المحاولة الأولى ما تمتش، بنجرب تلقائيًا بجودة أخف وصيغة بديلة…';
      try { await runExport(true); }
      catch (e2) { ptxt.textContent = 'تعذر التصدير حتى بالجودة الأخف: ' + ((e2 && e2.message) || e2) + '. جرّب عدد آيات أقل أو أعد تحميل الصفحة.'; }
    }
  };
}
