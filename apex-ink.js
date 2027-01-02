/* APEX v10+ — pen & eraser for players/readers/paper (Fariss:
   «في زر بشغل القلم وزر بشغل المساحة في المشغلات والورق»).
   Clear Arabic icon+text buttons; draw with finger/mouse/stylus over
   PDF/PPT pages, images, paused video and a blank paper sheet.
   Strokes are normalized, saved locally per file+page/time, redrawn on
   return. Tools off = overlay ignores pointer, player/scroll untouched.
   Zero network. */
(function () {
  'use strict';
  if (window.__apexInk) return; window.__apexInk = true;
  const LS = 'apex-ink-v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } };
  const save = (d) => { try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) {} };
  let mode = 'off'; // off | pen | marker | eraser
  let undoStack = []; // snapshots before clear/erase (never lose ink by one tap)
  let color = '#d32f2f', width = 3;
  let target = null, key = '', strokes = [], drawing = null, paper = false;

  const css = document.createElement('style');
  css.textContent = `
  #apex-ink-bar{position:relative;display:none;flex-direction:row;flex-wrap:wrap;gap:6px;align-items:center;font-family:inherit;max-width:100%}
  
  #apex-ink-bar.on{display:flex}
  #apex-ink-bar button{min-height:40px;padding:6px 10px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--surface,#fff);color:var(--text,#111);font-size:15px;font-weight:700;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.18);text-align:start}
  #apex-ink-bar button.act{background:var(--accent,#172B3A);color:#fff}
  #apex-ink-tools{display:none;flex-direction:column;gap:6px;position:absolute;inset-inline-start:0;bottom:calc(100% + 6px);z-index:60;width:min(300px,calc(100vw - 20px));max-height:min(70dvh,520px);overflow-y:auto;overscroll-behavior:contain;padding:8px;background:var(--surface,#fff);border:1px solid var(--border,#ccc);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);box-sizing:border-box}
  
  @media(max-height:600px){#apex-ink-tools{max-height:calc(100dvh - 120px)}}
  #apex-ink-tools>*{flex:0 0 auto}
  #apex-ink-tools.on{display:flex}
  .apex-ink-row{display:flex;gap:6px}
  .apex-ink-row button{flex:1;text-align:center!important;padding:8px 6px!important}
  .apex-ink-sw{width:34px;height:34px;min-height:34px!important;border-radius:50%!important;padding:0!important}
  .apex-ink-sw.act{outline:3px solid var(--accent,#172B3A);outline-offset:2px}
  #apex-ink-cv{position:fixed;z-index:2147482999;pointer-events:none;touch-action:none}
  #apex-ink-cv.act{pointer-events:auto;cursor:crosshair}
  #apex-ink-paper{position:fixed;inset:56px 10px calc(76px + env(safe-area-inset-bottom,0px)) 10px;z-index:2147482998;background:#fffdf4;border:1px solid var(--border,#ddd);border-radius:14px;display:none;box-shadow:0 8px 30px rgba(0,0,0,.2)}
  #apex-ink-paper.on{display:block}
  #apex-ink-wheel-wrap{display:none;flex-direction:column;gap:6px;align-items:center;background:var(--surface,#fff);border:1px solid var(--border,#ccc);border-radius:14px;padding:10px;box-shadow:0 4px 16px rgba(0,0,0,.18)}
  #apex-ink-wheel-wrap.on{display:flex}
  #apex-ink-wheel{width:min(180px,62vw,38dvh);height:min(180px,62vw,38dvh);border-radius:50%;cursor:crosshair;touch-action:none;border:2px solid var(--border,#ccc);background:radial-gradient(circle,#fff 0%,rgba(255,255,255,0) 70%),conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)}
  #apex-ink-light{width:min(180px,62vw);min-height:32px}
  #apex-ink-preview{display:flex;align-items:center;gap:8px;font-weight:700}
  #apex-ink-preview i{width:34px;height:34px;border-radius:50%;border:2px solid var(--border,#ccc);display:block}
  .apex-ink-recent{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}`;
  document.head.appendChild(css);

  const bar = document.createElement('div'); bar.id = 'apex-ink-bar';
  bar.innerHTML = `
    <div id="apex-ink-tools">
      <div class="apex-ink-row" role="group" aria-label="ألوان القلم">
        ${['#d32f2f', '#1565c0', '#2e7d32', '#111111', '#f9a825'].map((c) => `<button class="apex-ink-sw" data-c="${c}" style="background:${c}" aria-label="لون ${c}"></button>`).join('')}
      </div>
      <button data-a="wheel" aria-expanded="false">🎨 دائرة الألوان — أي لون</button>
      <div id="apex-ink-wheel-wrap">
        <canvas id="apex-ink-wheel" width="180" height="180" aria-label="دائرة الألوان: المس أي موضع لاختيار لونه"></canvas>
        <label>الإضاءة <input id="apex-ink-light" type="range" min="10" max="90" value="50" aria-label="إضاءة اللون"></label>
        <div id="apex-ink-preview"><i></i><span></span></div>
        <div class="apex-ink-recent" aria-label="آخر ألوان مستخدمة"></div>
      </div>
      <div class="apex-ink-row" role="group" aria-label="سماكة القلم">
        ${[2, 4, 8].map((w) => `<button data-w="${w}" aria-label="سماكة ${w}">${'━'.repeat(w > 4 ? 3 : w > 2 ? 2 : 1)}</button>`).join('')}
      </div>
      <div class="apex-ink-row">
        <button data-a="undo">↩ تراجع</button>
        <button data-a="clear">🗑 مسح الكل</button>
      </div>
      <button data-a="paper">📄 ورقة ملاحظات</button>
      <button data-a="stop">✕ إيقاف الأدوات</button>
    </div>
    <button data-a="eraser" aria-pressed="false">🧽 المسّاحة</button>
    <button data-a="marker" aria-pressed="false">🖍 التظليل</button>
    <button data-a="pen" aria-pressed="false">✏️ القلم</button>`;
  document.body.appendChild(bar);
  const paperEl = document.createElement('div'); paperEl.id = 'apex-ink-paper'; document.body.appendChild(paperEl);
  const cv = document.createElement('canvas'); cv.id = 'apex-ink-cv'; document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const tools = bar.querySelector('#apex-ink-tools');
  // Colour wheel: angle = hue, distance from centre = saturation,
  // slider = lightness, so literally any colour can be generated.
  let hue = 0, sat = 65, light = 50;
  const wheelWrap = bar.querySelector('#apex-ink-wheel-wrap');
  const wheel = bar.querySelector('#apex-ink-wheel');
  const lightIn = bar.querySelector('#apex-ink-light');
  const preview = bar.querySelector('#apex-ink-preview');
  const recentEl = bar.querySelector('.apex-ink-recent');
  const hslHex = (h, s2, l) => {
    s2 /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s2 * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  };
  const recent = () => { try { return JSON.parse(localStorage.getItem('apex-ink-recent') || '[]'); } catch (e) { return []; } };
  function drawWheel() {
    const c = wheel.getContext('2d'), R = 90;
    c.clearRect(0, 0, 180, 180);
    const rad = (hue - 90) * Math.PI / 180, rr = sat / 100 * R;
    const x = R + Math.cos(rad) * rr, y = R + Math.sin(rad) * rr;
    c.beginPath(); c.arc(x, y, 10, 0, 7); c.fillStyle = color; c.fill();
    c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
    c.lineWidth = 1; c.strokeStyle = '#333'; c.stroke();
  }
  function renderRecent() {
    recentEl.innerHTML = recent().map((c) => `<button class="apex-ink-sw" data-c="${c}" style="background:${c}" aria-label="لون أخير ${c}"></button>`).join('');
  }
  function setColor(c, remember) {
    color = c;
    preview.querySelector('i').style.background = c;
    preview.querySelector('span').textContent = c;
    bar.querySelectorAll('.apex-ink-sw').forEach((x) => x.classList.toggle('act', x.dataset.c === c));
    drawWheel();
    if (remember) {
      const r = [c, ...recent().filter((x) => x !== c)].slice(0, 8);
      try { localStorage.setItem('apex-ink-recent', JSON.stringify(r)); } catch (e) {}
      renderRecent();
    }
  }
  function pickWheel(e) {
    const r = wheel.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    hue = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
    sat = Math.min(100, Math.hypot(dx, dy) / (r.width / 2) * 100);
    setColor(hslHex(hue, sat, light), false);
  }
  let picking = false;
  wheel.addEventListener('pointerdown', (e) => { picking = true; wheel.setPointerCapture(e.pointerId); pickWheel(e); e.preventDefault(); });
  wheel.addEventListener('pointermove', (e) => { if (picking) pickWheel(e); });
  wheel.addEventListener('pointerup', () => { picking = false; setColor(color, true); if (mode !== 'pen') setMode('pen'); });
  lightIn.addEventListener('input', () => { light = +lightIn.value; setColor(hslHex(hue, sat, light), false); });
  lightIn.addEventListener('change', () => setColor(color, true));
  renderRecent();

  function findTarget() {
    if (paper) return paperEl;
    const cands = [...document.querySelectorAll('video, .pdf-page, .ppt-page, .ppt-slide-box, .pdf-pages canvas, img')];
    let best = null, bestArea = 0;
    for (const el of cands) {
      const r = el.getBoundingClientRect();
      if (r.width < 160 || r.height < 120) continue;
      const visW = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
      const visH = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (visW <= 0 || visH <= 0) continue;
      const area = visW * visH;
      if (area > bestArea) { bestArea = area; best = el; }
    }
    return best;
  }
  function makeKey(el) {
    const route = location.hash || '#/';
    if (paper) return route + '|paper';
    const pageIn = document.querySelector('.pdf-page-input');
    let loc = '';
    if (el.tagName === 'VIDEO') loc = 't' + Math.floor(el.currentTime || 0);
    else if (el.dataset && el.dataset.n) loc = 'p' + el.dataset.n;
    else if (pageIn) loc = 'p' + pageIn.value;
    const src = el.currentSrc || el.src || el.className || el.tagName;
    return route + '|' + String(src).slice(0, 80) + '|' + loc;
  }
  let quotaWarned = false;
  function persist() {
    const d = load();
    if (strokes.length) d[key] = strokes; else delete d[key];
    try { localStorage.setItem(LS, JSON.stringify(d)); }
    catch (e) { if (!quotaWarned) { quotaWarned = true; alert('مساحة التخزين المحلية امتلأت — آخر خطوط قد لا تُحفظ. امسح خطوط صفحات قديمة.'); } }
  }
  const snapshot = () => { undoStack.push(JSON.stringify(strokes)); if (undoStack.length > 20) undoStack.shift(); };
  function redraw() {
    if (!target || (mode === 'off' && !paper && !strokes.length)) { cv.style.display = 'none'; return; }
    const r = target.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) { cv.style.display = 'none'; return; }
    cv.style.display = 'block';
    cv.style.left = r.left + 'px'; cv.style.top = r.top + 'px';
    cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    const dpr = Math.min(devicePixelRatio || 1, window.APEX_LITE ? 1.5 : 2);
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const s of strokes) {
      if (!s.pts.length) continue;
      ctx.globalAlpha = s.m ? 0.35 : 1; /* marker: text stays readable under highlight */
      ctx.strokeStyle = s.c; ctx.lineWidth = s.w * dpr;
      ctx.beginPath();
      s.pts.forEach(([x, y], i) => i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] * W + 0.1, s.pts[0][1] * H + 0.1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  let lastSig = '';
  function sync() {
    /* perf root (Fariss buttons hang): pen is off in the anatomy viewer —
       never scan every img/canvas with layout reads there. */
    if (mode === 'off' && !paper && document.body.classList.contains('anatomy-route')) {
      bar.classList.remove('on'); cv.style.display = 'none'; target = null; return;
    }
    /* perf: reuse cached target while connected+visible; findTarget scans
       every video/img/canvas with layout reads, so run it only when the
       cached one is gone. Skip redraw when geometry+strokes unchanged. */
    let t = (target && target.isConnected) ? target : null;
    if (t && !paper) { const r = t.getBoundingClientRect(); if (r.width < 160 || r.height < 120 || r.bottom <= 0 || r.top >= innerHeight) t = null; }
    if (!t) t = findTarget();
    if (!t && !paper && mode !== 'off') { mode = 'off'; tools.classList.remove('on'); cv.classList.remove('act');
      bar.querySelectorAll('[aria-pressed]').forEach((b) => { b.classList.remove('act'); b.setAttribute('aria-pressed', 'false'); }); }
    /* Fariss 2026-12-28: pen/eraser never float over the screen; they live
       inside the player/reader toolbar only, hidden when no toolbar. */
    let dock = null;
    if (t && !paper) {
      const host = t.closest('.vp-stage, .pdf-viewer, .ppt-viewer, .reader, [class*="player"], [class*="reader"]') || document;
      dock = host.querySelector('.vp-controls, .pdf-toolbar, .ppt-toolbar, .reader-toolbar, [class*="toolbar"]');
    }
    /* Fariss 2027-01-01: in the video player the pen buttons join the
       one shared compact tools row instead of their own stacked row. */
    if (dock && dock.classList && dock.classList.contains('vp-controls')) {
      let toolsRow = dock.querySelector('.vp-tools-row');
      if (!toolsRow) { toolsRow = document.createElement('div'); toolsRow.className = 'vp-tools-row'; dock.appendChild(toolsRow); }
      dock = toolsRow;
    }
    if (dock && bar.parentElement !== dock) dock.appendChild(bar);
    bar.classList.toggle('on', !!dock || paper);
    if (!dock && !paper && mode !== 'off') { mode='off'; tools.classList.remove('on'); cv.classList.remove('act'); }
    if (t !== target) { target = t; lastSig = ''; }
    if (target) {
      const k = makeKey(target);
      if (k !== key) { key = k; strokes = load()[key] || []; undoStack = []; lastSig = ''; }
    }
    if (!target) { redraw(); return; }
    const r = target.getBoundingClientRect();
    const sig = [key, mode, paper, strokes.length,
      strokes.length ? strokes[strokes.length - 1].pts.length : 0,
      Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)].join('|');
    if (sig === lastSig) return; // idle tick: zero canvas work
    lastSig = sig;
    redraw();
  }
  function setMode(m) {
    mode = mode === m ? 'off' : m;
    if (mode === 'off') paper = false, paperEl.classList.remove('on');
    tools.classList.toggle('on', mode !== 'off');
    cv.classList.toggle('act', mode !== 'off');
    bar.querySelector('[data-a="pen"]').classList.toggle('act', mode === 'pen');
    bar.querySelector('[data-a="marker"]').classList.toggle('act', mode === 'marker');
    bar.querySelector('[data-a="eraser"]').classList.toggle('act', mode === 'eraser');
    bar.querySelector('[data-a="pen"]').setAttribute('aria-pressed', mode === 'pen');
    bar.querySelector('[data-a="marker"]').setAttribute('aria-pressed', mode === 'marker');
    bar.querySelector('[data-a="eraser"]').setAttribute('aria-pressed', mode === 'eraser');
    sync();
  }
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { setColor(b.dataset.c, true); if (mode !== 'pen' && mode !== 'marker') setMode('pen'); return; }
    if (b.dataset.w) { width = +b.dataset.w; return; }
    const a = b.dataset.a;
    if (a === 'pen' || a === 'marker' || a === 'eraser') setMode(a);
    else if (a === 'stop') { mode = 'pen'; setMode('pen'); }
    else if (a === 'undo') {
      if (undoStack.length) strokes = JSON.parse(undoStack.pop()); else strokes.pop();
      persist(); redraw();
    }
    else if (a === 'clear') { if (strokes.length) { snapshot(); strokes = []; persist(); redraw(); } }
    else if (a === 'wheel') { const on = wheelWrap.classList.toggle('on'); b.setAttribute('aria-expanded', on); if (on) { setColor(color, false); } }
    else if (a === 'paper') { paper = !paper; paperEl.classList.toggle('on', paper); target = null; key = ''; sync(); }
  });
  setColor(color, false);

  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.addEventListener('pointerdown', (e) => {
    if (mode === 'off') return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    if (target && target.tagName === 'VIDEO' && !target.paused) target.pause();
    if (mode === 'pen' || mode === 'marker') {
      drawing = { c: color, w: mode === 'marker' ? Math.max(12, width * 5) : width, m: mode === 'marker' ? 1 : 0, pts: [pos(e)] };
      strokes.push(drawing);
    } else { snapshot(); drawing = 'erase'; }
    eraseAt(e); redraw();
  });
  function eraseAt(e) {
    if (mode !== 'eraser') return;
    const [x, y] = pos(e), rad = 0.035;
    const before = strokes.length;
    strokes = strokes.filter((s) => !s.pts.some(([px, py]) => Math.hypot(px - x, py - y) < rad));
    if (strokes.length !== before) { persist(); redraw(); }
  }
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    if (drawing === 'erase') eraseAt(e);
    else {
      const p = pos(e), last = drawing.pts[drawing.pts.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.0025) return; /* thin points: lighter save + redraw on weak phones */
      drawing.pts.push(p); redraw();
    }
  });
  const end = () => { if (drawing && drawing !== 'erase') persist(); drawing = null; };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);

  let ticking = false;
  const loop = () => { if (document.hidden || ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; sync(); }); };
  addEventListener('scroll', loop, true);
  addEventListener('resize', loop);
  addEventListener('hashchange', () => { target = null; lastSig = ''; loop(); });
  /* perf: no MutationObserver on the whole DOM (v5.252 freeze lesson) */
  document.addEventListener('click', loop, true);
  document.addEventListener('visibilitychange', loop);
  setInterval(loop, 4000); /* batt: backstop only */
  sync();
  window.__apexInkApi = { setMode, get mode() { return mode; }, get strokes() { return strokes; }, get key() { return key; } };
})();
