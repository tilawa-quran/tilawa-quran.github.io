/* Tilawa web: streaming gapless WebAudio player + surah view
   Decodes a few ayat ahead and schedules each buffer right after the previous,
   so playback is truly continuous without holding a whole surah in memory. */
const Player = {
  ctx: null, items: [], sur: -1, rec: 0,
  playing: false, paused: false, gen: 0,
  cursor: 0,        // next item to schedule
  endAt: 0,         // ctx time when the last scheduled item ends
  srcs: [], cur: -1, total: 0, known: 0, timer: null,
  ac() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },

  async load(r, s0) {
    const g = ++this.gen;
    this.stopSources(); clearInterval(this.timer); this.playing = false; this.paused = false;
    this.sur = s0; this.rec = r;
    this.items = [];
    if (hasBas(s0)) this.items.push({s: 1, a: 1, bas: true});
    for (let a = 1; a <= Q[s0].a.length; a++) this.items.push({s: s0 + 1, a});
    this.cursor = 0; this.cur = -1; this.known = 0; this.total = 0;
    this.onState && this.onState('ready');
    return true;
  },

  async decode(i) {
    const g = this.gen;
    const it = this.items[i];
    const buf = await decodeAyah(this.ac(), this.rec, it.s, it.a, !!it.bas);
    if (g !== this.gen) throw new Error('stale');
    return buf;
  },

  /* keep at least `ahead` items scheduled past the one playing */
  async pump() {
    if (!this.playing) return;
    const c = this.ac();
    while (this.cursor < this.items.length && this.cursor <= this.cur + 4) {
      const i = this.cursor++;
      try {
        const buf = await this.decode(i);
        if (!this.playing) return;
        const at = Math.max(this.endAt, c.currentTime + 0.06);
        const src = c.createBufferSource(); src.buffer = buf; src.playbackRate.value = this.rate || 1; src.connect(c.destination);
        src.start(at);
        src.onended = () => { const k = this.srcs.indexOf(src); if (k >= 0) this.srcs.splice(k, 1); };
        this.srcs.push(src);
        this.items[i].at = at; this.items[i].dur = buf.duration / (this.rate || 1);
        this.endAt = at + this.items[i].dur;
        this.total = Math.max(this.total, this.endAt - this.t0);
        this.onProg && this.onProg(i + 1, this.items.length);
      } catch (e) {
        if (e.message !== 'stale') { this.onErr && this.onErr(i); }
        return;
      }
    }
  },

  setRate(r) {
    this.rate = r; localStorage.setItem('speed', r);
    this.srcs.forEach(s => { try { s.playbackRate.value = r; } catch (e) {} });
  },
  play(fromItem) {
    const c = this.ac();
    this.stopSources();
    this.cur = fromItem == null ? 0 : fromItem;
    this.cursor = this.cur;
    this.t0 = c.currentTime;
    this.endAt = c.currentTime;
    this.playing = true; this.paused = false;
    this.pump();
    this.onState && this.onState('playing');
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 250);
  },
  pause() {
    if (!this.playing) return;
    this.pausedAt = this.ac().currentTime;
    this.paused = true; this.playing = false;
    this.stopSources();
    clearInterval(this.timer);
    this.onState && this.onState('paused');
  },
  resume() { if (this.paused) this.play(this.cur); },
  seekItem(i) { if (this.sur < 0) return; const was = this.playing || this.paused; this.paused = false; if (was || true) this.play(i); },
  stopSources() { this.srcs.forEach(s => { try { s.onended = null; s.stop(0); } catch (e) {} }); this.srcs = []; },
  stop() {
    this.gen++; this.stopSources(); clearInterval(this.timer);
    this.playing = false; this.paused = false; this.items = []; this.cur = -1; this.sur = -1;
    miniOff();
  },
  tick() {
    if (!this.playing) return;
    const now = this.ac().currentTime;
    while (this.cur < this.items.length - 1 && this.items[this.cur + 1].at != null && now >= this.items[this.cur + 1].at) {
      this.cur++;
      this.onAyah && this.onAyah(this.cur);
    }
    const it = this.items[this.cur];
    if (it && it.at != null) this.onTime && this.onTime(now - this.t0, Math.max(this.total, now - this.t0));
    if (this.endAt && now >= this.endAt - 0.03 && this.cursor >= this.items.length) {
      this.playing = false; clearInterval(this.timer);
      this.onState && this.onState('ended');
      return;
    }
    this.pump();
  }
};


/* ---------- player screen (same layout as the app's player) ---------- */
function fmtT(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function miniOff() { $('#mini').classList.add('hidden'); document.body.classList.remove('mini-on'); }
function miniOn(txt, playing) {
  $('#mini').classList.remove('hidden'); document.body.classList.add('mini-on');
  $('#miniText').textContent = txt; $('#miniPlay').innerHTML = ic(playing ? 'pause' : 'play', 26);
}
$('#miniPlay').onclick = () => { if (Player.playing) { Player.pause(); } else { Player.resume(); } $('#miniPlay').innerHTML = ic(Player.playing ? 'pause' : 'play', 26); };
$('#miniText').onclick = () => { if (Player.sur >= 0) location.hash = '#/s/' + Player.sur; };
function miniTxt() { return Player.sur >= 0 ? Q[Player.sur].name.replace('سُورَةُ ', '') + '  •  ' + REC[Player.rec].ar : ''; }
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
function trimF(f) { return f === (f | 0) ? '' + f : '' + f; }

function surahView(s0, startAt) {
  if (!Q[s0]) { location.hash = '#/'; return; }
  const n = Q[s0].a.length, bas = hasBas(s0);
  view.innerHTML = '';
  setBar(Q[s0].name, '#/quran');
  document.querySelectorAll('#topbar .tact').forEach(x => x.remove());

  // favorite heart in the top bar, like the app
  const fb = document.createElement('button'); fb.className = 'tact';
  function drawFb() { fb.innerHTML = ic(isFav(s0) ? 'heart' : 'heart_o', 24); fb.style.color = isFav(s0) ? 'var(--danger)' : 'var(--txt)'; }
  drawFb();
  fb.onclick = () => { toggleFav(s0); drawFb(); };
  $('#topbar').appendChild(fb);

  const sub = el('div', 'psub', REC[curReciter].ar + ' • ' + (splitMode() === 'whole' ? 'آية كاملة' : 'تقسيم تلقائي للآيات الطويلة'));
  view.appendChild(sub);

  // ornament-shape picker (collapsible, like the app's dialog)
  const omBtn = el('button', 'btn block', '<span>شكل رقم الآية</span>');
  omBtn.style.cssText = 'min-height:42px;margin:0 16px 6px;width:calc(100% - 32px)';
  const omBox = el('div', 'hidden'); omBox.style.padding = '0 12px';
  omBox.appendChild(ornPicker(() => renderAyat()));
  omBtn.onclick = () => omBox.classList.toggle('hidden');
  view.append(omBtn, omBox);

  view.appendChild(splitChips(() => { renderAyat(); if (Player.sur === s0 && Player.cur >= 0 && Player.onAyah) Player.onAyah(Player.cur); sub.lastChild && (sub.innerHTML = REC[curReciter].ar + ' • ' + (splitMode() === 'whole' ? 'آية كاملة' : 'تقسيم تلقائي للآيات الطويلة')); }));

  // ayat
  const ayBox = el('div', 'aybox');
  let rows = [], segMap = [];
  function renderAyat() {
    const mode = splitMode();
    ayBox.innerHTML = ''; rows = []; segMap = [];
    if (bas) { const b = el('div', 'basmala', Q[0].a[0]); ayBox.appendChild(b); }
    for (let a = 0; a < n; a++) {
      const segs = splitAyah(Q[s0].a[a], mode);
      const grp = el('div', 'ayahgrp');
      const segDivs = [], counts = [];
      segs.forEach((sg, k) => {
        const d = el('div', 'ayah' + (segs.length > 1 ? ' seg' : ''));
        d.innerHTML = sg + (k === segs.length - 1 ? ayahMark(a + 1) : '');
        d.onclick = () => { if (Player.sur === s0) Player.seekItem((bas ? 1 : 0) + a); };
        grp.appendChild(d); segDivs.push(d); counts.push(sg.split(/\s+/).filter(Boolean).length);
      });
      grp._segs = segDivs; grp._counts = counts;
      rows.push(grp); ayBox.appendChild(grp);
    }
  }
  renderAyat();
  view.appendChild(ayBox);

  // controls card (seek + repeat/prev/play/next/speed + download button)
  const ctl = el('div', 'ctl hidden');
  ctl.innerHTML =
    '<div class="err hidden" id="pbErr"></div>' +
    '<input type="range" class="seek" id="pbSeek" min="0" max="100" value="0">' +
    '<div class="ppos" id="pbPos"></div>' +
    '<div class="prow">' +
      '<button class="ibtn side" id="pbRep">' + ic('repeat', 24) + '</button>' +
      '<button class="ibtn side" style="color:var(--txt)" id="pbPrev">' + ic('prev', 30) + '</button>' +
      '<button class="pplay" id="pbPlay">' + ic('play', 34) + '</button>' +
      '<button class="ibtn side" style="color:var(--txt)" id="pbNext">' + ic('next', 30) + '</button>' +
      '<button class="spd" id="pbSpd">1x</button>' +
    '</div>' +
    '<div class="dlrow"><button class="btn" id="pbDl"><span>تنزيل السورة للاستماع بدون إنترنت</span></button></div>';
  view.appendChild(ctl);
  const dlprog = el('div', 'progress hidden'); dlprog.innerHTML = '<i></i>';
  view.appendChild(dlprog);

  let dragging = false;
  const seek = ctl.querySelector('#pbSeek');
  seek.max = (n + (bas ? 1 : 0)) * 100;
  seek.oninput = () => { dragging = true; };
  seek.onchange = () => { dragging = false; if (Player.sur === s0) Player.seekItem(Math.floor(seek.value / 100)); };

  function updDlBtn() {
    const b = $('#pbDl'); if (!b) return;
    const key = dlKey(curReciter, s0);
    b.innerHTML = '<span>' + (dlList()[key] ? 'منزّلة. اضغط للحذف' : 'تنزيل السورة للاستماع بدون إنترنت') + '</span>';
  }
  updDlBtn();
  $('#pbDl').onclick = async () => {
    const b = $('#pbDl'), key = dlKey(curReciter, s0);
    if (dlList()[key]) { await removeDownload(curReciter, s0); updDlBtn(); toast('تم حذف التنزيل'); return; }
    b.disabled = true; dlprog.classList.remove('hidden');
    try {
      await downloadSurah(curReciter, s0, (d, t) => { dlprog.firstElementChild.style.width = (d / t * 100) + '%'; b.firstElementChild.textContent = ' ' + d + '/' + t; });
      toast('تم التنزيل للسماع بدون إنترنت');
    } catch (e) { toast('تعذر التنزيل، تحقق من الاتصال'); }
    b.disabled = false; updDlBtn(); setTimeout(() => dlprog.classList.add('hidden'), 1500);
  };

  // repeat + speed state
  let repeat = localStorage.getItem('repeat') === '1';
  function drawRep() { $('#pbRep').style.color = repeat ? 'var(--gold)' : 'var(--sub)'; }
  $('#pbRep').onclick = () => { repeat = !repeat; localStorage.setItem('repeat', repeat ? '1' : '0'); drawRep(); toast(repeat ? 'تكرار السورة: مفعل' : 'تكرار السورة: متوقف'); };
  Player.rate = +(localStorage.getItem('speed') || 1);
  function drawSpd() { $('#pbSpd').textContent = trimF(Player.rate) + 'x'; }
  $('#pbSpd').onclick = () => { const i = SPEEDS.findIndex(x => Math.abs(x - Player.rate) < 0.01); Player.setRate(SPEEDS[(i + 1) % SPEEDS.length]); drawSpd(); };

  function lightSeg(ri, k) {
    rows.forEach(g => g._segs && g._segs.forEach(x => x.classList.remove('segcur')));
    if (ri >= 0 && rows[ri] && rows[ri]._segs && rows[ri]._segs[k]) rows[ri]._segs[k].classList.add('segcur');
  }

  function wire() {
    Player.onAyah = i => {
      rows.forEach(r => r.classList.remove('cur'));
      rows.forEach(g => g._segs && g._segs.forEach(x => x.classList.remove('segcur')));
      const ri = i - (bas ? 1 : 0);
      if (ri >= 0 && rows[ri]) { rows[ri].classList.add('cur'); lightSeg(ri, 0); rows[ri].scrollIntoView({block: 'center', behavior: 'smooth'}); }
      setLast(Player.rec, s0, Math.max(0, ri));
      $('#pbPos').textContent = ri < 0 ? 'البسملة' : 'الآية ' + arNum(ri + 1) + ' / ' + arNum(n);
    };
    Player.onTime = t => {
      if (!dragging) {
        const it = Player.items[Player.cur];
        const frac = it && it.dur ? Math.max(0, Math.min(0.99, (Player.ac().currentTime - it.at) / it.dur)) : 0;
        seek.value = (Player.cur + frac) * 100;
      }
      const it = Player.items[Player.cur];
      const ri = Player.cur - (bas ? 1 : 0);
      if (it && it.dur && ri >= 0 && rows[ri] && rows[ri]._counts && rows[ri]._counts.length > 1) {
        const elp = Player.ac().currentTime - it.at;
        const ratio = Math.max(0, Math.min(0.999, elp / it.dur));
        const counts = rows[ri]._counts, tot = counts.reduce((x, y) => x + y, 0);
        let acc = 0, k = 0;
        for (let j = 0; j < counts.length; j++) { acc += counts[j] / tot; if (ratio < acc) { k = j; break; } k = j; }
        lightSeg(ri, k);
      }
    };
    Player.onState = st => {
      $('#pbPlay').innerHTML = ic(st === 'playing' ? 'pause' : 'play', 34);
      miniOn(miniTxt(), st === 'playing');
      if (st === 'ended') { $('#pbPos').textContent = 'انتهت السورة'; if (repeat) Player.play(0); }
    };
    Player.onProg = (d, t) => { if (d < t) $('#pbPos').textContent = 'يحمّل ' + arNum(d) + '/' + arNum(t); };
    Player.onErr = () => { const e = $('#pbErr'); e.textContent = 'تعذر تحميل الصوت، تحقق من الاتصال'; e.classList.remove('hidden'); };
    $('#pbPlay').onclick = () => { if (Player.playing) Player.pause(); else if (Player.paused) Player.resume(); else start(Player.cur >= 0 ? Player.cur : 0); };
    $('#pbNext').onclick = () => { if (Player.sur === s0 && Player.cur < Player.items.length - 1) Player.seekItem(Player.cur + 1); };
    $('#pbPrev').onclick = () => { if (Player.sur === s0 && Player.cur > 0) Player.seekItem(Player.cur - 1); };
  }

  function start(i) {
    ctl.classList.remove('hidden');
    if (Player.sur !== s0 || Player.rec !== curReciter) Player.load(curReciter, s0);
    wire(); drawRep(); drawSpd();
    Player.setRate(Player.rate || 1);
    Player.play(i || 0);
    setLast(curReciter, s0, i || 0);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({title: Q[s0].name, artist: REC[curReciter].ar, album: 'تِلاوة', artwork: [{src: 'img/logo.png', sizes: '512x512'}]});
      navigator.mediaSession.setActionHandler('play', () => Player.resume());
      navigator.mediaSession.setActionHandler('pause', () => Player.pause());
    }
  }

  if (Player.sur === s0 && Player.items.length) {
    ctl.classList.remove('hidden'); wire(); drawRep(); drawSpd();
    $('#pbPlay').innerHTML = ic(Player.playing ? 'pause' : 'play', 34);
    if (Player.cur >= 0) Player.onAyah(Player.cur);
  } else if (startAt != null && startAt > 0) {
    start(startAt);
  }
}
