/* APEX ideas batch 3 (Fariss order 2027-01-01): 21,22,24,25,27,28,29,
 * 30,32,33,35,37,39. (26 is a publish-report screenshot process, not
 * an app feature.) In-flow only: NO floating button (Zolai alone
 * floats), nothing hidden, offline/local first, no auto-download,
 * no auto-seeded content. Trial, DEVICE UNVERIFIED. */
(function (root) {
  'use strict';
  /* ---------- pure logic (Node-testable) ---------- */
  /* 21 spacing tokens: one scale, used by every batch-3 surface and
   * aliased onto batch1/2 panels so gaps stop drifting per feature. */
  var TOKENS = { '--apex-space-1': '4px', '--apex-space-2': '8px',
    '--apex-space-3': '12px', '--apex-space-4': '16px', '--apex-radius': '14px',
    '--apex-touch': '44px' };
  /* vertical gaps between stacked rects; >maxGap is wasted space */
  function gapAudit(rects, maxGap) {
    maxGap = maxGap == null ? 16 : maxGap;
    var gaps = [], bad = [];
    for (var i = 1; i < (rects || []).length; i++) {
      var g = Math.round(rects[i].top - rects[i - 1].bottom);
      gaps.push(g); if (g > maxGap) bad.push({ index: i, gap: g });
    }
    return { gaps: gaps, bad: bad, max: gaps.length ? Math.max.apply(null, gaps) : 0 };
  }
  /* 22 sidebar groups (same grouping as MORE_GROUPS in core) */
  var NAV_GROUPS = [
    { ar: 'أساسي', en: 'Main', labels: ['الرئيسية', 'Home', 'المكتبة', 'Library', 'البطاقات', 'Flashcards', 'المراجعة', 'Mind Studio'] },
    { ar: 'تعلّم', en: 'Learn', labels: ['التشريح', 'Anatomy', 'المحاضرات', 'Lectures', 'الامتحانات', 'Exams'] },
    { ar: 'تنظيم', en: 'Organize', labels: ['اليوم', 'Today', 'المخطط', 'Planner', 'الملاحظات', 'Notes', 'الإحصائيات', 'Stats', 'البحث', 'Search'] },
    { ar: 'حساب', en: 'Account', labels: ['الملف الشخصي', 'Profile', 'الإعدادات', 'Settings', 'المساعدة', 'Help', 'النسخ الاحتياطي', 'Backup'] }
  ];
  function navGroupFor(label) {
    label = String(label || '').trim();
    for (var i = 0; i < NAV_GROUPS.length; i++)
      if (NAV_GROUPS[i].labels.some(function (l) { return label.indexOf(l) === 0; })) return NAV_GROUPS[i];
    return null;
  }
  function normKey(s) { return String(s || '').trim().toLowerCase().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); }
  function dedupeCards(existing, fresh) {
    var seen = {};
    (existing || []).forEach(function (c) {
      var f = c && c.fields ? c.fields.front : (c && c.front);
      if (f) seen[normKey(f)] = 1;
      if (c && c.aib3Key) seen['key:' + c.aib3Key] = 1;
    });
    return (fresh || []).filter(function (c) {
      return !seen[normKey(c.front)] && !(c.aib3Key && seen['key:' + c.aib3Key]);
    });
  }
  /* 24 course summary; subjectId optional everywhere (deck/card/question/
   * exam/task may carry it; missing = counted only in the all view) */
  function courseSummary(data, subjectId, now) {
    data = data || {}; now = now || Date.now();
    var decks = {}; (data.decks || []).forEach(function (d) { if (d) decks[d.id] = d; });
    var inSub = function (x) {
      if (!subjectId) return true;
      if (!x) return false;
      if (x.subjectId) return x.subjectId === subjectId;
      var dk = x.deckId && decks[x.deckId];
      return !!(dk && dk.subjectId === subjectId);
    };
    var due = (data.cards || []).filter(function (c) {
      return c && inSub(c) && (c.due == null || c.due <= now) && c.state !== 'suspended';
    }).length;
    return { subjectId: subjectId || null, dueCards: due,
      questions: (data.questions || []).filter(inSub).length,
      exams: (data.exams || []).filter(inSub).length,
      openTasks: (data.tasks || []).filter(function (t) { return t && !t.done && inSub(t); }).length,
      decks: (data.decks || []).filter(inSub).length };
  }
  /* 25 classification badge by system/category keywords */
  var CLASSES = [
    { key: 'muscle', color: '#b91c1c', ar: 'عضلة', en: 'Muscle', re: /muscul|عضل/i },
    { key: 'bone', color: '#a16207', ar: 'عظم', en: 'Bone', re: /bone|skelet|عظم|هيكل/i },
    { key: 'nerve', color: '#ca8a04', ar: 'عصب', en: 'Nerve', re: /nerve|nervous|عصب/i },
    { key: 'artery', color: '#dc2626', ar: 'شريان', en: 'Artery', re: /arter|شريان/i },
    { key: 'vein', color: '#2563eb', ar: 'وريد', en: 'Vein', re: /vein|venous|وريد/i },
    { key: 'joint', color: '#0f766e', ar: 'مفصل/رباط', en: 'Joint/ligament', re: /joint|ligament|مفصل|رباط/i },
    { key: 'organ', color: '#7c3aed', ar: 'عضو/جهاز', en: 'Organ/system', re: /organ|viscer|عضو|جهاز/i }
  ];
  function classifyStructure(name, system) {
    var hay = String(system || '') + ' ' + String(name || '');
    for (var i = 0; i < CLASSES.length; i++) if (CLASSES[i].re.test(hay)) return CLASSES[i];
    return { key: 'other', color: '#64748b', ar: 'تركيب', en: 'Structure' };
  }
  /* 27 due-now summary for flashcards screen head */
  function dueSummary(cards, now) {
    now = now || Date.now();
    var due = 0, next = null, total = (cards || []).length;
    (cards || []).forEach(function (c) {
      if (!c || c.state === 'suspended') return;
      if (c.due == null || c.due <= now) due++;
      else if (next == null || c.due < next) next = c.due;
    });
    return { due: due, total: total, nextDue: next };
  }
  /* 28 today timeline from tasks {date,start,end,title,done} */
  function timeToMin(s) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(s || ''));
    return m ? (+m[1]) * 60 + (+m[2]) : null;
  }
  function timelineToday(tasks, todayStr, nowMin) {
    var items = (tasks || []).filter(function (t) {
      return t && t.date === todayStr && timeToMin(t.start) != null;
    }).map(function (t) {
      return { title: t.title || '', start: t.start, end: t.end || '',
        startMin: timeToMin(t.start), endMin: timeToMin(t.end), done: !!t.done,
        now: nowMin != null && timeToMin(t.start) <= nowMin &&
          (timeToMin(t.end) == null || nowMin < timeToMin(t.end)) };
    }).sort(function (a, b) { return a.startMin - b.startMin; });
    var lo = items.length ? Math.min(items[0].startMin, nowMin == null ? items[0].startMin : nowMin) : 0;
    var hi = items.length ? Math.max.apply(null, items.map(function (i) { return i.endMin || i.startMin + 30; })) : 0;
    if (nowMin != null) hi = Math.max(hi, nowMin);
    var span = Math.max(hi - lo, 1);
    items.forEach(function (i) { i.leftPct = Math.round((i.startMin - lo) / span * 1000) / 10; });
    return { items: items, nowPct: nowMin == null || !items.length ? null
      : Math.round((nowMin - lo) / span * 1000) / 10 };
  }
  /* 29 library strips from existing fields only */
  function docAdded(d) { return (d && (d.created || d.updated)) || 0; }
  function libraryStrips(docs, n) {
    n = n || 8; docs = (docs || []).filter(Boolean);
    var fresh = docs.slice().sort(function (a, b) { return docAdded(b) - docAdded(a); }).slice(0, n);
    var cont = docs.filter(function (d) {
      return d.lastOpened && ((d.progress || 0) > 0 && (d.progress || 0) < 1 || d.lastPage > 1 || d.lastSlide > 1);
    }).sort(function (a, b) { return b.lastOpened - a.lastOpened; }).slice(0, n);
    if (!cont.length) cont = docs.filter(function (d) { return d.lastOpened; })
      .sort(function (a, b) { return b.lastOpened - a.lastOpened; }).slice(0, n);
    return { fresh: fresh, continueReading: cont };
  }
  /* 30 last files + offline readiness (flags only, never downloads) */
  function lastFiles(docs, n) {
    return (docs || []).filter(Boolean).slice().sort(function (a, b) {
      return Math.max(b.lastOpened || 0, docAdded(b)) - Math.max(a.lastOpened || 0, docAdded(a));
    }).slice(0, n || 3);
  }
  function offlineStatus(flags) {
    flags = flags || {};
    return [
      { key: 'ocr', ar: 'OCR أوفلاين', en: 'Offline OCR', ready: !!flags.ocr },
      { key: 'translation', ar: 'ترجمة أوفلاين (Bergamot)', en: 'Offline translation (Bergamot)', ready: !!flags.translation },
      { key: 'anatomy', ar: 'تشريح أوفلاين', en: 'Offline anatomy', ready: !!flags.anatomy }
    ];
  }
  function sentencesOf(text, max) {
    return String(text || '').replace(/\s+/g, ' ')
      .split(/(?<=[.!؟?])\s+|\n+/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length >= 25 && s.length <= 320; }).slice(0, max || 12);
  }
  /* 32/33 preview cards from the user's own sheet highlights/text */
  function sheetPreviewCards(doc, max) {
    if (!doc) return [];
    var pts = (doc.highlights || []).filter(function (h) { return h && h.text; })
      .map(function (h) { return { text: String(h.text).trim(), page: h.page || null }; });
    if (!pts.length) pts = sentencesOf(doc.textCache, max).map(function (s) { return { text: s, page: null }; });
    return pts.slice(0, max || 12).map(function (p) {
      return { front: 'اشرح: ' + p.text.slice(0, 140),
        back: p.text + (p.page ? ' (صفحة ' + p.page + ')' : ''),
        tags: ['sheet', 'doc:' + doc.id], aib3Key: 'sheet:' + doc.id + ':' + normKey(p.text).slice(0, 80) };
    });
  }
  /* 33 optional ready pack built ONLY from the user's sheet, with a
   * source statement; approval is a separate explicit press */
  function buildPack(doc) {
    var cards = sheetPreviewCards(doc, 20);
    return { name: 'حزمة جاهزة · ' + ((doc && doc.name) || 'شيت'),
      subjectId: (doc && doc.subjectId) || null,
      source: 'مصدر الحزمة: شيت المستخدم «' + ((doc && doc.name) || '') +
        '» فقط (تظليلاته/نصه المستخرج) — لا محتوى خارجي ولا زرع تلقائي.',
      cards: cards, ready: cards.length > 0 };
  }
  /* 35 white-sheet: points the written recall missed */
  function forgottenPoints(written, points) {
    var w = normKey(written);
    return (points || []).filter(function (p) {
      var words = normKey(p).split(' ').filter(function (x) { return x.length > 3; });
      if (!words.length) return false;
      var hit = words.filter(function (x) { return w.indexOf(x) >= 0; }).length;
      return hit / words.length < 0.34;
    });
  }
  /* 37 case-card template with a status tag */
  var CASE_STATUSES = ['جديد', 'قيد المراجعة', 'يحتاج إعادة', 'متقن'];
  function caseCard(f) {
    f = f || {};
    var status = CASE_STATUSES.indexOf(f.status) >= 0 ? f.status : CASE_STATUSES[0];
    var front = 'حالة: ' + [f.ageSex, f.complaint].filter(Boolean).join(' — ');
    var back = [['الشكوى', f.complaint], ['التاريخ المرضي', f.history],
      ['الفحص', f.exam], ['التحقيقات', f.investigations],
      ['التشخيص/الخطة', f.diagnosis]].filter(function (r) { return r[1]; })
      .map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
    return { front: front, back: back, status: status,
      tags: ['case', 'status:' + status], valid: !!(f.complaint && f.diagnosis) };
  }
  /* 39 unified draft from any source kind */
  function makeCardDraft(source) {
    source = source || {};
    var text = String(source.text || '').trim();
    var title = String(source.title || 'مصدر').trim();
    return { kind: source.kind || 'manual', title: title,
      front: text ? 'اشرح من «' + title + '»: ' + text.slice(0, 140) : 'بطاقة من «' + title + '»',
      back: text, subjectId: source.subjectId || null, docId: source.docId || null,
      aib3Key: 'from:' + (source.kind || 'manual') + ':' + normKey(title + ' ' + text).slice(0, 100),
      valid: !!text };
  }
  function providerChoicePure(featureMap, globalChoice, feature) {
    var v = featureMap && featureMap[feature || 'cards-questions'];
    if (v === 'muse' || v === 'gemini') return v;
    return globalChoice === 'muse' ? 'muse' : 'gemini';
  }
  var api = { TOKENS: TOKENS, gapAudit: gapAudit, NAV_GROUPS: NAV_GROUPS,
    navGroupFor: navGroupFor, dedupeCards: dedupeCards, courseSummary: courseSummary,
    CLASSES: CLASSES, classifyStructure: classifyStructure, dueSummary: dueSummary,
    timeToMin: timeToMin, timelineToday: timelineToday, libraryStrips: libraryStrips,
    lastFiles: lastFiles, offlineStatus: offlineStatus, sentencesOf: sentencesOf,
    sheetPreviewCards: sheetPreviewCards, buildPack: buildPack,
    forgottenPoints: forgottenPoints, CASE_STATUSES: CASE_STATUSES, caseCard: caseCard,
    makeCardDraft: makeCardDraft, providerChoicePure: providerChoicePure, normKey: normKey };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.ApexIdeasBatch3 = api;
  if (typeof document === 'undefined') return;

  /* ================= browser UI (in-flow only) ================= */
  var L = function (a, e) { return (document.documentElement.lang || 'ar') !== 'en' ? a : e; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function idb(store, mode, fn) {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open('fariss-uni');
      req.onerror = function () { reject(req.error); };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(store)) { db.close(); resolve(mode === 'readonly' ? [] : null); return; }
        var tx = db.transaction(store, mode), out;
        try { out = fn(tx.objectStore(store)); } catch (e) { db.close(); reject(e); return; }
        tx.oncomplete = function () { db.close(); resolve(out && out._v !== undefined ? out._v : out); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      };
    });
  }
  function idbAll(store) {
    return idb(store, 'readonly', function (os) { var b = { _v: [] }, r = os.getAll();
      r.onsuccess = function () { b._v = r.result || []; }; return b; }).catch(function () { return []; });
  }
  function idbPut(store, rec) { return idb(store, 'readwrite', function (os) { os.put(rec); return { _v: rec }; }); }
  function uid(p) { return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function providerChoice(feature) {
    var map = {}; try { map = JSON.parse(localStorage.getItem('apex_feature_provider_v1') || '{}'); } catch (e) {}
    return providerChoicePure(map, localStorage.getItem('fariss_ai_provider2'), feature || 'cards-questions');
  }
  function providerName(p) { return p === 'muse' ? L('زولاي (Muse)', 'Zolai (Muse)') : 'Gemini'; }

  var style = document.createElement('style');
  style.textContent = ':root{' + Object.keys(TOKENS).map(function (k) { return k + ':' + TOKENS[k]; }).join(';') + '}'
    + '.aib3{border:1px solid #0002;border-radius:var(--apex-radius);padding:var(--apex-space-3);margin:var(--apex-space-2) 0;background:var(--card,#fff3)}'
    + '.aib2,.aib1{padding:var(--apex-space-3);border-radius:var(--apex-radius)}'
    + '.aib3-row{display:flex;gap:var(--apex-space-2);align-items:center;flex-wrap:wrap}'
    + '.aib3 button{min-height:var(--apex-touch);padding:6px var(--apex-space-3);border-radius:10px;cursor:pointer;font:inherit}'
    + '.aib3 input,.aib3 select,.aib3 textarea{min-height:var(--apex-touch);padding:6px 10px;border-radius:10px;font:inherit;max-width:100%}'
    + '.aib3 textarea{width:100%;box-sizing:border-box}'
    + '.aib3-item{border-top:1px solid #0001;padding:var(--apex-space-2) 0;white-space:pre-line}'
    + '.aib3-strip{display:flex;gap:var(--apex-space-2);overflow-x:auto;padding:var(--apex-space-1) 0}'
    + '.aib3-chip{flex:0 0 auto;max-width:220px;text-align:start}'
    + '.aib3-badge{display:inline-block;color:#fff;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700}'
    + '.aib3-tl{position:relative;height:54px;border-top:2px solid #0003;margin-top:var(--apex-space-2)}'
    + '.aib3-tl-item{position:absolute;top:6px;transform:translateX(50%);font-size:12px;max-width:110px;text-align:center}'
    + '.aib3-now{position:absolute;top:-4px;width:3px;height:58px;background:#dc2626}'
    + '.aib3-nav-head{display:none}'
    + '@media(min-width:768px){.aib3-nav-head{display:block;font-size:12px;font-weight:800;opacity:.65;padding:10px 12px 2px}}'
    + '.an-studio-root{margin:0!important}';
  document.head.appendChild(style);

  function addCards(deckName, cards, opts, msg) {
    opts = opts || {};
    return Promise.all([idbAll('decks'), idbAll('cards')]).then(function (res) {
      var deck = res[0].filter(function (d) { return d && d.name === deckName; })[0];
      var ensure = deck ? Promise.resolve(deck)
        : idbPut('decks', { id: uid('deck'), name: deckName, parentId: null,
            subjectId: opts.subjectId || null, sourceNote: opts.sourceNote || '', created: Date.now() });
      return ensure.then(function (dk) {
        if (opts.subjectId && !dk.subjectId) { dk.subjectId = opts.subjectId; idbPut('decks', dk); }
        var fresh = dedupeCards(res[1], cards);
        var now = Date.now();
        return Promise.all(fresh.map(function (c, i) {
          var id = uid('card');
          return idbPut('cards', { id: id, deckId: dk.id, noteId: 'note-' + id,
            guid: id.slice(-12), ord: 0, type: 'basic',
            fields: { front: esc(c.front), back: esc(c.back) }, tags: c.tags || [],
            subjectId: opts.subjectId || c.subjectId || null, aib3Key: c.aib3Key || null,
            state: 'new', step: 0, due: now, interval: 0, ease: 2500, reps: 0,
            lapses: 0, created: now + i, updated: now });
        })).then(function () {
          if (msg) msg.innerHTML = '<p>✅ ' + L('أُضيفت ', 'Added ') + fresh.length
            + L(' بطاقة لحزمة «', ' cards to deck “') + esc(deckName) + '»'
            + (fresh.length < cards.length ? L(' — الباقي موجود أصلًا، بلا تكرار.', ' — the rest already existed, no duplicates.') : '.') + '</p>';
          return fresh.length;
        });
      });
    }).catch(function () { if (msg) msg.textContent = L('تعذّرت الإضافة.', 'Could not add.'); return 0; });
  }
  /* 39 preview: editable draft, dedupe-checked save, or existing
   * generation route (ApexGenerate cards) — never silent creation */
  function showDraftPreview(host, draft) {
    if (!host) return;
    host.innerHTML = '<div class="aib3-item"><b>' + L('معاينة بطاقة من هذا', 'Make-a-card preview') + ' — ' + esc(draft.title) + '</b>'
      + '<label>' + L('الوجه', 'Front') + '<textarea data-f rows="2">' + esc(draft.front) + '</textarea></label>'
      + '<label>' + L('الظهر', 'Back') + '<textarea data-b rows="3">' + esc(draft.back) + '</textarea></label>'
      + '<div class="aib3-row"><button type="button" data-save>' + L('احفظ البطاقة', 'Save card') + '</button>'
      + '<button type="button" data-gen>' + L('ولّد بطاقات بالمزود (' + providerName(providerChoice()) + ')', 'Generate with provider') + '</button></div>'
      + '<div data-msg></div></div>';
    host.querySelector('[data-save]').onclick = function () {
      var card = { front: host.querySelector('[data-f]').value.trim(),
        back: host.querySelector('[data-b]').value.trim(),
        tags: ['from:' + draft.kind], aib3Key: draft.aib3Key, subjectId: draft.subjectId };
      if (!card.front || !card.back) { host.querySelector('[data-msg]').textContent = L('الوجه والظهر مطلوبان.', 'Front and back required.'); return; }
      addCards(L('بطاقاتي — من هذا', 'My cards — from this'), [card],
        { subjectId: draft.subjectId }, host.querySelector('[data-msg]'));
    };
    host.querySelector('[data-gen]').onclick = function () {
      if (root.ApexGenerate && root.ApexGenerate.open) {
        root.ApexGenerate.open('cards', { provider: providerChoice(),
          prompt: L('بطاقات من: ', 'Cards from: ') + draft.title + '\n' + draft.back,
          fileName: draft.title,
          sourceFolder: { subjectId: draft.subjectId || null, folderId: null } });
      } else location.hash = '#/flashcards';
    };
  }
  function docIdFromHash() {
    var m = /#\/library\/doc\/([^?/]+)/.exec(location.hash || '');
    return m ? decodeURIComponent(m[1]) : null;
  }
  function currentDoc() {
    var id = docIdFromHash();
    return idbAll('documents').then(function (docs) {
      return docs.filter(function (d) { return d && d.id === id; })[0] ||
        docs.slice().sort(function (a, b) { return (b.lastOpened || 0) - (a.lastOpened || 0); })[0] || null;
    });
  }

  /* ---- hub ---- */
  var SECTIONS = [
    ['gaps', '٢١ توكنات المسافة والفجوات'], ['course', '٢٤ ملخص المقرر'],
    ['anatomy', '٢٥ شارة تصنيف ولقطات التراكيب'], ['packs', '٣٣ حزم جاهزة اختيارية'],
    ['case', '٣٧ قالب بطاقة حالة'], ['make', '٣٩ اصنع بطاقة من هذا']
  ];
  function mountHub(host) {
    if (!host || host.querySelector(':scope > .aib3-hub')) return;
    var box = document.createElement('section'); box.className = 'aib3 aib3-hub';
    box.innerHTML = '<div class="aib3-row"><b>' + L('دفعة أفكار ٣ — تنظيم ودراسة (أوفلاين)', 'Ideas batch 3 — organization & study (offline)') + '</b></div>'
      + '<div class="aib3-row" style="margin-top:6px">' + SECTIONS.map(function (s) {
          return '<button type="button" data-aib3="' + s[0] + '">' + esc(s[1]) + '</button>';
        }).join('') + '</div><div data-aib3-body></div>';
    host.appendChild(box);
    box.querySelectorAll('[data-aib3]').forEach(function (b) {
      b.onclick = function () { openSection(b.dataset.aib3, box.querySelector('[data-aib3-body]')); };
    });
  }
  function openSection(kind, body) {
    if (!body) { var h = document.querySelector('#view, #main, main'); mountHub(h);
      var hub = h && h.querySelector('.aib3-hub'); body = hub && hub.querySelector('[data-aib3-body]'); }
    if (!body) return;
    ({ gaps: secGaps, course: secCourse, anatomy: secAnatomyBadge,
       packs: secPacks, case: secCase, make: secMake }[kind] || secCourse)(body);
  }
  /* 21 measured gaps, live */
  function secGaps(body) {
    var view = document.querySelector('#view, #main, main');
    var kids = view ? Array.prototype.slice.call(view.children).filter(function (el) {
      var r = el.getBoundingClientRect(); return r.height > 0;
    }) : [];
    var audit = gapAudit(kids.map(function (el) { return el.getBoundingClientRect(); }), 16);
    var an = document.querySelector('.an-studio-root');
    var anMargin = an ? getComputedStyle(an).margin : L('النموذج غير مفتوح الآن — قاعدة صفر هامش حوله مطبقة بالتوكن.', 'Model not open now — zero-margin rule applied by token.');
    body.innerHTML = '<div class="aib3-item"><b>' + L('توكنات مسافة موحدة', 'Unified spacing tokens') + '</b>'
      + '<p class="small" dir="ltr">' + Object.keys(TOKENS).map(function (k) { return k + ': ' + TOKENS[k]; }).join(' · ') + '</p>'
      + '<p>' + L('فجوات مقاسة بين أقسام الشاشة الحالية (px): ', 'Measured gaps between current screen sections (px): ')
      + (audit.gaps.join('، ') || '—') + ' · ' + L('أكبر فجوة ', 'max ') + audit.max
      + (audit.bad.length ? L(' — فجوات فوق ١٦: ', ' — over 16: ') + audit.bad.map(function (b) { return b.gap; }).join('، ')
                          : L(' — لا فراغ زائد فوق ١٦px.', ' — no wasted gap over 16px.')) + '</p>'
      + '<p class="small">' + L('هامش حول نموذج التشريح: ', 'Anatomy model margin: ') + esc(anMargin) + '</p></div>';
  }
  /* 24 course strip (also mounted on home) */
  function courseStripHtml(sum, subjects, selected) {
    return '<div class="aib3-row"><b>' + L('ملخص المقرر', 'Course summary') + '</b>'
      + '<select data-subject aria-label="' + L('المادة', 'Subject') + '"><option value="">' + L('كل المواد', 'All subjects') + '</option>'
      + (subjects || []).map(function (s) {
          return '<option value="' + esc(s.id) + '"' + (s.id === selected ? ' selected' : '') + '>' + esc(s.name || s.title || s.id) + '</option>';
        }).join('') + '</select>'
      + '<span>' + L('بطاقات مستحقة: ', 'Due cards: ') + '<b>' + sum.dueCards + '</b></span>'
      + '<span>' + L('أسئلة: ', 'Questions: ') + sum.questions + ' · ' + L('امتحانات: ', 'Exams: ') + sum.exams + '</span>'
      + '<span>' + L('مهام مفتوحة: ', 'Open tasks: ') + sum.openTasks + '</span>'
      + '<button type="button" data-go-cards>' + L('راجع المستحق', 'Review due') + '</button></div>';
  }
  function loadCourseData() {
    return Promise.all([idbAll('cards'), idbAll('decks'), idbAll('questions'),
      idbAll('exams'), idbAll('tasks'), idbAll('subjects')]).then(function (r) {
      return { cards: r[0], decks: r[1], questions: r[2], exams: r[3], tasks: r[4], subjects: r[5] };
    });
  }
  function paintCourse(host) {
    loadCourseData().then(function (data) {
      var selected = lsGet('apex-aib3-subject', '') || '';
      function draw() {
        host.innerHTML = courseStripHtml(courseSummary(data, selected || null), data.subjects, selected);
        host.querySelector('[data-subject]').onchange = function (e) {
          selected = e.target.value; lsSet('apex-aib3-subject', selected); draw();
        };
        host.querySelector('[data-go-cards]').onclick = function () { location.hash = '#/flashcards/review/all'; };
      }
      draw();
    });
  }
  function secCourse(body) {
    body.innerHTML = '<div class="aib3-item" data-course>…</div>'
      + '<p class="small">' + L('الربط بمادة اختياري: بطاقة/حزمة/سؤال/امتحان/مهمة تحمل subjectId تُحسب لمادتها، وبلا subjectId تظهر في «كل المواد» فقط — لا شيء يُخفى.', 'Subject link is optional: items with subjectId count for their subject; without it they show under All — nothing hidden.') + '</p>';
    paintCourse(body.querySelector('[data-course]'));
  }
  /* 25 badge + saved thumbnails */
  function thumbs() { return lsGet('apex-aib3-thumbs', {}); }
  function secAnatomyBadge(body) {
    var t = thumbs(), names = Object.keys(t);
    body.innerHTML = '<div class="aib3-item"><b>' + L('شارة تصنيف التراكيب ولقطاتها المحلية', 'Structure classification badges & local thumbnails') + '</b>'
      + '<div class="aib3-row">' + CLASSES.map(function (c) {
          return '<span class="aib3-badge" style="background:' + c.color + '">' + esc(L(c.ar, c.en)) + '</span>';
        }).join('') + '</div>'
      + '<p class="small">' + L('في التشريح: اضغط تركيبًا فتظهر شارته الملونة في الشريط العلوي، وزر «لقطة مصغرة» يحفظ صورة صغيرة محليًا للتركيب المضغوط/المحفوظ فقط — لا لقطات تلقائية ولا رفع.', 'In Anatomy, tap a structure for its coloured badge in the top bar; the thumbnail button saves a small local image of the tapped/saved structure only — never automatic, never uploaded.') + '</p>'
      + (names.length ? '<div class="aib3-strip">' + names.map(function (n) {
            return '<span class="aib3-chip"><img alt="" width="120" src="' + t[n] + '"><br>' + esc(n) + '</span>';
          }).join('') + '</div>' : '<p class="small">' + L('لا لقطات محفوظة بعد.', 'No saved thumbnails yet.') + '</p>')
      + '</div>';
  }
  function mountAnatomyBadge() {
    var top = document.querySelector('.an-top');
    if (!top || top.querySelector('[data-aib3-badge]')) return;
    var badge = document.createElement('span');
    badge.className = 'aib3-badge'; badge.dataset.aib3Badge = '1';
    badge.style.background = '#64748b'; badge.textContent = L('تركيب', 'Structure');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'hbd-btn'; btn.dataset.aib3Thumb = '1';
    btn.textContent = L('لقطة مصغرة', 'Thumbnail');
    btn.title = L('حفظ لقطة محلية مصغرة للتركيب المضغوط فقط', 'Save a small local thumbnail of the tapped structure only');
    btn.onclick = function () {
      var A = root.__anatomy;
      var part = A && A.parts && A.sel >= 0 ? A.parts[A.sel] : null;
      var name = part ? (part.en || part.name || part.ar || 'structure') : 'structure';
      var canvas = document.querySelector('.an-studio-root canvas');
      if (!canvas) { badge.textContent = L('لا نموذج ظاهر للقطة', 'No model visible'); return; }
      try {
        var c = document.createElement('canvas'); c.width = 160;
        c.height = Math.max(60, Math.round(160 * canvas.height / Math.max(canvas.width, 1)));
        c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
        var t = thumbs(); t[name] = c.toDataURL('image/jpeg', 0.7); lsSet('apex-aib3-thumbs', t);
        badge.textContent = L('حُفظت لقطة ', 'Saved thumbnail ') + name;
      } catch (e) { badge.textContent = L('تعذّرت اللقطة محليًا', 'Thumbnail failed locally'); }
    };
    top.appendChild(badge); top.appendChild(btn);
    var timer = setInterval(function () {
      if (!badge.isConnected) { clearInterval(timer); return; }
      var A = root.__anatomy;
      var part = A && A.parts && A.sel >= 0 ? A.parts[A.sel] : null;
      if (part) {
        var cls = classifyStructure(part.en || part.name || part.ar, part.system || part.cat || part.category);
        badge.style.background = cls.color;
        badge.textContent = L(cls.ar, cls.en) + ' · ' + (part.en || part.name || part.ar || '');
      }
    }, 700);
  }
  /* 33 optional packs from user's sheet */
  function secPacks(body) {
    body.innerHTML = '<div class="aib3-item"><b>' + L('حزم جاهزة اختيارية — تُبنى من شيتك أنت', 'Optional ready packs — built from your own sheet') + '</b>'
      + '<p class="small">' + L('اختر شيتًا من مكتبتك، عاين الحزمة وبيان مصدرها، ولا تُحفظ إلا باعتمادك الصريح. لا زرع تلقائي ولا محتوى من أي كتاب خارجي.', 'Pick a sheet from your library, preview the pack and its source statement; it saves only on your explicit approval. No auto-seeding, no external book content.') + '</p>'
      + '<div class="aib3-row"><select data-doc></select><button type="button" data-build>' + L('ابنِ معاينة', 'Build preview') + '</button></div>'
      + '<div data-pack></div></div>';
    idbAll('documents').then(function (docs) {
      var sel = body.querySelector('[data-doc]');
      sel.innerHTML = docs.filter(function (d) { return d && d.name; }).map(function (d) {
        return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>';
      }).join('') || '<option value="">' + L('لا ملفات بعد', 'No files yet') + '</option>';
      body.querySelector('[data-build]').onclick = function () {
        var doc = docs.filter(function (d) { return d.id === sel.value; })[0];
        var pack = buildPack(doc), host = body.querySelector('[data-pack]');
        if (!pack.ready) {
          host.innerHTML = '<p>' + L('لا تظليلات أو نص مستخرج في هذا الشيت بعد — ظلّل نقاطًا أو شغّل OCR أولًا، ولن نخترع محتوى.', 'No highlights or extracted text in this sheet yet — highlight points or run OCR first; we will not invent content.') + '</p>';
          return;
        }
        host.innerHTML = '<p><b>' + esc(pack.name) + '</b> — ' + pack.cards.length + L(' بطاقة معاينة', ' preview cards') + '</p>'
          + '<p class="small">' + esc(pack.source) + '</p>'
          + pack.cards.slice(0, 5).map(function (c) {
              return '<div class="aib3-item"><b>' + esc(c.front) + '</b><br>' + esc(c.back) + '</div>';
            }).join('')
          + '<div class="aib3-row"><button type="button" data-approve>' + L('اعتمد واحفظ الحزمة', 'Approve & save pack') + '</button></div><div data-msg></div>';
        host.querySelector('[data-approve]').onclick = function () {
          addCards(pack.name, pack.cards,
            { subjectId: pack.subjectId, sourceNote: pack.source },
            host.querySelector('[data-msg]'));
        };
      };
    });
  }
  /* 37 case template */
  function secCase(body) {
    var fields = [['ageSex', 'العمر/الجنس', 'Age/sex'], ['complaint', 'الشكوى الرئيسية *', 'Chief complaint *'],
      ['history', 'التاريخ المرضي', 'History'], ['exam', 'الفحص', 'Examination'],
      ['investigations', 'التحقيقات', 'Investigations'], ['diagnosis', 'التشخيص/الخطة *', 'Diagnosis/plan *']];
    body.innerHTML = '<div class="aib3-item"><b>' + L('قالب بطاقة حالة — بوسم حالة', 'Case-card template — with status tag') + '</b>'
      + fields.map(function (f) {
          return '<label>' + L(f[1], f[2]) + '<textarea data-case="' + f[0] + '" rows="2"></textarea></label>';
        }).join('')
      + '<div class="aib3-row"><label>' + L('وسم الحالة', 'Status') + ' <select data-status>'
      + CASE_STATUSES.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></label>'
      + '<button type="button" data-preview>' + L('معاينة', 'Preview') + '</button></div><div data-out></div></div>';
    body.querySelector('[data-preview]').onclick = function () {
      var f = { status: body.querySelector('[data-status]').value };
      body.querySelectorAll('[data-case]').forEach(function (el) { f[el.dataset.case] = el.value.trim(); });
      var card = caseCard(f), out = body.querySelector('[data-out]');
      if (!card.valid) { out.textContent = L('الشكوى والتشخيص/الخطة مطلوبان.', 'Complaint and diagnosis/plan are required.'); return; }
      out.innerHTML = '<div class="aib3-item"><span class="aib3-badge" style="background:#0f766e">' + esc(card.status) + '</span>'
        + '<p><b>' + esc(card.front) + '</b></p><p>' + esc(card.back) + '</p>'
        + '<button type="button" data-save>' + L('احفظ بطاقة الحالة', 'Save case card') + '</button><div data-msg></div></div>';
      out.querySelector('[data-save]').onclick = function () {
        addCards(L('بطاقات حالات', 'Case cards'), [card], {}, out.querySelector('[data-msg]'));
      };
    };
  }
  /* 39 unified entry (manual + note + file pickers) */
  function secMake(body) {
    body.innerHTML = '<div class="aib3-item"><b>' + L('اصنع بطاقة من هذا — مدخل موحد', 'Make a card from this — unified entry') + '</b>'
      + '<p class="small">' + L('نفس الزر في البطاقات وقوائم الملف والقارئ والملاحظة والمشغل: معاينة قابلة للتعديل، حفظ بلا تكرار، أو توليد بالمزود الأخير المختار (' + providerName(providerChoice()) + ').', 'Same button in Flashcards, file lists, reader, notes and player: editable preview, dedupe-checked save, or generate with your last chosen provider.') + '</p>'
      + '<label>' + L('النص', 'Text') + '<textarea data-text rows="3"></textarea></label>'
      + '<div class="aib3-row"><input data-title placeholder="' + L('عنوان المصدر', 'Source title') + '">'
      + '<button type="button" data-draft>' + L('معاينة البطاقة', 'Preview card') + '</button></div><div data-out></div></div>';
    body.querySelector('[data-draft]').onclick = function () {
      var draft = makeCardDraft({ kind: 'manual',
        title: body.querySelector('[data-title]').value || L('نصي', 'My text'),
        text: body.querySelector('[data-text]').value });
      if (!draft.valid) { body.querySelector('[data-out]').textContent = L('اكتب نصًا أولًا.', 'Write text first.'); return; }
      showDraftPreview(body.querySelector('[data-out]'), draft);
    };
  }

  /* ---- home mounts: 28 timeline, 24 strip, 30 summary ---- */
  function mountHome(view) {
    if (!view || view.querySelector(':scope > .aib3-home')) return;
    var box = document.createElement('section'); box.className = 'aib3 aib3-home';
    box.innerHTML = '<div data-tl></div><div data-course></div><div data-summary></div>';
    view.prepend(box);
    Promise.all([idbAll('tasks'), idbAll('documents')]).then(function (r) {
      var now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
      var tl = timelineToday(r[0], todayStr(), nowMin), host = box.querySelector('[data-tl]');
      host.innerHTML = '<div class="aib3-row"><b>' + L('جدول اليوم', "Today's schedule") + '</b>'
        + '<span class="small">' + L('الآن ', 'Now ') + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + '</span>'
        + '<button type="button" data-planner>' + L('المخطط', 'Planner') + '</button></div>'
        + (tl.items.length
          ? '<div class="aib3-tl">' + (tl.nowPct != null ? '<span class="aib3-now" style="inset-inline-start:' + tl.nowPct + '%" title="' + L('الآن', 'Now') + '"></span>' : '')
            + tl.items.map(function (i) {
                return '<span class="aib3-tl-item" style="inset-inline-start:' + i.leftPct + '%">'
                  + (i.done ? '✓ ' : i.now ? '▶ ' : '') + esc(i.start) + (i.end ? '–' + esc(i.end) : '')
                  + '<br>' + esc(i.title) + '</span>';
              }).join('') + '</div>'
          : '<p class="small">' + L('لا مهام مجدولة اليوم بوقت بداية — أضفها من المخطط وتظهر هنا بدايةً ونهايةً مع علامة الآن.', 'No timed tasks today — add them in Planner and they appear here with start–end and a now marker.') + '</p>');
      host.querySelector('[data-planner]').onclick = function () { location.hash = '#/planner'; };
      /* 30 */
      var flags = { ocr: !!localStorage.getItem('apex_ocr_pack_done_v1'),
        translation: !!localStorage.getItem('apex_bergamot_enar_done_v1'), anatomy: false };
      var paintSummary = function () {
        box.querySelector('[data-summary]').innerHTML = '<div class="aib3-row"><b>' + L('آخر ملفاتك', 'Your latest files') + '</b>'
          + lastFiles(r[1], 3).map(function (d) {
              return '<button type="button" data-doc="' + esc(d.id) + '">' + esc(d.name || '') + '</button>';
            }).join('')
          + offlineStatus(flags).map(function (s) {
              return '<span class="aib3-badge" style="background:' + (s.ready ? '#15803d' : '#64748b') + '">'
                + esc(L(s.ar, s.en)) + ': ' + (s.ready ? L('جاهز أوفلاين', 'ready offline') : L('غير منزّل', 'not downloaded')) + '</span>';
            }).join('')
          + '<span class="small">' + L('الحالة تُقرأ محليًا فقط — لا تنزيل تلقائي أبدًا.', 'Status is read locally only — never auto-downloads.') + '</span></div>';
        box.querySelectorAll('[data-doc]').forEach(function (b) {
          b.onclick = function () { location.hash = '#/library/doc/' + encodeURIComponent(b.dataset.doc); };
        });
      };
      paintSummary();
      if (root.caches && caches.keys) caches.keys().then(function (keys) {
        flags.anatomy = keys.some(function (k) { return /anatomy|apex-shell|apex-critical/i.test(k); });
        paintSummary();
      }).catch(function () {});
    });
    paintCourse(box.querySelector('[data-course]'));
  }
  /* ---- flashcards mount: 27 due-first + 37/39 entries ---- */
  function mountFlashcards(view) {
    if (!view || view.querySelector(':scope > .aib3-cards')) return;
    var box = document.createElement('section'); box.className = 'aib3 aib3-cards';
    box.innerHTML = '<div data-due>…</div><div class="aib3-row">'
      + '<button type="button" data-case>' + L('٣٧ قالب بطاقة حالة', '37 Case-card template') + '</button>'
      + '<button type="button" data-make>' + L('٣٩ اصنع بطاقة من هذا', '39 Make a card from this') + '</button></div><div data-out></div>';
    view.prepend(box);
    idbAll('cards').then(function (cards) {
      var s = dueSummary(cards);
      box.querySelector('[data-due]').innerHTML = '<div class="aib3-row"><b>'
        + L('المستحق الآن: ', 'Due now: ') + s.due + '</b><span>' + L('من ', 'of ') + s.total + L(' بطاقة', ' cards') + '</span>'
        + (s.nextDue ? '<span class="small">' + L('التالي: ', 'Next: ') + new Date(s.nextDue).toLocaleString() + '</span>' : '')
        + '<button type="button" data-review>' + L('ابدأ مراجعة المستحق', 'Review due now') + '</button></div>'
        + '<p class="small">' + L('الشاشة مرتبة حول المستحق الآن أولًا — وكل الحزم والأزرار الأصلية تحتها كما هي، لا شيء مخفي.', 'Screen leads with what is due now — all original decks and buttons remain below, nothing hidden.') + '</p>';
      box.querySelector('[data-review]').onclick = function () { location.hash = '#/flashcards/review/all'; };
    });
    box.querySelector('[data-case]').onclick = function () { secCase(box.querySelector('[data-out]')); };
    box.querySelector('[data-make]').onclick = function () { secMake(box.querySelector('[data-out]')); };
  }
  /* ---- library mount: 29 strips + 39 per file ---- */
  function mountLibrary(view) {
    if (!view || view.querySelector(':scope > .aib3-lib')) return;
    var box = document.createElement('section'); box.className = 'aib3 aib3-lib';
    box.innerHTML = '<div data-strips>…</div><div data-out></div>';
    view.prepend(box);
    idbAll('documents').then(function (docs) {
      var s = libraryStrips(docs);
      var strip = function (title, list) {
        return '<b>' + title + '</b><div class="aib3-strip">'
          + (list.length ? list.map(function (d) {
              return '<span class="aib3-chip"><button type="button" data-open="' + esc(d.id) + '">' + esc(d.name || '') + '</button>'
                + '<button type="button" data-make="' + esc(d.id) + '" title="' + L('اصنع بطاقة من هذا الملف', 'Make a card from this file') + '">' + L('بطاقة من هذا', 'Card from this') + '</button></span>';
            }).join('') : '<span class="small">' + L('لا شيء بعد.', 'Nothing yet.') + '</span>') + '</div>';
      };
      box.querySelector('[data-strips]').innerHTML =
        strip(L('جديد وصل', 'Newly arrived'), s.fresh)
        + strip(L('تابع دروسي', 'Continue my lessons'), s.continueReading);
      box.querySelectorAll('[data-open]').forEach(function (b) {
        b.onclick = function () { location.hash = '#/library/doc/' + encodeURIComponent(b.dataset.open); };
      });
      box.querySelectorAll('[data-make]').forEach(function (b) {
        b.onclick = function () {
          var d = docs.filter(function (x) { return x.id === b.dataset.make; })[0] || {};
          var text = ((d.highlights || []).filter(function (h) { return h.text; })[0] || {}).text
            || sentencesOf(d.textCache, 1)[0] || d.name || '';
          showDraftPreview(box.querySelector('[data-out]'),
            makeCardDraft({ kind: 'file', title: d.name, text: text, subjectId: d.subjectId, docId: d.id }));
        };
      });
    });
  }
  /* ---- notes + player entries for 39 ---- */
  function mountNotes(view) {
    if (!view || view.querySelector(':scope > .aib3-notes')) return;
    var box = document.createElement('section'); box.className = 'aib3 aib3-notes';
    box.innerHTML = '<div class="aib3-row"><b>' + L('اصنع بطاقة من ملاحظة', 'Make a card from a note') + '</b>'
      + '<select data-note></select><button type="button" data-make>' + L('بطاقة من هذا', 'Card from this') + '</button></div><div data-out></div>';
    view.prepend(box);
    idbAll('notes').then(function (notes) {
      box.querySelector('[data-note]').innerHTML = notes.filter(Boolean).map(function (n) {
        return '<option value="' + esc(n.id) + '">' + esc(n.title || n.id) + '</option>';
      }).join('') || '<option value="">' + L('لا ملاحظات بعد', 'No notes yet') + '</option>';
      box.querySelector('[data-make]').onclick = function () {
        var n = notes.filter(function (x) { return x && x.id === box.querySelector('[data-note]').value; })[0];
        if (!n) return;
        showDraftPreview(box.querySelector('[data-out]'),
          makeCardDraft({ kind: 'note', title: n.title, text: n.body || n.title, subjectId: n.subjectId }));
      };
    });
  }
  function mountPlayer() {
    var bar = document.querySelector('.apex-audio-mini');
    if (!bar || bar.querySelector('[data-aib3-make]')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.aib3Make = '1'; b.style.minHeight = '44px';
    b.textContent = L('بطاقة من هذا', 'Card from this');
    b.onclick = function () {
      idbAll('documents').then(function (docs) {
        var d = docs.filter(function (x) { return x && /audio/.test(x.kind || ''); })
          .sort(function (a, c) { return (c.lastOpened || 0) - (a.lastOpened || 0); })[0] || {};
        var host = document.querySelector('#view, #main, main');
        var panel = document.createElement('section'); panel.className = 'aib3';
        if (host) host.prepend(panel);
        showDraftPreview(panel, makeCardDraft({ kind: 'player', title: d.name || L('المشغل', 'Player'),
          text: sentencesOf(d.textCache, 1)[0] || d.name || '', subjectId: d.subjectId, docId: d.id }));
        panel.scrollIntoView({ block: 'start' });
      });
    };
    bar.appendChild(b);
  }
  /* ---- reader entries: 32 sheet cards, 35 white sheet, 39 ---- */
  function readerPanel(anchor) {
    var old = document.getElementById('aib3-reader-panel');
    if (old) { old.remove(); return null; }
    var panel = document.createElement('section');
    panel.className = 'aib3'; panel.id = 'aib3-reader-panel';
    var host = anchor.closest('#view, #main, main') || document.querySelector('#view, #main, main') || document.body;
    host.prepend(panel);
    panel.scrollIntoView({ block: 'start' });
    return panel;
  }
  function mountReaderBar(bar) {
    if (!bar || bar.dataset.aib3) return;
    bar.dataset.aib3 = '1';
    var mk = function (label, title, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ghost sm pdf-hl-act'; b.textContent = label; b.title = title;
      b.style.minHeight = '44px';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); fn(b); });
      bar.appendChild(b);
    };
    mk(L('بطاقات من هذا الشيت', 'Cards from this sheet'),
      L('معاينة مباشرة بآخر مزود مختار', 'Direct preview with last chosen provider'), function (b) {
        var panel = readerPanel(b); if (!panel) return;
        currentDoc().then(function (doc) {
          var cards = sheetPreviewCards(doc);
          panel.innerHTML = '<b>' + L('بطاقات من هذا الشيت', 'Cards from this sheet') + ' — ' + esc((doc && doc.name) || '') + '</b>'
            + '<p class="small">' + L('آخر مزود مختار: ', 'Last chosen provider: ') + providerName(providerChoice())
            + L(' · المعاينة التالية من تظليلات/نص الشيت نفسه محليًا قبل أي توليد.', ' · Preview below is from this sheet highlights/text locally, before any generation.') + '</p>'
            + (cards.length ? cards.slice(0, 5).map(function (c) {
                return '<div class="aib3-item"><b>' + esc(c.front) + '</b><br>' + esc(c.back) + '</div>';
              }).join('') : '<p>' + L('لا تظليلات أو نص مستخرج بعد — ظلّل أو شغّل OCR أولًا.', 'No highlights/extracted text yet.') + '</p>')
            + '<div class="aib3-row"><button type="button" data-gen>' + L('ولّد الآن بـ', 'Generate now with ') + providerName(providerChoice()) + '</button>'
            + (cards.length ? '<button type="button" data-save>' + L('احفظ المعاينة كبطاقات', 'Save preview as cards') + '</button>' : '')
            + '</div><div data-msg></div>';
          panel.querySelector('[data-gen]').onclick = function () {
            if (root.ApexGenerate && root.ApexGenerate.open) {
              root.ApexGenerate.open('cards', { provider: providerChoice(),
                prompt: L('بطاقات مراجعة من الشيت: ', 'Flashcards from sheet: ') + ((doc && doc.name) || ''),
                fileName: doc && doc.name,
                sourceFolder: { subjectId: (doc && doc.subjectId) || null, folderId: (doc && doc.folderId) || null } });
            } else location.hash = '#/flashcards';
          };
          var sv = panel.querySelector('[data-save]');
          if (sv) sv.onclick = function () {
            addCards(L('بطاقات شيت · ', 'Sheet cards · ') + ((doc && doc.name) || ''), cards,
              { subjectId: doc && doc.subjectId }, panel.querySelector('[data-msg]'));
          };
        });
      });
    mk(L('ورقة بيضاء', 'White sheet'),
      L('اكتب من ذاكرتك ثم اكشف النقاط', 'Write from memory, then reveal points'), function (b) {
        var panel = readerPanel(b); if (!panel) return;
        currentDoc().then(function (doc) {
          var points = sheetPreviewCards(doc, 20).map(function (c) { return c.back; });
          panel.innerHTML = '<b>' + L('ورقة بيضاء — اكتب من ذاكرتك', 'White sheet — write from memory') + '</b>'
            + '<p class="small">' + L('اكتب كل ما تتذكره من هذا الشيت دون النظر، ثم اكشف النقاط وقارن. المنسي يتحول لبطاقات أو مهمة بضغطة.', 'Write everything you recall without looking, then reveal and compare. Forgotten points become cards or a task.') + '</p>'
            + '<textarea data-write rows="6" placeholder="' + L('من ذاكرتي…', 'From memory…') + '"></textarea>'
            + '<div class="aib3-row"><button type="button" data-reveal>' + L('اكشف النقاط', 'Reveal points') + '</button></div><div data-out></div>';
          panel.querySelector('[data-reveal]').onclick = function () {
            var out = panel.querySelector('[data-out]');
            if (!points.length) { out.textContent = L('لا نقاط مسجلة في هذا الشيت بعد (تظليلات/نص).', 'No recorded points in this sheet yet.'); return; }
            var missed = forgottenPoints(panel.querySelector('[data-write]').value, points);
            out.innerHTML = '<p><b>' + L('النقاط: ', 'Points: ') + points.length + ' · '
              + L('المنسي: ', 'Forgotten: ') + missed.length + '</b></p>'
              + points.map(function (p) {
                  var isMissed = missed.indexOf(p) >= 0;
                  return '<div class="aib3-item">' + (isMissed ? '❌ ' : '✅ ') + esc(p) + '</div>';
                }).join('')
              + (missed.length ? '<div class="aib3-row"><button type="button" data-cards>' + L('حوّل المنسي لبطاقات', 'Forgotten → cards') + '</button>'
                  + '<button type="button" data-task>' + L('حوّل المنسي لمهمة', 'Forgotten → task') + '</button></div><div data-msg></div>' : '');
            var cb = out.querySelector('[data-cards]');
            if (cb) cb.onclick = function () {
              addCards(L('منسي الورقة البيضاء · ', 'White-sheet forgotten · ') + ((doc && doc.name) || ''),
                missed.map(function (p) { return { front: 'اشرح: ' + p.slice(0, 140), back: p,
                  tags: ['white-sheet'], aib3Key: 'white:' + normKey(p).slice(0, 80) }; }),
                { subjectId: doc && doc.subjectId }, out.querySelector('[data-msg]'));
            };
            var tb = out.querySelector('[data-task]');
            if (tb) tb.onclick = function () {
              idbPut('tasks', { id: uid('task'),
                title: L('مراجعة منسي الورقة البيضاء: ', 'Review white-sheet forgotten: ') + ((doc && doc.name) || ''),
                date: todayStr(), deadline: '', start: '', end: '', duration: 30,
                priority: 'high', subjectId: (doc && doc.subjectId) || null,
                documentId: (doc && doc.id) || null, documentName: (doc && doc.name) || '',
                section: '', target: missed.join(' | ').slice(0, 500), repeat: 'none',
                repeatUntil: '', done: false, created: Date.now() }).then(function () {
                out.querySelector('[data-msg]').textContent = '✅ ' + L('أُضيفت مهمة لليوم في المخطط.', 'Task added for today in Planner.');
              });
            };
          };
        });
      });
    mk(L('بطاقة من هذا', 'Card from this'),
      L('مدخل موحد: معاينة ومنع تكرار', 'Unified entry: preview + dedupe'), function (b) {
        var panel = readerPanel(b); if (!panel) return;
        var sel = String((root.getSelection && root.getSelection()) || '').trim();
        currentDoc().then(function (doc) {
          var text = sel || ((doc && doc.highlights || []).filter(function (h) { return h.text; }).pop() || {}).text
            || sentencesOf(doc && doc.textCache, 1)[0] || '';
          showDraftPreview(panel, makeCardDraft({ kind: 'reader', title: (doc && doc.name) || L('القارئ', 'Reader'),
            text: text, subjectId: doc && doc.subjectId, docId: doc && doc.id }));
        });
      });
  }
  /* 22 sidebar group headings (tablet/laptop via CSS; items untouched) */
  function mountSidebarHeads() {
    var side = document.getElementById('sidebar');
    if (!side || side.querySelector('.aib3-nav-head')) return;
    var seen = {};
    Array.prototype.slice.call(side.querySelectorAll('.nav-item')).forEach(function (item) {
      var g = navGroupFor(item.textContent);
      if (g && !seen[g.en]) {
        seen[g.en] = 1;
        var head = document.createElement('div');
        head.className = 'aib3-nav-head'; head.textContent = L(g.ar, g.en);
        head.setAttribute('aria-hidden', 'true');
        side.insertBefore(head, item);
      }
    });
  }

  function scan() {
    var hash = location.hash || '#/home';
    var view = document.querySelector('#view, #main, main');
    mountSidebarHeads();
    mountAnatomyBadge();
    mountPlayer();
    document.querySelectorAll('.pdf-hlbar').forEach(mountReaderBar);
    if (/^#\/(home)?(\/|$|\?)/.test(hash) || hash === '#/' || hash === '') {
      mountHome(view); mountHub(view);
    } else if (/^#\/flashcards(\/|$|\?)/.test(hash)) mountFlashcards(view);
    else if (/^#\/library(\/|$|\?)/.test(hash) && !docIdFromHash()) mountLibrary(view);
    else if (/^#\/notes(\/|$|\?)/.test(hash)) mountNotes(view);
  }
  var scheduled = false;
  function schedule() { if (!scheduled) { scheduled = true; setTimeout(function () { scheduled = false; scan(); }, 300); } }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', schedule);
  schedule();
  root.__apexIdeasBatch3 = { openSection: openSection, showDraftPreview: showDraftPreview };
})(typeof window !== 'undefined' ? window : globalThis);
