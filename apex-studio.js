/* APEX 27 — PPT Studio + Source Engine contracts (P7.1, v5.149 line).
 * Plain script for the browser (window.ApexStudio) and Node-exportable pure
 * functions for tests. No DOM, no storage, no network, no timers: every
 * function is deterministic given its inputs.
 *
 * Safety contract (enforced here, not left to callers):
 *  - Citations are only ever built from real chunks and validateCitation
 *    rejects unknown sources/chunks and mismatched locators. Nothing in this
 *    module invents a page, slide or timestamp.
 *  - Placeholder citations such as [S1]/[S2] never survive normalizeDeck.
 *  - linkProposal only *proposes* a flashcard / exam question / anatomy link.
 *    It returns status 'awaiting-approval' with autoExecute:false; creating
 *    anything remains an explicit, approved action elsewhere.
 *  - Anatomy imagery is BodyParts3D-only with attribution. Primitive /
 *    schematic drawings and AI-generated anatomy are rejected.
 *  - A question slide never carries its answer; the answer lives on a
 *    separate reveal slide inserted immediately after it.
 */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';

  /* ---------------- small pure helpers ---------------- */

  function isObj(v) { return v != null && typeof v === 'object' && !Array.isArray(v); }
  function str(v) { return v == null ? '' : String(v); }
  function trim(v) { return str(v).trim(); }
  function arr(v) { return Array.isArray(v) ? v : (v == null ? [] : [v]); }
  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  // v5.172: plain-object kind maps resolved '__proto__'/'constructor' to
  // inherited members (kind became {} / a function and leaked into output).
  function own(map, key) { return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined; }

  // Deterministic FNV-1a hash, hex. Used only for stable ids, never security.
  function hashId(text) {
    var h = 0x811c9dc5, s = str(text);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ('0000000' + h.toString(16)).slice(-8);
  }

  function escapeXml(s) {
    return str(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function issue(code, message, extra) {
    var o = { code: code, message: message };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }

  // Placeholder citation tokens an LLM may emit; banned from final output.
  // Placeholder tokens banned from final output (v5.173/v5.175).
  var PLACEHOLDER_RE = /\[\s*S\s*\d+\s*\]|\[\s*(?:source|citation|ref(?:erence)?|insert[^\]]*|todo|tbd|xxx+)[^\]]*\]|\{\{[^}]{1,60}\}\}|<(?:placeholder|insert[^>]*)>|\b(?:TODO|TBD|XXX+)\b\s*[:\-]?|lorem\s+ipsum/gi;
  function hasPlaceholder(text) { PLACEHOLDER_RE.lastIndex = 0; return PLACEHOLDER_RE.test(str(text)); }
  function stripPlaceholders(text) {
    return str(text).replace(PLACEHOLDER_RE, '').replace(/[ \t]{2,}/g, ' ').replace(/\s+([.,;:!?؟،؛])/g, '$1').trim();
  }

  /* ---------------- text normalisation for local search (Arabic + English) ---------------- */

  // Folds Arabic letter variants, strips diacritics/tatweel, maps Arabic-Indic
  // digits to Latin, lowercases Latin. Search-only: display text is untouched.
  function normalizeSearchText(text) {
    return str(text)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')          // harakat + tatweel
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .toLowerCase();
  }

  var BROKEN_PLURAL = { 'شرايين': 'شريان', 'اورده': 'وريد', 'عظام': 'عظم', 'اعصاب': 'عصب',
    'غدد': 'غده', 'اطباء': 'طبيب', 'امراض': 'مرض', 'اعضاء': 'عضو', 'انسجه': 'نسيج',
    'خلايا': 'خليه', 'ادويه': 'دواء', 'اعراض': 'عرض', 'اسباب': 'سبب', 'نتايج': 'نتيجه',
    'وظايف': 'وظيفه', 'كلي': 'كليه', 'عضل': 'عضله', 'اوعيه': 'وعاء', 'امعاء': 'معي' };
  var BROKEN_FORMS = {};
  Object.keys(BROKEN_PLURAL).forEach(function (pl) {
    (BROKEN_FORMS[BROKEN_PLURAL[pl]] = BROKEN_FORMS[BROKEN_PLURAL[pl]] || []).push(pl);
  });
  // Very light English suffix folding so "pumps"/"pumping" match "pump".
  // v5.165 Arabic light stemming: definite-article/clitic prefixes and
  // common plural/pronoun suffixes are folded so a bare query («قلب»,
  // «عضلة») matches library text («القلب», «العضلات») — previously the
  // PDF-library search returned nothing for the natural query form.
  // Guards keep >=3 stem chars so short words (e.g. «الى») are untouched.
  function stemToken(tok) {
    if (/^[\u0600-\u06FF]+$/.test(tok)) {
      var t = tok;
      t = t.replace(/^(وال|فال|بال|كال|لل|ال)/, function (m) { return t.length - m.length >= 3 ? '' : m; });
      // v5.174: broken plurals matched nothing in library search —
      // 'شريان/وريد/عظم/عصب/غدة/طبيب' vs 'الشرايين والأوردة…' was 0/6.
      if (BROKEN_PLURAL[t]) return BROKEN_PLURAL[t];
      t = t.replace(/^(و|ف|ب|ل)(?=[\u0600-\u06FF]{4,})/, '');
      if (BROKEN_PLURAL[t]) return BROKEN_PLURAL[t];
      t = t.replace(/(ات|ون|ين|ها|هم|هن|نا|كم|كن|ه)$/, function (m) { return t.length - m.length >= 3 ? '' : m; });
      return BROKEN_PLURAL[t] || t;
    }
    if (!/^[a-z][a-z'-]*$/.test(tok) || tok.length < 5) return tok;
    // v5.173: blind -es stripping broke e-final medical words — arteries
    // stemmed 'arteri', nerves 'nerv', muscles 'muscl', bones 'bon', so a
    // singular query found nothing in plural library text (and reverse).
    if (/ies$/.test(tok)) return tok.slice(0, -3) + 'y';
    if (/(?:s|x|z|ch|sh)es$/.test(tok)) return tok.slice(0, -2);
    if (/ss$/.test(tok)) return tok; // 'class' is not a plural of 'clas'
    return tok.replace(/(ing|edly|ed|s)$/, function (m, suf, off, whole) {
      return whole.length - suf.length >= 3 ? '' : m;
    });
  }

  // v5.166 perf: memoise stems (library vocabulary repeats heavily; the
  // Arabic/English stem regexes ran per token per keystroke-search).
  var _stemCache = typeof Map !== 'undefined' ? new Map() : null;
  function stemCached(tok) {
    if (!_stemCache) return stemToken(tok);
    var hit = _stemCache.get(tok);
    if (hit !== undefined) return hit;
    var out = stemToken(tok);
    if (_stemCache.size > 20000) _stemCache.clear();
    _stemCache.set(tok, out);
    return out;
  }
  function tokenize(text) {
    return normalizeSearchText(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(stemCached);
  }

  /* ---------------- sources ---------------- */

  var SOURCE_KINDS = {
    pdf: 'pdf', pptx: 'pptx', ppt: 'pptx', slides: 'pptx', docx: 'docx', doc: 'docx',
    txt: 'text', text: 'text', note: 'text', notes: 'text', md: 'text',
    audio: 'audio', mp3: 'audio', wav: 'audio', m4a: 'audio',
    video: 'video', mp4: 'video', mov: 'video', mkv: 'video', image: 'image', png: 'image', jpg: 'image', jpeg: 'image',
    web: 'web', url: 'web', html: 'web'
  };

  function numOrNull(v) {
    // v5.172: page:true became page 1, page:'٧' fell back to position,
    // startSec:'' became 0. Only numbers/numeric strings (Arabic folded).
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    if (typeof v === 'string' && v.trim() !== '') {
      var n = Number(normalizeSearchText(v).trim());
      return Number.isFinite(n) ? n : null;
    }
    return null;
  }

  function unitText(u) { return isObj(u) ? trim(u.text != null ? u.text : (u.content != null ? u.content : u.body)) : trim(u); }

  // Normalise any caller-shaped source into one contract:
  // { id, kind, title, lang, units:[{index,text,page?,slide?,startSec?,endSec?}],
  //   text, charCount, valid, errors, warnings }
  // Locators come only from the input (page/slide numbers, timestamps); when
  // the caller supplies ordered pages/slides without numbers we number them
  // by position, which is a fact about the supplied array, not an invention.
  function normalizeSource(input, opts) {
    opts = opts || {};
    var errors = [], warnings = [];
    if (!isObj(input)) {
      return { id: '', kind: 'text', title: '', lang: '', units: [], text: '', charCount: 0,
        valid: false, errors: [issue('source_not_object', 'Source must be an object.')], warnings: warnings };
    }
    var kind = own(SOURCE_KINDS, trim(input.kind || input.type).toLowerCase()) || '';
    if (!kind) {
      // v5.174: a source named 'lecture.mp3' / a YouTube URL with no kind
      // defaulted to text, losing time locators. Infer from extension/URL.
      var hint = trim(input.url || input.fileName || input.filename || input.name || input.title).toLowerCase();
      var ext = (hint.match(/\.([a-z0-9]{2,5})(?:[?#].*)?$/) || [])[1] || '';
      kind = own(SOURCE_KINDS, ext) || (/youtube\.com|youtu\.be|vimeo\.com/.test(hint) ? 'video' : '');
      if (kind) warnings.push(issue('kind_inferred', 'Source kind inferred as ' + kind + ' from its name/URL.'));
    }
    if (!kind) { kind = 'text'; warnings.push(issue('unknown_kind_defaulted', 'Unknown source kind; treated as text.')); }
    var title = stripPlaceholders(trim(input.title || input.name || opts.title || ''));
    if (!title) warnings.push(issue('missing_title', 'Source has no title; citations will use its id.'));

    var rawUnits = null, unitKind = 'offset';
    if (Array.isArray(input.pages)) { rawUnits = input.pages; unitKind = 'page'; }
    else if (Array.isArray(input.slides)) { rawUnits = input.slides; unitKind = 'slide'; }
    else if (Array.isArray(input.segments)) { rawUnits = input.segments; unitKind = 'time'; }
    else if (Array.isArray(input.units)) { rawUnits = input.units; unitKind = kind === 'pdf' ? 'page' : (kind === 'pptx' ? 'slide' : ((kind === 'audio' || kind === 'video') ? 'time' : 'offset')); }

    var units = [];
    if (rawUnits) {
      rawUnits.forEach(function (u, i) {
        var text = unitText(u);
        if (!text) { warnings.push(issue('empty_unit_skipped', 'Empty unit skipped.', { unitIndex: i })); return; }
        var unit = { index: units.length, text: text };
        var o = isObj(u) ? u : {};
        // v5.165: extractors that nest position under unit.locator
        // ({locator:{page:3}}) previously lost it and citations fell back
        // to a vague offset — honour the nested locator too.
        var nested = isObj(o.locator) ? o.locator : {};
        var page = numOrNull(o.page != null ? o.page : (o.pageNumber != null ? o.pageNumber : nested.page));
        var slide = numOrNull(o.slide != null ? o.slide : (o.slideNumber != null ? o.slideNumber : nested.slide));
        var start = numOrNull(o.startSec != null ? o.startSec : (o.start != null ? o.start : (o.fromSec != null ? o.fromSec : nested.startSec)));
        var end = numOrNull(o.endSec != null ? o.endSec : (o.end != null ? o.end : (o.toSec != null ? o.toSec : nested.endSec)));
        if (unitKind === 'page') unit.page = page != null && page > 0 ? Math.round(page) : i + 1;
        if (unitKind === 'slide') unit.slide = slide != null && slide > 0 ? Math.round(slide) : i + 1;
        if (page != null && page > 0 && unit.page == null) unit.page = Math.round(page);
        if (slide != null && slide > 0 && unit.slide == null) unit.slide = Math.round(slide);
        if (start != null && start >= 0) unit.startSec = start;
        if (end != null && (unit.startSec == null || end >= unit.startSec)) unit.endSec = end;
        else if (end != null) warnings.push(issue('end_before_start_dropped', 'Segment end before start; end dropped.', { unitIndex: i }));
        units.push(unit);
      });
    } else {
      var whole = trim(input.text != null ? input.text : (input.content != null ? input.content : input.body));
      var pp = whole ? whole.split(/^(?:-{2,}\s*)?(?:page|صفحة)\s*([\d\u0660-\u0669]+)\s*(?:-{2,}|[:\-])?\s*$/im) : null;
      if (pp && pp.length > 2) { if (trim(pp[0])) units.push({ index: 0, text: trim(pp[0]) });
        for (var pi = 1; pi < pp.length; pi += 2) {
          var ptxt = trim(pp[pi + 1] || ''); if (!ptxt) continue;
          var punit = { index: units.length, text: ptxt }, pnum = numOrNull(pp[pi]);
          if (pnum > 0) punit.page = Math.round(pnum); units.push(punit); }
      } else if (whole) {
        // Form-feed separated text is how several extractors join PDF pages.
        var parts = whole.split('\f');
        parts.forEach(function (p, i) {
          var text = trim(p);
          if (!text) return;
          var unit = { index: units.length, text: text };
          if (kind === 'pdf' && parts.length > 1) unit.page = i + 1;
          if (kind === 'pptx' && parts.length > 1) unit.slide = i + 1;
          units.push(unit);
        });
      }
    }
    if (!units.length) errors.push(issue('source_empty', 'Source has no readable text.'));

    var text2 = units.map(function (u) { return u.text; }).join('\n\n');
    var id = trim(input.id || input.sourceId) || ('src-' + hashId(kind + '|' + title + '|' + text2.slice(0, 4000) + '|' + text2.length));
    var lang = trim(input.lang || input.language) || (/[\u0600-\u06FF]/.test(text2) ? 'ar' : 'en');
    return {
      id: id, kind: kind, title: title || id, lang: lang, units: units,
      text: text2, charCount: text2.length,
      valid: errors.length === 0, errors: errors, warnings: warnings
    };
  }

  /* ---------------- chunking with locators ---------------- */

  function splitSentences(text) {
    var guarded = str(text).replace(/\b(e)\.(g)\.|\b(i)\.(e)\./g, '$1$3\u0001$2$4\u0001')
      .replace(/\b(Dr|Mr|Mrs|Ms|Prof|vs|etc|Fig|No)\./g, '$1\u0001').replace(/\b([A-Z])\.(?=\s+[A-Z])/g, '$1\u0001');
    var parts = guarded.match(/[^.!?؟\n]+[.!?؟]*\s*/g);
    if (parts) parts = parts.map(function (p) { return p.replace(/\u0001/g, '.'); });
    return (parts || [str(text)]).map(function (p) { return p; }).filter(function (p) { return trim(p); });
  }

  // Split one unit's text into <=maxChars pieces on sentence/paragraph
  // boundaries where possible, tracking the char offset of each piece.
  function splitUnitText(text, maxChars) {
    var pieces = [], buf = '', bufStart = 0, cursor = 0;
    function flush() { if (trim(buf)) pieces.push({ text: trim(buf), charStart: bufStart, charEnd: bufStart + buf.length }); buf = ''; }
    var segments = [];
    str(text).split(/\n{2,}/).forEach(function (para) {
      splitSentences(para).forEach(function (s) { segments.push(s); });
    });
    segments.forEach(function (seg) {
      var at = str(text).indexOf(seg.trim().slice(0, 40), cursor);
      var segStart = at >= 0 ? at : cursor;
      cursor = segStart + seg.trim().length;
      if (seg.length > maxChars) {           // one huge sentence: hard-split
        flush();
        var rest = seg.trim(), base = segStart;
        while (rest.length > maxChars) {
          var cut = rest.lastIndexOf(' ', maxChars);
          if (cut < maxChars * 0.4) cut = maxChars;
          pieces.push({ text: trim(rest.slice(0, cut)), charStart: base, charEnd: base + cut });
          base += cut; rest = rest.slice(cut).trim();
        }
        if (rest) { buf = rest; bufStart = base; }
        return;
      }
      if (buf && buf.length + seg.length > maxChars) flush();
      if (!buf) bufStart = segStart;
      buf += seg;
    });
    flush();
    return pieces;
  }

  function locatorOf(source, unit, piece) {
    var loc = { type: 'offset', unitIndex: unit.index, charStart: piece.charStart, charEnd: piece.charEnd };
    if (unit.page != null) { loc.type = 'page'; loc.page = unit.page; }
    else if (unit.slide != null) { loc.type = 'slide'; loc.slide = unit.slide; }
    else if (unit.startSec != null) {
      loc.type = 'time';
      // Interpolate inside a timed segment by character share; flagged as
      // estimated so the UI never presents it as an exact transcript time.
      var span = Math.max(1, unit.text.length);
      var dur = unit.endSec != null ? Math.max(0, unit.endSec - unit.startSec) : null;
      if (dur != null && (piece.charStart > 0 || piece.charEnd < unit.text.length)) {
        loc.startSec = Math.round((unit.startSec + dur * (piece.charStart / span)) * 10) / 10;
        loc.endSec = Math.round((unit.startSec + dur * (piece.charEnd / span)) * 10) / 10;
        loc.timeEstimated = true;
      } else {
        loc.startSec = unit.startSec;
        if (unit.endSec != null) loc.endSec = unit.endSec;
      }
    }
    return loc;
  }

  // chunkSource(source, {maxChars}) -> [{id, sourceId, sourceTitle, index,
  // text, locator}] . Accepts a raw or already-normalised source.
  function chunkSource(input, opts) {
    opts = opts || {};
    // v5.165: only an already-normalised source (units carry numeric
    // index) may skip normalizeSource; raw units with nested locators
    // were bypassing it and losing page/slide positions.
    var preNorm = input && Array.isArray(input.units) && input.id && input.units.every(function (u) { return isObj(u) && typeof u.index === 'number' && typeof u.text === 'string'; });
    var source = preNorm ? input : normalizeSource(input, opts);
    // v5.170: an explicit small cap (maxChars:50) was overridden by a 120
    // floor, handing callers chunks more than twice the size they asked
    // for (same class as the v5.169 cited-excerpt cap). Respect an
    // explicit finite cap down to 20; default 900, safety ceiling 8000.
    // v5.172: maxChars:true floored to 20-char chunks; '٥٠٠' defaulted.
    var askedChars = typeof opts.maxChars === 'number' ? opts.maxChars
      : typeof opts.maxChars === 'string' && opts.maxChars.trim() !== '' ? Number(normalizeSearchText(opts.maxChars).trim()) : NaN;
    var maxChars = isFinite(askedChars) && askedChars > 0
      ? Math.max(20, Math.min(8000, Math.round(askedChars))) : 900;
    var chunks = [];
    (source.units || []).forEach(function (unit) {
      splitUnitText(unit.text, maxChars).forEach(function (piece) {
        var idx = chunks.length;
        chunks.push({
          id: source.id + '#c' + idx,
          sourceId: source.id,
          sourceTitle: source.title,
          index: idx,
          text: piece.text,
          locator: locatorOf(source, unit, piece)
        });
      });
    });
    return chunks;
  }

  function formatTime(sec) {
    // v5.167: Infinity rendered 'Infinity:NaN:NaN' in citations.
    var s = (typeof sec === 'number' || (typeof sec === 'string' && sec.trim() !== '')) && isFinite(Number(sec)) ? Math.max(0, Math.round(Number(sec))) : 0; // v5.172: true -> '0:01'
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    var mm = (h && m < 10 ? '0' : '') + m, ss = (r < 10 ? '0' : '') + r;
    return h ? h + ':' + mm + ':' + ss : m + ':' + ss;
  }

  // v5.165: page/slide locators must be positive integers; 0/negative/NaN
  // previously rendered as «p. 0»/«p. -3» — a fabricated-looking citation.
  function validPosInt(v) { var n = numOrNull(v); return n != null && Number.isInteger(n) && n > 0 ? n : null; } // v5.172: true/[3] -> 1/3, '٣' -> null
  function cleanLocator(locator) {
    var loc = isObj(locator) ? clone(locator) : {};
    if (loc.page != null) { var pg = validPosInt(loc.page); if (pg) loc.page = pg; else delete loc.page; }
    if (loc.slide != null) { var sl = validPosInt(loc.slide); if (sl) loc.slide = sl; else delete loc.slide; }
    // v5.172: startSec:true/'' rendered 'at 0:01'/'at 0:00' — invented time.
    if (loc.startSec != null) { var ss = numOrNull(loc.startSec); if (ss != null && ss >= 0) loc.startSec = ss; else delete loc.startSec; }
    if (loc.endSec != null) { var es = numOrNull(loc.endSec); if (es != null && es >= 0) loc.endSec = es; else delete loc.endSec; }
    // v5.169: endSec before startSec rendered a reversed range («1:40–0:50»).
    if (loc.startSec != null && loc.endSec != null && Number(loc.endSec) < Number(loc.startSec)) delete loc.endSec;
    if (loc.type === 'page' && loc.page == null) loc.type = 'offset';
    if (loc.type === 'slide' && loc.slide == null) loc.type = 'offset';
    return loc;
  }
  function formatLocator(locator, lang) {
    var loc = cleanLocator(locator);
    var ar = lang === 'ar';
    if (loc.page != null) return ar ? 'ص ' + loc.page : 'p. ' + loc.page;
    if (loc.slide != null) return ar ? 'شريحة ' + loc.slide : 'slide ' + loc.slide;
    if (loc.startSec != null) {
      var t = formatTime(loc.startSec) + (loc.endSec != null ? '–' + formatTime(loc.endSec) : '');
      return (ar ? 'عند ' : 'at ') + t + (loc.timeEstimated ? (ar ? ' (تقريبي)' : ' (approx.)') : '');
    }
    // v5.173: a section/chapter locator rendered 'position unspecified'
    // even though the source named the section — a real locator was lost.
    if (trim(loc.section)) return ar ? 'قسم ' + trim(loc.section) : 'section ' + trim(loc.section);
    if (loc.chapter != null && trim(loc.chapter) !== '') return ar ? 'فصل ' + trim(loc.chapter) : 'chapter ' + trim(loc.chapter);
    if (loc.unitIndex != null) return ar ? 'موضع ' + (loc.unitIndex + 1) : 'section ' + (loc.unitIndex + 1);
    return ar ? 'موضع غير محدد' : 'position unspecified';
  }

  /* ---------------- citations ---------------- */

  // Build a citation from a real chunk. Returns null for anything that is not
  // a chunk with a locator — callers must not fabricate citations by hand.
  function makeCitation(chunk, opts) {
    opts = opts || {};
    if (!isObj(chunk) || !trim(chunk.sourceId) || !isObj(chunk.locator)) return null;
    var lang = opts.lang || (/[\u0600-\u06FF]/.test(str(chunk.sourceTitle)) ? 'ar' : 'en');
    var title = stripPlaceholders(trim(chunk.sourceTitle || opts.title || chunk.sourceId));
    var loc = cleanLocator(chunk.locator);
    var citation = {
      id: 'cit-' + hashId(chunk.sourceId + '|' + str(chunk.id) + '|' + JSON.stringify(loc)),
      sourceId: chunk.sourceId,
      chunkId: trim(chunk.id) || null,
      title: title,
      locator: loc,
      label: title + ' — ' + formatLocator(loc, lang),
      lang: lang
    };
    citation.openTarget = openTarget(citation);
    return citation;
  }

  // Descriptor for the UI to open the cited place. Pure data: nothing opens
  // until the coordinator/UI acts on it.
  function openTarget(citation) {
    if (!isObj(citation) || !trim(citation.sourceId) || !isObj(citation.locator)) return null;
    return {
      type: 'source',
      action: 'open-source',
      sourceId: citation.sourceId,
      chunkId: citation.chunkId || null,
      locator: clone(citation.locator),
      executed: false
    };
  }

  function registryMaps(registry) {
    var sources = [], chunks = [];
    if (Array.isArray(registry)) chunks = registry;
    else if (isObj(registry)) {
      sources = arr(registry.sources);
      chunks = arr(registry.chunks);
      sources.forEach(function (s) { if (s && Array.isArray(s.chunks)) chunks = chunks.concat(s.chunks); });
    }
    // v5.172: sourceId '__proto__'/'constructor' resolved to inherited
    // members, so an INVENTED citation validated as real.
    var bySource = Object.create(null), byChunk = Object.create(null);
    sources.forEach(function (s) { if (s && s.id) bySource[s.id] = s; });
    chunks.forEach(function (c) {
      if (!c) return;
      if (c.id) byChunk[c.id] = c;
      if (c.sourceId && !bySource[c.sourceId]) bySource[c.sourceId] = { id: c.sourceId, title: c.sourceTitle || '' };
    });
    return { bySource: bySource, byChunk: byChunk, hasChunks: chunks.length > 0 };
  }

  function locatorMatches(cited, real) {
    if (!isObj(cited) || !isObj(real)) return false;
    if (real.page != null) return numOrNull(cited.page) != null && numOrNull(cited.page) === numOrNull(real.page); // v5.172: page:true matched page 1
    if (real.slide != null) return numOrNull(cited.slide) != null && numOrNull(cited.slide) === numOrNull(real.slide);
    if (real.startSec != null) {
      var s = Number(cited.startSec);
      if (!Number.isFinite(s)) return false;
      var lo = real.startSec - 1, hi = (real.endSec != null ? real.endSec : real.startSec) + 1;
      return s >= lo && s <= hi;
    }
    return Number(cited.unitIndex) === Number(real.unitIndex);
  }

  // validateCitation(citation, registry) -> {valid, errors}
  // registry: {sources:[], chunks:[]} or a bare chunk array. A citation that
  // points at a source/chunk/locator not in the registry is rejected as
  // invented — this is the gate that keeps hallucinated references out.
  function validateCitation(citation, registry) {
    var errors = [];
    if (!isObj(citation)) return { valid: false, errors: [issue('citation_not_object', 'Citation must be an object.')] };
    if (hasPlaceholder(citation.label) || hasPlaceholder(citation.title)) {
      errors.push(issue('placeholder_citation', 'Placeholder citation like [S1] is not a real citation.'));
    }
    if (!trim(citation.sourceId)) errors.push(issue('missing_source_id', 'Citation has no sourceId.'));
    if (!isObj(citation.locator)) errors.push(issue('missing_locator', 'Citation has no locator.'));
    if (errors.length) return { valid: false, errors: errors };

    var maps = registryMaps(registry);
    var source = maps.bySource[citation.sourceId];
    if (!source) {
      errors.push(issue('unknown_source', 'Cited source is not in the registry (invented citation).', { sourceId: citation.sourceId }));
      return { valid: false, errors: errors };
    }
    if (citation.chunkId) {
      var chunk = maps.byChunk[citation.chunkId];
      if (!chunk) {
        errors.push(issue('unknown_chunk', 'Cited chunk is not in the registry (invented citation).', { chunkId: citation.chunkId }));
      } else {
        if (chunk.sourceId !== citation.sourceId) {
          errors.push(issue('chunk_source_mismatch', 'Cited chunk belongs to a different source.'));
        }
        if (!locatorMatches(citation.locator, chunk.locator)) {
          errors.push(issue('locator_mismatch', 'Cited locator does not match the chunk locator (invented position).'));
        }
      }
    } else if (maps.hasChunks) {
      // No chunk id: the locator must still land on a real chunk of the source.
      var landed = Object.keys(maps.byChunk).some(function (id) {
        var c = maps.byChunk[id];
        return c.sourceId === citation.sourceId && locatorMatches(citation.locator, c.locator);
      });
      if (!landed) errors.push(issue('locator_not_in_source', 'Cited locator does not exist in the source (invented position).'));
    }
    return { valid: errors.length === 0, errors: errors };
  }

  /* ---------------- local search over chunks ---------------- */

  function snippetFor(text, queryTokens, maxLen) {
    var raw = str(text);
    var norm = normalizeSearchText(raw);
    var at = -1;
    queryTokens.forEach(function (t) {
      var i = norm.indexOf(t);
      if (i >= 0 && (at < 0 || i < at)) at = i;
    });
    if (at < 0) at = 0;
    var start = Math.max(0, at - 60);
    var snip = raw.slice(start, start + (maxLen || 220)).trim();
    return (start > 0 ? '…' : '') + snip + (start + snip.length < raw.length ? '…' : '');
  }

  // searchChunks(chunks, query, {limit, lang}) -> ranked
  // [{chunkId, sourceId, score, matchedTerms, snippet, locator, label}]
  // Fully local: normalised token overlap + phrase bonus, deterministic order.
  // v5.169 perf: repeat searchChunks re-normalised + re-tokenised +
  // re-stemmed every chunk (~380ms on 2000 chunks, every keystroke).
  // WeakMap cache keyed by chunk object, verified against raw text/title
  // so an edited chunk re-indexes (same stale rule as hybridSearch).
  var chunkIndexCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function chunkIndex(chunk) {
    var hit = chunkIndexCache && chunkIndexCache.get(chunk);
    if (hit && hit.text === chunk.text && hit.title === (chunk.sourceTitle || '')) return hit;
    var norm = normalizeSearchText(chunk.text);
    var freq = Object.create(null);
    norm.split(/[^\p{L}\p{N}]+/u).filter(Boolean).forEach(function (t) {
      var s = stemCached(t); freq[s] = (freq[s] || 0) + 1;
    });
    var entry = { text: chunk.text, title: chunk.sourceTitle || '', norm: norm, freq: freq,
      titleTokens: chunk.sourceTitle ? tokenize(chunk.sourceTitle) : [] };
    if (chunkIndexCache) chunkIndexCache.set(chunk, entry);
    return entry;
  }
  function searchChunks(chunks, query, opts) {
    opts = opts || {};
    var qTokens = tokenize(query);
    if (!qTokens.length || !Array.isArray(chunks)) return [];
    var qSet = Object.create(null); // 'constructor' as a query token must not hit Object.prototype
    qTokens.forEach(function (t) { qSet[t] = true; });
    var phrase = normalizeSearchText(trim(query));
    // v5.167: limit:0/-3 fell through `|| 10`/max(1,..) and returned a
    // hit the caller explicitly capped away.
    if (opts.limit != null && isFinite(Number(opts.limit)) && Number(opts.limit) <= 0) return [];
    var limit = Math.max(1, Math.min(100, Math.round(typeof opts.limit === 'boolean' ? NaN : Number(opts.limit)) || 10)); // v5.172: limit:true -> 1
    var results = [];
    chunks.forEach(function (chunk, i) {
      if (!isObj(chunk) || !trim(chunk.text)) return;
      // v5.166 perf: normalise once (was tokenize + a second full
      // normalizeSearchText for the phrase check) and defer snippet +
      // citation building until after sort/slice — with 2000 matching
      // chunks they were built 2000x to show 10 (251ms -> see notes).
      var ix = chunkIndex(chunk);
      var norm = ix.norm;
      // Prefilter: stemming only trims token edges, so a matching stem is
      // always a substring of the normalised text — chunks without any
      // query stem as substring cannot match.
      var anyStem = false;
      for (var qi = 0; qi < qTokens.length; qi++) { if (norm.indexOf(qTokens[qi]) >= 0) { anyStem = true; break; } }
      // v5.174: the substring assumption fails for broken plurals — stem
      // 'شريان' is not a substring of 'الشرايين', so the prefilter dropped
      // every such chunk before the stem index could match it.
      if (!anyStem) {
        for (var qj = 0; qj < qTokens.length && !anyStem; qj++) {
          var qt = qTokens[qj], forms = (BROKEN_FORMS[qt] || []).concat(/^[a-z]+$/.test(qt) ? [qt + 's', qt + 'es', qt.replace(/y$/, 'ies')] : []);
          for (var fi = 0; fi < forms.length; fi++) if (norm.indexOf(forms[fi]) >= 0) { anyStem = true; break; }
        }
      }
      if (!anyStem) return;
      var matched = [], seenTok = Object.create(null);
      qTokens.forEach(function (t) { if (ix.freq[t] && !seenTok[t]) { seenTok[t] = true; matched.push(t); } });
      if (!matched.length) return;
      var score = 0;
      matched.forEach(function (t) { score += 2 + Math.min(3, ix.freq[t] - 1) * 0.5; });
      score += (matched.length / qTokens.length) * 4;              // coverage
      if (phrase.length > 2 && norm.indexOf(phrase) >= 0) score += 5;
      if (ix.titleTokens.some(function (t) { return qSet[t]; })) score += 1;
      results.push({ chunk: chunk, score: Math.round(score * 100) / 100,
        matchedTerms: matched, _order: typeof chunk.index === 'number' ? chunk.index : i });
    });
    results.sort(function (a, b) { return b.score - a.score || a._order - b._order; });
    return results.slice(0, limit).map(function (r) {
      var citation = makeCitation(r.chunk, opts);
      return {
        chunkId: r.chunk.id || null, sourceId: r.chunk.sourceId,
        score: r.score, matchedTerms: r.matchedTerms,
        snippet: snippetFor(r.chunk.text, qTokens),
        locator: clone(r.chunk.locator),
        label: citation ? citation.label : formatLocator(r.chunk.locator, opts.lang)
      };
    });
  }

  /* ---------------- link proposals (never auto-executed) ---------------- */

  var PROPOSAL_KINDS = { card: 'flashcard', flashcard: 'flashcard', cards: 'flashcard',
    question: 'exam-question', 'exam-question': 'exam-question', exam: 'exam-question', mcq: 'exam-question',
    anatomy: 'anatomy', structure: 'anatomy' };

  // linkProposal({kind, chunk|citation, payload, registry}) -> proposal.
  // The proposal is inert data awaiting human approval; this module has no
  // code path that creates a card, question or anatomy link.
  function linkProposal(input) {
    input = isObj(input) ? input : {};
    var errors = [];
    var kind = own(PROPOSAL_KINDS, trim(input.kind || input.type).toLowerCase()) || '';
    if (!kind) errors.push(issue('unknown_proposal_kind', 'Proposal kind must be card, question or anatomy.'));
    var citation = isObj(input.citation) ? clone(input.citation)
      : (isObj(input.chunk) ? makeCitation(input.chunk, input) : null);
    if (!citation) errors.push(issue('missing_citation', 'Proposal needs a chunk or citation so it stays source-grounded.'));
    else if (input.registry) {
      var v = validateCitation(citation, input.registry);
      if (!v.valid) errors = errors.concat(v.errors);
    }
    var payload = isObj(input.payload) ? clone(input.payload) : {};
    if (kind === 'flashcard' && !trim(payload.front || payload.question)) {
      errors.push(issue('missing_card_front', 'Flashcard proposal needs payload.front.'));
    }
    if (kind === 'exam-question' && !trim(payload.text || payload.question)) {
      errors.push(issue('missing_question_text', 'Exam-question proposal needs payload.text.'));
    }
    if (kind === 'anatomy' && !trim(payload.structureId || payload.structure || payload.name)) {
      errors.push(issue('missing_structure', 'Anatomy proposal needs payload.structureId.'));
    }
    return {
      id: 'prop-' + hashId(kind + '|' + JSON.stringify(citation) + '|' + JSON.stringify(payload)),
      kind: kind || trim(input.kind || input.type).toLowerCase(),
      status: 'awaiting-approval',
      requiresApproval: true,
      autoExecute: false,
      executed: false,
      citation: citation,
      payload: payload,
      valid: errors.length === 0,
      errors: errors
    };
  }

  /* ---------------- Studio Outputs (source-grounded, approval-gated) ----
   * Deterministic extractive outputs from real chunks: report, summary,
   * flashcards, questions and a structural mind map. Every item carries the
   * citation of the chunk it came from; nothing is generated from outside
   * the source, nothing is sent anywhere, and nothing is saved by this
   * module — an output is inert data in 'awaiting-approval' until Fariss
   * approves it in-app, exactly like linkProposal. */
  var STUDIO_OUTPUT_KINDS = {
    report: 'report', summary: 'summary', flashcards: 'flashcards', cards: 'flashcards',
    questions: 'questions', exam: 'questions', mindmap: 'mindmap', 'mind-map': 'mindmap', map: 'mindmap',
    audio: 'audio', 'audio-summary': 'audio', podcast: 'audio',
    video: 'video', 'video-summary': 'video',
    infographic: 'infographic', info: 'infographic', poster: 'infographic'
  };
  // Hard local-media budgets. Plans are inert until Fariss approves saving;
  // rendering/downloading/speaking is a separate explicit in-app action and
  // nothing is uploaded or sent externally by this module.
  var MEDIA_LIMITS = {
    audio: { maxItems: 12, maxChars: 9000, maxDurationSec: 900, maxBytes: 25 * 1024 * 1024, memoryBudgetBytes: 32 * 1024 * 1024 },
    video: { maxItems: 8, maxChars: 5200, maxDurationSec: 480, maxBytes: 50 * 1024 * 1024, memoryBudgetBytes: 64 * 1024 * 1024, width: 640, height: 360, fps: 10 },
    infographic: { maxItems: 8, maxChars: 3600, maxBytes: 512 * 1024, memoryBudgetBytes: 4 * 1024 * 1024, width: 1080, maxHeight: 1920 }
  };
  function wrapSvgText(text, maxChars, maxLines) {
    var words = trim(text).split(/\s+/).filter(Boolean), lines = [], line = '';
    words.forEach(function (w) {
      if ((line + ' ' + w).trim().length > maxChars && line) { lines.push(line); line = w; }
      else line = (line + ' ' + w).trim();
    });
    if (line) lines.push(line);
    return lines.slice(0, maxLines || 4);
  }
  function infographicSvg(title, items, lang) {
    var width = MEDIA_LIMITS.infographic.width;
    var cardH = 178, height = Math.min(MEDIA_LIMITS.infographic.maxHeight, 190 + items.length * cardH + 70);
    var rtl = lang === 'ar';
    var parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img">',
      '<rect width="100%" height="100%" fill="#f7f5ff"/>',
      '<text x="' + (rtl ? width - 56 : 56) + '" y="78" font-family="Arial, sans-serif" font-size="42" font-weight="700" fill="#241b4d" text-anchor="' + (rtl ? 'end' : 'start') + '">' + escapeXml(trim(title).slice(0, 90)) + '</text>',
      '<text x="' + (rtl ? width - 56 : 56) + '" y="122" font-family="Arial, sans-serif" font-size="24" fill="#5b5470" text-anchor="' + (rtl ? 'end' : 'start') + '">' + escapeXml(rtl ? 'مستخرج محليًا من المصدر مع إحالات' : 'Extracted locally from source with citations') + '</text>'];
    items.forEach(function (item, i) {
      var y = 160 + i * cardH;
      parts.push('<rect x="48" y="' + y + '" width="' + (width - 96) + '" height="' + (cardH - 22) + '" rx="24" fill="#ffffff" stroke="#ddd6fe"/>');
      parts.push('<circle cx="' + (rtl ? width - 96 : 96) + '" cy="' + (y + 48) + '" r="28" fill="#6d28d9"/><text x="' + (rtl ? width - 96 : 96) + '" y="' + (y + 57) + '" font-family="Arial, sans-serif" font-size="26" font-weight="700" fill="#ffffff" text-anchor="middle">' + (i + 1) + '</text>');
      wrapSvgText(item.text || item.body || '', 58, 3).forEach(function (line, j) {
        parts.push('<text x="' + (rtl ? width - 150 : 150) + '" y="' + (y + 48 + j * 34) + '" font-family="Arial, sans-serif" font-size="27" fill="#241b4d" text-anchor="' + (rtl ? 'end' : 'start') + '">' + escapeXml(line) + '</text>');
      });
      parts.push('<text x="' + (rtl ? width - 150 : 150) + '" y="' + (y + cardH - 42) + '" font-family="Arial, sans-serif" font-size="21" fill="#6d28d9" text-anchor="' + (rtl ? 'end' : 'start') + '">' + escapeXml(trim(item.citation && item.citation.label).slice(0, 110)) + '</text>');
    });
    parts.push('<text x="56" y="' + (height - 28) + '" font-family="Arial, sans-serif" font-size="20" fill="#5b5470">APEX 27 · Zolai directed · local extractive · human medical review: no</text></svg>');
    return parts.join('');
  }

  function outputSentences(chunks, maxItems) {
    var seen = {}, out = [];
    (chunks || []).forEach(function (chunk) {
      if (!isObj(chunk) || !trim(chunk.text)) return;
      splitSentences(chunk.text).forEach(function (sent) {
        var t = stripPlaceholders(trim(sent));
        if (t.length < 25 || t.length > 420) return;
        var key = normalizeSearchText(t).slice(0, 80);
        if (seen[key]) return;
        seen[key] = true;
        out.push({ text: t, chunk: chunk });
      });
    });
    // Prefer information-dense sentences (numbers, definitions, lists).
    out.sort(function (a, b) {
      var score = function (x) {
        return (/\d/.test(x.text) ? 2 : 0) + (/[:：]/.test(x.text) ? 1 : 0) +
          (/(هو|هي|يعني|is|are|means|defined)/i.test(x.text) ? 1 : 0) + Math.min(2, x.text.length / 160);
      };
      return score(b) - score(a);
    });
    return out.slice(0, maxItems);
  }

  function keyTermOf(text) {
    var m = trim(text).match(/^([^:：\-–—]{2,60})[:：\-–—]\s*(.+)$/);
    if (m) return { term: trim(m[1]), rest: trim(m[2]) };
    var words = trim(text).split(/\s+/).filter(function (w) { return w.length > 3; });
    return { term: words.slice(0, 3).join(' '), rest: trim(text) };
  }

  // buildStudioOutput({kind, title, source|chunks, lang, maxItems, registry})
  function buildStudioOutput(input) {
    input = isObj(input) ? input : {};
    var kind = own(STUDIO_OUTPUT_KINDS, trim(input.kind || input.type).toLowerCase()) || '';
    var errors = [];
    if (!kind) errors.push(issue('unknown_output_kind', 'Studio output kind must be report, summary, flashcards, questions, mindmap, audio, video or infographic.'));
    var chunks = Array.isArray(input.chunks) ? input.chunks
      : (input.source ? chunkSource(input.source, input) : []);
    chunks = chunks.filter(function (c) { return isObj(c) && trim(c.text) && trim(c.sourceId) && isObj(c.locator); });
    if (!chunks.length) errors.push(issue('no_source_chunks', 'Studio output needs real source chunks with locators; nothing is invented.'));
    var maxItems = Math.max(1, Math.min(40, Math.round(typeof input.maxItems === 'boolean' ? NaN : Number(input.maxItems)) || 12)); // v5.172: maxItems:true -> 1
    var lang = input.lang || 'ar';
    var title = stripPlaceholders(trim(input.title || (chunks[0] && chunks[0].sourceTitle) || 'Studio output'));
    var items = [];
    if (kind && chunks.length) {
      if (kind === 'report') {
        chunks.slice(0, maxItems).forEach(function (chunk, i) {
          var sents = outputSentences([chunk], 4);
          if (!sents.length) return;
          items.push({ heading: (lang === 'ar' ? 'قسم ' : 'Section ') + (i + 1) + ' — ' + formatLocator(chunk.locator, lang),
            body: sents.map(function (s) { return s.text; }).join(' '), citation: makeCitation(chunk, { lang: lang }) });
        });
      } else if (kind === 'summary') {
        outputSentences(chunks, maxItems).forEach(function (s) {
          items.push({ text: s.text, citation: makeCitation(s.chunk, { lang: lang }) });
        });
      } else if (kind === 'flashcards') {
        outputSentences(chunks, maxItems).forEach(function (s) {
          var kt = keyTermOf(s.text);
          items.push({ front: kt.term, back: s.text, citation: makeCitation(s.chunk, { lang: lang }) });
        });
      } else if (kind === 'questions') {
        var sents = outputSentences(chunks, maxItems + 6);
        sents.slice(0, maxItems).forEach(function (s, i) {
          var kt = keyTermOf(s.text);
          var distractors = [];
          for (var j = 0; j < sents.length && distractors.length < 3; j++) {
            var other = keyTermOf(sents[(i + 1 + j) % sents.length].text).term;
            if (other && other !== kt.term && distractors.indexOf(other) < 0) distractors.push(other);
          }
          var options = [kt.term].concat(distractors);
          // Deterministic placement so the answer is not always first.
          var pos = parseInt(hashId(s.text), 16) % options.length;
          options.splice(0, 1); options.splice(pos, 0, kt.term);
          items.push({ text: (lang === 'ar' ? 'حسب المصدر، ما المصطلح الذي ينطبق عليه: ' : 'According to the source, which term fits: ') + kt.rest.slice(0, 220),
            options: options, correct: pos, explanation: s.text, citation: makeCitation(s.chunk, { lang: lang }) });
        });
      } else if (kind === 'mindmap') {
        chunks.slice(0, Math.min(8, maxItems)).forEach(function (chunk) {
          var sents = outputSentences([chunk], 3);
          if (!sents.length) return;
          items.push({ heading: formatLocator(chunk.locator, lang),
            children: sents.map(function (s) { return keyTermOf(s.text).term; }),
            citation: makeCitation(chunk, { lang: lang }) });
        });
      } else if (kind === 'audio' || kind === 'video' || kind === 'infographic') {
        var limit = MEDIA_LIMITS[kind];
        var mediaMax = Math.min(maxItems, limit.maxItems);
        var usedChars = 0;
        outputSentences(chunks, mediaMax * 2).forEach(function (s) {
          if (items.length >= mediaMax || usedChars + s.text.length > limit.maxChars) return;
          usedChars += s.text.length;
          var seconds = Math.max(4, Math.min(90, Math.ceil(s.text.length / 13)));
          items.push({
            heading: (kind === 'audio' ? (lang === 'ar' ? 'مقطع صوتي ' : 'Audio segment ') : kind === 'video' ? (lang === 'ar' ? 'مشهد ' : 'Scene ') : (lang === 'ar' ? 'بطاقة ' : 'Card ')) + (items.length + 1),
            text: s.text, body: s.text, script: s.text, narration: s.text,
            durationSec: seconds, citation: makeCitation(s.chunk, { lang: lang })
          });
        });
      }
    }
    if (kind && chunks.length && !items.length) {
      errors.push(issue('no_extractable_items', 'No extractable items were found in the source chunks.'));
    }
    var mediaPlan = null, svg = '';
    if (own(MEDIA_LIMITS, kind)) {
      var ml = MEDIA_LIMITS[kind];
      var totalChars = items.reduce(function (a, item) { return a + trim(item.text || item.body).length; }, 0);
      var duration = items.reduce(function (a, item) { return a + (Number(item.durationSec) || 0); }, 0);
      if (kind === 'infographic') svg = infographicSvg(title, items, lang);
      mediaPlan = {
        renderer: kind === 'audio' ? 'local-speech-or-existing-tts-after-approval' : kind === 'video' ? 'local-canvas-mediarecorder-after-approval' : 'local-svg-after-approval',
        requiresApprovalBeforeSave: true, requiresApprovalBeforeSend: true, externalSend: false,
        itemCount: items.length, totalChars: totalChars,
        estimatedDurationSec: kind === 'infographic' ? 0 : duration,
        estimatedBytes: kind === 'infographic' ? svg.length : kind === 'audio' ? Math.min(ml.maxBytes, duration * 16000) : Math.min(ml.maxBytes, duration * 180000),
        limits: clone(ml)
      };
    }
    var output = {
      id: 'studio-' + hashId(kind + '|' + title + '|' + chunks.map(function (c) { return c.id; }).join(',')),
      kind: kind || trim(input.kind || input.type).toLowerCase(),
      title: title, lang: lang, items: items, mediaPlan: mediaPlan, svg: svg || undefined,
      status: 'awaiting-approval', requiresApproval: true,
      autoExecute: false, executed: false, externalSend: false,
      attribution: { directedBy: 'Zolai', producedBy: 'local-extractive', humanMedicalReview: false, externalReview: false },
      valid: errors.length === 0, errors: errors
    };
    if (input.registry) {
      var v = validateStudioOutput(output, input.registry);
      if (!v.valid) { output.valid = false; output.errors = output.errors.concat(v.errors); }
    }
    return output;
  }

  function validateStudioOutput(output, registry) {
    var errors = [];
    if (!isObj(output)) return { valid: false, errors: [issue('output_not_object', 'Studio output must be an object.')] };
    if (!own(STUDIO_OUTPUT_KINDS, trim(output.kind).toLowerCase())) { // v5.172: kind '__proto__' passed as known
      errors.push(issue('unknown_output_kind', 'Unknown studio output kind.'));
    }
    if (output.externalSend !== false) errors.push(issue('external_send_not_allowed', 'Studio outputs must never auto-send externally.'));
    var items = arr(output.items);
    if (!items.length) errors.push(issue('no_items', 'Studio output has no items.'));
    if (items.length > 40) errors.push(issue('too_many_items', 'Studio output exceeds the 40-item cap.'));
    items.forEach(function (item, i) {
      if (!isObj(item)) { errors.push(issue('item_not_object', 'Studio output item must be an object.', { index: i })); return; } // v5.172: null item threw
      var text = [item.text, item.body, item.front, item.back, item.heading].filter(Boolean).join(' ');
      if (hasPlaceholder(text)) errors.push(issue('placeholder_in_output', 'Placeholder citation in studio output item.', { index: i }));
      if (!isObj(item.citation)) {
        errors.push(issue('item_without_citation', 'Every studio output item must carry a source citation.', { index: i }));
      } else if (registry) {
        var v = validateCitation(item.citation, registry);
        if (!v.valid) errors = errors.concat(v.errors);
      }
      if (output.kind === 'questions' && (!Array.isArray(item.options) || item.options.length < 2 || !item.options[item.correct])) {
        errors.push(issue('bad_question_options', 'Question item needs at least two options and a valid correct index.', { index: i }));
      }
    });
    if (own(MEDIA_LIMITS, output.kind)) {
      var ml = MEDIA_LIMITS[output.kind], plan = output.mediaPlan;
      if (!isObj(plan)) errors.push(issue('missing_media_plan', 'Media output needs a bounded local media plan.'));
      else {
        if (plan.externalSend !== false || plan.requiresApprovalBeforeSave !== true || plan.requiresApprovalBeforeSend !== true) {
          errors.push(issue('media_approval_gate_missing', 'Media output must require approval before save/send and never auto-send.'));
        }
        if (items.length > ml.maxItems) errors.push(issue('media_too_many_items', 'Media output exceeds its item cap.'));
        if (Number(plan.totalChars) > ml.maxChars) errors.push(issue('media_text_too_large', 'Media script exceeds its character cap.'));
        if (Number(plan.estimatedDurationSec) > ml.maxDurationSec) errors.push(issue('media_duration_too_large', 'Media output exceeds its duration cap.'));
        if (Number(plan.estimatedBytes) > ml.maxBytes) errors.push(issue('media_bytes_too_large', 'Media output exceeds its byte cap.'));
      }
      if (output.kind === 'infographic') {
        var svg = str(output.svg);
        if (!/^<svg[\s>]/.test(svg) || svg.length > ml.maxBytes) errors.push(issue('bad_infographic_svg', 'Infographic SVG is missing or exceeds its byte cap.'));
        if (/<\s*(script|foreignObject|iframe|object|embed|image|a)\b|\son\w+\s*=|(?:xlink:)?href\s*=\s*["'](?!#)/i.test(svg)) {
          errors.push(issue('unsafe_infographic_svg', 'Infographic SVG contains executable or external content.'));
        }
      }
    }
    return { valid: errors.length === 0, errors: errors };
  }

  // Approval is a state transition on inert data; saving remains the UI's
  // explicit, atomic action after this returns an approved copy.
  function approveStudioOutput(output, opts) {
    opts = opts || {};
    if (!isObj(output) || output.status !== 'awaiting-approval') {
      return { valid: false, errors: [issue('not_awaiting_approval', 'Only an awaiting-approval output can be approved.')] };
    }
    var approved = clone(output);
    approved.status = 'approved';
    approved.approvedBy = trim(opts.approvedBy) || 'Fariss in-app';
    approved.savePlan = approved.kind === 'flashcards' ? 'deck+cards'
      : approved.kind === 'questions' ? 'questions'
      : own(MEDIA_LIMITS, approved.kind) ? 'media-note' : 'note';
    return approved;
  }
  function rejectStudioOutput(output) {
    if (!isObj(output)) return { valid: false, errors: [issue('output_not_object', 'Studio output must be an object.')] };
    var rejected = clone(output);
    rejected.status = 'rejected'; rejected.executed = false;
    return rejected;
  }


  /* ---------------- Local learning analytics (no external tracking) ------
   * Deterministic join over records already on the device. Mastery comes
   * from retrieval evidence supplied by the app; reading alone is never
   * promoted. The weekly plan is a preview: adding tasks still needs the
   * student's explicit approval in the UI. */

  /* ---------------- Closed learning loop ----------------
   * One stable learningId joins source/objective/topic to cards, questions,
   * attempts, weakness diagnosis, plan action, anatomy/whiteboard repair,
   * retest and before/after outcome. A topic is never labelled weak from a
   * handful of attempts: evidence threshold + confidence are explicit. */
  var LEARNING_EVIDENCE_THRESHOLD = { minAttempts: 5, minDays: 2, minItems: 3 };
  function learningIdFor(input) {
    input = isObj(input) ? input : {};
    var anchor = [trim(input.sourceId || input.docId || input.documentId), trim(input.objectiveId || input.objective || input.topicId || input.id), trim(input.topicId || input.id || input.name)].join('|');
    return 'learn-' + hashId(anchor || 'unanchored');
  }
  function normalizeAttempts(topic, input) {
    var raw = arr(topic.evidence).concat(arr(topic.attempts));
    if (input && Array.isArray(input.evidence)) raw = raw.concat(input.evidence.filter(function (e) { return e && e.topicId === topic.id; }));
    if (input && Array.isArray(input.attempts)) raw = raw.concat(input.attempts.filter(function (e) { return e && (e.topicId === topic.id || e.learningId === topic.learningId); }));
    var seen = {};
    return raw.filter(isObj).map(function (e) {
      var ref = isObj(e.ref) ? e.ref : {};
      var ts = Number(e.ts || e.at || e.created || e.updated) || 0;
      var itemId = trim(e.itemId || e.cardId || e.questionId || ref.id || e.id);
      var ok = typeof e.ok === 'boolean' ? e.ok : typeof e.correct === 'boolean' ? e.correct : Number(e.rating) >= 3 ? true : Number(e.rating) === 1 || Number(e.rating) === 2 ? false : null;
      return { id: trim(e.id) || ('attempt-' + hashId(topic.id + '|' + itemId + '|' + ts)), itemId: itemId, kind: trim(e.kind || ref.type || 'attempt'),
        ok: ok, ts: ts, day: ts ? new Date(ts).toISOString().slice(0, 10) : '', sourceId: trim(e.sourceId || ref.sourceId || topic.docId), page: e.page || ref.page || null,
        phase: trim(e.phase || e.stage), interventionId: trim(e.interventionId) };
    }).filter(function (e) { return e.ok !== null && e.ts > 0 && e.kind !== 'read'; })
      .sort(function (a, b) { return a.ts - b.ts; })
      .filter(function (e) { if (seen[e.id]) return false; seen[e.id] = 1; return true; }).slice(-500);
  }
  function evidenceSummary(attempts, mastery) {
    var days = {}, items = {}, correct = 0;
    attempts.forEach(function (a) { if (a.day) days[a.day] = 1; if (a.itemId) items[a.itemId] = 1; if (a.ok) correct++; });
    var n = attempts.length, dayCount = Object.keys(days).length, itemCount = Object.keys(items).length;
    var thresholdMet = n >= LEARNING_EVIDENCE_THRESHOLD.minAttempts && dayCount >= LEARNING_EVIDENCE_THRESHOLD.minDays && itemCount >= LEARNING_EVIDENCE_THRESHOLD.minItems;
    var confidence = n >= 12 && dayCount >= 4 && itemCount >= 6 ? 'high' : thresholdMet ? 'medium' : 'low';
    return { attempts: n, correct: correct, mistakes: n - correct, accuracy: n ? Math.round(1000 * correct / n) / 1000 : null,
      days: dayCount, distinctItems: itemCount, firstAt: n ? attempts[0].ts : null, lastAt: n ? attempts[n - 1].ts : null,
      threshold: clone(LEARNING_EVIDENCE_THRESHOLD), thresholdMet: thresholdMet, confidence: confidence,
      sourceIds: Array.from(new Set(attempts.map(function (a) { return a.sourceId; }).filter(Boolean))).slice(0, 10),
      masteryAttempts: Math.max(0, Number(mastery && mastery.n) || 0) };
  }
  function classifyWeakness(attempts, summary, mastery, now) {
    if (!summary.thresholdMet) return { label: 'insufficient-evidence', isWeak: false, cause: 'unknown',
      reason: 'Not enough attempts/days/items to label weakness honestly.' };
    var recent = attempts.slice(-5), recentAcc = recent.filter(function (a) { return a.ok; }).length / Math.max(1, recent.length);
    var lastThreeWrong = attempts.length >= 3 && attempts.slice(-3).every(function (a) { return !a.ok; });
    var isWeak = summary.accuracy < 0.7 || recentAcc < 0.6 || lastThreeWrong || mastery.state === 'needs_revision';
    if (!isWeak) return { label: 'not-weak', isWeak: false, cause: 'none', reason: 'Evidence threshold met and recent retrieval is adequate.' };
    var firstSuccess = attempts.findIndex(function (a) { return a.ok; });
    var successesBeforeRecent = attempts.slice(0, Math.max(0, attempts.length - 3)).filter(function (a) { return a.ok; }).length;
    var gapDays = attempts.length > 1 ? (attempts[attempts.length - 1].ts - attempts[attempts.length - 2].ts) / 86400000 : 0;
    var staleDays = summary.lastAt ? (now - summary.lastAt) / 86400000 : 0;
    var cause = 'mixed';
    if (successesBeforeRecent >= 2 && (gapDays >= 7 || staleDays >= 7 || (mastery.retention != null && mastery.retention < 0.6))) cause = 'forgetting';
    else if (firstSuccess < 0 || successesBeforeRecent === 0 || summary.accuracy < 0.45) cause = 'comprehension';
    return { label: 'weak', isWeak: true, cause: cause, recentAccuracy: Math.round(1000 * recentAcc) / 1000,
      reason: cause === 'forgetting' ? 'Previously correct, then failed after a gap/low retention.' :
        cause === 'comprehension' ? 'Repeated failure without established prior success.' : 'Mixed evidence; repair concept then retest.' };
  }
  function beforeAfterOutcome(attempts, interventionAt) {
    var split = Number(interventionAt) || 0;
    if (!split) {
      var marked = attempts.filter(function (a) { return a.phase === 'retest' || a.phase === 'after'; });
      if (marked.length) split = marked[0].ts - 1;
    }
    if (!split) return { status: 'awaiting-retest', before: null, after: null, delta: null, verdict: 'insufficient' };
    function side(rows) { return rows.length ? { attempts: rows.length, accuracy: Math.round(1000 * rows.filter(function (a) { return a.ok; }).length / rows.length) / 1000,
      days: new Set(rows.map(function (a) { return a.day; })).size } : null; }
    var before = side(attempts.filter(function (a) { return a.ts <= split; }));
    var after = side(attempts.filter(function (a) { return a.ts > split; }));
    if (!before || !after || before.attempts < 3 || after.attempts < 3) return { status: 'insufficient-retest-evidence', interventionAt: split, before: before, after: after, delta: null, verdict: 'insufficient' };
    var delta = Math.round(1000 * (after.accuracy - before.accuracy)) / 1000;
    return { status: 'measured', interventionAt: split, before: before, after: after, delta: delta,
      verdict: delta >= 0.15 ? 'improved' : delta <= -0.15 ? 'regressed' : 'no-clear-change' };
  }
  function buildLearningLoop(topic, links, tasks, now) {
    var learningId = topic.learningId || learningIdFor(topic);
    var attempts = normalizeAttempts(Object.assign({}, topic, { learningId: learningId }), topic._input);
    var summary = evidenceSummary(attempts, topic.mastery);
    var diagnosis = classifyWeakness(attempts, summary, topic.mastery, now);
    var relatedLinks = arr(links).filter(function (l) { return l.learningId === learningId || (topic.docId && l.sourceId === topic.docId); });
    var planActions = arr(tasks).filter(isObj).filter(function (t) { return t.learningId === learningId || t.topicId === topic.id; }).slice(0, 20)
      .map(function (t) { return { id: trim(t.id), title: trim(t.title), date: trim(t.date), done: !!t.done, action: trim(t.target || t.action) }; });
    var interventionAt = topic.interventionAt || (planActions.find(function (t) { return t.done; }) || {}).completedAt || 0;
    var outcome = beforeAfterOutcome(attempts, interventionAt);
    var retestInDays = diagnosis.cause === 'comprehension' ? 1 : diagnosis.cause === 'forgetting' ? 3 : 2;
    var retest = diagnosis.isWeak ? { id: 'retest-' + hashId(learningId + '|' + summary.lastAt + '|' + diagnosis.cause), learningId: learningId,
      topicId: topic.id, dueInDays: retestInDays, action: diagnosis.cause === 'comprehension' ? 'source-whiteboard-then-retest' : 'retrieval-retest',
      requiresApproval: true, autoExecute: false, status: outcome.status === 'measured' ? 'completed' : 'proposed' } : null;
    var estimate = summary.accuracy == null ? null : Math.max(0, Math.min(1,
      summary.accuracy * 0.7 + (outcome.delta == null ? 0 : outcome.delta * 0.3) + (topic.mastery.retention == null ? 0 : topic.mastery.retention * 0.3)));
    return { learningId: learningId, topicId: topic.id, objective: topic.name, sourceId: topic.docId || summary.sourceIds[0] || null,
      sourceIds: summary.sourceIds, cardIds: relatedLinks.filter(function (l) { return l.kind === 'card'; }).map(function (l) { return l.recordId; }),
      questionIds: relatedLinks.filter(function (l) { return l.kind === 'question'; }).map(function (l) { return l.recordId; }),
      anatomyStructureIds: relatedLinks.filter(function (l) { return l.structureId; }).map(function (l) { return l.structureId; }),
      whiteboardAction: diagnosis.cause === 'comprehension' ? 'explain-source-then-retrieve' : null,
      attempts: attempts, evidence: summary, diagnosis: diagnosis, planActions: planActions, retest: retest,
      beforeAfter: outcome, updatedEstimate: estimate == null ? null : Math.round(1000 * estimate) / 1000,
      stage: outcome.status === 'measured' ? 'proved' : diagnosis.isWeak ? 'repair-retest' : summary.thresholdMet ? 'retain' : 'gather-evidence' };
  }

  function analyzeLearning(input) {
    input = isObj(input) ? input : {};
    var now = Number(input.now) || Date.now();
    var topics = arr(input.topics).filter(isObj).slice(0, 500).map(function (t) {
      var m = isObj(t.mastery) ? t.mastery : {};
      return {
        id: trim(t.id || t.name), name: trim(t.name || t.title || t.id), subjectId: t.subjectId || null,
        subjectName: trim(t.subjectName), docId: t.docId || null, docs: arr(t.docs).slice(0, 20),
        cards: Math.max(0, Number(t.cards) || 0), questions: Math.max(0, Number(t.questions) || 0),
        notes: Math.max(0, Number(t.notes) || 0), evidence: arr(t.evidence).slice(0, 500), attempts: arr(t.attempts).slice(0, 500), objective: trim(t.objective || t.name), interventionAt: Number(t.interventionAt) || 0, learningId: trim(t.learningId) || learningIdFor(t), _input: input,
        mastery: {
          state: trim(m.state) || 'not_studied', n: Math.max(0, Number(m.n) || 0),
          acc: Number.isFinite(Number(m.acc)) && m.acc != null ? Math.max(0, Math.min(1, Number(m.acc))) : null,
          retention: Number.isFinite(Number(m.retention)) && m.retention != null ? Math.max(0, Math.min(1, Number(m.retention))) : null,
          mistakes: Math.max(0, Number(m.mistakes) || 0), confidence: trim(m.confidence) || 'low'
        }
      };
    }).filter(function (t) { return t.id && t.name; });
    var stateWeight = { needs_revision: 100, learning: 75, developing: 60, introduced: 45, not_studied: 35, proficient: 15, mastered: 0 };
    topics.forEach(function (t) {
      var m = t.mastery;
      t.weaknessScore = Math.round((stateWeight[m.state] != null ? stateWeight[m.state] : 40)
        + (m.acc == null ? 8 : (1 - m.acc) * 35)
        + (m.retention == null ? 4 : (1 - m.retention) * 20)
        + Math.min(10, m.mistakes));
    });
    var weak = []; // filled after learning-loop evidence threshold below
    var counts = {};
    topics.forEach(function (t) { counts[t.mastery.state] = (counts[t.mastery.state] || 0) + 1; });
    var evidenced = topics.filter(function (t) { return t.mastery.n >= 3; });
    var masteryPercent = topics.length ? Math.round(100 * topics.reduce(function (a, t) {
      var base = { mastered: 1, proficient: 0.82, developing: 0.62, learning: 0.38, introduced: 0.18, needs_revision: 0.3, not_studied: 0 }[t.mastery.state] || 0;
      return a + base * (t.mastery.retention == null ? 1 : Math.max(0.35, t.mastery.retention));
    }, 0) / topics.length) : 0;

    var links = [];
    function addLink(kind, rec, label) {
      if (!isObj(rec)) return;
      var citation = isObj(rec.citation) ? rec.citation : null;
      var sourceId = trim(rec.sourceDocId || rec.documentId || rec.docId || (citation && citation.sourceId));
      var structureId = trim(rec.structureId || rec.anatomyStructureId || (isObj(rec.payload) ? (rec.payload.structureId || rec.payload.structure) : ''));
      if (!sourceId && !citation && !structureId) return;
      links.push({
        id: 'link-' + hashId(kind + '|' + trim(rec.id || rec.key) + '|' + sourceId + '|' + structureId),
        kind: kind, recordId: trim(rec.id || rec.key), label: trim(label || rec.title || rec.name || rec.text).slice(0, 160),
        sourceId: sourceId || null, citation: citation ? clone(citation) : null,
        structureId: structureId || null, learningId: trim(rec.learningId) || learningIdFor({ sourceId: sourceId, topicId: rec.topicId || rec.id, objective: rec.objective }), status: trim(rec.status) || 'linked'
      });
    }
    arr(input.cards).slice(0, 5000).forEach(function (c) { addLink('card', c, isObj(c.fields) && (c.fields.front || c.fields.Front)); });
    arr(input.questions).slice(0, 5000).forEach(function (q) { addLink('question', q, q.text); });
    arr(input.proposals).slice(0, 1000).forEach(function (p) {
      var v = isObj(p.value) ? p.value : p;
      addLink(trim(v.kind) === 'anatomy' ? 'anatomy' : trim(v.kind) || 'proposal', Object.assign({}, v, { id: v.id || p.key }), v.payload && (v.payload.front || v.payload.text || v.payload.structureId));
    });
    arr(input.links).slice(0, 5000).forEach(function (l) { addLink(trim(l.kind) || 'link', l, l.label); });
    var seenLinks = {};
    links = links.filter(function (l) { if (seenLinks[l.id]) return false; seenLinks[l.id] = 1; return true; }).slice(0, 1000);
    topics.forEach(function (t) { t.learningLoop = buildLearningLoop(t, links, arr(input.tasks), now); delete t._input; });
    weak = topics.filter(function (t) { return t.learningLoop.diagnosis.isWeak; })
      .sort(function (a, b) { return b.weaknessScore - a.weaknessScore || a.name.localeCompare(b.name); }).slice(0, 12);

    var start = input.startDate && /^\d{4}-\d{2}-\d{2}$/.test(input.startDate)
      ? new Date(input.startDate + 'T12:00:00') : new Date(now);
    var dailyMinutes = Math.max(20, Math.min(240, Math.round(Number(input.dailyMinutes) || 90)));
    var candidates = topics.slice().sort(function (a, b) { return Number(b.learningLoop.diagnosis.isWeak) - Number(a.learningLoop.diagnosis.isWeak) || b.weaknessScore - a.weaknessScore || a.name.localeCompare(b.name); })
      .filter(function (t) { return t.mastery.state !== 'mastered'; });
    var weeklyPlan = [];
    for (var d = 0; d < 7; d++) {
      var date = new Date(start.getTime() + d * 86400000);
      var ymd = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
      var sessions = [];
      var slots = candidates.length ? Math.min(3, Math.max(1, Math.floor(dailyMinutes / 30))) : 0;
      for (var j = 0; j < slots; j++) {
        var topic = candidates[(d * slots + j) % candidates.length];
        if (sessions.some(function (x) { return x.topicId === topic.id; })) continue;
        sessions.push({
          id: 'analytics-' + ymd + '-' + hashId(topic.id),
          topicId: topic.id, title: topic.name, date: ymd,
          minutes: 0, priority: topic.mastery.state === 'needs_revision' ? 'high' : 'med',
          subjectId: topic.subjectId, documentId: topic.docId || topic.docs[0] || null,
          reason: topic.mastery.state, weaknessScore: topic.weaknessScore,
          learningId: topic.learningId, loopStage: topic.learningLoop.stage, diagnosis: topic.learningLoop.diagnosis, evidence: topic.learningLoop.evidence, retest: topic.learningLoop.retest, action: topic.learningLoop.retest ? topic.learningLoop.retest.action : topic.cards ? 'review-cards' : topic.questions ? 'answer-questions' : 'read-source-then-retrieve'
        });
      }
      sessions.forEach(function (x) { x.minutes = Math.round(dailyMinutes / Math.max(1, sessions.length)); });
      weeklyPlan.push({ date: ymd, minutes: sessions.reduce(function (a, x) { return a + x.minutes; }, 0), sessions: sessions });
    }
    return {
      generatedAt: new Date(now).toISOString(), localOnly: true, externalTracking: false,
      requiresApprovalBeforePlanSave: true,
      totals: {
        topics: topics.length, evidencedTopics: evidenced.length,
        coveragePercent: topics.length ? Math.round(100 * evidenced.length / topics.length) : 0,
        masteryPercent: masteryPercent,
        cards: topics.reduce(function (a, t) { return a + t.cards; }, 0),
        questions: topics.reduce(function (a, t) { return a + t.questions; }, 0),
        links: links.length
      },
      masteryCounts: counts, weakTopics: weak, topics: topics, learningLoops: topics.map(function (t) { return t.learningLoop; }), evidenceThreshold: clone(LEARNING_EVIDENCE_THRESHOLD),
      weeklyPlan: weeklyPlan, sourceLinks: links,
      linkCounts: {
        cards: links.filter(function (l) { return l.kind === 'card' || l.kind === 'flashcard'; }).length,
        questions: links.filter(function (l) { return l.kind === 'question' || l.kind === 'exam-question'; }).length,
        anatomy: links.filter(function (l) { return l.kind === 'anatomy' || l.structureId; }).length
      },
      limits: ['Mastery is an estimate from local retrieval evidence, not a guarantee.',
        'Topics without retrieval evidence are not counted as mastered.',
        'No analytics data leaves the device from this function.']
    };
  }

  /* ---------------- Open export / import (citations + links) -------------
   * JSON package for records already on the device. Binary blobs and prefs
   * are excluded; document metadata and blobId references are preserved with
   * an explicit warning. Secret-shaped keys/values are stripped recursively.
   * Import is preview -> approval -> atomic apply, with a rollback snapshot. */
  var OPEN_EXPORT_STORES = ['subjects', 'semesters', 'folders', 'documents', 'tasks', 'decks', 'cards', 'reviews', 'exams', 'questions', 'attempts', 'notes', 'lectures', 'topics', 'evidence', 'whiteboards', 'wbdocs', 'stats'];
  var OPEN_EXPORT_LIMITS = { maxRecords: 20000, maxBytes: 25 * 1024 * 1024, maxLinks: 5000 };
  // v5.172: mailboxToken/githubToken/apiToken survived into open exports
  // (only [_-]token$ was covered). Suffix token/secret, tokenCount survives.
  var SECRET_KEY_RE = /(api[_-]?key|fariss_ai_key|gemini[_-]?key|private[_-]?key|token$|secret(?:[_-]|$)|password|passwd)/i;
  var SECRET_VAL_RE = /AIza[0-9A-Za-z_-]{20,}|AQ\.[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|hf_[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;
  function stripOpenSecrets(value) {
    if (typeof value === 'string') return value.replace(SECRET_VAL_RE, '[redacted]');
    if (Array.isArray(value)) return value.map(stripOpenSecrets);
    if (isObj(value)) {
      var out = {};
      Object.keys(value).forEach(function (k) {
        if (SECRET_KEY_RE.test(k) || k === 'blob' || k === 'arrayBuffer' || k === '__proto__' || k === 'constructor' || k === 'prototype') return;
        out[k] = stripOpenSecrets(value[k]);
      });
      return out;
    }
    return value;
  }
  function recordKey(store, rec) { return trim(rec && (store === 'stats' || store === 'prefs' ? rec.key : rec.id)); }
  function stableStringify(value) {
    if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
    if (isObj(value)) return '{' + Object.keys(value).sort().map(function (k) {
      return JSON.stringify(k) + ':' + stableStringify(value[k]);
    }).join(',') + '}';
    return JSON.stringify(value);
  }
  function stableRecordText(rec) {
    var clean = stripOpenSecrets(clone(rec || {}));
    delete clean.updated; delete clean.created;
    return stableStringify(clean);
  }
  function deriveOpenLinks(stores) {
    var links = [];
    function push(kind, rec, label) {
      var citation = isObj(rec.citation) ? rec.citation : null;
      var sourceId = trim(rec.sourceDocId || rec.documentId || rec.docId || (citation && citation.sourceId));
      var structureId = trim(rec.structureId || rec.anatomyStructureId || (isObj(rec.payload) ? (rec.payload.structureId || rec.payload.structure) : ''));
      if (!sourceId && !citation && !structureId) return;
      links.push({ id: 'link-' + hashId(kind + '|' + trim(rec.id || rec.key) + '|' + sourceId + '|' + structureId),
        kind: kind, recordId: trim(rec.id || rec.key), label: trim(label).slice(0, 160),
        sourceId: sourceId || null, citation: citation ? clone(citation) : null, structureId: structureId || null });
    }
    arr(stores.cards).forEach(function (c) { push('card', c, isObj(c.fields) && c.fields.front); });
    arr(stores.questions).forEach(function (q) { push('question', q, q.text); });
    arr(stores.notes).forEach(function (n) { push('note', n, n.title); });
    arr(stores.stats).forEach(function (row) {
      var v = isObj(row.value) ? row.value : {};
      if (String(row.key).indexOf('studio-output:') === 0) {
        arr(v.items).forEach(function (item, i) { push('studio-' + trim(v.kind), { id: trim(v.id) + ':' + i, citation: item.citation }, item.heading || item.text); });
      } else if (v.kind) push(trim(v.kind), Object.assign({}, v, { id: v.id || row.key }), v.payload && (v.payload.front || v.payload.text || v.payload.structureId));
    });
    var seen = {};
    return links.filter(function (l) { if (seen[l.id]) return false; seen[l.id] = 1; return true; }).slice(0, OPEN_EXPORT_LIMITS.maxLinks);
  }

  var BINARY_FIELDS = ['blobId', 'coverBlobId', 'audioBlobId', 'videoBlobId', 'imageBlobId', 'fileBlobId'];
  function deriveBinaryManifest(src) {
    var out = [], seen = {};
    Object.keys(isObj(src) ? src : {}).sort().forEach(function (store) {
      arr(src[store]).filter(isObj).forEach(function (rec) {
        BINARY_FIELDS.forEach(function (field) {
          var blobId = trim(rec[field]); if (!blobId) return;
          var key = store + '|' + trim(rec.id || rec.key) + '|' + field + '|' + blobId;
          if (seen[key]) return; seen[key] = 1;
          out.push({ store: store, recordId: trim(rec.id || rec.key), field: field, blobId: blobId,
            included: false, missingOnImport: true,
            warning: 'Attachment binary is not included in open JSON; use full .fubackup to restore it.' });
        });
      });
    });
    return out.slice(0, 5000);
  }
  function buildOpenExport(input) {
    input = isObj(input) ? input : {};
    var src = isObj(input.stores) ? input.stores : {};
    var stores = {}, counts = {}, total = 0, warnings = [];
    OPEN_EXPORT_STORES.forEach(function (name) {
      var rows = arr(src[name]).filter(isObj);
      if (name === 'stats') rows = rows.filter(function (r) {
        return /^(studio-output:|source-link-proposal:|benchmark:|open-import-rollback:)/.test(String(r.key || ''));
      });
      rows = rows.map(function (r) { return stripOpenSecrets(clone(r)); })
        .filter(function (r) { return recordKey(name, r); })
        .sort(function (a, b) { return recordKey(name, a).localeCompare(recordKey(name, b)); });
      if (rows.length) { stores[name] = rows; counts[name] = rows.length; total += rows.length; }
    });
    if (arr(stores.documents).some(function (d) { return d.blobId || d.coverBlobId; })) {
      warnings.push('Binary document/recordings blobs are not included in open JSON export; metadata, citations and blobId references are preserved. Use full .fubackup for binaries.');
    }
    var links = deriveOpenLinks(stores);
    var binaries = deriveBinaryManifest(src);
    var pkg = {
      // v5.169: stale hardcoded fallback claimed exports came from v5.149
      // (index.html passed '5.153' too); unknown is honest, wrong is not.
      format: 'apex-open-export', version: 1, app: 'APEX 27', appVersion: trim(input.appVersion) || 'unknown',
      exportedAt: input.exportedAt || new Date().toISOString(), secretFree: true, externalSend: false,
      stores: stores, links: links, binaries: binaries, warnings: warnings,
      manifest: { counts: counts, totalRecords: total, linkCount: links.length,
        citationCount: links.filter(function (l) { return l.citation; }).length, binaryCount: binaries.length, missingBinaryCount: binaries.length, fingerprint: '' }
    };
    pkg.manifest.fingerprint = 'open-' + hashId(JSON.stringify({ stores: stores, links: links, binaries: binaries }));
    var bytes = JSON.stringify(pkg).length;
    pkg.manifest.bytes = bytes;
    pkg.valid = total <= OPEN_EXPORT_LIMITS.maxRecords && bytes <= OPEN_EXPORT_LIMITS.maxBytes;
    pkg.errors = pkg.valid ? [] : [issue('open_export_too_large', 'Open export exceeds record or byte limits.')];
    return pkg;
  }
  function validateOpenExport(pkg) {
    var errors = [];
    if (!isObj(pkg)) return { valid: false, errors: [issue('open_export_not_object', 'Open export must be an object.')] };
    if (pkg.format !== 'apex-open-export') errors.push(issue('open_export_format', 'Unknown open export format.'));
    if (Number(pkg.version) !== 1) errors.push(issue('open_export_version', 'Unsupported open export version.'));
    if (!isObj(pkg.stores)) errors.push(issue('open_export_stores', 'Open export stores are missing.'));
    var total = 0, seen = {};
    Object.keys(pkg.stores || {}).forEach(function (name) {
      if (OPEN_EXPORT_STORES.indexOf(name) < 0) { errors.push(issue('open_export_store_not_allowed', 'Store is not allowed in open export: ' + name)); return; }
      if (!Array.isArray(pkg.stores[name])) { errors.push(issue('open_export_store_not_array', 'Store must be an array: ' + name)); return; }
      pkg.stores[name].forEach(function (rec) {
        total++;
        var key = recordKey(name, rec);
        if (!key) errors.push(issue('open_export_record_without_key', 'Record without id/key in ' + name));
        var seenKey = name + ':' + key;
        if (seen[seenKey]) errors.push(issue('open_export_duplicate_record', 'Duplicate record ' + seenKey));
        seen[seenKey] = 1;
        if (JSON.stringify(rec).match(SECRET_VAL_RE)) errors.push(issue('open_export_secret_value', 'Secret-shaped value found in ' + seenKey));
      });
    });
    if (total > OPEN_EXPORT_LIMITS.maxRecords) errors.push(issue('open_export_too_many_records', 'Open export exceeds record cap.'));
    if (JSON.stringify(pkg).length > OPEN_EXPORT_LIMITS.maxBytes) errors.push(issue('open_export_too_large', 'Open export exceeds byte cap.'));
    arr(pkg.links).forEach(function (l, i) {
      if (l.citation && hasPlaceholder(JSON.stringify(l.citation))) errors.push(issue('open_export_placeholder_citation', 'Placeholder citation in link ' + i));
    });
    if (arr(pkg.links).length > OPEN_EXPORT_LIMITS.maxLinks) errors.push(issue('open_export_too_many_links', 'Open export exceeds link cap.'));
    arr(pkg.links).forEach(function (l, i) {
      if (l.citation && l.sourceId && l.citation.sourceId && trim(l.citation.sourceId) !== trim(l.sourceId)) {
        errors.push(issue('open_export_citation_source_mismatch', 'Citation source does not match link source at link ' + i));
      }
    });
    Object.keys(pkg.stores || {}).forEach(function (name) {
      arr(pkg.stores[name]).forEach(function (rec) {
        var cited = isObj(rec.citation) ? trim(rec.citation.sourceId) : '';
        var owned = trim(rec.sourceDocId || rec.documentId || rec.docId);
        if (cited && owned && cited !== owned) errors.push(issue('open_export_record_citation_mismatch', 'Record citation source mismatch in ' + name + ':' + recordKey(name, rec)));
      });
    });
    arr(pkg.binaries).forEach(function (b, i) {
      if (!isObj(b) || !trim(b.blobId) || b.included !== false || b.missingOnImport !== true) {
        errors.push(issue('open_export_binary_manifest_bad', 'Binary manifest entry must declare excluded/missing attachment at ' + i));
      }
    });
    (function scan(value, depth) {
      if (depth > 14) { errors.push(issue('open_export_too_deep', 'Open export nesting exceeds safe depth.')); return; }
      if (Array.isArray(value)) { value.slice(0, 20000).forEach(function (v) { scan(v, depth + 1); }); return; }
      if (isObj(value)) Object.keys(value).forEach(function (k) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') errors.push(issue('open_export_dangerous_key', 'Dangerous key rejected: ' + k));
        scan(value[k], depth + 1);
      });
    })(pkg, 0);
    return { valid: errors.length === 0, errors: errors, totalRecords: total };
  }
  function previewOpenImport(pkg, existing) {
    var validation = validateOpenExport(pkg);
    existing = isObj(existing) ? existing : {};
    var summary = { valid: validation.valid, errors: validation.errors, fingerprint: pkg && pkg.manifest && pkg.manifest.fingerprint || '',
      totalRecords: validation.totalRecords || 0, newRecords: 0, updates: 0, unchanged: 0,
      linkCount: arr(pkg && pkg.links).length,
      citationCount: arr(pkg && pkg.links).filter(function (l) { return l.citation; }).length,
      warnings: arr(pkg && pkg.warnings).concat(arr(pkg && pkg.binaries).length ? ['Missing attachments: ' + arr(pkg.binaries).length + ' binary file(s) are listed in the manifest but not included; metadata/citations will import, binaries need full .fubackup.'] : []), missingBinaries: arr(pkg && pkg.binaries), missingBinaryCount: arr(pkg && pkg.binaries).length, requiresApproval: true, externalSend: false, byStore: {} };
    Object.keys((pkg && pkg.stores) || {}).forEach(function (name) {
      var current = {};
      arr(existing[name]).forEach(function (r) { current[recordKey(name, r)] = r; });
      var row = { total: 0, newRecords: 0, updates: 0, unchanged: 0 };
      arr(pkg.stores[name]).forEach(function (rec) {
        row.total++;
        var old = current[recordKey(name, rec)];
        if (!old) row.newRecords++;
        else if (stableRecordText(old) === stableRecordText(rec)) row.unchanged++;
        else row.updates++;
      });
      summary.byStore[name] = row;
      summary.newRecords += row.newRecords; summary.updates += row.updates; summary.unchanged += row.unchanged;
    });
    summary.idempotentNoop = summary.valid && summary.newRecords === 0 && summary.updates === 0;
    return summary;
  }
  function planOpenImport(pkg, existing) {
    var preview = previewOpenImport(pkg, existing);
    if (!preview.valid) return { valid: false, preview: preview, entries: [], rollbackEntries: [], errors: preview.errors };
    existing = isObj(existing) ? existing : {};
    var entries = [], rollbackEntries = [];
    Object.keys(pkg.stores || {}).sort().forEach(function (name) {
      var current = {};
      arr(existing[name]).forEach(function (r) { current[recordKey(name, r)] = r; });
      arr(pkg.stores[name]).slice().sort(function (a, b) { return recordKey(name, a).localeCompare(recordKey(name, b)); }).forEach(function (rec) {
        var key = recordKey(name, rec), old = current[key];
        if (old && stableRecordText(old) === stableRecordText(rec)) return;
        entries.push({ store: name, record: stripOpenSecrets(clone(rec)) });
        rollbackEntries.push(old ? { store: name, record: clone(old) } : { store: name, deleteKey: key });
      });
    });
    return { valid: true, preview: preview, entries: entries, rollbackEntries: rollbackEntries,
      fingerprint: preview.fingerprint, requiresApproval: true, externalSend: false,
      idempotentNoop: entries.length === 0 };
  }

  /* ---------------- Blind benchmark vs NotebookLM ------------------------
   * Preparation and scoring only. This module never uploads sources to
   * Google, never contacts NotebookLM, and refuses a superiority claim
   * unless both systems were scored blind on the same tasks with enough
   * samples and a real margin. */
  var BENCHMARK_CRITERIA = [
    { id: 'citation-accuracy', labelAr: 'دقة الإحالات', labelEn: 'Citation accuracy', weight: 25 },
    { id: 'grounding', labelAr: 'الالتزام بالمصدر بلا اختلاق', labelEn: 'Source grounding, no fabrication', weight: 20 },
    { id: 'coverage', labelAr: 'تغطية المحتوى', labelEn: 'Content coverage', weight: 15 },
    { id: 'study-value', labelAr: 'القيمة الدراسية والاسترجاع', labelEn: 'Study and retrieval value', weight: 15 },
    { id: 'arabic-clarity', labelAr: 'وضوح العربية والمصطلح', labelEn: 'Arabic clarity and terminology', weight: 10 },
    { id: 'speed-offline', labelAr: 'السرعة والأوفلاين والبيانات', labelEn: 'Speed, offline and data use', weight: 10 },
    { id: 'export', labelAr: 'جودة التصدير وإعادة الاستخدام', labelEn: 'Export quality and reuse', weight: 5 }
  ];
  var BENCHMARK_TASKS = [
    { id: 'qa-cited', labelAr: 'أسئلة من المصدر مع إحالة صفحة/شريحة دقيقة', labelEn: 'Source Q&A with exact page/slide citations', minSamples: 20 },
    { id: 'summary', labelAr: 'ملخص فصل واحد', labelEn: 'One-chapter summary', minSamples: 5 },
    { id: 'flashcards', labelAr: 'بطاقات استرجاع من المصدر', labelEn: 'Retrieval flashcards from source', minSamples: 20 },
    { id: 'questions', labelAr: 'أسئلة امتحان مع إجابات مفسرة', labelEn: 'Exam questions with explained answers', minSamples: 20 },
    { id: 'mindmap', labelAr: 'خريطة ذهنية هيكلية', labelEn: 'Structural mind map', minSamples: 5 },
    { id: 'ppt', labelAr: 'عرض تقديمي متحرك بالصور والإحالات', labelEn: 'Animated presentation with images and citations', minSamples: 3 },
    { id: 'audio', labelAr: 'ملخص صوتي/محاضرة صوتية', labelEn: 'Audio summary / audio lecture', minSamples: 3 },
    { id: 'conflict', labelAr: 'كشف تعارض بين مصدرين دون حسم صامت', labelEn: 'Source-conflict detection without silent resolution', minSamples: 5 }
  ];

  function createBenchmarkRun(opts) {
    opts = opts || {};
    var seed = trim(opts.seed) || 'apex-blind-1';
    // Blind labels: deterministic coin flip from the seed, recorded sealed.
    var apexIsA = parseInt(hashId(seed), 16) % 2 === 0;
    return {
      id: 'bench-' + hashId(seed + '|' + arr(opts.sourceIds).join(',')),
      seed: seed,
      sourceIds: arr(opts.sourceIds).map(function (x) { return trim(x); }).filter(Boolean),
      criteria: clone(BENCHMARK_CRITERIA),
      tasks: clone(BENCHMARK_TASKS),
      blindLabels: apexIsA ? { A: 'APEX', B: 'NotebookLM' } : { A: 'NotebookLM', B: 'APEX' },
      scores: { A: {}, B: {} },
      samples: { A: {}, B: {} },
      status: 'prepared', externalUpload: false, superiorityClaim: false
    };
  }

  function recordBenchmarkScore(run, label, taskId, criterionScores, samples) {
    // v5.169: label '__proto__' passed the truthiness check via
    // Object.prototype and recording a score POLLUTED Object.prototype;
    // a null/partial imported run crashed reading scores/samples.
    if (label !== 'A' && label !== 'B') return { valid: false, errors: [issue('unknown_blind_label', 'Blind label must be A or B.')] };
    if (!isObj(run)) return { valid: false, errors: [issue('benchmark_run_not_object', 'Benchmark run must be an object.')] };
    var next = clone(run);
    if (!isObj(next.scores)) next.scores = {};
    if (!isObj(next.samples)) next.samples = {};
    ['A', 'B'].forEach(function (l) {
      if (!isObj(next.scores[l])) next.scores[l] = {};
      if (!isObj(next.samples[l])) next.samples[l] = {};
    });
    if (!BENCHMARK_TASKS.some(function (t) { return t.id === taskId; })) {
      return { valid: false, errors: [issue('unknown_benchmark_task', 'Unknown benchmark task.')] };
    }
    next.scores[label][taskId] = {};
    BENCHMARK_CRITERIA.forEach(function (c) {
      var v = Number(criterionScores && criterionScores[c.id]);
      if (Number.isFinite(v)) next.scores[label][taskId][c.id] = Math.max(0, Math.min(10, v));
    });
    next.samples[label][taskId] = Math.max(0, Math.round(Number(samples)) || 0);
    next.status = 'scoring';
    return next;
  }

  function scoreBenchmark(run) {
    // v5.168: a null/partial/imported run crashed with TypeError reading
    // scores[label][task] — report it as incomplete/inconclusive instead.
    run = isObj(run) ? run : {};
    var scores = isObj(run.scores) ? run.scores : {};
    var samples = isObj(run.samples) ? run.samples : {};
    var blindLabels = isObj(run.blindLabels) ? run.blindLabels : {};
    var totals = { A: 0, B: 0 }, complete = { A: true, B: true }, enough = { A: true, B: true };
    ['A', 'B'].forEach(function (label) {
      var taskScores = [];
      var labelScores = isObj(scores[label]) ? scores[label] : {};
      var labelSamples = isObj(samples[label]) ? samples[label] : {};
      BENCHMARK_TASKS.forEach(function (task) {
        var s = labelScores[task.id];
        // v5.170: enoughSamples stayed true for a run with no scores at
        // all (the sample check only ran on complete tasks) — a dishonest
        // readiness signal next to the inconclusive verdict.
        if (!isObj(s) || BENCHMARK_CRITERIA.some(function (c) { return !Number.isFinite(s[c.id]); })) { complete[label] = false; enough[label] = false; return; }
        if ((labelSamples[task.id] || 0) < task.minSamples) enough[label] = false;
        var weighted = 0;
        BENCHMARK_CRITERIA.forEach(function (c) { weighted += s[c.id] * c.weight / 100; });
        taskScores.push(weighted);
      });
      totals[label] = taskScores.length
        ? Math.round(taskScores.reduce(function (a, b) { return a + b; }, 0) / taskScores.length * 100) / 100 : 0;
    });
    var bothComplete = complete.A && complete.B, bothEnough = enough.A && enough.B;
    var margin = Math.round(Math.abs(totals.A - totals.B) * 100) / 100;
    var winnerLabel = totals.A === totals.B ? null : (totals.A > totals.B ? 'A' : 'B');
    // A superiority claim needs blind completion, minimum samples and a
    // margin of at least 0.5/10; anything less is reported as inconclusive.
    var claimAllowed = bothComplete && bothEnough && margin >= 0.5;
    return {
      totals: totals, complete: complete, enoughSamples: enough, margin: margin,
      winner: claimAllowed ? (blindLabels[winnerLabel] || winnerLabel) : null,
      superiorityClaim: claimAllowed,
      verdict: claimAllowed
        ? (blindLabels[winnerLabel] || winnerLabel) + ' ahead by ' + margin + '/10 in this blind run'
        : 'Inconclusive: no superiority claim without complete blind scoring, minimum samples and a >=0.5 margin.'
    };
  }

  function benchmarkPacket(run) {
    run = isObj(run) ? run : {}; // v5.168: null/partial run crashed the packet
    var lines = ['# Blind benchmark packet — APEX vs NotebookLM', '',
      'Run: ' + (run.id || 'unassigned') + ' · Sources (ids only, nothing uploaded): ' + ((Array.isArray(run.sourceIds) ? run.sourceIds.join(', ') : '') || 'to be filled by Fariss'),
      'Blind labels are sealed in the run record; scorers see only A and B.', '',
      '## Tasks'];
    BENCHMARK_TASKS.forEach(function (t) { lines.push('- ' + t.id + ': ' + t.labelEn + ' (min samples ' + t.minSamples + ')'); });
    lines.push('', '## Criteria (0-10 each)');
    BENCHMARK_CRITERIA.forEach(function (c) { lines.push('- ' + c.id + ' (' + c.weight + '%): ' + c.labelEn); });
    lines.push('', 'Rules: same sources and prompts for both systems; scorers blind to identity;',
      'fabricated citation scores 0 on citation-accuracy and grounding for that sample;',
      'no superiority claim without complete scoring, minimum samples and margin >= 0.5/10.');
    return lines.join('\n');
  }

  /* ---------------- PPT template modes ---------------- */

  // A cinematic title/section, B clean clinical daily base (default),
  // C anatomy atlas/editorial, D interactive whiteboard/reveal.
  var TEMPLATE_MODES = {
    A: { id: 'A', labelEn: 'Medical Cinematic Dark', labelAr: 'سينمائي طبي داكن', layout: 'bullets', transition: 'fade', maxBullets: 5, animation: 'sequential-fade', theme: 'studioA' },
    B: { id: 'B', labelEn: 'Clean Clinical Light', labelAr: 'سريري فاتح نظيف', layout: 'bullets', transition: 'push', maxBullets: 3, animation: 'sequential-fade', theme: 'studioB', isDefault: true },
    C: { id: 'C', labelEn: 'Anatomy Atlas Editorial', labelAr: 'أطلس تشريح تحريري', layout: 'bullets', transition: 'wipe', maxBullets: 4, animation: 'sequential-fade', theme: 'studioC' },
    D: { id: 'D', labelEn: 'Interactive Whiteboard', labelAr: 'سبورة تفاعلية', layout: 'bullets', transition: 'cover', maxBullets: 4, animation: 'sequential-fade', theme: 'studioD' },
    // E: fused night theatre (NotebookLM-grade skill): one full-bleed scene
    // per slide, shaded text zone composed into the scene, deterministic
    // Arabic text over it, no white cards, one idea per slide.
    E: { id: 'E', labelEn: 'Fused Night Theatre', labelAr: 'مسرح ليلي مدموج', layout: 'bullets', transition: 'fade', maxBullets: 3, animation: 'sequential-fade', theme: 'studioE', fused: true }
  };
  var DEFAULT_TEMPLATE_MODE = 'B';

  function normalizeTemplateMode(mode) {
    var m = trim(mode).toUpperCase();
    return TEMPLATE_MODES[m] ? m : DEFAULT_TEMPLATE_MODE;
  }

  /* ---------------- anatomy image gate ---------------- */

  var PRIMITIVE_RE = /(primitive|schematic|pillow|hand[- ]?drawn|sketch|doodle|clip[- ]?art|رسم بدائي|تخطيطي)/i;
  var AI_IMAGE_RE = /(ai[- ]?generated|generated by ai|dall[- ]?e|midjourney|stable diffusion|imagen|gemini image|مولّد بالذكاء|مولد بالذكاء)/i;

  function isAnatomyImage(img) {
    if (!isObj(img)) return false;
    var kind = trim(img.kind || img.type || img.category).toLowerCase();
    return img.anatomy === true || kind === 'anatomy' || kind === 'organ' || kind === 'structure';
  }

  // validateAnatomyImage(img) -> {valid, errors}
  // Anatomy imagery: BodyParts3D only, attribution mandatory, primitive and
  // AI-generated anatomy always rejected — even if labelled BodyParts3D.
  function validateAnatomyImage(img) {
    var errors = [];
    if (!isObj(img)) return { valid: false, errors: [issue('image_not_object', 'Image must be an object.')] };
    var provider = trim(img.provider || img.source || img.origin);
    var attribution = trim(img.attribution || img.credit);
    var haystack = [provider, attribution, trim(img.alt), trim(img.kind), trim(img.generator)].join(' ');
    if (img.aiGenerated === true || AI_IMAGE_RE.test(haystack)) {
      errors.push(issue('ai_anatomy_rejected', 'AI-generated anatomy imagery is not allowed; use BodyParts3D.'));
    }
    if (img.primitive === true || PRIMITIVE_RE.test(haystack)) {
      errors.push(issue('primitive_anatomy_rejected', 'Primitive/schematic organ drawings are not allowed; use BodyParts3D.'));
    }
    if (!/bodyparts3d|bp3d/i.test(provider)) {
      errors.push(issue('anatomy_provider_not_bodyparts3d', 'Anatomy images must come from BodyParts3D.', { provider: provider || null }));
    }
    if (!attribution) {
      errors.push(issue('missing_attribution', 'BodyParts3D imagery requires attribution.'));
    } else if (!/bodyparts3d|bp3d/i.test(attribution)) {
      errors.push(issue('attribution_must_name_bodyparts3d', 'Attribution must name BodyParts3D.'));
    }
    if (!trim(img.src || img.url || img.data || img.path || img.structureId || img.assetId)) {
      errors.push(issue('missing_image_ref', 'Anatomy image needs src/url/data, a BodyParts3D structureId, or a prepared assetId.'));
    }
    // Prepared PPT renders must meet the visual standard, not merely claim
    // BodyParts3D provenance: >=1600px long edge and >=55% subject crop.
    if (img.assetId || img.width || img.height || img.cropPct != null) {
      if (Math.max(Number(img.width) || 0, Number(img.height) || 0) < 1600) {
        errors.push(issue('anatomy_image_too_small', 'Prepared BodyParts3D PPT imagery must be at least 1600px on its long edge.'));
      }
      if (!(Number(img.cropPct) >= 55)) {
        errors.push(issue('anatomy_crop_too_wide', 'Prepared BodyParts3D PPT imagery must use a close crop (subject >=55%).'));
      }
      if (Number(img.bytes) > 700000) {
        errors.push(issue('anatomy_image_too_heavy', 'Prepared BodyParts3D PPT imagery must stay under 700 KB per lazy fetch.'));
      }
    }
    return { valid: errors.length === 0, errors: errors };
  }

  /* Prepared BodyParts3D renders for PPTX. These are real renders from the
   * project's BodyParts3D GLB models (muscles-arm + skeleton-upper), with
   * smooth lighting, faded deltoid context, colour-differentiated rotator
   * cuff structures and visible attribution burned into each PNG. They are
   * lazy-loaded by the PPTX writer only when an anatomy slide is requested;
   * they are deliberately absent from the service-worker critical shell. */
  var ANATOMY_ATTRIBUTION = 'BodyParts3D © DBCLS · CC BY 4.0';
  var ANATOMY_ASSETS = {};
  ['A', 'B', 'C', 'D', 'E'].forEach(function (mode) { const fileMode = mode === 'E' ? 'A' : mode;
    ANATOMY_ASSETS['rotator-cuff-' + mode + '-hero'] = {
      id: 'rotator-cuff-' + mode + '-hero', kind: 'anatomy', provider: 'BodyParts3D',
      attribution: ANATOMY_ATTRIBUTION, templateMode: mode, view: 'hero',
      path: 'anatomy/ppt-assets/' + fileMode + '-hero-bodyparts3d.png',
      width: 1600, height: 1400, cropPct: 100, mime: 'image/png',
      structureIds: ['FJ1506', 'FJ1500', 'FJ1508'],
      alt: 'BodyParts3D rotator cuff, posterior-lateral view: supraspinatus, infraspinatus and teres minor highlighted with faded deltoid context'
    };
    ANATOMY_ASSETS['rotator-cuff-' + mode + '-diagram'] = {
      id: 'rotator-cuff-' + mode + '-diagram', kind: 'anatomy', provider: 'BodyParts3D',
      attribution: ANATOMY_ATTRIBUTION, templateMode: mode, view: 'diagram',
      path: 'anatomy/ppt-assets/' + fileMode + '-diagram-bodyparts3d.png',
      width: 1600, height: 1160, cropPct: 100, mime: 'image/png',
      structureIds: ['FJ1504', 'FJ1506'],
      alt: 'BodyParts3D rotator cuff, anterior-lateral view: subscapularis highlighted with faded deltoid context'
    };
  });
  /* Prepared BodyParts3D catalog beyond the rotator cuff. Every entry is a
   * real render of a GLB pack that exists in this project (full-resolution
   * model, smooth normals, key/rim/specular lighting, close framing with the
   * subject spanning 92% of the frame's long dimension, visible attribution
   * burned in). One theme-neutral clinical-light render per subject/view is
   * kept instead of four theme copies, so each lazy fetch is 100-240 KB and
   * the whole catalog adds under 2 MB; nothing is in the critical shell and
   * the service worker runtime-caches a fetched asset for offline reuse.
   * Honest labels: the respiratory pack contains the bronchial tree and
   * diaphragm (no lung parenchyma) and the digestive pack the tract without
   * liver, so they are named for what they actually show. No subject is
   * offered unless its render exists on disk — never invent anatomy. */
  var ANATOMY_SUBJECTS = {
    'rotator-cuff': { id: 'rotator-cuff', labelAr: 'الكفة المدورة', labelEn: 'Rotator cuff', sourceModels: ['anatomy/muscles-arm.glb', 'anatomy/skeleton-upper.glb'], themed: true,
      structures: [{ id: 'FJ1506', label: 'Supraspinatus' }, { id: 'FJ1500', label: 'Infraspinatus' }, { id: 'FJ1508', label: 'Teres minor' }, { id: 'FJ1504', label: 'Subscapularis' }] },
    heart: { id: 'heart', labelAr: 'القلب', labelEn: 'Heart', sourceModels: ['anatomy/cardio-heart.glb'],
      structures: [{ id: 'FJ2422', label: 'cavity of ventricle' }, { id: 'FJ2420', label: 'anterior leaflet of mitral valve' }],
      views: { hero: { width: 1600, height: 1400, bytes: 166324 }, diagram: { width: 1600, height: 1160, bytes: 127252 } } },
    skull: { id: 'skull', labelAr: 'الجمجمة', labelEn: 'Skull', sourceModels: ['anatomy/skeleton-skull.glb'],
      structures: [{ id: 'FJ1254', label: 'lower first secondary molar tooth' }],
      views: { hero: { width: 1600, height: 1400, bytes: 196137 }, diagram: { width: 1600, height: 1160, bytes: 165735 } } },
    spine: { id: 'spine', labelAr: 'العمود الفقري', labelEn: 'Vertebral column', sourceModels: ['anatomy/skeleton-spine.glb'],
      structures: [{ id: 'FJ3158', label: 'first thoracic vertebra' }, { id: 'FJ3157', label: 'first lumbar vertebra' }],
      views: { hero: { width: 1160, height: 1600, bytes: 124416 }, diagram: { width: 1100, height: 1600, bytes: 137022 } } },
    thorax: { id: 'thorax', labelAr: 'القفص الصدري', labelEn: 'Thoracic cage', sourceModels: ['anatomy/skeleton-thorax.glb'],
      structures: [{ id: 'FJ3178', label: 'body of sternum' }, { id: 'FJ3228', label: 'first rib' }],
      views: { hero: { width: 1600, height: 1400, bytes: 237160 }, diagram: { width: 1600, height: 1160, bytes: 189340 } } },
    respiratory: { id: 'respiratory', labelAr: 'الشجرة القصبية والحجاب الحاجز', labelEn: 'Bronchial tree and diaphragm', sourceModels: ['anatomy/respiratory.glb'],
      structures: [{ id: 'FJ2440', label: 'cricoid cartilage' }, { id: 'FJ2443', label: 'anterior segmental bronchial tree' }],
      views: { hero: { width: 1160, height: 1600, bytes: 175981 }, diagram: { width: 1100, height: 1600, bytes: 158505 } } },
    digestive: { id: 'digestive', labelAr: 'القناة الهضمية', labelEn: 'Digestive tract', sourceModels: ['anatomy/digestive.glb'],
      structures: [{ id: 'FJ1252', label: 'gingiva of upper jaw' }],
      views: { hero: { width: 1160, height: 1600, bytes: 105579 }, diagram: { width: 1100, height: 1600, bytes: 99613 } } }
  };
  Object.keys(ANATOMY_SUBJECTS).forEach(function (sid) {
    var s = ANATOMY_SUBJECTS[sid];
    if (s.themed) return;
    ['hero', 'diagram'].forEach(function (view) {
      var v = s.views[view];
      ANATOMY_ASSETS[sid + '-' + view] = {
        id: sid + '-' + view, kind: 'anatomy', provider: 'BodyParts3D',
        attribution: ANATOMY_ATTRIBUTION, subject: sid, view: view,
        path: 'anatomy/ppt-assets/' + sid + '-' + view + '.png',
        width: v.width, height: v.height, bytes: v.bytes, cropPct: 92, mime: 'image/png',
        structureIds: s.structures.map(function (x) { return x.id; }),
        alt: 'BodyParts3D ' + s.labelEn + ' (' + view + ' view), real 3D render with close framing'
      };
    });
  });
  function anatomyCatalog() {
    return Object.keys(ANATOMY_SUBJECTS).map(function (sid) {
      var s = ANATOMY_SUBJECTS[sid];
      return { id: s.id, labelAr: s.labelAr, labelEn: s.labelEn, sourceModels: s.sourceModels.slice(),
        views: ['hero', 'diagram'], structures: clone(s.structures) };
    });
  }
  // v5.166: Arabic subject names («القلب», «الجمجمة») and English labels
  // previously resolved to null, so an Arabic deck lost its anatomy image
  // (or warned unknown) for a subject we actually have.
  var ANATOMY_ALIASES = {
    'الكفة المدورة': 'rotator-cuff', 'الكفه المدوره': 'rotator-cuff', 'rotator cuff': 'rotator-cuff', 'shoulder': 'rotator-cuff', 'الكتف': 'rotator-cuff',
    'القلب': 'heart', 'قلب': 'heart',
    'الجمجمة': 'skull', 'جمجمة': 'skull', 'الجمجمه': 'skull',
    'العمود الفقري': 'spine', 'العمود الفقرى': 'spine', 'vertebral column': 'spine', 'الظهر': 'spine',
    'القفص الصدري': 'thorax', 'القفص الصدرى': 'thorax', 'thoracic cage': 'thorax', 'الصدر': 'thorax', 'chest': 'thorax',
    'الشجرة القصبية والحجاب الحاجز': 'respiratory', 'الجهاز التنفسي': 'respiratory', 'التنفسي': 'respiratory', 'الرئتين': 'respiratory', 'lungs': 'respiratory', 'diaphragm': 'respiratory', 'الحجاب الحاجز': 'respiratory',
    'القناة الهضمية': 'digestive', 'الجهاز الهضمي': 'digestive', 'الهضمي': 'digestive', 'gut': 'digestive'
  };
  function normalizeAnatomySubject(subject) {
    var sid = trim(subject).toLowerCase();
    // v5.171: '__proto__'/'constructor' resolved to inherited members, were
    // accepted as subjects, and anatomyAsset/anatomySlide then crashed on
    // the missing asset instead of honestly reporting an unknown subject.
    if (Object.prototype.hasOwnProperty.call(ANATOMY_SUBJECTS, sid)) return sid;
    if (Object.prototype.hasOwnProperty.call(ANATOMY_ALIASES, sid)) return ANATOMY_ALIASES[sid];
    // v5.167: vocalised/tatweel/ى-ة spellings («القَلْب», «القــلب»,
    // «الجهاز التنفسى») resolved to null and lost the anatomy image.
    // Compare search-folded forms; unknown subjects still return null.
    var folded = normalizeSearchText(sid).replace(/\s+/g, ' ');
    var aliasKeys = Object.keys(ANATOMY_ALIASES);
    for (var i = 0; i < aliasKeys.length; i++) {
      if (normalizeSearchText(aliasKeys[i]).replace(/\s+/g, ' ') === folded) return ANATOMY_ALIASES[aliasKeys[i]];
    }
    var hit = null;
    Object.keys(ANATOMY_SUBJECTS).forEach(function (k) {
      var s = ANATOMY_SUBJECTS[k];
      if (folded === normalizeSearchText(s.labelAr).replace(/\s+/g, ' ') ||
          folded === normalizeSearchText(s.labelEn).replace(/\s+/g, ' ')) hit = k;
    });
    return hit;
  }
  function anatomyAsset(templateMode, view, subject) {
    var mode = normalizeTemplateMode(templateMode);
    var v = trim(view).toLowerCase() === 'diagram' ? 'diagram' : 'hero';
    // v5.165: an explicitly requested but unknown subject (e.g. 'liver')
    // must NOT silently receive the rotator-cuff image — a wrong organ on
    // a medical slide. Omitted subject keeps the proven default.
    if (subject != null && trim(subject) && !normalizeAnatomySubject(subject)) return null;
    var sid = normalizeAnatomySubject(subject) || 'rotator-cuff';
    var asset = sid === 'rotator-cuff'
      ? ANATOMY_ASSETS['rotator-cuff-' + mode + '-' + v]
      : ANATOMY_ASSETS[sid + '-' + v];
    return Object.assign({}, asset, { assetId: asset.id, subject: sid });
  }
  function anatomySlide(templateMode, opts) {
    opts = opts || {};
    var unknown = opts.subject != null && trim(opts.subject) && !normalizeAnatomySubject(opts.subject);
    var sid = normalizeAnatomySubject(opts.subject) || 'rotator-cuff';
    var subj = ANATOMY_SUBJECTS[sid];
    var asset = unknown ? null : anatomyAsset(templateMode, opts.view, sid);
    return {
      kind: 'anatomy', layout: 'image',
      title: opts.title || (unknown ? 'تشريح | Anatomy' : (subj.labelAr + ' | ' + subj.labelEn)),
      claim: opts.claim || '',
      bullets: arr(opts.bullets),
      images: asset ? [asset] : [],
      warnings: unknown ? [issue('unknown_anatomy_subject', 'No BodyParts3D asset for subject "' + trim(opts.subject) + '"; slide left without an anatomy image rather than showing the wrong organ.')] : [],
      citations: arr(opts.citations),
      pg: arr(opts.pg),
      notes: opts.notes || 'صورة تشريح حقيقية من BodyParts3D. الأسماء في البطاقات طبقة تعليمية؛ داخل عارض التشريح تظهر الأسماء بعد اللمس فقط. تحتاج مراجعة طبية بشرية قبل الاعتماد النهائي.',
      links: { anatomy: unknown ? [] : clone(subj.structures) }
    };
  }


  /* Fused night-theatre scene (template E): deterministic local SVG —
   * gradients, light waves, glow orbs and a shaded text zone composed into
   * the scene itself. No external image service, no keys, works offline.
   * The PPTX writer rasterises it to a full-bleed PNG background; Arabic
   * text stays deterministic native PPTX text over the shaded zone. */
  function fusedSceneSvg(seedText, index) {
    var seed = 2166136261;
    var str = String(seedText || '') + '#' + (index || 0);
    for (var i = 0; i < str.length; i++) { seed ^= str.charCodeAt(i); seed = Math.imul(seed, 16777619); }
    var rnd = function () { seed = Math.imul(seed ^ (seed >>> 15), 2246822519); seed ^= seed >>> 13; return ((seed >>> 0) % 10000) / 10000; };
    var hues = [[124, 108, 240], [45, 212, 191], [244, 114, 182], [56, 189, 248]];
    var accent = hues[Math.floor(rnd() * hues.length)];
    var orbs = '', waves = '', stars = '';
    for (var o = 0; o < 5; o++) {
      var cx = 120 + rnd() * 560, cy = 80 + rnd() * 740, r = 90 + rnd() * 260;
      orbs += '<circle cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" r="' + r.toFixed(0) + '" fill="url(#glow)"/>';
    }
    for (var w = 0; w < 4; w++) {
      var y = 560 + w * 90 + rnd() * 40, amp = 40 + rnd() * 70;
      waves += '<path d="M-40 ' + y.toFixed(0) + ' C 320 ' + (y - amp).toFixed(0) + ', 640 ' + (y + amp).toFixed(0) + ', 980 ' + (y - amp * 0.6).toFixed(0) + ' S 1520 ' + (y + amp * 0.5).toFixed(0) + ', 1660 ' + y.toFixed(0) + '" fill="none" stroke="rgb(' + accent.join(',') + ')" stroke-opacity="' + (0.34 - w * 0.07).toFixed(2) + '" stroke-width="' + (3 - w * 0.5) + '"/>';
    }
    for (var st = 0; st < 70; st++) {
      stars += '<circle cx="' + (rnd() * 1600).toFixed(0) + '" cy="' + (rnd() * 900).toFixed(0) + '" r="' + (0.8 + rnd() * 1.8).toFixed(1) + '" fill="#FFFFFF" fill-opacity="' + (0.15 + rnd() * 0.5).toFixed(2) + '"/>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">'
      + '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#070D1C"/><stop offset="0.55" stop-color="#0B1120"/><stop offset="1" stop-color="#131A33"/></linearGradient>'
      + '<radialGradient id="glow"><stop offset="0" stop-color="rgb(' + accent.join(',') + ')" stop-opacity="0.5"/><stop offset="1" stop-color="rgb(' + accent.join(',') + ')" stop-opacity="0"/></radialGradient>'
      + '<linearGradient id="scrim" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#05080F" stop-opacity="0.88"/><stop offset="0.55" stop-color="#05080F" stop-opacity="0.62"/><stop offset="1" stop-color="#05080F" stop-opacity="0"/></linearGradient></defs>'
      + '<rect width="1600" height="900" fill="url(#bg)"/>' + orbs + stars + waves
      + '<rect width="1600" height="900" fill="url(#scrim)"/></svg>';
  }

  /* ---------------- deck normalisation ---------------- */

  var KNOWN_LAYOUTS = { title: 1, bullets: 1, summary: 1, steps: 1, compare: 1, terms: 1, keypoint: 1, table: 1, image: 1, bilingual: 1, twoUp: 1 };

  function cleanText(v, warnings, where) {
    var t = trim(v);
    if (hasPlaceholder(t)) {
      warnings.push(issue('placeholder_citation_removed', 'Removed placeholder citation token from final text.', { where: where }));
      t = stripPlaceholders(t);
    }
    return t;
  }
  function cleanList(v, warnings, where) {
    return arr(v).map(function (x) { return cleanText(isObj(x) ? (x.text || x.label || '') : x, warnings, where); }).filter(Boolean);
  }

  function slideCitations(raw, registry, warnings, where) {
    var list = [];
    arr(raw.citations || raw.citation).forEach(function (c) {
      if (isObj(c) && c.locator) list.push(clone(c));
      else if (isObj(c) && c.sourceId && c.chunkId == null && !c.locator) {
        warnings.push(issue('citation_without_locator_removed', 'Citation without a locator was removed.', { where: where }));
      }
    });
    arr(raw.chunks || raw.chunk).forEach(function (ch) {
      var cit = makeCitation(ch);
      if (cit) list.push(cit);
    });
    // Page/slide numbers the caller already resolved (writer's `pg` field)
    // only become citations when a registry proves they exist.
    var kept = [];
    list.forEach(function (cit) {
      if (registry) {
        var v = validateCitation(cit, registry);
        if (!v.valid) {
          warnings.push(issue('invented_citation_removed', 'Citation failed validation and was removed: ' +
            v.errors.map(function (e) { return e.code; }).join(', '), { where: where, citation: cit.label || null }));
          return;
        }
      } else if (hasPlaceholder(cit.label)) {
        warnings.push(issue('placeholder_citation_removed', 'Placeholder citation removed.', { where: where }));
        return;
      }
      if (!cit.label) cit.label = (cit.title || cit.sourceId) + ' — ' + formatLocator(cit.locator, cit.lang);
      cit.openTarget = openTarget(cit);
      kept.push(cit);
    });
    return kept;
  }

  function questionOf(raw) {
    var q = isObj(raw.question) ? raw.question : null;
    var kind = trim(raw.kind || raw.type).toLowerCase();
    if (!q && (kind === 'question' || kind === 'mcq' || raw.answer != null || raw.correct != null)) {
      q = { text: (typeof raw.question === 'string' ? raw.question : '') || raw.questionText || raw.prompt || raw.claim || raw.big || '', options: raw.options,
        answer: raw.answer, correct: raw.correct, explanation: raw.explanation };
    }
    if (!q) return null;
    var options = cleanList(q.options || raw.options, [], 'question.options');
    var answer = trim(q.answer != null ? q.answer : raw.answer);
    var correct = q.correct != null ? q.correct : (q.correctIndex != null ? q.correctIndex : raw.correct);
    if (!answer && typeof correct === 'number' && options[correct] != null) answer = options[correct];
    return {
      text: trim(q.text || q.question || raw.questionText || ''),
      options: options,
      answer: answer,
      explanation: trim(q.explanation || raw.explanation || '')
    };
  }

  function scrubAnswer(text, answer) {
    var t = str(text);
    if (!answer || answer.length < 3) return t;
    // Remove explicit answer reveals ("Answer: X" / "الإجابة: X") and any
    // standalone occurrence of the answer outside the options list.
    t = t.replace(/\s*(correct answer|answer|الإجابة|الاجابة)\s*[:：][^\n]*/gi, '');
    if (t.indexOf(answer) >= 0 && trim(t) !== answer) t = t.split(answer).join('…');
    return trim(t);
  }

  function normalizeStats(raw, hasCitation, warnings, where, lang) {
    var stats = arr(raw.stats || raw.numbers || raw.illustrativeNumbers).filter(isObj).map(function (s) {
      var illustrative = s.illustrative === true || s.example === true;
      var label = cleanText(s.label || s.name || '', warnings, where);
      if (!illustrative && !hasCitation) {
        // An unsourced number must never read as a measured fact.
        illustrative = true;
        warnings.push(issue('number_labeled_illustrative', 'Unsourced number labelled illustrative.', { where: where, label: label }));
      }
      var tag = lang === 'ar' ? 'توضيحي' : 'illustrative';
      if (illustrative && label.indexOf(tag) < 0 && !/illustrative|توضيحي/i.test(label)) {
        label = label ? label + ' (' + tag + ')' : tag;
      }
      return { value: trim(s.value != null ? s.value : s.number), label: label, illustrative: illustrative };
    }).filter(function (s) { return s.value; });
    return stats;
  }

  function normalizeLinks(rawLinks) {
    var out = { flashcards: [], exam: [], anatomy: [] };
    function push(bucket, items) {
      arr(items).forEach(function (it) {
        if (it == null) return;
        var entry = isObj(it)
          ? { id: trim(it.id || it.structureId || it.cardId || it.questionId), label: trim(it.label || it.title || it.name || it.id || '') }
          : { id: trim(it), label: trim(it) };
        if (entry.id || entry.label) out[bucket].push(entry);
      });
    }
    if (isObj(rawLinks)) {
      push('flashcards', rawLinks.flashcards || rawLinks.cards || rawLinks.cardIds);
      push('exam', rawLinks.exam || rawLinks.questions || rawLinks.questionIds);
      push('anatomy', rawLinks.anatomy || rawLinks.structures || rawLinks.structureIds);
    }
    return out;
  }
  function mergeLinks(a, b) {
    ['flashcards', 'exam', 'anatomy'].forEach(function (k) {
      var seen = {};
      a[k].forEach(function (e) { seen[e.id + '|' + e.label] = true; });
      b[k].forEach(function (e) { if (!seen[e.id + '|' + e.label]) a[k].push(e); });
    });
    return a;
  }
  function linkCount(links) { return links.flashcards.length + links.exam.length + links.anatomy.length; }

  /* ---------------- slide word budget (v5.156) ----------------
   * Every content/reveal slide carries at most MAX_SLIDE_WORDS visible
   * words (title + subtitle + claim/big + bullets + bilingual items +
   * explanation + steps/terms/table/compare text; speaker notes and
   * citations are not visible slide text and never count). Over-budget
   * slides are SPLIT into continuation slides in normalizeDeck — text is
   * never truncated or dropped to fit. Title, summary and question slides
   * are exempt (a question must stay whole with its options; the summary
   * carries the deck links). */

  var MAX_SLIDE_WORDS = 25;

  function countWordsIn(text) {
    return str(text).replace(/\*\*/g, '').split(/\s+/).filter(function (w) {
      return /[\p{L}\p{N}]/u.test(w);
    }).length;
  }
  function itemWords(it) {
    if (!isObj(it)) return countWordsIn(it);
    if (it.en != null || it.ar != null) return countWordsIn(it.en) + countWordsIn(it.ar);
    return countWordsIn(it.text || it.label || '');
  }
  function sideWords(side) {
    if (!isObj(side)) return 0;
    return countWordsIn(side.title) + countWordsIn(side.subtitle) + countWordsIn(side.explanation)
      + arr(side.items).reduce(function (a, it) { return a + itemWords(it); }, 0);
  }
  function countSlideWords(slide) {
    if (!isObj(slide)) return 0;
    var n = countWordsIn(slide.title) + countWordsIn(slide.subtitle);
    var claim = trim(slide.claim), big = trim(slide.big);
    n += countWordsIn(claim);
    if (big && big !== claim) n += countWordsIn(big);
    n += arr(slide.bullets).reduce(function (a, b) { return a + countWordsIn(isObj(b) ? (b.text || b.label) : b); }, 0);
    n += arr(slide.items).reduce(function (a, it) { return a + itemWords(it); }, 0);
    n += arr(slide.steps).reduce(function (a, s) {
      return a + countWordsIn(isObj(s) ? s.label : s) + countWordsIn(isObj(s) ? s.text : '');
    }, 0);
    n += arr(slide.terms).reduce(function (a, t) {
      return a + countWordsIn(isObj(t) ? t.term : t) + countWordsIn(isObj(t) ? t.def : '');
    }, 0);
    n += arr(slide.headers).reduce(function (a, hcell) { return a + countWordsIn(hcell); }, 0);
    n += arr(slide.rows).reduce(function (a, r) {
      return a + arr(r).reduce(function (x, c) { return x + countWordsIn(c); }, 0);
    }, 0);
    if (slide.layout === 'compare' || slide.layout === 'twoUp') n += sideWords(slide.left) + sideWords(slide.right);
    n += countWordsIn(slide.explanation);
    // Question text/options already live in claim/bullets; count only what
    // is not already counted so a question slide is not double-charged.
    if (isObj(slide.question) && trim(slide.question.text) && trim(slide.question.text) !== claim) {
      n += countWordsIn(slide.question.text);
    }
    return n;
  }

  // Split text into word-boundary chunks of at most maxWords; every word is
  // kept, in order (whitespace is normalised, wording is not).
  function splitTextWords(text, maxWords) {
    var words = str(text).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var max = Math.max(1, maxWords | 0), out = [];
    for (var i = 0; i < words.length; i += max) out.push(words.slice(i, i + max).join(' '));
    return out;
  }

  function slideHasVisual(slide) {
    if (!isObj(slide)) return false;
    // An image entry without a source/asset and an empty stat are not
    // visuals; counting them let text-only decks pass the coverage gate.
    var realImage = arr(slide.images).some(function (im) {
      return isObj(im) && (trim(im.src) || trim(im.assetId) || trim(im.url));
    });
    var realStat = arr(slide.stats).some(function (st) {
      return isObj(st) && (trim(st.value) || trim(st.label));
    });
    return realImage || realStat
      || ['image', 'table', 'compare', 'steps', 'terms', 'twoUp'].indexOf(slide.layout) >= 0;
  }

  /* Visual gate v2 (v5.162): measurable readability checks, not vibes.
   * - WCAG contrast ratio for explicit fg/bg colours (defaults are the
   *   deck's dark theme, which passes); below 4.5:1 is flagged.
   * - Estimated body font size from bullet/word load; below 18pt the
   *   slide is flagged instead of silently shrinking text.
   * - Overlong title / bullet lines and images without alt text. */
  function parseHexColor(v) {
    // v5.173: CSS rgb()/rgba() colours (common in imported decks) parsed
    // as invalid, so the contrast gate reported invalid_color instead of
    // judging a real low-contrast slide.
    var NAMED = 'white:fff black:000 red:f00 green:008000 blue:00f';
    var named = /^[a-z]+$/i.test(trim(v)) && (NAMED.match(new RegExp('\\b' + trim(v).toLowerCase() + ':([0-9a-f]+)')) || [])[1];
    if (named) v = '#' + named;
    var hsl = /^hsla?\(\s*(\d{1,3})(?:deg)?\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%(?:\s*,[\d.]+)?\s*\)$/i.exec(trim(v));
    if (hsl) {
      var h = (Number(hsl[1]) % 360) / 60, sat = Math.min(100, +hsl[2]) / 100, li = Math.min(100, +hsl[3]) / 100;
      var c = (1 - Math.abs(2 * li - 1)) * sat, x = c * (1 - Math.abs(h % 2 - 1)), m = li - c / 2;
      return [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][h | 0].map(function (v) { return v + m; });
    }
    var rgb = /^rgba?\(\s*(\d{1,3})(%?)\s*,\s*(\d{1,3})(%?)\s*,\s*(\d{1,3})(%?)(?:\s*,[\d.]+)?\s*\)$/i.exec(trim(v));
    if (rgb) {
      var parts = [1, 3, 5].map(function (i) { return rgb[i + 1] ? Math.min(100, +rgb[i]) / 100 : +rgb[i] / 255; });
      return parts.every(function (n) { return n >= 0 && n <= 1; }) ? parts : null;
    }
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(trim(v));
    if (!m) return null;
    var h = m[1];
    if (h.length === 4 || h.length === 8) h = h.slice(0, h.length === 4 ? 3 : 6); // alpha ignored for ratio
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; });
  }
  function contrastRatio(fg, bg) {
    var a = parseHexColor(fg), b = parseHexColor(bg);
    if (!a || !b) return null;
    function lum(rgb) {
      var lin = rgb.map(function (c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
      return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    }
    var l1 = lum(a), l2 = lum(b);
    return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
  }
  function slideVisualAudit(slide, opts) {
    opts = opts || {};
    slide = isObj(slide) ? slide : {};
    var issues = [];
    var fg = slide.fg || slide.textColor || slide.color || opts.fg || '#F1F5FF';
    var bg = slide.bg || slide.background || slide.backgroundColor || opts.bg || '#0B1120';
    var ratio = contrastRatio(fg, bg);
    if (ratio == null) issues.push({ code: 'invalid_color', fg: fg, bg: bg });
    else if (ratio < 4.5) issues.push({ code: 'low_contrast', ratio: ratio, fg: fg, bg: bg });
    var bullets = arr(slide.bullets);
    // NaN/Infinity wordCount must be recomputed, not silently pass font gate.
    var words = (typeof slide.wordCount === 'number' && isFinite(slide.wordCount) && slide.wordCount >= 0)
      ? slide.wordCount : countSlideWords(slide);
    var estFontPt = Math.max(12, Math.min(32, 32 - Math.max(0, bullets.length - 3) * 2 - Math.max(0, words - 25) * 0.35));
    estFontPt = Math.round(estFontPt * 10) / 10;
    if (estFontPt < 18) issues.push({ code: 'small_font', estFontPt: estFontPt, words: words, bullets: bullets.length });
    if (trim(slide.title).length > 70) issues.push({ code: 'long_title', chars: trim(slide.title).length });
    bullets.forEach(function (b, i) {
      var t = trim(isObj(b) ? (b.text || b.label) : b);
      if (t.length > 110) issues.push({ code: 'long_bullet', index: i, chars: t.length });
    });
    arr(slide.images).forEach(function (img, i) {
      if (!isObj(img)) { issues.push({ code: 'image_invalid', index: i }); return; }
      if (!trim(img.src) && !trim(img.assetId) && !trim(img.url))
        issues.push({ code: 'image_missing_src', index: i });
      if (!trim(img.alt || img.altText || img.caption))
        issues.push({ code: 'image_missing_alt', index: i });
    });
    return { ok: issues.length === 0, contrastRatio: ratio, estFontPt: estFontPt, issues: issues };
  }

  /* Deck variety audit (v5.163): template/visual diversity gate.
   * Flags monotonous decks (one layout repeated, long same-layout runs),
   * low visual coverage, and any anatomy image not from BodyParts3D
   * (Fariss rule: no schematic/AI organs). Pure + deterministic. */
  function deckVarietyAudit(slides) {
    var list = arr(slides).filter(isObj);
    var content = list.filter(function (s) { return s.kind === 'content' || (!s.kind && s.layout !== 'title' && s.layout !== 'summary'); });
    var layouts = Object.create(null), run = 0, maxRun = 0, prev = null, visual = 0, badAnatomy = [], emptySlides = []; // v5.172: layout 'constructor' counted as function+1, '__proto__' vanished
    content.forEach(function (s, i) {
      var lay = trim(s.layout) || 'bullets';
      layouts[lay] = (layouts[lay] || 0) + 1;
      run = lay === prev ? run + 1 : 1; prev = lay;
      if (run > maxRun) maxRun = run;
      if (slideHasVisual(s)) visual++;
      if (!trim(s.title) && !trim(s.claim) && !trim(s.subtitle) && !trim(s.big)
        && !trim(s.explanation) && !arr(s.bullets).length && !arr(s.items).length
        && !arr(s.rows).length && !arr(s.steps).length && !arr(s.terms).length
        && !arr(s.headers).length && !arr(s.stats).length && !arr(s.images).length
        && !isObj(s.left) && !isObj(s.right) && !isObj(s.question)) emptySlides.push(i);
    });
    // BodyParts3D-only gate covers EVERY slide: a non-BP3D anatomy image
    // on the title/summary slide previously bypassed the audit entirely.
    list.forEach(function (s, i) {
      arr(s.images).forEach(function (img, j) {
        if (isObj(img) && (img.kind === 'anatomy' || img.provider || img.assetId)) {
          var v = validateAnatomyImage(img);
          if (!v.valid) badAnatomy.push({ slide: i, image: j, codes: v.errors.map(function (e) { return e.code; }) });
        }
      });
    });
    var distinct = Object.keys(layouts).length;
    var coverage = content.length ? Math.round((visual / content.length) * 100) / 100 : 1;
    var issues = [];
    if (content.length >= 6 && distinct <= 2) issues.push({ code: 'monotonous_layout', distinct: distinct, slides: content.length });
    if (maxRun >= 4) issues.push({ code: 'layout_run', run: maxRun });
    if (content.length >= 4 && coverage < 0.5) issues.push({ code: 'low_visual_coverage', coverage: coverage });
    badAnatomy.forEach(function (b) { issues.push({ code: 'non_bp3d_anatomy_image', slide: b.slide, image: b.image, codes: b.codes }); });
    emptySlides.forEach(function (i) { issues.push({ code: 'empty_slide', slide: i }); });
    return { ok: issues.length === 0, contentSlides: content.length, distinctLayouts: distinct,
      layouts: layouts, maxLayoutRun: maxRun, visualCoverage: coverage, issues: issues };
  }

  // Ordered content segments for one slide; each segment fits `avail` words
  // on its own (long text is pre-split at word boundaries, never cut) and
  // knows how to apply itself to a blank continuation chunk.
  function slideSegments(work, avail, leadBullets) {
    var segs = [];
    function push(words, apply) { if (words > 0) segs.push({ words: words, apply: apply }); }
    function bulletSegs(text) {
      splitTextWords(text, avail).forEach(function (chunk) {
        push(countWordsIn(chunk), function (c) { c.bullets.push(chunk); });
      });
    }
    function claimSegs(text) {
      splitTextWords(text, avail).forEach(function (chunk) {
        push(countWordsIn(chunk), function (c) {
          if (!c.claim) { c.claim = chunk; if (c.layout === 'keypoint') c.big = chunk; }
          else c.bullets.push(chunk);
        });
      });
    }
    function explanationSegs(text) {
      str(text).split(/\n+/).forEach(function (para) {
        splitTextWords(para, avail).forEach(function (chunk) {
          push(countWordsIn(chunk), function (c) {
            c.explanation = c.explanation ? c.explanation + '\n' + chunk : chunk;
          });
        });
      });
    }
    function pairSegs(it, applyPair) {
      var en = str(isObj(it) ? it.en : it), ar = str(isObj(it) ? it.ar : '');
      var cap = ar && en ? Math.max(1, Math.floor(avail / 2)) : avail;
      var ens = splitTextWords(en, cap), ars = splitTextWords(ar, cap);
      var k = Math.max(ens.length, ars.length);
      for (var i = 0; i < k; i++) {
        (function (e, a) {
          push(countWordsIn(e) + countWordsIn(a), function (c) { applyPair(c, { en: e, ar: a }); });
        })(ens[i] || '', ars[i] || '');
      }
    }
    (leadBullets || []).forEach(bulletSegs);
    var layout = work.layout;
    var pairItems = arr(work.items).length && isObj(work.items[0])
      && (work.items[0].en != null || work.items[0].ar != null);
    var structured = (layout === 'table' && arr(work.rows).length)
      || (layout === 'terms' && arr(work.terms).length)
      || (layout === 'steps' && arr(work.steps).length)
      || layout === 'compare' || layout === 'bilingual' || pairItems;
    if (structured && trim(work.claim)) claimSegs(work.claim);
    if (layout === 'table' && arr(work.rows).length) {
      arr(work.rows).forEach(function (row) {
        var cells = arr(row).map(function (c) { return str(c); });
        var cap = Math.max(1, Math.floor(avail / Math.max(1, cells.length)));
        var cellChunks = cells.map(function (c) { return splitTextWords(c, cap); });
        var k = Math.max.apply(null, cellChunks.map(function (c) { return c.length; }).concat([1]));
        for (var i = 0; i < k; i++) {
          (function (idx) {
            var outRow = cellChunks.map(function (c) { return c[idx] || ''; });
            push(outRow.reduce(function (a, c) { return a + countWordsIn(c); }, 0),
              function (c) { c.rows.push(outRow); });
          })(i);
        }
      });
    } else if (layout === 'terms' && arr(work.terms).length) {
      arr(work.terms).forEach(function (t) {
        var term = str(isObj(t) ? t.term : t), def = str(isObj(t) ? t.def : '');
        var cap = Math.max(1, avail - countWordsIn(term));
        var defs = splitTextWords(def, cap);
        if (!defs.length) defs = [''];
        defs.forEach(function (d) {
          push(countWordsIn(term) + countWordsIn(d), function (c) { c.terms.push({ term: term, def: d }); });
        });
      });
    } else if (layout === 'steps' && arr(work.steps).length) {
      arr(work.steps).forEach(function (s) {
        var label = str(isObj(s) ? s.label : s), text = str(isObj(s) ? s.text : '');
        var cap = Math.max(1, avail - countWordsIn(label));
        var texts = splitTextWords(text, cap);
        if (!texts.length) texts = [''];
        texts.forEach(function (tx) {
          push(countWordsIn(label) + countWordsIn(tx), function (c) { c.steps.push({ label: label, text: tx }); });
        });
      });
    } else if (layout === 'compare') {
      [['left', work.left], ['right', work.right]].forEach(function (pair) {
        var side = pair[1];
        if (!isObj(side)) return;
        arr(side.items).forEach(function (it) {
          if (isObj(it) && (it.en != null || it.ar != null)) {
            pairSegs(it, function (c, p) { c[pair[0]].items.push(p); });
          } else {
            splitTextWords(isObj(it) ? (it.text || it.label || '') : it, avail).forEach(function (chunk) {
              push(countWordsIn(chunk), function (c) { c[pair[0]].items.push(chunk); });
            });
          }
        });
      });
    } else if (layout === 'bilingual' || pairItems) {
      arr(work.items).forEach(function (it) {
        pairSegs(it, function (c, p) { c.items.push(p); });
      });
    } else if (trim(work.claim)) {
      claimSegs(work.claim);
    } else if (trim(work.big)) {
      claimSegs(work.big);
    }
    arr(work.bullets).forEach(function (b) { bulletSegs(isObj(b) ? (b.text || b.label || '') : b); });
    if (trim(work.explanation)) explanationSegs(work.explanation);
    return segs;
  }

  function blankChunk(slide) {
    var c = Object.assign({}, slide);
    c.bullets = []; c.claim = ''; if (c.big != null) c.big = '';
    c.items = []; c.steps = []; c.terms = []; c.rows = []; c.explanation = '';
    if (isObj(c.left)) c.left = Object.assign({}, c.left, { items: [], explanation: '' });
    if (isObj(c.right)) c.right = Object.assign({}, c.right, { items: [], explanation: '' });
    c.images = []; c.stats = [];
    c.warnings = arr(slide.warnings).slice();
    c.citations = arr(slide.citations).slice();
    c.pg = arr(slide.pg).slice();
    return c;
  }

  // Split one over-budget slide into continuation slides of at most
  // `budget` visible words each. No text is dropped: segment words plus
  // the repeated title/subtitle/headers overhead stay within budget, and
  // one word is reserved for the "(k/n)" continuation suffix.
  function splitSlideWords(slide, opts, warnings, where) {
    var budget = opts.budget;
    if (slide.kind === 'title' || slide.kind === 'summary' || slide.kind === 'question') return [slide];
    if (countSlideWords(slide) <= budget) return [slide];
    if (slide.layout === 'twoUp') {
      var parts = [];
      [slide.left, slide.right].forEach(function (side) {
        if (!isObj(side)) return;
        var s = Object.assign({}, slide, {
          layout: 'bilingual', title: side.title || '', subtitle: side.subtitle || '',
          items: arr(side.items), explanation: side.explanation || '',
          left: null, right: null, bullets: [], claim: '', big: ''
        });
        parts.push.apply(parts, splitSlideWords(s, opts, warnings, where));
      });
      if (parts.length) {
        warnings.push(issue('split_word_budget',
          'Two-up slide exceeded ' + budget + ' words; split into bilingual slides without dropping text.',
          { where: where, words: countSlideWords(slide), parts: parts.length }));
        return parts;
      }
      return [slide];
    }
    var work = Object.assign({}, slide), leadBullets = [];
    ['title', 'subtitle'].forEach(function (k) {
      if (countWordsIn(work[k]) > 10) {
        var chunks = splitTextWords(work[k], 7);
        work[k] = chunks[0];
        leadBullets.push(chunks.slice(1).join(' '));
      }
    });
    var overhead = countWordsIn(work.title) + countWordsIn(work.subtitle)
      + arr(work.headers).reduce(function (a, hcell) { return a + countWordsIn(hcell); }, 0)
      + (work.layout === 'compare'
        ? countWordsIn(work.left && work.left.title) + countWordsIn(work.right && work.right.title) : 0);
    var avail = Math.max(4, budget - overhead - 1);
    var segs = slideSegments(work, avail, leadBullets);
    if (!segs.length) return [slide];
    var groups = [], cur = [], curWords = 0;
    segs.forEach(function (seg) {
      if (cur.length && curWords + seg.words > avail) { groups.push(cur); cur = []; curWords = 0; }
      cur.push(seg); curWords += seg.words;
    });
    if (cur.length) groups.push(cur);
    if (groups.length === 1 && !leadBullets.length) return [slide];
    warnings.push(issue('split_word_budget',
      'Slide exceeded ' + budget + ' words; split into ' + groups.length + ' slides without dropping text.',
      { where: where, words: countSlideWords(slide), parts: groups.length }));
    return groups.map(function (group, gi) {
      var c = blankChunk(work);
      if (gi > 0 && c.title) c.title = c.title + ' (' + (gi + 1) + '/' + groups.length + ')';
      if (gi === 0) {
        c.images = slide.images || []; c.stats = slide.stats || [];
      } else if (opts.verbatim) {
        c.notes = '';
      } else {
        c.notes = (opts.lang === 'ar' ? 'تكملة الشريحة السابقة. ' : 'Continuation of the previous slide. ')
          + (trim(slide.claim) || trim(slide.title) || '');
      }
      group.forEach(function (seg) { seg.apply(c); });
      c.wordCount = countSlideWords(c);
      return c;
    });
  }

  // normalizeDeck(deck, {templateMode, registry|sources+chunks, lang})
  // Input: {title, templateMode?, slides:[...], links?} or a bare slide array.
  // Output slides stay compatible with the existing pptx-writer fields
  // (layout/title/bullets/notes/pg/citationStatus/images) and add the studio
  // contract fields (kind, claim, citations, warnings, transition, stats,
  // links, revealPending). Input is never mutated.
  function normalizeDeck(input, opts) {
    opts = opts || {};
    var warnings = [], errors = [];
    var deck = Array.isArray(input) ? { slides: input } : (isObj(input) ? input : {});
    var registry = opts.registry || (opts.sources || opts.chunks ? { sources: opts.sources || [], chunks: opts.chunks || [] } : null);
    var mode = normalizeTemplateMode(opts.templateMode || deck.templateMode || deck.template);
    var tpl = TEMPLATE_MODES[mode];
    var lang = opts.lang || deck.lang || (/[\u0600-\u06FF]/.test(str(deck.title)) ? 'ar' : 'en');
    // Verbatim (exact-copy) decks: word-budget splitting still applies
    // (it drops nothing), but no summary slide, generated speaker notes
    // or citation/visual warnings are invented on top of the source.
    var verbatim = !!(opts.verbatim || deck.verbatim);
    var wordBudget = Math.max(5, Number(opts.maxSlideWords) || MAX_SLIDE_WORDS);
    var rawSlides = arr(deck.slides);
    if (!rawSlides.length) errors.push(issue('deck_empty', 'Deck has no slides.'));
    var deckLinks = normalizeLinks(deck.links);
    var out = [];

    function baseSlide(raw, kind, layout) {
      var preserved = {};
      ['subtitle','big','items','steps','terms','headers','rows','left','right','explanation','variant','explOnly','sourceRefs','sourceDocId','fg','bg','textColor','background','backgroundColor','color'].forEach(function (k) {
        if (raw && raw[k] != null) preserved[k] = raw[k];
      });
      return Object.assign(preserved, {
        kind: kind,
        layout: KNOWN_LAYOUTS[layout] ? layout : tpl.layout,
        title: '', claim: '', bullets: [], notes: '',
        citations: [], citationStatus: 'no-source-refs', pg: [],
        images: [], stats: [], links: normalizeLinks(null),
        transition: tpl.transition, animation: tpl.animation,
        warnings: []
      });
    }

    function finish(slide, raw, where, needsCitation) {
      if (verbatim) needsCitation = false;
      slide.citations = slideCitations(raw, registry, slide.warnings, where);
      slide.pg = slide.citations.map(function (c) {
        return c.locator.page != null ? c.locator.page : (c.locator.slide != null ? c.locator.slide : null);
      }).filter(function (n) { return n != null; });
      if (slide.citations.length) {
        slide.citationStatus = 'cited';
      } else if (needsCitation) {
        slide.citationStatus = 'warning-no-valid-citation';
        var msg = lang === 'ar'
          ? 'تحذير: لا توجد إحالة مصدرية صالحة لهذه الشريحة — راجعها قبل الاعتماد عليها.'
          : 'Warning: no valid source citation for this slide — verify before relying on it.';
        slide.warning = msg;
        slide.warnings.push(issue('missing_citation', msg, { where: where }));
      }
      slide.stats = normalizeStats(raw, slide.citations.length > 0, slide.warnings, where, lang);
      slide.stats.forEach(function (s) { slide.bullets.push(s.value + (s.label ? ' — ' + s.label : '')); });
      // Anatomy gate + attribution into notes.
      arr(raw.images || raw.image).forEach(function (img) {
        if (!isObj(img)) return;
        if (isAnatomyImage(img)) {
          var v = validateAnatomyImage(img);
          if (!v.valid) {
            slide.warnings.push(issue('anatomy_image_rejected',
              'Anatomy image rejected: ' + v.errors.map(function (e) { return e.code; }).join(', '), { where: where }));
            return;
          }
          var kept = Object.assign({}, img);
          kept.attribution = trim(img.attribution || img.credit);
          slide.images.push(kept);
        } else {
          slide.images.push(Object.assign({}, img));
        }
      });
      var notes = cleanText(raw.notes || raw.speakerNotes || '', slide.warnings, where + '.notes');
      if (!notes && !verbatim) {
        var seed = slide.claim || slide.title || slide.bullets[0] || '';
        notes = (lang === 'ar' ? 'اشرح: ' : 'Explain: ') + seed;
        slide.warnings.push(issue('speaker_notes_generated', 'Speaker notes generated from the slide claim.', { where: where }));
      }
      var citeLine = verbatim ? '' : (slide.citations.length
        ? (lang === 'ar' ? 'المصدر: ' : 'Source: ') + slide.citations.map(function (c) { return c.label; }).join('؛ ')
        : (needsCitation ? slide.warning : ''));
      var attrLine = slide.images.filter(isAnatomyImage).map(function (im) { return im.attribution; }).join('؛ ');
      slide.notes = [notes, citeLine, attrLine].filter(Boolean).join('\n');
      slide.links = normalizeLinks(raw.links);
      mergeLinks(deckLinks, slide.links);
      warnings.push.apply(warnings, slide.warnings);
      return slide;
    }

    rawSlides.forEach(function (rawIn, ri) {
      var raw = isObj(rawIn) ? rawIn : {};
      var where = 'slides[' + ri + ']';
      var kind = trim(raw.kind || raw.type).toLowerCase();
      var layout = trim(raw.layout) || (kind === 'title' ? 'title' : (kind === 'summary' ? 'summary' : tpl.layout));

      if (kind === 'reveal') {           // caller-supplied reveal: keep, cited
        var rv = baseSlide(raw, 'reveal', layout === 'title' ? 'keypoint' : layout);
        rv.title = cleanText(raw.title || (lang === 'ar' ? 'الإجابة' : 'Answer'), rv.warnings, where);
        rv.claim = cleanText(raw.claim || raw.big || raw.answer || '', rv.warnings, where);
        rv.bullets = cleanList(raw.bullets || raw.items, rv.warnings, where);
        if (raw.explanation) rv.bullets.push(cleanText(raw.explanation, rv.warnings, where));
        rv.explanation = ''; // already carried as a bullet; never count/render twice
        out.push(finish(rv, raw, where, true));
        return;
      }

      var q = questionOf(raw);
      if (q && q.text) {
        var qs = baseSlide(raw, 'question', 'bullets');
        qs.title = cleanText(raw.title || (lang === 'ar' ? 'سؤال' : 'Question'), qs.warnings, where);
        qs.claim = scrubAnswer(cleanText(q.text, qs.warnings, where), q.answer);
        qs.bullets = q.options.map(function (o, i) { return String.fromCharCode(65 + i) + '. ' + o; });
        qs.question = { text: qs.claim, options: q.options };   // no answer, no correct index
        qs.explanation = ''; // explanation belongs to the reveal slide only
        qs.revealPending = !!q.answer;
        var qRaw = clone(raw);
        qRaw.notes = scrubAnswer(str(raw.notes || raw.speakerNotes || ''), q.answer);
        out.push(finish(qs, qRaw, where, true));
        var next = rawSlides[ri + 1];
        var nextIsReveal = isObj(next) && trim(next.kind || next.type).toLowerCase() === 'reveal';
        if (q.answer && !nextIsReveal) {
          var reveal = baseSlide(raw, 'reveal', 'keypoint');
          reveal.title = lang === 'ar' ? 'الإجابة' : 'Answer';
          reveal.claim = cleanText(q.answer, reveal.warnings, where + '.reveal');
          reveal.bullets = q.explanation ? [cleanText(q.explanation, reveal.warnings, where + '.reveal')] : [];
          reveal.revealOf = out.length - 1;
          var rRaw = clone(raw);
          rRaw.notes = q.explanation || '';
          rRaw.stats = []; rRaw.images = [];
          out.push(finish(reveal, rRaw, where + '.reveal', true));
        } else if (!q.answer) {
          qs.warnings.push(issue('question_without_answer', 'Question has no answer; no reveal slide created.', { where: where }));
          warnings.push(qs.warnings[qs.warnings.length - 1]);
        }
        return;
      }

      // One claim per slide: a claims[] array is split, never crammed.
      var claims = arr(raw.claims).map(function (c) { return cleanText(isObj(c) ? (c.text || c.claim) : c, warnings, where + '.claims'); }).filter(Boolean);
      var mainClaim = cleanText(raw.claim || raw.big || raw.keypoint || '', warnings, where);
      if (claims.length > 1) {
        warnings.push(issue('split_multi_claim', 'Slide carried ' + claims.length + ' claims; split into one claim per slide.', { where: where }));
      } else if (claims.length === 1 && !mainClaim) {
        mainClaim = claims[0]; claims = [];
      }
      var claimList = claims.length ? claims : [mainClaim];
      var allBullets = cleanList(raw.bullets || raw.items || raw.points, warnings, where + '.bullets');

      claimList.forEach(function (claim, ci) {
        // Bullets beyond the template budget continue on their own slide.
        var chunksOfBullets = [];
        var bulletsForClaim = ci === 0 ? allBullets : [];
        if (!bulletsForClaim.length) chunksOfBullets = [[]];
        else for (var b = 0; b < bulletsForClaim.length; b += tpl.maxBullets) {
          chunksOfBullets.push(bulletsForClaim.slice(b, b + tpl.maxBullets));
        }
        if (chunksOfBullets.length > 1) {
          warnings.push(issue('split_bullet_overflow', 'Bullets exceeded template budget; continued on extra slide(s).', { where: where }));
        }
        chunksOfBullets.forEach(function (bullets, bi) {
          var isTitle = layout === 'title' && ci === 0 && bi === 0;
          var isSummary = (layout === 'summary' || kind === 'summary') && ci === 0 && bi === 0;
          var slide = baseSlide(raw, isTitle ? 'title' : (isSummary ? 'summary' : 'content'),
            isTitle ? 'title' : (isSummary ? 'summary' : layout));
          slide.title = cleanText(raw.title || '', slide.warnings, where + '.title');
          if ((ci > 0 || bi > 0) && slide.title) slide.title += ' (' + (ci + bi + 1) + ')';
          slide.claim = bi === 0 ? claim : '';
          if (slide.layout === 'keypoint' && slide.claim) slide.big = slide.claim;
          slide.bullets = bullets.slice();
          var sRaw = clone(raw);
          if (ci > 0 || bi > 0) {
            sRaw.stats = []; sRaw.images = [];
            slide.items = []; slide.steps = []; slide.terms = []; slide.rows = [];
            slide.left = null; slide.right = null; slide.explanation = '';
          }
          out.push(finish(slide, sRaw, where, !isTitle && !isSummary));
        });
      });
    });

    // Word budget + visual gate (v5.156): split over-budget slides into
    // continuations (never truncate), then flag content slides that carry
    // no visual element (image, table, compare, steps, terms, stat).
    var splitOut = [];
    out.forEach(function (s, i) {
      splitOut.push.apply(splitOut, splitSlideWords(s,
        { budget: wordBudget, lang: lang, verbatim: verbatim }, warnings, 'slides[' + i + ']'));
    });
    out = splitOut;
    out.forEach(function (s) {
      s.wordCount = countSlideWords(s);
      // v5.162 visual audit (contrast/font/title/alt) on every slide.
      s.visualAudit = slideVisualAudit(s);
      if (!verbatim) s.visualAudit.issues.forEach(function (vi) {
        var vmsg2 = lang === 'ar'
          ? 'بوابة بصرية: ' + ({ low_contrast: 'تباين منخفض (' + vi.ratio + ':1، يلزم 4.5:1 على الأقل)',
              small_font: 'خط صغير مقدّر (' + vi.estFontPt + 'pt) — قسّم الشريحة',
              long_title: 'عنوان طويل (' + vi.chars + ' حرفًا)',
              long_bullet: 'نقطة طويلة (' + vi.chars + ' حرفًا) — اختصرها',
              image_missing_alt: 'صورة بلا نص بديل (alt)' }[vi.code] || vi.code)
          : 'Visual gate: ' + vi.code + (vi.ratio ? ' (' + vi.ratio + ':1, need >= 4.5:1)' : '')
            + (vi.estFontPt ? ' (est. ' + vi.estFontPt + 'pt)' : '');
        var w2 = issue(vi.code, vmsg2, { title: s.title || null });
        s.warnings.push(w2); warnings.push(w2);
      });
      if (s.kind !== 'content') return;
      s.visualStatus = slideHasVisual(s) ? 'present' : 'missing';
      if (s.visualStatus === 'missing' && !verbatim) {
        var vmsg = lang === 'ar'
          ? 'بوابة بصرية: شريحة محتوى بلا عنصر بصري (صورة/جدول/مقارنة/خطوات) — أضف عنصرًا بصريًا أو راجعها.'
          : 'Visual gate: content slide has no visual element (image/table/compare/steps) — add one or review it.';
        var viss = issue('missing_visual', vmsg, { title: s.title || null });
        s.warnings.push(viss);
        warnings.push(viss);
      }
    });

    // Summary slide: always present, always last, always carrying the
    // flashcard / exam / anatomy links collected across the deck.
    var summaryIdx = -1;
    out.forEach(function (s, i) { if (s.kind === 'summary') summaryIdx = i; });
    var summary;
    if (summaryIdx >= 0) {
      summary = out.splice(summaryIdx, 1)[0];
    } else if (verbatim) {
      summary = null; // exact-copy mode adds no summary slide of its own
    } else {
      summary = baseSlide({}, 'summary', 'summary');
      summary.title = lang === 'ar' ? 'الخلاصة والروابط' : 'Summary & links';
      summary.notes = lang === 'ar' ? 'راجع الروابط التالية للتثبيت.' : 'Use the links below to consolidate.';
      summary.citationStatus = 'summary';
      warnings.push(issue('summary_slide_added', 'Summary slide added with deck links.'));
    }
    if (!summary) {
      var vtitle = cleanText(deck.title || (out[0] && out[0].title) || '', warnings, 'deck.title');
      return {
        title: vtitle, templateMode: mode, template: tpl, lang: lang,
        slides: out, variety: deckVarietyAudit(out), summary: { links: deckLinks, slideIndex: -1 },
        warnings: warnings, errors: errors, valid: errors.length === 0
      };
    }
    summary.links = mergeLinks(normalizeLinks(summary.links), deckLinks);
    var linkLines = [];
    summary.links.flashcards.forEach(function (e) { linkLines.push((lang === 'ar' ? 'بطاقة: ' : 'Flashcard: ') + (e.label || e.id)); });
    summary.links.exam.forEach(function (e) { linkLines.push((lang === 'ar' ? 'امتحان: ' : 'Exam: ') + (e.label || e.id)); });
    summary.links.anatomy.forEach(function (e) { linkLines.push((lang === 'ar' ? 'تشريح: ' : 'Anatomy: ') + (e.label || e.id)); });
    linkLines.forEach(function (line) { if (summary.bullets.indexOf(line) < 0) summary.bullets.push(line); });
    if (!linkCount(summary.links)) {
      summary.warnings.push(issue('missing_summary_links', 'Summary has no flashcard/exam/anatomy links yet.'));
      warnings.push(summary.warnings[summary.warnings.length - 1]);
    }
    summary.wordCount = countSlideWords(summary);
    summary.visualAudit = slideVisualAudit(summary);
    out.push(summary);
    // v5.163 variety gate: layout diversity + visual coverage + BP3D-only.
    var variety = deckVarietyAudit(out);
    if (!verbatim) variety.issues.forEach(function (vi) {
      warnings.push(issue(vi.code, lang === 'ar'
        ? 'بوابة تنوع: ' + ({ monotonous_layout: 'قوالب رتيبة (' + vi.distinct + ' تخطيط فقط لـ' + vi.slides + ' شريحة) — نوّع التخطيطات',
            layout_run: vi.run + ' شرائح متتالية بنفس التخطيط — اكسر الرتابة',
            low_visual_coverage: 'تغطية بصرية منخفضة (' + Math.round(vi.coverage * 100) + '%) — أضف صور BodyParts3D/جداول/مقارنات',
            non_bp3d_anatomy_image: 'صورة تشريح ليست من BodyParts3D — مرفوضة' }[vi.code] || vi.code)
        : 'Variety gate: ' + vi.code));
    });

    var title = cleanText(deck.title || (out[0] && out[0].title) || '', warnings, 'deck.title');
    return {
      title: title,
      templateMode: mode,
      template: tpl,
      variety: variety,
      lang: lang,
      slides: out,
      summary: { links: summary.links, slideIndex: out.length - 1 },
      warnings: warnings,
      errors: errors,
      valid: errors.length === 0
    };
  }

  // Read-only check of a raw deck: reports what normalizeDeck would fix or
  // reject, without returning a rewritten deck.
  function validateDeck(input, opts) {
    var normalized = normalizeDeck(input, opts);
    var problems = normalized.errors.concat(normalized.warnings);
    return { valid: normalized.valid, problems: problems, slideCount: normalized.slides.length, templateMode: normalized.templateMode };
  }

  /* ---------------- PPTX transition / timing XML ----------------
   * Fragments for the existing writer in index.html. In a slide part the
   * schema order is: <p:cSld/><p:clrMapOvr/><p:transition/><p:timing/>.
   * injectSlideAnimation() performs that insertion (and is idempotent), so
   * the coordinator only has to pass the built slide XML through it.
   */

  var TRANSITIONS = { fade: 'fade', push: 'push', wipe: 'wipe', cover: 'cover', none: 'none' };

  function transitionXml(mode, opts) {
    opts = opts || {};
    var m = trim(mode).toLowerCase();
    if (TEMPLATE_MODES[trim(mode).toUpperCase()] && m.length === 1) {
      m = TEMPLATE_MODES[trim(mode).toUpperCase()].transition;
    }
    if (!Object.prototype.hasOwnProperty.call(TRANSITIONS, m)) { // v5.171: 'constructor' emitted <p:constructor> XML
      throw new TypeError('ApexStudio.transitionXml: unknown transition "' + str(mode) + '" (expected fade|push|wipe|cover|none or template A|B|C|D)');
    }
    if (m === 'none') return '';
    var spd = ['slow', 'med', 'fast'].indexOf(trim(opts.speed).toLowerCase()) >= 0 ? trim(opts.speed).toLowerCase() : 'med';
    var dir = ['l', 'r', 'u', 'd'].indexOf(trim(opts.dir).toLowerCase()) >= 0 ? trim(opts.dir).toLowerCase() : 'l';
    var inner;
    if (m === 'fade') inner = '<p:fade thruBlk="' + (opts.thruBlack === false ? '0' : '1') + '"/>';
    else inner = '<p:' + m + ' dir="' + dir + '"/>';
    return '<p:transition spd="' + spd + '">' + inner + '</p:transition>';
  }

  function validShapeIds(shapeIds) {
    var seen = {}, out = [];
    arr(shapeIds).forEach(function (id) {
      var n = Number(id);
      if (!Number.isInteger(n) || n <= 0) {
        throw new TypeError('ApexStudio.timingXml: shape ids must be positive integers, got "' + str(id) + '"');
      }
      if (!seen[n]) { seen[n] = true; out.push(n); }
    });
    return out;
  }

  // Sequential fade: one click group per shape, in the given order.
  // Returns '' for no shapes (a slide without animation needs no timing).
  function timingXml(shapeIds, opts) {
    opts = opts || {};
    var ids = validShapeIds(shapeIds);
    if (!ids.length) return '';
    var dur = Math.max(50, Math.min(10000, Math.round(Number(opts.dur)) || 500));
    var nextId = 1;
    function nid() { return nextId++; }
    var rootId = nid(), seqId = nid();
    var groups = ids.map(function (spid) {
      var parId = nid(), innerParId = nid(), effectId = nid(), setId = nid(), animId = nid();
      return '<p:par><p:cTn id="' + parId + '" fill="hold">'
        + '<p:stCondLst><p:cond delay="indefinite" evt="onClick"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:stCondLst>'
        + '<p:childTnLst><p:par><p:cTn id="' + innerParId + '" fill="hold">'
        + '<p:stCondLst><p:cond delay="0"/></p:stCondLst>'
        + '<p:childTnLst><p:par><p:cTn id="' + effectId + '" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="clickEffect">'
        + '<p:stCondLst><p:cond delay="0"/></p:stCondLst>'
        + '<p:childTnLst>'
        + '<p:set><p:cBhvr><p:cTn id="' + setId + '" dur="1" fill="hold">'
        + '<p:stCondLst><p:cond delay="0"/></p:stCondLst>'
        + '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cTn>'
        + '<p:tgtEl><p:spTgt spid="' + spid + '"/></p:tgtEl></p:cBhvr>'
        + '<p:to><p:strVal val="visible"/></p:to></p:set>'
        + '<p:animEffect transition="in" filter="fade"><p:cBhvr>'
        + '<p:cTn id="' + animId + '" dur="' + dur + '"/>'
        + '<p:tgtEl><p:spTgt spid="' + spid + '"/></p:tgtEl></p:cBhvr></p:animEffect>'
        + '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>';
    }).join('');
    return '<p:timing><p:tnLst><p:par>'
      + '<p:cTn id="' + rootId + '" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
      + '<p:seq concurrent="1" nextAc="seek"><p:cTn id="' + seqId + '" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
      + groups
      + '</p:childTnLst></p:cTn>'
      + '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
      + '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>'
      + '</p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
  }

  // Shape ids present in a built slide's XML (cNvPr ids), group id 1 excluded.
  // Lets the coordinator animate exactly the shapes the writer emitted.
  function shapeIdsFromXml(slideXml) {
    var ids = [], seen = {}, re = /<p:cNvPr\s+id="(\d+)"/g, m;
    var xml = str(slideXml);
    while ((m = re.exec(xml)) !== null) {
      var n = Number(m[1]);
      if (n > 1 && !seen[n]) { seen[n] = true; ids.push(n); }
    }
    return ids;
  }

  // Insert/replace transition+timing in a complete slide part, preserving
  // schema order (after clrMapOvr/cSld, before </p:sld>). Idempotent.
  function injectSlideAnimation(slideXml, opts) {
    opts = opts || {};
    var xml = str(slideXml);
    if (xml.indexOf('</p:sld>') < 0) {
      throw new TypeError('ApexStudio.injectSlideAnimation: expected a complete <p:sld> part');
    }
    var transition = opts.transition != null ? transitionXml(opts.transition, opts) : '';
    var shapeIds = opts.shapeIds != null ? opts.shapeIds
      : (opts.animate === 'all' ? shapeIdsFromXml(xml) : []);
    var timing = timingXml(shapeIds, opts);
    xml = xml.replace(/<p:transition[\s\S]*?<\/p:transition>/, '')
             .replace(/<p:timing>[\s\S]*?<\/p:timing>/, '');
    return xml.replace('</p:sld>', transition + timing + '</p:sld>');
  }


  // v5.149 large-reference support: build a SMALL cited excerpt for Zolai from
  // locally extracted text with [صفحة N] markers. Never the whole file; the
  // caller must obtain Fariss approval before sending (requiresApproval:true).
  function buildCitedExcerpt(text, query, opts) {
    opts = opts || {};
    // v5.169: an explicit small cap was overridden (maxChars:100 -> 500,
    // maxChars:0 -> 6000) — the excerpt sent more than the caller allowed.
    // Explicit finite cap is honoured (0 = no excerpt); absent = 6000.
    var maxChars = opts.maxChars != null && isFinite(Number(opts.maxChars))
      ? Math.max(0, Math.min(12000, Math.floor(Number(opts.maxChars)))) : 6000;
    var src = String(text || '');
    var pages = [];
    // v5.166: Arabic-Indic page markers («[صفحة ٧]») were not recognised, so
    // the citation degraded to "no page numbering" and the marker leaked
    // into the excerpt; page 0 was kept as a fake page. Query scoring now
    // uses the same Arabic normalisation as library search (a diacritic
    // query «القَلْب» scored 0 and excerpts fell back to the first pages).
    // v5.174: extractors also emit '--- page 3 ---' / 'Page 3:' /
    // 'صفحة ٣:' line markers; only '[page 3]' was recognised, so the
    // citation degraded to "no page numbering" and markers leaked in.
    var re = /\[(?:صفحة|page)\s*([0-9\u0660-\u0669\u06F0-\u06F9]+)\]|(?:^|\n)[ \t]*(?:-{2,}[ \t]*)?(?:صفحة|page)\s*([0-9\u0660-\u0669\u06F0-\u06F9]+)[ \t]*(?:-{2,}|:)/gi, m, last = null;
    while ((m = re.exec(src))) { if (last) last.end = m.index; var pn = Number(normalizeSearchText(m[1] || m[2])); last = { page: pn > 0 ? pn : null, start: re.lastIndex, end: src.length }; pages.push(last); }
    if (!pages.length) pages = [{ page: null, start: 0, end: src.length }];
    var q = normalizeSearchText(query || '').split(/\s+/).filter(function (w) { return w.length > 2; });
    var qStems = tokenize(query || '');
    var scored = pages.map(function (pg) {
      var body = src.slice(pg.start, pg.end);
      var low = normalizeSearchText(body), score = 0;
      q.forEach(function (w) { var i = low.indexOf(w); while (i >= 0) { score++; i = low.indexOf(w, i + w.length); } });
      // v5.174: 'شريان' scored 0 on a page about 'الشرايين' (substring
      // only), so excerpts fell back to the first pages. Stem-match too.
      if (!score && qStems.length) {
        var bodyStems = {};
        tokenize(body).forEach(function (t) { bodyStems[t] = 1; });
        qStems.forEach(function (t) { if (bodyStems[t]) score++; });
      }
      return { page: pg.page, body: body.trim(), score: score };
    }).filter(function (x) { return x.body; });
    scored.sort(function (a, b) { return b.score - a.score; });
    var chosen = (q.length && scored.some(function (x) { return x.score > 0; })) ? scored.filter(function (x) { return x.score > 0; }) : scored.slice(0, 3);
    var out = [], used = 0;
    for (var i = 0; i < chosen.length && used < maxChars; i++) {
      var room = maxChars - used;
      var chunk = chosen[i].body.slice(0, room);
      // v5.166: never end an excerpt on a lone high surrogate (emoji cut).
      if (/[\uD800-\uDBFF]$/.test(chunk)) chunk = chunk.slice(0, -1);
      out.push({ page: chosen[i].page, text: chunk, citation: chosen[i].page ? ('صفحة ' + chosen[i].page) : 'بدون ترقيم صفحات في النص المستخرج' });
      used += chunk.length;
    }
    return { excerpts: out, totalChars: used, maxChars: maxChars, requiresApproval: true, autoSend: false,
      note: 'مقتطفات صغيرة فقط مع أرقام صفحات؛ لا يُرفع الملف الكامل ولا يُرسل شيء دون موافقة فارس.' };
  }

  var api = {
    VERSION: VERSION,
    // source engine
    normalizeSource: normalizeSource,
    chunkSource: chunkSource,
    makeCitation: makeCitation,
    openTarget: openTarget,
    validateCitation: validateCitation,
    formatLocator: formatLocator,
    formatTime: formatTime,
    searchChunks: searchChunks,
    normalizeSearchText: normalizeSearchText,
    linkProposal: linkProposal,
    STUDIO_OUTPUT_KINDS: STUDIO_OUTPUT_KINDS,
    buildStudioOutput: buildStudioOutput,
    validateStudioOutput: validateStudioOutput,
    approveStudioOutput: approveStudioOutput,
    rejectStudioOutput: rejectStudioOutput,
    MEDIA_LIMITS: MEDIA_LIMITS,
    analyzeLearning: analyzeLearning,
    LEARNING_EVIDENCE_THRESHOLD: LEARNING_EVIDENCE_THRESHOLD,
    learningIdFor: learningIdFor,
    buildLearningLoop: buildLearningLoop,
    deriveBinaryManifest: deriveBinaryManifest,
    OPEN_EXPORT_STORES: OPEN_EXPORT_STORES,
    OPEN_EXPORT_LIMITS: OPEN_EXPORT_LIMITS,
    stripOpenSecrets: stripOpenSecrets,
    buildOpenExport: buildOpenExport,
    validateOpenExport: validateOpenExport,
    previewOpenImport: previewOpenImport,
    planOpenImport: planOpenImport,
    BENCHMARK_CRITERIA: BENCHMARK_CRITERIA,
    BENCHMARK_TASKS: BENCHMARK_TASKS,
    createBenchmarkRun: createBenchmarkRun,
    recordBenchmarkScore: recordBenchmarkScore,
    scoreBenchmark: scoreBenchmark,
    benchmarkPacket: benchmarkPacket,
    hasPlaceholder: hasPlaceholder,
    stripPlaceholders: stripPlaceholders,
    // ppt studio
    TEMPLATE_MODES: TEMPLATE_MODES,
    DEFAULT_TEMPLATE_MODE: DEFAULT_TEMPLATE_MODE,
    normalizeTemplateMode: normalizeTemplateMode,
    fusedSceneSvg: fusedSceneSvg,
    normalizeDeck: normalizeDeck,
    validateDeck: validateDeck,
    countSlideWords: countSlideWords,
    MAX_SLIDE_WORDS: MAX_SLIDE_WORDS,
    slideHasVisual: slideHasVisual,
    contrastRatio: contrastRatio,
    slideVisualAudit: slideVisualAudit, deckVarietyAudit: deckVarietyAudit,
    validateAnatomyImage: validateAnatomyImage,
    isAnatomyImage: isAnatomyImage,
    ANATOMY_ASSETS: ANATOMY_ASSETS,
    ANATOMY_ATTRIBUTION: ANATOMY_ATTRIBUTION,
    anatomyAsset: anatomyAsset,
    anatomySlide: anatomySlide,
    ANATOMY_SUBJECTS: ANATOMY_SUBJECTS,
    anatomyCatalog: anatomyCatalog,
    normalizeAnatomySubject: normalizeAnatomySubject,
    // pptx animation xml
    TRANSITIONS: TRANSITIONS,
    transitionXml: transitionXml,
    timingXml: timingXml,
    shapeIdsFromXml: shapeIdsFromXml,
    injectSlideAnimation: injectSlideAnimation,
    escapeXml: escapeXml,
    buildCitedExcerpt: buildCitedExcerpt
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) { global.ApexStudio = api; global.ApexSourceEngine = api; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
