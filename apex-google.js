/* APEX 27 v5.338 — Google account center (Fariss: كل شيء مفيد لحساب قوقل).
   Drive appData backup/restore + visible Drive copy, Calendar study events,
   Tasks, Gmail self-report, profile. Client ID is the user's own, stored
   locally only; access token lives in sessionStorage only and is never
   backed up. Secrets/keys/tokens are excluded from every backup.
   Meeting fixes (2026-12-23): backup scope is labeled honestly in the UI
   and in the bundle (localStorage settings/progress only — library files,
   cards and media in IndexedDB are NOT copied yet); a local pre-restore
   snapshot is saved before any restore overwrites settings; no
   MutationObserver on the whole DOM (mount on navigation events only);
   the daily backup is NOT background — it runs only while signed in
   inside the app. */
(function () {
  'use strict';
  var SCOPES = ['openid', 'email', 'profile',
    'https://www.googleapis.com/auth/drive.appdata',
    'https://www.googleapis.com/auth/drive.file',
    'https://www.googleapis.com/auth/calendar.events',
    'https://www.googleapis.com/auth/tasks',
    'https://www.googleapis.com/auth/gmail.send'].join(' ');
  var SECRET_RE = /(token|secret|password|passwd|api[-_]?key|gemini|session|verifier|credential|private[-_]?sheet|auth|client[-_]?id)/i;
  var SNAPSHOT_KEY = 'apex_google_prerestore_snapshot';
  var BACKUP_SCOPE = 'localStorage settings/progress only; library files, flashcards and media stored in IndexedDB are NOT included';
  var PRIVATE_PREFIX_RE = /^apex[-_](muse|social)[-_]/i;
  var SECRET_VALUE_RE = /"(token|secret|password|api[-_]?key|pending_muse_token|apex_token|muse_token)"\s*:/i;
  function isSecretKey(k) { return SECRET_RE.test(String(k || '')) || PRIVATE_PREFIX_RE.test(String(k || '')); }
  function hasSecretValue(v) { return typeof v === 'string' && SECRET_VALUE_RE.test(v); }
  function collectBackup(store) {
    var out = {};
    for (var i = 0; i < store.length; i++) {
      var k = store.key(i);
      if (!k || !/^apex/i.test(k) || k === SNAPSHOT_KEY || isSecretKey(k)) continue;
      var v = store.getItem(k);
      if (v != null && v.length < 2000000 && !hasSecretValue(v)) out[k] = v;
    }
    return { kind: 'apex27-google-backup', v: 1, at: new Date().toISOString(), scope: BACKUP_SCOPE, data: out };
  }
  function applyBackup(bundle, store) {
    if (!bundle || bundle.kind !== 'apex27-google-backup' || !bundle.data) throw new Error('invalid backup');
    var n = 0;
    Object.keys(bundle.data).forEach(function (k) {
      var v = bundle.data[k];
      if (/^apex/i.test(k) && k !== SNAPSHOT_KEY && !isSecretKey(k) && typeof v === 'string' && v.length < 2000000 && !hasSecretValue(v)) { store.setItem(k, v); n++; }
    });
    return n;
  }
  function savePreRestoreSnapshot(store) {
    var snap = collectBackup(store);
    store.setItem(SNAPSHOT_KEY, JSON.stringify(snap));
    return snap;
  }
  function restorePreRestoreSnapshot(store) {
    var raw = store.getItem(SNAPSHOT_KEY);
    if (!raw) throw new Error('لا لقطة قبلية محفوظة');
    return applyBackup(JSON.parse(raw), store);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SCOPES: SCOPES, BACKUP_SCOPE: BACKUP_SCOPE, SNAPSHOT_KEY: SNAPSHOT_KEY, isSecretKey: isSecretKey, hasSecretValue: hasSecretValue, collectBackup: collectBackup, applyBackup: applyBackup, savePreRestoreSnapshot: savePreRestoreSnapshot, restorePreRestoreSnapshot: restorePreRestoreSnapshot };
    return;
  }
  if (window.ApexGoogle) return;

  var CID = 'apex_google_client_id', TOK = 'apex_google_token', AUTO = 'apex_google_autobackup', LAST = 'apex_google_last_backup';
  var token = sessionStorage.getItem(TOK) || '', profile = null, gisReady = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(label, fn, primary) { var b = el('button', 'btn ' + (primary ? '' : 'ghost ') + 'small', label); b.type = 'button'; b.onclick = function () { Promise.resolve().then(fn).catch(function (e) { status('✖ ' + (e.message || e)); }); }; return b; }
  var statusEl = null;
  function status(m) { if (statusEl) statusEl.textContent = m; }

  function loadGis() {
    if (gisReady) return gisReady;
    gisReady = new Promise(function (res, rej) {
      if (window.google && google.accounts) return res();
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = res; s.onerror = function () { rej(new Error('تعذّر تحميل Google Identity — تحقق من الإنترنت')); };
      document.head.appendChild(s);
    });
    return gisReady;
  }
  function signIn() {
    var cid = (localStorage.getItem(CID) || '').trim();
    if (!cid) throw new Error('الصق Client ID أولًا (الخطوات بالأسفل)');
    return loadGis().then(function () {
      return new Promise(function (res, rej) {
        var tc = google.accounts.oauth2.initTokenClient({
          client_id: cid, scope: SCOPES,
          callback: function (r) {
            if (r.error) return rej(new Error(r.error_description || r.error));
            token = r.access_token; sessionStorage.setItem(TOK, token); res(r);
          },
          error_callback: function (e) { rej(new Error((e && e.message) || 'أُلغي تسجيل الدخول')); }
        });
        tc.requestAccessToken({ prompt: token ? '' : 'consent' });
      });
    }).then(fetchProfile);
  }
  function api(url, opt) {
    opt = opt || {}; opt.headers = Object.assign({ Authorization: 'Bearer ' + token }, opt.headers || {});
    return fetch(url, opt).then(function (r) {
      if (r.status === 401) { token = ''; sessionStorage.removeItem(TOK); throw new Error('انتهت الجلسة — سجّل الدخول من جديد'); }
      if (!r.ok) return r.text().then(function (t) { throw new Error('Google ' + r.status + ': ' + t.slice(0, 160)); });
      return r.status === 204 ? null : r.json().catch(function () { return null; });
    });
  }
  function fetchProfile() {
    return api('https://openidconnect.googleapis.com/v1/userinfo').then(function (p) {
      profile = p; render();
      status('✅ مسجّل: ' + (p.email || p.name || ''));
      maybeAutoBackup();
      return p;
    });
  }
  function driveUpload(name, json, appData) {
    var boundary = 'apex' + Date.now();
    var meta = { name: name, mimeType: 'application/json' };
    if (appData) meta.parents = ['appDataFolder'];
    var body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) +
      '\r\n--' + boundary + '\r\nContent-Type: application/json\r\n\r\n' + json + '\r\n--' + boundary + '--';
    return api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary }, body: body
    });
  }
  function backupNow(appData) {
    var b = collectBackup(localStorage);
    var name = 'apex27-backup-' + b.at.slice(0, 10) + '.json';
    return driveUpload(name, JSON.stringify(b), appData).then(function () {
      localStorage.setItem(LAST, b.at);
      status('✅ نسخة إعدادات/تقدم في Drive (' + Object.keys(b.data).length + ' مفتاح، بلا أسرار؛ ملفات المكتبة والبطاقات والوسائط لا تُنسخ بعد)');
      render();
    });
  }
  function maybeAutoBackup() {
    if (!token || localStorage.getItem(AUTO) !== '1') return;
    var last = localStorage.getItem(LAST) || '';
    if (last.slice(0, 10) === new Date().toISOString().slice(0, 10)) return;
    backupNow(true).catch(function () {});
  }
  function listBackups() {
    return api("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=name contains 'apex27-backup'&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc")
      .then(function (r) { return (r && r.files) || []; });
  }
  function restore(id) {
    return fetch('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media', { headers: { Authorization: 'Bearer ' + token } })
      .then(function (r) { if (!r.ok) throw new Error('Drive ' + r.status); return r.json(); })
      .then(function (b) {
        if (!confirm('استعادة النسخة؟ تُكتب فوق إعدادات APEX الحالية (المفاتيح السرية لا تُمس، وملفات المكتبة لا تتأثر). تُحفظ لقطة محلية من إعداداتك الحالية أولًا ويمكن الرجوع لها من نفس البطاقة.')) return;
        savePreRestoreSnapshot(localStorage);
        var n = applyBackup(b, localStorage);
        status('✅ استُعيد ' + n + ' مفتاح (وحُفظت لقطة قبلية للرجوع) — أعد فتح التطبيق');
        render();
      });
  }
  function addEvent(title, when, mins) {
    var start = new Date(when), end = new Date(start.getTime() + (mins || 60) * 60000);
    return api('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary: title, description: 'APEX 27', start: { dateTime: start.toISOString() }, end: { dateTime: end.toISOString() }, reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 15 }] } })
    }).then(function () { status('✅ أُضيف لتقويم قوقل: ' + title); });
  }
  function listEvents() {
    var now = new Date().toISOString();
    return api('https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=' + encodeURIComponent(now) + '&maxResults=10&singleEvents=true&orderBy=startTime')
      .then(function (r) { return (r && r.items) || []; });
  }
  function taskList() {
    return api('https://tasks.googleapis.com/tasks/v1/users/@me/lists').then(function (r) {
      var id = r && r.items && r.items[0] && r.items[0].id;
      if (!id) throw new Error('لا قائمة مهام');
      return id;
    });
  }
  function addTask(title) {
    return taskList().then(function (id) {
      return api('https://tasks.googleapis.com/tasks/v1/lists/' + id + '/tasks', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: title })
      });
    }).then(function () { status('✅ أُضيفت لمهام قوقل: ' + title); });
  }
  function listTasks() {
    return taskList().then(function (id) {
      return api('https://tasks.googleapis.com/tasks/v1/lists/' + id + '/tasks?showCompleted=false&maxResults=20');
    }).then(function (r) { return (r && r.items) || []; });
  }
  function sendReport() {
    if (!profile || !profile.email) throw new Error('سجّل الدخول أولًا');
    var b = collectBackup(localStorage);
    var text = 'APEX 27 — تقرير\nالتاريخ: ' + b.at + '\nمفاتيح الإعدادات المحفوظة: ' + Object.keys(b.data).length +
      '\nآخر نسخة Drive: ' + (localStorage.getItem(LAST) || 'لا يوجد') +
      '\nحدود النسخ: إعدادات/تقدم localStorage فقط؛ ملفات المكتبة والبطاقات والوسائط لا تُنسخ بعد.\n';
    var raw = btoa(unescape(encodeURIComponent('To: ' + profile.email + '\r\nSubject: =?UTF-8?B?' +
      btoa(unescape(encodeURIComponent('APEX 27 تقرير'))) + '?=\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n' + text)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return api('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ raw: raw })
    }).then(function () { status('✅ أُرسل التقرير لبريدك ' + profile.email); });
  }
  function disconnect() {
    var done = function () { token = ''; profile = null; sessionStorage.removeItem(TOK); render(); status('تم قطع الربط'); };
    if (token && window.google && google.accounts) google.accounts.oauth2.revoke(token, done); else done();
  }

  var host = null;
  function render() {
    if (!host) return;
    host.innerHTML = '';
    var card = el('div', 'card mb'); card.id = 'apex-google-card';
    var head = el('div', 'pf-top');
    var grow = el('div', 'grow');
    grow.append(el('b', null, 'حساب قوقل — كل الخدمات'), el('div', 'small muted',
      profile ? (profile.name || '') + ' · ' + (profile.email || '') :
      'درايف (نسخ إعدادات/تقدم) · تقويم · مهام · بريد · ملفك الشخصي. المفاتيح السرية لا تُرفع أبدًا.'));
    head.append(grow);
    if (profile && profile.picture) { var img = el('img'); img.src = profile.picture; img.alt = ''; img.style.cssText = 'width:40px;height:40px;border-radius:50%'; head.append(img); }
    card.append(head);
    statusEl = el('div', 'small muted mt-s'); card.append(statusEl);
    card.append(el('div', 'small mt-s',
      '⚠️ حدود النسخ: يشمل إعدادات APEX وتقدمك المحفوظة في localStorage فقط. ملفات المكتبة والبطاقات والوسائط (IndexedDB) لا تُنسخ بعد — لا تعتمد عليه وحده لحفظ مكتبتك.'));
    if (localStorage.getItem(SNAPSHOT_KEY)) {
      var snapRow = el('div', 'row wrap mt');
      snapRow.append(btn('الرجوع للقطة ما قبل الاستعادة', function () {
        if (!confirm('الرجوع لإعداداتك قبل آخر استعادة؟')) return;
        var n = restorePreRestoreSnapshot(localStorage);
        status('✅ رُجع بـ' + n + ' مفتاح من اللقطة القبلية — أعد فتح التطبيق');
      }));
      card.append(snapRow);
    }

    var cidIn = el('input'); cidIn.placeholder = 'Google OAuth Client ID (يبقى على جهازك)';
    cidIn.value = localStorage.getItem(CID) || ''; cidIn.dir = 'ltr'; cidIn.style.width = '100%';
    cidIn.onchange = function () { localStorage.setItem(CID, cidIn.value.trim()); status('حُفظ Client ID محليًا'); };
    var row1 = el('div', 'row wrap mt'); row1.append(cidIn); card.append(row1);

    var row2 = el('div', 'row wrap mt');
    row2.append(btn(token ? 'تجديد تسجيل الدخول' : 'تسجيل الدخول بحساب قوقل', signIn, true));
    if (token) row2.append(btn('قطع الربط', disconnect));
    card.append(row2);

    if (token) {
      var auto = el('label', 'row gap-s mt-s');
      var cb = el('input'); cb.type = 'checkbox'; cb.checked = localStorage.getItem(AUTO) === '1';
      cb.onchange = function () { localStorage.setItem(AUTO, cb.checked ? '1' : '0'); };
      auto.append(cb, el('span', null, 'نسخ يومي عند تسجيل الدخول داخل التطبيق (ليس نسخًا في الخلفية)')); card.append(auto);

      var r3 = el('div', 'row wrap mt');
      r3.append(btn('نسخ احتياطي لدرايف الآن', function () { return backupNow(true); }, true),
        btn('نسخة ظاهرة في درايف', function () { return backupNow(false); }),
        btn('استعادة من درايف', function () {
          return listBackups().then(function (files) {
            if (!files.length) return status('لا نسخ في درايف بعد');
            var list = el('div', 'mt-s');
            files.forEach(function (f) {
              var rr = el('div', 'row wrap mt-s');
              rr.append(el('span', 'small grow', f.name + ' · ' + (f.modifiedTime || '').slice(0, 16).replace('T', ' ')),
                btn('استعادة', function () { return restore(f.id); }));
              list.append(rr);
            });
            card.append(list);
          });
        }),
        btn('إرسال تقرير لبريدي', sendReport));
      card.append(r3);

      var titleIn = el('input'); titleIn.placeholder = 'عنوان جلسة/مهمة (مثال: مراجعة Musculoskeletal)';
      var whenIn = el('input'); whenIn.type = 'datetime-local';
      var minsIn = el('input'); minsIn.type = 'number'; minsIn.value = '60'; minsIn.min = '5'; minsIn.style.width = '80px';
      var r4 = el('div', 'row wrap mt'); r4.append(titleIn, whenIn, minsIn); card.append(r4);
      var r5 = el('div', 'row wrap mt');
      r5.append(btn('إضافة للتقويم', function () {
        if (!titleIn.value.trim() || !whenIn.value) throw new Error('اكتب العنوان والوقت');
        return addEvent(titleIn.value.trim(), whenIn.value, Number(minsIn.value) || 60);
      }), btn('إضافة للمهام', function () {
        if (!titleIn.value.trim()) throw new Error('اكتب العنوان');
        return addTask(titleIn.value.trim());
      }), btn('مواعيدي ومهامي', function () {
        return Promise.all([listEvents(), listTasks()]).then(function (x) {
          var box = el('div', 'mt-s small');
          box.append(el('b', null, 'التقويم:'));
          x[0].forEach(function (e) { box.append(el('div', null, '• ' + (e.summary || '') + ' — ' + ((e.start && (e.start.dateTime || e.start.date)) || '').slice(0, 16).replace('T', ' '))); });
          box.append(el('b', null, 'المهام:'));
          x[1].forEach(function (t) { box.append(el('div', null, '• ' + (t.title || ''))); });
          card.append(box);
        });
      }));
      card.append(r5);
    }
    card.append(el('div', 'small muted mt-s',
      'الإعداد مرة واحدة: Google Cloud Console ← مشروع ← تفعيل Drive/Calendar/Tasks/Gmail API ← OAuth Client ID نوع Web ← Authorized origin: ' +
      location.origin + ' ← الصق Client ID فوق. بدون إعداد يعمل التطبيق كاملًا كالعادة.'));
    host.append(card);
  }
  function mount() {
    if (document.getElementById('apex-google-card')) return;
    var cards = document.querySelectorAll('.card');
    for (var i = 0; i < cards.length; i++) {
      if (/الربط بحساب Google|Link your Google account/.test(cards[i].textContent || '')) {
        host = el('div'); cards[i].after(host); render();
        if (token && !profile) fetchProfile().catch(function () { render(); });
        return;
      }
    }
  }
  window.ApexGoogle = { signIn: signIn, backupNow: backupNow, restore: restore, addEvent: addEvent, addTask: addTask, sendReport: sendReport, disconnect: disconnect };
  window.apexGoogleOpen = mount;
  // No MutationObserver on the whole DOM (freeze lesson): mount on
  // navigation events with a couple of delayed retries after each.
  var mountTimers = [];
  function scheduleMount() {
    if (document.getElementById('apex-google-card')) return;
    mountTimers.forEach(clearTimeout); mountTimers = [];
    [0, 350, 1000].forEach(function (ms) { mountTimers.push(setTimeout(mount, ms)); });
  }
  document.addEventListener('DOMContentLoaded', scheduleMount);
  document.addEventListener('click', scheduleMount, true);
  window.addEventListener('hashchange', scheduleMount);
  scheduleMount();
})();
