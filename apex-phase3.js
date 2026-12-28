/* APEX Phase3 (trial, DEVICE UNVERIFIED): OCR orientation/spell helpers +
   Gemini study-plan record. Pure logic is exported for node tests; DOM is
   touched only inside UI functions. No keys in code: Gemini uses only the
   key Fariss saved locally on his device (ai-generate getKey('gemini')).
   There is NO local plan generator: without a valid Gemini key the plan
   feature stops with an Arabic message instead of faking a plan. */
(function (global) {
  'use strict';

  /* ---------------- pure: OCR orientation ---------------- */
  // Downscale huge photos (the old code never went below scale 1, so a
  // 4000px photo was OCR'd at 4000px = slow) and upscale small ones.
  function prepScale(w, h, target) {
    target = target || 2200;
    var m = Math.max(w || 1, h || 1);
    return Math.max(0.2, Math.min(3, target / m));
  }
  function ocrScore(conf, text) {
    var letters = String(text || '').replace(/[^\p{L}\p{N}]/gu, '').length;
    if (!letters) return 0;
    var c = Math.max(0, Math.min(100, Number(conf) || 0));
    return c * c * Math.min(400, letters);
  }
  // probes: [{angle, conf, text}] -> {angle, score} of the best direction.
  function pickOrientation(probes) {
    var best = { angle: 0, score: -1 };
    (probes || []).forEach(function (p) {
      var s = ocrScore(p.conf, p.text);
      if (s > best.score) best = { angle: ((p.angle % 360) + 360) % 360, score: s };
    });
    return best;
  }
  // Ink projection: horizontal text lines make row ink counts vary a lot
  // (text rows vs blank gaps) while column counts stay flatter; sideways
  // text does the opposite. gray: Uint8Array/array of 0..255, dark = ink.
  function projectionAxis(gray, w, h) {
    if (!gray || !w || !h) return { axis: 'h', rowVar: 0, colVar: 0 };
    var rows = new Float64Array(h), cols = new Float64Array(w), ink = 0;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (gray[y * w + x] < 140) { rows[y]++; cols[x]++; ink++; }
    }
    if (!ink) return { axis: 'h', rowVar: 0, colVar: 0 };
    function cv(a, n, mean) {
      var v = 0; for (var i = 0; i < n; i++) { var d = a[i] / mean - 1; v += d * d; }
      return v / n;
    }
    var rowVar = cv(rows, h, ink / h), colVar = cv(cols, w, ink / w);
    return { axis: rowVar >= colVar ? 'h' : 'v', rowVar: rowVar, colVar: colVar };
  }
  // Candidate angles to probe, most likely first. Manual choice wins.
  function orientationCandidates(axis, manual) {
    if (manual != null && manual !== 'auto') return [((Number(manual) % 360) + 360) % 360];
    return axis === 'v' ? [90, 270, 0, 180] : [0, 180, 90, 270];
  }
  // Map a word box [x0,y0,x1,y1] (fractions, in the rotated-for-OCR image)
  // back to the original image orientation. angle = rotation applied.
  function rotateBoxBack(box, angle) {
    var x0 = box[0], y0 = box[1], x1 = box[2], y1 = box[3];
    var a = ((angle % 360) + 360) % 360;
    if (a === 90) return [y0, 1 - x1, y1, 1 - x0];
    if (a === 180) return [1 - x1, 1 - y1, 1 - x0, 1 - y0];
    if (a === 270) return [1 - y1, x0, 1 - y0, x1];
    return [x0, y0, x1, y1];
  }
  function ocrErrorAr(kind) {
    var M = {
      network: 'تعذّر تحميل محرك OCR أو ملفات اللغة. أول استخدام يحتاج إنترنت مرة واحدة، ثم تُخزَّن الملفات على الجهاز وتعمل دون نت. تحقق من الاتصال وحاول مجددًا.',
      engine: 'تعذّر تشغيل محرك OCR على هذا الجهاز. أغلق التطبيقات الثقيلة وحاول مجددًا، أو جرّب صورة أصغر.',
      lang: 'تعذّر تحميل ملفات لغة OCR (عربي/إنجليزي). تحقق من الإنترنت في أول مرة ثم حاول مجددًا.',
      cancelled: 'أُلغي التعرف على النص بطلبك. لم يُحفظ شيء.',
      timeout: 'طال التعرف على النص أكثر من اللازم فأُوقف. جرّب صفحة واحدة أو صورة أوضح/أصغر.',
      empty: 'لم يُعثر على نص مقروء في الصورة. جرّب اتجاهًا يدويًا آخر أو صورة أوضح بإضاءة أفضل.',
      unknown: 'فشل التعرف على النص لسبب غير معروف. حاول مجددًا، وإن تكرر جرّب صورة أخرى.'
    };
    return M[kind] || M.unknown;
  }

  /* ---------------- pure: spellcheck (local, light) ---------------- */
  var EN_WORDS = ('the of and in to is are was were be been with for on at by from as an a this that it its or not no yes ' +
    'patient patients disease diseases treatment diagnosis clinical symptoms symptom sign signs pain fever blood pressure heart lung lungs liver kidney kidneys brain nerve nerves muscle muscles bone bones joint joints skin artery arteries vein veins cell cells tissue infection infections bacteria virus viral cancer tumor tumors diabetes hypertension asthma pneumonia fracture fractures surgery surgical medicine medical anatomy physiology pathology pharmacology biochemistry histology embryology microbiology immunology ' +
    'acute chronic severe mild moderate normal abnormal increased decreased increase decrease function functions system systems body human health care hospital doctor doctors student students study studies exam exams question questions answer answers chapter chapters page pages figure figures table tables example examples note notes important common rare cause causes effect effects result results development growth structure structures surface surfaces region regions part parts type types level levels rate rates age ages year years day days time times ' +
    'arterial venous cardiac pulmonary renal hepatic cerebral spinal cranial thoracic abdominal pelvic femoral humeral radial ulnar tibial fibular cervical lumbar sacral dorsal ventral medial lateral anterior posterior superior inferior proximal distal superficial deep external internal left right upper lower first second third ' +
    'inflammation inflammatory deficiency syndrome disorder disorders failure insufficiency obstruction stenosis dilation rupture bleeding hemorrhage edema necrosis atrophy hypertrophy hyperplasia metaplasia dysplasia carcinoma sarcoma lymphoma leukemia anemia thrombosis embolism ischemia infarction shock sepsis meningitis hepatitis nephritis arthritis dermatitis gastritis colitis bronchitis sinusitis otitis conjunctivitis ' +
    'antibiotic antibiotics dose doses therapy drug drugs vaccine vaccines vitamin vitamins protein proteins enzyme enzymes hormone hormones insulin glucose oxygen carbon dioxide water sodium potassium calcium iron acid acids base bases ' +
    'history examination investigation investigations laboratory radiology ultrasound imaging biopsy culture sensitivity resistance prevention management prognosis complication complications risk risks factor factors genetic hereditary congenital acquired primary secondary tertiary benign malignant').split(/\s+/);
  var AR_WORDS = ('في من على إلى عن مع هذا هذه ذلك التي الذي أن إن أو لا ما هو هي كان كانت يكون تم كل بين ثم قد لم لن كما أي إذا حتى عند هناك هنا ' +
    'المريض المرضى المرض الأمراض العلاج التشخيص الأعراض العلامات الألم الحمى الدم ضغط القلب الرئة الرئتين الكبد الكلية الكليتين الدماغ العصب الأعصاب العضلة العضلات العظم العظام المفصل المفاصل الجلد الشريان الشرايين الوريد الأوردة الخلية الخلايا النسيج العدوى البكتيريا الفيروس السرطان الورم السكري الربو الالتهاب الكسر الجراحة الطب التشريح وظائف الأعضاء علم الأمراض الأدوية الكيمياء الحيوية الأنسجة الأجنة الأحياء الدقيقة المناعة ' +
    'حاد مزمن شديد خفيف متوسط طبيعي غير طبيعي زيادة نقص وظيفة نظام الجسم الإنسان الصحة الرعاية المستشفى الطبيب الطالب الدراسة الامتحان السؤال الأسئلة الإجابة الفصل الصفحة الشكل الجدول مثال ملاحظة مهم شائع نادر سبب أسباب تأثير نتيجة النمو البنية السطح المنطقة الجزء النوع المستوى المعدل العمر السنة اليوم الوقت ' +
    'شرياني وريدي قلبي رئوي كلوي كبدي دماغي شوكي صدري بطني حوضي عنقي قطني ظهري بطني إنسي وحشي أمامي خلفي علوي سفلي قريب بعيد سطحي عميق خارجي داخلي أيسر أيمن أول ثاني ثالث ' +
    'التهاب نقص متلازمة اضطراب فشل قصور انسداد تضيق توسع تمزق نزيف وذمة نخر ضمور تضخم سرطان لمفوما لوكيميا فقر تجلط انسداد إقفار احتشاء صدمة إنتان سحايا كبد كلية مفاصل جلد معدة قولون قصبات جيوب أذن ملتحمة ' +
    'مضاد حيوي جرعة علاج دواء لقاح فيتامين بروتين إنزيم هرمون أنسولين جلوكوز أكسجين كربون ماء صوديوم بوتاسيوم كالسيوم حديد حمض قاعدة ' +
    'تاريخ فحص تحقيقات مختبر أشعة موجات تصوير خزعة زرع حساسية مقاومة وقاية تدبير مآل مضاعفات خطر عوامل وراثي خلقي مكتسب أولي ثانوي حميد خبيث دراسة مذاكرة محاضرة محاضرات مادة مواد صعوبة خطة خطط وقت فراغ هدف مستوى').split(/\s+/);
  var EN_SET = new Set(EN_WORDS), AR_SET = new Set(AR_WORDS);
  function normAr(s) {
    return String(s).replace(/[ً-ٰٟـ]/g, '').replace(/[آأإ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  }
  var AR_NORM = new Map(); AR_WORDS.forEach(function (w) { if (!AR_NORM.has(normAr(w))) AR_NORM.set(normAr(w), w); });
  function editDist(a, b, cap) {
    if (Math.abs(a.length - b.length) > cap) return cap + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i; var rowMin = cur[0];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > cap) return cap + 1;
      var t = prev; prev = cur; cur = t;
    }
    return prev[b.length];
  }
  // Common OCR letter confusions tried before dictionary distance.
  function ocrVariants(w) {
    var out = new Set(), swaps = [['rn', 'm'], ['cl', 'd'], ['0', 'o'], ['1', 'l'], ['5', 's'], ['vv', 'w'], ['ii', 'u']];
    swaps.forEach(function (s) {
      if (w.indexOf(s[0]) >= 0) out.add(w.split(s[0]).join(s[1]));
      if (w.indexOf(s[1]) >= 0 && s[0].length > 1) out.add(w.split(s[1]).join(s[0]));
    });
    return [...out];
  }
  function suggestEn(word) {
    var w = word.toLowerCase();
    if (EN_SET.has(w)) return null;
    for (var v of ocrVariants(w)) if (EN_SET.has(v)) return v;
    var cap = w.length > 6 ? 2 : 1, best = null, bestD = cap + 1, tie = false;
    for (var d of EN_WORDS) {
      if (Math.abs(d.length - w.length) > cap) continue;
      var dist = editDist(w, d, cap);
      if (dist < bestD) { bestD = dist; best = d; tie = false; }
      else if (dist === bestD && d !== best) tie = true;
    }
    return best && !tie ? best : null;
  }
  function suggestAr(word) {
    if (AR_SET.has(word)) return null;
    var n = normAr(word);
    if (AR_NORM.has(n) && AR_NORM.get(n) !== word) return AR_NORM.get(n);
    var cap = word.length > 6 ? 2 : 1, best = null, bestD = cap + 1, tie = false;
    for (var d of AR_WORDS) {
      if (Math.abs(d.length - word.length) > cap) continue;
      var dist = editDist(n, normAr(d), cap);
      if (dist < bestD) { bestD = dist; best = d; tie = false; }
      else if (dist === bestD && d !== best) tie = true;
    }
    return best && !tie ? best : null;
  }
  /* Suggestions only — never edits text. Each: {from,to,lang,count}.
     Light local dictionary: unknown medical terms may get no suggestion
     (honest) rather than a wrong one; Gemini check is the deeper option. */
  function spellSuggestions(text, cap) {
    cap = cap || 40;
    var counts = new Map();
    var tokens = String(text || '').match(/[\p{L}][\p{L}\p{N}'-]*/gu) || [];
    tokens.forEach(function (tok) { counts.set(tok, (counts.get(tok) || 0) + 1); });
    var out = [];
    for (var entry of counts) {
      if (out.length >= cap) break;
      var tok = entry[0];
      if (tok.length < 3 || /\d/.test(tok)) continue;
      if (/^[A-Z]{2,}$/.test(tok)) continue; // acronym
      var isAr = /[\u0600-\u06FF]/.test(tok);
      var to = isAr ? suggestAr(tok) : suggestEn(tok);
      if (!to || to === tok) continue;
      if (!isAr && /^[A-Z]/.test(tok)) to = to[0].toUpperCase() + to.slice(1);
      out.push({ from: tok, to: to, lang: isAr ? 'ar' : 'en', count: entry[1] });
    }
    return out;
  }
  // Replace ONE occurrence (the user accepts per suggestion; original text
  // is never changed silently or wholesale).
  function applySuggestion(text, from, to) {
    var i = String(text).indexOf(from);
    if (i < 0) return { text: text, applied: false };
    return { text: String(text).slice(0, i) + to + String(text).slice(i + from.length), applied: true };
  }

  /* ---------------- pure: Gemini errors ---------------- */
  var KEY_STEPS = 'الخطوات: ١) افتح Google AI Studio وأنشئ مشروعًا جديدًا ومفتاحًا جديدًا. ٢) الصقه في الإعدادات ← الذكاء الاصطناعي. ٣) اضغط «اختبر المفتاح». المفتاح يبقى على هاتفك فقط.';
  function classifyGeminiError(e, opts) {
    opts = opts || {};
    if (opts.online === false) return { kind: 'offline', ar: 'لا يوجد اتصال بالإنترنت. خطط Gemini تحتاج نت؛ تحقق من الاتصال وحاول مجددًا. لم تُولَّد أي خطة محلية بديلة.' };
    var cls = e && e.gemClass, code = e && e.code, msg = String((e && e.message) || e || '');
    if (cls === 'nokey' || code === 'nokey' || /no.*key|لا يوجد مفتاح/i.test(msg))
      return { kind: 'nokey', ar: 'لا يوجد مفتاح Gemini محفوظ على هذا الجهاز، فلا يمكن توليد الخطة. ' + KEY_STEPS };
    /* 403 quota/permission is NEVER a dead key (Fariss rule): classify
       quota/permission BEFORE dead, and dead needs a real invalid-key
       signal (401 / API_KEY_INVALID / ACCOUNT_STATE_INVALID). */
    if (cls === 'daily' || code === 'daily') return { kind: 'quota-daily', ar: 'انتهت حصة Gemini اليومية لهذا المفتاح/المشروع (تتجدد منتصف الليل بتوقيت لوس أنجلوس). انتظر للغد أو أضف مفتاح مشروع آخر. المفتاح ما مات ولا اتحذف.' };
    if (cls === 'perm' || (e && e.status === 403 && !/API_KEY_INVALID|ACCOUNT_STATE_INVALID/i.test(msg)))
      return { kind: 'perm', ar: 'جيمني رفض بصلاحية المشروع/الخدمة (403)، والمفتاح ما مات ولا اتحذف. فعّل خدمة Generative Language في مشروع المفتاح أو جرّب نموذجًا آخر، ثم أعد المحاولة.' };
    if (cls === 'rate' || code === 'rate' || code === 'budget' || /429|quota|rate/i.test(msg))
      return { kind: 'quota-rate', ar: 'وصلت لحد Gemini المؤقت (طلبات/دقيقة أو حصة أو ميزانية محاولات). انتظر قليلًا وحاول مجددًا. المفتاح ما مات.' };
    if (cls === 'dead' || code === 'auth' || /API_KEY_INVALID|ACCOUNT_STATE_INVALID|api key not valid/i.test(msg) || (e && e.status === 401))
      return { kind: 'dead', ar: 'مفتاح Gemini غير صالح أو معطّل عند Google (المفتاح الحالي ميت ولن يعمل). ' + KEY_STEPS };
    if (/timeout|timed out|مهلة/i.test(msg) || (e && e.name === 'TimeoutError'))
      return { kind: 'timeout', ar: 'انتهت مهلة انتظار رد Gemini. تحقق من سرعة النت وحاول مجددًا.' };
    if (cls === 'net' || code === 'network' || (e && e.name === 'AbortError'))
      return { kind: 'offline', ar: 'تعذّر الاتصال بـ Gemini. تحقق من الإنترنت وحاول مجددًا.' };
    if (cls === 'model' || code === 'model')
      return { kind: 'model', ar: 'النموذج المختار غير متاح لمفتاحك أو خطتك. غيّر النموذج في الإعدادات ← الذكاء الاصطناعي ثم اضغط «اختبر المفتاح».' };
    if (cls === 'retry' || (e && e.status >= 500))
      return { kind: 'server', ar: 'خدمة Gemini مشغولة مؤقتًا (خطأ خادم). حاول بعد قليل.' };
    if (code === 'parse') return { kind: 'parse', ar: 'رجع رد Gemini بصيغة غير مفهومة فلم تُعرض خطة. حاول مجددًا.' };
    return { kind: 'unknown', ar: 'فشل طلب Gemini: ' + msg.slice(0, 200) };
  }

  /* ---------------- pure: study-plan record + validation ---------------- */
  var DAY_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']; // JS weekday 0..6
  function freeMinutesByWeekday(rec) {
    var out = [0, 0, 0, 0, 0, 0, 0];
    (rec && rec.freeHours || []).forEach(function (h, i) {
      if (i < 7) out[i] = Math.max(0, Math.min(16, Number(h) || 0)) * 60;
    });
    return out;
  }
  /* Real calendar date only: '2027-02-30' matches the shape but does not
     exist — Date would silently roll it into March, so round-trip it. */
  function isRealDate(str) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(str || ''))) return false;
    var p = String(str).split('-').map(Number);
    var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return dt.getUTCFullYear() === p[0] && dt.getUTCMonth() === p[1] - 1 && dt.getUTCDate() === p[2];
  }
  function todayStr() {
    var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  /* today: 'YYYY-MM-DD' reference for the future-exam gate (UI passes its
     own today; defaults to the plan start, else the real today). */
  function validateRecord(rec, today) {
    var errors = [];
    rec = rec || {};
    var ref = isRealDate(today) ? today : (isRealDate(rec.start) ? rec.start : todayStr());
    var subjects = (rec.subjects || []).filter(function (s) { return s && String(s.name || '').trim(); });
    if (!subjects.length) errors.push('أضف مادة واحدة على الأقل.');
    var seenNames = new Set();
    subjects.forEach(function (s) {
      var d = Number(s.difficulty);
      if (!(d >= 1 && d <= 5)) errors.push('درجة صعوبة «' + s.name + '» يجب أن تكون من ١ إلى ٥.');
      var key = String(s.name).trim().toLowerCase();
      if (seenNames.has(key)) errors.push('المادة «' + s.name + '» مكررة في السجل — احذف النسخة الزائدة.');
      seenNames.add(key);
      if (s.exam) {
        if (!isRealDate(s.exam)) errors.push('تاريخ امتحان «' + s.name + '» غير موجود في التقويم (' + s.exam + ') — صحّحه.');
        else if (s.exam < ref) errors.push('تاريخ امتحان «' + s.name + '» (' + s.exam + ') في الماضي — الخطة تحتاج تاريخ امتحان مستقبليًا.');
        else if (isRealDate(rec.start) && s.exam < rec.start) errors.push('امتحان «' + s.name + '» قبل تاريخ بدء الخطة — راجع التاريخين.');
      }
    });
    var free = freeMinutesByWeekday(rec);
    if (!free.some(function (m) { return m > 0; })) errors.push('أدخل زمنك الفاضي: ساعات متاحة في يوم واحد على الأقل.');
    if (!String(rec.goal || '').trim()) errors.push('اكتب هدفك من الخطة.');
    if (rec.start && !isRealDate(rec.start)) errors.push('تاريخ البدء غير موجود في التقويم (' + rec.start + ') — صحّحه.');
    if (isRealDate(today) && isRealDate(rec.start) && rec.start < today)
      errors.push('تاريخ البدء (' + rec.start + ') في الماضي — ابدأ من اليوم أو بعده حتى لا تُبنى الخطة على أيام فاتت.');
    var weeks = Number(rec.weeks) || 0;
    if (!(weeks >= 1 && weeks <= 12)) errors.push('مدة الخطة يجب أن تكون من أسبوع إلى ١٢ أسبوعًا.');
    return { ok: !errors.length, errors: errors, freeByWeekday: free, subjects: subjects };
  }
  function buildPlanPrompt(rec) {
    var v = validateRecord(rec);
    var freeLines = DAY_AR.map(function (d, i) { return d + ': ' + v.freeByWeekday[i] + ' دقيقة كحد أقصى'; }).join('، ');
    var subjLines = v.subjects.map(function (s) {
      return '- ' + s.name + ' | الصعوبة ' + s.difficulty + '/5 | المستوى الحالي: ' + (s.level || 'متوسط') +
        (s.exam ? ' | الامتحان: ' + s.exam : ' | لا تاريخ امتحان محدد');
    }).join('\n');
    return 'أنت مخطط دراسة. ابنِ خطة مذاكرة واقعية لهذا الطالب من سجله الكامل التالي، بالعربية.\n' +
      'المواد:\n' + subjLines + '\n' +
      'الزمن الفاضي لكل يوم (حد أقصى صارم لا يُتجاوز أبدًا): ' + freeLines + '\n' +
      'طول الجلسة المفضل: ' + (Number(rec.sessionMin) || 50) + ' دقيقة (استراحات قصيرة بين الجلسات لا تُحسب من الزمن).\n' +
      'تاريخ البدء: ' + (rec.start || 'اليوم') + ' | المدة: ' + rec.weeks + ' أسبوع/أسابيع.\n' +
      'الهدف: ' + rec.goal + '\n' +
      (rec.constraints ? 'ظروف وقيود: ' + rec.constraints + '\n' : '') +
      'قواعد صارمة:\n' +
      '١) مجموع دقائق أي يوم لا يتجاوز أبدًا الحد الأقصى لذلك اليوم أعلاه، والأيام بصفر دقيقة = راحة بلا جلسات.\n' +
      '٢) وزّع الزمن بوزن أكبر للمواد الأصعب والأقرب امتحانًا، وقلّل المواد السهلة/المُتقنة.\n' +
      '٣) قبل امتحان أي مادة بأيام ركّز عليها مراجعة وحل أسئلة، ولا تبدأ موضوعًا جديدًا ثقيلًا عشية الامتحان.\n' +
      '٤) كل جلسة مهمة محددة قابلة للتنفيذ (موضوع/مهارة) مع طريقة (استرجاع نشط/حل أسئلة/بطاقات/شرح بصوتك).\n' +
      '٥) لا تخترع مواد غير مذكورة ولا تتجاوز المدة المطلوبة.\n' +
      '٦) كل تاريخ يوم يظهر مرة واحدة فقط في days (لا تكرر اليوم)، وكل التواريخ حقيقية في التقويم وداخل مدة الخطة، ولا جلسة لمادة بعد تاريخ امتحانها.\n' +
      '٧) لا تكرر نفس المهمة حرفيًا في يومين أو جلستين؛ كل مهمة خطوة جديدة متقدمة عن السابقة (مراجعة لاحقة تكون بصياغة ومحتوى مختلفين).\n' +
      'أعد JSON فقط بلا أي نص آخر بهذا الشكل:\n' +
      '{"summary":"سطر يلخص منطق الخطة","days":[{"date":"YYYY-MM-DD","sessions":[{"subject":"اسم المادة كما هو","minutes":50,"task":"المهمة المحددة","method":"الطريقة"}]}],"notes":["نصيحة قصيرة"],"warnings":["تنبيه إن كان الزمن لا يكفي للهدف"]}';
  }
  function parsePlan(raw) {
    var s = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    var a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    try { var o = JSON.parse(s.slice(a, b + 1)); return (o && Array.isArray(o.days)) ? o : null; }
    catch (e) { return null; }
  }
  /* Hard gate before display: a plan that exceeds Fariss's free time (or
     invents subjects/dates) is rejected, never shown as valid. */
  function validatePlan(plan, rec, opts) {
    opts = opts || {};
    var violations = [], days = [];
    if (!plan || !Array.isArray(plan.days) || !plan.days.length)
      return { ok: false, violations: ['الخطة فارغة أو بلا أيام.'], days: [] };
    var free = freeMinutesByWeekday(rec);
    var names = new Set((rec.subjects || []).map(function (s) { return String(s.name || '').trim().toLowerCase(); }));
    var examOf = {};
    (rec.subjects || []).forEach(function (s) { if (isRealDate(s.exam)) examOf[String(s.name || '').trim().toLowerCase()] = s.exam; });
    var startMs = rec.start ? Date.parse(rec.start + 'T12:00:00') : null;
    var endMs = startMs ? startMs + (Number(rec.weeks) || 1) * 7 * 86400000 : null;
    var byDate = new Map();
    plan.days.forEach(function (d) {
      if (!d || !isRealDate(d.date)) { violations.push('يوم بتاريخ غير موجود في التقويم: ' + (d && d.date)); return; }
      if (byDate.has(d.date)) violations.push('اليوم ' + d.date + ' مكرر في الخطة — كل يوم يظهر مرة واحدة فقط.');
      if (!byDate.has(d.date)) byDate.set(d.date, []);
      (d.sessions || []).forEach(function (s) { byDate.get(d.date).push(s); });
    });
    var seenTasks = new Set();
    [...byDate.keys()].sort().forEach(function (date) {
      var dt = new Date(date + 'T12:00:00'), wd = dt.getDay(), total = 0, sessions = [];
      if (startMs && (dt.getTime() < startMs - 43200000 || dt.getTime() >= endMs + 43200000))
        violations.push(date + ' خارج مدة الخطة المطلوبة.');
      if (isRealDate(opts.today) && date < opts.today)
        violations.push(date + ' يوم في الماضي — الخطة لا تُبنى على أيام فاتت.');
      byDate.get(date).forEach(function (s) {
        var mins = Math.round(Number(s && s.minutes) || 0);
        var subj = String((s && s.subject) || '').trim();
        if (!names.has(subj.toLowerCase())) violations.push(date + ': مادة غير موجودة في سجلك «' + subj + '».');
        if (!(mins > 0 && mins <= 240)) violations.push(date + ': جلسة «' + subj + '» بمدة غير معقولة (' + mins + ' دقيقة).');
        var task = String((s && s.task) || '').trim();
        if (!task) violations.push(date + ': جلسة «' + subj + '» بلا مهمة محددة.');
        var taskKey = subj.toLowerCase() + '|' + task.replace(/\s+/g, ' ').toLowerCase();
        if (task && seenTasks.has(taskKey)) violations.push('مهمة مكررة حرفيًا: «' + subj + ' — ' + task.slice(0, 60) + '» ظهرت أكثر من مرة في الخطة.');
        seenTasks.add(taskKey);
        if (examOf[subj.toLowerCase()] && date > examOf[subj.toLowerCase()])
          violations.push(date + ': جلسة «' + subj + '» بعد تاريخ امتحانها (' + examOf[subj.toLowerCase()] + ').');
        total += Math.max(0, mins);
        sessions.push({ subject: subj, minutes: mins, task: String((s && s.task) || '').slice(0, 300), method: String((s && s.method) || '').slice(0, 80) });
      });
      if (total > free[wd])
        violations.push(DAY_AR[wd] + ' ' + date + ': مجموع الجلسات ' + total + ' دقيقة يتجاوز زمنك الفاضي ' + free[wd] + ' دقيقة.');
      days.push({ date: date, weekday: wd, totalMinutes: total, freeMinutes: free[wd], sessions: sessions });
    });
    if (!days.some(function (d) { return d.sessions.length; })) violations.push('الخطة بلا أي جلسة.');
    return { ok: !violations.length, violations: violations, days: days,
      summary: String(plan.summary || '').slice(0, 500),
      notes: (plan.notes || []).map(String).slice(0, 8),
      warnings: (plan.warnings || []).map(String).slice(0, 8) };
  }

  var api = { prepScale: prepScale, ocrScore: ocrScore, pickOrientation: pickOrientation,
    projectionAxis: projectionAxis, orientationCandidates: orientationCandidates,
    rotateBoxBack: rotateBoxBack, ocrErrorAr: ocrErrorAr,
    spellSuggestions: spellSuggestions, applySuggestion: applySuggestion,
    classifyGeminiError: classifyGeminiError, KEY_STEPS: KEY_STEPS,
    DAY_AR: DAY_AR, freeMinutesByWeekday: freeMinutesByWeekday,
    isRealDate: isRealDate, validateRecord: validateRecord, buildPlanPrompt: buildPlanPrompt,
    parsePlan: parsePlan, validatePlan: validatePlan };

  /* ---------------- browser UI (not exercised by node tests) ---------------- */
  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (function add(c) { // v10: flatten arrays — option lists passed as .map(...) became "[object HTMLOptionElement]" text, emptying difficulty/level selects
      if (c == null || c === false) return;
      if (Array.isArray(c)) { c.forEach(add); return; }
      n.append(c.nodeType ? c : document.createTextNode(String(c)));
    })(Array.prototype.slice.call(arguments, 2));
    return n;
  }
  function aiSvc() { return global.__r('js/services/ai-generate.js'); }
  function geminiKey() { try { return aiSvc().getKey('gemini') || ''; } catch (e) { return ''; } }
  function featCreds(f) { try { return aiSvc().featureCreds(f); } catch (e) { return { provider: 'gemini', apiKey: geminiKey(), model: aiSvc().getModel('gemini') }; } }
  function featSelect(f) {
    var ai = aiSvc(); var cur = 'gemini'; try { cur = ai.getFeatureProvider(f); } catch (e) {}
    var sel = el('select', { onchange: function () { try { ai.setFeatureProvider(f, sel.value); } catch (e) {} } },
      el('option', { value: 'gemini', selected: cur === 'gemini' }, 'Google Gemini (بمفتاحك)'),
      el('option', { value: 'muse', selected: cur === 'muse' }, ((ai.museName && ai.museName()) || 'Muse') + ' (Muse) — بلا مفتاح'));
    return el('label', { class: 'row gap-s', style: 'align-items:center' }, 'المنفّذ: ', sel);
  }

  // «اختبر المفتاح» — real ping through the existing classified transport.
  api.testKeyInto = async function (out) {
    out.textContent = 'جاري اختبار المفتاح...';
    if (!geminiKey()) { out.textContent = '✖ ' + classifyGeminiError({ code: 'nokey' }).ar; return false; }
    if (global.navigator && navigator.onLine === false) { out.textContent = '✖ ' + classifyGeminiError(null, { online: false }).ar; return false; }
    try {
      var r = await aiSvc().geminiPing({ apiKey: geminiKey(), model: aiSvc().getModel('gemini') });
      out.textContent = (r.ok ? '✔ المفتاح يعمل. ' : '✖ ') + String(r.text || '') + ' (' + r.ms + 'ms)';
      return !!r.ok;
    } catch (e) { out.textContent = '✖ ' + classifyGeminiError(e).ar; return false; }
  };

  /* Spell UI for the OCR dialog: local suggestions + optional Gemini check.
     Accept applies ONE occurrence; reject just drops the row. */
  api.mountSpell = function (host, textarea) {
    host.textContent = '';
    var status = el('div', { class: 'small muted', role: 'status' });
    var list = el('div', null);
    function render(sugs, sourceLabel) {
      list.textContent = '';
      if (!sugs.length) { status.textContent = sourceLabel + ': لم أجد تصحيحات مقترحة (القاموس المحلي خفيف؛ المصطلحات غير المعروفة تُترك كما هي).'; return; }
      status.textContent = sourceLabel + ': ' + sugs.length + ' تصحيح مقترح — النص الأصلي لا يتغير إلا بقبولك:';
      sugs.forEach(function (s) {
        var row = el('div', { class: 'row wrap gap-s', style: 'align-items:center;margin:4px 0' },
          el('span', { dir: 'auto' }, s.from + ' ← ' + s.to + (s.count > 1 ? ' (×' + s.count + ')' : '')),
          el('button', { class: 'btn small', type: 'button', onclick: function () {
            var r = applySuggestion(textarea.value, s.from, s.to);
            if (r.applied) { textarea.value = r.text; row.remove(); }
            else status.textContent = 'لم أجد «' + s.from + '» في النص الحالي (ربما عُدّل).';
          } }, 'اقبل'),
          el('button', { class: 'btn ghost small', type: 'button', onclick: function () { row.remove(); } }, 'ارفض'));
        list.append(row);
      });
    }
    var localBtn = el('button', { class: 'btn secondary small', type: 'button', onclick: function () {
      if (!textarea.value.trim()) { status.textContent = 'لا نص بعد — شغّل OCR أولًا.'; return; }
      render(spellSuggestions(textarea.value), 'التدقيق المحلي (عربي+إنجليزي)');
    } }, 'تدقيق إملائي محلي');
    var gemBtn = el('button', { class: 'btn secondary small', type: 'button', onclick: async function () {
      if (!textarea.value.trim()) { status.textContent = 'لا نص بعد — شغّل OCR أولًا.'; return; }
      var oc = featCreds('ocr'); if (oc.provider !== 'muse' && !oc.apiKey) { status.textContent = classifyGeminiError({ code: 'nokey' }).ar; return; }
      if (navigator.onLine === false) { status.textContent = classifyGeminiError(null, { online: false }).ar; return; }
      gemBtn.disabled = true; status.textContent = oc.provider === 'muse' ? 'جاري التدقيق عبر Muse داخل APEX...' : 'جاري التدقيق عبر Gemini بمفتاحك المحلي...';
      try {
        var raw = await aiSvc().callModel({ provider: oc.provider, apiKey: oc.apiKey, model: oc.model,
          system: 'You proofread OCR text. Reply with JSON only.', maxTokens: 4000,
          prompt: 'دقق إملائيًا النص التالي (عربي وإنجليزي، ناتج OCR). لا تغيّر المعنى ولا المصطلحات الطبية الصحيحة. أعد JSON فقط: {"corrections":[{"from":"الكلمة كما هي في النص","to":"التصحيح"}]}\nالنص:\n"""' + textarea.value.slice(0, 12000) + '"""' });
        var m = String(raw).match(/\{[\s\S]*\}/); var o = m ? JSON.parse(m[0]) : null;
        var sugs = ((o && o.corrections) || []).filter(function (c) {
          return c && c.from && c.to && c.from !== c.to && textarea.value.indexOf(c.from) >= 0;
        }).slice(0, 60).map(function (c) { return { from: String(c.from), to: String(c.to), count: 1 }; });
        render(sugs, oc.provider === 'muse' ? 'تدقيق Muse' : 'تدقيق Gemini');
      } catch (e) { status.textContent = classifyGeminiError(e, { online: navigator.onLine }).ar; }
      finally { gemBtn.disabled = false; }
    } }, 'تدقيق بالذكاء');
    host.append(el('div', { class: 'row wrap gap-s mt' }, localBtn, gemBtn, featSelect('ocr')), status, list);
  };

  /* Gemini study-plan card for the planner. ctx: {db, subjects, exams, toast, today} */
  api.mountPlanCard = async function (host, ctx) {
    var db = ctx.db;
    var saved = null, lastPlan = null;
    try { saved = await db.kvGet('stats', 'gemini-plan-record', null); } catch (e) { /* fresh */ }
    try { lastPlan = await db.kvGet('stats', 'gemini-plan-last', null); } catch (e) { /* fresh */ }
    var rec = saved && saved.subjects ? saved : {
      subjects: (ctx.subjects || []).slice(0, 8).map(function (s) {
        var ex = (ctx.exams || []).find(function (e) { return e.subjectId === s.id; });
        return { name: s.name, difficulty: 3, level: 'متوسط', exam: ex ? ex.date : '' };
      }),
      freeHours: [2, 2, 2, 2, 2, 4, 4], sessionMin: 50, goal: '', start: ctx.today, weeks: 2, constraints: ''
    };
    if (!rec.subjects.length) rec.subjects = [{ name: '', difficulty: 3, level: 'متوسط', exam: '' }];

    var card = el('div', { class: 'card', 'data-phase3-plan': '1' },
      el('h3', null, 'خطة دراسة Gemini — من سجلك الكامل'),
      el('p', { class: 'small muted' }, 'الخطة يولّدها Gemini بمفتاحك المحلي على هاتفك فقط، بعد أن يأخذ موادك وصعوبتها وزمنك الفاضي ومواعيد امتحاناتك وهدفك. لا توجد خطة محلية بديلة: إن غاب المفتاح أو مات تتوقف هنا برسالة واضحة. تُحفظ بياناتك على الجهاز فقط، وتُفحص الخطة قبل عرضها حتى لا تتجاوز زمنك الفاضي.'));
    var subjBox = el('div', null);
    function subjRow(s) {
      var name = el('input', { class: 'input', type: 'text', value: s.name || '', placeholder: 'اسم المادة', style: 'flex:2;min-width:120px' });
      var diff = el('select', { class: 'input', 'aria-label': 'درجة الصعوبة' },
        [1, 2, 3, 4, 5].map(function (d) { return el('option', { value: d, selected: Number(s.difficulty) === d ? '' : null }, 'صعوبة ' + d); }));
      var level = el('select', { class: 'input', 'aria-label': 'المستوى الحالي' },
        ['ضعيف', 'متوسط', 'جيد', 'ممتاز'].map(function (l) { return el('option', { value: l, selected: s.level === l ? '' : null }, l); }));
      var exam = el('input', { class: 'input', type: 'date', value: s.exam || '', 'aria-label': 'تاريخ الامتحان' });
      var row = el('div', { class: 'row wrap gap-s', style: 'margin:4px 0;align-items:center' }, name, diff, level, exam,
        el('button', { class: 'btn ghost small', type: 'button', 'aria-label': 'حذف المادة', onclick: function () { row.remove(); } }, '✕'));
      row._read = function () { return { name: name.value.trim(), difficulty: Number(diff.value), level: level.value, exam: exam.value }; };
      return row;
    }
    rec.subjects.forEach(function (s) { subjBox.append(subjRow(s)); });
    var freeInputs = {};
    var freeBox = el('div', { class: 'row wrap gap-s' });
    [6, 0, 1, 2, 3, 4, 5].forEach(function (wd) { // Saturday first
      var inp = el('input', { class: 'input', type: 'number', min: 0, max: 16, step: 0.5, value: rec.freeHours[wd] || 0, style: 'width:64px', 'aria-label': 'ساعات ' + DAY_AR[wd] });
      freeInputs[wd] = inp;
      freeBox.append(el('label', { class: 'small' }, DAY_AR[wd] + ' ', inp));
    });
    var sessionIn = el('input', { class: 'input', type: 'number', min: 15, max: 180, step: 5, value: rec.sessionMin || 50, style: 'width:80px' });
    var startIn = el('input', { class: 'input', type: 'date', value: rec.start || ctx.today });
    var weeksIn = el('input', { class: 'input', type: 'number', min: 1, max: 12, value: rec.weeks || 2, style: 'width:64px' });
    var goalIn = el('input', { class: 'input', type: 'text', value: rec.goal || '', placeholder: 'مثال: أجهّز للامتحان النهائي وأرفع مستواي في التشريح', style: 'width:100%' });
    var consIn = el('textarea', { class: 'input', rows: 2, placeholder: 'محاضرات/دوام/ظروف تؤثر على يومك (اختياري)', style: 'width:100%' });
    consIn.value = rec.constraints || '';
    var status = el('div', { class: 'small', role: 'status', style: 'margin:8px 0' });
    var out = el('div', null);

    function readRecord() {
      var freeHours = [0, 0, 0, 0, 0, 0, 0];
      Object.keys(freeInputs).forEach(function (wd) { freeHours[wd] = Number(freeInputs[wd].value) || 0; });
      return { subjects: [...subjBox.children].map(function (r) { return r._read(); }).filter(function (s) { return s.name; }),
        freeHours: freeHours, sessionMin: Number(sessionIn.value) || 50,
        start: startIn.value || ctx.today, weeks: Number(weeksIn.value) || 2,
        goal: goalIn.value.trim(), constraints: consIn.value.trim(), updated: Date.now() };
    }
    function renderPlan(v) {
      out.textContent = '';
      if (v.summary) out.append(el('p', null, v.summary));
      v.warnings.forEach(function (w) { out.append(el('div', { class: 'banner warn small' }, 'تنبيه Gemini: ' + w)); });
      v.days.forEach(function (d) {
        var box = el('div', { class: 'plan-row' },
          el('b', null, DAY_AR[d.weekday] + ' ' + d.date + ' — ' + d.totalMinutes + '/' + d.freeMinutes + ' دقيقة'));
        if (!d.sessions.length) box.append(el('span', { class: 'small muted' }, ' راحة'));
        d.sessions.forEach(function (s) {
          box.append(el('div', { class: 'small' }, '• ' + s.subject + ' (' + s.minutes + 'د): ' + s.task + (s.method ? ' — ' + s.method : '')));
        });
        out.append(box);
      });
      v.notes.forEach(function (n) { out.append(el('div', { class: 'small muted' }, '• ' + n)); });
      var mkBtn = el('button', { class: 'btn mt', type: 'button', onclick: async function () {
        mkBtn.disabled = true;
        try {
          var existing = await db.getAll('tasks');
          var seen = new Set(existing.map(function (t) { return t.date + '|' + t.title; }));
          var made = 0;
          for (var d of v.days) for (var s of d.sessions) {
            var title = 'خطة Gemini: ' + s.subject + ' — ' + s.task.slice(0, 80);
            if (seen.has(d.date + '|' + title)) continue;
            seen.add(d.date + '|' + title); // same-run duplicates (truncated titles) never double-create
            await db.create('tasks', { title: title, date: d.date, deadline: '', start: '', end: '', duration: s.minutes,
              priority: 'high', subjectId: null, documentId: null, documentName: '', section: s.subject, target: s.method || '',
              repeat: 'none', repeatUntil: '', done: false }, 'task');
            made++;
          }
          status.textContent = made ? 'أُنشئت ' + made + ' مهمة في المخطط من الخطة.' : 'مهام الخطة موجودة أصلًا في المخطط.';
          if (ctx.toast) ctx.toast(status.textContent, 'ok');
        } catch (e) { status.textContent = 'تعذّر إنشاء باقي المهام: ' + (e.message || e) + ' — ما أُنشئ قبل الفشل محفوظ، وإعادة الضغط تُكمل الناقص فقط بلا تكرار.'; }
        finally { mkBtn.disabled = false; }
      } }, 'حوّل جلسات الخطة إلى مهام');
      out.append(mkBtn);
    }
    if (lastPlan && lastPlan.days) {
      var lv = validatePlan(lastPlan, rec, { today: ctx.today });
      if (lv.ok) { status.textContent = 'آخر خطة Gemini محفوظة على الجهاز:'; renderPlan(lv); }
    }

    /* Exactly ONE provider request per explicit press, counted out loud.
       An invalid plan is never auto-retried: fixing it costs another
       request, so it happens only when Fariss presses the repair button
       that says so. (Quota gating itself lives in ai-generate — untouched.) */
    var planRequests = 0;
    async function requestPlanOnce(r, pc, prompt) {
      planRequests++;
      var n = planRequests;
      status.textContent = (pc.provider === 'muse' ? 'جاري توليد الخطة عبر Muse داخل APEX' : 'جاري توليد الخطة عبر Gemini بمفتاحك المحلي') +
        ' — طلب رقم ' + n + ' (طلب واحد بضغطتك دي، ما في إعادة خفية)...';
      var raw = await aiSvc().callModel({ provider: pc.provider, apiKey: pc.apiKey, model: pc.model,
        system: 'You are a study planner. Reply with JSON only, in Arabic.', maxTokens: 8000, prompt: prompt,
        gemBudget: { left: 1, used: 0 } }); // exactly ONE HTTP attempt: no hidden model/key/retry fallback
      var plan = parsePlan(raw);
      var checked = plan ? validatePlan(plan, r, { today: ctx.today })
        : { ok: false, violations: ['الرد لم يكن JSON صالحًا.'] };
      return { plan: plan, checked: checked, n: n };
    }
    function offerRepair(r, pc, violations) {
      out.textContent = '';
      status.textContent = 'لم تُعرض الخطة لأنها تخالف سجلك: ' + violations.join(' | ') +
        ' — ما أرسلت طلب إصلاح تلقائيًا عشان ما يستهلك من حصتك بدون تصريحك.';
      var fixBtn = el('button', { class: 'btn mt', type: 'button', onclick: async function () {
        fixBtn.disabled = true;
        try {
          var res = await requestPlanOnce(r, pc, buildPlanPrompt(r) +
            '\nخطتك السابقة رُفضت لهذه المخالفات، أصلحها كلها:\n- ' + violations.join('\n- '));
          if (!res.checked.ok) { offerRepair(r, pc, res.checked.violations); return; }
          try { await db.kvSet('stats', 'gemini-plan-last', res.plan); } catch (e) { /* best-effort */ }
          status.textContent = '✔ خطة جاهزة ومفحوصة بعد طلب الإصلاح رقم ' + res.n + ': لا يوم يتجاوز زمنك الفاضي.';
          renderPlan(res.checked);
        } catch (e) { status.textContent = classifyGeminiError(e, { online: navigator.onLine }).ar; }
        finally { fixBtn.disabled = false; }
      } }, 'أصلحها بطلب إضافي واحد (بيستهلك طلبًا من حصتك)');
      out.append(fixBtn);
    }
    var genBtn = el('button', { class: 'btn btn-primary', type: 'button', 'data-primary': '1', onclick: async function () {
      var r = readRecord(), v = validateRecord(r, ctx.today);
      if (!v.ok) { status.textContent = 'أكمل السجل أولًا: ' + v.errors.join(' '); return; }
      try { await db.kvSet('stats', 'gemini-plan-record', r); } catch (e) { /* save is best-effort */ }
      if (navigator.onLine === false) { status.textContent = classifyGeminiError(null, { online: false }).ar; return; }
      var pc = featCreds('plan'); if (pc.provider !== 'muse' && !pc.apiKey) { status.textContent = classifyGeminiError({ code: 'nokey' }).ar; return; }
      genBtn.disabled = true;
      try {
        var res = await requestPlanOnce(r, pc, buildPlanPrompt(r));
        if (!res.checked.ok) { offerRepair(r, pc, res.checked.violations); return; }
        try { await db.kvSet('stats', 'gemini-plan-last', res.plan); } catch (e) { /* best-effort */ }
        status.textContent = '✔ خطة جاهزة ومفحوصة (طلب واحد رقم ' + res.n + '): لا يوم يتجاوز زمنك الفاضي.';
        renderPlan(res.checked);
      } catch (e) { status.textContent = classifyGeminiError(e, { online: navigator.onLine }).ar; }
      finally { genBtn.disabled = false; }
    } }, 'ولّد الخطة (طلب واحد)');

    card.append(
      el('h4', { class: 'small' }, 'موادك: الاسم + درجة الصعوبة + مستواك الحالي + تاريخ الامتحان'),
      subjBox,
      el('button', { class: 'btn ghost small', type: 'button', onclick: function () { subjBox.append(subjRow({ name: '', difficulty: 3, level: 'متوسط', exam: '' })); } }, '+ مادة'),
      el('h4', { class: 'small mt' }, 'زمنك الفاضي كل يوم (ساعات)'), freeBox,
      el('div', { class: 'row wrap gap-s mt', style: 'align-items:center' },
        el('label', { class: 'small' }, 'طول الجلسة (دقيقة) ', sessionIn),
        el('label', { class: 'small' }, 'البدء ', startIn),
        el('label', { class: 'small' }, 'المدة (أسابيع) ', weeksIn)),
      el('div', { class: 'field mt' }, el('label', null, 'هدفك'), goalIn),
      el('div', { class: 'field' }, el('label', null, 'ظروفك وقيودك'), consIn),
      el('div', { class: 'row wrap gap-s mt' }, genBtn, featSelect('plan'),
        el('button', { class: 'btn ghost', type: 'button', onclick: function () { api.testKeyInto(status); } }, 'اختبر المفتاح'),
        el('button', { class: 'btn ghost', type: 'button', onclick: async function () {
          var r = readRecord();
          try { await db.kvSet('stats', 'gemini-plan-record', r); status.textContent = 'حُفظ سجلك على هذا الجهاز فقط.'; }
          catch (e) { status.textContent = 'تعذّر الحفظ: ' + (e.message || e); }
        } }, 'احفظ السجل')),
      status, out);
    host.append(card);
    return card;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global && global.document) global.ApexPhase3 = api;
})(typeof window !== 'undefined' ? window : globalThis);
