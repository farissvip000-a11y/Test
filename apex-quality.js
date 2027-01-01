/* APEX 27 — quality, validation, scheduling and safety helpers (v5.149).
 * Plain script for the browser (window.ApexQuality) and Node-exportable pure
 * functions for tests. No DOM, no storage, no network: every function here is
 * deterministic given its inputs, so it can be unit-tested with node --test.
 */
(function (global) {
  'use strict';

  var DAY = 86400000;
  var MIN = 60000;

  /* ---------------- escaping / parsing ---------------- */

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Attribute values additionally escape backticks (legacy IE attribute break-out).
  function escapeAttr(s) {
    return escapeHtml(s).replace(/`/g, '&#96;');
  }

  function safeJsonParse(text, fallback) {
    if (text != null && typeof text === 'object') return text;
    if (typeof text !== 'string' || !text.trim()) return fallback === undefined ? null : fallback;
    try { return JSON.parse(text); } catch (e) { return fallback === undefined ? null : fallback; }
  }

  /* ---------------- secret redaction ---------------- */

  var SECRET_PATTERNS = [
    /((?:كلمة\s+المرور\s+(?:الجديدة|الحالية|القديمة)|رمز\s+الدخول\s+المؤقت)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مطلوبة|مطلوب|منتهية|منتهي|مهمة|مهم|قوية|ضعيفة|خاطئة|صحيحة)(?:\s|$))[^\s"',}]+/gi, // v5.193 كلمة المرور الجديدة abc123 leaked
    /AIza[0-9A-Za-z_-]{20,}/g,                       // Google API keys
    /sk-ant-[0-9A-Za-z_-]{8,}/g,                     // Anthropic
    /sk-or-[0-9A-Za-z_-]{8,}/g,                      // OpenRouter
    /sk-[0-9A-Za-z_-]{20,}/g,                        // OpenAI-style
    /gsk_[0-9A-Za-z_-]{8,}/g,                        // Groq
    /gh[pousr]_[0-9A-Za-z]{20,}/g,                   // GitHub tokens (mailbox PAT!)
    /github_pat_[0-9A-Za-z_]{20,}/g,                 // GitHub fine-grained PAT
    /eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}/g, // JWT
    /csk-[0-9A-Za-z_-]{8,}/g,                        // Cerebras
    /(Bearer\s+)[0-9A-Za-z._~+/-]{12,}/gi,
    /([?&](?:key|api_key|apikey|access_token)=)[^&\s"']+/gi,
    /((?:x-goog-api-key|api[-\s]?key|apikey|x-api-key|(?:secret|private|access)[-\s]?key)\s*[:=]\s*)[^\s"',}]+/gi, // v5.178 'api key:'/'private key:' leaked
    /("(?:apiKey|api_key|apikey|access_token|refresh_token|authorization|password|secret)"\s*:\s*")[^"]*(")/gi,
    // v5.175: Arabic-labelled secrets ('كلمة السر: …', 'المفتاح: …') and
    // bare 'password: …' leaked verbatim into logs/exports.
    /((?:كلمة\s*(?:ال)?(?:سر|مرور)|المفتاح|مفتاح\s*API|الرمز(?:\s*السري)?|رمز\s*(?:التحقق|الدخول)|كود\s*(?:التحقق|الدخول)|الرقم\s*السري|التوكن|الباسورد|السر|سرّ?ي)\s*[:=]\s*)[^\s"',}]+/gi, // v5.178 كلمة سر:/السر:/رمز الدخول
    // v5.176/v5.177: no-colon labels leaked ('الرقم السري 123456',
    // 'كلمة المرور abc123', 'الباسورد xyz789').
    /((?:كلمة\s+سر\s+(?:الواي\s*فاي|الوايفاي|wifi|البريد|الإيميل|الايميل|الحساب|البنك)|المفتاح\s+الخاص|مفتاح\s*API)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|قوية|قوي|طويلة|طويل|منتهي|منتهية|مطلوب|مطلوبة)(?:\s|$))[^\s"',}]+/gi, // v5.194 مفتاح API مهم was redacted (v5.181 leak fix) كلمة سر الواي فاي/مفتاح API leaked (before generic كلمة سر)
    /((?:الرقم\s*السري|رمز\s*(?:التحقق|الدخول)|كود\s*(?:التحقق|الدخول)|كلمة\s*(?:ال)?(?:سر|مرور)|المفتاح\s*السري|الباسورد)(?:\s+(?:هو|هي))?\s+)(?!(?:المؤقتة|مؤقتة|الجديدة|الحالية|القديمة|المؤقت|مهمة|مهم|قوية|قوي|طويلة|طويل|ضعيفة|سرية|خاصة|قصير|قصيرة|جديد|جديدة|مكون|مكوّن|الواي|الوايفاي|wifi|البريد|الإيميل|الايميل|الحساب|البنك|الخاص|انتهى|انتهت|منتهي|منتهية|خاطئ|خاطئة|مطلوب|مطلوبة)(?:\s|$))[^\s"',}]+/gi, // v5.189 رمز الدخول مطلوب was redacted
    // v5.177: 'password is hunter2' and bare 'otp/PIN 123456' leaked.
    /((?:password|passwd|passcode|secret|token|pwd)(?:\s+is\s+|\s*[:=]\s*))(?!(?:rotated|required|missing|expired|changed|updated|stored|invalid|valid|weak|strong|short|long|new|old|wrong|correct|protected|encrypted|hashed|saved|shared|leaked|compromised|reset|revoked|disabled|enabled|active|inactive)\b)[^\s\"',}]+/gi, // v5.190 secret is rotated was redacted
    /((?:verification|login|one[-\s]?time|2fa|security)\s+code\s*(?:is\s+)?[:=]?\s*)(?:\d{3,}|(?=[^\s]*\d)[^\s"',}]+)/gi, // v5.191 verification/security/one-time code abc123 leaked
    /((?:session|cookie)\s*[:=]\s*)[^\s"',}]+/gi, // v5.178 session=/cookie:
    /((?:secret|private)\s+key\s+)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.178 'secret key abc'
    /((?:pass)\s*[:=]\s*)[^\s\"',}]+/gi, // v5.178 pass: (colon only; 'pass the exam' safe)
    /((?:passwd|pwd)\s+)[^\s\"',}]+/gi, // v5.178 'passwd abc' leaked
    /((?:otp(?:\s+code)?|pin(?:\s+code)?|cvv)\s*(?:is\s+)?[:=]?\s*)(?:\d{3,}|(?=[^\s]*\d)[^\s"',}]+)/gi, // v5.191 otp abc123 leaked (digits-only)
    /((?:api[- ]?key|auth\s+token|my\s+password)\s+(?:is\s+)?)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.181 api key is leaked
    /((?:recovery|backup)\s+code\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.181 recovery/backup code leaked (concept innocent)
    /((?:session\s+id|authorization)\s*[:=]?\s*(?:bearer\s+)?)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.181 session id/authorization leaked
    /((?:wi-?fi\s+password)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.181 wifi password leaked
    /((?:(?:seed|recovery|backup)\s+phrase|mnemonic(?:\s+phrase)?)\s*(?:is\s+)?[:=]?\s*)(?!(?:explained|concept|safety|backup)\b)[a-z]+(?:\s+[a-z]+){2,}/gi, // v5.188 recovery phrase leaked
    /((?:account\s+number|رقم\s+الحساب)(?:\s+(?:هو|هي|is))?\s*[:=]?\s*)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi, // v5.181 account number/رقم الحساب leaked
    /((?:رمز|كود)\s*(?:التأكيد|التاكيد|الأمان|الامان)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|قصير|قصيرة|جديد|جديدة|طويل|طويلة|منتهي|منتهية|خاطئ|مطلوب|قوي|قوية)(?:\s|$))[^\s"',}]+/gi, // v5.191 رمز الأمان مهم was redacted
    /((?:card\s+number|رقم\s+البطاقة|iban)\s*[:=]?\s*)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi, // v5.180 card/IBAN leaked
    /((?:refresh|access|bearer|session|api)\s+token\s+)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.183 session/api token leaked
    /((?:ssh\s+key|encryption\s+key|client\s+secret)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.182 ssh/encryption/client-secret leaked
    /((?:credit\s+card|bank\s+account|passport\s+number|national\s+id)\s*(?:is\s+)?[:=]?\s*)(?!(?:is|on|in|format|required|expired|payment|failed)\b)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi, // v5.182 credit-card/passport leaked (concept innocent)
    /((?:database|admin|email|account|user)\s+password\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.182 database/admin password leaked
    /((?:رقم\s+(?:الهوية|الجواز)|رمز\s+الاسترداد)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهمة|مهم|قوية|طويلة|قصير|قصيرة|جديد|جديدة|مكون|مكوّن|مطلوب|مطلوبة)(?:\s|$))[^\s"',}]+/gi, // v5.189 رقم الهوية مطلوب was redacted
    /((?:master|signing|auth|access)\s+key\s+(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.183 master/signing/auth/access key leaked
    /((?:webhook\s+secret|security\s+answer)\s+(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.183 webhook secret/security answer leaked
    /((?:مفتاح\s+الوصول)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهمة|مهم|قوية|طويلة)(?:\s|$))[^\s"',}]+/gi, // v5.183 مفتاح الوصول leaked
    /((?:consumer|signing|api|app)\s+secret\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.184 consumer/api secret leaked
    /((?:gpg|client)\s+key\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.184 gpg/client key leaked
    /((?:db\s+password|(?:id|csrf|xsrf)\s+token)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.184 db password/id token leaked
    /((?:confirmation|access)\s+code\s*(?:is\s+)?[:=]?\s*)(?:\d{3,}|(?=[^\s]*\d)[^\s\"',}]+)/gi, // v5.184 confirmation/access code leaked
    /((?:passcode)\s*(?:is\s+)?[:=]?\s*)\d{3,}/gi, // v5.184 bare passcode leaked
    /((?:مفتاح\s+التشفير)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهمة|مهم|قوية|طويلة)(?:\s|$))[^\s"',}]+/gi, // v5.184 مفتاح التشفير leaked
    /((?:license\s+key|activation\s+code|(?:verification|reset)\s+token)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.185 license-key/activation-code leaked
    /((?:reset|auth)\s+code\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.188 auth code abc123 leaked (digits-only)
    /((?:jwt\s+secret|private\s+token|one[-\s]?time\s+password|(?:temporary|app|master)\s+password|(?:network|product|serial|cd)\s+key)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.186 jwt-secret/product-key leaked
    /((?:session|auth)\s+cookie\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.187 session/auth cookie leaked
    /((?:الرمز\s+السري|رمز\s+سري)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة)(?:\s|$))[^\s"',}]+/gi, // v5.187 الرمز السري leaked, قصير innocent
    /((?:رمز\s+المرور)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة)(?:\s|$))[^\s"',}]+/gi, // v5.186 رمز المرور leaked, قصير innocent
    /((?:كلمه\s+المرور|رقم\s+سري|مفتاح\s+سري)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة|انتهى|منتهي|خاطئ)(?:\s|$))[^\s"',}]+/gi, // v5.188 كلمه المرور/رقم سري/مفتاح سري leaked
    /((?:كود\s+سري|كلمه\s+السر|الكلمة\s+السرية|مفتاح\s+الدخول)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة|انتهى|منتهي|خاطئ|مطلوب)(?:\s|$))[^\s"',}]+/gi, // v5.189 كود سري/كلمه السر/مفتاح الدخول leaked
    /((?:بطاقة\s+ائتمان|بطاقه\s+ائتمان)(?:\s+(?:هو|هي|رقمها))?\s*[:=]?\s*)(?=[0-9 -]*\d)[0-9][0-9 -]{5,}/gi, // v5.189 بطاقة ائتمان leaked (منتهية innocent: no digits)
    /((?:secret\s+word|magic\s+word)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.189 secret/magic word leaked
    /((?:كلمة\s+(?:الدخول|دخول|العبور|عبور)|(?:ال)?عبارة\s+سرية|العبارة\s+السرية|توكن\s+(?:الدخول|الوصول)|مفتاح\s+المحفظة|عنوان\s+المحفظة)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة|انتهى|منتهي|منتهية|خاطئ|مطلوب|قوية|قوي)(?:\s|$))[^\s\"',}]+/gi, // v5.190 كلمة دخول/عبارة سرية/توكن الدخول leaked
    /((?:رقم\s+(?:الآيبان|الايبان|المحفظة)|الآيبان|الايبان)(?:\s+(?:هو|هي))?\s*[:=]?\s*)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi, // v5.190 رقم الآيبان/المحفظة leaked (مطلوب innocent)
    /((?:pass\s+phrase|passphrase)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s\"',}]+/gi, // v5.190 pass phrase leaked (concept innocent)
    /((?:كلمة\s+التحقق|كلمة\s+السر\s+المؤقتة|كلمة\s+المرور\s+المؤقتة|كلمة\s+سر\s+مؤقتة|رقم\s+التحقق|رمز\s+التفعيل|رمز\s+الاستعادة|رمز\s+OTP|كود\s+OTP|توكن)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|قصير|قصيرة|جديد|جديدة|طويل|طويلة|منتهي|منتهية|خاطئ|مطلوب|قوي|قوية|الدخول|الوصول)(?:\s|$))(?=[^\s]*\d)[^\s"',}]+/gi, // v5.191 كلمة التحقق/كلمة السر المؤقتة/توكن/رمز OTP leaked
    /((?:seed|recovery|backup)\s+phrase\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.191 seed/recovery phrase abc123 leaked (3-word only)
    /((?:password|passwd|passcode|secret|token|pwd|cookie)\s+)(?!(?:expired|required|policy|format|banner|consent)\b)(?=[^\s]*\d)[^\s"',}]+/gi, // v5.191 bare password/secret/token abc123 leaked (digit-gated)
    /((?:session[_-]?id|session)\s*[:=]?\s*)(?!(?:expired|required|policy|format|management|timeout|duration|length|count|id)\b)(?=[^\s]*\d)(?=[^\s]*[a-z])[^\s"',}]+/gi, // v5.193 session_id/session abc123 leaked (session 2024 innocent)
    /((?:رمز\s+تسجيل\s+الدخول)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|منتهي|منتهية|خاطئ|مطلوب|مطلوبة|جديد|جديدة)(?:\s|$))[^\s"',}]+/gi, // v5.193 رمز تسجيل الدخول leaked
    /((?:private[_-]?key|رمز\s+(?:الاحتياط|احتياطي))(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:required|expired|important|missing|مهم|مهمة|منتهي|منتهية|مطلوب|مطلوبة|جديد|جديدة)(?:\s|$))[^\s"',}]+/gi, // v5.194 private_key/رمز الاحتياط leaked
    /((?:(?:api|encryption|decryption|signing|access|secret|master|session|auth|ssh|gpg|client|server|device|wallet|license|product|activation|registration|root|admin|service|refresh|jwt|vault|serial|pgp|recovery|backup|deploy|release|consumer|merchant|payment|stripe|gemini|openai|supabase|firebase|aws|gcp|azure|heroku|cert|tls|ssl|hmac|nonce|iv)[_-]key|(?:otp|pin|pass|recovery|backup|verification|login|security|confirm|activation|reset|invite|auth|access|private|secret)[_-]code|seed[_-]phrase|(?:private|secret)[_-]seed|mnemonic|magic[_-]link)(?:\s+is)?\s*[:=]?\s+)(?!(?:required|expired|important|missing|rotated|invalid|valid|policy|format|management)(?:\s|$))[^\s"',}]+/gi, // v5.198 decryption/client/license _key, login/security _code, seed_phrase/mnemonic/magic_link leaked
    /((?:^|\s)سر\s+)(?=[^\s]*\d)[^\s"',}]+/gi // v5.189 bare سر abc123 leaked (السر مهم innocent)
  ];

  function secretValues(keys) {
    var out = [];
    if (!keys) return out;
    var list = Array.isArray(keys) ? keys : (typeof keys === 'object' ? Object.values(keys) : [keys]);
    list.forEach(function (k) {
      var v = typeof k === 'string' ? k : (k && typeof k === 'object' ? (k.value || k.key || '') : '');
      v = String(v || '').trim();
      if (v.length >= 4) out.push(v);
    });
    return out.sort(function (a, b) { return b.length - a.length; });
  }

  // Replace known key values and recognisable secret shapes with [REDACTED].
  // Safe to run over logs, error messages and exported text.
  function redactSecrets(text, keys) {
    var out = String(text == null ? '' : text);
    secretValues(keys).forEach(function (v) { out = out.split(v).join('[REDACTED]'); });
    SECRET_PATTERNS.forEach(function (re) {
      // v5.166: for group-less patterns replace() passes (match, offset,
      // wholeString) — the old callback treated offset/string as capture
      // groups and re-emitted the ENTIRE input (secret included) whenever
      // the secret was not at position 0. Only string groups count.
      out = out.replace(re, function (m, g1, g2) {
        if (typeof g1 === 'string' && typeof g2 === 'string') return g1 + '[REDACTED]' + g2;
        if (typeof g1 === 'string') return g1 + '[REDACTED]';
        return '[REDACTED]';
      });
    });
    return out;
  }

  // v5.167: geminiKey/clientSecret/privateKey/auth survived redactDeep —
  // only the exact apiKey/token spellings were dropped from exports.
  // v5.172: camelCase mailboxToken/githubToken/apiToken survived (the
  // anchored exact spellings missed suffix forms) — a mailbox PAT field
  // could ride an export. Suffix-anchored so tokenCount/secretary survive.
  var SECRET_FIELD = /^(authorization|auth|credentials?|pin|otp|cvv|passcode|cookie|cookievalue|sessioncookie|authcookie|bearer|iban|cardnumber|card_number|csrf|xsrf)$|(?:otp|pin|cvv|verification|security|recovery|backup|auth|login|confirmation|activation)code$|(?:seedphrase|accountnumber|mnemonic|creditcard|passportnumber|nationalid|bankaccount|encryptionkey|sshkey|accesskey|authkey|masterkey|signingkey|securityanswer|secretquestion|licensekey|passphrase|recoverykey|backupkey|seedwords|mnemonicwords|secretanswer|sessionkey|databaseurl|connectionstring|(?:private|recovery|backup|secret)phrase)$|passwordhint$|(?:api[_-]?key|gemini[_-]?key|private[_-]?key|secret[_-]?key|token|secret|password|passwd|session(?:id)?)$|(?:routingnumber|sortcode|taxid|ssn|socialsecurity|driverslicense|biometric|fingerprint|faceid|voiceprint|dateofbirth|nationalinsurance|nhsnumber|medicalrecordnumber|patientid|imei|macaddress|ipaddress|phonenumber|emailaddress|homeaddress|gpscoordinates|visanumber|residencepermit)$|(?:bloodtype|diagnosis|prescription|salary|cardexpiry|mothermaidenname|placeofbirth|nationality|religion|maritalstatus|emergencycontact|insurancenumber|policynumber|studentid|employeeid|serialnumber|imsi|iccid|walletaddress|bloodpressure|medicalhistory|allergies|nextofkin|guardianname|taxnumber|vatnumber|driverlicense|branchcode|creditscore|annualincome|monthlysalary|homephone|workphone|personalemail|workemail|spousename|childrennames|height|weight|bmi|gender|age|birthdate|phone|mobile|address|city|country|zipcode|postalcode|bloodgroup|chronicdiseases|medications|surgeries|familyhistory|smokingstatus|alcoholuse|pregnancystatus|insuranceid|memberid|userid|salaryband|income|debt|loanamount|bankbalance|cardlast4|mothername|fathername|spouse|children|emergencyphone|workaddress|licensenumber|platenumber|vin|deviceserial|mac|uuid|fingerprintid|email|username|fullname|medicalrecord|nationalnumber|occupation|employer|schoolname|universityid|politicalview|sexualorientation|healthcondition|disability|religiousbelief|genderidentity|medication|criminalrecord|geneticdata|politicalaffiliation|unionmembership|mentalhealth|hivstatus|citizenship|locationhistory|browsinghistory|searchhistory|simnumber|loginhistory|callhistory|messagehistory|mobilenumber|advertisingid|biometricdata|preciselocation|wifissid|cookieid|healthdata|passwordhash|cookies|medicalrecords|diagnosishistory|labresults|prescriptions|chathistory|healthrecords|patienthistory|bloodresults|financialrecords|bankaccounts|creditcards|passwords|secrets|tokens|apikeys|privatenotes|personaldata|emailhistory|paymenthistory|orderhistory|diagnoses|treatments|vaccinations|insuranceinfo|xrayresults|scanresults|heartrate|therapynotes|counselingnotes|dnadata|gpshistory|smshistory|contactlist|phonenumbers|emailaddresses|birthcertificate|marriagecertificate|taxrecords|loanrecords|creditreport|debtrecords|investmentrecords|stockportfolio|cryptowallet|privatekeys|seedphrases|recoverycodes|backupcodes|otpcodes|pincodes|securityquestions|securityanswers|politicalviews|fertilitydata|menstrualdata|sleepdata|stepcount|calories|nutritiondata|workouthistory|trackingid|cookiedata|authdata|passwordhistory|passwordhints|secretquestions|personalnotes|diaryentries|journalentries)$|^(?:dob|race|dna|pregnancy|addiction)$|كلمة[_ ]?(?:المرور|السر)|الباسورد/i; // v5.191 bloodType/diagnosis/salary/studentId exported
  // Deep-copy a value with secret-named fields removed and string values redacted.
  function redactDeep(value, keys, depth) {
    depth = depth || 0;
    if (depth > 12) return null;
    if (typeof value === 'string') return redactSecrets(value, keys);
    if (Array.isArray(value)) return value.map(function (v) { return redactDeep(v, keys, depth + 1); });
    if (value && typeof value === 'object') {
      var out = {};
      Object.keys(value).forEach(function (k) {
        if (SECRET_FIELD.test(k)) return; // dropped entirely, never exported
        // v5.172: '__proto__' assignment set the copy's prototype and the
        // field vanished; keep it as plain data.
        Object.defineProperty(out, k, { value: redactDeep(value[k], keys, depth + 1), enumerable: true, writable: true, configurable: true });
      });
      return out;
    }
    return value;
  }


  /* ---------------- Gemini Live ephemeral tokens (round 2) ----------------
   * The long-lived API key must not travel in the WebSocket URL. When the
   * Gemini API accepts it, we mint a single-use, short-lived auth token over
   * HTTPS (key sent only in the x-goog-api-key header) and open the socket
   * with ?access_token=<token> on the Constrained v1alpha endpoint. Any
   * failure falls back to the legacy ?key= URL with a visible warning; the
   * URL itself is never logged (see redactWsUrl / redactSecrets). */

  var LIVE_WS_ENDPOINT = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
  var LIVE_WS_CONSTRAINED_ENDPOINT = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained';
  var AUTH_TOKENS_URL = 'https://generativelanguage.googleapis.com/v1alpha/auth_tokens';

  // Build the Live WebSocket URL. `auth` is {token} (preferred, ephemeral)
  // or {key} (the student's own locally configured key). No credential is
  // embedded in this file: with neither token nor key the feature is
  // disabled and null is returned, so callers must not open a socket.
  function buildLiveWsUrl(auth) {
    if (auth && auth.token) return LIVE_WS_CONSTRAINED_ENDPOINT + '?access_token=' + encodeURIComponent(auth.token);
    return null; // never put the long-lived Gemini key in a WebSocket URL
  }

  // Strip credentials from a URL/error string before it can reach a log, toast or report.
  function redactWsUrl(text, keys) {
    var out = String(text == null ? '' : text)
      .replace(/([?&](?:key|access_token)=)[^&\s"']+/gi, '$1[REDACTED]');
    return redactSecrets(out, keys);
  }

  // Mint a single-use ephemeral token. `fetchImpl` is injectable for tests.
  // Resolves to the token name string, or null when minting is unavailable.
  function fetchEphemeralToken(key, fetchImpl, nowMs) {
    var f = fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
    if (!key || !f) return Promise.resolve(null);
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    var body = {
      uses: 1,
      expire_time: new Date(now + 30 * 60000).toISOString(),
      new_session_expire_time: new Date(now + 2 * 60000).toISOString()
    };
    return f(AUTH_TOKENS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r || !r.ok) return null;
      return r.json().then(function (j) {
        var name = j && (j.name || j.token || '');
        return typeof name === 'string' && name ? name : null;
      }, function () { return null; });
    }).catch(function () { return null; });
  }

  // Resolve socket auth for one connection attempt: ephemeral token only.
  function resolveLiveAuth(key, fetchImpl) {
    if (!key) return Promise.resolve({ token: null, key: null, ephemeral: false, disabled: true, reason: 'missing_user_key' });
    return fetchEphemeralToken(key, fetchImpl).then(function (token) {
      return token ? { token: token, ephemeral: true, disabled: false } : { token: null, key: null, ephemeral: false, disabled: true, reason: 'ephemeral_unavailable' };
    });
  }

  /* ---------------- exam questions ---------------- */

  var DIFFS = ['easy', 'medium', 'hard'];
  var QTYPES = ['mcq', 'tf', 'short', 'blank'];

  function normDiff(d) {
    if (d === 1 || d === '1') return 'easy';
    if (d === 2 || d === '2') return 'medium';
    if (d === 3 || d === '3' || d === 4 || d === '4') return 'hard';
    var s = String(d || '').trim().toLowerCase();
    if (DIFFS.indexOf(s) >= 0) return s;
    // v5.174: Arabic difficulty labels ('سهل/متوسط/صعب') and common
    // English synonyms from imported banks were rejected as missing.
    var syn = { 'سهل': 'easy', 'بسيط': 'easy', 'مبتدئ': 'easy', beginner: 'easy', basic: 'easy',
      'متوسط': 'medium', intermediate: 'medium', moderate: 'medium',
      'صعب': 'hard', 'متقدم': 'hard', advanced: 'hard', difficult: 'hard' };
    return Object.prototype.hasOwnProperty.call(syn, s) ? syn[s] : null;
  }
  function qText(q) { return String((q && (q.text != null ? q.text : q.question)) || '').trim(); }
  function qTopic(q) {
    if (!q) return '';
    return String(q.topic || q.subjectName || q.subject || q.subjectId || '').trim();
  }
  function qType(q) {
    // v5.172: imported banks with type 'SHORT'/'TF' graded correct:null
    // (unknown type) though the question was well-formed.
    var t = q && typeof q.type === 'string' ? q.type.trim().toLowerCase() : '';
    if (QTYPES.indexOf(t) >= 0) return t;
    if (q && Array.isArray(q.options)) return 'mcq';
    if (q && typeof q.correct === 'boolean') return 'tf';
    return null;
  }
  // v5.169: Number(true)===1 / Number([])===0 coerced junk into a valid
  // option index — a boolean/array "correct" or answer graded as a real
  // choice. Only an integer number or integer string (Arabic digits
  // folded, imported banks) is an index.
  function intIndex(v) {
    if (typeof v === 'number') return Number.isInteger(v) ? v : null;
    if (typeof v === 'string') {
      var t = v.trim().replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
        .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
      return /^-?\d+$/.test(t) ? Number(t) : null;
    }
    return null;
  }
  // v5.174: imported banks mark the correct option by LETTER ('B', 'ب')
  // and students answer by letter; both graded wrong / rejected as
  // missing_answer_index. A single letter A-H / أ-ح is an option index.
  function optionIndex(v) {
    var n = intIndex(v);
    if (n != null) return n;
    if (typeof v !== 'string') return null;
    // v5.175: banks/students also write '(B)', '[B]', 'option B' and
    // 'الخيار ب' — all graded wrong / rejected as missing_answer_index.
    var t = v.trim().replace(/^(?:option|choice|الخيار|خيار)\s+/i, '')
      .replace(/^[\[(]\s*/, '').replace(/\s*[\])]$/, '').replace(/[.)]$/, '');
    if (/^[a-hA-H]$/.test(t)) return t.toLowerCase().charCodeAt(0) - 97;
    var ar = 'أبجدهوزح'.indexOf(t.replace('هـ', 'ه'));
    return ar >= 0 && t.length <= 2 ? ar : null;
  }
  function tfValue(v) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'string') {
      // v5.174: only 'true/false/صح/خطأ' counted — the equally standard
      // 'صحيح/خاطئ/نعم/لا/T/F/✓/✗' (and trailing punctuation) all graded
      // wrong on imported true/false banks.
      var t = v.trim().toLowerCase().replace(/[.!؟?]+$/, '').trim();
      if (['true', 't', 'yes', 'y', 'صح', 'صحيح', 'صواب', 'نعم', '✓', '✔'].indexOf(t) >= 0) return true;
      if (['false', 'f', 'no', 'n', 'خطأ', 'خطا', 'خاطئ', 'خاطيء', 'لا', '✗', '✘', '×'].indexOf(t) >= 0) return false;
    }
    return null;
  }
  function answerIndex(q) {
    if (!q) return null;
    var v = q.correct != null ? q.correct : (q.answerIndex != null ? q.answerIndex : q.correctIndex);
    if (Array.isArray(v)) return v; // multi-answer marker: caller checks length
    var n = optionIndex(v); // v5.174: letter-marked correct option
    if (n != null) return n;
    // v5.176: banks mark correct by option TEXT ('heart'); it graded
    // wrong and validation rejected the import as missing_answer_index.
    if (typeof v === 'string' && Array.isArray(q.options)) {
      var want = answerNorm(v);
      for (var i = 0; i < q.options.length; i++) if (want && answerNorm(q.options[i]) === want) return i;
    }
    return null;
  }

  /* validateExamQuestion(q, opts?) -> { valid, errors:[{code,message}], warnings:[...] }
   * opts: { requireExplanation=true, requireTopic=true, requireDifficulty=true }
   * Structural problems are errors. With require* false the matching check is
   * downgraded to a warning (used by the legacy TXT import, whose format makes
   * explanation/difficulty optional). */
  function validateExamQuestion(q, opts) {
    opts = opts || {};
    var errors = [], warnings = [];
    var err = function (code, message) { errors.push({ code: code, message: message }); };
    var warn = function (code, message) { warnings.push({ code: code, message: message }); };
    var req = function (flag, code, message) { (opts[flag] === false ? warn : err)(code, message); };

    if (!q || typeof q !== 'object' || Array.isArray(q)) {
      err('not_object', 'Question must be an object.');
      return { valid: false, errors: errors, warnings: warnings };
    }
    var text = qText(q);
    if (text.length < 3) err('missing_text', 'Question text is missing or too short.');
    var type = qType(q);
    if (!type) err('unknown_type', 'Question type must be one of: ' + QTYPES.join(', ') + '.');

    if (type === 'mcq') {
      var optsArr = Array.isArray(q.options) ? q.options.map(function (o) { return String(o == null ? '' : o).trim(); }) : null;
      if (!optsArr) err('missing_options', 'Multiple-choice question needs an options array.');
      else {
        if (optsArr.length < 2) err('too_few_options', 'Multiple-choice question needs at least 2 options.');
        if (optsArr.some(function (o) { return !o; })) err('empty_option', 'Every option must be non-empty.');
        // v5.170: plain {} made option 'constructor' a false duplicate
        // (inherited member) and repair dropped it as a twin.
        var seen = Object.create(null);
        // v5.174: 'القلب' vs 'قلب' and 'Café' vs 'cafe' passed as distinct
        // options — two identical answers, one marked wrong. Compare on
        // the same normalised form grading uses.
        optsArr.forEach(function (o) { var k = answerNorm(o); if (k && seen[k]) err('duplicate_option', 'Options must be distinct: "' + o + '" repeats.'); seen[k] = true; });
        var ai = answerIndex(q);
        if (Array.isArray(ai)) {
          if (ai.length !== 1) err('not_single_answer', 'Single-answer question must mark exactly one correct option.');
          else ai = optionIndex(ai[0]); // v5.172: [true] validated as index 1 but gradeOne rejected it; v5.174 letters count
        }
        if (ai == null || !Number.isInteger(ai)) err('missing_answer_index', 'Correct answer index is missing.');
        else if (optsArr.length && (ai < 0 || ai >= optsArr.length)) err('answer_index_out_of_range', 'Correct answer index ' + ai + ' is outside the options range.');
      }
    } else if (type === 'tf') {
      var v = q.correct != null ? q.correct : q.answer;
      // v5.172: correct:'صح' graded fine but validation rejected the import.
      if (tfValue(v) == null) err('missing_tf_answer', 'True/false question needs a boolean correct answer.');
    } else if (type === 'short') {
      var ans = (Array.isArray(q.answers) ? q.answers : (q.answer ? [q.answer] : [])).map(function (a) { return String(a || '').trim(); }).filter(Boolean);
      if (!ans.length) err('missing_answers', 'Short-answer question needs at least one accepted answer.');
    } else if (type === 'blank') {
      if (!/\[\[[^\]]+\]\]/.test(text)) err('missing_blank', 'Fill-in-the-blank text must contain at least one [[answer]].');
    }

    if (!String(q.explanation || '').trim()) req('requireExplanation', 'missing_explanation', 'Explanation is missing (students need to learn from mistakes).');
    if (!normDiff(q.difficulty)) req('requireDifficulty', 'missing_difficulty', 'Difficulty must be easy, medium or hard.');
    if (!qTopic(q)) req('requireTopic', 'missing_topic', 'Topic/subject is missing (needed for weak-topic analysis).');

    return { valid: errors.length === 0, errors: errors, warnings: warnings };
  }

  /* repairExamQuestion(q) -> { question, repairs:[string] }
   * Safe mechanical repairs only: trims, drops empty options (remapping the
   * answer index), normalises difficulty/type/aliases, defaults topic.
   * Never invents an explanation or an answer. */
  function repairExamQuestion(q) {
    var repairs = [];
    if (!q || typeof q !== 'object') return { question: null, repairs: ['not an object'] };
    var out = {};
    // v5.172: a '__proto__' key set the repaired question's prototype.
    Object.keys(q).forEach(function (k) { Object.defineProperty(out, k, { value: q[k], enumerable: true, writable: true, configurable: true }); });
    out.type = qType(q) || q.type;
    if (out.type !== q.type && out.type) repairs.push('inferred type "' + out.type + '"');
    out.text = qText(q);
    if (out.text !== q.text) repairs.push('normalised question text');
    var d = normDiff(q.difficulty);
    if (!d) { out.difficulty = 'medium'; repairs.push('defaulted difficulty to medium'); } else out.difficulty = d;
    if (!qTopic(q)) { out.topic = 'general'; repairs.push('defaulted topic to general'); }
    else if (!out.topic) out.topic = qTopic(q);
    out.explanation = String(q.explanation || '').trim();
    if (out.type === 'mcq' && Array.isArray(q.options)) {
      var ai = answerIndex(q);
      if (Array.isArray(ai) && ai.length === 1) ai = optionIndex(ai[0]); // v5.172: [true] -> 1; v5.174: ['B'] -> 1
      var kept = [], alias = {}, seenOpt = Object.create(null); // v5.170: 'constructor' option
      q.options.forEach(function (o, i) {
        var s = String(o == null ? '' : o).trim();
        if (!s) { repairs.push('dropped empty option ' + (i + 1)); return; }
        // v5.168: duplicate options survived repair, so validateExamQuestion
        // still rejected the "repaired" question as duplicate_option and the
        // whole import item was lost. Dedupe (case-insensitive, matching the
        // validator) and alias a dropped duplicate's index to the kept twin
        // so a correct-answer pointing at the duplicate stays correct.
        var key = answerNorm(s); // v5.174: normalised twin ('القلب'/'قلب') deduped like the validator
        if (key && seenOpt[key] != null) { alias[i] = seenOpt[key]; repairs.push('dropped duplicate option ' + (i + 1)); return; }
        seenOpt[key] = kept.length; alias[i] = kept.length;
        kept.push({ s: s, i: i });
      });
      var newAi = alias[ai] != null ? alias[ai] : -1;
      if (newAi >= 0 && typeof q.correct === 'string' && optionIndex(q.correct) == null)
        repairs.push('converted correct option text to index'); // v5.176
      out.options = kept.map(function (k) { return k.s; });
      if (newAi >= 0) { if (newAi !== ai) repairs.push('remapped answer index after dropping empty options'); out.correct = newAi; }
      else if (Number.isInteger(ai)) { out.correct = ai; /* stays invalid: validation will reject */ }
    }
    if (out.type === 'tf') {
      var v = q.correct != null ? q.correct : q.answer;
      if (typeof v === 'string' && tfValue(v) != null) { out.correct = tfValue(v); repairs.push('converted true/false string to boolean'); }
    }
    return { question: out, repairs: repairs };
  }

  /* Validate a list, repairing where safe. Returns accepted questions plus a
   * per-item report so the UI can show a clear message for every rejection. */
  function validateExamQuestions(list, opts) {
    var accepted = [], rejected = [], repaired = [];
    (Array.isArray(list) ? list : []).forEach(function (q, i) {
      var first = validateExamQuestion(q, opts);
      if (first.valid) { accepted.push(q); return; }
      var r = repairExamQuestion(q);
      if (r.question) {
        var second = validateExamQuestion(r.question, opts);
        if (second.valid) { accepted.push(r.question); repaired.push({ index: i, repairs: r.repairs }); return; }
        rejected.push({ index: i, errors: second.errors, question: q });
        return;
      }
      rejected.push({ index: i, errors: first.errors, question: q });
    });
    return { accepted: accepted, rejected: rejected, repaired: repaired };
  }

  /* ---------------- scoring ---------------- */

  // Forgiving text normalisation (case, Arabic diacritics, alef/ya variants).
  function normText(s) {
    // v5.173: Latin accents were not folded, so a typed 'cafe'/'naive'
    // short answer (or WER token) mismatched 'café'/'naïve' in the source.
    return String(s == null ? '' : s).normalize('NFKC').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC') // NFC recomposes ؤ/ئ decomposed by NFD
      .replace(/[ً-ٰٟـ]/g, '')
      // v5.174: hamza seats were not folded here (search already folded
      // them), so 'مسؤول' vs typed 'مسئول' and 'رئة' vs 'ريه' mismatched.
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      // v5.168: Arabic-Indic/Persian digits were not folded, so WER counted
      // «٥» vs «5» as a substitution and a typed dose answer mismatched.
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      // v5.174: Arabic decimal separator '٠٫٥', thousands '١٬٠٠٠' and
      // percent '٥٠٪' never matched '0.5'/'1000'/'50%'; nor did the
      // thousands comma '1,000' or unit spacing '5mg' vs '5 mg'.
      .replace(/\u066B/g, '.').replace(/(\d)\u066C(?=\d)/g, '$1').replace(/\u066A/g, '%')
      .replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/(^|\s)0,(\d)/g, '$1 0.$2')
      .replace(/(^|\s)%\s*(\d+(?:\.\d+)?)/g, '$1$2 %')
      // v5.172: '0.5 mg' normalised to '0 5 mg', so a typed '0 5 mg' dose
      // graded correct. A decimal point between digits is part of the dose.
      .replace(/(\d)\.(?=\d)/g, '$1\u0001')
      .replace(/[.,;:!?؟،؛"'()[\]{}]/g, ' ').replace(/\u0001/g, '.')
      .replace(/\s+/g, ' ').trim();
  }
  function blanksOf(text) {
    var out = [], re = /\[\[([\s\S]*?)\]\]/g, m;
    while ((m = re.exec(String(text || '')))) out.push(m[1].split('|').map(function (x) { return x.trim(); }));
    return out;
  }

  // v5.173: the definite article made a correct short answer wrong —
  // accepted «القلب» vs typed «قلب» (the natural answer form) scored 0.
  // Fold a leading ال/وال per token (length-guarded so «الله»/«الذي» stay).
  var AL_KEEP = { 'الله': 1, 'الذي': 1, 'التي': 1, 'الان': 1, 'اللذان': 1, 'اللتان': 1, 'الذين': 1 };
  function answerNorm(v) {
    // v5.174: unit spacing ('5mg'='5 mg', 'b12'='b 12') lives here, not in
    // normText — there it doubled WER token counts ('w123' -> 'w 123').
    // v5.175: 'beta-blocker' vs typed 'beta blocker', en-dash ranges
    // '3–5' vs '3-5', 'µg' vs 'mcg' and '10⁹' vs '10^9' all scored 0.
    // answerNorm only (not normText) so WER token counts stay put.
    var sup = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
    // v5.177: '−5' (unicode minus), '10 percent'/'١٠ بالمئة', '½'/'1/2'
    // vs 0.5, 'α' vs alpha, 'Ca²⁺'/'x²' vs Ca2+/x2 all scored 0.
    var raw = String(v == null ? '' : v).replace(/[−–]/g, '-').replace(/مائة/g, 'مئة').replace(/مائتين|مئتين/g, 'مئتان').replace(/مائتي|مئتي/g, 'مئتا').replace(/ألفين|الفين/g, 'ألفان').replace(/مليونين/g, 'مليونان').replace(/مليارين/g, 'ملياران').replace(/اثنتي\s+عشرة/g, 'اثنا عشر') // v5.199 اثنتين/اثنتي عشرة/reverse sums scored 0 // v5.198 مئتين/مئتي ألف/ألفين وخمسمئة scored 0 // v5.190 مائة ألف/ثلاثمائة ألف scored 0
      .replace(/\u2044/g, '/').replace(/½/g, ' 0.5 ') // v5.180 1⁄2 fraction slash.replace(/¼/g, ' 0.25 ').replace(/¾/g, ' 0.75 ')
      .replace(/⅓/g, ' 0.3333 ').replace(/⅔/g, ' 0.6667 ')
      .replace(/[αβγδθλπ]/g, function (c) { return ' ' + { 'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'θ': 'theta', 'λ': 'lambda', 'π': 'pi' }[c] + ' '; }) // μ stays mc (µg)
      .replace(/\b1st\b/gi, 'first').replace(/\b2nd\b/gi, 'second').replace(/\b3rd\b/gi, 'third').replace(/\b4th\b/gi, 'fourth').replace(/\b5th\b/gi, 'fifth') // v5.178 1st/first
      .replace(/\b(type|stage|class|grade|nerve)\s+(v|x|i)\b/gi, function(m,p,r){return p+' '+{v:5,x:10,i:1}[r.toLowerCase()];}) // v5.179 type V/stage X
      .replace(/\bminus\s+(?=\d)/gi, '-') // v5.178 'minus 5' vs -5
      .replace(/(^|\s)\+(?=\d)/g, '$1') // v5.178 '+5' vs 5
      .replace(/(ملياران|مليونان|ألفان|الفان)\s+ونصف(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a) { return ' ' + ({ 'ملياران': 2500000000, 'مليونان': 2500000, 'ألفان': 2500, 'الفان': 2500 }[a]) + ' '; }) // v5.198 ملياران ونصف scored 0
      .replace(/((?:واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه])\s+و(عشرة\s+آلاف|ألفان|ألف|مليونان|مليون|ملياران|مليار)(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a, b) { var U = { 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9, 'عشر': 10, 'مئتان': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900 }; var T = { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }; var pa = function (x) { var p = x.split(/\s+و/); if (p.length === 2) return U[p[0].replace(/[ةه]$/, '')] + T[p[1]]; if (/\s+عشر$/.test(x)) return 10 + ({ 'أحد': 1, 'احد': 1, 'اثنا': 2, 'اثني': 2 }[x.split(/\s+/)[0]] || U[x.split(/\s+/)[0].replace(/[ةه]$/, '')]); return U[x] != null ? U[x] : U[x.replace(/[ةه]$/, '')]; }; var pb = function (x) { if (x === 'عشرة آلاف') return 10000; return { 'ألف': 1000, 'ألفان': 2000, 'مليون': 1000000, 'مليونان': 2000000, 'مليار': 1000000000, 'ملياران': 2000000000 }[x]; }; return ' ' + (pa(a) + pb(b)) + ' '; }) // v5.200 عشرة/خمسة وألفان/مئتان وعشرة آلاف scored 0
.replace(/(?<!و)(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(?:ألفا|الفا|ألف|الف)\s+و(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه]|خمسون|خمسين|عشر[ةه]|خمس[ةه]|واحد)(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a, b) { return ' ' + ({ 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }[a] * 1000 + { 'مئة': 100, 'مئه': 100, 'مئتان': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900, 'خمسون': 50, 'خمسين': 50, 'عشرة': 10, 'عشره': 10, 'خمسة': 5, 'خمسه': 5, 'واحد': 1 }[b]) + ' '; }) // v5.201 عشرون ألفا ومئة/خمسة scored 0
.replace(/((?:ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+ملايين|(?<!و)(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+مليونا)\s+و(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه]|خمسون|خمسين|عشر[ةه]|خمس[ةه]|واحد)(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a, b) { var U = { 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9, 'عشر': 10 }; var base = /\s+ملايين$/.test(a) ? U[a.split(/\s+/)[0].replace(/[ةه]$/, '')] * 1000000 : { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }[a.split(/\s+/)[0]] * 1000000; return ' ' + (base + { 'مئة': 100, 'مئه': 100, 'مئتان': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900, 'خمسون': 50, 'خمسين': 50, 'عشرة': 10, 'عشره': 10, 'خمسة': 5, 'خمسه': 5, 'واحد': 1 }[b]) + ' '; }) // v5.201 خمسة ملايين ومئة/عشرون مليونا ومئة scored 0
.replace(/(مئتا|مائتا|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه])\s+ألف\s+و(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه]|خمسون|خمسين|عشر[ةه]|خمس[ةه]|واحد)(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a, b) { var H = { 'مئتا': 200, 'مائتا': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900 }; return ' ' + (H[a] * 1000 + { 'مئة': 100, 'مئه': 100, 'مئتان': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900, 'خمسون': 50, 'خمسين': 50, 'عشرة': 10, 'عشره': 10, 'خمسة': 5, 'خمسه': 5, 'واحد': 1 }[b]) + ' '; }).replace(/مئتان\s+ألفا(?![؀-ۿ])/g, ' 200000 ') // v5.201 مئتا/خمسمئة ألف ومئة، مئتان ألفا scored 0
.replace(/(?<!و)(مئتان\s+وخمسون|خمسون|مئ[ةه])\s+وعشرة\s+آلاف(?!\s+و)(?![؀-ۿ])/g, function (m, a) { return ' ' + (({ 'مئتان وخمسون': 250, 'خمسون': 50, 'مئة': 100, 'مئه': 100 }[a]) + 10000) + ' '; }) // v5.201 خمسون/مئة/مئتان وخمسون وعشرة آلاف scored 0
.replace(/ألفاً(?![؀-ۿ])/g, ' 1000 ').replace(/مليوناً(?![؀-ۿ])/g, ' 1000000 ').replace(/ملياراً(?![؀-ۿ])/g, ' 1000000000 ') // v5.201 ألفاً/مليوناً/ملياراً (tanwin) scored 0
      .replace(/(مئتان|مائتان|ثلاثمئة|أربعمئة|خمسمئة|ستمئة|سبعمئة|ثمانمئة|تسعمئة|مئة|عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+و(ألفان|ألف|مليونان|مليون|ملياران|مليار)(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a, b) { var A = { 'مئة': 100, 'مئتان': 200, 'مائتان': 200, 'ثلاثمئة': 300, 'أربعمئة': 400, 'خمسمئة': 500, 'ستمئة': 600, 'سبعمئة': 700, 'ثمانمئة': 800, 'تسعمئة': 900, 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }; return ' ' + (A[a] + { 'ألف': 1000, 'ألفان': 2000, 'مليون': 1000000, 'مليونان': 2000000, 'مليار': 1000000000, 'ملياران': 2000000000 }[b]) + ' '; })
      .replace(/مليون\s+و(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(?:ألفا|الفا|ألف|الف)(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a, b) { var H = { 'مئة': 100, 'مئه': 100, 'مئتان': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900 }; var T = { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }; return ' ' + (1000000 + (H[a] + T[b]) * 1000) + ' '; }) // v5.198 مليون ومئتان وخمسون ألفا scored 0
      .replace(/(?<!و\s*)(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])\s+و(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+آلاف(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a, b) { var H = { 'مئة': 100, 'مئه': 100, 'مئتان': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900 }; var U = { 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9 }; return ' ' + ((H[a] + U[b.replace(/[ةه]$/, '')]) * 1000) + ' '; }) // v5.198 مئة وخمسة آلاف scored 0
      .replace(/(?<!و\s*)(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])\s+و(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+(ألف|الف|مليون|مليار)(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a, b, c) { var H = { 'مئة': 100, 'مئه': 100, 'مئتان': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900 }; var U = { 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9 }; return ' ' + ((H[a] + U[b.replace(/[ةه]$/, '')]) * (c === 'مليار' ? 1000000000 : c === 'مليون' ? 1000000 : 1000)) + ' '; }) // v5.198 مئة وواحد ألف scored 0
      .replace(/(?<!و\s*)(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه])\s+(ألف|الف|مليون|مليار)(?!\s+و)(?![\u0600-\u06FF])/g, function (m, a, b) { var H = { 'مئتان': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900 }; return ' ' + (H[a] * (b === 'مليار' ? 1000000000 : b === 'مليون' ? 1000000 : 1000)) + ' '; }) // v5.198 تسعمئة مليون scored 0
      .replace(/((?:ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+آلاف|(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر\s+ألفا|ملياران|مليار|مليونان|مليون|ألفان|الفان|ألف|الف|مئ[ةه]\s+(?:ألف|مليون)|مئتان\s+ألف|مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])\s+و((?:مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])(?:\s+(?:ألف|مليون))?(?:\s+و(?:(?:مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])(?:\s+و(?:(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر|(?:واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين))?|(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر|(?:واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين))?|(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر|(?:واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)(?![\u0600-\u06FF])/g, function (m, a, b) { var H = { 'مئة': 100, 'مئه': 100, 'مئتان': 200, 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900, 'ألف': 1000, 'الف': 1000, 'ألفان': 2000, 'الفان': 2000, 'مليون': 1000000, 'مليونان': 2000000, 'مليار': 1000000000, 'ملياران': 2000000000 }; var U = { 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9, 'عشر': 10, 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }; var base = H[a]; if (base == null) base = /\s+مليون$/.test(a) ? H[a.split(/\s+/)[0]] * 1000000 : /\s+ألفا?$/.test(a) ? (/\s+عشر\s/.test(a) ? (10 + U[a.split(/\s+/)[0].replace(/[ةه]$/, '').replace('احد', 'واحد').replace('أحد', 'واحد').replace('اثنا', 'اثنان').replace('اثني', 'اثنان')]) : H[a.split(/\s+/)[0]]) * 1000 : U[a.split(/\s+/)[0].replace(/[ةه]$/, '')] * 1000; var pv = function (x) { if (H[x] != null) return H[x]; if (/\s+مليون$/.test(x)) return H[x.split(/\s+/)[0]] * 1000000; if (/\s+ألف$/.test(x)) return H[x.split(/\s+/)[0]] * 1000; if (/\s+عشر$/.test(x)) return 10 + U[x.split(/\s+/)[0].replace(/[ةه]$/, '').replace('احد', 'واحد').replace('أحد', 'واحد').replace('اثنا', 'اثنان').replace('اثني', 'اثنان')]; return U[x.replace(/[ةه]$/, '')]; }; var tail = b.split(/\s+و/).reduce(function (sum, x) { return sum + pv(x); }, 0); return ' ' + (base + tail) + ' '; /* v5.196 مليار ومئة مليون/مئة مليون وخمسمئة ألف/اثنا عشر ألفا وثلاثمئة وخمسة وأربعون */ }) // v5.194 مئتان واثنا عشر/ثلاثمئة وخمسة/ألف وخمسة/ألفان وعشرة scored 0
      .replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه])\s+وثلاث[ةه]\s+أرباع/g, function (m, a) { return ' ' + (({ 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاثة': 3, 'ثلاثه': 3, 'أربعة': 4, 'اربعه': 4, 'خمسة': 5, 'خمسه': 5 }[a]) + 0.75) + ' '; }).replace(/(أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر\s+(ألفا?|الفا?|مليونا?|مليارا?)(?![\u0600-\u06FF])/g, function (m, a, b) { return ' ' + (({ 'أحد': 11, 'احد': 11, 'اثنا': 12, 'اثني': 12, 'ثلاثة': 13, 'ثلاثه': 13, 'أربعة': 14, 'اربعه': 14, 'خمسة': 15, 'خمسه': 15, 'ستة': 16, 'سته': 16, 'سبعة': 17, 'سبعه': 17, 'ثمانية': 18, 'ثمانيه': 18, 'تسعة': 19, 'تسعه': 19 }[a]) * (/مليار/.test(b) ? 1000000000 : /مليون/.test(b) ? 1000000 : 1000)) + ' '; }).replace(/مليونان\s+ونصف|مليونين\s+ونصف/g, ' 2500000 ').replace(/مليار\s+ونصف/g, ' 1500000000 ').replace(/مليون\s+ونصف/g, ' 1500000 ').replace(/مئتان\s+ألف(?![\u0600-\u06FF])/g, ' 200000 ').replace(/مئتا\s+مليار|مائتا\s+مليار/g, ' 200000000000 ').replace(/مئ[ةه]\s+مليار/g, ' 100000000000 ').replace(/(خمسمئ[ةه]|أربعمئ[ةه]|ثلاثمئ[ةه])\s+مليون/g, function (m, a) { return ' ' + ({ 'خمسمئة': 500, 'خمسمئه': 500, 'أربعمئة': 400, 'أربعمئه': 400, 'ثلاثمئة': 300, 'ثلاثمئه': 300 }[a] * 1000000) + ' '; }).replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+تريليونات/g, function (m, a) { return ' ' + ({ 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9, 'عشر': 10 }[a.replace(/[ةه]$/, '')] * 1000000000000) + ' '; }).replace(/تريليونان|تريليونين|تريليونا(?![\u0600-\u06FF])/g, ' 2000000000000 ').replace(/تريليون/g, ' 1000000000000 ').replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(?:ألفا|الفا)(?![\u0600-\u06FF])/g, function (m, a, b) { var A = { 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9 }[a.replace(/[ةه]$/, '')]; var B = { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }[b]; return ' ' + ((A + B) * 1000) + ' '; }).replace(/مئتان\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(?:ألفا|الفا)(?![\u0600-\u06FF])/g, function (m, b) { return ' ' + ((200 + { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }[b]) * 1000) + ' '; }).replace(/(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(ألفا|الفا|ألف|الف|مليونا|مليارا)(?![\u0600-\u06FF])/g, function (m, a, b) { var T = { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }[a]; return ' ' + (T * (b === 'مليونا' ? 1000000 : b === 'مليارا' ? 1000000000 : 1000)) + ' '; }).replace(/(مئ[ةه]|ألف|الف)\s+و(أحد|احد|اثنا|اثني)\s+عشر/g, function (m, a, b) { return ' ' + ((/مئ/.test(a) ? 100 : 1000) + (/أحد|احد/.test(b) ? 11 : 12)) + ' '; }).replace(/ثلاث[ةه]\s+[أا]رباع/g, ' 0.75 ').replace(/أحد\s+عشر|احد\s+عشر/g, ' 11 ').replace(/اثنا\s+عشر|اثني\s+عشر|اثنا\s+عشره/g, ' 12 ').replace(/ثلاث[ةه]\s+عشر/g, ' 13 ').replace(/أربع[ةه]\s+عشر|اربعه\s+عشر/g, ' 14 ').replace(/خمس[ةه]\s+عشر/g, ' 15 ').replace(/ست[ةه]\s+عشر/g, ' 16 ').replace(/سبع[ةه]\s+عشر/g, ' 17 ').replace(/ثماني[ةه]\s+عشر|ثمانيه\s+عشر/g, ' 18 ').replace(/تسع[ةه]\s+عشر/g, ' 19 ').replace(/(مئ[ةه]|مئتان|ألفان|الفان|ألف|الف)\s+و(واحد|اثنان|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)/g, function (m, a, b, c) { return ' ' + ((/مئتان/.test(a) ? 200 : /ألفان|الفان/.test(a) ? 2000 : /ألف|الف/.test(a) ? 1000 : 100) + { 'واحد': 1, 'اثنان': 2, 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9 }[b.replace(/[ةه]$/, '')] + { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }[c]) + ' '; }).replace(/ألفان|الفان|ألفين|الفين/g, ' 2000 ').replace(/واحد\s+ونصف/g, ' 1.5 ').replace(/اثنان\s+ونصف|اثنين\s+ونصف/g, ' 2.5 ').replace(/ناقص\s+(?=\d|خمس|ارب|أربع|ثلاث|اثن|واحد|ست|سبع|ثمان|تسع|عشر|مئ|ماي|ألف|الف|مليون|نصف|ربع|ثلث|صفر)/g, '-') // v5.181 اثنا عشر/ثلاثة عشر/واحد ونصف
      .replace(/(ثلاث|أربع|خمس|ست|سبع|ثماني|ثمان|تسع)\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)(?![\u0600-\u06FF])/g, function (m, a, b) { return ' ' + ({ 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'ثمان': 8, 'تسع': 9 }[a] + { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }[b]) + ' '; }).replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+أنصاف/g, function (m, a) { return ' ' + ({ 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9, 'عشر': 10 }[a.replace(/[ةه]$/, '')] / 2) + ' '; }).replace(/مئ[ةه]\s+و(أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر/g, function (m, a) { return ' ' + (100 + { 'أحد': 11, 'احد': 11, 'اثنا': 12, 'اثني': 12, 'ثلاث': 13, 'أربع': 14, 'خمس': 15, 'ست': 16, 'سبع': 17, 'ثماني': 18, 'تسع': 19 }[a.replace(/[ةه]$/, '')]) + ' '; }).replace(/(?:مئ[ةه]|100)\s+و\s*(1[1-9])(?![0-9])/g, function (m, a) { return ' ' + (100 + +a) + ' '; }) // v5.192 ثلاثة أنصاف/مئة وخمسة عشر
      .replace(/(نصف|ربع|ثلث)\s+(مليون|مليار|ألف|الف)(?![\u0600-\u06FF])/g, function (m, a, b) { return ' ' + (({ 'نصف': 0.5, 'ربع': 0.25, 'ثلث': 1 / 3 }[a]) * (b === 'مليار' ? 1000000000 : b === 'مليون' ? 1000000 : 1000)) + ' '; }).replace(/(صفر|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|\d+)\s+فاصلة\s+(?:(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|صفر|\d+))/g, function (m, a, b1, b2, b3) { var N = { 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاثة': 3, 'ثلاثه': 3, 'أربعة': 4, 'اربعه': 4, 'خمسة': 5, 'خمسه': 5, 'ستة': 6, 'سته': 6, 'سبعة': 7, 'سبعه': 7, 'ثمانية': 8, 'ثمانيه': 8, 'تسعة': 9, 'تسعه': 9, 'عشرة': 10, 'عشره': 10, 'صفر': 0 }; var T = { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90 }; var A = /^\d+$/.test(a) ? +a : N[a]; var B = b1 ? String(N[b1] + T[b2]) : (/^\d+$/.test(b3) ? b3 : String(N[b3])); return ' ' + A + '.' + B + ' '; }).replace(/ألف\s+و(ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])/g, function (m, a) { return ' ' + (1000 + { 'ثلاثمئة': 300, 'ثلاثمئه': 300, 'أربعمئة': 400, 'أربعمئه': 400, 'خمسمئة': 500, 'خمسمئه': 500, 'ستمئة': 600, 'ستمئه': 600, 'سبعمئة': 700, 'سبعمئه': 700, 'ثمانمئة': 800, 'ثمانمئه': 800, 'تسعمئة': 900, 'تسعمئه': 900, 'مئة': 100, 'مئه': 100 }[a]) + ' '; }).replace(/ستمئ[ةه]/g, ' 600 ').replace(/سبعمئ[ةه]/g, ' 700 ').replace(/ثمانمئ[ةه]/g, ' 800 ').replace(/تسعمئ[ةه]/g, ' 900 ').replace(/اثنتا\s+عشر[ةه]|إحدى\s+عشر[ةه]|احدى\s+عشر[ةه]/g, function (m) { return /اثنتا/.test(m) ? ' 12 ' : ' 11 '; }).replace(/مئ[ةه]\s+و(واحد|اثنان|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])/g, function (m, a) { return ' ' + (100 + { 'واحد': 1, 'اثنان': 2, 'ثلاثة': 3, 'ثلاثه': 3, 'أربعة': 4, 'أربعه': 4, 'خمسة': 5, 'خمسه': 5, 'ستة': 6, 'سته': 6, 'سبعة': 7, 'سبعه': 7, 'ثمانية': 8, 'ثمانيه': 8, 'تسعة': 9, 'تسعه': 9, 'عشرة': 10, 'عشره': 10 }[a]) + ' '; }) // v5.184 ستمئة/ألف وخمسمئة/مئة وواحد/اثنتا عشرة
      .replace(/(واحدة|واحده|واحد|إحدى|احدى|اثنتان|اثنتين|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|اربعه|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و\s*(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|ستون|سبعون|ثمانون|تسعون)/g, function (m, a, b) { var A = { 'واحدة': 1, 'واحده': 1, 'واحد': 1, 'إحدى': 1, 'احدى': 1, 'اثنتان': 2, 'اثنتين': 2, 'اثنان': 2, 'اثنين': 2, 'ثلاث': 3, 'أربع': 4, 'اربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9 }; var B = { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'ستون': 60, 'سبعون': 70, 'ثمانون': 80, 'تسعون': 90 }; return ' ' + ((A[a] != null ? A[a] : A[a.replace(/[ةه]$/, '')]) + B[b]) + ' '; }) // v5.182 خمسة وعشرون scored 0
      .replace(/مئ[ةه]\s+و\s*(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|ستون|سبعون|ثمانون|تسعون)/g, function (m, b) { return ' ' + (100 + { 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'ستون': 60, 'سبعون': 70, 'ثمانون': 80, 'تسعون': 90 }[b]) + ' '; }).replace(/ألف\s+ومئ[ةه]|الف\s+وميه/g, ' 1100 ').replace(/مئتان\s+و\s*خمسون|ميتان\s+وخمسون/g, ' 250 ').replace(/ثلاثمئ[ةه]/g, ' 300 ').replace(/أربعمئ[ةه]|اربعمئ[ةه]/g, ' 400 ').replace(/خمسمئ[ةه]/g, ' 500 ').replace(/ثلاث\s+عشر[ةه]/g,' 13 ').replace(/أربع\s+عشر[ةه]|اربع\s+عشر[ةه]/g,' 14 ').replace(/خمس\s+عشر[ةه]/g,' 15 ').replace(/ست\s+عشر[ةه]/g,' 16 ').replace(/سبع\s+عشر[ةه]/g,' 17 ').replace(/ثماني\s+عشر[ةه]/g,' 18 ').replace(/تسع\s+عشر[ةه]/g,' 19 ').replace(/ملياران|مليارين/g,' 2000000000 ').replace(/(?:ثلاثمئ[ةه]|ثلاث\s+مئ[ةه])\s+ألف/g,' 300000 ').replace(/300\s+ألف/g,' 300000 ').replace(/مئتا\s+ألف|مائتا\s+ألف/g,' 200000 ').replace(/ألف\s+وواحد|الف\s+وواحد/g,' 1001 ').replace(/(ثلاث|أربع|اربع|خمس|ست|سبع|ثماني|تسع)\s+مئ[ةه]/g,function(m,a){return ' '+({'ثلاث':300,'أربع':400,'اربع':400,'خمس':500,'ست':600,'سبع':700,'ثماني':800,'تسع':900}[a])+' '}).replace(/مئتا\s+مليون|مائتا\s+مليون/g,' 200000000 ').replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+ملايين/g,function(m,a){return ' '+({'ثلاث':3,'أربع':4,'خمس':5,'ست':6,'سبع':7,'ثماني':8,'تسع':9,'عشر':10}[a.replace(/[ةه]$/,'')]*1000000)+' '}).replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+مليارات/g,function(m,a){return ' '+({'ثلاث':3,'أربع':4,'خمس':5,'ست':6,'سبع':7,'ثماني':8,'تسع':9,'عشر':10}[a.replace(/[ةه]$/,'')]*1000000000)+' '}).replace(/مليارا(?![\u0600-\u06FF])|مليارين/g,' 2000000000 ').replace(/مليونا(?![\u0600-\u06FF])|مليونين/g,' 2000000 ').replace(/(400|500|600|700|800|900)\s+ألف/g,function(m,a){return ' '+(+a*1000)+' '}).replace(/مئ[ةه]\s+مليون/g,' 100000000 ').replace(/مليار/g,' 1000000000 ').replace(/مليونان|مليونين/g,' 2000000 ').replace(/مليون/g, ' 1000000 ').replace(/مئ[ةه]\s+ألف|مايه\s+الف/g, ' 100000 ').replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+آلاف/g, function (m, a) { return ' ' + ({ 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثماني': 8, 'تسع': 9, 'عشر': 10 }[a.replace(/[ةه]$/, '')] * 1000) + ' '; }) // v5.182 مئتان وخمسون/ثلاثمئة/مليون
      .replace(/(\d+)\s+(?:ألفا|الفا)(?![\u0600-\u06FF])/g, function (m, a) { return ' ' + (+a * 1000) + ' '; }).replace(/(?:^|\s)(?:ألفا|الفا)(?![\u0600-\u06FF])/g, ' 2000 ').replace(/مئتا(?!\s+(?:مليون|مليار|ألف|تريليون))(?![\u0600-\u06FF])/g, ' 200 ').replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+و(ربع|نصف)/g, function (m, a, b) { return ' ' + (({ 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاثة': 3, 'ثلاثه': 3, 'أربعة': 4, 'اربعه': 4, 'خمسة': 5, 'خمسه': 5, 'ستة': 6, 'سته': 6, 'سبعة': 7, 'سبعه': 7, 'ثمانية': 8, 'ثمانيه': 8, 'تسعة': 9, 'تسعه': 9, 'عشرة': 10, 'عشره': 10 }[a]) + (b === 'ربع' ? 0.25 : 0.5)) + ' '; }).replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+([أا]خماس|[أا]سداس|[أا]سباع|[أا]ثمان|[أا]تساع|[أا]عشار|[أا]رباع|[أا]ثلاث)/g, function (m, a, b) { return ' ' + (Math.round({ 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاثة': 3, 'ثلاثه': 3, 'أربعة': 4, 'اربعه': 4, 'خمسة': 5, 'خمسه': 5, 'ستة': 6, 'سته': 6, 'سبعة': 7, 'سبعه': 7, 'ثمانية': 8, 'ثمانيه': 8, 'تسعة': 9, 'تسعه': 9, 'عشرة': 10, 'عشره': 10 }[a] / { 'أخماس': 5, 'أسداس': 6, 'أسباع': 7, 'أثمان': 8, 'أتساع': 9, 'أعشار': 10, 'أرباع': 4, 'أثلاث': 3 }[b.replace(/^ا/,'أ')] * 10000) / 10000) + ' '; }).replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+و(ثلثان|ثلث|سدس|ثمن)/g, function (m, a, b) { return ' ' + (Math.round(({ 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاثة': 3, 'ثلاثه': 3, 'أربعة': 4, 'اربعه': 4, 'خمسة': 5, 'خمسه': 5, 'ستة': 6, 'سته': 6, 'سبعة': 7, 'سبعه': 7, 'ثمانية': 8, 'ثمانيه': 8, 'تسعة': 9, 'تسعه': 9, 'عشرة': 10, 'عشره': 10 }[a] + { 'ثلثان': 0.6667, 'ثلث': 0.3333, 'سدس': 0.1667, 'ثمن': 0.125 }[b]) * 10000) / 10000) + ' '; }).replace(/(\d+)\s+و(نصف|ربع)/g, function (m, a, b) { return ' ' + (+a + (b === 'ربع' ? 0.25 : 0.5)) + ' '; }).replace(/(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين|مئة|مئه)\s+و(نصف|ربع)/g, function (m, a, b) { return ' ' + ({ 'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'اربعون': 40, 'خمسون': 50, 'خمسين': 50, 'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90, 'مئة': 100, 'مئه': 100 }[a] + (b === 'ربع' ? 0.25 : 0.5)) + ' '; }).replace(/سالب\s+(?=\d|خمس|ارب|أربع|ثلاث|اثن|واحد|ست|سبع|ثمان|تسع|عشر|مئ|ماي|ألف|الف|مليون|نصف|ربع|ثلث|صفر)/g, '-').replace(/زائد\s+(?=\d|خمس|ارب|أربع|ثلاث|اثن|واحد|ست|سبع|ثمان|تسع|عشر|مئ|ماي|ألف|الف|مليون|نصف|ربع|ثلث|صفر)/g, '') // v5.190 سالب مائة/نصف scored 0
      .replace(/ثنائي\s+الجانب|ثنايي\s+الجانب/g, ' bilateral ').replace(/أحادي\s+الجانب|احادي\s+الجانب/g, ' unilateral ').replace(/في\s+نفس\s+الجانب|نفس\s+الجانب/g, ' ipsilateral ').replace(/في\s+الجانب\s+المقابل|الجانب\s+المقابل/g, ' contralateral ') // v5.184 في نفس الجانب // v5.183 نفس الجانب/الجانب المقابل
      .replace(/مليمتر\s+زئبق/g, ' mmhg ').replace(/مليلتر/g, ' ml ').replace(/نانومول/g, ' nmol ').replace(/ميكرومول/g, ' umol ').replace(/ميكروغرام|ميكروجرام/g, ' mcg ').replace(/ملليغرام|ملليجرام|ملغ|ملجرام/g, ' mg ').replace(/ملم\s+زئبق/g, ' mmhg ').replace(/ملليلتر|ملليتر/g, ' ml ').replace(/سنتيمتر|سنتمتر/g, ' cm ').replace(/مليمتر|ملليمتر/g, ' mm ').replace(/نبض[ةه]\s+(?:بالدقيقة|في\s+الدقيقة|بالدقيقه|في\s+الدقيقه)/g, ' bpm ') // v5.181 ملليلتر/سنتيمتر/نبضة بالدقيقة
      .replace(/كجم|كغ/g, ' kg ') // v5.178 Arabic units
      .replace(/كيلوغرام|كيلوجرام/g, ' kg ').replace(/كيلومتر/g, ' km ').replace(/نانومتر/g, ' nm ').replace(/ميكرومتر/g, ' um ').replace(/مليمول/g, ' mmol ').replace(/وحد[ةه]\s+دولي[ةه]/g, ' iu ').replace(/فهرنهايت/g, ' f ').replace(/سعر[ةه]\s+حراري[ةه]/g, ' kcal ').replace(/مول(?![\u0600-\u06FF])/g, ' mol ') // v5.182 كيلوغرام/مليمول/وحدة دولية (before غرام/متر)
      .replace(/كيلوهرتز/g, ' khz ').replace(/هرتز/g, ' hz ').replace(/كيلوباسكال/g, ' kpa ').replace(/باسكال/g, ' pa ').replace(/مليغرام|مليجرام/g, ' mg ').replace(/ديسيلتر/g, ' dl ').replace(/سنتيلتر/g, ' cl ').replace(/سعر[ةه]/g, ' cal ') // v5.184 مليغرام/ديسيلتر/هرتز/باسكال/سعرة (before غرام/لتر)
      .replace(/غرام|جرام/g,' g ').replace(/لتر/g,' l ').replace(/متر/g,' m ')
      .replace(/ساعتين/g,' 2 hours ').replace(/يومين/g,' 2 days ').replace(/شهرين/g,' 2 months ').replace(/سنتين/g,' 2 years ').replace(/دقيقتين/g,' 2 minutes ')
      .replace(/أيام|ايام/g,' days ').replace(/يوم/g,' day ').replace(/ساعات/g,' hours ').replace(/ساعة|ساعه/g,' hour ')
      .replace(/دقائق|دقيقة|دقيقه/g,' minutes ').replace(/ثواني|ثانية|ثانيه/g,' seconds ').replace(/أسبوعين|اسبوعين/g,' 2 weeks ').replace(/أسابيع|اسابيع|أسبوع|اسبوع/g,' week ').replace(/شهور|أشهر|اشهر/g,' months ').replace(/شهر/g,' month ').replace(/سنوات|سنة|سنه/g,' year ') // v5.179 غرام/لتر/أيام scored 0
      .replace(/ملم/g, ' mm ').replace(/سم/g, ' cm ').replace(/([\d\u0660-\u0669\u06F0-\u06F9])\s*مل(?![\u0600-\u06FF])/g, '$1 ml ') // Arabic digit too
      .replace(/درج[ةه](?:\s+مئوي[ةه])?|مئوي[ةه]/g, ' ') // v5.178 '٣٧ درجة' vs 37°C
      .replace(/\bpercent\b/gi, '%').replace(/بالمئ[ةه]|بالمية|في\s+المئ[ةه]/g, '%')
      .replace(/(^|\s)(\d+)\/(\d+)(?=\s|$)/g, function (m, sp, a, b) {
        return +b > 0 && +b <= 20 ? sp + String(Math.round(a / b * 10000) / 10000) : m; }); // 120/80 BP untouched
    var BARE = { hour: '1 hour', day: '1 day', week: '1 week', month: '1 month', year: '1 year', minutes: '1 minute' }; if (Object.prototype.hasOwnProperty.call(BARE, raw.trim())) raw = BARE[raw.trim()]; // v5.179 ساعة vs 1 hour
    var out = normText(raw
      .replace(/([a-zA-Z])([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/g, function (m, ch, s2) { return ch + s2.split('').map(function (c) { return sup[c]; }).join(''); })
      .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/g, function (m) { return '^' + m.split('').map(function (c) { return sup[c]; }).join(''); })
      .replace(/[µμ]/g, 'mc')
      // v5.176: '3,5' (decimal comma; '1,000' thousands untouched),
      // 'mg / kg' slash spacing, '37C'/'37 degrees C' vs '37°C' scored 0.
      .replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2')
      .replace(/\s*\/\s*/g, '/')
      .replace(/°\s*/g, '').replace(/\bdegrees?\b/gi, '').replace(/\bcelsius\b/gi, 'c').replace(/\bfahrenheit\b/gi, 'f').replace(/(\d)\s*c\b/gi, '$1')) // v5.178 37 degrees/°C vs 37 (37°F keeps f)
      .replace(/[-\u2010-\u2015]/g, ' ')
      .replace(/(\d)([a-z\u0600-\u06FF%])/g, '$1 $2')
      .replace(/([a-z])(\d)/g, '$1 $2').split(' ').map(function (t) {
      // v5.174: the length guard kept 'الدم/اليد/الفم' (4 chars) unfolded,
      // so the natural typed 'دم/يد/فم' still scored wrong. Fold from 4
      // chars, with the non-article ال words kept whole.
      if (/^وال/.test(t) && t.length > 4 && !AL_KEEP[t.slice(1)]) return t.slice(3);
      if (/^ال/.test(t) && t.length > 3 && !AL_KEEP[t]) return t.slice(2);
      return t;
    }).map(function (t) { // v5.179: oedema/الأول/خمسة/37.0 scored 0
      t = t.replace(/^(\d+)\.0+$/, '$1'); if (/^-/.test(t)) { var nm = { 'واحد':'1','اثنان':'2','ثلاثه':'3','اربعه':'4','خمسه':'5','سته':'6','سبعه':'7','ثمانيه':'8','تسعه':'9','عشره':'10','عشرين':'20','ثلاثين':'30','اربعين':'40','خمسين':'50','ستين':'60','سبعين':'70','ثمانين':'80','تسعين':'90','مئه':'100','مايه':'100','الف':'1000','نصف':'0.5','ربع':'0.25','ثلث':'0.3333','سدس':'0.1667','ثمن':'0.125','صفر':'0' }[t.slice(1)]; if (nm) t = '-' + nm; } // v5.180 ناقص خمسة
      return { ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8', ix: '9', xi: '11', xii: '12',
        '1st': '1', '2nd': '2', '3rd': '3', '4th': '4', '5th': '5', '6th': '6', '7th': '7', '8th': '8', '9th': '9', '10th': '10',
        first: '1', second: '2', third: '3', fourth: '4', fifth: '5', sixth: '6', seventh: '7', eighth: '8', ninth: '9', tenth: '10',
        one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', half: '0.5', quarter: '0.25',
        'ثلث': '0.3333', 'ثلثان': '0.6667', 'خمسان': '0.4', 'سدس': '0.1667', 'ثمن': '0.125', 'نصفان': '1', 'ربعان': '0.5', 'سدسان': '0.3333', 'ثمنان': '0.25', 'صفر': '0', 'عشرون': '20', 'عشرين': '20', 'ثلاثون': '30', 'ثلاثين': '30', 'اربعون': '40', 'اربعين': '40', 'خمسون': '50', 'خمسين': '50', 'ستون': '60', 'ستين': '60', 'سبعون': '70', 'سبعين': '70', 'ثمانون': '80', 'ثمانين': '80', 'تسعون': '90', 'تسعين': '90', 'ميتان': '200', 'مايتان': '200', 'الفان': '2000', 'مايه': '100', 'مائه': '100', 'الف': '1000', 'ذكر': 'male', 'انثي': 'female', 'يمين': 'right', 'يسار': 'left', 'امامي': 'anterior', 'خلفي': 'posterior', 'علوي': 'superior', 'سفلي': 'inferior', upper: 'superior', lower: 'inferior', 'محوري': 'axial', 'سهمي': 'sagittal', 'اكليلي': 'coronal', 'مستعرض': 'transverse', 'طولي': 'longitudinal', 'مايل': 'oblique', 'عمودي': 'vertical', 'افقي': 'horizontal', 'داخلي': 'internal', 'خارجي': 'external', 'مركزي': 'central', 'محيطي': 'peripheral', 'انسي': 'medial', 'وحشي': 'lateral', 'قريب': 'proximal', 'بعيد': 'distal', 'سطحي': 'superficial', 'عميق': 'deep', 'ظهري': 'dorsal', 'بطني': 'ventral', 'راسي': 'cranial', 'ذيلي': 'caudal', 'وسطي': 'medial', 'جانبي': 'lateral', 'ايمن': 'right', 'ايسر': 'left', 'فوق': 'above', 'تحت': 'below', 'راحي': 'palmar', 'اخمصي': 'plantar', 'منقاري': 'rostral', 'اوسط': 'middle', 'ميه': '100', 'بوصه': 'inch', 'رطل': 'lb', 'اونصه': 'oz', h: 'hour', min: 'minute', s: 'second', sec: 'second', // v5.183 وسطي/جانبي/أيمن/راحي/مئة/بوصة/h/min/s
        'واحد': '1', 'اثنان': '2', 'اثنين': '2', 'اثنتان': '2', 'اثنتين': '2', 'ثلاثه': '3', 'اربعه': '4', 'خمسه': '5', 'سته': '6', 'سبعه': '7', 'ثمانيه': '8', 'تسعه': '9', 'عشره': '10',        'اول': '1', 'ثاني': '2', 'ثالث': '3', 'رابع': '4', 'خامس': '5', 'سادس': '6', 'سابع': '7', 'ثامن': '8', 'تاسع': '9', 'عاشر': '10', 'نصف': '0.5', 'ربع': '0.25',
        oedema: 'edema', haemoglobin: 'hemoglobin', tumour: 'tumor', centre: 'center', fibre: 'fiber', anaemia: 'anemia',
        leucocyte: 'leukocyte', oestrogen: 'estrogen', diarrhoea: 'diarrhea', paediatric: 'pediatric', gynaecology: 'gynecology',
        orthopaedic: 'orthopedic', foetus: 'fetus', leukaemia: 'leukemia', oesophagus: 'esophagus', aetiology: 'etiology',
        litre: 'liter', gonorrhoea: 'gonorrhea', amenorrhoea: 'amenorrhea', dysmenorrhoea: 'dysmenorrhea', bacteraemia: 'bacteremia', septicaemia: 'septicemia', hyperglycaemia: 'hyperglycemia', hypokalaemia: 'hypokalemia', hyperkalaemia: 'hyperkalemia', hypocalcaemia: 'hypocalcemia', hyponatraemia: 'hyponatremia', dyslipidaemia: 'dyslipidemia', faeces: 'feces', foetal: 'fetal', grey: 'gray', haemothorax: 'hemothorax', ischaemia: 'ischemia', anaesthetic: 'anesthetic', paediatrics: 'pediatrics', haematemesis: 'hematemesis', haemolysis: 'hemolysis', haemophilia: 'hemophilia', defence: 'defense', // v5.182 haematemesis/haemolysis/defence gonorrhoea/bacteraemia/faeces
        colour: 'color', metre: 'meter', recognise: 'recognize', favour: 'favor', haematology: 'hematology', amoeba: 'ameba', anaesthetist: 'anesthetist', diarrhoeal: 'diarrheal', dyspnoea: 'dyspnea', tachypnoea: 'tachypnea', apnoea: 'apnea', orthopnoea: 'orthopnea', haemoptysis: 'hemoptysis', melaena: 'melena', coeliac: 'celiac', caesarean: 'cesarean', manoeuvre: 'maneuver', aluminium: 'aluminum', sulphur: 'sulfur', haematuria: 'hematuria', leucopenia: 'leukopenia', ischaemic: 'ischemic', haemostasis: 'hemostasis', caecum: 'cecum', anaesthesia: 'anesthesia', // v5.180 dyspnoea/haemoptysis
        behaviour: 'behavior', organise: 'organize', utilise: 'utilize', oedematous: 'edematous', haemorrhage: 'hemorrhage', neighbour: 'neighbor', labour: 'labor', theatre: 'theater', sulphate: 'sulfate', minimise: 'minimize', maximise: 'maximize', counselling: 'counseling', travelling: 'traveling', practise: 'practice', licence: 'license', offence: 'offense', sceptic: 'skeptic', mould: 'mold', plough: 'plow', enrol: 'enroll', fulfil: 'fulfill', skilful: 'skillful', artefact: 'artifact', ageing: 'aging', judgement: 'judgment', organised: 'organized', recognised: 'recognized', hospitalised: 'hospitalized', specialised: 'specialized', utilised: 'utilized', analysed: 'analyzed', paralysed: 'paralyzed', centred: 'centered', honour: 'honor', vapour: 'vapor', rumour: 'rumor', laboured: 'labored', travelled: 'traveled', modelled: 'modeled', labelled: 'labeled', cancelled: 'canceled', fuelled: 'fueled', cheque: 'check', catalogue: 'catalog', dialogue: 'dialog', analogue: 'analog', favourite: 'favorite', flavour: 'flavor', humour: 'humor', armour: 'armor', harbour: 'harbor', endeavour: 'endeavor', glamour: 'glamor', clamour: 'clamor', haemoperitoneum: 'hemoperitoneum', calibre: 'caliber', lustre: 'luster', sombre: 'somber', spectre: 'specter', tyre: 'tire', kerb: 'curb', storey: 'story', pyjamas: 'pajamas', draught: 'draft', disc: 'disk', neighbourhood: 'neighborhood', favourable: 'favorable', colourful: 'colorful', rigour: 'rigor', vigour: 'vigor', savour: 'savor', valour: 'valor', splendour: 'splendor', smoulder: 'smolder', waggon: 'wagon', syphon: 'siphon', yoghurt: 'yogurt', moustache: 'mustache', cosy: 'cozy', likeable: 'likable', sizeable: 'sizable', unshakeable: 'unshakable', acknowledgement: 'acknowledgment', whisky: 'whiskey', doughnut: 'donut', axe: 'ax', sulphite: 'sulfite', sulphide: 'sulfide', sulphonamide: 'sulfonamide', oesophageal: 'esophageal', haematocrit: 'hematocrit', haemorrhoid: 'hemorrhoid', haemostatic: 'hemostatic', leucocytosis: 'leukocytosis', leucotriene: 'leukotriene', oestradiol: 'estradiol', oestriol: 'estriol', seborrhoea: 'seborrhea', leucorrhoea: 'leukorrhea', pyorrhoea: 'pyorrhea', galactorrhoea: 'galactorrhea', rhinorrhoea: 'rhinorrhea', otorrhoea: 'otorrhea', steatorrhoea: 'steatorrhea', menorrhoea: 'menorrhea', oligomenorrhoea: 'oligomenorrhea', polymenorrhoea: 'polymenorrhea', hypermenorrhoea: 'hypermenorrhea', hypomenorrhoea: 'hypomenorrhea', metrorrhoea: 'metrorrhea', bronchorrhoea: 'bronchorrhea', sialorrhoea: 'sialorrhea', dacryorrhoea: 'dacryorrhea', prioritise: 'prioritize', summarise: 'summarize', memorise: 'memorize', emphasise: 'emphasize', criticise: 'criticize', apologise: 'apologize', characterise: 'characterize', stabilise: 'stabilize', normalise: 'normalize', standardise: 'standardize', centralise: 'centralize', generalise: 'generalize', localise: 'localize', finalise: 'finalize', visualise: 'visualize', symbolise: 'symbolize', sympathise: 'sympathize', customise: 'customize', optimise: 'optimize', randomise: 'randomize', synchronise: 'synchronize', authorise: 'authorize', immunise: 'immunize', sterilise: 'sterilize', vaporise: 'vaporize', pressurise: 'pressurize', organisation: 'organization', hospitalisation: 'hospitalization', specialisation: 'specialization', utilisation: 'utilization', prioritisation: 'prioritization', summarisation: 'summarization', paralyse: 'paralyze', catalyse: 'catalyze', dialyse: 'dialyze', hydrolyse: 'hydrolyze', analyse: 'analyze', pretence: 'pretense', meagre: 'meager', labelling: 'labeling', marvellous: 'marvelous', traveller: 'traveler', jewellery: 'jewelry', instal: 'install', wilful: 'willful', programme: 'program', foetid: 'fetid', pyjama: 'pajama', sceptre: 'scepter', sabre: 'saber', hospitalise: 'hospitalize', realise: 'realize', characterisation: 'characterization', mineralisation: 'mineralization', ionisation: 'ionization', pasteurisation: 'pasteurization', sterilisation: 'sterilization', immunisation: 'immunization', vaporisation: 'vaporization', pressurisation: 'pressurization', centralisation: 'centralization', generalisation: 'generalization', localisation: 'localization', finalisation: 'finalization', visualisation: 'visualization', symbolisation: 'symbolization', customisation: 'customization', optimisation: 'optimization', randomisation: 'randomization', synchronisation: 'synchronization', authorisation: 'authorization', normalisation: 'normalization', standardisation: 'standardization', stabilisation: 'stabilization', memorisation: 'memorization', mineralise: 'mineralize', ionise: 'ionize', pasteurise: 'pasteurize', modelling: 'modeling', fuelling: 'fueling', cancelling: 'canceling', signalling: 'signaling', equalling: 'equaling', levelling: 'leveling', revelling: 'reveling', gruelling: 'grueling', quarrelling: 'quarreling', shovelling: 'shoveling', tunnelling: 'tunneling', channelling: 'channeling', panelling: 'paneling', pencilling: 'penciling', totalling: 'totaling', marshalling: 'marshaling', dialling: 'dialing', signalled: 'signaled', equalled: 'equaled', levelled: 'leveled', quarrelled: 'quarreled', shovelled: 'shoveled', tunnelled: 'tunneled', channelled: 'channeled', panelled: 'paneled', pencilled: 'penciled', totalled: 'totaled', marshalled: 'marshaled', dialled: 'dialed', counselled: 'counseled', modeller: 'modeler', canceller: 'canceler', signaller: 'signaler', fueller: 'fueler', enrolment: 'enrollment', fulfilment: 'fulfillment', instalment: 'installment', wilfulness: 'willfulness', skilfully: 'skillfully', speciality: 'specialty', specialities: 'specialties', cauterise: 'cauterize', cauterised: 'cauterized', cauterising: 'cauterizing', cauterisation: 'cauterization', anaesthetise: 'anesthetize', anaesthetised: 'anesthetized', anaesthetising: 'anesthetizing', anaesthetisation: 'anesthetization', woollen: 'woolen', focussed: 'focused', focussing: 'focusing', // v5.189 speciality/cauterise/anaesthetise
        anaemic: 'anemic', amoebic: 'amebic', haematoma: 'hematoma', instil: 'instill', distil: 'distill', appal: 'appall', enthral: 'enthrall', itemise: 'itemize', digitise: 'digitize', digitisation: 'digitization', plagiarise: 'plagiarize', plagiarised: 'plagiarized', vandalise: 'vandalize', marginalise: 'marginalize', marginalised: 'marginalized', marginalisation: 'marginalization', internalise: 'internalize', rationalise: 'rationalize', nationalise: 'nationalize', privatise: 'privatize', privatisation: 'privatization', modernise: 'modernize', modernisation: 'modernization', urbanise: 'urbanize', urbanisation: 'urbanization', globalise: 'globalize', globalisation: 'globalization', mechanise: 'mechanize', colonise: 'colonize', colonisation: 'colonization', civilise: 'civilize', civilisation: 'civilization', hypnotise: 'hypnotize', magnetise: 'magnetize', pulverise: 'pulverize', epitomise: 'epitomize', jeopardise: 'jeopardize', sterilised: 'sterilized', favoured: 'favored', honoured: 'honored', honours: 'honors', colours: 'colors', flavours: 'flavors', behaviours: 'behaviors', neighbours: 'neighbors', labours: 'labors', harbours: 'harbors', endeavours: 'endeavors', rumours: 'rumors', vapours: 'vapors', humours: 'humors', specialise: 'specialize', categorise: 'categorize', legalise: 'legalize', materialise: 'materialize', mobilise: 'mobilize', criticised: 'criticized', summarised: 'summarized', minimised: 'minimized', categorised: 'categorized', legalised: 'legalized', materialised: 'materialized', mobilised: 'mobilized', summarising: 'summarizing', criticising: 'criticizing', ardour: 'ardor', saviour: 'savior', sceptical: 'skeptical', apologised: 'apologized', memorised: 'memorized', immunised: 'immunized', apologising: 'apologizing', memorising: 'memorizing', immunising: 'immunizing', centralised:'centralized',finalised:'finalized',customised:'customized',authorised:'authorized',itemised:'itemized',digitised:'digitized',vandalised:'vandalized',internalised:'internalized',rationalised:'rationalized',nationalised:'nationalized',privatised:'privatized',modernised:'modernized',urbanised:'urbanized',globalised:'globalized',mechanised:'mechanized',colonised:'colonized',civilised:'civilized',hypnotised:'hypnotized',magnetised:'magnetized',pulverised:'pulverized',epitomised:'epitomized',jeopardised:'jeopardized',centralising:'centralizing',finalising:'finalizing',customising:'customizing',authorising:'authorizing',specialising:'specializing',categorising:'categorizing',legalising:'legalizing',materialising:'materializing',mobilising:'mobilizing',sterilising:'sterilizing',itemising:'itemizing',digitising:'digitizing',plagiarising:'plagiarizing',vandalising:'vandalizing',marginalising:'marginalizing',internalising:'internalizing',rationalising:'rationalizing',nationalising:'nationalizing',privatising:'privatizing',modernising:'modernizing',urbanising:'urbanizing',globalising:'globalizing',mechanising:'mechanizing',colonising:'colonizing',civilising:'civilizing',hypnotising:'hypnotizing',magnetising:'magnetizing',pulverising:'pulverizing',epitomising:'epitomizing',jeopardising:'jeopardizing',maximised:'maximized',characterised:'characterized',emphasised:'emphasized',prioritised:'prioritized',standardised:'standardized',maximising:'maximizing',characterising:'characterizing',emphasising:'emphasizing',prioritising:'prioritizing',standardising:'standardizing',minimising:'minimizing',utilising:'utilizing',hospitalising:'hospitalizing',recognising:'recognizing',organising:'organizing',maximisation:'maximization',emphasisation:'emphasization',minimisation:'minimization',utilisation:'utilization',categorisation:'categorization',legalisation:'legalization',materialisation:'materialization',mobilisation:'mobilization',itemisation:'itemization',vandalisation:'vandalization',internalisation:'internalization',rationalisation:'rationalization',nationalisation:'nationalization',mechanisation:'mechanization',magnetisation:'magnetization',pulverisation:'pulverization',realisation:'realization',epitomisation:'epitomization',jeopardisation:'jeopardization',realised:'realized',optimised:'optimized',familiarised:'familiarized',popularised:'popularized',regularised:'regularized',formalised:'formalized',normalised:'normalized',stabilised:'stabilized',visualised:'visualized',realising:'realizing',optimising:'optimizing',analysing:'analyzing',paralysing:'paralyzing',familiarising:'familiarizing',popularising:'popularizing',regularising:'regularizing',formalising:'formalizing',normalising:'normalizing',stabilising:'stabilizing',visualising:'visualizing',familiarise:'familiarize',popularise:'popularize',regularise:'regularize',formalise:'formalize', // v5.196 familiarise/popularise/regularise/formalise (mum!=mom by design) // v5.195 categorisation/realised/realising // v5.193 maximised/maximising/maximisation apologised/memorised/immunised specialise/categorise/ardour/sceptical
        // v5.190 itemise/marginalise/colours
        hours: 'hour', minutes: 'minute', seconds: 'second', days: 'day', weeks: 'week', months: 'month', years: 'year',
        increased: 'increase', increasing: 'increase', decreased: 'decrease', decreasing: 'decrease' }[t] || t;
    }).join(' ');
    // v5.177: whole-answer صح/نعم vs accepted true/yes scored 0.
    var syn = { 'صح': 'true', 'صحيح': 'true', 'صواب': 'true', 'خطا': 'false', 'خاطي': 'false', 'غلط': 'false', 'نعم': 'yes', 'لا': 'no', yeah: 'yes', yup: 'yes', nope: 'no', 'ايوه': 'yes', 'ايوة': 'yes' }; // v5.179 أيوه // v5.178 غلط/yeah/nope
    return syn[out] || out;
  }
  // v5.255 (exams team): hamza-seat variants of the same word (مسؤول/مسئول)
  // graded wrong in BOTH engines: normText folds ؤ->و and ئ->ي separately,
  // so the pair never meets. Accept when either the primary form or the
  // seat-unified form (ؤ/ئ -> ء) matches; مؤمن/مومن still matches via primary.
  function answerVariants(v) {
    var raw = String(v == null ? '' : v);
    var a = answerNorm(raw);
    var b = answerNorm(raw.replace(/ؤ/g, 'ء').replace(/ئ/g, 'ء'));
    return a === b ? [a] : [a, b];
  }
  function answerMatch(given, accepted) {
    var gv = answerVariants(given);
    if (!gv[0] && !gv[1]) return false;
    return accepted.some(function (acc) {
      var av = answerVariants(acc);
      return gv.some(function (g) { return g && av.indexOf(g) >= 0; });
    });
  }
  function gradeOne(q, answer) {
    var type = qType(q);
    if (type === 'mcq') {
      var ai = answerIndex(q); if (Array.isArray(ai)) ai = ai.length === 1 ? optionIndex(ai[0]) : null;
      var given = optionIndex(answer); // v5.174: letter answer ('B'/'ب')
      // v5.176: student answers with the option text itself ('heart').
      if (given == null && typeof answer === 'string' && Array.isArray(q.options)) {
        var gw = answerNorm(answer);
        for (var gi = 0; gi < q.options.length; gi++) if (gw && answerNorm(q.options[gi]) === gw) { given = gi; break; }
      }
      // v5.170: correct:99 with 2 options graded answer 99 correct (100%
      // on a broken imported question); an index outside the options is
      // not a choice on either side.
      var nOpts = Array.isArray(q.options) ? q.options.length : 0;
      var ok = ai != null && given != null && given === ai && ai >= 0 && (nOpts === 0 || ai < nOpts);
      return { correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    if (type === 'tf') {
      // v5.169: any non-'true' junk ('banana', 0) graded as "false", so a
      // garbage answer to a false statement scored correct. Only a real
      // true/false (incl. صح/خطأ) counts, on either side.
      var want = tfValue(q.correct != null ? q.correct : q.answer);
      var got = tfValue(answer);
      var ok2 = want != null && got != null && got === want;
      return { correct: ok2, points: ok2 ? 1 : 0, max: 1 };
    }
    if (type === 'short') {
      var accepted = (Array.isArray(q.answers) ? q.answers : [q.answer]).filter(Boolean);
      var ok3 = answerMatch(answer, accepted);
      return { correct: ok3, points: ok3 ? 1 : 0, max: 1 };
    }
    if (type === 'blank') {
      var bl = blanksOf(qText(q));
      var given = Array.isArray(answer) ? answer : [answer];
      var pts = 0;
      // v5.169: an empty alternative ([[ ]]) matched an empty answer and
      // auto-passed the blank; empty alternatives/answers never score.
      bl.forEach(function (alts, i) {
        if (answerMatch(given[i], alts)) pts++;
      });
      return { correct: bl.length > 0 && pts === bl.length, points: bl.length ? pts / bl.length : 0, max: 1 };
    }
    return { correct: null, points: 0, max: 1 };
  }

  /* scoreExam(questions, answers) — deterministic.
   * answers: map {questionId: answer} | array aligned with questions | map by index. */
  function scoreExam(questions, answers) {
    var qs = Array.isArray(questions) ? questions : [];
    var detail = qs.map(function (q, i) {
      var ans;
      if (Array.isArray(answers)) ans = answers[i];
      // v5.172: qid 'constructor'/'__proto__' read the inherited member as
      // the student's answer (detail.answer was a function/object).
      else if (answers && typeof answers === 'object') ans = q.id != null && Object.prototype.hasOwnProperty.call(answers, q.id) ? answers[q.id] : answers[i];
      var g = gradeOne(q, ans);
      return { qid: q.id != null ? q.id : i, index: i, answer: ans === undefined ? null : ans, correct: g.correct, points: g.points, max: g.max, topic: qTopic(q) || 'general' };
    });
    var score = detail.reduce(function (a, d) { return a + d.points; }, 0);
    var total = detail.reduce(function (a, d) { return a + d.max; }, 0);
    return {
      score: Math.round(score * 100) / 100,
      total: total,
      percent: total ? Math.round(1000 * score / total) / 10 : 0,
      detail: detail
    };
  }

  /* ---------------- item analysis ---------------- */

  function attemptItems(attempt) {
    // Normalise one attempt to [{qid, points(0..1), correct, topic}]
    var snap = Object.create(null); // v5.170: id '__proto__' set the prototype
    (Array.isArray(attempt.snapshot) ? attempt.snapshot : Array.isArray(attempt.questions) ? attempt.questions : []).forEach(function (q) { if (q && q.id != null) snap[q.id] = q; });
    var det = attempt.detail || attempt.items || null;
    if (Array.isArray(det)) {
      // v5.172: a null detail row threw; points:5/NaN poisoned pValue
      // (>1 / NaN). Rows are objects, points clamp to 0..1.
      return det.filter(function (d) { return d && typeof d === 'object'; }).map(function (d) {
        var q = snap[d.qid] || {};
        var pts = typeof d.points === 'number' && isFinite(d.points) ? Math.max(0, Math.min(1, d.points)) : (d.correct === true ? 1 : 0);
        return { qid: d.qid, points: pts, correct: d.correct != null ? !!d.correct : pts >= 1, topic: d.topic || qTopic(q) || 'general', text: qText(q) };
      });
    }
    if (attempt.answers && (attempt.snapshot || attempt.questions)) {
      return scoreExam(attempt.snapshot || attempt.questions, attempt.answers).detail.map(function (d) {
        return { qid: d.qid, points: d.points, correct: !!d.correct, topic: d.topic, text: '' };
      });
    }
    return [];
  }

  /* itemAnalysis(attempts) -> { items, hardest, weakTopics, nAttempts }
   * Per item: pValue = mean score (proportion correct for binary items;
   * higher = easier). discrimination = upper/lower 27% D index and a
   * point-biserial correlation, each null with `reason` when data is thin
   * (<10 attempts on the item, tiny groups, or zero variance). */
  function itemAnalysis(attempts) {
    var list = Array.isArray(attempts) ? attempts.filter(Boolean) : [];
    var perAttempt = list.map(function (a) {
      var items = attemptItems(a);
      var total = items.reduce(function (s, x) { return s + x.points; }, 0);
      return { items: items, total: total, n: items.length };
    }).filter(function (a) { return a.n > 0; });

    // v5.170: qid '__proto__'/'constructor' resolved to inherited members
    // and itemAnalysis threw reading .push of undefined.
    var byQ = Object.create(null);
    perAttempt.forEach(function (a, ai) {
      a.items.forEach(function (it) {
        var k = String(it.qid);
        if (!byQ[k]) byQ[k] = { qid: it.qid, topic: it.topic, text: it.text || '', rows: [] };
        if (!byQ[k].text && it.text) byQ[k].text = it.text;
        byQ[k].rows.push({ points: it.points, correct: it.correct, attemptTotal: a.total, restTotal: a.total - it.points, ai: ai });
      });
    });

    // Upper/lower 27% groups by attempt total (only meaningful with enough attempts).
    // v5.255 (exams team, PART 7): discrimination is due at >=10 attempts;
    // floor(0.27*10)=2 made the effective threshold 12. Minimum group 2,
    // flagged lowN when <3 so the UI can label it provisional.
    var order = perAttempt.map(function (a, i) { return i; }).sort(function (x, y) { return perAttempt[y].total - perAttempt[x].total; });
    var groupSize = Math.max(2, Math.floor(order.length * 0.27));
    var upper = {}, lower = {};
    order.slice(0, groupSize).forEach(function (i) { upper[i] = true; });
    order.slice(order.length - groupSize).forEach(function (i) { lower[i] = true; });

    var items = Object.keys(byQ).map(function (k) {
      var q = byQ[k], rows = q.rows, n = rows.length;
      var mean = rows.reduce(function (s, r) { return s + r.points; }, 0) / n;
      // v5.255 (PART 7): p-values are published only at >=10 attempts on
      // the item; below that pValue/difficultyLabel stay null with a reason
      // (correctCount and n remain visible as raw counts).
      var sufficient = n >= 10;
      var out = {
        qid: q.qid, topic: q.topic, text: q.text, n: n,
        correctCount: rows.filter(function (r) { return r.correct; }).length,
        pValue: sufficient ? Math.round(mean * 1000) / 1000 : null,
        difficultyLabel: sufficient ? (mean >= 0.8 ? 'easy' : mean >= 0.5 ? 'medium' : mean >= 0.3 ? 'hard' : 'very_hard') : null,
        discrimination: null, pointBiserial: null, reason: null, lowN: false
      };
      if (!sufficient) { out.reason = 'insufficient_data'; return out; }
      var up = rows.filter(function (r) { return upper[r.ai]; }), lo = rows.filter(function (r) { return lower[r.ai]; });
      if (up.length < 2 || lo.length < 2) { out.reason = 'insufficient_data'; return out; }
      out.lowN = groupSize < 3;
      var pu = up.reduce(function (s, r) { return s + r.points; }, 0) / up.length;
      var pl = lo.reduce(function (s, r) { return s + r.points; }, 0) / lo.length;
      out.discrimination = Math.round((pu - pl) * 1000) / 1000;
      // Corrected point-biserial: Pearson r between item points and the
      // REST score (total minus this item). v5.255: the previous form used
      // the total including the item, inflating r (part-whole correlation);
      // restTotal was already computed per row but unused.
      var mx = mean, my = rows.reduce(function (s, r) { return s + r.restTotal; }, 0) / n;
      var sxy = 0, sxx = 0, syy = 0;
      rows.forEach(function (r) { sxy += (r.points - mx) * (r.restTotal - my); sxx += (r.points - mx) * (r.points - mx); syy += (r.restTotal - my) * (r.restTotal - my); });
      if (sxx <= 0 || syy <= 0) { out.reason = 'no_variance'; return out; }
      out.pointBiserial = Math.round((sxy / Math.sqrt(sxx * syy)) * 1000) / 1000;
      return out;
    }).sort(function (a, b) { return (a.pValue == null ? 2 : a.pValue) - (b.pValue == null ? 2 : b.pValue) || b.n - a.n; });

    // Weak topics: accuracy is computed from raw points (not the gated
    // pValue), and `sufficient` requires >=10 ATTEMPTS overall — topic n
    // counts item-responses, which masked thin data (2 attempts x 5 items
    // read as n=10). Consumers must only label a topic weak when sufficient.
    var byTopic = Object.create(null); // v5.171: topic '__proto__' polluted Object.prototype (n:NaN) and vanished
    perAttempt.forEach(function (a) {
      a.items.forEach(function (it) {
        var t = it.topic || 'general';
        if (!byTopic[t]) byTopic[t] = { topic: t, n: 0, points: 0, itemSet: Object.create(null) };
        byTopic[t].n++; byTopic[t].points += it.points; byTopic[t].itemSet[String(it.qid)] = true;
      });
    });
    var weakTopics = Object.keys(byTopic).map(function (t) {
      var x = byTopic[t];
      return { topic: t, n: x.n, items: Object.keys(x.itemSet).length, attempts: perAttempt.length, sufficient: perAttempt.length >= 10, accuracy: x.n ? Math.round(1000 * x.points / x.n) / 1000 : 0 };
    }).sort(function (a, b) { return a.accuracy - b.accuracy; });

    // Hardest: only items with a published pValue (>=10 attempts).
    var hardest = items.filter(function (it) { return it.pValue != null; }).slice(0, 10);
    return { items: items, hardest: hardest, weakTopics: weakTopics, nAttempts: perAttempt.length };
  }

  /* ---------------- FSRS-6 spaced repetition (idea 31) ----------------
   * Real FSRS-6 (21 official default weights, open-spaced-repetition),
   * replacing the former FSRS-lite heuristic. Same fsrsSchedule API and
   * lossless migration: legacy fields preserved, fsrs.version=6 added. */

  var GRADE = { again: 1, hard: 2, good: 3, easy: 4 };
  function normGrade(g) {
    // v5.170: true/[]/[3] coerced to Again/Again/Good (Number(true)===1)
    // and 2.5 silently rounded, while an Arabic-digit grade ('٣') threw.
    // Only an integer 1..4 (number or digit string, Arabic folded) or a
    // grade name counts — same rule as MCQ indices (v5.169).
    if (typeof g === 'string') {
      var t = g.trim().toLowerCase();
      if (Object.prototype.hasOwnProperty.call(GRADE, t)) return GRADE[t];
      var n = intIndex(t);
      return n != null && n >= 1 && n <= 4 ? n : null;
    }
    return typeof g === 'number' && Number.isInteger(g) && g >= 1 && g <= 4 ? g : null;
  }
  function countOf(v) { // reps/lapses: finite non-negative integer or 0
    if (typeof v !== 'number' && typeof v !== 'string') return 0;
    var n = Number(v);
    return isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  function fsrsOf(card) {
    if (card && card.fsrs && typeof card.fsrs === 'object') return card.fsrs;
    if (card && (card.stability != null || card.difficulty != null)) return { stability: card.stability, difficulty: card.difficulty, state: card.state };
    return null;
  }
  // SM-2 ease (per-mille, 2500 default) -> FSRS difficulty 1..10 (2500 -> 5).
  function difficultyFromEase(ease) {
    var e = Number(ease) || 2500;
    // v5.165: imported SM-2 cards may carry float ease (2.5), not the
    // per-mille form (2500); unscaled it pinned difficulty at max 10.
    if (e > 0 && e <= 10) e = e * 1000;
    return clamp(Math.round((15 - e / 250) * 10) / 10, 1, 10);
  }
  function easeFromDifficulty(d) { return Math.round(250 * (15 - clamp(d, 1, 10))); }

  /* migrateCardToFsrs(card, now) — lossless: every legacy field is preserved;
   * FSRS fields are derived from interval/ease/state. Idempotent. */
  function migrateCardToFsrs(card, now) {
    now = now || Date.now();
    var c = {};
    Object.keys(card || {}).forEach(function (k) { c[k] = card[k]; });
    var existing = fsrsOf(c);
    if (existing && existing.stability != null && existing.difficulty != null) {
      c.fsrs = {};
      Object.keys(existing).forEach(function (k) { c.fsrs[k] = existing[k]; }); // preserve every FSRS field (idempotent)
      c.fsrs.stability = existing.stability; c.fsrs.difficulty = existing.difficulty;
      c.fsrs.state = existing.state || c.state || 'review';
      // v5.170: reps 'x' survived migration and became 'x1' after one
      // review; lapses 'banana' became NaN; an ISO lastReview made
      // elapsedDays NaN and retrievability a fake 1.
      c.fsrs.reps = countOf(existing.reps != null ? existing.reps : c.reps);
      c.fsrs.lapses = countOf(existing.lapses != null ? existing.lapses : c.lapses);
      var lr1 = timeMs(existing.lastReview != null ? existing.lastReview : c.lastReview);
      c.fsrs.lastReview = isFinite(lr1) ? lr1 : null;
      if (c.fsrs.version == null) c.fsrs.version = 6;
      return c;
    }
    var interval = Number(c.interval) || 0;
    var stability = c.state === 'review' || interval > 0 ? Math.max(0.5, interval) : 0;
    var difficulty = difficultyFromEase(c.ease);
    c.fsrs = {
      stability: stability, difficulty: difficulty,
      // v5.165: a legacy card with interval/reps but no state is a review
      // card, not new — 'new' discarded its stability growth path.
      state: c.state || (interval > 0 || countOf(c.reps) > 0 ? 'review' : 'new'),
      reps: countOf(c.reps), lapses: countOf(c.lapses),
      lastReview: isFinite(timeMs(c.lastReview)) ? timeMs(c.lastReview) : null,
      migratedAt: now, migratedFrom: 'sm2', version: 6
    };
    return c;
  }

  var FSRS6_W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
  function fsrs6Weights(opts) {
    var w = opts && Array.isArray(opts.weights) && opts.weights.length === 21 ? opts.weights.map(Number) : FSRS6_W;
    return w.every(function (x) { return isFinite(x); }) ? w : FSRS6_W;
  }
  function fsrs6Factor(w) { return Math.pow(0.9, -1 / w[20]) - 1; }
  function retrievability(elapsedDays, stability, opts) {
    var num = function (v) { return typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Number(v) : NaN; };
    var s = num(stability), e = num(elapsedDays);
    if (!isFinite(s) || s <= 0) return 0;
    if (!isFinite(e) || e < 0) e = 0;
    var w = fsrs6Weights(opts);
    return Math.pow(1 + fsrs6Factor(w) * e / s, -w[20]); // R(S,S)=0.9 exactly
  }
  // FSRS-6 interval: I = S/factor * (r^(-1/w20) - 1); r=0.9 gives I=S.
  function normRetention(r) { // v5.171: true became retention 0.97, [0.9] became 0.9
    r = typeof r === 'number' || (typeof r === 'string' && r.trim() !== '') ? Number(r) : NaN;
    return isFinite(r) && r > 0 ? clamp(r, 0.80, 0.97) : 0.90; }
  function intervalFor(stability, retention, opts) { var r = normRetention(retention); var w = fsrs6Weights(opts); return clamp(stability / fsrs6Factor(w) * (Math.pow(r, -1 / w[20]) - 1), 0.04, 36500); }
  function isLeech(card) { // v5.171: lapses '9'/true coerced; count only real numbers
    if (!card || typeof card !== 'object') return false;
    var n = function (v) { return typeof v === 'number' && isFinite(v) ? v : 0; };
    return n(card.lapses) >= 8 || !!(card.fsrs && n(card.fsrs.lapses) >= 8); }
  function buryUntilTomorrow(now) { // v5.171: junk now gave NaN buriedUntil (card never buried); 0 meant epoch
    var t = now != null && now !== '' && isFinite(timeMs(now)) ? timeMs(now) : Date.now();
    var d = new Date(t); d.setHours(24, 0, 0, 0); return d.getTime(); }
  // v5.169: imported buriedUntil as ISO string compared > ms epoch as
  // NaN, so buried cards resurfaced immediately. Parse number/Date/ISO.
  function timeMs(v) {
    if (v == null || v === '') return NaN;
    if (v instanceof Date) return v.getTime();
    var n = Number(v);
    return isFinite(n) ? n : Date.parse(String(v));
  }
  function isBuried(card, now) { return !!card && timeMs(card.buriedUntil) > (now || Date.now()); }
  /* Arabic search normalization: diacritics/tatweel removed, hamza/ya/ta
   * variants folded, Arabic-Indic digits -> ASCII. Pure + total. */
  function normalizeArabic(text) {
    // v5.173: 'cafe' never matched a 'Café' title in hybrid search.
    return String(text == null ? '' : text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC') // NFC recomposes ؤ/ئ decomposed by NFD
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .toLowerCase().trim();
  }

  /* Hybrid local search (v5.162): Arabic-normalized exact/phrase/token
   * matching + bounded fuzzy token matching (typos), ranked by field
   * weight (title > tags > body), coverage and match quality. Pure,
   * deterministic, offline. Body scan is capped so a huge textCache can
   * never stall typing; fuzzy only runs for tokens of length >= 4 and
   * edit distance is capped, keeping worst-case cost predictable. */
  function searchTokens(text) {
    return normalizeArabic(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }
  function editDistance(a, b, cap) {
    a = String(a || ''); b = String(b || '');
    cap = cap == null ? 2 : cap;
    if (Math.abs(a.length - b.length) > cap) return cap + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i; var best = cur[0];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > cap) return cap + 1;
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[b.length];
  }
  // v5.173: light stemming for search matching — 'artery' found nothing
  // in a doc titled 'Arteries' (edit distance 3 > cap) and «كلية» missed
  // «الكلى». Stem both sides; equality is a near-exact hit.
  // v5.174: Arabic broken plurals matched nothing — 'شريان' found no
  // 'الشرايين', 'وريد/عظم/عصب/غدة/طبيب' likewise (0/6 measured). Map the
  // common medical broken plurals (normalised form) to their singular.
  var BROKEN_PLURAL = { 'شرايين': 'شريان', 'رجلان': 'رجل', 'رجلين': 'رجل', 'السنه': 'لسان', 'اورده': 'وريد', 'عظام': 'عظم', 'اعصاب': 'عصب',
    'غدد': 'غده', 'اطباء': 'طبيب', 'امراض': 'مرض', 'اعضاء': 'عضو', 'انسجه': 'نسيج',
    'خلايا': 'خليه', 'ادويه': 'دواء', 'اعراض': 'عرض', 'اسباب': 'سبب', 'نتايج': 'نتيجه',
    'وظايف': 'وظيفه', 'كلي': 'كليه', 'عضل': 'عضله', 'اوعيه': 'وعاء', 'امعاء': 'معي',
    // v5.176: قلوب/عيون/أسنان… matched nothing exact (5/18 fuzzy only).
    'قلوب': 'قلب', 'عيون': 'عين', 'اسنان': 'سن', 'اضلاع': 'ضلع', 'مفاصل': 'مفصل', 'اربطه': 'رباط', 'اوتار': 'وتر', 'غضاريف': 'غضروف', 'اغشيه': 'غشاء', 'احماض': 'حمض', 'املاح': 'ملح', 'معادن': 'معدن', 'عناصر': 'عنصر', 'اكباد': 'كبد', 'ادمغه': 'دماغ', 'اذان': 'اذن', 'دهون': 'دهن', 'سوايل': 'سايل', 'ضغوط': 'ضغط', 'كليتين': 'كليه', 'كليتان': 'كليه', 'ريتين': 'ريه', 'ريتان': 'ريه', 'عينين': 'عين', 'يدين': 'يد', 'فحوصات': 'فحص', 'تحاليل': 'تحليل', 'فطريات': 'فطر', 'كسور': 'كسر', 'جروح': 'جرح', 'حروق': 'حرق', 'بكتيريا': 'بكتيري', 'اورام': 'ورم', 'مناعه': 'مناعي', 'التهابات': 'التهاب', 'تهابات': 'التهاب', 'الياف': 'ليفه', 'ياف': 'ليف', 'اجهزه': 'جهاز', 'مراحل': 'مرحله', 'مخاطر': 'خطر', 'عوامل': 'عامل', 'اسيله': 'سوال', 'مراجع': 'مرجع', 'مصادر': 'مصدر', 'رسومات': 'رسم', 'جداول': 'جدول', 'لقاحات': 'لقاح', 'بطينات': 'بطين', 'فقرات': 'فقره', 'انواع': 'نوع', 'اشكال': 'شكل', 'اسباب': 'سبب', 'محاليل': 'محلول', 'صفايح': 'صفيحه', 'تجاويف': 'تجويف', 'قنوات': 'قناه', 'فتحات': 'فتحه', 'جدران': 'جدار', 'اسطح': 'سطح', 'حواف': 'حافه', 'زوايا': 'زاويه', 'فروع': 'فرع', 'جذور': 'جذر', 'سيقان': 'ساق', 'رووس': 'راس', 'اعناق': 'عنق', 'اجسام': 'جسم', 'ذيول': 'ذيل', 'اجنحه': 'جناح', 'قرون': 'قرن', 'حبال': 'حبل', 'شرايط': 'شريط', 'اكياس': 'كيس', 'جيوب': 'جيب', 'ثقوب': 'ثقب', 'شقوق': 'شق', 'اخاديد': 'اخدود', 'نوي': 'نواه', 'شفاه': 'شفه', 'خدود': 'خد', 'جفون': 'جفن', 'رموش': 'رمش', 'حواجب': 'حاجب', 'كواحل': 'كاحل', 'معاصم': 'معصم', 'صدور': 'صدر', 'بطون': 'بطن', 'ظهور': 'ظهر', 'رقاب': 'رقبه', 'وجوه': 'وجه', 'جباه': 'جبهه', 'انوف': 'انف', 'حناجر': 'حنجره', 'اطحله': 'طحال', 'مبايض': 'مبيض', 'اثداء': 'ثدي', 'اطراف': 'طرف', 'اصابع': 'اصبع', 'اظافر': 'ظفر', 'اكتاف': 'كتف', 'اقدام': 'قدم', 'ارحام': 'رحم', 'ضلوع': 'ضلع', 'احشاء': 'حشا', 'اهداب': 'هدب', 'سموم': 'سم', 'جراثيم': 'جرثومه', 'ديدان': 'دوده', 'وجنتان': 'وجنه', 'فخذان': 'فخذ', 'ساقان': 'ساق', 'ذراعان': 'ذراع', 'ركبتان': 'ركبه', 'شفتان': 'شفه', 'خصيتان': 'خصيه', 'مبيضان': 'مبيض', 'عينان': 'عين', 'اذنان': 'اذن', 'يدان': 'يد', 'قدمان': 'قدم', 'كتفان': 'كتف', 'ثنايا': 'ثنيه', 'تلافيف': 'تلفيف', 'بطينان': 'بطين', 'اذينان': 'اذين', 'حاجبان': 'حاجب', 'جفنان': 'جفن', 'منخران': 'منخر', 'وركان': 'ورك', 'ابهامان': 'ابهام', 'فكان': 'فك', 'خدان': 'خد', 'صدغان': 'صدغ', 'كوعان': 'كوع', 'رسغان': 'رسغ', 'كاحلان': 'كاحل', 'وجنتين': 'وجنه', 'شفتين': 'شفه', 'خصيتين': 'خصيه', 'ركبتين': 'ركبه', 'فخذين': 'فخذ', 'بطينين': 'بطين', 'وركين': 'ورك', 'اشواك': 'شوكه', 'انياب': 'ناب', 'اضراس': 'ضرس', 'قواطع': 'قاطع', 'اشعار': 'شعر', 'اظلاف': 'ظلف', 'حوافر': 'حافر', 'مخالب': 'مخلب', 'مناقير': 'منقار', 'قشور': 'قشره', 'زعانف': 'زعنفه', 'خياشيم': 'خيشوم', 'ايدي': 'يد', 'ارجل': 'رجل', 'افخاذ': 'فخذ', 'كعوب': 'كعب', 'اكف': 'كف', 'مرافق': 'مرفق', 'ابطان': 'ابط', 'اباط': 'ابط', 'احبال': 'حبل', 'جماجم': 'جمجمه', 'فكوك': 'فك', 'وجنات': 'وجنه', 'مناخر': 'منخر', 'ريات': 'ريه', 'قضبان': 'قضيب', 'مهابل': 'مهبل', 'اذرع': 'ذراع', 'اشرطه': 'شريط', 'اياد': 'يد', 'اعين': 'عين', 'اذيال': 'ذيل', 'اجفان': 'جفن', 'انويه': 'نواه', 'اشفار': 'شفر', 'اصداغ': 'صدغ', 'اكواع': 'كوع', 'ارساغ': 'رسغ', 'اكواحل': 'كاحل', 'اوراك': 'ورك', 'اضلع': 'ضلع', 'اقفاص': 'قفص', 'احواض': 'حوض', 'اجساد': 'جسد', 'ارواح': 'روح', 'انفس': 'نفس', 'اكبد': 'كبد', 'اطحال': 'طحال', 'اروس': 'راس', 'ضلعان': 'ضلع', 'شريانان': 'شريان', 'وريدان': 'وريد', 'عصبان': 'عصب', 'غدتان': 'غده', 'خليتان': 'خليه', 'نسيجان': 'نسيج', 'عظمان': 'عظم', 'صمامان': 'صمام', 'قصبتان': 'قصبه', 'حويصلتان': 'حويصله', 'كبيبتان': 'كبيبه', 'ضلعين': 'ضلع', 'شريانين': 'شريان', 'وريدين': 'وريد', 'عصبين': 'عصب', 'غدتين': 'غده', 'خليتين': 'خليه', 'نسيجين': 'نسيج', 'عظمين': 'عظم', 'صمامين': 'صمام', 'قصبتين': 'قصبه', 'حويصلتين': 'حويصله', 'كبيبتين': 'كبيبه', 'اجوبه': 'جواب', 'دروس': 'درس', 'كتب': 'كتاب', 'رسوم': 'رسم', 'امثله': 'مثال', 'مرضي': 'مريض', 'طلاب': 'طالب', 'سنوات': 'سنه', 'ايام': 'يوم', 'دقايق': 'دقيقه', 'ثواني': 'ثانيه', 'اقسام': 'قسم', 'اجزاء': 'جزء' ,
    'فصول': 'فصل', 'ابواب': 'باب', 'عناوين': 'عنوان', 'وحدات': 'وحده', 'اسابيع': 'اسبوع', 'شهور': 'شهر', 'ليالي': 'ليله', 'مرات': 'مره', 'اخطاء': 'خطا', 'خصايص': 'خاصيه', 'طرق': 'طريقه', 'وسايل': 'وسيله', 'ادوات': 'اداه', 'مراكز': 'مركز', 'انابيب': 'انبوب', 'فصوص': 'فص', 'اسماء':'اسم','تمارين':'تمرين','مواضيع':'موضوع','نقاط':'نقطه','افكار':'فكره','مفاهيم':'مفهوم','قوانين':'قانون','الوان':'لون','احجام':'حجم','اوزان':'وزن','اطوال':'طول','خطوط':'خط','دواير':'دايره','روابط':'رابط','شرايح':'شريحه','قوايم':'قايمه','اوراق':'ورقه','بذور':'بذره','ثمار':'ثمره','ازهار':'زهره','جوانب':'جانب','جلود':'جلد','عروق':'عرق','مجاري':'مجري','مسالك':'مسلك','مدارس':'مدرسه','صيادله':'صيدلي','اساتذه':'استاذ','تلاميذ':'تلميذ','زملاء':'زميل','اصدقاء':'صديق','ابناء':'ابن','بنات':'بنت','نساء':'مراه','رجال':'رجل','اطفال':'طفل','علماء':'عالم','ادباء':'اديب','شعراء':'شاعر','اخوه':'اخ','شيوخ':'شيخ','قراء':'قاري','مصاعد':'مصعد','نوافذ':'نافذه','مفاتيح':'مفتاح','اقفال':'قفل','حقايب':'حقيبه','اقلام':'قلم','دفاتر':'دفتر','كراسي':'كرسي','وسايد':'وساده','اغطيه':'غطاء','احذيه':'حذاء','هواتف':'هاتف','حواسيب':'حاسوب','ازرار':'زر','اسلاك':'سلك','مصابيح':'مصباح','مراوح':'مروحه','سلالم':'سلم','سفن':'سفينه','جسور':'جسر','انهار':'نهر','بحار':'بحر','جبال':'جبل','وديان':'وادي','صحاري':'صحراء','حدايق':'حديقه','اشجار':'شجره','ورود':'ورده','فواكه':'فاكهه','ثياب':'ثوب','ملابس':'ملبس','محامون':'محامي','قضاه':'قاضي','وزراء':'وزير','روساء':'رييس','ملوك':'ملك','امراء':'امير','جنود':'جندي','ضباط':'ضابط','عمال':'عامل','تجار':'تاجر','فلاحون':'فلاح','والدون':'والد','والدات':'والده','امهات':'ام','اباء':'اب','اخوات':'اخت','اعمام':'عم','عمات':'عمه','اخوال':'خال','خالات':'خاله','اجداد':'جد','جدات':'جده','احفاد':'حفيد','ازواج':'زوج','ايتام':'يتيم','ارامل':'ارمله','اقارب':'قريب','جيران':'جار','ضيوف':'ضيف','جرحي':'جريح','قتلي':'قتيل','اسري':'اسير','فقراء':'فقير','اغنياء':'غني','اهداف':'هدف','اماكن':'مكان','اوقات':'وقت','قواعد':'قاعده','زوار':'زاير','عملاء':'عميل','زباين':'زبون','خبراء':'خبير','حكماء':'حكيم','مكاتب':'مكتب','شوارع':'شارع','خضروات':'خضار','اطعمه':'طعام','اولاد':'ولد','اسقف':'سقف','اشعه':'شعاع','سكريات':'سكر','افواه':'فم','مواد':'ماده','جزييات':'جزيء','مناطق':'منطقه','حدود':'حد','ضفاير':'ضفيره','كهوف':'كهف','تلاليف':'تلفيف','امشاط':'مشط','الواح':'لوح','اقواس':'قوس','اقنيه':'قناه','تراقي':'ترقوه','دهاليز':'دهليز','اسناخ':'سنخ','فصيصات':'فصيص','محاور':'محور','مشابك':'مشبك','سرر':'سره','برابخ':'بربخ','جزر':'جزيره','انفاق':'نفق','اعشاب':'عشبه','ثدييات':'ثدي','شعور':'شعر','سحايا':'سحاء','وروك':'ورك','ذقون':'ذقن','شرجيات':'شرج','بواسير':'باسور','فتوق':'فتق','قروح':'قرحه','التواءات':'التواء','ندوب':'ندبه','بثور':'بثره','دمامل':'دمل','ثاليل':'ثولول' // v5.201 ثدييات/شعور/سحايا/بواسير/فتوق/ثآليل // v5.198 حكماء/مكاتب/شوارع/أولاد // v5.196 أهداف/أماكن/زوار/عملاء // v5.195 أعمام/عمات/أجداد/جيران // v5.194 والدات/أمهات/آباء/أخوات (v5.193 والدون) والدون محامون/قضاة/وزراء/جنود مدارس/صيادلة/نوافذ/سفن
    // v5.190 اسماء/تمارين/مواضيع/نقاط
  }; // v5.188 أجوبة/دروس/كتب/مرضى/سنوات
  var BP_SING = {}; Object.keys(BROKEN_PLURAL).forEach(function (k) { BP_SING[BROKEN_PLURAL[k]] = 1; });
  function stemSearchTok(t) {
    if (/^[\u0600-\u06FF]+$/.test(t)) {
      // v5.176: 'السن' kept its article (2-char remainder) so أسنان missed.
      var a = t.replace(/^(وال|فال|بال|كال|لل|ال)/, function (m) { var r = t.slice(m.length); return BROKEN_PLURAL[t] ? m : (r.length >= 3 || BP_SING[r] || BROKEN_PLURAL[r] ? '' : m); });
      if (BROKEN_PLURAL[a]) a = BROKEN_PLURAL[a];
      // v5.177: one suffix pass left خلايا->خليه vs خليه->خلي and
      // هرمونات->هرمون vs هرمون->هرم unmatched (3/12). Strip to fixpoint.
      for (var i = 0; i < 3; i++) { var b = a.replace(/(ات|ون|ين|ها|هم|هن|ه)$/, function (m) { return a.length - m.length >= 3 ? '' : m; }); if (b === a) break; a = BROKEN_PLURAL[b] || b; }
      return a;
    }
    if (t.length > 4 && /ies$/.test(t)) return t.slice(0, -3) + 'y';
    if (/(s|x|z|ch|sh)es$/.test(t)) return t.slice(0, -2);
    if (t.length > 3 && /s$/.test(t) && !/ss$/.test(t)) return t.slice(0, -1);
    return t;
  }
  function fuzzyTokenScore(qTok, tok) {
    if (!qTok || !tok) return 0;
    if (tok === qTok) return 1;
    if (stemSearchTok(qTok) === stemSearchTok(tok)) return 0.9;
    if (qTok.length >= 3 && tok.indexOf(qTok) === 0) return 0.8;
    if (qTok.length >= 4 && tok.indexOf(qTok) >= 0) return 0.65;
    if (qTok.length < 4) return 0;
    // v5.168: cap was 1 below length 6, so the promised transposition cover
    // never applied to 5-letter medical words ('heart' vs 'haert' scored 0).
    var cap = qTok.length >= 5 ? 2 : 1; // 2 also covers letter transpositions
    var d = editDistance(qTok, tok, cap);
    return d <= cap ? (d === 1 ? 0.55 : 0.4) : 0;
  }
  /* hybridSearch(items, query, opts) -> [{item, score, matched, fuzzy}]
   * opts: {limit, title(item), tags(item), body(item), maxBodyChars}.
   * Defaults read name/title, tags, textCache/text/body fields. An item
   * must match at least one query token (exact, prefix, substring or
   * fuzzy); ranking favours title hits, full coverage and exactness. */
  // v5.168 perf: normalised fields/tokens cached per item (WeakMap),
  // validated against the raw title/tags/body strings + getters + maxBody,
  // so a repeat search over a 2000-doc library skips re-normalising every
  // body (~380ms -> see build notes). Stale text misses the cache safely.
  var hybridCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  // Default getters defined ONCE: per-call closures broke cache identity.
  var hybridTitle = function (it) { return it && (it.name || it.title || ''); };
  var hybridTags = function (it) { return it && Array.isArray(it.tags) ? it.tags.join(' ') : ''; };
  var hybridBody = function (it) { return it && (it.textCache || it.text || it.body || ''); };
  function hybridSearch(items, query, opts) {
    opts = opts || {};
    // Dedupe + cap query tokens: repeats must not inflate score/coverage,
    // and a pasted paragraph must not turn search into an O(n*tokens) stall.
    var qToks = searchTokens(query).filter(function (t, i, a) { return a.indexOf(t) === i; }).slice(0, 12);
    if (!qToks.length || !Array.isArray(items)) return [];
    var phrase = qToks.join(' '); // deduped: repeats earn no phrase bonus
    var qStems = qToks.map(stemSearchTok); // v5.174: stem query once, not per doc token
    // v5.168: limit:0/-3 fell through `|| 100`/max(1,..) and returned a
    // hit the caller explicitly capped away (same class as searchChunks).
    if (opts.limit != null && isFinite(Number(opts.limit)) && Number(opts.limit) <= 0) return [];
    var limit = Math.max(1, Math.min(500, Math.round(Number(opts.limit)) || 100));
    var maxBody = Math.max(500, Math.min(200000, Math.round(Number(opts.maxBodyChars)) || 30000));
    var getTitle = opts.title || hybridTitle;
    var getTags = opts.tags || hybridTags;
    var getBody = opts.body || hybridBody;
    var out = [];
    items.forEach(function (item, idx) {
      if (!item || typeof item !== 'object') return;
      var rawT = String(getTitle(item) || ''), rawG = String(getTags(item) || '');
      var rawB = String(getBody(item) || '');
      var cached = hybridCache ? hybridCache.get(item) : null;
      var fields, fieldToks, fieldStems;
      if (cached && cached.t === rawT && cached.g === rawG && cached.b === rawB &&
          cached.maxBody === maxBody && cached.gt === getTitle && cached.gg === getTags && cached.gb === getBody) {
        fields = cached.fields; fieldToks = cached.fieldToks; fieldStems = cached.fieldStems;
      } else {
        fields = [
          { text: normalizeArabic(rawT), weight: 6 },
          { text: normalizeArabic(rawG), weight: 3 },
          { text: normalizeArabic(rawB.slice(0, maxBody)), weight: 1.5 }
        ];
        fieldToks = fields.map(function (f) { return f.text.split(/[^\p{L}\p{N}]+/u).filter(Boolean); });
        // v5.174: stems cached with the tokens — repeat keystroke searches
        // pay no stemming cost (first search builds them once per doc).
        fieldStems = fieldToks.map(function (toks) { return toks.map(stemSearchTok); });
        if (hybridCache) hybridCache.set(item, { t: rawT, g: rawG, b: rawB, maxBody: maxBody,
          gt: getTitle, gg: getTags, gb: getBody, fields: fields, fieldToks: fieldToks, fieldStems: fieldStems });
      }
      var score = 0, matched = 0, fuzzy = false;
      qToks.forEach(function (qt, qi) { var qtStem = qStems[qi];
        var best = 0, bestFuzzy = false;
        fields.forEach(function (f, fi) {
          if (f.text && f.text.indexOf(qt) >= 0) {
            var exact = fieldToks[fi].indexOf(qt) >= 0 ? 1 : 0.75;
            if (f.weight * exact > best) { best = f.weight * exact; bestFuzzy = false; }
            return;
          }
          // Fuzzy only when no substring hit in this field; cap token scan.
          var toks = fieldToks[fi], stems = fieldStems[fi], n = Math.min(toks.length, 4000);
          for (var i = 0; i < n; i++) {
            // v5.174: stem equality first — والاعصاب/عصب differ by 5 chars
            // (clitic + broken plural) and the length guard skipped it.
            if (stems[i] === qtStem) { if (f.weight * 0.9 > best) { best = f.weight * 0.9; bestFuzzy = false; } continue; }
            if (Math.abs(toks[i].length - qt.length) > 4) continue; // v5.173: artery/arteries differ by 2; v5.174: والشرايين/شريان differ by 4
            var fs = fuzzyTokenScore(qt, toks[i]);
            if (fs && f.weight * fs > best) { best = f.weight * fs; bestFuzzy = fs < 0.8; }
          }
        });
        if (best > 0) { matched++; score += best; if (bestFuzzy) fuzzy = true; }
      });
      if (!matched) return;
      score += (matched / qToks.length) * 4;
      if (phrase.length > 2) {
        if (fields[0].text.indexOf(phrase) >= 0) score += 5;
        else if (fields[2].text.indexOf(phrase) >= 0) score += 2;
      }
      out.push({ item: item, score: Math.round(score * 100) / 100, matched: matched, fuzzy: fuzzy, _idx: idx });
    });
    out.sort(function (a, b) { return b.score - a.score || a._idx - b._idx; });
    return out.slice(0, limit).map(function (r) { delete r._idx; return r; });
  }

  /* Search snippet + highlight (v5.163): find query tokens in the ORIGINAL
   * text despite Arabic folding (hamza/ta-marbuta/diacritics) by building a
   * normalized copy with a per-character map back to original offsets.
   * Returns {text, segments:[{text,hit}], found} — segments are plain text,
   * never HTML, so callers render <mark> safely with text nodes. Bounded:
   * scans at most maxChars (default 60k) of body text. */
  function normalizeWithMap(text) {
    var src = String(text == null ? '' : text), out = '', map = [];
    for (var i = 0; i < src.length; i++) {
      var ch = src[i], code = src.charCodeAt(i);
      if ((code >= 0x064B && code <= 0x0652) || code === 0x0670 || code === 0x0640) continue;
      if ('\u0622\u0623\u0625\u0671'.indexOf(ch) >= 0) ch = '\u0627';
      else if (ch === '\u0649') ch = '\u064A';
      else if (ch === '\u0629') ch = '\u0647';
      else if (ch === '\u0624') ch = '\u0648';
      else if (ch === '\u0626') ch = '\u064A';
      else if (code >= 0x0660 && code <= 0x0669) ch = String(code - 0x0660);
      else if (code >= 0x06F0 && code <= 0x06F9) ch = String(code - 0x06F0);
      // v5.173: fold Latin accents per char so snippet search finds
      // 'cafe' inside 'café' (map still points at the original char).
      ch = ch.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC') // NFC recomposes ؤ/ئ decomposed by NFD || ch.toLowerCase();
      for (var k = 0; k < ch.length; k++) { out += ch[k]; map.push(i); }
    }
    return { text: out, map: map };
  }
  function searchSnippet(text, query, opts) {
    opts = opts || {};
    var src = String(text == null ? '' : text);
    var maxChars = Math.max(1000, Math.min(200000, Math.round(Number(opts.maxChars)) || 60000));
    var radius = Math.max(20, Math.min(300, Math.round(Number(opts.radius)) || 90));
    var toks = searchTokens(query);
    if (!src || !toks.length) return { text: '', segments: [], found: false };
    var nm = normalizeWithMap(src.slice(0, maxChars));
    var spans = [];
    toks.forEach(function (tok) {
      // v5.174: snippet for 'شريان' found nothing inside 'الشرايين';
      // also try the broken-plural surface form of the query token.
      var variants = [tok];
      Object.keys(BROKEN_PLURAL).forEach(function (pl) {
        if (BROKEN_PLURAL[pl] === stemSearchTok(tok) && variants.indexOf(pl) < 0) variants.push(pl);
      });
      variants.forEach(function (v) {
      var from = 0, guard = 0;
      while (guard++ < 50) {
        var at = nm.text.indexOf(v, from); if (at < 0) break;
        spans.push([nm.map[at], nm.map[at + v.length - 1] + 1]);
        from = at + v.length;
      }
      });
    });
    if (!spans.length) return { text: '', segments: [], found: false };
    spans.sort(function (a, b) { return a[0] - b[0]; });
    // Best window: the excerpt around the hit whose radius covers the most
    // other hits (multi-token queries show their densest evidence, not the
    // first stray mention). Ties keep the earliest window.
    var anchor = spans[0], bestCover = -1;
    spans.forEach(function (sp) {
      var cover = 0;
      spans.forEach(function (o) { if (o[0] >= sp[0] - radius && o[1] <= sp[1] + radius) cover++; });
      if (cover > bestCover) { bestCover = cover; anchor = sp; }
    });
    var start = Math.max(0, anchor[0] - radius);
    var end = Math.min(src.length, anchor[1] + radius);
    // Snap to word boundaries so the excerpt never cuts a word in half.
    // v5.167: snapping was unbounded — one 60k spaceless token (PDF text
    // without spaces) returned the WHOLE text as the 'snippet', ignoring
    // radius. Cap the snap; a hard cut beats a 60k excerpt.
    var snapCap = 40;
    while (start > 0 && snapCap-- > 0 && !/\s/.test(src[start - 1])) start--;
    snapCap = 40;
    while (end < src.length && snapCap-- > 0 && !/\s/.test(src[end])) end++;
    if (start > 0 && /[\uDC00-\uDFFF]/.test(src[start])) start++; // no lone surrogate
    if (end > start && /[\uD800-\uDBFF]/.test(src[end - 1])) end--;
    var inside = spans.filter(function (sp) { return sp[0] >= start && sp[1] <= end; });
    var segments = [], pos = start;
    if (start > 0) segments.push({ text: '… ', hit: false });
    inside.forEach(function (sp) {
      if (sp[0] < pos) return; // overlapping token spans: first wins
      if (sp[0] > pos) segments.push({ text: src.slice(pos, sp[0]), hit: false });
      segments.push({ text: src.slice(sp[0], sp[1]), hit: true });
      pos = sp[1];
    });
    if (pos < end) segments.push({ text: src.slice(pos, end), hit: false });
    if (end < src.length) segments.push({ text: ' …', hit: false });
    return { text: segments.map(function (s) { return s.text; }).join(''), segments: segments, found: true };
  }

  /* fsrsSchedule(card, grade, now, opts) -> new card (input not mutated).
   * FSRS-6: initial S/D, difficulty update with mean reversion to D0(Easy),
   * recall stability, post-lapse stability, same-day short-term stability.
   * grade 1 Again | 2 Hard | 3 Good | 4 Easy. Learning/relearning Again
   * keeps a 10-minute step (app state machine); memory state is FSRS-6. */
  function fsrs6InitD(w, g) { return clamp(w[4] - Math.exp(w[5] * (g - 1)) + 1, 1, 10); }
  function fsrsSchedule(card, grade, now, opts) {
    var retention = normRetention(opts && opts.desiredRetention);
    var w = fsrs6Weights(opts);
    var g = normGrade(grade);
    if (!g) throw new Error('fsrsSchedule: grade must be 1..4 (Again/Hard/Good/Easy)');
    now = isFinite(timeMs(now)) ? timeMs(now) : Date.now();
    var c = migrateCardToFsrs(card || {}, now);
    var f = c.fsrs;
    var prevState = f.state || c.state || 'new';
    var S = Number(f.stability) || 0;
    var D = clamp(Number(f.difficulty) || 5, 1, 10);
    var last = f.lastReview || c.lastReview || null;
    var elapsed = last ? Math.max(0, (now - last) / DAY) : 0;
    var R = S > 0 ? retrievability(elapsed, S, opts) : 0;
    var isNew = prevState === 'new' || S <= 0 || !last && countOf(f.reps) === 0;
    var D2, S2, state2, dueMs, lapses = countOf(f.lapses);
    if (isNew) {
      S2 = w[g - 1]; D2 = fsrs6InitD(w, g);
      if (g === 1) { state2 = 'learning'; dueMs = 10 * MIN; }
      else { state2 = 'review'; dueMs = intervalFor(S2, retention, opts) * DAY; }
    } else {
      var deltaD = -w[6] * (g - 3);
      var dPrime = D + deltaD * (10 - D) / 9;
      D2 = clamp(w[7] * fsrs6InitD(w, 4) + (1 - w[7]) * dPrime, 1, 10);
      if (elapsed < 1) { // same-day short-term stability (FSRS-6)
        S2 = S * Math.exp(w[17] * (g - 3 + w[18])) * Math.pow(S, -w[19]);
        if (g >= 2) S2 = Math.max(S2, S); // successful same-day recall never lowers S
      } else if (g === 1) { // post-lapse
        var forget = w[11] * Math.pow(D2, -w[12]) * (Math.pow(S + 1, w[13]) - 1) * Math.exp(w[14] * (1 - R));
        S2 = Math.min(forget, S / Math.exp(w[17] * w[18]));
      } else { // successful recall
        var hard = g === 2 ? w[15] : 1, easy = g === 4 ? w[16] : 1;
        S2 = S * (1 + Math.exp(w[8]) * (11 - D2) * Math.pow(S, -w[9]) * (Math.exp(w[10] * (1 - R)) - 1) * hard * easy);
      }
      if (g === 1) {
        if (prevState === 'review') lapses++;
        state2 = prevState === 'learning' ? 'learning' : 'relearning';
        dueMs = 10 * MIN;
      } else { state2 = 'review'; dueMs = intervalFor(S2, retention, opts) * DAY; }
    }
    S2 = Math.round(clamp(S2, 0.001, 36500) * 10000) / 10000;
    D2 = Math.round(clamp(D2, 1, 10) * 10000) / 10000;
    var intervalDays = dueMs / DAY;
    c.fsrs = { version: 6, stability: S2, difficulty: D2, state: state2, reps: countOf(f.reps) + 1, lapses: lapses, lastReview: now, elapsedDays: Math.round(elapsed * 1000) / 1000, retrievability: Math.round(R * 1000) / 1000 };
    c.state = state2; c.stability = S2; c.difficulty = D2;
    c.due = now + Math.round(dueMs);
    c.interval = state2 === 'review' ? Math.max(1, Math.round(intervalDays)) : Math.max(1, Math.round(S2));
    c.ease = easeFromDifficulty(D2);
    c.reps = c.fsrs.reps; c.lapses = lapses; c.lastReview = now;
    c.step = state2 === 'review' ? 0 : (c.step || 0);
    return c;
  }

  function fsrsIntervalLabel(card, grade, now, lang, opts) {
    // v5.172: an ISO `now` made diff NaN and the label 'NaNy'.
    var nowMs = isFinite(timeMs(now)) && timeMs(now) > 0 ? timeMs(now) : Date.now();
    var n = fsrsSchedule(card, grade, nowMs, opts);
    var diff = n.due - nowMs;
    var u = lang === 'ar' ? { m: 'د', h: 'س', d: 'ي', mo: 'ش', y: 'سنة' } : { m: 'm', h: 'h', d: 'd', mo: 'mo', y: 'y' };
    var mins = Math.max(1, Math.round(diff / MIN));
    if (mins < 60) return mins + u.m;
    var hrs = diff / (60 * MIN);
    if (hrs < 24) return Math.round(hrs) + u.h;
    var days = Math.round(diff / DAY);
    return days < 30 ? days + u.d : days < 365 ? (days / 30).toFixed(1).replace('.0', '') + u.mo : (days / 365).toFixed(1).replace('.0', '') + u.y;
  }

  /* ---------------- planner ---------------- */

  // v5.167: Arabic-Indic/Persian digits («١٠:٠٠», «٢٠٢٦-١٢-١٩») matched
  // no date/time pattern, so planner conflicts and carry-over silently
  // ignored those events/tasks. Fold digits before parsing.
  function foldDigits(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
  }
  function toMin(t) {
    if (t == null) return null;
    if (typeof t === 'number') return isFinite(t) && t >= 0 && t < 1440 ? t : null;
    // v5.173: a 12-hour time ('9:00 PM', '٩:٠٠ مساءً') parsed as null, so
    // the event vanished from conflict detection entirely.
    var raw = foldDigits(t).trim();
    var pm = /(?:^|\s)(pm|p\.m\.|مساءً|مساء|م)$/i.test(raw);
    var am = /(?:^|\s)(am|a\.m\.|صباحًا|صباحا|صباح|ص)$/i.test(raw);
    if (pm || am) raw = raw.replace(/\s*(pm|am|p\.m\.|a\.m\.|مساءً|مساء|صباحًا|صباحا|صباح|م|ص)$/i, '').trim();
    var m = raw.match(/^(\d{1,2})(?::(\d{2})(?::\d{2})?)?$/);
    if (!m || (m[2] == null && !pm && !am)) return null;
    var h = Number(m[1]), min = m[2] == null ? 0 : Number(m[2]);
    if (pm || am) { if (h < 1 || h > 12) return null; h = h % 12 + (pm ? 12 : 0); }
    // v5.165: «25:99» is not a time; previously it became minute 1599 and
    // the event silently vanished from conflict detection.
    return h < 24 && min < 60 ? h * 60 + min : null;
  }
  function eventRange(e) {
    var start = toMin(e.start != null ? e.start : e.startMin);
    if (start == null) return null;
    var end = toMin(e.end != null ? e.end : e.endMin);
    var durRaw = e.duration != null ? e.duration : e.durationMin;
    if (end == null && durRaw != null) {
      // v5.172: duration:true invented a 1-minute event; '٦٠' was dropped.
      var dur = typeof durRaw === 'number' ? durRaw
        : typeof durRaw === 'string' && durRaw.trim() !== '' ? Number(foldDigits(durRaw).trim()) : NaN;
      // v5.168: duration:-60 made end<start, which the midnight-wrap below
      // turned into a 23-hour event inventing conflicts; durationMin (the
      // field name other planner code uses) was ignored entirely.
      if (!isFinite(dur) || dur <= 0 || dur > 1440) return null;
      end = start + dur;
    }
    if (end == null || !isFinite(end)) return null;
    // v5.165: night sessions crossing midnight (23:00-01:00) were dropped
    // as end<=start, so their conflicts were never reported.
    if (end < start) end += 1440;
    if (end <= start || end - start > 1440) return null;
    return { start: start, end: end };
  }
  function minToTime(m) { return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }

  function nextDateStr(date) {
    var m = String(date).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + 1));
    return d.toISOString().slice(0, 10);
  }
  /* plannerConflicts(events, opts?) -> [{date, aId, bId, aTitle, bTitle,
   * overlapStart, overlapEnd, overlapMinutes}] sorted by date then time.
   * Events need date (or occDate) + start/end (or duration). Done events are
   * ignored unless opts.includeDone. Back-to-back events do not conflict. */
  function plannerConflicts(events, opts) {
    opts = opts || {};
    var byDate = {};
    (Array.isArray(events) ? events : []).forEach(function (e) {
      if (!e) return;
      if (e.done && !opts.includeDone) return;
      // v5.167: group by the normalised date — '2026-12-9' and
      // '2026-12-09' were different buckets (missed conflict) and an
      // impossible '2026-13-01' still reported conflicts.
      var date = normDateStr(e.occDate || e.date);
      var r = eventRange(e);
      if (!date || !r) return;
      (byDate[date] = byDate[date] || []).push({ e: e, start: r.start, end: r.end });
      // v5.166: a 23:00-01:00 session also occupies 00:00-01:00 of the NEXT
      // date; grouping by start date alone missed conflicts with next-day
      // early events. Add a spillover entry (same id, flagged) there.
      if (r.end > 1440) {
        var nd = nextDateStr(date);
        if (nd) (byDate[nd] = byDate[nd] || []).push({ e: e, start: 0, end: r.end - 1440, spill: true });
      }
    });
    var out = [];
    Object.keys(byDate).sort().forEach(function (date) {
      var list = byDate[date].sort(function (a, b) { return a.start - b.start || a.end - b.end; });
      for (var i = 0; i < list.length; i++) {
        for (var j = i + 1; j < list.length; j++) {
          var a = list[i], b = list[j];
          if (a.e === b.e) continue; // spillover of the same event
          if (b.start >= a.end) break; // sorted: no later event can overlap a
          var os = Math.max(a.start, b.start), oe = Math.min(a.end, b.end);
          if (oe > os) out.push({ date: date, aId: a.e.id, bId: b.e.id, aTitle: a.e.title || '', bTitle: b.e.title || '', overlapStart: minToTime(os), overlapEnd: minToTime(oe), overlapMinutes: oe - os });
        }
      }
    });
    return out;
  }

  var PRIO = { high: 0, med: 1, medium: 1, low: 2 };
  function bumpPriority(p, overdueDays) {
    // v5.170: priority 'constructor' resolved to the inherited function
    // and carry-over wrote priority:undefined.
    var pk = String(p || 'med').toLowerCase();
    var cur = Object.prototype.hasOwnProperty.call(PRIO, pk) ? PRIO[pk] : null;
    if (cur == null) cur = 1;
    if (overdueDays >= 2 && cur > 0) cur -= 1;
    return ['high', 'med', 'low'][cur];
  }
  function normDateStr(s) { // -> 'YYYY-MM-DD' or null when not a real date
    var m = foldDigits(s).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return dt.toISOString().slice(0, 10);
  }
  function daysBetween(a, b) { // b - a in whole days, date strings YYYY-MM-DD
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    if (pa.length < 3 || pb.length < 3) return 0;
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / DAY);
  }

  /* carryOverTasks(tasks, today) -> rescheduled copies of overdue, incomplete,
   * non-recurring tasks: date=today, carriedFrom/originalDate kept,
   * carryCount incremented, priority bumped when 2+ days overdue.
   * Sorted most-urgent first (priority, then days overdue). Inputs untouched. */
  function carryOverTasks(tasks, today) {
    var out = [];
    (Array.isArray(tasks) ? tasks : []).forEach(function (t) {
      if (!t || t.done) return;
      // v5.167: imported tasks marked status:'done'/'completed' (or with
      // completedAt/cancelled) were resurrected as overdue carry-overs.
      if (t.completedAt || t.cancelled || t.canceled) return;
      if (/^(done|completed|cancelled|canceled|منجز|مكتمل|ملغي|ملغى)$/i.test(String(t.status || '').trim())) return; // v5.172: Arabic done status resurrected
      if (t.repeat && t.repeat !== 'none') return; // recurring tasks recur on their own
      // v5.166: non-padded dates ('2026-12-9') compare lexicographically
      // AFTER '2026-12-19' and were never carried; invalid dates
      // ('2026-13-40', 'garbage') rolled over silently in daysBetween.
      var date = normDateStr(t.date), todayN = normDateStr(today);
      if (!date || !todayN || date >= todayN) return;
      var overdue = daysBetween(date, todayN);
      var copy = {};
      Object.keys(t).forEach(function (k) { Object.defineProperty(copy, k, { value: t[k], enumerable: true, writable: true, configurable: true }); });
      copy.date = todayN;
      copy.carriedFrom = t.carriedFrom || date;
      copy.carryCount = countOf(t.carryCount) + 1; // v5.172: 'x' became 'x1', true became 2
      copy.overdueDays = overdue;
      copy.priority = bumpPriority(t.priority, overdue);
      out.push(copy);
    });
    return out.sort(function (a, b) {
      var pa = PRIO[a.priority], pb = PRIO[b.priority];
      if (pa !== pb) return pa - pb;
      if (b.overdueDays !== a.overdueDays) return b.overdueDays - a.overdueDays;
      return String(a.start || '99:99').localeCompare(String(b.start || '99:99'));
    });
  }

  /* ---------------- versioned storage migration (pure) ---------------- */

  function deepClone(v) {
    if (v == null || typeof v !== 'object') return v;
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return Array.isArray(v) ? v.slice() : Object.assign({}, v); }
  }

  /* migrateKv(data, migrations, targetVersion)
   * data: { version, values } (or a plain object treated as version 0 values).
   * migrations: { fromVersion: (values) => newValues } applied in order.
   * Returns { data:{version,values}, fromVersion, toVersion, applied:[n] }.
   * Pure: the input is deep-cloned, never mutated. Missing steps throw. */
  function migrateKv(data, migrations, targetVersion) {
    var isWrapped = data && typeof data === 'object' && 'values' in data && 'version' in data;
    var from = isWrapped ? Number(data.version) || 0 : 0;
    var values = deepClone(isWrapped ? data.values : (data || {}));
    var target = targetVersion != null ? targetVersion : Math.max.apply(null, [from].concat(Object.keys(migrations || {}).map(function (k) { return Number(k) + 1; })));
    var applied = [];
    for (var v = from; v < target; v++) {
      var step = (migrations || {})[v];
      if (typeof step !== 'function') throw new Error('migrateKv: missing migration from version ' + v);
      values = step(values);
      if (values == null || typeof values !== 'object') throw new Error('migrateKv: migration from version ' + v + ' did not return an object');
      applied.push(v);
    }
    return { data: { version: target, values: values }, fromVersion: from, toVersion: target, applied: applied };
  }

  /* APEX store migrations. v1 -> v2 (round 1): questions gain topic (from
   * subjectId), cards gain FSRS fields losslessly, tasks gain carryCount. */
  var APEX_MIGRATIONS = {
    1: function (stores) {
      var out = deepClone(stores || {});
      if (Array.isArray(out.questions)) out.questions = out.questions.map(function (q) {
        var c = Object.assign({}, q);
        if (!c.topic) c.topic = qTopic(c) || 'general';
        return c;
      });
      if (Array.isArray(out.cards)) out.cards = out.cards.map(function (c) { return migrateCardToFsrs(c, 0); });
      if (Array.isArray(out.tasks)) out.tasks = out.tasks.map(function (t) {
        var c = Object.assign({}, t);
        if (c.carryCount == null) c.carryCount = 0;
        return c;
      });
      return out;
    }
  };
  var APEX_DATA_VERSION = 2;
  function migrateApexStores(stores, fromVersion) {
    return migrateKv({ version: fromVersion == null ? 1 : fromVersion, values: stores || {} }, APEX_MIGRATIONS, APEX_DATA_VERSION).data.values;
  }

  /* ---------------- built-in sample questions ---------------- */

  var SAMPLE_QUESTIONS = [
    { id: 'sample-1', type: 'mcq', topic: 'physiology', subject: 'Physiology', difficulty: 'easy', text: 'Which chamber of the heart pumps blood to the whole body?', textAr: 'أي حجرة في القلب تضخ الدم إلى الجسم كله؟', options: ['Right atrium', 'Left ventricle', 'Right ventricle', 'Left atrium'], correct: 1, explanation: 'The left ventricle pumps oxygenated blood into the aorta for the systemic circulation.' },
    { id: 'sample-2', type: 'mcq', topic: 'anatomy', subject: 'Anatomy', difficulty: 'easy', text: 'How many lobes does the right lung have?', textAr: 'كم فصاً في الرئة اليمنى؟', options: ['Two', 'Three', 'Four', 'One'], correct: 1, explanation: 'The right lung has three lobes: upper, middle and lower.' },
    { id: 'sample-3', type: 'mcq', topic: 'biochem', subject: 'Biochemistry', difficulty: 'medium', text: 'Which organ produces insulin?', textAr: 'أي عضو ينتج الإنسولين؟', options: ['Liver', 'Pancreas', 'Spleen', 'Kidney'], correct: 1, explanation: 'Beta cells of the pancreatic islets of Langerhans secrete insulin.' },
    { id: 'sample-4', type: 'mcq', topic: 'physiology', subject: 'Physiology', difficulty: 'medium', text: 'What is the normal resting heart rate range for adults?', textAr: 'ما المعدل الطبيعي لنبض القلب عند البالغين وقت الراحة؟', options: ['40–50 bpm', '60–100 bpm', '100–120 bpm', '120–140 bpm'], correct: 1, explanation: 'A normal adult resting heart rate is 60–100 beats per minute.' },
    { id: 'sample-5', type: 'tf', topic: 'anatomy', subject: 'Anatomy', difficulty: 'easy', text: 'The femur is the longest bone in the human body.', textAr: 'عظم الفخذ هو أطول عظم في جسم الإنسان.', correct: true, explanation: 'The femur (thigh bone) is the longest and strongest bone in the body.' },
    { id: 'sample-6', type: 'mcq', topic: 'microbiology', subject: 'Microbiology', difficulty: 'medium', text: 'Which structure do bacteria use to move?', textAr: 'ما التركيب الذي تستخدمه البكتيريا للحركة؟', options: ['Cilia', 'Flagella', 'Capsule', 'Ribosome'], correct: 1, explanation: 'Bacterial flagella are whip-like appendages used for motility.' },
    { id: 'sample-7', type: 'mcq', topic: 'pharmacology', subject: 'Pharmacology', difficulty: 'hard', text: 'Which vitamin is needed for normal blood clotting?', textAr: 'أي فيتامين لازم لتخثر الدم الطبيعي؟', options: ['Vitamin A', 'Vitamin K', 'Vitamin C', 'Vitamin B12'], correct: 1, explanation: 'Vitamin K is required to activate clotting factors II, VII, IX and X.' },
    { id: 'sample-8', type: 'mcq', topic: 'physiology', subject: 'Physiology', difficulty: 'hard', text: 'Where does gas exchange take place in the lungs?', textAr: 'أين يحدث تبادل الغازات في الرئتين؟', options: ['Bronchi', 'Alveoli', 'Trachea', 'Pleura'], correct: 1, explanation: 'Gas exchange occurs across the thin walls of the alveoli.' },
    { id: 'sample-9', type: 'tf', topic: 'biochem', subject: 'Biochemistry', difficulty: 'easy', text: 'DNA is stored mainly in the cell nucleus.', textAr: 'يُحفظ الحمض النووي DNA أساساً في نواة الخلية.', correct: true, explanation: 'Most cellular DNA is in the nucleus, organised into chromosomes.' },
    { id: 'sample-10', type: 'mcq', topic: 'anatomy', subject: 'Anatomy', difficulty: 'medium', text: 'Which nerve controls the diaphragm?', textAr: 'أي عصب يتحكم في الحجاب الحاجز؟', options: ['Vagus nerve', 'Phrenic nerve', 'Sciatic nerve', 'Facial nerve'], correct: 1, explanation: 'The phrenic nerve (C3–C5) supplies the diaphragm.' },
    { id: 'sample-11', type: 'mcq', topic: 'pathology', subject: 'Pathology', difficulty: 'hard', text: 'Which cells produce antibodies?', textAr: 'أي خلايا تنتج الأجسام المضادة؟', options: ['T cells', 'Plasma cells', 'Neutrophils', 'Platelets'], correct: 1, explanation: 'Plasma cells, derived from B lymphocytes, secrete antibodies.' },
    { id: 'sample-12', type: 'mcq', topic: 'physiology', subject: 'Physiology', difficulty: 'medium', text: 'What percentage of blood volume is plasma?', textAr: 'ما نسبة البلازما من حجم الدم؟', options: ['About 25%', 'About 55%', 'About 75%', 'About 90%'], correct: 1, explanation: 'Plasma makes up roughly 55% of total blood volume.' }
  ];

  /* ---------------- offline conflict merge (round 2, pure) ---------------- */

  function stableStringify(v) {
    if (v == null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStringify(v[k]); }).join(',') + '}';
  }
  function deepEqual(a, b) { return stableStringify(a) === stableStringify(b); }

  /* mergeRecords(a, b) -> deterministic field-level merge of two versions of
   * the same record edited concurrently (e.g. in two tabs/sessions offline).
   * Rules, applied per field so neither side's edit is silently dropped:
   *  - a field present on only one side is kept;
   *  - equal values merge to that value;
   *  - differing values: the side with the newer per-field stamp
   *    (_fv[field] = ms epoch) wins; without stamps the record-level
   *    `updated` decides; exact ties break deterministically on the
   *    stable-stringified value, so merge(a,b) === merge(b,a) always.
   * The result carries merged _fv stamps and updated = max(a.updated, b.updated).
   * Pure: inputs are never mutated. */
  function mergeRecords(a, b) {
    a = a || {}; b = b || {};
    var out = {};
    var fa = a._fv || {}, fb = b._fv || {};
    var fv = {};
    var keys = Object.create(null); // v5.171: field 'toString' resolved inherited and was dropped
    Object.keys(a).forEach(function (k) { keys[k] = true; });
    Object.keys(b).forEach(function (k) { keys[k] = true; });
    delete keys._fv;
    // v5.166: '__proto__' from a parsed import set the merged record's
    // prototype (and vanished from keys) instead of merging as data.
    delete keys.__proto__; delete keys.constructor; delete keys.prototype;
    var stamp = function (v) { var n = typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Number(v) : NaN;
      return isFinite(n) ? n : (typeof v === 'string' && isFinite(Date.parse(v)) ? Date.parse(v) : 0); };
    Object.keys(keys).forEach(function (k) {
      // v5.171: `k in a` is true for inherited names (toString/valueOf), so a
      // one-sided field merged against Object.prototype's member and vanished.
      var inA = Object.prototype.hasOwnProperty.call(a, k), inB = Object.prototype.hasOwnProperty.call(b, k);
      if (inA && !inB) { out[k] = deepClone(a[k]); if (stamp(fa[k])) fv[k] = stamp(fa[k]); return; }
      if (inB && !inA) { out[k] = deepClone(b[k]); if (stamp(fb[k])) fv[k] = stamp(fb[k]); return; }
      if (deepEqual(a[k], b[k])) { out[k] = deepClone(a[k]); var m = Math.max(stamp(fa[k]), stamp(fb[k])); if (m) fv[k] = m; return; }
      // v5.171: ISO `updated`/junk _fv stamps compared as strings/NaN, so the
      // older side won and out.updated could stay a junk string.
      var ta = fa[k] != null ? stamp(fa[k]) : stamp(a.updated);
      var tb = fb[k] != null ? stamp(fb[k]) : stamp(b.updated);
      var winner;
      if (ta !== tb) winner = ta > tb ? a : b;
      else winner = stableStringify(a[k]) >= stableStringify(b[k]) ? a : b;
      out[k] = deepClone(winner[k]);
      var w = Math.max(ta, tb); if (w) fv[k] = w;
    });
    out.updated = Math.max(stamp(a.updated), stamp(b.updated)) || stamp(out.updated) || undefined;
    if (out.updated === undefined) delete out.updated;
    if (Object.keys(fv).length) out._fv = fv;
    return out;
  }

  /* stampFields(record, fields, now) -> copy of record with _fv stamps for the
   * named fields set to `now` (used when a session edits a record, so a later
   * merge can tell which side touched which field most recently). */
  function stampFields(record, fields, now) {
    var out = deepClone(record || {});
    out._fv = Object.assign({}, out._fv || {});
    // v5.169: stamping '__proto__' set the _fv prototype and the stamp
    // vanished, so merge could not tell that field was edited.
    // v5.171: fields as a bare string threw; junk now stamped 'banana' into _fv/updated
    var t = now != null && now !== '' && isFinite(timeMs(now)) ? timeMs(now) : Date.now();
    (Array.isArray(fields) ? fields : (fields == null ? [] : [fields])).forEach(function (f) {
      Object.defineProperty(out._fv, f, { value: t, enumerable: true, writable: true, configurable: true });
    });
    out.updated = Math.max(isFinite(timeMs(out.updated)) ? timeMs(out.updated) : 0, t);
    return out;
  }

  /* ---------------- offline queue replay (round 2, pure) ---------------- */

  /* orderQueue(ops) -> ops in safe replay order after a long offline period:
   * stable FIFO by (seq, enqueuedAt), with duplicate op ids removed (first
   * occurrence wins, so a retried enqueue never replays twice). Ops without
   * a seq keep their relative order after sequenced ones of the same time. */
  function orderQueue(ops) {
    var seen = {};
    var list = (Array.isArray(ops) ? ops : []).filter(function (o) {
      if (!o || o.id == null) return !!o;
      // v5.166: numeric id 1 and string id '1' collided as object keys and
      // one op was silently dropped from offline replay.
      var k = typeof o.id + ':' + o.id;
      if (seen[k]) return false;
      seen[k] = true; return true;
    });
    return list.map(function (o, i) { return { o: o, i: i }; }).sort(function (x, y) {
      // v5.166: seq:NaN poisoned comparisons and pinned the op first.
      // v5.171: seq:true coerced to 1 and jumped the queue; ISO enqueuedAt
      // was not finite-as-number so the oldest op replayed last.
      var seqOf = function (o) { return typeof o.seq === 'number' && isFinite(o.seq) ? o.seq : Number.MAX_SAFE_INTEGER; };
      var sx = seqOf(x.o), sy = seqOf(y.o);
      if (sx !== sy) return sx - sy;
      var tx = isFinite(timeMs(x.o.enqueuedAt)) ? timeMs(x.o.enqueuedAt) : Number.MAX_SAFE_INTEGER;
      var ty = isFinite(timeMs(y.o.enqueuedAt)) ? timeMs(y.o.enqueuedAt) : Number.MAX_SAFE_INTEGER;
      if (tx !== ty) return tx - ty;
      return x.i - y.i;
    }).map(function (x) { return x.o; });
  }

  /* ---------------- transcript quality metrics (round 2, pure) ---------------- */

  function werTokens(s) {
    return normText(s).split(/\s+/).filter(Boolean);
  }
  /* wordErrorRate(refText, hypText) -> { wer, substitutions, deletions,
   * insertions, refWords, distance } — classic Levenshtein WER over
   * normalised word tokens (Arabic diacritics/alef variants folded by
   * normText, so orthographic noise is not counted as an error). */
  function wordErrorRate(refText, hypText) {
    var r = werTokens(refText), h = werTokens(hypText);
    var refWords = r.length;
    if (!refWords) return { wer: h.length ? 1 : 0, substitutions: 0, deletions: 0, insertions: h.length, refWords: 0, distance: h.length };
    // v5.172 perf: the full (n+1)x(m+1) array-of-arrays matrix cost
    // ~0.5s and tens of MB on a 6000-word lecture transcript. Trim the
    // common prefix/suffix (matches, no edits), then banded DP (Ukkonen):
    // a path with d edits never leaves |i-j|<=d, so when the banded
    // distance comes back <= band it is exact; otherwise double the band.
    // Counts stay exact — verified against the v5.171 matrix on randoms.
    var pre = 0;
    while (pre < r.length && pre < h.length && r[pre] === h[pre]) pre++;
    var suf = 0;
    while (suf < r.length - pre && suf < h.length - pre && r[r.length - 1 - suf] === h[h.length - 1 - suf]) suf++;
    r = r.slice(pre, r.length - suf); h = h.slice(pre, h.length - suf);
    var n = r.length, m = h.length;
    if (!n || !m) {
      var only = Math.max(n, m);
      return { wer: Math.round(10000 * only / refWords) / 10000, substitutions: 0,
        deletions: n, insertions: m, refWords: refWords, distance: only };
    }
    var band = Math.max(8, Math.abs(n - m));
    var d = null, dist = Infinity;
    while (true) {
      if (band > 1024) {
        // Wide band would allocate (n+1)*(2*band+1) cells — more than the
        // plain matrix. Fall back to one flat Uint32Array DP (exact same
        // counts, a quarter of the old array-of-arrays memory).
        var W = m + 1, fd = new Uint32Array((n + 1) * W);
        for (var fj = 0; fj <= m; fj++) fd[fj] = fj;
        for (var fi = 1; fi <= n; fi++) {
          fd[fi * W] = fi;
          for (var fj2 = 1; fj2 <= m; fj2++) {
            fd[fi * W + fj2] = Math.min(fd[(fi - 1) * W + fj2 - 1] + (r[fi - 1] === h[fj2 - 1] ? 0 : 1),
              fd[(fi - 1) * W + fj2] + 1, fd[fi * W + fj2 - 1] + 1);
          }
        }
        var fdist = fd[n * W + m], fsubs = 0, fdels = 0, fins = 0, fi2 = n, fj3 = m;
        while (fi2 > 0 || fj3 > 0) {
          if (fi2 > 0 && fj3 > 0 && fd[fi2 * W + fj3] === fd[(fi2 - 1) * W + fj3 - 1] + (r[fi2 - 1] === h[fj3 - 1] ? 0 : 1)) { if (r[fi2 - 1] !== h[fj3 - 1]) fsubs++; fi2--; fj3--; }
          else if (fi2 > 0 && fd[fi2 * W + fj3] === fd[(fi2 - 1) * W + fj3] + 1) { fdels++; fi2--; }
          else { fins++; fj3--; }
        }
        return { wer: Math.round(10000 * fdist / refWords) / 10000, substitutions: fsubs, deletions: fdels, insertions: fins, refWords: refWords, distance: fdist };
      }
      var w = 2 * band + 1, INF = 1e9;
      d = new Uint32Array((n + 1) * w).fill(INF);
      var at = function (i, j) { return i * w + (j - i + band); };
      for (var j0 = 0; j0 <= Math.min(m, band); j0++) d[at(0, j0)] = j0;
      for (var i0 = 1; i0 <= Math.min(n, band); i0++) d[at(i0, 0)] = i0;
      var aborted = false;
      for (var i = 1; i <= n && !aborted; i++) {
        var jLo = Math.max(1, i - band), jHi = Math.min(m, i + band);
        var rowMin = INF, base = i * w - i + band, prevBase = (i - 1) * w - (i - 1) + band;
        for (var j = jLo; j <= jHi; j++) {
          var cost = r[i - 1] === h[j - 1] ? 0 : 1;
          var diag = d[prevBase + j - 1] + cost;
          var del = (j - i + 1 + band < w) ? d[prevBase + j] + 1 : INF;
          var ins = (j - 1 - i + band >= 0) ? d[base + j - 1] + 1 : INF;
          var val = Math.min(diag, del, ins);
          d[base + j] = val;
          if (val < rowMin) rowMin = val;
        }
        // Every completion of this row costs >= rowMin; if that already
        // exceeds the band, the exact distance does too — widen now
        // instead of finishing a doomed band (all-different transcripts).
        if (rowMin > band && band < Math.max(n, m)) aborted = true;
      }
      dist = aborted ? Infinity : d[at(n, m)];
      if (dist <= band || band >= Math.max(n, m)) break;
      band = Math.min(Math.max(n, m), band * 2);
    }
    var subs = 0, dels = 0, ins2 = 0, bi = n, bj = m;
    var cell = function (i, j) {
      if (i < 0 || j < 0 || Math.abs(j - i) > band) return 1e9;
      return d[i * (2 * band + 1) + (j - i + band)];
    };
    while (bi > 0 || bj > 0) {
      if (bi > 0 && bj > 0 && cell(bi, bj) === cell(bi - 1, bj - 1) + (r[bi - 1] === h[bj - 1] ? 0 : 1)) { if (r[bi - 1] !== h[bj - 1]) subs++; bi--; bj--; }
      else if (bi > 0 && cell(bi, bj) === cell(bi - 1, bj) + 1) { dels++; bi--; }
      else { ins2++; bj--; }
    }
    return { wer: Math.round(10000 * dist / refWords) / 10000, substitutions: subs, deletions: dels, insertions: ins2, refWords: refWords, distance: dist };
  }

  /* timingStats(refSegs, hypSegs) -> subtitle timing error summary. Segments
   * are matched in order (same sentence sequence); reports mean/max absolute
   * start error in ms plus how many pairs were compared. */
  function timingStats(refSegs, hypSegs) {
    var r = Array.isArray(refSegs) ? refSegs : [], h = Array.isArray(hypSegs) ? hypSegs : [];
    var n = Math.min(r.length, h.length);
    if (!n) return { pairs: 0, meanAbsMs: null, maxAbsMs: null, meanSignedMs: null };
    var sumAbs = 0, sumSigned = 0, maxAbs = 0, pairs = 0;
    for (var i = 0; i < n; i++) {
      // v5.171: a null segment threw and a junk start made every stat NaN;
      // count only pairs with real numeric starts (numeric strings ok).
      // v5.172: start:'' counted as 0s; Arabic-digit starts were skipped.
      var num = function (v) { return typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(foldDigits(v).trim()) : NaN; };
      var rs = r[i] ? num(r[i].start) : NaN;
      var hs = h[i] ? num(h[i].start) : NaN;
      if (!isFinite(rs) || !isFinite(hs)) continue;
      var e = (hs - rs) * 1000; pairs++;
      sumSigned += e; sumAbs += Math.abs(e); maxAbs = Math.max(maxAbs, Math.abs(e));
    }
    if (!pairs) return { pairs: 0, meanAbsMs: null, maxAbsMs: null, meanSignedMs: null };
    return { pairs: pairs, meanAbsMs: Math.round(sumAbs / pairs), maxAbsMs: Math.round(maxAbs), meanSignedMs: Math.round(sumSigned / pairs) };
  }

  /* ---------------- settings validation (round 2, pure) ---------------- */

  /* Canonical settings shape. The app's prefs DEFAULTS must stay in sync with
   * this table; sanitizeSettings is the gate used by settings import so a
   * foreign/corrupt settings file can never write unknown keys or values. */
  var SETTINGS_SPEC = {
    lang: { type: 'enum', values: ['ar', 'en'], def: 'ar' },
    theme: { type: 'enum', values: ['light', 'dark'], def: 'light' },
    textScale: { type: 'enum', values: [0.9, 1, 1.15, 1.3], def: 1 },
    reduceMotion: { type: 'bool', def: false },
    dataSaver: { type: 'bool', def: false },
    userName: { type: 'string', max: 80, def: '' },
    deviceType: { type: 'enum', values: ['', 'phone', 'tablet'], def: '' },
    dailyStudyGoalMin: { type: 'int', min: 10, max: 1440, def: 120 },
    weeklyStudyGoalMin: { type: 'int', min: 30, max: 10080, def: 600 },
    dailyReviewGoal: { type: 'int', min: 5, max: 2000, def: 50 },
    newPerDay: { type: 'int', min: 0, max: 500, def: 20 },
    weekStart: { type: 'int', min: 0, max: 6, def: 6 },
    libraryView: { type: 'enum', values: ['grid', 'list'], def: 'grid' },
    onboarded: { type: 'bool', def: false }
  };
  function sanitizeSettings(input) {
    var out = {};
    var src = input && typeof input === 'object' ? input : {};
    Object.keys(SETTINGS_SPEC).forEach(function (k) {
      var spec = SETTINGS_SPEC[k], v = src[k];
      // v5.172: Arabic-digit ints ('١٢٠') reset to defaults, textScale
      // '1.15' (string from a form) reset to 1, bool true clamped to min.
      if (spec.type === 'enum') {
        var ev = typeof v === 'string' && spec.values.some(function (x) { return typeof x === 'number'; }) ? Number(foldDigits(v).trim()) : v;
        out[k] = spec.values.indexOf(ev) >= 0 ? ev : spec.def;
      }
      else if (spec.type === 'bool') out[k] = v === true;
      else if (spec.type === 'int') {
        var raw = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(foldDigits(v).trim()) : NaN;
        var n = Math.round(raw); out[k] = isFinite(n) ? clamp(n, spec.min, spec.max) : spec.def;
      }
      else if (spec.type === 'string') out[k] = String(v == null ? '' : v).slice(0, spec.max);
    });
    // Nested groups pass through field-checked, never wholesale.
    var pomo = src.pomo && typeof src.pomo === 'object' ? src.pomo : {};
    var pomoNum = function (v, def, lo, hi) {
      var raw = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(foldDigits(v).trim()) : NaN;
      return isFinite(raw) ? clamp(Math.round(raw), lo, hi) : def;
    };
    out.pomo = {
      focus: pomoNum(pomo.focus, 25, 1, 180),
      short: pomoNum(pomo.short, 5, 1, 60),
      long: pomoNum(pomo.long, 15, 1, 120),
      every: pomoNum(pomo.every, 4, 1, 12),
      autoStart: pomo.autoStart === true, sound: pomo.sound !== false
    };
    var notif = src.notif && typeof src.notif === 'object' ? src.notif : {};
    out.notif = {
      enabled: notif.enabled === true,
      // v5.172: leadMin:0 was impossible (|| 10) and reviewAt '25:99'
      // passed; Arabic-digit times were dropped. 0 is a real choice.
      leadMin: pomoNum(notif.leadMin, 10, 0, 1440),
      reviewAt: (function () {
        var m = /^(\d{1,2}):(\d{2})$/.exec(foldDigits(String(notif.reviewAt || '')).trim());
        return m && +m[1] < 24 && +m[2] < 60 ? String(+m[1]).padStart(2, '0') + ':' + m[2] : '';
      })()
    };
    return out;
  }

  var api = {
    VERSION: '1.1.0',
    escapeHtml: escapeHtml, escapeAttr: escapeAttr, safeJsonParse: safeJsonParse,
    redactSecrets: redactSecrets, redactDeep: redactDeep,
    buildLiveWsUrl: buildLiveWsUrl, redactWsUrl: redactWsUrl, fetchEphemeralToken: fetchEphemeralToken, resolveLiveAuth: resolveLiveAuth, LIVE_WS_ENDPOINT: LIVE_WS_ENDPOINT, LIVE_WS_CONSTRAINED_ENDPOINT: LIVE_WS_CONSTRAINED_ENDPOINT, AUTH_TOKENS_URL: AUTH_TOKENS_URL,
    validateExamQuestion: validateExamQuestion, repairExamQuestion: repairExamQuestion,
    validateExamQuestions: validateExamQuestions,
    scoreExam: scoreExam, gradeOne: gradeOne, itemAnalysis: itemAnalysis, normText: normText,
    fsrsSchedule: fsrsSchedule, FSRS6_W: FSRS6_W.slice(), retrievability: retrievability, fsrsIntervalLabel: fsrsIntervalLabel, normRetention: normRetention, isLeech: isLeech, buryUntilTomorrow: buryUntilTomorrow, isBuried: isBuried, normalizeArabic: normalizeArabic, hybridSearch: hybridSearch, searchSnippet: searchSnippet, searchTokens: searchTokens, editDistance: editDistance, fuzzyTokenScore: fuzzyTokenScore, migrateCardToFsrs: migrateCardToFsrs,
    retrievability: retrievability,
    plannerConflicts: plannerConflicts, carryOverTasks: carryOverTasks,
    migrateKv: migrateKv, migrateApexStores: migrateApexStores, APEX_MIGRATIONS: APEX_MIGRATIONS, APEX_DATA_VERSION: APEX_DATA_VERSION,
    mergeRecords: mergeRecords, stampFields: stampFields, orderQueue: orderQueue,
    wordErrorRate: wordErrorRate, timingStats: timingStats, sanitizeSettings: sanitizeSettings, SETTINGS_SPEC: SETTINGS_SPEC,
    SAMPLE_QUESTIONS: SAMPLE_QUESTIONS, DIFFS: DIFFS, QTYPES: QTYPES
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.ApexQuality = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
