/* APEX SOCIAL — Phase 1 client: Google sign-in, profiles, friends, notifications.
 * Optional module: loads only when the user opens it (see index.html).
 * No external libraries: plain fetch to Supabase Auth and PostgREST RPC.
 * Uses the ANON key only. Never put the service_role key here. */
(function () {
  'use strict';
  if (window.ApexSocial) return;

  var LS = { session: 'apex_social_session', verifier: 'apex_social_verifier', queue: 'apex_social_queue' };
  var QUEUED = { send_friend_request: 1, respond_request: 1, cancel_request: 1, remove_friend: 1 };
  var BUCKET = 'avatars';

  var S = {
    title: ['APEX SOCIAL', 'APEX SOCIAL'],
    disabled: ['الميزة غير مفعّلة. أضف رابط Supabase والمفتاح العام في social-config.js (راجع SETUP-social.md).', 'Not configured. Add the Supabase URL and anon key in social-config.js (see SETUP-social.md).'],
    guest: ['أنت تستخدم التطبيق كضيف. كل شيء يعمل بدون حساب، والحساب اختياري.', 'You are using the app as a guest. Everything works without an account; an account is optional.'],
    login: ['تسجيل الدخول بحساب Google', 'Sign in with Google'],
    logout: ['تسجيل الخروج', 'Sign out'],
    close: ['إغلاق', 'Close'],
    tabProfile: ['ملفي', 'Profile'], tabFriends: ['الأصدقاء', 'Friends'], tabRequests: ['الطلبات', 'Requests'],
    tabSearch: ['بحث', 'Search'], tabSettings: ['الخصوصية', 'Settings'],
    offBadge: ['بدون إنترنت', 'Offline'], online: ['متصل', 'Online'],
    loading: ['جارٍ التحميل…', 'Loading…'],
    queued: ['تم الحفظ، وسيُرسل عند عودة الإنترنت', 'Saved; will send when back online'],
    saved: ['تم الحفظ', 'Saved'], done: ['تم', 'Done'], copied: ['تم النسخ', 'Copied'],
    generic: ['حدث خطأ، حاول مرة أخرى', 'Something went wrong, try again'],
    name: ['الاسم', 'Name'], username: ['اسم المستخدم', 'Username'], apexId: ['APEX ID', 'APEX ID'],
    specialty: ['التخصص', 'Specialty'], university: ['الجامعة', 'University'], batch: ['سنة الدفعة', 'Batch year'],
    save: ['حفظ', 'Save'], copy: ['نسخ', 'Copy'], photo: ['تغيير الصورة', 'Change photo'],
    friends: ['أصدقاء', 'Friends'], points: ['نقاط', 'Points'], wins: ['انتصارات', 'Wins'], level: ['المستوى', 'Level'],
    noFriends: ['لا يوجد أصدقاء بعد. ابحث عن زملائك من تبويب بحث.', 'No friends yet. Find classmates in the Search tab.'],
    remove: ['إزالة', 'Remove'], block: ['حظر', 'Block'], report: ['إبلاغ', 'Report'],
    accept: ['قبول', 'Accept'], reject: ['رفض', 'Decline'], cancel: ['إلغاء', 'Cancel'],
    incoming: ['طلبات واردة', 'Incoming requests'], outgoing: ['طلبات مرسلة', 'Sent requests'],
    notifs: ['الإشعارات', 'Notifications'], markRead: ['تعليم كمقروء', 'Mark as read'],
    noNotifs: ['لا توجد إشعارات', 'No notifications'], noReq: ['لا توجد طلبات', 'No requests'],
    nReq: ['أرسل لك طلب صداقة', 'sent you a friend request'], nAcc: ['قبل طلب صداقتك', 'accepted your friend request'],
    searchPh: ['الاسم أو اسم المستخدم أو APEX ID', 'Name, username or APEX ID'],
    search: ['بحث', 'Search'], add: ['إضافة', 'Add'], sent: ['تم إرسال الطلب', 'Request sent'],
    noResults: ['لا نتائج', 'No results'],
    showOnline: ['أظهر حالة "متصل" للأصدقاء', 'Show "online" status to friends'],
    showSeen: ['أظهر آخر نشاط للأصدقاء', 'Show last activity to friends'],
    blockedTitle: ['المحظورون', 'Blocked users'], unblock: ['إلغاء الحظر', 'Unblock'], noBlocked: ['لا يوجد محظورون', 'No blocked users'],
    reason: ['اكتب سبب البلاغ (5 أحرف على الأقل)', 'Reason (at least 5 characters)'], reported: ['تم إرسال البلاغ', 'Report sent'],
    delTitle: ['حذف الحساب', 'Delete account'],
    delWarn: ['يحذف الحساب وبياناته الاجتماعية من الخادم. بيانات الدراسة على جهازك لا تتأثر. اكتب DELETE للتأكيد.', 'Deletes your account and social data from the server. Study data on your device is not affected. Type DELETE to confirm.'],
    delBtn: ['حذف الحساب نهائياً', 'Delete account permanently'],
    guestNote: ['بيانات الدراسة تبقى على جهازك في هذه المرحلة ولا تُرفع للخادم.', 'In this phase, study data stays on your device and is not uploaded.'],
    inviteTxt: ['أضفني في APEX SOCIAL بالكود: ', 'Add me on APEX SOCIAL with code: '], invite: ['نسخ رسالة الدعوة', 'Copy invite message'],
    lastSeen: ['آخر نشاط', 'Last seen'], onlineNow: ['متصل الآن', 'Online now'],
    signedAs: ['مسجّل كـ', 'Signed in as'], pending: ['معلّق', 'Pending'],
    retry: ['إعادة المحاولة', 'Retry']
  };

  var ERR = {
    rate_limited: ['طلبات كثيرة، جرّب بعد قليل', 'Too many requests, try again later'],
    username_taken: ['اسم المستخدم مستخدم بالفعل', 'Username is already taken'],
    invalid_name: ['الاسم لازم يكون بين 2 و40 حرف', 'Name must be 2 to 40 characters'],
    invalid_username: ['اسم المستخدم: أحرف إنجليزية وأرقام و_ فقط (3 إلى 20)', 'Username: English letters, digits and _ only (3-20)'],
    invalid_avatar: ['الصورة غير صالحة', 'Invalid image'],
    avatar_too_large: ['الصورة كبيرة حتى بعد الضغط', 'Image is too large even after resizing'],
    invalid_batch: ['سنة الدفعة غير صحيحة', 'Invalid batch year'],
    query_too_short: ['اكتب 3 أحرف على الأقل للبحث', 'Type at least 3 characters'],
    request_not_allowed: ['لا يمكن إرسال الطلب', 'Request not allowed'],
    already_related: ['العلاقة موجودة بالفعل', 'Already connected or pending'],
    too_many_pending: ['عندك طلبات معلّقة كثيرة', 'Too many pending requests'],
    not_found: ['غير موجود أو تغيّر', 'Not found or changed'],
    not_authenticated: ['سجّل الدخول أولاً', 'Please sign in first'],
    confirmation_required: ['اكتب DELETE للتأكيد', 'Type DELETE to confirm'],
    offline: ['لا يوجد إنترنت', 'No internet connection']
  };

  var CSS = '.asx-overlay{position:fixed;inset:0;z-index:9000;background:rgba(2,6,23,.72);display:flex;align-items:flex-end;justify-content:center}' +
    '.asx-overlay[hidden]{display:none}' +
    '.asx-sheet{width:100%;max-width:560px;max-height:92vh;display:flex;flex-direction:column;background:#0f1733;color:#e8ecff;border:1px solid #7c3aed;border-radius:18px 18px 0 0;box-shadow:0 -8px 30px rgba(124,58,237,.35);padding-bottom:env(safe-area-inset-bottom,0px)}' +
    '.asx-head{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #2a3766}' +
    '.asx-head strong{color:#f5c542;letter-spacing:.5px}' +
    '.asx-net{margin-inline-start:auto;font-size:12px;color:#94a3b8}' +
    '.asx-x{background:none;border:0;color:#e8ecff;font-size:24px;cursor:pointer;padding:0 6px}' +
    '.asx-content{overflow:auto;padding:12px 14px 18px;display:flex;flex-direction:column;gap:12px}' +
    '.asx-tabs{display:flex;gap:6px;flex-wrap:wrap}' +
    '.asx-tab{flex:1;min-width:0;padding:8px 6px;border-radius:10px;border:1px solid #2a3766;background:#131d40;color:#cbd5ff;font-size:13px;cursor:pointer}' +
    '.asx-tab.on{background:linear-gradient(135deg,#6d28d9,#4c1d95);border-color:#a78bfa;color:#fff}' +
    '.asx-card,.asx-row{background:#131d40;border:1px solid #2a3766;border-radius:12px;padding:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}' +
    '.asx-col{display:flex;flex-direction:column;gap:8px}' +
    '.asx-grow{flex:1;min-width:0}' +
    '.asx-muted{color:#94a3b8;font-size:12px;overflow-wrap:anywhere}' +
    '.asx-note{background:#2a1f05;border:1px solid #f5c542;color:#fde68a;border-radius:10px;padding:8px;font-size:13px}' +
    '.asx-avatar{width:44px;height:44px;border-radius:50%;background:#2e1065;border:2px solid #f5c542;display:flex;align-items:center;justify-content:center;color:#f5c542;font-weight:700;overflow:hidden;flex:none}' +
    '.asx-avatar img{width:100%;height:100%;object-fit:cover}' +
    '.asx-btn{padding:9px 12px;border-radius:10px;border:1px solid #6d28d9;background:#1e1b4b;color:#fff;cursor:pointer;font-size:14px}' +
    '.asx-btn.gold{background:#f5c542;color:#1e1b4b;border-color:#f5c542;font-weight:700}' +
    '.asx-btn.danger{border-color:#f87171;color:#fecaca}' +
    '.asx-btn:disabled{opacity:.5}' +
    '.asx-actions{display:flex;gap:6px;flex-wrap:wrap}' +
    '.asx-input{width:100%;box-sizing:border-box;padding:9px;border-radius:10px;border:1px solid #2a3766;background:#0b1229;color:#fff;font-size:15px}' +
    '.asx-inline{display:flex;gap:6px;align-items:center;flex-wrap:wrap}' +
    '.asx-check{display:flex;gap:8px;align-items:center;font-size:14px}' +
    '.asx-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;width:100%}' +
    '.asx-stats b{display:block;color:#f5c542;font-size:18px}';

  var ui = { root: null, tab: 'profile', me: null, stats: {}, friends: [], requests: [], blocked: [], notes: [], banner: '' };

  /* ---------- small helpers ---------- */
  function lang() { return (document.documentElement.lang || 'ar').slice(0, 2) === 'en' ? 1 : 0; }
  function t(k) { return (S[k] || [k, k])[lang()]; }
  function cfg() { return window.APEX_SOCIAL_CONFIG || {}; }
  function enabled() { return !!(cfg().url && cfg().anonKey); }
  function session() { try { return JSON.parse(localStorage.getItem(LS.session) || 'null'); } catch (e) { return null; } }
  function saveSession(s) { if (s) localStorage.setItem(LS.session, JSON.stringify(s)); else localStorage.removeItem(LS.session); }
  function netErr(e) { return !!(e && (e.offline || e instanceof TypeError)); }
  function errText(e) {
    if (netErr(e)) return ERR.offline[lang()];
    var m = e && e.message;
    if (m && ERR[m]) return ERR[m][lang()];
    // Unknown error: show the real reason so it can be fixed (e.g. SQL not installed, bad key).
    return t('generic') + (m ? ' [' + String(m).slice(0, 160) + ']' : '');
  }
  function uid() {
    var s = session(); if (!s || !s.access_token) return null;
    try { return JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch (e) { return null; }
  }
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'value') n.value = v;
      else if (k === 'on') Object.keys(v).forEach(function (ev) { n.addEventListener(ev, v[ev]); });
      else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : String(v));
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function btn(label, fn, cls) { return el('button', { class: 'asx-btn' + (cls ? ' ' + cls : ''), text: label, on: { click: fn } }); }
  function stat(label, val) { return el('div', null, [el('b', { text: String(val) }), el('span', { class: 'asx-muted', text: label })]); }
  function labeled(label, node) { return el('label', { class: 'asx-col' }, [el('span', { class: 'asx-muted', text: label }), node]); }
  function avatarEl(url, name) {
    var a = el('div', { class: 'asx-avatar' });
    if (url) a.appendChild(el('img', { src: url, alt: '' }));
    else a.textContent = (name || '?').trim().charAt(0).toUpperCase();
    return a;
  }
  function presence(p) {
    if (p.is_online) return t('onlineNow');
    if (p.last_seen_at) return t('lastSeen') + ': ' + new Date(p.last_seen_at).toLocaleString(lang() ? 'en-GB' : 'ar');
    return '';
  }
  function personRow(p, actions) {
    var pr = presence(p);
    return el('div', { class: 'asx-row' }, [
      avatarEl(p.avatar_url, p.display_name),
      el('div', { class: 'asx-grow' }, [
        el('strong', { text: p.display_name || '—' }),
        el('div', { class: 'asx-muted', dir: 'ltr', text: '@' + (p.username || '') + ' · ' + (p.apex_id || '') }),
        pr ? el('div', { class: 'asx-muted', text: pr }) : null
      ]),
      el('div', { class: 'asx-actions' }, actions)
    ]);
  }
  function copyText(s) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(s).then(function () { ui.banner = t('copied'); render(); }, function () {});
  }

  /* ---------- HTTP (Supabase Auth + PostgREST + Storage) ---------- */
  function http(path, o) {
    o = o || {};
    if (navigator.onLine === false) { var off = new Error('offline'); off.offline = true; return Promise.reject(off); }
    var headers = { apikey: cfg().anonKey };
    var tok = o.noAuth ? null : (session() || {}).access_token;
    if (tok) headers.Authorization = 'Bearer ' + tok;
    var body;
    if (o.raw !== undefined) { Object.assign(headers, o.headers || {}); body = o.raw; }
    else if (o.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(o.body); }
    return fetch(cfg().url + path, { method: o.method || 'GET', headers: headers, body: body }).then(function (r) {
      return r.text().then(function (txt) {
        var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
        if (!r.ok) {
          var err = new Error((j && (j.message || j.msg || j.error_description || j.error)) || ('http_' + r.status));
          err.status = r.status; throw err;
        }
        return j;
      });
    });
  }
  function store(j) {
    var s = {
      access_token: j.access_token,
      refresh_token: j.refresh_token,
      expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600)
    };
    saveSession(s);
    return s;
  }
  function fresh() {
    var s = session();
    if (!s) return Promise.resolve(null);
    if (s.expires_at * 1000 - Date.now() > 60000) return Promise.resolve(s);
    return http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', noAuth: true, body: { refresh_token: s.refresh_token } })
      .then(store)
      .catch(function (e) { if (e.status === 400 || e.status === 401) saveSession(null); throw e; });
  }
  function rpc(fn, body) {
    return fresh().then(function (s) {
      if (!s) throw new Error('not_authenticated');
      return http('/rest/v1/rpc/' + fn, { method: 'POST', body: body || {} });
    });
  }

  /* ---------- Google sign-in (OAuth 2.0 PKCE through Supabase) ---------- */
  function randHex(bytes) {
    var a = crypto.getRandomValues(new Uint8Array(bytes));
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function b64url(buf) {
    var a = new Uint8Array(buf), s = '';
    for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function signIn() {
    if (navigator.onLine === false) { var off = new Error('offline'); off.offline = true; return Promise.reject(off); }
    var v = randHex(48);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)).then(function (d) {
      localStorage.setItem(LS.verifier, v);
      var back = location.origin + location.pathname;
      location.href = cfg().url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back) +
        '&code_challenge=' + b64url(d) + '&code_challenge_method=s256';
    });
  }
  // Runs on load: if we just came back from Google with ?code=, exchange it for a session.
  function handleReturn() {
    var code = new URLSearchParams(location.search).get('code');
    var v = localStorage.getItem(LS.verifier);
    if (!code || !v || !enabled()) return Promise.resolve(false);
    localStorage.removeItem(LS.verifier);
    history.replaceState(null, '', location.pathname + location.hash);
    return http('/auth/v1/token?grant_type=pkce', { method: 'POST', noAuth: true, body: { auth_code: code, code_verifier: v } })
      .then(function (j) { store(j); return true; })
      .catch(function () { return false; });
  }
  function signOut() {
    var p = session() ? http('/auth/v1/logout', { method: 'POST' }).catch(function () {}) : Promise.resolve();
    return p.then(function () { saveSession(null); });
  }

  /* ---------- Offline queue: only safe friend actions are queued ---------- */
  function readQueue() { try { return JSON.parse(localStorage.getItem(LS.queue) || '[]'); } catch (e) { return []; } }
  function writeQueue(q) { localStorage.setItem(LS.queue, JSON.stringify(q.slice(-100))); }
  function flush() {
    var q = readQueue();
    if (!q.length || navigator.onLine === false || !session()) return Promise.resolve(0);
    var keep = [], done = 0;
    return q.reduce(function (p, item) {
      return p.then(function () {
        return rpc(item.fn, item.body).then(function () { done++; }, function (e) {
          if (netErr(e)) keep.push(item); // still offline: keep it
          // any other error (already friends, rate limit...): drop; the list shows the real state
        });
      });
    }, Promise.resolve()).then(function () { writeQueue(keep); return done; });
  }
  function act(fn, body) {
    if (QUEUED[fn] && navigator.onLine === false) {
      writeQueue(readQueue().concat([{ fn: fn, body: body }]));
      return Promise.resolve({ queued: true });
    }
    return rpc(fn, body).catch(function (e) {
      if (QUEUED[fn] && netErr(e)) { writeQueue(readQueue().concat([{ fn: fn, body: body }])); return { queued: true }; }
      throw e;
    });
  }

  /* ---------- Data loading + mutations ---------- */
  function loadAll() {
    return Promise.all([
      rpc('get_my_profile'), rpc('get_my_stats'), rpc('list_friends'),
      rpc('list_requests'), rpc('list_blocked'), rpc('list_notifications', { p_limit: 30 })
    ]).then(function (r) {
      ui.me = r[0]; ui.stats = r[1] || {}; ui.friends = r[2] || [];
      ui.requests = r[3] || []; ui.blocked = r[4] || []; ui.notes = r[5] || [];
    });
  }
  function saveProfile(patch) {
    var m = ui.me || {};
    var p = Object.assign({
      p_display_name: m.display_name, p_username: m.username, p_specialty: m.specialty,
      p_university: m.university, p_batch_year: m.batch_year, p_avatar_url: m.avatar_url,
      p_status_visible: m.status_visible, p_last_seen_visible: m.last_seen_visible
    }, patch);
    return rpc('update_profile', p).then(function (r) { ui.me = r; });
  }
  // Runs a promise, sets the banner, reloads the data and redraws.
  function run(promise, okKey) {
    return Promise.resolve(promise).then(function (r) {
      if (r && r.queued) ui.banner = t('queued');
      else if (okKey) ui.banner = t(okKey);
      return loadAll().catch(function () {});
    }).catch(function (e) {
      ui.banner = errText(e);
    }).then(render);
  }
  function resize(file, max) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (b) res(b); else rej(new Error('invalid_avatar')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('invalid_avatar')); };
      img.src = url;
    });
  }
  function avatarChange(file) {
    if (!/^image\//.test(file.type)) { ui.banner = ERR.invalid_avatar[lang()]; return render(); }
    var blob;
    return run(resize(file, 256).then(function (b) {
      if (b.size > 250 * 1024) throw new Error('avatar_too_large');
      blob = b;
      return fresh();
    }).then(function (s) {
      var id = uid();
      if (!s || !id) throw new Error('not_authenticated');
      // A new unique file name each time: only the INSERT policy is needed (no upsert), and old photos
      // do not collide. The folder is still the user's id, which the policy checks.
      var path = id + '/avatar-' + Date.now() + '.jpg';
      return http('/storage/v1/object/' + BUCKET + '/' + path, {
        method: 'POST', raw: blob, headers: { 'Content-Type': 'image/jpeg' }
      }).then(function () {
        return saveProfile({ p_avatar_url: cfg().url + '/storage/v1/object/public/' + BUCKET + '/' + path });
      });
    }), 'saved');
  }
  function deleteAccount(confirmText) {
    return rpc('delete_my_account', { p_confirm: confirmText }).then(function () {
      saveSession(null); ui.me = null; ui.friends = []; ui.requests = []; ui.blocked = []; ui.notes = [];
    });
  }

  /* ---------- Views ---------- */
  function tabsBar() {
    var pending = ui.requests.filter(function (r) { return r.direction === 'incoming'; }).length +
                  ui.notes.filter(function (n) { return !n.read_at; }).length;
    var defs = [
      ['profile', t('tabProfile')], ['friends', t('tabFriends')],
      ['requests', t('tabRequests') + (pending ? ' (' + pending + ')' : '')],
      ['search', t('tabSearch')], ['settings', t('tabSettings')]
    ];
    return el('div', { class: 'asx-tabs' }, defs.map(function (d) {
      return el('button', {
        class: 'asx-tab' + (ui.tab === d[0] ? ' on' : ''), text: d[1],
        on: { click: function () { ui.tab = d[0]; ui.banner = ''; render(); } }
      });
    }));
  }
  function signedOut() {
    return el('div', { class: 'asx-card asx-col' }, [
      el('p', { text: t('guest') }),
      btn(t('login'), function () { signIn().catch(function (e) { ui.banner = errText(e); render(); }); }, 'gold')
    ]);
  }
  function profileTab() {
    var m = ui.me || {}, st = ui.stats || {};
    var fName = el('input', { class: 'asx-input', value: m.display_name || '', maxlength: 40 });
    var fUser = el('input', { class: 'asx-input', dir: 'ltr', value: m.username || '', maxlength: 20 });
    var fSpec = el('input', { class: 'asx-input', value: m.specialty || '', maxlength: 60 });
    var fUni = el('input', { class: 'asx-input', value: m.university || '', maxlength: 80 });
    var fBatch = el('input', { class: 'asx-input', type: 'number', min: 1950, max: 2100, value: m.batch_year || '' });
    var file = el('input', { type: 'file', accept: 'image/*', hidden: true, on: { change: function (e) {
      var f = e.target.files && e.target.files[0]; if (f) avatarChange(f);
    } } });
    return el('div', { class: 'asx-col' }, [
      el('div', { class: 'asx-card' }, [
        avatarEl(m.avatar_url, m.display_name),
        btn(t('photo'), function () { file.click(); }), file
      ]),
      labeled(t('name'), fName),
      labeled(t('username'), fUser),
      labeled(t('apexId'), el('div', { class: 'asx-inline' }, [
        el('code', { dir: 'ltr', text: m.apex_id || '—' }),
        btn(t('copy'), function () { copyText(m.apex_id || ''); })
      ])),
      labeled(t('specialty'), fSpec),
      labeled(t('university'), fUni),
      labeled(t('batch'), fBatch),
      btn(t('save'), function () {
        run(saveProfile({
          p_display_name: fName.value, p_username: fUser.value, p_specialty: fSpec.value,
          p_university: fUni.value, p_batch_year: fBatch.value ? parseInt(fBatch.value, 10) : null
        }), 'saved');
      }, 'gold'),
      el('div', { class: 'asx-card' }, [el('div', { class: 'asx-stats' }, [
        stat(t('friends'), st.friends || 0), stat(t('points'), m.points || 0),
        stat(t('wins'), m.wins || 0), stat(t('level'), st.level || 1)
      ])]),
      el('p', { class: 'asx-muted', text: t('guestNote') })
    ]);
  }
  function friendsTab() {
    var m = ui.me || {};
    var head = el('div', { class: 'asx-inline' }, [
      btn(t('invite'), function () { copyText(t('inviteTxt') + (m.apex_id || '')); })
    ]);
    if (!ui.friends.length) return el('div', { class: 'asx-col' }, [head, el('p', { class: 'asx-muted', text: t('noFriends') })]);
    return el('div', { class: 'asx-col' }, [head].concat(ui.friends.map(function (p) {
      return personRow(p, [
        btn(t('remove'), function () {
          if (confirm(t('remove') + ' @' + (p.username || '') + '?')) run(act('remove_friend', { p_user: p.user_id }), 'saved');
        }),
        btn(t('block'), function () {
          if (confirm(t('block') + ' @' + (p.username || '') + '?')) run(act('block_user', { p_user: p.user_id }), 'saved');
        }, 'danger'),
        btn(t('report'), function () {
          var r = prompt(t('reason'));
          if (r && r.trim().length >= 5) run(rpc('report_user', { p_user: p.user_id, p_reason: r.trim() }), 'reported');
        })
      ]);
    })));
  }
  function requestsTab() {
    var wrap = el('div', { class: 'asx-col' });
    wrap.appendChild(el('strong', { text: t('notifs') }));
    if (!ui.notes.length) wrap.appendChild(el('p', { class: 'asx-muted', text: t('noNotifs') }));
    ui.notes.slice(0, 15).forEach(function (n) {
      var who = n.actor_name || n.actor_username || '';
      wrap.appendChild(el('div', { class: 'asx-row' }, [
        el('div', { class: 'asx-grow', text: who + ' ' + (n.kind === 'friend_request' ? t('nReq') : t('nAcc')) }),
        n.read_at ? null : el('span', { class: 'asx-muted', text: '•' })
      ]));
    });
    if (ui.notes.some(function (n) { return !n.read_at; })) {
      wrap.appendChild(btn(t('markRead'), function () { run(rpc('mark_notifications_read'), null); }));
    }
    var inc = ui.requests.filter(function (r) { return r.direction === 'incoming'; });
    var out = ui.requests.filter(function (r) { return r.direction === 'outgoing'; });
    wrap.appendChild(el('strong', { text: t('incoming') }));
    if (!inc.length) wrap.appendChild(el('p', { class: 'asx-muted', text: t('noReq') }));
    inc.forEach(function (r) {
      wrap.appendChild(personRow(r, [
        btn(t('accept'), function () { run(act('respond_request', { p_friendship: r.friendship_id, p_accept: true }), 'saved'); }, 'gold'),
        btn(t('reject'), function () { run(act('respond_request', { p_friendship: r.friendship_id, p_accept: false }), 'saved'); }, 'danger')
      ]));
    });
    wrap.appendChild(el('strong', { text: t('outgoing') }));
    if (!out.length) wrap.appendChild(el('p', { class: 'asx-muted', text: t('noReq') }));
    out.forEach(function (r) {
      wrap.appendChild(personRow(r, [
        btn(t('cancel'), function () { run(act('cancel_request', { p_friendship: r.friendship_id }), 'saved'); })
      ]));
    });
    return wrap;
  }
  function searchTab() {
    var input = el('input', { class: 'asx-input', placeholder: t('searchPh'), maxlength: 40 });
    var list = el('div', { class: 'asx-col' });
    function go() {
      var v = input.value.trim();
      if (v.length < 3) { ui.banner = ERR.query_too_short[lang()]; return render(); }
      list.textContent = '';
      rpc('search_users', { p_query: v }).then(function (rows) {
        if (!rows.length) list.appendChild(el('p', { class: 'asx-muted', text: t('noResults') }));
        rows.forEach(function (p) {
          list.appendChild(personRow(p, [btn(t('add'), function () { run(act('send_friend_request', { p_user: p.user_id }), 'sent'); }, 'gold')]));
        });
      }).catch(function (e) { ui.banner = errText(e); render(); });
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    return el('div', { class: 'asx-col' }, [
      el('div', { class: 'asx-inline' }, [input, btn(t('search'), go)]),
      el('p', { class: 'asx-muted', dir: 'ltr', text: 'APEX ID: ' + ((ui.me && ui.me.apex_id) || '—') }),
      list
    ]);
  }
  function settingsTab() {
    var m = ui.me || {};
    var chkOn = el('input', { type: 'checkbox', checked: !!m.status_visible });
    var chkSeen = el('input', { type: 'checkbox', checked: !!m.last_seen_visible });
    var savePriv = function () { run(saveProfile({ p_status_visible: chkOn.checked, p_last_seen_visible: chkSeen.checked }), 'saved'); };
    chkOn.addEventListener('change', savePriv);
    chkSeen.addEventListener('change', savePriv);
    var delInput = el('input', { class: 'asx-input', dir: 'ltr', placeholder: 'DELETE' });
    var blockedList = ui.blocked.length
      ? ui.blocked.map(function (b) {
          return personRow(b, [btn(t('unblock'), function () { run(rpc('unblock_user', { p_user: b.user_id }), 'saved'); })]);
        })
      : [el('p', { class: 'asx-muted', text: t('noBlocked') })];
    return el('div', { class: 'asx-col' }, [
      el('strong', { text: t('privacy') }),
      el('label', { class: 'asx-check' }, [chkOn, t('showOnline')]),
      el('label', { class: 'asx-check' }, [chkSeen, t('showSeen')]),
      el('strong', { text: t('blockedTitle') }),
      el('div', { class: 'asx-col' }, blockedList),
      el('strong', { text: t('delTitle') }),
      el('p', { class: 'asx-muted', text: t('delWarn') }),
      delInput,
      btn(t('delBtn'), function () {
        deleteAccount(delInput.value.trim()).then(function () { ui.banner = t('done'); render(); }, function (e) { ui.banner = errText(e); render(); });
      }, 'danger'),
      btn(t('logout'), function () { signOut().then(function () { ui.me = null; ui.banner = ''; render(); }); })
    ]);
  }
  function tabBody() {
    switch (ui.tab) {
      case 'friends': return friendsTab();
      case 'requests': return requestsTab();
      case 'search': return searchTab();
      case 'settings': return settingsTab();
      default: return profileTab();
    }
  }

  /* ---------- Panel shell ---------- */
  function render() {
    if (!ui.root) return;
    var c = ui.root.querySelector('.asx-content');
    var net = ui.root.querySelector('.asx-net');
    net.textContent = navigator.onLine === false ? t('offBadge') : t('online');
    c.textContent = '';
    if (ui.banner) c.appendChild(el('div', { class: 'asx-note', text: ui.banner }));
    if (!enabled()) c.appendChild(el('p', { class: 'asx-note', text: t('disabled') }));
    else if (!session()) c.appendChild(signedOut());
    else if (!ui.me && ui.banner === t('loading')) c.appendChild(el('p', { class: 'asx-muted', text: t('loading') }));
    else if (!ui.me) c.appendChild(btn(t('retry'), function () { openPanel(); }, 'gold'));
    else { c.appendChild(tabsBar()); c.appendChild(tabBody()); }
  }
  function build() {
    var css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);
    ui.root = el('div', { class: 'asx-overlay', hidden: true, on: { click: function (e) { if (e.target === ui.root) closePanel(); } } }, [
      el('div', { class: 'asx-sheet' }, [
        el('div', { class: 'asx-head' }, [
          el('strong', { text: t('title') }),
          el('span', { class: 'asx-net' }),
          el('button', { class: 'asx-x', text: '×', title: t('close'), on: { click: closePanel } })
        ]),
        el('div', { class: 'asx-content' })
      ])
    ]);
    document.body.appendChild(ui.root);
  }
  function openPanel() {
    if (!ui.root) build();
    ui.root.querySelector('.asx-sheet').setAttribute('dir', lang() ? 'ltr' : 'rtl');
    ui.root.hidden = false;
    ui.banner = '';
    if (!enabled() || !session()) { ui.me = null; render(); return; }
    ui.banner = t('loading');
    render();
    flush().then(loadAll).catch(function (e) { ui.banner = errText(e); }).then(function () {
      if (ui.banner === t('loading')) ui.banner = '';
      render();
    });
  }
  function closePanel() { if (ui.root) ui.root.hidden = true; }

  window.addEventListener('online', function () {
    flush().then(function (n) {
      if (ui.root && !ui.root.hidden && session()) return loadAll().then(function () { if (n) ui.banner = t('saved'); }).catch(function () {}).then(render);
      render();
    });
  });
  window.addEventListener('offline', function () { render(); });

  handleReturn();

  window.ApexSocial = { openPanel: openPanel, closePanel: closePanel, signIn: signIn, signOut: signOut };
})();
