/* APEX 27 v5.185 — decisive deepening (today/error/anatomy/offline/presenter; local-only, cited, approval-aware; history in BUILD-NOTES/git). */
(function (global) {
  'use strict';
  var VERSION = '5.185';
  var STATE_KEY = 'decisive-state-v1';
  function isObj(v) { return v != null && typeof v === 'object' && !Array.isArray(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function str(v) { return v == null ? '' : String(v); }
  function trim(v) { return str(v).trim(); }
  function clamp(n, a, b) { n = Number(n); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : a; }
  // due cards vanished from today/backlog and buried cards resurfaced.
  // Missing due keeps the legacy 0 (due now); junk stays NaN (not due).
  function timeMs(v) {
    if (v == null || v === '') return 0;
    if (v instanceof Date) return v.getTime();
    var n = Number(v);
    return isFinite(n) ? n : Date.parse(String(v));
  }
  function hash(text) { var h = 0x811c9dc5; text = str(text); for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  function citationOf(rec) { return isObj(rec && rec.citation) ? rec.citation : null; }
  function citeLabel(c) { if (!c) return ''; var l = trim(c.label || c.title || c.sourceTitle || c.sourceId); if (l) return l;
    var loc = isObj(c.locator) ? c.locator : c;
    var rng = function (v) { var m = /^(\d+)\s*[-–]\s*(\d+)$/.exec(trim(v)); return m ? m[1] + '–' + m[2] : null; };
    if (rng(loc.page)) return 'صفحة ' + rng(loc.page); if (rng(loc.slide)) return 'شريحة ' + rng(loc.slide); if (/^(?:[0-9]+[a-z]|[a-z][0-9]+|[a-z]+-[0-9]+|[ivxlcdm]+)$/i.test(trim(loc.page))) return 'صفحة ' + trim(loc.page); if (/^(?:[0-9]+[a-z]|[a-z][0-9]+|[a-z]+-[0-9]+|[ivxlcdm]+)$/i.test(trim(loc.slide))) return 'شريحة ' + trim(loc.slide); // v5.185 page A-1 ''
    if (loc.page > 0) return 'صفحة ' + Math.round(loc.page) + (loc.pageEnd > loc.page ? '–' + Math.round(loc.pageEnd) : ''); if (loc.slide > 0) return 'شريحة ' + Math.round(loc.slide) + (loc.slideEnd > loc.slide ? '–' + Math.round(loc.slideEnd) : '');
    if (loc.figure > 0 || /^[0-9]+[a-z]$/i.test(trim(loc.figure))) return 'شكل ' + trim(loc.figure) + (loc.figureEnd > loc.figure ? '–' + Math.round(loc.figureEnd) : ''); if (loc.table > 0 || /^[0-9]+[a-z]$/i.test(trim(loc.table))) return 'جدول ' + trim(loc.table) + (loc.tableEnd > loc.table ? '–' + Math.round(loc.tableEnd) : ''); if (loc.equation > 0 || trim(loc.equation)) return 'معادلة ' + trim(loc.equation);
    if (loc.paragraph > 0) return 'فقرة ' + Math.round(loc.paragraph); if (loc.line > 0) return 'سطر ' + Math.round(loc.line);
    if (loc.footnote > 0) return 'حاشية ' + Math.round(loc.footnote); if (loc.reference > 0) return 'مرجع ' + Math.round(loc.reference); if (loc.day > 0) return 'يوم ' + Math.round(loc.day); if (loc.week > 0) return 'أسبوع ' + Math.round(loc.week); if (loc.volume > 0) return 'مجلد ' + Math.round(loc.volume); if (loc.issue > 0) return 'عدد ' + Math.round(loc.issue);
    if (rng(loc.lesson)) return 'درس ' + rng(loc.lesson); if (rng(loc.unit)) return 'وحدة ' + rng(loc.unit); if (loc.lesson > 0) return 'درس ' + Math.round(loc.lesson); if (loc.question > 0) return 'سؤال ' + Math.round(loc.question); if (loc.unit > 0 || /^[ivxlcdm]+$/i.test(trim(loc.unit))) return 'وحدة ' + trim(loc.unit); if (loc.part > 0 || /^[ivxlcdm]+$/i.test(trim(loc.part))) return 'جزء ' + trim(loc.part); // v5.185 unit IV/part II ''
    if (rng(loc.chapter)) return 'فصل ' + rng(loc.chapter); if (loc.chapter > 0 || /^(?:[ivxlcdm]+|[0-9]+[a-z])$/i.test(trim(loc.chapter))) return 'فصل ' + trim(loc.chapter) + (loc.chapterEnd > loc.chapter ? '–' + trim(loc.chapterEnd) : ''); if (trim(loc.section)) return 'قسم ' + (rng(loc.section) || trim(loc.section)); if (loc.appendix > 0 || trim(loc.appendix)) return 'ملحق ' + trim(loc.appendix);
    if (loc.session > 0) return 'جلسة ' + Math.round(loc.session); if (loc.lecture > 0) return 'محاضرة ' + Math.round(loc.lecture); if (loc.chart > 0) return 'مخطط ' + Math.round(loc.chart); if (loc.graph > 0) return 'رسم بياني ' + Math.round(loc.graph); if (loc.diagram > 0) return 'رسم توضيحي ' + Math.round(loc.diagram); if (loc.answer > 0) return 'إجابة ' + Math.round(loc.answer); if (loc.option > 0) return 'خيار ' + Math.round(loc.option); if (loc.note > 0) return 'ملاحظة ' + Math.round(loc.note); if (loc.book > 0) return 'كتاب ' + Math.round(loc.book); if (loc.author > 0) return 'مؤلف ' + Math.round(loc.author); // v5.184 session/lecture/chart/book ''
    if (loc.edition > 0) return 'طبعة ' + Math.round(loc.edition); if (loc.module > 0 || /^[a-z]$/i.test(trim(loc.module))) return 'وحدة تعليمية ' + trim(loc.module); if (loc.topic > 0) return 'موضوع ' + Math.round(loc.topic); if (loc.verse > 0) return 'آية ' + Math.round(loc.verse); if (loc.step > 0) return 'خطوة ' + Math.round(loc.step); if (loc.phase > 0) return 'طور ' + Math.round(loc.phase); if (loc.stage > 0) return 'مرحلة ' + Math.round(loc.stage); if (loc.level > 0) return 'مستوى ' + Math.round(loc.level); if (loc.grade > 0) return 'صف ' + Math.round(loc.grade); if (loc.term > 0 || loc.semester > 0) return 'فصل دراسي ' + Math.round(loc.term || loc.semester); if (loc.year > 0) return 'عام ' + Math.round(loc.year); if (loc.month > 0) return 'شهر ' + Math.round(loc.month); if (loc.hour > 0) return 'ساعة ' + Math.round(loc.hour); if (loc.image > 0) return 'صورة ' + Math.round(loc.image); if (loc.audio > 0) return 'مقطع صوتي ' + Math.round(loc.audio); if (loc.video > 0) return 'فيديو ' + Math.round(loc.video); if (loc.exercise > 0) return 'تمرين ' + Math.round(loc.exercise); if (loc.activity > 0) return 'نشاط ' + Math.round(loc.activity); if (loc.case > 0) return 'حالة ' + Math.round(loc.case); if (loc.example > 0) return 'مثال ' + Math.round(loc.example); if (loc.definition > 0) return 'تعريف ' + Math.round(loc.definition); // v5.183 edition/module/term/year/image/exercise ''
    if (loc.second != null && loc.second !== '' && isFinite(Number(loc.second)) && Number(loc.second) >= 0) return 'عند ' + formatTimestamp(Number(loc.second));
    if (loc.minute != null && loc.minute !== '' && isFinite(Number(loc.minute)) && Number(loc.minute) >= 0) return 'عند ' + formatTimestamp(Number(loc.minute) * 60);
    var sec = loc.startSec != null ? loc.startSec : (loc.timestamp != null ? loc.timestamp : loc.time);
    if (typeof sec === 'string' && sec.indexOf(':') >= 0) { var ps = parseTimestamp(sec); return ps != null ? 'عند ' + formatTimestamp(ps) : ''; }
    return sec >= 0 && sec != null && sec !== '' ? 'عند ' + formatTimestamp(sec) + (loc.endSec > sec ? '–' + formatTimestamp(loc.endSec) : '') : ''; }
  /* Clickable citations (v5.162): resolve a citation to a safe in-app rout… (history: BUILD-NOTES/git) */
  function citationTarget(c) {
    if (!isObj(c)) return null;
    var label = citeLabel(c);
    var route = trim(c.route);
    if (route) {
      route = route.replace(/^#\//, '').replace(/^\//, '');
      if (/^[a-z][a-z0-9/_-]*(\?[a-z0-9=&_%-]*)?$/i.test(route) && route.indexOf('..') < 0)
        return { route: route, label: label, page: null };
      return null;
    }
    var loc = isObj(c.locator) ? c.locator : {};
    var page = c.page != null ? c.page : (loc.page != null ? loc.page : (loc.slide != null ? loc.slide : null));
    page = page == null ? null : Math.round(Number(page));
    if (page != null && (!Number.isFinite(page) || page < 1 || page > 100000)) page = null;
    var docId = trim(c.docId || c.documentId || c.sourceDocId ||
      (isObj(c.openTarget) ? c.openTarget.sourceId : '') ||
      (page != null ? c.sourceId : ''));
    if (!docId || /[\s/\\?#]/.test(docId)) return null;
    return { route: 'library/doc/' + encodeURIComponent(docId) + (page ? '?page=' + page : ''),
      label: label, docId: docId, page: page };
  }
  function plain(html) { return trim(str(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')); }

  /* 1) Today session inside Study Hub/Plan: due FSRS + weakness retest + new. */
  function buildTodaySession(input) {
    input = isObj(input) ? input : {};
    var minutes = [15, 30, 60].indexOf(Number(input.minutes)) >= 0 ? Number(input.minutes) : 30;
    var now = Number(input.now) || Date.now();
    var cards = arr(input.cards).filter(isObj);
    var buried = function (c) { return c.buriedUntil && timeMs(c.buriedUntil) > now; };
    var due = cards.filter(function (c) { return !c.suspended && !buried(c) && c.state !== 'new' && timeMs(c.due) <= now; })
      .sort(function (a, b) { return timeMs(a.due) - timeMs(b.due); });
    var fresh = cards.filter(function (c) { return !c.suspended && !buried(c) && c.state === 'new'; });
    var examWeak = arr(input.examWeak).filter(isObj);
    var weak = arr(input.weakTopics).filter(function (t) { return t && t.learningLoop && t.learningLoop.retest; });
    // identity (first wins) before budget slicing.
    var dedupeBy = function (list, keyOf) {
      var seen = new Set();
      return list.filter(function (x) { var k = keyOf(x); if (seen.has(k)) return false; seen.add(k); return true; });
    };
    due = dedupeBy(due, function (c) { return typeof c.id + ':' + String(c.id); });
    fresh = dedupeBy(fresh, function (c) { return typeof c.id + ':' + String(c.id); });
    examWeak = dedupeBy(examWeak, function (w) { return typeof w.qid + ':' + String(w.qid); });
    weak = dedupeBy(weak, function (t) { return String(t.learningLoop.learningId); });
    var budget = { due: Math.round(minutes * 0.55), retest: Math.round(minutes * 0.3), fresh: 0 };
    budget.fresh = Math.max(0, minutes - budget.due - budget.retest);
    var items = [];
    due.slice(0, Math.max(1, Math.floor(budget.due / 1.5))).forEach(function (c) {
      items.push({ id: 'due:' + c.id, kind: 'fsrs-due', refId: c.id, title: plain(c.fields && c.fields.front) || c.id, minutes: 1.5, citation: citationOf(c), route: 'flashcards/review/all' });
    });
    examWeak.slice(0, Math.max(1, Math.floor(budget.retest / 3))).forEach(function (w) {
      items.push({ id: 'exam-retest:' + w.qid, kind: 'exam-retest', refId: w.qid, title: 'إعادة اختبار: ' + plain(w.title || (w.question && w.question.text) || w.qid),
        minutes: 3, route: 'exams', offline: true, misses: Number(w.misses || 1), provenWeak: !!w.provenWeak,
        question: w.question || null, citation: citationOf(w.question || w) });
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
    var counts = { due: 0, examRetest: 0, weaknessRetest: 0, fresh: 0 };
    items.forEach(function (x) { if (x.kind === 'fsrs-due') counts.due++; else if (x.kind === 'exam-retest') counts.examRetest++;
      else if (x.kind === 'weakness-retest') counts.weaknessRetest++; else if (x.kind === 'new') counts.fresh++; });
    return { id: 'today-' + new Date(now).toISOString().slice(0, 10) + '-' + minutes, minutes: minutes, budget: budget,
      items: items, counts: counts, completed: items.filter(function (x) { return x.done; }).length,
      total: items.length, safeFinish: true, localOnly: true, offline: true, oneButton: true,
      emptyReason: items.length ? '' : 'لا بطاقات مستحقة ولا أخطاء امتحانات لإعادة اختبارها بعد؛ أضف مصدرًا أو بطاقات من المكتبة.' };
  }
  function completeSessionItem(session, itemId, progress) {
    var next = isObj(progress) ? JSON.parse(JSON.stringify(progress)) : {};
    next.done = isObj(next.done) ? next.done : {};
    Object.defineProperty(next.done, itemId, { value: true, enumerable: true, writable: true, configurable: true });
    next.updatedAt = Date.now();
    next.sessionId = session && session.id; return next;
  }

  /* Exam weakness from local attempts only (offline): answered-wrong
   * questions ranked by misses; provenWeak needs >=2 misses, a single
   * miss is labelled honestly as one miss, never as proven weakness. */
  function examWeakness(attempts, questions, opts) {
    opts = isObj(opts) ? opts : {};
    // so row.misses++ polluted every object in the app (misses:NaN).
    var qById = Object.create(null); arr(questions).filter(isObj).forEach(function (q) { qById[q.id] = q; });
    var byQ = Object.create(null);
    // order became arbitrary); parse via timeMs like every other stamp.
    arr(attempts).filter(isObj).slice().sort(function (a, b) { return (isFinite(timeMs(a.ts)) ? timeMs(a.ts) : 0) - (isFinite(timeMs(b.ts)) ? timeMs(b.ts) : 0); })
      .forEach(function (at) {
        var snap = Object.create(null); arr(at.snapshot).filter(isObj).forEach(function (q) { snap[q.id] = q; });
        arr(at.detail).filter(isObj).forEach(function (d) {
          if (d.correct !== false || d.answer == null || d.answer === '' || typeof d.answer === 'boolean') return;
          var qid = trim(d.qid); if (!qid) return;
          var row = byQ[qid] || (byQ[qid] = { qid: qid, misses: 0, lastTs: 0, examTitle: '', subjectId: at.subjectId || null, snapshotQ: null });
          row.misses++; row.lastTs = Math.max(row.lastTs, isFinite(timeMs(at.ts)) ? timeMs(at.ts) : 0);
          row.examTitle = trim(at.title) || row.examTitle;
          if (snap[qid]) row.snapshotQ = snap[qid];
        });
      });
    var items = Object.keys(byQ).map(function (qid) {
      var r = byQ[qid], q = qById[qid] || r.snapshotQ;
      if (!q || !trim(q.text)) return null;
      return { id: 'exam:' + qid, qid: qid, misses: r.misses, provenWeak: r.misses >= 2, lastTs: r.lastTs,
        examTitle: r.examTitle, title: trim(q.text).slice(0, 240),
        question: { id: q.id, text: q.text, type: q.type || 'mcq', options: arr(q.options), correct: q.correct,
          answers: arr(q.answers), explanation: trim(q.explanation), citation: citationOf(q),
          docId: q.docId || q.sourceDocId || null, page: q.page == null ? null : q.page,
          subjectId: q.subjectId || r.subjectId || null } };
    }).filter(Boolean).sort(function (a, b) {
      return (b.provenWeak - a.provenWeak) || b.misses - a.misses || b.lastTs - a.lastTs;
    });
    // weakness list the caller explicitly capped away.
    if ((typeof opts.limit === 'number' || (typeof opts.limit === 'string' && opts.limit.trim() !== '')) && isFinite(Number(opts.limit))) items = items.slice(0, Math.max(0, Number(opts.limit)));
    return { items: items, total: items.length, provenCount: items.filter(function (x) { return x.provenWeak; }).length,
      offline: true, localOnly: true };
  }
  function todaySessionPlan(data, state, opts) {
    data = isObj(data) ? data : {}; state = isObj(state) ? state : {}; opts = isObj(opts) ? opts : {};
    var weak = examWeakness(data.attempts, data.questions);
    return buildTodaySession({ minutes: opts.minutes, now: opts.now, cards: data.cards,
      examWeak: weak.items, weakTopics: opts.weakTopics || [], progress: state.todayProgress });
  }

  /* 2) Error notebook inside Exams/Analytics: cause + confidence calibration. */
  /* One-tap causes (v5.157): معرفة / فهم / تسرع / تفسير. Legacy codes from
   * earlier cycles map onto them so old notebook entries stay readable. */
  var ERROR_CAUSES = ['knowledge', 'understanding', 'rush', 'interpretation'];
  var ERROR_CAUSE_AR = { knowledge: 'معرفة', understanding: 'فهم', rush: 'تسرع', interpretation: 'تفسير' };
  var LEGACY_CAUSES = { 'knowledge-gap': 'knowledge', reasoning: 'understanding', time: 'rush',
    'recall-slip': 'rush', misread: 'interpretation', 'source-unclear': 'interpretation',
    // 'سوء فهم', 'قراءة خاطئة') all fell through to 'knowledge', so the
    // error notebook blamed knowledge for careless/misread errors.
    'إهمال': 'rush', 'اهمال': 'rush', 'استعجال': 'rush', 'تسرع': 'rush', careless: 'rush', silly: 'rush',
    'سوء فهم': 'understanding', 'عدم فهم': 'understanding', concept: 'understanding',
    'قراءة خاطئة': 'interpretation', 'سوء قراءة': 'interpretation', misreading: 'interpretation',
    'نسيان': 'knowledge', forget: 'knowledge', 'تخمين': 'knowledge', 'ضيق وقت': 'rush', 'نفاد الوقت': 'rush',
    'نسيت': 'knowledge', 'ما عرفت': 'knowledge', 'قرأت غلط': 'interpretation', 'قرات غلط': 'interpretation',
    'غلط حساب': 'rush', 'حساب': 'rush', 'خلطت': 'understanding', 'خلطت بين': 'understanding', 'ما فهمت': 'understanding',
    'بسرعة': 'rush', 'جاوبت بسرعة': 'rush', 'استعجلت': 'rush', 'ترددت': 'rush', 'غيرت إجابتي': 'rush',
    'مشكلة ترجمة': 'interpretation', 'ترجمة': 'interpretation', 'ما فهمت السؤال': 'interpretation',
    'حفظ بدون فهم': 'understanding', 'ما قريت': 'knowledge', 'ما قريت الدرس': 'knowledge',
    'تشتت': 'rush', 'ما ركزت': 'rush', 'حساب غلط': 'rush', 'خطأ حسابي': 'rush', 'تحويل وحدات': 'rush',
    'ضغط الوقت': 'rush', 'توتر': 'rush', 'قلق': 'rush', 'تشابه': 'understanding', 'أسماء متشابهة': 'understanding',
    'معلومة ناقصة': 'knowledge', 'قلة مذاكرة': 'knowledge', 'ما ذاكرت': 'knowledge',
    'mixed up': 'understanding', 'did not read': 'interpretation', 'ما شفت السؤال': 'interpretation', 'قراءة سريعة': 'rush', 'not studied': 'knowledge', forgot: 'knowledge',
    'فهمت غلط': 'understanding', confused: 'understanding', misunderstood: 'understanding', 'سرعة': 'rush', 'عجلة': 'rush', 'عدم تركيز': 'rush',
    'time pressure': 'rush', 'ran out of time': 'rush', 'خلص الوقت': 'rush', 'انتهى الوقت': 'rush', slip: 'rush', 'زلة': 'rush', misclick: 'rush', 'ضغطت غلط': 'rush', tired: 'rush', 'تعبان': 'rush', distracted: 'rush', calculation: 'rush', 'arithmetic error': 'rush',
    'confused terms': 'understanding', 'خلطت بين المصطلحات': 'understanding', 'similar options': 'understanding', 'خيارات متشابهة': 'understanding', translation: 'interpretation', language: 'interpretation', 'لغة': 'interpretation', 'مشكلة لغة': 'interpretation', 'did not study': 'knowledge', 'never learned': 'knowledge', 'ما درستها': 'knowledge',
    panic: 'rush', 'هلعت': 'rush', anxious: 'rush', 'توترت': 'rush', overthinking: 'rush', overthought: 'rush', 'فكرت زيادة': 'rush', 'second guessed': 'rush', 'second-guessed myself': 'rush', 'changed my answer': 'rush',
    'misread the question': 'interpretation', 'قرأت السؤال خطأ': 'interpretation', 'language barrier': 'interpretation', 'language issue': 'interpretation', 'حاجز اللغة': 'interpretation', 'trick question': 'interpretation', 'سؤال خادع': 'interpretation', negation: 'interpretation', 'نفي في السؤال': 'interpretation', 'except question': 'interpretation', 'سؤال الاستثناء': 'interpretation', 'careless mistake': 'rush', 'silly mistake': 'rush', 'calculation error': 'rush', 'time management': 'rush', 'سهو': 'rush', 'نفد الوقت': 'rush', 'لم أقرأ الخيارات': 'interpretation', 'did not read options': 'interpretation', 'خلط بين المفاهيم': 'understanding', 'conceptual error': 'understanding', 'misunderstood concept': 'understanding', 'language difficulty': 'interpretation', 'صعوبة اللغة': 'interpretation', 'misread stem': 'interpretation', 'misread options': 'interpretation', 'did not read stem': 'interpretation', 'read too fast': 'rush', rushed: 'rush', 'in a hurry': 'rush', 'silly error': 'rush', 'careless error': 'rush', 'math error': 'rush', 'calculation mistake': 'rush', 'english difficulty': 'interpretation', 'صعوبة الإنجليزية': 'interpretation', 'تسرعت': 'rush', 'قرأت بسرعة': 'rush', 'confused two concepts': 'understanding', distractor: 'interpretation', 'tricky wording': 'interpretation', 'negation missed': 'interpretation', 'except missed': 'interpretation', 'unit error': 'rush', 'decimal error': 'rush', miscalculation: 'rush', 'conversion error': 'rush', 'حساب خاطئ': 'rush' }; // v5.185 unit/decimal-error blamed knowledge misread-stem/rushed/تسرعت blamed knowledge
  function normalizeCause(c) {
    c = trim(c);
    if (ERROR_CAUSES.indexOf(c) >= 0) return c;
    // members as the "cause" and causeAr vanished from the record.
    if (Object.prototype.hasOwnProperty.call(LEGACY_CAUSES, c)) return LEGACY_CAUSES[c];
    for (var k in ERROR_CAUSE_AR) if (ERROR_CAUSE_AR[k] === c) return k;
    return 'knowledge';
  }
  var CONFIDENCE_GRADES = { low: { ar: 'منخفضة', value: 30 }, mid: { ar: 'متوسطة', value: 60 }, high: { ar: 'عالية', value: 90 } };
  function normalizeConfidence(input) {
    input = isObj(input) ? input : {};
    var g = trim(input.confidenceGrade || input.grade || (typeof input.confidence === 'string' ? input.confidence : ''));
    var g2 = g.replace(/\s*(جدًا|جدا|خالص)$/, '');
    var ga = { 'عالي': 'high', 'منخفض': 'low', 'متوسط': 'mid', 'متأكد': 'high', 'متاكد': 'high', 'أكيد': 'high', 'اكيد': 'high',
      'واثق': 'high', 'شاكك': 'low', 'شك': 'low', 'تخمين': 'low', 'متردد': 'low', 'نص نص': 'mid',
      'مش متأكد': 'low', 'مو متأكد': 'low', 'مش واثق': 'low', 'غير متأكد': 'low',
      'عالية': 'high', 'منخفضة': 'low', 'متوسطة': 'mid', 'ثقة عالية': 'high', 'ثقة منخفضة': 'low', high: 'high', low: 'low', medium: 'mid', sure: 'high', certain: 'high', unsure: 'low', uncertain: 'low', hesitant: 'low', confident: 'high', doubtful: 'low', 'very sure': 'high', 'almost sure': 'mid', 'not sure': 'low', 'high confidence': 'high', 'low confidence': 'low', 'ما متأكد': 'low', 'شبه متأكد': 'mid', 'ثقة متوسطة': 'mid',
      'متأكد تماما': 'high', 'متأكد تمامًا': 'high', definitely: 'high', 'full confidence': 'high', 'ثقة كاملة': 'high', maybe: 'mid', 'ربما': 'mid', 'أظن': 'mid', 'اظن': 'mid', probably: 'mid', likely: 'mid', 'quite sure': 'mid', 'fairly confident': 'mid', 'somewhat sure': 'mid', 'نص ونص': 'mid', 'not confident': 'low', 'no confidence': 'low', 'بدون ثقة': 'low', 'خمنت': 'low', 'خمّنت': 'low', guessing: 'low', 'pure guess': 'low', unlikely: 'low', 'very confident': 'high', 'absolutely sure': 'high', 'واثق تماما': 'high', 'واثق تمامًا': 'high', 'not at all confident': 'low', 'zero confidence': 'low', 'صفر ثقة': 'low', 'no idea': 'low', 'لا أعرف': 'low', 'لا اعرف': 'low', 'fairly sure': 'mid', 'kind of sure': 'mid', 'pretty confident': 'mid', 'completely sure': 'high', '100% sure': 'high', 'غير واثق': 'low', 'not confident at all': 'low', 'very unsure': 'low', 'شك كبير': 'low', 'quite confident': 'high', 'extremely confident': 'high', 'totally sure': 'high', 'absolutely confident': 'high', '100 percent sure': 'high', 'very uncertain': 'low', 'no confidence at all': 'low', 'zero percent': 'low', 'لا أعرف إطلاقا': 'low', 'لا اعرف اطلاقا': 'low', 'extremely sure': 'high', 'totally confident': 'high', 'completely confident': 'high', 'absolutely certain': 'high', '100% confident': 'high', 'no clue': 'low', 'لا أدري': 'low', 'لا ادري': 'low', 'very doubtful': 'low' }[g2]; // v5.185 extremely-sure/no-clue mid extremely-confident/very-uncertain mid
    if (ga) return { value: CONFIDENCE_GRADES[ga].value, grade: ga };

    for (var k in CONFIDENCE_GRADES) if (k === g.toLowerCase() || CONFIDENCE_GRADES[k].ar === g)
      return { value: CONFIDENCE_GRADES[k].value, grade: k };
    // only a number or numeric (digit-folded) string counts, else mid.
    var cv = input.confidence;
    if (typeof cv === 'string') cv = cv.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
    var frac = typeof cv === 'string' && /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(cv.trim());
    var rawConf = frac && +frac[2] > 0 ? frac[1] / frac[2] * 100
      : typeof cv === 'number' ? (cv > 0 && cv <= 1 ? cv * 100 : cv)
      : typeof cv === 'string' && cv.trim() ? (function (n) { return n > 0 && n <= 1 && !/%|\u066A/.test(cv) ? n * 100 : n; })(Number(cv.trim().replace(/[%\u066A]$/, '')
          .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
          .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })))
      : NaN;
    var value = clamp(Number.isFinite(rawConf) ? rawConf : 60, 0, 100);
    return { value: value, grade: value >= 80 ? 'high' : value >= 50 ? 'mid' : 'low' };
  }
  function errorPriority(correct, confidence) {
    return !correct && confidence >= 80 ? 'high-confidence-error' : !correct ? 'error' : 'correct';
  }
  function recordError(input) {
    input = isObj(input) ? input : {};
    var cause = normalizeCause(input.cause);
    var conf = normalizeConfidence(input);
    // questions with no refId in the same ms collided and one error record
    // overwrote the other. Title/questionId now part of the identity.
    return { id: 'err-' + hash([input.refId, input.questionId || '', trim(input.title), input.at || '', cause, conf.value].join('|')), refId: trim(input.refId),
      questionId: trim(input.questionId || input.refId), topicId: trim(input.topicId),
      title: trim(input.title).slice(0, 240), cause: cause, causeAr: ERROR_CAUSE_AR[cause],
      confidence: conf.value, confidenceGrade: conf.grade,
      // old error look brand new in ranking/calibration.
      correct: !!input.correct, at: input.at != null && input.at !== '' && isFinite(timeMs(input.at)) ? timeMs(input.at) : Date.now(), citation: citationOf(input),
      docId: input.docId || null, page: input.page == null ? null : input.page,
      examTitle: trim(input.examTitle), cardId: input.cardId || null,
      priority: errorPriority(!!input.correct, conf.value),
      reviewState: 'unreviewed', medicalApproved: false };
  }
  /* One-tap classify: tap cause, tap confidence grade -> updated copy. */
  function classifyError(errors, id, cause, grade) {
    return arr(errors).map(function (e) {
      if (!isObj(e) || e.id !== id) return e;
      var c = normalizeCause(cause), conf = normalizeConfidence({ confidenceGrade: grade, confidence: e.confidence });
      var next = Object.assign({}, e, { cause: c, causeAr: ERROR_CAUSE_AR[c], confidence: conf.value,
        confidenceGrade: conf.grade, classifiedAt: Date.now() });
      next.priority = errorPriority(!!next.correct, conf.value);
      return next;
    });
  }
  function escHtml(t) {
    return str(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function correctAnswerText(q) {
    q = isObj(q) ? q : {};
    // opposite answer in the error notebook; correct:true picked option 1.
    var ci = typeof q.correct === 'number' && Number.isInteger(q.correct) ? q.correct
      : (typeof q.correct === 'string' && /^-?\d+$/.test(q.correct.trim()) ? Number(q.correct)
      : (typeof q.correct === 'string' && /^[a-hA-H]$/.test(q.correct.trim()) ? q.correct.trim().toLowerCase().charCodeAt(0) - 97
      : (typeof q.correct === 'string' && 'أبجدهوزح'.indexOf(q.correct.trim().replace('هـ', 'ه')) >= 0 && q.correct.trim().length <= 2
        ? 'أبجدهوزح'.indexOf(q.correct.trim().replace('هـ', 'ه')) : null)));
    if ((q.type === 'mcq' || arr(q.options).length) && ci != null && arr(q.options)[ci] != null)
      return trim(q.options[ci]);
    if (q.type === 'tf') {
      var tfs = trim(q.correct).toLowerCase();
      var tv = typeof q.correct === 'boolean' ? q.correct
        : (['true', 't', 'yes', 'صح', 'صحيح', 'صواب', 'نعم'].indexOf(tfs) >= 0 ? true
        : (['false', 'f', 'no', 'خطأ', 'خطا', 'خاطئ', 'لا'].indexOf(tfs) >= 0 ? false : null));
      return tv == null ? '' : (tv ? 'صح' : 'خطأ');
    }
    if (arr(q.answers).length) return q.answers.map(trim).filter(Boolean).join(' / ');
    return trim(q.answer);
  }
  /* Convert a notebook error into a referenced FSRS card record (same shap… (history: BUILD-NOTES/git) */
  function errorToCard(error, question, opts) {
    error = isObj(error) ? error : {}; question = isObj(question) ? question : {}; opts = isObj(opts) ? opts : {};
    var now = Number(opts.now) || Date.now();
    var cause = normalizeCause(error.cause);
    var conf = normalizeConfidence(error);
    var cit = citationOf(question) || citationOf(error);
    var refParts = ['دفتر الأخطاء', 'سبب: ' + ERROR_CAUSE_AR[cause],
      'ثقة: ' + CONFIDENCE_GRADES[conf.grade].ar + ' (' + conf.value + '%)'];
    if (trim(error.examTitle)) refParts.push('امتحان: ' + trim(error.examTitle));
    if (citeLabel(cit)) refParts.push('مرجع: ' + citeLabel(cit));
    else if (question.docId || error.docId) refParts.push('مصدر: ' + (question.docId || error.docId) +
      ((question.page != null ? question.page : error.page) != null ? ' · صفحة ' + (question.page != null ? question.page : error.page) : ''));
    var back = correctAnswerText(question);
    if (trim(question.explanation)) back += (back ? '\n' : '') + trim(question.explanation);
    // error card was deduped away. Fall back to question/title text.
    var key = hash(error.id || error.refId || question.id ||
      (plain(question.text) + '|' + trim(error.title) + '|' + back));
    return { deckId: opts.deckId || null, noteId: 'note-err-' + key, guid: 'err' + key, ord: 0, type: 'basic',
      fields: { front: escHtml(plain(question.text) || error.title || ''), back: escHtml(back),
        extra: escHtml(refParts.join(' · ')) },
      tags: ['error-notebook', 'cause-' + cause], docId: question.docId || error.docId || null,
      page: question.page != null ? question.page : (error.page == null ? null : error.page),
      questionId: question.id || error.questionId || error.refId || null, errorId: error.id || null,
      sourceKind: 'exam-error', citation: cit, dedupeKey: 'error-card:' + (error.id || key),
      state: 'new', step: 0, due: now, interval: 0, ease: 2500, reps: 0, lapses: 0,
      reviewState: 'unreviewed', medicalApproved: false };
  }
  function rankErrors(errors) {
    return arr(errors).filter(isObj).slice().sort(function (a, b) {
      var pa = a.priority === 'high-confidence-error' ? 0 : a.correct ? 2 : 1;
      var pb = b.priority === 'high-confidence-error' ? 0 : b.correct ? 2 : 1;
      // order to sort implementation details.
      var conf = function (e) { var c = Number(e.confidence); return isFinite(c) ? c : 0; };
      var at = function (e) { var t = timeMs(e.at); return isFinite(t) ? t : 0; };
      return pa - pb || conf(b) - conf(a) || at(b) - at(a);
    });
  }
  function calibration(errors) {
    var rows = arr(errors).filter(isObj);
    // stays unbucketed (no invented evidence).
    var confOf = function (e) {
      var v = e.confidence;
      if (typeof v !== 'number' && !(typeof v === 'string' && v.trim() !== '')) return null;
      var c = Number(v); return isFinite(c) ? clamp(c, 0, 100) : null;
    };
    var buckets = [[0, 49], [50, 69], [70, 84], [85, 100]].map(function (r) {
      var inB = rows.filter(function (e) { var c = confOf(e); return c != null && c >= r[0] && c <= r[1]; });
      return { range: r[0] + '–' + r[1], n: inB.length,
        accuracy: inB.length ? Math.round(100 * inB.filter(function (e) { return e.correct; }).length / inB.length) : null };
    });
    // with confidence 'banana' claimed an estimate with every bucket empty.
    var evidenced = buckets.reduce(function (s, b) { return s + b.n; }, 0);
    return { n: evidenced, buckets: buckets,
      // stored priority previously counted as zero high-confidence errors.
      highConfidenceErrors: rows.filter(function (e) {
        var c = confOf(e);
        return e.priority === 'high-confidence-error' || (!e.correct && c != null && c >= 80);
      }).length,
      verdict: evidenced < 10 ? 'أدلة غير كافية للمعايرة' : 'معايرة تقديرية من محاولاتك المحلية فقط' };
  }
  function undoError(errors, id) { return arr(errors).filter(function (e) { return e.id !== id; }); }

  /* 3) Curriculum/system map inside Library/Knowledge Map. */
  // nothing; match Arabic-folded text with plural stems.
  var SYSTEM_TAGS = [
    ['cardiovascular', /قلب|اوعيه|شريان|شرايين|وريد|اورده|cardio|heart|arter|vein/i],
    ['respiratory', /ريه|ريتين|ريات|تنفس|قصبه|lung|respir|bronch/i],
    ['nervous', /عصب|اعصاب|دماغ|نخاع|neuro|nerve|brain/i],
    ['musculoskeletal', /عضل|عظم|عظام|مفصل|مفاصل|muscle|bone|joint|msk/i],
    ['digestive', /هضم|كبد|امعاء|معده|digest|liver|gut|gastr/i],
    ['renal', /كلي|بولي|renal|kidney|nephr/i],
    ['endocrine', /هرمون|غده|غدد|endocrine|hormone|gland/i],
    ['immune', /مناع|التهاب|immune|inflamm/i]
  ];
  function systemTags(text) {
    var folded = str(text).replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
    return SYSTEM_TAGS.filter(function (x) { return x[1].test(folded); }).map(function (x) { return x[0]; });
  }
  function buildCurriculumMap(input) {
    input = isObj(input) ? input : {};
    // (500 topics x 20k cards ≈ 450ms, citationOf per pair). Index once
    // by the exact match keys and merge buckets in original order; the
    // related sets and their order are unchanged.
    var subjects = new Map();
    arr(input.subjects).filter(isObj).forEach(function (s) { subjects.set(s.id, s.name); });
    var indexBy = function (list, keyOf) {
      var m = new Map();
      list.forEach(function (x, i) {
        var k = keyOf(x);
        if (k === undefined && keyOf.length > 1) return;
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(i);
      });
      return m;
    };
    var cards = arr(input.cards), questions = arr(input.questions);
    var proposals = arr(input.proposals).map(function (p) { return isObj(p && p.value) ? p.value : p; });
    var cardByTopic = indexBy(cards, function (c) { return c && c.topicId; });
    var cardByDoc = indexBy(cards, function (c) { return c && c.docId; });
    var cardByCite = indexBy(cards, function (c) { var cit = citationOf(c); return cit ? cit.sourceId : undefined; });
    var qByTopic = indexBy(questions, function (q) { return q && q.topicId; });
    var qBySubject = indexBy(questions, function (q) { return q && q.subjectId; });
    var qByDoc = indexBy(questions, function (q) { return q && q.sourceDocId; });
    var anatomyByDoc = indexBy(proposals, function (p) {
      return p && p.kind === 'anatomy' && p.citation ? p.citation.sourceId : undefined;
    });
    // Buckets are index-sorted; merge them in order, deduped, stopping at
    // `limit` (concepts only ever expose the first 50 ids, so a giant
    // undefined-subject bucket must not be materialised per topic).
    var pick = function (list, buckets, limit) {
      var bs = buckets.filter(function (b) { return b && b.length; });
      var pos = bs.map(function () { return 0; }), out = [], last = -1;
      while (out.length < limit) {
        var best = Infinity, bi = -1;
        for (var j = 0; j < bs.length; j++) {
          if (pos[j] < bs[j].length && bs[j][pos[j]] < best) { best = bs[j][pos[j]]; bi = j; }
        }
        if (bi < 0) break;
        pos[bi]++;
        if (best !== last) { out.push(list[best]); last = best; }
      }
      return out;
    };
    var concepts = arr(input.topics).filter(isObj).slice(0, 500).map(function (t) {
      var relatedCards = pick(cards, [cardByTopic.get(t.id),
        t.docId ? cardByDoc.get(t.docId) : null, t.docId ? cardByCite.get(t.docId) : null], 50);
      var relatedQs = pick(questions, [qByTopic.get(t.id), qBySubject.get(t.subjectId),
        t.docId ? qByDoc.get(t.docId) : null], 50);
      var anatomy = (t.docId ? pick(proposals, [anatomyByDoc.get(t.docId)], Infinity) : [])
        .map(function (p) { return p.payload && p.payload.structureId; }).filter(Boolean);
      return { id: t.id, name: t.name, subject: subjects.get(t.subjectId) || t.subjectName || '', systems: systemTags([t.name, subjects.get(t.subjectId)].join(' ')),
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
    return { correct: expected.length > 0 && expected.length === got.length && expected.every(function (id, i) { return id === got[i]; }),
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
    // lab value typed in Arabic read as "insufficient data".
    var text = trim(input.text).replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/\u066B/g, '.').replace(/\u066C/g, '');
    // values (they flipped/invented trends); a small fraction is one value.
    var scan = text.replace(/\b\d{4}-\d{1,2}-\d{1,2}\b/g, ' ')
      .replace(/\b\d{1,2}-\d{1,2}-\d{4}\b/g, ' ')
      .replace(/\b\d{1,2}\/(?:\d{1,2}\/)?\d{4}\b/g, ' ')
      .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
      .replace(/\bp\s*[<>=≤≥]\s*\d+(?:\.\d+)?/gi, ' ')
      .replace(/±\s*\d+(?:\.\d+)?/g, ' ')
      .replace(/\b\d{2,3}\s*\/\s*\d{2,3}\b/g, ' ')
      .replace(/\b(\d+)\s*\/\s*(\d+)\b/g, function (m, a, b) {
        return Number(b) > 0 && Number(a) < 100 && Number(b) < 100 ? String(Number(a) / Number(b)) : ' ';
      })
      .replace(/(\d),(?=\d{3}\b)/g, '$1')
      .replace(/(\d)[-\u2013\u2014]\s*(?=\d)/g, '$1 ')
      .replace(/(\d)\s+[-\u2013\u2014]\s+(?=\d)/g, '$1 '); // but '-5 -2' keeps its negatives
    var nums = (scan.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g) || []).map(Number).filter(Number.isFinite).slice(0, 100);
    var unit = (text.match(/\b(mmHg|mg\/dL|mmol\/L|g\/dL|bpm|ml|mL|L|kg|cm|mm)\b/) || [])[1]
      || (/%|٪/.test(text) ? '%' : '') || trim(input.unit);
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
    // at catalog position 51+ never surfaced; sort first, then cap.
    var items = arr(catalog).filter(isObj).map(function (x) {
      var s = isObj(state) && Object.prototype.hasOwnProperty.call(state, x.id) && isObj(state[x.id]) ? state[x.id] : {};
      return { id: x.id, labelAr: x.labelAr, labelEn: x.labelEn, source: 'BodyParts3D', attribution: 'BodyParts3D © DBCLS · CC BY 4.0',
        // rendered as NaN; normalise to finite non-negative (due: ISO ok).
        nameHiddenUntilReveal: true, due: isFinite(timeMs(s.due)) ? timeMs(s.due) : 0,
        intervalDays: Math.max(0, Number(s.intervalDays) || 0), reps: Math.max(0, Number(s.reps) || 0) };
    }).sort(function (a, b) { return a.due - b.due; }).slice(0, 50);
    return { items: items, timerSec: 60, aiAnatomyAllowed: false, uploadAllowed: false };
  }
  function gradeSpotter(state, id, grade, now) {
    var next = isObj(state) ? JSON.parse(JSON.stringify(state)) : {};
    // advanced the interval; refuse to move state on junk input.
    if (['again', 'hard', 'good', 'easy'].indexOf(grade) < 0) return next;
    var own = Object.prototype.hasOwnProperty.call(next, id);
    var cur = own && isObj(next[id]) ? next[id] : { intervalDays: 0, reps: 0 };
    var mult = grade === 'again' ? 0 : grade === 'hard' ? 1.2 : grade === 'easy' ? 2.5 : 1.8;
    // NaN due and NaN reps — the spotter item vanished from due sorting.
    var prevInterval = Number(cur.intervalDays);
    cur.intervalDays = grade === 'again' ? 0
      : Math.max(1, Math.round((isFinite(prevInterval) && prevInterval > 0 ? prevInterval : 1) * mult));
    cur.due = (now != null && now !== '' && isFinite(timeMs(now)) ? timeMs(now) : Date.now()) + cur.intervalDays * 86400000;
    var prevReps = Number(cur.reps);
    cur.reps = (isFinite(prevReps) && prevReps > 0 ? Math.floor(prevReps) : 0) + 1; cur.lastGrade = grade;
    // (spotter progress silently lost); define it as plain data.
    Object.defineProperty(next, id, { value: cur, enumerable: true, writable: true, configurable: true });
    return next;
  }

  /* BodyParts3D tap card: name + ar/en explanation built ONLY from the
   * structured names.json fields (type / part-of chain / system / class).
   * No invented function claims; shown after tap only (labels stay off). */
  var ANATOMY_SYSTEMS = { skeleton: ['الهيكل العظمي', 'skeletal'], muscles: ['العضلي', 'muscular'],
    cardio: ['القلبي الوعائي', 'cardiovascular'], nervous: ['العصبي', 'nervous'],
    digestive: ['الهضمي', 'digestive'], respiratory: ['التنفسي', 'respiratory'],
    urinary: ['البولي', 'urinary'], endocrine: ['الصماء', 'endocrine'],
    joints: ['المفاصل', 'joints'], lymphatic: ['اللمفي', 'lymphatic'] };
  function anatomyTouchCard(part) {
    part = isObj(part) ? part : {};
    var nameAr = trim(part.ar || part.labelAr), nameEn = trim(part.en || part.labelEn);
    var parent = isObj(part.parent) ? part.parent : (arr(part.chain)[0] || null);
    // explained the part as being in the "undefined system".
    var sysKey = trim(part.system || part.cat || part.layer);
    var sys = Object.prototype.hasOwnProperty.call(ANATOMY_SYSTEMS, sysKey) ? ANATOMY_SYSTEMS[sysKey] : null;
    var cls = arr(part.classes).filter(isObj)[0] || null;
    var ar = [], en = [];
    if (nameAr) ar.push(nameAr + (nameEn ? ' (' + nameEn + ')' : ''));
    if (trim(part.type)) ar.push('نوعه: ' + trim(part.type));
    if (parent && trim(parent.ar)) ar.push('جزء من ' + trim(parent.ar));
    if (sys) ar.push('ضمن الجهاز ' + sys[0]);
    if (trim(part.side)) ar.push('الجهة: ' + trim(part.side));
    if (nameEn) en.push(nameEn + (nameAr ? ' (' + nameAr + ')' : ''));
    if (cls && trim(cls.en)) en.push('classified as ' + trim(cls.en));
    if (parent && trim(parent.en)) en.push('part of the ' + trim(parent.en));
    if (sys) en.push('in the ' + sys[1] + ' system');
    if (trim(part.side)) en.push('side: ' + trim(part.side));
    return { valid: !!(nameAr || nameEn), nameAr: nameAr, nameEn: nameEn,
      explainAr: ar.join('، ') + (ar.length ? '.' : ''), explainEn: en.join(', ') + (en.length ? '.' : ''),
      noteAr: 'شرح موضعي من بيانات BodyParts3D (الاسم والانتماء والجهاز)؛ ليس شرح وظيفة ولا اعتمادًا طبيًا.',
      noteEn: 'Positional explanation from BodyParts3D data (name, part-of, system); not a function claim or medical approval.',
      attribution: 'BodyParts3D © DBCLS · CC BY 4.0', fma: trim(part.fma), review: trim(part.review),
      reveal: 'after-tap-only', medicalApproved: false };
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
    return items.map(function (it, i) { return { it: it, i: i, h: hash(seed + it.id) }; })
      .sort(function (a, b) { return a.h.localeCompare(b.h) || a.i - b.i; })
      .map(function (r) { return r.it; });
  }
  function interleavedExam(input) {
    input = isObj(input) ? input : {};
    var minutes = clamp(input.minutes || 30, 5, 180);
    var pool = arr(input.questions).filter(function (q) { return isObj(q) && trim(q.text); });
    var byTopic = Object.create(null);
    pool.forEach(function (q) { var k = trim(q.topicId || q.subjectId || q.topic || 'general'); (byTopic[k] = byTopic[k] || []).push(q); });
    var topics = Object.keys(byTopic).sort();
    // (20k questions / 50 topics ≈ 26s); order each topic once, same output.
    var orderedByTopic = Object.create(null);
    topics.forEach(function (t) { orderedByTopic[t] = seededOrder(byTopic[t], input.seed || 'apex'); });
    var ordered = [], round = 0;
    while (ordered.length < pool.length) {
      var added = false;
      topics.forEach(function (t) { var q = orderedByTopic[t][round]; if (q) { ordered.push(q); added = true; } });
      if (!added) break; round++;
    }
    var count = Math.min(ordered.length, Math.max(1, Math.floor(minutes / 1.5)));
    var selected = ordered.slice(0, count);
    var selectedCounts = Object.create(null);
    selected.forEach(function (q) { var k = trim(q.topicId || q.subjectId || q.topic || 'general'); selectedCounts[k] = (selectedCounts[k] || 0) + 1; });
    var progress = isObj(input.progress) ? input.progress : {};
    return { id: 'interleaved-' + hash((input.seed || 'apex') + minutes + selected.map(function (q) { return q.id; }).join(',')),
      minutes: minutes, questions: selected, topics: topics,
      coverage: topics.map(function (t) { return { topic: t, selected: selectedCounts[t] || 0, available: byTopic[t].length }; }),
      answers: isObj(progress.answers) ? progress.answers : {}, current: clamp(progress.current || 0, 0, Math.max(0, selected.length - 1)),
      resumable: true, disclaimer: 'محاكاة تدريبية؛ لا تنبؤ بدرجة ولا ادعاء جاهزية.' };
  }
  function examReport(exam) {
    var qs = arr(exam && exam.questions), answers = isObj(exam && exam.answers) ? exam.answers : {};
    var rows = qs.filter(isObj).map(function (q) {
      // '' graded correct against correct:0, and true graded as option 1.
      var given = Object.prototype.hasOwnProperty.call(answers, q.id) ? answers[q.id] : undefined;
      var answered = given != null && given !== '';
      var correct = false;
      if (answered && (q.type === 'mcq' || q.options)) {
        var gi = typeof given === 'number' || (typeof given === 'string' && given.trim() !== '') ? Number(given) : NaN;
        var ci = typeof q.correct === 'number' || (typeof q.correct === 'string' && q.correct.trim() !== '') ? Number(q.correct) : NaN;
        correct = Number.isInteger(gi) && Number.isInteger(ci) && gi === ci &&
          (!Array.isArray(q.options) || (gi >= 0 && gi < q.options.length));
      } else if (answered) {
        correct = trim(given).toLowerCase() === trim(q.correct).toLowerCase() && trim(q.correct) !== '';
      }
      return { id: q.id, topic: trim(q.topicId || q.subjectId || q.topic || 'general'), correct: !!correct, answered: answered, citation: citationOf(q) };
    });
    return { total: rows.length, answered: rows.filter(function (r) { return r.answered; }).length,
      correct: rows.filter(function (r) { return r.correct; }).length,
      errors: rows.filter(function (r) { return r.answered && !r.correct; }),
      byTopic: rows.reduce(function (a, r) {
        if (!Object.prototype.hasOwnProperty.call(a, r.topic))
          Object.defineProperty(a, r.topic, { value: { total: 0, correct: 0 }, enumerable: true, writable: true, configurable: true });
        a[r.topic].total++; if (r.correct) a[r.topic].correct++; return a; }, {}) };
  }

  /* 11) Exam-load simulator + backlog relief (v5.158, inside Today/Plan).
   * Deterministic projection from real due dates/intervals. Assumptions are
   * explicit and adjustable; this estimates workload, never a grade. */
  var DAY_MS = 86400000;
  function activeCards(cards, now) {
    return arr(cards).filter(function (c) {
      return isObj(c) && !c.suspended && !(c.buriedUntil && timeMs(c.buriedUntil) > now);
    });
  }
  function simulateLoad(cards, opts) {
    var now = opts.now, horizon = opts.horizonDays;
    var dueByDay = [], i;
    for (i = 0; i <= horizon; i++) dueByDay.push([]);
    var backlog = 0, freshPool = 0;
    cards.forEach(function (c) {
      if (c.state === 'new') { freshPool++; return; }
      var off = Math.floor(((c.due == null || c.due === '' ? now : timeMs(c.due)) - now) / DAY_MS);
      if (off < 0) { backlog++; off = 0; }
      if (off <= horizon) dueByDay[off].push(Math.max(1, Number(c.interval) || 1));
    });
    var days = [], totalReviews = 0, totalNew = 0, peak = 0, overloadDays = 0;
    for (var d = 0; d <= horizon; d++) {
      var reviews = dueByDay[d].length;
      var fresh = d < horizon ? Math.min(opts.newPerDay, freshPool) : 0;
      freshPool -= fresh;
      /* Reviewed cards return after interval*growth (good-rating model);
       * new cards return tomorrow, then grow. Beyond-horizon returns drop. */
      dueByDay[d].forEach(function (ivl) {
        var next = d + Math.max(1, Math.round(ivl * opts.growth));
        if (next <= horizon) dueByDay[next].push(Math.max(1, Math.round(ivl * opts.growth)));
      });
      for (i = 0; i < fresh; i++) if (d + 1 <= horizon) dueByDay[d + 1].push(1);
      var minutes = Math.round((reviews * opts.secPerReview + fresh * opts.secPerNew) / 60);
      totalReviews += reviews; totalNew += fresh; peak = Math.max(peak, minutes);
      if (minutes > opts.dailyMinutes) overloadDays++;
      days.push({ offset: d, date: new Date(now + d * DAY_MS).toISOString().slice(0, 10),
        reviews: reviews, fresh: fresh, minutes: minutes, overload: minutes > opts.dailyMinutes });
    }
    return { days: days, backlog: backlog, totalReviews: totalReviews, totalNew: totalNew,
      peakMinutes: peak, overloadDays: overloadDays,
      avgMinutes: days.length ? Math.round(days.reduce(function (a, x) { return a + x.minutes; }, 0) / days.length) : 0,
      freshRemaining: freshPool };
  }
  function examLoadSimulator(input) {
    input = isObj(input) ? input : {};
    var now = Number(input.now) || Date.now();
    var examAt = Number(input.examAt) || (input.examDate ? Date.parse(input.examDate) : NaN);
    if (!Number.isFinite(examAt) || examAt <= now)
      return { valid: false, reason: 'اختر تاريخ امتحان في المستقبل أولًا.', offline: true };
    var horizon = Math.min(365, Math.max(1, Math.ceil((examAt - now) / DAY_MS)));
    var base = { now: now, horizonDays: horizon,
      dailyMinutes: clamp(input.dailyMinutes || 90, 10, 600),
      secPerReview: clamp(input.secPerReview || 45, 10, 300),
      secPerNew: clamp(input.secPerNew || 90, 20, 600),
      growth: clamp(input.growth || 2.2, 1.2, 4) };
    var cards = activeCards(input.cards, now);
    var newPerDay = Math.round(clamp(input.newPerDay == null ? 20 : input.newPerDay, 0, 500));
    function run(n) { return simulateLoad(cards, Object.assign({}, base, { newPerDay: n })); }
    var current = run(newPerDay);
    var scenarios = [
      { key: 'pause-new', label: 'إيقاف الجديد مؤقتًا', newPerDay: 0 },
      { key: 'half-new', label: 'نصف الجديد', newPerDay: Math.floor(newPerDay / 2) },
      { key: 'current', label: 'الوضع الحالي', newPerDay: newPerDay }
    ].map(function (s) {
      var r = s.key === 'current' ? current : run(s.newPerDay);
      return Object.assign({}, s, { peakMinutes: r.peakMinutes, avgMinutes: r.avgMinutes,
        overloadDays: r.overloadDays, totalReviews: r.totalReviews, totalNew: r.totalNew,
        fits: r.overloadDays === 0 });
    });
    /* Recommended ceiling: largest new/day (binary search, monotone load)
     * whose peak day still fits the daily budget. */
    var lo = 0, hi = 500, recommended = 0;
    if (run(0).peakMinutes <= base.dailyMinutes) {
      while (lo <= hi) { var mid = Math.floor((lo + hi) / 2);
        if (run(mid).peakMinutes <= base.dailyMinutes) { recommended = mid; lo = mid + 1; } else hi = mid - 1; }
    } else recommended = 0;
    var verdict = current.overloadDays === 0 ? 'الحمل ضمن وقتك اليومي حسب الافتراضات.'
      : current.backlog > 0 && scenarios[0].overloadDays > 0
        ? 'حتى بلا بطاقات جديدة الحمل فوق وقتك: خفّف المتأخرات أو زد الدقائق اليومية.'
        : 'خفّض الجديد إلى ' + recommended + '/يوم أو زد وقتك اليومي لاحتواء الذروة.';
    return { valid: true, horizonDays: horizon, examDate: new Date(examAt).toISOString().slice(0, 10),
      dailyMinutes: base.dailyMinutes, newPerDay: newPerDay, backlog: current.backlog,
      days: current.days, peakMinutes: current.peakMinutes, avgMinutes: current.avgMinutes,
      overloadDays: current.overloadDays, totalReviews: current.totalReviews, totalNew: current.totalNew,
      scenarios: scenarios, recommendedNewPerDay: recommended, verdict: verdict,
      assumptions: { secPerReview: base.secPerReview, secPerNew: base.secPerNew, growth: base.growth,
        model: 'مراجعة جيدة تنمّي الفاصل ×' + base.growth + '؛ الجديد يعود غدًا. تقدير عبء فقط، لا تنبؤ بدرجة.' },
      offline: true, localOnly: true };
  }
  /* Backlog relief: spread overdue review cards over the next N days under
   * a daily cap. Highest-risk (lapses, then oldest due) stay today.
   * Preview-only here; applying is a separate explicit step with undo. */
  function backlogReliefPlan(input) {
    input = isObj(input) ? input : {};
    var now = Number(input.now) || Date.now();
    var cap = Math.round(clamp(input.dailyCap || 60, 5, 2000));
    var overdue = activeCards(input.cards, now)
      .filter(function (c) { return c.state !== 'new' && timeMs(c.due) < now - 3600000; })
      .sort(function (a, b) {
        return (Number(b.lapses || 0) - Number(a.lapses || 0)) ||
          (timeMs(a.due) - timeMs(b.due)) || String(a.id).localeCompare(String(b.id));
      });
    var todayStart = new Date(now); todayStart.setHours(9, 0, 0, 0);
    var updates = [], perDay = [];
    overdue.forEach(function (c, i) {
      var day = Math.floor(i / cap);
      perDay[day] = (perDay[day] || 0) + 1;
      if (day === 0) return; /* stays due today */
      updates.push({ id: c.id, fromDue: timeMs(c.due), toDue: todayStart.getTime() + day * DAY_MS,
        dayOffset: day, lapses: Number(c.lapses || 0) });
    });
    return { totalOverdue: overdue.length, cap: cap, daysNeeded: perDay.length,
      perDay: perDay, updates: updates, moved: updates.length,
      staysToday: Math.min(cap, overdue.length),
      note: 'تأجيل موزّع للمتأخرات فقط؛ لا حذف ولا مساس بالجديد/الموقوف/المدفون، وقابل للتراجع.' };
  }
  // match inherited members and wiped their due to undefined even with no
  // update; an update missing toDue/fromDue did the same. Exact-id Map +
  // finite-due check: no valid target, card untouched.
  function reliefById(plan) {
    var m = new Map();
    arr(plan && plan.updates).forEach(function (u) { if (isObj(u) && u.id != null) m.set(typeof u.id + ':' + u.id, u); });
    return m;
  }
  function applyReliefToCards(cards, plan) {
    var byId = reliefById(plan);
    return arr(cards).map(function (c) {
      var u = isObj(c) ? byId.get(typeof c.id + ':' + c.id) : null;
      var to = u ? timeMs(u.toDue) : NaN;
      return u && isFinite(to) && to > 0 ? Object.assign({}, c, { due: to, reliefMovedAt: Date.now() }) : c;
    });
  }
  function undoRelief(cards, plan) {
    var byId = reliefById(plan);
    return arr(cards).map(function (c) {
      var u = isObj(c) ? byId.get(typeof c.id + ':' + c.id) : null;
      var from = u ? timeMs(u.fromDue) : NaN;
      return u && isFinite(from) && from > 0 ? Object.assign({}, c, { due: from }) : c;
    });
  }

  /* 12) Image occlusion + cloze-from-highlight (v5.159).
   * Masks are SVG rects (not inline styles) because the review sanitizer
   * strips style attributes but keeps class + SVG geometry: the mask must
   * survive sanitizeHtml or the answer would leak on the card front. */
  function normalizeRect(r) {
    r = isObj(r) ? r : {};
    // w:Infinity to full width; only finite numbers/numeric strings count.
    var num = function (v) {
      if (typeof v === 'number') return isFinite(v) ? v : 0;
      if (typeof v === 'string' && v.trim()) { var pct = /%$/.test(v.trim()); var n = Number(v.trim().replace(/%$/, '').replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/\u066B/g, '.')); return isFinite(n) ? (pct ? n / 100 : n) : 0; }
      return 0;
    };
    if (r.w == null && r.h == null && (r.x2 != null || r.y2 != null)) {
      var cx = num(r.x1 != null ? r.x1 : r.x), cy = num(r.y1 != null ? r.y1 : r.y);
      r = Object.assign({}, r, { x: cx, y: cy, w: num(r.x2) - cx, h: num(r.y2) - cy }); }
    var x = clamp(num(r.x), 0, 1), y = clamp(num(r.y), 0, 1);
    // an inverted rect (drag right-to-left, imported occlusion) collapsed
    // to a 0.02 sliver at the wrong edge instead of flipping.
    var w = clamp(num(r.w), -1, 1), h = clamp(num(r.h), -1, 1);
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    x = clamp(x, 0, 0.98); y = clamp(y, 0, 0.98);
    w = clamp(w, 0.02, 1 - x); h = clamp(h, 0.02, 1 - y);
    return { x: +x.toFixed(4), y: +y.toFixed(4), w: +w.toFixed(4), h: +h.toFixed(4),
      label: trim(r.label).slice(0, 120) };
  }
  function occlusionFront(imageDataUrl, rects, title) {
    var masks = rects.map(function (r, i) {
      var cx = ((r.x + r.w / 2) * 100).toFixed(1), cy = ((r.y + r.h / 2) * 100).toFixed(1);
      return '<rect x="' + (r.x * 100).toFixed(1) + '" y="' + (r.y * 100).toFixed(1) +
        '" width="' + (r.w * 100).toFixed(1) + '" height="' + (r.h * 100).toFixed(1) +
        '" fill="#1f2430" opacity="0.94"></rect>' +
        '<text x="' + cx + '" y="' + cy + '" fill="#ffffff" font-size="6" text-anchor="middle">' + (i + 1) + '؟</text>';
    }).join('');
    return '<div class="apex-occ-wrap"><img src="' + imageDataUrl + '" alt="' + escHtml(title || 'صورة مخفية الأجزاء') + '">' +
      '<svg class="apex-occ-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + masks + '</svg></div>' +
      '<p>' + escHtml(title || 'ما الأجزاء المخفية؟') + '</p>';
  }
  function occlusionCard(input) {
    input = isObj(input) ? input : {};
    var img = str(input.imageDataUrl);
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img))
      return { valid: false, reason: 'الصورة غير صالحة؛ التقط لقطة 3D أو اختر صورة محلية.' };
    if (img.length > 1200000)
      return { valid: false, reason: 'الصورة كبيرة جدًا لبطاقة؛ صغّرها أولًا (تُضغط تلقائيًا في الواجهة).' };
    var rects = arr(input.rects).map(normalizeRect).slice(0, 20);
    if (!rects.length) return { valid: false, reason: 'ارسم مستطيل إخفاء واحدًا على الأقل.' };
    var now = Number(input.now) || Date.now();
    var title = trim(input.title).slice(0, 160) || 'ما الأجزاء المخفية؟';
    var labels = rects.map(function (r, i) { return (i + 1) + '. ' + (r.label || 'جزء مخفي'); }).join('<br>');
    var attribution = trim(input.attribution) || 'BodyParts3D © DBCLS · CC BY 4.0';
    var key = hash(img + JSON.stringify(rects));
    return { valid: true, card: { deckId: input.deckId || null, noteId: 'note-occ-' + key,
      guid: 'occ' + key, ord: 0, type: 'basic', imageCard: 1, occlusion: 1,
      fields: { front: occlusionFront(img, rects, title),
        back: '<div class="apex-occ-wrap"><img src="' + img + '" alt="' + escHtml(title) + '"></div><p>' + escHtml(labels).replace(/&lt;br&gt;/g, '<br>') + '</p>',
        extra: escHtml(attribution + ' · إخفاء صورة من لقطة محلية؛ غير مراجع طبيًا.') },
      tags: ['image-occlusion'], sourceKind: 'image-occlusion', occlusionRects: rects,
      attribution: attribution, dedupeKey: 'occlusion:' + key,
      state: 'new', step: 0, due: now, interval: 0, ease: 2500, reps: 0, lapses: 0,
      reviewState: 'unreviewed', medicalApproved: false } };
  }
  /* Deterministic cloze proposal from highlight text: numbers+units,
   * Latin terms, quoted phrases, defined Arabic terms, long content words.
   * Proposal only — the student edits before saving. */
  var AR_STOP = { 'التي': 1, 'الذي': 1, 'هذا': 1, 'هذه': 1, 'على': 1, 'إلى': 1, 'من': 1, 'في': 1, 'أن': 1, 'إن': 1, 'ما': 1, 'لا': 1, 'لم': 1, 'هو': 1, 'هي': 1, 'كان': 1, 'يكون': 1, 'بين': 1, 'عند': 1, 'بعد': 1, 'قبل': 1, 'أيضا': 1, 'أيضًا': 1, 'كما': 1, 'عبر': 1, 'نحو': 1, 'ذو': 1, 'ذات': 1, 'كل': 1, 'أي': 1, 'غير': 1, 'لدى': 1 };
  function highlightToCloze(text, opts) {
    opts = isObj(opts) ? opts : {};
    var src = trim(str(text).replace(/\{\{|\}\}/g, '')).slice(0, 2000);
    var max = Math.round(clamp(opts.max || 3, 1, 6));
    if (src.length < 12) return { valid: false, reason: 'النص قصير جدًا لاقتراح فراغات.', clozeText: src, terms: [] };
    var found = [];
    function add(term, score, why) {
      term = trim(term).replace(/^[،؛:.()«»"']+|[،؛:.()«»"']+$/g, '');
      if (term.length < 2 || term.length > 60) return;
      var at = src.indexOf(term); if (at < 0) return;
      if (found.some(function (f) { return f.term === term || f.term.indexOf(term) >= 0 || term.indexOf(f.term) >= 0; })) return;
      found.push({ term: term, score: score, why: why, at: at });
    }
    // candidates — the dose, the most testable token, stayed visible.
    var NUM = '[\\d\\u0660-\\u0669]+(?:[.,\\u066B][\\d\\u0660-\\u0669]+)?', UNIT = '\\s?(?:mmHg|mg\\/dL|mmol\\/L|g\\/dL|bpm|%|\\u066A|mg|mcg|µg|ml|mL|L|kg|cm|mm|ملغ|مغ|مل|كغ|سم|مم)';
    (src.match(new RegExp(NUM + '\\s?[-–\\/]\\s?' + NUM + UNIT, 'g')) || []).forEach(function (t) { add(t, 95, 'قيمة ووحدة'); });
    (src.match(new RegExp(NUM + UNIT, 'g')) || []).forEach(function (t) { add(t, 90, 'قيمة ووحدة'); });
    (src.match(/[«"“]([^»"”]{2,50})[»"”]/g) || []).forEach(function (t) { add(t.slice(1, -1), 80, 'مصطلح مقتبس'); });
    (src.match(/\b[A-Z][a-z]+(?:\s[A-Z]?[a-z]+){0,2}\b/g) || []).forEach(function (t) { add(t, 70, 'مصطلح لاتيني'); });
    var defRe = /(?:يسمى|تسمى|يُسمى|هو|هي|يعني|عبارة عن)\s+([\u0600-\u06FF]{3,}(?:\s+[\u0600-\u06FF]{3,})?)/g, m;
    while ((m = defRe.exec(src))) add(m[1], 75, 'تعريف');
    src.split(/\s+/).forEach(function (w) {
      var clean = w.replace(/[^\u0600-\u06FF]/g, '');
      if (clean.length >= 6 && !AR_STOP[clean]) add(clean, 40 + Math.min(20, clean.length), 'كلمة مفتاحية');
    });
    var picked = found.sort(function (a, b) { return b.score - a.score || a.at - b.at; }).slice(0, max)
      .sort(function (a, b) { return a.at - b.at; });
    if (!picked.length) return { valid: false, reason: 'لم أجد مصطلحًا واضحًا؛ حدّد الفراغ يدويًا.', clozeText: src, terms: [] };
    var out = src;
    picked.slice().sort(function (a, b) { return b.at - a.at; }).forEach(function (f) {
      var n = picked.indexOf(f) + 1;
      out = out.slice(0, f.at) + '{{c' + n + '::' + f.term + '::' + f.term.slice(0, 1) + '…}}' + out.slice(f.at + f.term.length);
    });
    return { valid: true, clozeText: out, terms: picked.map(function (f) { return { term: f.term, why: f.why }; }),
      note: 'اقتراح حتمي بلا AI؛ عدّله قبل الحفظ.' };
  }
  function clozeCardsFromHighlight(input) {
    input = isObj(input) ? input : {};
    var hl = isObj(input.highlight) ? input.highlight : {};
    var text = trim(input.clozeText || hl.text);
    var nums = [], re = /\{\{c(\d+)::/g, m;
    while ((m = re.exec(text))) if (+m[1] >= 1 && nums.indexOf(+m[1]) < 0) nums.push(+m[1]);
    if (!nums.length) return { valid: false, reason: 'لا فراغات {{c1::...}} في النص.', cards: [] };
    var now = Number(input.now) || Date.now();
    var ref = ['تظليل', input.docName ? 'مصدر: ' + trim(input.docName) : '',
      hl.page != null ? 'صفحة ' + hl.page : ''].filter(Boolean).join(' · ');
    var key = hash((hl.id || '') + text);
    return { valid: true, cards: nums.sort(function (a, b) { return a - b; }).map(function (n) {
      return { deckId: input.deckId || null, noteId: 'note-hlcloze-' + key, guid: 'hlc' + key, ord: n,
        type: 'cloze', fields: { cloze: escHtml(text).replace(/\{\{c(\d+)::/g, '{{c$1::'), extra: escHtml(ref) },
        tags: ['highlight', 'cloze'], docId: input.docId || hl.docId || null,
        page: hl.page == null ? null : hl.page, hlId: hl.id || null, hlGroup: hl.group || null,
        sourceKind: 'highlight-cloze', dedupeKey: 'hl-cloze:' + key + ':' + n,
        state: 'new', step: 0, due: now, interval: 0, ease: 2500, reps: 0, lapses: 0,
        reviewState: 'unreviewed', medicalApproved: false };
    }) };
  }

  /* 13) Offline quiz, no AI (v5.160, inside Exams). Questions come only
   * from the student's own exam errors and cards; distractors are sibling
   * card backs (same deck/tag preferred, similar length), seeded order. */
  function cardStemAnswer(c) {
    var f = isObj(c.fields) ? c.fields : {};
    if (c.type === 'cloze') {
      var text = plain(f.cloze || f.front);
      var m = /\{\{c(\d+)::(.+?)(?:::([^}]*))?\}\}/.exec(str(f.cloze || f.front));
      if (!m) return null;
      var stem = plain(str(f.cloze || f.front).replace(/\{\{c\d+::[^}]+\}\}/g, ' ____ '));
      return { stem: stem, answer: trim(m[2]), kind: 'cloze' };
    }
    if (c.occlusion || /<img/i.test(str(f.front))) return null;
    var front = plain(f.front), back = plain(f.back);
    if (front.length < 4 || back.length < 2 || back.length > 220) return null;
    return { stem: front, answer: back, kind: 'card' };
  }
  function buildOfflineQuiz(input) {
    input = isObj(input) ? input : {};
    var count = Math.round(clamp(input.count || 10, 1, 50));
    var seed = str(input.seed || 'apex-quiz');
    var items = [];
    arr(input.examWeak).filter(isObj).forEach(function (w) {
      var q = isObj(w.question) ? w.question : null;
      if (!q || !trim(q.text) || arr(q.options).length < 2) return;
      // Never emit an unanswerable/ambiguous question: correct index must
      // be an in-range integer and options must hold >=2 distinct non-empty
      // texts (duplicates of the correct text make grading arbitrary).
      var opts = arr(q.options).map(trim);
      var ci = Number(q.correct);
      if (!Number.isInteger(ci) || ci < 0 || ci >= opts.length || !opts[ci]) return;
      var seenOpt = Object.create(null), dup = false;
      opts.forEach(function (o) { if (!o || seenOpt[o]) dup = true; seenOpt[o] = 1; });
      if (dup) return;
      items.push({ id: 'q-exam-' + w.qid, source: 'exam-error', stem: trim(q.text),
        options: opts, correctIndex: ci,
        explanation: trim(q.explanation), citation: citationOf(q),
        label: w.provenWeak ? 'خطأ متكرر في امتحاناتك' : 'خطأ سابق في امتحاناتك' });
    });
    var pool = arr(input.cards).filter(isObj).map(function (c) {
      var sa = cardStemAnswer(c);
      return sa ? { card: c, stem: sa.stem, answer: sa.answer, kind: sa.kind } : null;
    }).filter(Boolean);
    var answers = pool.map(function (p) { return p.answer; });
    // although only `count` unique stems are selected; later items can never
    // displace earlier selected ones, so stop once count uniques exist.
    var earlySeen = Object.create(null), earlyUnique = 0;
    items.forEach(function (x) { var k = x.stem.slice(0, 120); if (!earlySeen[k]) { earlySeen[k] = 1; earlyUnique++; } });
    seededOrder(pool.map(function (p) { return { id: p.card.id, p: p }; }), seed).forEach(function (row) {
      if (earlyUnique >= count) return;
      var p = row.p;
      var distractors = pool.filter(function (o) {
        return o.card.id !== p.card.id && o.answer !== p.answer && o.answer.length <= 220;
      }).map(function (o) {
        var sameDeck = o.card.deckId && o.card.deckId === p.card.deckId ? 0 : 1;
        var sharedTag = arr(o.card.tags).some(function (t) { return arr(p.card.tags).indexOf(t) >= 0; }) ? 0 : 1;
        return { ans: o.answer, rank: sameDeck * 2 + sharedTag,
          lenDiff: Math.abs(o.answer.length - p.answer.length), h: hash(seed + p.card.id + o.answer) };
      }).sort(function (a, b) { return a.rank - b.rank || a.lenDiff - b.lenDiff || a.h.localeCompare(b.h); });
      var picked = [], seen = Object.create(null);
      distractors.forEach(function (d) {
        if (picked.length < 3 && !seen[d.ans]) { seen[d.ans] = 1; picked.push(d.ans); }
      });
      if (picked.length < 2) return; /* never invent distractors */
      var options = seededOrder(picked.concat(p.answer).map(function (t, i) { return { id: t + '#' + i, t: t }; }), seed + p.card.id)
        .map(function (o) { return o.t; });
      var stemKey = p.stem.slice(0, 120);
      if (!earlySeen[stemKey]) { earlySeen[stemKey] = 1; earlyUnique++; }
      items.push({ id: 'q-' + p.kind + '-' + p.card.id, source: p.kind, stem: p.stem,
        options: options, correctIndex: options.indexOf(p.answer),
        explanation: plain(p.card.fields && p.card.fields.extra), citation: citationOf(p.card),
        label: p.kind === 'cloze' ? 'من بطاقة فراغاتك' : 'من بطاقاتك', cardId: p.card.id });
    });
    var seenStem = Object.create(null), unique = items.filter(function (x) {
      var k = x.stem.slice(0, 120); if (seenStem[k]) return false; seenStem[k] = 1; return true;
    });
    var selected = unique.slice(0, count);
    return { id: 'offline-quiz-' + hash(seed + selected.map(function (x) { return x.id; }).join(',')),
      seed: seed, items: selected, total: selected.length, aiUsed: false, offline: true,
      sources: { examErrors: selected.filter(function (x) { return x.source === 'exam-error'; }).length,
        cards: selected.filter(function (x) { return x.source === 'card'; }).length,
        cloze: selected.filter(function (x) { return x.source === 'cloze'; }).length },
      emptyReason: selected.length ? '' : 'لا أسئلة كافية بعد: تحتاج بطاقات بوجه وظهر (3 على الأقل) أو أخطاء امتحانات سابقة. لا نولّد أسئلة بـAI هنا.',
      disclaimer: 'اختبار أوفلاين من موادك فقط؛ المشتتات من إجابات بطاقاتك الأخرى، بلا AI ولا محتوى جديد.' };
  }
  function gradeOfflineQuiz(quiz, answers) {
    answers = isObj(answers) ? answers : {};
    var rows = arr(quiz && quiz.items).filter(isObj).map(function (q) {
      var given = Object.prototype.hasOwnProperty.call(answers, q.id) ? answers[q.id] : undefined;
      var gi = typeof given === 'number' || (typeof given === 'string' && given.trim() !== '') ? Number(given) : NaN;
      return { id: q.id, source: q.source, answered: given != null && given !== '',
        correct: Number.isInteger(gi) && gi === q.correctIndex };
    });
    return { total: rows.length, answered: rows.filter(function (r) { return r.answered; }).length,
      correct: rows.filter(function (r) { return r.correct; }).length,
      wrong: rows.filter(function (r) { return r.answered && !r.correct; }),
      done: rows.length > 0 && rows.every(function (r) { return r.answered; }) };
  }

  /* 14) Slide presenter + editable transcript timestamps (v5.161). */
  function presenterSession(input) {
    input = isObj(input) ? input : {};
    var raw = Array.isArray(input.slides) ? input.slides
      : str(input.outline).split(/\n+/).map(function (ln) {
          var parts = ln.split('|');
          // ('# القلب', '1. الرئة', '- الكبد', '**الدماغ**') as slide titles.
          var title = trim(parts[0]).replace(/^#{1,6}\s+/, '').replace(/^[-*•>]\s+/, '').replace(/^[\d\u0660-\u0669]{1,3}[.)]\s+/, '').replace(/^\*\*(.+)\*\*$/, '$1').trim();
          return { title: title, notes: trim(parts.slice(1).join('|')) };
        });
    var slides = raw.filter(isObj).map(function (s, i) {
      // stripped them since v5.174/v5.175).
      var t = trim(s.title || s.text).replace(/^#{1,6}\s+/, '').replace(/^[-*•>]\s*/, '')
        .replace(/^[\d\u0660-\u0669]{1,3}[.)]\s+/, '').replace(/^\*\*(.+)\*\*$/, '$1').trim();
      return { index: i + 1, title: t.slice(0, 300),
        body: trim(s.body).slice(0, 1000), notes: trim(s.notes).slice(0, 1000) };
    }).filter(function (s) { return s.title || s.body; }).slice(0, 200);
    var current = Math.round(clamp(typeof input.current === 'boolean' ? 0 : (input.current || 0), 0, Math.max(0, slides.length - 1)));
    return { valid: slides.length > 0, slides: slides, total: slides.length, current: current,
      slide: slides[current] || null, next: slides[current + 1] || null,
      progress: slides.length ? Math.round(100 * (current + 1) / slides.length) : 0,
      reason: slides.length ? '' : 'الصق مخطط شرائح: سطر لكل شريحة، والملاحظات بعد |' };
  }
  function presenterMove(session, delta) {
    var total = session && session.total || 0;
    var step = typeof delta === 'number' || (typeof delta === 'string' && delta.trim() !== '') ? Number(delta) || 0 : 0;
    var cur0 = session && typeof session.current === 'number' ? session.current : 0;
    var current = Math.round(clamp(cur0 + step, 0, Math.max(0, total - 1)));
    return presenterSession({ slides: session && session.slides, current: current });
  }
  function formatTimestamp(sec) {
    sec = (typeof sec === 'number' || (typeof sec === 'string' && sec.trim() !== '')) && isFinite(Number(sec)) ? Math.max(0, Math.round(Number(sec))) : 0;
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    var mm = (m < 10 ? '0' : '') + m, ss = (s < 10 ? '0' : '') + s;
    return (h ? h + ':' : '') + mm + ':' + ss;
  }
  function parseTimestamp(text) {
    // rejected, so an Arabic transcript imported as all-errors.
    var folded = trim(text).replace(/^\[\s*(.*?)\s*\]$|^\((.*?)\)$/, '$1$2')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/^(?:t=|@)\s*/, '')
      .replace(/ثواني|ثانية|ثوانٍ/g, 's').replace(/دقائق|دقيقة/g, 'm').replace(/ساعات|ساعة/g, 'h');
    // (minutes capped at 59), so its whole transcript imported as errors.
    // H:MM:SS keeps MM<60; bare MM:SS allows any minutes, SS<60 ('99:99' null).
    var m = /^(\d+):([0-5]\d):([0-5]\d)(?:\.(\d{1,3}))?$/.exec(folded);
    if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + (m[4] ? Number('0.' + m[4]) : 0);
    m = /^(\d+):([0-5]\d)(?:\.(\d{1,3}))?$/.exec(folded);
    if (m) return Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number('0.' + m[3]) : 0);
    m = /^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:in)?)?\s*(?:(\d+(?:\.\d+)?)\s*s?)?$/i.exec(folded);
    if (m && (m[1] || m[2] || m[3])) return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
    return null;
  }
  function parseTranscript(text) {
    var segments = [], errors = [];
    str(text).split(/\n+/).map(trim).filter(Boolean).slice(0, 500).forEach(function (ln, i) {
      // '[00:09]:', fractional '00:11.500' forms accepted, no leak.
      var m = /^[\[(]?([\d\u0660-\u0669\u06F0-\u06F9]+(?::[\d\u0660-\u0669\u06F0-\u06F9]+){1,2})(?:\.(\d{1,3}))?[\])]?\s*[-–:]?\s*(.*)$/.exec(ln);
      if (!m || parseTimestamp(m[1]) == null) { errors.push({ line: i + 1, text: ln.slice(0, 80) }); return; }
      var sec = parseTimestamp(m[1]) + (m[2] ? Number('0.' + m[2]) : 0);
      // flags the same order as a problem) — seek/citation order broke.
      if (segments.length && sec < segments[segments.length - 1].startSec)
        errors.push({ line: i + 1, text: ln.slice(0, 80), reason: 'out-of-order' });
      segments.push({ startSec: sec, text: trim(m[3]).slice(0, 2000) });
    });
    return { segments: segments, errors: errors, valid: segments.length > 0 && !errors.some(function (e) { return e.reason === 'out-of-order'; }) };
  }
  function retimeTranscript(segments, edits) {
    edits = isObj(edits) ? edits : {};
    var problems = [];
    var out = arr(segments).map(function (s, i) {
      s = isObj(s) ? s : {};
      var hasEdit = edits[i] != null && trim(edits[i]) !== '';
      var v = hasEdit ? parseTimestamp(edits[i]) : null;
      // so Fariss believed the retime applied. Flag it, keep the original.
      if (hasEdit && v == null) problems.push({ index: i, reason: 'طابع غير صالح: ' + trim(edits[i]).slice(0, 40) });
      var orig = typeof s.startSec === 'number' && isFinite(s.startSec) ? Math.max(0, s.startSec) : 0;
      return { startSec: v != null ? v : orig, text: trim(s.text) };
    });
    out.forEach(function (s, i) {
      if (i && s.startSec < out[i - 1].startSec)
        problems.push({ index: i, reason: 'الطابع ' + formatTimestamp(s.startSec) + ' قبل السابق ' + formatTimestamp(out[i - 1].startSec) });
    });
    return { segments: out, problems: problems, valid: problems.length === 0,
      text: out.map(function (s) { return '[' + formatTimestamp(s.startSec) + '] ' + s.text; }).join('\n') };
  }

  /* 10) Trust/data protection inside Backup/Settings/Export. */
  function trustAudit(input) {
    input = isObj(input) ? input : {};
    var records = arr(input.records).filter(isObj);
    var cited = records.filter(function (r) { return citationOf(r); }).length;
    var reviewed = records.filter(function (r) { return r.reviewState === 'human-reviewed' || r.medicalApproved === true; }).length;
    var storage = isObj(input.storage) ? input.storage : {};
    // still nagged (and a stale one had no honest age). Parse via timeMs.
    var lastExportAt = isFinite(timeMs(input.lastExportAt)) ? timeMs(input.lastExportAt) : 0;
    var nowMs = isFinite(timeMs(input.now)) && timeMs(input.now) > 0 ? timeMs(input.now) : Date.now();
    var ageDays = lastExportAt > 0 ? Math.max(0, Math.floor((nowMs - lastExportAt) / 86400000)) : null;
    return { records: records.length, cited: cited, uncited: records.length - cited, humanReviewed: reviewed,
      unreviewed: records.length - reviewed,
      states: { citedUnreviewed: records.filter(function (r) { return citationOf(r) && !r.medicalApproved; }).length,
        uncitedUnreviewed: records.filter(function (r) { return !citationOf(r) && !r.medicalApproved; }).length },
      storage: { persisted: !!storage.persisted,
        usage: typeof storage.usage === 'number' && isFinite(storage.usage) && storage.usage > 0 ? storage.usage : 0,
        quota: typeof storage.quota === 'number' && isFinite(storage.quota) && storage.quota > 0 ? storage.quota : 0,
        honestLabel: storage.persisted ? 'المتصفح وافق على التخزين الدائم؛ النسخ الاحتياطي ما زال ضروريًا' : 'التخزين غير مضمون الديمومة؛ صدّر نسخة احتياطية' },
      exportReminder: ageDays == null || ageDays >= 7, exportAgeDays: ageDays,
      cleanImportChecklist: ['معاينة قبل التطبيق', 'استبعاد المفاتيح', 'فحص الإحالات والثنائيات المفقودة', 'تطبيق ذري وتراجع'],
      medicalApprovedByDefault: false };
  }

  /* local state (IndexedDB stats; localStorage fallback) */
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
    var stores = ['cards', 'questions', 'documents', 'subjects', 'topics', 'evidence', 'tasks', 'stats', 'attempts', 'decks'];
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

  function putRecord(store, rec) {
    return idb().then(function (db) { return new Promise(function (resolve) {
      try {
        var tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(rec);
        tx.oncomplete = function () { resolve(true); }; tx.onerror = function () { resolve(false); };
      } catch (e) { resolve(false); }
    }); }).catch(function () { return false; });
  }

  /* UI: textContent only, mounted inside existing units */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(label, fn, cls) { var b = el('button', 'btn sm ' + (cls || ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  /* Citation as a real button when it can open its source/page (v5.162);
   * plain muted text otherwise. dir=auto keeps mixed ar/en labels sane. */
  function citeNode(citation) {
    var label = citeLabel(citation);
    var target = citationTarget(citation);
    if (!target) { var sp = el('span', 'small muted', label); sp.dir = 'auto'; return sp; }
    var b = btn('📄 ' + label, function () { location.hash = '#/' + target.route; }, 'ghost');
    b.setAttribute('aria-label', 'افتح المصدر: ' + label + (target.page ? ' — صفحة ' + target.page : ''));
    b.title = b.getAttribute('aria-label'); b.dir = 'auto';
    return b;
  }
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
    var c = card('جلسة اليوم بضغطة واحدة', 'زر واحد يجمع بطاقات FSRS المستحقة وإعادة اختبار ضعف الامتحانات من محاولاتك المحلية. يعمل أوفلاين بالكامل؛ التقدم محفوظ على جهازك.');
    var mins = document.createElement('select'); mins.setAttribute('aria-label', 'مدة الجلسة بالدقائق');
    [15, 30, 60].forEach(function (m) { var o = el('option', '', m + ' دقيقة'); o.value = m; if (m === 30) o.selected = true; mins.append(o); });
    var plan0 = todaySessionPlan(data, state, { minutes: 30, weakTopics: analytics ? analytics.weakTopics : [] });
    line(c, 'المستحق الآن: FSRS ' + plan0.counts.due + ' · إعادة اختبار امتحانات ' + plan0.counts.examRetest +
      ' · ضعف مثبت ' + plan0.counts.weaknessRetest + ' · جديد ' + plan0.counts.fresh + ' · أوفلاين ✓', 'small muted');
    var out = el('div');
    var startBtn = btn('▶ ابدأ جلسة اليوم', function () {
      var session = todaySessionPlan(data, state, { minutes: Number(mins.value), weakTopics: analytics ? analytics.weakTopics : [] });
      out.textContent = '';
      line(out, 'الخطة (' + session.minutes + 'د): مستحق ' + session.counts.due + ' · إعادة اختبار ' +
        (session.counts.examRetest + session.counts.weaknessRetest) + ' · جديد ' + session.counts.fresh +
        ' · أنجزت ' + session.completed + '/' + session.total + ' · أوفلاين ✓');
      if (!session.items.length) line(out, session.emptyReason, 'small muted');
      var dueLeft = session.items.filter(function (x) { return x.kind === 'fsrs-due' || x.kind === 'new'; }).length;
      if (dueLeft) out.append(btn('راجع البطاقات المستحقة (' + dueLeft + ')', function () {
        location.hash = '#/flashcards/review/all';
      }));
      session.items.forEach(function (item) {
        var row = el('div', 'row wrap gap-s');
        var kindAr = item.kind === 'fsrs-due' ? 'FSRS مستحق' : item.kind === 'exam-retest' ? 'إعادة اختبار' :
          item.kind === 'weakness-retest' ? 'ضعف مثبت' : 'جديد';
        row.append(el('span', 'chip', kindAr), el('span', 'grow', item.title));
        if (item.kind === 'exam-retest') row.append(el('span', 'small muted',
          item.provenWeak ? 'أخطأت فيها ' + item.misses + ' مرات' : 'خطأ واحد حتى الآن'));
        if (item.citation) row.append(citeNode(item.citation));
        var doneBtn = btn(item.done ? 'تم ✓' : 'إنهاء', function () {
          state.todayProgress = completeSessionItem(session, item.id, state.todayProgress); save();
          doneBtn.textContent = 'تم ✓'; doneBtn.disabled = true;
        }, item.done ? 'ghost' : '');
        if (item.done) doneBtn.disabled = true;
        row.append(doneBtn); out.append(row);
        if (item.kind === 'exam-retest' && item.question && arr(item.question.options).length) {
          var qBox = el('div', 'small');
          item.question.options.forEach(function (opt, oi) {
            qBox.append(btn(opt, function () {
              var ok = oi === Number(item.question.correct);
              line(qBox, ok ? 'صحيح ✓' : 'خطأ — الصحيح: ' + correctAnswerText(item.question), 'small');
              if (item.question.explanation) line(qBox, item.question.explanation, 'small muted');
              if (ok && !item.done) doneBtn.click();
            }, 'ghost'));
          });
          out.append(qBox);
        }
      });
    });
    c.append(mins, startBtn, out); host.append(c);
    mountExamLoad(host, data, state, save);
  }
  function numInput(label, value, min, max) {
    var wrap = el('label', 'small'); wrap.append(el('span', '', label + ' '));
    var inp = document.createElement('input'); inp.type = 'number'; inp.value = value;
    inp.min = min; inp.max = max; inp.setAttribute('aria-label', label); inp.style.width = '5.5em';
    wrap.append(inp); return { wrap: wrap, inp: inp };
  }
  function mountExamLoad(host, data, state, save) {
    var c = card('محاكي عبء الامتحان وتخفيف المتأخرات',
      'يحاكي عبء FSRS يومًا بيوم حتى الامتحان من مواعيد بطاقاتك الحقيقية، ويقترح سقف بطاقات جديدة يناسب وقتك. تقدير عبء بافتراضات معلنة، لا تنبؤ بدرجة. يعمل أوفلاين.');
    var saved = isObj(state.examLoad) ? state.examLoad : {};
    var dateInp = document.createElement('input'); dateInp.type = 'date';
    dateInp.setAttribute('aria-label', 'تاريخ الامتحان'); if (saved.examDate) dateInp.value = saved.examDate;
    var minsF = numInput('دقائق/يوم', saved.dailyMinutes || 90, 10, 600);
    var newF = numInput('جديد/يوم', saved.newPerDay == null ? 20 : saved.newPerDay, 0, 500);
    var capF = numInput('سقف المتأخرات/يوم', saved.dailyCap || 60, 5, 2000);
    var row = el('div', 'row wrap gap-s'); row.append(dateInp, minsF.wrap, newF.wrap, capF.wrap);
    var out = el('div');
    var plan0 = backlogReliefPlan({ cards: data.cards, dailyCap: Number(capF.inp.value) });
    line(c, 'متأخرات الآن: ' + plan0.totalOverdue + ' بطاقة' +
      (plan0.totalOverdue > plan0.cap ? ' — فوق سقفك اليومي، التخفيف يوزعها على ' + plan0.daysNeeded + ' أيام.' : ' — ضمن سقفك اليومي.'), 'small muted');
    row.append(btn('حاكِ العبء', function () {
      var opts = { cards: data.cards, examDate: dateInp.value, dailyMinutes: Number(minsF.inp.value),
        newPerDay: Number(newF.inp.value) };
      state.examLoad = { examDate: dateInp.value, dailyMinutes: opts.dailyMinutes,
        newPerDay: opts.newPerDay, dailyCap: Number(capF.inp.value) }; save();
      var r = examLoadSimulator(opts);
      out.textContent = '';
      if (!r.valid) { line(out, r.reason, 'small'); return; }
      line(out, 'حتى ' + r.examDate + ' (' + r.horizonDays + ' يوم): ذروة ' + r.peakMinutes +
        'د/يوم · متوسط ' + r.avgMinutes + 'د · أيام فوق طاقتك ' + r.overloadDays +
        ' · مراجعات ' + r.totalReviews + ' · جديد ' + r.totalNew + ' · متأخرات ' + r.backlog);
      line(out, r.verdict);
      r.scenarios.forEach(function (s) {
        line(out, s.label + ' (' + s.newPerDay + '/يوم): ذروة ' + s.peakMinutes + 'د · متوسط ' +
          s.avgMinutes + 'د · فوق الطاقة ' + s.overloadDays + ' يوم' + (s.fits ? ' ✓ يناسب وقتك' : ''), 'small muted');
      });
      line(out, 'سقف جديد مقترح لوقتك: ' + r.recommendedNewPerDay + '/يوم', 'small');
      var worst = r.days.slice().sort(function (a, b) { return b.minutes - a.minutes; }).slice(0, 5);
      line(out, 'أثقل الأيام: ' + worst.map(function (d) { return d.date + ' (' + d.minutes + 'د، ' + d.reviews + ' مراجعة)'; }).join(' · '), 'small muted');
      line(out, r.assumptions.model + ' افتراض: مراجعة ' + r.assumptions.secPerReview + 'ث، جديد ' + r.assumptions.secPerNew + 'ث.', 'small muted');
    }));
    c.append(row, out);
    /* Relief: preview -> apply (writes due dates) -> undo from snapshot. */
    var reliefOut = el('div');
    if (isObj(state.reliefUndo) && arr(state.reliefUndo.updates).length) {
      reliefOut.append(btn('تراجع عن آخر تخفيف (' + state.reliefUndo.updates.length + ' بطاقة)', function () {
        var restored = undoRelief(data.cards, state.reliefUndo);
        var byId = {}; restored.forEach(function (x) { byId[x.id] = x; });
        Promise.all(state.reliefUndo.updates.map(function (u) { return putRecord('cards', byId[u.id]); }))
          .then(function () {
            data.cards = restored; state.reliefUndo = null; save();
            line(reliefOut, 'تم التراجع: عادت مواعيد البطاقات كما كانت.', 'small');
          });
      }, 'ghost'));
    }
    reliefOut.append(btn('عاين تخفيف المتأخرات', function () {
      var plan = backlogReliefPlan({ cards: data.cards, dailyCap: Number(capF.inp.value) });
      line(reliefOut, plan.totalOverdue
        ? 'الخطة: ' + plan.staysToday + ' تبقى اليوم (الأخطر أولًا)، و' + plan.moved +
          ' تتوزع على ' + Math.max(0, plan.daysNeeded - 1) + ' أيام لاحقة بسقف ' + plan.cap + '/يوم. ' + plan.note
        : 'لا متأخرات لتخفيفها.', 'small');
      if (!plan.moved) return;
      reliefOut.append(btn('طبّق التخفيف الآن', function () {
        var next = applyReliefToCards(data.cards, plan);
        var byId = {}; next.forEach(function (x) { byId[x.id] = x; });
        Promise.all(plan.updates.map(function (u) { return putRecord('cards', byId[u.id]); }))
          .then(function (oks) {
            if (oks.every(Boolean)) {
              data.cards = next; state.reliefUndo = { updates: plan.updates, at: Date.now() }; save();
              line(reliefOut, 'طُبّق: نُقلت ' + plan.moved + ' بطاقة. زر التراجع يظهر بعد تحديث الصفحة.', 'small');
            } else line(reliefOut, 'تعذر حفظ بعض البطاقات؛ لم يُسجل تراجع.', 'small');
          });
      }));
    }, 'ghost'));
    c.append(reliefOut); host.append(c);
  }
  function mountBrain(host, data, state, save) {
    var analytics = analyticsFor(data);
    var errors = rankErrors(state.errors || []), cal = calibration(state.errors || []);
    var c = card('دفتر الأخطاء ومعايرة الثقة', 'داخل الأسئلة والتحليلات: الخطأ عالي الثقة أولًا، مع سبب وأدلة وتراجع. لا اعتماد طبي تلقائي.');
    line(c, 'أخطاء مسجلة: ' + errors.length + ' · عالية الثقة: ' + cal.highConfidenceErrors + ' · ' + cal.verdict);
    cal.buckets.forEach(function (b) { line(c, 'ثقة ' + b.range + ': n=' + b.n + ' · دقة ' + (b.accuracy == null ? '—' : b.accuracy + '%'), 'small muted'); });
    var qById = {}; arr(data.questions).forEach(function (q) { qById[q.id] = q; });
    function convertBtn(e, row) {
      if (e.cardId) return btn('بطاقة FSRS ✓', function () {}, 'ghost');
      return btn('حوّل لبطاقة بمرجع', function () {
        var q = qById[e.questionId || e.refId] || { id: e.refId, text: e.title, citation: e.citation, docId: e.docId, page: e.page };
        var existing = arr(data.cards).find(function (x) { return x.errorId && x.errorId === e.id; });
        var deck = arr(data.decks).find(function (d) { return d.name === 'دفتر الأخطاء'; }) ||
          { id: 'deck-errors-' + hash('error-notebook'), name: 'دفتر الأخطاء', parentId: null, created: Date.now() };
        var cardRec = errorToCard(e, q, { deckId: deck.id });
        cardRec.id = 'card-' + hash(cardRec.dedupeKey);
        var done = function (msg) {
          e.cardId = cardRec.id; state.errors = rankErrors(state.errors || []); save();
          line(row, msg, 'small muted');
        };
        if (existing) { done('البطاقة موجودة أصلًا في مجموعة «دفتر الأخطاء» — لم تُكرر.'); return; }
        putRecord('decks', deck).then(function () { return putRecord('cards', cardRec); }).then(function (ok) {
          if (ok) { data.cards = arr(data.cards).concat(cardRec); done('أُنشئت بطاقة FSRS بمرجعها في مجموعة «دفتر الأخطاء».'); }
          else line(row, 'تعذر حفظ البطاقة محليًا؛ حاول مجددًا.', 'small muted');
        });
      }, 'ghost');
    }
    errors.slice(0, 8).forEach(function (e) {
      var row = el('div', 'row wrap gap-s');
      row.append(el('span', 'chip ' + (e.priority === 'high-confidence-error' ? 'err' : ''), e.priority), el('span', 'grow', e.title || e.refId),
        el('span', 'small muted', (e.causeAr || ERROR_CAUSE_AR[normalizeCause(e.cause)]) + ' · ثقة ' + e.confidence + '%'));
      row.append(convertBtn(e, row));
      row.append(btn('تراجع', function () { state.errors = undoError(state.errors, e.id); save(); row.remove(); }, 'ghost'));
      c.append(row);
    });
    var weak = examWeakness(data.attempts, data.questions, { limit: 6 });
    if (weak.items.length) {
      line(c, 'أخطاء امتحاناتك الأخيرة — صنّف بنقرة سبب + نقرة ثقة:', 'small');
      weak.items.forEach(function (w) {
        var row = el('div');
        line(row, w.title + ' · ' + (w.provenWeak ? 'أخطأت ' + w.misses + ' مرات (ضعف مثبت)' : 'خطأ واحد') +
          (w.examTitle ? ' · ' + w.examTitle : ''), 'small');
        var picked = null, causeBtns = [];
        ERROR_CAUSES.forEach(function (code) {
          var b = btn(ERROR_CAUSE_AR[code], function () {
            picked = code;
            causeBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          }, 'ghost');
          b.setAttribute('aria-pressed', 'false'); causeBtns.push(b); row.append(b);
        });
        ['low', 'mid', 'high'].forEach(function (g) {
          row.append(btn('ثقة ' + CONFIDENCE_GRADES[g].ar, function () {
            if (!picked) { line(row, 'اختر سبب الخطأ أولًا (معرفة/فهم/تسرع/تفسير).', 'small muted'); return; }
            var rec = recordError({ refId: w.qid, questionId: w.qid, title: w.title, cause: picked,
              confidenceGrade: g, correct: false, at: w.lastTs || Date.now(), citation: w.question.citation,
              docId: w.question.docId, page: w.question.page, examTitle: w.examTitle,
              topicId: w.question.subjectId });
            state.errors = rankErrors((state.errors || []).filter(function (x) { return x.id !== rec.id; }).concat(rec));
            save();
            line(row, 'سُجل: ' + rec.causeAr + ' · ثقة ' + CONFIDENCE_GRADES[g].ar + ' — حدّث الصفحة لرؤيته في الدفتر وتحويله لبطاقة.', 'small muted');
          }, 'ghost'));
        });
        c.append(row);
      });
    } else line(c, 'لا أخطاء امتحانات مسجلة بعد؛ حل امتحانًا وستظهر أخطاؤه هنا للتصنيف بنقرة.', 'small muted');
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
    mountHighlightCloze(host, data, state, save);
  }
  function mountHighlightCloze(host, data, state, save) {
    var c = card('Cloze من التظليل بضغطة',
      'يقترح فراغات حتميًا بلا AI من نص تظليلاتك (قيم ووحدات ومصطلحات وتعريفات)، تعدّلها ثم تحفظها بطاقات FSRS بمرجع المستند والصفحة.');
    var area = document.createElement('textarea');
    area.placeholder = 'الصق نص تظليل هنا، أو اختر من تظليلاتك بالأسفل';
    area.setAttribute('aria-label', 'نص التظليل'); area.rows = 3;
    var out = el('div'), picked = null;
    function propose(text, hl, doc) {
      picked = { hl: hl || {}, doc: doc || null };
      var r = highlightToCloze(text);
      area.value = r.clozeText;
      out.textContent = '';
      line(out, r.valid ? 'اقتراح: ' + r.terms.map(function (t) { return t.term + ' (' + t.why + ')'; }).join(' · ') + ' — ' + r.note
        : r.reason, 'small muted');
    }
    c.append(area, btn('اقترح فراغات', function () { propose(area.value, picked && picked.hl, picked && picked.doc); }, 'ghost'),
      btn('احفظ بطاقات Cloze', function () {
        var deck = arr(data.decks).find(function (d) { return d.name === 'تظليلات'; }) ||
          { id: 'deck-hl-' + hash('highlights'), name: 'تظليلات', parentId: null, created: Date.now() };
        var made = clozeCardsFromHighlight({ clozeText: area.value, highlight: picked && picked.hl,
          docId: picked && picked.doc && picked.doc.id, docName: picked && picked.doc && picked.doc.name, deckId: deck.id });
        if (!made.valid) { line(out, made.reason, 'small'); return; }
        var fresh = made.cards.filter(function (x) {
          return !arr(data.cards).some(function (y) { return y.dedupeKey === x.dedupeKey; });
        });
        if (!fresh.length) { line(out, 'هذه البطاقات موجودة أصلًا — لم تُكرر.', 'small muted'); return; }
        fresh.forEach(function (x) { x.id = 'card-' + hash(x.dedupeKey); });
        putRecord('decks', deck).then(function () {
          return Promise.all(fresh.map(function (x) { return putRecord('cards', x); }));
        }).then(function (oks) {
          if (oks.every(Boolean)) { data.cards = arr(data.cards).concat(fresh);
            line(out, 'حُفظت ' + fresh.length + ' بطاقة Cloze بمرجعها في مجموعة «تظليلات».', 'small'); }
          else line(out, 'تعذر حفظ بعض البطاقات.', 'small');
        });
      }), out);
    var shown = 0;
    arr(data.documents).forEach(function (doc) {
      arr(doc.highlights).forEach(function (hl) {
        if (!trim(hl.text) || shown >= 8) return; shown++;
        var row = el('div', 'row wrap gap-s');
        row.append(el('span', 'grow small', trim(hl.text).slice(0, 90) + (hl.page != null ? ' · ص' + hl.page : '')),
          btn('Cloze', function () { propose(hl.text, hl, doc); }, 'ghost'));
        c.append(row);
      });
    });
    if (!shown) line(c, 'لا تظليلات محفوظة بعد؛ ظلّل في قارئ PDF أو الصق نصًا بالأعلى.', 'small muted');
    host.append(c);
  }
  function mountLabs(host, ctx, state, save) {
    var chunks = citedChunks(ctx && ctx.chunks);
    var mech = mechanismLab(chunks), integ = integrationLab(chunks);
    var c = card('مختبرات المصدر داخل Studio/السبورة', 'آليات وربط علوم وتفسير بيانات من مقاطع موثقة فقط؛ لا محاكاة فسيولوجية ولا اعتماد طبي.');
    line(c, 'مختبر الآليات: ' + (mech.valid ? mech.steps.length + ' خطوات موثقة' : 'يلزم 3 خطوات موثقة على الأقل'));
    mech.steps.forEach(function (s, i) {
      var p = line(c, (i + 1) + '. ' + (i === 0 ? s.text : 'خطوة مخفية — استرجعها ثم اكشف') + ' ', 'small');
      p.append(citeNode(s.citation));
      if (i > 0) p.append(btn('اكشف', function () {
        p.textContent = (i + 1) + '. ' + s.text + ' '; p.append(citeNode(s.citation));
      }, 'ghost'));
    });
    line(c, mech.disclaimer, 'small muted');
    line(c, 'مختبر الربط والمقارنة:');
    integ.fields.forEach(function (f) {
      var p = line(c, f.label + ': ' + (f.text || 'مفقود من المصدر') + ' · ' + f.status + ' ', 'small muted');
      if (f.citation) p.append(citeNode(f.citation));
    });
    var dataInput = document.createElement('textarea'); dataInput.placeholder = 'الصق قيمًا ووحدات ومحاور، مثال: 120 130 125 mmHg'; dataInput.setAttribute('aria-label', 'بيانات للرسم');
    var claim = document.createElement('input'); claim.placeholder = 'ادعاؤك عن البيانات'; claim.setAttribute('aria-label', 'ادعاء البيانات');
    var out = el('div');
    c.append(dataInput, claim, btn('فسّر البيانات بحدودها', function () {
      var r = dataLab({ text: dataInput.value, claim: claim.value, citation: chunks[0] && chunks[0].citation });
      out.textContent = ''; line(out, 'قيم: ' + r.values.join('، ') + ' ' + r.unit + ' · اتجاه: ' + r.trend + ' · ' + r.conclusionLimit +
        (r.overclaim ? ' · تحذير: ادعاء يتجاوز البيانات' : ''));
    }), out);
    host.append(c);
    mountStudioTools(host, state, save);
  }
  function mountStudioTools(host, state, save) {
    /* Presenter */
    var c = card('وضع مقدم الشرائح',
      'سطر لكل شريحة والملاحظات بعد |. عرض كبير مع الشريحة التالية والملاحظات ومؤقت؛ الأسهم/المسافة للتنقل وEsc للخروج.');
    var outline = document.createElement('textarea'); outline.rows = 4;
    outline.placeholder = 'عنوان الشريحة | ملاحظات المقدم\nالشريحة الثانية | …';
    outline.setAttribute('aria-label', 'مخطط الشرائح');
    if (state.presenterOutline) outline.value = state.presenterOutline;
    var stage = el('div'), pOut = el('div');
    c.append(outline, btn('▶ ابدأ العرض', function () {
      state.presenterOutline = outline.value; save();
      var session = presenterSession({ outline: outline.value });
      pOut.textContent = ''; stage.textContent = '';
      if (!session.valid) { line(pOut, session.reason, 'small'); return; }
      var started = Date.now(), timer = line(stage, '', 'small muted');
      var iv = setInterval(function () {
        timer.textContent = 'المؤقت: ' + formatTimestamp((Date.now() - started) / 1000);
      }, 1000);
      var view = el('div'); stage.append(view);
      function draw() {
        view.textContent = '';
        line(view, 'شريحة ' + session.slide.index + '/' + session.total + ' · ' + session.progress + '%', 'small muted');
        var h = el('h2', '', session.slide.title); h.dir = 'auto'; view.append(h);
        if (session.slide.body) line(view, session.slide.body);
        if (session.slide.notes) line(view, 'ملاحظات: ' + session.slide.notes, 'small muted');
        line(view, session.next ? 'التالي: ' + session.next.title : 'آخر شريحة', 'small muted');
        view.append(btn('السابق', function () { session = presenterMove(session, -1); draw(); }, 'ghost'),
          btn('التالي', function () { session = presenterMove(session, 1); draw(); }));
      }
      stage.tabIndex = 0; stage.setAttribute('aria-label', 'مسرح العرض');
      stage.onkeydown = function (e) {
        if (e.key === 'ArrowLeft' || e.key === ' ') { session = presenterMove(session, 1); draw(); e.preventDefault(); }
        else if (e.key === 'ArrowRight') { session = presenterMove(session, -1); draw(); }
        else if (e.key === 'Escape') { clearInterval(iv); stage.textContent = ''; }
      };
      draw(); stage.focus();
      if (stage.requestFullscreen) stage.requestFullscreen().catch(function () {});
    }), stage, pOut);
    host.append(c);
    /* Editable transcript timestamps */
    var tc = card('تفريغ بطوابع زمنية قابلة للتحرير',
      'الصق أسطرًا بصيغة [mm:ss] نص، عدّل أي طابع، وسيتحقق من الترتيب الزمني ويصدّر النص المصحح للنسخ.');
    var tArea = document.createElement('textarea'); tArea.rows = 5;
    tArea.placeholder = '[00:05] بداية الشرح\n[01:20] النقطة الثانية';
    tArea.setAttribute('aria-label', 'نص التفريغ بطوابعه');
    var tOut = el('div'), rowsBox = el('div');
    tc.append(tArea, btn('حلّل الطوابع', function () {
      var parsed = parseTranscript(tArea.value);
      tOut.textContent = ''; rowsBox.textContent = '';
      if (!parsed.valid) { line(tOut, 'لا أسطر بطوابع صالحة [mm:ss].', 'small'); return; }
      if (parsed.errors.length) line(tOut, 'أسطر لم تُفهم: ' + parsed.errors.map(function (e) { return e.line; }).join('، '), 'small muted');
      var inputs = parsed.segments.map(function (s) {
        var row = el('div', 'row wrap gap-s');
        var inp = document.createElement('input'); inp.value = formatTimestamp(s.startSec);
        inp.style.width = '6em'; inp.setAttribute('aria-label', 'طابع زمني');
        row.append(inp, el('span', 'grow small', s.text.slice(0, 100))); rowsBox.append(row);
        return inp;
      });
      rowsBox.append(btn('تحقق وصدّر المصحح', function () {
        var edits = {}; inputs.forEach(function (inp, i) { edits[i] = inp.value; });
        var r = retimeTranscript(parsed.segments, edits);
        tOut.textContent = '';
        if (!r.valid) { r.problems.forEach(function (p) { line(tOut, '⚠ ' + p.reason, 'small'); }); return; }
        var exp = document.createElement('textarea'); exp.rows = 5; exp.value = r.text;
        exp.setAttribute('aria-label', 'التفريغ المصحح');
        tOut.append(exp, btn('انسخ المصحح', function () {
          if (navigator.clipboard) navigator.clipboard.writeText(r.text);
          line(tOut, 'نُسخ التفريغ المصحح.', 'small muted');
        }, 'ghost'));
      }));
    }, 'ghost'), rowsBox, tOut);
    host.append(tc);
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
      [['again', 'من جديد'], ['hard', 'صعب'], ['good', 'جيد'], ['easy', 'سهل']].forEach(function (pair) {
        c.append(btn(pair[1], function () { state.spotter = gradeSpotter(state.spotter || {}, current.id, pair[0]); save(); line(c, 'سُجلت جدولة FSRS محلية: ' + pair[1], 'small muted'); }, 'ghost'));
      });
    } else line(c, 'لا كتالوج BodyParts3D متاح بعد.', 'small muted');
    var file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.setAttribute('aria-label', 'صورة محلية للمحطة');
    var img = document.createElement('img'); img.alt = 'صورة محلية مخفية الاسم'; img.style.maxWidth = '100%'; img.hidden = true;
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      img.src = URL.createObjectURL(f); img.hidden = false; line(c, 'الصورة محلية في هذه الجلسة فقط ولم تُرفع.', 'small muted');
    });
    c.append(file, img); host.append(c);
    mountOcclusion(host, data, state, save);
  }
  function downscaleToDataUrl(source, done) {
    var img = new Image();
    img.onload = function () {
      var scale = Math.min(1, 900 / Math.max(1, img.naturalWidth));
      var cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * scale); cv.height = Math.round(img.naturalHeight * scale);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      done(cv.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = function () { done(null); };
    img.src = source;
  }
  function mountOcclusion(host, data, state, save) {
    var c = card('إخفاء صورة من لقطة 3D (Image Occlusion)',
      'التقط لقطة من النموذج أعلاه (زر 📸) ثم حمّلها هنا، أو اختر صورة محلية. اسحب مستطيلات فوق الأسماء/الأجزاء، سمِّ كل مستطيل، واحفظ بطاقة FSRS: الوجه مخفي والظهر مكشوف مع إسناد BodyParts3D. كل شيء محلي.');
    var wrap = el('div', 'apex-occ-wrap'); wrap.style.touchAction = 'none'; wrap.style.cursor = 'crosshair';
    var img = document.createElement('img'); img.alt = 'لقطة للإخفاء'; img.style.maxWidth = '100%'; img.hidden = true;
    var overlay = el('div'); overlay.style.cssText = 'position:absolute;inset:0;';
    wrap.append(img, overlay);
    var rects = [], dataUrl = null, drag = null;
    var list = el('div'), out = el('div');
    var titleInp = document.createElement('input'); titleInp.placeholder = 'سؤال البطاقة: ما الأجزاء المخفية؟';
    titleInp.setAttribute('aria-label', 'سؤال بطاقة الإخفاء');
    function drawRects() {
      overlay.textContent = ''; list.textContent = '';
      rects.forEach(function (r, i) {
        var m = el('div', '', (i + 1) + '؟');
        m.style.cssText = 'position:absolute;background:rgba(31,36,48,.94);color:#fff;display:flex;align-items:center;justify-content:center;border-radius:6px;left:' +
          (r.x * 100) + '%;top:' + (r.y * 100) + '%;width:' + (r.w * 100) + '%;height:' + (r.h * 100) + '%;';
        overlay.append(m);
        var row = el('div', 'row wrap gap-s');
        var lab = document.createElement('input'); lab.placeholder = 'اسم الجزء ' + (i + 1); lab.value = r.label || '';
        lab.setAttribute('aria-label', 'اسم الجزء المخفي ' + (i + 1));
        lab.addEventListener('input', function () { rects[i].label = lab.value; });
        row.append(el('span', 'chip', String(i + 1)), lab, btn('حذف', function () { rects.splice(i, 1); drawRects(); }, 'ghost'));
        list.append(row);
      });
    }
    function pos(e) {
      var b = wrap.getBoundingClientRect();
      return { x: clamp((e.clientX - b.left) / Math.max(1, b.width), 0, 1),
        y: clamp((e.clientY - b.top) / Math.max(1, b.height), 0, 1) };
    }
    wrap.addEventListener('pointerdown', function (e) { if (!dataUrl) return; drag = pos(e); wrap.setPointerCapture(e.pointerId); });
    wrap.addEventListener('pointerup', function (e) {
      if (!drag) return; var p = pos(e);
      var r = normalizeRect({ x: Math.min(drag.x, p.x), y: Math.min(drag.y, p.y),
        w: Math.abs(p.x - drag.x), h: Math.abs(p.y - drag.y), label: '' });
      drag = null;
      if (r.w > 0.03 && r.h > 0.03) { rects.push(r); drawRects(); }
    });
    function setImage(url, note) {
      downscaleToDataUrl(url, function (small) {
        if (!small) { line(out, 'تعذر قراءة الصورة.', 'small'); return; }
        dataUrl = small; img.src = small; img.hidden = false; rects = []; drawRects();
        line(out, note + ' اسحب مستطيلات فوق ما تريد إخفاءه.', 'small muted');
      });
    }
    var file2 = document.createElement('input'); file2.type = 'file'; file2.accept = 'image/*';
    file2.setAttribute('aria-label', 'صورة محلية للإخفاء');
    file2.addEventListener('change', function () {
      var f = file2.files && file2.files[0]; if (f) setImage(URL.createObjectURL(f), 'صورة محلية جاهزة.');
    });
    c.append(btn('حمّل آخر لقطة 3D', function () {
      var snap = global.__apexLast3dSnapshot;
      if (!snap || !snap.data) { line(out, 'لا لقطة بعد: اضغط 📸 التقط صورة من النموذج أولًا، ثم عد هنا.', 'small'); return; }
      setImage(URL.createObjectURL(new Blob([snap.data], { type: snap.mime || 'image/png' })), 'لقطة 3D جاهزة.');
    }, 'ghost'), file2, wrap, titleInp, list,
      btn('احفظ بطاقة إخفاء FSRS', function () {
        var deck = arr(data.decks).find(function (d) { return d.name === 'إخفاء الصور'; }) ||
          { id: 'deck-occ-' + hash('image-occlusion'), name: 'إخفاء الصور', parentId: null, created: Date.now() };
        var made = occlusionCard({ imageDataUrl: dataUrl, rects: rects, title: titleInp.value, deckId: deck.id });
        if (!made.valid) { line(out, made.reason, 'small'); return; }
        if (arr(data.cards).some(function (x) { return x.dedupeKey === made.card.dedupeKey; })) {
          line(out, 'هذه البطاقة موجودة أصلًا — لم تُكرر.', 'small muted'); return;
        }
        made.card.id = 'card-' + hash(made.card.dedupeKey);
        putRecord('decks', deck).then(function () { return putRecord('cards', made.card); }).then(function (ok) {
          if (ok) { data.cards = arr(data.cards).concat(made.card);
            line(out, 'حُفظت بطاقة الإخفاء في مجموعة «إخفاء الصور» وستظهر في مراجعة FSRS.', 'small'); }
          else line(out, 'تعذر الحفظ محليًا.', 'small');
        });
      }), out);
    host.append(c);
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
    mountOfflineQuiz(host, data, state, save);
  }
  function mountOfflineQuiz(host, data, state, save) {
    var c = card('اختبار أوفلاين بلا AI',
      'أسئلة من أخطاء امتحاناتك وبطاقاتك فقط؛ المشتتات من إجابات بطاقاتك الأخرى. لا AI ولا إنترنت ولا محتوى جديد. أخطاؤك هنا تدخل دفتر الأخطاء.');
    var out = el('div');
    function start(seed) {
      var weak = examWeakness(data.attempts, data.questions);
      var quiz = buildOfflineQuiz({ cards: data.cards, examWeak: weak.items, count: 10, seed: seed });
      var saved = isObj(state.offlineQuiz) && state.offlineQuiz.seed === seed ? state.offlineQuiz : { seed: seed, answers: {} };
      out.textContent = '';
      if (!quiz.total) { line(out, quiz.emptyReason, 'small muted'); return; }
      line(out, 'أسئلة: ' + quiz.total + ' · أخطاء امتحانات ' + quiz.sources.examErrors +
        ' · بطاقات ' + quiz.sources.cards + ' · فراغات ' + quiz.sources.cloze + ' · ' + quiz.disclaimer, 'small muted');
      var score = line(out, '', 'small');
      function drawScore() {
        var g = gradeOfflineQuiz(quiz, saved.answers);
        score.textContent = 'تقدمك: ' + g.answered + '/' + g.total + ' · صحيح ' + g.correct +
          (g.done ? ' · انتهت الجولة ✓' : '');
      }
      quiz.items.forEach(function (q, qi) {
        var row = el('div');
        line(row, (qi + 1) + '. ' + q.stem);
        var ql = line(row, q.label + ' ', 'small muted');
        if (q.citation) ql.append(citeNode(q.citation));
        var fb = el('div');
        q.options.forEach(function (opt, oi) {
          var b = btn(opt, function () {
            saved.answers[q.id] = oi; state.offlineQuiz = saved; save();
            var ok = oi === q.correctIndex;
            fb.textContent = '';
            line(fb, ok ? 'صحيح ✓' : 'خطأ — الصحيح: ' + q.options[q.correctIndex], 'small');
            if (q.explanation) line(fb, q.explanation, 'small muted');
            if (!ok) {
              var rec = recordError({ refId: q.id, questionId: q.id, title: q.stem,
                cause: 'knowledge', confidenceGrade: 'mid', correct: false, citation: q.citation });
              state.errors = rankErrors((state.errors || []).filter(function (x) { return x.id !== rec.id; }).concat(rec));
              save(); line(fb, 'سُجل في دفتر الأخطاء للتصنيف والتحويل لبطاقة.', 'small muted');
            }
            drawScore();
          }, 'ghost');
          row.append(b);
        });
        if (saved.answers[q.id] != null)
          line(fb, Number(saved.answers[q.id]) === q.correctIndex ? 'أجبت سابقًا: صحيح ✓' : 'أجبت سابقًا: خطأ — الصحيح: ' + q.options[q.correctIndex], 'small muted');
        row.append(fb); out.append(row);
      });
      drawScore();
    }
    var todaySeed = 'quiz-' + new Date().toISOString().slice(0, 10);
    c.append(btn('▶ اختبار اليوم (10 أسئلة)', function () { start(todaySeed); }),
      btn('جولة جديدة', function () { start('quiz-' + Date.now()); }, 'ghost'), out);
    if (isObj(state.offlineQuiz) && state.offlineQuiz.seed) start(state.offlineQuiz.seed);
    host.append(c);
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
    var offBox = el('div'); c.append(offBox);
    (function () {
      function has(url) {
        if (!window.caches || !caches.match) return Promise.resolve(null);
        return caches.match(url, { ignoreSearch: true }).then(function (r) { return !!r; }).catch(function () { return null; });
      }
      Promise.all([has('./index.html'), has('./pdfjs-src.js'), has('./apex-quality.js'), has('./apex-studio.js')])
        .then(function (hits) {
          var persistedP = navigator.storage && navigator.storage.persisted
            ? navigator.storage.persisted().catch(function () { return null; }) : Promise.resolve(null);
          return persistedP.then(function (persisted) {
            var r = offlineReadiness({ shellCached: hits[0], pdfCached: hits[1], qualityCached: hits[2],
              studioCached: hits[3], persisted: persisted,
              swActive: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
              online: navigator.onLine });
            offBox.textContent = '';
            line(offBox, 'جاهزية الأوفلاين: ' + r.ready + '/' + r.total + ' (' + r.score + '%)' +
              (r.online ? ' · متصل الآن' : ' · غير متصل الآن'));
            r.items.forEach(function (it) {
              line(offBox, (it.state === 'ready' ? '✓ ' : (it.state === 'missing' ? '○ ' : '? ')) +
                it.labelAr + (it.detail ? ' — ' + it.detail : ''), 'small muted');
            });
          });
        }).catch(function () { line(offBox, 'تعذّر قياس جاهزية الأوفلاين على هذا الجهاز.', 'small muted'); });
    })();
    c.append(btn('اطلب التخزين الدائم', function () {
      if (!navigator.storage || !navigator.storage.persist) { line(c, 'المتصفح لا يدعم طلب التخزين الدائم.', 'small muted'); return; }
      navigator.storage.persist().then(function (ok) { line(c, ok ? 'وافق المتصفح على التخزين الدائم.' : 'رفض المتصفح أو لم يضمن الديمومة؛ النسخ الاحتياطي ضروري.', 'small muted'); });
    }, 'ghost'), btn('سجّل أنني صدّرت الآن', function () { state.lastExportAt = Date.now(); save(); draw({}); }, 'ghost'));
    host.append(c);
  }
  /* Offline readiness checklist (v5.163): one honest view of what works
   * with no connection. Input is measured state only (cache hits, counts);
   * unknown stays 'unknown', never claimed ready. Pure + testable. */
  function offlineReadiness(input) {
    input = isObj(input) ? input : {};
    function item(id, ar, en, state, detail) {
      return { id: id, labelAr: ar, labelEn: en,
        state: state === true ? 'ready' : (state === false ? 'missing' : 'unknown'),
        detail: detail || '' };
    }
    var lec = isObj(input.lectures) ? input.lectures : {};
    var ana = isObj(input.anatomy) ? input.anatomy : {};
    // NaN/Infinity counts are unknown, never "missing" with a NaN detail.
    function num(v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? v : null; }
    var anaDown = num(ana.downloaded), anaTotal = num(ana.total);
    var lecReady = num(lec.ready), lecTotal = num(lec.total);
    var items = [
      item('shell', 'هيكل التطبيق (index + الوحدات الأساسية)', 'App shell', input.shellCached),
      item('pdf', 'قارئ PDF (pdfjs)', 'PDF reader (pdfjs)', input.pdfCached,
        input.pdfCached === false ? 'يُحمَّل عند أول فتح PDF باتصال' : ''),
      item('quality', 'البحث والبطاقات (apex-quality)', 'Search & cards module', input.qualityCached),
      item('studio', 'استوديو الشرائح (apex-studio)', 'Slide studio module', input.studioCached),
      item('anatomy', 'أنظمة التشريح BodyParts3D المحمّلة', 'Downloaded BodyParts3D systems',
        anaDown != null ? anaDown > 0 : null,
        anaDown != null ? Math.min(anaDown, anaTotal != null ? anaTotal : anaDown)
          + (anaTotal != null ? '/' + anaTotal : '') : ''),
      item('lectures', 'المحاضرات الصوتية الجاهزة أوفلاين', 'Offline-ready audio lectures',
        lecReady != null && lecTotal != null && lecTotal > 0 ? lecReady >= lecTotal : null,
        lecReady != null ? Math.min(lecReady, lecTotal != null ? lecTotal : lecReady)
          + '/' + (lecTotal || 0) : ''),
      item('persisted', 'تخزين دائم (لا يحذفه المتصفح)', 'Persistent storage', input.persisted),
      item('sw', 'عامل الخدمة (Service Worker) نشط', 'Service worker active', input.swActive)
    ];
    var ready = items.filter(function (i) { return i.state === 'ready'; }).length;
    var missing = items.filter(function (i) { return i.state === 'missing'; }).map(function (i) { return i.id; });
    return { items: items, ready: ready, total: items.length, missing: missing,
      score: Math.round((ready / items.length) * 100),
      online: input.online === true, allReady: missing.length === 0 && ready === items.length };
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

  var api = { VERSION: VERSION, ERROR_CAUSES: ERROR_CAUSES, ERROR_CAUSE_AR: ERROR_CAUSE_AR,
    CONFIDENCE_GRADES: CONFIDENCE_GRADES, normalizeCause: normalizeCause, normalizeConfidence: normalizeConfidence,
    buildTodaySession: buildTodaySession, examWeakness: examWeakness, todaySessionPlan: todaySessionPlan,
    completeSessionItem: completeSessionItem, recordError: recordError, classifyError: classifyError,
    correctAnswerText: correctAnswerText, errorToCard: errorToCard, anatomyTouchCard: anatomyTouchCard,
    rankErrors: rankErrors,
    calibration: calibration, undoError: undoError, systemTags: systemTags, buildCurriculumMap: buildCurriculumMap,
    mechanismLab: mechanismLab, checkMechanismOrder: checkMechanismOrder, integrationLab: integrationLab,
    dataLab: dataLab, spotterPlan: spotterPlan, gradeSpotter: gradeSpotter, caseTrainer: caseTrainer,
    interleavedExam: interleavedExam, examReport: examReport, trustAudit: trustAudit,
    examLoadSimulator: examLoadSimulator, backlogReliefPlan: backlogReliefPlan,
    applyReliefToCards: applyReliefToCards, undoRelief: undoRelief,
    normalizeRect: normalizeRect, occlusionCard: occlusionCard,
    highlightToCloze: highlightToCloze, clozeCardsFromHighlight: clozeCardsFromHighlight,
    buildOfflineQuiz: buildOfflineQuiz, gradeOfflineQuiz: gradeOfflineQuiz,
    presenterSession: presenterSession, presenterMove: presenterMove,
    formatTimestamp: formatTimestamp, parseTimestamp: parseTimestamp,
    parseTranscript: parseTranscript, retimeTranscript: retimeTranscript,
    citeLabel: citeLabel, citationTarget: citationTarget, offlineReadiness: offlineReadiness,
    loadState: loadState, saveState: saveState, mount: mount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.ApexDecisive = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
