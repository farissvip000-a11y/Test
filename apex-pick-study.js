/* APEX v10 — Pick & Study (Fariss picks, 2026-12-28). One standalone
   module, coordinator wires the <script> tag; nothing else is touched.
   6)  «بنك أخطائي»: wrong questions from attempts+questions with wrong
       counts; «ولّد أسئلة جديدة من أخطائي» asks the user's chosen
       provider for fresh MCQs on the same concepts (JSON), preview +
       pick, saved into questions tagged «من أخطائي», deduped by a
       normalized-text fingerprint.
   20) «أسئلة من هذه الصفحة» in the reader: visible page text
       (APEX_CURSOR.text / DOM text layer / textCache slice) -> MCQ
       JSON from the chosen provider -> preview -> saved linked to file.
   21) «بحث في كل الملفات»: one panel over documents name+textCache,
       notes, questions, cards; Arabic-normalized, grouped snippets,
       open buttons, debounced + capped (light on weak phones).
   25) «ورقي ليلي»: warm dark-paper theme on the reader only, choice
       saved locally, off restores the original exactly.
   26) «فهرس»: auto index from per-page text (APEX_CURSOR), textCache
       lines, or DOM headings; tap jumps to the page when known, and
       says so plainly when it cannot. (The reader's own outline button
       still covers an embedded PDF outline; no pdf.js document handle
       is exposed to modules, so this builds the index from text.)
   Provider choice mirrors apex-term-lens.js: localStorage
   'apex_feature_provider_v1' key 'pick-study', Zolai via
   window.ApexMuseRelay.ask, Gemini via ApexKeyPolicy.getGeminiKey() +
   'fariss_ai_model_gemini'. Zero network except a generate press. */
(function () {
  'use strict';
  if (window.__apexPickStudy) return; window.__apexPickStudy = true;

  /* ---------- helpers ---------- */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var plain = function (html) { var t = document.createElement('template'); t.innerHTML = String(html || ''); return (t.content.textContent || '').replace(/\s+/g, ' ').trim(); };
  /* Arabic normalization (same family as apex-notes-max): strip harakat/
     tatweel, unify alef/ya/ta-marbuta, lowercase Latin. */
  var norm = function (s) {
    return String(s || '').normalize('NFKC').toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  };
  /* normalized text + map back to original indexes, so snippets show the
     real text (not the normalized distortion) around a match. */
  function normMap(s) {
    s = String(s || ''); var out = '', map = [];
    for (var i = 0; i < s.length; i++) {
      var c = norm(s[i]);
      if (!c) continue;
      if (c === ' ' && (!out || out[out.length - 1] === ' ')) continue;
      out += c; map.push(i);
    }
    return { text: out, map: map, src: s };
  }
  function snippet(nm, q, span) {
    var at = nm.text.indexOf(q); if (at < 0) return '';
    var from = Math.max(0, at - (span || 55)), to = Math.min(nm.text.length, at + q.length + (span || 55));
    var oFrom = nm.map[from] != null ? nm.map[from] : 0;
    var oTo = nm.map[to - 1] != null ? nm.map[to - 1] + 1 : nm.src.length;
    return (from > 0 ? '…' : '') + nm.src.slice(oFrom, oTo).replace(/\s+/g, ' ').trim() + (to < nm.text.length ? '…' : '');
  }
  var uid = function (p) { return p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  var fingerprint = function (text) {
    var t = norm(plain(text)), h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0;
    return h.toString(36) + ':' + t.length;
  };
  var debounce = function (fn, ms) { var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); }; };

  /* ---------- IndexedDB (existing app database, read/write in place) ---------- */
  var dbP = null;
  function openDb() {
    return dbP || (dbP = new Promise(function (res, rej) {
      var rq = indexedDB.open('fariss-uni');
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    }));
  }
  function idb(store, mode, fn) {
    return openDb().then(function (db) {
      if (!db.objectStoreNames.contains(store)) return mode === 'readonly' ? [] : null;
      return new Promise(function (res, rej) {
        var t = db.transaction(store, mode), out = fn(t.objectStore(store));
        t.oncomplete = function () { res(out && out._v); };
        t.onerror = function () { rej(t.error); };
        if (out && out.onsuccess !== undefined) out.onsuccess = function () { out._v = out.result; };
      });
    });
  }
  var getAll = function (s) { return idb(s, 'readonly', function (o) { return o.getAll(); }).then(function (r) { return r || []; }); };
  var getOne = function (s, id) { return idb(s, 'readonly', function (o) { return o.get(id); }); };
  var put = function (s, v) { return idb(s, 'readwrite', function (o) { return o.put(v); }); };

  /* ---------- provider (mirrors apex-term-lens.js askProvider) ---------- */
  function museName() {
    try { return (window.ApexMuseRelay && window.ApexMuseRelay.museName && window.ApexMuseRelay.museName()) || 'Muse'; } catch (e) { return 'Muse'; }
  }
  function providerChoice() {
    try {
      var f = JSON.parse(localStorage.getItem('apex_feature_provider_v1') || '{}');
      if (f['pick-study'] === 'muse' || f['pick-study'] === 'gemini') return f['pick-study'];
    } catch (e) {}
    return localStorage.getItem('fariss_ai_provider2') === 'muse' ? 'muse' : 'gemini';
  }
  function setProviderChoice(p) {
    try {
      var f = JSON.parse(localStorage.getItem('apex_feature_provider_v1') || '{}');
      f['pick-study'] = p; localStorage.setItem('apex_feature_provider_v1', JSON.stringify(f));
    } catch (e) {}
  }
  /* Only ever called from an explicit generate press. Returns raw text. */
  function askProvider(prompt, prov) {
    if (prov === 'muse') {
      if (!window.ApexMuseRelay || !window.ApexMuseRelay.ask) return Promise.reject(new Error('اربط ' + museName() + ' أولًا من زره داخل APEX، أو اختر جيمني.'));
      return window.ApexMuseRelay.ask(prompt, {}).then(function (r) { return (r && r.text) || ''; });
    }
    var key = '';
    try { key = (window.ApexKeyPolicy && window.ApexKeyPolicy.getGeminiKey()) || ''; } catch (e) {}
    if (!key) return Promise.reject(new Error('جيمني يحتاج مفتاحك المحفوظ في APEX — أضفه من إعدادات الذكاء، أو اختر ' + museName() + '.'));
    var model = localStorage.getItem('fariss_ai_model_gemini') || 'gemini-2.5-flash';
    return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 4096, responseMimeType: 'application/json' } })
    }).then(function (r) {
      if (!r.ok) throw new Error('جيمني رفض الطلب (' + r.status + ') — راجع المفتاح أو النموذج في الإعدادات.');
      return r.json();
    }).then(function (j) {
      var parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
      return parts.map(function (p) { return p.text || ''; }).join('');
    });
  }
  function providerRow() {
    var prov = providerChoice();
    return '<div class="aps-row" role="group" aria-label="مزود التوليد">' +
      '<button type="button" class="aps-btn' + (prov === 'muse' ? ' primary' : '') + '" data-prov="muse">ولّد بـ' + esc(museName()) + '</button>' +
      '<button type="button" class="aps-btn' + (prov === 'gemini' ? ' primary' : '') + '" data-prov="gemini">ولّد بجيمني</button></div>';
  }

  /* ---------- MCQ JSON parsing / saving (shared by 6 and 20) ---------- */
  function parseMcqs(text) {
    var m = String(text || '').match(/\[[\s\S]*\]|\{[\s\S]*\}/);
    if (!m) throw new Error('وصل رد غير مفهوم — أعد المحاولة.');
    var d = JSON.parse(m[0]);
    var list = Array.isArray(d) ? d : (d.questions || d.items || []);
    var out = [];
    (list || []).forEach(function (q) {
      if (!q) return;
      var text2 = String(q.text || q.question || q.q || '').trim();
      var options = (q.options || q.choices || []).map(function (o) { return String(o == null ? '' : o).trim(); }).filter(Boolean);
      if (!text2 || options.length < 2 || options.length > 6) return;
      var correct = q.correct != null ? q.correct : (q.answer_index != null ? q.answer_index : q.answer);
      if (typeof correct === 'string') {
        var letter = 'abcd'.indexOf(correct.trim().toLowerCase().charAt(0));
        var byText = options.findIndex(function (o) { return norm(o) === norm(correct); });
        correct = byText >= 0 ? byText : letter;
      }
      correct = Number(correct);
      if (!(correct >= 0 && correct < options.length)) return;
      out.push({ type: 'mcq', text: text2, options: options, correct: correct, explanation: String(q.explanation || '').trim() });
    });
    if (!out.length) throw new Error('ما وصلت أسئلة صالحة — أعد المحاولة.');
    return out;
  }
  var MCQ_FORMAT = 'أعد JSON فقط بلا أي نص آخر، مصفوفة أسئلة اختيار من متعدد بهذا الشكل بالضبط: ' +
    '[{"text":"نص السؤال","options":["خيار أ","خيار ب","خيار ج","خيار د"],"correct":0,"explanation":"شرح قصير للإجابة الصحيحة"}] ' +
    'حيث correct هو رقم الخيار الصحيح بدءًا من صفر. أربعة خيارات لكل سؤال، خيار صحيح واحد فقط، وخيارات خاطئة معقولة. لغة الأسئلة نفس لغة المصدر.';
  /* Preview with checkboxes; nothing is saved until the user presses save.
     Dedupes against existing questions (and within the batch) by fingerprint. */
  function previewMcqs(host, mcqs, saveMeta, doneMsg) {
    return getAll('questions').then(function (existing) {
      var seen = {};
      existing.forEach(function (q) { seen[fingerprint(q.text)] = 1; });
      var fresh = [], dup = 0;
      mcqs.forEach(function (q) {
        var fp = fingerprint(q.text);
        if (seen[fp]) { dup++; return; }
        seen[fp] = 1; q._fp = fp; fresh.push(q);
      });
      if (!fresh.length) {
        host.innerHTML = '<div class="aps-msg">كل الأسئلة المولّدة موجودة عندك أصلًا (' + dup + ') — ما اتحفظ شيء جديد.</div>';
        return;
      }
      host.innerHTML =
        '<div class="aps-sub">معاينة — علّم على العايز تحفظه (' + fresh.length + ' جديد' + (dup ? '، و' + dup + ' مكرر اتشال' : '') + '):</div>' +
        fresh.map(function (q, i) {
          return '<label class="aps-q"><input type="checkbox" data-i="' + i + '" checked>' +
            '<span><b dir="auto">' + esc(q.text) + '</b>' +
            q.options.map(function (o, j) { return '<span class="aps-opt' + (j === q.correct ? ' ok' : '') + '" dir="auto">' + (j === q.correct ? '✓ ' : '• ') + esc(o) + '</span>'; }).join('') +
            (q.explanation ? '<span class="aps-expl" dir="auto">' + esc(q.explanation) + '</span>' : '') +
            '</span></label>';
        }).join('') +
        '<div class="aps-row"><button type="button" class="aps-btn" data-act="all">علّم الكل</button>' +
        '<button type="button" class="aps-btn" data-act="none">شيل الكل</button>' +
        '<button type="button" class="aps-btn primary" data-act="save">احفظ المحدد</button></div>' +
        '<div class="aps-msg" hidden></div>';
      var msg = host.querySelector('.aps-msg');
      var boxes = function () { return Array.prototype.slice.call(host.querySelectorAll('input[type="checkbox"][data-i]')); };
      host.querySelector('[data-act="all"]').addEventListener('click', function () { boxes().forEach(function (b) { b.checked = true; }); });
      host.querySelector('[data-act="none"]').addEventListener('click', function () { boxes().forEach(function (b) { b.checked = false; }); });
      host.querySelector('[data-act="save"]').addEventListener('click', function (e) {
        var picked = boxes().filter(function (b) { return b.checked; }).map(function (b) { return fresh[Number(b.dataset.i)]; });
        if (!picked.length) { msg.hidden = false; msg.textContent = 'ما علّمت على أي سؤال.'; return; }
        e.currentTarget.disabled = true;
        var now = Date.now();
        Promise.all(picked.map(function (q) {
          var rec = {
            id: uid('q'), type: 'mcq', text: q.text, options: q.options, correct: q.correct,
            explanation: q.explanation || '', difficulty: 'medium',
            subjectId: saveMeta.subjectId || null, sourceDocId: saveMeta.sourceDocId || null,
            source: saveMeta.source, tags: [saveMeta.source], fingerprint: q._fp,
            created: now, updated: now
          };
          if (saveMeta.sourcePage) rec.sourcePage = saveMeta.sourcePage;
          return put('questions', rec);
        })).then(function () {
          host.innerHTML = '<div class="aps-msg">اتحفظ ' + picked.length + ' سؤال في بنك الأسئلة بوسم «' + esc(saveMeta.source) + '» ✓ ' + esc(doneMsg || '') + '</div>';
        }).catch(function () {
          e.currentTarget.disabled = false;
          msg.hidden = false; msg.textContent = 'تعذّر الحفظ على الجهاز — أعد المحاولة.';
        });
      });
    });
  }
  function generateInto(host, prompt, saveMeta, doneMsg) {
    host.innerHTML = providerRow() + '<div class="aps-msg" hidden></div><div class="aps-out"></div>';
    var msg = host.querySelector('.aps-msg'), out = host.querySelector('.aps-out');
    host.querySelectorAll('[data-prov]').forEach(function (b) {
      b.addEventListener('click', function () {
        setProviderChoice(b.dataset.prov);
        host.querySelectorAll('[data-prov]').forEach(function (x) { x.disabled = true; x.classList.toggle('primary', x === b); });
        msg.hidden = false; msg.textContent = 'جاري التوليد… (شبكة بضغطتك دي بس)';
        out.innerHTML = '';
        askProvider(prompt, b.dataset.prov).then(function (text) {
          msg.hidden = true;
          return previewMcqs(out, parseMcqs(text), saveMeta, doneMsg);
        }).catch(function (err) {
          msg.textContent = (err && err.message) || 'تعذّر الوصول — تأكد من النت وحاول تاني.';
        }).then(function () {
          host.querySelectorAll('[data-prov]').forEach(function (x) { x.disabled = false; });
        });
      });
    });
  }

  /* ---------- panel shell + styles ---------- */
  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var st = document.createElement('style'); st.id = 'apex-pick-study-css';
    st.textContent = [
      '.aps-bar{position:fixed;inset-inline-start:10px;bottom:calc(var(--bottom-h,68px) + 10px + env(safe-area-inset-bottom));z-index:2147482900;display:flex;gap:6px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;max-width:calc(100vw - 20px)}',
      '.aps-bar button{flex:0 0 auto}',
      '@media(min-width:901px){.aps-bar{inset-inline-start:calc(var(--sidebar-w,248px) + 10px);bottom:calc(10px + env(safe-area-inset-bottom));max-width:calc(100vw - var(--sidebar-w,248px) - 20px)}body:has(.doc-split) .aps-bar{inset-inline-start:86px;max-width:calc(100vw - 96px)}}',
      'body.apex-split-on .aps-bar,body:has(.apex-assistant-page) .aps-bar,body:has(.an-studio-root) .aps-bar{display:none!important}',
      '.aps-bar button{min-height:40px;border-radius:999px;border:1px solid var(--border,#e9e6de);background:var(--surface,#fff);color:var(--text,#172b3a);font:inherit;font-size:13px;font-weight:700;cursor:pointer;padding:5px 12px;box-shadow:0 6px 20px rgba(0,0,0,.22)}',
      '.aps-bar button[aria-pressed="true"]{background:#3a2e1e;color:#f0e2c4;border-color:transparent}',
      '.aps-panel{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483000;max-width:620px;margin:0 auto;max-height:82vh;max-height:82dvh;overflow:auto;background:var(--surface,#fff);color:var(--text,#172b3a);border:1px solid var(--border,#e9e6de);border-radius:16px;box-shadow:0 12px 38px rgba(0,0,0,.3);padding:14px;font-size:14px;line-height:1.65}',
      '.aps-panel h3{margin:0 0 4px;font-size:17px;padding-inline-end:40px}',
      '.aps-x{position:absolute;top:8px;inset-inline-end:8px;width:38px;height:38px;border:0;background:transparent;color:inherit;font-size:17px;cursor:pointer}',
      '.aps-sub{opacity:.75;font-size:13px;margin-bottom:8px}',
      '.aps-row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}',
      '.aps-btn{flex:1;min-height:44px;border-radius:10px;border:1px solid var(--border,#e9e6de);background:var(--surface,#fff);color:inherit;font:inherit;font-weight:700;cursor:pointer;padding:6px 10px}',
      '.aps-btn.primary{background:var(--accent,#172b3a);color:var(--on-accent,#fff);border-color:transparent}',
      '.aps-btn[disabled]{opacity:.55;cursor:default}',
      '.aps-msg{margin-top:10px;font-size:13px}',
      '.aps-item{display:block;width:100%;text-align:start;border:0;border-top:1px solid var(--border,#e9e6de);background:transparent;color:inherit;font:inherit;padding:9px 2px;cursor:pointer}',
      '.aps-item .aps-snip{display:block;opacity:.75;font-size:13px}',
      '.aps-chip{display:inline-block;border-radius:999px;padding:0 9px;font-size:12px;font-weight:700;background:rgba(182,154,104,.2)}',
      '.aps-group{font-weight:800;margin-top:12px}',
      '.aps-search{width:100%;box-sizing:border-box;min-height:46px;border-radius:11px;border:1px solid var(--border,#e9e6de);background:transparent;color:inherit;font:inherit;padding:8px 12px}',
      '.aps-q{display:flex;gap:9px;align-items:flex-start;border-top:1px solid var(--border,#e9e6de);padding:10px 2px;cursor:pointer}',
      '.aps-q input{width:20px;height:20px;margin-top:3px;flex:0 0 auto}',
      '.aps-opt{display:block;font-size:13px;opacity:.85}',
      '.aps-opt.ok{opacity:1;font-weight:700}',
      '.aps-expl{display:block;font-size:13px;opacity:.7;margin-top:3px}',
      /* 25) warm dark paper, reader only */
      '.aps-paper{background:#211a12!important}',
      '.aps-paper .pdf-scroll,.aps-paper .pdf-body,.aps-paper .ppt-body{background:#211a12!important}',
      '.aps-paper .pdf-page canvas,.aps-paper .ppt-slide{filter:invert(.9) sepia(.38) hue-rotate(180deg) brightness(.92) contrast(.94)}',
      '.aps-paper .textLayer{color:transparent!important}',
      '.aps-paper .doc-body,.aps-paper article{background:#2a2115!important;color:#ecdfc6!important}',
      '.aps-paper .doc-body *,.aps-paper article *{color:#ecdfc6!important;background:transparent!important}'
    ].join('\n');
    document.head.appendChild(st);
  }
  var panelEl = null;
  function closePanel() { if (panelEl) { panelEl.remove(); panelEl = null; } }
  function openPanel(title, sub) {
    css(); closePanel();
    panelEl = document.createElement('div');
    panelEl.className = 'aps-panel'; panelEl.setAttribute('role', 'dialog'); panelEl.setAttribute('aria-label', title);
    panelEl.innerHTML = '<button type="button" class="aps-x" aria-label="إغلاق">✕</button><h3>' + esc(title) + '</h3>' +
      (sub ? '<div class="aps-sub">' + esc(sub) + '</div>' : '') + '<div class="aps-body"></div>';
    panelEl.querySelector('.aps-x').addEventListener('click', closePanel);
    document.body.appendChild(panelEl);
    return panelEl.querySelector('.aps-body');
  }

  /* ---------- reader context ---------- */
  function cursor() { var c = window.APEX_CURSOR; return c && c.docId ? c : null; }
  function docIdFromHash() {
    var m = String(location.hash || '').match(/library\/doc\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function readerRoot() { return document.querySelector('.pdf-viewer, .ppt-viewer'); }
  function inReader() { return !!(readerRoot() || cursor() || docIdFromHash()); }

  /* ---------- 6) بنك أخطائي ---------- */
  function collectMistakes() {
    return Promise.all([getAll('attempts'), getAll('questions')]).then(function (r) {
      var attempts = r[0], questions = r[1], byId = {}, stats = {};
      questions.forEach(function (q) { byId[String(q.id)] = q; });
      attempts.forEach(function (a) {
        var detail = a.detail || a.details || [];
        var snap = {};
        (a.snapshot || []).forEach(function (q) { snap[String(q.id)] = q; });
        detail.forEach(function (d) {
          if (!d || d.qid == null) return;
          var id = String(d.qid);
          var s = stats[id] || (stats[id] = { q: byId[id] || snap[id] || null, wrong: 0, total: 0, last: 0 });
          s.total++;
          if (!d.correct) s.wrong++;
          if ((a.ts || 0) > s.last) s.last = a.ts || 0;
        });
      });
      return Object.keys(stats).map(function (id) { return stats[id]; })
        .filter(function (s) { return s.q && s.wrong > 0; })
        .sort(function (a, b) { return b.wrong - a.wrong || b.last - a.last; });
    });
  }
  function correctText(q) {
    if (q.type === 'mcq' && Array.isArray(q.options)) return q.options[q.correct] || '';
    if (q.type === 'tf') return q.correct ? 'صح' : 'خطأ';
    return Array.isArray(q.answers) ? q.answers.join(' / ') : '';
  }
  function openMistakes() {
    var body = openPanel('بنك أخطائي', 'الأسئلة الغلطت فيها، الأكثر غلطًا أولًا. بدون نت — التوليد بس بضغطة.');
    body.innerHTML = '<div class="aps-msg">جاري التجميع من محاولاتك…</div>';
    collectMistakes().then(function (list) {
      if (!list.length) {
        body.innerHTML = '<div class="aps-msg">ما في أخطاء مسجلة لسه — حل امتحان أولًا، وأخطاؤك بتتجمع هنا تلقائيًا.</div>';
        return;
      }
      var shown = list.slice(0, 50);
      body.innerHTML =
        '<div class="aps-sub">' + list.length + ' سؤال غلطت فيه' + (list.length > shown.length ? ' (معروض أول ' + shown.length + ')' : '') + '.</div>' +
        shown.map(function (s) {
          var ans = correctText(s.q);
          return '<div class="aps-item" style="cursor:default"><span class="aps-chip">غلط ×' + s.wrong + ' من ' + s.total + '</span> ' +
            '<b dir="auto">' + esc(plain(s.q.text)) + '</b>' +
            (ans ? '<span class="aps-snip">الصح: <span dir="auto">' + esc(ans) + '</span></span>' : '') +
            (s.q.explanation ? '<span class="aps-snip" dir="auto">' + esc(plain(s.q.explanation)) + '</span>' : '') + '</div>';
        }).join('') +
        '<div class="aps-group">أسئلة جديدة بنفس المفاهيم</div><div class="aps-gen"></div>';
      var top = list.slice(0, 12);
      var concepts = top.map(function (s, i) {
        return (i + 1) + ') ' + plain(s.q.text).slice(0, 300) +
          (correctText(s.q) ? ' | الإجابة الصحيحة: ' + correctText(s.q).slice(0, 150) : '') +
          (s.q.explanation ? ' | الشرح: ' + plain(s.q.explanation).slice(0, 200) : '');
      }).join('\n');
      var subjectId = null;
      top.forEach(function (s) { if (!subjectId && s.q.subjectId) subjectId = s.q.subjectId; });
      var prompt = 'أنا طالب طب. دي أسئلة غلطت فيها قبل كده:\n' + concepts +
        '\n\nولّد 10 أسئلة اختيار من متعدد جديدة تمامًا تختبر نفس المفاهيم دي من زوايا مختلفة — ما تنسخ الأسئلة الأصلية ولا تعيد صياغتها حرفيًا، وغيّر الأمثلة والأرقام. ممنوع منعًا باتًا أسئلة ميتا عن اسم الدرس/المحاضرة/الملف، أو المحاضر منو، أو بدرس وين/الجامعة، أو صفحة كذا فيها شنو؛ كل سؤال من حقيقة علمية في محتوى المصدر فقط، وإن غاب نص كافٍ صرّح بدل الاختراع. ' + MCQ_FORMAT;
      generateInto(body.querySelector('.aps-gen'), prompt, { source: 'من أخطائي', subjectId: subjectId }, 'راجعها من بنك الأسئلة وحلها في امتحان.');
    }).catch(function () {
      body.innerHTML = '<div class="aps-msg">تعذّر قراءة محاولاتك من الجهاز — أعد المحاولة.</div>';
    });
  }

  /* ---------- 20) أسئلة من الصفحة الحالية ---------- */
  function visiblePageText() {
    var c = cursor();
    if (c && typeof c.text === 'function') {
      return Promise.resolve(c.text(c.page || 1)).then(function (t) {
        t = String(t || '').trim();
        if (t.length >= 80) return { text: t, page: c.page || null, how: 'نص الصفحة الظاهرة' };
        return domPageText(c);
      }).catch(function () { return domPageText(c); });
    }
    return Promise.resolve(domPageText(c));
  }
  function domPageText(c) {
    var page = c && c.page;
    var el = page ? document.querySelector('.pdf-page[data-n="' + page + '"] .textLayer, .pdf-page[data-n="' + page + '"]') : null;
    if (!el || !(el.textContent || '').trim()) {
      /* page nearest the viewport centre among rendered text layers */
      var layers = Array.prototype.slice.call(document.querySelectorAll('.pdf-viewer .textLayer, .ppt-viewer .ppt-slide, .doc-body, article'));
      var mid = window.innerHeight / 2, best = null, bestDist = 1e9;
      layers.forEach(function (l) {
        var r = l.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        var d = Math.abs((r.top + r.bottom) / 2 - mid);
        if (d < bestDist && (l.textContent || '').trim()) { bestDist = d; best = l; }
      });
      el = best;
      if (el && !page) { var pg = el.closest && el.closest('.pdf-page'); if (pg) page = Number(pg.dataset.n) || null; }
    }
    var text = el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
    return { text: text, page: page || null, how: 'النص الظاهر على الشاشة' };
  }
  function openPageQuestions() {
    var docId = (cursor() && cursor().docId) || docIdFromHash();
    var body = openPanel('أسئلة من هذه الصفحة', 'بتتولد من نص الصفحة الظاهرة بس، وتتحفظ مرتبطة بالملف بعد معاينتك.');
    body.innerHTML = '<div class="aps-msg">جاري قراءة نص الصفحة…</div>';
    visiblePageText().then(function (got) {
      if (got.text.length >= 80) return got;
      if (!docId) return got;
      return getOne('documents', docId).then(function (doc) {
        var tc = String((doc && doc.textCache) || '').trim();
        if (tc.length > got.text.length) return { text: tc.slice(0, 6000), page: got.page, how: 'نص الملف المحفوظ (الصفحة الظاهرة ما فيها نص كافي)', doc: doc };
        return got;
      });
    }).then(function (got) {
      if (!got.text || got.text.length < 80) {
        body.innerHTML = '<div class="aps-msg">ما لقيت نص كافي في الصفحة دي (يمكن صورة ممسوحة بدون نص). جرّب صفحة فيها نص، أو شغّل OCR من أدوات القارئ أولًا.</div>';
        return;
      }
      var subjectId = got.doc ? (got.doc.subjectId || null) : null;
      var start = function () {
        body.innerHTML = '<div class="aps-sub">المصدر: ' + esc(got.how) + (got.page ? ' — صفحة ' + got.page : '') + ' (' + got.text.length + ' حرف).</div><div class="aps-gen"></div>';
        var prompt = 'أنا طالب طب. ده نص صفحة من محاضرتي:\n"""\n' + got.text.slice(0, 6000) + '\n"""\n\n' +
          'ولّد 5 أسئلة اختيار من متعدد من النص ده فقط — ما تضيف معلومة من بره النص. ممنوع منعًا باتًا أسئلة ميتا عن اسم الدرس/المحاضرة/الملف، أو المحاضر منو، أو بدرس وين/الجامعة، أو صفحة كذا فيها شنو؛ كل سؤال من حقيقة علمية في محتوى المصدر فقط، وإن غاب نص كافٍ صرّح بدل الاختراع. ' + MCQ_FORMAT;
        generateInto(body.querySelector('.aps-gen'), prompt,
          { source: 'من الصفحة الحالية', subjectId: subjectId, sourceDocId: docId, sourcePage: got.page },
          'مرتبطة بالملف ده في بنك الأسئلة.');
      };
      if (subjectId || !docId) { start(); return; }
      getOne('documents', docId).then(function (doc) { subjectId = (doc && doc.subjectId) || null; start(); }).catch(start);
    }).catch(function () {
      body.innerHTML = '<div class="aps-msg">تعذّر قراءة الصفحة — أعد المحاولة.</div>';
    });
  }

  /* ---------- 21) بحث داخل كل الملفات مرة واحدة ---------- */
  var searchCache = null; /* loaded once per panel open, dropped on close */
  function loadSearchCorpus() {
    return Promise.all([getAll('documents'), getAll('notes'), getAll('questions'), getAll('cards')]).then(function (r) {
      var docs = r[0], notes = r[1], questions = r[2], cards = r[3];
      var corpus = { docs: [], notes: [], questions: [], cards: [] };
      docs.forEach(function (d) {
        corpus.docs.push({ id: d.id, title: d.name || 'ملف بدون اسم', kind: d.kind || '',
          name: normMap(d.name || ''), body: normMap(String(d.textCache || '').slice(0, 120000)) });
      });
      notes.forEach(function (n) {
        if (n.trashedAt) return;
        corpus.notes.push({ id: n.id, title: n.title || 'ملاحظة بدون عنوان',
          name: normMap(n.title || ''), body: normMap(plain(n.body || '').slice(0, 30000)) });
      });
      questions.forEach(function (q) {
        corpus.questions.push({ id: q.id, title: plain(q.text || '').slice(0, 120),
          name: normMap(plain(q.text || '')), body: normMap((q.options || []).join(' ') + ' ' + plain(q.explanation || '')) });
      });
      cards.forEach(function (c) {
        var f = c.fields || {};
        var front = plain(f.front || f.text || ''), rest = Object.keys(f).filter(function (k) { return k !== 'front'; })
          .map(function (k) { return typeof f[k] === 'string' ? plain(f[k]) : ''; }).join(' ');
        if (!front && !rest.trim()) return;
        corpus.cards.push({ id: c.id, deckId: c.deckId, title: front.slice(0, 120) || 'بطاقة',
          name: normMap(front), body: normMap(rest.slice(0, 5000)) });
      });
      return corpus;
    });
  }
  function searchGroup(items, q, cap) {
    var out = [];
    for (var i = 0; i < items.length && out.length < cap; i++) {
      var it = items[i], snip = '';
      if (it.name.text.indexOf(q) >= 0) snip = snippet(it.body, q) || snippet(it.name, q);
      else if (it.body.text.indexOf(q) >= 0) snip = snippet(it.body, q);
      else continue;
      out.push({ item: it, snip: snip });
    }
    return out;
  }
  function openSearch() {
    var body = openPanel('بحث في كل الملفات', 'ملفاتك وملاحظاتك وأسئلتك وبطاقاتك في بحث واحد — على الجهاز، بدون نت.');
    body.innerHTML = '<input type="search" class="aps-search" placeholder="اكتب كلمة البحث…" aria-label="كلمة البحث"><div class="aps-out"><div class="aps-msg">جاري تجهيز الفهرس المحلي…</div></div>';
    var input = body.querySelector('.aps-search'), out = body.querySelector('.aps-out');
    searchCache = null;
    loadSearchCorpus().then(function (corpus) {
      searchCache = corpus;
      out.innerHTML = '<div class="aps-msg">اكتب حرفين على الأقل. البحث بتجاهل الهمزات والتشكيل والتاء المربوطة.</div>';
      if (input.value.trim()) run();
    }).catch(function () { out.innerHTML = '<div class="aps-msg">تعذّر قراءة بياناتك من الجهاز.</div>'; });
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 60);
    function groupHtml(title, hits, openLabel, routeOf) {
      if (!hits.length) return '';
      return '<div class="aps-group">' + esc(title) + ' (' + hits.length + ')</div>' + hits.map(function (h) {
        return '<button type="button" class="aps-item" data-route="' + esc(routeOf(h.item)) + '">' +
          '<b dir="auto">' + esc(h.item.title) + '</b>' +
          (h.snip ? '<span class="aps-snip" dir="auto">' + esc(h.snip) + '</span>' : '') +
          '<span class="aps-chip">' + esc(openLabel) + '</span></button>';
      }).join('');
    }
    function run() {
      if (!searchCache) return;
      var q = norm(input.value);
      if (q.length < 2) { out.innerHTML = '<div class="aps-msg">اكتب حرفين على الأقل.</div>'; return; }
      var t0 = Date.now();
      var html =
        groupHtml('الملفات', searchGroup(searchCache.docs, q, 8), 'افتح الملف', function (d) { return 'library/doc/' + encodeURIComponent(d.id); }) +
        groupHtml('الملاحظات', searchGroup(searchCache.notes, q, 8), 'افتح الملاحظة', function (n) { return 'notes/' + encodeURIComponent(n.id); }) +
        groupHtml('الأسئلة', searchGroup(searchCache.questions, q, 8), 'افتح بنك الأسئلة', function () { return 'exams'; }) +
        groupHtml('البطاقات', searchGroup(searchCache.cards, q, 8), 'افتح المجموعة', function (c) { return c.deckId ? 'flashcards/deck/' + encodeURIComponent(c.deckId) : 'flashcards'; });
      out.innerHTML = html || '<div class="aps-msg">ما في نتيجة لـ«' + esc(input.value.trim()) + '» في ملفاتك وملاحظاتك وأسئلتك وبطاقاتك.</div>';
      if (html) out.insertAdjacentHTML('beforeend', '<div class="aps-sub" style="margin-top:8px">بحث محلي في ' + Math.max(1, Date.now() - t0) + 'ms — معروض أول 8 من كل قسم.</div>');
      out.querySelectorAll('[data-route]').forEach(function (b) {
        b.addEventListener('click', function () { closePanel(); location.hash = '#/' + b.dataset.route; });
      });
    }
    input.addEventListener('input', debounce(run, 180));
  }

  /* ---------- 25) وضع قراءة ليلي ورقي ---------- */
  var PAPER_KEY = 'apex_paper_night_v1';
  function paperOn() { try { return localStorage.getItem(PAPER_KEY) === '1'; } catch (e) { return false; } }
  function applyPaper() {
    css();
    var on = paperOn();
    document.querySelectorAll('.pdf-viewer, .ppt-viewer').forEach(function (r) { r.classList.toggle('aps-paper', on); });
    var db2 = document.querySelector('.doc-body');
    if (db2 && db2.parentElement) db2.parentElement.classList.toggle('aps-paper', on);
    var btn = document.querySelector('.aps-bar [data-act="paper"]');
    if (btn) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.textContent = on ? 'ورقي ليلي: شغال' : 'ورقي ليلي'; }
  }
  function togglePaper() {
    try { localStorage.setItem(PAPER_KEY, paperOn() ? '0' : '1'); } catch (e) {}
    applyPaper();
  }

  /* ---------- 26) فهرس تلقائي ---------- */
  var indexCache = {}; /* docId -> [{title, page}] for this session */
  var HEAD_PATTERNS = [
    /^(chapter|unit|lesson|section|part|module|lecture)\b/i,
    /^(الفصل|الباب|الوحدة|الدرس|المحاضرة|القسم|الجزء)\b/,
    /^\d+(\.\d+){0,2}[\s.)\-–—:]+[A-Za-z؀-ۿ]/,
    /^[IVX]{1,5}[\s.)\-–—:]+[A-Z]/
  ];
  function headingOf(line) {
    var t = String(line || '').replace(/\s+/g, ' ').trim();
    if (t.length < 3 || t.length > 80) return null;
    if (/[.!?؟،,;:]$/.test(t) && !/^\d/.test(t)) return null;
    var words = t.split(' ');
    if (words.length > 10) return null;
    for (var i = 0; i < HEAD_PATTERNS.length; i++) if (HEAD_PATTERNS[i].test(t)) return t;
    var letters = t.replace(/[^A-Za-z]/g, '');
    if (letters.length >= 4 && letters === letters.toUpperCase() && words.length <= 8) return t; /* ALL CAPS */
    if (/^[A-Z][A-Za-z'’\-]+( [A-Z][A-Za-z'’\-]+| of| and| the| in| to| for){1,7}$/.test(t)) return t; /* Title Case */
    if (/^[؀-ۿ][؀-ۿ\s]{2,50}$/.test(t) && words.length <= 6 && !/[0-9]/.test(t)) return t; /* short Arabic line */
    return null;
  }
  function pushHeading(h, page, into, seen) {
    h = String(h || '').replace(/\s+/g, ' ').trim();
    if (!h || seen[norm(h)]) return;
    seen[norm(h)] = 1;
    into.push({ title: h, page: page || null });
  }
  function headingsFromText(text, page, into, seen) {
    text = String(text || '');
    if (text.indexOf('\n') >= 0) {
      text.split('\n').forEach(function (line) { pushHeading(headingOf(line), page, into, seen); });
      return;
    }
    /* PDF page text arrives space-joined (no lines): scan for heading
       patterns inside the flat text instead, capped per page. */
    var found = 0, m;
    var pats = [
      /\b(Chapter|Unit|Lesson|Section|Part|Lecture)\s+\d+\s*[:.\-]?\s*([A-Z][A-Za-z'’\-]+(?:\s+(?:[A-Z][A-Za-z'’\-]+|of|and|the|in|to|for)){0,6})?/g,
      /(الفصل|الباب|الوحدة|الدرس|المحاضرة|القسم)\s+([؀-ۿ0-9]+)\s*[:.\-]?\s*([؀-ۿ]+(?:\s+[؀-ۿ]+){0,4})?/g,
      /\b(\d+\.\d+)\s+([A-Z][A-Za-z'’\-]+(?:\s+(?:[A-Z][A-Za-z'’\-]+|of|and|the|in|to|for)){1,6})/g,
      /\b([A-Z]{3,}(?:\s+[A-Z]{2,}){1,6})\b/g
    ];
    pats.forEach(function (re) {
      while (found < 6 && (m = re.exec(text)) !== null) {
        var before = into.length;
        pushHeading(m[0], page, into, seen);
        if (into.length > before) found++;
        if (m.index === re.lastIndex) re.lastIndex++;
      }
    });
  }
  function buildIndex(docId, onProgress) {
    if (docId && indexCache[docId]) return Promise.resolve(indexCache[docId]);
    var c = cursor(), into = [], seen = {};
    var fromDom = function () {
      document.querySelectorAll('.pdf-viewer h1, .pdf-viewer h2, .pdf-viewer h3, .ppt-viewer h1, .ppt-viewer h2, .ppt-viewer h3, article h1, article h2, article h3')
        .forEach(function (h) {
          var t = (h.textContent || '').replace(/\s+/g, ' ').trim();
          if (t && !seen[norm(t)]) { seen[norm(t)] = 1; into.push({ title: t, page: null, el: h }); }
        });
    };
    var fromCache = function () {
      if (!docId) return Promise.resolve();
      return getOne('documents', docId).then(function (doc) {
        if (doc && doc.textCache) headingsFromText(String(doc.textCache).slice(0, 200000), null, into, seen);
      }).catch(function () {});
    };
    var done = function () {
      var list = into.slice(0, 120);
      if (docId) indexCache[docId] = list;
      return list;
    };
    if (c && typeof c.text === 'function' && c.total) {
      var total = Math.min(c.total, 80), page = 1; /* cap: light on weak phones */
      var step = function () {
        if (page > total) return Promise.resolve(done());
        if (onProgress) onProgress(page, total, c.total);
        var p = page++;
        return Promise.resolve(c.text(p)).then(function (t) { headingsFromText(t, p, into, seen); })
          .catch(function () {}).then(step);
      };
      return step().then(function (list) {
        if (list.length) return list;
        fromDom();
        return fromCache().then(done);
      });
    }
    fromDom();
    return fromCache().then(done);
  }
  function gotoPage(page) {
    var c = cursor();
    if (c && typeof c.goto === 'function') { c.goto(page); return true; }
    var el = document.querySelector('.pdf-page[data-n="' + page + '"]');
    if (el) { el.scrollIntoView({ block: 'start' }); return true; }
    return false;
  }
  function openIndex() {
    var docId = (cursor() && cursor().docId) || docIdFromHash();
    var body = openPanel('فهرس تلقائي', 'عناوين مستخرجة من نص الملف نفسه — اضغط عنوانًا للانتقال لصفحته.');
    body.innerHTML = '<div class="aps-msg">جاري استخراج العناوين…</div>';
    var msgEl = body.querySelector('.aps-msg');
    buildIndex(docId, function (p, total, realTotal) {
      msgEl.textContent = 'جاري مسح الصفحات… ' + p + ' من ' + total + (realTotal > total ? ' (أول ' + total + ' صفحة من ' + realTotal + ' حفاظًا على الخفة)' : '');
    }).then(function (list) {
      if (!list.length) {
        body.innerHTML = '<div class="aps-msg">ما لقيت عناوين واضحة في نص الملف ده — يمكن ممسوح ضوئيًا بدون نص، أو عناوينه ما بصيغة معروفة. جرّب زر «الفهرس» الأصلي في أدوات القارئ لو الملف فيه فهرس مدمج.</div>';
        return;
      }
      var anyPage = list.some(function (x) { return x.page; });
      body.innerHTML =
        (anyPage ? '' : '<div class="aps-sub">العناوين دي من نص الملف المحفوظ، وأرقام صفحاتها غير معروفة — معروضة للاطلاع بس.</div>') +
        list.map(function (x, i) {
          return '<button type="button" class="aps-item" data-i="' + i + '"' + (x.page || x.el ? '' : ' disabled style="cursor:default;opacity:.85"') + '>' +
            '<b dir="auto">' + esc(x.title) + '</b>' +
            (x.page ? ' <span class="aps-chip">صفحة ' + x.page + '</span>' : '') + '</button>';
        }).join('');
      body.querySelectorAll('[data-i]').forEach(function (b) {
        b.addEventListener('click', function () {
          var x = list[Number(b.dataset.i)];
          if (x.page && gotoPage(x.page)) closePanel();
          else if (x.el && x.el.isConnected) { x.el.scrollIntoView({ block: 'start' }); closePanel(); }
        });
      });
    }).catch(function () {
      body.innerHTML = '<div class="aps-msg">تعذّر بناء الفهرس — أعد المحاولة.</div>';
    });
  }

  /* ---------- slim launcher bar (reader buttons only inside a reader) ---------- */
  var barEl = null;
  function renderBar() {
    css();
    if (!barEl) { applyPaper(); return; } /* Fariss 2026-12-29: no floating study bar is created at all */
    var reader = false; /* Fariss 2026-12-28: no floating study bar at all */
    /* Fariss 2026-12-28: «بنك أخطائي» و«بحث في كل الملفات» مخفيان نهائيًا
       من الواجهة؛ منطق الميزتين باقٍ في ApexPickStudy بلا زر ظاهر. */
    if (!reader) {
      barEl.dataset.sig = 'global';
      barEl.innerHTML = '';
      barEl.style.display = 'none';
      applyPaper();
      return;
    }
    barEl.style.display = '';
    var sig = 'reader';
    if (barEl.dataset.sig !== sig) {
      barEl.dataset.sig = sig;
      barEl.innerHTML =
        '<button type="button" data-act="pageq">أسئلة من هذه الصفحة</button>' +
        '<button type="button" data-act="index">فهرس</button>' +
        '<button type="button" data-act="paper" aria-pressed="false">ورقي ليلي</button>';
      if (reader) {
        barEl.querySelector('[data-act="pageq"]').addEventListener('click', openPageQuestions);
        barEl.querySelector('[data-act="index"]').addEventListener('click', openIndex);
        barEl.querySelector('[data-act="paper"]').addEventListener('click', togglePaper);
      }
    }
    applyPaper();
  }
  var refresh = debounce(renderBar, 250);
  window.addEventListener('hashchange', refresh);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });
  if (typeof MutationObserver !== 'undefined') {
    var pickQueued = false;
    new MutationObserver(function (muts) {
      /* perf root: coalesce + only reader arrivals matter */
      var relevant = muts.some(function (m) { return [...m.addedNodes, ...m.removedNodes].some(function (n) {
        return n.nodeType === 1 && (n.matches('.pdf-viewer,.ppt-viewer,.aps-paper') || n.querySelector('.pdf-viewer,.ppt-viewer')); }); });
      if (!relevant || pickQueued) return;
      pickQueued = true;
      requestAnimationFrame(function () { pickQueued = false;
      var reader = !!readerRoot();
      var sig = inReader() ? 'reader' : 'global';
      if (!barEl || barEl.dataset.sig !== sig) { refresh(); return; }
      if (reader && paperOn() && !readerRoot().classList.contains('aps-paper')) applyPaper();
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderBar);
  else renderBar();

  window.ApexPickStudy = {
    openMistakes: openMistakes, openSearch: openSearch,
    openPageQuestions: openPageQuestions, openIndex: openIndex,
    togglePaper: togglePaper, close: closePanel
  };
})();
