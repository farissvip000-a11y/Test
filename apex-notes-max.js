/* APEX v10 — Notes rebuilt from scratch (Fariss rated old notes 3/10:
   «وصلها ماكس تطوير من الصفر لاقصي اداء»).
   Takes over #/notes only. Same IndexedDB store 'notes' (fariss-uni):
   old records are migrated additively in place — id/title/body/tags/
   subjectId/documentId/favorite/folder/pinned/trashedAt all preserved,
   nothing deleted. New fields: links[], ink[], searchText, templateId.
   Rich editor (headings/lists/bold/italic/underline/quote/highlight via
   color wheel), pen+eraser drawing inside the note, links to file/page/
   video-moment/anatomy structure, instant Arabic-normalized search,
   tags+folders, pin+favorite, study templates, export/backup JSON+MD,
   silent autosave (no badge), capped rendering for weak phones.
   Fariss 2026-12-28: «الملاحظات يكون فيها ملفات برضو ويكون في تاغ او
   اي شئ استدعي ملاحظة داخل ملف» — attachments inside the note itself
   (library reference or device file saved to local 'blobs' store,
   opened in-note: image/video/audio/PDF native, PPT slides text+images
   via JSZip), and a unique short call tag per note (#عظمة-العضد)
   shown + copyable + renamable; summoning from inside a file lives in
   apex-note-summon.js. Zero network. */
(function () {
  'use strict';
  if (window.__apexNotesMax) return; window.__apexNotesMax = true;

  /* ---------- tiny IDB layer over the existing app database ---------- */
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
  const del = (s, id) => tx(s, 'readwrite', (o) => o.delete(id));

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').normalize('NFKC').toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  const plainOf = (html) => { const t = document.createElement('template'); t.innerHTML = String(html || ''); return (t.content.textContent || '').replace(/\s+/g, ' ').trim(); };
  const uid = () => 'note-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const fmtT = (sec) => { sec = Math.max(0, Math.floor(sec || 0)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); };
  const parseT = (str) => { const p = String(str || '').trim().split(':').map(Number); if (p.some(isNaN) || !p.length) return 0; return p.reduce((a, b) => a * 60 + b, 0); };
  /* call tag: short unique slug, Arabic kept (#عظمة-العضد) */
  const slugTag = (s) => String(s || '').normalize('NFKC').trim().replace(/^#+/, '')
    .replace(/[ً-ٰٟـ]/g, '').replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'ملاحظة';
  const uniqueTag = (base, used) => { let t = slugTag(base), i = 2; while (used.has(norm(t))) t = slugTag(base) + '-' + (i++); used.add(norm(t)); return t; };
  const fmtSize = (b) => !b ? '' : b < 1024 ? b + 'B' : b < 1048576 ? Math.round(b / 1024) + 'KB' : (b / 1048576).toFixed(1) + 'MB';
  const kindOf = (name, mime, kind) => {
    const s = ((name || '') + ' ' + (mime || '') + ' ' + (kind || '')).toLowerCase();
    if (/image|\.(png|jpe?g|gif|webp|bmp|svg)$/.test(s) || kind === 'image') return 'image';
    if (/video|\.(mp4|webm|mov|mkv|3gp)$/.test(s) || kind === 'video') return 'video';
    if (/audio|\.(mp3|m4a|ogg|opus|wav|aac)$/.test(s) || kind === 'audio') return 'audio';
    if (/pdf/.test(s) || kind === 'pdf') return 'pdf';
    if (/ppt|presentation|\.(pptx?|ppsx?|odp)$/.test(s) || kind === 'pptx') return 'ppt';
    return 'file';
  };
  const KIND_AR = { image: '🖼 صورة', video: '🎬 فيديو', audio: '🎧 صوت', pdf: '📕 PDF', ppt: '📊 عرض تقديمي', file: '📄 ملف' };

  /* own sanitizer: like the app one, plus safe highlight color (style
     background/color with a plain hex/rgb value only) */
  const OK = new Set(['B','STRONG','I','EM','U','S','BR','P','DIV','SPAN','UL','OL','LI','H1','H2','H3','BLOCKQUOTE','CODE','PRE','SUB','SUP','HR','MARK']);
  function sanitize(html) {
    const tpl = document.createElement('template'); tpl.innerHTML = String(html || '');
    const walk = (node) => {
      for (const el of [...node.childNodes]) {
        if (el.nodeType !== 1) { if (el.nodeType !== 3) el.remove(); continue; }
        walk(el);
        if (!OK.has(el.tagName)) { el.replaceWith(...el.childNodes); continue; }
        for (const a of [...el.attributes]) {
          const n = a.name.toLowerCase();
          if (n === 'dir') continue;
          if (n === 'style') {
            const keep = [];
            for (const part of a.value.split(';')) {
              const [k, v] = part.split(':').map((x) => (x || '').trim());
              if ((k === 'background-color' || k === 'color') && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i.test(v)) keep.push(k + ':' + v);
            }
            if (keep.length) el.setAttribute('style', keep.join(';')); else el.removeAttribute('style');
            continue;
          }
          el.removeAttribute(a.name);
        }
      }
    };
    walk(tpl.content);
    return tpl.innerHTML;
  }

  const TEMPLATES = {
    qa: { name: '❓ سؤال وجواب', tags: ['أسئلة'], body: '<h2>السؤال</h2><p></p><h2>الجواب</h2><p></p><h2>لماذا؟ (التعليل)</h2><p></p><h2>فخ الامتحان</h2><p></p>' },
    summary: { name: '📝 ملخص درس', tags: ['ملخص'], body: '<h2>الفكرة الكبرى</h2><p></p><h2>أهم النقاط</h2><ul><li></li></ul><h2>أرقام وقيم للحفظ</h2><p></p><h2>اربطها بما قبلها</h2><p></p>' },
    mistakes: { name: '⚠️ دفتر الأخطاء', tags: ['أخطاء'], body: '<h2>الخطأ</h2><p></p><h2>الصواب</h2><p></p><h2>سبب الخطأ</h2><p></p><h2>قاعدة تمنع تكراره</h2><p></p>' },
    anatomy: { name: '🦴 بنية تشريحية', tags: ['تشريح'], body: '<h2>الاسم والموقع</h2><p></p><h2>المنشأ والمرتكز</h2><p></p><h2>التغذية الدموية والعصبية</h2><p></p><h2>الوظيفة</h2><p></p><h2>الأهمية السريرية</h2><p></p>' },
    compare: { name: '⚖️ مقارنة', tags: ['مقارنة'], body: '<h2>وجه المقارنة</h2><p></p><h2>أوجه الشبه</h2><p></p><h2>أوجه الاختلاف</h2><p></p><h2>خلاصة للامتحان</h2><p></p>' },
    lecture: { name: '🎓 محاضرة', tags: ['محاضرة'], body: '<h2>الأهداف</h2><p></p><h2>النقاط الأساسية</h2><p></p><h2>أمثلة سريرية</h2><p></p><h2>أسئلة للمراجعة</h2><p></p>' },
  };

  /* ---------- additive migration: never deletes, never rewrites body ---------- */
  let migrated = false;
  async function migrate(notes) {
    if (migrated) return notes;
    migrated = true;
    let changed = 0;
    const usedTags = new Set(notes.map((n) => n.callTag).filter(Boolean).map(norm));
    for (const n of notes) {
      let dirty = false;
      if (!Array.isArray(n.links)) { n.links = []; dirty = true; }
      if (!Array.isArray(n.ink)) { n.ink = []; dirty = true; }
      if (!Array.isArray(n.tags)) { n.tags = []; dirty = true; }
      if (!Array.isArray(n.attachments)) { n.attachments = []; dirty = true; }
      if (!n.callTag) { n.callTag = uniqueTag(n.title || (n.tags[0]) || 'ملاحظة', usedTags); dirty = true; }
      if (n.pinned === undefined) { n.pinned = 0; dirty = true; }
      if (!n.searchText || !n.searchText.includes(norm(n.callTag))) {
        n.searchText = norm((n.title || '') + ' #' + n.callTag + ' ' + plainOf(n.body) + ' ' + n.tags.join(' ') + ' ' + n.attachments.map((a) => a.name).join(' '));
        dirty = true;
      }
      // legacy single attachment becomes a first-class link, original field kept
      if (n.documentId && !n.links.some((l) => l.type === 'file' && l.docId === n.documentId)) {
        n.links.push({ type: 'file', docId: n.documentId, label: '' }); dirty = true;
      }
      if (dirty) { changed++; try { await put('notes', n); } catch (e) { /* keep in memory */ } }
    }
    try { localStorage.setItem('apex-notes-max-migrated', JSON.stringify({ at: Date.now(), total: notes.length, changed })); } catch (e) {}
    return notes;
  }

  /* ---------- styles: fills container, no wasted space ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .anm{height:100%;min-height:0;display:flex;flex-direction:column;gap:10px;padding:4px 2px}
  .anm-menu{border:1px solid var(--border,#ccc);border-radius:12px;padding:8px;background:var(--surface,#fff)}
  .anm-menu>summary{cursor:pointer;font-weight:800;min-height:44px;display:flex;align-items:center;list-style:none}
  .anm-menu-body{display:flex;flex-direction:column;gap:10px;padding-top:8px;overflow:auto;max-height:55dvh}
  .anm-ed{border:none!important;background:transparent!important;font-size:17px}
  .anm *{box-sizing:border-box}
  .anm-head{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .anm-head h2{margin:0;font-size:20px}
  .anm button{min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid var(--border,#ccc);background:var(--surface,#fff);color:var(--text,#111);font:inherit;font-weight:700;cursor:pointer}
  .anm button.pri{background:var(--accent,#172B3A);color:#fff;border-color:transparent}
  .anm button.on{outline:3px solid var(--accent,#172B3A);outline-offset:1px}
  .anm input[type=search],.anm input[type=text],.anm select{min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid var(--border,#ccc);background:var(--surface,#fff);color:var(--text,#111);font:inherit}
  .anm-search{flex:1;min-width:140px}
  .anm-chips{display:flex;gap:6px;flex-wrap:wrap}
  .anm-chips button{min-height:36px;padding:4px 10px;border-radius:999px;font-weight:600}
  .anm-list{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(240px,100%),1fr));gap:8px;align-content:start;padding-bottom:8px}
  .anm-card{border:1px solid var(--border,#ccc);border-radius:12px;padding:10px;background:var(--surface,#fff);cursor:pointer;display:flex;flex-direction:column;gap:4px}
  .anm-card b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .anm-card .pv{color:var(--muted,#666);font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .anm-meta{display:flex;gap:4px;flex-wrap:wrap;font-size:12px;color:var(--muted,#666)}
  .anm-meta span{border:1px solid var(--border,#ddd);border-radius:999px;padding:1px 7px}
  .anm-title{font-size:20px;font-weight:800;border:none!important;background:transparent!important;padding:6px 2px!important;width:100%}
  .anm-tools{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
  .anm-tools button{min-height:40px;padding:6px 10px}
  .anm-ed{flex:1;min-height:120px;overflow:auto;border:1px solid var(--border,#ccc);border-radius:12px;padding:12px;background:var(--surface,#fff);line-height:1.8}
  .anm-ed:focus{outline:2px solid var(--accent,#172B3A)}
  .anm-ed h1{font-size:24px}.anm-ed h2{font-size:20px}.anm-ed h3{font-size:17px}
  .anm-draw{position:relative;border:1px solid var(--border,#ccc);border-radius:12px;background:#fffdf4;min-height:220px}
  .anm-draw canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
  .anm-wheelwrap{display:none;flex-direction:column;gap:6px;align-items:center;border:1px solid var(--border,#ccc);border-radius:12px;padding:10px;background:var(--surface,#fff)}
  .anm-wheelwrap.on{display:flex}
  .anm-wheel{width:min(180px,70vw,40dvh);height:min(180px,70vw,40dvh);border-radius:50%;cursor:crosshair;touch-action:none;border:2px solid var(--border,#ccc);background:radial-gradient(circle,#fff 0%,rgba(255,255,255,0) 70%),conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)}
  .anm-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .anm-row>*{flex:1;min-width:min(120px,100%)}
  .anm-row button{flex:0 0 auto}
  .anm-link{display:flex;gap:6px;align-items:center;border:1px solid var(--border,#ddd);border-radius:10px;padding:6px 10px}
  .anm-link button{min-height:36px}
  .anm-empty{padding:24px;text-align:center;color:var(--muted,#666)}
  .anm-tag{display:inline-flex;gap:6px;align-items:center;border:1px dashed var(--accent,#172B3A);border-radius:999px;padding:4px 12px;font-weight:800}
  .anm-att{display:flex;gap:6px;align-items:center;border:1px solid var(--border,#ddd);border-radius:10px;padding:6px 10px;flex-wrap:wrap}
  .anm-att button{min-height:40px}
  .anm-att .nm{flex:1;min-width:min(120px,100%);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .anm-view{position:fixed;inset:0;z-index:9990;background:rgba(0,0,0,.72);display:flex;flex-direction:column}
  .anm-view-head{display:flex;gap:6px;align-items:center;padding:8px;background:var(--surface,#fff);color:var(--text,#111)}
  .anm-view-head b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .anm-view-body{flex:1;min-height:0;overflow:auto;display:flex;align-items:center;justify-content:center;padding:8px}
  .anm-view-body img,.anm-view-body video{max-width:100%;max-height:100%;border-radius:8px}
  .anm-view-body iframe{width:100%;height:100%;border:0;background:#fff;border-radius:8px}
  .anm-slides{width:100%;max-width:900px;display:flex;flex-direction:column;gap:10px}
  .anm-slide{background:#fff;color:#111;border-radius:12px;padding:14px;line-height:1.9;white-space:pre-wrap}
  .anm-slide img{max-width:100%;border-radius:8px;margin-top:8px}`;
  document.head.appendChild(css);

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
  const download = (blob, name) => { const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
  const toMd = (n) => '# ' + (n.title || 'بدون عنوان') + '\n\n' +
    (n.callTag ? 'تاغ الاستدعاء: #' + n.callTag + '\n\n' : '') +
    ((n.tags || []).length ? 'وسوم: ' + n.tags.map((t) => '#' + t).join(' ') + '\n\n' : '') +
    plainOf(String(n.body || '').replace(/<\/(h[1-3]|p|li|div|blockquote)>/gi, '\n')) +
    ((n.attachments || []).length ? '\n\nمرفقات داخل الملاحظة:\n' + n.attachments.map((a) => '- ' + a.name).join('\n') : '') +
    ((n.links || []).length ? '\n\nروابط:\n' + n.links.map((l) => '- ' + linkLabel(l)).join('\n') : '') + '\n';
  function linkLabel(l) {
    if (l.type === 'file') return '📄 ' + (l.label || 'ملف');
    if (l.type === 'page') return '📖 ' + (l.label || 'ملف') + ' — صفحة ' + l.page;
    if (l.type === 'video') return '🎬 ' + (l.label || 'فيديو') + ' — ' + fmtT(l.at);
    if (l.type === 'anatomy') return '🦴 ' + (l.label || '');
    return '🔗 ' + (l.label || '');
  }

  /* ---------- attachments: open inside the note, never leave it ---------- */
  async function attachmentBlob(att) {
    if (att.blobId) { const r = await getOne('blobs', att.blobId).catch(() => null); if (r && r.blob) return r.blob; }
    if (att.docId) {
      const d = await getOne('documents', att.docId).catch(() => null);
      if (d && d.blobId) { const r = await getOne('blobs', d.blobId).catch(() => null); if (r && r.blob) return r.blob; }
      if (d && d.textCache && att.kind === 'file') return new Blob([d.textCache], { type: 'text/plain;charset=utf-8' });
    }
    return null;
  }
  async function pptSlides(blob) {
    // honest in-note PPT view: each slide's text + its images (JSZip, local)
    const zip = await window.JSZip.loadAsync(await blob.arrayBuffer());
    const names = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
      .sort((a, b) => (+a.match(/\d+/)[0]) - (+b.match(/\d+/)[0]));
    const media = {};
    for (const f of Object.keys(zip.files).filter((x) => /^ppt\/media\//.test(x))) {
      try { media[f.split('/').pop()] = URL.createObjectURL(await zip.files[f].async('blob')); } catch (e) {}
    }
    const out = [];
    for (const f of names) {
      const xml = await zip.files[f].async('string');
      const texts = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]);
      const relName = 'ppt/slides/_rels/' + f.split('/').pop() + '.rels';
      const imgs = [];
      if (zip.files[relName]) {
        const rel = await zip.files[relName].async('string');
        for (const m of rel.matchAll(/Target="[^"]*media\/([^"]+)"/g)) if (media[m[1]]) imgs.push(media[m[1]]);
      }
      out.push({ text: texts.join('\n'), imgs });
    }
    return out;
  }
  async function openAttachment(att) {
    const blob = await attachmentBlob(att);
    const view = h('div', { class: 'anm-view', role: 'dialog', 'aria-label': 'مرفق: ' + att.name });
    const body = h('div', { class: 'anm-view-body' });
    let url = null;
    const close = () => { if (url) URL.revokeObjectURL(url); view.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    view.append(h('div', { class: 'anm-view-head' },
      h('b', null, (KIND_AR[att.kind] || '📄') + ' ' + att.name),
      blob ? h('button', { type: 'button', onclick: () => download(blob, att.name) }, '⬇️ تنزيل نسخة') : null,
      h('button', { type: 'button', onclick: close }, '✕ إغلاق')), body);
    document.body.append(view);
    if (!blob) { body.append(h('div', { class: 'anm-slide' }, '⚠️ المرفق غير موجود محليًا (ربما حُذف الملف الأصلي من المكتبة).')); return; }
    try {
      if (att.kind === 'ppt') {
        body.append(h('div', { class: 'anm-slide' }, 'جارٍ فتح الشرائح داخل الملاحظة…'));
        const slides = await pptSlides(blob);
        body.textContent = '';
        const wrap = h('div', { class: 'anm-slides' });
        slides.forEach((s, i) => wrap.append(h('div', { class: 'anm-slide' },
          h('b', null, 'شريحة ' + (i + 1) + ' / ' + slides.length), '\n' + (s.text || '(بلا نص)'),
          s.imgs.map((u) => h('img', { src: u, alt: 'صورة من الشريحة ' + (i + 1) })))));
        if (!slides.length) wrap.append(h('div', { class: 'anm-slide' }, 'لم أجد شرائح قابلة للقراءة في هذا الملف.'));
        body.append(wrap);
        return;
      }
      if (att.kind === 'audio' && window.ApexPersistentAudio) {
        // Persistent player: closing this dialog / navigating anywhere in
        // APEX (PDF included) must not stop the sound (Fariss 2026-12-31).
        const route = (location.hash || '').replace(/^#\//, '');
        const play = h('button', { type: 'button', style: 'min-height:48px;padding:10px 22px;font-weight:800',
          onclick: () => window.ApexPersistentAudio.load({ id: 'att:' + (att.blobId || att.docId || att.name), title: att.name, route, blob, autoplay: true }) },
          '▶ تشغيل — يستمر في أي مكان داخل APEX');
        body.append(h('div', { class: 'anm-slide' }, play,
          h('p', null, 'تحكّم فيه من شريط الصوت أسفل الشاشة حتى بعد إغلاق الملاحظة وفتح PDF أو أي قسم.')));
        return;
      }
      url = URL.createObjectURL(blob);
      if (att.kind === 'image') body.append(h('img', { src: url, alt: att.name }));
      else if (att.kind === 'video') body.append(h('video', { src: url, controls: '', playsinline: '' }));
      else if (att.kind === 'audio') body.append(h('audio', { src: url, controls: '', style: 'width:100%;max-width:560px' }));
      else if (att.kind === 'pdf') body.append(h('iframe', { src: url, title: att.name }));
      else if (/text|json|markdown/.test(att.mime || '') || /\.(txt|md|json)$/i.test(att.name)) {
        body.append(h('div', { class: 'anm-slide', style: 'width:100%;max-width:900px' }, (await blob.text()).slice(0, 200000)));
      } else body.append(h('div', { class: 'anm-slide' }, 'هذا النوع لا يُعرض داخل الملاحظة؛ استخدم «⬇️ تنزيل نسخة».'));
    } catch (e) {
      body.textContent = '';
      body.append(h('div', { class: 'anm-slide' }, 'تعذّر فتح المرفق داخل الملاحظة: ' + (e && e.message || e)));
    }
  }

  /* color wheel popover (same idea as pen wheel): any color generated */
  function wheel(onPick) {
    const wrap = h('div', { class: 'anm-wheelwrap' });
    const cv = h('canvas', { class: 'anm-wheel', width: 180, height: 180, 'aria-label': 'دائرة الألوان' });
    const light = h('input', { type: 'range', min: 10, max: 90, value: 65, 'aria-label': 'إضاءة اللون' });
    const prev = h('div', { class: 'anm-row' }, h('span', null, 'اللون:'));
    const dot = h('span', { style: 'width:30px;height:30px;border-radius:50%;border:2px solid #ccc;display:inline-block' });
    prev.append(dot);
    let hue = 50, sat = 90;
    const emit = () => { const c = `hsl(${hue},${sat}%,${light.value}%)`; dot.style.background = c; onPick(c); };
    const pick = (e) => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      hue = Math.round((Math.atan2(y, x) * 180 / Math.PI + 450) % 360);
      sat = Math.round(Math.min(1, Math.hypot(x, y) * 2) * 100);
      emit();
    };
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pick(e); });
    cv.addEventListener('pointermove', (e) => { if (e.buttons) pick(e); });
    light.addEventListener('input', emit);
    wrap.append(cv, h('label', null, 'الإضاءة ', light), prev);
    return wrap;
  }

  /* ---------- list view ---------- */
  let cache = null; // notes in memory: search is instant, no IDB per keystroke
  async function loadNotes(force) {
    if (!cache || force) cache = await migrate(await getAll('notes'));
    return cache;
  }

  async function renderList(root) {
    const notes = await loadNotes();
    let q = '', folder = '', tag = '', favOnly = false, trash = false, shown = 60;
    const out = h('div', { class: 'anm-list' });
    const chips = h('div', { class: 'anm-chips' });
    const search = h('input', { class: 'anm-search', type: 'search', placeholder: '🔎 ابحث في الملاحظات…', 'aria-label': 'بحث في الملاحظات',
      oninput: debounce((e) => { q = norm(e.target.value); shown = 60; draw(); }, 80) });
    const tplSel = h('select', { 'aria-label': 'قالب مذاكرة' },
      h('option', { value: '' }, '📋 من قالب…'),
      Object.entries(TEMPLATES).map(([k, t]) => h('option', { value: k }, t.name)));
    tplSel.addEventListener('change', async () => {
      const t = TEMPLATES[tplSel.value]; if (!t) return;
      const n = { id: uid(), title: t.name.replace(/^\S+\s/, ''), body: t.body, tags: t.tags.slice(), subjectId: null, documentId: null,
        favorite: 0, pinned: 0, folder: null, links: [], ink: [], templateId: tplSel.value, created: Date.now(), updated: Date.now(), searchText: '' };
      await put('notes', n); cache = null; location.hash = '#/notes/' + n.id;
    });
    const head = h('div', { class: 'anm-head' },
      h('h2', null, 'الملاحظات'),
      h('button', { class: 'pri', onclick: async () => {
        const n = { id: uid(), title: '', body: '<p></p>', tags: [], subjectId: null, documentId: null, favorite: 0, pinned: 0,
          folder: null, links: [], ink: [], created: Date.now(), updated: Date.now(), searchText: '' };
        await put('notes', n); cache = null; location.hash = '#/notes/' + n.id;
      } }, '➕ ملاحظة جديدة'),
      h('button', { title: 'تصدير كل الملاحظات Markdown', onclick: () => {
        const live = notes.filter((n) => !n.trashedAt);
        download(new Blob([live.map(toMd).join('\n---\n\n')], { type: 'text/markdown;charset=utf-8' }), 'apex-notes.md');
      } }, '⬇️ تصدير'),
      h('button', { title: 'نسخة احتياطية كاملة للملاحظات JSON', onclick: () => {
        download(new Blob([JSON.stringify({ app: 'APEX27-notes', version: 2, exportedAt: new Date().toISOString(), notes }, null, 1)], { type: 'application/json' }), 'apex-notes-backup.json');
      } }, '💾 نسخة احتياطية'));
    const menu = h('details', { class: 'anm-menu' }, h('summary', null, '⋯ أدوات الملاحظات'),
      h('div', { class: 'anm-menu-body' }, search, tplSel, chips));
    menu.querySelector('.anm-menu-body').append(...[...head.querySelectorAll('button')].filter(b=>/تصدير|نسخة/.test(b.textContent)));
    head.append(menu);
    root.append(h('div', { class: 'anm' }, head, out));

    function draw() {
      const folders = [...new Set(notes.filter((n) => !n.trashedAt).map((n) => n.folder).filter(Boolean))].sort();
      const tags = [...new Set(notes.filter((n) => !n.trashedAt).flatMap((n) => n.tags || []))].sort().slice(0, 24);
      chips.textContent = '';
      const chip = (label, active, fn) => h('button', { class: active ? 'on' : '', onclick: fn }, label);
      chips.append(
        chip('الكل', !folder && !tag && !favOnly && !trash, () => { folder = tag = ''; favOnly = trash = false; draw(); }),
        chip('⭐ المفضلة', favOnly, () => { favOnly = !favOnly; draw(); }),
        folders.map((f) => chip('📁 ' + f, folder === f, () => { folder = folder === f ? '' : f; draw(); })),
        tags.map((t) => chip('#' + t, tag === t, () => { tag = tag === t ? '' : t; draw(); })),
        chip('🗑 السلة' + (notes.some((n) => n.trashedAt) ? ' (' + notes.filter((n) => n.trashedAt).length + ')' : ''), trash, () => { trash = !trash; draw(); }));
      const toks = q.split(' ').filter(Boolean);
      const pool = notes
        .filter((n) => trash ? n.trashedAt : !n.trashedAt)
        .filter((n) => !folder || n.folder === folder)
        .filter((n) => !tag || (n.tags || []).includes(tag))
        .filter((n) => !favOnly || n.favorite)
        .filter((n) => !toks.length || toks.every((t) => (n.searchText || norm((n.title || '') + ' ' + plainOf(n.body))).includes(t)))
        .sort((a, b) => (b.pinned || 0) - (a.pinned || 0) || (b.updated || 0) - (a.updated || 0));
      out.textContent = '';
      if (!pool.length) { out.append(h('div', { class: 'anm-empty' }, trash ? 'السلة فارغة.' : 'لا ملاحظات مطابقة. اضغط «➕ ملاحظة جديدة» أو اختر قالب مذاكرة.')); return; }
      for (const n of pool.slice(0, shown)) {
        out.append(h('div', { class: 'anm-card', role: 'button', tabindex: '0',
          onclick: () => { location.hash = '#/notes/' + n.id; } },
          h('b', null, (n.pinned ? '📌 ' : '') + (n.favorite ? '⭐ ' : '') + (n.title || 'بدون عنوان')),
          h('div', { class: 'pv' }, plainOf(n.body).slice(0, 160) || '…'),
          h('div', { class: 'anm-meta' },
            n.folder ? h('span', null, '📁 ' + n.folder) : null,
            n.callTag ? h('span', { title: 'تاغ الاستدعاء' }, '🏷 #' + n.callTag) : null,
            (n.tags || []).slice(0, 3).map((t) => h('span', null, '#' + t)),
            (n.attachments || []).length ? h('span', null, '📎 ' + n.attachments.length) : null,
            (n.links || []).length ? h('span', null, '🔗 ' + n.links.length) : null,
            (n.ink || []).length ? h('span', null, '✏️ رسم') : null,
            h('span', null, new Date(n.updated || n.created || Date.now()).toLocaleDateString('ar-u-nu-latn')))));
      }
      if (pool.length > shown) out.append(h('button', { onclick: () => { shown += 60; draw(); } }, 'عرض المزيد (' + (pool.length - shown) + ')'));
    }
    draw();
  }

  /* ---------- editor view ---------- */
  async function renderEditor(root, id) {
    const notes = await loadNotes();
    const n = notes.find((x) => x.id === id) || await getOne('notes', id);
    if (!n) { root.append(h('div', { class: 'anm-empty' }, 'الملاحظة غير موجودة.')); return; }
    n.links = n.links || []; n.ink = n.ink || []; n.tags = n.tags || []; n.attachments = n.attachments || [];
    if (!n.callTag) {
      const used = new Set(notes.filter((x) => x.id !== n.id).map((x) => x.callTag).filter(Boolean).map(norm));
      n.callTag = uniqueTag(n.title || n.tags[0] || 'ملاحظة', used);
    }
    const docs = (await getAll('documents').catch(() => []))
      .filter((d) => d.kind !== 'note')
      .map((d) => ({ id: d.id, name: d.name || d.fileName || 'ملف', kind: d.kind, mime: d.mime || '', size: d.size || 0, blobId: d.blobId || null }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const title = h('input', { class: 'anm-title', type: 'text', value: n.title || '', placeholder: 'عنوان الملاحظة…', dir: 'auto', 'aria-label': 'العنوان' });
    const ed = h('div', { class: 'anm-ed selectable', contenteditable: 'true', dir: 'auto', 'aria-label': 'نص الملاحظة', html: sanitize(n.body || '<p></p>') });
    const tagsIn = h('input', { type: 'text', value: n.tags.join(' '), placeholder: 'وسوم مفصولة بمسافة', 'aria-label': 'الوسوم' });
    const folderIn = h('input', { type: 'text', value: n.folder || '', placeholder: 'المجلد (مثال: تشريح/عضلات)', 'aria-label': 'المجلد' });
    const words = h('span', { class: 'anm-meta' });

    /* silent autosave: writes quietly, no badge ever (Fariss 2026-12-27) */
    let saving = false, again = false;
    const save = async () => {
      if (saving) { again = true; return; }
      saving = true;
      n.title = title.value.trim();
      n.body = sanitize(ed.innerHTML);
      n.tags = [...new Set(tagsIn.value.split(/[\s,،]+/).filter(Boolean).map((x) => x.replace(/^#/, '')))];
      n.folder = folderIn.value.trim() || null;
      n.updated = Date.now();
      n.searchText = norm(n.title + ' #' + (n.callTag || '') + ' ' + plainOf(n.body) + ' ' + n.tags.join(' ') + ' ' + n.links.map(linkLabel).join(' ') + ' ' + n.attachments.map((a) => a.name).join(' '));
      try { await put('notes', n); } catch (e) { /* retry on next edit */ }
      saving = false;
      if (again) { again = false; save(); }
    };
    const autosave = debounce(save, 600);
    const mark = () => { autosave(); words.textContent = plainOf(ed.innerHTML).split(/\s+/).filter(Boolean).length + ' كلمة'; };
    words.textContent = plainOf(ed.innerHTML).split(/\s+/).filter(Boolean).length + ' كلمة'; /* count only: opening must not bump updated */
    [title, tagsIn, folderIn].forEach((el) => el.addEventListener('input', mark));
    ed.addEventListener('input', mark);
    ed.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || {}).getData ? e.clipboardData.getData('text/plain') : ''); });
    const flush = () => { save(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    window.addEventListener('hashchange', flush); /* leaving the editor inside the debounce window keeps the last edit */

    const cmd = (label, fn, titleTxt) => h('button', { type: 'button', title: titleTxt || label,
      onmousedown: (e) => e.preventDefault(),
      onclick: () => { ed.focus(); fn(); mark(); } }, label);
    const exec = (c, arg) => () => document.execCommand(c, false, arg);
    let hlColor = 'hsl(50,90%,65%)';
    const hlWheel = wheel((c) => { hlColor = c; });
    const tools = h('div', { class: 'anm-tools', role: 'toolbar', 'aria-label': 'تنسيق النص' },
      cmd('عنوان كبير', exec('formatBlock', 'h1')), cmd('عنوان', exec('formatBlock', 'h2')), cmd('نص عادي', exec('formatBlock', 'p')),
      cmd('عريض', exec('bold')), cmd('مائل', exec('italic')), cmd('تحته خط', exec('underline')),
      cmd('• قائمة', exec('insertUnorderedList')), cmd('1. مرقمة', exec('insertOrderedList')), cmd('❝ اقتباس', exec('formatBlock', 'blockquote')),
      cmd('🖍 تظليل', () => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !ed.contains(sel.anchorNode)) {
          words.textContent = 'حدّد نصًا أولًا ثم اضغط التظليل';
          return;
        }
        document.execCommand('styleWithCSS', false, true);
        /* same colour again = remove highlight (toggle), else apply */
        const cur = document.queryCommandValue('hiliteColor');
        const same = cur && hlColor && cur.replace(/\s/g, '').toLowerCase().includes(hlColor.replace(/\s/g, '').toLowerCase().replace('hsl', '').slice(0, 8));
        document.execCommand('hiliteColor', false, same ? 'transparent' : hlColor);
      }, 'تظليل التحديد باللون المختار — اضغط تاني بنفس اللون لإزالته'),
      h('button', { type: 'button', onclick: () => hlWheel.classList.toggle('on') }, '🎨 دائرة الألوان'));

    /* drawing inside the note: pen + eraser, normalized strokes */
    let drawMode = 'off', penColor = '#d32f2f', penW = 3, cur = null, inkUndo = [];
    const drawBox = h('div', { class: 'anm-draw', style: 'display:none' });
    const cv = h('canvas', { 'aria-label': 'مساحة الرسم داخل الملاحظة' });
    drawBox.append(cv);
    const redraw = () => {
      const r = drawBox.getBoundingClientRect(); if (!r.width) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      const g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineCap = g.lineJoin = 'round';
      for (const s of n.ink) {
        g.strokeStyle = s.c; g.lineWidth = s.w; g.beginPath();
        s.pts.forEach(([x, y], i) => i ? g.lineTo(x * r.width, y * r.height) : g.moveTo(x * r.width, y * r.height));
        g.stroke();
      }
    };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    cv.addEventListener('pointerdown', (e) => {
      if (drawMode === 'off') return;
      cv.setPointerCapture(e.pointerId);
      const p = pos(e);
      if (drawMode === 'eraser') {
        inkUndo.push(JSON.stringify(n.ink));
        n.ink = n.ink.filter((s) => !s.pts.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 0.04));
        redraw(); autosave(); return;
      }
      cur = { c: penColor, w: penW, pts: [p] }; n.ink.push(cur); redraw();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!cur) return;
      const p = pos(e), last = cur.pts[cur.pts.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.004) return; // decimate: light on weak phones
      cur.pts.push(p); redraw();
    });
    cv.addEventListener('pointerup', () => { cur = null; autosave(); });
    const penWheel = wheel((c) => { penColor = c; });
    const drawTools = h('div', { class: 'anm-tools' },
      h('button', { type: 'button', onclick: (e) => {
        const open = drawBox.style.display === 'none';
        drawBox.style.display = open ? 'block' : 'none';
        e.currentTarget.textContent = open ? '✏️ إخفاء الرسم' : '✏️ الرسم داخل الملاحظة';
        if (open) { drawMode = 'pen'; requestAnimationFrame(redraw); }
      } }, (n.ink.length ? '✏️ الرسم داخل الملاحظة (' + n.ink.length + ' خط)' : '✏️ الرسم داخل الملاحظة')),
      h('button', { type: 'button', onclick: () => { drawMode = 'pen'; } }, '✏️ القلم'),
      h('button', { type: 'button', onclick: () => { drawMode = 'eraser'; } }, '🧽 المسّاحة'),
      h('button', { type: 'button', onclick: () => penWheel.classList.toggle('on') }, '🎨 لون القلم'),
      [2, 4, 8].map((w) => h('button', { type: 'button', 'aria-label': 'سماكة ' + w, onclick: () => { penW = w; } }, '━'.repeat(w > 4 ? 3 : w > 2 ? 2 : 1))),
      h('button', { type: 'button', onclick: () => { if (inkUndo.length) n.ink = JSON.parse(inkUndo.pop()); else n.ink.pop(); redraw(); autosave(); } }, '↩ تراجع'),
      h('button', { type: 'button', onclick: () => { if (n.ink.length) { inkUndo.push(JSON.stringify(n.ink)); n.ink = []; redraw(); autosave(); } } }, '🗑 مسح الرسم'));

    /* links: file / page / video moment / anatomy structure */
    const linksBox = h('div', { class: 'anm', style: 'height:auto' });
    const drawLinks = () => {
      linksBox.textContent = '';
      linksBox.append(h('b', null, '🔗 روابط الملاحظة'));
      if (!n.links.length) linksBox.append(h('span', { class: 'anm-meta' }, 'لا روابط بعد — اربطها بملف أو صفحة أو لحظة فيديو أو عضو تشريحي.'));
      n.links.forEach((l, i) => {
        linksBox.append(h('div', { class: 'anm-link' },
          h('span', { style: 'flex:1' }, linkLabel(l)),
          l.docId ? h('button', { type: 'button', onclick: async () => {
            await save();
            try { localStorage.setItem('apex-notes-open-link', JSON.stringify({ docId: l.docId, page: l.page || null, at: l.at || null, ts: Date.now() })); } catch (e) {}
            location.hash = '#/library/doc/' + l.docId;
          } }, 'فتح') : null,
          l.type === 'anatomy' ? h('button', { type: 'button', onclick: async () => {
            await save();
            try { localStorage.setItem('apex-notes-open-anatomy', JSON.stringify({ name: l.label, ts: Date.now() })); } catch (e) {}
            location.hash = '#/anatomy';
          } }, 'فتح التشريح') : null,
          h('button', { type: 'button', 'aria-label': 'حذف الرابط', onclick: () => { n.links.splice(i, 1); drawLinks(); autosave(); } }, '✕')));
      });
    };
    const docSel = h('select', { 'aria-label': 'اختر ملفًا' },
      h('option', { value: '' }, 'اختر ملفًا من المكتبة…'),
      docs.map((d) => h('option', { value: d.id }, d.name)));
    const pageIn = h('input', { type: 'text', placeholder: 'صفحة (اختياري)', 'aria-label': 'رقم الصفحة', inputmode: 'numeric' });
    const atIn = h('input', { type: 'text', placeholder: 'لحظة فيديو mm:ss (اختياري)', 'aria-label': 'لحظة الفيديو' });
    const anatIn = h('input', { type: 'text', placeholder: 'عضو تشريحي (مثال: Humerus)', 'aria-label': 'عضو تشريحي', dir: 'auto' });
    const addLinkRow = h('div', { class: 'anm-row' }, docSel, pageIn, atIn,
      h('button', { type: 'button', onclick: () => {
        const d = docs.find((x) => x.id === docSel.value);
        if (!d) return;
        if (atIn.value.trim()) n.links.push({ type: 'video', docId: d.id, label: d.name, at: parseT(atIn.value) });
        else if (pageIn.value.trim()) n.links.push({ type: 'page', docId: d.id, label: d.name, page: parseInt(pageIn.value, 10) || 1 });
        else n.links.push({ type: 'file', docId: d.id, label: d.name });
        if (!n.documentId) n.documentId = d.id;
        pageIn.value = atIn.value = ''; drawLinks(); autosave();
      } }, '➕ اربط الملف'));
    const addAnatRow = h('div', { class: 'anm-row' }, anatIn,
      h('button', { type: 'button', onclick: () => {
        const name = anatIn.value.trim(); if (!name) return;
        n.links.push({ type: 'anatomy', label: name }); anatIn.value = ''; drawLinks(); autosave();
      } }, '🦴 اربط عضوًا'));

    /* call tag + attachments inside the note (Fariss 2026-12-28) */
    const tagChip = h('span', { class: 'anm-tag', title: 'تاغ استدعاء الملاحظة داخل أي ملف' }, '🏷 #' + n.callTag);
    const tagIn = h('input', { type: 'text', value: n.callTag, 'aria-label': 'تاغ الاستدعاء', dir: 'auto', style: 'max-width:200px' });
    const tagMsg = h('span', { class: 'anm-meta' }, 'استدعِها داخل أي ملف بزر «📝 استدعِ ملاحظة» أو بكتابة التاغ في البحث.');
    const tagRow = h('div', { class: 'anm-row' }, tagChip,
      h('button', { type: 'button', onclick: async (e) => {
        try { await navigator.clipboard.writeText('#' + n.callTag); e.currentTarget.textContent = '✅ اتنسخ'; }
        catch (err) { tagIn.select(); document.execCommand('copy'); e.currentTarget.textContent = '✅ اتنسخ'; }
        setTimeout(() => { e.currentTarget.textContent = '📋 نسخ التاغ'; }, 1500);
      } }, '📋 نسخ التاغ'),
      tagIn,
      h('button', { type: 'button', onclick: async () => {
        const want = slugTag(tagIn.value);
        const clash = (await loadNotes()).some((x) => x.id !== n.id && norm(x.callTag || '') === norm(want));
        if (clash) { tagMsg.textContent = '⚠️ التاغ #' + want + ' مستخدم في ملاحظة أخرى؛ اختر غيره.'; return; }
        n.callTag = want; tagIn.value = want; tagChip.textContent = '🏷 #' + want;
        tagMsg.textContent = '✅ التاغ بقى #' + want; autosave();
      } }, 'حفظ التاغ'),
      tagMsg);
    const attBox = h('div', { class: 'anm', style: 'height:auto' });
    const drawAtt = () => {
      attBox.textContent = '';
      attBox.append(h('b', null, '📎 ملفات داخل الملاحظة (' + n.attachments.length + ')'));
      if (!n.attachments.length) attBox.append(h('span', { class: 'anm-meta' }, 'لا مرفقات بعد — أرفق صورة أو PDF أو عرضًا أو صوتًا أو فيديو من المكتبة أو الجهاز، ويفتح هنا داخل الملاحظة.'));
      n.attachments.forEach((att, i) => {
        attBox.append(h('div', { class: 'anm-att' },
          h('span', null, KIND_AR[att.kind] || '📄'),
          h('span', { class: 'nm', title: att.name }, att.name),
          h('span', { class: 'anm-meta' }, [fmtSize(att.size), att.docId ? 'من المكتبة' : 'من الجهاز'].filter(Boolean).join(' · ')),
          h('button', { type: 'button', onclick: () => openAttachment(att) }, '👁 فتح هنا'),
          h('button', { type: 'button', 'aria-label': 'حذف المرفق', onclick: async () => {
            if (!confirm('حذف المرفق «' + att.name + '» من الملاحظة؟' + (att.docId ? '\nالملف الأصلي في المكتبة لا يُحذف.' : ''))) return;
            n.attachments.splice(i, 1);
            if (att.ownBlob && att.blobId) { try { await del('blobs', att.blobId); } catch (e) {} }
            drawAtt(); autosave();
          } }, '🗑 حذف')));
      });
    };
    const attDocSel = h('select', { 'aria-label': 'اختر ملفًا للإرفاق من المكتبة' },
      h('option', { value: '' }, 'اختر ملفًا من المكتبة…'),
      docs.map((d) => h('option', { value: d.id }, d.name)));
    const fileIn = h('input', { type: 'file', multiple: '', accept: 'image/*,video/*,audio/*,.pdf,.ppt,.pptx,.pps,.ppsx,.odp,.txt,.md', style: 'display:none', 'aria-label': 'إرفاق من الجهاز' });
    fileIn.addEventListener('change', async () => {
      for (const f of [...fileIn.files]) {
        const blobId = 'blob-note-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        try {
          await put('blobs', { id: blobId, blob: f, size: f.size, type: f.type });
          n.attachments.push({ id: uid(), name: f.name, kind: kindOf(f.name, f.type), mime: f.type, size: f.size, blobId, ownBlob: 1, added: Date.now() });
        } catch (e) { alert('تعذّر حفظ «' + f.name + '» محليًا: ' + (e && e.message || e)); }
      }
      fileIn.value = ''; drawAtt(); autosave();
    });
    const attRow = h('div', { class: 'anm-row' }, attDocSel,
      h('button', { type: 'button', onclick: () => {
        const d = docs.find((x) => x.id === attDocSel.value);
        if (!d) return;
        if (n.attachments.some((a) => a.docId === d.id)) { alert('هذا الملف مرفق أصلًا في الملاحظة.'); return; }
        n.attachments.push({ id: uid(), name: d.name, kind: kindOf(d.name, d.mime, d.kind), mime: d.mime, size: d.size, docId: d.id, blobId: d.blobId, added: Date.now() });
        drawAtt(); autosave();
      } }, '📎 أرفق من المكتبة'),
      h('button', { type: 'button', onclick: () => fileIn.click() }, '📁 أرفق من الجهاز'),
      fileIn);

    const pinBtn = h('button', { type: 'button', onclick: () => { n.pinned = n.pinned ? 0 : 1; pinBtn.textContent = n.pinned ? '📌 مثبتة' : '📍 تثبيت'; autosave(); } }, n.pinned ? '📌 مثبتة' : '📍 تثبيت');
    const favBtn = h('button', { type: 'button', onclick: () => { n.favorite = n.favorite ? 0 : 1; favBtn.textContent = n.favorite ? '⭐ مفضلة' : '☆ مفضلة'; autosave(); } }, n.favorite ? '⭐ مفضلة' : '☆ مفضلة');
    const head = h('div', { class: 'anm-head' },
      h('button', { type: 'button', onclick: async () => { await save(); cache = null; location.hash = '#/notes'; } }, '→ رجوع'),
      pinBtn, favBtn,
      h('button', { type: 'button', onclick: async () => { await save(); download(new Blob([toMd(n)], { type: 'text/markdown;charset=utf-8' }), (n.title || 'note').replace(/[\\/:*?"<>|]/g, '') + '.md'); } }, '⬇️ تصدير'),
      n.trashedAt
        ? h('button', { type: 'button', onclick: async () => { delete n.trashedAt; await save(); cache = null; location.hash = '#/notes'; } }, '♻️ استعادة')
        : h('button', { type: 'button', onclick: async () => { n.trashedAt = Date.now(); await save(); cache = null; location.hash = '#/notes'; } }, '🗑 السلة'),
      words);
    mark();
    const menu = h('details', { class: 'anm-menu' }, h('summary', null, '⋯ أدوات الملاحظة'),
      h('div', { class: 'anm-menu-body' }, ...[...head.querySelectorAll('button')].filter(b=>!/رجوع/.test(b.textContent)), tools, hlWheel, drawTools, penWheel, drawBox,
        h('div', { class: 'anm-row' }, tagsIn, folderIn), tagRow, attBox, attRow, linksBox, addLinkRow, addAnatRow));
    head.append(menu);
    root.append(h('div', { class: 'anm' }, head, title, ed));
    drawLinks(); drawAtt();
  }

  /* ---------- route takeover: only #/notes ---------- */
  let rendering = '';
  async function route() {
    const m = /^#\/notes(?:\/([^/?]+))?/.exec(location.hash || '');
    if (!m) { rendering = ''; return; }
    const key = m[1] || 'list';
    if (rendering === key) return;
    rendering = key;
    // let the app router paint first, then replace its notes view
    await new Promise((r) => setTimeout(r, 30));
    if (!/^#\/notes/.test(location.hash || '')) { rendering = ''; return; }
    const main = document.getElementById('view') || document.getElementById('main');
    if (!main) { rendering = ''; return; }
    main.textContent = '';
    try {
      if (m[1]) await renderEditor(main, decodeURIComponent(m[1]));
      else await renderList(main);
    } catch (e) {
      main.append(h('div', { class: 'anm-empty' }, 'تعذّر فتح الملاحظات الجديدة: ' + (e && e.message || e)));
      rendering = '';
    }
  }
  window.addEventListener('hashchange', route);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', route);
  else route();
  window.ApexNotesMax = { version: 3, templates: TEMPLATES, _sanitize: sanitize, _norm: norm,
    openAttachment, slugTag, kindOf, KIND_AR, loadNotes: () => loadNotes(true) };
})();
