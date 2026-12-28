/* APEX 27 v5.414 (trial, DEVICE UNVERIFIED) — personal study motivator,
   controllable study reminders UI, and a Gemini knowledge map that is
   INDEPENDENT of Mind Studio.
   Honesty rules (Fariss + ChatGPT/Claude meetings):
   - Motivator phrases are either original APEX wording labelled «من APEX»
     or quotes/proverbs with a named, verified source. Nothing is invented
     and attributed to a person. NO local model is used or downloaded.
   - Reminders: without a Push server, web reminders fire only while APEX
     is open (or on next open). The UI says so plainly.
   - Knowledge map: every Gemini node/relation without a source quote +
     page/slide is labelled «مقترحة/غير متحققة» and «غير مراجعة طبيًا».
     A failed save retries from the retained raw result — Gemini is never
     re-called (no extra key spend). */
(function (global) {
  'use strict';

  /* ================= pure core (unit-tested in Node) ================= */
  var QUOTES = [
    { id: 'q-taha', text: 'وَقُل رَّبِّ زِدْنِي عِلْمًا', source: 'القرآن الكريم — سورة طه، الآية 114', kind: 'quote' },
    { id: 'q-rad', text: 'إِنَّ اللَّهَ لَا يُغَيِّرُ مَا بِقَوْمٍ حَتَّىٰ يُغَيِّرُوا مَا بِأَنفُسِهِمْ', source: 'القرآن الكريم — سورة الرعد، الآية 11', kind: 'quote' },
    { id: 'q-proverb1', text: 'العلم في الصِّغَر كالنقش على الحجر', source: 'مثل عربي مشهور', kind: 'proverb' },
    { id: 'q-proverb2', text: 'من جدّ وجد، ومن زرع حصد', source: 'مثل عربي مشهور', kind: 'proverb' },
    { id: 'q-proverb3', text: 'الوقت كالسيف، إن لم تقطعه قطعك', source: 'مثل عربي مشهور', kind: 'proverb' },
    { id: 'q-proverb4', text: 'خير الكلام ما قلّ ودلّ', source: 'مثل عربي مشهور', kind: 'proverb' }
  ];
  /* Original APEX wording. {goal} is replaced with the user's own goal. */
  var APEX_PHRASES = [
    { id: 'a1', text: 'هدفك «{goal}» ما بيتحقق في يوم واحد؛ بيتحقق بجلسة اليوم.', tags: ['goal'] },
    { id: 'a2', text: 'صفحة واحدة بتركيز اليوم أقرب لـ«{goal}» من عشر صفحات مشتتة بكرة.', tags: ['goal'] },
    { id: 'a3', text: 'ما تستنى الحماس؛ ابدأ خمس دقائق بس، والحماس بيجي بعد البداية.', tags: ['start'] },
    { id: 'a4', text: 'كل بطاقة تراجعها اليوم هي خطوة صغيرة ثابتة نحو «{goal}».', tags: ['goal', 'review'] },
    { id: 'a5', text: 'التعب من المذاكرة مؤقت، لكن نتيجة «{goal}» بتدوم.', tags: ['goal'] },
    { id: 'a6', text: 'لو تعبت، خذ استراحة قصيرة وارجع؛ التوقف المؤقت ما هو انسحاب.', tags: ['rest'] },
    { id: 'a7', text: 'قارن نفسك بنفسك أمس، ما بزملائك اليوم.', tags: ['focus'] },
    { id: 'a8', text: 'الموضوع الصعب ما بيتصغّر بالهروب منه؛ قسّمه وابدأ بأصغر جزء.', tags: ['start'] },
    { id: 'a9', text: 'حلم «{goal}» يستاهل جلسة هادية واحدة الآن، بدون هاتف.', tags: ['goal', 'focus'] },
    { id: 'a10', text: 'النسيان طبيعي؛ المراجعة المتباعدة هي الرد، ما جلد الذات.', tags: ['review'] },
    { id: 'a11', text: 'ساعة تركيز حقيقية تساوي يوم كامل من التصفح بلا هدف.', tags: ['focus'] },
    { id: 'a12', text: 'اكتب سؤالًا واحدًا عن درس اليوم وحاول تجاوبه من ذاكرتك؛ كده المعلومة بتثبت.', tags: ['review'] },
    { id: 'a-med1', text: 'كل عضلة وعظمة تحفظها اليوم حتخدم مريضًا حقيقيًا بكرة؛ واصل نحو «{goal}».', tags: ['medicine'] },
    { id: 'a-med2', text: 'الطبيب البارع ما اتولد حافظًا؛ اتبنى بمراجعات صغيرة متراكمة.', tags: ['medicine'] },
    { id: 'a-exam1', text: 'الامتحان بيقيس استعدادك، ما قيمتك؛ جهّز بهدوء وخطوة خطوة.', tags: ['exam'] },
    { id: 'a-exam2', text: 'حلّ أسئلة اليوم يكشف الثغرات قبل ما يكشفها الامتحان.', tags: ['exam'] }
  ];
  function goalTags(goal) {
    var g = String(goal || '');
    var tags = ['goal', 'start', 'focus', 'review', 'rest'];
    if (/طب|طبيب|دكتور|جراح|مريض|تشريح|medicine|doctor/i.test(g)) tags.push('medicine');
    if (/امتحان|نجاح|تفوق|درجة|exam/i.test(g)) tags.push('exam');
    return tags;
  }
  function phrasePool(goal) {
    var tags = goalTags(goal);
    var own = APEX_PHRASES.filter(function (p) { return p.tags.some(function (t) { return tags.indexOf(t) >= 0; }); })
      .map(function (p) {
        return { id: p.id, kind: 'apex', source: 'من APEX',
          text: p.text.replace('{goal}', String(goal || '').trim() || 'هدفك') };
      });
    return own.concat(QUOTES);
  }
  function pickPhrase(goal, excludeId, seed) {
    var pool = phrasePool(goal).filter(function (p) { return p.id !== excludeId; });
    if (!pool.length) pool = phrasePool(goal);
    var n = typeof seed === 'number' ? Math.abs(Math.floor(seed)) : Math.floor(Math.random() * 1e9);
    return pool[n % pool.length];
  }
  /* Daily phrase: stable for the whole day unless user replaces it. */
  function dailyPhrase(goal, date) {
    var d = date || new Date();
    var seed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
    return pickPhrase(goal, null, seed * 7919);
  }

  /* ---- reminder policy (pure) ---- */
  function timeToMin(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function inQuietHours(date, start, end) {
    var s = timeToMin(start), e = timeToMin(end);
    if (s == null || e == null || s === e) return false;
    var cur = date.getHours() * 60 + date.getMinutes();
    return s < e ? (cur >= s && cur < e) : (cur >= s || cur < e);
  }
  function quietEndDate(date, start, end) {
    var e = timeToMin(end); if (e == null) return null;
    var d = new Date(date); d.setHours(Math.floor(e / 60), e % 60, 0, 0);
    if (d <= date) d.setDate(d.getDate() + 1);
    return d;
  }
  /* state: {enabled, types:{}, dailyCap, quietStart, quietEnd, snoozedUntil:{type:ts}, sentToday} */
  function reminderDecision(state, type, date) {
    date = date || new Date();
    if (!state || !state.enabled) return { fire: false, reason: 'off' };
    if (type !== 'test' && state.types && state.types[type] === false) return { fire: false, reason: 'type-off' };
    var snooze = state.snoozedUntil && state.snoozedUntil[type];
    if (snooze && snooze > date.getTime()) return { fire: false, reason: 'snoozed', until: snooze };
    if (type !== 'test' && inQuietHours(date, state.quietStart, state.quietEnd)) {
      var until = quietEndDate(date, state.quietStart, state.quietEnd);
      return { fire: false, reason: 'quiet', until: until ? until.getTime() : null };
    }
    var cap = Math.max(1, Math.min(20, Number(state.dailyCap) || 3));
    if (type !== 'test' && (state.sentToday || 0) >= cap) return { fire: false, reason: 'cap' };
    return { fire: true, reason: 'ok' };
  }
  function repeatAllows(repeat, date) {
    var day = (date || new Date()).getDay();
    if (!repeat || repeat === 'daily') return true;
    if (repeat === 'weekdays') return day >= 0 && day <= 4; /* Sun–Thu */
    if (repeat === 'weekly') return day === 6; /* Saturday */
    return true;
  }

  /* ---- classified Arabic HTTP errors (400/401/403/404/429/5xx) ---- */
  function classifyHttp(status, detail) {
    var d = String(detail || '');
    if (status === 400 && /API_KEY_INVALID|api key not valid|service account|expired/i.test(d)) return 'auth';
    if (status === 400) return 'bad-request';
    if (status === 401) return 'auth';
    if (status === 403) return /billing|paid tier|free tier|quota tier|model access/i.test(d) ? 'model' : 'auth';
    if (status === 404) return 'model';
    if (status === 413) return 'size';
    if (status === 429) return /PerDay|per day|daily/i.test(d) ? 'daily' : 'rate';
    if (status >= 500) return 'server';
    return 'http';
  }
  function httpErrorText(status, detail) {
    var cls = classifyHttp(status, detail);
    var M = {
      'bad-request': 'رفض جيمني صيغة الطلب (400). قصّر النص أو غيّر الوصف ثم أعد المحاولة.',
      auth: 'المفتاح مرفوض (' + status + '): غير صالح أو معطّل أو بلا صلاحية لهذا المشروع. أنشئ مفتاحًا جديدًا من Google AI Studio، الصقه في الإعدادات، واضغط «اختبر المفتاح».',
      model: 'النموذج غير متاح لمفتاحك أو خطتك (' + status + '). غيّر النموذج في الإعدادات إلى Gemini 3.5 Flash-Lite ثم أعد المحاولة.',
      size: 'حجم الطلب أكبر مما يقبله جيمني (413). قصّر النص المرسل ثم أعد المحاولة.',
      rate: 'حد جيمني للدقيقة ممتلئ مؤقتًا (429). انتظر ثواني ثم أعد المحاولة.',
      daily: 'انتهت حصة جيمني اليومية لهذا المفتاح/المشروع (429). انتظر للغد أو أضف مفتاح مشروع آخر.',
      server: 'خدمة جيمني مشغولة مؤقتًا (خطأ خادم ' + status + '). أعد المحاولة بعد قليل؛ ناتجك السابق محفوظ إن وُجد.',
      http: 'فشل طلب جيمني (' + status + '). أعد المحاولة، وإن تكرر اضغط «اختبر المفتاح» في الإعدادات.'
    };
    return { code: cls, status: status, message: M[cls] + (detail ? ' [' + String(detail).slice(0, 140) + ']' : '') };
  }

  /* ---- knowledge map validation (pure) ---- */
  function cleanMap(raw, meta) {
    meta = meta || {};
    var d = raw;
    if (typeof raw === 'string') {
      var s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
      var i = s.indexOf('{'), j = s.lastIndexOf('}');
      if (i < 0 || j <= i) throw new Error('رد جيمني ليس خريطة JSON — أعد المحاولة أو قصّر الوصف.');
      try { d = JSON.parse(s.slice(i, j + 1).replace(/,\s*([}\]])/g, '$1')); }
      catch (e) { throw new Error('JSON الخريطة غير صالح — الناتج الخام محفوظ، أعد المحاولة.'); }
    }
    if (!d || typeof d !== 'object') throw new Error('خريطة فارغة.');
    var nodesIn = Array.isArray(d.nodes) ? d.nodes : [];
    var edgesIn = Array.isArray(d.edges) ? d.edges : (Array.isArray(d.relations) ? d.relations : []);
    if (!nodesIn.length) throw new Error('الخريطة بلا عقد — أعد المحاولة بوصف أوضح.');
    if (nodesIn.length > 300) throw new Error('الخريطة أكبر من الحد (300 عقدة) — اطلب خريطة أصغر.');
    var ids = {}, nodes = [];
    nodesIn.forEach(function (n, idx) {
      if (!n || typeof n !== 'object') return;
      var label = String(n.label || n.text || n.title || '').trim().slice(0, 200);
      if (!label) return;
      var id = String(n.id || ('n' + (idx + 1))).slice(0, 60);
      if (ids[id]) id = id + '-' + idx;
      ids[id] = true;
      var ref = (n.sourceRef && typeof n.sourceRef === 'object') ? n.sourceRef : {};
      var quote = String(ref.quote || n.quote || '').trim().slice(0, 500);
      var page = ref.page != null ? ref.page : (ref.slide != null ? ref.slide : (n.page != null ? n.page : null));
      var supported = !!(quote && page != null && page !== '');
      nodes.push({
        id: id, label: label,
        note: String(n.note || n.description || '').trim().slice(0, 600),
        sourceRef: {
          docId: ref.docId ? String(ref.docId).slice(0, 120) : (meta.docId || null),
          docName: String(ref.docName || meta.docName || '').slice(0, 200),
          page: page === '' ? null : page,
          unit: ref.slide != null ? 'slide' : 'page',
          quote: quote
        },
        /* Unsupported = suggested/unverified, never presented as fact. */
        verified: supported,
        reviewState: 'unreviewed', medicalApproved: false
      });
    });
    if (!nodes.length) throw new Error('الخريطة بلا عقد صالحة.');
    var valid = {}; nodes.forEach(function (n) { valid[n.id] = n; });
    var edges = [];
    edgesIn.forEach(function (e, idx) {
      if (!e || typeof e !== 'object') return;
      var from = String(e.from || e.source || ''), to = String(e.to || e.target || '');
      if (!valid[from] || !valid[to] || from === to) return;
      var ref = (e.sourceRef && typeof e.sourceRef === 'object') ? e.sourceRef : {};
      var quote = String(ref.quote || e.quote || '').trim().slice(0, 500);
      var page = ref.page != null ? ref.page : (ref.slide != null ? ref.slide : null);
      edges.push({
        id: 'e' + (idx + 1) + '-' + from + '-' + to, from: from, to: to,
        label: String(e.label || e.relation || 'يرتبط بـ').trim().slice(0, 120),
        sourceRef: { docId: ref.docId || meta.docId || null, docName: String(ref.docName || meta.docName || '').slice(0, 200),
          page: page, unit: ref.slide != null ? 'slide' : 'page', quote: quote },
        verified: !!(quote && page != null && page !== ''),
        reviewState: 'unreviewed', medicalApproved: false
      });
    });
    return {
      id: meta.id || ('kmap-' + Date.now().toString(36)),
      title: String(d.title || meta.title || 'خريطة معرفية').slice(0, 200),
      topic: String(meta.topic || '').slice(0, 500),
      provider: meta.provider || 'gemini',
      createdAt: meta.createdAt || Date.now(), updatedAt: Date.now(),
      reviewState: 'unreviewed', medicalApproved: false,
      disclaimer: 'محتوى مولّد بالذكاء الاصطناعي — غير مراجع طبيًا. العقد/العلاقات بلا إحالة مصدرية موسومة «مقترحة/غير متحققة».',
      nodes: nodes, edges: edges
    };
  }
  function searchMap(map, q) {
    var k = String(q || '').trim().toLowerCase();
    if (!k) return { nodes: map.nodes.slice(), edges: map.edges.slice() };
    var hit = {};
    var nodes = map.nodes.filter(function (n) {
      var ok = (n.label + ' ' + n.note + ' ' + (n.sourceRef.quote || '')).toLowerCase().indexOf(k) >= 0;
      if (ok) hit[n.id] = true;
      return ok;
    });
    var edges = map.edges.filter(function (e) {
      return hit[e.from] || hit[e.to] || e.label.toLowerCase().indexOf(k) >= 0;
    });
    return { nodes: nodes, edges: edges };
  }

  var Core = { QUOTES: QUOTES, APEX_PHRASES: APEX_PHRASES, phrasePool: phrasePool, pickPhrase: pickPhrase,
    dailyPhrase: dailyPhrase, goalTags: goalTags, inQuietHours: inQuietHours, reminderDecision: reminderDecision,
    repeatAllows: repeatAllows, classifyHttp: classifyHttp, httpErrorText: httpErrorText,
    cleanMap: cleanMap, searchMap: searchMap };
  global.ApexMotivatorCore = Core;
  if (typeof module !== 'undefined' && module.exports) module.exports = Core;
  if (typeof document === 'undefined') return;

  /* ================= browser UI ================= */
  var LS_MOT = 'apex.motivator.v1', LS_KMAP = 'apex.knowledge.v1', LS_PENDING = 'apex.knowledge.pending.v1';
  function lsGet(k, fb) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls;
    if (html != null) n.innerHTML = html; return n; }
  function btn(label, cls, fn) { var b = el('button', 'btn ' + (cls || 'ghost') + ' small', esc(label));
    b.type = 'button'; b.addEventListener('click', fn); return b; }
  function toast(msg, kind) {
    var t = document.getElementById('toasts');
    if (!t) { console.log(msg); return; }
    var n = el('div', 'toast ' + (kind || ''), esc(msg)); t.append(n);
    setTimeout(function () { n.remove(); }, 4200);
  }
  function ensureCss() {
    if (document.getElementById('apex-motivator-css')) return;
    var st = el('style'); st.id = 'apex-motivator-css';
    st.textContent =
      '.apex-mot{margin:14px 0;padding:16px;border:1px solid var(--border,#d8dee9);border-radius:16px;background:var(--surface,#fff)}' +
      '.apex-mot blockquote{margin:8px 0;font-size:1.12rem;line-height:1.9;font-weight:700}' +
      '.apex-mot .src{font-size:.82rem;opacity:.85}.apex-mot .row2{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}' +
      '.apex-mot input[type=text],.apex-mot textarea,.apex-mot select,.apex-kmap input,.apex-kmap textarea,.apex-kmap select' +
      '{width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--border,#cbd5e1);border-radius:10px;font:inherit;background:var(--surface,#fff);color:inherit}' +
      '.apex-kmap{margin:14px 0;padding:16px;border:1px solid var(--border,#d8dee9);border-radius:16px;background:var(--surface,#fff)}' +
      '.apex-kmap .node{border:1px solid var(--border,#d8dee9);border-radius:12px;padding:10px 12px;margin:8px 0}' +
      '.apex-kmap .warn{color:#b45309;font-weight:700}.apex-kmap .ok{color:#15803d;font-weight:700}' +
      '.apex-kmap .grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}@media(max-width:640px){.apex-kmap .grid2{grid-template-columns:1fr}}' +
      '.apex-rem label{display:flex;gap:8px;align-items:center;margin:8px 0}.apex-rem .grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '@media(max-width:640px){.apex-rem .grid2{grid-template-columns:1fr}}';
    document.head.append(st);
  }

  /* ---------- motivator ---------- */
  function motState() {
    return Object.assign({ goal: '', hidden: false, skipped: false, favorites: [], currentId: null, dayKey: '' },
      lsGet(LS_MOT, {}));
  }
  function saveMot(s) { return lsSet(LS_MOT, s); }
  function mountHome(host) {
    if (!host) return;
    ensureCss();
    var s = motState();
    host.textContent = '';
    if (s.hidden) return; /* re-show from Settings */
    var card = el('section', 'apex-mot'); card.setAttribute('aria-label', 'محفز الدراسة');
    card.append(el('div', 'small muted', 'محفز الدراسة — عبارات أصلية من APEX واقتباسات موثقة المصدر فقط، بلا أي نموذج محلي.'));
    if (!s.goal && !s.skipped) {
      card.append(el('h3', null, 'شنو هدفك أو حلمك البتدرس عشانه؟'));
      card.append(el('p', 'small muted', 'اكتبه بكلماتك، وحنخصّص عبارات التحفيز في الرئيسية حسبه. يتحفظ على جهازك فقط، وتقدر تعدّله أو تحذفه في أي وقت.'));
      var inp = el('input'); inp.type = 'text'; inp.placeholder = 'مثال: أبقى طبيب ناجح وأخدم أهلي';
      inp.setAttribute('aria-label', 'هدفك أو حلمك');
      var row = el('div', 'row2');
      row.append(btn('احفظ هدفي', 'primary', function () {
        var v = inp.value.trim(); if (!v) { toast('اكتب هدفك أولًا أو اضغط تخطي.', 'err'); return; }
        s.goal = v.slice(0, 200); s.currentId = null; saveMot(s); mountHome(host); toast('تم حفظ هدفك على جهازك.', 'ok');
      }), btn('تخطي الآن', 'ghost', function () { s.skipped = true; saveMot(s); mountHome(host); }),
      btn('إخفاء المحفز', 'ghost', function () { s.hidden = true; saveMot(s); mountHome(host); }));
      card.append(inp, row); host.append(card); return;
    }
    var today = new Date(); var dayKey = today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate();
    var pool = phrasePool(s.goal);
    var cur = pool.filter(function (p) { return p.id === s.currentId; })[0];
    if (!cur || s.dayKey !== dayKey) { cur = dailyPhrase(s.goal, today); s.currentId = cur.id; s.dayKey = dayKey; saveMot(s); }
    var fav = s.favorites.some(function (f) { return f.id === cur.id; });
    card.append(el('blockquote', null, esc(cur.text)));
    card.append(el('div', 'src', esc(cur.kind === 'apex' ? '— من APEX (عبارة أصلية)' : '— ' + cur.source)));
    if (s.goal) card.append(el('div', 'small muted', 'هدفك: ' + esc(s.goal)));
    var row2 = el('div', 'row2');
    row2.append(
      btn('عبارة أخرى', 'ghost', function () {
        var nx = pickPhrase(s.goal, cur.id); s.currentId = nx.id; s.dayKey = dayKey; saveMot(s); mountHome(host);
      }),
      btn(fav ? 'محفوظة ✓' : 'احفظها', 'ghost', function () {
        if (fav) s.favorites = s.favorites.filter(function (f) { return f.id !== cur.id; });
        else s.favorites.push({ id: cur.id, text: cur.text, source: cur.source, kind: cur.kind, at: Date.now() });
        saveMot(s); mountHome(host);
      }),
      btn(s.goal ? 'عدّل هدفي' : 'اكتب هدفي', 'ghost', function () { s.skipped = false; var g = s.goal; s.goal = '';
        saveMot(s); mountHome(host); var i2 = host.querySelector('input'); if (i2) { i2.value = g; i2.focus(); } }),
      btn('إخفاء', 'ghost', function () { s.hidden = true; saveMot(s); mountHome(host);
        toast('أُخفي المحفز. تقدر ترجّعه من الإعدادات ← محفز الدراسة.'); })
    );
    card.append(row2); host.append(card);
  }

  /* ---------- reminders + motivator settings ---------- */
  function prefsApi() { return global.__apexPrefs || null; }
  function notifState() {
    var api = prefsApi();
    var n = (api && api.getPrefs && api.getPrefs().notif) || {};
    return Object.assign({ enabled: false, leadMin: 10, reviewAt: '', nudgeAt: '', topics: true,
      types: { task: true, review: true, nudge: true }, dailyCap: 3,
      quietStart: '22:00', quietEnd: '07:00', snoozeMin: 15, repeat: 'daily' }, n,
      { types: Object.assign({ task: true, review: true, nudge: true }, n.types || {}) });
  }
  function saveNotif(patch) {
    var api = prefsApi(); var next = Object.assign(notifState(), patch);
    if (api && api.setPref) return api.setPref('notif', next).then(function () {
      if (global.__apexNotify) {
        if (global.__apexNotify.syncTasks) global.__apexNotify.syncTasks();
        if (global.__apexNotify.syncReviewReminder) global.__apexNotify.syncReviewReminder();
      }
    });
    return Promise.resolve();
  }
  function mountSettings(host) {
    if (!host) return;
    ensureCss(); host.textContent = '';
    var s = motState(); var n = notifState();
    var wrap = el('div', 'apex-rem');
    /* motivator controls */
    wrap.append(el('h4', null, 'محفز الدراسة'));
    wrap.append(el('p', 'small muted', 'عبارات أصلية موسومة «من APEX» واقتباسات/أمثال موثقة المصدر فقط. لا نماذج محلية نهائيًا.'));
    var goalInp = el('input'); goalInp.type = 'text'; goalInp.value = s.goal || '';
    goalInp.placeholder = 'هدفك أو حلمك'; goalInp.setAttribute('aria-label', 'هدفك أو حلمك');
    var grow = el('div', 'row2'); grow.style.display = 'flex'; grow.style.gap = '8px'; grow.style.flexWrap = 'wrap';
    grow.append(btn('احفظ الهدف', 'primary', function () {
      s.goal = goalInp.value.trim().slice(0, 200); s.skipped = !s.goal; s.currentId = null; saveMot(s);
      toast('تم حفظ الهدف.', 'ok'); mountSettings(host);
    }), btn(s.hidden ? 'إظهار المحفز في الرئيسية' : 'إخفاء المحفز من الرئيسية', 'ghost', function () {
      s.hidden = !s.hidden; saveMot(s); mountSettings(host);
    }));
    wrap.append(goalInp, grow);
    if (s.favorites.length) {
      wrap.append(el('h5', null, 'عبارات محفوظة (' + s.favorites.length + ')'));
      s.favorites.forEach(function (f) {
        var line = el('div', 'small', esc(f.text) + ' <span class="muted">— ' + esc(f.kind === 'apex' ? 'من APEX' : f.source) + '</span> ');
        line.append(btn('حذف', 'ghost', function () {
          s.favorites = s.favorites.filter(function (x) { return x.id !== f.id; }); saveMot(s); mountSettings(host);
        }));
        wrap.append(line);
      });
    }
    /* reminders */
    wrap.append(el('h4', null, 'تذكيرات الدراسة'));
    var perm = (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
    wrap.append(el('p', 'small muted',
      'الإذن يُطلب فقط عشان APEX يقدر يعرض تذكيرًا على جهازك؛ ما في خادم Push وما بتطلع بياناتك بره. ' +
      'بصدق: في نسخة الويب التذكيرات بتظهر أثناء فتح APEX أو عند فتحه بعد موعدها، وما بنضمن وصولها والتطبيق مقفول تمامًا. ' +
      'حالة الإذن الآن: ' + (perm === 'granted' ? 'ممنوح' : perm === 'denied' ? 'مرفوض من المتصفح (غيّره من إعدادات الموقع)' : perm === 'default' ? 'لم يُطلب بعد' : 'غير مدعوم في هذا المتصفح') + '.'));
    var permRow = el('div', 'row2'); permRow.style.display = 'flex'; permRow.style.gap = '8px'; permRow.style.flexWrap = 'wrap';
    permRow.append(btn('اطلب إذن الإشعارات', 'ghost', function () {
      if (typeof Notification === 'undefined') { toast('الإشعارات غير مدعومة هنا.', 'err'); return; }
      Notification.requestPermission().then(function () { mountSettings(host); });
    }), btn('إيقاف كل التذكيرات', 'ghost', function () {
      saveNotif({ enabled: false }).then(function () { toast('أُوقفت كل التذكيرات.'); mountSettings(host); });
    }), btn('تأجيل الكل ساعة', 'ghost', function () {
      var until = Date.now() + 3600e3; var sn = {};
      ['task', 'review', 'nudge'].forEach(function (t) { sn[t] = until; });
      try { localStorage.setItem('apex.notif.snooze.v1', JSON.stringify(sn)); } catch (e) {}
      toast('أُجّلت التذكيرات ساعة من الآن.');
    }));
    wrap.append(permRow);
    function check(label, checked, fn) {
      var l = el('label'); var c = el('input'); c.type = 'checkbox'; c.checked = !!checked;
      c.addEventListener('change', function () { fn(c.checked); });
      l.append(c, document.createTextNode(label)); return l;
    }
    wrap.append(check('تفعيل التذكيرات', n.enabled, function (v) {
      if (v && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        Notification.requestPermission().then(function (p) {
          if (p !== 'granted') { toast('بدون إذن ما حتظهر تذكيرات؛ التفعيل ما اكتمل.', 'err'); mountSettings(host); return; }
          saveNotif({ enabled: true }).then(function () { mountSettings(host); });
        });
      } else saveNotif({ enabled: v }).then(function () { mountSettings(host); });
    }));
    [['task', 'تذكير قبل المهام'], ['review', 'تذكير مراجعة البطاقات'], ['nudge', 'تنبيه إن ما درست اليوم']]
      .forEach(function (pair) {
        wrap.append(check(pair[1], n.types[pair[0]] !== false, function (v) {
          var types = Object.assign({}, notifState().types); types[pair[0]] = v; saveNotif({ types: types });
        }));
      });
    function field(label, input) {
      var d = el('div'); d.append(el('label', 'small', esc(label)), input); return d;
    }
    function timeInp(val, fn) { var i = el('input'); i.type = 'time'; i.value = val || '';
      i.addEventListener('change', function () { fn(i.value); }); return i; }
    function numInp(val, min, max, fn) { var i = el('input'); i.type = 'number'; i.min = min; i.max = max; i.value = val;
      i.addEventListener('change', function () { var v = Math.round(Number(i.value));
        if (!(v >= min && v <= max)) { toast('قيمة غير صالحة (' + min + '–' + max + ').', 'err'); i.value = val; return; } fn(v); }); return i; }
    var grid = el('div', 'grid2');
    grid.append(
      field('وقت تذكير المراجعة', timeInp(n.reviewAt, function (v) { saveNotif({ reviewAt: v }); })),
      field('وقت تنبيه عدم الدراسة', timeInp(n.nudgeAt, function (v) { saveNotif({ nudgeAt: v }); })),
      field('دقائق قبل المهمة', numInp(n.leadMin, 0, 1440, function (v) { saveNotif({ leadMin: v }); })),
      field('السقف اليومي (منخفض افتراضيًا: 3)', numInp(n.dailyCap, 1, 20, function (v) { saveNotif({ dailyCap: v }); })),
      field('بداية ساعات الهدوء', timeInp(n.quietStart, function (v) { saveNotif({ quietStart: v }); })),
      field('نهاية ساعات الهدوء', timeInp(n.quietEnd, function (v) { saveNotif({ quietEnd: v }); })),
      field('مدة التأجيل (دقيقة)', numInp(n.snoozeMin, 5, 240, function (v) { saveNotif({ snoozeMin: v }); }))
    );
    var rep = el('select'); rep.setAttribute('aria-label', 'تكرار التذكير اليومي');
    [['daily', 'يوميًا'], ['weekdays', 'أيام الدراسة (الأحد–الخميس)'], ['weekly', 'أسبوعيًا (السبت)']]
      .forEach(function (o) { var op = el('option', null, esc(o[1])); op.value = o[0];
        if (n.repeat === o[0]) op.selected = true; rep.append(op); });
    rep.addEventListener('change', function () { saveNotif({ repeat: rep.value }); });
    grid.append(field('تكرار المراجعة/التنبيه', rep));
    wrap.append(grid);
    wrap.append(el('p', 'small muted', 'إكمال مهمة يلغي تذكيرها تلقائيًا. ساعات الهدوء والسقف اليومي يمنعان الإزعاج، والتأجيل متاح من الإشعار نفسه أو من زر «تأجيل الكل ساعة».'));
    /* export / import of motivator + knowledge maps */
    wrap.append(el('h4', null, 'تصدير واستيراد المحفز والخرائط المعرفية'));
    var erow = el('div', 'row2'); erow.style.display = 'flex'; erow.style.gap = '8px'; erow.style.flexWrap = 'wrap';
    erow.append(btn('صدّر JSON', 'ghost', function () {
      var data = { app: 'APEX 27', kind: 'apex-motivator-knowledge', version: 1, exportedAt: new Date().toISOString(),
        motivator: motState(), knowledge: lsGet(LS_KMAP, { maps: [] }) };
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = 'apex-motivator-knowledge.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }));
    var fileInp = el('input'); fileInp.type = 'file'; fileInp.accept = '.json,application/json'; fileInp.style.display = 'none';
    fileInp.addEventListener('change', function () {
      var f = fileInp.files && fileInp.files[0]; if (!f) return;
      f.text().then(function (txt) {
        var d = JSON.parse(txt);
        if (!d || d.kind !== 'apex-motivator-knowledge') throw new Error('ملف غير معروف');
        if (d.motivator) lsSet(LS_MOT, d.motivator);
        if (d.knowledge && Array.isArray(d.knowledge.maps)) {
          var cur = lsGet(LS_KMAP, { maps: [] }); var byId = {};
          cur.maps.forEach(function (m) { byId[m.id] = m; });
          d.knowledge.maps.forEach(function (m) { if (m && m.id) byId[m.id] = cleanMap(m, { id: m.id, title: m.title, topic: m.topic, provider: m.provider, createdAt: m.createdAt }); });
          if (!lsSet(LS_KMAP, { maps: Object.values(byId) })) throw new Error('مساحة التخزين ممتلئة');
        }
        toast('تم الاستيراد والاسترجاع.', 'ok'); mountSettings(host);
      }).catch(function (e) { toast('فشل الاستيراد: ' + (e.message || e) + ' — بياناتك الحالية كما هي.', 'err'); });
    });
    erow.append(btn('استورد/استرجع JSON', 'ghost', function () { fileInp.click(); }), fileInp);
    wrap.append(erow);
    wrap.append(el('p', 'small muted', 'النسخة الاحتياطية الكاملة في قسم النسخ الاحتياطي تشمل هذه البيانات أيضًا (بدون مفاتيح أو أسرار).'));
    host.append(wrap);
  }

  /* ---------- knowledge map (Gemini, independent of Mind Studio) ---------- */
  function kmaps() { var d = lsGet(LS_KMAP, { maps: [] }); return Array.isArray(d.maps) ? d.maps : []; }
  function saveKmap(map) {
    var maps = kmaps().filter(function (m) { return m.id !== map.id; });
    maps.unshift(map);
    return lsSet(LS_KMAP, { maps: maps.slice(0, 50) });
  }
  function libraryDocs() {
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.open('fariss-uni');
        req.onerror = function () { resolve([]); };
        req.onsuccess = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains('documents')) { db.close(); resolve([]); return; }
          var rq = db.transaction('documents', 'readonly').objectStore('documents').getAll();
          rq.onsuccess = function () { db.close();
            resolve((rq.result || []).filter(function (d) { return d && d.id && d.name; })
              .map(function (d) { return { id: d.id, name: d.name, kind: d.kind || '' }; })
              .sort(function (a, b) { return a.name.localeCompare(b.name); }).slice(0, 300)); };
          rq.onerror = function () { db.close(); resolve([]); };
        };
      } catch (e) { resolve([]); }
    });
  }
  function geminiKey() {
    try { return String(global.ApexKeyPolicy ? global.ApexKeyPolicy.getGeminiKey() : '')
      .split(/[\s,;،]+/).filter(Boolean)[0] || ''; } catch (e) { return ''; }
  }
  function geminiModel() {
    try {
      var saved = localStorage.getItem('fariss_ai_model_gemini');
      if (saved && !/hydrogen/i.test(saved)) return saved;
    } catch (e) {}
    var models = global.ApexGeminiModels && global.ApexGeminiModels.text;
    return (models && models[0] && models[0].id) || 'gemini-3.5-flash-lite';
  }
  /* One Gemini call with timeout + cancel + classified Arabic errors.
     The raw reply is retained by the caller for save-retry. */
  function callGeminiMap(topic, sourceText, docMeta, signal) {
    var key = geminiKey();
    if (!key) return Promise.reject(new Error('لا يوجد مفتاح Gemini محفوظ. افتح الإعدادات ← الذكاء الاصطناعي، الصق مفتاحك من Google AI Studio، واضغط «اختبر المفتاح».'));
    var prompt =
      'ابنِ خريطة معرفية (عقد وعلاقات) عن الموضوع التالي لطالب طب. أعد JSON فقط بهذا الشكل:\n' +
      '{"title":"...","nodes":[{"id":"n1","label":"...","note":"شرح قصير","sourceRef":{"page":1,"quote":"اقتباس حرفي قصير من المصدر"}}],' +
      '"edges":[{"from":"n1","to":"n2","label":"نوع العلاقة","sourceRef":{"page":1,"quote":"..."}}]}\n' +
      'قواعد صارمة: لا تخترع اقتباسًا أو رقم صفحة/شريحة؛ إن لم يكن عندك مصدر نصي مرفق أو لم تجد إحالة، اترك sourceRef فارغًا {} وستُوسم العقدة «مقترحة/غير متحققة». ' +
      'العلاقات غير المدعومة بالمصدر اترك إحالتها فارغة أيضًا. لا تقدّم معلومة طبية كحقيقة مؤكدة بلا مصدر.\nالموضوع: ' + topic +
      (docMeta && docMeta.name ? '\nالمصدر المختار: ' + docMeta.name : '') +
      (sourceText ? '\n\n=== نص المصدر (اعمل منه، واذكر رقم الصفحة/الشريحة كما يظهر في علامات [صفحة N]/[شريحة N] إن وُجدت) ===\n' + sourceText.slice(0, 60000) : '');
    var ctl = new AbortController(); var timedOut = false;
    var timer = setTimeout(function () { timedOut = true; ctl.abort(); }, 90000);
    var link = function () { ctl.abort(); };
    if (signal) signal.addEventListener('abort', link, { once: true });
    return fetch('https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(geminiModel()) + ':generateContent', {
      method: 'POST', signal: ctl.signal,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 16000, responseMimeType: 'application/json' } })
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) {
        var detail = t; try { detail = (JSON.parse(t).error || {}).message || t; } catch (e) {}
        var info = httpErrorText(res.status, detail);
        var err = new Error(info.message); err.code = info.code; err.status = res.status; throw err;
      });
      return res.json();
    }).then(function (j) {
      var parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
      var text = parts.map(function (p) { return p.text || ''; }).join('').trim();
      if (!text) throw new Error('رجع رد جيمني فارغًا. أعد المحاولة أو قصّر الموضوع.');
      return text;
    }).catch(function (e) {
      if (e && e.name === 'AbortError') {
        if (signal && signal.aborted) throw new Error('أُلغي الطلب بطلبك — لم يُحفظ شيء.');
        if (timedOut) throw new Error('انتهت مهلة جيمني (90 ثانية) بلا رد. تحقق من النت وأعد المحاولة.');
      }
      if (e instanceof TypeError) throw new Error('تعذّر الاتصال بجيمني (شبكة). تحقق من الإنترنت ثم أعد المحاولة؛ خرائطك المحفوظة سليمة.');
      throw e;
    }).finally(function () { clearTimeout(timer); if (signal) signal.removeEventListener('abort', link); });
  }

  function mountKnowledge(host) {
    if (!host) return;
    ensureCss(); host.textContent = '';
    var card = el('section', 'apex-kmap'); card.setAttribute('aria-label', 'الخريطة المعرفية بجيمني');
    card.append(el('h3', null, 'خريطة معرفية بجيمني — مستقلة عن Mind Studio'));
    card.append(el('p', 'small muted',
      'عقد وعلاقات قابلة للبحث والتحرير والحفظ والاستعادة، مربوطة بصفحة/شريحة ونص مصدر عند توفره. ' +
      'غير المدعوم بإحالة موسوم «مقترحة/غير متحققة»، وكل المحتوى «غير مراجع طبيًا».'));
    var topic = el('textarea'); topic.rows = 2; topic.placeholder = 'الموضوع أو وصف الخريطة… مثال: علاقات عضلات الطرف العلوي بالأعصاب';
    topic.setAttribute('aria-label', 'موضوع الخريطة');
    var srcText = el('textarea'); srcText.rows = 3;
    srcText.placeholder = 'نص المصدر (اختياري): الصق نصًا بعلامات [صفحة N] أو [شريحة N] عشان الإحالات تكون موثقة';
    srcText.setAttribute('aria-label', 'نص المصدر');
    var docSel = el('select'); docSel.setAttribute('aria-label', 'ربط بملف من المكتبة');
    docSel.append(el('option', null, 'بدون ربط بملف مكتبة'));
    libraryDocs().then(function (docs) {
      docs.forEach(function (d) { var op = el('option', null, esc(d.name)); op.value = d.id;
        op.dataset.name = d.name; docSel.append(op); });
    });
    var status = el('p', 'small', ''); status.setAttribute('role', 'status');
    var out = el('div');
    var ctl = null, pendingRaw = lsGet(LS_PENDING, null);
    var row = el('div', 'row2'); row.style.display = 'flex'; row.style.gap = '8px'; row.style.flexWrap = 'wrap';
    var genBtn = btn('ولّد بجيمني', 'primary', function () {
      var t = topic.value.trim(); if (!t) { toast('اكتب الموضوع أولًا.', 'err'); return; }
      ctl = new AbortController(); genBtn.disabled = true; cancelBtn.hidden = false;
      status.textContent = 'جيمني يبني الخريطة… (مهلة 90 ثانية، تقدر تلغي)';
      var opt = docSel.selectedOptions && docSel.selectedOptions[0];
      var meta = { topic: t, docId: docSel.value || null, docName: opt ? (opt.dataset.name || '') : '' };
      callGeminiMap(t, srcText.value.trim(), meta, ctl.signal).then(function (raw) {
        /* Retain raw BEFORE parsing/saving: any later failure retries
           from this output with zero new Gemini calls. */
        pendingRaw = { raw: raw, meta: meta, at: Date.now() }; lsSet(LS_PENDING, pendingRaw);
        var map = cleanMap(raw, meta);
        if (!saveKmap(map)) { status.textContent = 'الخريطة جاهزة لكن الحفظ فشل (مساحة؟). اضغط «إعادة الحفظ من الناتج» — لن يُستدعى جيمني من جديد.'; paintPending(); return; }
        try { localStorage.removeItem(LS_PENDING); } catch (e) {} pendingRaw = null;
        status.textContent = 'حُفظت الخريطة (' + map.nodes.length + ' عقدة، ' + map.edges.length + ' علاقة).';
        paintList(); paintMap(map);
      }).catch(function (e) { status.textContent = '✖ ' + (e.message || e); })
        .finally(function () { genBtn.disabled = false; cancelBtn.hidden = true; ctl = null; });
    });
    var cancelBtn = btn('إلغاء الطلب', 'ghost', function () { if (ctl) ctl.abort(); });
    cancelBtn.hidden = true;
    row.append(genBtn, cancelBtn);
    var pendingBox = el('div');
    function paintPending() {
      pendingBox.textContent = '';
      if (!pendingRaw || !pendingRaw.raw) return;
      pendingBox.append(el('p', 'small warn', 'يوجد ناتج جيمني محفوظ لم يُحفظ كخريطة بعد (من ' +
        new Date(pendingRaw.at || Date.now()).toLocaleString() + '). إعادة الحفظ تتم من الناتج نفسه دون استدعاء جيمني.'));
      var r = el('div', 'row2'); r.style.display = 'flex'; r.style.gap = '8px';
      r.append(btn('إعادة الحفظ من الناتج', 'primary', function () {
        try {
          var map = cleanMap(pendingRaw.raw, pendingRaw.meta || {});
          if (!saveKmap(map)) { status.textContent = 'الحفظ فشل مرة أخرى (مساحة التخزين؟). حرّر مساحة ثم أعد الحفظ من الناتج.'; return; }
          try { localStorage.removeItem(LS_PENDING); } catch (e) {} pendingRaw = null;
          status.textContent = 'حُفظت الخريطة من الناتج المحفوظ — بلا أي استدعاء جديد لجيمني.';
          paintPending(); paintList(); paintMap(map);
        } catch (e) { status.textContent = '✖ ' + (e.message || e); }
      }), btn('تجاهل الناتج المحفوظ', 'ghost', function () {
        try { localStorage.removeItem(LS_PENDING); } catch (e) {} pendingRaw = null; paintPending();
      }));
      pendingBox.append(r);
    }
    var listBox = el('div');
    function paintList() {
      listBox.textContent = '';
      var maps = kmaps();
      listBox.append(el('h4', null, 'خرائطي المعرفية المحفوظة (' + maps.length + ')'));
      if (!maps.length) listBox.append(el('p', 'small muted', 'لا خرائط محفوظة بعد.'));
      maps.forEach(function (m) {
        var line = el('div', 'node');
        line.append(el('b', null, esc(m.title)),
          el('div', 'small muted', esc(m.nodes.length + ' عقدة · ' + m.edges.length + ' علاقة · ' +
            new Date(m.updatedAt || m.createdAt).toLocaleString() + ' · غير مراجعة طبيًا')));
        var r = el('div', 'row2'); r.style.display = 'flex'; r.style.gap = '8px'; r.style.flexWrap = 'wrap';
        r.append(btn('افتح/حرّر', 'ghost', function () { paintMap(m); }),
          btn('حذف', 'ghost', function () {
            lsSet(LS_KMAP, { maps: kmaps().filter(function (x) { return x.id !== m.id; }) });
            paintList(); out.textContent = ''; toast('حُذفت الخريطة.');
          }));
        line.append(r); listBox.append(line);
      });
    }
    function refLine(ref) {
      if (!ref || (!ref.quote && ref.page == null && !ref.docName)) return '';
      return (ref.docName ? ref.docName + ' · ' : '') +
        (ref.page != null ? (ref.unit === 'slide' ? 'شريحة ' : 'صفحة ') + ref.page + ' · ' : '') +
        (ref.quote ? '«' + ref.quote + '»' : '');
    }
    function paintMap(map) {
      out.textContent = '';
      out.append(el('h4', null, esc(map.title)));
      out.append(el('p', 'small warn', esc(map.disclaimer || 'غير مراجعة طبيًا.')));
      var search = el('input'); search.type = 'search'; search.placeholder = 'ابحث في العقد والعلاقات…';
      search.setAttribute('aria-label', 'بحث في الخريطة');
      var body = el('div');
      function draw() {
        body.textContent = '';
        var found = searchMap(map, search.value);
        var labelOf = {}; map.nodes.forEach(function (n) { labelOf[n.id] = n.label; });
        body.append(el('h5', null, 'العقد (' + found.nodes.length + ')'));
        found.nodes.forEach(function (n) {
          var box = el('div', 'node');
          box.append(el('b', null, esc(n.label)), document.createTextNode(' '),
            el('span', n.verified ? 'small ok' : 'small warn',
              n.verified ? 'موثقة بإحالة مصدر' : 'مقترحة/غير متحققة'));
          if (n.note) box.append(el('div', 'small', esc(n.note)));
          var rl = refLine(n.sourceRef);
          if (rl) box.append(el('div', 'small muted', esc(rl)));
          if (n.sourceRef.docId) {
            var a = el('a', 'small', 'افتح المصدر في المكتبة');
            a.href = '#/library/doc/' + encodeURIComponent(n.sourceRef.docId); box.append(a);
          }
          var r = el('div', 'row2'); r.style.display = 'flex'; r.style.gap = '8px'; r.style.flexWrap = 'wrap';
          r.append(btn('حرّر العقدة/الإحالة', 'ghost', function () { editNode(map, n); }),
            btn('حذف العقدة', 'ghost', function () {
              map.nodes = map.nodes.filter(function (x) { return x.id !== n.id; });
              map.edges = map.edges.filter(function (e) { return e.from !== n.id && e.to !== n.id; });
              persist(map);
            }));
          box.append(r); body.append(box);
        });
        body.append(el('h5', null, 'العلاقات (' + found.edges.length + ')'));
        if (!found.edges.length) body.append(el('p', 'small muted', 'لا علاقات مطابقة.'));
        found.edges.forEach(function (e) {
          var box = el('div', 'node');
          box.append(el('span', null, esc(labelOf[e.from] + ' —' + e.label + '→ ' + labelOf[e.to]) + ' '),
            el('span', e.verified ? 'small ok' : 'small warn',
              e.verified ? 'موثقة بإحالة مصدر' : 'مقترحة/غير متحققة'));
          var rl = refLine(e.sourceRef);
          if (rl) box.append(el('div', 'small muted', esc(rl)));
          var r = el('div', 'row2'); r.style.display = 'flex'; r.style.gap = '8px';
          r.append(btn('حذف العلاقة', 'ghost', function () {
            map.edges = map.edges.filter(function (x) { return x.id !== e.id; }); persist(map);
          }));
          box.append(r); body.append(box);
        });
      }
      function persist(m) {
        m.updatedAt = Date.now();
        if (!saveKmap(m)) { status.textContent = 'فشل حفظ التعديل (مساحة؟) — التعديل ظاهر الآن لكنه غير محفوظ.'; }
        paintList(); paintMap(m);
      }
      function editNode(m, n) {
        body.textContent = '';
        body.append(el('h5', null, 'تحرير عقدة'));
        var label = el('input'); label.type = 'text'; label.value = n.label; label.setAttribute('aria-label', 'اسم العقدة');
        var note = el('textarea'); note.rows = 2; note.value = n.note || ''; note.setAttribute('aria-label', 'شرح العقدة');
        var page = el('input'); page.type = 'text'; page.value = n.sourceRef.page == null ? '' : n.sourceRef.page;
        page.placeholder = 'رقم الصفحة/الشريحة'; page.setAttribute('aria-label', 'رقم الصفحة أو الشريحة');
        var quote = el('textarea'); quote.rows = 2; quote.value = n.sourceRef.quote || '';
        quote.placeholder = 'اقتباس حرفي من المصدر'; quote.setAttribute('aria-label', 'اقتباس المصدر');
        var r = el('div', 'row2'); r.style.display = 'flex'; r.style.gap = '8px';
        r.append(btn('احفظ العقدة', 'primary', function () {
          n.label = label.value.trim().slice(0, 200) || n.label;
          n.note = note.value.trim().slice(0, 600);
          n.sourceRef.page = page.value.trim() === '' ? null : page.value.trim();
          n.sourceRef.quote = quote.value.trim().slice(0, 500);
          n.verified = !!(n.sourceRef.quote && n.sourceRef.page != null);
          persist(m);
        }), btn('رجوع', 'ghost', function () { paintMap(m); }));
        body.append(label, note, page, quote, r);
      }
      search.addEventListener('input', draw);
      /* add node / relation */
      var addBox = el('div', 'grid2');
      var newLabel = el('input'); newLabel.type = 'text'; newLabel.placeholder = 'عقدة جديدة…';
      newLabel.setAttribute('aria-label', 'عقدة جديدة');
      addBox.append(newLabel, btn('أضف عقدة (مقترحة حتى تُوثَّق)', 'ghost', function () {
        var v = newLabel.value.trim(); if (!v) return;
        map.nodes.push({ id: 'n-' + Date.now().toString(36), label: v.slice(0, 200), note: '',
          sourceRef: { docId: null, docName: '', page: null, unit: 'page', quote: '' },
          verified: false, reviewState: 'unreviewed', medicalApproved: false });
        persist(map);
      }));
      var relBox = el('div', 'grid2');
      function nodeSel(label) { var s = el('select'); s.setAttribute('aria-label', label);
        map.nodes.forEach(function (n) { var op = el('option', null, esc(n.label)); op.value = n.id; s.append(op); }); return s; }
      var fromSel = nodeSel('من عقدة'), toSel = nodeSel('إلى عقدة');
      var relLabel = el('input'); relLabel.type = 'text'; relLabel.placeholder = 'نوع العلاقة… مثال: يغذّي';
      relLabel.setAttribute('aria-label', 'نوع العلاقة');
      relBox.append(fromSel, toSel, relLabel, btn('أضف علاقة (مقترحة حتى تُوثَّق)', 'ghost', function () {
        if (fromSel.value === toSel.value) { toast('اختر عقدتين مختلفتين.', 'err'); return; }
        map.edges.push({ id: 'e-' + Date.now().toString(36), from: fromSel.value, to: toSel.value,
          label: (relLabel.value.trim() || 'يرتبط بـ').slice(0, 120),
          sourceRef: { docId: null, docName: '', page: null, unit: 'page', quote: '' },
          verified: false, reviewState: 'unreviewed', medicalApproved: false });
        persist(map);
      }));
      out.append(search, body, el('h5', null, 'إضافة يدوية'), addBox, relBox);
      draw();
    }
    card.append(topic, docSel, srcText, row, status, pendingBox, listBox, out);
    host.append(card);
    paintPending(); paintList();
  }

  /* Snooze deep-link from a notification action: #/settings?snooze=task */
  (function handleSnoozeLink() {
    try {
      var m = /[?&#]snooze=(task|review|nudge)/.exec(location.hash || '');
      if (!m) return;
      var n = notifState(); var sn = lsGet('apex.notif.snooze.v1', {});
      sn[m[1]] = Date.now() + Math.max(5, Number(n.snoozeMin) || 15) * 60000;
      localStorage.setItem('apex.notif.snooze.v1', JSON.stringify(sn));
      history.replaceState(null, '', location.pathname + location.search + '#/settings');
      setTimeout(function () { toast('أُجّل التذكير ' + (n.snoozeMin || 15) + ' دقيقة.'); }, 600);
    } catch (e) { /* ignore */ }
  })();

  global.ApexMotivator = { mountHome: mountHome, mountSettings: mountSettings,
    mountKnowledge: mountKnowledge, core: Core };
  /* audit fix: this script is deferred, so the first home render can run
     before ApexMotivator exists and leave an empty host forever. When the
     module becomes ready, remount into any host already on screen (a host
     created later mounts itself, since ApexMotivator exists by then). */
  try {
    if (typeof document !== 'undefined') {
      var mh = document.getElementById('apex-motivator-home');
      if (mh && !mh.firstChild) mountHome(mh);
      var ms = document.getElementById('apex-motivator-settings');
      if (ms && !ms.firstChild) mountSettings(ms);
      var mk = document.getElementById('apex-knowledge-map');
      if (mk && !mk.firstChild) mountKnowledge(mk);
    }
  } catch (e) { console.warn('motivator remount', e); }
})(typeof window !== 'undefined' ? window : globalThis);
