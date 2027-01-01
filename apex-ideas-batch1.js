/* APEX ideas batch 1 (Fariss order 2027-01-01): 36, 38, 61, 63, 65, 69.
 * (31 FSRS-6 lives in apex-quality.js; 34 «لماذا؟» in editor/generation.)
 * In-flow only: NO floating button (Zolai alone floats). Offline, local
 * IndexedDB (fariss-uni) only, zero network. Trial, DEVICE UNVERIFIED. */
(function (root) {
  'use strict';
  /* ---- 65: fixed highlight colour meanings (same 5 colours as readers) ---- */
  var HL_MEANINGS = [
    { color: '#ffd83d', key: 'definition', ar: 'تعريف / مصطلح', en: 'Definition / term' },
    { color: '#5fe06f', key: 'fact', ar: 'حقيقة للحفظ', en: 'Fact to memorize' },
    { color: '#4cc3ff', key: 'mechanism', ar: 'آلية / سبب', en: 'Mechanism / cause' },
    { color: '#ff9a3d', key: 'exam', ar: 'مهم للامتحان', en: 'Exam-important' },
    { color: '#e8419b', key: 'confusing', ar: 'ملخبط / يحتاج مراجعة', en: 'Confusing / revisit' }
  ];
  function meaningOf(color) {
    var c = String(color || '').toLowerCase();
    for (var i = 0; i < HL_MEANINGS.length; i++) if (HL_MEANINGS[i].color === c) return HL_MEANINGS[i];
    return null;
  }
  /* ---- 38: 28-day review strip from reviews ---- */
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function streak28(reviews, now) {
    now = now || Date.now();
    var counts = {};
    (reviews || []).forEach(function (r) { var ts = r && (r.ts || r.at || r.created); if (ts) counts[dayKey(ts)] = (counts[dayKey(ts)] || 0) + 1; });
    var days = [], today = new Date(now); today.setHours(12, 0, 0, 0);
    for (var i = 27; i >= 0; i--) {
      var d = new Date(today.getTime() - i * 86400000);
      days.push({ key: dayKey(d.getTime()), date: d, count: counts[dayKey(d.getTime())] || 0, today: i === 0 });
    }
    var streak = 0;
    for (var j = days.length - 1; j >= 0; j--) { if (days[j].count > 0) streak++; else if (j === days.length - 1) continue; else break; }
    return { days: days, streak: streak, total: days.reduce(function (a, x) { return a + x.count; }, 0) };
  }
  /* ---- 63/65/69: sheet-review collection, filters, markdown ---- */
  function collectSheet(doc, notes) {
    var items = [];
    (doc && Array.isArray(doc.highlights) ? doc.highlights : []).forEach(function (hl) {
      if (!hl) return;
      items.push({ kind: 'highlight', id: hl.id, page: hl.page || 1, text: String(hl.text || ''), color: hl.color || '', mark: hl.mark || '', meaning: meaningOf(hl.color) });
    });
    (doc && Array.isArray(doc.pageNotes) ? doc.pageNotes : []).forEach(function (n) {
      if (!n) return;
      items.push({ kind: 'pageNote', id: n.id, page: n.page || 1, text: String(n.text || ''), color: '', mark: n.mark || '', meaning: null });
    });
    (notes || []).filter(function (n) { return n && doc && n.documentId === doc.id; }).forEach(function (n) {
      items.push({ kind: 'note', id: n.id, page: n.page || 0, text: String(n.title || '') + (n.body ? '\n' + String(n.body).replace(/<[^>]+>/g, ' ') : ''), color: '', mark: n.mark || '', meaning: null });
    });
    items.sort(function (a, b) { return (a.page - b.page) || String(a.kind).localeCompare(String(b.kind)); });
    return items;
  }
  function filterSheet(items, f) {
    f = f || {};
    return (items || []).filter(function (it) {
      if (f.mark && it.mark !== f.mark) return false;
      if (f.color && String(it.color).toLowerCase() !== String(f.color).toLowerCase()) return false;
      if (f.kind && it.kind !== f.kind) return false;
      return true;
    });
  }
  function sheetMarkdown(doc, items) {
    var lines = ['# مراجعة شيت: ' + String((doc && doc.name) || ''), ''];
    var lastPage = null;
    (items || []).forEach(function (it) {
      if (it.page !== lastPage) { lines.push('## صفحة ' + (it.page || '—'), ''); lastPage = it.page; }
      var tag = it.kind === 'highlight' ? 'تظليل' + (it.meaning ? ' (' + it.meaning.ar + ')' : '') : it.kind === 'pageNote' ? 'تعليق صفحة' : 'ملاحظة';
      lines.push('- [' + tag + ']' + (it.mark ? ' ' + it.mark : '') + ' ' + it.text.replace(/\s+/g, ' ').trim());
    });
    return lines.join('\n') + '\n';
  }
  function dedupeKey(text, docId, page) {
    return String(docId || '') + '|' + (page || '') + '|' + String(text || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 300);
  }
  var api = { HL_MEANINGS: HL_MEANINGS, meaningOf: meaningOf, streak28: streak28, collectSheet: collectSheet, filterSheet: filterSheet, sheetMarkdown: sheetMarkdown, dedupeKey: dedupeKey };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.ApexIdeasBatch1 = api;
  if (typeof document === 'undefined') return;

  /* ================= browser UI (in-flow only) ================= */
  var ar = function () { return (document.documentElement.lang || 'ar') !== 'en'; };
  var L = function (a, e) { return ar() ? a : e; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function idb(store, mode, fn) {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open('fariss-uni');
      req.onerror = function () { reject(req.error); };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(store)) { db.close(); resolve(mode === 'readonly' ? [] : null); return; }
        var tx = db.transaction(store, mode), os = tx.objectStore(store), out;
        try { out = fn(os); } catch (e) { db.close(); reject(e); return; }
        tx.oncomplete = function () { db.close(); resolve(out && out._v !== undefined ? out._v : out); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      };
    });
  }
  function idbAll(store) {
    return idb(store, 'readonly', function (os) {
      var box = { _v: [] }; var r = os.getAll();
      r.onsuccess = function () { box._v = r.result || []; };
      return box;
    }).catch(function () { return []; });
  }
  function idbGet(store, id) {
    return idb(store, 'readonly', function (os) {
      var box = { _v: null }; var r = os.get(id);
      r.onsuccess = function () { box._v = r.result || null; };
      return box;
    }).catch(function () { return null; });
  }
  function idbPut(store, rec) { return idb(store, 'readwrite', function (os) { os.put(rec); return { _v: rec }; }); }
  function idbDel(store, id) { return idb(store, 'readwrite', function (os) { os.delete(id); return { _v: true }; }); }

  var style = document.createElement('style');
  style.textContent = '.aib1{border:1px solid #0002;border-radius:14px;padding:10px 12px;margin:10px 0;background:var(--card,#fff3)}'
    + '.aib1-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.aib1 button{min-height:44px;padding:6px 12px;border-radius:10px;cursor:pointer}'
    + '.aib1-strip{display:flex;gap:3px;align-items:flex-end;height:44px;margin-top:8px}'
    + '.aib1-day{flex:1;min-width:6px;border-radius:3px 3px 0 0;background:#94a3b866}.aib1-day.on{background:#16a34a}.aib1-day.today{outline:2px solid #b69a68}'
    + '.aib1-item{border-top:1px solid #0001;padding:8px 0}.aib1-dot{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;margin-inline-end:6px;border:1px solid #0003}';
  document.head.appendChild(style);

  var navCtx = { docId: null, page: null, kind: null };
  window.addEventListener('apex:nav', function (e) { if (e.detail) navCtx = e.detail; });
  function docIdFromHash() { var m = String(location.hash).match(/#\/library\/doc\/([^/?]+)/); return m ? decodeURIComponent(m[1]) : navCtx.docId; }

  /* ---- 36 + 38 + entry to 69, top of flashcards ---- */
  function mountCardsPanel(host) {
    if (!host || host.querySelector(':scope > .aib1-cards')) return;
    var box = document.createElement('section'); box.className = 'aib1 aib1-cards';
    var hidden = false;
    try { hidden = localStorage.getItem('apex-aib1-hide36') === '1'; } catch (e) {}
    box.innerHTML = (hidden ? '' : '<div class="aib1-row"><b>' + L('اختبر نفسك بدل إعادة القراءة', 'Test yourself instead of re-reading') + '</b>'
      + '<span>' + L('استرجع الإجابة من ذاكرتك أولًا، ثم اكشفها — الاسترجاع يثبّت أكثر من إعادة القراءة.', 'Recall the answer from memory first, then reveal it — retrieval sticks better than re-reading.') + '</span>'
      + '<button type="button" data-aib1="hide36">' + L('إخفاء', 'Hide') + '</button></div>')
      + '<div class="aib1-row" style="margin-top:6px"><b>' + L('سلسلة المراجعة — آخر ٢٨ يومًا', 'Review streak — last 28 days') + '</b>'
      + '<span data-aib1="streak">…</span>'
      + '<button type="button" data-aib1="sheet">' + L('مراجعة شيت', 'Sheet review') + '</button></div>'
      + '<div class="aib1-strip" data-aib1="strip" aria-label="28"></div>';
    host.prepend(box);
    box.querySelector('[data-aib1="sheet"]').onclick = openSheetReview;
    var hb = box.querySelector('[data-aib1="hide36"]');
    if (hb) hb.onclick = function () { try { localStorage.setItem('apex-aib1-hide36', '1'); } catch (e) {} hb.parentElement.remove(); };
    idbAll('reviews').then(function (reviews) {
      var s = streak28(reviews);
      var el = box.querySelector('[data-aib1="streak"]');
      if (el) el.textContent = L('سلسلة ', 'Streak ') + s.streak + L(' يوم · ', ' days · ') + s.total + L(' مراجعة', ' reviews');
      var strip = box.querySelector('[data-aib1="strip"]');
      if (strip) strip.innerHTML = s.days.map(function (d) {
        var h = d.count ? Math.min(44, 10 + d.count * 4) : 5;
        return '<span class="aib1-day' + (d.count ? ' on' : '') + (d.today ? ' today' : '') + '" style="height:' + h + 'px" title="' + esc(d.key) + ': ' + d.count + '"></span>';
      }).join('');
    });
  }

  /* ---- 69 sheet review (+63 filters/marks, 65 legend/filter) ---- */
  function openSheetReview() {
    Promise.all([idbAll('documents'), idbAll('notes')]).then(function (res) {
      var docs = res[0].filter(function (d) { return d && (d.kind === 'pdf' || d.kind === 'pptx' || (d.highlights && d.highlights.length) || (d.pageNotes && d.pageNotes.length)); });
      var old = document.getElementById('aib1-sheet'); if (old) old.remove();
      var box = document.createElement('section'); box.className = 'aib1'; box.id = 'aib1-sheet';
      var host = document.querySelector('#view, #main, main') || document.body;
      host.prepend(box);
      box.scrollIntoView({ block: 'start' });
      if (!docs.length) { box.innerHTML = '<b>' + L('مراجعة الشيت', 'Sheet review') + '</b><p>' + L('لا مستندات بعد.', 'No documents yet.') + '</p>'; return; }
      var curId = docIdFromHash();
      var sel = docs.filter(function (d) { return d.id === curId; })[0] || docs[0];
      var filter = { mark: '', color: '' };
      function draw() {
        var items = collectSheet(sel, res[1]);
        var shown = filterSheet(items, filter);
        box.innerHTML = '<div class="aib1-row"><b>' + L('مراجعة الشيت', 'Sheet review') + '</b>'
          + '<select data-aib1="doc">' + docs.map(function (d) { return '<option value="' + esc(d.id) + '"' + (d.id === sel.id ? ' selected' : '') + '>' + esc(d.name || d.id) + '</option>'; }).join('') + '</select>'
          + '<button type="button" data-f="mark" data-v="">' + L('الكل', 'All') + '</button>'
          + '<button type="button" data-f="mark" data-v="★">★</button><button type="button" data-f="mark" data-v="؟">؟</button>'
          + HL_MEANINGS.map(function (m) { return '<button type="button" data-f="color" data-v="' + m.color + '" title="' + esc(L(m.ar, m.en)) + '"><span class="aib1-dot" style="background:' + m.color + '"></span>' + esc(L(m.ar, m.en)) + '</button>'; }).join('')
          + '<button type="button" data-aib1="save-note">' + L('حفظ كملاحظة', 'Save as note') + '</button>'
          + '<button type="button" data-aib1="md">' + L('تصدير Markdown', 'Export Markdown') + '</button>'
          + '<button type="button" data-aib1="close">' + L('إغلاق', 'Close') + '</button></div>'
          + '<p class="small">' + L('مفتاح الألوان ثابت: ', 'Fixed colour key: ') + HL_MEANINGS.map(function (m) { return '<span class="aib1-dot" style="background:' + m.color + '"></span>' + esc(L(m.ar, m.en)); }).join(' · ') + '</p>'
          + (shown.length ? shown.map(function (it, i) {
              return '<div class="aib1-item"><div class="aib1-row"><b>' + L('صفحة ', 'Page ') + (it.page || '—') + '</b>'
                + (it.color ? '<span class="aib1-dot" style="background:' + esc(it.color) + '"></span><span>' + esc(it.meaning ? L(it.meaning.ar, it.meaning.en) : '') + '</span>' : '')
                + '<span>' + esc(it.kind === 'highlight' ? L('تظليل', 'Highlight') : it.kind === 'pageNote' ? L('تعليق', 'Comment') : L('ملاحظة', 'Note')) + '</span>'
                + '<button type="button" data-mark="★" data-i="' + i + '" aria-pressed="' + (it.mark === '★') + '">★</button>'
                + '<button type="button" data-mark="؟" data-i="' + i + '" aria-pressed="' + (it.mark === '؟') + '">؟</button>'
                + '<button type="button" data-jump="' + i + '">' + L('قفز', 'Jump') + '</button></div>'
                + '<div>' + esc(it.text) + '</div></div>';
            }).join('') : '<p>' + L('لا عناصر مطابقة.', 'No matching items.') + '</p>');
        box.querySelector('[data-aib1="doc"]').onchange = function (e) { sel = docs.filter(function (d) { return d.id === e.target.value; })[0] || sel; draw(); };
        box.querySelector('[data-aib1="close"]').onclick = function () { box.remove(); };
        box.querySelectorAll('[data-f]').forEach(function (b) {
          b.onclick = function () { filter[b.dataset.f] = filter[b.dataset.f] === b.dataset.v ? '' : b.dataset.v; draw(); };
        });
        box.querySelectorAll('[data-jump]').forEach(function (b) {
          b.onclick = function () {
            var it = shown[+b.dataset.jump];
            location.hash = '#/library/doc/' + encodeURIComponent(sel.id) + '?page=' + (it.page || 1) + (it.kind === 'highlight' && it.id ? '&hl=' + encodeURIComponent(it.id) : '');
          };
        });
        box.querySelectorAll('[data-mark]').forEach(function (b) {
          b.onclick = function () {
            var it = shown[+b.dataset.i];
            var next = it.mark === b.dataset.mark ? '' : b.dataset.mark;
            toggleMark(sel.id, it, next).then(function () { it.mark = next; draw(); });
          };
        });
        box.querySelector('[data-aib1="md"]').onclick = function () {
          var blob = new Blob([sheetMarkdown(sel, shown)], { type: 'text/markdown' });
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
          a.download = 'sheet-review-' + String(sel.name || 'doc').replace(/[^\w\u0600-\u06FF-]+/g, '_') + '.md';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        };
        box.querySelector('[data-aib1="save-note"]').onclick = function () {
          var now = Date.now();
          var note = { id: 'note-sheet-' + now.toString(36), title: L('مراجعة شيت: ', 'Sheet review: ') + (sel.name || ''), body: sheetMarkdown(sel, shown).split('\n').map(function (l) { return '<p>' + esc(l) + '</p>'; }).join(''), subjectId: sel.subjectId || null, documentId: sel.id, tags: ['sheet-review'], favorite: 0, created: now, updated: now };
          idbPut('notes', note).then(function () { alert(L('حُفظت كملاحظة.', 'Saved as a note.')); });
        };
      }
      draw();
    });
  }
  function toggleMark(docId, item, mark) {
    return idbGet('documents', docId).then(function (doc) {
      if (!doc) return;
      if (item.kind === 'highlight') (doc.highlights || []).forEach(function (h) { if (h.id === item.id) h.mark = mark; });
      else if (item.kind === 'pageNote') (doc.pageNotes || []).forEach(function (n) { if (n.id === item.id) n.mark = mark; });
      else return idbGet('notes', item.id).then(function (n) { if (n) { n.mark = mark; return idbPut('notes', n); } });
      return idbPut('documents', doc);
    });
  }

  /* ---- 61 one-tap card + 63 marks in selection/edit bars (PDF & PPT) ---- */
  var converting = false;
  function oneTapCard(bar) {
    if (converting) return;
    var text = String((window.getSelection && window.getSelection().toString()) || '').trim();
    var docId = docIdFromHash();
    if (!docId) { alert(L('افتح مستندًا أولًا.', 'Open a document first.')); return; }
    Promise.all([idbGet('documents', docId), idbAll('cards')]).then(function (res) {
      var doc = res[0], cards = res[1];
      if (!doc) return;
      var page = navCtx.page || doc.lastPage || doc.lastSlide || 1;
      if (!text) { // edit bar: use latest highlight on this page
        var hls = (doc.highlights || []).filter(function (h) { return h.page === page && h.text; });
        var last = hls[hls.length - 1] || (doc.highlights || []).filter(function (h) { return h.text; }).pop();
        if (last) text = String(last.text).trim();
      }
      if (!text) { alert(L('حدّد نصًا أو ظلّله أولًا.', 'Select or highlight text first.')); return; }
      var key = dedupeKey(text, docId, page);
      var dup = cards.some(function (c) { return c && c.aib1Key === key; });
      if (dup) { alert(L('هذه البطاقة موجودة أصلًا — بلا تكرار.', 'This card already exists — no duplicate.')); return; }
      var before = {};
      cards.forEach(function (c) { before[c.id] = 1; });
      converting = true;
      var finish = function () {
        converting = false;
        idbAll('cards').then(function (after) {
          var created = after.filter(function (c) { return !before[c.id]; });
          created.forEach(function (c) { c.aib1Key = key; idbPut('cards', c); });
          showUndo(bar, created.map(function (c) { return c.id; }));
        });
      };
      if (typeof root.__apexConvertHighlight === 'function') {
        Promise.resolve(root.__apexConvertHighlight('basic', { text: text, page: page, id: null, group: null }, doc, finish)).catch(function () { converting = false; });
        setTimeout(function () { if (converting) finish(); }, 8000);
      } else { converting = false; alert(L('محول التظليل غير جاهز بعد — افتح شريط التظليل مرة ثم حاول.', 'Highlight converter not ready yet — open the highlight bar once, then retry.')); }
    });
  }
  function showUndo(bar, ids) {
    if (!ids.length) return;
    var old = bar.parentElement && bar.parentElement.querySelector('.aib1-undo');
    if (old) old.remove();
    var row = document.createElement('div'); row.className = 'aib1 aib1-undo aib1-row';
    row.innerHTML = '<span>' + L('أُنشئت بطاقة من التظليل.', 'Card created from highlight.') + '</span>'
      + '<button type="button">' + L('تراجع', 'Undo') + '</button>';
    row.querySelector('button').onclick = function () {
      Promise.all(ids.map(function (id) { return idbDel('cards', id); })).then(function () { row.remove(); });
    };
    if (bar.parentElement) bar.parentElement.insertBefore(row, bar.nextSibling);
    setTimeout(function () { row.remove(); }, 15000);
  }
  function markLast(mark) {
    var docId = docIdFromHash(); if (!docId) return;
    idbGet('documents', docId).then(function (doc) {
      if (!doc) return;
      var page = navCtx.page || doc.lastPage || doc.lastSlide || 1;
      var hls = (doc.highlights || []).filter(function (h) { return h.page === page; });
      var target = hls[hls.length - 1];
      if (target) { target.mark = target.mark === mark ? '' : mark; return idbPut('documents', doc); }
      var notes = (doc.pageNotes || []).filter(function (n) { return n.page === page; });
      var n = notes[notes.length - 1];
      if (n) { n.mark = n.mark === mark ? '' : mark; return idbPut('documents', doc); }
      alert(L('لا تظليل أو تعليق في هذه الصفحة بعد.', 'No highlight or comment on this page yet.'));
    });
  }
  function mountHlBar(bar) {
    if (!bar || bar.dataset.aib1) return;
    bar.dataset.aib1 = '1';
    var mk = function (label, title, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ghost sm pdf-hl-act'; b.textContent = label; b.title = title;
      b.style.minHeight = '44px';
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); fn(); });
      bar.appendChild(b);
    };
    mk(L('بطاقة', 'Card'), L('بطاقة بضغطة واحدة من التحديد/التظليل', 'One-tap card from selection/highlight'), function () { oneTapCard(bar); });
    mk('★', L('نجمة: مهم', 'Star: important'), function () { markLast('★'); });
    mk('؟', L('سؤال: يحتاج فهمًا', 'Question: needs understanding'), function () { markLast('؟'); });
    mk(L('مراجعة الشيت', 'Sheet review'), L('تجميع تظليلات وتعليقات الشيت', 'Collect sheet highlights and comments'), openSheetReview);
    bar.title = HL_MEANINGS.map(function (m) { return L(m.ar, m.en); }).join(' · ');
  }

  var scheduled = false;
  function scan() {
    scheduled = false;
    if (/#\/flashcards/.test(location.hash)) mountCardsPanel(document.querySelector('#view, #main, main'));
    document.querySelectorAll('.pdf-hlbar').forEach(mountHlBar);
  }
  function schedule() { if (!scheduled) { scheduled = true; setTimeout(scan, 250); } }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', schedule);
  schedule();
})(typeof window !== 'undefined' ? window : globalThis);
