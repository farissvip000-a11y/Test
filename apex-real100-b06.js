/*
 * APEX 100 — Batch 06 (updates 76-90)
 * Study / flashcards / exam / interface / focus.
 *
 * Pure logic only: no DOM access, no floating button, no study-motivator,
 * no network, no storage side effects. Every function is deterministic
 * given its inputs (time is always passed in as `now`, ms epoch), so the
 * same code runs in the browser (window.APEX100B06) and in Node tests.
 */
(function (root) {
  'use strict';

  var DAY_MS = 86400000;
  var MIN_MS = 60000;

  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function nowOf(now) { return isNum(now) ? now : Date.now(); }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  /* ------------------------------------------------------------------ *
   * 76 — Spaced-repetition scheduling (SM-2 variant)
   * grade: 0..5 (0-2 = forgot, 3 = hard recall, 4 = good, 5 = easy).
   * A lapse relearns in 10 minutes the same day; successful recalls grow
   * the interval 1d -> 6d -> interval*ease. Ease is clamped [1.3, 2.8].
   * ------------------------------------------------------------------ */
  function scheduleCard(card, grade, now) {
    if (!card || typeof card !== 'object') throw new TypeError('scheduleCard: card object required');
    if (!Number.isInteger(grade) || grade < 0 || grade > 5) {
      throw new RangeError('scheduleCard: grade must be an integer 0..5');
    }
    var t = nowOf(now);
    var ease = isNum(card.ease) ? card.ease : 2.5;
    var reps = Number.isInteger(card.reps) ? card.reps : 0;
    var lapses = Number.isInteger(card.lapses) ? card.lapses : 0;
    var prevInterval = isNum(card.intervalDays) ? card.intervalDays : 0;

    // SM-2 ease adjustment, applied on every review.
    ease = clamp(ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)), 1.3, 2.8);
    ease = Math.round(ease * 100) / 100;

    var out = clone(card);
    out.ease = ease;
    out.lastReviewedAt = t;
    out.lastGrade = grade;

    if (grade < 3) {
      out.reps = 0;
      out.lapses = lapses + 1;
      out.intervalDays = 0;
      out.state = 'relearning';
      out.dueAt = t + 10 * MIN_MS; // relearn step, same session/day
    } else {
      out.reps = reps + 1;
      out.lapses = lapses;
      if (out.reps === 1) out.intervalDays = 1;
      else if (out.reps === 2) out.intervalDays = 6;
      else out.intervalDays = Math.max(1, Math.round(prevInterval * ease));
      out.state = out.intervalDays >= 21 ? 'mature' : 'review';
      out.dueAt = t + out.intervalDays * DAY_MS;
    }
    return out;
  }

  /* ------------------------------------------------------------------ *
   * 77 — Today's due queue
   * Overdue review cards first (most overdue, then lowest ease), then a
   * capped number of brand-new cards. Suspended cards never appear.
   * ------------------------------------------------------------------ */
  function buildDueQueue(cards, now, options) {
    if (!Array.isArray(cards)) throw new TypeError('buildDueQueue: cards array required');
    var t = nowOf(now);
    var opts = options || {};
    var limit = isNum(opts.limit) ? Math.max(0, Math.floor(opts.limit)) : Infinity;
    var newLimit = isNum(opts.newLimit) ? Math.max(0, Math.floor(opts.newLimit)) : 20;

    var due = [];
    var fresh = [];
    cards.forEach(function (c) {
      if (!c || c.suspended) return;
      var isNew = !isNum(c.dueAt) && (!c.reps || c.reps === 0);
      if (isNew) fresh.push(c);
      else if (isNum(c.dueAt) && c.dueAt <= t) due.push(c);
    });

    due.sort(function (a, b) {
      if (a.dueAt !== b.dueAt) return a.dueAt - b.dueAt; // most overdue first
      return (isNum(a.ease) ? a.ease : 2.5) - (isNum(b.ease) ? b.ease : 2.5);
    });

    var newTaken = fresh.slice(0, newLimit);
    var items = due.concat(newTaken).slice(0, limit);
    return {
      items: items,
      dueCount: due.length,
      newCount: newTaken.length,
      newAvailable: fresh.length,
      totalAvailable: due.length + fresh.length,
      truncated: items.length < due.length + newTaken.length
    };
  }

  /* ------------------------------------------------------------------ *
   * 78 — Cloze deletion generation
   * Hides every whole-word occurrence of the term(s) (case-insensitive,
   * Unicode-aware boundaries so Arabic and English both work) and keeps
   * the original matched text as the answer key.
   * ------------------------------------------------------------------ */
  function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function makeCloze(text, termOrTerms) {
    if (typeof text !== 'string' || !text.trim()) throw new TypeError('makeCloze: text required');
    var terms = (Array.isArray(termOrTerms) ? termOrTerms : [termOrTerms])
      .filter(function (x) { return typeof x === 'string' && x.trim(); })
      .map(function (x) { return x.trim(); });
    if (!terms.length) throw new TypeError('makeCloze: at least one term required');
    // Longest first so "brachial plexus" wins over "brachial".
    terms.sort(function (a, b) { return b.length - a.length; });

    var answers = [];
    var front = text;
    terms.forEach(function (term) {
      var re = new RegExp('(?<![\\p{L}\\p{N}])' + escapeRegExp(term) + '(?![\\p{L}\\p{N}])', 'giu');
      front = front.replace(re, function (match) {
        answers.push(match);
        return '____';
      });
    });
    return { front: front, answers: answers, count: answers.length, found: answers.length > 0, back: text };
  }

  /* ------------------------------------------------------------------ *
   * 79 — Tolerant answer checking (Arabic + English)
   * Normalizes diacritics/tatweel, hamza/ya/ta-marbuta variants, case and
   * punctuation; a small edit distance on longer answers counts as
   * "close" (typo) rather than correct, so grading stays honest.
   * ------------------------------------------------------------------ */
  function normalizeAnswer(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[ً-ٰٟ]/g, '')   // Arabic diacritics
      .replace(/ـ/g, '')                       // tatweel
      .replace(/[إأآا]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function levenshtein(a, b) {
    var m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[n];
  }

  function checkAnswer(input, expected) {
    var ni = normalizeAnswer(input);
    var ne = normalizeAnswer(expected);
    if (!ne) throw new TypeError('checkAnswer: expected answer required');
    if (ni === ne) {
      return { correct: true, close: false, distance: 0, score: 1, normalizedInput: ni, normalizedExpected: ne };
    }
    var distance = levenshtein(ni, ne);
    var tolerance = ne.length >= 5 ? Math.max(1, Math.floor(ne.length / 6)) : 0;
    var close = distance > 0 && distance <= tolerance;
    var score = Math.max(0, 1 - distance / Math.max(ni.length, ne.length, 1));
    return {
      correct: false, close: close, distance: distance,
      score: Math.round(score * 100) / 100,
      normalizedInput: ni, normalizedExpected: ne
    };
  }

  /* ------------------------------------------------------------------ *
   * 80 — Exam session: create / answer / flag / save / resume / finish
   * Sessions are plain JSON (persist them anywhere); every mutator
   * returns a new object, so a half-written save can never corrupt the
   * live session. Resume lands on the first unanswered question.
   * ------------------------------------------------------------------ */
  function createExamSession(config) {
    var cfg = config || {};
    if (!Array.isArray(cfg.questionIds) || !cfg.questionIds.length) {
      throw new TypeError('createExamSession: questionIds required');
    }
    if (new Set(cfg.questionIds).size !== cfg.questionIds.length) {
      throw new TypeError('createExamSession: duplicate questionIds');
    }
    return {
      version: 1,
      id: cfg.id || 'exam',
      questionIds: cfg.questionIds.slice(),
      durationSec: isNum(cfg.durationSec) ? cfg.durationSec : 0, // 0 = untimed
      answers: {},
      flagged: [],
      currentIndex: 0,
      startedAt: nowOf(cfg.now),
      pausedAt: null,
      pausedMs: 0,
      status: 'active',
      finishedAt: null
    };
  }

  function assertExam(session) {
    if (!session || session.version !== 1 || !Array.isArray(session.questionIds)) {
      throw new TypeError('invalid exam session');
    }
  }

  function answerExamQuestion(session, questionId, choice, now) {
    assertExam(session);
    if (session.status !== 'active') throw new Error('exam is not active');
    if (session.questionIds.indexOf(questionId) === -1) throw new RangeError('unknown questionId: ' + questionId);
    var out = clone(session);
    if (choice === null || choice === undefined) delete out.answers[questionId];
    else out.answers[questionId] = choice;
    out.currentIndex = session.questionIds.indexOf(questionId);
    out.updatedAt = nowOf(now);
    return out;
  }

  function toggleExamFlag(session, questionId) {
    assertExam(session);
    if (session.questionIds.indexOf(questionId) === -1) throw new RangeError('unknown questionId: ' + questionId);
    var out = clone(session);
    var i = out.flagged.indexOf(questionId);
    if (i === -1) out.flagged.push(questionId); else out.flagged.splice(i, 1);
    return out;
  }

  function goToExamQuestion(session, index) {
    assertExam(session);
    var out = clone(session);
    out.currentIndex = clamp(Math.floor(index) || 0, 0, session.questionIds.length - 1);
    return out;
  }

  function serializeExam(session) {
    assertExam(session);
    return JSON.stringify(session);
  }

  function deserializeExam(json) {
    var parsed = typeof json === 'string' ? JSON.parse(json) : json;
    assertExam(parsed);
    // Drop answers/flags pointing at questions that no longer exist.
    var valid = new Set(parsed.questionIds);
    Object.keys(parsed.answers || {}).forEach(function (k) { if (!valid.has(k)) delete parsed.answers[k]; });
    parsed.flagged = (parsed.flagged || []).filter(function (k) { return valid.has(k); });
    parsed.currentIndex = clamp(parsed.currentIndex || 0, 0, parsed.questionIds.length - 1);
    return parsed;
  }

  function resumeExam(session, now) {
    assertExam(session);
    var t = nowOf(now);
    var firstUnanswered = session.questionIds.findIndex(function (q) {
      return !(q in session.answers);
    });
    var timer = examTimer(session, t);
    return {
      session: session,
      resumeIndex: firstUnanswered === -1 ? session.currentIndex : firstUnanswered,
      answeredCount: Object.keys(session.answers).length,
      totalCount: session.questionIds.length,
      unansweredCount: session.questionIds.length - Object.keys(session.answers).length,
      flaggedCount: session.flagged.length,
      remainingSec: timer.remainingSec,
      expired: timer.expired,
      progress: Math.round((Object.keys(session.answers).length / session.questionIds.length) * 1000) / 1000
    };
  }

  function finishExam(session, answerKey, now) {
    assertExam(session);
    if (!answerKey || typeof answerKey !== 'object') throw new TypeError('finishExam: answerKey required');
    var out = clone(session);
    out.status = 'finished';
    out.finishedAt = nowOf(now);
    var perQuestion = session.questionIds.map(function (q) {
      var given = q in session.answers ? session.answers[q] : null;
      return { questionId: q, given: given, correctAnswer: answerKey[q], correct: given !== null && given === answerKey[q] };
    });
    var correct = perQuestion.filter(function (p) { return p.correct; }).length;
    return {
      session: out,
      perQuestion: perQuestion,
      correct: correct,
      total: session.questionIds.length,
      unanswered: perQuestion.filter(function (p) { return p.given === null; }).length,
      percent: Math.round((correct / session.questionIds.length) * 1000) / 10
    };
  }

  /* ------------------------------------------------------------------ *
   * 81 — Exam timer with pause/resume and warning phases
   * Elapsed time excludes paused spans, so backgrounding the app or an
   * interruption never silently eats the student's time.
   * ------------------------------------------------------------------ */
  function examTimer(session, now) {
    assertExam(session);
    var t = nowOf(now);
    var end = session.pausedAt != null ? session.pausedAt : t;
    var elapsedSec = Math.max(0, Math.floor((end - session.startedAt - (session.pausedMs || 0)) / 1000));
    if (!session.durationSec) {
      return { timed: false, elapsedSec: elapsedSec, remainingSec: null, expired: false, phase: 'untimed', fractionUsed: null, paused: session.pausedAt != null };
    }
    var remainingSec = Math.max(0, session.durationSec - elapsedSec);
    var expired = remainingSec <= 0;
    var phase = expired ? 'expired'
      : remainingSec <= 60 ? 'critical'
      : remainingSec <= Math.max(300, session.durationSec * 0.1) ? 'warning'
      : 'ok';
    return {
      timed: true,
      elapsedSec: elapsedSec,
      remainingSec: remainingSec,
      expired: expired,
      phase: phase,
      fractionUsed: Math.round(clamp(elapsedSec / session.durationSec, 0, 1) * 1000) / 1000,
      paused: session.pausedAt != null
    };
  }

  function pauseExam(session, now) {
    assertExam(session);
    if (session.pausedAt != null || session.status !== 'active') return clone(session);
    var out = clone(session);
    out.pausedAt = nowOf(now);
    return out;
  }

  function resumeExamTimer(session, now) {
    assertExam(session);
    if (session.pausedAt == null) return clone(session);
    var out = clone(session);
    out.pausedMs = (out.pausedMs || 0) + Math.max(0, nowOf(now) - out.pausedAt);
    out.pausedAt = null;
    return out;
  }

  /* ------------------------------------------------------------------ *
   * 82 — Mistake notebook
   * One entry per question; repeat errors bump the count instead of
   * duplicating rows. Two correct answers in a row resolve an entry;
   * a fresh error reopens it.
   * ------------------------------------------------------------------ */
  function recordMistake(log, entry) {
    if (!Array.isArray(log)) throw new TypeError('recordMistake: log array required');
    if (!entry || entry.questionId == null) throw new TypeError('recordMistake: questionId required');
    var out = clone(log);
    var t = nowOf(entry.now);
    var existing = out.find(function (e) { return e.questionId === entry.questionId; });
    if (existing) {
      existing.count += 1;
      existing.lastSeenAt = t;
      existing.chosen = entry.chosen;
      existing.correctAnswer = entry.correctAnswer;
      if (entry.topic) existing.topic = entry.topic;
      existing.correctStreak = 0;
      existing.status = 'open';
    } else {
      out.push({
        questionId: entry.questionId,
        topic: entry.topic || 'general',
        chosen: entry.chosen,
        correctAnswer: entry.correctAnswer,
        count: 1,
        correctStreak: 0,
        status: 'open',
        firstSeenAt: t,
        lastSeenAt: t
      });
    }
    return out;
  }

  function recordMistakeReview(log, questionId, wasCorrect, now) {
    if (!Array.isArray(log)) throw new TypeError('recordMistakeReview: log array required');
    var out = clone(log);
    var e = out.find(function (x) { return x.questionId === questionId; });
    if (!e) return out;
    e.lastSeenAt = nowOf(now);
    if (wasCorrect) {
      e.correctStreak = (e.correctStreak || 0) + 1;
      if (e.correctStreak >= 2) e.status = 'resolved';
    } else {
      e.count += 1;
      e.correctStreak = 0;
      e.status = 'open';
    }
    return out;
  }

  function mistakeSummary(log) {
    if (!Array.isArray(log)) throw new TypeError('mistakeSummary: log array required');
    var byTopic = {};
    var open = 0, resolved = 0, totalErrors = 0;
    log.forEach(function (e) {
      totalErrors += e.count || 0;
      if (e.status === 'resolved') resolved++; else open++;
      var topic = e.topic || 'general';
      if (!byTopic[topic]) byTopic[topic] = { topic: topic, open: 0, resolved: 0, errors: 0 };
      byTopic[topic].errors += e.count || 0;
      if (e.status === 'resolved') byTopic[topic].resolved++; else byTopic[topic].open++;
    });
    return {
      open: open,
      resolved: resolved,
      totalErrors: totalErrors,
      topics: Object.values(byTopic).sort(function (a, b) { return b.open - a.open || b.errors - a.errors; })
    };
  }

  /* ------------------------------------------------------------------ *
   * 83 — Weak-topic analysis
   * Ranks topics by a Wilson lower-bound accuracy, so 1/2 correct does
   * not outrank a well-measured 60%. Topics with <3 attempts are marked
   * insufficient instead of being judged.
   * ------------------------------------------------------------------ */
  function wilsonLower(correct, total, z) {
    if (!total) return 0;
    var p = correct / total;
    var denom = 1 + (z * z) / total;
    var centre = p + (z * z) / (2 * total);
    var margin = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total);
    return Math.max(0, (centre - margin) / denom);
  }

  function analyzeWeakness(attempts) {
    if (!Array.isArray(attempts)) throw new TypeError('analyzeWeakness: attempts array required');
    var byTopic = {};
    attempts.forEach(function (a) {
      if (!a) return;
      var topic = a.topic || 'general';
      if (!byTopic[topic]) byTopic[topic] = { topic: topic, total: 0, correct: 0 };
      byTopic[topic].total++;
      if (a.correct) byTopic[topic].correct++;
    });
    var topics = Object.values(byTopic).map(function (t) {
      var accuracy = t.total ? t.correct / t.total : 0;
      var lower = wilsonLower(t.correct, t.total, 1.96);
      return {
        topic: t.topic,
        total: t.total,
        correct: t.correct,
        accuracy: Math.round(accuracy * 1000) / 1000,
        wilsonLower: Math.round(lower * 1000) / 1000,
        insufficientData: t.total < 3,
        // Practice volume scales with weakness, capped so one topic
        // cannot swallow a whole session.
        recommendedQuestions: t.total < 3 ? 10 : clamp(Math.round((1 - lower) * 40), 5, 40)
      };
    });
    topics.sort(function (a, b) {
      if (a.insufficientData !== b.insufficientData) return a.insufficientData ? 1 : -1;
      return a.wilsonLower - b.wilsonLower || b.total - a.total;
    });
    return {
      topics: topics,
      weakest: topics.find(function (t) { return !t.insufficientData; }) || null,
      totalAttempts: attempts.length
    };
  }

  /* ------------------------------------------------------------------ *
   * 84 — Focus timer (Pomodoro)
   * Phase machine work -> break -> work ... -> long break. `focusTick`
   * catches up across as many elapsed phases as needed (app closed and
   * reopened) instead of getting stuck one phase behind.
   * ------------------------------------------------------------------ */
  function createFocusSession(config) {
    var cfg = config || {};
    var workMin = isNum(cfg.workMin) ? cfg.workMin : 25;
    var t = nowOf(cfg.now);
    return {
      version: 1,
      workMin: workMin,
      breakMin: isNum(cfg.breakMin) ? cfg.breakMin : 5,
      longBreakMin: isNum(cfg.longBreakMin) ? cfg.longBreakMin : 15,
      cyclesBeforeLong: isNum(cfg.cyclesBeforeLong) ? Math.max(1, Math.floor(cfg.cyclesBeforeLong)) : 4,
      phase: 'work',
      phaseStartedAt: t,
      phaseEndsAt: t + workMin * MIN_MS,
      pausedAt: null,
      completedPomodoros: 0,
      totalFocusMin: 0
    };
  }

  function phaseMinutes(s, phase) {
    return phase === 'work' ? s.workMin : phase === 'longBreak' ? s.longBreakMin : s.breakMin;
  }

  function focusTick(session, now) {
    if (!session || session.version !== 1) throw new TypeError('invalid focus session');
    var t = nowOf(now);
    var out = clone(session);
    var transitions = [];
    if (out.pausedAt == null) {
      var guard = 0;
      while (t >= out.phaseEndsAt && guard++ < 1000) {
        var finishedPhase = out.phase;
        if (finishedPhase === 'work') {
          out.completedPomodoros++;
          out.totalFocusMin += out.workMin;
        }
        var next = finishedPhase === 'work'
          ? (out.completedPomodoros % out.cyclesBeforeLong === 0 ? 'longBreak' : 'break')
          : 'work';
        transitions.push({ from: finishedPhase, to: next, at: out.phaseEndsAt });
        out.phase = next;
        out.phaseStartedAt = out.phaseEndsAt;
        out.phaseEndsAt = out.phaseStartedAt + phaseMinutes(out, next) * MIN_MS;
      }
    }
    var reference = out.pausedAt != null ? out.pausedAt : t;
    var remainingSec = Math.max(0, Math.ceil((out.phaseEndsAt - reference) / 1000));
    var phaseTotalSec = phaseMinutes(out, out.phase) * 60;
    return {
      session: out,
      phase: out.phase,
      remainingSec: remainingSec,
      progress: Math.round(clamp(1 - remainingSec / phaseTotalSec, 0, 1) * 1000) / 1000,
      completedPomodoros: out.completedPomodoros,
      totalFocusMin: out.totalFocusMin,
      paused: out.pausedAt != null,
      transitions: transitions
    };
  }

  function pauseFocus(session, now) {
    if (!session || session.version !== 1) throw new TypeError('invalid focus session');
    if (session.pausedAt != null) return clone(session);
    var out = clone(session);
    out.pausedAt = nowOf(now);
    return out;
  }

  function resumeFocus(session, now) {
    if (!session || session.version !== 1) throw new TypeError('invalid focus session');
    if (session.pausedAt == null) return clone(session);
    var out = clone(session);
    var shift = Math.max(0, nowOf(now) - out.pausedAt);
    out.phaseStartedAt += shift;
    out.phaseEndsAt += shift;
    out.pausedAt = null;
    return out;
  }

  /* ------------------------------------------------------------------ *
   * 85 — Study-plan time allocation
   * Splits a time budget across topics by weight x (1 - mastery) x
   * exam urgency, in whole blocks, largest-remainder rounding, so the
   * plan always sums to exactly the requested minutes.
   * ------------------------------------------------------------------ */
  function allocateStudyPlan(topics, totalMinutes, options) {
    if (!Array.isArray(topics) || !topics.length) throw new TypeError('allocateStudyPlan: topics required');
    if (!isNum(totalMinutes) || totalMinutes <= 0) throw new RangeError('allocateStudyPlan: totalMinutes > 0 required');
    var opts = options || {};
    var block = isNum(opts.blockMinutes) ? Math.max(1, Math.floor(opts.blockMinutes)) : 5;

    var scored = topics.map(function (t) {
      var weight = isNum(t.weight) ? Math.max(0, t.weight) : 1;
      var mastery = isNum(t.mastery) ? clamp(t.mastery, 0, 1) : 0;
      var urgency = 1;
      if (isNum(t.examInDays)) urgency = t.examInDays <= 1 ? 2 : t.examInDays <= 7 ? 1.5 : t.examInDays <= 30 ? 1.15 : 1;
      return { name: t.name, mastery: mastery, score: weight * (0.15 + 0.85 * (1 - mastery)) * urgency };
    });
    var totalScore = scored.reduce(function (s, x) { return s + x.score; }, 0) || 1;

    var units = Math.floor(totalMinutes / block);
    var remainderMinutes = totalMinutes - units * block;
    var raw = scored.map(function (x) { return (x.score / totalScore) * units; });
    var alloc = raw.map(function (r) { return Math.floor(r); });
    var left = units - alloc.reduce(function (s, x) { return s + x; }, 0);
    raw.map(function (r, i) { return { i: i, frac: r - Math.floor(r) }; })
      .sort(function (a, b) { return b.frac - a.frac; })
      .slice(0, left)
      .forEach(function (x) { alloc[x.i]++; });

    var plan = scored.map(function (x, i) {
      return { name: x.name, mastery: x.mastery, minutes: alloc[i] * block };
    }).filter(function (p) { return p.minutes > 0; });
    if (remainderMinutes > 0 && plan.length) {
      plan.sort(function (a, b) { return b.minutes - a.minutes; });
      plan[0].minutes += remainderMinutes;
    }
    plan.sort(function (a, b) { return b.minutes - a.minutes; });
    return {
      plan: plan,
      totalMinutes: plan.reduce(function (s, p) { return s + p.minutes; }, 0),
      requestedMinutes: totalMinutes
    };
  }

  /* ------------------------------------------------------------------ *
   * 86 — Leech detection + review-session statistics
   * A "leech" keeps failing (>=8 lapses, or floor ease after real use);
   * the honest fix is rewrite/suspend, not more repetitions.
   * ------------------------------------------------------------------ */
  function detectLeeches(cards, options) {
    if (!Array.isArray(cards)) throw new TypeError('detectLeeches: cards array required');
    var threshold = options && isNum(options.lapseThreshold) ? options.lapseThreshold : 8;
    return cards.filter(function (c) {
      if (!c || c.suspended) return false;
      return (c.lapses || 0) >= threshold ||
        ((c.lapses || 0) >= 4 && isNum(c.ease) && c.ease <= 1.3 && (c.reps || 0) >= 3);
    }).map(function (c) {
      return {
        id: c.id,
        lapses: c.lapses || 0,
        ease: isNum(c.ease) ? c.ease : 2.5,
        action: (c.lapses || 0) >= threshold ? 'suspend-and-rewrite' : 'rewrite'
      };
    }).sort(function (a, b) { return b.lapses - a.lapses; });
  }

  function sessionStats(reviews) {
    if (!Array.isArray(reviews)) throw new TypeError('sessionStats: reviews array required');
    var counts = { again: 0, hard: 0, good: 0, easy: 0 };
    var totalMs = 0, timed = 0;
    reviews.forEach(function (r) {
      if (!r || !Number.isInteger(r.grade)) return;
      if (r.grade < 3) counts.again++;
      else if (r.grade === 3) counts.hard++;
      else if (r.grade === 4) counts.good++;
      else counts.easy++;
      if (isNum(r.durationMs)) { totalMs += r.durationMs; timed++; }
    });
    var total = counts.again + counts.hard + counts.good + counts.easy;
    var passed = total - counts.again;
    return {
      total: total,
      counts: counts,
      retention: total ? Math.round((passed / total) * 1000) / 1000 : 0,
      avgDurationMs: timed ? Math.round(totalMs / timed) : null,
      totalDurationMs: totalMs
    };
  }

  /* ------------------------------------------------------------------ *
   * 87 — Seeded shuffle + topic interleaving
   * A fixed seed reproduces the same order (fair re-tests, debuggable
   * sessions); interleaving round-robins topics so similar items are
   * not drilled back-to-back.
   * ------------------------------------------------------------------ */
  function seededShuffle(items, seed) {
    if (!Array.isArray(items)) throw new TypeError('seededShuffle: array required');
    var out = items.slice();
    var state = (isNum(seed) ? Math.floor(seed) : 1) >>> 0 || 1;
    function rand() { // mulberry32
      state = (state + 0x6D2B79F5) >>> 0;
      var z = state;
      z = Math.imul(z ^ (z >>> 15), z | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    }
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function interleaveByTopic(items, key) {
    if (!Array.isArray(items)) throw new TypeError('interleaveByTopic: array required');
    var field = key || 'topic';
    var groups = new Map();
    items.forEach(function (item) {
      var k = item && item[field] != null ? item[field] : 'general';
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(item);
    });
    var queues = Array.from(groups.values());
    var out = [];
    var remaining = items.length;
    while (remaining > 0) {
      // Largest queue first each round keeps same-topic runs minimal.
      queues.sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < queues.length && remaining > 0; i++) {
        if (queues[i].length) { out.push(queues[i].shift()); remaining--; }
      }
    }
    return out;
  }

  /* ------------------------------------------------------------------ *
   * 88 — Responsive layout decision (interface)
   * Pure decision table for phone/tablet/desktop. Navigation is always
   * in-flow (bottom bar on phone, side rail above) — never a floating
   * button — and touch targets never drop below 44px.
   * ------------------------------------------------------------------ */
  function layoutForViewport(viewport) {
    var v = viewport || {};
    if (!isNum(v.width) || v.width <= 0) throw new TypeError('layoutForViewport: width required');
    var width = v.width;
    var height = isNum(v.height) ? v.height : width;
    var mode = width < 600 ? 'phone' : width < 1024 ? 'tablet' : 'desktop';
    return {
      mode: mode,
      orientation: width >= height ? 'landscape' : 'portrait',
      columns: mode === 'phone' ? 1 : mode === 'tablet' ? 2 : 3,
      navigation: mode === 'phone' ? 'bottom-bar' : 'side-rail',
      floatingButton: false,
      sidebar: mode !== 'phone',
      contentMaxWidth: mode === 'phone' ? width : mode === 'tablet' ? 900 : 1200,
      touchTargetMin: 44,
      gutter: mode === 'phone' ? 12 : 20
    };
  }

  /* ------------------------------------------------------------------ *
   * 89 — Reading progress + position resume
   * Progress is stored as a fraction (survives font-size / rotation
   * changes that invalidate a raw pixel offset) and converted back to
   * a scroll offset for the current layout.
   * ------------------------------------------------------------------ */
  function readingProgress(metrics) {
    var m = metrics || {};
    var scrollable = (m.scrollHeight || 0) - (m.clientHeight || 0);
    if (scrollable <= 0) return { fraction: 1, percent: 100, atStart: true, atEnd: true, remainingPx: 0 };
    var top = clamp(m.scrollTop || 0, 0, scrollable);
    var fraction = top / scrollable;
    return {
      fraction: Math.round(fraction * 10000) / 10000,
      percent: Math.round(fraction * 1000) / 10,
      atStart: top === 0,
      atEnd: fraction >= 0.999,
      remainingPx: Math.round(scrollable - top)
    };
  }

  function scrollTopForFraction(fraction, metrics) {
    var m = metrics || {};
    var scrollable = Math.max(0, (m.scrollHeight || 0) - (m.clientHeight || 0));
    return Math.round(clamp(isNum(fraction) ? fraction : 0, 0, 1) * scrollable);
  }

  function estimateReadingMinutes(wordCount, wordsPerMinute) {
    if (!isNum(wordCount) || wordCount < 0) throw new TypeError('estimateReadingMinutes: wordCount required');
    var wpm = isNum(wordsPerMinute) && wordsPerMinute > 0 ? wordsPerMinute : 180; // Arabic study pace
    return Math.max(1, Math.ceil(wordCount / wpm));
  }

  function pageProgress(currentPage, totalPages) {
    if (!isNum(totalPages) || totalPages <= 0) throw new TypeError('pageProgress: totalPages required');
    var page = clamp(Math.floor(currentPage) || 1, 1, totalPages);
    return {
      page: page,
      totalPages: totalPages,
      fraction: Math.round((page / totalPages) * 10000) / 10000,
      percent: Math.round((page / totalPages) * 1000) / 10,
      pagesLeft: totalPages - page,
      isLastPage: page === totalPages
    };
  }

  /* ------------------------------------------------------------------ *
   * 90 — Display / accessibility preferences resolver
   * Clamps user choices to safe ranges and derives concrete sizes +
   * CSS variables. Returns data only; applying it is the UI's job.
   * ------------------------------------------------------------------ */
  function resolveDisplayPrefs(prefs) {
    var p = prefs || {};
    var fontScale = clamp(isNum(p.fontScale) ? p.fontScale : 1, 0.85, 1.6);
    fontScale = Math.round(fontScale * 20) / 20; // 0.05 steps
    var lineHeight = clamp(isNum(p.lineHeight) ? p.lineHeight : 1.7, 1.4, 2.1);
    var basePx = Math.round(16 * fontScale);
    var highContrast = !!p.highContrast;
    var dark = !!p.dark;
    return {
      fontScale: fontScale,
      baseFontPx: basePx,
      headingFontPx: Math.round(basePx * 1.35),
      lineHeight: Math.round(lineHeight * 100) / 100,
      touchTargetMin: Math.max(44, Math.round(44 * fontScale)),
      dark: dark,
      highContrast: highContrast,
      reduceMotion: !!p.reduceMotion,
      cssVars: {
        '--apex-font-size': basePx + 'px',
        '--apex-line-height': String(Math.round(lineHeight * 100) / 100),
        '--apex-touch-target': Math.max(44, Math.round(44 * fontScale)) + 'px',
        '--apex-text': highContrast ? (dark ? '#ffffff' : '#000000') : (dark ? '#e8e6e1' : '#1c1b18'),
        '--apex-bg': highContrast ? (dark ? '#000000' : '#ffffff') : (dark ? '#141311' : '#faf8f4'),
        '--apex-motion': p.reduceMotion ? '0ms' : '180ms'
      }
    };
  }

  var UPDATES = [
    { n: 76, area: 'flashcards', name: 'Spaced-repetition scheduling (SM-2)', fn: 'scheduleCard' },
    { n: 77, area: 'flashcards', name: 'Due queue with new-card cap', fn: 'buildDueQueue' },
    { n: 78, area: 'flashcards', name: 'Cloze deletion generation', fn: 'makeCloze' },
    { n: 79, area: 'study', name: 'Tolerant Arabic/English answer checking', fn: 'checkAnswer' },
    { n: 80, area: 'exam', name: 'Exam session save/resume/finish', fn: 'createExamSession' },
    { n: 81, area: 'exam', name: 'Exam timer pause/resume/warnings', fn: 'examTimer' },
    { n: 82, area: 'study', name: 'Mistake notebook', fn: 'recordMistake' },
    { n: 83, area: 'study', name: 'Weak-topic analysis (Wilson)', fn: 'analyzeWeakness' },
    { n: 84, area: 'focus', name: 'Pomodoro focus timer', fn: 'createFocusSession' },
    { n: 85, area: 'study', name: 'Study-plan time allocation', fn: 'allocateStudyPlan' },
    { n: 86, area: 'flashcards', name: 'Leech detection + session stats', fn: 'detectLeeches' },
    { n: 87, area: 'study', name: 'Seeded shuffle + topic interleaving', fn: 'seededShuffle' },
    { n: 88, area: 'interface', name: 'Responsive layout decision (no floating button)', fn: 'layoutForViewport' },
    { n: 89, area: 'interface', name: 'Reading progress + position resume', fn: 'readingProgress' },
    { n: 90, area: 'interface', name: 'Display/accessibility preferences', fn: 'resolveDisplayPrefs' }
  ];

  var api = {
    version: 'batch06',
    updates: UPDATES,
    scheduleCard: scheduleCard,
    buildDueQueue: buildDueQueue,
    makeCloze: makeCloze,
    normalizeAnswer: normalizeAnswer,
    checkAnswer: checkAnswer,
    createExamSession: createExamSession,
    answerExamQuestion: answerExamQuestion,
    toggleExamFlag: toggleExamFlag,
    goToExamQuestion: goToExamQuestion,
    serializeExam: serializeExam,
    deserializeExam: deserializeExam,
    resumeExam: resumeExam,
    finishExam: finishExam,
    examTimer: examTimer,
    pauseExam: pauseExam,
    resumeExamTimer: resumeExamTimer,
    recordMistake: recordMistake,
    recordMistakeReview: recordMistakeReview,
    mistakeSummary: mistakeSummary,
    analyzeWeakness: analyzeWeakness,
    createFocusSession: createFocusSession,
    focusTick: focusTick,
    pauseFocus: pauseFocus,
    resumeFocus: resumeFocus,
    allocateStudyPlan: allocateStudyPlan,
    detectLeeches: detectLeeches,
    sessionStats: sessionStats,
    seededShuffle: seededShuffle,
    interleaveByTopic: interleaveByTopic,
    layoutForViewport: layoutForViewport,
    readingProgress: readingProgress,
    scrollTopForFraction: scrollTopForFraction,
    estimateReadingMinutes: estimateReadingMinutes,
    pageProgress: pageProgress,
    resolveDisplayPrefs: resolveDisplayPrefs
  };

  root.APEX100B06 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
