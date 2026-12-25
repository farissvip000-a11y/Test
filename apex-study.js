__d["js/features/exams/exams.js"] = function(exports) {
  "use strict";
  const L = (a, e) => document.documentElement.lang === "ar" ? a : e;
  const { aiAvailable, aiMenu, aiTileBtn, aiPageBtn, aiGenBtn, aiGenerate } = __r("js/features/ai/ai-actions.js");
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, esc, minutesToHM, shuffle, sanitizeHtml, download, apexSrcOptions } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { grade, pickQuestions, scoreAttempt, blanksOf, blankPrompt, DIFFS, documented, createSession, serializeSession, restoreSession, sessionLeftMs, beginSubmit, cancelSubmit, completeSubmit } = __r("js/services/exam-logic.js");
  const { listSubjects } = __r("js/services/repo.js");
  const { toast, modal, confirmDialog, emptyState, pageHead, tabs, progressBar, overflowMenu, bottomSheet } = __r("js/components/ui.js");
  const { lineChart } = __r("js/components/charts.js");
  const { go } = __r("js/router.js");
  async function render(root, { args }) {
    const [mode, id] = args;
    if (mode === "take") return takeExam(root, id);
    if (mode === "result") return resultView(root, id);
    return home(root);
  }
  const typeLabel = (x) => t("qt_" + x);
  async function home(root) {
    let tab = "exams";
    const body = h("div");
    const createSheet = () => {
      const m = bottomSheet({ title: t("create_exam"), body: h("div", null, [
        { icon: "exam", label: t("create_exam"), run: () => examEditor(null) },
        { icon: "plus", label: t("add_question"), run: () => questionEditor(null) },
        { icon: "upload", label: getLang() === "ar" ? "\u0627\u0633\u062A\u064A\u0631\u0627\u062F TXT" : "Import TXT", run: () => importQuestionsTxt(draw) },
        { icon: "ai", label: t("ai_gen_q_btn"), run: () => aiGenerate({ kind: "questions", onDone: () => draw() }) }
      ].map((it) => h("button", { class: "ds-menu-item", type: "button", onclick: () => {
        m.close();
        it.run();
      }, html: icon(it.icon) + `<span>${it.label.replace(/[&<>]/g, "")}</span>` }))), actions: [{ label: t("close"), kind: "ghost" }] });
    };
    root.append(pageHead(t("nav_exams"), t("exams_sub"), h("button", { class: "btn btn-primary", "data-primary": "1", onclick: createSheet, html: icon("plus") + `<span>${t("create_exam")}</span>` })), body);
    async function draw() {
      const [exams, questions, attempts, subjects] = await Promise.all([db.getAll("exams"), db.getAll("questions"), db.getAll("attempts"), listSubjects()]);
      const sname = (id) => {
        var _a;
        return ((_a = subjects.find((s) => s.id === id)) == null ? void 0 : _a.name) || "\u2014";
      };
      body.textContent = "";
      body.append(h("div", { class: "toolbar" }, tabs([{ id: "exams", label: t("exams") }, { id: "bank", label: t("question_bank") + ` (${questions.length})` }, { id: "history", label: t("exam_history") }], tab, (x) => {
        tab = x;
        draw();
      })));
      if (tab === "exams") {
        if (!exams.length) return body.append(emptyState(t("no_exams"), "empty-generic", h("button", { class: "btn", onclick: () => examEditor(null), html: icon("plus") + `<span>${t("create_exam")}</span>` })));
        const grid = h("div", { class: "grid auto" });
        exams.sort((a, b) => b.created - a.created).forEach((e) => {
          const at = attempts.filter((a) => a.examId === e.id);
          const best = at.length ? Math.max(...at.map((a) => a.total ? Math.round(100 * a.score / a.total) : 0)) : null;
          const poolN = e.mode === "random" ? pickQuestions(e.documentId ? questions.filter((q) => q.sourceDocId === e.documentId) : questions, { subjectId: e.subjectId, difficulty: e.difficulty }).length : (e.questionIds || []).filter((q) => questions.some((x) => x.id === q)).length;
          grid.append(h(
            "div",
            { class: "card" },
            h("div", { class: "row" }, h("b", { class: "grow" }, e.title), overflowMenu([
              { icon: "edit", label: t("edit"), run: () => examEditor(e) },
              { icon: "trash", label: t("delete"), danger: true, run: () => delExam(e) }
            ], { label: e.title })),
            h("div", { class: "small muted mb" }, `${sname(e.subjectId)} \xB7 ${e.mode === "random" ? t("random_n", { n: e.count || poolN }) : t("n_questions", { n: poolN })}${e.minutes ? " \xB7 " + e.minutes + " " + t("min") : ""}`),
            h("div", { class: "row wrap" }, h("span", { class: "chip" }, t("diff_" + (e.difficulty || "any"))), best !== null ? h("span", { class: "chip ok" }, t("best_score", { p: best })) : null, h("span", { class: "chip" }, t("attempts_n", { n: at.length }))),
            h("button", { class: "btn btn-primary btn-card mt", "data-primary": "1", disabled: !poolN, onclick: () => go(`exams/take/${e.id}`), html: icon("play") + `<span>${t("start_exam")}</span>` })
          ));
        });
        body.append(grid);
      } else if (tab === "bank") {
        if (!questions.length) return body.append(emptyState(t("no_questions"), "empty-generic", h("button", { class: "btn", onclick: () => questionEditor(null), html: icon("plus") + `<span>${t("add_question")}</span>` })));
        const tbl = h("table", { class: "t" }, h("thead", null, h("tr", null, h("th", null, t("question")), h("th", null, t("type")), h("th", null, t("subject")), h("th", null, t("difficulty")), h("th"))));
        const tb = h("tbody");
        questions.sort((a, b) => b.created - a.created).forEach((q) => tb.append(h(
          "tr",
          null,
          h("td", { style: { maxWidth: "380px" } }, h("div", { class: "ellipsis" }, q.type === "blank" ? blankPrompt(q.text) : q.text)),
          h("td", null, typeLabel(q.type)),
          h("td", null, sname(q.subjectId)),
          h("td", null, t("diff_" + q.difficulty)),
          h("td", null, overflowMenu([
            { icon: "edit", label: t("edit"), run: () => questionEditor(q) },
            { icon: "trash", label: t("delete"), danger: true, run: () => delQuestion(q) }
          ]))
        )));
        tbl.append(tb);
        body.append(h("div", { class: "card", style: { overflowX: "auto" } }, tbl));
      } else {
        if (!attempts.length) return body.append(emptyState(t("no_attempts"), "empty-generic"));
        const ordered = [...attempts].sort((a, b) => a.ts - b.ts);
        body.append(h("div", { class: "card mb" }, h("h3", { class: "mb" }, t("performance")), lineChart(ordered.map((a, i) => ({ label: String(i + 1), value: a.total ? Math.round(100 * a.score / a.total) : 0 })), { label: t("performance"), unit: "%", max: 100 })));
        const card = h("div", { class: "card" });
        [...attempts].sort((a, b) => b.ts - a.ts).forEach((a) => {
          const p = a.total ? Math.round(100 * a.score / a.total) : 0;
          const e = exams.find((x) => x.id === a.examId);
          card.append(h("a", { class: "list-item", href: `#/exams/result/${a.id}`, style: { color: "inherit" } }, h("div", { class: "ico", html: icon("exam") }), h("div", { class: "grow" }, h("b", null, (e == null ? void 0 : e.title) || a.title || "\u2014"), h("div", { class: "small muted" }, new Date(a.ts).toLocaleString(getLang() === "ar" ? "ar-u-nu-latn" : "en-US", { dateStyle: "medium", timeStyle: "short" }) + ` \xB7 ${minutesToHM(a.durationMs / 6e4)}`)), h("span", { class: "chip " + (p >= 60 ? "ok" : "err") }, `${a.score}/${a.total} (${p}%)`)));
        });
        body.append(card);
      }
    }
    async function delExam(e) {
      if (await confirmDialog(t("confirm_delete_exam", { name: e.title }))) {
        await db.remove("exams", e.id);
        toast(t("deleted"));
        draw();
      }
    }
    async function delQuestion(q) {
      if (await confirmDialog(t("confirm_delete_question"))) {
        for (const e of await db.getAll("exams")) if ((e.questionIds || []).includes(q.id)) await db.put("exams", { ...e, questionIds: e.questionIds.filter((x) => x !== q.id) });
        await db.remove("questions", q.id);
        toast(t("deleted"));
        draw();
      }
    }
    async function questionEditor(q) {
      const subjects = await listSubjects();
      const v = { type: "mcq", text: "", options: ["", "", "", ""], correct: 0, answers: [], explanation: "", difficulty: "medium", subjectId: "", ...q || {} };
      let type = v.type;
      const area = h("div");
      const text = h("textarea", { value: v.text, placeholder: "" });
      text.value = v.text || "";
      const diff = h("select", null, DIFFS.map((d) => h("option", { value: d, selected: d === v.difficulty }, t("diff_" + d))));
      const subj = h("select", null, h("option", { value: "" }, t("none")), subjects.map((s) => h("option", { value: s.id, selected: s.id === v.subjectId }, s.name)));
      const expl = h("textarea", { style: { minHeight: "60px" } });
      expl.value = v.explanation || "";
      let opts = [...v.options];
      let correct = Number(v.correct) || 0;
      let tf = v.type === "tf" ? !!v.correct : true;
      const ans = h("input", { value: (v.answers || []).join(" | "), placeholder: t("answers_ph") });
      const typeSel = h("select", { onchange: (e) => {
        type = e.target.value;
        drawType();
      } }, ["mcq", "tf", "short", "blank"].map((x) => h("option", { value: x, selected: x === type }, typeLabel(x))));
      function drawType() {
        area.textContent = "";
        if (type === "mcq") {
          opts.forEach((o, i) => area.append(h("div", { class: "row field" }, h("input", { type: "radio", name: "cor", checked: i === correct, onchange: () => {
            correct = i;
          }, "aria-label": t("correct") }), h("input", { value: o, placeholder: `${t("option")} ${i + 1}`, oninput: (e) => {
            opts[i] = e.target.value;
          } }), opts.length > 2 ? h("button", { class: "btn ghost small icon", onclick: () => {
            opts.splice(i, 1);
            if (correct >= opts.length) correct = 0;
            drawType();
          }, html: icon("x") }) : null)));
          if (opts.length < 8) area.append(h("button", { class: "btn ghost small", onclick: () => {
            opts.push("");
            drawType();
          }, html: icon("plus") + `<span>${t("add_option")}</span>` }));
        } else if (type === "tf") area.append(h("div", { class: "seg" }, [[true, t("true")], [false, t("false")]].map(([val, l]) => h("label", { class: "row" }, h("input", { type: "radio", name: "tf", checked: tf === val, onchange: () => {
          tf = val;
        } }), l))));
        else if (type === "short") area.append(h("div", { class: "field" }, h("label", null, t("accepted_answers")), ans));
        else area.append(h("p", { class: "small muted" }, t("blank_hint")));
      }
      drawType();
      modal({
        title: q ? t("edit_question") : t("add_question"),
        wide: true,
        body: h("div", null, h("div", { class: "grid cols-3" }, h("div", { class: "field" }, h("label", null, t("type")), typeSel), h("div", { class: "field" }, h("label", null, t("difficulty")), diff), h("div", { class: "field" }, h("label", null, t("subject")), subj)), h("div", { class: "field" }, h("label", null, t("question_text")), text), area, h("div", { class: "field mt" }, h("label", null, t("explanation")), expl)),
        actions: [{ label: t("cancel"), kind: "ghost" }, { label: t("save"), onClick: async () => {
          const rec = { ...q || {}, type, text: text.value.trim(), difficulty: diff.value, subjectId: subj.value || null, explanation: expl.value.trim() };
          if (!rec.text) {
            toast(t("field_required", { f: t("question_text") }), "err");
            return false;
          }
          if (type === "mcq") {
            const o = opts.map((x) => x.trim());
            if (o.filter(Boolean).length < 2 || !o[correct]) {
              toast(t("mcq_invalid"), "err");
              return false;
            }
            rec.options = o;
            rec.correct = correct;
          } else if (type === "tf") rec.correct = tf;
          else if (type === "short") {
            rec.answers = ans.value.split("|").map((x) => x.trim()).filter(Boolean);
            if (!rec.answers.length) {
              toast(t("answer_required"), "err");
              return false;
            }
          } else if (!blanksOf(rec.text).length) {
            toast(t("blank_required"), "err");
            return false;
          }
          const Q = window.ApexQuality;
          if (Q) {
            const v2 = Q.validateExamQuestion({ ...rec, topic: rec.subjectId || "general" }, { requireExplanation: false });
            if (!v2.valid) {
              toast(v2.errors.map((e) => e.message).join(" \xB7 "), "err");
              return false;
            }
          }
          if (q) await db.put("questions", { ...rec, updated: Date.now() });
          else await db.create("questions", rec, "q");
          toast(t("saved"), "ok");
          draw();
        } }]
      });
    }
    const IMPORT_TYPE = { mcq: "mcq", "\u0627\u062E\u062A\u064A\u0627\u0631": "mcq", tf: "tf", "\u0635\u062D": "tf", short: "short", "\u0642\u0635\u064A\u0631": "short", blank: "blank", "\u0641\u0631\u0627\u063A": "blank" };
    const IMPORT_DIFF = { easy: "easy", medium: "medium", hard: "hard", "\u0633\u0647\u0644": "easy", "\u0645\u062A\u0648\u0633\u0637": "medium", "\u0635\u0639\u0628": "hard" };
    const TRUE_WORDS = ["\u0635\u062D", "\u0635", "true", "yes", "1", "\u0646\u0639\u0645", "\u2713"];
    const FALSE_WORDS = ["\u062E\u0637\u0623", "\u062E", "false", "no", "0", "\u0644\u0627", "\u2717"];
    const QUESTIONS_TEMPLATE = [
      "# \u0642\u0627\u0644\u0628 \u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0627\u0644\u0623\u0633\u0626\u0644\u0629 - APEX 27",
      "# \u0627\u0641\u0635\u0644 \u0627\u0644\u0623\u0639\u0645\u062F\u0629 \u0628\u0627\u0644\u0631\u0645\u0632 |   \u060C \u0633\u0637\u0631 \u0644\u0643\u0644 \u0633\u0624\u0627\u0644 \u060C \u0648\u0627\u0644\u0623\u0633\u0637\u0631 \u0627\u0644\u062A\u064A \u062A\u0628\u062F\u0623 \u0628\u0640 # \u062A\u064F\u062A\u062C\u0627\u0647\u0644",
      "#",
      "# \u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0646 \u0645\u062A\u0639\u062F\u062F:  mcq|\u0627\u0644\u0633\u0624\u0627\u0644|\u062E\u064A\u0627\u06311|\u062E\u064A\u0627\u06312|\u062E\u064A\u0627\u06313|\u062E\u064A\u0627\u06314|\u0631\u0642\u0645 \u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629 1-4|\u0627\u0644\u0634\u0631\u062D|\u0627\u0644\u0635\u0639\u0648\u0628\u0629",
      "mcq|\u0645\u0627 \u0648\u062D\u062F\u0629 \u0642\u064A\u0627\u0633 \u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0627\u062F\u0629 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u062F\u0648\u0644\u064A\u061F|\u063A\u0631\u0627\u0645|\u0645\u0648\u0644|\u0644\u062A\u0631|\u0645\u0644\u0644\u064A\u0645\u062A\u0631|2|\u0627\u0644\u0645\u0648\u0644 \u0648\u062D\u062F\u0629 \u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0627\u062F\u0629|easy",
      "#",
      "# \u0635\u062D \u0623\u0648 \u062E\u0637\u0623:  tf|\u0627\u0644\u0639\u0628\u0627\u0631\u0629|\u0635\u062D \u0623\u0648 \u062E\u0637\u0623|\u0627\u0644\u0634\u0631\u062D|\u0627\u0644\u0635\u0639\u0648\u0628\u0629",
      "tf|\u0627\u0644\u0645\u0627\u0621 \u064A\u063A\u0644\u064A \u0639\u0646\u062F 100 \u062F\u0631\u062C\u0629 \u0645\u0626\u0648\u064A\u0629 \u062A\u062D\u062A \u0627\u0644\u0636\u063A\u0637 \u0627\u0644\u062C\u0648\u064A \u0627\u0644\u0645\u0639\u062A\u0627\u062F|\u0635\u062D|\u0627\u0644\u063A\u0644\u064A\u0627\u0646 \u0639\u0646\u062F 100 \u062F\u0631\u062C\u0629 \u0641\u064A \u0627\u0644\u0636\u063A\u0637 \u0627\u0644\u062C\u0648\u064A|easy",
      "#",
      "# \u0625\u062C\u0627\u0628\u0629 \u0642\u0635\u064A\u0631\u0629:  short|\u0627\u0644\u0633\u0624\u0627\u0644|\u0625\u062C\u0627\u0628\u0629 \u0645\u0642\u0628\u0648\u0644\u0629;\u0628\u062F\u064A\u0644\u0629|\u0627\u0644\u0634\u0631\u062D|\u0627\u0644\u0635\u0639\u0648\u0628\u0629   (\u0627\u0641\u0635\u0644 \u0627\u0644\u0628\u062F\u0627\u0626\u0644 \u0628\u0640 ;)",
      "short|\u0645\u0627 \u0627\u0633\u0645 \u0623\u0643\u0628\u0631 \u0639\u0636\u0648 \u0641\u064A \u062C\u0633\u0645 \u0627\u0644\u0625\u0646\u0633\u0627\u0646\u061F|\u0627\u0644\u062C\u0644\u062F;\u0627\u0644\u062C\u0644\u062F\u0629|\u0627\u0644\u062C\u0644\u062F \u0647\u0648 \u0623\u0643\u0628\u0631 \u0639\u0636\u0648 \u0641\u064A \u0627\u0644\u062C\u0633\u0645|medium",
      "#",
      "# \u0645\u0644\u0621 \u0627\u0644\u0641\u0631\u0627\u063A:  blank|\u0627\u0644\u062C\u0645\u0644\u0629 \u0645\u0639 \u0627\u0644\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u062E\u0641\u064A\u0629 \u0628\u064A\u0646 [[ ]]|\u0627\u0644\u0634\u0631\u062D|\u0627\u0644\u0635\u0639\u0648\u0628\u0629",
      "blank|\u064A\u062A\u0643\u0648\u0646 \u0627\u0644\u062F\u0645 \u0645\u0646 [[\u0627\u0644\u0628\u0644\u0627\u0632\u0645\u0627]] \u0648\u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u062F\u0645.|\u0627\u0644\u0628\u0644\u0627\u0632\u0645\u0627 \u0647\u064A \u0627\u0644\u062C\u0632\u0621 \u0627\u0644\u0633\u0627\u0626\u0644 \u0645\u0646 \u0627\u0644\u062F\u0645|medium",
      ""
    ].join("\n");
    const QUESTIONS_FORMAT_HELP = [
      "\u0643\u0644 \u0633\u0637\u0631 = \u0633\u0624\u0627\u0644 \u0648\u0627\u062D\u062F. \u0627\u0644\u0623\u0639\u0645\u062F\u0629 \u0645\u0641\u0635\u0648\u0644\u0629 \u0628\u0627\u0644\u0631\u0645\u0632 |",
      "",
      "mcq|\u0627\u0644\u0633\u0624\u0627\u0644|\u062E\u064A\u0627\u06311|\u062E\u064A\u0627\u06312|\u062E\u064A\u0627\u06313|\u062E\u064A\u0627\u06314|\u0631\u0642\u0645 \u0627\u0644\u0635\u062D\u064A\u062D 1-4|\u0627\u0644\u0634\u0631\u062D|\u0627\u0644\u0635\u0639\u0648\u0628\u0629",
      "tf|\u0627\u0644\u0639\u0628\u0627\u0631\u0629|\u0635\u062D \u0623\u0648 \u062E\u0637\u0623|\u0627\u0644\u0634\u0631\u062D|\u0627\u0644\u0635\u0639\u0648\u0628\u0629",
      "short|\u0627\u0644\u0633\u0624\u0627\u0644|\u0625\u062C\u0627\u0628\u0629;\u0628\u062F\u064A\u0644\u0629|\u0627\u0644\u0634\u0631\u062D|\u0627\u0644\u0635\u0639\u0648\u0628\u0629",
      "blank|\u062C\u0645\u0644\u0629 \u0641\u064A\u0647\u0627 [[\u0627\u0644\u0643\u0644\u0645\u0629]] \u0627\u0644\u0645\u062E\u0641\u064A\u0629|\u0627\u0644\u0634\u0631\u062D|\u0627\u0644\u0635\u0639\u0648\u0628\u0629",
      "",
      "\u0627\u0644\u0634\u0631\u062D \u0648\u0627\u0644\u0635\u0639\u0648\u0628\u0629 \u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0627\u0646 (easy / medium / hard \u0623\u0648 \u0633\u0647\u0644 / \u0645\u062A\u0648\u0633\u0637 / \u0635\u0639\u0628).",
      "\u0627\u0644\u0623\u0633\u0637\u0631 \u0627\u0644\u062A\u064A \u062A\u0628\u062F\u0623 \u0628\u0640 # \u062A\u064F\u062A\u062C\u0627\u0647\u0644."
    ].join("\n");
    function parseQuestionsTxt(raw) {
      const items = [], errors = [];
      String(raw || "").replace(/^\uFEFF/, "").split(/\r?\n/).forEach((line, i) => {
        const ln = i + 1, s = line.trim();
        if (!s || s.startsWith("#")) return;
        const fail = (msg) => errors.push({ ln, msg });
        const f = (s.includes("|") ? s.split("|") : s.split("	")).map((x) => x.trim());
        const type = IMPORT_TYPE[(f[0] || "").toLowerCase()];
        if (!type) return fail(`\u0646\u0648\u0639 \u0627\u0644\u0633\u0624\u0627\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641 "${f[0]}"`);
        const text = f[1] || "";
        if (!text) return fail("\u0646\u0635 \u0627\u0644\u0633\u0624\u0627\u0644 \u0641\u0627\u0631\u063A");
        const diff = IMPORT_DIFF[(f[type === "mcq" ? 8 : type === "tf" || type === "short" ? 4 : 3] || "").toLowerCase()] || "medium";
        if (type === "mcq") {
          const opts = f.slice(2, 6);
          const pairs = opts.map((o, k) => ({ o, k })).filter((x) => x.o);
          const no = Number(f[6]);
          if (pairs.length < 2) return fail("\u064A\u0644\u0632\u0645 \u062E\u064A\u0627\u0631\u0627\u0646 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644");
          if (!Number.isInteger(no) || no < 1 || no > 4 || !opts[no - 1]) return fail("\u0631\u0642\u0645 \u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629 (1-4) \u064A\u062C\u0628 \u0623\u0646 \u064A\u0634\u064A\u0631 \u0625\u0644\u0649 \u062E\u064A\u0627\u0631 \u063A\u064A\u0631 \u0641\u0627\u0631\u063A");
          items.push({ type, text, options: pairs.map((x) => x.o), correct: pairs.findIndex((x) => x.k === no - 1), explanation: f[7] || "", difficulty: diff });
        } else if (type === "tf") {
          const v = (f[2] || "").toLowerCase();
          if (TRUE_WORDS.includes(v)) items.push({ type, text, correct: true, explanation: f[3] || "", difficulty: diff });
          else if (FALSE_WORDS.includes(v)) items.push({ type, text, correct: false, explanation: f[3] || "", difficulty: diff });
          else fail("\u0642\u064A\u0645\u0629 \u0635\u062D/\u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u0641\u0647\u0648\u0645\u0629");
        } else if (type === "short") {
          const answers = (f[2] || "").split(";").map((x) => x.trim()).filter(Boolean);
          if (!answers.length) return fail("\u064A\u0644\u0632\u0645 \u0625\u062C\u0627\u0628\u0629 \u0645\u0642\u0628\u0648\u0644\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644");
          items.push({ type, text, answers, explanation: f[3] || "", difficulty: diff });
        } else {
          if (!/\[\[[^\]]+\]\]/.test(text)) return fail("\u0646\u0635 \u0627\u0644\u0641\u0631\u0627\u063A \u064A\u062C\u0628 \u0623\u0646 \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 [[\u0627\u0644\u0643\u0644\u0645\u0629]]");
          items.push({ type, text, explanation: f[2] || "", difficulty: diff });
        }
      });
      return { items, errors };
    }
    async function importQuestionsTxt(onDone) {
      const ar = getLang() === "ar";
      const L2 = (a, e) => ar ? a : e;
      const subjects = await listSubjects();
      let parsed = { items: [], errors: [] };
      const ta = h("textarea", { rows: 8, placeholder: L2("\u0627\u0644\u0635\u0642 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0647\u0646\u0627\u060C \u0633\u0637\u0631 \u0644\u0643\u0644 \u0633\u0624\u0627\u0644", "Paste questions here, one per line"), style: { direction: "ltr", textAlign: "left", fontFamily: "monospace", fontSize: ".85rem", width: "100%" } });
      const pv = h("div", { class: "small", style: { maxHeight: "170px", overflowY: "auto", marginTop: "8px" } });
      const subj = h("select", null, h("option", { value: "" }, t("none")), subjects.map((s) => h("option", { value: s.id }, s.name)));
      const preview = () => {
        parsed = parseQuestionsTxt(ta.value);
        const Q = window.ApexQuality;
        if (Q && parsed.items.length) {
          const v = Q.validateExamQuestions(parsed.items, { requireExplanation: false, requireTopic: false });
          v.rejected.forEach((r) => parsed.errors.push({ ln: "?", msg: r.errors.map((e) => e.message).join("; ") }));
          parsed.items = v.accepted;
        }
        pv.textContent = "";
        pv.append(h(
          "div",
          { class: "row wrap" },
          h("b", { style: { color: "#16a34a" } }, L2(`\u0635\u0627\u0644\u062D: ${parsed.items.length}`, `Valid: ${parsed.items.length}`)),
          h("span", { class: "muted" }, L2(`\u0623\u062E\u0637\u0627\u0621: ${parsed.errors.length}`, `Errors: ${parsed.errors.length}`))
        ));
        parsed.errors.slice(0, 12).forEach((e) => pv.append(h("div", { style: { color: "#dc2626" } }, L2(`\u0633\u0637\u0631 ${e.ln}: ${e.msg}`, `Line ${e.ln}: ${e.msg}`))));
        if (parsed.errors.length > 12) pv.append(h("div", { class: "muted" }, "\u2026"));
      };
      ta.addEventListener("input", preview);
      const file = h("input", { type: "file", accept: ".txt,text/plain", onchange: async (e) => {
        var _a;
        const f = (_a = e.target.files) == null ? void 0 : _a[0];
        if (f) {
          ta.value = await f.text();
          preview();
        }
      } });
      const template = h("button", { class: "btn ghost small", type: "button", onclick: () => download(new Blob([QUESTIONS_TEMPLATE], { type: "text/plain;charset=utf-8" }), "apex27-questions-template.txt"), html: icon("download") + `<span>${L2("\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0642\u0627\u0644\u0628", "Download template")}</span>` });
      const docsT = (await db.getAll("documents")).filter((d) => d.kind !== "note");
      const docSelT = h("select", null, h("option", { value: "" }, L2("\u0643\u0644 \u0627\u0644\u0645\u0635\u0627\u062F\u0631", "All sources")), apexSrcOptions(docsT));
      modal({
        title: L2("\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0623\u0633\u0626\u0644\u0629 \u0645\u0646 \u0645\u0644\u0641 TXT", "Import questions from TXT"),
        wide: true,
        body: h(
          "div",
          null,
          h(
            "details",
            { class: "mb" },
            h("summary", null, L2("\u0637\u0631\u064A\u0642\u0629 \u0627\u0644\u0643\u062A\u0627\u0628\u0629 (\u0627\u0636\u063A\u0637 \u0644\u0644\u0639\u0631\u0636)", "Format (tap to show)")),
            h("pre", { style: { whiteSpace: "pre-wrap", fontSize: ".8rem", direction: "ltr", textAlign: "left" } }, QUESTIONS_FORMAT_HELP)
          ),
          h("div", { class: "row wrap mb" }, template, file),
          h("div", { class: "field" }, h("label", null, t("subject")), subj),
          h("div", { class: "field" }, h("label", null, L2("\u0627\u0644\u0645\u0635\u062F\u0631 (\u0627\u0644\u0634\u064A\u062A)", "Source (sheet)")), docSelT),
          h("div", { class: "field" }, h("label", null, L2("\u0627\u0644\u0623\u0633\u0626\u0644\u0629", "Questions")), ta),
          pv
        ),
        actions: [
          { label: t("cancel"), kind: "ghost" },
          { label: L2("\u0627\u0633\u062A\u064A\u0631\u0627\u062F", "Import"), onClick: async () => {
            preview();
            if (!parsed.items.length) {
              toast(L2("\u0644\u0627 \u062A\u0648\u062C\u062F \u0623\u0633\u0626\u0644\u0629 \u0635\u0627\u0644\u062D\u0629 \u0644\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F", "No valid questions to import"), "err");
              return false;
            }
            for (const q of parsed.items) await db.create("questions", { ...q, subjectId: subj.value || null, sourceDocId: docSelT.value || null, source: "txt" }, "q");
            toast(L2(`\u062A\u0645 \u0627\u0633\u062A\u064A\u0631\u0627\u062F ${parsed.items.length} \u0633\u0624\u0627\u0644`, `Imported ${parsed.items.length} questions`), "ok");
            if (onDone) onDone();
          } }
        ]
      });
    }
    async function examEditor(e) {
      const [subjects, questions] = await Promise.all([listSubjects(), db.getAll("questions")]);
      const v = { title: "", subjectId: "", mode: "random", count: 10, difficulty: "any", minutes: 20, questionIds: [], shuffleOptions: true, ...e || {} };
      const picked = new Set(v.questionIds);
      const docsAll = await db.getAll("documents");
      const f = {};
      const mk = (k, el) => f[k] = el;
      const list = h("div", { style: { maxHeight: "260px", overflowY: "auto" } });
      const drawList = () => {
        list.textContent = "";
        const sid = f.subjectId.value;
        const did = f.documentId ? f.documentId.value : "";
        const qs = questions.filter((q) => (!sid || q.subjectId === sid) && (!did || q.sourceDocId === did));
        if (!qs.length) list.append(h("p", { class: "muted" }, t("no_questions")));
        qs.forEach((q) => list.append(h("label", { class: "list-item" }, h("input", { type: "checkbox", checked: picked.has(q.id), onchange: (ev) => ev.target.checked ? picked.add(q.id) : picked.delete(q.id) }), h("span", { class: "grow ellipsis" }, q.type === "blank" ? blankPrompt(q.text) : q.text), h("span", { class: "chip" }, typeLabel(q.type)))));
      };
      const manual = h("div");
      const rnd = h("div");
      const upd = () => {
        manual.classList.toggle("hidden", f.mode.value !== "manual");
        rnd.classList.toggle("hidden", f.mode.value !== "random");
        if (f.mode.value === "manual") drawList();
      };
      rnd.append(h("div", { class: "grid cols-2" }, h("div", { class: "field" }, h("label", null, t("question_count")), mk("count", h("input", { type: "number", min: 1, max: 200, value: v.count }))), h("div", { class: "field" }, h("label", null, t("difficulty")), mk("difficulty", h("select", null, ["any", ...DIFFS].map((d) => h("option", { value: d, selected: d === v.difficulty }, t("diff_" + d))))))));
      manual.append(list);
      const body2 = h("div", null, h("div", { class: "field" }, h("label", null, t("title")), mk("title", h("input", { value: v.title }))), h("div", { class: "grid cols-3" }, h("div", { class: "field" }, h("label", null, t("subject")), mk("subjectId", h("select", { onchange: () => {
        picked.clear();
        upd();
      } }, h("option", { value: "" }, t("all_subjects")), subjects.map((s) => h("option", { value: s.id, selected: s.id === v.subjectId }, s.name))))), h("div", { class: "field" }, h("label", null, L("\u0627\u0644\u0645\u0635\u062F\u0631 (\u0627\u0644\u0634\u064A\u062A)", "Source (sheet)")), mk("documentId", h("select", null, h("option", { value: "" }, L("\u0643\u0644 \u0627\u0644\u0645\u0635\u0627\u062F\u0631", "All sources")), docsAll.filter((d) => d.kind !== "note").map((d) => h("option", { value: d.id, selected: d.id === v.documentId }, d.name))))), h("div", { class: "field" }, h("label", null, t("selection")), mk("mode", h("select", { onchange: upd }, [["random", t("mode_random")], ["manual", t("mode_manual")]].map(([a, b]) => h("option", { value: a, selected: a === v.mode }, b))))), h("div", { class: "field" }, h("label", null, t("time_limit_min")), mk("minutes", h("input", { type: "number", min: 0, value: v.minutes, placeholder: t("no_limit") })))), rnd, manual);
      modal({ title: e ? t("edit_exam") : t("create_exam"), wide: true, body: body2, actions: [{ label: t("cancel"), kind: "ghost" }, { label: t("save"), onClick: async () => {
        const title = f.title.value.trim();
        if (!title) {
          toast(t("field_required", { f: t("title") }), "err");
          return false;
        }
        const rec = { ...e || {}, title, subjectId: f.subjectId.value || null, documentId: f.documentId.value || null, mode: f.mode.value, count: Math.max(1, Number(f.count.value) || 10), difficulty: f.difficulty.value, minutes: Math.max(0, Number(f.minutes.value) || 0), questionIds: f.mode.value === "manual" ? [...picked] : [] };
        if (rec.mode === "manual" && !rec.questionIds.length) {
          toast(t("pick_questions"), "err");
          return false;
        }
        if (e) await db.put("exams", { ...rec, updated: Date.now() });
        else await db.create("exams", rec, "exam");
        toast(t("saved"), "ok");
        draw();
      } }] });
      upd();
    }
    await draw();
  }
  async function takeExam(root, id) {
    const exam = await db.get("exams", id);
    if (!exam) {
      root.append(emptyState(t("not_found"), "empty-generic"));
      return;
    }
    const bank = await db.getAll("questions");
    const SKEY = "apex.exam.session.v1:" + exam.id;
    const saveSession = () => {
      try {
        localStorage.setItem(SKEY, serializeSession(session));
      } catch (e) {
      }
    };
    const clearSession = () => {
      try {
        localStorage.removeItem(SKEY);
      } catch (e) {
      }
    };
    let restored = null, restoredExpired = false;
    try {
      const r = restoreSession(localStorage.getItem(SKEY), Date.now());
      restored = r.state;
      restoredExpired = r.expired;
    } catch (e) {
    }
    if (!restored) {
      try {
        const dk = "apex-exam-draft:" + exam.id;
        const draft = JSON.parse(localStorage.getItem(dk) || "null");
        if (draft && Array.isArray(draft.qs) && draft.qs.length && Date.now() - (draft.savedAt || 0) < 7 * 864e5) {
          const startedAt = draft.startedAt || Date.now();
          restored = { v: 1, examId: exam.id, qids: draft.qs.map((q) => q.id), orders: draft.qs.map((q) => Array.isArray(q._order) ? q._order : null), answers: draft.answers || {}, flags: draft.flagged || [], idx: draft.idx || 0, startedAt, endAt: (exam.minutes || 0) > 0 ? startedAt + exam.minutes * 6e4 : null, submitting: false, done: false };
          restoredExpired = restored.endAt != null && Date.now() >= restored.endAt;
          localStorage.removeItem(dk);
        }
      } catch (e) {
      }
    }
    let qs;
    if (restored) {
      const byId = new Map(bank.map((q) => [q.id, q]));
      qs = restored.qids.map((qid, i) => {
        const q = byId.get(qid);
        return q ? restored.orders[i] ? { ...q, _order: restored.orders[i] } : q : null;
      }).filter(Boolean);
      if (!qs.length) {
        restored = null;
        clearSession();
      }
    }
    if (!restored) {
      qs = exam.mode === "manual" ? exam.questionIds.map((qid) => bank.find((q) => q.id === qid)).filter(Boolean) : pickQuestions(exam.documentId ? bank.filter((q) => q.sourceDocId === exam.documentId) : bank, { count: exam.count, difficulty: exam.difficulty, subjectId: exam.subjectId });
      const Q = window.ApexQuality;
      if (Q && qs.length) {
        const v = Q.validateExamQuestions(qs, { requireExplanation: false, requireTopic: false });
        if (v.rejected.length) toast(getLang() === "ar" ? `\u062A\u0645 \u0627\u0633\u062A\u0628\u0639\u0627\u062F ${v.rejected.length} \u0633\u0624\u0627\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646` : `${v.rejected.length} invalid question(s) were excluded from this exam`, "err");
        qs = v.accepted;
      }
      const undoc = qs.filter((q) => !documented(q));
      if (undoc.length) {
        toast(getLang() === "ar" ? `\u062A\u0645 \u0627\u0633\u062A\u0628\u0639\u0627\u062F ${undoc.length} \u0633\u0624\u0627\u0644 \u0628\u0644\u0627 \u0645\u0635\u062F\u0631 \u0623\u0648 \u0634\u0631\u062D \u0645\u0648\u062B\u0642` : `${undoc.length} question(s) without a source or explanation were excluded`, "err");
        qs = qs.filter((q) => documented(q));
      }
      qs = qs.map((q) => q.type === "mcq" ? { ...q, _order: shuffle(q.options.map((_, i) => i)) } : q);
    }
    if (!qs.length) {
      root.append(emptyState(t("no_questions"), "empty-generic", h("button", { class: "btn", onclick: () => go("exams") }, t("back"))));
      return;
    }
    const session = restored || createSession({ examId: exam.id, qs, minutes: exam.minutes || 0, now: Date.now() });
    const answers = session.answers;
    const flagged = new Set(session.flags);
    let idx = Math.min(session.idx || 0, qs.length - 1);
    const t0 = session.startedAt;
    let timerId = null;
    const sync = () => {
      session.answers = answers;
      session.flags = [...flagged];
      session.idx = idx;
      saveSession();
    };
    if (restored && !restoredExpired) toast(getLang() === "ar" ? `\u0627\u0633\u062A\u064F\u0624\u0646\u0641 \u0627\u0645\u062A\u062D\u0627\u0646\u0643 \u0627\u0644\u0645\u062D\u0641\u0648\u0638: ${Object.keys(answers).length} \u0625\u062C\u0627\u0628\u0629 \u0645\u062D\u0641\u0648\u0638\u0629` : `Resumed your saved exam: ${Object.keys(answers).length} answer(s) kept`, "ok");
    const stage = h("div");
    const timerEl = h("span", { class: "timer" });
    const nav = h("div", { class: "qnum", role: "navigation", "aria-label": getLang() === "ar" ? "\u0627\u0644\u062A\u0646\u0642\u0644 \u0628\u064A\u0646 \u0627\u0644\u0623\u0633\u0626\u0644\u0629" : "Question navigation" });
    const progFill = h("i", { style: { width: "0%" } });
    const progLbl = h("span", { class: "small muted" });
    root.append(h("div", { class: "ds-exam-bar" }, h("div", { class: "row wrap" }, h("div", { class: "grow" }, h("h2", null, exam.title), progLbl), session.endAt ? h("div", { class: "row", html: icon("clock") + " " }, timerEl) : null), h("div", { class: "progress mt-s", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(qs.length) }, progFill)), stage);
    const answered = (q) => {
      const a = answers[q.id];
      return Array.isArray(a) ? a.some((x) => x && String(x).trim()) : a !== void 0 && a !== null && String(a).trim() !== "";
    };
    function draw() {
      const q = qs[idx];
      stage.textContent = "";
      nav.textContent = "";
      const doneN = qs.filter((x) => answered(x)).length;
      progFill.style.width = `${Math.round(100 * doneN / qs.length)}%`;
      progLbl.textContent = (getLang() === "ar" ? `\u0623\u062C\u0628\u062A \u0639\u0646 ${doneN} \u0645\u0646 ${qs.length}` : `Answered ${doneN} of ${qs.length}`) + (flagged.size ? getLang() === "ar" ? ` \xB7 \u0645\u0639\u0644\u0651\u0645\u0629 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629: ${flagged.size}` : ` \xB7 marked: ${flagged.size}` : "");
      qs.forEach((x, i) => nav.append(h("button", { class: (i === idx ? "cur " : "") + (answered(x) ? "ans " : "") + (flagged.has(x.id) ? "flagged" : ""), "aria-label": (getLang() === "ar" ? "\u0627\u0644\u0633\u0624\u0627\u0644 " : "Question ") + (i + 1) + (answered(x) ? getLang() === "ar" ? " \u2014 \u062A\u0645\u062A \u0627\u0644\u0625\u062C\u0627\u0628\u0629" : " \u2014 answered" : "") + (flagged.has(x.id) ? getLang() === "ar" ? " \u2014 \u0645\u0639\u0644\u0651\u0645 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629" : " \u2014 marked for review" : ""), "aria-current": i === idx ? "true" : null, title: flagged.has(x.id) ? getLang() === "ar" ? "\u0645\u0639\u0644\u0651\u0645 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629" : "Marked for review" : "", onclick: () => {
        idx = i;
        sync();
        draw();
      } }, i + 1)));
      const card = h("div", { class: "card" }, h("div", { class: "row mb" }, h("span", { class: "chip" }, `${idx + 1}/${qs.length}`), h("span", { class: "chip" }, typeLabel(q.type)), h("span", { class: "chip" }, t("diff_" + q.difficulty))));
      if (q.type === "blank") {
        const parts = q.text.split(/\[\[[\s\S]*?\]\]/);
        const n = blanksOf(q.text).length;
        const line = h("div", { class: "selectable", style: { fontSize: "1.25rem", lineHeight: "2.4" }, dir: "auto" });
        answers[q.id] = Array.isArray(answers[q.id]) ? answers[q.id] : Array(n).fill("");
        parts.forEach((p, i) => {
          line.append(p);
          if (i < n) line.append(h("input", { style: { width: "150px", display: "inline-block", margin: "0 6px" }, value: answers[q.id][i] || "", oninput: (e) => {
            answers[q.id][i] = e.target.value;
            sync();
          } }));
        });
        card.append(line);
      } else {
        card.append(h("p", { class: "selectable", style: { fontSize: "1.25rem", marginBottom: "16px" }, dir: "auto" }, q.text));
        if (q.type === "mcq") q._order.forEach((oi) => card.append(h("button", { class: "q-opt" + (answers[q.id] === oi ? " sel" : ""), onclick: () => {
          answers[q.id] = oi;
          sync();
          draw();
        } }, h("span", null, q.options[oi]))));
        else if (q.type === "tf") [[true, t("true")], [false, t("false")]].forEach(([v, l]) => card.append(h("button", { class: "q-opt" + (answers[q.id] === v ? " sel" : ""), onclick: () => {
          answers[q.id] = v;
          sync();
          draw();
        } }, l)));
        else card.append(h("input", { value: answers[q.id] || "", placeholder: t("your_answer"), oninput: (e) => {
          answers[q.id] = e.target.value;
          sync();
        } }));
      }
      stage.append(card, h("div", { class: "ds-exam-nav" }, h("button", { class: "btn secondary", disabled: idx === 0, onclick: () => {
        idx--;
        sync();
        draw();
      } }, t("previous")), h("button", { class: "btn secondary", disabled: idx === qs.length - 1, onclick: () => {
        idx++;
        sync();
        draw();
      } }, t("next")), h("button", { class: flagged.has(q.id) ? "btn secondary" : "btn tertiary", "aria-pressed": String(flagged.has(q.id)), onclick: () => {
        flagged.has(q.id) ? flagged.delete(q.id) : flagged.add(q.id);
        sync();
        draw();
      }, html: icon("star") + `<span>${flagged.has(q.id) ? getLang() === "ar" ? "\u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0639\u0644\u0627\u0645\u0629" : "Unmark" : getLang() === "ar" ? "\u0639\u0644\u0651\u0645 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629" : "Mark for review"}</span>` }), h("span", { class: "grow" }), h("button", { class: "btn ok", "data-primary": "1", onclick: () => submit(false), html: icon("check") + `<span>${t("submit_exam")}</span>` })), h("div", { class: "mt" }, nav));
    }
    async function submit(auto) {
      if (!beginSubmit(session)) return;
      const un = qs.filter((q) => !answered(q)).length;
      if (!auto && !await confirmDialog(un ? t("confirm_submit", { n: un }) : getLang() === "ar" ? "\u0623\u062C\u0628\u062A \u0639\u0646 \u0643\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629. \u0647\u0644 \u062A\u0631\u064A\u062F \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0627\u0644\u0622\u0646\u061F" : "You answered every question. Submit the exam now?", { danger: false })) {
        cancelSubmit(session);
        return;
      }
      clearInterval(timerId);
      const r = scoreAttempt(qs, answers);
      let rec;
      try {
        rec = await db.create("attempts", { examId: exam.id, title: exam.title, subjectId: exam.subjectId || null, ts: Date.now(), durationMs: Date.now() - t0, score: r.score, total: r.total, detail: r.detail, snapshot: qs.map((q) => {
          const { _order, ...rest } = q;
          return rest;
        }), autoSubmitted: !!auto, flaggedQuestionIds: [...flagged] }, "att");
      } catch (e) {
        cancelSubmit(session);
        saveSession();
        toast(getLang() === "ar" ? "\u062A\u0639\u0630\u0651\u0631 \u062D\u0641\u0638 \u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u2014 \u0625\u062C\u0627\u0628\u0627\u062A\u0643 \u0645\u062D\u0641\u0648\u0638\u0629\u060C \u062D\u0627\u0648\u0644 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0645\u062C\u062F\u062F\u064B\u0627" : "Could not save the result \u2014 your answers are kept, please submit again", "err");
        return;
      }
      completeSubmit(session);
      clearSession();
      try {
        __r("js/services/academic-core.js").emit("EXAM_COMPLETED", { attemptId: rec.id, detail: r.detail, snapshot: rec.snapshot, ts: rec.ts });
      } catch (e) {
      }
      go(`exams/result/${rec.id}`);
    }
    if (session.endAt) {
      const tick = () => {
        const left = sessionLeftMs(session, Date.now());
        timerEl.textContent = `${String(Math.floor(left / 6e4)).padStart(2, "0")}:${String(Math.floor(left / 1e3) % 60).padStart(2, "0")}`;
        timerEl.style.color = left < 6e4 ? "var(--err)" : "";
        if (left <= 0) {
          toast(t("time_up"), "err");
          submit(true);
        }
      };
      tick();
      timerId = setInterval(tick, 500);
    }
    sync();
    draw();
    if (restoredExpired) {
      toast(getLang() === "ar" ? "\u0627\u0646\u062A\u0647\u0649 \u0648\u0642\u062A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0623\u062B\u0646\u0627\u0621 \u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u2014 \u0633\u064F\u0644\u0651\u0645\u062A \u0625\u062C\u0627\u0628\u0627\u062A\u0643 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629" : "Exam time ended while the app was closed \u2014 your saved answers were submitted", "err");
      submit(true);
    }
    return () => clearInterval(timerId);
  }
  function analysisSnippetPatch(an, a, ar) {
    const mine = new Set(a.snapshot.map((q) => String(q.id)));
    const hard = an.hardest.filter((x) => mine.has(String(x.qid)) && x.pValue != null).slice(0, 5);
    const weak = an.weakTopics.filter((x) => x.sufficient && x.accuracy < 0.7).slice(0, 3);
    return { hard, weak };
  }
  async function resultView(root, id) {
    var _a;
    const a = await db.get("attempts", id);
    if (!a) {
      root.append(emptyState(t("not_found"), "empty-generic"));
      return;
    }
    const pct = a.total ? Math.round(100 * a.score / a.total) : 0;
    let only = false;
    const list = h("div");
    const show = () => {
      list.textContent = "";
      a.snapshot.forEach((q, i) => {
        const d = a.detail.find((x) => x.qid === q.id);
        const ok = d == null ? void 0 : d.correct;
        if (only && ok) return;
        const card = h("div", { class: "card mb" }, h("div", { class: "row mb" }, h("span", { class: "chip" }, `#${i + 1}`), h("span", { class: "chip " + (ok ? "ok" : (d == null ? void 0 : d.points) > 0 ? "warn" : "err") }, ok ? t("correct") : (d == null ? void 0 : d.points) > 0 ? t("partial") : t("wrong"))), h("p", { class: "bold mb", dir: "auto" }, q.type === "blank" ? blankPrompt(q.text) : q.text));
        const you = d == null ? void 0 : d.answer;
        const fmt = (x) => Array.isArray(x) ? x.join(" | ") : x === null || x === void 0 || x === "" ? t("no_answer") : x;
        if (q.type === "mcq") q.options.forEach((o, oi) => card.append(h("div", { class: "q-opt " + (oi === q.correct ? "right" : oi === you ? "wrong" : "") }, o, oi === you ? h("span", { class: "chip", style: { marginInlineStart: "auto" } }, t("your_answer")) : null)));
        else if (q.type === "tf") card.append(h("p", null, `${t("your_answer")}: `, h("b", null, you === null || you === void 0 ? t("no_answer") : you ? t("true") : t("false"))), h("p", null, `${t("correct_answer")}: `, h("b", null, q.correct ? t("true") : t("false"))));
        else if (q.type === "short") card.append(h("p", null, `${t("your_answer")}: `, h("b", null, fmt(you))), h("p", null, `${t("correct_answer")}: `, h("b", null, (q.answers || []).join(" | "))));
        else card.append(h("p", null, `${t("your_answer")}: `, h("b", null, fmt(you))), h("p", null, `${t("correct_answer")}: `, h("b", null, blanksOf(q.text).map((x) => x[0]).join(" | "))));
        if (q.explanation) card.append(h("div", { class: "banner mt-s" }, q.explanation));
        if (!ok && q.sourceDocId) card.append(h("button", { class: "btn secondary sm mt-s", type: "button", onclick: () => go(`library/doc/${encodeURIComponent(q.sourceDocId)}${q.sourcePage ? `?page=${q.sourcePage}` : ""}`), html: icon("book-open") + `<span>${q.sourcePage ? getLang() === "ar" ? `\u0627\u0641\u062A\u062D \u0635\u0641\u062D\u0629 \u0627\u0644\u0645\u0635\u062F\u0631 ${q.sourcePage}` : `Open source page ${q.sourcePage}` : getLang() === "ar" ? "\u0627\u0641\u062A\u062D \u0627\u0644\u0645\u0633\u062A\u0646\u062F \u0627\u0644\u0623\u0635\u0644\u064A" : "Open source document"}</span>` }));
        list.append(card);
      });
      if (!list.children.length) list.append(emptyState(t("all_correct"), "empty-generic"));
    };
    let analysisCard = null;
    try {
      const Q = window.ApexQuality;
      if (Q) {
        const ar = getLang() === "ar";
        const allAttempts = await db.getAll("attempts");
        const an = Q.itemAnalysis(allAttempts.length ? allAttempts : [a]);
        const { hard, weak } = analysisSnippetPatch(an, a, ar);
        if (hard.length || weak.length) {
          analysisCard = h(
            "div",
            { class: "card mb" },
            h("h3", { class: "mb" }, ar ? "\u062A\u062D\u0644\u064A\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629" : "Item analysis"),
            weak.length ? h("div", { class: "mb" }, h("b", null, ar ? "\u0645\u0648\u0627\u0636\u064A\u0639 \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629: " : "Topics to review: "), weak.map((w) => h("span", { class: "chip err", style: { marginInlineEnd: "6px" } }, `${w.topic} \xB7 ${Math.round(w.accuracy * 100)}%`))) : null,
            hard.length ? h("div", null, h("b", null, ar ? "\u0623\u0635\u0639\u0628 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 (\u062D\u0633\u0628 \u0645\u062D\u0627\u0648\u0644\u0627\u062A\u0643):" : "Hardest questions (from your attempts):"), hard.map((x) => {
              const q = a.snapshot.find((s) => String(s.id) === String(x.qid));
              return h("div", { class: "small mt-s", dir: "auto" }, `${q ? (q.type === "blank" ? blankPrompt(q.text) : q.text).slice(0, 90) : x.qid} \u2014 ${ar ? "\u0646\u0633\u0628\u0629 \u0627\u0644\u0635\u0648\u0627\u0628" : "correct"} ${Math.round(x.pValue * 100)}% \xB7 n=${x.n}${x.discrimination != null ? ` \xB7 ${ar ? "\u0627\u0644\u062A\u0645\u064A\u064A\u0632" : "discrimination"} ${x.discrimination}` : ar ? " \xB7 \u0627\u0644\u062A\u0645\u064A\u064A\u0632 \u064A\u062D\u062A\u0627\u062C \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0623\u0643\u062B\u0631" : " \xB7 discrimination needs more attempts"}`);
            })) : null,
            h("p", { class: "small muted mt-s" }, ar ? `\u0645\u0628\u0646\u064A \u0639\u0644\u0649 ${an.nAttempts} \u0645\u062D\u0627\u0648\u0644\u0629. \u0646\u0633\u0628\u0629 \u0627\u0644\u0635\u0648\u0627\u0628 \u0627\u0644\u0645\u0646\u062E\u0641\u0636\u0629 \u062A\u0639\u0646\u064A \u0633\u0624\u0627\u0644\u0627\u064B \u0623\u0635\u0639\u0628.` : `Based on ${an.nAttempts} attempt(s). A lower correct-rate means a harder question.`)
          );
        }
      }
    } catch (e) {
    }
    root.append(
      h("div", { class: "crumbs" }, h("button", { onclick: () => go("exams") }, t("nav_exams"))),
      pageHead(a.title || t("nav_exams"), new Date(a.ts).toLocaleString(getLang() === "ar" ? "ar-u-nu-latn" : "en-US")),
      h(
        "div",
        { class: "card mb row wrap" },
        h("div", { class: "ring", style: { "--p": pct } }, h("div", null, `${pct}%`)),
        h("div", { class: "stat grow" }, h("b", null, `${a.score} / ${a.total}`), h("span", null, `${t("time_taken")}: ${minutesToHM(a.durationMs / 6e4)}`), a.autoSubmitted ? h("span", { class: "chip warn" }, t("auto_submitted")) : null, ((_a = a.flaggedQuestionIds) == null ? void 0 : _a.length) ? h("span", { class: "chip warn" }, getLang() === "ar" ? `\u0645\u0639\u0644\u0651\u0645 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629: ${a.flaggedQuestionIds.length}` : `Marked: ${a.flaggedQuestionIds.length}`) : null),
        h("label", { class: "row" }, h("input", { type: "checkbox", onchange: (e) => {
          only = e.target.checked;
          show();
        } }), t("only_incorrect")),
        h("button", { class: "btn", onclick: () => go("exams"), html: icon("exam") + `<span>${t("back")}</span>` })
      ),
      analysisCard,
      list
    );
    show();
  }
};
__d["js/features/flashcards/card-editor.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "imageToDataUri", { enumerable: true, get: () => imageToDataUri });
  Object.defineProperty(exports, "openCardEditor", { enumerable: true, get: () => openCardEditor });
  Object.defineProperty(exports, "deckLabel", { enumerable: true, get: () => deckLabel });
  const db = __r("js/database/db.js");
  const { h, sanitizeHtml, pickFiles, uniq } = __r("js/services/utils.js");
  const { t } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { modal, toast, confirmDialog } = __r("js/components/ui.js");
  const { clozeNumbers, expandNote } = __r("js/services/cloze.js");
  const { newSchedule } = __r("js/services/srs.js");
  async function imageToDataUri(file, max = 1280) {
    const bmp = await createImageBitmap(file).catch(() => null);
    if (!bmp) {
      return new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
    }
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.85);
  }
  function richField(label, html = "", { rtl = true } = {}) {
    const ed = h("div", { class: "rich selectable", contenteditable: "true", dir: "auto", html: sanitizeHtml(html) });
    const cmd = (c, ic) => h("button", { type: "button", class: "btn small icon ghost", onmousedown: (e) => e.preventDefault(), onclick: () => {
      ed.focus();
      document.execCommand(c);
    }, html: icon(ic) });
    ed.addEventListener("paste", (e) => {
      e.preventDefault();
      const txt = (e.clipboardData || window.clipboardData).getData("text/plain");
      document.execCommand("insertText", false, txt);
    });
    const wrap = h("div", { class: "field" }, h("label", null, label), h("div", { class: "rtl-toolbar" }, cmd("bold", "bold"), cmd("italic", "italic"), cmd("underline", "underline"), cmd("insertUnorderedList", "ul")), ed);
    return { wrap, ed, get: () => sanitizeHtml(ed.innerHTML).replace(/^(<br>|\s)+$/, "") };
  }
  async function openCardEditor({ card = null, deckId = null, onDone = () => {
  } } = {}) {
    if (card && card.type === "occlusion") {
      if (window.ApexParity) return window.ApexParity.openOcclusionStudio({ editCard: card, onDone });
      toast("Image Occlusion editor is not loaded", "err");
      return;
    }
    const decks = (await db.getAll("decks")).sort((a, b) => a.name.localeCompare(b.name));
    if (!decks.length) {
      toast(t("create_deck_first"), "err");
      return;
    }
    const noteCards = card ? await db.byIndex("cards", "noteId", card.noteId) : [];
    const base = card || { type: "basic", fields: {}, tags: [], deckId: deckId || decks[0].id };
    let type = base.type;
    const f = base.fields || {};
    const typeSel = h("select", { disabled: !!card, onchange: (e) => {
      type = e.target.value;
      redraw();
    } }, ["basic", "reversed", "cloze", "image"].map((x) => h("option", { value: x, selected: x === type }, t("type_" + x))));
    const deckSel = h("select", null, decks.map((d) => h("option", { value: d.id, selected: d.id === base.deckId }, deckLabel(d, decks))));
    const tags = h("input", { value: (base.tags || []).join(" "), placeholder: t("tags_ph") });
    const fields = h("div");
    let rf = {};
    let imgUri = null;
    let more = [...f.more || []];
    const imgPreview = h("div");
    function redraw() {
      fields.textContent = "";
      rf = {};
      if (type === "cloze") {
        rf.cloze = richField(t("cloze_text"), f.cloze || f.front || "");
        const mk = h("button", { type: "button", class: "btn small secondary", onmousedown: (e) => e.preventDefault(), onclick: () => {
          const sel = window.getSelection();
          if (!sel.rangeCount || sel.isCollapsed || !rf.cloze.ed.contains(sel.anchorNode)) {
            toast(t("select_text_first"), "err");
            return;
          }
          const n = Math.max(0, ...clozeNumbers(rf.cloze.ed.textContent)) + 1;
          document.execCommand("insertText", false, `{{c${n}::${sel.toString()}}}`);
        }, html: icon("plus") + `<span>${t("make_cloze")}</span>` });
        fields.append(rf.cloze.wrap, h("div", { class: "mb" }, mk, h("span", { class: "small muted" }, " " + t("cloze_hint"))));
        rf.extra = richField(t("extra"), f.extra || "");
        fields.append(rf.extra.wrap);
      } else {
        rf.front = richField(t("front"), f.front || "");
        rf.back = richField(t("card_back"), f.back || "");
        rf.extra = richField(t("extra"), f.extra || "");
        fields.append(rf.front.wrap);
        if (type === "image") {
          const pick = h("button", { type: "button", class: "btn secondary small", onclick: async () => {
            const [file] = await pickFiles({ accept: "image/*" });
            if (!file) return;
            try {
              imgUri = await imageToDataUri(file);
              imgPreview.textContent = "";
              imgPreview.append(h("img", { src: imgUri, style: { maxWidth: "240px", borderRadius: "12px" }, alt: "" }));
            } catch (e) {
              toast(e.message, "err");
            }
          }, html: icon("image") + `<span>${t("choose_image")}</span>` });
          const existing = (f.front || "").match(/<img[^>]+src="(data:[^"]+)"/i);
          if (existing) {
            imgPreview.textContent = "";
            imgPreview.append(h("img", { src: existing[1], style: { maxWidth: "240px", borderRadius: "12px" }, alt: "" }));
          }
          fields.append(h("div", { class: "field" }, pick, imgPreview));
        }
        fields.append(rf.back.wrap, rf.extra.wrap);
      }
      const moreBox = h("div");
      const drawMore = () => {
        moreBox.textContent = "";
        more.forEach((m, i) => moreBox.append(h("div", { class: "row field" }, h("input", { value: m.name, placeholder: t("field_name"), style: { maxWidth: "35%" }, oninput: (e) => {
          m.name = e.target.value;
        } }), h("input", { value: m.value, placeholder: t("field_value"), oninput: (e) => {
          m.value = e.target.value;
        } }), h("button", { type: "button", class: "btn ghost small icon", onclick: () => {
          more.splice(i, 1);
          drawMore();
        }, html: icon("x") }))));
      };
      drawMore();
      if (type !== "cloze") fields.append(moreBox, h("button", { type: "button", class: "btn ghost small", onclick: () => {
        more.push({ name: "", value: "" });
        drawMore();
      }, html: icon("plus") + `<span>${t("add_field")}</span>` }));
    }
    redraw();
    const typeInBox = h("input", { type: "checkbox", checked: !!f.typeIn });
    const body = h(
      "div",
      null,
      h("div", { class: "grid cols-2" }, h("div", { class: "field" }, h("label", null, t("card_type")), typeSel), h("div", { class: "field" }, h("label", null, t("deck")), deckSel)),
      fields,
      h("div", { class: "field mt" }, h("label", null, t("tags")), tags),
      h("label", { class: "row mt-s" }, typeInBox, document.documentElement.lang === "ar" ? "\u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0642\u0628\u0644 \u0627\u0644\u0643\u0634\u0641 (\u062A\u0639\u0627\u062F\u0644 Anki)" : "Type the answer before reveal (Anki parity)")
    );
    const save = async (close, again) => {
      const get = (k) => rf[k] ? rf[k].get() : "";
      const nf = type === "cloze" ? { cloze: get("cloze"), extra: get("extra") } : { front: get("front"), back: get("back"), extra: get("extra") };
      if (typeInBox.checked) nf.typeIn = 1;
      if (type === "image" && imgUri && !/<img/i.test(nf.front)) nf.front = `<img src="${imgUri}">` + (nf.front || "");
      else if (type === "image" && imgUri) nf.front = nf.front.replace(/<img[^>]*>/i, `<img src="${imgUri}">`);
      if (type !== "cloze") {
        const mm = more.filter((m) => m.name.trim() || m.value.trim()).map((m) => ({ name: m.name.trim() || t("field"), value: sanitizeHtml(m.value) }));
        if (mm.length) nf.more = mm;
      }
      const textOnly = (s) => String(s || "").replace(/<[^>]*>/g, "").trim();
      if (type === "cloze") {
        if (!clozeNumbers(nf.cloze).length) {
          toast(t("cloze_required"), "err");
          return false;
        }
      } else if (!textOnly(nf.front) && !/<img/i.test(nf.front || "")) {
        toast(t("front_required"), "err");
        return false;
      } else if (type !== "image" && !textOnly(nf.back) && !/<img/i.test(nf.back || "")) {
        toast(t("back_required"), "err");
        return false;
      }
      const tagList = uniq(tags.value.split(/[\s,،]+/).filter(Boolean));
      const dId = deckSel.value;
      const now = Date.now();
      if (card) {
        const wantOrds = expandNote({ type, fields: nf }).map((x) => x.ord);
        const have = new Map(noteCards.map((c) => [c.ord, c]));
        const orphans = noteCards.filter((c) => !wantOrds.includes(c.ord));
        if (orphans.length && !await confirmDialog(t("confirm_cloze_orphans", { n: orphans.length }))) return false;
        for (const c of noteCards) {
          if (orphans.includes(c)) await db.remove("cards", c.id);
          else await db.put("cards", { ...c, fields: nf, tags: tagList, deckId: dId, updated: now });
        }
        for (const ord of wantOrds) if (!have.has(ord)) await db.create("cards", { deckId: dId, noteId: card.noteId, guid: card.guid, ord, type, fields: nf, tags: tagList, ...newSchedule(now) }, "card");
        toast(t("saved"), "ok");
      } else {
        const noteId = db.uid("note");
        const guid = db.uid("g").slice(2);
        for (const { ord } of expandNote({ type, fields: nf })) await db.create("cards", { deckId: dId, noteId, guid, ord, type: type === "image" ? "basic" : type, imageCard: type === "image" ? 1 : 0, fields: nf, tags: tagList, ...newSchedule(now) }, "card");
        toast(t("card_added"), "ok");
      }
      onDone();
      if (again) {
        Object.keys(rf).forEach((k) => {
          rf[k].ed.innerHTML = "";
        });
        imgUri = null;
        imgPreview.textContent = "";
        more = [];
        redraw();
        return false;
      }
    };
    const actions = [{ label: t("cancel"), kind: "ghost" }];
    if (!card) actions.push({ label: t("save_and_new"), kind: "secondary", keepOpen: true, onClick: (close) => save(close, true) });
    actions.push({ label: t("save"), onClick: (close) => save(close, false) });
    modal({ title: card ? t("edit_card") : t("add_card"), body, actions, wide: true });
  }
  const deckLabel = (d, all) => {
    const parts = [];
    let x = d;
    let g = 0;
    while (x && g++ < 10) {
      parts.unshift(x.name);
      x = x.parentId ? all.find((y) => y.id === x.parentId) : null;
    }
    return parts.join(" \u203A ");
  };
};
__d["js/features/flashcards/flashcards.js"] = function(exports) {
  "use strict";
  const { aiAvailable, aiMenu, aiTileBtn, aiPageBtn, aiGenBtn, aiGenerate } = __r("js/features/ai/ai-actions.js");
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, download, pickFiles, debounce, sanitizeHtml, readFileAsText, safeFileName, ymd, esc } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { getPrefs } = __r("js/services/prefs.js");
  const { answer, buildQueue, deckCounts, intervalLabel, isMature, RATING, retention, DEFAULT_CFG } = __r("js/services/srs.js");
  const { renderCard } = __r("js/services/cloze.js");
  const { importApkg, exportApkg } = __r("js/services/apkg.js");
  const { exportDeckJson, validateDeckJson, remapDeckJson, cardsToTsv, parseTsv, isClozeText } = __r("js/services/deck-io.js");
  const { ymdOf } = __r("js/services/stats-calc.js");
  const { toast, modal, confirmDialog, formDialog, emptyState, pageHead, progressBar, tabs, overflowMenu } = __r("js/components/ui.js");
  const { openCardEditor, deckLabel } = __r("js/features/flashcards/card-editor.js");
  const L = (a, e) => getLang() === "ar" ? a : e;
  const { newSchedule } = __r("js/services/srs.js");
  const { go } = __r("js/router.js");
  const { barChart } = __r("js/components/charts.js");
  async function render(root, { args, params }) {
    const [mode, id] = args;
    if (mode === "review") return reviewView(root, id || "all");
    if (mode === "browse") return browseView(root, params);
    if (mode === "deck") return deckView(root, id);
    return decksView(root);
  }
  const descendants = (decks, id) => {
    const out = /* @__PURE__ */ new Set([id]);
    let g = true;
    while (g) {
      g = false;
      decks.forEach((d) => {
        if (d.parentId && out.has(d.parentId) && !out.has(d.id)) {
          out.add(d.id);
          g = true;
        }
      });
    }
    return out;
  };
  async function decksView(root) {
    const prefs = getPrefs();
    const body = h("div");
    const primaryBtn = h("button", { class: "btn btn-primary", "data-primary": "1", id: "fc-primary", onclick: () => newDeck(null), html: icon("plus") + `<span>${t("new_deck")}</span>` });
    root.append(
      pageHead(t("nav_flashcards"), t("flashcards_sub"), primaryBtn),
      h(
        "div",
        { class: "apex-action-row", role: "toolbar", "aria-label": L("\u0625\u062C\u0631\u0627\u0621\u0627\u062A \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A", "Card actions") },
        h("button", { class: "btn secondary", type: "button", onclick: () => aiGenerate({ kind: "cards", onDone: () => draw() }), html: icon("ai") + `<span>${t("ai_gen_cards_btn")}</span>` }),
        h("button", { class: "btn ghost", type: "button", onclick: () => newDeck(null), html: icon("plus") + `<span>${t("new_deck")}</span>` }),
        h("button", { class: "btn ghost", type: "button", onclick: importFlow, html: icon("upload") + `<span>${t("import")}</span>` }),
        h("button", { class: "btn ghost", type: "button", onclick: () => go("flashcards/browse"), html: icon("search") + `<span>${t("browse")}</span>` }),
        h("button", { class: "btn ghost", type: "button", onclick: () => window.ApexParity && window.ApexParity.openOcclusionStudio({ onDone: draw }), html: icon("image") + `<span>${L("\u0625\u062E\u0641\u0627\u0621 \u0635\u0648\u0631\u0629", "Image Occlusion")}</span>` })
      ),
      body
    );
    async function draw() {
      const [decks, cards, reviews] = await Promise.all([db.getAll("decks"), db.getAll("cards"), db.getAll("reviews")]);
      const today = ymd();
      const newDone = reviews.filter((r) => r.prevState === "new" && ymdOf(r.ts) === today && !r.imported).length;
      const opts = { newLimit: prefs.newPerDay, newDoneToday: newDone };
      const now = Date.now();
      body.textContent = "";
      const active = cards.filter((c) => !c.suspended);
      const all = deckCounts(active, now, opts);
      const reviewedToday = reviews.filter((r) => ymdOf(r.ts) === today).length;
      const ret = retention(reviews.filter((r) => Date.now() - r.ts < 30 * 864e5));
      body.append(
        h(
          "div",
          { class: "grid cols-4 mb" },
          stat(t("new"), all.new, "#3B82F6"),
          stat(t("learning"), all.learning, "var(--err)"),
          stat(t("due"), all.due, "var(--ok)"),
          stat(t("mature"), all.mature, "var(--accent)")
        ),
        h("div", { class: "card mb" }, h(
          "div",
          { class: "row wrap" },
          h("div", { class: "grow" }, h("b", null, t("daily_review_goal")), h("div", { class: "small muted" }, t("reviews_goal", { n: reviewedToday, g: prefs.dailyReviewGoal })), h("div", { class: "mt-s" }, progressBar(100 * reviewedToday / Math.max(1, prefs.dailyReviewGoal)))),
          h("div", { class: "stat" }, h("b", null, ret === null ? "\u2014" : `${Math.round(ret * 100)}%`), h("span", null, t("retention_30d"))),
          h("button", { class: "btn secondary", disabled: !(all.new + all.learning + all.due), onclick: () => go("flashcards/review/all"), html: icon("play") + `<span>${t("study_all")}</span>` })
        ))
      );
      const dueTotal = all.new + all.learning + all.due;
      primaryBtn.innerHTML = dueTotal ? icon("play") + `<span>${t("study_all")}</span>` : icon("plus") + `<span>${t("new_deck")}</span>`;
      primaryBtn.onclick = dueTotal ? () => go("flashcards/review/all") : () => newDeck(null);
      if (!decks.length) {
        body.append(emptyState(t("no_decks"), "empty-flashcards", h("button", { class: "btn", onclick: () => newDeck(null), html: icon("plus") + `<span>${t("new_deck")}</span>` })));
        return;
      }
      const kids = (pid) => decks.filter((d) => (d.parentId || null) === pid).sort((a, b) => a.name.localeCompare(b.name));
      const list = h("div", { class: "card" });
      const row = (d, depth) => {
        const ids = descendants(decks, d.id);
        const dc = deckCounts(active.filter((c) => ids.has(c.deckId)), now, opts);
        const pct = dc.total ? Math.round(100 * (dc.mature + dc.young) / dc.total) : 0;
        list.append(h(
          "div",
          { class: "deck-row", style: { paddingInlineStart: `${14 + depth * 26}px` } },
          h("div", { class: "ico list-item", style: { padding: 0 }, html: icon(depth ? "folder" : "cards") }),
          h("a", { class: "grow", href: `#/flashcards/deck/${d.id}`, style: { color: "inherit" } }, h("b", null, d.name), h("div", { class: "small muted" }, `${t("n_cards", { n: dc.total })} \xB7 ${t("learned_pct", { p: pct })}`), h("div", { style: { maxWidth: "240px" } }, progressBar(pct, "ok"))),
          h("div", { class: "counts" }, h("span", { class: "n", title: t("new") }, dc.new), h("span", { class: "l", title: t("learning") }, dc.learning), h("span", { class: "d", title: t("due") }, dc.due)),
          h("button", { class: "btn small secondary", disabled: !(dc.new + dc.learning + dc.due), onclick: () => go(`flashcards/review/${d.id}`), html: icon("play") + `<span>${t("study")}</span>` })
        ));
        kids(d.id).forEach((k) => row(k, depth + 1));
      };
      kids(null).forEach((d) => row(d, 0));
      body.append(list);
    }
    const stat = (l, v, c) => h("div", { class: "card stat" }, h("b", { style: { color: c } }, v), h("span", null, l));
    await draw();
    async function newDeck(parentId) {
      const decks = await db.getAll("decks");
      const r = await formDialog({ title: t("new_deck"), fields: [{ name: "name", label: t("deck_name"), required: true }, { name: "parentId", label: t("parent_deck"), type: "select", value: parentId || "", options: [{ value: "", label: t("none") }, ...decks.map((d) => ({ value: d.id, label: deckLabel(d, decks) }))] }] });
      if (r) {
        await db.create("decks", { name: r.name, parentId: r.parentId || null }, "deck");
        draw();
      }
    }
    async function importFlow() {
      const [file] = await pickFiles({ accept: ".apkg,.json,.txt,.tsv,.csv,application/zip,application/json,text/plain" });
      if (!file) return;
      const name = file.name.toLowerCase();
      const prog = h("div");
      const bar = progressBar(0);
      prog.append(h("p", null, file.name), bar);
      const m = modal({ title: t("importing"), body: prog, actions: [] });
      const setP = (p) => bar.firstChild.style.width = `${Math.round(p * 100)}%`;
      try {
        let result;
        if (name.endsWith(".apkg")) {
          const r = await importApkg(await file.arrayBuffer(), { onProgress: setP });
          const existing = await existingGuids();
          const dedup = r.cards.filter((c) => !(c.guid && existing.has(c.guid + "|" + c.ord)));
          const skipped = r.cards.length - dedup.length;
          const keepDecks = new Set(dedup.map((c) => c.deckId));
          const decks = r.decks.filter((d) => keepDecks.has(d.id) || r.decks.some((x) => x.parentId === d.id && keepDecks.has(x.id)));
          const okImport = await confirmDialog(L(`\u0627\u0633\u062A\u064A\u0631\u0627\u062F ${dedup.length} \u0628\u0637\u0627\u0642\u0629 \u0641\u064A ${decks.length} \u0645\u062C\u0645\u0648\u0639\u0629\u061F` + (skipped ? ` \u0633\u064A\u064F\u062A\u062E\u0637\u0649 ${skipped} \u0645\u0643\u0631\u0631\u0629.` : "") + (r.warnings.length ? ` \u062A\u062D\u0630\u064A\u0631\u0627\u062A: ${r.warnings.slice(0, 3).join("\u061B ")}` : ""), `Import ${dedup.length} cards into ${decks.length} decks?`));
          if (!okImport) {
            m.close();
            return;
          }
          await db.putMany("decks", decks);
          await db.putMany("cards", dedup.map((c) => ({ ...c })), { validate: false });
          const kept = new Set(dedup.map((c) => c.id));
          await db.putMany("reviews", r.reviews.filter((x) => kept.has(x.cardId)), { validate: false });
          result = { cards: dedup.length, decks: decks.length, skipped, warnings: r.warnings };
        } else if (name.endsWith(".json")) {
          const o = JSON.parse(await readFileAsText(file));
          const err = validateDeckJson(o);
          if (err) throw new Error(err);
          const r = remapDeckJson(o, await existingGuids());
          await db.putMany("decks", r.decks);
          await db.putMany("cards", r.cards, { validate: false });
          await db.putMany("reviews", r.reviews, { validate: false });
          result = { cards: r.cards.length, decks: r.decks.length, skipped: r.skipped, warnings: [] };
        } else {
          const rows = parseTsv(await readFileAsText(file));
          if (!rows.length) throw new Error(t("no_rows_found"));
          const deck = await db.create("decks", { name: file.name.replace(/\.[^.]+$/, ""), parentId: null }, "deck");
          const now = Date.now();
          const cards = rows.map((r) => {
            const cl = isClozeText(r.front);
            return { id: db.uid("card"), deckId: deck.id, noteId: db.uid("note"), ord: cl ? 1 : 0, type: cl ? "cloze" : "basic", fields: cl ? { cloze: sanitizeHtml(r.front), extra: sanitizeHtml(r.back) } : { front: sanitizeHtml(r.front), back: sanitizeHtml(r.back) }, tags: r.tags, created: now, updated: now, ...newSchedule(now) };
          });
          await db.putMany("cards", cards, { validate: false });
          result = { cards: cards.length, decks: 1, skipped: 0, warnings: [] };
        }
        m.close();
        setSummary(t("import_done"), [t("import_summary", { c: result.cards, d: result.decks }), result.skipped ? t("import_skipped", { n: result.skipped }) : "", ...result.warnings.map((w) => "\u26A0 " + w)].filter(Boolean));
        draw();
      } catch (e) {
        m.close();
        console.error(e);
        setSummary(t("import_failed"), [e.message], true);
      }
    }
    const existingGuids = async () => new Set((await db.getAll("cards")).filter((c) => c.guid).map((c) => c.guid + "|" + c.ord));
    const setSummary = (title, lines, err) => modal({ title, body: h("div", null, lines.map((l) => h("p", { class: err ? "banner err mb" : "mb" }, l))), actions: [{ label: t("close") }] });
  }
  async function deckView(root, id) {
    const deck = await db.get("decks", id);
    if (!deck) {
      root.append(emptyState(t("not_found"), "empty-flashcards"));
      return;
    }
    const body = h("div");
    const prefs = getPrefs();
    root.append(
      h("div", { class: "crumbs" }, h("button", { onclick: () => go("flashcards") }, t("nav_flashcards")), " / ", h("b", null, deck.name)),
      pageHead(
        deck.name,
        null,
        h("button", { class: "btn secondary", onclick: () => openCardEditor({ deckId: id, onDone: draw }), html: icon("plus") + `<span>${t("add_card")}</span>` }),
        h("button", { class: "btn btn-primary", "data-primary": "1", id: "study-btn", onclick: () => go(`flashcards/review/${id}`), html: icon("play") + `<span>${t("study")}</span>` })
      ),
      h(
        "div",
        { class: "apex-action-row", role: "toolbar", "aria-label": L("\u0625\u062C\u0631\u0627\u0621\u0627\u062A \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629", "Deck actions") },
        h("button", { class: "btn secondary", type: "button", onclick: () => aiGenerate({ kind: "cards", deckId: id, onDone: () => draw() }), html: icon("ai") + `<span>${t("ai_gen_cards_btn")}</span>` }),
        h("button", { class: "btn ghost", type: "button", onclick: () => go(`flashcards/browse?deck=${id}`), html: icon("list") + `<span>${t("browse")}</span>` }),
        h("button", { class: "btn ghost", type: "button", onclick: () => window.ApexParity && window.ApexParity.openOcclusionStudio({ deckId: id, onDone: draw }), html: icon("image") + `<span>${L("\u0625\u062E\u0641\u0627\u0621 \u0635\u0648\u0631\u0629", "Image Occlusion")}</span>` }),
        h("button", { class: "btn ghost", type: "button", onclick: menu, html: icon("edit") + `<span>${t("manage")}</span>` })
      ),
      body
    );
    async function draw() {
      const [decks, cards, reviews] = await Promise.all([db.getAll("decks"), db.getAll("cards"), db.getAll("reviews")]);
      const ids = descendants(decks, id);
      const mine = cards.filter((c) => ids.has(c.deckId));
      const myIds = new Set(mine.map((c) => c.id));
      const rev = reviews.filter((r) => myIds.has(r.cardId));
      const today = ymd();
      const newDone = reviews.filter((r) => r.prevState === "new" && ymdOf(r.ts) === today && !r.imported && myIds.has(r.cardId)).length;
      const dc = deckCounts(mine.filter((c) => !c.suspended), Date.now(), { newLimit: prefs.newPerDay, newDoneToday: newDone });
      const ret = retention(rev);
      body.textContent = "";
      document.getElementById("study-btn").disabled = !(dc.new + dc.learning + dc.due);
      body.append(h("div", { class: "grid cols-4 mb" }, [[t("new"), dc.new, "#3B82F6"], [t("learning"), dc.learning, "var(--err)"], [t("due"), dc.due, "var(--ok)"], [t("total"), dc.total, "var(--text)"]].map(([l, v, c]) => h("div", { class: "card stat" }, h("b", { style: { color: c } }, v), h("span", null, l)))));
      const days = [];
      for (let i = 13; i >= 0; i--) {
        const d = /* @__PURE__ */ new Date();
        d.setDate(d.getDate() - i);
        days.push(ymd(d));
      }
      const counts = {};
      rev.forEach((r) => {
        const k = ymdOf(r.ts);
        counts[k] = (counts[k] || 0) + 1;
      });
      const dueFwd = [];
      for (let i = 0; i < 14; i++) {
        const d = /* @__PURE__ */ new Date();
        d.setDate(d.getDate() + i);
        const k = ymd(d);
        dueFwd.push({ label: String(d.getDate()), value: mine.filter((c) => c.state === "review" && !c.suspended && (i === 0 ? ymdOf(c.due) <= k : ymdOf(c.due) === k)).length });
      }
      body.append(
        h(
          "div",
          { class: "grid cols-2" },
          h("div", { class: "card" }, h("h3", { class: "mb" }, t("reviews_14d")), barChart(days.map((d) => ({ label: d.slice(8), value: counts[d] || 0 })), { label: t("reviews_14d") })),
          h("div", { class: "card" }, h("h3", { class: "mb" }, t("forecast_14d")), barChart(dueFwd, { label: t("forecast_14d") }))
        ),
        h("div", { class: "card mt" }, h("div", { class: "row wrap" }, h("div", { class: "stat" }, h("b", null, dc.mature), h("span", null, t("mature"))), h("div", { class: "stat" }, h("b", null, dc.young), h("span", null, t("young"))), h("div", { class: "stat" }, h("b", null, ret === null ? "\u2014" : `${Math.round(ret * 100)}%`), h("span", null, t("retention"))), h("div", { class: "stat" }, h("b", null, rev.length), h("span", null, t("total_reviews")))))
      );
      if (window.ApexParity) {
        const pc = window.ApexParity.statsCard(h, mine, rev, { newPerDay: prefs.newPerDay });
        if (pc) body.append(pc);
      }
      if (!mine.length) body.append(emptyState(t("deck_empty"), "empty-flashcards"));
    }
    async function menu() {
      const m = modal({ title: deck.name, body: h("div", null, [
        ["edit", t("rename"), async () => {
          const r = await formDialog({ title: t("rename"), fields: [{ name: "name", label: t("deck_name"), value: deck.name, required: true }] });
          if (r) {
            await db.update("decks", id, { name: r.name });
            go("flashcards/deck/" + id);
          }
        }],
        ["plus", t("add_subdeck"), async () => {
          const r = await formDialog({ title: t("add_subdeck"), fields: [{ name: "name", label: t("deck_name"), required: true }] });
          if (r) {
            await db.create("decks", { name: r.name, parentId: id }, "deck");
            toast(t("saved"), "ok");
          }
        }],
        ["merge", t("merge_into"), mergeFlow],
        ["move", t("move_deck"), moveDeckFlow],
        ["download", t("export_apkg"), () => exportFlow("apkg")],
        ["download", t("export_json"), () => exportFlow("json")],
        ["download", t("export_tsv"), () => exportFlow("tsv")],
        ["trash", t("delete"), deleteFlow]
      ].map(([ic, label, fn]) => h("button", { class: "list-item", style: { width: "100%", textAlign: "start", color: ic === "trash" ? "var(--err)" : "" }, onclick: () => {
        m.close();
        fn();
      }, html: icon(ic) + `<b>${esc(label)}</b>` }))), actions: [{ label: t("close"), kind: "ghost" }] });
    }
    async function pickOtherDeck(title, excludeSub = true) {
      const decks = await db.getAll("decks");
      const ex = descendants(decks, id);
      const opts = decks.filter((d) => !ex.has(d.id)).map((d) => ({ value: d.id, label: deckLabel(d, decks) }));
      if (excludeSub === "root") opts.unshift({ value: "", label: t("none") });
      if (!opts.length) {
        toast(t("no_other_decks"), "err");
        return void 0;
      }
      const r = await formDialog({ title, fields: [{ name: "to", label: t("destination"), type: "select", options: opts }] });
      return r ? r.to : void 0;
    }
    async function mergeFlow() {
      const to = await pickOtherDeck(t("merge_into"));
      if (!to) return;
      if (!await confirmDialog(t("confirm_merge", { a: deck.name }), { danger: false })) return;
      const decks = await db.getAll("decks");
      const ids = descendants(decks, id);
      for (const c of (await db.getAll("cards")).filter((c2) => ids.has(c2.deckId))) await db.put("cards", { ...c, deckId: to, updated: Date.now() });
      await db.removeMany("decks", [...ids]);
      toast(t("merged"), "ok");
      go("flashcards");
    }
    async function moveDeckFlow() {
      const to = await pickOtherDeck(t("move_deck"), "root");
      if (to === void 0) return;
      await db.update("decks", id, { parentId: to || null });
      toast(t("saved"), "ok");
      go("flashcards");
    }
    async function deleteFlow() {
      const decks = await db.getAll("decks");
      const ids = descendants(decks, id);
      const n = (await db.getAll("cards")).filter((c) => ids.has(c.deckId)).length;
      if (!await confirmDialog(t("confirm_delete_deck", { name: deck.name, n, s: ids.size - 1 }))) return;
      const cards = (await db.getAll("cards")).filter((c) => ids.has(c.deckId));
      const cids = new Set(cards.map((c) => c.id));
      await db.removeMany("reviews", (await db.getAll("reviews")).filter((r) => cids.has(r.cardId)).map((r) => r.id));
      await db.removeMany("cards", cards.map((c) => c.id));
      await db.removeMany("decks", [...ids]);
      toast(t("deleted"));
      go("flashcards");
    }
    async function exportFlow(kind) {
      try {
        const decks = await db.getAll("decks");
        const ids = descendants(decks, id);
        const cards = (await db.getAll("cards")).filter((c) => ids.has(c.deckId));
        const cset = new Set(cards.map((c) => c.id));
        const reviews = (await db.getAll("reviews")).filter((r) => cset.has(r.cardId));
        const dd = decks.filter((d) => ids.has(d.id)).map((d) => d.id === id ? { ...d, parentId: null } : d);
        const base = safeFileName(deck.name);
        if (kind === "apkg") {
          const m = modal({ title: t("exporting"), body: progressBar(0), actions: [] });
          try {
            const r = await exportApkg({ decks: dd, cards, reviews }, { onProgress: (p) => {
              m.box.querySelector(".progress i").style.width = `${p * 100}%`;
            } });
            download(new Blob([r.bytes], { type: "application/octet-stream" }), `${base}.apkg`);
            toast(t("export_done", { n: r.summary.cards }), "ok");
          } finally {
            m.close();
          }
        } else if (kind === "json") {
          download(new Blob([JSON.stringify(exportDeckJson({ decks: dd, cards, reviews }), null, 1)], { type: "application/json" }), `${base}.fariss-deck.json`);
          toast(t("export_done", { n: cards.length }), "ok");
        } else {
          download(new Blob([cardsToTsv(cards)], { type: "text/plain;charset=utf-8" }), `${base}.txt`);
          toast(t("export_done", { n: cards.length }), "ok");
        }
      } catch (e) {
        console.error(e);
        toast(e.message, "err");
      }
    }
    await draw();
  }
  async function browseView(root, params) {
    let q = params.q || "";
    let deckFilter = params.deck || "";
    let sel = /* @__PURE__ */ new Set();
    let stateF = "";
    const body = h("div");
    root.append(h("div", { class: "crumbs" }, h("button", { onclick: () => go("flashcards") }, t("nav_flashcards")), " / ", h("b", null, t("browse"))), pageHead(t("browse_cards"), null, h("button", { class: "btn", onclick: () => openCardEditor({ deckId: deckFilter || null, onDone: draw }), html: icon("plus") + `<span>${t("add_card")}</span>` })), body);
    async function draw() {
      const [decks, cards] = await Promise.all([db.getAll("decks"), db.getAll("cards")]);
      const ids = deckFilter ? descendants(decks, deckFilter) : null;
      const ql = q.toLowerCase();
      const strip = (s) => String(s || "").replace(/<[^>]*>/g, " ");
      let list = cards.filter((c) => (!ids || ids.has(c.deckId)) && (!stateF || (stateF === "suspended" ? c.suspended : c.state === stateF)));
      let searchErrors = [];
      if (ql && window.ApexAnkiParity && /(^|\s)-?(tag|deck|is|prop):/.test(q)) {
        const deckNames = {};
        decks.forEach((d) => {
          deckNames[d.id] = deckLabel(d, decks);
        });
        const r = window.ApexAnkiParity.searchCards(list, q, { deckNames });
        list = r.list;
        searchErrors = r.errors;
      } else if (ql) {
        const Q = window.ApexQuality;
        list = Q && Q.hybridSearch ? Q.hybridSearch(list, q, { limit: 500, title: (c) => strip(c.fields && (c.fields.front || c.fields.text) || ""), body: (c) => strip(Object.values(c.fields || {}).filter((v) => typeof v === "string").join(" ")) }).map((r) => r.item) : list.filter((c) => strip(Object.values(c.fields || {}).filter((v) => typeof v === "string").join(" ")).toLowerCase().includes(ql));
      } else list.sort((a, b) => (b.updated || 0) - (a.updated || 0));
      const total = list.length;
      list = list.slice(0, 200);
      body.textContent = "";
      const search = h("input", { type: "search", value: q, placeholder: t("search_cards") + " \xB7 tag:anatomy is:due", "aria-label": t("search_cards"), dir: "auto", oninput: debounce((e) => {
        q = e.target.value.trim();
        draw();
      }, 250) });
      body.append(h(
        "div",
        { class: "toolbar" },
        search,
        h("select", { style: { maxWidth: "240px" }, onchange: (e) => {
          deckFilter = e.target.value;
          draw();
        } }, h("option", { value: "" }, t("all_decks")), decks.sort((a, b) => a.name.localeCompare(b.name)).map((d) => h("option", { value: d.id, selected: d.id === deckFilter }, deckLabel(d, decks)))),
        h("select", { style: { maxWidth: "180px" }, onchange: (e) => {
          stateF = e.target.value;
          draw();
        } }, [["", t("all_states")], ["new", t("new")], ["learning", t("learning")], ["review", t("review")], ["relearning", t("relearning")], ["suspended", t("suspended")]].map(([v, l]) => h("option", { value: v, selected: v === stateF }, l)))
      ));
      if (sel.size) body.append(h(
        "div",
        { class: "banner row wrap mb" },
        h("b", { class: "grow" }, t("n_selected", { n: sel.size })),
        h("button", { class: "btn small secondary", onclick: moveSel, html: icon("move") + `<span>${t("move")}</span>` }),
        h("button", { class: "btn small secondary", onclick: tagSel, html: icon("tag") + `<span>${t("add_tag")}</span>` }),
        h("button", { class: "btn small secondary", onclick: suspendSel, html: icon("pause") + `<span>${t("suspend_toggle")}</span>` }),
        h("button", { class: "btn small danger", onclick: delSel, html: icon("trash") + `<span>${t("delete")}</span>` })
      ));
      const tbl = h("table", { class: "t" }, h("thead", null, h("tr", null, h("th", null, h("input", { type: "checkbox", checked: list.length && list.every((c) => sel.has(c.id)), onchange: (e) => {
        list.forEach((c) => e.target.checked ? sel.add(c.id) : sel.delete(c.id));
        draw();
      } })), h("th", null, t("question")), h("th", null, t("deck")), h("th", null, t("state")), h("th", null, t("due")), h("th", null))));
      const tb = h("tbody");
      list.forEach((c) => {
        const r = renderCard(c);
        const dk = decks.find((d) => d.id === c.deckId);
        tb.append(h(
          "tr",
          null,
          h("td", null, h("input", { type: "checkbox", checked: sel.has(c.id), onchange: (e) => {
            e.target.checked ? sel.add(c.id) : sel.delete(c.id);
            draw();
          } })),
          h("td", { style: { maxWidth: "360px" } }, h("div", { class: "ellipsis" }, strip(r.question).slice(0, 120) || "\u{1F5BC}"), (c.tags || []).map((x) => h("span", { class: "chip", style: { marginInlineEnd: "4px" } }, x))),
          h("td", { class: "small" }, (dk == null ? void 0 : dk.name) || ""),
          h("td", null, h("span", { class: "chip " + (c.suspended ? "warn" : "") }, c.suspended ? t("suspended") : t(c.state))),
          h("td", { class: "small" }, c.state === "new" ? "\u2014" : new Date(c.due).toLocaleDateString(getLang() === "ar" ? "ar-u-nu-latn" : "en-US")),
          h("td", null, h("button", { class: "btn small icon ghost", "aria-label": t("edit"), onclick: () => openCardEditor({ card: c, onDone: draw }), html: icon("edit") }))
        ));
      });
      tbl.append(tb);
      body.append(
        h("div", { class: "card", style: { overflowX: "auto" } }, list.length ? tbl : emptyState(t("no_results"), "empty-flashcards")),
        total > 200 ? h("p", { class: "muted small mt-s" }, t("showing_first", { n: 200, t: total })) : null,
        searchErrors.length ? h("p", { class: "banner warn mt-s" }, L("\u0639\u0648\u0627\u0645\u0644 \u0628\u062D\u062B \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629: ", "Unknown search operators: ") + searchErrors.join("\u060C ")) : null,
        h("p", { class: "muted small mt-s" }, L('\u0628\u062D\u062B Anki: tag:\u0648\u0633\u0645 \xB7 is:due/new/learning/review/leech/suspended/buried \xB7 deck:\u0627\u0633\u0645 \xB7 prop:ivl>=21 \xB7 -\u0627\u0633\u062A\u0628\u0639\u0627\u062F \xB7 "\u0639\u0628\u0627\u0631\u0629"', 'Anki search: tag:x \xB7 is:due/new/learning/review/leech/suspended/buried \xB7 deck:name \xB7 prop:ivl>=21 \xB7 -exclude \xB7 "phrase"'))
      );
    }
    async function moveSel() {
      const decks = await db.getAll("decks");
      const r = await formDialog({ title: t("move"), fields: [{ name: "to", label: t("destination"), type: "select", options: decks.map((d) => ({ value: d.id, label: deckLabel(d, decks) })) }] });
      if (!r) return;
      for (const id of sel) {
        const c = await db.get("cards", id);
        if (c) await db.put("cards", { ...c, deckId: r.to, updated: Date.now() });
      }
      sel.clear();
      draw();
    }
    async function tagSel() {
      const r = await formDialog({ title: t("add_tag"), fields: [{ name: "tag", label: t("tags"), required: true }] });
      if (!r) return;
      for (const id of sel) {
        const c = await db.get("cards", id);
        if (c) await db.put("cards", { ...c, tags: [.../* @__PURE__ */ new Set([...c.tags || [], ...r.tag.split(/\s+/).filter(Boolean)])], updated: Date.now() });
      }
      draw();
    }
    async function suspendSel() {
      for (const id of sel) {
        const c = await db.get("cards", id);
        if (c) await db.put("cards", { ...c, suspended: c.suspended ? 0 : 1, updated: Date.now() });
      }
      draw();
    }
    async function delSel() {
      if (!await confirmDialog(t("confirm_delete_cards", { n: sel.size }))) return;
      const ids = [...sel];
      const s = new Set(ids);
      await db.removeMany("reviews", (await db.getAll("reviews")).filter((r) => s.has(r.cardId)).map((r) => r.id));
      await db.removeMany("cards", ids);
      sel.clear();
      toast(t("deleted"));
      draw();
    }
    await draw();
  }
  async function reviewView(root, deckId) {
    const prefs = getPrefs();
    const [decks, cards, reviews, docs] = await Promise.all([db.getAll("decks"), db.getAll("cards"), db.getAll("reviews"), db.getAll("documents")]);
    const docsById = new Map(docs.map((d) => [d.id, d]));
    const hlRefChip = (c) => {
      if (!c || !c.docId) return null;
      const ar = getLang() === "ar";
      const wrap = (label, cls, fn) => h(
        "div",
        { style: { maxWidth: "760px", margin: "12px auto 0", textAlign: "center" } },
        fn ? h("button", { class: "btn tertiary small", type: "button", onclick: fn }, label) : h("span", { class: "chip " + (cls || "") }, label)
      );
      const doc = docsById.get(c.docId);
      if (!doc) return wrap(ar ? "\u0627\u0644\u0645\u0635\u062F\u0631 \u0627\u0644\u0623\u0635\u0644\u064A \u062D\u064F\u0630\u0641 \u2014 \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0628\u0627\u0642\u064A\u0629 \u0643\u0645\u0627 \u0647\u064A" : "Original source was deleted \u2014 the card itself is unchanged", "warn", null);
      const page = c.page || null;
      const hls = doc.highlights || [];
      const found = c.hlId ? hls.find((x) => x.id === c.hlId) || (c.hlGroup ? hls.find((x) => x.group === c.hlGroup) : null) : null;
      const open = (withHl) => () => {
        const q = new URLSearchParams();
        if (page) q.set("page", page);
        if (withHl && found) q.set("hl", found.id);
        go(`library/doc/${encodeURIComponent(c.docId)}${q.toString() ? "?" + q.toString() : ""}`);
      };
      if (c.hlId && !found) {
        return wrap(ar ? `\u062D\u064F\u0630\u0641 \u0627\u0644\u062A\u0638\u0644\u064A\u0644 \u0627\u0644\u0623\u0635\u0644\u064A \u0645\u0646 \xAB${doc.name || ""}\xBB${page ? ` (\u0635\u0641\u062D\u0629 ${page})` : ""} \u2014 \u0627\u0641\u062A\u062D \u0627\u0644\u0635\u0641\u062D\u0629` : `Original highlight was deleted from \u201C${doc.name || ""}\u201D${page ? ` (page ${page})` : ""} \u2014 open the page`, "warn", open(false));
      }
      return wrap(ar ? `\u0627\u0644\u0645\u0635\u062F\u0631: \xAB${doc.name || ""}\xBB${page ? ` \u2014 \u0635\u0641\u062D\u0629 ${page}` : ""}${found ? " \xB7 \u0627\u0631\u062C\u0639 \u0644\u0644\u062A\u0638\u0644\u064A\u0644" : ""}` : `Source: \u201C${doc.name || ""}\u201D${page ? ` \u2014 page ${page}` : ""}${found ? " \xB7 back to highlight" : ""}`, "", open(true));
    };
    const ids = deckId === "all" ? null : descendants(decks, deckId);
    const deck = decks.find((d) => d.id === deckId);
    const pool = cards.filter((c) => !c.suspended && !(c.buriedUntil && c.buriedUntil > Date.now()) && (!ids || ids.has(c.deckId)));
    const poolIds = new Set(pool.map((c) => c.id));
    const today = ymd();
    const newDone = reviews.filter((r) => r.prevState === "new" && ymdOf(r.ts) === today && !r.imported && poolIds.has(r.cardId)).length;
    let queue = buildQueue(pool, Date.now(), { newLimit: prefs.newPerDay, newDoneToday: newDone }).all;
    const total0 = queue.length;
    let done = 0;
    let showing = false;
    let current = null;
    const sessionStart = Date.now();
    const stats = { again: 0, good: 0 };
    root.append(h("div", { class: "crumbs" }, h("button", { onclick: () => go(deck ? `flashcards/deck/${deckId}` : "flashcards") }, t("back")), " / ", h("b", null, (deck == null ? void 0 : deck.name) || t("all_decks"))));
    const stage = h("div");
    root.append(stage);
    const keyHandler = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        if (!showing) reveal();
        else rate(RATING.GOOD);
      } else if (showing && "1234".includes(e.key)) rate(Number(e.key));
    };
    document.addEventListener("keydown", keyHandler);
    let waitTimer = null;
    const clearWait = () => {
      if (waitTimer) {
        clearTimeout(waitTimer);
        waitTimer = null;
      }
    };
    const onVis = () => {
      if (!document.hidden && !showing) next();
    };
    document.addEventListener("visibilitychange", onVis);
    const dueTick = setInterval(() => {
      if (showing || !queue.length) return;
      const now = Date.now();
      const dl = queue.filter((c) => c.state !== "new" && c.due <= now).sort((a, b) => a.due - b.due);
      if (dl.length && dl[0] !== current) next();
    }, 5e3);
    const cleanup = () => {
      clearWait();
      clearInterval(dueTick);
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("keydown", keyHandler);
    };
    window.addEventListener("hashchange", cleanup, { once: true });
    const next = () => {
      clearWait();
      const now = Date.now();
      const dueNow = queue.filter((c) => c.state !== "new" && c.due <= now).sort((a, b) => a.due - b.due);
      const news = queue.filter((c) => c.state === "new");
      current = dueNow[0] || news[0] || null;
      showing = false;
      draw();
    };
    const postpone = async (mins) => {
      if (!current) return;
      const c = current;
      const now = Date.now();
      const upd = c.state === "new" ? { ...c, state: "learning", step: 0, due: now + mins * 6e4, updated: now } : { ...c, due: now + mins * 6e4, updated: now };
      await db.put("cards", upd);
      queue = queue.filter((x) => x.id !== c.id);
      queue.push(upd);
      next();
    };
    const finish = () => {
      stage.textContent = "";
      stage.append(h("div", { class: "card empty" }, h("img", { src: "assets/illustrations/achievement.svg", alt: "" }), h("h2", null, t("session_done")), h("p", { class: "muted" }, t("session_summary", { n: done, m: Math.max(1, Math.round((Date.now() - sessionStart) / 6e4)) })), h("div", { class: "row mt", style: { justifyContent: "center" } }, h("button", { class: "btn", onclick: () => go(deck ? `flashcards/deck/${deckId}` : "flashcards") }, t("finish")), h("button", { class: "btn ghost", onclick: () => go("stats") }, t("nav_stats")))));
    };
    const reveal = () => {
      showing = true;
      draw();
    };
    let ratingBusy = false;
    let lastUndo = null;
    async function undoLast() {
      if (!lastUndo || ratingBusy) return;
      ratingBusy = true;
      const u = lastUndo;
      lastUndo = null;
      try {
        await db.put("cards", u.card);
        if (db.remove) await db.remove("reviews", u.revId);
        if (u.buried && window.ApexParity) await window.ApexParity.unbury(u.buried);
        queue = queue.filter((x) => x.id !== u.card.id);
        queue.unshift(u.card);
        done = Math.max(0, done - 1);
      } finally {
        ratingBusy = false;
        next();
      }
    }
    async function rate(rating) {
      if (!showing || !current || ratingBusy) return;
      ratingBusy = true;
      const c = current;
      const nowTs = Date.now();
      const Q = window.ApexQuality;
      const upd = Q ? { ...Q.fsrsSchedule(c, rating, nowTs, { desiredRetention: Number(localStorage.getItem("apex_desired_retention")) || 0.9 }), updated: nowTs } : { ...answer(c, rating, nowTs, DEFAULT_CFG), updated: nowTs };
      const revId = db.uid("rev");
      lastUndo = { card: c, revId, rating };
      try {
        await db.writeManyAtomic([{ store: "cards", record: upd }, { store: "reviews", record: { id: revId, cardId: c.id, ts: nowTs, rating, prevState: c.state, prevInterval: c.interval || 0, interval: upd.interval, ease: upd.ease, ...upd.fsrs ? { stability: upd.fsrs.stability, difficulty: upd.fsrs.difficulty } : {}, subjectId: null, duration: 0 } }]);
      } catch (e) {
        ratingBusy = false;
        throw e;
      }
      try {
        __r("js/services/academic-core.js").emit("CARD_REVIEWED", { card: c, rating, ts: nowTs, eventId: c.id + ":" + nowTs });
      } catch (e) {
      }
      try {
        window.ApexCardsBridge && ApexCardsBridge.onReviewed(c, rating, nowTs);
      } catch (e) {
      }
      queue = queue.filter((x) => x.id !== c.id);
      if (upd.state === "learning" || upd.state === "relearning") queue.push(upd);
      try {
        if (window.ApexParity && c.noteId) {
          const buried = await window.ApexParity.burySiblings(cards, c);
          if (buried.length) {
            const bids = new Set(buried.map((b) => b.id));
            queue = queue.filter((x) => !bids.has(x.id));
            if (lastUndo) lastUndo.buried = buried;
          }
        }
      } catch (e) {
      }
      done++;
      stats[rating === 1 ? "again" : "good"]++;
      ratingBusy = false;
      next();
    }
    function draw() {
      stage.textContent = "";
      if (!current) {
        const waiting = queue.length;
        if (!waiting) return finish();
        const soon = Math.min(...queue.map((c) => c.due));
        clearWait();
        waitTimer = setTimeout(next, Math.min(Math.max(1e3, soon - Date.now()), 2147483e3));
        stage.append(h("div", { class: "card empty" }, h("h2", null, t("wait_learning")), h("p", { class: "muted" }, t("next_card_in", { m: Math.max(1, Math.ceil((soon - Date.now()) / 6e4)) })), h("div", { class: "row mt", style: { justifyContent: "center" } }, h("button", { class: "btn", onclick: next }, t("check_again")), h("button", { class: "btn ghost", onclick: () => go("flashcards") }, t("finish")))));
        return;
      }
      const r = renderCard(getLang() === "en" && current.frontEn ? { ...current, fields: { ...current.fields, front: current.frontEn, back: current.backEn || current.fields.back } } : current);
      const pct = Math.round(100 * done / Math.max(1, done + queue.length));
      stage.append(h(
        "div",
        { class: "row mb", style: { maxWidth: "760px", margin: "0 auto 14px" } },
        h("div", { class: "grow" }, progressBar(pct)),
        h("span", { class: "chip" }, `${done}/${done + queue.length}`),
        h("span", { class: "chip " + (current.state === "new" ? "" : current.state === "review" ? "ok" : "err") }, t(current.state)),
        overflowMenu([{ icon: "edit", label: t("edit"), run: () => openCardEditor({ card: current, onDone: async () => {
          const fresh = await db.get("cards", current.id);
          if (fresh) {
            queue = queue.map((x) => x.id === fresh.id ? fresh : x);
            current = fresh;
            draw();
          }
        } }) }])
      ));
      const card = h("div", { class: "fc-card selectable" + (showing ? " flip-in" : ""), dir: "auto" });
      card.innerHTML = sanitizeHtml(r.question);
      if (showing && current.type === "occlusion") card.innerHTML = sanitizeHtml(r.answer);
      else if (showing) card.append(h("div", { class: "ans", html: sanitizeHtml(r.answer) }));
      stage.append(h("div", { class: "fc-stage" }, card));
      const typeInWanted = !!(current.fields && current.fields.typeIn) && window.ApexAnkiParity && window.ApexOcclusion;
      if (typeInWanted && !showing) {
        const inp = h("input", {
          type: "text",
          dir: "auto",
          autocomplete: "off",
          "aria-label": L("\u0627\u0643\u062A\u0628 \u0625\u062C\u0627\u0628\u062A\u0643", "Type your answer"),
          placeholder: L("\u0627\u0643\u062A\u0628 \u0625\u062C\u0627\u0628\u062A\u0643 \u062B\u0645 \u0627\u0643\u0634\u0641", "Type your answer, then reveal"),
          value: current._typed || "",
          oninput: (e) => {
            current._typed = e.target.value;
          },
          onkeydown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              reveal();
            }
          }
        });
        stage.append(h("div", { class: "apex-typein" }, inp));
        setTimeout(() => {
          try {
            inp.focus();
          } catch (e) {
          }
        }, 60);
      }
      if (typeInWanted && showing) {
        const expected = window.ApexOcclusion.expectedAnswer(current);
        const g = window.ApexAnkiParity.gradeTyped(current._typed || "", expected);
        const label = g.verdict === "correct" ? L("\u2713 \u0625\u062C\u0627\u0628\u062A\u0643 \u0635\u062D\u064A\u062D\u0629", "\u2713 Correct") : g.verdict === "close" ? L("\u0642\u0631\u064A\u0628\u0629 \u062C\u062F\u064B\u0627 \u2014 \u0631\u0627\u062C\u0639 \u0627\u0644\u0625\u0645\u0644\u0627\u0621", "Very close \u2014 check spelling") : g.verdict === "empty" ? L("\u0644\u0645 \u062A\u0643\u062A\u0628 \u0625\u062C\u0627\u0628\u0629", "No typed answer") : L("\u2717 \u0625\u062C\u0627\u0628\u062A\u0643 \u0645\u062E\u062A\u0644\u0641\u0629", "\u2717 Different answer");
        stage.append(h(
          "div",
          { class: "apex-typein" },
          h(
            "span",
            { class: "chip " + (g.verdict === "correct" ? "ok" : g.verdict === "close" ? "warn" : "err") },
            label + (current._typed ? " \xB7 \xAB" + current._typed + "\xBB" : "") + (expected ? " \u2190 " + expected : "")
          )
        ));
      }
      if (!showing) stage.append(h("div", { style: { maxWidth: "760px", margin: "18px auto 0" } }, h("button", { class: "btn btn-primary", "data-primary": "1", style: { width: "100%", minHeight: "56px", fontSize: "1.1rem" }, onclick: reveal }, t("show_answer"))));
      else {
        const refChip = hlRefChip(current);
        if (refChip) stage.append(refChip);
        const occSrc = current.type === "occlusion" && current.fields && current.fields.occlusion && current.fields.occlusion.source;
        if (occSrc && (occSrc.docId || occSrc.label)) {
          const doc = occSrc.docId ? docsById.get(occSrc.docId) : null;
          const label = L("\u0627\u0644\u0645\u0635\u062F\u0631: ", "Source: ") + [doc ? doc.name : "", occSrc.page ? L("\u0635\u0641\u062D\u0629 ", "page ") + occSrc.page : "", occSrc.label || ""].filter(Boolean).join(" \xB7 ");
          stage.append(h(
            "div",
            { style: { maxWidth: "760px", margin: "12px auto 0", textAlign: "center" } },
            doc ? h("button", { class: "btn tertiary small", type: "button", onclick: () => go(`library/doc/${encodeURIComponent(occSrc.docId)}${occSrc.page ? "?page=" + occSrc.page : ""}`) }, label) : h("span", { class: "chip warn" }, label + L(" (\u0627\u0644\u0645\u0633\u062A\u0646\u062F \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632)", " (document not on device)"))
          ));
        }
        const samehChip = window.ApexCardsBridge && ApexCardsBridge.sourceChip(current, h, getLang());
        if (samehChip) stage.append(samehChip);
        const postponeRow = h(
          "div",
          { class: "row mt hidden", style: { maxWidth: "760px", margin: "12px auto 0", justifyContent: "center", flexWrap: "wrap" } },
          h("span", { class: "small muted" }, getLang() === "ar" ? "\u0623\u0639\u0650\u062F \u0639\u0631\u0636\u0647\u0627 \u0628\u0639\u062F:" : "Show again after:"),
          [[1, "\u062F 1", "1 min"], [5, "\u062F 5", "5 min"], [10, "\u062F 10", "10 min"], [30, "\u062F 30", "30 min"], [60, "\u0633\u0627\u0639\u0629", "1 hour"], [1440, "\u064A\u0648\u0645", "1 day"]].map(([m, ar, en]) => h("button", { class: "btn ghost small", onclick: () => postpone(m) }, getLang() === "ar" ? ar : en))
        );
        stage.append(
          h("div", { class: "rate", role: "group", "aria-label": getLang() === "ar" ? "\u0642\u064A\u0651\u0645 \u062A\u0630\u0643\u0651\u0631\u0643" : "Rate your recall" }, [[1, "again", "rate_again"], [2, "hard", "rate_hard"], [3, "good", "rate_good"], [4, "easy", "rate_easy"]].map(([n, cls, k]) => h("button", { class: cls, onclick: () => rate(n) }, h("span", null, t(k)), h("small", null, window.ApexQuality ? window.ApexQuality.fsrsIntervalLabel(current, n, Date.now(), getLang(), { desiredRetention: Number(localStorage.getItem("apex_desired_retention")) || 0.9 }) : intervalLabel(current, n, Date.now(), DEFAULT_CFG, getLang()))))),
          h("div", { class: "row mt", style: { maxWidth: "760px", margin: "12px auto 0", justifyContent: "center", flexWrap: "wrap", gap: "8px" } }, lastUndo ? h("button", { class: "btn tertiary", onclick: undoLast }, getLang() === "ar" ? "\u21A9 \u062A\u0631\u0627\u062C\u0639 \u0639\u0646 \u0622\u062E\u0631 \u062A\u0642\u064A\u064A\u0645" : "\u21A9 Undo last rating") : null, h("button", { class: "btn tertiary", onclick: async () => {
            const c2 = current;
            const until = window.ApexQuality ? window.ApexQuality.buryUntilTomorrow(Date.now()) : Date.now() + 864e5;
            await db.put("cards", { ...c2, buriedUntil: until, updated: Date.now() });
            queue = queue.filter((x) => x.id !== c2.id);
            next();
          } }, getLang() === "ar" ? "\u0627\u062F\u0641\u0646 \u0644\u0644\u064A\u0648\u0645" : "Bury today"), window.ApexQuality && window.ApexQuality.isLeech(current) ? h("span", { class: "chip err" }, getLang() === "ar" ? "\u0628\u0637\u0627\u0642\u0629 \u0639\u0646\u064A\u062F\u0629 (leech): \u0641\u0643\u0651\u0631 \u0641\u064A \u0625\u0639\u0627\u062F\u0629 \u0635\u064A\u0627\u063A\u062A\u0647\u0627 \u0623\u0648 \u0625\u064A\u0642\u0627\u0641\u0647\u0627" : "Leech: consider rewriting or suspending") : null, h("button", { class: "btn tertiary", "aria-expanded": "false", onclick: (e) => {
            const open = postponeRow.classList.toggle("hidden") === false;
            e.currentTarget.setAttribute("aria-expanded", String(open));
          } }, getLang() === "ar" ? "\u062A\u0623\u062C\u064A\u0644 \u0647\u0630\u0647 \u0627\u0644\u0628\u0637\u0627\u0642\u0629" : "Postpone this card")),
          postponeRow
        );
      }
    }
    if (!total0) {
      stage.append(h("div", { class: "card empty" }, h("img", { src: "assets/illustrations/empty-flashcards.svg", alt: "" }), h("h2", null, t("nothing_due")), h("p", { class: "muted" }, t("nothing_due_sub")), h("div", { class: "mt" }, h("button", { class: "btn", onclick: () => go("flashcards") }, t("back")))));
    } else next();
    return () => document.removeEventListener("keydown", keyHandler);
  }
};
__d["js/features/planner/planner.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, ymd, parseYmd, addDays, startOfWeek, fmtDate, esc, minutesToHM } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { getPrefs } = __r("js/services/prefs.js");
  const { tasksOnDate, toggleDone, monthGrid, durationFrom, endFrom, isOverdue } = __r("js/services/planner-logic.js");
  const { subjectColor } = __r("js/services/covers.js");
  const { listSubjects } = __r("js/services/repo.js");
  const { modal, toast, confirmDialog, emptyState, pageHead, tabs, segmented, overflowMenu } = __r("js/components/ui.js");
  const { go } = __r("js/router.js");
  async function render(root, { params }) {
    const prefs = getPrefs();
    const lang = getLang();
    let view = params.view || "day";
    let date = params.date || ymd();
    const body = h("div");
    const head = h("div");
    root.append(head, body);
    if (params.newdoc || params.new) setTimeout(() => editTask(null, { documentId: params.newdoc || null }), 50);
    async function draw() {
      const [tasks, subjects, examList] = await Promise.all([db.getAll("tasks"), listSubjects(), loadExams()]);
      const subj = (id) => subjects.find((s) => s.id === id);
      const cur = parseYmd(date);
      const shift = (n) => {
        date = ymd(view === "month" ? new Date(cur.getFullYear(), cur.getMonth() + n, 1) : addDays(cur, view === "week" ? 7 * n : n));
        draw();
      };
      const label = view === "exams" ? t("exam_plan") : view === "month" ? fmtDate(cur, lang, { month: "long", year: "numeric" }) : view === "week" ? `${fmtDate(startOfWeek(cur, prefs.weekStart), lang, { month: "short", day: "numeric" })} \u2013 ${fmtDate(addDays(startOfWeek(cur, prefs.weekStart), 6), lang, { month: "short", day: "numeric" })}` : fmtDate(cur, lang);
      head.textContent = "";
      head.append(
        pageHead(t("nav_planner"), t("planner_sub"), h("button", { class: "btn btn-primary", "data-primary": "1", onclick: () => editTask(null), html: icon("plus") + `<span>${t("add_task")}</span>` })),
        h(
          "div",
          { class: "toolbar" },
          segmented([{ id: "day", label: t("daily") }, { id: "week", label: t("weekly") }, { id: "month", label: t("monthly") }, { id: "exams", label: t("exam_plan") }], view, (v) => {
            view = v;
            draw();
          }),
          h("button", { class: "btn ghost icon", "aria-label": t("previous"), onclick: () => shift(-1), html: icon(lang === "ar" ? "chevR" : "chevL") }),
          h("b", { style: { minWidth: "180px", textAlign: "center" } }, label),
          h("button", { class: "btn ghost icon", "aria-label": t("next"), onclick: () => shift(1), html: icon(lang === "ar" ? "chevL" : "chevR") }),
          h("button", { class: "btn ghost small", onclick: () => {
            date = ymd();
            draw();
          } }, t("today"))
        )
      );
      body.textContent = "";
      if (view === "exams") {
        await drawExams();
        return;
      }
      const taskEl = (k, d) => {
        var _a;
        const s = subj(k.subjectId);
        const mins = k.duration || durationFrom(k.start, k.end);
        return h(
          "div",
          { class: `task p-${k.priority || "med"}${k.done ? " done" : ""}`, style: s ? { borderInlineStartColor: subjectColor(s.name) } : null },
          h("label", { class: "ds-check" }, h("input", { type: "checkbox", checked: k.done, "aria-label": t("mark_done"), onchange: async () => {
            const full = tasks.find((x) => x.id === k.id);
            await db.put("tasks", toggleDone(full, d));
            if (!k.done) toast(t("task_completed"), "ok");
            draw();
          } })),
          h(
            "div",
            { class: "grow" },
            h("div", { class: "t-title bold" }, k.title),
            h(
              "div",
              { class: "small muted row wrap gap-s" },
              k.start ? h("span", null, `${k.start}${k.end ? "\u2013" + k.end : ""}`) : null,
              mins ? h("span", null, minutesToHM(mins)) : null,
              s ? h("span", { class: "chip" }, s.name) : null,
              k.repeat && k.repeat !== "none" ? h("span", { html: icon("repeat") }) : null,
              k.deadline ? h("span", { class: "chip warn" }, t("due_on", { d: k.deadline })) : null,
              k.priority === "high" ? h("span", { class: "chip err" }, t("prio_high")) : null,
              isOverdue(k, ymd()) ? h("span", { class: "chip err" }, t("overdue")) : null
            ),
            k.documentId || k.documentName ? h("a", { class: "small", href: k.documentId ? `#/library/doc/${k.documentId}` : null, html: icon("link") + " " + esc(k.documentName || "") }) : null,
            k.section || k.target ? h("div", { class: "small" }, [k.section ? `${t("study_section")}: ${k.section}` : "", k.target ? `${t("target")}: ${k.target}` : ""].filter(Boolean).join(" \xB7 ")) : null,
            ((_a = k.workLog) == null ? void 0 : _a.length) ? h("div", { class: "small muted" }, t("logged_minutes", { m: k.workLog.reduce((a, w) => a + w.minutes, 0) }) + (k.workLog.at(-1).note ? ` \u2014 ${k.workLog.at(-1).note}` : "")) : null
          ),
          h(
            "div",
            { class: "row gap-s" },
            h("button", { class: "btn icon secondary", title: t("start_session"), "aria-label": t("start_session"), onclick: () => go(`pomodoro?task=${k.id}`), html: icon("play") }),
            overflowMenu([
              { icon: "check", label: t("record_work"), run: () => logWork(k) },
              { icon: "edit", label: t("edit"), run: () => editTask(k) },
              { icon: "trash", label: t("delete"), danger: true, run: () => delTask(k) }
            ], { label: k.title })
          )
        );
      };
      if (view === "day") {
        const list = tasksOnDate(tasks, date);
        const Q = window.ApexQuality;
        if (Q) {
          const conflicts = Q.plannerConflicts(list);
          if (conflicts.length) body.append(h("div", { class: "banner err mb" }, h("b", null, lang === "ar" ? "\u062A\u0639\u0627\u0631\u0636 \u0641\u064A \u0627\u0644\u0645\u0648\u0627\u0639\u064A\u062F" : "Schedule conflicts"), conflicts.map((c) => h("div", { class: "small" }, `${c.aTitle} \xD7 ${c.bTitle} \xB7 ${c.overlapStart}\u2013${c.overlapEnd} (${c.overlapMinutes} ${lang === "ar" ? "\u062F\u0642\u064A\u0642\u0629" : "min"})`))));
          if (date === ymd()) {
            const carry = Q.carryOverTasks(tasks, ymd());
            if (carry.length) body.append(h("div", { class: "banner warn row wrap mb" }, h("span", { class: "grow" }, lang === "ar" ? `\u0639\u0646\u062F\u0643 ${carry.length} \u0645\u0647\u0645\u0629 \u0645\u062A\u0623\u062E\u0631\u0629 \u0645\u0646 \u0623\u064A\u0627\u0645 \u0633\u0627\u0628\u0642\u0629` : `${carry.length} overdue task(s) from earlier days`), h("button", { class: "btn small secondary", onclick: async (ev) => {
              ev.target.disabled = true;
              for (const ct of carry) await db.put("tasks", { ...ct, updated: Date.now() });
              toast(lang === "ar" ? "\u062A\u0645 \u062A\u0631\u062D\u064A\u0644 \u0627\u0644\u0645\u0647\u0627\u0645 \u0625\u0644\u0649 \u0627\u0644\u064A\u0648\u0645" : "Tasks carried to today", "ok");
              draw();
            } }, lang === "ar" ? "\u0631\u062D\u0651\u0644\u0647\u0627 \u0625\u0644\u0649 \u0627\u0644\u064A\u0648\u0645" : "Carry to today")));
          }
        }
        const soonExam = examList.filter((e) => e.date >= ymd()).sort((a, b) => a.date.localeCompare(b.date))[0];
        if (soonExam && daysUntil(soonExam.date) <= 7) body.append(h("div", { class: "banner warn row wrap" }, h("span", { class: "grow" }, t("exam_soon", { name: soonExam.title, when: daysUntil(soonExam.date) === 0 ? t("exam_today_word") : t("exam_days_left", { n: daysUntil(soonExam.date) }) })), h("button", { class: "btn small secondary", onclick: () => {
          view = "exams";
          draw();
        } }, t("exam_plan"))));
        const total = list.reduce((a, k) => a + (k.duration || durationFrom(k.start, k.end) || 0), 0);
        body.append(list.length ? h("div", null, h("p", { class: "muted mb" }, `${t("n_tasks", { n: list.length })} \xB7 ${t("planned")}: ${minutesToHM(total)} \xB7 ${t("completed")}: ${list.filter((k) => k.done).length}`), list.map((k) => taskEl(k, date))) : emptyState(t("no_tasks_day"), "empty-planner"));
      } else if (view === "week") {
        const start = startOfWeek(cur, prefs.weekStart);
        const wk = h("div", { class: "week" });
        for (let i = 0; i < 7; i++) {
          const d = addDays(start, i);
          const k = ymd(d);
          const list = tasksOnDate(tasks, k);
          wk.append(h("div", { class: "col" + (k === ymd() ? " today" : "") }, h("div", { class: "row mb" }, h("b", { class: "grow" }, fmtDate(d, lang, { weekday: "short", day: "numeric" })), h("button", { class: "btn icon ghost", "aria-label": t("add_task"), title: t("add_task"), onclick: () => editTask(null, { date: k }), html: icon("plus") })), list.map((x) => taskEl(x, k)), !list.length ? h("span", { class: "small muted" }, "\u2014") : null));
        }
        body.append(wk);
      } else {
        const cells = monthGrid(cur.getFullYear(), cur.getMonth(), prefs.weekStart);
        const cal = h("div", { class: "cal" });
        for (let i = 0; i < 7; i++) cal.append(h("div", { class: "dow" }, fmtDate(addDays(cells.length ? parseYmd(cells[0].date) : cur, i), lang, { weekday: "short" })));
        cells.forEach((c) => {
          const list = tasksOnDate(tasks, c.date);
          cal.append(h("div", { class: "day" + (c.inMonth ? "" : " other") + (c.date === ymd() ? " today" : ""), onclick: () => {
            date = c.date;
            view = "day";
            draw();
          } }, h("div", { class: "n" }, c.day), list.slice(0, 3).map((k) => h("span", { class: "pill" + (k.done ? " done" : "") }, k.title)), list.length > 3 ? h("span", { class: "small muted" }, `+${list.length - 3}`) : list.length ? h("span", { class: "small muted", style: { display: "none" } }, "") : null));
        });
        body.append(cal);
      }
    }
    const SC = __r("js/services/stats-calc.js");
    const { barChart } = __r("js/components/charts.js");
    const { showNow, requestPermission } = __r("js/services/notify.js");
    const xpByDate = (sessions, reviews, attempts, wb) => {
      const m = {};
      const add = (d, v) => {
        m[d] = (m[d] || 0) + v;
      };
      Object.entries(SC.msByDate(sessions)).forEach(([d, ms]) => add(d, Math.round(ms / 6e4)));
      reviews.forEach((r) => add(SC.ymdOf(r.ts), 3));
      attempts.forEach((a) => add(SC.ymdOf(a.ts), (a.score || 0) * 2));
      (wb || []).forEach((w) => add(SC.ymdOf(w.ts), (w.score || 0) * 2));
      return m;
    };
    const loadExams = () => db.kvGet("stats", "exam-plan", []).then((x) => Array.isArray(x) ? x : []);
    const daysUntil = (dateStr) => Math.round((parseYmd(dateStr) - parseYmd(ymd())) / 864e5);
    const upcoming0 = (exams, today) => exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
    async function editExam(exam, subjects) {
      const titleIn = h("input", { type: "text", value: exam ? exam.title : "" });
      const dateIn = h("input", { type: "date", value: exam ? exam.date : ymd(addDays(parseYmd(ymd()), 7)) });
      const subjSel = h("select", null, h("option", { value: "" }, t("none")), subjects.map((s) => h("option", { value: s.id, selected: !!exam && exam.subjectId === s.id }, s.name)));
      modal({
        title: exam ? t("edit") : t("exam_add"),
        body: h(
          "div",
          null,
          h("div", { class: "field" }, h("label", null, t("exam_title")), titleIn),
          h("div", { class: "grid cols-2" }, h("div", { class: "field" }, h("label", null, t("exam_date")), dateIn), h("div", { class: "field" }, h("label", null, t("subject")), subjSel))
        ),
        actions: [{ label: t("cancel"), kind: "ghost" }, { label: t("save"), onClick: async () => {
          const title = titleIn.value.trim();
          if (!title) {
            toast(t("field_required", { f: t("exam_title") }), "err");
            return false;
          }
          if (!dateIn.value) {
            toast(t("field_required", { f: t("exam_date") }), "err");
            return false;
          }
          const list = await loadExams();
          const rec = { id: exam ? exam.id : db.uid("exam"), title, date: dateIn.value, subjectId: subjSel.value || null, created: exam ? exam.created : Date.now() };
          await db.kvSet("stats", "exam-plan", exam ? list.map((x) => x.id === exam.id ? rec : x) : [...list, rec]);
          toast(t("saved"), "ok");
          draw();
        } }]
      });
    }
    async function drawExams() {
      const [cards, sessions, reviews, attempts, wbResults, exams, subjects] = await Promise.all([
        db.getAll("cards"),
        db.getAll("sessions"),
        db.getAll("reviews"),
        db.getAll("attempts"),
        db.kvGet("stats", "wb-results", []).then((x) => Array.isArray(x) ? x : []),
        loadExams(),
        listSubjects()
      ]);
      let focus = [];
      try {
        focus = (await __r("js/services/academic-core.js").briefing()).focus || [];
      } catch (e) {
      }
      const today = ymd();
      const subjName = (id) => (subjects.find((s) => s.id === id) || {}).name || "";
      const dueNow = cards.filter((c) => c.state !== "new" && !c.suspended && c.due <= Date.now()).length;
      const weakBox = h("div", { class: "card" }, h("h3", null, t("weak_title")));
      if (!focus.length && !dueNow) weakBox.append(h("p", { class: "small muted" }, t("weak_none")));
      else {
        if (dueNow) weakBox.append(h("p", null, t("weak_due_n", { n: dueNow })));
        if (focus.length) weakBox.append(h("div", { class: "row wrap gap-s" }, focus.map((f) => h("span", { class: "chip err" }, `${f.name} \xB7 ${Math.round((f.mastery.acc || 0) * 100)}%`))));
        weakBox.append(h(
          "div",
          { class: "row wrap mt" },
          h("button", { class: "btn small", onclick: () => go("flashcards/review/all") }, t("weak_review_now")),
          h("button", { class: "btn ghost small", onclick: async () => {
            const ok = await requestPermission();
            if (!ok) {
              toast(t("weak_remind_denied"), "err");
              return;
            }
            const parts = [dueNow ? t("weak_due_n", { n: dueNow }) : "", focus.length ? focus.map((f) => f.name).join("\u060C ") : ""].filter(Boolean);
            await showNow(t("weak_title"), parts.join(" \xB7 "));
            toast(t("weak_remind_on"), "ok");
          } }, t("weak_remind_btn"))
        ));
      }
      if (window.ApexPhase3) {
        const planHost = h("div", null);
        body.append(planHost);
        window.ApexPhase3.mountPlanCard(planHost, { db, subjects, exams: upcoming0(exams, today), toast, today }).catch((e) => {
          planHost.textContent = "\u062A\u0639\u0630\u0651\u0631 \u0641\u062A\u062D \u0628\u0637\u0627\u0642\u0629 \u062E\u0637\u0629 Gemini: " + (e.message || e);
        });
      }
      body.append(weakBox);
      const xpMap = xpByDate(sessions, reviews, attempts, wbResults);
      const d7 = SC.lastNDays(7);
      const prev7 = SC.lastNDays(14).slice(0, 7);
      const sum = (ds) => ds.reduce((a, d) => a + (xpMap[d] || 0), 0);
      const st = SC.streaks(SC.activeDates(sessions, reviews, attempts));
      body.append(h(
        "div",
        { class: "card" },
        h("h3", null, t("xp_title")),
        barChart(d7.map((d) => ({ label: fmtDate(parseYmd(d), lang, { weekday: "short" }), value: xpMap[d] || 0 })), { label: t("xp_title"), unit: " XP" }),
        h(
          "div",
          { class: "row wrap gap-s mt" },
          h("span", { class: "chip" }, t("xp_today", { n: xpMap[today] || 0 })),
          h("span", { class: "chip" }, t("xp_week", { n: sum(d7) })),
          h("span", { class: "chip" }, t("xp_prev_week", { n: sum(prev7) })),
          h("span", { class: "chip" }, t("xp_streak", { n: st.current }))
        ),
        h("p", { class: "small muted mt" }, t("xp_how"))
      ));
      const upcoming = exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
      body.append(h(
        "div",
        { class: "row" },
        h("h3", { class: "grow" }, t("exam_plan")),
        h("button", { class: "btn small", onclick: () => editExam(null, subjects), html: icon("plus") + `<span>${t("exam_add")}</span>` })
      ));
      if (!upcoming.length) {
        body.append(emptyState(t("exam_none"), "exam"));
        return;
      }
      upcoming.forEach((e) => {
        const d = daysUntil(e.date);
        body.append(h(
          "div",
          { class: "card exam-row" },
          h("b", { class: "grow" }, e.title + (e.subjectId ? ` \xB7 ${subjName(e.subjectId)}` : "")),
          h("span", { class: "chip" }, fmtDate(parseYmd(e.date), lang)),
          h("span", { class: "chip " + (d <= 3 ? "err" : d <= 7 ? "warn" : "") }, d === 0 ? t("exam_today_word") : t("exam_days_left", { n: d })),
          overflowMenu([
            { icon: "edit", label: t("edit"), run: () => editExam(e, subjects) },
            { icon: "trash", label: t("delete"), danger: true, run: async () => {
              if (await confirmDialog(t("exam_delete_confirm", { name: e.title }))) {
                await db.kvSet("stats", "exam-plan", (await loadExams()).filter((x) => x.id !== e.id));
                toast(t("deleted"));
                draw();
              }
            } }
          ], { label: e.title })
        ));
      });
      const exam = upcoming[0];
      const days = Math.max(0, daysUntil(exam.date));
      const dueByDay = {};
      let overdue = 0;
      cards.filter((c) => c.state !== "new" && !c.suspended).forEach((c) => {
        const d = SC.ymdOf(c.due);
        if (d <= today) overdue++;
        else dueByDay[d] = (dueByDay[d] || 0) + 1;
      });
      const newCount = cards.filter((c) => c.state === "new").length;
      const newPerDay = Math.ceil(newCount / Math.max(1, days));
      const planBox = h("div", { class: "card" }, h("h3", null, t("plan_for", { name: exam.title })));
      const rows = [];
      for (let i = 0; i <= Math.min(days, 13); i++) {
        const dStr = ymd(addDays(parseYmd(today), i));
        const due = (i === 0 ? overdue : 0) + (dueByDay[dStr] || 0);
        const weak = focus.length ? focus[i % focus.length].name : "";
        const mins = Math.min(240, Math.round(due * 0.5 + newPerDay + (weak ? 25 : 0))) || 25;
        rows.push({ dStr, due, weak, mins });
        planBox.append(h(
          "div",
          { class: "plan-row" },
          h("b", null, fmtDate(parseYmd(dStr), lang, { weekday: "short", day: "numeric", month: "short" })),
          h(
            "div",
            { class: "row wrap gap-s" },
            due ? h("span", { class: "chip" }, t("plan_due_cards", { n: due })) : null,
            newPerDay ? h("span", { class: "chip" }, t("plan_new_cards", { n: newPerDay })) : null,
            weak ? h("span", { class: "chip warn" }, t("plan_weak_topic", { name: weak })) : null,
            h("span", { class: "chip" }, t("plan_minutes", { n: mins })),
            !due && !newPerDay && !weak ? h("span", { class: "small muted" }, t("plan_rest")) : null
          )
        ));
      }
      planBox.append(h("button", { class: "btn mt", onclick: async () => {
        const r0 = rows[0];
        const mk = (title, duration) => db.create("tasks", { title, date: today, deadline: "", start: "", end: "", duration, priority: "high", subjectId: exam.subjectId || null, documentId: null, documentName: "", section: "", target: "", repeat: "none", repeatUntil: "", done: false }, "task");
        if (r0.due || newPerDay) await mk(t("plan_review_task", { n: r0.due + newPerDay }), Math.max(15, Math.round(r0.mins * 0.6)));
        if (r0.weak) await mk(t("plan_weak_task", { name: r0.weak }), 25);
        toast(t("plan_tasks_made"), "ok");
        view = "day";
        date = today;
        draw();
      } }, t("plan_make_tasks")));
      body.append(planBox);
    }
    async function logWork(k) {
      const m = modal({
        title: t("record_work"),
        body: h(
          "div",
          null,
          h("div", { class: "field" }, h("label", null, t("minutes_done")), h("input", { id: "lw_m", type: "number", min: 1, value: k.duration || 25 })),
          h("div", { class: "field" }, h("label", null, t("progress_note")), h("input", { id: "lw_n" })),
          k.documentId ? h("div", { class: "field" }, h("label", null, t("doc_progress_pct")), h("input", { id: "lw_p", type: "number", min: 0, max: 100, placeholder: "0-100" })) : null
        ),
        actions: [{ label: t("cancel"), kind: "ghost" }, { label: t("save"), onClick: async () => {
          const mins = Number(m.box.querySelector("#lw_m").value);
          if (!(mins > 0)) {
            toast(t("invalid_value"), "err");
            return false;
          }
          const note = m.box.querySelector("#lw_n").value.trim();
          const now = Date.now();
          await db.create("sessions", { start: now - mins * 6e4, end: now, duration: mins * 6e4, subjectId: k.subjectId || null, taskId: k.id, documentId: k.documentId || null, source: "manual", note }, "ses");
          await db.put("tasks", { ...k, workLog: [...k.workLog || [], { ts: now, minutes: mins, note }], updated: now });
          const p = m.box.querySelector("#lw_p");
          if (p && p.value !== "" && k.documentId) {
            const d = await db.get("documents", k.documentId);
            if (d) await db.put("documents", { ...d, progress: Math.max(0, Math.min(100, Number(p.value))) });
          }
          toast(t("saved"), "ok");
          draw();
        } }]
      });
    }
    async function delTask(k) {
      if (!await confirmDialog(t("confirm_delete_task", { name: k.title }))) return;
      await db.remove("tasks", k.id);
      toast(t("deleted"));
      draw();
    }
    async function editTask(k, preset = {}) {
      const [subjects, docs] = await Promise.all([listSubjects(), db.getAll("documents")]);
      const v = { title: "", date, start: "", end: "", duration: 60, priority: "med", repeat: "none", repeatUntil: "", deadline: "", subjectId: "", documentId: "", section: "", target: "", ...k || {}, ...preset };
      if (preset.documentId && !k) {
        const dd = docs.find((d) => d.id === preset.documentId);
        if (dd) {
          v.subjectId = dd.subjectId || "";
          v.title = v.title || `${t("study")}: ${dd.name}`;
        }
      }
      const F = {};
      const inp = (id, type, val, extra = {}) => F[id] = h("input", { id: "tk_" + id, type, value: val != null ? val : "", ...extra });
      const sel = (id, opts, val) => F[id] = h("select", { id: "tk_" + id }, opts.map(([a, b]) => h("option", { value: a, selected: String(a) === String(val != null ? val : "") }, b)));
      const docSel = () => {
        var _a, _b;
        const sid = F.subjectId.value;
        const cur = (_b = (_a = F.documentId) == null ? void 0 : _a.value) != null ? _b : v.documentId;
        const list = docs.filter((d) => d.kind !== "note" || true).filter((d) => !sid || d.subjectId === sid);
        const el = sel("documentId", [["", t("none")], ...list.map((d) => [d.id, d.name])], cur);
        return el;
      };
      const docWrap = h("div", { class: "field" });
      sel("subjectId", [["", t("none")], ...subjects.map((s) => [s.id, s.name])], v.subjectId);
      const redrawDoc = () => {
        docWrap.textContent = "";
        docWrap.append(h("label", null, t("library_document")), docSel());
      };
      F.subjectId.addEventListener("change", () => {
        if (F.documentId) F.documentId.value = "";
        redrawDoc();
      });
      F.documentId = { value: v.documentId };
      redrawDoc();
      const durEl = inp("duration", "number", v.duration, { min: 0, step: 5 });
      const startEl = inp("start", "time", v.start);
      const endEl = inp("end", "time", v.end);
      startEl.addEventListener("change", () => {
        if (startEl.value && durEl.value) endEl.value = endFrom(startEl.value, durEl.value);
      });
      durEl.addEventListener("change", () => {
        if (startEl.value && durEl.value) endEl.value = endFrom(startEl.value, durEl.value);
      });
      endEl.addEventListener("change", () => {
        const d = durationFrom(startEl.value, endEl.value);
        if (d) durEl.value = d;
      });
      const lbl = (l, el, cls = "field") => h("div", { class: cls }, h("label", null, l), el);
      const body2 = h(
        "div",
        null,
        lbl(t("title"), inp("title", "text", v.title)),
        h("div", { class: "grid cols-2" }, lbl(t("date"), inp("date", "date", v.date)), lbl(t("deadline"), inp("deadline", "date", v.deadline))),
        h("div", { class: "grid cols-3" }, lbl(t("start_time"), startEl), lbl(t("end_time"), endEl), lbl(t("duration_min"), durEl)),
        h("div", { class: "grid cols-2" }, lbl(t("priority"), sel("priority", [["high", t("prio_high")], ["med", t("prio_med")], ["low", t("prio_low")]], v.priority)), lbl(t("subject"), F.subjectId)),
        docWrap,
        h("div", { class: "grid cols-2" }, lbl(t("study_section"), inp("section", "text", v.section, { placeholder: t("section_ph") })), lbl(t("target"), inp("target", "text", v.target, { placeholder: t("target_ph") }))),
        h("div", { class: "grid cols-2" }, lbl(t("repeat"), sel("repeat", [["none", t("rep_none")], ["daily", t("rep_daily")], ["weekly", t("rep_weekly")], ["monthly", t("rep_monthly")]], v.repeat)), lbl(t("repeat_until"), inp("repeatUntil", "date", v.repeatUntil)))
      );
      modal({ title: k ? t("edit_task") : t("add_task"), body: body2, wide: true, actions: [{ label: t("cancel"), kind: "ghost" }, { label: t("save"), onClick: async () => {
        var _a;
        const title = F.title.value.trim();
        if (!title) {
          F.title.focus();
          toast(t("field_required", { f: t("title") }), "err");
          return false;
        }
        if (!F.date.value) {
          toast(t("field_required", { f: t("date") }), "err");
          return false;
        }
        if (F.start.value && F.end.value && durationFrom(F.start.value, F.end.value) === null) {
          toast(t("end_after_start"), "err");
          return false;
        }
        const docId = F.documentId.value || null;
        const dd = docs.find((d) => d.id === docId);
        const rec = { ...k || {}, title, date: F.date.value, deadline: F.deadline.value || "", start: F.start.value, end: F.end.value, duration: Number(F.duration.value) || 0, priority: F.priority.value, subjectId: F.subjectId.value || ((_a = dd == null ? void 0 : dd.subjectId) != null ? _a : null) || null, documentId: docId, documentName: (dd == null ? void 0 : dd.name) || (docId ? k == null ? void 0 : k.documentName : "") || "", section: F.section.value.trim(), target: F.target.value.trim(), repeat: F.repeat.value, repeatUntil: F.repeatUntil.value || "", done: (k == null ? void 0 : k.done) || false };
        if (k) await db.put("tasks", { ...rec, updated: Date.now() });
        else await db.create("tasks", rec, "task");
        toast(t("saved"), "ok");
        draw();
      } }] });
    }
    await draw();
  }
};
__d["js/features/pomodoro/pomodoro.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, ymd, minutesToHM, esc, startOfDay } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { getPrefs, setPref } = __r("js/services/prefs.js");
  const { showNow } = __r("js/services/notify.js");
  const { listSubjects } = __r("js/services/repo.js");
  const { toast, modal, pageHead, progressBar } = __r("js/components/ui.js");
  const { barChart } = __r("js/components/charts.js");
  const { ymdOf, dailySeries } = __r("js/services/stats-calc.js");
  const KEY = "pomo-state";
  const R = 122, C = 2 * Math.PI * R;
  const loadState = async () => db.kvGet("stats", KEY, null);
  const saveState = (s) => db.kvSet("stats", KEY, s);
  let tick = null, pomoVisHandler = null, completing = false;
  function beep() {
    try {
      __r("js/features/float/float-pomo.js").playBell();
    } catch (e) {
    }
  }
  function noiseRow(c) {
    var _a;
    const fl = __r("js/features/float/float-pomo.js");
    const ar = getLang() === "ar";
    const sel = h(
      "select",
      { onchange: async (e) => {
        fl.unlockNoise();
        await setPref("pomo", { ...getPrefs().pomo, noise: e.target.value });
        fl.syncNoise();
      } },
      fl.NOISE.map((k) => h("option", { value: k, selected: (c.noise || "off") === k }, fl.NOISE_LABEL[k][ar ? 0 : 1]))
    );
    const vol = h("input", { type: "range", min: 0, max: 100, value: Math.round(Number((_a = c.noiseVol) != null ? _a : 0.35) * 100), onchange: async (e) => {
      await setPref("pomo", { ...getPrefs().pomo, noiseVol: Number(e.target.value) / 100 });
      fl.syncNoise();
    } });
    const bellOn = h("input", { type: "checkbox", checked: c.sound !== false, style: { width: "auto", margin: 0 }, onchange: async (e) => {
      await setPref("pomo", { ...getPrefs().pomo, sound: e.target.checked });
      if (e.target.checked) fl.playBell();
    } });
    const tickOn = h("input", { type: "checkbox", checked: c.tick === true, style: { width: "auto", margin: 0 }, onchange: async (e) => {
      fl.unlockNoise();
      await setPref("pomo", { ...getPrefs().pomo, tick: e.target.checked });
    } });
    return h(
      "div",
      null,
      h(
        "div",
        { class: "grid cols-2", style: { width: "100%" } },
        h("div", null, h("label", null, ar ? "\u0627\u0644\u0636\u0648\u0636\u0627\u0621 \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u062A\u0631\u0643\u064A\u0632" : "Focus noise"), sel),
        h("div", null, h("label", null, ar ? "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0635\u0648\u062A" : "Volume"), vol)
      ),
      h(
        "div",
        { class: "row wrap mt", style: { gap: "18px" } },
        h("label", { class: "row" }, bellOn, h("span", null, ar ? "\u062C\u0631\u0633 \u0639\u0646\u062F \u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0648\u0642\u062A" : "Bell when time is up")),
        h("label", { class: "row" }, tickOn, h("span", null, ar ? "\u0635\u0648\u062A \u062F\u0642\u0627\u062A \u0627\u0644\u0633\u0627\u0639\u0629 \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u0645\u0624\u0642\u062A" : "Clock ticking sound while timing"))
      )
    );
  }
  async function render(root, { params }) {
    const prefs = getPrefs();
    const cfg = prefs.pomo;
    const subjects = await listSubjects();
    const tasks = (await db.getAll("tasks")).filter((x) => !x.done);
    let st = await loadState();
    const fresh = () => ({ phase: "focus", status: "idle", remainingMs: cfg.focus * 6e4, endsAt: null, startedAt: null, cycle: 0, subjectId: null, taskId: null, documentId: null, plannedMs: cfg.focus * 6e4, elapsedMs: 0 });
    if (!st || !st.phase) st = fresh();
    if (params.task) {
      const k = tasks.find((x) => x.id === params.task);
      if (k && st.status !== "running") {
        st = { ...fresh(), cycle: st.cycle || 0, taskId: k.id, subjectId: k.subjectId || null, documentId: k.documentId || null };
      }
    }
    if (params.doc && st.status !== "running") {
      const d = await db.get("documents", params.doc);
      if (d) st = { ...fresh(), cycle: st.cycle || 0, documentId: d.id, subjectId: d.subjectId || null };
    }
    if (params.min && st.status !== "running") {
      const m = Number(params.min);
      if (m > 0) {
        st = { ...fresh(), cycle: st.cycle || 0, subjectId: st.subjectId, remainingMs: m * 6e4, plannedMs: m * 6e4 };
      }
    }
    const durFor = (ph) => (ph === "focus" ? cfg.focus : ph === "long" ? cfg.long : cfg.short) * 6e4;
    const dial = h("div", { class: "dial" });
    const timeEl = h("b");
    const phaseEl = h("span");
    const dots = h("div", { class: "dots" });
    const btns = h("div", { class: "row wrap", style: { justifyContent: "center" } });
    dial.innerHTML = `<svg viewBox="0 0 260 260" aria-hidden="true"><circle class="bg" cx="130" cy="130" r="${R}"/></svg>`;
    const svgNS = "http://www.w3.org/2000/svg";
    const fgc = document.createElementNS(svgNS, "circle");
    fgc.setAttribute("class", "fg");
    fgc.setAttribute("cx", 130);
    fgc.setAttribute("cy", 130);
    fgc.setAttribute("r", R);
    fgc.setAttribute("stroke-dasharray", C);
    dial.querySelector("svg").append(fgc);
    dial.append(h("div", { class: "time" }, timeEl, phaseEl));
    const subjSel = h("select", { onchange: (e) => {
      st.subjectId = e.target.value || null;
      if (st.status === "idle") save();
      else save();
    } }, h("option", { value: "" }, t("no_subject")), subjects.map((s) => h("option", { value: s.id, selected: s.id === st.subjectId }, s.name)));
    const taskSel = h("select", { onchange: (e) => {
      st.taskId = e.target.value || null;
      const k = tasks.find((x) => x.id === st.taskId);
      if (k) {
        st.subjectId = k.subjectId || st.subjectId;
        st.documentId = k.documentId || null;
        subjSel.value = st.subjectId || "";
      }
      save();
    } }, h("option", { value: "" }, t("no_task")), tasks.map((k) => h("option", { value: k.id, selected: k.id === st.taskId }, k.title)));
    const hist = h("div");
    const today = h("div", { class: "grid cols-3" });
    const chart = h("div");
    const save = () => saveState(st).catch(() => {
    });
    const remaining = () => !st ? 0 : st.status === "running" ? Math.max(0, st.endsAt - Date.now()) : st.remainingMs;
    function paint() {
      const rem = remaining();
      const total = st.plannedMs || durFor(st.phase);
      const m = Math.floor(rem / 6e4), s = Math.ceil(rem % 6e4 / 1e3);
      const mm = s === 60 ? m + 1 : m, ss = s === 60 ? 0 : s;
      timeEl.textContent = `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
      phaseEl.textContent = t("phase_" + st.phase);
      fgc.setAttribute("stroke-dashoffset", C * (1 - Math.max(0, Math.min(1, rem / total))));
      dial.classList.toggle("break", st.phase !== "focus");
      document.title = st.status === "running" ? `${timeEl.textContent} \xB7 APEX 27` : "APEX 27";
      dots.textContent = "";
      for (let i = 0; i < cfg.every; i++) dots.append(h("i", { class: i < st.cycle % cfg.every || st.phase === "long" && i < cfg.every ? "on" : "" }));
      btns.textContent = "";
      const b = (ic, label, fn, cls = "") => h("button", { class: "btn " + cls, onclick: fn, html: icon(ic) + `<span>${esc(label)}</span>` });
      if (st.status === "running") btns.append(b("pause", t("pause"), pause));
      else if (st.status === "paused") btns.append(b("play", t("resume"), resume));
      else btns.append(b("play", t("start"), start));
      btns.append(b("reset", t("reset"), reset, "ghost"), b("skip", t("skip"), skip, "ghost"));
    }
    function start() {
      try {
        __r("js/features/float/float-pomo.js").unlockNoise();
      } catch (e) {
      }
      st.status = "running";
      st.startedAt = st.startedAt || Date.now();
      st.endsAt = Date.now() + st.remainingMs;
      save();
      paint();
    }
    function pause() {
      st.remainingMs = remaining();
      st.elapsedMs = st.plannedMs - st.remainingMs;
      st.status = "paused";
      st.endsAt = null;
      save();
      paint();
    }
    function resume() {
      start();
    }
    function reset() {
      st = { ...fresh(), cycle: st.cycle, subjectId: st.subjectId, taskId: st.taskId, documentId: st.documentId, phase: st.phase, remainingMs: durFor(st.phase), plannedMs: durFor(st.phase) };
      save();
      paint();
    }
    async function skip() {
      if (st.phase === "focus") {
        const spent = st.plannedMs - remaining();
        if (spent >= 6e4) await record(spent, false);
      }
      advance(false);
    }
    async function record(ms, completed) {
      const end = Date.now();
      const start0 = end - ms;
      await db.create("pomodoros", { start: start0, end, duration: ms, planned: st.plannedMs, kind: "focus", completed, subjectId: st.subjectId, taskId: st.taskId, documentId: st.documentId }, "pom");
      await db.create("sessions", { start: start0, end, duration: ms, subjectId: st.subjectId, taskId: st.taskId, documentId: st.documentId, source: "pomodoro" }, "ses");
      if (st.taskId) {
        const k = await db.get("tasks", st.taskId);
        if (k) await db.put("tasks", { ...k, workLog: [...k.workLog || [], { ts: end, minutes: Math.round(ms / 6e4), note: "" }], updated: end });
      }
      loadHist();
    }
    function advance(completedFocus, auto = false) {
      let next;
      let cycle = st.cycle;
      if (st.phase === "focus") {
        if (completedFocus) cycle++;
        next = completedFocus && cycle % cfg.every === 0 ? "long" : "short";
      } else next = "focus";
      st = { ...st, phase: next, cycle, status: "idle", startedAt: null, endsAt: null, remainingMs: durFor(next), plannedMs: durFor(next), elapsedMs: 0 };
      save();
      paint();
      if (auto && cfg.autoStart) start();
    }
    async function complete() {
      if (completing || st.status !== "running") return;
      completing = true;
      const wasFocus = st.phase === "focus";
      const planned = st.plannedMs;
      st.status = "idle";
      st.remainingMs = 0;
      try {
        beep();
        if (wasFocus) {
          await record(planned, true);
          showNow(t("focus_done_title"), t("focus_done_body"));
          toast(t("focus_done_title"), "ok");
        } else showNow(t("break_over_title"), t("break_over_body"));
      } catch (e) {
        toast((e == null ? void 0 : e.message) || "error", "err");
      } finally {
        completing = false;
      }
      advance(wasFocus, true);
    }
    const onThisPage = () => (location.hash || "").startsWith("#/pomodoro");
    clearInterval(tick);
    if (pomoVisHandler) document.removeEventListener("visibilitychange", pomoVisHandler);
    tick = setInterval(() => {
      if (!onThisPage()) {
        clearInterval(tick);
        tick = null;
        return;
      }
      if (st.status === "running") {
        if (remaining() <= 0) complete();
        else if (!document.hidden) paint();
      }
    }, 500);
    pomoVisHandler = () => {
      if (!onThisPage()) return;
      if (st.status === "running" && remaining() <= 0) complete();
      else paint();
    };
    document.addEventListener("visibilitychange", pomoVisHandler);
    async function loadHist() {
      const [poms, sessions] = await Promise.all([db.getAll("pomodoros"), db.getAll("sessions")]);
      const t0 = startOfDay();
      const wk0 = t0 - 6 * 864e5;
      const focus = poms.filter((p) => p.kind === "focus");
      const tdMs = focus.filter((p) => p.start >= t0).reduce((a, p) => a + p.duration, 0);
      const wkMs = focus.filter((p) => p.start >= wk0).reduce((a, p) => a + p.duration, 0);
      today.textContent = "";
      [[t("focus_today"), minutesToHM(tdMs / 6e4)], [t("focus_week"), minutesToHM(wkMs / 6e4)], [t("sessions_completed"), focus.filter((p) => p.completed && p.start >= t0).length]].forEach(([l, v]) => today.append(h("div", { class: "card stat" }, h("b", null, v), h("span", null, l))));
      const ser = dailySeries(sessions.filter((s) => s.source === "pomodoro"), 7);
      chart.textContent = "";
      chart.append(barChart(ser.map((d) => ({ label: d.date.slice(8), value: Math.round(d.ms / 6e4) })), { label: t("focus_week"), unit: " min" }));
      const recent = focus.sort((a, b) => b.start - a.start).slice(0, 8);
      hist.textContent = "";
      if (!recent.length) hist.append(h("p", { class: "muted" }, t("no_sessions_yet")));
      recent.forEach((p) => {
        const s = subjects.find((x) => x.id === p.subjectId);
        hist.append(h("div", { class: "list-item" }, h("div", { class: "ico", html: icon(p.completed ? "check" : "timer") }), h("div", { class: "grow" }, h("b", null, minutesToHM(p.duration / 6e4)), h("div", { class: "small muted" }, `${new Date(p.start).toLocaleString(getLang() === "ar" ? "ar-u-nu-latn" : "en-US", { dateStyle: "medium", timeStyle: "short" })}${s ? " \xB7 " + s.name : ""}`)), h("span", { class: "chip " + (p.completed ? "ok" : "warn") }, p.completed ? t("completed") : t("stopped_early"))));
      });
    }
    function settings() {
      const f = {};
      const num = (k, v, min, max) => f[k] = h("input", { type: "number", min, max, value: v });
      modal({
        title: t("pomo_settings"),
        body: h("div", null, h("div", { class: "grid cols-2" }, [["focus", t("focus_min"), cfg.focus, 1, 180], ["short", t("short_min"), cfg.short, 1, 60], ["long", t("long_min"), cfg.long, 1, 90], ["every", t("long_every"), cfg.every, 2, 12]].map(([k, l, v, a, b]) => h("div", { class: "field" }, h("label", null, l), num(k, v, a, b))))),
        actions: [{ label: t("cancel"), kind: "ghost" }, { label: t("save"), onClick: async () => {
          const nv = {};
          for (const k of ["focus", "short", "long", "every"]) {
            const n = Math.round(Number(f[k].value));
            if (!(n >= Number(f[k].min) && n <= Number(f[k].max))) {
              toast(t("invalid_value"), "err");
              return false;
            }
            nv[k] = n;
          }
          await setPref("pomo", { ...cfg, ...nv });
          Object.assign(cfg, nv);
          if (st.status === "idle") {
            st.remainingMs = durFor(st.phase);
            st.plannedMs = durFor(st.phase);
            save();
          }
          paint();
          toast(t("saved"), "ok");
        } }]
      });
    }
    const fl2 = __r("js/features/float/float-pomo.js");
    const floatLabel = () => fl2.isOn() ? getLang() === "ar" ? "\u0625\u062E\u0641\u0627\u0621 \u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0627\u0644\u0639\u0627\u0626\u0645" : "Hide floating focus timer" : getLang() === "ar" ? "\u0625\u0638\u0647\u0627\u0631 \u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0627\u0644\u0639\u0627\u0626\u0645" : "Show floating focus timer";
    const paintFloat = () => {
      floatBtn.className = fl2.isOn() ? "btn" : "btn ghost";
      floatBtn.title = floatLabel();
      floatBtn.setAttribute("aria-label", floatLabel());
    };
    const floatBtn = h("button", { type: "button", style: { width: "44px", height: "44px", padding: "0", borderRadius: "50%", display: "grid", placeItems: "center" }, onclick: () => {
      fl2.setOn(!fl2.isOn());
      paintFloat();
    }, html: icon("timer") });
    paintFloat();
    root.append(
      pageHead(t("nav_pomodoro"), t("pomodoro_sub"), floatBtn, h("button", { class: "btn ghost", onclick: settings, html: icon("settings") + `<span>${t("customize")}</span>` })),
      h(
        "div",
        { class: "split split-even" },
        h("div", { class: "card pomo" }, dial, dots, btns, noiseRow(cfg), h("div", { class: "grid cols-2", style: { width: "100%" } }, h("div", null, h("label", null, t("subject")), subjSel), h("div", null, h("label", null, t("linked_task")), taskSel))),
        h("div", { class: "grid" }, today, h("div", { class: "card" }, h("h3", { class: "mb" }, t("focus_week")), chart), h("div", { class: "card" }, h("h3", { class: "mb" }, t("session_history")), hist))
      )
    );
    paint();
    await loadHist();
    if (params.auto && st.status === "idle") start();
    if (st.status === "running" && remaining() <= 0) complete();
    return () => {
      clearInterval(tick);
      if (pomoVisHandler) document.removeEventListener("visibilitychange", pomoVisHandler);
      pomoVisHandler = null;
      document.title = "APEX 27";
    };
  }
};
__d["js/features/settings/settings.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, fmtBytes, esc } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { getPrefs, setPref } = __r("js/services/prefs.js");
  const { requestPermission, hasPermission, syncTaskReminders, syncReviewReminder, isNative, showNow } = __r("js/services/notify.js");
  const { APP_VERSION } = __r("js/services/backup-format.js");
  const { DB_VERSION, DATA_STORES } = __r("js/database/schema.js");
  const { toast, modal, confirmDialog, pageHead } = __r("js/components/ui.js");
  const { go } = __r("js/router.js");
  const AI = __r("js/services/ai-generate.js");
  async function render(root) {
    const p = getPrefs();
    const body = h("div", { class: "grid cols-2" });
    const sec = (ic, title, ...kids) => h("div", { class: "card" }, h("div", { class: "card-title", html: icon(ic) + `<h3>${esc(title)}</h3>` }), ...kids);
    const num = (key, label, min, max, get, set) => h("div", { class: "field" }, h("label", null, label), h("input", { type: "number", min, max, value: get(), onchange: async (e) => {
      const v = Math.round(Number(e.target.value));
      if (!(v >= min && v <= max)) {
        toast(t("invalid_value"), "err");
        e.target.value = get();
        return;
      }
      await set(v);
      toast(t("saved"), "ok");
    } }));
    const seg = (opts, cur, on) => h("div", { class: "seg", role: "tablist" }, opts.map(([v, l]) => h("button", { class: "chip" + (cur === v ? " sel" : ""), type: "button", role: "tab", "aria-selected": String(cur === v), onclick: () => on(v) }, l)));
    const notifState = h("p", { class: "small muted" });
    const refreshNotif = async () => {
      notifState.textContent = p.notif.enabled ? await hasPermission() ? t("notif_on") : t("notif_perm_missing") : t("notif_off");
    };
    body.append(
      sec("globe", t("language"), seg([["ar", "\u0627\u0644\u0639\u0631\u0628\u064A\u0629"], ["en", "English"]], p.lang, (v) => setPref("lang", v).then(() => go("settings")))),
      sec("moon", t("theme"), seg([["light", t("light")], ["dark", t("dark")]], p.theme, (v) => setPref("theme", v).then(() => go("settings")))),
      sec("target", getLang() === "ar" ? "\u0627\u0644\u062C\u0647\u0627\u0632" : "Device", h("div", { class: "field" }, seg([["phone", getLang() === "ar" ? "\u0647\u0627\u062A\u0641" : "Phone"], ["tablet", getLang() === "ar" ? "\u062A\u0627\u0628\u0644\u062A" : "Tablet"]], getPrefs().deviceType || "tablet", async (v) => {
        await setPref("deviceType", v);
        document.body.dataset.device = v;
        toast(t("saved"), "ok");
      }))),
      sec(
        "target",
        t("study_goals"),
        h("div", { class: "field" }, h("label", null, t("your_name")), h("input", { value: p.userName, onchange: async (e) => {
          await setPref("userName", e.target.value.trim());
          toast(t("saved"), "ok");
        } })),
        num("d", t("daily_goal_min"), 10, 1440, () => getPrefs().dailyStudyGoalMin, (v) => setPref("dailyStudyGoalMin", v)),
        num("w", t("weekly_goal_min"), 30, 10080, () => getPrefs().weeklyStudyGoalMin, (v) => setPref("weeklyStudyGoalMin", v))
      ),
      sec("cards", t("flashcard_goals"), num("r", t("daily_review_goal"), 5, 2e3, () => getPrefs().dailyReviewGoal, (v) => setPref("dailyReviewGoal", v)), num("n", t("new_per_day"), 0, 500, () => getPrefs().newPerDay, (v) => setPref("newPerDay", v))),
      sec(
        "timer",
        t("nav_pomodoro"),
        ...[["focus", t("focus_min"), 1, 180], ["short", t("short_min"), 1, 60], ["long", t("long_min"), 1, 90], ["every", t("long_every"), 2, 12]].map(([k, l, a, b]) => num(k, l, a, b, () => getPrefs().pomo[k], (v) => setPref("pomo", { ...getPrefs().pomo, [k]: v }))),
        h("label", { class: "row" }, h("input", { type: "checkbox", checked: p.pomo.autoStart, onchange: (e) => setPref("pomo", { ...getPrefs().pomo, autoStart: e.target.checked }) }), t("auto_start_next"))
      ),
      sec(
        "bell",
        t("notifications"),
        h("label", { class: "row field" }, h("input", { type: "checkbox", checked: p.notif.enabled, onchange: async (e) => {
          if (e.target.checked) {
            const ok = await requestPermission();
            if (!ok) {
              e.target.checked = false;
              toast(t("notif_denied"), "err");
              return;
            }
          }
          await setPref("notif", { ...getPrefs().notif, enabled: e.target.checked });
          await syncTaskReminders(await db.getAll("tasks"));
          if (e.target.checked && window.__apexPushSubscribe) window.__apexPushSubscribe();
          refreshNotif();
        } }), t("enable_task_reminders")),
        h("label", { class: "row field" }, h("input", { type: "checkbox", checked: p.notif.topics !== false, onchange: async (e) => {
          await setPref("notif", { ...getPrefs().notif, topics: e.target.checked });
        } }), t("notif_topics")),
        h("label", { class: "row field" }, t("notif_nudge_at"), h("input", { type: "time", value: p.notif.nudgeAt || "", onchange: async (e) => {
          await setPref("notif", { ...getPrefs().notif, nudgeAt: e.target.value });
          await syncReviewReminder();
        } })),
        h("label", { class: "row field" }, t("review_reminder_at"), h("input", { type: "time", value: p.notif.reviewAt || "", onchange: async (e) => {
          await setPref("notif", { ...getPrefs().notif, reviewAt: e.target.value });
          await syncReviewReminder();
        } })),
        num("l", t("remind_before_min"), 0, 1440, () => getPrefs().notif.leadMin, async (v) => {
          await setPref("notif", { ...getPrefs().notif, leadMin: v });
          await syncTaskReminders(await db.getAll("tasks"));
        }),
        notifState,
        h("button", { class: "btn ghost small", onclick: async () => {
          if (!await hasPermission() && !await requestPermission()) return toast(t("notif_denied"), "err");
          showNow("APEX 27", t("notif_test_body"));
        }, html: icon("bell") + `<span>${t("send_test")}</span>` }),
        !isNative() ? h("p", { class: "small muted mt-s" }, t("notif_web_note")) : null
      ),
      sec("planner", t("week_starts"), seg([[6, t("day_sat")], [0, t("day_sun")], [1, t("day_mon")]], p.weekStart, (v) => setPref("weekStart", v).then(() => go("settings"))))
    );
    const aiAr = getLang() === "ar";
    const aiStatus = h("p", { class: "small muted", role: "status" });
    const modelSel = h(
      "select",
      { "aria-label": aiAr ? "\u0646\u0645\u0648\u0630\u062C Gemini" : "Gemini model", onchange: (e) => {
        AI.setModel(e.target.value, "gemini");
        toast(t("saved"), "ok");
      } },
      (AI.GEMINI_MODELS || window.ApexGeminiModels).text.map((m) => h("option", { value: m.id, selected: AI.getModel("gemini") === m.id }, m.label))
    );
    const keyIn = h("input", { type: "password", autocomplete: "off", placeholder: AI.getKey("gemini") ? aiAr ? "\u0645\u0641\u062A\u0627\u062D \u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u2014 \u0627\u0644\u0635\u0642 \u062C\u062F\u064A\u062F\u064B\u0627 \u0644\u0644\u0627\u0633\u062A\u0628\u062F\u0627\u0644" : "Key saved on your device \u2014 paste a new one to replace" : "AIza\u2026", "aria-label": aiAr ? "\u0645\u0641\u062A\u0627\u062D Gemini" : "Gemini key" });
    const rememberKey = h("input", { type: "checkbox", checked: true });
    const testBtn = h("button", { class: "btn", type: "button", onclick: async () => {
      if (keyIn.value.trim()) {
        AI.setKey(keyIn.value.trim(), "gemini", { remember: rememberKey.checked });
        keyIn.value = "";
      }
      testBtn.disabled = true;
      aiStatus.textContent = aiAr ? "\u062C\u0627\u0631\u064D \u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0630\u0643\u0627\u0621\u2026" : "Testing AI\u2026";
      try {
        const r = await AI.geminiPing({ apiKey: AI.getKey("gemini"), model: AI.getModel("gemini") });
        aiStatus.textContent = (r.ok ? aiAr ? "\u2714 \u0627\u0644\u0630\u0643\u0627\u0621 \u064A\u0639\u0645\u0644: " : "\u2714 AI works: " : aiAr ? "\u2716 \u0627\u0644\u0630\u0643\u0627\u0621 \u0644\u0627 \u064A\u0639\u0645\u0644: " : "\u2716 AI failed: ") + String(r.text).slice(0, 400) + (r.ms ? ` (${r.ms}ms)` : "");
      } catch (e) {
        aiStatus.textContent = (aiAr ? "\u2716 \u0627\u0644\u0630\u0643\u0627\u0621 \u0644\u0627 \u064A\u0639\u0645\u0644: " : "\u2716 AI failed: ") + (e && e.message || e);
      }
      testBtn.disabled = false;
    } }, aiAr ? "\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0630\u0643\u0627\u0621" : "Test AI");
    const freeNames = { pollinations: "Pollinations", keyless: "KeylessAI proxy", puter: "Puter" };
    const freeRows = (AI.FREE_PROVIDERS || ["pollinations", "keyless", "puter"]).map((fp) => h(
      "label",
      { class: "row field", style: { gap: "8px", alignItems: "flex-start", flexWrap: "nowrap", cursor: "pointer" } },
      h("input", { type: "checkbox", checked: !!(AI.freeConsentOn && AI.freeConsentOn(fp)), onchange: (e) => {
        if (AI.setFreeConsent) AI.setFreeConsent(fp, e.target.checked);
        toast(t("saved"), "ok");
      } }),
      h("span", { class: "small" }, aiAr ? `\u0623\u0648\u0627\u0641\u0642 \u0635\u0631\u0627\u062D\u0629 \u0639\u0644\u0649 \u0625\u0631\u0633\u0627\u0644 \u0646\u0635 \u0627\u0644\u0645\u0631\u062C\u0639 \u0625\u0644\u0649 ${freeNames[fp]} (\u0645\u0632\u0648\u062F \u0645\u062C\u0627\u0646\u064A \u062E\u0627\u0631\u062C\u064A) \u0639\u0646\u062F \u0627\u0644\u062D\u0627\u062C\u0629` : `I explicitly consent to sending source text to ${freeNames[fp]} (free external provider) when needed`)
    ));
    body.append(sec(
      "ai",
      aiAr ? "\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A (Gemini)" : "AI (Gemini)",
      h("div", { class: "field" }, h("label", null, aiAr ? "\u0627\u0644\u0646\u0645\u0648\u0630\u062C (\u0625\u0639\u062F\u0627\u062F \u0648\u0627\u062D\u062F \u0644\u0643\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642)" : "Model (one setting for the whole app)"), modelSel),
      h("div", { class: "field" }, h("label", null, aiAr ? "\u0645\u0641\u062A\u0627\u062D Gemini \u2014 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0641\u0642\u0637" : "Gemini key \u2014 on your device only"), keyIn),
      h("label", { class: "row small", style: { gap: "8px" } }, rememberKey, aiAr ? "\u0627\u062D\u0641\u0638 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u062D\u0644\u064A\u064B\u0627 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632" : "Save the key locally on this device"),
      h("div", { class: "row wrap mt" }, testBtn),
      aiStatus,
      h("p", { class: "small muted" }, aiAr ? "\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0644\u0627 \u064A\u063A\u0627\u062F\u0631 \u062C\u0647\u0627\u0632\u0643 \u0625\u0644\u0627 \u062F\u0627\u062E\u0644 \u0637\u0644\u0628\u0627\u062A\u0643 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 \u0625\u0644\u0649 Google\u060C \u0648\u0644\u0627 \u064A\u062F\u062E\u0644 \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629. \u0625\u0646 \u0641\u0634\u0644 \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u062A\u064F\u0628\u0646\u0649 \u0627\u0644\u0634\u0631\u0627\u0626\u062D \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u062D\u0644\u064A\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0648\u062A\u064F\u0648\u0633\u0645 \xAB\u0645\u062D\u0644\u064A\xBB." : "The key never leaves your device except inside your direct requests to Google, and is excluded from backups. If generation fails, slides/cards are built locally from the source and labelled local."),
      h("h4", { class: "mt" }, aiAr ? "\u0627\u0644\u0645\u0632\u0648\u062F\u0648\u0646 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0648\u0646 \u0627\u0644\u062E\u0627\u0631\u062C\u064A\u0648\u0646 (\u0645\u063A\u0644\u0642\u0648\u0646 \u0627\u0641\u062A\u0631\u0627\u0636\u064A\u064B\u0627)" : "Free external providers (off by default)"),
      h("p", { class: "small muted" }, aiAr ? "\u0644\u0627 \u064A\u064F\u0631\u0633\u0644 \u0646\u0635 \u0623\u064A \u0645\u0631\u062C\u0639 \u0625\u0644\u0649 \u0645\u0632\u0648\u062F \u0645\u062C\u0627\u0646\u064A \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0623\u0628\u062F\u064B\u0627. \u0627\u0644\u062A\u0641\u0639\u064A\u0644 \u0647\u0646\u0627 \u0645\u0648\u0627\u0641\u0642\u0629 \u0635\u0631\u064A\u062D\u0629 \u0644\u0643\u0644 \u062C\u0647\u0629 \u0639\u0644\u0649 \u062D\u062F\u0629\u060C \u0648\u064A\u0645\u0643\u0646 \u0625\u0644\u063A\u0627\u0624\u0647\u0627 \u0641\u064A \u0623\u064A \u0648\u0642\u062A." : "Source text is never sent to a free provider automatically. Enabling here is explicit consent per destination, revocable anytime."),
      ...freeRows,
      h("h4", { class: "mt" }, aiAr ? "\u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 (FSRS)" : "Review (FSRS)"),
      h(
        "div",
        { class: "field" },
        h("label", null, aiAr ? "\u0647\u062F\u0641 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0627\u0644\u0645\u0637\u0644\u0648\u0628" : "Desired retention"),
        h(
          "select",
          { onchange: (e) => {
            localStorage.setItem("apex_desired_retention", e.target.value);
            toast(t("saved"), "ok");
          } },
          [["0.85", "85%"], ["0.9", "90%"], ["0.92", "92%"], ["0.95", "95%"]].map(([v, l]) => h("option", { value: v, selected: (localStorage.getItem("apex_desired_retention") || "0.9") === v }, l))
        )
      ),
      h("p", { class: "small muted" }, aiAr ? "\u0647\u062F\u0641 \u0623\u0639\u0644\u0649 = \u0645\u0631\u0627\u062C\u0639\u0627\u062A \u0623\u0642\u0631\u0628 \u0648\u0627\u062D\u062A\u0641\u0627\u0638 \u0623\u0642\u0648\u0649. \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A 90% \u0643\u0645\u0627 \u0643\u0627\u0646\u061B \u062A\u063A\u064A\u064A\u0631\u0647 \u064A\u0624\u062B\u0631 \u0641\u064A \u0627\u0644\u062C\u062F\u0648\u0644\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629 \u0641\u0642\u0637 \u0648\u0644\u0627 \u064A\u063A\u064A\u0651\u0631 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629." : "Higher target = sooner reviews, stronger retention. Default 90% as before; affects future scheduling only.")
    ));
    const usage = h("p", { class: "small muted" });
    (async () => {
      var _a, _b;
      try {
        const e = await ((_b = (_a = navigator.storage) == null ? void 0 : _a.estimate) == null ? void 0 : _b.call(_a));
        if (e) usage.textContent = t("storage_used", { u: fmtBytes(e.usage || 0), q: fmtBytes(e.quota || 0) });
      } catch {
      }
    })();
    const counts = h("div", { class: "small muted" });
    (async () => {
      const out = [];
      for (const s of DATA_STORES) {
        const n = await db.count(s);
        if (n) out.push(`${t("store_" + s)}: ${n}`);
      }
      counts.textContent = out.join(" \xB7 ") || t("no_data_yet");
    })();
    const dataAr = getLang() === "ar";
    const dataLine = h("p", { class: "small", role: "status" }, dataAr ? "\u062C\u0627\u0631\u064D \u062D\u0633\u0627\u0628 \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u064A\u0648\u0645\u2026" : "Counting today\u2026");
    const dataDayKey = () => {
      const d = /* @__PURE__ */ new Date();
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    };
    const swAsk = (type) => new Promise((res) => {
      try {
        const w = navigator.serviceWorker && navigator.serviceWorker.controller;
        if (!w) return res(null);
        const ch = new MessageChannel();
        const to = setTimeout(() => res(null), 4e3);
        ch.port1.onmessage = (e) => {
          clearTimeout(to);
          res(e.data);
        };
        w.postMessage({ type }, [ch.port2]);
      } catch (e) {
        res(null);
      }
    });
    const paintData = async () => {
      const led = await swAsk("apex-data-ledger");
      const day = led && led.days && led.days[dataDayKey()] || {};
      let relay = 0;
      try {
        const u = JSON.parse(localStorage.getItem("apex-data-usage-v1") || "{}");
        relay = u.days && u.days[dataDayKey()] && u.days[dataDayKey()].relay || 0;
      } catch (e) {
      }
      const mb = (b) => (b / 1048576).toFixed(b >= 10485760 ? 1 : 2);
      const upd = day.update || 0, packs = day.packs || 0;
      dataLine.textContent = dataAr ? `\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0628\u064A\u0627\u0646\u0627\u062A APEX \u0627\u0644\u064A\u0648\u0645 \u062A\u0642\u0631\u064A\u0628\u064B\u0627: ${mb(upd + packs + relay)} MB (\u062A\u062D\u062F\u064A\u062B\u0627\u062A ${mb(upd)} \xB7 \u062D\u0632\u0645 ${mb(packs)} \xB7 \u062F\u0631\u062F\u0634\u0629 \u0648\u0645\u0644\u0641\u0627\u062A ${mb(relay)}) \u2014 \u0639\u062F\u0651\u0627\u062F \u0645\u062D\u0644\u064A \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0641\u0642\u0637\u060C \u0644\u0627 \u064A\u062E\u0631\u062C \u0645\u0646\u0647 \u0634\u064A\u0621.` : `APEX data today (approx): ${mb(upd + packs + relay)} MB (updates ${mb(upd)} \xB7 packs ${mb(packs)} \xB7 chat & files ${mb(relay)}) \u2014 local counter only.`;
    };
    const dlPacksBtn = h("button", { class: "btn secondary", type: "button", onclick: async () => {
      dlPacksBtn.disabled = true;
      const w = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (!w) {
        toast(dataAr ? "\u0639\u0627\u0645\u0644 \u0627\u0644\u062E\u062F\u0645\u0629 \u063A\u064A\u0631 \u062C\u0627\u0647\u0632 \u0628\u0639\u062F" : "Service worker not ready", "err");
        dlPacksBtn.disabled = false;
        return;
      }
      toast(dataAr ? "\u062C\u0627\u0631\u064D \u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u062D\u0632\u0645 \u0627\u0644\u0646\u0627\u0642\u0635\u0629 \u0628\u0637\u0644\u0628\u0643\u2026" : "Downloading missing packs\u2026", "ok");
      await swAsk("apex-cache-optional");
      await swAsk("apex-anatomy-download");
      dlPacksBtn.disabled = false;
      paintData();
      toast(dataAr ? "\u0627\u0643\u062A\u0645\u0644 \u0641\u062D\u0635/\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u062D\u0632\u0645" : "Packs checked/downloaded", "ok");
    } }, dataAr ? "\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u062D\u0632\u0645 \u0627\u0644\u0622\u0646 (\u0628\u0636\u063A\u0637\u062A\u0643 \u0641\u0642\u0637)" : "Download packs now (only on your tap)");
    const resetDataBtn = h("button", { class: "btn ghost", type: "button", onclick: async () => {
      try {
        localStorage.removeItem("apex-data-usage-v1");
      } catch (e) {
      }
      await swAsk("apex-data-ledger-reset");
      paintData();
    } }, dataAr ? "\u062A\u0635\u0641\u064A\u0631 \u0627\u0644\u0639\u062F\u0651\u0627\u062F" : "Reset counter");
    body.append(sec(
      "backup",
      dataAr ? "\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A" : "Data usage",
      dataLine,
      h("p", { class: "small muted" }, dataAr ? "\u0627\u0644\u062D\u0632\u0645 \u0627\u0644\u0643\u0628\u064A\u0631\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629 + \u062A\u0634\u0631\u064A\u062D) \u0644\u0627 \u062A\u064F\u0646\u0632\u064E\u0651\u0644 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0639\u0644\u0649 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0647\u0627\u062A\u0641 \u0623\u0648 \u0627\u062A\u0635\u0627\u0644 \u0645\u062C\u0647\u0648\u0644 \u0627\u0644\u0646\u0648\u0639 \u2014 \u0641\u0642\u0637 \u0639\u0644\u0649 Wi-Fi \u0645\u0639\u0631\u0648\u0641\u060C \u0623\u0648 \u0628\u0636\u063A\u0637\u062A\u0643 \u0647\u0646\u0627. \u0627\u0644\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0623\u0633\u0627\u0633\u064A \u0627\u0644\u0635\u063A\u064A\u0631 \u064A\u0628\u0642\u0649 \u0643\u0645\u0627 \u0647\u0648." : "Large packs never auto-download on cellular or unknown connections \u2014 only on known Wi-Fi, or by your tap here."),
      h("div", { class: "row wrap mt" }, dlPacksBtn, resetDataBtn)
    ));
    paintData();
    body.append(
      sec("info", getLang() === "ar" ? "\u0645\u0633\u0627\u0639\u062F\u0629" : "Help", h("p", { class: "small muted" }, getLang() === "ar" ? "\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0648\u062F\u0644\u064A\u0644 APEX \u0627\u0644\u0645\u0646\u0638\u0645 \u0644\u0643\u0644 \u0627\u0644\u0623\u0642\u0633\u0627\u0645." : "Contact information and the organized APEX guide for every section."), h("div", { class: "row wrap mt" }, h("button", { class: "btn secondary", type: "button", onclick: () => go("help"), html: icon("info") + `<span>${getLang() === "ar" ? "\u0645\u0633\u0627\u0639\u062F\u0629 \u2014 \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0648\u0627\u0644\u062F\u0644\u064A\u0644" : "Help \u2014 contact & guide"}</span>` }))),
      sec("backup", t("data_management"), usage, counts, h("div", { class: "row wrap mt" }, h("button", { class: "btn secondary", onclick: () => go("backup"), html: icon("backup") + `<span>${t("nav_backup")}</span>` }))),
      h("div", { class: "ds-danger-zone" }, h("div", { class: "card-title", html: icon("warn") + `<h3>${getLang() === "ar" ? "\u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u062E\u0637\u0631" : "Danger zone"}</h3>` }), h("p", { class: "small muted mb" }, getLang() === "ar" ? "\u0625\u062C\u0631\u0627\u0621\u0627\u062A \u0644\u0627 \u064A\u0645\u0643\u0646 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0639\u0646\u0647\u0627. \u062E\u0630 \u0646\u0633\u062E\u0629 \u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u0623\u0648\u0644\u0627\u064B." : "Irreversible actions. Take a backup first."), h("button", { class: "btn danger", onclick: wipe, html: icon("trash") + `<span>${t("erase_all")}</span>` })),
      sec("info", getLang() === "ar" ? "\u0645\u0627 \u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644\u061F" : "What works offline?", h("table", { class: "t" }, [
        [getLang() === "ar" ? "\u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0648\u0627\u0644\u0642\u0631\u0627\u0621\u0629" : "Library & reading", getLang() === "ar" ? "\u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644" : "Works offline"],
        [getLang() === "ar" ? "\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629" : "Flashcards & review", getLang() === "ar" ? "\u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644" : "Works offline"],
        [getLang() === "ar" ? "\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0648\u0628\u0646\u0643 \u0627\u0644\u0623\u0633\u0626\u0644\u0629" : "Exams & question bank", getLang() === "ar" ? "\u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644" : "Works offline"],
        [getLang() === "ar" ? "\u0627\u0644\u0645\u062E\u0637\u0637 \u0648\u0627\u0644\u0645\u0647\u0627\u0645" : "Planner & tasks", getLang() === "ar" ? "\u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644" : "Works offline"],
        [getLang() === "ar" ? "APEX RUN" : "APEX RUN", getLang() === "ar" ? "\u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644" : "Works offline"],
        [getLang() === "ar" ? "\u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A" : "Backup", getLang() === "ar" ? "\u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644 (\u0645\u0644\u0641 \u0645\u062D\u0644\u064A)" : "Works offline (local file)"],
        [getLang() === "ar" ? "\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A" : "AI assistant", getLang() === "ar" ? "\u064A\u062D\u062A\u0627\u062C \u0627\u062A\u0635\u0627\u0644\u0627\u064B" : "Needs network"],
        [getLang() === "ar" ? "\u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0635\u0648\u062A\u064A (\u062A\u0648\u0644\u064A\u062F)" : "Audio lecture (generation)", getLang() === "ar" ? "\u064A\u062D\u062A\u0627\u062C \u0627\u062A\u0635\u0627\u0644\u0627\u064B \u2014 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644" : "Needs network \u2014 playback offline"],
        [getLang() === "ar" ? "\u0645\u062A\u0631\u062C\u0645 \u0627\u0644\u0641\u064A\u062F\u064A\u0648" : "Video translator", getLang() === "ar" ? "\u064A\u062D\u062A\u0627\u062C \u0627\u062A\u0635\u0627\u0644\u0627\u064B \u2014 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644" : "Needs network \u2014 playback offline"],
        [getLang() === "ar" ? "\u0627\u0644\u0627\u062C\u062A\u0645\u0627\u0639\u064A" : "Social", getLang() === "ar" ? "\u064A\u062D\u062A\u0627\u062C \u0627\u062A\u0635\u0627\u0644\u0627\u064B" : "Needs network"]
      ].map(([a, b]) => h("tr", null, h("td", null, a), h("td", { class: "muted" }, b))))),
      sec("info", t("about"), h("button", { class: "btn secondary", type: "button", onclick: async () => {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          if (!reg) {
            location.reload();
            return;
          }
          const done = new Promise((r) => {
            navigator.serviceWorker.addEventListener("controllerchange", r, { once: true });
            setTimeout(r, 12e3);
          });
          await reg.update();
          const w = reg.waiting || reg.installing;
          if (w) {
            const send = () => {
              try {
                w.postMessage({ type: "apex-skip-waiting" });
              } catch (e) {
              }
            };
            if (w.state === "installed") send();
            else w.addEventListener("statechange", () => {
              if (w.state === "installed") send();
            });
          }
          await done;
        } catch (e) {
        }
        location.reload();
      } }, getLang() === "ar" ? "\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0622\u0646 (v" + APP_VERSION + ")" : "Check for update now (v" + APP_VERSION + ")"), h("img", { src: "assets/icons/logo.svg", alt: "APEX 27", style: { width: "220px", maxWidth: "100%" } }), h("p", { class: "mt-s" }, t("tagline")), h("table", { class: "t" }, [[t("version"), APP_VERSION], [t("db_version"), DB_VERSION], [t("platform"), isNative() ? "Android (Capacitor)" : "Web / PWA"], [t("works_offline"), "service-worker" in navigator ? "\u2713" : "\u2014"]].map(([a, b]) => h("tr", null, h("td", { class: "muted" }, a), h("td", null, String(b))))))
    );
    root.append(pageHead(t("nav_settings"), t("settings_sub")), body);
    refreshNotif();
    async function wipe() {
      if (!await confirmDialog(t("erase_warning"))) return;
      const m = modal({ title: t("erase_all"), body: h("div", null, h("p", { class: "mb" }, t("erase_type", { w: "ERASE" })), h("input", { id: "wipe_in" })), actions: [{ label: t("cancel"), kind: "ghost" }, { label: t("erase_all"), kind: "danger", onClick: async () => {
        if (m.box.querySelector("#wipe_in").value.trim() !== "ERASE") {
          toast(t("erase_mismatch"), "err");
          return false;
        }
        for (const s of [...DATA_STORES.filter((x) => x !== "prefs"), "blobs"]) await db.clearStore(s);
        try {
          Object.keys(localStorage).filter((k) => /fariss_ai_key|fariss_img_key|apex_social_(session|verifier|queue)/.test(k)).forEach((k) => localStorage.removeItem(k));
        } catch (e) {
        }
        for (const extra of ["apex-bridge", "apex-wb-cache", "apex-videotr", "apex-audiolec"]) {
          try {
            indexedDB.deleteDatabase(extra);
          } catch (e) {
          }
        }
        toast(t("erased"), "ok");
        setTimeout(() => location.reload(), 500);
      } }] });
    }
  }
};
__d["js/features/statistics/statistics.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, ymd, minutesToHM, download, esc } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { getPrefs } = __r("js/services/prefs.js");
  const { totalStudyMs, unionMs, msByDate, dailySeries, weeklySeries, activeDates, streaks, subjectStudyMs, subjectProgress, examSeries, avg, reviewsByDate, ymdOf, lastNDays } = __r("js/services/stats-calc.js");
  const { retention } = __r("js/services/srs.js");
  const { barChart, lineChart, donut, heatmap } = __r("js/components/charts.js");
  const { subjectColor } = __r("js/services/covers.js");
  const { emptyState, pageHead, progressBar, toast } = __r("js/components/ui.js");
  const { listSubjects } = __r("js/services/repo.js");
  async function readingCard(sessions, pre) {
    const isAr = (document.documentElement.lang || "ar") !== "en";
    const reading = sessions.filter((x) => x.source === "reading");
    if (!reading.length) return h("div", null);
    const [docs, notes, exams, decks] = pre || await Promise.all([db.getAll("documents"), db.getAll("notes"), db.getAll("exams"), db.getAll("decks")]);
    const KIND = { doc: isAr ? "\u0645\u0644\u0641" : "File", note: isAr ? "\u0645\u0644\u0627\u062D\u0638\u0629" : "Note", exam: isAr ? "\u0627\u0645\u062A\u062D\u0627\u0646" : "Exam", deck: isAr ? "\u0628\u0637\u0627\u0642\u0627\u062A" : "Cards", ai: isAr ? "\u0634\u0631\u062D \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A" : "AI explanation" };
    const ALL = { note: isAr ? "\u0643\u0644 \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A" : "All notes", exam: isAr ? "\u0643\u0644 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A" : "All exams", deck: isAr ? "\u0643\u0644 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A" : "All cards", ai: isAr ? "\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A" : "AI assistant" };
    const nameOf = (k, id) => {
      if (id === "all") return ALL[k] || KIND[k];
      const list = k === "doc" ? docs : k === "note" ? notes : k === "exam" ? exams : k === "deck" ? decks : [];
      const f = list.find((x) => x.id === id);
      return f ? f.name || f.title || KIND[k] : ALL[k] || KIND[k];
    };
    const groups = {};
    for (const x of reading) {
      const k = x.kind + "|" + x.refId;
      (groups[k] || (groups[k] = { kind: x.kind, refId: x.refId, list: [] })).list.push(x);
    }
    const rows = Object.values(groups).map((g) => ({ kind: g.kind, name: nameOf(g.kind, g.refId), ms: unionMs(g.list) })).sort((a, b) => b.ms - a.ms);
    const pomo = sessions.filter((x) => x.source === "pomodoro");
    const readingMs = unionMs(reading), pomoMs = unionMs(pomo);
    const overlap = Math.max(0, readingMs + pomoMs - unionMs([...reading, ...pomo]));
    const max = Math.max(1, ...rows.map((r) => r.ms));
    return h(
      "div",
      { class: "card mb" },
      h(
        "div",
        { class: "row wrap small mb-s" },
        h("b", null, isAr ? "\u0648\u0642\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u062D\u0633\u0628 \u0627\u0644\u062D\u0627\u062C\u0629" : "Study time by item"),
        h("span", { class: "muted" }, ` \xB7 ${isAr ? "\u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0648\u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645" : "Reading and use"}: ${minutesToHM(readingMs / 6e4)} \xB7 ${isAr ? "\u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632" : "Focus timer"}: ${minutesToHM(pomoMs / 6e4)} \xB7 ${isAr ? "\u062A\u062F\u0627\u062E\u0644 \u0645\u062D\u0633\u0648\u0628 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629" : "overlap counted once"}: ${minutesToHM(overlap / 6e4)}`)
      ),
      ...rows.map((r) => h(
        "div",
        { class: "mb-s" },
        h("div", { class: "row small" }, h("span", { class: "grow" }, h("b", null, r.name), h("span", { class: "muted" }, `  ${KIND[r.kind] || ""}`)), h("b", null, minutesToHM(r.ms / 6e4))),
        h("div", { style: { height: "6px", background: "#e5e7eb", borderRadius: "4px", overflow: "hidden", marginTop: "4px" } }, h("div", { style: { width: (r.ms / max * 100).toFixed(1) + "%", height: "100%", background: "#7c3aed" } }))
      ))
    );
  }
  const _fin = (v) => typeof v === "number" && Number.isFinite(v) ? v : null;
  function _cleanSessions(list) {
    const out = [];
    for (const x of Array.isArray(list) ? list : []) {
      const start = _fin(x && x.start);
      if (start === null || start <= 0) continue;
      let dur = _fin(x.duration);
      if (dur === null || dur < 0) dur = 0;
      let end = _fin(x.end);
      if (end === null || end < start || end > start + 7 * 864e5) end = start + dur;
      if (end <= start && dur > 0) end = start + dur;
      out.push({ ...x, start, end, duration: Math.max(0, end - start) || dur });
    }
    return out;
  }
  const _cleanTs = (list) => (Array.isArray(list) ? list : []).filter((x) => x && _fin(x.ts) !== null && x.ts > 0);
  async function _lightDocs() {
    try {
      const idb = await db.openDB();
      return await new Promise((res, rej) => {
        const out = [];
        const req = idb.transaction("documents", "readonly").objectStore("documents").openCursor();
        req.onsuccess = () => {
          const c = req.result;
          if (!c) return res(out);
          const d = c.value || {};
          out.push({ id: d.id, name: d.name, title: d.title, kind: d.kind, subjectId: d.subjectId, progress: _fin(d.progress) || 0 });
          c.continue();
        };
        req.onerror = () => rej(req.error);
      });
    } catch (e) {
      return (await db.getAll("documents")).map((d) => ({ id: d.id, name: d.name, title: d.title, kind: d.kind, subjectId: d.subjectId, progress: _fin(d.progress) || 0 }));
    }
  }
  async function render(root) {
    const isAr0 = getLang() === "ar";
    const shell = h("div", { class: "card empty", role: "status" }, h("p", { class: "muted" }, isAr0 ? "\u062C\u0627\u0631\u064D \u062D\u0633\u0627\u0628 \u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A\u0643 \u0645\u0646 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632\u2026" : "Calculating your statistics from your on-device data\u2026"));
    root.append(pageHead(t("nav_stats"), t("stats_sub")), shell);
    let sessions, tasks, reviews, attempts, pomos, docs, subjects, notes, exams, decks;
    try {
      const safe = async (name, fn) => {
        try {
          return await fn();
        } catch (e) {
          console.warn("stats: store failed", name, e);
          return [];
        }
      };
      [sessions, tasks, reviews, attempts, pomos, docs, subjects, notes, exams, decks] = await Promise.all([
        safe("sessions", () => db.getAll("sessions")),
        safe("tasks", () => db.getAll("tasks")),
        safe("reviews", () => db.getAll("reviews")),
        safe("attempts", () => db.getAll("attempts")),
        safe("pomodoros", () => db.getAll("pomodoros")),
        safe("documents", _lightDocs),
        safe("subjects", () => listSubjects()),
        safe("notes", () => db.getAll("notes")),
        safe("exams", () => db.getAll("exams")),
        safe("decks", () => db.getAll("decks"))
      ]);
    } catch (e) {
      shell.textContent = "";
      shell.append(
        h("h2", null, isAr0 ? "\u062A\u0639\u0630\u0651\u0631 \u062D\u0633\u0627\u0628 \u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A" : "Statistics could not be calculated"),
        h("p", { class: "muted" }, isAr0 ? "\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0642\u0631\u0627\u0621\u0629 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u0645\u062D\u0644\u064A\u0629. \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0644\u0645 \u062A\u064F\u062D\u0630\u0641 \u0648\u0644\u0645 \u062A\u062A\u063A\u064A\u0651\u0631. \u062C\u0631\u0651\u0628 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629\u060C \u0648\u0625\u0646 \u062A\u0643\u0631\u0631 \u0627\u0644\u062E\u0637\u0623 \u0623\u0639\u062F \u0641\u062A\u062D \u0627\u0644\u062A\u0637\u0628\u064A\u0642." : "An error occurred reading your local data. Nothing was deleted or changed. Try again, and reopen the app if it repeats."),
        h("button", { class: "btn", type: "button", onclick: () => {
          root.textContent = "";
          render(root);
        } }, isAr0 ? "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629" : "Retry")
      );
      return;
    }
    shell.remove();
    root.textContent = "";
    sessions = _cleanSessions(sessions);
    reviews = _cleanTs(reviews);
    attempts = _cleanTs(attempts).map((a) => ({ ...a, total: Math.max(0, _fin(a.total) || 0), score: Math.min(Math.max(0, _fin(a.score) || 0), Math.max(0, _fin(a.total) || 0)) }));
    pomos = (Array.isArray(pomos) ? pomos : []).filter((x) => x && _fin(x.start) !== null).map((x) => ({ ...x, duration: Math.max(0, _fin(x.duration) || 0) }));
    tasks = (Array.isArray(tasks) ? tasks : []).filter(Boolean).map((k) => ({ ...k, doneDates: Array.isArray(k.doneDates) ? k.doneDates : [] }));
    const today = ymd();
    const byDate = msByDate(sessions);
    const month = today.slice(0, 7);
    const monthMs = Object.entries(byDate).filter(([k]) => k.startsWith(month)).reduce((a, [, v]) => a + v, 0);
    const todayMs = byDate[today] || 0;
    const wkMs = weeklySeries(sessions, 1, today)[0].ms;
    const done = tasks.reduce((a, k) => a + (k.repeat && k.repeat !== "none" ? (k.doneDates || []).length : k.done ? 1 : 0), 0);
    const ret = retention(reviews);
    const exAvg = attempts.length ? Math.round(avg(attempts.map((a) => a.total ? 100 * a.score / a.total : 0))) : null;
    const dates = activeDates(sessions, reviews, attempts);
    const st = streaks(dates, today);
    const focusN = pomos.filter((p) => p.kind === "focus" && p.completed).length;
    const lang = getLang();
    const tile = (ic, v, l, sub) => h("div", { class: "card stat" }, h("div", { html: icon(ic), style: { color: "var(--accent)" } }), h("b", null, v), h("span", null, l), sub ? h("span", { class: "small" }, sub) : null);
    const hasAny = sessions.length || reviews.length || attempts.length || tasks.length;
    root.append(pageHead(t("nav_stats"), t("stats_sub"), h("button", { class: "btn ghost", onclick: exportCsv, html: icon("download") + `<span>${t("export_stats_csv")}</span>` })));
    root.append(h(
      "div",
      { class: "grid cols-4 mb" },
      tile("clock", (totalStudyMs(sessions) / 36e5).toFixed(1) + " h", t("total_hours")),
      tile("target", minutesToHM(todayMs / 6e4), t("today"), t("of_goal", { m: getPrefs().dailyStudyGoalMin })),
      tile("stats", minutesToHM(wkMs / 6e4), t("this_week"), t("of_goal", { m: getPrefs().weeklyStudyGoalMin })),
      tile("planner", minutesToHM(monthMs / 6e4), t("this_month")),
      tile("check", done, t("completed_tasks"), t("of_n", { n: tasks.length })),
      tile("cards", reviews.length, t("cards_reviewed"), ret === null ? t("no_retention_yet") : t("retention") + ": " + Math.round(ret * 100) + "%"),
      tile("exam", exAvg === null ? "\u2014" : exAvg + "%", t("avg_exam_score"), t("attempts_n", { n: attempts.length })),
      tile("flame", st.current, t("study_streak"), t("best_streak", { n: st.best }))
    ));
    try {
      root.append(await readingCard(sessions, [docs, notes, exams, decks]));
    } catch (e) {
      console.warn("stats: reading card failed", e);
    }
    if (!hasAny) {
      const arE = getLang() === "ar";
      root.append(h(
        "div",
        { class: "card mb", role: "status" },
        h("h3", { class: "mb" }, arE ? "\u0644\u0633\u0647 \u0645\u0627 \u0641\u064A \u0623\u0631\u0642\u0627\u0645 \u2014 \u0648\u062F\u0647 \u0637\u0628\u064A\u0639\u064A \u0641\u064A \u0627\u0644\u0628\u062F\u0627\u064A\u0629" : "No numbers yet \u2014 that is normal at the start"),
        h("p", { class: "muted" }, arE ? "\u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u0647\u0646\u0627 \u062A\u064F\u062D\u0633\u0628 \u0645\u0646 \u0646\u0634\u0627\u0637\u0643 \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637\u060C \u0648\u0645\u0627 \u0628\u0646\u062E\u062A\u0631\u0639 \u0623\u0631\u0642\u0627\u0645. \u0639\u0634\u0627\u0646 \u062A\u0628\u062F\u0623 \u062A\u062A\u062C\u0645\u0639: \u0627\u0642\u0631\u0623 \u0645\u0644\u0641\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629 (\u0632\u0645\u0646 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u064A\u064F\u062D\u0633\u0628 \u0648\u0627\u0646\u062A \u0641\u0627\u062A\u062D \u0648\u0628\u062A\u062A\u0641\u0627\u0639\u0644)\u060C \u0623\u0648 \u0634\u063A\u0651\u0644 \u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632\u060C \u0623\u0648 \u0631\u0627\u062C\u0639 \u0628\u0637\u0627\u0642\u0627\u062A\u060C \u0623\u0648 \u0623\u062F\u0650\u0651 \u0627\u0645\u062A\u062D\u0627\u0646\u064B\u0627 \u2014 \u0648\u0627\u0631\u062C\u0639 \u0647\u0646\u0627 \u062D\u062A\u0644\u0642\u0649 \u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0638\u0647\u0631\u062A." : "Statistics here are calculated only from your real activity on this device; we never invent numbers. To start accumulating: read a file in the library (reading time counts while it is open and you interact), run the focus timer, review cards, or take an exam \u2014 then come back and the numbers will be here.")
      ));
    }
    const grid = h("div", { class: "grid cols-2" });
    const card = (title, ...k) => h("div", { class: "card" }, h("h3", { class: "mb" }, title), ...k);
    const dayLabel = (d) => d.slice(8);
    grid.append(
      card(t("daily_hours"), barChart(dailySeries(sessions, 14, today).map((d) => ({ label: dayLabel(d.date), value: +(d.ms / 36e5).toFixed(2) })), { label: t("daily_hours"), unit: " h" })),
      card(t("weekly_hours"), barChart(weeklySeries(sessions, 8, today).map((w) => ({ label: w.end.slice(5), value: +(w.ms / 36e5).toFixed(1) })), { label: t("weekly_hours"), unit: " h" }))
    );
    const months = [];
    const d0 = /* @__PURE__ */ new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(d0.getFullYear(), d0.getMonth() - i, 1);
      const k = ymd(d).slice(0, 7);
      months.push({ label: k.slice(5), value: +(Object.entries(byDate).filter(([x]) => x.startsWith(k)).reduce((a, [, v]) => a + v, 0) / 36e5).toFixed(1) });
    }
    grid.append(card(t("monthly_hours"), barChart(months, { label: t("monthly_hours"), unit: " h" })));
    const sm = subjectStudyMs(sessions);
    const segs = Object.entries(sm).filter(([, v]) => v > 0).map(([k, v]) => {
      var _a, _b;
      return { label: ((_a = subjects.find((s) => s.id === k)) == null ? void 0 : _a.name) || t("no_subject"), value: Math.round(v / 6e4), color: k === "_none" ? "#94A3B8" : subjectColor(((_b = subjects.find((s) => s.id === k)) == null ? void 0 : _b.name) || k) };
    });
    grid.append(card(t("time_by_subject"), segs.length ? h("div", { class: "row wrap" }, donut(segs, { center: minutesToHM(segs.reduce((a, s) => a + s.value, 0)) }), h("div", { class: "legend", style: { flexDirection: "column" } }, segs.map((s) => h("span", null, h("i", { class: "dot", style: { background: s.color } }), " " + s.label + " \u2014 " + minutesToHM(s.value))))) : h("p", { class: "muted" }, t("no_sessions_yet"))));
    grid.append(card(t("subject_progress"), subjects.length ? subjects.map((s) => {
      const p = subjectProgress(s.id, docs, tasks);
      return h("div", { class: "mb" }, h("div", { class: "row small" }, h("b", { class: "grow" }, s.name), h("span", { class: "muted" }, p + "%")), progressBar(p));
    }) : h("p", { class: "muted" }, t("no_subjects"))));
    const ex = examSeries(attempts);
    grid.append(card(t("exam_scores"), ex.length ? lineChart(ex.map((e, i) => ({ label: String(i + 1), value: e.pct })), { label: t("exam_scores"), unit: "%", max: 100 }) : h("p", { class: "muted" }, t("no_attempts"))));
    const rbd = reviewsByDate(reviews);
    const rdays = dailySeries([], 14, today).map((d) => ({ label: dayLabel(d.date), value: rbd[d.date] || 0 }));
    grid.append(card(t("flashcards_reviewed"), reviews.length ? barChart(rdays, { label: t("flashcards_reviewed") }) : h("p", { class: "muted" }, t("no_reviews_yet"))));
    const heatDays = lastNDays(119, today).map((d) => ({ date: d, value: Math.round((byDate[d] || 0) / 6e4) + (rbd[d] || 0) }));
    grid.append(card(t("activity"), heatDays.some((x) => x.value) ? heatmap(heatDays) : h("p", { class: "muted" }, t("no_sessions_yet")), h("p", { class: "small muted mt-s" }, t("activity_note"))));
    grid.append(card(t("pomodoro"), h("div", { class: "row wrap" }, h("div", { class: "stat" }, h("b", null, focusN), h("span", null, t("sessions_completed"))), h("div", { class: "stat" }, h("b", null, minutesToHM(pomos.filter((p) => p.kind === "focus").reduce((a, p) => a + p.duration, 0) / 6e4)), h("span", null, t("total_focus_time"))))));
    root.append(grid);
    function exportCsv() {
      const rows = [["date", "study_minutes", "cards_reviewed", "pomodoros_completed", "tasks_completed"]];
      const all = /* @__PURE__ */ new Set([...Object.keys(byDate), ...Object.keys(rbd)]);
      pomos.forEach((p) => all.add(ymdOf(p.start)));
      [...all].sort().forEach((d) => rows.push([d, Math.round((byDate[d] || 0) / 6e4), rbd[d] || 0, pomos.filter((p) => p.completed && p.kind === "focus" && ymdOf(p.start) === d).length, tasks.filter((k) => k.completedAt && ymdOf(k.completedAt) === d).length]));
      if (rows.length === 1) return toast(getLang() === "ar" ? "\u0645\u0627 \u0641\u064A \u0628\u064A\u0627\u0646\u0627\u062A \u0644\u0644\u062A\u0635\u062F\u064A\u0631 \u0628\u0639\u062F \u2014 \u0645\u0644\u0641 CSV \u062D\u064A\u0643\u0648\u0646 \u0641\u0627\u0636\u064A\u060C \u0639\u0634\u0627\u0646 \u0643\u062F\u0647 \u0645\u0627 \u0646\u0632\u0651\u0644\u0646\u0627 \u0645\u0644\u0641. \u0627\u0642\u0631\u0623 \u0623\u0648 \u0631\u0627\u062C\u0639 \u0623\u0648 \u0634\u063A\u0651\u0644 \u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0623\u0648\u0644\u064B\u0627\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u062D\u064A\u0634\u062A\u063A\u0644." : "Nothing to export yet \u2014 the CSV would be empty, so no file was downloaded. Read, review, or run the focus timer first, then export will work.", "err");
      download(new Blob(["\uFEFF" + rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8" }), "fariss-stats.csv");
      toast(t("export_done", { n: rows.length - 1 }), "ok");
    }
  }
};
__d["js/features/backup/backup.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "collect", { enumerable: true, get: () => collect });
  Object.defineProperty(exports, "applyExtras", { enumerable: true, get: () => applyExtras });
  Object.defineProperty(exports, "collectExtras", { enumerable: true, get: () => collectExtras });
  Object.defineProperty(exports, "runExport", { enumerable: true, get: () => runExport });
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, download, pickFiles, fmtBytes, esc } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { buildBackup, parseBackup, SCOPES } = __r("js/services/backup-format.js");
  const { loadPrefs, getPrefs } = __r("js/services/prefs.js");
  const { toast, modal, pageHead, progressBar } = __r("js/components/ui.js");
  const { go } = __r("js/router.js");
  const stamp = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const SIDE_DBS = [
    { name: "apex-bridge", stores: { apex_bridge: { keyPath: "id" } } },
    { name: "apex-audiolec", stores: { projects: { keyPath: "id" }, audio: {} } },
    { name: "apex-videotr", stores: { projects: { keyPath: "id" }, terms: { keyPath: "key" } } },
    // v5.305 parity: mind maps were outside the full backup entirely
    { name: "apex-mindmaps", stores: { maps: { keyPath: "id" }, meta: { keyPath: "k" } } },
    { name: "apex-mind-studio", stores: { maps: { keyPath: "id" }, blobs: {} } }
  ];
  function sideOpen(def) {
    return new Promise((res, rej) => {
      const r = indexedDB.open(def.name, 1);
      r.onupgradeneeded = () => {
        for (const [s, o] of Object.entries(def.stores)) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, o.keyPath ? { keyPath: o.keyPath } : void 0);
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error("IndexedDB blocked: " + def.name));
    });
  }
  const sideReq = (rq) => new Promise((res, rej) => {
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
  async function sideAll(def, store) {
    const d = await sideOpen(def);
    try {
      if (!d.objectStoreNames.contains(store)) return { keys: [], values: [] };
      const os = d.transaction(store, "readonly").objectStore(store);
      const [keys, values] = await Promise.all([sideReq(os.getAllKeys()), sideReq(os.getAll())]);
      return { keys, values };
    } finally {
      d.close();
    }
  }
  const LS_KEEP_RE = /^(apex|al_|fu\.|decisive-|pomo-state)/;
  const LS_SECRET_RE = /(key|token|secret|verifier|session|password)/i;
  function collectLocalStorage() {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k.startsWith("apex.lower.privateSheet.") || !LS_KEEP_RE.test(k) || LS_SECRET_RE.test(k)) continue;
        const v = localStorage.getItem(k);
        if (v != null && v.length <= 2 * 1024 * 1024) out[k] = v;
      }
    } catch (e) {
    }
    return out;
  }
  async function collectExtras() {
    const extras = [];
    const zolai = (await sideAll(SIDE_DBS[0], "apex_bridge")).values.map((r) => {
      if (r && r.kind === "meta") {
        const { mailboxToken, waNumber, ...rest } = r;
        return rest;
      }
      return r;
    });
    extras.push({ path: "extras/zolai.json", data: zolai });
    extras.push({ path: "extras/audiolec-projects.json", data: (await sideAll(SIDE_DBS[1], "projects")).values });
    const audio = await sideAll(SIDE_DBS[1], "audio");
    audio.keys.forEach((k, i) => {
      const b = audio.values[i];
      if (b && typeof b.arrayBuffer === "function") extras.push({ path: "extras/audiolec-audio/" + encodeURIComponent(String(k)), blob: b });
    });
    extras.push({ path: "extras/videotr-projects.json", data: (await sideAll(SIDE_DBS[2], "projects")).values });
    extras.push({ path: "extras/videotr-terms.json", data: (await sideAll(SIDE_DBS[2], "terms")).values });
    extras.push({ path: "extras/mindmaps.json", data: (await sideAll(SIDE_DBS[3], "maps")).values });
    extras.push({ path: "extras/mindmaps-meta.json", data: (await sideAll(SIDE_DBS[3], "meta")).values });
    extras.push({ path: "extras/mind-studio.json", data: (await sideAll(SIDE_DBS[4], "maps")).values });
    const mindBlobs = await sideAll(SIDE_DBS[4], "blobs");
    mindBlobs.keys.forEach((k, i) => {
      const b = mindBlobs.values[i];
      if (b && typeof b.arrayBuffer === "function") extras.push({ path: "extras/mind-studio-blobs/" + encodeURIComponent(String(k)), blob: b });
    });
    extras.push({ path: "extras/localstorage.json", data: collectLocalStorage() });
    return extras;
  }
  async function collectMindExtras() {
    const extras = [];
    extras.push({ path: "extras/mindmaps.json", data: (await sideAll(SIDE_DBS[3], "maps")).values });
    extras.push({ path: "extras/mindmaps-meta.json", data: (await sideAll(SIDE_DBS[3], "meta")).values });
    extras.push({ path: "extras/mind-studio.json", data: (await sideAll(SIDE_DBS[4], "maps")).values });
    const mindBlobs = await sideAll(SIDE_DBS[4], "blobs");
    mindBlobs.keys.forEach((k, i) => {
      const b = mindBlobs.values[i];
      if (b && typeof b.arrayBuffer === "function") extras.push({ path: "extras/mind-studio-blobs/" + encodeURIComponent(String(k)), blob: b });
    });
    return extras;
  }
  async function applyExtras(p, mode) {
    const ex = p.extras || {};
    if (!Object.keys(ex).length && !(p.extraBlobs || []).length) return;
    const putAll = async (def, store, records, keyOf) => {
      const d = await sideOpen(def);
      try {
        await new Promise((res, rej) => {
          const tx = d.transaction(store, "readwrite");
          const os = tx.objectStore(store);
          if (mode === "replace") os.clear();
          for (const r of records || []) {
            if (!r || typeof r !== "object") continue;
            if (keyOf) {
              const k = keyOf(r);
              if (k != null) os.put(r, k);
            } else if (r.id != null || r.key != null) os.put(r);
          }
          tx.oncomplete = res;
          tx.onerror = () => rej(tx.error);
          tx.onabort = () => rej(tx.error || new Error("side restore aborted"));
        });
      } finally {
        d.close();
      }
    };
    if (ex.zolai) await putAll(SIDE_DBS[0], "apex_bridge", ex.zolai.map((r) => {
      if (r && r.kind === "meta") {
        const { mailboxToken, waNumber, ...rest } = r;
        return rest;
      }
      return r;
    }));
    if (ex["audiolec-projects"]) await putAll(SIDE_DBS[1], "projects", ex["audiolec-projects"]);
    if (ex["videotr-projects"]) await putAll(SIDE_DBS[2], "projects", ex["videotr-projects"]);
    if (ex["videotr-terms"]) await putAll(SIDE_DBS[2], "terms", ex["videotr-terms"]);
    if (ex.mindmaps) await putAll(SIDE_DBS[3], "maps", ex.mindmaps);
    if (ex["mindmaps-meta"]) await putAll(SIDE_DBS[3], "meta", ex["mindmaps-meta"]);
    if (ex["mind-studio"]) await putAll(SIDE_DBS[4], "maps", ex["mind-studio"]);
    const mindBlobRows = (p.extraBlobs || []).filter((b) => b.path.startsWith("extras/mind-studio-blobs/"));
    if (mindBlobRows.length || mode === "replace" && ex["mind-studio"]) {
      const d = await sideOpen(SIDE_DBS[4]);
      try {
        const have = mode === "merge" ? new Set((await sideReq(d.transaction("blobs", "readonly").objectStore("blobs").getAllKeys())).map(String)) : /* @__PURE__ */ new Set();
        const rows = [];
        for (const b of mindBlobRows) if (!have.has(b.key)) rows.push([b.key, await p.readExtraBlob(b.path, b.type)]);
        await new Promise((res, rej) => {
          const tx = d.transaction("blobs", "readwrite");
          const os = tx.objectStore("blobs");
          if (mode === "replace") os.clear();
          rows.forEach(([k, blob]) => os.put(blob, k));
          tx.oncomplete = res;
          tx.onerror = () => rej(tx.error);
          tx.onabort = () => rej(tx.error || new Error("mind blob restore aborted"));
        });
      } finally {
        d.close();
      }
    }
    if ((p.extraBlobs || []).some((b) => b.path.startsWith("extras/audiolec-audio/")) || mode === "replace" && ex["audiolec-projects"]) {
      const d = await sideOpen(SIDE_DBS[1]);
      try {
        const have = mode === "merge" ? new Set((await sideReq(d.transaction("audio", "readonly").objectStore("audio").getAllKeys())).map(String)) : /* @__PURE__ */ new Set();
        const rows = [];
        for (const b of p.extraBlobs || []) if (b.path.startsWith("extras/audiolec-audio/") && !have.has(b.key)) rows.push([b.key, await p.readExtraBlob(b.path, b.type)]);
        await new Promise((res, rej) => {
          const tx = d.transaction("audio", "readwrite");
          const os = tx.objectStore("audio");
          if (mode === "replace") os.clear();
          rows.forEach(([k, blob]) => os.put(blob, k));
          tx.oncomplete = res;
          tx.onerror = () => rej(tx.error);
          tx.onabort = () => rej(tx.error || new Error("audio restore aborted"));
        });
      } finally {
        d.close();
      }
    }
    if (ex.localstorage && typeof ex.localstorage === "object") {
      try {
        if (mode === "replace") {
          const drop = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && !k.startsWith("apex.lower.privateSheet.") && LS_KEEP_RE.test(k) && !LS_SECRET_RE.test(k)) drop.push(k);
          }
          drop.forEach((k) => localStorage.removeItem(k));
        }
        for (const [k, v] of Object.entries(ex.localstorage)) if (!k.startsWith("apex.lower.privateSheet.") && LS_KEEP_RE.test(k) && !LS_SECRET_RE.test(k) && typeof v === "string" && v.length <= 2 * 1024 * 1024) localStorage.setItem(k, v);
      } catch (e) {
      }
    }
  }
  async function collect(scope) {
    const stores = {};
    for (const n of SCOPES[scope]) stores[n] = await db.getAll(n);
    if (scope === "notes") {
      const NL = window.ApexNotesLinks;
      if (NL && NL.notesBackupFilter) Object.assign(stores, NL.notesBackupFilter(stores));
      else {
        if (stores.documents) stores.documents = stores.documents.filter((d) => d.kind === "note" || d.pageNotes && d.pageNotes.length || d.highlights && d.highlights.length);
        if (stores.stats) stores.stats = stores.stats.filter((r) => /^(ink|sheets):/.test(String((r == null ? void 0 : r.key) || "")) && !String((r == null ? void 0 : r.key) || "").includes("lower-private-sheet-v1"));
      }
    }
    if (stores.stats) stores.stats = stores.stats.filter((r) => !String((r == null ? void 0 : r.key) || (r == null ? void 0 : r.id) || "").includes("lower-private-sheet-v1"));
    let blobs = [];
    let extras = [];
    if (scope === "all") {
      const keep = /* @__PURE__ */ new Set();
      for (const rows of Object.values(stores)) for (const r of rows || []) {
        if (!r || typeof r !== "object") continue;
        for (const [k, v] of Object.entries(r)) if (/blobId$/i.test(k) && typeof v === "string" && v) keep.add(v);
      }
      const recIds = (stores.recordings || []).map((r) => r.id);
      blobs = (await db.getAll("blobs")).filter((b) => !b.private && (keep.has(b.id) || recIds.some((id) => String(b.id).startsWith("rc_" + id + "_c")))).map((b) => ({ id: b.id, blob: b.blob }));
      try {
        const fresh = await db.getAll("recordings");
        const sig = (rows) => (rows || []).map((r) => r.id + ":" + (r.blobId || "") + ":" + (r.status || "")).sort().join("|");
        if (sig(fresh) !== sig(stores.recordings)) {
          const have = new Set(blobs.map((b) => b.id));
          const want = [];
          fresh.forEach((r) => {
            if (r && r.blobId && !have.has(r.blobId)) want.push(r.blobId);
          });
          for (const id of want) {
            for (let attempt = 0; attempt < 3; attempt++) {
              try {
                const row = await db.get("blobs", id);
                if (row && row.blob) {
                  blobs.push({ id: row.id, blob: row.blob });
                  break;
                }
              } catch (e) {
              }
              await new Promise((r) => setTimeout(r, 120));
            }
          }
          const fIds = fresh.map((r) => r.id);
          try {
            (await db.getAll("blobs")).forEach((b) => {
              if (!blobs.some((x) => x.id === b.id) && fIds.some((id) => String(b.id).startsWith("rc_" + id + "_c"))) blobs.push({ id: b.id, blob: b.blob });
            });
          } catch (e) {
          }
          stores.recordings = fresh;
        }
      } catch (e) {
      }
      extras = await collectExtras();
    }
    if (scope === "notes") {
      try {
        extras = await collectMindExtras();
      } catch (e) {
        extras = [];
      }
    }
    return { stores, blobs, extras };
  }
  async function runExport(scope, filenamePrefix = "apex-27") {
    const bar = progressBar(0);
    const m = modal({ title: t("backup_progress"), body: h("div", null, h("p", { class: "muted" }, t("please_wait")), bar), actions: [] });
    try {
      const { bytes, manifest } = await buildBackup(await collect(scope), { scope, onProgress: (p) => {
        bar.firstChild.style.width = `${Math.round(p * 100)}%`;
      } });
      download(new Blob([bytes], { type: "application/zip" }), `${filenamePrefix}-${scope}-${stamp()}.fubackup`);
      return { bytes: bytes.length, manifest };
    } finally {
      m.close();
    }
  }
  async function render(root) {
    const body = h("div");
    const card = (ic, title, desc, scope) => h("div", { class: "card" }, h("div", { class: "card-title", html: icon(ic) + `<h3>${esc(title)}</h3>` }), h("p", { class: "muted mb" }, desc), h("button", { class: "btn secondary", onclick: async (ev) => {
      const b = ev.currentTarget;
      if (b.disabled) return;
      b.disabled = true;
      b.classList.add("is-loading");
      try {
        const r = await runExport(scope);
        toast(t("backup_saved", { s: fmtBytes(r.bytes) }), "ok");
      } catch (e) {
        console.error(e);
        toast(e.message, "err");
      } finally {
        b.disabled = false;
        b.classList.remove("is-loading");
      }
    }, html: icon("download") + `<span>${t("export")}</span>` }));
    root.append(
      pageHead(t("nav_backup"), t("backup_sub")),
      h("div", { class: "banner warn mb" }, t("backup_warning")),
      h("div", { class: "banner mb" }, getLang() === "ar" ? "\u0645\u0644\u0627\u062D\u0638\u0629 \u0623\u0645\u0627\u0646: \u0645\u0641\u0627\u062A\u064A\u062D API \u0644\u0627 \u062A\u064F\u0636\u0645\u064E\u0651\u0646 \u0623\u0628\u062F\u0627\u064B \u0641\u064A \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u0623\u0648 \u0627\u0644\u0635\u0627\u062F\u0631\u0627\u062A\u060C \u0648\u062A\u064F\u062D\u0630\u0641 \u0623\u064A \u0642\u064A\u0645 \u0633\u0631\u064A\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0642\u0628\u0644 \u0627\u0644\u062A\u0635\u062F\u064A\u0631." : "Security note: API keys are never included in backups or exports; secret-shaped values are stripped automatically before export."),
      h("div", { class: "grid cols-2" }, card("backup", t("bk_all"), t("bk_all_desc"), "all"), card("note", t("bk_notes"), t("bk_notes_desc"), "notes"), card("stats", t("bk_stats"), t("bk_stats_desc"), "stats"), card("settings", t("bk_settings"), t("bk_settings_desc"), "settings")),
      h(
        "div",
        { class: "card mt", id: "open-export-card" },
        h("div", { class: "card-title", html: icon("download") + `<h3>${getLang() === "ar" ? "\u062A\u0635\u062F\u064A\u0631/\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0645\u0641\u062A\u0648\u062D JSON" : "Open JSON export/import"}</h3>` }),
        h("p", { class: "muted mb" }, getLang() === "ar" ? "\u064A\u062D\u0641\u0638 \u0627\u0644\u0625\u062D\u0627\u0644\u0627\u062A \u0648\u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0645\u0635\u062F\u0631 \u0628\u0628\u0637\u0627\u0642\u0629/\u0633\u0624\u0627\u0644/\u062A\u0634\u0631\u064A\u062D\u060C \u0648\u064A\u0633\u062A\u0628\u0639\u062F \u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0648\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0648\u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u062B\u0646\u0627\u0626\u064A\u0629. \u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629 \u0648\u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u0642\u0628\u0644 \u0627\u0644\u062A\u0646\u0632\u064A\u0644 \u0623\u0648 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F\u060C \u0648\u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0630\u0631\u064A \u0645\u0639 \u062A\u0631\u0627\u062C\u0639." : "Preserves citations and source links to cards/questions/anatomy, excludes keys, settings and binaries. Preview and approval before download/import; atomic apply with rollback."),
        h(
          "div",
          { class: "row wrap gap-s" },
          h("button", { class: "btn secondary", type: "button", onclick: openExportFlow }, getLang() === "ar" ? "\u0645\u0639\u0627\u064A\u0646\u0629 \u0648\u062A\u0635\u062F\u064A\u0631 JSON" : "Preview and export JSON"),
          h("button", { class: "btn secondary", type: "button", onclick: openImportFlow }, getLang() === "ar" ? "\u0645\u0639\u0627\u064A\u0646\u0629 \u0648\u0627\u0633\u062A\u064A\u0631\u0627\u062F JSON" : "Preview and import JSON"),
          h("button", { class: "btn danger", type: "button", onclick: openImportUndo }, getLang() === "ar" ? "\u062A\u0631\u0627\u062C\u0639 \u0639\u0646 \u0622\u062E\u0631 \u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0645\u0641\u062A\u0648\u062D" : "Undo last open import")
        )
      ),
      (() => {
        const host = h("div", { id: "decisive-trust" });
        if (window.ApexDecisive) window.ApexDecisive.mount("trust", host);
        return host;
      })(),
      h("div", { class: "card mt" }, h("div", { class: "card-title", html: icon("upload") + `<h3>${t("restore")}</h3>` }), h("p", { class: "muted mb" }, t("restore_desc")), h("button", { class: "btn secondary", onclick: restoreFlow, html: icon("upload") + `<span>${t("choose_backup")}</span>` })),
      body
    );
    const openStores = async () => {
      var _a;
      const names = ((_a = window.ApexStudio) == null ? void 0 : _a.OPEN_EXPORT_STORES) || [];
      const stores = {};
      for (const name of names) stores[name] = await db.getAll(name).catch(() => []);
      stores.recordings = await db.getAll("recordings").catch(() => []);
      return stores;
    };
    async function openExportFlow() {
      var _a, _b;
      if (!((_a = window.ApexStudio) == null ? void 0 : _a.buildOpenExport)) {
        toast(getLang() === "ar" ? "\u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0645\u0641\u062A\u0648\u062D \u063A\u064A\u0631 \u062C\u0627\u0647\u0632." : "Open export engine is not ready.", "err");
        return;
      }
      const pkg = window.ApexStudio.buildOpenExport({ stores: await openStores(), appVersion: window.ApexDecisive && window.ApexDecisive.VERSION || "unknown" });
      if (!pkg.valid) {
        toast(pkg.errors.map((e) => e.message).join(" \xB7 "), "err");
        return;
      }
      modal({
        title: getLang() === "ar" ? "\u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0645\u0641\u062A\u0648\u062D" : "Open export preview",
        body: h(
          "div",
          null,
          h("p", { class: "mb" }, `${pkg.manifest.totalRecords} ${getLang() === "ar" ? "\u0633\u062C\u0644" : "records"} \xB7 ${pkg.manifest.linkCount} ${getLang() === "ar" ? "\u0631\u0627\u0628\u0637" : "links"} \xB7 ${pkg.manifest.citationCount} ${getLang() === "ar" ? "\u0625\u062D\u0627\u0644\u0629" : "citations"} \xB7 ${fmtBytes(pkg.manifest.bytes)}`),
          h("p", { class: "small muted mb", dir: "auto" }, pkg.manifest.fingerprint),
          h("p", { class: "small muted mb" }, getLang() === "ar" ? "\u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0648\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0648\u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u062B\u0646\u0627\u0626\u064A\u0629 \u0645\u0633\u062A\u0628\u0639\u062F\u0629. \u0644\u0627 \u062A\u0646\u0632\u064A\u0644 \u0642\u0628\u0644 \u0645\u0648\u0627\u0641\u0642\u062A\u0643." : "Keys, settings and binaries are excluded. No download before your approval."),
          ((_b = pkg.binaries) == null ? void 0 : _b.length) ? h("div", { class: "banner warn mb" }, getLang() === "ar" ? `\u062A\u0646\u0628\u064A\u0647 \u0645\u0631\u0641\u0642\u0627\u062A \u0645\u0641\u0642\u0648\u062F\u0629: ${pkg.binaries.length} \u0645\u0644\u0641 \u062B\u0646\u0627\u0626\u064A \u0645\u0630\u0643\u0648\u0631 \u0641\u064A manifest \u0648\u063A\u064A\u0631 \u0645\u0636\u0645\u0651\u0646\u061B \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0633\u064A\u0639\u064A\u062F \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0627\u0644\u0625\u062D\u0627\u0644\u0627\u062A \u0641\u0642\u0637\u060C \u0648\u0627\u0644\u062B\u0646\u0627\u0626\u064A\u0627\u062A \u062A\u062D\u062A\u0627\u062C .fubackup \u0643\u0627\u0645\u0644\u0629.` : `Missing attachments: ${pkg.binaries.length} binary file(s) in manifest, not included; import restores metadata/citations only.`) : null,
          pkg.warnings.map((w) => h("div", { class: "banner warn mb" }, w))
        ),
        actions: [{ label: t("cancel"), kind: "ghost" }, { label: getLang() === "ar" ? "\u0645\u0648\u0627\u0641\u0642\u0629 \u0648\u062A\u0646\u0632\u064A\u0644 JSON" : "Approve and download JSON", kind: "primary", onClick: async () => {
          if (window.ApexZolaiGate) window.ApexZolaiGate.requireApproval("export open JSON", { approved: true, sensitive: true });
          download(new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" }), `apex-open-export-${stamp()}.json`);
          toast(getLang() === "ar" ? "\u0646\u064F\u0632\u0651\u0644 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0645\u0641\u062A\u0648\u062D \u0628\u0639\u062F \u0645\u0648\u0627\u0641\u0642\u062A\u0643." : "Open export downloaded after your approval.", "ok");
        } }]
      });
    }
    async function openImportFlow() {
      var _a;
      if (!((_a = window.ApexStudio) == null ? void 0 : _a.planOpenImport)) {
        toast(getLang() === "ar" ? "\u0645\u062D\u0631\u0643 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0627\u0644\u0645\u0641\u062A\u0648\u062D \u063A\u064A\u0631 \u062C\u0627\u0647\u0632." : "Open import engine is not ready.", "err");
        return;
      }
      const [file] = await pickFiles({ accept: ".json,application/json" });
      if (!file) return;
      if (file.size > window.ApexStudio.OPEN_EXPORT_LIMITS.maxBytes) {
        toast(getLang() === "ar" ? "\u0645\u0644\u0641 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0622\u0645\u0646." : "Import file exceeds the safe size cap.", "err");
        return;
      }
      let pkg;
      try {
        pkg = JSON.parse(await file.text());
      } catch (e) {
        toast(getLang() === "ar" ? "JSON \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u061B \u0644\u0645 \u064A\u062A\u063A\u064A\u0631 \u0634\u064A\u0621." : "Invalid JSON; nothing changed.", "err");
        return;
      }
      const existing = await openStores();
      const plan = window.ApexStudio.planOpenImport(pkg, existing);
      const pv = plan.preview;
      if (!plan.valid) {
        toast(pv.errors.map((e) => e.message).slice(0, 3).join(" \xB7 "), "err");
        return;
      }
      modal({
        title: getLang() === "ar" ? "\u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0627\u0644\u0645\u0641\u062A\u0648\u062D" : "Open import preview",
        body: h(
          "div",
          null,
          h("p", { class: "mb" }, `${pv.totalRecords} ${getLang() === "ar" ? "\u0633\u062C\u0644" : "records"} \xB7 ${pv.newRecords} ${getLang() === "ar" ? "\u062C\u062F\u064A\u062F" : "new"} \xB7 ${pv.updates} ${getLang() === "ar" ? "\u062A\u062D\u062F\u064A\u062B" : "updates"} \xB7 ${pv.unchanged} ${getLang() === "ar" ? "\u062F\u0648\u0646 \u062A\u063A\u064A\u064A\u0631" : "unchanged"}`),
          h("p", { class: "small muted mb" }, `${pv.linkCount} ${getLang() === "ar" ? "\u0631\u0627\u0628\u0637" : "links"} \xB7 ${pv.citationCount} ${getLang() === "ar" ? "\u0625\u062D\u0627\u0644\u0629" : "citations"} \xB7 ${pv.fingerprint}`),
          h("p", { class: "small muted mb" }, pv.idempotentNoop ? getLang() === "ar" ? "\u0647\u0630\u0627 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0645\u0637\u0628\u0642 \u0645\u0633\u0628\u0642\u064B\u0627\u061B \u0625\u0639\u0627\u062F\u0629 \u062A\u0637\u0628\u064A\u0642\u0647 \u0644\u0646 \u062A\u063A\u064A\u0651\u0631 \u0634\u064A\u0626\u064B\u0627." : "This import is already applied; reapplying changes nothing." : getLang() === "ar" ? "\u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0630\u0631\u064A \u0628\u0639\u062F \u0645\u0648\u0627\u0641\u0642\u062A\u0643\u060C \u0648\u062A\u064F\u062D\u0641\u0638 \u0644\u0642\u0637\u0629 \u062A\u0631\u0627\u062C\u0639 \u0645\u062D\u0644\u064A\u0629 \u0642\u0628\u0644 \u0627\u0644\u062A\u063A\u064A\u064A\u0631." : "Apply is atomic after your approval, with a local rollback snapshot saved first."),
          pv.missingBinaryCount ? h("div", { class: "banner warn mb" }, getLang() === "ar" ? `\u062A\u062D\u0630\u064A\u0631: ${pv.missingBinaryCount} \u0645\u0631\u0641\u0642 \u062B\u0646\u0627\u0626\u064A \u0645\u0641\u0642\u0648\u062F \u0645\u0646 JSON (manifest \u0641\u0642\u0637)\u061B \u0644\u0646 \u064A\u064F\u0633\u062A\u0648\u0631\u062F \u0627\u0644\u0645\u0644\u0641 \u0646\u0641\u0633\u0647.` : `Warning: ${pv.missingBinaryCount} binary attachment(s) missing from JSON (manifest only).`) : null,
          pv.warnings.map((w) => h("div", { class: "banner warn mb" }, w))
        ),
        actions: [{ label: t("cancel"), kind: "ghost" }, { label: getLang() === "ar" ? "\u0645\u0648\u0627\u0641\u0642\u0629 \u0648\u062A\u0637\u0628\u064A\u0642 \u0630\u0631\u064A" : "Approve and apply atomically", kind: "primary", onClick: async (btn) => {
          btn.disabled = true;
          try {
            if (window.ApexZolaiGate) window.ApexZolaiGate.requireApproval("import open JSON", { approved: true, sensitive: true });
            if (!plan.entries.length) {
              toast(getLang() === "ar" ? "\u0644\u0627 \u062A\u063A\u064A\u064A\u0631\u0627\u062A\u061B \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F idempotent." : "No changes; import is idempotent.", "ok");
              return;
            }
            const rollbackKey = "open-import-rollback:" + plan.fingerprint;
            const snapshot = { key: rollbackKey, value: { fingerprint: plan.fingerprint, createdAt: Date.now(), rollbackEntries: plan.rollbackEntries }, updated: Date.now() };
            await db.writeManyAtomic([...plan.entries, { store: "stats", record: snapshot }]);
            toast(getLang() === "ar" ? "\u0637\u064F\u0628\u0651\u0642 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0630\u0631\u064A\u064B\u0627\u061B \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0645\u062A\u0627\u062D \u0645\u0646 \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629." : "Import applied atomically; rollback is available on this page.", "ok");
          } catch (e) {
            toast(e.message, "err");
            btn.disabled = false;
            return false;
          }
        } }]
      });
    }
    async function openImportUndo() {
      var _a;
      const rows = (await db.getAll("stats")).filter((r) => String(r.key).startsWith("open-import-rollback:")).sort((a, b) => (b.updated || 0) - (a.updated || 0));
      const row = rows[0];
      if (!row) {
        toast(getLang() === "ar" ? "\u0644\u0627 \u062A\u0648\u062C\u062F \u0644\u0642\u0637\u0629 \u062A\u0631\u0627\u062C\u0639 \u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0645\u0641\u062A\u0648\u062D." : "No open-import rollback snapshot exists.", "err");
        return;
      }
      modal({
        title: getLang() === "ar" ? "\u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0639\u0646 \u0622\u062E\u0631 \u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0645\u0641\u062A\u0648\u062D\u061F" : "Undo last open import?",
        body: h("p", { class: "small muted", dir: "auto" }, ((_a = row.value) == null ? void 0 : _a.fingerprint) || row.key),
        actions: [{ label: t("cancel"), kind: "ghost" }, { label: getLang() === "ar" ? "\u0645\u0648\u0627\u0641\u0642\u0629 \u0648\u062A\u0631\u0627\u062C\u0639 \u0630\u0631\u064A" : "Approve atomic rollback", kind: "danger", onClick: async () => {
          if (window.ApexZolaiGate) window.ApexZolaiGate.requireApproval("rollback open import", { approved: true, sensitive: true });
          await db.writeManyAtomic([...row.value.rollbackEntries || [], { store: "stats", deleteKey: row.key }]);
          toast(getLang() === "ar" ? "\u062A\u0645 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0630\u0631\u064A\u064B\u0627." : "Rollback applied atomically.", "ok");
        } }]
      });
    }
    async function restoreFlow() {
      const [file] = await pickFiles({ accept: ".fubackup,.zip,application/zip" });
      if (!file) return;
      const bar = progressBar(0);
      const m = modal({ title: t("validating"), body: h("div", null, h("p", null, file.name), bar), actions: [] });
      let parsed;
      try {
        parsed = await parseBackup(await file.arrayBuffer(), { onProgress: (p) => {
          bar.firstChild.style.width = `${Math.round(p * 100)}%`;
        } });
        m.close();
      } catch (e) {
        m.close();
        modal({ title: t("restore_failed"), body: h("div", { class: "banner err" }, e.message, h("p", { class: "mt-s" }, t("nothing_changed"))), actions: [{ label: t("close") }] });
        return;
      }
      const mf = parsed.manifest;
      const counts = Object.entries(mf.counts).filter(([k, n]) => n && parsed.stores[k]).map(([k, n]) => `${t("store_" + k)}: ${n}`);
      const partial = mf.scope !== "all";
      let mode = "merge";
      const modeBox = h(
        "div",
        null,
        h("label", { class: "row field" }, h("input", { type: "radio", name: "rm", checked: true, onchange: () => {
          mode = "merge";
        } }), h("span", null, h("b", null, t("mode_merge")), h("div", { class: "small muted" }, t("mode_merge_desc")))),
        partial ? h("p", { class: "small muted" }, t("partial_merge_only")) : h("label", { class: "row field" }, h("input", { type: "radio", name: "rm", onchange: () => {
          mode = "replace";
        } }), h("span", null, h("b", null, t("mode_replace")), h("div", { class: "small muted" }, t("mode_replace_desc"))))
      );
      modal({
        title: t("restore_confirm_title"),
        body: h("div", null, h("p", { class: "mb" }, t("backup_from", { d: new Date(mf.createdAt).toLocaleString(getLang() === "ar" ? "ar-u-nu-latn" : "en-US"), v: mf.appVersion })), h("p", { class: "small muted mb" }, counts.join(" \xB7 ")), parsed.warnings.map((w) => h("div", { class: "banner warn mb" }, w)), modeBox),
        actions: [{ label: t("cancel"), kind: "ghost" }, { label: t("restore"), onClick: () => apply(parsed, mode) }]
      });
    }
    async function apply(p, mode) {
      const bar = progressBar(0);
      const m = modal({ title: t("restoring"), body: h("div", null, h("p", { class: "muted" }, t("please_wait")), bar), actions: [] });
      const setP = (x) => {
        bar.firstChild.style.width = `${Math.round(x * 100)}%`;
      };
      try {
        if (mode === "replace") {
          const safety = await buildBackup(await collect("all"), { scope: "all" });
          download(new Blob([safety.bytes], { type: "application/zip" }), `fariss-uni-before-restore-${stamp()}.fubackup`);
        }
        const names = Object.keys(p.stores);
        const entries = [];
        if (mode === "replace") {
          names.forEach((n) => entries.push({ store: n, clearStore: true }));
          entries.push({ store: "blobs", clearStore: true });
          if (!names.includes("search_index")) entries.push({ store: "search_index", clearStore: true });
          try {
            const pm = JSON.parse(localStorage.getItem("apex.lower.privateSheet.v1") || "null");
            if (pm == null ? void 0 : pm.blobId) {
              const rec = await db.get("blobs", pm.blobId);
              if (rec) entries.push({ store: "blobs", record: rec });
            }
          } catch (e) {
          }
        }
        for (const id of p.blobIds) {
          const exists = mode === "merge" ? await db.get("blobs", id.id) : null;
          if (!exists) {
            const blob = await p.readBlob(id.id, id.type);
            entries.push({ store: "blobs", record: { id: id.id, blob, size: blob.size, type: blob.type } });
          }
        }
        names.forEach((n, i) => {
          (p.stores[n] || []).forEach((record) => entries.push({ store: n, record }));
          setP((i + 1) / names.length * 0.9);
        });
        await db.writeManyAtomic(entries);
        setP(0.95);
        try {
          await applyExtras(p, mode);
        } catch (e) {
          console.error(e);
          toast(getLang() === "ar" ? "\u0627\u0633\u062A\u064F\u0639\u064A\u062F\u062A \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629\u060C \u0644\u0643\u0646 \u062A\u0639\u0630\u0651\u0631\u062A \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0632\u0648\u0644\u0627\u064A/\u0627\u0644\u0635\u0648\u062A/\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062C\u0627\u0646\u0628\u064A\u0629: " + e.message : "Main data restored, but Zolai/audio/video side data failed: " + e.message, "err");
        }
        setP(1);
        await loadPrefs();
        m.close();
        toast(t("restore_done"), "ok");
        setTimeout(() => location.reload(), 600);
      } catch (e) {
        m.close();
        console.error(e);
        modal({ title: t("restore_failed"), body: h("div", { class: "banner err" }, e.message, h("p", { class: "mt-s" }, t("restore_partial_hint"))), actions: [{ label: t("close") }] });
      }
    }
  }
};
__d["js/services/backup-format.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "FORMAT", { enumerable: true, get: () => FORMAT });
  Object.defineProperty(exports, "VERSION", { enumerable: true, get: () => VERSION });
  Object.defineProperty(exports, "APP_VERSION", { enumerable: true, get: () => APP_VERSION });
  Object.defineProperty(exports, "SCOPES", { enumerable: true, get: () => SCOPES });
  Object.defineProperty(exports, "sha256", { enumerable: true, get: () => sha256 });
  Object.defineProperty(exports, "buildBackup", { enumerable: true, get: () => buildBackup });
  Object.defineProperty(exports, "parseBackup", { enumerable: true, get: () => parseBackup });
  Object.defineProperty(exports, "stripSecrets", { enumerable: true, get: () => stripSecrets });
  const { validateRecord, DB_VERSION, STORES } = __r("js/database/schema.js");
  const FORMAT = "fariss-backup";
  const VERSION = 1;
  const APP_VERSION = "5.389";
  const SCOPES = {
    all: ["subjects", "semesters", "folders", "documents", "tasks", "sessions", "pomodoros", "decks", "cards", "reviews", "exams", "questions", "attempts", "notes", "lectures", "recordings", "topics", "evidence", "search_index", "prefs", "stats"],
    notes: ["notes", "documents", "stats"],
    stats: ["sessions", "pomodoros", "reviews", "attempts", "tasks"],
    settings: ["prefs"]
  };
  const JSZ = () => {
    if (!globalThis.JSZip) throw new Error("JSZip is not loaded");
    return globalThis.JSZip;
  };
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const sha256 = async (u8) => hex(await crypto.subtle.digest("SHA-256", u8));
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const SECRET_KEY_RE = /(api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|secret|password|passwd|fariss_ai_key|fariss_img_key|gemini[_-]?key|private[_-]?key|token$|apiKey$|accessKey$|verifier|waNumber|social_session|code_verifier|mailboxToken)/i;
  const SECRET_VAL_RE = /AIza[0-9A-Za-z_-]{20,}|AQ\.[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|hf_[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;
  function stripSecrets(value) {
    if (typeof value === "string") return value.replace(SECRET_VAL_RE, "[redacted]");
    if (Array.isArray(value)) return value.map(stripSecrets);
    if (value && typeof value === "object") {
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        if (SECRET_KEY_RE.test(k) || k === "__proto__" || k === "constructor" || k === "prototype") continue;
        out[k] = stripSecrets(v);
      }
      return out;
    }
    return value;
  }
  const EXTRA_PATH_RE = /^extras\/(zolai|audiolec-projects|videotr-projects|videotr-terms|mindmaps|mindmaps-meta|mind-studio|localstorage)\.json$|^extras\/(audiolec-audio|mind-studio-blobs)\/[A-Za-z0-9._~%-]+$/;
  async function buildBackup(src, { scope = "all", onProgress = () => {
  } } = {}) {
    var _a, _b;
    const zip = new (JSZ())();
    const files = {};
    const counts = {};
    const names = Object.keys(src.stores);
    let i = 0;
    const extras = scope === "all" || scope === "notes" ? src.extras || [] : [];
    const total = names.length + (((_a = src.blobs) == null ? void 0 : _a.length) || 0) + extras.length || 1;
    for (const n of names) {
      const u8 = enc.encode(JSON.stringify(stripSecrets(src.stores[n])));
      zip.file(`data/${n}.json`, u8);
      files[`data/${n}.json`] = { sha256: await sha256(u8), size: u8.length };
      counts[n] = src.stores[n].length;
      onProgress(++i / total * 0.9);
    }
    for (const b of src.blobs || []) {
      const u8 = new Uint8Array(await b.blob.arrayBuffer());
      zip.file(`blobs/${b.id}`, u8, { compression: "STORE" });
      files[`blobs/${b.id}`] = { sha256: await sha256(u8), size: u8.length, type: b.blob.type || "" };
      onProgress(++i / total * 0.9);
    }
    counts.blobs = ((_b = src.blobs) == null ? void 0 : _b.length) || 0;
    counts.extras = 0;
    for (const x of extras) {
      if (!EXTRA_PATH_RE.test(x.path)) throw new Error("Refusing to back up unknown extra path: " + x.path);
      if (x.blob) {
        const u8 = new Uint8Array(await x.blob.arrayBuffer());
        zip.file(x.path, u8, { compression: "STORE" });
        files[x.path] = { sha256: await sha256(u8), size: u8.length, type: x.blob.type || "" };
      } else {
        const u8 = enc.encode(JSON.stringify(stripSecrets(x.data)));
        zip.file(x.path, u8);
        files[x.path] = { sha256: await sha256(u8), size: u8.length };
        if (Array.isArray(x.data)) counts.extras += x.data.length;
        else if (x.data && typeof x.data === "object") counts.extras += Object.keys(x.data).length;
      }
      onProgress(++i / total * 0.9);
    }
    const manifest = { format: FORMAT, version: VERSION, app: "APEX 27", appVersion: APP_VERSION, createdAt: (/* @__PURE__ */ new Date()).toISOString(), scope, dbVersion: DB_VERSION, counts, files };
    zip.file("manifest.json", JSON.stringify(manifest, null, 1));
    const out = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 3 } }, (m) => onProgress(0.9 + 0.1 * m.percent / 100));
    return { bytes: out, manifest };
  }
  async function parseBackup(buffer, { onProgress = () => {
  } } = {}) {
    let zip;
    try {
      zip = await JSZ().loadAsync(buffer);
    } catch {
      throw new Error("The file is not a valid backup (cannot be opened).");
    }
    const mf = zip.file("manifest.json");
    if (!mf) throw new Error("The file is not an APEX 27 backup (manifest missing).");
    let manifest;
    try {
      manifest = JSON.parse(await mf.async("string"));
    } catch {
      throw new Error("Backup manifest is corrupted.");
    }
    if (manifest.format !== FORMAT) throw new Error("The file is not an APEX 27 backup.");
    if (!(manifest.version >= 1)) throw new Error("Backup has no valid version.");
    if (manifest.version > VERSION) throw new Error(`Backup version ${manifest.version} is newer than this app supports (${VERSION}). Update the app first.`);
    if (manifest.dbVersion > DB_VERSION) throw new Error("Backup was made by a newer database version. Update the app first.");
    if (!manifest.files || typeof manifest.files !== "object") throw new Error("Backup manifest is incomplete.");
    const entries = Object.entries(manifest.files);
    const stores = {};
    const extras = {};
    const extraBlobs = [];
    let i = 0;
    const problems = [];
    const totalDeclared = entries.reduce((a, [, m]) => a + (Number(m && m.size) || 0), 0);
    if (entries.length > 5e3 || totalDeclared > 512 * 1024 * 1024) throw new Error("Backup is too large to restore safely. Nothing was changed.");
    const expectedStores = manifest.scope === "notes" ? ["notes"] : SCOPES[manifest.scope] || [];
    for (const n of expectedStores) if (!manifest.files[`data/${n}.json`]) problems.push(`missing store ${n} for scope ${manifest.scope}`);
    for (const [path, meta] of entries) {
      const f = zip.file(path);
      if (!f) {
        problems.push(`missing file ${path}`);
        continue;
      }
      const u8 = await f.async("uint8array");
      if (u8.length !== meta.size || await sha256(u8) !== meta.sha256) {
        problems.push(`checksum mismatch in ${path}`);
        continue;
      }
      if (path.startsWith("data/")) {
        const name = path.slice(5, -5);
        if (!STORES[name]) continue;
        try {
          const arr = JSON.parse(dec.decode(u8));
          if (!Array.isArray(arr)) throw 0;
          stores[name] = stripSecrets(arr);
        } catch {
          problems.push(`unreadable data ${path}`);
          continue;
        }
        for (const r of stores[name]) {
          const err = validateRecord(name, r);
          if (err) {
            problems.push(err);
            break;
          }
        }
      } else if (path.startsWith("extras/")) {
        if (!EXTRA_PATH_RE.test(path)) {
          problems.push(`unknown extra ${path}`);
          continue;
        }
        if (path.endsWith(".json")) {
          try {
            extras[path.slice(7, -5)] = stripSecrets(JSON.parse(dec.decode(u8)));
          } catch {
            problems.push(`unreadable extra ${path}`);
            continue;
          }
        } else extraBlobs.push({ path, key: decodeURIComponent(path.slice(path.lastIndexOf("/") + 1)), type: meta.type || "" });
      }
      onProgress(++i / entries.length);
    }
    for (const [n, arr] of Object.entries(stores)) if (manifest.counts && manifest.counts[n] != null && manifest.counts[n] !== arr.length) problems.push(`count mismatch in ${n}`);
    if (problems.length) throw new Error("Backup is corrupted: " + problems.slice(0, 3).join("; ") + (problems.length > 3 ? ` (+${problems.length - 3} more)` : "") + ". Nothing was changed.");
    const blobIds = entries.filter(([p]) => p.startsWith("blobs/")).map(([p, m]) => ({ id: p.slice(6), type: m.type || "" }));
    const warn = [];
    if (stores.documents && manifest.scope === "all") {
      const have = new Set(blobIds.map((b) => b.id));
      const miss = stores.documents.filter((d) => d.blobId && !have.has(d.blobId)).length;
      if (miss) warn.push(`${miss} document file(s) are not included in this backup`);
    }
    return { manifest, stores, blobIds, extras, extraBlobs, warnings: warn, readBlob: async (id, type) => new Blob([await zip.file(`blobs/${id}`).async("uint8array")], { type }), readExtraBlob: async (path, type) => new Blob([await zip.file(path).async("uint8array")], { type }) };
  }
};
__d["js/services/deck-io.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "DECK_FORMAT", { enumerable: true, get: () => DECK_FORMAT });
  Object.defineProperty(exports, "DECK_VERSION", { enumerable: true, get: () => DECK_VERSION });
  Object.defineProperty(exports, "exportDeckJson", { enumerable: true, get: () => exportDeckJson });
  Object.defineProperty(exports, "validateDeckJson", { enumerable: true, get: () => validateDeckJson });
  Object.defineProperty(exports, "remapDeckJson", { enumerable: true, get: () => remapDeckJson });
  Object.defineProperty(exports, "cardsToTsv", { enumerable: true, get: () => cardsToTsv });
  Object.defineProperty(exports, "parseTsv", { enumerable: true, get: () => parseTsv });
  Object.defineProperty(exports, "isClozeText", { enumerable: true, get: () => isClozeText });
  const DECK_FORMAT = "fariss-deck";
  const DECK_VERSION = 1;
  const rid = (p) => `${p}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  function exportDeckJson({ decks, cards, reviews = [] }) {
    return { format: DECK_FORMAT, version: DECK_VERSION, exportedAt: (/* @__PURE__ */ new Date()).toISOString(), decks, cards, reviews };
  }
  function validateDeckJson(o) {
    if (!o || typeof o !== "object") return "Not a JSON object";
    if (o.format !== DECK_FORMAT) return "Not a APEX 27 deck file";
    if (o.version > DECK_VERSION) return `File version ${o.version} is newer than this app supports (${DECK_VERSION})`;
    if (!Array.isArray(o.decks) || !Array.isArray(o.cards)) return "Missing decks or cards";
    const ids = new Set(o.decks.map((d) => d.id));
    for (const d of o.decks) if (!d.id || typeof d.name !== "string") return "A deck is missing id or name";
    for (const c of o.cards) {
      if (!c.id || !c.deckId || !c.type) return "A card is missing id, deckId or type";
      if (!ids.has(c.deckId)) return `Card ${c.id} references an unknown deck`;
    }
    return null;
  }
  function remapDeckJson(o, existingGuids = /* @__PURE__ */ new Set()) {
    const dmap = new Map(o.decks.map((d) => [d.id, rid("deck")]));
    const cmap = /* @__PURE__ */ new Map();
    const nmap = /* @__PURE__ */ new Map();
    let skipped = 0;
    const decks = o.decks.map((d) => ({ ...d, id: dmap.get(d.id), parentId: d.parentId ? dmap.get(d.parentId) || null : null, updated: Date.now() }));
    const cards = [];
    for (const c of o.cards) {
      if (c.guid && existingGuids.has(c.guid + "|" + c.ord)) {
        skipped++;
        continue;
      }
      const nid = c.noteId ? nmap.get(c.noteId) || (nmap.set(c.noteId, rid("note")), nmap.get(c.noteId)) : rid("note");
      const id = rid("card");
      cmap.set(c.id, id);
      cards.push({ ...c, id, deckId: dmap.get(c.deckId), noteId: nid, updated: Date.now() });
    }
    const reviews = (o.reviews || []).filter((r) => cmap.has(r.cardId)).map((r) => ({ ...r, id: rid("rev"), cardId: cmap.get(r.cardId) }));
    return { decks, cards, reviews, skipped };
  }
  const flat = (s) => String(s != null ? s : "").replace(/\t/g, " ").replace(/\r?\n/g, "<br>");
  function cardsToTsv(cards) {
    const seen = /* @__PURE__ */ new Set();
    const lines = ["#separator:tab", "#html:true", "#tags column:3"];
    for (const c of cards) {
      const k = c.noteId || c.id;
      if (seen.has(k)) continue;
      seen.add(k);
      const f = c.fields || {};
      const front = c.type === "cloze" ? f.cloze || f.front || "" : f.front;
      const back = c.type === "cloze" ? f.extra || "" : [f.back, f.extra].filter(Boolean).join("<br><br>");
      lines.push([flat(front), flat(back), (c.tags || []).join(" ")].join("	"));
    }
    return lines.join("\n") + "\n";
  }
  function parseTsv(text) {
    let sep = "	";
    const rows = [];
    for (const raw of String(text).replace(/^﻿/, "").split(/\r?\n/)) {
      const line = raw.trimEnd();
      if (!line) continue;
      if (line.startsWith("#")) {
        const m = /^#separator:(.*)$/.exec(line);
        if (m) sep = { tab: "	", comma: ",", semicolon: ";", pipe: "|", space: " " }[m[1].toLowerCase()] || m[1];
        continue;
      }
      if (!raw.includes(sep) && sep === "	") {
        if (raw.includes(";")) sep = ";";
        else if (raw.includes(",")) sep = ",";
      }
      const parts = line.split(sep);
      if (parts.length < 2) continue;
      rows.push({ front: parts[0].trim(), back: parts[1].trim(), tags: (parts[2] || "").split(/\s+/).filter(Boolean) });
    }
    return rows;
  }
  const isClozeText = (s) => /\{\{c\d+::/.test(s);
};
__d["js/services/apkg.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "importApkg", { enumerable: true, get: () => importApkg });
  Object.defineProperty(exports, "exportApkg", { enumerable: true, get: () => exportApkg });
  const { SqliteReader, SqliteBuilder } = __r("js/services/sqlite-lite.js");
  const { dayStartAfter } = __r("js/services/srs.js");
  const JSZ = () => {
    const z = globalThis.JSZip;
    if (!z) throw new Error("JSZip is not loaded");
    return z;
  };
  const SEP = "";
  const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp" };
  const extOf = (n) => (n.split(".").pop() || "").toLowerCase();
  const b64 = (u8) => {
    let s = "";
    for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return btoa(s);
  };
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const rid = (p) => `${p}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  const MAX_IMG = 3 * 1024 * 1024;
  async function sha1int(s) {
    try {
      const d = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s));
      return parseInt([...new Uint8Array(d)].slice(0, 4).map((x) => x.toString(16).padStart(2, "0")).join(""), 16);
    } catch {
      return 0;
    }
  }
  const stripHtmlText = (s) => String(s).replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ");
  async function importApkg(buffer, { onProgress = () => {
  } } = {}) {
    var _a, _b;
    const warnings = [];
    const JSZip = JSZ();
    let zip;
    try {
      zip = await JSZip.loadAsync(buffer);
    } catch {
      throw new Error("Not a valid .apkg file (cannot open as ZIP)");
    }
    const names = Object.keys(zip.files);
    if (names.length > 2e4) throw new Error("Package rejected: too many entries (" + names.length + ")");
    let totalUncompressed = 0;
    for (const n of names) {
      const u = zip.files[n] && zip.files[n]._data && zip.files[n]._data.uncompressedSize;
      if (typeof u === "number") {
        totalUncompressed += u;
        if (u > 128 * 1024 * 1024) throw new Error('Package rejected: entry "' + n + '" is too large');
      }
    }
    if (totalUncompressed > 512 * 1024 * 1024) throw new Error("Package rejected: uncompressed size exceeds 512MB");
    const dbName = names.includes("collection.anki21") ? "collection.anki21" : names.includes("collection.anki2") ? "collection.anki2" : null;
    if (!dbName) {
      if (names.includes("collection.anki21b")) throw new Error('This package uses the newer Anki 2.1.50+ format (collection.anki21b). In Anki, export again with "Support older Anki versions" enabled, then import the new file.');
      throw new Error("Invalid .apkg: no collection database found");
    }
    onProgress(0.1);
    const dbBytes = await zip.file(dbName).async("uint8array");
    if (dbBytes.length > 64 * 1024 * 1024) throw new Error("Package rejected: collection database exceeds 64MB");
    let rd;
    try {
      rd = new SqliteReader(dbBytes);
    } catch (e) {
      throw new Error("Collection database is corrupted: " + e.message);
    }
    for (const tname of ["col", "notes", "cards"]) if (!rd.schema[tname]) throw new Error(`Invalid collection: table "${tname}" missing`);
    const col = rd.rows("col")[0];
    if (!col) throw new Error("Invalid collection: empty col table");
    let models, deckMap;
    try {
      models = JSON.parse(col.models);
      deckMap = JSON.parse(col.decks);
    } catch {
      throw new Error("Invalid collection metadata (models/decks JSON)");
    }
    const crtSec = col.crt || 0;
    const notes = rd.rows("notes");
    const cards = rd.rows("cards");
    const revlog = rd.schema.revlog ? rd.rows("revlog") : [];
    if (notes.length > 1e5 || cards.length > 1e5) throw new Error("Package rejected: more than 100000 notes/cards");
    onProgress(0.3);
    let mediaMap = {};
    if (zip.file("media")) {
      try {
        mediaMap = JSON.parse(await zip.file("media").async("string"));
      } catch {
        warnings.push("media index unreadable; images skipped");
      }
    }
    const nameToKey = {};
    Object.entries(mediaMap).forEach(([k, v]) => {
      nameToKey[v] = k;
    });
    const mediaCache = {};
    let mediaBytes = 0;
    const mediaUri = async (fname) => {
      if (fname in mediaCache) return mediaCache[fname];
      const key = nameToKey[fname];
      const f = key !== void 0 ? zip.file(key) : null;
      let uri = null;
      if (f) {
        const u8 = await f.async("uint8array");
        const mime = MIME[extOf(fname)];
        mediaBytes += u8.length;
        if (mime && mime !== "image/svg+xml" && u8.length <= MAX_IMG && mediaBytes <= 128 * 1024 * 1024) uri = `data:${mime};base64,${b64(u8)}`;
        else warnings.push(`media "${fname}" skipped (${mime === "image/svg+xml" ? "svg not imported for safety" : mime ? "too large / media budget exceeded" : "unsupported type"})`);
      }
      return mediaCache[fname] = uri;
    };
    const convertHtml = async (html) => {
      let out2 = String(html != null ? html : "").slice(0, 2e5);
      out2 = out2.replace(/<(script|iframe|object|embed|form|link|meta|base)\b[\s\S]*?(?:<\/\1\s*>|\/>|>)/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "$1=$2#$2");
      const imgs = [...out2.matchAll(/<img\b[^>]*?\bsrc=(["'])(.*?)\1[^>]*>/gi)];
      for (const m of imgs) {
        let src = m[2];
        try {
          src = decodeURIComponent(src);
        } catch {
        }
        const uri = /^data:image\/(png|jpeg|gif|webp);base64,/i.test(src) && src.length <= 4 * 1024 * 1024 ? src : /^data:/i.test(src) ? null : await mediaUri(src);
        out2 = out2.replace(m[0], uri ? `<img src="${uri}">` : "");
      }
      if (/\[sound:/.test(out2)) {
        out2 = out2.replace(/\[sound:[^\]]*\]/g, "");
        warnings.push("audio ([sound:]) is not supported and was removed");
      }
      return out2;
    };
    const decks = [];
    const deckByName = {};
    const ankiDeckToId = {};
    const ensureDeck = (full) => {
      const parts = String(full).slice(0, 300).split("::").filter(Boolean).slice(0, 8).map((x) => x.slice(0, 80));
      let parent = null;
      let path = "";
      for (const p of parts) {
        path = path ? `${path}::${p}` : p;
        if (!deckByName[path]) {
          const d = { id: rid("deck"), name: p, parentId: parent, created: Date.now(), updated: Date.now() };
          decks.push(d);
          deckByName[path] = d;
        }
        parent = deckByName[path].id;
      }
      return parent;
    };
    Object.entries(deckMap).forEach(([did, d]) => {
      if (d.dyn) {
        warnings.push(`filtered deck "${d.name}" ignored`);
        return;
      }
      ankiDeckToId[did] = d.name === "Default" ? null : d.name;
    });
    const defaultDeckName = "Imported";
    const notesById = new Map(notes.map((n) => [n.id, n]));
    const unsupported = {};
    const out = [];
    const cardIdMap = /* @__PURE__ */ new Map();
    let i = 0;
    for (const c of cards) {
      const n = notesById.get(c.nid);
      if (!n) {
        warnings.push(`card ${c.id} has no note; skipped`);
        continue;
      }
      const model = models[n.mid];
      const flds = String(n.flds).split(SEP);
      const tags = String(n.tags || "").trim().split(/\s+/).filter(Boolean).slice(0, 50).map((t) => t.slice(0, 64));
      let type = "basic";
      const f = {};
      let ord = c.ord || 0;
      if (!model) {
        unsupported["(unknown)"] = (unsupported["(unknown)"] || 0) + 1;
      }
      const isCloze = model && model.type === 1;
      if (isCloze) {
        type = "cloze";
        f.cloze = await convertHtml(flds[0]);
        f.extra = await convertHtml(flds[1] || "");
        ord = (c.ord || 0) + 1;
      } else {
        const nt = model ? model.tmpls.length : 1;
        if (model && nt === 2 && flds.length >= 2 && model.tmpls[1].qfmt.includes("{{" + (((_a = model.flds[1]) == null ? void 0 : _a.name) || "\0") + "}}")) type = "reversed";
        else if (model && nt > 1) {
          unsupported[model.name] = (unsupported[model.name] || 0) + 1;
          if (c.ord > 0) continue;
        } else if (model && (flds.length > 2 || /image.occlusion/i.test(model.name))) unsupported[model.name] = (unsupported[model.name] || 0) + 1;
        f.front = await convertHtml(flds[0]);
        f.back = await convertHtml(flds[1] || "");
        if (flds.length > 2) f.more = await Promise.all(flds.slice(2).map(async (v, k) => {
          var _a2, _b2;
          return { name: ((_b2 = (_a2 = model == null ? void 0 : model.flds) == null ? void 0 : _a2[k + 2]) == null ? void 0 : _b2.name) || `Field ${k + 3}`, value: await convertHtml(v) };
        }));
        if (type === "reversed") ord = c.ord || 0;
        else ord = 0;
      }
      const deckName = (_b = ankiDeckToId[String(c.did)]) != null ? _b : defaultDeckName;
      const deckId = ensureDeck(deckName);
      let state = "new", due = Date.now(), interval = 0;
      if (c.type === 2 || c.queue === 2 || c.queue === -1 && c.type === 2) {
        state = "review";
        due = crtSec * 1e3 + c.due * 864e5;
        interval = Math.max(1, c.ivl);
        due = dayStartAfter(due, 0);
      } else if (c.type === 1) {
        state = "learning";
        due = c.due * 1e3;
      } else if (c.type === 3) {
        state = "relearning";
        due = c.due * 1e3;
        interval = Math.max(1, c.ivl);
      }
      const rec = { id: rid("card"), deckId, noteId: "n_" + n.id, guid: n.guid, ord, type, fields: f, tags, state, step: 0, due, interval, ease: c.factor || 2500, reps: c.reps || 0, lapses: c.lapses || 0, created: n.id > 1e11 ? n.id : Date.now(), updated: Date.now(), suspended: c.queue === -1 ? 1 : 0 };
      if (state === "new") {
        rec.ease = 2500;
      }
      cardIdMap.set(c.id, rec.id);
      out.push(rec);
      if (++i % 200 === 0) onProgress(0.3 + 0.5 * (i / cards.length));
    }
    for (const [k, v] of Object.entries(unsupported)) warnings.push(`${v} card(s) of note type "${k}" imported with simplified front/back fields`);
    const reviews = [];
    const stateOfType = ["learning", "review", "relearning", "review"];
    for (const r of revlog) {
      const cid = cardIdMap.get(r.cid);
      if (!cid) continue;
      reviews.push({ id: rid("rev"), cardId: cid, ts: r.id, rating: Math.min(4, Math.max(1, r.ease)), prevState: stateOfType[r.type] || "review", interval: r.ivl, imported: 1 });
    }
    onProgress(1);
    const usedDeckIds = new Set(out.map((c) => c.deckId));
    const keep = decks.filter((d) => usedDeckIds.has(d.id) || decks.some((x) => x.parentId === d.id));
    return { decks: keep, cards: out, reviews, warnings: [...new Set(warnings)], summary: { notes: notes.length, cards: out.length, decks: keep.length, reviews: reviews.length } };
  }
  const MODELS = (mid, now) => {
    const fld = (name, ord) => ({ name, ord, sticky: false, rtl: false, font: "Arial", size: 20, media: [] });
    const base = { vers: [], tags: [], did: 1, usn: -1, mod: now, sortf: 0, latexPre: "", latexPost: "", css: ".card{font-family:arial;font-size:1.25rem;text-align:center;color:black;background-color:white}.cloze{font-weight:bold;color:blue}", latexsvg: false };
    const tm = (name, ord, q, a) => ({ name, ord, qfmt: q, afmt: a, bqfmt: "", bafmt: "", did: null, bfont: "", bsize: 0 });
    return {
      [mid.basic]: { ...base, id: mid.basic, name: "Basic", type: 0, flds: [fld("Front", 0), fld("Back", 1)], tmpls: [tm("Card 1", 0, "{{Front}}", "{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}")], req: [[0, "all", [0]]] },
      [mid.rev]: { ...base, id: mid.rev, name: "Basic (and reversed card)", type: 0, flds: [fld("Front", 0), fld("Back", 1)], tmpls: [tm("Card 1", 0, "{{Front}}", "{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}"), tm("Card 2", 1, "{{Back}}", "{{FrontSide}}\n\n<hr id=answer>\n\n{{Front}}")], req: [[0, "all", [0]], [1, "all", [1]]] },
      [mid.cloze]: { ...base, id: mid.cloze, name: "Cloze", type: 1, flds: [fld("Text", 0), fld("Extra", 1)], tmpls: [tm("Cloze", 0, "{{cloze:Text}}", "{{cloze:Text}}<br>\n{{Extra}}")], req: [[0, "all", [0]]] }
    };
  };
  async function exportApkg({ decks, cards, reviews = [] }, { onProgress = () => {
  } } = {}) {
    var _a;
    const JSZip = JSZ();
    const zip = new JSZip();
    const now = Date.now();
    const nowSec = Math.floor(now / 1e3);
    const crt = Math.floor(dayStartAfter(now, 0) / 1e3);
    const mid = { basic: now - 3, rev: now - 2, cloze: now - 1 };
    const byId = new Map(decks.map((d) => [d.id, d]));
    const fullName = (d) => {
      const parts = [];
      let x = d;
      let g = 0;
      while (x && g++ < 20) {
        parts.unshift(x.name.replace(/::/g, "-"));
        x = x.parentId ? byId.get(x.parentId) : null;
      }
      return parts.join("::");
    };
    const ankiDeckId = /* @__PURE__ */ new Map();
    const deckJson = { 1: { id: 1, name: "Default", desc: "", mod: nowSec, usn: -1, collapsed: false, browserCollapsed: false, newToday: [0, 0], revToday: [0, 0], lrnToday: [0, 0], timeToday: [0, 0], dyn: 0, extendNew: 10, extendRev: 50, conf: 1 } };
    decks.forEach((d, i) => {
      const id = now - 1e3 + i;
      ankiDeckId.set(d.id, id);
      deckJson[id] = { ...deckJson[1], id, name: fullName(d) };
    });
    const media = {};
    let mediaN = 0;
    const mediaByHash = /* @__PURE__ */ new Map();
    const extractImgs = (html) => String(html != null ? html : "").replace(/<img\b[^>]*?\bsrc=(["'])(data:image\/([a-z+]+);base64,([^"']+))\1[^>]*>/gi, (m, q, uri, sub, data) => {
      if (mediaByHash.has(uri)) return `<img src="${mediaByHash.get(uri)}">`;
      const ext = sub === "jpeg" ? "jpg" : sub === "svg+xml" ? "svg" : sub;
      const fname = `fariss_${mediaN}.${ext}`;
      zip.file(String(mediaN), fromB64(data));
      media[mediaN] = fname;
      mediaN++;
      mediaByHash.set(uri, fname);
      return `<img src="${fname}">`;
    });
    const noteRows = [];
    const cardRows = [];
    const noteSeen = /* @__PURE__ */ new Map();
    let nid = now;
    let cidSeq = now;
    let pos = 0;
    const fieldHtml = (c) => {
      const f = c.fields || {};
      const more = (f.more || []).map((m) => `<br><b>${m.name}:</b> ${m.value}`).join("");
      return { front: extractImgs(f.front), back: extractImgs((f.back || "") + (f.extra ? `<br><br>${f.extra}` : "") + more), cloze: extractImgs(f.cloze || f.front || ""), extra: extractImgs(f.extra || "") };
    };
    let k = 0;
    for (const c of cards) {
      let note = noteSeen.get(c.noteId || c.id);
      if (!note) {
        const h = fieldHtml(c);
        const m = c.type === "cloze" ? mid.cloze : c.type === "reversed" ? mid.rev : mid.basic;
        const flds = c.type === "cloze" ? [h.cloze, h.extra] : [h.front, h.back];
        note = { id: ++nid, guid: c.guid || rid("g").slice(0, 10), mid: m };
        noteSeen.set(c.noteId || c.id, note);
        noteRows.push([note.id, note.guid, m, nowSec, -1, " " + (c.tags || []).join(" ") + (((_a = c.tags) == null ? void 0 : _a.length) ? " " : ""), flds.join(SEP), stripHtmlText(flds[0]), await sha1int(stripHtmlText(flds[0])), 0, ""]);
      }
      const ord = c.type === "cloze" ? Math.max(0, (c.ord || 1) - 1) : c.ord || 0;
      let type = 0, queue = 0, due = pos++, ivl = 0, left = 0;
      if (c.state === "review") {
        type = 2;
        queue = 2;
        due = Math.max(0, Math.floor((c.due - crt * 1e3) / 864e5));
        ivl = c.interval || 1;
      } else if (c.state === "learning") {
        type = 1;
        queue = 1;
        due = Math.floor(c.due / 1e3);
        left = 1001;
      } else if (c.state === "relearning") {
        type = 3;
        queue = 1;
        due = Math.floor(c.due / 1e3);
        ivl = c.interval || 1;
        left = 1001;
      }
      if (c.suspended) queue = -1;
      cardRows.push([++cidSeq, note.id, ankiDeckId.get(c.deckId) || 1, ord, nowSec, -1, type, queue, due, ivl, c.ease || 2500, c.reps || 0, c.lapses || 0, left, 0, 0, 0, ""]);
      if (++k % 500 === 0) onProgress(0.5 * k / cards.length);
    }
    const cardIdByOurs = /* @__PURE__ */ new Map();
    cards.forEach((c, i) => cardIdByOurs.set(c.id, cardRows[i][0]));
    const revRows = reviews.filter((r) => cardIdByOurs.has(r.cardId)).map((r, i) => [r.ts + i % 1e3 * 0, cardIdByOurs.get(r.cardId), -1, r.rating, r.interval || 0, 0, 2500, 0, r.prevState === "review" ? 1 : r.prevState === "relearning" ? 2 : 0]);
    const seen = /* @__PURE__ */ new Set();
    revRows.forEach((r) => {
      while (seen.has(r[0])) r[0]++;
      seen.add(r[0]);
    });
    const conf = { nextPos: pos + 1, estTimes: true, activeDecks: [1], sortType: "noteFld", timeLim: 0, sortBackwards: false, addToCur: true, curDeck: 1, newBury: true, newSpread: 0, dueCounts: true, curModel: String(mid.basic), collapseTime: 1200 };
    const dconf = { 1: { id: 1, name: "Default", replayq: true, lapse: { leechFails: 8, minInt: 1, delays: [10], leechAction: 0, mult: 0 }, rev: { perDay: 200, fuzz: 0.05, ivlFct: 1, maxIvl: 36500, ease4: 1.3, bury: true, minSpace: 1 }, timer: 0, maxTaken: 60, usn: 0, new: { perDay: 20, delays: [1, 10], separate: true, ints: [1, 4, 7], initialFactor: 2500, bury: true, order: 1 }, mod: 0, autoplay: true } };
    const b = new SqliteBuilder();
    b.addTable(
      "col",
      "CREATE TABLE col (id integer primary key, crt integer not null, mod integer not null, scm integer not null, ver integer not null, dty integer not null, usn integer not null, ls integer not null, conf text not null, models text not null, decks text not null, dconf text not null, tags text not null)",
      [[1, crt, now, now, 11, 0, 0, 0, JSON.stringify(conf), JSON.stringify(MODELS(mid, nowSec)), JSON.stringify(deckJson), JSON.stringify(dconf), "{}"]],
      0
    );
    b.addTable("notes", "CREATE TABLE notes (id integer primary key, guid text not null, mid integer not null, mod integer not null, usn integer not null, tags text not null, flds text not null, sfld integer not null, csum integer not null, flags integer not null, data text not null)", noteRows, 0);
    b.addTable("cards", "CREATE TABLE cards (id integer primary key, nid integer not null, did integer not null, ord integer not null, mod integer not null, usn integer not null, type integer not null, queue integer not null, due integer not null, ivl integer not null, factor integer not null, reps integer not null, lapses integer not null, left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null)", cardRows, 0);
    b.addTable("revlog", "CREATE TABLE revlog (id integer primary key, cid integer not null, usn integer not null, ease integer not null, ivl integer not null, lastIvl integer not null, factor integer not null, time integer not null, type integer not null)", revRows, 0);
    b.addTable("graves", "CREATE TABLE graves (usn integer not null, oid integer not null, type integer not null)", [], -1);
    const dbBytes = b.build();
    zip.file("collection.anki2", dbBytes);
    zip.file("media", JSON.stringify(media));
    onProgress(0.8);
    const blob = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" }, (m) => onProgress(0.8 + 0.2 * m.percent / 100));
    return { bytes: blob, summary: { decks: decks.length, cards: cards.length, notes: noteRows.length, media: mediaN } };
  }
};
__d["js/services/sqlite-lite.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "SqliteReader", { enumerable: true, get: () => SqliteReader });
  Object.defineProperty(exports, "SqliteBuilder", { enumerable: true, get: () => SqliteBuilder });
  const td = new TextDecoder("utf-8");
  const te = new TextEncoder();
  class SqliteReader {
    constructor(bytes) {
      this.b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      this.v = new DataView(this.b.buffer, this.b.byteOffset, this.b.byteLength);
      const magic = td.decode(this.b.subarray(0, 15));
      if (magic !== "SQLite format 3") throw new Error("Not an SQLite database");
      this.ps = this.v.getUint16(16);
      if (this.ps === 1) this.ps = 65536;
      this.U = this.ps - this.b[20];
      if (this.v.getUint32(56) !== 1) throw new Error("Unsupported SQLite text encoding (UTF-8 only)");
      this._schema = null;
    }
    varint(o) {
      let r = 0n, i = 0;
      for (; i < 8; i++) {
        const c = this.b[o + i];
        r = r << 7n | BigInt(c & 127);
        if (!(c & 128)) return [Number(r), i + 1];
      }
      r = r << 8n | BigInt(this.b[o + 8]);
      return [Number(BigInt.asIntN(64, r)), 9];
    }
    page(n) {
      const s = (n - 1) * this.ps;
      if (n < 1 || s + this.ps > this.b.length) throw new Error(`Corrupt database: page ${n} out of range`);
      return s;
    }
    payload(cellOff, plen, isTableLeaf) {
      const U = this.U;
      const maxLocal = U - 35;
      const minLocal = Math.floor((U - 12) * 32 / 255) - 23;
      if (plen <= maxLocal) return this.b.subarray(cellOff, cellOff + plen);
      let local = minLocal + (plen - minLocal) % (U - 4);
      if (local > maxLocal) local = minLocal;
      const out = new Uint8Array(plen);
      out.set(this.b.subarray(cellOff, cellOff + local), 0);
      let got = local;
      let next = this.v.getUint32(cellOff + local);
      let guard = 0;
      while (next && got < plen) {
        if (++guard > 1e5) throw new Error("Corrupt overflow chain");
        const po = this.page(next);
        const take = Math.min(U - 4, plen - got);
        out.set(this.b.subarray(po + 4, po + 4 + take), got);
        got += take;
        next = this.v.getUint32(po);
      }
      if (got < plen) throw new Error("Corrupt overflow data");
      return out;
    }
    decodeRecord(p) {
      const dv = new DataView(p.buffer, p.byteOffset, p.byteLength);
      const [hlen, n0] = this.varint2(p, 0);
      let o = n0;
      const types = [];
      while (o < hlen) {
        const [t, n] = this.varint2(p, o);
        types.push(t);
        o += n;
      }
      const vals = [];
      let d = hlen;
      for (const t of types) {
        if (t === 0) vals.push(null);
        else if (t >= 1 && t <= 6) {
          const sz = [0, 1, 2, 3, 4, 6, 8][t];
          let x = 0n;
          for (let i = 0; i < sz; i++) x = x << 8n | BigInt(p[d + i]);
          x = BigInt.asIntN(sz * 8, x);
          vals.push(Number(x));
          d += sz;
        } else if (t === 7) {
          vals.push(dv.getFloat64(d));
          d += 8;
        } else if (t === 8) vals.push(0);
        else if (t === 9) vals.push(1);
        else if (t >= 12) {
          const len = t % 2 === 0 ? (t - 12) / 2 : (t - 13) / 2;
          const slice = p.subarray(d, d + len);
          vals.push(t % 2 === 0 ? slice.slice() : td.decode(slice));
          d += len;
        } else throw new Error("Corrupt record");
      }
      return vals;
    }
    varint2(p, o) {
      let r = 0n;
      for (let i = 0; i < 8; i++) {
        const c = p[o + i];
        r = r << 7n | BigInt(c & 127);
        if (!(c & 128)) return [Number(r), i + 1];
      }
      r = r << 8n | BigInt(p[o + 8]);
      return [Number(r), 9];
    }
    // Walk a table b-tree, yielding [rowid, valuesArray]
    *walk(rootPage, depth = 0) {
      if (depth > 20) throw new Error("Corrupt b-tree (too deep)");
      const po = this.page(rootPage);
      const hdr = rootPage === 1 ? po + 100 : po;
      const type = this.b[hdr];
      const nCells = this.v.getUint16(hdr + 3);
      if (type === 13) {
        const ptrs = hdr + 8;
        for (let i = 0; i < nCells; i++) {
          let c = po + this.v.getUint16(ptrs + i * 2);
          const [plen, n1] = this.varint(c);
          c += n1;
          const [rowid, n2] = this.varint(c);
          c += n2;
          yield [rowid, this.decodeRecord(this.payload(c, plen, true))];
        }
      } else if (type === 5) {
        const ptrs = hdr + 12;
        for (let i = 0; i < nCells; i++) {
          const c = po + this.v.getUint16(ptrs + i * 2);
          yield* this.walk(this.v.getUint32(c), depth + 1);
        }
        yield* this.walk(this.v.getUint32(hdr + 8), depth + 1);
      } else throw new Error(`Unsupported b-tree page type ${type}`);
    }
    get schema() {
      if (this._schema) return this._schema;
      const s = {};
      for (const [, r] of this.walk(1)) {
        if (r[0] === "table") s[r[1]] = { root: r[3], sql: r[4], columns: parseColumns(r[4]) };
      }
      return this._schema = s;
    }
    tables() {
      return Object.keys(this.schema);
    }
    // Returns array of objects keyed by column name. INTEGER PRIMARY KEY gets the rowid.
    rows(table) {
      const t = this.schema[table];
      if (!t) throw new Error(`Table not found: ${table}`);
      const out = [];
      for (const [rowid, vals] of this.walk(t.root)) {
        const o = {};
        t.columns.forEach((c, i) => {
          o[c.name] = c.pk && vals[i] === null ? rowid : vals[i] === void 0 ? null : vals[i];
        });
        out.push(o);
      }
      return out;
    }
  }
  function parseColumns(sql) {
    if (!sql) return [];
    const start = sql.indexOf("(");
    const end = sql.lastIndexOf(")");
    const inner = sql.slice(start + 1, end);
    const parts = [];
    let depth = 0, cur = "";
    for (const ch of inner) {
      if (ch === "(") depth++;
      if (ch === ")") depth--;
      if (ch === "," && depth === 0) {
        parts.push(cur);
        cur = "";
      } else cur += ch;
    }
    if (cur.trim()) parts.push(cur);
    return parts.map((p) => p.trim()).filter((p) => !/^(primary|unique|foreign|check|constraint)\b/i.test(p)).map((p) => {
      const m = /^["'`\[]?([^"'`\]\s]+)["'`\]]?\s*(.*)$/s.exec(p);
      return { name: m[1], pk: /integer\s+primary\s+key/i.test(m[2]) };
    });
  }
  const PS = 4096;
  function vInt(n) {
    if (n < 0) throw new Error("negative varint");
    const out = [];
    let big = BigInt(n);
    if (big > 0xffffffffffffffn) throw new Error("varint too large");
    const bytes = [];
    do {
      bytes.unshift(Number(big & 0x7fn));
      big >>= 7n;
    } while (big > 0n);
    for (let i = 0; i < bytes.length - 1; i++) bytes[i] |= 128;
    return bytes;
  }
  function serial(v) {
    if (v === null || v === void 0) return { t: 0, d: [] };
    if (typeof v === "number" && Number.isInteger(v)) {
      if (v === 0) return { t: 8, d: [] };
      if (v === 1) return { t: 9, d: [] };
      const sizes = [[1, 1], [2, 2], [3, 3], [4, 4], [5, 6], [6, 8]];
      for (const [t, sz] of sizes) {
        const lim = 2n ** BigInt(sz * 8 - 1);
        const bv = BigInt(v);
        if (bv >= -lim && bv < lim) {
          const d = [];
          let x = BigInt.asUintN(sz * 8, bv);
          for (let i = 0; i < sz; i++) {
            d.unshift(Number(x & 0xffn));
            x >>= 8n;
          }
          return { t, d };
        }
      }
    }
    if (typeof v === "number") {
      const b = new Uint8Array(8);
      new DataView(b.buffer).setFloat64(0, v);
      return { t: 7, d: [...b] };
    }
    if (typeof v === "string") {
      const b = te.encode(v);
      return { t: 13 + 2 * b.length, d: b };
    }
    if (v instanceof Uint8Array) return { t: 12 + 2 * v.length, d: v };
    throw new Error("Unsupported value type");
  }
  function record(values) {
    const ser = values.map(serial);
    const hdrBody = ser.flatMap((s) => vInt(s.t));
    let hlen = hdrBody.length + 1;
    if (hlen >= 128) hlen = hdrBody.length + 2;
    const hb = [...vInt(hlen), ...hdrBody];
    const parts = [Uint8Array.from(hb), ...ser.map((s) => Uint8Array.from(s.d))];
    const total = parts.reduce((a, p) => a + p.length, 0);
    const out = new Uint8Array(total);
    let o = 0;
    parts.forEach((p) => {
      out.set(p, o);
      o += p.length;
    });
    return out;
  }
  class SqliteBuilder {
    constructor() {
      this.pages = [null];
      this.master = [];
    }
    // page 1 reserved
    newPage() {
      const p = new Uint8Array(PS);
      this.pages.push(p);
      return { n: this.pages.length, buf: p };
    }
    // rows: array of arrays. If pkCol >= 0 that column is the rowid (stored as NULL in the record).
    addTable(name, sql, rows, pkCol = -1) {
      const U = PS, maxLocal = U - 35, minLocal = Math.floor((U - 12) * 32 / 255) - 23;
      const cells = rows.map((r, i) => {
        const rowid = pkCol >= 0 ? r[pkCol] : i + 1;
        const vals = pkCol >= 0 ? r.map((v, j) => j === pkCol ? null : v) : r;
        const pay = record(vals);
        let local = pay, ovf = 0;
        if (pay.length > maxLocal) {
          let k = minLocal + (pay.length - minLocal) % (U - 4);
          if (k > maxLocal) k = minLocal;
          local = pay.subarray(0, k);
          let rest = pay.subarray(k);
          let prev = null;
          while (rest.length) {
            const pg = this.newPage();
            const take = Math.min(U - 4, rest.length);
            pg.buf.set(rest.subarray(0, take), 4);
            if (prev) new DataView(prev.buf.buffer).setUint32(0, pg.n);
            else ovf = pg.n;
            prev = pg;
            rest = rest.subarray(take);
          }
        }
        const head = [...vInt(pay.length), ...vInt(rowid)];
        const cell = new Uint8Array(head.length + local.length + (ovf ? 4 : 0));
        cell.set(head, 0);
        cell.set(local, head.length);
        if (ovf) new DataView(cell.buffer).setUint32(head.length + local.length, ovf);
        return { rowid, cell };
      });
      let level = [];
      const flushLeaf = (group) => {
        var _a, _b;
        const pg = this.newPage();
        const dv = new DataView(pg.buf.buffer);
        pg.buf[0] = 13;
        dv.setUint16(3, group.length);
        let end = PS;
        group.forEach((c, i) => {
          end -= c.cell.length;
          pg.buf.set(c.cell, end);
          dv.setUint16(8 + i * 2, end);
        });
        dv.setUint16(5, end);
        level.push({ n: pg.n, maxRowid: (_b = (_a = group[group.length - 1]) == null ? void 0 : _a.rowid) != null ? _b : 0 });
      };
      if (!cells.length) flushLeaf([]);
      else {
        let group = [], used = 8;
        for (const c of cells) {
          if (used + 2 + c.cell.length > PS && group.length) {
            flushLeaf(group);
            group = [];
            used = 8;
          }
          group.push(c);
          used += 2 + c.cell.length;
        }
        if (group.length) flushLeaf(group);
      }
      while (level.length > 1) {
        const maxKids = 200;
        const groups = [];
        for (let i = 0; i < level.length; i += maxKids) groups.push(level.slice(i, i + maxKids));
        if (groups.length > 1 && groups[groups.length - 1].length === 1) groups[groups.length - 1].unshift(groups[groups.length - 2].pop());
        const next = [];
        for (const g of groups) {
          const pg = this.newPage();
          const dv = new DataView(pg.buf.buffer);
          pg.buf[0] = 5;
          dv.setUint16(3, g.length - 1);
          dv.setUint32(8, g[g.length - 1].n);
          let end = PS;
          g.slice(0, -1).forEach((k, i) => {
            const key = vInt(k.maxRowid);
            const cell = new Uint8Array(4 + key.length);
            new DataView(cell.buffer).setUint32(0, k.n);
            cell.set(key, 4);
            end -= cell.length;
            pg.buf.set(cell, end);
            dv.setUint16(12 + i * 2, end);
          });
          dv.setUint16(5, end);
          next.push({ n: pg.n, maxRowid: g[g.length - 1].maxRowid });
        }
        level = next;
      }
      this.master.push(["table", name, name, level[0].n, sql]);
    }
    build() {
      const p1 = new Uint8Array(PS);
      const dv = new DataView(p1.buffer);
      const rows = this.master.map((r, i) => ({ rowid: i + 1, cell: (() => {
        const pay = record(r);
        if (pay.length > PS - 135) throw new Error("schema too large for page 1");
        const head = [...vInt(pay.length), ...vInt(i + 1)];
        const c = new Uint8Array(head.length + pay.length);
        c.set(head, 0);
        c.set(pay, head.length);
        return c;
      })() }));
      p1[100] = 13;
      dv.setUint16(103, rows.length);
      let end = PS;
      rows.forEach((c, i) => {
        end -= c.cell.length;
        p1.set(c.cell, end);
        dv.setUint16(108 + i * 2, end);
      });
      dv.setUint16(105, end);
      if (end < 108 + rows.length * 2) throw new Error("sqlite_master overflow");
      p1.set(te.encode("SQLite format 3\0"), 0);
      dv.setUint16(16, PS);
      p1[18] = 1;
      p1[19] = 1;
      p1[20] = 0;
      p1[21] = 64;
      p1[22] = 32;
      p1[23] = 32;
      dv.setUint32(24, 1);
      dv.setUint32(28, this.pages.length);
      dv.setUint32(40, 1);
      dv.setUint32(44, 4);
      dv.setUint32(56, 1);
      dv.setUint32(92, 1);
      dv.setUint32(96, 3039e3);
      this.pages[0] = p1;
      const out = new Uint8Array(this.pages.length * PS);
      this.pages.forEach((p, i) => out.set(p, i * PS));
      return out;
    }
  }
};
__d["js/features/social/social.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const { h } = __r("js/services/utils.js");
  const { getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { pageHead, toast } = __r("js/components/ui.js");
  const L = (a, e) => getLang() === "ar" ? a : e;
  const _apexDb = __r("js/database/db.js");
  window.apexExamBank = {
    list: async () => {
      const exams = await _apexDb.getAll("exams");
      const bank = await _apexDb.getAll("questions");
      const en = getLang() !== "ar";
      const diffOf = (d) => {
        const x = String(d || "").toLowerCase();
        return /hard|صعب|difficult/.test(x) ? 3 : /medium|متوسط/.test(x) ? 2 : 1;
      };
      return exams.map((e) => {
        const pool = e.mode === "manual" ? bank.filter((q) => (e.questionIds || []).includes(q.id)) : bank.filter((q) => !e.subjectId || q.subjectId === e.subjectId);
        const usable = [];
        pool.forEach((q) => {
          const body = String(q.text || "").trim();
          if (body.length < 3 || body.length > 500) return;
          if (q.type === "mcq") {
            const opts = (q.options || []).map((o) => String(o).trim());
            if (opts.length < 2 || opts.length > 4 || opts.some((o) => !o)) return;
            if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= opts.length) return;
            usable.push({ body, choices: opts, answer_index: q.correct, explanation: String(q.explanation || "").slice(0, 500), difficulty: diffOf(q.difficulty) });
          } else if (q.type === "tf") {
            usable.push({ body, choices: en ? ["True", "False"] : ["\u0635\u062D", "\u062E\u0637\u0623"], answer_index: q.correct ? 0 : 1, explanation: String(q.explanation || "").slice(0, 500), difficulty: diffOf(q.difficulty) });
          }
        });
        return { id: e.id, title: e.title || "", total: pool.length, usable: usable.length, questions: usable };
      });
    }
  };
  let loadingScript = null;
  let mount = null;
  let view = "home";
  let fTab = "friends";
  let searchText = "";
  let searchRows = null;
  let searchNote = "";
  let bTab = "friends";
  let bDays = 7;
  let bSubj = "";
  function ensureSocial() {
    if (window.ApexSocial) return Promise.resolve();
    if (loadingScript) return loadingScript;
    const load = (src) => new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => res();
      s.onerror = () => rej(new Error("load_failed"));
      document.head.appendChild(s);
    });
    loadingScript = (window.APEX_SOCIAL_CONFIG ? Promise.resolve() : load("social-config.js")).then(() => load("social.js")).catch((e) => {
      loadingScript = null;
      throw e;
    });
    return loadingScript;
  }
  function api() {
    return window.ApexSocial.api;
  }
  function openTab(tab) {
    ensureSocial().then(() => window.ApexSocial.openPanel(tab)).catch(() => {
      try {
        toast(L("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0648\u062D\u062F\u0629 \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u2014 \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627", "Could not load the social module \u2014 check connection and retry"), "err");
      } catch (e) {
      }
    });
  }
  function redraw() {
    if (mount) {
      mount.textContent = "";
      draw(mount);
    }
  }
  function go(v, tab) {
    view = v;
    if (tab) fTab = tab;
    redraw();
  }
  function errBox() {
    return section(
      L("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0635\u0641\u062D\u0629", "Could not load the page"),
      h("button", { class: "btn small", onclick: () => openTab("profile") }, L("\u0627\u0641\u062A\u062D APEX SOCIAL", "Open APEX SOCIAL"))
    );
  }
  function errMsg(e) {
    const m = e && e.message || "";
    return window.ApexSocial && m ? m : L("\u062D\u062F\u062B \u062E\u0637\u0623\u060C \u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649", "Something went wrong, try again");
  }
  function injectCss() {
    if (document.getElementById("asx-home-css")) return;
    const st = document.createElement("style");
    st.id = "asx-home-css";
    st.textContent = `
.asx-home{--asx-navy:#1e1b4b;--asx-purple:#6d28d9;--asx-lilac:#f5f3ff;--asx-line:#e9e5ff;--asx-gold:#c99a2e;display:flex;flex-direction:column;gap:12px}
.asx-hero{background:linear-gradient(135deg,#eef2ff,#f5f3ff);border-color:var(--asx-line)}
.asx-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.asx-kpi{background:var(--asx-lilac);border:1px solid var(--asx-line);border-radius:12px;padding:10px 6px;text-align:center;display:flex;flex-direction:column;gap:2px}
.asx-kpi b{font-size:18px;color:var(--asx-navy)}
.asx-sec{margin-bottom:8px}
.asx-empty{padding:12px;border:1px dashed #d8d3f5;border-radius:12px;text-align:center}
.asx-soon{display:inline-block;font-size:12px;color:#7c4a03;background:#fef3c7;border:1px solid var(--asx-gold);border-radius:999px;padding:2px 10px}
.asx-badges{display:flex;flex-wrap:wrap;gap:6px}
.asx-badge{background:#fef3c7;border:1px solid var(--asx-gold);color:#78350f;border-radius:999px;padding:4px 10px;font-size:13px}
.asx-shorts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.asx-short{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:12px;border-radius:14px;border:1px solid var(--asx-line);background:#fff;text-align:start;cursor:pointer;min-height:76px;font:inherit;color:var(--asx-navy)}
.asx-short:active{transform:scale(.98)}
.asx-short[disabled]{opacity:.55;cursor:default}
.asx-short small{color:#7c4a03}
.asx-topbar{display:flex;justify-content:flex-end;gap:8px}
.asx-bell{position:relative}
.asx-count{display:inline-block;min-width:18px;padding:0 6px;border-radius:999px;background:var(--asx-purple);color:#fff;font-size:12px;text-align:center;margin-inline-start:4px}
.asx-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.asx-segbtn{padding:9px 4px;border-radius:12px;border:1px solid var(--asx-line);background:#fff;color:var(--asx-navy);font:inherit;font-size:13px;cursor:pointer}
.asx-segbtn.on{background:var(--asx-purple);border-color:var(--asx-purple);color:#fff}
.asx-person{display:flex;flex-direction:column;gap:10px;padding:12px}
.asx-actions{display:flex;gap:6px;flex-wrap:wrap}
.asx-notif{display:flex;gap:10px;align-items:center;padding:12px;border-radius:14px;border:1px solid var(--asx-line);background:#fff;cursor:pointer;font:inherit;text-align:start;color:var(--asx-navy);width:100%}
.asx-notif.unread{border-color:var(--asx-purple);background:var(--asx-lilac)}
.asx-dot{width:8px;height:8px;border-radius:50%;background:var(--asx-purple);flex:none}
.asx-podium{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.asx-pod{background:#fff;border:1px solid var(--asx-line);border-radius:14px;padding:10px 6px;text-align:center;display:flex;flex-direction:column;gap:4px;min-width:0}
.asx-pod.first{border-color:var(--asx-gold);background:#fffbeb}
.asx-pod-rank{font-weight:700;color:#7c4a03}
.asx-person.me{border-color:var(--asx-purple)}
.asx-val{color:var(--asx-navy)}
.asx-search{flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:1px solid var(--asx-line);font:inherit;font-size:15px;background:#fff;color:var(--asx-navy)}
@media (max-width:360px){.asx-kpis{grid-template-columns:1fr 1fr}.asx-seg{grid-template-columns:1fr 1fr}}
`;
    document.head.appendChild(st);
  }
  function section(title, ...kids) {
    return h("div", { class: "card" }, h("div", { class: "asx-sec" }, h("b", null, title)), ...kids);
  }
  function empty(text) {
    return h("div", { class: "asx-empty small muted" }, text);
  }
  function soonCard(title, text) {
    return section(title, h("span", { class: "asx-soon" }, L("\u0642\u0631\u064A\u0628\u0627\u064B", "Soon")), empty(text));
  }
  function kpi(label, val) {
    return h("div", { class: "asx-kpi" }, h("b", null, String(val)), h("span", { class: "small muted" }, label));
  }
  function avatarOf(p) {
    return p.avatar_url ? h("img", { src: p.avatar_url, alt: "", style: { width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" } }) : String(p.display_name || "?").trim().charAt(0).toUpperCase();
  }
  function greet() {
    const hr = (/* @__PURE__ */ new Date()).getHours();
    return hr < 12 ? L("\u0635\u0628\u0627\u062D \u0627\u0644\u062E\u064A\u0631", "Good morning") : hr < 18 ? L("\u0645\u0633\u0627\u0621 \u0627\u0644\u0646\u0648\u0631", "Good afternoon") : L("\u0645\u0633\u0627\u0621 \u0627\u0644\u062E\u064A\u0631", "Good evening");
  }
  function badgeName(b) {
    const m = {
      first_challenge: ["\u0623\u0648\u0644 \u062A\u062D\u062F\u064A", "First challenge"],
      five_challenges: ["5 \u062A\u062D\u062F\u064A\u0627\u062A", "5 challenges"],
      perfect: ["\u0639\u0644\u0627\u0645\u0629 \u0643\u0627\u0645\u0644\u0629", "Perfect score"],
      duel_win: ["\u0641\u0648\u0632 \u0641\u064A \u0645\u0648\u0627\u062C\u0647\u0629", "Duel win"]
    };
    const x = m[b];
    return x ? L(x[0], x[1]) : b;
  }
  function person(p, extra, actions) {
    const kids = [
      h("div", { class: "pf-avatar", style: { width: "48px", height: "48px", overflow: "hidden", flex: "none" } }, avatarOf(p)),
      h(
        "div",
        { class: "grow" },
        h("b", null, p.display_name || "\u2014"),
        h("div", { class: "small muted", dir: "ltr" }, `@${p.username || ""}${p.apex_id ? " \xB7 " + p.apex_id : ""}`),
        ...extra ? [h("div", { class: "small muted" }, extra)] : []
      )
    ];
    return h(
      "div",
      { class: "card asx-person" },
      h("div", { class: "row", style: { gap: "10px", alignItems: "center" } }, ...kids),
      ...actions && actions.length ? [h("div", { class: "asx-actions" }, ...actions)] : []
    );
  }
  function act(label, fn, cls) {
    return h("button", { class: "btn small" + (cls ? " " + cls : ""), type: "button", onclick: fn }, label);
  }
  function presenceText(p) {
    if (p.is_online) return L("\u0645\u062A\u0635\u0644 \u0627\u0644\u0622\u0646", "Online now");
    if (p.last_seen_at) return L("\u0622\u062E\u0631 \u0646\u0634\u0627\u0637: ", "Last seen: ") + new Date(p.last_seen_at).toLocaleString(getLang() === "ar" ? "ar" : "en-GB");
    return "";
  }
  function hero(d) {
    const m = d.me || {}, st = d.stats || {};
    return h(
      "div",
      { class: "card asx-hero" },
      h(
        "div",
        { class: "row", style: { gap: "12px", alignItems: "center" } },
        h("div", { class: "pf-avatar", style: { width: "64px", height: "64px", overflow: "hidden" } }, avatarOf(m)),
        h(
          "div",
          { class: "grow" },
          h("div", { class: "small muted" }, greet()),
          h("h2", { style: { margin: "2px 0" } }, `${L("\u0623\u0647\u0644\u0627\u064B", "Hi")} ${m.display_name || ""}`),
          h("div", { class: "small muted", dir: "ltr" }, `@${m.username || ""} \xB7 ${m.apex_id || ""}`)
        )
      ),
      h(
        "div",
        { class: "asx-kpis" },
        kpi(L("\u0627\u0644\u0645\u0633\u062A\u0648\u0649", "Level"), st.level || 1),
        kpi(L("\u0627\u0644\u0646\u0642\u0627\u0637", "Points"), m.points || 0),
        kpi(L("\u0627\u0644\u0623\u0635\u062F\u0642\u0627\u0621", "Friends"), st.friends || 0)
      )
    );
  }
  function guestCard() {
    return section(
      L("\u0645\u0631\u062D\u0628\u0627\u064B \u0628\u0643 \u0641\u064A APEX SOCIAL", "Welcome to APEX SOCIAL"),
      h("p", { class: "small muted" }, L(
        "\u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0643\u0627\u0645\u0644 \u0628\u062F\u0648\u0646 \u062D\u0633\u0627\u0628. \u0633\u062C\u0651\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u062D\u0633\u0627\u0628 Google \u0644\u062A\u0636\u064A\u0641 \u0623\u0635\u062F\u0642\u0627\u0621\u0643 \u0648\u062A\u0646\u0636\u0645 \u0644\u0642\u0628\u064A\u0644\u0629 \u0648\u062A\u062A\u062D\u062F\u0649 \u0632\u0645\u0644\u0627\u0621\u0643.",
        "The app works fully without an account. Sign in with Google to add friends, join a tribe and challenge classmates."
      )),
      h("button", { class: "btn btn-primary mt", "data-primary": "1", onclick: () => openTab("profile") }, L("\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u062D\u0633\u0627\u0628 Google", "Sign in with Google"))
    );
  }
  function tribeCard(d) {
    const T = d.tribe && d.tribe.tribe;
    if (!T) {
      return section(
        L("\u0642\u0628\u064A\u0644\u062A\u064A", "My tribe"),
        empty(L("\u0623\u0646\u062A \u0644\u0633\u062A \u0641\u064A \u0642\u0628\u064A\u0644\u0629 \u0628\u0639\u062F", "You are not in a tribe yet")),
        h("button", { class: "btn small secondary mt", onclick: () => openTab("tribe") }, L("\u0627\u0646\u0636\u0645 \u0625\u0644\u0649 \u0642\u0628\u064A\u0644\u0629", "Join a tribe"))
      );
    }
    const members = (d.tribe.members || []).length;
    return section(
      L("\u0642\u0628\u064A\u0644\u062A\u064A", "My tribe"),
      h(
        "div",
        { class: "row", style: { gap: "10px", alignItems: "center" } },
        h("div", { style: { fontSize: "28px" } }, T.logo || "\u{1F981}"),
        h(
          "div",
          { class: "grow" },
          h("b", null, T.name),
          h("div", { class: "small muted" }, `${members} / ${T.max_members} \xB7 ${d.tribe.points_week || 0} ${L("\u0646\u0642\u0637\u0629 \u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639", "pts this week")}`)
        )
      ),
      h("button", { class: "btn small secondary mt", onclick: () => openTab("tribe") }, L("\u0641\u062A\u062D \u0627\u0644\u0642\u0628\u064A\u0644\u0629", "Open tribe"))
    );
  }
  function friendsCard(d) {
    const lg = d.league || [];
    const myIdx = lg.findIndex((x) => x.user_id === (d.me && d.me.id));
    return section(
      L("\u0623\u0635\u062F\u0642\u0627\u0626\u064A", "My friends"),
      h(
        "div",
        { class: "asx-kpis" },
        kpi(L("\u0639\u062F\u062F \u0627\u0644\u0623\u0635\u062F\u0642\u0627\u0621", "Friends"), (d.friends || []).length),
        kpi(L("\u062A\u0631\u062A\u064A\u0628\u064A \u0628\u064A\u0646\u0647\u0645 \u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639", "My rank this week"), myIdx >= 0 ? `#${myIdx + 1}` : "\u2014")
      ),
      h("button", { class: "btn small secondary mt", onclick: () => go("friends", "friends") }, L("\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0623\u0635\u062F\u0642\u0627\u0621", "Manage friends"))
    );
  }
  function challengesCard(d) {
    const list = d.chList || [];
    const now = Date.now();
    const invited = list.filter((c) => c.my_status === "invited").length;
    const active = list.filter((c) => c.my_status !== "invited" && !c.finished && new Date(c.closes_at).getTime() > now).length;
    const done = list.filter((c) => c.finished).length;
    return section(
      L("\u0627\u0644\u062A\u062D\u062F\u064A\u0627\u062A", "Challenges"),
      h(
        "div",
        { class: "asx-kpis" },
        kpi(L("\u062F\u0639\u0648\u0627\u062A \u062A\u0646\u062A\u0638\u0631 \u0631\u062F\u0643", "Waiting for you"), invited),
        kpi(L("\u0646\u0634\u0637\u0629", "Active"), active),
        kpi(L("\u0645\u0643\u062A\u0645\u0644\u0629", "Done"), done)
      ),
      h(
        "div",
        { class: "row mt", style: { gap: "8px", flexWrap: "wrap" } },
        h("button", { class: "btn btn-primary", "data-primary": "1", onclick: () => openTab("challenges") }, L("\u062A\u062D\u062F\u064E\u0651 \u0635\u062F\u064A\u0642\u0627\u064B", "Challenge a friend"))
      )
    );
  }
  function achievementsCard(d) {
    const b = d.badges || [];
    return section(
      L("\u0627\u0644\u0625\u0646\u062C\u0627\u0632\u0627\u062A", "Achievements"),
      b.length ? h("div", { class: "asx-badges" }, ...b.map((x) => h("span", { class: "asx-badge" }, badgeName(x.badge)))) : empty(L("\u0633\u062A\u0638\u0647\u0631 \u0625\u0646\u062C\u0627\u0632\u0627\u062A\u0643 \u0647\u0646\u0627 \u0628\u0639\u062F \u0623\u0648\u0644 \u062A\u062D\u062F\u064A", "Your achievements appear here after your first challenge"))
    );
  }
  function shortcuts(signed) {
    const items = [
      { ic: "user", label: L("\u0623\u0636\u0641 \u0635\u062F\u064A\u0642\u0627\u064B", "Add a friend"), go: () => go("friends", "discover") },
      { ic: "target", label: L("\u062A\u062D\u062F\u064E\u0651 \u0635\u062F\u064A\u0642\u0627\u064B", "Challenge a friend"), go: () => openTab("challenges") },
      { ic: "plus", label: L("\u0627\u0646\u0636\u0645 \u0625\u0644\u0649 \u0642\u0628\u064A\u0644\u0629", "Join a tribe"), go: () => openTab("tribe") },
      { ic: "plus", label: L("\u0623\u0646\u0634\u0626 \u0645\u062C\u0645\u0648\u0639\u0629", "Create a group"), soon: true },
      { ic: "edit", label: L("\u0623\u0631\u0633\u0644 \u0633\u0624\u0627\u0644\u0627\u064B", "Send a question"), go: () => ensureSocial().then(() => api().askFriend(null)) },
      { ic: "target", label: L("\u0634\u0627\u0647\u062F \u0627\u0644\u0645\u062A\u0635\u062F\u0631\u064A\u0646", "View leaders"), go: () => go("board") }
    ];
    return section(
      L("\u0627\u062E\u062A\u0635\u0627\u0631\u0627\u062A", "Shortcuts"),
      h("div", { class: "asx-shorts" }, ...items.map((it) => h(
        "button",
        {
          class: "asx-short",
          type: "button",
          disabled: !!it.soon,
          onclick: it.soon ? null : signed ? it.go : () => openTab("profile")
        },
        h("span", { html: icon(it.ic) }),
        h("span", { class: "small" }, it.label),
        it.soon ? h("small", null, L("\u0642\u0631\u064A\u0628\u0627\u064B", "Soon")) : null
      )))
    );
  }
  function drawHome(wrap, d) {
    wrap.append(pageHead("APEX SOCIAL", L("\u0645\u062C\u062A\u0645\u0639\u0643 \u0627\u0644\u062F\u0631\u0627\u0633\u064A: \u0623\u0635\u062F\u0642\u0627\u0621\u060C \u0642\u0628\u064A\u0644\u0629\u060C \u0648\u062A\u062D\u062F\u064A\u0627\u062A", "Your study community: friends, tribe and challenges")));
    const unread = d.stats && d.stats.unread || 0;
    wrap.append(h(
      "div",
      { class: "asx-home" },
      h(
        "div",
        { class: "asx-topbar" },
        h("button", { class: "btn small ghost", type: "button", onclick: () => go("profile") }, L("\u0645\u0644\u0641\u064A", "My profile")),
        h("button", { class: "btn small ghost", type: "button", onclick: () => go("board") }, L("\u0627\u0644\u0645\u062A\u0635\u062F\u0631\u064A\u0646", "Leaders")),
        h(
          "button",
          { class: "btn small ghost asx-bell", type: "button", onclick: () => go("notifs") },
          h("span", { html: icon("bell") }),
          h("span", null, L("\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A", "Notifications")),
          unread ? h("span", { class: "asx-count" }, String(unread)) : null
        )
      ),
      ...d.signedIn ? [hero(d)] : [guestCard()],
      shortcuts(!!d.signedIn),
      ...d.signedIn ? [
        tribeCard(d),
        challengesCard(d),
        friendsCard(d),
        achievementsCard(d),
        soonCard(L("\u0645\u0646\u0627\u0641\u0633\u0627\u062A \u0627\u0644\u0642\u0628\u0627\u0626\u0644", "Tribe wars"), L("\u0627\u0644\u0628\u0637\u0648\u0644\u0627\u062A \u0648\u0627\u0644\u0645\u0648\u0627\u062C\u0647\u0627\u062A \u0628\u064A\u0646 \u0627\u0644\u0642\u0628\u0627\u0626\u0644 \u0633\u062A\u0638\u0647\u0631 \u0647\u0646\u0627", "Tribe tournaments and matches will appear here")),
        soonCard(L("\u0646\u0634\u0627\u0637 \u0627\u0644\u0623\u0635\u062F\u0642\u0627\u0621", "Friends activity"), L("\u0622\u062E\u0631 \u0646\u0634\u0627\u0637 \u0623\u0635\u062F\u0642\u0627\u0626\u0643 \u0633\u064A\u0638\u0647\u0631 \u0647\u0646\u0627", "Your friends latest activity will appear here")),
        soonCard(L("\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0627\u0644\u0646\u0634\u0637\u0629", "Active groups"), L("\u0645\u062C\u0645\u0648\u0639\u0627\u062A\u0643 \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629 \u0633\u062A\u0638\u0647\u0631 \u0647\u0646\u0627", "Your study groups will appear here"))
      ] : []
    ));
  }
  function backBtn() {
    return h("button", { class: "btn small ghost", type: "button", onclick: () => go("home") }, L("\u0631\u062C\u0648\u0639", "Back"));
  }
  function drawFriends(wrap) {
    wrap.append(pageHead(L("\u0627\u0644\u0623\u0635\u062F\u0642\u0627\u0621", "Friends"), L("\u0627\u0628\u0646\u0650 \u0634\u0628\u0643\u062A\u0643 \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629", "Build your study network")));
    wrap.append(h("div", { class: "asx-home" }, backBtn()));
    const tabs = [
      ["friends", L("\u0623\u0635\u062F\u0642\u0627\u0626\u064A", "My friends")],
      ["requests", L("\u0627\u0644\u0637\u0644\u0628\u0627\u062A", "Requests")],
      ["discover", L("\u0627\u0643\u062A\u0634\u0641", "Discover")],
      ["invites", L("\u0627\u0644\u062F\u0639\u0648\u0627\u062A", "Invites")]
    ];
    const seg = h("div", { class: "asx-seg" }, ...tabs.map(([k, label]) => h("button", {
      class: "asx-segbtn" + (fTab === k ? " on" : ""),
      type: "button",
      onclick: () => go("friends", k)
    }, label)));
    const content = h("div", { class: "asx-home" }, h("div", { class: "card small muted" }, L("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026", "Loading\u2026")));
    wrap.append(h("div", { class: "asx-home" }, seg), content);
    if (fTab === "discover") return drawDiscover(content);
    ensureSocial().then(() => {
      if (fTab === "friends") return api().friends().then((rows) => fillFriends(content, rows || []));
      if (fTab === "requests") return api().requests().then((rows) => fillRequests(content, rows || []));
      return api().invites().then((x) => fillInvites(content, x));
    }).catch((e) => {
      content.textContent = "";
      content.append(section(errMsg(e)));
    });
  }
  function fillFriends(content, rows) {
    content.textContent = "";
    if (!rows.length) return content.append(empty(L("\u0644\u0627 \u064A\u0648\u062C\u062F \u0623\u0635\u062F\u0642\u0627\u0621 \u0628\u0639\u062F. \u0627\u0628\u062D\u062B \u0639\u0646\u0647\u0645 \u0645\u0646 \u062A\u0628\u0648\u064A\u0628 \u0627\u0643\u062A\u0634\u0641.", "No friends yet. Find them in Discover.")));
    rows.forEach((p) => content.append(person(p, presenceText(p), [
      act(L("\u0645\u062D\u0627\u062F\u062B\u0629", "Message"), () => {
        ensureSocial().then(() => api().openChat({ id: p.user_id, name: p.display_name }));
      }, "gold"),
      act(L("\u062A\u062D\u062F\u064D\u0651", "Challenge"), () => ensureSocial().then(() => api().askFriend(p.user_id)), "gold"),
      act(L("\u0633\u0624\u0627\u0644", "Question"), () => ensureSocial().then(() => api().askFriend(p.user_id))),
      act(L("\u0625\u0632\u0627\u0644\u0629", "Remove"), () => {
        if (confirm(L("\u0625\u0632\u0627\u0644\u0629 \u0647\u0630\u0627 \u0627\u0644\u0635\u062F\u064A\u0642\u061F", "Remove this friend?"))) api().remove(p.user_id).then(redraw).catch((e) => {
          content.append(section(errMsg(e)));
        });
      }, "ghost"),
      act(L("\u0625\u0628\u0644\u0627\u063A", "Report"), () => {
        const r = prompt(L("\u0633\u0628\u0628 \u0627\u0644\u0628\u0644\u0627\u063A (5 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644)", "Reason (at least 5 characters)"));
        if (r && r.trim().length >= 5) api().reportUser(p.user_id, r.trim()).then(() => {
          content.append(section(L("\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0628\u0644\u0627\u063A", "Report sent")));
        }).catch((e) => {
          content.append(section(errMsg(e)));
        });
      }, "ghost")
    ])));
  }
  function fillRequests(content, rows) {
    content.textContent = "";
    const inc = rows.filter((r) => r.direction === "incoming");
    const out = rows.filter((r) => r.direction === "outgoing");
    content.append(h("b", null, L("\u0648\u0627\u0631\u062F\u0629", "Incoming")));
    if (!inc.length) content.append(empty(L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0637\u0644\u0628\u0627\u062A \u0648\u0627\u0631\u062F\u0629", "No incoming requests")));
    inc.forEach((r) => content.append(person(r, null, [
      act(L("\u0642\u0628\u0648\u0644", "Accept"), () => api().respond(r.friendship_id, true).then(redraw), "gold"),
      act(L("\u0631\u0641\u0636", "Decline"), () => api().respond(r.friendship_id, false).then(redraw), "ghost")
    ])));
    content.append(h("b", null, L("\u0645\u0631\u0633\u0644\u0629", "Sent")));
    if (!out.length) content.append(empty(L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0637\u0644\u0628\u0627\u062A \u0645\u0631\u0633\u0644\u0629", "No sent requests")));
    out.forEach((r) => content.append(person(r, L("\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0631\u062F", "Waiting for reply"), [
      act(L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), () => api().cancel(r.friendship_id).then(redraw), "ghost")
    ])));
  }
  function fillInvites(content, x) {
    content.textContent = "";
    const total = x.challenges.length + x.tribes.length;
    if (!total) return content.append(empty(L("\u0644\u0627 \u062A\u0648\u062C\u062F \u062F\u0639\u0648\u0627\u062A \u0627\u0644\u0622\u0646", "No invites right now")));
    x.challenges.forEach((c) => content.append(section(
      L("\u062A\u062D\u062F\u064D\u0651 \u0645\u0628\u0627\u0634\u0631", "Head-to-head"),
      h("div", { class: "small" }, c.title),
      h(
        "div",
        { class: "asx-actions" },
        act(L("\u0642\u0628\u0648\u0644", "Accept"), () => api().acceptChallenge(c.challenge_id).then(redraw), "gold"),
        act(L("\u0631\u0641\u0636", "Decline"), () => api().declineChallenge(c.challenge_id).then(redraw), "ghost")
      )
    )));
    x.tribes.forEach((t) => content.append(section(
      L("\u062F\u0639\u0648\u0629 \u0642\u0628\u064A\u0644\u0629", "Tribe invite"),
      h("div", { class: "small" }, `${t.logo || "\u{1F981}"} ${t.name} \xB7 ${t.inviter_name || ""}`),
      h(
        "div",
        { class: "asx-actions" },
        act(L("\u0642\u0628\u0648\u0644", "Accept"), () => api().acceptTribe(t.tribe_id).then(redraw), "gold"),
        act(L("\u0631\u0641\u0636", "Decline"), () => api().declineTribe(t.tribe_id).then(redraw), "ghost")
      )
    )));
  }
  function drawDiscover(content) {
    content.textContent = "";
    const input = h("input", { class: "asx-search", maxlength: 40, placeholder: L("\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 APEX ID", "Name, username or APEX ID"), value: searchText });
    const results = h("div", { class: "asx-home" });
    const note = h("div", { class: "small muted" }, searchNote);
    const run = () => {
      searchText = input.value.trim();
      searchNote = "";
      if (searchText.length < 3) {
        searchNote = L("\u0627\u0643\u062A\u0628 3 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644", "Type at least 3 characters");
        note.textContent = searchNote;
        return;
      }
      ensureSocial().then(() => api().search(searchText)).then((rows) => {
        results.textContent = "";
        if (!rows.length) results.append(empty(L("\u0644\u0627 \u0646\u062A\u0627\u0626\u062C", "No results")));
        rows.forEach((p) => results.append(person(p, null, [
          act(L("\u0625\u0636\u0627\u0641\u0629", "Add"), () => api().addFriend(p.user_id).then(() => {
            searchNote = L("\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628", "Request sent");
            redraw();
          }), "gold")
        ])));
      }).catch((e) => {
        note.textContent = errMsg(e);
      });
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") run();
    });
    content.append(h("div", { class: "row", style: { gap: "8px" } }, input, act(L("\u0628\u062D\u062B", "Search"), run, "gold")), note, results);
  }
  function notifText(n) {
    const who = n.actor_name || "";
    const map = {
      friend_request: L("\u0623\u0631\u0633\u0644 \u0644\u0643 \u0637\u0644\u0628 \u0635\u062F\u0627\u0642\u0629", "sent you a friend request"),
      friend_accepted: L("\u0642\u0628\u0644 \u0637\u0644\u0628 \u0635\u062F\u0627\u0642\u062A\u0643", "accepted your friend request"),
      challenge_invite: L("\u062F\u0639\u0627\u0643 \u0644\u062A\u062D\u062F\u064D\u0651", "challenged you"),
      tribe_invite: L("\u062F\u0639\u0627\u0643 \u0644\u0644\u0627\u0646\u0636\u0645\u0627\u0645 \u0644\u0642\u0628\u064A\u0644\u0629", "invited you to a tribe"),
      tribe_request: L("\u0637\u0644\u0628 \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645 \u0644\u0642\u0628\u064A\u0644\u062A\u0643", "asked to join your tribe"),
      tribe_accepted: L("\u062A\u0645 \u0642\u0628\u0648\u0644\u0643 \u0641\u064A \u0627\u0644\u0642\u0628\u064A\u0644\u0629", "You were accepted to the tribe")
    };
    return `${who} ${map[n.kind] || ""}`.trim();
  }
  function notifTarget(n) {
    if (n.kind === "friend_request") return () => go("friends", "requests");
    if (n.kind === "friend_accepted") return () => go("friends", "friends");
    if (n.kind === "challenge_invite") return () => openTab("challenges");
    return () => openTab("tribe");
  }
  function drawNotifs(wrap) {
    wrap.append(pageHead(L("\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A", "Notifications"), L("\u0643\u0644 \u0645\u0627 \u064A\u062E\u0635 \u0645\u062C\u062A\u0645\u0639\u0643 \u0641\u064A \u0645\u0643\u0627\u0646 \u0648\u0627\u062D\u062F", "Everything about your community in one place")));
    wrap.append(h("div", { class: "asx-home" }, backBtn()));
    const box = h("div", { class: "asx-home" }, h("div", { class: "card small muted" }, L("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026", "Loading\u2026")));
    wrap.append(box);
    ensureSocial().then(() => api().notifications()).then((rows) => {
      box.textContent = "";
      const anyUnread = (rows || []).some((n) => !n.read_at);
      box.append(h(
        "div",
        { class: "row", style: { justifyContent: "space-between", alignItems: "center" } },
        h("b", null, L("\u0622\u062E\u0631 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A", "Latest")),
        anyUnread ? act(L("\u062A\u0639\u0644\u064A\u0645 \u0627\u0644\u0643\u0644 \u0643\u0645\u0642\u0631\u0648\u0621", "Mark all read"), () => api().readAll().then(redraw), "ghost") : null
      ));
      if (!rows || !rows.length) return box.append(empty(L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0628\u0639\u062F", "No notifications yet")));
      rows.forEach((n) => box.append(h(
        "button",
        {
          class: "asx-notif" + (n.read_at ? "" : " unread"),
          type: "button",
          onclick: notifTarget(n)
        },
        n.read_at ? null : h("span", { class: "asx-dot" }),
        h(
          "div",
          { class: "grow" },
          h("div", null, notifText(n)),
          h("div", { class: "small muted" }, new Date(n.created_at).toLocaleString(getLang() === "ar" ? "ar" : "en-GB"))
        )
      )));
    }).catch((e) => {
      box.textContent = "";
      box.append(section(errMsg(e)));
    });
  }
  function drawProfile(wrap) {
    wrap.append(pageHead(L("\u0645\u0644\u0641\u064A", "My profile"), L("\u0645\u0633\u062A\u0648\u0627\u0643 \u0648\u0625\u0646\u062C\u0627\u0632\u0627\u062A\u0643 \u0648\u062A\u062D\u062F\u064A\u0627\u062A\u0643", "Your level, achievements and challenges")));
    wrap.append(h("div", { class: "asx-home" }, backBtn()));
    const box = h("div", { class: "asx-home" }, h("div", { class: "card small muted" }, L("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026", "Loading\u2026")));
    wrap.append(box);
    ensureSocial().then(() => window.ApexSocial.home()).then((d) => {
      box.textContent = "";
      if (!d.signedIn) return box.append(guestCard());
      const list = d.chList || [];
      const finished = list.filter((c) => c.finished);
      const duelWins = (d.badges || []).filter((b) => b.badge === "duel_win").length;
      box.append(hero(d));
      box.append(section(
        L("\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u0627\u0644\u062A\u062D\u062F\u064A\u0627\u062A", "Challenge stats"),
        h(
          "div",
          { class: "asx-kpis" },
          kpi(L("\u0645\u0643\u062A\u0645\u0644\u0629", "Done"), finished.length),
          kpi(L("\u0641\u0648\u0632 \u0645\u0648\u0627\u062C\u0647\u0627\u062A", "Duel wins"), duelWins),
          kpi(L("\u0627\u0644\u0634\u0627\u0631\u0627\u062A", "Badges"), (d.badges || []).length)
        )
      ));
      box.append(tribeCard(d));
      box.append(section(
        L("\u0622\u062E\u0631 \u062A\u062D\u062F\u064A\u0627\u062A\u064A", "Recent challenges"),
        ...finished.length ? finished.slice(0, 5).map((c) => h(
          "div",
          { class: "small", style: { padding: "6px 0", borderBottom: "1px solid var(--asx-line)" } },
          h("b", null, c.title),
          ` \xB7 ${L("\u0627\u0644\u062F\u0631\u062C\u0629", "Score")}: ${c.my_score}`
        )) : [empty(L("\u0644\u0645 \u062A\u0643\u0645\u0644 \u0623\u064A \u062A\u062D\u062F\u064D\u0651 \u0628\u0639\u062F", "No completed challenges yet"))]
      ));
      box.append(achievementsCard(d));
      box.append(section(
        L("\u062A\u0639\u062F\u064A\u0644 \u0648\u062E\u0635\u0648\u0635\u064A\u0629", "Edit & privacy"),
        h(
          "div",
          { class: "asx-actions" },
          act(L("\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0644\u0641", "Edit profile"), () => openTab("profile"), "gold"),
          act(L("\u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629", "Privacy"), () => openTab("settings"))
        )
      ));
      box.append(soonCard(L("\u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u0645\u062A\u0645\u064A\u0632\u0629", "Top subjects"), L("\u062A\u0638\u0647\u0631 \u0628\u0639\u062F \u062A\u062D\u062F\u064A\u0627\u062A \u0641\u064A \u0645\u0648\u0627\u062F \u0645\u062E\u062A\u0644\u0641\u0629", "Shown after challenges in different subjects")));
    }).catch((e) => {
      box.textContent = "";
      box.append(section(errMsg(e)));
    });
  }
  function rankRow(rank, name, sub, value, isMe) {
    return h(
      "div",
      { class: "card asx-person" + (isMe ? " me" : "") },
      h(
        "div",
        { class: "row", style: { gap: "10px", alignItems: "center" } },
        h("b", { style: { width: "34px" } }, `#${rank}`),
        h(
          "div",
          { class: "grow" },
          h("b", null, name || "\u2014"),
          ...sub ? [h("div", { class: "small muted", dir: "ltr" }, sub)] : []
        ),
        h("b", { class: "asx-val" }, String(value))
      )
    );
  }
  function podium(items, unit) {
    return h("div", { class: "asx-podium" }, ...items.slice(0, 3).map((r, i) => h(
      "div",
      { class: "asx-pod" + (i === 0 ? " first" : "") },
      h("div", { class: "asx-pod-rank" }, `#${i + 1}`),
      h("b", { class: "small" }, r.name || "\u2014"),
      h("div", { class: "small muted" }, `${r.value} ${unit}`)
    )));
  }
  function periodBtns() {
    return h(
      "div",
      { class: "asx-seg", style: { gridTemplateColumns: "1fr 1fr" } },
      h("button", { class: "asx-segbtn" + (bDays === 7 ? " on" : ""), type: "button", onclick: () => {
        bDays = 7;
        redraw();
      } }, L("\u0623\u0633\u0628\u0648\u0639\u064A", "Weekly")),
      h("button", { class: "asx-segbtn" + (bDays === 30 ? " on" : ""), type: "button", onclick: () => {
        bDays = 30;
        redraw();
      } }, L("\u0634\u0647\u0631\u064A", "Monthly"))
    );
  }
  function drawBoard(wrap) {
    wrap.append(pageHead(L("\u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u0631\u062A\u064A\u0628", "Leaderboard"), L("\u062A\u0646\u0627\u0641\u0633 \u0645\u0639 \u0623\u0635\u062F\u0642\u0627\u0626\u0643 \u0648\u0642\u0628\u064A\u0644\u062A\u0643", "Compete with friends and your tribe")));
    wrap.append(h("div", { class: "asx-home" }, backBtn()));
    const tabs = [
      ["friends", L("\u0627\u0644\u0623\u0635\u062F\u0642\u0627\u0621", "Friends")],
      ["tribes", L("\u0627\u0644\u0642\u0628\u0627\u0626\u0644", "Tribes")],
      ["improve", L("\u0627\u0644\u062A\u062D\u0633\u0651\u0646", "Improvement")],
      ["soon", L("\u0627\u0644\u0645\u0632\u064A\u062F", "More")]
    ];
    const seg = h("div", { class: "asx-seg" }, ...tabs.map(([k, label]) => h("button", {
      class: "asx-segbtn" + (bTab === k ? " on" : ""),
      type: "button",
      onclick: () => {
        bTab = k;
        redraw();
      }
    }, label)));
    const content = h("div", { class: "asx-home" }, h("div", { class: "card small muted" }, L("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026", "Loading\u2026")));
    wrap.append(h("div", { class: "asx-home" }, seg), content);
    ensureSocial().then(() => fillBoard(content)).catch((e) => {
      content.textContent = "";
      content.append(section(errMsg(e)));
    });
  }
  function fillBoard(content) {
    const A = window.ApexSocial.api;
    content.textContent = "";
    if (bTab === "soon") {
      return content.append(
        soonCard(L("\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0637\u0644\u0627\u0628", "All students"), L("\u0627\u0644\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0639\u0627\u0645 \u0628\u064A\u0646 \u0643\u0644 \u0627\u0644\u0637\u0644\u0627\u0628 \u0633\u064A\u0638\u0647\u0631 \u0647\u0646\u0627", "The global ranking of all students will appear here")),
        soonCard(L("\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A", "Groups ranking"), L("\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629 \u0633\u064A\u0638\u0647\u0631 \u0647\u0646\u0627", "Study groups ranking will appear here")),
        soonCard(L("\u0627\u0644\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0645\u0648\u0633\u0645\u064A \u0648\u0627\u0644\u0643\u0624\u0648\u0633", "Seasons & trophies"), L("\u0627\u0644\u0645\u0648\u0627\u0633\u0645 \u0648\u0627\u0644\u0643\u0624\u0648\u0633 \u0633\u062A\u0638\u0647\u0631 \u0647\u0646\u0627", "Seasons and trophies will appear here"))
      );
    }
    if (bTab === "friends") {
      return Promise.all([A.league(bDays), window.ApexSocial.home()]).then(([rows, d]) => {
        const meId = d && d.me && d.me.id;
        content.textContent = "";
        content.append(periodBtns());
        if (!rows || !rows.length) return content.append(empty(L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0646\u0642\u0627\u0637 \u0628\u0639\u062F", "No points yet")));
        content.append(podium(rows.map((r) => ({ name: r.display_name, value: r.points })), L("\u0646\u0642\u0637\u0629", "pts")));
        rows.forEach((r, i) => content.append(rankRow(i + 1, r.display_name, r.username ? "@" + r.username : "", r.points, r.user_id === meId)));
      });
    }
    if (bTab === "tribes") {
      return A.tribeRanking(bDays).then((rows) => {
        content.textContent = "";
        content.append(periodBtns());
        if (!rows || !rows.length) return content.append(empty(L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0642\u0628\u0627\u0626\u0644 \u0628\u0639\u062F", "No tribes yet")));
        content.append(podium(rows.map((r) => ({ name: `${r.logo || "\u{1F981}"} ${r.name}`, value: r.points })), L("\u0646\u0642\u0637\u0629", "pts")));
        rows.forEach((r, i) => content.append(rankRow(i + 1, `${r.logo || "\u{1F981}"} ${r.name}`, `${r.member_count} ${L("\u0639\u0636\u0648", "members")}`, r.points, false)));
      });
    }
    const subj = h("input", { class: "asx-search", maxlength: 60, placeholder: L("\u0627\u0644\u0645\u0627\u062F\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)", "Subject (optional)"), value: bSubj });
    const out = h("div", { class: "asx-home" });
    const run = () => {
      bSubj = subj.value.trim();
      out.textContent = "";
      A.improvement(bSubj).then((rows) => {
        if (!rows || !rows.length) return out.append(empty(L("\u064A\u0638\u0647\u0631 \u0627\u0644\u062A\u062D\u0633\u0651\u0646 \u0628\u0639\u062F \u0623\u0646 \u062A\u0643\u0645\u0644 \u062A\u062D\u062F\u064A\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644", "Improvement shows after two completed challenges")));
        rows.forEach((r, i) => {
          const dlt = r.delta || 0;
          out.append(rankRow(i + 1, r.display_name, `${r.first_pct}% \u2192 ${r.last_pct}%`, `${dlt >= 0 ? "+" : ""}${dlt}`, false));
        });
      }).catch((e) => {
        out.append(section(errMsg(e)));
      });
    };
    subj.addEventListener("keydown", (e) => {
      if (e.key === "Enter") run();
    });
    content.append(h("div", { class: "row", style: { gap: "8px" } }, subj, act(L("\u0639\u0631\u0636", "Show"), run, "gold")), out);
    run();
    return Promise.resolve();
  }
  function draw(wrap) {
    if (view === "friends") return drawFriends(wrap);
    if (view === "notifs") return drawNotifs(wrap);
    if (view === "profile") return drawProfile(wrap);
    if (view === "board") return drawBoard(wrap);
    wrap.append(h("div", { class: "asx-home" }, h("div", { class: "card small muted" }, L("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026", "Loading\u2026"))));
    ensureSocial().then(() => window.ApexSocial.home()).then((d) => {
      wrap.textContent = "";
      if (view !== "home") return redraw();
      drawHome(wrap, d);
    }).catch(() => {
      wrap.textContent = "";
      wrap.append(errBox());
    });
  }
  function render(root) {
    injectCss();
    mount = h("div");
    root.append(mount);
    draw(mount);
  }
};
__d["js/features/profile/profile.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, esc, download } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { pageHead, toast, emptyState, progressBar, tabs, modal } = __r("js/components/ui.js");
  const { getPrefs, setPref } = __r("js/services/prefs.js");
  const { barChart, lineChart } = __r("js/components/charts.js");
  const { go } = __r("js/router.js");
  const { retention } = __r("js/services/srs.js");
  const S = __r("js/services/stats-calc.js");
  const ai = __r("js/services/ai-generate.js");
  const L = (a, e) => getLang() === "ar" ? a : e;
  const DAY = 864e5;
  const INDEXABLE = ["pdf", "pptx"];
  const sigOf = (d) => `v1|${d.blobId}|${d.size || 0}|${d.kind}`;
  const normT = (s) => String(s != null ? s : "").normalize("NFKC").toLowerCase().replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647");
  const STOP = new Set("\u0647\u0630\u0627 \u0647\u0630\u0647 \u0630\u0644\u0643 \u062A\u0644\u0643 \u0627\u0644\u062A\u064A \u0627\u0644\u0630\u064A \u0627\u0644\u0630\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u0649 \u0625\u0644\u0649 \u0645\u0646 \u0641\u064A \u0639\u0646 \u0645\u0639 \u0623\u0646 \u0625\u0646 \u0627\u0646 \u0643\u0627\u0646 \u0643\u0627\u0646\u062A \u064A\u0643\u0648\u0646 \u062A\u0643\u0648\u0646 \u0645\u0627 \u0647\u0648 \u0647\u064A \u0647\u0645 \u0642\u062F \u0644\u0627 \u0644\u0645 \u0644\u0646 \u0643\u0644 \u0628\u0639\u062F \u0642\u0628\u0644 \u0628\u064A\u0646 \u062D\u062A\u0649 \u0627\u0648 \u0623\u0648 \u062B\u0645 \u0639\u0646\u062F \u0639\u0646\u062F\u0645\u0627 \u0647\u0646\u0627\u0643 \u0627\u064A\u0636\u0627 \u0623\u064A\u0636\u0627 the and for that with from this are was were has have not but can which what when into than then they them their its you your".split(" ").map(normT));
  const clip = (s, n = 140) => {
    s = String(s || "").replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, n - 1) + "\u2026" : s;
  };
  const fmtMin = (ms) => {
    const m = Math.round((ms || 0) / 6e4);
    return m >= 60 ? `${Math.floor(m / 60)}${L("\u0633", "h")} ${m % 60}${L("\u062F", "m")}` : `${m}${L("\u062F", "m")}`;
  };
  const pctOf = (a, b) => b ? Math.round(100 * a / b) : 0;
  const plain = (html) => {
    try {
      return (new DOMParser().parseFromString(String(html || ""), "text/html").body.textContent || "").replace(/\s+/g, " ").trim();
    } catch (e) {
      return String(html || "").replace(/<[^>]*>/g, " ");
    }
  };
  const clozeText = (s) => String(s || "").replace(/\{\{c\d+::([\s\S]*?)(?:::[\s\S]*?)?\}\}/g, "$1");
  const cardText = (c) => Object.entries(c.fields || {}).filter(([k]) => k !== "extra").map(([, v]) => clozeText(plain(v))).join(" \u2014 ");
  const questionText = (q) => {
    const stem = q.type === "blank" ? String(q.text || "").replace(/\[\[([^\]|]*)[^\]]*\]\]/g, "$1") : String(q.text || "");
    const ans = q.type === "mcq" ? (q.options || [])[q.correct] : q.type === "short" ? (q.answers || []).join(" ") : "";
    return `${stem} ${ans || ""}`.trim();
  };
  const kvGet = (k, fb) => db.kvGet("stats", k, fb).catch(() => fb);
  function srcFromText(txt, docs) {
    const s = plain(txt);
    const m = s.match(/^(?:[^:：\n]{1,20}[:：]\s*)?(.+?)\s*[—–]\s*\D{0,12}(\d{1,4})\s*$/);
    if (!m) return null;
    const name = m[1].trim();
    const d = docs.find((x) => x.name === name);
    return d ? { docId: d.id, page: Number(m[2]) } : null;
  }
  function makePool(rows, docs) {
    const byId = new Map(docs.map((d) => [d.id, d]));
    const out = [];
    for (const r of rows) {
      const d = byId.get(r.id);
      if (!d || !INDEXABLE.includes(d.kind) || !Array.isArray(r.pages)) continue;
      r.pages.forEach((txt, i) => {
        if (txt && String(txt).length > 20) out.push({ docId: d.id, docName: d.name, subjectId: d.subjectId || null, page: i + 1, n: normT(txt), raw: String(txt) });
      });
    }
    return out;
  }
  const toks = (s) => [...new Set(normT(s).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3 && !STOP.has(w)))].slice(0, 26);
  function locate(text, pool) {
    const tk = toks(text);
    if (tk.length < 2 || !pool.length) return [];
    const idf = tk.map((w) => {
      let df = 0;
      for (const p of pool) if (p.n.includes(w)) df++;
      return Math.log(1 + pool.length / (1 + df));
    });
    const total = idf.reduce((a, b) => a + b, 0) || 1;
    const scored = [];
    for (const p of pool) {
      let s = 0, hits = 0, first = -1;
      tk.forEach((w, i) => {
        const k = p.n.indexOf(w);
        if (k >= 0) {
          s += idf[i];
          hits++;
          if (first < 0 || k < first) first = k;
        }
      });
      if (hits >= 2) scored.push({ p, s, first });
    }
    scored.sort((a, b) => b.s - a.s);
    return scored.slice(0, 3).map((x) => ({ docId: x.p.docId, docName: x.p.docName, subjectId: x.p.subjectId, page: x.p.page, conf: Math.round(100 * x.s / total), snippet: clip(x.p.raw.slice(Math.max(0, x.first - 30), x.first + 150), 130) })).filter((x) => x.conf >= 30);
  }
  async function indexMissing(docs, rows, onProg, cancelled) {
    const { indexDocument } = __r("js/features/search/search.js");
    const have = new Map(rows.map((r) => [r.id, r]));
    const todo = docs.filter((d) => INDEXABLE.includes(d.kind) && d.blobId && (!have.has(d.id) || have.get(d.id).sig !== sigOf(d)));
    let i = 0;
    for (const d of todo) {
      if (cancelled()) break;
      onProg(i, todo.length, d);
      let pages = [];
      let err = false;
      try {
        pages = await indexDocument(d, cancelled);
        if (pages === null) {
          if (cancelled()) break;
          pages = [];
          err = true;
        }
      } catch (e) {
        pages = [];
        err = true;
      }
      const row = { id: d.id, sig: sigOf(d), name: d.name, kind: d.kind, pages, err, at: Date.now() };
      try {
        await db.put("search_index", row);
      } catch (e) {
      }
      have.set(d.id, row);
      i++;
    }
    return [...have.values()];
  }
  const missingDocs = (docs, rows) => {
    const have = new Map(rows.map((r) => [r.id, r]));
    return docs.filter((d) => INDEXABLE.includes(d.kind) && d.blobId && (!have.has(d.id) || have.get(d.id).sig !== sigOf(d)));
  };
  async function analyze() {
    const g = (s) => db.getAll(s).catch(() => []);
    const [subjects, docs, cards, reviews, exams, questions, attempts, sessions, tasks, pomos, rows] = await Promise.all(["subjects", "documents", "cards", "reviews", "exams", "questions", "attempts", "sessions", "tasks", "pomodoros", "search_index"].map(g));
    const now = Date.now();
    const ymd = S.ymdOf(now);
    const t7 = now - 7 * DAY;
    const pool = makePool(rows, docs);
    const docById = new Map(docs.map((d) => [d.id, d]));
    const resolve = (text, hint) => {
      if (hint && hint.docId && hint.page && docById.has(hint.docId)) {
        const d = docById.get(hint.docId);
        return { docId: d.id, docName: d.name, subjectId: d.subjectId || null, page: Number(hint.page), method: "source", conf: 100, cands: [] };
      }
      const c = locate(text, pool);
      return c.length ? { ...c[0], method: "estimate", cands: c } : null;
    };
    const rvBy = /* @__PURE__ */ new Map();
    for (const r of reviews) {
      if (!rvBy.has(r.cardId)) rvBy.set(r.cardId, []);
      rvBy.get(r.cardId).push(r);
    }
    const byNote = /* @__PURE__ */ new Map();
    for (const c of cards) {
      const again = (rvBy.get(c.id) || []).filter((r) => r.rating === 1);
      if (!again.length && !(c.lapses > 0)) continue;
      const again7 = again.filter((r) => r.ts >= t7).length;
      const againToday = again.filter((r) => S.ymdOf(r.ts) === ymd).length;
      const score = (c.lapses || 0) * 3 + again7 * 2 + againToday * 2 + (c.ease && c.ease < 2e3 ? 1 : 0) + Math.min(again.length, 5) * 0.5;
      const it = { kind: "card", id: c.id, text: cardText(c), lapses: c.lapses || 0, again: again.length, again7, againToday, score, hint: c.docId ? { docId: c.docId, page: c.page } : srcFromText((c.fields || {}).extra, docs) };
      const k = c.noteId || c.id;
      if (!byNote.has(k) || byNote.get(k).score < score) byNote.set(k, it);
    }
    const weakCards = [...byNote.values()].sort((a, b) => b.score - a.score).slice(0, 12);
    weakCards.forEach((x) => {
      x.res = resolve(x.text, x.hint);
    });
    const qb = new Map(questions.map((q) => [q.id, q]));
    const qm = /* @__PURE__ */ new Map();
    for (const a of attempts) {
      const snap = new Map((a.snapshot || []).map((q) => [q.id, q]));
      const wToday = S.ymdOf(a.ts) === ymd;
      for (const d of a.detail || []) {
        const q = qb.get(d.qid) || snap.get(d.qid);
        if (!q) continue;
        const e = qm.get(d.qid) || { kind: "question", id: d.qid, q, seen: 0, wrong: 0, wrong7: 0, wrongToday: 0, last: 0, examTitle: "" };
        e.seen++;
        if (d.correct !== true) {
          e.wrong++;
          if (a.ts >= t7) e.wrong7++;
          if (wToday) e.wrongToday++;
          if (a.ts >= e.last) {
            e.last = a.ts;
            e.examTitle = a.title || "";
            e.attemptId = a.id;
          }
        }
        qm.set(d.qid, e);
      }
    }
    const weakQs = [...qm.values()].filter((e) => e.wrong > 0).map((e) => ({ ...e, text: questionText(e.q), score: e.wrong * 2 + e.wrong7 + e.wrongToday * 2 + e.wrong / e.seen })).sort((a, b) => b.score - a.score).slice(0, 12);
    weakQs.forEach((x) => {
      const q = x.q;
      x.res = resolve(`${x.text} ${q.explanation && !srcFromText(q.explanation, docs) ? q.explanation : ""}`, q.docId && q.page ? { docId: q.docId, page: q.page } : srcFromText(q.explanation, docs));
    });
    const pm = /* @__PURE__ */ new Map();
    for (const x of [...weakCards, ...weakQs]) {
      if (!x.res) continue;
      const k = `${x.res.docId}|${x.res.page}`;
      const e = pm.get(k) || { docId: x.res.docId, docName: x.res.docName, page: x.res.page, cards: 0, questions: 0, score: 0 };
      if (x.kind === "card") e.cards++;
      else e.questions++;
      e.score += x.score;
      pm.set(k, e);
    }
    const pageMap = [...pm.values()].sort((a, b) => b.score - a.score).slice(0, 8);
    const subjStats = subjects.map((s) => {
      const at = attempts.filter((a) => a.subjectId === s.id);
      let seen = 0, wrong = 0;
      for (const e of qm.values()) if (e.q.subjectId === s.id) {
        seen += e.seen;
        wrong += e.wrong;
      }
      const ss = sessions.filter((x) => x.subjectId === s.id);
      return {
        id: s.id,
        name: s.name,
        attempts: at.length,
        examAvg: at.length ? Math.round(S.avg(at.map((a) => a.total ? 100 * a.score / a.total : 0))) : null,
        seen,
        wrongRate: seen ? pctOf(wrong, seen) : null,
        studyMs: S.totalStudyMs(ss),
        study7Ms: S.totalStudyMs(ss.filter((x) => x.start >= t7)),
        progress: S.subjectProgress(s.id, docs, tasks),
        docs: docs.filter((d) => d.subjectId === s.id && d.kind !== "cover").length,
        weakCards: weakCards.filter((c) => c.res && c.res.subjectId === s.id).length
      };
    });
    const dayMap = S.msByDate(sessions);
    const days14 = S.dailySeries(sessions, 14, ymd);
    const study7 = days14.slice(-7).reduce((a, x) => a + x.ms, 0);
    const rToday = reviews.filter((r) => S.ymdOf(r.ts) === ymd);
    const aToday = attempts.filter((a) => S.ymdOf(a.ts) === ymd);
    const series = S.examSeries(attempts);
    const st = S.streaks(S.activeDates(sessions, reviews, attempts), ymd);
    const kinds = {};
    docs.forEach((d) => {
      if (d.kind !== "cover") kinds[d.kind] = (kinds[d.kind] || 0) + 1;
    });
    const ret = retention(reviews);
    return {
      ymd,
      now,
      subjects: subjStats,
      weakCards,
      weakQs,
      pageMap,
      docs,
      rows,
      missing: missingDocs(docs, rows),
      series,
      days14,
      today: { studyMs: dayMap[ymd] || 0, reviews: rToday.length, again: rToday.filter((r) => r.rating === 1).length, exams: aToday.length, wrongQs: weakQs.reduce((a, x) => a + x.wrongToday, 0) },
      last7: { studyMs: study7, activeDays: days14.slice(-7).filter((x) => x.ms > 0).length, examAvg: (() => {
        const x = series.filter((s) => s.ts >= t7).map((s) => s.pct);
        return x.length ? Math.round(S.avg(x)) : null;
      })() },
      history: { sessions, reviews, attempts, tasks, pomos, cards, questions, exams, subjects, docs },
      totals: {
        studyMs: S.totalStudyMs(sessions),
        streak: st,
        cards: cards.length,
        due: cards.filter((c) => c.state !== "new" && c.due <= now).length,
        mature: cards.filter((c) => (c.interval || 0) >= 21).length,
        reviews: reviews.length,
        retention: ret == null ? null : Math.round(ret * 100),
        attempts: attempts.length,
        examAvg: series.length ? Math.round(S.avg(series.map((s) => s.pct))) : null,
        bestExam: series.length ? Math.max(...series.map((s) => s.pct)) : null,
        docs: docs.filter((d) => d.kind !== "cover").length,
        kinds,
        questions: questions.length,
        exams: exams.length,
        tasksDone: tasks.filter((x) => x.done).length,
        tasks: tasks.length,
        pomos: pomos.length
      }
    };
  }
  const PROFILE_KEY = "profile";
  async function loadProfile() {
    const p = await kvGet(PROFILE_KEY, null);
    return { name: getPrefs().userName || "", college: "", level: "", goal: "", ...p || {} };
  }
  const REPORT_PREFIX = "apexReport:";
  const REPORT_INDEX = "apexReports";
  const REPORT_SYSTEM = "You are a kind, precise study coach for a university medical student. You analyse ONLY the JSON data you are given. Never invent numbers, pages, subjects or facts. Reply with ONE valid JSON object and nothing else.";
  const creds = () => ai.featureCreds ? ai.featureCreds("study-report") : { provider: ai.getProvider(), apiKey: ai.getKey(ai.getProvider()), model: ai.getModel(ai.getProvider()) };
  const errMsg = (e) => e && /[\u0600-\u06FF]/.test(e.message || "") ? e.message : t({ network: "ai_err_network", auth: "ai_err_auth", rate: "ai_err_rate", nosrc: "ai_err_nosrc", model: "ai_err_model", notext: "ai_err_notext", parse: "ai_err_parse", nokey: "ai_err_auth", size: "ai_err_generic", consent: "ai_err_generic" }[e.code] || "ai_err_generic", { msg: e.message });
  const online = () => navigator.onLine !== false;
  function payloadOf(A, prof) {
    const lite = (x, rid) => {
      const o = { id: rid, text: clip(x.text, 170) };
      if (x.kind === "card") Object.assign(o, { lapses: x.lapses, again_total: x.again, again_last7d: x.again7, again_today: x.againToday });
      else Object.assign(o, { wrong: x.wrong, seen: x.seen, wrong_last7d: x.wrong7, wrong_today: x.wrongToday, exam: x.examTitle });
      if (x.res && x.res.method === "source") o.known_page = { doc: x.res.docName, page: x.res.page };
      else if (x.res) o.candidates = x.res.cands.map((c) => ({ doc: c.docName, page: c.page, snippet: clip(c.snippet, 100) }));
      return o;
    };
    return {
      date: A.ymd,
      student: { name: prof.name || void 0, level: prof.level || void 0, goal: prof.goal || void 0 },
      goals: { daily_study_min: getPrefs().dailyStudyGoalMin, daily_reviews: getPrefs().dailyReviewGoal },
      today: { study_min: Math.round(A.today.studyMs / 6e4), card_reviews: A.today.reviews, card_again: A.today.again, exams_taken: A.today.exams, questions_wrong: A.today.wrongQs },
      last7days: { study_min: Math.round(A.last7.studyMs / 6e4), active_days: A.last7.activeDays, exam_avg_pct: A.last7.examAvg },
      overall: { streak_days: A.totals.streak.current, retention_pct: A.totals.retention, exam_avg_pct: A.totals.examAvg, cards_due: A.totals.due },
      subjects: A.subjects.filter((s) => s.attempts || s.studyMs || s.weakCards).map((s) => ({ name: s.name, exam_avg_pct: s.examAvg, wrong_rate_pct: s.wrongRate, study_min_7d: Math.round(s.study7Ms / 6e4), progress_pct: s.progress, weak_cards: s.weakCards })),
      weak_cards: A.weakCards.slice(0, 8).map((x, i) => lite(x, "c" + (i + 1))),
      weak_questions: A.weakQs.slice(0, 8).map((x, i) => lite(x, "q" + (i + 1)))
    };
  }
  const idMap = (A) => {
    const m = /* @__PURE__ */ new Map();
    A.weakCards.slice(0, 8).forEach((x, i) => m.set("c" + (i + 1), x));
    A.weakQs.slice(0, 8).forEach((x, i) => m.set("q" + (i + 1), x));
    return m;
  };
  function parseObj(raw) {
    const s = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    const a = s.indexOf("{"), b = s.lastIndexOf("}");
    if (a < 0 || b <= a) throw new ai.AiError("parse", "no JSON object in reply");
    try {
      const o = JSON.parse(s.slice(a, b + 1));
      if (o && typeof o === "object" && !Array.isArray(o)) return o;
    } catch (e) {
    }
    throw new ai.AiError("parse", "bad JSON in reply");
  }
  const str = (x, n = 400) => clip(typeof x === "string" ? x : "", n);
  const strs = (x, n, m = 200) => Array.isArray(x) ? x.map((y) => str(y, m)).filter(Boolean).slice(0, n) : [];
  async function generateReport(A, prof, status) {
    const c = creds();
    const ids = idMap(A);
    const payload = payloadOf(A, prof);
    const lang = getLang() === "ar" ? "Arabic (clear, warm, simple wording a student understands)" : "English";
    const prompt2 = `Write today's study report for this student, in ${lang}.
Return one JSON object with exactly these keys:
{"headline":"one short sentence","mood":"good|ok|low","summary":"2-3 sentences: today compared with the last 7 days","weak_points":[{"topic":"specific weak topic (max 8 words)","why":"what the data shows","advice":"one concrete action","evidence":["c1","q2"]}],"page_fixes":[{"id":"c1","page":12}],"plan_today":["3-5 short concrete steps for today"],"tomorrow_focus":"one sentence","encouragement":"one short sentence"}
Rules: at most 4 weak_points; every evidence id must exist in the data; page_fixes only for items that have "candidates" and "page" must be one of that item's candidate pages (pick the page whose snippet best matches the item, omit if unsure); items with "known_page" are already certain; never invent data; if there is little data say so honestly and give a gentle starting plan.

DATA:
${JSON.stringify(payload)}`;
    let obj = null;
    let lastErr = null;
    for (let k = 0; k < 2 && !obj; k++) {
      status.textContent = t("ai_working");
      try {
        obj = parseObj(await ai.callModel({ ...c, system: REPORT_SYSTEM, maxTokens: 2500, prompt: prompt2 }));
      } catch (e) {
        lastErr = e;
        if (e.code !== "parse") throw e;
      }
    }
    if (!obj) throw lastErr;
    const fixes = {};
    for (const f of Array.isArray(obj.page_fixes) ? obj.page_fixes : []) {
      const it = ids.get(f && f.id);
      const p = Number(f && f.page);
      if (it && it.res && it.res.method === "estimate" && it.res.cands.some((x) => x.page === p)) fixes[f.id] = it.res.cands.find((x) => x.page === p);
    }
    const refs = {};
    for (const [rid, it] of ids) {
      const r = fixes[rid] || it.res;
      refs[rid] = { kind: it.kind, text: clip(it.text, 90), doc: r ? r.docName : null, docId: r ? r.docId : null, page: r ? r.page : null, certain: !!(it.res && it.res.method === "source"), ai: !!fixes[rid] };
    }
    const known = new Set(ids.keys());
    const report = {
      headline: str(obj.headline, 160),
      mood: ["good", "ok", "low"].includes(obj.mood) ? obj.mood : "ok",
      summary: str(obj.summary, 700),
      weak_points: (Array.isArray(obj.weak_points) ? obj.weak_points : []).slice(0, 4).map((w) => ({ topic: str(w && w.topic, 100), why: str(w && w.why, 320), advice: str(w && w.advice, 260), evidence: strs(w && w.evidence, 6, 8).filter((x) => known.has(x)) })).filter((w) => w.topic),
      plan_today: strs(obj.plan_today, 6, 220),
      tomorrow_focus: str(obj.tomorrow_focus, 240),
      encouragement: str(obj.encouragement, 200)
    };
    const rec = { date: A.ymd, createdAt: Date.now(), model: `${c.provider}/${c.model}`, report, refs };
    await db.kvSet("stats", REPORT_PREFIX + A.ymd, rec);
    const list = (await kvGet(REPORT_INDEX, [])).filter((d) => d !== A.ymd);
    list.unshift(A.ymd);
    await db.kvSet("stats", REPORT_INDEX, list.slice(0, 60));
    return rec;
  }
  const kpi = (label, value, sub) => h("div", { class: "card pf-kpi" }, h("div", { class: "stat" }, h("b", null, value), h("span", null, label)), sub ? h("div", { class: "small muted" }, sub) : null);
  const section = (title, ic, ...kids) => h("div", { class: "card mb" }, h("div", { class: "card-title" }, h("span", { class: "ic", html: icon(ic) }), h("h3", null, title)), ...kids);
  const openDoc = (docId, page) => go(`library/doc/${docId}?page=${page}`);
  function pageChip(res, over) {
    if (!res && !over) return h("span", { class: "chip warn" }, L("\u0627\u0644\u0635\u0641\u062D\u0629 \u063A\u064A\u0631 \u0645\u062D\u062F\u062F\u0629", "Page unknown"));
    const r = over || res;
    const certain = over ? over.certain : res.method === "source";
    return h(
      "div",
      { class: "row wrap gap-s" },
      h("button", { class: "btn small secondary", type: "button", onclick: () => openDoc(r.docId, r.page), html: icon("file") + `<span>${esc(clip(r.docName || r.doc, 34))} \u2014 ${L("\u0635", "p.")} ${r.page}</span>` }),
      h("span", { class: "chip " + (certain ? "ok" : "") }, certain ? L("\u0645\u0635\u062F\u0631 \u0645\u0624\u0643\u062F", "Confirmed") : over && over.ai ? L("\u062A\u0642\u062F\u064A\u0631 AI", "AI estimate") : `${L("\u062A\u0642\u062F\u064A\u0631", "Estimate")} ${res && res.conf != null ? res.conf + "%" : ""}`)
    );
  }
  function itemRow(x, over) {
    const card = x.kind === "card";
    const meta = card ? [x.lapses ? h("span", { class: "chip err" }, `${L("\u0646\u0633\u064A\u062A\u0647\u0627", "Lapses")} ${x.lapses}`) : null, x.again7 ? h("span", { class: "chip warn" }, `${L('"\u0645\u0631\u0629 \u0623\u062E\u0631\u0649" \u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639', "Again this week")} ${x.again7}`) : null, x.againToday ? h("span", { class: "chip err" }, `${L("\u0627\u0644\u064A\u0648\u0645", "Today")} ${x.againToday}`) : null] : [h("span", { class: "chip err" }, `${L("\u0623\u062E\u0637\u0623\u062A", "Wrong")} ${x.wrong}/${x.seen}`), x.examTitle ? h("span", { class: "chip" }, clip(x.examTitle, 28)) : null, x.wrongToday ? h("span", { class: "chip err" }, L("\u0627\u0644\u064A\u0648\u0645", "Today")) : null];
    return h(
      "div",
      { class: "pf-item" },
      h("div", { class: "row wrap gap-s mb-s" }, h("span", { class: "chip" }, card ? L("\u0628\u0637\u0627\u0642\u0629", "Card") : L("\u0633\u0624\u0627\u0644 \u0627\u0645\u062A\u062D\u0627\u0646", "Exam question")), ...meta),
      h("div", { class: "pf-text", dir: "auto" }, clip(x.text, 220)),
      h("div", { class: "mt-s" }, pageChip(x.res, over))
    );
  }
  function indexBanner(A, onDone) {
    if (!A.missing.length) return null;
    const status = h("div", { class: "small muted mt-s" });
    const bar = h("div", { class: "mt-s", hidden: true });
    let stop = false;
    const btn = h("button", { class: "btn", type: "button", html: icon("search") + `<span>${L("\u062A\u062D\u0644\u064A\u0644 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0622\u0646", "Analyse files now")}</span>`, onclick: async () => {
      btn.disabled = true;
      bar.hidden = false;
      try {
        await indexMissing(A.docs, A.rows, (i, n, d) => {
          status.textContent = `${L("\u062C\u0627\u0631\u064A \u0642\u0631\u0627\u0621\u0629", "Reading")} ${clip(d.name, 30)} (${i + 1}/${n})`;
          bar.textContent = "";
          bar.append(progressBar(100 * i / n));
        }, () => stop);
        toast(L("\u0627\u0643\u062A\u0645\u0644 \u062A\u062D\u0644\u064A\u0644 \u0627\u0644\u0645\u0644\u0641\u0627\u062A", "Files analysed"), "ok");
        onDone();
      } catch (e) {
        console.error(e);
        status.textContent = String(e.message || e);
        btn.disabled = false;
      }
    } });
    return h(
      "div",
      { class: "banner mb" },
      h("div", { class: "bold mb-s" }, L(`\u0644\u0631\u0628\u0637 \u0627\u0644\u0623\u062E\u0637\u0627\u0621 \u0628\u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0628\u062F\u0642\u0629 \u064A\u0644\u0632\u0645 \u0642\u0631\u0627\u0621\u0629 ${A.missing.length} \u0645\u0644\u0641 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629`, `To map mistakes to pages, ${A.missing.length} file(s) must be read once`)),
      h("div", { class: "small muted mb-s" }, L("\u062A\u062A\u0645 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u062F\u0627\u062E\u0644 \u062C\u0647\u0627\u0632\u0643 \u0628\u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A\u060C \u0648\u062A\u064F\u062D\u0641\u0638 \u0644\u0644\u0645\u0631\u0627\u062A \u0627\u0644\u0642\u0627\u062F\u0645\u0629 (\u0648\u064A\u0633\u062A\u0641\u064A\u062F \u0645\u0646\u0647\u0627 \u0627\u0644\u0628\u062D\u062B \u0623\u064A\u0636\u0627\u064B).", "Runs on your device, offline, and is saved for next time (search uses it too).")),
      btn,
      status,
      bar
    );
  }
  function accountTab(root, A, prof, redraw) {
    const name = h("input", { value: prof.name, placeholder: L("\u0627\u0633\u0645\u0643", "Your name"), maxlength: 60 });
    const college = h("input", { value: prof.college, placeholder: L("\u0627\u0644\u0643\u0644\u064A\u0629 / \u0627\u0644\u062C\u0627\u0645\u0639\u0629", "College / university"), maxlength: 80 });
    const level = h("input", { value: prof.level, placeholder: L("\u0627\u0644\u062F\u0641\u0639\u0629 / \u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629", "Batch / year"), maxlength: 60 });
    const goal = h("textarea", { rows: 2, placeholder: L("\u0647\u062F\u0641\u064A \u0645\u0646 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 (\u0645\u062B\u0627\u0644: \u0627\u062C\u062A\u064A\u0627\u0632 \u0627\u0645\u062A\u062D\u0627\u0646 \u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u0641\u0635\u0644 \u0628\u062A\u0642\u062F\u064A\u0631 \u062C\u064A\u062F \u062C\u062F\u0627\u064B)", "My goal"), maxlength: 240 });
    goal.value = prof.goal;
    const initial = (prof.name || "?").trim().charAt(0).toUpperCase() || "?";
    const field = (label, el) => h("div", { class: "field" }, h("label", null, label), el);
    root.append(
      h(
        "div",
        { class: "card mb" },
        h("div", { class: "row pf-head" }, h("div", { class: "pf-avatar" }, initial), h(
          "div",
          { class: "grow" },
          h("h2", null, prof.name || L("\u0637\u0627\u0644\u0628 APEX 27", "APEX 27 student")),
          h("div", { class: "small muted" }, [prof.college, prof.level].filter(Boolean).join(" \xB7 ") || L("\u0623\u0643\u0645\u0644 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0628\u0627\u0644\u0623\u0633\u0641\u0644", "Complete your details below"))
        )),
        h("div", { class: "grid cols-2 mt" }, field(L("\u0627\u0644\u0627\u0633\u0645", "Name"), name), field(L("\u0627\u0644\u0643\u0644\u064A\u0629 / \u0627\u0644\u062C\u0627\u0645\u0639\u0629", "College"), college), field(L("\u0627\u0644\u062F\u0641\u0639\u0629 / \u0627\u0644\u0633\u0646\u0629", "Batch / year"), level)),
        field(L("\u0647\u062F\u0641\u064A", "My goal"), goal),
        h("div", { class: "row mt" }, h("button", { class: "btn", type: "button", html: icon("check") + `<span>${t("save")}</span>`, onclick: async () => {
          const p = { name: name.value.trim(), college: college.value.trim(), level: level.value.trim(), goal: goal.value.trim() };
          await db.kvSet("stats", PROFILE_KEY, p);
          await setPref("userName", p.name);
          toast(t("saved"), "ok");
          redraw("account");
        } }))
      ),
      h("div", { class: "card mb" }, h(
        "div",
        { class: "pf-top" },
        h("div", { class: "pf-google", html: '<svg viewBox="0 0 48 48" width="26" height="26" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.3 5.7c4.3-4 6.9-9.9 7-17.1z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.7 2.3-8.6 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>' }),
        h("div", { class: "grow" }, h("b", null, L("\u0627\u0644\u0631\u0628\u0637 \u0628\u062D\u0633\u0627\u0628 Google", "Link your Google account")), h("div", { class: "small muted" }, L("\u0633\u062C\u0651\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u0623\u0635\u062F\u0642\u0627\u0621 \u0648\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0627\u062C\u062A\u0645\u0627\u0639\u064A. \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629 \u062A\u0628\u0642\u0649 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.", "Sign in to enable friends and your social profile. Your study data stays on this device."))),
        h("button", { class: "btn ghost", type: "button", onclick: () => window.apexSocialAccount ? window.apexSocialAccount() : toast(L("\u062A\u0639\u0630\u0651\u0631 \u0641\u062A\u062D \u0631\u0628\u0637 \u0627\u0644\u062D\u0633\u0627\u0628\u060C \u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629", "Could not open account linking, reload the page"), "err"), html: `<span>${L("\u0631\u0628\u0637", "Link")}</span>` })
      )),
      h("div", { class: "card mb" }, h("div", { class: "pf-top" }, h("div", { class: "grow" }, h("b", null, "APEX RUN"), h("div", { class: "small muted" }, L("\u0644\u0639\u0628\u0629 \u062C\u0631\u064A \u062A\u0639\u0644\u064A\u0645\u064A\u0629: \u0623\u062C\u0628 \u0628\u0627\u0644\u062A\u062D\u0631\u0643 \u0625\u0644\u0649 \u0627\u0644\u0645\u0633\u0627\u0631 \u0627\u0644\u0635\u062D\u064A\u062D", "Learning runner: answer by moving to the right lane"))), h("button", { class: "btn", type: "button", onclick: () => {
        if (window.apexRunOpen) {
          window.apexRunOpen();
        } else {
          alert(L("APEX RUN \u0644\u0645 \u064A\u064F\u062D\u0645\u064E\u0651\u0644 \u0628\u0639\u062F. \u0623\u0639\u062F \u0641\u062A\u062D \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0645\u0646 \u0627\u0644\u0645\u062C\u0644\u062F \u0627\u0644\u062C\u062F\u064A\u062F.", "APEX RUN did not load. Reopen the app from the new folder."));
        }
      }, html: `<span>${L("\u0627\u0628\u062F\u0623", "Play")}</span>` }))),
      h("div", { class: "card" }, h("div", { class: "small muted" }, L('\u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0645\u062D\u0641\u0648\u0638\u0629 \u062F\u0627\u062E\u0644 \u062C\u0647\u0627\u0632\u0643 \u0641\u0642\u0637 \u0648\u064A\u0645\u0643\u0646\u0643 \u0646\u0633\u062E\u0647\u0627 \u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0627\u064B \u0645\u0646 \u0635\u0641\u062D\u0629 "\u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A".', "Your data stays on this device; back it up from the Backup page.")))
    );
  }
  function fileTab(root, A, prof, redraw) {
    const T = A.totals;
    const goalMin = getPrefs().dailyStudyGoalMin || 120;
    const revGoal = getPrefs().dailyReviewGoal || 50;
    const b = indexBanner(A, () => redraw("file"));
    if (b) root.append(b);
    root.append(h("div", { class: "card mb" }, h(
      "div",
      { class: "row pf-head" },
      h("div", { class: "pf-avatar" }, (prof.name || "?").trim().charAt(0).toUpperCase() || "?"),
      h(
        "div",
        { class: "grow" },
        h("h2", null, prof.name || L("\u0645\u0644\u0641 \u0627\u0644\u0637\u0627\u0644\u0628", "Student file")),
        h("div", { class: "small muted" }, [prof.college, prof.level].filter(Boolean).join(" \xB7 ") || L('\u0623\u0636\u0641 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0645\u0646 \u062A\u0628\u0648\u064A\u0628 "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A"', "Add details in the Profile tab")),
        prof.goal ? h("div", { class: "small mt-s", dir: "auto" }, `\u{1F3AF} ${prof.goal}`) : null
      ),
      h("button", { class: "btn ghost small", type: "button", html: icon("download") + `<span>${L("\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0645\u0644\u0641", "Download")}</span>`, onclick: () => exportFile(A, prof) })
    )));
    root.append(h(
      "div",
      { class: "grid auto mb" },
      kpi(L("\u0625\u062C\u0645\u0627\u0644\u064A \u0648\u0642\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u0629", "Total study"), fmtMin(T.studyMs), `${L("\u0622\u062E\u0631 7 \u0623\u064A\u0627\u0645", "Last 7 days")}: ${fmtMin(A.last7.studyMs)}`),
      kpi(L("\u0623\u064A\u0627\u0645 \u0645\u062A\u062A\u0627\u0644\u064A\u0629", "Streak"), String(T.streak.current), `${L("\u0623\u0641\u0636\u0644 \u0631\u0642\u0645", "Best")}: ${T.streak.best}`),
      kpi(L("\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A", "Cards"), String(T.cards), `${L("\u0645\u0633\u062A\u062D\u0642\u0629 \u0627\u0644\u0622\u0646", "Due")}: ${T.due} \xB7 ${L("\u0646\u0627\u0636\u062C\u0629", "Mature")}: ${T.mature}`),
      kpi(L("\u0646\u0633\u0628\u0629 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638", "Retention"), T.retention == null ? "\u2014" : T.retention + "%", `${T.reviews} ${L("\u0645\u0631\u0627\u062C\u0639\u0629", "reviews")}`),
      kpi(L("\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A", "Exam average"), T.examAvg == null ? "\u2014" : T.examAvg + "%", T.attempts ? `${T.attempts} ${L("\u0645\u062D\u0627\u0648\u0644\u0629", "attempts")} \xB7 ${L("\u0627\u0644\u0623\u0641\u0636\u0644", "Best")} ${T.bestExam}%` : L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A", "No attempts yet")),
      kpi(L("\u0627\u0644\u0645\u0633\u062A\u0646\u062F\u0627\u062A", "Documents"), String(T.docs), Object.entries(T.kinds).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(" \xB7 ") || "\u2014"),
      kpi(L("\u0628\u0646\u0643 \u0627\u0644\u0623\u0633\u0626\u0644\u0629", "Question bank"), String(T.questions), `${T.exams} ${L("\u0627\u0645\u062A\u062D\u0627\u0646", "exams")}`),
      kpi(L("\u0627\u0644\u0645\u0647\u0627\u0645", "Tasks"), `${T.tasksDone}/${T.tasks}`, `${T.pomos} ${L("\u062C\u0644\u0633\u0629 \u062A\u0631\u0643\u064A\u0632", "focus sessions")}`)
    ));
    root.append(section(
      L("\u0647\u062F\u0641 \u0627\u0644\u064A\u0648\u0645", "Today's goals"),
      "timer",
      h("div", { class: "mb" }, h("div", { class: "row small mb-s" }, h("span", { class: "grow" }, L("\u0648\u0642\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u0629", "Study time")), h("b", null, `${fmtMin(A.today.studyMs)} / ${goalMin}${L("\u062F", "m")}`)), progressBar(pctOf(A.today.studyMs / 6e4, goalMin))),
      h("div", null, h("div", { class: "row small mb-s" }, h("span", { class: "grow" }, L("\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A", "Card reviews")), h("b", null, `${A.today.reviews} / ${revGoal}`)), progressBar(pctOf(A.today.reviews, revGoal), "ok"))
    ));
    root.append(section(L("\u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0641\u064A \u0622\u062E\u0631 14 \u064A\u0648\u0645\u0627\u064B", "Study, last 14 days"), "stats", barChart(A.days14.map((d) => ({ label: d.date.slice(5), value: Math.round(d.ms / 6e4) })), { label: L("\u062F\u0642\u0627\u0626\u0642", "Minutes"), unit: L(" \u062F", " min") })));
    const subj = A.subjects;
    root.append(section(L("\u0627\u0644\u0645\u0648\u0627\u062F", "Subjects"), "library", subj.length ? h("div", { style: { overflowX: "auto" } }, h(
      "table",
      { class: "t" },
      h("thead", null, h("tr", null, [L("\u0627\u0644\u0645\u0627\u062F\u0629", "Subject"), L("\u0627\u0644\u0648\u0642\u062A", "Time"), L("\u0627\u0644\u062A\u0642\u062F\u0645", "Progress"), L("\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A", "Exams"), L("\u0646\u0633\u0628\u0629 \u0627\u0644\u062E\u0637\u0623", "Error rate"), L("\u0628\u0637\u0627\u0642\u0627\u062A \u0636\u0639\u064A\u0641\u0629", "Weak cards")].map((x) => h("th", null, x)))),
      h("tbody", null, subj.map((s) => h(
        "tr",
        null,
        h("td", null, h("b", null, s.name), h("div", { class: "small muted" }, `${s.docs} ${L("\u0645\u0644\u0641", "files")}`)),
        h("td", null, fmtMin(s.studyMs)),
        h("td", { style: { minWidth: "110px" } }, h("div", { class: "small" }, s.progress + "%"), progressBar(s.progress)),
        h("td", null, s.examAvg == null ? "\u2014" : s.examAvg + "%"),
        h("td", null, s.wrongRate == null ? "\u2014" : h("span", { class: "chip " + (s.wrongRate >= 40 ? "err" : s.wrongRate >= 25 ? "warn" : "ok") }, s.wrongRate + "%")),
        h("td", null, String(s.weakCards))
      )))
    )) : h("p", { class: "muted" }, L("\u0623\u0636\u0641 \u0645\u0648\u0627\u062F \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0644\u062A\u0638\u0647\u0631 \u0647\u0646\u0627.", "Add subjects in the Library."))));
    root.append(section(L("\u0623\u062F\u0627\u0621 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A", "Exam performance"), "exam", A.series.length > 1 ? lineChart(A.series.map((x, i) => ({ label: String(i + 1), value: x.pct })), { label: "%", unit: "%", max: 100 }) : h("p", { class: "muted" }, A.series.length ? L("\u0645\u062D\u0627\u0648\u0644\u0629 \u0648\u0627\u062D\u062F\u0629 \u062D\u062A\u0649 \u0627\u0644\u0622\u0646\u060C \u0623\u062C\u0631\u0650 \u0627\u0644\u0645\u0632\u064A\u062F \u0644\u062A\u0631\u0649 \u0627\u0644\u0645\u0646\u062D\u0646\u0649.", "One attempt so far.") : L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0628\u0639\u062F.", "No attempts yet."))));
    root.append(section(
      L("\u0623\u0636\u0639\u0641 \u0627\u0644\u0635\u0641\u062D\u0627\u062A", "Weakest pages"),
      "file",
      A.pageMap.length ? h("div", null, A.pageMap.map((p) => h(
        "div",
        { class: "list-item", style: { cursor: "pointer" }, onclick: () => openDoc(p.docId, p.page) },
        h("div", { class: "grow" }, h("b", null, `${clip(p.docName, 40)} \u2014 ${L("\u0635", "p.")} ${p.page}`), h("div", { class: "small muted" }, `${p.cards} ${L("\u0628\u0637\u0627\u0642\u0629", "cards")} \xB7 ${p.questions} ${L("\u0633\u0624\u0627\u0644", "questions")}`)),
        h("span", { class: "chip err" }, L("\u0631\u0627\u062C\u0639\u0647\u0627", "Review"))
      ))) : h("p", { class: "muted" }, L("\u0633\u062A\u0638\u0647\u0631 \u0647\u0646\u0627 \u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u062A\u0643\u0631\u0631 \u0641\u064A\u0647\u0627 \u0623\u062E\u0637\u0627\u0624\u0643 \u0628\u0639\u062F \u0623\u0646 \u062A\u0631\u0627\u062C\u0639 \u0628\u0637\u0627\u0642\u0627\u062A \u0648\u062A\u062D\u0644 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A.", "Pages with repeated mistakes will appear here.")),
      h("div", { class: "mt" }, h("button", { class: "btn secondary", type: "button", onclick: () => redraw("report"), html: icon("ai") + `<span>${L("\u0639\u0631\u0636 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645\u064A", "Open daily report")}</span>` }))
    ));
  }
  async function exportFile(A, prof) {
    const learningExperiments = await kvGet("learning-experiments", []);
    const out = {
      app: "APEX 27",
      kind: "student-file-with-history",
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      profile: prof,
      totals: A.totals,
      today: A.today,
      last7: A.last7,
      subjects: A.subjects,
      weakPages: A.pageMap,
      weakCards: A.weakCards.map((x) => ({ text: x.text, lapses: x.lapses, again: x.again, doc: x.res && x.res.docName, page: x.res && x.res.page, certain: !!(x.res && x.res.method === "source") })),
      weakQuestions: A.weakQs.map((x) => ({ text: x.text, wrong: x.wrong, seen: x.seen, exam: x.examTitle, doc: x.res && x.res.docName, page: x.res && x.res.page, certain: !!(x.res && x.res.method === "source") })),
      history: A.history || {},
      learningExperiments
    };
    download(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }), `apex27-student-file-${A.ymd}.json`);
    toast(L("\u062A\u0645 \u062A\u0646\u0632\u064A\u0644 \u0645\u0644\u0641 \u0627\u0644\u0637\u0627\u0644\u0628 \u0648\u0633\u062C\u0644\u0647 \u0627\u0644\u062A\u0627\u0631\u064A\u062E\u064A", "Downloaded student file and history"), "ok");
  }
  const MOOD = { good: ["ok", "\u{1F60A}"], ok: ["warn", "\u{1F642}"], low: ["err", "\u{1F4AA}"] };
  function renderReport(rec) {
    const r = rec.report;
    const refs = rec.refs || {};
    const evChip = (id) => {
      const x = refs[id];
      if (!x) return null;
      return h("button", {
        class: "chip",
        type: "button",
        style: { border: 0, cursor: x.docId ? "pointer" : "default", fontFamily: "inherit" },
        onclick: () => {
          if (x.docId && x.page) openDoc(x.docId, x.page);
        },
        title: x.text
      }, `${x.kind === "card" ? L("\u0628\u0637\u0627\u0642\u0629", "Card") : L("\u0633\u0624\u0627\u0644", "Q")}${x.docId ? ` \xB7 ${L("\u0635", "p.")} ${x.page}` : ""}`);
    };
    return h(
      "div",
      null,
      h(
        "div",
        { class: "card mb" },
        h("div", { class: "row wrap" }, h("span", { class: "chip " + MOOD[r.mood][0] }, MOOD[r.mood][1]), h("b", { class: "grow", dir: "auto" }, r.headline || L("\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645", "Today's report"))),
        h("p", { class: "mt-s", dir: "auto" }, r.summary)
      ),
      r.weak_points.length ? section(L("\u0646\u0642\u0627\u0637 \u0627\u0644\u0636\u0639\u0641", "Weak points"), "exam", r.weak_points.map((w) => h(
        "div",
        { class: "pf-item" },
        h("b", { dir: "auto" }, w.topic),
        h("div", { class: "small", dir: "auto" }, w.why),
        w.advice ? h("div", { class: "small mt-s", dir: "auto" }, `\u{1F4A1} ${w.advice}`) : null,
        w.evidence.length ? h("div", { class: "row wrap gap-s mt-s" }, w.evidence.map(evChip)) : null
      ))) : null,
      r.plan_today.length ? section(L("\u062E\u0637\u0629 \u0627\u0644\u064A\u0648\u0645", "Today's plan"), "planner", h("ol", { class: "pf-plan", dir: "auto" }, r.plan_today.map((x) => h("li", null, x)))) : null,
      r.tomorrow_focus || r.encouragement ? h("div", { class: "card mb" }, r.tomorrow_focus ? h("div", { dir: "auto" }, `\u{1F3AF} ${r.tomorrow_focus}`) : null, r.encouragement ? h("div", { class: "muted mt-s", dir: "auto" }, r.encouragement) : null) : null,
      h("div", { class: "small muted mb" }, `${new Date(rec.createdAt).toLocaleString(getLang() === "ar" ? "ar-u-nu-latn" : "en-US")} \xB7 ${rec.model}`)
    );
  }
  async function reportTab(root, A, prof, redraw) {
    const b = indexBanner(A, () => redraw("report"));
    if (b) root.append(b);
    const status = h("div", { class: "small muted mt-s" });
    const out = h("div");
    let rec = await kvGet(REPORT_PREFIX + A.ymd, null);
    const hist = (await kvGet(REPORT_INDEX, [])).filter((d) => d !== A.ymd).slice(0, 14);
    const hasData = A.weakCards.length || A.weakQs.length || A.today.studyMs || A.today.reviews || A.totals.attempts;
    const gen = h("button", { class: "btn", type: "button", html: icon("ai") + `<span>${rec ? L("\u0625\u0639\u0627\u062F\u0629 \u0625\u0646\u0634\u0627\u0621 \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645", "Regenerate") : L("\u0625\u0646\u0634\u0627\u0621 \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A", "Generate today's AI report")}</span>`, onclick: async () => {
      if (!online()) {
        toast(t("ai_offline"), "err");
        return;
      }
      const c = creds();
      if (!ai.PROVIDERS[c.provider].noKey && !c.apiKey) {
        status.textContent = t("ai_need_key");
        return;
      }
      gen.disabled = true;
      try {
        rec = await generateReport(A, prof, status);
        status.textContent = "";
        out.textContent = "";
        out.append(renderReport(rec));
        toast(L("\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062A\u0642\u0631\u064A\u0631", "Report ready"), "ok");
      } catch (e) {
        console.error(e);
        status.textContent = errMsg(e);
      } finally {
        gen.disabled = false;
      }
    } });
    root.append(h(
      "div",
      { class: "card mb" },
      h("div", { class: "pf-top" }, h("div", { class: "grow" }, h("h3", null, L("\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645", "Today's report")), h("div", { class: "small muted" }, L("\u064A\u062D\u0644\u0644 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u062F\u0631\u0627\u0633\u062A\u0643 \u0648\u0623\u062E\u0637\u0627\u0621\u0643 \u0648\u064A\u062D\u062F\u062F \u0646\u0642\u0627\u0637 \u0636\u0639\u0641\u0643 \u0648\u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0631\u0627\u062C\u0639\u0647\u0627.", "The AI analyses your study and mistakes and tells you what and where to review."))), gen),
      status,
      !hasData ? h("div", { class: "small muted mt-s" }, L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0628\u064A\u0627\u0646\u0627\u062A \u0643\u0627\u0641\u064A\u0629 \u0628\u0639\u062F\u061B \u0631\u0627\u062C\u0639 \u0628\u0639\u0636 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0623\u0648 \u062D\u0644 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u064B \u062B\u0645 \u0639\u062F \u0644\u0644\u062A\u0642\u0631\u064A\u0631.", "Not enough data yet.")) : null
    ), out);
    if (rec) out.append(renderReport(rec));
    const wc = A.weakCards.filter((x) => x.againToday || x.again7), wq = A.weakQs.filter((x) => x.wrongToday || x.wrong7);
    root.append(section(
      L("\u0623\u062E\u0637\u0627\u0621 \u0627\u0644\u064A\u0648\u0645 \u0648\u0627\u0644\u0623\u0633\u0628\u0648\u0639", "Mistakes today & this week"),
      "cards",
      h("div", { class: "small muted mb" }, L("\u0643\u0644 \u0639\u0646\u0635\u0631 \u0645\u0631\u062A\u0628\u0637 \u0628\u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0645\u0631\u062C\u062D\u0629 \u0627\u0644\u062A\u064A \u064A\u062A\u0628\u0639\u0647\u0627 \u0641\u064A \u0645\u0644\u0641\u0627\u062A\u0643 (\u0627\u0636\u063A\u0637 \u0627\u0644\u0632\u0631 \u0644\u0641\u062A\u062D \u0627\u0644\u0635\u0641\u062D\u0629).", "Each item is tied to the page it most likely belongs to.")),
      h(
        "div",
        { class: "grid cols-2" },
        h("div", null, h("h4", { class: "mb-s" }, L("\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u062E\u0627\u0637\u0626\u0629", "Missed cards")), wc.length ? wc.slice(0, 8).map((x) => itemRow(x, refOf(rec, x, A))) : h("p", { class: "muted small" }, L("\u0644\u0627 \u0628\u0637\u0627\u0642\u0627\u062A \u062E\u0627\u0637\u0626\u0629 \u0645\u0624\u062E\u0631\u0627\u064B \u{1F44F}", "No missed cards lately"))),
        h("div", null, h("h4", { class: "mb-s" }, L("\u0623\u062E\u0637\u0627\u0621 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A", "Exam mistakes")), wq.length ? wq.slice(0, 8).map((x) => itemRow(x, refOf(rec, x, A))) : h("p", { class: "muted small" }, L("\u0644\u0627 \u0623\u062E\u0637\u0627\u0621 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0645\u0624\u062E\u0631\u0627\u064B \u{1F44F}", "No recent exam mistakes")))
      )
    ));
    const old = A.weakCards.filter((x) => !wc.includes(x)), oldq = A.weakQs.filter((x) => !wq.includes(x));
    if (old.length || oldq.length) root.append(section(L("\u0646\u0642\u0627\u0637 \u0636\u0639\u0641 \u0645\u0632\u0645\u0646\u0629", "Chronic weak spots"), "stats", h("div", { class: "grid cols-2" }, h("div", null, old.slice(0, 6).map((x) => itemRow(x))), h("div", null, oldq.slice(0, 6).map((x) => itemRow(x))))));
    if (hist.length) {
      const list = h("div");
      hist.forEach(async (d) => {
        const r = await kvGet(REPORT_PREFIX + d, null);
        if (r) list.append(h("button", {
          class: "list-item",
          type: "button",
          style: { width: "100%", textAlign: "start", background: "none", border: 0, color: "inherit", font: "inherit", cursor: "pointer" },
          onclick: () => modal({ title: d, wide: true, body: renderReport(r), actions: [{ label: t("close"), kind: "ghost" }] })
        }, h("div", { class: "grow" }, h("b", null, d), h("div", { class: "small muted", dir: "auto" }, r.report.headline)), h("span", { class: "chip " + MOOD[r.report.mood][0] }, MOOD[r.report.mood][1])));
      });
      root.append(section(L("\u062A\u0642\u0627\u0631\u064A\u0631 \u0633\u0627\u0628\u0642\u0629", "Previous reports"), "note", list));
    }
  }
  function refOf(rec, x, A) {
    if (!rec) return null;
    const ids = idMap(A);
    for (const [rid, it] of ids) if (it === x && rec.refs && rec.refs[rid] && rec.refs[rid].ai) return { ...rec.refs[rid], docName: rec.refs[rid].doc, certain: false, ai: true };
    return null;
  }
  async function intelligenceTab(root, A, prof, redraw) {
    const T = A.totals, H = A.history || {};
    const Lc = (a, e) => L(a, e);
    const avg = (xs) => xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null;
    const scores = (A.series || []).map((x) => x.pct);
    const recent = scores.slice(-5), previous = scores.slice(-10, -5);
    const trend = recent.length >= 2 && previous.length ? avg(recent) - avg(previous) : null;
    const subjects = [...A.subjects || []].filter((s) => s.examAvg != null || s.wrongRate != null || s.studyMs > 0);
    const priority = subjects.map((s) => ({
      ...s,
      risk: (s.examAvg == null ? 0 : Math.max(0, 75 - s.examAvg) * 0.55) + (s.wrongRate == null ? 0 : Math.max(0, s.wrongRate - 15) * 0.65) + Math.min(15, s.weakCards * 2) + (s.studyMs < 60 * 6e4 && s.docs ? 8 : 0)
    })).sort((a, b) => b.risk - a.risk);
    const top = priority[0];
    const active = A.last7.activeDays || 0;
    const evidenceN = (H.sessions || []).length + (H.reviews || []).length + (H.attempts || []).length;
    const suff = evidenceN >= 40 ? Lc("\u0628\u064A\u0627\u0646\u0627\u062A \u062C\u064A\u062F\u0629 \u0644\u0644\u062A\u062D\u0644\u064A\u0644", "Good evidence base") : evidenceN >= 10 ? Lc("\u0628\u064A\u0627\u0646\u0627\u062A \u0623\u0648\u0644\u064A\u0629\u061B \u0633\u062A\u062A\u062D\u0633\u0646 \u0627\u0644\u062F\u0642\u0629 \u0645\u0639 \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645", "Early evidence; accuracy improves with use") : Lc("\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u062D\u062F\u0648\u062F\u0629\u061B \u0627\u0628\u062F\u0623 \u0628\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0648\u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A", "Limited data; start logging study and tests");
    const panel = (title, ic, ...children) => section(title, ic, ...children);
    const methodName = (m) => ({ active: "\u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0627\u0644\u0646\u0634\u0637 / Active recall", spaced: "\u0627\u0644\u062A\u0643\u0631\u0627\u0631 \u0627\u0644\u0645\u062A\u0628\u0627\u0639\u062F / Spaced repetition", cases: "\u0627\u0644\u062D\u0627\u0644\u0627\u062A \u0627\u0644\u062A\u0637\u0628\u064A\u0642\u064A\u0629 / Case-based", explain: "\u0627\u0644\u0634\u0631\u062D \u0628\u0635\u0648\u062A\u0643 / Self-explanation", mixed: "\u0627\u0644\u062A\u062F\u0631\u064A\u0628 \u0627\u0644\u0645\u062E\u062A\u0644\u0637 / Interleaving" })[m] || m;
    const experiments = await kvGet("learning-experiments", []);
    const plan = [];
    if (top && (top.examAvg == null || top.examAvg < 75 || (top.wrongRate || 0) >= 25 || top.weakCards > 0)) {
      plan.push(Lc(`\u0627\u0628\u062F\u0623 \u0628\u0645\u0627\u062F\u0629 ${top.name}: \u062E\u0635\u0635 25 \u062F\u0642\u064A\u0642\u0629 \u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u062F\u0648\u0646 \u0627\u0644\u0646\u0638\u0631 \u0644\u0644\u0645\u0635\u062F\u0631\u060C \u062B\u0645 \u062D\u0644 10\u201315 \u0633\u0624\u0627\u0644\u0627\u064B.`, `Start with ${top.name}: spend 25 minutes recalling without notes, then answer 10\u201315 questions.`));
    }
    if (T.due > 0) plan.push(Lc(`\u0631\u0627\u062C\u0639 ${Math.min(T.due, 30)} \u0628\u0637\u0627\u0642\u0629 \u0645\u0633\u062A\u062D\u0642\u0629 \u0627\u0644\u064A\u0648\u0645 \u0642\u0628\u0644 \u0625\u0636\u0627\u0641\u0629 \u0628\u0637\u0627\u0642\u0627\u062A \u062C\u062F\u064A\u062F\u0629.`, `Review ${Math.min(T.due, 30)} due cards today before adding new ones.`));
    if (A.pageMap.length) plan.push(Lc(`\u0627\u0631\u062C\u0639 \u0625\u0644\u0649 ${Math.min(A.pageMap.length, 3)} \u0645\u0646 \u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0643\u0631\u0631\u062A \u0641\u064A\u0647\u0627 \u0627\u0644\u0623\u062E\u0637\u0627\u0621\u060C \u0648\u0623\u0639\u062F \u0627\u062E\u062A\u0628\u0627\u0631 \u0646\u0641\u0633\u0643 \u0628\u0639\u062F\u0647\u0627.`, `Revisit the ${Math.min(A.pageMap.length, 3)} pages linked to repeated mistakes, then retest yourself.`));
    if (active < 5) plan.push(Lc("\u0648\u0632\u0651\u0639 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0639\u0644\u0649 \u0623\u064A\u0627\u0645 \u0623\u0643\u062B\u0631 \u062E\u0644\u0627\u0644 \u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0628\u062F\u0644\u0627\u064B \u0645\u0646 \u0636\u063A\u0637\u0647\u0627 \u0641\u064A \u062C\u0644\u0633\u0627\u062A \u0642\u0644\u064A\u0644\u0629.", "Spread study across more days instead of concentrating it into a few sessions."));
    if (!plan.length) plan.push(Lc("\u062D\u0627\u0641\u0638 \u0639\u0644\u0649 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0645\u062A\u0628\u0627\u0639\u062F\u0629\u060C \u0648\u0627\u0633\u062A\u062E\u062F\u0645 \u0627\u062E\u062A\u0628\u0627\u0631\u0627\u064B \u0642\u0635\u064A\u0631\u0627\u064B \u0628\u0639\u062F \u0643\u0644 \u0645\u0648\u0636\u0648\u0639 \u0644\u0642\u064A\u0627\u0633 \u0627\u0644\u0625\u062A\u0642\u0627\u0646.", "Maintain spaced reviews and use a short quiz after each topic to measure mastery."));
    root.append(h(
      "div",
      { class: "banner mb" },
      h("b", null, Lc("\u062A\u062D\u0644\u064A\u0644 \u0645\u0628\u0646\u064A \u0639\u0644\u0649 \u0633\u062C\u0644\u0651\u0643 \u0627\u0644\u0641\u0639\u0644\u064A", "Analysis based on your recorded history")),
      h("div", { class: "small mt-s" }, suff),
      h("div", { class: "small mt-s" }, Lc("\u0644\u0627 \u064A\u0641\u062A\u0631\u0636 \u0627\u0644\u0646\u0638\u0627\u0645 \u0623\u0633\u0644\u0648\u0628 \u062A\u0639\u0644\u0645 \u062B\u0627\u0628\u062A\u0627\u064B\u061B \u0627\u0644\u062A\u0648\u0635\u064A\u0627\u062A \u0641\u0631\u0636\u064A\u0627\u062A \u0639\u0645\u0644\u064A\u0629 \u062A\u064F\u0631\u0627\u062C\u0639 \u0628\u0646\u062A\u0627\u0626\u062C\u0643.", "The system does not assume a fixed learning style; recommendations are hypotheses checked against your results."))
    ));
    root.append(h(
      "div",
      { class: "grid auto mb" },
      kpi(Lc("\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A", "Exam average"), T.examAvg == null ? "\u2014" : T.examAvg + "%", `${T.attempts} ${Lc("\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0633\u062C\u0644\u0629", "recorded attempts")}`),
      kpi(Lc("\u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0628\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A", "Card retention"), T.retention == null ? "\u2014" : T.retention + "%", `${T.reviews} ${Lc("\u0645\u0631\u0627\u062C\u0639\u0629", "reviews")}`),
      kpi(Lc("\u0646\u0634\u0627\u0637 \u0622\u062E\u0631 7 \u0623\u064A\u0627\u0645", "Active days \xB7 7d"), `${active}/7`, fmtMin(A.last7.studyMs)),
      kpi(Lc("\u0642\u0648\u0629 \u0627\u0644\u0633\u062C\u0644", "History evidence"), String(evidenceN), Lc("\u062C\u0644\u0633\u0627\u062A + \u0645\u0631\u0627\u062C\u0639\u0627\u062A + \u0645\u062D\u0627\u0648\u0644\u0627\u062A", "sessions + reviews + attempts"))
    ));
    root.append(panel(
      Lc("\u0627\u062A\u062C\u0627\u0647 \u0627\u0644\u0623\u062F\u0627\u0621", "Performance trend"),
      "trending-up",
      scores.length > 1 ? lineChart(A.series.map((x, i) => ({ label: String(i + 1), value: x.pct })), { label: "%", unit: "%", max: 100 }) : h("p", { class: "muted" }, Lc("\u064A\u0644\u0632\u0645 \u062A\u0633\u062C\u064A\u0644 \u0645\u062D\u0627\u0648\u0644\u062A\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0644\u0639\u0631\u0636 \u0627\u0644\u0627\u062A\u062C\u0627\u0647.", "At least two attempts are needed to show a trend.")),
      trend == null ? h("p", { class: "small muted" }, Lc("\u0644\u0627 \u062A\u0648\u062C\u062F \u0628\u064A\u0627\u0646\u0627\u062A \u0643\u0627\u0641\u064A\u0629 \u0644\u0645\u0642\u0627\u0631\u0646\u0629 \u0622\u062E\u0631 \u062E\u0645\u0633 \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0628\u0645\u0627 \u0642\u0628\u0644\u0647\u0627.", "Not enough attempts to compare recent and previous results.")) : h("div", { class: "chip " + (trend >= 3 ? "ok" : trend <= -3 ? "err" : "warn") }, `${trend > 0 ? "+" : ""}${trend} ${Lc("\u0646\u0642\u0637\u0629 \u0645\u0626\u0648\u064A\u0629 \u0641\u064A \u0622\u062E\u0631 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A", "percentage points in recent attempts")}`)
    ));
    root.append(panel(
      Lc("\u0623\u0648\u0644\u0648\u064A\u0629 \u0627\u0644\u0645\u0648\u0627\u062F", "Subject priorities"),
      "target",
      priority.length ? priority.slice(0, 5).map((s, i) => h(
        "div",
        { class: "list-item" },
        h("div", { class: "grow" }, h("b", null, `${i + 1}. ${esc(s.name)}`), h("div", { class: "small muted" }, `${Lc("\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646", "Exam avg")}: ${s.examAvg == null ? "\u2014" : s.examAvg + "%"} \xB7 ${Lc("\u0645\u0639\u062F\u0644 \u0627\u0644\u062E\u0637\u0623", "Error rate")}: ${s.wrongRate == null ? "\u2014" : s.wrongRate + "%"} \xB7 ${Lc("\u0648\u0642\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u0629", "Study time")}: ${fmtMin(s.studyMs)}`)),
        h("span", { class: "chip " + (s.risk >= 35 ? "err" : s.risk >= 15 ? "warn" : "ok") }, s.risk >= 35 ? Lc("\u0623\u0648\u0644\u0648\u064A\u0629 \u0639\u0627\u0644\u064A\u0629", "High") : s.risk >= 15 ? Lc("\u0645\u062A\u0648\u0633\u0637\u0629", "Medium") : Lc("\u0645\u0633\u062A\u0642\u0631\u0629", "Stable"))
      )) : h("p", { class: "muted" }, Lc("\u0623\u0636\u0641 \u0645\u0648\u0627\u062F \u0648\u0633\u062C\u0651\u0644 \u062C\u0644\u0633\u0627\u062A \u0623\u0648 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u062D\u062A\u0649 \u064A\u0645\u0643\u0646 \u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0623\u0648\u0644\u0648\u064A\u0627\u062A.", "Add subjects and record study sessions or exams to rank priorities."))
    ));
    root.append(panel(
      Lc("\u062E\u0637\u0629 \u0627\u0644\u062A\u062D\u0633\u064A\u0646 \u0627\u0644\u0645\u0642\u062A\u0631\u062D\u0629", "Suggested improvement plan"),
      "list-check",
      h("ol", { class: "pf-plan" }, plan.map((x) => h("li", null, x))),
      h("p", { class: "small muted" }, Lc("\u062A\u062A\u063A\u064A\u0631 \u0647\u0630\u0647 \u0627\u0644\u062E\u0637\u0629 \u0639\u0646\u062F\u0645\u0627 \u062A\u062A\u063A\u064A\u0631 \u0646\u062A\u0627\u0626\u062C\u0643 \u0648\u0633\u062C\u0644\u0651\u0643. \u0644\u0627 \u062A\u0645\u062B\u0644 \u062A\u0646\u0628\u0624\u0627\u064B \u0645\u0636\u0645\u0648\u0646\u0627\u064B \u0628\u0627\u0644\u062F\u0631\u062C\u0627\u062A.", "This plan changes as your records and results change. It is not a guaranteed grade prediction."))
    ));
    const method = h(
      "select",
      { class: "input", "aria-label": Lc("\u0637\u0631\u064A\u0642\u0629 \u0627\u0644\u062A\u0639\u0644\u0645", "Learning method") },
      ...[["active", "\u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0627\u0644\u0646\u0634\u0637 / Active recall"], ["spaced", "\u0627\u0644\u062A\u0643\u0631\u0627\u0631 \u0627\u0644\u0645\u062A\u0628\u0627\u0639\u062F / Spaced repetition"], ["cases", "\u0627\u0644\u062D\u0627\u0644\u0627\u062A \u0627\u0644\u062A\u0637\u0628\u064A\u0642\u064A\u0629 / Case-based"], ["explain", "\u0627\u0644\u0634\u0631\u062D \u0628\u0635\u0648\u062A\u0643 / Self-explanation"], ["mixed", "\u0627\u0644\u062A\u062F\u0631\u064A\u0628 \u0627\u0644\u0645\u062E\u062A\u0644\u0637 / Interleaving"]].map(([v, n]) => h("option", { value: v }, n))
    );
    const subject = h("select", { class: "input", "aria-label": Lc("\u0627\u0644\u0645\u0627\u062F\u0629", "Subject") }, ...subjects.map((s) => h("option", { value: s.id }, s.name)));
    const before = h("input", { class: "input", type: "number", min: "0", max: "100", placeholder: Lc("\u062F\u0631\u062C\u0629 \u0627\u062E\u062A\u0628\u0627\u0631 \u0642\u0628\u0644 \u0627\u0644\u062A\u062C\u0631\u0628\u0629 %", "Baseline quiz score %") });
    const after = h("input", { class: "input", type: "number", min: "0", max: "100", placeholder: Lc("\u062F\u0631\u062C\u0629 \u0627\u062E\u062A\u0628\u0627\u0631 \u0628\u0639\u062F \u0627\u0644\u062A\u062C\u0631\u0628\u0629 %", "Follow-up quiz score %") });
    const saveExperiment = h("button", { class: "btn", type: "button", disabled: !subjects.length, html: icon("plus") + `<span>${Lc("\u062D\u0641\u0638 \u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u062A\u062C\u0631\u0628\u0629", "Save experiment")}</span>`, onclick: async () => {
      const b = Number(before.value), a = Number(after.value);
      if (before.value === "" || after.value === "" || b < 0 || b > 100 || a < 0 || a > 100) {
        toast(Lc("\u0623\u062F\u062E\u0644 \u062F\u0631\u062C\u062A\u064A\u0646 \u0635\u062D\u064A\u062D\u062A\u064A\u0646 \u0645\u0646 0 \u0625\u0644\u0649 100.", "Enter two valid scores from 0 to 100."), "err");
        return;
      }
      const rows = await kvGet("learning-experiments", []);
      rows.unshift({ id: "lexp_" + Date.now(), method: method.value, subjectId: subject.value, before: b, after: a, delta: a - b, at: Date.now() });
      await db.kvSet("stats", "learning-experiments", rows.slice(0, 100));
      toast(Lc("\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u062A\u062C\u0631\u0628\u0629\u061B \u0633\u062A\u064F\u0633\u062A\u062E\u062F\u0645 \u0644\u0645\u0642\u0627\u0631\u0646\u0629 \u0627\u0644\u0637\u0631\u0642 \u0645\u0639 \u0627\u0644\u0648\u0642\u062A.", "Experiment saved; it will help compare methods over time."), "ok");
      redraw("intelligence");
    } });
    root.append(panel(
      Lc("\u062A\u062C\u0627\u0631\u0628 \u0637\u0631\u0642 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629", "Study-method experiments"),
      "flask-conical",
      h("p", { class: "small muted" }, Lc("\u062C\u0631\u0651\u0628 \u0637\u0631\u064A\u0642\u0629 \u0648\u0627\u062D\u062F\u0629 \u0641\u064A \u0645\u0648\u0636\u0648\u0639 \u0645\u062D\u062F\u062F. \u0627\u062E\u062A\u0628\u0631 \u0642\u0628\u0644\u064A\u0627\u064B \u0648\u0628\u0639\u062F\u064A\u0627\u064B \u0628\u0627\u062E\u062A\u0628\u0627\u0631\u064A\u0646 \u0645\u062A\u0642\u0627\u0631\u0628\u064A\u0646 \u0641\u064A \u0627\u0644\u0635\u0639\u0648\u0628\u0629. \u0644\u0627 \u062A\u064F\u0639\u062F\u0651 \u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u062F\u0644\u064A\u0644\u0627\u064B \u0642\u0627\u0637\u0639\u0627\u064B \u0625\u0630\u0627 \u0627\u062E\u062A\u0644\u0641\u062A \u0635\u0639\u0648\u0628\u0629 \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631 \u0623\u0648 \u0645\u062F\u0629 \u0627\u0644\u062F\u0631\u0627\u0633\u0629.", "Test one method on a topic. Use comparable pre/post quizzes; results are not causal proof if quiz difficulty or study time differs.")),
      h("div", { class: "grid cols-2" }, h("div", { class: "field" }, h("label", null, Lc("\u0637\u0631\u064A\u0642\u0629 \u0627\u0644\u062A\u0639\u0644\u0645", "Method")), method), h("div", { class: "field" }, h("label", null, Lc("\u0627\u0644\u0645\u0627\u062F\u0629", "Subject")), subject), h("div", { class: "field" }, h("label", null, Lc("\u0642\u0628\u0644", "Before")), before), h("div", { class: "field" }, h("label", null, Lc("\u0628\u0639\u062F", "After")), after)),
      saveExperiment,
      experiments.length ? h("div", { class: "mt" }, h("h4", null, Lc("\u0633\u062C\u0644 \u0627\u0644\u062A\u062C\u0627\u0631\u0628", "Experiment history")), experiments.slice(0, 8).map((x) => h("div", { class: "list-item" }, h("div", { class: "grow" }, h("b", null, methodName(x.method)), h("div", { class: "small muted" }, `${new Date(x.at).toLocaleDateString()} \xB7 ${x.before}% \u2192 ${x.after}%`)), h("span", { class: "chip " + (x.delta >= 0 ? "ok" : "err") }, `${x.delta > 0 ? "+" : ""}${x.delta}`)))) : h("p", { class: "small muted mt-s" }, Lc("\u0644\u0645 \u062A\u0633\u062C\u0644 \u062A\u062C\u0627\u0631\u0628 \u0628\u0639\u062F.", "No experiments recorded yet."))
    ));
  }
  async function render(root) {
    let tab = "account";
    const body = h("div");
    let busy = 0;
    root.append(pageHead(t("nav_profile"), L("\u062D\u0633\u0627\u0628\u0643 \u0648\u0645\u0644\u0641\u0643 \u0627\u0644\u062F\u0631\u0627\u0633\u064A \u0648\u062A\u0642\u0631\u064A\u0631\u0643 \u0627\u0644\u064A\u0648\u0645\u064A", "Your account, student file and daily report")), body);
    async function draw(next) {
      if (next) tab = next;
      const my = ++busy;
      body.textContent = "";
      body.append(h("div", { class: "toolbar" }, tabs([{ id: "account", label: L("\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A", "Profile") }, { id: "file", label: L("\u0645\u0644\u0641 \u0627\u0644\u0637\u0627\u0644\u0628", "Student file") }, { id: "intelligence", label: L("\u062A\u062D\u0644\u064A\u0644 \u0627\u0644\u0623\u062F\u0627\u0621 \u0627\u0644\u062F\u0631\u0627\u0633\u064A", "Study performance analysis") }, { id: "report", label: L("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645\u064A", "Daily report") }], tab, (x) => draw(x))));
      const host = h("div");
      body.append(host);
      try {
        const [A, prof] = await Promise.all([analyze(), loadProfile()]);
        if (my !== busy) return;
        if (tab === "account") accountTab(host, A, prof, draw);
        else if (tab === "file") fileTab(host, A, prof, draw);
        else if (tab === "intelligence") await intelligenceTab(host, A, prof, draw);
        else await reportTab(host, A, prof, draw);
      } catch (e) {
        console.error(e);
        host.append(h("div", { class: "banner err" }, "Error: " + (e.message || e)));
      }
    }
    await draw();
    return () => {
      busy++;
    };
  }
};
__d["js/features/help/help.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const { h, esc } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { toast, pageHead } = __r("js/components/ui.js");
  const { go } = __r("js/router.js");
  const CHAPTERS = [
    [
      "home",
      "target",
      "\u0627\u0644\u064A\u0648\u0645",
      "Today",
      "\u0634\u0627\u0634\u062A\u0643 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629: \u0645\u0647\u0627\u0645 \u0627\u0644\u064A\u0648\u0645\u060C \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062D\u0642\u0629\u060C \u0648\u0633\u0644\u0633\u0644\u0629 \u0645\u0630\u0627\u0643\u0631\u062A\u0643.",
      "Your home screen: today tasks, due reviews and your study streak."
    ],
    [
      "library",
      "library",
      "\u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0648\u0627\u0644\u0645\u0644\u0641\u0627\u062A",
      "Library & files",
      "\u0627\u0631\u0641\u0639 \u0645\u0644\u0641\u0627\u062A\u0643 (PDF/PPTX/\u0635\u0648\u0631/\u0635\u0648\u062A/\u0641\u064A\u062F\u064A\u0648) \u0648\u0627\u0641\u062A\u062D \u0643\u0644 \u0645\u0644\u0641 \u0641\u064A \u0645\u0634\u063A\u0651\u0644\u0647 \u0627\u0644\u0643\u0627\u0645\u0644 \u062F\u0627\u062E\u0644 APEX. \u0632\u0631 \u2728 \u0639\u0644\u0649 \u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0645\u0644\u0641 \u064A\u0641\u062A\u062D \u0645\u0631\u0643\u0632 \u0627\u0644\u062A\u0648\u0644\u064A\u062F: \u0634\u0631\u062D\u060C \u0634\u0631\u0627\u0626\u062D \u0643\u0627\u0645\u0644\u0629\u060C \u0628\u0637\u0627\u0642\u0627\u062A\u060C \u0623\u0633\u0626\u0644\u0629\u060C \u0635\u0648\u062A\u060C \u0635\u0648\u0631\u0629\u060C \u0641\u064A\u062F\u064A\u0648\u060C \u062A\u0631\u062C\u0645\u0629 \u0641\u064A\u062F\u064A\u0648\u060C \u062A\u0641\u0631\u064A\u063A \u0635\u0648\u062A\u060C \u0648\u062E\u0631\u064A\u0637\u0629 \u0630\u0647\u0646\u064A\u0629 \u2014 \u0648\u062A\u062E\u062A\u0627\u0631 \u0641\u064A \u0643\u0644 \u0645\u064A\u0632\u0629 \u0628\u064A\u0646 Muse \u0648Gemini\u060C \u0648\u0627\u0644\u0645\u0635\u062F\u0631 \u0647\u0648 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0636\u063A\u0648\u0637 \u0646\u0641\u0633\u0647.",
      "Upload files (PDF/PPTX/images/audio/video) and open each in its full in-app player. The \u2728 button on a file card opens the generation center: explain, full slides, flashcards, questions, audio, image, video, video translation, transcription and mind maps \u2014 choose Muse or Gemini per feature; the source is the tapped file."
    ],
    [
      "flashcards",
      "cards",
      "\u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A",
      "Review & flashcards",
      "\u0628\u0637\u0627\u0642\u0627\u062A \u0628\u062A\u0643\u0631\u0627\u0631 \u0645\u062A\u0628\u0627\u0639\u062F (FSRS): \u0631\u0627\u062C\u0639 \u0627\u0644\u0645\u0633\u062A\u062D\u0642 \u0627\u0644\u064A\u0648\u0645\u060C \u0648\u0642\u064A\u0651\u0645 \u062A\u0630\u0643\u0651\u0631\u0643 \u0628\u0635\u062F\u0642 \u062D\u062A\u0649 \u062A\u062A\u0642\u0627\u0631\u0628 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0635\u0639\u0628\u0629 \u0648\u062A\u062A\u0628\u0627\u0639\u062F \u0627\u0644\u0633\u0647\u0644\u0629.",
      "Spaced-repetition flashcards (FSRS): review what is due today and rate recall honestly so hard cards return sooner."
    ],
    [
      "mindstudio",
      "map",
      "Mind Studio \u2014 \u0627\u0644\u062E\u0631\u0627\u0626\u0637 \u0627\u0644\u0630\u0647\u0646\u064A\u0629",
      "Mind Studio",
      "\u062E\u0631\u0627\u0626\u0637\u0643 \u0623\u0648\u0644\u064B\u0627 \u062B\u0645 15 \u0642\u0627\u0644\u0628\u064B\u0627 \u064815 \u0637\u0631\u064A\u0642\u0629 \u062A\u0646\u0638\u064A\u0645 \u062A\u0644\u0642\u0627\u0626\u064A. \u0627\u0636\u063A\u0637 \u0639\u0642\u062F\u0629 \u0644\u062A\u0638\u0647\u0631 \u0623\u062F\u0648\u0627\u062A\u0647\u0627 \u0627\u0644\u062E\u0645\u0633\u0629: + \u0641\u0631\u0639 \u0645\u0628\u0627\u0634\u0631\u060C * \u0641\u0631\u0639 \u062C\u0627\u0646\u0628\u064A\u060C \u062A\u0646\u0633\u064A\u0642 \u0643\u0627\u0645\u0644\u060C \u0648\u0646\u0642\u0644. \u0648\u064A\u0645\u0643\u0646 \u062A\u0648\u0644\u064A\u062F \u062E\u0631\u064A\u0637\u0629 \u0645\u0646 \u0645\u0644\u0641\u0643 \u062D\u0633\u0628 \u0648\u0635\u0641\u0643 \u0645\u0646 \u0645\u0631\u0643\u0632 \u0627\u0644\u062A\u0648\u0644\u064A\u062F.",
      "Your maps first, then 15 templates and 15 auto-organize layouts. Tap a node for its five controls: + direct branch, * side branch, full formatting, move. Generate a map from your file by your own description in the generation center."
    ],
    [
      "anatomy",
      "user",
      "\u0627\u0644\u062A\u0634\u0631\u064A\u062D \u062B\u0644\u0627\u062B\u064A \u0627\u0644\u0623\u0628\u0639\u0627\u062F",
      "3D Anatomy",
      "\u062C\u0633\u0645 \u0643\u0627\u0645\u0644 \u0645\u0646 BodyParts3D. \u0644\u0627 \u0623\u0633\u0645\u0627\u0621 \u0642\u0628\u0644 \u0627\u0644\u0636\u063A\u0637: \u0627\u0636\u063A\u0637 \u0623\u064A \u0639\u0638\u0645\u0629 \u0623\u0648 \u062C\u0632\u0621 \u0641\u064A\u0635\u0628\u062D \u0628\u0627\u0642\u064A \u0627\u0644\u062C\u0633\u0645 \u0634\u0641\u0627\u0641\u064B\u0627 \u0648\u062A\u0638\u0647\u0631 \u062A\u0633\u0645\u064A\u0627\u062A \u0627\u0644\u062C\u0632\u0621 \u0648\u0623\u062C\u0632\u0627\u0626\u0647 \u0627\u0644\u0645\u0631\u062A\u0628\u0637\u0629 \u0645\u0644\u0648\u0651\u0646\u0629 \u0628\u062E\u0637\u0648\u0637\u0647\u0627. \u0627\u0636\u063A\u0637 \u0645\u0643\u0627\u0646\u064B\u0627 \u0641\u0627\u0631\u063A\u064B\u0627 \u0644\u0644\u0625\u0644\u063A\u0627\u0621.",
      "Full body from BodyParts3D. No names before a tap: tap a bone/part and the rest turns transparent while exactly one label \u2014 the tapped part only \u2014 appears with a leader line. Bone parts are picked one at a time from the card. Tap empty space to clear."
    ],
    [
      "lectures",
      "mic",
      "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0627\u062A",
      "Lecture recorder",
      "\u0633\u062C\u0651\u0644 \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629 \u062F\u0627\u062E\u0644 APEX \u062B\u0645 \u0641\u0631\u0651\u063A\u0647\u0627 \u0648\u062A\u0631\u062C\u0645\u0647\u0627 \u0648\u062D\u0648\u0651\u0644\u0647\u0627 \u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0623\u0633\u0626\u0644\u0629 \u0645\u0646 \u0645\u0631\u0643\u0632 \u0627\u0644\u062A\u0648\u0644\u064A\u062F.",
      "Record lectures inside APEX, then transcribe, translate and turn them into cards and questions from the generation center."
    ],
    [
      "audiolec",
      "audiolec",
      "\u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0635\u0648\u062A\u064A",
      "Audio explanation",
      "\u062D\u0648\u0651\u0644 \u0623\u064A \u0645\u0644\u0641 \u0644\u0634\u0631\u062D \u0635\u0648\u062A\u064A \u0645\u0633\u0645\u0648\u0639\u060C \u0648\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0632\u0648\u0651\u062F (Muse \u0623\u0648 Gemini) \u0644\u0643\u0644 \u062A\u0648\u0644\u064A\u062F.",
      "Turn any file into a spoken explanation; choose the provider (Muse or Gemini) per generation."
    ],
    [
      "exams",
      "exam",
      "\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0648\u0628\u0646\u0643 \u0627\u0644\u0623\u0633\u0626\u0644\u0629",
      "Exams & question bank",
      "\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0648\u0628\u0646\u0643 \u0623\u0633\u0626\u0644\u0629 \u0645\u0639 \u062A\u0648\u0647\u0651\u062C \u0627\u0644\u0625\u062C\u0627\u0628\u0629: \u0627\u0644\u0635\u062D \u0623\u062E\u0636\u0631 \u0648\u0627\u0644\u062E\u0637\u0623 \u0623\u062D\u0645\u0631\u060C \u0648\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0645\u064F\u062C\u0627\u0628\u0629 \u062A\u062A\u0648\u0647\u0651\u062C. \u0627\u0633\u062A\u0648\u0631\u062F \u0623\u0633\u0626\u0644\u0629 \u0628\u0635\u064A\u063A\u0629 APEX \u0627\u0644\u0646\u0635\u064A\u0629.",
      "Exams and a question bank with answer glow: correct green, wrong red, answered numbers glow. Import questions in the APEX text format."
    ],
    [
      "ai",
      "ai",
      "\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
      "AI assistant",
      "\u0634\u0627\u0634\u0629 \u0634\u0631\u062D \u0646\u0638\u064A\u0641\u0629 \u0643\u0627\u0645\u0644\u0629: \u0627\u0633\u0623\u0644 \u0639\u0646 \u0645\u0644\u0641\u0643 \u0648\u0627\u062E\u062A\u0631 Muse \u0623\u0648 Gemini \u0645\u0646 \u0627\u0644\u062A\u0631\u0633\u060C \u0645\u0639 \u0627\u0644\u0645\u0635\u062F\u0631 \u0648\u0627\u0644\u0635\u0648\u062A \u0648\u0627\u0644\u0645\u0631\u0641\u0642\u0627\u062A. \u0645\u0641\u0627\u062A\u064A\u062D Gemini \u062A\u0628\u0642\u0649 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0641\u0642\u0637.",
      "A clean full explanation screen: ask about your file and pick Muse or Gemini from the gear, with source, voice and attachments. Gemini keys stay on your device only."
    ],
    [
      "planner",
      "planner",
      "\u0627\u0644\u062A\u0646\u0638\u064A\u0645: \u0645\u062E\u0637\u0637 \u0648\u0645\u0647\u0627\u0645 \u0648\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0648\u0645\u0624\u0642\u062A",
      "Organize: planner, tasks, notes, timer",
      "\u0645\u0646 \xAB\u0627\u0644\u0645\u0632\u064A\u062F\xBB: \u0627\u0644\u0645\u062E\u0637\u0637 \u0648\u0627\u0644\u0645\u0647\u0627\u0645\u060C \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A\u060C \u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632\u060C \u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u0648\u0627\u0644\u0628\u062D\u062B \u2014 \u0643\u0644\u0647\u0627 \u062A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644 \u0648\u0628\u064A\u0627\u0646\u0627\u062A\u0647\u0627 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.",
      "From More: planner and tasks, notes, focus timer, statistics and search \u2014 all offline, data on your device."
    ],
    [
      "settings",
      "settings",
      "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0648\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A",
      "Settings & notifications",
      "\u0627\u0644\u0644\u063A\u0629 \u0648\u0627\u0644\u0645\u0638\u0647\u0631 \u0648\u0627\u0644\u062C\u0647\u0627\u0632 \u0648\u0627\u0644\u0623\u0647\u062F\u0627\u0641 \u0648\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0648\u0645\u0641\u062A\u0627\u062D Gemini. \u0641\u0639\u0651\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0648\u0648\u0627\u0641\u0642 \u0639\u0644\u0649 \u0625\u0630\u0646 \u0623\u0646\u062F\u0631\u0648\u064A\u062F \u062D\u062A\u0649 \u064A\u0635\u0644\u0643 \u062A\u0646\u0628\u064A\u0647 \u0639\u0646\u062F \u0631\u062F Muse \u0648\u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0645\u0642\u0641\u0648\u0644\u060C \u0648\u062C\u0631\u0651\u0628 \xAB\u0625\u0631\u0633\u0627\u0644 \u062A\u062C\u0631\u0628\u0629\xBB.",
      "Language, theme, device, goals, notifications and the Gemini key. Enable notifications and allow the Android permission so Muse replies wake the closed app; try the test notification."
    ],
    [
      "backup",
      "backup",
      "\u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u0648\u062D\u0633\u0627\u0628 Google",
      "Backup & Google account",
      "\u0635\u062F\u0651\u0631 \u0646\u0633\u062E\u0629 \u0643\u0627\u0645\u0644\u0629 \u0628\u0645\u0644\u0641 \u062A\u0645\u0644\u0643\u0647 \u0648\u0627\u0633\u062A\u0639\u062F\u0647\u0627 \u0644\u0627\u062D\u0642\u064B\u0627\u061B \u0627\u0644\u0623\u0633\u0631\u0627\u0631 \u0648\u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0644\u0627 \u062A\u062F\u062E\u0644 \u0627\u0644\u0646\u0633\u062E \u0623\u0628\u062F\u064B\u0627. \u0645\u0631\u0643\u0632 Google \u0641\u064A \u0645\u0644\u0641\u0643 \u0627\u0644\u0634\u062E\u0635\u064A \u0644\u0646\u0633\u062E \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0648\u0627\u0644\u062A\u0642\u062F\u0645 \u0648\u0627\u0644\u062A\u0642\u0648\u064A\u0645 \u0648\u0627\u0644\u0645\u0647\u0627\u0645.",
      "Export a full backup file you own and restore it later; secrets and keys never enter backups. The Google center in your profile backs up settings/progress, calendar and tasks."
    ],
    [
      "profile",
      "user",
      "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A \u0648\u0631\u0628\u0637 Muse",
      "Profile & linking Muse",
      "\u0627\u0631\u0628\u0637 Muse \u0627\u0644\u062E\u0627\u0635 \u0628\u0643 \u0645\u0646 \u0632\u0631 Muse \u062F\u0648\u0646 \u0623\u064A \u0643\u0648\u062F: \u0627\u062A\u0628\u0639 \u0627\u0644\u062F\u0644\u064A\u0644 \u062F\u0627\u062E\u0644 \u0627\u0644\u0632\u0631 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0631\u0627\u0633\u0644 \u0648\u0623\u0631\u0633\u0644 \u0645\u0644\u0641\u0627\u062A \u062D\u062A\u0649 100MB \u062F\u0627\u062E\u0644 APEX \u0648\u0627\u0644\u0631\u062F\u0648\u062F \u062A\u0635\u0644\u0643 \u062F\u0627\u062E\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642.",
      "Link your own Muse from the Muse button with no code: follow the in-button guide once, then chat and send files up to 100MB inside APEX; replies arrive in-app."
    ]
  ];
  async function render(root) {
    const ar = getLang() === "ar";
    const L = (a, e) => ar ? a : e;
    const body = h("div", { class: "grid cols-2" });
    const sec = (ic, title, ...kids) => h("div", { class: "card" }, h("div", { class: "card-title", html: icon(ic) + `<h3>${esc(title)}</h3>` }), ...kids);
    const copyBtn = (label, value) => h("button", { class: "btn ghost small", type: "button", onclick: async () => {
      try {
        await navigator.clipboard.writeText(value);
        toast(L("\u0627\u062A\u0646\u0633\u062E: ", "Copied: ") + value, "ok");
      } catch (e) {
        toast(value, "ok");
      }
    } }, L("\u0646\u0633\u062E ", "Copy ") + label);
    const openChat = () => {
      if (window.__apexMuse && window.__apexMuse.open) window.__apexMuse.open();
      else toast(L("\u0632\u0631 Muse \u0623\u0633\u0641\u0644 \u0627\u0644\u0634\u0627\u0634\u0629 \u2014 \u0627\u0636\u063A\u0637\u0647 \u0644\u0644\u0645\u0631\u0627\u0633\u0644\u0629 \u062F\u0627\u062E\u0644 APEX", "The Muse button is at the bottom \u2014 tap it to chat inside APEX"), "ok");
    };
    body.append(sec(
      "info",
      L("\u0627\u0644\u062A\u0648\u0627\u0635\u0644", "Contact"),
      h("p", { class: "small muted" }, L("\u0623\u0633\u0631\u0639 \u062A\u0648\u0627\u0635\u0644: \u0631\u0627\u0633\u0644 \u062F\u0627\u062E\u0644 APEX \u0646\u0641\u0633\u0647 \u0645\u0646 \u0632\u0631 Muse \u2014 \u0625\u0628\u0644\u0627\u063A \u0639\u0646 \u0645\u0634\u0643\u0644\u0629\u060C \u0627\u0642\u062A\u0631\u0627\u062D \u0645\u064A\u0632\u0629\u060C \u0623\u0648 \u0637\u0644\u0628 \u0645\u0633\u0627\u0639\u062F\u0629\u060C \u0648\u0627\u0644\u0631\u062F \u064A\u0635\u0644\u0643 \u062F\u0627\u062E\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0645\u0639 \u0625\u0634\u0639\u0627\u0631.", "Fastest contact: message inside APEX from the Muse button \u2014 report a problem, suggest a feature, or ask for help; the reply arrives in-app with a notification.")),
      h(
        "div",
        { class: "row wrap mt" },
        h("button", { class: "btn secondary", type: "button", onclick: openChat, html: icon("ai") + `<span>${L("\u062A\u0648\u0627\u0635\u0644 \u062F\u0627\u062E\u0644 APEX", "Contact inside APEX")}</span>` })
      ),
      h("table", { class: "t mt" }, [
        [L("\u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 (\u0628\u0648\u062A \u0627\u0644\u062A\u0648\u0627\u0635\u0644)", "Telegram (contact bot)"), "@Zolai_1_bot"],
        ["GitHub", "farissvip000-a11y"],
        [L("\u0627\u0644\u062A\u0637\u0628\u064A\u0642", "App"), "APEX 27 \u2014 farissvip000-a11y.github.io/Test"]
      ].map(([a, b]) => h("tr", null, h("td", { class: "muted" }, a), h("td", { dir: "ltr" }, b), h("td", null, copyBtn("", b))))),
      h("p", { class: "small muted mt-s" }, L("\u0639\u0646\u062F \u0627\u0644\u0625\u0628\u0644\u0627\u063A \u0639\u0646 \u0645\u0634\u0643\u0644\u0629 \u0627\u0630\u0643\u0631: \u0631\u0642\u0645 \u0627\u0644\u0625\u0635\u062F\u0627\u0631 \u0645\u0646 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A\u060C \u0646\u0648\u0639 \u0647\u0627\u062A\u0641\u0643 \u0648\u0645\u062A\u0635\u0641\u062D\u0643\u060C \u0648\u062E\u0637\u0648\u0627\u062A \u062D\u062F\u0648\u062B \u0627\u0644\u0645\u0634\u0643\u0644\u0629 \u2014 \u062D\u062A\u0649 \u062A\u064F\u0635\u0644\u062D \u0645\u0646 \u0623\u0648\u0644 \u0645\u0631\u0629.", "When reporting a problem include: the version from Settings, your phone and browser, and the steps to reproduce \u2014 so it is fixed first try."))
    ));
    const search = h("input", { type: "search", placeholder: L("\u0627\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u062F\u0644\u064A\u0644\u2026", "Search the guide\u2026"), "aria-label": L("\u0628\u062D\u062B \u0641\u064A \u062F\u0644\u064A\u0644 APEX", "Search the APEX guide") });
    const list = h("div", null);
    const paint = () => {
      const q = search.value.trim().toLowerCase();
      list.textContent = "";
      let shown = 0;
      for (const [route, ic, arT, enT, arB, enB] of CHAPTERS) {
        const title = L(arT, enT), text = L(arB, enB);
        if (q && !(title + " " + text).toLowerCase().includes(q)) continue;
        shown++;
        list.append(h(
          "div",
          { class: "card mt-s" },
          h("div", { class: "card-title", html: icon(ic) + `<h3>${esc(title)}</h3>` }),
          h("p", { class: "small" }, text),
          h("div", { class: "row wrap mt-s" }, h("button", { class: "btn ghost small", type: "button", onclick: () => go(route) }, L("\u0627\u0641\u062A\u062D \u0627\u0644\u0642\u0633\u0645", "Open section")))
        ));
      }
      if (!shown) list.append(h("p", { class: "small muted mt-s" }, L("\u0644\u0627 \u0646\u062A\u064A\u062C\u0629 \u2014 \u062C\u0631\u0651\u0628 \u0643\u0644\u0645\u0629 \u0623\u062E\u0631\u0649 \u0623\u0648 \u0631\u0627\u0633\u0644\u0646\u0627 \u0645\u0646 \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0641\u0648\u0642.", "No result \u2014 try another word or contact us above.")));
    };
    search.addEventListener("input", paint);
    body.append(sec(
      "book",
      L("\u062F\u0644\u064A\u0644 APEX", "APEX guide"),
      h("p", { class: "small muted" }, L("\u062F\u0644\u064A\u0644 \u0645\u0646\u0638\u0645 \u0628\u0641\u0635\u0648\u0644 \u0623\u0642\u0633\u0627\u0645 \u0627\u0644\u062A\u0637\u0628\u064A\u0642\u061B \u0643\u0644 \u0641\u0635\u0644 \u064A\u0634\u0631\u062D \u0627\u0644\u0642\u0633\u0645 \u0648\u064A\u0631\u0628\u0637\u0643 \u0628\u0647 \u0645\u0628\u0627\u0634\u0631\u0629 \u062F\u0648\u0646 \u062A\u0643\u0631\u0627\u0631 \u0648\u0638\u0627\u0626\u0641\u0647.", "An organized guide by app section; each chapter explains the section and links straight to it.")),
      h("div", { class: "field mt-s" }, search),
      list
    ));
    paint();
    root.append(pageHead(L("\u0645\u0633\u0627\u0639\u062F\u0629", "Help"), L("\u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0648\u062F\u0644\u064A\u0644 APEX \u0627\u0644\u0645\u0646\u0638\u0645", "Contact and the organized APEX guide")), body);
  }
};
