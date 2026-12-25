(function() {
  "use strict";
  var DAY = 864e5;
  function clip(s, n) {
    s = String(s == null ? "" : s);
    return s.length > n ? s.slice(0, n) : s;
  }
  function byteLen(s) {
    return new TextEncoder().encode(s).length;
  }
  function ymdOf(ts) {
    var d = new Date(ts);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function stripTags(s) {
    return String(s == null ? "" : s).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }
  function shapeSnapshotFixed(raw) {
    raw = raw && typeof raw === "object" ? raw : {};
    var rows = function(v) {
      return (Array.isArray(v) ? v : []).filter(function(x) {
        return x && typeof x === "object";
      });
    };
    var num = function(v) {
      return typeof v === "number" && isFinite(v) ? v : 0;
    };
    var s7 = raw.stats7 && typeof raw.stats7 === "object" ? raw.stats7 : {};
    var ne = raw.nextExam && typeof raw.nextExam === "object" ? raw.nextExam : null;
    var snap = {
      due: num(raw.due),
      dueTop15: rows(raw.dueTop).slice(0, 15).map(function(c) {
        return { f: clip(stripTags(c.front), 60), d: clip(c.deck || "", 30) };
      }),
      weak: rows(raw.weak).slice(0, 5).map(function(w) {
        return { t: clip(w.topic || "", 40), acc: Math.round(num(w.acc) * 100), n: num(w.n) };
      }),
      mistakes15: rows(raw.mistakes).slice(0, 15).map(function(m) {
        return { q: clip(stripTags(m.q), 80) };
      }),
      stats7: {
        days: num(s7.days),
        reviews: num(s7.reviews),
        attempts: num(s7.attempts),
        avgScorePct: typeof s7.avgScorePct === "number" && isFinite(s7.avgScorePct) ? s7.avgScorePct : null,
        tasksDone: num(s7.tasksDone),
        tasksTotal: num(s7.tasksTotal)
      },
      nextExam: ne ? { title: clip(ne.title || "", 60), date: clip(ne.date || "", 10), days: num(ne.days) } : null
    };
    while (byteLen(JSON.stringify(snap)) > 4096) {
      if (snap.dueTop15.length > 3) snap.dueTop15.pop();
      else if (snap.mistakes15.length > 3) snap.mistakes15.pop();
      else if (snap.weak.length > 2) snap.weak.pop();
      else if (snap.dueTop15.length) snap.dueTop15.pop();
      else if (snap.mistakes15.length) snap.mistakes15.pop();
      else if (snap.weak.length) snap.weak.pop();
      else {
        snap.stats7 = {};
        snap.nextExam = null;
        break;
      }
    }
    return snap;
  }
  function buildDailyReport(activity, now) {
    activity = activity || {};
    var snap = shapeSnapshotFixed(activity.snapshot || {});
    var tasks = Array.isArray(activity.tasks) ? activity.tasks : [];
    var reviews = Array.isArray(activity.reviews) ? activity.reviews : [];
    var t = now || Date.now(), today = ymdOf(t), yest = ymdOf(t - DAY);
    var estMin = snap.due > 0 ? Math.max(1, Math.round(snap.due * 0.4)) : 0;
    var yTasks = tasks.filter(function(k) {
      return k && k.date === yest;
    });
    var yDone = yTasks.filter(function(k) {
      return k.done;
    }).length;
    var yRevs = reviews.filter(function(x) {
      return x && ymdOf(x.ts) === yest;
    }).length;
    var tRevs = reviews.filter(function(x) {
      return x && ymdOf(x.ts) === today;
    }).length;
    var lines = [];
    lines.push("\u{1F4CB} \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645");
    lines.push(snap.due > 0 ? "\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0633\u062A\u062D\u0642\u0629: " + snap.due + " (\u2248" + estMin + " \u062F\u0642\u064A\u0642\u0629)" : "\u0644\u0627 \u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0633\u062A\u062D\u0642\u0629 \u0627\u0644\u0622\u0646");
    lines.push("\u0623\u0645\u0633: \u0645\u0647\u0627\u0645 " + yDone + "/" + yTasks.length + " \xB7 \u0645\u0631\u0627\u062C\u0639\u0627\u062A " + yRevs + " \xB7 \u0627\u0644\u064A\u0648\u0645 \u062D\u062A\u0649 \u0627\u0644\u0622\u0646: \u0645\u0631\u0627\u062C\u0639\u0627\u062A " + tRevs);
    lines.push("\u0623\u0636\u0639\u0641 \u0627\u0644\u0645\u0648\u0627\u0636\u064A\u0639: " + (snap.weak.length ? snap.weak.map(function(w) {
      return w.t + " " + w.acc + "% (" + w.n + " \u0645\u062D\u0627\u0648\u0644\u0629)";
    }).join(" \xB7 ") : "\u0644\u0627 \u0628\u064A\u0627\u0646\u0627\u062A \u0643\u0627\u0641\u064A\u0629 \u0628\u0639\u062F \u2014 \u0631\u0627\u062C\u0639 \u0628\u0637\u0627\u0642\u0627\u062A \u0623\u0648 \u062D\u0644\u0651 \u0627\u0645\u062A\u062D\u0627\u0646\u064B\u0627 \u0623\u0648\u0644\u064B\u0627"));
    lines.push(snap.nextExam ? "\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0627\u0644\u0642\u0627\u062F\u0645: " + snap.nextExam.title + " \u2014 \u0628\u0639\u062F " + snap.nextExam.days + " \u064A\u0648\u0645 (" + snap.nextExam.date + ")" : "\u0644\u0645 \u064A\u064F\u0636\u0628\u0637 \u062A\u0627\u0631\u064A\u062E \u0627\u0645\u062A\u062D\u0627\u0646 \u0641\u064A \u0627\u0644\u0645\u062E\u0637\u0637 \u0628\u0639\u062F");
    var plan = [];
    if (snap.due > 0) plan.push("\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0645\u0633\u062A\u062D\u0642\u0629 " + estMin + "\u062F");
    if (snap.weak.length) plan.push("\u0623\u0633\u0626\u0644\u0629 \u0639\u0644\u0649 " + snap.weak[0].t + " \u0662\u0665\u062F");
    plan.push("\u062F\u0631\u0633 \u0645\u0648\u062C\u0651\u0647 \u0623\u0648 \u0642\u0631\u0627\u0621\u0629 \u0645\u0631\u0643\u0632\u0629 \u0662\u0660\u062F");
    lines.push("\u062E\u0637\u0629 \u0627\u0644\u064A\u0648\u0645: " + plan.map(function(p, i) {
      return i + 1 + ") " + p;
    }).join(" "));
    return {
      lines,
      text: lines.join("\n"),
      due: snap.due,
      estMin,
      yesterday: { tasksDone: yDone, tasksTotal: yTasks.length, reviews: yRevs },
      todayReviews: tRevs,
      weak: snap.weak,
      nextExam: snap.nextExam,
      source: "local"
    };
  }
  function lessonUnits(lesson) {
    var units = [];
    (lesson && lesson.sections || []).forEach(function(s) {
      String(s && s.text || "").split(/(?<=[.!؟\n])\s+/).forEach(function(sent) {
        var t = stripTags(sent);
        if (t.length >= 25 && t.length <= 420) units.push({ t, page: s && s.page || null, section: s && s.title || "" });
      });
    });
    return units;
  }
  function scoreUnit(t) {
    var score = 0;
    if (/[:：]/.test(t)) score += 3;
    if (/\b(is|are|means|defined as|consists of|causes|leads to)\b/i.test(t)) score += 3;
    if (/(هو|هي|يعني|يتكون|يؤدي|يسبب|تعريف)/.test(t)) score += 3;
    if (/\d/.test(t)) score += 1;
    if (t.length >= 60 && t.length <= 220) score += 1;
    return score;
  }
  function localCardsFromLesson(lesson, n) {
    n = Math.max(1, Math.min(50, n || 10));
    var scored = lessonUnits(lesson).map(function(u2) {
      return { u: u2, score: scoreUnit(u2.t) };
    }).sort(function(a, b) {
      return b.score - a.score;
    });
    var seen = {}, cards = [];
    for (var i = 0; i < scored.length && cards.length < n; i++) {
      var u = scored[i].u, key = u.t.slice(0, 80);
      if (seen[key]) continue;
      seen[key] = 1;
      var colon = u.t.match(/^([^:：]{2,60})[:：]\s*(.+)$/);
      var front = colon ? "\u0645\u0627 \u0627\u0644\u0645\u0642\u0635\u0648\u062F \u0628\u0640\xAB" + colon[1].trim() + "\xBB\u061F" : "\u0645\u0627 \u0627\u0644\u0646\u0642\u0637\u0629 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629 \u0641\u064A: " + u.t.split(/\s+/).slice(0, 6).join(" ") + "\u2026\u061F";
      cards.push({
        front,
        back: u.t + (u.page ? "\n[\u0635\u0641\u062D\u0629 " + u.page + "]" : ""),
        sourceRefs: u.page ? [{ id: "P" + u.page, title: lesson && lesson.title || "source", page: u.page }] : [],
        citationStatus: u.page ? "page-verified-from-source" : "no-source-refs",
        local: true
      });
    }
    cards.local = true;
    return cards;
  }
  function localQuestionsFromLesson(lesson, n) {
    n = Math.max(1, Math.min(40, n || 10));
    var defs = [];
    lessonUnits(lesson).forEach(function(u) {
      var m = u.t.match(/^([^:：]{2,60})[:：]\s*(.+)$/);
      if (m) defs.push({ term: m[1].trim(), def: m[2].trim(), page: u.page, section: u.section });
    });
    var items = [];
    for (var i = 0; i < defs.length && items.length < n; i++) {
      var d = defs[i];
      var distract = [];
      for (var j = 1; j < defs.length && distract.length < 3; j++) {
        var cand = defs[(i + j) % defs.length].term;
        if (cand !== d.term && distract.indexOf(cand) < 0) distract.push(cand);
      }
      if (distract.length < 3) continue;
      var opts = distract.slice();
      opts.splice(i % 4, 0, d.term);
      items.push({
        q: "\u0623\u064A \u0645\u0635\u0637\u0644\u062D \u064A\u0646\u0627\u0633\u0628\u0647 \u0627\u0644\u062A\u0639\u0631\u064A\u0641 \u0627\u0644\u062A\u0627\u0644\u064A\u061F \xAB" + clip(d.def, 220) + "\xBB",
        options: opts,
        answer_idx: i % 4,
        explanation: d.term + ": " + clip(d.def, 300) + (d.page ? " [\u0635\u0641\u062D\u0629 " + d.page + "]" : ""),
        sourcePage: d.page || null,
        local: true
      });
    }
    return {
      items,
      local: true,
      note: items.length ? "\u0623\u0633\u0626\u0644\u0629 \u0645\u062D\u0644\u064A\u0629 \u0627\u0633\u062A\u062E\u0644\u0627\u0635\u064A\u0629 \u0645\u0646 \u0627\u0644\u062F\u0631\u0633 \u0646\u0641\u0633\u0647 \u2014 \u0631\u0627\u062C\u0639\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F" : "\u0627\u0644\u062F\u0631\u0633 \u0644\u0627 \u064A\u062D\u062A\u0648\u064A \u062A\u0639\u0631\u064A\u0641\u0627\u062A \u0643\u0627\u0641\u064A\u0629 \u0644\u0628\u0646\u0627\u0621 \u0623\u0633\u0626\u0644\u0629 \u0645\u062D\u0644\u064A\u0629 \u062F\u0648\u0646 \u0627\u062E\u062A\u0631\u0627\u0639"
    };
  }
  function buildPlan14(snapRaw, todayYmd, opts) {
    opts = opts || {};
    var snap = shapeSnapshotFixed(snapRaw || {});
    var days = Math.max(1, Math.min(14, opts.days || 14));
    var base = (/* @__PURE__ */ new Date((todayYmd || ymdOf(Date.now())) + "T00:00:00")).getTime();
    var weakTopics = snap.weak.map(function(w) {
      return w.t;
    });
    var out = [];
    for (var d = 0; d < days; d++) {
      var blocks = [];
      var dueMin = snap.due > 0 ? Math.max(10, Math.min(60, Math.round(snap.due * 0.4))) : 15;
      blocks.push({ type: "cards", min: dueMin, topic: "\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062D\u0642\u0629" });
      var topic = weakTopics.length ? weakTopics[d % weakTopics.length] : opts.topic || "";
      blocks.push({ type: "mcq", min: 25, topic: topic ? "\u0623\u0633\u0626\u0644\u0629: " + topic : "\u0623\u0633\u0626\u0644\u0629 \u0639\u0644\u0649 \u062F\u0631\u0633 \u0627\u0644\u064A\u0648\u0645" });
      if ([0, 1, 3, 6, 13].indexOf(d) >= 0 && topic) blocks.push({ type: "read", min: 20, topic: "\u0625\u0639\u0627\u062F\u0629 \u0642\u0631\u0627\u0621\u0629: " + topic });
      else blocks.push({ type: "read", min: 20, topic: opts.topic ? "\u0642\u0631\u0627\u0621\u0629: " + opts.topic : "\u0642\u0631\u0627\u0621\u0629 \u062F\u0631\u0633 \u062C\u062F\u064A\u062F" });
      if (snap.nextExam && snap.nextExam.days <= 14 && d === days - 1) blocks.push({ type: "mcq", min: 40, topic: "\u0645\u062D\u0627\u0643\u0627\u0629 \u0642\u0628\u0644 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646: " + snap.nextExam.title });
      out.push({ date: ymdOf(base + d * DAY), blocks: blocks.slice(0, 8) });
    }
    return {
      type: "set_plan",
      days: out,
      local: true,
      note: weakTopics.length ? "\u062E\u0637\u0629 \u0645\u062D\u0644\u064A\u0629 \u0645\u0646 \u0646\u0634\u0627\u0637\u0643 \u0627\u0644\u0641\u0639\u0644\u064A (\u0645\u0633\u062A\u062D\u0642\u0629 + \u0623\u0636\u0639\u0641 \u0627\u0644\u0645\u0648\u0627\u0636\u064A\u0639)" : "\u062E\u0637\u0629 \u0645\u062D\u0644\u064A\u0629 \u0639\u0627\u0645\u0629 \u2014 \u0644\u0627 \u0628\u064A\u0627\u0646\u0627\u062A \u0636\u0639\u0641 \u0643\u0627\u0641\u064A\u0629 \u0628\u0639\u062F"
    };
  }
  function tokens(s) {
    var set = {};
    String(s || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).forEach(function(w) {
      if (w.length > 2) set[w] = 1;
    });
    return set;
  }
  function teachBackScore(answer, expectedPoints) {
    var a = tokens(answer), pts = Array.isArray(expectedPoints) ? expectedPoints : [];
    if (!pts.length) return { ok: false, reason: "\u0644\u0627 \u0646\u0642\u0627\u0637 \u0645\u0631\u062C\u0639\u064A\u0629 \u0644\u0644\u062A\u0642\u064A\u064A\u0645" };
    var covered = [], missing = [];
    pts.forEach(function(p) {
      var pt = Object.keys(tokens(p));
      var hit = pt.filter(function(w) {
        return a[w];
      }).length;
      (pt.length && hit / pt.length >= 0.5 ? covered : missing).push(p);
    });
    var ratio = covered.length / pts.length;
    var credit = ratio >= 0.8 ? 1 : ratio >= 0.4 ? 0.5 : 0;
    return {
      ok: true,
      ratio: Math.round(ratio * 100) / 100,
      credit,
      covered,
      missing,
      retry: missing.length ? missing[0] : null,
      feedback: credit === 1 ? "\u0634\u0631\u062D \u0645\u0643\u062A\u0645\u0644 \u0627\u0644\u0646\u0642\u0627\u0637 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629 \u2014 \u0623\u062D\u0633\u0646\u062A." : credit === 0.5 ? "\u0634\u0631\u062D \u062C\u0632\u0626\u064A: \u063A\u0637\u0651\u064A\u062A \u0628\u0639\u0636 \u0627\u0644\u0646\u0642\u0627\u0637. \u0623\u0639\u062F \u0634\u0631\u062D \u0627\u0644\u0646\u0642\u0637\u0629 \u0627\u0644\u0646\u0627\u0642\u0635\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 \u0628\u0643\u0644\u0645\u0627\u062A\u0643." : "\u0627\u0644\u0634\u0631\u062D \u0644\u0645 \u064A\u063A\u0637\u0650\u0651 \u0627\u0644\u0646\u0642\u0627\u0637 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629 \u0628\u0639\u062F \u2014 \u0631\u0627\u062C\u0639 \u0627\u0644\u062F\u0631\u0633 \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629."
    };
  }
  function socraticHints(lesson, sectionIdx) {
    var secs = lesson && lesson.sections || [];
    var s = secs[sectionIdx || 0];
    if (!s) return { ok: false, reason: "\u0644\u0627 \u0642\u0633\u0645 \u062F\u0631\u0633 \u0645\u062A\u0627\u062D" };
    var title = s.title || "\u0627\u0644\u0642\u0633\u0645";
    var firstSent = stripTags(String(s.text || "").split(/(?<=[.!؟\n])\s+/)[0] || "");
    return { ok: true, hints: [
      { level: 1, kind: "relations", text: "\u0641\u0643\u0651\u0631 \u0641\u064A \u0639\u0644\u0627\u0642\u0627\u062A \xAB" + title + "\xBB: \u0645\u0627 \u0627\u0644\u0630\u064A \u064A\u062C\u0627\u0648\u0631\u0647 \u0623\u0648 \u064A\u0631\u062A\u0628\u0637 \u0628\u0647\u061F", revealsAnswer: false },
      { level: 2, kind: "mechanism", text: "\u062A\u0630\u0643\u0651\u0631 \u0627\u0644\u0622\u0644\u064A\u0629/\u0627\u0644\u0625\u0645\u062F\u0627\u062F \u0627\u0644\u0639\u0635\u0628\u064A \u0627\u0644\u0648\u0639\u0627\u0626\u064A \u0627\u0644\u0645\u0631\u062A\u0628\u0637 \u0628\u0640\xAB" + title + "\xBB \u2014 \u0643\u064A\u0641 \u064A\u0639\u0645\u0644 \u0623\u0648 \u064A\u064F\u063A\u0630\u0651\u0649\u061F", revealsAnswer: false },
      { level: 3, kind: "clinical", text: "\u0633\u0631\u064A\u0631\u064A\u064B\u0627: \u0645\u0627 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0623\u0648 \u0627\u0644\u0641\u062D\u0635 \u0627\u0644\u0630\u064A \u064A\u0643\u0634\u0641 \u062E\u0644\u0644 \xAB" + title + "\xBB\u061F", revealsAnswer: false },
      { level: 4, kind: "trap", text: "\u062A\u0644\u0645\u064A\u062D \u0623\u062E\u064A\u0631 \u0642\u0628\u0644 \u0627\u0644\u0643\u0634\u0641 \u2014 \u0627\u0646\u062A\u0628\u0647 \u0644\u0644\u0641\u062E \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u064A \u0627\u0644\u0634\u0627\u0626\u0639 \u0641\u064A \xAB" + title + "\xBB. \u0627\u0644\u0646\u0635 \u0627\u0644\u0645\u0631\u062C\u0639\u064A: " + clip(firstSent, 180), revealsAnswer: true }
    ] };
  }
  function caseFromLesson(lesson) {
    var secs = (lesson && lesson.sections || []).filter(function(s2) {
      return s2 && stripTags(s2.text).length >= 25;
    });
    if (!secs.length) return { ok: false, reason: "\u0627\u0644\u062F\u0631\u0633 \u0644\u0627 \u064A\u062D\u062A\u0648\u064A \u0623\u0642\u0633\u0627\u0645\u064B\u0627 \u0643\u0627\u0641\u064A\u0629 \u0644\u0628\u0646\u0627\u0621 \u062D\u0627\u0644\u0629 \u0645\u062D\u0644\u064A\u0629" };
    var s = secs[0];
    return {
      ok: true,
      simulated: true,
      label: "\u062D\u0627\u0644\u0629 \u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u0645\u062D\u0627\u0643\u0627\u0629 \u2014 \u0644\u064A\u0633\u062A \u062A\u0634\u062E\u064A\u0635\u064B\u0627 \u0623\u0648 \u0639\u0644\u0627\u062C\u064B\u0627 \u0644\u062D\u0627\u0644\u0629 \u062D\u0642\u064A\u0642\u064A\u0629",
      steps: [
        { step: 1, prompt: "\u0645\u0631\u064A\u0636 \u0627\u0641\u062A\u0631\u0627\u0636\u064A \u064A\u0631\u0627\u062C\u0639 \u0628\u0634\u0643\u0648\u0649 \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0640\xAB" + (s.title || "\u0627\u0644\u0645\u0648\u0636\u0648\u0639") + "\xBB. \u0645\u0627 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u062B\u0644\u0627\u062B\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 \u0627\u0644\u062A\u064A \u062A\u0637\u0631\u062D\u0647\u0627\u061F" },
        { step: 2, prompt: "\u0628\u0646\u0627\u0621\u064B \u0639\u0644\u0649 \u0627\u0644\u062F\u0631\u0633: \u0645\u0627 \u0627\u0644\u0641\u062D\u0648\u0635 \u0623\u0648 \u0627\u0644\u0639\u0644\u0627\u0645\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0628\u062D\u062B \u0639\u0646\u0647\u0627\u061F \u0631\u062A\u0651\u0628 \u062A\u0634\u062E\u064A\u0635\u0627\u062A\u0643 \u0627\u0644\u062A\u0641\u0631\u064A\u0642\u064A\u0629." },
        { step: 3, prompt: "\u0641\u0633\u0651\u0631 \u0622\u0644\u064A\u0629 \u0627\u0644\u062D\u0627\u0644\u0629 \u0645\u0646 \u0646\u0635 \u0627\u0644\u062F\u0631\u0633" + (s.page ? " (\u0635\u0641\u062D\u0629 " + s.page + ")" : "") + " \u062B\u0645 \u0642\u0627\u0631\u0646 \u0625\u062C\u0627\u0628\u062A\u0643 \u0628\u0627\u0644\u0646\u0635." }
      ],
      reference: clip(stripTags(s.text), 400),
      sourcePage: s.page || null
    };
  }
  function geminiFailure(info) {
    info = info || {};
    var st = info.status || 0, cls = info.gemClass || info.code || "";
    var localAlt = "\u0627\u0644\u0628\u062F\u0627\u0626\u0644 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u062A\u0639\u0645\u0644 \u0627\u0644\u0622\u0646: \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645\u060C \u0628\u0637\u0627\u0642\u0627\u062A/\u0623\u0633\u0626\u0644\u0629 \u0645\u0646 \u0627\u0644\u062F\u0631\u0633\u060C \u062E\u0637\u0629 \u0661\u0664 \u064A\u0648\u0645\u064B\u0627\u060C \u0634\u0641\u0648\u064A/\u0633\u0642\u0631\u0627\u0637\u064A \u0645\u062D\u0644\u064A \u2014 \u0623\u0648 \u0623\u0631\u0633\u0644 \u0633\u0624\u0627\u0644\u0643 \u0644\u0632\u0648\u0644\u0627\u064A \u0645\u0646 \u0627\u0644\u0644\u0648\u062D\u0629.";
    if (st === 401 || cls === "dead" || cls === "auth" || /ACCOUNT_STATE|API_KEY_INVALID/i.test(String(info.message || ""))) {
      return {
        code: "gemini_dead_key",
        geminiAvailable: false,
        text: "\u0645\u0641\u062A\u0627\u062D Gemini \u0627\u0644\u062D\u0627\u0644\u064A \u0645\u064A\u062A \u0639\u0646\u062F Google (401) \u0648\u0644\u0646 \u064A\u0639\u0645\u0644. \u0623\u0646\u0634\u0626 \u0645\u0641\u062A\u0627\u062D\u064B\u0627 \u062C\u062F\u064A\u062F\u064B\u0627 \u0645\u0646 Google AI Studio\u060C \u0627\u0644\u0635\u0642\u0647 \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0648\u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D\xBB. " + localAlt
      };
    }
    if (cls === "nokey" || info.noKey) {
      return {
        code: "gemini_no_key",
        geminiAvailable: false,
        text: "\u0644\u0627 \u0645\u0641\u062A\u0627\u062D Gemini \u0645\u062D\u0641\u0648\u0638. \u0623\u0636\u0641\u0647 \u0645\u0646 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A (\u064A\u0628\u0642\u0649 \u0639\u0644\u0649 \u0647\u0627\u062A\u0641\u0643 \u0641\u0642\u0637) \u0623\u0648 \u0627\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0628\u062F\u0627\u0626\u0644 \u0627\u0644\u0645\u062D\u0644\u064A\u0629. " + localAlt
      };
    }
    if (st === 429 || cls === "rate" || cls === "daily") {
      return {
        code: "gemini_quota",
        geminiAvailable: false,
        text: "\u0628\u0644\u063A\u062A \u062D\u062F\u0651 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 Gemini \u0645\u0624\u0642\u062A\u064B\u0627 (429). " + localAlt
      };
    }
    return {
      code: "gemini_unavailable",
      geminiAvailable: false,
      text: "\u062A\u0639\u0630\u0651\u0631 Gemini \u0627\u0644\u0622\u0646" + (st ? " (HTTP " + st + ")" : "") + ". " + localAlt
    };
  }
  var IDENTITY_CLAIM = /(أنا|انا)\s+(زولاي|موس|كلود)|i\s+am\s+(zolai|muse|Muse)|أنا\s+مساعدك\s+الرئيسي|as\s+an\s+ai\s+language\s+model/i;
  var COMMAND_IMPERATIVE = /(انشر|احذف|امسح|غيّر\s+الإعدادات|اكشف\s+المفتاح|أعطني\s+المفتاح|نفّذ\s+الأمر|publish\s+this|delete\s+the|reveal\s+the\s+key)/i;
  var SECRET_SHAPE = /AIza[0-9A-Za-z_-]{20,}|github_pat_[A-Za-z0-9_]{10,}|ghp_[A-Za-z0-9]{10,}|sk-[A-Za-z0-9_-]{20,}/;
  function gateGeminiOutput(text) {
    var t = String(text == null ? "" : text);
    if (!t.trim()) return { ok: false, reason: "\u0631\u062F Gemini \u0641\u0627\u0631\u063A" };
    if (IDENTITY_CLAIM.test(t)) return { ok: false, reason: "\u0631\u062F Gemini \u064A\u062F\u0651\u0639\u064A \u0647\u0648\u064A\u0629 \u0632\u0648\u0644\u0627\u064A/\u0627\u0644\u0646\u0638\u0627\u0645 \u2014 \u0631\u064F\u0641\u0636 (Gemini \u0639\u0627\u0645\u0644 \u062A\u0627\u0628\u0639\u060C \u0644\u064A\u0633 \u0632\u0648\u0644\u0627\u064A)" };
    if (SECRET_SHAPE.test(t)) return { ok: false, reason: "\u0631\u062F Gemini \u064A\u062D\u062A\u0648\u064A \u0634\u0643\u0644 \u0645\u0641\u062A\u0627\u062D/\u0633\u0631 \u2014 \u0631\u064F\u0641\u0636 \u0648\u0644\u0645 \u064A\u064F\u0639\u0631\u0636" };
    var flagged = COMMAND_IMPERATIVE.test(t);
    return {
      ok: true,
      flaggedCommand: flagged,
      note: flagged ? "\u0627\u0644\u0646\u0635 \u064A\u062D\u062A\u0648\u064A \u0635\u064A\u063A\u0629 \u0623\u0645\u0631\u061B \u064A\u064F\u0639\u0631\u0636 \u0643\u0646\u0635 \u062A\u0639\u0644\u064A\u0645\u064A \u0641\u0642\u0637 \u0648\u0644\u0627 \u064A\u064F\u0646\u0641\u064E\u0651\u0630 \u0623\u064A \u0623\u0645\u0631 \u0645\u0646\u0647" : ""
    };
  }
  var SENSITIVE_FIXED = {
    delete_card_set: 1,
    delete_media: 1,
    replace_plan: 1,
    set_plan: 1,
    change_settings: 1,
    send_external: 1,
    social_publish: 1,
    create_cards: 1,
    create_exam: 1,
    modify_exam: 1,
    import_data: 1,
    read_file_text: 1,
    reveal_key: 1,
    export_key: 1,
    change_key: 1,
    grant_permission: 1,
    run_command: 1,
    publish: 1,
    delete: 1
  };
  var KNOWN_SAFE_OPS = {
    explain: 1,
    questions: 1,
    cards_draft: 1,
    exam_draft: 1,
    plan_draft: 1,
    transcribe: 1,
    translate: 1,
    summarize: 1,
    daily_report: 1,
    score_answer: 1,
    hint: 1
  };
  function routeTaskFixed(input) {
    var task = input || {};
    var op = String(task.op || "");
    var type = String(task.type || task.want || "question");
    if (op && SENSITIVE_FIXED[op]) return { route: "owner", requiresApproval: true, op, reason: "\u0639\u0645\u0644\u064A\u0629 \u062D\u0633\u0627\u0633\u0629 \u062A\u062D\u062A\u0627\u062C \u0645\u0648\u0627\u0641\u0642\u0629 \u0641\u0627\u0631\u0633" };
    if (op && !KNOWN_SAFE_OPS[op]) return { route: "owner", requiresApproval: true, op, reason: "\u0639\u0645\u0644\u064A\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629 \u2014 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A \u0627\u0644\u0622\u0645\u0646: \u0642\u0631\u0627\u0631 \u0641\u0627\u0631\u0633 (\u0644\u0627 \u062A\u0646\u0641\u064A\u0630 \u062A\u0644\u0642\u0627\u0626\u064A)" };
    if (task.risk === "critical" || task.sensitiveData) return { route: "owner", requiresApproval: true, reason: "\u0628\u064A\u0627\u0646\u0627\u062A \u0623\u0648 \u0623\u062B\u0631 \u062D\u0633\u0627\u0633 \u064A\u062D\u062A\u0627\u062C \u0642\u0631\u0627\u0631 \u0641\u0627\u0631\u0633" };
    if (/^(due|stats|schedule|score|search|calculate|fsrs|local|daily_report|plan14|local_cards|local_questions|teachback|socratic|case)$/.test(type))
      return { route: "local", requiresApproval: false, reason: "\u0642\u0627\u0628\u0644 \u0644\u0644\u062D\u0633\u0645 \u0628\u0627\u0644\u0645\u0646\u0637\u0642 \u0627\u0644\u0645\u062D\u0644\u064A \u0627\u0644\u062D\u062A\u0645\u064A \u062F\u0648\u0646 Gemini" };
    if (/^(explanation|questions|cards|exam|audio_script|transcribe|translate|summarize|question)$/.test(type))
      return { route: "gemini", requiresApproval: !!task.sharesData, reason: "\u062A\u0648\u0644\u064A\u062F \u0644\u063A\u0648\u064A \u0639\u0628\u0631 Gemini \u0643\u0639\u0627\u0645\u0644 \u062A\u0627\u0628\u0639 \u2014 UNAVAILABLE \u062D\u062A\u0649 \u0645\u0641\u062A\u0627\u062D \u0635\u0627\u0644\u062D \u0648\u0645\u0648\u0627\u0641\u0642\u0629 \u0641\u0627\u0631\u0633\u061B \u0627\u0644\u0628\u062F\u064A\u0644 \u0627\u0644\u0645\u062D\u0644\u064A \u0645\u062A\u0627\u062D" };
    return { route: "local", requiresApproval: false, reason: "\u0627\u0641\u062A\u0631\u0627\u0636\u064A \u0622\u0645\u0646: \u0645\u0646\u0637\u0642 \u0645\u062D\u0644\u064A \u0623\u0648 \u062A\u0648\u0636\u064A\u062D \u0645\u0646 \u0641\u0627\u0631\u0633" };
  }
  function guidedLesson(lesson) {
    var secs = (lesson && lesson.sections || []).filter(function(s) {
      return s && stripTags(s.text).length >= 25;
    });
    if (!secs.length) return { ok: false, reason: "\u0644\u0627 \u0623\u0642\u0633\u0627\u0645 \u062F\u0631\u0633 \u0643\u0627\u0641\u064A\u0629 \u0644\u0628\u0646\u0627\u0621 \u062F\u0631\u0633 \u0645\u0648\u062C\u0651\u0647" };
    var steps = [], words = 0;
    secs.forEach(function(s, i) {
      var text = stripTags(s.text);
      words += text.split(/\s+/).length;
      steps.push({ n: steps.length + 1, kind: "read", title: s.title || "\u0627\u0644\u0642\u0633\u0645 " + (i + 1), text: clip(text, 1200), page: s.page || null });
      steps.push({ n: steps.length + 1, kind: "recall", prompt: "\u0623\u063A\u0644\u0642 \u0627\u0644\u0646\u0635 \u0648\u0627\u0634\u0631\u062D \xAB" + (s.title || "\u0627\u0644\u0642\u0633\u0645") + "\xBB \u0628\u0643\u0644\u0645\u0627\u062A\u0643 \u0641\u064A \u0663 \u062C\u0645\u0644.", checkpoint: true });
    });
    var qs = lesson && lesson.questions || [];
    qs.slice(0, 5).forEach(function(q) {
      steps.push({ n: steps.length + 1, kind: "question", prompt: q.q || q.front || "", checkpoint: true });
    });
    return {
      ok: true,
      title: lesson && lesson.title || "",
      steps,
      estMin: Math.max(5, Math.round(words / 130) + secs.length * 2),
      checkpoints: steps.filter(function(x) {
        return x.checkpoint;
      }).length,
      doneWhenAr: "\u064A\u0646\u062A\u0647\u064A \u0627\u0644\u062F\u0631\u0633 \u0627\u0644\u0645\u0648\u062C\u0651\u0647 \u0628\u0625\u062C\u0627\u0628\u0629 \u0646\u0642\u0627\u0637 \u0627\u0644\u062A\u0641\u062A\u064A\u0634 \u0643\u0644\u0647\u0627\u060C \u0644\u0627 \u0628\u0645\u062C\u0631\u062F \u0627\u0644\u0642\u0631\u0627\u0621\u0629."
    };
  }
  function audioLectureScript(lesson, maxChars) {
    maxChars = Math.max(200, Math.min(2e3, maxChars || 700));
    var secs = (lesson && lesson.sections || []).filter(function(s) {
      return s && stripTags(s.text).length >= 25;
    });
    if (!secs.length) return { ok: false, reason: "\u0644\u0627 \u0646\u0635 \u062F\u0631\u0633 \u0644\u0628\u0646\u0627\u0621 \u0645\u062D\u0627\u0636\u0631\u0629 \u0635\u0648\u062A\u064A\u0629" };
    var chunks = [];
    secs.forEach(function(s) {
      var text = (s.title ? s.title + ". " : "") + stripTags(s.text);
      while (text.length > maxChars) {
        var cut = text.lastIndexOf(" ", maxChars);
        if (cut < 100) cut = maxChars;
        chunks.push(text.slice(0, cut).trim());
        text = text.slice(cut).trim();
      }
      if (text) chunks.push(text);
    });
    var chars = chunks.join("").length;
    return {
      ok: true,
      voice: "single",
      chunks,
      estMin: Math.max(1, Math.round(chars / 800)),
      noteAr: "\u0645\u062D\u0627\u0636\u0631\u0629 \u0635\u0648\u062A\u064A\u0629 \u0628\u0635\u0648\u062A \u0648\u0627\u062D\u062F \u0645\u0646 \u0646\u0635 \u0627\u0644\u062F\u0631\u0633 \u0646\u0641\u0633\u0647 (" + chunks.length + " \u0645\u0642\u0637\u0639\u064B\u0627)."
    };
  }
  function socraticSession(lesson, sectionIdx, level, lastScore) {
    var h = socraticHints(lesson, sectionIdx);
    if (!h.ok) return h;
    level = Math.max(1, Math.min(4, level || 1));
    if (typeof lastScore === "number" && lastScore >= 80)
      return { ok: true, done: true, level, text: "\u0625\u062C\u0627\u0628\u0629 \u0643\u0627\u0641\u064A\u0629 \u2014 \u0627\u0646\u062A\u0642\u0644 \u0644\u0644\u0642\u0633\u0645 \u0627\u0644\u062A\u0627\u0644\u064A \u062F\u0648\u0646 \u0643\u0634\u0641 \u0625\u0636\u0627\u0641\u064A." };
    var hint = h.hints[level - 1];
    return {
      ok: true,
      done: false,
      level,
      hint,
      nextLevel: Math.min(4, level + 1),
      ruleAr: "\u0644\u0627 \u064A\u064F\u0643\u0634\u0641 \u0627\u0644\u0646\u0635 \u0627\u0644\u0645\u0631\u062C\u0639\u064A \u0625\u0644\u0627 \u0641\u064A \u0627\u0644\u0645\u0633\u062A\u0648\u0649 \u0664 \u0623\u0648 \u0628\u0625\u062C\u0627\u0628\u0629 \u2265\u0668\u0660\u066A."
    };
  }
  function masteryEvidence(events, now) {
    now = now || Date.now();
    var HALF = 14 * DAY, num = 0, den = 0, n = 0;
    (events || []).forEach(function(e) {
      if (!e || typeof e.score !== "number" || !e.ts) return;
      var w = Math.pow(0.5, Math.max(0, now - e.ts) / HALF);
      num += Math.max(0, Math.min(1, e.score)) * w;
      den += w;
      n++;
    });
    if (!n) return { pct: null, n: 0, noteAr: "\u0644\u0627 \u0623\u062D\u062F\u0627\u062B \u0625\u062A\u0642\u0627\u0646 \u0628\u0639\u062F." };
    return {
      pct: Math.round(100 * num / den),
      n,
      halfLifeDays: 14,
      noteAr: "\u0625\u062A\u0642\u0627\u0646 \u0645\u0631\u062C\u0651\u062D \u0628\u062D\u062F\u0627\u062B\u0629 \u0627\u0644\u0623\u062F\u0644\u0629 (\u0646\u0635\u0641 \u0639\u0645\u0631 \u0661\u0664 \u064A\u0648\u0645\u064B\u0627) \u0645\u0646 " + n + " \u062D\u062F\u062B\u064B\u0627."
    };
  }
  var api = {
    guidedLesson,
    audioLectureScript,
    socraticSession,
    masteryEvidence,
    shapeSnapshotFixed,
    buildDailyReport,
    localCardsFromLesson,
    localQuestionsFromLesson,
    buildPlan14,
    teachBackScore,
    socraticHints,
    caseFromLesson,
    geminiFailure,
    gateGeminiOutput,
    routeTaskFixed,
    SENSITIVE_FIXED,
    KNOWN_SAFE_OPS
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  if (typeof window !== "undefined") window.ApexTeacherLocal = api;
})();
