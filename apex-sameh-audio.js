/* APEX 27 — Sameh Doss audio 1-14 background player (trial, DEVICE UNVERIFIED)
 * Fariss: «الصوت عايز يشتغل في الخلفية» + «قصدي صوت يكون شغال واطلع افتح ملف تاني».
 * ONE real <audio> element lives OUTSIDE #view (in the mini bar, a grid row
 * of #app), so navigating inside APEX / opening a PDF/PPT/sheet never
 * destroys it. The mini bar is in-flow (its own grid row between #main and
 * #bottomnav) — it covers nothing; Zolai stays the only floating button.
 * Outside the app: MediaSession metadata + handlers + setPositionState let
 * the OS keep it playing with screen off / app minimised where the browser
 * allows. A PWA cannot guarantee that on every phone/browser — honest note
 * is shown in the player. No wake lock on purpose: the screen must be able
 * to turn off while listening; visibilitychange only saves position.
 * Data guard: preload='none', src is set only on Fariss's play/seek press,
 * and the 5.99MB file is cached for offline ONLY on his download press
 * (Cache Storage 'apex-sameh-audio-v1', kept by the SW across updates;
 * never precached). */
(function () {
  'use strict';
  if (window.ApexSamehAudio) return;
  var SRC = 'audio/sameh-doss-1-14.opus';
  var CACHE = 'apex-sameh-audio-v1';
  var DUR = 1477; /* 24:37 measured */
  var SIZE = '5.99MB';
  var TITLE = 'شرح سامح دوز — Upper Limb ص1-14';
  var CHAPTERS = [
    { t: 0, label: 'صفحات 1-3', at: '0:00' },
    { t: 309, label: 'صفحات 4-6', at: '5:09' },
    { t: 640, label: 'صفحات 7-9', at: '10:40' },
    { t: 951, label: 'صفحات 10-11', at: '15:51' },
    { t: 1152, label: 'صفحات 12-14', at: '19:12' }
  ];
  var RATES = [0.75, 1, 1.25, 1.5, 2];
  var LS_POS = 'apex.sameh114.pos', LS_RATE = 'apex.sameh114.rate';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  function chapterAt(t) {
    var c = CHAPTERS[0];
    for (var i = 0; i < CHAPTERS.length; i++) if (t >= CHAPTERS[i].t) c = CHAPTERS[i];
    return c;
  }

  var css = document.createElement('style');
  css.textContent = [
    '.sah-entry{display:flex;align-items:center;gap:12px;width:100%;text-align:start;margin:0 0 14px;padding:14px 16px;border-radius:18px;border:1px solid var(--border,#e5e7eb);background:linear-gradient(135deg,var(--surface,#fff),rgba(13,148,136,.10));color:inherit;font:inherit;cursor:pointer;box-shadow:0 8px 24px rgba(20,16,60,.08)}',
    '.sah-entry .sah-ico{flex:0 0 48px;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(145deg,#0D9488,#134E4A);color:#fff;font-size:20px}',
    '.sah-entry b{display:block;font-size:1rem;line-height:1.45}.sah-entry small{display:block;opacity:.75;line-height:1.6}',
    /* mini bar: in-flow grid row of #app — covers no content, not floating */
    '#sah-mini{display:none;align-items:center;gap:8px;padding:6px 10px;background:var(--surface,#fff);border-top:1px solid var(--border,#e5e7eb);min-width:0}',
    'body.sah-mini-on #sah-mini{display:flex}',
    '#sah-mini .sah-mid{flex:1;min-width:0}',
    '#sah-mini .sah-t{font-weight:700;font-size:.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.4}',
    '#sah-mini .sah-sub{font-size:.72rem;opacity:.75;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#sah-mini button{flex:0 0 auto;min-width:44px;min-height:44px;border-radius:12px;border:1px solid var(--border,#e5e7eb);background:transparent;color:inherit;font-size:16px;cursor:pointer;padding:4px 8px}',
    '#sah-mini .sah-play{background:#0D9488;border-color:#0D9488;color:#fff;font-size:18px}',
    '#sah-mini-prog{position:absolute;top:0;inset-inline:0;height:3px;background:rgba(13,148,136,.18)}',
    '#sah-mini-prog i{display:block;height:100%;width:0;background:#0D9488}',
    '#sah-mini{position:relative}',
    /* phone: rows main / mini / bottomnav */
    '@media (max-width:900px),(orientation:portrait) and (max-width:1100px){',
    'body.sah-mini-on:not(.focus-mode):not(.anatomy-route) #app{grid-template-rows:minmax(0,1fr) auto var(--bottom-h)!important}',
    'body.sah-mini-on #main{grid-row:1}body.sah-mini-on #sah-mini{grid-row:2}body.sah-mini-on #bottomnav{grid-row:3!important}',
    'body.sah-mini-on.focus-mode #app,body.sah-mini-on.anatomy-route #app{grid-template-rows:minmax(0,1fr) auto!important}',
    'body.sah-mini-on.apex-kb-open:not(.focus-mode) #app{grid-template-rows:minmax(0,1fr) auto 0!important}}',
    /* desktop: mini spans the content column under #main, sidebar full height */
    '@media (min-width:901px) and (orientation:landscape){',
    'body.sah-mini-on #app{grid-template-rows:minmax(0,1fr) auto}',
    'body.sah-mini-on #sidebar{grid-row:1/3}body.sah-mini-on #main{grid-column:2;grid-row:1}',
    'body.sah-mini-on #sah-mini{grid-column:2;grid-row:2}}',
    /* full player */
    '#sah-full{position:fixed;inset:0;z-index:9000;background:var(--bg,#f6f7fb);color:inherit;overflow-y:auto;padding:16px 16px 40px;display:none}',
    '#sah-full.open{display:block}',
    '#sah-full .sah-wrap{max-width:560px;margin:0 auto;display:grid;gap:14px}',
    '#sah-full h2{margin:4px 0 0;font-size:1.25rem;line-height:1.5}',
    '#sah-full .sah-card{background:var(--surface,#fff);border:1px solid var(--border,#e5e7eb);border-radius:18px;padding:16px;display:grid;gap:12px}',
    '#sah-full button{font:inherit;cursor:pointer;border-radius:12px;border:1px solid var(--border,#e5e7eb);background:transparent;color:inherit;min-height:48px;padding:8px 14px}',
    '#sah-full .sah-big{width:76px;height:76px;border-radius:50%;background:#0D9488;border-color:#0D9488;color:#fff;font-size:30px;margin:0 auto}',
    '#sah-full .sah-row{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}',
    '#sah-full input[type=range]{width:100%;min-height:44px;accent-color:#0D9488}',
    '#sah-full .sah-times{display:flex;justify-content:space-between;font-size:.85rem;opacity:.8;direction:ltr}',
    '#sah-full .sah-ch{display:grid;gap:8px}',
    '#sah-full .sah-ch button{display:flex;justify-content:space-between;align-items:center;text-align:start}',
    '#sah-full .sah-ch button.on{border-color:#0D9488;background:rgba(13,148,136,.12);font-weight:700}',
    '#sah-full .sah-rate button.on{background:#0D9488;border-color:#0D9488;color:#fff;font-weight:700}',
    '#sah-full .sah-dl{background:#0D9488;border-color:#0D9488;color:#fff;font-weight:700;width:100%}',
    '#sah-full .sah-note{font-size:.85rem;line-height:1.8;opacity:.85}',
    '#sah-full .sah-status{font-size:.9rem;line-height:1.7;min-height:1.4em}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---- the one real audio element (never inside #view) ---- */
  var audio = document.createElement('audio');
  audio.id = 'sah-audio';
  audio.preload = 'none';
  audio.setAttribute('playsinline', '');
  audio.style.display = 'none';

  var state = {
    srcReady: false, blobUrl: null, downloaded: false, downloading: false,
    pendingSeek: null, wantPlay: false, lastSave: 0, fullOpen: false
  };
  var savedPos = parseFloat(lsGet(LS_POS) || '0') || 0;
  var savedRate = parseFloat(lsGet(LS_RATE) || '1') || 1;
  if (RATES.indexOf(savedRate) < 0) savedRate = 1;
  audio.playbackRate = savedRate;
  audio.defaultPlaybackRate = savedRate;

  /* ---- mini bar (in-flow) ---- */
  var mini = document.createElement('div');
  mini.id = 'sah-mini';
  mini.setAttribute('dir', 'rtl');
  mini.innerHTML =
    '<div id="sah-mini-prog"><i></i></div>' +
    '<button type="button" class="sah-play" data-sah="mini-play" aria-label="تشغيل / إيقاف">▶</button>' +
    '<div class="sah-mid"><div class="sah-t">' + TITLE + '</div>' +
    '<div class="sah-sub" data-sah="mini-sub">24:37</div></div>' +
    '<button type="button" data-sah="mini-expand" aria-label="فتح المشغل الكامل">⛶</button>' +
    '<button type="button" data-sah="mini-close" aria-label="إغلاق المشغل">✕</button>';
  mini.appendChild(audio);

  /* ---- full player ---- */
  var full = document.createElement('div');
  full.id = 'sah-full';
  full.setAttribute('dir', 'rtl');
  full.innerHTML =
    '<div class="sah-wrap">' +
    '<div class="sah-row" style="justify-content:flex-start"><button type="button" data-sah="back">→ رجوع — الصوت يستمر</button></div>' +
    '<h2>🎧 ' + TITLE + '</h2>' +
    '<div class="sah-note">المدة 24:37 · الحجم ' + SIZE + ' · شغّل واطلع افتح شيت أو PDF أو PPT داخل APEX والصوت يكمل، والشريط المصغر تحت يتحكم فيه.</div>' +
    '<div class="sah-card">' +
    '<div class="sah-status" data-sah="status"></div>' +
    '<input type="range" data-sah="seek" min="0" max="' + DUR + '" step="1" value="0" aria-label="شريط التقدم">' +
    '<div class="sah-times"><span data-sah="cur">0:00</span><span>24:37</span></div>' +
    '<div class="sah-row">' +
    '<button type="button" data-sah="fwd10" aria-label="تقديم 10 ثوانٍ">⏩ 10ث</button>' +
    '<button type="button" class="sah-big" data-sah="play" aria-label="تشغيل / إيقاف">▶</button>' +
    '<button type="button" data-sah="back10" aria-label="تأخير 10 ثوانٍ">10ث ⏪</button>' +
    '</div>' +
    '<div class="sah-row sah-rate" data-sah="rates">' +
    RATES.map(function (r) { return '<button type="button" data-rate="' + r + '">' + r + '×</button>'; }).join('') +
    '</div></div>' +
    '<div class="sah-card"><b>القفز لصفحات الشرح</b><div class="sah-ch">' +
    CHAPTERS.map(function (c) {
      return '<button type="button" data-ch="' + c.t + '"><span>' + c.label + '</span><span dir="ltr">' + c.at + '</span></button>';
    }).join('') +
    '</div></div>' +
    '<div class="sah-card">' +
    '<button type="button" class="sah-dl" data-sah="download">نزّل للاستماع دون اتصال ' + SIZE + '</button>' +
    '<div class="sah-note" data-sah="dl-note">التنزيل بضغطك فقط — ما في تنزيل تلقائي يأكل بياناتك. التشغيل قبل التنزيل يبثّ الصوت ويستهلك بيانات أثناء الاستماع؛ بعد التنزيل يعمل دون اتصال.</div>' +
    '<button type="button" data-sah="delete-dl" style="display:none">حذف النسخة المنزلة من الجهاز</button>' +
    '</div>' +
    '<div class="sah-note">الخلفية خارج التطبيق: عند تصغير APEX أو إطفاء الشاشة يستمر الصوت قدر ما يسمح متصفح هاتفك، وتظهر أزرار التحكم في إشعار الوسائط. بصراحة: تطبيق ويب (PWA) لا يضمن الخلفية الكاملة على كل هاتف/متصفح — جرّبها على هاتفك واحكم. داخل APEX التنقل وفتح ملف آخر لا يوقف الصوت.</div>' +
    '</div>';

  function $(sel, root) { return (root || document).querySelector(sel); }
  var el = {};
  function cacheEls() {
    el.miniPlay = $('[data-sah="mini-play"]', mini);
    el.miniSub = $('[data-sah="mini-sub"]', mini);
    el.miniProg = $('#sah-mini-prog i', mini);
    el.play = $('[data-sah="play"]', full);
    el.seek = $('[data-sah="seek"]', full);
    el.cur = $('[data-sah="cur"]', full);
    el.status = $('[data-sah="status"]', full);
    el.dl = $('[data-sah="download"]', full);
    el.dlNote = $('[data-sah="dl-note"]', full);
    el.delDl = $('[data-sah="delete-dl"]', full);
  }

  function pos() { return audio.currentTime || savedPos || 0; }
  function dur() { return (audio.duration && isFinite(audio.duration)) ? audio.duration : DUR; }
  function savePos(force) {
    var now = Date.now();
    if (!force && now - state.lastSave < 5000) return;
    state.lastSave = now;
    var t = audio.currentTime || 0;
    if (t > 0) { savedPos = t; lsSet(LS_POS, String(Math.floor(t))); }
  }
  function setStatus(msg) { if (el.status) el.status.textContent = msg || ''; }

  function paint() {
    var playing = !audio.paused && !audio.ended;
    var t = pos(), d = dur();
    if (el.play) el.play.textContent = playing ? '⏸' : '▶';
    if (el.miniPlay) el.miniPlay.textContent = playing ? '⏸' : '▶';
    if (el.cur) el.cur.textContent = fmt(t);
    if (el.seek && document.activeElement !== el.seek) el.seek.value = String(Math.floor(t));
    if (el.miniProg) el.miniProg.style.width = Math.min(100, (t / d) * 100) + '%';
    if (el.miniSub) el.miniSub.textContent = fmt(t) + ' / 24:37 · ' + chapterAt(t).label + (playing ? '' : ' · متوقف');
    var chs = full.querySelectorAll('[data-ch]');
    var cur = chapterAt(t);
    for (var i = 0; i < chs.length; i++) chs[i].classList.toggle('on', +chs[i].getAttribute('data-ch') === cur.t);
    var rts = full.querySelectorAll('[data-rate]');
    for (var j = 0; j < rts.length; j++) rts[j].classList.toggle('on', +rts[j].getAttribute('data-rate') === audio.playbackRate);
    if (state.fullOpen) setStatus((playing ? 'يُشغَّل الآن · ' : '') + cur.label + ' · ' + fmt(t) + ' من 24:37' +
      (state.downloaded ? ' · منزّل على الجهاز (دون اتصال)' : ''));
  }

  function mediaSession() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: TITLE, artist: 'سامح دوز — Upper Limb', album: 'APEX 27'
      });
      navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
      var handlers = {
        play: function () { play(); },
        pause: function () { audio.pause(); },
        seekbackward: function (d) { seekBy(-((d && d.seekOffset) || 10)); },
        seekforward: function (d) { seekBy((d && d.seekOffset) || 10); },
        seekto: function (d) { if (d && typeof d.seekTime === 'number') seekTo(d.seekTime); },
        stop: function () { audio.pause(); savePos(true); }
      };
      for (var k in handlers) {
        try { navigator.mediaSession.setActionHandler(k, handlers[k]); } catch (e) {}
      }
      if (navigator.mediaSession.setPositionState && audio.duration && isFinite(audio.duration)) {
        navigator.mediaSession.setPositionState({
          duration: audio.duration,
          playbackRate: audio.playbackRate,
          position: Math.min(audio.currentTime || 0, audio.duration)
        });
      }
    } catch (e) {}
  }

  function showMini(on) { document.body.classList.toggle('sah-mini-on', !!on); }

  function ensureSrc() {
    if (state.srcReady) return Promise.resolve();
    state.srcReady = true;
    var done = function (url) { audio.src = url; audio.playbackRate = savedRate; };
    if (!('caches' in window)) { done(SRC); return Promise.resolve(); }
    return caches.open(CACHE).then(function (c) { return c.match(SRC); }).then(function (hit) {
      if (hit) {
        state.downloaded = true;
        return hit.blob().then(function (b) {
          state.blobUrl = URL.createObjectURL(b);
          done(state.blobUrl);
        });
      }
      done(SRC);
    }).catch(function () { done(SRC); });
  }

  function applyPending() {
    if (state.pendingSeek != null && audio.readyState >= 1) {
      try { audio.currentTime = state.pendingSeek; } catch (e) {}
      state.pendingSeek = null;
    } else if (savedPos > 5 && savedPos < DUR - 10 && audio.readyState >= 1 && !state.resumed) {
      state.resumed = true;
      try { audio.currentTime = savedPos; } catch (e) {}
    }
  }

  function play() {
    state.wantPlay = true;
    showMini(true);
    ensureSrc().then(function () {
      applyPending();
      var p = audio.play();
      if (p && p.catch) p.catch(function () {
        setStatus('تعذّر التشغيل — لو ما نزّلت الصوت، تحتاج اتصالاً أول مرة. نزّله بزر التنزيل (' + SIZE + ') ليعمل دون اتصال.');
        paint();
      });
    });
  }
  function toggle() {
    if (audio.paused || audio.ended) {
      if (audio.ended) { state.pendingSeek = 0; savedPos = 0; }
      play();
    } else { state.wantPlay = false; audio.pause(); }
  }
  function seekTo(t) {
    t = Math.max(0, Math.min(DUR - 1, t));
    savedPos = t; lsSet(LS_POS, String(Math.floor(t)));
    showMini(true);
    if (!state.srcReady || audio.readyState < 1) {
      state.pendingSeek = t;
      ensureSrc().then(function () { applyPending(); paint(); });
    } else {
      try { audio.currentTime = t; } catch (e) { state.pendingSeek = t; }
    }
    paint(); mediaSession();
  }
  function seekBy(d) { seekTo(pos() + d); }

  function refreshDownloaded() {
    if (!('caches' in window)) { paintDl(); return Promise.resolve(false); }
    return caches.open(CACHE).then(function (c) { return c.match(SRC); }).then(function (hit) {
      state.downloaded = !!hit; paintDl(); paint();
      return state.downloaded;
    }).catch(function () { paintDl(); return false; });
  }
  function paintDl() {
    if (!el.dl) return;
    if (state.downloading) return;
    if (state.downloaded) {
      el.dl.textContent = '✓ منزّل على الجهاز — يعمل دون اتصال (' + SIZE + ')';
      el.dl.disabled = true;
      if (el.delDl) el.delDl.style.display = '';
    } else {
      el.dl.textContent = 'نزّل للاستماع دون اتصال ' + SIZE;
      el.dl.disabled = false;
      if (el.delDl) el.delDl.style.display = 'none';
    }
  }

  function download() {
    if (state.downloading || state.downloaded) return;
    if (!('caches' in window)) { setStatus('متصفحك لا يدعم التخزين دون اتصال هنا.'); return; }
    state.downloading = true;
    el.dl.disabled = true;
    el.dl.textContent = 'جارٍ التنزيل… 0%';
    fetch(SRC).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var total = parseInt(res.headers.get('content-length') || '5990916', 10) || 5990916;
      if (!res.body || !res.body.getReader) return res.blob();
      var reader = res.body.getReader(), chunks = [], got = 0;
      var step = function () {
        return reader.read().then(function (r) {
          if (r.done) return new Blob(chunks, { type: 'audio/ogg' });
          chunks.push(r.value); got += r.value.length;
          el.dl.textContent = 'جارٍ التنزيل… ' + Math.min(100, Math.round(got / total * 100)) + '% (' + SIZE + ')';
          return step();
        });
      };
      return step();
    }).then(function (blob) {
      return caches.open(CACHE).then(function (c) {
        return c.put(SRC, new Response(blob, {
          headers: { 'Content-Type': 'audio/ogg', 'Content-Length': String(blob.size) }
        }));
      });
    }).then(function () {
      state.downloading = false; state.downloaded = true;
      paintDl(); paint();
      setStatus('تم التنزيل ✓ الصوت الآن على جهازك ويعمل دون اتصال.');
    }).catch(function (err) {
      state.downloading = false; paintDl();
      setStatus('تعذّر التنزيل (' + String(err && err.message || err) + ') — تحقق من الاتصال وحاول تاني. ما اتنزّل شيء.');
    });
  }

  function openFull() {
    state.fullOpen = true;
    full.classList.add('open');
    refreshDownloaded();
    paint();
    if (savedPos > 5 && audio.paused && !state.srcReady) {
      setStatus('موضعك المحفوظ ' + fmt(savedPos) + ' — اضغط تشغيل ويكمل من هناك.');
    }
  }
  function closeFull() {
    state.fullOpen = false;
    full.classList.remove('open');
    if (state.srcReady || !audio.paused) showMini(true);
    paint();
  }

  /* ---- entry card on home / library (in-flow, no floating button) ---- */
  function route() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    return h.split(/[/?]/)[0] || 'home';
  }
  function injectEntry() {
    var r = route();
    if (r !== 'home' && r !== 'library' && r !== '') return;
    if ((location.hash || '').indexOf('/doc/') >= 0) return;
    var view = document.getElementById('view');
    if (!view || view.querySelector('.sah-entry')) return;
    if (!view.firstChild) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sah-entry';
    b.setAttribute('dir', 'rtl');
    var resume = savedPos > 5 ? ' · يكمل من ' + fmt(savedPos) : '';
    b.innerHTML = '<span class="sah-ico">🎧</span><span style="min-width:0">' +
      '<b>' + TITLE + '</b>' +
      '<small>صوت يشتغل وانت تفتح ملف تاني داخل APEX · 24:37 · ' + SIZE + resume + '</small></span>';
    b.addEventListener('click', openFull);
    view.insertBefore(b, view.firstChild);
  }

  function wire() {
    cacheEls();
    mini.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-sah]'); if (!btn) return;
      var a = btn.getAttribute('data-sah');
      if (a === 'mini-play') toggle();
      else if (a === 'mini-expand') openFull();
      else if (a === 'mini-close') {
        state.wantPlay = false; audio.pause(); savePos(true); showMini(false); paint();
      }
    });
    full.addEventListener('click', function (e) {
      var ch = e.target.closest('[data-ch]');
      if (ch) { seekTo(+ch.getAttribute('data-ch')); if (audio.paused) play(); return; }
      var rt = e.target.closest('[data-rate]');
      if (rt) {
        savedRate = +rt.getAttribute('data-rate');
        audio.playbackRate = savedRate; audio.defaultPlaybackRate = savedRate;
        lsSet(LS_RATE, String(savedRate)); paint(); mediaSession(); return;
      }
      var btn = e.target.closest('[data-sah]'); if (!btn) return;
      var a = btn.getAttribute('data-sah');
      if (a === 'play') toggle();
      else if (a === 'back') closeFull();
      else if (a === 'fwd10') seekBy(10);
      else if (a === 'back10') seekBy(-10);
      else if (a === 'download') download();
      else if (a === 'delete-dl') {
        if ('caches' in window) caches.open(CACHE).then(function (c) { return c.delete(SRC); })
          .then(function () { state.downloaded = false; paintDl(); paint(); });
      }
    });
    el.seek.addEventListener('input', function () {
      if (el.cur) el.cur.textContent = fmt(+el.seek.value);
    });
    el.seek.addEventListener('change', function () { seekTo(+el.seek.value); });

    audio.addEventListener('play', function () { showMini(true); paint(); mediaSession(); });
    audio.addEventListener('pause', function () { savePos(true); paint(); mediaSession(); });
    audio.addEventListener('ended', function () {
      savedPos = 0; lsSet(LS_POS, '0'); paint(); mediaSession();
      setStatus('خلص الشرح ✓ اضغط تشغيل للبدء من الأول.');
    });
    audio.addEventListener('loadedmetadata', function () { applyPending(); paint(); mediaSession(); });
    audio.addEventListener('timeupdate', function () { savePos(false); paint(); });
    audio.addEventListener('seeked', function () { savePos(true); paint(); mediaSession(); });
    audio.addEventListener('ratechange', function () { paint(); mediaSession(); });
    audio.addEventListener('error', function () {
      if (!state.srcReady) return;
      setStatus(state.downloaded
        ? 'تعذّر تشغيل النسخة المنزلة — احذفها ونزّلها تاني.'
        : 'تعذّر الوصول للصوت — لو دون اتصال، نزّله أولاً بزر التنزيل (' + SIZE + ').');
      paint();
    });
    document.addEventListener('visibilitychange', function () {
      /* screen off / app minimised: save position, refresh MediaSession,
         never pause — the browser decides how far background audio goes. */
      savePos(true); mediaSession(); paint();
    });
    window.addEventListener('pagehide', function () { savePos(true); });
    window.addEventListener('hashchange', function () { setTimeout(injectEntry, 350); });
  }

  function mount() {
    var app = document.getElementById('app');
    var nav = document.getElementById('bottomnav');
    if (app && nav) app.insertBefore(mini, nav);
    else if (app) app.appendChild(mini);
    else document.body.appendChild(mini);
    document.body.appendChild(full);
    wire();
    paint(); paintDl();
    refreshDownloaded();
    injectEntry();
    var view = document.getElementById('view');
    if (view && 'MutationObserver' in window) {
      var t = null;
      new MutationObserver(function () {
        clearTimeout(t); t = setTimeout(injectEntry, 250);
      }).observe(view, { childList: true });
    }
    /* if a previous session left a position, mini stays hidden until play —
       entry card on home/library shows the resume point. */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.ApexSamehAudio = {
    open: openFull, close: closeFull, toggle: toggle, play: play,
    seekTo: seekTo, download: download,
    audio: audio, chapters: CHAPTERS, duration: DUR, src: SRC, cacheName: CACHE,
    state: function () {
      return {
        paused: audio.paused, currentTime: audio.currentTime || 0,
        rate: audio.playbackRate, downloaded: state.downloaded,
        miniOn: document.body.classList.contains('sah-mini-on'),
        fullOpen: state.fullOpen, savedPos: savedPos
      };
    }
  };
})();
