/* APEX v10 — summon a note inside any file (Fariss 2026-12-28:
   «يكون في تاغ او اي شئ استدعي ملاحظة داخل ملف»).
   In a file reader/player (#/library/doc/<id>) a clear button
   «📝 استدعِ ملاحظة» opens an overlay over the current file: search by
   call tag (#عظمة-العضد) or title, tap a note and it shows above the
   file without leaving it (attachments open in-note via ApexNotesMax).
   Typing an exact #tag in any search box outside the notes screen also
   summons it. Optional: link the summoned note to the current page /
   slide / video moment. Closing returns to the exact same position —
   no navigation ever happens. Local only, zero network. */
(function () {
  'use strict';
  if (window.__apexNoteSummon) return; window.__apexNoteSummon = true;

  let dbP = null;
  const openDb = () => dbP || (dbP = new Promise((res, rej) => {
    const rq = indexedDB.open('fariss-uni');
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  }));
  const tx = async (store, mode, fn) => {
    const db = await openDb();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      const out = fn(t.objectStore(store));
      t.oncomplete = () => res(out && out._v);
      t.onerror = () => rej(t.error);
      if (out && out.onsuccess !== undefined) out.onsuccess = () => { out._v = out.result; };
    });
  };
  const getAll = (s) => tx(s, 'readonly', (o) => o.getAll());
  const getOne = (s, id) => tx(s, 'readonly', (o) => o.get(id));
  const put = (s, v) => tx(s, 'readwrite', (o) => o.put(v));

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => (window.ApexNotesMax && window.ApexNotesMax._norm)
    ? window.ApexNotesMax._norm(s)
    : String(s || '').normalize('NFKC').toLowerCase().replace(/[ً-ٰٟـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat(9)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  };

  const css = document.createElement('style');
  css.textContent = `
  .ans-btn{min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid var(--border,#ccc);
    background:var(--surface,#fff);color:var(--text,#111);font:inherit;font-weight:700;cursor:pointer;white-space:nowrap}
  .ans{position:fixed;inset:0;z-index:9980;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}
  .ans-panel{background:var(--surface,#fff);color:var(--text,#111);width:100%;max-width:760px;max-height:88dvh;
    border-radius:16px 16px 0 0;display:flex;flex-direction:column;gap:8px;padding:12px;box-sizing:border-box}
  .ans-panel *{box-sizing:border-box}
  .ans-head{display:flex;gap:6px;align-items:center}
  .ans-head b{flex:1;font-size:18px}
  .ans-panel button{min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid var(--border,#ccc);
    background:var(--surface,#fff);color:var(--text,#111);font:inherit;font-weight:700;cursor:pointer}
  .ans-panel input[type=search]{min-height:44px;padding:8px 10px;border-radius:10px;width:100%;
    border:1px solid var(--border,#ccc);background:var(--surface,#fff);color:var(--text,#111);font:inherit}
  .ans-list{overflow:auto;display:flex;flex-direction:column;gap:6px;min-height:0}
  .ans-item{display:flex;gap:8px;align-items:center;text-align:start;width:100%}
  .ans-item .t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ans-tag{border:1px dashed var(--accent,#172B3A);border-radius:999px;padding:2px 10px;font-weight:800;white-space:nowrap}
  .ans-body{overflow:auto;line-height:1.9;min-height:0}
  .ans-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .ans-meta{color:var(--muted,#666);font-size:13px}`;
  document.head.appendChild(css);

  /* where am I inside the file right now? (for the optional link) */
  function currentCtx() {
    const cur = window.APEX_CURSOR;
    const m = /library\/doc\/([^/?#]+)/.exec(location.hash || '');
    const docId = (cur && cur.docId) || (m && decodeURIComponent(m[1])) || null;
    if (!docId) return null;
    const name = (cur && cur.name) || (document.querySelector('.doc-title') || {}).textContent || 'ملف';
    const vid = document.querySelector('video');
    if (vid && vid.currentTime > 0) return { type: 'video', docId, label: name.trim(), at: Math.floor(vid.currentTime) };
    const pageIn = document.querySelector('.pdf-page-input');
    const page = (cur && cur.page) || (pageIn && parseInt(pageIn.value, 10)) || null;
    if (page) return { type: 'page', docId, label: name.trim(), page };
    return { type: 'file', docId, label: name.trim() };
  }
  const ctxLabel = (c) => !c ? '' : c.type === 'video' ? 'لحظة ' + Math.floor(c.at / 60) + ':' + String(c.at % 60).padStart(2, '0')
    : c.type === 'page' ? 'صفحة ' + c.page : 'الملف كله';

  let overlay = null;
  function close() { if (overlay) { overlay.remove(); overlay = null; document.removeEventListener('keydown', onKey); } }
  const onKey = (e) => { if (e.key === 'Escape' && overlay) close(); };

  async function summon(prefillTag) {
    close();
    const ctx = currentCtx();
    const linkedHere = (n) => ctx && (n.links || []).some((l) => l.docId === ctx.docId) ? 1 : 0;
    const notes = (await getAll('notes').catch(() => [])).filter((n) => !n.trashedAt)
      .sort((a, b) => linkedHere(b) - linkedHere(a) || (b.pinned || 0) - (a.pinned || 0) || (b.updated || 0) - (a.updated || 0));
    const list = h('div', { class: 'ans-list' });
    const view = h('div', { class: 'ans-body', style: 'display:none' });
    const search = h('input', { type: 'search', placeholder: '🏷 اكتب التاغ أو عنوان الملاحظة… مثال: #عظمة-العضد', 'aria-label': 'ابحث عن ملاحظة بالتاغ أو العنوان' });
    if (prefillTag) search.value = '#' + prefillTag;
    const linkChk = h('input', { type: 'checkbox', id: 'ans-link-ctx' });
    const panel = h('div', { class: 'ans-panel', role: 'dialog', 'aria-label': 'استدعاء ملاحظة داخل الملف' },
      h('div', { class: 'ans-head' }, h('b', null, '📝 استدعِ ملاحظة داخل الملف'),
        h('button', { type: 'button', onclick: close }, '✕ إغلاق')),
      search,
      ctx ? h('label', { class: 'ans-row' }, linkChk,
        h('span', null, 'اربط الملاحظة المستدعاة بـ' + ctxLabel(ctx) + ' من «' + ctx.label + '»')) : null,
      list, view);
    overlay = h('div', { class: 'ans', onclick: (e) => { if (e.target === overlay) close(); } }, panel);
    document.body.append(overlay);
    document.addEventListener('keydown', onKey);

    async function maybeLink(note) {
      if (!ctx || !linkChk.checked) return '';
      const fresh = await getOne('notes', note.id).catch(() => null);
      if (!fresh) return '';
      fresh.links = fresh.links || [];
      const dup = fresh.links.some((l) => l.docId === ctx.docId && l.type === ctx.type
        && (ctx.type !== 'page' || l.page === ctx.page) && (ctx.type !== 'video' || Math.abs((l.at || 0) - ctx.at) < 2));
      if (!dup) { fresh.links.push(ctx); fresh.updated = Date.now(); await put('notes', fresh).catch(() => {}); }
      return dup ? ' (مرتبطة أصلًا بـ' + ctxLabel(ctx) + ')' : ' ✅ اتربطت بـ' + ctxLabel(ctx);
    }

    async function show(note) {
      const linkedMsg = await maybeLink(note);
      list.style.display = 'none'; search.style.display = 'none';
      view.style.display = 'block'; view.textContent = '';
      const sanitize = window.ApexNotesMax && window.ApexNotesMax._sanitize;
      view.append(
        h('div', { class: 'ans-head' },
          h('b', null, note.title || 'بدون عنوان'),
          note.callTag ? h('span', { class: 'ans-tag' }, '🏷 #' + note.callTag) : null),
        linkedMsg ? h('div', { class: 'ans-meta' }, linkedMsg) : null,
        h('div', { html: sanitize ? sanitize(note.body || '') : esc(note.body || '') }),
        (note.attachments || []).length ? h('b', null, '📎 ملفات داخل الملاحظة') : null,
        (note.attachments || []).map((att) => h('div', { class: 'ans-row' },
          h('span', { style: 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' },
            ((window.ApexNotesMax && window.ApexNotesMax.KIND_AR[att.kind]) || '📄') + ' ' + att.name),
          h('button', { type: 'button', onclick: () => {
            if (window.ApexNotesMax && window.ApexNotesMax.openAttachment) window.ApexNotesMax.openAttachment(att);
          } }, '👁 فتح هنا'))),
        h('div', { class: 'ans-row' },
          h('button', { type: 'button', onclick: () => { view.style.display = 'none'; list.style.display = 'flex'; search.style.display = ''; } }, '→ ملاحظة أخرى'),
          h('button', { type: 'button', onclick: () => { close(); location.hash = '#/notes/' + note.id; } }, '✏️ افتحها كاملة للتحرير')));
    }

    function draw() {
      const q = norm(search.value.replace(/^#/, ''));
      const pool = notes.filter((n) => !q
        || norm(n.callTag || '').includes(q)
        || norm(n.title || '').includes(q)
        || (n.searchText || '').includes(q)).slice(0, 40);
      list.textContent = '';
      if (!pool.length) { list.append(h('div', { class: 'ans-meta' }, 'لا ملاحظة بهذا التاغ أو العنوان.')); return; }
      for (const n of pool) {
        list.append(h('button', { type: 'button', class: 'ans-item', onclick: () => show(n) },
          h('span', { class: 't' }, (linkedHere(n) ? '🔗 ' : '') + (n.pinned ? '📌 ' : '') + (n.title || 'بدون عنوان')),
          (n.attachments || []).length ? h('span', null, '📎 ' + n.attachments.length) : null,
          n.callTag ? h('span', { class: 'ans-tag' }, '#' + n.callTag) : null));
      }
    }
    search.addEventListener('input', draw);
    draw();
    const exact = prefillTag && notes.find((n) => norm(n.callTag || '') === norm(prefillTag));
    if (exact) show(exact); else search.focus();
  }

  /* button inside every file reader/player head */
  function sync() {
    if (!/library\/doc\//.test(location.hash || '')) return;
    const head = document.querySelector('.doc-head');
    if (!head || head.querySelector('.ans-btn')) return;
    head.append(h('button', { type: 'button', class: 'ans-btn', title: 'استدعِ ملاحظة بتاغها فوق هذا الملف',
      onclick: () => summon() }, '📝 استدعِ ملاحظة'));
  }
  let ticking = false;
  const loop = () => { if (document.hidden || ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; sync(); }); };
  addEventListener('hashchange', () => { close(); loop(); });
  /* perf: no MutationObserver on the whole DOM (v5.252 freeze lesson);
     route change + tap + return-to-tab + slow tick cover every mount. */
  document.addEventListener('click', loop, true);
  document.addEventListener('visibilitychange', loop);
  setInterval(loop, 5000); /* batt */
  sync();

  /* typing an exact #tag in any search box (outside notes) summons it */
  let tagTimer = null;
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || el.type !== 'search' || /^#\/notes/.test(location.hash || '')) return;
    const v = String(el.value || '').trim();
    if (!v.startsWith('#') || v.length < 3) return;
    clearTimeout(tagTimer);
    tagTimer = setTimeout(async () => {
      if (String(el.value || '').trim() !== v) return;
      const tag = v.slice(1).trim();
      const notes = await getAll('notes').catch(() => []);
      if (notes.some((n) => !n.trashedAt && norm(n.callTag || '') === norm(tag))) summon(tag);
    }, 450);
  }, true);

  window.ApexNoteSummon = { summon, close };
})();
