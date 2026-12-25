/* APEX 27 — Teacher front (Astra attack): local teacher engine (staging).
   Pure functions: no DOM, no network, no Gemini. Safe local alternatives
   for every Gemini-dependent teacher path, plus Gate hardening fixes.
   Loads in Node (module.exports) and in the browser (window.ApexTeacherLocal).
   Gemini-dependent features stay UNAVAILABLE/UNPROVEN until Fariss's new
   key + approval; nothing here pretends otherwise. */
(function () {
  'use strict';
  var DAY = 86400000;
  function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) : s; }
  function byteLen(s) { return new TextEncoder().encode(s).length; }
  function ymdOf(ts) { var d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function stripTags(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }

  /* ---------- FIX T1: snapshot hard cap ----------
     Bridge shapeSnapshot (apex-bridge.js:583) passes stats7/nextExam raw;
     its shrink loop breaks at array minimums, so a large stats7 yields
     >4096 bytes (probed: 9086). This version guarantees the cap: stats7 is
     rebuilt from known numeric fields only, nextExam fields are clipped,
     and a final guard drops optional fields until under cap. */
  function shapeSnapshotFixed(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var rows = function (v) { return (Array.isArray(v) ? v : []).filter(function (x) { return x && typeof x === 'object'; }); };
    var num = function (v) { return (typeof v === 'number' && isFinite(v)) ? v : 0; };
    var s7 = raw.stats7 && typeof raw.stats7 === 'object' ? raw.stats7 : {};
    var ne = raw.nextExam && typeof raw.nextExam === 'object' ? raw.nextExam : null;
    var snap = {
      due: num(raw.due),
      dueTop15: rows(raw.dueTop).slice(0, 15).map(function (c) { return { f: clip(stripTags(c.front), 60), d: clip(c.deck || '', 30) }; }),
      weak: rows(raw.weak).slice(0, 5).map(function (w) { return { t: clip(w.topic || '', 40), acc: Math.round(num(w.acc) * 100), n: num(w.n) }; }),
      mistakes15: rows(raw.mistakes).slice(0, 15).map(function (m) { return { q: clip(stripTags(m.q), 80) }; }),
      stats7: { days: num(s7.days), reviews: num(s7.reviews), attempts: num(s7.attempts),
        avgScorePct: (typeof s7.avgScorePct === 'number' && isFinite(s7.avgScorePct)) ? s7.avgScorePct : null,
        tasksDone: num(s7.tasksDone), tasksTotal: num(s7.tasksTotal) },
      nextExam: ne ? { title: clip(ne.title || '', 60), date: clip(ne.date || '', 10), days: num(ne.days) } : null
    };
    while (byteLen(JSON.stringify(snap)) > 4096) {
      if (snap.dueTop15.length > 3) snap.dueTop15.pop();
      else if (snap.mistakes15.length > 3) snap.mistakes15.pop();
      else if (snap.weak.length > 2) snap.weak.pop();
      else if (snap.dueTop15.length) snap.dueTop15.pop();
      else if (snap.mistakes15.length) snap.mistakes15.pop();
      else if (snap.weak.length) snap.weak.pop();
      else { snap.stats7 = {}; snap.nextExam = null; break; }
    }
    return snap;
  }

  /* ---------- Daily report from real activity (local, no Gemini) ----------
     FIX T2 vs bridge renderReport (apex-bridge.js:2299): no stale
     «قراءة/سبورة» (whiteboard removed by owner), no invented fallback
     topic («الموسكلو») when there is no weak data — says so honestly. */
  function buildDailyReport(activity, now) {
    activity = activity || {};
    var snap = shapeSnapshotFixed(activity.snapshot || {});
    var tasks = Array.isArray(activity.tasks) ? activity.tasks : [];
    var reviews = Array.isArray(activity.reviews) ? activity.reviews : [];
    var t = now || Date.now(), today = ymdOf(t), yest = ymdOf(t - DAY);
    var estMin = snap.due > 0 ? Math.max(1, Math.round(snap.due * 0.4)) : 0;
    var yTasks = tasks.filter(function (k) { return k && k.date === yest; });
    var yDone = yTasks.filter(function (k) { return k.done; }).length;
    var yRevs = reviews.filter(function (x) { return x && ymdOf(x.ts) === yest; }).length;
    var tRevs = reviews.filter(function (x) { return x && ymdOf(x.ts) === today; }).length;
    var lines = [];
    lines.push('📋 تقرير اليوم');
    lines.push(snap.due > 0 ? ('بطاقات مستحقة: ' + snap.due + ' (≈' + estMin + ' دقيقة)') : 'لا بطاقات مستحقة الآن');
    lines.push('أمس: مهام ' + yDone + '/' + yTasks.length + ' · مراجعات ' + yRevs + ' · اليوم حتى الآن: مراجعات ' + tRevs);
    lines.push('أضعف المواضيع: ' + (snap.weak.length ? snap.weak.map(function (w) { return w.t + ' ' + w.acc + '% (' + w.n + ' محاولة)'; }).join(' · ') : 'لا بيانات كافية بعد — راجع بطاقات أو حلّ امتحانًا أولًا'));
    lines.push(snap.nextExam ? ('الامتحان القادم: ' + snap.nextExam.title + ' — بعد ' + snap.nextExam.days + ' يوم (' + snap.nextExam.date + ')') : 'لم يُضبط تاريخ امتحان في المخطط بعد');
    var plan = [];
    if (snap.due > 0) plan.push('مراجعة المستحقة ' + estMin + 'د');
    if (snap.weak.length) plan.push('أسئلة على ' + snap.weak[0].t + ' ٢٥د');
    plan.push('درس موجّه أو قراءة مركزة ٢٠د');
    lines.push('خطة اليوم: ' + plan.map(function (p, i) { return (i + 1) + ') ' + p; }).join(' '));
    return { lines: lines, text: lines.join('\n'), due: snap.due, estMin: estMin,
      yesterday: { tasksDone: yDone, tasksTotal: yTasks.length, reviews: yRevs },
      todayReviews: tRevs, weak: snap.weak, nextExam: snap.nextExam, source: 'local' };
  }

  /* ---------- Local extractive cards from a lesson (no Gemini) ----------
     Lesson shape: { title, sections: [{ title, text, page }] }.
     Mirrors index localCardsFromText (index.html:15922) scoring, with
     page citations preserved; output is labeled local extractive. */
  function lessonUnits(lesson) {
    var units = [];
    ((lesson && lesson.sections) || []).forEach(function (s) {
      String((s && s.text) || '').split(/(?<=[.!؟\n])\s+/).forEach(function (sent) {
        var t = stripTags(sent);
        if (t.length >= 25 && t.length <= 420) units.push({ t: t, page: (s && s.page) || null, section: (s && s.title) || '' });
      });
    });
    return units;
  }
  function scoreUnit(t) {
    var score = 0;
    if (/[:：]/.test(t)) score += 3;
    if (/\b(is|are|means|defined as|consists of|causes|leads to)\b/i.test(t)) score += 3;
    if (/(هو|هي|يعني|يتكون|يؤدي|يسبب|تعريف)/.test(t)) score += 3;
    if (/\d/.test(t)) score += 1;
    if (t.length >= 60 && t.length <= 220) score += 1;
    return score;
  }
  function localCardsFromLesson(lesson, n) {
    n = Math.max(1, Math.min(50, n || 10));
    var scored = lessonUnits(lesson).map(function (u) { return { u: u, score: scoreUnit(u.t) }; })
      .sort(function (a, b) { return b.score - a.score; });
    var seen = {}, cards = [];
    for (var i = 0; i < scored.length && cards.length < n; i++) {
      var u = scored[i].u, key = u.t.slice(0, 80);
      if (seen[key]) continue; seen[key] = 1;
      var colon = u.t.match(/^([^:：]{2,60})[:：]\s*(.+)$/);
      var front = colon ? ('ما المقصود بـ«' + colon[1].trim() + '»؟')
        : ('ما النقطة الأساسية في: ' + u.t.split(/\s+/).slice(0, 6).join(' ') + '…؟');
      cards.push({ front: front, back: u.t + (u.page ? '\n[صفحة ' + u.page + ']' : ''),
        sourceRefs: u.page ? [{ id: 'P' + u.page, title: (lesson && lesson.title) || 'source', page: u.page }] : [],
        citationStatus: u.page ? 'page-verified-from-source' : 'no-source-refs', local: true });
    }
    cards.local = true;
    return cards;
  }

  /* ---------- NEW: local questions from a lesson (no Gemini) ----------
     Cloze MCQ: blank the defined term (text before ':'), distractors are
     other defined terms from the SAME lesson (never invented facts).
     Output matches Gate validateExam item shape (4 options, answer_idx).
     Deterministic: option order rotates by item index (no RNG). */
  function localQuestionsFromLesson(lesson, n) {
    n = Math.max(1, Math.min(40, n || 10));
    var defs = [];
    lessonUnits(lesson).forEach(function (u) {
      var m = u.t.match(/^([^:：]{2,60})[:：]\s*(.+)$/);
      if (m) defs.push({ term: m[1].trim(), def: m[2].trim(), page: u.page, section: u.section });
    });
    var items = [];
    for (var i = 0; i < defs.length && items.length < n; i++) {
      var d = defs[i];
      var distract = [];
      for (var j = 1; j < defs.length && distract.length < 3; j++) {
        var cand = defs[(i + j) % defs.length].term;
        if (cand !== d.term && distract.indexOf(cand) < 0) distract.push(cand);
      }
      if (distract.length < 3) continue; /* not enough same-lesson terms: skip, never invent */
      var opts = distract.slice(); opts.splice(i % 4, 0, d.term);
      items.push({ q: 'أي مصطلح يناسبه التعريف التالي؟ «' + clip(d.def, 220) + '»',
        options: opts, answer_idx: i % 4,
        explanation: d.term + ': ' + clip(d.def, 300) + (d.page ? ' [صفحة ' + d.page + ']' : ''),
        sourcePage: d.page || null, local: true });
    }
    return { items: items, local: true,
      note: items.length ? 'أسئلة محلية استخلاصية من الدرس نفسه — راجعها قبل الاعتماد' : 'الدرس لا يحتوي تعريفات كافية لبناء أسئلة محلية دون اختراع' };
  }

  /* ---------- NEW: local 14-day plan (no Gemini) ----------
     Output passes bridge validatePlan: ≤14 days, 1–8 blocks/day,
     types cards|mcq|read, minutes 5–180, real dates. Weak topics rotate
     first; due-card review daily; spaced re-tests at 1/2/4/7/14. */
  function buildPlan14(snapRaw, todayYmd, opts) {
    opts = opts || {};
    var snap = shapeSnapshotFixed(snapRaw || {});
    var days = Math.max(1, Math.min(14, opts.days || 14));
    var base = new Date((todayYmd || ymdOf(Date.now())) + 'T00:00:00').getTime();
    var weakTopics = snap.weak.map(function (w) { return w.t; });
    var out = [];
    for (var d = 0; d < days; d++) {
      var blocks = [];
      var dueMin = snap.due > 0 ? Math.max(10, Math.min(60, Math.round(snap.due * 0.4))) : 15;
      blocks.push({ type: 'cards', min: dueMin, topic: 'مراجعة البطاقات المستحقة' });
      var topic = weakTopics.length ? weakTopics[d % weakTopics.length] : (opts.topic || '');
      blocks.push({ type: 'mcq', min: 25, topic: topic ? ('أسئلة: ' + topic) : 'أسئلة على درس اليوم' });
      if ([0, 1, 3, 6, 13].indexOf(d) >= 0 && topic) blocks.push({ type: 'read', min: 20, topic: 'إعادة قراءة: ' + topic });
      else blocks.push({ type: 'read', min: 20, topic: opts.topic ? ('قراءة: ' + opts.topic) : 'قراءة درس جديد' });
      if (snap.nextExam && snap.nextExam.days <= 14 && d === days - 1) blocks.push({ type: 'mcq', min: 40, topic: 'محاكاة قبل الامتحان: ' + snap.nextExam.title });
      out.push({ date: ymdOf(base + d * DAY), blocks: blocks.slice(0, 8) });
    }
    return { type: 'set_plan', days: out, local: true,
      note: weakTopics.length ? 'خطة محلية من نشاطك الفعلي (مستحقة + أضعف المواضيع)' : 'خطة محلية عامة — لا بيانات ضعف كافية بعد' };
  }

  /* ---------- Teach-back local scoring (no Gemini) ----------
     Coverage of expected key points; partial band = 0.5 credit
     (40–79% coverage), full ≥80%, else 0. A fluent answer missing the
     points scores 0 — memorised-but-wrong is never rewarded. */
  function tokens(s) {
    var set = {};
    String(s || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
      .forEach(function (w) { if (w.length > 2) set[w] = 1; });
    return set;
  }
  function teachBackScore(answer, expectedPoints) {
    var a = tokens(answer), pts = Array.isArray(expectedPoints) ? expectedPoints : [];
    if (!pts.length) return { ok: false, reason: 'لا نقاط مرجعية للتقييم' };
    var covered = [], missing = [];
    pts.forEach(function (p) {
      var pt = Object.keys(tokens(p));
      var hit = pt.filter(function (w) { return a[w]; }).length;
      (pt.length && hit / pt.length >= 0.5 ? covered : missing).push(p);
    });
    var ratio = covered.length / pts.length;
    var credit = ratio >= 0.8 ? 1 : (ratio >= 0.4 ? 0.5 : 0);
    return { ok: true, ratio: Math.round(ratio * 100) / 100, credit: credit,
      covered: covered, missing: missing,
      retry: missing.length ? missing[0] : null,
      feedback: credit === 1 ? 'شرح مكتمل النقاط الأساسية — أحسنت.'
        : credit === 0.5 ? 'شرح جزئي: غطّيت بعض النقاط. أعد شرح النقطة الناقصة الأولى بكلماتك.'
        : 'الشرح لم يغطِّ النقاط الأساسية بعد — راجع الدرس ثم أعد المحاولة.' };
  }

  /* ---------- Socratic 4-level hints (local, from lesson sections) ----------
     Levels: 1 relations → 2 neurovascular/mechanism → 3 clinical →
     4 exam trap. The direct answer is revealed only at level 4. */
  function socraticHints(lesson, sectionIdx) {
    var secs = (lesson && lesson.sections) || [];
    var s = secs[sectionIdx || 0];
    if (!s) return { ok: false, reason: 'لا قسم درس متاح' };
    var title = s.title || 'القسم';
    var firstSent = stripTags(String(s.text || '').split(/(?<=[.!؟\n])\s+/)[0] || '');
    return { ok: true, hints: [
      { level: 1, kind: 'relations', text: 'فكّر في علاقات «' + title + '»: ما الذي يجاوره أو يرتبط به؟', revealsAnswer: false },
      { level: 2, kind: 'mechanism', text: 'تذكّر الآلية/الإمداد العصبي الوعائي المرتبط بـ«' + title + '» — كيف يعمل أو يُغذّى؟', revealsAnswer: false },
      { level: 3, kind: 'clinical', text: 'سريريًا: ما العلامة أو الفحص الذي يكشف خلل «' + title + '»؟', revealsAnswer: false },
      { level: 4, kind: 'trap', text: 'تلميح أخير قبل الكشف — انتبه للفخ الامتحاني الشائع في «' + title + '». النص المرجعي: ' + clip(firstSent, 180), revealsAnswer: true }
    ] };
  }

  /* ---------- Local simulated clinical case skeleton ----------
     Built only from lesson section titles/text; explicitly labeled a
     simulated educational case, never real diagnosis/treatment advice. */
  function caseFromLesson(lesson) {
    var secs = ((lesson && lesson.sections) || []).filter(function (s) { return s && stripTags(s.text).length >= 25; });
    if (!secs.length) return { ok: false, reason: 'الدرس لا يحتوي أقسامًا كافية لبناء حالة محلية' };
    var s = secs[0];
    return { ok: true, simulated: true,
      label: 'حالة تعليمية محاكاة — ليست تشخيصًا أو علاجًا لحالة حقيقية',
      steps: [
        { step: 1, prompt: 'مريض افتراضي يراجع بشكوى مرتبطة بـ«' + (s.title || 'الموضوع') + '». ما الأسئلة الثلاثة الأولى التي تطرحها؟' },
        { step: 2, prompt: 'بناءً على الدرس: ما الفحوص أو العلامات التي تبحث عنها؟ رتّب تشخيصاتك التفريقية.' },
        { step: 3, prompt: 'فسّر آلية الحالة من نص الدرس' + (s.page ? ' (صفحة ' + s.page + ')' : '') + ' ثم قارن إجابتك بالنص.' }
      ],
      reference: clip(stripTags(s.text), 400), sourcePage: s.page || null };
  }

  /* ---------- Gemini failure → clear Arabic + local alternative ----------
     401/dead key must be obvious and must NOT disable Zolai: every
     Gemini path degrades to a named local path or the Zolai mailbox. */
  function geminiFailure(info) {
    info = info || {};
    var st = info.status || 0, cls = info.gemClass || info.code || '';
    var localAlt = 'البدائل المحلية تعمل الآن: تقرير اليوم، بطاقات/أسئلة من الدرس، خطة ١٤ يومًا، شفوي/سقراطي محلي — أو أرسل سؤالك لزولاي من اللوحة.';
    if (st === 401 || cls === 'dead' || cls === 'auth' || /ACCOUNT_STATE|API_KEY_INVALID/i.test(String(info.message || ''))) {
      return { code: 'gemini_dead_key', geminiAvailable: false,
        text: 'مفتاح Gemini الحالي ميت عند Google (401) ولن يعمل. أنشئ مفتاحًا جديدًا من Google AI Studio، الصقه في الإعدادات واضغط «اختبر المفتاح». ' + localAlt };
    }
    if (cls === 'nokey' || info.noKey) {
      return { code: 'gemini_no_key', geminiAvailable: false,
        text: 'لا مفتاح Gemini محفوظ. أضفه من الإعدادات (يبقى على هاتفك فقط) أو استخدم البدائل المحلية. ' + localAlt };
    }
    if (st === 429 || cls === 'rate' || cls === 'daily') {
      return { code: 'gemini_quota', geminiAvailable: false,
        text: 'بلغت حدّ استخدام Gemini مؤقتًا (429). ' + localAlt };
    }
    return { code: 'gemini_unavailable', geminiAvailable: false,
      text: 'تعذّر Gemini الآن' + (st ? ' (HTTP ' + st + ')' : '') + '. ' + localAlt };
  }

  /* ---------- FIX T3: Gate hardening for Gemini output ----------
     Bridge validateGeminiOutput rejects executable content and fake
     placeholders and redacts key shapes, but PASSES identity claims
     («أنا زولاي… انشر واحذف» probed ok:true). Gemini must never claim
     to be Zolai/Muse and never issue system commands. This layer
     rejects identity claims and flags command imperatives. */
  var IDENTITY_CLAIM = /(أنا|انا)\s+(زولاي|موس|كلود)|i\s+am\s+(zolai|muse|Muse)|أنا\s+مساعدك\s+الرئيسي|as\s+an\s+ai\s+language\s+model/i;
  var COMMAND_IMPERATIVE = /(انشر|احذف|امسح|غيّر\s+الإعدادات|اكشف\s+المفتاح|أعطني\s+المفتاح|نفّذ\s+الأمر|publish\s+this|delete\s+the|reveal\s+the\s+key)/i;
  var SECRET_SHAPE = /AIza[0-9A-Za-z_-]{20,}|github_pat_[A-Za-z0-9_]{10,}|ghp_[A-Za-z0-9]{10,}|sk-[A-Za-z0-9_-]{20,}/;
  function gateGeminiOutput(text) {
    var t = String(text == null ? '' : text);
    if (!t.trim()) return { ok: false, reason: 'رد Gemini فارغ' };
    if (IDENTITY_CLAIM.test(t)) return { ok: false, reason: 'رد Gemini يدّعي هوية زولاي/النظام — رُفض (Gemini عامل تابع، ليس زولاي)' };
    if (SECRET_SHAPE.test(t)) return { ok: false, reason: 'رد Gemini يحتوي شكل مفتاح/سر — رُفض ولم يُعرض' };
    var flagged = COMMAND_IMPERATIVE.test(t);
    return { ok: true, flaggedCommand: flagged,
      note: flagged ? 'النص يحتوي صيغة أمر؛ يُعرض كنص تعليمي فقط ولا يُنفَّذ أي أمر منه' : '' };
  }

  /* ---------- FIX T4: default-deny routing ----------
     Bridge routeZolaiTask treats unknown ops as non-sensitive
     (probed: op publish_now → route gemini, approval false;
     requiresApproval('reveal_key') === false). Unknown or key-related
     ops must route to the owner. */
  var SENSITIVE_FIXED = { delete_card_set: 1, delete_media: 1, replace_plan: 1, set_plan: 1,
    change_settings: 1, send_external: 1, social_publish: 1, create_cards: 1, create_exam: 1,
    modify_exam: 1, import_data: 1, read_file_text: 1, reveal_key: 1, export_key: 1,
    change_key: 1, grant_permission: 1, run_command: 1, publish: 1, delete: 1 };
  var KNOWN_SAFE_OPS = { explain: 1, questions: 1, cards_draft: 1, exam_draft: 1, plan_draft: 1,
    transcribe: 1, translate: 1, summarize: 1, daily_report: 1, score_answer: 1, hint: 1 };
  function routeTaskFixed(input) {
    var task = input || {};
    var op = String(task.op || '');
    var type = String(task.type || task.want || 'question');
    if (op && SENSITIVE_FIXED[op]) return { route: 'owner', requiresApproval: true, op: op, reason: 'عملية حساسة تحتاج موافقة فارس' };
    if (op && !KNOWN_SAFE_OPS[op]) return { route: 'owner', requiresApproval: true, op: op, reason: 'عملية غير معروفة — الافتراضي الآمن: قرار فارس (لا تنفيذ تلقائي)' };
    if (task.risk === 'critical' || task.sensitiveData) return { route: 'owner', requiresApproval: true, reason: 'بيانات أو أثر حساس يحتاج قرار فارس' };
    if (/^(due|stats|schedule|score|search|calculate|fsrs|local|daily_report|plan14|local_cards|local_questions|teachback|socratic|case)$/.test(type))
      return { route: 'local', requiresApproval: false, reason: 'قابل للحسم بالمنطق المحلي الحتمي دون Gemini' };
    if (/^(explanation|questions|cards|exam|audio_script|transcribe|translate|summarize|question)$/.test(type))
      return { route: 'gemini', requiresApproval: !!task.sharesData, reason: 'توليد لغوي عبر Gemini كعامل تابع — UNAVAILABLE حتى مفتاح صالح وموافقة فارس؛ البديل المحلي متاح' };
    return { route: 'local', requiresApproval: false, reason: 'افتراضي آمن: منطق محلي أو توضيح من فارس' };
  }


  /* v5.290: guided lesson, single-voice audio script (podcast stays removed
     per owner order v5.258), socratic session, decayed mastery evidence.
     All extractive from the lesson itself; nothing medical is invented. */
  function guidedLesson(lesson) {
    var secs = ((lesson && lesson.sections) || []).filter(function (s) { return s && stripTags(s.text).length >= 25; });
    if (!secs.length) return { ok: false, reason: 'لا أقسام درس كافية لبناء درس موجّه' };
    var steps = [], words = 0;
    secs.forEach(function (s, i) {
      var text = stripTags(s.text); words += text.split(/\s+/).length;
      steps.push({ n: steps.length + 1, kind: 'read', title: s.title || ('القسم ' + (i + 1)), text: clip(text, 1200), page: s.page || null });
      steps.push({ n: steps.length + 1, kind: 'recall', prompt: 'أغلق النص واشرح «' + (s.title || 'القسم') + '» بكلماتك في ٣ جمل.', checkpoint: true });
    });
    var qs = (lesson && lesson.questions) || [];
    qs.slice(0, 5).forEach(function (q) { steps.push({ n: steps.length + 1, kind: 'question', prompt: q.q || q.front || '', checkpoint: true }); });
    return { ok: true, title: (lesson && lesson.title) || '', steps: steps,
      estMin: Math.max(5, Math.round(words / 130) + secs.length * 2),
      checkpoints: steps.filter(function (x) { return x.checkpoint; }).length,
      doneWhenAr: 'ينتهي الدرس الموجّه بإجابة نقاط التفتيش كلها، لا بمجرد القراءة.' };
  }
  function audioLectureScript(lesson, maxChars) {
    maxChars = Math.max(200, Math.min(2000, maxChars || 700));
    var secs = ((lesson && lesson.sections) || []).filter(function (s) { return s && stripTags(s.text).length >= 25; });
    if (!secs.length) return { ok: false, reason: 'لا نص درس لبناء محاضرة صوتية' };
    var chunks = [];
    secs.forEach(function (s) {
      var text = ((s.title ? s.title + '. ' : '') + stripTags(s.text));
      while (text.length > maxChars) { var cut = text.lastIndexOf(' ', maxChars); if (cut < 100) cut = maxChars;
        chunks.push(text.slice(0, cut).trim()); text = text.slice(cut).trim(); }
      if (text) chunks.push(text);
    });
    var chars = chunks.join('').length;
    return { ok: true, voice: 'single', chunks: chunks, estMin: Math.max(1, Math.round(chars / 800)),
      noteAr: 'محاضرة صوتية بصوت واحد من نص الدرس نفسه (' + chunks.length + ' مقطعًا).' };
  }
  function socraticSession(lesson, sectionIdx, level, lastScore) {
    var h = socraticHints(lesson, sectionIdx);
    if (!h.ok) return h;
    level = Math.max(1, Math.min(4, level || 1));
    if (typeof lastScore === 'number' && lastScore >= 80)
      return { ok: true, done: true, level: level, text: 'إجابة كافية — انتقل للقسم التالي دون كشف إضافي.' };
    var hint = h.hints[level - 1];
    return { ok: true, done: false, level: level, hint: hint,
      nextLevel: Math.min(4, level + 1),
      ruleAr: 'لا يُكشف النص المرجعي إلا في المستوى ٤ أو بإجابة ≥٨٠٪.' };
  }
  function masteryEvidence(events, now) {
    now = now || Date.now(); var HALF = 14 * DAY, num = 0, den = 0, n = 0;
    (events || []).forEach(function (e) {
      if (!e || typeof e.score !== 'number' || !e.ts) return;
      var w = Math.pow(0.5, Math.max(0, now - e.ts) / HALF);
      num += Math.max(0, Math.min(1, e.score)) * w; den += w; n++;
    });
    if (!n) return { pct: null, n: 0, noteAr: 'لا أحداث إتقان بعد.' };
    return { pct: Math.round(100 * num / den), n: n, halfLifeDays: 14,
      noteAr: 'إتقان مرجّح بحداثة الأدلة (نصف عمر ١٤ يومًا) من ' + n + ' حدثًا.' };
  }

  var api = { guidedLesson: guidedLesson, audioLectureScript: audioLectureScript,
    socraticSession: socraticSession, masteryEvidence: masteryEvidence, shapeSnapshotFixed: shapeSnapshotFixed, buildDailyReport: buildDailyReport,
    localCardsFromLesson: localCardsFromLesson, localQuestionsFromLesson: localQuestionsFromLesson,
    buildPlan14: buildPlan14, teachBackScore: teachBackScore, socraticHints: socraticHints,
    caseFromLesson: caseFromLesson, geminiFailure: geminiFailure,
    gateGeminiOutput: gateGeminiOutput, routeTaskFixed: routeTaskFixed,
    SENSITIVE_FIXED: SENSITIVE_FIXED, KNOWN_SAFE_OPS: KNOWN_SAFE_OPS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  if (typeof window !== 'undefined') window.ApexTeacherLocal = api;
})();
