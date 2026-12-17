
// ===================================================================================================================
// STORAGE + ROUTE — IndexedDB stores `whiteboards` (meta) and `wbdocs` (document), autosave, boards list, import/export.
// Routes: #/whiteboard (last board or list), #/whiteboard/list, #/whiteboard/new?note=<id>&doc=<id>, #/whiteboard/<id>
// ===================================================================================================================
const LAST_KEY = 'apex_wb_last';
const metaOf = (m) => ({ id: str(m.id, 40), name: str(m.name, 80) || L('لوحة بلا اسم', 'Untitled board'), mode: MODES.includes(m.mode) ? m.mode : 'free', updated: num(m.updated, Date.now()), created: num(m.created, Date.now()), n: num(m.n, 0), link: m.link && typeof m.link === 'object' ? { type: str(m.link.type, 12), id: str(m.link.id, 60) } : null });
const wbList = async () => (await db.getAll('whiteboards')).sort((a, b) => (b.updated || 0) - (a.updated || 0));
async function wbLoad(id) { const m = await db.get('whiteboards', id); if (!m) return null; const d = await db.get('wbdocs', id); return { meta: metaOf(m), doc: cleanDoc(d && d.doc) }; }
async function wbSave(meta, doc) { meta.updated = Date.now(); meta.n = doc.els.length; await db.put('whiteboards', { ...meta }); await db.put('wbdocs', { id: meta.id, doc }); }
async function wbDelete(id) { await db.remove('whiteboards', id); await db.remove('wbdocs', id); }
async function wbCreate(opts = {}) {
  const now = Date.now(); const meta = metaOf({ id: uid(), name: opts.name, mode: opts.mode || 'free', created: now, updated: now, n: 0, link: opts.link });
  await db.put('whiteboards', { ...meta }); await db.put('wbdocs', { id: meta.id, doc: { v: 1, els: [], steps: [], view: null, study: { summary: '', quiz: [] }, topic: opts.topic || '' } }); return meta;
}
async function wbImport(file) {
  if (!file || file.size > LIM.file) throw new Error(L('الملف كبير جداً (الحد 8MB)', 'File too large (limit 8MB)'));
  let j; try { j = JSON.parse(await file.text()); } catch (e) { throw new Error(L('ملف JSON غير صالح', 'Invalid JSON file')); }
  if (!j || j.format !== 'apex-whiteboard' || !j.doc || typeof j.doc !== 'object') throw new Error(L('ليس ملف سبورة APEX', 'Not an APEX whiteboard file'));
  const doc = cleanDoc(j.doc); const meta = await wbCreate({ name: str(j.name, 80), mode: MODES.includes(j.mode) ? j.mode : 'free' }); await wbSave(meta, doc); return meta;
}
const pickJson = (cb) => { const i = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { const f = i.files && i.files[0]; if (!f) return; try { const m = await wbImport(f); toast(L('تم استيراد اللوحة', 'Board imported'), ''); cb(m); } catch (e) { toast(String((e && e.message) || e), 'err'); } } }); i.click(); };
const goBoard = (id) => { location.hash = '#/whiteboard/' + id; };
const newDialog = async () => {
  const f = await formDialog({ title: L('لوحة جديدة', 'New board'), submitLabel: L('إنشاء', 'Create'), fields: [{ name: 'name', label: L('الاسم', 'Name'), value: '', placeholder: L('لوحة بلا اسم', 'Untitled board') }, { name: 'mode', label: L('النوع', 'Type'), type: 'select', value: 'free', options: MODES.map((m) => ({ value: m, label: L(MODE_LABEL[m][0], MODE_LABEL[m][1]) })) }] });
  if (!f) return; const m = await wbCreate({ name: f.name, mode: f.mode }); goBoard(m.id);
};

function fitRoot(root) {
  const main = document.getElementById('main'); if (!main) return () => {}; const prev = main.style.overflow; main.style.overflow = 'hidden'; root.style.padding = '0';
  const fit = () => { const top = root.getBoundingClientRect().top - main.getBoundingClientRect().top; root.style.height = Math.max(320, main.clientHeight - Math.max(0, top)) + 'px'; };
  fit(); window.addEventListener('resize', fit); setTimeout(fit, 50);
  return () => { window.removeEventListener('resize', fit); main.style.overflow = prev; root.style.height = ''; };
}

async function renderList(root) {
  injectCss(); const restore = fitRoot(root); root.classList.add('wb-root'); const boards = await wbList();
  const grid = h('div', { class: 'wb-list' });
  if (!boards.length) grid.append(h('div', { class: 'wb-card', style: { gridColumn: '1/-1', textAlign: 'center', padding: '28px' } }, h('h3', { style: { margin: '0 0 6px' } }, L('لا توجد لوحات بعد', 'No boards yet')), h('p', { style: { opacity: '.7', margin: '0 0 12px' } }, L('أنشئ لوحة للرسم الحر أو لشرح درس بالذكاء الاصطناعي.', 'Create a board to draw freely or to explain a lesson with AI.')), h('button', { class: 'wb-btn pri', type: 'button', onclick: newDialog }, L('لوحة جديدة', 'New board'))));
  boards.forEach((b) => grid.append(h('div', { class: 'wb-lcard', role: 'button', tabindex: 0, onclick: () => goBoard(b.id), onkeydown: (e) => { if (e.key === 'Enter') goBoard(b.id); } },
    h('b', { dir: 'auto' }, b.name || L('لوحة بلا اسم', 'Untitled board')), h('small', null, L(MODE_LABEL[b.mode] ? MODE_LABEL[b.mode][0] : '', MODE_LABEL[b.mode] ? MODE_LABEL[b.mode][1] : '') + ' · ' + (b.n || 0) + L(' عنصر', ' items')), h('small', null, new Date(b.updated || Date.now()).toLocaleString(getLang() === 'ar' ? 'ar' : 'en')),
    h('div', { class: 'wb-row', style: { marginTop: 'auto' } }, h('button', { class: 'wb-btn ghost', type: 'button', onclick: async (e) => { e.stopPropagation(); if (await confirmDialog(L('حذف هذه اللوحة نهائياً؟', 'Delete this board permanently?'))) { await wbDelete(b.id); try { if (localStorage.getItem(LAST_KEY) === b.id) localStorage.removeItem(LAST_KEY); } catch (er) { /* ignore */ } renderList(root.cloneNode(false) && root); } } }, L('حذف', 'Delete'))))));
  root.textContent = '';
  root.append(h('div', { class: 'wb-head' }, h('b', { style: { flex: '1', padding: '0 8px', fontSize: '1.05rem' } }, L('السبورة الذكية', 'Smart Whiteboard')), h('button', { class: 'wb-btn ghost', type: 'button', onclick: () => pickJson((m) => goBoard(m.id)) }, L('استيراد', 'Import')), h('button', { class: 'wb-btn pri', type: 'button', onclick: newDialog }, L('لوحة جديدة', 'New board'))), grid);
  return restore;
}

async function openBoard(root, id, ctx) {
  const loaded = await wbLoad(id); if (!loaded) { location.hash = '#/whiteboard/list'; return () => {}; }
  injectCss(); const restore = fitRoot(root); let { meta, doc } = loaded; let source = '';
  try { localStorage.setItem(LAST_KEY, meta.id); } catch (e) { /* ignore */ }
  if (meta.link && meta.link.type === 'note' && !doc.els.length && !doc.topic) { try { const n = await db.get('notes', meta.link.id); if (n) { source = stripHtml(String(n.body || '')).slice(0, LIM.src); doc = { ...doc, topic: str(n.title, 300) }; } } catch (e) { /* ignore */ } }
  let ui = null, timer = 0, dirty = false, dead = false;
  const persist = async () => { clearTimeout(timer); if (!ui || !dirty) return; dirty = false; const st = ui.getState(); try { await wbSave(st.meta, cleanDoc(st.doc)); } catch (e) { dirty = true; if (!dead) toast(L('تعذّر حفظ اللوحة', 'Could not save the board'), 'err'); } };
  const touch = () => { dirty = true; clearTimeout(timer); timer = setTimeout(persist, 1500); };
  const flush = () => { persist(); };
  const onVis = () => { if (document.hidden) flush(); };
  window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', onVis);
  ui = mountBoard(root, {
    meta, doc, source, onDirty: touch, onMeta: touch,
    openList: async () => { await persist(); location.hash = '#/whiteboard/list'; },
    exportJson: () => { const st = ui.getState(); download(new Blob([JSON.stringify({ format: 'apex-whiteboard', v: 1, name: st.meta.name, mode: st.meta.mode, doc: cleanDoc(st.doc) })], { type: 'application/json' }), safeFileName(st.meta.name) + '.json'); },
    importJson: () => pickJson((m) => { persist().then(() => goBoard(m.id)); }),
    duplicate: async () => { dirty = true; await persist(); const st = ui.getState(); const m = await wbCreate({ name: st.meta.name + L(' (نسخة)', ' (copy)'), mode: st.meta.mode }); await wbSave(m, cleanDoc(st.doc)); toast(L('تم النسخ', 'Duplicated'), ''); goBoard(m.id); },
    remove: async () => { if (!(await confirmDialog(L('حذف هذه اللوحة نهائياً؟', 'Delete this board permanently?')))) return; dirty = false; dead = true; await wbDelete(meta.id); try { localStorage.removeItem(LAST_KEY); } catch (e) { /* ignore */ } location.hash = '#/whiteboard/list'; }
  });
  return () => { flush(); dead = true; window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', onVis); try { ui.destroy(); } catch (e) { /* ignore */ } restore(); };
}

async function render(root, ctx) {
  const args = (ctx && ctx.args) || [], params = (ctx && ctx.params) || {}; const a0 = args[0] || '';
  if (a0 === 'list') return renderList(root);
  if (a0 === 'new') {
    const link = params.note ? { type: 'note', id: params.note } : params.doc ? { type: 'doc', id: params.doc } : null; let name = '';
    if (link && link.type === 'note') { try { const n = await db.get('notes', link.id); if (n) name = str(n.title, 80); } catch (e) { /* ignore */ } }
    const m = await wbCreate({ name, mode: link ? 'explain' : 'free', link }); location.replace('#/whiteboard/' + m.id); return () => {};
  }
  if (a0) return openBoard(root, a0, ctx);
  let last = ''; try { last = localStorage.getItem(LAST_KEY) || ''; } catch (e) { /* ignore */ }
  if (last && (await db.get('whiteboards', last))) return openBoard(root, last, ctx);
  return renderList(root);
}
