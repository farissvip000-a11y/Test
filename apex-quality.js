/* APEX 27 — quality, validation, scheduling and safety helpers (round 1).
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
    /AIza[0-9A-Za-z_-]{20,}/g,                       // Google API keys
    /sk-ant-[0-9A-Za-z_-]{8,}/g,                     // Anthropic
    /sk-or-[0-9A-Za-z_-]{8,}/g,                      // OpenRouter
    /sk-[0-9A-Za-z_-]{20,}/g,                        // OpenAI-style
    /gsk_[0-9A-Za-z_-]{8,}/g,                        // Groq
    /csk-[0-9A-Za-z_-]{8,}/g,                        // Cerebras
    /(Bearer\s+)[0-9A-Za-z._~+/-]{12,}/gi,
    /([?&](?:key|api_key|apikey|access_token)=)[^&\s"']+/gi,
    /((?:x-goog-api-key|api-key|apikey|x-api-key)\s*[:=]\s*)[^\s"',}]+/gi,
    /("(?:apiKey|api_key|apikey|access_token|refresh_token|authorization|password|secret)"\s*:\s*")[^"]*(")/gi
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
      out = out.replace(re, function (m, g1, g2) {
        if (g1 && g2) return g1 + '[REDACTED]' + g2;
        if (g1) return g1 + '[REDACTED]';
        return '[REDACTED]';
      });
    });
    return out;
  }

  var SECRET_FIELD = /^(api_?key|apikey|access_token|refresh_token|authorization|password|secret|token)$/i;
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
        out[k] = redactDeep(value[k], keys, depth + 1);
      });
      return out;
    }
    return value;
  }

  /* ---------------- exam questions ---------------- */

  var DIFFS = ['easy', 'medium', 'hard'];
  var QTYPES = ['mcq', 'tf', 'short', 'blank'];

  function normDiff(d) {
    if (d === 1 || d === '1') return 'easy';
    if (d === 2 || d === '2') return 'medium';
    if (d === 3 || d === '3' || d === 4 || d === '4') return 'hard';
    var s = String(d || '').toLowerCase();
    return DIFFS.indexOf(s) >= 0 ? s : null;
  }
  function qText(q) { return String((q && (q.text != null ? q.text : q.question)) || '').trim(); }
  function qTopic(q) {
    if (!q) return '';
    return String(q.topic || q.subjectName || q.subject || q.subjectId || '').trim();
  }
  function qType(q) {
    if (q && QTYPES.indexOf(q.type) >= 0) return q.type;
    if (q && Array.isArray(q.options)) return 'mcq';
    if (q && typeof q.correct === 'boolean') return 'tf';
    return null;
  }
  function answerIndex(q) {
    if (!q) return null;
    var v = q.correct != null ? q.correct : (q.answerIndex != null ? q.answerIndex : q.correctIndex);
    if (Array.isArray(v)) return v; // multi-answer marker: caller checks length
    var n = Number(v);
    return Number.isInteger(n) ? n : null;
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
        var seen = {};
        optsArr.forEach(function (o) { var k = o.toLowerCase(); if (seen[k]) err('duplicate_option', 'Options must be distinct: "' + o + '" repeats.'); seen[k] = true; });
        var ai = answerIndex(q);
        if (Array.isArray(ai)) {
          if (ai.length !== 1) err('not_single_answer', 'Single-answer question must mark exactly one correct option.');
          else ai = Number(ai[0]);
        }
        if (ai == null || !Number.isInteger(ai)) err('missing_answer_index', 'Correct answer index is missing.');
        else if (optsArr.length && (ai < 0 || ai >= optsArr.length)) err('answer_index_out_of_range', 'Correct answer index ' + ai + ' is outside the options range.');
      }
    } else if (type === 'tf') {
      var v = q.correct != null ? q.correct : q.answer;
      if (!(v === true || v === false || v === 'true' || v === 'false')) err('missing_tf_answer', 'True/false question needs a boolean correct answer.');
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
    Object.keys(q).forEach(function (k) { out[k] = q[k]; });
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
      if (Array.isArray(ai) && ai.length === 1) ai = Number(ai[0]);
      var kept = [];
      q.options.forEach(function (o, i) {
        var s = String(o == null ? '' : o).trim();
        if (s) kept.push({ s: s, i: i }); else repairs.push('dropped empty option ' + (i + 1));
      });
      var newAi = kept.findIndex(function (k) { return k.i === ai; });
      out.options = kept.map(function (k) { return k.s; });
      if (newAi >= 0) { if (newAi !== ai) repairs.push('remapped answer index after dropping empty options'); out.correct = newAi; }
      else if (Number.isInteger(ai)) { out.correct = ai; /* stays invalid: validation will reject */ }
    }
    if (out.type === 'tf') {
      var v = q.correct != null ? q.correct : q.answer;
      if (v === 'true' || v === 'false') { out.correct = v === 'true'; repairs.push('converted true/false string to boolean'); }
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
    return String(s == null ? '' : s).normalize('NFKC').toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[.,;:!?؟،؛"'()\[\]{}]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function blanksOf(text) {
    var out = [], re = /\[\[([\s\S]*?)\]\]/g, m;
    while ((m = re.exec(String(text || '')))) out.push(m[1].split('|').map(function (x) { return x.trim(); }));
    return out;
  }

  function gradeOne(q, answer) {
    var type = qType(q);
    if (type === 'mcq') {
      var ai = answerIndex(q); if (Array.isArray(ai)) ai = ai.length === 1 ? Number(ai[0]) : null;
      var ok = answer != null && answer !== '' && Number(answer) === ai;
      return { correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    if (type === 'tf') {
      var want = (q.correct === true || q.correct === 'true');
      var got = (answer === true || answer === 'true');
      var answered = answer !== undefined && answer !== null && answer !== '';
      var ok2 = answered && got === want;
      return { correct: ok2, points: ok2 ? 1 : 0, max: 1 };
    }
    if (type === 'short') {
      var accepted = (Array.isArray(q.answers) ? q.answers : [q.answer]).filter(Boolean).map(normText);
      var a = normText(answer);
      var ok3 = !!a && accepted.indexOf(a) >= 0;
      return { correct: ok3, points: ok3 ? 1 : 0, max: 1 };
    }
    if (type === 'blank') {
      var bl = blanksOf(qText(q));
      var given = Array.isArray(answer) ? answer : [answer];
      var pts = 0;
      bl.forEach(function (alts, i) { if (alts.map(normText).indexOf(normText(given[i])) >= 0) pts++; });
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
      else if (answers && typeof answers === 'object') ans = q.id != null && q.id in answers ? answers[q.id] : answers[i];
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
    var snap = {};
    (attempt.snapshot || attempt.questions || []).forEach(function (q) { if (q && q.id != null) snap[q.id] = q; });
    var det = attempt.detail || attempt.items || null;
    if (Array.isArray(det)) {
      return det.map(function (d) {
        var q = snap[d.qid] || {};
        var pts = typeof d.points === 'number' ? d.points : (d.correct ? 1 : 0);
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

    var byQ = {};
    perAttempt.forEach(function (a, ai) {
      a.items.forEach(function (it) {
        var k = String(it.qid);
        if (!byQ[k]) byQ[k] = { qid: it.qid, topic: it.topic, text: it.text || '', rows: [] };
        if (!byQ[k].text && it.text) byQ[k].text = it.text;
        byQ[k].rows.push({ points: it.points, correct: it.correct, attemptTotal: a.total, restTotal: a.total - it.points, ai: ai });
      });
    });

    // Upper/lower 27% groups by attempt total (only meaningful with enough attempts).
    var order = perAttempt.map(function (a, i) { return i; }).sort(function (x, y) { return perAttempt[y].total - perAttempt[x].total; });
    var groupSize = Math.floor(order.length * 0.27);
    var upper = {}, lower = {};
    order.slice(0, groupSize).forEach(function (i) { upper[i] = true; });
    order.slice(order.length - groupSize).forEach(function (i) { lower[i] = true; });

    var items = Object.keys(byQ).map(function (k) {
      var q = byQ[k], rows = q.rows, n = rows.length;
      var mean = rows.reduce(function (s, r) { return s + r.points; }, 0) / n;
      var out = {
        qid: q.qid, topic: q.topic, text: q.text, n: n,
        correctCount: rows.filter(function (r) { return r.correct; }).length,
        pValue: Math.round(mean * 1000) / 1000,
        difficultyLabel: mean >= 0.8 ? 'easy' : mean >= 0.5 ? 'medium' : mean >= 0.3 ? 'hard' : 'very_hard',
        discrimination: null, pointBiserial: null, reason: null
      };
      if (n < 10 || groupSize < 3) { out.reason = 'insufficient_data'; return out; }
      var up = rows.filter(function (r) { return upper[r.ai]; }), lo = rows.filter(function (r) { return lower[r.ai]; });
      if (up.length < 3 || lo.length < 3) { out.reason = 'insufficient_data'; return out; }
      var pu = up.reduce(function (s, r) { return s + r.points; }, 0) / up.length;
      var pl = lo.reduce(function (s, r) { return s + r.points; }, 0) / lo.length;
      out.discrimination = Math.round((pu - pl) * 1000) / 1000;
      // Point-biserial-lite: Pearson r between item points and total test score
      // (classic point-biserial definition; the upper/lower D index above is the
      // rest-score-style check that does not include the item itself).
      var mx = mean, my = rows.reduce(function (s, r) { return s + r.attemptTotal; }, 0) / n;
      var sxy = 0, sxx = 0, syy = 0;
      rows.forEach(function (r) { sxy += (r.points - mx) * (r.attemptTotal - my); sxx += (r.points - mx) * (r.points - mx); syy += (r.attemptTotal - my) * (r.attemptTotal - my); });
      if (sxx <= 0 || syy <= 0) { out.reason = 'no_variance'; return out; }
      out.pointBiserial = Math.round((sxy / Math.sqrt(sxx * syy)) * 1000) / 1000;
      return out;
    }).sort(function (a, b) { return a.pValue - b.pValue || b.n - a.n; });

    var byTopic = {};
    items.forEach(function (it) {
      var t = it.topic || 'general';
      if (!byTopic[t]) byTopic[t] = { topic: t, n: 0, points: 0, items: 0 };
      byTopic[t].n += it.n; byTopic[t].points += it.pValue * it.n; byTopic[t].items++;
    });
    var weakTopics = Object.keys(byTopic).map(function (t) {
      var x = byTopic[t];
      return { topic: t, n: x.n, items: x.items, accuracy: x.n ? Math.round(1000 * x.points / x.n) / 1000 : 0 };
    }).sort(function (a, b) { return a.accuracy - b.accuracy; });

    return { items: items, hardest: items.slice(0, 10), weakTopics: weakTopics, nAttempts: perAttempt.length };
  }

  /* ---------------- FSRS-lite spaced repetition ---------------- */

  var GRADE = { again: 1, hard: 2, good: 3, easy: 4 };
  function normGrade(g) {
    if (typeof g === 'string') return GRADE[g.toLowerCase()] || null;
    var n = Number(g);
    return n >= 1 && n <= 4 ? Math.round(n) : null;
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
      c.fsrs.reps = existing.reps != null ? existing.reps : (c.reps || 0);
      c.fsrs.lapses = existing.lapses != null ? existing.lapses : (c.lapses || 0);
      c.fsrs.lastReview = existing.lastReview || null;
      return c;
    }
    var interval = Number(c.interval) || 0;
    var stability = c.state === 'review' || interval > 0 ? Math.max(0.5, interval) : 0;
    var difficulty = difficultyFromEase(c.ease);
    c.fsrs = {
      stability: stability, difficulty: difficulty,
      state: c.state || 'new', reps: c.reps || 0, lapses: c.lapses || 0,
      lastReview: c.lastReview || null, migratedAt: now, migratedFrom: 'sm2'
    };
    return c;
  }

  function retrievability(elapsedDays, stability) {
    if (!stability || stability <= 0) return 0;
    return Math.pow(1 + Math.max(0, elapsedDays) / (9 * stability), -1);
  }
  // Interval (days) targeting 90% retention: I = 9*S*(1/0.9 - 1) = S.
  function intervalFor(stability) { return clamp(stability, 0.04, 36500); }

  /* fsrsSchedule(card, grade, now) -> new card (input not mutated).
   * grade: 1 Again | 2 Hard | 3 Good | 4 Easy (or the string names).
   * Absolute-millisecond arithmetic only: results are timezone-stable.
   * Monotonic: for the same card, due(Again) < due(Hard) < due(Good) < due(Easy). */
  function fsrsSchedule(card, grade, now) {
    var g = normGrade(grade);
    if (!g) throw new Error('fsrsSchedule: grade must be 1..4 (Again/Hard/Good/Easy)');
    now = now || Date.now();
    var c = migrateCardToFsrs(card || {}, now);
    var f = c.fsrs;
    var prevState = f.state || c.state || 'new';
    var S = Number(f.stability) || 0;
    var D = clamp(Number(f.difficulty) || 5, 1, 10);
    var last = f.lastReview || c.lastReview || null;
    var elapsed = last ? Math.max(0, (now - last) / DAY) : 0;
    var R = S > 0 ? retrievability(elapsed, S) : 0;

    // Difficulty: grade-driven step + gentle mean reversion toward 5.
    var dStep = { 1: 0.9, 2: 0.35, 3: -0.05, 4: -0.55 }[g];
    var D2 = clamp(Math.round((D + dStep + (5 - D) * 0.04) * 100) / 100, 1, 10);

    var S2, state2, dueMs, lapses = f.lapses || 0;
    var isNew = prevState === 'new' || S <= 0;
    if (isNew || prevState === 'learning' || prevState === 'relearning') {
      // Initial stability by grade; Again stays in learning (10 minutes).
      var S0 = { 1: 0.4, 2: 1.1, 3: 2.4, 4: 5.0 }[g];
      S2 = Math.max(S, S0) * (prevState === 'relearning' && g > 1 ? 0.7 : 1);
      if (g === 1) { state2 = prevState === 'relearning' ? 'relearning' : 'learning'; dueMs = 10 * MIN; S2 = Math.min(S2, 0.5); }
      else { state2 = 'review'; dueMs = intervalFor(S2) * DAY; }
      if (prevState === 'relearning' && g === 1) lapses++;
    } else if (g === 1) {
      // Lapse: stability collapses, short relearning step.
      S2 = clamp(S * 0.3 * (1.1 - D2 / 20), 0.2, Math.max(0.3, S));
      state2 = 'relearning'; lapses++; dueMs = 10 * MIN;
    } else {
      // Successful review: growth rises with grade, falls with difficulty,
      // and is larger when recall was effortful (low retrievability).
      var base = { 2: 1.35, 3: 2.1, 4: 3.0 }[g];
      var diffFactor = clamp((11 - D2) / 6, 0.55, 1.65);
      var rFactor = clamp(1.25 - R * 0.45, 0.8, 1.25);
      S2 = S * base * diffFactor * rFactor;
      // Guarantee strict monotonicity across grades for this card.
      var floor = { 2: S * 1.15 + 0.1, 3: S * 1.6 + 0.2, 4: S * 2.2 + 0.3 }[g];
      S2 = Math.max(S2, floor);
      state2 = 'review';
      dueMs = intervalFor(S2) * DAY;
    }
    S2 = Math.round(clamp(S2, 0.1, 36500) * 1000) / 1000;
    var intervalDays = dueMs / DAY;

    c.fsrs = { stability: S2, difficulty: D2, state: state2, reps: (f.reps || 0) + 1, lapses: lapses, lastReview: now, elapsedDays: Math.round(elapsed * 1000) / 1000, retrievability: Math.round(R * 1000) / 1000 };
    // Mirror onto the legacy fields the existing queue/UI already reads.
    c.state = state2;
    c.due = now + Math.round(dueMs);
    c.interval = state2 === 'review' ? Math.max(1, Math.round(intervalDays)) : state2 === 'relearning' ? Math.max(1, Math.round(S2)) : (c.interval || 0);
    c.ease = easeFromDifficulty(D2);
    c.reps = c.fsrs.reps;
    c.lapses = lapses;
    c.lastReview = now;
    c.step = state2 === 'review' ? 0 : (c.step || 0);
    return c;
  }

  function fsrsIntervalLabel(card, grade, now, lang) {
    var n = fsrsSchedule(card, grade, now || Date.now());
    var diff = n.due - (now || Date.now());
    var u = lang === 'ar' ? { m: 'د', h: 'س', d: 'ي', mo: 'ش', y: 'سنة' } : { m: 'm', h: 'h', d: 'd', mo: 'mo', y: 'y' };
    var mins = Math.max(1, Math.round(diff / MIN));
    if (mins < 60) return mins + u.m;
    var hrs = diff / (60 * MIN);
    if (hrs < 24) return Math.round(hrs) + u.h;
    var days = Math.round(diff / DAY);
    return days < 30 ? days + u.d : days < 365 ? (days / 30).toFixed(1).replace('.0', '') + u.mo : (days / 365).toFixed(1).replace('.0', '') + u.y;
  }

  /* ---------------- planner ---------------- */

  function toMin(t) {
    if (t == null) return null;
    if (typeof t === 'number') return t;
    var m = String(t).match(/^(\d{1,2}):(\d{2})/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }
  function eventRange(e) {
    var start = toMin(e.start != null ? e.start : e.startMin);
    if (start == null) return null;
    var end = toMin(e.end != null ? e.end : e.endMin);
    if (end == null && e.duration) end = start + Number(e.duration);
    if (end == null || end <= start) return null;
    return { start: start, end: end };
  }
  function minToTime(m) { return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }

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
      var date = e.occDate || e.date;
      var r = eventRange(e);
      if (!date || !r) return;
      (byDate[date] = byDate[date] || []).push({ e: e, start: r.start, end: r.end });
    });
    var out = [];
    Object.keys(byDate).sort().forEach(function (date) {
      var list = byDate[date].sort(function (a, b) { return a.start - b.start || a.end - b.end; });
      for (var i = 0; i < list.length; i++) {
        for (var j = i + 1; j < list.length; j++) {
          var a = list[i], b = list[j];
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
    var cur = PRIO[String(p || 'med').toLowerCase()];
    if (cur == null) cur = 1;
    if (overdueDays >= 2 && cur > 0) cur -= 1;
    return ['high', 'med', 'low'][cur];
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
      if (t.repeat && t.repeat !== 'none') return; // recurring tasks recur on their own
      var date = t.date;
      if (!date || date >= today) return;
      var overdue = daysBetween(date, today);
      var copy = {};
      Object.keys(t).forEach(function (k) { copy[k] = t[k]; });
      copy.date = today;
      copy.carriedFrom = t.carriedFrom || date;
      copy.carryCount = (t.carryCount || 0) + 1;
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

  /* ---------------- built-in sample questions (APEX RUN fallback) ---------------- */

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

  var api = {
    VERSION: '1.0.0',
    escapeHtml: escapeHtml, escapeAttr: escapeAttr, safeJsonParse: safeJsonParse,
    redactSecrets: redactSecrets, redactDeep: redactDeep,
    validateExamQuestion: validateExamQuestion, repairExamQuestion: repairExamQuestion,
    validateExamQuestions: validateExamQuestions,
    scoreExam: scoreExam, gradeOne: gradeOne, itemAnalysis: itemAnalysis, normText: normText,
    fsrsSchedule: fsrsSchedule, fsrsIntervalLabel: fsrsIntervalLabel, migrateCardToFsrs: migrateCardToFsrs,
    retrievability: retrievability,
    plannerConflicts: plannerConflicts, carryOverTasks: carryOverTasks,
    migrateKv: migrateKv, migrateApexStores: migrateApexStores, APEX_MIGRATIONS: APEX_MIGRATIONS, APEX_DATA_VERSION: APEX_DATA_VERSION,
    SAMPLE_QUESTIONS: SAMPLE_QUESTIONS, DIFFS: DIFFS, QTYPES: QTYPES
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.ApexQuality = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
