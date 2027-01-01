/* APEX v10+ — video <-> PPT/PDF link + timestamped note pages (Fariss:
   «المشغل حق الفيديو يكون فيو محل اربطه مع ملف حق ppt او pdf ويشتغلو سوا
   او اشغله زمن استدعيهو ويشتغلهن مكملات لبعض ويحصل تقسيم للشاشة
   بيناتهن وزر اضيف صفحات او ملاحظات مع الفيديو»).
   - «🔗 اربط بملف» picks a PPT/PDF from the library; the link is saved
     locally per video. «استدعِ المرتبط» opens the existing split screen
     (video + file, both bars visible, flexible divider follows the
     finger, no wasted space). Unlink/change/auto-open are in the picker.
   - «📝 ملاحظات/صفحات» adds a note page pinned to the current video
     moment (time + text + pen drawing), list seeks the video on tap,
     edit/delete included. Everything local, zero network. */
(function () {
  'use strict';
  if (window.__apexVideoLink) return; window.__apexVideoLink = true;
  if (window.top !== window.self) return; // main pane only, never nested
  const LINKS = 'apex-video-links-v1', NOTES = 'apex-video-notes-v1';
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; } };
  const save = (k, d) => { try { localStorage.setItem(k, JSON.stringify(d)); } catch (e) {} };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtT = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(x).padStart(2, '0'); };
  const uid = () => 'vn' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const css = document.createElement('style');
  css.textContent = `
  .apex-vl-btn{min-height:40px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(10,15,30,.55);color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}
  .apex-vl-btn:active{transform:scale(.97)}
  #apex-vl-panel{position:fixed;z-index:2147483010;inset-inline:10px;top:calc(56px + env(safe-area-inset-top,0px));bottom:calc(76px + env(safe-area-inset-bottom,0px));max-width:560px;margin-inline:auto;display:none;flex-direction:column;background:var(--surface,#fff);color:var(--text,#111);border:1px solid var(--border,#ccc);border-radius:16px;box-shadow:0 12px 44px rgba(0,0,0,.35);overflow:hidden;font-family:inherit}
  #apex-vl-panel.on{display:flex}
  .apex-vl-head{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--border,#ddd)}
  .apex-vl-head b{flex:1;font-size:17px}
  .apex-vl-head button,.apex-vl-act{min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--surface,#fff);color:var(--text,#111);font:inherit;font-weight:800;cursor:pointer}
  .apex-vl-act.primary{background:var(--accent,#172B3A);color:#fff;border-color:transparent}
  .apex-vl-act.danger{color:#b3261e}
  .apex-vl-body{flex:1;min-height:0;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
  .apex-vl-search{min-height:46px;padding:10px 12px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--bg,#f7f6f2);color:inherit;font:inherit;width:100%;box-sizing:border-box}
  .apex-vl-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--border,#ddd);border-radius:12px;text-align:start;width:100%;background:transparent;color:inherit;font:inherit;cursor:pointer;box-sizing:border-box}
  .apex-vl-row .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-weight:700}
  .apex-vl-kind{flex:0 0 auto;font-size:12px;font-weight:800;padding:3px 9px;border-radius:999px;background:var(--bg,#eee);border:1px solid var(--border,#ccc)}
  .apex-vl-note{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:1px solid var(--border,#ddd);border-radius:12px}
  .apex-vl-note .top{display:flex;align-items:center;gap:8px}
  .apex-vl-time{flex:0 0 auto;min-height:40px;padding:6px 12px;border-radius:999px;border:0;background:var(--accent,#172B3A);color:#fff;font:inherit;font-weight:900;cursor:pointer;direction:ltr}
  .apex-vl-note .txt{white-space:pre-wrap;word-break:break-word}
  .apex-vl-note canvas{width:100%;height:150px;background:#fffdf4;border:1px solid var(--border,#ddd);border-radius:10px}
  .apex-vl-mini{min-height:40px;padding:6px 12px;border-radius:10px;border:1px solid var(--border,#ccc);background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer}
  .apex-vl-empty{opacity:.75;text-align:center;padding:18px 8px;line-height:1.7}
  #apex-vl-text{min-height:84px;padding:10px 12px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--bg,#f7f6f2);color:inherit;font:inherit;width:100%;box-sizing:border-box;resize:vertical}
  #apex-vl-draw{width:100%;height:220px;background:#fffdf4;border:1px solid var(--border,#ccc);border-radius:12px;touch-action:none;cursor:crosshair}
  .apex-vl-tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .apex-vl-tools .apex-vl-mini.act{background:var(--accent,#172B3A);color:#fff}
  .apex-vl-sw{width:36px;height:36px;min-height:36px;border-radius:50%;border:2px solid var(--border,#ccc);padding:0;cursor:pointer}
  .apex-vl-sw.act{outline:3px solid var(--accent,#172B3A);outline-offset:2px}
  .apex-vl-check{display:flex;align-items:center;gap:8px;font-weight:700;min-height:44px}
  .apex-vl-check input{width:22px;height:22px}`;
  document.head.appendChild(css);

  const panel = document.createElement('div');
  panel.id = 'apex-vl-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
  document.body.appendChild(panel);

  let video = null, videoId = '', autoOpenedFor = '';
  const docId = () => { const m = location.hash.match(/library\/doc\/([^/?#]+)/); return m ? decodeURIComponent(m[1]) : ''; };
  /* perf: sync ticks must not JSON.parse both stores each time; cache by
     raw string so any write (here or another tab) invalidates naturally. */
  const _cache = {};
  const loadCached = (k) => {
    let raw = null; try { raw = localStorage.getItem(k); } catch (e) {}
    if (_cache[k] && _cache[k].raw === raw) return _cache[k].val;
    let val = {}; try { val = JSON.parse(raw || '{}'); } catch (e) {}
    _cache[k] = { raw, val }; return val;
  };
  const linkOf = () => loadCached(LINKS)[videoId] || null;
  const notesOf = () => (loadCached(NOTES)[videoId] || []).slice().sort((a, b) => a.t - b.t);
  function setLink(link) { const d = load(LINKS); if (link) d[videoId] = link; else delete d[videoId]; save(LINKS, d); paintButtons(); }
  function setNotes(list) { const d = load(NOTES); if (list.length) d[videoId] = list; else delete d[videoId]; save(NOTES, d); }

  /* ---------- library docs (read-only, local IndexedDB) ---------- */
  function listLinkable() {
    return new Promise((resolve) => {
      let req;
      try { req = indexedDB.open('fariss-uni'); } catch (e) { resolve([]); return; }
      req.onerror = () => resolve([]);
      req.onsuccess = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains('documents')) { db.close(); resolve([]); return; }
          const get = db.transaction('documents', 'readonly').objectStore('documents').getAll();
          get.onerror = () => { db.close(); resolve([]); };
          get.onsuccess = () => {
            db.close();
            const docs = (get.result || []).filter((d) => d && d.id !== videoId &&
              (d.kind === 'pdf' || d.kind === 'pptx' || /\.(pdf|pptx?|ppsx?|odp)$/i.test(d.fileName || d.name || '')));
            docs.sort((a, b) => (b.lastOpened || 0) - (a.lastOpened || 0));
            resolve(docs.map((d) => ({
              id: d.id, name: d.name || d.fileName || 'ملف',
              kind: (d.kind === 'pdf' || /\.pdf$/i.test(d.fileName || d.name || '')) ? 'PDF' : 'عرض تقديمي',
            })));
          };
        } catch (e) { resolve([]); }
      };
    });
  }

  /* ---------- split recall: video + linked file, complementary ---------- */
  function recall() {
    const link = linkOf(); if (!link) { openPicker(); return; }
    const host = document.querySelector('.doc-split:not(.apex-section-split)') || document.querySelector('.doc-file-only');
    if (!host || !window.ApexSplit) return;
    closePanel();
    const openIt = () => window.ApexSplit.open(host, { route: 'library/doc/' + encodeURIComponent(link.docId), label: '🔗 ' + link.name });
    if (window.ApexSplit.isOpen()) { window.ApexSplit.close(); setTimeout(openIt, 60); }
    else openIt();
  }

  /* ---------- picker panel ---------- */
  function closePanel() { panel.classList.remove('on'); panel.innerHTML = ''; }
  function head(title) {
    return `<div class="apex-vl-head"><b>${esc(title)}</b><button data-x="close" aria-label="إغلاق">✕ إغلاق</button></div>`;
  }
  async function openPicker() {
    const link = linkOf();
    panel.innerHTML = head('🔗 ربط الفيديو بملف') + `<div class="apex-vl-body">
      ${link ? `<div class="apex-vl-note"><div class="top"><span class="apex-vl-kind">${esc(link.kind || '')}</span><b style="flex:1;min-width:0">${esc(link.name)}</b></div>
        <div class="apex-vl-tools">
          <button class="apex-vl-act primary" data-x="recall">▶ استدعِ المرتبط — تقسيم الشاشة</button>
          <button class="apex-vl-act danger" data-x="unlink">فك الربط</button>
        </div>
        <label class="apex-vl-check"><input type="checkbox" data-x="auto" ${link.auto ? 'checked' : ''}> افتح الملف المرتبط تلقائيًا مع الفيديو</label>
      </div>` : '<div class="apex-vl-empty">اختر عرضًا تقديميًا أو PDF من مكتبتك يشتغل مع الفيديو مكملًا له في شاشة مقسومة.</div>'}
      <input class="apex-vl-search" type="search" placeholder="ابحث في ملفات المكتبة…" aria-label="بحث في ملفات المكتبة">
      <div data-x="list"><div class="apex-vl-empty">جارٍ تحميل ملفات المكتبة…</div></div>
    </div>`;
    panel.classList.add('on');
    const listEl = panel.querySelector('[data-x="list"]');
    const docs = await listLinkable();
    const render = (q) => {
      const rows = docs.filter((d) => !q || d.name.toLowerCase().includes(q));
      listEl.innerHTML = rows.length ? rows.map((d) =>
        `<button class="apex-vl-row" data-doc="${esc(d.id)}" data-name="${esc(d.name)}" data-kind="${esc(d.kind)}">
           <span class="nm">${esc(d.name)}</span><span class="apex-vl-kind">${esc(d.kind)}</span>
           <span>${link && link.docId === d.id ? '✓ مرتبط' : 'اربط'}</span></button>`).join('')
        : '<div class="apex-vl-empty">لا توجد ملفات PDF أو عروض تقديمية مطابقة في المكتبة.</div>';
    };
    render('');
    panel.querySelector('.apex-vl-search').addEventListener('input', (e) => render(e.target.value.trim().toLowerCase()));
    listEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-doc]'); if (!b) return;
      setLink({ docId: b.dataset.doc, name: b.dataset.name, kind: b.dataset.kind, auto: !!(linkOf() && linkOf().auto), at: Date.now() });
      recall(); // linked = working together right away; recall later any time
    });
  }

  /* ---------- timestamped note pages ---------- */
  let editId = null, strokes = [], penColor = '#d32f2f', penWidth = 3, erasing = false;
  function drawStrokes(cv, list) {
    const r = cv.getBoundingClientRect(); if (r.width < 10) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const c = cv.getContext('2d'); c.lineCap = c.lineJoin = 'round';
    for (const s of list || []) {
      if (!s.pts || !s.pts.length) continue;
      c.strokeStyle = s.c; c.lineWidth = s.w * dpr; c.beginPath();
      s.pts.forEach(([x, y], i) => i ? c.lineTo(x * cv.width, y * cv.height) : c.moveTo(x * cv.width, y * cv.height));
      if (s.pts.length === 1) c.lineTo(s.pts[0][0] * cv.width + 0.1, s.pts[0][1] * cv.height + 0.1);
      c.stroke();
    }
  }
  function openNotes(focusNew) {
    const notes = notesOf();
    const now = video ? video.currentTime || 0 : 0;
    panel.innerHTML = head('📝 ملاحظات وصفحات الفيديو') + `<div class="apex-vl-body">
      <div class="apex-vl-note">
        <div class="top"><span class="apex-vl-time" data-x="edtime">${fmtT(now)}</span>
        <b style="flex:1">${editId ? 'تحرير صفحة ملاحظة' : 'صفحة ملاحظة جديدة عند لحظة الفيديو الحالية'}</b></div>
        <textarea id="apex-vl-text" placeholder="اكتب ملاحظتك هنا…" aria-label="نص الملاحظة"></textarea>
        <div class="apex-vl-tools" role="group" aria-label="أدوات الرسم">
          ${['#d32f2f', '#1565c0', '#2e7d32', '#111111', '#f9a825'].map((c) => `<button class="apex-vl-sw${c === penColor ? ' act' : ''}" data-c="${c}" style="background:${c}" aria-label="لون القلم ${c}"></button>`).join('')}
          <input type="color" data-x="anycolor" value="${penColor}" aria-label="أي لون" style="width:44px;height:40px;padding:0;border:0;background:none;cursor:pointer">
          <button class="apex-vl-mini" data-x="pen">✏️ القلم</button>
          <button class="apex-vl-mini" data-x="eraser">🧽 المسّاحة</button>
          <button class="apex-vl-mini" data-x="undo">↩ تراجع</button>
          <button class="apex-vl-mini" data-x="clear">🗑 مسح الرسم</button>
        </div>
        <canvas id="apex-vl-draw" aria-label="ورقة رسم الملاحظة: ارسم بإصبعك أو الماوس"></canvas>
        <div class="apex-vl-tools">
          <button class="apex-vl-act primary" data-x="save-note">💾 حفظ الصفحة</button>
          ${editId ? '<button class="apex-vl-act" data-x="cancel-edit">إلغاء التحرير</button>' : ''}
        </div>
      </div>
      ${notes.length ? notes.map((n) => `<div class="apex-vl-note" data-note="${esc(n.id)}">
          <div class="top"><button class="apex-vl-time" data-x="seek" title="انقل الفيديو لهذه اللحظة">${fmtT(n.t)}</button>
          <span style="flex:1"></span>
          <button class="apex-vl-mini" data-x="edit">✏️ تحرير</button>
          <button class="apex-vl-mini" data-x="del">🗑 حذف</button></div>
          ${n.text ? `<div class="txt">${esc(n.text)}</div>` : ''}
          ${n.strokes && n.strokes.length ? '<canvas data-x="thumb"></canvas>' : ''}
        </div>`).join('')
        : '<div class="apex-vl-empty">لا صفحات بعد. شغّل الفيديو، وعند أي لحظة مهمة أضف صفحة ملاحظة هنا، والضغط على توقيتها ينقل الفيديو إليها.</div>'}
    </div>`;
    panel.classList.add('on');
    const cv = panel.querySelector('#apex-vl-draw');
    requestAnimationFrame(() => {
      drawStrokes(cv, strokes);
      panel.querySelectorAll('[data-x="thumb"]').forEach((t) => {
        const n = notes.find((x) => x.id === t.closest('[data-note]').dataset.note);
        if (n) drawStrokes(t, n.strokes);
      });
      if (focusNew) { const ta = panel.querySelector('#apex-vl-text'); if (ta) ta.focus(); }
    });
    let drawing = null;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      if (video && !video.paused) video.pause();
      if (erasing) drawing = 'erase';
      else { drawing = { c: penColor, w: penWidth, pts: [pos(e)] }; strokes.push(drawing); }
      eraseAt(e); drawStrokes(cv, strokes);
    });
    const eraseAt = (e) => {
      if (!erasing) return;
      const [x, y] = pos(e);
      strokes = strokes.filter((s) => !s.pts.some(([px, py]) => Math.hypot(px - x, py - y) < 0.04));
    };
    cv.addEventListener('pointermove', (e) => {
      if (!drawing) return; e.preventDefault();
      if (drawing === 'erase') eraseAt(e); else drawing.pts.push(pos(e));
      drawStrokes(cv, strokes);
    });
    const end = () => { drawing = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }
  function saveNote() {
    const ta = panel.querySelector('#apex-vl-text');
    const text = ta ? ta.value.trim() : '';
    if (!text && !strokes.length) { if (ta) ta.focus(); return; }
    const notes = notesOf();
    if (editId) {
      const n = notes.find((x) => x.id === editId);
      if (n) { n.text = text; n.strokes = strokes; n.updated = Date.now(); }
      editId = null;
    } else {
      notes.push({ id: uid(), t: Math.floor(video ? video.currentTime || 0 : 0), text, strokes, created: Date.now(), updated: Date.now() });
    }
    setNotes(notes); strokes = []; openNotes(false); paintButtons();
  }

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const x = b.dataset.x;
    if (x === 'close') closePanel();
    else if (x === 'recall') recall();
    else if (x === 'unlink') { setLink(null); openPicker(); }
    else if (x === 'save-note') saveNote();
    else if (x === 'cancel-edit') { editId = null; strokes = []; openNotes(false); }
    else if (x === 'undo') { strokes.pop(); drawStrokes(panel.querySelector('#apex-vl-draw'), strokes); }
    else if (x === 'clear') { strokes = []; drawStrokes(panel.querySelector('#apex-vl-draw'), strokes); }
    else if (x === 'pen' || x === 'eraser') {
      erasing = x === 'eraser';
      panel.querySelector('[data-x="pen"]').classList.toggle('act', !erasing);
      panel.querySelector('[data-x="eraser"]').classList.toggle('act', erasing);
    } else if (b.dataset.c) {
      penColor = b.dataset.c; erasing = false;
      panel.querySelectorAll('.apex-vl-sw').forEach((s) => s.classList.toggle('act', s.dataset.c === penColor));
    } else if (x === 'seek' || x === 'edit' || x === 'del') {
      const id = b.closest('[data-note]').dataset.note;
      const notes = notesOf(); const n = notes.find((y) => y.id === id); if (!n) return;
      if (x === 'seek') { if (video) { video.currentTime = n.t; video.play().catch(() => {}); } closePanel(); }
      else if (x === 'del') { if (confirm('حذف صفحة الملاحظة عند ' + fmtT(n.t) + '؟')) { setNotes(notes.filter((y) => y.id !== id)); if (editId === id) { editId = null; strokes = []; } openNotes(false); paintButtons(); } }
      else {
        editId = id; strokes = JSON.parse(JSON.stringify(n.strokes || []));
        openNotes(true);
        const ta = panel.querySelector('#apex-vl-text'); if (ta) ta.value = n.text || '';
        const et = panel.querySelector('[data-x="edtime"]'); if (et) et.textContent = fmtT(n.t);
      }
    }
  });
  panel.addEventListener('change', (e) => {
    if (e.target.dataset.x === 'auto') { const l = linkOf(); if (l) { l.auto = e.target.checked; setLink(l); } }
    if (e.target.dataset.x === 'anycolor') { penColor = e.target.value; erasing = false; }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('on')) closePanel(); });

  /* ---------- buttons inside the video player's own controls ---------- */
  let btnRow = null;
  function paintButtons() {
    if (!btnRow || !btnRow.isConnected) return;
    const link = linkOf(); const n = notesOf().length;
    const lb = btnRow.querySelector('[data-vl="link"]');
    const rb = btnRow.querySelector('[data-vl="recall"]');
    const nb = btnRow.querySelector('[data-vl="notes"]');
    const lt = link ? '🔗 مرتبط: ' + link.name.slice(0, 24) : '🔗 اربط بملف';
    if (lb && lb.textContent !== lt) lb.textContent = lt;
    const rd = link ? '' : 'none';
    if (rb && rb.style.display !== rd) rb.style.display = rd;
    const nt = '📝 ملاحظات/صفحات' + (n ? ' (' + n + ')' : '');
    if (nb && nb.textContent !== nt) nb.textContent = nt;
  }
  function sync() {
    const v = document.querySelector('.vp-card video, .doc-split video');
    const id = docId();
    if (!v || !id) { video = null; videoId = ''; btnRow = null; return; }
    video = v; videoId = id;
    const controls = v.closest('.vp-stage') ? v.closest('.vp-stage').querySelector('.vp-controls') : null;
    if (!controls) return;
    /* Fariss 2027-01-01: one shared compact tools row for every
       module instead of stacked rows covering the video. */
    let tools = controls.querySelector('.vp-tools-row');
    if (!tools) { tools = document.createElement('div'); tools.className = 'vp-tools-row'; controls.appendChild(tools); }
    let row = controls.querySelector('.apex-vl-row2');
    if (!row) {
      row = document.createElement('div');
      row.className = 'apex-vl-row2';
      row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;padding:6px 2px 2px';
      row.innerHTML = `
        <button type="button" class="apex-vl-btn" data-vl="link">🔗 اربط بملف</button>
        <button type="button" class="apex-vl-btn" data-vl="recall" style="display:none">▶ استدعِ المرتبط</button>
        <button type="button" class="apex-vl-btn" data-vl="notes">📝 ملاحظات/صفحات</button>`;
      row.addEventListener('click', (e) => {
        const b = e.target.closest('[data-vl]'); if (!b) return;
        e.stopPropagation();
        if (b.dataset.vl === 'link') openPicker();
        else if (b.dataset.vl === 'recall') recall();
        else { editId = null; strokes = []; if (video && !video.paused) video.pause(); openNotes(true); }
      });
      tools.appendChild(row);
    } else if (row.parentElement !== tools) tools.appendChild(row);
    btnRow = row; paintButtons();
    const link = linkOf();
    if (link && link.auto && autoOpenedFor !== id && window.ApexSplit && !window.ApexSplit.isOpen()) {
      autoOpenedFor = id; setTimeout(recall, 400);
    }
  }
  let ticking = false;
  const loop = () => { if (document.hidden || ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; sync(); }); };
  addEventListener('hashchange', () => { autoOpenedFor = ''; closePanel(); loop(); });
  /* perf: no MutationObserver on the whole DOM (v5.252 freeze lesson);
     route change + tap + return-to-tab + slow tick cover every mount. */
  document.addEventListener('click', loop, true);
  document.addEventListener('visibilitychange', loop);
  setInterval(loop, 1500);
  sync();
  window.__apexVideoLinkApi = { recall, openPicker, openNotes, get link() { return linkOf(); }, get notes() { return notesOf(); } };
})();
