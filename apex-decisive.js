/* APEX 27 v5.146 — decisive deepening of existing units.
 * No new navigation surface: panels mount inside Today/Plan, Knowledge Map,
 * Search/Studio, Anatomy, Exams, and Backup/Settings. Local-only, cited,
 * approval-aware; generated/extracted medical content is never auto-approved.
 */
(function (global) {
  'use strict';
  var VERSION = '5.146';
  var STATE_KEY = 'decisive-state-v1';
  function isObj(v) { return v != null && typeof v === 'object' && !Array.isArray(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function str(v) { return v == null ? '' : String(v); }
  function trim(v) { return str(v).trim(); }
  function clamp(n, a, b) { n = Number(n); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : a; }
  function hash(text) { var h = 0x811c9dc5; text = str(text); for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  function citationOf(rec) { return isObj(rec && rec.citation) ? rec.citation : null; }
  function citeLabel(c) { return c ? trim(c.label || c.title || c.sourceId) : ''; }
  function plain(html) { return trim(str(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')); }

  /* 1) Today session inside Study Hub/Plan: due FSRS + weakness retest + new. */
  function buildTodaySession(input) {
    input = isObj(input) ? input : {};
    var minutes = [15, 30, 60].indexOf(Number(input.minutes)) >= 0 ? Number(input.minutes) : 30;
    var now = Number(input.now) || Date.now();
    var cards = arr(input.cards).filter(isObj);
    var due = cards.filter(function (c) { return !c.suspended && c.state !== 'new' && Number(c.due || 0) <= now; })
      .sort(function (a, b) { return Number(a.due || 0) - Number(b.due || 0); });
    var fresh = cards.filter(function (c) { return !c.suspended && c.state === 'new'; });
    var weak = arr(input.weakTopics).filter(function (t) { return t && t.learningLoop && t.learningLoop.retest; });
    var budget = { due: Math.round(minutes * 0.55), retest: Math.round(minutes * 0.3), fresh: 0 };
    budget.fresh = Math.max(0, minutes - budget.due - budget.retest);
    var items = [];
    due.slice(0, Math.max(1, Math.floor(budget.due / 1.5))).forEach(function (c) {
      items.push({ id: 'due:' + c.id, kind: 'fsrs-due', refId: c.id, title: plain(c.fields && c.fields.front) || c.id, minutes: 1.5, citation: citationOf(c), route: 'flashcards/review/all' });
    });
    weak.slice(0, Math.max(1, Math.floor(budget.retest / 5))).forEach(function (t) {
      items.push({ id: 'retest:' + t.learningLoop.learningId, kind: 'weakness-retest', refId: t.id, learningId: t.learningLoop.learningId,
        title: 'إعادة اختبار: ' + t.name, minutes: 5, route: 'brain', requiresApproval: true, autoExecute: false,
        evidence: t.learningLoop.evidence, diagnosis: t.learningLoop.diagnosis });
    });
    fresh.slice(0, Math.max(1, Math.floor(budget.fresh / 2))).forEach(function (c) {
      items.push({ id: 'new:' + c.id, kind: 'new', refId: c.id, title: plain(c.fields && c.fields.front) || c.id, minutes: 2, citation: citationOf(c), route: 'flashcards/review/all' });
    });
    var done = isObj(input.progress) && isObj(input.progress.done) ? input.progress.done : {};
    items.forEach(function (x) { x.done = !!done[x.id]; });
    return { id: 'today-' + new Date(now).toISOString().slice(0, 10) + '-' + minutes, minutes: minutes, budget: budget,
      items: items, completed: items.filter(function (x) { return x.done; }).length,
      total: items.length, safeFinish: true, localOnly: true,
      emptyReason: items.length ? '' : 'لا بطاقات مستحقة أو جديدة ولا ضعف مثبت بعد؛ أضف مصدرًا أو بطاقات من المكتبة.' };
  }
  function completeSessionItem(session, itemId, progress) {
    var next = isObj(progress) ? JSON.parse(JSON.stringify(progress)) : {};
    next.done = isObj(next.done) ? next.done : {}; next.done[itemId] = true; next.updatedAt = Date.now();
    next.sessionId = session && session.id; return next;
  }

  /* 2) Error notebook inside Exams/Analytics: cause + confidence calibration. */
  var ERROR_CAUSES = ['knowledge-gap', 'misread', 'recall-slip', 'reasoning', 'time', 'source-unclear'];
  function recordError(input) {
    input = isObj(input) ? input : {};
    var cause = ERROR_CAUSES.indexOf(input.cause) >= 0 ? input.cause : 'knowledge-gap';
    var confidence = clamp(input.confidence, 0, 100);
    return { id: 'err-' + hash([input.refId, input.at || '', cause, confidence].join('|')), refId: trim(input.refId),
      topicId: trim(input.topicId), title: trim(input.title).slice(0, 240), cause: cause, confidence: confidence,
      correct: !!input.correct, at: Number(input.at) || Date.now(), citation: citationOf(input),
      priority: !input.correct && confidence >= 80 ? 'high-confidence-error' : !input.correct ? 'error' : 'correct',
      reviewState: 'unreviewed', medicalApproved: false };
  }
  function rankErrors(errors) {
    return arr(errors).filter(isObj).slice().sort(function (a, b) {
      var pa = a.priority === 'high-confidence-error' ? 0 : a.correct ? 2 : 1;
      var pb = b.priority === 'high-confidence-error' ? 0 : b.correct ? 2 : 1;
      return pa - pb || Number(b.confidence || 0) - Number(a.confidence || 0) || Number(b.at || 0) - Number(a.at || 0);
    });
  }
  function calibration(errors) {
    var rows = arr(errors).filter(isObj);
    var buckets = [[0, 49], [50, 69], [70, 84], [85, 100]].map(function (r) {
      var inB = rows.filter(function (e) { return e.confidence >= r[0] && e.confidence <= r[1]; });
      return { range: r[0] + '–' + r[1], n: inB.length,
        accuracy: inB.length ? Math.round(100 * inB.filter(function (e) { return e.correct; }).length / inB.length) : null };
    });
    return { n: rows.length, buckets: buckets,
      highConfidenceErrors: rows.filter(function (e) { return e.priority === 'high-confidence-error'; }).length,
      verdict: rows.length < 10 ? 'أدلة غير كافية للمعايرة' : 'معايرة تقديرية من محاولاتك المحلية فقط' };
  }
  function undoError(errors, id) { return arr(errors).filter(function (e) { return e.id !== id; }); }

  /* 3) Curriculum/system map inside Library/Knowledge Map. */
  var SYSTEM_TAGS = [
    ['cardiovascular', /قلب|أوعية|شريان|وريد|cardio|heart|artery|vein/i],
    ['respiratory', /رئة|تنفس|قصبة|lung|respir|bronch/i],
    ['nervous', /عصب|دماغ|نخاع|neuro|nerve|brain/i],
    ['musculoskeletal', /عضلة|عظم|مفصل|muscle|bone|joint|msk/i],
    ['digestive', /هضم|كبد|أمعاء|digest|liver|gut/i],
    ['renal', /كلية|بولي|renal|kidney/i],
    ['endocrine', /هرمون|غدة|endocrine|hormone/i],
    ['immune', /مناعة|immune|inflamm/i]
  ];
  function systemTags(text) { return SYSTEM_TAGS.filter(function (x) { return x[1].test(str(text)); }).map(function (x) { return x[0]; }); }
  function buildCurriculumMap(input) {
    input = isObj(input) ? input : {};
    var subjects = {}; arr(input.subjects).forEach(function (s) { subjects[s.id] = s.name; });
    var concepts = arr(input.topics).filter(isObj).slice(0, 500).map(function (t) {
      var relatedCards = arr(input.cards).filter(function (c) { return c.topicId === t.id || (t.docId && (c.docId === t.docId || (citationOf(c) && citationOf(c).sourceId === t.docId))); });
      var relatedQs = arr(input.questions).filter(function (q) { return q.topicId === t.id || q.subjectId === t.subjectId || (t.docId && q.sourceDocId === t.docId); });
      var anatomy = arr(input.proposals).map(function (p) { return isObj(p.value) ? p.value : p; })
        .filter(function (p) { return p && p.kind === 'anatomy' && p.citation && p.citation.sourceId === t.docId; })
        .map(function (p) { return p.payload && p.payload.structureId; }).filter(Boolean);
      return { id: t.id, name: t.name, subject: subjects[t.subjectId] || t.subjectName || '', systems: systemTags([t.name, subjects[t.subjectId]].join(' ')),
        prerequisites: arr(t.prerequisites).slice(0, 12), sourceIds: arr(t.docs).concat(t.docId ? [t.docId] : []).filter(Boolean),
        cardIds: relatedCards.map(function (c) { return c.id; }).slice(0, 50),
        questionIds: relatedQs.map(function (q) { return q.id; }).slice(0, 50), anatomyStructureIds: anatomy,
        objective: trim(t.objective || t.name), mastery: t.mastery || null, reviewState: 'unreviewed', medicalApproved: false };
    });
    var bySystem = {};
    concepts.forEach(function (c) { (c.systems.length ? c.systems : ['unclassified']).forEach(function (s) { (bySystem[s] = bySystem[s] || []).push(c.id); }); });
    return { concepts: concepts, bySystem: bySystem, total: concepts.length,
      gaps: concepts.filter(function (c) { return !c.sourceIds.length || !c.cardIds.length || !c.questionIds.length; })
        .map(function (c) { return { id: c.id, name: c.name, missing: [!c.sourceIds.length && 'source', !c.cardIds.length && 'cards', !c.questionIds.length && 'questions'].filter(Boolean) }; }) };
  }

  /* 4–6) Labs inside Search/Studio/Whiteboard, from cited source chunks only. */
  function citedChunks(chunks) {
    return arr(chunks).filter(function (c) { return isObj(c) && trim(c.text) && isObj(c.citation); }).slice(0, 40);
  }
  function sentencesOf(chunks) {
    var out = [];
    citedChunks(chunks).forEach(function (c) {
      trim(c.text).split(/(?<=[.!؟?])\s+|\n+/).map(trim).filter(function (s) { return s.length >= 18; })
        .slice(0, 8).forEach(function (s) { out.push({ text: s.slice(0, 500), citation: c.citation }); });
    });
    return out.slice(0, 60);
  }
  function mechanismLab(chunks) {
    var causal = sentencesOf(chunks).filter(function (s) { return /يؤدي|يسبب|بسبب|لذلك|ثم|يزيد|ينقص|يحفز|يثبط|because|therefore|causes|leads|increases|decreases|stimulates|inhibits/i.test(s.text); });
    var steps = (causal.length >= 3 ? causal : sentencesOf(chunks)).slice(0, 7)
      .map(function (s, i) { return { id: 'step-' + (i + 1), order: i + 1, text: s.text, citation: s.citation, hiddenByDefault: i > 0 }; });
    return { kind: 'mechanism', steps: steps, valid: steps.length >= 3,
      tasks: ['رتّب الخطوات', 'أخفِ خطوة واسترجعها', 'ماذا لو تغيّرت الخطوة الأولى؟ أجب من المصدر فقط'],
      disclaimer: 'سلسلة سببية تعليمية من المصدر، ليست محاكاة فسيولوجية ولا اعتمادًا طبيًا.', medicalApproved: false };
  }
  function checkMechanismOrder(lab, orderedIds) {
    var expected = arr(lab && lab.steps).map(function (s) { return s.id; });
    var got = arr(orderedIds);
    return { correct: expected.length === got.length && expected.every(function (id, i) { return id === got[i]; }),
      score: expected.length ? got.filter(function (id, i) { return id === expected[i]; }).length + '/' + expected.length : '0/0' };
  }
  function integrationLab(chunks) {
    var rows = sentencesOf(chunks);
    function pick(re) { return rows.find(function (s) { return re.test(s.text); }) || null; }
    var fields = [
      ['structure', 'البنية', pick(/بنية|تركيب|يتكون|structure|composed/i)],
      ['function', 'الوظيفة', pick(/وظيفة|يعمل|يضخ|ينقل|function|pumps|transports/i)],
      ['mechanism', 'الآلية', pick(/يؤدي|يسبب|يحفز|يثبط|because|causes|stimulates/i)],
      ['difference', 'فرق/مقارنة', pick(/بينما|مقارنة|يختلف|whereas|compared|differs/i)]
    ].map(function (x) { return { key: x[0], label: x[1], text: x[2] ? x[2].text : '', citation: x[2] ? x[2].citation : null,
      status: x[2] ? 'cited-unreviewed' : 'missing-from-source' }; });
    return { kind: 'integration-comparison', fields: fields, valid: fields.some(function (f) { return f.citation; }),
      disclaimer: 'كل حقل بإحالة أو موسوم مفقود؛ غير مراجع طبيًا ولا يصلح قرارًا علاجيًا.', medicalApproved: false };
  }
  function dataLab(input) {
    input = isObj(input) ? input : {};
    var text = trim(input.text);
    var nums = (text.match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite).slice(0, 100);
    var unit = (text.match(/\b(mmHg|mg\/dL|mmol\/L|g\/dL|bpm|%|ml|mL|L|kg|cm|mm)\b/) || [])[1] || trim(input.unit);
    var trend = nums.length < 2 ? 'insufficient' : nums[nums.length - 1] > nums[0] ? 'increasing' : nums[nums.length - 1] < nums[0] ? 'decreasing' : 'flat';
    var claim = trim(input.claim);
    var overclaim = /يثبت|يؤكد قطع|دائمًا|أبدًا|proves|always|never|causes/i.test(claim) && nums.length < 10;
    return { kind: 'data-interpretation', values: nums, unit: unit, axes: { x: trim(input.xAxis), y: trim(input.yAxis) },
      trend: trend, min: nums.length ? Math.min.apply(null, nums) : null, max: nums.length ? Math.max.apply(null, nums) : null,
      conclusionLimit: nums.length < 3 ? 'لا استنتاج من أقل من 3 قيم' : 'وصف اتجاه فقط؛ لا سببية دون تصميم دراسة مناسب',
      overclaim: overclaim, citation: citationOf(input), medicalApproved: false };
  }

  /* 7) Spotter inside Anatomy: BodyParts3D catalog or Fariss local image. */
  function spotterPlan(catalog, state) {
    var items = arr(catalog).filter(isObj).slice(0, 50).map(function (x) {
      var s = isObj(state) && isObj(state[x.id]) ? state[x.id] : {};
      return { id: x.id, labelAr: x.labelAr, labelEn: x.labelEn, source: 'BodyParts3D', attribution: 'BodyParts3D © DBCLS · CC BY 4.0',
        nameHiddenUntilReveal: true, due: Number(s.due || 0), intervalDays: Number(s.intervalDays || 0), reps: Number(s.reps || 0) };
    }).sort(function (a, b) { return a.due - b.due; });
    return { items: items, timerSec: 60, aiAnatomyAllowed: false, uploadAllowed: false };
  }
  function gradeSpotter(state, id, grade, now) {
    var next = isObj(state) ? JSON.parse(JSON.stringify(state)) : {};
    var cur = isObj(next[id]) ? next[id] : { intervalDays: 0, reps: 0 };
    var mult = grade === 'again' ? 0 : grade === 'hard' ? 1.2 : grade === 'easy' ? 2.5 : 1.8;
    cur.intervalDays = grade === 'again' ? 0 : Math.max(1, Math.round((cur.intervalDays || 1) * mult));
    cur.due = (Number(now) || Date.now()) + cur.intervalDays * 86400000;
    cur.reps = Number(cur.reps || 0) + 1; cur.lastGrade = grade; next[id] = cur; return next;
  }

  /* 8–9) Cases + interleaved exam inside Exams. */
  function caseTrainer(input) {
    input = isObj(input) ? input : {};
    var chunks = citedChunks(input.chunks);
    var qs = arr(input.questions).filter(isObj).slice(0, 20);
    var stem = trim(input.stem) || (chunks[0] ? trim(chunks[0].text).slice(0, 600) : '');
    return { kind: 'staged-case', valid: !!stem, stem: stem, citation: chunks[0] ? chunks[0].citation : citationOf(input),
      stages: [
        { id: 'observe', title: 'لاحظ وحدد المعطيات', prompt: 'ما المعطيات الصريحة فقط؟ افصلها عن الاستنتاج.' },
        { id: 'link', title: 'اربط بالآلية والمصدر', prompt: 'اربط كل استنتاج بإحالة من المصدر.' },
        { id: 'decide', title: 'قرار تعليمي محدود', prompt: 'ما الخطوة التعليمية التالية وما حدود يقينك؟' }
      ],
      rubric: ['استخدم معطيات الحالة فقط', 'أحال كل ادعاء لمصدر', 'ذكر بديلًا أو عدم يقين', 'لم يدّع تشخيصًا/علاجًا'],
      questions: qs.map(function (q) { return q.id; }), disclaimer: 'تدريب تعليمي متدرج، ليس تشخيصًا أو علاجًا ولا اعتماد Gemini.', medicalApproved: false };
  }
  function seededOrder(items, seed) {
    return items.slice().sort(function (a, b) { return hash(seed + a.id).localeCompare(hash(seed + b.id)); });
  }
  function interleavedExam(input) {
    input = isObj(input) ? input : {};
    var minutes = clamp(input.minutes || 30, 5, 180);
    var pool = arr(input.questions).filter(function (q) { return isObj(q) && trim(q.text); });
    var byTopic = {};
    pool.forEach(function (q) { var k = trim(q.topicId || q.subjectId || q.topic || 'general'); (byTopic[k] = byTopic[k] || []).push(q); });
    var topics = Object.keys(byTopic).sort();
    var ordered = [], round = 0;
    while (ordered.length < pool.length) {
      var added = false;
      topics.forEach(function (t) { var q = seededOrder(byTopic[t], input.seed || 'apex')[round]; if (q) { ordered.push(q); added = true; } });
      if (!added) break; round++;
    }
    var count = Math.min(ordered.length, Math.max(1, Math.floor(minutes / 1.5)));
    var selected = ordered.slice(0, count);
    var progress = isObj(input.progress) ? input.progress : {};
    return { id: 'interleaved-' + hash((input.seed || 'apex') + minutes + selected.map(function (q) { return q.id; }).join(',')),
      minutes: minutes, questions: selected, topics: topics,
      coverage: topics.map(function (t) { return { topic: t, selected: selected.filter(function (q) { return trim(q.topicId || q.subjectId || q.topic || 'general') === t; }).length, available: byTopic[t].length }; }),
      answers: isObj(progress.answers) ? progress.answers : {}, current: clamp(progress.current || 0, 0, Math.max(0, selected.length - 1)),
      resumable: true, disclaimer: 'محاكاة تدريبية؛ لا تنبؤ بدرجة ولا ادعاء جاهزية.' };
  }
  function examReport(exam) {
    var qs = arr(exam && exam.questions), answers = isObj(exam && exam.answers) ? exam.answers : {};
    var rows = qs.map(function (q) {
      var given = answers[q.id];
      var correct = q.type === 'mcq' || q.options ? Number(given) === Number(q.correct) : trim(given).toLowerCase() === trim(q.correct).toLowerCase();
      return { id: q.id, topic: trim(q.topicId || q.subjectId || q.topic || 'general'), correct: !!correct, answered: given != null && given !== '', citation: citationOf(q) };
    });
    return { total: rows.length, answered: rows.filter(function (r) { return r.answered; }).length,
      correct: rows.filter(function (r) { return r.correct; }).length,
      errors: rows.filter(function (r) { return r.answered && !r.correct; }),
      byTopic: rows.reduce(function (a, r) { a[r.topic] = a[r.topic] || { total: 0, correct: 0 }; a[r.topic].total++; if (r.correct) a[r.topic].correct++; return a; }, {}) };
  }

  /* 10) Trust/data protection inside Backup/Settings/Export. */
  function trustAudit(input) {
    input = isObj(input) ? input : {};
    var records = arr(input.records).filter(isObj);
    var cited = records.filter(function (r) { return citationOf(r); }).length;
    var reviewed = records.filter(function (r) { return r.reviewState === 'human-reviewed' || r.medicalApproved === true; }).length;
    var storage = isObj(input.storage) ? input.storage : {};
    var lastExportAt = Number(input.lastExportAt || 0);
    var ageDays = lastExportAt ? Math.floor(((Number(input.now) || Date.now()) - lastExportAt) / 86400000) : null;
    return { records: records.length, cited: cited, uncited: records.length - cited, humanReviewed: reviewed,
      unreviewed: records.length - reviewed,
      states: { citedUnreviewed: records.filter(function (r) { return citationOf(r) && !r.medicalApproved; }).length,
        uncitedUnreviewed: records.filter(function (r) { return !citationOf(r) && !r.medicalApproved; }).length },
      storage: { persisted: !!storage.persisted, usage: Number(storage.usage || 0), quota: Number(storage.quota || 0),
        honestLabel: storage.persisted ? 'المتصفح وافق على التخزين الدائم؛ النسخ الاحتياطي ما زال ضروريًا' : 'التخزين غير مضمون الديمومة؛ صدّر نسخة احتياطية' },
      exportReminder: ageDays == null || ageDays >= 7, exportAgeDays: ageDays,
      cleanImportChecklist: ['معاينة قبل التطبيق', 'استبعاد المفاتيح', 'فحص الإحالات والثنائيات المفقودة', 'تطبيق ذري وتراجع'],
      medicalApprovedByDefault: false };
  }

  /* ---------- local state (IndexedDB stats; localStorage fallback) ---------- */
  function idb() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) return reject(new Error('IndexedDB unavailable'));
      var req = global.indexedDB.open('fariss-uni');
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function loadState() {
    return idb().then(function (db) { return new Promise(function (resolve) {
      try {
        var tx = db.transaction('stats', 'readonly'), req = tx.objectStore('stats').get(STATE_KEY);
        req.onsuccess = function () { resolve(isObj(req.result && req.result.value) ? req.result.value : {}); };
        req.onerror = function () { resolve({}); };
      } catch (e) { resolve({}); }
    }); }).catch(function () {
      try { return JSON.parse(global.localStorage.getItem(STATE_KEY) || '{}'); } catch (e) { return {}; }
    });
  }
  function saveState(state) {
    var clean = JSON.parse(JSON.stringify(state || {}));
    return idb().then(function (db) { return new Promise(function (resolve) {
      try {
        var tx = db.transaction('stats', 'readwrite');
        tx.objectStore('stats').put({ key: STATE_KEY, value: clean, updated: Date.now() });
        tx.oncomplete = function () { resolve(true); }; tx.onerror = function () { resolve(false); };
      } catch (e) { resolve(false); }
    }); }).catch(function () {
      try { global.localStorage.setItem(STATE_KEY, JSON.stringify(clean)); return true; } catch (e) { return false; }
    });
  }
  function loadData() {
    var stores = ['cards', 'questions', 'documents', 'subjects', 'topics', 'evidence', 'tasks', 'stats'];
    return idb().then(function (db) {
      return Promise.all(stores.map(function (name) { return new Promise(function (resolve) {
        try {
          var req = db.transaction(name, 'readonly').objectStore(name).getAll();
          req.onsuccess = function () { resolve([name, req.result || []]); };
          req.onerror = function () { resolve([name, []]); };
        } catch (e) { resolve([name, []]); }
      }); })).then(function (pairs) { var out = {}; pairs.forEach(function (p) { out[p[0]] = p[1]; }); return out; });
    }).catch(function () { return {}; });
  }

  /* ---------- UI: textContent only, mounted inside existing units ---------- */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(label, fn, cls) { var b = el('button', 'btn sm ' + (cls || ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function card(title, note) {
    var c = el('div', 'card mb'); c.append(el('div', 'card-title', title));
    if (note) { var d=el('details','small muted'); d.append(el('summary',null,'كيف يعمل؟'), el('p','small muted',note)); c.append(d); } return c;
  }
  function line(parent, text, cls) { var p = el('p', cls || 'small', text); p.dir = 'auto'; parent.append(p); return p; }
  function analyticsFor(data) {
    if (!global.ApexStudio || !global.ApexStudio.analyzeLearning) return null;
    var proposals = arr(data.stats).filter(function (r) { return String(r.key).indexOf('source-link-proposal:') === 0 || String(r.key).indexOf('source-proposal:') === 0; });
    return global.ApexStudio.analyzeLearning({ topics: data.topics || [], cards: data.cards || [], questions: data.questions || [],
      proposals: proposals, tasks: data.tasks || [], dailyMinutes: 90 });
  }
  function mountToday(host, data, state, save) {
    var analytics = analyticsFor(data);
    var c = card('جلسة اليوم بضغطة واحدة', 'داخل مركز الدراسة والخطة: FSRS مستحق + إعادة اختبار ضعف مثبت + جديد. التقدم محفوظ محليًا والإنهاء آمن.');
    var out = el('div');
    [15, 30, 60].forEach(function (m) {
      c.append(btn(m + ' دقيقة', function () {
        var session = buildTodaySession({ minutes: m, cards: data.cards, weakTopics: analytics ? analytics.weakTopics : [], progress: state.todayProgress });
        out.textContent = '';
        line(out, 'الخطة: مستحق ' + session.budget.due + 'د · إعادة اختبار ' + session.budget.retest + 'د · جديد ' + session.budget.fresh + 'د · ' + session.completed + '/' + session.total);
        if (!session.items.length) line(out, session.emptyReason, 'small muted');
        session.items.forEach(function (item) {
          var row = el('div', 'row wrap gap-s');
          row.append(el('span', 'chip', item.kind), el('span', 'grow', item.title));
          if (item.citation) row.append(el('span', 'small muted', citeLabel(item.citation)));
          var doneBtn = btn(item.done ? 'تم ✓' : 'إنهاء', function () {
            state.todayProgress = completeSessionItem(session, item.id, state.todayProgress); save(); doneBtn.textContent = 'تم ✓'; doneBtn.disabled = true;
          }, item.done ? 'ghost' : '');
          row.append(doneBtn); out.append(row);
        });
      }, 'ghost'));
    });
    c.append(out); host.append(c);
  }
  function mountBrain(host, data, state, save) {
    var analytics = analyticsFor(data);
    var errors = rankErrors(state.errors || []), cal = calibration(state.errors || []);
    var c = card('دفتر الأخطاء ومعايرة الثقة', 'داخل الأسئلة والتحليلات: الخطأ عالي الثقة أولًا، مع سبب وأدلة وتراجع. لا اعتماد طبي تلقائي.');
    line(c, 'أخطاء مسجلة: ' + errors.length + ' · عالية الثقة: ' + cal.highConfidenceErrors + ' · ' + cal.verdict);
    cal.buckets.forEach(function (b) { line(c, 'ثقة ' + b.range + ': n=' + b.n + ' · دقة ' + (b.accuracy == null ? '—' : b.accuracy + '%'), 'small muted'); });
    errors.slice(0, 8).forEach(function (e) {
      var row = el('div', 'row wrap gap-s');
      row.append(el('span', 'chip ' + (e.priority === 'high-confidence-error' ? 'err' : ''), e.priority), el('span', 'grow', e.title || e.refId),
        el('span', 'small muted', e.cause + ' · ثقة ' + e.confidence + '%'));
      row.append(btn('تراجع', function () { state.errors = undoError(state.errors, e.id); save(); row.remove(); }, 'ghost'));
      c.append(row);
    });
    var q = arr(data.questions)[0];
    if (q) {
      var cause = document.createElement('select'); cause.setAttribute('aria-label', 'سبب الخطأ');
      ERROR_CAUSES.forEach(function (x) { var o = el('option', '', x); o.value = x; cause.append(o); });
      var conf = document.createElement('input'); conf.type = 'range'; conf.min = 0; conf.max = 100; conf.value = 70; conf.setAttribute('aria-label', 'الثقة');
      c.append(cause, conf, btn('سجّل خطأ في أول سؤال', function () {
        state.errors = rankErrors((state.errors || []).concat(recordError({ refId: q.id, topicId: q.topicId || q.subjectId, title: q.text,
          cause: cause.value, confidence: conf.value, correct: false, citation: q.citation })));
        save(); line(c, 'سُجل محليًا؛ حدّث الصفحة لرؤية الترتيب الجديد.', 'small muted');
      }));
    }
    host.append(c);
    var map = buildCurriculumMap({ topics: data.topics, subjects: data.subjects, cards: data.cards, questions: data.questions,
      proposals: arr(data.stats).filter(function (r) { return String(r.key).indexOf('source') >= 0; }) });
    var mc = card('خريطة المنهج ومحور الجهاز', 'داخل المكتبة والمصدر والخريطة المعرفية: مفهوم ← مصدر/بطاقة/سؤال/تشريح/هدف، مع فجوات صريحة.');
    line(mc, 'مفاهيم: ' + map.total + ' · أجهزة: ' + Object.keys(map.bySystem).join('، ') + ' · فجوات: ' + map.gaps.length);
    map.concepts.slice(0, 10).forEach(function (x) {
      line(mc, x.name + ' · ' + (x.systems.join('/') || 'غير مصنف') + ' · مصادر ' + x.sourceIds.length + ' · بطاقات ' + x.cardIds.length +
        ' · أسئلة ' + x.questionIds.length + ' · تشريح ' + x.anatomyStructureIds.length + ' · غير مراجع طبيًا', 'small muted');
    });
    if (analytics) line(mc, 'حلقات تعلم مثبتة الضعف: ' + analytics.weakTopics.length + ' (لا وصف ضعف قبل حد الأدلة).', 'small muted');
    host.append(mc);
  }
  function mountLabs(host, ctx, state, save) {
    var chunks = citedChunks(ctx && ctx.chunks);
    var mech = mechanismLab(chunks), integ = integrationLab(chunks);
    var c = card('مختبرات المصدر داخل Studio/السبورة', 'آليات وربط علوم وتفسير بيانات من مقاطع موثقة فقط؛ لا محاكاة فسيولوجية ولا اعتماد طبي.');
    line(c, 'مختبر الآليات: ' + (mech.valid ? mech.steps.length + ' خطوات موثقة' : 'يلزم 3 خطوات موثقة على الأقل'));
    mech.steps.forEach(function (s, i) {
      var p = line(c, (i + 1) + '. ' + (i === 0 ? s.text : 'خطوة مخفية — استرجعها ثم اكشف') + ' [' + citeLabel(s.citation) + ']', 'small');
      if (i > 0) p.append(btn('اكشف', function () { p.textContent = (i + 1) + '. ' + s.text + ' [' + citeLabel(s.citation) + ']'; }, 'ghost'));
    });
    line(c, mech.disclaimer, 'small muted');
    line(c, 'مختبر الربط والمقارنة:');
    integ.fields.forEach(function (f) { line(c, f.label + ': ' + (f.text || 'مفقود من المصدر') + (f.citation ? ' [' + citeLabel(f.citation) + ']' : '') + ' · ' + f.status, 'small muted'); });
    var dataInput = document.createElement('textarea'); dataInput.placeholder = 'الصق قيمًا ووحدات ومحاور، مثال: 120 130 125 mmHg'; dataInput.setAttribute('aria-label', 'بيانات للرسم');
    var claim = document.createElement('input'); claim.placeholder = 'ادعاؤك عن البيانات'; claim.setAttribute('aria-label', 'ادعاء البيانات');
    var out = el('div');
    c.append(dataInput, claim, btn('فسّر البيانات بحدودها', function () {
      var r = dataLab({ text: dataInput.value, claim: claim.value, citation: chunks[0] && chunks[0].citation });
      out.textContent = ''; line(out, 'قيم: ' + r.values.join('، ') + ' ' + r.unit + ' · اتجاه: ' + r.trend + ' · ' + r.conclusionLimit +
        (r.overclaim ? ' · تحذير: ادعاء يتجاوز البيانات' : ''));
    }), out);
    host.append(c);
  }
  function mountSpotter(host, data, state, save) {
    var catalog = global.ApexStudio && global.ApexStudio.anatomyCatalog ? global.ApexStudio.anatomyCatalog() : [];
    var plan = spotterPlan(catalog, state.spotter || {});
    var c = card('محطة Spotter داخل التشريح', 'BodyParts3D أو صورة فارس المحلية فقط؛ الاسم مخفي حتى الكشف، مؤقت 60 ثانية، جدولة FSRS محلية، لا رفع صور ولا تشريح AI.');
    var current = plan.items[0];
    if (current) {
      line(c, 'المحطة التالية: بنية BodyParts3D مخفية الاسم · ' + current.attribution);
      var timer = line(c, 'المؤقت: 60 ثانية', 'small muted'), left = 60, iv = null;
      c.append(btn('ابدأ المؤقت', function () {
        if (iv) return; iv = setInterval(function () { left--; timer.textContent = 'المؤقت: ' + Math.max(0, left) + ' ثانية'; if (left <= 0) { clearInterval(iv); iv = null; } }, 1000);
      }, 'ghost'), btn('اكشف الاسم', function () { line(c, current.labelAr + ' · ' + current.labelEn); }, 'ghost'));
      ['again', 'hard', 'good', 'easy'].forEach(function (g) {
        c.append(btn(g, function () { state.spotter = gradeSpotter(state.spotter || {}, current.id, g); save(); line(c, 'سُجلت جدولة FSRS محلية: ' + g, 'small muted'); }, 'ghost'));
      });
    } else line(c, 'لا كتالوج BodyParts3D متاح بعد.', 'small muted');
    var file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.setAttribute('aria-label', 'صورة محلية للمحطة');
    var img = document.createElement('img'); img.alt = 'صورة محلية مخفية الاسم'; img.style.maxWidth = '100%'; img.hidden = true;
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      img.src = URL.createObjectURL(f); img.hidden = false; line(c, 'الصورة محلية في هذه الجلسة فقط ولم تُرفع.', 'small muted');
    });
    c.append(file, img); host.append(c);
  }
  function mountExams(host, data, state, save) {
    var c = card('حالات متدرجة وتكامل داخل الامتحانات', '3 مراحل وrubric ومصادر وحدود استنتاج؛ اختبار متداخل متعدد الموضوعات قابل للاستئناف. لا تشخيص/علاج ولا تنبؤ بدرجة.');
    var firstQ = arr(data.questions)[0];
    var trainer = caseTrainer({ stem: firstQ ? firstQ.text : '', questions: data.questions, citation: firstQ && firstQ.citation });
    if (trainer.valid) {
      line(c, 'حالة تدريبية: ' + trainer.stem);
      trainer.stages.forEach(function (s, i) { line(c, (i + 1) + '. ' + s.title + ' — ' + s.prompt, 'small muted'); });
      line(c, 'Rubric: ' + trainer.rubric.join(' · '), 'small muted'); line(c, trainer.disclaimer, 'small muted');
    } else line(c, 'أضف أسئلة أو مصدرًا لبدء حالة متدرجة موثقة.', 'small muted');
    var out = el('div');
    [15, 30, 60].forEach(function (m) {
      c.append(btn('تكامل ' + m + 'د', function () {
        var exam = interleavedExam({ questions: data.questions, minutes: m, seed: 'fariss', progress: state.interleaved });
        state.interleaved = { answers: exam.answers, current: exam.current, examId: exam.id }; save();
        out.textContent = '';
        line(out, 'أسئلة: ' + exam.questions.length + ' · موضوعات: ' + exam.topics.join('، ') + ' · ' + exam.disclaimer);
        exam.coverage.forEach(function (x) { line(out, x.topic + ': ' + x.selected + '/' + x.available, 'small muted'); });
        exam.questions.slice(0, 20).forEach(function (q, qi) {
          var row = el('div'); line(row, (qi + 1) + '. ' + q.text);
          arr(q.options).forEach(function (opt, oi) {
            row.append(btn(opt, function () {
              exam.answers[q.id] = oi; exam.current = qi;
              state.interleaved = { answers: exam.answers, current: qi, examId: exam.id }; save();
              var rep = examReport(exam); line(out, 'تقدم محفوظ: ' + rep.answered + '/' + rep.total + ' · صحيح حتى الآن ' + rep.correct + ' · أخطاء ' + rep.errors.length, 'small muted');
            }, 'ghost'));
          });
          out.append(row);
        });
      }, 'ghost'));
    });
    c.append(out); host.append(c);
  }
  function mountTrust(host, data, state, save) {
    var records = arr(data.cards).concat(arr(data.questions));
    var c = card('طبقة الثقة وحماية البيانات', 'داخل الإعدادات والتصدير: مدقق أدلة وحالات مراجعة وحماية تخزين صادقة وتذكير تصدير واستيراد نظيف.');
    var out = el('div'); c.append(out);
    function draw(storage) {
      var audit = trustAudit({ records: records, storage: storage, lastExportAt: state.lastExportAt });
      out.textContent = '';
      line(out, 'سجلات: ' + audit.records + ' · موثقة بإحالة: ' + audit.cited + ' · بلا إحالة: ' + audit.uncited +
        ' · مراجعة بشرية: ' + audit.humanReviewed + ' · غير مراجعة: ' + audit.unreviewed);
      line(out, audit.storage.honestLabel + (audit.storage.quota ? ' · استخدام ' + Math.round(audit.storage.usage / 1048576) + '/' + Math.round(audit.storage.quota / 1048576) + 'MB' : ''), 'small muted');
      line(out, audit.exportReminder ? 'تذكير: صدّر نسخة احتياطية الآن.' : 'آخر تصدير حديث نسبيًا؛ واصل النسخ الدوري.', audit.exportReminder ? 'small' : 'small muted');
      line(out, 'استيراد نظيف: ' + audit.cleanImportChecklist.join(' ← '), 'small muted');
    }
    draw({});
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) {
      var p = navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(false);
      p.then(function (persisted) { draw({ persisted: persisted, usage: e.usage, quota: e.quota }); });
    }).catch(function () {});
    c.append(btn('اطلب التخزين الدائم', function () {
      if (!navigator.storage || !navigator.storage.persist) { line(c, 'المتصفح لا يدعم طلب التخزين الدائم.', 'small muted'); return; }
      navigator.storage.persist().then(function (ok) { line(c, ok ? 'وافق المتصفح على التخزين الدائم.' : 'رفض المتصفح أو لم يضمن الديمومة؛ النسخ الاحتياطي ضروري.', 'small muted'); });
    }, 'ghost'), btn('سجّل أنني صدّرت الآن', function () { state.lastExportAt = Date.now(); save(); draw({}); }, 'ghost'));
    host.append(c);
  }
  function mount(kind, host, ctx) {
    if (!host || !document) return Promise.resolve(false);
    host.textContent = '';
    return Promise.all([loadData(), loadState()]).then(function (pair) {
      var data = pair[0], state = pair[1] || {};
      var save = function () { saveState(state); };
      if (kind === 'today') mountToday(host, data, state, save);
      else if (kind === 'brain') mountBrain(host, data, state, save);
      else if (kind === 'labs') mountLabs(host, ctx || {}, state, save);
      else if (kind === 'spotter') mountSpotter(host, data, state, save);
      else if (kind === 'exams') mountExams(host, data, state, save);
      else if (kind === 'trust') mountTrust(host, data, state, save);
      else return false;
      host.dataset.decisive = kind; return true;
    }).catch(function (e) {
      host.append(el('p', 'small muted', 'تعذر تحميل تعميق هذه الوحدة محليًا: ' + (e && e.message || e)));
      return false;
    });
  }

  var api = { VERSION: VERSION, ERROR_CAUSES: ERROR_CAUSES, buildTodaySession: buildTodaySession,
    completeSessionItem: completeSessionItem, recordError: recordError, rankErrors: rankErrors,
    calibration: calibration, undoError: undoError, systemTags: systemTags, buildCurriculumMap: buildCurriculumMap,
    mechanismLab: mechanismLab, checkMechanismOrder: checkMechanismOrder, integrationLab: integrationLab,
    dataLab: dataLab, spotterPlan: spotterPlan, gradeSpotter: gradeSpotter, caseTrainer: caseTrainer,
    interleavedExam: interleavedExam, examReport: examReport, trustAudit: trustAudit,
    loadState: loadState, saveState: saveState, mount: mount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.ApexDecisive = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
