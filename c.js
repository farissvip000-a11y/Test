
// ===================================================================================================================
// UI — header, mode bar, tool bar, context bar, text editor, side panel (AI / steps / lecture / study).
// All model output goes through aiToBoard()/cleanQuiz(); nothing from the model is ever inserted as HTML.
// ===================================================================================================================
const WI = {
  select: 'M5 3l14 8-6 2-3 6z', hand: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', hl: 'M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4',
  erase: 'M7 21h10M5 13l8-8 6 6-8 8H8z', text: 'M4 7V4h16v3M9 20h6M12 4v16', shape: 'M3 3h10v10H3zM21 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0z',
  note: 'M4 4h16v12l-6 6H4zM14 22v-6h6', line: 'M5 19L19 5', arrow: 'M5 19L19 5M10 5h9v9', image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  more: 'M12 6a1.5 1.5 0 1 0 0-.01M12 13.5a1.5 1.5 0 1 0 0-.01M12 21a1.5 1.5 0 1 0 0-.01', fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', copy: 'M9 9h11v11H9zM5 15V4h11',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', group: 'M3 3h8v8H3zM13 13h8v8h-8z',
  ai: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', book: 'M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7',
  speak: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', play: 'M6 4l14 8-14 8z', pause: 'M7 4v16M17 4v16', stop: 'M6 6h12v12H6z',
  next: 'M5 4l10 8-10 8zM19 4v16', prev: 'M19 4L9 12l10 8zM5 4v16', edit: 'M4 20h4L19 9l-4-4L4 16z', flag: 'M5 21V4M5 4h12l-2 4 2 4H5',
  front: 'M8 8h12v12H8zM4 4h12v4', x: 'M6 6l12 12M18 6L6 18', down: 'M12 4v12M7 11l5 5 5-5M5 20h14', up: 'M12 16V4M7 9l5-5 5 5M5 20h14', chev: 'M6 9l6 6 6-6', check: 'M5 12l5 5 9-10'
};
const ic = (n) => '<svg viewBox="0 0 24 24"><path d="' + (WI[n] || '') + '"/></svg>';
const wbtn = (name, title, onclick, o = {}) => h('button', { class: 'wb-btn' + (o.cls ? ' ' + o.cls : ''), type: 'button', title, 'aria-label': title, onclick, html: ic(name) + (o.label ? '<span class="lbl">' + esc(o.label) + '</span>' : '') });
const MODE_LABEL = { explain: ['شرح', 'Explain'], free: ['رسم حر', 'Free draw'], mindmap: ['خريطة ذهنية', 'Mind map'], flow: ['مخطط انسيابي', 'Flowchart'], diagram: ['رسم توضيحي', 'Diagram'], lecture: ['محاضرة', 'Lecture'], study: ['دراسة', 'Study'] };
const AI_KINDS = ['explain', 'mindmap', 'flow', 'diagram'];
const aiCache = new Map(); // same request → same answer, no second call

function aiSystem(kind) {
  const lang = getLang() === 'ar' ? 'Arabic' : 'English';
  const schema = kind === 'mindmap'
    ? '{"title":"","center":"","intro":"","branches":[{"t":"","say":"","kids":[{"t":"","kids":[{"t":""}]}]}]} — at most 6 branches, at most 4 kids per branch.'
    : kind === 'flow'
      ? '{"title":"","steps":[{"say":"","nodes":[{"id":"n1","t":"","k":"start|step|decision|end|io"}],"links":[{"a":"n1","b":"n2","t":"yes/no (optional)"}]}]}. Links go from earlier to later nodes; decisions have two labelled links.'
      : '{"title":"","steps":[{"say":"","nodes":[{"id":"n1","t":"","k":"box|round|oval|diamond|note|text","c":0,"r":0,"col":"red|orange|yellow|green|teal|blue|purple|pink|gray"}],"links":[{"a":"n1","b":"n2","t":"optional label"}]}]}. Grid: c = column 0-9, r = row 0-5; related nodes sit in neighbouring cells; never two nodes in one cell; a link may use nodes from earlier steps; ids are unique across the whole answer.';
  return 'You are a teaching assistant that draws explanations on a whiteboard. Reply with ONE compact JSON object only: no markdown, no comments, nothing outside the JSON. Write every label and narration in ' + lang + ' (medical or scientific terms may keep the English term in parentheses). Labels are short (max 8 words). "say" is a 1-2 sentence narration that will be read aloud for that step. Limits: at most ' + LIM.aiSteps + ' steps, 1-4 new nodes per step, at most ' + LIM.nodes + ' nodes in total. JSON shape: ' + schema;
}
function aiErr(e) {
  const m = String((e && e.message) || e || ''); const c = String((e && e.code) || '');
  if (c === 'parse') return L('تعذّرت قراءة الرد (' + m + '). أعد التوليد.', 'Could not read the reply (' + m + '). Try again.');
  if (/401|403|auth|api.?key|invalid.*key|permission/i.test(c + ' ' + m)) return L('مفتاح الذكاء الاصطناعي غير صالح أو غير مسموح.', 'The AI key is invalid or not allowed.');
  if (/429|rate|quota|limit/i.test(c + ' ' + m)) return L('تجاوزت حد الطلبات. انتظر قليلاً ثم أعد المحاولة.', 'Rate limit reached. Wait a moment and retry.');
  if (/network|fetch|offline|timeout|failed to load/i.test(c + ' ' + m)) return L('تعذّر الاتصال بالذكاء الاصطناعي. تحقق من الإنترنت.', 'Could not reach the AI. Check your connection.');
  return L('فشل الذكاء الاصطناعي: ', 'AI failed: ') + m.slice(0, 160);
}
async function readImage(file) {
  if (!file || file.size > 15e6) throw new Error('size');
  const url = URL.createObjectURL(file); const im = new Image();
  try { await new Promise((res, rej) => { im.onload = res; im.onerror = () => rej(new Error('img')); im.src = url; }); } finally { URL.revokeObjectURL(url); }
  let k = Math.min(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight)); let w = Math.max(1, Math.round(im.naturalWidth * k)), hh = Math.max(1, Math.round(im.naturalHeight * k)); let d = '';
  for (let tries = 0; tries < 4; tries++) {
    const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.drawImage(im, 0, 0, w, hh);
    d = c.toDataURL('image/jpeg', 0.85); if (d.length <= LIM.imgChars) break; d = c.toDataURL('image/jpeg', 0.6); if (d.length <= LIM.imgChars) break; w = Math.round(w * 0.7); hh = Math.round(hh * 0.7);
  }
  if (d.length > LIM.imgChars) throw new Error('size'); return { d, w, h: hh };
}

// ---------- the board UI ----------
function mountBoard(root, o) {
  injectCss(); const meta = o.meta; let destroyed = false; let editor = null; let curCtl = null; const timers = new Set();
  let panelTab = 'ai', panelOpen = false;
  const mobile = () => window.matchMedia && window.matchMedia('(max-width:760px)').matches;
  const eng = (() => null)(); let E = null; // engine, created after the DOM exists

  // --- header
  const nameIn = h('input', { class: 'wb-name', value: meta.name, maxlength: 80, 'aria-label': L('اسم اللوحة', 'Board name'), onchange: () => { meta.name = nameIn.value.trim() || L('لوحة بلا اسم', 'Untitled board'); nameIn.value = meta.name; o.onMeta(); } });
  const undoB = wbtn('undo', L('تراجع', 'Undo'), () => E.undo()), redoB = wbtn('redo', L('إعادة', 'Redo'), () => E.redo());
  const panelB = wbtn('ai', L('اللوحة الجانبية', 'Side panel'), () => { panelOpen = !panelOpen; paintPanel(); }, { cls: '' });
  const menu = h('div', { class: 'wb-menu', hidden: true });
  const moreB = wbtn('more', L('المزيد', 'More'), () => { menu.hidden = !menu.hidden; });
  const head = h('div', { class: 'wb-head' }, wbtn('list', L('كل اللوحات', 'All boards'), () => o.openList()), nameIn, undoB, redoB, panelB, moreB);
  const mi = (label, fn, cls) => h('button', { type: 'button', class: cls || '', onclick: () => { menu.hidden = true; fn(); } }, label);
  menu.append(
    mi(L('تصدير صورة PNG', 'Export PNG'), () => { try { E.renderCanvas().toBlob((b) => { if (b) download(b, safeFileName(meta.name) + '.png'); else toast(L('تعذّر التصدير', 'Export failed'), 'err'); }, 'image/png'); } catch (e) { toast(L('تعذّر التصدير', 'Export failed'), 'err'); } }),
    mi(L('تصدير JSON', 'Export JSON'), () => o.exportJson()),
    mi(L('استيراد لوحة', 'Import board'), () => o.importJson()),
    mi(L('نسخ اللوحة', 'Duplicate board'), () => o.duplicate()),
    mi(L('تحديد الكل', 'Select all'), () => E.selectAll()),
    mi(L('إظهار كل المخفي', 'Show all hidden'), () => E.showAll()),
    mi(L('مسح المحتوى', 'Clear content'), async () => { if (await confirmDialog(L('مسح كل محتوى اللوحة؟ يمكنك التراجع بعدها.', 'Clear the whole board? You can undo.'), { danger: true })) E.clearAll(); }),
    mi(L('حذف اللوحة', 'Delete board'), () => o.remove(), 'danger'));

  // --- modes
  const modes = h('div', { class: 'wb-modes', role: 'tablist' });
  const paintModes = () => { modes.textContent = ''; MODES.forEach((m) => modes.append(h('button', { class: 'wb-chip' + (meta.mode === m ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': meta.mode === m ? 'true' : 'false', onclick: () => setMode(m) }, L(MODE_LABEL[m][0], MODE_LABEL[m][1])))); };
  function setMode(m) {
    meta.mode = m; o.onMeta(); paintModes(); if (lec.state !== 'stop') lecStop();
    panelTab = m === 'lecture' ? 'lecture' : m === 'study' ? 'study' : m === 'free' ? panelTab : 'ai'; if (m === 'free') panelOpen = false; else panelOpen = true;
    if (AI_KINDS.includes(m)) kindSel.value = m; paintPanel();
  }

  // --- canvas area
  const canvasHost = h('div', { class: 'wb-canvas' });
  const emptyEl = h('div', { class: 'wb-empty', hidden: true }, h('div', null, h('h3', null, L('لوحة فارغة', 'Empty board')), h('p', null, L('ارسم بإصبعك أو بالقلم، أو اطلب من الذكاء الاصطناعي شرحاً مرسوماً خطوة بخطوة.', 'Draw with your finger or pen, or ask the AI for a step-by-step drawn explanation.')),
    h('div', { class: 'wb-chips' },
      h('button', { class: 'wb-chip on', type: 'button', onclick: () => { setMode('explain'); } }, L('شرح بالذكاء الاصطناعي', 'AI explanation')),
      h('button', { class: 'wb-chip', type: 'button', onclick: () => { setMode('mindmap'); } }, L('خريطة ذهنية', 'Mind map')),
      h('button', { class: 'wb-chip', type: 'button', onclick: () => { setMode('flow'); } }, L('مخطط انسيابي', 'Flowchart')))));
  const ctxBar = h('div', { class: 'wb-ctx', hidden: true });
  const zoomBox = h('div', { class: 'wb-zoom' }, wbtn('plus', L('تكبير', 'Zoom in'), () => E.zoomAt(1.25)), wbtn('minus', L('تصغير', 'Zoom out'), () => E.zoomAt(0.8)), wbtn('fit', L('ملاءمة الكل', 'Fit all'), () => E.fit()));
  canvasHost.append(emptyEl, ctxBar, zoomBox);

  // --- tool bar
  const toolBar = h('div', { class: 'wb-tools', role: 'toolbar' });
  const toolBtns = {}; const swBtns = []; const swHit = []; let fillB = null; let shapePop = null;
  const SHAPES_UI = [['rect', '▭'], ['round', '▢'], ['ellipse', '◯'], ['diamond', '◇'], ['pill', '⬭']];
  const pickTool = (tl) => { E.setTool(tl); };
  const fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; try { const im = await readImage(f); E.addImage(im.d, im.w, im.h); } catch (err) { toast(L('تعذّر إدراج الصورة', 'Could not add the image'), 'err'); } } });
  [['select', L('تحديد', 'Select')], ['hand', L('تحريك الشاشة', 'Pan')], ['pen', L('قلم', 'Pen')], ['hl', L('تمييز', 'Highlighter')], ['erase', L('ممحاة', 'Eraser')], ['text', L('نص', 'Text')]].forEach(([k, lbl]) => { toolBtns[k] = wbtn(k, lbl, () => pickTool(k)); toolBar.append(toolBtns[k]); });
  toolBtns.shape = wbtn('shape', L('شكل', 'Shape'), () => { if (E.S.tool === 'shape') { shapePop.hidden = !shapePop.hidden; } else { pickTool('shape'); } });
  toolBar.append(toolBtns.shape);
  [['note', L('ملاحظة لاصقة', 'Sticky note')], ['line', L('خط', 'Line')], ['arrow', L('سهم', 'Arrow')]].forEach(([k, lbl]) => { toolBtns[k] = wbtn(k, lbl, () => pickTool(k)); toolBar.append(toolBtns[k]); });
  toolBar.append(wbtn('image', L('صورة', 'Image'), () => fileIn.click()), fileIn, h('span', { class: 'wb-sep' }));
  PALETTE.forEach((c) => { const b = h('button', { class: 'wb-sw' + (c === 'auto' ? ' auto' : ''), type: 'button', title: c, 'aria-label': L('لون ', 'Colour ') + c, style: c === 'auto' ? {} : { background: c }, onclick: () => E.setColor(c) }); swBtns.push([c, b]); toolBar.append(b); });
  toolBar.append(h('span', { class: 'wb-sep' }));
  [2, 4, 8].forEach((w) => { const b = h('button', { class: 'wb-btn', type: 'button', title: L('السماكة ', 'Width ') + w, 'aria-label': L('السماكة ', 'Width ') + w, onclick: () => E.setSw(w), html: '<span class="wb-hit"><i style="height:' + w + 'px"></i></span>' }); swHit.push([w, b]); toolBar.append(b); });
  fillB = wbtn('shape', L('تعبئة الأشكال', 'Fill shapes'), () => E.setFill(!E.S.fill)); toolBar.append(fillB);
  shapePop = h('div', { class: 'wb-pop', hidden: true, style: { bottom: '56px', insetInlineStart: '8px' } }, SHAPES_UI.map(([k, g]) => h('button', { class: 'wb-btn', type: 'button', style: { fontSize: '22px' }, title: k, onclick: () => { E.setTool('shape', k); shapePop.hidden = true; } }, g)));
  const stage = h('div', { class: 'wb-stage' }, canvasHost, toolBar, shapePop);

  // --- side panel
  const ptabs = h('div', { class: 'wb-ptabs' }); const pbody = h('div', { class: 'wb-pbody' }); const panel = h('div', { class: 'wb-panel', hidden: true }, ptabs, pbody);
  const body = h('div', { class: 'wb-body' }, stage, panel);
  root.classList.add('wb-root'); root.append(head, menu, modes, body);
  paintModes();

  // ---- engine
  const cb = {
    changed: (what) => { o.onDirty(); paintHist(); paintEmpty(); if (what === 'steps' || what === 'ai' || what === 'hist' || what === 'clear' || what === 'del') { if (panelOpen && (panelTab === 'steps' || panelTab === 'lecture')) paintPanel(true); } },
    selection: () => paintCtx(), tool: () => paintTools(), view: () => {}, live: () => {},
    editText: (el, x, y) => openEditor(el, x, y)
  };
  E = createEngine(canvasHost, cb);
  const d0 = E.setDoc(o.doc); meta.n = E.S.els.length; paintEmpty();
  const getState = () => ({ meta, doc: { ...E.serialize(), study: E.S.study || { summary: '', quiz: [] }, topic: topicIn.value.slice(0, 300) } });
  E.cv.addEventListener('pointerdown', () => { if (editor) editor.commit(); menu.hidden = true; shapePop.hidden = true; }, true);
  function paintHist() { undoB.disabled = !E.S.undo.length; redoB.disabled = !E.S.redo.length; }
  function paintEmpty() { const off = !!E.S.els.length || !!E.S.live; emptyEl.hidden = off; emptyEl.style.display = off ? 'none' : ''; }
  function paintTools() {
    const S = E.S; Object.entries(toolBtns).forEach(([k, b]) => b.classList.toggle('on', S.tool === k)); swBtns.forEach(([c, b]) => b.classList.toggle('on', S.color === c)); swHit.forEach(([w, b]) => b.classList.toggle('on', S.sw === w)); fillB.classList.toggle('on', !!S.fill);
    if (S.tool !== 'shape') shapePop.hidden = true;
  }

  // ---- context bar (selection)
  function paintCtx() {
    const S = E.S; const sel = E.selEls(); ctxBar.textContent = ''; ctxBar.hidden = !sel.length || !!editor; if (!sel.length) return;
    const one = sel.length === 1 ? sel[0] : null; const grouped = sel.some((e) => e.g); const hidden = sel.every((e) => e.hid);
    const add = (...a) => ctxBar.append(...a);
    if (one && (one.t === 'text' || one.t === 'shape' || one.t === 'arrow' || one.t === 'line')) add(wbtn('edit', L('تحرير النص', 'Edit text'), () => openEditor(E.S.by.get(one.id))));
    add(wbtn('eye', hidden ? L('إظهار', 'Show') : L('إخفاء', 'Hide'), () => E.toggleHide()), wbtn('copy', L('تكرار', 'Duplicate'), () => E.dup()), wbtn('trash', L('حذف', 'Delete'), () => E.del()));
    const colB = h('button', { class: 'wb-sw' + (S.color === 'auto' ? ' auto' : ''), type: 'button', 'aria-label': L('لون', 'Colour'), style: S.color === 'auto' ? { margin: '7px 6px' } : { background: S.color, margin: '7px 6px' }, onclick: () => togglePop(colorPop(colB)) }); add(colB);
    if (sel.some((e) => e.t === 'text' || e.t === 'shape')) add(h('button', { class: 'wb-btn', type: 'button', title: L('تصغير الخط', 'Smaller text'), onclick: () => E.setFs(-2) }, 'A−'), h('button', { class: 'wb-btn', type: 'button', title: L('تكبير الخط', 'Bigger text'), onclick: () => E.setFs(2) }, 'A+'));
    if (sel.length > 1 || grouped) add(wbtn('group', grouped ? L('فك التجميع', 'Ungroup') : L('تجميع', 'Group'), () => E.group(!grouped)));
    add(wbtn('front', L('إلى الأمام', 'Bring to front'), () => E.front()));
    if (E.S.steps.length) { const stB = wbtn('flag', L('تعيين لخطوة', 'Assign to step'), () => togglePop(stepPop(stB))); add(stB); }
    if (sel.some((e) => e.tx)) add(wbtn('ai', L('الذكاء الاصطناعي: شرح / تبسيط / سؤال', 'AI: explain / simplify / ask'), () => togglePop(aiPop())));
  }
  let curPop = null; const togglePop = (p) => { if (curPop) { curPop.remove(); const same = curPop === p; curPop = null; if (same) return; } curPop = p; canvasHost.append(p); };
  const closePop = () => { if (curPop) { curPop.remove(); curPop = null; } };
  const popAt = (anchor, kids) => { const r = anchor.getBoundingClientRect(), c = canvasHost.getBoundingClientRect(); const p = h('div', { class: 'wb-pop' }, kids); p.style.top = Math.min(c.height - 90, r.bottom - c.top + 6) + 'px'; p.style.left = Math.max(4, Math.min(c.width - 264, r.left - c.left)) + 'px'; return p; };
  const colorPop = (anchor) => popAt(anchor, PALETTE.map((c) => h('button', { class: 'wb-sw' + (c === 'auto' ? ' auto' : ''), type: 'button', 'aria-label': c, style: c === 'auto' ? {} : { background: c }, onclick: () => { E.setColor(c); closePop(); } })));
  const stepPop = (anchor) => popAt(anchor, [h('button', { class: 'wb-chip', type: 'button', onclick: () => { E.assignStep(null); closePop(); } }, L('بلا خطوة', 'No step')), ...E.S.steps.map((s, i) => h('button', { class: 'wb-chip', type: 'button', onclick: () => { E.assignStep(s.id); closePop(); } }, String(i + 1)))]);
  const aiPop = () => { const mk = (act, lbl) => h('button', { class: 'wb-chip', type: 'button', onclick: () => { closePop(); selectionAi(act); } }, lbl); const p = h('div', { class: 'wb-pop' }, mk('explain', L('اشرح', 'Explain')), mk('simplify', L('بسّط', 'Simplify')), mk('ask', L('اسأل', 'Ask'))); p.style.top = '60px'; p.style.left = '8px'; return p; };

  // ---- floating text editor
  function openEditor(el, wx, wy) {
    if (editor) editor.commit(); closePop(); const S = E.S, v = S.view; let sx, sy, w = 220;
    if (el) { const b = E.bounds(el); sx = b[0] * v.z + v.x; sy = b[1] * v.z + v.y; w = Math.max(200, (b[2] - b[0]) * v.z); } else { sx = wx * v.z + v.x; sy = wy * v.z + v.y; }
    const ta = h('textarea', { class: 'wb-edit', dir: 'auto', rows: 2, placeholder: L('اكتب هنا…  (Ctrl+Enter للحفظ)', 'Type here…  (Ctrl+Enter to save)'), value: (el && el.tx) || '' });
    ta.style.width = Math.min(w, S.W - 16) + 'px'; ta.style.left = Math.max(6, Math.min(sx, S.W - Math.min(w, S.W - 16) - 6)) + 'px'; ta.style.top = Math.max(6, Math.min(sy, S.H - 120)) + 'px';
    let done = false; const fin = (save) => { if (done) return; done = true; const val = ta.value; ta.remove(); editor = null; if (save) { if (el) E.setText(el.id, val); else E.setText(null, val, { x: wx, y: wy }); } paintCtx(); };
    editor = { commit: () => fin(true) }; ta.addEventListener('blur', () => fin(true));
    ta.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); fin(false); } else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); fin(true); } });
    canvasHost.append(ta); paintCtx(); setTimeout(() => { try { ta.focus(); ta.select(); } catch (e) { /* ignore */ } }, 0);
  }

  // ======================= AI =======================
  const topicIn = h('textarea', { rows: 2, maxlength: 300, placeholder: L('مثال: دورة حياة كريات الدم الحمراء', 'e.g. The life cycle of red blood cells'), value: d0.topic || '' });
  topicIn.addEventListener('change', () => o.onDirty());
  const srcIn = h('textarea', { rows: 4, maxlength: LIM.src, placeholder: L('الصق نصاً من المحاضرة (اختياري، حتى 6000 حرف)', 'Paste lecture text (optional, up to 6000 characters)'), value: o.source || '' });
  const kindSel = h('select', null, AI_KINDS.map((k) => h('option', { value: k }, L(MODE_LABEL[k][0], MODE_LABEL[k][1])))); kindSel.value = AI_KINDS.includes(meta.mode) ? meta.mode : 'explain';
  const replaceCb = h('input', { type: 'checkbox', id: 'wb-rep' });
  const aiStatus = h('div', { class: 'wb-status' });
  const selOut = h('div', { class: 'wb-card', hidden: true });
  const setStatus = (el, msg, err) => { el.textContent = ''; el.className = 'wb-status' + (err ? ' err' : ''); if (typeof msg === 'string') el.textContent = msg; else if (msg) el.append(msg); };
  function creds(statusEl) {
    const provider = ai.getProvider(); const apiKey = ai.getKey(provider); const model = ai.getModel(provider);
    if (!ai.PROVIDERS[provider].noKey && !apiKey) { setStatus(statusEl, h('span', null, t('ai_need_key') + ' ', h('a', { href: '#/ai' }, L('افتح إعدادات الذكاء الاصطناعي', 'Open AI settings'))), true); return null; }
    return { provider, apiKey, model };
  }
  const genBtn = h('button', { class: 'wb-btn pri', type: 'button', onclick: () => generate(false) }, L('ولّد على اللوحة', 'Generate on board'));
  const regenBtn = h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => generate(true) }, L('إعادة التوليد', 'Regenerate'));
  const stopBtn = h('button', { class: 'wb-btn ghost', type: 'button', hidden: true, onclick: () => { if (curCtl) curCtl.abort(); } }, L('إلغاء', 'Cancel'));
  async function generate(force) {
    const c = creds(aiStatus); if (!c) return; const kind = kindSel.value; const topic = topicIn.value.trim().slice(0, 300), src = srcIn.value.trim().slice(0, LIM.src);
    if (!topic && !src) { setStatus(aiStatus, L('اكتب موضوعاً أو الصق نصاً أولاً.', 'Enter a topic or paste some text first.'), true); return; }
    const key = [kind, getLang(), c.provider, c.model, topic, src].join('\u0001'); let raw = force ? null : aiCache.get(key);
    if (curCtl) curCtl.abort(); const ctl = new AbortController(); curCtl = ctl; genBtn.disabled = regenBtn.disabled = true; stopBtn.hidden = false;
    try {
      if (!raw) { setStatus(aiStatus, L('يفكّر ويرسم…', 'Thinking and drawing…')); const out = await ai.callModel({ provider: c.provider, apiKey: c.apiKey, model: c.model, system: aiSystem(kind), prompt: 'Topic: ' + (topic || '(see source text)') + (src ? '\n\nSource text:\n' + src : ''), maxTokens: 2500, signal: ctl.signal, onStatus: (x) => { if (curCtl === ctl && typeof x === 'string') setStatus(aiStatus, x); } }); raw = typeof out === 'string' ? out : String((out && (out.text || out.content)) || ''); }
      if (ctl.signal.aborted) throw new DOMException('Aborted', 'AbortError');
      const res = aiToBoard(raw, kind); aiCache.set(key, raw); if (aiCache.size > 8) aiCache.delete(aiCache.keys().next().value);
      E.addBlock(res.els, res.steps, { replace: replaceCb.checked }); if (res.title && /^(لوحة|Board|Untitled|لوحة بلا اسم)/.test(meta.name)) { meta.name = res.title.slice(0, 80); nameIn.value = meta.name; o.onMeta(); }
      o.onDirty(); setStatus(aiStatus, L('يرسم الآن بالقلم خطوة بخطوة مع الشرح.', 'Drawing now with the pen, step by step, with narration.'));
      if (res.steps.length) { panelTab = 'lecture'; panelOpen = true; paintPanel(); lecGo(0, 0); }
    } catch (e) { if (ctl.signal.aborted || (e && e.name === 'AbortError')) setStatus(aiStatus, L('أُلغي الطلب.', 'Cancelled.')); else setStatus(aiStatus, aiErr(e), true); }
    finally { if (curCtl === ctl) { curCtl = null; genBtn.disabled = regenBtn.disabled = false; stopBtn.hidden = true; } }
  }
  async function selectionAi(act) {
    const sel = E.selEls().filter((e) => e.tx); const text = sel.map((e) => e.tx).join('\n').slice(0, 1500); if (!text) return;
    let q = ''; if (act === 'ask') { const f = await formDialog({ title: L('اسأل عن التحديد', 'Ask about the selection'), fields: [{ name: 'q', label: L('سؤالك', 'Your question'), type: 'textarea', required: true }] }); if (!f) return; q = f.q.slice(0, 400); }
    panelTab = 'ai'; panelOpen = true; paintPanel(); const c = creds(aiStatus); if (!c) return;
    const lang = getLang() === 'ar' ? 'Arabic' : 'English'; const instr = act === 'explain' ? 'Explain this clearly for a student.' : act === 'simplify' ? 'Rewrite this in much simpler words, then give one everyday analogy.' : 'Answer this question using the text: ' + q;
    if (curCtl) curCtl.abort(); const ctl = new AbortController(); curCtl = ctl; selOut.hidden = false; selOut.textContent = ''; setStatus(aiStatus, L('جارٍ الإجابة…', 'Answering…'));
    try {
      const out = await ai.callModel({ provider: c.provider, apiKey: c.apiKey, model: c.model, system: 'You are a concise tutor. Answer in ' + lang + ', plain text, at most 120 words, no markdown.', prompt: instr + '\n\nText:\n' + text, maxTokens: 700, signal: ctl.signal });
      const ans = (typeof out === 'string' ? out : String((out && (out.text || out.content)) || '')).trim().slice(0, 1500); if (!ans) throw new ai.AiError('parse', 'empty');
      selOut.textContent = ''; selOut.append(h('div', { class: 'wb-pre' }, ans), h('div', { class: 'wb-row', style: { marginTop: '8px' } }, h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => { const v = E.S.view; E.setText(null, ans.slice(0, 600), { x: (E.S.W / 2 - v.x) / v.z - 200, y: (E.S.H / 2 - v.y) / v.z - 60 }); toast(L('أضيفت كنص على اللوحة', 'Added to the board'), ''); } }, L('أضِف إلى اللوحة', 'Add to board'))));
      setStatus(aiStatus, '');
    } catch (e) { selOut.hidden = true; if (ctl.signal.aborted || (e && e.name === 'AbortError')) setStatus(aiStatus, L('أُلغي الطلب.', 'Cancelled.')); else setStatus(aiStatus, aiErr(e), true); }
    finally { if (curCtl === ctl) curCtl = null; }
  }
  const aiPane = h('div', { class: 'wb-field', style: { gap: '10px' } },
    h('div', { class: 'wb-field' }, h('label', null, L('نوع الرسم', 'Drawing type')), kindSel),
    h('div', { class: 'wb-field' }, h('label', null, L('الموضوع', 'Topic')), topicIn),
    h('div', { class: 'wb-field' }, h('label', null, L('نص من المحاضرة', 'Lecture text')), srcIn),
    h('label', { class: 'wb-row', style: { fontSize: '.86rem' } }, replaceCb, L('استبدل محتوى اللوحة', 'Replace the board content')),
    h('div', { class: 'wb-row' }, genBtn, regenBtn, stopBtn), aiStatus, selOut,
    h('div', { class: 'wb-status' }, L('يُرسل الموضوع والنص الملصوق فقط (حتى 6000 حرف). الرسم والتحريك والتكبير تعمل بدون إنترنت.', 'Only the topic and pasted text are sent (up to 6000 characters). Drawing, panning and zooming work offline.')));

  // ======================= steps =======================
  let curStep = null;
  function stepsPane() {
    const S = E.S; const wrap = h('div', { class: 'wb-field', style: { gap: '8px' } });
    wrap.append(h('div', { class: 'wb-row' }, h('button', { class: 'wb-btn pri', type: 'button', onclick: () => { const s = E.addStep(''); if (!s) toast(L('بلغت الحد الأقصى للخطوات', 'Step limit reached'), 'err'); else paintPanel(true); } }, L('+ خطوة', '+ Step')), h('span', { class: 'wb-status' }, L('اربط عناصر اللوحة بخطوات ليظهر الشرح تدريجياً. حدّد عناصر ثم اضغط «عيّن المحدد».', 'Link board items to steps so the explanation appears gradually. Select items, then press “Assign selected”.'))));
    if (!S.steps.length) wrap.append(h('div', { class: 'wb-status' }, L('لا توجد خطوات بعد.', 'No steps yet.')));
    S.steps.forEach((s, i) => {
      const n = E.stepEls(s.id).length; const ta = h('textarea', { dir: 'auto', value: s.text, placeholder: L('نص الشرح لهذه الخطوة…', 'Narration for this step…'), onchange: () => E.setStepText(s.id, ta.value) });
      wrap.append(h('div', { class: 'wb-step' + (curStep === s.id ? ' cur' : '') }, h('div', { class: 'wb-row' }, h('span', { class: 'wb-badge' }, String(i + 1)), h('span', { class: 'wb-status', style: { flex: '1' } }, n + L(' عنصر', ' items')),
        wbtn('up', L('أعلى', 'Move up'), () => { E.moveStep(s.id, -1); paintPanel(true); }), wbtn('down', L('أسفل', 'Move down'), () => { E.moveStep(s.id, 1); paintPanel(true); }), wbtn('x', L('حذف الخطوة', 'Delete step'), () => { E.delStep(s.id); if (curStep === s.id) curStep = null; paintPanel(true); })), ta,
        h('div', { class: 'wb-row' }, h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => { curStep = curStep === s.id ? null : s.id; E.focusStep(curStep, null); const l = E.stepEls(s.id); if (curStep && l.length) E.fit(l, 160); paintPanel(true); } }, curStep === s.id ? L('إلغاء الإبراز', 'Clear focus') : L('أبرز', 'Focus')), h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => { if (!E.S.sel.size) { toast(L('حدّد عناصر على اللوحة أولاً', 'Select items on the board first'), 'err'); return; } E.assignStep(s.id); paintPanel(true); } }, L('عيّن المحدد', 'Assign selected')))));
    });
    return wrap;
  }

  // ======================= lecture (speechSynthesis, data-synced) =======================
  const lec = { i: 0, j: 0, state: 'stop', rate: 1, token: 0, timer: 0, guard: 0, fallback: false };
  const lecSteps = () => E.S.steps.filter((s) => (s.text || '').trim());
  const sentences = (txt) => (String(txt).replace(/\s+/g, ' ').trim().match(/[^.!?؟…\n]+[.!?؟…]*/g) || []).map((x) => x.trim()).filter(Boolean);
  const sy = () => (typeof window !== 'undefined' && window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined' ? window.speechSynthesis : null);
  const killSpeech = () => { clearTimeout(lec.timer); clearTimeout(lec.guard); const s = sy(); if (s) { try { s.cancel(); } catch (e) { /* ignore */ } } };
  function pickVoice(lang) { const s = sy(); if (!s) return null; const vs = s.getVoices() || []; const p = lang.slice(0, 2).toLowerCase(); return vs.find((v) => v.lang && v.lang.toLowerCase() === lang.toLowerCase()) || vs.find((v) => v.lang && v.lang.toLowerCase().startsWith(p)) || null; }
  function lecFocus(i) {
    const steps = lecSteps(); const st = steps[i]; if (!st) return; const shown = new Set(steps.slice(0, i + 1).map((s) => s.id)); E.S.steps.forEach((s) => { if (!(s.text || '').trim() && E.S.steps.indexOf(s) < E.S.steps.indexOf(st)) shown.add(s.id); });
    curStep = st.id; E.focusStep(st.id, shown); E.revealTo(st.id, 0, 0, 0); const vis = E.S.els.filter((e) => !e.hid && (!e.s || shown.has(e.s))); if (vis.length) E.fit(vis, 120);
  }
  function speak(text, tk, done) {
    const s = sy(); const fb = () => { if (tk !== lec.token) return; lec.fallback = true; paintLecInfo(); lec.timer = setTimeout(() => { if (tk === lec.token) done(); }, Math.max(1800, text.split(/\s+/).length * 430 / lec.rate)); };
    if (!s) return fb();
    let ended = false, started = false; const u = new SpeechSynthesisUtterance(text); u.lang = isAr(text) ? 'ar-SA' : 'en-US'; u.rate = lec.rate; const v = pickVoice(u.lang); if (v) u.voice = v;
    u.onstart = () => { started = true; lec.fallback = false; };
    u.onend = () => { if (ended || tk !== lec.token) return; ended = true; clearTimeout(lec.guard); done(); };
    u.onerror = (ev) => { if (ended || tk !== lec.token) return; if (ev && (ev.error === 'canceled' || ev.error === 'interrupted')) return; ended = true; clearTimeout(lec.guard); fb(); };
    lec.guard = setTimeout(() => { if (!started && !ended && tk === lec.token) { ended = true; try { s.cancel(); } catch (e) { /* ignore */ } fb(); } }, 3500);
    try { s.speak(u); } catch (e) { ended = true; clearTimeout(lec.guard); fb(); }
  }
  function lecRun(tk) {
    if (tk !== lec.token) return; const steps = lecSteps(); if (lec.i >= steps.length) { lecStop(); return; }
    const sents = sentences(steps[lec.i].text); if (lec.j === 0) lecFocus(lec.i); if (lec.j >= sents.length) { lec.i++; lec.j = 0; lecRun(tk); return; }
    const n = sents.length, sj = lec.j, sid = steps[lec.i].id;
    const dur = Math.max(900, sents[sj].split(/\s+/).length * 430 / lec.rate);
    E.revealTo(sid, sj / n, (sj + 1) / n, dur);
    paintLecInfo(); speak(sents[sj], tk, () => { E.revealTo(sid, (sj + 1) / n, (sj + 1) / n, 0); lec.j++; lecRun(tk); });
  }
  function lecGo(i, j = 0) { killSpeech(); lec.token++; const n = lecSteps().length; if (!n) { toast(L('لا توجد خطوات بنص شرح', 'No steps with narration'), 'err'); return; } lec.i = Math.max(0, Math.min(n - 1, i)); lec.j = j; lec.state = 'play'; lec.fallback = false; paintLecInfo(); lecRun(lec.token); }
  function lecPause() { if (lec.state !== 'play') return; killSpeech(); E.revealFreeze(); lec.token++; lec.state = 'pause'; paintLecInfo(); }
  function lecStop() { killSpeech(); E.revealStop(); lec.token++; lec.state = 'stop'; lec.i = 0; lec.j = 0; curStep = null; if (E) E.focusStep(null); paintLecInfo(); }
  let lecInfo = null;
  function paintLecInfo() {
    if (!lecInfo) return; const steps = lecSteps(); const st = steps[lec.i];
    lecInfo.say.textContent = lec.state === 'stop' ? L('اضغط تشغيل لبدء الشرح الصوتي خطوة بخطوة.', 'Press play to start the step-by-step narration.') : (st ? st.text : '');
    lecInfo.pos.textContent = steps.length ? (lec.state === 'stop' ? '0' : String(lec.i + 1)) + ' / ' + steps.length : '';
    lecInfo.note.textContent = lec.fallback ? L('تعذّر الصوت على هذا الجهاز؛ يظهر الشرح كنص مع توقيت تلقائي.', 'Voice unavailable here; the narration is shown as text with automatic timing.') : '';
    lecInfo.play.innerHTML = ic(lec.state === 'play' ? 'pause' : 'play'); lecInfo.play.title = lec.state === 'play' ? L('إيقاف مؤقت', 'Pause') : lec.state === 'pause' ? L('استئناف', 'Resume') : L('تشغيل', 'Play');
  }
  function lecturePane() {
    const steps = lecSteps(); const say = h('div', { class: 'wb-say', dir: 'auto' }), pos = h('span', { class: 'wb-badge' }), note = h('div', { class: 'wb-status' });
    const play = wbtn('play', L('تشغيل', 'Play'), () => { if (lec.state === 'play') lecPause(); else if (lec.state === 'pause') lecGo(lec.i, lec.j); else lecGo(0, 0); }, { cls: 'pri' });
    const rate = h('select', { 'aria-label': L('السرعة', 'Speed'), onchange: () => { lec.rate = Number(rate.value) || 1; if (lec.state === 'play') lecGo(lec.i, lec.j); } }, [0.75, 1, 1.25, 1.5, 2].map((r) => h('option', { value: r, selected: r === lec.rate }, r + '×')));
    lecInfo = { say, pos, note, play };
    const wrap = h('div', { class: 'wb-lec' }, steps.length ? null : h('div', { class: 'wb-status err' }, L('لا توجد خطوات بنص شرح. ولّد شرحاً بالذكاء الاصطناعي أو أضف خطوات من تبويب «الخطوات».', 'No narrated steps. Generate an explanation with AI or add steps in the Steps tab.')),
      h('div', { class: 'wb-row' }, pos, h('span', { class: 'wb-status', style: { flex: '1' } }, L('يتزامن الإبراز مع الخطوة الحالية', 'The highlight follows the current step'))), say, note,
      h('div', { class: 'wb-row' }, wbtn('prev', L('السابق', 'Previous'), () => lecGo(lec.i - 1, 0)), play, wbtn('next', L('التالي', 'Next'), () => lecGo(lec.i + 1, 0)), wbtn('stop', L('إيقاف', 'Stop'), () => lecStop()), h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => lecGo(0, 0) }, L('من البداية', 'Restart')), rate));
    setTimeout(paintLecInfo, 0); return wrap;
  }

  // ======================= study =======================
  let quizState = null;
  function collectText() { const parts = []; if (topicIn.value.trim()) parts.push(topicIn.value.trim()); E.S.steps.forEach((s) => { if (s.text) parts.push(s.text); }); E.S.els.forEach((e) => { if (e.tx && e.t !== 'arrow' && e.t !== 'line') parts.push(e.tx); }); return parts.join('\n').slice(0, LIM.src); }
  const studyStatus = h('div', { class: 'wb-status' });
  async function genStudy() {
    const c = creds(studyStatus); if (!c) return; const text = collectText(); if (text.length < 20) { setStatus(studyStatus, L('أضف محتوى أو ولّد شرحاً أولاً.', 'Add content or generate an explanation first.'), true); return; }
    if (curCtl) curCtl.abort(); const ctl = new AbortController(); curCtl = ctl; setStatus(studyStatus, L('يُعدّ الملخص والاختبار…', 'Preparing summary and quiz…')); const lang = getLang() === 'ar' ? 'Arabic' : 'English';
    try {
      const out = await ai.callModel({ provider: c.provider, apiKey: c.apiKey, model: c.model, system: 'You are a study coach. Reply with ONE compact JSON object only, no markdown. Language: ' + lang + '. Shape: {"summary":"6-10 short lines","quiz":[{"q":"","o":["","","",""],"a":0,"e":"short explanation"}]} with exactly 5 multiple-choice questions, "a" is the index of the correct option.', prompt: 'Study material:\n' + text, maxTokens: 2000, signal: ctl.signal });
      const j = parseJson(typeof out === 'string' ? out : String((out && (out.text || out.content)) || '')); const study = { summary: str(j.summary, 4000), quiz: cleanQuiz(j.quiz) }; if (!study.summary && !study.quiz.length) throw new ai.AiError('parse', 'empty');
      E.S.study = study; quizState = null; o.onDirty(); setStatus(studyStatus, ''); paintPanel(true);
    } catch (e) { if (ctl.signal.aborted || (e && e.name === 'AbortError')) setStatus(studyStatus, L('أُلغي الطلب.', 'Cancelled.')); else setStatus(studyStatus, aiErr(e), true); }
    finally { if (curCtl === ctl) curCtl = null; }
  }
  async function saveSummary() {
    const st = E.S.study; if (!st || !st.summary) return; const title = (meta.name || L('ملخص السبورة', 'Whiteboard summary')).slice(0, 100);
    const html = st.summary.split(/\n+/).filter(Boolean).map((l) => '<p>' + esc(l) + '</p>').join('');
    try { await db.create('notes', { title, body: html, subjectId: null, tags: ['whiteboard'], favorite: 0, documentId: null, updated: Date.now() }, 'note'); toast(L('حُفظ الملخص في ملاحظاتك', 'Summary saved to your notes'), ''); } catch (e) { toast(L('تعذّر حفظ الملاحظة', 'Could not save the note'), 'err'); }
  }
  function studyPane() {
    const st = E.S.study || { summary: '', quiz: [] }; const wrap = h('div', { class: 'wb-field', style: { gap: '10px' } });
    wrap.append(h('div', { class: 'wb-row' }, h('button', { class: 'wb-btn pri', type: 'button', onclick: genStudy }, st.summary || st.quiz.length ? L('أعد توليد الملخص والاختبار', 'Regenerate summary & quiz') : L('ولّد ملخصاً واختباراً', 'Generate summary & quiz'))), studyStatus);
    if (st.summary) wrap.append(h('div', { class: 'wb-card' }, h('b', null, L('الملخص', 'Summary')), h('div', { class: 'wb-pre', dir: 'auto', style: { marginTop: '6px' } }, st.summary), h('div', { class: 'wb-row', style: { marginTop: '8px' } }, h('button', { class: 'wb-btn ghost', type: 'button', onclick: saveSummary }, L('احفظ كملاحظة', 'Save as note')))));
    if (st.quiz.length) {
      quizState = quizState || { ans: {} }; const done = Object.keys(quizState.ans).length; const score = st.quiz.reduce((a, q, i) => a + (quizState.ans[i] === q.a ? 1 : 0), 0);
      wrap.append(h('div', { class: 'wb-row' }, h('b', null, L('اختبار', 'Quiz')), h('span', { class: 'wb-badge' }, score + ' / ' + st.quiz.length), done ? h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => { quizState = null; paintPanel(true); } }, L('إعادة', 'Reset')) : null));
      st.quiz.forEach((q, i) => { const ans = quizState.ans[i]; wrap.append(h('div', { class: 'wb-q' }, h('div', { dir: 'auto', style: { fontWeight: '600' } }, (i + 1) + '. ' + q.q), q.o.map((op, k) => h('button', { class: 'wb-opt' + (ans !== undefined ? (k === q.a ? ' ok' : k === ans ? ' bad' : '') : ''), type: 'button', dir: 'auto', onclick: () => { if (quizState.ans[i] !== undefined) return; quizState.ans[i] = k; paintPanel(true); } }, op)), ans !== undefined && q.e ? h('div', { class: 'wb-status', dir: 'auto' }, q.e) : null)); });
    }
    return wrap;
  }

  // ======================= panel plumbing =======================
  const TABS = [['ai', L('ذكاء اصطناعي', 'AI')], ['steps', L('الخطوات', 'Steps')], ['lecture', L('محاضرة', 'Lecture')], ['study', L('دراسة', 'Study')]];
  function paintPanel(keep) {
    panel.hidden = !panelOpen; panelB.classList.toggle('on', panelOpen); setTimeout(() => { if (!destroyed) E.resize(); }, 30); if (!panelOpen) return;
    ptabs.textContent = ''; TABS.forEach(([k, lbl]) => ptabs.append(h('button', { class: 'wb-chip' + (panelTab === k ? ' on' : ''), type: 'button', onclick: () => { panelTab = k; paintPanel(); } }, lbl)));
    const sc = pbody.scrollTop; pbody.textContent = ''; lecInfo = null;
    pbody.append(panelTab === 'ai' ? aiPane : panelTab === 'steps' ? stepsPane() : panelTab === 'lecture' ? lecturePane() : studyPane()); if (keep) pbody.scrollTop = sc;
  }

  // ---- startup
  paintHist(); paintEmpty(); paintTools(); paintCtx();
  if (!E.S.els.length && AI_KINDS.includes(meta.mode)) { panelOpen = true; panelTab = 'ai'; } else if (meta.mode === 'lecture') { panelOpen = true; panelTab = 'lecture'; } else if (meta.mode === 'study') { panelOpen = true; panelTab = 'study'; }
  if (mobile() && E.S.els.length && meta.mode !== 'lecture' && meta.mode !== 'study') panelOpen = false;
  paintPanel();
  const onDocClick = (ev) => { if (!menu.hidden && !menu.contains(ev.target) && !moreB.contains(ev.target)) menu.hidden = true; };
  document.addEventListener('pointerdown', onDocClick, true);
  return {
    getState, engine: E,
    destroy() { destroyed = true; killSpeech(); lec.token++; if (curCtl) curCtl.abort(); document.removeEventListener('pointerdown', onDocClick, true); if (editor) editor.commit(); timers.forEach(clearTimeout); try { E.off(); E.destroy(); } catch (e) { /* ignore */ } }
  };
}
