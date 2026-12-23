/* APEX 27 v5.150 — switchable Zolai transport layer.
   Deputy position: unified transport now, secure Relay later.
   First adapter (Fariss choice): GitHub Issues in private apex-mailbox,
   token scoped Issues read/write only, stored on Fariss device only.
   Replies are inert text: this layer never executes commands/proposals. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ApexZolaiTransport = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  var MAX_BODY_BYTES = 48000;      // safely under GitHub issue/comment limits
  var MAX_REPLY_CHARS = 20000;
  // Phase5 (Fariss 2026-12-23): NO total file-size cap existed in code —
  // only <=2MB parts (proven in use: 4.4MB). A safe, announced cap is now
  // enforced both ways so a huge file never silently eats his data bundle
  // or device storage: 25MB total, still sent as <=2MB resumable parts.
  var MAX_FILE_BYTES = 25 * 1024 * 1024;
  function fileTooLargeError(size) {
    var e = new Error('file-too-large'); e.code = 'file-too-large';
    e.size = Number(size) || 0; e.limit = MAX_FILE_BYTES; return e;
  }
  function fileLimitText(size) {
    var mb = function (n) { return (n / 1048576).toFixed(n >= 10485760 ? 0 : 1); };
    return 'حجم الملف ' + mb(Number(size) || 0) + 'MB أكبر من الحد الآمن المعلن ' + mb(MAX_FILE_BYTES) +
      'MB (يُرسل بأجزاء ≤2MB قابلة للاستئناف). لم يُرفع شيء ولم يُستهلك نت — قسّم الملف أو اضغطه ثم أعد المحاولة.';
  }
  var TITLE_PREFIX = '[APEX-ZOLAI] ';
  var FILE_TITLE_PREFIX = '[APEX-ZOLAI-FILE] ';
  var REPLY_MARKER = 'apex-zolai-reply';

  function byteLen(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(s)).length;
    return unescape(encodeURIComponent(String(s))).length;
  }
  function normRepo(r) {
    // v5.173: ' owner / repo ' (pasted with spaces) was rejected outright.
    // v5.175: pasted SSH remotes ('git@github.com:owner/repo.git') and
    // bare-host forms ('github.com/owner/repo') were rejected outright.
    r = String(r || '').trim()
      .replace(/^(?:ssh:\/\/)?git@github\.com[:/]/i, '')
      .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, '')
      .replace(/\.git$/i, '').replace(/\/$/, '')
      .replace(/\s*\/\s*/g, '/');
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(r)) return '';
    // v5.165: reject dot-segments ('../x', 'a/..') and leading dot/dash
    // owners — they passed the charset test and could traverse API paths.
    var parts = r.split('/');
    if (parts.some(function (x) { return x === '.' || x === '..' || /^[.-]/.test(x); })) return '';
    return r;
  }
  function safeId(id) {
    // v5.165: '..'/'.' survived sanitising and could become a path segment.
    var raw = String(id || '');
    var clean = raw.replace(/[^A-Za-z0-9_.-]/g, '').replace(/^\.+/, '').slice(0, 80);
    // v5.167: Arabic-only ids collapsed to ''/'-' — «القلب-١» and
    // «الكبد-١» became the SAME mailbox id and replies cross-matched.
    // Keep a deterministic hash of the original when non-ASCII letters
    // were stripped; pure punctuation ('..') still sanitises to ''.
    // v5.169: ASCII separator ids collided the same way ('a/b', 'a b' and
    // 'ab' were one mailbox id, replies cross-matched). Any id whose raw
    // form lost characters gets the deterministic hash suffix; an already
    // clean id (incl. a previously suffixed one) is unchanged, so
    // issueTitle/idFromTitle round-trips stay stable.
    // v5.172: an Arabic-ONLY id ('قلب') still collapsed to '' — the hash
    // branch required a non-empty clean base, so «قلب» and «رئة» and ''
    // were the same mailbox id despite the v5.167 comment. Letters/digits
    // present + characters lost => hash id, even with an empty base.
    if (raw !== clean && /[\p{L}\p{N}]/u.test(raw)) {
      var h = 0x811c9dc5;
      for (var i = 0; i < raw.length; i++) h = Math.imul(h ^ raw.charCodeAt(i), 0x01000193) >>> 0;
      var suffix = 'id-' + ('00000000' + h.toString(16)).slice(-8);
      var base = clean.replace(/^-+|-+$/g, '');
      return (base ? base.slice(0, 71) + '-' + suffix : suffix).slice(0, 80);
    }
    return clean;
  }
  function issueTitle(id) { return TITLE_PREFIX + safeId(id); }
  function idFromTitle(t) {
    // v5.173: a trailing space or extra words after the id hashed into a
    // DIFFERENT id, so the reply never matched its message. The id is the
    // first token after the prefix; titles may be trimmed/annotated.
    t = String(t || '').trim();
    var rest = t.indexOf(FILE_TITLE_PREFIX) === 0 ? t.slice(FILE_TITLE_PREFIX.length)
      : t.indexOf(TITLE_PREFIX) === 0 ? t.slice(TITLE_PREFIX.length) : null;
    if (rest == null) return '';
    return safeId(rest.trim().split(/\s+/)[0] || '');
  }
  // v5.173: the envelope JSON went to a GitHub issue verbatim — a ctx
  // carrying apiKey/mailboxToken (or a secret-shaped string) leaked with
  // it. Strip secret-named fields + secret shapes before encoding;
  // lookalikes (tokenCount) survive.
  var SECRET_FIELD = /^(authorization|auth|credentials?)$|(?:api[_-]?key|gemini[_-]?key|private[_-]?key|token|secret|password|passwd)$/i;
  var SECRET_SHAPE = /github_pat_[A-Za-z0-9_]{10,}|ghp_[A-Za-z0-9]{10,}|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9_-]{20,}|Bearer\s+[A-Za-z0-9_.-]{10,}/g;
  function stripSecrets(value, depth) {
    depth = depth || 0;
    if (depth > 12) return null;
    if (typeof value === 'string') return value.replace(SECRET_SHAPE, '[REDACTED]');
    if (Array.isArray(value)) return value.map(function (v) { return stripSecrets(v, depth + 1); });
    if (value && typeof value === 'object') {
      var out = {};
      Object.keys(value).forEach(function (k) {
        if (SECRET_FIELD.test(k)) return;
        Object.defineProperty(out, k, { value: stripSecrets(value[k], depth + 1), enumerable: true, writable: true, configurable: true });
      });
      return out;
    }
    return value;
  }
  function encodeEnvelope(env) {
    var id = safeId(env && env.id);
    if (!id) throw new Error('missing-message-id');
    var json = JSON.stringify(stripSecrets(env));
    var body = '<!-- apex-zolai-message:' + id + ' -->\n' +
      'رسالة من فارس داخل APEX لزولاي. الرد: تعليق على هذه القضية يبدأ بالعلامة ' +
      '`<!-- ' + REPLY_MARKER + ':' + id + ' -->` ثم نص الرد فقط.\n\n' +
      '```json\n' + json + '\n```\n';
    if (byteLen(body) > MAX_BODY_BYTES) {
      var e = new Error('message-too-large'); e.code = 'too-large'; throw e;
    }
    return body;
  }
  // Reply contract (v5.154): a comment whose body starts with
  // <!-- apex-zolai-reply:<message_id> --> followed by plain Arabic text.
  // v5.301: a trailing ⟦APEX⟧{json} envelope may carry media:[...] ONLY
  // (kind/url/title/durationSec) so files render as downloadable media in
  // the panel + «وسائطي» instead of raw text links (Fariss 2026-12-22:
  // «الملفات ماظهرت»). Every other envelope field is discarded here, so a
  // reply still can never trigger proposals/tasks/actions; the bridge
  // re-validates each media URL against its strict allowlist.
  function extractReplyMedia(body) {
    var i = body.indexOf('⟦APEX⟧');
    if (i < 0) return [];
    var start = body.indexOf('{', i);
    if (start < 0) return [];
    var depth = 0, inStr = false, esc = false;
    for (var j = start; j < body.length; j++) {
      var ch = body[j];
      if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true;
      else if (ch === '{') depth++;
      else if (ch === '}' && --depth === 0) {
        try {
          var env = JSON.parse(body.slice(start, j + 1));
          if (!env || !Array.isArray(env.media)) return [];
          return env.media.slice(0, 10).map(function (it) {
            if (!it || typeof it !== 'object') return null;
            var out = { kind: String(it.kind || ''), url: String(it.url || ''), title: String(it.title || '').slice(0, 200) };
            if (typeof it.durationSec === 'number' && isFinite(it.durationSec)) out.durationSec = it.durationSec;
            return out;
          }).filter(Boolean);
        } catch (e) { return []; }
      }
    }
    return [];
  }
  function parseReply(comment, expectId) {
    if (!comment || typeof comment.body !== 'string') return null;
    // v5.173: the marker was accepted ANYWHERE in the body, so a comment
    // merely quoting an old marker (or the instruction text itself) was
    // taken as the reply and could steal the reply slot. Contract: the
    // body STARTS with the marker (leading whitespace allowed).
    var m = comment.body.match(new RegExp('^\\s*<!--\\s*' + REPLY_MARKER + ':([A-Za-z0-9_.-]+)\\s*-->'));
    if (!m) return null;
    var id = safeId(m[1]);
    if (expectId && id !== safeId(expectId)) return null;
    var text = comment.body.slice(m.index + m[0].length)
      .replace(/⟦APEX⟧\{[\s\S]*$/, '')
      .replace(/```(?:json)?[\s\S]*?```/g, function (b) {
        return /"proposals"|"gemini_task"|"read_request"|"type"\s*:/.test(b) ? '' : b;
      })
      .trim().slice(0, MAX_REPLY_CHARS);
    var media = extractReplyMedia(comment.body);
    if (!text && !media.length) return null;
    return { replyTo: id, text: text, media: media, commentId: comment.id || null, inert: true };
  }
  function redact(s) {
    // v5.167: only GitHub/Bearer shapes were covered — a Gemini AIza key,
    // sk- key or JWT in an error/log line passed through untouched.
    return String(s || '')
      .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[redacted]')
      .replace(/((?:كلمة\s+المرور\s+(?:الجديدة|الحالية|القديمة)|رمز\s+الدخول\s+المؤقت)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مطلوبة|مطلوب|منتهية|منتهي|مهمة|مهم|قوية|ضعيفة|خاطئة|صحيحة)(?:\s|$))[^\s"',}]+/gi, '$1[redacted]') // v5.193 كلمة المرور الجديدة abc123 leaked
      .replace(/sk-(?:ant-|or-)?[0-9A-Za-z_-]{12,}/g, '[redacted]') // v5.178 short sk- key leaked
      .replace(/eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}/g, '[redacted]')
      .replace(/github_pat_[A-Za-z0-9_]+/g, '[redacted]')
      .replace(/gh[pousr]_[A-Za-z0-9]{16,}/g, '[redacted]')
      .replace(/([?&](?:key|api_key|apikey|access_token)=)[^&\s"']+/gi, '$1[redacted]')
      .replace(/((?:x-goog-api-key|api[-\s]?key|apikey|x-api-key|(?:secret|private|access)[-\s]?key)\s*[:=]\s*)[^\s"',}]+/gi, '$1[redacted]') // v5.178 'api key:' leaked
      .replace(/((?:verification|login|one[-\s]?time|2fa|security)\s+code\s*(?:is\s+)?[:=]?\s*)(?:\d{3,}|(?=[^\s]*\d)[^\s"',}]+)/gi, '$1[redacted]') // v5.191 verification/security/one-time code abc123 leaked
      .replace(/((?:session|cookie|pass|pwd|auth\s+token|access\s+token|refresh\s+token|client\s+secret)\s*[:=]\s*)[^\s"',}]+/gi, '$1[redacted]') // v5.180 access/client secret leaked
      .replace(/((?:api[- ]?key|my\s+password)\s+(?:is\s+)?)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.181 api key is leaked
      .replace(/((?:recovery|backup)\s+code\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.181 recovery code leaked
      .replace(/((?:session\s+id|authorization)\s*[:=]?\s*(?:bearer\s+)?)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.181 session id leaked
      .replace(/((?:(?:seed|recovery|backup)\s+phrase|mnemonic(?:\s+phrase)?)\s*(?:is\s+)?[:=]?\s*)(?!(?:explained|concept|safety|backup)\b)[a-z]+(?:\s+[a-z]+){2,}/gi, '$1[redacted]') // v5.188 recovery phrase leaked
      .replace(/((?:account\s+number|رقم\s+الحساب)(?:\s+(?:هو|هي|is))?\s*[:=]?\s*)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi, '$1[redacted]') // v5.181 account number leaked
      .replace(/((?:secret|private)\s+key\s+)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]')
      .replace(/((?:bearer\s+token)\s+)(?=[^\s]*\d)\S+/gi, '$1[redacted]') // v5.181 bearer token short leaked
      .replace(/Bearer\s+(?!token\b)\S+/gi, 'Bearer [redacted]') // v5.181 bearer token format was redacted
      // v5.175: Arabic-labelled secrets ('كلمة السر …') leaked through
      // transport logs/errors (quality redactSecrets fixed separately).
      // v5.176: 'الرمز: …' / 'رمز التحقق …' / 'الرقم السري …' leaked.
      // v5.177: الباسورد/otp/PIN leaked; 'password is x' redacted 'is' only.
      .replace(/((?:كلمة\s+سر\s+(?:الواي\s*فاي|الوايفاي|wifi|البريد|الإيميل|الايميل|الحساب|البنك)|المفتاح\s+الخاص|مفتاح\s*API)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|قوية|قوي|طويلة|طويل|منتهي|منتهية|مطلوب|مطلوبة)(?:\s|$))\S+/gi, '$1[redacted]') // v5.195 مفتاح API مهم was redacted (v5.181 leak fix) كلمة سر الواي فاي/مفتاح API leaked
      .replace(/((?:كلمة\s*(?:ال)?(?:سر|مرور)|المفتاح\s*السري|المفتاح|الرمز(?!\s+الجيني)(?!\s+السري\s+(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة)(?:\s|$))(?:\s*السري)?|رمز\s*(?:التحقق|الدخول)|كود\s*(?:التحقق|الدخول)|الرقم\s*السري|المفتاح\s*السري|التوكن|الباسورد)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:المؤقتة|مؤقتة|الجديدة|الحالية|القديمة|المؤقت|مهمة|مهم|قوية|قوي|طويلة|طويل|ضعيفة|سرية|خاصة|قصير|قصيرة|جديد|جديدة|مكون|مكوّن|الواي|الوايفاي|wifi|البريد|الإيميل|الايميل|الحساب|البنك|الخاص|انتهى|انتهت|منتهي|منتهية|خاطئ|خاطئة|مطلوب|مطلوبة)(?:\s|$))\S+/gi, '$1[redacted]') // v5.189 رمز الدخول مطلوب was redacted
      .replace(/((?:password|passwd|passcode|secret|token)(?:\s+is\s+|\s*[:=]\s*|\s+))(?!(?:count|is|key|length|concept|expired|invalid|valid|policy|format|management|rotation|protection|handling|storage|word|rotated|required|missing|changed|updated|stored|weak|strong|short|long|new|old|wrong|correct|protected|encrypted|hashed|saved|shared|leaked|compromised|reset|revoked|disabled|enabled|active|inactive)\b)\S+/gi, '$1[redacted]') // v5.181 wi-fi password: leaked
      .replace(/((?:السر|سرّ?ي)\s*[:=]\s*)\S+/gi, '$1[redacted]') // v5.179 السر مهم was redacted
      .replace(/((?:رمز|كود)\s*(?:التأكيد|التاكيد|الأمان|الامان)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|قصير|قصيرة|جديد|جديدة|طويل|طويلة|منتهي|منتهية|خاطئ|مطلوب|قوي|قوية)(?:\s|$))\S+/gi, '$1[redacted]') // v5.191 رمز الأمان مهم was redacted
      .replace(/((?:card\s+number|رقم\s+البطاقة|iban)\s*[:=]?\s*)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi, '$1[redacted]') // v5.180 card/IBAN leaked
      .replace(/((?:ssh\s+key|encryption\s+key|client\s+secret)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.182 ssh/encryption leaked
      .replace(/((?:credit\s+card|bank\s+account|passport\s+number|national\s+id)\s*(?:is\s+)?[:=]?\s*)(?!(?:is|on|in|format|required|expired|payment|failed)\b)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi, '$1[redacted]') // v5.182 credit-card/passport leaked
      .replace(/((?:database|admin|email|account|user)\s+password\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.182 database/admin password leaked
      .replace(/((?:رقم\s+(?:الهوية|الجواز)|رمز\s+الاسترداد)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهمة|مهم|قوية|طويلة|قصير|قصيرة|جديد|جديدة|مكون|مكوّن|مطلوب|مطلوبة)(?:\s|$))\S+/gi, '$1[redacted]') // v5.189 رقم الهوية مطلوب was redacted
      .replace(/((?:otp(?:\s+code)?|pin(?:\s+code)?|cvv)\s*(?:is\s+)?[:=]?\s*)(?:\d{3,}|(?=[^\s]*\d)[^\s"',}]+)/gi, '$1[redacted]') // v5.191 otp abc123 leaked (digits-only)
      .replace(/((?:master|signing|auth|access)\s+key\s+(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.183 master/signing key leaked
      .replace(/((?:security\s+answer)\s+(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.183 security answer leaked
      .replace(/((?:مفتاح\s+الوصول)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهمة|مهم|قوية|طويلة)(?:\s|$))\S+/gi, '$1[redacted]') // v5.183 مفتاح الوصول leaked
      .replace(/((?:gpg|client)\s+key\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.184 gpg/client key leaked
      .replace(/((?:confirmation|access)\s+code\s*(?:is\s+)?[:=]?\s*)(?:\d{3,}|(?=[^\s]*\d)[^\s\"',}]+)/gi, '$1[redacted]') // v5.184 confirmation/access code leaked
      .replace(/((?:مفتاح\s+التشفير)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهمة|مهم|قوية|طويلة)(?:\s|$))\S+/gi, '$1[redacted]') // v5.184 مفتاح التشفير leaked
      .replace(/((?:license\s+key|activation\s+code)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.185 license-key/activation-code leaked
      .replace(/((?:reset|auth)\s+code\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.188 auth code abc123 leaked
      .replace(/((?:network|product|serial|cd)\s+key\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.186 product/network key leaked
      .replace(/((?:session|auth)\s+cookie\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.187 session/auth cookie leaked
      .replace(/((?:الرمز\s+السري|رمز\s+سري)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة)(?:\s|$))\S+/gi, '$1[redacted]') // v5.187 الرمز السري leaked, قصير innocent
      .replace(/((?:رمز\s+المرور)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة)(?:\s|$))\S+/gi, '$1[redacted]') // v5.186 رمز المرور leaked, قصير innocent
      .replace(/((?:كلمه\s+المرور|رقم\s+سري|مفتاح\s+سري)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة|انتهى|منتهي|خاطئ)(?:\s|$))\S+/gi, '$1[redacted]') // v5.188 كلمه المرور/رقم سري/مفتاح سري leaked
      .replace(/((?:كود\s+سري|كلمه\s+السر|الكلمة\s+السرية|مفتاح\s+الدخول)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة|انتهى|منتهي|خاطئ|مطلوب)(?:\s|$))\S+/gi, '$1[redacted]') // v5.189 كود سري/كلمه السر/مفتاح الدخول leaked
      .replace(/((?:بطاقة\s+ائتمان|بطاقه\s+ائتمان)(?:\s+(?:هو|هي|رقمها))?\s*[:=]?\s*)(?=[0-9 -]*\d)[0-9][0-9 -]{5,}/gi, '$1[redacted]') // v5.189 بطاقة ائتمان leaked
      .replace(/((?:secret\s+word|magic\s+word)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.189 secret/magic word leaked
      .replace(/((?:كلمة\s+(?:الدخول|دخول|العبور|عبور)|(?:ال)?عبارة\s+سرية|العبارة\s+السرية|توكن\s+(?:الدخول|الوصول)|مفتاح\s+المحفظة|عنوان\s+المحفظة)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة|انتهى|منتهي|منتهية|خاطئ|مطلوب|قوية|قوي)(?:\s|$))\S+/gi, '$1[redacted]') // v5.190 كلمة دخول/عبارة سرية/توكن الدخول leaked
      .replace(/((?:رقم\s+(?:الآيبان|الايبان|المحفظة)|الآيبان|الايبان)(?:\s+(?:هو|هي))?\s*[:=]?\s*)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi, '$1[redacted]') // v5.190 رقم الآيبان/المحفظة leaked
      .replace(/((?:pass\s+phrase|passphrase)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s\"',}]+/gi, '$1[redacted]') // v5.190 pass phrase leaked
      .replace(/((?:كلمة\s+التحقق|كلمة\s+السر\s+المؤقتة|كلمة\s+المرور\s+المؤقتة|كلمة\s+سر\s+مؤقتة|رقم\s+التحقق|رمز\s+التفعيل|رمز\s+الاستعادة|رمز\s+OTP|كود\s+OTP|توكن)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|قصير|قصيرة|جديد|جديدة|طويل|طويلة|منتهي|منتهية|خاطئ|مطلوب|قوي|قوية|الدخول|الوصول)(?:\s|$))(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.191 كلمة التحقق/كلمة السر المؤقتة/توكن/رمز OTP leaked
      .replace(/((?:seed|recovery|backup)\s+phrase\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]') // v5.191 seed/recovery phrase abc123 leaked
      .replace(/((?:cookie)\s+)(?!(?:expired|required|policy|format|banner|consent)\b)(?=[^\s]*\d)[^\s\"',}]+/gi, '$1[redacted]') // v5.192 bare cookie abc123 leaked
      .replace(/((?:session[_-]?id|session)\s*[:=]?\s*)(?!(?:expired|required|policy|format|management|timeout|duration|length|count|id)\b)(?=[^\s]*\d)(?=[^\s]*[a-z])[^\s"',}]+/gi, '$1[redacted]') // v5.193 session_id/session abc123 leaked
      .replace(/((?:رمز\s+تسجيل\s+الدخول)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|منتهي|منتهية|خاطئ|مطلوب|مطلوبة|جديد|جديدة)(?:\s|$))[^\s"',}]+/gi, '$1[redacted]') // v5.193 رمز تسجيل الدخول leaked
      .replace(/((?:private[_-]?key|رمز\s+(?:الاحتياط|احتياطي))(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:required|expired|important|missing|مهم|مهمة|منتهي|منتهية|مطلوب|مطلوبة|جديد|جديدة)(?:\s|$))[^\s"',}]+/gi, '$1[redacted]') // v5.195 private_key/رمز الاحتياط leaked
      .replace(/((?:(?:api|encryption|decryption|signing|access|secret|master|session|auth|ssh|gpg|client|server|device|wallet|license|product|activation|registration|root|admin|service|refresh|jwt|vault|serial|pgp|recovery|backup|deploy|release|consumer|merchant|payment|stripe|gemini|openai|supabase|firebase|aws|gcp|azure|heroku|cert|tls|ssl|hmac|nonce|iv)[_-]key|(?:otp|pin|pass|recovery|backup|verification|login|security|confirm|activation|reset|invite|auth|access|private|secret)[_-]code|seed[_-]phrase|(?:private|secret)[_-]seed|mnemonic|magic[_-]link)(?:\s+is)?\s*[:=]?\s+)(?!(?:required|expired|important|missing|rotated|invalid|valid|policy|format|management)(?:\s|$))[^\s"',}]+/gi, '$1[redacted]') // v5.198 decryption/client/license _key, login/security _code, seed_phrase/mnemonic/magic_link leaked
      .replace(/((?:^|\s)سر\s+)(?=[^\s]*\d)[^\s"',}]+/gi, '$1[redacted]'); // v5.189 bare سر abc123 leaked
  }

  function createGitHubIssuesAdapter(opts) {
    opts = opts || {};
    var repo = normRepo(opts.repo);
    var token = String(opts.token || '');
    var fetchFn = opts.fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    function configured() { return !!(repo && token && fetchFn); }
    function req(path, init) {
      init = init || {};
      init.cache = 'no-store'; // replies must never come from a stale HTTP cache
      init.headers = Object.assign({
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + token,
        'X-GitHub-Api-Version': '2022-11-28'
      }, init.headers || {});
      return fetchFn('https://api.github.com/repos/' + repo + path, init).then(function (r) {
        if (!r.ok) { var e = new Error('mailbox HTTP ' + r.status); e.status = r.status; e.code = 'http'; throw e; }
        return r.status === 204 ? null : r.json();
      });
    }
    return {
      name: 'github-issues',
      configured: configured,
      // Idempotent-ish: if an issue with this message id exists, reuse it.
      send: function (env) {
        if (!configured()) return Promise.reject(new Error('mailbox-not-configured'));
        var body;
        try { body = encodeEnvelope(env); } catch (e) { return Promise.reject(e); }
        var id = safeId(env.id);
        return req('/issues?state=all&per_page=30&sort=created&direction=desc')
          .then(function (list) {
            var found = (Array.isArray(list) ? list : []).filter(function (i) {
              return i && !i.pull_request && idFromTitle(i.title) === id;
            })[0];
            if (found) return { ref: found.number, reused: true };
            return req('/issues', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title: issueTitle(id), body: body })
            }).then(function (created) { return { ref: created && created.number, reused: false }; })
              .catch(function (e) {
                // Network/5xx after POST starts is ambiguous: the issue may
                // already exist. Caller marks unknown and checks by title
                // before any retry, so no duplicate is created.
                if (!e || !e.status || e.status >= 500) { var u = e || new Error('mailbox-unknown'); u.unknown = true; u.phase = 'create'; throw u; }
                throw e;
              });
          });
      },
      // Explicit diagnostic only. Reads repo + Issues; never reveals token.
      // Write permission cannot be proven without creating an issue, so it
      // is reported honestly as unproven until the first real send.
      testConnection: function () {
        if (!configured()) return Promise.reject(new Error('mailbox-not-configured'));
        return req('').then(function (repoInfo) {
          return req('/issues?state=all&per_page=1').then(function () {
            return {
              repo: repo,
              private: !!(repoInfo && repoInfo.private),
              issuesEnabled: !!(repoInfo && repoInfo.has_issues),
              canReadIssues: true,
              writePermission: (repoInfo && repoInfo.permissions && repoInfo.permissions.push) ? 'likely' : 'unproven'
            };
          });
        });
      },
      // pending: [{id, ref}] -> [{replyTo,text,commentId,inert}]
      poll: function (pending) {
        if (!configured()) return Promise.resolve([]);
        var items = (pending || []).filter(function (p) { return p && p.id; }).slice(0, 10);
        if (!items.length) return Promise.resolve([]);
        var byRef = {};
        items.forEach(function (p) { if (p.ref) byRef[p.ref] = p; });
        var needList = items.some(function (p) { return !p.ref; });
        var listP = needList
          ? req('/issues?state=all&per_page=30&sort=created&direction=desc')
          : Promise.resolve([]);
        return listP.then(function (list) {
          (Array.isArray(list) ? list : []).forEach(function (i) {
            if (!i || i.pull_request) return;
            var id = idFromTitle(i.title);
            items.forEach(function (p) { if (!p.ref && p.id === id) { p.ref = i.number; byRef[i.number] = p; } });
          });
          var refs = Object.keys(byRef);
          var diag = { refs: refs.length, comments: 0, markers: 0, matched: 0, rejected: 0 };
          return Promise.all(refs.map(function (ref) {
            return req('/issues/' + encodeURIComponent(ref) + '/comments?per_page=100&sort=created&direction=desc')
              .then(function (comments) {
                var list = Array.isArray(comments) ? comments : [];
                diag.comments += list.length;
                var ok = [], rej = [];
                list.forEach(function (c) {
                  var hasMarker = !!(c && typeof c.body === 'string' && c.body.indexOf(REPLY_MARKER + ':') >= 0);
                  if (hasMarker) diag.markers++;
                  var r = parseReply(c, byRef[ref].id);
                  if (r) { ok.push(r); diag.matched++; }
                  else if (hasMarker) { rej.push({ commentId: c.id || null, ref: ref, expectId: byRef[ref].id, reason: 'marker-id-or-text-invalid' }); diag.rejected++; }
                });
                return { ok: ok, rej: rej };
              })
              .catch(function (e) { return { __error: e }; });
          })).then(function (groups) {
            var out = [], rejected = [], firstErr = null;
            groups.forEach(function (g) {
              if (g && g.__error) { if (!firstErr) firstErr = g.__error; return; }
              out = out.concat((g && g.ok) || []); rejected = rejected.concat((g && g.rej) || []);
            });
            if (!out.length && !rejected.length && firstErr) throw firstErr; // surface Arabic error in APEX, never silent
            out.diagnostics = diag; out.rejected = rejected;
            return out;
          });
        });
      }
    };
  }


  /* ---- v5.150: send a reference to Zolai ONCE, chunked + resumable ----
     Fariss decision: no local model. The file travels from inside APEX to
     the PRIVATE apex-mailbox repo via Contents API in <=2MB parts with a
     manifest (name/size/SHA-256/part count). Zolai's watcher reassembles,
     verifies the hash, saves it on his side and replies in APEX, so the
     reference never needs re-sending. Upload state is persisted by the
     caller (bridge IndexedDB) keyed by hash: done parts are never resent,
     a failed part retries alone, pause/cancel stop between parts. */
  var FILE_CHUNK_BYTES = 2 * 1024 * 1024;
  function planFileChunks(size, chunkBytes) {
    // v5.169: chunkBytes:-5 made len negative and the loop never advanced
    // (infinite/OOM); 0.5 produced fractional byte offsets. Invalid or
    // sub-byte chunk size falls back to the 2MB default.
    var cb = typeof chunkBytes === 'number' && isFinite(chunkBytes) && Math.floor(chunkBytes) >= 1
      ? Math.floor(chunkBytes) : FILE_CHUNK_BYTES; // v5.172: chunkBytes:true -> 1-byte parts
    var out = [], off = 0, i = 0;
    size = Math.max(0, Math.ceil(typeof size === 'number' && isFinite(size) ? size : 0)); // v5.172: size:true -> 1
    if (!size) return [{ index: 0, offset: 0, length: 0 }];
    while (off < size) { var len = Math.min(cb, size - off); out.push({ index: i++, offset: off, length: len }); off += len; }
    return out;
  }
  function partName(i) { return 'part-' + String(i).padStart(4, '0') + '.bin'; }
  function fileManifest(o) {
    o = o && typeof o === 'object' ? o : {}; // v5.170: null threw TypeError
    var sha = String(o.sha256 || '').toLowerCase();
    // v5.173: a missing/junk sha gave id 'file_' and dir 'refs/' for
    // EVERY such file — distinct references collided on the same paths
    // and overwrote each other. Derive a stable distinct id from
    // name+size+createdAt when the sha is not a real 64-hex digest.
    var shaOk = /^[0-9a-f]{64}$/.test(sha);
    var tag = shaOk ? sha.slice(0, 16) : (function () {
      var seed = String(o.name || 'reference') + '|' + (Number(o.size) || 0) + '|' + String(o.createdAt || '');
      var h = 0x811c9dc5;
      for (var i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193) >>> 0;
      return 'nosha-' + ('00000000' + h.toString(16)).slice(-8);
    })();
    var id = 'file_' + tag;
    var dir = 'refs/' + tag;
    var chunks = planFileChunks(o.size, o.chunkBytes);
    return {
      kind: 'apex-zolai-reference', version: 1, id: id,
      name: String(o.name || 'reference').slice(0, 200),
      mime: String(o.mime || 'application/octet-stream').slice(0, 120),
      size: Number(o.size) || 0, sha256: sha,
      chunkBytes: isFinite(Number(o.chunkBytes)) && Math.floor(Number(o.chunkBytes)) >= 1 ? Math.floor(Number(o.chunkBytes)) : FILE_CHUNK_BYTES, chunkCount: chunks.length,
      dir: dir, manifestPath: dir + '/manifest.json',
      parts: chunks.map(function (c) { return dir + '/' + partName(c.index); }),
      createdAt: o.createdAt || null
    };
  }
  function base64FromBytes(bytes) {
    var bin = '', step = 0x8000;
    for (var i = 0; i < bytes.length; i += step) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    return btoa(bin);
  }
  function sha256Hex(buf) {
    var subtle = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto.subtle : null;
    if (!subtle) return Promise.reject(new Error('sha256-unavailable'));
    return subtle.digest('SHA-256', buf).then(function (h) {
      return Array.from(new Uint8Array(h)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }
  // Arabic, honest error text. The common case: Fariss's current token is
  // Issues-only, so Contents writes are refused until he upgrades it.
  // v5.174: fetch wrappers often throw Error('GitHub HTTP 403') with no
  // .status — both error texts then misdiagnosed a permission/rate-limit
  // failure as "connection cut, wait for internet".
  function statusOf(e) {
    if (e && typeof e.status === 'number' && e.status) return e.status;
    var msg = String((e && e.message) || e || '');
    var m = /(?:HTTP|status|GitHub)\s*[:#]?\s*(\d{3})/i.exec(msg) || /\b(401|403|404|422|429|5\d\d)\b/.exec(msg);
    if (m) return Number(m[1]);
    if (/rate limit|too many requests|secondary rate/i.test(msg)) return 429;
    return 0;
  }
  function fileErrorText(e) {
    if (e && e.code === 'file-too-large') return fileLimitText(e.size);
    var st = statusOf(e);
    if (e && e.code === 'contents-permission' || st === 403 || st === 404) {
      return 'GitHub رفض رفع أجزاء المرجع (' + (st || 403) + '). غالبًا توكنك الحالي صلاحيته Issues فقط. رقِّه هكذا دون إرساله في الشات: افتح GitHub من متصفح تلفونك ← Settings ← Developer settings ← Fine-grained tokens ← توكن APEX mailbox ← Repository access: مستودع apex-mailbox وحده ← Permissions أضف Contents: Read and write بجانب Issues: Read and write ← احفظ/أعد التوليد، ثم الصق التوكن الجديد داخل APEX في إعدادات بريد زولاي واضغط «حفظ البريد»، وبعدها اضغط «استئناف الإرسال» — الأجزاء الناجحة لن تُرسل من جديد.';
    }
    if (st === 401) return 'التوكن مرفوض (401): انتهى أو أُلغي. أنشئ توكنًا جديدًا لمستودع apex-mailbox وحده بصلاحيتي Issues وContents (Read and write)، والصقه داخل APEX فقط.';
    if (st === 422) return 'GitHub رفض جزءًا (422): قد يكون موجودًا أصلًا. اضغط «استئناف الإرسال» وسيتحقق APEX من الأجزاء الموجودة دون تكرارها.';
    if (st === 429) return 'GitHub طلب التمهل (429): انتظر دقائق ثم اضغط «استئناف الإرسال»؛ الأجزاء الناجحة محفوظة.';
    if (!st) return 'انقطع الاتصال أثناء رفع المرجع. الأجزاء الناجحة محفوظة؛ اضغط «استئناف الإرسال» عند عودة النت ولن يُعاد إرسالها.';
    return 'تعذّر رفع المرجع (HTTP ' + st + '). اضغط «استئناف الإرسال» للمحاولة من آخر جزء ناجح.';
  }
  function createReferenceUploader(opts) {
    opts = opts || {};
    var repo = normRepo(opts.repo), token = String(opts.token || '');
    var fetchFn = opts.fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    var loadState = opts.loadState || function () { return Promise.resolve(null); };
    var saveState = opts.saveState || function () { return Promise.resolve(); };
    var onProgress = opts.onProgress || function () {};
    var sleep = opts.sleep || function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var maxRetries = opts.maxRetries == null ? 3 : opts.maxRetries;
    var paused = false, cancelled = false;
    function req(path, init) {
      init = init || {}; init.cache = 'no-store';
      init.headers = Object.assign({ Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28' }, init.headers || {});
      return fetchFn('https://api.github.com/repos/' + repo + path, init).then(function (r) {
        if (!r.ok) { var e = new Error('mailbox HTTP ' + r.status); e.status = r.status; e.code = 'http'; throw e; }
        return r.status === 204 ? null : r.json();
      });
    }
    function exists(path) {
      return req('/contents/' + path).then(function () { return true; })
        .catch(function (e) { if (e && e.status === 404) return false; throw e; });
    }
    function putFile(path, base64, message) {
      return req('/contents/' + path, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message, content: base64 }) })
        .catch(function (e) {
          if (e && (e.status === 403 || e.status === 404)) e.code = 'contents-permission';
          throw e;
        });
    }
    function withRetry(fn) {
      var attempt = 0;
      function go() {
        return fn().catch(function (e) {
          var retryable = !e || !e.status || e.status >= 500 || e.status === 429;
          if (!retryable || attempt >= maxRetries) throw e;
          attempt++; return sleep(Math.min(8000, 1000 * attempt)).then(go);
        });
      }
      return go();
    }
    // blob: {size, slice(a,b)->{arrayBuffer()}, arrayBuffer()}
    function upload(file) {
      paused = false; cancelled = false;
      if (!repo || !token || !fetchFn) return Promise.reject(new Error('mailbox-not-configured'));
      var blob = file.blob;
      if (blob && Number(blob.size) > MAX_FILE_BYTES) return Promise.reject(fileTooLargeError(blob.size));
      return blob.arrayBuffer().then(sha256Hex).then(function (sha) {
        var man = fileManifest({ name: file.name, mime: file.mime || blob.type, size: blob.size, sha256: sha, chunkBytes: opts.chunkBytes });
        var chunks = planFileChunks(blob.size, man.chunkBytes);
        return loadState(man.sha256).then(function (saved) {
          var st = saved && saved.sha256 === man.sha256 ? saved : { sha256: man.sha256, done: [], issueRef: null, manifestDone: false };
          st.name = man.name; st.size = man.size; st.chunkCount = man.chunkCount;
          var doneSet = {}; (st.done || []).forEach(function (i) { doneSet[i] = 1; });
          function persist() { st.done = Object.keys(doneSet).map(Number).sort(function (a, b) { return a - b; }); return saveState(st); }
          function progress(phase) {
            var bytes = chunks.reduce(function (a, c) { return a + (doneSet[c.index] ? c.length : 0); }, 0);
            onProgress({ phase: phase, doneParts: Object.keys(doneSet).length, totalParts: chunks.length, bytesDone: bytes, bytesTotal: blob.size, manifest: man });
          }
          progress('start');
          var chain = Promise.resolve();
          chunks.forEach(function (c) {
            chain = chain.then(function () {
              if (cancelled) { var e = new Error('upload-cancelled'); e.code = 'cancelled'; throw e; }
              if (paused || doneSet[c.index]) { progress(paused ? 'paused' : 'part'); return null; }
              var path = man.parts[c.index];
              return withRetry(function () {
                return exists(path).then(function (there) {
                  if (there) return null; // already uploaded earlier: never resend
                  return blob.slice(c.offset, c.offset + c.length).arrayBuffer().then(function (buf) {
                    return putFile(path, base64FromBytes(new Uint8Array(buf)), 'APEX reference ' + man.id + ' ' + partName(c.index));
                  });
                });
              }).then(function () { doneSet[c.index] = 1; return persist(); }).then(function () { progress('part'); });
            });
          });
          return chain.then(function () {
            if (paused) { progress('paused'); return { paused: true, manifest: man, state: st }; }
            var manP = st.manifestDone ? Promise.resolve() : withRetry(function () {
              return exists(man.manifestPath).then(function (there) {
                if (there) return null;
                var json = JSON.stringify(Object.assign({}, man, { createdAt: new Date().toISOString() }), null, 2);
                return putFile(man.manifestPath, base64FromBytes(new TextEncoder().encode(json)), 'APEX reference manifest ' + man.id);
              });
            }).then(function () { st.manifestDone = true; return persist(); });
            return manP.then(function () {
              if (st.issueRef) { progress('done'); return { done: true, manifest: man, issueRef: st.issueRef, state: st }; }
              var title = FILE_TITLE_PREFIX + man.id;
              return req('/issues?state=all&per_page=30&sort=created&direction=desc').then(function (list) {
                var found = (Array.isArray(list) ? list : []).filter(function (i) { return i && !i.pull_request && i.title === title; })[0];
                if (found) return found.number;
                var body = '<!-- apex-zolai-file:' + man.id + ' -->\n' +
                  'مرجع أرسله فارس من داخل APEX مرة واحدة ليحفظه زولاي عنده ويقرأه.\n' +
                  'manifest: `' + man.manifestPath + '`\nsha256: `' + man.sha256 + '`\n' +
                  'الرد بعد الحفظ والتحقق: تعليق يبدأ بالعلامة `<!-- ' + REPLY_MARKER + ':' + man.id + ' -->` ثم نص التأكيد فقط.\n\n' +
                  '```json\n' + JSON.stringify({ manifestPath: man.manifestPath, sha256: man.sha256, name: man.name, size: man.size, chunkCount: man.chunkCount }) + '\n```\n';
                return req('/issues', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: title, body: body }) })
                  .then(function (created) { return created && created.number; });
              }).then(function (ref) {
                st.issueRef = ref; return persist().then(function () { progress('done'); return { done: true, manifest: man, issueRef: ref, state: st }; });
              });
            });
          }).catch(function (e) {
            return persist().catch(function () {}).then(function () { throw e; });
          });
        });
      });
    }
    return {
      upload: upload,
      pause: function () { paused = true; },
      cancel: function () { cancelled = true; },
      configured: function () { return !!(repo && token && fetchFn); }
    };
  }


  /* ---- v5.152: receive files FROM Zolai (outbox/) ----
     Zolai publishes a file into the PRIVATE apex-mailbox repo under
     outbox/<sha256-16>/manifest.json + part-XXXX.bin (<=2MB each).
     APEX only LISTS on Fariss's explicit check and only DOWNLOADS after
     his explicit approval per file (data saving). Parts are reassembled
     locally and verified against manifest size + SHA-256 before the
     caller saves anything to the library; a mismatch saves nothing.
     Manifest contract: {name,size,sha256,parts:[{name,size}],created,
     from:"zolai"} (mime optional). Content is inert data, never executed. */
  function validateOutboxManifest(raw, dirHash) {
    function bad(reason) { var e = new Error('bad-outbox-manifest'); e.code = 'bad-manifest'; e.reason = reason; throw e; }
    if (!raw || typeof raw !== 'object') bad('not-object');
    if (raw.from !== 'zolai') bad('from-not-zolai');
    var name = String(raw.name || '').trim();
    if (!name || name.length > 200 || /[\/\\]/.test(name) || name === '.' || name === '..') bad('bad-name');
    var size = Number(raw.size);
    if (!Number.isInteger(size) || size < 0) bad('bad-size');
    if (size > MAX_FILE_BYTES) { var le = fileTooLargeError(size); le.code = 'bad-manifest'; le.reason = 'file-too-large'; throw le; }
    var sha = String(raw.sha256 || '').toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(sha)) bad('bad-sha256');
    if (dirHash && String(dirHash).toLowerCase() !== sha.slice(0, 16)) bad('dir-hash-mismatch');
    if (!Array.isArray(raw.parts)) bad('bad-parts');
    var parts = raw.parts.map(function (pt, i) {
      var pn = String((pt && pt.name) || '');
      var ps = Number(pt && pt.size);
      if (!/^part-\d{4}\.bin$/.test(pn)) bad('bad-part-name');
      if (pn !== partName(i)) bad('part-out-of-order');
      if (!Number.isInteger(ps) || ps < 0 || ps > FILE_CHUNK_BYTES) bad('bad-part-size');
      return { name: pn, size: ps };
    });
    var sum = parts.reduce(function (a, pt) { return a + pt.size; }, 0);
    if (sum !== size) bad('parts-sum-mismatch');
    if (size > 0 && !parts.length) bad('no-parts');
    return {
      name: name, size: size, sha256: sha, parts: parts,
      mime: String(raw.mime || '').slice(0, 120),
      created: raw.created || raw.createdAt || null,
      from: 'zolai', dir: 'outbox/' + sha.slice(0, 16)
    };
  }
  function bytesFromBase64(b64) {
    // v5.171: base64url (-/_), missing padding, or junk threw InvalidCharacter
    // out of the inbox path; normalise url-safe + padding, junk -> empty
    // bytes so the caller's hash/size check rejects it honestly.
    var s = String(b64 || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin;
    try { bin = atob(s); } catch (e) { return new Uint8Array(0); }
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function inboxErrorText(e) {
    var st = statusOf(e), code = e && e.code; // v5.174: status parsed from message too
    if (code === 'file-too-large' || (e && e.reason === 'file-too-large')) return 'الملف الوارد أكبر من الحد الآمن المعلن 25MB، فلم يُنزَّل شيء ولم يُستهلك نت. اطلب من زولاي تقسيمه أو ضغطه وإعادة نشره.';
    if (code === 'bad-manifest') return 'ملف وارد ببيانات (manifest) غير سليمة، فلم يُنزَّل شيء. أخبر زولاي ليعيد نشره في outbox.';
    if (code === 'hash-mismatch' || code === 'size-mismatch') return 'الملف المنزَّل لا يطابق بصمة/حجم manifest، فلم يُحفظ في مكتبتك. اضغط التنزيل مرة أخرى، وإن تكرر أخبر زولاي.';
    if (st === 401) return 'التوكن مرفوض (401): انتهى أو أُلغي. أنشئ توكنًا جديدًا لمستودع apex-mailbox وحده بصلاحيتي Issues وContents (Read and write)، والصقه داخل APEX فقط.';
    if (code === 'contents-permission' || st === 403 || st === 404) return 'GitHub رفض قراءة ملفات زولاي الواردة (' + (st || 403) + '). غالبًا توكنك الحالي صلاحيته Issues فقط. رقِّه دون إرساله في الشات: GitHub ← Settings ← Developer settings ← Fine-grained tokens ← توكن APEX mailbox ← Repository access: مستودع apex-mailbox وحده ← Permissions أضف Contents: Read and write بجانب Issues: Read and write ← احفظ، ثم الصق التوكن داخل APEX في إعدادات بريد زولاي واضغط «حفظ البريد» وافحص من جديد.';
    if (st === 429) return 'GitHub طلب التمهل (429): انتظر دقائق ثم افحص/نزّل من جديد؛ لم يُحفظ شيء ناقص.';
    if (!st) return 'انقطع الاتصال أثناء فحص/تنزيل ملفات زولاي. لم يُحفظ شيء ناقص في مكتبتك؛ أعد المحاولة عند عودة النت.';
    return 'تعذّر استقبال ملفات زولاي الآن (HTTP ' + st + '). أعد الفحص بعد قليل.';
  }
  function createInboxReceiver(opts) {
    opts = opts || {};
    var repo = normRepo(opts.repo), token = String(opts.token || '');
    var fetchFn = opts.fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    var onProgress = opts.onProgress || function () {};
    var sleep = opts.sleep || function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var maxRetries = opts.maxRetries == null ? 3 : opts.maxRetries;
    function req(path, raw) {
      var init = { cache: 'no-store', headers: {
        Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28' } };
      return fetchFn('https://api.github.com/repos/' + repo + path, init).then(function (r) {
        if (!r.ok) { var e = new Error('mailbox HTTP ' + r.status); e.status = r.status; e.code = 'http'; throw e; }
        return raw ? r.arrayBuffer() : r.json();
      });
    }
    function withRetry(fn) {
      var attempt = 0;
      function go() {
        return fn().catch(function (e) {
          var retryable = !e || !e.status || e.status >= 500 || e.status === 429;
          if (!retryable || attempt >= maxRetries) throw e;
          attempt++; return sleep(Math.min(8000, 1000 * attempt)).then(go);
        });
      }
      return go();
    }
    // List only: root check distinguishes "no outbox yet" (empty, honest)
    // from a token without Contents permission (403/404 on root too).
    function list() {
      if (!repo || !token || !fetchFn) return Promise.reject(new Error('mailbox-not-configured'));
      return req('/contents/').then(function (root) {
        var hasOutbox = (Array.isArray(root) ? root : []).some(function (x) { return x && x.name === 'outbox' && x.type === 'dir'; });
        if (!hasOutbox) return [];
        return req('/contents/outbox').then(function (entries) {
          var dirs = (Array.isArray(entries) ? entries : []).filter(function (x) {
            return x && x.type === 'dir' && /^[0-9a-f]{16}$/.test(String(x.name || ''));
          }).slice(0, 50);
          return Promise.all(dirs.map(function (d) {
            return req('/contents/outbox/' + d.name + '/manifest.json', true).then(function (buf) {
              var raw = JSON.parse(new TextDecoder().decode(new Uint8Array(buf)));
              return { hash: d.name, manifest: validateOutboxManifest(raw, d.name), error: null };
            }).catch(function (e) {
              return { hash: d.name, manifest: null, error: (e && e.code) || 'manifest-unreadable' };
            });
          })).then(function (items) {
            return items.sort(function (a, b) {
              var ta = (a.manifest && a.manifest.created) || '', tb = (b.manifest && b.manifest.created) || '';
              return String(tb).localeCompare(String(ta));
            });
          });
        });
      }).catch(function (e) {
        if (e && (e.status === 403 || e.status === 404)) e.code = 'contents-permission';
        throw e;
      });
    }
    // Download + reassemble + verify. Caller must have Fariss's approval.
    function download(item) {
      var man = item && item.manifest ? item.manifest : validateOutboxManifest(item, item && item.sha256 ? String(item.sha256).slice(0, 16) : null);
      var out = new Uint8Array(man.size), off = 0, doneBytes = 0;
      onProgress({ phase: 'start', doneParts: 0, totalParts: man.parts.length, bytesDone: 0, bytesTotal: man.size, manifest: man });
      var chain = Promise.resolve();
      man.parts.forEach(function (pt, i) {
        chain = chain.then(function () {
          return withRetry(function () { return req('/contents/' + man.dir + '/' + pt.name, true); })
            .then(function (buf) {
              var bytes = new Uint8Array(buf);
              if (bytes.length !== pt.size) { var e = new Error('part-size-mismatch'); e.code = 'size-mismatch'; throw e; }
              out.set(bytes, off); off += bytes.length; doneBytes += bytes.length;
              onProgress({ phase: 'part', doneParts: i + 1, totalParts: man.parts.length, bytesDone: doneBytes, bytesTotal: man.size, manifest: man });
            });
        });
      });
      return chain.then(function () {
        if (off !== man.size) { var e = new Error('size-mismatch'); e.code = 'size-mismatch'; throw e; }
        return sha256Hex(out.buffer).then(function (sha) {
          if (sha !== man.sha256) { var e = new Error('hash-mismatch'); e.code = 'hash-mismatch'; throw e; }
          onProgress({ phase: 'done', doneParts: man.parts.length, totalParts: man.parts.length, bytesDone: man.size, bytesTotal: man.size, manifest: man });
          return { bytes: out, manifest: man };
        });
      });
    }
    return { list: list, download: download, configured: function () { return !!(repo && token && fetchFn); } };
  }

  // Switchable registry: Relay/Supabase adapters plug in here later
  // without touching UI or message records.
  function createTransport() {
    var adapters = {}, active = null;
    return {
      register: function (adapter) { if (adapter && adapter.name) adapters[adapter.name] = adapter; return this; },
      use: function (name) { active = adapters[name] || null; return !!active; },
      activeName: function () { return active ? active.name : null; },
      configured: function () { return !!(active && active.configured()); },
      send: function (env) {
        if (!active) return Promise.reject(new Error('no-transport'));
        return active.send(env);
      },
      poll: function (pending) {
        if (!active) return Promise.resolve([]);
        return active.poll(pending);
      },
      testConnection: function () {
        if (!active || !active.testConnection) return Promise.reject(new Error('no-transport'));
        return active.testConnection();
      }
    };
  }

  // Poll scheduler: visible panel only, exponential backoff on error.
  function createPoller(opts) {
    opts = opts || {};
    var base = opts.baseMs || 20000, max = opts.maxMs || 300000;
    var delay = base, timer = null, stopped = true, running = false;
    function schedule(ms) {
      if (stopped) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(tick, ms == null ? delay : ms);
      if (timer && timer.unref) timer.unref();
    }
    function tick() {
      if (stopped || running) return;
      if (opts.visible && !opts.visible()) { schedule(Math.min(base, 5000)); return; }
      running = true;
      Promise.resolve()
        .then(function () { return opts.poll(); })
        .then(function () { delay = base; })
        .catch(function () { delay = Math.min(max, delay * 2); })
        .then(function () { running = false; schedule(); });
    }
    return {
      start: function () { if (!stopped) { this.kick(); return; } stopped = false; delay = base; tick(); },
      stop: function () { stopped = true; if (timer) clearTimeout(timer); timer = null; },
      kick: function () { if (stopped || running) return; if (timer) clearTimeout(timer); timer = null; tick(); },
      delay: function () { return delay; }
    };
  }

  return {
    version: '5.205',
    MAX_BODY_BYTES: MAX_BODY_BYTES, MAX_FILE_BYTES: MAX_FILE_BYTES,
    fileTooLargeError: fileTooLargeError, fileLimitText: fileLimitText,
    normRepo: normRepo, safeId: safeId, issueTitle: issueTitle, idFromTitle: idFromTitle,
    encodeEnvelope: encodeEnvelope, parseReply: parseReply, redact: redact,
    createGitHubIssuesAdapter: createGitHubIssuesAdapter,
    FILE_TITLE_PREFIX: FILE_TITLE_PREFIX, FILE_CHUNK_BYTES: FILE_CHUNK_BYTES,
    planFileChunks: planFileChunks, fileManifest: fileManifest,
    base64FromBytes: base64FromBytes, sha256Hex: sha256Hex,
    fileErrorText: fileErrorText, createReferenceUploader: createReferenceUploader,
    validateOutboxManifest: validateOutboxManifest, bytesFromBase64: bytesFromBase64,
    inboxErrorText: inboxErrorText, createInboxReceiver: createInboxReceiver,
    createTransport: createTransport, createPoller: createPoller
  };
});
