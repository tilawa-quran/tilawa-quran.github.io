/* Tilawa web: ayah card image maker — one-tap PNG download */
function cardView() {
  Player.onState = null; Player.onAyah = null; Player.onTime = null;
  view.innerHTML = '<h2 class="title">بطاقة آية (صورة)</h2>';
  const c = document.createElement('div'); c.className = 'card'; view.appendChild(c);

  function field(label, el) { const d = document.createElement('div'); d.className = 'field'; const l = document.createElement('label'); l.textContent = label; d.append(l, el); c.appendChild(d); return el; }
  function sel(opts, val) { const s = document.createElement('select'); opts.forEach(o => { const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; s.appendChild(op); }); if (val != null) s.value = val; return s; }

  const sSur = field('السورة', sel(Q.map((s, i) => [i, (i + 1) + ' · ' + s.name.replace('سُورَةُ ', '')]), 0));
  const sAy = field('الآية', sel([], '1'));
  function fillAy() { const n = Q[+sSur.value].a.length; sAy.innerHTML = ''; for (let a = 1; a <= n; a++) sAy.appendChild(new Option('آية ' + a, a)); }
  fillAy(); sSur.onchange = () => { fillAy(); draw(); };
  sAy.onchange = draw;

  const sFont = field('الخط', sel(VFONTS.map((f, i) => [i, f.ar]), 0));
  sFont.onchange = draw;
  const row2 = document.createElement('div'); row2.style.cssText = 'display:flex;gap:8px';
  const sColor = document.createElement('input'); sColor.type = 'color'; sColor.value = '#ffffff';
  const fc = document.createElement('div'); fc.className = 'field'; fc.style.flex = '1'; fc.innerHTML = '<label>لون النص</label>'; fc.appendChild(sColor);
  const sSize = document.createElement('input'); sSize.type = 'range'; sSize.min = 40; sSize.max = 120; sSize.value = 76;
  const fs = document.createElement('div'); fs.className = 'field'; fs.style.flex = '2'; fs.innerHTML = '<label>حجم النص</label>'; fs.appendChild(sSize);
  row2.append(fc, fs); c.appendChild(row2);
  sColor.oninput = sSize.oninput = draw;

  const sAsp = field('المقاس', sel([['1:1', 'مربع 1:1'], ['9:16', 'عمودي 9:16'], ['16:9', 'أفقي 16:9']], '1:1'));
  const bgBox = document.createElement('div'); bgBox.className = 'bgs';
  const bgf = document.createElement('div'); bgf.className = 'field'; bgf.innerHTML = '<label>الخلفية</label>'; bgf.appendChild(bgBox); c.appendChild(bgf);
  let selBg = 0;
  function fillBgs() {
    bgBox.innerHTML = '';
    const p = sAsp.value === '16:9' ? 'l' : 'p';
    for (let i = 0; i < 4; i++) {
      const im = document.createElement('img'); im.src = 'img/' + p + i + '.jpg'; im.loading = 'lazy';
      if (i === selBg) im.classList.add('sel');
      im.onclick = () => { selBg = i; bgBox.querySelectorAll('img').forEach(x => x.classList.remove('sel')); im.classList.add('sel'); draw(); };
      bgBox.appendChild(im);
    }
  }
  fillBgs(); sAsp.onchange = () => { fillBgs(); draw(); };

  const prev = document.createElement('canvas'); prev.id = 'vprev';
  const pf = document.createElement('div'); pf.className = 'field'; pf.innerHTML = '<label>معاينة</label>'; pf.appendChild(prev); c.appendChild(pf);
  const bGo = document.createElement('button'); bGo.className = 'btn ghost'; bGo.textContent = '⬇ تنزيل الصورة'; bGo.style.width = '100%';
  const sizeLab = document.createElement('p'); sizeLab.className = 'muted'; sizeLab.style.cssText = 'margin:6px 0 2px;text-align:center;font-size:14px'; sizeLab.textContent = 'جارٍ حساب حجم الصورة…';
  const prog = document.createElement('div'); prog.className = 'progress hidden'; prog.innerHTML = '<i></i>';
  const progLab = document.createElement('p'); progLab.className = 'muted'; progLab.style.cssText = 'margin:6px 0 8px;text-align:center;font-size:13px';
  c.append(sizeLab, prog, progLab, bGo);

  async function draw() {
    const [w, h] = VASPECTS[sAsp.value];
    prev.width = w; prev.height = h;
    const g = prev.getContext('2d');
    const f = VFONTS[+sFont.value];
    try { await loadVFont(f); } catch (e) {}
    const s0 = +sSur.value, a = +sAy.value;
    let im = null;
    try { im = await vImg('img/' + (sAsp.value === '16:9' ? 'l' : 'p') + selBg + '.jpg'); } catch (e) {}
    drawFrame(g, w, h, im, Q[s0].a[a - 1], '﴿' + a + '﴾', f.id, +sSize.value * (w / 720), sColor.value, 0, 1);
    const sname = Q[s0].name.replace('سُورَةُ ', '');
    g.font = Math.round(w * .03) + 'px Cairo'; g.fillStyle = '#d4af37'; g.textAlign = 'center';
    g.fillText(sname + ' · تِلاوة', w / 2, h - Math.round(w * .075));
    refreshSize();
  }
  draw();

  let curBlob = null, drawSeq = 0;

  function canvasBlob() {
    return new Promise(res => {
      try {
        prev.toBlob(b => {
          if (b) { res(b); return; }
          try {
            const d = prev.toDataURL('image/png');
            const bin = atob(d.split(',')[1]);
            const u = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
            res(new Blob([u], {type: 'image/png'}));
          } catch (e) { res(null); }
        }, 'image/png');
      } catch (e) { res(null); }
    });
  }

  async function refreshSize() {
    const my = ++drawSeq;
    curBlob = null;
    sizeLab.textContent = 'جارٍ حساب حجم الصورة…';
    const b = await canvasBlob();
    if (my !== drawSeq) return;
    curBlob = b;
    sizeLab.textContent = b ? ('حجم الصورة: ' + (b.size / 1048576).toFixed(2) + ' ميجا') : 'تعذر تجهيز الصورة، جرّب تغيير الخلفية';
  }

  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 60000);
  }

  bGo.onclick = async () => {
    if (bGo.disabled) return;
    bGo.disabled = true;
    try {
      if (!curBlob) await refreshSize();
      if (!curBlob) { progLab.textContent = 'تعذر تجهيز الصورة. جرّب تغيير الخلفية أو الخط.'; toast('تعذر تجهيز الصورة'); return; }
      const total = curBlob.size;
      const mb = n => (n / 1048576).toFixed(2);
      prog.classList.remove('hidden');
      prog.firstElementChild.style.width = '0%';
      progLab.textContent = 'نزل 0.00 من ' + mb(total) + ' ميجا · فاضل ' + mb(total) + ' ميجا';
      const chunk = 64 * 1024, parts = [];
      for (let off = 0; off < total; off += chunk) {
        parts.push(curBlob.slice(off, Math.min(off + chunk, total)));
        const done = Math.min(off + chunk, total);
        prog.firstElementChild.style.width = Math.round(done / total * 100) + '%';
        progLab.textContent = 'نزل ' + mb(done) + ' من ' + mb(total) + ' ميجا · فاضل ' + mb(total - done) + ' ميجا';
        await new Promise(r => setTimeout(r, 25));
      }
      saveBlob(new Blob(parts, {type: 'image/png'}), 'tilawa-' + (+sSur.value + 1) + '-' + sAy.value + '.png');
      prog.firstElementChild.style.width = '100%';
      progLab.textContent = 'تم تنزيل الصورة (' + mb(total) + ' ميجا). لو مش لاقيها، افتح «التنزيلات» في المتصفح.';
      toast('تم تنزيل الصورة');
    } catch (e) {
      progLab.textContent = 'تعذر حفظ الصورة: ' + ((e && e.message) || e);
      toast('تعذر حفظ الصورة');
    } finally {
      bGo.disabled = false;
      setTimeout(() => { prog.classList.add('hidden'); }, 4000);
    }
  };
}
