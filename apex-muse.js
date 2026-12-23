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
      attachment_b64: m.attachment_b64 || null,
      attachment_mime: m.attachment_mime || (m.attachment && m.attachment.mime) || null,
      attachment_size: m.attachment_size || (m.attachment && m.attachment.size) || null,
      att_has_b64: !!(m.attachment_b64 || m.att_has_b64),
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
      if (!m.attachment_b64 && old && old.attachment_b64) m.attachment_b64 = old.attachment_b64;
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
  function sniffMime(b64, declared, name) {
    if (declared && /^(image|video|audio)\//.test(declared)) return declared;
    var h = String(b64 || '').slice(0, 24);
    if (h.indexOf('iVBORw0KGgo') === 0) return 'image/png';
    if (h.indexOf('/9j/') === 0) return 'image/jpeg';
    if (h.indexOf('R0lGOD') === 0) return 'image/gif';
    if (h.indexOf('UklGR') === 0 && (h.indexOf('V0VC') > 0 || h.indexOf('RUJQ') > 0)) return 'image/webp';
    if (h.indexOf('UklGR') === 0) return 'audio/wav';
    if (h.indexOf('JVBERi') === 0) return 'application/pdf';
    if (h.indexOf('SUQz') === 0 || h.indexOf('//u') === 0) return 'audio/mpeg';
    if (h.indexOf('T2dnUw') === 0) return 'audio/ogg';
    if (h.indexOf('GkXfo') === 0) return 'video/webm';
    if (h.indexOf('ZnR5c') > 0) return 'video/mp4';
    if (h.indexOf('UEsDB') === 0) {
      var ext = String(name || '').toLowerCase();
      if (/\.pptx$/.test(ext)) return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      if (/\.docx$/.test(ext)) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      if (/\.xlsx$/.test(ext)) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      return 'application/zip';
    }
    return declared || null;
  }
  function formatSize(bytes) {
    var n = Number(bytes) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function b64Bytes(b64) { var l = String(b64 || '').length; return Math.floor(l * 3 / 4); }
  var CHUNK_CHARS = 700000;
  function chunkPlan(b64) {
    var str = String(b64 || ''), parts = [];
    for (var i = 0; i < str.length; i += CHUNK_CHARS) parts.push(str.slice(i, i + CHUNK_CHARS));
    return parts;
  }
  function mediaKind(mime, name) {
    var m = String(mime || '');
    if (m.indexOf('image/') === 0) return 'image';
    if (m.indexOf('video/') === 0) return 'video';
    if (m.indexOf('audio/') === 0) return 'audio';
    if (m === 'application/pdf') return 'pdf';
    var ext = String(name || '').toLowerCase();
    if (/\.(png|jpe?g|webp|gif)$/.test(ext)) return 'image';
    if (/\.(mp4|webm|mov)$/.test(ext)) return 'video';
    if (/\.(mp3|wav|ogg|m4a)$/.test(ext)) return 'audio';
    if (/\.pdf$/.test(ext)) return 'pdf';
    return 'file';
  }
  var api = { sniffMime: sniffMime, cleanName: cleanName, museButtonLabel: museButtonLabel, normalizeBase: normalizeBase,
              stateLabel: stateLabel, lastSeenLabel: lastSeenLabel, mergeMessages: mergeMessages, pollDelay: pollDelay,
              normalizeMsg: normalizeMsg, formatSize: formatSize, chunkPlan: chunkPlan, mediaKind: mediaKind, DEFAULT_NAME: DEFAULT_NAME };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  if (typeof window === 'undefined' || !window.document) return;
  window.ApexMuseRelay = api;

  /* ---------- storage ---------- */
  function load(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* quota: chat still works in-memory */ } }
  var cfg = load(CFG_KEY, null);            // {base, token, name} — apex token only, on-device
  var outbox = load(OUT_KEY, []);           // queued offline messages
  var msgs = load(MSG_KEY, []);             // local cache for instant/offline render
  var museOnline = null, lastMuseTs = null, pollTimer = null, pendingFiles = [], quoteCtx = null, selectMode = false, selected = {},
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
  /* v5.322: large attachments go in 700k-char chunks (D1 row limit ~2MB was
     silently eating big files). Small ones keep the single-shot path. */
  function postMessageChunked(m, onProgress) {
    var b64 = m.attachment_b64 || '';
    if (b64.length <= CHUNK_CHARS) return postMessage(m);
    var parts = chunkPlan(b64);
    var head = Object.assign({}, m, { attachment_b64: null, attachment_parts: parts.length });
    return postMessage(head).then(function () {
      return parts.reduce(function (p, data, idx) {
        return p.then(function () {
          if (onProgress) onProgress(idx + 1, parts.length);
          return call('/v1/apex/attachment-chunk', { method: 'POST', body: { client_id: m.client_id, idx: idx, data: data } });
        });
      }, Promise.resolve());
    }).then(function () {
      return call('/v1/apex/attachment-complete', { method: 'POST', body: { client_id: m.client_id, parts: parts.length } });
    });
  }
  function saveMsgs() {
    save(MSG_KEY, msgs.map(function (m) {
      var c = Object.assign({}, m, { attachment_b64: null });
      if (c.reply) c.reply = Object.assign({}, c.reply, { b64: null, has_b64: !!(c.reply.b64 || c.reply.has_b64) });
      return c;
    }));
  }
  function flushOutbox() {
    if (!configured() || !navigator.onLine || !outbox.length) return Promise.resolve();
    var q = outbox.slice(); outbox = [];
    return q.reduce(function (p, m) {
      return p.then(function () { return postMessageChunked(m).catch(function () { outbox.push(m); }); });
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
      var missingAttachment = msgs.some(function (m) { return (m.reply && m.reply.has_b64 && !m.reply.b64) || (m.att_has_b64 && !m.attachment_b64); });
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
    '.amr-media{margin:4px 0}.amr-media video{display:block;width:100%;max-width:340px;border-radius:12px;background:#000}.amr-media audio{width:min(300px,100%)}',
    '.amr-filecard{display:flex;gap:10px;align-items:center;background:rgba(127,127,160,.16);border-radius:12px;padding:10px;cursor:pointer;min-width:min(260px,100%)}',
    '.amr-filecard .ic{font-size:26px}.amr-filecard .nm{font-weight:800;word-break:break-all}.amr-filecard .sz{font-size:.78rem;opacity:.8}',
    '.amr-chipbar{flex:none;display:flex;gap:8px;flex-wrap:wrap;padding:8px 10px;border-top:1px solid rgba(127,127,160,.25)}',
    '.amr-chip{display:flex;gap:8px;align-items:center;background:rgba(127,127,160,.16);border-radius:999px;padding:6px 10px;font-size:.85rem;font-weight:700;max-width:100%}',
    '.amr-chip img{width:34px;height:34px;object-fit:cover;border-radius:8px}.amr-chip button{border:0;background:transparent;color:inherit;font-weight:900;cursor:pointer}',
    '.amr-viewer .box{max-width:min(960px,100%);max-height:100%;display:flex;flex-direction:column;gap:10px;align-items:center}',
    '.amr-viewer video,.amr-viewer iframe{max-width:100%;max-height:78dvh;border:0;border-radius:12px;background:#000}.amr-viewer iframe{width:min(900px,94vw);height:78dvh;background:#fff}',
    '.amr-librow{display:flex;gap:10px;align-items:center;padding:10px;border:1px solid rgba(127,127,160,.3);border-radius:12px;cursor:pointer}',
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
  var fileInput = el('input'); fileInput.type = 'file'; fileInput.multiple = true; fileInput.accept = '*/*'; fileInput.hidden = true;
  var input = el('textarea'); input.maxLength = MAX_TEXT;
  input.setAttribute('aria-label', 'رسالتك إلى ' + name());
  var sendBtn = el('button', 'amr-btn primary', 'إرسال'); sendBtn.type = 'button';
  foot.append(fileBtn, fileInput, input, sendBtn);
  var pinBar = el('div', 'amr-pinbar'); pinBar.style.display = 'none';
  var selBar = el('div', 'amr-selbar'); selBar.style.display = 'none';
  var chipBar = el('div', 'amr-chipbar'); chipBar.style.display = 'none';
  sheet.append(head, pinBar, body, selBar, chipBar, foot); panel.appendChild(sheet); document.body.appendChild(panel);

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
  function openViewer(att) {
    var mime = sniffMime(att.b64, att.mime, att.name), kind = mediaKind(mime, att.name);
    var url = URL.createObjectURL(base64Blob(att.b64, mime));
    var v = el('div', 'amr-viewer'); var box = el('div', 'box');
    var cap = el('div', null, (att.name || 'مرفق') + ' · ' + formatSize(att.size || b64Bytes(att.b64)));
    cap.style.cssText = 'color:#fff;font-weight:800;text-align:center;word-break:break-all';
    var node;
    if (kind === 'image') { node = el('img'); node.src = url; node.alt = att.name || ''; }
    else if (kind === 'video') { node = el('video'); node.src = url; node.controls = true; node.autoplay = true; }
    else if (kind === 'audio') { node = el('audio'); node.src = url; node.controls = true; node.autoplay = true; }
    else if (kind === 'pdf') { node = el('iframe'); node.src = url; node.title = att.name || 'PDF'; }
    else { node = el('div', null, '📄'); node.style.fontSize = '72px'; }
    var row = el('div'); row.style.cssText = 'display:flex;gap:8px';
    var dl = el('button', 'amr-btn primary', '⬇️ حفظ الملف'); dl.type = 'button';
    dl.onclick = function (e) { e.stopPropagation(); downloadBlob(base64Blob(att.b64, mime), att.name || 'apex-muse-attachment'); };
    var cl = el('button', 'amr-btn', '✕'); cl.type = 'button';
    cl.onclick = function () { v.remove(); URL.revokeObjectURL(url); };
    row.append(dl, cl); box.append(cap, node, row); v.appendChild(box);
    v.onclick = function (e) { if (e.target === v) { v.remove(); URL.revokeObjectURL(url); } };
    document.body.appendChild(v);
  }
  function renderMedia(att) {
    var wrap = el('div', 'amr-media');
    var mime = sniffMime(att.b64, att.mime, att.name), kind = mediaKind(mime, att.name);
    var size = att.size || b64Bytes(att.b64);
    if (!att.b64) {
      var wait = el('div', 'amr-filecard');
      wait.append(el('span', 'ic', '⏳'), el('span', null, (att.name || 'مرفق') + ' — جارٍ التحميل…'));
      wrap.appendChild(wait); return wrap;
    }
    if (kind === 'image') {
      var img = el('img', 'amr-img'); img.alt = att.name || 'صورة';
      img.src = 'data:' + mime + ';base64,' + att.b64;
      img.onclick = function () { openViewer(att); };
      wrap.appendChild(img);
    } else if (kind === 'video' || kind === 'audio') {
      var av = el(kind); av.controls = true; av.preload = 'metadata';
      av.src = URL.createObjectURL(base64Blob(att.b64, mime));
      wrap.appendChild(av);
    } else {
      var card = el('div', 'amr-filecard');
      var icons = { pdf: '📕', file: '📄' };
      var mid = el('span'); mid.append(el('div', 'nm', att.name || 'ملف'), el('div', 'sz', formatSize(size) + ' · اضغط للفتح الكامل'));
      card.append(el('span', 'ic', icons[kind] || '📄'), mid);
      card.onclick = function () { openViewer(att); };
      wrap.appendChild(card); return wrap;
    }
    var meta = el('div', 'amr-meta', (att.name ? att.name + ' · ' : '') + formatSize(size));
    wrap.appendChild(meta);
    return wrap;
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
      if (m.attachment_name || m.attachment_b64) u.appendChild(renderMedia({ b64: m.attachment_b64, name: m.attachment_name, mime: m.attachment_mime, size: m.attachment_size }));
      if (m.text && m.text !== '(ملف)') u.appendChild(el('div', null, m.text + (m.edited ? '  (معدّلة)' : '')));
      else if (m.edited) u.appendChild(el('div', null, '(معدّلة)'));
      bindLongPress(u, m, false);
      var tick = m.state === 'answered' ? '✓✓' : (m.state === 'queued_offline' ? '🕐' : '✓');
      var when = m.ts ? new Date(m.ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
      u.appendChild(el('div', 'amr-meta', (when ? when + ' ' : '') + tick + (m.state === 'queued_offline' || m.state === 'pending' || m.state === 'claimed' ? ' ' + stateLabel(m.state, name()) : '')));
      body.appendChild(u);
      if (m.reply && (m.reply.text || '') === lastReply && !m.reply.b64) return; // no repeated identical replies
      if (m.reply) { lastReply = m.reply.text || '';
        var a = el('div', 'amr-m a' + (selected[m.client_id + ':r'] ? ' sel' : ''));
        bindLongPress(a, m, true);
        if (m.reply.b64 || m.reply.has_b64) a.appendChild(renderMedia({ b64: m.reply.b64, name: m.reply.att_name || ('مرفق من ' + name()), mime: m.reply.att_mime, size: m.reply.att_size }));
        if (m.reply.text) a.appendChild(el('div', null, m.reply.text));
        body.appendChild(a);
      }
    });
    renderBars();
    body.scrollTop = body.scrollHeight;
    foot.style.display = '';
  }


  /* ---------- v5.322 detailed connect guide, inside the Muse button ----------
     Copyable/shareable for the user AND for their own Muse. Contains no
     token and no invite code: those are one-time secrets handed over
     separately, never baked into the guide. */
  function connectGuide(base, museName) {
    var b = base || 'https://apex-muse-relay.apex-fariss.workers.dev';
    var n = cleanName(museName);
    return [
'# شرح ربط APEX 27 بـ Muse حقك — بالتفصيل',
'',
'## الفكرة ببساطة',
'APEX ما فيهو ذكاء اصطناعي بديل. الوسيط (relay) صندوق رسائل شغال 24/7:',
'إنت تكتب داخل APEX ← الرسالة تتحفظ في الصندوق ← Muse حقك إنت شخصيًا',
'يقراها ويرد ← الرد يظهر ليك داخل APEX. لا Gemini ولا أي بديل.',
'الرد قريب للفوري أثناء فتح الدردشة، لكنه ما فوري مضمون: يعتمد على',
'متابعة Muse حقك للصندوق.',
'',
'## قبل ما تبدأ — محتاج شنو؟',
'1. رابط الوسيط: ' + b,
'2. كود دعوة لمرة واحدة: ما بتصنعو براك؛ اطلبو من صاحب APEX/المشرف،',
'   ويرسلو ليك خاص. الكود بيشتغل مرة واحدة بس وبعدها يموت.',
'3. Muse حقك جاهز تستلم منو التعليمات دي.',
'مهم: ما ترسل كودك ولا رمزك لأي زول تاني، وما تلصقهم في مكان عام.',
'',
'## خطواتك إنت كمستخدم',
'1. افتح APEX واضغط زر المساعد (اسمو بيظهر عليهو؛ افتراضيًا «' + n + '»).',
'2. اضغط ⚙️ إعدادات الربط.',
'3. الصق رابط الوسيط في خانته (النص الرمادي مثال بس، لازم تلصق فعليًا).',
'4. الصق كود الدعوة.',
'5. اكتب اسم Muse حقك — الزر حيتبدل لاسمو هو.',
'6. علّم على الموافقة الصريحة واضغط «ربط».',
'7. حيظهر ليك رمز Muse مرة واحدة بس: انسخو طوالي والصقو في Muse حقك',
'   مع الشرح دا كلو (زر «نسخ الشرح» تحت). الرمز ما بيتحفظ في APEX',
'   وما حيظهر تاني؛ لو ضاع، لازم ربط جديد بكود دعوة جديد.',
'8. ارجع للدردشة ورسل رسالة تجربة: «الو، معاك؟» وانتظر الرد داخل APEX.',
'9. للإرفاق اضغط 📎: من الجهاز أو من مكتبة APEX نفسها، وتقدر تختار',
'   عدة ملفات سوا (لحد 10، كل ملف لحد 4MB). الصور والفيديو والصوت',
'   بتظهر داخل الفقاعة، والضغط عليها بيفتحها كاملة داخل APEX.',
'',
'## تعليمات Muse حقك (الصق ليهو الجزء دا مع الرمز)',
'إنت Muse الحقيقي للمستخدم، ومطلوب تربط نفسك بصندوق APEX حقو وتخدمو',
'من داخل التطبيق. نفّذ الآتي:',
'1. احفظ رمز Muse في تخزينك الآمن/الخاص فقط، وما تعرضو في الشات تاني.',
'2. حدّث حضورك واسمك: POST ' + b + '/v1/muse/heartbeat',
'   بهيدر Authorization: Bearer <رمز Muse> وجسم {"muse_name":"' + n + '"}',
'   (أو اسمك الحقيقي البسميك بيهو المستخدم).',
'3. راقب الصندوق دوريًا — كل 5 ثواني لو أمكن، أو بأقصر فحص متاح عندك:',
'   POST ' + b + '/v1/muse/claim بنفس الهيدر وجسم {}',
'   بيرجع {"messages":[...]} بالرسائل المعلقة؛ كل رسالة فيها id ونصها',
'   ومرفقها إن وجد. الـclaim بيعلّمها claimed عشان ما تتكرر.',
'4. رد على كل رسالة: POST ' + b + '/v1/muse/reply بنفس الهيدر وجسم',
'   {"message_id":"<id>","text":"<ردك>"}',
'   ولإرسال صورة/ملف أضف "attachment_b64":"<base64>" — الصورة بتظهر',
'   داخل فقاعة الدردشة في APEX. الحدود: نص لحد 20000 حرف، ملف لحد 4MB.',
'5. كرر heartbeat مع كل فحص عشان حالة «متصل الآن» تظهر صح في APEX.',
'6. ما تطلب كلمة مرور في الشات أبدًا، وما تشارك بيانات المستخدم مع أي',
'   جهة دون طلبو، وما تحرّف نصوص كتبو أو أسئلتو؛ ميّز الشرح عن الأصل.',
'7. لو فشل طلب، أعد المحاولة دون تكرار الرد، وقول للمستخدم بصدق شنو حصل.',
'8. لو المستخدم طلب فصل الربط أو حذف بياناتو، أوقف المتابعة فورًا',
'   ونفّذ طلبو من إعدادات الربط داخل APEX (⚙️).',
'',
'## الخصوصية والمفاتيح',
'- مفاتيح الذكاء الاصطناعي (زي Gemini) بتفضل محلية على جهاز المستخدم بس،',
'  ما بتترسل للوسيط ولا لأي خادم.',
'- كل مستخدم صندوقو براهو معزول؛ رسايلك ما بتصل Muse بتاع زول تاني.',
'- من ⚙️ تقدر: تصدّر رسايلك JSON، تفصل الربط فورًا، أو تحذف كل بياناتك',
'  نهائيًا من الوسيط والجهاز.',
'',
'## لو حاجة وقفت',
'- «Failed to fetch»: حدّث APEX لآخر نسخة أولًا، وتأكد من النت ومن لصق',
'  الرابط كاملًا بـhttps. الخانات بتتحفظ عند الفشل، ما حتعيد من الصفر.',
'- «كود الدعوة غير صالح أو مستخدم»: الكود مرة واحدة؛ اطلب كود جديد.',
'- الرد اتأخر: الرسالة محفوظة في الصندوق وما بتضيع؛ التأخير من متابعة',
'  Muse للصندوق، خلي الدردشة مفتوحة عشان الفحص السريع يشتغل.',
'- الصورة ظهرت صندوق أبيض: حدّث APEX؛ النسخ الجديدة بتعرض الصورة داخل',
'  الفقاعة والضغط عليها بيفتحها شاشة كاملة داخل التطبيق.',
'',
'## لصحبك العايز يدخل بحسابو',
'ما بيدخل بحسابك إنت. بيطلب كود دعوة خاص بيهو، يفتح APEX في تلفونو،',
'يدخل الرابط والكود واسم Muse حقو، يوافق ويربط، وبعدها يلصق الرمز',
'والشرح دا لـ Muse حقو هو. كدا كل زول وMuse حقو وصندوقو براهو.'
    ].join('\n');
  }
  function renderGuide(backFn) {
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note',
      'شرح الربط التفصيلي — ليك ولـ' + name() + ' حقك. انسخو أو شاركو أو نزّلو ملف. ما فيهو كود دعوة ولا رمز؛ ديل أسرار مرة واحدة بتتسلم براها.'));
    var ta = el('textarea'); ta.readOnly = true; ta.rows = 18;
    ta.value = connectGuide(cfg && cfg.base, name());
    ta.setAttribute('aria-label', 'شرح ربط APEX بـ Muse بالتفصيل');
    ta.style.cssText = 'width:100%;box-sizing:border-box;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;line-height:1.8;resize:vertical';
    f.appendChild(ta);
    function action(label, cls, fn) { var b = el('button', 'amr-btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.onclick = fn; f.appendChild(b); return b; }
    action('📋 نسخ الشرح', 'primary', function () {
      copyText(ta.value).then(function () { renderStatus('تم نسخ الشرح'); });
    });
    action('🔗 مشاركة الشرح', '', function () {
      if (navigator.share) navigator.share({ title: 'شرح ربط APEX بـ Muse', text: ta.value }).catch(function () {});
      else copyText(ta.value).then(function () { renderStatus('نُسخ الشرح للمشاركة'); });
    });
    action('⬇️ تنزيل الشرح ملف (.md)', '', function () {
      downloadBlob(new Blob([ta.value], { type: 'text/markdown;charset=utf-8' }), 'APEX-Muse-Connect-Guide.md');
    });
    action('رجوع', '', backFn || render);
    body.appendChild(f); body.scrollTop = 0; renderStatus();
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
    f.appendChild(go);
    var guideBtn = el('button', 'amr-btn', '📖 شرح الربط التفصيلي (نسخ/مشاركة)'); guideBtn.type = 'button';
    guideBtn.onclick = function () {
      renderGuide(function () { renderSetup(errText, { base: urlI.value, invite: invI.value, name: nameI.value, consent: consent.checked }); });
    };
    f.appendChild(guideBtn); body.appendChild(f); renderStatus();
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
    var guideBtn2 = el('button', 'amr-btn', '📖 شرح الربط التفصيلي (انسخو مع الرمز لـ' + name() + ')'); guideBtn2.type = 'button';
    guideBtn2.onclick = function () { renderGuide(function () { renderLinked(museToken); }); };
    f.append(ta, copy, guideBtn2, done); body.appendChild(f); renderStatus();
  }

  /* ---------- settings: export / unlink / delete ---------- */
  function renderSettings() {
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note', 'الوسيط: ' + (cfg ? cfg.base : '—') + ' · الاسم: ' + name()));
    function action(label, cls, fn) { var b = el('button', 'amr-btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.onclick = fn; f.appendChild(b); return b; }
    action('📖 شرح الربط التفصيلي (نسخ/مشاركة)', '', function () { renderGuide(renderSettings); });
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

  function base64Blob(b64, mime) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], mime ? { type: mime } : undefined);
  }
  function downloadBlob(blob, filename) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  /* ---------- v5.322 attach: many files, device or APEX library ---------- */
  function renderChips() {
    chipBar.textContent = '';
    chipBar.style.display = pendingFiles.length ? 'flex' : 'none';
    pendingFiles.forEach(function (f, i) {
      var chip = el('span', 'amr-chip');
      if (f.type && f.type.indexOf('image/') === 0) {
        var th = el('img'); th.alt = ''; th.src = URL.createObjectURL(f); chip.appendChild(th);
      } else chip.appendChild(el('span', null, mediaKind(f.type, f.name) === 'video' ? '🎬' : mediaKind(f.type, f.name) === 'audio' ? '🎵' : mediaKind(f.type, f.name) === 'pdf' ? '📕' : '📄'));
      chip.appendChild(el('span', null, f.name + ' · ' + formatSize(f.size)));
      var x = el('button', null, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'إزالة ' + f.name);
      x.onclick = function () { pendingFiles.splice(i, 1); renderChips(); };
      chip.appendChild(x); chipBar.appendChild(chip);
    });
    if (pendingFiles.length) {
      var total = pendingFiles.reduce(function (a, f) { return a + f.size; }, 0);
      chipBar.appendChild(el('span', 'amr-chip', pendingFiles.length + ' ملف · ' + formatSize(total)));
    }
  }
  function addFiles(list) {
    var added = 0, rejected = [];
    Array.prototype.forEach.call(list || [], function (f) {
      if (!f) return;
      if (f.size > MAX_FILE) { rejected.push(f.name + ' أكبر من 4MB'); return; }
      if (pendingFiles.length >= 10) { rejected.push('الحد 10 ملفات في المرة'); return; }
      pendingFiles.push(f); added++;
    });
    renderChips();
    if (rejected.length) renderStatus('ما اتضاف: ' + rejected.join('، '));
    else if (added) renderStatus('اتضاف ' + added + ' ملف — اضغط إرسال');
    return added;
  }
  function idbAll(store) {
    return new Promise(function (resolve) {
      var req = indexedDB.open('fariss-uni');
      req.onerror = function () { resolve([]); };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(store)) { resolve([]); return; }
        var rq = db.transaction(store, 'readonly').objectStore(store).getAll();
        rq.onsuccess = function () { resolve(rq.result || []); };
        rq.onerror = function () { resolve([]); };
      };
    });
  }
  function idbGet(store, id) {
    return new Promise(function (resolve) {
      var req = indexedDB.open('fariss-uni');
      req.onerror = function () { resolve(null); };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(store)) { resolve(null); return; }
        var rq = db.transaction(store, 'readonly').objectStore(store).get(id);
        rq.onsuccess = function () { resolve(rq.result || null); };
        rq.onerror = function () { resolve(null); };
      };
    });
  }
  function renderLibraryPicker() {
    foot.style.display = 'none'; chipBar.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note', 'اختر ملفات من مكتبة APEX نفسها — تقدر تختار عدة ملفات سوا، وبعدها ترجع للدردشة وترسلها.'));
    var search = el('input'); search.type = 'text'; search.placeholder = 'ابحث في المكتبة…';
    search.style.cssText = 'width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;background:inherit;color:inherit';
    var list = el('div', 'amr-form'); var chosen = {};
    f.append(search, list);
    var add = el('button', 'amr-btn primary', 'إضافة المختار للدردشة'); add.type = 'button';
    var back = el('button', 'amr-btn', 'رجوع للدردشة'); back.type = 'button';
    back.onclick = function () { render(); renderChips(); };
    f.append(add, back); body.appendChild(f); renderStatus('جارٍ قراءة المكتبة…');
    idbAll('documents').then(function (docs) {
      docs = docs.filter(function (d) { return d && d.blobId; })
        .sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || ''), 'ar'); });
      renderStatus(docs.length ? docs.length + ' ملف في المكتبة' : 'المكتبة فاضية');
      function draw() {
        list.textContent = '';
        var q = search.value.trim().toLowerCase();
        docs.filter(function (d) { return !q || String(d.name || '').toLowerCase().indexOf(q) >= 0; })
          .slice(0, 200).forEach(function (d) {
            var row = el('label', 'amr-librow');
            var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!chosen[d.id];
            cb.onchange = function () { chosen[d.id] = cb.checked ? d : null; if (!cb.checked) delete chosen[d.id]; };
            var mid = el('span');
            mid.append(el('div', null, d.name || 'بدون اسم'),
              el('div', 'amr-note', (d.kind || 'ملف') + (d.size ? ' · ' + formatSize(d.size) : '')));
            row.append(cb, mid); list.appendChild(row);
          });
        if (!list.children.length) list.appendChild(el('div', 'amr-note', 'لا نتائج.'));
      }
      search.oninput = draw; draw();
      add.onclick = function () {
        var sel = Object.keys(chosen).map(function (k) { return chosen[k]; });
        if (!sel.length) { renderStatus('اختر ملفًا واحدًا على الأقل'); return; }
        add.disabled = true; add.textContent = 'جارٍ الإضافة…';
        Promise.all(sel.map(function (d) {
          return idbGet('blobs', d.blobId).then(function (rec) {
            var blob = rec && (rec.blob || rec);
            if (!blob || typeof blob.size !== 'number') return null;
            return new File([blob], d.name || 'apex-library-file', { type: blob.type || d.mime || '' });
          });
        })).then(function (files) {
          var ok = files.filter(Boolean);
          addFiles(ok);
          render(); renderChips();
          if (ok.length < sel.length) renderStatus('اتضاف ' + ok.length + ' من ' + sel.length + ' — الباقي ملفه مفقود من التخزين');
        });
      };
    });
  }
  function compressImage(file) {
    if (!file.type || file.type.indexOf('image/') !== 0 || file.type === 'image/gif' || file.size <= 900 * 1024)
      return Promise.resolve(file);
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement('canvas');
          c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (b) {
            URL.revokeObjectURL(url);
            resolve(b && b.size < file.size ? new File([b], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : file);
          }, 'image/jpeg', 0.82);
        } catch (e) { URL.revokeObjectURL(url); resolve(file); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }
  function fileToB64(file) {
    return compressImage(file).then(function (f) {
      return new Promise(function (resolve, reject) {
        var r = new FileReader();
        r.onload = function () { resolve({ file: f, b64: String(r.result).split(',')[1] || '' }); };
        r.onerror = function () { reject(new Error('تعذّرت قراءة الملف ' + f.name)); };
        r.readAsDataURL(f);
      });
    });
  }
  /* ---------- send: text + several files together, chunked when large ---------- */
  var sending = false;
  function send() {
    if (sending) return;
    var text = input.value.trim();
    if (!text && !pendingFiles.length) return;
    if (text.length > MAX_TEXT) { renderStatus('الرسالة أطول من 20000 حرف'); return; }
    if (!configured()) { renderSetup(); return; }
    sending = true; sendBtn.disabled = true; sendBtn.textContent = 'جارٍ الإرسال…';
    var files = pendingFiles.slice();
    var jobs = files.length ? files.map(function (f, i) { return { file: f, text: i === 0 ? text : '' }; })
                             : [{ file: null, text: text }];
    var doneCount = 0;
    jobs.reduce(function (p, job) {
      return p.then(function () {
        var prep = job.file ? fileToB64(job.file) : Promise.resolve(null);
        return prep.then(function (got) {
          var m = { client_id: (crypto.randomUUID ? crypto.randomUUID() : 'c' + Date.now() + Math.random()),
                    text: job.text || '(ملف)', ts: Date.now(), quote: quoteCtx || null, state: 'queued_offline' };
          if (got) {
            m.attachment_name = got.file.name; m.attachment_b64 = got.b64;
            m.attachment_mime = got.file.type || null; m.attachment_size = got.file.size;
            m.attachment = { name: got.file.name, size: got.file.size, mime: got.file.type || null };
            m.att_has_b64 = true;
          }
          msgs.push(m); saveMsgs(); render();
          return postMessageChunked(m, function (i, n) {
            renderStatus('جارٍ رفع ' + (job.file ? job.file.name : '') + ' — جزء ' + i + '/' + n);
          }).then(function () {
            m.state = 'pending'; doneCount++;
          }).catch(function (e) {
            if (!navigator.onLine && (!m.attachment_b64 || m.attachment_b64.length <= 1200000)) {
              outbox.push(m); save(OUT_KEY, outbox);
              renderStatus('أوفلاين — الرسالة في الانتظار على جهازك');
            } else {
              m.state = 'queued_offline';
              renderStatus('فشل إرسال ' + (job.file ? job.file.name : 'الرسالة') + ': ' + (e.message || e) + ' — الملف لسه مختار، جرّب تاني');
              throw e;
            }
          }).then(function () { saveMsgs(); render(); });
        });
      });
    }, Promise.resolve()).then(function () {
      input.value = ''; pendingFiles = []; quoteCtx = null; renderChips();
      renderStatus(doneCount > 1 ? 'اترسلت ' + doneCount + ' ملفات سوا ✅' : '');
      refreshInbox(); schedulePoll();
    }).catch(function () { /* status already shown; files stay selected for retry */ })
      .then(function () { sending = false; sendBtn.disabled = false; sendBtn.textContent = 'إرسال'; });
  }

  /* ---------- wiring ---------- */
  function open() {
    panel.classList.add('open'); save(SEEN_KEY, Date.now()); render(); renderChips();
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
  fileBtn.onclick = function () {
    openMenu('إرفاق ملفات', [
      { icon: '📱', label: 'من الجهاز (عدة ملفات سوا)', fn: function () { fileInput.click(); } },
      { icon: '📚', label: 'من مكتبة APEX نفسها', fn: renderLibraryPicker }
    ]);
  };
  fileInput.onchange = function () {
    addFiles(fileInput.files);
    fileInput.value = ''; // same file can be chosen again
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
  /* v5.322: the Muse pill is alone and renames itself automatically —
     a slow light check (ETag, ~no data) learns the user's Muse name
     from heartbeat/inbox even while the chat is closed. */
  setInterval(function () {
    if (configured() && navigator.onLine && !document.hidden && !panel.classList.contains('open')) refreshInbox();
  }, 60000);
  if (configured()) flushOutbox(); // deliver anything queued from a previous session
})();
