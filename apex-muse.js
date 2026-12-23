/* apex-muse.js — APEX ↔ user's own Muse relay client (prep, unpublished).
 * Adapted from apex-muse-relay/client/apex-muse.js and expanded to a full
 * in-app chat. The assistant is the user's REAL Muse only: this file has
 * no AI provider, no Gemini, no substitute, and no button that leaves APEX.
 * The relay is a mailbox: APEX queues a message, the user's own Muse
 * claims/replies via its connector or scheduled task, the reply renders
 * here. Reply speed depends on that Muse's polling cadence, so pending
 * messages honestly show «بانتظار Muse» plus last-seen.
 * Rebase note (final base v5.314): this file is self-contained; integration
 * is one <script defer> line in index.html. It hides the old mailbox FAB
 * (#zb-boot-fab/.zb-fab) so exactly one dynamic Muse pill shows, while the
 * old Zolai panel stays reachable from inside this chat («أدوات») — no
 * feature is deleted. Phase6's deleted floating «الميزات» button is NOT
 * brought back; features100 (67/69/70 excluded) is untouched.
 */
(function () {
  'use strict';
  var CFG_KEY = 'apex-muse-config', OUT_KEY = 'apex-muse-outbox',
      MSG_KEY = 'apex-muse-msgs', SEEN_KEY = 'apex-muse-seen';
  /* Fariss seed: his Muse is «زولاي». Setup name / Muse heartbeat override
     it for any other user; the pill label is always dynamic. */
  var DEFAULT_NAME = 'زولاي';
  var MAX_FILE = 4 * 1024 * 1024, MAX_TEXT = 20000;
  /* v5.319 fast check: starts the moment the chat button is pressed.
     1.5s while a reply is awaited, 4s idle-open, light+ETag payloads
     (304 = almost no data), stops on close/hidden, error backoff. */
  var POLL_FAST_MS = 1500, POLL_IDLE_MS = 4000, POLL_BACKOFF_MS = 15000;

  /* ---------- pure helpers (unit-tested in Node) ---------- */
  function cleanName(n) {
    return String(n || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 24) || DEFAULT_NAME;
  }
  function museButtonLabel(name, online) {
    return cleanName(name) + (online === false ? ' • أوفلاين' : '');
  }
  function normalizeBase(url) {
    var u = String(url || '').trim().replace(/\/+$/, '');
    if (!/^https:\/\/[^\s]+$/i.test(u) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(u)) return null;
    return u;
  }
  function stateLabel(state, name) {
    if (state === 'queued_offline') return 'في الانتظار على جهازك — تُرسل عند عودة النت';
    if (state === 'pending' || state === 'claimed') return 'بانتظار ' + cleanName(name);
    if (state === 'answered') return 'ردّ ' + cleanName(name);
    return state || '';
  }
  function lastSeenLabel(museOnline, lastMuseTs, now) {
    now = now || Date.now();
    if (museOnline) return 'متصل الآن';
    if (lastMuseTs) {
      var mins = Math.max(1, Math.round((now - lastMuseTs) / 60000));
      if (mins < 60) return 'آخر ظهور قبل ' + mins + ' دقيقة';
      var hrs = Math.round(mins / 60);
      if (hrs < 24) return 'آخر ظهور قبل ' + hrs + ' ساعة';
      return 'آخر ظهور قبل ' + Math.round(hrs / 24) + ' يوم';
    }
    return 'آخر ظهور غير متاح من الخادم بعد';
  }
  /* Server rows come in two shapes: relay-core (reply:{text,ts}) and the
     Cloudflare worker (reply_text/reply_b64). Normalize both. Local queued
     rows (not yet on server) survive the merge, keyed by client_id. */
  function normalizeMsg(m) {
    var reply = null;
    if (m.reply && (m.reply.text || m.reply.attachment || m.reply.b64)) reply = { text: m.reply.text || '', ts: m.reply.ts || null, b64: m.reply.b64 || null, has_b64: !!(m.reply.b64 || m.reply.has_b64), att_name: m.reply.att_name || (m.reply.attachment && m.reply.attachment.name) || null, att_mime: m.reply.att_mime || (m.reply.attachment && m.reply.attachment.mime) || null };
    else if (m.reply_text || m.reply_b64 || m.reply_has_b64) reply = { text: m.reply_text || '', ts: null, b64: m.reply_b64 || null, has_b64: !!(m.reply_b64 || m.reply_has_b64), att_name: m.reply_att_name || null, att_mime: m.reply_att_mime || null };
    return {
      id: m.id || null, client_id: m.client_id, text: m.text || '',
      attachment_name: m.attachment_name || (m.attachment && m.attachment.name) || null,
      state: m.state || 'pending', reply: reply, ts: m.ts || null,
      edited: !!m.edited, pinned: !!m.pinned, quote: m.quote || null,
      reply_edited: !!m.reply_edited, reply_pinned: !!m.reply_pinned
    };
  }
  function mergeMessages(local, server) {
    var byClient = {}, out = [], cached = {};
    (local || []).forEach(function (m) { cached[m.client_id] = normalizeMsg(m); });
    (server || []).map(normalizeMsg).forEach(function (m) {
      var old = cached[m.client_id];
      if (m.reply && !m.reply.b64 && old && old.reply && old.reply.b64) m.reply.b64 = old.reply.b64;
      if (old) { m.edited = old.edited; m.pinned = old.pinned; m.quote = old.quote;
        m.reply_edited = old.reply_edited; m.reply_pinned = old.reply_pinned;
        if (old.edited) m.text = old.text; }
      byClient[m.client_id] = m; out.push(m);
    });
    (local || []).forEach(function (m) { if (!byClient[m.client_id] && m.state === 'queued_offline') out.push(normalizeMsg(m)); });
    return out.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
  }

  function pollDelay(list, failures) {
    if (failures > 0) return Math.min(POLL_BACKOFF_MS, 3000 * Math.pow(2, Math.min(failures - 1, 3)));
    var waiting = (list || []).some(function (m) { return m.state === 'pending' || m.state === 'claimed' || m.state === 'queued_offline'; });
    return waiting ? POLL_FAST_MS : POLL_IDLE_MS;
  }
  /* v5.321: sniff attachment mime from base64 magic so images render
     INSIDE the bubble (WhatsApp-style), never as a blank white box. */
  function sniffMime(b64, declared) {
    if (declared && /^image\/(png|jpe?g|webp|gif)$/.test(declared)) return declared;
    var h = String(b64 || '').slice(0, 16);
    if (h.indexOf('iVBORw0KGgo') === 0) return 'image/png';
    if (h.indexOf('/9j/') === 0) return 'image/jpeg';
    if (h.indexOf('UklGR') === 0) return 'image/webp';
    if (h.indexOf('R0lGOD') === 0) return 'image/gif';
    return declared || null;
  }
  var api = { sniffMime: sniffMime, cleanName: cleanName, museButtonLabel: museButtonLabel, normalizeBase: normalizeBase,
              stateLabel: stateLabel, lastSeenLabel: lastSeenLabel, mergeMessages: mergeMessages, pollDelay: pollDelay,
              normalizeMsg: normalizeMsg, DEFAULT_NAME: DEFAULT_NAME };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  if (typeof window === 'undefined' || !window.document) return;
  window.ApexMuseRelay = api;

  /* ---------- storage ---------- */
  function load(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* quota: chat still works in-memory */ } }
  var cfg = load(CFG_KEY, null);            // {base, token, name} — apex token only, on-device
  var outbox = load(OUT_KEY, []);           // queued offline messages
  var msgs = load(MSG_KEY, []);             // local cache for instant/offline render
  var museOnline = null, lastMuseTs = null, pollTimer = null, pendingFile = null, quoteCtx = null, selectMode = false, selected = {},
      inboxEtag = null, pollFailures = 0, refreshing = false;

  function name() { return cleanName(cfg && cfg.name); }
  function configured() { return !!(cfg && cfg.base && cfg.token); }

  /* ---------- relay calls (mailbox only; no AI endpoint exists here) ---------- */
  function call(path, opts) {
    opts = opts || {};
    return fetch(cfg.base + path, {
      method: opts.method || 'GET',
      headers: Object.assign({ 'content-type': 'application/json' },
        cfg.token ? { authorization: 'Bearer ' + cfg.token } : {}, opts.headers || {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      if (r.status === 304) return { notModified: true };
      var etag = r.headers && r.headers.get ? r.headers.get('etag') : null;
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok && r.status !== 409) { var e = new Error(j.error || ('http_' + r.status)); e.status = r.status; throw e; }
        if (etag) j.__etag = etag;
        return j;
      });
    });
  }
  function postMessage(m) { return call('/v1/apex/messages', { method: 'POST', body: m }); }
  function flushOutbox() {
    if (!configured() || !navigator.onLine || !outbox.length) return Promise.resolve();
    var q = outbox.slice(); outbox = [];
    return q.reduce(function (p, m) {
      return p.then(function () { return postMessage(m).catch(function () { outbox.push(m); }); });
    }, Promise.resolve()).then(function () { save(OUT_KEY, outbox); render(); });
  }
  function refreshInbox(full) {
    if (!configured() || refreshing) return Promise.resolve();
    refreshing = true;
    var path = '/v1/apex/messages' + (full ? '' : '?light=1');
    var headers = (!full && inboxEtag) ? { 'if-none-match': inboxEtag } : {};
    return call(path, { headers: headers }).then(function (j) {
      pollFailures = 0;
      if (j.notModified) return;
      if (j.__etag) inboxEtag = j.__etag;
      if (j.muse_name && cfg.name !== j.muse_name) { cfg.name = cleanName(j.muse_name); save(CFG_KEY, cfg); }
      museOnline = !!j.muse_online;
      if (j.last_muse) lastMuseTs = j.last_muse;
      msgs = mergeMessages(msgs, j.messages || []);
      save(MSG_KEY, msgs); render();
      var missingAttachment = msgs.some(function (m) { return m.reply && m.reply.has_b64 && !m.reply.b64; });
      if (!full && missingAttachment) { refreshing = false; return refreshInbox(true); }
    }).catch(function () {
      pollFailures++;
      renderStatus('تعذّر الاتصال بالوسيط — رسائلك محفوظة على جهازك');
    }).then(function () { refreshing = false; schedulePoll(); });
  }
  function schedulePoll() {
    clearTimeout(pollTimer); pollTimer = null;
    if (!panel.classList.contains('open') || document.hidden || !configured()) return;
    pollTimer = setTimeout(function () { refreshInbox(); }, pollDelay(msgs, pollFailures));
  }

  /* ---------- UI ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var css = [
    '#zb-boot-fab,.zb-fab{display:none!important}', // one dynamic Muse pill only; panel stays via «أدوات»
    '#amr-fab{position:fixed;inset-inline-end:14px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:9998;background:linear-gradient(145deg,#7C5CE0,#5838B5);color:#fff;border:2px solid rgba(255,255,255,.35);border-radius:999px;min-width:82px;min-height:54px;padding:0 18px;font-weight:900;font-size:16px;box-shadow:0 8px 24px rgba(40,20,90,.35);font-family:inherit;cursor:pointer}',
    '#amr-fab .amr-badge{position:absolute;top:-6px;inset-inline-end:-6px;background:#DC2626;color:#fff;border-radius:999px;min-width:22px;height:22px;display:grid;place-items:center;font-size:12px;padding:0 6px}',
    '#amr-panel{position:fixed;inset:0;z-index:10000;background:#0B0918;display:none}',
    '#amr-panel.open{display:block}',
    '.amr-sheet{position:absolute;inset:0;width:100%;height:100%;max-width:none;margin:0;background:var(--surface,#fff);color:var(--text,#111);border-radius:0;display:flex;flex-direction:column;overflow:hidden;font-family:inherit}',
    '@media(min-width:1100px){.amr-sheet{max-width:980px;margin:0 auto;box-shadow:0 0 0 1px rgba(127,127,160,.25)}}',
    '.amr-head{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;border-bottom:1px solid var(--border,#ddd);flex-wrap:nowrap;flex:none}',
    '.amr-ava{flex:0 0 42px;width:42px;height:42px;border-radius:50%;background:linear-gradient(145deg,#8B5CF6,#0EA5A4);color:#fff;display:grid;place-items:center;font-weight:900;font-size:18px}',
    '.amr-who{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;justify-content:center;line-height:1.3;color:inherit}.amr-head b{font-size:1.05rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.amr-st{font-size:.8rem;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.amr-ic{flex:0 0 42px;width:42px;height:42px;border-radius:50%;border:0;background:transparent;color:inherit;font-size:19px;cursor:pointer;display:grid;place-items:center}',
    '.amr-btn{border:1px solid var(--border,#ccc);background:var(--surface2,#f3f4f6);color:inherit;border-radius:12px;padding:8px 12px;min-height:44px;font:inherit;font-weight:700;cursor:pointer}',
    '.amr-btn.primary{background:#6948CC;color:#fff;border-color:#6948CC}.amr-btn.danger{color:#DC2626}',
    '.amr-body{flex:1;min-height:0;overflow:auto;padding:14px 12px;display:flex;flex-direction:column;gap:6px}',
    '.amr-m{max-width:min(82%,560px);padding:8px 11px 6px;border-radius:14px;line-height:1.65;white-space:pre-wrap;word-break:break-word;box-shadow:0 1px 2px rgba(10,8,40,.18)}',
    '.amr-m.u{align-self:flex-start;background:linear-gradient(135deg,#6948CC,#4B3A9A);color:#fff;border-start-start-radius:4px}',
    '.amr-m.a{align-self:flex-end;max-width:min(88%,640px);background:var(--surface2,#f3f4f6);border:0;border-start-end-radius:4px}',
    '.amr-meta{font-size:.72rem;opacity:.8;margin-top:2px;text-align:end;direction:ltr}',
    '.amr-foot{border-top:0;box-sizing:border-box;width:100%;padding:6px 8px calc(10px + env(safe-area-inset-bottom));display:flex;gap:6px;align-items:flex-end;flex:none}',
    '.amr-img{display:block;width:100%;max-width:320px;height:auto;border-radius:12px;margin:4px 0;cursor:zoom-in;background:rgba(127,127,160,.15)}',
    '.amr-viewer{position:fixed;inset:0;z-index:10001;background:rgba(5,4,16,.96);display:grid;place-items:center;padding:16px;box-sizing:border-box}',
    '.amr-viewer img{max-width:100%;max-height:100%;border-radius:10px}',
    '.amr-foot textarea{flex:1;min-width:0;min-height:50px;max-height:130px;border:0;border-radius:25px;padding:14px 16px;font:inherit;background:var(--surface2,#fff);color:inherit;resize:none;box-shadow:0 1px 3px rgba(10,8,40,.2)}',
    '.amr-form{display:flex;flex-direction:column;gap:10px}.amr-form label{font-weight:700;font-size:.9rem}',
    '.amr-form input[type=text],.amr-form input[type=url]{width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;background:inherit;color:inherit}',
    '.amr-note{font-size:.85rem;line-height:1.8;opacity:.85}.amr-err{color:#DC2626;font-weight:700}',
    '.amr-m{cursor:pointer;-webkit-touch-callout:none;user-select:none}.amr-m.sel{outline:3px solid #F59E0B}',
    '.amr-quote{border-inline-start:3px solid #F59E0B;background:rgba(127,127,160,.18);border-radius:8px;padding:4px 8px;margin-bottom:5px;font-size:.85rem;opacity:.92}',
    '.amr-pinbar{flex:none;display:flex;gap:8px;align-items:center;padding:7px 12px;background:rgba(245,158,11,.16);border-bottom:1px solid rgba(245,158,11,.4);font-size:.88rem;cursor:pointer}',
    '.amr-menu-wrap{position:fixed;inset:0;z-index:10002;background:rgba(5,4,16,.55);display:flex;align-items:flex-end;justify-content:center}',
    '.amr-menu{width:min(480px,100%);background:var(--surface,#fff);color:var(--text,#111);border-radius:20px 20px 0 0;padding:10px 10px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;max-height:82dvh;overflow:auto}',
    '.amr-menu h4{margin:4px 8px 10px;font-size:.95rem;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.amr-menu button{display:flex;width:100%;gap:12px;align-items:center;border:0;background:transparent;color:inherit;font:inherit;font-weight:700;padding:13px 10px;border-radius:12px;cursor:pointer;text-align:start}',
    '.amr-menu button:active{background:rgba(127,127,160,.18)}.amr-menu button.danger{color:#DC2626}',
    '.amr-selbar{flex:none;display:flex;gap:8px;align-items:center;padding:8px 10px;background:rgba(245,158,11,.16)}',
    '.amr-editbox{width:100%;box-sizing:border-box;min-height:90px;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;background:inherit;color:inherit}'
  ].join('');
  var style = el('style'); style.textContent = css; document.head.appendChild(style);

  var fab = el('button'); fab.id = 'amr-fab'; fab.type = 'button';
  var badge = el('span', 'amr-badge', ''); badge.style.display = 'none';
  var fabLabel = el('span'); fab.append(fabLabel, badge);
  document.body.appendChild(fab);

  var panel = el('div'); panel.id = 'amr-panel'; panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'دردشة Muse داخل APEX');
  var sheet = el('div', 'amr-sheet');
  var head = el('div', 'amr-head');
  var closeBtn = el('button', 'amr-ic', '→'); closeBtn.type = 'button';
  closeBtn.title = 'رجوع'; closeBtn.setAttribute('aria-label', 'رجوع من الدردشة');
  var avatar = el('div', 'amr-ava', 'ز'); avatar.setAttribute('aria-hidden', 'true');
  var title = el('b'); var status = el('span', 'amr-st'); status.setAttribute('role', 'status');
  var who = el('div', 'amr-who'); who.append(title, status);
  var toolsBtn = el('button', 'amr-ic', '🧰'); toolsBtn.type = 'button';
  toolsBtn.title = 'أدوات زولاي داخل APEX (التقرير والملفات)'; toolsBtn.setAttribute('aria-label', 'الأدوات');
  var setBtn = el('button', 'amr-ic', '⚙️'); setBtn.type = 'button';
  setBtn.title = 'إعدادات الربط'; setBtn.setAttribute('aria-label', 'إعدادات الربط');
  head.append(closeBtn, avatar, who, toolsBtn, setBtn);
  var body = el('div', 'amr-body');
  var foot = el('div', 'amr-foot');
  var fileBtn = el('button', 'amr-ic', '📎'); fileBtn.type = 'button'; fileBtn.title = 'إرفاق ملف'; fileBtn.setAttribute('aria-label', 'إرفاق ملف');
  var fileInput = el('input'); fileInput.type = 'file'; fileInput.hidden = true;
  var input = el('textarea'); input.maxLength = MAX_TEXT;
  input.setAttribute('aria-label', 'رسالتك إلى ' + name());
  var sendBtn = el('button', 'amr-btn primary', 'إرسال'); sendBtn.type = 'button';
  foot.append(fileBtn, fileInput, input, sendBtn);
  var pinBar = el('div', 'amr-pinbar'); pinBar.style.display = 'none';
  var selBar = el('div', 'amr-selbar'); selBar.style.display = 'none';
  sheet.append(head, pinBar, body, selBar, foot); panel.appendChild(sheet); document.body.appendChild(panel);

  function unread() {
    var seen = load(SEEN_KEY, 0);
    return msgs.filter(function (m) { return m.state === 'answered' && m.reply && (m.reply.ts || m.ts || 0) > seen; }).length;
  }
  function renderFab() {
    fabLabel.textContent = museButtonLabel(name(), navigator.onLine);
    fab.title = 'دردشة ' + name() + ' داخل APEX';
    fab.setAttribute('aria-label', 'فتح دردشة ' + name());
    var n = unread(); badge.textContent = n; badge.style.display = n ? 'grid' : 'none';
  }
  function renderStatus(extra) {
    title.textContent = name(); avatar.textContent = name().charAt(0) || 'M';
    var parts = [];
    if (!navigator.onLine) parts.push('جهازك أوفلاين');
    else if (configured()) parts.push(lastSeenLabel(museOnline, lastMuseTs));
    else parts.push('غير مربوط بعد');
    if (outbox.length) parts.push(outbox.length + ' بانتظار الإرسال');
    if (extra) parts.push(extra);
    status.textContent = parts.join(' · ');
    renderFab();
  }

  /* ---------- v5.321 WhatsApp-style long-press message menu ---------- */
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    var ta = el('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove(); return Promise.resolve();
  }
  function closeMenu() { var w = document.querySelector('.amr-menu-wrap'); if (w) w.remove(); }
  function openMenu(titleText, items) {
    closeMenu();
    var wrap = el('div', 'amr-menu-wrap');
    var menu = el('div', 'amr-menu'); menu.setAttribute('role', 'menu');
    menu.appendChild(el('h4', null, titleText));
    items.forEach(function (it) {
      var b = el('button', it.danger ? 'danger' : null, it.icon + '  ' + it.label); b.type = 'button';
      b.onclick = function () { closeMenu(); it.fn(); };
      menu.appendChild(b);
    });
    wrap.appendChild(menu);
    wrap.onclick = function (e) { if (e.target === wrap) closeMenu(); };
    document.body.appendChild(wrap);
  }
  function msgMenu(m, isReply) {
    var text = isReply ? (m.reply && m.reply.text || '') : m.text;
    var items = [];
    items.push({ icon: '📋', label: 'نسخ', fn: function () { copyText(text); renderStatus('تم النسخ'); } });
    if (!isReply) items.push({ icon: '✏️', label: 'تعديل', fn: function () { editMsg(m); } });
    items.push({ icon: '↩️', label: 'رد', fn: function () {
      quoteCtx = (isReply ? name() + ': ' : 'أنا: ') + text.slice(0, 140);
      input.value = ''; input.focus(); renderStatus('رد على: ' + quoteCtx.slice(0, 60));
    } });
    items.push({ icon: '📌', label: (isReply ? m.reply_pinned : m.pinned) ? 'إلغاء التثبيت' : 'تثبيت', fn: function () {
      if (isReply) m.reply_pinned = !m.reply_pinned; else m.pinned = !m.pinned;
      save(MSG_KEY, msgs); render();
    } });
    items.push({ icon: '🔗', label: 'مشاركة', fn: function () {
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else copyText(text).then(function () { renderStatus('نُسخت للمشاركة'); });
    } });
    items.push({ icon: '☑️', label: 'تحديد', fn: function () {
      selectMode = true; selected = {}; selected[m.client_id + (isReply ? ':r' : '')] = true; render();
    } });
    items.push({ icon: 'ℹ️', label: 'معلومات', fn: function () {
      var when = m.ts ? new Date(m.ts).toLocaleString() : '—';
      openMenu('معلومات الرسالة', [
        { icon: '🕐', label: 'الوقت: ' + when, fn: function () {} },
        { icon: '✓', label: 'الحالة: ' + stateLabel(m.state, name()), fn: function () {} },
        { icon: '✏️', label: (isReply ? m.reply_edited : m.edited) ? 'معدّلة' : 'غير معدّلة', fn: function () {} },
        { icon: '📌', label: (isReply ? m.reply_pinned : m.pinned) ? 'مثبتة' : 'غير مثبتة', fn: function () {} }
      ]);
    } });
    items.push({ icon: '🗑️', label: 'حذف', danger: true, fn: function () {
      if (!confirm('حذف هذه الرسالة من جهازك؟')) return;
      if (isReply) { m.reply = null; } else { msgs = msgs.filter(function (x) { return x.client_id !== m.client_id; }); }
      save(MSG_KEY, msgs); render();
    } });
    openMenu(text.slice(0, 80) || '(مرفق)', items);
  }
  function editMsg(m) {
    closeMenu();
    var wrap = el('div', 'amr-menu-wrap');
    var menu = el('div', 'amr-menu');
    menu.appendChild(el('h4', null, 'تعديل رسالتك'));
    var ta = el('textarea', 'amr-editbox'); ta.value = m.text; ta.maxLength = MAX_TEXT;
    var saveB = el('button', 'amr-btn primary', 'حفظ التعديل'); saveB.type = 'button';
    saveB.onclick = function () {
      var t = ta.value.trim(); if (!t) return;
      m.text = t; m.edited = true;
      outbox.forEach(function (x) { if (x.client_id === m.client_id) x.text = t; });
      save(OUT_KEY, outbox); save(MSG_KEY, msgs); closeMenu(); render();
      renderStatus('تم التعديل على جهازك');
    };
    var cancelB = el('button', 'amr-btn', 'إلغاء'); cancelB.type = 'button';
    cancelB.onclick = closeMenu;
    menu.append(ta, saveB, cancelB); wrap.appendChild(menu);
    wrap.onclick = function (e) { if (e.target === wrap) closeMenu(); };
    document.body.appendChild(wrap); ta.focus();
  }
  function bindLongPress(node, m, isReply) {
    var timer = null, sx = 0, sy = 0;
    node.addEventListener('contextmenu', function (e) { e.preventDefault(); if (!selectMode) msgMenu(m, isReply); });
    node.addEventListener('touchstart', function (e) {
      var t = e.touches[0]; sx = t.clientX; sy = t.clientY;
      timer = setTimeout(function () { if (!selectMode) msgMenu(m, isReply); }, 450);
    }, { passive: true });
    node.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (Math.abs(t.clientX - sx) > 12 || Math.abs(t.clientY - sy) > 12) clearTimeout(timer);
    }, { passive: true });
    node.addEventListener('touchend', function () { clearTimeout(timer); });
    node.addEventListener('click', function () {
      if (!selectMode) return;
      var k = m.client_id + (isReply ? ':r' : '');
      if (selected[k]) delete selected[k]; else selected[k] = true;
      render();
    });
  }
  function renderBars() {
    var pinned = null;
    msgs.forEach(function (m) {
      if (m.pinned) pinned = m.text;
      if (m.reply_pinned && m.reply) pinned = m.reply.text;
    });
    pinBar.style.display = pinned ? 'flex' : 'none';
    pinBar.textContent = pinned ? '📌 ' + pinned.slice(0, 120) : '';
    selBar.textContent = '';
    selBar.style.display = selectMode ? 'flex' : 'none';
    if (!selectMode) return;
    var n = Object.keys(selected).length;
    selBar.appendChild(el('b', null, 'محدد: ' + n));
    function sbtn(label, fn) { var b = el('button', 'amr-btn', label); b.type = 'button'; b.onclick = fn; selBar.appendChild(b); }
    sbtn('📋 نسخ المحدد', function () {
      var parts = [];
      msgs.forEach(function (m) {
        if (selected[m.client_id]) parts.push(m.text);
        if (selected[m.client_id + ':r'] && m.reply) parts.push(m.reply.text);
      });
      copyText(parts.join('\n')); selectMode = false; selected = {}; render();
    });
    sbtn('🗑️ حذف المحدد', function () {
      msgs = msgs.filter(function (m) {
        if (selected[m.client_id + ':r']) m.reply = null;
        return !selected[m.client_id];
      });
      save(MSG_KEY, msgs); selectMode = false; selected = {}; render();
    });
    sbtn('إلغاء', function () { selectMode = false; selected = {}; render(); });
  }
  function render() {
    renderStatus();
    if (!panel.classList.contains('open')) return;
    if (!configured()) return renderSetup();
    body.textContent = '';
    if (!msgs.length) body.appendChild(el('div', 'amr-note',
      'هذه دردشتك مع ' + name() + ' الحقيقي داخل APEX. الرسالة تصل صندوقه، ويرد عند متابعته — بلا أي خروج من التطبيق وبلا بديل آخر.'));
    var lastReply = null;
    msgs.forEach(function (m) {
      var u = el('div', 'amr-m u' + (selected[m.client_id] ? ' sel' : ''));
      if (m.quote) u.appendChild(el('div', 'amr-quote', m.quote));
      u.appendChild(el('div', null, m.text + (m.attachment_name ? '\n📎 ' + m.attachment_name : '') + (m.edited ? '  (معدّلة)' : '')));
      bindLongPress(u, m, false);
      var tick = m.state === 'answered' ? '✓✓' : (m.state === 'queued_offline' ? '🕐' : '✓');
      var when = m.ts ? new Date(m.ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
      u.appendChild(el('div', 'amr-meta', (when ? when + ' ' : '') + tick + (m.state === 'queued_offline' || m.state === 'pending' || m.state === 'claimed' ? ' ' + stateLabel(m.state, name()) : '')));
      body.appendChild(u);
      if (m.reply && (m.reply.text || '') === lastReply && !m.reply.b64) return; // no repeated identical replies
      if (m.reply) { lastReply = m.reply.text || '';
        var a = el('div', 'amr-m a' + (selected[m.client_id + ':r'] ? ' sel' : ''));
        bindLongPress(a, m, true);
        var mime = m.reply.b64 ? sniffMime(m.reply.b64, m.reply.att_mime) : null;
        if (mime && mime.indexOf('image/') === 0) {
          var img = el('img', 'amr-img'); img.alt = m.reply.att_name || 'صورة من ' + name();
          img.src = 'data:' + mime + ';base64,' + m.reply.b64;
          img.onclick = function () {
            var v = el('div', 'amr-viewer'); var big = el('img'); big.src = img.src; big.alt = img.alt;
            v.appendChild(big); v.onclick = function () { v.remove(); };
            document.body.appendChild(v);
          };
          a.appendChild(img);
        }
        if (m.reply.text) a.appendChild(el('div', null, m.reply.text));
        else if (!mime) a.appendChild(el('div', null, '(مرفق)'));
        if (m.reply.b64) {
          var dl = el('button', 'amr-btn', 'حفظ المرفق'); dl.type = 'button';
          dl.onclick = function () { downloadBlob(base64Blob(m.reply.b64), m.reply.att_name || 'apex-muse-attachment'); };
          a.appendChild(dl);
        }
        body.appendChild(a);
      }
    });
    renderBars();
    body.scrollTop = body.scrollHeight;
    foot.style.display = '';
  }

  /* ---------- setup: relay URL + invite + consent + name, all in-app ---------- */
  function renderSetup(errText, keep) {
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note',
      'اربط APEX بـClaude حقك أنت شخصيًا. الوسيط صندوق رسائل فقط: لا ذكاء اصطناعي بديل، ولا Gemini. تحتاج رابط الوسيط وكود دعوة لمرة واحدة.'));
    function field(labelText, type, ph, val) {
      var l = el('label', null, labelText); var i = el('input'); i.type = type; i.placeholder = ph;
      i.value = val || ''; i.autocomplete = 'off'; f.append(l, i); return i;
    }
    var urlI = field('رابط الوسيط (relay URL)', 'url', 'https://…workers.dev', (keep&&keep.base)||(cfg && cfg.base));
    var invI = field('كود الدعوة (مرة واحدة)', 'text', 'الصق الكود هنا', keep&&keep.invite);
    var nameI = field('اسم Muse حقك', 'text', 'مثال: زولاي', (keep&&keep.name)||name());
    var consentL = el('label');
    var consent = el('input'); consent.type = 'checkbox'; consent.checked = !!(keep&&keep.consent);
    consentL.append(consent, document.createTextNode(' أوافق صراحة على ربط APEX بصندوق رسائل Muse حقي، وأفهم أن الرد يأتي عند متابعته للصندوق وليس فوريًا مضمونًا.'));
    f.appendChild(consentL);
    if (errText) f.appendChild(el('div', 'amr-err', errText));
    var go = el('button', 'amr-btn primary', 'ربط'); go.type = 'button';
    go.onclick = function () {
      var base = normalizeBase(urlI.value);
      var keep={base:urlI.value,invite:invI.value,name:nameI.value,consent:consent.checked};
      if (!base) return renderSetup('رابط الوسيط غير صالح — يلزم https.', keep);
      if (!invI.value.trim()) return renderSetup('أدخل كود الدعوة.', keep);
      if (!consent.checked) return renderSetup('الموافقة الصريحة مطلوبة للربط.', keep);
      go.disabled = true; go.textContent = 'جارٍ الربط…';
      cfg = { base: base, token: null, name: cleanName(nameI.value) };
      call('/v1/activate', { method: 'POST', body: { invite: invI.value.trim(), consent: true, muse_name: cfg.name } })
        .then(function (j) {
          cfg.token = j.apex_token; cfg.name = cleanName(j.muse_name || cfg.name);
          save(CFG_KEY, cfg); renderLinked(j.muse_token);
        })
        .catch(function (e) { cfg = null; renderSetup('فشل الربط: ' + (e.message === 'invite_invalid' ? 'كود الدعوة غير صالح أو مستخدم' : e.message), keep); });
    };
    f.appendChild(go); body.appendChild(f); renderStatus();
  }
  /* Muse token is shown ONCE and never stored on this device. */
  function renderLinked(museToken) {
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note',
      'تم الربط. انسخ رمز Muse التالي والصقه مرة واحدة في Muse حقك مع طلب مراقبة صندوقك والرد منه. لن يُحفظ الرمز هنا ولن يظهر مجددًا.'));
    var ta = el('textarea'); ta.readOnly = true; ta.rows = 3; ta.value =
      'اربطني بـAPEX: راقب صندوقي على ' + cfg.base + '/v1/muse/claim برمزي ' + museToken +
      ' ورد على كل رسالة عبر /v1/muse/reply وحدّث اسمي (' + name() + ') بـ/v1/muse/heartbeat';
    ta.style.cssText = 'width:100%;box-sizing:border-box;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit';
    var copy = el('button', 'amr-btn', 'نسخ'); copy.type = 'button';
    copy.onclick = function () { ta.select(); if (navigator.clipboard) navigator.clipboard.writeText(ta.value); copy.textContent = 'تم النسخ'; };
    var done = el('button', 'amr-btn primary', 'تم — افتح الدردشة'); done.type = 'button';
    done.onclick = function () { render(); refreshInbox(); };
    f.append(ta, copy, done); body.appendChild(f); renderStatus();
  }

  /* ---------- settings: export / unlink / delete ---------- */
  function renderSettings() {
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note', 'الوسيط: ' + (cfg ? cfg.base : '—') + ' · الاسم: ' + name()));
    function action(label, cls, fn) { var b = el('button', 'amr-btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.onclick = fn; f.appendChild(b); return b; }
    action('تصدير رسائلي (JSON)', '', function () {
      call('/v1/export').then(function (j) {
        downloadBlob(new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' }), 'apex-muse-export.json');
      }).catch(function () { renderStatus('فشل التصدير'); });
    });
    action('فصل الربط فورًا', 'danger', function () {
      if (!confirm('فصل الربط؟ تتوقف الرسائل فورًا ويبقى تاريخك على الخادم حتى الحذف.')) return;
      call('/v1/unlink', { method: 'POST', body: {} }).catch(function () {}).then(function () {
        cfg = null; outbox = []; save(CFG_KEY, null); save(OUT_KEY, []); render();
      });
    });
    action('حذف كل بياناتي نهائيًا', 'danger', function () {
      if (!confirm('حذف نهائي لكل رسائلك وربطك من الوسيط ومن هذا الجهاز؟ لا تراجع.')) return;
      call('/v1/me', { method: 'DELETE' }).catch(function () {}).then(function () {
        cfg = null; outbox = []; msgs = [];
        [CFG_KEY, OUT_KEY, MSG_KEY, SEEN_KEY].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
        render();
      });
    });
    action('رجوع للدردشة', '', render);
    body.appendChild(f);
  }

  function base64Blob(b64) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes]);
  }
  function downloadBlob(blob, filename) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  /* ---------- send (offline = persisted outbox, client_id dedupes) ---------- */
  function send() {
    var text = input.value.trim();
    if (!text && !pendingFile) return;
    if (text.length > MAX_TEXT) { renderStatus('الرسالة أطول من 20000 حرف'); return; }
    var m = { client_id: (crypto.randomUUID ? crypto.randomUUID() : 'c' + Date.now() + Math.random()),
              text: text || '(ملف)', ts: Date.now(), quote: quoteCtx || null };
    var finish = function () {
      input.value = ''; pendingFile = null; quoteCtx = null; fileBtn.textContent = '📎';
      msgs.push(Object.assign({ state: 'queued_offline' }, m)); save(MSG_KEY, msgs); render();
      postMessage(m).then(function () {
        msgs = msgs.map(function (x) { return x.client_id === m.client_id ? Object.assign({}, x, { state: 'pending' }) : x; });
        save(MSG_KEY, msgs); render(); refreshInbox(); schedulePoll();
      }).catch(function () {
        if (m.attachment_b64 && m.attachment_b64.length > 1500000) {
          msgs = msgs.filter(function (x) { return x.client_id !== m.client_id; }); save(MSG_KEY, msgs);
          renderStatus('الملف كبير للتخزين أوفلاين — أعد الإرسال عند عودة النت'); render(); return;
        }
        outbox.push(m); save(OUT_KEY, outbox); render();
      });
    };
    if (pendingFile) {
      if (pendingFile.size > MAX_FILE) { renderStatus('الملف أكبر من 4MB'); return; }
      var r = new FileReader();
      r.onload = function () {
        m.attachment_name = pendingFile.name;
        m.attachment_b64 = String(r.result).split(',')[1] || '';
        m.attachment = { name: pendingFile.name, size: pendingFile.size };
        finish();
      };
      r.readAsDataURL(pendingFile);
    } else finish();
  }

  /* ---------- wiring ---------- */
  function open() {
    panel.classList.add('open'); save(SEEN_KEY, Date.now()); render();
    pollFailures = 0;
    flushOutbox().then(function () { return refreshInbox(); }); // check starts on button press
    schedulePoll();
    if (configured()) input.focus();
  }
  function close() { panel.classList.remove('open'); clearTimeout(pollTimer); pollTimer = null; renderFab(); }
  fab.onclick = open; closeBtn.onclick = close;
  panel.addEventListener('click', function (e) { if (e.target === panel) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
  setBtn.onclick = function () { if (configured()) renderSettings(); else renderSetup(); };
  toolsBtn.onclick = function () { // old Zolai panel (report/files) — still inside APEX, no exit
    if (window.ApexBridge) { close(); window.ApexBridge.open(); }
    else renderStatus('الأدوات تُحمَّل بعد…');
  };
  sendBtn.onclick = send;
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  fileBtn.onclick = function () { fileInput.click(); };
  fileInput.onchange = function () {
    pendingFile = fileInput.files && fileInput.files[0] || null;
    fileBtn.textContent = pendingFile ? '📎' : '📎'; fileBtn.title = pendingFile ? pendingFile.name : 'إرفاق ملف';
  };
  addEventListener('online', function () { renderStatus(); pollFailures = 0; flushOutbox().then(function () { return refreshInbox(); }); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { clearTimeout(pollTimer); pollTimer = null; }
    else if (panel.classList.contains('open')) refreshInbox();
  });
  addEventListener('focus', function () { if (panel.classList.contains('open') && !document.hidden) refreshInbox(); });
  addEventListener('offline', function () { renderStatus(); });
  window.__apexMuse = { flush: flushOutbox, open: open, refresh: refreshInbox };
  renderFab();
  if (configured()) flushOutbox(); // deliver anything queued from a previous session
})();
