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
        const src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination);
        src.start(at);
        src.onended = () => { const k = this.srcs.indexOf(src); if (k >= 0) this.srcs.splice(k, 1); };
        this.srcs.push(src);
        this.items[i].at = at; this.items[i].dur = buf.duration;
        this.endAt = at + buf.duration;
        this.total = Math.max(this.total, this.endAt - this.t0);
        this.onProg && this.onProg(i + 1, this.items.length);
      } catch (e) {
        if (e.message !== 'stale') { this.onErr && this.onErr(i); }
        return;
      }
    }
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

/* ---------- surah view ---------- */
function fmtT(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function miniOff() { $('#mini').classList.add('hidden'); }
function miniOn(txt, playing) { $('#mini').classList.remove('hidden'); $('#miniText').textContent = txt; $('#miniPlay').textContent = playing ? '⏸' : '▶'; }
$('#miniPlay').onclick = () => { if (Player.playing) Player.pause(); else Player.resume(); };
function miniTxt() { return Player.sur >= 0 ? Q[Player.sur].name.replace('سُورَةُ ', '') + ' · ' + REC[Player.rec].ar : ''; }

function surahView(s0) {
  if (!Q[s0]) { location.hash = '#/'; return; }
  const n = Q[s0].a.length;
  view.innerHTML = '';
  const h = document.createElement('h2'); h.className = 'title'; h.textContent = Q[s0].name;
  view.appendChild(h);
  const tools = document.createElement('div'); tools.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-bottom:10px;flex-wrap:wrap';
  const bPlay = document.createElement('button'); bPlay.className = 'btn ghost'; bPlay.textContent = '▶ تشغيل السورة';
  const bDl = document.createElement('button'); bDl.className = 'btn'; bDl.textContent = '⬇ تنزيل';
  const bFav = document.createElement('button'); bFav.className = 'btn'; bFav.textContent = isFav(s0) ? '★ في المفضلة' : '☆ مفضلة';
  tools.append(bPlay, bDl, bFav); view.appendChild(tools);
  const dlprog = document.createElement('div'); dlprog.className = 'progress hidden'; dlprog.innerHTML = '<i></i>';
  view.appendChild(dlprog);
  const ayBox = document.createElement('div');
  if (hasBas(s0)) { const b = document.createElement('div'); b.className = 'basmala'; b.textContent = Q[0].a[0]; ayBox.appendChild(b); }
  const rows = [];
  for (let a = 0; a < n; a++) {
    const d = document.createElement('div'); d.className = 'ayah';
    d.innerHTML = Q[s0].a[a] + ' <span class="mark">﴿' + (a + 1) + '﴾</span>';
    d.onclick = () => { if (Player.sur === s0) Player.seekItem((hasBas(s0) ? 1 : 0) + a); };
    rows.push(d); ayBox.appendChild(d);
  }
  view.appendChild(ayBox);
  const bar = document.createElement('div'); bar.className = 'playerbar hidden';
  bar.innerHTML = '<div class="pctrl"><button class="pbtn" id="pbPrev">⏭</button><button class="pbtn main" id="pbPlay">⏸</button><button class="pbtn" id="pbNext">⏮</button></div>' +
    '<div class="pmeta"><span id="pbCur">0:00</span><span id="pbInfo"></span><span id="pbState"></span></div>';
  view.appendChild(bar);

  bFav.onclick = () => { toggleFav(s0); bFav.textContent = isFav(s0) ? '★ في المفضلة' : '☆ مفضلة'; };
  bDl.onclick = async () => {
    bDl.disabled = true; dlprog.classList.remove('hidden');
    try {
      await downloadSurah(curReciter, s0, (d, t) => { dlprog.firstElementChild.style.width = (d / t * 100) + '%'; bDl.textContent = '⬇ ' + d + '/' + t; });
      toast('تم التنزيل للسماع بدون إنترنت');
    } catch (e) { toast('تعذر التنزيل، تحقق من الاتصال'); }
    bDl.disabled = false; bDl.textContent = '⬇ تنزيل'; setTimeout(() => dlprog.classList.add('hidden'), 1500);
  };

  function wire() {
    Player.onAyah = i => {
      rows.forEach(r => r.classList.remove('cur'));
      const ri = i - (hasBas(s0) ? 1 : 0);
      if (ri >= 0 && rows[ri]) { rows[ri].classList.add('cur'); rows[ri].scrollIntoView({block: 'center', behavior: 'smooth'}); }
    };
    Player.onTime = t => { $('#pbCur').textContent = fmtT(t); };
    Player.onState = st => {
      $('#pbPlay').textContent = st === 'playing' ? '⏸' : '▶';
      $('#pbState').textContent = st === 'ended' ? 'انتهت السورة' : '';
      miniOn(miniTxt(), st === 'playing');
    };
    Player.onProg = (d, t) => { $('#pbState').textContent = d < t ? 'يحمّل ' + d + '/' + t : ''; };
    Player.onErr = () => { toast('تعذر تحميل الصوت'); $('#pbState').textContent = 'خطأ في التحميل'; };
    $('#pbPlay').onclick = () => { if (Player.playing) Player.pause(); else if (Player.paused) Player.resume(); else start(0); };
    $('#pbNext').onclick = () => { if (Player.sur === s0 && Player.cur < Player.items.length - 1) Player.seekItem(Player.cur + 1); };
    $('#pbPrev').onclick = () => { if (Player.sur === s0 && Player.cur > 0) Player.seekItem(Player.cur - 1); };
  }

  function start(i) {
    bar.classList.remove('hidden');
    $('#pbInfo').textContent = REC[curReciter].ar;
    if (Player.sur !== s0 || Player.rec !== curReciter) Player.load(curReciter, s0);
    wire();
    Player.play(i);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({title: Q[s0].name, artist: REC[curReciter].ar, album: 'تِلاوة', artwork: [{src: 'img/icon512.png', sizes: '512x512'}]});
      navigator.mediaSession.setActionHandler('play', () => Player.resume());
      navigator.mediaSession.setActionHandler('pause', () => Player.pause());
    }
  }
  bPlay.onclick = () => start(0);

  if (Player.sur === s0 && Player.items.length) {
    bar.classList.remove('hidden');
    $('#pbInfo').textContent = REC[Player.rec].ar;
    wire();
    if (Player.cur >= 0) Player.onAyah(Player.cur);
  }
}
