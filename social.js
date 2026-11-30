/* APEX SOCIAL — Phase 1 client.
 * Optional module: the rest of APEX 27 works without it.
 * - Loads the Supabase SDK only when the panel is opened (no cost to normal use).
 * - Needs window.APEX_SOCIAL_CONFIG = { url, anonKey } (anon key only; never the service key).
 * - Scoring and answer keys live on the server (see supabase/migrations/0001_social_phase1.sql).
 */
(function () {
  'use strict';

  var SDK_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
  var sb = null;
  var sdkLoading = null;

  function cfg() { return window.APEX_SOCIAL_CONFIG || {}; }
  function enabled() { return !!(cfg().url && cfg().anonKey); }

  function loadSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    if (sdkLoading) return sdkLoading;
    sdkLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = SDK_URL;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { sdkLoading = null; reject(new Error('sdk_load_failed')); };
      document.head.appendChild(s);
    });
    return sdkLoading;
  }

  function client() {
    if (!enabled()) return Promise.reject(new Error('not_configured'));
    if (sb) return Promise.resolve(sb);
    return loadSdk().then(function () {
      sb = window.supabase.createClient(cfg().url, cfg().anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
      });
      return sb;
    });
  }

  async function rpc(name, args) {
    var c = await client();
    var r = await c.rpc(name, args);
    if (r.error) throw new Error(r.error.message);
    return r.data;
  }

  var ApexSocial = {
    enabled: enabled,

    /* ---- auth ---- */
    signIn: async function () {
      var c = await client();
      var r = await c.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: location.origin + location.pathname }
      });
      if (r.error) throw new Error(r.error.message);
    },
    signOut: async function () {
      var c = await client();
      await c.auth.signOut();
    },
    me: async function () {
      var c = await client();
      var s = await c.auth.getSession();
      var session = s.data && s.data.session;
      if (!session) return null;
      var p = await c.from('profiles').select('id, display_name, avatar_url').eq('id', session.user.id).single();
      if (p.error) throw new Error(p.error.message);
      return p.data;
    },

    /* ---- challenges ---- */
    // questions: [{ question, choices: [...], answer_index, explanation? }]
    createChallenge: async function (title, closesAtISO, questions) {
      var rows = await rpc('create_challenge', { p_title: title, p_closes_at: closesAtISO, p_questions: questions });
      return rows && rows[0] ? { id: rows[0].out_challenge_id, code: rows[0].out_join_code } : null;
    },
    joinChallenge: function (code) {
      return rpc('join_challenge', { p_code: String(code || '').trim().toUpperCase() });
    },
    myChallenges: async function () {
      var c = await client();
      var r = await c.from('challenges').select('id, title, join_code, closes_at, owner_id').order('created_at', { ascending: false });
      if (r.error) throw new Error(r.error.message);
      return r.data || [];
    },
    questions: async function (challengeId) {
      var rows = await rpc('get_challenge_questions', { p_challenge: challengeId });
      return (rows || []).map(function (x) { return { pos: x.out_pos, question: x.out_question, choices: x.out_choices }; });
    },
    // answers: [{ position, chosen_index }]
    submit: async function (challengeId, answers) {
      var rows = await rpc('submit_challenge', { p_challenge: challengeId, p_answers: answers });
      var r = rows && rows[0];
      return r ? { score: r.out_score, total: r.out_total, results: r.out_results || [] } : null;
    },
    leaderboard: async function (challengeId) {
      var rows = await rpc('get_leaderboard', { p_challenge: challengeId });
      return (rows || []).map(function (x) {
        return { rank: Number(x.out_rank), userId: x.out_user_id, name: x.out_name, score: x.out_score, total: x.out_total, submittedAt: x.out_submitted_at };
      });
    },

    /* ---- panel ---- */
    openPanel: function () { openPanel(); }
  };

  /* ================= Panel UI (plain DOM, RTL, no app CSS needed) ================= */

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { n.addEventListener(ev, attrs.on[ev]); });
      else if (k === 'style') n.setAttribute('style', attrs.style);
      else if (k === 'value') n.value = attrs.value;
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  var root = null;
  var body = null;

  function ensureRoot() {
    if (root) return;
    root = el('div', {
      dir: 'rtl',
      style: 'position:fixed;inset:0;z-index:9000;background:rgba(5,6,20,.72);display:flex;align-items:flex-end;justify-content:center;font-family:inherit'
    });
    var sheet = el('div', {
      style: 'width:100%;max-width:520px;max-height:92vh;overflow:auto;background:#141a3a;color:#f2f0ff;border-radius:20px 20px 0 0;padding:16px;box-sizing:border-box;border-top:2px solid #8b5cf6;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))'
    });
    var head = el('div', { style: 'display:flex;align-items:center;justify-content:space-between;margin-bottom:10px' }, [
      el('strong', { style: 'font-size:1.1rem;color:#d4af37' }, ['APEX SOCIAL — التحديات']),
      el('button', { type: 'button', style: btnStyle(), on: { click: closePanel } }, ['إغلاق'])
    ]);
    body = el('div');
    sheet.appendChild(head);
    sheet.appendChild(body);
    root.appendChild(sheet);
    root.addEventListener('click', function (e) { if (e.target === root) closePanel(); });
    document.body.appendChild(root);
  }

  function btnStyle(primary) {
    return 'min-height:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.2);' +
      'background:' + (primary ? 'linear-gradient(135deg,#7c3aed,#4f46e5)' : 'rgba(255,255,255,.08)') +
      ';color:#fff;font:inherit;font-weight:700;cursor:pointer;margin:4px 4px 4px 0';
  }
  function inputStyle() {
    return 'width:100%;min-height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;padding:8px 10px;font:inherit;box-sizing:border-box;margin:4px 0';
  }
  function note(text, bad) {
    return el('div', { style: 'font-size:.85rem;margin:6px 0;color:' + (bad ? '#fca5a5' : '#c4b5fd') }, [text]);
  }
  function clear() { while (body.firstChild) body.removeChild(body.firstChild); }
  function errText(e) {
    var m = (e && e.message) || String(e);
    var map = {
      not_configured: 'الميزة غير مفعّلة بعد: أضف الإعداد في social-config.js.',
      sdk_load_failed: 'تعذّر تحميل مكتبة الاتصال. تأكد من الإنترنت وحاول مرة ثانية.',
      not_signed_in: 'سجّل الدخول بحساب Google أولاً.',
      code_not_found: 'كود التحدي غير صحيح.',
      challenge_closed: 'انتهى وقت هذا التحدي.',
      already_submitted: 'أرسلت إجاباتك لهذا التحدي من قبل.',
      not_a_member: 'لست عضواً في هذا التحدي.',
      rate_limited: 'وصلت للحد اليومي لإنشاء التحديات.',
      bad_title: 'عنوان التحدي لازم يكون بين 3 و80 حرفاً.',
      bad_deadline: 'موعد الإغلاق لازم يكون في المستقبل.',
      deadline_too_far: 'موعد الإغلاق لازم يكون خلال 60 يوماً.'
    };
    for (var k in map) if (m.indexOf(k) >= 0) return map[k];
    return 'حدث خطأ: ' + m;
  }

  function showDisabled() {
    clear();
    body.appendChild(note(errText(new Error('not_configured')), true));
  }

  async function showHome() {
    clear();
    if (!enabled()) return showDisabled();
    var status = note('جاري التحقق من الحساب…');
    body.appendChild(status);
    var user = null;
    try { user = await ApexSocial.me(); } catch (e) { status.textContent = errText(e); return; }
    clear();
    if (!user) {
      body.appendChild(note('التسجيل اختياري. التطبيق يعمل بدونه، والحساب ضروري فقط للتحديات.'));
      body.appendChild(el('button', { type: 'button', style: btnStyle(true), on: { click: function () { ApexSocial.signIn().catch(function (e) { alert(errText(e)); }); } } }, ['تسجيل الدخول بـ Google']));
      return;
    }
    body.appendChild(note('مرحباً ' + user.display_name + ' 👋'));
    body.appendChild(el('button', { type: 'button', style: btnStyle(true), on: { click: showCreate } }, ['إنشاء تحدي']));
    body.appendChild(el('button', { type: 'button', style: btnStyle(), on: { click: showJoin } }, ['الانضمام بكود']));
    body.appendChild(el('button', { type: 'button', style: btnStyle(), on: { click: showMine } }, ['تحدياتي']));
    body.appendChild(el('button', { type: 'button', style: btnStyle(), on: { click: function () { ApexSocial.signOut().then(showHome); } } }, ['تسجيل الخروج']));
  }

  function showCreate() {
    clear();
    var title = el('input', { type: 'text', style: inputStyle(), placeholder: 'عنوان التحدي (مثال: أنيميا - الأسبوع الأول)' });
    var hours = el('input', { type: 'number', style: inputStyle(), value: '48', placeholder: 'مدة التحدي بالساعات (1 إلى 1440)' });
    var qs = el('textarea', { rows: 8, style: inputStyle() + ';font-family:monospace;font-size:.8rem', placeholder: EXAMPLE_JSON });
    var out = note('');
    body.appendChild(el('div', null, [
      el('label', null, ['العنوان']), title,
      el('label', null, ['المدة']), hours,
      el('label', null, ['الأسئلة (JSON)']), qs,
      note('كل سؤال: question، وchoices (من 2 إلى 6 خيارات)، وanswer_index (رقم الخيار الصحيح، يبدأ من 0)، واختيارياً explanation.'),
      out,
      el('button', { type: 'button', style: btnStyle(true), on: { click: async function () {
        out.textContent = 'جاري الإنشاء…';
        var questions;
        try { questions = JSON.parse(qs.value); } catch (e) { out.textContent = 'صيغة JSON غير صحيحة.'; return; }
        var h = Number(hours.value);
        if (!(h >= 1 && h <= 1440)) { out.textContent = 'المدة لازم تكون بين 1 و1440 ساعة.'; return; }
        var closes = new Date(Date.now() + h * 3600 * 1000).toISOString();
        try {
          var r = await ApexSocial.createChallenge(title.value, closes, questions);
          clear();
          body.appendChild(note('تم إنشاء التحدي ✅ كود الدعوة:'));
          body.appendChild(el('div', { style: 'font-size:1.6rem;font-weight:800;letter-spacing:4px;color:#d4af37;margin:8px 0' }, [r.code]));
          body.appendChild(note('أرسل هذا الكود لصحابك. كل واحد يدخله من «الانضمام بكود».'));
          body.appendChild(el('button', { type: 'button', style: btnStyle(), on: { click: showMine } }, ['تحدياتي']));
        } catch (e) { out.textContent = errText(e); }
      } } }, ['إنشاء']),
      el('button', { type: 'button', style: btnStyle(), on: { click: showHome } }, ['رجوع'])
    ]));
  }

  var EXAMPLE_JSON = '[{"question":"ما السبب الأشيع لفقر الدم الانحلالي المناعي؟","choices":["G6PD","الأجسام المضادة","نقص الحديد"],"answer_index":1,"explanation":"..."}]';

  function showJoin() {
    clear();
    var code = el('input', { type: 'text', style: inputStyle(), placeholder: 'كود التحدي (8 أحرف)' });
    var out = note('');
    body.appendChild(el('div', null, [
      el('label', null, ['الكود']), code, out,
      el('button', { type: 'button', style: btnStyle(true), on: { click: async function () {
        out.textContent = 'جاري الانضمام…';
        try {
          var id = await ApexSocial.joinChallenge(code.value);
          openChallenge(id);
        } catch (e) { out.textContent = errText(e); }
      } } }, ['انضم']),
      el('button', { type: 'button', style: btnStyle(), on: { click: showHome } }, ['رجوع'])
    ]));
  }

  async function showMine() {
    clear();
    var list = note('جاري التحميل…');
    body.appendChild(list);
    try {
      var rows = await ApexSocial.myChallenges();
      clear();
      if (!rows.length) body.appendChild(note('ما عندك تحديات بعد.'));
      rows.forEach(function (c) {
        var closed = new Date(c.closes_at) <= new Date();
        body.appendChild(el('button', { type: 'button', style: btnStyle() + ';display:block;width:100%;text-align:right', on: { click: function () { openChallenge(c.id); } } }, [
          c.title + ' — ' + (closed ? 'منتهٍ' : 'مفتوح')
        ]));
      });
      body.appendChild(el('button', { type: 'button', style: btnStyle(), on: { click: showHome } }, ['رجوع']));
    } catch (e) { clear(); body.appendChild(note(errText(e), true)); }
  }

  async function openChallenge(id) {
    clear();
    var status = note('جاري التحميل…');
    body.appendChild(status);
    try {
      var qs = await ApexSocial.questions(id);
      clear();
      var picks = {};
      qs.forEach(function (q) {
        var block = el('div', { style: 'margin:10px 0;padding:10px;border-radius:12px;background:rgba(255,255,255,.05)' }, [
          el('div', { style: 'font-weight:700;margin-bottom:6px' }, [q.pos + '. ' + q.question])
        ]);
        (q.choices || []).forEach(function (c, idx) {
          block.appendChild(el('label', { style: 'display:block;padding:6px 0;cursor:pointer' }, [
            el('input', { type: 'radio', name: 'q' + q.pos, value: String(idx), on: { change: function () { picks[q.pos] = idx; } } }),
            ' ' + c
          ]));
        });
        body.appendChild(block);
      });
      var out = note('');
      body.appendChild(out);
      body.appendChild(el('button', { type: 'button', style: btnStyle(true), on: { click: async function () {
        var answers = Object.keys(picks).map(function (p) { return { position: Number(p), chosen_index: picks[p] }; });
        if (!answers.length) { out.textContent = 'جاوب على سؤال واحد على الأقل.'; return; }
        out.textContent = 'جاري الإرسال…';
        try {
          var r = await ApexSocial.submit(id, answers);
          showResult(id, r);
        } catch (e) { out.textContent = errText(e); }
      } } }, ['إرسال الإجابات']));
      body.appendChild(el('button', { type: 'button', style: btnStyle(), on: { click: showMine } }, ['رجوع']));
    } catch (e) { clear(); body.appendChild(note(errText(e), true)); }
  }

  function showResult(id, r) {
    clear();
    body.appendChild(note('نتيجتك: ' + r.score + ' من ' + r.total, false));
    r.results.forEach(function (x) {
      body.appendChild(el('div', { style: 'margin:8px 0;padding:8px;border-radius:10px;background:rgba(255,255,255,.05)' }, [
        el('div', { style: 'font-weight:700;color:' + (x.is_correct ? '#86efac' : '#fca5a5') }, [
          (x.is_correct ? '✔ ' : '✘ ') + 'سؤال ' + x.position
        ]),
        x.explanation ? note(x.explanation) : null
      ]));
    });
    body.appendChild(el('button', { type: 'button', style: btnStyle(true), on: { click: function () { showLeaderboard(id); } } }, ['قائمة الفخر']));
    body.appendChild(el('button', { type: 'button', style: btnStyle(), on: { click: showMine } }, ['رجوع']));
  }

  async function showLeaderboard(id) {
    clear();
    var status = note('جاري التحميل…');
    body.appendChild(status);
    try {
      var rows = await ApexSocial.leaderboard(id);
      clear();
      body.appendChild(note('قائمة الفخر (للمشاركين فقط)'));
      rows.forEach(function (r) {
        body.appendChild(el('div', { style: 'display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08)' }, [
          el('span', null, [r.rank + '. ' + r.name]),
          el('strong', { style: 'color:#d4af37' }, [r.score == null ? 'لم يرسل بعد' : r.score + '/' + r.total])
        ]));
      });
      body.appendChild(el('button', { type: 'button', style: btnStyle(), on: { click: showMine } }, ['رجوع']));
    } catch (e) { clear(); body.appendChild(note(errText(e), true)); }
  }

  function openPanel() {
    ensureRoot();
    root.style.display = 'flex';
    showHome();
  }
  function closePanel() { if (root) root.style.display = 'none'; }

  window.ApexSocial = ApexSocial;
})();
