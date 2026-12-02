/* Tilawa web: in-browser ayah video maker (canvas + MediaRecorder) — mirrors the Android app's video maker */
const VFONTS = [
  {id: 'AmiriQuran', ar: 'أميري قرآن', file: 'amiriquran.ttf', builtin: true},
  {id: 'Amiri', ar: 'أميري', file: 'amiri.ttf'},
  {id: 'Scheherazade', ar: 'شهرزاد', file: 'scheherazade.ttf'},
  {id: 'NotoNaskh', ar: 'نوتو نسخ', file: 'notonaskh.ttf'},
  {id: 'Lateef', ar: 'لطيف', file: 'lateef.ttf'},
  {id: 'ArefRuqaa', ar: 'رقعة', file: 'arefruqaa.ttf'},
  {id: 'ReemKufi', ar: 'ريم كوفي', file: 'reemkufi.ttf'},
  {id: 'Katibeh', ar: 'كاتبة', file: 'katibeh.ttf'},
  {id: 'ElMessiri', ar: 'المسيري', file: 'elmessiri.ttf'},
  {id: 'Harmattan', ar: 'هارماتان', file: 'harmattan.ttf'},
  {id: 'Markazi', ar: 'مركزي', file: 'markazi.ttf'},
  {id: 'Mirza', ar: 'ميرزا', file: 'mirza.ttf'},
  {id: 'ScheherazadeNew', ar: 'شهرزاد الجديد', file: 'scheherazadenew.ttf'},
  {id: 'Lemonada', ar: 'ليمونادة', file: 'lemonada.ttf'},
  {id: 'Kufam', ar: 'كوفام', file: 'kufam.ttf'},
  {id: 'NotoKufi', ar: 'نوتو كوفي', file: 'notokufi.ttf'},
  {id: 'IBMPlex', ar: 'آي بي إم بلكس', file: 'ibmplex.ttf'},
  {id: 'Rakkas', ar: 'ركاز', file: 'rakkas.ttf'},
  {id: 'Lalezar', ar: 'لاله زار', file: 'lalezar.ttf'},
  {id: 'Jomhuria', ar: 'جمهورية', file: 'jomhuria.ttf'},
  {id: 'Vibes', ar: 'فايبس', file: 'vibes.ttf'},
  {id: 'Marhey', ar: 'مرحي', file: 'marhey.ttf'},
  {id: 'Changa', ar: 'تشانجا', file: 'changa.ttf'},
  {id: 'Cairo', ar: 'القاهرة', file: 'cairo.ttf', builtin: true},
  {id: 'Tajawal', ar: 'تجوّل', file: 'tajawal.ttf'},
  {id: 'TajawalBold', ar: 'تجوّل عريض', file: 'tajawal_bold.ttf'},
  {id: 'Inter', ar: 'إنتر (حروف لاتينية)', file: 'inter.ttf'}
];
const vfontsLoaded = {};
async function loadVFont(f) {
  if (f.builtin || vfontsLoaded[f.id]) return;
  const face = new FontFace(f.id, 'url(fonts/' + f.file + ')');
  await face.load(); document.fonts.add(face); vfontsLoaded[f.id] = true;
}
const VASPECTS = {'9:16': [720, 1280], '16:9': [1280, 720], '1:1': [720, 720]};
const VQ = {'720p': 1, '1080p': 1.5};
/* same background library as the app: b = portrait (30), w = landscape (34), q = square (30) */
const VBG = {'9:16': ['b', 30], '16:9': ['w', 34], '1:1': ['q', 30]};
const VCOLORS = ['#FFFFFF', '#F5EBD0', '#E2C070', '#FFB74D', '#FF8A3D', '#FFE14D', '#BFF0D8', '#7EE2A8', '#2EC4B6', '#8FD3FF', '#B388FF', '#FFB3C7', '#FF5252', '#111111', '#073F32', '#0B1F3A'];

/* bg: Image or <video>. motion: 0 none 1 zoom-in 2 zoom-out 3 pan-h 4 pan-v (images only). mt: 0..1 progress. pos: 0 top 1 center 2 bottom */
function drawFrame(g, W, H, bg, txt, mark, font, fpx, color, pos, motion, mt, fade, ornIm, txy) {
  g.fillStyle = '#0b3d2e'; g.fillRect(0, 0, W, H);
  if (bg) {
    const iw = bg.videoWidth || bg.width, ih = bg.videoHeight || bg.height;
    if (iw && ih) {
      const s = Math.max(W / iw, H / ih);
      const isVid = !!bg.videoWidth;
      let z = 1;
      if (!isVid && motion === 1) z = 1 + .18 * mt;
      else if (!isVid && motion === 2) z = 1.18 - .18 * mt;
      else if (!isVid && motion > 2) z = 1.15;
      const dw = iw * s * z, dh = ih * s * z;
      let ox = (W - dw) / 2, oy = (H - dh) / 2;
      if (!isVid && motion === 3) ox = (W - dw) / 2 + (mt - .5) * (dw - W) * .7;
      if (!isVid && motion === 4) oy = (H - dh) / 2 + (mt - .5) * (dh - H) * .7;
      g.drawImage(bg, ox, oy, dw, dh);
    }
  }
  g.fillStyle = 'rgba(6,32,24,.45)'; g.fillRect(0, 0, W, H);
  g.globalAlpha = fade;
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = fpx + 'px ' + font;
  const m = Math.round(W * .05);
  /* ayah-number marker sits inline at the end of the text, exactly like the app (AyahMark ReplacementSpan): ornament tinted gold, number inside in Amiri */
  const os = Math.round(fpx * 1.65), mgap = Math.round(fpx * .14), mw = mark ? os + mgap : 0;
  const maxw = W - 2 * m - 40;
  const words = txt.split(' '), lines = [];
  let cur = '', curW = 0;
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w, tw = g.measureText(t).width;
    if (tw > maxw - mw && cur) { lines.push(cur); cur = w; curW = g.measureText(w).width; }
    else { cur = t; curW = tw; }
  }
  if (mark) { if (cur && curW + mw <= maxw) lines.push(cur + '\uFFFC'); else { if (cur) lines.push(cur); lines.push('\uFFFC'); } }
  else if (cur) lines.push(cur);
  const lh = fpx * 1.9;
  const py = txy ? txy.y : (pos === 0 ? .22 : pos === 2 ? .78 : .5);
  const cx = txy ? W * txy.x : W / 2;
  const y0 = H * py - (lines.length - 1) * lh / 2;
  lines.forEach((ln, i) => {
    const y = y0 + i * lh;
    if (mark && ln.endsWith('\uFFFC')) {
      const bare = ln.slice(0, -1), tw = bare ? g.measureText(bare).width : 0;
      if (bare) g.fillText(bare, cx + mw / 2, y);
      const mx = cx - tw / 2;
      if (ornIm) {
        const oc = document.createElement('canvas'); oc.width = oc.height = os;
        const og = oc.getContext('2d');
        og.drawImage(ornIm, 0, 0, os, os);
        og.globalCompositeOperation = 'source-in'; og.fillStyle = '#E2C070'; og.fillRect(0, 0, os, os);
        g.drawImage(oc, mx - os / 2, y - os / 2);
        let ns = os * .40;
        const n = arNum(mark);
        g.font = Math.round(ns) + 'px AmiriQuran';
        while (g.measureText(n).width > os * .56 && ns > 6) { ns *= .94; g.font = Math.round(ns) + 'px AmiriQuran'; }
        g.fillStyle = '#E2C070';
        g.fillText(n, mx, y);
      } else {
        g.font = Math.round(fpx * .55) + 'px ' + font;
        g.fillStyle = '#E2C070';
        g.fillText('\u06FD' + arNum(mark) + '\u06FE', mx, y);
      }
      g.font = fpx + 'px ' + font; g.fillStyle = color;
    } else g.fillText(ln, cx, y);
  });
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
  setBar('صانع الفيديو');
  view.innerHTML = '';
  const wrapEl = document.createElement('div'); wrapEl.className = 'pad'; view.appendChild(wrapEl);
  const info = document.createElement('p'); info.className = 'muted'; info.style.margin = '0 2px 14px';
  info.textContent = 'الفيديو يُنشأ على جهازك. يلزم إنترنت لتحميل الصوت إن لم تكن السورة منزّلة.';
  wrapEl.appendChild(info);
  const c = document.createElement('div'); c.className = 'card'; wrapEl.appendChild(c);

  function field(label, el) { const d = document.createElement('div'); d.className = 'field'; const l = document.createElement('label'); l.textContent = label; d.append(l, el); c.appendChild(d); return el; }
  function sel(opts, val) { const s = document.createElement('select'); opts.forEach(o => { const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; s.appendChild(op); }); if (val != null) s.value = val; return s; }
  function chipsField(label, opts, val, onpick) {
    const box = document.createElement('div'); box.className = 'seg';
    const o = {value: val, onchange: null};
    opts.forEach(op => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (String(op[0]) === String(val) ? ' on' : ''); b.textContent = op[1];
      b.onclick = () => { o.value = op[0]; box.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); b.classList.add('on'); o.onchange && o.onchange(); onpick && onpick(); };
      box.appendChild(b);
    });
    field(label, box);
    return o;
  }

  const sSur = field('1. السورة', sel(Q.map((s, i) => [i, (i + 1) + ' · ' + s.name.replace('سُورَةُ ', '')]), 0));
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px';
  const sFrom = sel([], '1'), sTo = sel([], '1');
  function fillAyat() {
    const n = Q[+sSur.value].a.length; sFrom.innerHTML = ''; sTo.innerHTML = '';
    for (let a = 1; a <= n; a++) { sFrom.appendChild(new Option('من ' + a, a)); sTo.appendChild(new Option('إلى ' + a, a)); }
    sFrom.value = '1'; sTo.value = Math.min(n, 7);
  }
  fillAyat(); sSur.onchange = () => { fillAyat(); pvA = null; pvPart = 0; preview(); };
  const f1 = document.createElement('div'); f1.className = 'field'; f1.style.flex = '1'; f1.innerHTML = '<label>2. الآيات — من</label>'; f1.appendChild(sFrom);
  const f2 = document.createElement('div'); f2.className = 'field'; f2.style.flex = '1'; f2.innerHTML = '<label>إلى</label>'; f2.appendChild(sTo);
  row.append(f1, f2); c.appendChild(row);
  sFrom.onchange = sTo.onchange = () => { pvA = null; pvPart = 0; preview(); };
  const sRec = field('3. القارئ', sel(REC.map((r, i) => [i, r.ar]), curReciter));

  /* preview (top, like the app): drag text to move it, tap to step through ayat/parts */
  let pvA = null, pvPart = 0, textXY = null;
  function pvSegs(s0, a) {
    const segs = splitAyah(Q[s0].a[a - 1], splitMode());
    return (a === 1 && hasBas(s0)) ? [Q[0].a[0]].concat(segs) : segs;
  }

  const prev = document.createElement('canvas'); prev.id = 'vprev';
  const pf = document.createElement('div'); pf.className = 'field'; pf.innerHTML = '<label>معاينة</label>'; pf.appendChild(prev); c.appendChild(pf);
  const pvHint = document.createElement('p'); pvHint.className = 'muted'; pvHint.style.margin = '0 2px 10px';
  pvHint.textContent = 'اسحب النص لتحريكه (خط ذهبي يظهر ويلزق في المنتصف بالظبط)، واضغط على المعاينة للتنقل بين الآيات والأجزاء.';
  c.appendChild(pvHint);
  prev.style.touchAction = 'none'; prev.style.cursor = 'pointer';
  let pd = null;
  prev.addEventListener('pointerdown', e => { pd = {x: e.offsetX, y: e.offsetY, t: Date.now(), moved: false}; });
  prev.addEventListener('pointermove', e => {
    if (!pd) return;
    if (Math.abs(e.offsetX - pd.x) + Math.abs(e.offsetY - pd.y) > 8) pd.moved = true;
    if (pd.moved) {
      const r = prev.getBoundingClientRect();
      let fx = Math.min(.9, Math.max(.1, e.offsetX / r.width)), fy = Math.min(.95, Math.max(.05, e.offsetY / r.height));
      /* center guides with snap, like phone video editors: within ~3% of center the text snaps and a gold guide line shows */
      let gx = false, gy = false;
      if (Math.abs(fx - .5) < .03) { fx = .5; gx = true; }
      if (Math.abs(fy - .5) < .03) { fy = .5; gy = true; }
      textXY = {x: fx, y: fy};
      Promise.resolve(preview()).then(() => {
        if (!pd || !pd.moved) return;
        const gg = prev.getContext('2d');
        gg.setTransform(1, 0, 0, 1, 0, 0);
        gg.save(); gg.setLineDash([7, 7]); gg.strokeStyle = 'rgba(226,192,112,.95)'; gg.lineWidth = 1.5;
        if (gx) { gg.beginPath(); gg.moveTo(prev.width / 2, 0); gg.lineTo(prev.width / 2, prev.height); gg.stroke(); }
        if (gy) { gg.beginPath(); gg.moveTo(0, prev.height / 2); gg.lineTo(prev.width, prev.height / 2); gg.stroke(); }
        gg.restore();
      });
    }
  });
  prev.addEventListener('pointerup', () => {
    if (pd && !pd.moved && Date.now() - pd.t < 400) {
      const s0 = +sSur.value, a = pvA || +sFrom.value, a2 = +sTo.value;
      const segs = pvSegs(s0, a);
      if (pvPart + 1 < segs.length) pvPart++;
      else { pvPart = 0; pvA = a >= a2 ? +sFrom.value : a + 1; }
      preview();
    }
    pd = null;
  });

  /* backgrounds: full app library + upload from phone */
  let selBg = 0, custom = null, useCustom = false;
  function bgUrl(i) { const [p] = VBG[sAsp.value]; return 'img/bg/' + p + String(i + 1).padStart(2, '0') + '.jpg'; }
  function bgThumb(i) { const [p] = VBG[sAsp.value]; return 'img/bg/th/' + p + String(i + 1).padStart(2, '0') + '.jpg'; }
  const bgBox = document.createElement('div'); bgBox.className = 'bgs';
  const bgf = document.createElement('div'); bgf.className = 'field'; bgf.innerHTML = '<label>الخلفية</label>'; bgf.appendChild(bgBox); c.appendChild(bgf);
  function markBgSel() {
    bgBox.querySelectorAll('img,.bgplus').forEach(x => x.classList.remove('sel'));
    if (useCustom) { const p = bgBox.querySelector('.bgplus'); if (p) p.classList.add('sel'); }
    else { const im = bgBox.querySelector('img[data-i="' + selBg + '"]'); if (im) im.classList.add('sel'); }
  }
  function fillBgs() {
    bgBox.innerHTML = '';
    const [, n] = VBG[sAsp.value];
    if (selBg >= n) selBg = 0;
    for (let i = 0; i < n; i++) {
      const im = document.createElement('img'); im.src = bgThumb(i); im.dataset.i = i; im.loading = 'lazy';
      im.onclick = () => { selBg = i; useCustom = false; markBgSel(); preview(); };
      bgBox.appendChild(im);
    }
    const plus = document.createElement('button'); plus.type = 'button'; plus.className = 'bgplus'; plus.innerHTML = ic('folder', 26);
    plus.title = 'خلفية من هاتفك';
    plus.onclick = () => { if (custom) { useCustom = true; markBgSel(); preview(); } else pickBgFile('image/*'); };
    bgBox.appendChild(plus);
    markBgSel();
  }

  const upRow = document.createElement('div'); upRow.style.cssText = 'display:flex;gap:8px;margin-bottom:10px';
  const bImg = document.createElement('button'); bImg.className = 'btn b-gold'; bImg.style.cssText = 'flex:1;min-height:44px'; bImg.innerHTML = ic('folder', 18) + '<span>صورة من هاتفك</span>';
  const bVid = document.createElement('button'); bVid.className = 'btn b-pri'; bVid.style.cssText = 'flex:1;min-height:44px';
  function syncVidBtn() { bVid.innerHTML = (custom && custom.type === 'video' && useCustom) ? ic('delete', 18) + '<span>إزالة خلفية الفيديو</span>' : ic('movie', 18) + '<span>خلفية من فيديو في هاتفك</span>'; }
  syncVidBtn();
  upRow.append(bImg, bVid); c.appendChild(upRow);
  const vidNote = document.createElement('p'); vidNote.className = 'muted hidden'; vidNote.style.margin = '0 2px 10px';
  vidNote.textContent = 'الحركة للصورة فقط. خلفية الفيديو تستخدم حركتها الأصلية.';
  c.appendChild(vidNote);
  const fileIn = document.createElement('input'); fileIn.type = 'file'; fileIn.style.display = 'none'; c.appendChild(fileIn);
  function pickBgFile(accept) { fileIn.accept = accept; fileIn.value = ''; fileIn.click(); }
  fileIn.onchange = () => {
    const fl = fileIn.files && fileIn.files[0]; if (!fl) return;
    const url = URL.createObjectURL(fl);
    if (fl.type.startsWith('video/')) {
      const vd = document.createElement('video');
      vd.muted = true; vd.loop = true; vd.playsInline = true; vd.preload = 'auto'; vd.src = url;
      vd.onloadeddata = () => { custom = {type: 'video', el: vd, url}; useCustom = true; vidNote.classList.remove('hidden'); syncVidBtn(); markBgSel(); preview(); toast('تمت إضافة خلفية الفيديو'); };
      vd.onerror = () => toast('تعذر فتح الفيديو');
    } else {
      const im = new Image();
      im.onload = () => { custom = {type: 'img', el: im, url}; useCustom = true; syncVidBtn(); markBgSel(); preview(); toast('تمت إضافة الصورة'); };
      im.onerror = () => toast('تعذر فتح الصورة');
      im.src = url;
    }
  };
  bImg.onclick = () => pickBgFile('image/*');
  bVid.onclick = () => {
    if (custom && custom.type === 'video' && useCustom) {
      try { custom.el.pause(); } catch (e) {}
      custom = null; useCustom = false; vidNote.classList.add('hidden'); syncVidBtn(); markBgSel(); preview();
    } else pickBgFile('video/*');
  };

  const sMot = chipsField('حركة الخلفية', [[0, 'ثابت'], [1, 'تقريب'], [2, 'إبعاد'], [3, 'حركة أفقية'], [4, 'حركة رأسية']], 0, () => preview());
  const sFont = field('الخط القرآني', sel(VFONTS.map((f, i) => [i, f.ar]), 0));

  /* text color: app preset swatches + custom picker */
  const swRow = document.createElement('div'); swRow.className = 'swrow';
  const sColor = document.createElement('input'); sColor.type = 'color'; sColor.value = '#FFFFFF';
  VCOLORS.forEach(hex => {
    const sw = document.createElement('button'); sw.type = 'button'; sw.className = 'sw' + (hex === '#FFFFFF' ? ' on' : ''); sw.style.background = hex;
    sw.onclick = () => { sColor.value = hex; swRow.querySelectorAll('.sw').forEach(x => x.classList.remove('on')); sw.classList.add('on'); preview(); };
    swRow.appendChild(sw);
  });
  field('لون النص', swRow);
  const custRow = document.createElement('div'); custRow.style.cssText = 'display:flex;align-items:center;gap:10px;margin-bottom:10px';
  const custLab = document.createElement('span'); custLab.className = 'muted'; custLab.textContent = 'ألوان مخصصة';
  sColor.style.cssText = 'width:56px;height:36px;border:none;background:none;padding:0;cursor:pointer';
  sColor.oninput = () => { swRow.querySelectorAll('.sw').forEach(x => x.classList.remove('on')); preview(); };
  custRow.append(custLab, sColor); c.appendChild(custRow);

  field('شكل رقم الآية', ornPicker(() => preview()));

  const sSize = document.createElement('input'); sSize.type = 'range'; sSize.min = 40; sSize.max = 120; sSize.value = 76; sSize.dir = 'ltr'; sSize.className = 'seekg';
  field('حجم النص', sSize);
  sSize.oninput = () => preview();
  field('تقسيم الآية على عدة شاشات', splitChips(() => { pvPart = 0; preview(); }));
  const sPos = chipsField('موضع النص', [[0, 'أعلى'], [1, 'وسط'], [2, 'أسفل']], 1, () => { textXY = null; preview(); });
  const sAsp = chipsField('المقاس', [['9:16', '9:16'], ['16:9', '16:9'], ['1:1', '1:1']], '9:16', () => { fillBgs(); preview(); });
  const sQ = chipsField('الجودة', [['720p', '720p'], ['1080p', '1080p']], '720p', () => {});
  sFont.onchange = () => preview();
  fillBgs();

  const bGo = document.createElement('button'); bGo.className = 'btn b-pri'; bGo.innerHTML = ic('movie', 20) + '<span>إنشاء الفيديو</span>'; bGo.style.width = '100%';
  const note = document.createElement('p'); note.className = 'muted'; note.style.marginTop = '8px';
  note.textContent = 'لا تغلق الصفحة أثناء الإنشاء. بدون موسيقى. الصوت هو تلاوة القارئ الأصلية.';
  c.appendChild(bGo);
  c.appendChild(note);
  const prog = document.createElement('div'); prog.className = 'progress hidden'; prog.innerHTML = '<i></i>'; c.appendChild(prog);
  const ptxt = document.createElement('p'); ptxt.className = 'muted'; ptxt.style.textAlign = 'center'; c.appendChild(ptxt);
  const out = document.createElement('div'); c.appendChild(out);

  function dims(low) { const [w, h] = VASPECTS[sAsp.value]; const q = low ? 1 : VQ[sQ.value]; return [Math.round(w * q), Math.round(h * q)]; }
  async function bgSource() { if (useCustom && custom) return custom.el; return vImg(bgUrl(selBg)); }
  async function ornImg() { try { return await vImg('img/orn' + ornSel() + '.png'); } catch (e) { return null; } }

  async function preview() {
    const [W, H] = dims();
    prev.width = Math.round(W / 2); prev.height = Math.round(H / 2);
    const g = prev.getContext('2d'); g.scale(.5, .5);
    const f = VFONTS[+sFont.value];
    try { await loadVFont(f); } catch (e) {}
    const s0 = +sSur.value;
    let a = pvA || +sFrom.value;
    if (a > +sTo.value) { a = +sFrom.value; pvA = null; }
    const segs = pvSegs(s0, a);
    const pi = pvPart % segs.length;
    let im = null;
    try { im = await bgSource(); } catch (e) {}
    const oi = await ornImg();
    drawFrame(g, W, H, im, segs[pi], (pi === segs.length - 1) ? String(a) : '', f.id, +sSize.value, sColor.value, +sPos.value, +sMot.value, .5, 1, oi, textXY);
  }
  preview();

  let wl = null, bgVid = null;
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
      const mode = splitMode();
      function mkItem(sx, ax, txt, mark) {
        const segs = splitAyah(txt, mode);
        const counts = segs.map(x => x.split(/\s+/).filter(Boolean).length);
        const tot = counts.reduce((p, c) => p + c, 0) || 1;
        const ends = []; let acc = 0;
        counts.forEach(c => { acc += c / tot; ends.push(acc); });
        return {s: sx, a: ax, segs, ends, mark, bas: false};
      }
      const items = [];
      if (a1 === 1 && hasBas(s0)) { const it = mkItem(1, 1, Q[0].a[0], ''); it.bas = true; items.push(it); }
      for (let a = a1; a <= a2; a++) items.push(mkItem(s0 + 1, a, Q[s0].a[a - 1], String(a)));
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
      let im = null; bgVid = null;
      if (useCustom && custom && custom.type === 'video') {
        bgVid = custom.el; im = bgVid;
        try { bgVid.currentTime = 0; await bgVid.play(); } catch (e) {}
      } else {
        im = await bgSource();
      }
      const oi = await ornImg();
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
          const it = items[i], ratio = dur > 0 ? lt / dur : 0;
          let k = 0; while (k < it.ends.length - 1 && ratio >= it.ends[k]) k++;
          const seg0 = k === 0 ? 0 : it.ends[k - 1] * dur, seg1 = it.ends[k] * dur;
          const slt = lt - seg0, sdur = Math.max(0.01, seg1 - seg0);
          const fade = Math.min(1, slt / .25, (sdur - slt) / .2 + .15);
          drawFrame(g, W, H, im, it.segs[k], k === it.segs.length - 1 ? it.mark : '', f.id, +sSize.value * (W / 720), sColor.value, +sPos.value, +sMot.value, total > 0 ? t / total : 0, Math.max(0, Math.min(1, fade)), oi, textXY);
          bar.style.width = ((items.length + t / total * 2) / (items.length + 2) * 100) + '%';
          ptxt.textContent = 'يسجّل الفيديو… ' + Math.round(t / total * 100) + '% (بنفس طول الصوت)';
          requestAnimationFrame(frame);
        }
        frame();
      });
      src.stop(); rec.stop(); await done;
      if (bgVid) try { bgVid.pause(); } catch (e) {}
      if (wl) try { wl.release(); } catch (e) {}
      if (!chunks.length || !chunks.reduce((t, c) => t + c.size, 0)) throw new Error('empty');
      const blob = new Blob(chunks, {type: mime.split(';')[0] || 'video/webm'});
      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'tilawa-' + (s0 + 1) + '-' + a1 + '-' + a2 + '.' + ext;
      a.className = 'btn'; a.innerHTML = ic('download', 18) + '<span>تنزيل الفيديو (' + (blob.size / 1048576).toFixed(1) + ' ميجا ' + ext.toUpperCase() + ')</span>'; a.style.width = '100%'; a.style.textAlign = 'center';
      const note2 = document.createElement('p'); note2.className = 'muted'; note2.style.marginTop = '8px';
      note2.textContent = ext === 'mp4' ? 'صيغة MP4، تشتغل على كل الأجهزة.' : 'صيغة WebM: تشتغل على أندرويد وكروم. لو محتاج MP4 جرّب من متصفح كروم على أندرويد.';
      const pvLab = document.createElement('p'); pvLab.className = 'muted'; pvLab.style.margin = '12px 0 6px'; pvLab.textContent = 'معاينة الفيديو قبل التنزيل:';
      const pv = document.createElement('video'); pv.controls = true; pv.playsInline = true; pv.preload = 'metadata'; pv.src = url;
      pv.style.cssText = 'width:100%;border-radius:14px;background:#000;display:block';
      out.append(pvLab, pv, a, note2);
      ptxt.textContent = 'تم ✔';
      bar.style.width = '100%';
    } catch (e) { if (bgVid) try { bgVid.pause(); } catch (x) {} V.busy = false; bGo.disabled = false; if (wl) try { wl.release(); } catch (x) {} throw e; }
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
