/* APEX 27 v10 (trial, DEVICE UNVERIFIED) — «أدوات التشريح» 41-50 +
   ملاحظات ناقصة 52/53/56/57/60. ملف واحد جديد، لا يعدّل أي ملف آخر:
   الربط = سطر <script defer> واحد على المنسّق. يفتح من زر عائم صغير
   يظهر في شاشتي #/anatomy و#/notes، أو window.ApexPickAnatomyNotes.open().
   الاستدعاء عبر حدث 'apex:summon-anatomy' {fjs:[...]} الموجود، والتحقق
   من وجود البنية عبر ApexAnatomyOverlay.search/resolveWord على فهرس
   BodyParts3D — البنية الغائبة تُقال صراحة «غير موجودة في ملف التشريح»
   ولا تُخترع أبدًا. البيانات في IndexedDB 'fariss-uni' الموجودة
   (notes/subjects/documents/blobs/cards/decks/questions/attempts)
   وlocalStorage للإعدادات المحلية. صفر شبكة من هذا الملف. */
(function () {
  'use strict';
  if (window.__apexPickAnatomyNotes) return; window.__apexPickAnatomyNotes = true;

  /* ---------- أدوات صغيرة ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').normalize('NFKC').toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  const uid = (p) => (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const plainOf = (html) => { const d = document.createElement('div'); d.innerHTML = String(html || ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (let i = 2; i < arguments.length; i++) {
      const c = arguments[i]; if (c == null || c === false) continue;
      (Array.isArray(c) ? c : [c]).forEach((x) => { if (x != null && x !== false) el.append(x && x.nodeType ? x : document.createTextNode(String(x))); });
    }
    return el;
  }
  const LS = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem('apan.' + k) || 'null'); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('apan.' + k, JSON.stringify(v)); } catch (e) { /* ممتلئ: نتجاهل بهدوء */ } }
  };

  /* ---------- IndexedDB الموجودة (نفس أسلوب apex-notes-max) ---------- */
  let dbP = null;
  const openDb = () => dbP || (dbP = new Promise((res, rej) => {
    const rq = indexedDB.open('fariss-uni');
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  }));
  async function tx(store, mode, fn) {
    const db = await openDb();
    if (!db.objectStoreNames.contains(store)) throw new Error('المخزن غير موجود: ' + store);
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      const out = fn(t.objectStore(store));
      t.oncomplete = () => res(out && out._v);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('abort'));
      if (out && out.onsuccess !== undefined) out.onsuccess = () => { out._v = out.result; };
    });
  }
  const getAll = (s) => tx(s, 'readonly', (o) => o.getAll()).catch(() => []);
  const getOne = (s, id) => tx(s, 'readonly', (o) => o.get(id)).catch(() => null);
  const put = (s, v) => tx(s, 'readwrite', (o) => o.put(v));

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  /* ---------- تنبيه صغير خاص باللوحة ---------- */
  let toastEl = null, toastT = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = h('div', { class: 'apan-toast', role: 'status' }); document.body.append(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3600);
  }
  const MISSING = 'غير موجودة في ملف التشريح';

  /* ---------- جسر التشريح الموجود ---------- */
  const OV = () => window.ApexAnatomyOverlay || null;
  let indexReady = null;
  function ensureIndex() {
    const ov = OV();
    if (!ov || !ov.resolveWord) return Promise.reject(new Error('وحدة التشريح غير محمّلة بعد'));
    if (!indexReady) indexReady = ov.resolveWord('femur').then(() => true).catch((e) => { indexReady = null; throw e; });
    return indexReady;
  }
  /* بحث متزامن بعد تحميل الفهرس؛ يعيد عناصر {fj,en,ar,side,sys,pack} */
  function searchIdx(q, limit) {
    const ov = OV(); if (!ov || !ov.search) return [];
    try { return ov.search(q, limit || 80) || []; } catch (e) { return []; }
  }
  /* مطابقة دقيقة بالاسم الإنجليزي (+ جهة اختيارية) — لا تخمين */
  function findExact(en, side) {
    const n = norm(en);
    return searchIdx(en, 120).filter((x) => norm(x.en) === n && (!side || x.side === side));
  }
  /* أقرب بنية موجودة فعلًا تحتوي الاسم (تُعلن كجزء/قريب، لا كالبنية نفسها) */
  function findContains(en, side) {
    const n = norm(en);
    return searchIdx(en, 120).filter((x) => norm(x.en).indexOf(n) >= 0 && (!side || x.side === side))
      .sort((a, b) => a.en.length - b.en.length);
  }
  function resolveStructure(en, side) {
    let exact = findExact(en, side);
    if (!exact.length && side) exact = findExact(en).filter((x) => !x.side); /* بنية وسطية بلا جهة */
    if (exact.length) return { items: exact, exact: true };
    let near = findContains(en, side);
    if (!near.length && side) near = findContains(en).filter((x) => !x.side);
    if (near.length) return { items: [near[0]], exact: false };
    return { items: [], exact: false };
  }
  const sideAr = (s) => s === 'right' ? 'يمين' : s === 'left' ? 'يسار' : '';
  const labelOf = (x) => (x.ar || x.en) + (x.en && x.ar ? ' · ' + x.en : '');

  /* 50: تسجيل اللمسات الناجحة محليًا */
  function recordTouches(items) {
    const touches = LS.get('touches', {});
    const now = Date.now();
    items.forEach((x) => {
      const t = touches[x.fj] || { fj: x.fj, en: x.en, ar: x.ar || '', side: x.side || '', sys: x.sys || '', count: 0, last: 0 };
      t.count++; t.last = now; t.en = x.en; t.ar = x.ar || t.ar;
      touches[x.fj] = t;
    });
    LS.set('touches', touches);
  }
  /* استدعاء فعلي عبر الحدث الموجود؛ يصغّر اللوحة إلا لو طُلب بقاؤها (49) */
  function summonItems(items, opts) {
    opts = opts || {};
    if (!items || !items.length) { toast('⚠️ ' + MISSING); return false; }
    recordTouches(items);
    window.dispatchEvent(new CustomEvent('apex:summon-anatomy', { detail: { fjs: items.map((x) => x.fj), explicit: true } }));
    if (!opts.keepPanel) minimizePanel();
    if (opts.msg) toast(opts.msg);
    return true;
  }
  async function summonByName(en, side, opts) {
    opts = opts || {};
    try { await ensureIndex(); } catch (e) { toast('⚠️ تعذّر تحميل فهرس التشريح'); return false; }
    const r = resolveStructure(en, side);
    if (!r.items.length) { toast('⚠️ «' + en + '» ' + MISSING); return false; }
    const msg = r.exact ? null : 'ℹ️ «' + en + '» نفسها ' + MISSING + ' — استدعيت أقرب جزء موجود: ' + r.items[0].en;
    return summonItems(r.items.slice(0, 1), Object.assign({}, opts, { msg: opts.msg || msg }));
  }

  /* ---------- بيانات محلية موثّقة عامة (تُتحقق من الفهرس وقت الاستعمال) ---------- */
  const BONES = [
    ['clavicle', 'الترقوة'], ['scapula', 'لوح الكتف'], ['humerus', 'العضد'], ['radius', 'الكعبرة'],
    ['ulna', 'الزند'], ['scaphoid', 'العظم الزورقي (الرسغ)'], ['lunate', 'العظم الهلالي'],
    ['trapezium', 'العظم المربعي'], ['hip bone', 'عظم الورك'], ['femur', 'عظم الفخذ'],
    ['patella', 'الرضفة'], ['tibia', 'الظنبوب (القصبة)'], ['fibula', 'الشظية'],
    ['calcaneus', 'عظم العقب'], ['talus', 'عظم الكاحل'], ['sacrum', 'العجز'],
    ['mandible', 'الفك السفلي'], ['frontal bone', 'العظم الجبهي'], ['parietal bone', 'العظم الجداري'],
    ['temporal bone', 'العظم الصدغي'], ['occipital bone', 'العظم القذالي'], ['sphenoid bone', 'العظم الوتدي'],
    ['ethmoid', 'العظم الغربالي'], ['maxilla', 'الفك العلوي'], ['zygomatic bone', 'العظم الوجني'],
    ['nasal bone', 'عظم الأنف'], ['atlas', 'الأطلس C1'], ['axis', 'المحور C2'],
    ['body of sternum', 'جسم عظم القص'], ['eighth rib', 'الضلع الثامن'],
    ['fifth lumbar vertebra', 'الفقرة القطنية الخامسة'], ['hyoid bone', 'العظم اللامي'],
    ['cuboid bone', 'العظم النردي'], ['navicular bone of foot', 'العظم الزورقي (القدم)'],
    ['first metacarpal bone', 'المشط الأول'], ['first metatarsal bone', 'المشط القدمي الأول']
  ];
  const QUIZ_POOL = BONES.map((b) => b[0]).concat([
    'brachialis', 'rectus femoris', 'gluteus maximus', 'gluteus medius', 'psoas major',
    'adductor magnus', 'soleus', 'tibialis anterior', 'semitendinosus', 'serratus anterior',
    'supraspinatus', 'subscapularis', 'teres minor', 'sciatic nerve', 'femoral nerve',
    'tibial nerve', 'common fibular nerve', 'obturator nerve', 'saphenous nerve', 'sural nerve',
    'brachial artery', 'femoral artery', 'popliteal artery', 'axillary artery',
    'common carotid artery', 'internal jugular vein', 'cephalic vein', 'basilic vein',
    'great saphenous vein', 'stomach', 'spleen', 'pancreas', 'gallbladder', 'kidney',
    'urinary bladder', 'diaphragm', 'trachea', 'esophagus', 'abdominal aorta', 'pituitary gland'
  ]);
  const ABSENT_NERVES = [
    ['median nerve', 'العصب المتوسط'], ['ulnar nerve', 'العصب الزندي'], ['radial nerve', 'العصب الكعبري'],
    ['axillary nerve', 'العصب الإبطي'], ['musculocutaneous nerve', 'العصب العضلي الجلدي'],
    ['trigeminal nerve', 'العصب ثلاثي التوائم'], ['facial nerve', 'العصب الوجهي'],
    ['vagus nerve', 'العصب الحائر'], ['phrenic nerve', 'العصب الحجابي'],
    ['accessory nerve', 'العصب الإضافي'], ['hypoglossal nerve', 'العصب تحت اللسان']
  ];
  const FRACTURES = [
    { bone: 'humerus', title: 'العنق الجراحي للعضد', text: 'كسر شائع عند كبار السن بعد سقوط على الكتف. الخطر: إصابة العصب الإبطي (ضعف العضلة الدالية وفقد إحساس «شارة الكتف») والشريان المنعطف الخلفي.', danger: 'العصب الإبطي' },
    { bone: 'humerus', title: 'فوق لقمتي العضد عند الأطفال', text: 'أشهر كسر مرفق عند الأطفال بعد سقوط على يد ممدودة. الخطر: الشريان العضدي والعصب المتوسط، ومتلازمة الحيز (فولكمان) إن تأخر العلاج.', danger: 'الشريان العضدي' },
    { bone: 'radius', title: 'كسر كوليس (نهاية الكعبرة)', text: 'سقوط على يد ممدودة؛ إزاحة ظهرية تعطي تشوّه «شوكة الطعام». مضاعفات: متلازمة النفق الرسغي وتمزّق وتر باسطة الإبهام الطويلة.', danger: 'العصب المتوسط' },
    { bone: 'scaphoid', title: 'كسر العظم الزورقي', text: 'ألم في «علبة السعوط» بعد سقوط على اليد. ترويته الدموية راجعة من الطرف البعيد، لذا كسر الخصر/القطب القريب مهدد بعدم الالتئام ونخر لاوعائي.', danger: 'نخر لاوعائي' },
    { bone: 'clavicle', title: 'كسر منتصف الترقوة', text: 'أشهر موضع كسر فيها (الثلث الأوسط) بعد سقوط على الكتف. الجزء الإنسي ترفعه العضلة القصية الترقوية الخشائية، والخطر النادر إصابة الأوعية تحت الترقوة أو قمة الرئة.', danger: 'الأوعية تحت الترقوة' },
    { bone: 'femur', title: 'كسر عنق عظم الفخذ', text: 'عند كبار السن بعد سقوط بسيط؛ قِصَر ودوران خارجي للطرف. الخطر: نخر لاوعائي لرأس الفخذ لأن التروية من الشريان المنعطف الإنسي.', danger: 'رأس الفخذ' },
    { bone: 'fibula', title: 'كسر عنق الشظية', text: 'الخطر الأهم ليس العظم بل العصب الشظوي المشترك الملتف حول العنق: سقوط القدم وفقد بسطها وانقلابها للخارج.', danger: 'العصب الشظوي المشترك' },
    { bone: 'calcaneus', title: 'كسر عظم العقب', text: 'بعد سقوط من ارتفاع على الكعبين؛ ابحث دائمًا عن كسر مصاحب في الفقرات القطنية، وانتبه لمتلازمة الحيز في القدم.', danger: 'الفقرات القطنية' },
    { bone: 'atlas', title: 'كسر جيفرسون (الأطلس C1)', text: 'كسر انفجاري للقوسين الأمامي والخلفي بعد حمل محوري على الرأس (غوص). قد ينجو الحبل الشوكي لأن القناة واسعة هنا.', danger: 'الحبل الشوكي' },
    { bone: 'axis', title: 'كسر الشنق (المحور C2)', text: 'كسر عنيقات الفقرة المحورية من فرط بسط الرقبة؛ قد يصاحبه انزلاق C2 على C3 وإصابة الحبل الشوكي.', danger: 'الحبل الشوكي' },
    { bone: 'patella', title: 'كسر الرضفة', text: 'بعد ضربة مباشرة أو شدّ عنيف لعضلة الفخذ رباعية الرؤوس؛ العجز عن بسط الركبة ضد الجاذبية يدل على تمزّق جهاز البسط.', danger: 'جهاز بسط الركبة' },
    { bone: 'mandible', title: 'كسر الفك السفلي', text: 'مواضع شائعة: جسم الفك وزاويته ولقمته؛ الكسر غالبًا مزدوج. انتبه لمجرى الهواء وخدر الشفة السفلية (العصب السنخي السفلي).', danger: 'مجرى الهواء' }
  ];
  const MOVEMENTS = [
    { joint: 'الكتف', moves: [
      ['ثني', [['deltoid', 'الدالية (أمامية)'], ['pectoralis major', 'الصدرية الكبرى'], ['biceps brachii', 'ذات الرأسين العضدية'], ['coracobrachialis', 'الغرابية العضدية']]],
      ['بسط', [['latissimus dorsi', 'الظهرية العريضة'], ['teres major', 'المدورة الكبرى'], ['deltoid', 'الدالية (خلفية)'], ['triceps brachii', 'ثلاثية الرؤوس']]],
      ['تبعيد', [['supraspinatus', 'فوق الشوكة (بداية)'], ['deltoid', 'الدالية (وسطى)'], ['serratus anterior', 'المنشارية الأمامية'], ['trapezius', 'شبه المنحرفة']]],
      ['تقريب', [['pectoralis major', 'الصدرية الكبرى'], ['latissimus dorsi', 'الظهرية العريضة'], ['teres major', 'المدورة الكبرى']]]
    ] },
    { joint: 'المرفق والساعد', moves: [
      ['ثني المرفق', [['biceps brachii', 'ذات الرأسين العضدية'], ['brachialis', 'العضدية'], ['brachioradialis', 'العضدية الكعبرية']]],
      ['بسط المرفق', [['triceps brachii', 'ثلاثية الرؤوس'], ['anconeus', 'المرفقية']]],
      ['كبّ الساعد', [['pronator teres', 'الكابة المدورة'], ['pronator quadratus', 'الكابة المربعة']]],
      ['استلقاء الساعد', [['supinator', 'الباسطة (المستلقية)'], ['biceps brachii', 'ذات الرأسين العضدية']]]
    ] },
    { joint: 'الورك', moves: [
      ['ثني', [['psoas major', 'القطنية الكبرى'], ['iliacus', 'الحرقفية'], ['rectus femoris', 'المستقيمة الفخذية'], ['sartorius', 'الخياطية']]],
      ['بسط', [['gluteus maximus', 'الألوية الكبرى'], ['semitendinosus', 'نصف الوترية'], ['biceps femoris', 'ذات الرأسين الفخذية']]],
      ['تبعيد', [['gluteus medius', 'الألوية الوسطى'], ['gluteus minimus', 'الألوية الصغرى'], ['tensor fasciae latae', 'موترة اللفافة العريضة']]],
      ['تقريب', [['adductor magnus', 'المقربة الكبرى'], ['adductor longus', 'المقربة الطويلة'], ['gracilis', 'الرشيقة']]]
    ] },
    { joint: 'الركبة والكاحل', moves: [
      ['بسط الركبة', [['rectus femoris', 'المستقيمة الفخذية'], ['vastus lateralis', 'المتسعة الوحشية'], ['vastus medialis', 'المتسعة الإنسية']]],
      ['ثني الركبة', [['biceps femoris', 'ذات الرأسين الفخذية'], ['semitendinosus', 'نصف الوترية'], ['gastrocnemius', 'بطنية الساق']]],
      ['ثني ظهري للكاحل', [['tibialis anterior', 'الظنبوبية الأمامية'], ['extensor hallucis longus', 'باسطة إبهام القدم الطويلة']]],
      ['ثني أخمصي للكاحل', [['gastrocnemius', 'بطنية الساق'], ['soleus', 'النعلية'], ['tibialis posterior', 'الظنبوبية الخلفية']]]
    ] }
  ];
  const REGIONS = [
    { name: 'طرف علوي', reps: ['humerus', 'radius', 'ulna', 'brachial artery', 'biceps brachii'] },
    { name: 'طرف سفلي', reps: ['femur', 'tibia', 'sciatic nerve', 'femoral artery', 'gluteus maximus'] },
    { name: 'صدر', reps: ['body of sternum', 'eighth rib', 'diaphragm', 'trachea', 'esophagus'] },
    { name: 'بطن وحوض', reps: ['stomach', 'spleen', 'pancreas', 'kidney', 'urinary bladder', 'abdominal aorta'] },
    { name: 'رأس ورقبة', reps: ['frontal bone', 'mandible', 'sphenoid bone', 'optic nerve', 'hyoid bone'] }
  ];
  const LAYERS = [
    { key: 'bone', name: '🦴 عظم', sys: ['skeleton'], hint: 'femur' },
    { key: 'muscle', name: '💪 عضلات', sys: ['muscles', 'sensory'], hint: 'biceps' },
    { key: 'nerve', name: '⚡ أعصاب', sys: ['nervous', 'lower-exact'], hint: 'nerve' },
    { key: 'vessel', name: '🩸 أوعية', sys: ['cardiovascular'], hint: 'artery' }
  ];

  /* ---------- الأنماط: خفيفة، RTL، بلا مساحة ضايعة ---------- */
  const css = document.createElement('style');
  css.textContent = [
    '.apan-fab{position:fixed;inset-inline-end:10px;bottom:calc(var(--bottom-h,68px) + 118px + env(safe-area-inset-bottom));z-index:99990;',
    '@media(min-width:901px){.apan-fab{bottom:124px}}body.apex-split-on .apan-fab,body:has(.doc-split) .apan-fab{display:none!important}',
    'body:has(.an-studio-root) #amr-fab,body:has(.an-studio-root) #apex-voice-saver-btn{display:none!important}body:has(.an-studio-root) .apan-fab{bottom:calc(var(--bottom-h,68px) + 172px + env(safe-area-inset-bottom))}@media(min-width:901px){body:has(.an-studio-root) .apan-fab{bottom:178px}}',
    'min-height:40px;padding:6px 12px;border-radius:999px;border:1px solid var(--border,#ccc);',
    'background:var(--surface,#fff);color:var(--text,#111);font:inherit;font-weight:700;font-size:.85rem;',
    'box-shadow:0 2px 10px rgba(0,0,0,.18);cursor:pointer}',
    '.apan-fab[hidden]{display:none}',
    '.apan-panel{position:fixed;inset-inline:0;bottom:0;z-index:99991;height:min(90dvh,760px);display:flex;flex-direction:column;',
    'background:var(--bg,var(--surface,#fff));color:var(--text,#111);border-top:2px solid var(--border,#ccc);',
    'border-radius:16px 16px 0 0;box-shadow:0 -4px 24px rgba(0,0,0,.25);direction:rtl}',
    '.apan-panel[hidden]{display:none}',
    '.apan-panel.mini{height:auto}',
    '.apan-panel *{box-sizing:border-box}',
    '.apan-head{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border,#ddd);flex-wrap:wrap}',
    '.apan-head h2{margin:0;font-size:1.05rem;flex:1;min-width:110px}',
    '.apan-panel button{min-height:42px;padding:7px 11px;border-radius:10px;border:1px solid var(--border,#ccc);',
    'background:var(--surface,#fff);color:var(--text,#111);font:inherit;font-weight:700;cursor:pointer}',
    '.apan-panel button.pri{background:var(--accent,#172B3A);color:#fff;border-color:transparent}',
    '.apan-panel button.on{outline:3px solid var(--accent,#172B3A);outline-offset:1px}',
    '.apan-panel button:disabled{opacity:.45;cursor:default}',
    '.apan-panel button.good{border-color:#1a7f37;background:rgba(26,127,55,.14)}',
    '.apan-panel button.bad{border-color:#b3261e;background:rgba(179,38,30,.12)}',
    '.apan-tabs,.apan-chips{display:flex;gap:6px;overflow-x:auto;padding:7px 10px;scrollbar-width:none}',
    '.apan-tabs{border-bottom:1px solid var(--border,#ddd)}',
    '.apan-tabs button,.apan-chips button{flex:0 0 auto;min-height:38px}',
    '.apan-body{flex:1;min-height:0;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:10px}',
    '.apan-panel.mini .apan-tabs,.apan-panel.mini .apan-body{display:none}',
    '.apan-note{font-size:.85rem;opacity:.85;line-height:1.6}',
    '.apan-warn{font-size:.88rem;line-height:1.6;border:1px dashed var(--border,#bbb);border-radius:10px;padding:8px 10px}',
    '.apan-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:7px}',
    '.apan-grid button{text-align:start;line-height:1.45}',
    '.apan-grid small{display:block;font-weight:400;opacity:.75;direction:ltr;text-align:end}',
    '.apan-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.apan-row>*{min-width:0}',
    '.apan-panel input[type=search],.apan-panel input[type=text],.apan-panel input[type=number],.apan-panel select,.apan-panel textarea{',
    'min-height:42px;padding:8px 10px;border-radius:10px;border:1px solid var(--border,#ccc);',
    'background:var(--surface,#fff);color:var(--text,#111);font:inherit;flex:1}',
    '.apan-panel textarea{width:100%;min-height:110px;line-height:1.7;resize:vertical}',
    '.apan-card{border:1px solid var(--border,#ddd);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px}',
    '.apan-card b{line-height:1.5}.apan-card p{margin:0;line-height:1.7;font-size:.92rem}',
    '.apan-danger{font-size:.85rem;font-weight:700}',
    '.apan-split{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-height:0}',
    '@media(max-width:640px){.apan-split{grid-template-columns:1fr}}',
    '.apan-view{border:1px solid var(--border,#ddd);border-radius:12px;overflow:auto;max-height:46dvh;min-height:140px;display:flex;align-items:center;justify-content:center}',
    '.apan-view img{max-width:100%;height:auto;display:block}',
    '.apan-view iframe{width:100%;height:44dvh;border:0}',
    '.apan-list{display:flex;flex-direction:column;gap:7px}',
    '.apan-list .apan-card{flex-direction:row;align-items:center;flex-wrap:wrap}',
    '.apan-list .apan-card .grow{flex:1;min-width:140px}',
    '.apan-score{font-weight:800}',
    '.apan-toast{position:fixed;inset-inline:12px;bottom:calc(132px + env(safe-area-inset-bottom));z-index:99999;',
    'background:var(--accent,#172B3A);color:#fff;border-radius:12px;padding:10px 14px;font-weight:700;line-height:1.6;',
    'opacity:0;pointer-events:none;transition:opacity .2s;direction:rtl;text-align:center}',
    '.apan-toast.on{opacity:1}',
    '.apan-banner{position:fixed;inset-inline:10px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:99989;',
    'background:var(--surface,#fff);color:var(--text,#111);border:1px solid var(--border,#bbb);border-radius:14px;',
    'padding:10px;box-shadow:0 2px 14px rgba(0,0,0,.2);direction:rtl;display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.apan-banner button{min-height:40px;padding:6px 11px;border-radius:10px;border:1px solid var(--border,#ccc);',
    'background:var(--surface,#fff);color:var(--text,#111);font:inherit;font-weight:700;cursor:pointer}'
  ].join('');
  document.head.append(css);

  /* ---------- هيكل اللوحة ---------- */
  const ANAT_TABS = [
    ['bone', '41 عظمة واحدة'], ['quiz', '42 سمِّ الجزء'], ['layers', '43 طبقات'],
    ['compare', '44 يمين/شمال'], ['nerve', '45 مسار عصب'], ['fracture', '46 كسور شائعة'],
    ['move', '47 عضلات الحركة'], ['region', '48 خريطة مناطق'], ['beside', '49 صورة جنب المجسم'],
    ['touch', '50 بطاقات لمساتي']
  ];
  const NOTE_TABS = [
    ['voice', '52 ملاحظة صوتية'], ['wrong', '53 سؤال غلط'], ['tags', '56 وسوم مقترحة'],
    ['backup', '57 نسخة مجدولة'], ['archive', '60 أرشيف مواد']
  ];
  let panel = null, bodyEl = null, chipsEl = null, fab = null;
  let curMain = 'anat', curSub = 'bone', besideUrl = null;

  function buildPanel() {
    if (panel) return panel;
    const head = h('div', { class: 'apan-head' },
      h('h2', null, '🦴 أدوات التشريح والملاحظات'),
      h('button', { type: 'button', onclick: () => panel.classList.toggle('mini') }, 'تصغير/تكبير'),
      h('button', { type: 'button', 'aria-label': 'إغلاق', onclick: closePanel }, '✕ إغلاق'));
    const tabs = h('div', { class: 'apan-tabs', role: 'tablist' },
      h('button', { type: 'button', id: 'apan-tab-anat', onclick: () => setMain('anat') }, '🦴 التشريح 41-50'),
      h('button', { type: 'button', id: 'apan-tab-notes', onclick: () => setMain('notes') }, '📝 الملاحظات'));
    chipsEl = h('div', { class: 'apan-chips' });
    bodyEl = h('div', { class: 'apan-body' });
    panel = h('section', { class: 'apan-panel', dir: 'rtl', 'aria-label': 'أدوات التشريح والملاحظات', hidden: true }, head, tabs, chipsEl, bodyEl);
    document.body.append(panel);
    return panel;
  }
  function setMain(main) {
    curMain = main;
    curSub = main === 'anat' ? 'bone' : 'voice';
    renderChips(); renderSub();
  }
  function renderChips() {
    const ta = $('#apan-tab-anat'), tn = $('#apan-tab-notes');
    if (ta) ta.classList.toggle('on', curMain === 'anat');
    if (tn) tn.classList.toggle('on', curMain === 'notes');
    chipsEl.textContent = '';
    (curMain === 'anat' ? ANAT_TABS : NOTE_TABS).forEach(([k, label]) => {
      chipsEl.append(h('button', {
        type: 'button', class: k === curSub ? 'on' : '',
        onclick: () => { curSub = k; renderChips(); renderSub(); }
      }, label));
    });
  }
  const RENDER = {};
  function renderSub() {
    bodyEl.textContent = '';
    bodyEl.scrollTop = 0;
    const fn = RENDER[curSub];
    if (fn) Promise.resolve(fn(bodyEl)).catch((e) => {
      bodyEl.append(h('div', { class: 'apan-warn' }, '⚠️ تعذّر فتح هذا القسم: ' + (e && e.message || e)));
    });
  }
  function openPanel(main, sub) {
    buildPanel();
    panel.hidden = false; panel.classList.remove('mini');
    if (main) { curMain = main; curSub = sub || (main === 'anat' ? 'bone' : 'voice'); }
    renderChips(); renderSub();
    syncOverlayTouches();
  }
  function closePanel() {
    if (panel) panel.hidden = true;
    if (besideUrl) { URL.revokeObjectURL(besideUrl); besideUrl = null; }
    stopRecording(true);
  }
  function minimizePanel() { if (panel && !panel.hidden) panel.classList.add('mini'); }
  /* لمسات من استدعاءات خارج اللوحة: نقرأ حالة المجسم الحالي عند الفتح فقط */
  function syncOverlayTouches() {
    try {
      const ov = OV(); if (!ov || !ov.state) return;
      const st = ov.state();
      if (st && st.open && st.fjs && st.fjs.length) {
        recordTouches(st.fjs.map((fj, i) => ({ fj, en: (st.ens || [])[i] || fj, ar: '', side: '', sys: '' })));
      }
    } catch (e) { /* اختياري */ }
  }
  function loading(el, msg) { el.append(h('div', { class: 'apan-note' }, msg || 'جارٍ التحميل…')); }
  async function needIndex(el) {
    loading(el, 'جارٍ تحميل فهرس البنى…');
    try { await ensureIndex(); el.textContent = ''; return true; }
    catch (e) {
      el.textContent = '';
      el.append(h('div', { class: 'apan-warn' }, '⚠️ تعذّر تحميل فهرس التشريح — افتح شاشة التشريح مرة ثم أعد المحاولة.'));
      return false;
    }
  }
  function structBtn(en, ar, side, opts) {
    const r = resolveStructure(en, side);
    const b = h('button', { type: 'button' }, ar || en, h('small', null, en));
    if (!r.items.length) {
      b.append(h('small', null, MISSING));
      b.onclick = () => toast('⚠️ «' + (ar || en) + '» ' + MISSING);
    } else {
      if (!r.exact) b.append(h('small', null, 'الموجود: ' + r.items[0].en));
      b.onclick = () => summonItems([r.items[0]], opts);
    }
    return b;
  }

  /* ---------- 41: جولة عظمة واحدة ---------- */
  RENDER.bone = async (el) => {
    if (!await needIndex(el)) return;
    let side = LS.get('boneSide', 'right');
    el.append(h('div', { class: 'apan-note' }, 'اختر عظمة لتُستدعى منفردة فوق الشاشة (تدوير 360° باللمس). الجهة:'));
    const row = h('div', { class: 'apan-row' });
    const grid = h('div', { class: 'apan-grid' });
    const search = h('input', { type: 'search', placeholder: '🔎 ابحث عن عظمة بالعربي أو الإنجليزي…', 'aria-label': 'بحث عظمة' });
    const draw = () => {
      row.textContent = '';
      [['right', 'يمين'], ['left', 'يسار'], ['', 'أي جهة']].forEach(([v, label]) => {
        row.append(h('button', { type: 'button', class: side === v ? 'on' : '', onclick: () => { side = v; LS.set('boneSide', v); draw(); } }, label));
      });
      grid.textContent = '';
      const q = norm(search.value);
      let shown = 0;
      BONES.forEach(([en, ar]) => {
        if (q && norm(ar).indexOf(q) < 0 && norm(en).indexOf(q) < 0) return;
        grid.append(structBtn(en, ar, side || undefined)); shown++;
      });
      if (q) { /* نتائج إضافية من الفهرس نفسه (عظام فقط) */
        searchIdx(search.value, 60).filter((x) => x.sys === 'skeleton' && (!side || x.side === side || !x.side))
          .slice(0, 24).forEach((x) => {
            grid.append(h('button', { type: 'button', onclick: () => summonItems([x]) },
              labelOf(x) + (x.side ? ' — ' + sideAr(x.side) : ''), h('small', null, x.en)));
            shown++;
          });
      }
      if (!shown) grid.append(h('div', { class: 'apan-warn' }, 'لا نتائج — جرّب اسمًا آخر، أو البنية ' + MISSING + '.'));
    };
    search.addEventListener('input', draw);
    el.append(row, search, grid);
    draw();
  };

  /* ---------- 42: اختبار «سمِّ الجزء» ---------- */
  RENDER.quiz = async (el) => {
    if (!await needIndex(el)) return;
    const pool = QUIZ_POOL.map((en) => ({ en, r: resolveStructure(en) })).filter((p) => p.r.items.length && p.r.exact);
    const score = LS.get('quiz', { ok: 0, total: 0, streak: 0, best: 0 });
    el.append(h('div', { class: 'apan-note' },
      'يظهر اسم بنية موجودة فعلًا في ملف التشريح — اخترها من الخيارات، والتصحيح فوري. بعد الإجابة يُستدعى المجسم للتحقق بعينك.'));
    const scoreEl = h('div', { class: 'apan-score' });
    const qEl = h('div', { class: 'apan-card' });
    const optsEl = h('div', { class: 'apan-grid' });
    const msgEl = h('div', { class: 'apan-note', role: 'status' });
    el.append(scoreEl, qEl, optsEl, msgEl);
    const drawScore = () => {
      scoreEl.textContent = '🏆 نقاطك المحلية: ' + score.ok + ' صح من ' + score.total +
        (score.total ? ' (' + Math.round(score.ok * 100 / score.total) + '%)' : '') +
        ' · سلسلة حالية ' + score.streak + ' · أفضل سلسلة ' + score.best;
    };
    let target = null, answered = false;
    const next = () => {
      answered = false; msgEl.textContent = '';
      target = pool[Math.floor(Math.random() * pool.length)];
      const sameSys = pool.filter((p) => p !== target && p.r.items[0].sys === target.r.items[0].sys);
      const others = pool.filter((p) => p !== target && sameSys.indexOf(p) < 0);
      const pick = (arr) => arr.splice(Math.floor(Math.random() * arr.length), 1)[0];
      const distract = [];
      while (distract.length < 3 && sameSys.length) distract.push(pick(sameSys));
      while (distract.length < 3 && others.length) distract.push(pick(others));
      const options = distract.concat([target]).sort(() => Math.random() - 0.5);
      const t = target.r.items[0];
      qEl.textContent = '';
      qEl.append(h('b', null, 'سمِّ الجزء: ' + (t.ar ? t.ar.replace(/\s*[—-]\s*(يمين|يسار)\s*$/, '') : t.en)),
        h('span', { class: 'apan-note' }, t.en + (t.side ? ' — ' + sideAr(t.side) : '')));
      optsEl.textContent = '';
      options.forEach((p) => {
        const x = p.r.items[0];
        const b = h('button', { type: 'button' },
          (x.ar ? x.ar.replace(/\s*[—-]\s*(يمين|يسار)\s*$/, '') : x.en), h('small', null, x.en));
        b.onclick = () => {
          if (answered) return; answered = true;
          const right = p === target;
          score.total++; if (right) { score.ok++; score.streak++; } else score.streak = 0;
          score.best = Math.max(score.best, score.streak);
          LS.set('quiz', score); drawScore();
          [...optsEl.children].forEach((c) => { c.disabled = true; });
          b.classList.add(right ? 'good' : 'bad');
          msgEl.textContent = right ? '✅ صح! يُستدعى المجسم الآن للتحقق.' :
            '❌ خطأ — الصح: ' + labelOf(t) + '. يُستدعى المجسم الصحيح الآن.';
          summonItems([t]);
        };
        optsEl.append(b);
      });
      drawScore();
    };
    el.append(h('div', { class: 'apan-row' },
      h('button', { type: 'button', class: 'pri', onclick: next }, '▶️ سؤال جديد'),
      h('button', { type: 'button', onclick: () => { LS.set('quiz', { ok: 0, total: 0, streak: 0, best: 0 }); Object.assign(score, { ok: 0, total: 0, streak: 0, best: 0 }); drawScore(); toast('صُفّرت النقاط المحلية'); } }, 'تصفير النقاط')));
    next();
  };

  /* ---------- 43: طبقات (استدعاءات بحث بصراحة) ---------- */
  RENDER.layers = async (el) => {
    if (!await needIndex(el)) return;
    el.append(h('div', { class: 'apan-warn' },
      'بصراحة: وحدة التشريح الحالية لا توفّر تحكمًا مباشرًا بإظهار/إخفاء الطبقات من هنا ' +
      '(أدراج الأنظمة والطبقات داخل شاشة التشريح نفسها). هذه الأزرار استدعاءات بحث: ' +
      'تختار الطبقة ثم تبحث وتستدعي بنى منها فعلًا من الفهرس.'));
    let layer = LAYERS[0];
    const row = h('div', { class: 'apan-row' });
    const search = h('input', { type: 'search', placeholder: '🔎 ابحث داخل الطبقة…', 'aria-label': 'بحث داخل الطبقة' });
    const grid = h('div', { class: 'apan-grid' });
    const draw = () => {
      row.textContent = '';
      LAYERS.forEach((L) => row.append(h('button', {
        type: 'button', class: layer === L ? 'on' : '',
        onclick: () => { layer = L; search.value = ''; draw(); }
      }, L.name)));
      grid.textContent = '';
      const q = search.value.trim() || layer.hint;
      const hits = searchIdx(q, 160).filter((x) => layer.sys.indexOf(x.sys) >= 0).slice(0, 36);
      if (!hits.length) {
        grid.append(h('div', { class: 'apan-warn' }, 'لا بنى مطابقة في طبقة «' + layer.name + '» — ربما ' + MISSING + ' بهذا الاسم.'));
        return;
      }
      hits.forEach((x) => grid.append(h('button', { type: 'button', onclick: () => summonItems([x]) },
        labelOf(x) + (x.side ? ' — ' + sideAr(x.side) : ''), h('small', null, x.en))));
    };
    search.addEventListener('input', draw);
    el.append(row, search, grid,
      h('button', { type: 'button', onclick: () => { location.hash = '#/anatomy'; closePanel(); } }, 'فتح شاشة التشريح (أدراج الأنظمة والطبقات هناك)'));
    draw();
  };

  /* ---------- 44: مقارنة يمين وشمال ---------- */
  RENDER.compare = async (el) => {
    if (!await needIndex(el)) return;
    el.append(h('div', { class: 'apan-note' }, 'اختر بنية مزدوجة ليُستدعى اليمين واليسار معًا للمقارنة. إن غابت جهة قلناها صراحة.'));
    const grid = h('div', { class: 'apan-grid' });
    const search = h('input', { type: 'search', placeholder: '🔎 أو اكتب اسم بنية (إنجليزي/عربي)…', 'aria-label': 'بحث بنية للمقارنة' });
    const out = h('div', { class: 'apan-list' });
    const compare = (en, ar) => {
      out.textContent = '';
      const r = findExact(en, 'right'), l = findExact(en, 'left'), mid = findExact(en).filter((x) => !x.side);
      if (r.length && l.length) {
        summonItems([r[0], l[0]], { msg: '⚖️ ' + (ar || en) + ': يمين + يسار معًا' });
      } else if (r.length || l.length) {
        const have = (r[0] || l[0]);
        out.append(h('div', { class: 'apan-warn' },
          '⚠️ «' + (ar || en) + '»: جهة ' + sideAr(have.side) + ' موجودة فقط، والمقابلة ' + MISSING + '.'),
          h('button', { type: 'button', class: 'pri', onclick: () => summonItems([have]) }, 'استدعِ الموجودة (' + sideAr(have.side) + ')'));
      } else if (mid.length) {
        out.append(h('div', { class: 'apan-warn' }, 'ℹ️ «' + (ar || en) + '» بنية وسطية واحدة بلا يمين/يسار في الفهرس.'),
          h('button', { type: 'button', class: 'pri', onclick: () => summonItems([mid[0]]) }, 'استدعِها منفردة'));
      } else {
        out.append(h('div', { class: 'apan-warn' }, '⚠️ «' + (ar || en) + '» ' + MISSING + ' أصلًا.'));
      }
    };
    BONES.concat([['sciatic nerve', 'العصب الوركي'], ['femoral artery', 'الشريان الفخذي'],
      ['gluteus maximus', 'الألوية الكبرى'], ['kidney', 'الكلية'], ['brachial artery', 'الشريان العضدي']])
      .forEach(([en, ar]) => grid.append(h('button', { type: 'button', onclick: () => compare(en, ar) }, ar, h('small', null, en))));
    const goBtn = h('button', { type: 'button', class: 'pri', onclick: () => {
      const q = search.value.trim(); if (!q) return;
      const hits = searchIdx(q, 40);
      const exact = hits.filter((x) => norm(x.en) === norm(q));
      if (exact.length) compare(exact[0].en, exact[0].ar);
      else if (hits.length) compare(hits[0].en, hits[0].ar);
      else { out.textContent = ''; out.append(h('div', { class: 'apan-warn' }, '⚠️ «' + q + '» ' + MISSING + '.')); }
    } }, 'قارن');
    el.append(h('div', { class: 'apan-row' }, search, goBtn), grid, out);
  };

  /* ---------- 45: مسار عصب ---------- */
  RENDER.nerve = async (el) => {
    if (!await needIndex(el)) return;
    el.append(h('div', { class: 'apan-note' },
      'الأعصاب المعروضة هنا موجودة فعلًا في فهرس ملف التشريح (أغلبها طرف سفلي). ' +
      'أعصاب الطرف العلوي الكبرى غائبة من الحزم الحالية — مذكورة تحت بصراحة ولا تُخترع.'));
    const search = h('input', { type: 'search', placeholder: '🔎 ابحث عن عصب…', 'aria-label': 'بحث عصب' });
    const grid = h('div', { class: 'apan-grid' });
    const draw = () => {
      grid.textContent = '';
      const q = search.value.trim() || 'nerve';
      const seen = {};
      const hits = searchIdx(q, 200).filter((x) => /nerve/i.test(x.en) || /عصب/.test(x.ar || ''))
        .filter((x) => { const k = norm(x.en) + '|' + x.side; if (seen[k]) return false; seen[k] = 1; return true; })
        .slice(0, 40);
      if (!hits.length) grid.append(h('div', { class: 'apan-warn' }, 'لا عصب مطابق — ربما ' + MISSING + '.'));
      hits.forEach((x) => grid.append(h('button', { type: 'button', onclick: () => summonItems([x]) },
        labelOf(x) + (x.side ? ' — ' + sideAr(x.side) : ''), h('small', null, x.en))));
    };
    search.addEventListener('input', draw);
    el.append(search, grid, h('b', null, 'غائبة من ملف التشريح الحالي:'));
    const absent = h('div', { class: 'apan-grid' });
    ABSENT_NERVES.forEach(([en, ar]) => absent.append(structBtn(en, ar)));
    el.append(absent);
    draw();
  };

  /* ---------- 46: كسور شائعة على العظمة ---------- */
  RENDER.fracture = async (el) => {
    if (!await needIndex(el)) return;
    el.append(h('div', { class: 'apan-note' }, 'بطاقات نصية محلية عامة للمراجعة (ليست بديلًا عن كتابك)، كل بطاقة مرتبطة باستدعاء عظمتها.'));
    const list = h('div', { class: 'apan-list' });
    FRACTURES.forEach((f) => {
      const r = resolveStructure(f.bone, 'right');
      list.append(h('div', { class: 'apan-card' },
        h('div', { class: 'grow' }, h('b', null, '🦴 ' + f.title), h('p', null, f.text),
          h('span', { class: 'apan-danger' }, '⚠️ انتبه: ' + f.danger)),
        r.items.length
          ? h('button', { type: 'button', class: 'pri', onclick: () => summonItems([r.items[0]]) }, 'استدعِ العظمة')
          : h('span', { class: 'apan-note' }, MISSING)));
    });
    el.append(list);
  };

  /* ---------- 47: عضلات كل حركة ---------- */
  RENDER.move = async (el) => {
    if (!await needIndex(el)) return;
    el.append(h('div', { class: 'apan-note' },
      'عضلات كل حركة نصيًا؛ اضغط عضلة لاستدعائها إن وُجدت في الفهرس. ' +
      'إن وُجد رأس/جزء منها فقط قلناه، وإن غابت كلها قلنا ' + MISSING + '.'));
    MOVEMENTS.forEach((g) => {
      el.append(h('b', null, 'مفصل ' + g.joint));
      g.moves.forEach(([move, muscles]) => {
        const grid = h('div', { class: 'apan-grid' });
        muscles.forEach(([en, ar]) => grid.append(structBtn(en, ar, 'right')));
        el.append(h('div', { class: 'apan-note' }, '• ' + move + ':'), grid);
      });
    });
  };

  /* ---------- 48: خريطة مناطق ---------- */
  RENDER.region = async (el) => {
    if (!await needIndex(el)) return;
    el.append(h('div', { class: 'apan-note' },
      'كل منطقة تستدعي ممثلات موجودة فعلًا من الفهرس معًا، أو افتح شاشة التشريح الكاملة بأدراجها.'));
    const grid = h('div', { class: 'apan-grid' });
    REGIONS.forEach((reg) => {
      grid.append(h('button', { type: 'button', onclick: () => {
        const items = [], missing = [];
        reg.reps.forEach((en) => {
          const r = resolveStructure(en, 'right');
          if (r.items.length) items.push(r.items[0]); else missing.push(en);
        });
        if (!items.length) { toast('⚠️ ممثلات منطقة ' + reg.name + ' ' + MISSING); return; }
        summonItems(items, { msg: '🗺️ منطقة ' + reg.name + ': ' + items.length + ' بنية' +
          (missing.length ? ' (غائب: ' + missing.join('، ') + ')' : '') });
      } }, '🗺️ ' + reg.name, h('small', null, reg.reps.join(' · '))));
    });
    el.append(grid, h('button', { type: 'button', class: 'pri',
      onclick: () => { location.hash = '#/anatomy'; closePanel(); } }, 'فتح شاشة التشريح الكاملة'));
  };

  /* ---------- 49: صورة/PDF من ملفك جنب المجسم ---------- */
  RENDER.beside = async (el) => {
    loading(el, 'جارٍ تحميل ملفاتك…');
    const docs = (await getAll('documents'))
      .filter((d) => d && d.blobId && (d.kind === 'image' || d.kind === 'pdf' ||
        /^(image\/|application\/pdf)/.test(d.mime || '') || /\.(png|jpe?g|webp|gif|pdf)$/i.test(d.name || '')))
      .sort((a, b) => (b.lastOpened || b.updated || 0) - (a.lastOpened || a.updated || 0))
      .slice(0, 80);
    el.textContent = '';
    el.append(h('div', { class: 'apan-note' },
      'اختر صورة أو PDF من ملفاتك فيظهر في نصف اللوحة، واستدعِ المجسم من النصف الثاني — اللوحة تبقى مفتوحة والمجسم يطفو فوقها قابلًا للسحب.'));
    if (!docs.length) {
      el.append(h('div', { class: 'apan-warn' }, 'لا صور أو PDF في مكتبتك بعد — ارفع ملفًا أولًا ثم ارجع هنا.'));
      return;
    }
    const sel = h('select', { 'aria-label': 'اختر ملفًا' },
      docs.map((d) => h('option', { value: d.id }, (d.kind === 'pdf' || /\.pdf$/i.test(d.name || '') ? '📕 ' : '🖼️ ') + (d.name || 'ملف'))));
    const view = h('div', { class: 'apan-view' }, h('span', { class: 'apan-note' }, 'اختر ملفًا لعرضه هنا'));
    const showDoc = async () => {
      const d = docs.find((x) => x.id === sel.value);
      if (!d) return;
      view.textContent = 'جارٍ فتح الملف…';
      const rec = await getOne('blobs', d.blobId);
      const blob = rec && (rec.blob || rec.data || (rec instanceof Blob ? rec : null));
      if (!blob) { view.textContent = ''; view.append(h('span', { class: 'apan-warn' }, '⚠️ محتوى الملف غير موجود على الجهاز.')); return; }
      if (besideUrl) URL.revokeObjectURL(besideUrl);
      besideUrl = URL.createObjectURL(blob);
      view.textContent = '';
      const isPdf = d.kind === 'pdf' || (blob.type || '').indexOf('pdf') >= 0 || /\.pdf$/i.test(d.name || '');
      view.append(isPdf
        ? h('iframe', { src: besideUrl, title: d.name || 'PDF' })
        : h('img', { src: besideUrl, alt: d.name || 'صورة من ملفك' }));
    };
    sel.addEventListener('change', showDoc);
    const q = h('input', { type: 'search', placeholder: '🔎 بنية للاستدعاء جنب الصورة…', 'aria-label': 'بحث بنية' });
    const results = h('div', { class: 'apan-grid' });
    const doSearch = async () => {
      results.textContent = '';
      try { await ensureIndex(); } catch (e) { results.append(h('div', { class: 'apan-warn' }, '⚠️ تعذّر تحميل فهرس التشريح.')); return; }
      const hits = searchIdx(q.value.trim() || 'femur', 60).slice(0, 18);
      if (!hits.length) { results.append(h('div', { class: 'apan-warn' }, '⚠️ ' + MISSING + ' بهذا الاسم.')); return; }
      hits.forEach((x) => results.append(h('button', { type: 'button', onclick: () => summonItems([x], { keepPanel: true }) },
        labelOf(x) + (x.side ? ' — ' + sideAr(x.side) : ''), h('small', null, x.en))));
    };
    q.addEventListener('input', doSearch);
    el.append(sel, h('div', { class: 'apan-split' },
      view,
      h('div', null, h('div', { class: 'apan-row' }, q), results)));
    /* الصورة تظهر فورًا؛ PDF ثقيل على هاتف ضعيف فينتظر ضغطة صريحة */
    const first = docs[0];
    if (first && first.kind !== 'pdf' && !/\.pdf$/i.test(first.name || '')) showDoc();
    else {
      view.textContent = '';
      view.append(h('button', { type: 'button', class: 'pri', onclick: showDoc }, '📕 اعرض الملف المختار'));
    }
    doSearch();
  };

  /* ---------- 50: بطاقات تشريح من لمساتك ---------- */
  RENDER.touch = async (el) => {
    const touches = Object.values(LS.get('touches', {})).sort((a, b) => b.last - a.last);
    el.append(h('div', { class: 'apan-note' },
      'كل استدعاء ناجح من هذه اللوحة (وما كان مفتوحًا في المجسم عند فتحها) يُسجَّل محليًا هنا. ' +
      'زر البطاقات ينشئ بطاقة مراجعة لكل بنية في مجموعة «تشريحي» بلا تكرار.'));
    if (!touches.length) {
      el.append(h('div', { class: 'apan-warn' }, 'لا لمسات مسجلة بعد — استدعِ أي بنية من الأقسام 41-49 ثم ارجع.'));
      return;
    }
    const list = h('div', { class: 'apan-list' });
    touches.slice(0, 60).forEach((t) => {
      list.append(h('div', { class: 'apan-card' },
        h('div', { class: 'grow' }, h('b', null, (t.ar || t.en) + (t.side ? ' — ' + sideAr(t.side) : '')),
          h('div', { class: 'apan-note' }, t.en + ' · لمستها ' + t.count + ' مرة')),
        h('button', { type: 'button', onclick: () => summonByName(t.en, t.side || undefined) }, 'استدعِ')));
    });
    const msg = h('div', { class: 'apan-note', role: 'status' });
    el.append(list, h('div', { class: 'apan-row' },
      h('button', { type: 'button', class: 'pri', onclick: async () => {
        msg.textContent = 'جارٍ إنشاء البطاقات…';
        try {
          const decks = await getAll('decks');
          let deck = decks.find((d) => norm(d.name) === norm('تشريحي'));
          const now = Date.now();
          if (!deck) {
            deck = { id: uid('deck'), name: 'تشريحي', parentId: null, created: now, updated: now };
            await put('decks', deck);
          }
          const cards = await getAll('cards');
          const have = new Set(cards.filter((c) => c.deckId === deck.id)
            .map((c) => c.guid || norm(plainOf((c.fields || {}).front || ''))));
          let made = 0, skipped = 0;
          for (const t of touches) {
            const guid = 'apan-anat-' + t.fj;
            if (have.has(guid)) { skipped++; continue; }
            await put('cards', {
              id: uid('card'), deckId: deck.id, noteId: uid('note'), guid, ord: 0, type: 'basic',
              fields: {
                front: '🦴 ما اسم هذه البنية التشريحية؟' + (t.side ? ' (' + sideAr(t.side) + ')' : ''),
                back: '<b>' + esc(t.ar || t.en) + '</b><br>' + esc(t.en) +
                  (t.side ? ' — ' + sideAr(t.side) : '') + (t.sys ? '<br>النظام: ' + esc(t.sys) : '')
              },
              tags: ['تشريح'], created: now, updated: now,
              state: 'new', step: 0, due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0
            });
            made++;
          }
          msg.textContent = '✅ أُنشئت ' + made + ' بطاقة في مجموعة «تشريحي»' +
            (skipped ? '، وتُخطّيت ' + skipped + ' موجودة أصلًا بلا تكرار' : '') + '. راجعها من شاشة البطاقات.';
        } catch (e) { msg.textContent = '⚠️ تعذّر إنشاء البطاقات: ' + (e && e.message || e); }
      } }, '🃏 اعمل بطاقات من لمساتي'),
      h('button', { type: 'button', onclick: () => { LS.set('touches', {}); renderSub(); toast('مُسح سجل اللمسات المحلي'); } }, 'مسح اللمسات')), msg);
  };

  /* ---------- ملاحظات: حفظ موحّد بنفس شكل apex-notes-max ---------- */
  async function saveNote(note) {
    note.updated = Date.now();
    note.searchText = norm((note.title || '') + ' ' + plainOf(note.body) + ' ' + (note.tags || []).join(' '));
    await put('notes', note);
    return note;
  }
  function newNote(title, body, tags, links) {
    const now = Date.now();
    return { id: uid('note'), title: title || '', body: body || '<p></p>', tags: tags || [],
      subjectId: null, documentId: null, favorite: 0, pinned: 0, folder: null,
      links: links || [], ink: [], created: now, updated: now, searchText: '' };
  }
  async function liveNotes() {
    return (await getAll('notes')).filter((n) => n && !n.trashedAt)
      .sort((a, b) => (b.updated || 0) - (a.updated || 0));
  }

  /* ---------- 52: ملاحظة صوتية تُهيكل ---------- */
  let recorder = null, recChunks = [], recStream = null, recog = null, lastAudioBlob = null;
  function stopRecording(silent) {
    try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch (e) { /* تجاهل */ }
    try { if (recog) recog.stop(); } catch (e) { /* تجاهل */ }
    if (recStream) { recStream.getTracks().forEach((t) => t.stop()); recStream = null; }
    if (!silent) recorder = null;
  }
  /* هيكلة محلية: عناوين من كلمات مفتاحية + نقاط من الجمل */
  function structureText(raw) {
    const text = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    const heads = ['تعريف', 'الوظيفة', 'وظيفة', 'المنشأ', 'المرتكز', 'التغذية', 'الأهمية السريرية',
      'سريريًا', 'سريريا', 'ملخص', 'الخلاصة', 'مهم', 'أولًا', 'اولا', 'ثانيًا', 'ثانيا', 'ثالثًا', 'ثالثا', 'مثال'];
    const sentences = text.split(/(?<=[.!؟?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    const lines = [];
    let inList = false;
    sentences.forEach((s) => {
      const head = heads.find((k) => norm(s).indexOf(norm(k)) === 0 || norm(s).indexOf(norm(k) + ' ') === 0);
      if (head && s.length < 90) { lines.push('# ' + s.replace(/[:：]$/, '')); inList = false; }
      else if (s.length <= 160) { lines.push('- ' + s); inList = true; }
      else { lines.push(s); inList = false; }
    });
    return lines.join('\n');
  }
  function structuredToHtml(structured) {
    let html = '', inUl = false;
    String(structured || '').split('\n').forEach((line) => {
      const s = line.trim(); if (!s) return;
      if (s.indexOf('# ') === 0) {
        if (inUl) { html += '</ul>'; inUl = false; }
        html += '<h2>' + esc(s.slice(2)) + '</h2>';
      } else if (s.indexOf('- ') === 0) {
        if (!inUl) { html += '<ul>'; inUl = true; }
        html += '<li>' + esc(s.slice(2)) + '</li>';
      } else {
        if (inUl) { html += '</ul>'; inUl = false; }
        html += '<p>' + esc(s) + '</p>';
      }
    });
    if (inUl) html += '</ul>';
    return html || '<p></p>';
  }
  RENDER.voice = async (el) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    el.append(h('div', { class: 'apan-note' },
      'سجّل بصوتك أو ارفع ملف صوت، حوّل الكلام لنص، هيكله محليًا (عناوين/نقاط) ثم احفظه ملاحظة.'));
    if (!SR) el.append(h('div', { class: 'apan-warn' },
      '⚠️ بصراحة: متصفحك لا يدعم تحويل الكلام لنص (webkitSpeechRecognition غير متاح) — ' +
      'التسجيل والرفع يعملان للاستماع والحفظ، والنص يُكتب يدويًا تحت.'));
    else el.append(h('div', { class: 'apan-note' },
      'ℹ️ التحويل لنص يعمل من الميكروفون مباشرة أثناء الكلام؛ ملف صوت مرفوع لا يمكن تحويله داخل المتصفح — يُحفظ مع الملاحظة للاستماع.'));
    const status = h('div', { class: 'apan-note', role: 'status' });
    const audio = h('audio', { controls: true, style: 'width:100%' });
    audio.hidden = true;
    const raw = h('textarea', { placeholder: 'النص هنا (من صوتك أو كتابة يدوية)…', 'aria-label': 'نص الملاحظة الصوتية', dir: 'auto' });
    const structured = h('textarea', { placeholder: 'الهيكلة تظهر هنا قابلة للتعديل (# عنوان، - نقطة)…', 'aria-label': 'النص المهيكل', dir: 'auto' });
    const title = h('input', { type: 'text', placeholder: 'عنوان الملاحظة…', 'aria-label': 'العنوان', dir: 'auto' });
    let audioUrl = null;
    const setAudio = (blob, label) => {
      lastAudioBlob = blob;
      if (window.ApexPersistentAudio) {
        window.ApexPersistentAudio.load({ id: 'apan-voice:' + Date.now(), title: 'ملاحظة صوتية', blob, autoplay: true });
        audio.hidden = true;
      } else {
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        audioUrl = URL.createObjectURL(blob);
        audio.src = audioUrl; audio.hidden = false;
      }
      status.textContent = label + ' (' + Math.max(1, Math.round(blob.size / 1024)) + 'KB) — سيُحفظ الصوت مع الملاحظة.';
    };
    const recBtn = h('button', { type: 'button', class: 'pri' }, '🎙️ ابدأ التسجيل');
    recBtn.onclick = async () => {
      if (recorder && recorder.state === 'recording') { stopRecording(); recBtn.textContent = '🎙️ ابدأ التسجيل'; return; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
        status.textContent = '⚠️ التسجيل غير متاح في هذا المتصفح — ارفع ملف صوت أو اكتب يدويًا.';
        return;
      }
      try {
        recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recChunks = [];
        recorder = new MediaRecorder(recStream);
        recorder.ondataavailable = (e) => { if (e.data && e.data.size) recChunks.push(e.data); };
        recorder.onstop = () => {
          if (recChunks.length) setAudio(new Blob(recChunks, { type: recorder.mimeType || 'audio/webm' }), '✅ سُجّل الصوت');
          if (recStream) { recStream.getTracks().forEach((t) => t.stop()); recStream = null; }
        };
        recorder.start();
        recBtn.textContent = '⏹️ أوقف التسجيل';
        status.textContent = '🔴 جارٍ التسجيل… تكلّم الآن.';
        if (SR) {
          recog = new SR();
          recog.lang = 'ar-EG'; recog.continuous = true; recog.interimResults = true;
          let finalText = raw.value ? raw.value + ' ' : '';
          recog.onresult = (e) => {
            let interim = '';
            for (let i = e.resultIndex; i < e.results.length; i++) {
              if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' ';
              else interim += e.results[i][0].transcript;
            }
            raw.value = (finalText + interim).trim();
          };
          recog.onerror = (e) => { status.textContent = '⚠️ تعذّر تحويل الكلام لنص (' + (e.error || 'خطأ') + ') — التسجيل نفسه محفوظ، واكتب النص يدويًا.'; };
          try { recog.start(); } catch (e) { /* يعمل التسجيل وحده */ }
        }
      } catch (e) {
        status.textContent = '⚠️ تعذّر فتح الميكروفون (إذن مرفوض؟) — ارفع ملف صوت أو اكتب يدويًا.';
      }
    };
    const fileIn = h('input', { type: 'file', accept: 'audio/*', 'aria-label': 'رفع ملف صوت', style: 'display:none' });
    fileIn.addEventListener('change', () => {
      const f = fileIn.files && fileIn.files[0];
      if (f) setAudio(f, '✅ رُفع ملف الصوت: ' + f.name);
    });
    el.append(h('div', { class: 'apan-row' }, recBtn,
      h('button', { type: 'button', onclick: () => fileIn.click() }, '⬆️ ارفع صوتًا'), fileIn),
      status, audio, raw,
      h('div', { class: 'apan-row' },
        h('button', { type: 'button', onclick: () => {
          structured.value = structureText(raw.value);
          if (!structured.value) toast('اكتب أو سجّل نصًا أولًا');
          if (!title.value && structured.value) title.value = structured.value.split('\n')[0].replace(/^[#-]\s*/, '').slice(0, 60);
        } }, '🧱 هيكل النص محليًا')),
      structured, title,
      h('button', { type: 'button', class: 'pri', onclick: async () => {
        const bodyText = structured.value.trim() || structureText(raw.value);
        if (!bodyText && !lastAudioBlob) { toast('لا نص ولا صوت للحفظ'); return; }
        const links = [];
        if (lastAudioBlob) {
          const blobId = uid('blob');
          try {
            await put('blobs', { id: blobId, blob: lastAudioBlob, size: lastAudioBlob.size, type: lastAudioBlob.type || 'audio/webm' });
            links.push({ type: 'audio', blobId, label: '🎙️ التسجيل الصوتي' });
          } catch (e) { toast('⚠️ تعذّر حفظ الصوت نفسه — ستُحفظ الملاحظة النصية فقط'); }
        }
        const note = await saveNote(newNote(title.value.trim() || 'ملاحظة صوتية',
          structuredToHtml(bodyText), ['صوتية'], links));
        lastAudioBlob = null;
        toast('✅ حُفظت الملاحظة الصوتية المهيكلة');
        location.hash = '#/notes/' + note.id; closePanel();
      } }, '💾 احفظ كملاحظة'));
  };

  /* ---------- 53: ربط ملاحظة بسؤال غلط ---------- */
  RENDER.wrong = async (el) => {
    loading(el, 'جارٍ جمع أسئلتك الغلط…');
    const [attempts, questions, notes] = await Promise.all([getAll('attempts'), getAll('questions'), liveNotes()]);
    const qById = {};
    questions.forEach((q) => { if (q && q.id) qById[q.id] = q; });
    const wrong = {};
    attempts.forEach((a) => {
      if (!a) return;
      const snap = {};
      (a.snapshot || a.questions || []).forEach((q) => { if (q && q.id) snap[q.id] = q; });
      const detail = a.detail || a.details || a.items || [];
      (Array.isArray(detail) ? detail : []).forEach((d) => {
        if (!d || d.correct !== false || !d.qid) return;
        const q = qById[d.qid] || snap[d.qid] || { id: d.qid, text: '' };
        const w = wrong[d.qid] || { q, count: 0, last: 0 };
        w.count++; w.last = Math.max(w.last, a.ts || 0); w.q = q;
        wrong[d.qid] = w;
      });
    });
    const list = Object.values(wrong).sort((a, b) => b.count - a.count || b.last - a.last).slice(0, 60);
    el.textContent = '';
    el.append(h('div', { class: 'apan-note' },
      'أسئلة أخطأت فيها من محاولات امتحاناتك. اربط أي سؤال بملاحظة جديدة أو موجودة (رابط نوع question داخل links).'));
    if (!list.length) {
      el.append(h('div', { class: 'apan-warn' }, 'لا أسئلة غلط مسجلة بعد — حلّ امتحانًا أولًا وستظهر أخطاؤك هنا.'));
      return;
    }
    const correctText = (q) => {
      if (Array.isArray(q.options) && q.correct != null && q.options[q.correct] != null) return String(q.options[q.correct]);
      if (Array.isArray(q.answers) && q.answers.length) return q.answers.join(' | ');
      if (q.answer != null) return String(q.answer);
      return '';
    };
    const out = h('div', { class: 'apan-list' });
    list.forEach(({ q, count }) => {
      const qText = plainOf(q.text || q.question || q.title || '') || '(سؤال بلا نص محفوظ)';
      const corr = correctText(q);
      const sel = h('select', { 'aria-label': 'اختر ملاحظة للربط' },
        h('option', { value: '' }, '➕ ملاحظة جديدة لهذا السؤال'),
        notes.slice(0, 80).map((n) => h('option', { value: n.id }, n.title || 'بدون عنوان')));
      const appendChk = h('input', { type: 'checkbox', checked: true, 'aria-label': 'أضف قسمًا في نهاية الملاحظة' });
      out.append(h('div', { class: 'apan-card' },
        h('div', { class: 'grow' }, h('b', null, '❌ ' + qText.slice(0, 220)),
          h('div', { class: 'apan-note' }, 'أخطأت فيه ' + count + ' مرة' + (corr ? ' · الصواب: ' + corr.slice(0, 160) : ''))),
        h('div', { class: 'apan-row' }, sel,
          h('label', { class: 'apan-note' }, appendChk, ' أضف قسمًا بالملاحظة'),
          h('button', { type: 'button', class: 'pri', onclick: async () => {
            const section = '<h2>⚠️ سؤال أخطأت فيه</h2><p>' + esc(qText) + '</p>' +
              (corr ? '<p><b>الصواب:</b> ' + esc(corr) + '</p>' : '') +
              '<p><b>سبب خطئي:</b> </p><p><b>قاعدة تمنع تكراره:</b> </p>';
            let note;
            if (sel.value) {
              note = notes.find((n) => n.id === sel.value) || await getOne('notes', sel.value);
              if (!note) { toast('⚠️ الملاحظة غير موجودة'); return; }
              note.links = Array.isArray(note.links) ? note.links : [];
              if (!note.links.some((l) => l.type === 'question' && l.questionId === q.id)) {
                note.links.push({ type: 'question', questionId: q.id, label: qText.slice(0, 80) });
              }
              if (appendChk.checked) note.body = (note.body || '<p></p>') + section;
              note.tags = [...new Set((note.tags || []).concat(['أخطاء']))];
              await saveNote(note);
            } else {
              note = await saveNote(newNote('خطأ: ' + qText.slice(0, 60), section, ['أخطاء'],
                [{ type: 'question', questionId: q.id, label: qText.slice(0, 80) }]));
            }
            toast('✅ رُبط السؤال بالملاحظة');
            location.hash = '#/notes/' + note.id; closePanel();
          } }, '🔗 اربط'))));
    });
    el.append(out);
  };

  /* ---------- 56: وسوم مقترحة محليًا ---------- */
  const TAG_RULES = [
    ['تشريح', ['تشريح', 'anatomy', 'عظم', 'bone', 'عضلة', 'muscle', 'مفصل', 'joint']],
    ['عضلات', ['عضلة', 'muscle', 'منشأ', 'مرتكز', 'origin', 'insertion']],
    ['عظام', ['عظم', 'bone', 'كسر', 'fracture']],
    ['أعصاب', ['عصب', 'nerve', 'plexus', 'ضفيرة']],
    ['أوعية', ['شريان', 'artery', 'وريد', 'vein']],
    ['قلب', ['قلب', 'heart', 'cardiac', 'بطين', 'أذين']],
    ['تنفسي', ['رئة', 'lung', 'تنفس', 'respiratory', 'قصبة']],
    ['هضمي', ['معدة', 'stomach', 'كبد', 'liver', 'أمعاء', 'digestive']],
    ['كلى', ['كلية', 'kidney', 'renal', 'بول']],
    ['أعصاب-مركزية', ['دماغ', 'brain', 'حبل شوكي', 'spinal']],
    ['فسيولوجي', ['فسيولوجي', 'physiology', 'وظيفة', 'ضغط الدم']],
    ['باثولوجي', ['باثولوجي', 'pathology', 'التهاب', 'ورم', 'tumor']],
    ['فارماكولوجي', ['دواء', 'drug', 'pharmacology', 'جرعة', 'مستقبل']],
    ['ميكروبيولوجي', ['بكتيريا', 'bacteria', 'فيروس', 'virus', 'عدوى']],
    ['كيمياء-حيوية', ['إنزيم', 'enzyme', 'بروتين', 'protein', 'أيض', 'metabolism']],
    ['سريري', ['سريري', 'clinical', 'مريض', 'تشخيص', 'diagnosis', 'علاج']],
    ['امتحان', ['امتحان', 'exam', 'سؤال', 'فخ']],
    ['مقارنة', ['مقارنة', 'compare', 'الفرق بين', 'أوجه']],
    ['أخطاء', ['خطأ', 'أخطأت', 'غلط', 'mistake']],
    ['ملخص', ['ملخص', 'summary', 'خلاصة']],
    ['أرقام', ['قيم', 'أرقام', 'mmhg', 'mg/dl']],
    ['طرف-علوي', ['عضد', 'humerus', 'كتف', 'shoulder', 'مرفق', 'رسغ']],
    ['طرف-سفلي', ['فخذ', 'femur', 'ركبة', 'knee', 'كاحل', 'ساق']],
    ['صدر', ['صدر', 'thorax', 'ضلع', 'rib', 'قص']],
    ['بطن', ['بطن', 'abdomen', 'حوض', 'pelvis']],
    ['رأس-ورقبة', ['جمجمة', 'skull', 'فك', 'mandible', 'رقبة']]
  ];
  function suggestTags(title, text) {
    const hay = norm((title || '') + ' ' + (text || ''));
    const out = [];
    TAG_RULES.forEach(([tag, keys]) => {
      if (keys.some((k) => hay.indexOf(norm(k)) >= 0)) out.push(tag);
    });
    /* كلمات إنجليزية طبية متكررة تصلح وسومًا */
    const freq = {};
    (String(text || '').toLowerCase().match(/[a-z][a-z-]{4,}/g) || []).forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
    Object.keys(freq).filter((w) => freq[w] >= 3).sort((a, b) => freq[b] - freq[a]).slice(0, 4)
      .forEach((w) => { if (out.indexOf(w) < 0) out.push(w); });
    return out.slice(0, 12);
  }
  RENDER.tags = async (el) => {
    const notes = await liveNotes();
    el.append(h('div', { class: 'apan-note' },
      'اقتراح وسوم من عنوان/نص الملاحظة محليًا (كلمات مفتاحية طبية) — اضغط وسمًا لإضافته فورًا.'));
    const sel = h('select', { 'aria-label': 'اختر ملاحظة' },
      h('option', { value: '' }, '— أو الصق نصًا تحت —'),
      notes.slice(0, 80).map((n) => h('option', { value: n.id }, (n.title || 'بدون عنوان') + ((n.tags || []).length ? ' (#' + n.tags.join(' #') + ')' : ''))));
    const paste = h('textarea', { placeholder: 'أو الصق عنوان/نص ملاحظة هنا للاقتراح فقط…', 'aria-label': 'نص للاقتراح', dir: 'auto' });
    const chips = h('div', { class: 'apan-row' });
    const draw = () => {
      chips.textContent = '';
      const note = notes.find((n) => n.id === sel.value);
      const title = note ? note.title : '';
      const text = note ? plainOf(note.body) : paste.value;
      if (!title && !text.trim()) { chips.append(h('span', { class: 'apan-note' }, 'اختر ملاحظة أو الصق نصًا.')); return; }
      const sugg = suggestTags(title, text);
      if (!sugg.length) { chips.append(h('span', { class: 'apan-note' }, 'لا وسوم مقترحة من هذا النص.')); return; }
      sugg.forEach((tag) => {
        const have = note && (note.tags || []).indexOf(tag) >= 0;
        chips.append(h('button', { type: 'button', class: have ? 'on' : '', disabled: have || undefined,
          onclick: async () => {
            if (!note) { toast('اختر ملاحظة أولًا ليُضاف الوسم إليها: #' + tag); return; }
            note.tags = [...new Set((note.tags || []).concat([tag]))];
            await saveNote(note);
            toast('✅ أُضيف #' + tag + ' إلى «' + (note.title || 'بدون عنوان') + '»');
            draw();
          } }, (have ? '✓ #' : '+ #') + tag));
      });
    };
    sel.addEventListener('change', draw);
    paste.addEventListener('input', draw);
    el.append(sel, paste, chips);
    draw();
  };

  /* ---------- 57: نسخة مجدولة محلية للملاحظات ---------- */
  async function exportNotesJson() {
    const notes = await getAll('notes');
    download(new Blob([JSON.stringify(
      { app: 'APEX27-notes', version: 2, exportedAt: new Date().toISOString(), notes }, null, 1)],
      { type: 'application/json' }), 'apex-notes-backup.json');
    return notes.length;
  }
  const fmtDate = (ts) => ts ? new Date(ts).toLocaleString('ar-u-nu-latn') : 'لا نسخة بعد';
  RENDER.backup = async (el) => {
    const cfg = LS.get('backup', { days: 0, last: 0 });
    el.append(h('div', { class: 'apan-note' },
      'نسخة JSON من كل ملاحظاتك تُنزَّل محليًا بلا شبكة. عند فتح التطبيق إن حان الموعد نحاول التنزيل تلقائيًا ' +
      'ونعرض شريط تأكيد — بعض المتصفحات تمنع التنزيل بلا لمسة، فالشريط يضمن وصولها بضغطة.'));
    const status = h('div', { class: 'apan-card' });
    const draw = () => {
      status.textContent = '';
      status.append(
        h('div', null, '🗓️ آخر نسخة مؤكدة: ', h('b', null, fmtDate(cfg.last))),
        h('div', { class: 'apan-note' }, cfg.days
          ? 'الموعد القادم: ' + fmtDate((cfg.last || Date.now()) + cfg.days * 86400000) + ' (كل ' + cfg.days + ' يوم)'
          : 'الجدولة متوقفة — اختر عدد الأيام لتفعيلها.'));
    };
    const sel = h('select', { 'aria-label': 'كل كم يوم' },
      [[0, 'إيقاف الجدولة'], [1, 'كل يوم'], [3, 'كل 3 أيام'], [7, 'كل أسبوع'], [14, 'كل أسبوعين'], [30, 'كل شهر']]
        .map(([v, label]) => h('option', { value: v, selected: cfg.days === v || undefined }, label)));
    sel.addEventListener('change', () => {
      cfg.days = parseInt(sel.value, 10) || 0;
      if (cfg.days && !cfg.last) cfg.last = Date.now(); /* تبدأ العدّ من اليوم */
      LS.set('backup', cfg); draw();
      toast(cfg.days ? '✅ فُعّلت النسخة المجدولة كل ' + cfg.days + ' يوم' : 'أُوقفت الجدولة');
    });
    el.append(status, h('div', { class: 'apan-row' }, sel,
      h('button', { type: 'button', class: 'pri', onclick: async () => {
        const n = await exportNotesJson();
        cfg.last = Date.now(); LS.set('backup', cfg); draw();
        toast('✅ نُزّلت نسخة ' + n + ' ملاحظة');
      } }, '⬇️ نزّل نسخة الآن')));
    draw();
  };
  /* فحص الاستحقاق عند فتح التطبيق (مرة واحدة، بعد استقرار الواجهة) */
  function checkScheduledBackup() {
    const cfg = LS.get('backup', { days: 0, last: 0 });
    if (!cfg.days || !cfg.last) return;
    if (Date.now() - cfg.last < cfg.days * 86400000) return;
    exportNotesJson().catch(() => { /* الشريط تحت يغطي الفشل */ });
    const bar = h('div', { class: 'apan-banner', role: 'status' },
      h('span', { style: 'flex:1;min-width:160px' },
        '💾 حان وقت نسخة الملاحظات المجدولة — حاولنا تنزيلها الآن. آخر نسخة مؤكدة: ' + fmtDate(cfg.last) + '. إن لم تصل اضغط «نزّل».'),
      h('button', { type: 'button', onclick: async () => {
        await exportNotesJson();
        cfg.last = Date.now(); LS.set('backup', cfg); bar.remove();
        toast('✅ نُزّلت نسخة الملاحظات');
      } }, '⬇️ نزّل'),
      h('button', { type: 'button', onclick: () => {
        cfg.last = Date.now(); LS.set('backup', cfg); bar.remove();
      } }, 'وصلتني ✓'),
      h('button', { type: 'button', 'aria-label': 'تجاهل الآن', onclick: () => bar.remove() }, 'لاحقًا'));
    document.body.append(bar);
  }

  /* ---------- 60: أرشيف مواد ---------- */
  RENDER.archive = async (el) => {
    loading(el, 'جارٍ تحميل المواد…');
    const [subjects, docs] = await Promise.all([getAll('subjects'), getAll('documents')]);
    el.textContent = '';
    el.append(h('div', { class: 'apan-note' },
      'أرشفة مادة تحفظ علم archived عليها محليًا وتخفيها من قوائم هذه اللوحة، ويمكن استرجاعها أي وقت. ' +
      'بصراحة: إخفاؤها من قوائم التطبيق الأصلية (المكتبة/الرئيسية) يحتاج تعديل ملفاتها على المنسّق — ' +
      'نبثّ حدث apex:subjects-archived-changed ونوفّر archivedSubjectIds() لذلك.'));
    if (!subjects.length) { el.append(h('div', { class: 'apan-warn' }, 'لا مواد بعد.')); return; }
    const docCount = {};
    docs.forEach((d) => { if (d && d.subjectId) docCount[d.subjectId] = (docCount[d.subjectId] || 0) + 1; });
    const draw = () => {
      el.querySelectorAll('.apan-list,.apan-arch-head').forEach((n) => n.remove());
      const active = subjects.filter((s) => !s.archived);
      const archived = subjects.filter((s) => s.archived);
      const section = (title, arr, btnLabel, val) => {
        el.append(h('b', { class: 'apan-arch-head' }, title + ' (' + arr.length + ')'));
        const list = h('div', { class: 'apan-list' });
        if (!arr.length) list.append(h('div', { class: 'apan-note' }, 'لا شيء هنا.'));
        arr.forEach((s) => list.append(h('div', { class: 'apan-card' },
          h('div', { class: 'grow' }, h('b', null, s.name || 'مادة بلا اسم'),
            h('div', { class: 'apan-note' }, (docCount[s.id] || 0) + ' ملف' +
              (s.archivedAt ? ' · أُرشفت ' + fmtDate(s.archivedAt) : ''))),
          h('button', { type: 'button', onclick: async () => {
            s.archived = val; s.archivedAt = val ? Date.now() : null; s.updated = Date.now();
            await put('subjects', s);
            window.dispatchEvent(new CustomEvent('apex:subjects-archived-changed',
              { detail: { subjectId: s.id, archived: !!val } }));
            toast(val ? '📦 أُرشفت «' + (s.name || '') + '»' : '↩️ استُرجعت «' + (s.name || '') + '»');
            draw();
          } }, btnLabel))));
        el.append(list);
      };
      section('📚 مواد نشطة', active, '📦 أرشِف', 1);
      section('📦 مواد مؤرشفة', archived, '↩️ استرجِع', 0);
    };
    draw();
  };

  /* ---------- زر عائم صغير: شاشتا التشريح والملاحظات فقط ---------- */
  function fabVisible() {
    const hash = location.hash || '';
    return hash.indexOf('#/anatomy') === 0 || hash.indexOf('#/notes') === 0;
  }
  function syncFab() { if (fab) fab.hidden = !fabVisible(); }
  function init() {
    fab = null; /* Fariss 2026-12-29: no floating tools button; panel opens from inside screens via ApexPickAnatomyNotes.open */
    window.addEventListener('hashchange', syncFab);
    /* 57: فحص خفيف مرة عند الفتح، لا مؤقّتات ولا شبكة */
    if (window.requestIdleCallback) requestIdleCallback(checkScheduledBackup, { timeout: 6000 });
    else setTimeout(checkScheduledBackup, 3500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ApexPickAnatomyNotes = {
    version: '10',
    open: openPanel,
    close: closePanel,
    minimize: minimizePanel,
    suggestTags: suggestTags,
    structureText: structureText,
    archivedSubjectIds: async () => (await getAll('subjects')).filter((s) => s && s.archived).map((s) => s.id),
    isSubjectArchived: async (id) => { const s = await getOne('subjects', id); return !!(s && s.archived); }
  };
})();
