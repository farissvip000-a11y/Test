/* APEX Bridge v5.150 — «لوحة مساعد زولاي» + Zolai Orchestration Layer.
   Fariss is final authority. Zolai inside APEX is chief orchestrator/reviewer;
   Gemini is a subordinate worker. External Zolai/Muse is reached only via
   an explicit approved bridge and is never claimed as the producer of a
   Gemini draft. APEX local logic is the trusted deterministic executor.
   Read tools run locally over real APEX data. Writes happen ONLY as proposals
   that Fariss approves with «طبّق». Replies are data, never commands: all
   reply text is rendered with textContent. The local Gemini assistant is
   labeled «مساعد محلي» and never claims to be Zolai.
   Transport (Phase 1): WhatsApp deep link out, ⟦APEX⟧{json} paste import in.
   Media replies may carry media:[{kind,url,title,durationSec?}] — video /
   audio / image / file render and play INSIDE the panel and persist in the
   bridge IndexedDB («وسائطي» section). Media URLs: https on github.io /
   raw.githubusercontent.com, or same-origin relative paths (media/<file>).
   No tokens/keys in this file. Bridge failures never break the app. */
(function () {
  'use strict';

  /* ================= pure helpers (unit-testable) ================= */
  var DAY = 86400000;
  // v5.172: plain-object lookup maps resolved '__proto__'/'constructor'
  // to inherited members (media kind accepted with title '[object
  // Object]', plan block type '__proto__' accepted, want '__proto__').
  function own(map, key) { return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined; }
  function uid(p) {
    var r = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    return (p || 'id') + '_' + r;
  }
  function stripHtml(s) {
    // v5.166: script/style bodies leaked as visible text («evil()») and
    // entities stayed encoded («&amp;») in Zolai/Gemini plain-text views.
    return String(s == null ? '' : s)
      // v5.167: an UNCLOSED <script> leaked its body («evil()») as text,
      // and hex entities (&#x627;) stayed encoded.
      .replace(/<(script|style)[\s\S]*?(?:<\/\1\s*>|$)/gi, ' ')
      // v5.176: <br>/<p>/<li> collapsed to spaces, merging explanation
      // lines into one run-on sentence in plain-text views.
      .replace(/<br\s*\/?>|<\/(?:p|div|li|h[1-6]|tr)>/gi, '\n')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&(?:nbsp|ensp|emsp|thinsp|verythinspace|nonbreakingspace);/gi, ' ').replace(/&(?:zwnj|zwj|lrm|rlm|invisiblecomma|it|ic);/gi, '').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>') // v5.181 &ensp;/&zwnj; stayed encoded
      // v5.177: &deg;/&plusmn;/&micro;/&alpha;/&mdash; stayed encoded.
      .replace(/&Prime;/g, '″') // v5.180 &Prime; decoded ′/&euro; encoded
      .replace(/&(Tab|NewLine|Colon|NotEqual|LessEqual|GreaterEqual|ThickSpace|ZeroWidthSpace|NoBreak|ApplyFunction|InvisibleTimes);/g, function (m, n) { return { Tab: '\t', NewLine: '\n', Colon: '∷', NotEqual: '≠', LessEqual: '≤', GreaterEqual: '≥', ThickSpace: ' ', ZeroWidthSpace: '', NoBreak: '', ApplyFunction: '', InvisibleTimes: '' }[n]; }) // v5.187 &Tab;/&NotEqual; stayed encoded
      .replace(/&(Mu|lArr|uArr|rArr|dArr|hArr);/g, function (m, n) { return { Mu: 'Μ', lArr: '⇐', uArr: '⇑', rArr: '⇒', dArr: '⇓', hArr: '⇔' }[n] || m; }) // v5.186 &Mu;/&lArr; lost case (µ/←)
      .replace(/&(Delta|Omega|Sigma|Theta|Lambda|Pi|Alpha|Beta|Gamma|Phi|Psi|Xi|Upsilon|Omicron|Tau|Rho|Nu|Kappa|Iota|Eta|Zeta|Epsilon|Chi|OElig|Scaron|Yuml);/g, // v5.185 &Tau;/&OElig; lost case // v5.178 &Delta; decoded δ (case lost by /gi)
        function (m, n) { return { Delta: 'Δ', Omega: 'Ω', Sigma: 'Σ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Alpha: 'Α', Beta: 'Β', Gamma: 'Γ', Phi: 'Φ', Psi: 'Ψ', Xi: 'Ξ', Upsilon: 'Υ', Omicron: 'Ο', Tau: 'Τ', Rho: 'Ρ', Nu: 'Ν', Kappa: 'Κ', Iota: 'Ι', Eta: 'Η', Zeta: 'Ζ', Epsilon: 'Ε', Chi: 'Χ', OElig: 'Œ', Scaron: 'Š', Yuml: 'Ÿ' }[n] || m; }) // v5.181 &Phi;/&Psi; stayed encoded
      .replace(/&(Agrave|Aacute|Acirc|Atilde|Auml|Aring|AElig|Ccedil|Egrave|Eacute|Ecirc|Euml|Igrave|Iacute|Icirc|Iuml|Ntilde|Ograve|Oacute|Ocirc|Otilde|Ouml|Oslash|Ugrave|Uacute|Ucirc|Uuml|Yacute|THORN|ETH);/g, function (m, n) { return { Agrave: 'À', Aacute: 'Á', Acirc: 'Â', Atilde: 'Ã', Auml: 'Ä', Aring: 'Å', AElig: 'Æ', Ccedil: 'Ç', Egrave: 'È', Eacute: 'É', Ecirc: 'Ê', Euml: 'Ë', Igrave: 'Ì', Iacute: 'Í', Icirc: 'Î', Iuml: 'Ï', Ntilde: 'Ñ', Ograve: 'Ò', Oacute: 'Ó', Ocirc: 'Ô', Otilde: 'Õ', Ouml: 'Ö', Oslash: 'Ø', Ugrave: 'Ù', Uacute: 'Ú', Ucirc: 'Û', Uuml: 'Ü', Yacute: 'Ý', THORN: 'Þ', ETH: 'Ð' }[n] || m; }) // v5.183 &Aacute;/&THORN; stayed encoded, &Agrave; lost case
      .replace(/&(mu|eacute|egrave|agrave|acirc|ecirc|icirc|ocirc|ucirc|auml|ouml|uuml|ccedil|ntilde|szlig|oslash|aring|aelig|oelig|deg|plusmn|micro|alpha|beta|gamma|delta|theta|lambda|pi|sigma|omega|copy|hellip|mdash|ndash|times|divide|le|ge|ne|approx|infin|middot|bull|rsquo|lsquo|ldquo|rdquo|rarr|larr|uarr|darr|sup2|sup3|frac12|frac14|frac34|reg|trade|sect|para|dagger|permil|prime|euro|pound|yen|cent|sum|radic|prop|part|int|asymp|equiv|isin|notin|and|or|not|cap|cup|sub|sup|empty|nabla|exist|forall|laquo|raquo|lsaquo|rsaquo|sbquo|bdquo|oplus|otimes|perp|sdot|lceil|rceil|lfloor|rfloor|loz|spades|clubs|hearts|diams|minus|cong|sube|supe|nsub|ang|there4|sim|harr|crarr|phi|psi|xi|tau|rho|nu|kappa|iota|eta|zeta|epsilon|chi|upsilon|omicron|alefsym|image|real|weierp|curren|brvbar|uml|ordf|ordm|iexcl|iquest|lowast|ni|prod|lang|rang|scaron|yuml|fnof|circ|tilde|sigmaf|thetasym|piv|oline|frasl|aacute|atilde|euml|igrave|ograve|ugrave|yacute|thorn|upsih|eth|iacute|iuml|oacute|otilde|uacute|macr|acute|cedil|sup1|sol|bsol|colon|semi|comma|period|quest|excl|num|dollar|percnt|ast|plus|equals|commat|lsqb|rsqb|lcub|rcub|verbar|hat|lowbar|grave|check|cross|star|starf|female|male|sung|flat|natural|sharp|cir|squ|squf|lozf|ang90|par|because|ratio|mnplus|setminus|smallsetminus|nless|ngtr|nle|nge|ll|gg|prec|succ|supset|subset|fjlig|notless|notgreater|notsubset|notsuperset|nsubseteq|nsupseteq|subseteq|supseteq|subsetneq|supsetneq|nsubset|nsupset|preceq|succeq|nprec|nsucc|leq|geq|lne|gne|lll|ggg|lesssim|gtrsim|lessdot|gtrdot|square|bigstar|natur|lpar|rpar|vert|checkmark|ballotx|phone|copysr|strns|hybull|half|frac13|frac23|frac15|frac25|frac35|frac45|frac16|frac56|frac18|frac38|frac58|frac78|sub0|sub1|sub2|sub3|sub4|sub5|sub6|sub7|sub8|sub9|sup0|sup4|sup5|sup6|sup7|sup8|sup9);/gi, // v5.188 &nsubseteq;/&frac13;/&sub1; stayed encoded // v5.184 upsih/eth/iacute/macr stayed encoded // v5.183 &sigmaf;/&oline;/&aacute; stayed encoded // v5.182 &Omicron;/&alefsym;/&curren; stayed encoded // v5.181 &laquo;/&phi;/&harr; stayed encoded
        function (m, n) { return { mu: 'μ', eacute: 'é', egrave: 'è', agrave: 'à', acirc: 'â', ecirc: 'ê', icirc: 'î', ocirc: 'ô', ucirc: 'û', auml: 'ä', ouml: 'ö', uuml: 'ü', ccedil: 'ç', ntilde: 'ñ', szlig: 'ß', oslash: 'ø', aring: 'å', aelig: 'æ', oelig: 'œ', deg: '°', plusmn: '±', micro: 'µ', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', theta: 'θ', lambda: 'λ', pi: 'π', sigma: 'σ', omega: 'ω', copy: '©', hellip: '…', mdash: '—', ndash: '–', times: '×', divide: '÷', le: '≤', ge: '≥', ne: '≠', approx: '≈', infin: '∞', middot: '·', bull: '•', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', rarr: '→', larr: '←', uarr: '↑', darr: '↓', sup2: '²', sup3: '³', frac12: '½', frac14: '¼', frac34: '¾', reg: '®', trade: '™', sect: '§', para: '¶', dagger: '†', permil: '‰', prime: '′', euro: '€', pound: '£', yen: '¥', cent: '¢', sum: '∑', radic: '√', prop: '∝', part: '∂', int: '∫', asymp: '≈', equiv: '≡', isin: '∈', notin: '∉', and: '∧', or: '∨', not: '¬', cap: '∩', cup: '∪', sub: '⊂', sup: '⊃', empty: '∅', nabla: '∇', exist: '∃', forall: '∀', laquo: '«', raquo: '»', lsaquo: '‹', rsaquo: '›', sbquo: '‚', bdquo: '„', oplus: '⊕', otimes: '⊗', perp: '⊥', sdot: '⋅', lceil: '⌈', rceil: '⌉', lfloor: '⌊', rfloor: '⌋', loz: '◊', spades: '♠', clubs: '♣', hearts: '♥', diams: '♦', minus: '−', cong: '≅', sube: '⊆', supe: '⊇', nsub: '⊄', ang: '∠', there4: '∴', sim: '∼', harr: '↔', crarr: '↵', phi: 'φ', psi: 'ψ', xi: 'ξ', tau: 'τ', rho: 'ρ', nu: 'ν', kappa: 'κ', iota: 'ι', eta: 'η', zeta: 'ζ', epsilon: 'ε', chi: 'χ', upsilon: 'υ', omicron: 'ο', alefsym: 'ℵ', image: 'ℑ', real: 'ℜ', weierp: '℘', curren: '¤', brvbar: '¦', uml: '¨', ordf: 'ª', ordm: 'º', iexcl: '¡', iquest: '¿', lowast: '∗', ni: '∋', prod: '∏', lang: '⟨', rang: '⟩', scaron: 'š', yuml: 'ÿ', fnof: 'ƒ', circ: 'ˆ', tilde: '˜', sigmaf: 'ς', thetasym: 'ϑ', piv: 'ϖ', oline: '‾', frasl: '⁄', aacute: 'á', atilde: 'ã', euml: 'ë', igrave: 'ì', ograve: 'ò', ugrave: 'ù', yacute: 'ý', thorn: 'þ', upsih: 'ϒ', eth: 'ð', iacute: 'í', iuml: 'ï', oacute: 'ó', otilde: 'õ', uacute: 'ú', macr: '¯', acute: '´', cedil: '¸', sup1: '¹', sol: '/', bsol: '\\', colon: ':', semi: ';', comma: ',', period: '.', quest: '?', excl: '!', num: '#', dollar: '$', percnt: '%', ast: '*', plus: '+', equals: '=', commat: '@', lsqb: '[', rsqb: ']', lcub: '{', rcub: '}', verbar: '|', hat: '^', lowbar: '_', grave: '`', check: '✓', cross: '✗', star: '☆', starf: '★', female: '♀', male: '♂', sung: '♪', flat: '♭', natural: '♮', sharp: '♯', cir: '○', squ: '□', squf: '▪', lozf: '⧫', ang90: '∟', par: '∥', because: '∵', ratio: '∶', mnplus: '∓', setminus: '∖', smallsetminus: '∖', nless: '≮', ngtr: '≯', nle: '≰', nge: '≱', ll: '≪', gg: '≫', prec: '≺', succ: '≻', supset: '⊃', subset: '⊂', fjlig: 'fj', notless: '≮', notgreater: '≯', notsubset: '⊄', notsuperset: '⊅', nsubseteq: '⊈', nsupseteq: '⊉', subseteq: '⊆', supseteq: '⊇', subsetneq: '⊊', supsetneq: '⊋', nsubset: '⊄', nsupset: '⊅', preceq: '⪯', succeq: '⪰', nprec: '⊀', nsucc: '⊁', leq: '≤', geq: '≥', lne: '≨', gne: '≩', lll: '⋘', ggg: '⋙', lesssim: '≲', gtrsim: '≳', lessdot: '⋖', gtrdot: '⋗', square: '□', bigstar: '★', natur: '♮', lpar: '(', rpar: ')', vert: '|', checkmark: '✓', ballotx: '✗', phone: '☎', copysr: '℗', strns: '¯', hybull: '⁃', half: '½', frac13: '⅓', frac23: '⅔', frac15: '⅕', frac25: '⅖', frac35: '⅗', frac45: '⅘', frac16: '⅙', frac56: '⅚', frac18: '⅛', frac38: '⅜', frac58: '⅝', frac78: '⅞', sub0: '₀', sub1: '₁', sub2: '₂', sub3: '₃', sub4: '₄', sub5: '₅', sub6: '₆', sub7: '₇', sub8: '₈', sub9: '₉', sup0: '⁰', sup4: '⁴', sup5: '⁵', sup6: '⁶', sup7: '⁷', sup8: '⁸', sup9: '⁹' }[n.toLowerCase()] || m; })
      .replace(/&(shy|sun|cloud|umbrella|snowman|comet|thunderstorm|aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces|spadesuit|heartsuit|diamondsuit|clubsuit|malt|maltese|telrec|pencil|scissors|airplane|envelope|eighthnote|musicalnote|musicalnotes|warning|radioactive|biohazard|peace|yinyang|wheelchair|anchor|swords|scales|alembic|gear|atom|fleur|caduceus|sstarf|heart|mail|lock|key|search|home|user|calendar|clock|hourglass|fire|zap|bulb|book|exists|therefore);/g, function (m, n) { return { shy: '', sun: '☀', cloud: '☁', umbrella: '☂', snowman: '☃', comet: '☄', thunderstorm: '⛈', aries: '♈', taurus: '♉', gemini: '♊', cancer: '♋', leo: '♌', virgo: '♍', libra: '♎', scorpio: '♏', sagittarius: '♐', capricorn: '♑', aquarius: '♒', pisces: '♓', spadesuit: '♠', heartsuit: '♥', diamondsuit: '♦', clubsuit: '♣', malt: '✠', maltese: '✠', telrec: '⌕', pencil: '✎', scissors: '✂', airplane: '✈', envelope: '✉', eighthnote: '♪', musicalnote: '♩', musicalnotes: '♫', warning: '⚠', radioactive: '☢', biohazard: '☣', peace: '☮', yinyang: '☯', wheelchair: '♿', anchor: '⚓', swords: '⚔', scales: '⚖', alembic: '⚗', gear: '⚙', atom: '⚛', fleur: '⚜', caduceus: '☤', sstarf: '⋆', heart: '♥', mail: '✉', lock: '🔒', key: '🔑', search: '🔍', home: '⌂', user: '👤', calendar: '📅', clock: '🕐', hourglass: '⌛', fire: '🔥', zap: '⚡', bulb: '💡', book: '📖', exists: '∃', therefore: '∴' }[n]; }) // v5.190 &heart;/&lock;/&exists; stayed encoded
      .replace(/&quot;/gi, '"').replace(/&#0?39;|&apos;/gi, "'")
      .replace(/&#x([0-9a-fA-F]+);/g, function (m, d) { var c = parseInt(d, 16); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : m; })
      .replace(/&#(\d+);/g, function (m, d) { var c = Number(d); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : m; })
      .replace(/&amp;/gi, '&')
      .replace(/[^\S\n]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function clip(s, n) {
    s = String(s == null ? '' : s);
    // v5.167: a negative/NaN cap returned the FULL text — a truncation
    // guard that silently disables itself. Invalid cap clips to ''.
    if (n === Infinity) return s;
    n = Math.floor(Number(n));
    if (!(n >= 0)) return '';
    if (s.length <= n) return s;
    // v5.175: UTF-16 slicing also split graphemes — family emoji became a
    // lone person, flags half a flag, combining marks orphaned. Clip by
    // grapheme cluster when the platform segmenter exists.
    if (/[\uD800-\uDFFF\u0300-\u036F\u200D\uFE0F]/.test(s) && typeof Intl !== 'undefined' && Intl.Segmenter) {
      var seg = clip._seg || (clip._seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }));
      var out2 = '';
      for (var part of seg.segment(s)) { if (out2.length + part.segment.length > n) break; out2 += part.segment; }
      return out2;
    }
    var out = s.slice(0, n);
    if (/[\uD800-\uDBFF]$/.test(out)) out = out.slice(0, -1);
    return out;
  }
  function ymdOf(ts) {
    // v5.169: ymdOf(null) was '1970-01-01' (new Date(null) is epoch) — a
    // fabricated date for a missing timestamp.
    if (ts == null || ts === '' || typeof ts === 'boolean') return '';
    var dm = typeof ts === 'string' && /^(\d{4})[-/](\d{2})[-/](\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?.*)?$/.exec(ts.trim()); // v5.184 '…T25:00' fabricated date
    if (dm) { if (dm[4] != null && (+dm[4] > 23 || +dm[5] > 59 || (dm[6] != null && +dm[6] > 59))) return ''; var chk = new Date(Date.UTC(+dm[1], +dm[2] - 1, +dm[3])); return chk.getUTCFullYear() === +dm[1] && chk.getUTCMonth() === +dm[2] - 1 && chk.getUTCDate() === +dm[3] ? dm[1] + '-' + dm[2] + '-' + dm[3] : ''; }
    var d = new Date(ts);
    if (!isFinite(d.getTime())) return ''; // v5.165: was 'NaN-NaN-NaN'
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function byteLen(s) { return new TextEncoder().encode(s).length; }

  /* Extract the first balanced JSON object after ⟦APEX⟧ (or a bare object). */
  function extractEnvelope(text) {
    var s = String(text || '');
    var i = s.indexOf('⟦APEX⟧');
    var start = i >= 0 ? s.indexOf('{', i) : s.indexOf('{');
    if (start < 0) return null;
    var depth = 0, inStr = false, esc = false;
    for (var j = start; j < s.length; j++) {
      var c = s[j];
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if (c === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) {
        try { return JSON.parse(stripTrailingCommas(s.slice(start, j + 1))); } catch (e) { return null; } // v5.166 trailing commas
      } }
    }
    return null;
  }

  function validateEnvelope(env) {
    if (!env || typeof env !== 'object') return 'الرد ليس JSON صالحًا';
    if (env.v !== 1) return 'إصدار مغلف غير مدعوم';
    if (env.from !== 'zolai' && env.from !== 'local') return 'مصدر رد غير معروف';
    if (env.proposals != null && !Array.isArray(env.proposals)) return 'المقترحات ليست قائمة';
    if (env.media != null && !Array.isArray(env.media)) return 'الوسائط ليست قائمة';
    if (env.by != null && env.by !== 'zolai' && env.by !== 'gemini-via-zolai' && env.by !== 'gemini-local') return 'مصدر تنفيذ غير معروف';
    if (env.gemini_task != null) {
      var tv = validateGeminiTask(env.gemini_task);
      if (!tv.ok) return 'مهمة جيمني غير صالحة: ' + tv.reason;
    }
    if (env.read_request != null) {
      var rv = validateReadRequest(env.read_request);
      if (!rv.ok) return 'طلب قراءة غير صالح: ' + rv.reason;
    }
    var hasMedia = (Array.isArray(env.media) && env.media.length > 0) || env.gemini_task != null || env.read_request != null;
    if (typeof env.text !== 'string' && !hasMedia) return 'نص الرد مفقود';
    if (typeof env.text === 'string' && env.text.length > 60000) return 'نص الرد أكبر من الحد الآمن';
    return null;
  }

  /* ---- media replies: strict URL allowlist, pure + testable ---- */
  var MEDIA_KINDS = { video: 'فيديو', audio: 'صوت', image: 'صورة', file: 'ملف' };
  var MEDIA_MAX = 10;
  function validateMediaUrl(raw, baseHref) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return { ok: false, reason: 'رابط وسائط فارغ' };
    if (/[\s<>"'\\]/.test(s) || /[\u0000-\u001f\u007f]/.test(s)) return { ok: false, reason: 'رابط يحتوي أحرفًا غير صالحة' };
    if (s.slice(0, 2) === '//') return { ok: false, reason: 'رابط بلا بروتوكول مرفوض' };
    if (/(^|\/)\.\.(\/|$)/.test(s)) return { ok: false, reason: 'مسار وسائط يحتوي .. مرفوض' }; // v5.142
    if (s.charAt(0) === '#') return { ok: false, reason: 'رابط وسائط بلا ملف' }; // v5.142
    var base;
    try { base = new URL(baseHref || 'https://farissvip000-a11y.github.io/Test/'); }
    catch (e) { base = new URL('https://farissvip000-a11y.github.io/Test/'); }
    var hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s);
    var u;
    try { u = new URL(s, base); } catch (e2) { return { ok: false, reason: 'رابط غير صالح' }; }
    if (u.username || u.password) return { ok: false, reason: 'رابط يحتوي بيانات دخول' };
    if (!hasScheme) {
      if (u.origin !== base.origin) return { ok: false, reason: 'مسار نسبي يخرج عن نفس النطاق' };
      return { ok: true, url: s }; // keep relative: portable, resolved by the browser at render
    }
    if (u.origin === base.origin) return { ok: true, url: u.href }; // same-origin absolute (incl. stored normalized URLs)
    if (u.protocol !== 'https:') return { ok: false, reason: 'يجب أن يكون رابط الوسائط https' };
    var host = u.hostname.toLowerCase();
    var allowed = host === 'raw.githubusercontent.com' || host.slice(-10) === '.github.io' || host === base.hostname.toLowerCase();
    if (!allowed) return { ok: false, reason: 'نطاق غير مسموح للوسائط: ' + host };
    return { ok: true, url: u.href };
  }
  function validateMediaList(list, baseHref) {
    var items = [], rejected = [];
    if (list == null) return { items: items, rejected: rejected };
    if (!Array.isArray(list)) return { items: items, rejected: ['الوسائط ليست قائمة'] };
    list.forEach(function (m, i) {
      if (items.length >= MEDIA_MAX) { rejected.push('وسائط ' + (i + 1) + ': تجاوز حد ' + MEDIA_MAX + ' وسائط في الرد'); return; }
      var kind = m && m.kind;
      if (!own(MEDIA_KINDS, kind)) { rejected.push('وسائط ' + (i + 1) + ': نوع غير معروف'); return; }
      var v = validateMediaUrl(m.url, baseHref);
      if (!v.ok) { rejected.push('وسائط ' + (i + 1) + ': ' + v.reason); return; }
      var item = { kind: kind, url: v.url, title: clip(String(m.title || MEDIA_KINDS[kind]), 120) };
      var d = Number(m.durationSec);
      if (Number.isFinite(d) && d >= 0) item.durationSec = Math.min(86400, Math.round(d));
      items.push(item);
    });
    return { items: items, rejected: rejected };
  }
  /* ---- gemini_task: Zolai delegates to on-device Gemini ----
     Fariss Gemini keys live ONLY in APEX local storage on his phone.
     Execution reuses the app ai-generate module (callGemini -> gemFetch
     key pool). Keys are read at call time, passed only to Google, and
     never logged, rendered, or stored by the bridge. */
  var TASK_WANTS = { explanation: 'شرح', questions: 'أسئلة', cards: 'بطاقات', exam: 'امتحان', audio_script: 'نص صوتي', transcribe: 'تفريغ صوتي', translate: 'ترجمة', summarize: 'تلخيص ملف' };
  function validateGeminiTask(t) {
    if (!t || typeof t !== 'object') return { ok: false, reason: 'المهمة ليست كائنًا' };
    var prompt = clip(String(t.prompt || ''), 8000);
    var want = own(TASK_WANTS, t.want) ? t.want : 'explanation';
    if (!prompt.trim() && want !== 'transcribe' && want !== 'summarize') return { ok: false, reason: 'المهمة بلا نص طلب' };
    if (want === 'transcribe' && !String(t.recordingId || '').trim()) return { ok: false, reason: 'مهمة التفريغ بلا recordingId' };
    if (want === 'summarize' && !String(t.fileId || '').trim()) return { ok: false, reason: 'مهمة التلخيص بلا fileId' };
    var dir = (t.dir === 'ar-en' || t.dir === 'en-ar') ? t.dir : 'auto';
    return { ok: true, data: { title: clip(stripHtml(t.title || 'مهمة جيمني'), 120) || 'مهمة جيمني',
      prompt: prompt, want: want, system: clip(String(t.system || ''), 2000),
      recordingId: clip(String(t.recordingId || ''), 80), fileId: clip(String(t.fileId || ''), 80), dir: dir } };
  }
  /* Zolai read requests: panel asks Fariss to approve each read. */
  var READ_TOOL_RE = /^(get_files|get_recordings|get_file_text:.{1,80}|get_transcript:.{1,80})$/;
  function validateReadRequest(rr) {
    if (!rr || typeof rr !== 'object' || !Array.isArray(rr.tools) || !rr.tools.length) return { ok: false, reason: 'طلب القراءة بلا أدوات' };
    var tools = [];
    for (var i = 0; i < rr.tools.length && tools.length < 5; i++) {
      var t = String(rr.tools[i] || '').trim();
      if (!READ_TOOL_RE.test(t)) return { ok: false, reason: 'أداة قراءة غير معروفة: ' + t };
      if (tools.indexOf(t) < 0) tools.push(t);
    }
    return { ok: true, data: { tools: tools } };
  }
  // v5.168: shapeCtx/shapeReadResult only shrank KNOWN fields — a huge
  // unknown field (notes: 100k) or a plain string `text` blew straight past
  // the 24KB/60KB caps, and a circular ctx threw. Generic fallback: clone
  // cycle-safely, then repeatedly clip the longest string in the tree (or
  // pop the longest array) until under cap. Known-field shaping still runs
  // first so normal payloads keep their structure.
  // v5.173: shapeCtx/shapeReadResult/buildEnvelope carried secret-named
  // fields (apiKey/token/mailboxToken…) and secret-shaped strings straight
  // into the envelope that leaves the device (WhatsApp/GitHub/Gemini).
  // Strip them at clone time; lookalikes (tokenCount/secretary) survive.
  var SECRET_FIELD = /^(authorization|auth|credentials?)$|(?:api[_-]?key|gemini[_-]?key|private[_-]?key|token|secret|password|passwd)$/i;
  var SECRET_SHAPE = /github_pat_[A-Za-z0-9_]{10,}|ghp_[A-Za-z0-9]{10,}|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9_-]{20,}|Bearer\s+[A-Za-z0-9_.-]{10,}/g;
  function cloneCycleSafe(data) {
    var seen = [];
    try {
      return JSON.parse(JSON.stringify(data || {}, function (k, v) {
        if (k && SECRET_FIELD.test(k)) return undefined;
        if (typeof v === 'string') return v.replace(SECRET_SHAPE, '[REDACTED]');
        if (v && typeof v === 'object') { if (seen.indexOf(v) >= 0) return '[circular]'; seen.push(v); }
        return v;
      }));
    } catch (e) { return {}; }
  }
  function shrinkToCap(out, cap) {
    // v5.173: the one-longest-item-at-a-time shrink exhausted its 200
    // guard on many-medium-fields payloads and returned 173KB against a
    // 24KB cap (and took ~2.6s re-stringifying a 2MB read result).
    // Scale every long string/array proportionally per pass instead:
    // a few passes converge and the cap actually holds.
    function bytes() { return byteLen(JSON.stringify(out)); }
    if (typeof out === 'string') return out.length > cap ? out.slice(0, cap) : out;
    if (!out || typeof out !== 'object') return out;
    for (var pass = 0; pass < 12; pass++) {
      var b = bytes();
      if (b <= cap) return out;
      var ratio = (cap / b) * 0.97;
      var floorLen = pass < 2 ? 64 : pass < 4 ? 16 : 0;
      (function walk(node, depth) {
        if (depth > 12 || node == null || typeof node !== 'object') return;
        if (Array.isArray(node)) {
          if (node.length > 1) node.splice(Math.max(1, Math.floor(node.length * ratio)));
          node.forEach(function (v) { walk(v, depth + 1); });
          return;
        }
        Object.keys(node).forEach(function (k) {
          var v = node[k];
          if (typeof v === 'string' && v.length > 32) {
            node[k] = v.slice(0, Math.max(floorLen, Math.floor(v.length * ratio)));
          } else walk(v, depth + 1);
        });
      })(out, 0);
    }
    // Last resort: drop the largest top-level fields until the cap holds
    // (a cap that does not hold is worse than a missing attachment).
    while (bytes() > cap) {
      var keys = Object.keys(out);
      if (!keys.length) break;
      var biggest = keys.sort(function (a, c) {
        return JSON.stringify(out[c] || '').length - JSON.stringify(out[a] || '').length;
      })[0];
      delete out[biggest];
    }
    return out;
  }
  /* Cap a read-result payload at 60KB by trimming long texts. */
  function shapeReadResult(data) {
    var out = cloneCycleSafe(data);
    var cap = 60000;
    function bytes() { return byteLen(JSON.stringify(out)); }
    // v5.173: pop-one-remeasure loops re-stringified megabytes per item
    // (~2.6-3.9s on a 2000-file read result). Trim proportionally in one
    // estimate; shrinkToCap below guarantees the final cap.
    var b0 = bytes();
    if (b0 > cap) {
      var ratio = (cap / b0) * 0.97;
      ['transcript', 'fileText', 'text'].forEach(function (k) {
        if (out[k] && typeof out[k] === 'object' && typeof out[k].text === 'string' && out[k].text.length > 500) {
          out[k].text = out[k].text.slice(0, Math.max(500, Math.floor(out[k].text.length * ratio)));
        }
      });
      [['files', 5], ['recordings', 5]].forEach(function (pair) {
        var list = out[pair[0]];
        if (Array.isArray(list) && list.length > pair[1]) {
          list.splice(Math.max(pair[1], Math.floor(list.length * ratio)));
        }
      });
    }
    return shrinkToCap(out, cap); // v5.168 generic cap for unknown fields
  }
  /* Cap the attached ctx (sharing section) at 24KB. */
  /* ---- data-saver pipeline: local-first processing ----
     Extract on-device, upload only small chunks. Text chunks ≤30KB;
     audio downsampled to 16kHz mono WAV segments (~5 min ≈ 9.6MB).
     A 100MB lecture video becomes ~0.2MB of text or ~9.6MB per 5 audio
     minutes — never the raw file. Jobs persist in IndexedDB and resume
     without re-sending finished chunks. */
  function chunkText(text, maxBytes) {
    maxBytes = Math.max(64, Math.floor(Number(maxBytes)) || 30000);
    var s = String(text || '');
    if (!s) return [];
    var chunks = [], cur = '', curBytes = 0;
    var parts = s.split(/(?<=[.!؟\n])\s+/);
    parts.forEach(function (p) {
      var pBytes = byteLen(p);
      // v5.165: byte length tracked incrementally (was re-encoding the
      // whole current chunk per sentence: O(n^2) on lecture transcripts).
      if (cur && curBytes + pBytes + 1 > maxBytes) { chunks.push(cur); cur = ''; curBytes = 0; }
      while (pBytes > maxBytes) {
        // v5.167 perf: walk code points once accumulating UTF-8 bytes.
        // The old cut search re-encoded O(chunk) slices per step —
        // ~1s for a 115k-char Arabic lecture sentence. Same byte budget,
        // never splits a surrogate pair (pairs count 4 bytes together).
        var cut = 0, used = 0;
        while (cut < p.length) {
          var cp = p.codePointAt(cut);
          var w = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
          if (used + w > maxBytes) break;
          used += w; cut += cp > 0xFFFF ? 2 : 1;
        }
        if (cut < 1) cut = 1; // maxBytes >= 64, so this is unreachable armour
        chunks.push(p.slice(0, cut)); p = p.slice(cut); pBytes -= used;
      }
      cur = cur ? cur + ' ' + p : p;
      curBytes = curBytes ? curBytes + 1 + pBytes : pBytes;
    });
    if (cur) chunks.push(cur);
    return chunks;
  }
  function fmtMB(bytes) {
    // v5.170: Infinity rendered 'InfinityMB' and a negative size '-4.8MB'
    // in upload estimates.
    var n = Number(bytes);
    var bytes = isFinite(n) && n > 0 ? n : 0;
    // v5.175: a 50KB text upload showed '0MB' — indistinguishable from
    // empty in the estimate Fariss approves. Small sizes show KB/B.
    if (bytes < 1024) return Math.round(bytes) + 'B'; // v5.181 0 showed 0MB
    if (bytes > 0 && bytes < 100 * 1024) { var kb = bytes / 1024; return (kb >= 10 ? Math.round(kb) : Math.round(kb * 10) / 10) + 'KB'; } // v5.179 1500B showed 1KB
    if (bytes >= 1024 * 1024 * 1024 * 1024) { var tb = bytes / (1024 * 1024 * 1024 * 1024); return (tb >= 10 ? Math.round(tb) : Math.round(tb * 10) / 10) + 'TB'; } // v5.180 1TB showed 1024GB
    if (bytes >= 1024 * 1024 * 1024) { var gb = bytes / (1024 * 1024 * 1024); // v5.176: 1GB showed '1024MB'
      return (gb >= 10 ? Math.round(gb) : Math.round(gb * 10) / 10) + 'GB'; }
    var mb = bytes / (1024 * 1024);
    return (mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10) + 'MB';
  }
  function estimateUpload(kind, originalBytes, textBytes, durationSec) {
    // v5.170: negative/Infinity sizes or durations produced negative or
    // Infinity upload estimates shown to Fariss before sending.
    var pos = function (v) { var n = Number(v); return isFinite(n) && n > 0 ? n : 0; };
    originalBytes = pos(originalBytes); textBytes = pos(textBytes); durationSec = pos(durationSec);
    if (kind === 'text') return Math.min(originalBytes || textBytes, textBytes || 0);
    if (kind === 'audio') {
      var wav = Math.round(durationSec * 32000); // 16kHz mono 16-bit = 32KB/s
      return originalBytes ? Math.min(originalBytes, wav || originalBytes) : wav;
    }
    return originalBytes;
  }
  function encodeWav16k(samples) {
    if (!samples || typeof samples.length !== 'number') samples = []; // v5.171: null threw
    var n = samples.length;
    var buf = new ArrayBuffer(44 + n * 2);
    var v = new DataView(buf);
    function wstr(off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); }
    wstr(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); wstr(8, 'WAVE'); wstr(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    wstr(36, 'data'); v.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) {
      var s = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([buf], { type: 'audio/wav' });
  }
  function shapeCtx(ctx) {
    var out = cloneCycleSafe(ctx); // v5.168: circular ctx threw
    var cap = 24000;
    function bytes() { return byteLen(JSON.stringify(out)); }
    if (out.transcript && out.transcript.text) out.transcript.text = clip(out.transcript.text, 4000);
    if (out.fileText && out.fileText.excerpt) out.fileText.excerpt = clip(out.fileText.excerpt, 2000);
    if (Array.isArray(out.files)) out.files = out.files.slice(0, 50);
    var b1 = bytes(); // v5.173: proportional trim, not pop-remeasure
    if (b1 > cap) {
      var r1 = (cap / b1) * 0.97;
      if (out.transcript && out.transcript.text.length > 500) out.transcript.text = out.transcript.text.slice(0, Math.max(500, Math.floor(out.transcript.text.length * r1)));
      if (out.fileText && out.fileText.excerpt.length > 300) out.fileText.excerpt = out.fileText.excerpt.slice(0, Math.max(300, Math.floor(out.fileText.excerpt.length * r1)));
      if (Array.isArray(out.files) && out.files.length > 5) out.files.splice(Math.max(5, Math.floor(out.files.length * r1)));
    }
    return shrinkToCap(out, cap); // v5.168 generic cap for unknown fields
  }
  // Remove commas directly before } or ] outside strings (common Gemini
  // slip); string contents like "x,}" must survive untouched.
  function stripTrailingCommas(s) {
    var out = '', inStr = false, esc = false;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (inStr) { out += c; if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') { inStr = true; out += c; continue; }
      if (c === ',') { var j = i + 1; while (j < s.length && /\s/.test(s[j])) j++; if (s[j] === '}' || s[j] === ']') continue; }
      out += c;
    }
    return out;
  }
  function salvageJson(text) {
    var s = stripTrailingCommas(String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, ''));
    try { return JSON.parse(s); } catch (e) { /* fall through */ }
    var obj = extractEnvelope(s);
    if (obj) return obj;
    var start = s.indexOf('[');
    if (start < 0) return null;
    var depth = 0, inStr = false, esc = false;
    for (var j = start; j < s.length; j++) {
      var c = s[j];
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if (c === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (c === '[' || c === '{') depth++;
      else if (c === ']' || c === '}') { depth--; if (depth === 0) {
        try { return JSON.parse(s.slice(start, j + 1)); } catch (e2) { return null; }
      } }
    }
    return null;
  }
  /* Map a Gemini JSON result to a bridge proposal (validated downstream). */
  function taskResultToProposal(want, parsed, title) {
    if (parsed == null) return { ok: false, reason: 'نتيجة جيمني ليست JSON قابلًا للقراءة' };
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.type) {
      var v0 = validateProposal(parsed, ymdOf(Date.now()));
      return v0.ok ? { ok: true, proposal: parsed } : { ok: false, reason: v0.reason };
    }
    if (want === 'cards') {
      var cards = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.cards) ? parsed.cards : null);
      if (!cards) return { ok: false, reason: 'لا قائمة بطاقات في نتيجة جيمني' };
      var p1 = { type: 'create_cards', deck: (parsed && parsed.deck) || title || 'من جيمني', cards: cards };
      var v1 = validateProposal(p1, ymdOf(Date.now()));
      return v1.ok ? { ok: true, proposal: p1 } : { ok: false, reason: v1.reason };
    }
    if (want === 'exam' || want === 'questions') {
      var items = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.items) ? parsed.items : null);
      if (!items) return { ok: false, reason: 'لا قائمة أسئلة في نتيجة جيمني' };
      var p2 = { type: 'create_exam', title: (parsed && parsed.title) || title || 'امتحان من جيمني', items: items };
      var v2 = validateProposal(p2, ymdOf(Date.now()));
      return v2.ok ? { ok: true, proposal: p2 } : { ok: false, reason: v2.reason };
    }
    return { ok: false, reason: 'نوع مهمة لا يُحوَّل إلى مقترح: ' + want };
  }
  function fmtDuration(sec) {
    sec = (typeof sec === 'number' || (typeof sec === 'string' && sec.trim() !== '')) && isFinite(Number(sec)) ? Math.max(0, Math.round(Number(sec))) : 0; // v5.167: was 'Infinity:NaN'; v5.172: true -> '0:01'
    // v5.175: a 61-minute lecture showed '61:01' / '122:05' — hours form.
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
  }
  /* Exact reply format for Zolai (also documented in BUILD-NOTES-WBKEY.md). */
  function describeReplyFormat() {
    return [
      'Zolai reply format for APEX Bridge v5.150:',
      'Send one line: ⟦APEX⟧{json} with:',
      '{',
      '  "v": 1,',
      '  "from": "zolai",',
      '  "by": "zolai" | "gemini-via-zolai" (optional; who executed — badge shown in panel),',
      '  "text": "نص الرد (اختياري إذا وُجدت وسائط)",',
      '  "media": [',
      '    {"kind": "video", "url": "https://farissvip000-a11y.github.io/Test/media/<file>.mp4", "title": "عنوان", "durationSec": 214},',
      '    {"kind": "audio", "url": "media/<file>.mp3", "title": "عنوان", "durationSec": 214},',
      '    {"kind": "image", "url": "media/<file>.png", "title": "عنوان"},',
      '    {"kind": "file",  "url": "media/<file>.pdf", "title": "عنوان"}',
      '  ],',
      '  "proposals": [ /* create_cards | create_exam | set_plan (unchanged) */ ]',
      '}',
      'Rules: media kinds video|audio|image|file (max 10 per reply). URLs must be https on *.github.io or raw.githubusercontent.com, or same-origin relative paths like media/<file>. Media files live in the Test repo media/ folder (uploaded by Zolai via the zip workflow) and play inside the panel; they persist in the «وسائطي» section.',
      'Hierarchy: Zolai is the MAIN assistant. Fariss requests arrive with route:"zolai" and want:[explanation|questions|audio|video|cards|exam|plan] (requested output types). Zolai decides: execute himself, or delegate to Gemini and reply with by:"gemini-via-zolai". The on-device «مساعد جيمني المحلي» executes under Zolai direction for instant answers with Fariss Gemini keys.',
      'Gemini delegation (on-device; Fariss keys never leave his phone): include in the reply:',
      '  "gemini_task": {"title": "عنوان المهمة", "prompt": "نص الطلب لجيمني", "want": "explanation"|"questions"|"cards"|"exam"|"audio_script"|"transcribe"|"translate"|"summarize", "system": "توجيه اختياري", "recordingId": "للتفريغ", "fileId": "للتلخيص", "dir": "auto"|"ar-en"|"en-ar"}',
      'APEX renders «مهمة لجيمني من زولاي» with a «نفّذ بجيمني المحلي» button; execution uses the app key pool locally. cards/exam/questions results return as proposals (preview + «طبّق»); explanation/audio_script render as text (audio_script gets a «استمع» button). Results are badged «نفّذه جيمني بإشراف زولاي».',
      'Read access (Fariss granted Zolai permission to read APEX files, transcribe and translate; he approves each read in the panel):',
      '  "read_request": {"tools": ["get_files"|"get_recordings"|"get_file_text:<id>"|"get_transcript:<id>"]}',
      'On «إرسال» APEX returns an envelope {type:"read_result", ctx:{readResult:{...}}} capped at 60KB. Fariss can also attach sharing ctx per message (summary / file list / file text / recordings / transcript) from the «مشاركة مع زولاي» section.'
    ].join('\n');
  }

  /* ---- proposal validation (strict caps; returns {ok,reason?,data?}) ---- */
  function validateCards(p) {
    if (!p || !Array.isArray(p.cards) || !p.cards.length) return { ok: false, reason: 'لا بطاقات في المقترح' };
    var trimmed = p.cards.length > 50;
    var items = [], dropped = 0;
    p.cards.slice(0, 50).forEach(function (c) {
      var front = clip(stripHtml(c && c.front), 300), back = clip(stripHtml(c && c.back), 600);
      if (!front || !back) { dropped++; return; }
      items.push({ front: front, back: back });
    });
    if (!items.length) return { ok: false, reason: 'كل البطاقات ناقصة (وجه/ظهر)' };
    return { ok: true, data: { deck: clip(stripHtml(p.deck || 'من زولاي'), 40) || 'من زولاي', cards: items, trimmed: trimmed, dropped: dropped } };
  }
  function validateExam(p) {
    if (!p || !Array.isArray(p.items) || !p.items.length) return { ok: false, reason: 'لا أسئلة في مقترح الامتحان' };
    if (p.items.length > 40) return { ok: false, reason: 'الامتحان يتجاوز 40 سؤالًا (' + p.items.length + ')' };
    var items = [];
    for (var i = 0; i < p.items.length; i++) {
      var q = p.items[i] || {};
      var text = clip(stripHtml(q.q || q.text), 500);
      var opts = Array.isArray(q.options) ? q.options.map(function (o) { return clip(stripHtml(o), 200); }) : [];
      var ai = q.answer_idx != null ? q.answer_idx : q.correct;
      if (!text) return { ok: false, reason: 'سؤال ' + (i + 1) + ' بلا نص' };
      if (opts.length !== 4 || opts.some(function (o) { return !o; })) return { ok: false, reason: 'سؤال ' + (i + 1) + ' يجب أن يكون له 4 خيارات ممتلئة' };
      if (!Number.isInteger(ai) || ai < 0 || ai > 3) return { ok: false, reason: 'سؤال ' + (i + 1) + ' مؤشر إجابته غير صالح' };
      items.push({ text: text, options: opts, correct: ai, explanation: clip(stripHtml(q.explanation || ''), 600) });
    }
    return { ok: true, data: { title: clip(stripHtml(p.title || 'امتحان من زولاي'), 80) || 'امتحان من زولاي', subjectId: typeof p.subjectId === 'string' ? p.subjectId : '', items: items } };
  }
  var PLAN_TYPES = { cards: 'مراجعة بطاقات', mcq: 'أسئلة اختيار من متعدد', read: 'قراءة ومذاكرة' };
  function validatePlan(p, todayYmd) {
    if (!p || !Array.isArray(p.days) || !p.days.length) return { ok: false, reason: 'لا أيام في مقترح الخطة' };
    if (p.days.length > 14) return { ok: false, reason: 'الخطة تتجاوز 14 يومًا' };
    var days = [];
    for (var i = 0; i < p.days.length; i++) {
      var d = p.days[i] || {};
      // v5.172: '2026-02-30' passed the regex and became a plan day.
      var date = null;
      if (typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date)) {
        var dp = d.date.split('-').map(Number), dt = new Date(Date.UTC(dp[0], dp[1] - 1, dp[2]));
        if (dt.getUTCFullYear() === dp[0] && dt.getUTCMonth() === dp[1] - 1 && dt.getUTCDate() === dp[2]) date = d.date;
      }
      if (!date && Number.isInteger(d.offset) && d.offset >= 0 && d.offset <= 13) {
        date = ymdOf(new Date(todayYmd + 'T00:00:00').getTime() + d.offset * DAY);
      }
      if (!date) return { ok: false, reason: 'يوم ' + (i + 1) + ' بلا تاريخ صالح' };
      var blocks = Array.isArray(d.blocks) ? d.blocks : [];
      if (!blocks.length || blocks.length > 8) return { ok: false, reason: 'يوم ' + (i + 1) + ' يجب أن يكون 1–8 بلوكات' };
      var bs = [];
      for (var j = 0; j < blocks.length; j++) {
        var b = blocks[j] || {};
        if (!own(PLAN_TYPES, b.type)) return { ok: false, reason: 'بلوك بنوع غير معروف: ' + String(b.type) };
        var min = typeof b.min === 'number' || (typeof b.min === 'string' && b.min.trim() !== '') ? Number(b.min) : NaN; // v5.172: min:true -> 1
        if (!Number.isFinite(min) || min < 5 || min > 180) return { ok: false, reason: 'مدة بلوك غير صالحة (5–180 دقيقة)' };
        bs.push({ type: b.type, min: Math.round(min), topic: clip(stripHtml(b.topic || ''), 80) });
      }
      days.push({ date: date, blocks: bs });
    }
    return { ok: true, data: { days: days } };
  }
  function validateProposal(p, todayYmd) {
    if (!p || typeof p !== 'object') return { ok: false, reason: 'مقترح غير صالح' };
    if (p.type === 'create_cards') { var r1 = validateCards(p); return r1.ok ? { ok: true, type: p.type, data: r1.data } : r1; }
    if (p.type === 'create_exam') { var r2 = validateExam(p); return r2.ok ? { ok: true, type: p.type, data: r2.data } : r2; }
    if (p.type === 'set_plan') { var r3 = validatePlan(p, todayYmd || ymdOf(Date.now())); return r3.ok ? { ok: true, type: p.type, data: r3.data } : r3; }
    return { ok: false, reason: 'نوع مقترح غير معروف: ' + String(p.type) };
  }

  function buildEnvelope(text, ctx, want) {
    return { v: 1, id: uid('msg'), ts: Date.now(), from: 'fariss', type: 'ask', route: 'zolai',
      // v5.173: ctx went in raw — secrets and unbounded size included.
      want: validateWant(want), text: clip(String(text || ''), 4000), ctx: ctx ? shapeCtx(ctx) : null, proposals: [], status: 'queued' };
  }
  var WANT_LABELS = { explanation: 'شرح', questions: 'أسئلة', audio: 'صوت', video: 'فيديو', cards: 'بطاقات', exam: 'امتحان', plan: 'خطة', voice_reply: 'رد صوتي' };
  var CHIP_WANTS = ['explanation', 'questions', 'audio', 'video', 'cards', 'exam', 'plan'];
  function validateWant(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (w) {
      if (own(WANT_LABELS, w) && out.indexOf(w) < 0 && out.length < 7) out.push(w);
    });
    return out;
  }
  function envelopeToWhatsAppText(env) {
    var lines = ['رسالة من APEX إلى زولاي:', env.text];
    var want = validateWant(env.want);
    if (want.length) lines.push('', 'المطلوب: ' + want.map(function (w) { return WANT_LABELS[w]; }).join('، '));
    if (env.ctx) lines.push('', 'ملخص مذاكرتي مرفق في المغلف أدناه.');
    lines.push('', '⟦APEX⟧' + JSON.stringify(env));
    return lines.join('\n');
  }

  /* Snapshot shaping with hard byte cap (pure; data supplied by adapter). */
  function shapeSnapshot(raw) {
    var TL1 = ((typeof window !== 'undefined' && window.ApexTeacherLocal) || null);
    if (TL1 && TL1.shapeSnapshotFixed) return TL1.shapeSnapshotFixed(raw); // T1: 4096 cap guaranteed (stats7 rebuilt from numeric fields only)
    raw = raw && typeof raw === 'object' ? raw : {}; // v5.172: null threw
    var rows = function (v) { return (Array.isArray(v) ? v : []).filter(function (x) { return x && typeof x === 'object'; }); };
    var snap = {
      due: typeof raw.due === 'number' && isFinite(raw.due) ? raw.due : 0,
      dueTop15: rows(raw.dueTop).slice(0, 15).map(function (c) { return { f: clip(stripHtml(c.front), 60), d: clip(c.deck || '', 30) }; }),
      weak: rows(raw.weak).slice(0, 5).map(function (w) { return { t: clip(w.topic || '', 40), acc: Math.round((typeof w.acc === 'number' && isFinite(w.acc) ? w.acc : 0) * 100), n: w.n || 0 }; }),
      mistakes15: rows(raw.mistakes).slice(0, 15).map(function (m) { return { q: clip(stripHtml(m.q), 80) }; }),
      stats7: raw.stats7 || {},
      nextExam: raw.nextExam || null
    };
    while (byteLen(JSON.stringify(snap)) > 4096) {
      if (snap.dueTop15.length > 3) snap.dueTop15.pop();
      else if (snap.mistakes15.length > 3) snap.mistakes15.pop();
      else if (snap.weak.length > 2) snap.weak.pop();
      else break;
    }
    return snap;
  }


  /* ---- v5.142 hardening (deputy round-3 Phase B): task router + gates ---- */
  var TASK_STATES = ['queued', 'analyzing', 'delegated', 'awaiting_approval', 'executing', 'completed', 'failed', 'cancelled', 'offline_unavailable'];
  var TASK_TRANSITIONS = {
    queued: ['analyzing', 'cancelled', 'offline_unavailable'],
    analyzing: ['delegated', 'awaiting_approval', 'executing', 'failed', 'cancelled'],
    delegated: ['executing', 'awaiting_approval', 'failed', 'cancelled', 'offline_unavailable'],
    awaiting_approval: ['executing', 'cancelled'],
    executing: ['completed', 'failed', 'cancelled'],
    offline_unavailable: ['queued', 'cancelled'],
    completed: [], failed: ['queued'], cancelled: []
  };
  function canTaskTransition(from, to) {
    return TASK_STATES.indexOf(to) >= 0 && (own(TASK_TRANSITIONS, from) || []).indexOf(to) >= 0; // v5.172: from '__proto__' threw
  }
  function createTaskRecord(id, type, text, now) {
    return { id: String(id || uid()), type: String(type || 'question'), text: clip(text || '', 500),
      state: 'queued', createdAt: now || Date.now(), updatedAt: now || Date.now(), history: [{ s: 'queued', at: now || Date.now() }] };
  }
  function transitionTask(task, to, now) {
    if (!task || !canTaskTransition(task.state, to)) return { ok: false, reason: 'انتقال حالة غير صالح: ' + (task && task.state) + ' → ' + to };
    task.state = to; task.updatedAt = now || Date.now(); task.history.push({ s: to, at: task.updatedAt });
    return { ok: true, task: task };
  }
  /* Sensitive operations always need explicit approval (never silent). */
  var SENSITIVE_OPS = { delete_card_set: 1, delete_media: 1, replace_plan: 1, set_plan: 1, change_settings: 1,
    send_external: 1, social_publish: 1, create_cards: 1, create_exam: 1, modify_exam: 1, import_data: 1, read_file_text: 1,
    reveal_key: 1, export_key: 1, change_key: 1, grant_permission: 1, run_command: 1, publish: 1, delete: 1 }; // T4: key/permission ops are sensitive
  function requiresApproval(op) { return !!own(SENSITIVE_OPS, String(op || '')); }
  /* Link protocol allowlist for anything rendered as a link/media src. */
  function safeLinkUrl(url) {
    var u = String(url == null ? '' : url).trim();
    if (!u) return { ok: false, reason: 'رابط فارغ' };
    if (/[\s<>"'\\]/.test(u) || /[\u0000-\u001f\u007f]/.test(u)) return { ok: false, reason: 'رابط يحتوي رموزًا غير آمنة' };
    var compact = u.replace(/[\u0000-\u0020\u007f]/g, '');
    if (/^(javascript|vbscript|file|data):/i.test(compact) && !/^data:(image|audio|video)\//i.test(compact)) return { ok: false, reason: 'بروتوكول رابط محظور' };
    if (/^\/\//.test(compact)) return { ok: false, reason: 'رابط بلا بروتوكول صريح' };
    if (/^[a-z][a-z0-9+.-]*:/i.test(compact) && !/^(https?|blob|mailto|tel|data):/i.test(compact)) return { ok: false, reason: 'بروتوكول غير مسموح' };
    if (/^blob:/i.test(compact) && !/^blob:https?:\/\//i.test(compact)) return { ok: false, reason: 'رابط blob غير صالح' };
    if (/^https?:\/\/[^/?#]*@/i.test(compact)) return { ok: false, reason: 'رابط يحتوي بيانات دخول' };
    return { ok: true, url: u };
  }
  /* Gemini output is untrusted data: size-capped, schema-checked, never executed. */
  var GEMINI_OUTPUT_MAX = 200000;
  function validateGeminiOutput(text, want) {
    // v5.165: a non-string payload stringified to '[object Object]' and
    // passed as valid Gemini output.
    if (text != null && typeof text !== 'string') return { ok: false, reason: 'رد جيمني ليس نصًا — رُفض' };
    var t = String(text == null ? '' : text);
    if (!t.trim()) return { ok: false, reason: 'رد جيمني فارغ' };
    if (t.length > GEMINI_OUTPUT_MAX) return { ok: false, reason: 'رد جيمني أكبر من الحد الآمن (' + GEMINI_OUTPUT_MAX + ' حرف)' };
    if (/<\s*(script|iframe|object|embed|form|svg|math)\b/i.test(t) || /<[^>]*\bon\w+\s*=/i.test(t) || /href\s*=\s*["']?\s*(javascript|vbscript|data:text\/html)/i.test(t)) return { ok: false, reason: 'رد جيمني يحتوي محتوى قابلًا للتنفيذ — رُفض' };
    if (want === 'transcribe') {
      var segs = salvageJson(t);
      if (!Array.isArray(segs) || !segs.length || segs.length > 5000) return { ok: false, reason: 'تفريغ جيمني ليس قائمة مقاطع صالحة' };
      var cleanSegs = [];
      for (var si = 0; si < segs.length; si++) {
        var seg = segs[si] || {};
        var segText = clip(stripHtml(seg.text || ''), 4000);
        var segStart = Number(seg.start);
        if (!segText || !Number.isFinite(segStart) || segStart < 0 || segStart > 86400) return { ok: false, reason: 'مقطع تفريغ غير صالح في رد جيمني' };
        cleanSegs.push({ start: Math.round(segStart * 10) / 10, text: segText });
      }
      return { ok: true, segments: cleanSegs, text: JSON.stringify(cleanSegs) };
    }
    if (want === 'local_reply') {
      var env = extractEnvelope(t);
      if (env) {
        var envErr = validateEnvelope(env);
        if (envErr) return { ok: false, reason: 'مغلف رد جيمني المحلي غير صالح: ' + envErr };
        var props = env.proposals || [];
        for (var pi = 0; pi < props.length; pi++) {
          var pv = validateProposal(props[pi], ymdOf(Date.now()));
          if (!pv.ok) return { ok: false, reason: 'مقترح جيمني المحلي غير صالح: ' + pv.reason };
        }
        var mv = validateMediaList(env.media, 'https://farissvip000-a11y.github.io/Test/');
        if (mv.rejected.length) return { ok: false, reason: 'وسائط رد جيمني المحلي مرفوضة: ' + mv.rejected[0] };
      }
      return { ok: true, text: t };
    }
    if (want === 'cards' || want === 'exam' || want === 'questions') {
      var obj = salvageJson(t);
      if (!obj) return { ok: false, reason: 'رد جيمني ليس JSON صالحًا لهذا النوع' };
      var p = taskResultToProposal(want === 'questions' ? 'exam' : want, obj, 'من جيمني');
      return p && p.ok ? { ok: true, proposal: p } : { ok: false, reason: (p && p.reason) || 'محتوى جيمني لم يجتز التحقق' };
    }
    // v5.174: a Gemini explanation carrying '[source]'/'[citation needed]'
    // placeholders passed as final output (studio bans them; bridge did
    // not). A fake citation is worse than none — reject, don't display.
    // v5.175: bare 'TODO:', '{{organ}}' and lorem ipsum also passed as
    // final Gemini output (studio placeholder set, same rule here).
    // v5.176: Arabic '[اسم العضو]', '<name>' and '___' passed as final.
    // v5.177: {name}/__name__/[الاسم هنا]/(اسم الطالب)/%s passed as final.
    if (/\[\s*S\s*\d+\s*\]|\[\s*(?:source|citation|ref(?:erence)?|insert[^\]]*|todo|tbd|xxx+|your\s+[^\]]*|name\s+here|placeholder|date|topic|answer|organ|student[^\]]*|image|figure|title|text|content|description|summary|اسم|أدخل|ادخل|الاسم|التاريخ)[^\]]*\]|\{\{[^}]{1,60}\}\}|\{(?:name|title|organ|topic|text|value|answer|question|student|patient|insert|\d+)\}|<(?:placeholder|insert[^>]*|name|title|organ|topic|text|value|answer|question|الاسم|اسم[^>]*)>|_{2,}[a-zA-Z][\w]*_{2,}|_{3,}|\(\s*(?:اسم\s+(?:الطالب|الطالبة)|your\s+name[^)]*)\s*\)|اكتب\s+اسمك\s+هنا|(?:ادخل|أدخل)\s+(?:الاسم|اسمك)|%\d+\$[sd]|%[sd]\b|\b(?:TODO|TBD)\b\s*[:\-]|lorem\s+ipsum(?!\s+is\b)|coming\s+soon|under\s+construction|to\s+be\s+(?:added|completed|filled)|insert\s+here|(?<!\bis\s)placeholder\s+text(?!\s+is\b)|قيد\s+(?:الإنشاء|الانشاء|التطوير|الإعداد)|سيتم\s+(?:إضافته|اضافته|إضافتها|اضافتها)\s+لاحق|(?:أدخل|ادخل|اكتب)\s+هنا(?!\s+اسمك)|نص\s+(?:تجريبي(?!\s+(?:ناجح|ناجحة|مفيد))|نائب)|work\s+in\s+progress|under\s+development|to\s+be\s+(?:determined|announced)|coming\s+later|draft\s+only|sample\s+text(?!\s+(?:is|analysis)\b)|fill\s+in\s+the\s+blank|your\s+text\s+here(?!\s+is\b)|قريباً|قريبا|سيضاف\s+لاحق|لم\s+يكتمل|غير\s+مكتمل|مسودة\s+أولية|نموذج\s+تجريبي|محتوى\s+تجريبي|املأ\s+الفراغ|اكتب\s+إجابتك\s+هنا|to\s+be\s+written|not\s+yet\s+available|(?:insert|add)\s+image\s+here|awaiting\s+content|content\s+pending|(?:image|figure)\s+placeholder|placeholder\s+image|dummy\s+text|صورة\s+هنا(?!\s+(?:تظهر|توضح|تبين|تعرض))|الشكل\s+هنا|(?:أضف|اضف|أدرج|ادرج)\s+صورة|غير\s+متوفر\s+حالي|لم\s+يضف\s+بعد|نص\s+وهمي|(?:content|details)\s+to\s+follow|more\s+to\s+come|will\s+be\s+(?:added|updated)\s+soon|(?:section|page)\s+incomplete|to\s+be\s+(?:confirmed|decided|reviewed)|(?:pending|awaiting)\s+(?:review|approval)|(?:image|figure|diagram)\s+missing|(?:chart|table|diagram|graph|video|audio|link)\s+here|(?:dummy|sample)\s+content|(?:example|test)\s+text|صورة\s+مفقودة|الشكل\s+مفقود|(?:جدول|رسم|مخطط|فيديو|رابط)\s+هنا|بانتظار\s+(?:المراجعة|الاعتماد)|(?:محتوى|قسم|صفحة)\s+ناقص(?:ة)?|(?:details|information)\s+pending|to\s+be\s+inserted|insert\s+content|add\s+content\s+here|(?:write|type)\s+here(?!\s+is\b)|enter\s+text\s+here|(?:your\s+answer|answer|name|date|title|description|summary)\s+here(?!\s+(?:is|describes|marks|shows|that)\b)|ضع\s+النص\s+هنا|(?:الاسم|التاريخ|العنوان|ملخص|وصف)\s+هنا(?!\s+(?:دقيق|يوضح|يشرح|يبين|واضح))|إجابتك\s+هنا|أضف\s+المحتوى|سيتم\s+الإعلان\s+لاحق|لم\s+يتوفر\s+بعد|insert\s+(?:text|title)(?!\s+into\b)|enter\s+name(?!\s+of\b)|type\s+your\s+answer|to\s+be\s+specified|(?:أدخل|ادخل)\s+(?:النص|العنوان)|(?:عنوان|اسم)\s+هنا(?!\s+(?:واضح|دقيق|يوضح|يشرح|يبين|غني))|سيتم\s+تحديث(?:ه|ها)|قيد\s+التحديث|لم\s+يحدد\s+بعد|يحدد\s+لاحق|صورة\s+توضيحية\s+هنا|نموذج\s+إجابة\s+هنا|محتوى\s+هنا(?!\s+(?:غني|واضح|دقيق|يوضح|يشرح|يبين))|(?:عنوان|اسم|وصف|ملخص)\s+(?:\S+\s+)?هنا(?!\s+(?:دقيق|يوضح|يشرح|يبين|واضح))|insert\s+image(?!\s+of)|enter\s+title(?!\s+of\b)|enter\s+text(?!\s+(?:into|in|of)\b)|add\s+text\s+here(?!\s+to\b)|(?:title|text|content)\s+goes\s+here(?!\s+in\b)|(?:النص|المحتوى)\s+(?:يأتي\s+)?هنا(?!\s+(?:يوضح|يشرح|يبين|تظهر))|(?:عنوان|اسم|وصف|ملخص)\s+تجريبي|(?:headline|caption|label|note|notes|example|sample)\s+here(?!\s+(?:is|describes|marks|shows|that)\b)|(?:heading|caption|label)\s+goes\s+here|your\s+headline\s+here|insert\s+heading\s+here(?!\s+into\b)|dolor\s+sit\s+amet|\btba\b(?!\s+is\b)|(?:عنوان|محتوى|نص|صورة)\s+مؤقت[ةه]?(?!\s+(?:للتجربة|يوضح|يشرح))|(?:عنوان|نص)\s+الشريحة(?=\s*(?:$|\n))|ضع\s+وصف[اًا]?\s+هنا|(?:شرح|ملاحظة)\s+هنا(?!\s+(?:يوضح|يشرح|يبين))|(?:text|content|conclusion|introduction|body|footer|header|bullet)\s+here(?!\s+(?:is|describes|marks|shows|that|to)\b)|filler\s+text(?!\s+is\b)|عنوان\s+(?:فرعي|رئيسي)(?=\s*(?:$|\n))|(?:نص|مقدمة|خاتمة)\s+هنا(?!\s+(?:يوضح|يشرح|يبين|تظهر|دقيق))|click\s+to\s+add\s+(?:title|text)(?!\s+attribute\b)|heading\s+here(?!\s+(?:is|describes|marks|shows|that)\b)|sample\s+title(?!\s+(?:is|analysis)\b)|(?:^|\n)\s*placeholder\s*(?=$|\n)|(?:^|\n)\s*\?{3,}\s*(?=$|\n)|النقطة\s+(?:الأولى|الثانية|الثالثة)(?=\s*(?:$|\n))|مثال\s+هنا(?!\s+(?:واضح|دقيق|يوضح|يشرح|يبين))|(?:نص|عنوان|محتوى)\s+افتراضي[ةه]?(?!\s+(?:ناجح|ناجحة|مفيد))|(?:نص\s+الشرح|شرح\s+الشريحة)(?=\s*(?:$|\n))|click here to add(?: (?:title|text))?|double click to edit|edit this text(?! is\b)|\bFIXME\b(?! list\b)|(?:^|\n)\s*(?:untitled(?: slide)?|new slide|slide title|\.{3,}|-{3,}|\*{3,})\s*(?=$|\n)|(?:أضف|اضف) (?:عنوان|نص)ا?ً?(?=\s*(?:$|\n))|اكتب (?:العنوان|النص)(?=\s*(?:$|\n))|(?:^|\n)\s*(?:عنوان جديد|نص جديد|بدون عنوان|شريحة بدون عنوان)\s*(?=$|\n)|(?:click|tap) to edit(?=\s*(?:$|\n))|edit title(?=\s*(?:$|\n))|add subtitle(?=\s*(?:$|\n))|سيتم الإضافة(?=\s*(?:$|\n))|لا يوجد عنوان(?=\s*(?:$|\n))|(?:اضغط|انقر)\s+هنا\s+للإضافة(?=\s*(?:$|\n))|انقر\s+لإضافة\s+عنوان(?=\s*(?:$|\n))|(?:أضف|اضف)\s+(?:وصف|ملخص)ا?ً?(?=\s*(?:$|\n))|لم\s+يتم\s+الإضافة(?=\s*(?:$|\n))|بانتظار\s+الإضافة(?=\s*(?:$|\n))|(?:أدخل|ادخل)\s+وصف(?=\s*(?:$|\n))|اكتب\s+الوصف(?=\s*(?:$|\n))|سيتم\s+الإضافة\s+لاحق[اًا]?(?=\s*(?:$|\n))|(?:tap|press) to add(?=\s*(?:$|\n))|add (?:text|content|image|photo|file|link)(?=\s*(?:$|\n))|(?:insert|enter) description(?=\s*(?:$|\n))|no (?:title|description|content)(?=\s*(?:$|\n))|(?:^|\n)\s*(?:empty|blank|draft)\s*(?=$|\n)|(?:اضغط|انقر)\s+للإضافة(?=\s*(?:$|\n))|(?:أضف|اضف)\s+محتوى(?=\s*(?:$|\n))|(?:أدخل|ادخل)\s+(?:عنوان|نص)(?=\s*(?:$|\n))|بدون\s+وصف(?=\s*(?:$|\n))|مثال\s+نصي(?=\s*(?:$|\n))|سيتم\s+الاضافة(?:\s+لاحق[اًا]?)?(?=\s*(?:$|\n))|لم\s+يتم\s+الاضافة(?=\s*(?:$|\n))|بانتظار\s+الاضافة(?=\s*(?:$|\n))|(?:click to add|tap here|press here|add here|enter here|wip|to do|tbd|todo)(?=\s*(?:$|\n))|(?:اضغط هنا|انقر هنا|قيد الإضافة|قيد الاضافة|يضاف لاحق(?:ًا|اً|ا)?)(?=\s*(?:$|\n))|(?:قريب(?:ًا|اً|ا)?|سيتم\s+(?:إضافته|اضافته|إضافتها|اضافتها)|محتوى\s+قادم|قيد\s+(?:العمل|التحضير|التجهيز)|جار(?:ي|ٍ)?\s+(?:العمل|الإعداد|التحضير)|تحت\s+(?:الإعداد|الاعداد)|سيتم\s+(?:الرفع|النشر)|يُ?رفع\s+لاحق(?:ًا|اً|ا)?|المحتوى\s+غير\s+جاهز|غير\s+جاهز\s+بعد|لم\s+يجهز\s+بعد|نعمل\s+عليه|يتم\s+(?:إعداده|اعداده)|in progress|fill in|fill me|edit me|change me|replace me|stay tuned|watch this space|more details soon|to be uploaded|will be uploaded|upload pending|pending upload|not ready yet|not yet ready|under preparation|in preparation|being prepared|being written|being drafted|coming up|content coming|more soon|available soon|soon available|work pending|تحت التطوير|جار التطوير|جاري التطوير|يتم التحضير|يتم التجهيز|سيتم الإعداد|سيتم التحضير|لا يوجد محتوى بعد|لا محتوى بعد|فارغ حاليا|فارغ حاليًا|انتظرونا|ترقبوا|in development|being developed|being built|no content yet|awaiting upload|will be added|added soon|check back later|check back soon|coming shortly|arriving soon|launching soon|opening soon|under maintenance|maintenance mode|temporarily unavailable|service unavailable|قيد البناء|يتم الإعداد|يتم البناء|سيتم البناء|سيتم الإنشاء|سيتم التطوير|ستتم الإضافة|سوف يتم الإعداد|لم يتم الإعداد بعد|غير متوفر بعد|غير متاح بعد|لا يوجد شيء بعد|لا شيء هنا بعد|صفحة فارغة|محتوى فارغ|بدون محتوى|انتظر قليلا|انتظر قليلاً|لحظة من فضلك|جاري التحميل|يتم التحميل|جار التحميل|please wait|wait a moment|one moment|just a moment|hold on|not available yet|being created|being made|being updated|being revised|being reviewed|under review|under revision|stay tuned for more|check again later|try again later|come back later|come back soon|visit again later|temporarily down|temporarily closed|closed for maintenance|down for maintenance|scheduled maintenance|system maintenance|site maintenance|page not found|not found|no results|no results found|nothing found|nothing here|empty page|no data|no data available|data not available|information not available|full details soon|(?<![A-Za-z])xxx)(?=\s*(?:$|\n))|(?:^|\n)\s*N\/A\s*(?=$|\n)/i.test(t) || /\b(?:XXX+(?!\s+(?:chromosome|syndrome)\b)|TBD|TODO(?!\s+list\b))\b/.test(t)) // v5.188 النص هنا/title goes here/bare TODO passed // v5.180 bare XXX/TBD/<placeholder> passed (todo list innocent) [your name]/[الاسم]/{0}/%1$s passed
      return { ok: false, reason: 'رد جيمني يحتوي إحالة وهمية (placeholder) — رُفض' };
    var TL3 = ((typeof window !== 'undefined' && window.ApexTeacherLocal) || null);
    if (TL3 && TL3.gateGeminiOutput) { var g3 = TL3.gateGeminiOutput(t); if (!g3.ok) return { ok: false, reason: g3.reason }; if (g3.flaggedCommand) return { ok: true, text: stripHtml(t), flaggedCommand: true }; } // T3: identity/secret rejected; commands flagged, never executed
    return { ok: true, text: stripHtml(t) }; /* plain-text explanations only: tags never survive */
  }
  /* Double-tap / in-flight dedupe guard. */
  function makeDedupeGuard() {
    var busy = Object.create(null); // v5.172: key 'constructor'/'__proto__' was always 'busy' (inherited) and the action never ran
    return {
      run: function (key, fn) {
        if (busy[key]) return Promise.resolve({ deduped: true });
        busy[key] = 1;
        var done = function () { delete busy[key]; };
        try { var r = fn(); if (r && r.then) return r.then(function (v) { done(); return v; }, function (e) { done(); throw e; }); done(); return Promise.resolve(r); }
        catch (e) { done(); return Promise.reject(e); }
      },
      isBusy: function (key) { return !!busy[key]; }
    };
  }

  /* ---- Zolai Orchestration Layer (pure policy/router/attribution) ---- */
  var ZOLAI_POLICY = {
    version: '5.206',
    hierarchy: ['fariss', 'zolai', 'gemini', 'local_logic'],
    ranks: { fariss: 100, zolai: 90, gemini: 40, local_logic: 80 },
    routes: ['local', 'gemini', 'external', 'owner'],
    attribution: {
      zolai: 'من زولاي',
      'gemini-via-zolai': 'زولاي وجّه المهمة؛ Gemini أنشأ المسودة',
      'gemini-local': 'Gemini المحلي — مسودة تحت سياسة زولاي',
      local: 'منطق APEX المحلي'
    },
    rules: [
      'Fariss is final authority for sensitive actions, data sharing, medical approval, publishing and deletion.',
      'Zolai inside APEX orchestrates, routes, validates and requests approval; it is not a hidden Muse model.',
      'Gemini is a subordinate drafting/transcription/media worker and never executes sensitive changes.',
      'Deterministic local logic wins for calculations, scheduling, state and schema validation.',
      'External Zolai/Muse is contacted only through an explicit approved bridge; never claim its review without evidence.'
    ]
  };
  function attributionLabel(by) {
    // v5.168: by:'gemini'/'system' fell back to the LOCAL-logic label —
    // Gemini/system output misattributed as deterministic APEX logic.
    if (by === 'gemini') by = 'gemini-local';
    if (by === 'system') return 'نظام APEX';
    // v5.171: by:'__proto__'/'constructor' returned the inherited member as the label
    return Object.prototype.hasOwnProperty.call(ZOLAI_POLICY.attribution, by)
      ? ZOLAI_POLICY.attribution[by] : ZOLAI_POLICY.attribution.local;
  }
  function routeZolaiTask(input) {
    var TL4 = ((typeof window !== 'undefined' && window.ApexTeacherLocal) || null);
    if (TL4 && TL4.routeTaskFixed) return TL4.routeTaskFixed(input); // T4: default-deny unknown ops -> owner
    var task = input || {};
    var type = String(task.type || task.want || 'question');
    var op = String(task.op || '');
    var risk = String(task.risk || '');
    if (op && requiresApproval(op)) return { route: 'owner', reason: 'عملية حساسة تحتاج موافقة فارس', requiresApproval: true, op: op };
    if (risk === 'critical' || task.sensitiveData) return { route: 'owner', reason: 'بيانات أو أثر حساس يحتاج قرار فارس', requiresApproval: true };
    if (/^(due|stats|schedule|score|search|calculate|fsrs|local)$/.test(type)) return { route: 'local', reason: 'قابل للحسم بالمنطق المحلي الحتمي', requiresApproval: false };
    if (/^(external|deep_review|long_analysis)$/.test(type) || task.needsExternal) return { route: 'external', reason: 'يحتاج حزمة تصعيد لزولاي الخارجي بموافقة فارس', requiresApproval: true };
    if (/^(explanation|questions|cards|exam|audio_script|transcribe|translate|summarize|question)$/.test(type)) return { route: 'gemini', reason: 'توليد/تحويل لغوي عبر Gemini كعامل تابع مع تحقق زولاي', requiresApproval: !!task.sharesData };
    return { route: 'local', reason: 'افتراضي آمن: منطق محلي أو توضيح من فارس', requiresApproval: false };
  }
  function stableStringify(value) {
    // v5.169: a circular proposal overflowed the stack in
    // proposalFingerprint; mark cycles like shapeCtx does. Shared (DAG)
    // references still expand fully — only the current path is tracked.
    var path = new Set();
    function walk(v) {
      // v5.171: undefined/NaN/Date collided with null/{} in fingerprints, so
      // different proposals shared a dedupe key; tag non-JSON values.
      if (v === undefined) return '"[undefined]"';
      if (typeof v === 'number' && !isFinite(v)) return '"[' + String(v) + ']"';
      if (v instanceof Date) return '"[date:' + v.getTime() + ']"';
      if (typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint') return '"[' + typeof v + ']"';
      if (v == null || typeof v !== 'object') return JSON.stringify(v);
      if (path.has(v)) return '"[circular]"';
      path.add(v);
      var out = Array.isArray(v)
        ? '[' + v.map(walk).join(',') + ']'
        : '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + walk(v[k]); }).join(',') + '}';
      path.delete(v);
      return out;
    }
    return walk(value);
  }
  function hashText(text) {
    var h1 = 0x811c9dc5, h2 = 0x01000193;
    var s = String(text || '');
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
    }
    return ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
  }
  function proposalFingerprint(proposalOrValidated) {
    var p = proposalOrValidated || {};
    var normalized = p.data && p.type ? { type: p.type, data: p.data } : p;
    var v = validateProposal(normalized, ymdOf(Date.now()));
    var basis = v.ok ? { type: v.type, data: v.data } : normalized;
    return 'prop_' + hashText(stableStringify(basis));
  }

  var Pure = { uid: uid, stripHtml: stripHtml, clip: clip, ymdOf: ymdOf, extractEnvelope: extractEnvelope,
    validateEnvelope: validateEnvelope, validateProposal: validateProposal,
    buildEnvelope: buildEnvelope, envelopeToWhatsAppText: envelopeToWhatsAppText, shapeSnapshot: shapeSnapshot,
    validateWant: validateWant, WANT_LABELS: WANT_LABELS, CHIP_WANTS: CHIP_WANTS,
    validateGeminiTask: validateGeminiTask, taskResultToProposal: taskResultToProposal,
    salvageJson: salvageJson, TASK_WANTS: TASK_WANTS,
    validateReadRequest: validateReadRequest, shapeReadResult: shapeReadResult, shapeCtx: shapeCtx,
    chunkText: chunkText, fmtMB: fmtMB, estimateUpload: estimateUpload, encodeWav16k: encodeWav16k,
    validateMediaUrl: validateMediaUrl, validateMediaList: validateMediaList, fmtDuration: fmtDuration,
    describeReplyFormat: describeReplyFormat, MEDIA_KINDS: MEDIA_KINDS,
    TASK_STATES: TASK_STATES, canTaskTransition: canTaskTransition, createTaskRecord: createTaskRecord,
    transitionTask: transitionTask, requiresApproval: requiresApproval, safeLinkUrl: safeLinkUrl,
    validateGeminiOutput: validateGeminiOutput, makeDedupeGuard: makeDedupeGuard, GEMINI_OUTPUT_MAX: GEMINI_OUTPUT_MAX,
    ZOLAI_POLICY: ZOLAI_POLICY, attributionLabel: attributionLabel, routeZolaiTask: routeZolaiTask,
    stableStringify: stableStringify, hashText: hashText, proposalFingerprint: proposalFingerprint };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Pure; return; }

  /* ================= browser layer ================= */
  var BRIDGE_DB = 'apex-bridge', APP_DB = 'fariss-uni';
  function idbOpen(name, version, upgrade) {
    return new Promise(function (res, rej) {
      var r = version ? indexedDB.open(name, version) : indexedDB.open(name);
      if (upgrade) r.onupgradeneeded = function () { upgrade(r.result); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
      r.onblocked = function () { rej(new Error('indexeddb-blocked')); }; // v5.205: blocked upgrade hung loadState (and the FAB) forever
    });
  }
  function storeAll(db, store) {
    return new Promise(function (res, rej) {
      if (!db.objectStoreNames.contains(store)) { res([]); return; }
      var rq = db.transaction(store, 'readonly').objectStore(store).getAll();
      rq.onsuccess = function () { res(rq.result || []); };
      rq.onerror = function () { rej(rq.error); };
    });
  }
  var _bdb = null;
  function bridgeDb() {
    if (_bdb) return Promise.resolve(_bdb);
    return idbOpen(BRIDGE_DB, 1, function (db) {
      if (!db.objectStoreNames.contains('apex_bridge')) db.createObjectStore('apex_bridge', { keyPath: 'id' });
    }).then(function (db) { _bdb = db; return db; });
  }
  function bPutOnce(rec) {
    return bridgeDb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction('apex_bridge', 'readwrite');
        var rq = tx.objectStore('apex_bridge').put(rec);
        rq.onerror = function () { rej(rq.error); };
        tx.oncomplete = function () { res(rec); };
        tx.onerror = function () { rej(tx.error); };
        tx.onabort = function () { rej(tx.error || new Error('indexeddb-aborted')); };
      });
    });
  }
  // Central persist health: callers historically swallowed bPut failures
  // (.catch(function(){}) everywhere), so state looked saved but vanished
  // on reload. The final failure is now recorded + surfaced, never silent.
  var persistHealth = { failures: 0, lastError: '', lastFailureAt: 0, lastOkAt: 0 };
  function notePersistFailure(e) {
    persistHealth.failures++;
    persistHealth.lastError = String((e && e.message) || e || 'indexeddb-error').slice(0, 160);
    persistHealth.lastFailureAt = Date.now();
    try { console.warn('[apex-bridge] persist failed:', persistHealth.lastError); } catch (e2) {}
    try {
      if (typeof ui !== 'undefined' && ui && ui.mailStatus)
        ui.mailStatus.textContent = 'تنبيه: تعذّر الحفظ المحلي (' + persistHealth.lastError
          + ') — قد لا تبقى آخر تغييرات بعد إعادة التحميل.';
    } catch (e3) {}
  }
  function bPut(rec) {
    return bPutOnce(rec).catch(function (e) {
      // A stale/closed IDB connection can surface as UnknownError after an
      // app update/reload; reopen once so a saved mailbox token is not lost.
      try { if (_bdb) _bdb.close(); } catch (e2) {}
      _bdb = null;
      return bPutOnce(rec);
    }).then(function (r) { persistHealth.lastOkAt = Date.now(); return r; },
      function (e) { notePersistFailure(e); throw e; });
  }
  function bAll() {
    return bridgeDb().then(function (db) { return storeAll(db, 'apex_bridge'); }).catch(function () {
      try { if (_bdb) _bdb.close(); } catch (e) {}
      _bdb = null;
      return bridgeDb().then(function (db) { return storeAll(db, 'apex_bridge'); });
    });
  }
  function bGet(id) {
    return bridgeDb().then(function (db) {
      return new Promise(function (res, rej) {
        var rq = db.transaction('apex_bridge', 'readonly').objectStore('apex_bridge').get(id);
        rq.onsuccess = function () { res(rq.result || null); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }

  /* ---- Zolai task store: durable state, dedupe, approval, validation ---- */
  var dedupe = makeDedupeGuard();
  var taskRegistry = {};
  var taskPersistPromises = {};
  function taskStoreId(taskId) { return 'ztask_' + String(taskId || ''); }
  function persistTask(task) {
    if (!task || !task.id) return Promise.resolve(null);
    var rec = Object.assign({}, task, { id: taskStoreId(task.id), taskId: task.id, kind: 'zolai_task' });
    var promise = bPut(rec).catch(function () { return null; });
    taskPersistPromises[task.id] = promise;
    return promise;
  }
  function flushTasks() { return Promise.all(Object.keys(taskPersistPromises).map(function (id) { return taskPersistPromises[id]; })); }
  function transitionAndPersist(task, to) {
    if (!task) return { ok: false, reason: 'لا مهمة' };
    if (task.state === to) { persistTask(task); return { ok: true, task: task }; }
    var r = transitionTask(task, to);
    if (r.ok) persistTask(task);
    return r;
  }
  function moveTaskTo(task, target) {
    if (!task || task.state === target) { if (task) persistTask(task); return task; }
    var paths = {
      completed: ['analyzing', 'executing', 'completed'],
      executing: ['analyzing', 'executing'],
      delegated: ['analyzing', 'delegated'],
      awaiting_approval: ['analyzing', 'awaiting_approval'],
      failed: ['analyzing', 'executing', 'failed'],
      cancelled: ['cancelled'],
      queued: ['queued']
    };
    if (task.state === 'offline_unavailable' && target !== 'cancelled') transitionAndPersist(task, 'queued');
    var path = paths[target] || [target];
    for (var i = 0; i < path.length; i++) {
      if (task.state === target) break;
      if (canTaskTransition(task.state, path[i])) transitionAndPersist(task, path[i]);
    }
    if (task.state !== target && canTaskTransition(task.state, target)) transitionAndPersist(task, target);
    persistTask(task);
    return task;
  }
  function registerTask(env, meta) {
    try {
      var id = String((env && (env.id || env.taskId)) || uid('task'));
      var existing = taskRegistry[id];
      if (existing) {
        if (meta) Object.assign(existing, meta);
        persistTask(existing);
        return existing;
      }
      var route = routeZolaiTask(meta || env || {});
      var task = createTaskRecord(id, (meta && meta.type) || (env && env.type) || 'zolai_request', (env && env.text) || (meta && meta.text) || '');
      task.route = route.route;
      task.routeReason = route.reason;
      task.requiresApproval = !!route.requiresApproval;
      task.source = (meta && meta.source) || (env && env.from) || 'fariss';
      task.attribution = attributionLabel((meta && meta.by) || 'zolai');
      if (meta && meta.want) task.want = meta.want;
      taskRegistry[id] = task;
      if (route.route === 'owner') moveTaskTo(task, 'awaiting_approval');
      else if (typeof navigator !== 'undefined' && !navigator.onLine && route.route !== 'local') moveTaskTo(task, 'offline_unavailable');
      else moveTaskTo(task, 'analyzing');
      persistTask(task);
      return task;
    } catch (e) { return null; }
  }
  function completeTaskFor(replyEnv) {
    try {
      var id = replyEnv && (replyEnv.replyTo || replyEnv.taskId || replyEnv.id);
      var task = id && taskRegistry[id];
      if (!task) return null;
      return moveTaskTo(task, 'completed');
    } catch (e) { return null; }
  }
  function failTask(taskId, error) {
    var task = taskRegistry[taskId];
    if (!task) return null;
    task.error = clip(String((error && error.message) || error || 'فشلت المهمة'), 500);
    return moveTaskTo(task, 'failed');
  }
  function cancelTaskRecord(taskId) {
    var task = taskRegistry[taskId];
    return task ? moveTaskTo(task, 'cancelled') : null;
  }
  function recoverTasks(rows) {
    (rows || []).filter(function (r) { return r && r.kind === 'zolai_task' && r.taskId; }).forEach(function (r) {
      var task = Object.assign({}, r, { id: r.taskId });
      delete task.taskId; delete task.kind;
      if (!Array.isArray(task.history)) task.history = [{ s: task.state || 'queued', at: task.updatedAt || Date.now(), recovered: true }];
      if (['analyzing', 'delegated', 'executing'].indexOf(task.state) >= 0) {
        task.state = (typeof navigator !== 'undefined' && !navigator.onLine) ? 'offline_unavailable' : 'queued';
        task.updatedAt = Date.now();
        task.history.push({ s: task.state, at: task.updatedAt, recovered: true });
      } else {
        task.updatedAt = Date.now();
        task.history.push({ s: task.state, at: task.updatedAt, recovered: true });
      }
      taskRegistry[task.id] = task;
      persistTask(task);
    });
    return taskRegistry;
  }
  function approvalGranted(options) {
    return options === true || !!(options && options.approved);
  }
  function assertApproval(op, options, message) {
    if (!requiresApproval(op) || approvalGranted(options)) return true;
    try { return !!window.confirm(message || 'هذه عملية حساسة تحتاج موافقتك الصريحة. متابعة؟'); }
    catch (e) { return false; }
  }
  function acceptGeminiText(text, want) {
    var v = validateGeminiOutput(text, want || 'explanation');
    if (!v.ok) throw new Error(v.reason);
    return v.text != null ? v.text : text;
  }
  function proposalCountText(validated) {
    if (!validated || !validated.data) return '';
    if (validated.type === 'create_cards') return validated.data.cards.length + ' بطاقة إلى «' + validated.data.deck + '»';
    if (validated.type === 'create_exam') return 'امتحان «' + validated.data.title + '» (' + validated.data.items.length + ' سؤالًا)';
    if (validated.type === 'set_plan') {
      var n = validated.data.days.reduce(function (a, d) { return a + d.blocks.length; }, 0);
      return n + ' بلوك مذاكرة في ' + validated.data.days.length + ' يوم';
    }
    return validated.type;
  }

  /* ---- read adapter over real APEX data ---- */
  var _adb = null, _deckCache = null;
  function appDb() { if (_adb) return Promise.resolve(_adb); return idbOpen(APP_DB).then(function (db) { _adb = db; db.onversionchange = function () { _adb = null; }; return db; }); }
  function loadApp() {
    return appDb().then(function (db) {
      return Promise.all(['cards', 'decks', 'reviews', 'attempts', 'questions', 'tasks', 'exams', 'subjects'].map(function (s) { return storeAll(db, s); }))
        .then(function (r) { return { cards: r[0], decks: r[1], reviews: r[2], attempts: r[3], questions: r[4], tasks: r[5], exams: r[6], subjects: r[7] }; });
    });
  }
  function dueCards(data, now) {
    return data.cards.filter(function (c) { return !c.suspended && (c.due || 0) <= now; })
      .sort(function (a, b) { return (a.due || 0) - (b.due || 0); });
  }
  /* Fast path: 'due' index cursor (no full-store scan). Falls back to scan. */
  function dueQuery(limit, topic) {
    return appDb().then(function (db) {
      var decksP = _deckCache ? Promise.resolve(_deckCache) : storeAll(db, 'decks').then(function (ds) { _deckCache = ds; return ds; });
      return decksP.then(function (decks) {
        var deckName = {}; decks.forEach(function (x) { deckName[x.id] = x.name; });
        var now = Date.now();
        return new Promise(function (res, rej) {
          var os = db.transaction('cards', 'readonly').objectStore('cards');
          var out = [], count = 0;
          var finish = function () { res({ items: out, count: count, deckName: deckName }); };
          try {
            var idx = os.index('due');
            var range = IDBKeyRange.upperBound(now);
            var crq = idx.count(range);
            crq.onsuccess = function () { count = crq.result || 0; };
            var scanned = 0;
            var rq = idx.openCursor(range);
            rq.onsuccess = function () {
              var cur = rq.result;
              if (!cur || out.length >= limit || scanned >= 3000) { finish(); return; }
              scanned++;
              var c = cur.value;
              if (!c.suspended && (!topic || (deckName[c.deckId] || '').indexOf(topic) >= 0 || stripHtml(c.fields && c.fields.front).indexOf(topic) >= 0)) out.push(c);
              cur.continue();
            };
            rq.onerror = function () { rej(rq.error); };
          } catch (e) { rej(e); }
        });
      });
    });
  }
  function storeGet(db, store, id) {
    return new Promise(function (res, rej) {
      if (!db.objectStoreNames.contains(store)) { res(null); return; }
      var rq = db.transaction(store, 'readonly').objectStore(store).get(id);
      rq.onsuccess = function () { res(rq.result || null); };
      rq.onerror = function () { rej(rq.error); };
    });
  }
  function appPut(db, store, rec) {
    return new Promise(function (res, rej) {
      var tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(rec);
      tx.oncomplete = function () { res(rec); };
      tx.onerror = function () { rej(tx.error); };
      tx.onabort = function () { rej(tx.error || new Error('indexeddb-aborted')); };
    });
  }
  function resolveRepo() {
    try { return (typeof window !== 'undefined' && window.__r) ? window.__r('js/services/repo.js') : null; }
    catch (e) { return null; }
  }
  function getBlobById(blobId) {
    var repo = resolveRepo();
    if (repo && typeof repo.getBlob === 'function') return repo.getBlob(blobId);
    return appDb().then(function (db) { return storeGet(db, 'blobs', blobId); })
      .then(function (rec) { return rec ? (rec.blob || rec.data || rec) : null; });
  }
  function pageTextOf(p) { return typeof p === 'string' ? p : (p && p.text) || ''; }
  var APEX = {
    get_due_cards: function (limit, topic) {
      limit = Math.min(50, Math.max(1, limit || 50));
      return dueQuery(limit, topic).then(function (r) {
        return r.items.map(function (c) {
          return { id: c.id, front: clip(stripHtml(c.fields && c.fields.front), 160), deck: r.deckName[c.deckId] || '', due: c.due || 0, state: c.state || '' };
        });
      }).catch(function () {
        return loadApp().then(function (d) {
          var deckName = {}; d.decks.forEach(function (x) { deckName[x.id] = x.name; });
          return dueCards(d, Date.now()).slice(0, limit).map(function (c) {
            return { id: c.id, front: clip(stripHtml(c.fields && c.fields.front), 160), deck: deckName[c.deckId] || '', due: c.due || 0, state: c.state || '' };
          });
        });
      });
    },
    get_mistakes: function (days, limit) {
      days = days || 14; limit = Math.min(50, limit || 50);
      var since = Date.now() - days * DAY;
      return appDb().then(function (db) { return storeAll(db, 'attempts'); }).then(function (attempts) {
        var d = { attempts: attempts };
        var out = [];
        d.attempts.filter(function (a) { return a.ts >= since; }).sort(function (a, b) { return b.ts - a.ts; }).forEach(function (a) {
          var snap = {}; (a.snapshot || []).forEach(function (q) { snap[q.id] = q; });
          (a.detail || []).forEach(function (x) {
            if (x && x.correct === false && out.length < limit) {
              var q = snap[x.qid] || {};
              out.push({ qid: x.qid, q: clip(stripHtml(q.text || ''), 200), ts: a.ts, subjectId: q.subjectId || a.subjectId || '' });
            }
          });
        });
        return out;
      });
    },
    get_stats: function (days) {
      days = days || 7;
      var since = Date.now() - days * DAY;
      return appDb().then(function (db) {
        return Promise.all([storeAll(db, 'reviews'), storeAll(db, 'attempts'), storeAll(db, 'tasks')])
          .then(function (r) { return { reviews: r[0], attempts: r[1], tasks: r[2] }; });
      }).then(function (d) {
        var revs = d.reviews.filter(function (r) { return r.ts >= since; });
        var atts = d.attempts.filter(function (a) { return a.ts >= since; });
        var avg = atts.length ? Math.round(100 * atts.reduce(function (s, a) { return s + (a.total ? a.score / a.total : 0); }, 0) / atts.length) : null;
        var today = ymdOf(Date.now());
        var tasksWindow = d.tasks.filter(function (k) { return k.date >= ymdOf(since) && k.date <= today; });
        return { days: days, reviews: revs.length, attempts: atts.length, avgScorePct: avg,
          tasksDone: tasksWindow.filter(function (k) { return k.done; }).length, tasksTotal: tasksWindow.length };
      });
    },
    snapshot: function () {
      return Promise.all([appDb().then(function (db) {
        return Promise.all(['attempts', 'subjects', 'exams'].map(function (s) { return storeAll(db, s); }))
          .then(function (r) { return { attempts: r[0], subjects: r[1], exams: r[2] }; });
      }), dueQuery(15), APEX.get_mistakes(14, 15), APEX.get_stats(7)]).then(function (r) {
        var d = r[0], now = Date.now();
        var deckName = r[1].deckName;
        var subjName = {}; d.subjects.forEach(function (s) { subjName[s.id] = s.name; });
        var due = r[1].items; var dueCount = r[1].count;
        var bySubj = {};
        d.attempts.forEach(function (a) {
          var snap = {}; (a.snapshot || []).forEach(function (q) { snap[q.id] = q; });
          (a.detail || []).forEach(function (x) {
            var sid = (snap[x.qid] && snap[x.qid].subjectId) || a.subjectId || '';
            if (!sid) return;
            var b = bySubj[sid] || (bySubj[sid] = { ok: 0, n: 0 });
            b.n++; if (x.correct) b.ok++;
          });
        });
        var weak = Object.keys(bySubj).filter(function (k) { return bySubj[k].n >= 3; })
          .map(function (k) { return { topic: subjName[k] || k, acc: bySubj[k].ok / bySubj[k].n, n: bySubj[k].n }; })
          .sort(function (a, b) { return a.acc - b.acc; });
        var today = ymdOf(now);
        var upcoming = d.exams.filter(function (e) { return e.date && e.date >= today; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
        var nextExam = upcoming.length ? { title: clip(upcoming[0].title || '', 60), date: upcoming[0].date,
          days: Math.round((new Date(upcoming[0].date + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / DAY) } : null;
        return shapeSnapshot({ due: dueCount,
          dueTop: due.map(function (c) { return { front: c.fields && c.fields.front, deck: deckName[c.deckId] || '' }; }),
          weak: weak, mistakes: r[2], stats7: r[3], nextExam: nextExam });
      });
    },
    /* ---- file / recording / lesson reads (Fariss granted Zolai read permission) ---- */
    get_files: function (opts) {
      opts = opts || {};
      var limit = Math.min(50, Math.max(1, opts.limit || 50));
      return appDb().then(function (db) {
        return Promise.all([storeAll(db, 'documents'), storeAll(db, 'search_index'), storeAll(db, 'subjects')])
          .then(function (r) { return { docs: r[0], idx: r[1], subjects: r[2] }; });
      }).then(function (d) {
        var idxById = {}; d.idx.forEach(function (x) { idxById[x.id] = x; });
        var subjName = {}; d.subjects.forEach(function (s) { subjName[s.id] = s.name; });
        return d.docs.sort(function (a, b) { return (b.lastOpened || b.created || 0) - (a.lastOpened || a.created || 0); })
          .slice(0, limit).map(function (doc) {
            var row = idxById[doc.id];
            var item = { id: doc.id, title: clip(doc.name || '', 120), type: doc.kind || '', pages: row && row.pages ? row.pages.length : null,
              size: doc.size || 0, added: doc.created || doc.addedAt || null, subject: subjName[doc.subjectId] || '' };
            if (opts.withText) item.excerpt = clip(row && row.pages ? row.pages.map(pageTextOf).join(' ') : (doc.textCache || ''), 2000);
            return item;
          });
      });
    },
    get_file_text: function (id, maxChars) {
      maxChars = Math.min(400000, Math.max(100, maxChars || 2000));
      return appDb().then(function (db) {
        return Promise.all([storeGet(db, 'documents', id), storeGet(db, 'search_index', id)])
          .then(function (r) { return { doc: r[0], row: r[1] }; });
      }).then(function (d) {
        if (!d.doc) return null;
        var text = d.row && d.row.pages ? d.row.pages.map(pageTextOf).join('\n') : (d.doc.textCache || '');
        return { id: d.doc.id, title: clip(d.doc.name || '', 120), type: d.doc.kind || '', pages: d.row && d.row.pages ? d.row.pages.length : null,
          text: clip(text, maxChars), truncated: text.length > maxChars };
      });
    },
    get_recordings: function (limit) {
      limit = Math.min(50, Math.max(1, limit || 50));
      return appDb().then(function (db) { return storeAll(db, 'recordings'); }).then(function (recs) {
        return recs.sort(function (a, b) { return (b.created || 0) - (a.created || 0); }).slice(0, limit).map(function (r) {
          return { id: r.id, title: clip(r.name || 'تسجيل', 120), duration: r.duration || null, date: r.created || null,
            hasTranscript: !!(r.transcript && Array.isArray(r.transcript.segments) && r.transcript.segments.length), lectureId: r.lectureId || '' };
        });
      });
    },
    get_recording_transcript: function (id) {
      return appDb().then(function (db) { return storeGet(db, 'recordings', id); }).then(function (r) {
        if (!r || !r.transcript || !Array.isArray(r.transcript.segments)) return null;
        var text = r.transcript.segments.map(function (s) { return '[' + fmtDuration(s.start || 0) + '] ' + (s.text || ''); }).join('\n');
        return { id: r.id, title: clip(r.name || 'تسجيل', 120), segments: r.transcript.segments.length, text: clip(text, 20000) };
      });
    }
  };

  /* ---- proposal application (approval + idempotency + single transaction) ---- */
  function applyProposal(validated, options) {
    var v = validated && validated.data ? validated : validateProposal(validated, ymdOf(Date.now()));
    if (!v.ok) return Promise.reject(new Error(v.reason || 'مقترح غير صالح'));
    var fingerprint = proposalFingerprint(v);
    var op = v.type === 'set_plan' ? 'set_plan' : v.type;
    if (!assertApproval(op, options, 'تطبيق المقترح سيضيف ' + proposalCountText(v) + ' دون حذف القديم. متابعة؟')) {
      return Promise.resolve({ ok: false, reason: 'ألغيت التطبيق', fingerprint: fingerprint });
    }
    return dedupe.run('apply:' + fingerprint, function () {
      return bGet('applied_' + fingerprint).then(function (already) {
        if (already && already.kind === 'applied_proposal') {
          return 'المقترح مطبق مسبقًا — لم يُكرر (' + proposalCountText(v) + ')';
        }
        return appDb().then(function (db) {
          var now = Date.now();
          var finish = function (message) {
            return bPut({ id: 'applied_' + fingerprint, kind: 'applied_proposal', fingerprint: fingerprint,
              proposalType: v.type, appliedAt: Date.now(), summary: message }).catch(function () {})
              .then(function () { return message; });
          };
          if (v.type === 'create_cards') {
            return storeAll(db, 'decks').then(function (decks) {
              var deck = decks.filter(function (x) { return x.name === v.data.deck && !x.parentId; })[0];
              return new Promise(function (res, rej) {
                var tx = db.transaction(['decks', 'cards'], 'readwrite');
                var deckId = deck ? deck.id : ('deck_' + hashText('deck:' + v.data.deck));
                if (!deck) tx.objectStore('decks').put({ id: deckId, name: v.data.deck, parentId: null, created: now, updated: now });
                v.data.cards.forEach(function (c, i) {
                  var cardId = 'card_' + fingerprint.slice(5) + '_' + i;
                  tx.objectStore('cards').put({ id: cardId, deckId: deckId, noteId: 'note_' + fingerprint.slice(5) + '_' + i,
                    guid: fingerprint.slice(5, 21) + i, ord: 0, type: 'basic',
                    fields: { front: c.front, back: c.back, extra: '' }, tags: ['zolai'], state: 'new', step: 0,
                    due: now, interval: 0, ease: 2500, reps: 0, lapses: 0, created: now, updated: now,
                    proposalFingerprint: fingerprint });
                });
                tx.oncomplete = function () { _deckCache = null; finish('أُضيفت ' + v.data.cards.length + ' بطاقة إلى «' + v.data.deck + '»').then(res, rej); };
                tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error || new Error('aborted')); };
              });
            });
          }
          if (v.type === 'create_exam') {
            return new Promise(function (res, rej) {
              var tx = db.transaction(['questions', 'exams'], 'readwrite');
              var qids = [];
              v.data.items.forEach(function (q, i) {
                var id = 'q_' + fingerprint.slice(5) + '_' + i; qids.push(id);
                tx.objectStore('questions').put({ id: id, type: 'mcq', text: q.text, options: q.options, correct: q.correct, answers: [],
                  explanation: q.explanation, difficulty: 'medium', subjectId: v.data.subjectId || '', created: now, updated: now,
                  proposalFingerprint: fingerprint });
              });
              tx.objectStore('exams').put({ id: 'exam_' + fingerprint.slice(5), title: v.data.title, subjectId: v.data.subjectId || '', mode: 'random',
                count: qids.length, difficulty: 'any', minutes: Math.max(5, qids.length * 2), questionIds: qids, shuffleOptions: true,
                created: now, updated: now, proposalFingerprint: fingerprint });
              tx.oncomplete = function () { finish('أُنشئ امتحان «' + v.data.title + '» (' + qids.length + ' سؤالًا)').then(res, rej); };
              tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error || new Error('aborted')); };
            });
          }
          if (v.type === 'set_plan') {
            return new Promise(function (res, rej) {
              var tx = db.transaction(['tasks'], 'readwrite'); var n = 0;
              v.data.days.forEach(function (d, di) {
                d.blocks.forEach(function (b, bi) {
                  tx.objectStore('tasks').put({ id: 'task_' + fingerprint.slice(5) + '_' + di + '_' + bi,
                    title: PLAN_TYPES[b.type] + (b.topic ? ' — ' + b.topic : ''), date: d.date, deadline: '', start: '', end: '',
                    duration: b.min, priority: 'high', subjectId: null, documentId: null, documentName: '', section: '', target: '',
                    repeat: 'none', repeatUntil: '', done: false, created: now, updated: now, proposalFingerprint: fingerprint });
                  n++;
                });
              });
              tx.oncomplete = function () { finish('أُضيفت ' + n + ' مهمة إلى المخطط').then(res, rej); };
              tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error || new Error('aborted')); };
            });
          }
          return Promise.reject(new Error('نوع غير مدعوم'));
        });
      });
    });
  }

  /* ---- local Gemini assistant («مساعد جيمني المحلي» — executes under Zolai, the MAIN assistant) ---- */
  var LOCAL_SYS = 'أنت «مساعد جيمني المحلي» داخل تطبيق APEX 27 لطالب طب سوداني (جامعة سنار، مقرره القادم الموسكلو). تنفّذ بتوجيه زولاي: زولاي هو المساعد الرئيسي لفارس وأعلى رتبة منك، وهو من يقرر أن ينفّذ بنفسه أو يوكّل إليك. لست زولاي ولا تدّعي ذلك. ' +
    'تعرف فقط ملخص المذاكرة المرفق وأدوات القراءة المتاحة؛ لا تخترع أرقامًا. رد بالعربية (والمصطلحات الطبية بالإنجليزية بين قوسين) في ≤120 كلمة ما لم يُطلب تفصيل. ' +
    'ركّز على المذاكرة فقط. إذا طلب المستخدم إنشاء بطاقات/امتحان/خطة، أعد في نهاية ردك سطرًا بصيغة ⟦APEX⟧{"v":1,"from":"local","text":"...","proposals":[...]} ' +
    'حيث proposals من الأنواع: create_cards {deck,cards:[{front,back}]} بحد 50، create_exam {title,items:[{q,options[4],answer_idx,explanation}]} بحد 40، set_plan {days:[{offset,blocks:[{type:cards|mcq|read,min,topic}]}]} بحد 14 يومًا. ' +
    'للمهام الثقيلة أو ما يحتاج ذاكرة زولاي، اقترح «اسأل زولاي» واكتب رسالة جاهزة من 3 أسطر.';
  function geminiKey() { try { return window.ApexKeyPolicy ? window.ApexKeyPolicy.getGeminiKey() : ''; } catch (e) { return ''; } }
  function geminiModel() { var d = (window.ApexGeminiModels && window.ApexGeminiModels.defaultText) || ''; try { return localStorage.getItem('fariss_ai_model_gemini') || d; } catch (e) { return d; } }
  var FN_DECLS = [
    { name: 'get_due_cards', description: 'البطاقات المستحقة الآن (حتى 50)', parameters: { type: 'OBJECT', properties: { limit: { type: 'INTEGER' }, topic: { type: 'STRING' } } } },
    { name: 'get_mistakes', description: 'أخطاء الامتحانات الأخيرة', parameters: { type: 'OBJECT', properties: { days: { type: 'INTEGER' }, limit: { type: 'INTEGER' } } } },
    { name: 'get_stats', description: 'إحصاءات المذاكرة', parameters: { type: 'OBJECT', properties: { days: { type: 'INTEGER' } } } }
  ];
  function localAsk(question) {
    var AI = resolveAI();
    var rawKeys = '';
    try { rawKeys = AI && AI.getKey ? AI.getKey('gemini') : geminiKey(); } catch (e) { rawKeys = geminiKey(); }
    var keys = AI && AI.gemKeyList ? AI.gemKeyList(rawKeys) : String(rawKeys || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean);
    if (!keys.length) return Promise.reject(new Error('لا مفتاح Gemini محفوظ. أضفه من إعدادات الذكاء الاصطناعي، أو استخدم «اسأل زولاي».'));
    var model = geminiModel();
    try { if (AI && AI.getModel) model = AI.getModel('gemini') || model; } catch (e) { /* keep local model */ }
    return APEX.snapshot().then(function (snap) {
      var contents = [{ role: 'user', parts: [{ text: 'ملخص مذاكرتي: ' + JSON.stringify(snap) + '\n\nسؤالي: ' + question }] }];
      var rounds = 0;
      function step() {
        var body = { systemInstruction: { parts: [{ text: LOCAL_SYS }] }, contents: contents,
          tools: [{ functionDeclarations: FN_DECLS }],
          generationConfig: { maxOutputTokens: 2048, temperature: 0.4 } };
        var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
        var request = function (k) {
          return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body) });
        };
        var responseP = AI && typeof AI.gemFetch === 'function' ? AI.gemFetch(rawKeys, request, {}) : request(keys[0]);
        return responseP
          .then(function (res) {
            if (!res.ok) return res.text().then(function (t) { throw new Error('Gemini HTTP ' + res.status + ': ' + t.slice(0, 160)); });
            return res.json();
          })
          .then(function (j) {
            var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
            var calls = parts.filter(function (p) { return p.functionCall; });
            if (calls.length && rounds < 3) {
              rounds++;
              contents.push({ role: 'model', parts: parts });
              return Promise.all(calls.map(function (p) {
                var a = p.functionCall.args || {};
                var fn = APEX[p.functionCall.name];
                var p2 = fn ? fn(a.limit || a.days, a.topic || a.limit) : Promise.resolve({ error: 'unknown tool' });
                if (p.functionCall.name === 'get_mistakes') p2 = APEX.get_mistakes(a.days, a.limit);
                if (p.functionCall.name === 'get_stats') p2 = APEX.get_stats(a.days);
                return p2.then(function (out) { return { functionResponse: { name: p.functionCall.name, response: { result: out } } }; })
                  .catch(function (e) { return { functionResponse: { name: p.functionCall.name, response: { error: String(e && e.message || e) } } }; });
              })).then(function (resps) { contents.push({ role: 'user', parts: resps }); return step(); });
            }
            var text = parts.filter(function (p) { return p.text; }).map(function (p) { return p.text; }).join('');
            if (!text) throw new Error('رد فارغ من Gemini');
            return acceptGeminiText(text, 'local_reply');
          });
      }
      return step();
    });
  }

  /* ---- gemini_task execution: reuse the app ai-generate module ----
     callGemini -> gemFetch (key pool rotation, classified Arabic errors).
     Keys are read from the app store at call time and go only to Google. */
  function resolveAI() {
    try { return (typeof window !== 'undefined' && window.__r) ? window.__r('js/services/ai-generate.js') : null; }
    catch (e) { return null; }
  }
  var TASK_SYSTEM = {
    explanation: 'أنت مساعد جيمني المحلي داخل APEX 27، تنفّذ مهمة بتوجيه زولاي (المساعد الرئيسي لفارس). اشرح بالعربية الواضحة مع المصطلحات الطبية بالإنجليزية بين قوسين، بأسلوب مناسب لطالب طب، دون اختراع أرقام أو مراجع.',
    cards: 'أنت مساعد جيمني المحلي داخل APEX 27 تنفّذ مهمة بتوجيه زولاي. أنشئ بطاقات مراجعة وأعد JSON فقط بلا أي نص آخر: [{"front":"سؤال","back":"إجابة"}] — حتى 30 بطاقة، الوجه قصير والظهر دقيق.',
    exam: 'أنت مساعد جيمني المحلي داخل APEX 27 تنفّذ مهمة بتوجيه زولاي. أنشئ أسئلة اختيار من متعدد وأعد JSON فقط بلا أي نص آخر: [{"q":"نص السؤال","options":["أ","ب","ج","د"],"answer_idx":0,"explanation":"لماذا"}] — 4 خيارات بالضبط لكل سؤال.',
    questions: 'أنت مساعد جيمني المحلي داخل APEX 27 تنفّذ مهمة بتوجيه زولاي. أنشئ أسئلة اختيار من متعدد وأعد JSON فقط بلا أي نص آخر: [{"q":"نص السؤال","options":["أ","ب","ج","د"],"answer_idx":0,"explanation":"لماذا"}] — 4 خيارات بالضبط لكل سؤال.',
    audio_script: 'أنت مساعد جيمني المحلي داخل APEX 27 تنفّذ مهمة بتوجيه زولاي. اكتب نصًا صوتيًا يُقرأ بصوت عالٍ: جمل عربية قصيرة وواضحة، بلا رموز أو قوائم أو عناوين، واذكر المصطلحات الإنجليزية كما تُنطق.'
  };
  function runGeminiTask(task) {
    var AI = resolveAI();
    if (!AI || typeof AI.callGemini !== 'function') {
      var e0 = new Error('وحدة ذكاء APEX غير جاهزة بعد — أعد فتح التطبيق ثم حاول مجددًا.'); e0.gemClass = 'net'; return Promise.reject(e0);
    }
    var rawKeys = '';
    try { rawKeys = AI.getKey ? AI.getKey('gemini') : ''; } catch (e) { rawKeys = ''; }
    var keys = AI.gemKeyList ? AI.gemKeyList(rawKeys) : [];
    if (!keys.length) {
      var e1 = new Error('لا مفتاح Gemini محفوظ في التطبيق. أضف مفتاحك من إعدادات المفاتيح — يبقى محفوظًا على هاتفك فقط ولا يغادره.'); e1.gemClass = 'nokey'; return Promise.reject(e1);
    }
    var jsonWanted = task.want === 'cards' || task.want === 'exam' || task.want === 'questions';
    var system = (task.system ? task.system + '\n' : '') + (TASK_SYSTEM[task.want] || TASK_SYSTEM.explanation);
    var model = geminiModel();
    try { model = AI.getModel ? AI.getModel('gemini') : model; } catch (e) { /* keep default */ }
    return AI.callGemini({ apiKey: rawKeys, model: model, prompt: task.prompt, system: system, json: jsonWanted, maxTokens: 8192 })
      .then(function (text) { return acceptGeminiText(text, task.want || 'explanation'); });
  }
  function geminiCause(e) {
    var msg = String((e && e.message) || e || 'خطأ غير معروف');
    if (e && e.gemClass === 'nokey') return msg;
    if (e && e.code === 'nokey') return 'لا مفتاح Gemini محفوظ في التطبيق. أضف مفتاحك من إعدادات المفاتيح — يبقى على هاتفك فقط.';
    return 'فشل تنفيذ جيمني المحلي: ' + msg;
  }
  /* ---- file actions (local Gemini; keys stay on the phone) ---- */
  function transcribeRecordingById(id) {
    return appDb().then(function (db) { return storeGet(db, 'recordings', id); }).then(function (rec) {
      if (!rec) throw new Error('التسجيل غير موجود: ' + id);
      if (!rec.blobId) throw new Error('ملف صوت التسجيل غير موجود.');
      return getBlobById(rec.blobId).then(function (blob) {
        if (!blob) throw new Error('ملف صوت التسجيل غير موجود.');
        if (blob.size > 14 * 1024 * 1024) throw new Error('التسجيل طويل (أكبر من 14MB) — فرّغه من شاشة المحاضرات داخل APEX ثم اطلبه مجددًا.');
        var AI = resolveAI();
        if (!AI || typeof AI.gemFetch !== 'function' || !hasGeminiKeys()) {
          var e0 = new Error('لا مفتاح Gemini محفوظ للتفريغ. أضفه من إعدادات المفاتيح — يبقى على هاتفك فقط.'); e0.gemClass = 'nokey'; throw e0;
        }
        var model = geminiModel();
        try { model = AI.getModel('gemini') || model; } catch (e) { /* default */ }
        var mime = (blob.type || 'audio/mp4').split(';')[0];
        return blobToB64(blob).then(function (b64) {
          var prompt = 'Transcribe this lecture audio faithfully. Return ONLY a JSON array of segments in order: [{"start": <seconds from the start of THIS audio, number>, "text": "<1-3 sentences>"}]. Do not summarise, translate or invent anything. If a part is unintelligible write "[غير واضح]".';
          var body = { contents: [{ role: 'user', parts: [{ inlineData: { mimeType: mime, data: b64 } }, { text: prompt }] }], generationConfig: { maxOutputTokens: 16384, responseMimeType: 'application/json' } };
          var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
          return AI.gemFetch(AI.getKey('gemini'), function (k) {
            return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body) });
          }, {}).then(function (res) { return res.json(); }).then(function (j) {
            var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
            var text = parts.filter(function (p) { return p.text; }).map(function (p) { return p.text; }).join('');
            var checked = validateGeminiOutput(text, 'transcribe');
            if (!checked.ok) throw new Error('رد التفريغ مرفوض من بوابة زولاي: ' + checked.reason);
            var clean = checked.segments;
            rec.transcript = { lang: 'auto', createdAt: Date.now(), approx: true, segments: clean };
            return appDb().then(function (db) {
              return new Promise(function (res, rej) {
                var rq = db.transaction('recordings', 'readwrite').objectStore('recordings').put(rec);
                rq.onsuccess = function () { res(rec); }; rq.onerror = function () { rej(rq.error); };
              });
            }).then(function () { return APEX.get_recording_transcript(rec.id); });
          });
        });
      });
    });
  }
  function translateText(text, dir) {
    var src = clip(String(text || ''), 6000);
    if (!src.trim()) return Promise.reject(new Error('لا نص للترجمة.'));
    var toEn = dir === 'ar-en' ? true : dir === 'en-ar' ? false : /[\u0600-\u06FF]/.test(src);
    var system = toEn
      ? 'ترجم النص العربي التالي إلى إنجليزية طبية دقيقة. أعد الترجمة فقط بلا شرح. المصطلحات الطبية بالإنجليزية القياسية.'
      : 'Translate the following English medical text into clear Arabic. Return only the translation. Keep medical terms in English in parentheses.';
    return runGeminiTask({ title: 'ترجمة', prompt: src, want: 'explanation', system: system });
  }
  function summarizeFile(id) {
    return APEX.get_file_text(id, 12000).then(function (f) {
      if (!f) throw new Error('الملف غير موجود: ' + id);
      if (!f.text || !f.text.trim()) throw new Error('لا نص مستخرج لهذا الملف بعد — افتحه في المكتبة مرة ليُفهرس نصه.');
      return runGeminiTask({ title: 'تلخيص: ' + f.title, prompt: 'لخّص نص الملف التالي لطالب طب: النقاط الجوهرية مرتبة، مع المصطلحات الإنجليزية بين قوسين، دون اختراع معلومات.\n\n' + f.text, want: 'explanation' })
        .then(function (summary) { return { file: f, summary: clip(summary, 6000) }; });
    });
  }
  /* ---- on-device text extraction (reuse APEX extractors) ---- */
  function extractFileText(doc) {
    return APEX.get_file_text(doc.id, 400000).then(function (f) {
      if (f && f.text && f.text.trim()) return f.text;
      if (!doc.blobId) return '';
      return getBlobById(doc.blobId).then(function (blob) {
        if (!blob) return '';
        var done = function (text) {
          text = String(text || '').replace(/\s+/g, ' ').trim();
          if (text) {
            appDb().then(function (db) {
              var rq = db.transaction('search_index', 'readwrite').objectStore('search_index')
                .put({ id: doc.id, sig: 'v1|' + doc.blobId + '|' + (doc.size || 0) + '|' + doc.kind, name: doc.name, kind: doc.kind, pages: [text], err: false, at: Date.now() });
              rq.onerror = function () { /* cache best-effort */ };
            }).catch(function () {});
          }
          return text;
        };
        if (doc.kind === 'txt') return blob.text().then(done);
        if (doc.kind === 'pdf') {
          var AI = resolveAI();
          if (AI && typeof AI.extractPdfText === 'function') return AI.extractPdfText(blob, 400000, { markers: true }).then(done);
          var loader = null;
          try { loader = window.__r && window.__r('js/services/pdfjs-loader.js'); } catch (e) { loader = null; }
          if (!loader || typeof loader.loadPdfjs !== 'function') return '';
          return loader.loadPdfjs().then(function (pdfjs) {
            return blob.arrayBuffer().then(function (ab) {
              var task = pdfjs.getDocument({ data: new Uint8Array(ab), isEvalSupported: false });
              return task.promise.then(function (pdf) {
                var pages = [];
                var chain = Promise.resolve();
                var loop = function (n) {
                  if (n > pdf.numPages) return Promise.resolve();
                  return pdf.getPage(n).then(function (page) { return page.getTextContent(); }).then(function (tc) {
                    pages.push(tc.items.map(function (it) { return it.str || ''; }).join(' '));
                    return loop(n + 1);
                  });
                };
                return loop(1).then(function () { try { task.destroy(); } catch (e) { /* ignore */ } return done(pages.join('\n')); });
              });
            });
          }).catch(function () { return ''; });
        }
        if (doc.kind === 'pptx' || doc.kind === 'docx') {
          var dp = null;
          try { dp = window.__r && window.__r('js/services/docparse.js'); } catch (e) { dp = null; }
          if (!dp) return '';
          return blob.arrayBuffer().then(function (ab) {
            if (doc.kind === 'pptx') return dp.parsePptx(ab).then(function (r) {
              return done((r.slides || []).map(function (s) { return [s.title].concat(s.lines || []).filter(Boolean).join(' '); }).join('\n'));
            });
            return dp.parseDocx(ab).then(function (r) { return done(stripHtml(r.html || '')); });
          });
        }
        return '';
      });
    });
  }
  function downsampleTo16k(blob) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || typeof OfflineAudioContext === 'undefined') return Promise.reject(new Error('المتصفح لا يدعم معالجة الصوت محليًا.'));
    var ac = new AC();
    return blob.arrayBuffer().then(function (ab) { return ac.decodeAudioData(ab); }).then(function (buf) {
      var frames = Math.max(1, Math.ceil(buf.duration * 16000));
      var off = new OfflineAudioContext(1, frames, 16000);
      var src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
      return off.startRendering().then(function (rendered) {
        try { ac.close(); } catch (e) { /* ignore */ }
        return { samples: rendered.getChannelData(0), duration: buf.duration };
      });
    });
  }
  /* ---- offline job queue (chunked, resumable, cancellable) ---- */
  var jobRunning = false;
  function saveJob(job) { return bPut(job).catch(function () {}); }
  function createJob(type, payload, from) {
    var key = 'create-job:' + hashText([type, payload && payload.fileId, payload && payload.recordingId, payload && payload.prompt, from || 'fariss'].join('|'));
    return dedupe.run(key, function () { return createJobInner(type, payload, from); });
  }
  function createJobInner(type, payload, from) {
    var job = { id: uid('job'), kind: 'job', ts: Date.now(), type: type, from: from || 'fariss',
      status: 'queued', confirmed: false, estimateBytes: 0, originalBytes: 0,
      chunks: [], totalChunks: 0, doneChunks: 0, title: payload.title || '', error: '' };
    Object.assign(job, payload);
    registerTask({ id: job.id, text: job.title || job.type, want: job.type }, { source: from || 'fariss', type: job.type });
    state.jobs.push(job);
    return planJob(job).then(function () {
      job.confirmed = job.estimateBytes <= 5 * 1024 * 1024;
      return saveJob(job).then(function () { renderJobs(); processJobs(); return job; });
    }).catch(function (e) {
      job.status = 'failed'; job.error = geminiCause(e);
      return saveJob(job).then(function () { renderJobs(); return job; });
    });
  }
  function planJob(job) {
    if (job.type === 'summarize_file' || job.type === 'translate_file') {
      return appDb().then(function (db) { return storeGet(db, 'documents', job.fileId); }).then(function (doc) {
        if (!doc) throw new Error('الملف غير موجود: ' + job.fileId);
        job.title = job.title || doc.name || 'ملف';
        job.originalBytes = doc.size || 0;
        return extractFileText(doc).then(function (text) {
          if (!text || !text.trim()) throw new Error('تعذّر استخراج نص من الملف على الجهاز (نوع غير مدعوم أو ملف مصوّر يحتاج OCR).');
          job.sourceText = clip(text, 400000);
          job.chunks = chunkText(job.sourceText, 30000).map(function (t, i) { return { i: i, text: t, result: '', done: false }; });
          job.totalChunks = job.chunks.length + (job.type === 'summarize_file' ? 1 : 0);
          job.estimateBytes = estimateUpload('text', job.originalBytes, byteLen(job.sourceText));
        });
      });
    }
    if (job.type === 'translate_text') {
      job.sourceText = clip(job.prompt || '', 120000);
      job.chunks = chunkText(job.sourceText, 30000).map(function (t, i) { return { i: i, text: t, result: '', done: false }; });
      job.totalChunks = job.chunks.length;
      job.originalBytes = byteLen(job.sourceText);
      job.estimateBytes = job.originalBytes;
      return Promise.resolve();
    }
    if (job.type === 'transcribe_recording') {
      return appDb().then(function (db) { return storeGet(db, 'recordings', job.recordingId); }).then(function (rec) {
        if (!rec) throw new Error('التسجيل غير موجود: ' + job.recordingId);
        job.title = job.title || rec.name || 'تسجيل';
        job.durationSec = rec.duration || 0;
        return getBlobById(rec.blobId).then(function (blob) {
          job.originalBytes = blob ? blob.size : 0;
          var segs = Math.max(1, Math.ceil((job.durationSec || 300) / 300));
          job.chunks = [];
          for (var i = 0; i < segs; i++) job.chunks.push({ i: i, startSec: i * 300, result: '', done: false });
          job.totalChunks = segs;
          job.estimateBytes = estimateUpload('audio', job.originalBytes, 0, job.durationSec || segs * 300);
        });
      });
    }
    return Promise.reject(new Error('نوع مهمة غير معروف: ' + job.type));
  }
  function jobChunkCall(job, chunk) {
    if (job.type === 'summarize_file') {
      return runGeminiTask({ title: job.title, want: 'explanation', prompt: 'لخّص هذا الجزء من ملف «' + job.title + '» في نقاط جوهرية قصيرة مع المصطلحات الإنجليزية بين قوسين:\n\n' + chunk.text, system: '' });
    }
    if (job.type === 'translate_file' || job.type === 'translate_text') {
      return translateText(chunk.text, job.dir || 'auto');
    }
    if (job.type === 'transcribe_recording') {
      return appDb().then(function (db) { return storeGet(db, 'recordings', job.recordingId); }).then(function (rec) {
        return getBlobById(rec.blobId).then(function (blob) {
          if (!blob) throw new Error('ملف صوت التسجيل غير موجود.');
          var useOriginal = !state.dataSaver || blob.size <= 5 * 1024 * 1024;
          var wavP = useOriginal ? Promise.resolve(blob) : downsampleTo16k(blob).then(function (d) {
            var from = Math.floor(chunk.startSec * 16000), to = Math.min(d.samples.length, from + 300 * 16000);
            return encodeWav16k(d.samples.slice(from, to));
          });
          return wavP.then(function (wav) {
            var AI = resolveAI();
            if (!AI || typeof AI.gemFetch !== 'function' || !hasGeminiKeys()) {
              var e0 = new Error('لا مفتاح Gemini محفوظ للتفريغ. أضفه من إعدادات المفاتيح — يبقى على هاتفك فقط.'); e0.gemClass = 'nokey'; throw e0;
            }
            var model = geminiModel();
            try { model = AI.getModel('gemini') || model; } catch (e) { /* default */ }
            return blobToB64(wav).then(function (b64) {
              var body = { contents: [{ role: 'user', parts: [{ inlineData: { mimeType: (wav.type || 'audio/wav').split(';')[0], data: b64 } },
                { text: 'Transcribe this lecture audio faithfully. Return ONLY a JSON array: [{"start": <seconds from the start of THIS audio, number>, "text": "<1-3 sentences>"}]. Do not summarise or invent.' }] }],
                generationConfig: { maxOutputTokens: 16384, responseMimeType: 'application/json' } };
              var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
              return AI.gemFetch(AI.getKey('gemini'), function (k) {
                return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body) });
              }, {}).then(function (res) { return res.json(); }).then(function (j) {
                var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
                var text = parts.filter(function (p) { return p.text; }).map(function (p) { return p.text; }).join('');
                var checked = validateGeminiOutput(text, 'transcribe');
                if (!checked.ok) throw new Error('رد التفريغ مرفوض من بوابة زولاي: ' + checked.reason);
                return JSON.stringify(checked.segments.map(function (s) { return { start: Math.round((s.start + chunk.startSec) * 10) / 10, text: s.text }; }));
              });
            });
          });
        });
      });
    }
    return Promise.reject(new Error('نوع مهمة غير معروف'));
  }
  function finishJob(job) {
    job.status = 'done';
    moveTaskTo(taskRegistry[job.id], 'executing'); completeTaskFor({ replyTo: job.id });
    var by = job.from === 'zolai' ? 'gemini-via-zolai' : 'gemini-local';
    var finish = function (msg) { saveJob(job).then(function () { addMsg(msg); renderJobs(); }); };
    if (job.type === 'summarize_file') {
      var parts = job.chunks.map(function (c) { return c.result; }).join('\n');
      runGeminiTask({ title: job.title, want: 'explanation', prompt: 'ادمج ملخصات أجزاء ملف «' + job.title + '» التالية في ملخص نهائي مرتب لطالب طب (نقاط جوهرية، مصطلحات إنجليزية بين قوسين):\n\n' + clip(parts, 20000), system: '' })
        .then(function (final) {
          job.doneChunks = job.totalChunks;
          finish({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: 'ملخص «' + job.title + '»:\n' + clip(final, 6000), status: 'answered', cardsFromText: clip(final, 6000) });
        }).catch(function (e) { job.status = 'paused'; job.error = geminiCause(e); saveJob(job).then(renderJobs); });
      return;
    }
    if (job.type === 'translate_file' || job.type === 'translate_text') {
      var full = job.chunks.map(function (c) { return c.result; }).join('\n');
      finish({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: clip(full, 6000), status: 'answered',
        download: { name: (job.title || 'translation') + '-translated.txt', text: full },
        saveCard: job.type === 'translate_text' ? { front: clip(job.sourceText, 300), back: clip(full, 600) } : null });
      return;
    }
    if (job.type === 'transcribe_recording') {
      var segs = [];
      job.chunks.forEach(function (c) { var checked = validateGeminiOutput(c.result || '[]', 'transcribe'); if (checked.ok) segs = segs.concat(checked.segments); });
      appDb().then(function (db) { return storeGet(db, 'recordings', job.recordingId); }).then(function (rec) {
        if (rec) {
          rec.transcript = { lang: 'auto', createdAt: Date.now(), approx: true, segments: segs };
          return appDb().then(function (db) {
            return new Promise(function (res) { var rq = db.transaction('recordings', 'readwrite').objectStore('recordings').put(rec); rq.onsuccess = res; rq.onerror = res; });
          });
        }
      }).then(function () {
        var text = segs.map(function (s) { return '[' + fmtDuration(s.start || 0) + '] ' + s.text; }).join('\n');
        finish({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by,
          text: 'تم تفريغ «' + job.title + '» وحُفظ النص مع التسجيل:\n' + clip(text, 4000), status: 'answered', audio: true,
          download: { name: (job.title || 'transcript') + '.txt', text: text } });
      });
      return;
    }
    finish({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: 'اكتملت المهمة: ' + job.title, status: 'answered' });
  }
  function processJobs() {
    if (jobRunning) return;
    var job = state.jobs.filter(function (j) { return (j.status === 'queued' || j.status === 'running' || j.status === 'paused') && j.confirmed; })[0];
    if (!job) { renderJobs(); return; }
    if (!navigator.onLine) { job.status = 'paused'; saveJob(job).then(renderJobs); return; }
    jobRunning = true;
    job.status = 'running'; job.error = '';
    saveJob(job).then(renderJobs);
    var step = function () {
      if (job.status === 'cancelled') { jobRunning = false; saveJob(job).then(function () { renderJobs(); processJobs(); }); return; }
      var chunk = job.chunks.filter(function (c) { return !c.done; })[0];
      if (!chunk) { jobRunning = false; finishJob(job); return; }
      jobChunkCall(job, chunk).then(function (result) {
        chunk.result = String(result || ''); chunk.done = true;
        job.doneChunks = job.chunks.filter(function (c) { return c.done; }).length;
        return saveJob(job).then(function () { renderJobs(); step(); });
      }).catch(function (e) {
        jobRunning = false;
        var cls = e && e.gemClass;
        job.status = (cls === 'dead' || cls === 'nokey' || (e && e.code === 'nokey')) ? 'failed' : 'paused';
        job.error = geminiCause(e);
        saveJob(job).then(function () { renderJobs(); });
      });
    };
    step();
  }
  function cancelJob(id) {
    return dedupe.run('cancel-job:' + id, function () {
      var job = state.jobs.filter(function (j) { return j.id === id; })[0];
      if (!job) return null;
      job.status = 'cancelled';
      cancelTaskRecord(id);
      return saveJob(job).then(renderJobs);
    });
  }
  function runReadTools(tools) {
    var out = {};
    var chain = Promise.resolve();
    tools.forEach(function (t) {
      chain = chain.then(function () {
        if (t === 'get_files') return APEX.get_files({ withText: true }).then(function (r) { out.files = r; });
        if (t === 'get_recordings') return APEX.get_recordings().then(function (r) { out.recordings = r; });
        if (t.indexOf('get_file_text:') === 0) return APEX.get_file_text(t.slice(14), 8000).then(function (r) { out.fileText = r; });
        if (t.indexOf('get_transcript:') === 0) return APEX.get_recording_transcript(t.slice(15)).then(function (r) { out.transcript = r; });
        return null;
      });
    });
    return chain.then(function () { return shapeReadResult(out); });
  }

  /* ================= UI ================= */
  var css = '.zb-fab{position:fixed;inset-inline-end:14px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:9998;background:linear-gradient(145deg,#7C5CE0,#5838B5);color:#fff;border:2px solid rgba(255,255,255,.35);border-radius:50%;width:54px;height:54px;min-width:54px;min-height:54px;padding:0;font-weight:900;font-size:22px;box-shadow:0 8px 24px rgba(40,20,90,.35);cursor:grab;font-family:inherit;touch-action:none;transition:transform .25s ease,opacity .25s ease;display:flex;align-items:center;justify-content:center}' +
    '.zb-fab:active{cursor:grabbing}.zb-fab.zb-mini{transform:scale(.78);opacity:.5}.zb-fab.zb-hidden{transform:translateY(90px) scale(.8);opacity:0;pointer-events:none}.zb-fab .zb-badge{position:absolute;top:-4px;inset-inline-end:-4px;margin:0}' +
    '.zb-badge{background:#F5B544;color:#172554;border-radius:99px;padding:1px 8px;margin-inline-start:6px;font-size:.8rem}' +
    '.zb-panel{position:fixed;inset:0;z-index:9999;background:rgba(10,16,32,.55);display:none}' +
    '.zb-panel.open{display:block}' +
    '.zb-sheet{position:absolute;inset:0;height:100dvh;background:var(--surface,#fff);color:var(--text,#172554);display:flex;flex-direction:column;overflow:hidden}' +
    '.zb-head{flex:none;display:flex;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;border-bottom:1px solid var(--border,#e5e7eb)}' +
    '.zb-head .zb-btn{min-height:44px;padding:8px 10px}' +
    '.zb-body{flex:1;min-height:0;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px;-webkit-overflow-scrolling:touch}' +
    '.zb-tools{display:none;flex:0 1 52%;min-height:0;overflow-y:auto;padding:10px;border-bottom:2px solid var(--border,#e5e7eb);flex-direction:column;gap:10px}' +
    '.zb-tools.open{display:flex}' +
    '.zb-composer{flex:none;border-top:1px solid var(--border,#e5e7eb);background:var(--surface,#fff);padding:6px 8px calc(8px + env(safe-area-inset-bottom))}' +
    '.zb-composer .zb-row{border:0;padding:4px 0 0;flex-wrap:nowrap;align-items:flex-end}' +
    '.zb-composer textarea{border-radius:22px;max-height:120px;resize:none;min-width:0}' +
    '.zb-send{flex:none;width:52px;height:52px;border-radius:50%;font-size:1.25rem;padding:0}' +
    '.zb-mic{flex:none;width:48px;height:48px;border-radius:50%;padding:0}' +
    '.zb-actrow{display:flex;gap:6px;flex-wrap:wrap;padding:2px 2px 0}' +
    '.zb-actrow .zb-btn{min-height:40px;padding:6px 12px;font-size:.88rem}' +
    '.zb-retry{margin-top:6px;background:#fff;color:#6948CC;border:1px solid #6948CC}' +
    '.zb-card{border:1px solid var(--border,#e5e7eb);border-radius:14px;padding:12px;background:var(--surface2,#f8f9ff)}' +
    '.zb-msg{max-width:min(88%,560px);padding:9px 12px;border-radius:16px;white-space:pre-wrap;word-break:break-word;line-height:1.65}' +
    '.zb-me{align-self:flex-end;background:#6948CC;color:#fff;border-end-end-radius:4px}.zb-zolai{align-self:flex-start;background:var(--surface2,#eef);border-end-start-radius:4px}' +
    '.zb-local{align-self:flex-start;background:#FFF7E0;color:#5b4a00;border:1px dashed #F5B544}' +
    '.zb-st{font-size:.75rem;opacity:.8;margin-top:4px}' +
    '.zb-row{display:flex;gap:8px;padding:10px 14px;border-top:1px solid var(--border,#e5e7eb);flex-wrap:wrap}' +
    '.zb-row textarea{flex:1;min-width:180px;min-height:44px;border-radius:12px;border:1px solid var(--border,#ccc);padding:10px;font-family:inherit}' +
    '.zb-btn{background:#6948CC;color:#fff;border:0;border-radius:12px;padding:10px 14px;font-weight:700;cursor:pointer;font-family:inherit}' +
    '.zb-btn.ghost{background:transparent;color:var(--text,#172554);border:1px solid var(--border,#ccc)}' +
    '.zb-prop{border:1px solid #6948CC;border-radius:14px;padding:12px;background:var(--surface,#fff)}' +
    '.zb-prop pre{white-space:pre-wrap;max-height:180px;overflow:auto;font-size:.85rem}' +
    '.zb-set{display:none;gap:8px;flex-wrap:wrap;align-items:center}.zb-set.open{display:flex}' +
    '.zb-set input{border:1px solid var(--border,#ccc);border-radius:10px;padding:8px;font-family:inherit}' +
    '.zb-media{margin-top:8px;border:1px solid var(--border,#e5e7eb);border-radius:12px;padding:8px;background:var(--surface,#fff);color:var(--text,#172554)}' +
    '.zb-mtitle{font-weight:700;margin-bottom:6px;word-break:break-word}' +
    '.zb-media video{width:100%;max-width:100%;aspect-ratio:16/9;background:#000;border-radius:10px;display:block}' +
    '.zb-media img{max-width:100%;border-radius:10px;display:block}' +
    '.zb-media audio{width:100%}' +
    '.zb-dl{display:inline-block;text-decoration:none}' +
    '.zb-mrow{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border,#eee)}' +
    '.zb-mrow:last-child{border-bottom:0}' +
    '.zb-mrow .grow{flex:1;min-width:0}' +
    '.zb-mrow .ttl{font-weight:700;word-break:break-word}' +
    '.zb-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 14px 0}' +
    '.zb-chip{border:1px solid var(--border,#ccc);background:transparent;color:inherit;border-radius:99px;padding:6px 12px;cursor:pointer;font-family:inherit;font-weight:700}' +
    '.zb-chip.on{background:#6948CC;color:#fff;border-color:#6948CC}' +
    '.zb-by{font-size:.7rem;background:#6948CC;color:#fff;border-radius:99px;padding:1px 8px;margin-inline-start:6px;vertical-align:middle}' +
    '.zb-by.gem{background:#F5B544;color:#172554}' +
    '.zb-voice{position:fixed;inset:0;z-index:10000;background:rgba(10,16,32,.6);display:none}' +
    '.zb-voice.open{display:block}' +
    '.zb-vsheet{position:absolute;inset:0;height:100dvh;background:var(--surface,#fff);color:var(--text,#172554);display:flex;flex-direction:column;padding:calc(14px + env(safe-area-inset-top)) 14px calc(14px + env(safe-area-inset-bottom));gap:10px}' +
    '.zb-vmic{width:96px;height:96px;border-radius:50%;background:#6948CC;color:#fff;font-size:2.2rem;border:0;cursor:pointer;align-self:center}' +
    '.zb-vmic.listening{animation:zbpulse 1.2s infinite}' +
    '@keyframes zbpulse{0%{box-shadow:0 0 0 0 rgba(105,72,204,.5)}100%{box-shadow:0 0 0 28px rgba(105,72,204,0)}}' +
    '.zb-vstate{text-align:center;font-weight:800;font-size:1.05rem}' +
    '.zb-vlog{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px}' +
    '.zb-vrow{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center}';
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var ui = {};
  var state = { waNumber: '', attach: true, messages: [], proposals: [], want: [], tasks: [], readReqs: [], jobs: [], dataSaver: true,
    mailboxRepo: 'farissvip000-a11y/apex-mailbox', mailboxToken: '', seenOutbox: [], seenReplies: [], unreadReplies: 0, lastMailboxDiag: null, lastSyncAt: 0, lastSyncNote: '',
    share: { summary: true, files: false, fileText: false, fileId: '', recordings: false, transcript: false, recordingId: '' } };

  function saveMeta() { return bPut({ id: 'meta', kind: 'meta', waNumber: state.waNumber, attach: state.attach, want: state.want, mailboxRepo: state.mailboxRepo, mailboxToken: state.mailboxToken, seenOutbox: state.seenOutbox, seenReplies: state.seenReplies, unreadReplies: state.unreadReplies, lastMailboxDiag: state.lastMailboxDiag, lastSyncAt: state.lastSyncAt, lastSyncNote: state.lastSyncNote, share: state.share, dataSaver: state.dataSaver }); }
  function loadState() {
    return bAll().then(function (rows) {
      var meta = rows.filter(function (r) { return r.id === 'meta'; })[0];
      if (meta) { state.waNumber = meta.waNumber || ''; state.attach = meta.attach !== false; state.want = validateWant(meta.want);
        state.mailboxRepo = (window.ApexZolaiTransport ? window.ApexZolaiTransport.normRepo(meta.mailboxRepo) : String(meta.mailboxRepo || '').trim()) || 'farissvip000-a11y/apex-mailbox'; state.mailboxToken = String(meta.mailboxToken || '').replace(/\s+/g, ''); state.seenOutbox = Array.isArray(meta.seenOutbox) ? meta.seenOutbox : []; state.seenReplies = Array.isArray(meta.seenReplies) ? meta.seenReplies : []; state.unreadReplies = Number(meta.unreadReplies) || 0; state.lastMailboxDiag = meta.lastMailboxDiag || null; state.lastSyncAt = Number(meta.lastSyncAt) || 0; state.lastSyncNote = String(meta.lastSyncNote || '');
        if (meta.share && typeof meta.share === 'object') state.share = Object.assign(state.share, meta.share);
        else state.share.summary = state.attach;
        state.dataSaver = meta.dataSaver !== false; }
      state.messages = rows.filter(function (r) { return r.kind === 'msg'; }).sort(function (a, b) { return a.ts - b.ts; });
      state.proposals = rows.filter(function (r) { return r.kind === 'proposal' && r.status === 'pending'; });
      state.tasks = rows.filter(function (r) { return r.kind === 'gtask' && r.status !== 'done'; }).sort(function (a, b) { return a.ts - b.ts; });
      state.readReqs = rows.filter(function (r) { return r.kind === 'readreq' && r.status === 'pending'; }).sort(function (a, b) { return a.ts - b.ts; });
      state.jobs = rows.filter(function (r) { return r.kind === 'job'; }).sort(function (a, b) { return a.ts - b.ts; });
      state.tasks.forEach(function (t) {
        if (t.status === 'running') {
          t.status = 'failed';
          t.error = 'توقفت المهمة عند إغلاق التطبيق — أعد المحاولة.';
          bPut(t).catch(function () {});
        }
      });
      state.jobs.forEach(function (j) { if (j.status === 'running') j.status = 'paused'; });
      recoverTasks(rows);
      updateBadge();
    }).catch(function () { /* bridge storage unavailable: panel still works in-memory */ });
  }
  function queuedCount() { return state.messages.filter(function (m) { return m.status === 'queued' || m.status === 'sending' || m.status === 'unknown'; }).length; }
  function updateBadge() {
    if (!ui.badge) return;
    var q = queuedCount(), u = state.unreadReplies || 0, n = q + u;
    ui.badge.textContent = n ? ((u ? 'ردود جديدة (' + u + ')' : '') + (u && q ? ' · ' : '') + (q ? 'بالانتظار (' + q + ')' : '')) : '';
    ui.badge.style.display = n ? '' : 'none';
  }
  function addMsg(rec) {
    state.messages.push(rec);
    bPut(rec).catch(function () {});
    renderMessages(); updateBadge();
  }
  function setStatus(id, status) {
    var m = state.messages.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    m.status = status; bPut(m).catch(function () {});
    renderMessages(); updateBadge();
  }

  /* ---- media rendering (v5.141): players inside the panel ---- */
  var MEDIA_ICON = { video: '🎬', audio: '🎧', image: '🖼', file: '📄' };
  function mediaEl(item) {
    var box = el('div', 'zb-media');
    var title = (MEDIA_ICON[item.kind] || '📎') + ' ' + (item.title || MEDIA_KINDS[item.kind] || 'وسائط') +
      (item.durationSec ? ' · ' + fmtDuration(item.durationSec) : '');
    box.append(el('div', 'zb-mtitle', title));
    var v = validateMediaUrl(item.url, location.href);
    if (!v.ok) { box.append(el('div', 'zb-st', 'رابط وسائط مرفوض: ' + v.reason)); return box; }
    if (item.kind === 'video') {
      var vid = document.createElement('video');
      vid.controls = true; vid.playsInline = true; vid.preload = 'metadata';
      vid.src = v.url;
      box.append(vid);
    } else if (item.kind === 'audio') {
      var aud = document.createElement('audio');
      aud.controls = true; aud.preload = 'metadata';
      aud.src = v.url;
      var playBtn = el('button', 'zb-btn zb-audio-play', '▶ تشغيل الرد الصوتي');
      playBtn.style.marginBottom = '6px';
      playBtn.onclick = function () {
        if (aud.paused) { aud.play(); playBtn.textContent = '⏸ إيقاف'; }
        else { aud.pause(); playBtn.textContent = '▶ تشغيل الرد الصوتي'; }
      };
      aud.onended = function () { playBtn.textContent = '▶ تشغيل الرد الصوتي'; };
      box.append(playBtn, aud);
    } else if (item.kind === 'image') {
      var img = document.createElement('img');
      img.loading = 'lazy'; img.alt = item.title || '';
      img.src = v.url;
      box.append(img);
    } else {
      var a = document.createElement('a');
      a.href = v.url; a.target = '_blank'; a.rel = 'noopener'; a.download = '';
      a.className = 'zb-btn ghost zb-dl';
      a.textContent = 'تنزيل: ' + (item.title || 'ملف');
      box.append(a);
    }
    if (!navigator.onLine) box.append(el('div', 'zb-st', 'يحتاج إنترنت لتشغيل الوسائط'));
    return box;
  }
  function allMedia() {
    var out = [];
    state.messages.forEach(function (m) {
      (m.media || []).forEach(function (it, i) { out.push({ msgId: m.id, idx: i, ts: m.ts, item: it }); });
    });
    return out.sort(function (a, b) { return b.ts - a.ts; });
  }
  function deleteMedia(msgId, idx, options) {
    return dedupe.run('delete-media:' + msgId + ':' + idx, function () {
      if (!assertApproval('delete_media', options, 'حذف هذه الوسائط من رسائل زولاي؟')) return { ok: false, reason: 'ألغيت الحذف' };
      var m = state.messages.filter(function (x) { return x.id === msgId; })[0];
      if (!m || !Array.isArray(m.media) || !m.media[idx]) return { ok: false, reason: 'الوسائط غير موجودة' };
      m.media.splice(idx, 1);
      return bPut(m).catch(function () {}).then(function () { renderMessages(); return { ok: true }; });
    });
  }
  function renderMediaSection() {
    if (!ui.mediaBox) return;
    ui.mediaBox.textContent = '';
    ui.mediaBox.append(el('b', null, 'وسائطي'));
    if (!navigator.onLine) ui.mediaBox.append(el('div', 'zb-st', 'يحتاج إنترنت لتشغيل الوسائط'));
    var list = allMedia();
    if (!list.length) {
      ui.mediaBox.append(el('div', 'zb-st', 'لا وسائط بعد — اطلب من زولاي شرحًا بالفيديو أو الصوت وسيظهر هنا'));
      return;
    }
    list.forEach(function (entry) {
      var row = el('div', 'zb-mrow');
      var grow = el('div', 'grow');
      grow.append(el('div', 'ttl', (MEDIA_ICON[entry.item.kind] || '📎') + ' ' + (entry.item.title || 'وسائط')));
      grow.append(el('div', 'zb-st', ymdOf(entry.ts) + (entry.item.durationSec ? ' · ' + fmtDuration(entry.item.durationSec) : '')));
      var detail = el('div');
      detail.style.display = 'none';
      var play = el('button', 'zb-btn ghost', 'تشغيل');
      play.onclick = function () {
        if (detail.style.display === 'none') {
          detail.textContent = ''; detail.append(mediaEl(entry.item)); detail.style.display = '';
          play.textContent = 'إخفاء';
        } else { detail.style.display = 'none'; detail.textContent = ''; play.textContent = 'تشغيل'; }
      };
      var del = el('button', 'zb-btn ghost', 'حذف');
      del.onclick = function () { deleteMedia(entry.msgId, entry.idx); };
      row.append(grow, play, del);
      ui.mediaBox.append(row, detail);
    });
  }

  function renderMessages() {
    if (ui.fallbackBtn) ui.fallbackBtn.style.display = state.messages.some(function (m) { return m.from === 'fariss' && (m.status === 'failed' || m.status === 'needs_attention') && m.envelope; }) ? '' : 'none';
    if (!ui.list) return;
    ui.list.textContent = '';
    state.messages.slice(-60).forEach(function (m) {
      var wrap = el('div', 'zb-msg ' + (m.from === 'fariss' ? 'zb-me' : (m.from === 'local' ? 'zb-local' : 'zb-zolai')));
      var head = el('div');
      head.style.fontWeight = '800'; head.style.fontSize = '.8rem';
      head.append(document.createTextNode(m.from === 'fariss' ? 'أنت' : (m.from === 'local' ? ((m.by === 'gemini-via-zolai' || m.by === 'gemini-local') ? 'مساعد جيمني المحلي' : 'نظام APEX') : 'زولاي')));
      if (m.from !== 'fariss') {
        var by = m.by || (m.from === 'local' ? 'system' : 'zolai');
        var badgeText = by === 'gemini-via-zolai' ? 'نفّذه جيمني بإشراف زولاي' : (by === 'gemini-local' ? 'جيمني المحلي' : (by === 'system' ? 'تنبيه داخل APEX' : 'من زولاي'));
        head.append(el('span', 'zb-by' + (by === 'zolai' ? '' : ' gem'), badgeText));
      }
      if (m.from==='fariss' && m.status) head.append(el('span','zb-by',({draft:'مسودة',queued:'محفوظة بالانتظار',sending:'جارٍ الإرسال',sent:'أُرسلت لصندوق البريد — بانتظار رد زولاي',awaiting:'أُرسلت لصندوق البريد — بانتظار رد زولاي',replied:'ردّ زولاي',answered:'ردّ زولاي',failed:'فشل الإرسال',unknown:'غير مؤكد — نتحقق قبل إعادة الإرسال',needs_attention:'تحتاج انتباهك'})[m.status]||m.status));
      wrap.append(head);
      if (m.text) wrap.append(el('div', null, m.text));
      if (m.audio && m.text) {
        var listen = el('button', 'zb-btn ghost', 'استمع');
        listen.style.marginTop = '6px';
        listen.onclick = function () { speakText(m.text, listen); };
        wrap.append(listen);
      }
      if (m.saveCard) {
        var saveBtn = el('button', 'zb-btn ghost', 'حفظ كبطاقة');
        saveBtn.style.marginTop = '6px';
        saveBtn.onclick = function () {
          dedupe.run('save-card:' + m.id, function () {
            ingestProposals([{ type: 'create_cards', deck: 'ترجمات زولاي', cards: [m.saveCard] }]);
            renderMessages();
          });
        };
        wrap.append(saveBtn);
      }
      if (m.cardsFromText) {
        var cardsBtn = el('button', 'zb-btn ghost', 'اصنع بطاقات من الملخص');
        cardsBtn.style.marginTop = '6px';
        cardsBtn.onclick = function () {
          dedupe.run('cards-from-summary:' + m.id, function () {
            var rec2 = { id: uid('gtask'), kind: 'gtask', ts: Date.now(), status: 'pending', from: 'fariss',
              task: { title: 'بطاقات من الملخص', prompt: 'اصنع بطاقات مراجعة من هذا الملخص:\n' + m.cardsFromText, want: 'cards', system: '', recordingId: '', fileId: '', dir: 'auto' } };
            state.tasks.push(rec2); bPut(rec2).catch(function () {});
            return executeTask(rec2);
          });
        };
        wrap.append(cardsBtn);
      }
      if (m.download && m.download.text) {
        var dlBtn = el('button', 'zb-btn ghost', 'تنزيل النص كاملًا');
        dlBtn.style.marginTop = '6px';
        dlBtn.onclick = function () {
          try {
            var url = URL.createObjectURL(new Blob([m.download.text], { type: 'text/plain;charset=utf-8' }));
            var a = document.createElement('a'); a.href = url; a.download = m.download.name || 'apex-text.txt';
            document.body.append(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          } catch (e) { /* download unsupported */ }
        };
        wrap.append(dlBtn);
      }
      (m.media || []).forEach(function (it) { wrap.append(mediaEl(it)); });
      (m.mediaRejected || []).forEach(function (r) { wrap.append(el('div', 'zb-st', 'وسائط مرفوضة: ' + r)); });
      var st = { queued: '⏳ بالانتظار — محفوظة هنا وستُرسل تلقائيًا', sending: '⏳ جارٍ الإرسال…', sent: '✓ أُرسلت لصندوق البريد — بانتظار رد زولاي', awaiting: '✓ أُرسلت — بانتظار رد زولاي', replied: '✓ ردّ زولاي', answered: '✓ تم الرد', failed: '✖ فشل الإرسال — الرسالة محفوظة هنا، لم تضِع', unknown: '؟ غير مؤكد — افحص قبل إعادة الإرسال حتى لا تتكرر', needs_attention: '⚠ تحتاج انتباهك — الرسالة محفوظة هنا', local: 'تنبيه محلي' }[m.status] || m.status || '';
      wrap.append(el('div', 'zb-st', st));
      if (m.from === 'fariss' && m.envelope && ['failed', 'needs_attention', 'unknown', 'queued'].indexOf(m.status) >= 0) {
        var retryBtn = el('button', 'zb-btn zb-retry', m.status === 'unknown' ? 'فحص البريد ثم إعادة الإرسال' : m.status === 'queued' ? 'إرسال الآن' : 'إعادة الإرسال');
        retryBtn.type = 'button';
        retryBtn.onclick = function () { retryBtn.disabled = true; retryBtn.textContent = 'جارٍ…'; retryMessage(m.id).then(function () { renderMessages(); }); };
        wrap.append(retryBtn);
      }
      ui.list.append(wrap);
    });
    state.proposals.forEach(function (p) { ui.list.append(proposalCard(p)); });
    state.tasks.forEach(function (t) { ui.list.append(taskCard(t)); });
    state.readReqs.forEach(function (r) { ui.list.append(readReqCard(r)); });
    renderMediaSection();
    ui.body.scrollTop = ui.body.scrollHeight;
  }
  function proposalCard(p) {
    var card = el('div', 'zb-prop');
    var v = validateProposal(p.proposal, ymdOf(Date.now()));
    var titles = { create_cards: 'مقترح: بطاقات جديدة', create_exam: 'مقترح: امتحان جديد', set_plan: 'مقترح: خطة مذاكرة' };
    card.append(el('b', null, titles[p.proposal && p.proposal.type] || 'مقترح'));
    if (!v.ok) {
      card.append(el('div', 'zb-st', 'مرفوض: ' + v.reason));
    } else {
      var pre = el('pre', null, previewText(v));
      card.append(pre);
      var row = el('div', 'zb-row');
      var apply = el('button', 'zb-btn', 'طبّق');
      var drop = el('button', 'zb-btn ghost', 'تجاهل');
      apply.onclick = function () {
        apply.disabled = true;
        applyProposal(v).then(function (msg) {
          if (msg && msg.ok === false) {
            apply.disabled = false;
            addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', text: msg.reason || 'ألغيت التطبيق — لم يُكتب شيء.', status: 'local' });
            return;
          }
          p.status = 'applied'; bPut(p).catch(function () {});
          state.proposals = state.proposals.filter(function (x) { return x.id !== p.id; });
          addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'zolai', text: '✔ ' + (msg && msg.message ? msg.message : msg), status: 'answered' });
        }).catch(function (e) {
          apply.disabled = false;
          addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'zolai', text: 'فشل التطبيق: ' + (e && e.message || e), status: 'answered' });
        });
      };
      drop.onclick = function () {
        p.status = 'dropped'; bPut(p).catch(function () {});
        state.proposals = state.proposals.filter(function (x) { return x.id !== p.id; });
        renderMessages();
      };
      row.append(apply, drop); card.append(row);
    }
    return card;
  }
  /* ---- gemini_task cards + on-device execution ---- */
  function speakText(text, btn) {
    try {
      if (!('speechSynthesis' in window)) return;
      if (speechSynthesis.speaking) { speechSynthesis.cancel(); if (btn) btn.textContent = 'استمع'; return; }
      var u = new SpeechSynthesisUtterance(String(text || '').slice(0, 1500));
      u.lang = 'ar-EG'; u.rate = 0.98;
      if (btn) { btn.textContent = 'إيقاف'; u.onend = function () { btn.textContent = 'استمع'; }; u.onerror = u.onend; }
      speechSynthesis.speak(u);
    } catch (e) { /* device TTS unavailable: text remains readable */ }
  }
  function openKeySettings() { closePanel(); location.hash = '#/settings'; }
  function taskCard(rec) {
    var card = el('div', 'zb-prop');
    card.append(el('b', null, rec.from === 'zolai' ? 'مهمة لجيمني من زولاي' : 'مهمة جيمني'));
    card.append(el('div', 'zb-st', '«' + rec.task.title + '» · المطلوب: ' + (TASK_WANTS[rec.task.want] || rec.task.want) + ' · تُنفَّذ على هاتفك بمفاتيحك المحلية'));
    var pre = el('pre', null, clip(rec.task.prompt, 600));
    card.append(pre);
    var row = el('div', 'zb-row');
    if (rec.status === 'running') {
      var busy = el('button', 'zb-btn', 'جارٍ التنفيذ بجيمني المحلي…'); busy.disabled = true;
      row.append(busy);
    } else if (rec.status === 'failed') {
      card.append(el('div', 'zb-st', rec.error || 'فشل التنفيذ'));
      var retry = el('button', 'zb-btn', 'أعد المحاولة');
      retry.onclick = function () { executeTask(rec); };
      var setBtn = el('button', 'zb-btn ghost', 'افتح إعدادات المفاتيح');
      setBtn.onclick = openKeySettings;
      row.append(retry, setBtn);
    } else {
      var run = el('button', 'zb-btn', 'نفّذ بجيمني المحلي');
      run.onclick = function () { executeTask(rec); };
      var drop = el('button', 'zb-btn ghost', 'تجاهل');
      drop.onclick = function () {
        rec.status = 'done'; bPut(rec).catch(function () {});
        state.tasks = state.tasks.filter(function (x) { return x.id !== rec.id; });
        renderMessages();
      };
      row.append(run, drop);
    }
    card.append(row);
    return card;
  }
  function parseTaskResult(text) {
    var AI = resolveAI();
    if (AI && typeof AI.extractJson === 'function') {
      try { var r = AI.extractJson(text); if (r != null) return r; } catch (e) { /* fall through */ }
    }
    return salvageJson(text);
  }
  function executeTaskInner(rec) {
    rec.status = 'running'; rec.error = '';
    bPut(rec).catch(function () {});
    renderMessages();
    var by = rec.from === 'zolai' ? 'gemini-via-zolai' : 'gemini-local';
    var done = function () {
      rec.status = 'done'; bPut(rec).catch(function () {});
      state.tasks = state.tasks.filter(function (x) { return x.id !== rec.id; });
    };
    var fail = function (e) {
      rec.status = 'failed'; rec.error = geminiCause(e);
      bPut(rec).catch(function () {});
      renderMessages();
    };
    if (rec.task.want === 'transcribe') {
      if (state.dataSaver) {
        done();
        createJob('transcribe_recording', { recordingId: rec.task.recordingId, title: rec.task.title }, rec.from);
        addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: 'أُضيفت مهمة التفريغ إلى قائمة المعالجة (وضع توفير البيانات).', status: 'answered' });
        renderMessages();
        return;
      }
      transcribeRecordingById(rec.task.recordingId).then(function (tr) {
        done();
        addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by,
          text: 'تم تفريغ «' + (tr ? tr.title : rec.task.title) + '» وحُفظ النص مع التسجيل:\n' + clip(tr ? tr.text : '', 4000), status: 'answered', audio: true });
        renderMessages();
      }).catch(fail);
      return;
    }
    if (rec.task.want === 'translate') {
      if (state.dataSaver && (rec.task.fileId || byteLen(rec.task.prompt || '') > 30000)) {
        done();
        createJob(rec.task.fileId ? 'translate_file' : 'translate_text',
          { fileId: rec.task.fileId, prompt: rec.task.prompt, dir: rec.task.dir, title: rec.task.title }, rec.from);
        addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: 'أُضيفت مهمة الترجمة إلى قائمة المعالجة (وضع توفير البيانات).', status: 'answered' });
        renderMessages();
        return;
      }
      translateText(rec.task.prompt, rec.task.dir).then(function (tr) {
        done();
        addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: clip(tr, 6000), status: 'answered',
          saveCard: { front: clip(rec.task.prompt, 300), back: clip(tr, 600) } });
        renderMessages();
      }).catch(fail);
      return;
    }
    if (rec.task.want === 'summarize') {
      if (state.dataSaver) {
        done();
        createJob('summarize_file', { fileId: rec.task.fileId, title: rec.task.title }, rec.from);
        addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: 'أُضيفت مهمة التلخيص إلى قائمة المعالجة (وضع توفير البيانات).', status: 'answered' });
        renderMessages();
        return;
      }
      summarizeFile(rec.task.fileId).then(function (r) {
        done();
        addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by,
          text: 'ملخص «' + r.file.title + '»:\n' + r.summary, status: 'answered', cardsFromText: r.summary });
        renderMessages();
      }).catch(fail);
      return;
    }
    runGeminiTask(rec.task).then(function (text) {
      done();
      var want = rec.task.want;
      if (want === 'cards' || want === 'exam' || want === 'questions') {
        var conv = taskResultToProposal(want, parseTaskResult(text), rec.task.title);
        if (conv.ok) {
          addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: 'نفّذ جيمني «' + rec.task.title + '» — راجع المقترح بالأسفل واضغط «طبّق».', status: 'answered' });
          ingestProposals([conv.proposal]);
        } else {
          addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: 'نتيجة جيمني («' + rec.task.title + '») — رفضتها بوابة زولاي ولم تُعرض خامًا: ' + conv.reason, status: 'answered' });
        }
      } else if (want === 'audio_script') {
        addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: clip(text, 4000), status: 'answered', audio: true });
      } else {
        addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: by, text: clip(text, 6000), status: 'answered' });
      }
      renderMessages();
    }).catch(fail);
  }
  function executeTask(rec) {
    if (!rec || !rec.task) return Promise.reject(new Error('مهمة غير صالحة'));
    return dedupe.run('execute:' + rec.id, function () {
      registerTask({ id: rec.id, text: rec.task.title || rec.task.prompt, want: rec.task.want },
        { source: rec.from || 'fariss', type: rec.task.want });
      moveTaskTo(taskRegistry[rec.id], 'executing');
      var beforeStatus = rec.status;
      executeTaskInner(rec);
      /* executeTaskInner is callback-driven; poll its durable status for registry completion. */
      return new Promise(function (resolve) {
        var started = Date.now();
        var timer = setInterval(function () {
          if (rec.status === 'done') { clearInterval(timer); completeTaskFor({ replyTo: rec.id }); resolve({ ok: true }); }
          else if (rec.status === 'failed') { clearInterval(timer); failTask(rec.id, rec.error); resolve({ ok: false, error: rec.error }); }
          else if (Date.now() - started > 15 * 60 * 1000) { clearInterval(timer); resolve({ ok: false, error: 'timeout' }); }
        }, 50);
      });
    });
  }
  /* ---- Zolai read requests (Fariss approves each read) ---- */
  var READ_LABELS = { get_files: 'قائمة الملفات', get_recordings: 'قائمة التسجيلات' };
  function readToolLabel(t) {
    if (t.indexOf('get_file_text:') === 0) return 'نص ملف (' + t.slice(14) + ')';
    if (t.indexOf('get_transcript:') === 0) return 'تفريغ تسجيل (' + t.slice(15) + ')';
    return READ_LABELS[t] || t;
  }
  function readReqCard(rec) {
    var card = el('div', 'zb-prop');
    card.append(el('b', null, 'زولاي يطلب قراءة: ' + rec.tools.map(readToolLabel).join('، ')));
    card.append(el('div', 'zb-st', 'عندك صلاحية كاملة — أنت تقرر ما يُرسل. البيانات تُرسل في مغلف واحد (حتى 60KB).'));
    var row = el('div', 'zb-row');
    var send = el('button', 'zb-btn', 'إرسال');
    send.onclick = function () {
      if (!assertApproval('read_file_text', null, 'إرسال البيانات المطلوبة إلى زولاي؟ ' + rec.tools.map(readToolLabel).join('، '))) return;
      if (!assertApproval('send_external', { approved: true })) return;
      send.disabled = true; send.textContent = 'جارٍ تجهيز البيانات…';
      dedupe.run('read-send:' + rec.id, function () { return runReadTools(rec.tools); }).then(function (data) {
        if (data && data.deduped) { send.disabled = false; send.textContent = 'إرسال'; return; }
        var env = buildEnvelope('نتائج القراءة المطلوبة من زولاي', { readResult: data }, []);
        env.type = 'read_result';
        var kb = Math.max(1, Math.round(byteLen(JSON.stringify(env)) / 1024));
        addMsg({ id: env.id, kind: 'msg', ts: env.ts, from: 'fariss', text: 'أرسلت البيانات المطلوبة لزولاي (' + kb + 'KB): ' + rec.tools.map(readToolLabel).join('، '), status: 'queued', envelope: env });
        rec.status = 'sent'; bPut(rec).catch(function () {});
        state.readReqs = state.readReqs.filter(function (x) { return x.id !== rec.id; });
        deliver(env, { approved: true }); // user clicked send (T5 explicit approval); v5.205: attempt, failure queues honestly
        renderMessages();
      }).catch(function (e) {
        send.disabled = false; send.textContent = 'إرسال';
        addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'gemini-local', text: 'تعذّر تجهيز البيانات: ' + (e && e.message || e), status: 'local' });
      });
    };
    var deny = el('button', 'zb-btn ghost', 'رفض');
    deny.onclick = function () {
      rec.status = 'denied'; bPut(rec).catch(function () {});
      state.readReqs = state.readReqs.filter(function (x) { return x.id !== rec.id; });
      addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'fariss', text: 'رفضت طلب قراءة زولاي: ' + rec.tools.map(readToolLabel).join('، '), status: 'answered' });
      renderMessages();
    };
    row.append(send, deny);
    card.append(row);
    return card;
  }
  /* ---- sharing ctx («مشاركة مع زولاي») ---- */
  function buildCtx() {
    var sh = state.share || {};
    var parts = [];
    var ctx = {};
    if (sh.summary) parts.push(APEX.snapshot().then(function (s) { ctx.snapshot = s; }).catch(function () {}));
    if (sh.files) parts.push(APEX.get_files({}).then(function (r) { ctx.files = r; }).catch(function () {}));
    if (sh.fileText && sh.fileId) parts.push(APEX.get_file_text(sh.fileId, 2000).then(function (r) { if (r) ctx.fileText = { id: r.id, title: r.title, excerpt: r.text }; }).catch(function () {}));
    if (sh.recordings) parts.push(APEX.get_recordings().then(function (r) { ctx.recordings = r; }).catch(function () {}));
    if (sh.transcript && sh.recordingId) parts.push(APEX.get_recording_transcript(sh.recordingId).then(function (r) { if (r) ctx.transcript = { id: r.id, title: r.title, text: clip(r.text, 4000) }; }).catch(function () {}));
    return Promise.all(parts).then(function () {
      return Object.keys(ctx).length ? shapeCtx(ctx) : null;
    });
  }
  function refreshShareSize() {
    if (!ui.shareSize) return;
    buildCtx().then(function (ctx) {
      var kb = ctx ? Math.max(1, Math.round(byteLen(JSON.stringify(ctx)) / 1024)) : 0;
      ui.shareSize.textContent = 'حجم المرفق مع رسالتك: ' + kb + 'KB' + (ctx && byteLen(JSON.stringify(ctx)) > 1500 ? ' (سيُنسخ للحافظة)' : '');
    }).catch(function () {});
  }
  function runDirectGemini() {
    var text = (ui.input.value || '').trim();
    if (!text) { emptyInputNote('نفّذ بجيمني'); return; }
    return dedupe.run('direct:' + hashText(text + '|' + state.want.join(',')), function () {
    ui.input.value = '';
    var want = state.want.indexOf('cards') >= 0 ? 'cards'
      : (state.want.indexOf('exam') >= 0 || state.want.indexOf('questions') >= 0) ? 'exam'
      : state.want.indexOf('audio') >= 0 ? 'audio_script' : 'explanation';
    addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'fariss', text: text, status: 'answered' });
    var rec = { id: uid('gtask'), kind: 'gtask', ts: Date.now(), status: 'pending', from: 'fariss',
      task: { title: 'مهمة من فارس', prompt: text, want: want, system: '' } };
    state.tasks.push(rec); bPut(rec).catch(function () {});
    return executeTask(rec);
    });
  }
  function previewText(v) {
    if (v.type === 'create_cards') {
      return 'المجموعة: ' + v.data.deck + ' — ' + v.data.cards.length + ' بطاقة' + (v.data.trimmed ? ' (قُصّت إلى 50)' : '') + (v.data.dropped ? ' — حُذفت ' + v.data.dropped + ' ناقصة' : '') +
        '\n' + v.data.cards.slice(0, 5).map(function (c) { return '• ' + c.front + ' ← ' + c.back; }).join('\n');
    }
    if (v.type === 'create_exam') {
      return '«' + v.data.title + '» — ' + v.data.items.length + ' سؤالًا\n' + v.data.items.slice(0, 3).map(function (q, i) { return (i + 1) + '. ' + q.text; }).join('\n');
    }
    return v.data.days.map(function (d) { return d.date + ': ' + d.blocks.map(function (b) { return PLAN_TYPES[b.type] + ' ' + b.min + 'د' + (b.topic ? ' (' + b.topic + ')' : ''); }).join('، '); }).join('\n');
  }

  function renderReport() {
    if (!ui.report) return;
    Promise.all([APEX.snapshot(), appDb().then(function (db) {
      return Promise.all([storeAll(db, 'tasks'), storeAll(db, 'reviews')]).then(function (r) { return { tasks: r[0], reviews: r[1] }; });
    })]).then(function (r) {
      var snap = r[0], d = r[1];
      var TL2 = ((typeof window !== 'undefined' && window.ApexTeacherLocal) || null);
      var lines;
      if (TL2 && TL2.buildDailyReport) {
        // T2: fixed report — no whiteboard line (owner-deleted), no invented weak topic
        var rawSnap = { due: snap.due, dueTop: snap.dueTop || [], weak: (snap.weak || []).map(function (w) { return { topic: w.topic, acc: (w.acc || 0) / 100, n: w.n || 0 }; }), mistakes: snap.mistakes || [], stats7: snap.stats7 || {}, nextExam: snap.nextExam || null };
        lines = TL2.buildDailyReport({ snapshot: rawSnap, tasks: d.tasks, reviews: d.reviews }, Date.now()).lines;
      } else {
        var now = Date.now(), yest = ymdOf(now - DAY);
        var estMin = Math.max(1, Math.round(snap.due * 0.4));
        var yTasks = d.tasks.filter(function (k) { return k.date === yest; });
        var yDone = yTasks.filter(function (k) { return k.done; }).length;
        var yRevs = d.reviews.filter(function (x) { return ymdOf(x.ts) === yest; }).length;
        lines = [];
        lines.push('📋 تقرير اليوم');
        lines.push('بطاقات مستحقة: ' + snap.due + ' (≈' + estMin + ' دقيقة)');
        lines.push('أمس: مهام ' + yDone + '/' + yTasks.length + ' · مراجعات ' + yRevs);
        lines.push('أضعف المواضيع: ' + (snap.weak.length ? snap.weak.map(function (w) { return w.topic + ' ' + w.acc + '%'; }).join(' · ') : 'لا بيانات كافية بعد'));
        lines.push(snap.nextExam ? ('الامتحان القادم: ' + snap.nextExam.title + ' — بعد ' + snap.nextExam.days + ' يوم (' + snap.nextExam.date + ')') : 'لم يُضبط تاريخ امتحان في المخطط بعد');
        lines.push('خطة اليوم: مراجعة المستحقة ' + estMin + 'د · درس موجّه أو قراءة مركزة ٢٠د');
      }
      ui.report.textContent = '';
      lines.forEach(function (l, i) { var p = el(i === 0 ? 'b' : 'div', null, l); ui.report.append(p); });
      var btn = el('button', 'zb-btn', 'ابدأ المراجعة');
      btn.style.marginTop = '8px';
      btn.onclick = function () { closePanel(); location.hash = '#/flashcards'; };
      ui.report.append(btn);
    }).catch(function () { ui.report.textContent = 'تعذّر بناء التقرير المحلي الآن.'; });
  }

  function envelopeHasSecret(env) {
    var raw = '';
    try { raw = JSON.stringify(env || {}); } catch (e) { return true; }
    if (state.mailboxToken && state.mailboxToken.length > 8 && raw.indexOf(state.mailboxToken) >= 0) return true;
    return /github_pat_[A-Za-z0-9_]{10,}|ghp_[A-Za-z0-9]{10,}|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9_-]{20,}|Bearer\s+[A-Za-z0-9_.-]{10,}/.test(raw);
  }
  function mailboxErrorText(e) {
    var st = e && e.status;
    if (e && e.code === 'too-large') return 'الرسالة أكبر من حد صندوق البريد — قلّل المرفقات. الرسالة محفوظة داخل APEX ولم تُرسل.';
    if (e && e.unknown) return 'انقطع الاتصال بعد بدء إنشاء رسالة البريد، فالحالة غير مؤكدة. لن نعيد الإرسال قبل فحص صندوق البريد بنفس معرّف الرسالة حتى لا تتكرر.';
    if (st === 401) return 'توكن صندوق البريد مرفوض (401): غالبًا انتهى أو أُلغي أو نُسخ ناقصًا. أعد إنشاءه والصقه واحفظه في لوحة زولاي.';
    if (st === 403) return 'GitHub رفض الوصول (403): تحقق أن التوكن لمستودع apex-mailbox وحده وبصلاحيتي Issues وContents (Read and write)، أو انتظر إن كان حدّ معدل مؤقتًا.';
    if (st === 404) return 'مستودع صندوق البريد غير ظاهر للتوكن (404): تحقق من الاسم farissvip000-a11y/apex-mailbox وأن التوكن مختار لهذا المستودع وحده.';
    if (st === 410) return 'صندوق البريد أو Issues لم يعد متاحًا (410): تحقق أن المستودع موجود وIssues مفعّلة.';
    if (st === 422) return 'GitHub رفض محتوى الرسالة (422): الرسالة محفوظة وتحتاج تقليل المرفقات أو تعديلها قبل إعادة المحاولة.';
    if (st === 429) return 'حدّ معدل GitHub مؤقت (429): الرسالة محفوظة بالانتظار وستُعاد لاحقًا دون فتح أي صفحة.';
    return 'تعذّر إرسال بريد زولاي الآن — الرسالة محفوظة داخل APEX وستُعاد تلقائيًا. تحقق من النت ومستودع البريد والتوكن المحلي (Issues فقط).';
  }
  function deliver(env, options) {
    // T5: external send needs explicit approval from the user's own click;
    // background/other callers without it are blocked, never auto-approved.
    if (!(options && options.approved === true)) {
      addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', text: 'أوقفت الإرسال: الإرسال الخارجي يحتاج نقرتك الصريحة. الرسالة محفوظة داخل APEX ولم تُرسل.', status: 'local' });
      return Promise.resolve('blocked');
    }
    if (!assertApproval('send_external', options)) return Promise.resolve('blocked');
    return dedupe.run('deliver:' + env.id, function () { return deliverInner(env); });
  }
  function deliverInner(env) {
    if (envelopeHasSecret(env)) {
      setStatus(env.id, 'needs_attention');
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'أوقفت الإرسال: وجدت شكل سر/توكن داخل الرسالة أو مرفقاتها. احذفه من النص ثم أعد الإرسال؛ لم يخرج شيء من APEX.',status:'local'});
      return Promise.resolve('needs_attention');
    }
    if (mailboxConfigured()) {
      setStatus(env.id, 'sending');
      return mailboxSend(env).then(function(r){
        var m=state.messages.filter(function(x){return x.id===env.id;})[0];
        if(m&&r&&r.ref){m.transportRef=r.ref;m.transport='github-issues';bPut(m).catch(function(){});}
        setStatus(env.id,'sent'); startMailboxPoll(); return 'mailbox'; })
      .catch(function(e){
        var st=e&&e.status;
        var status=(e&&e.unknown)?'unknown':((e&&e.code==='too-large')||st===422?'failed':([401,403,404,410].indexOf(st)>=0?'needs_attention':'queued'));
        setStatus(env.id,status);
        addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:mailboxErrorText(e),status:'local'});
        if (status==='needs_attention') showMailboxSetup();
        return status; });
    }
    // Primary send NEVER opens WhatsApp or a visible GitHub page. Without a
    // configured mailbox it stays queued in APEX and asks for the token here.
    setStatus(env.id, 'queued');
    if (state.mailboxToken && !window.ApexZolaiTransport) { // v5.205: token saved but transport script failed — don't blame setup
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'الرسالة محفوظة بالانتظار داخل APEX. التوكن محفوظ، لكن وحدة نقل زولاي لم تُحمّل بعد — أعد فتح APEX أو اضغط زر زولاي لإعادة التحميل، وستُرسل تلقائيًا.',status:'local'});
      return Promise.resolve('queued');
    }
    showMailboxSetup();
    addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'الرسالة محفوظة بالانتظار داخل APEX ولم تُرسل بعد. صندوق بريد زولاي غير مهيأ: افتح «الإعدادات» في لوحة زولاي هذه، الصق توكن صندوق البريد ثم اضغط «حفظ البريد». بعد الحفظ تُرسل الرسائل المنتظرة تلقائيًا عبر API صامت دون فتح واتساب أو GitHub.',status:'local'});
    return Promise.resolve('queued');
  }
  function showMailboxSetup() {
    if (ui.setBox) ui.setBox.classList.add('open');
    if (ui.mbRepo && !ui.mbRepo.value.trim()) ui.mbRepo.value = state.mailboxRepo || 'farissvip000-a11y/apex-mailbox';
    if (ui.mbTok && ui.panel && ui.panel.classList.contains('open')) {
      try { ui.mbTok.focus({ preventScroll: false }); } catch (e) { try { ui.mbTok.focus(); } catch (e2) {} }
    }
  }
  // Explicit fallback ONLY: user must tap its separate button. Primary send
  // and mailbox API delivery never call this.
  function openChatFallback() {
    if (!assertApproval('send_external', { approved: true })) return Promise.resolve('blocked');
    var queued = state.messages.filter(function (m) { return m.from === 'fariss' && (m.status === 'failed' || m.status === 'needs_attention') && m.envelope; }).pop();
    if (!queued) return Promise.resolve('unavailable');
    var text = envelopeToWhatsAppText(queued.envelope);
    var opened = null; /* v5.315 Fariss: no button leaves APEX — copy only */
    var copied = (navigator.clipboard && navigator.clipboard.writeText)
      ? navigator.clipboard.writeText(text).catch(function () {})
      : Promise.resolve();
    return copied.then(function () {
      if (queued && opened) setStatus(queued.id, 'sent');
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'نسخت الرسالة الفاشلة هنا داخل APEX دون مغادرة التطبيق. أعد الإرسال من اللوحة بعد إصلاح صندوق البريد.',status:'local'});
      return 'fallback';
    });
  }
  function flushOutbox() {
    if (!mailboxConfigured()) return Promise.resolve(0); // v5.205: no onLine gate (it can lie); never auto-open WhatsApp fallback
    return dedupe.run('flush-outbox', function () {
      var queued = state.messages.filter(function (m) { return m.status === 'queued' && m.envelope; }); // unknown: read-only check via poll, never auto-resend
      var chain = Promise.resolve();
      queued.forEach(function (m) { chain = chain.then(function () { return deliver(m.envelope, { approved: true }); }); });
      return chain.then(function () { return queued.length; });
    }).then(function (r) { return r && r.deduped ? 0 : r; });
  }
  function retryMessage(id) {
    var m = state.messages.filter(function (x) { return x.id === id; })[0];
    if (!m || !m.envelope) { addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'system', text: 'لا توجد نسخة قابلة لإعادة الإرسال من هذه الرسالة — انسخ نصها وأرسله من جديد.', status: 'local' }); return Promise.resolve(null); }
    if (!mailboxConfigured()) {
      addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'system', text: 'صندوق بريد زولاي غير مهيأ بعد، فالرسالة باقية محفوظة بالانتظار هنا. احفظ التوكن في «الإعدادات» وستُرسل تلقائيًا.', status: 'local' });
      showMailboxSetup(); return Promise.resolve(null);
    }
    var attempt = function () { return deliver(m.envelope, { approved: true }); };
    if (m.status === 'unknown') {
      // Never blind-resend an unknown send (duplicate risk): poll first;
      // only if the mailbox has no trace do we send again.
      return pollMailbox().catch(function () { return 0; }).then(function () {
        var now = state.messages.filter(function (x) { return x.id === id; })[0];
        if (now && (now.status === 'sent' || now.status === 'replied' || now.transportRef)) {
          addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'system', text: 'وجدت الرسالة في صندوق البريد أصلًا — لم أكرر إرسالها.', status: 'local' });
          return 'already-sent';
        }
        return attempt();
      });
    }
    return attempt();
  }
  function emptyInputNote(what) {
    addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'system', text: 'اكتب رسالتك أولًا في خانة الكتابة أسفل الشاشة، ثم اضغط «' + what + '».', status: 'local' });
    if (ui.input) try { ui.input.focus(); } catch (e) { /* ignore */ }
  }
  function sendToZolai() {
    var text = (ui.input.value || '').trim();
    if (!text) { emptyInputNote('إرسال'); return Promise.resolve(null); }
    var textHash = hashText(text + '|' + state.want.join(','));
    var recent = state.messages.filter(function (m) { return m.from === 'fariss' && m.textHash === textHash && ['queued','sending','unknown','sent'].indexOf(m.status) >= 0 && Date.now() - m.ts < 120000; }).pop();
    if (recent) {
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'هذه الرسالة نفسها محفوظة/قيد الإرسال بالفعل، فلم أكررها.',status:'local'});
      return Promise.resolve(null);
    }
    return dedupe.run('send-zolai:' + textHash, function () {
      ui.input.value = '';
      return buildCtx().catch(function () { return null; }).then(function (ctx) {
        var env = buildEnvelope(text, ctx, state.want);
        registerTask(env, { source: 'fariss', type: 'external', sharesData: !!ctx });
        var rec = { id: env.id, kind: 'msg', ts: env.ts, from: 'fariss', text: text, textHash: textHash, status: 'queued', envelope: env };
        addMsg(rec);
        return deliver(env, { approved: true }).then(function () { return env; }); // v5.205: attempt even if onLine says false; failure stays queued
      });
    });
  }
  function askLocal() {
    var text = (ui.input.value || '').trim();
    if (!text) { emptyInputNote('جيمني المحلي'); return Promise.resolve(null); }
    return dedupe.run('ask-local:' + hashText(text), function () {
    ui.input.value = '';
    var taskId = uid('ztask');
    registerTask({ id: taskId, text: text, want: 'explanation' }, { source: 'fariss', type: 'explanation' });
    moveTaskTo(taskRegistry[taskId], 'executing');
    addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'fariss', text: text, status: 'answered' });
    var wait = { id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'gemini-via-zolai', text: '…ينفّذ مساعد جيمني المحلي بتوجيه زولاي', status: 'local' };
    addMsg(wait);
    return localAsk(text).then(function (reply) {
      completeTaskFor({ replyTo: taskId });
      var env = extractEnvelope(reply);
      var clean = reply.replace(/⟦APEX⟧\{[\s\S]*$/, '').trim();
      wait.text = clean || (env && env.text) || reply;
      var mv = validateMediaList(env && env.media, location.href);
      wait.media = mv.items; wait.mediaRejected = mv.rejected;
      bPut(wait).catch(function () {});
      if (env && Array.isArray(env.proposals)) ingestProposals(env.proposals);
      renderMessages();
    }).catch(function (e) {
      failTask(taskId, e);
      wait.text = 'تعذّر الرد المحلي: ' + (e && e.message || e) + '\nيمكنك إرسال السؤال لزولاي بدلًا من ذلك.';
      bPut(wait).catch(function () {}); renderMessages();
    });
    });
  }
  function ingestProposals(list) {
    var added = [];
    (list || []).slice(0, 5).forEach(function (p) {
      var fp = proposalFingerprint(p);
      if (state.proposals.some(function (x) { return x.fingerprint === fp || proposalFingerprint(x.proposal) === fp; })) return;
      var rec = { id: uid('prop'), kind: 'proposal', ts: Date.now(), status: 'pending', proposal: p, fingerprint: fp };
      state.proposals.push(rec); bPut(rec).catch(function () {}); added.push(rec);
    });
    return added;
  }
  function importReplyText(raw) {
    return dedupe.run('import:' + hashText(String(raw || '')), function () { return importReplyTextInner(raw); });
  }
  function importReplyTextInner(raw) {
    if (!assertApproval('import_data', { approved: true })) return null;
    if (String(raw || '').length > 250000) {
      addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'system', text: 'تعذّر استيراد الرد: الرد أكبر من الحد الآمن.', status: 'local' });
      return null;
    }
    var env = extractEnvelope(raw);
    var err = validateEnvelope(env);
    if (err) { addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'system', text: 'تعذّر استيراد الرد: ' + err, status: 'local' }); return; }
    var mv = validateMediaList(env.media, location.href);
    var rec = { id: uid('msg'), kind: 'msg', ts: Date.now(), from: env.from === 'local' ? 'local' : 'zolai',
      by: env.by || (env.from === 'local' ? 'gemini-via-zolai' : 'zolai'),
      text: env.text || '', status: 'answered', media: mv.items, mediaRejected: mv.rejected };
    addMsg(rec);
    if (env.gemini_task != null) {
      var tv = validateGeminiTask(env.gemini_task);
      if (tv.ok) {
        var trec = { id: uid('gtask'), kind: 'gtask', ts: Date.now(), status: 'pending', from: 'zolai', task: tv.data };
        state.tasks.push(trec); bPut(trec).catch(function () {});
      }
    }
    if (env.read_request != null) {
      var rv = validateReadRequest(env.read_request);
      if (rv.ok) {
        var rrec = { id: uid('rreq'), kind: 'readreq', ts: Date.now(), status: 'pending', tools: rv.data.tools };
        state.readReqs.push(rrec); bPut(rrec).catch(function () {});
      }
    }
    ingestProposals(env.proposals || []);
    completeTaskFor(env);
    var last = state.messages.filter(function (m) { return m.from === 'fariss' && m.status === 'sent'; }).pop();
    if (last) setStatus(last.id, 'answered');
    renderMessages();
    onVoiceReply(rec);
  }
  function importReply() {
    var pasted = (ui.importBox.value || '').trim();
    if (pasted) { ui.importBox.value = ''; importReplyText(pasted); return; }
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function (t) {
        if (t && t.indexOf('⟦APEX⟧') >= 0) importReplyText(t);
        else addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'system', text: 'الحافظة لا تحتوي رد ⟦APEX⟧ — الصق الرد في خانة الاستيراد.', status: 'local' });
      }).catch(function () { addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'system', text: 'تعذّرت قراءة الحافظة — الصق الرد يدويًا.', status: 'local' }); });
    }
  }

  /* ---- voice mode: live conversation with ZOLAI (primary) ----
     Mic -> on-device transcription (Gemini key pool via gemFetch, or
     device speech recognition fallback) -> bridge envelope
     want:["voice_reply"] + snapshot -> Zolai reply (Phase 1 import /
     Phase 2 mailbox poll 20s) -> auto-play audio media or device TTS
     -> resume listening when «استمرار المحادثة» is on.
     Honest timing: Zolai replies in seconds-to-minutes, not a phone call.
     Secondary engine: Gemini (APEX Live stage when available, else the
     record->transcribe->Gemini->TTS loop), labeled «بتوجيه زولاي». */
  var voice = { open: false, state: 'idle', engine: 'zolai', continuous: true, pollTimer: null, lastPlayedId: null, audio: null, els: {} };
  var recorder = { active: false, mr: null, sr: null, stream: null, chunks: [], onText: null, onErr: null };
  function hasGeminiKeys() {
    var AI = resolveAI();
    try { if (AI && AI.gemKeyList && AI.getKey) return AI.gemKeyList(AI.getKey('gemini')).length > 0; } catch (e) { /* fall through */ }
    try { return !!(window.ApexKeyPolicy && window.ApexKeyPolicy.getGeminiKey() || '').trim(); } catch (e) { return false; }
  }
  function blobToB64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result || '').split(',')[1] || ''); };
      fr.onerror = function () { rej(fr.error); };
      fr.readAsDataURL(blob);
    });
  }
  function transcribeBlob(blob) {
    var AI = resolveAI();
    if (!AI || typeof AI.gemFetch !== 'function' || !hasGeminiKeys()) {
      var e0 = new Error('لا مفتاح Gemini محفوظ للتفريغ الصوتي. أضفه من إعدادات المفاتيح — يبقى على هاتفك فقط.'); e0.gemClass = 'nokey';
      return Promise.reject(e0);
    }
    var rawKeys = AI.getKey('gemini');
    var model = geminiModel();
    try { model = AI.getModel('gemini') || model; } catch (e) { /* default */ }
    var mime = (blob.type || 'audio/webm').split(';')[0];
    return blobToB64(blob).then(function (b64) {
      var body = { contents: [{ role: 'user', parts: [
        { inlineData: { mimeType: mime, data: b64 } },
        { text: 'فرّغ الكلام في هذا التسجيل الصوتي نصًا فقط، دون أي شرح أو مقدمات. الكلام بالعربية غالبًا؛ أبقِ المصطلحات الطبية بالإنجليزية كما هي.' }
      ] }], generationConfig: { maxOutputTokens: 2048 } };
      var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
      return AI.gemFetch(rawKeys, function (k) {
        return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body) });
      }, {}).then(function (res) { return res.json(); }).then(function (j) {
        var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
        var text = parts.filter(function (p) { return p.text; }).map(function (p) { return p.text; }).join('').trim();
        if (!text) throw new Error('لم يُسمع كلام واضح في التسجيل — حاول مجددًا قرب الميكروفون.');
        return acceptGeminiText(text, 'explanation').trim();
      });
    });
  }
  function startRecord(onText, onErr) {
    recorder.onText = onText; recorder.onErr = onErr;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!hasGeminiKeys() && SR) {
      try {
        var sr = new SR();
        sr.lang = 'ar-EG'; sr.interimResults = false; sr.maxAlternatives = 1;
        recorder.sr = sr; recorder.active = true;
        sr.onresult = function (e) {
          recorder.active = false;
          var t = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript : '';
          if (t && t.trim()) onText(t.trim()); else onErr(new Error('لم يُسمع كلام واضح — حاول مجددًا.'));
        };
        sr.onerror = function () { recorder.active = false; onErr(new Error('تعذّر التعرّف الصوتي في المتصفح. أضف مفتاح Gemini من الإعدادات أو اكتب رسالتك.')); };
        sr.onend = function () { recorder.active = false; };
        sr.start();
        return;
      } catch (e) { /* fall through to MediaRecorder */ }
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      onErr(new Error('هذا المتصفح لا يسمح بالميكروفون هنا. افتح التطبيق من رابط https أو ثبّته من Chrome.'));
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      recorder.stream = stream; recorder.chunks = []; recorder.active = true;
      var mr = new MediaRecorder(stream);
      recorder.mr = mr;
      mr.ondataavailable = function (e) { if (e.data && e.data.size) recorder.chunks.push(e.data); };
      mr.onstop = function () {
        recorder.active = false;
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* ignore */ }
        var blob = new Blob(recorder.chunks, { type: mr.mimeType || 'audio/webm' });
        transcribeBlob(blob).then(onText, onErr);
      };
      mr.start();
    }).catch(function () {
      recorder.active = false;
      onErr(new Error('تعذّر الوصول للميكروفون. اسمح للمتصفح باستخدام الميكروفون من إعدادات الموقع ثم حاول مجددًا.'));
    });
  }
  function stopRecord() {
    if (recorder.sr) { try { recorder.sr.stop(); } catch (e) { /* ignore */ } }
    if (recorder.mr && recorder.mr.state !== 'inactive') { try { recorder.mr.stop(); } catch (e) { /* ignore */ } }
  }
  function mailboxRepoNorm() { var T=window.ApexZolaiTransport; return T?T.normRepo(state.mailboxRepo):''; }
  function zolaiTransport(){
    var T=window.ApexZolaiTransport; if(!T) return null;
    var tr=T.createTransport();
    tr.register(T.createGitHubIssuesAdapter({repo:state.mailboxRepo,token:state.mailboxToken}));
    tr.use('github-issues');
    return tr;
  }
  function mailboxConfigured() { var tr=zolaiTransport(); return !!(tr&&tr.configured()); }
  function mailboxSend(env){
    var tr=zolaiTransport();
    if(!tr||!tr.configured()) return Promise.reject(new Error('mailbox-not-configured'));
    return tr.send(env);
  }
  function importInertReply(reply){
    if(!reply||(!reply.text&&!(reply.media&&reply.media.length))) return null;
    var key=reply.commentId?('c'+reply.commentId):(reply.replyTo+':'+hashText(reply.text||''));
    if(state.seenReplies.indexOf(key)>=0) return null;
    if(state.messages.some(function(m){return m.from==='zolai'&&m.replyTo===reply.replyTo&&m.text===reply.text&&((m.media||[]).length===((reply.media||[]).length));})) return null;
    state.seenReplies.push(key); if(state.seenReplies.length>300) state.seenReplies=state.seenReplies.slice(-300);
    // v5.301: mailbox media replies render as downloadable files in the
    // panel + «وسائطي» (strict URL allowlist re-checked here).
    var mv=validateMediaList(reply.media, location.href);
    var rec={id:uid('msg'),kind:'msg',ts:Date.now(),from:'zolai',by:'zolai',text:reply.text||'',status:'answered',inert:true,replyTo:reply.replyTo,media:mv.items,mediaRejected:mv.rejected};
    addMsg(rec);
    if (!(ui.panel && ui.panel.classList.contains('open'))) { state.unreadReplies = (state.unreadReplies || 0) + 1; saveMeta(); updateBadge(); } // v5.205: reply while panel closed was invisible
    var orig=state.messages.filter(function(m){return m.id===reply.replyTo;})[0];
    if(orig) setStatus(orig.id,'replied');
    completeTaskFor({replyTo:reply.replyTo});
    saveMeta(); renderMessages(); onVoiceReply(rec);
    return rec;
  }
  function testMailboxConnection(repo, token) {
    var T=window.ApexZolaiTransport; if(!T) return Promise.reject(new Error('no-transport'));
    var tr=T.createTransport();
    tr.register(T.createGitHubIssuesAdapter({repo:repo||state.mailboxRepo,token:String(token||state.mailboxToken||'').replace(/\s+/g,'')}));
    tr.use('github-issues');
    return tr.testConnection();
  }
  function pollMailbox() { return dedupe.run('poll-mailbox', pollMailboxInner).then(function (r) { return r && r.deduped ? 0 : r; }); }
  function pollMailboxInner() {
    var tr=zolaiTransport();
    if (!tr||!tr.configured()) return Promise.resolve(0); // v5.205: no onLine gate
    // v5.301: also re-check the most recent replied threads so a follow-up
    // media reply on the same issue still arrives (dedupe by commentId).
    var pending=state.messages.filter(function(m){return m.from==='fariss'&&
        (m.status==='awaiting'||m.status==='sent'||m.status==='unknown'||!!m.transportRef);})
      .slice().reverse().slice(0,8)
      .map(function(m){return {id:m.id,ref:m.transportRef||null};});
    if(!pending.length) { stopMailboxPoll(); state.lastSyncAt = Date.now(); state.lastSyncNote = 'لا رسالة معلقة للفحص'; saveMeta(); paintMailboxStatus(); return Promise.resolve(0); }
    return tr.poll(pending).then(function(replies){
      var n=0;
      if (replies && replies.diagnostics) { state.lastMailboxDiag = Object.assign({ ts: Date.now() }, replies.diagnostics); saveMeta(); }
      (replies||[]).forEach(function(r){ if(importInertReply(r)) n++; });
      ((replies && replies.rejected) || []).forEach(function(rj){
        var key='rej'+(rj.commentId||rj.ref+':'+rj.expectId);
        if (state.seenReplies.indexOf(key)>=0) return;
        state.seenReplies.push(key); saveMeta();
        addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',status:'needs_attention',
          text:'رد بريد يحتاج مراجعة: وُجدت علامة رد زولاي في تعليق لكن معرّف الرسالة أو النص لم يطابق العقد، فلم يُسقط ولم يُعرض كنص موثوق. أعد المزامنة أو راجع صندوق البريد.',});
      });
      // persist any refs discovered during poll
      pending.forEach(function(p){ if(!p.ref)return; var m=state.messages.filter(function(x){return x.id===p.id;})[0];
        if(m&&!m.transportRef){m.transportRef=p.ref;m.transport='github-issues';if(m.status==='unknown')m.status='sent';bPut(m).catch(function(){});} });
      pollMailboxInner._warned=0; state.lastSyncAt = Date.now(); state.lastSyncNote = n ? ('وصل ' + n + ' رد جديد') : 'لا رد جديد بعد'; saveMeta(); paintMailboxStatus();
      return n;
    }).catch(function(e){
      state.lastSyncAt = Date.now(); state.lastSyncNote = 'فشل الفحص: ' + mailboxErrorText(e); saveMeta(); paintMailboxStatus();
      if(!pollMailboxInner._warned){pollMailboxInner._warned=1;
        var T=window.ApexZolaiTransport;
        addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:'تعذّر فحص ردود بريد زولاي: '+mailboxErrorText(e),status:'local'});}
      throw e;
    });
  }
  var mailboxPoller=null;
  // v5.150 honest live-chat status: APEX shows its own sync state only; it does
  // not control external Zolai's checking schedule (adaptive: 1m x3, 3m x3, 5m).
  function paintMailboxStatus() {
    if (!ui.mailStatus) return;
    var mine = state.messages.filter(function(m){return m.from==='fariss';});
    var count = function(st){ return mine.filter(function(m){return m.status===st;}).length; };
    var pending = mine.some(function(m){return m.status!=='replied'&&m.status!=='answered'&&(['sent','awaiting','unknown','queued'].indexOf(m.status)>=0||!!m.transportRef);});
    var syncTs = state.lastSyncAt || (state.lastMailboxDiag && state.lastMailboxDiag.ts) || 0;
    var last = syncTs ? new Date(syncTs).toLocaleTimeString('ar-u-nu-latn',{hour:'2-digit',minute:'2-digit',second:'2-digit'}) : 'لا مزامنة بعد';
    var bits = [];
    if (count('queued')) bits.push('بالانتظار: ' + count('queued'));
    if (count('sending')) bits.push('يُرسل الآن: ' + count('sending'));
    if (count('unknown')) bits.push('غير مؤكد: ' + count('unknown'));
    if (count('failed') + count('needs_attention')) bits.push('فشل/يحتاج انتباهك: ' + (count('failed') + count('needs_attention')));
    var counts = bits.length ? ' · ' + bits.join(' · ') : '';
    ui.mailStatus.textContent = (state.mailboxToken && !window.ApexZolaiTransport) ? 'التوكن محفوظ، لكن وحدة نقل زولاي لم تُحمّل — أعد فتح APEX.' + counts
      : !mailboxConfigured() ? 'بريد زولاي غير مهيأ — احفظ التوكن في الإعدادات.' + counts
      : !navigator.onLine ? 'غير متصل — رسائلك محفوظة هنا وتُرسل عند عودة النت · آخر مزامنة: ' + last + counts
      : pending ? 'بانتظار رد زولاي (شبه مباشر، ليس فوريًا؛ الفحص تكيفي ويتوقف بإغلاق اللوحة) · آخر مزامنة: ' + last + (state.lastSyncNote ? ' (' + state.lastSyncNote + ')' : '') + counts
      : 'لا رسالة معلقة · آخر مزامنة: ' + last + (state.lastSyncNote ? ' (' + state.lastSyncNote + ')' : '') + counts + ' · «مزامنة الردود» للفحص الفوري.';
  }
  function panelVisible(){
    return document.visibilityState==='visible' &&
      ((ui.panel&&ui.panel.classList.contains('open'))||voice.open);
  }
  function startMailboxPoll() {
    var T=window.ApexZolaiTransport; if(!T||!mailboxConfigured()) return;
    if(!state.messages.some(function(m){return m.from==='fariss'&&m.status!=='replied'&&m.status!=='answered'&&(['sent','awaiting','unknown'].indexOf(m.status)>=0||!!m.transportRef);})) return;
    if(!mailboxPoller) mailboxPoller=T.createPoller({baseMs:5000,maxMs:60000,visible:panelVisible,poll:pollMailbox});
    mailboxPoller.start(); mailboxPoller.kick();
  }
  function stopMailboxPoll() { if(mailboxPoller) mailboxPoller.stop(); }
  function syncMailbox() {
    if (!mailboxConfigured()) {
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:'صندوق بريد زولاي غير مهيأ بعد: احفظ التوكن في الإعدادات ثم اضغط «مزامنة الردود».',status:'local'});
      showMailboxSetup(); return Promise.resolve(0);
    }
    // v5.205: explicit sync always attempts; onLine can lie, failure is reported honestly.
    if (ui.syncBtn) { ui.syncBtn.disabled = true; ui.syncBtn.textContent = 'جارٍ المزامنة…'; }
    return flushOutbox().catch(function () { return 0; }).then(function () { return pollMailbox(); }).then(function (n) {
      if (n) addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:'✔ مزامنة الردود: وصل ' + n + ' رد جديد من زولاي (ظاهر فوق في المحادثة).',status:'local'});
      if (!n) addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:(state.lastSyncNote === 'لا رسالة معلقة للفحص' ? 'فحصت الحالة: لا رسالة معلقة بانتظار رد، فلا شيء جديدًا يُجلب الآن.' : 'زامنت صندوق البريد: لا رد جديد من زولاي بعد'+(state.lastMailboxDiag?(' (فحصت '+state.lastMailboxDiag.comments+' تعليقًا، علامات رد: '+state.lastMailboxDiag.markers+'، مطابقة: '+state.lastMailboxDiag.matched+')'):''))+'. الرد يظهر هنا عند وصوله أثناء فتح اللوحة، دون حافظة أو JSON.',status:'local'});
      startMailboxPoll();
      return n;
    }).catch(function (e) {
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:'✖ فشلت مزامنة الردود: ' + mailboxErrorText(e) + ' رسائلك محفوظة هنا ولم يضِع شيء — أعد الضغط على «مزامنة» عند عودة النت.',status:'local'});
      return 0;
    }).then(function (n) {
      if (ui.syncBtn) { ui.syncBtn.disabled = false; ui.syncBtn.textContent = '⟳ مزامنة'; }
      renderMessages(); return n;
    });
  }
  function voiceNotice(text) { if (voice.els.notice) voice.els.notice.textContent = text || ''; }
  function setVoiceState(s) {
    voice.state = s;
    var labels = { idle: 'جاهز — اضغط الميكروفون واتكلم', listening: 'يستمع… اضغط الميكروفون مرة أخرى للإرسال',
      thinking: voice.engine === 'zolai' ? 'زولاي بيفكر…' : 'جيمني بيفكر…',
      speaking: voice.engine === 'zolai' ? 'زولاي يتكلم…' : 'جيمني يتكلم…' };
    if (voice.els.stateLabel) voice.els.stateLabel.textContent = labels[s] || s;
    if (voice.els.mic) voice.els.mic.classList.toggle('listening', s === 'listening');
    if (voice.els.importBox) voice.els.importBox.style.display = (s === 'thinking' && voice.engine === 'zolai' && !mailboxConfigured()) ? '' : 'none';
  }
  function renderVoiceLog() {
    if (!voice.els.log) return;
    voice.els.log.textContent = '';
    state.messages.slice(-12).forEach(function (m) {
      var b = el('div', 'zb-msg ' + (m.from === 'fariss' ? 'zb-me' : (m.from === 'local' ? 'zb-local' : 'zb-zolai')));
      b.append(el('div', 'zb-st', m.from === 'fariss' ? 'أنت' : (m.from === 'local' ? 'جيمني — بتوجيه زولاي' : 'زولاي')));
      b.append(el('div', null, clip(m.text || ((m.media || []).length ? '🎧 رد صوتي' : ''), 400)));
      voice.els.log.append(b);
    });
    voice.els.log.scrollTop = voice.els.log.scrollHeight;
  }
  function speakVoice(text, done) {
    try {
      if (!('speechSynthesis' in window)) { done(); return; }
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text || '').slice(0, 1500));
      u.lang = 'ar-EG'; u.rate = 0.98;
      u.onend = done; u.onerror = done;
      speechSynthesis.speak(u);
    } catch (e) { done(); }
  }
  function playVoiceReply(m) {
    setVoiceState('speaking');
    renderVoiceLog();
    var done = function () {
      if (!voice.open) return;
      if (voice.continuous) startVoiceListening(); else setVoiceState('idle');
    };
    var audioItem = (m.media || []).filter(function (i) { return i.kind === 'audio'; })[0];
    if (audioItem) {
      var v = validateMediaUrl(audioItem.url, location.href);
      if (v.ok) {
        try {
          var a = new Audio(v.url);
          voice.audio = a;
          a.onended = done; a.onerror = done;
          var p = a.play(); if (p && p.catch) p.catch(done);
          return;
        } catch (e) { /* fall through to TTS */ }
      }
    }
    if (m.text) speakVoice(m.text, done); else done();
  }
  function onVoiceReply(rec) {
    if (!voice.open || !rec || rec.from === 'fariss') return;
    if (voice.lastPlayedId === rec.id) return;
    voice.lastPlayedId = rec.id;
    stopMailboxPoll();
    playVoiceReply(rec);
  }
  function voiceUtterance(text) {
    if (voice.state === 'thinking') return;
    setVoiceState('thinking');
    voiceNotice('');
    if (voice.engine === 'gemini') {
      addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'fariss', text: text, status: 'answered' });
      renderVoiceLog();
      runGeminiTask({ title: 'محادثة صوتية', prompt: text, want: 'explanation', system: 'محادثة صوتية: رد في 1–3 جمل قصيرة تُقرأ بصوت عالٍ، بلا قوائم أو رموز.' })
        .then(function (reply) {
          var m = { id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'gemini-via-zolai', text: clip(reply, 2000), status: 'answered', audio: true };
          addMsg(m);
          voice.lastPlayedId = m.id;
          playVoiceReply(m);
        }).catch(function (e) { setVoiceState('idle'); voiceNotice(geminiCause(e)); renderVoiceLog(); });
      return;
    }
    buildCtx().catch(function () { return null; }).then(function (ctx) {
      var env = buildEnvelope(text, ctx, ['voice_reply']);
      addMsg({ id: env.id, kind: 'msg', ts: env.ts, from: 'fariss', text: text, status: 'queued', envelope: env });
      renderVoiceLog();
      deliver(env, { approved: true }); // user spoke the message (T5 explicit approval); v5.205: no onLine gate
      startMailboxPoll();
    });
  }
  function startVoiceListening() {
    setVoiceState('listening');
    startRecord(function (t) { if (!voice.open) return; voiceUtterance(t); }, function (e) {
      if (!voice.open) return;
      setVoiceState('idle');
      voiceNotice(geminiCause(e));
    });
  }
  function toggleVoiceMic() {
    if (voice.state === 'listening') { stopRecord(); return; }
    if (voice.state === 'speaking') {
      try { if (voice.audio) voice.audio.pause(); } catch (e) { /* ignore */ }
      try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    }
    startVoiceListening();
  }
  function voiceContext() {
    return APEX.snapshot().then(function (s) {
      return 'أنت جيمني تنفّذ بتوجيه زولاي (المساعد الرئيسي لفارس، طالب طب بجامعة سنار، مقرره القادم الموسكلو). ملخص مذاكرته الحالي: ' + JSON.stringify(s);
    }).catch(function () { return 'أنت جيمني تنفّذ بتوجيه زولاي، المساعد الرئيسي لفارس طالب الطب بجامعة سنار.'; });
  }
  function useGeminiVoice() {
    if (window.APEX_LIVE && typeof window.APEX_LIVE.hasKey === 'function' && window.APEX_LIVE.hasKey()) {
      closeVoiceMode(); closePanel();
      window.APEX_LIVE.open(null, { layout: 'full', getContext: voiceContext, onText: function (who, txt, final) {
        if (final && txt && txt.trim()) {
          var safeText = txt;
          if (who !== 'u') {
            try { safeText = acceptGeminiText(txt, 'explanation'); }
            catch (e) { safeText = 'رفضت بوابة زولاي رد Gemini الحي: ' + (e && e.message || e); }
          }
          addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: who === 'u' ? 'fariss' : 'local',
            by: who === 'u' ? undefined : 'gemini-via-zolai', text: clip(safeText, 2000), status: 'answered' });
        }
      } });
      return;
    }
    voice.engine = 'gemini';
    if (voice.els.title) voice.els.title.textContent = 'محادثة صوتية مع جيمني — بتوجيه زولاي';
    setVoiceState('idle');
    voiceNotice('وضع جيمني السريع: تسجيل ← تفريغ ← رد جيمني ← نطق. زولاي يبقى مساعدك الرئيسي.');
  }
  function useZolaiVoice() {
    voice.engine = 'zolai';
    if (voice.els.title) voice.els.title.textContent = 'محادثة صوتية مع زولاي';
    setVoiceState('idle');
    voiceNotice('');
  }
  function buildVoiceUi() {
    if (voice.els.root) return;
    var root = el('div', 'zb-voice');
    var sheet = el('div', 'zb-vsheet');
    voice.els.title = el('b', null, 'محادثة صوتية مع زولاي');
    voice.els.title.style.fontSize = '1.2rem';
    var sub = el('div', 'zb-st', 'زولاي يرد بصوته خلال ثوانٍ إلى دقائق — ليست مكالمة فورية. التفريغ يحدث على هاتفك بمفاتيحك المحلية.');
    voice.els.stateLabel = el('div', 'zb-vstate', '');
    voice.els.mic = el('button', 'zb-vmic', '🎙');
    voice.els.mic.onclick = toggleVoiceMic;
    voice.els.notice = el('div', 'zb-st', '');
    voice.els.notice.style.textAlign = 'center';
    voice.els.log = el('div', 'zb-vlog');
    var importBox = el('div', 'zb-row');
    importBox.style.border = '0'; importBox.style.padding = '0';
    var impText = el('textarea'); impText.placeholder = 'بانتظار رد زولاي — الصقه هنا';
    var impBtn = el('button', 'zb-btn', 'استيراد الرد');
    impBtn.onclick = function () { var t = (impText.value || '').trim(); if (t) { impText.value = ''; importReplyText(t); } };
    importBox.append(impText, impBtn);
    voice.els.importBox = importBox;
    var row = el('div', 'zb-vrow');
    var cont = el('label');
    var contCb = el('input'); contCb.type = 'checkbox'; contCb.checked = true;
    contCb.onchange = function () { voice.continuous = contCb.checked; };
    cont.append(contCb, document.createTextNode(' استمرار المحادثة'));
    var gemBtn = el('button', 'zb-btn ghost', 'جيمني (سريع، بتوجيه زولاي)');
    gemBtn.onclick = useGeminiVoice;
    var zolBtn = el('button', 'zb-btn ghost', 'زولاي');
    zolBtn.onclick = useZolaiVoice;
    var stopBtn = el('button', 'zb-btn', 'إنهاء المحادثة');
    stopBtn.onclick = closeVoiceMode;
    row.append(cont, gemBtn, zolBtn, stopBtn);
    sheet.append(voice.els.title, sub, voice.els.stateLabel, voice.els.mic, voice.els.notice, voice.els.log, importBox, row);
    root.append(sheet);
    document.body.append(root);
    voice.els.root = root;
  }
  function openVoiceMode() {
    buildVoiceUi();
    voice.open = true;
    voice.els.root.classList.add('open');
    renderVoiceLog();
    setVoiceState('idle');
  }
  function closeVoiceMode() {
    voice.open = false;
    stopMailboxPoll();
    recorder.onText = null; recorder.onErr = null;
    stopRecord();
    recorder.active = false;
    try { if (recorder.stream) recorder.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* ignore */ }
    try { if (voice.audio) voice.audio.pause(); } catch (e) { /* ignore */ }
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    if (voice.els.root) voice.els.root.classList.remove('open');
    voice.state = 'idle';
  }
  function toggleComposerMic(btn) {
    if (recorder.active) { stopRecord(); return; }
    btn.textContent = '⏹';
    startRecord(function (t) {
      btn.textContent = '🎙';
      ui.input.value = (ui.input.value ? ui.input.value + ' ' : '') + t;
      ui.input.focus();
    }, function (e) {
      btn.textContent = '🎙';
      addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', by: 'gemini-local', text: geminiCause(e), status: 'local' });
    });
  }

  /* ---- jobs UI («مهام المعالجة») ---- */
  var JOB_LABELS = { summarize_file: 'تلخيص ملف', translate_file: 'ترجمة ملف', translate_text: 'ترجمة نص', transcribe_recording: 'تفريغ تسجيل' };
  var JOB_STATUS = { queued: 'بالانتظار', running: 'جارٍ التنفيذ', paused: 'متوقفة مؤقتًا — تستأنف عند عودة النت', done: 'اكتملت', failed: 'فشلت', cancelled: 'أُلغيت' };
  function renderJobs() {
    if (!ui.jobsBox) return;
    ui.jobsBox.textContent = '';
    ui.jobsBox.append(el('b', null, 'مهام المعالجة'));
    ui.jobsBox.append(el('div', 'zb-st', state.dataSaver ? 'وضع توفير البيانات يعمل: يُعالج محليًا أولًا ولا يُرفع إلا النص/الصوت المصغّر.' : 'وضع توفير البيانات متوقف.'));
    var active = state.jobs.filter(function (j) { return j.status !== 'done' && j.status !== 'cancelled'; });
    if (!active.length) { ui.jobsBox.append(el('div', 'zb-st', 'لا مهام جارية — اطلب من زولاي تلخيص ملف أو تفريغ تسجيل.')); return; }
    active.slice(-8).forEach(function (job) {
      var row = el('div', 'zb-mrow');
      var grow = el('div', 'grow');
      grow.append(el('div', 'ttl', (JOB_LABELS[job.type] || job.type) + ': ' + (job.title || '')));
      grow.append(el('div', 'zb-st', 'سيُرفع ~' + fmtMB(job.estimateBytes) + ' فقط من أصل ' + fmtMB(job.originalBytes) + ' · ' +
        (JOB_STATUS[job.status] || job.status) + ' · ' + job.doneChunks + '/' + job.totalChunks));
      if (job.error) grow.append(el('div', 'zb-st', job.error));
      row.append(grow);
      if (!job.confirmed && job.status !== 'failed') {
        var go = el('button', 'zb-btn', 'متابعة الرفع');
        go.onclick = function () { dedupe.run('job-go:' + job.id, function () { job.confirmed = true; return saveJob(job).then(function () { renderJobs(); processJobs(); }); }); };
        row.append(go);
      }
      if (job.status === 'failed') {
        var setB = el('button', 'zb-btn ghost', 'افتح إعدادات المفاتيح');
        setB.onclick = openKeySettings;
        row.append(setB);
      }
      var cancel = el('button', 'zb-btn ghost', 'إلغاء');
      cancel.onclick = function () { cancelJob(job.id); };
      row.append(cancel);
      ui.jobsBox.append(row);
    });
  }
  function shareRawFile() { return dedupe.run('share-raw:' + state.share.fileId, shareRawFileInner); }
  function shareRawFileInner() {
    if (!assertApproval('send_external', { approved: true })) return;
    var fileId = state.share.fileId;
    if (!fileId) return;
    appDb().then(function (db) { return storeGet(db, 'documents', fileId); }).then(function (doc) {
      if (!doc || !doc.blobId) return;
      return getBlobById(doc.blobId).then(function (blob) {
        if (!blob) return;
        var warn = 'تحذير: سيُرسل الملف نفسه (' + fmtMB(doc.size || blob.size) + ') ويستهلك من بياناتك. البديل الموفر: أرسل نصه المستخرج من قسم المشاركة.';
        if (!window.confirm(warn)) return;
        var file = new File([blob], doc.name || 'file', { type: blob.type || 'application/octet-stream' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: doc.name }).catch(function () {});
        } else {
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a'); a.href = url; a.download = doc.name || 'file';
          document.body.append(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        }
      });
    }).catch(function () {});
  }

  /* ---- v5.150: send a reference to Zolai once, from inside APEX ----
     Chunked/resumable upload to the private apex-mailbox (Contents API).
     No local model (Fariss refused it): Zolai saves the reference on his
     side, verifies SHA-256, and confirms inside APEX; never re-send. */
  var refUp = { uploader: null, file: null, busy: false };
  function refStatus(t) { if (ui.refStatus) ui.refStatus.textContent = t; }
  function startReferenceUpload(file, opts) {
    opts = opts || {};
    var T = window.ApexZolaiTransport;
    if (!T || !T.createReferenceUploader) { refStatus('وحدة النقل غير محملة بعد — أعد فتح APEX.'); return Promise.resolve(null); }
    if (!mailboxConfigured()) {
      showMailboxSetup();
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:'لإرسال مرجع لزولاي مرة واحدة: احفظ توكن بريد زولاي في الإعدادات أولًا. التوكن لمستودع apex-mailbox وحده وبصلاحيتي Issues وContents (Read and write)؛ يبقى على جهازك ولا يُرسل في الشات.',status:'local'});
      renderMessages(); return Promise.resolve(null);
    }
    if (refUp.busy) { refStatus('رفع مرجع جارٍ أصلًا — أوقفه مؤقتًا أو انتظر اكتماله.'); return Promise.resolve(null); }
    var size = file.blob.size, parts = T.planFileChunks(size).length;
    if (T.MAX_FILE_BYTES && size > T.MAX_FILE_BYTES) { refStatus(T.fileLimitText ? T.fileLimitText(size) : 'الملف أكبر من الحد الآمن المعلن 25MB — لم يُرفع شيء.'); return Promise.resolve(null); }
    var est = Math.ceil(size * 1.37); // base64 + API overhead, honest estimate
    if (!opts.resume) {
      var warn = 'إرسال «' + file.name + '» لزولاي مرة واحدة من داخل APEX؟\n' +
        'الحجم: ' + fmtMB(size) + ' في ' + parts + ' جزء (كل جزء ≤2MB، قابل للوقف والاستئناف دون تكرار).\n' +
        'استهلاك النت المتوقع: حوالي ' + fmtMB(est) + ' من باقتك هذه المرة فقط.\n' +
        'يُحفظ في مستودعك الخاص apex-mailbox، وزولاي يجمعه ويتحقق من بصمته ويحفظه عنده ويؤكد هنا، فلا ترسله مرة أخرى.';
      if (!window.confirm(warn)) { refStatus('أُلغي الإرسال قبل البدء — لم يُستهلك نت.'); return Promise.resolve(null); }
    }
    if (!assertApproval('send_external', { approved: true })) return Promise.resolve(null);
    refUp.file = file; refUp.busy = true;
    if (ui.refPauseBtn) { ui.refPauseBtn.style.display = ''; ui.refPauseBtn.textContent = 'وقف مؤقت'; }
    refStatus('جارٍ تجهيز المرجع وحساب بصمته محليًا…');
    var uploader = T.createReferenceUploader({
      repo: state.mailboxRepo, token: state.mailboxToken,
      loadState: function (sha) { return bGet('refup_' + sha).catch(function () { return null; }); },
      saveState: function (st) { return bPut(Object.assign({}, st, { id: 'refup_' + st.sha256, kind: 'ref_upload', ts: Date.now() })); },
      onProgress: function (pr) {
        refStatus('رفع المرجع: ' + pr.doneParts + '/' + pr.totalParts + ' جزء · ' + fmtMB(pr.bytesDone) + ' من ' + fmtMB(pr.bytesTotal) +
          (pr.phase === 'paused' ? ' — موقوف مؤقتًا، الأجزاء الناجحة محفوظة.' : ''));
      }
    });
    refUp.uploader = uploader;
    return uploader.upload(file).then(function (r) {
      refUp.busy = false;
      if (r && r.paused) {
        if (ui.refPauseBtn) ui.refPauseBtn.textContent = 'استئناف الإرسال';
        refStatus('توقف الرفع مؤقتًا. اضغط «استئناف الإرسال» ليكمل من آخر جزء ناجح دون تكرار.');
        return r;
      }
      if (ui.refPauseBtn) ui.refPauseBtn.style.display = 'none';
      var man = r.manifest;
      if (!state.messages.some(function (m) { return m.id === man.id; })) {
        addMsg({id:man.id,kind:'msg',ts:Date.now(),from:'fariss',text:'أرسلت المرجع «'+man.name+'» ('+fmtMB(man.size)+') لزولاي مرة واحدة ليحفظه عنده.',status:'sent',transportRef:r.issueRef});
      }
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:'اكتمل رفع المرجع «'+man.name+'» إلى صندوقك الخاص. زولاي سيجمع الأجزاء ويتحقق من البصمة ويحفظه عنده، ثم يظهر تأكيد الحفظ هنا داخل APEX. لا ترسله مرة أخرى.',status:'local'});
      refStatus('اكتمل الرفع — بانتظار تأكيد حفظ زولاي داخل APEX.');
      renderMessages(); startMailboxPoll();
      return r;
    }).catch(function (e) {
      refUp.busy = false;
      if (e && e.code === 'cancelled') { refStatus('أُلغي الرفع. الأجزاء الناجحة محفوظة ويمكن الاستئناف لاحقًا باختيار الملف نفسه.'); return null; }
      if (ui.refPauseBtn) { ui.refPauseBtn.style.display = ''; ui.refPauseBtn.textContent = 'استئناف الإرسال'; }
      var txt = T.fileErrorText ? T.fileErrorText(e) : mailboxErrorText(e);
      refStatus(txt);
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:txt,status:'local'});
      renderMessages();
      return null;
    });
  }
  function sendLibraryReferenceOnce() {
    var fileId = (ui.fileSel && ui.fileSel.value) || state.share.fileId;
    if (!fileId) { refStatus('اختر مرجعًا من مكتبة APEX أولًا.'); return; }
    appDb().then(function (db) { return storeGet(db, 'documents', fileId); }).then(function (doc) {
      if (!doc || !doc.blobId) { refStatus('هذا المرجع لا ملف أصلي له في المكتبة (قد يكون نصًا فقط) — اختره من الجهاز بدلًا من ذلك.'); return null; }
      return getBlobById(doc.blobId).then(function (blob) {
        if (!blob || typeof blob.slice !== 'function') { refStatus('تعذّرت قراءة ملف المرجع من المكتبة على هذا الجهاز.'); return null; }
        return startReferenceUpload({ name: doc.name || 'reference', mime: blob.type || '', blob: blob });
      });
    }).catch(function () { refStatus('تعذّرت قراءة المرجع من مكتبة APEX.'); });
  }

  /* ---- v5.152: receive files FROM Zolai («ملفات واردة من زولاي») ----
     Zolai publishes into outbox/<sha256-16>/ in the private apex-mailbox.
     APEX lists only when Fariss taps «فحص», downloads only after his
     per-file approval (data saving), verifies size + SHA-256 against the
     manifest, then saves into the same library document store. A file
     already received (same fingerprint) is never downloaded again. */
  var inboxState = { items: null, received: {}, busy: false };
  function inboxStatus(t) { if (ui.inboxStatus) ui.inboxStatus.textContent = t; }
  function fmtBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + 'B';
    if (n < 1024 * 1024) return Math.round(n / 102.4) / 10 + 'KB';
    return fmtMB(n);
  }
  function inboxKind(name, mime) {
    var ext = (String(name || '').split('.').pop() || '').toLowerCase();
    mime = String(mime || '');
    if (['txt', 'md', 'csv', 'text'].indexOf(ext) >= 0 || mime === 'text/plain') return 'txt';
    if (ext === 'docx') return 'docx';
    if (['pptx', 'ppsx', 'potx'].indexOf(ext) >= 0) return 'pptx';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].indexOf(ext) >= 0 || mime.indexOf('image/') === 0) return 'image';
    if (ext === 'pdf' || mime === 'application/pdf') return 'pdf';
    if (['mp4', 'webm', 'm4v', 'ogv', 'mov', 'mkv', '3gp', 'avi', 'mpg', 'mpeg'].indexOf(ext) >= 0 || mime.indexOf('video/') === 0) return 'video';
    return 'other';
  }
  function inboxMime(name, manifestMime) {
    if (manifestMime) return manifestMime;
    var ext = (String(name || '').split('.').pop() || '').toLowerCase();
    return ({ pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
      webp: 'image/webp', svg: 'image/svg+xml', txt: 'text/plain', md: 'text/markdown', csv: 'text/csv',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm',
      zip: 'application/zip', json: 'application/json' })[ext] || 'application/octet-stream';
  }
  function receivedDocsBySha() {
    return appDb().then(function (db) { return storeAll(db, 'documents'); }).then(function (docs) {
      var map = {};
      (docs || []).forEach(function (d) { if (d && d.zolaiSha256) map[d.zolaiSha256] = d; });
      return map;
    }).catch(function () { return {}; });
  }
  function saveInboxFile(man, bytes) {
    var mime = inboxMime(man.name, man.mime);
    var kind = inboxKind(man.name, mime);
    var blob = new Blob([bytes], { type: mime });
    var textCache = '', textStatus = 'ok', textChars = 0;
    if (kind === 'txt') {
      try { var raw = new TextDecoder().decode(bytes); textChars = raw.length; textCache = raw.slice(0, 400000); if (raw.length > 400000) textStatus = 'truncated'; }
      catch (e) { textStatus = 'failed'; }
    }
    return appDb().then(function (db) {
      var blobId = uid('blob');
      return appPut(db, 'blobs', { id: blobId, blob: blob, size: blob.size, type: mime }).then(function () {
        var doc = { id: uid('doc'), name: man.name.replace(/\.[^.]+$/, '') || man.name, fileName: man.name,
          kind: kind, mime: mime, size: man.size, subjectId: null, folderId: null, blobId: blobId,
          favorite: 0, lastOpened: 0, progress: 0, textCache: textCache, textStatus: textStatus, textChars: textChars,
          source: 'zolai-outbox', zolaiSha256: man.sha256, receivedAt: Date.now() };
        return appPut(db, 'documents', doc).then(function () { return doc; });
      });
    });
  }
  function openLibraryDoc(docId) {
    closePanel();
    location.hash = '#/library/doc/' + encodeURIComponent(docId);
  }
  function renderInbox() {
    if (!ui.inboxList) return;
    ui.inboxList.textContent = '';
    var items = inboxState.items || [];
    if (!items.length) { ui.inboxList.append(el('div', 'zb-st', 'لا ملفات واردة من زولاي الآن. عندما ينشر زولاي ملفًا في outbox سيظهر هنا بعد الفحص.')); return; }
    items.forEach(function (item) {
      var row = el('div', 'zb-mrow');
      var grow = el('div', 'grow');
      if (!item.manifest) {
        grow.append(el('div', 'ttl', 'ملف وارد ببيانات غير سليمة (' + item.hash + ')'));
        grow.append(el('div', 'zb-st', 'لم يُنزَّل شيء منه. أخبر زولاي ليعيد نشره.'));
        row.append(grow); ui.inboxList.append(row); return;
      }
      var man = item.manifest;
      var got = inboxState.received[man.sha256];
      grow.append(el('div', 'ttl', man.name));
      grow.append(el('div', 'zb-st', fmtBytes(man.size) + ' · ' + man.parts.length + ' جزء' +
        (man.created ? ' · ' + String(man.created).slice(0, 10) : '') +
        (got ? ' · مستلم في مكتبتك ✓' : ' · بانتظار موافقتك على التنزيل')));
      row.append(grow);
      if (got) {
        var openBtn = el('button', 'zb-btn', 'فتح الملف');
        openBtn.type = 'button';
        openBtn.onclick = function () { openLibraryDoc(got.id); };
        row.append(openBtn);
      } else {
        var dlBtn = el('button', 'zb-btn', 'تنزيل وحفظ في المكتبة');
        dlBtn.type = 'button';
        dlBtn.onclick = function () { downloadInboxItem(item); };
        row.append(dlBtn);
      }
      ui.inboxList.append(row);
    });
  }
  function checkInbox() {
    var T = window.ApexZolaiTransport;
    if (!T || !T.createInboxReceiver) { inboxStatus('وحدة النقل غير محملة بعد — أعد فتح APEX.'); return Promise.resolve(null); }
    if (!mailboxConfigured()) {
      showMailboxSetup();
      inboxStatus('احفظ توكن بريد زولاي في الإعدادات أولًا (لمستودع apex-mailbox وحده، Issues + Contents Read and write) ثم افحص من جديد.');
      return Promise.resolve(null);
    }
    // v5.205: attempt inbox check even if onLine says false; failure is honest.
    if (inboxState.busy) { inboxStatus('فحص/تنزيل جارٍ أصلًا — انتظر اكتماله.'); return Promise.resolve(null); }
    inboxState.busy = true;
    if (ui.inboxBtn) { ui.inboxBtn.disabled = true; ui.inboxBtn.textContent = 'جارٍ الفحص…'; }
    inboxStatus('جارٍ فحص ملفات زولاي الواردة في outbox…');
    var receiver = T.createInboxReceiver({ repo: state.mailboxRepo, token: state.mailboxToken });
    return Promise.all([receiver.list(), receivedDocsBySha()]).then(function (r) {
      inboxState.items = r[0]; inboxState.received = r[1];
      var fresh = r[0].filter(function (i) { return i.manifest && !r[1][i.manifest.sha256]; }).length;
      inboxStatus(r[0].length ? ('وجدت ' + r[0].length + ' ملفًا واردًا من زولاي' + (fresh ? ('، منها ' + fresh + ' جديد بانتظار موافقتك على التنزيل.') : '، وكلها مستلمة في مكتبتك.')) : 'لا ملفات واردة من زولاي الآن.');
      renderInbox();
      return r[0];
    }).catch(function (e) {
      var txt = T.inboxErrorText ? T.inboxErrorText(e) : mailboxErrorText(e);
      inboxStatus(txt);
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:txt,status:'local'});
      renderMessages();
      return null;
    }).then(function (v) {
      inboxState.busy = false;
      if (ui.inboxBtn) { ui.inboxBtn.disabled = false; ui.inboxBtn.textContent = 'فحص ملفات واردة من زولاي'; }
      return v;
    });
  }
  function downloadInboxItem(item) {
    var T = window.ApexZolaiTransport;
    var man = item && item.manifest;
    if (!man || !T || !T.createInboxReceiver) return Promise.resolve(null);
    if (inboxState.received[man.sha256]) { inboxStatus('«' + man.name + '» مستلم أصلًا في مكتبتك بنفس البصمة — لن يُنزَّل من جديد.'); renderInbox(); return Promise.resolve(null); }
    if (inboxState.busy) { inboxStatus('تنزيل جارٍ أصلًا — انتظر اكتماله.'); return Promise.resolve(null); }
    var warn = 'تنزيل «' + man.name + '» من زولاي وحفظه في مكتبة APEX؟\n' +
      'الحجم: ' + fmtBytes(man.size) + ' في ' + man.parts.length + ' جزء (كل جزء ≤2MB).\n' +
      'استهلاك النت المتوقع: حوالي ' + fmtBytes(man.size) + ' من باقتك.\n' +
      'سيتحقق APEX من الحجم وبصمة SHA-256 قبل الحفظ؛ إن لم تطابق لن يُحفظ شيء.';
    if (!window.confirm(warn)) { inboxStatus('أُلغي التنزيل قبل البدء — لم يُستهلك نت.'); return Promise.resolve(null); }
    inboxState.busy = true;
    inboxStatus('جارٍ تنزيل «' + man.name + '»…');
    var receiver = T.createInboxReceiver({ repo: state.mailboxRepo, token: state.mailboxToken,
      onProgress: function (pr) {
        inboxStatus('تنزيل «' + man.name + '»: ' + pr.doneParts + '/' + pr.totalParts + ' جزء · ' +
          fmtBytes(pr.bytesDone) + ' من ' + fmtBytes(pr.bytesTotal) +
          (pr.phase === 'done' ? ' — اكتمل وتحققت البصمة ✓' : ''));
      } });
    return receiver.download(item).then(function (r) {
      return saveInboxFile(r.manifest, r.bytes);
    }).then(function (doc) {
      inboxState.received[man.sha256] = doc;
      inboxStatus('✔ استلمت «' + man.name + '» وحُفظ في مكتبتك بعد التحقق من بصمته.');
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',
        text:'✔ وصل ملف من زولاي: «' + man.name + '» (' + fmtBytes(man.size) + ')، تحققت بصمته وحُفظ في مكتبة APEX. افتحه من «ملفات واردة من زولاي» بزر «فتح الملف»، أو من المكتبة.',status:'local'});
      renderMessages(); renderInbox(); populateShareSelects();
      return doc;
    }).catch(function (e) {
      var txt = T.inboxErrorText ? T.inboxErrorText(e) : mailboxErrorText(e);
      inboxStatus(txt);
      addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',by:'system',text:txt,status:'local'});
      renderMessages();
      return null;
    }).then(function (v) { inboxState.busy = false; return v; });
  }
  function buildShareUi() {
    if (!ui.shareBox) return;
    ui.shareBox.textContent = '';
    ui.shareBox.append(el('b', null, 'مشاركة مع زولاي'));
    ui.shareBox.append(el('div', 'zb-st', 'زولاي عنده صلاحية قراءة ملفاتك وتفريغ الصوت والترجمة — أنت تتحكم بما يُرسل كل مرة'));
    var sh = state.share;
    function row(key, label) {
      var lab = el('label');
      lab.style.display = 'flex'; lab.style.gap = '6px'; lab.style.alignItems = 'center'; lab.style.marginTop = '6px';
      var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!sh[key];
      cb.onchange = function () { sh[key] = cb.checked; saveMeta(); refreshShareSize(); };
      lab.append(cb, document.createTextNode(' ' + label));
      ui.shareBox.append(lab);
      return cb;
    }
    row('summary', 'ملخص المذاكرة');
    row('files', 'قائمة الملفات');
    row('fileText', 'نص ملف محدد');
    ui.fileSel = el('select');
    ui.fileSel.style.maxWidth = '100%';
    ui.fileSel.onchange = function () { sh.fileId = ui.fileSel.value; saveMeta(); refreshShareSize(); };
    ui.shareBox.append(ui.fileSel);
    row('recordings', 'تسجيلات المحاضرات');
    row('transcript', 'تفريغ تسجيل');
    ui.recSel = el('select');
    ui.recSel.style.maxWidth = '100%';
    ui.recSel.onchange = function () { sh.recordingId = ui.recSel.value; saveMeta(); refreshShareSize(); };
    ui.shareBox.append(ui.recSel);
    ui.shareSize = el('div', 'zb-st', '');
    ui.shareBox.append(ui.shareSize);
    var rawBtn = el('button', 'zb-btn ghost', 'إرسال الملف نفسه (يستهلك بيانات)');
    rawBtn.style.marginTop = '6px';
    rawBtn.onclick = shareRawFile;
    ui.shareBox.append(rawBtn);

    var refBox = el('div'); refBox.style.marginTop = '10px';
    refBox.append(el('b', null, 'إرسال مرجع لزولاي مرة واحدة'));
    refBox.append(el('div', 'zb-st', 'من داخل APEX: يُرفع المرجع أجزاء ≤2MB إلى مستودعك الخاص، وزولاي يحفظه عنده ويؤكد هنا — فلا ترسله مرة أخرى. يعرض الحجم واستهلاك النت قبل البدء ويطلب تأكيدك.'));
    refBox.append(el('div', 'zb-st', '📏 حد حجم الملف: 25MB كحد أقصى (إرسالًا واستقبالًا)، بأجزاء ≤2MB قابلة للوقف والاستئناف.'));
    var refLibBtn = el('button', 'zb-btn', 'إرسال مرجع المكتبة المحدد لزولاي مرة واحدة');
    refLibBtn.type = 'button'; refLibBtn.style.marginTop = '6px'; refLibBtn.onclick = sendLibraryReferenceOnce;
    var refFile = el('input'); refFile.type = 'file'; refFile.style.display = 'none';
    refFile.onchange = function () {
      var f = refFile.files && refFile.files[0]; refFile.value = '';
      if (f) startReferenceUpload({ name: f.name, mime: f.type || '', blob: f });
    };
    var refDevBtn = el('button', 'zb-btn ghost', 'اختيار مرجع من الجهاز وإرساله مرة واحدة');
    refDevBtn.type = 'button'; refDevBtn.style.marginTop = '6px';
    refDevBtn.onclick = function () { refFile.click(); };
    ui.refStatus = el('div', 'zb-st', ''); ui.refStatus.setAttribute('role', 'status');
    var refPauseBtn = el('button', 'zb-btn ghost', 'وقف مؤقت');
    refPauseBtn.type = 'button'; refPauseBtn.style.display = 'none'; refPauseBtn.style.marginTop = '6px';
    refPauseBtn.onclick = function () {
      if (refUp.busy && refUp.uploader) { refUp.uploader.pause(); refStatus('سيتوقف الرفع بعد الجزء الجاري…'); }
      else if (refUp.file) startReferenceUpload(refUp.file, { resume: true });
      else refStatus('اختر الملف نفسه مرة أخرى للاستئناف — الأجزاء الناجحة لن تُرسل من جديد.');
    };
    ui.refPauseBtn = refPauseBtn;
    refBox.append(refLibBtn, refDevBtn, refFile, ui.refStatus, refPauseBtn);
    ui.shareBox.append(refBox);

    var inboxBox = el('div'); inboxBox.style.marginTop = '10px';
    inboxBox.append(el('b', null, 'ملفات واردة من زولاي'));
    inboxBox.append(el('div', 'zb-st', 'ملفات ينشرها زولاي لك في مستودعك الخاص (outbox). الفحص والتنزيل بطلبك فقط — لا تنزيل تلقائي. يعرض الاسم والحجم أولًا، وبموافقتك يُنزَّل أجزاء ≤2MB ويتحقق من بصمته ثم يُحفظ في مكتبتك. حد الحجم المعلن: 25MB.'));
    var inboxBtn = el('button', 'zb-btn', 'فحص ملفات واردة من زولاي');
    inboxBtn.type = 'button'; inboxBtn.style.marginTop = '6px'; inboxBtn.onclick = checkInbox;
    ui.inboxBtn = inboxBtn;
    ui.inboxStatus = el('div', 'zb-st', ''); ui.inboxStatus.setAttribute('role', 'status');
    ui.inboxList = el('div');
    inboxBox.append(inboxBtn, ui.inboxStatus, ui.inboxList);
    ui.shareBox.append(inboxBox);
    if (inboxState.items) renderInbox();
    populateShareSelects();
    refreshShareSize();
  }
  function populateShareSelects() {
    if (ui.fileSel) {
      APEX.get_files({}).then(function (files) {
        ui.fileSel.textContent = '';
        files.forEach(function (f) {
          var o = el('option', null, f.title || f.id); o.value = f.id;
          if (state.share.fileId === f.id) o.selected = true;
          ui.fileSel.append(o);
        });
        if (!state.share.fileId && files.length) state.share.fileId = files[0].id;
      }).catch(function () {});
    }
    if (ui.recSel) {
      APEX.get_recordings().then(function (recs) {
        ui.recSel.textContent = '';
        recs.forEach(function (r) {
          var o = el('option', null, (r.title || r.id) + (r.hasTranscript ? ' ✓' : '')); o.value = r.id;
          if (state.share.recordingId === r.id) o.selected = true;
          ui.recSel.append(o);
        });
        if (!state.share.recordingId && recs.length) state.share.recordingId = recs[0].id;
      }).catch(function () {});
    }
  }
  function openPanel() {
    if (state.unreadReplies) { state.unreadReplies = 0; saveMeta(); updateBadge(); }
    if (ui.fab) ui.fab.setAttribute('aria-expanded', 'true');
    if (ui.offBar) ui.offBar.style.display = navigator.onLine ? 'none' : '';
    ui.panel.classList.add('open'); if (ui.fab) ui.fab.style.display = 'none'; startMailboxPoll(); paintMailboxStatus();
    if (!mailboxConfigured()) showMailboxSetup(); // v5.205: first open without token lands on setup, not a dead panel
    renderReport(); renderMessages();
    // P2 perf: share-select population + outbox flush are not needed for first paint.
    var later = function () { populateShareSelects(); refreshShareSize(); flushOutbox(); };
    if (window.requestIdleCallback) requestIdleCallback(later, { timeout: 800 }); else setTimeout(later, 0);
  }
  function closePanel() { if (!ui.panel) return; ui.panel.classList.remove('open'); if(!voice.open) stopMailboxPoll(); if (ui.fab) { ui.fab.style.display = ''; ui.fab.setAttribute('aria-expanded', 'false'); } }

  function buildUi() {
    var bootFab = document.getElementById('zb-boot-fab'); if (bootFab) bootFab.remove(); // v5.205: replace instant boot FAB
    var style = el('style'); style.textContent = css; document.head.append(style);
    var fab = el('button', 'zb-fab', (window.ApexAssistantName ? window.ApexAssistantName() : 'Muse')); fab.title = 'مساعد ' + fab.textContent + ' — اسحبني لأي مكان';
    fab.type = 'button';
    fab.setAttribute('aria-label', 'فتح مساعد ' + fab.textContent);
    fab.setAttribute('aria-haspopup', 'dialog');
    fab.setAttribute('aria-expanded', 'false');
    ui.fab = fab;
    ui.badge = el('span', 'zb-badge', ''); ui.badge.style.display = 'none'; ui.badge.setAttribute('aria-hidden', 'true');
    fab.append(ui.badge);
    fab.onclick = function () { if (!fab._dragged) openPanel(); fab._dragged = false; };
    document.body.append(fab);
    // v5.152: FAB never blocks files/content — compact, draggable (position
    // remembered), shrinks while scrolling, hides inside the reader.
    try {
      var savedPos = JSON.parse(localStorage.getItem('apex.zbFabPos') || 'null');
      if (savedPos && isFinite(savedPos.x) && isFinite(savedPos.y)) {
        fab.style.insetInlineEnd = 'auto'; fab.style.bottom = 'auto';
        fab.style.left = Math.max(4, Math.min(innerWidth - 58, savedPos.x)) + 'px';
        fab.style.top = Math.max(4, Math.min(innerHeight - 58, savedPos.y)) + 'px';
      }
    } catch (e) { /* private mode */ }
    var drag = null;
    fab.addEventListener('pointerdown', function (e) {
      var r = fab.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
      try { fab.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    fab.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var x = e.clientX - drag.dx, y = e.clientY - drag.dy;
      if (Math.abs(x - fab.getBoundingClientRect().left) + Math.abs(y - fab.getBoundingClientRect().top) > 6) drag.moved = true;
      if (!drag.moved) return;
      fab._dragged = true;
      fab.style.insetInlineEnd = 'auto'; fab.style.bottom = 'auto';
      fab.style.left = Math.max(4, Math.min(innerWidth - 58, x)) + 'px';
      fab.style.top = Math.max(4, Math.min(innerHeight - 58, y)) + 'px';
    });
    fab.addEventListener('pointerup', function () {
      if (drag && drag.moved) {
        try { localStorage.setItem('apex.zbFabPos', JSON.stringify({ x: parseFloat(fab.style.left), y: parseFloat(fab.style.top) })); } catch (e) { /* ignore */ }
        setTimeout(function () { fab._dragged = false; }, 50);
      }
      drag = null;
    });
    var miniTimer = null;
    var onScrollFab = function () {
      fab.classList.add('zb-mini');
      clearTimeout(miniTimer);
      miniTimer = setTimeout(function () { fab.classList.remove('zb-mini'); }, 900);
    };
    addEventListener('scroll', onScrollFab, { passive: true, capture: true });
    var fabRoute = function () {
      var reader = /^#\/library\/doc\//.test(location.hash || '');
      fab.classList.toggle('zb-mini', reader && !(ui.panel && ui.panel.classList.contains('open'))); // v5.300: fabRoute runs before ui.panel exists when booting on a reader route — unguarded read threw and the panel never built (Fariss 2026-12-22 classList toast) // v5.205: reader hid the FAB entirely — shrink, stay tappable
    };
    addEventListener('hashchange', fabRoute); fabRoute();
    addEventListener('resize', function () { // v5.205: rotation/resize could strand the FAB off-screen
      if (!fab.style.left) return;
      fab.style.left = Math.max(4, Math.min(innerWidth - 58, parseFloat(fab.style.left) || 4)) + 'px';
      fab.style.top = Math.max(4, Math.min(innerHeight - 58, parseFloat(fab.style.top) || 4)) + 'px';
    });

    ui.panel = el('div', 'zb-panel');
    var sheet = el('div', 'zb-sheet');
    var head = el('div', 'zb-head');
    var closeBtn = el('button', 'zb-btn ghost', '✕ خروج');
    closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', 'إغلاق محادثة زولاي والعودة');
    closeBtn.onclick = closePanel;
    var titleBox = el('div'); titleBox.style.flex = '1'; titleBox.style.minWidth = '0';
    titleBox.append(el('b', null, 'زولاي'));
    var sub = el('div', 'zb-st', 'مساعدك الرئيسي · جيمني المحلي ينفّذ بتوجيهه');
    titleBox.append(sub);
    var syncBtn = el('button', 'zb-btn ghost', '⟳ مزامنة');
    syncBtn.type = 'button'; syncBtn.title = 'فحص صندوق البريد الآن وجلب ردود زولاي'; syncBtn.onclick = syncMailbox; ui.syncBtn = syncBtn;
    var toolsBtn = el('button', 'zb-btn ghost', 'أدوات');
    toolsBtn.type = 'button'; toolsBtn.title = 'تقرير اليوم، وسائطي، مشاركة ملف، مهام، استيراد رد';
    var setBtn = el('button', 'zb-btn ghost', '⚙');
    setBtn.type = 'button'; setBtn.title = 'إعدادات بريد زولاي'; setBtn.setAttribute('aria-label', 'إعدادات بريد زولاي');
    head.append(closeBtn, titleBox, syncBtn, toolsBtn, setBtn);
    ui.mailStatus = el('div', 'zb-st', ''); ui.mailStatus.setAttribute('role','status'); ui.mailStatus.style.padding='4px 14px';

    ui.setBox = el('div', 'zb-set');
    ui.setBox.style.padding = '10px 14px';
    var waNote = el('div','zb-st','زولاي ما عنده رقم واتساب. للإرسال من داخل APEX دون فتح واتساب: فعّل بريد زولاي تحت (مستودع خاص + توكن محدود به وحده، محفوظ على جهازك فقط). بدون بريد، زر الإرسال الأساسي يحفظ الرسالة بالانتظار داخل APEX ويطلب التوكن هنا؛ لا يفتح واتساب ولا صفحة GitHub أبدًا. الاتصال بالبريد API صامت فقط.');
    ui.setBox.append(waNote);
    var att = el('label');
    var attCb = el('input'); attCb.type = 'checkbox'; attCb.checked = state.attach;
    attCb.onchange = function () { state.attach = attCb.checked; saveMeta(); };
    att.append(attCb, document.createTextNode(' إرفاق ملخص مذاكرتي'));
    ui.setBox.append(att);
    var asName = el('input'); asName.type = 'text'; asName.maxLength = 24;
    asName.placeholder = 'اسم مساعدك (اسم Muse عندك) — الافتراضي Muse';
    try { asName.value = localStorage.getItem('apex.assistantName') || ''; } catch (e) {}
    asName.onchange = function () { if (window.ApexSetAssistantName) window.ApexSetAssistantName(asName.value); };
    var mbRepo = el('input'); mbRepo.type = 'text'; mbRepo.placeholder = 'مستودع بريد زولاي الخاص: owner/apex-mailbox'; mbRepo.value = state.mailboxRepo || '';
    var mbTok = el('input'); mbTok.type = 'password'; mbTok.placeholder = state.mailboxToken ? 'توكن البريد محفوظ على جهازك (••••)' : 'توكن محدود بمستودع البريد فقط (محلي)';
    var mbSave = el('button', 'zb-btn ghost', 'حفظ البريد');
    mbSave.onclick = function () {
      if (!assertApproval('change_settings', null, 'حفظ إعدادات بريد زولاي؟')) return;
      var repoRaw = mbRepo.value.trim() || 'farissvip000-a11y/apex-mailbox';
      var repo = window.ApexZolaiTransport ? window.ApexZolaiTransport.normRepo(repoRaw) : '';
      var token = mbTok.value.replace(/\s+/g, '') || state.mailboxToken;
      if (!repo) {
        addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'صيغة مستودع البريد غير صحيحة: اكتب owner/apex-mailbox. لم يُمسح التوكن المدخل ولم يُحفظ إعداد ناقص.',status:'local'});
        renderMessages(); return;
      }
      if (!token) {
        state.mailboxRepo = repo; mbRepo.value = repo;
        saveMeta().then(function () {
          addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'حُفظ مستودع البريد، لكن التوكن ما زال فارغًا. الصق توكن صندوق البريد في الحقل نفسه ثم اضغط «حفظ البريد» مرة أخرى.',status:'local'});
          renderMessages(); showMailboxSetup();
        });
        return;
      }
      state.mailboxRepo = repo; state.mailboxToken = token;
      mbRepo.value = repo;
      saveMeta().then(function () {
        mbTok.value = ''; mbTok.placeholder = 'توكن البريد محفوظ على جهازك (••••)';
        addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'حُفظ بريد زولاي على جهازك. أرسل الرسائل المنتظرة الآن عبر API صامت داخل APEX دون فتح واتساب أو GitHub.',status:'local'});
        renderMessages(); flushOutbox(); startMailboxPoll();
      }).catch(function (e) {
        // v5.205: token is valid in memory even if IDB persist failed
        // (quota/UnknownError) — queued mail must still flush now, not wait
        // for a panel reopen; warn honestly it may not survive a reload.
        addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'تعذّر حفظ توكن البريد على الجهاز ('+((e&&e.name)||'خطأ')+')، فالتوكن موجود في ذاكرة هذه الجلسة فقط وقد لا يبقى بعد إعادة التحميل. سأحاول إرسال الرسائل المنتظرة الآن عبر API صامت داخل APEX، وأعد «حفظ البريد» لاحقًا لتثبيته؛ لم تُفتح أي صفحة خارجية.',status:'local'});
        renderMessages(); flushOutbox(); startMailboxPoll();
      });
    };
    var mbClear = el('button','zb-btn ghost','مسح التوكن');
    mbClear.onclick=function(){ if(!assertApproval('change_settings',null,'مسح توكن بريد زولاي من هذا الجهاز؟'))return; state.mailboxToken=''; stopMailboxPoll(); mbTok.value=''; mbTok.placeholder='توكن محدود بمستودع البريد فقط (محلي)'; saveMeta(); };
    var mbHelp = el('div','zb-st','أنشئ مستودعًا خاصًا باسم apex-mailbox، وتوكن Fine-grained لذلك المستودع وحده بصلاحيتي Issues: Read and write وContents: Read and write (الثانية لرفع أجزاء المراجع مرة واحدة). التوكن يبقى على جهازك، لا يدخل الكود أو التصدير أو النسخ الاحتياطية، وامسحه فور الاشتباه بتسربه.');
    ui.mbRepo = mbRepo; ui.mbTok = mbTok; ui.mbSave = mbSave;
    var mbTest = el('button', 'zb-btn ghost', 'اختبر الاتصال');
    mbTest.type = 'button';
    mbTest.onclick = function () {
      mbTest.disabled = true; mbTest.textContent = 'جارٍ اختبار الاتصال…';
      testMailboxConnection(mbRepo.value.trim() || state.mailboxRepo, mbTok.value || state.mailboxToken).then(function (r) {
        addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'اختبار الاتصال: المستودع '+r.repo+' ظاهر'+(r.private?' وخاص':'')+'، وIssues '+(r.issuesEnabled?'مفعّلة':'غير مفعّلة')+'، وقراءة Issues تعمل. صلاحية الكتابة '+(r.writePermission==='likely'?'مرجحة من صلاحيات المستودع':'لا تُثبت دون إنشاء Issue، فسيثبتها أول إرسال حقيقي')+'. لم يُعرض التوكن ولم تُفتح صفحة GitHub.',status:'local'});
      }).catch(function (e) {
        addMsg({id:uid('msg'),kind:'msg',ts:Date.now(),from:'local',text:'فشل اختبار الاتصال: '+mailboxErrorText(e),status:'local'});
      }).then(function () { mbTest.disabled = false; mbTest.textContent = 'اختبر الاتصال'; renderMessages(); });
    };
    ui.mbTest = mbTest;
    ui.setBox.append(asName, mbRepo, mbTok, mbSave, mbTest, mbClear, mbHelp);
    var dsLab = el('label');
    var dsCb = el('input'); dsCb.type = 'checkbox'; dsCb.checked = state.dataSaver;
    dsCb.onchange = function () { state.dataSaver = dsCb.checked; saveMeta(); renderJobs(); };
    dsLab.append(dsCb, document.createTextNode(' وضع توفير البيانات (معالجة محلية أولًا)'));
    ui.setBox.append(dsLab);
    setBtn.onclick = function () { ui.setBox.classList.toggle('open'); };

    ui.body = el('div', 'zb-body');
    ui.report = el('div', 'zb-card', '…يُبنى تقرير اليوم');
    ui.mediaBox = el('div', 'zb-card');
    ui.shareBox = el('div', 'zb-card');
    ui.jobsBox = el('div', 'zb-card');
    ui.list = el('div'); ui.list.style.display = 'flex'; ui.list.style.flexDirection = 'column'; ui.list.style.gap = '10px';
    ui.teacherBox = el('div', 'zb-card');
    (function buildTeacherBox() {
      var TL = (typeof window !== 'undefined' && window.ApexTeacherLocal) || null;
      ui.teacherBox.append(el('b', null, 'المدرس المحلي — يعمل بلا مفتاح'));
      ui.teacherBox.append(el('div', 'zb-st', 'أسئلة وخطة وشرح ذاتي من دروسك ونشاطك الفعلي، كلها على الجهاز. الشرح الحر بجيمني: غير متاح حتى مفتاح جديد صالح وموافقتك.'));
      var tOut = el('div', 'zb-st'); tOut.style.whiteSpace = 'pre-wrap';
      var tRow = el('div', 'zb-row');
      function lessonNow() {
        return fetch('anatomy/lower-limb.json').then(function (r) { return r.json(); }).then(function (j) {
          var view = null; try { view = JSON.parse(localStorage.getItem('apex.lower.view') || 'null'); } catch (e) {}
          var l = (j.lessons || []).filter(function (x) { return view && x.id === view.lessonId; })[0] || (j.lessons || [])[0];
          if (!l) return null;
          var secs = (l.sections || []).map(function (sec) { return { title: sec.titleAr || sec.titleEn || '', text: sec.ar || sec.en || sec.text || '', page: (l.pageList || [])[0] || null }; });
          var rows = (l.table && l.table.rowsAr) || [];
          if (rows.length > 1) secs.push({ title: 'جدول الدرس', text: rows.slice(1).map(function (r) { return r[0] + ': ' + r[1]; }).join('. '), page: (l.pageList || [])[0] || null }); // real term:definition pairs from the lesson's own table
          return { title: l.titleAr || l.titleEn || '', sections: secs };
        });
      }
      function tBtn(label, fn) { var b = el('button', 'zb-btn ghost', label); b.type = 'button'; b.onclick = function () { TL = (typeof window !== 'undefined' && window.ApexTeacherLocal) || TL; if (!TL) { tOut.textContent = 'المحرك المحلي غير محمّل بعد — أعد فتح اللوحة.'; return; } fn(); }; tRow.append(b); return b; }
      tBtn('أسئلة من الدرس', function () {
        lessonNow().then(function (lesson) {
          if (!lesson) { tOut.textContent = 'لا درس متاح الآن.'; return; }
          var r = TL.localQuestionsFromLesson(lesson, 10);
          if (!r.items.length) { tOut.textContent = r.note; return; }
          var added = ingestProposals([{ type: 'create_exam', title: 'أسئلة محلية: ' + lesson.title, items: r.items }]);
          tOut.textContent = r.note + ' — أُضيف مقترح امتحان (' + r.items.length + ' أسئلة) بانتظار موافقتك أسفل اللوحة.' + (added.length ? '' : ' (موجود مسبقًا)');
          renderMessages();
        }).catch(function () { tOut.textContent = 'تعذّر تحميل الدرس الآن.'; });
      });
      tBtn('خطة ١٤ يومًا', function () {
        APEX.snapshot().then(function (snap) {
          var rawSnap = { due: snap.due, dueTop: snap.dueTop || [], weak: (snap.weak || []).map(function (w) { return { topic: w.topic, acc: (w.acc || 0) / 100, n: w.n || 0 }; }), mistakes: snap.mistakes || [], stats7: snap.stats7 || {}, nextExam: snap.nextExam || null };
          var plan = TL.buildPlan14(rawSnap, ymdOf(Date.now()), {});
          var v = validatePlan(plan, ymdOf(Date.now()));
          if (!v.ok) { tOut.textContent = 'الخطة المحلية لم تجتز التحقق: ' + v.reason; return; }
          ingestProposals([plan]);
          tOut.textContent = plan.note + ' — أُضيف مقترح خطة ١٤ يومًا بانتظار موافقتك أسفل اللوحة.';
          renderMessages();
        }).catch(function () { tOut.textContent = 'تعذّر بناء الخطة الآن.'; });
      });
      var tbBox = el('textarea'); tbBox.placeholder = 'علّمني من جديد: اشرح الدرس بكلماتك هنا ثم قيّم شرحك'; tbBox.style.minHeight = '44px';
      tBtn('قيّم شرحي', function () {
        lessonNow().then(function (lesson) {
          if (!lesson) { tOut.textContent = 'لا درس متاح الآن.'; return; }
          var pts = [];
          lesson.sections.forEach(function (sec) { String(sec.text || '').split(/(?<=[.!؟\n])\s+/).forEach(function (sent) { var t = sent.trim(); if (t.length >= 25 && t.length <= 200 && pts.length < 6) pts.push(t); }); });
          var r = TL.teachBackScore(tbBox.value || '', pts);
          tOut.textContent = r.ok ? (r.feedback + ' (تغطية ' + Math.round(r.ratio * 100) + '% — تقييم محلي تقريبي بالنقاط، لا فهم دلالي)' + (r.missing.length ? '\nنقاط ناقصة: ' + r.missing.slice(0, 2).join(' · ') : '')) : r.reason;
        }).catch(function () { tOut.textContent = 'تعذّر تحميل الدرس الآن.'; });
      });
      tBtn('تلميحات سقراطية', function () {
        lessonNow().then(function (lesson) {
          if (!lesson) { tOut.textContent = 'لا درس متاح الآن.'; return; }
          var r = TL.socraticHints(lesson, 0);
          tOut.textContent = r.ok ? r.hints.map(function (h) { return 'درجة ' + h.level + ': ' + h.text; }).join('\n') : r.reason;
        }).catch(function () { tOut.textContent = 'تعذّر تحميل الدرس الآن.'; });
      });
      tBtn('حالة سريرية', function () {
        lessonNow().then(function (lesson) {
          if (!lesson) { tOut.textContent = 'لا درس متاح الآن.'; return; }
          var r = TL.caseFromLesson(lesson);
          tOut.textContent = r.ok ? (r.label + '\n' + r.steps.map(function (st) { return st.step + ') ' + st.prompt; }).join('\n') + '\nالنص المرجعي: ' + r.reference) : r.reason;
        }).catch(function () { tOut.textContent = 'تعذّر تحميل الدرس الآن.'; });
      });
      ui.teacherBox.append(tRow, tbBox, tOut);
    })();
    ui.body.append(ui.list);
    ui.toolsBox = el('div', 'zb-tools');
    toolsBtn.onclick = function () { ui.toolsBox.classList.toggle('open'); toolsBtn.textContent = ui.toolsBox.classList.contains('open') ? 'إخفاء الأدوات' : 'أدوات'; };
    buildShareUi(); renderJobs();

    var importRow = el('div', 'zb-row');
    ui.importBox = el('textarea'); ui.importBox.placeholder = 'الصق رد زولاي ⟦APEX⟧ هنا (أو اتركه فارغًا للقراءة من الحافظة)';
    ui.importBox.style.minHeight = '38px';
    var impBtn = el('button', 'zb-btn ghost', 'استيراد رد');
    impBtn.onclick = importReply;
    importRow.append(ui.importBox, impBtn);

    var chipsRow = el('div', 'zb-chips');
    chipsRow.append(el('span', 'zb-st', 'المطلوب:'));
    ui.chips = {};
    Object.keys(WANT_LABELS).filter(function (w) { return CHIP_WANTS.indexOf(w) >= 0; }).forEach(function (w) {
      var chip = el('button', 'zb-chip' + (state.want.indexOf(w) >= 0 ? ' on' : ''), WANT_LABELS[w]);
      chip.type = 'button';
      chip.onclick = function () {
        var i = state.want.indexOf(w);
        if (i >= 0) state.want.splice(i, 1); else state.want.push(w);
        chip.classList.toggle('on', state.want.indexOf(w) >= 0);
        saveMeta();
      };
      ui.chips[w] = chip;
      chipsRow.append(chip);
    });

    var row = el('div', 'zb-row');
    ui.input = el('textarea'); ui.input.placeholder = 'اكتب لزولاي…'; ui.input.rows = 1;
    ui.input.addEventListener('input', function () { ui.input.style.height = 'auto'; ui.input.style.height = Math.min(120, ui.input.scrollHeight) + 'px'; });
    var sendBtn = el('button', 'zb-btn zb-send', '➤');
    sendBtn.type = 'button'; sendBtn.setAttribute('aria-label', 'إرسال لزولاي');
    sendBtn.title = 'إرسال لزولاي — ينفّذ بنفسه أو يوكّل جيمني ثم يرد عليك هنا';
    sendBtn.onclick = sendToZolai;
    var localBtn = el('button', 'zb-btn ghost', 'جيمني المحلي');
    localBtn.type = 'button';
    localBtn.title = 'ينفّذ بتوجيه زولاي — رد فوري على الجهاز بمفتاح Gemini حقك';
    localBtn.onclick = askLocal;
    var directBtn = el('button', 'zb-btn ghost', 'نفّذ بجيمني');
    directBtn.type = 'button';
    directBtn.title = 'مهمة مباشرة لجيمني المحلي (النتيجة تظهر كمقترح أو نص)';
    directBtn.onclick = runDirectGemini;
    var voiceBtn = el('button', 'zb-btn ghost', '🎙 صوتية');
    voiceBtn.type = 'button'; voiceBtn.title = 'محادثة صوتية مع زولاي';
    voiceBtn.onclick = openVoiceMode;
    var micBtn = el('button', 'zb-btn ghost zb-mic', '🎙');
    micBtn.type = 'button';
    micBtn.title = 'سجّل صوتك — يُفرَّغ نصًا هنا لتراجعه قبل الإرسال';
    micBtn.setAttribute('aria-label', 'تسجيل صوتي يُفرَّغ نصًا');
    micBtn.onclick = function () { toggleComposerMic(micBtn); };
    var fallbackBtn = el('button', 'zb-btn ghost', 'نسخ وفتح محادثة زولاي (احتياطي)');
    fallbackBtn.type = 'button';
    fallbackBtn.title = 'زر احتياطي صريح فقط: ينسخ الرسالة ويفتح محادثة زولاي. زر الإرسال الأساسي لا يفتح واتساب أبدًا.';
    fallbackBtn.onclick = openChatFallback;
    ui.fallbackBtn = fallbackBtn; fallbackBtn.style.display = 'none';
    var actRow = el('div', 'zb-actrow');
    actRow.append(localBtn, directBtn, voiceBtn, fallbackBtn);
    row.append(micBtn, ui.input, sendBtn);

    ui.offBar = el('div', 'zb-offbar', 'أنت غير متصل — المهام المحلية تعمل، وطلبات الذكاء الاصطناعي بانتظار الاتصال');
    ui.offBar.style.display = 'none';
    ui.toolsBox.append(ui.report, ui.teacherBox, ui.mediaBox, ui.shareBox, ui.jobsBox, importRow, chipsRow);
    var composer = el('div', 'zb-composer');
    composer.append(actRow, row);
    sheet.append(head, ui.mailStatus, ui.offBar, ui.setBox, ui.toolsBox, ui.body, composer);
    ui.panel.append(sheet);
    ui.panel.addEventListener('click', function (e) { if (e.target === ui.panel) closePanel(); });
    document.body.append(ui.panel);
    window.addEventListener('online', function () { paintOffline(true); paintMailboxStatus(); flushOutbox(); startMailboxPoll(); renderMessages(); processJobs(); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') { stopMailboxPoll(); return; }
      startMailboxPoll(); flushOutbox(); // v5.205: queued sends retry on return, not only on panel open/online
      if (mailboxConfigured() && state.messages.some(function (m) { return m.from === 'fariss' && m.status !== 'replied' && m.status !== 'answered' && (['sent','awaiting','unknown'].indexOf(m.status) >= 0 || !!m.transportRef); }))
        pollMailbox().then(function () { updateBadge(); }).catch(function () {}); // one check on return; badge shows new replies
    });
    window.addEventListener('offline', function () { paintOffline(false); paintMailboxStatus(); renderMessages(); });
    function paintOffline(forceOnline) { try { if (ui.offBar) ui.offBar.style.display = (forceOnline === true || (forceOnline !== false && navigator.onLine)) ? 'none' : ''; } catch (e) { /* noop */ } }
    var _tick=0; setInterval(function () { if (document.hidden) return; paintOffline(); if ((++_tick % 3) === 0 && ui.panel && ui.panel.classList.contains('open')) paintMailboxStatus(); }, 2000); /* v5.206 perf: was 1s forever */ paintOffline(); paintMailboxStatus();
  }

  function init() {
    try {
      var built = false;
      var build = function () { if (built) return; built = true; try { buildUi(); renderMessages(); } catch (e) {} };
      var refresh = function () { // state arrived after first paint: sync settings UI
        if (ui.mbRepo) ui.mbRepo.value = state.mailboxRepo || '';
        if (ui.mbTok) ui.mbTok.placeholder = state.mailboxToken ? 'توكن البريد محفوظ على جهازك (••••)' : 'توكن محدود بمستودع البريد فقط (محلي)';
        buildShareUi(); renderMessages(); paintMailboxStatus(); updateBadge();
      };
      loadState().then(function () { build(); refresh(); flushOutbox(); processJobs(); });
      setTimeout(build, 1200); // v5.205: slow/blocked IDB must not hide the FAB/panel
    } catch (e) { /* bridge must never break the app */ }
  }
  if (typeof window !== 'undefined') {
    window.ApexZolai = {
      version: '5.206', policy: ZOLAI_POLICY, routeTask: routeZolaiTask,
      attributionLabel: attributionLabel, validateGeminiOutput: validateGeminiOutput,
      requiresApproval: requiresApproval, proposalFingerprint: proposalFingerprint,
      registerTask: registerTask, completeTaskFor: completeTaskFor, failTask: failTask,
      cancelTask: cancelTaskRecord, recoverTasks: recoverTasks, flushTasks: flushTasks,
      tasks: taskRegistry, dedupe: dedupe,
      submitTask: function (input) {
        var task = registerTask({ id: input && input.id, text: input && (input.text || input.prompt || input.title), want: input && (input.want || input.type) },
          { source: (input && input.source) || 'fariss', type: input && (input.type || input.want), op: input && input.op, sharesData: !!(input && input.sharesData), sensitiveData: !!(input && input.sensitiveData), needsExternal: !!(input && input.needsExternal) });
        return { task: task, route: task && task.route, reason: task && task.routeReason, requiresApproval: !!(task && task.requiresApproval) };
      }
    };
    window.ApexBridge = { open: function () { if (ui.panel) openPanel(); }, APEX: APEX, flushOutbox: flushOutbox,
      importReplyText: importReplyText, applyProposal: applyProposal, Pure: Pure, _state: state,
      describeReplyFormat: describeReplyFormat, renderMessages: renderMessages,
      buildCtx: buildCtx, runReadTools: runReadTools, transcribeRecordingById: transcribeRecordingById,
      translateText: translateText, summarizeFile: summarizeFile,
      createJob: createJob, processJobs: processJobs, cancelJob: cancelJob, extractFileText: extractFileText,
      tasks: taskRegistry, registerTask: registerTask, completeTaskFor: completeTaskFor,
      failTask: failTask, cancelTask: cancelTaskRecord, recoverTasks: recoverTasks, flushTasks: flushTasks,
      dedupe: dedupe, renderJobs: renderJobs, localAsk: localAsk, runGeminiTask: runGeminiTask,
      executeTask: executeTask, deleteMedia: deleteMedia, ingestProposals: ingestProposals,
      sendToZolai: sendToZolai, retryMessage: retryMessage, startReferenceUpload: startReferenceUpload, sendLibraryReferenceOnce: sendLibraryReferenceOnce, _refUp: refUp, deliver: deliver, openChatFallback: openChatFallback, showMailboxSetup: showMailboxSetup, testMailboxConnection: testMailboxConnection, mailboxErrorText: mailboxErrorText, mailboxSend: mailboxSend, pollMailbox: pollMailbox, syncMailbox: syncMailbox, mailboxConfigured: mailboxConfigured, importInertReply: importInertReply, zolaiTransport: zolaiTransport, askLocal: askLocal, runDirectGemini: runDirectGemini, loadState: loadState,
      persistHealth: function () { return Object.assign({}, persistHealth); },
      zolai: window.ApexZolai,
      voice: { open: openVoiceMode, close: closeVoiceMode, state: function () { return voice.state; },
        engine: function () { return voice.engine; }, pollMailbox: pollMailbox, _voice: voice, _recorder: recorder } };
    window.APEXBridge = window.ApexBridge;
    init(); // v5.205: was idle-deferred up to 3s after an already-lazy load
  }
})();
