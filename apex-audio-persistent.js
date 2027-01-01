/* APEX persistent audio (Fariss 2026-12-31): «الصوت بعد أطلع من محله بقيف
   عايز يكون شغال وأخش PDF» + «أو أي محل — الصوت يستمر في أي مكان داخل APEX».
   Root cause: the library audio element lived inside the routed #view and
   route cleanup paused it and revoked its blob URL. This service owns ONE
   audio element + an in-flow mini bar OUTSIDE #view (between #main and
   #bottomnav, never floating — Zolai stays the only floating button), so
   hash navigation to PDF/PPT/any section cannot destroy playback.
   v10.16 hardening (Fariss still reported stopping after leaving the file):
   playback INTENT (wantPlay) is tracked separately from the element state.
   A pause that lands inside the short route-change guard window with no
   intervening user gesture is treated as navigation cleanup damage and
   playback resumes; an explicit pause (mini bar, page button, keyboard,
   lock-screen) always wins and is never fought. Re-mounting the bar or
   re-attaching the element (DOM moves pause media in Chrome) also resumes.
   Returning to the foreground resumes if the system paused it while hidden
   and the user never asked to pause. */
(function () {
  'use strict';
  if (window.ApexPersistentAudio) return;
  var ar = function () { return (document.documentElement.lang || 'ar') !== 'en'; };
  var L = function (a, e) { return ar() ? a : e; };
  var fmt = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  var style = document.createElement('style');
  style.id = 'apex-persistent-audio-css';
  style.textContent = [
    'body.apex-audio-on #app{grid-template-rows:minmax(0,1fr) auto}',
    '#apex-audio-mini{grid-column:2;grid-row:2;display:none;align-items:center;gap:8px;padding:6px 12px;background:var(--surface,#fff);color:var(--text,#111);border-top:1px solid var(--border,#d1d5db);box-shadow:0 -4px 18px rgba(23,37,84,.10);min-height:58px;position:relative;z-index:60}',
    'body.apex-audio-on #apex-audio-mini{display:flex}',
    '#apex-audio-mini .aam-title{flex:1 1 auto;min-width:0;font-weight:800;font-size:.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:start;background:none;border:0;color:inherit;cursor:pointer;min-height:44px;padding:4px 2px;font-family:inherit}',
    '#apex-audio-mini .aam-time{flex:none;font-size:.78rem;opacity:.75;direction:ltr;font-variant-numeric:tabular-nums}',
    '#apex-audio-mini button.aam-b{flex:none;min-width:44px;min-height:44px;border-radius:12px;border:1px solid var(--border,#d1d5db);background:var(--surface2,#eef2f7);color:inherit;font-size:1rem;cursor:pointer;padding:4px 8px;font-family:inherit}',
    '#apex-audio-mini .aam-prog{position:absolute;inset-inline-start:0;top:-1px;height:3px;background:var(--accent,#6948CC);width:0}',
    '@media (max-width:900px),(orientation:portrait) and (max-width:1100px){',
    ' body.apex-audio-on #app{grid-template-rows:minmax(0,1fr) auto var(--bottom-h)}',
    ' #apex-audio-mini{grid-column:1;grid-row:2}#bottomnav{grid-row:3}',
    ' #apex-audio-mini .aam-time{display:none}}',
    '.focus-mode #apex-audio-mini{grid-column:1/-1}',
    'body.apex-kb-open #apex-audio-mini{display:none!important}'
  ].join('\n');
  document.head.appendChild(style);

  var audio = new Audio();
  audio.preload = 'metadata';
  audio.setAttribute('data-apex-persistent-audio', '1');

  var bar = document.createElement('div');
  bar.id = 'apex-audio-mini';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', L('مشغّل الصوت المستمر', 'Persistent audio player'));
  var prog = document.createElement('div'); prog.className = 'aam-prog';
  var titleBtn = document.createElement('button'); titleBtn.type = 'button'; titleBtn.className = 'aam-title';
  var timeLbl = document.createElement('span'); timeLbl.className = 'aam-time'; timeLbl.textContent = '0:00 / 0:00';
  var mkBtn = function (label, text, fn) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'aam-b';
    b.textContent = text; b.title = label; b.setAttribute('aria-label', label); b.onclick = fn; return b;
  };
  var backBtn = mkBtn(L('رجوع 10 ثوانٍ', 'Back 10 seconds'), '⟲10', function () { seekBy(-10); });
  var playBtn = mkBtn(L('تشغيل / إيقاف', 'Play / pause'), '▶', function () { toggle(); });
  var fwdBtn = mkBtn(L('تقدم 10 ثوانٍ', 'Forward 10 seconds'), '10⟳', function () { seekBy(10); });
  var closeBtn = mkBtn(L('إغلاق المشغّل', 'Close player'), '✕', function () { close(); });
  bar.append(prog, titleBtn, timeLbl, backBtn, playBtn, fwdBtn, closeBtn, audio);
  audio.style.display = 'none';

  var cur = null;        // {id,title,route,blob,url,ownUrl,onEnded}
  var listeners = new Set();
  var saveT = 0;
  var wantPlay = false;  // user intent: true from play until an explicit pause/close/ended
  var lastGestureAt = 0;
  var routeGuardStart = 0, routeGuardUntil = 0;
  var swapGuardStart = 0, swapGuardUntil = 0;
  var resumeTimers = [];

  function clearResume() { resumeTimers.forEach(clearTimeout); resumeTimers = []; }
  function resumeSoon(delay) {
    var t = setTimeout(function () {
      resumeTimers = resumeTimers.filter(function (x) { return x !== t; });
      if (cur && wantPlay && audio.paused && !audio.ended && !audio.error && audio.src)
        audio.play().catch(function () { /* autoplay policy: mini bar stays for a manual tap */ });
    }, delay || 0);
    resumeTimers.push(t);
  }
  function explicitPause() { wantPlay = false; clearResume(); audio.pause(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { lastGestureAt = Date.now(); }, { capture: true, passive: true });
  });

  function mount() {
    var app = document.getElementById('app');
    var nav = document.getElementById('bottomnav');
    if (!app) return false;
    /* Moving a playing media element in the DOM pauses it in Chrome
       (apex-split keepMediaPlaying exists for the same reason): repair
       any detachment of the bar/element and resume if it was playing. */
    var wasPlaying = !!(cur && wantPlay && !audio.ended);
    var moved = false;
    if (audio.parentNode !== bar) { bar.appendChild(audio); moved = true; }
    if (bar.parentNode !== app) { app.insertBefore(bar, nav || null); moved = true; }
    if (moved && wasPlaying) resumeSoon(30);
    return true;
  }
  function emit() { listeners.forEach(function (f) { try { f(audio, cur); } catch (e) { /* page gone */ } }); }
  function paint() {
    var on = !!cur && (cur.started || wantPlay || !audio.paused);
    document.body.classList.toggle('apex-audio-on', on);
    if (on) mount();
    titleBtn.textContent = on ? ('🎧 ' + (cur.title || L('صوت', 'Audio'))) : '';
    titleBtn.title = on ? L('فتح ملف الصوت', 'Open the audio file') : '';
    playBtn.textContent = audio.paused ? '▶' : '⏸';
    timeLbl.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
    prog.style.width = (audio.duration && isFinite(audio.duration)) ? Math.min(100, audio.currentTime / audio.duration * 100) + '%' : '0';
    emit();
  }
  function storageKey() { return cur ? 'apex-audio-pos:' + cur.id : ''; }
  function save() {
    if (!cur) return;
    try {
      localStorage.setItem(storageKey(), JSON.stringify({
        t: Math.round((audio.currentTime || 0) * 10) / 10,
        rate: audio.playbackRate || 1,
        title: cur.title || '', route: cur.route || ''
      }));
    } catch (e) { /* storage full/blocked: playback still continues */ }
  }
  function saved(id) {
    try { return JSON.parse(localStorage.getItem('apex-audio-pos:' + id) || 'null'); } catch (e) { return null; }
  }
  function mediaSession() {
    try {
      if (!('mediaSession' in navigator) || !window.MediaMetadata || !cur) return;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: cur.title || 'APEX 27', artist: 'APEX 27', album: 'APEX 27',
        artwork: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                  { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }]
      });
      navigator.mediaSession.setActionHandler('play', function () { wantPlay = true; audio.play().catch(function () {}); });
      navigator.mediaSession.setActionHandler('pause', function () { explicitPause(); });
      navigator.mediaSession.setActionHandler('seekbackward', function (d) { seekBy(-((d && d.seekOffset) || 10)); });
      navigator.mediaSession.setActionHandler('seekforward', function (d) { seekBy((d && d.seekOffset) || 10); });
      navigator.mediaSession.setActionHandler('seekto', function (d) { if (d && d.seekTime != null) audio.currentTime = d.seekTime; });
      navigator.mediaSession.setActionHandler('stop', function () { explicitPause(); });
    } catch (e) { /* unsupported browser */ }
  }
  function positionState() {
    try {
      var s = navigator.mediaSession;
      if (s && s.setPositionState && isFinite(audio.duration) && audio.duration > 0) {
        s.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate || 1,
          position: Math.min(Math.max(audio.currentTime || 0, 0), audio.duration) });
      }
      if (s) s.playbackState = !cur ? 'none' : (audio.paused ? 'paused' : 'playing');
    } catch (e) { /* ignore */ }
  }

  /* load({id,title,route,blob|url,autoplay,onEnded}) — same id keeps the
     live element, position and playing state untouched (returning to the
     audio page never restarts it); a different id swaps the source. The
     blob URL is owned here and revoked only on swap/close, never on
     navigation. onEnded lets multi-part players (audio lectures) chain
     parts through this one element instead of a page-owned element that
     route cleanup would kill. */
  function load(opts) {
    opts = opts || {};
    if (!opts.id) return audio;
    if (cur && cur.id === String(opts.id) && audio.src && !audio.error && !opts.force) {
      if (opts.title) cur.title = opts.title;
      if (opts.route) cur.route = opts.route;
      if (opts.blob) cur.blob = opts.blob;
      if (opts.onEnded) cur.onEnded = opts.onEnded;
      mount();
      paint();
      if (opts.autoplay) { wantPlay = true; if (audio.paused) audio.play().catch(function () {}); }
      return audio;
    }
    var same = cur && cur.id === String(opts.id);
    var keepT = same ? (audio.currentTime || 0) : 0;
    var keepRate = same ? (audio.playbackRate || 1) : 0;
    /* intent counts, not just the element: after a decode error the
       element is paused but the user never asked to stop */
    var wasPlaying = same && (wantPlay || !audio.paused);
    var wasStarted = same && cur.started;
    var keepOnEnded = opts.onEnded || (same ? cur.onEnded : null);
    save();
    var oldUrl = cur && cur.ownUrl ? cur.url : null;
    var url = opts.url || (opts.blob ? URL.createObjectURL(opts.blob) : '');
    cur = { id: String(opts.id), title: opts.title || (same ? cur.title : ''), route: opts.route || (same ? cur.route : ''),
            blob: opts.blob || (same ? cur.blob : null), url: url, ownUrl: !opts.url && !!opts.blob,
            started: !!wasStarted, altIndex: same ? (cur.altIndex || 0) : 0, onEnded: keepOnEnded || null };
    /* a src swap can fire a pause event: that is not user intent */
    swapGuardStart = Date.now(); swapGuardUntil = swapGuardStart + 2000;
    audio.src = url;
    var sv = saved(cur.id);
    audio.defaultPlaybackRate = keepRate || (sv && sv.rate) || 1;
    audio.playbackRate = keepRate || (sv && sv.rate) || 1;
    var restoreT = keepT > 1 ? keepT : (sv && sv.t > 1 ? sv.t : 0);
    if (restoreT > 1) {
      var restore = function () {
        audio.removeEventListener('loadedmetadata', restore);
        try { if (!audio.duration || restoreT < audio.duration - 2) audio.currentTime = restoreT; } catch (e) { /* ignore */ }
        paint();
      };
      audio.addEventListener('loadedmetadata', restore);
    }
    if (oldUrl && oldUrl !== url) setTimeout(function () { URL.revokeObjectURL(oldUrl); }, 0);
    mediaSession();
    mount();
    paint();
    if (opts.autoplay || wasPlaying) { wantPlay = true; audio.play().catch(function () {}); }
    else if (!same) { wantPlay = false; clearResume(); }
    return audio;
  }
  function toggle() {
    if (!cur) return;
    if (audio.paused) { wantPlay = true; audio.play().catch(function () {}); } else explicitPause();
  }
  function seekBy(sec) {
    if (!cur) return;
    try { audio.currentTime = Math.max(0, Math.min(audio.duration || 1e9, (audio.currentTime || 0) + sec)); } catch (e) { /* not ready */ }
    save(); paint();
  }
  function close() {
    save();
    wantPlay = false; clearResume(); routeGuardUntil = 0;
    try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) { /* ignore */ }
    if (cur && cur.ownUrl && cur.url) URL.revokeObjectURL(cur.url);
    cur = null;
    try { if (navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } } catch (e) { /* ignore */ }
    paint();
  }
  titleBtn.onclick = function () {
    if (cur && cur.route) location.hash = '#/' + String(cur.route).replace(/^#?\//, '');
  };

  ['loadedmetadata', 'durationchange', 'ratechange', 'seeked'].forEach(function (ev) {
    audio.addEventListener(ev, function () { save(); paint(); positionState(); });
  });
  audio.addEventListener('play', function () {
    wantPlay = true;
    if (cur) cur.started = true;
    mediaSession(); /* reclaim lock-screen controls: most recent player wins */
    save(); paint(); positionState();
  });
  audio.addEventListener('pause', function () {
    var now = Date.now();
    var appEl = document.getElementById('app');
    var detached = audio.parentNode !== bar || (appEl && bar.parentNode !== appEl);
    if (cur && wantPlay && !audio.ended && audio.error) {
      /* decode/network error paused the element: not intent; the error
         handler retries alternate MIME types and resumes by intent */
    } else if (cur && wantPlay && !audio.ended && detached) {
      /* something moved/detached the bar or element and Chrome paused it:
         repair the mount and resume */
      mount(); resumeSoon(60);
    } else if (cur && wantPlay && !audio.ended && document.hidden) {
      /* system paused it in the background: not intent (an explicit
         lock-screen pause clears wantPlay first); resume on return */
    } else if (cur && wantPlay && !audio.ended &&
        ((now <= routeGuardUntil && lastGestureAt < routeGuardStart) ||
         (now <= swapGuardUntil && lastGestureAt < swapGuardStart))) {
      /* pause landed during route cleanup / src swap with no user gesture
         after it started: damage, not intent — resume, keep wantPlay */
      resumeSoon(60); resumeSoon(700);
    } else if (!audio.ended) {
      wantPlay = false; clearResume();
    }
    save(); paint(); positionState();
  });
  audio.addEventListener('ended', function () {
    wantPlay = false; clearResume();
    var cb = cur && cur.onEnded;
    save(); paint(); positionState();
    if (cb) { try { cb(); } catch (e) { /* next-part chain failed; mini bar stays */ } }
  });
  /* Some containers lie about their MIME type: retry the same bytes under
     alternate audio types, preserving position/rate/playing state. */
  audio.addEventListener('error', function () {
    if (!cur || !cur.blob || !audio.error || (audio.error.code !== 3 && audio.error.code !== 4)) return;
    var alts = ['audio/mp4', 'audio/mpeg', 'audio/webm', 'audio/ogg', 'audio/aac', 'audio/wav', 'audio/3gpp', 'audio/flac']
      .filter(function (x) { return x !== (cur.blob.type || ''); });
    if ((cur.altIndex || 0) >= alts.length) { paint(); return; }
    var type = alts[cur.altIndex++];
    load({ id: cur.id, title: cur.title, route: cur.route, force: true,
           blob: new Blob([cur.blob], { type: type }) });
  });
  audio.addEventListener('timeupdate', function () {
    paint();
    var now = Date.now();
    if (now - saveT > 5000) { saveT = now; save(); positionState(); }
  });
  document.addEventListener('visibilitychange', function () {
    save(); positionState();
    /* system paused it while hidden and the user never asked to pause:
       resume on return (an explicit lock-screen pause clears wantPlay) */
    if (!document.hidden && cur && wantPlay && audio.paused && !audio.ended) resumeSoon(80);
    if (!document.hidden) paint();
  });
  window.addEventListener('pagehide', save);
  /* Route changes must never stop playback: repaint, repair the mount,
     and arm the guard so a cleanup pause right after navigation (PDF
     open included) is undone instead of silently killing the sound. */
  window.addEventListener('hashchange', function () {
    if (cur && wantPlay && !audio.ended) {
      routeGuardStart = Date.now(); routeGuardUntil = routeGuardStart + 1500;
      resumeSoon(350); resumeSoon(1200);
    }
    mount();
    paint();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.ApexPersistentAudio = {
    load: load, toggle: toggle, pause: explicitPause, seekBy: seekBy, close: close, paint: paint,
    closeIf: function (id) { if (cur && cur.id === String(id)) close(); },
    element: function () { return audio; },
    current: function () { return cur ? { id: cur.id, title: cur.title, route: cur.route, playing: !audio.paused, wantPlay: wantPlay } : null; },
    onUpdate: function (fn) { listeners.add(fn); fn(audio, cur); return function () { listeners.delete(fn); }; }
  };
})();
