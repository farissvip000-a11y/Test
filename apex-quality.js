(function(global) {
  "use strict";
  var DAY = 864e5;
  var MIN = 6e4;
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function escapeAttr(s) {
    return escapeHtml(s).replace(/`/g, "&#96;");
  }
  function safeJsonParse(text, fallback) {
    if (text != null && typeof text === "object") return text;
    if (typeof text !== "string" || !text.trim()) return fallback === void 0 ? null : fallback;
    try {
      return JSON.parse(text);
    } catch (e) {
      return fallback === void 0 ? null : fallback;
    }
  }
  var SECRET_PATTERNS = [
    /((?:كلمة\s+المرور\s+(?:الجديدة|الحالية|القديمة)|رمز\s+الدخول\s+المؤقت)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مطلوبة|مطلوب|منتهية|منتهي|مهمة|مهم|قوية|ضعيفة|خاطئة|صحيحة)(?:\s|$))[^\s"',}]+/gi,
    // v5.193 كلمة المرور الجديدة abc123 leaked
    /AIza[0-9A-Za-z_-]{20,}/g,
    // Google API keys
    /sk-ant-[0-9A-Za-z_-]{8,}/g,
    // Anthropic
    /sk-or-[0-9A-Za-z_-]{8,}/g,
    // OpenRouter
    /sk-[0-9A-Za-z_-]{20,}/g,
    // OpenAI-style
    /gsk_[0-9A-Za-z_-]{8,}/g,
    // Groq
    /gh[pousr]_[0-9A-Za-z]{20,}/g,
    // GitHub tokens (mailbox PAT!)
    /github_pat_[0-9A-Za-z_]{20,}/g,
    // GitHub fine-grained PAT
    /eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}/g,
    // JWT
    /csk-[0-9A-Za-z_-]{8,}/g,
    // Cerebras
    /(Bearer\s+)[0-9A-Za-z._~+/-]{12,}/gi,
    /([?&](?:key|api_key|apikey|access_token)=)[^&\s"']+/gi,
    /((?:x-goog-api-key|api[-\s]?key|apikey|x-api-key|(?:secret|private|access)[-\s]?key)\s*[:=]\s*)[^\s"',}]+/gi,
    // v5.178 'api key:'/'private key:' leaked
    /("(?:apiKey|api_key|apikey|access_token|refresh_token|authorization|password|secret)"\s*:\s*")[^"]*(")/gi,
    // v5.175: Arabic-labelled secrets ('كلمة السر: …', 'المفتاح: …') and
    // bare 'password: …' leaked verbatim into logs/exports.
    /((?:كلمة\s*(?:ال)?(?:سر|مرور)|المفتاح|مفتاح\s*API|الرمز(?:\s*السري)?|رمز\s*(?:التحقق|الدخول)|كود\s*(?:التحقق|الدخول)|الرقم\s*السري|التوكن|الباسورد|السر|سرّ?ي)\s*[:=]\s*)[^\s"',}]+/gi,
    // v5.178 كلمة سر:/السر:/رمز الدخول
    // v5.176/v5.177: no-colon labels leaked ('الرقم السري 123456',
    // 'كلمة المرور abc123', 'الباسورد xyz789').
    /((?:كلمة\s+سر\s+(?:الواي\s*فاي|الوايفاي|wifi|البريد|الإيميل|الايميل|الحساب|البنك)|المفتاح\s+الخاص|مفتاح\s*API)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|قوية|قوي|طويلة|طويل|منتهي|منتهية|مطلوب|مطلوبة)(?:\s|$))[^\s"',}]+/gi,
    // v5.194 مفتاح API مهم was redacted (v5.181 leak fix) كلمة سر الواي فاي/مفتاح API leaked (before generic كلمة سر)
    /((?:الرقم\s*السري|رمز\s*(?:التحقق|الدخول)|كود\s*(?:التحقق|الدخول)|كلمة\s*(?:ال)?(?:سر|مرور)|المفتاح\s*السري|الباسورد)(?:\s+(?:هو|هي))?\s+)(?!(?:المؤقتة|مؤقتة|الجديدة|الحالية|القديمة|المؤقت|مهمة|مهم|قوية|قوي|طويلة|طويل|ضعيفة|سرية|خاصة|قصير|قصيرة|جديد|جديدة|مكون|مكوّن|الواي|الوايفاي|wifi|البريد|الإيميل|الايميل|الحساب|البنك|الخاص|انتهى|انتهت|منتهي|منتهية|خاطئ|خاطئة|مطلوب|مطلوبة)(?:\s|$))[^\s"',}]+/gi,
    // v5.189 رمز الدخول مطلوب was redacted
    // v5.177: 'password is hunter2' and bare 'otp/PIN 123456' leaked.
    /((?:password|passwd|passcode|secret|token|pwd)(?:\s+is\s+|\s*[:=]\s*))(?!(?:rotated|required|missing|expired|changed|updated|stored|invalid|valid|weak|strong|short|long|new|old|wrong|correct|protected|encrypted|hashed|saved|shared|leaked|compromised|reset|revoked|disabled|enabled|active|inactive)\b)[^\s\"',}]+/gi,
    // v5.190 secret is rotated was redacted
    /((?:verification|login|one[-\s]?time|2fa|security)\s+code\s*(?:is\s+)?[:=]?\s*)(?:\d{3,}|(?=[^\s]*\d)[^\s"',}]+)/gi,
    // v5.191 verification/security/one-time code abc123 leaked
    /((?:session|cookie)\s*[:=]\s*)[^\s"',}]+/gi,
    // v5.178 session=/cookie:
    /((?:secret|private)\s+key\s+)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.178 'secret key abc'
    /((?:pass)\s*[:=]\s*)[^\s\"',}]+/gi,
    // v5.178 pass: (colon only; 'pass the exam' safe)
    /((?:passwd|pwd)\s+)[^\s\"',}]+/gi,
    // v5.178 'passwd abc' leaked
    /((?:otp(?:\s+code)?|pin(?:\s+code)?|cvv)\s*(?:is\s+)?[:=]?\s*)(?:\d{3,}|(?=[^\s]*\d)[^\s"',}]+)/gi,
    // v5.191 otp abc123 leaked (digits-only)
    /((?:api[- ]?key|auth\s+token|my\s+password)\s+(?:is\s+)?)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.181 api key is leaked
    /((?:recovery|backup)\s+code\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.181 recovery/backup code leaked (concept innocent)
    /((?:session\s+id|authorization)\s*[:=]?\s*(?:bearer\s+)?)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.181 session id/authorization leaked
    /((?:wi-?fi\s+password)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.181 wifi password leaked
    /((?:(?:seed|recovery|backup)\s+phrase|mnemonic(?:\s+phrase)?)\s*(?:is\s+)?[:=]?\s*)(?!(?:explained|concept|safety|backup)\b)[a-z]+(?:\s+[a-z]+){2,}/gi,
    // v5.188 recovery phrase leaked
    /((?:account\s+number|رقم\s+الحساب)(?:\s+(?:هو|هي|is))?\s*[:=]?\s*)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi,
    // v5.181 account number/رقم الحساب leaked
    /((?:رمز|كود)\s*(?:التأكيد|التاكيد|الأمان|الامان)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|قصير|قصيرة|جديد|جديدة|طويل|طويلة|منتهي|منتهية|خاطئ|مطلوب|قوي|قوية)(?:\s|$))[^\s"',}]+/gi,
    // v5.191 رمز الأمان مهم was redacted
    /((?:card\s+number|رقم\s+البطاقة|iban)\s*[:=]?\s*)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi,
    // v5.180 card/IBAN leaked
    /((?:refresh|access|bearer|session|api)\s+token\s+)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.183 session/api token leaked
    /((?:ssh\s+key|encryption\s+key|client\s+secret)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.182 ssh/encryption/client-secret leaked
    /((?:credit\s+card|bank\s+account|passport\s+number|national\s+id)\s*(?:is\s+)?[:=]?\s*)(?!(?:is|on|in|format|required|expired|payment|failed)\b)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi,
    // v5.182 credit-card/passport leaked (concept innocent)
    /((?:database|admin|email|account|user)\s+password\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.182 database/admin password leaked
    /((?:رقم\s+(?:الهوية|الجواز)|رمز\s+الاسترداد)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهمة|مهم|قوية|طويلة|قصير|قصيرة|جديد|جديدة|مكون|مكوّن|مطلوب|مطلوبة)(?:\s|$))[^\s"',}]+/gi,
    // v5.189 رقم الهوية مطلوب was redacted
    /((?:master|signing|auth|access)\s+key\s+(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.183 master/signing/auth/access key leaked
    /((?:webhook\s+secret|security\s+answer)\s+(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.183 webhook secret/security answer leaked
    /((?:مفتاح\s+الوصول)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهمة|مهم|قوية|طويلة)(?:\s|$))[^\s"',}]+/gi,
    // v5.183 مفتاح الوصول leaked
    /((?:consumer|signing|api|app)\s+secret\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.184 consumer/api secret leaked
    /((?:gpg|client)\s+key\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.184 gpg/client key leaked
    /((?:db\s+password|(?:id|csrf|xsrf)\s+token)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.184 db password/id token leaked
    /((?:confirmation|access)\s+code\s*(?:is\s+)?[:=]?\s*)(?:\d{3,}|(?=[^\s]*\d)[^\s\"',}]+)/gi,
    // v5.184 confirmation/access code leaked
    /((?:passcode)\s*(?:is\s+)?[:=]?\s*)\d{3,}/gi,
    // v5.184 bare passcode leaked
    /((?:مفتاح\s+التشفير)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهمة|مهم|قوية|طويلة)(?:\s|$))[^\s"',}]+/gi,
    // v5.184 مفتاح التشفير leaked
    /((?:license\s+key|activation\s+code|(?:verification|reset)\s+token)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.185 license-key/activation-code leaked
    /((?:reset|auth)\s+code\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.188 auth code abc123 leaked (digits-only)
    /((?:jwt\s+secret|private\s+token|one[-\s]?time\s+password|(?:temporary|app|master)\s+password|(?:network|product|serial|cd)\s+key)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.186 jwt-secret/product-key leaked
    /((?:session|auth)\s+cookie\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.187 session/auth cookie leaked
    /((?:الرمز\s+السري|رمز\s+سري)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة)(?:\s|$))[^\s"',}]+/gi,
    // v5.187 الرمز السري leaked, قصير innocent
    /((?:رمز\s+المرور)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة)(?:\s|$))[^\s"',}]+/gi,
    // v5.186 رمز المرور leaked, قصير innocent
    /((?:كلمه\s+المرور|رقم\s+سري|مفتاح\s+سري)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة|انتهى|منتهي|خاطئ)(?:\s|$))[^\s"',}]+/gi,
    // v5.188 كلمه المرور/رقم سري/مفتاح سري leaked
    /((?:كود\s+سري|كلمه\s+السر|الكلمة\s+السرية|مفتاح\s+الدخول)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة|انتهى|منتهي|خاطئ|مطلوب)(?:\s|$))[^\s"',}]+/gi,
    // v5.189 كود سري/كلمه السر/مفتاح الدخول leaked
    /((?:بطاقة\s+ائتمان|بطاقه\s+ائتمان)(?:\s+(?:هو|هي|رقمها))?\s*[:=]?\s*)(?=[0-9 -]*\d)[0-9][0-9 -]{5,}/gi,
    // v5.189 بطاقة ائتمان leaked (منتهية innocent: no digits)
    /((?:secret\s+word|magic\s+word)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.189 secret/magic word leaked
    /((?:كلمة\s+(?:الدخول|دخول|العبور|عبور)|(?:ال)?عبارة\s+سرية|العبارة\s+السرية|توكن\s+(?:الدخول|الوصول)|مفتاح\s+المحفظة|عنوان\s+المحفظة)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:قصير|قصيرة|جديد|جديدة|مكون|مكوّن|طويل|طويلة|مهم|مهمة|انتهى|منتهي|منتهية|خاطئ|مطلوب|قوية|قوي)(?:\s|$))[^\s\"',}]+/gi,
    // v5.190 كلمة دخول/عبارة سرية/توكن الدخول leaked
    /((?:رقم\s+(?:الآيبان|الايبان|المحفظة)|الآيبان|الايبان)(?:\s+(?:هو|هي))?\s*[:=]?\s*)(?=[0-9A-Za-z -]*\d)[0-9A-Za-z][0-9A-Za-z -]{5,}/gi,
    // v5.190 رقم الآيبان/المحفظة leaked (مطلوب innocent)
    /((?:pass\s+phrase|passphrase)\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s\"',}]+/gi,
    // v5.190 pass phrase leaked (concept innocent)
    /((?:كلمة\s+التحقق|كلمة\s+السر\s+المؤقتة|كلمة\s+المرور\s+المؤقتة|كلمة\s+سر\s+مؤقتة|رقم\s+التحقق|رمز\s+التفعيل|رمز\s+الاستعادة|رمز\s+OTP|كود\s+OTP|توكن)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|قصير|قصيرة|جديد|جديدة|طويل|طويلة|منتهي|منتهية|خاطئ|مطلوب|قوي|قوية|الدخول|الوصول)(?:\s|$))(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.191 كلمة التحقق/كلمة السر المؤقتة/توكن/رمز OTP leaked
    /((?:seed|recovery|backup)\s+phrase\s*(?:is\s+)?[:=]?\s*)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.191 seed/recovery phrase abc123 leaked (3-word only)
    /((?:password|passwd|passcode|secret|token|pwd|cookie)\s+)(?!(?:expired|required|policy|format|banner|consent)\b)(?=[^\s]*\d)[^\s"',}]+/gi,
    // v5.191 bare password/secret/token abc123 leaked (digit-gated)
    /((?:session[_-]?id|session)\s*[:=]?\s*)(?!(?:expired|required|policy|format|management|timeout|duration|length|count|id)\b)(?=[^\s]*\d)(?=[^\s]*[a-z])[^\s"',}]+/gi,
    // v5.193 session_id/session abc123 leaked (session 2024 innocent)
    /((?:رمز\s+تسجيل\s+الدخول)(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:مهم|مهمة|منتهي|منتهية|خاطئ|مطلوب|مطلوبة|جديد|جديدة)(?:\s|$))[^\s"',}]+/gi,
    // v5.193 رمز تسجيل الدخول leaked
    /((?:private[_-]?key|رمز\s+(?:الاحتياط|احتياطي))(?:\s+(?:هو|هي))?\s*[:=]?\s+)(?!(?:required|expired|important|missing|مهم|مهمة|منتهي|منتهية|مطلوب|مطلوبة|جديد|جديدة)(?:\s|$))[^\s"',}]+/gi,
    // v5.194 private_key/رمز الاحتياط leaked
    /((?:(?:api|encryption|decryption|signing|access|secret|master|session|auth|ssh|gpg|client|server|device|wallet|license|product|activation|registration|root|admin|service|refresh|jwt|vault|serial|pgp|recovery|backup|deploy|release|consumer|merchant|payment|stripe|gemini|openai|supabase|firebase|aws|gcp|azure|heroku|cert|tls|ssl|hmac|nonce|iv)[_-]key|(?:otp|pin|pass|recovery|backup|verification|login|security|confirm|activation|reset|invite|auth|access|private|secret)[_-]code|seed[_-]phrase|(?:private|secret)[_-]seed|mnemonic|magic[_-]link)(?:\s+is)?\s*[:=]?\s+)(?!(?:required|expired|important|missing|rotated|invalid|valid|policy|format|management)(?:\s|$))[^\s"',}]+/gi,
    // v5.198 decryption/client/license _key, login/security _code, seed_phrase/mnemonic/magic_link leaked
    /((?:^|\s)سر\s+)(?=[^\s]*\d)[^\s"',}]+/gi
    // v5.189 bare سر abc123 leaked (السر مهم innocent)
  ];
  function secretValues(keys) {
    var out = [];
    if (!keys) return out;
    var list = Array.isArray(keys) ? keys : typeof keys === "object" ? Object.values(keys) : [keys];
    list.forEach(function(k) {
      var v = typeof k === "string" ? k : k && typeof k === "object" ? k.value || k.key || "" : "";
      v = String(v || "").trim();
      if (v.length >= 4) out.push(v);
    });
    return out.sort(function(a, b) {
      return b.length - a.length;
    });
  }
  function redactSecrets(text, keys) {
    var out = String(text == null ? "" : text);
    secretValues(keys).forEach(function(v) {
      out = out.split(v).join("[REDACTED]");
    });
    SECRET_PATTERNS.forEach(function(re) {
      out = out.replace(re, function(m, g1, g2) {
        if (typeof g1 === "string" && typeof g2 === "string") return g1 + "[REDACTED]" + g2;
        if (typeof g1 === "string") return g1 + "[REDACTED]";
        return "[REDACTED]";
      });
    });
    return out;
  }
  var SECRET_FIELD = /^(authorization|auth|credentials?|pin|otp|cvv|passcode|cookie|cookievalue|sessioncookie|authcookie|bearer|iban|cardnumber|card_number|csrf|xsrf)$|(?:otp|pin|cvv|verification|security|recovery|backup|auth|login|confirmation|activation)code$|(?:seedphrase|accountnumber|mnemonic|creditcard|passportnumber|nationalid|bankaccount|encryptionkey|sshkey|accesskey|authkey|masterkey|signingkey|securityanswer|secretquestion|licensekey|passphrase|recoverykey|backupkey|seedwords|mnemonicwords|secretanswer|sessionkey|databaseurl|connectionstring|(?:private|recovery|backup|secret)phrase)$|passwordhint$|(?:api[_-]?key|gemini[_-]?key|private[_-]?key|secret[_-]?key|token|secret|password|passwd|session(?:id)?)$|(?:routingnumber|sortcode|taxid|ssn|socialsecurity|driverslicense|biometric|fingerprint|faceid|voiceprint|dateofbirth|nationalinsurance|nhsnumber|medicalrecordnumber|patientid|imei|macaddress|ipaddress|phonenumber|emailaddress|homeaddress|gpscoordinates|visanumber|residencepermit)$|(?:bloodtype|diagnosis|prescription|salary|cardexpiry|mothermaidenname|placeofbirth|nationality|religion|maritalstatus|emergencycontact|insurancenumber|policynumber|studentid|employeeid|serialnumber|imsi|iccid|walletaddress|bloodpressure|medicalhistory|allergies|nextofkin|guardianname|taxnumber|vatnumber|driverlicense|branchcode|creditscore|annualincome|monthlysalary|homephone|workphone|personalemail|workemail|spousename|childrennames|height|weight|bmi|gender|age|birthdate|phone|mobile|address|city|country|zipcode|postalcode|bloodgroup|chronicdiseases|medications|surgeries|familyhistory|smokingstatus|alcoholuse|pregnancystatus|insuranceid|memberid|userid|salaryband|income|debt|loanamount|bankbalance|cardlast4|mothername|fathername|spouse|children|emergencyphone|workaddress|licensenumber|platenumber|vin|deviceserial|mac|uuid|fingerprintid|email|username|fullname|medicalrecord|nationalnumber|occupation|employer|schoolname|universityid|politicalview|sexualorientation|healthcondition|disability|religiousbelief|genderidentity|medication|criminalrecord|geneticdata|politicalaffiliation|unionmembership|mentalhealth|hivstatus|citizenship|locationhistory|browsinghistory|searchhistory|simnumber|loginhistory|callhistory|messagehistory|mobilenumber|advertisingid|biometricdata|preciselocation|wifissid|cookieid|healthdata|passwordhash|cookies|medicalrecords|diagnosishistory|labresults|prescriptions|chathistory|healthrecords|patienthistory|bloodresults|financialrecords|bankaccounts|creditcards|passwords|secrets|tokens|apikeys|privatenotes|personaldata|emailhistory|paymenthistory|orderhistory|diagnoses|treatments|vaccinations|insuranceinfo|xrayresults|scanresults|heartrate|therapynotes|counselingnotes|dnadata|gpshistory|smshistory|contactlist|phonenumbers|emailaddresses|birthcertificate|marriagecertificate|taxrecords|loanrecords|creditreport|debtrecords|investmentrecords|stockportfolio|cryptowallet|privatekeys|seedphrases|recoverycodes|backupcodes|otpcodes|pincodes|securityquestions|securityanswers|politicalviews|fertilitydata|menstrualdata|sleepdata|stepcount|calories|nutritiondata|workouthistory|trackingid|cookiedata|authdata|passwordhistory|passwordhints|secretquestions|personalnotes|diaryentries|journalentries)$|^(?:dob|race|dna|pregnancy|addiction)$|كلمة[_ ]?(?:المرور|السر)|الباسورد/i;
  function redactDeep(value, keys, depth) {
    depth = depth || 0;
    if (depth > 12) return null;
    if (typeof value === "string") return redactSecrets(value, keys);
    if (Array.isArray(value)) return value.map(function(v) {
      return redactDeep(v, keys, depth + 1);
    });
    if (value && typeof value === "object") {
      var out = {};
      Object.keys(value).forEach(function(k) {
        if (SECRET_FIELD.test(k)) return;
        Object.defineProperty(out, k, { value: redactDeep(value[k], keys, depth + 1), enumerable: true, writable: true, configurable: true });
      });
      return out;
    }
    return value;
  }
  var LIVE_WS_ENDPOINT = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";
  var LIVE_WS_CONSTRAINED_ENDPOINT = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained";
  var AUTH_TOKENS_URL = "https://generativelanguage.googleapis.com/v1alpha/auth_tokens";
  function buildLiveWsUrl(auth) {
    if (auth && auth.token) return LIVE_WS_CONSTRAINED_ENDPOINT + "?access_token=" + encodeURIComponent(auth.token);
    return null;
  }
  function redactWsUrl(text, keys) {
    var out = String(text == null ? "" : text).replace(/([?&](?:key|access_token)=)[^&\s"']+/gi, "$1[REDACTED]");
    return redactSecrets(out, keys);
  }
  function fetchEphemeralToken(key, fetchImpl, nowMs) {
    var f = fetchImpl || (typeof fetch !== "undefined" ? fetch : null);
    if (!key || !f) return Promise.resolve(null);
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    var body = {
      uses: 1,
      expire_time: new Date(now + 30 * 6e4).toISOString(),
      new_session_expire_time: new Date(now + 2 * 6e4).toISOString()
    };
    return f(AUTH_TOKENS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body)
    }).then(function(r) {
      if (!r || !r.ok) return null;
      return r.json().then(function(j) {
        var name = j && (j.name || j.token || "");
        return typeof name === "string" && name ? name : null;
      }, function() {
        return null;
      });
    }).catch(function() {
      return null;
    });
  }
  function resolveLiveAuth(key, fetchImpl) {
    if (!key) return Promise.resolve({ token: null, key: null, ephemeral: false, disabled: true, reason: "missing_user_key" });
    return fetchEphemeralToken(key, fetchImpl).then(function(token) {
      return token ? { token, ephemeral: true, disabled: false } : { token: null, key: null, ephemeral: false, disabled: true, reason: "ephemeral_unavailable" };
    });
  }
  var DIFFS = ["easy", "medium", "hard"];
  var QTYPES = ["mcq", "tf", "short", "blank"];
  function normDiff(d) {
    if (d === 1 || d === "1") return "easy";
    if (d === 2 || d === "2") return "medium";
    if (d === 3 || d === "3" || d === 4 || d === "4") return "hard";
    var s = String(d || "").trim().toLowerCase();
    if (DIFFS.indexOf(s) >= 0) return s;
    var syn = {
      "\u0633\u0647\u0644": "easy",
      "\u0628\u0633\u064A\u0637": "easy",
      "\u0645\u0628\u062A\u062F\u0626": "easy",
      beginner: "easy",
      basic: "easy",
      "\u0645\u062A\u0648\u0633\u0637": "medium",
      intermediate: "medium",
      moderate: "medium",
      "\u0635\u0639\u0628": "hard",
      "\u0645\u062A\u0642\u062F\u0645": "hard",
      advanced: "hard",
      difficult: "hard"
    };
    return Object.prototype.hasOwnProperty.call(syn, s) ? syn[s] : null;
  }
  function qText(q) {
    return String(q && (q.text != null ? q.text : q.question) || "").trim();
  }
  function qTopic(q) {
    if (!q) return "";
    return String(q.topic || q.subjectName || q.subject || q.subjectId || "").trim();
  }
  function qType(q) {
    var t = q && typeof q.type === "string" ? q.type.trim().toLowerCase() : "";
    if (QTYPES.indexOf(t) >= 0) return t;
    if (q && Array.isArray(q.options)) return "mcq";
    if (q && typeof q.correct === "boolean") return "tf";
    return null;
  }
  function intIndex(v) {
    if (typeof v === "number") return Number.isInteger(v) ? v : null;
    if (typeof v === "string") {
      var t = v.trim().replace(/[\u0660-\u0669]/g, function(d) {
        return String(d.charCodeAt(0) - 1632);
      }).replace(/[\u06F0-\u06F9]/g, function(d) {
        return String(d.charCodeAt(0) - 1776);
      });
      return /^-?\d+$/.test(t) ? Number(t) : null;
    }
    return null;
  }
  function optionIndex(v) {
    var n = intIndex(v);
    if (n != null) return n;
    if (typeof v !== "string") return null;
    var t = v.trim().replace(/^(?:option|choice|الخيار|خيار)\s+/i, "").replace(/^[\[(]\s*/, "").replace(/\s*[\])]$/, "").replace(/[.)]$/, "");
    if (/^[a-hA-H]$/.test(t)) return t.toLowerCase().charCodeAt(0) - 97;
    var ar = "\u0623\u0628\u062C\u062F\u0647\u0648\u0632\u062D".indexOf(t.replace("\u0647\u0640", "\u0647"));
    return ar >= 0 && t.length <= 2 ? ar : null;
  }
  function tfValue(v) {
    if (typeof v === "boolean") return v;
    if (typeof v === "string") {
      var t = v.trim().toLowerCase().replace(/[.!؟?]+$/, "").trim();
      if (["true", "t", "yes", "y", "\u0635\u062D", "\u0635\u062D\u064A\u062D", "\u0635\u0648\u0627\u0628", "\u0646\u0639\u0645", "\u2713", "\u2714"].indexOf(t) >= 0) return true;
      if (["false", "f", "no", "n", "\u062E\u0637\u0623", "\u062E\u0637\u0627", "\u062E\u0627\u0637\u0626", "\u062E\u0627\u0637\u064A\u0621", "\u0644\u0627", "\u2717", "\u2718", "\xD7"].indexOf(t) >= 0) return false;
    }
    return null;
  }
  function answerIndex(q) {
    if (!q) return null;
    var v = q.correct != null ? q.correct : q.answerIndex != null ? q.answerIndex : q.correctIndex;
    if (Array.isArray(v)) return v;
    var n = optionIndex(v);
    if (n != null) return n;
    if (typeof v === "string" && Array.isArray(q.options)) {
      var want = answerNorm(v);
      for (var i = 0; i < q.options.length; i++) if (want && answerNorm(q.options[i]) === want) return i;
    }
    return null;
  }
  function validateExamQuestion(q, opts) {
    opts = opts || {};
    var errors = [], warnings = [];
    var err = function(code, message) {
      errors.push({ code, message });
    };
    var warn = function(code, message) {
      warnings.push({ code, message });
    };
    var req = function(flag, code, message) {
      (opts[flag] === false ? warn : err)(code, message);
    };
    if (!q || typeof q !== "object" || Array.isArray(q)) {
      err("not_object", "Question must be an object.");
      return { valid: false, errors, warnings };
    }
    var text = qText(q);
    if (text.length < 3) err("missing_text", "Question text is missing or too short.");
    var type = qType(q);
    if (!type) err("unknown_type", "Question type must be one of: " + QTYPES.join(", ") + ".");
    if (type === "mcq") {
      var optsArr = Array.isArray(q.options) ? q.options.map(function(o) {
        return String(o == null ? "" : o).trim();
      }) : null;
      if (!optsArr) err("missing_options", "Multiple-choice question needs an options array.");
      else {
        if (optsArr.length < 2) err("too_few_options", "Multiple-choice question needs at least 2 options.");
        if (optsArr.some(function(o) {
          return !o;
        })) err("empty_option", "Every option must be non-empty.");
        var seen = /* @__PURE__ */ Object.create(null);
        optsArr.forEach(function(o) {
          var k = answerNorm(o);
          if (k && seen[k]) err("duplicate_option", 'Options must be distinct: "' + o + '" repeats.');
          seen[k] = true;
        });
        var ai = answerIndex(q);
        if (Array.isArray(ai)) {
          if (ai.length !== 1) err("not_single_answer", "Single-answer question must mark exactly one correct option.");
          else ai = optionIndex(ai[0]);
        }
        if (ai == null || !Number.isInteger(ai)) err("missing_answer_index", "Correct answer index is missing.");
        else if (optsArr.length && (ai < 0 || ai >= optsArr.length)) err("answer_index_out_of_range", "Correct answer index " + ai + " is outside the options range.");
      }
    } else if (type === "tf") {
      var v = q.correct != null ? q.correct : q.answer;
      if (tfValue(v) == null) err("missing_tf_answer", "True/false question needs a boolean correct answer.");
    } else if (type === "short") {
      var ans = (Array.isArray(q.answers) ? q.answers : q.answer ? [q.answer] : []).map(function(a) {
        return String(a || "").trim();
      }).filter(Boolean);
      if (!ans.length) err("missing_answers", "Short-answer question needs at least one accepted answer.");
    } else if (type === "blank") {
      if (!/\[\[[^\]]+\]\]/.test(text)) err("missing_blank", "Fill-in-the-blank text must contain at least one [[answer]].");
    }
    if (!String(q.explanation || "").trim()) req("requireExplanation", "missing_explanation", "Explanation is missing (students need to learn from mistakes).");
    if (!normDiff(q.difficulty)) req("requireDifficulty", "missing_difficulty", "Difficulty must be easy, medium or hard.");
    if (!qTopic(q)) req("requireTopic", "missing_topic", "Topic/subject is missing (needed for weak-topic analysis).");
    return { valid: errors.length === 0, errors, warnings };
  }
  function repairExamQuestion(q) {
    var repairs = [];
    if (!q || typeof q !== "object") return { question: null, repairs: ["not an object"] };
    var out = {};
    Object.keys(q).forEach(function(k) {
      Object.defineProperty(out, k, { value: q[k], enumerable: true, writable: true, configurable: true });
    });
    out.type = qType(q) || q.type;
    if (out.type !== q.type && out.type) repairs.push('inferred type "' + out.type + '"');
    out.text = qText(q);
    if (out.text !== q.text) repairs.push("normalised question text");
    var d = normDiff(q.difficulty);
    if (!d) {
      out.difficulty = "medium";
      repairs.push("defaulted difficulty to medium");
    } else out.difficulty = d;
    if (!qTopic(q)) {
      out.topic = "general";
      repairs.push("defaulted topic to general");
    } else if (!out.topic) out.topic = qTopic(q);
    out.explanation = String(q.explanation || "").trim();
    if (out.type === "mcq" && Array.isArray(q.options)) {
      var ai = answerIndex(q);
      if (Array.isArray(ai) && ai.length === 1) ai = optionIndex(ai[0]);
      var kept = [], alias = {}, seenOpt = /* @__PURE__ */ Object.create(null);
      q.options.forEach(function(o, i) {
        var s = String(o == null ? "" : o).trim();
        if (!s) {
          repairs.push("dropped empty option " + (i + 1));
          return;
        }
        var key = answerNorm(s);
        if (key && seenOpt[key] != null) {
          alias[i] = seenOpt[key];
          repairs.push("dropped duplicate option " + (i + 1));
          return;
        }
        seenOpt[key] = kept.length;
        alias[i] = kept.length;
        kept.push({ s, i });
      });
      var newAi = alias[ai] != null ? alias[ai] : -1;
      if (newAi >= 0 && typeof q.correct === "string" && optionIndex(q.correct) == null)
        repairs.push("converted correct option text to index");
      out.options = kept.map(function(k) {
        return k.s;
      });
      if (newAi >= 0) {
        if (newAi !== ai) repairs.push("remapped answer index after dropping empty options");
        out.correct = newAi;
      } else if (Number.isInteger(ai)) {
        out.correct = ai;
      }
    }
    if (out.type === "tf") {
      var v = q.correct != null ? q.correct : q.answer;
      if (typeof v === "string" && tfValue(v) != null) {
        out.correct = tfValue(v);
        repairs.push("converted true/false string to boolean");
      }
    }
    return { question: out, repairs };
  }
  function validateExamQuestions(list, opts) {
    var accepted = [], rejected = [], repaired = [];
    (Array.isArray(list) ? list : []).forEach(function(q, i) {
      var first = validateExamQuestion(q, opts);
      if (first.valid) {
        accepted.push(q);
        return;
      }
      var r = repairExamQuestion(q);
      if (r.question) {
        var second = validateExamQuestion(r.question, opts);
        if (second.valid) {
          accepted.push(r.question);
          repaired.push({ index: i, repairs: r.repairs });
          return;
        }
        rejected.push({ index: i, errors: second.errors, question: q });
        return;
      }
      rejected.push({ index: i, errors: first.errors, question: q });
    });
    return { accepted, rejected, repaired };
  }
  function normText(s) {
    return String(s == null ? "" : s).normalize("NFKC").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/ؤ/g, "\u0648").replace(/ئ/g, "\u064A").replace(/[\u0660-\u0669]/g, function(d) {
      return String(d.charCodeAt(0) - 1632);
    }).replace(/[\u06F0-\u06F9]/g, function(d) {
      return String(d.charCodeAt(0) - 1776);
    }).replace(/\u066B/g, ".").replace(/(\d)\u066C(?=\d)/g, "$1").replace(/\u066A/g, "%").replace(/(\d),(\d{3})(?!\d)/g, "$1$2").replace(/(^|\s)0,(\d)/g, "$1 0.$2").replace(/(^|\s)%\s*(\d+(?:\.\d+)?)/g, "$1$2 %").replace(/(\d)\.(?=\d)/g, "$1").replace(/[.,;:!?؟،؛"'()[\]{}]/g, " ").replace(/\u0001/g, ".").replace(/\s+/g, " ").trim();
  }
  function blanksOf(text) {
    var out = [], re = /\[\[([\s\S]*?)\]\]/g, m;
    while (m = re.exec(String(text || ""))) out.push(m[1].split("|").map(function(x) {
      return x.trim();
    }));
    return out;
  }
  var AL_KEEP = { "\u0627\u0644\u0644\u0647": 1, "\u0627\u0644\u0630\u064A": 1, "\u0627\u0644\u062A\u064A": 1, "\u0627\u0644\u0627\u0646": 1, "\u0627\u0644\u0644\u0630\u0627\u0646": 1, "\u0627\u0644\u0644\u062A\u0627\u0646": 1, "\u0627\u0644\u0630\u064A\u0646": 1 };
  function answerNorm(v) {
    var sup = { "\u2070": "0", "\xB9": "1", "\xB2": "2", "\xB3": "3", "\u2074": "4", "\u2075": "5", "\u2076": "6", "\u2077": "7", "\u2078": "8", "\u2079": "9", "\u207B": "-" };
    var raw = String(v == null ? "" : v).replace(/[−–]/g, "-").replace(/مائة/g, "\u0645\u0626\u0629").replace(/مائتين|مئتين/g, "\u0645\u0626\u062A\u0627\u0646").replace(/مائتي|مئتي/g, "\u0645\u0626\u062A\u0627").replace(/ألفين|الفين/g, "\u0623\u0644\u0641\u0627\u0646").replace(/مليونين/g, "\u0645\u0644\u064A\u0648\u0646\u0627\u0646").replace(/مليارين/g, "\u0645\u0644\u064A\u0627\u0631\u0627\u0646").replace(/اثنتي\s+عشرة/g, "\u0627\u062B\u0646\u0627 \u0639\u0634\u0631").replace(/\u2044/g, "/").replace(/½/g, " 0.5 ").replace(/⅓/g, " 0.3333 ").replace(/⅔/g, " 0.6667 ").replace(/[αβγδθλπ]/g, function(c) {
      return " " + { "\u03B1": "alpha", "\u03B2": "beta", "\u03B3": "gamma", "\u03B4": "delta", "\u03B8": "theta", "\u03BB": "lambda", "\u03C0": "pi" }[c] + " ";
    }).replace(/\b1st\b/gi, "first").replace(/\b2nd\b/gi, "second").replace(/\b3rd\b/gi, "third").replace(/\b4th\b/gi, "fourth").replace(/\b5th\b/gi, "fifth").replace(/\b(type|stage|class|grade|nerve)\s+(v|x|i)\b/gi, function(m, p, r) {
      return p + " " + { v: 5, x: 10, i: 1 }[r.toLowerCase()];
    }).replace(/\bminus\s+(?=\d)/gi, "-").replace(/(^|\s)\+(?=\d)/g, "$1").replace(/(ملياران|مليونان|ألفان|الفان)\s+ونصف(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a) {
      return " " + { "\u0645\u0644\u064A\u0627\u0631\u0627\u0646": 25e8, "\u0645\u0644\u064A\u0648\u0646\u0627\u0646": 25e5, "\u0623\u0644\u0641\u0627\u0646": 2500, "\u0627\u0644\u0641\u0627\u0646": 2500 }[a] + " ";
    }).replace(/((?:واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه])\s+و(عشرة\s+آلاف|ألفان|ألف|مليونان|مليون|ملياران|مليار)(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var U = { "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9, "\u0639\u0634\u0631": 10, "\u0645\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900 };
      var T = { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 };
      var pa = function(x) {
        var p = x.split(/\s+و/);
        if (p.length === 2) return U[p[0].replace(/[ةه]$/, "")] + T[p[1]];
        if (/\s+عشر$/.test(x)) return 10 + ({ "\u0623\u062D\u062F": 1, "\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627": 2, "\u0627\u062B\u0646\u064A": 2 }[x.split(/\s+/)[0]] || U[x.split(/\s+/)[0].replace(/[ةه]$/, "")]);
        return U[x] != null ? U[x] : U[x.replace(/[ةه]$/, "")];
      };
      var pb = function(x) {
        if (x === "\u0639\u0634\u0631\u0629 \u0622\u0644\u0627\u0641") return 1e4;
        return { "\u0623\u0644\u0641": 1e3, "\u0623\u0644\u0641\u0627\u0646": 2e3, "\u0645\u0644\u064A\u0648\u0646": 1e6, "\u0645\u0644\u064A\u0648\u0646\u0627\u0646": 2e6, "\u0645\u0644\u064A\u0627\u0631": 1e9, "\u0645\u0644\u064A\u0627\u0631\u0627\u0646": 2e9 }[x];
      };
      return " " + (pa(a) + pb(b)) + " ";
    }).replace(/(?<!و)(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(?:ألفا|الفا|ألف|الف)\s+و(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه]|خمسون|خمسين|عشر[ةه]|خمس[ةه]|واحد)(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a, b) {
      return " " + ({ "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 }[a] * 1e3 + { "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100, "\u0645\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0639\u0634\u0631\u0629": 10, "\u0639\u0634\u0631\u0647": 10, "\u062E\u0645\u0633\u0629": 5, "\u062E\u0645\u0633\u0647": 5, "\u0648\u0627\u062D\u062F": 1 }[b]) + " ";
    }).replace(/((?:ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+ملايين|(?<!و)(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+مليونا)\s+و(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه]|خمسون|خمسين|عشر[ةه]|خمس[ةه]|واحد)(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var U = { "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9, "\u0639\u0634\u0631": 10 };
      var base = /\s+ملايين$/.test(a) ? U[a.split(/\s+/)[0].replace(/[ةه]$/, "")] * 1e6 : { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 }[a.split(/\s+/)[0]] * 1e6;
      return " " + (base + { "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100, "\u0645\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0639\u0634\u0631\u0629": 10, "\u0639\u0634\u0631\u0647": 10, "\u062E\u0645\u0633\u0629": 5, "\u062E\u0645\u0633\u0647": 5, "\u0648\u0627\u062D\u062F": 1 }[b]) + " ";
    }).replace(/(مئتا|مائتا|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه])\s+ألف\s+و(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه]|خمسون|خمسين|عشر[ةه]|خمس[ةه]|واحد)(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var H = { "\u0645\u0626\u062A\u0627": 200, "\u0645\u0627\u0626\u062A\u0627": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900 };
      return " " + (H[a] * 1e3 + { "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100, "\u0645\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0639\u0634\u0631\u0629": 10, "\u0639\u0634\u0631\u0647": 10, "\u062E\u0645\u0633\u0629": 5, "\u062E\u0645\u0633\u0647": 5, "\u0648\u0627\u062D\u062F": 1 }[b]) + " ";
    }).replace(/مئتان\s+ألفا(?![؀-ۿ])/g, " 200000 ").replace(/(?<!و)(مئتان\s+وخمسون|خمسون|مئ[ةه])\s+وعشرة\s+آلاف(?!\s+و)(?![؀-ۿ])/g, function(m, a) {
      return " " + ({ "\u0645\u0626\u062A\u0627\u0646 \u0648\u062E\u0645\u0633\u0648\u0646": 250, "\u062E\u0645\u0633\u0648\u0646": 50, "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100 }[a] + 1e4) + " ";
    }).replace(/ألفاً(?![؀-ۿ])/g, " 1000 ").replace(/مليوناً(?![؀-ۿ])/g, " 1000000 ").replace(/ملياراً(?![؀-ۿ])/g, " 1000000000 ").replace(/(مئتان|مائتان|ثلاثمئة|أربعمئة|خمسمئة|ستمئة|سبعمئة|ثمانمئة|تسعمئة|مئة|عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+و(ألفان|ألف|مليونان|مليون|ملياران|مليار)(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var A = { "\u0645\u0626\u0629": 100, "\u0645\u0626\u062A\u0627\u0646": 200, "\u0645\u0627\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 };
      return " " + (A[a] + { "\u0623\u0644\u0641": 1e3, "\u0623\u0644\u0641\u0627\u0646": 2e3, "\u0645\u0644\u064A\u0648\u0646": 1e6, "\u0645\u0644\u064A\u0648\u0646\u0627\u0646": 2e6, "\u0645\u0644\u064A\u0627\u0631": 1e9, "\u0645\u0644\u064A\u0627\u0631\u0627\u0646": 2e9 }[b]) + " ";
    }).replace(/مليون\s+و(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(?:ألفا|الفا|ألف|الف)(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var H = { "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100, "\u0645\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900 };
      var T = { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 };
      return " " + (1e6 + (H[a] + T[b]) * 1e3) + " ";
    }).replace(/(?<!و\s*)(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])\s+و(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+آلاف(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var H = { "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100, "\u0645\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900 };
      var U = { "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9 };
      return " " + (H[a] + U[b.replace(/[ةه]$/, "")]) * 1e3 + " ";
    }).replace(/(?<!و\s*)(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])\s+و(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+(ألف|الف|مليون|مليار)(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a, b, c) {
      var H = { "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100, "\u0645\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900 };
      var U = { "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9 };
      return " " + (H[a] + U[b.replace(/[ةه]$/, "")]) * (c === "\u0645\u0644\u064A\u0627\u0631" ? 1e9 : c === "\u0645\u0644\u064A\u0648\u0646" ? 1e6 : 1e3) + " ";
    }).replace(/(?<!و\s*)(مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه])\s+(ألف|الف|مليون|مليار)(?!\s+و)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var H = { "\u0645\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900 };
      return " " + H[a] * (b === "\u0645\u0644\u064A\u0627\u0631" ? 1e9 : b === "\u0645\u0644\u064A\u0648\u0646" ? 1e6 : 1e3) + " ";
    }).replace(/((?:ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+آلاف|(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر\s+ألفا|ملياران|مليار|مليونان|مليون|ألفان|الفان|ألف|الف|مئ[ةه]\s+(?:ألف|مليون)|مئتان\s+ألف|مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])\s+و((?:مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])(?:\s+(?:ألف|مليون))?(?:\s+و(?:(?:مئتان|ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])(?:\s+و(?:(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر|(?:واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين))?|(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر|(?:واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين))?|(?:أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر|(?:واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(?:عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var H = { "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100, "\u0645\u0626\u062A\u0627\u0646": 200, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900, "\u0623\u0644\u0641": 1e3, "\u0627\u0644\u0641": 1e3, "\u0623\u0644\u0641\u0627\u0646": 2e3, "\u0627\u0644\u0641\u0627\u0646": 2e3, "\u0645\u0644\u064A\u0648\u0646": 1e6, "\u0645\u0644\u064A\u0648\u0646\u0627\u0646": 2e6, "\u0645\u0644\u064A\u0627\u0631": 1e9, "\u0645\u0644\u064A\u0627\u0631\u0627\u0646": 2e9 };
      var U = { "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9, "\u0639\u0634\u0631": 10, "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 };
      var base = H[a];
      if (base == null) base = /\s+مليون$/.test(a) ? H[a.split(/\s+/)[0]] * 1e6 : /\s+ألفا?$/.test(a) ? (/\s+عشر\s/.test(a) ? 10 + U[a.split(/\s+/)[0].replace(/[ةه]$/, "").replace("\u0627\u062D\u062F", "\u0648\u0627\u062D\u062F").replace("\u0623\u062D\u062F", "\u0648\u0627\u062D\u062F").replace("\u0627\u062B\u0646\u0627", "\u0627\u062B\u0646\u0627\u0646").replace("\u0627\u062B\u0646\u064A", "\u0627\u062B\u0646\u0627\u0646")] : H[a.split(/\s+/)[0]]) * 1e3 : U[a.split(/\s+/)[0].replace(/[ةه]$/, "")] * 1e3;
      var pv = function(x) {
        if (H[x] != null) return H[x];
        if (/\s+مليون$/.test(x)) return H[x.split(/\s+/)[0]] * 1e6;
        if (/\s+ألف$/.test(x)) return H[x.split(/\s+/)[0]] * 1e3;
        if (/\s+عشر$/.test(x)) return 10 + U[x.split(/\s+/)[0].replace(/[ةه]$/, "").replace("\u0627\u062D\u062F", "\u0648\u0627\u062D\u062F").replace("\u0623\u062D\u062F", "\u0648\u0627\u062D\u062F").replace("\u0627\u062B\u0646\u0627", "\u0627\u062B\u0646\u0627\u0646").replace("\u0627\u062B\u0646\u064A", "\u0627\u062B\u0646\u0627\u0646")];
        return U[x.replace(/[ةه]$/, "")];
      };
      var tail = b.split(/\s+و/).reduce(function(sum, x) {
        return sum + pv(x);
      }, 0);
      return " " + (base + tail) + " ";
    }).replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه])\s+وثلاث[ةه]\s+أرباع/g, function(m, a) {
      return " " + ({ "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B\u0629": 3, "\u062B\u0644\u0627\u062B\u0647": 3, "\u0623\u0631\u0628\u0639\u0629": 4, "\u0627\u0631\u0628\u0639\u0647": 4, "\u062E\u0645\u0633\u0629": 5, "\u062E\u0645\u0633\u0647": 5 }[a] + 0.75) + " ";
    }).replace(/(أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر\s+(ألفا?|الفا?|مليونا?|مليارا?)(?![\u0600-\u06FF])/g, function(m, a, b) {
      return " " + { "\u0623\u062D\u062F": 11, "\u0627\u062D\u062F": 11, "\u0627\u062B\u0646\u0627": 12, "\u0627\u062B\u0646\u064A": 12, "\u062B\u0644\u0627\u062B\u0629": 13, "\u062B\u0644\u0627\u062B\u0647": 13, "\u0623\u0631\u0628\u0639\u0629": 14, "\u0627\u0631\u0628\u0639\u0647": 14, "\u062E\u0645\u0633\u0629": 15, "\u062E\u0645\u0633\u0647": 15, "\u0633\u062A\u0629": 16, "\u0633\u062A\u0647": 16, "\u0633\u0628\u0639\u0629": 17, "\u0633\u0628\u0639\u0647": 17, "\u062B\u0645\u0627\u0646\u064A\u0629": 18, "\u062B\u0645\u0627\u0646\u064A\u0647": 18, "\u062A\u0633\u0639\u0629": 19, "\u062A\u0633\u0639\u0647": 19 }[a] * (/مليار/.test(b) ? 1e9 : /مليون/.test(b) ? 1e6 : 1e3) + " ";
    }).replace(/مليونان\s+ونصف|مليونين\s+ونصف/g, " 2500000 ").replace(/مليار\s+ونصف/g, " 1500000000 ").replace(/مليون\s+ونصف/g, " 1500000 ").replace(/مئتان\s+ألف(?![\u0600-\u06FF])/g, " 200000 ").replace(/مئتا\s+مليار|مائتا\s+مليار/g, " 200000000000 ").replace(/مئ[ةه]\s+مليار/g, " 100000000000 ").replace(/(خمسمئ[ةه]|أربعمئ[ةه]|ثلاثمئ[ةه])\s+مليون/g, function(m, a) {
      return " " + { "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300 }[a] * 1e6 + " ";
    }).replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+تريليونات/g, function(m, a) {
      return " " + { "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9, "\u0639\u0634\u0631": 10 }[a.replace(/[ةه]$/, "")] * 1e12 + " ";
    }).replace(/تريليونان|تريليونين|تريليونا(?![\u0600-\u06FF])/g, " 2000000000000 ").replace(/تريليون/g, " 1000000000000 ").replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(?:ألفا|الفا)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var A = { "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9 }[a.replace(/[ةه]$/, "")];
      var B = { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 }[b];
      return " " + (A + B) * 1e3 + " ";
    }).replace(/مئتان\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(?:ألفا|الفا)(?![\u0600-\u06FF])/g, function(m, b) {
      return " " + (200 + { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 }[b]) * 1e3 + " ";
    }).replace(/(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)\s+(ألفا|الفا|ألف|الف|مليونا|مليارا)(?![\u0600-\u06FF])/g, function(m, a, b) {
      var T = { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 }[a];
      return " " + T * (b === "\u0645\u0644\u064A\u0648\u0646\u0627" ? 1e6 : b === "\u0645\u0644\u064A\u0627\u0631\u0627" ? 1e9 : 1e3) + " ";
    }).replace(/(مئ[ةه]|ألف|الف)\s+و(أحد|احد|اثنا|اثني)\s+عشر/g, function(m, a, b) {
      return " " + ((/مئ/.test(a) ? 100 : 1e3) + (/أحد|احد/.test(b) ? 11 : 12)) + " ";
    }).replace(/ثلاث[ةه]\s+[أا]رباع/g, " 0.75 ").replace(/أحد\s+عشر|احد\s+عشر/g, " 11 ").replace(/اثنا\s+عشر|اثني\s+عشر|اثنا\s+عشره/g, " 12 ").replace(/ثلاث[ةه]\s+عشر/g, " 13 ").replace(/أربع[ةه]\s+عشر|اربعه\s+عشر/g, " 14 ").replace(/خمس[ةه]\s+عشر/g, " 15 ").replace(/ست[ةه]\s+عشر/g, " 16 ").replace(/سبع[ةه]\s+عشر/g, " 17 ").replace(/ثماني[ةه]\s+عشر|ثمانيه\s+عشر/g, " 18 ").replace(/تسع[ةه]\s+عشر/g, " 19 ").replace(/(مئ[ةه]|مئتان|ألفان|الفان|ألف|الف)\s+و(واحد|اثنان|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)/g, function(m, a, b, c) {
      return " " + ((/مئتان/.test(a) ? 200 : /ألفان|الفان/.test(a) ? 2e3 : /ألف|الف/.test(a) ? 1e3 : 100) + { "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9 }[b.replace(/[ةه]$/, "")] + { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 }[c]) + " ";
    }).replace(/ألفان|الفان|ألفين|الفين/g, " 2000 ").replace(/واحد\s+ونصف/g, " 1.5 ").replace(/اثنان\s+ونصف|اثنين\s+ونصف/g, " 2.5 ").replace(/ناقص\s+(?=\d|خمس|ارب|أربع|ثلاث|اثن|واحد|ست|سبع|ثمان|تسع|عشر|مئ|ماي|ألف|الف|مليون|نصف|ربع|ثلث|صفر)/g, "-").replace(/(ثلاث|أربع|خمس|ست|سبع|ثماني|ثمان|تسع)\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)(?![\u0600-\u06FF])/g, function(m, a, b) {
      return " " + ({ "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062B\u0645\u0627\u0646": 8, "\u062A\u0633\u0639": 9 }[a] + { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 }[b]) + " ";
    }).replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+أنصاف/g, function(m, a) {
      return " " + { "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9, "\u0639\u0634\u0631": 10 }[a.replace(/[ةه]$/, "")] / 2 + " ";
    }).replace(/مئ[ةه]\s+و(أحد|احد|اثنا|اثني|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+عشر/g, function(m, a) {
      return " " + (100 + { "\u0623\u062D\u062F": 11, "\u0627\u062D\u062F": 11, "\u0627\u062B\u0646\u0627": 12, "\u0627\u062B\u0646\u064A": 12, "\u062B\u0644\u0627\u062B": 13, "\u0623\u0631\u0628\u0639": 14, "\u062E\u0645\u0633": 15, "\u0633\u062A": 16, "\u0633\u0628\u0639": 17, "\u062B\u0645\u0627\u0646\u064A": 18, "\u062A\u0633\u0639": 19 }[a.replace(/[ةه]$/, "")]) + " ";
    }).replace(/(?:مئ[ةه]|100)\s+و\s*(1[1-9])(?![0-9])/g, function(m, a) {
      return " " + (100 + +a) + " ";
    }).replace(/(نصف|ربع|ثلث)\s+(مليون|مليار|ألف|الف)(?![\u0600-\u06FF])/g, function(m, a, b) {
      return " " + { "\u0646\u0635\u0641": 0.5, "\u0631\u0628\u0639": 0.25, "\u062B\u0644\u062B": 1 / 3 }[a] * (b === "\u0645\u0644\u064A\u0627\u0631" ? 1e9 : b === "\u0645\u0644\u064A\u0648\u0646" ? 1e6 : 1e3) + " ";
    }).replace(/(صفر|واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|\d+)\s+فاصلة\s+(?:(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين)|(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه]|صفر|\d+))/g, function(m, a, b1, b2, b3) {
      var N = { "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B\u0629": 3, "\u062B\u0644\u0627\u062B\u0647": 3, "\u0623\u0631\u0628\u0639\u0629": 4, "\u0627\u0631\u0628\u0639\u0647": 4, "\u062E\u0645\u0633\u0629": 5, "\u062E\u0645\u0633\u0647": 5, "\u0633\u062A\u0629": 6, "\u0633\u062A\u0647": 6, "\u0633\u0628\u0639\u0629": 7, "\u0633\u0628\u0639\u0647": 7, "\u062B\u0645\u0627\u0646\u064A\u0629": 8, "\u062B\u0645\u0627\u0646\u064A\u0647": 8, "\u062A\u0633\u0639\u0629": 9, "\u062A\u0633\u0639\u0647": 9, "\u0639\u0634\u0631\u0629": 10, "\u0639\u0634\u0631\u0647": 10, "\u0635\u0641\u0631": 0 };
      var T = { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90 };
      var A = /^\d+$/.test(a) ? +a : N[a];
      var B = b1 ? String(N[b1] + T[b2]) : /^\d+$/.test(b3) ? b3 : String(N[b3]);
      return " " + A + "." + B + " ";
    }).replace(/ألف\s+و(ثلاثمئ[ةه]|أربعمئ[ةه]|خمسمئ[ةه]|ستمئ[ةه]|سبعمئ[ةه]|ثمانمئ[ةه]|تسعمئ[ةه]|مئ[ةه])/g, function(m, a) {
      return " " + (1e3 + { "\u062B\u0644\u0627\u062B\u0645\u0626\u0629": 300, "\u062B\u0644\u0627\u062B\u0645\u0626\u0647": 300, "\u0623\u0631\u0628\u0639\u0645\u0626\u0629": 400, "\u0623\u0631\u0628\u0639\u0645\u0626\u0647": 400, "\u062E\u0645\u0633\u0645\u0626\u0629": 500, "\u062E\u0645\u0633\u0645\u0626\u0647": 500, "\u0633\u062A\u0645\u0626\u0629": 600, "\u0633\u062A\u0645\u0626\u0647": 600, "\u0633\u0628\u0639\u0645\u0626\u0629": 700, "\u0633\u0628\u0639\u0645\u0626\u0647": 700, "\u062B\u0645\u0627\u0646\u0645\u0626\u0629": 800, "\u062B\u0645\u0627\u0646\u0645\u0626\u0647": 800, "\u062A\u0633\u0639\u0645\u0626\u0629": 900, "\u062A\u0633\u0639\u0645\u0626\u0647": 900, "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100 }[a]) + " ";
    }).replace(/ستمئ[ةه]/g, " 600 ").replace(/سبعمئ[ةه]/g, " 700 ").replace(/ثمانمئ[ةه]/g, " 800 ").replace(/تسعمئ[ةه]/g, " 900 ").replace(/اثنتا\s+عشر[ةه]|إحدى\s+عشر[ةه]|احدى\s+عشر[ةه]/g, function(m) {
      return /اثنتا/.test(m) ? " 12 " : " 11 ";
    }).replace(/مئ[ةه]\s+و(واحد|اثنان|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])/g, function(m, a) {
      return " " + (100 + { "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u062B\u0644\u0627\u062B\u0629": 3, "\u062B\u0644\u0627\u062B\u0647": 3, "\u0623\u0631\u0628\u0639\u0629": 4, "\u0623\u0631\u0628\u0639\u0647": 4, "\u062E\u0645\u0633\u0629": 5, "\u062E\u0645\u0633\u0647": 5, "\u0633\u062A\u0629": 6, "\u0633\u062A\u0647": 6, "\u0633\u0628\u0639\u0629": 7, "\u0633\u0628\u0639\u0647": 7, "\u062B\u0645\u0627\u0646\u064A\u0629": 8, "\u062B\u0645\u0627\u0646\u064A\u0647": 8, "\u062A\u0633\u0639\u0629": 9, "\u062A\u0633\u0639\u0647": 9, "\u0639\u0634\u0631\u0629": 10, "\u0639\u0634\u0631\u0647": 10 }[a]) + " ";
    }).replace(/(واحدة|واحده|واحد|إحدى|احدى|اثنتان|اثنتين|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|اربعه|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه])\s+و\s*(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|ستون|سبعون|ثمانون|تسعون)/g, function(m, a, b) {
      var A = { "\u0648\u0627\u062D\u062F\u0629": 1, "\u0648\u0627\u062D\u062F\u0647": 1, "\u0648\u0627\u062D\u062F": 1, "\u0625\u062D\u062F\u0649": 1, "\u0627\u062D\u062F\u0649": 1, "\u0627\u062B\u0646\u062A\u0627\u0646": 2, "\u0627\u062B\u0646\u062A\u064A\u0646": 2, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u0627\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9 };
      var B = { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90 };
      return " " + ((A[a] != null ? A[a] : A[a.replace(/[ةه]$/, "")]) + B[b]) + " ";
    }).replace(/مئ[ةه]\s+و\s*(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|ستون|سبعون|ثمانون|تسعون)/g, function(m, b) {
      return " " + (100 + { "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90 }[b]) + " ";
    }).replace(/ألف\s+ومئ[ةه]|الف\s+وميه/g, " 1100 ").replace(/مئتان\s+و\s*خمسون|ميتان\s+وخمسون/g, " 250 ").replace(/ثلاثمئ[ةه]/g, " 300 ").replace(/أربعمئ[ةه]|اربعمئ[ةه]/g, " 400 ").replace(/خمسمئ[ةه]/g, " 500 ").replace(/ثلاث\s+عشر[ةه]/g, " 13 ").replace(/أربع\s+عشر[ةه]|اربع\s+عشر[ةه]/g, " 14 ").replace(/خمس\s+عشر[ةه]/g, " 15 ").replace(/ست\s+عشر[ةه]/g, " 16 ").replace(/سبع\s+عشر[ةه]/g, " 17 ").replace(/ثماني\s+عشر[ةه]/g, " 18 ").replace(/تسع\s+عشر[ةه]/g, " 19 ").replace(/ملياران|مليارين/g, " 2000000000 ").replace(/(?:ثلاثمئ[ةه]|ثلاث\s+مئ[ةه])\s+ألف/g, " 300000 ").replace(/300\s+ألف/g, " 300000 ").replace(/مئتا\s+ألف|مائتا\s+ألف/g, " 200000 ").replace(/ألف\s+وواحد|الف\s+وواحد/g, " 1001 ").replace(/(ثلاث|أربع|اربع|خمس|ست|سبع|ثماني|تسع)\s+مئ[ةه]/g, function(m, a) {
      return " " + { "\u062B\u0644\u0627\u062B": 300, "\u0623\u0631\u0628\u0639": 400, "\u0627\u0631\u0628\u0639": 400, "\u062E\u0645\u0633": 500, "\u0633\u062A": 600, "\u0633\u0628\u0639": 700, "\u062B\u0645\u0627\u0646\u064A": 800, "\u062A\u0633\u0639": 900 }[a] + " ";
    }).replace(/مئتا\s+مليون|مائتا\s+مليون/g, " 200000000 ").replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+ملايين/g, function(m, a) {
      return " " + { "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9, "\u0639\u0634\u0631": 10 }[a.replace(/[ةه]$/, "")] * 1e6 + " ";
    }).replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+مليارات/g, function(m, a) {
      return " " + { "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9, "\u0639\u0634\u0631": 10 }[a.replace(/[ةه]$/, "")] * 1e9 + " ";
    }).replace(/مليارا(?![\u0600-\u06FF])|مليارين/g, " 2000000000 ").replace(/مليونا(?![\u0600-\u06FF])|مليونين/g, " 2000000 ").replace(/(400|500|600|700|800|900)\s+ألف/g, function(m, a) {
      return " " + +a * 1e3 + " ";
    }).replace(/مئ[ةه]\s+مليون/g, " 100000000 ").replace(/مليار/g, " 1000000000 ").replace(/مليونان|مليونين/g, " 2000000 ").replace(/مليون/g, " 1000000 ").replace(/مئ[ةه]\s+ألف|مايه\s+الف/g, " 100000 ").replace(/(ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+آلاف/g, function(m, a) {
      return " " + { "\u062B\u0644\u0627\u062B": 3, "\u0623\u0631\u0628\u0639": 4, "\u062E\u0645\u0633": 5, "\u0633\u062A": 6, "\u0633\u0628\u0639": 7, "\u062B\u0645\u0627\u0646\u064A": 8, "\u062A\u0633\u0639": 9, "\u0639\u0634\u0631": 10 }[a.replace(/[ةه]$/, "")] * 1e3 + " ";
    }).replace(/(\d+)\s+(?:ألفا|الفا)(?![\u0600-\u06FF])/g, function(m, a) {
      return " " + +a * 1e3 + " ";
    }).replace(/(?:^|\s)(?:ألفا|الفا)(?![\u0600-\u06FF])/g, " 2000 ").replace(/مئتا(?!\s+(?:مليون|مليار|ألف|تريليون))(?![\u0600-\u06FF])/g, " 200 ").replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+و(ربع|نصف)/g, function(m, a, b) {
      return " " + ({ "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B\u0629": 3, "\u062B\u0644\u0627\u062B\u0647": 3, "\u0623\u0631\u0628\u0639\u0629": 4, "\u0627\u0631\u0628\u0639\u0647": 4, "\u062E\u0645\u0633\u0629": 5, "\u062E\u0645\u0633\u0647": 5, "\u0633\u062A\u0629": 6, "\u0633\u062A\u0647": 6, "\u0633\u0628\u0639\u0629": 7, "\u0633\u0628\u0639\u0647": 7, "\u062B\u0645\u0627\u0646\u064A\u0629": 8, "\u062B\u0645\u0627\u0646\u064A\u0647": 8, "\u062A\u0633\u0639\u0629": 9, "\u062A\u0633\u0639\u0647": 9, "\u0639\u0634\u0631\u0629": 10, "\u0639\u0634\u0631\u0647": 10 }[a] + (b === "\u0631\u0628\u0639" ? 0.25 : 0.5)) + " ";
    }).replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+([أا]خماس|[أا]سداس|[أا]سباع|[أا]ثمان|[أا]تساع|[أا]عشار|[أا]رباع|[أا]ثلاث)/g, function(m, a, b) {
      return " " + Math.round({ "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B\u0629": 3, "\u062B\u0644\u0627\u062B\u0647": 3, "\u0623\u0631\u0628\u0639\u0629": 4, "\u0627\u0631\u0628\u0639\u0647": 4, "\u062E\u0645\u0633\u0629": 5, "\u062E\u0645\u0633\u0647": 5, "\u0633\u062A\u0629": 6, "\u0633\u062A\u0647": 6, "\u0633\u0628\u0639\u0629": 7, "\u0633\u0628\u0639\u0647": 7, "\u062B\u0645\u0627\u0646\u064A\u0629": 8, "\u062B\u0645\u0627\u0646\u064A\u0647": 8, "\u062A\u0633\u0639\u0629": 9, "\u062A\u0633\u0639\u0647": 9, "\u0639\u0634\u0631\u0629": 10, "\u0639\u0634\u0631\u0647": 10 }[a] / { "\u0623\u062E\u0645\u0627\u0633": 5, "\u0623\u0633\u062F\u0627\u0633": 6, "\u0623\u0633\u0628\u0627\u0639": 7, "\u0623\u062B\u0645\u0627\u0646": 8, "\u0623\u062A\u0633\u0627\u0639": 9, "\u0623\u0639\u0634\u0627\u0631": 10, "\u0623\u0631\u0628\u0627\u0639": 4, "\u0623\u062B\u0644\u0627\u062B": 3 }[b.replace(/^ا/, "\u0623")] * 1e4) / 1e4 + " ";
    }).replace(/(واحد|اثنان|اثنين|ثلاث[ةه]|أربع[ةه]|خمس[ةه]|ست[ةه]|سبع[ةه]|ثماني[ةه]|تسع[ةه]|عشر[ةه])\s+و(ثلثان|ثلث|سدس|ثمن)/g, function(m, a, b) {
      return " " + Math.round(({ "\u0648\u0627\u062D\u062F": 1, "\u0627\u062B\u0646\u0627\u0646": 2, "\u0627\u062B\u0646\u064A\u0646": 2, "\u062B\u0644\u0627\u062B\u0629": 3, "\u062B\u0644\u0627\u062B\u0647": 3, "\u0623\u0631\u0628\u0639\u0629": 4, "\u0627\u0631\u0628\u0639\u0647": 4, "\u062E\u0645\u0633\u0629": 5, "\u062E\u0645\u0633\u0647": 5, "\u0633\u062A\u0629": 6, "\u0633\u062A\u0647": 6, "\u0633\u0628\u0639\u0629": 7, "\u0633\u0628\u0639\u0647": 7, "\u062B\u0645\u0627\u0646\u064A\u0629": 8, "\u062B\u0645\u0627\u0646\u064A\u0647": 8, "\u062A\u0633\u0639\u0629": 9, "\u062A\u0633\u0639\u0647": 9, "\u0639\u0634\u0631\u0629": 10, "\u0639\u0634\u0631\u0647": 10 }[a] + { "\u062B\u0644\u062B\u0627\u0646": 0.6667, "\u062B\u0644\u062B": 0.3333, "\u0633\u062F\u0633": 0.1667, "\u062B\u0645\u0646": 0.125 }[b]) * 1e4) / 1e4 + " ";
    }).replace(/(\d+)\s+و(نصف|ربع)/g, function(m, a, b) {
      return " " + (+a + (b === "\u0631\u0628\u0639" ? 0.25 : 0.5)) + " ";
    }).replace(/(عشرون|عشرين|ثلاثون|ثلاثين|أربعون|اربعون|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين|مئة|مئه)\s+و(نصف|ربع)/g, function(m, a, b) {
      return " " + ({ "\u0639\u0634\u0631\u0648\u0646": 20, "\u0639\u0634\u0631\u064A\u0646": 20, "\u062B\u0644\u0627\u062B\u0648\u0646": 30, "\u062B\u0644\u0627\u062B\u064A\u0646": 30, "\u0623\u0631\u0628\u0639\u0648\u0646": 40, "\u0627\u0631\u0628\u0639\u0648\u0646": 40, "\u062E\u0645\u0633\u0648\u0646": 50, "\u062E\u0645\u0633\u064A\u0646": 50, "\u0633\u062A\u0648\u0646": 60, "\u0633\u062A\u064A\u0646": 60, "\u0633\u0628\u0639\u0648\u0646": 70, "\u0633\u0628\u0639\u064A\u0646": 70, "\u062B\u0645\u0627\u0646\u0648\u0646": 80, "\u062B\u0645\u0627\u0646\u064A\u0646": 80, "\u062A\u0633\u0639\u0648\u0646": 90, "\u062A\u0633\u0639\u064A\u0646": 90, "\u0645\u0626\u0629": 100, "\u0645\u0626\u0647": 100 }[a] + (b === "\u0631\u0628\u0639" ? 0.25 : 0.5)) + " ";
    }).replace(/سالب\s+(?=\d|خمس|ارب|أربع|ثلاث|اثن|واحد|ست|سبع|ثمان|تسع|عشر|مئ|ماي|ألف|الف|مليون|نصف|ربع|ثلث|صفر)/g, "-").replace(/زائد\s+(?=\d|خمس|ارب|أربع|ثلاث|اثن|واحد|ست|سبع|ثمان|تسع|عشر|مئ|ماي|ألف|الف|مليون|نصف|ربع|ثلث|صفر)/g, "").replace(/ثنائي\s+الجانب|ثنايي\s+الجانب/g, " bilateral ").replace(/أحادي\s+الجانب|احادي\s+الجانب/g, " unilateral ").replace(/في\s+نفس\s+الجانب|نفس\s+الجانب/g, " ipsilateral ").replace(/في\s+الجانب\s+المقابل|الجانب\s+المقابل/g, " contralateral ").replace(/مليمتر\s+زئبق/g, " mmhg ").replace(/مليلتر/g, " ml ").replace(/نانومول/g, " nmol ").replace(/ميكرومول/g, " umol ").replace(/ميكروغرام|ميكروجرام/g, " mcg ").replace(/ملليغرام|ملليجرام|ملغ|ملجرام/g, " mg ").replace(/ملم\s+زئبق/g, " mmhg ").replace(/ملليلتر|ملليتر/g, " ml ").replace(/سنتيمتر|سنتمتر/g, " cm ").replace(/مليمتر|ملليمتر/g, " mm ").replace(/نبض[ةه]\s+(?:بالدقيقة|في\s+الدقيقة|بالدقيقه|في\s+الدقيقه)/g, " bpm ").replace(/كجم|كغ/g, " kg ").replace(/كيلوغرام|كيلوجرام/g, " kg ").replace(/كيلومتر/g, " km ").replace(/نانومتر/g, " nm ").replace(/ميكرومتر/g, " um ").replace(/مليمول/g, " mmol ").replace(/وحد[ةه]\s+دولي[ةه]/g, " iu ").replace(/فهرنهايت/g, " f ").replace(/سعر[ةه]\s+حراري[ةه]/g, " kcal ").replace(/مول(?![\u0600-\u06FF])/g, " mol ").replace(/كيلوهرتز/g, " khz ").replace(/هرتز/g, " hz ").replace(/كيلوباسكال/g, " kpa ").replace(/باسكال/g, " pa ").replace(/مليغرام|مليجرام/g, " mg ").replace(/ديسيلتر/g, " dl ").replace(/سنتيلتر/g, " cl ").replace(/سعر[ةه]/g, " cal ").replace(/غرام|جرام/g, " g ").replace(/لتر/g, " l ").replace(/متر/g, " m ").replace(/ساعتين/g, " 2 hours ").replace(/يومين/g, " 2 days ").replace(/شهرين/g, " 2 months ").replace(/سنتين/g, " 2 years ").replace(/دقيقتين/g, " 2 minutes ").replace(/أيام|ايام/g, " days ").replace(/يوم/g, " day ").replace(/ساعات/g, " hours ").replace(/ساعة|ساعه/g, " hour ").replace(/دقائق|دقيقة|دقيقه/g, " minutes ").replace(/ثواني|ثانية|ثانيه/g, " seconds ").replace(/أسبوعين|اسبوعين/g, " 2 weeks ").replace(/أسابيع|اسابيع|أسبوع|اسبوع/g, " week ").replace(/شهور|أشهر|اشهر/g, " months ").replace(/شهر/g, " month ").replace(/سنوات|سنة|سنه/g, " year ").replace(/ملم/g, " mm ").replace(/سم/g, " cm ").replace(/([\d\u0660-\u0669\u06F0-\u06F9])\s*مل(?![\u0600-\u06FF])/g, "$1 ml ").replace(/درج[ةه](?:\s+مئوي[ةه])?|مئوي[ةه]/g, " ").replace(/\bpercent\b/gi, "%").replace(/بالمئ[ةه]|بالمية|في\s+المئ[ةه]/g, "%").replace(/(^|\s)(\d+)\/(\d+)(?=\s|$)/g, function(m, sp, a, b) {
      return +b > 0 && +b <= 20 ? sp + String(Math.round(a / b * 1e4) / 1e4) : m;
    });
    var BARE = { hour: "1 hour", day: "1 day", week: "1 week", month: "1 month", year: "1 year", minutes: "1 minute" };
    if (Object.prototype.hasOwnProperty.call(BARE, raw.trim())) raw = BARE[raw.trim()];
    var out = normText(raw.replace(/([a-zA-Z])([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/g, function(m, ch, s2) {
      return ch + s2.split("").map(function(c) {
        return sup[c];
      }).join("");
    }).replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/g, function(m) {
      return "^" + m.split("").map(function(c) {
        return sup[c];
      }).join("");
    }).replace(/[µμ]/g, "mc").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2").replace(/\s*\/\s*/g, "/").replace(/°\s*/g, "").replace(/\bdegrees?\b/gi, "").replace(/\bcelsius\b/gi, "c").replace(/\bfahrenheit\b/gi, "f").replace(/(\d)\s*c\b/gi, "$1")).replace(/[-\u2010-\u2015]/g, " ").replace(/(\d)([a-z\u0600-\u06FF%])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2").split(" ").map(function(t) {
      if (/^وال/.test(t) && t.length > 4 && !AL_KEEP[t.slice(1)]) return t.slice(3);
      if (/^ال/.test(t) && t.length > 3 && !AL_KEEP[t]) return t.slice(2);
      return t;
    }).map(function(t) {
      t = t.replace(/^(\d+)\.0+$/, "$1");
      if (/^-/.test(t)) {
        var nm = { "\u0648\u0627\u062D\u062F": "1", "\u0627\u062B\u0646\u0627\u0646": "2", "\u062B\u0644\u0627\u062B\u0647": "3", "\u0627\u0631\u0628\u0639\u0647": "4", "\u062E\u0645\u0633\u0647": "5", "\u0633\u062A\u0647": "6", "\u0633\u0628\u0639\u0647": "7", "\u062B\u0645\u0627\u0646\u064A\u0647": "8", "\u062A\u0633\u0639\u0647": "9", "\u0639\u0634\u0631\u0647": "10", "\u0639\u0634\u0631\u064A\u0646": "20", "\u062B\u0644\u0627\u062B\u064A\u0646": "30", "\u0627\u0631\u0628\u0639\u064A\u0646": "40", "\u062E\u0645\u0633\u064A\u0646": "50", "\u0633\u062A\u064A\u0646": "60", "\u0633\u0628\u0639\u064A\u0646": "70", "\u062B\u0645\u0627\u0646\u064A\u0646": "80", "\u062A\u0633\u0639\u064A\u0646": "90", "\u0645\u0626\u0647": "100", "\u0645\u0627\u064A\u0647": "100", "\u0627\u0644\u0641": "1000", "\u0646\u0635\u0641": "0.5", "\u0631\u0628\u0639": "0.25", "\u062B\u0644\u062B": "0.3333", "\u0633\u062F\u0633": "0.1667", "\u062B\u0645\u0646": "0.125", "\u0635\u0641\u0631": "0" }[t.slice(1)];
        if (nm) t = "-" + nm;
      }
      return {
        ii: "2",
        iii: "3",
        iv: "4",
        vi: "6",
        vii: "7",
        viii: "8",
        ix: "9",
        xi: "11",
        xii: "12",
        "1st": "1",
        "2nd": "2",
        "3rd": "3",
        "4th": "4",
        "5th": "5",
        "6th": "6",
        "7th": "7",
        "8th": "8",
        "9th": "9",
        "10th": "10",
        first: "1",
        second: "2",
        third: "3",
        fourth: "4",
        fifth: "5",
        sixth: "6",
        seventh: "7",
        eighth: "8",
        ninth: "9",
        tenth: "10",
        one: "1",
        two: "2",
        three: "3",
        four: "4",
        five: "5",
        six: "6",
        seven: "7",
        eight: "8",
        nine: "9",
        ten: "10",
        half: "0.5",
        quarter: "0.25",
        "\u062B\u0644\u062B": "0.3333",
        "\u062B\u0644\u062B\u0627\u0646": "0.6667",
        "\u062E\u0645\u0633\u0627\u0646": "0.4",
        "\u0633\u062F\u0633": "0.1667",
        "\u062B\u0645\u0646": "0.125",
        "\u0646\u0635\u0641\u0627\u0646": "1",
        "\u0631\u0628\u0639\u0627\u0646": "0.5",
        "\u0633\u062F\u0633\u0627\u0646": "0.3333",
        "\u062B\u0645\u0646\u0627\u0646": "0.25",
        "\u0635\u0641\u0631": "0",
        "\u0639\u0634\u0631\u0648\u0646": "20",
        "\u0639\u0634\u0631\u064A\u0646": "20",
        "\u062B\u0644\u0627\u062B\u0648\u0646": "30",
        "\u062B\u0644\u0627\u062B\u064A\u0646": "30",
        "\u0627\u0631\u0628\u0639\u0648\u0646": "40",
        "\u0627\u0631\u0628\u0639\u064A\u0646": "40",
        "\u062E\u0645\u0633\u0648\u0646": "50",
        "\u062E\u0645\u0633\u064A\u0646": "50",
        "\u0633\u062A\u0648\u0646": "60",
        "\u0633\u062A\u064A\u0646": "60",
        "\u0633\u0628\u0639\u0648\u0646": "70",
        "\u0633\u0628\u0639\u064A\u0646": "70",
        "\u062B\u0645\u0627\u0646\u0648\u0646": "80",
        "\u062B\u0645\u0627\u0646\u064A\u0646": "80",
        "\u062A\u0633\u0639\u0648\u0646": "90",
        "\u062A\u0633\u0639\u064A\u0646": "90",
        "\u0645\u064A\u062A\u0627\u0646": "200",
        "\u0645\u0627\u064A\u062A\u0627\u0646": "200",
        "\u0627\u0644\u0641\u0627\u0646": "2000",
        "\u0645\u0627\u064A\u0647": "100",
        "\u0645\u0627\u0626\u0647": "100",
        "\u0627\u0644\u0641": "1000",
        "\u0630\u0643\u0631": "male",
        "\u0627\u0646\u062B\u064A": "female",
        "\u064A\u0645\u064A\u0646": "right",
        "\u064A\u0633\u0627\u0631": "left",
        "\u0627\u0645\u0627\u0645\u064A": "anterior",
        "\u062E\u0644\u0641\u064A": "posterior",
        "\u0639\u0644\u0648\u064A": "superior",
        "\u0633\u0641\u0644\u064A": "inferior",
        upper: "superior",
        lower: "inferior",
        "\u0645\u062D\u0648\u0631\u064A": "axial",
        "\u0633\u0647\u0645\u064A": "sagittal",
        "\u0627\u0643\u0644\u064A\u0644\u064A": "coronal",
        "\u0645\u0633\u062A\u0639\u0631\u0636": "transverse",
        "\u0637\u0648\u0644\u064A": "longitudinal",
        "\u0645\u0627\u064A\u0644": "oblique",
        "\u0639\u0645\u0648\u062F\u064A": "vertical",
        "\u0627\u0641\u0642\u064A": "horizontal",
        "\u062F\u0627\u062E\u0644\u064A": "internal",
        "\u062E\u0627\u0631\u062C\u064A": "external",
        "\u0645\u0631\u0643\u0632\u064A": "central",
        "\u0645\u062D\u064A\u0637\u064A": "peripheral",
        "\u0627\u0646\u0633\u064A": "medial",
        "\u0648\u062D\u0634\u064A": "lateral",
        "\u0642\u0631\u064A\u0628": "proximal",
        "\u0628\u0639\u064A\u062F": "distal",
        "\u0633\u0637\u062D\u064A": "superficial",
        "\u0639\u0645\u064A\u0642": "deep",
        "\u0638\u0647\u0631\u064A": "dorsal",
        "\u0628\u0637\u0646\u064A": "ventral",
        "\u0631\u0627\u0633\u064A": "cranial",
        "\u0630\u064A\u0644\u064A": "caudal",
        "\u0648\u0633\u0637\u064A": "medial",
        "\u062C\u0627\u0646\u0628\u064A": "lateral",
        "\u0627\u064A\u0645\u0646": "right",
        "\u0627\u064A\u0633\u0631": "left",
        "\u0641\u0648\u0642": "above",
        "\u062A\u062D\u062A": "below",
        "\u0631\u0627\u062D\u064A": "palmar",
        "\u0627\u062E\u0645\u0635\u064A": "plantar",
        "\u0645\u0646\u0642\u0627\u0631\u064A": "rostral",
        "\u0627\u0648\u0633\u0637": "middle",
        "\u0645\u064A\u0647": "100",
        "\u0628\u0648\u0635\u0647": "inch",
        "\u0631\u0637\u0644": "lb",
        "\u0627\u0648\u0646\u0635\u0647": "oz",
        h: "hour",
        min: "minute",
        s: "second",
        sec: "second",
        // v5.183 وسطي/جانبي/أيمن/راحي/مئة/بوصة/h/min/s
        "\u0648\u0627\u062D\u062F": "1",
        "\u0627\u062B\u0646\u0627\u0646": "2",
        "\u0627\u062B\u0646\u064A\u0646": "2",
        "\u0627\u062B\u0646\u062A\u0627\u0646": "2",
        "\u0627\u062B\u0646\u062A\u064A\u0646": "2",
        "\u062B\u0644\u0627\u062B\u0647": "3",
        "\u0627\u0631\u0628\u0639\u0647": "4",
        "\u062E\u0645\u0633\u0647": "5",
        "\u0633\u062A\u0647": "6",
        "\u0633\u0628\u0639\u0647": "7",
        "\u062B\u0645\u0627\u0646\u064A\u0647": "8",
        "\u062A\u0633\u0639\u0647": "9",
        "\u0639\u0634\u0631\u0647": "10",
        "\u0627\u0648\u0644": "1",
        "\u062B\u0627\u0646\u064A": "2",
        "\u062B\u0627\u0644\u062B": "3",
        "\u0631\u0627\u0628\u0639": "4",
        "\u062E\u0627\u0645\u0633": "5",
        "\u0633\u0627\u062F\u0633": "6",
        "\u0633\u0627\u0628\u0639": "7",
        "\u062B\u0627\u0645\u0646": "8",
        "\u062A\u0627\u0633\u0639": "9",
        "\u0639\u0627\u0634\u0631": "10",
        "\u0646\u0635\u0641": "0.5",
        "\u0631\u0628\u0639": "0.25",
        oedema: "edema",
        haemoglobin: "hemoglobin",
        tumour: "tumor",
        centre: "center",
        fibre: "fiber",
        anaemia: "anemia",
        leucocyte: "leukocyte",
        oestrogen: "estrogen",
        diarrhoea: "diarrhea",
        paediatric: "pediatric",
        gynaecology: "gynecology",
        orthopaedic: "orthopedic",
        foetus: "fetus",
        leukaemia: "leukemia",
        oesophagus: "esophagus",
        aetiology: "etiology",
        litre: "liter",
        gonorrhoea: "gonorrhea",
        amenorrhoea: "amenorrhea",
        dysmenorrhoea: "dysmenorrhea",
        bacteraemia: "bacteremia",
        septicaemia: "septicemia",
        hyperglycaemia: "hyperglycemia",
        hypokalaemia: "hypokalemia",
        hyperkalaemia: "hyperkalemia",
        hypocalcaemia: "hypocalcemia",
        hyponatraemia: "hyponatremia",
        dyslipidaemia: "dyslipidemia",
        faeces: "feces",
        foetal: "fetal",
        grey: "gray",
        haemothorax: "hemothorax",
        ischaemia: "ischemia",
        anaesthetic: "anesthetic",
        paediatrics: "pediatrics",
        haematemesis: "hematemesis",
        haemolysis: "hemolysis",
        haemophilia: "hemophilia",
        defence: "defense",
        // v5.182 haematemesis/haemolysis/defence gonorrhoea/bacteraemia/faeces
        colour: "color",
        metre: "meter",
        recognise: "recognize",
        favour: "favor",
        haematology: "hematology",
        amoeba: "ameba",
        anaesthetist: "anesthetist",
        diarrhoeal: "diarrheal",
        dyspnoea: "dyspnea",
        tachypnoea: "tachypnea",
        apnoea: "apnea",
        orthopnoea: "orthopnea",
        haemoptysis: "hemoptysis",
        melaena: "melena",
        coeliac: "celiac",
        caesarean: "cesarean",
        manoeuvre: "maneuver",
        aluminium: "aluminum",
        sulphur: "sulfur",
        haematuria: "hematuria",
        leucopenia: "leukopenia",
        ischaemic: "ischemic",
        haemostasis: "hemostasis",
        caecum: "cecum",
        anaesthesia: "anesthesia",
        // v5.180 dyspnoea/haemoptysis
        behaviour: "behavior",
        organise: "organize",
        utilise: "utilize",
        oedematous: "edematous",
        haemorrhage: "hemorrhage",
        neighbour: "neighbor",
        labour: "labor",
        theatre: "theater",
        sulphate: "sulfate",
        minimise: "minimize",
        maximise: "maximize",
        counselling: "counseling",
        travelling: "traveling",
        practise: "practice",
        licence: "license",
        offence: "offense",
        sceptic: "skeptic",
        mould: "mold",
        plough: "plow",
        enrol: "enroll",
        fulfil: "fulfill",
        skilful: "skillful",
        artefact: "artifact",
        ageing: "aging",
        judgement: "judgment",
        organised: "organized",
        recognised: "recognized",
        hospitalised: "hospitalized",
        specialised: "specialized",
        utilised: "utilized",
        analysed: "analyzed",
        paralysed: "paralyzed",
        centred: "centered",
        honour: "honor",
        vapour: "vapor",
        rumour: "rumor",
        laboured: "labored",
        travelled: "traveled",
        modelled: "modeled",
        labelled: "labeled",
        cancelled: "canceled",
        fuelled: "fueled",
        cheque: "check",
        catalogue: "catalog",
        dialogue: "dialog",
        analogue: "analog",
        favourite: "favorite",
        flavour: "flavor",
        humour: "humor",
        armour: "armor",
        harbour: "harbor",
        endeavour: "endeavor",
        glamour: "glamor",
        clamour: "clamor",
        haemoperitoneum: "hemoperitoneum",
        calibre: "caliber",
        lustre: "luster",
        sombre: "somber",
        spectre: "specter",
        tyre: "tire",
        kerb: "curb",
        storey: "story",
        pyjamas: "pajamas",
        draught: "draft",
        disc: "disk",
        neighbourhood: "neighborhood",
        favourable: "favorable",
        colourful: "colorful",
        rigour: "rigor",
        vigour: "vigor",
        savour: "savor",
        valour: "valor",
        splendour: "splendor",
        smoulder: "smolder",
        waggon: "wagon",
        syphon: "siphon",
        yoghurt: "yogurt",
        moustache: "mustache",
        cosy: "cozy",
        likeable: "likable",
        sizeable: "sizable",
        unshakeable: "unshakable",
        acknowledgement: "acknowledgment",
        whisky: "whiskey",
        doughnut: "donut",
        axe: "ax",
        sulphite: "sulfite",
        sulphide: "sulfide",
        sulphonamide: "sulfonamide",
        oesophageal: "esophageal",
        haematocrit: "hematocrit",
        haemorrhoid: "hemorrhoid",
        haemostatic: "hemostatic",
        leucocytosis: "leukocytosis",
        leucotriene: "leukotriene",
        oestradiol: "estradiol",
        oestriol: "estriol",
        seborrhoea: "seborrhea",
        leucorrhoea: "leukorrhea",
        pyorrhoea: "pyorrhea",
        galactorrhoea: "galactorrhea",
        rhinorrhoea: "rhinorrhea",
        otorrhoea: "otorrhea",
        steatorrhoea: "steatorrhea",
        menorrhoea: "menorrhea",
        oligomenorrhoea: "oligomenorrhea",
        polymenorrhoea: "polymenorrhea",
        hypermenorrhoea: "hypermenorrhea",
        hypomenorrhoea: "hypomenorrhea",
        metrorrhoea: "metrorrhea",
        bronchorrhoea: "bronchorrhea",
        sialorrhoea: "sialorrhea",
        dacryorrhoea: "dacryorrhea",
        prioritise: "prioritize",
        summarise: "summarize",
        memorise: "memorize",
        emphasise: "emphasize",
        criticise: "criticize",
        apologise: "apologize",
        characterise: "characterize",
        stabilise: "stabilize",
        normalise: "normalize",
        standardise: "standardize",
        centralise: "centralize",
        generalise: "generalize",
        localise: "localize",
        finalise: "finalize",
        visualise: "visualize",
        symbolise: "symbolize",
        sympathise: "sympathize",
        customise: "customize",
        optimise: "optimize",
        randomise: "randomize",
        synchronise: "synchronize",
        authorise: "authorize",
        immunise: "immunize",
        sterilise: "sterilize",
        vaporise: "vaporize",
        pressurise: "pressurize",
        organisation: "organization",
        hospitalisation: "hospitalization",
        specialisation: "specialization",
        utilisation: "utilization",
        prioritisation: "prioritization",
        summarisation: "summarization",
        paralyse: "paralyze",
        catalyse: "catalyze",
        dialyse: "dialyze",
        hydrolyse: "hydrolyze",
        analyse: "analyze",
        pretence: "pretense",
        meagre: "meager",
        labelling: "labeling",
        marvellous: "marvelous",
        traveller: "traveler",
        jewellery: "jewelry",
        instal: "install",
        wilful: "willful",
        programme: "program",
        foetid: "fetid",
        pyjama: "pajama",
        sceptre: "scepter",
        sabre: "saber",
        hospitalise: "hospitalize",
        realise: "realize",
        characterisation: "characterization",
        mineralisation: "mineralization",
        ionisation: "ionization",
        pasteurisation: "pasteurization",
        sterilisation: "sterilization",
        immunisation: "immunization",
        vaporisation: "vaporization",
        pressurisation: "pressurization",
        centralisation: "centralization",
        generalisation: "generalization",
        localisation: "localization",
        finalisation: "finalization",
        visualisation: "visualization",
        symbolisation: "symbolization",
        customisation: "customization",
        optimisation: "optimization",
        randomisation: "randomization",
        synchronisation: "synchronization",
        authorisation: "authorization",
        normalisation: "normalization",
        standardisation: "standardization",
        stabilisation: "stabilization",
        memorisation: "memorization",
        mineralise: "mineralize",
        ionise: "ionize",
        pasteurise: "pasteurize",
        modelling: "modeling",
        fuelling: "fueling",
        cancelling: "canceling",
        signalling: "signaling",
        equalling: "equaling",
        levelling: "leveling",
        revelling: "reveling",
        gruelling: "grueling",
        quarrelling: "quarreling",
        shovelling: "shoveling",
        tunnelling: "tunneling",
        channelling: "channeling",
        panelling: "paneling",
        pencilling: "penciling",
        totalling: "totaling",
        marshalling: "marshaling",
        dialling: "dialing",
        signalled: "signaled",
        equalled: "equaled",
        levelled: "leveled",
        quarrelled: "quarreled",
        shovelled: "shoveled",
        tunnelled: "tunneled",
        channelled: "channeled",
        panelled: "paneled",
        pencilled: "penciled",
        totalled: "totaled",
        marshalled: "marshaled",
        dialled: "dialed",
        counselled: "counseled",
        modeller: "modeler",
        canceller: "canceler",
        signaller: "signaler",
        fueller: "fueler",
        enrolment: "enrollment",
        fulfilment: "fulfillment",
        instalment: "installment",
        wilfulness: "willfulness",
        skilfully: "skillfully",
        speciality: "specialty",
        specialities: "specialties",
        cauterise: "cauterize",
        cauterised: "cauterized",
        cauterising: "cauterizing",
        cauterisation: "cauterization",
        anaesthetise: "anesthetize",
        anaesthetised: "anesthetized",
        anaesthetising: "anesthetizing",
        anaesthetisation: "anesthetization",
        woollen: "woolen",
        focussed: "focused",
        focussing: "focusing",
        // v5.189 speciality/cauterise/anaesthetise
        anaemic: "anemic",
        amoebic: "amebic",
        haematoma: "hematoma",
        instil: "instill",
        distil: "distill",
        appal: "appall",
        enthral: "enthrall",
        itemise: "itemize",
        digitise: "digitize",
        digitisation: "digitization",
        plagiarise: "plagiarize",
        plagiarised: "plagiarized",
        vandalise: "vandalize",
        marginalise: "marginalize",
        marginalised: "marginalized",
        marginalisation: "marginalization",
        internalise: "internalize",
        rationalise: "rationalize",
        nationalise: "nationalize",
        privatise: "privatize",
        privatisation: "privatization",
        modernise: "modernize",
        modernisation: "modernization",
        urbanise: "urbanize",
        urbanisation: "urbanization",
        globalise: "globalize",
        globalisation: "globalization",
        mechanise: "mechanize",
        colonise: "colonize",
        colonisation: "colonization",
        civilise: "civilize",
        civilisation: "civilization",
        hypnotise: "hypnotize",
        magnetise: "magnetize",
        pulverise: "pulverize",
        epitomise: "epitomize",
        jeopardise: "jeopardize",
        sterilised: "sterilized",
        favoured: "favored",
        honoured: "honored",
        honours: "honors",
        colours: "colors",
        flavours: "flavors",
        behaviours: "behaviors",
        neighbours: "neighbors",
        labours: "labors",
        harbours: "harbors",
        endeavours: "endeavors",
        rumours: "rumors",
        vapours: "vapors",
        humours: "humors",
        specialise: "specialize",
        categorise: "categorize",
        legalise: "legalize",
        materialise: "materialize",
        mobilise: "mobilize",
        criticised: "criticized",
        summarised: "summarized",
        minimised: "minimized",
        categorised: "categorized",
        legalised: "legalized",
        materialised: "materialized",
        mobilised: "mobilized",
        summarising: "summarizing",
        criticising: "criticizing",
        ardour: "ardor",
        saviour: "savior",
        sceptical: "skeptical",
        apologised: "apologized",
        memorised: "memorized",
        immunised: "immunized",
        apologising: "apologizing",
        memorising: "memorizing",
        immunising: "immunizing",
        centralised: "centralized",
        finalised: "finalized",
        customised: "customized",
        authorised: "authorized",
        itemised: "itemized",
        digitised: "digitized",
        vandalised: "vandalized",
        internalised: "internalized",
        rationalised: "rationalized",
        nationalised: "nationalized",
        privatised: "privatized",
        modernised: "modernized",
        urbanised: "urbanized",
        globalised: "globalized",
        mechanised: "mechanized",
        colonised: "colonized",
        civilised: "civilized",
        hypnotised: "hypnotized",
        magnetised: "magnetized",
        pulverised: "pulverized",
        epitomised: "epitomized",
        jeopardised: "jeopardized",
        centralising: "centralizing",
        finalising: "finalizing",
        customising: "customizing",
        authorising: "authorizing",
        specialising: "specializing",
        categorising: "categorizing",
        legalising: "legalizing",
        materialising: "materializing",
        mobilising: "mobilizing",
        sterilising: "sterilizing",
        itemising: "itemizing",
        digitising: "digitizing",
        plagiarising: "plagiarizing",
        vandalising: "vandalizing",
        marginalising: "marginalizing",
        internalising: "internalizing",
        rationalising: "rationalizing",
        nationalising: "nationalizing",
        privatising: "privatizing",
        modernising: "modernizing",
        urbanising: "urbanizing",
        globalising: "globalizing",
        mechanising: "mechanizing",
        colonising: "colonizing",
        civilising: "civilizing",
        hypnotising: "hypnotizing",
        magnetising: "magnetizing",
        pulverising: "pulverizing",
        epitomising: "epitomizing",
        jeopardising: "jeopardizing",
        maximised: "maximized",
        characterised: "characterized",
        emphasised: "emphasized",
        prioritised: "prioritized",
        standardised: "standardized",
        maximising: "maximizing",
        characterising: "characterizing",
        emphasising: "emphasizing",
        prioritising: "prioritizing",
        standardising: "standardizing",
        minimising: "minimizing",
        utilising: "utilizing",
        hospitalising: "hospitalizing",
        recognising: "recognizing",
        organising: "organizing",
        maximisation: "maximization",
        emphasisation: "emphasization",
        minimisation: "minimization",
        utilisation: "utilization",
        categorisation: "categorization",
        legalisation: "legalization",
        materialisation: "materialization",
        mobilisation: "mobilization",
        itemisation: "itemization",
        vandalisation: "vandalization",
        internalisation: "internalization",
        rationalisation: "rationalization",
        nationalisation: "nationalization",
        mechanisation: "mechanization",
        magnetisation: "magnetization",
        pulverisation: "pulverization",
        realisation: "realization",
        epitomisation: "epitomization",
        jeopardisation: "jeopardization",
        realised: "realized",
        optimised: "optimized",
        familiarised: "familiarized",
        popularised: "popularized",
        regularised: "regularized",
        formalised: "formalized",
        normalised: "normalized",
        stabilised: "stabilized",
        visualised: "visualized",
        realising: "realizing",
        optimising: "optimizing",
        analysing: "analyzing",
        paralysing: "paralyzing",
        familiarising: "familiarizing",
        popularising: "popularizing",
        regularising: "regularizing",
        formalising: "formalizing",
        normalising: "normalizing",
        stabilising: "stabilizing",
        visualising: "visualizing",
        familiarise: "familiarize",
        popularise: "popularize",
        regularise: "regularize",
        formalise: "formalize",
        // v5.196 familiarise/popularise/regularise/formalise (mum!=mom by design) // v5.195 categorisation/realised/realising // v5.193 maximised/maximising/maximisation apologised/memorised/immunised specialise/categorise/ardour/sceptical
        // v5.190 itemise/marginalise/colours
        hours: "hour",
        minutes: "minute",
        seconds: "second",
        days: "day",
        weeks: "week",
        months: "month",
        years: "year",
        increased: "increase",
        increasing: "increase",
        decreased: "decrease",
        decreasing: "decrease"
      }[t] || t;
    }).join(" ");
    var syn = { "\u0635\u062D": "true", "\u0635\u062D\u064A\u062D": "true", "\u0635\u0648\u0627\u0628": "true", "\u062E\u0637\u0627": "false", "\u062E\u0627\u0637\u064A": "false", "\u063A\u0644\u0637": "false", "\u0646\u0639\u0645": "yes", "\u0644\u0627": "no", yeah: "yes", yup: "yes", nope: "no", "\u0627\u064A\u0648\u0647": "yes", "\u0627\u064A\u0648\u0629": "yes" };
    return syn[out] || out;
  }
  function answerVariants(v) {
    var raw = String(v == null ? "" : v);
    var a = answerNorm(raw);
    var b = answerNorm(raw.replace(/ؤ/g, "\u0621").replace(/ئ/g, "\u0621"));
    return a === b ? [a] : [a, b];
  }
  function answerMatch(given, accepted) {
    var gv = answerVariants(given);
    if (!gv[0] && !gv[1]) return false;
    return accepted.some(function(acc) {
      var av = answerVariants(acc);
      return gv.some(function(g) {
        return g && av.indexOf(g) >= 0;
      });
    });
  }
  function gradeOne(q, answer) {
    var type = qType(q);
    if (type === "mcq") {
      var ai = answerIndex(q);
      if (Array.isArray(ai)) ai = ai.length === 1 ? optionIndex(ai[0]) : null;
      var given = optionIndex(answer);
      if (given == null && typeof answer === "string" && Array.isArray(q.options)) {
        var gw = answerNorm(answer);
        for (var gi = 0; gi < q.options.length; gi++) if (gw && answerNorm(q.options[gi]) === gw) {
          given = gi;
          break;
        }
      }
      var nOpts = Array.isArray(q.options) ? q.options.length : 0;
      var ok = ai != null && given != null && given === ai && ai >= 0 && (nOpts === 0 || ai < nOpts);
      return { correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    if (type === "tf") {
      var want = tfValue(q.correct != null ? q.correct : q.answer);
      var got = tfValue(answer);
      var ok2 = want != null && got != null && got === want;
      return { correct: ok2, points: ok2 ? 1 : 0, max: 1 };
    }
    if (type === "short") {
      var accepted = (Array.isArray(q.answers) ? q.answers : [q.answer]).filter(Boolean);
      var ok3 = answerMatch(answer, accepted);
      return { correct: ok3, points: ok3 ? 1 : 0, max: 1 };
    }
    if (type === "blank") {
      var bl = blanksOf(qText(q));
      var given = Array.isArray(answer) ? answer : [answer];
      var pts = 0;
      bl.forEach(function(alts, i) {
        if (answerMatch(given[i], alts)) pts++;
      });
      return { correct: bl.length > 0 && pts === bl.length, points: bl.length ? pts / bl.length : 0, max: 1 };
    }
    return { correct: null, points: 0, max: 1 };
  }
  function scoreExam(questions, answers) {
    var qs = Array.isArray(questions) ? questions : [];
    var detail = qs.map(function(q, i) {
      var ans;
      if (Array.isArray(answers)) ans = answers[i];
      else if (answers && typeof answers === "object") ans = q.id != null && Object.prototype.hasOwnProperty.call(answers, q.id) ? answers[q.id] : answers[i];
      var g = gradeOne(q, ans);
      return { qid: q.id != null ? q.id : i, index: i, answer: ans === void 0 ? null : ans, correct: g.correct, points: g.points, max: g.max, topic: qTopic(q) || "general" };
    });
    var score = detail.reduce(function(a, d) {
      return a + d.points;
    }, 0);
    var total = detail.reduce(function(a, d) {
      return a + d.max;
    }, 0);
    return {
      score: Math.round(score * 100) / 100,
      total,
      percent: total ? Math.round(1e3 * score / total) / 10 : 0,
      detail
    };
  }
  function attemptItems(attempt) {
    var snap = /* @__PURE__ */ Object.create(null);
    (Array.isArray(attempt.snapshot) ? attempt.snapshot : Array.isArray(attempt.questions) ? attempt.questions : []).forEach(function(q) {
      if (q && q.id != null) snap[q.id] = q;
    });
    var det = attempt.detail || attempt.items || null;
    if (Array.isArray(det)) {
      return det.filter(function(d) {
        return d && typeof d === "object";
      }).map(function(d) {
        var q = snap[d.qid] || {};
        var pts = typeof d.points === "number" && isFinite(d.points) ? Math.max(0, Math.min(1, d.points)) : d.correct === true ? 1 : 0;
        return { qid: d.qid, points: pts, correct: d.correct != null ? !!d.correct : pts >= 1, topic: d.topic || qTopic(q) || "general", text: qText(q) };
      });
    }
    if (attempt.answers && (attempt.snapshot || attempt.questions)) {
      return scoreExam(attempt.snapshot || attempt.questions, attempt.answers).detail.map(function(d) {
        return { qid: d.qid, points: d.points, correct: !!d.correct, topic: d.topic, text: "" };
      });
    }
    return [];
  }
  function itemAnalysis(attempts) {
    var list = Array.isArray(attempts) ? attempts.filter(Boolean) : [];
    var perAttempt = list.map(function(a) {
      var items2 = attemptItems(a);
      var total = items2.reduce(function(s, x) {
        return s + x.points;
      }, 0);
      return { items: items2, total, n: items2.length };
    }).filter(function(a) {
      return a.n > 0;
    });
    var byQ = /* @__PURE__ */ Object.create(null);
    perAttempt.forEach(function(a, ai) {
      a.items.forEach(function(it) {
        var k = String(it.qid);
        if (!byQ[k]) byQ[k] = { qid: it.qid, topic: it.topic, text: it.text || "", rows: [] };
        if (!byQ[k].text && it.text) byQ[k].text = it.text;
        byQ[k].rows.push({ points: it.points, correct: it.correct, attemptTotal: a.total, restTotal: a.total - it.points, ai });
      });
    });
    var order = perAttempt.map(function(a, i) {
      return i;
    }).sort(function(x, y) {
      return perAttempt[y].total - perAttempt[x].total;
    });
    var groupSize = Math.max(2, Math.floor(order.length * 0.27));
    var upper = {}, lower = {};
    order.slice(0, groupSize).forEach(function(i) {
      upper[i] = true;
    });
    order.slice(order.length - groupSize).forEach(function(i) {
      lower[i] = true;
    });
    var items = Object.keys(byQ).map(function(k) {
      var q = byQ[k], rows = q.rows, n = rows.length;
      var mean = rows.reduce(function(s, r) {
        return s + r.points;
      }, 0) / n;
      var sufficient = n >= 10;
      var out = {
        qid: q.qid,
        topic: q.topic,
        text: q.text,
        n,
        correctCount: rows.filter(function(r) {
          return r.correct;
        }).length,
        pValue: sufficient ? Math.round(mean * 1e3) / 1e3 : null,
        difficultyLabel: sufficient ? mean >= 0.8 ? "easy" : mean >= 0.5 ? "medium" : mean >= 0.3 ? "hard" : "very_hard" : null,
        discrimination: null,
        pointBiserial: null,
        reason: null,
        lowN: false
      };
      if (!sufficient) {
        out.reason = "insufficient_data";
        return out;
      }
      var up = rows.filter(function(r) {
        return upper[r.ai];
      }), lo = rows.filter(function(r) {
        return lower[r.ai];
      });
      if (up.length < 2 || lo.length < 2) {
        out.reason = "insufficient_data";
        return out;
      }
      out.lowN = groupSize < 3;
      var pu = up.reduce(function(s, r) {
        return s + r.points;
      }, 0) / up.length;
      var pl = lo.reduce(function(s, r) {
        return s + r.points;
      }, 0) / lo.length;
      out.discrimination = Math.round((pu - pl) * 1e3) / 1e3;
      var mx = mean, my = rows.reduce(function(s, r) {
        return s + r.restTotal;
      }, 0) / n;
      var sxy = 0, sxx = 0, syy = 0;
      rows.forEach(function(r) {
        sxy += (r.points - mx) * (r.restTotal - my);
        sxx += (r.points - mx) * (r.points - mx);
        syy += (r.restTotal - my) * (r.restTotal - my);
      });
      if (sxx <= 0 || syy <= 0) {
        out.reason = "no_variance";
        return out;
      }
      out.pointBiserial = Math.round(sxy / Math.sqrt(sxx * syy) * 1e3) / 1e3;
      return out;
    }).sort(function(a, b) {
      return (a.pValue == null ? 2 : a.pValue) - (b.pValue == null ? 2 : b.pValue) || b.n - a.n;
    });
    var byTopic = /* @__PURE__ */ Object.create(null);
    perAttempt.forEach(function(a) {
      a.items.forEach(function(it) {
        var t = it.topic || "general";
        if (!byTopic[t]) byTopic[t] = { topic: t, n: 0, points: 0, itemSet: /* @__PURE__ */ Object.create(null) };
        byTopic[t].n++;
        byTopic[t].points += it.points;
        byTopic[t].itemSet[String(it.qid)] = true;
      });
    });
    var weakTopics = Object.keys(byTopic).map(function(t) {
      var x = byTopic[t];
      return { topic: t, n: x.n, items: Object.keys(x.itemSet).length, attempts: perAttempt.length, sufficient: perAttempt.length >= 10, accuracy: x.n ? Math.round(1e3 * x.points / x.n) / 1e3 : 0 };
    }).sort(function(a, b) {
      return a.accuracy - b.accuracy;
    });
    var hardest = items.filter(function(it) {
      return it.pValue != null;
    }).slice(0, 10);
    return { items, hardest, weakTopics, nAttempts: perAttempt.length };
  }
  var GRADE = { again: 1, hard: 2, good: 3, easy: 4 };
  function normGrade(g) {
    if (typeof g === "string") {
      var t = g.trim().toLowerCase();
      if (Object.prototype.hasOwnProperty.call(GRADE, t)) return GRADE[t];
      var n = intIndex(t);
      return n != null && n >= 1 && n <= 4 ? n : null;
    }
    return typeof g === "number" && Number.isInteger(g) && g >= 1 && g <= 4 ? g : null;
  }
  function countOf(v) {
    if (typeof v !== "number" && typeof v !== "string") return 0;
    var n = Number(v);
    return isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }
  var clamp = function(v, a, b) {
    return v < a ? a : v > b ? b : v;
  };
  function fsrsOf(card) {
    if (card && card.fsrs && typeof card.fsrs === "object") return card.fsrs;
    if (card && (card.stability != null || card.difficulty != null)) return { stability: card.stability, difficulty: card.difficulty, state: card.state };
    return null;
  }
  function difficultyFromEase(ease) {
    var e = Number(ease) || 2500;
    if (e > 0 && e <= 10) e = e * 1e3;
    return clamp(Math.round((15 - e / 250) * 10) / 10, 1, 10);
  }
  function easeFromDifficulty(d) {
    return Math.round(250 * (15 - clamp(d, 1, 10)));
  }
  function migrateCardToFsrs(card, now) {
    now = now || Date.now();
    var c = {};
    Object.keys(card || {}).forEach(function(k) {
      c[k] = card[k];
    });
    var existing = fsrsOf(c);
    if (existing && existing.stability != null && existing.difficulty != null) {
      c.fsrs = {};
      Object.keys(existing).forEach(function(k) {
        c.fsrs[k] = existing[k];
      });
      c.fsrs.stability = existing.stability;
      c.fsrs.difficulty = existing.difficulty;
      c.fsrs.state = existing.state || c.state || "review";
      c.fsrs.reps = countOf(existing.reps != null ? existing.reps : c.reps);
      c.fsrs.lapses = countOf(existing.lapses != null ? existing.lapses : c.lapses);
      var lr1 = timeMs(existing.lastReview != null ? existing.lastReview : c.lastReview);
      c.fsrs.lastReview = isFinite(lr1) ? lr1 : null;
      return c;
    }
    var interval = Number(c.interval) || 0;
    var stability = c.state === "review" || interval > 0 ? Math.max(0.5, interval) : 0;
    var difficulty = difficultyFromEase(c.ease);
    c.fsrs = {
      stability,
      difficulty,
      // v5.165: a legacy card with interval/reps but no state is a review
      // card, not new — 'new' discarded its stability growth path.
      state: c.state || (interval > 0 || countOf(c.reps) > 0 ? "review" : "new"),
      reps: countOf(c.reps),
      lapses: countOf(c.lapses),
      lastReview: isFinite(timeMs(c.lastReview)) ? timeMs(c.lastReview) : null,
      migratedAt: now,
      migratedFrom: "sm2"
    };
    return c;
  }
  function retrievability(elapsedDays, stability) {
    var num = function(v) {
      return typeof v === "number" || typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
    };
    var s = num(stability), e = num(elapsedDays);
    if (!isFinite(s) || s <= 0) return 0;
    if (!isFinite(e) || e < 0) e = 0;
    return Math.pow(1 + e / (9 * s), -1);
  }
  function normRetention(r) {
    r = typeof r === "number" || typeof r === "string" && r.trim() !== "" ? Number(r) : NaN;
    return isFinite(r) && r > 0 ? clamp(r, 0.8, 0.97) : 0.9;
  }
  function intervalFor(stability, retention) {
    var r = normRetention(retention);
    return clamp(9 * stability * (1 / r - 1), 0.04, 36500);
  }
  function isLeech(card) {
    if (!card || typeof card !== "object") return false;
    var n = function(v) {
      return typeof v === "number" && isFinite(v) ? v : 0;
    };
    return n(card.lapses) >= 8 || !!(card.fsrs && n(card.fsrs.lapses) >= 8);
  }
  function buryUntilTomorrow(now) {
    var t = now != null && now !== "" && isFinite(timeMs(now)) ? timeMs(now) : Date.now();
    var d = new Date(t);
    d.setHours(24, 0, 0, 0);
    return d.getTime();
  }
  function timeMs(v) {
    if (v == null || v === "") return NaN;
    if (v instanceof Date) return v.getTime();
    var n = Number(v);
    return isFinite(n) ? n : Date.parse(String(v));
  }
  function isBuried(card, now) {
    return !!card && timeMs(card.buriedUntil) > (now || Date.now());
  }
  function normalizeArabic(text) {
    return String(text == null ? "" : text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[\u064B-\u0652\u0670\u0640]/g, "").replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627").replace(/\u0649/g, "\u064A").replace(/\u0629/g, "\u0647").replace(/\u0624/g, "\u0648").replace(/\u0626/g, "\u064A").replace(/[\u0660-\u0669]/g, function(d) {
      return String(d.charCodeAt(0) - 1632);
    }).replace(/[\u06F0-\u06F9]/g, function(d) {
      return String(d.charCodeAt(0) - 1776);
    }).toLowerCase().trim();
  }
  function searchTokens(text) {
    return normalizeArabic(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }
  function editDistance(a, b, cap) {
    a = String(a || "");
    b = String(b || "");
    cap = cap == null ? 2 : cap;
    if (Math.abs(a.length - b.length) > cap) return cap + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      var best = cur[0];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > cap) return cap + 1;
      var tmp = prev;
      prev = cur;
      cur = tmp;
    }
    return prev[b.length];
  }
  var BROKEN_PLURAL = {
    "\u0634\u0631\u0627\u064A\u064A\u0646": "\u0634\u0631\u064A\u0627\u0646",
    "\u0631\u062C\u0644\u0627\u0646": "\u0631\u062C\u0644",
    "\u0631\u062C\u0644\u064A\u0646": "\u0631\u062C\u0644",
    "\u0627\u0644\u0633\u0646\u0647": "\u0644\u0633\u0627\u0646",
    "\u0627\u0648\u0631\u062F\u0647": "\u0648\u0631\u064A\u062F",
    "\u0639\u0638\u0627\u0645": "\u0639\u0638\u0645",
    "\u0627\u0639\u0635\u0627\u0628": "\u0639\u0635\u0628",
    "\u063A\u062F\u062F": "\u063A\u062F\u0647",
    "\u0627\u0637\u0628\u0627\u0621": "\u0637\u0628\u064A\u0628",
    "\u0627\u0645\u0631\u0627\u0636": "\u0645\u0631\u0636",
    "\u0627\u0639\u0636\u0627\u0621": "\u0639\u0636\u0648",
    "\u0627\u0646\u0633\u062C\u0647": "\u0646\u0633\u064A\u062C",
    "\u062E\u0644\u0627\u064A\u0627": "\u062E\u0644\u064A\u0647",
    "\u0627\u062F\u0648\u064A\u0647": "\u062F\u0648\u0627\u0621",
    "\u0627\u0639\u0631\u0627\u0636": "\u0639\u0631\u0636",
    "\u0627\u0633\u0628\u0627\u0628": "\u0633\u0628\u0628",
    "\u0646\u062A\u0627\u064A\u062C": "\u0646\u062A\u064A\u062C\u0647",
    "\u0648\u0638\u0627\u064A\u0641": "\u0648\u0638\u064A\u0641\u0647",
    "\u0643\u0644\u064A": "\u0643\u0644\u064A\u0647",
    "\u0639\u0636\u0644": "\u0639\u0636\u0644\u0647",
    "\u0627\u0648\u0639\u064A\u0647": "\u0648\u0639\u0627\u0621",
    "\u0627\u0645\u0639\u0627\u0621": "\u0645\u0639\u064A",
    // v5.176: قلوب/عيون/أسنان… matched nothing exact (5/18 fuzzy only).
    "\u0642\u0644\u0648\u0628": "\u0642\u0644\u0628",
    "\u0639\u064A\u0648\u0646": "\u0639\u064A\u0646",
    "\u0627\u0633\u0646\u0627\u0646": "\u0633\u0646",
    "\u0627\u0636\u0644\u0627\u0639": "\u0636\u0644\u0639",
    "\u0645\u0641\u0627\u0635\u0644": "\u0645\u0641\u0635\u0644",
    "\u0627\u0631\u0628\u0637\u0647": "\u0631\u0628\u0627\u0637",
    "\u0627\u0648\u062A\u0627\u0631": "\u0648\u062A\u0631",
    "\u063A\u0636\u0627\u0631\u064A\u0641": "\u063A\u0636\u0631\u0648\u0641",
    "\u0627\u063A\u0634\u064A\u0647": "\u063A\u0634\u0627\u0621",
    "\u0627\u062D\u0645\u0627\u0636": "\u062D\u0645\u0636",
    "\u0627\u0645\u0644\u0627\u062D": "\u0645\u0644\u062D",
    "\u0645\u0639\u0627\u062F\u0646": "\u0645\u0639\u062F\u0646",
    "\u0639\u0646\u0627\u0635\u0631": "\u0639\u0646\u0635\u0631",
    "\u0627\u0643\u0628\u0627\u062F": "\u0643\u0628\u062F",
    "\u0627\u062F\u0645\u063A\u0647": "\u062F\u0645\u0627\u063A",
    "\u0627\u0630\u0627\u0646": "\u0627\u0630\u0646",
    "\u062F\u0647\u0648\u0646": "\u062F\u0647\u0646",
    "\u0633\u0648\u0627\u064A\u0644": "\u0633\u0627\u064A\u0644",
    "\u0636\u063A\u0648\u0637": "\u0636\u063A\u0637",
    "\u0643\u0644\u064A\u062A\u064A\u0646": "\u0643\u0644\u064A\u0647",
    "\u0643\u0644\u064A\u062A\u0627\u0646": "\u0643\u0644\u064A\u0647",
    "\u0631\u064A\u062A\u064A\u0646": "\u0631\u064A\u0647",
    "\u0631\u064A\u062A\u0627\u0646": "\u0631\u064A\u0647",
    "\u0639\u064A\u0646\u064A\u0646": "\u0639\u064A\u0646",
    "\u064A\u062F\u064A\u0646": "\u064A\u062F",
    "\u0641\u062D\u0648\u0635\u0627\u062A": "\u0641\u062D\u0635",
    "\u062A\u062D\u0627\u0644\u064A\u0644": "\u062A\u062D\u0644\u064A\u0644",
    "\u0641\u0637\u0631\u064A\u0627\u062A": "\u0641\u0637\u0631",
    "\u0643\u0633\u0648\u0631": "\u0643\u0633\u0631",
    "\u062C\u0631\u0648\u062D": "\u062C\u0631\u062D",
    "\u062D\u0631\u0648\u0642": "\u062D\u0631\u0642",
    "\u0628\u0643\u062A\u064A\u0631\u064A\u0627": "\u0628\u0643\u062A\u064A\u0631\u064A",
    "\u0627\u0648\u0631\u0627\u0645": "\u0648\u0631\u0645",
    "\u0645\u0646\u0627\u0639\u0647": "\u0645\u0646\u0627\u0639\u064A",
    "\u0627\u0644\u062A\u0647\u0627\u0628\u0627\u062A": "\u0627\u0644\u062A\u0647\u0627\u0628",
    "\u062A\u0647\u0627\u0628\u0627\u062A": "\u0627\u0644\u062A\u0647\u0627\u0628",
    "\u0627\u0644\u064A\u0627\u0641": "\u0644\u064A\u0641\u0647",
    "\u064A\u0627\u0641": "\u0644\u064A\u0641",
    "\u0627\u062C\u0647\u0632\u0647": "\u062C\u0647\u0627\u0632",
    "\u0645\u0631\u0627\u062D\u0644": "\u0645\u0631\u062D\u0644\u0647",
    "\u0645\u062E\u0627\u0637\u0631": "\u062E\u0637\u0631",
    "\u0639\u0648\u0627\u0645\u0644": "\u0639\u0627\u0645\u0644",
    "\u0627\u0633\u064A\u0644\u0647": "\u0633\u0648\u0627\u0644",
    "\u0645\u0631\u0627\u062C\u0639": "\u0645\u0631\u062C\u0639",
    "\u0645\u0635\u0627\u062F\u0631": "\u0645\u0635\u062F\u0631",
    "\u0631\u0633\u0648\u0645\u0627\u062A": "\u0631\u0633\u0645",
    "\u062C\u062F\u0627\u0648\u0644": "\u062C\u062F\u0648\u0644",
    "\u0644\u0642\u0627\u062D\u0627\u062A": "\u0644\u0642\u0627\u062D",
    "\u0628\u0637\u064A\u0646\u0627\u062A": "\u0628\u0637\u064A\u0646",
    "\u0641\u0642\u0631\u0627\u062A": "\u0641\u0642\u0631\u0647",
    "\u0627\u0646\u0648\u0627\u0639": "\u0646\u0648\u0639",
    "\u0627\u0634\u0643\u0627\u0644": "\u0634\u0643\u0644",
    "\u0627\u0633\u0628\u0627\u0628": "\u0633\u0628\u0628",
    "\u0645\u062D\u0627\u0644\u064A\u0644": "\u0645\u062D\u0644\u0648\u0644",
    "\u0635\u0641\u0627\u064A\u062D": "\u0635\u0641\u064A\u062D\u0647",
    "\u062A\u062C\u0627\u0648\u064A\u0641": "\u062A\u062C\u0648\u064A\u0641",
    "\u0642\u0646\u0648\u0627\u062A": "\u0642\u0646\u0627\u0647",
    "\u0641\u062A\u062D\u0627\u062A": "\u0641\u062A\u062D\u0647",
    "\u062C\u062F\u0631\u0627\u0646": "\u062C\u062F\u0627\u0631",
    "\u0627\u0633\u0637\u062D": "\u0633\u0637\u062D",
    "\u062D\u0648\u0627\u0641": "\u062D\u0627\u0641\u0647",
    "\u0632\u0648\u0627\u064A\u0627": "\u0632\u0627\u0648\u064A\u0647",
    "\u0641\u0631\u0648\u0639": "\u0641\u0631\u0639",
    "\u062C\u0630\u0648\u0631": "\u062C\u0630\u0631",
    "\u0633\u064A\u0642\u0627\u0646": "\u0633\u0627\u0642",
    "\u0631\u0648\u0648\u0633": "\u0631\u0627\u0633",
    "\u0627\u0639\u0646\u0627\u0642": "\u0639\u0646\u0642",
    "\u0627\u062C\u0633\u0627\u0645": "\u062C\u0633\u0645",
    "\u0630\u064A\u0648\u0644": "\u0630\u064A\u0644",
    "\u0627\u062C\u0646\u062D\u0647": "\u062C\u0646\u0627\u062D",
    "\u0642\u0631\u0648\u0646": "\u0642\u0631\u0646",
    "\u062D\u0628\u0627\u0644": "\u062D\u0628\u0644",
    "\u0634\u0631\u0627\u064A\u0637": "\u0634\u0631\u064A\u0637",
    "\u0627\u0643\u064A\u0627\u0633": "\u0643\u064A\u0633",
    "\u062C\u064A\u0648\u0628": "\u062C\u064A\u0628",
    "\u062B\u0642\u0648\u0628": "\u062B\u0642\u0628",
    "\u0634\u0642\u0648\u0642": "\u0634\u0642",
    "\u0627\u062E\u0627\u062F\u064A\u062F": "\u0627\u062E\u062F\u0648\u062F",
    "\u0646\u0648\u064A": "\u0646\u0648\u0627\u0647",
    "\u0634\u0641\u0627\u0647": "\u0634\u0641\u0647",
    "\u062E\u062F\u0648\u062F": "\u062E\u062F",
    "\u062C\u0641\u0648\u0646": "\u062C\u0641\u0646",
    "\u0631\u0645\u0648\u0634": "\u0631\u0645\u0634",
    "\u062D\u0648\u0627\u062C\u0628": "\u062D\u0627\u062C\u0628",
    "\u0643\u0648\u0627\u062D\u0644": "\u0643\u0627\u062D\u0644",
    "\u0645\u0639\u0627\u0635\u0645": "\u0645\u0639\u0635\u0645",
    "\u0635\u062F\u0648\u0631": "\u0635\u062F\u0631",
    "\u0628\u0637\u0648\u0646": "\u0628\u0637\u0646",
    "\u0638\u0647\u0648\u0631": "\u0638\u0647\u0631",
    "\u0631\u0642\u0627\u0628": "\u0631\u0642\u0628\u0647",
    "\u0648\u062C\u0648\u0647": "\u0648\u062C\u0647",
    "\u062C\u0628\u0627\u0647": "\u062C\u0628\u0647\u0647",
    "\u0627\u0646\u0648\u0641": "\u0627\u0646\u0641",
    "\u062D\u0646\u0627\u062C\u0631": "\u062D\u0646\u062C\u0631\u0647",
    "\u0627\u0637\u062D\u0644\u0647": "\u0637\u062D\u0627\u0644",
    "\u0645\u0628\u0627\u064A\u0636": "\u0645\u0628\u064A\u0636",
    "\u0627\u062B\u062F\u0627\u0621": "\u062B\u062F\u064A",
    "\u0627\u0637\u0631\u0627\u0641": "\u0637\u0631\u0641",
    "\u0627\u0635\u0627\u0628\u0639": "\u0627\u0635\u0628\u0639",
    "\u0627\u0638\u0627\u0641\u0631": "\u0638\u0641\u0631",
    "\u0627\u0643\u062A\u0627\u0641": "\u0643\u062A\u0641",
    "\u0627\u0642\u062F\u0627\u0645": "\u0642\u062F\u0645",
    "\u0627\u0631\u062D\u0627\u0645": "\u0631\u062D\u0645",
    "\u0636\u0644\u0648\u0639": "\u0636\u0644\u0639",
    "\u0627\u062D\u0634\u0627\u0621": "\u062D\u0634\u0627",
    "\u0627\u0647\u062F\u0627\u0628": "\u0647\u062F\u0628",
    "\u0633\u0645\u0648\u0645": "\u0633\u0645",
    "\u062C\u0631\u0627\u062B\u064A\u0645": "\u062C\u0631\u062B\u0648\u0645\u0647",
    "\u062F\u064A\u062F\u0627\u0646": "\u062F\u0648\u062F\u0647",
    "\u0648\u062C\u0646\u062A\u0627\u0646": "\u0648\u062C\u0646\u0647",
    "\u0641\u062E\u0630\u0627\u0646": "\u0641\u062E\u0630",
    "\u0633\u0627\u0642\u0627\u0646": "\u0633\u0627\u0642",
    "\u0630\u0631\u0627\u0639\u0627\u0646": "\u0630\u0631\u0627\u0639",
    "\u0631\u0643\u0628\u062A\u0627\u0646": "\u0631\u0643\u0628\u0647",
    "\u0634\u0641\u062A\u0627\u0646": "\u0634\u0641\u0647",
    "\u062E\u0635\u064A\u062A\u0627\u0646": "\u062E\u0635\u064A\u0647",
    "\u0645\u0628\u064A\u0636\u0627\u0646": "\u0645\u0628\u064A\u0636",
    "\u0639\u064A\u0646\u0627\u0646": "\u0639\u064A\u0646",
    "\u0627\u0630\u0646\u0627\u0646": "\u0627\u0630\u0646",
    "\u064A\u062F\u0627\u0646": "\u064A\u062F",
    "\u0642\u062F\u0645\u0627\u0646": "\u0642\u062F\u0645",
    "\u0643\u062A\u0641\u0627\u0646": "\u0643\u062A\u0641",
    "\u062B\u0646\u0627\u064A\u0627": "\u062B\u0646\u064A\u0647",
    "\u062A\u0644\u0627\u0641\u064A\u0641": "\u062A\u0644\u0641\u064A\u0641",
    "\u0628\u0637\u064A\u0646\u0627\u0646": "\u0628\u0637\u064A\u0646",
    "\u0627\u0630\u064A\u0646\u0627\u0646": "\u0627\u0630\u064A\u0646",
    "\u062D\u0627\u062C\u0628\u0627\u0646": "\u062D\u0627\u062C\u0628",
    "\u062C\u0641\u0646\u0627\u0646": "\u062C\u0641\u0646",
    "\u0645\u0646\u062E\u0631\u0627\u0646": "\u0645\u0646\u062E\u0631",
    "\u0648\u0631\u0643\u0627\u0646": "\u0648\u0631\u0643",
    "\u0627\u0628\u0647\u0627\u0645\u0627\u0646": "\u0627\u0628\u0647\u0627\u0645",
    "\u0641\u0643\u0627\u0646": "\u0641\u0643",
    "\u062E\u062F\u0627\u0646": "\u062E\u062F",
    "\u0635\u062F\u063A\u0627\u0646": "\u0635\u062F\u063A",
    "\u0643\u0648\u0639\u0627\u0646": "\u0643\u0648\u0639",
    "\u0631\u0633\u063A\u0627\u0646": "\u0631\u0633\u063A",
    "\u0643\u0627\u062D\u0644\u0627\u0646": "\u0643\u0627\u062D\u0644",
    "\u0648\u062C\u0646\u062A\u064A\u0646": "\u0648\u062C\u0646\u0647",
    "\u0634\u0641\u062A\u064A\u0646": "\u0634\u0641\u0647",
    "\u062E\u0635\u064A\u062A\u064A\u0646": "\u062E\u0635\u064A\u0647",
    "\u0631\u0643\u0628\u062A\u064A\u0646": "\u0631\u0643\u0628\u0647",
    "\u0641\u062E\u0630\u064A\u0646": "\u0641\u062E\u0630",
    "\u0628\u0637\u064A\u0646\u064A\u0646": "\u0628\u0637\u064A\u0646",
    "\u0648\u0631\u0643\u064A\u0646": "\u0648\u0631\u0643",
    "\u0627\u0634\u0648\u0627\u0643": "\u0634\u0648\u0643\u0647",
    "\u0627\u0646\u064A\u0627\u0628": "\u0646\u0627\u0628",
    "\u0627\u0636\u0631\u0627\u0633": "\u0636\u0631\u0633",
    "\u0642\u0648\u0627\u0637\u0639": "\u0642\u0627\u0637\u0639",
    "\u0627\u0634\u0639\u0627\u0631": "\u0634\u0639\u0631",
    "\u0627\u0638\u0644\u0627\u0641": "\u0638\u0644\u0641",
    "\u062D\u0648\u0627\u0641\u0631": "\u062D\u0627\u0641\u0631",
    "\u0645\u062E\u0627\u0644\u0628": "\u0645\u062E\u0644\u0628",
    "\u0645\u0646\u0627\u0642\u064A\u0631": "\u0645\u0646\u0642\u0627\u0631",
    "\u0642\u0634\u0648\u0631": "\u0642\u0634\u0631\u0647",
    "\u0632\u0639\u0627\u0646\u0641": "\u0632\u0639\u0646\u0641\u0647",
    "\u062E\u064A\u0627\u0634\u064A\u0645": "\u062E\u064A\u0634\u0648\u0645",
    "\u0627\u064A\u062F\u064A": "\u064A\u062F",
    "\u0627\u0631\u062C\u0644": "\u0631\u062C\u0644",
    "\u0627\u0641\u062E\u0627\u0630": "\u0641\u062E\u0630",
    "\u0643\u0639\u0648\u0628": "\u0643\u0639\u0628",
    "\u0627\u0643\u0641": "\u0643\u0641",
    "\u0645\u0631\u0627\u0641\u0642": "\u0645\u0631\u0641\u0642",
    "\u0627\u0628\u0637\u0627\u0646": "\u0627\u0628\u0637",
    "\u0627\u0628\u0627\u0637": "\u0627\u0628\u0637",
    "\u0627\u062D\u0628\u0627\u0644": "\u062D\u0628\u0644",
    "\u062C\u0645\u0627\u062C\u0645": "\u062C\u0645\u062C\u0645\u0647",
    "\u0641\u0643\u0648\u0643": "\u0641\u0643",
    "\u0648\u062C\u0646\u0627\u062A": "\u0648\u062C\u0646\u0647",
    "\u0645\u0646\u0627\u062E\u0631": "\u0645\u0646\u062E\u0631",
    "\u0631\u064A\u0627\u062A": "\u0631\u064A\u0647",
    "\u0642\u0636\u0628\u0627\u0646": "\u0642\u0636\u064A\u0628",
    "\u0645\u0647\u0627\u0628\u0644": "\u0645\u0647\u0628\u0644",
    "\u0627\u0630\u0631\u0639": "\u0630\u0631\u0627\u0639",
    "\u0627\u0634\u0631\u0637\u0647": "\u0634\u0631\u064A\u0637",
    "\u0627\u064A\u0627\u062F": "\u064A\u062F",
    "\u0627\u0639\u064A\u0646": "\u0639\u064A\u0646",
    "\u0627\u0630\u064A\u0627\u0644": "\u0630\u064A\u0644",
    "\u0627\u062C\u0641\u0627\u0646": "\u062C\u0641\u0646",
    "\u0627\u0646\u0648\u064A\u0647": "\u0646\u0648\u0627\u0647",
    "\u0627\u0634\u0641\u0627\u0631": "\u0634\u0641\u0631",
    "\u0627\u0635\u062F\u0627\u063A": "\u0635\u062F\u063A",
    "\u0627\u0643\u0648\u0627\u0639": "\u0643\u0648\u0639",
    "\u0627\u0631\u0633\u0627\u063A": "\u0631\u0633\u063A",
    "\u0627\u0643\u0648\u0627\u062D\u0644": "\u0643\u0627\u062D\u0644",
    "\u0627\u0648\u0631\u0627\u0643": "\u0648\u0631\u0643",
    "\u0627\u0636\u0644\u0639": "\u0636\u0644\u0639",
    "\u0627\u0642\u0641\u0627\u0635": "\u0642\u0641\u0635",
    "\u0627\u062D\u0648\u0627\u0636": "\u062D\u0648\u0636",
    "\u0627\u062C\u0633\u0627\u062F": "\u062C\u0633\u062F",
    "\u0627\u0631\u0648\u0627\u062D": "\u0631\u0648\u062D",
    "\u0627\u0646\u0641\u0633": "\u0646\u0641\u0633",
    "\u0627\u0643\u0628\u062F": "\u0643\u0628\u062F",
    "\u0627\u0637\u062D\u0627\u0644": "\u0637\u062D\u0627\u0644",
    "\u0627\u0631\u0648\u0633": "\u0631\u0627\u0633",
    "\u0636\u0644\u0639\u0627\u0646": "\u0636\u0644\u0639",
    "\u0634\u0631\u064A\u0627\u0646\u0627\u0646": "\u0634\u0631\u064A\u0627\u0646",
    "\u0648\u0631\u064A\u062F\u0627\u0646": "\u0648\u0631\u064A\u062F",
    "\u0639\u0635\u0628\u0627\u0646": "\u0639\u0635\u0628",
    "\u063A\u062F\u062A\u0627\u0646": "\u063A\u062F\u0647",
    "\u062E\u0644\u064A\u062A\u0627\u0646": "\u062E\u0644\u064A\u0647",
    "\u0646\u0633\u064A\u062C\u0627\u0646": "\u0646\u0633\u064A\u062C",
    "\u0639\u0638\u0645\u0627\u0646": "\u0639\u0638\u0645",
    "\u0635\u0645\u0627\u0645\u0627\u0646": "\u0635\u0645\u0627\u0645",
    "\u0642\u0635\u0628\u062A\u0627\u0646": "\u0642\u0635\u0628\u0647",
    "\u062D\u0648\u064A\u0635\u0644\u062A\u0627\u0646": "\u062D\u0648\u064A\u0635\u0644\u0647",
    "\u0643\u0628\u064A\u0628\u062A\u0627\u0646": "\u0643\u0628\u064A\u0628\u0647",
    "\u0636\u0644\u0639\u064A\u0646": "\u0636\u0644\u0639",
    "\u0634\u0631\u064A\u0627\u0646\u064A\u0646": "\u0634\u0631\u064A\u0627\u0646",
    "\u0648\u0631\u064A\u062F\u064A\u0646": "\u0648\u0631\u064A\u062F",
    "\u0639\u0635\u0628\u064A\u0646": "\u0639\u0635\u0628",
    "\u063A\u062F\u062A\u064A\u0646": "\u063A\u062F\u0647",
    "\u062E\u0644\u064A\u062A\u064A\u0646": "\u062E\u0644\u064A\u0647",
    "\u0646\u0633\u064A\u062C\u064A\u0646": "\u0646\u0633\u064A\u062C",
    "\u0639\u0638\u0645\u064A\u0646": "\u0639\u0638\u0645",
    "\u0635\u0645\u0627\u0645\u064A\u0646": "\u0635\u0645\u0627\u0645",
    "\u0642\u0635\u0628\u062A\u064A\u0646": "\u0642\u0635\u0628\u0647",
    "\u062D\u0648\u064A\u0635\u0644\u062A\u064A\u0646": "\u062D\u0648\u064A\u0635\u0644\u0647",
    "\u0643\u0628\u064A\u0628\u062A\u064A\u0646": "\u0643\u0628\u064A\u0628\u0647",
    "\u0627\u062C\u0648\u0628\u0647": "\u062C\u0648\u0627\u0628",
    "\u062F\u0631\u0648\u0633": "\u062F\u0631\u0633",
    "\u0643\u062A\u0628": "\u0643\u062A\u0627\u0628",
    "\u0631\u0633\u0648\u0645": "\u0631\u0633\u0645",
    "\u0627\u0645\u062B\u0644\u0647": "\u0645\u062B\u0627\u0644",
    "\u0645\u0631\u0636\u064A": "\u0645\u0631\u064A\u0636",
    "\u0637\u0644\u0627\u0628": "\u0637\u0627\u0644\u0628",
    "\u0633\u0646\u0648\u0627\u062A": "\u0633\u0646\u0647",
    "\u0627\u064A\u0627\u0645": "\u064A\u0648\u0645",
    "\u062F\u0642\u0627\u064A\u0642": "\u062F\u0642\u064A\u0642\u0647",
    "\u062B\u0648\u0627\u0646\u064A": "\u062B\u0627\u0646\u064A\u0647",
    "\u0627\u0642\u0633\u0627\u0645": "\u0642\u0633\u0645",
    "\u0627\u062C\u0632\u0627\u0621": "\u062C\u0632\u0621",
    "\u0641\u0635\u0648\u0644": "\u0641\u0635\u0644",
    "\u0627\u0628\u0648\u0627\u0628": "\u0628\u0627\u0628",
    "\u0639\u0646\u0627\u0648\u064A\u0646": "\u0639\u0646\u0648\u0627\u0646",
    "\u0648\u062D\u062F\u0627\u062A": "\u0648\u062D\u062F\u0647",
    "\u0627\u0633\u0627\u0628\u064A\u0639": "\u0627\u0633\u0628\u0648\u0639",
    "\u0634\u0647\u0648\u0631": "\u0634\u0647\u0631",
    "\u0644\u064A\u0627\u0644\u064A": "\u0644\u064A\u0644\u0647",
    "\u0645\u0631\u0627\u062A": "\u0645\u0631\u0647",
    "\u0627\u062E\u0637\u0627\u0621": "\u062E\u0637\u0627",
    "\u062E\u0635\u0627\u064A\u0635": "\u062E\u0627\u0635\u064A\u0647",
    "\u0637\u0631\u0642": "\u0637\u0631\u064A\u0642\u0647",
    "\u0648\u0633\u0627\u064A\u0644": "\u0648\u0633\u064A\u0644\u0647",
    "\u0627\u062F\u0648\u0627\u062A": "\u0627\u062F\u0627\u0647",
    "\u0645\u0631\u0627\u0643\u0632": "\u0645\u0631\u0643\u0632",
    "\u0627\u0646\u0627\u0628\u064A\u0628": "\u0627\u0646\u0628\u0648\u0628",
    "\u0641\u0635\u0648\u0635": "\u0641\u0635",
    "\u0627\u0633\u0645\u0627\u0621": "\u0627\u0633\u0645",
    "\u062A\u0645\u0627\u0631\u064A\u0646": "\u062A\u0645\u0631\u064A\u0646",
    "\u0645\u0648\u0627\u0636\u064A\u0639": "\u0645\u0648\u0636\u0648\u0639",
    "\u0646\u0642\u0627\u0637": "\u0646\u0642\u0637\u0647",
    "\u0627\u0641\u0643\u0627\u0631": "\u0641\u0643\u0631\u0647",
    "\u0645\u0641\u0627\u0647\u064A\u0645": "\u0645\u0641\u0647\u0648\u0645",
    "\u0642\u0648\u0627\u0646\u064A\u0646": "\u0642\u0627\u0646\u0648\u0646",
    "\u0627\u0644\u0648\u0627\u0646": "\u0644\u0648\u0646",
    "\u0627\u062D\u062C\u0627\u0645": "\u062D\u062C\u0645",
    "\u0627\u0648\u0632\u0627\u0646": "\u0648\u0632\u0646",
    "\u0627\u0637\u0648\u0627\u0644": "\u0637\u0648\u0644",
    "\u062E\u0637\u0648\u0637": "\u062E\u0637",
    "\u062F\u0648\u0627\u064A\u0631": "\u062F\u0627\u064A\u0631\u0647",
    "\u0631\u0648\u0627\u0628\u0637": "\u0631\u0627\u0628\u0637",
    "\u0634\u0631\u0627\u064A\u062D": "\u0634\u0631\u064A\u062D\u0647",
    "\u0642\u0648\u0627\u064A\u0645": "\u0642\u0627\u064A\u0645\u0647",
    "\u0627\u0648\u0631\u0627\u0642": "\u0648\u0631\u0642\u0647",
    "\u0628\u0630\u0648\u0631": "\u0628\u0630\u0631\u0647",
    "\u062B\u0645\u0627\u0631": "\u062B\u0645\u0631\u0647",
    "\u0627\u0632\u0647\u0627\u0631": "\u0632\u0647\u0631\u0647",
    "\u062C\u0648\u0627\u0646\u0628": "\u062C\u0627\u0646\u0628",
    "\u062C\u0644\u0648\u062F": "\u062C\u0644\u062F",
    "\u0639\u0631\u0648\u0642": "\u0639\u0631\u0642",
    "\u0645\u062C\u0627\u0631\u064A": "\u0645\u062C\u0631\u064A",
    "\u0645\u0633\u0627\u0644\u0643": "\u0645\u0633\u0644\u0643",
    "\u0645\u062F\u0627\u0631\u0633": "\u0645\u062F\u0631\u0633\u0647",
    "\u0635\u064A\u0627\u062F\u0644\u0647": "\u0635\u064A\u062F\u0644\u064A",
    "\u0627\u0633\u0627\u062A\u0630\u0647": "\u0627\u0633\u062A\u0627\u0630",
    "\u062A\u0644\u0627\u0645\u064A\u0630": "\u062A\u0644\u0645\u064A\u0630",
    "\u0632\u0645\u0644\u0627\u0621": "\u0632\u0645\u064A\u0644",
    "\u0627\u0635\u062F\u0642\u0627\u0621": "\u0635\u062F\u064A\u0642",
    "\u0627\u0628\u0646\u0627\u0621": "\u0627\u0628\u0646",
    "\u0628\u0646\u0627\u062A": "\u0628\u0646\u062A",
    "\u0646\u0633\u0627\u0621": "\u0645\u0631\u0627\u0647",
    "\u0631\u062C\u0627\u0644": "\u0631\u062C\u0644",
    "\u0627\u0637\u0641\u0627\u0644": "\u0637\u0641\u0644",
    "\u0639\u0644\u0645\u0627\u0621": "\u0639\u0627\u0644\u0645",
    "\u0627\u062F\u0628\u0627\u0621": "\u0627\u062F\u064A\u0628",
    "\u0634\u0639\u0631\u0627\u0621": "\u0634\u0627\u0639\u0631",
    "\u0627\u062E\u0648\u0647": "\u0627\u062E",
    "\u0634\u064A\u0648\u062E": "\u0634\u064A\u062E",
    "\u0642\u0631\u0627\u0621": "\u0642\u0627\u0631\u064A",
    "\u0645\u0635\u0627\u0639\u062F": "\u0645\u0635\u0639\u062F",
    "\u0646\u0648\u0627\u0641\u0630": "\u0646\u0627\u0641\u0630\u0647",
    "\u0645\u0641\u0627\u062A\u064A\u062D": "\u0645\u0641\u062A\u0627\u062D",
    "\u0627\u0642\u0641\u0627\u0644": "\u0642\u0641\u0644",
    "\u062D\u0642\u0627\u064A\u0628": "\u062D\u0642\u064A\u0628\u0647",
    "\u0627\u0642\u0644\u0627\u0645": "\u0642\u0644\u0645",
    "\u062F\u0641\u0627\u062A\u0631": "\u062F\u0641\u062A\u0631",
    "\u0643\u0631\u0627\u0633\u064A": "\u0643\u0631\u0633\u064A",
    "\u0648\u0633\u0627\u064A\u062F": "\u0648\u0633\u0627\u062F\u0647",
    "\u0627\u063A\u0637\u064A\u0647": "\u063A\u0637\u0627\u0621",
    "\u0627\u062D\u0630\u064A\u0647": "\u062D\u0630\u0627\u0621",
    "\u0647\u0648\u0627\u062A\u0641": "\u0647\u0627\u062A\u0641",
    "\u062D\u0648\u0627\u0633\u064A\u0628": "\u062D\u0627\u0633\u0648\u0628",
    "\u0627\u0632\u0631\u0627\u0631": "\u0632\u0631",
    "\u0627\u0633\u0644\u0627\u0643": "\u0633\u0644\u0643",
    "\u0645\u0635\u0627\u0628\u064A\u062D": "\u0645\u0635\u0628\u0627\u062D",
    "\u0645\u0631\u0627\u0648\u062D": "\u0645\u0631\u0648\u062D\u0647",
    "\u0633\u0644\u0627\u0644\u0645": "\u0633\u0644\u0645",
    "\u0633\u0641\u0646": "\u0633\u0641\u064A\u0646\u0647",
    "\u062C\u0633\u0648\u0631": "\u062C\u0633\u0631",
    "\u0627\u0646\u0647\u0627\u0631": "\u0646\u0647\u0631",
    "\u0628\u062D\u0627\u0631": "\u0628\u062D\u0631",
    "\u062C\u0628\u0627\u0644": "\u062C\u0628\u0644",
    "\u0648\u062F\u064A\u0627\u0646": "\u0648\u0627\u062F\u064A",
    "\u0635\u062D\u0627\u0631\u064A": "\u0635\u062D\u0631\u0627\u0621",
    "\u062D\u062F\u0627\u064A\u0642": "\u062D\u062F\u064A\u0642\u0647",
    "\u0627\u0634\u062C\u0627\u0631": "\u0634\u062C\u0631\u0647",
    "\u0648\u0631\u0648\u062F": "\u0648\u0631\u062F\u0647",
    "\u0641\u0648\u0627\u0643\u0647": "\u0641\u0627\u0643\u0647\u0647",
    "\u062B\u064A\u0627\u0628": "\u062B\u0648\u0628",
    "\u0645\u0644\u0627\u0628\u0633": "\u0645\u0644\u0628\u0633",
    "\u0645\u062D\u0627\u0645\u0648\u0646": "\u0645\u062D\u0627\u0645\u064A",
    "\u0642\u0636\u0627\u0647": "\u0642\u0627\u0636\u064A",
    "\u0648\u0632\u0631\u0627\u0621": "\u0648\u0632\u064A\u0631",
    "\u0631\u0648\u0633\u0627\u0621": "\u0631\u064A\u064A\u0633",
    "\u0645\u0644\u0648\u0643": "\u0645\u0644\u0643",
    "\u0627\u0645\u0631\u0627\u0621": "\u0627\u0645\u064A\u0631",
    "\u062C\u0646\u0648\u062F": "\u062C\u0646\u062F\u064A",
    "\u0636\u0628\u0627\u0637": "\u0636\u0627\u0628\u0637",
    "\u0639\u0645\u0627\u0644": "\u0639\u0627\u0645\u0644",
    "\u062A\u062C\u0627\u0631": "\u062A\u0627\u062C\u0631",
    "\u0641\u0644\u0627\u062D\u0648\u0646": "\u0641\u0644\u0627\u062D",
    "\u0648\u0627\u0644\u062F\u0648\u0646": "\u0648\u0627\u0644\u062F",
    "\u0648\u0627\u0644\u062F\u0627\u062A": "\u0648\u0627\u0644\u062F\u0647",
    "\u0627\u0645\u0647\u0627\u062A": "\u0627\u0645",
    "\u0627\u0628\u0627\u0621": "\u0627\u0628",
    "\u0627\u062E\u0648\u0627\u062A": "\u0627\u062E\u062A",
    "\u0627\u0639\u0645\u0627\u0645": "\u0639\u0645",
    "\u0639\u0645\u0627\u062A": "\u0639\u0645\u0647",
    "\u0627\u062E\u0648\u0627\u0644": "\u062E\u0627\u0644",
    "\u062E\u0627\u0644\u0627\u062A": "\u062E\u0627\u0644\u0647",
    "\u0627\u062C\u062F\u0627\u062F": "\u062C\u062F",
    "\u062C\u062F\u0627\u062A": "\u062C\u062F\u0647",
    "\u0627\u062D\u0641\u0627\u062F": "\u062D\u0641\u064A\u062F",
    "\u0627\u0632\u0648\u0627\u062C": "\u0632\u0648\u062C",
    "\u0627\u064A\u062A\u0627\u0645": "\u064A\u062A\u064A\u0645",
    "\u0627\u0631\u0627\u0645\u0644": "\u0627\u0631\u0645\u0644\u0647",
    "\u0627\u0642\u0627\u0631\u0628": "\u0642\u0631\u064A\u0628",
    "\u062C\u064A\u0631\u0627\u0646": "\u062C\u0627\u0631",
    "\u0636\u064A\u0648\u0641": "\u0636\u064A\u0641",
    "\u062C\u0631\u062D\u064A": "\u062C\u0631\u064A\u062D",
    "\u0642\u062A\u0644\u064A": "\u0642\u062A\u064A\u0644",
    "\u0627\u0633\u0631\u064A": "\u0627\u0633\u064A\u0631",
    "\u0641\u0642\u0631\u0627\u0621": "\u0641\u0642\u064A\u0631",
    "\u0627\u063A\u0646\u064A\u0627\u0621": "\u063A\u0646\u064A",
    "\u0627\u0647\u062F\u0627\u0641": "\u0647\u062F\u0641",
    "\u0627\u0645\u0627\u0643\u0646": "\u0645\u0643\u0627\u0646",
    "\u0627\u0648\u0642\u0627\u062A": "\u0648\u0642\u062A",
    "\u0642\u0648\u0627\u0639\u062F": "\u0642\u0627\u0639\u062F\u0647",
    "\u0632\u0648\u0627\u0631": "\u0632\u0627\u064A\u0631",
    "\u0639\u0645\u0644\u0627\u0621": "\u0639\u0645\u064A\u0644",
    "\u0632\u0628\u0627\u064A\u0646": "\u0632\u0628\u0648\u0646",
    "\u062E\u0628\u0631\u0627\u0621": "\u062E\u0628\u064A\u0631",
    "\u062D\u0643\u0645\u0627\u0621": "\u062D\u0643\u064A\u0645",
    "\u0645\u0643\u0627\u062A\u0628": "\u0645\u0643\u062A\u0628",
    "\u0634\u0648\u0627\u0631\u0639": "\u0634\u0627\u0631\u0639",
    "\u062E\u0636\u0631\u0648\u0627\u062A": "\u062E\u0636\u0627\u0631",
    "\u0627\u0637\u0639\u0645\u0647": "\u0637\u0639\u0627\u0645",
    "\u0627\u0648\u0644\u0627\u062F": "\u0648\u0644\u062F",
    "\u0627\u0633\u0642\u0641": "\u0633\u0642\u0641",
    "\u0627\u0634\u0639\u0647": "\u0634\u0639\u0627\u0639",
    "\u0633\u0643\u0631\u064A\u0627\u062A": "\u0633\u0643\u0631",
    "\u0627\u0641\u0648\u0627\u0647": "\u0641\u0645",
    "\u0645\u0648\u0627\u062F": "\u0645\u0627\u062F\u0647",
    "\u062C\u0632\u064A\u064A\u0627\u062A": "\u062C\u0632\u064A\u0621",
    "\u0645\u0646\u0627\u0637\u0642": "\u0645\u0646\u0637\u0642\u0647",
    "\u062D\u062F\u0648\u062F": "\u062D\u062F",
    "\u0636\u0641\u0627\u064A\u0631": "\u0636\u0641\u064A\u0631\u0647",
    "\u0643\u0647\u0648\u0641": "\u0643\u0647\u0641",
    "\u062A\u0644\u0627\u0644\u064A\u0641": "\u062A\u0644\u0641\u064A\u0641",
    "\u0627\u0645\u0634\u0627\u0637": "\u0645\u0634\u0637",
    "\u0627\u0644\u0648\u0627\u062D": "\u0644\u0648\u062D",
    "\u0627\u0642\u0648\u0627\u0633": "\u0642\u0648\u0633",
    "\u0627\u0642\u0646\u064A\u0647": "\u0642\u0646\u0627\u0647",
    "\u062A\u0631\u0627\u0642\u064A": "\u062A\u0631\u0642\u0648\u0647",
    "\u062F\u0647\u0627\u0644\u064A\u0632": "\u062F\u0647\u0644\u064A\u0632",
    "\u0627\u0633\u0646\u0627\u062E": "\u0633\u0646\u062E",
    "\u0641\u0635\u064A\u0635\u0627\u062A": "\u0641\u0635\u064A\u0635",
    "\u0645\u062D\u0627\u0648\u0631": "\u0645\u062D\u0648\u0631",
    "\u0645\u0634\u0627\u0628\u0643": "\u0645\u0634\u0628\u0643",
    "\u0633\u0631\u0631": "\u0633\u0631\u0647",
    "\u0628\u0631\u0627\u0628\u062E": "\u0628\u0631\u0628\u062E",
    "\u062C\u0632\u0631": "\u062C\u0632\u064A\u0631\u0647",
    "\u0627\u0646\u0641\u0627\u0642": "\u0646\u0641\u0642",
    "\u0627\u0639\u0634\u0627\u0628": "\u0639\u0634\u0628\u0647",
    "\u062B\u062F\u064A\u064A\u0627\u062A": "\u062B\u062F\u064A",
    "\u0634\u0639\u0648\u0631": "\u0634\u0639\u0631",
    "\u0633\u062D\u0627\u064A\u0627": "\u0633\u062D\u0627\u0621",
    "\u0648\u0631\u0648\u0643": "\u0648\u0631\u0643",
    "\u0630\u0642\u0648\u0646": "\u0630\u0642\u0646",
    "\u0634\u0631\u062C\u064A\u0627\u062A": "\u0634\u0631\u062C",
    "\u0628\u0648\u0627\u0633\u064A\u0631": "\u0628\u0627\u0633\u0648\u0631",
    "\u0641\u062A\u0648\u0642": "\u0641\u062A\u0642",
    "\u0642\u0631\u0648\u062D": "\u0642\u0631\u062D\u0647",
    "\u0627\u0644\u062A\u0648\u0627\u0621\u0627\u062A": "\u0627\u0644\u062A\u0648\u0627\u0621",
    "\u0646\u062F\u0648\u0628": "\u0646\u062F\u0628\u0647",
    "\u0628\u062B\u0648\u0631": "\u0628\u062B\u0631\u0647",
    "\u062F\u0645\u0627\u0645\u0644": "\u062F\u0645\u0644",
    "\u062B\u0627\u0644\u064A\u0644": "\u062B\u0648\u0644\u0648\u0644"
    // v5.201 ثدييات/شعور/سحايا/بواسير/فتوق/ثآليل // v5.198 حكماء/مكاتب/شوارع/أولاد // v5.196 أهداف/أماكن/زوار/عملاء // v5.195 أعمام/عمات/أجداد/جيران // v5.194 والدات/أمهات/آباء/أخوات (v5.193 والدون) والدون محامون/قضاة/وزراء/جنود مدارس/صيادلة/نوافذ/سفن
    // v5.190 اسماء/تمارين/مواضيع/نقاط
  };
  var BP_SING = {};
  Object.keys(BROKEN_PLURAL).forEach(function(k) {
    BP_SING[BROKEN_PLURAL[k]] = 1;
  });
  function stemSearchTok(t) {
    if (/^[\u0600-\u06FF]+$/.test(t)) {
      var a = t.replace(/^(وال|فال|بال|كال|لل|ال)/, function(m) {
        var r = t.slice(m.length);
        return BROKEN_PLURAL[t] ? m : r.length >= 3 || BP_SING[r] || BROKEN_PLURAL[r] ? "" : m;
      });
      if (BROKEN_PLURAL[a]) a = BROKEN_PLURAL[a];
      for (var i = 0; i < 3; i++) {
        var b = a.replace(/(ات|ون|ين|ها|هم|هن|ه)$/, function(m) {
          return a.length - m.length >= 3 ? "" : m;
        });
        if (b === a) break;
        a = BROKEN_PLURAL[b] || b;
      }
      return a;
    }
    if (t.length > 4 && /ies$/.test(t)) return t.slice(0, -3) + "y";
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
    var cap = qTok.length >= 5 ? 2 : 1;
    var d = editDistance(qTok, tok, cap);
    return d <= cap ? d === 1 ? 0.55 : 0.4 : 0;
  }
  var hybridCache = typeof WeakMap !== "undefined" ? /* @__PURE__ */ new WeakMap() : null;
  var hybridTitle = function(it) {
    return it && (it.name || it.title || "");
  };
  var hybridTags = function(it) {
    return it && Array.isArray(it.tags) ? it.tags.join(" ") : "";
  };
  var hybridBody = function(it) {
    return it && (it.textCache || it.text || it.body || "");
  };
  function hybridSearch(items, query, opts) {
    opts = opts || {};
    var qToks = searchTokens(query).filter(function(t, i, a) {
      return a.indexOf(t) === i;
    }).slice(0, 12);
    if (!qToks.length || !Array.isArray(items)) return [];
    var phrase = qToks.join(" ");
    var qStems = qToks.map(stemSearchTok);
    if (opts.limit != null && isFinite(Number(opts.limit)) && Number(opts.limit) <= 0) return [];
    var limit = Math.max(1, Math.min(500, Math.round(Number(opts.limit)) || 100));
    var maxBody = Math.max(500, Math.min(2e5, Math.round(Number(opts.maxBodyChars)) || 3e4));
    var getTitle = opts.title || hybridTitle;
    var getTags = opts.tags || hybridTags;
    var getBody = opts.body || hybridBody;
    var out = [];
    items.forEach(function(item, idx) {
      if (!item || typeof item !== "object") return;
      var rawT = String(getTitle(item) || ""), rawG = String(getTags(item) || "");
      var rawB = String(getBody(item) || "");
      var cached = hybridCache ? hybridCache.get(item) : null;
      var fields, fieldToks, fieldStems;
      if (cached && cached.t === rawT && cached.g === rawG && cached.b === rawB && cached.maxBody === maxBody && cached.gt === getTitle && cached.gg === getTags && cached.gb === getBody) {
        fields = cached.fields;
        fieldToks = cached.fieldToks;
        fieldStems = cached.fieldStems;
      } else {
        fields = [
          { text: normalizeArabic(rawT), weight: 6 },
          { text: normalizeArabic(rawG), weight: 3 },
          { text: normalizeArabic(rawB.slice(0, maxBody)), weight: 1.5 }
        ];
        fieldToks = fields.map(function(f) {
          return f.text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
        });
        fieldStems = fieldToks.map(function(toks) {
          return toks.map(stemSearchTok);
        });
        if (hybridCache) hybridCache.set(item, {
          t: rawT,
          g: rawG,
          b: rawB,
          maxBody,
          gt: getTitle,
          gg: getTags,
          gb: getBody,
          fields,
          fieldToks,
          fieldStems
        });
      }
      var score = 0, matched = 0, fuzzy = false;
      qToks.forEach(function(qt, qi) {
        var qtStem = qStems[qi];
        var best = 0, bestFuzzy = false;
        fields.forEach(function(f, fi) {
          if (f.text && f.text.indexOf(qt) >= 0) {
            var exact = fieldToks[fi].indexOf(qt) >= 0 ? 1 : 0.75;
            if (f.weight * exact > best) {
              best = f.weight * exact;
              bestFuzzy = false;
            }
            return;
          }
          var toks = fieldToks[fi], stems = fieldStems[fi], n = Math.min(toks.length, 4e3);
          for (var i = 0; i < n; i++) {
            if (stems[i] === qtStem) {
              if (f.weight * 0.9 > best) {
                best = f.weight * 0.9;
                bestFuzzy = false;
              }
              continue;
            }
            if (Math.abs(toks[i].length - qt.length) > 4) continue;
            var fs = fuzzyTokenScore(qt, toks[i]);
            if (fs && f.weight * fs > best) {
              best = f.weight * fs;
              bestFuzzy = fs < 0.8;
            }
          }
        });
        if (best > 0) {
          matched++;
          score += best;
          if (bestFuzzy) fuzzy = true;
        }
      });
      if (!matched) return;
      score += matched / qToks.length * 4;
      if (phrase.length > 2) {
        if (fields[0].text.indexOf(phrase) >= 0) score += 5;
        else if (fields[2].text.indexOf(phrase) >= 0) score += 2;
      }
      out.push({ item, score: Math.round(score * 100) / 100, matched, fuzzy, _idx: idx });
    });
    out.sort(function(a, b) {
      return b.score - a.score || a._idx - b._idx;
    });
    return out.slice(0, limit).map(function(r) {
      delete r._idx;
      return r;
    });
  }
  function normalizeWithMap(text) {
    var src = String(text == null ? "" : text), out = "", map = [];
    for (var i = 0; i < src.length; i++) {
      var ch = src[i], code = src.charCodeAt(i);
      if (code >= 1611 && code <= 1618 || code === 1648 || code === 1600) continue;
      if ("\u0622\u0623\u0625\u0671".indexOf(ch) >= 0) ch = "\u0627";
      else if (ch === "\u0649") ch = "\u064A";
      else if (ch === "\u0629") ch = "\u0647";
      else if (ch === "\u0624") ch = "\u0648";
      else if (ch === "\u0626") ch = "\u064A";
      else if (code >= 1632 && code <= 1641) ch = String(code - 1632);
      else if (code >= 1776 && code <= 1785) ch = String(code - 1776);
      ch = ch.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
      for (var k = 0; k < ch.length; k++) {
        out += ch[k];
        map.push(i);
      }
    }
    return { text: out, map };
  }
  function searchSnippet(text, query, opts) {
    opts = opts || {};
    var src = String(text == null ? "" : text);
    var maxChars = Math.max(1e3, Math.min(2e5, Math.round(Number(opts.maxChars)) || 6e4));
    var radius = Math.max(20, Math.min(300, Math.round(Number(opts.radius)) || 90));
    var toks = searchTokens(query);
    if (!src || !toks.length) return { text: "", segments: [], found: false };
    var nm = normalizeWithMap(src.slice(0, maxChars));
    var spans = [];
    toks.forEach(function(tok) {
      var variants = [tok];
      Object.keys(BROKEN_PLURAL).forEach(function(pl) {
        if (BROKEN_PLURAL[pl] === stemSearchTok(tok) && variants.indexOf(pl) < 0) variants.push(pl);
      });
      variants.forEach(function(v) {
        var from = 0, guard = 0;
        while (guard++ < 50) {
          var at = nm.text.indexOf(v, from);
          if (at < 0) break;
          spans.push([nm.map[at], nm.map[at + v.length - 1] + 1]);
          from = at + v.length;
        }
      });
    });
    if (!spans.length) return { text: "", segments: [], found: false };
    spans.sort(function(a, b) {
      return a[0] - b[0];
    });
    var anchor = spans[0], bestCover = -1;
    spans.forEach(function(sp) {
      var cover = 0;
      spans.forEach(function(o) {
        if (o[0] >= sp[0] - radius && o[1] <= sp[1] + radius) cover++;
      });
      if (cover > bestCover) {
        bestCover = cover;
        anchor = sp;
      }
    });
    var start = Math.max(0, anchor[0] - radius);
    var end = Math.min(src.length, anchor[1] + radius);
    var snapCap = 40;
    while (start > 0 && snapCap-- > 0 && !/\s/.test(src[start - 1])) start--;
    snapCap = 40;
    while (end < src.length && snapCap-- > 0 && !/\s/.test(src[end])) end++;
    if (start > 0 && /[\uDC00-\uDFFF]/.test(src[start])) start++;
    if (end > start && /[\uD800-\uDBFF]/.test(src[end - 1])) end--;
    var inside = spans.filter(function(sp) {
      return sp[0] >= start && sp[1] <= end;
    });
    var segments = [], pos = start;
    if (start > 0) segments.push({ text: "\u2026 ", hit: false });
    inside.forEach(function(sp) {
      if (sp[0] < pos) return;
      if (sp[0] > pos) segments.push({ text: src.slice(pos, sp[0]), hit: false });
      segments.push({ text: src.slice(sp[0], sp[1]), hit: true });
      pos = sp[1];
    });
    if (pos < end) segments.push({ text: src.slice(pos, end), hit: false });
    if (end < src.length) segments.push({ text: " \u2026", hit: false });
    return { text: segments.map(function(s) {
      return s.text;
    }).join(""), segments, found: true };
  }
  function fsrsSchedule(card, grade, now, opts) {
    var retention = normRetention(opts && opts.desiredRetention);
    var g = normGrade(grade);
    if (!g) throw new Error("fsrsSchedule: grade must be 1..4 (Again/Hard/Good/Easy)");
    now = isFinite(timeMs(now)) ? timeMs(now) : Date.now();
    var c = migrateCardToFsrs(card || {}, now);
    var f = c.fsrs;
    var prevState = f.state || c.state || "new";
    var S = Number(f.stability) || 0;
    var D = clamp(Number(f.difficulty) || 5, 1, 10);
    var last = f.lastReview || c.lastReview || null;
    var elapsed = last ? Math.max(0, (now - last) / DAY) : 0;
    var R = S > 0 ? retrievability(elapsed, S) : 0;
    var dStep = { 1: 0.9, 2: 0.35, 3: -0.05, 4: -0.55 }[g];
    var D2 = clamp(Math.round((D + dStep + (5 - D) * 0.04) * 100) / 100, 1, 10);
    var S2, state2, dueMs, lapses = countOf(f.lapses);
    var isNew = prevState === "new" || S <= 0;
    if (isNew || prevState === "learning" || prevState === "relearning") {
      var S0 = { 1: 0.4, 2: 1.1, 3: 2.4, 4: 5 }[g];
      S2 = Math.max(S, S0) * (prevState === "relearning" && g > 1 ? 0.7 : 1);
      if (g > 1 && S >= S0) S2 = S * { 2: 1.05, 3: 1.25, 4: 1.6 }[g] * (prevState === "relearning" ? 0.7 : 1);
      if (g === 1) {
        state2 = prevState === "relearning" ? "relearning" : "learning";
        dueMs = 10 * MIN;
        S2 = Math.min(S2, 0.5);
      } else {
        state2 = "review";
        dueMs = intervalFor(S2, retention) * DAY;
      }
      if (prevState === "relearning" && g === 1) lapses++;
    } else if (g === 1) {
      S2 = clamp(S * 0.3 * (1.1 - D2 / 20), 0.2, Math.max(0.3, S));
      state2 = "relearning";
      lapses++;
      dueMs = 10 * MIN;
    } else {
      var base = { 2: 1.35, 3: 2.1, 4: 3 }[g];
      var diffFactor = clamp((11 - D2) / 6, 0.55, 1.65);
      var rFactor = clamp(1.25 - R * 0.45, 0.8, 1.25);
      S2 = S * base * diffFactor * rFactor;
      var floor = { 2: S * 1.15 + 0.1, 3: S * 1.6 + 0.2, 4: S * 2.2 + 0.3 }[g];
      S2 = Math.max(S2, floor);
      state2 = "review";
      dueMs = intervalFor(S2, retention) * DAY;
    }
    S2 = Math.round(clamp(S2, 0.1, 36500) * 1e3) / 1e3;
    var intervalDays = dueMs / DAY;
    c.fsrs = { stability: S2, difficulty: D2, state: state2, reps: countOf(f.reps) + 1, lapses, lastReview: now, elapsedDays: Math.round(elapsed * 1e3) / 1e3, retrievability: Math.round(R * 1e3) / 1e3 };
    c.state = state2;
    c.stability = S2;
    c.difficulty = D2;
    c.due = now + Math.round(dueMs);
    c.interval = state2 === "review" ? Math.max(1, Math.round(intervalDays)) : state2 === "relearning" ? Math.max(1, Math.round(S2)) : c.interval || 0;
    c.ease = easeFromDifficulty(D2);
    c.reps = c.fsrs.reps;
    c.lapses = lapses;
    c.lastReview = now;
    c.step = state2 === "review" ? 0 : c.step || 0;
    return c;
  }
  function fsrsIntervalLabel(card, grade, now, lang, opts) {
    var nowMs = isFinite(timeMs(now)) && timeMs(now) > 0 ? timeMs(now) : Date.now();
    var n = fsrsSchedule(card, grade, nowMs, opts);
    var diff = n.due - nowMs;
    var u = lang === "ar" ? { m: "\u062F", h: "\u0633", d: "\u064A", mo: "\u0634", y: "\u0633\u0646\u0629" } : { m: "m", h: "h", d: "d", mo: "mo", y: "y" };
    var mins = Math.max(1, Math.round(diff / MIN));
    if (mins < 60) return mins + u.m;
    var hrs = diff / (60 * MIN);
    if (hrs < 24) return Math.round(hrs) + u.h;
    var days = Math.round(diff / DAY);
    return days < 30 ? days + u.d : days < 365 ? (days / 30).toFixed(1).replace(".0", "") + u.mo : (days / 365).toFixed(1).replace(".0", "") + u.y;
  }
  function foldDigits(s) {
    return String(s == null ? "" : s).replace(/[\u0660-\u0669]/g, function(d) {
      return String(d.charCodeAt(0) - 1632);
    }).replace(/[\u06F0-\u06F9]/g, function(d) {
      return String(d.charCodeAt(0) - 1776);
    });
  }
  function toMin(t) {
    if (t == null) return null;
    if (typeof t === "number") return isFinite(t) && t >= 0 && t < 1440 ? t : null;
    var raw = foldDigits(t).trim();
    var pm = /(?:^|\s)(pm|p\.m\.|مساءً|مساء|م)$/i.test(raw);
    var am = /(?:^|\s)(am|a\.m\.|صباحًا|صباحا|صباح|ص)$/i.test(raw);
    if (pm || am) raw = raw.replace(/\s*(pm|am|p\.m\.|a\.m\.|مساءً|مساء|صباحًا|صباحا|صباح|م|ص)$/i, "").trim();
    var m = raw.match(/^(\d{1,2})(?::(\d{2})(?::\d{2})?)?$/);
    if (!m || m[2] == null && !pm && !am) return null;
    var h = Number(m[1]), min = m[2] == null ? 0 : Number(m[2]);
    if (pm || am) {
      if (h < 1 || h > 12) return null;
      h = h % 12 + (pm ? 12 : 0);
    }
    return h < 24 && min < 60 ? h * 60 + min : null;
  }
  function eventRange(e) {
    var start = toMin(e.start != null ? e.start : e.startMin);
    if (start == null) return null;
    var end = toMin(e.end != null ? e.end : e.endMin);
    var durRaw = e.duration != null ? e.duration : e.durationMin;
    if (end == null && durRaw != null) {
      var dur = typeof durRaw === "number" ? durRaw : typeof durRaw === "string" && durRaw.trim() !== "" ? Number(foldDigits(durRaw).trim()) : NaN;
      if (!isFinite(dur) || dur <= 0 || dur > 1440) return null;
      end = start + dur;
    }
    if (end == null || !isFinite(end)) return null;
    if (end < start) end += 1440;
    if (end <= start || end - start > 1440) return null;
    return { start, end };
  }
  function minToTime(m) {
    return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  }
  function nextDateStr(date) {
    var m = String(date).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + 1));
    return d.toISOString().slice(0, 10);
  }
  function plannerConflicts(events, opts) {
    opts = opts || {};
    var byDate = {};
    (Array.isArray(events) ? events : []).forEach(function(e) {
      if (!e) return;
      if (e.done && !opts.includeDone) return;
      var date = normDateStr(e.occDate || e.date);
      var r = eventRange(e);
      if (!date || !r) return;
      (byDate[date] = byDate[date] || []).push({ e, start: r.start, end: r.end });
      if (r.end > 1440) {
        var nd = nextDateStr(date);
        if (nd) (byDate[nd] = byDate[nd] || []).push({ e, start: 0, end: r.end - 1440, spill: true });
      }
    });
    var out = [];
    Object.keys(byDate).sort().forEach(function(date) {
      var list = byDate[date].sort(function(a2, b2) {
        return a2.start - b2.start || a2.end - b2.end;
      });
      for (var i = 0; i < list.length; i++) {
        for (var j = i + 1; j < list.length; j++) {
          var a = list[i], b = list[j];
          if (a.e === b.e) continue;
          if (b.start >= a.end) break;
          var os = Math.max(a.start, b.start), oe = Math.min(a.end, b.end);
          if (oe > os) out.push({ date, aId: a.e.id, bId: b.e.id, aTitle: a.e.title || "", bTitle: b.e.title || "", overlapStart: minToTime(os), overlapEnd: minToTime(oe), overlapMinutes: oe - os });
        }
      }
    });
    return out;
  }
  var PRIO = { high: 0, med: 1, medium: 1, low: 2 };
  function bumpPriority(p, overdueDays) {
    var pk = String(p || "med").toLowerCase();
    var cur = Object.prototype.hasOwnProperty.call(PRIO, pk) ? PRIO[pk] : null;
    if (cur == null) cur = 1;
    if (overdueDays >= 2 && cur > 0) cur -= 1;
    return ["high", "med", "low"][cur];
  }
  function normDateStr(s) {
    var m = foldDigits(s).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return dt.toISOString().slice(0, 10);
  }
  function daysBetween(a, b) {
    var pa = String(a).split("-").map(Number), pb = String(b).split("-").map(Number);
    if (pa.length < 3 || pb.length < 3) return 0;
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / DAY);
  }
  function carryOverTasks(tasks, today) {
    var out = [];
    (Array.isArray(tasks) ? tasks : []).forEach(function(t) {
      if (!t || t.done) return;
      if (t.completedAt || t.cancelled || t.canceled) return;
      if (/^(done|completed|cancelled|canceled|منجز|مكتمل|ملغي|ملغى)$/i.test(String(t.status || "").trim())) return;
      if (t.repeat && t.repeat !== "none") return;
      var date = normDateStr(t.date), todayN = normDateStr(today);
      if (!date || !todayN || date >= todayN) return;
      var overdue = daysBetween(date, todayN);
      var copy = {};
      Object.keys(t).forEach(function(k) {
        Object.defineProperty(copy, k, { value: t[k], enumerable: true, writable: true, configurable: true });
      });
      copy.date = todayN;
      copy.carriedFrom = t.carriedFrom || date;
      copy.carryCount = countOf(t.carryCount) + 1;
      copy.overdueDays = overdue;
      copy.priority = bumpPriority(t.priority, overdue);
      out.push(copy);
    });
    return out.sort(function(a, b) {
      var pa = PRIO[a.priority], pb = PRIO[b.priority];
      if (pa !== pb) return pa - pb;
      if (b.overdueDays !== a.overdueDays) return b.overdueDays - a.overdueDays;
      return String(a.start || "99:99").localeCompare(String(b.start || "99:99"));
    });
  }
  function deepClone(v) {
    if (v == null || typeof v !== "object") return v;
    try {
      return JSON.parse(JSON.stringify(v));
    } catch (e) {
      return Array.isArray(v) ? v.slice() : Object.assign({}, v);
    }
  }
  function migrateKv(data, migrations, targetVersion) {
    var isWrapped = data && typeof data === "object" && "values" in data && "version" in data;
    var from = isWrapped ? Number(data.version) || 0 : 0;
    var values = deepClone(isWrapped ? data.values : data || {});
    var target = targetVersion != null ? targetVersion : Math.max.apply(null, [from].concat(Object.keys(migrations || {}).map(function(k) {
      return Number(k) + 1;
    })));
    var applied = [];
    for (var v = from; v < target; v++) {
      var step = (migrations || {})[v];
      if (typeof step !== "function") throw new Error("migrateKv: missing migration from version " + v);
      values = step(values);
      if (values == null || typeof values !== "object") throw new Error("migrateKv: migration from version " + v + " did not return an object");
      applied.push(v);
    }
    return { data: { version: target, values }, fromVersion: from, toVersion: target, applied };
  }
  var APEX_MIGRATIONS = {
    1: function(stores) {
      var out = deepClone(stores || {});
      if (Array.isArray(out.questions)) out.questions = out.questions.map(function(q) {
        var c = Object.assign({}, q);
        if (!c.topic) c.topic = qTopic(c) || "general";
        return c;
      });
      if (Array.isArray(out.cards)) out.cards = out.cards.map(function(c) {
        return migrateCardToFsrs(c, 0);
      });
      if (Array.isArray(out.tasks)) out.tasks = out.tasks.map(function(t) {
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
  var SAMPLE_QUESTIONS = [
    { id: "sample-1", type: "mcq", topic: "physiology", subject: "Physiology", difficulty: "easy", text: "Which chamber of the heart pumps blood to the whole body?", textAr: "\u0623\u064A \u062D\u062C\u0631\u0629 \u0641\u064A \u0627\u0644\u0642\u0644\u0628 \u062A\u0636\u062E \u0627\u0644\u062F\u0645 \u0625\u0644\u0649 \u0627\u0644\u062C\u0633\u0645 \u0643\u0644\u0647\u061F", options: ["Right atrium", "Left ventricle", "Right ventricle", "Left atrium"], correct: 1, explanation: "The left ventricle pumps oxygenated blood into the aorta for the systemic circulation." },
    { id: "sample-2", type: "mcq", topic: "anatomy", subject: "Anatomy", difficulty: "easy", text: "How many lobes does the right lung have?", textAr: "\u0643\u0645 \u0641\u0635\u0627\u064B \u0641\u064A \u0627\u0644\u0631\u0626\u0629 \u0627\u0644\u064A\u0645\u0646\u0649\u061F", options: ["Two", "Three", "Four", "One"], correct: 1, explanation: "The right lung has three lobes: upper, middle and lower." },
    { id: "sample-3", type: "mcq", topic: "biochem", subject: "Biochemistry", difficulty: "medium", text: "Which organ produces insulin?", textAr: "\u0623\u064A \u0639\u0636\u0648 \u064A\u0646\u062A\u062C \u0627\u0644\u0625\u0646\u0633\u0648\u0644\u064A\u0646\u061F", options: ["Liver", "Pancreas", "Spleen", "Kidney"], correct: 1, explanation: "Beta cells of the pancreatic islets of Langerhans secrete insulin." },
    { id: "sample-4", type: "mcq", topic: "physiology", subject: "Physiology", difficulty: "medium", text: "What is the normal resting heart rate range for adults?", textAr: "\u0645\u0627 \u0627\u0644\u0645\u0639\u062F\u0644 \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0644\u0646\u0628\u0636 \u0627\u0644\u0642\u0644\u0628 \u0639\u0646\u062F \u0627\u0644\u0628\u0627\u0644\u063A\u064A\u0646 \u0648\u0642\u062A \u0627\u0644\u0631\u0627\u062D\u0629\u061F", options: ["40\u201350 bpm", "60\u2013100 bpm", "100\u2013120 bpm", "120\u2013140 bpm"], correct: 1, explanation: "A normal adult resting heart rate is 60\u2013100 beats per minute." },
    { id: "sample-5", type: "tf", topic: "anatomy", subject: "Anatomy", difficulty: "easy", text: "The femur is the longest bone in the human body.", textAr: "\u0639\u0638\u0645 \u0627\u0644\u0641\u062E\u0630 \u0647\u0648 \u0623\u0637\u0648\u0644 \u0639\u0638\u0645 \u0641\u064A \u062C\u0633\u0645 \u0627\u0644\u0625\u0646\u0633\u0627\u0646.", correct: true, explanation: "The femur (thigh bone) is the longest and strongest bone in the body." },
    { id: "sample-6", type: "mcq", topic: "microbiology", subject: "Microbiology", difficulty: "medium", text: "Which structure do bacteria use to move?", textAr: "\u0645\u0627 \u0627\u0644\u062A\u0631\u0643\u064A\u0628 \u0627\u0644\u0630\u064A \u062A\u0633\u062A\u062E\u062F\u0645\u0647 \u0627\u0644\u0628\u0643\u062A\u064A\u0631\u064A\u0627 \u0644\u0644\u062D\u0631\u0643\u0629\u061F", options: ["Cilia", "Flagella", "Capsule", "Ribosome"], correct: 1, explanation: "Bacterial flagella are whip-like appendages used for motility." },
    { id: "sample-7", type: "mcq", topic: "pharmacology", subject: "Pharmacology", difficulty: "hard", text: "Which vitamin is needed for normal blood clotting?", textAr: "\u0623\u064A \u0641\u064A\u062A\u0627\u0645\u064A\u0646 \u0644\u0627\u0632\u0645 \u0644\u062A\u062E\u062B\u0631 \u0627\u0644\u062F\u0645 \u0627\u0644\u0637\u0628\u064A\u0639\u064A\u061F", options: ["Vitamin A", "Vitamin K", "Vitamin C", "Vitamin B12"], correct: 1, explanation: "Vitamin K is required to activate clotting factors II, VII, IX and X." },
    { id: "sample-8", type: "mcq", topic: "physiology", subject: "Physiology", difficulty: "hard", text: "Where does gas exchange take place in the lungs?", textAr: "\u0623\u064A\u0646 \u064A\u062D\u062F\u062B \u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u063A\u0627\u0632\u0627\u062A \u0641\u064A \u0627\u0644\u0631\u0626\u062A\u064A\u0646\u061F", options: ["Bronchi", "Alveoli", "Trachea", "Pleura"], correct: 1, explanation: "Gas exchange occurs across the thin walls of the alveoli." },
    { id: "sample-9", type: "tf", topic: "biochem", subject: "Biochemistry", difficulty: "easy", text: "DNA is stored mainly in the cell nucleus.", textAr: "\u064A\u064F\u062D\u0641\u0638 \u0627\u0644\u062D\u0645\u0636 \u0627\u0644\u0646\u0648\u0648\u064A DNA \u0623\u0633\u0627\u0633\u0627\u064B \u0641\u064A \u0646\u0648\u0627\u0629 \u0627\u0644\u062E\u0644\u064A\u0629.", correct: true, explanation: "Most cellular DNA is in the nucleus, organised into chromosomes." },
    { id: "sample-10", type: "mcq", topic: "anatomy", subject: "Anatomy", difficulty: "medium", text: "Which nerve controls the diaphragm?", textAr: "\u0623\u064A \u0639\u0635\u0628 \u064A\u062A\u062D\u0643\u0645 \u0641\u064A \u0627\u0644\u062D\u062C\u0627\u0628 \u0627\u0644\u062D\u0627\u062C\u0632\u061F", options: ["Vagus nerve", "Phrenic nerve", "Sciatic nerve", "Facial nerve"], correct: 1, explanation: "The phrenic nerve (C3\u2013C5) supplies the diaphragm." },
    { id: "sample-11", type: "mcq", topic: "pathology", subject: "Pathology", difficulty: "hard", text: "Which cells produce antibodies?", textAr: "\u0623\u064A \u062E\u0644\u0627\u064A\u0627 \u062A\u0646\u062A\u062C \u0627\u0644\u0623\u062C\u0633\u0627\u0645 \u0627\u0644\u0645\u0636\u0627\u062F\u0629\u061F", options: ["T cells", "Plasma cells", "Neutrophils", "Platelets"], correct: 1, explanation: "Plasma cells, derived from B lymphocytes, secrete antibodies." },
    { id: "sample-12", type: "mcq", topic: "physiology", subject: "Physiology", difficulty: "medium", text: "What percentage of blood volume is plasma?", textAr: "\u0645\u0627 \u0646\u0633\u0628\u0629 \u0627\u0644\u0628\u0644\u0627\u0632\u0645\u0627 \u0645\u0646 \u062D\u062C\u0645 \u0627\u0644\u062F\u0645\u061F", options: ["About 25%", "About 55%", "About 75%", "About 90%"], correct: 1, explanation: "Plasma makes up roughly 55% of total blood volume." }
  ];
  function stableStringify(v) {
    if (v == null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(stableStringify).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function(k) {
      return JSON.stringify(k) + ":" + stableStringify(v[k]);
    }).join(",") + "}";
  }
  function deepEqual(a, b) {
    return stableStringify(a) === stableStringify(b);
  }
  function mergeRecords(a, b) {
    a = a || {};
    b = b || {};
    var out = {};
    var fa = a._fv || {}, fb = b._fv || {};
    var fv = {};
    var keys = /* @__PURE__ */ Object.create(null);
    Object.keys(a).forEach(function(k) {
      keys[k] = true;
    });
    Object.keys(b).forEach(function(k) {
      keys[k] = true;
    });
    delete keys._fv;
    delete keys.__proto__;
    delete keys.constructor;
    delete keys.prototype;
    var stamp = function(v) {
      var n = typeof v === "number" || typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
      return isFinite(n) ? n : typeof v === "string" && isFinite(Date.parse(v)) ? Date.parse(v) : 0;
    };
    Object.keys(keys).forEach(function(k) {
      var inA = Object.prototype.hasOwnProperty.call(a, k), inB = Object.prototype.hasOwnProperty.call(b, k);
      if (inA && !inB) {
        out[k] = deepClone(a[k]);
        if (stamp(fa[k])) fv[k] = stamp(fa[k]);
        return;
      }
      if (inB && !inA) {
        out[k] = deepClone(b[k]);
        if (stamp(fb[k])) fv[k] = stamp(fb[k]);
        return;
      }
      if (deepEqual(a[k], b[k])) {
        out[k] = deepClone(a[k]);
        var m = Math.max(stamp(fa[k]), stamp(fb[k]));
        if (m) fv[k] = m;
        return;
      }
      var ta = fa[k] != null ? stamp(fa[k]) : stamp(a.updated);
      var tb = fb[k] != null ? stamp(fb[k]) : stamp(b.updated);
      var winner;
      if (ta !== tb) winner = ta > tb ? a : b;
      else winner = stableStringify(a[k]) >= stableStringify(b[k]) ? a : b;
      out[k] = deepClone(winner[k]);
      var w = Math.max(ta, tb);
      if (w) fv[k] = w;
    });
    out.updated = Math.max(stamp(a.updated), stamp(b.updated)) || stamp(out.updated) || void 0;
    if (out.updated === void 0) delete out.updated;
    if (Object.keys(fv).length) out._fv = fv;
    return out;
  }
  function stampFields(record, fields, now) {
    var out = deepClone(record || {});
    out._fv = Object.assign({}, out._fv || {});
    var t = now != null && now !== "" && isFinite(timeMs(now)) ? timeMs(now) : Date.now();
    (Array.isArray(fields) ? fields : fields == null ? [] : [fields]).forEach(function(f) {
      Object.defineProperty(out._fv, f, { value: t, enumerable: true, writable: true, configurable: true });
    });
    out.updated = Math.max(isFinite(timeMs(out.updated)) ? timeMs(out.updated) : 0, t);
    return out;
  }
  function orderQueue(ops) {
    var seen = {};
    var list = (Array.isArray(ops) ? ops : []).filter(function(o) {
      if (!o || o.id == null) return !!o;
      var k = typeof o.id + ":" + o.id;
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
    return list.map(function(o, i) {
      return { o, i };
    }).sort(function(x, y) {
      var seqOf = function(o) {
        return typeof o.seq === "number" && isFinite(o.seq) ? o.seq : Number.MAX_SAFE_INTEGER;
      };
      var sx = seqOf(x.o), sy = seqOf(y.o);
      if (sx !== sy) return sx - sy;
      var tx = isFinite(timeMs(x.o.enqueuedAt)) ? timeMs(x.o.enqueuedAt) : Number.MAX_SAFE_INTEGER;
      var ty = isFinite(timeMs(y.o.enqueuedAt)) ? timeMs(y.o.enqueuedAt) : Number.MAX_SAFE_INTEGER;
      if (tx !== ty) return tx - ty;
      return x.i - y.i;
    }).map(function(x) {
      return x.o;
    });
  }
  function werTokens(s) {
    return normText(s).split(/\s+/).filter(Boolean);
  }
  function wordErrorRate(refText, hypText) {
    var r = werTokens(refText), h = werTokens(hypText);
    var refWords = r.length;
    if (!refWords) return { wer: h.length ? 1 : 0, substitutions: 0, deletions: 0, insertions: h.length, refWords: 0, distance: h.length };
    var pre = 0;
    while (pre < r.length && pre < h.length && r[pre] === h[pre]) pre++;
    var suf = 0;
    while (suf < r.length - pre && suf < h.length - pre && r[r.length - 1 - suf] === h[h.length - 1 - suf]) suf++;
    r = r.slice(pre, r.length - suf);
    h = h.slice(pre, h.length - suf);
    var n = r.length, m = h.length;
    if (!n || !m) {
      var only = Math.max(n, m);
      return {
        wer: Math.round(1e4 * only / refWords) / 1e4,
        substitutions: 0,
        deletions: n,
        insertions: m,
        refWords,
        distance: only
      };
    }
    var band = Math.max(8, Math.abs(n - m));
    var d = null, dist = Infinity;
    while (true) {
      if (band > 1024) {
        var W = m + 1, fd = new Uint32Array((n + 1) * W);
        for (var fj = 0; fj <= m; fj++) fd[fj] = fj;
        for (var fi = 1; fi <= n; fi++) {
          fd[fi * W] = fi;
          for (var fj2 = 1; fj2 <= m; fj2++) {
            fd[fi * W + fj2] = Math.min(
              fd[(fi - 1) * W + fj2 - 1] + (r[fi - 1] === h[fj2 - 1] ? 0 : 1),
              fd[(fi - 1) * W + fj2] + 1,
              fd[fi * W + fj2 - 1] + 1
            );
          }
        }
        var fdist = fd[n * W + m], fsubs = 0, fdels = 0, fins = 0, fi2 = n, fj3 = m;
        while (fi2 > 0 || fj3 > 0) {
          if (fi2 > 0 && fj3 > 0 && fd[fi2 * W + fj3] === fd[(fi2 - 1) * W + fj3 - 1] + (r[fi2 - 1] === h[fj3 - 1] ? 0 : 1)) {
            if (r[fi2 - 1] !== h[fj3 - 1]) fsubs++;
            fi2--;
            fj3--;
          } else if (fi2 > 0 && fd[fi2 * W + fj3] === fd[(fi2 - 1) * W + fj3] + 1) {
            fdels++;
            fi2--;
          } else {
            fins++;
            fj3--;
          }
        }
        return { wer: Math.round(1e4 * fdist / refWords) / 1e4, substitutions: fsubs, deletions: fdels, insertions: fins, refWords, distance: fdist };
      }
      var w = 2 * band + 1, INF = 1e9;
      d = new Uint32Array((n + 1) * w).fill(INF);
      var at = function(i2, j2) {
        return i2 * w + (j2 - i2 + band);
      };
      for (var j0 = 0; j0 <= Math.min(m, band); j0++) d[at(0, j0)] = j0;
      for (var i0 = 1; i0 <= Math.min(n, band); i0++) d[at(i0, 0)] = i0;
      var aborted = false;
      for (var i = 1; i <= n && !aborted; i++) {
        var jLo = Math.max(1, i - band), jHi = Math.min(m, i + band);
        var rowMin = INF, base = i * w - i + band, prevBase = (i - 1) * w - (i - 1) + band;
        for (var j = jLo; j <= jHi; j++) {
          var cost = r[i - 1] === h[j - 1] ? 0 : 1;
          var diag = d[prevBase + j - 1] + cost;
          var del = j - i + 1 + band < w ? d[prevBase + j] + 1 : INF;
          var ins = j - 1 - i + band >= 0 ? d[base + j - 1] + 1 : INF;
          var val = Math.min(diag, del, ins);
          d[base + j] = val;
          if (val < rowMin) rowMin = val;
        }
        if (rowMin > band && band < Math.max(n, m)) aborted = true;
      }
      dist = aborted ? Infinity : d[at(n, m)];
      if (dist <= band || band >= Math.max(n, m)) break;
      band = Math.min(Math.max(n, m), band * 2);
    }
    var subs = 0, dels = 0, ins2 = 0, bi = n, bj = m;
    var cell = function(i2, j2) {
      if (i2 < 0 || j2 < 0 || Math.abs(j2 - i2) > band) return 1e9;
      return d[i2 * (2 * band + 1) + (j2 - i2 + band)];
    };
    while (bi > 0 || bj > 0) {
      if (bi > 0 && bj > 0 && cell(bi, bj) === cell(bi - 1, bj - 1) + (r[bi - 1] === h[bj - 1] ? 0 : 1)) {
        if (r[bi - 1] !== h[bj - 1]) subs++;
        bi--;
        bj--;
      } else if (bi > 0 && cell(bi, bj) === cell(bi - 1, bj) + 1) {
        dels++;
        bi--;
      } else {
        ins2++;
        bj--;
      }
    }
    return { wer: Math.round(1e4 * dist / refWords) / 1e4, substitutions: subs, deletions: dels, insertions: ins2, refWords, distance: dist };
  }
  function timingStats(refSegs, hypSegs) {
    var r = Array.isArray(refSegs) ? refSegs : [], h = Array.isArray(hypSegs) ? hypSegs : [];
    var n = Math.min(r.length, h.length);
    if (!n) return { pairs: 0, meanAbsMs: null, maxAbsMs: null, meanSignedMs: null };
    var sumAbs = 0, sumSigned = 0, maxAbs = 0, pairs = 0;
    for (var i = 0; i < n; i++) {
      var num = function(v) {
        return typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(foldDigits(v).trim()) : NaN;
      };
      var rs = r[i] ? num(r[i].start) : NaN;
      var hs = h[i] ? num(h[i].start) : NaN;
      if (!isFinite(rs) || !isFinite(hs)) continue;
      var e = (hs - rs) * 1e3;
      pairs++;
      sumSigned += e;
      sumAbs += Math.abs(e);
      maxAbs = Math.max(maxAbs, Math.abs(e));
    }
    if (!pairs) return { pairs: 0, meanAbsMs: null, maxAbsMs: null, meanSignedMs: null };
    return { pairs, meanAbsMs: Math.round(sumAbs / pairs), maxAbsMs: Math.round(maxAbs), meanSignedMs: Math.round(sumSigned / pairs) };
  }
  var SETTINGS_SPEC = {
    lang: { type: "enum", values: ["ar", "en"], def: "ar" },
    theme: { type: "enum", values: ["light", "dark"], def: "light" },
    textScale: { type: "enum", values: [0.9, 1, 1.15, 1.3], def: 1 },
    reduceMotion: { type: "bool", def: false },
    dataSaver: { type: "bool", def: false },
    userName: { type: "string", max: 80, def: "" },
    deviceType: { type: "enum", values: ["", "phone", "tablet"], def: "" },
    dailyStudyGoalMin: { type: "int", min: 10, max: 1440, def: 120 },
    weeklyStudyGoalMin: { type: "int", min: 30, max: 10080, def: 600 },
    dailyReviewGoal: { type: "int", min: 5, max: 2e3, def: 50 },
    newPerDay: { type: "int", min: 0, max: 500, def: 20 },
    weekStart: { type: "int", min: 0, max: 6, def: 6 },
    libraryView: { type: "enum", values: ["grid", "list"], def: "grid" },
    onboarded: { type: "bool", def: false }
  };
  function sanitizeSettings(input) {
    var out = {};
    var src = input && typeof input === "object" ? input : {};
    Object.keys(SETTINGS_SPEC).forEach(function(k) {
      var spec = SETTINGS_SPEC[k], v = src[k];
      if (spec.type === "enum") {
        var ev = typeof v === "string" && spec.values.some(function(x) {
          return typeof x === "number";
        }) ? Number(foldDigits(v).trim()) : v;
        out[k] = spec.values.indexOf(ev) >= 0 ? ev : spec.def;
      } else if (spec.type === "bool") out[k] = v === true;
      else if (spec.type === "int") {
        var raw = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(foldDigits(v).trim()) : NaN;
        var n = Math.round(raw);
        out[k] = isFinite(n) ? clamp(n, spec.min, spec.max) : spec.def;
      } else if (spec.type === "string") out[k] = String(v == null ? "" : v).slice(0, spec.max);
    });
    var pomo = src.pomo && typeof src.pomo === "object" ? src.pomo : {};
    var pomoNum = function(v, def, lo, hi) {
      var raw = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(foldDigits(v).trim()) : NaN;
      return isFinite(raw) ? clamp(Math.round(raw), lo, hi) : def;
    };
    out.pomo = {
      focus: pomoNum(pomo.focus, 25, 1, 180),
      short: pomoNum(pomo.short, 5, 1, 60),
      long: pomoNum(pomo.long, 15, 1, 120),
      every: pomoNum(pomo.every, 4, 1, 12),
      autoStart: pomo.autoStart === true,
      sound: pomo.sound !== false
    };
    var notif = src.notif && typeof src.notif === "object" ? src.notif : {};
    out.notif = {
      enabled: notif.enabled === true,
      // v5.172: leadMin:0 was impossible (|| 10) and reviewAt '25:99'
      // passed; Arabic-digit times were dropped. 0 is a real choice.
      leadMin: pomoNum(notif.leadMin, 10, 0, 1440),
      reviewAt: (function() {
        var m = /^(\d{1,2}):(\d{2})$/.exec(foldDigits(String(notif.reviewAt || "")).trim());
        return m && +m[1] < 24 && +m[2] < 60 ? String(+m[1]).padStart(2, "0") + ":" + m[2] : "";
      })()
    };
    return out;
  }
  var api = {
    VERSION: "1.1.0",
    escapeHtml,
    escapeAttr,
    safeJsonParse,
    redactSecrets,
    redactDeep,
    buildLiveWsUrl,
    redactWsUrl,
    fetchEphemeralToken,
    resolveLiveAuth,
    LIVE_WS_ENDPOINT,
    LIVE_WS_CONSTRAINED_ENDPOINT,
    AUTH_TOKENS_URL,
    validateExamQuestion,
    repairExamQuestion,
    validateExamQuestions,
    scoreExam,
    gradeOne,
    itemAnalysis,
    normText,
    fsrsSchedule,
    fsrsIntervalLabel,
    normRetention,
    isLeech,
    buryUntilTomorrow,
    isBuried,
    normalizeArabic,
    hybridSearch,
    searchSnippet,
    searchTokens,
    editDistance,
    fuzzyTokenScore,
    migrateCardToFsrs,
    retrievability,
    plannerConflicts,
    carryOverTasks,
    migrateKv,
    migrateApexStores,
    APEX_MIGRATIONS,
    APEX_DATA_VERSION,
    mergeRecords,
    stampFields,
    orderQueue,
    wordErrorRate,
    timingStats,
    sanitizeSettings,
    SETTINGS_SPEC,
    SAMPLE_QUESTIONS,
    DIFFS,
    QTYPES
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (global) global.ApexQuality = api;
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
