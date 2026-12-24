/* APEX 27 v5.349 — Fariss: «ألغِ الكل: خريطة واحدة مركزها APEX بكل
   الأزرار وتفرعاتها، ملء شاشة تلقائي وزر يرجع الشريط».
   ONE map replaces the «المزيد» sheet: center = APEX 27, every button is a
   branch/sub-branch, tapping a node goes there. Opening the map goes
   fullscreen automatically (overlay + requestFullscreen where allowed,
   bottom bar hidden); the «إرجاع الشريط» button exits fullscreen, closes
   the map and brings the bottom bar back. No feature is deleted — every
   screen stays reachable from its node. DEVICE UNVERIFIED. */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.document) return;
  var ar = function () { return (document.documentElement.lang || 'ar') !== 'en'; };
  var L = function (a, e) { return ar() ? a : e; };

  function route(r) { return function () { location.hash = '#/' + r; }; }
  function gen(kind) {
    return function () { if (window.ApexGenerate) window.ApexGenerate.open(kind, {}); };
  }
  /* The whole app as one tree: [labelAr, labelEn, action|null, children] */
  function tree() {
    return ['APEX 27', 'APEX 27', null, [
      ['اليوم', 'Today', route('home'), [
        ['خطة اليوم', 'Today plan', route('today'), []],
        ['خطة الدراسة والمهام', 'Study plan & tasks', route('planner'), []],
        ['مؤقت التركيز', 'Focus timer', route('pomodoro'), []],
        ['الإحصائيات', 'Statistics', route('stats'), []]
      ]],
      ['المكتبة', 'Library', route('library'), [
        ['بحث', 'Search', route('search'), []],
        ['الملاحظات', 'Notes', route('notes'), []]
      ]],
      ['المراجعة', 'Review', route('flashcards'), [
        ['بطاقات المراجعة', 'Flashcards', route('flashcards'), []],
        ['الامتحانات وبنك الأسئلة', 'Exams & question bank', route('exams'), []]
      ]],
      ['Mind Studio', 'Mind Studio', route('mindstudio'), [
        ['خرائطي وقوالبها', 'My maps & templates', route('mindstudio'), []],
        ['🧠 توليد خريطة بزولاي/Gemini', 'Generate map (Muse/Gemini)', gen('mindmap'), []]
      ]],
      ['تعلّم', 'Learn', null, [
        ['التشريح ثلاثي الأبعاد', '3D Anatomy', route('anatomy'), []],
        ['تسجيل المحاضرات', 'Lecture recording', route('lectures'), []],
        ['الشرح الصوتي', 'Audio explanation', route('audiolec'), []],
        ['ترجمة الفيديو', 'Video translation', route('videotr'), []],
        ['الخريطة المعرفية', 'Knowledge map', route('brain'), []]
      ]],
      ['✨ التوليد', 'Generate', null, [
        ['📊 عرض PPT كامل', 'Complete PPT', gen('ppt'), []],
        ['🗂️ بطاقات مراجعة', 'Flashcards', gen('cards'), []],
        ['✔️ أسئلة امتحان', 'Exam questions', gen('questions'), []],
        ['🧠 خريطة ذهنية', 'Mind map', gen('mindmap'), []],
        ['🔊 صوت / شرح صوتي', 'Audio', gen('audio'), []],
        ['🖼️ صورة', 'Image', gen('image'), []],
        ['🎬 فيديو', 'Video', gen('video'), []],
        ['🎞️ ترجمة فيديو', 'Video translation', gen('video-translate'), []],
        ['🎙️ تفريغ صوتي', 'Transcription', gen('transcribe'), []]
      ]],
      ['الذكاء', 'AI', route('ai'), [
        ['مساعد الذكاء الاصطناعي', 'AI assistant', route('ai'), []],
        ['دردشة زولاي (Muse)', 'Muse chat', function () {
          if (window.__apexMuse && window.__apexMuse.open) window.__apexMuse.open();
        }, []]
      ]],
      ['APEX RUN', 'APEX RUN', function () {
        if (window.apexRunOpen) window.apexRunOpen();
      }, []],
      ['مجتمع وحساب', 'Community & account', null, [
        ['APEX SOCIAL', 'APEX SOCIAL', route('social'), []],
        ['الملف الشخصي', 'Profile', route('profile'), []],
        ['الإعدادات', 'Settings', route('settings'), []],
        ['النسخ الاحتياطي', 'Backup', route('backup'), []]
      ]]
    ]];
  }

  var COLORS = ['#e5484d', '#d99a2b', '#0EA5A4', '#60a5fa', '#a78bfa', '#f472b6', '#4ade80', '#e3c832', '#6948CC'];
  var overlay = null, stage = null, view = { x: 0, y: 0, k: 1 };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function layout(root) {
    /* radial: branches around the center, children further out */
    var nodes = [], edges = [];
    var cx = 800, cy = 800;
    nodes.push({ label: L(root[0], root[1]), x: cx, y: cy, depth: 0, action: null, color: '#6948CC' });
    var branches = root[3];
    branches.forEach(function (b, bi) {
      var ang = (bi / branches.length) * Math.PI * 2 - Math.PI / 2;
      var bx = cx + Math.cos(ang) * 300, by = cy + Math.sin(ang) * 300;
      var color = COLORS[bi % COLORS.length];
      nodes.push({ label: L(b[0], b[1]), x: bx, y: by, depth: 1, action: b[2], color: color });
      edges.push([cx, cy, bx, by, color]);
      var kids = b[3] || [];
      kids.forEach(function (k, ki) {
        var spread = Math.min(1.15, 0.34 * kids.length);
        var ka = ang + (kids.length === 1 ? 0 : (ki / (kids.length - 1) - 0.5) * spread);
        var kx = cx + Math.cos(ka) * 560, ky = cy + Math.sin(ka) * 560;
        nodes.push({ label: L(k[0], k[1]), x: kx, y: ky, depth: 2, action: k[2], color: color });
        edges.push([bx, by, kx, ky, color]);
      });
    });
    return { nodes: nodes, edges: edges };
  }
  function applyView() {
    if (stage) stage.style.transform = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.k + ')';
  }
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    view.k = Math.min(w, h) / 1500;
    view.x = w / 2 - 800 * view.k;
    view.y = h / 2 - 800 * view.k;
    applyView();
  }
  function build() {
    if (overlay) return overlay;
    var style = el('style');
    style.textContent = [
      '#apex-map{position:fixed;inset:0;z-index:10001;background:radial-gradient(120% 120% at 50% 40%,#1d1440,#0B0918 70%);display:none;overflow:hidden}',
      '#apex-map.open{display:block}',
      'body.apex-map-open #bottomnav,body.apex-map-open #sidebar,body.apex-map-open #amr-fab,body.apex-map-open .fp-root,body.apex-map-open #apex-ai-fab{display:none!important}',
      '#apex-map-stage{position:absolute;left:0;top:0;width:1600px;height:1600px;transform-origin:0 0}',
      '#apex-map svg{position:absolute;inset:0;width:1600px;height:1600px;overflow:visible}',
      '.amx-node{position:absolute;transform:translate(-50%,-50%);border:2.5px solid;border-radius:999px;background:rgba(255,255,255,.96);color:#1E1B3A;font:inherit;font-weight:800;cursor:pointer;padding:9px 16px;min-height:44px;max-width:230px;text-align:center;line-height:1.35;box-shadow:0 6px 18px rgba(0,0,0,.35)}',
      '.amx-node.d0{background:linear-gradient(135deg,#6948CC,#0EA5A4);color:#fff;font-size:1.5rem;padding:20px 34px;border-color:#fff;cursor:default}',
      '.amx-node.d1{font-size:1.05rem}',
      '.amx-node.d2{font-size:.92rem;font-weight:700;padding:7px 13px;min-height:40px}',
      '.amx-node:active{transform:translate(-50%,-50%) scale(.96)}',
      '#apex-map-bar{position:absolute;top:calc(10px + env(safe-area-inset-top));inset-inline:12px;display:flex;gap:8px;align-items:center;z-index:3}',
      '#apex-map-bar b{color:#fff;font-size:1.05rem;flex:1}',
      '.amx-btn{border:1.5px solid rgba(255,255,255,.45);background:rgba(255,255,255,.14);color:#fff;border-radius:999px;padding:10px 16px;min-height:48px;font:inherit;font-weight:900;cursor:pointer}',
      '.amx-btn.primary{background:linear-gradient(135deg,#6948CC,#0EA5A4);border:0}'
    ].join('\n');
    document.head.appendChild(style);

    overlay = el('div'); overlay.id = 'apex-map';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', L('خريطة APEX — كل الأزرار', 'APEX map — every button'));
    var bar = el('div'); bar.id = 'apex-map-bar';
    bar.appendChild(el('b', null, '🧠 ' + L('خريطة APEX — كل شيء من هنا', 'APEX map — everything from here')));
    var zoomOut = el('button', 'amx-btn', '−'); zoomOut.setAttribute('aria-label', L('تصغير', 'Zoom out'));
    var zoomIn = el('button', 'amx-btn', '+'); zoomIn.setAttribute('aria-label', L('تكبير', 'Zoom in'));
    var fitBtn = el('button', 'amx-btn', '⤢'); fitBtn.setAttribute('aria-label', L('ملاءمة', 'Fit'));
    /* Fariss: a button that brings the bottom bar back */
    var backBar = el('button', 'amx-btn primary', '⬇ ' + L('إرجاع الشريط', 'Bring back the bar'));
    backBar.id = 'apex-map-backbar';
    backBar.onclick = function () { close(); };
    zoomIn.onclick = function () { view.k = Math.min(2.2, view.k * 1.25); applyView(); };
    zoomOut.onclick = function () { view.k = Math.max(0.12, view.k / 1.25); applyView(); };
    fitBtn.onclick = fit;
    bar.append(zoomOut, zoomIn, fitBtn, backBar);

    stage = el('div'); stage.id = 'apex-map-stage';
    var lay = layout(tree());
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    lay.edges.forEach(function (e) {
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      var mx = (e[0] + e[2]) / 2, my = (e[1] + e[3]) / 2;
      p.setAttribute('d', 'M' + e[0] + ' ' + e[1] + ' Q' + mx + ' ' + my + ' ' + e[2] + ' ' + e[3]);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', e[4]);
      p.setAttribute('stroke-width', '3');
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('opacity', '.75');
      svg.appendChild(p);
    });
    stage.appendChild(svg);
    lay.nodes.forEach(function (n) {
      var b = el('button', 'amx-node d' + n.depth, n.label);
      b.style.left = n.x + 'px'; b.style.top = n.y + 'px';
      b.style.borderColor = n.color;
      if (n.depth === 1) b.style.color = n.color;
      if (n.action) b.onclick = function () { var fn = n.action; close(); setTimeout(fn, 60); };
      else if (n.depth > 0) b.style.cursor = 'default';
      stage.appendChild(b);
    });
    overlay.append(bar, stage);
    document.body.appendChild(overlay);

    /* drag to pan (never on a node tap) + wheel zoom */
    var pan = null;
    overlay.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      pan = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    });
    overlay.addEventListener('pointermove', function (e) {
      if (!pan) return;
      view.x = pan.vx + (e.clientX - pan.x);
      view.y = pan.vy + (e.clientY - pan.y);
      applyView();
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      overlay.addEventListener(ev, function () { pan = null; });
    });
    overlay.addEventListener('wheel', function (e) {
      e.preventDefault();
      view.k = Math.max(0.12, Math.min(2.2, view.k * (e.deltaY < 0 ? 1.12 : 0.89)));
      applyView();
    }, { passive: false });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('open')) close();
    });
    return overlay;
  }
  function open() {
    build();
    overlay.classList.add('open');
    document.body.classList.add('apex-map-open');
    fit();
    /* automatic fullscreen (where the browser allows it from this tap) */
    try {
      var p = document.documentElement.requestFullscreen &&
        document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      if (p && p.catch) p.catch(function () { /* overlay is already full-screen */ });
    } catch (e) { /* overlay is already full-screen */ }
  }
  function close() {
    if (!overlay) return;
    overlay.classList.remove('open');
    document.body.classList.remove('apex-map-open');
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        var p = document.exitFullscreen();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }
  window.ApexMap = { open: open, close: close, _test: { tree: tree, layout: layout } };
})();
