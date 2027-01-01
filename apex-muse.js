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
 * so exactly one dynamic Muse pill shows. v5.326: the old GitHub/
 * reference panel is deleted entirely (Fariss order) — this clean chat
 * is the only Zolai surface. Phase6's deleted floating «الميزات» button is NOT
 * brought back; features100 (67/69/70 excluded) is untouched.
 */
(function () {
  'use strict';
  var CFG_KEY = 'apex-muse-config', CFG_BAK_KEY = 'apex-muse-config-backup', OUT_KEY = 'apex-muse-outbox',
      MSG_KEY = 'apex-muse-msgs', SEEN_KEY = 'apex-muse-seen',
      AVA_KEY = 'apex-avatars-v1'; // {muse,gemini} data URLs, on-device only, offline
  /* Fariss seed: his Muse is «زولاي». Setup name / Muse heartbeat override
     it for any other user; the pill label is always dynamic. */
  var DEFAULT_NAME = 'Muse'; // v5.331 Fariss: generic name is Muse; «زولاي» only for Fariss (his saved/heartbeat name), each user names their own Muse
  var MAX_FILE = 100 * 1024 * 1024, MAX_TEXT = 20000; // v5.323: 100MB files both ways, chunked + resumable
  /* v5.319 fast check: starts the moment the chat button is pressed.
     v10 Fariss 2026-12-29 «عايز كل 5 ثواني»: inbox checked every 5s
     whenever the app is visible (panel open or closed). Data guard:
     light payload + ETag (304 = headers only, no body), in-flight
     dedupe, stops while hidden, failure backoff 5→10→20→30s cap. */
  var POLL_FAST_MS = 5000, POLL_IDLE_MS = 5000, POLL_BACKOFF_MS = 30000, POLL_BG_MS = 5000; /* v10: 5s visible check, ETag-light, hidden=off, backoff cap 30s */

  /* ---------- pure helpers (unit-tested in Node) ---------- */
  function cleanName(n) {
    return String(n || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 24) || DEFAULT_NAME;
  }
  function museButtonLabel(name, online) {
    return cleanName(name) + (online === false ? ' • تعذر الاتصال' : ''); // v5.416: only failed relay attempt labels offline
  }
  function normalizeBase(url) {
    var u = String(url || '').trim().replace(/\/+$/, '');
    if (!/^https:\/\/[^\s]+$/i.test(u) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(u)) return null;
    return u;
  }
  /* v10 Fariss «الوسيط نفسه ما بيرد من شبكتك»: the relay itself was live
     (health 200) but unreachable/slow from his network on the way to
     workers.dev. Several deployments of the SAME relay on the SAME D1, so
     a mailbox/token works through any of them.
     v10.16 SINGLE-PRIMARY (D1 free-limit respect, Fariss «احترم حدوده»):
     exactly ONE primary door — the Vercel door — is tried first, alone.
     The other doors are fallback ONLY, tried SEQUENTIALLY after the
     primary actually fails (network/429/5xx/stale-route 404), never in a
     parallel race: the old staggered race fired door 2/3/4 whenever the
     primary was merely slow (>4/8/12s on Zain), so one 5s poll could hit
     the same D1 up to four times. A door that just failed cools down for
     DOOR_COOLDOWN_MS (moved to the back of the order, still reachable if
     every other door fails) so a dead primary is not re-burned every poll;
     after the cooldown the primary is probed first again. Auth/other 4xx
     are final: same D1, same verdict on every door — retrying elsewhere
     only burns rows. Identity (box/token/register intent) never changes
     per door, so fallback cannot create orphan boxes. */
  var RELAY_BASES = [
    'https://apex-relay-door.vercel.app',
    'https://apex-relay.pages.dev',
    'https://apex-muse-relay.apex-fariss.workers.dev',
    'https://apex-relay.apex-fariss.workers.dev'
  ];
  var DOOR_COOLDOWN_MS = 60000;
  function relayBases(preferred) {
    var p = normalizeBase(preferred);
    if (!p) return RELAY_BASES.slice();
    if (RELAY_BASES.indexOf(p) === -1) return [p]; /* user's own custom relay: respect it alone */
    /* known bases always try the Vercel door FIRST (non-Cloudflare,
       Zain-reachable), even when cfg/intent saved a workers.dev base —
       same relay, same D1. */
    return RELAY_BASES.slice();
  }
  /* Is this failure the DOOR's fault (try next door) or the request's
     verdict (final)? Network/no-status, 429, 5xx and stale-deployment
     404/405/501 move on; everything else (401/403/400/422...) is final. */
  function doorRetryable(status) {
    return !status || status === 429 || status >= 500 ||
      status === 404 || status === 405 || status === 501;
  }
  /* Sequential attempt order: primary first, fallbacks in listed order,
     cooling doors last (original relative order kept). A single custom
     base is always alone. Pure: failedAt = {base: ts}. */
  function doorOrder(preferred, failedAt, now) {
    var bases = relayBases(preferred);
    if (bases.length < 2) return bases;
    now = now || Date.now(); failedAt = failedAt || {};
    var fresh = [], cooling = [];
    bases.forEach(function (b) {
      if (failedAt[b] && now - failedAt[b] < DOOR_COOLDOWN_MS) cooling.push(b);
      else fresh.push(b);
    });
    return fresh.concat(cooling);
  }
  /* Structural relay fix: one device = one fixed box. The register
     identity (key + locally generated tokens) is created once and
     persisted BEFORE sending; retries reuse it, so the relay maps
     every attempt to the same box instead of orphaning new boxes. */
  function boxDiagText(d) {
    d = d || {};
    return 'تشخيص الربط: بيلد ' + (d.build || '—') + ' · صندوق ' + (d.box_fp || 'غير معروف بعد') +
      ' · الوسيط ' + (d.base || '—') + ' · Muse ' + (d.linked === true ? 'مربوط' : d.linked === false ? 'غير مربوط بهذا الصندوق' : 'غير مؤكد') +
      (d.online === true ? ' · متصل الآن' : '') +
      ' · آخر طلب ' + (d.last_path || '—') + ' ← ' + (d.last_status || '—') +
      (d.last_error ? ' (' + d.last_error + ')' : '') +
      (d.last_ok ? ' · آخر نجاح ' + new Date(d.last_ok).toLocaleTimeString('ar') : '');
  }
  function registerBlocked(cfg) { return !!(cfg && cfg.token); }
  function stateLabel(state, name, linked) {
    if (state === 'queued_offline') return 'في الانتظار على جهازك — تُرسل عند عودة النت';
    if (state === 'uploading') return 'جارٍ الرفع…';
    /* v5.414 orphan fix: pending in a mailbox Muse never linked to is NOT
       «waiting for Muse» — nobody can see it. Say so honestly. */
    if ((state === 'pending' || state === 'claimed') && linked === false)
      return 'وصلت الوسيط — لكن ' + cleanName(name) + ' لم يُربط بهذا الصندوق بعد، لن يرد حتى يصله كود الربط';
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
    return 'Muse لم يتصل بهذا الصندوق بعد — الربط غير مكتمل';
  }
  /* Server rows come in two shapes: relay-core (reply:{text,ts}) and the
     Cloudflare worker (reply_text/reply_b64). Normalize both. Local queued
     rows (not yet on server) survive the merge, keyed by client_id. */
  function normalizeMsg(m) {
    var reply = null;
    if (m.reply && (m.reply.text || m.reply.attachment || m.reply.b64)) reply = { text: m.reply.text || '', ts: m.reply.ts || null, b64: m.reply.b64 || null, has_b64: !!(m.reply.b64 || m.reply.has_b64), att_name: m.reply.att_name || (m.reply.attachment && m.reply.attachment.name) || null, att_mime: m.reply.att_mime || (m.reply.attachment && m.reply.attachment.mime) || null };
    else if (m.reply_text || m.reply_b64 || m.reply_has_b64 || m.reply_parts) reply = { text: m.reply_text || '', ts: null, b64: m.reply_b64 || null, has_b64: !!(m.reply_b64 || m.reply_has_b64 || m.reply_parts), att_name: m.reply_name || m.reply_att_name || null, att_mime: m.reply_mime || m.reply_att_mime || null, att_size: m.reply_size || null, parts: m.reply_parts || null, quote: m.reply_quote || null };
    return {
      id: m.id || null, client_id: m.client_id, text: m.text || '',
      attachment_name: m.attachment_name || (m.attachment && m.attachment.name) || null,
      attachment_b64: m.attachment_b64 || null,
      attachment_mime: m.attachment_mime || m.att_mime || (m.attachment && m.attachment.mime) || null,
      attachment_size: m.attachment_size || m.att_size || (m.attachment && m.attachment.size) || null,
      att_has_b64: !!(m.attachment_b64 || m.att_has_b64),
      att_parts: m.att_parts || m.attachment_parts || null,
      state: m.state || 'pending', reply: reply, ts: m.ts || null,
      edited: !!m.edited, pinned: !!m.pinned, quote: m.quote || null,
      reply_edited: !!m.reply_edited, reply_pinned: !!m.reply_pinned,
      /* v5.333 Fariss: internal feature tasks NEVER appear in chat */
      internal: !!(m.internal || /^feat-/.test(String(m.client_id || '')) || /^\[مهمة ميزة/.test(String(m.text || '')))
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
        m.reply_edited = old.reply_edited; m.reply_pinned = old.reply_pinned; m.internal = !!(m.internal || old.internal);
        if (old.edited) m.text = old.text; }
      byClient[m.client_id] = m; out.push(m);
    });
    (local || []).forEach(function (m) { if (!byClient[m.client_id] && m.state === 'queued_offline') out.push(normalizeMsg(m)); });
    return out.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
  }

  function isInternalMsg(m) { return !!(m && (m.internal || /^feat-/.test(String(m.client_id || '')) || /^\[مهمة ميزة/.test(String(m.text || '')))); }
  function visibleMsgs(list) { return (list || []).filter(function (m) { return !isInternalMsg(m); }); }
  /* v10 Fariss 2026-12-30: banner said «تعذر الوصول للوسيط» while his
     messages were in fact arriving on slow Zain. Honest states only:
     slow-but-alive (a relay answer landed <90s ago) vs truly unreachable,
     always with the visible seconds until the next automatic retry. */
  function relayStatusText(st, now) {
    st = st || {}; now = now || Date.now();
    var retry = st.nextRetryAt && st.nextRetryAt > now
      ? ' · إعادة المحاولة بعد ' + Math.max(1, Math.ceil((st.nextRetryAt - now) / 1000)) + 'ث' : '';
    if (st.reachable === false)
      return 'تعذّر الوصول للوسيط — رسائلك محفوظة وتُرسل تلقائيًا' + retry;
    if (st.failStreak > 0 && st.lastOkAt && now - st.lastOkAt < 90000)
      return 'اتصال بطيء بالوسيط — آخر وصول قبل ' + Math.max(1, Math.round((now - st.lastOkAt) / 1000)) + 'ث، رسائلك محفوظة' + retry;
    if (st.failStreak > 0)
      return 'بنحاول نوصل للوسيط — رسائلك محفوظة وتُرسل تلقائيًا' + retry;
    return '';
  }
  function pollDelay(list, failures) {
    /* v10 Fariss «كل 5 ثواني»: fixed 5s cadence; failures back off
       5→10→20→30s (data guard on a dead route), success resets to 5s. */
    if (failures > 0) return Math.min(POLL_BACKOFF_MS, POLL_FAST_MS * Math.pow(2, Math.min(failures - 1, 3)));
    return POLL_FAST_MS;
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
  /* v5.362 Fariss: «عند ارسال ملف الي زولاي لتوليد كل شئ يصلو الملف مرة
     واحدة فقط عشان ما يستهلك نت المرة الجاية ولمن المرة الجاية تجي ما
     يمش لي الملف اي حاجة يعرفو بيها بس» — a file is uploaded ONCE; every
     later task/chat send of the same content carries only this light
     fingerprint reference and the relay resolves it to the stored copy.
     Full SHA-256 up to 64MB; above that a sampled fingerprint (size +
     head/middle/tail) so a 100MB file never loads whole into memory. */
  var FILE_REF_FULL_MAX = 64 * 1024 * 1024, FILE_REF_SAMPLE = 2 * 1024 * 1024;
  function fingerprintPlan(size) {
    size = Number(size) || 0;
    if (size <= FILE_REF_FULL_MAX) return { mode: 'full', ranges: [[0, size]] };
    var mid = Math.floor(size / 2) - Math.floor(FILE_REF_SAMPLE / 2);
    return { mode: 'sample', ranges: [[0, FILE_REF_SAMPLE], [mid, mid + FILE_REF_SAMPLE], [size - FILE_REF_SAMPLE, size]] };
  }
  /* v5.386 visual board reference (Fariss: «بتقدر تخلي ابيكس يرسل ليك
     ملفات»): a second, independent attachment on PPT tasks. Same
     once-only mechanism as source files: first send carries the small
     reference inline (reference_b64, <=80KB, no chunks), later sends
     carry only reference_sha + reference_ref_only=true (zero bytes).
     Relay contract: unknown reference sha -> 409
     {error:'reference_ref_not_found'} -> client resends ONCE with the
     full reference on the same task. */
  function referencePlan(sha, known, name, mime, size) {
    return { reference_name: name || 'apex-board-reference.jpg',
             reference_mime: mime || 'image/jpeg',
             reference_size: Number(size) || null,
             reference_sha: sha || null,
             reference_ref_only: !!(sha && known),
             reference_b64: null };
  }
  function fileRefMarker(sha, name, size, refOnly) {
    return '[APEX-FILE' + (refOnly ? '-REF' : '') + ' sha256=' + sha + ' name="' +
      String(name || 'file').replace(/"/g, '') + '" size=' + (Number(size) || 0) + ']';
  }
  function formatSize(bytes) {
    var n = Number(bytes) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function b64Bytes(b64) { var l = String(b64 || '').length; return Math.floor(l * 3 / 4); }
  var CHUNK_CHARS = 700000;
  var CHUNK_BYTES = 525000; // binary slice -> exactly 700000 base64 chars
  function chunkPlan(b64) {
    var str = String(b64 || ''), parts = [];
    for (var i = 0; i < str.length; i += CHUNK_CHARS) parts.push(str.slice(i, i + CHUNK_CHARS));
    return parts;
  }
  function uploadParts(size) { return Math.max(1, Math.ceil((Number(size) || 0) / CHUNK_BYTES)); }
  function missingParts(total, received) {
    var have = {}; (received || []).forEach(function (i) { have[i] = true; });
    var out = []; for (var i = 0; i < total; i++) if (!have[i]) out.push(i);
    return out;
  }
  function progressPct(done, total) { return total ? Math.min(100, Math.floor(done * 100 / total)) : 100; }
  /* v5.323 avatar: deterministic gradient from the Muse's own name, so
     each user's Muse (Fariss's «زولاي» or any other) gets its own avatar
     with zero downloads and full offline support. */
  function avatarHue(n) {
    var h = 0, str = cleanName(n);
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return h;
  }
  function avatarGradient(n) {
    var h = avatarHue(n);
    return 'linear-gradient(145deg,hsl(' + h + ',72%,52%),hsl(' + ((h + 70) % 360) + ',78%,42%))';
  }
  /* v5.326 avatar photo (Fariss: «ما بقدر اضيف صورة للايقونة او الافتار»):
     gallery pick -> centre square crop -> small JPEG data URL saved
     on-device only (localStorage), so it works fully offline. */
  function validAvatar(v) {
    return typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 400000;
  }
  function avatarCropPlan(w, h, size) {
    w = Math.max(1, Math.round(Number(w) || 1)); h = Math.max(1, Math.round(Number(h) || 1));
    var side = Math.min(w, h);
    return { sx: Math.round((w - side) / 2), sy: Math.round((h - side) / 2),
             side: side, out: Math.max(64, Math.min(256, Math.round(Number(size) || 256))) };
  }

  /* v5.328 gallery decode (Fariss screenshot: «تعذر قراءة الصورة»): the old
     single path (full-size Image from a blob URL, input removed first)
     fails on real gallery photos — huge camera images OOM on full decode,
     HEIC/AVIF/WebP often arrive with empty or wrong MIME from Android
     pickers, and some content URIs die when the input leaves the DOM.
     sniffImageMime reads the magic bytes so the blob can be re-wrapped
     with its true type before decoding. */
  function sniffImageMime(b) {
    if (!b || b.length < 4) return null;
    var s = function (i, n) { var t = ''; for (var j = 0; j < n; j++) t += String.fromCharCode(b[i + j] || 0); return t; };
    if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
    if (b[0] === 0x89 && s(1, 3) === 'PNG') return 'image/png';
    if (s(0, 4) === 'GIF8') return 'image/gif';
    if (s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') return 'image/webp';
    if (s(0, 2) === 'BM') return 'image/bmp';
    if (s(4, 4) === 'ftyp') {
      var brand = s(8, 4);
      if (/^(heic|heix|hevc|heim|heis|hevm|hevs|mif1|mif2|msf1)$/.test(brand)) return 'image/heic';
      if (/^(avif|avis)$/.test(brand)) return 'image/avif';
    }
    var head = s(0, Math.min(256, b.length)).replace(/^\s+/, '');
    if (head.indexOf('<svg') === 0 || (head.indexOf('<?xml') === 0 && head.indexOf('<svg') > 0)) return 'image/svg+xml';
    return null;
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
  var api = { sniffMime: sniffMime, cleanName: cleanName, museButtonLabel: museButtonLabel, normalizeBase: normalizeBase, relayBases: relayBases, RELAY_BASES: RELAY_BASES, doorOrder: doorOrder, doorRetryable: doorRetryable, DOOR_COOLDOWN_MS: DOOR_COOLDOWN_MS,
              stateLabel: stateLabel, lastSeenLabel: lastSeenLabel, mergeMessages: mergeMessages, pollDelay: pollDelay,
              normalizeMsg: normalizeMsg, relayStatusText: relayStatusText, isInternalMsg: isInternalMsg, visibleMsgs: visibleMsgs, formatSize: formatSize, chunkPlan: chunkPlan, mediaKind: mediaKind, DEFAULT_NAME: DEFAULT_NAME,
              MAX_FILE: MAX_FILE, CHUNK_BYTES: CHUNK_BYTES, uploadParts: uploadParts, missingParts: missingParts, progressPct: progressPct, avatarHue: avatarHue, avatarGradient: avatarGradient, validAvatar: validAvatar, avatarCropPlan: avatarCropPlan, sniffImageMime: sniffImageMime, fingerprintPlan: fingerprintPlan, fileRefMarker: fileRefMarker, FILE_REF_FULL_MAX: FILE_REF_FULL_MAX, referencePlan: referencePlan, boxDiagText: boxDiagText, registerBlocked: registerBlocked };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  if (typeof window === 'undefined' || !window.document) return;
  window.ApexMuseRelay = api;

  /* ---------- storage ---------- */
  function load(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* quota: chat still works in-memory */ } }
  var cfg = load(CFG_KEY, null);            // {base, token, name} — apex token only, on-device
  var outbox = load(OUT_KEY, []);           // queued offline messages
  var relayReachable = null; // v5.416: null=unknown; true/false only from real relay attempts
  var doorFailedAt = {}; // v10.16 single-primary: {base: ts} failed-door cooldown, see doorOrder
  var relayFailStreak = 0; // v10: declare unreachable only after 3 consecutive failures AND no relay answer for 90s (slow Zain answers late, not never)
  var lastRelayOkAt = (load('apex-muse-diag-v1', {}) || {}).last_ok || 0;
  var nextRetryAt = 0, retryTickTimer = null;
  function markRelayOk() {
    relayReachable = true; relayFailStreak = 0; lastRelayOkAt = Date.now();
    if (retryTickTimer) { clearInterval(retryTickTimer); retryTickTimer = null; }
  }
  function markRelayFail() {
    relayFailStreak++;
    if (relayFailStreak >= 3 && Date.now() - lastRelayOkAt >= 90000) relayReachable = false;
    else if (relayReachable === false && Date.now() - lastRelayOkAt < 90000) relayReachable = null;
  }
  function armRetryCountdown() {
    if (retryTickTimer) return;
    retryTickTimer = setInterval(function () {
      if (relayReachable === true && !relayFailStreak) { clearInterval(retryTickTimer); retryTickTimer = null; return; }
      renderStatus();
    }, 1000);
  }
  try { window.addEventListener('online', function () { relayFailStreak = 0; if (relayReachable === false) relayReachable = null; }); } catch (e) {}
  var outboxRetryTimer = null;
  var msgs = load(MSG_KEY, []);             // local cache for instant/offline render
  var museOnline = null, museLinked = null, lastMuseTs = null, pollTimer = null, pendingFiles = [], quoteCtx = null, selectMode = false, selected = {},
      inboxEtag = null, pollFailures = 0, refreshing = false, authError = 0, lastDiag = load('apex-muse-diag-v1', {}); /* v5.405 401/403 shown, never silent */

  function name() { return cleanName(cfg && cfg.name); }
  function noteDiag(path, base, status, error) {
    lastDiag = { ts: Date.now(), last_path: path, base: String(base || '').replace('https://', ''),
      last_status: status, last_error: error || null,
      last_ok: (!error && status && status < 400) ? Date.now() : (lastDiag && lastDiag.last_ok) || null };
    save('apex-muse-diag-v1', lastDiag);
  }
  function adoptBoxIdentity(j) {
    if (j && cfg && (j.box_fp || j.box_id) && (cfg.box_fp !== j.box_fp || cfg.box_id !== j.box_id)) {
      cfg.box_id = j.box_id || cfg.box_id || null; cfg.box_fp = j.box_fp || cfg.box_fp || null; save(CFG_KEY, cfg);
    }
  }
  function diagText() {
    var build = null;
    try { var m = document.querySelector('meta[name="apex-build"]'); build = m && m.content; } catch (e) {}
    return boxDiagText({ build: build, box_fp: cfg && cfg.box_fp, base: (cfg && cfg.base || '').replace('https://', ''),
      linked: museLinked, online: museOnline, last_path: lastDiag.last_path,
      last_status: lastDiag.last_status, last_error: lastDiag.last_error, last_ok: lastDiag.last_ok });
  }
  function configured() { return !!(cfg && cfg.base && cfg.token); }

  /* ---------- v5.326 avatar photos: Muse + Gemini, gallery, offline ---------- */
  function avatars() { var a = load(AVA_KEY, {}); return (a && typeof a === 'object') ? a : {}; }
  function avatarPhoto(kind) { var v = avatars()[kind]; return validAvatar(v) ? v : null; }
  function applyAvatar(elm, kind, letter, gradient) {
    if (!elm) return;
    var photo = avatarPhoto(kind);
    /* v5.353: no DOM writes when nothing changed (poll re-renders) */
    var avKey = kind + '|' + (photo ? photo.length + ':' + photo.slice(-24) : letter + '|' + gradient);
    if (elm.dataset && elm.dataset.amrAva === avKey) return;
    if (elm.dataset) elm.dataset.amrAva = avKey;
    if (photo) {
      elm.textContent = '';
      elm.style.background = 'center/cover no-repeat url("' + photo + '")';
    } else {
      elm.textContent = letter;
      elm.style.background = gradient;
    }
  }
  function saveAvatar(kind, dataUrl) {
    var a = avatars();
    if (dataUrl) a[kind] = dataUrl; else delete a[kind];
    try { localStorage.setItem(AVA_KEY, JSON.stringify(a)); } catch (e) { return false; }
    var ok = (avatars()[kind] || null) === (dataUrl || null);
    if (ok) {
      try { window.dispatchEvent(new CustomEvent('apex-avatar-changed', { detail: { kind: kind } })); } catch (e) {}
    }
    return ok;
  }

  /* v5.328 multi-path gallery decoder: re-wrap with sniffed MIME, decode
     DOWNSCALED via createImageBitmap (no full-size OOM, EXIF orientation
     honoured, platform HEIC/AVIF codecs used when present), then plain
     bitmap, then Image+objectURL, then FileReader data URL. Resolves
     {src,w,h,close}; rejects with err.format naming the real format. */
  function decodeGalleryImage(file, maxDim) {
    maxDim = maxDim || 512;
    function imgFromSrc(src, revoke) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { resolve({ src: img, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height, close: function () { if (revoke) URL.revokeObjectURL(src); } }); };
        img.onerror = function () { if (revoke) URL.revokeObjectURL(src); reject(new Error('img')); };
        img.src = src;
      });
    }
    return file.slice(0, 512).arrayBuffer().then(function (buf) {
      var mime = sniffImageMime(new Uint8Array(buf));
      var blob = (mime && file.type !== mime) ? new Blob([file], { type: mime }) : file;
      var attempts = [];
      if (typeof createImageBitmap === 'function') {
        attempts.push(function () {
          return createImageBitmap(blob, { imageOrientation: 'from-image', resizeWidth: maxDim, resizeQuality: 'high' })
            .then(function (bm) { return { src: bm, w: bm.width, h: bm.height, close: function () { if (bm.close) bm.close(); } }; });
        });
        attempts.push(function () {
          return createImageBitmap(blob, { imageOrientation: 'from-image' })
            .then(function (bm) { return { src: bm, w: bm.width, h: bm.height, close: function () { if (bm.close) bm.close(); } }; });
        });
      }
      attempts.push(function () { return imgFromSrc(URL.createObjectURL(blob), true); });
      attempts.push(function () {
        return new Promise(function (resolve, reject) {
          var r = new FileReader();
          r.onload = function () {
            var url = String(r.result || '');
            if (mime) url = url.replace(/^data:[^;,]*/, 'data:' + mime);
            imgFromSrc(url, false).then(resolve, reject);
          };
          r.onerror = function () { reject(new Error('reader')); };
          r.readAsDataURL(blob);
        });
      });
      var chain = Promise.reject(new Error('start'));
      attempts.forEach(function (fn) { chain = chain.catch(fn); });
      return chain.catch(function () {
        var e = new Error('unreadable'); e.format = mime ? mime.replace('image/', '').toUpperCase() : '';
        throw e;
      });
    });
  }
  function galleryError(e) {
    alert('تعذر قراءة الصورة' + (e && e.format ? ' (' + e.format + ')' : '') + '، جرّب صورة أخرى');
  }
  function pickAvatar(kind, done) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*,.heic,.heif,.avif,.webp,.bmp';
    inp.setAttribute('aria-label', 'اختيار صورة أفاتار من المعرض');
    /* Not display:none — some Android gallery pickers refuse hidden inputs. */
    /* v5.327: 1px/pointer-events:none inputs are refused by some Android gallery pickers (Fariss: icon not editable) — keep a real rendered input. */
    inp.style.cssText = 'position:fixed;inset:auto 12px 12px auto;width:52px;height:52px;opacity:.01;z-index:2147483647';
    document.body.appendChild(inp);
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) { inp.remove(); return; }
      /* v5.328: keep the input in the DOM until decoding finishes — some
         Android content URIs die the moment the input is removed. */
      decodeGalleryImage(f, 512).then(function (d) {
        inp.remove();
        var tries = [[256, 0.82], [192, 0.72], [128, 0.6]], saved = false;
        for (var i = 0; i < tries.length && !saved; i++) {
          var plan = avatarCropPlan(d.w, d.h, tries[i][0]);
          var c = document.createElement('canvas'); c.width = plan.out; c.height = plan.out;
          var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, plan.out, plan.out);
          cx.drawImage(d.src, plan.sx, plan.sy, plan.side, plan.side, 0, 0, plan.out, plan.out);
          saved = saveAvatar(kind, c.toDataURL('image/jpeg', tries[i][1]));
        }
        d.close();
        if (!saved) { alert('مساحة الحفظ المحلية ممتلئة، جرّب صورة أصغر'); return; }
        renderStatus('تم حفظ صورة الأفاتار على جهازك');
        if (done) done();
      }).catch(function (e) { inp.remove(); galleryError(e); });
    };
    inp.click();
  }

  /* ---------- relay calls (mailbox only; no AI endpoint exists here) ---------- */
  /* v5.351 Fariss: generation (video/mind map) died with raw
     "Failed to fetch" on any momentary network drop — call() had NO
     retry and NO timeout, so one failed chunk/poll killed the whole
     job. Now: per-attempt timeout + backoff retries on network errors
     and 5xx/429; 4xx (auth/limits) still fail fast and honestly. All
     relay writes here are idempotent (duplicate head, INSERT OR
     REPLACE chunks), so retrying is safe. */
  function countRelayBytes(txt, dir) {
    try {
      if (!txt) return;
      var bytes = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(txt).length : txt.length;
      var d = new Date();
      var k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      var u = JSON.parse(localStorage.getItem('apex-data-usage-v1') || '{}');
      if (!u.days) u.days = {};
      if (!u.days[k]) u.days[k] = { relay: 0, relay_up: 0, relay_down: 0 };
      u.days[k].relay = (u.days[k].relay || 0) + bytes;
      if (dir === 'up') u.days[k].relay_up = (u.days[k].relay_up || 0) + bytes;
      else u.days[k].relay_down = (u.days[k].relay_down || 0) + bytes;
      var keys = Object.keys(u.days).sort();
      while (keys.length > 31) delete u.days[keys.shift()];
      localStorage.setItem('apex-data-usage-v1', JSON.stringify(u));
    } catch (e) {
    }
  }
  function callOnce(path, opts) {
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, opts.timeoutMs || 60000) : null;
    if (ctl && opts.signal) { // caller abort cancels this door too
      if (opts.signal.aborted) { try { ctl.abort(); } catch (e) {} }
      else opts.signal.addEventListener('abort', function () { try { ctl.abort(); } catch (e) {} }, { once: true });
    }
    if (opts.body) countRelayBytes(JSON.stringify(opts.body), 'up');
    /* v5.409 Fariss «الكود ما بظهر / Cannot read properties of null
       (reading 'base')»: snapshot base/token at call start (explicit
       opts win). Register/redeem no longer mutate global cfg before
       success, and a retry after cfg was cleared can never read
       null.base — the token screen always renders on success. */
    var snapBase = opts.base || (cfg && cfg.base);
    var snapToken = ('token' in opts) ? opts.token : (cfg && cfg.token);
    if (!snapBase) return Promise.reject(new Error('رابط الوسيط غير مضبوط — أعد الربط'));
    return fetch(snapBase + path, {
      method: opts.method || 'GET',
      headers: Object.assign(opts.body ? { 'content-type': 'application/json' } : {},
        snapToken ? { authorization: 'Bearer ' + snapToken } : {}, opts.headers || {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      noteDiag(path, snapBase, r.status, r.ok || r.status === 304 ? null : 'http_' + r.status);
      markRelayOk(); // any HTTP response proves relay reachable
      /* v5.378 Fariss: timer used to clear at headers, so a huge/slow
         body read hung forever (generation reply never received).
         Timeout now covers the whole body. */
      if (r.status === 304) { if (timer) clearTimeout(timer); return { notModified: true }; }
      var etag = r.headers && r.headers.get ? r.headers.get('etag') : null;
      return r.text().then(function (txt) {
        countRelayBytes(txt, 'down');
        try { return JSON.parse(txt || '{}'); } catch (e) { return {}; }
      }).then(function (j) {
        if (timer) clearTimeout(timer);
        if (!r.ok && r.status !== 409) { var e = new Error(j.error || ('http_' + r.status)); e.status = r.status; e.message_ar = j.message_ar || null; e.retry_after_seconds = j.retry_after_seconds || null; e.limit = j.limit || null; throw e; }
        if (etag) j.__etag = etag;
        return j;
      });
    }, function (e) { noteDiag(path, snapBase, 'شبكة', String((e && e.name) || 'fetch_failed')); if (timer) clearTimeout(timer); if (!opts.noStreak) markRelayFail(); throw e; });
  }
  /* v10.16 SINGLE-PRIMARY door call (replaces the staggered parallel
     race): the Vercel primary is tried ALONE first; a fallback door is
     contacted only after the previous door actually failed, one at a
     time, so one poll/send can never hit the shared D1 through several
     doors at once. Failed doors cool down (doorOrder) instead of being
     re-burned every 5s poll. Auth/other 4xx are final (same D1 verdict
     everywhere). Per-address diagnosis is kept for honest banners. */
  function doorCall(path, opts) {
    opts = opts || {};
    var bases = doorOrder(opts.base || (cfg && cfg.base), doorFailedAt, Date.now());
    var diag = [], httpErrors = [];
    function attempt(i) {
      var b = bases[i];
      var t0 = Date.now();
      return callOnce(path, Object.assign({}, opts, { base: b, noStreak: true })).then(function (j) {
        delete doorFailedAt[b];
        markRelayOk();
        if (cfg && RELAY_BASES.indexOf(b) !== -1 && cfg.base !== b) { cfg.base = b; save(CFG_KEY, cfg); }
        if (j && typeof j === 'object') j.__base = b;
        return j;
      }).catch(function (e) {
        var secs = Math.round((Date.now() - t0) / 1000);
        if (e && e.status) diag.push(b.replace('https://', '') + ': HTTP ' + e.status);
        else diag.push(b.replace('https://', '') + ': ' + (secs >= 20 ? 'مهلة' : 'ما وصل') + ' ' + secs + 'ث');
        if (!doorRetryable(e && e.status)) {
          /* explicit refusal: relay answered, request verdict is final */
          markRelayOk();
          e.diag = 'الوسيط ردّ لكن رفض الطلب (' + e.status + ') — ' + diag.join(' · ');
          throw e;
        }
        doorFailedAt[b] = Date.now();
        if (e && e.status) httpErrors.push(e);
        if (i + 1 < bases.length) return attempt(i + 1);
        if (httpErrors.length) {
          markRelayOk();
          var rank = function (st) { return st === 429 ? 0 : st >= 500 ? 1 : 2; };
          httpErrors.sort(function (a, b2) { return rank(a.status) - rank(b2.status); });
          var he = httpErrors[0];
          he.diag = 'الوسيط ردّ لكن رفض الطلب (' + he.status + ') — ' + diag.join(' · ');
          throw he;
        }
        /* one fully-failed door sequence = one failure, not four: banner
           only after 3 consecutive failures, cleared by any success */
        markRelayFail();
        var ne = new Error('network'); ne.code = 'network';
        ne.diag = diag.join(' · ') + ' — ولا عنوان من عناوين الوسيط ردّ من شبكتك';
        throw ne;
      });
    }
    return attempt(0);
  }
  function call(path, opts) {
    opts = opts || {};
    function run(o) {
      var tries = o.tries || 5, attempt = 0;
      function go() {
        attempt++;
        return callOnce(path, o).then(function (j) {
          if (j && typeof j === 'object') j.__base = o.base || (cfg && cfg.base);
          return j;
        }).catch(function (e) {
          var status = e && e.status;
          var retryable = !status || status >= 500 || (status === 429 && !o.noRetry429);
          if (!status && o.failFastNetwork) retryable = false; /* dead route: switch base now, don't burn 3x30s */
          /* v10.16: with fallback doors available, a door failure
             (429/5xx/stale route) moves to the NEXT door at once instead
             of retrying the same door up to 5x against the shared D1 */
          if (status && o.failFastDoor && doorRetryable(status)) retryable = false;
          if (!retryable || attempt >= tries) {
            if (!status) { var ne = new Error('انقطع الاتصال بالشبكة أثناء الإرسال — تأكد من النت وأعد المحاولة، وسيُستأنف الرفع من حيث وقف'); ne.code = 'network'; ne.cause = e; throw ne; }
            throw e;
          }
          var wait = Math.min(15000, 1000 * Math.pow(2, attempt - 1)) + Math.random() * 500;
          return new Promise(function (r) { setTimeout(r, wait); }).then(go);
        });
      }
      return go();
    }
    /* v10.16 single-primary, sequential fallback (see doorOrder). An
       explicit base with noFallback is respected ALONE — register relies
       on this to rotate doors across its spaced attempts with the SAME
       persisted intent identity (previously tryBase silently replaced
       the rotated base with bases0[0], so rotation never happened and a
       dead primary meant register could never fall back). */
    var bases0 = (opts.noFallback && opts.base)
      ? [normalizeBase(opts.base) || opts.base]
      : doorOrder(opts.base || (cfg && cfg.base), doorFailedAt, Date.now());
    if (bases0.length > 1 && !opts.noFallback)
      opts = Object.assign({}, opts, { failFastNetwork: true, failFastDoor: true });
    function tryBase(i) {
      var o = Object.assign({}, opts, { base: bases0[i] });
      return run(o).then(function (j) {
        delete doorFailedAt[bases0[i]];
        if (cfg && RELAY_BASES.indexOf(cfg.base) !== -1 && cfg.base !== bases0[i]) { cfg.base = bases0[i]; save(CFG_KEY, cfg); }
        return j;
      }).catch(function (e) {
        /* a door failure (network/429/5xx/stale route) moves to the next
           deployment of the same relay, sequentially. Auth/other 4xx
           stay final (same D1 verdict on every door). */
        var retryDoor = e && (e.code === 'network' || doorRetryable(e.status));
        if (retryDoor && bases0.length > 1) doorFailedAt[bases0[i]] = Date.now();
        if (!retryDoor || opts.noFallback || i + 1 >= bases0.length) throw e;
        return tryBase(i + 1);
      });
    }
    return tryBase(0);
  }
  /* Health probe with an explicit timeout (was: no timeout, could hang
     forever on a blackholed route and the diagnosis never arrived). */
  function healthCheck(base, timeoutMs) {
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, timeoutMs || 10000) : null;
    return fetch(base + '/health', { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (timer) clearTimeout(timer); if (r && r.ok) markRelayOk(); return r; },
            function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  /* v10.16: health diagnosis probes doors SEQUENTIALLY and stops at the
     first answer (was Promise.all over every door at once). */
  function healthFirst(preferred) {
    var bases = doorOrder(preferred, doorFailedAt, Date.now());
    function go(i) {
      if (i >= bases.length) return Promise.resolve(false);
      return healthCheck(bases[i], 6000).then(function (r) {
        if (r && r.ok) { delete doorFailedAt[bases[i]]; return true; }
        doorFailedAt[bases[i]] = Date.now(); return go(i + 1);
      }).catch(function () { doorFailedAt[bases[i]] = Date.now(); return go(i + 1); });
    }
    return go(0);
  }
  function wireBody(m) {
    var body = {};
    Object.keys(m || {}).forEach(function (k) { if (k.charAt(0) !== '_') body[k] = m[k]; });
    return body;
  }
  /* v5.386: every message-create branch (light source reference, full
     inline, chunked head) flows through postMessage, so the reference
     fields ride all of them and the 409 reference_ref_not_found retry
     (resend once with the full reference, same client_id/task) lives
     in exactly one place. callOnce returns 409 bodies as objects. */
  function postMessage(m) {
    /* v10.16 single-primary: small bodies go through doorCall (primary
       alone, sequential fallback only on failure, 20s cap per door,
       failed-door cooldown so a dead primary costs one timeout a minute,
       not one per send). Server dedupes by client_id, so a fallback
       landing after a lost response is still one message. Big inline
       attachments keep call() so a file is never uploaded twice. */
    var body0 = wireBody(m);
    var small = JSON.stringify(body0).length < 200000;
    var first = small
      ? doorCall('/v1/apex/messages', { method: 'POST', body: body0, timeoutMs: 20000 })
      : call('/v1/apex/messages', { method: 'POST', body: body0 });
    return first.then(function (r) {
      if (r && r.error === 'reference_ref_not_found' && m.reference_ref_only && m._referenceBlob && !m._referenceRetried) {
        m._referenceRetried = true;
        return blobToB64(m._referenceBlob).then(function (b64) {
          m.reference_b64 = b64; m.reference_ref_only = false;
          return call('/v1/apex/messages', { method: 'POST', body: wireBody(m) });
        }).then(function (r2) {
          if (r2 && !r2.error && m.reference_sha)
            rememberFileRef(m.reference_sha, m.reference_name, m.reference_size);
          return r2;
        });
      }
      /* file_ref_not_found still proves the relay saw the reference;
         if it did not store it, the 409 reference retry covers us. */
      if (r && (!r.error || r.error === 'file_ref_not_found') && m.reference_b64 && m.reference_sha)
        rememberFileRef(m.reference_sha, m.reference_name, m.reference_size);
      return r;
    });
  }
  /* Prepare reference_* fields for a task: fingerprint first; known
     content -> reference-only (zero bytes); new content -> full inline
     once. Failure here never blocks the task itself. */
  function prepareReference(ref) {
    if (!ref || !ref.blob) return Promise.resolve(null);
    return fileFingerprint(ref.blob).then(function (sha) {
      var fields = referencePlan(sha, sha ? knownFileRef(sha) : false,
        ref.name, ref.mime || ref.blob.type, ref.blob.size);
      fields._referenceBlob = ref.blob;
      if (fields.reference_ref_only) return fields;
      return blobToB64(ref.blob).then(function (b64) {
        fields.reference_b64 = b64; return fields;
      });
    }).catch(function () { return null; });
  }
  /* v5.355 Fariss: notifications stopped — the client NEVER subscribed
     to Web Push and the relay never sent, so a closed app got nothing.
     Subscribe once permission is granted + linked; relay wakes the SW
     with a content-free push on every Muse reply. */
  var pushBusy = false;
  function b64uToBytes(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  function ensurePush() {
    if (pushBusy || !configured()) return Promise.resolve(false);
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return Promise.resolve(false);
    if (Notification.permission !== 'granted') return Promise.resolve(false);
    pushBusy = true;
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (sub) {
        if (sub) return sub;
        return call('/v1/push/key', { tries: 2 }).then(function (j) {
          if (!j || !j.key) throw new Error('no_vapid_key');
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(j.key) });
        });
      });
    }).then(function (sub) {
      var subJson = JSON.stringify(sub.toJSON());
      try {
        var prev = JSON.parse(localStorage.getItem('apex-push-sent-v1') || 'null');
        if (prev && prev.json === subJson && Date.now() - prev.ts < 7 * 24 * 3600000) return true;
      } catch (e) {}
      return call('/v1/push', { method: 'PUT', body: { sub: sub.toJSON() }, tries: 2 }).then(function () {
        try { localStorage.setItem('apex-push-sent-v1', JSON.stringify({ json: subJson, ts: Date.now() })); } catch (e) {}
        return true;
      });
    }).catch(function () { return false; }).then(function (ok) { pushBusy = false; return ok; });
  }
  window.__apexPushSubscribe = ensurePush;
  try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.type === 'apex-push-resubscribe') ensurePush(); }); } catch (e) {}
  setTimeout(function () { ensurePush(); }, 4000);
  /* v5.322: large attachments go in 700k-char chunks (D1 row limit ~2MB was
     silently eating big files). Small ones keep the single-shot path. */
  function postMessageChunked(m, onProgress) {
    var b64 = m.attachment_b64 || '';
    if (b64.length <= CHUNK_CHARS) return postMessage(m);
    var parts = chunkPlan(b64);
    var head = Object.assign({}, m, { attachment_b64: null, attachment_parts: parts.length });
    /* v5.351: resumable — ask the relay which chunks it already has
       and send only the missing ones (head post is idempotent). */
    return postMessage(head).then(function () {
      return call('/v1/apex/attachment-status?client_id=' + encodeURIComponent(m.client_id), { tries: 2 })
        .catch(function () { return { received: [] }; });
    }).then(function (st) {
      var have = {};
      (st.received || []).forEach(function (i) { have[i] = 1; });
      var missing = parts.map(function (data, idx) { return idx; }).filter(function (idx) { return !have[idx]; });
      var done = parts.length - missing.length;
      if (onProgress && done) onProgress(done, parts.length);
      return missing.reduce(function (p, idx) {
        return p.then(function () {
          return call('/v1/apex/attachment-chunk', { method: 'POST', timeoutMs: 30000, body: { client_id: m.client_id, idx: idx, data: parts[idx] } })
            .then(function () { done++; if (onProgress) onProgress(done, parts.length); });
        });
      }, Promise.resolve());
    }).then(function () {
      return call('/v1/apex/attachment-complete', { method: 'POST', timeoutMs: 20000, body: { client_id: m.client_id, parts: parts.length } });
    });
  }
  /* ---------- v5.323 big-file transfer: resumable upload/download ----------
     Upload jobs (with the File blob itself) and downloaded media live in
     IndexedDB 'apex-muse-transfer', so an interrupted 100MB transfer
     resumes after closing APEX without re-sending finished chunks.
     Downloaded reply media is saved permanently in «وسائطي» (media store)
     and plays offline inside the bubble/viewer. */
  var mediaCache = {};   // id -> {url,name,mime,size}
  var dlProgress = {};   // message id -> {done,total}
  var dlFailed = {};     // v5.395: message id -> clear Arabic failure reason (retry on the card)
  function downloadErrorText(e) {
    var raw = String((e && e.message) || e || '').toLowerCase();
    if (relayReachable === false || /failed to fetch|network|load failed|timeout|timed out/.test(raw))
      return 'ما نزل الملف: الاتصال انقطع أو ضعيف. بياناتك محفوظة، والأجزاء النازلة ما بتتعاد.';
    if (/quota|storage|indexeddb|no space|database/.test(raw))
      return 'ما نزل الملف: مساحة التخزين على الجهاز ما كافية أو قاعدة البيانات مشغولة. حرّر مساحة ثم أعد المحاولة.';
    if (/401|403|unauthorized/.test(raw))
      return 'ما نزل الملف: الوسيط رفض الطلب (ربط الحساب يحتاج تحديث). أعد ربط Muse من الإعدادات ثم أعد المحاولة.';
    if (/404|not_found|single_message_missing/.test(raw))
      return 'ما نزل الملف: الملف ما موجود عند الوسيط بهذا المرجع. أعد المحاولة، ولو اتكرر صوّر الرسالة دي لزولاي.';
    return 'ما نزل الملف لسبب غير متوقع. أعد المحاولة، ولو اتكرر صوّر الرسالة دي لزولاي.';
  }
  var upProgress = {};   // client_id -> {done,total,name}
  var transferring = {}; // guard: one runner per job/message
  function tdb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open('apex-muse-transfer', 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('uploads')) db.createObjectStore('uploads', { keyPath: 'client_id' });
        if (!db.objectStoreNames.contains('media')) db.createObjectStore('media', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('dlchunks')) db.createObjectStore('dlchunks', { keyPath: 'key' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function tStore(store, mode, fn) {
    return tdb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, mode), rq = fn(tx.objectStore(store));
        rq.onsuccess = function () { resolve(rq.result); };
        rq.onerror = function () { reject(rq.error); };
      });
    });
  }
  function tPut(store, rec) { return tStore(store, 'readwrite', function (os) { return os.put(rec); }); }
  function tGet(store, key) { return tStore(store, 'readonly', function (os) { return os.get(key); }); }
  function tDel(store, key) { return tStore(store, 'readwrite', function (os) { return os.delete(key); }); }
  function tAll(store) { return tStore(store, 'readonly', function (os) { return os.getAll(); }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function sleepAbort(ms, signal) {
    return new Promise(function (resolve, reject) {
      if (signal && signal.aborted) { var e = new Error('Aborted'); e.name = 'AbortError'; reject(e); return; }
      var t = setTimeout(function () { cleanup(); resolve(); }, ms);
      function onAbort() { clearTimeout(t); cleanup(); var e = new Error('Aborted'); e.name = 'AbortError'; reject(e); }
      function cleanup() { if (signal) signal.removeEventListener('abort', onAbort); }
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
    });
  }
  function withRetry(fn, tries) {
    var attempt = 0;
    function go() {
      return fn().catch(function (e) {
        attempt++;
        if (attempt >= (tries || 6) || (e.status >= 400 && e.status < 500 && e.status !== 409)) throw e;
        return sleep(Math.min(30000, 1000 * Math.pow(2, attempt - 1))).then(go);
      });
    }
    return go();
  }
  function blobToB64(blob) {
    return blob.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf), bin = '';
      for (var i = 0; i < bytes.length; i += 32768)
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      return btoa(bin);
    });
  }
  function hexOf(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function fileFingerprint(blob) {
    if (!blob || !(window.crypto && crypto.subtle && crypto.subtle.digest))
      return Promise.resolve(null);
    var plan = fingerprintPlan(blob.size);
    var reads = plan.ranges.map(function (r) { return blob.slice(r[0], r[1]).arrayBuffer(); });
    return Promise.all(reads).then(function (bufs) {
      var total = bufs.reduce(function (a, b) { return a + b.byteLength; }, 0) + 16;
      var all = new Uint8Array(total), off = 0;
      var head = new TextEncoder().encode('apex-file:' + blob.size + ':' + plan.mode + ':');
      all.set(head.subarray(0, Math.min(16, head.length)), 0); off = 16;
      bufs.forEach(function (b) { all.set(new Uint8Array(b), off); off += b.byteLength; });
      return crypto.subtle.digest('SHA-256', all);
    }).then(function (d) { return (plan.mode === 'sample' ? 's' : '') + hexOf(d); })
      .catch(function () { return null; });
  }
  var FILE_REFS_KEY = 'apex-muse-file-refs-v1';
  function rememberFileRef(sha, name, size) {
    if (!sha) return;
    try {
      var refs = load(FILE_REFS_KEY, {}); if (!refs || typeof refs !== 'object') refs = {};
      refs[sha] = { name: name || null, size: Number(size) || 0, ts: Date.now() };
      var keys = Object.keys(refs);
      if (keys.length > 300) keys.sort(function (a, b) { return (refs[a].ts || 0) - (refs[b].ts || 0); })
        .slice(0, keys.length - 300).forEach(function (k) { delete refs[k]; });
      save(FILE_REFS_KEY, refs);
    } catch (e) {}
  }
  function knownFileRef(sha) {
    try { var refs = load(FILE_REFS_KEY, {}); return !!(sha && refs && refs[sha]); }
    catch (e) { return false; }
  }
  /* v5.364 ABSOLUTE (Fariss): a file is NEVER sent to Muse twice, under
     any circumstance. Try the light reference first: resolves 'ref' when
     the relay already holds this exact content (zero file bytes), or
     'notfound' ONLY on the relay's explicit file_ref_not_found. Any other
     outcome (network error, unexpected reply) THROWS — it must never fall
     through to a full upload, because a failed check cannot prove the
     file was not already sent. */
  function tryFileRef(msg, sha) {
    if (!sha) return Promise.resolve(false);
    var ref = { client_id: msg.client_id, text: msg.text,
      attachment_name: msg.attachment_name || null,
      attachment_mime: msg.attachment_mime || null,
      attachment_size: msg.attachment_size || null,
      attachment_sha: sha, attachment_ref_only: true, quote: msg.quote || null,
      /* v5.386: reference fields ride the light-source branch too */
      reference_b64: msg.reference_b64 || null,
      reference_name: msg.reference_name || null,
      reference_mime: msg.reference_mime || null,
      reference_size: msg.reference_size || null,
      reference_sha: msg.reference_sha || null,
      reference_ref_only: !!msg.reference_ref_only,
      _referenceBlob: msg._referenceBlob || null,
      _referenceRetried: !!msg._referenceRetried };
    return postMessage(ref).then(function (r) {
      if (r && r.file_ref_only) { rememberFileRef(sha, msg.attachment_name, msg.attachment_size); return 'ref'; }
      if (r && r.error === 'file_ref_not_found') return 'notfound';
      if (r && r.duplicate) { rememberFileRef(sha, msg.attachment_name, msg.attachment_size); return 'ref'; }
      var e = new Error('file_ref_check_failed'); e.code = 'network'; throw e;
    });
  }
  function b64ToBytes(b64) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function cacheMedia(rec) {
    if (mediaCache[rec.id]) URL.revokeObjectURL(mediaCache[rec.id].url);
    mediaCache[rec.id] = { url: URL.createObjectURL(rec.blob), name: rec.name,
                           mime: rec.mime, size: rec.size, blob: rec.blob };
  }
  function loadMediaCache() {
    return tAll('media').then(function (recs) { (recs || []).forEach(cacheMedia); })
      .catch(function () {});
  }
  function saveToMedia(id, name, mime, blob) {
    var rec = { id: id, name: name || 'ملف', mime: mime || blob.type || null,
                size: blob.size, blob: blob, ts: Date.now() };
    cacheMedia(rec);
    return tPut('media', rec).catch(function () {
      renderStatus('اتنزّل الملف لكن الحفظ في وسائطي فشل — مساحة الجهاز؟');
    }).then(function () { return saveToLibrary(id, rec.name, rec.mime, blob); });
  }
  /* v5.323: also save into the APEX library itself (fariss-uni
     documents/blobs, same schema the library players open offline).
     Deterministic ids dedupe re-downloads/re-sends. */
  function libraryKind(mime, name) {
    var k = mediaKind(mime, name), ext = String(name || '').toLowerCase();
    if (k !== 'file') return k;
    if (/\.(pptx?|ppsx?|potx?|pptm|ppsm|potm|odp)$/.test(ext)) return 'pptx';
    if (/\.docx$/.test(ext)) return 'docx';
    if (/\.txt$/.test(ext)) return 'txt';
    return 'other';
  }
  function idbPut(store, rec) {
    return new Promise(function (resolve) {
      var req = indexedDB.open('fariss-uni');
      req.onerror = function () { resolve(false); };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(store)) { resolve(false); return; }
        var rq = db.transaction(store, 'readwrite').objectStore(store).put(rec);
        rq.onsuccess = function () { resolve(true); };
        rq.onerror = function () { resolve(false); };
      };
    });
  }
  function saveToLibrary(id, name, mime, blob) {
    var safe = String(id).replace(/[^a-zA-Z0-9_-]/g, '-');
    var docId = 'doc-muse-' + safe, blobId = 'blob-muse-' + safe;
    return idbGet('documents', docId).then(function (existing) {
      if (existing && existing.blobId) return true;
      return idbPut('blobs', { id: blobId, blob: blob, size: blob.size, type: mime || blob.type || '' })
        .then(function (okBlob) {
          if (!okBlob) return false;
          return idbPut('documents', {
            id: docId, name: name, fileName: name, kind: libraryKind(mime, name),
            mime: mime || blob.type || null, size: blob.size,
            subjectId: null, folderId: null, blobId: blobId,
            favorite: 0, lastOpened: 0, progress: 0,
            created: Date.now(), updated: Date.now(),
            textCache: 'من دردشة ' + cleanName(cfg && cfg.name) + ' — محفوظ تلقائيًا'
          });
        });
    }).catch(function () { return false; });
  }
  function showProgress(label, done, total) {
    var bar = document.getElementById('amr-progress');
    if (!bar) return;
    if (!label) { bar.style.display = 'none'; return; }
    bar.style.display = 'flex';
    bar.querySelector('.amr-prog-label').textContent =
      label + ' — ' + progressPct(done, total) + '% (جزء ' + done + '/' + total + ')';
    bar.querySelector('.amr-prog-fill').style.width = progressPct(done, total) + '%';
  }
  function refreshProgressBar() {
    var k;
    for (k in upProgress) return showProgress('⬆️ رفع ' + upProgress[k].name, upProgress[k].done, upProgress[k].total);
    for (k in dlProgress) return showProgress('⬇️ تنزيل ' + dlProgress[k].name, dlProgress[k].done, dlProgress[k].total);
    showProgress(null);
  }
  /* Upload one persisted job. Server status decides which chunks are
     already there; only missing chunks go out. Job survives app close. */
  function runUpload(job) {
    if (transferring['up:' + job.client_id] || !configured()) return Promise.resolve();
    transferring['up:' + job.client_id] = true;
    var head = { client_id: job.client_id, text: job.text || '(ملف)',
                 attachment_name: job.name, attachment_mime: job.mime,
                 attachment_size: job.size, attachment_parts: job.parts, quote: job.quote || null,
                 attachment_sha: job.sha || null };
    /* v5.364 ABSOLUTE: fingerprint first; no fingerprint = no upload at
       all (an unfingerprinted file could be a second send). Known content
       = light reference only, forever; even if the relay answers
       notfound for known content we do NOT re-upload — we keep the job
       queued and retry the light reference later. Full upload happens
       only for content this device has never sent AND the relay
       explicitly confirms it does not hold. */
    var shaP = job.sha ? Promise.resolve(job.sha)
      : fileFingerprint(job.blob).then(function (sha) { job.sha = sha; head.attachment_sha = sha; return sha; });
    return shaP.then(function (sha) {
      if (!sha) {
        renderStatus('تعذّر حساب بصمة ' + job.name + ' — ما أرسلت الملف عشان ما يترسل مرتين. جرّب من متصفح آمن (HTTPS).');
        delete transferring['up:' + job.client_id];
        return null;
      }
      return tryFileRef(head, sha);
    }).then(function (viaRef) {
      if (viaRef === null) return;
      if (viaRef === 'notfound' && knownFileRef(job.sha)) {
        renderStatus('الملف ' + job.name + ' اترسل قبل كده — ما حأرفعه تاني أبدًا. المرجع الخفيف في الانتظار وحيُعاد فحصه تلقائيًا.');
        delete transferring['up:' + job.client_id];
        setTimeout(function () { resumeUploads(); }, 60000);
        return;
      }
      if (viaRef === 'ref') {
        renderStatus('الملف ده عند ' + name() + ' من قبل — أرسلت مرجعًا خفيفًا بس، بدون رفع الملف ✅');
        return finishUpload(job, 'pending').then(function () {
          delete transferring['up:' + job.client_id];
          delete upProgress[job.client_id]; refreshProgressBar();
        });
      }
      return runUploadFull(job, head);
    }).catch(function (e) {
      /* Ref-check failed (network/unexpected): NEVER fall back to full. */
      renderStatus('تعذّر فحص مرجع ' + job.name + ' — ما رفعت الملف عشان ما يترسل مرتين. إعادة فحص تلقائية بعد ثوانٍ.');
      delete transferring['up:' + job.client_id];
      setTimeout(function () { resumeUploads(); }, 15000);
    });
  }
  function runUploadFull(job, head) {
    /* v5.324 fix (Fariss: files stuck 'uploading', 0 chunks): files up to
       small files go single-shot inline — no chunk dependency. Also
       completes a previously stuck uploading head on the server. */
    if (job.size <= 4194304 && job.blob) {
      return blobToB64(job.blob).then(function (b64) {
        var one = Object.assign({}, head, { attachment_parts: 0, attachment_b64: b64 });
        return withRetry(function () { return postMessage(one); });
      }).then(function (r) {
        if (r.state === 'pending' || r.state === 'claimed' || r.state === 'answered')
          return finishUpload(job, r.state);
        throw new Error('upload_not_completed');
      }).catch(function (e) {
        renderStatus('وقف رفع ' + job.name + ' (' + (e.message || e) + ') — إعادة تلقائية بعد ثوانٍ');
        setTimeout(function () { resumeUploads(); }, 8000);
      }).then(function () {
        delete transferring['up:' + job.client_id];
        delete upProgress[job.client_id]; refreshProgressBar();
      });
    }
    return withRetry(function () { return postMessage(head); }).then(function (r) {
      if (r.state && r.state !== 'uploading') return finishUpload(job, r.state);
      return call('/v1/apex/attachment-status?client_id=' + encodeURIComponent(job.client_id))
        .catch(function () { return { received: job.sent || [] }; })
        .then(function (st) {
          var received = (st.received && st.received.length ? st.received : (job.sent || []));
          var missing = missingParts(job.parts, received);
          var done = job.parts - missing.length;
          upProgress[job.client_id] = { done: done, total: job.parts, name: job.name };
          refreshProgressBar();
          if (done > 0 && missing.length) renderStatus('استئناف رفع ' + job.name + ' من جزء ' + (done + 1) + '/' + job.parts);
          return missing.reduce(function (p, idx) {
            return p.then(function () {
              var slice = job.blob.slice(idx * CHUNK_BYTES, (idx + 1) * CHUNK_BYTES);
              return blobToB64(slice).then(function (data) {
                return withRetry(function () {
                  return call('/v1/apex/attachment-chunk',
                    { method: 'POST', body: { client_id: job.client_id, idx: idx, data: data } });
                });
              }).then(function () {
                done++;
                job.sent = (job.sent || []).concat(idx);
                upProgress[job.client_id] = { done: done, total: job.parts, name: job.name };
                refreshProgressBar();
                return tPut('uploads', job).catch(function () {});
              });
            });
          }, Promise.resolve()).then(function () {
            return withRetry(function () {
              return call('/v1/apex/attachment-complete',
                { method: 'POST', body: { client_id: job.client_id, parts: job.parts } });
            });
          }).then(function () { return finishUpload(job, 'pending'); });
        });
    }).catch(function (e) {
      renderStatus('وقف رفع ' + job.name + ' (' + (e.message || e) + ') — إعادة تلقائية بعد ثوانٍ من محل ما وقف');
      setTimeout(function () { resumeUploads(); }, 8000);
    }).then(function () {
      delete transferring['up:' + job.client_id];
      delete upProgress[job.client_id]; refreshProgressBar();
    });
  }
  function finishUpload(job, state) {
    if (job.sha) rememberFileRef(job.sha, job.name, job.size); /* confirmed once; reference-only from now on */
    var m = msgs.filter(function (x) { return x.client_id === job.client_id; })[0];
    if (m) { m.state = state === 'uploading' ? 'pending' : state; saveMsgs(); }
    return saveToMedia('att:' + job.client_id, job.name, job.mime, job.blob)
      .then(function () { return tDel('uploads', job.client_id).catch(function () {}); })
      .then(function () { render(); refreshInbox(); });
  }
  function resumeUploads() {
    if (!configured()) return Promise.resolve();
    return tAll('uploads').then(function (jobs) {
      return (jobs || []).reduce(function (p, job) {
        return p.then(function () { return runUpload(job); });
      }, Promise.resolve());
    }).catch(function () {});
  }
  /* Download a chunked reply into «وسائطي», resumable via stored chunks. */
  function ensureReplyMedia(m) {
    if (!m || !m.id || !m.reply || !m.reply.parts) return Promise.resolve();
    var mediaId = 'reply:' + m.id;
    if (mediaCache[mediaId] || transferring['dl:' + m.id] || !configured()) return Promise.resolve();
    transferring['dl:' + m.id] = true;
    var total = m.reply.parts, name = m.reply.att_name || ('مرفق من ' + cleanName(cfg && cfg.name));
    return tAll('dlchunks').then(function (recs) {
      var have = {};
      (recs || []).forEach(function (r) { if (r.msg === m.id) have[r.idx] = r.bytes; });
      var missing = missingParts(total, Object.keys(have).map(Number));
      var done = total - missing.length;
      dlProgress[m.id] = { done: done, total: total, name: name };
      refreshProgressBar();
      return missing.reduce(function (p, idx) {
        return p.then(function () {
          return withRetry(function () {
            return call('/v1/apex/reply-chunk?message_id=' + encodeURIComponent(m.id) + '&idx=' + idx, { timeoutMs: 120000 });
          }).then(function (j) {
            var bytes = b64ToBytes(j.data);
            have[idx] = bytes; done++;
            dlProgress[m.id] = { done: done, total: total, name: name };
            refreshProgressBar();
            return tPut('dlchunks', { key: m.id + ':' + idx, msg: m.id, idx: idx, bytes: bytes })
              .catch(function () {});
          });
        });
      }, Promise.resolve()).then(function () {
        var ordered = [];
        for (var i = 0; i < total; i++) ordered.push(have[i]);
        var blob = new Blob(ordered, m.reply.att_mime ? { type: m.reply.att_mime } : undefined);
        return saveToMedia(mediaId, name, m.reply.att_mime, blob).then(function () {
          return Promise.all(ordered.map(function (_, i) {
            return tDel('dlchunks', m.id + ':' + i).catch(function () {});
          }));
        }).then(function () {
          delete dlFailed[m.id];
          renderStatus('اتحفظ ' + name + ' في وسائطي ومكتبة APEX — متاح أوفلاين ✅');
          render();
        });
      });
    }).catch(function (e) {
      dlFailed[m.id] = downloadErrorText(e);
      renderStatus(dlFailed[m.id]);
      render();
    }).then(function () {
      delete transferring['dl:' + m.id];
      delete dlProgress[m.id]; refreshProgressBar();
    });
  }
  /* v5.325 (Fariss): received files NEVER auto-download — the user taps
     «تنزيل» on the file card first (saves his mobile data). */
  function ensureAllReplyMedia() { /* intentionally no-op */ }
  function downloadReplyMedia(m) {
    var mediaId = 'reply:' + m.id;
    delete dlFailed[m.id];
    if (mediaCache[mediaId]) { render(); return Promise.resolve(); }
    var fail = function (e) {
      dlFailed[m.id] = downloadErrorText(e);
      renderStatus(dlFailed[m.id]);
      render();
    };
    if (m.reply && m.reply.parts) return ensureReplyMedia(m);
    if (m.reply && m.reply.b64) {
      var mime = sniffMime(m.reply.b64, m.reply.att_mime, m.reply.att_name);
      return saveToMedia(mediaId, m.reply.att_name || ('مرفق من ' + name()), mime,
        base64Blob(m.reply.b64, mime)).then(function () { render(); }).catch(fail);
    }
    return fetchSingleMessage(m).then(function(m2) {
      if (m2 && m2.reply && m2.reply.parts) return ensureReplyMedia(m2);
      if (m2 && m2.reply && m2.reply.b64) {
        var mime2 = sniffMime(m2.reply.b64, m2.reply.att_mime, m2.reply.att_name);
        return saveToMedia(
          mediaId,
          m2.reply.att_name || 'مرفق من ' + name(),
          mime2,
          base64Blob(m2.reply.b64, mime2)
        ).then(function() {
          render();
        });
      }
      throw new Error('single_message_missing');
    }).catch(fail);
  }
  function fetchSingleMessage(m) {
    var q = m?.id ? 'id=' + encodeURIComponent(m.id) : 'client_id=' + encodeURIComponent(m?.client_id || '');
    return call('/v1/apex/message?' + q, { tries: 2, timeoutMs: 120000 }).then(function(j) {
      if (!j || !j.message) throw new Error('single_message_missing');
      msgs = mergeMessages(msgs, [j.message]);
      saveMsgs();
      render();
      return msgs.filter(function(x) {
        return x.client_id === j.message.client_id;
      })[0] || normalizeMsg(j.message);
    });
  }
  function saveMsgs() {
    save(MSG_KEY, msgs.map(function (m) {
      var c = Object.assign({}, m, { attachment_b64: null });
      if (c.reply) c.reply = Object.assign({}, c.reply, { b64: null, has_b64: !!(c.reply.b64 || c.reply.has_b64) });
      return c;
    }));
  }
  function scheduleOutboxRetry() {
    if (outboxRetryTimer || !outbox.length) return;
    nextRetryAt = Date.now() + 5000; armRetryCountdown();
    outboxRetryTimer = setTimeout(function () {
      outboxRetryTimer = null;
      if (configured() && outbox.length && !document.hidden) flushOutbox();
      else scheduleOutboxRetry();
    }, 5000); /* v10 Fariss: retry queued sends every 5s, same cadence as the poll */
  }
  function flushOutbox() {
    if (!configured() || !outbox.length) return Promise.resolve(); // v5.416: never gate on navigator.onLine (lies on Android)
    var q = outbox.slice(); outbox = [];
    return q.reduce(function (p, m) {
      return p.then(function () { return postMessageChunked(m).catch(function (e) {
        outbox.push(m);
        if (e && (e.status === 401 || e.status === 403)) showAuthError(e.status);
        else if (e && e.status === 429) renderStatus('الوسيط طلب التهدئة (حد مؤقت) — الرسالة محفوظة وستُرسل تلقائيًا');
      }); });
    }, Promise.resolve()).then(function () { save(OUT_KEY, outbox); render(); scheduleOutboxRetry(); });
  }
  var lightInFlight = null;
  function fetchLightInbox() {
    if (lightInFlight) return lightInFlight;
    /* v10.16 single-primary poll: ONE door (Vercel) per poll; fallback
       doors are contacted sequentially only if it fails, and a failed
       door cools down 60s — so the 5s poll hits the shared D1 once, not
       up to four times whenever Zain is merely slow. In-flight dedupe
       above means polls never pile up behind a slow door either. */
    lightInFlight = doorCall('/v1/apex/messages?light=1', {
      timeoutMs: 25000,
      headers: inboxEtag ? { 'if-none-match': inboxEtag } : {}
    }).then(function(j) {
      if (j.__etag) inboxEtag = j.__etag;
      if (!j.notModified) {
        if (j.muse_name && cfg.name !== j.muse_name) {
          cfg.name = cleanName(j.muse_name);
          save(CFG_KEY, cfg);
        }
        museOnline = !!j.muse_online;
        if (typeof j.muse_linked === 'boolean') museLinked = j.muse_linked; adoptBoxIdentity(j);
        lastMuseTs = j.last_muse || null; /* v5.414: never carry a previous mailbox's last-seen into a new orphan one */
        msgs = mergeMessages(msgs, j.messages || []);
        saveMsgs();
        render();
      } else {
        /* 304 = relay answered: clear any stale unreachable banner */
        markRelayOk(); renderStatus();
      }
      return j;
    }).finally(function() {
      lightInFlight = null;
    });
    return lightInFlight;
  }
  var refreshQueued = false;
  function refreshInbox() {
    if (!configured()) return Promise.resolve();
    if (refreshing) { refreshQueued = true; return Promise.resolve(); }
    refreshing = true;
    /* v5.405 Fariss «زولاي وقف»: the poll only fetched — queued outbox
       messages never flushed while the chat stayed open. Every poll now
       flushes the outbox first, then fetches. */
    /* v10: flush and fetch CONCURRENTLY — a stuck outbox send must never
       block replies already in the box from showing, and vice versa. */
    var flushP = flushOutbox().catch(function () {});
    return fetchLightInbox().then(function(j) { return flushP.then(function () { return j; }); }).then(function() {
      pollFailures = 0;
      if (authError) { authError = 0; paintAuthBar(); }
      ensureAllReplyMedia();
    }).catch(function(e) {
      pollFailures++;
      if (e && (e.status === 401 || e.status === 403)) showAuthError(e.status);
      else if (e && e.status === 429) renderStatus('الوسيط طلب التهدئة (حد مؤقت) — رسائلك محفوظة وستُرسل تلقائيًا');
      else if (e && e.status >= 500) renderStatus('الوسيط رد بخطأ خادم (' + e.status + ') — رسائلك محفوظة على جهازك');
      else renderStatus('تعذّر الاتصال بالوسيط (شبكة جهازك/النت) — رسائلك محفوظة على جهازك وتُرسل عند عودة الاتصال');
    }).then(function() {
      refreshing = false;
      schedulePoll();
      if (refreshQueued) { refreshQueued = false; refreshInbox(); }
    });
  }
  function showAuthError(status) {
    authError = status;
    renderStatus('الوسيط رفض الربط (' + status + ') — أعد الربط');
    paintAuthBar();
  }
  function paintAuthBar() {
    var bar = document.getElementById('amr-authbar');
    if (!bar) return;
    bar.style.display = authError ? 'flex' : 'none';
    var tx = bar.querySelector('.amr-auth-tx');
    if (tx && authError) tx.textContent = '⚠ توقف زولاي: الوسيط رفض الربط الحالي (' + authError + '). رسائلك محفوظة على جهازك — أعد الربط عشان يكمل.';
  }

  /* ---------- v5.331 Muse provider; v5.333 Fariss: feature tasks are
     INTERNAL — never shown in the chat UI, never counted unread; the result
     goes to the feature only. Images/files ride as the attachment. */
  function montageImages(images) {
    var list = (images || []).map(function (b) { return String(b || '').replace(/^data:[^,]+,/, ''); }).filter(Boolean);
    if (list.length <= 1) return Promise.resolve(list[0] || '');
    return Promise.all(list.map(function (b64) {
      return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = 'data:image/jpeg;base64,' + b64; });
    })).then(function (ims) {
      ims = ims.filter(Boolean); if (!ims.length) return list[0];
      var W = 1000, gap = 12, hs = ims.map(function (im) { return Math.max(1, Math.round(im.height * W / Math.max(1, im.width))); });
      var H = hs.reduce(function (a, b) { return a + b; }, 0) + gap * (ims.length - 1);
      var scale = H > 12000 ? 12000 / H : 1;
      var cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
      var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      var y = 0; ims.forEach(function (im, i) { cx.drawImage(im, 0, y * scale, W * scale, hs[i] * scale); y += hs[i] + gap; });
      return cv.toDataURL('image/jpeg', 0.82).replace(/^data:[^,]+,/, '');
    }).catch(function () { return list[0]; });
  }
  function ask(prompt, opts) {
    opts = opts || {};
    if (!configured()) { var e0 = new Error('اربط Muse أولًا من زر Muse داخل APEX'); e0.code = 'muse-unlinked'; return Promise.reject(e0); }
    var clientId = opts.clientId || ('feat-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));
    var text = String(prompt || '');
    if (!opts.visible && text.indexOf('[مهمة ميزة') !== 0) text = '[مهمة ميزة داخلية داخل APEX — نفّذها وأعد النتيجة فقط بالصيغة المطلوبة، بلا مقدمات]\n\n' + text;
    var msg = { client_id: clientId, text: text };
    /* v5.386: opts.reference {blob,name,mime} = second attachment,
       independent of the source file; fields applied before any send
       branch so light-ref / full / chunked all carry them. */
    var refP = prepareReference(opts.reference).then(function (fields) {
      if (fields) Object.assign(msg, fields);
    });
    var send;
    if (opts.resumeOnly) { send = Promise.resolve({ resumed: true }); }
    else if (opts.blob) {
      msg.attachment_name = opts.name || 'file';
      msg.attachment_mime = opts.mime || (opts.blob && opts.blob.type) || 'application/octet-stream';
      msg.attachment_size = opts.blob.size || null;
      /* v5.362 Fariss: file reaches Muse once; later generation/feature
         tasks send only the light fingerprint reference (no data eaten).
         The relay resolves it to the stored copy; a miss falls back to
         the one full send automatically. */
      var sendBlob = function () { return fileFingerprint(opts.blob).then(function (sha) {
        msg.attachment_sha = sha || null;
        if (!sha) { var efp = new Error('تعذّر حساب بصمة الملف — ما أرسلته عشان ما يترسل مرتين أبدًا'); efp.code = 'file-fingerprint'; throw efp; }
        var refMsg = Object.assign({}, msg, { text: text + '\n\n' +
          fileRefMarker(sha, msg.attachment_name, msg.attachment_size, true) +
          '\nالملف ده وصلك قبل كده ومحفوظ عندك بنفس البصمة — استخدم النسخة المحفوظة عندك للمهمة دي، وما تطلب إعادة إرساله. دي مرجع خفيف بس عشان ما يستهلك نت.' });
        return tryFileRef(refMsg, sha).then(function (viaRef) {
          if (viaRef === 'notfound' && knownFileRef(sha)) {
            var ek = new Error('الملف ده اترسل قبل كده ومحفوظ ببصمته — ما حأرفعه تاني أبدًا، والمرجع الخفيف ما لقاه الوسيط حاليًا. أعد المحاولة لاحقًا.');
            ek.code = 'file-ref-known-missing'; throw ek;
          }
          if (viaRef === 'ref') {
            msg.text = refMsg.text;
            if (opts.onStatus) opts.onStatus('الملف عند ' + name() + ' من قبل — أرسلت مرجعًا خفيفًا بس، صفر رفع للملف ✅');
            return { file_ref_only: true };
          }
          /* Reference already accepted on the probe: go light for the
             full-source send too, zero reference bytes twice. */
          if (msg.reference_sha && knownFileRef(msg.reference_sha)) {
            msg.reference_b64 = null; msg.reference_ref_only = true;
          }
          msg.text = text + '\n\n' + fileRefMarker(sha, msg.attachment_name, msg.attachment_size, false) +
            '\nاحفظ الملف المرفق ده عندك ببصمته؛ المرات الجاية حيوصلك مرجع خفيف بنفس البصمة بس، بدون إعادة إرسال الملف.';
          if (opts.onStatus) opts.onStatus('أول مرة يوصل الملف ده — رفع كامل مرة واحدة ويتحفظ عند ' + name() + ' للمرات الجاية…');
          return blobToB64(opts.blob).then(function (b64) {
            msg.attachment_b64 = b64;
            return postMessageChunked(msg, opts.onProgress);
          }).then(function (r) { rememberFileRef(sha, msg.attachment_name, msg.attachment_size); return r; });
        });
      }); };
      /* Re-prepare the reference on each (re)send: after one accepted
         full send it is known, so retries go reference-only. */
      msg._sendBlob = function () {
        return prepareReference(opts.reference).then(function (fields) {
          if (fields) Object.assign(msg, fields);
          return sendBlob();
        });
      };
      send = msg._sendBlob();
    } else if (opts.images && opts.images.length) {
      /* v5.333: ALL page images ride in ONE attachment (vertical montage,
         labelled in order) instead of silently sending only the first. */
      send = refP.then(function () { return montageImages(opts.images); }).then(function (b64) {
        msg.attachment_b64 = b64; msg.attachment_name = 'page-images.jpg'; msg.attachment_mime = 'image/jpeg';
        if (opts.images.length > 1) msg.text += '\n\n[المرفق صورة واحدة مركّبة من ' + opts.images.length + ' صور صفحات مرتبة من الأعلى إلى الأسفل بنفس ترتيب ذكرها؛ اقرأها كلها]';
        return postMessageChunked(msg, opts.onProgress);
      });
    } else {
      send = refP.then(function () { return postMessage(msg); });
    }
    if (opts.onStatus) opts.onStatus(opts.resumeOnly ? 'استئناف انتظار رد ' + name() + ' — الطلب محفوظ وما اترسل من جديد…' : 'أُرسل الطلب إلى ' + name() + '… بانتظار الرد داخل APEX');
    var local = normalizeMsg({ client_id: clientId, text: text, state: 'pending', ts: Date.now(), internal: !opts.visible,
      attachment_name: msg.attachment_name || null, attachment_mime: msg.attachment_mime || null });
    if (!opts.resumeOnly) { msgs = mergeMessages(msgs, [local]); saveMsgs(); render(); }
    var askStarted = Date.now(); var deadline = Date.now() + (opts.timeoutMs || 15 * 60 * 1000);
    /* v5.351: if the upload itself dies after call-level retries,
       retry the whole send once — chunked upload resumes from the
       parts the relay already has, nothing is re-sent or duplicated. */
    send = send.catch(function (e) {
      if (!e || e.code !== 'network' || (opts.signal && opts.signal.aborted)) throw e;
      if (opts.onStatus) opts.onStatus('انقطع الرفع — استئناف تلقائي من حيث وقف…');
      return sleep(4000).then(function () {
        if (msg._sendBlob) { msg.attachment_b64 = null; return msg._sendBlob(); } /* v5.364: re-probe reference first; never blindly re-upload */
        if (msg.attachment_b64) return postMessageChunked(msg, opts.onProgress);
        return postMessage(msg);
      });
    });
    return send.then(function poll() {
      if (opts.signal && opts.signal.aborted) { var ea = new Error('Aborted'); ea.name = 'AbortError'; throw ea; }
      /* v5.378 Fariss: after update the resumed job sat at 18m while the
         reply was already answered on the relay. Cause: this poll fetched
         the FULL message history with every attachment body joined
         (multi-MB) every few seconds; on mobile data it never finished,
         so the answered reply was never seen. Poll LIGHT (metadata +
         reply_text/reply_parts/reply_has_b64) with ETag/304 instead —
         reply detection needs no bodies; the file itself downloads once
         via chunks in askFile. */
      return fetchLightInbox().then(function (j) {
        var mine = msgs.filter(function (m) { return m.client_id === clientId; })[0];
        if (mine && mine.reply && (mine.reply.text || mine.reply.b64 || mine.reply.has_b64)) {
          /* v5.341 Fariss: PPT by Muse = ONE complete designed PPTX file
             built by Muse itself, never text pasted into templates.
             expectFile tasks complete only when the reply carries a file;
             a text-only reply is an honest failure, not a deck. */
          if (opts.expectFile && !(mine.reply.b64 || mine.reply.has_b64 || mine.reply.parts)) {
            var ef = new Error('رد ' + name() + ' نصًا بلا ملف — لم يُبنَ الملف المطلوب. أعد المحاولة.');
            ef.code = 'muse-no-file'; throw ef;
          }
          return { text: mine.reply.text || '', reply: mine.reply, message: mine };
        } // v5.333 audio-only replies (TTS) complete too
        if (Date.now() > deadline) { var et = new Error('تأخر رد ' + name() + ' — الطلب محفوظ في دردشة Muse وسيظهر الرد هناك'); et.code = 'muse-timeout'; throw et; }
        if (opts.onStatus) {
          /* v10 Fariss «ماف رد لشنو»: waiting must say WHERE the task
             is — still queued on the relay, or claimed and being
             worked on — with elapsed time, never a bare spinner. */
          var mins = Math.floor((Date.now() - askStarted) / 60000);
          var elapsed = mins > 0 ? ' — مرّت ' + mins + ' دقيقة' : '';
          opts.onStatus(mine && mine.state === 'claimed'
            ? 'استلمها ' + name() + ' وبيشتغل عليها الآن… الرد بيصلك هنا أول ما يجهز' + elapsed
            : 'الطلب وصل الوسيط وبانتظار استلام ' + name() + '…' + elapsed);
        }
        return sleepAbort(opts.pollMs || POLL_FAST_MS, opts.signal).then(poll); // v10 Fariss: generation wait checks every 5s (light+ETag); live call polls faster
      }).catch(function (e) {
        /* v5.351: one failed poll (network drop) must not kill a job
           whose reply may already be on its way — keep polling until
           the deadline; only real terminal errors propagate. */
        if (e && (e.code === 'muse-no-file' || e.code === 'muse-timeout' || e.name === 'AbortError')) throw e;
        if (opts.signal && opts.signal.aborted) { var ea2 = new Error('Aborted'); ea2.name = 'AbortError'; throw ea2; }
        if (Date.now() > deadline) { var et2 = new Error('تأخر رد ' + name() + ' — الطلب محفوظ في دردشة Muse وسيظهر الرد هناك'); et2.code = 'muse-timeout'; throw et2; }
        if (opts.onStatus) opts.onStatus('انقطع الاتصال لحظة — إعادة المحاولة تلقائيًا…');
        return sleepAbort(3000, opts.signal).then(poll);
      });
    });
  }
  api.ask = ask;
  api.askText = function (prompt, opts) { return ask(prompt, opts).then(function (r) { return r.text; }); };
  /* v5.341: ask Muse to BUILD a complete file (e.g. designed PPTX) and
     return it as the reply attachment. Downloads chunked replies with
     resume (ensureReplyMedia), saves to وسائطي + library, and resolves
     {blob,name,mime,text,message}. */
  api.askFile = function (prompt, opts) {
    opts = Object.assign({}, opts || {}, { expectFile: true });
    return ask(prompt, opts).then(function (r) {
      var m = r.message, rep = r.reply || {};
      var finish = function (blob) {
        var mime = sniffMime(rep.b64, rep.att_mime, rep.att_name) || (blob && blob.type) || 'application/octet-stream';
        var out = blob && blob.type === mime ? blob : new Blob([blob], { type: mime });
        return { blob: out, name: rep.att_name || 'apex-muse-file', mime: mime, text: r.text || '', message: m };
      };
      if (opts.onStatus) opts.onStatus('وصل رد ' + name() + ' ✅ — تنزيل الملف داخل APEX…');
      if (rep.b64) {
        var mime0 = sniffMime(rep.b64, rep.att_mime, rep.att_name) || 'application/octet-stream';
        var blob0 = base64Blob(rep.b64, mime0);
        return saveToMedia('reply:' + m.id, rep.att_name || 'apex-muse-file', mime0, blob0)
          .then(function () { return finish(blob0); });
      }
      /* v5.378: light poll carries no bodies. Chunked reply -> resumable
         chunk download (wait if another path already started it instead
         of failing on an empty cache). Single-shot small reply -> ONE
         full fetch at completion only, never per poll. */
      var dlDeadline = Date.now() + (opts.timeoutMs || 15 * 60 * 1000);
      var waitMedia = function () {
        return ensureReplyMedia(m).then(function () {
          var got = mediaCache['reply:' + m.id];
          if (got && got.blob) return finish(got.blob);
          if (opts.signal && opts.signal.aborted) { var ea = new Error('Aborted'); ea.name = 'AbortError'; throw ea; }
          if (Date.now() > dlDeadline) throw new Error('تعذّر تنزيل ملف ' + name() + ' كاملًا — أعد المحاولة وسيُستأنف التنزيل من حيث وقف');
          var pr = dlProgress[m.id];
          if (opts.onStatus && pr) opts.onStatus('تنزيل ملف ' + name() + ' داخل APEX… ' + pr.done + '/' + pr.total);
          return sleepAbort(1000, opts.signal).then(waitMedia);
        });
      };
      if (rep.parts) return waitMedia();
      return fetchSingleMessage(m).then(function (mine2) {
        if (mine2 && mine2.reply) { m = mine2; rep = mine2.reply; }
        if (rep.b64) {
          var mime1 = sniffMime(rep.b64, rep.att_mime, rep.att_name) || 'application/octet-stream';
          var blob1 = base64Blob(rep.b64, mime1);
          return saveToMedia('reply:' + m.id, rep.att_name || 'apex-muse-file', mime1, blob1)
            .then(function () { return finish(blob1); });
        }
        if (rep.parts) return waitMedia();
        throw new Error('وصل رد ' + name() + ' بلا ملف مرفق — أعد المحاولة');
      });
    });
  };
  /* v5.366: resume a generation task after app close/freeze/reload.
     Polls the SAME client_id already stored on the relay — nothing is
     re-sent, the source file is never re-uploaded. */
  api.resume = function (clientId, opts) {
    return ask('', Object.assign({}, opts || {}, { clientId: clientId, resumeOnly: true }));
  };
  api.resumeFile = function (clientId, opts) {
    return api.askFile('', Object.assign({}, opts || {}, { clientId: clientId, resumeOnly: true }));
  };
  api.fileFingerprint = fileFingerprint;
  api.knownFileRef = knownFileRef;
  api.configured = configured;
  api.museName = name;

  /* ---------- v10 Fariss «الاتصال بقول مفتاح جيمني وأنا عايز انت» ----------
     Live voice call WITH Muse (Zolai) himself, never Gemini, no Gemini
     key asked. Fariss 2026-12-31 «دا ما لايف لكن ردك نص وبتأخر» +
     «صوتك انت»: the reply is Zolai's OWN voice, never the device voice.
     Speech is recognised on-device (Arabic), the text travels through
     the Muse relay, and Zolai replies with a real voice file of himself
     (his Muse speaking voice, compressed Opus) which APEX plays the
     moment it arrives. Greeting is a pre-recorded Zolai voice file.
     Honest limit: the relay has no realtime audio channel, so this is
     fast voice turns, not a streamed phone call; latency cut by 500ms
     endpointing + 400ms light polling. */
  var zolaiCall = null;
  function callCleanSpeech(t) {
    return String(t || '').replace(/```[\s\S]*?```/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[#>*_`~|]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function startZolaiCall(opts) {
    opts = opts || {};
    if (zolaiCall) { zolaiCall.focus(); return; }
    /* voice-chat entries (doctor screen / reader dock) pass their study
       context here so Zolai answers about the open sheet (Fariss 2026-12-31) */
    var callCtx = opts.contextLabel ? ('الطالب فاتح: ' + opts.contextLabel) : '';
    if (opts.getContext) {
      Promise.resolve().then(function () { return opts.getContext(); }).then(function (tx) {
        tx = String(tx || '').trim().slice(0, 6000);
        if (tx) callCtx = (callCtx ? callCtx + '\n' : '') + 'نص المادة المفتوحة:\n' + tx;
      }).catch(function () {});
    }
    if (!configured()) { renderSetup(); renderStatus('اربط ' + name() + ' أولاً عشان الاتصال الصوتي يشتغل معاه مباشرة'); return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    var ov = el('div'); ov.id = 'amr-call'; ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'اتصال صوتي مباشر مع ' + name());
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:linear-gradient(160deg,#172B3A,#1d3a4d);color:#F7F6F2;display:flex;flex-direction:column;align-items:center;padding:28px 18px calc(20px + env(safe-area-inset-bottom));font-family:inherit';
    var ava = el('div', null, name().charAt(0) || 'ز');
    ava.style.cssText = 'width:104px;height:104px;border-radius:50%;display:grid;place-items:center;font-size:46px;font-weight:800;background:' + avatarGradient(name()) + ';box-shadow:0 10px 34px rgba(0,0,0,.35)';
    var ttl = el('div', null, name() + ' — اتصال صوتي مباشر');
    ttl.style.cssText = 'margin-top:16px;font-size:21px;font-weight:800;text-align:center';
    var sub = el('div', null, 'معاي أنا زولاي بصوتي أنا — بلا مفتاح Gemini وبلا صوت جهاز. بتكلم، وردي بيوصلك صوت مني ويتشغل طوالي.');
    sub.style.cssText = 'margin-top:6px;font-size:13px;opacity:.82;text-align:center;max-width:420px;line-height:1.7';
    var st = el('div', null, ''); st.setAttribute('role', 'status');
    st.style.cssText = 'margin-top:14px;font-size:16px;font-weight:700;min-height:24px;text-align:center';
    var log = el('div'); log.style.cssText = 'flex:1;width:100%;max-width:560px;overflow-y:auto;margin-top:12px;display:flex;flex-direction:column;gap:8px;padding:4px';
    var meter = el('div', null, 'بيانات المكالمة: 0 KB (صوت مضغوط)');
    meter.style.cssText = 'font-size:12px;opacity:.75;margin-top:8px';
    var row = el('div'); row.style.cssText = 'display:flex;gap:14px;align-items:center;margin-top:14px';
    var talkBtn = el('button', null, '🎙 اتكلم'); talkBtn.type = 'button';
    talkBtn.style.cssText = 'min-height:52px;padding:0 22px;border-radius:999px;border:0;background:#B69A68;color:#172B3A;font-size:16px;font-weight:800';
    var endBtn = el('button', null, '📞 إنهاء'); endBtn.type = 'button';
    endBtn.style.cssText = 'min-height:52px;padding:0 22px;border-radius:999px;border:0;background:#c0392b;color:#fff;font-size:16px;font-weight:800';
    row.append(talkBtn, endBtn);
    var typeRow = el('div'); typeRow.style.cssText = 'display:none;width:100%;max-width:560px;gap:8px;margin-top:12px';
    var typeIn = el('input'); typeIn.type = 'text'; typeIn.placeholder = 'اكتب كلامك هنا…';
    typeIn.style.cssText = 'flex:1;min-height:48px;border-radius:14px;border:0;padding:0 14px;font-size:16px';
    var typeBtn = el('button', null, 'إرسال'); typeBtn.type = 'button';
    typeBtn.style.cssText = 'min-height:48px;padding:0 18px;border-radius:14px;border:0;background:#B69A68;color:#172B3A;font-weight:800';
    typeRow.append(typeIn, typeBtn);
    ov.append(ava, ttl, sub, st, log, meter, typeRow, row);
    document.body.appendChild(ov);

    var alive = true, rec = null, listening = false, speaking = false,
        busy = false, bytes = 0, silenceT = null, finalBuf = '', interimBuf = '', recErrAt = 0;
    function setSt(t) { st.textContent = t; }
    function addLine(who, text) {
      var d = el('div', null, who + ': ' + text);
      d.style.cssText = 'background:rgba(255,255,255,.09);border-radius:14px;padding:10px 14px;line-height:1.8;font-size:15px;' +
        (who === 'انت' ? 'align-self:flex-start' : 'align-self:flex-end;background:rgba(182,154,104,.22)');
      log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
    }
    function countBytes(n) { bytes += n; meter.textContent = 'بيانات المكالمة: ' + formatSize(bytes) + ' (صوت زولاي مضغوط)'; }
    var voiceAudio = null, voiceUrl = null;
    function playVoice(src, done) {
      stopSpeaking();
      speaking = true; setSt('🔊 ' + name() + ' بيتكلم بصوتو… اضغط «اتكلم» للمقاطعة');
      voiceAudio = new Audio(src);
      var finished = false;
      function fin() { if (finished) return; finished = true; speaking = false; done && done(); }
      voiceAudio.onended = fin; voiceAudio.onerror = fin;
      var pr = voiceAudio.play();
      if (pr && pr.catch) pr.catch(fin);
    }
    function stopSpeaking() {
      speaking = false;
      if (voiceAudio) { try { voiceAudio.pause(); voiceAudio.removeAttribute('src'); } catch (e) {} voiceAudio = null; }
      if (voiceUrl) { try { URL.revokeObjectURL(voiceUrl); } catch (e) {} voiceUrl = null; }
    }
    function sendUtterance(text) {
      text = String(text || '').trim(); if (!text || busy || !alive) return;
      busy = true; stopListening();
      addLine('انت', text);
      setSt('⏳ وصلني كلامك، بجهز الرد…');
      var prompt = '[APEX-VOICE-CALL مكالمة صوتية داخل APEX — أنا فارس بتكلم معاك صوت وعايز صوتك انت زولاي، لا صوت جهاز. رد فوراً بأقصر رد منطوق بالعربية السودانية: جملة لثلاث جمل، بدون تنسيق أو قوائم أو روابط. إلزامي: ولّد ردك صوتاً بصوتك انت (tts بصوتك الافتراضي، عربي) واضغطه Opus أحادي 16kbps وأرفقه ملفاً مع نفس النص القصير؛ APEX حيشغل صوتك طوالي. ما ترد نص بس أبداً في المكالمة دي، وما تستخدم Gemini.]' + (callCtx ? '\n[سياق الدراسة: ' + callCtx + ']' : '') + '\n' + text;
      countBytes(prompt.length * 2);
      api.askFile(prompt, { visible: true, pollMs: 400, timeoutMs: 5 * 60 * 1000,
        onStatus: function () {} }).then(function (r) {
        busy = false; if (!alive) return;
        var reply = (r && r.text) || '';
        countBytes(reply.length * 2 + ((r && r.blob && r.blob.size) || 0));
        addLine(name(), reply || '🔊 رد صوتي من ' + name());
        if (r && r.blob) {
          voiceUrl = URL.createObjectURL(r.blob);
          playVoice(voiceUrl, function () { if (alive && !busy) startListening(); });
        } else startListening();
      }).catch(function (e) {
        busy = false; if (!alive) return;
        setSt('⚠ ' + ((e && e.message) || 'تعذر الرد') + ' — جرّب تاني');
        startListening();
      });
    }
    function startListening() {
      if (!alive || busy || speaking) return;
      if (!SR) {
        typeRow.style.display = 'flex';
        setSt('التعرف الصوتي ما متاح في المتصفح دا — اكتب كلامك وأنا أرد صوت');
        return;
      }
      if (listening) return;
      rec = new SR(); rec.lang = 'ar-SA'; rec.continuous = true; rec.interimResults = true;
      finalBuf = ''; interimBuf = '';
      rec.onresult = function (ev) {
        interimBuf = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var r = ev.results[i];
          if (r.isFinal) finalBuf += r[0].transcript + ' ';
          else interimBuf += r[0].transcript;
        }
        var heard = (finalBuf + interimBuf).trim();
        if (heard) setSt('🎙 سامعك: ' + heard);
        clearTimeout(silenceT);
        silenceT = setTimeout(function () {
          var t = (finalBuf || interimBuf).trim();
          finalBuf = ''; interimBuf = '';
          if (t) sendUtterance(t);
        }, finalBuf ? 450 : 650); /* fast endpointing: answer starts sooner */
      };
      rec.onerror = function (ev) {
        listening = false; recErrAt = Date.now();
        if (!alive || busy) return;
        if (ev && (ev.error === 'not-allowed' || ev.error === 'service-not-allowed')) {
          typeRow.style.display = 'flex';
          setSt('الميكروفون مرفوض — اسمح بيهو من إعدادات المتصفح، أو اكتب كلامك هنا');
        } else if (ev && ev.error !== 'aborted') {
          setSt('🎙 اضغط «اتكلم» وجرّب تاني');
        }
      };
      rec.onend = function () {
        listening = false;
        if (alive && !busy && !speaking && Date.now() - recErrAt > 4000 && !(finalBuf || interimBuf).trim()) {
          /* keep the call open like a real call: resume listening */
          setTimeout(function () { if (alive && !busy && !speaking) startListening(); }, 350);
        }
      };
      try { rec.start(); listening = true; setSt('🎙 سامعك… اتكلم'); }
      catch (e) { listening = false; }
    }
    function stopListening() {
      clearTimeout(silenceT);
      if (rec) { try { rec.onend = null; rec.stop(); } catch (e) {} rec = null; }
      listening = false;
    }
    talkBtn.onclick = function () {
      if (speaking) { stopSpeaking(); setSt('🎙 قاطعتني — سامعك'); }
      if (busy) { setSt('⏳ لحظة، بجهز الرد…'); return; }
      startListening();
    };
    typeBtn.onclick = function () { var t = typeIn.value; typeIn.value = ''; sendUtterance(t); };
    typeIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') typeBtn.onclick(); });
    function endCall() {
      alive = false; stopListening(); stopSpeaking();
      ov.remove(); zolaiCall = null;
      renderStatus('انتهت المكالمة مع ' + name());
    }
    endBtn.onclick = endCall;
    zolaiCall = { focus: function () { ov.scrollIntoView(); }, end: endCall };
    addLine(name(), 'ألو يا فارس، معاك ' + name() + '. اتكلم وأنا سامعك.');
    playVoice('audio/zolai-greeting.opus', function () { if (alive && !busy) startListening(); });
  }
  api.startZolaiCall = startZolaiCall;

  function schedulePoll() {
    clearTimeout(pollTimer); pollTimer = null;
    if (document.hidden || !configured()) return; /* v10: 5s poll while app visible, panel open or closed */
    var delay = pollDelay(msgs, pollFailures);
    nextRetryAt = Date.now() + delay;
    if (pollFailures > 0 || relayReachable === false) armRetryCountdown();
    pollTimer = setTimeout(function () { refreshInbox(); }, delay);
  }

  /* ---------- UI ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var css = [
    /* v5.349 Fariss: Zolai button = small floating pill, draggable, and it
       can never enter the bottom-bar zone in any interface (clamped in JS,
       default above the bar, hidden over full screens/readers/studio). */
    '#amr-fab{position:fixed;inset-inline-end:12px;bottom:calc(var(--bottom-h,68px) + 10px + env(safe-area-inset-bottom));z-index:9990;background:#5838B5;color:#fff;border:2px solid rgba(255,255,255,.35);border-radius:999px;min-width:0;min-height:44px;height:44px;padding:0 12px 0 8px;font-weight:900;font-size:13px;box-shadow:0 6px 18px rgba(40,20,90,.35);font-family:inherit;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}',
    '#amr-fab:active{cursor:grabbing}',
    '@media(min-width:901px){#amr-fab{bottom:16px}}',
    '#amr-fab .amr-badge{position:absolute;top:-6px;inset-inline-end:-6px;background:#DC2626;color:#fff;border-radius:999px;min-width:22px;height:22px;display:grid;place-items:center;font-size:12px;padding:0 6px}',
    '#amr-panel{position:fixed;inset:0;z-index:10000;background:#0B0918;display:none}',
    '#amr-panel.open{display:block}',
    '.amr-sheet{position:absolute;inset:0;width:100%;height:100%;max-width:none;margin:0;background:var(--surface,#fff);color:var(--text,#111);border-radius:0;display:flex;flex-direction:column;overflow:hidden;font-family:inherit}',
    '@media(min-width:1100px){.amr-sheet{max-width:980px;margin:0 auto;box-shadow:0 0 0 1px rgba(127,127,160,.25)}}',
    '.amr-head{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;border-bottom:1px solid var(--border,#ddd);flex-wrap:nowrap;flex:none}',
    '.amr-ava-mini{flex:0 0 30px;width:30px;height:30px;border-radius:50%;color:#fff;display:grid;place-items:center;font-weight:900;font-size:14px;align-self:flex-end;box-shadow:0 1px 4px rgba(10,8,40,.3)}',
    '.amr-row-a{display:flex;gap:7px;align-items:flex-end;align-self:flex-end;max-width:min(94%,680px)}',
    '.amr-row-a .amr-m.a{max-width:100%}',
    '#amr-fab{display:inline-flex;align-items:center;gap:6px}',
    '#amr-fab .amr-ava-mini{flex-basis:28px;width:28px;height:28px;border:2px solid rgba(255,255,255,.5);font-size:12px}',
    '.amr-ava{flex:0 0 42px;width:42px;height:42px;border-radius:50%;background:linear-gradient(145deg,#8B5CF6,#0EA5A4);background-size:cover;background-position:center;color:#fff;display:grid;place-items:center;font-weight:900;font-size:18px;border:2px solid rgba(255,255,255,.45);padding:0;cursor:pointer;font-family:inherit}',
    '.amr-ava-mini{background-size:cover;background-position:center}',
    '.amr-ava{position:relative}.amr-ava::after{content:"✎";position:absolute;inset:auto -3px -3px auto;width:17px;height:17px;border-radius:50%;background:#5838B5;color:#fff;font-size:10px;display:grid;place-items:center;border:1.5px solid #fff}',
    '.amr-ava-row{display:flex;align-items:center;gap:10px}',
    '.amr-ava-prev{flex:0 0 48px;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:900;font-size:20px;background-size:cover;background-position:center;border:2px solid rgba(255,255,255,.45)}',
    '.amr-who{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;justify-content:center;line-height:1.3;color:inherit}.amr-head b{font-size:1.05rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.amr-st{font-size:.8rem;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.amr-ic{flex:0 0 42px;width:42px;height:42px;border-radius:50%;border:0;background:transparent;color:inherit;font-size:19px;cursor:pointer;display:grid;place-items:center}',
    '.amr-btn{border:1px solid var(--border,#ccc);background:var(--surface2,#f3f4f6);color:inherit;border-radius:12px;padding:8px 12px;min-height:44px;font:inherit;font-weight:700;cursor:pointer}',
    '.amr-btn.primary{background:#6948CC;color:#fff;border-color:#6948CC}.amr-btn.danger{color:#DC2626}',
    '.amr-body{flex:1;min-height:0;overflow:auto;padding:14px 12px;display:flex;flex-direction:column;gap:6px;overflow-anchor:none;overscroll-behavior:contain}',
    '.amr-m{max-width:min(82%,560px);padding:8px 11px 6px;border-radius:14px;line-height:1.65;white-space:pre-wrap;word-break:break-word;box-shadow:0 1px 2px rgba(10,8,40,.18)}',
    '.amr-m.u{align-self:flex-start;background:linear-gradient(135deg,#6948CC,#4B3A9A);color:#fff;border-start-start-radius:4px}',
    '.amr-m.a{align-self:flex-end;max-width:min(88%,640px);background:var(--surface2,#f3f4f6);border:0;border-start-end-radius:4px}',
    '.amr-meta{font-size:.72rem;opacity:.8;margin-top:2px;text-align:end;direction:ltr}',
    '.amr-foot{border-top:0;box-sizing:border-box;width:100%;padding:6px 8px calc(10px + env(safe-area-inset-bottom));display:flex;gap:6px;align-items:flex-end;flex:none}',
    '.amr-img{display:block;width:100%;max-width:320px;height:auto;border-radius:12px;margin:4px 0;cursor:zoom-in;background:rgba(127,127,160,.15)}',
    '.amr-media{margin:4px 0}.amr-media video{display:block;width:100%;max-width:340px;aspect-ratio:16/9;border-radius:12px;background:#000}.amr-media audio{width:min(300px,100%);height:44px}',
    '.amr-filecard{display:flex;gap:10px;align-items:center;background:rgba(127,127,160,.16);border-radius:12px;padding:10px;cursor:pointer;min-width:min(260px,100%)}',
    '.amr-filecard .ic{font-size:26px}.amr-filecard .nm{font-weight:800;word-break:break-all}.amr-filecard .sz{font-size:.78rem;opacity:.8}',
    '.amr-progress{flex:none;display:none;flex-direction:column;gap:5px;padding:8px 12px;border-top:1px solid rgba(127,127,160,.25);font-size:.85rem;font-weight:800}',
    '.amr-prog-track{height:10px;border-radius:999px;background:rgba(127,127,160,.25);overflow:hidden}',
    '.amr-prog-fill{height:100%;width:0;background:linear-gradient(90deg,#0EA5A4,#6948CC);border-radius:999px;transition:width .3s}',
    '.amr-quotebar{flex:none;display:flex;gap:6px;align-items:center;padding:3px 8px;border-top:1px solid rgba(127,127,160,.25)}',
    '.amr-quotebar .amr-ic{flex:0 0 32px;width:32px;height:32px;min-width:32px!important;min-height:32px!important;font-size:15px}',
    '.amr-quote-text{flex:1;min-width:0;border-inline-start:3px solid #F59E0B;padding:2px 6px;font-size:.82rem;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.amr-chipbar{flex:none;display:flex;gap:8px;flex-wrap:wrap;padding:8px 10px;border-top:1px solid rgba(127,127,160,.25)}',
    '.amr-chip{display:flex;gap:8px;align-items:center;background:rgba(127,127,160,.16);border-radius:999px;padding:6px 10px;font-size:.85rem;font-weight:700;max-width:100%}',
    '.amr-chip img{width:34px;height:34px;object-fit:cover;border-radius:8px}.amr-chip button{border:0;background:transparent;color:inherit;font-weight:900;cursor:pointer}',
    '.amr-viewer .box{max-width:min(960px,100%);max-height:100%;display:flex;flex-direction:column;gap:10px;align-items:center}',
    '.amr-viewer video,.amr-viewer iframe{max-width:100%;max-height:78dvh;border:0;border-radius:12px;background:#000}.amr-viewer iframe{width:min(900px,94vw);height:78dvh;background:#fff}',
    '.amr-librow{display:flex;gap:10px;align-items:center;padding:10px;border:1px solid rgba(127,127,160,.3);border-radius:12px;cursor:pointer}',
    '.amr-viewer{position:fixed;inset:0;z-index:10001;background:rgba(5,4,16,.96);display:grid;place-items:center;padding:16px;box-sizing:border-box}',
    '.amr-viewer img{max-width:100%;max-height:100%;border-radius:10px}',
    '.amr-send{flex:0 0 46px;width:46px;height:46px;border-radius:50%;border:0;display:grid;place-items:center;background:#6948CC;color:#fff;cursor:pointer;box-shadow:0 2px 8px rgba(80,50,180,.4)}',
    '.amr-send:disabled{opacity:.55}',
    '[dir="rtl"] .amr-send svg{transform:scaleX(-1)}', /* Fariss 2026-12-29: send arrow was reversed in Arabic RTL */
    '.amr-foot{align-items:center}',
    '.amr-foot textarea{flex:1;min-width:0;min-height:42px;height:42px;max-height:120px;border:0;border-radius:22px;padding:10px 15px;line-height:1.45;overflow-y:auto;font:inherit;background:var(--surface2,#fff);color:inherit;resize:none;box-shadow:0 1px 3px rgba(10,8,40,.2)}',
    '.amr-form{display:flex;flex-direction:column;gap:10px}.amr-form label{font-weight:700;font-size:.9rem}',
    '.amr-form input[type=text],.amr-form input[type=url]{width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;background:inherit;color:inherit}',
    '.amr-note{font-size:.85rem;line-height:1.8;opacity:.85}.amr-err{color:#DC2626;font-weight:700}',
    '.amr-m{cursor:pointer;-webkit-touch-callout:none;user-select:none}.amr-m.sel{outline:3px solid #F59E0B}',
    '.amr-quote{border-inline-start:3px solid #F59E0B;background:rgba(127,127,160,.18);border-radius:8px;padding:4px 8px;margin-bottom:5px;font-size:.85rem;opacity:.92}',
    '.amr-authbar{flex:none;display:flex;gap:8px;align-items:center;padding:8px 12px;background:rgba(220,38,38,.14);border-bottom:1px solid rgba(220,38,38,.45);font-size:.88rem;font-weight:700}',
    '.amr-auth-tx{flex:1;min-width:0}',
    '.amr-pinbar{flex:none;display:flex;gap:8px;align-items:center;padding:7px 12px;background:rgba(245,158,11,.16);border-bottom:1px solid rgba(245,158,11,.4);font-size:.88rem;cursor:pointer}',
    /* v10 Fariss 2026-12-30: menu filled half the screen (390x470 measured).
       Root: .axd-chat>*{position:relative} overrode the fixed wrap, so it
       became a flex item stretching under the composer. Fixed !important +
       content-sized sheet: width/height fit the items, no wasted space. */
    '.amr-menu-wrap{position:fixed!important;inset:0;z-index:10002;background:rgba(5,4,16,.55);display:flex;align-items:flex-end;justify-content:center;padding:12px;padding-bottom:calc(12px + env(safe-area-inset-bottom));box-sizing:border-box}',
    '.amr-menu{width:min(300px,100%);height:fit-content;max-height:min(72dvh,560px);background:var(--surface,#fff);color:var(--text,#111);border-radius:18px;padding:6px;box-sizing:border-box;overflow:auto;box-shadow:0 16px 44px rgba(0,0,0,.4)}',
    '.amr-menu h4{margin:2px 8px 2px;font-size:.8rem;line-height:1.3;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.amr-menu button{display:flex;width:100%;min-height:44px;gap:10px;align-items:center;border:0;background:transparent;color:inherit;font:inherit;font-weight:700;line-height:1.3;padding:9px 10px;border-radius:11px;cursor:pointer;text-align:start}',
    '.amr-pdf-thumb{display:block;width:100%;max-height:230px;object-fit:contain;background:#fff;border-radius:10px;margin-bottom:8px}',
    '.amr-pdf-canvas{display:block;max-width:100%;max-height:72dvh;background:#fff;border-radius:10px}',
    '.amr-filecard .mid{flex:1;min-width:0}.amr-filecard .nm{overflow-wrap:anywhere}',
    '.amr-menu button:active{background:rgba(127,127,160,.18)}.amr-menu button.danger{color:#DC2626}',
    '.amr-selbar{flex:none;display:flex;gap:8px;align-items:center;padding:8px 10px;background:rgba(245,158,11,.16)}',
    '.amr-searchbar{flex:none;display:flex;gap:4px;align-items:center;padding:6px 10px;border-bottom:1px solid var(--border,#ddd)}',
    '.amr-searchbar input{flex:1;min-width:0;min-height:42px;border:1.5px solid var(--border,#ccc);border-radius:999px;padding:6px 14px;font:inherit;background:var(--surface2,#f3f4f6);color:inherit}',
    '.amr-searchcount{font-size:.82rem;font-weight:800;white-space:nowrap;opacity:.8}',
    '.amr-m.hit{outline:3px solid #F59E0B;outline-offset:2px}',
    '.amr-ic svg{display:block}.amr-ic:active{background:rgba(127,127,160,.18)}',
    '.amr-filecard{border:1px solid rgba(127,127,160,.3);background:linear-gradient(135deg,rgba(105,72,204,.14),rgba(14,165,164,.12))}',
    '.amr-filecard .ic{display:grid;place-items:center;width:46px;height:46px;flex:0 0 46px;border-radius:13px;background:linear-gradient(145deg,#6948CC,#0EA5A4);color:#fff}',
    '.amr-dlbtn{display:inline-flex;gap:7px;align-items:center;border:0;border-radius:999px;padding:9px 16px;font:inherit;font-weight:900;cursor:pointer;background:linear-gradient(135deg,#6948CC,#0EA5A4);color:#fff;box-shadow:0 4px 14px rgba(75,58,154,.35)}',
    '.amr-jump{position:static;flex:none;margin:6px auto;border:0;border-radius:999px;padding:10px 16px;font:inherit;font-weight:900;cursor:pointer;background:#5838B5;color:#fff}',
    '.amr-editbox{width:100%;box-sizing:border-box;min-height:90px;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;background:inherit;color:inherit}'
  ].join('');
  var style = el('style'); style.textContent = css; document.head.appendChild(style);

  var fab = el('button'); fab.id = 'amr-fab'; fab.type = 'button';
  var badge = el('span', 'amr-badge', ''); badge.style.display = 'none';
  var fabAva = el('span', 'amr-ava-mini', 'ز'); fabAva.setAttribute('aria-hidden', 'true');
  var fabLabel = el('span'); fab.append(fabAva, fabLabel, badge);
  document.body.appendChild(fab);

  /* v5.349: draggable small Zolai pill. Dragging never opens the chat,
     position persists, snaps to the nearest side edge, and the pill is
     clamped ABOVE the bottom bar (and inside the viewport) in every
     interface — it can never cover or fight the bottom navigation. */
  var FAB_POS_KEY = 'apex.muse.fabPos';
  var fabDraggedAt = 0;
  function fabBottomLimit() {
    var bar = window.innerWidth <= 900 ? 68 : 0; /* --bottom-h on phones */
    return window.innerHeight - bar - 8;
  }
  var FAB_TOP_LIMIT = 76; /* v5.368 Fariss: «الزر بيعلق» — the pill was
     sticking over the top search/chrome bar (saved drag position at y=8
     persisted forever). It may never enter the top-chrome zone again. */
  function fabClamp(x, y) {
    var w = fab.offsetWidth || 92, h = fab.offsetHeight || 44;
    var maxY = Math.max(FAB_TOP_LIMIT, fabBottomLimit() - h);
    return {
      x: Math.max(8, Math.min(x, window.innerWidth - w - 8)),
      y: Math.max(FAB_TOP_LIMIT, Math.min(y, maxY))
    };
  }
  function fabReset() {
    try { localStorage.removeItem(FAB_POS_KEY); } catch (e) {}
    fab.style.left = ''; fab.style.top = ''; fab.style.right = '';
    fab.style.bottom = ''; fab.style.insetInlineEnd = '';
  }
  function fabPlace(x, y, save) {
    var p = fabClamp(x, y);
    fab.style.left = p.x + 'px'; fab.style.top = p.y + 'px';
    fab.style.right = 'auto'; fab.style.bottom = 'auto'; fab.style.insetInlineEnd = 'auto';
    if (save) { try { localStorage.setItem(FAB_POS_KEY, JSON.stringify(p)); } catch (e) {} }
    return p;
  }
  (function initFabDrag() {
    try {
      var saved = JSON.parse(localStorage.getItem(FAB_POS_KEY) || 'null');
      if (saved && isFinite(saved.x) && isFinite(saved.y)) {
        if (saved.y < FAB_TOP_LIMIT) fabReset(); /* stuck-over-search position: forget it */
        else requestAnimationFrame(function () { fabPlace(saved.x, saved.y, false); });
      }
    } catch (e) {}
    var start = null;
    fab.addEventListener('pointerdown', function (e) {
      var r = fab.getBoundingClientRect();
      start = { px: e.clientX, py: e.clientY, x: r.left, y: r.top, moved: false };
      try { fab.setPointerCapture(e.pointerId); } catch (err) {}
    });
    fab.addEventListener('pointermove', function (e) {
      if (!start) return;
      if (e.pointerType === 'mouse' && !e.buttons) { endDrag(); return; } /* missed pointerup: never stay stuck dragging */
      var dx = e.clientX - start.px, dy = e.clientY - start.py;
      if (!start.moved && Math.hypot(dx, dy) < 7) return;
      start.moved = true;
      fabPlace(start.x + dx, start.y + dy, false);
    });
    function endDrag() {
      if (!start) return;
      if (start.moved) {
        fabDraggedAt = Date.now();
        var r = fab.getBoundingClientRect();
        var snapX = (r.left + r.width / 2 < window.innerWidth / 2) ? 8 : window.innerWidth - r.width - 8;
        fabPlace(snapX, r.top, true);
      }
      start = null;
    }
    fab.addEventListener('pointerup', endDrag);
    fab.addEventListener('pointercancel', endDrag);
    fab.addEventListener('lostpointercapture', endDrag);
    addEventListener('blur', endDrag);
    document.addEventListener('visibilitychange', function () { if (document.hidden) endDrag(); });
    addEventListener('resize', function () {
      if (fab.style.left) { var r = fab.getBoundingClientRect();
        if (r.top < FAB_TOP_LIMIT) fabReset(); else fabPlace(r.left, r.top, true); }
    });
    fab.addEventListener('contextmenu', function (e) { e.preventDefault(); fabReset(); }); /* long-press/right-click: unstick to default */
  })();

  var panel = el('div'); panel.id = 'amr-panel'; panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'دردشة Muse داخل APEX');
  var sheet = el('div', 'amr-sheet');
  var head = el('div', 'amr-head');
  var SVG = {
    back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>',
    tools: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a3 3 0 0 1 6 0v2M3 13h18"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"/></svg>',
    clip: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 12.5-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8L13 4.9a3.7 3.7 0 0 1 5.2 5.2l-8.2 8.2a1.85 1.85 0 0 1-2.6-2.6l7.4-7.4"/></svg>',
    image: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 3.5 3.5L16 13l4 4"/></svg>',
    file: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/></svg>',
    video: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/></svg>',
    audio: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0 4.5-4.5M12 15 7.5 10.5M4 20h16"/></svg>'
  };
  var closeBtn = el('button', 'amr-ic'); closeBtn.innerHTML = SVG.back; closeBtn.type = 'button';
  closeBtn.title = 'رجوع'; closeBtn.setAttribute('aria-label', 'رجوع من الدردشة');
  var avatar = el('button', 'amr-ava', 'ز'); avatar.type = 'button';
  avatar.title = 'اضغط لإضافة صورة أفاتار من المعرض';
  avatar.setAttribute('aria-label', 'إضافة أو تغيير صورة أفاتار Muse من المعرض');
  avatar.onclick = function () { pickAvatar('muse'); };
  var title = el('b'); var status = el('span', 'amr-st'); status.setAttribute('role', 'status');
  var who = el('div', 'amr-who'); who.append(title, status);
  var searchBtn = el('button', 'amr-ic'); searchBtn.type = 'button'; searchBtn.innerHTML = SVG.search;
  searchBtn.title = 'بحث في الرسائل'; searchBtn.setAttribute('aria-label', 'بحث في الرسائل');
  var setBtn = el('button', 'amr-ic'); setBtn.innerHTML = SVG.gear; setBtn.type = 'button';
  setBtn.title = 'إعدادات الربط'; setBtn.setAttribute('aria-label', 'إعدادات الربط');
  var callBtn = el('button', 'amr-ic'); callBtn.type = 'button';
  callBtn.innerHTML = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z"/></svg>';
  callBtn.title = 'اتصال صوتي مباشر مع ' + name() + ' (Muse) — بلا مفتاح Gemini';
  callBtn.setAttribute('aria-label', 'اتصال صوتي مباشر مع ' + name());
  callBtn.onclick = function () { startZolaiCall(); };
  head.append(closeBtn, avatar, who, callBtn, searchBtn, setBtn);
  var searchBar = el('div', 'amr-searchbar'); searchBar.style.display = 'none';
  var searchInput = el('input'); searchInput.type = 'search'; searchInput.placeholder = 'ابحث في الرسائل…';
  searchInput.setAttribute('aria-label', 'بحث في الرسائل');
  var searchCount = el('span', 'amr-searchcount', '');
  var searchPrev = el('button', 'amr-ic', '↑'); searchPrev.type = 'button'; searchPrev.setAttribute('aria-label', 'النتيجة السابقة');
  var searchNext = el('button', 'amr-ic', '↓'); searchNext.type = 'button'; searchNext.setAttribute('aria-label', 'النتيجة التالية');
  var searchClose = el('button', 'amr-ic', '✕'); searchClose.type = 'button'; searchClose.setAttribute('aria-label', 'إغلاق البحث');
  searchBar.append(searchInput, searchCount, searchPrev, searchNext, searchClose);
  var body = el('div', 'amr-body');
  var foot = el('div', 'amr-foot');
  var fileBtn = el('button', 'amr-ic'); fileBtn.innerHTML = SVG.clip; fileBtn.type = 'button'; fileBtn.title = 'إرفاق ملف'; fileBtn.setAttribute('aria-label', 'إرفاق ملف');
  var fileInput = el('input'); fileInput.type = 'file'; fileInput.multiple = true; fileInput.accept = '*/*'; fileInput.hidden = true;
  var input = el('textarea'); input.maxLength = MAX_TEXT;
  input.setAttribute('aria-label', 'رسالتك إلى ' + name());
  var sendBtn = el('button', 'amr-send'); sendBtn.type = 'button';
  sendBtn.title = 'إرسال'; sendBtn.setAttribute('aria-label', 'إرسال');
  sendBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>';
  foot.append(fileBtn, fileInput, input, sendBtn);
  var pinBar = el('div', 'amr-pinbar'); pinBar.style.display = 'none';
  var selBar = el('div', 'amr-selbar'); selBar.style.display = 'none';
  var chipBar = el('div', 'amr-chipbar'); chipBar.style.display = 'none';
  var progBar = el('div', 'amr-progress'); progBar.id = 'amr-progress';
  var progLabel = el('div', 'amr-prog-label'); var progTrack = el('div', 'amr-prog-track');
  progTrack.appendChild(el('div', 'amr-prog-fill')); progBar.append(progLabel, progTrack);
  var quoteBar = el('div', 'amr-quotebar'); quoteBar.id = 'amr-quotebar'; quoteBar.style.display = 'none';
  var quoteText = el('span', 'amr-quote-text');
  var quoteCancel = el('button', 'amr-ic', '✕'); quoteCancel.type = 'button';
  quoteCancel.title = 'إلغاء الاقتباس'; quoteCancel.setAttribute('aria-label', 'إلغاء الاقتباس');
  quoteCancel.onclick = function () { quoteCtx = null; renderQuoteBar(); };
  quoteBar.append(quoteText, quoteCancel);
  var jumpBtn = el('button', 'amr-jump', '↓ رسائل جديدة'); jumpBtn.type = 'button'; jumpBtn.style.display = 'none';
  jumpBtn.setAttribute('aria-label', 'النزول إلى أحدث رسالة');
  jumpBtn.onclick = function () { stickBottom = true; body.scrollTop = body.scrollHeight; jumpBtn.style.display = 'none'; };
  var stickBottom = true, anchorTop = 0; // v5.333 user intent + reading anchor
  body.addEventListener('scroll', function () { if (render._busy) return; stickBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 80; if (!stickBottom) anchorTop = body.scrollTop; if (stickBottom) jumpBtn.style.display = 'none'; }, { passive: true });
  var authBar = el('div', 'amr-authbar'); authBar.id = 'amr-authbar'; authBar.style.display = 'none';
  authBar.setAttribute('role', 'alert');
  var authTx = el('span', 'amr-auth-tx');
  var relinkBtn = el('button', 'amr-btn primary', 'إعادة الربط'); relinkBtn.type = 'button';
  relinkBtn.onclick = function () {
    inboxEtag = null; authError = 0; paintAuthBar();
    renderSetup(null, { base: cfg && cfg.base, name: name(), consent: true });
  };
  authBar.append(authTx, relinkBtn);
  sheet.append(head, authBar, searchBar, pinBar, body, selBar, progBar, chipBar, quoteBar, jumpBtn, foot); panel.appendChild(sheet); document.body.appendChild(panel);

  function unread() {
    var seen = load(SEEN_KEY, 0);
    return msgs.filter(function (m) { return !isInternalMsg(m) && m.state === 'answered' && m.reply && (m.reply.ts || m.ts || 0) > seen; }).length;
  }
  function renderFab() {
    fabLabel.textContent = museButtonLabel(name(), relayReachable);
    fab.title = 'دردشة ' + name() + ' داخل APEX';
    fab.setAttribute('aria-label', 'فتح دردشة ' + name());
    var n = unread(); badge.textContent = n; badge.style.display = n ? 'grid' : 'none';
  }
  function renderStatus(extra) {
    if (title.textContent !== name()) title.textContent = name();
    applyAvatar(avatar, 'muse', name().charAt(0) || 'M', avatarGradient(name()));
    applyAvatar(fabAva, 'muse', name().charAt(0) || 'M', avatarGradient(name()));
    var parts = [];
    var relayTx = relayStatusText({ reachable: relayReachable, failStreak: relayFailStreak, lastOkAt: lastRelayOkAt, nextRetryAt: nextRetryAt }, Date.now());
    if (relayTx) parts.push(relayTx);
    else if (!navigator.onLine && relayReachable !== true) parts.push('حالة النت غير مؤكدة — بنجرّب الإرسال فعليًا');
    else if (configured() && museLinked === false) parts.push('⚠ ' + name() + ' لم يُربط بهذا الصندوق بعد — افتح الإعدادات وأظهر كود الربط');
    else if (configured()) parts.push(lastSeenLabel(museOnline, lastMuseTs));
    else parts.push('غير مربوط بعد');
    if (outbox.length) parts.push(outbox.length + ' بانتظار الإرسال');
    if (extra) parts.push(extra);
    var stText = parts.join(' · '); if (status.textContent !== stText) status.textContent = stText;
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
    sheet.appendChild(wrap); // inside themed chat: computed contrast applies
  }
  function msgMenu(m, isReply) {
    var text = isReply ? (m.reply && m.reply.text || '') : m.text;
    var items = [];
    items.push({ icon: '📋', label: 'نسخ', fn: function () { copyText(text); renderStatus('تم النسخ'); } });
    if (!isReply) items.push({ icon: '✏️', label: 'تعديل', fn: function () { editMsg(m); } });
    items.push({ icon: '↩️', label: 'رد باقتباس', fn: function () { setQuote(m, isReply); } });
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
        { icon: '✓', label: 'الحالة: ' + stateLabel(m.state, name(), museLinked), fn: function () {} },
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
    sheet.appendChild(wrap); ta.focus();
  }
  /* ---------- v5.323 swipe-to-reply (touch + mouse, WhatsApp-style) ----------
     Drag a bubble toward the centre; past the threshold the quote bar
     appears above the composer (cancellable) and the sent bubble shows
     the quote. The quote also reaches the relay/Muse. */
  function quoteTextFor(m, isReply) {
    var who = isReply ? name() : 'أنا';
    var body = isReply ? (m.reply && m.reply.text || '') : m.text;
    if (!body || body === '(ملف)') {
      var att = isReply ? (m.reply && m.reply.att_name) : m.attachment_name;
      body = att ? '📎 ' + att : '(ملف)';
    }
    return who + ': ' + body.slice(0, 200);
  }
  function setQuote(m, isReply) {
    quoteCtx = quoteTextFor(m, isReply);
    renderQuoteBar();
    input.focus();
  }
  function renderQuoteBar() {
    var bar = document.getElementById('amr-quotebar');
    if (!bar) return;
    bar.style.display = quoteCtx ? 'flex' : 'none';
    if (quoteCtx) bar.querySelector('.amr-quote-text').textContent = '↩️ ' + quoteCtx;
  }
  function bindSwipe(node, m, isReply) {
    var sx = 0, sy = 0, dx = 0, active = false, fired = false;
    var dir = isReply ? 1 : -1; // toward centre: reply bubbles sit at end
    node.style.touchAction = 'pan-y';
    node.addEventListener('pointerdown', function (e) {
      if (selectMode) return;
      sx = e.clientX; sy = e.clientY; dx = 0; active = true; fired = false;
    });
    node.addEventListener('pointermove', function (e) {
      if (!active) return;
      dx = e.clientX - sx;
      var dy = e.clientY - sy;
      if (Math.abs(dy) > Math.abs(dx) * 1.5) { active = false; node.style.transform = ''; return; }
      var move = Math.max(0, Math.min(72, dx * dir));
      node.style.transform = move ? 'translateX(' + (move * dir) + 'px)' : '';
      if (move >= 56 && !fired) {
        fired = true;
        if (navigator.vibrate) navigator.vibrate(15);
        setQuote(m, isReply);
      }
    });
    function end() {
      active = false;
      node.style.transition = 'transform .18s';
      node.style.transform = '';
      setTimeout(function () { node.style.transition = ''; }, 200);
    }
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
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
    visibleMsgs(msgs).forEach(function (m) {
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
  /* v10 Fariss 2026-12-30: PDF preview was a grey box with a broken-file
     icon (blob iframe: Android Chrome has no PDF plugin), while APEX's own
     pdf.js reader works. Preview now renders the real first page with the
     same bundled pdf.js. Data guard: the bubble thumbnail only renders
     when pdf.js is already on the device (loaded or in the SW cache);
     otherwise a clear file card with «فتح» shows, and pdf.js loads only
     on his explicit press in the viewer. Never a grey broken box. */
  var pdfjsLibP = null, pdfThumbCache = {};
  function loadPdfjsForChat() {
    if (pdfjsLibP) return pdfjsLibP;
    pdfjsLibP = new Promise(function (resolve, reject) {
      function go() {
        var S = window.__PDFJS_SRC;
        if (!S) { reject(new Error('pdfjs source empty')); return; }
        var fromB64 = function (b64) { var bin = atob(b64), u8 = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          return URL.createObjectURL(new Blob([u8], { type: 'text/javascript' })); };
        import(fromB64(S.lib)).then(function (mod) {
          mod.GlobalWorkerOptions.workerSrc = fromB64(S.worker);
          resolve(mod);
        }, reject);
      }
      if (window.__PDFJS_SRC) { go(); return; }
      var sc = document.createElement('script');
      sc.src = './pdfjs-src.js?v=5.163';
      sc.onload = go;
      sc.onerror = function () { pdfjsLibP = null; reject(new Error('تعذّر تحميل قارئ PDF')); };
      document.head.appendChild(sc);
    });
    return pdfjsLibP;
  }
  function pdfjsAlreadyOnDevice() {
    if (window.__PDFJS_SRC) return Promise.resolve(true);
    if (!window.caches || !caches.match) return Promise.resolve(false);
    return caches.match('./pdfjs-src.js?v=5.163', { ignoreSearch: true })
      .then(function (r) { return !!r; }).catch(function () { return false; });
  }
  function attBlob(att, mime) {
    if (att.blob) return att.blob;
    if (att.b64) return base64Blob(att.b64, mime);
    return null;
  }
  /* v10.16: chat audio attachments play through ApexPersistentAudio, not
     a bubble-owned <audio>: render() rebuilds chat DOM on poll/new
     messages, which removed the playing element and stopped the sound
     (and leaked a fresh blob URL per render). The persistent element
     lives outside #view, so closing the chat/viewer or opening a PDF
     keeps it playing, controlled from the mini bar. Returns false when
     the service/blob is unavailable so callers keep the old element. */
  function playAttAudio(att, mime) {
    var PA = window.ApexPersistentAudio;
    if (!PA) return false;
    var blob = attBlob(att, mime);
    if (!blob && !att.url) return false;
    var seed = (att.name || '') + '|' + (att.size || b64Bytes(att.b64)) + '|' + (mime || '') + '|' +
      (att.b64 ? att.b64.length + ':' + att.b64.slice(0, 48) + ':' + att.b64.slice(-48) : (att.url || ''));
    var h = 5381;
    for (var i = 0; i < seed.length; i++) h = ((h << 5) + h + seed.charCodeAt(i)) >>> 0;
    PA.load({ id: 'muse-att:' + h.toString(36), title: att.name || 'رسالة صوتية',
              route: (location.hash || '').replace(/^#\//, ''),
              blob: blob || undefined, url: blob ? undefined : att.url, autoplay: true });
    return true;
  }
  function renderPdfPage(att, mime, pageNo, canvas, targetW) {
    var blob = attBlob(att, mime);
    if (!blob) return Promise.reject(new Error('no blob'));
    return loadPdfjsForChat().then(function (pdfjs) {
      return blob.arrayBuffer().then(function (buf) {
        var task = pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false,
          wasmUrl: new URL('assets/vendor/pdfjs/wasm/', document.baseURI).href });
        return task.promise.then(function (pdf) {
          var n = Math.min(Math.max(1, pageNo || 1), pdf.numPages);
          return pdf.getPage(n).then(function (page) {
            var vp0 = page.getViewport({ scale: 1 });
            var scale = Math.min(2, (targetW || 640) / vp0.width);
            var vp = page.getViewport({ scale: scale });
            canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
            return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise
              .then(function () { var total = pdf.numPages; try { task.destroy(); } catch (e) {} return { page: n, total: total }; });
          });
        });
      });
    });
  }
  function openViewer(att) {
    var mime = sniffMime(att.b64, att.mime, att.name), kind = mediaKind(mime, att.name);
    /* audio goes to the persistent player: no viewer-owned blob URL to
       revoke on close, and closing the viewer must not stop the sound */
    var persistentAudio = kind === 'audio' && !!window.ApexPersistentAudio;
    var url = persistentAudio ? null : (att.url || URL.createObjectURL(base64Blob(att.b64, mime)));
    var v = el('div', 'amr-viewer'); var box = el('div', 'box');
    var cap = el('div', null, (att.name || 'مرفق') + ' · ' + formatSize(att.size || b64Bytes(att.b64)));
    cap.style.cssText = 'color:#fff;font-weight:800;text-align:center;word-break:break-all';
    var node;
    if (kind === 'image') { node = el('img'); node.src = url; node.alt = att.name || ''; }
    else if (kind === 'video') { node = el('video'); node.src = url; node.controls = true; node.autoplay = true; }
    else if (kind === 'audio' && persistentAudio) {
      node = el('div'); node.style.cssText = 'display:flex;flex-direction:column;gap:10px;align-items:center;color:#fff;text-align:center';
      var replay = el('button', 'amr-btn primary', '▶ تشغيل — يستمر في أي مكان داخل APEX'); replay.type = 'button';
      replay.onclick = function (e) { e.stopPropagation(); playAttAudio(att, mime); };
      node.append(el('div', null, '🎵 الصوت شغال من شريط الصوت أسفل الشاشة — اقفل العارض وافتح PDF أو أي قسم وحيستمر.'), replay);
      playAttAudio(att, mime);
    }
    else if (kind === 'audio') { node = el('audio'); node.src = url; node.controls = true; node.autoplay = true; }
    else if (kind === 'pdf') {
      node = el('div'); node.style.cssText = 'display:flex;flex-direction:column;gap:8px;align-items:center;max-width:100%';
      var pc = el('canvas', 'amr-pdf-canvas'); pc.setAttribute('aria-label', 'صفحة PDF');
      var pstat = el('div', null, 'جارٍ تجهيز أول صفحة…');
      pstat.style.cssText = 'color:#fff;font-weight:700;text-align:center';
      var pager = el('div'); pager.style.cssText = 'display:flex;gap:8px;align-items:center';
      var prevB = el('button', 'amr-btn', 'السابق'); prevB.type = 'button';
      var nextB = el('button', 'amr-btn', 'التالي'); nextB.type = 'button';
      var pageNo = 1, pageTotal = 0;
      var showPage = function () {
        pstat.textContent = 'جارٍ تجهيز الصفحة ' + pageNo + '…';
        renderPdfPage(att, mime, pageNo, pc, Math.min(900, window.innerWidth * 2)).then(function (r) {
          pageNo = r.page; pageTotal = r.total;
          pstat.textContent = 'صفحة ' + r.page + ' من ' + r.total;
          prevB.disabled = r.page <= 1; nextB.disabled = r.page >= r.total;
        }).catch(function (e) {
          pstat.textContent = 'تعذّرت معاينة الصفحة هنا (' + String((e && e.message) || e).slice(0, 80) + ') — احفظ الملف وافتحه من مكتبة APEX، الملف نفسه سليم';
        });
      };
      prevB.onclick = function (e) { e.stopPropagation(); if (pageNo > 1) { pageNo--; showPage(); } };
      nextB.onclick = function (e) { e.stopPropagation(); if (!pageTotal || pageNo < pageTotal) { pageNo++; showPage(); } };
      pager.append(prevB, pstat, nextB);
      node.append(pc, pager);
      showPage();
    }
    else { node = el('div', null, '📄'); node.style.fontSize = '72px'; }
    var row = el('div'); row.style.cssText = 'display:flex;gap:8px';
    var dl = el('button', 'amr-btn primary', '⬇️ حفظ الملف'); dl.type = 'button';
    dl.onclick = function (e) { e.stopPropagation(); downloadBlob(att.blob || base64Blob(att.b64, mime), att.name || 'apex-muse-attachment'); };
    var cl = el('button', 'amr-btn', '✕'); cl.type = 'button';
    cl.onclick = function () { v.remove(); if (url && !att.url) URL.revokeObjectURL(url); };
    row.append(dl, cl); box.append(cap, node, row); v.appendChild(box);
    v.onclick = function (e) { if (e.target === v) { v.remove(); if (url && !att.url) URL.revokeObjectURL(url); } };
    sheet.appendChild(v);
  }
  function renderMedia(att) {
    var wrap = el('div', 'amr-media');
    var mime = sniffMime(att.b64, att.mime, att.name), kind = mediaKind(mime, att.name);
    var size = att.size || b64Bytes(att.b64);
    if (att.needsDownload) {
      var card0 = el('div', 'amr-filecard');
      var ic0 = el('span', 'ic'); ic0.innerHTML = SVG[kind] || SVG.file;
      var mid0 = el('span'); mid0.append(el('div', 'nm', att.name || 'ملف'),
        el('div', 'sz', att.failed ? att.failed
          : (size ? formatSize(size) : 'الحجم غير معروف') + ' · اضغط تنزيل عشان ينزل هذا الملف وحده'));
      var dl0 = el('button', 'amr-dlbtn'); dl0.type = 'button';
      dl0.innerHTML = SVG.download + '<span>' + (att.failed ? 'إعادة المحاولة' : 'تنزيل') + '</span>';
      dl0.setAttribute('aria-label', 'تنزيل ' + (att.name || 'الملف'));
      dl0.onclick = function (e) { e.stopPropagation(); dl0.disabled = true;
        dl0.querySelector('span').textContent = 'جارٍ التنزيل…'; att.onDownload && att.onDownload(); };
      card0.append(ic0, mid0, dl0); wrap.appendChild(card0); return wrap;
    }
    if (!att.b64 && !att.url) {
      var wait = el('div', 'amr-filecard');
      var prog = att.progress ? ' — ' + progressPct(att.progress.done, att.progress.total) +
        '% (جزء ' + att.progress.done + '/' + att.progress.total + ')' : ' — جارٍ التحميل…';
      var icw = el('span', 'ic'); icw.innerHTML = SVG[kind] || SVG.file;
      var progSpan = el('span', null, prog);
      if (att.progId) progSpan.dataset.prog = att.progId;
      wait.append(icw, el('span', null, att.name || 'مرفق'), progSpan);
      wrap.appendChild(wait); return wrap;
    }
    if (kind === 'image') {
      var img = el('img', 'amr-img'); img.alt = att.name || 'صورة';
      /* v5.353: reserve the known aspect ratio so a rebuilt bubble never
         collapses then expands (messages bouncing up/down). */
      var dimKey = (att.name || '') + ':' + size;
      var dim = mediaDims[dimKey];
      if (dim) img.style.aspectRatio = dim;
      else img.style.minHeight = '160px';
      img.onload = function () { if (img.naturalWidth && img.naturalHeight) { mediaDims[dimKey] = img.naturalWidth + '/' + img.naturalHeight; img.style.aspectRatio = mediaDims[dimKey]; img.style.minHeight = ''; } };
      img.onerror = function () {
        var fc = el('div', 'amr-filecard');
        var fic = el('span', 'ic'); fic.innerHTML = SVG.image;
        var fmid = el('span', 'mid'); fmid.append(el('div', 'nm', att.name || 'صورة'),
          el('div', 'sz', formatSize(size) + ' · تعذّرت المعاينة'));
        var fob = el('button', 'amr-dlbtn', 'فتح'); fob.type = 'button';
        fob.onclick = function (e) { e.stopPropagation(); openViewer(att); };
        fc.append(fic, fmid, fob); img.replaceWith(fc);
      };
      img.src = att.url || ('data:' + mime + ';base64,' + att.b64);
      img.onclick = function () { openViewer(att); };
      wrap.appendChild(img);
    } else if (kind === 'audio' && window.ApexPersistentAudio) {
      /* persistent player (see playAttAudio): a bubble-owned element was
         removed by the next chat render and the sound stopped */
      var playB = el('button', 'amr-dlbtn', '▶ تشغيل الصوت — يستمر في أي مكان داخل APEX');
      playB.type = 'button'; playB.style.minHeight = '48px';
      playB.setAttribute('aria-label', 'تشغيل ' + (att.name || 'الرسالة الصوتية'));
      playB.onclick = function (e) { e.stopPropagation(); playAttAudio(att, mime); };
      wrap.appendChild(playB);
    } else if (kind === 'video' || kind === 'audio') {
      var av = el(kind); av.controls = true; av.preload = 'metadata';
      av.src = att.url || URL.createObjectURL(base64Blob(att.b64, mime));
      wrap.appendChild(av);
    } else {
      var card = el('div', 'amr-filecard');
      card.style.flexWrap = 'wrap';
      var mid = el('span', 'mid'); mid.append(el('div', 'nm', att.name || 'ملف'),
        el('div', 'sz', formatSize(size) + (kind === 'pdf' ? ' · PDF' : '')));
      var icc = el('span', 'ic'); icc.innerHTML = SVG[kind] || SVG.file;
      var openB = el('button', 'amr-dlbtn', 'فتح'); openB.type = 'button';
      openB.setAttribute('aria-label', 'فتح ' + (att.name || 'الملف'));
      openB.onclick = function (e) { e.stopPropagation(); openViewer(att); };
      card.append(icc, mid, openB);
      if (kind === 'pdf') {
        /* first-page thumbnail only if pdf.js already on device (no
           heavy download on mobile data); cached per file afterwards */
        var tkey = (att.name || '') + ':' + size;
        var showThumb = function (src) {
          var thumb = el('img', 'amr-pdf-thumb'); thumb.alt = 'أول صفحة من ' + (att.name || 'PDF');
          thumb.style.flexBasis = '100%'; thumb.src = src;
          card.insertBefore(thumb, card.firstChild);
        };
        if (pdfThumbCache[tkey]) showThumb(pdfThumbCache[tkey]);
        else pdfjsAlreadyOnDevice().then(function (yes) {
          if (!yes) return;
          var tc = document.createElement('canvas');
          return renderPdfPage(att, mime, 1, tc, 560).then(function () {
            pdfThumbCache[tkey] = tc.toDataURL('image/jpeg', 0.72);
            showThumb(pdfThumbCache[tkey]);
          });
        }).catch(function () { /* card stays clear with فتح */ });
      }
      card.onclick = function () { openViewer(att); };
      wrap.appendChild(card); return wrap;
    }
    var meta = el('div', 'amr-meta', (att.name ? att.name + ' · ' : '') + formatSize(size));
    wrap.appendChild(meta);
    return wrap;
  }
  var searchQuery = '', searchHits = [], searchIdx = -1;
  var mediaDims = {}; // v5.353 remembered image aspect ratios
  /* v5.326: sub-views (connect guide/setup/settings/linked/media/library)
     stay pinned until the user closes them with back — polling re-renders
     must never yank them away (Fariss: guide vanished too fast). */
  var pinnedView = false;
  function renderChat() { pinnedView = false; lastRenderSig = null; render(); } // v5.353 body held a sub-view: force rebuild
  var lastRenderSig = null;
  /* v5.353 Fariss: «الرسائل بتتحرك فوق وتحت براها» — polling (1.5-4s)
     rebuilt the WHOLE message DOM on every tick even when nothing
     changed: scrollHeight collapsed, scrollTop clamped up, then the
     restore pushed it back down; images re-decoded 0->full height.
     Fix: signature of everything visible; unchanged => zero DOM work. */
  function renderSignature(vis) {
    try {
      return JSON.stringify([name(), selectMode, selected, searchQuery,
        Object.keys(mediaCache).sort(),
        /* v10-max: progress PERCENT excluded — every chunk tick rebuilt
           the whole message DOM (scroll fight + image re-decode). Only
           start/finish (keys) rebuild; % updates in place below.
           dlFailed keys included: a failed download must repaint. */
        Object.keys(upProgress).sort(), Object.keys(dlProgress).sort(), Object.keys(dlFailed).sort(),
        vis.map(function (m) { return [m.id, m.client_id, m.text, m.edited, m.quote, m.state, m.ts, m.pinned, m.reply_pinned,
          m.attachment_name, m.attachment_size, m.attachment_b64 ? m.attachment_b64.length : 0,
          m.reply ? [m.reply.text, m.reply.ts, m.reply.quote, m.reply.att_name, m.reply.att_size,
            m.reply.b64 ? m.reply.b64.length : 0, m.reply.has_b64 ? 1 : 0] : null]; })]);
    } catch (e) { return null; }
  }
  function render() {
    renderStatus();
    if (pinnedView) return;
    if (!panel.classList.contains('open')) return;
    if (!configured()) { lastRenderSig = null; return renderSetup(); }
    if (cfg.pending_muse_token && !cfg.pending_ack) { lastRenderSig = null; return renderLinked(cfg.pending_muse_token, cfg.base); }
    /* v5.325: never yank the reader to the end — polling re-renders keep
       the scroll position (search/scroll-up stay put); only stick to the
       bottom when already near it. */
    var prevTop = body.scrollTop;
    var nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 160;
    var vis = visibleMsgs(msgs);
    var sig = renderSignature(vis);
    if (sig && sig === lastRenderSig && body.childNodes.length) {
      body.querySelectorAll('[data-prog]').forEach(function (n) {
        var pr = upProgress[n.dataset.prog] || dlProgress[n.dataset.prog];
        if (pr) n.textContent = ' — ' + progressPct(pr.done, pr.total) + '% (جزء ' + pr.done + '/' + pr.total + ')';
      });
      foot.style.display = ''; return;
    }
    lastRenderSig = sig;
    var newVisible = vis.length > (render._seen || 0) || vis.some(function (m) { return m.reply && (m.reply.ts || m.ts || 0) > (render._seenTs || 0); });
    var frag = document.createDocumentFragment(); // v5.353 build off-DOM, swap once
    if (!vis.length) frag.appendChild(el('div', 'amr-note',
      'هذه دردشتك مع ' + name() + ' الحقيقي داخل APEX. الرسالة تصل صندوقه، ويرد عند متابعته — بلا أي خروج من التطبيق وبلا بديل آخر.'));
    var lastReply = null;
    vis.forEach(function (m) {
      var u = el('div', 'amr-m u' + (selected[m.client_id] ? ' sel' : ''));
      if (m.quote) u.appendChild(el('div', 'amr-quote', m.quote));
      if (m.attachment_name || m.attachment_b64) {
        var own = mediaCache['att:' + m.client_id];
        u.appendChild(renderMedia({ b64: m.attachment_b64, url: own && own.url, blob: own && own.blob,
          name: m.attachment_name, mime: m.attachment_mime, size: m.attachment_size,
          progress: upProgress[m.client_id] || null, progId: m.client_id }));
      }
      if (m.text && m.text !== '(ملف)') u.appendChild(el('div', null, m.text + (m.edited ? '  (معدّلة)' : '')));
      else if (m.edited) u.appendChild(el('div', null, '(معدّلة)'));
      bindLongPress(u, m, false); bindSwipe(u, m, false);
      var tick = m.state === 'answered' ? '✓✓' : (m.state === 'queued_offline' ? '🕐' : '✓');
      var when = m.ts ? new Date(m.ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
      u.appendChild(el('div', 'amr-meta', (when ? when + ' ' : '') + tick + (m.state === 'queued_offline' || m.state === 'pending' || m.state === 'claimed' ? ' ' + stateLabel(m.state, name()) : '')));
      frag.appendChild(u);
      if (m.reply && (m.reply.text || '') === lastReply && !m.reply.b64) return; // no repeated identical replies
      if (m.reply) { lastReply = m.reply.text || '';
        var a = el('div', 'amr-m a' + (selected[m.client_id + ':r'] ? ' sel' : ''));
        bindLongPress(a, m, true); bindSwipe(a, m, true);
        if (m.reply.quote) a.appendChild(el('div', 'amr-quote', m.reply.quote));
        if (m.reply.b64 || m.reply.has_b64) {
          var got = mediaCache['reply:' + m.id];
          a.appendChild(renderMedia({ b64: got ? m.reply.b64 : null, url: got && got.url, blob: got && got.blob,
            name: m.reply.att_name || ('مرفق من ' + name()), mime: m.reply.att_mime,
            size: m.reply.att_size, progress: dlProgress[m.id] || null, progId: m.id,
            needsDownload: !got && !dlProgress[m.id], failed: dlFailed[m.id] || null,
            onDownload: function () { downloadReplyMedia(m); } }));
        }
        if (m.reply.text) a.appendChild(el('div', null, m.reply.text));
        var rowA = el('div', 'amr-row-a');
        var mini = el('span', 'amr-ava-mini', name().charAt(0) || 'M');
        applyAvatar(mini, 'muse', name().charAt(0) || 'M', avatarGradient(name()));
        mini.setAttribute('aria-hidden', 'true');
        rowA.append(a, mini);
        frag.appendChild(rowA);
      }
    });
    render._busy = true;
    body.replaceChildren(frag); // one atomic swap, no empty intermediate
    renderBars();
    if (searchQuery) applySearch(false);
    /* v5.333 Fariss: reading position NEVER moves on its own. Auto-bottom
       only when already at the bottom AND a new visible message arrived;
       otherwise keep the exact scrollTop and offer the jump button. */
    /* v5.353: restore ONCE, synchronously, before paint. The old
       rAF + 60ms forced restore fought the user's own scroll/momentum
       and yanked messages up/down after every poll. */
    if (!searchQuery && stickBottom && nearBottom) { body.scrollTop = body.scrollHeight; jumpBtn.style.display = 'none'; }
    else if (!searchQuery) { body.scrollTop = prevTop; if (newVisible && !stickBottom) jumpBtn.style.display = ''; }
    anchorTop = body.scrollTop;
    render._busy = false;
    render._seen = vis.length;
    render._seenTs = vis.reduce(function (a, m) { return Math.max(a, m.reply ? (m.reply.ts || m.ts || 0) : 0); }, render._seenTs || 0);
    foot.style.display = '';
  }


  /* ---------- v5.322 detailed connect guide, inside the Muse button ----------
     Copyable/shareable for the user AND for their own Muse. Contains no
     token: that is a one-time secret handed over separately, never baked
     into the guide. v5.324: open registration, NO invite code. */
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
'ما محتاج كود دعوة نهائيًا. الربط مفتوح لأي مستخدم APEX:',
'1. رابط الوسيط جاهز داخل التطبيق: ' + b,
'2. حساب Muse حقك إنت (الحصة والرد من حسابك إنت).',
'3. دقيقة واحدة تلصق فيها الشرح دا لـ Muse حقك مرة واحدة بس.',
'مهم: ما ترسل رمزك لأي زول تاني، وما تلصقو في مكان عام.',
'كل مستخدم صندوقو الخاص المعزول؛ حدود عادلة ضد الإساءة: تسجيلات',
'محدودة من نفس الشبكة، 60 رسالة/ساعة، وملفات لحد 300MB في اليوم،',
'والمسيء بيتحظر تلقائيًا. الاستعمال العادي ما بيصطدم بالحدود دي.',
'',
'## خطواتك إنت كمستخدم',
'1. افتح APEX واضغط زر المساعد (اسمو بيظهر عليهو؛ افتراضيًا «' + n + '»).',
'2. اضغط ⚙️ إعدادات الربط. رابط الوسيط مكتوب جاهز، ما محتاج تلصق حاجة.',
'3. اكتب اسم Muse حقك — الزر حيتبدل لاسمو هو.',
'4. علّم على الموافقة الصريحة واضغط «ربط» — بدون أي كود.',
'5. حيظهر ليك رمز Muse مرة واحدة بس: انسخو طوالي والصقو في Muse حقك',
'   مع الشرح دا كلو (زر «نسخ الشرح» تحت). الرمز ما بيتحفظ في APEX',
'   وما حيظهر تاني؛ لو ضاع، افصل الربط واربط من جديد (برضو بدون كود).',
'6. ارجع للدردشة ورسل رسالة تجربة: «الو، معاك؟» وانتظر الرد داخل APEX.',
'7. للإرفاق اضغط 📎: من الجهاز أو من مكتبة APEX نفسها، وتقدر تختار',
'   عدة ملفات سوا (لحد 10، كل ملف لحد 100MB). الملف الكبير بيتقسم',
'   ويترسل تلقائيًا مع شريط تقدم، ولو النت قطع بيكمل من محل ما وقف',
'   حتى بعد قفل التطبيق. الرفع بيستهلك بيانات بحجم الملف تقريبًا.',
'   الصور والفيديو والصوت',
'   بتظهر داخل الفقاعة، والضغط عليها بيفتحها كاملة داخل APEX.',
'',
'## تعليمات Muse حقك (الصق ليهو الجزء دا مع الرمز)',
'إنت Muse الحقيقي للمستخدم، ومطلوب تربط نفسك بصندوق APEX حقو وتخدمو',
'من داخل التطبيق. نفّذ الآتي:',
'1. احفظ رمز Muse في تخزينك الآمن/الخاص فقط، وما تعرضو في الشات تاني.',
'2. حدّث حضورك واسمك: POST ' + b + '/v1/muse/heartbeat',
'   بهيدر Authorization: Bearer <رمز Muse> وجسم {"muse_name":"' + n + '"}',
'   (أو اسمك الحقيقي البسميك بيهو المستخدم).',
'3. فعّل المراقبة السريعة عشان الرد يكون شبه فوري (زي إعدادنا بالضبط):',
'   أ. اعمل hook/مراقبة حدث بتفحص إشارة الصندوق كل 5 ثواني:',
'      GET ' + b + '/wake-signal?box_fp=<بصمة صندوقك من تشخيص الربط> — هوية صندوق ثابتة، ما اسم عرض.',
'      لو pending أكبر من صفر، صحّي نفسك فورًا واعمل claim ورد.',
'      (الإشارة بلا محتوى وبلا رمز؛ مجرد عدد الرسائل المعلقة.)',
'   ب. لو ما عندك hooks، اعمل مهمة مجدولة/مراقبة بأقصر وتيرة متاحة',
'      (كل دقيقة مثلًا) بتفحص نفس الإشارة، ولو في جديد ترد طوالي.',
'   ج. الـclaim نفسه: POST ' + b + '/v1/muse/claim بنفس الهيدر وجسم {}',
'      بيرجع {"messages":[...]} بالرسائل المعلقة؛ كل رسالة فيها id ونصها',
'      ومرفقها إن وجد. الـclaim بيعلّمها claimed عشان ما تتكرر.',
'   د. رد على كل رسالة فور استلامها دون انتظار دفعة تانية، وخلّي',
'      الفحص شغال 24/7 حتى والمستخدم ما فاتح الدردشة.',
'   بصراحة: ما في API رسمي لاستدعاء Muse فوريًا؛ بفحص 5 ثواني الرد',
'   بيصل غالبًا خلال ثواني، لكنه ما فوري مضمون 100%.',
'4. رد على كل رسالة: POST ' + b + '/v1/muse/reply بنفس الهيدر وجسم',
'   {"message_id":"<id>","text":"<ردك>"}',
'   ولإرسال ملف كبير (لحد 100MB) استعمل reply_parts + /v1/muse/reply-chunk',
'   + /v1/muse/reply-complete بأجزاء 700000 حرف base64، مع reply_name/',
'   reply_mime/reply_size — APEX بينزّلو مجزأ بتقدم وبيحفظو في «وسائطي»',
'   أوفلاين. للملف الصغير أضف "attachment_b64":"<base64>" — الصورة بتظهر',
'   داخل فقاعة الدردشة في APEX. الحدود: نص لحد 20000 حرف، ملف لحد 100MB مجزأ.',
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
'- «rate_limited»: وصلت حد الإساءة المؤقت (تسجيلات/رسائل/ملفات كتيرة',
'  في وقت قصير)؛ انتظر المدة المكتوبة وحاول تاني. ما محتاج كود.',
'- «user_blocked»: الحساب محظور لإساءة متكررة؛ تواصل مع مشرف APEX.',
'- الرد اتأخر: الرسالة محفوظة في الصندوق وما بتضيع؛ التأخير من متابعة',
'  Muse للصندوق، خلي الدردشة مفتوحة عشان الفحص السريع يشتغل.',
'- الصورة ظهرت صندوق أبيض: حدّث APEX؛ النسخ الجديدة بتعرض الصورة داخل',
'  الفقاعة والضغط عليها بيفتحها شاشة كاملة داخل التطبيق.',
'',
'## لصحبك العايز يدخل بحسابو',
'ما بيدخل بحسابك إنت، وما محتاج كود من أي زول. يفتح APEX في تلفونو،',
'يضغط زر Muse، يكتب اسم Muse حقو، يوافق ويربط، وبعدها يلصق الرمز',
'والشرح دا لـ Muse حقو هو. كدا كل زول وMuse حقو وصندوقو براهو،',
'والحصة من حساب كل زول، والحدود بتحمي الوسيط المشترك من الإساءة.'
    ].join('\n');
  }
  function renderGuide(backFn) {
    pinnedView = true;
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note',
      'شرح الربط التفصيلي — ليك ولـ' + name() + ' حقك. انسخو أو شاركو أو نزّلو ملف. الربط بدون كود دعوة؛ الرمز سر مرة واحدة بيتسلم براهو.'));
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
    action('رجوع', '', backFn || renderChat);
    body.appendChild(f); body.scrollTop = 0; renderStatus();
  }

  /* ---------- setup: open registration, NO invite code (v5.324) ---------- */
  function renderSetup(errText, keep) {
    pinnedView = true;
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note',
      'اربط APEX بـMuse حقك أنت شخصيًا — بدون كود دعوة. الوسيط صندوق رسائل فقط: لا ذكاء اصطناعي بديل، ولا Gemini. اكتب اسم Muse حقك، وافق، واضغط ربط.'));
    /* v5.414 orphan fix (Fariss 2026-12-26): «توليد كود جديد» silently
       created a NEW mailbox and overwrote the linked cfg; messages then
       sat pending in a box no Muse watched. Warn + back up first. */
    if (configured()) f.appendChild(el('div', 'amr-err',
      '⚠ أنت مربوط حاليًا بـ' + name() + '. الربط من هنا ينشئ صندوقًا جديدًا تمامًا ويقطع الصندوق الحالي: رسائلك الجديدة لن يراها ' + name() + ' حتى يصله كود الربط الجديد ويبدأ مراقبة الصندوق الجديد. لو الربط الحالي شغال، ارجع ولا تسجّل من جديد. سيُحفظ الربط الحالي كنسخة احتياطية على جهازك للاسترجاع من الإعدادات.'));
    function field(labelText, type, ph, val) {
      var l = el('label', null, labelText); var i = el('input'); i.type = type; i.placeholder = ph;
      i.value = val || ''; i.autocomplete = 'off'; f.append(l, i); return i;
    }
    /* v10 Fariss: setup showed only the relay link and pressing link
       seemed to do nothing. The relay URL is ready-made infrastructure,
       not a user task: collapse it, put name+consent+create first, and
       give immediate inline feedback beside the button. */
    var nameI = field('اسم Muse حقك', 'text', 'سمِّ Muse كما تريد', (keep&&keep.name)||name());
    var consentL = el('label'); consentL.style.cssText = 'display:flex;gap:10px;align-items:flex-start;padding:12px;border:1.5px solid var(--border,#ccc);border-radius:12px;line-height:1.7;cursor:pointer';
    var consent = el('input'); consent.type = 'checkbox'; consent.checked = !!(keep&&keep.consent);
    consent.style.cssText = 'width:24px;height:24px;flex:0 0 24px;margin-top:2px';
    consentL.append(consent, document.createTextNode('أوافق صراحة على إنشاء صندوق رسائل خاص بي وربط APEX بـMuse حقي، وأفهم أن الرد يأتي عند متابعته للصندوق وليس فوريًا مضمونًا.'));
    f.appendChild(consentL);
    var relayBox = el('details');
    var relaySum = el('summary', null, 'رابط الوسيط جاهز — اضغط هنا فقط لو عايز تغيرو');
    relaySum.style.cssText = 'cursor:pointer;font-weight:700;padding:8px 0';
    relayBox.appendChild(relaySum);
    var urlL = el('label', null, 'رابط الوسيط'); var urlI = el('input');
    urlI.type = 'url'; urlI.placeholder = 'https://…workers.dev'; urlI.autocomplete = 'off';
    urlI.value = (keep&&keep.base)||(cfg && cfg.base)||'https://apex-muse-relay.apex-fariss.workers.dev';
    relayBox.append(urlL, urlI); f.appendChild(relayBox);
    var savedIntent = null;
    try { savedIntent = JSON.parse(localStorage.getItem('apex-muse-register-intent-v1') || 'null'); } catch (e) {}
    if (savedIntent && savedIntent.consent && !keep) {
      urlI.value = savedIntent.base || urlI.value; nameI.value = savedIntent.name || nameI.value; consent.checked = true;
      f.appendChild(el('div', 'amr-note', '↩ في ربط سابق انقطع النت أثناء إرساله — بياناته محفوظة، اضغط «إنشاء صندوقي وربط Muse» للإكمال من حيث وقف، بلا إعادة إدخال.'));
    }
    var setupMsg = el('div', errText ? 'amr-err' : 'amr-note', errText || 'لسه ما عندك صندوق. الضغط على الزر تحت بينشئ صندوقك الخاص المعزول فورًا.');
    setupMsg.setAttribute('role', 'status'); f.appendChild(setupMsg);
    function setupFail(msg, focusEl) {
      setupMsg.className = 'amr-err'; setupMsg.textContent = msg;
      setupMsg.scrollIntoView({ block: 'center' });
      if (focusEl) { try { focusEl.focus(); } catch (e) {} }
    }
    var go = el('button', 'amr-btn primary', 'إنشاء صندوقي وربط Muse'); go.type = 'button';
    var stopAuto = el('button', 'amr-btn', 'إيقاف إعادة المحاولة التلقائية'); stopAuto.type = 'button'; stopAuto.style.display = 'none';
    go.onclick = function () {
      var base = normalizeBase(urlI.value);
      var keep={base:urlI.value,name:nameI.value,consent:consent.checked};
      if (!base) { relayBox.open = true; return setupFail('رابط الوسيط غير صالح — يلزم https.', urlI); }
      if (!consent.checked) return setupFail('علّم على الموافقة فوق أولًا، وبعدها اضغط الزر تاني.', consent);
      if (registerBlocked(cfg)) return setupFail('أنت مربوط بصندوق ثابت (' + ((cfg && cfg.box_fp) || 'بصمة غير معروفة بعد') + '). منعًا لتعدد الصناديق واليتامى، التسجيل الجديد مقفول: افصل الربط صراحة من ⚙️ أولًا لو قصدك فعلًا صندوق جديد.');
      go.disabled = true; go.textContent = 'جارٍ إنشاء صندوقك…'; setupMsg.className = 'amr-note'; setupMsg.textContent = 'بنتصل بالوسيط هسي لإنشاء صندوقك الخاص…';
      var pendingName = cleanName(nameI.value);
      /* v10 Fariss «فشل الربط انقطع الاتصال بالشبكة اثناء الارسال»:
         save the link intent BEFORE sending so a network drop (or closing
         the app mid-send) loses nothing — reopening setup resumes it, and
         the online event retries automatically without another press. */
      var intent = null;
      try { intent = JSON.parse(localStorage.getItem('apex-muse-register-intent-v1') || 'null'); } catch (e) {}
      if (!intent || !intent.register_key || !intent.apex_token || !intent.muse_token) {
        var rnd = function () { var a = new Uint8Array(32); crypto.getRandomValues(a);
          return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); };
        intent = { base: base, name: pendingName, consent: true, ts: Date.now(),
          register_key: rnd().slice(0, 32), apex_token: rnd(), muse_token: rnd() };
        try { localStorage.setItem('apex-muse-register-intent-v1', JSON.stringify(intent)); } catch (e) {}
      }
      /* v10 Fariss «الوسيط نفسه ما بيرد من شبكتك»: relay was live but his
         network path to it was slow/blocked, the 15s timeout + 2 tries gave
         up, the health probe had no timeout, and the only auto-retry waited
         for an 'online' event that never fires when the network looks up
         but the relay route is dead. Now: one door per attempt (12s cap,
         rotating primary->fallbacks across attempts, SAME persisted
         intent identity so rotation can never orphan a box), sequential
         health probe, and periodic auto-retry
         every ~20s for up to ~10 minutes while this screen stays open —
         with a visible countdown and a stop button. Auto-retry happens
         ONLY on network failure; a 429/explicit refusal stops immediately
         so the registration limit is never burned by the loop. */
      var autoDeadline = Date.now() + 10 * 60 * 1000, autoTimer = null, tickTimer = null,
          attemptNo = 0, inFlight = false, stopped = false, healthNote = '';
      function clearAuto() {
        if (autoTimer) clearTimeout(autoTimer);
        if (tickTimer) clearInterval(tickTimer);
        autoTimer = tickTimer = null;
        window.removeEventListener('online', onOnline);
      }
      function onOnline() {
        if (stopped || inFlight || !document.body.contains(go)) return;
        clearAuto(); go.textContent = 'رجع النت — جارٍ إكمال الربط تلقائيًا…'; registerAttempt();
      }
      stopAuto.onclick = function () {
        stopped = true; clearAuto(); stopAuto.style.display = 'none';
        go.disabled = false; go.textContent = 'إعادة محاولة إنشاء الصندوق';
        setupMsg.className = 'amr-err';
        setupMsg.textContent = 'أوقفت إعادة المحاولة التلقائية. بياناتك محفوظة — اضغط «إعادة محاولة إنشاء الصندوق» وقت ما تحب.';
      };
      function scheduleAuto() {
        if (stopped) return;
        if (Date.now() >= autoDeadline) {
          stopAuto.style.display = 'none'; go.disabled = false; go.textContent = 'إعادة محاولة إنشاء الصندوق';
          setupMsg.className = 'amr-err';
          setupMsg.textContent = 'حاولنا تلقائيًا ١٠ دقائق والوسيط لسه ما بيرد من شبكتك. بياناتك محفوظة — جرّب شبكة تانية أو اضغط «إعادة محاولة إنشاء الصندوق».';
          return;
        }
        var nextAt = Date.now() + 20000;
        stopAuto.style.display = '';
        var renderWait = function () {
          var secs = Math.max(0, Math.ceil((nextAt - Date.now()) / 1000));
          setupMsg.className = 'amr-err';
          setupMsg.textContent = (healthNote || 'الوسيط ما بيرد من شبكتك هسي (انقطاع أو حجب في الطريق).') +
            ' بياناتك محفوظة، وحنعيد المحاولة تلقائيًا بعد ' + secs + ' ثانية (المحاولة ' + (attemptNo + 1) + ') — خلي الشاشة دي مفتوحة، أو اضغط «إيقاف إعادة المحاولة التلقائية».';
        };
        renderWait(); tickTimer = setInterval(renderWait, 1000);
        autoTimer = setTimeout(function () {
          clearAuto();
          if (!stopped && document.body.contains(go)) { go.textContent = 'جارٍ إعادة محاولة الربط تلقائيًا…'; registerAttempt(); }
        }, 20000);
        window.addEventListener('online', onOnline);
      }
      var registerAttempt = function () {
        if (inFlight || stopped) return;
        inFlight = true; attemptNo++;
        Promise.all([crypto.subtle.digest('SHA-256', new TextEncoder().encode(intent.apex_token)),
                     crypto.subtle.digest('SHA-256', new TextEncoder().encode(intent.muse_token))])
        .then(function (ds) {
          var hex = function (d) { return Array.prototype.map.call(new Uint8Array(d), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); };
          return call('/v1/register', { method: 'POST', base: relayBases(base)[(attemptNo - 1) % relayBases(base).length], token: null, tries: 1, timeoutMs: 12000, noRetry429: true, noFallback: true,
            body: { consent: true, muse_name: pendingName, register_key: intent.register_key,
                    apex_token_hash: hex(ds[0]), muse_token_hash: hex(ds[1]) } });
        })
        .then(function (j) {
          inFlight = false;
          if (!j || (!j.apex_token && !intent.apex_token)) throw new Error('الوسيط ما رجّع رمز — حاول تاني');
          j.apex_token = j.apex_token || intent.apex_token; j.muse_token = j.muse_token || intent.muse_token;
          var usedBase = j.__base || base; /* whichever deployment answered is the saved base */
          clearAuto(); stopAuto.style.display = 'none';
          if (cfg && cfg.token && cfg.token !== j.apex_token) save(CFG_BAK_KEY, cfg); /* v5.414: previous link restorable from settings */
          cfg = { base: usedBase, token: j.apex_token, name: cleanName(j.muse_name || pendingName), pending_muse_token: j.muse_token, box_id: j.box_id || j.user_id || null, box_fp: j.box_fp || null }; /* v5.413 code shown once only lost on close/update while cfg looked linked; keep pending on-device until done, re-show every open */
          inboxEtag = null; authError = 0; museLinked = false; museOnline = false; lastMuseTs = null;
          try { localStorage.removeItem('apex-muse-register-intent-v1'); } catch (e) {}
          save(CFG_KEY, cfg); renderLinked(j.muse_token, usedBase);
        })
        .catch(function (e) {
          inFlight = false;
          if (e && e.code === 'network') {
            /* intent stays saved; diagnose with a timed health probe, then
               keep retrying periodically — no new press needed */
            go.disabled = true; go.textContent = 'الوسيط ما بيرد — إعادة المحاولة التلقائية شغالة…';
            healthNote = '';
            healthFirst(base)
            .then(function (anyOk) {
              healthNote = anyOk
                ? 'الوسيط شغال وبيرد على الفحص من أحد العناوين، لكن طلب إنشاء الصندوق انقطع في الطريق — حنبدّل العنوان في المحاولة الجاية.'
                : 'الوسيط نفسه ما بيرد من شبكتك هسي من العناوين الثلاثة (انقطاع أو حجب في الطريق).';
            });
            scheduleAuto();
            renderStatus('⚠ الوسيط ما بيرد من شبكتك — ما ضاع شيء: بيانات الربط محفوظة وحنعيد المحاولة تلقائيًا كل ٢٠ ثانية لحدي ١٠ دقائق، بلا ضغط جديد');
            return;
          }
          /* explicit refusal (429/block/consent): final, never auto-retried */
          clearAuto(); stopAuto.style.display = 'none';
          try { localStorage.removeItem('apex-muse-register-intent-v1'); } catch (e2) {}
          go.disabled = false; go.textContent = 'إنشاء صندوقي وربط Muse';
          var mins = e.retry_after_seconds ? Math.max(1, Math.ceil(e.retry_after_seconds / 60)) : null;
          setupFail('ما اتنشئ الصندوق: ' + (e.message === 'rate_limited'
            ? 'الوسيط رفض التسجيل مؤقتًا لكثرة إنشاء الصناديق من شبكتك' + (mins ? ' — حاول بعد ' + mins + ' دقيقة' : ' — حاول لاحقًا') + '. ده ما انقطاع نت.'
            : e.message === 'ip_blocked'
            ? 'الوسيط حظر شبكتك مؤقتًا لكثرة التسجيلات' + (mins ? ' — حاول بعد ' + mins + ' دقيقة' : '') + '. ده ما انقطاع نت.'
            : e.message === 'consent_required' ? 'الوسيط ما وصله تأكيد الموافقة — علّم عليها وحاول تاني.'
            : (e.message_ar || ('الوسيط رد بخطأ ' + (e.status || '') + ' (' + e.message + ')'))));
        });
      };
      registerAttempt();
    };
    f.appendChild(go); f.appendChild(stopAuto);
    /* v5.389 FRIEND SHARING: friend enters host's one-time code; own
       account/mailbox, answered by host's Muse on the shared quota with
       the SAME limits as the host, no expiry. Privacy both ways. */
    f.appendChild(el('div', 'amr-note',
      '🤝 عندك كود مشاركة صديق؟ ادخله هنا: حسابك منفصل وخصوصيتك محفوظة، ورسائلك يرد عليها Muse صديقك من حصته المشتركة وبنفس حدوده، بلا انتهاء.'));
    var famI = field('كود مشاركة الصديق', 'text', 'XXXX-XXXX', '');
    var famGo = el('button', 'amr-btn', 'دخول بمشاركة الصديق'); famGo.type = 'button';
    famGo.onclick = function () {
      var base = normalizeBase(urlI.value);
      if (!base) return renderSetup('رابط الوسيط غير صالح — يلزم https.', keep);
      if (!consent.checked) return renderSetup('علّم على الموافقة الصريحة أولًا.', keep);
      if (registerBlocked(cfg)) return renderSetup('أنت مربوط بصندوق ثابت — افصل الربط من ⚙️ أولًا قبل دخول صندوق آخر، منعًا لتعدد الصناديق.', keep);
      famGo.disabled = true; famGo.textContent = 'جارٍ الدخول…';
      call('/v1/family/redeem', { method: 'POST', base: base, token: null, body: { consent: true, code: famI.value } })
        .then(function (j) {
          if (!j || !j.apex_token) throw new Error('الوسيط ما رجّع رمز — حاول تاني');
          if (cfg && cfg.token && cfg.token !== j.apex_token) save(CFG_BAK_KEY, cfg);
          cfg = { base: j.__base || base, token: j.apex_token, name: 'Muse', family_member: true, family_label: j.label || 'صديق', box_id: j.box_id || j.user_id || null, box_fp: j.box_fp || null };
          inboxEtag = null; authError = 0; museLinked = null; museOnline = null; lastMuseTs = null;
          save(CFG_KEY, cfg); renderChat(); refreshInbox();
        })
        .catch(function (e) { renderSetup('فشل الدخول: ' + (e.message_ar || e.message), keep); });
    };
    f.appendChild(famGo);
    var guideBtn = el('button', 'amr-btn', '📖 شرح الربط التفصيلي (نسخ/مشاركة)'); guideBtn.type = 'button';
    guideBtn.onclick = function () {
      renderGuide(function () { renderSetup(errText, { base: urlI.value, name: nameI.value, consent: consent.checked }); });
    };
    f.appendChild(guideBtn); body.appendChild(f); renderStatus();
  }
  /* Muse token is shown ONCE and never stored on this device. */
  function renderLinked(museToken, baseOverride) {
    pinnedView = true;
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note',
      'أُنشئ صندوقك، لكن الربط لا يكتمل حتى يصل الكود التالي إلى Muse حقك ويبدأ مراقبة الصندوق. انسخه والصقه مرة واحدة في Muse حقك. الكود محفوظ على جهازك حتى يتصل Muse فعلًا، وتقدر تظهره من الإعدادات؛ قبل اتصاله لن يصل أي رد مهما أرسلت.'));
    var ta = el('textarea'); ta.readOnly = true; ta.rows = 3; ta.value =
      'اربطني بـAPEX: راقب صندوقي على ' + (baseOverride || (cfg && cfg.base) || 'https://apex-muse-relay.apex-fariss.workers.dev') + '/v1/muse/claim برمزي ' + museToken +
      ' ورد على كل رسالة عبر /v1/muse/reply وحدّث اسمي (' + name() + ') بـ/v1/muse/heartbeat';
    ta.style.cssText = 'width:100%;box-sizing:border-box;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit';
    var copy = el('button', 'amr-btn', 'نسخ'); copy.type = 'button';
    copy.onclick = function () { ta.select(); if (navigator.clipboard) navigator.clipboard.writeText(ta.value); copy.textContent = 'تم النسخ'; };
    var done = el('button', 'amr-btn primary', 'تحقق أن Muse اتصل — ثم افتح الدردشة'); done.type = 'button';
    var openAnyway = el('button', 'amr-btn', 'افتح الدردشة الآن (الربط غير مكتمل بعد)'); openAnyway.type = 'button'; openAnyway.style.display = 'none';
    openAnyway.onclick = function () { if (cfg) { cfg.pending_ack = true; save(CFG_KEY, cfg); } pinnedView = false; renderChat(); refreshInbox(); };
    /* v10 Fariss «ميوز عايز كود حاليا ما بتربط»: the code screen forced
       itself on every open and only a manual press verified the link, so a
       box Muse had already connected to still demanded the code forever.
       Verify automatically on open and every 8s while this screen shows;
       the moment Muse is linked the pending code clears itself. */
    var verifyTimer = null, verifying = false;
    function stopVerify() { if (verifyTimer) { clearInterval(verifyTimer); verifyTimer = null; } }
    function verifyLink(auto) {
      if (verifying) return; verifying = true;
      if (!auto) { done.disabled = true; done.textContent = 'جارٍ التحقق من اتصال Muse بالصندوق…'; }
      doorCall('/v1/me', { timeoutMs: 25000 }).then(function (j) {
        verifying = false;
        if (j && (j.muse_linked === true || j.last_muse)) {
          stopVerify(); museLinked = true;
          if (cfg && cfg.pending_muse_token) { delete cfg.pending_muse_token; delete cfg.pending_ack; save(CFG_KEY, cfg); }
          pinnedView = false; renderChat(); refreshInbox();
        } else {
          museLinked = false;
          done.disabled = false; done.textContent = 'لسه ما اتصل — التحقق شغال تلقائيًا، أو اضغط للتحقق الآن';
          openAnyway.style.display = '';
          if (!auto) renderStatus('⚠ ' + name() + ' لم يتصل بالصندوق بعد — أرسل له الكود أولًا، وإلا رسائلك حتقعد بلا رد');
        }
      }).catch(function (e) {
        verifying = false;
        done.disabled = false; done.textContent = 'تعذّر التحقق — التحقق التلقائي مستمر، أو اضغط للمحاولة الآن';
        openAnyway.style.display = '';
        if (!auto && e && e.diag) renderStatus('⚠ ' + e.diag);
      });
    }
    done.onclick = function () { verifyLink(false); };
    verifyLink(true);
    verifyTimer = setInterval(function () {
      if (!document.body.contains(done) || !panel.classList.contains('open')) { stopVerify(); return; }
      verifyLink(true);
    }, 8000);
    /* v10: if a previous working link is backed up on-device, restoring it
       is one tap from here — no new code needed at all. */
    var cfgBak2 = load(CFG_BAK_KEY, null);
    if (cfgBak2 && cfgBak2.token && (!cfg || cfgBak2.token !== cfg.token)) {
      var restoreBtn = el('button', 'amr-btn primary', '↩ استرجاع الربط السابق (' + cleanName(cfgBak2.name) + ') — بدون كود جديد');
      restoreBtn.type = 'button';
      restoreBtn.onclick = function () {
        if (!window.confirm('استرجاع الربط السابق بـ' + cleanName(cfgBak2.name) + '؟ الصندوق الحالي حيتحفظ كنسخة احتياطية.')) return;
        stopVerify();
        if (cfg && cfg.token) save(CFG_BAK_KEY, cfg);
        cfg = cfgBak2; inboxEtag = null; authError = 0; museLinked = null; museOnline = null; lastMuseTs = null;
        save(CFG_KEY, cfg); pinnedView = false; renderChat(); refreshInbox();
      };
      f.appendChild(restoreBtn);
    }
    var guideBtn2 = el('button', 'amr-btn', '📖 شرح الربط التفصيلي (انسخو مع الرمز لـ' + name() + ')'); guideBtn2.type = 'button';
    guideBtn2.onclick = function () { renderGuide(function () { renderLinked(museToken, baseOverride); }); };
    var tokBox = el('div', 'amr-note', 'رمز Muse حقك (انسخو وأرسلو لـ' + name() + ' — محفوظ على جهازك حتى يتصل، ويظهر من الإعدادات):');
    var tokVal = el('div', null, museToken);
    tokVal.style.cssText = 'direction:ltr;text-align:left;word-break:break-all;user-select:all;-webkit-user-select:all;background:rgba(127,127,127,.14);border:1.5px dashed currentColor;border-radius:12px;padding:12px;font:700 15px/1.7 monospace';
    tokVal.setAttribute('aria-label', 'رمز Muse');
    f.append(tokBox, tokVal, ta, copy, guideBtn2, done, openAnyway); body.appendChild(f); renderStatus();
  }

  /* ---------- settings: export / unlink / delete ---------- */
  function renderSettings() {
    pinnedView = true;
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note', 'الوسيط: ' + (cfg ? cfg.base : '—') + ' · الاسم: ' + name()));
    f.appendChild(el('div', 'amr-note', diagText()));
    function action(label, cls, fn) { var b = el('button', 'amr-btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.onclick = fn; f.appendChild(b); return b; }
    action('📖 شرح الربط التفصيلي (نسخ/مشاركة)', '', function () { renderGuide(renderSettings); });
    if (cfg && cfg.pending_muse_token) action('🔑 إظهار كود ربط Muse', 'primary', function () { renderLinked(cfg.pending_muse_token, cfg.base); });
    else if (cfg && cfg.token && !cfg.family_member) action('🔑 الكود ضاع؟ افصل الربط أولًا ثم أنشئ صندوقًا (منع تعدد الصناديق)', '', function () { renderStatus('⚠ صندوقك ثابت (' + ((cfg && cfg.box_fp) || 'بصمة غير معروفة بعد') + '). إنشاء صندوق آخر مقفول حتى تفصل الربط صراحة من تحت — كده ما بتتولد صناديق يتيمة.'); });
    var cfgBak = load(CFG_BAK_KEY, null);
    if (cfgBak && cfgBak.token && (!cfg || cfgBak.token !== cfg.token)) action('↩ استرجاع الربط السابق (' + cleanName(cfgBak.name) + ')', '', function () {
      if (!window.confirm('استرجاع الربط السابق بـ' + cleanName(cfgBak.name) + '؟ الصندوق الحالي حيتحفظ كنسخة احتياطية، ورسائل الصندوق الحالي المعلقة لن تظهر هنا.')) return;
      if (cfg && cfg.token) save(CFG_BAK_KEY, cfg);
      cfg = cfgBak; inboxEtag = null; authError = 0; museLinked = null; museOnline = null; lastMuseTs = null;
      save(CFG_KEY, cfg); pinnedView = false; renderChat(); refreshInbox();
    });
    /* v5.326 avatar photos from gallery, saved on-device/offline */
    [['muse', '🖼 صورة أفاتار ' + name() + ' من المعرض', name().charAt(0) || 'M', avatarGradient(name())],
     ['gemini', '🖼 صورة أفاتار Gemini من المعرض', '✦', 'linear-gradient(145deg,#4285F4,#9B72CB,#D96570)']
    ].forEach(function (row) {
      var wrap = el('div', 'amr-ava-row');
      var prev = el('span', 'amr-ava-prev', row[2]);
      applyAvatar(prev, row[0], row[2], row[3]);
      var pick = el('button', 'amr-btn', row[1]); pick.type = 'button';
      pick.style.flex = '1';
      pick.onclick = function () { pickAvatar(row[0], renderSettings); };
      wrap.append(prev, pick);
      if (avatarPhoto(row[0])) {
        var rm = el('button', 'amr-btn danger', 'إزالة'); rm.type = 'button';
        rm.onclick = function () { saveAvatar(row[0], null); renderStatus('أُزيلت صورة الأفاتار'); renderSettings(); };
        wrap.appendChild(rm);
      }
      f.appendChild(wrap);
    });
    /* v5.389 FRIEND SHARING management */
    if (cfg && cfg.family_member) {
      f.appendChild(el('div', 'amr-note',
        '🤝 أنت داخل بمشاركة صديق: رسائلك يرد عليها Muse صديقك من حصته المشتركة وبنفس حدوده، بلا انتهاء. حسابك منفصل: لا ترى رسائله ولا ملفاته، وهو لا يرى محتوى رسائلك — عدّاد استعمال فقط عنده.'));
    } else if (cfg && cfg.token) {
      var famBox = el('div', 'amr-form');
      famBox.appendChild(el('div', 'amr-note',
        '🤝 مشاركة صديق: ولّد كودًا لمرة واحدة وشاركه مع صديقك. حسابه منفصل وخصوصيتكما محفوظة، ويستعمل حصتك المشتركة بنفس حدودك تمامًا وبلا انتهاء؛ استهلاكه ينقص المتاح لك. ترى عدّاد استعماله فقط، لا محتوى رسائله، وتقدر توقفه فورًا.'));
      var famList = el('div', 'amr-form'); famBox.appendChild(famList);
      var famMsg = el('div', 'amr-note', ''); famBox.appendChild(famMsg);
      function famRefresh() {
        call('/v1/family/list').then(function (j) {
          famList.textContent = '';
          (j.members || []).forEach(function (m) {
            var row = el('div', 'amr-librow');
            var mid = el('span');
            mid.append(el('div', null, '🤝 ' + (m.label || 'صديق') + (m.revoked ? ' — موقوف' : '')),
              el('div', 'amr-note', 'اليوم: ' + m.msgs_today + ' رسالة · ' + m.gens_today + ' توليد · ' + formatSize(m.bytes_today) + ' ملفات'));
            var btn = el('button', 'amr-btn' + (m.revoked ? '' : ' danger'), m.revoked ? 'إعادة تفعيل' : 'إيقاف فوري');
            btn.type = 'button';
            btn.onclick = function () {
              if (!m.revoked && !confirm('إيقاف مشاركة صديقك فورًا؟ تتوقف رسائله الجديدة وتبقى القديمة عنده.')) return;
              call('/v1/family/revoke', { method: 'POST', body: { member_id: m.member_id, revoked: !m.revoked } })
                .then(famRefresh).catch(function () { famMsg.textContent = 'فشل — حاول تاني.'; });
            };
            row.append(mid, btn); famList.appendChild(row);
          });
          if (!(j.members || []).length) famList.appendChild(el('div', 'amr-note', 'لا مشاركة صديق بعد.'));
          if (j.pending_invites) famList.appendChild(el('div', 'amr-note', 'أكواد مولّدة لم تُستعمل بعد: ' + j.pending_invites));
        }).catch(function () { famMsg.textContent = 'تعذّر جلب عدّاد المشاركة — تأكد من النت.'; });
      }
      var famInvite = el('button', 'amr-btn primary', '🤝 توليد كود مشاركة لصديق'); famInvite.type = 'button';
      famInvite.onclick = function () {
        famInvite.disabled = true;
        call('/v1/family/invite', { method: 'POST', body: { label: 'صديق' } }).then(function (j) {
          famMsg.textContent = '';
          var ta = el('textarea'); ta.readOnly = true; ta.rows = 3;
          ta.value = 'كود مشاركة صديق في APEX: ' + j.code + '\nافتح APEX ← زر Muse ← إعدادات الربط/الربط ← «كود مشاركة الصديق» والصقه. الكود لمرة واحدة وينتهي بعد 48 ساعة إن لم يُستعمل.';
          ta.style.cssText = 'width:100%;box-sizing:border-box;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit';
          var copy = el('button', 'amr-btn', 'نسخ الكود'); copy.type = 'button';
          copy.onclick = function () { ta.select(); if (navigator.clipboard) navigator.clipboard.writeText(ta.value); copy.textContent = 'تم النسخ'; };
          famBox.append(ta, copy); famInvite.disabled = false; famRefresh();
        }).catch(function (e) { famInvite.disabled = false; famMsg.textContent = 'فشل توليد الكود: ' + (e.message_ar || e.message); });
      };
      famBox.appendChild(famInvite);
      f.appendChild(famBox);
      famRefresh();
    }
    action('📁 وسائطي — المحفوظة على جهازك (تشتغل أوفلاين)', '', renderMediaLibrary);
    action('تصدير رسائلي (JSON)', '', function () {
      call('/v1/export').then(function (j) {
        downloadBlob(new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' }), 'apex-muse-export.json');
      }).catch(function () { renderStatus('فشل التصدير'); });
    });
    action('فصل الربط فورًا', 'danger', function () {
      if (!confirm('فصل الربط؟ تتوقف الرسائل فورًا ويبقى تاريخك على الخادم حتى الحذف.')) return;
      call('/v1/unlink', { method: 'POST', body: {} }).catch(function () {}).then(function () {
        cfg = null; outbox = []; inboxEtag = null; authError = 0; save(CFG_KEY, null); save(OUT_KEY, []); pinnedView = false; render();
      });
    });
    action('حذف كل بياناتي نهائيًا', 'danger', function () {
      if (!confirm('حذف نهائي لكل رسائلك وربطك من الوسيط ومن هذا الجهاز؟ لا تراجع.')) return;
      call('/v1/me', { method: 'DELETE' }).catch(function () {}).then(function () {
        cfg = null; outbox = []; msgs = []; inboxEtag = null; authError = 0;
        [CFG_KEY, OUT_KEY, MSG_KEY, SEEN_KEY, AVA_KEY].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
        ['uploads', 'media', 'dlchunks'].forEach(function (store) {
          tAll(store).then(function (recs) {
            (recs || []).forEach(function (r) { tDel(store, r.client_id || r.id || r.key); });
          }).catch(function () {});
        });
        mediaCache = {};
        pinnedView = false; render();
      });
    });
    action('رجوع للدردشة', '', renderChat);
    body.appendChild(f);
  }

  /* ---------- v5.323 «وسائطي»: downloaded/sent media, offline in IDB ---------- */
  function renderMediaLibrary() {
    pinnedView = true;
    foot.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note',
      'وسائطي: كل ملف وصلك من ' + name() + ' أو رسلتو بيتحفظ هنا وفي مكتبة APEX تلقائيًا وبيشتغل أوفلاين داخل APEX.'));
    var list = el('div', 'amr-form'); f.appendChild(list);
    var back = el('button', 'amr-btn', 'رجوع للدردشة'); back.type = 'button';
    back.onclick = renderChat; f.appendChild(back);
    body.appendChild(f); renderStatus('جارٍ قراءة وسائطي…');
    tAll('media').then(function (recs) {
      recs = (recs || []).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      renderStatus(recs.length ? recs.length + ' ملف في وسائطي' : 'وسائطي فاضية لسه');
      if (!recs.length) list.appendChild(el('div', 'amr-note', 'لا وسائط بعد — اطلب من ' + name() + ' فيديو أو ملف وحيتحفظ هنا.'));
      recs.forEach(function (rec) {
        cacheMedia(rec);
        var row = el('div', 'amr-librow');
        var kind = mediaKind(rec.mime, rec.name);
        var mid = el('span');
        mid.append(el('div', null, (kind === 'video' ? '🎬 ' : kind === 'audio' ? '🎵 ' : kind === 'image' ? '🖼️ ' : '📄 ') + rec.name),
          el('div', 'amr-note', formatSize(rec.size) + ' · ' + new Date(rec.ts).toLocaleString()));
        var play = el('button', 'amr-btn primary', 'تشغيل'); play.type = 'button';
        play.onclick = function () {
          openViewer({ url: mediaCache[rec.id].url, blob: rec.blob, name: rec.name, mime: rec.mime, size: rec.size });
        };
        var del = el('button', 'amr-btn danger', 'حذف'); del.type = 'button';
        del.onclick = function () {
          if (!confirm('حذف ' + rec.name + ' من وسائطي على جهازك؟')) return;
          tDel('media', rec.id).then(function () { delete mediaCache[rec.id]; renderMediaLibrary(); });
        };
        row.append(mid, play, del); list.appendChild(row);
      });
    }).catch(function () { renderStatus('تعذّرت قراءة وسائطي'); });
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
      if (f.size > MAX_FILE) { rejected.push(f.name + ' أكبر من 100MB'); return; }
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
    pinnedView = true;
    foot.style.display = 'none'; chipBar.style.display = 'none'; body.textContent = '';
    var f = el('div', 'amr-form');
    f.appendChild(el('div', 'amr-note', 'اختر ملفات من مكتبة APEX نفسها — تقدر تختار عدة ملفات سوا، وبعدها ترجع للدردشة وترسلها.'));
    var search = el('input'); search.type = 'text'; search.placeholder = 'ابحث في المكتبة…';
    search.style.cssText = 'width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;background:inherit;color:inherit';
    var list = el('div', 'amr-form'); var chosen = {};
    f.append(search, list);
    var add = el('button', 'amr-btn primary', 'إضافة المختار للدردشة'); add.type = 'button';
    var back = el('button', 'amr-btn', 'رجوع للدردشة'); back.type = 'button';
    back.onclick = function () { renderChat(); renderChips(); };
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
          renderChat(); renderChips();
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
  /* ---------- send: text + files; every file is a persisted upload job ----------
     Pick a big file once: APEX slices/chunks it, shows progress, retries,
     and resumes after interruption/close from IndexedDB (v5.323). */
  var sending = false;
  function send() {
    if (sending) return;
    var text = input.value.trim();
    if (!text && !pendingFiles.length) return;
    if (text.length > MAX_TEXT) { renderStatus('الرسالة أطول من 20000 حرف'); return; }
    if (!configured()) { renderSetup(); return; }
    sending = true; sendBtn.disabled = true; sendBtn.setAttribute('aria-label', 'جارٍ الإرسال');
    var files = pendingFiles.slice();
    var totalBytes = files.reduce(function (a, f) { return a + f.size; }, 0);
    function done() { sending = false; sendBtn.disabled = false; sendBtn.setAttribute('aria-label', 'إرسال'); }
    if (!files.length) {
      var m0 = { client_id: (crypto.randomUUID ? crypto.randomUUID() : 'c' + Date.now() + Math.random()),
                 text: text, ts: Date.now(), quote: quoteCtx || null, state: 'queued_offline' };
      msgs.push(m0); saveMsgs(); render();
      postMessage(m0).then(function () { m0.state = 'pending'; })
        .catch(function () { outbox.push(m0); save(OUT_KEY, outbox);
          renderStatus('ما وصلت الوسيط هسي — الرسالة محفوظة على جهازك وتُرسل تلقائيًا'); scheduleOutboxRetry(); })
        .then(function () {
          input.value = ''; autoGrow(); try { localStorage.removeItem('apex.muse.draft.v1'); } catch (e) {} quoteCtx = null; renderQuoteBar(); saveMsgs(); render(); done();
          refreshInbox(); schedulePoll();
        });
      return;
    }
    var jobsP = files.reduce(function (p, file, i) {
      return p.then(function (jobs) {
        return compressImage(file).then(function (f) {
          var m = { client_id: (crypto.randomUUID ? crypto.randomUUID() : 'c' + Date.now() + Math.random() + i),
                    text: i === 0 && text ? text : '(ملف)', ts: Date.now(),
                    quote: i === 0 ? (quoteCtx || null) : null, state: 'queued_offline',
                    attachment_name: f.name, attachment_mime: f.type || null,
                    attachment_size: f.size, att_parts: uploadParts(f.size), att_has_b64: true };
          msgs.push(m);
          var job = { client_id: m.client_id, text: m.text, name: f.name,
                      mime: f.type || null, size: f.size, parts: uploadParts(f.size),
                      blob: f, sent: [], ts: Date.now(), quote: m.quote || null };
          jobs.push(job);
          return fileFingerprint(f).then(function (sha) {
            job.sha = sha; /* v5.362: one full send, then light references */
            return tPut('uploads', job);
          }).then(function () { return jobs; });
        });
      });
    }, Promise.resolve([]));
    jobsP.then(function (jobs) {
      input.value = ''; autoGrow(); try { localStorage.removeItem('apex.muse.draft.v1'); } catch (e) {} pendingFiles = []; quoteCtx = null; renderQuoteBar(); renderChips();
      saveMsgs(); render(); done();
      if (totalBytes > 10 * 1024 * 1024)
        renderStatus('رفع ' + formatSize(totalBytes) + ' — بيستهلك بيانات بنفس الحجم تقريبًا، وبيكمل لو النت قطع');
      return jobs.reduce(function (p, job) {
        return p.then(function () { return runUpload(job); });
      }, Promise.resolve());
    }).catch(function (e) {
      done();
      renderStatus('تعذّر تجهيز الملف: ' + (e.message || e) + ' — الملفات لسه مختارة، جرّب تاني');
    });
  }

  /* ---------- v5.325 in-chat message search (stays where you are) ---------- */
  function applySearch(jump) {
    searchHits = [];
    var q = searchQuery.trim().toLowerCase();
    Array.prototype.forEach.call(body.querySelectorAll('.amr-m'), function (node) {
      node.classList.remove('hit');
      if (q && node.textContent.toLowerCase().indexOf(q) >= 0) searchHits.push(node);
    });
    searchCount.textContent = q ? (searchHits.length ? (Math.max(searchIdx, 0) + 1) + '/' + searchHits.length : 'لا نتائج') : '';
    if (jump && searchHits.length) {
      searchIdx = ((searchIdx % searchHits.length) + searchHits.length) % searchHits.length;
      searchHits[searchIdx].classList.add('hit');
      searchHits[searchIdx].scrollIntoView({ block: 'center' });
      searchCount.textContent = (searchIdx + 1) + '/' + searchHits.length;
    }
  }
  searchBtn.onclick = function () {
    var show = searchBar.style.display === 'none';
    searchBar.style.display = show ? 'flex' : 'none';
    if (show) searchInput.focus();
    else { searchQuery = ''; searchInput.value = ''; searchIdx = -1; applySearch(false); }
  };
  searchInput.addEventListener('input', function () {
    searchQuery = searchInput.value; searchIdx = 0; applySearch(true);
  });
  searchNext.onclick = function () { searchIdx++; applySearch(true); };
  searchPrev.onclick = function () { searchIdx--; applySearch(true); };
  searchClose.onclick = function () { searchBtn.onclick(); };

  /* ---------- v5.325 keyboard: sheet follows visualViewport exactly,
     so no big empty gap is left where the keyboard was ---------- */
  function fitViewport() {
    if (!window.visualViewport) return;
    var vv = window.visualViewport;
    /* v5.353: write only on a real change; vv scroll fires constantly
       and rewriting height/transform each time jittered the messages. */
    var h = Math.round(vv.height), top = Math.round(vv.offsetTop);
    if (fitViewport._h === h && fitViewport._top === top) return;
    fitViewport._h = h; fitViewport._top = top;
    sheet.style.height = h + 'px';
    sheet.style.transform = top ? 'translateY(' + top + 'px)' : '';
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitViewport);
    window.visualViewport.addEventListener('scroll', fitViewport);
  }

  /* ---------- wiring ---------- */
  function open() {
    panel.classList.add('open'); save(SEEN_KEY, Date.now()); pinnedView = false; render(); renderChips();
    pollFailures = 0;
    flushOutbox().then(function () { return resumeUploads(); }).then(function () { return refreshInbox(); }); // check starts on button press
    schedulePoll();
    if (configured()) input.focus();
  }
  function close() { panel.classList.remove('open'); renderFab(); schedulePoll(); }
  fab.onclick = function () { if (Date.now() - fabDraggedAt < 350) return; open(); };
  closeBtn.onclick = close; api.open = open;
  panel.addEventListener('click', function (e) { if (e.target === panel) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
  setBtn.onclick = function () { if (configured()) renderSettings(); else renderSetup(); };
  sendBtn.onclick = send;
  input.rows = 1;
  function autoGrow() {
    input.style.height = '42px';
    input.style.height = Math.min(120, Math.max(42, input.scrollHeight)) + 'px';
  }
  /* v10-max draft: typed text survives close/reload (chat 2/10);
     cleared only on send. Local only, zero network. */
  var DRAFT_KEY = 'apex.muse.draft.v1';
  try { var savedDraft = localStorage.getItem(DRAFT_KEY); if (savedDraft) { input.value = savedDraft; autoGrow(); } } catch (e) {}
  input.addEventListener('input', function () {
    autoGrow();
    try { if (input.value) localStorage.setItem(DRAFT_KEY, input.value); else localStorage.removeItem(DRAFT_KEY); } catch (e) {}
  });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  fileBtn.onclick = function () {
    openMenu('إرفاق', [
      { icon: '🖼️', label: 'صورة', fn: function () { fileInput.accept = 'image/*'; fileInput.click(); } },
      { icon: '🎬', label: 'فيديو', fn: function () { fileInput.accept = 'video/*'; fileInput.click(); } },
      { icon: '📄', label: 'ملفات من الجهاز (عدة سوا)', fn: function () { fileInput.accept = '*/*'; fileInput.click(); } },
      { icon: '📚', label: 'من مكتبة APEX نفسها', fn: renderLibraryPicker }
    ]);
  };
  fileInput.onchange = function () {
    addFiles(fileInput.files);
    fileInput.value = ''; // same file can be chosen again
  };
  addEventListener('online', function () { renderStatus(); pollFailures = 0; flushOutbox().then(function () { return resumeUploads(); }).then(function () { return refreshInbox(); }); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { clearTimeout(pollTimer); pollTimer = null; }
    else refreshInbox(); /* v10: back to visible = immediate check, then 5s cadence */
  });
  addEventListener('focus', function () { if (panel.classList.contains('open') && !document.hidden) refreshInbox(); });
  addEventListener('offline', function () { renderStatus(); scheduleOutboxRetry(); });
  window.__apexMuse = { flush: flushOutbox, open: open, refresh: refreshInbox };
  renderFab();
  /* v5.322: the Muse pill is alone and renames itself automatically —
     a light check (ETag, ~no data) learns the user's Muse name
     from heartbeat/inbox even while the chat is closed.
     v10 Fariss «كل 5 ثواني»: same 5s cadence with the panel closed,
     but only while the app is visible; hidden = zero polls (data). */
  setInterval(function () {
    if (configured() && !document.hidden && !panel.classList.contains('open')) refreshInbox(); // v5.416: try relay, don't trust onLine
  }, POLL_BG_MS);
  loadMediaCache().then(function () { render(); });
  if (configured()) { flushOutbox(); resumeUploads(); } // resume anything queued/interrupted from a previous session
})();
