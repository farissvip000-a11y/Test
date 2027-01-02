/* APEX 100 — Batch 04 (updates 46–60): translation / OCR / terminology.
 * Pure local text processing. No network, no model, no accuracy claims:
 * the EN→AR path is a small offline glossary fallback + translation memory,
 * explicitly labelled as such. Arabic→English translation is NOT provided
 * (cancelled in build .16) and is rejected by translate().
 * IIFE, Node-safe: attaches to window/globalThis as APEX100B04 and also
 * supports CommonJS require() when available. No DOM, no floating button.
 */
(function (global) {
  'use strict';

  /* ---------------- 46: text normalization ---------------- */
  function normalizeText(input) {
    if (input == null) return '';
    var s = String(input);
    s = s.replace(/[\u200B-\u200D\uFEFF]/g, '');            // zero-width chars
    s = s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
    s = s.replace(/[\u2013\u2014]/g, '-');                   // en/em dash
    s = s.replace(/\u00A0/g, ' ');                           // nbsp
    s = s.replace(/[ \t]+/g, ' ');
    s = s.replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n');
    s = s.replace(/\s+([,.;:!?%])/g, '$1');                  // space before punct
    return s.trim();
  }
  function normalizeKey(input) { // for TM / dictionary keys
    return normalizeText(input).toLowerCase().replace(/[.!?]+$/, '').trim();
  }

  /* ---------------- 47: sentence segmentation ---------------- */
  var SENT_ABBR = { dr: 1, mr: 1, mrs: 1, ms: 1, prof: 1, vs: 1, etc: 1, fig: 1, no: 1, approx: 1, e: 1, i: 1 };
  function segmentSentences(text) {
    var s = normalizeText(text).replace(/\n+/g, ' ');
    if (!s) return [];
    var out = [], start = 0, i, ch, prevWord;
    for (i = 0; i < s.length; i++) {
      ch = s[i];
      if (ch !== '.' && ch !== '!' && ch !== '?' && ch !== '؟') continue;
      if (ch === '.' && /\d/.test(s[i - 1] || '') && /\d/.test(s[i + 1] || '')) continue; // decimal
      prevWord = (s.slice(start, i).match(/([A-Za-z]+)$/) || [])[1];
      if (ch === '.' && prevWord && SENT_ABBR[prevWord.toLowerCase()]) continue;
      if (ch === '.' && prevWord && prevWord.length === 1) continue; // initial
      var next = s[i + 1];
      if (next !== undefined && next !== ' ') continue;
      var sent = s.slice(start, i + 1).trim();
      if (sent) out.push(sent);
      start = i + 1;
    }
    var tail = s.slice(start).trim();
    if (tail) out.push(tail);
    return out;
  }

  /* ---------------- 48: tap-word tokenization with offsets ---------------- */
  function tokenizeWithOffsets(text) {
    var s = String(text == null ? '' : text), out = [], m;
    var re = /[A-Za-z][A-Za-z'-]*|[\u0600-\u06FF]+|\d+(?:\.\d+)?/g;
    while ((m = re.exec(s)) !== null) {
      out.push({ text: m[0], start: m.index, end: m.index + m[0].length,
                 kind: /^\d/.test(m[0]) ? 'number' : (/[\u0600-\u06FF]/.test(m[0]) ? 'arabic' : 'word') });
    }
    return out;
  }

  /* ---------------- 49/50: medical abbreviations ---------------- */
  var ABBR = {
    BP: ['blood pressure'], HR: ['heart rate'], RR: ['respiratory rate'],
    SPO2: ['peripheral oxygen saturation'], IV: ['intravenous'],
    IM: ['intramuscular'], SC: ['subcutaneous'], PO: ['by mouth (per os)'],
    BID: ['twice daily'], TID: ['three times daily'], QID: ['four times daily'],
    MI: ['myocardial infarction'], ECG: ['electrocardiogram'], EKG: ['electrocardiogram'],
    MRI: ['magnetic resonance imaging'], CT: ['computed tomography'],
    CBC: ['complete blood count'], WBC: ['white blood cell'], RBC: ['red blood cell'],
    HB: ['hemoglobin'], ICU: ['intensive care unit'], ER: ['emergency room'],
    COPD: ['chronic obstructive pulmonary disease'], DM: ['diabetes mellitus'],
    HTN: ['hypertension'], GI: ['gastrointestinal'], CNS: ['central nervous system'],
    PNS: ['peripheral nervous system'], ROM: ['range of motion'],
    NSAID: ['non-steroidal anti-inflammatory drug'],
    MS: ['multiple sclerosis', 'mitral stenosis', 'morphine sulfate'],
    OD: ['once daily', 'right eye (oculus dexter)', 'overdose'],
    PT: ['physical therapy', 'prothrombin time', 'patient'],
    RA: ['rheumatoid arthritis', 'right atrium']
  };
  function expandAbbreviation(abbr) {
    var key = String(abbr == null ? '' : abbr).trim().toUpperCase().replace(/\.$/, '');
    var list = ABBR[key];
    if (!list) return { abbr: key, known: false, expansions: [], ambiguous: false };
    return { abbr: key, known: true, expansions: list.slice(), ambiguous: list.length > 1 };
  }
  function findAbbreviations(text) {
    return tokenizeWithOffsets(text)
      .filter(function (t) { return /^[A-Z][A-Z0-9]{1,5}$/.test(t.text); })
      .map(function (t) { var e = expandAbbreviation(t.text); e.start = t.start; e.end = t.end; return e; });
  }

  /* ---------------- 51–53: local translation memory ---------------- */
  function levenshtein(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1,
                         d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return d[m][n];
  }
  function similarity(a, b) {
    a = normalizeKey(a); b = normalizeKey(b);
    if (!a && !b) return 1;
    if (!a || !b) return 0;
    return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
  }
  function createTranslationMemory(options) {
    var max = (options && options.maxEntries) || 500;
    var entries = new Map(); // key -> {source,target,uses}; Map order = LRU order
    var tm = {
      add: function (source, target) {
        var key = normalizeKey(source);
        if (!key || !String(target || '').trim()) return false;
        if (entries.has(key)) entries.delete(key);
        entries.set(key, { source: normalizeText(source), target: normalizeText(target), uses: 0 });
        while (entries.size > max) entries.delete(entries.keys().next().value); // evict LRU
        return true;
      },
      lookupExact: function (source) {
        var key = normalizeKey(source), e = entries.get(key);
        if (!e) return null;
        entries.delete(key); e.uses++; entries.set(key, e); // refresh LRU
        return { source: e.source, target: e.target, match: 'exact', score: 1 };
      },
      lookupFuzzy: function (source, threshold) {
        var th = threshold == null ? 0.75 : threshold, best = null;
        entries.forEach(function (e) {
          var sc = similarity(source, e.source);
          if (sc >= th && (!best || sc > best.score)) {
            best = { source: e.source, target: e.target, match: sc === 1 ? 'exact' : 'fuzzy', score: Math.round(sc * 1000) / 1000 };
          }
        });
        return best;
      },
      size: function () { return entries.size; },
      serialize: function () {
        return JSON.stringify({ app: 'APEX100B04-TM', version: 1,
          entries: Array.from(entries.values()).map(function (e) { return [e.source, e.target]; }) });
      },
      _load: function (pairs) { pairs.forEach(function (p) { tm.add(p[0], p[1]); }); }
    };
    return tm;
  }
  function deserializeTranslationMemory(json, options) {
    var data;
    try { data = JSON.parse(String(json)); } catch (e) { return null; }
    if (!data || data.app !== 'APEX100B04-TM' || data.version !== 1 || !Array.isArray(data.entries)) return null;
    var tm = createTranslationMemory(options);
    tm._load(data.entries.filter(function (p) { return Array.isArray(p) && p.length === 2; }));
    return tm;
  }

  /* ---------------- 54: glossary enforcement check ---------------- */
  var GLOSSARY = { // EN term -> required Arabic rendering
    'blood pressure': 'ضغط الدم', 'heart rate': 'معدل ضربات القلب',
    'myocardial infarction': 'احتشاء عضلة القلب', 'range of motion': 'مدى الحركة',
    'muscle': 'عضلة', 'bone': 'عظم', 'nerve': 'عصب', 'artery': 'شريان',
    'vein': 'وريد', 'joint': 'مفصل', 'pain': 'ألم', 'fever': 'حمى',
    'infection': 'عدوى', 'inflammation': 'التهاب', 'fracture': 'كسر',
    'origin': 'منشأ', 'insertion': 'مرتكز', 'patient': 'مريض'
  };
  function checkGlossary(sourceEn, targetAr, glossary) {
    var g = glossary || GLOSSARY, src = ' ' + normalizeKey(sourceEn) + ' ';
    var tgt = normalizeText(targetAr), missing = [], ok = [];
    Object.keys(g).forEach(function (term) {
      if (src.indexOf(' ' + term + ' ') !== -1 || src.indexOf(' ' + term + 's ') !== -1) {
        if (tgt.indexOf(g[term]) !== -1) ok.push(term);
        else missing.push({ term: term, expected: g[term] });
      }
    });
    return { ok: ok, missing: missing, pass: missing.length === 0 };
  }

  /* ---------------- 55: placeholder / dosage protection ---------------- */
  var PLACEHOLDER_RE = /\{[A-Za-z0-9_]+\}|%[sd]|\d+(?:\.\d+)?\s?(?:mg|mcg|g|kg|ml|l|mmHg|bpm|%|°C|cm|mm)\b|\d+(?:\.\d+)?/g;
  function protectPlaceholders(text) {
    var tokens = [];
    var protectedText = String(text == null ? '' : text).replace(PLACEHOLDER_RE, function (m) {
      tokens.push(m);
      return '\uE000' + (tokens.length - 1) + '\uE001';
    });
    return { text: protectedText, tokens: tokens };
  }
  function restorePlaceholders(text, tokens) {
    return String(text == null ? '' : text).replace(/\uE000(\d+)\uE001/g, function (m, i) {
      return tokens[Number(i)] != null ? tokens[Number(i)] : m;
    });
  }
  function verifyPlaceholders(protectedText, tokens) {
    var found = [], m, re = /\uE000(\d+)\uE001/g;
    while ((m = re.exec(String(protectedText || ''))) !== null) found.push(Number(m[1]));
    var missing = tokens.map(function (_, i) { return i; })
      .filter(function (i) { return found.indexOf(i) === -1; });
    return { intact: missing.length === 0 && found.length === tokens.length, missing: missing, found: found };
  }

  /* ---------------- 56: OCR text cleanup (safe, deterministic) ---------------- */
  function cleanOcrText(text) {
    var s = String(text == null ? '' : text);
    s = s.replace(/\uFB01/g, 'fi').replace(/\uFB02/g, 'fl');       // ligatures
    s = s.replace(/([A-Za-z])-\n([a-z])/g, '$1$2');                 // hyphen line-break join
    s = s.replace(/([A-Za-z])(0+)([A-Za-z])/g, function (m, a, zeros, b) {
      return a + zeros.replace(/0/g, 'o') + b;                        // bl00d -> blood
    });
    s = s.replace(/([A-Za-z])1([A-Za-z])/g, '$1l$2');               // musc1e -> muscle
    s = s.replace(/[|]/g, 'I').replace(/\s+\n/g, '\n');
    return normalizeText(s);
  }

  /* ---------------- 57: OCR confidence / quality scoring ---------------- */
  function scoreOcrQuality(words, threshold) {
    var th = threshold == null ? 70 : threshold;
    var list = (words || []).filter(function (w) { return w && isFinite(w.confidence); });
    if (!list.length) return { count: 0, mean: 0, min: 0, lowWords: [], grade: 'empty', needsReview: true };
    var sum = 0, min = 100, low = [];
    list.forEach(function (w) {
      var c = Math.max(0, Math.min(100, Number(w.confidence)));
      sum += c; if (c < min) min = c;
      if (c < th) low.push({ text: String(w.text || ''), confidence: c });
    });
    var mean = Math.round((sum / list.length) * 10) / 10;
    var grade = mean >= 90 ? 'excellent' : mean >= 75 ? 'good' : mean >= 60 ? 'fair' : 'poor';
    return { count: list.length, mean: mean, min: min, lowWords: low,
             grade: grade, needsReview: grade === 'poor' || low.length > list.length / 4 };
  }

  /* ---------------- 58: script / direction detection (OCR quality only) ---------------- */
  function detectScript(text) {
    var s = String(text == null ? '' : text);
    var ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
    var la = (s.match(/[A-Za-z]/g) || []).length;
    var dg = (s.match(/\d/g) || []).length;
    var total = ar + la;
    var script = total === 0 ? 'none'
      : ar / total >= 0.8 ? 'arabic' : la / total >= 0.8 ? 'latin' : 'mixed';
    return { arabic: ar, latin: la, digits: dg, script: script,
             direction: script === 'arabic' ? 'rtl' : script === 'latin' ? 'ltr' : 'mixed' };
  }

  /* ---------------- 59: offline EN→AR term lookup, longest-phrase match ---------------- */
  var TERMS = {
    'blood pressure': 'ضغط الدم', 'heart rate': 'معدل ضربات القلب',
    'myocardial infarction': 'احتشاء عضلة القلب', 'range of motion': 'مدى الحركة',
    'central nervous system': 'الجهاز العصبي المركزي', 'blood vessel': 'وعاء دموي',
    'heart': 'قلب', 'muscle': 'عضلة', 'bone': 'عظم', 'nerve': 'عصب', 'artery': 'شريان',
    'vein': 'وريد', 'blood': 'دم', 'pressure': 'ضغط', 'pain': 'ألم', 'fever': 'حمى',
    'infection': 'عدوى', 'inflammation': 'التهاب', 'fracture': 'كسر', 'joint': 'مفصل',
    'lung': 'رئة', 'liver': 'كبد', 'kidney': 'كلية', 'brain': 'دماغ', 'skin': 'جلد',
    'patient': 'مريض', 'treatment': 'علاج', 'diagnosis': 'تشخيص', 'symptom': 'عرض',
    'disease': 'مرض', 'cell': 'خلية', 'tissue': 'نسيج', 'vessel': 'وعاء',
    'tendon': 'وتر', 'ligament': 'رباط', 'cartilage': 'غضروف', 'shoulder': 'كتف',
    'elbow': 'مرفق', 'wrist': 'معصم', 'knee': 'ركبة', 'ankle': 'كاحل', 'chest': 'صدر',
    'abdomen': 'بطن', 'neck': 'رقبة', 'back': 'ظهر', 'arm': 'ذراع', 'leg': 'ساق',
    'hand': 'يد', 'foot': 'قدم', 'finger': 'إصبع', 'acute': 'حاد', 'chronic': 'مزمن',
    'severe': 'شديد', 'mild': 'خفيف', 'normal': 'طبيعي', 'high': 'مرتفع', 'low': 'منخفض',
    'left': 'أيسر', 'right': 'أيمن', 'upper': 'علوي', 'lower': 'سفلي',
    'anterior': 'أمامي', 'posterior': 'خلفي', 'proximal': 'قريب', 'distal': 'بعيد',
    'superficial': 'سطحي', 'deep': 'عميق', 'function': 'وظيفة', 'movement': 'حركة',
    'origin': 'منشأ', 'insertion': 'مرتكز', 'supply': 'إمداد', 'action': 'عمل'
  };
  function singular(word) {
    if (/ies$/.test(word) && word.length > 3) return word.slice(0, -3) + 'y';
    if (/(s|x|z|ch|sh)es$/.test(word)) return word.slice(0, -2);
    if (/s$/.test(word) && !/ss$/.test(word)) return word.slice(0, -1);
    return word;
  }
  function lookupTerm(term) {
    var key = normalizeKey(term);
    if (TERMS[key]) return { term: key, arabic: TERMS[key], found: true };
    var sing = key.split(' ').map(singular).join(' ');
    if (TERMS[sing]) return { term: sing, arabic: TERMS[sing], found: true };
    return { term: key, arabic: null, found: false };
  }
  function findTermsInText(text) {
    var toks = tokenizeWithOffsets(text).filter(function (t) { return t.kind === 'word'; });
    var out = [], i = 0;
    while (i < toks.length) {
      var matched = null, len = 0;
      for (var n = Math.min(4, toks.length - i); n >= 1; n--) {
        var phrase = toks.slice(i, i + n).map(function (t) { return t.text.toLowerCase(); }).join(' ');
        var hit = lookupTerm(phrase);
        if (hit.found) { matched = hit; len = n; break; } // longest phrase wins
      }
      if (matched) {
        out.push({ term: matched.term, arabic: matched.arabic,
                   start: toks[i].start, end: toks[i + len - 1].end });
        i += len;
      } else i++;
    }
    return out;
  }

  /* ---------------- 60: EN→AR glossary-fallback translation (NOT a model) ---------------- */
  function translateEnToAr(text, tm) {
    var src = normalizeText(text);
    if (tm) {
      var hit = tm.lookupExact(src) || tm.lookupFuzzy(src, 0.9);
      if (hit) return { text: hit.target, direction: 'en->ar', engine: 'translation-memory',
                        match: hit.match, score: hit.score, coverage: 1, unknown: [] };
    }
    var prot = protectPlaceholders(src);
    var toks = tokenizeWithOffsets(prot.text).filter(function (t) { return t.kind === 'word'; });
    var parts = [], unknown = [], known = 0, i = 0;
    while (i < toks.length) {
      var matched = null, len = 0;
      for (var n = Math.min(4, toks.length - i); n >= 1; n--) {
        var phrase = toks.slice(i, i + n).map(function (t) { return t.text.toLowerCase(); }).join(' ');
        var h = lookupTerm(phrase);
        if (h.found) { matched = h; len = n; break; }
      }
      if (matched) { parts.push(matched.arabic); known += len; i += len; }
      else { parts.push(toks[i].text); unknown.push(toks[i].text); i++; }
    }
    var joined = restorePlaceholders(parts.join(' '), prot.tokens);
    if (prot.tokens.length && joined.indexOf(prot.tokens[0]) === -1) {
      joined = (joined + ' ' + prot.tokens.join(' ')).trim(); // never drop dosages/numbers
    }
    return { text: joined, direction: 'en->ar', engine: 'glossary-fallback',
             match: 'glossary', score: null,
             coverage: toks.length ? Math.round((known / toks.length) * 1000) / 1000 : 0,
             unknown: unknown,
             note: 'offline glossary fallback only; not a translation model, no accuracy claim' };
  }
  function translate(text, options) {
    var from = (options && options.from) || 'en', to = (options && options.to) || 'ar';
    if (from === 'ar' && to === 'en') {
      return { error: 'arabic-to-english-cancelled', direction: 'ar->en',
               note: 'Arabic→English translation was cancelled (build .16) and is not provided.' };
    }
    if (from !== 'en' || to !== 'ar') return { error: 'unsupported-direction', direction: from + '->' + to };
    return translateEnToAr(text, options && options.tm);
  }

  var api = {
    batch: 4, updates: [46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60],
    normalizeText: normalizeText, segmentSentences: segmentSentences,
    tokenizeWithOffsets: tokenizeWithOffsets,
    expandAbbreviation: expandAbbreviation, findAbbreviations: findAbbreviations,
    createTranslationMemory: createTranslationMemory,
    deserializeTranslationMemory: deserializeTranslationMemory,
    similarity: similarity, checkGlossary: checkGlossary,
    protectPlaceholders: protectPlaceholders, restorePlaceholders: restorePlaceholders,
    verifyPlaceholders: verifyPlaceholders,
    cleanOcrText: cleanOcrText, scoreOcrQuality: scoreOcrQuality,
    detectScript: detectScript, lookupTerm: lookupTerm, findTermsInText: findTermsInText,
    translateEnToAr: translateEnToAr, translate: translate
  };
  global.APEX100B04 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
