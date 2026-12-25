__d["js/features/ai/assistant.js"] = function(exports) {
  "use strict";
  const keyLinkNode = (url) => h("a", { href: "https://" + url, target: "_blank", rel: "noopener noreferrer", class: "keylink" }, url);
  Object.defineProperty(exports, "modelRegistry", { enumerable: true, get: () => modelRegistry });
  Object.defineProperty(exports, "registerModelAdapter", { enumerable: true, get: () => registerModelAdapter });
  Object.defineProperty(exports, "hasModel", { enumerable: true, get: () => hasModel });
  Object.defineProperty(exports, "keyTerms", { enumerable: true, get: () => keyTerms });
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, esc, apexSrcOptions } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { emptyState, pageHead, toast, modal } = __r("js/components/ui.js");
  const { newSchedule } = __r("js/services/srs.js");
  const { go } = __r("js/router.js");
  const repo = __r("js/services/repo.js");
  const { GEMINI_NOTE, PROVIDERS, getProvider, setProvider, providerLabel, museName: museName2, getFeatureProvider, setFeatureProvider, featureCreds, getKey, setKey, clearKey, keyStorageState, getModel, setModel, buildQuestionsPrompt, buildCardsPrompt, callModel, parseQuestions, parseCards, extractPdfText, pageRangeFrom, AiError, listPuterModels, CHAT_SYSTEM, buildChatPrompt, budgetFor, PROF_MODES, PROF_STYLES, buildProfessorSystem, memorySummary, isLectureRequest, geminiPing, keyStatus, ensureChatStyles } = __r("js/services/ai-generate.js");
  const modelRegistry = { adapters: [], active: null };
  function registerModelAdapter(adapter) {
    modelRegistry.adapters.push(adapter);
    if (!modelRegistry.active) modelRegistry.active = adapter;
  }
  const hasModel = () => !!modelRegistry.active;
  const STOP = new Set("the a an and or of to in on for with is are was were be by as at from this that it its into than then which who what when where how not no yes can will should may also such these those their there they we you your our \u0648 \u0641\u064A \u0645\u0646 \u0639\u0644\u0649 \u0625\u0644\u0649 \u0639\u0646 \u0645\u0639 \u0647\u0630\u0627 \u0647\u0630\u0647 \u0630\u0644\u0643 \u0627\u0644\u062A\u064A \u0627\u0644\u0630\u064A \u0623\u0646 \u0625\u0646 \u0623\u0648 \u0644\u0627 \u0645\u0627 \u0647\u0648 \u0647\u064A \u0643\u0627\u0646 \u0643\u0627\u0646\u062A \u064A\u0643\u0648\u0646 \u062A\u0645 \u0643\u0644 \u0628\u064A\u0646 \u062B\u0645 \u0642\u062F \u0644\u0645 \u0644\u0646 \u0643\u0645\u0627 \u0623\u064A \u0625\u0630\u0627 \u062D\u062A\u0649 \u0639\u0646\u062F \u0647\u0646\u0627\u0643".split(/\s+/));
  function keyTerms(text, n = 15) {
    const counts = /* @__PURE__ */ new Map();
    for (const w of String(text || "").toLowerCase().normalize("NFKC").split(/[^\p{L}\p{N}]+/u)) {
      if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) continue;
      counts.set(w, (counts.get(w) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([term, count]) => ({ term, count }));
  }
  async function lightDocs() {
    const kinds = ["txt", "docx", "pptx", "pdf"];
    try {
      const idb = await db.openDB();
      return await new Promise((resolve) => {
        const out = [];
        const req = idb.transaction("documents", "readonly").objectStore("documents").openCursor();
        req.onsuccess = () => {
          const c = req.result;
          if (!c) return resolve(out);
          const d = c.value || {};
          if (kinds.includes(d.kind)) out.push({ id: d.id, name: d.name, kind: d.kind, blobId: d.blobId, subjectId: d.subjectId, folderId: d.folderId, hasText: !!(d.textCache && d.textCache.trim().length > 0) });
          c.continue();
        };
        req.onerror = () => resolve(out);
      });
    } catch (e) {
      return [];
    }
  }
  async function docTextOf(light) {
    if (!light) return "";
    if (light.textCache) return light.textCache;
    const full = await db.get("documents", light.id).catch(() => null);
    return full && full.textCache || "";
  }
  async function render(root) {
    const allDocs = [];
    const decks = [];
    const docsReady = lightDocs().then((list) => {
      allDocs.push(...list);
      return list;
    }).catch(() => []);
    db.getAll("decks").then((d) => decks.push(...d)).catch(() => {
    });
    const body = h("div", { class: "grid" });
    const arR = (document.documentElement.lang || "ar") !== "en";
    const stage = h("div");
    root.append(stage);
    const nav = { chat: async (o) => {
      stage.textContent = "";
      stage.append(h("div", { class: "axh-note" }, arR ? "\u062C\u0627\u0631\u064D \u062A\u062C\u0647\u064A\u0632 \u0645\u0644\u0641\u0627\u062A\u0643\u2026" : "Preparing your files\u2026"));
      await docsReady;
      stage.textContent = "";
      stage.append(askCard(allDocs, o || {}, showHome));
    } };
    const more = h("details", { class: "axh-more" }, h("summary", null, arR ? "\u0623\u062F\u0648\u0627\u062A \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0627\u0644\u0625\u0636\u0627\u0641\u064A\u0629" : "More AI tools"), h("div", { class: "mt" }, h("div", { class: "banner mb" }, t("ai_no_model")), body));
    const studioCard = h(
      "div",
      { class: "card", "data-ppt-studio-entry": "1" },
      h("div", { class: "card-title", html: icon("ai") + `<h3>${arR ? "PPT Studio \u2014 \u0625\u0646\u0634\u0627\u0621 \u0648\u062A\u062D\u0631\u064A\u0631 \u0627\u0644\u0639\u0631\u0648\u0636" : "PPT Studio \u2014 create & edit decks"}</h3>` }),
      h("p", { class: "muted small mb" }, arR ? "\u0623\u0646\u0634\u0626 \u0639\u0631\u0636\u0627\u064B \u0645\u0646 \u0645\u0648\u0636\u0648\u0639 \u0623\u0648 \u0645\u0644\u0641\u060C \u062D\u0631\u0651\u0631 \u0643\u0644 \u0634\u0631\u064A\u062D\u0629 (\u0639\u0646\u0648\u0627\u0646 \u0648\u0646\u0635 \u0648\u062E\u0637)\u060C \u0648\u0627\u062D\u0641\u0638 \u0648\u0635\u062F\u0651\u0631 PPTX \u2014 \u0643\u0644\u0647 \u0645\u0646 \u0645\u0643\u0627\u0646 \u0648\u0627\u062D\u062F." : "Create a deck from a topic or file, edit every slide (title, body, font), save and export PPTX \u2014 all in one place."),
      h(
        "div",
        { class: "row gap-s wrap" },
        h("button", { class: "btn", type: "button", onclick: () => __r("js/features/ai/ai-actions.js").openPptStudio({ mode: "create" }) }, arR ? "\u0625\u0646\u0634\u0627\u0621 \u0639\u0631\u0636 \u062C\u062F\u064A\u062F" : "Create new deck"),
        h("button", { class: "btn secondary", type: "button", onclick: () => __r("js/features/ai/ai-actions.js").openPptStudio({ mode: "open" }) }, arR ? "\u0641\u062A\u062D \u0645\u062D\u0641\u0648\u0638 / \u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062A\u062D\u0631\u064A\u0631" : "Open saved / continue editing")
      )
    );
    function showHome() {
      stage.textContent = "";
      stage.append(h("div", { class: "axh" }, aiHome(allDocs, nav), studioCard, more));
    }
    nav.chat({});
    docsReady.then(() => {
      body.prepend(generatorCard(allDocs));
      paintKeywords();
    });
    const isAr = (document.documentElement.lang || "ar") !== "en";
    const kwHost = h("div");
    body.append(kwHost);
    function paintKeywords() {
      const docs = allDocs.filter((d) => d.hasText);
      kwHost.append(h(
        "div",
        { class: "card" },
        h("div", { class: "card-title", html: icon("ai") + `<h3>${t("ai_offline_tools")}</h3>` }),
        h("h3", { class: "small" }, t("ai_keywords")),
        h("p", { class: "muted small mb" }, t("ai_keywords_desc")),
        docs.length === 0 ? emptyState(t("ai_no_text"), "empty-library") : (() => {
          const sel = h("select", null, docs.map((d) => h("option", { value: d.id }, d.name)));
          const res = h("div", { class: "mt" });
          const run = async () => {
            const d = docs.find((x) => x.id === sel.value);
            res.textContent = "";
            const terms = keyTerms(await docTextOf(d));
            if (!terms.length) return res.append(h("p", { class: "muted" }, t("ai_no_text")));
            res.append(
              h("div", { class: "row wrap gap-s mb" }, terms.map((x) => h("span", { class: "chip" }, `${x.term} \xB7 ${x.count}`))),
              h("button", { class: "btn secondary", onclick: () => makeCards(d, terms), html: icon("cards") + `<span>${t("ai_make_cards")}</span>` })
            );
          };
          return h("div", null, h("div", { class: "row wrap" }, h("div", { class: "grow" }, sel), h("button", { class: "btn", onclick: run, html: icon("search") + `<span>${t("ai_run")}</span>` })), res);
        })()
      ));
    }
    body.append(h("div", { class: "card" }, h("div", { class: "card-title", html: icon("settings") + `<h3>${t("ai_model_status")}</h3>` }), h("p", null, hasModel() ? modelRegistry.active.name : t("ai_model_none"))));
    async function makeCards(doc, terms) {
      let deck = decks.find((d) => d.name === doc.name && !d.parentId);
      if (!deck) deck = await db.create("decks", { name: doc.name, parentId: null }, "deck");
      const now = Date.now();
      for (const x of terms.slice(0, 10)) {
        await db.create("cards", { deckId: deck.id, noteId: db.uid("note"), guid: db.uid("g").slice(2), ord: 0, type: "basic", fields: { front: `<b>${esc(x.term)}</b>`, back: `<i>${t("ai_cards_hint")}</i>` }, tags: ["ai-generated"], ...newSchedule(now) }, "card");
      }
      toast(t("ai_cards_made", { n: Math.min(10, terms.length), d: doc.name }), "ok");
      go("flashcards/deck/" + deck.id);
    }
  }
  function aiKeyBox1(A) {
    const ar = (document.documentElement.lang || "ar") !== "en";
    const m = (a, e) => ar ? a : e;
    const sel = h("select", { onchange: () => {
      A.setProvider(sel.value);
      sync();
    } }, Object.entries(A.PROVIDERS).filter(([k, pr]) => k === "muse" || k === "gemini" || !pr.noKey).map(([k, pr]) => h("option", { value: k, selected: k === A.getProvider() }, A.providerLabel ? A.providerLabel(k) : pr.label)));
    const remember = h("input", { type: "checkbox", checked: true, onchange: () => A.setKey(key.value, sel.value, { remember: remember.checked }) });
    const key = h("input", { type: "password", dir: "ltr", autocomplete: "off", oninput: () => A.setKey(key.value, sel.value, { remember: remember.checked }) });
    const dl = h("datalist", { id: "apex-models-" + Math.random().toString(36).slice(2, 7) });
    const mdl = h("input", { type: "text", dir: "ltr", list: dl.id, oninput: () => A.setModel(mdl.value, sel.value) });
    const note = h("div", { class: "small muted mt-s" });
    const keyPolicy = h(
      "div",
      { class: "small muted mt-s" },
      h("label", { class: "row gap-s" }, remember, h("span", null, m("\u062D\u0641\u0638 \u0645\u0641\u062A\u0627\u062D\u064A \u0645\u062D\u0644\u064A\u064B\u0627 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645", "Save my key locally on this device only when used"))),
      h("p", { class: "mt-s" }, m("\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0641\u062A\u0627\u062D \u0627\u0641\u062A\u0631\u0627\u0636\u064A \u0623\u0648 \u0645\u0636\u0645\u0651\u0646 \u0645\u0646 \u0639\u0646\u062F\u0646\u0627. \u0625\u0646 \u0623\u0644\u063A\u064A\u062A \u0627\u0644\u062E\u064A\u0627\u0631 \u064A\u0628\u0642\u0649 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0641\u064A \u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0642\u0637. localStorage \u0644\u064A\u0633 \u062A\u0634\u0641\u064A\u0631\u064B\u0627 \u0642\u0648\u064A\u064B\u0627\u061B \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u0633\u062A\u0628\u0639\u062F \u0645\u0646 \u0627\u0644\u0646\u0633\u062E \u0648\u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0648\u0627\u0644\u0633\u062C\u0644\u0627\u062A \u0648\u0627\u0644\u0645\u0647\u0627\u0645.", "There is no default or embedded key from us. If unchecked, the key stays in session memory only. localStorage is not strong encryption; the key is excluded from backups, export, logs and tasks.")),
      h("button", { class: "btn ghost small mt-s", type: "button", onclick: () => {
        if (A.clearKey) A.clearKey(sel.value);
        else A.setKey("", sel.value, { remember: false });
        key.value = "";
        remember.checked = true;
        sync();
      } }, m("\u0645\u0633\u062D \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u062D\u0627\u0644\u064A \u0627\u0644\u0622\u0646", "Clear current key now"))
    );
    function sync() {
      const pr = A.PROVIDERS[sel.value];
      key.value = A.getKey(sel.value);
      key.placeholder = pr.keyHint || "";
      mdl.value = A.getModel(sel.value);
      dl.textContent = "";
      pr.models.forEach((mm) => dl.append(h("option", { value: mm.id }, mm.label)));
      mdl.placeholder = m("\u0627\u0633\u0645 \u0627\u0644\u0646\u0645\u0648\u0630\u062C", "Model name");
      key.hidden = mdl.hidden = !!pr.noKey;
      keyPolicy.hidden = !!pr.noKey;
      remember.checked = !A.keyStorageState || A.keyStorageState(sel.value) !== "session";
      note.textContent = sel.value === "muse" ? m("\u064A\u0646\u0641\u0651\u0630\u0647\u0627 Muse \u062D\u0642\u0643 \u062F\u0627\u062E\u0644 APEX \u2014 \u0628\u0644\u0627 \u0645\u0641\u062A\u0627\u062D Gemini\u060C \u0648\u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u062D\u0641\u0648\u0638.", "Your own Muse runs this inside APEX \u2014 no Gemini key, choice saved.") : pr.noKey ? m("\u0647\u0630\u0627 \u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0645\u062C\u0627\u0646\u064A \u0648\u0644\u0627 \u064A\u062D\u062A\u0627\u062C \u0645\u0641\u062A\u0627\u062D\u0627\u064B.", "This provider is free and needs no key.") : m("\u0623\u062F\u062E\u0644 \u0645\u0641\u062A\u0627\u062D\u0643 \u0623\u0646\u062A \u0641\u0642\u0637. \u0644\u0644\u062D\u0635\u0648\u0644 \u0639\u0644\u064A\u0647: ", "Enter your own key only. Get one at: ") + (sel.value === "gemini" ? " \xB7 " + m(GEMINI_NOTE.ar, GEMINI_NOTE.en) : "");
      if (!pr.noKey && pr.keyUrl) note.append(" ", keyLinkNode(pr.keyUrl));
    }
    sync();
    return h("details", { class: "mb", open: !A.PROVIDERS[A.getProvider()].noKey && !A.getKey() ? true : false }, h("summary", { style: { cursor: "pointer" } }, m("\u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0648\u0645\u0641\u062A\u0627\u062D API", "Provider & API key")), h("div", { class: "grid cols-3 mt-s" }, sel, key, mdl, dl), note, keyPolicy, h("div", { class: "mt-s" }, h("button", { class: "btn ghost small", type: "button", onclick: () => {
      if (!window.confirm(m("\u0633\u064A\u064F\u062D\u0630\u0641 \u0643\u0644 \u0645\u0641\u062A\u0627\u062D \u0645\u062D\u0641\u0648\u0638 \u0628\u0645\u0627 \u0641\u064A\u0647 Gemini. \u0645\u062A\u0627\u0628\u0639\u0629\u061F", "Delete every saved key including Gemini? Continue?"))) return;
      Object.keys(A.PROVIDERS).forEach((k) => {
        if (A.clearKey) A.clearKey(k);
        else A.setKey("", k, { remember: false });
      });
      try {
        localStorage.removeItem("fariss_ai_key");
      } catch (e) {
      }
      sync();
    } }, m("\u0645\u0633\u062D \u0643\u0644 \u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0628\u0645\u0627 \u0641\u064A\u0647\u0627 Gemini", "Clear all keys including Gemini"))));
  }
  const PROF_KEY = "prof:memory";
  const profEmpty = () => ({ name: "", level: "", goals: "", style: "sudani", mode: "lecture", lastDoc: null, lastPage: null, weak: [], strong: [], sessions: [], updated: 0 });
  async function profLoad() {
    const m = await db.kvGet("stats", PROF_KEY, null);
    return Object.assign(profEmpty(), m || {});
  }
  async function profSave(m) {
    m.updated = Date.now();
    await db.kvSet("stats", PROF_KEY, m);
  }
  async function profDelete() {
    await db.remove("stats", PROF_KEY);
  }
  window.APEX_PROF = { system: async () => {
    const m = await profLoad();
    return buildProfessorSystem({ mode: m.mode, style: m.style, memory: m }) + await __r("js/services/agent.js").assistantContext({ actions: false });
  }, load: profLoad, modes: PROF_MODES, styles: PROF_STYLES, setPrefs: async (p) => {
    const m = await profLoad();
    Object.assign(m, p);
    await profSave(m);
  } };
  const lsg = (k, d = "") => {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  };
  const lss = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (e) {
    }
  };
  const CHAT_IDX = "aichat:index";
  const chatList = async () => await db.kvGet("stats", CHAT_IDX, []) || [];
  const chatGet = (id) => db.kvGet("stats", "aichat:" + id, null);
  async function chatPut(c) {
    c.updated = Date.now();
    await db.kvSet("stats", "aichat:" + c.id, c);
    const idx = (await chatList()).filter((x) => x.id !== c.id);
    idx.unshift({ id: c.id, title: c.title, kind: c.kind, updated: c.updated, docName: c.docName || null, n: (c.messages || []).length });
    for (const old of idx.slice(60)) await db.remove("stats", "aichat:" + old.id).catch(() => {
    });
    await db.kvSet("stats", CHAT_IDX, idx.slice(0, 60));
  }
  async function chatDel(id) {
    await db.remove("stats", "aichat:" + id).catch(() => {
    });
    await db.kvSet("stats", CHAT_IDX, (await chatList()).filter((x) => x.id !== id));
  }
  async function chatDelAll() {
    for (const x of await chatList()) await db.remove("stats", "aichat:" + x.id).catch(() => {
    });
    await db.kvSet("stats", CHAT_IDX, []);
  }
  const keepHistory = () => lsg("apex_ai_keep_history", "1") !== "0";
  async function noteFromTurns(title, msgs, doc) {
    const body = (doc ? `<h3>${esc(doc.name || doc.docName || "")}</h3>` : "") + msgs.map((x) => `<p><b>${esc(x.role === "user" ? t("ai_you") : t("ai_tutor"))}:</b></p><div>${esc(x.text).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>")}</div>`).join("");
    const docRec = doc && (doc.docId || doc.id) ? await db.get("documents", doc.docId || doc.id).catch(() => null) : null;
    const n = await db.create("notes", { title, body, subjectId: (docRec == null ? void 0 : docRec.subjectId) || null, tags: ["ai-chat"], favorite: 0, documentId: null, updated: Date.now() }, "note");
    await db.create("documents", { name: title, kind: "note", noteId: n.id, subjectId: (docRec == null ? void 0 : docRec.subjectId) || null, folderId: (docRec == null ? void 0 : docRec.folderId) || null, size: 0, favorite: 0, lastOpened: 0, progress: 0 }, "doc");
  }
  window.APEX_SAVE_VOICE = async ({ turns, doc, dur, mode, auto }) => {
    const msgs = (turns || []).filter((x) => x.who === "u" || x.who === "a").map((x) => ({ role: x.who === "u" ? "user" : "ai", text: x.text }));
    if (!msgs.length) return null;
    const first = msgs.find((x) => x.role === "user");
    if (auto) {
      if (!keepHistory()) return null;
      const c = { id: db.uid("chat"), kind: "voice", title: (doc && doc.name ? doc.name + " \u2014 " : "") + (first ? first.text.replace(/\s+/g, " ").slice(0, 48) : getLang() !== "en" ? "\u0645\u062D\u0627\u062F\u062B\u0629 \u0635\u0648\u062A\u064A\u0629" : "Voice chat"), docId: doc ? doc.docId : null, docName: doc ? doc.name : null, page: doc ? doc.page : null, mode, dur, messages: msgs };
      await chatPut(c);
      try {
        const p = await profLoad();
        profNote(p, { question: first ? first.text : "", docName: doc ? doc.name : null, page: doc ? doc.page : null, mode: mode || "lecture" });
        await profSave(p);
      } catch (e) {
      }
      return c.id;
    }
    await noteFromTurns(`${t("ai_chat_title")}${doc && doc.name ? " \u2014 " + doc.name : ""}`.slice(0, 120), msgs, doc);
    toast(t("ai_chat_saved"), "ok");
    return true;
  };
  function openAiSettings() {
    const ar = getLang() !== "en";
    const m = (a, e) => ar ? a : e;
    const sec = (title, ...kids) => h("div", { class: "axs-sec" }, h("h4", null, title), ...kids);
    const fld = (label, el, hint) => h("div", { class: "field" }, h("label", null, label), el, hint ? h("div", { class: "small muted mt-s" }, hint) : null);
    const tog = (label, key, def, hint) => {
      const cb = h("input", { type: "checkbox", checked: lsg(key, def) === "1", onchange: () => lss(key, cb.checked ? "1" : "0") });
      return h("label", { class: "row gap-s", style: { minHeight: "44px", alignItems: "center" } }, cb, h("span", null, label), hint ? h("small", { class: "muted" }, " \u2014 " + hint) : null);
    };
    const provBox = aiKeyBox1({ PROVIDERS, getProvider, setProvider, providerLabel, getKey, setKey, clearKey, keyStorageState, getModel, setModel, geminiPing });
    provBox.open = true;
    const pingOut = h("div", { class: "small mt-s", dir: "auto", role: "status" });
    const pingBtn = h("button", { class: "btn ghost sm", type: "button", onclick: async () => {
      pingOut.textContent = m("\u062C\u0627\u0631\u064A \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631...", "Testing...");
      try {
        const r = await geminiPing({ apiKey: getKey("gemini"), model: getModel("gemini") });
        pingOut.textContent = (r.ok ? m("\u2714 \u0631\u062F \u062C\u064A\u0645\u0646\u064A", "\u2714 Gemini replied") : m("\u2716 \u0641\u0634\u0644 \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631", "\u2716 Test failed")) + ` (${r.ms} ms): ` + String(r.text).slice(0, 500);
      } catch (e) {
        pingOut.textContent = "\u2716 " + (e.message || e);
      }
    } }, m("\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D", "Test key"));
    const voiceSel = h("select", null, (window.APEX_VOICES || [["Kore", "Kore"]]).map((v) => h("option", { value: v[0], selected: v[0] === (lsg("apex_tts_voice") || "Kore") }, v[1])));
    voiceSel.addEventListener("change", () => lss("apex_tts_voice", voiceSel.value));
    const rate = h("input", { type: "range", min: 0.75, max: 1.5, step: 0.05, value: Number(lsg("apex_tts_rate")) || 1, oninput: () => {
      lss("apex_tts_rate", rate.value);
      rv.textContent = "\xD7" + Number(rate.value).toFixed(2);
    } });
    const rv = h("span", { class: "small muted" }, "\xD7" + (Number(lsg("apex_tts_rate")) || 1).toFixed(2));
    const styleSel = h("select", null, Object.entries(PROF_STYLES).map(([k, v]) => h("option", { value: k }, ar ? v.ar : v.en)));
    const modeSel = h("select", null, Object.entries(PROF_MODES).map(([k, v]) => h("option", { value: k }, ar ? v.ar : v.en)));
    profLoad().then((mm) => {
      styleSel.value = mm.style || "sudani";
      modeSel.value = mm.mode || "lecture";
    }).catch(() => {
    });
    styleSel.addEventListener("change", () => window.APEX_PROF.setPrefs({ style: styleSel.value }));
    modeSel.addEventListener("change", () => window.APEX_PROF.setPrefs({ mode: modeSel.value }));
    const body = h(
      "div",
      { style: { maxHeight: "68vh", overflowY: "auto" } },
      sec(m("\u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0648\u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0648\u0645\u0641\u062A\u0627\u062D API", "Provider, model and API key"), provBox, h("div", { class: "row gap-s mt-s" }, pingBtn), pingOut),
      sec(
        m("\u0627\u062E\u062A\u064A\u0627\u0631 \u0643\u0644 \u0645\u064A\u0632\u0629: Gemini \u0623\u0648 " + museName2() + " (Muse) \u2014 \u0645\u062D\u0641\u0648\u0638", "Per-feature choice: Gemini or your Muse \u2014 saved"),
        ...[["chat", "\u062F\u0631\u062F\u0634\u0629 \u0627\u0644\u0630\u0643\u0627\u0621 \u0648\u0634\u0631\u062D \u0627\u0644\u0645\u0644\u0641\u0627\u062A"], ["cards-questions", "\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646"], ["ppt", "PPT Studio"], ["file-chat", "\u0627\u0633\u0623\u0644 \u0639\u0646 \u0645\u0644\u0641"], ["explain", "\u0634\u0631\u062D \u0635\u0641\u062D\u0629/\u0634\u0631\u064A\u062D\u0629"], ["generate", "\u062A\u0648\u0644\u064A\u062F \u0645\u0646 \u0645\u0635\u062F\u0631"], ["audio-lecture", "\u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0635\u0648\u062A\u064A (\u0627\u0644\u0646\u0635 \u0648\u0627\u0644\u0623\u0633\u0626\u0644\u0629)"], ["tts", "\u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0628\u0635\u0648\u062A"], ["live-voice", "\u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629"], ["transcribe", "\u062A\u0641\u0631\u064A\u063A \u0627\u0644\u0635\u0648\u062A \u0648\u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0627\u062A"], ["video-translate", "\u0645\u062A\u0631\u062C\u0645 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0648\u0627\u0644\u062A\u0631\u062C\u0645\u0629 \u0627\u0644\u0645\u0635\u0627\u062D\u0628\u0629"], ["ocr", "\u062A\u062F\u0642\u064A\u0642 OCR"], ["plan", "\u062E\u0637\u0629 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629"], ["anatomy-term", "\u062A\u0631\u062C\u0645\u0629 \u0645\u0635\u0637\u0644\u062D \u0627\u0644\u062A\u0634\u0631\u064A\u062D"], ["study-report", "\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u062F\u0631\u0627\u0633\u0629"]].map(([f, label]) => {
          const selF = h(
            "select",
            { onchange: () => setFeatureProvider(f, selF.value) },
            h("option", { value: "gemini", selected: getFeatureProvider(f) === "gemini" }, "Google Gemini (\u0628\u0645\u0641\u062A\u0627\u062D\u0643)"),
            h("option", { value: "muse", selected: getFeatureProvider(f) === "muse" }, museName2() + " (Muse) \u2014 \u0628\u0644\u0627 \u0645\u0641\u062A\u0627\u062D Gemini")
          );
          return fld(m(label, label), selF);
        }),
        h("p", { class: "small muted" }, m("\u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 \u0648\u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0628\u0635\u0648\u062A \u0639\u0628\u0631 Muse \u062A\u0643\u0648\u0646 \u0628\u0631\u0633\u0627\u0626\u0644 \u0635\u0648\u062A\u064A\u0629 \u062F\u0627\u062E\u0644 APEX (\u0644\u064A\u0633\u062A \u0628\u062B\u064B\u0627 \u0645\u0628\u0627\u0634\u0631\u064B\u0627 \u0645\u062B\u0644 Gemini Live).", "Live voice and read-aloud via Muse use voice messages inside APEX (not a live stream like Gemini Live)."))
      ),
      sec(
        m("\u0627\u0644\u0635\u0648\u062A \u0648\u0627\u0644\u0644\u063A\u0629", "Voice and language"),
        fld(m("\u0635\u0648\u062A \u0627\u0644\u062F\u0643\u062A\u0648\u0631 (\u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 \u0648\u0627\u0644\u0642\u0631\u0627\u0621\u0629)", "Doctor voice (live chat and read-aloud)"), voiceSel, m("\u0647\u0630\u0647 \u0623\u0635\u0648\u0627\u062A Gemini \u0627\u0644\u0645\u062A\u0627\u062D\u0629 \u0641\u0639\u0644\u0627\u064B. \u0627\u0644\u062A\u063A\u064A\u064A\u0631 \u064A\u064F\u0637\u0628\u064E\u0651\u0642 \u0639\u0646\u062F \u0628\u062F\u0621 \u0645\u062D\u0627\u062F\u062B\u0629 \u062C\u062F\u064A\u062F\u0629.", "These are the Gemini voices actually available. Changes apply to the next conversation.")),
        fld(m("\u0627\u0644\u0644\u063A\u0629 \u0648\u0627\u0644\u0644\u0647\u062C\u0629", "Language and dialect"), styleSel, m("\u0627\u0644\u062F\u0643\u062A\u0648\u0631 \u064A\u0628\u062F\u0651\u0644 \u0628\u064A\u0646 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0648\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u062D\u0633\u0628 \u0643\u0644\u0627\u0645\u0643\u060C \u0648\u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0627\u0644\u0637\u0628\u064A\u0629 \u062A\u0628\u0642\u0649 \u0628\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629.", "The doctor follows the language you speak; medical terms stay in English.")),
        fld(m("\u0633\u0631\u0639\u0629 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0628\u0635\u0648\u062A (\u0632\u0631 \xAB\u0627\u0642\u0631\u0623 \u0628\u0635\u0648\u062A\xBB \u0641\u0642\u0637)", "Read-aloud speed (the \u201CRead aloud\u201D button only)"), h("div", { class: "row gap-s" }, rate, rv), m("\u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 \u0645\u0646 Google \u0644\u0627 \u062A\u062F\u0639\u0645 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0633\u0631\u0639\u0629\u061B \u0627\u0637\u0644\u0628 \u0645\u0646 \u0627\u0644\u062F\u0643\u062A\u0648\u0631 \xAB\u062A\u0643\u0644\u0645 \u0628\u0628\u0637\u0621\xBB.", "Google\u2019s live API has no speed control; ask the doctor to \u201Cspeak slowly\u201D."))
      ),
      sec(
        m("\u0634\u062E\u0635\u064A\u0629 \u0627\u0644\u062F\u0643\u062A\u0648\u0631 \u0648\u062A\u0641\u0636\u064A\u0644\u0627\u062A \u0627\u0644\u0634\u0631\u062D", "Doctor persona and explanation"),
        fld(m("\u0648\u0636\u0639 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A", "Default study mode"), modeSel),
        fld(m("\u0627\u0633\u0645 \u0627\u0644\u062F\u0643\u062A\u0648\u0631", "Doctor name"), (function() {
          var ns = h("select", { onchange: () => {
            try {
              localStorage.setItem("apex_ai_name", ns.value);
            } catch (e) {
            }
          } }, ["", "\u0627\u0628\u0646 \u0633\u064A\u0646\u0627", "\u0627\u0644\u062E\u0648\u0627\u0631\u0632\u0645\u064A", "\u0627\u0644\u0631\u0627\u0632\u064A", "\u0627\u0628\u0646 \u0627\u0644\u0647\u064A\u062B\u0645", "\u0627\u0644\u0628\u064A\u0631\u0648\u0646\u064A", "\u0627\u0628\u0646 \u0627\u0644\u0646\u0641\u064A\u0633"].map((n) => h("option", { value: n }, n || m("\u0627\u0644\u062F\u0643\u062A\u0648\u0631 (\u0627\u0641\u062A\u0631\u0627\u0636\u064A)", "The Doctor (default)"))));
          try {
            ns.value = localStorage.getItem("apex_ai_name") || "";
          } catch (e) {
          }
          return ns;
        })(), m("\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0633\u0645 \u0645\u0646 \u0639\u0644\u0645\u0627\u0621 \u0627\u0644\u0645\u0633\u0644\u0645\u064A\u0646\u060C \u064A\u064F\u0633\u062A\u062E\u062F\u0645 \u0639\u0646\u062F \u0633\u0624\u0627\u0644\u0647 \u0639\u0646 \u0627\u0633\u0645\u0647.", "Pick a name from Muslim scholars; used when asked who it is.")),
        fld(m("\u0639\u0646 \u0646\u0641\u0633\u0643", "About you"), (function() {
          var pt = h("textarea", { rows: 4, oninput: () => {
            try {
              localStorage.setItem("apex_ai_profile", pt.value.slice(0, 1500));
            } catch (e) {
            }
          } });
          try {
            pt.value = localStorage.getItem("apex_ai_profile") || "";
          } catch (e) {
          }
          return pt;
        })(), m("\u0627\u0633\u0645\u0643\u060C \u062A\u062E\u0635\u0635\u0643\u060C \u0645\u0627 \u062A\u062D\u0628 \u0648\u0645\u0627 \u062A\u0643\u0631\u0647\u060C \u0648\u0637\u0631\u064A\u0642\u062A\u0643 \u0641\u064A \u0627\u0644\u062F\u0631\u0627\u0633\u0629. \u064A\u064F\u062D\u0641\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0641\u0642\u0637 \u0648\u064A\u064F\u0631\u0633\u0644 \u0645\u0639 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0644\u062A\u062E\u0635\u064A\u0635 \u0627\u0644\u0634\u0631\u062D.", "Your name, field, likes, dislikes and study habits. Stored on this device only and sent with questions to personalise explanations.")),
        tog(m("\u0625\u0638\u0647\u0627\u0631 \u0646\u0635 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629", "Show live transcript in voice chat"), "apex_live_text", "1"),
        tog(m("\u0627\u0644\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u0644\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0646\u0635\u064A\u0629", "Web search for text chat"), "apex_ai_web", "0", m("\u064A\u0633\u062A\u062E\u062F\u0645 Google Search \u0639\u0628\u0631 \u0645\u0641\u062A\u0627\u062D\u0643 \u0648\u064A\u0639\u0631\u0636 \u0627\u0644\u0645\u0635\u0627\u062F\u0631 \u062A\u062D\u062A \u0627\u0644\u0631\u062F. \u0627\u0644\u0635\u0648\u062A \u0644\u0627 \u064A\u0633\u062A\u062E\u062F\u0645\u0647.", "Uses Google Search with your key and lists sources under the reply. Not used for voice.")),
        tog(m("\u0627\u0644\u0633\u0645\u0627\u062D \u0644\u0644\u062F\u0643\u062A\u0648\u0631 \u0628\u062A\u0642\u0644\u064A\u0628 \u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0639\u0646\u062F \u0637\u0644\u0628\u0643", "Let the doctor turn pages when I ask"), "apex_live_autonav", "0", m("\u0645\u0639\u0637\u0651\u0644 \u0627\u0641\u062A\u0631\u0627\u0636\u064A\u0627\u064B", "off by default"))
      ),
      sec(
        m("\u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629", "Privacy"),
        h("p", { class: "small muted mb" }, m("\u0627\u0644\u0635\u0648\u062A \u064A\u064F\u0631\u0633\u0644 \u0645\u0628\u0627\u0634\u0631\u0629 \u0645\u0646 \u062C\u0647\u0627\u0632\u0643 \u0625\u0644\u0649 Google Gemini \u0628\u0645\u0641\u062A\u0627\u062D\u0643 \u0623\u0646\u062A\u060C \u0648\u0644\u0627 \u064A\u064F\u0633\u062C\u064E\u0651\u0644 \u0648\u0644\u0627 \u064A\u064F\u062E\u0632\u064E\u0651\u0646 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632. \u064A\u064F\u0631\u0633\u0644 \u0641\u0642\u0637 \u0646\u0635 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0648\u0627\u0644\u062A\u0627\u0644\u064A\u0629. \u0644\u0627 \u062A\u0648\u062C\u062F \u062E\u0648\u0627\u062F\u0645 \u0648\u0633\u064A\u0637\u0629 \u062A\u0627\u0628\u0639\u0629 \u0644\u0644\u062A\u0637\u0628\u064A\u0642.", "Audio goes straight from your device to Google Gemini with your own key; it is never recorded or stored here. Only the text of the current and next page is sent. The app has no intermediate server.")),
        tog(m("\u062D\u0641\u0638 \u0646\u0635 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0627\u062A \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632", "Keep conversation text on this device"), "apex_ai_keep_history", "1", m("\u0646\u0635 \u0641\u0642\u0637\u060C \u0628\u0644\u0627 \u062A\u0633\u062C\u064A\u0644\u0627\u062A", "text only, no recordings")),
        h(
          "div",
          { class: "row wrap gap-s" },
          h("button", { class: "btn ghost sm", type: "button", onclick: () => openProfMemory() }, m("\u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u062F\u0643\u062A\u0648\u0631", "Doctor memory")),
          h("button", { class: "btn ghost sm", type: "button", style: { color: "var(--err)" }, onclick: async () => {
            if (!window.confirm(m("\u062D\u0630\u0641 \u0643\u0644 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0627\u062A \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629\u061F", "Delete all saved conversations?"))) return;
            await chatDelAll();
            toast(m("\u062A\u0645 \u0627\u0644\u062D\u0630\u0641", "Deleted"), "ok");
            document.dispatchEvent(new CustomEvent("apex-ai-chats"));
          } }, m("\u062D\u0630\u0641 \u0643\u0644 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0627\u062A", "Delete all conversations"))
        )
      ),
      sec(m("\u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0648\u0627\u0644\u062A\u0643\u0644\u0641\u0629", "Usage and cost"), h("p", { class: "small muted" }, ar ? GEMINI_NOTE.ar : GEMINI_NOTE.en), h("p", { class: "small muted mt-s" }, m("\u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 \u062A\u0633\u062A\u0647\u0644\u0643 \u0645\u0646 \u062D\u0635\u0629 \u0645\u0641\u062A\u0627\u062D\u0643 \u0641\u064A Google. \u0623\u0646\u0647\u0650 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0639\u0646\u062F \u0627\u0644\u0627\u0646\u062A\u0647\u0627\u0621 \u0644\u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0648\u0627\u0644\u0645\u064A\u0643\u0631\u0648\u0641\u0648\u0646.", "Live voice uses your Google key quota. End the call when finished to stop usage and release the microphone.")))
    );
    modal({ title: m("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A", "AI settings"), body, wide: true, actions: [{ label: t("close"), kind: "ghost" }] });
  }
  window.APEX_AI_SETTINGS = openAiSettings;
  window.APEX_TEXT = { range: (d, a, b) => rangeTextOf(d, a, b) };
  function profNote(m, { question, docName, page, mode }) {
    if (docName) m.lastDoc = docName;
    if (page) m.lastPage = page;
    const confused = /ما\s*(فهمت|فهمتش|فهمته|عرفت)|مش\s*فاهم|مو\s*فاهم|ما\s*فاهم|confus|don'?t\s+understand|don'?t\s+get|not\s+clear/i.test(question || "");
    if (confused) {
      const topic = String(question).replace(/\s+/g, " ").slice(0, 90);
      if (!m.weak.includes(topic)) m.weak.push(topic);
      m.weak = m.weak.slice(-20);
    }
    m.sessions = [{ t: Date.now(), mode, doc: docName || null, page: page || null }, ...m.sessions || []].slice(0, 50);
    return m;
  }
  async function openProfMemory() {
    const m = await profLoad();
    const when = (x) => new Date(x).toLocaleString();
    const recent = (m.sessions || []).slice(0, 8).map((x) => `${when(x.t)} \xB7 ${x.doc || "-"}${x.page ? " \xB7 \u0635 " + x.page : ""} \xB7 ${x.mode}`).join("\n");
    const dash = `${m.sessions.length} ${"\u062C\u0644\u0633\u0629"} \xB7 ${m.weak.length} ${"\u0646\u0642\u0637\u0629 \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629"}` + (m.lastDoc ? `
\u0622\u062E\u0631 \u0645\u0643\u0627\u0646: ${m.lastDoc}${m.lastPage ? " \u2014 \u0635 " + m.lastPage : ""}` : "");
    const txt = (memorySummary(m) || t("prof_mem_empty")) + "\n\n" + dash + (recent ? "\n\n\u0622\u062E\u0631 \u0627\u0644\u062C\u0644\u0633\u0627\u062A:\n" + recent : "");
    const body = h("div", null, h("pre", { style: { whiteSpace: "pre-wrap", direction: "auto", maxHeight: "50vh", overflow: "auto", fontFamily: "inherit" } }, txt), h("p", { class: "small muted" }, t("prof_mem_note")));
    modal({ title: t("prof_mem_title"), body, actions: [
      { label: t("prof_mem_delete"), kind: "danger", keepOpen: true, onClick: async () => {
        if (!window.confirm(t("prof_mem_confirm"))) return false;
        await profDelete();
        toast(t("prof_mem_deleted"), "ok");
        return true;
      } },
      { label: t("close"), kind: "ghost" }
    ] });
  }
  const AX_IC = {
    chat: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 8h6"/></svg>',
    quiz: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/></svg>',
    rev: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></svg>',
    file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6"/></svg>',
    free: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    clip: '<svg viewBox="0 0 24 24"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5zM8 3v6h8M8 21v-7h8v7"/></svg>',
    voice: '<svg viewBox="0 0 24 24"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/></svg>'
  };
  function fmtRich(src) {
    const inline = (s) => {
      let x = esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,:؛،]|$)/g, "$1<i>$2</i>");
      const lat = (s.match(/[A-Za-z]/g) || []).length, arb = (s.match(/[؀-ۿ]/g) || []).length;
      if (arb > 0 && lat < arb * 2) x = x.replace(/(^|[^A-Za-z&;#>])([A-Z][A-Za-z\-']{3,}(?: [A-Za-z][A-Za-z\-']{2,}){0,3})/g, '$1<span class="tm">$2</span>');
      return x;
    };
    let html = "", open = "";
    const close = () => {
      if (open) {
        html += `</${open}>`;
        open = "";
      }
    };
    for (const raw of String(src || "").replace(/\r/g, "").split("\n")) {
      const line = raw.trimEnd();
      let mt;
      if (!line.trim()) {
        close();
        continue;
      }
      if (mt = line.match(/^\s{0,3}#{1,4}\s+(.*)$/)) {
        close();
        html += `<h4>${inline(mt[1])}</h4>`;
      } else if (mt = line.match(/^\s*[-*•]\s+(.*)$/)) {
        if (open !== "ul") {
          close();
          html += "<ul>";
          open = "ul";
        }
        html += `<li>${inline(mt[1])}</li>`;
      } else if (mt = line.match(/^\s*\d+[.)]\s+(.*)$/)) {
        if (open !== "ol") {
          close();
          html += "<ol>";
          open = "ol";
        }
        html += `<li>${inline(mt[1])}</li>`;
      } else {
        close();
        html += `<div>${inline(line)}</div>`;
      }
    }
    close();
    return html;
  }
  function refChips(text, doc) {
    if (!doc) return null;
    const set = /* @__PURE__ */ new Set();
    const re = /(?:\[\s*)?(صفحة|شريحة|ص\.?|slide|page|p\.)\s*(\d{1,4})/gi;
    let mm;
    while (mm = re.exec(String(text || ""))) set.add(+mm[2]);
    if (!set.size) return null;
    const lbl = doc.kind === "pptx" ? getLang() !== "en" ? "\u0634\u0631\u064A\u062D\u0629 " : "Slide " : getLang() !== "en" ? "\u0635 " : "p. ";
    return h("div", { class: "axc-refs" }, [...set].sort((a, b) => a - b).slice(0, 8).map((n) => h("span", { title: doc.name }, `${doc.name.length > 22 ? doc.name.slice(0, 20) + "\u2026" : doc.name} \xB7 ${lbl}${n}`)));
  }
  const axWhen = (ts) => {
    try {
      const d = new Date(ts), now = /* @__PURE__ */ new Date();
      const same = d.toDateString() === now.toDateString();
      return same ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString([], { day: "numeric", month: "short" });
    } catch (e) {
      return "";
    }
  };
  function aiHome(allDocs, nav) {
    const ar = getLang() !== "en", m = (a, e) => ar ? a : e;
    const hr = (/* @__PURE__ */ new Date()).getHours();
    const part = hr < 5 ? m("\u0633\u0647\u0631\u0629 \u0645\u0648\u0641\u0642\u0629", "Late night study") : hr < 12 ? m("\u0635\u0628\u0627\u062D \u0627\u0644\u062E\u064A\u0631", "Good morning") : hr < 18 ? m("\u0645\u0631\u062D\u0628\u0627\u064B", "Hello") : m("\u0645\u0633\u0627\u0621 \u0627\u0644\u062E\u064A\u0631", "Good evening");
    const lines = ar ? ["\u062C\u0627\u0647\u0632 \u0623\u0634\u0631\u062D \u0644\u0643 \u0623\u064A \u0645\u062D\u0627\u0636\u0631\u0629\u060C \u062E\u0637\u0648\u0629 \u0628\u062E\u0637\u0648\u0629.", "\u0627\u0641\u062A\u062D \u0627\u0644\u0634\u064A\u062A \u0648\u062A\u0643\u0644\u0645 \u0645\u0639\u064A\u060C \u0648\u0623\u0646\u0627 \u0623\u062A\u0627\u0628\u0639 \u0645\u0639\u0643 \u0635\u0641\u062D\u0629 \u0628\u0635\u0641\u062D\u0629.", "\u0627\u0633\u0623\u0644\u0646\u064A \u0639\u0646 \u0623\u064A \u0645\u0635\u0637\u0644\u062D\u060C \u0648\u0644\u0627 \u062A\u062A\u0631\u062F\u062F \u0641\u064A \u0627\u0644\u0645\u0642\u0627\u0637\u0639\u0629.", "\u062E\u0644\u064A\u0646\u0627 \u0646\u0631\u0627\u062C\u0639 \u0633\u0648\u0627 \u0648\u0646\u062B\u0628\u0651\u062A \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0629.", "\u0647\u0644 \u0646\u062E\u062A\u0628\u0631 \u0646\u0641\u0633\u0643 \u0642\u0628\u0644 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u061F"] : ["Ready to walk you through any lecture, step by step.", "Open a sheet and talk to me; I follow page by page.", "Ask about any term, and feel free to interrupt.", "Let\u2019s revise together and lock it in.", "Shall we quiz you before the exam?"];
    const line = lines[Math.floor(Math.random() * lines.length)];
    const ksHome = keyStatus ? keyStatus() : null;
    const needKey = () => !!(ksHome && (ksHome.state === "nokey" || ksHome.state === "dead"));
    const voice = () => {
      if (!window.APEX_LIVE) {
        toast(m("\u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0627\u0644\u0622\u0646 \u2014 \u0627\u0633\u0623\u0644 \u0643\u062A\u0627\u0628\u0629\u064B \u0645\u0646 \xAB\u0627\u0633\u0623\u0644 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A\xBB.", "Voice chat is not available now \u2014 ask in text instead."), "err");
        return;
      }
      window.APEX_LIVE.open(null, { layout: "full", onText: () => nav.chat({}) });
    };
    const hero = h(
      "div",
      { class: "axh-hero" },
      h("div", { class: "axh-orb", html: AX_IC.voice }),
      h("div", { class: "tx" }, h("h2", null, `${part}! ${m("\u0623\u0646\u0627 \u062F\u0643\u062A\u0648\u0631\u0643 \u0627\u0644\u062E\u0627\u0635", "I\u2019m your private doctor")}`), h("p", null, line + " " + m("\u0623\u062A\u0643\u0644\u0645 \u0645\u0639\u0643 \u0628\u0627\u0644\u0635\u0648\u062A \u0623\u0648 \u0628\u0627\u0644\u0643\u062A\u0627\u0628\u0629\u060C \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0623\u0648 \u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629\u060C \u0648\u0623\u0639\u0631\u0641 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u062A\u064A \u062A\u0642\u0631\u0623\u0647\u0627.", "Talk by voice or text, in Arabic or English; I know the page you are reading."))),
      h(
        "div",
        { class: "acts" },
        h("button", { class: "axh-cta", type: "button", onclick: voice, html: AX_IC.mic + `<span>${m("\u0627\u0628\u062F\u0623 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629", "Start voice chat")}</span>` }),
        h("button", { class: "axh-ghost", type: "button", onclick: () => openAiSettings(), "aria-label": m("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A", "AI settings"), html: AX_IC.gear + `<span>${m("\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A", "Settings")}</span>` })
      )
    );
    const keyNote = h(
      "div",
      { class: "axh-note", hidden: !needKey() },
      ksHome ? ksHome.label + " " : "",
      h("button", { class: "btn sm", type: "button", onclick: () => openAiSettings() }, m("\u0641\u062A\u062D \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A", "Open settings"))
    );
    const resume = h("div", { class: "axh-note", hidden: true });
    profLoad().then((p) => {
      if (!p.lastDoc) return;
      const doc = allDocs.find((x) => x.name === p.lastDoc);
      resume.hidden = false;
      resume.append(`${m("\u0622\u062E\u0631 \u062C\u0644\u0633\u0629", "Last session")}: ${p.lastDoc}${p.lastPage ? m(" \u2014 \u0635 ", " \u2014 p. ") + p.lastPage : ""} `);
      if (doc) resume.append(h("button", { class: "btn sm secondary", type: "button", onclick: () => nav.chat({ docId: doc.id, mode: "lecture" }) }, m("\u0645\u062A\u0627\u0628\u0639\u0629", "Continue")));
    }).catch(() => {
    });
    const tiles = [
      ["chat", m("\u0627\u0633\u0623\u0644 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A", "Ask the AI"), m("\u0633\u0624\u0627\u0644 \u0641\u064A \u0623\u064A \u0645\u0648\u0636\u0648\u0639", "Any question"), () => nav.chat({ mode: "discussion" })],
      ["book", m("\u0627\u0634\u0631\u062D \u0644\u064A \u0645\u062D\u0627\u0636\u0631\u0629", "Explain a lecture"), m("\u062E\u0637\u0648\u0629 \u0628\u062E\u0637\u0648\u0629 \u0645\u0646 \u0645\u0643\u062A\u0628\u062A\u0643", "Step by step, from your library"), () => nav.chat({ mode: "lecture", needDoc: true, preset: m("\u0627\u0634\u0631\u062D \u0644\u064A \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629 \u062F\u064A", "Explain this lecture to me") })],
      ["quiz", m("\u0627\u062E\u062A\u0628\u0631\u0646\u064A", "Quiz me"), m("\u0623\u0633\u0626\u0644\u0629 \u0634\u0641\u0647\u064A\u0629 \u0648\u062A\u0635\u062D\u064A\u062D", "Oral questions and grading"), () => nav.chat({ mode: "oral", needDoc: true, preset: m("\u0627\u062E\u062A\u0628\u0631\u0646\u064A \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641", "Quiz me on this file") })],
      ["rev", m("\u0631\u0627\u062C\u0639 \u0645\u0639\u064A", "Revise with me"), m("\u0623\u0647\u0645 \u0627\u0644\u0646\u0642\u0627\u0637 \u0642\u0628\u0644 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646", "High-yield points before the exam"), () => nav.chat({ mode: "review", needDoc: true, preset: m("\u0631\u0627\u062C\u0639 \u0645\u0639\u064A \u0623\u0647\u0645 \u0627\u0644\u0646\u0642\u0627\u0637", "Revise the key points with me") })],
      ["file", m("\u0627\u0634\u0631\u062D \u0645\u0644\u0641\u0627\u064B", "Explain a file"), m("\u0634\u0631\u062D \u0645\u0628\u0633\u0637 \u0644\u0623\u064A \u0645\u0644\u0641", "A simple explanation of any file"), () => nav.chat({ mode: "simple", needDoc: true, preset: m("\u0627\u0634\u0631\u062D \u0644\u064A \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0628\u0634\u0643\u0644 \u0645\u0628\u0633\u0637", "Explain this file to me simply") })],
      ["free", m("\u0645\u062D\u0627\u062F\u062B\u0629 \u062D\u0631\u0629", "Free chat"), m("\u062A\u0648\u0646\u0651\u0633 \u0648\u0627\u0633\u0623\u0644 \u0628\u062D\u0631\u064A\u0629", "Just talk and ask freely"), () => nav.chat({ mode: "discussion" })]
    ];
    const grid = h("div", { class: "axh-grid" }, tiles.map(([ic, ti, sub, fn]) => h("button", { class: "axh-tile", type: "button", onclick: fn }, h("span", { class: "ic", html: AX_IC[ic] }), h("b", null, ti), h("small", null, sub))));
    const recents = h("div", { class: "axh-list" });
    const loadRecents = async () => {
      recents.textContent = "";
      const list = await chatList().catch(() => []);
      if (!list.length) {
        recents.append(h("div", { class: "axh-empty" }, m("\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u062D\u0627\u062F\u062B\u0627\u062A \u0633\u0627\u0628\u0642\u0629 \u0628\u0639\u062F. \u0627\u0628\u062F\u0623 \u0628\u0623\u0648\u0644 \u0633\u0624\u0627\u0644!", "No conversations yet. Ask your first question!")));
        return;
      }
      list.slice(0, 8).forEach((c) => recents.append(h(
        "div",
        { class: "axh-row" },
        h("span", { class: "ic", html: c.kind === "voice" ? AX_IC.voice : AX_IC.chat }),
        h("div", { class: "tx" }, h("b", null, c.title || "\u2014"), h("small", null, `${axWhen(c.updated)} \xB7 ${c.n || 0} ${m("\u0631\u0633\u0627\u0644\u0629", "msgs")}${c.kind === "voice" ? m(" \xB7 \u0635\u0648\u062A\u064A\u0629", " \xB7 voice") : ""}`)),
        h("button", { type: "button", onclick: async () => {
          const full = await chatGet(c.id);
          if (full) nav.chat({ resume: full });
        } }, m("\u0627\u0633\u062A\u0643\u0645\u0627\u0644", "Resume")),
        h("button", { type: "button", class: "dng", "aria-label": m("\u062D\u0630\u0641", "Delete"), onclick: async () => {
          if (!window.confirm(m("\u062D\u0630\u0641 \u0647\u0630\u0647 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629\u061F", "Delete this conversation?"))) return;
          await chatDel(c.id);
          loadRecents();
        } }, "\u2715")
      )));
    };
    loadRecents();
    const onCh = () => {
      if (recents.isConnected) loadRecents();
    };
    document.addEventListener("apex-ai-chats", onCh);
    return h(
      "div",
      { class: "axh-home" },
      hero,
      keyNote,
      resume,
      h("div", { class: "axh-sec" }, h("h3", null, m("\u0627\u0628\u062F\u0623 \u0627\u0644\u062F\u0631\u0627\u0633\u0629", "Start studying"))),
      grid,
      h("div", { class: "axh-sec" }, h("h3", null, m("\u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0627\u062A \u0627\u0644\u0633\u0627\u0628\u0642\u0629", "Recent conversations"))),
      recents
    );
  }
  function askCard(allDocs, opts = {}, back = null) {
    if (ensureChatStyles) ensureChatStyles();
    const ar = getLang() !== "en", m = (a, e) => ar ? a : e;
    const docSel = h("select", { "aria-label": t("ai_source") }, h("option", { value: "" }, t("ai_paste_instead")), apexSrcOptions(allDocs));
    const paste = h("textarea", { rows: 3, placeholder: t("ai_paste_ph"), style: { direction: "auto" } });
    const log = h("div", { class: "axc-log apex-chat-log", "aria-live": "polite" });
    const q = h("textarea", { rows: 1, placeholder: t("ai_ask_ph"), "aria-label": t("ai_ask_ph") });
    const status = h("div", { class: "axc-st", role: "status" });
    const history = [];
    let cache = { id: null, text: "" };
    let busy = false;
    let chat = opts.resume || null;
    let lastQ = "";
    const fmt = fmtRich;
    const curDoc = () => allDocs.find((x) => x.id === docSel.value) || null;
    const scroll = (force) => {
      if (force || log.scrollHeight - log.scrollTop - log.clientHeight < 240) {
        if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
      }
    };
    async function getText() {
      if (paste.value.trim().length > 50) return paste.value;
      const d = allDocs.find((x) => x.id === docSel.value);
      if (!d) throw new AiError("nosrc", "no source");
      if (cache.id === d.id && cache.text) return cache.text;
      let text = await docTextOf(d);
      if (!text.trim() && d.kind === "pdf") {
        status.textContent = t("ai_reading_pdf");
        const blob = await repo.getBlob(d.blobId);
        if (!blob) throw new AiError("nosrc", "file missing");
        text = await extractPdfText(blob, 4e5, { markers: true, pageFallback: (n) => ocrPageText(d.id, n) });
        if (text.trim()) await db.update("documents", d.id, { textCache: text }).catch(() => {
        });
      }
      if (!text.trim()) throw new AiError("notext", "no text");
      cache = { id: d.id, text };
      return text;
    }
    const flash = (btn, txt) => {
      const o = btn.textContent;
      btn.textContent = txt;
      setTimeout(() => {
        btn.textContent = o;
      }, 1400);
    };
    function userBubble(text) {
      const em = log.querySelector(".axh-empty");
      if (em) em.remove();
      const el = h("div", { class: "axc-m u" }, h("div", { class: "axc-b" }, text), h("div", { class: "st", role: "status" }));
      log.append(el);
      scroll(true);
      return el;
    }
    const keyBar = h("div", { class: "apex-keybar", role: "status", style: { margin: "8px 10px 0" } });
    const paintKeyBar = () => {
      const ks = keyStatus ? keyStatus() : null;
      const bad = !!(ks && (ks.state === "nokey" || ks.state === "dead"));
      keyBar.className = "apex-keybar" + (bad ? " bad" : "");
      keyBar.hidden = !bad;
      keyBar.style.margin = "8px 10px 0";
      keyBar.textContent = ks ? ks.label : "";
      if (bad) keyBar.append(" ", h("button", { class: "btn sm", type: "button", onclick: () => openAiSettings() }, m("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0641\u062A\u0627\u062D", "Key settings")));
    };
    paintKeyBar();
    function aiBubble(text, question) {
      const body = h("div", { class: "axc-b", html: fmt(text) });
      const ttsHost = h("div");
      const copyB = h("button", { type: "button", onclick: async () => {
        try {
          await navigator.clipboard.writeText(text);
          flash(copyB, m("\u062A\u0645 \u0627\u0644\u0646\u0633\u062E \u2713", "Copied \u2713"));
        } catch (e) {
          flash(copyB, m("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0646\u0633\u062E", "Copy failed"));
        }
      } }, m("\u0646\u0633\u062E", "Copy"));
      const noteB = h("button", { type: "button", onclick: async () => {
        try {
          const cd = curDoc();
          await noteFromTurns(`${t("ai_chat_title")}${cd ? " \u2014 " + cd.name : ""}`.slice(0, 120), [{ role: "user", text: question || "" }, { role: "ai", text }], cd);
          toast(t("ai_chat_saved"), "ok");
          flash(noteB, m("\u062A\u0645 \u2713", "Saved \u2713"));
        } catch (e) {
          status.textContent = (e == null ? void 0 : e.message) || "error";
        }
      } }, m("\u062D\u0641\u0638 \u0643\u0645\u0644\u0627\u062D\u0638\u0629", "Save as note"));
      const regenB = h("button", { class: "rg", type: "button", onclick: () => send(question, true) }, m("\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0625\u062C\u0627\u0628\u0629", "Regenerate"));
      const ttsB = h("button", { type: "button", onclick: () => {
        if (window.APEX_TTS) window.APEX_TTS.open(ttsHost, text, (mm) => {
          status.textContent = mm;
        });
      } }, m("\u0627\u0642\u0631\u0623 \u0628\u0635\u0648\u062A", "Read aloud"));
      const wrap = h("div", { class: "axc-m a" }, body, refChips(text, curDoc()), h("div", { class: "axc-acts" }, copyB, noteB, regenB, window.APEX_TTS ? ttsB : null), ttsHost);
      return wrap;
    }
    function renderHistory() {
      log.textContent = "";
      let lastUser = "";
      history.forEach((x) => {
        if (x.role === "user") {
          lastUser = x.text;
          userBubble(x.text);
        } else {
          log.append(aiBubble(x.text, lastUser));
        }
      });
      scroll();
    }
    const think = () => h("div", { class: "axc-think", "aria-label": m("\u064A\u0641\u0643\u0631", "Thinking") }, h("i"), h("i"), h("i"));
    async function send(preset, regen = false) {
      const question = (preset != null ? preset : q.value).trim();
      if (busy) {
        status.textContent = m("\u062C\u0627\u0631\u064D \u0625\u0631\u0633\u0627\u0644 \u0633\u0624\u0627\u0644\u0643 \u0627\u0644\u0633\u0627\u0628\u0642 \u2014 \u0627\u0646\u062A\u0638\u0631 \u0631\u062F\u0647\u060C \u0648\u0633\u0624\u0627\u0644\u0643 \u0627\u0644\u062C\u062F\u064A\u062F \u0645\u062D\u0641\u0648\u0638 \u0641\u064A \u062E\u0627\u0646\u0629 \u0627\u0644\u0643\u062A\u0627\u0628\u0629.", "Your previous question is still sending \u2014 the new one stays in the box.");
        return;
      }
      if (!question) {
        status.textContent = m("\u0627\u0643\u062A\u0628 \u0633\u0624\u0627\u0644\u0643 \u0623\u0648\u0644\u064B\u0627 \u0641\u064A \u062E\u0627\u0646\u0629 \u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0623\u0633\u0641\u0644 \u0627\u0644\u0634\u0627\u0634\u0629\u060C \u062B\u0645 \u0627\u0636\u063A\u0637 \u0632\u0631 \u0627\u0644\u0625\u0631\u0633\u0627\u0644.", "Type your question first, then tap Send.");
        q.focus();
        return;
      }
      const provider = getFeatureProvider ? getFeatureProvider("chat") : getProvider();
      const key = provider === "muse" ? "" : getKey(provider);
      if (!PROVIDERS[provider].noKey && !key) {
        paintKeyBar();
        status.textContent = "";
        status.append(t("ai_need_key") + m(" \u0633\u0624\u0627\u0644\u0643 \u0645\u062D\u0641\u0648\u0638 \u0641\u064A \u0627\u0644\u062E\u0627\u0646\u0629 \u0648\u0644\u0645 \u064A\u064F\u0631\u0633\u0644. ", " Your question stays in the box, unsent. "), h("button", { class: "btn sm", type: "button", onclick: () => openAiSettings() }, m("\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A", "Settings")));
        return;
      }
      busy = true;
      sendBtn.disabled = true;
      status.textContent = t("ai_working");
      if (regen) {
        while (history.length && history[history.length - 1].role !== "user") history.pop();
        history.pop();
        log.lastElementChild && log.lastElementChild.remove();
        log.lastElementChild && log.lastElementChild.classList.contains("u") && log.lastElementChild.remove();
      }
      const ub = userBubble(question);
      const st = ub.querySelector(".st");
      st.textContent = m("\u23F3 \u062C\u0627\u0631\u064D \u0627\u0644\u0625\u0631\u0633\u0627\u0644\u2026", "\u23F3 Sending\u2026");
      if (preset == null) {
        q.value = "";
        q.style.height = "";
      }
      let wait;
      try {
        const rq = pageRangeFrom(question);
        const cd = curDoc();
        let text;
        let budget = budgetFor(provider);
        if (rq && cd && !paste.value.trim() && (cd.kind === "pdf" || cd.kind === "pptx")) {
          status.textContent = `${t("ai_pages_used")} ${rq.from}${rq.to !== rq.from ? "\u2013" + rq.to : ""}`;
          text = await withTimeout(rangeTextOf(cd, rq.from, rq.to, rq.pages || null));
          if (!text || !text.trim()) throw new AiError("notext", "no text in range");
          budget = Math.max(budgetFor(provider), text.length);
        } else text = await getText();
        log.querySelectorAll(".rg").forEach((b) => b.remove());
        wait = think();
        log.append(wait);
        scroll();
        lastQ = question;
        const prof = await profLoad();
        prof.mode = profMode.value;
        prof.style = profStyle.value;
        const lectureReq = isLectureRequest(question);
        const useMode = lectureReq ? "lecture" : profMode.value;
        const sysPrompt = buildProfessorSystem({ mode: useMode, style: profStyle.value, memory: prof }) + await __r("js/services/agent.js").assistantContext();
        let live = null;
        const raw = await callModel({ provider, apiKey: key, model: getModel(provider), system: sysPrompt, maxTokens: 4500, onText: (x) => {
          if (!x) return;
          if (!live) {
            live = h("div", { class: "axc-m a" }, h("div", { class: "axc-b" }));
            wait.replaceWith(live);
            wait = live;
          }
          live.firstChild.innerHTML = fmt(x);
          scroll();
        }, onStatus: (x) => {
          status.textContent = x;
        }, prompt: buildChatPrompt(text, question, history, budget) });
        const ans0 = String(raw).trim();
        const ag = __r("js/services/agent.js").extractActions(ans0);
        const ans = ag.text;
        const fin = aiBubble(ans, question);
        if (ag.actions.length) fin.append(__r("js/services/agent.js").actionCard(ag.actions));
        wait.replaceWith(fin);
        wait = null;
        scroll();
        history.push({ role: "user", text: question }, { role: "ai", text: ans });
        status.textContent = "";
        st.textContent = m("\u2713 \u0623\u064F\u0631\u0633\u0644 \u0648\u0648\u0635\u0644 \u0627\u0644\u0631\u062F", "\u2713 Sent \u2014 reply received");
        paintKeyBar();
        profNote(prof, { question, docName: cd ? cd.name : null, page: rq ? rq.from : null, mode: useMode });
        profSave(prof).catch(() => {
        });
        if (keepHistory()) {
          if (!chat) chat = { id: db.uid("chat"), kind: "text", title: question.replace(/\s+/g, " ").slice(0, 50), docId: cd ? cd.id : null, docName: cd ? cd.name : null, messages: [] };
          chat.docId = cd ? cd.id : null;
          chat.docName = cd ? cd.name : null;
          chat.messages = history.slice();
          chatPut(chat).catch(() => {
          });
        }
      } catch (e) {
        if (wait) wait.remove();
        console.error(e);
        st.textContent = m("\u2716 \u0641\u0634\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u2014 \u0633\u0624\u0627\u0644\u0643 \u0645\u062D\u0641\u0648\u0638 \u0647\u0646\u0627 \u0648\u0644\u0645 \u064A\u0636\u0650\u0639.", "\u2716 Sending failed \u2014 your question is kept here.");
        ub.append(h("button", { class: "btn sm secondary", type: "button", onclick: () => {
          ub.remove();
          send(question);
        } }, m("\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0625\u0631\u0633\u0627\u0644", "Retry")));
        scroll();
        paintKeyBar();
        status.textContent = t({ network: "ai_err_network", auth: "ai_err_auth", rate: "ai_err_rate", nosrc: "ai_err_nosrc", model: "ai_err_model", notext: "ai_err_notext", parse: "ai_err_parse" }[e.code] || "ai_err_generic", { msg: e.message });
        if (e.code === "nosrc") {
          adv.hidden = false;
          adv.open = true;
        }
      } finally {
        busy = false;
        sendBtn.disabled = false;
      }
    }
    const sendBtn = h("button", { class: "btn apex-gem-send", type: "button", onclick: () => send(), "aria-label": t("ai_ask_send"), title: t("ai_ask_send"), html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>' });
    async function saveChat() {
      if (!history.length) {
        status.textContent = t("ai_chat_empty");
        return;
      }
      const cur = curDoc();
      try {
        await noteFromTurns(`${t("ai_chat_title")}${cur ? " \u2014 " + cur.name : ""}`.slice(0, 120), history, cur);
        toast(t("ai_chat_saved"), "ok");
      } catch (e) {
        console.error(e);
        status.textContent = (e == null ? void 0 : e.message) || "error";
      }
    }
    const pLang = () => (document.documentElement.lang || "ar") === "en";
    const profMode = h("select", { "aria-label": "mode" }, ...Object.entries(PROF_MODES).map(([k, v]) => h("option", { value: k }, pLang() ? v.en : v.ar)));
    const profStyle = h("select", { "aria-label": "style" }, ...Object.entries(PROF_STYLES).map(([k, v]) => h("option", { value: k }, pLang() ? v.en : v.ar)));
    profLoad().then((mm) => {
      profMode.value = opts.mode || mm.mode || "lecture";
      profStyle.value = mm.style || "sudani";
      if (!docSel.value && !opts.docId && !opts.resume && opts.needDoc && mm.lastDoc) {
        const d = allDocs.find((x) => x.name === mm.lastDoc);
        if (d) docSel.value = d.id;
      }
    }).catch(() => {
    });
    profMode.addEventListener("change", () => profLoad().then((mm) => {
      mm.mode = profMode.value;
      return profSave(mm);
    }).catch(() => {
    }));
    profStyle.addEventListener("change", () => profLoad().then((mm) => {
      mm.style = profStyle.value;
      return profSave(mm);
    }).catch(() => {
    }));
    const srcPanel = h(
      "div",
      { class: "axc-src", style: { flexDirection: "column", alignItems: "stretch" }, hidden: false },
      h("div", { class: "field" }, h("label", null, t("ai_source")), docSel),
      h("div", { class: "field" }, paste),
      h("div", { class: "row wrap gap-s" }, profMode, profStyle, h("button", { class: "btn ghost sm", type: "button", onclick: () => openProfMemory() }, pLang() ? "Memory" : "\u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u062F\u0643\u062A\u0648\u0631"))
    );
    const mkIb = (ic, label, fn) => h("button", { class: "axc-ib", type: "button", "aria-label": label, title: label, onclick: fn, html: ic });
    const micBtn = h("button", { class: "ibtn", type: "button", "aria-label": m("\u0645\u062D\u0627\u062F\u062B\u0629 \u0635\u0648\u062A\u064A\u0629", "Voice chat"), title: m("\u0645\u062D\u0627\u062F\u062B\u0629 \u0635\u0648\u062A\u064A\u0629", "Voice chat"), html: AX_IC.mic, onclick: () => {
      if (!window.APEX_LIVE) {
        status.textContent = m("\u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0627\u0644\u0622\u0646 \u2014 \u0627\u0633\u0623\u0644 \u0643\u062A\u0627\u0628\u0629\u064B \u0647\u0646\u0627.", "Voice chat is not available now \u2014 ask in text here.");
        return;
      }
      window.APEX_LIVE.open(null, { layout: cursorOpen() ? "dock" : "full", getContext: async () => getText(), onText: () => q.focus() });
    } });
    const cursorOpen = () => !!(window.APEX_CURSOR && window.APEX_CURSOR.docId);
    const attach = h("button", { class: "ibtn", type: "button", "aria-label": m("\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0644\u0641 \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629", "Pick a file from the library"), title: m("\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0644\u0641 \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629", "Pick a file from the library"), html: AX_IC.clip, onclick: () => {
      adv.hidden = !adv.hidden;
      adv.open = !adv.hidden;
    } });
    const provName = () => (getFeatureProvider ? getFeatureProvider("chat") : getProvider()) === "muse" ? museName2 ? museName2() : "Muse" : "Gemini";
    const title = h("div", { class: "axd-gem-who" }, h("b", null, provName()), h("small", null, ""));
    const setTitle = () => {
      const d = curDoc();
      title.firstChild.textContent = provName();
      title.lastChild.textContent = d ? d.name : paste.value.trim() ? m("\u0646\u0635 \u0645\u0644\u0635\u0648\u0642", "Pasted text") : m("\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A", "AI assistant");
    };
    const provSeg = h("div", { class: "apex-prov-seg", role: "group", "aria-label": m("\u0627\u062E\u062A\u0631 \u0645\u0632\u0648\u0651\u062F \u0627\u0644\u0645\u0633\u0627\u0639\u062F", "Choose assistant provider") });
    const paintProv = () => {
      const cur = getFeatureProvider ? getFeatureProvider("chat") : getProvider();
      provSeg.textContent = "";
      [["muse", (museName2 ? museName2() : "Muse") + " (Muse)"], ["gemini", "Google Gemini"]].forEach(([pv, label]) => provSeg.append(h("button", {
        type: "button",
        "data-prov": pv,
        style: { flex: "1", border: "0", padding: "11px", font: "inherit", fontWeight: "800", cursor: "pointer", minHeight: "48px", background: cur === pv ? "linear-gradient(135deg,#6948CC,#0EA5A4)" : "var(--surface2,#f3f4f6)", color: cur === pv ? "#fff" : "inherit" },
        onclick: () => {
          if (setFeatureProvider) setFeatureProvider("chat", pv);
          else setProvider(pv);
          setTitle();
          paintProv();
          paintKeyBar();
        }
      }, label)));
    };
    paintProv();
    const adv = h(
      "details",
      { class: "apex-adv axd-gem-adv", hidden: true },
      h("summary", null, m("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0633\u0627\u0639\u062F: \u0627\u0644\u0645\u0635\u062F\u0631 \u0648\u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0648\u0627\u0644\u0635\u0648\u062A", "Assistant settings: source, provider, voice")),
      provSeg,
      srcPanel,
      h(
        "div",
        { class: "row gap-s wrap mt-s" },
        attach,
        micBtn,
        h("button", { class: "btn ghost sm", type: "button", onclick: saveChat }, t("ai_save_chat")),
        h("button", { class: "btn ghost sm", type: "button", onclick: () => {
          history.length = 0;
          chat = null;
          log.textContent = "";
          status.textContent = "";
          intro();
        } }, t("ai_ask_clear")),
        h("button", { class: "btn ghost sm", type: "button", onclick: () => openAiSettings() }, m("\u0643\u0644 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0630\u0643\u0627\u0621", "All AI settings"))
      )
    );
    const head = h(
      "div",
      { class: "apex-chat-head axd-gem-head" },
      back ? h("button", { class: "axd-gem-ic", type: "button", "aria-label": m("\u0631\u062C\u0648\u0639", "Back"), title: m("\u0631\u062C\u0648\u0639", "Back"), onclick: back, html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' }) : null,
      title,
      h("button", { class: "axd-gem-ic", type: "button", "aria-label": m("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0633\u0627\u0639\u062F", "Assistant settings"), title: m("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0633\u0627\u0639\u062F", "Assistant settings"), onclick: () => {
        adv.hidden = !adv.hidden;
        adv.open = !adv.hidden;
      }, html: AX_IC.gear })
    );
    const comp = h("div", { class: "apex-chat-comp axc-comp" }, q, sendBtn);
    q.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(min-width:901px)").matches) {
        e.preventDefault();
        send();
      }
    });
    q.addEventListener("input", () => {
      q.style.height = "auto";
      q.style.height = Math.min(130, q.scrollHeight) + "px";
    });
    docSel.addEventListener("change", () => {
      history.length = 0;
      chat = null;
      log.textContent = "";
      setTitle();
      intro();
    });
    paste.addEventListener("input", setTitle);
    function intro() {
    }
    if (opts.resume) {
      chat = opts.resume;
      (chat.messages || []).forEach((x) => history.push(x));
      if (chat.docId && allDocs.some((x) => x.id === chat.docId)) docSel.value = chat.docId;
      renderHistory();
    } else {
      if (opts.docId) docSel.value = opts.docId;
      intro();
    }
    if (opts.preset) {
      q.value = opts.preset;
    }
    setTitle();
    const root = h("div", { class: "axc apex-chat-full apex-gem-clean apex-assistant-page" }, head, keyBar, log, status, adv, comp);
    return root;
  }
  const ocrPageText = async (docId, n) => {
    const r = await db.kvGet("stats", `ocr:${docId}:${n}`, null);
    return r ? r.text || (r.words || []).map((w) => w.t).join(" ") : "";
  };
  const withTimeout = (p, ms = 4e4) => {
    let tm;
    return Promise.race([p, new Promise((_, rej) => {
      tm = setTimeout(() => rej(new AiError("notext", "timeout")), ms);
    })]).finally(() => clearTimeout(tm));
  };
  const cachedPagesText = (src, from, to) => {
    const t2 = String(src.textCache || "");
    if (!/\[صفحة \d+\]/.test(t2)) return null;
    const out = t2.split(/(?=\[صفحة \d+\])/).filter((p) => {
      const m = p.match(/^\[صفحة (\d+)\]/);
      return m && +m[1] >= from && +m[1] <= to;
    });
    return out.length ? out.join("\n") : null;
  };
  async function rangeTextOf(src, from, to, pages = null) {
    if (src.kind === "pdf" && !src.textCache && src.id) src = { ...src, textCache: await docTextOf(src) };
    if (src.kind === "pdf") {
      const c = cachedPagesText(src, from, to);
      if (c && c.trim()) return c;
    }
    const blob = await repo.getBlob(src.blobId);
    if (!blob) throw new AiError("nosrc", "file missing");
    if (src.kind === "pdf") return extractPdfText(blob, 4e5, { from, to, markers: true, pageFallback: (n) => ocrPageText(src.id, n) });
    if (src.kind === "pptx") {
      const { parsePptx } = __r("js/services/docparse.js");
      const r = await parsePptx(await blob.arrayBuffer(), { tables: true });
      return r.slides.filter((x) => pages ? pages.includes(x.n) : x.n >= from && x.n <= to).map((x) => `[\u0634\u0631\u064A\u062D\u0629 ${x.n}]
` + [x.title, ...x.lines].join("\n")).join("\n\n");
    }
    return null;
  }
  function generatorCard(allDocs) {
    let provider = getFeatureProvider ? getFeatureProvider("cards-questions") : getProvider();
    const rememberKey = h("input", { type: "checkbox", checked: true, onchange: () => setKey(keyIn.value, provider, { remember: rememberKey.checked }) });
    const keyIn = h("input", { type: "password", autocomplete: "off", placeholder: PROVIDERS[provider].keyHint, value: getKey(), oninput: () => setKey(keyIn.value, provider, { remember: rememberKey.checked }) });
    const keyLbl = h("label", null, t("ai_api_key"));
    const keyHelp = h("div", { class: "small muted" }, "");
    const modelSel = h("select", { onchange: () => {
      custom.value = "";
      setModel(modelSel.value);
    } });
    const custom = h("input", { type: "text", dir: "ltr", placeholder: t("ai_custom_model"), value: "" });
    const provSel = h("select", { onchange: () => {
      setKey(keyIn.value, provider, { remember: rememberKey.checked });
      provider = provSel.value;
      if (setFeatureProvider) setFeatureProvider("cards-questions", provider);
      else setProvider(provider);
      syncProvider();
    } }, Object.entries(PROVIDERS).filter(([k, p]) => k === "muse" || k === "gemini" || !p.noKey).map(([k, p]) => h("option", { value: k, selected: k === provider }, providerLabel(k))));
    function syncProvider() {
      const p = PROVIDERS[provider];
      keyIn.value = getKey(provider);
      keyIn.placeholder = p.keyHint;
      keyHelp.textContent = p.noKey ? t("ai_no_key_needed") : t("ai_get_key", { url: "" }) + (provider === "gemini" ? " \xB7 " + (getLang() === "ar" ? GEMINI_NOTE.ar : GEMINI_NOTE.en) : "");
      if (!p.noKey && p.keyUrl) keyHelp.append(" ", keyLinkNode(p.keyUrl));
      keyIn.hidden = keyLbl.hidden = !!p.noKey;
      rememberKey.checked = keyStorageState(provider) !== "session";
      if (provider === "puter" && !p.live) {
        p.live = true;
        listPuterModels().then((ids) => {
          if (!ids.length) return;
          const have = new Set(p.models.map((m) => m.id));
          ids.forEach((id) => {
            if (!have.has(id)) p.models.push({ id, label: id });
          });
          if (provider === "puter") syncProvider();
        });
      }
      modelSel.textContent = "";
      const cur = getModel(provider);
      p.models.forEach((m) => modelSel.append(h("option", { value: m.id, selected: m.id === cur }, m.label)));
      custom.value = p.models.some((m) => m.id === cur) ? "" : cur;
    }
    const chosenModel = () => custom.value.trim() || modelSel.value;
    const docSel = h("select", null, h("option", { value: "" }, t("ai_paste_instead")), apexSrcOptions(allDocs));
    const paste = h("textarea", { rows: 5, placeholder: t("ai_paste_ph") });
    const kindSel = h("select", null, h("option", { value: "questions" }, t("ai_gen_questions")), h("option", { value: "cards" }, t("ai_gen_cards")));
    const count = h("input", { type: "number", min: 3, max: 30, value: 10 });
    const diff = h("select", null, ["mixed", "easy", "medium", "hard"].map((d) => h("option", { value: d }, d === "mixed" ? t("ai_mixed") : t("diff_" + d))));
    const typeBoxes = ["mcq", "tf", "short", "blank"].map((k) => {
      const cb = h("input", { type: "checkbox", checked: true, value: k });
      return { k, cb, el: h("label", { class: "row gap-s" }, cb, h("span", null, t("qt_" + k))) };
    });
    const typesRow = h("div", { class: "row wrap gap" }, typeBoxes.map((x) => x.el));
    const pFrom = h("input", { type: "number", min: 1, placeholder: t("ai_page_from") });
    const pTo = h("input", { type: "number", min: 1, placeholder: t("ai_page_to") });
    const rangeBox = h("div", { class: "field", hidden: true }, h("label", null, t("ai_pages")), h("div", { class: "row gap-s" }, pFrom, h("span", { class: "muted" }, "\u2013"), pTo));
    const updRange = () => {
      const d = allDocs.find((x) => x.id === docSel.value);
      rangeBox.hidden = !(d && (d.kind === "pdf" || d.kind === "pptx"));
    };
    docSel.addEventListener("change", updRange);
    updRange();
    const instr = h("textarea", { rows: 2, maxlength: 500, placeholder: t("ai_instr_ph"), style: { direction: "auto" } });
    const out = h("div", { class: "mt" });
    const status = h("div", { class: "small muted mt-s" });
    const genBtn = h("button", { class: "btn", onclick: generate, html: icon("ai") + `<span>${t("ai_generate")}</span>` });
    kindSel.addEventListener("change", () => {
      typesRow.hidden = diff.parentElement.hidden = kindSel.value === "cards";
    });
    async function sourceText() {
      if (paste.value.trim().length > 50) return { text: paste.value, doc: null };
      const d = allDocs.find((x) => x.id === docSel.value);
      if (!d) throw new AiError("nosrc", "no source");
      const from = Number(pFrom.value) || 0, to = Number(pTo.value) || 0;
      if (!rangeBox.hidden && (from || to)) {
        const lo = Math.max(1, from || 1), hi = to || Infinity;
        if (hi < lo) throw new AiError("range", "bad range");
        const rt = await withTimeout(rangeTextOf(d, lo, hi));
        if (!rt || !rt.trim()) throw new AiError("notext", "no text in range");
        return { text: rt, doc: d };
      }
      let text = await docTextOf(d);
      if (!text.trim() && d.kind === "pdf") {
        status.textContent = t("ai_reading_pdf");
        const blob = await repo.getBlob(d.blobId);
        if (!blob) throw new AiError("nosrc", "file missing");
        text = await extractPdfText(blob, 4e5, { markers: true, pageFallback: (n) => ocrPageText(d.id, n) });
        if (text.trim()) await db.update("documents", d.id, { textCache: text }).catch(() => {
        });
      }
      if (!text.trim()) throw new AiError("notext", "no text");
      return { text, doc: d };
    }
    async function generate() {
      out.textContent = "";
      const key = keyIn.value.trim();
      if (!key && !PROVIDERS[provider].noKey) {
        status.textContent = t("ai_need_key");
        return;
      }
      setKey(key, provider);
      setModel(chosenModel(), provider);
      genBtn.disabled = true;
      status.textContent = t("ai_working");
      try {
        const { text, doc } = await sourceText();
        const n = Math.max(3, Math.min(30, Number(count.value) || 10));
        status.textContent = t("ai_working");
        if (kindSel.value === "questions") {
          const types = typeBoxes.filter((x) => x.cb.checked).map((x) => x.k);
          if (!types.length) {
            status.textContent = t("ai_pick_type");
            return;
          }
          const instructions = instr.value.trim().slice(0, 500);
          const raw = await callModel({ provider, apiKey: key, model: chosenModel(), onStatus: (x) => {
            status.textContent = x;
          }, prompt: buildQuestionsPrompt(text, { n, types, difficulty: diff.value, instructions }) });
          const qs = parseQuestions(raw, diff.value === "mixed" ? "medium" : diff.value);
          if (!qs.length) throw new AiError("parse", "empty");
          showQuestions(qs, doc);
        } else {
          const raw = await callModel({ provider, apiKey: key, model: chosenModel(), onStatus: (x) => {
            status.textContent = x;
          }, prompt: buildCardsPrompt(text, { n, instructions: instr.value.trim().slice(0, 500) }) });
          const cs = parseCards(raw);
          if (!cs.length) throw new AiError("parse", "empty");
          showStudioCards(cs, doc);
        }
        status.textContent = "";
      } catch (e) {
        console.error(e);
        status.textContent = e.name === "AbortError" ? "" : t({ network: "ai_err_network", auth: "ai_err_auth", rate: "ai_err_rate", nosrc: "ai_err_nosrc", model: "ai_err_model", notext: "ai_err_notext", parse: "ai_err_parse", range: "ai_bad_range" }[e.code] || "ai_err_generic", { msg: e.message });
      } finally {
        clearInterval(__timer);
        elapsedEl.textContent = "";
        cancelBtn.hidden = true;
        genBtn.disabled = false;
      }
    }
    const sourcePagesCache = /* @__PURE__ */ new Map();
    async function sourcePageForQuestion(doc, q) {
      if (!(doc == null ? void 0 : doc.id)) return null;
      try {
        if (!sourcePagesCache.has(doc.id)) sourcePagesCache.set(doc.id, (async () => {
          var _a;
          const row = await db.get("search_index", doc.id);
          if ((_a = row == null ? void 0 : row.pages) == null ? void 0 : _a.length) return row.pages;
          const search = __r("js/features/search/search.js");
          return await search.indexDocument(doc) || [];
        })());
        const pages = await sourcePagesCache.get(doc.id);
        if (!pages.length) return { sourceDocId: doc.id };
        const clean = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647");
        const stop = /* @__PURE__ */ new Set(["the", "and", "for", "with", "from", "that", "this", "what", "when", "where", "which", "into", "\u0639\u0644\u0649", "\u0645\u0646", "\u0627\u0644\u0649", "\u0625\u0644\u0649", "\u0641\u064A", "\u0639\u0646", "\u0645\u0627", "\u0647\u0648", "\u0647\u064A", "\u0643\u064A\u0641", "\u0644\u0645\u0627\u0630\u0627", "\u0647\u0644", "\u0647\u0630\u0627", "\u0647\u0630\u0647", "\u0630\u0644\u0643", "\u062A\u0643\u0648\u0646", "\u064A\u0643\u0648\u0646"]);
        const tokens = [...new Set(clean([q.text, q.explanation].filter(Boolean).join(" ")).match(/[\p{L}\p{N}]{3,}/gu) || [])].filter((x) => !stop.has(x));
        if (tokens.length < 2) return null;
        let best = { page: 0, score: 0 }, second = 0;
        pages.forEach((text, i) => {
          const body = clean(text);
          if (!body) return;
          const hits = tokens.reduce((n, token) => n + (body.includes(token) ? 1 : 0), 0);
          const score = hits / tokens.length;
          if (score > best.score) {
            second = best.score;
            best = { page: i + 1, score };
          } else if (score > second) second = score;
        });
        return best.score >= 0.22 && (best.score - second >= 0.08 || best.score >= 0.5) ? { sourceDocId: doc.id, sourcePage: best.page, sourcePageScore: Math.round(best.score * 100) } : { sourceDocId: doc.id };
      } catch (e) {
        return { sourceDocId: doc.id };
      }
    }
    const qLabel = (q) => q.type === "blank" ? q.text.replace(/\[\[([^\]|]+)[^\]]*\]\]/g, "[$1]") : q.text;
    function showQuestions(qs, doc) {
      const boxes = qs.map((q) => {
        const cb = h("input", { type: "checkbox", checked: true });
        return { q, cb };
      });
      out.append(
        h("div", { class: "small muted mb" }, t("ai_review_hint")),
        boxes.map(({ q, cb }) => h(
          "label",
          { class: "list-item", style: { alignItems: "flex-start", gap: "10px" } },
          cb,
          h(
            "div",
            { class: "grow" },
            h("div", { class: "small muted" }, `${t("qt_" + q.type)} \xB7 ${t("diff_" + q.difficulty)}`),
            h("div", { style: { direction: "auto" } }, qLabel(q)),
            q.type === "mcq" ? h("ol", { class: "small muted", style: { margin: "4px 0 0", paddingInlineStart: "20px" } }, q.options.map((o, i) => h("li", { style: i === q.correct ? { fontWeight: 700, color: "var(--ok, #15803d)" } : null }, o))) : null,
            q.type === "tf" ? h("div", { class: "small muted" }, q.correct ? t("true") : t("false")) : null,
            q.type === "short" ? h("div", { class: "small muted" }, q.answers.join(" | ")) : null
          )
        )),
        h("div", { class: "row mt" }, h("button", { class: "btn", onclick: async () => {
          const pick = boxes.filter((x) => x.cb.checked).map((x) => x.q);
          if (!pick.length) return;
          for (const q of pick) await db.create("questions", { ...q, ...await sourcePageForQuestion(doc, q) || {}, subjectId: (doc == null ? void 0 : doc.subjectId) || null, sourceDocId: (doc == null ? void 0 : doc.id) || null, source: "ai" }, "q");
          toast(t("ai_saved_questions", { n: pick.length }), "ok");
          go("exams");
        }, html: icon("check") + `<span>${t("ai_save_questions")}</span>` }))
      );
    }
    function showStudioCards(cs, doc) {
      const boxes = cs.map((c) => ({ c, cb: h("input", { type: "checkbox", checked: true }) }));
      out.append(
        h("div", { class: "small muted mb" }, t("ai_review_hint")),
        boxes.map(({ c, cb }) => h("label", { class: "list-item", style: { alignItems: "flex-start", gap: "10px" } }, cb, h("div", { class: "grow", style: { direction: "auto" } }, h("b", null, c.front), h("div", { class: "small muted" }, c.back)))),
        h("div", { class: "row mt" }, h("button", { class: "btn", onclick: async () => {
          const pick = boxes.filter((x) => x.cb.checked).map((x) => x.c);
          if (!pick.length) return;
          const name = (doc == null ? void 0 : doc.name) || t("ai_deck_default");
          const decks = await db.getAll("decks");
          let deck = decks.find((d) => d.name === name && !d.parentId);
          if (!deck) deck = await db.create("decks", { name, parentId: null }, "deck");
          const now = Date.now();
          for (const c of pick) await db.create("cards", { deckId: deck.id, noteId: db.uid("note"), guid: db.uid("g").slice(2), ord: 0, type: "basic", fields: { front: esc(c.front), back: esc(c.back) }, tags: ["ai-generated"], ...newSchedule(now) }, "card");
          toast(t("ai_cards_made", { n: pick.length, d: name }), "ok");
          go("flashcards/deck/" + deck.id);
        }, html: icon("check") + `<span>${t("ai_save_cards")}</span>` }))
      );
    }
    syncProvider();
    return h(
      "div",
      { class: "card" },
      h("div", { class: "card-title", html: icon("ai") + `<h3>${t("ai_gen_title")}</h3>` }),
      h("div", { class: "banner mb" }, t("ai_online_note")),
      h("div", { class: "banner err mb" }, t("ai_accuracy_warn")),
      h("div", { class: "grid cols-3" }, h("div", { class: "field" }, h("label", null, t("ai_provider")), provSel), h("div", { class: "field" }, keyLbl, keyIn, keyHelp, h("label", { class: "row gap-s mt-s" }, rememberKey, h("span", null, getLang() === "ar" ? "\u062D\u0641\u0638 \u0645\u0641\u062A\u0627\u062D\u064A \u0645\u062D\u0644\u064A\u064B\u0627 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645" : "Save my key locally on this device only when used")), h("button", { class: "btn ghost small mt-s", type: "button", onclick: () => {
        clearKey(provider);
        keyIn.value = "";
        rememberKey.checked = true;
      } }, getLang() === "ar" ? "\u0645\u0633\u062D \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u062D\u0627\u0644\u064A \u0627\u0644\u0622\u0646" : "Clear current key now"), h("p", { class: "small muted mt-s" }, getLang() === "ar" ? "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0641\u062A\u0627\u062D \u0627\u0641\u062A\u0631\u0627\u0636\u064A \u0623\u0648 \u0645\u0636\u0645\u0651\u0646 \u0645\u0646 \u0639\u0646\u062F\u0646\u0627. \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u064A\u064F\u062D\u0641\u0638 \u0645\u0641\u062A\u0627\u062D\u0643 \u0645\u062D\u0644\u064A\u064B\u0627 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637 \u0625\u0630\u0627 \u062A\u0631\u0643\u062A \u0627\u0644\u062E\u064A\u0627\u0631 \u0645\u0641\u0639\u0651\u0644\u064B\u0627\u061B localStorage \u0644\u064A\u0633 \u062A\u0634\u0641\u064A\u0631\u064B\u0627 \u0642\u0648\u064A\u064B\u0627\u060C \u0648\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u0633\u062A\u0628\u0639\u062F \u0645\u0646 \u0627\u0644\u0646\u0633\u062E \u0648\u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0648\u0627\u0644\u0633\u062C\u0644\u0627\u062A \u0648\u0627\u0644\u0645\u0647\u0627\u0645." : "There is no default or embedded key from us. When used, your key is saved locally on this device only if you leave the option enabled; localStorage is not strong encryption, and the key is excluded from backups, export, logs and tasks.")), h("div", { class: "field" }, h("label", null, t("ai_model")), modelSel, custom)),
      h("div", { class: "field" }, h("label", null, t("ai_source")), docSel),
      rangeBox,
      h("div", { class: "field" }, paste),
      h("div", { class: "field" }, h("label", null, t("ai_instructions")), instr),
      h("div", { class: "grid cols-3" }, h("div", { class: "field" }, h("label", null, t("ai_what")), kindSel), h("div", { class: "field" }, h("label", null, t("ai_count")), count), h("div", { class: "field" }, h("label", null, t("difficulty")), diff)),
      typesRow,
      h("div", { class: "row mt" }, genBtn),
      status,
      out
    );
  }
};
__d["js/features/ai/ai-actions.js"] = function(exports) {
  "use strict";
  const keyLinkNode = (url) => h("a", { href: "https://" + url, target: "_blank", rel: "noopener noreferrer", class: "keylink" }, url);
  Object.defineProperty(exports, "aiAvailable", { enumerable: true, get: () => aiAvailable });
  Object.defineProperty(exports, "aiMenu", { enumerable: true, get: () => aiMenu });
  Object.defineProperty(exports, "aiAsk", { enumerable: true, get: () => aiAsk });
  Object.defineProperty(exports, "aiGenerate", { enumerable: true, get: () => aiGenerate });
  Object.defineProperty(exports, "aiSlides", { enumerable: true, get: () => aiSlides });
  Object.defineProperty(exports, "openPptStudio", { enumerable: true, get: () => openPptStudio });
  Object.defineProperty(exports, "aiTileBtn", { enumerable: true, get: () => aiTileBtn });
  Object.defineProperty(exports, "aiPageBtn", { enumerable: true, get: () => aiPageBtn });
  Object.defineProperty(exports, "aiGenBtn", { enumerable: true, get: () => aiGenBtn });
  Object.defineProperty(exports, "aiExplainPage", { enumerable: true, get: () => aiExplainPage });
  Object.defineProperty(exports, "_visual", { enumerable: true, get: () => ({ findVisualPages, pdfAssets, findVisualSlides, pptxAssets }) });
  const db = __r("js/database/db.js");
  const { h, esc, apexSrcOptions } = __r("js/services/utils.js");
  const { t } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { toast, modal, confirmDialog } = __r("js/components/ui.js");
  const askConfirm = async (msg, opts) => {
    if (typeof confirmDialog === "function") return confirmDialog(msg, opts);
    return window.confirm(msg);
  };
  const { newSchedule } = __r("js/services/srs.js");
  const { go } = __r("js/router.js");
  const repo = __r("js/services/repo.js");
  const ai = __r("js/services/ai-generate.js");
  const pw = __r("js/services/pptx-writer.js");
  const KINDS = ["txt", "docx", "pptx", "pdf"];
  const aiAvailable = (d) => !!d && KINDS.includes(d.kind);
  const online = () => navigator.onLine !== false;
  (function watchNet() {
    if (globalThis.__aiNet) return;
    globalThis.__aiNet = 1;
    const f = () => document.documentElement.classList.toggle("is-offline", !online());
    window.addEventListener("online", f);
    window.addEventListener("offline", f);
    f();
  })();
  const guard = () => true;
  const errMsg = (e) => e && /[\u0600-\u06FF]/.test(e.message || "") ? e.message : t({ network: "ai_err_network", auth: "ai_err_auth", rate: "ai_err_rate", nosrc: "ai_err_nosrc", model: "ai_err_model", notext: "ai_err_notext", parse: "ai_err_parse", nokey: "ai_err_auth", size: "ai_err_generic", consent: "ai_err_generic" }[e.code] || "ai_err_generic", { msg: e.message });
  const creds = (feature) => ai.featureCreds ? ai.featureCreds(feature || "chat") : { provider: ai.getProvider(), apiKey: ai.getKey(ai.getProvider()), model: ai.getModel(ai.getProvider()) };
  const needKey = (c) => !ai.PROVIDERS[c.provider].noKey && !c.apiKey;
  const fmt = (x) => esc(x).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
  const ocrPageText = async (docId, n) => {
    const r = await db.kvGet("stats", `ocr:${docId}:${n}`, null);
    return r ? r.text || (r.words || []).map((w) => w.t).join(" ") : "";
  };
  async function rangeText(src, from, to) {
    const blob = await repo.getBlob(src.blobId);
    if (!blob) throw new ai.AiError("nosrc", "file missing");
    if (src.kind === "pdf") return ai.extractPdfText(blob, 2e7, { from, to, markers: true, pageFallback: (n) => ocrPageText(src.id, n) });
    if (src.kind === "pptx") {
      const { parsePptx } = __r("js/services/docparse.js");
      const r = await parsePptx(await blob.arrayBuffer());
      return (await Promise.all(r.slides.filter((x) => x.n >= from && x.n <= to).map(async (x) => `[\u0634\u0631\u064A\u062D\u0629 ${x.n}]
` + [x.title, ...x.lines, await ocrPageText(src.id, x.n)].join("\n")))).join("\n\n");
    }
    return null;
  }
  async function docText(d, status, big = false) {
    let text = d.textCache || "";
    if (big && d.kind === "pdf" && text.length >= 39e4) text = "";
    if (!text.trim() && d.kind === "pdf") {
      if (status) status.textContent = t("ai_reading_pdf");
      const blob = await repo.getBlob(d.blobId);
      if (!blob) throw new ai.AiError("nosrc", "file missing");
      text = await ai.extractPdfText(blob, big ? 2e7 : 4e5, { markers: true, pageFallback: (n) => ocrPageText(d.id, n) });
      if (text.trim() && text.length <= 4e5) await db.update("documents", d.id, { textCache: text }).catch(() => {
      });
    }
    if (!text.trim()) throw new ai.AiError("notext", "no text");
    return text;
  }
  const mkBtn = (cls, label, onClick, withIcon = true) => h("button", { class: "btn ai-btn " + cls, type: "button", title: label, onclick: (e) => {
    e.stopPropagation();
    onClick(e);
  }, html: (withIcon ? icon("ai") : "") + `<span>${esc(label)}</span>` });
  const aiPageBtn = (d) => aiAvailable(d) ? mkBtn("ghost", t("ai_btn"), () => aiMenu(d)) : h("span", { hidden: true });
  const aiGenBtn = (kind, opts = {}) => mkBtn("secondary", t(kind === "cards" ? "ai_gen_cards_btn" : "ai_gen_q_btn"), () => aiGenerate({ kind, ...opts }));
  const aiTileBtn = (d) => aiAvailable(d) ? h("button", { class: "aibtn ai-btn", type: "button", "aria-label": t("ai_btn"), title: t("ai_btn"), onclick: (e) => {
    e.stopPropagation();
    aiMenu(d);
  }, html: icon("ai") }) : null;
  function aiMenu(d, opts) {
    if (!guard()) return;
    const ar = (document.documentElement.lang || "ar") !== "en";
    const L = (a, e) => ar ? a : e;
    const cur = window.APEX_CURSOR;
    if (!(opts && opts.legacy) && cur && cur.docId === d.id && window.APEX_LIVE) {
      if (window.APEX_LIVE.active()) {
        toast(L("\u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629 \u0645\u0641\u062A\u0648\u062D\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 \u2014 \u0623\u063A\u0644\u0642\u0647\u0627 \u0623\u0648\u0644\u064B\u0627 \u0623\u0648 \u062A\u0627\u0628\u0639 \u0641\u064A\u0647\u0627.", "Voice chat is already open \u2014 close it first or continue there."), "err");
        return;
      }
      try {
        window.APEX_LIVE.open(null, { layout: "dock", autostart: false, onMore: () => aiMenu(d, { legacy: true }), onText: () => aiAsk(d) });
        return;
      } catch (e) {
        console.error(e);
        toast(L("\u062A\u0639\u0630\u0651\u0631 \u0641\u062A\u062D \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629 \u2014 \u0647\u0630\u0647 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0630\u0643\u0627\u0621 \u0644\u0644\u0645\u0644\u0641 \u0628\u062F\u0644\u064B\u0627 \u0645\u0646\u0647\u0627.", "Voice chat failed to open \u2014 here is the file AI menu instead."), "err");
      }
    }
    if (ai.ensureChatStyles) ai.ensureChatStyles();
    const ks = ai.keyStatus ? ai.keyStatus() : null;
    const keyBad = !!(ks && (ks.state === "nokey" || ks.state === "dead"));
    const offline = navigator.onLine === false;
    const note = h(
      "div",
      { class: "apex-keybar" + (keyBad || offline ? " bad" : ""), role: "status" },
      (ks ? ks.label : "") + (offline ? L(" \xB7 \u26A0 \u064A\u0628\u062F\u0648 \u0623\u0646\u0643 \u063A\u064A\u0631 \u0645\u062A\u0635\u0644: \u0645\u0627 \u064A\u062D\u062A\u0627\u062C \u0646\u062A \u0633\u064A\u0634\u0631\u062D \u0633\u0628\u0628 \u062A\u0648\u0642\u0641\u0647\u060C \u0648\u0627\u0644\u0645\u062D\u0644\u064A \u064A\u0639\u0645\u0644 \u0623\u0648\u0641\u0644\u0627\u064A\u0646.", " \xB7 \u26A0 You appear offline: online tools will explain, local ones still work.") : "")
    );
    const status = h("div", { class: "small", role: "status", style: { minHeight: "1.2em" } });
    const item = (ic, label, sub, fn, needsKey) => h("button", { class: "btn secondary apex-menu-item", type: "button", onclick: () => {
      if (needsKey && keyBad) {
        status.textContent = "";
        status.append(ks.label + " ", h("button", { class: "btn sm", type: "button", onclick: () => {
          m.close();
          if (window.APEX_AI_SETTINGS) window.APEX_AI_SETTINGS();
          else toast(L("\u0627\u0641\u062A\u062D \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2190 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0644\u0625\u0636\u0627\u0641\u0629 \u0645\u0641\u062A\u0627\u062D \u062C\u062F\u064A\u062F.", "Open Settings \u2192 AI to add a fresh key."), "err");
        } }, L("\u0641\u062A\u062D \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0641\u062A\u0627\u062D", "Open key settings")));
        return;
      }
      m.close();
      Promise.resolve().then(fn).catch((e) => {
        console.error(e);
        toast(errMsg(e), "err");
      });
    } }, h("span", { html: icon(ic) + `<span>${esc(label)}</span>` }), h("small", null, sub));
    const localSub = keyBad ? L("\u064A\u0639\u0645\u0644 \u0627\u0644\u0622\u0646 \u0645\u062D\u0644\u064A\u064B\u0627 \u0645\u0646 \u0646\u0635 \u0627\u0644\u0645\u0644\u0641 \u0628\u062F\u0648\u0646 \u0645\u0641\u062A\u0627\u062D (\u0627\u0633\u062A\u062E\u0644\u0627\u0635\u064A \u0645\u0648\u0633\u0648\u0645) \u2014 \u0648\u0628\u0645\u0641\u062A\u0627\u062D \u0635\u0627\u0644\u062D \u064A\u0643\u0648\u0646 \u0623\u062C\u0648\u062F", "Works now locally from the file text, no key (labelled extractive) \u2014 better with a valid key") : L("\u0628\u0645\u0641\u062A\u0627\u062D\u0643 \u0627\u0644\u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643", "With your key saved on your device");
    if (!(opts && opts.legacy) && window.ApexGenerate) {
      const needKeyToast = () => toast(ks ? ks.label : L("\u064A\u062D\u062A\u0627\u062C \u0645\u0641\u062A\u0627\u062D\u064B\u0627 \u0635\u0627\u0644\u062D\u064B\u0627", "Needs a valid key"), "err");
      (async () => {
        let file = null;
        try {
          const blob = await repo.getBlob(d.blobId);
          if (blob) file = new File([blob], d.name || "source", { type: d.mime || blob.type || "" });
        } catch (e) {
        }
        window.ApexGenerate.open("ppt", {
          file,
          sourceFolder: { subjectId: d.subjectId || null, folderId: d.folderId || null },
          fileName: d.name || "",
          prompt: L("\u0645\u0646 \u0645\u0644\u0641: ", "From file: ") + (d.name || ""),
          tools: [
            { label: "\u{1F4AC} " + L("\u0634\u0631\u062D \u2014 \u0627\u0633\u0623\u0644 \u0639\u0646 \u0627\u0644\u0645\u0644\u0641", "Explain \u2014 ask about the file"), sub: L("\u062F\u0631\u062F\u0634\u0629 \u0634\u0631\u062D: \u0627\u062E\u062A\u0631 Gemini \u0623\u0648 " + (ai.museName ? ai.museName() : "Muse"), "Explanation chat: choose Gemini or Muse"), fn: () => aiAsk(d) },
            { label: "\u{1F5C2}\uFE0F " + t("ai_menu_cards") + " \u2014 " + L("\u0645\u0639\u0627\u064A\u0646\u0629 \u0648\u062D\u0641\u0638 \u0641\u064A \u0628\u0637\u0627\u0642\u0627\u062A\u064A", "preview & save into my cards"), sub: L("\u0623\u0648 \u0628\u0644\u0627\u0637\u0629 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0623\u0639\u0644\u0627\u0647 \u0644\u0645\u0644\u0641 \u0643\u0627\u0645\u0644 \u0628\u0645\u0632\u0648\u0651\u062F\u0643 (\u0632\u0648\u0644\u0627\u064A/Gemini) \xB7 ", "Or the cards tile above for a complete file with your provider (Muse/Gemini) \xB7 ") + localSub, fn: () => aiGenerate({ kind: "cards", doc: d }) },
            { label: "\u2714\uFE0F " + t("ai_menu_questions") + " \u2014 " + L("\u0645\u0639\u0627\u064A\u0646\u0629 \u0648\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A", "preview & save into exams"), sub: L("\u0623\u0648 \u0628\u0644\u0627\u0637\u0629 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0623\u0639\u0644\u0627\u0647 \u0644\u0645\u0644\u0641 \u0643\u0627\u0645\u0644 \u0628\u0645\u0632\u0648\u0651\u062F\u0643 (\u0632\u0648\u0644\u0627\u064A/Gemini)", "Or the questions tile above for a complete file with your provider (Muse/Gemini)"), fn: () => keyBad ? needKeyToast() : aiGenerate({ kind: "questions", doc: d }) },
            { label: "\u2728 PPT Studio \u2014 " + L("\u0634\u0631\u0627\u0626\u062D \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641", "slides from this file"), sub: L("\u064A\u0639\u0645\u0644 \u0645\u062D\u0644\u064A\u064B\u0627 \u0623\u064A\u0636\u064B\u0627 \u0628\u062F\u0648\u0646 \u0645\u0641\u062A\u0627\u062D", "Also works locally without a key"), fn: () => aiSlides({ doc: d }) },
            { label: "\u{1F50A} " + L("\u062A\u0648\u0644\u064A\u062F \u0634\u0631\u062D \u0635\u0648\u062A\u064A", "Audio explanation"), sub: L("\u064A\u0641\u062A\u062D \u0635\u0641\u062D\u0629 \u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0635\u0648\u062A\u064A \u0648\u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0645\u062E\u062A\u0627\u0631 \u0641\u064A\u0647\u0627", "Opens the audio-explanation page with this file selected"), fn: () => {
              window.__alPreset = [d.id];
              go("audiolec/new");
            } }
          ]
        });
      })().catch((e) => {
        console.error(e);
        toast(errMsg(e), "err");
      });
      return;
    }
    const m = modal({
      title: `${t("ai_btn")} \u2014 ${d.name}`,
      wide: true,
      body: h(
        "div",
        { class: "apex-chat-full" },
        note,
        h(
          "div",
          { class: "apex-chat-log" },
          // v5.345 Fariss: «يظهر نفس خيارات زر التوليد القبيل» — the SAME six
          // generation options appear DIRECTLY in this menu as tiles (not one
          // item that opens the center first). Tapping a tile opens the center
          // preset to that kind, with this file as the source.
          (() => {
            const openKind = async (kind) => {
              if (!window.ApexGenerate) {
                toast(L("\u0645\u0631\u0643\u0632 \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u0644\u0645 \u064A\u064F\u062D\u0645\u0651\u0644 \u0628\u0639\u062F \u2014 \u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629.", "Generation center not loaded yet \u2014 refresh once."), "err");
                return;
              }
              let file = null;
              try {
                const blob = await repo.getBlob(d.blobId);
                if (blob) file = new File([blob], d.name || "source", { type: d.mime || blob.type || "" });
              } catch (e) {
              }
              m.close();
              const prompt = kind === "video-translate" || kind === "transcribe" ? "" : L("\u0645\u0646 \u0645\u0644\u0641: ", "From file: ") + (d.name || "");
              window.ApexGenerate.open(kind, { file, prompt, sourceFolder: { subjectId: d.subjectId || null, folderId: d.folderId || null } });
            };
            const kinds = [
              ["ppt", "\u{1F4CA}", L("\u0639\u0631\u0636 PPT \u0643\u0627\u0645\u0644", "Complete PPT")],
              ["cards", "\u{1F5C2}\uFE0F", L("\u062A\u0648\u0644\u064A\u062F \u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0631\u0627\u062C\u0639\u0629", "Generate flashcards")],
              ["questions", "\u2714\uFE0F", L("\u062A\u0648\u0644\u064A\u062F \u0623\u0633\u0626\u0644\u0629 \u0627\u0645\u062A\u062D\u0627\u0646", "Generate exam questions")],
              ["audio", "\u{1F50A}", L("\u0635\u0648\u062A / \u0634\u0631\u062D \u0635\u0648\u062A\u064A", "Audio / spoken lecture")],
              ["image", "\u{1F5BC}\uFE0F", L("\u0635\u0648\u0631\u0629", "Image")],
              ["video", "\u{1F3AC}", L("\u0641\u064A\u062F\u064A\u0648", "Video")],
              ["video-translate", "\u{1F39E}\uFE0F", L("\u062A\u0631\u062C\u0645\u0629 \u0641\u064A\u062F\u064A\u0648", "Video translation")],
              ["transcribe", "\u{1F399}\uFE0F", L("\u062A\u0641\u0631\u064A\u063A \u0635\u0648\u062A\u064A", "Transcription")]
            ];
            const grid = h(
              "div",
              { class: "apex-gen-kinds", style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(128px,1fr))", gap: "8px" } },
              ...kinds.map(([kind, ic, label]) => h("button", {
                class: "btn secondary apex-gen-kind",
                type: "button",
                "data-gen-kind": kind,
                style: { minHeight: "64px", fontWeight: "800", borderRadius: "14px" },
                onclick: () => {
                  Promise.resolve().then(() => openKind(kind)).catch((e) => {
                    console.error(e);
                    toast(errMsg(e), "err");
                  });
                }
              }, `${ic} ${label}`))
            );
            return h(
              "div",
              { class: "apex-gen-block" },
              h("div", { class: "small", style: { fontWeight: "800", margin: "2px 0 8px" } }, L("\u2728 \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u2014 \u0627\u062E\u062A\u0631 \u0627\u0644\u0646\u0648\u0639 (\u0628\u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0645\u0635\u062F\u0631\u064B\u0627\u060C \u0632\u0648\u0644\u0627\u064A/Muse \u0623\u0648 Gemini)", "\u2728 Generate \u2014 pick a kind (this file as source, Muse or Gemini)")),
              grid
            );
          })(),
          item("ai", t("ai_menu_ask"), keyBad ? L("\u064A\u062D\u062A\u0627\u062C \u0645\u0641\u062A\u0627\u062D\u064B\u0627 \u0635\u0627\u0644\u062D\u064B\u0627 \u2014 \u0627\u0636\u063A\u0637 \u0644\u0645\u0639\u0631\u0641\u0629 \u0627\u0644\u0633\u0628\u0628 \u0648\u0627\u0644\u062D\u0644", "Needs a valid key \u2014 tap for the reason and fix") : L("\u062F\u0631\u062F\u0634\u0629 \u0643\u0627\u0645\u0644\u0629 \u0627\u0644\u0634\u0627\u0634\u0629 \u0639\u0646 \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641", "Full-screen chat about this file"), () => aiAsk(d), true),
          item("cards", t("ai_menu_cards"), localSub, () => aiGenerate({ kind: "cards", doc: d })),
          item("check", t("ai_menu_questions"), keyBad ? L("\u064A\u062D\u062A\u0627\u062C \u0645\u0641\u062A\u0627\u062D\u064B\u0627 \u0635\u0627\u0644\u062D\u064B\u0627 \u2014 \u0627\u0636\u063A\u0637 \u0644\u0645\u0639\u0631\u0641\u0629 \u0627\u0644\u0633\u0628\u0628 \u0648\u0627\u0644\u062D\u0644", "Needs a valid key \u2014 tap for the reason and fix") : L("\u0628\u0645\u0641\u062A\u0627\u062D\u0643 \u0627\u0644\u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643", "With your key saved on your device"), () => aiGenerate({ kind: "questions", doc: d }), true),
          item("ai", L("PPT Studio \u2014 \u0634\u0631\u0627\u0626\u062D \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641", "PPT Studio \u2014 slides from this file"), L("\u064A\u0639\u0645\u0644 \u0645\u062D\u0644\u064A\u064B\u0627 \u0623\u064A\u0636\u064B\u0627 \u0628\u062F\u0648\u0646 \u0645\u0641\u062A\u0627\u062D", "Also works locally without a key"), () => aiSlides({ doc: d })),
          item("ai", L("\u062A\u0648\u0644\u064A\u062F \u0634\u0631\u062D \u0635\u0648\u062A\u064A", "Audio explanation"), L("\u064A\u0641\u062A\u062D \u0635\u0641\u062D\u0629 \u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0635\u0648\u062A\u064A \u0648\u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0645\u062E\u062A\u0627\u0631 \u0641\u064A\u0647\u0627", "Opens the audio-explanation page with this file selected"), () => {
            window.__alPreset = [d.id];
            go("audiolec/new");
            toast(L("\u0641\u062A\u062D\u062A \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0635\u0648\u062A\u064A \u0648\u0645\u0644\u0641\u0643 \u0645\u062E\u062A\u0627\u0631 \u0641\u064A\u0647.", "Opened audio explanation with your file selected."), "ok");
          })
        ),
        status
      ),
      actions: [{ label: t("close"), kind: "ghost" }]
    });
  }
  const MULM = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  function mergeBoxes(list) {
    let boxes = list.map((b) => ({ ...b }));
    let changed = true;
    const T = 3;
    while (changed) {
      changed = false;
      outer: for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        if (a.x0 <= b.x1 + T && b.x0 <= a.x1 + T && a.y0 <= b.y1 + T && b.y0 <= a.y1 + T) {
          boxes[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), ns: Math.max(a.ns, b.ns) };
          boxes.splice(j, 1);
          changed = true;
          break outer;
        }
      }
    }
    return boxes.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  }
  async function findVisualPages(blob, from, to, docId) {
    const { loadPdfjs } = __r("js/services/pdfjs-loader.js");
    const pdfjs = await loadPdfjs();
    const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false });
    const pdf = await task.promise;
    const lo = Math.max(1, from || 1), hi = Math.min(pdf.numPages, to || Infinity);
    const rows = [];
    const seen = /* @__PURE__ */ new Map();
    const seenAll = /* @__PURE__ */ new Map();
    const OPS = pdfjs.OPS;
    try {
      for (let n = lo; n <= hi; n++) {
        const pg = await pdf.getPage(n);
        const tc = await pg.getTextContent();
        let len = tc.items.map((i) => i.str).join("").trim().length;
        if (len < 40) {
          const o = await ocrPageText(docId, n);
          if (o && o.trim().length >= 40) len = o.trim().length;
        }
        const big = /* @__PURE__ */ new Set();
        const imgs = [];
        const vp = pg.getViewport({ scale: 1 });
        try {
          const ops = await pg.getOperatorList();
          const base = vp.transform;
          let ctm = [1, 0, 0, 1, 0, 0];
          const stack = [];
          for (let k = 0; k < ops.fnArray.length; k++) {
            const f = ops.fnArray[k];
            const a = ops.argsArray[k];
            let w, h2;
            if (f === OPS.save) {
              stack.push(ctm);
              continue;
            }
            if (f === OPS.restore) {
              if (stack.length) ctm = stack.pop();
              continue;
            }
            if (f === OPS.transform) {
              if (a && a.length === 6) ctm = MULM(ctm, a);
              continue;
            }
            if (f === OPS.paintFormXObjectBegin) {
              stack.push(ctm);
              if (a && a[0] && a[0].length === 6) ctm = MULM(ctm, a[0]);
              continue;
            }
            if (f === OPS.paintFormXObjectEnd) {
              if (stack.length) ctm = stack.pop();
              continue;
            }
            if (f === OPS.paintInlineImageXObject) {
              const im = a && a[0];
              if (!im) continue;
              w = im.width;
              h2 = im.height;
            } else if (f === OPS.paintImageXObject || f === OPS.paintImageMaskXObject) {
              w = a && a[1];
              h2 = a && a[2];
            } else continue;
            const id = w + "x" + h2;
            if (w >= 200 && h2 >= 200 && w * h2 >= 6e4) big.add(id);
            if (f !== OPS.paintImageMaskXObject && w >= 120 && h2 >= 120 && w * h2 >= 3e4) {
              const T = MULM(base, ctm);
              const xs = [], ys = [];
              [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([u, v]) => {
                xs.push(T[0] * u + T[2] * v + T[4]);
                ys.push(T[1] * u + T[3] * v + T[5]);
              });
              const x0 = Math.max(0, Math.min(...xs)), y0 = Math.max(0, Math.min(...ys)), x1 = Math.min(vp.width, Math.max(...xs)), y1 = Math.min(vp.height, Math.max(...ys));
              if (x1 - x0 >= 30 && y1 - y0 >= 30) imgs.push({ id, x0, y0, x1, y1, ns: w / (x1 - x0) });
            }
          }
        } catch (e) {
        }
        big.forEach((id) => seen.set(id, (seen.get(id) || 0) + 1));
        new Set(imgs.map((x) => x.id)).forEach((id) => seenAll.set(id, (seenAll.get(id) || 0) + 1));
        rows.push({ n, len, big, imgs, pw: vp.width, ph: vp.height });
        try {
          pg.cleanup();
        } catch (e) {
        }
      }
    } finally {
      try {
        await task.destroy();
      } catch (e) {
      }
    }
    const total = rows.length;
    const repeated = (id) => total >= 6 && seen.get(id) > total * 0.4;
    const repeatedAll = (id) => total >= 6 && seenAll.get(id) > total * 0.4;
    const out = [];
    out.embed = [];
    out.scan = [];
    for (const r of rows) {
      const own = [...r.big].filter((id) => !repeated(id));
      if (r.len < 40) {
        out.push({ n: r.n, why: "scan" });
        out.scan.push(r.n);
      } else if (own.length) out.push({ n: r.n, why: "image" });
      const boxes = mergeBoxes(r.imgs.filter((x) => !repeatedAll(x.id)).map(({ x0, y0, x1, y1, ns }) => ({ x0, y0, x1, y1, ns })));
      if (boxes.length) out.embed.push({ n: r.n, boxes, pw: r.pw, ph: r.ph });
    }
    return out;
  }
  async function renderRegion(pg, x0, y0, w, h2, s, maxSide = 5200) {
    s = Math.min(Math.max(0.5, s), 8);
    const long = Math.max(w, h2) * s;
    if (long > maxSide) s = maxSide / Math.max(w, h2);
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(w * s));
    cv.height = Math.max(1, Math.round(h2 * s));
    const cx = cv.getContext("2d");
    cx.fillStyle = "#fff";
    cx.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: cx, viewport: pg.getViewport({ scale: s, offsetX: -x0 * s, offsetY: -y0 * s }) }).promise;
    const png = cv.width * cv.height <= 25e5;
    const blob = await new Promise((res) => cv.toBlob(res, png ? "image/png" : "image/jpeg", 0.95));
    const data = new Uint8Array(await blob.arrayBuffer());
    const r = { data, mime: png ? "image/png" : "image/jpeg", w: cv.width, h: cv.height };
    cv.width = cv.height = 0;
    return r;
  }
  async function pdfAssets(blob, vis, { mode = "img", forced = [] } = {}) {
    const { loadPdfjs } = __r("js/services/pdfjs-loader.js");
    const pdfjs = await loadPdfjs();
    const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false });
    const pdf = await task.promise;
    const out = [];
    const emb = new Map((vis.embed || []).map((e) => [e.n, e]));
    const scan = new Set(vis.scan || []);
    const pages = [.../* @__PURE__ */ new Set([...emb.keys(), ...scan, ...forced])].filter((n) => n >= 1 && n <= pdf.numPages).sort((a, b) => a - b);
    try {
      for (const n of pages) {
        const pg = await pdf.getPage(n);
        const vp = pg.getViewport({ scale: 1 });
        const e = emb.get(n);
        const whole = forced.includes(n) || mode === "page" || !e;
        try {
          if (whole) {
            const ns = e ? Math.max(...e.boxes.map((b) => b.ns)) : 0;
            const s = ns > 0 ? Math.max(ns, 2) : Math.min(4, 3200 / Math.max(vp.width, vp.height));
            out.push({ n, part: 1, whole: true, ...await renderRegion(pg, 0, 0, vp.width, vp.height, s) });
          } else {
            let k = 0;
            for (const b of e.boxes) out.push({ n, part: ++k, whole: false, ...await renderRegion(pg, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, b.ns) });
          }
        } catch (err) {
          console.error("copy page image failed", n, err);
          out.failed = (out.failed || []).concat(n);
        }
        try {
          pg.cleanup();
        } catch (e2) {
        }
      }
    } finally {
      try {
        await task.destroy();
      } catch (e) {
      }
    }
    return out;
  }
  function emfAspect(bytes) {
    try {
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (dv.getUint32(0, true) !== 1) return 0;
      const w = dv.getInt32(16, true) - dv.getInt32(8, true), hh = dv.getInt32(20, true) - dv.getInt32(12, true);
      return w > 0 && hh > 0 ? w / hh : 0;
    } catch (e) {
      return 0;
    }
  }
  async function pptxAssets(zip, embedRows) {
    const out = [];
    for (const r of embedRows) {
      let part = 0;
      for (const f of r.files) {
        const z = zip.file(f);
        if (!z) continue;
        const ext = ((f.match(/\.([a-z0-9]+)$/i) || [])[1] || "").toLowerCase();
        const bytes = await z.async("uint8array");
        const mime = ext === "png" ? "image/png" : ext === "gif" ? "image/gif" : ext === "webp" ? "image/webp" : ext === "emf" ? "image/x-emf" : "image/jpeg";
        let w = 4, h2 = 3;
        if (ext === "emf") {
          const a = emfAspect(bytes);
          if (a) {
            w = a;
            h2 = 1;
          }
        }
        try {
          const bmp = await createImageBitmap(new Blob([bytes], { type: mime }));
          w = bmp.width;
          h2 = bmp.height;
          bmp.close && bmp.close();
        } catch (e) {
        }
        out.push({ n: r.n, part: ++part, whole: false, data: bytes, mime, w, h: h2 });
      }
    }
    return out;
  }
  const parsePageList = (s) => {
    const set = /* @__PURE__ */ new Set();
    String(s || "").split(/[\s,;،]+/).forEach((p) => {
      const m = p.match(/^(\d{1,4})(?:[-–](\d{1,4}))?$/);
      if (m) {
        const a = +m[1], b = m[2] ? +m[2] : a;
        for (let k = Math.min(a, b); k <= Math.max(a, b) && set.size < 400; k++) set.add(k);
      }
    });
    return [...set];
  };
  function insertVisualSlides(slides, assets, ar, kind, span) {
    if (!assets || !assets.length) return slides;
    const head = slides[0] && slides[0].layout === "title" ? [slides[0]] : [];
    const rest = slides.slice(head.length);
    const cntByPage = {};
    assets.forEach((a) => {
      cntByPage[a.n] = (cntByPage[a.n] || 0) + 1;
    });
    const unitAr = kind === "pptx" ? "\u0627\u0644\u0634\u0631\u064A\u062D\u0629" : "\u0627\u0644\u0635\u0641\u062D\u0629", unitEn = kind === "pptx" ? "slide" : "page";
    const bil = slides.some((x) => x.layout === "bilingual");
    const mk = (a) => ({ layout: "image", title: (bil ? `Source ${unitEn} ${a.n} | ${unitAr} ${a.n} \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631` : ar ? `${unitAr} ${a.n} \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631` : `Source ${unitEn} ${a.n}`) + (cntByPage[a.n] > 1 ? ` (${a.part}/${cntByPage[a.n]})` : ""), images: [{ data: a.data, mime: a.mime, w: a.w, h: a.h, alt: `${unitEn} ${a.n}` }], pg: [a.n], notes: "" });
    const pending = assets.slice().sort((a, b) => a.n - b.n || a.part - b.part);
    const outS = [...head];
    const known = rest.some((s) => s.pg && s.pg.length);
    if (!known) {
      const lo = span && span.lo || 1;
      const hi = Math.max(span && span.hi || 0, ...pending.map((a) => a.n), lo);
      const total = rest.length;
      const pos = (a) => Math.min(total, Math.max(1, Math.ceil((a.n - lo + 1) / (hi - lo + 1) * total)));
      rest.forEach((s, i) => {
        outS.push(s);
        pending.filter((a) => pos(a) === i + 1 && !a._d).forEach((a) => {
          a._d = true;
          outS.push(mk(a));
        });
      });
      pending.filter((a) => !a._d).forEach((a) => outS.push(mk(a)));
      return outS;
    }
    const flush = (cond) => {
      while (pending.length && cond(pending[0])) outS.push(mk(pending.shift()));
    };
    let prevMax = 0;
    for (const s of rest) {
      const has = s.pg && s.pg.length;
      const kmin = has ? Math.min(...s.pg) : prevMax, kmax = has ? Math.max(...s.pg) : prevMax;
      flush((a) => a.n < kmin);
      outS.push(s);
      flush((a) => a.n <= kmax);
      prevMax = Math.max(prevMax, kmax);
    }
    flush(() => true);
    return outS;
  }
  async function pdfPageCount(blob) {
    const { loadPdfjs } = __r("js/services/pdfjs-loader.js");
    const pdfjs = await loadPdfjs();
    const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false });
    try {
      return (await task.promise).numPages;
    } finally {
      try {
        await task.destroy();
      } catch (e) {
      }
    }
  }
  async function renderPagesJpeg(blob, pages, maxW = 1100) {
    const { loadPdfjs } = __r("js/services/pdfjs-loader.js");
    const pdfjs = await loadPdfjs();
    const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false });
    const pdf = await task.promise;
    const out = {};
    try {
      for (const n of pages) {
        const pg = await pdf.getPage(n);
        const base = pg.getViewport({ scale: 1 });
        const vp = pg.getViewport({ scale: Math.min(2.2, maxW / base.width) });
        const cv = document.createElement("canvas");
        cv.width = Math.ceil(vp.width);
        cv.height = Math.ceil(vp.height);
        await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
        out[n] = cv.toDataURL("image/jpeg", 0.72).split(",")[1];
        cv.width = cv.height = 0;
        try {
          pg.cleanup();
        } catch (e) {
        }
      }
    } finally {
      try {
        await task.destroy();
      } catch (e) {
      }
    }
    return out;
  }
  async function findVisualSlides(blob, from, to) {
    const JSZip = window.JSZip;
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => Number(a.match(/(\d+)\.xml/)[1]) - Number(b.match(/(\d+)\.xml/)[1]));
    const lo = Math.max(1, from || 1), hi = Math.min(names.length, to || Infinity);
    const rows = [];
    const useCount = /* @__PURE__ */ new Map();
    for (let i = lo; i <= hi; i++) {
      const nm = names[i - 1];
      const xml = await zip.file(nm).async("string");
      const text = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join("").trim();
      const relF = zip.file(nm.replace("slides/", "slides/_rels/") + ".rels");
      const files = /* @__PURE__ */ new Set();
      if (relF) {
        const rx = await relF.async("string");
        for (const m of rx.matchAll(/Target="([^"]+)"/g)) {
          const t2 = m[1];
          if (/media\/[^"]+\.(png|jpe?g|webp|gif|emf)$/i.test(t2)) files.add("ppt/" + t2.replace(/^(\.\.\/)+/, ""));
        }
      }
      files.forEach((f) => useCount.set(f, (useCount.get(f) || 0) + 1));
      rows.push({ n: i, len: text.length, files: [...files] });
    }
    const total = rows.length;
    const out = [];
    const embedRows = [];
    for (const r of rows) {
      const own = [], emb = [];
      for (const f of r.files) {
        if (total >= 6 && useCount.get(f) > total * 0.4) continue;
        const z = zip.file(f);
        if (!z) continue;
        const buf = await z.async("uint8array");
        if (buf.length >= 15e3) own.push({ f, size: buf.length });
        if (buf.length >= 6e3) emb.push(f);
      }
      if (own.length) out.push({ n: r.n, why: r.len < 40 ? "scan" : "image", files: own.sort((a, b) => b.size - a.size).slice(0, 3).map((x) => x.f) });
      if (emb.length) embedRows.push({ n: r.n, files: emb });
    }
    return { rows: out, embedRows, zip };
  }
  async function slideImagesJpeg(zip, rows, maxW = 1100) {
    const out = {};
    const kept = [];
    for (const r of rows) {
      const list = [];
      for (const f of r.files) {
        try {
          const bmp = await createImageBitmap(new Blob([await zip.file(f).async("uint8array")]));
          if (bmp.width < 200 || bmp.height < 200) {
            bmp.close && bmp.close();
            continue;
          }
          const k = Math.min(1, maxW / bmp.width);
          const cv = document.createElement("canvas");
          cv.width = Math.round(bmp.width * k);
          cv.height = Math.round(bmp.height * k);
          const cx = cv.getContext("2d");
          cx.fillStyle = "#fff";
          cx.fillRect(0, 0, cv.width, cv.height);
          cx.drawImage(bmp, 0, 0, cv.width, cv.height);
          list.push(cv.toDataURL("image/jpeg", 0.75).split(",")[1]);
          bmp.close && bmp.close();
          cv.width = cv.height = 0;
        } catch (e) {
        }
      }
      if (list.length) {
        out[r.n] = list;
        kept.push(r.n);
      }
    }
    return { images: out, pages: kept };
  }
  const pageList = (arr) => {
    const a = [...arr].sort((x, y) => x - y);
    const r = [];
    for (let i = 0; i < a.length; i++) {
      let j = i;
      while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++;
      r.push(j > i ? `${a[i]}\u2013${a[j]}` : `${a[i]}`);
      i = j;
    }
    return r.join(", ");
  };
  function ensurePptFormStyles() {
    if (document.getElementById("apex-ppt-form-css")) return;
    const st = document.createElement("style");
    st.id = "apex-ppt-form-css";
    st.textContent = [
      "[data-ppt-studio-form]{display:flex;flex-direction:column;gap:10px;min-width:0}",
      "[data-ppt-studio-form] .field{margin:0;min-width:0}",
      "[data-ppt-studio-form] .field>label{display:block;margin-bottom:5px;font-weight:650}",
      "[data-ppt-studio-form] select,[data-ppt-studio-form] input:not([type=checkbox]),[data-ppt-studio-form] textarea{width:100%;min-width:0;box-sizing:border-box}",
      ".ppt-basics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
      ".ppt-design{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
      ".ppt-design .ppt-font-field{grid-column:1/-1}",
      ".ppt-check{display:flex!important;flex-wrap:nowrap!important;align-items:flex-start!important;gap:8px!important;min-height:44px;margin:0!important;cursor:pointer;text-align:start}",
      ".ppt-check>input[type=checkbox]{flex:0 0 auto!important;width:24px!important;height:24px!important;min-height:0!important;margin:2px 0 0!important;padding:0!important}",
      ".ppt-check>span{flex:1 1 auto;min-width:0;line-height:1.55;overflow-wrap:break-word}",
      ".ppt-prof{padding:10px 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface2,transparent)}",
      ".ppt-advanced{border:1px solid var(--border);border-radius:12px;padding:0 12px}",
      ".ppt-advanced>summary{display:flex;align-items:center;gap:8px;min-height:48px;cursor:pointer;font-weight:750;list-style-position:inside}",
      ".ppt-advanced>summary .ppt-adv-hint{font-weight:400;font-size:.82rem;opacity:.72;min-width:0;overflow-wrap:break-word}",
      ".ppt-advanced-body{display:flex;flex-direction:column;gap:10px;padding:2px 0 12px;min-width:0}",
      ".ppt-advanced:not([open])>.ppt-advanced-body{display:none!important}",
      ".ppt-advanced-body details:not([open])>.grid{display:none!important}",
      ".ppt-advanced>summary>span:first-child{flex:0 0 auto;white-space:nowrap}",
      ".ppt-advanced-body details{margin:0}",
      ".ppt-advanced-body details>summary{display:flex;align-items:center;min-height:44px;cursor:pointer;font-weight:700}",
      ".ppt-advanced-body .grid.cols-3{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
      ".ppt-advanced-body .grid.cols-3>input[type=password]{grid-column:1/-1;grid-row:2}",
      ".ppt-range{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center}",
      ".ppt-range input{min-width:0}",
      "[data-anatomy-fields]{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
      "[data-anatomy-fields][hidden]{display:none!important}",
      ".ppt-snap-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px}",
      ".ppt-snap-row .ppt-check{min-height:44px;align-items:center!important}",
      ".ppt-snap-row .ppt-check>input[type=checkbox]{margin-top:0!important}",
      ".ppt-actions{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:var(--surface);padding:8px 0 2px;margin:0}",
      ".ppt-actions .btn{min-height:48px}",
      ".ppt-actions .ppt-generate{flex:1 1 180px}",
      ".ppt-actions .ppt-elapsed{flex:1 1 100%;order:3}",
      "@media(max-width:340px){.ppt-basics,.ppt-design{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ppt-advanced{padding:0 10px}}",
      "@media(min-width:700px){.modal.wide:has([data-ppt-studio-form]){width:min(920px,calc(100vw - 32px));max-width:min(920px,calc(100vw - 32px))}.ppt-design{grid-template-columns:repeat(3,minmax(0,1fr))}.ppt-design .ppt-font-field{grid-column:auto}.ppt-advanced-body .grid.cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}.ppt-advanced-body .grid.cols-3>input[type=password]{grid-column:auto;grid-row:auto}}"
    ].join("\n");
    document.head.append(st);
  }
  let __psLoad = null;
  function loadPptStudio() {
    if (window.ApexPptStudio) return Promise.resolve(window.ApexPptStudio);
    if (!__psLoad) __psLoad = new Promise((res, rej) => {
      const sc = document.createElement("script");
      sc.src = "apex-ppt-studio.js?v=5.304";
      sc.onload = () => window.ApexPptStudio ? res(window.ApexPptStudio) : rej(new Error("ppt studio module missing"));
      sc.onerror = () => {
        __psLoad = null;
        sc.remove();
        rej(new Error("ppt studio load failed"));
      };
      document.head.append(sc);
    });
    return __psLoad;
  }
  window.__apexPptStudioLoad = loadPptStudio;
  function saveStudioDraft(PS, slides, name, L) {
    const drafts = PS.listDrafts();
    const same = drafts.find((d) => d.name === name);
    if (same && !window.confirm(L(`\u062A\u0648\u062C\u062F \u0645\u0633\u0648\u062F\u0629 \u0628\u0646\u0641\u0633 \u0627\u0644\u0627\u0633\u0645 \xAB${name}\xBB. \u0627\u0633\u062A\u0628\u062F\u0627\u0644\u0647\u0627 \u0628\u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629\u061F`, `A draft named "${name}" exists. Replace it with the current version?`))) return null;
    const rec = PS.saveDraft({ id: same ? same.id : "draft-" + Date.now().toString(36), name, slides });
    toast(L("\u062D\u064F\u0641\u0638\u062A \u0627\u0644\u0645\u0633\u0648\u062F\u0629 \u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u2014 \u062A\u0627\u0628\u0639\u0647\u0627 \u0645\u0646 PPT Studio", "Draft saved offline \u2014 continue it from PPT Studio"), "ok");
    return rec;
  }
  async function openDeckEditor({ slides, name, draftId = null }) {
    const ar = (document.documentElement.lang || "ar") !== "en";
    const L = (a, e) => ar ? a : e;
    const PS = await loadPptStudio();
    const nameIn = h("input", { type: "text", value: name || "slides", "aria-label": L("\u0627\u0633\u0645 \u0627\u0644\u0639\u0631\u0636", "Deck name"), style: { direction: "auto" } });
    const host = h("div", { class: "mt" });
    const status = h("div", { class: "small muted mt-s", dir: "auto" });
    let fontScale = 1.3;
    try {
      const v = Number(localStorage.getItem("apex-ppt-font-scale"));
      if (v >= 0.85 && v <= 1.8) fontScale = v;
    } catch (e) {
    }
    const build = async () => {
      const pick = slides.filter((x) => x._keep !== false);
      if (!pick.length) throw new Error(L("\u0627\u062E\u062A\u0631 \u0634\u0631\u064A\u062D\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644", "Pick at least one slide"));
      if (!window.ApexStudio && window.__apexStudioLoad) await window.__apexStudioLoad();
      const blob = await pw.buildPptx(pick, {
        targetSlides: pick.length,
        preserveSlides: true,
        userEdited: true,
        templateMode: "F",
        title: nameIn.value.trim() || pick[0].title,
        logo: true,
        JSZip: window.JSZip,
        fontScale
      });
      const base = (nameIn.value.trim() || "slides").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 80) || "slides";
      return new File([blob], base + ".pptx", { type: blob.type || "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
    };
    const dlBtn = h("button", { class: "btn", type: "button", onclick: async () => {
      try {
        const f = await build();
        const url = URL.createObjectURL(f);
        const a = h("a", { href: url, download: f.name });
        document.body.append(a);
        a.click();
        setTimeout(() => {
          a.remove();
          URL.revokeObjectURL(url);
        }, 4e3);
        status.textContent = L("\u062A\u0645 \u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0645\u0644\u0641: ", "Downloaded: ") + f.name;
      } catch (e) {
        console.error(e);
        status.textContent = String(e && e.message || e);
      }
    } }, L("\u062A\u0646\u0632\u064A\u0644 PPTX", "Download PPTX"));
    const saveLibBtn = h("button", { class: "btn secondary", type: "button", onclick: async () => {
      try {
        const f = await build();
        const docs = await db.getAll("documents");
        if (docs.some((d) => d.name === f.name) && !await askConfirm(L(`\u064A\u0648\u062C\u062F \u0645\u0644\u0641 \u0628\u0646\u0641\u0633 \u0627\u0644\u0627\u0633\u0645 \xAB${f.name}\xBB \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629. \u0627\u0644\u062D\u0641\u0638 \u0633\u064A\u0636\u064A\u0641 \u0646\u0633\u062E\u0629 \u062C\u062F\u064A\u062F\u0629 \u0648\u0644\u0646 \u064A\u0645\u0633\u062D \u0627\u0644\u0642\u062F\u064A\u0645\u0629. \u0645\u062A\u0627\u0628\u0639\u0629\u061F`, `A file named "${f.name}" already exists. Saving adds a new copy and keeps the old one. Continue?`))) return;
        const rec = await repo.addDocumentFromFile(f, {});
        toast(L("\u062A\u0645 \u0627\u0644\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629", "Saved to the library"), "ok");
        status.textContent = "";
        status.append(h("a", { href: `#/library/doc/${rec.id}` }, L("\u0641\u062A\u062D \u0627\u0644\u0634\u0631\u0627\u0626\u062D", "Open the slides")));
      } catch (e) {
        console.error(e);
        status.textContent = String(e && e.message || e);
      }
    } }, L("\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629", "Save to library"));
    const body = h(
      "div",
      { "data-ppt-deck-editor": "1" },
      h("div", { class: "field" }, h("label", null, L("\u0627\u0633\u0645 \u0627\u0644\u0639\u0631\u0636", "Deck name")), nameIn),
      host,
      h("div", { class: "row gap-s mt wrap" }, dlBtn, saveLibBtn),
      status
    );
    const m = modal({ title: L("PPT Studio \u2014 \u062A\u062D\u0631\u064A\u0631 \u0627\u0644\u0639\u0631\u0636", "PPT Studio \u2014 edit deck"), wide: true, body, actions: [{ label: t("close"), kind: "ghost" }] });
    PS.mountEditor(host, {
      slides,
      getFontScale: () => fontScale,
      setFontScale: (v) => {
        fontScale = v;
        try {
          localStorage.setItem("apex-ppt-font-scale", String(v));
        } catch (e) {
        }
      },
      onChange: () => {
      },
      onSaveDraft: () => {
        const rec = saveStudioDraft(PS, slides, nameIn.value.trim() || "slides", L);
        if (rec) draftId = rec.id;
      }
    });
    return m;
  }
  async function openPptStudio({ mode = "create" } = {}) {
    const ar = (document.documentElement.lang || "ar") !== "en";
    const L = (a, e) => ar ? a : e;
    const [allDocs, PS] = await Promise.all([db.getAll("documents"), loadPptStudio().catch(() => null)]);
    const pptxDocs = allDocs.filter((d) => d.kind === "pptx");
    const drafts = PS ? PS.listDrafts() : [];
    const body = h("div", { "data-ppt-studio-home": "1" });
    const m = modal({ title: L("PPT Studio \u2014 \u0625\u0646\u0634\u0627\u0621 \u0648\u062A\u062D\u0631\u064A\u0631 \u0627\u0644\u0639\u0631\u0648\u0636", "PPT Studio \u2014 create & edit decks"), wide: true, body, actions: [{ label: t("close"), kind: "ghost" }] });
    const row = (title, sub, buttons) => h(
      "div",
      { class: "list-item", style: { alignItems: "center", gap: "10px" } },
      h("div", { class: "grow", style: { direction: "auto" } }, h("b", null, title), sub ? h("div", { class: "small muted" }, sub) : null),
      h("div", { class: "row gap-s wrap" }, buttons)
    );
    const btn = (label, fn, cls) => h("button", { class: "btn " + (cls || "secondary") + " sm", type: "button", onclick: () => {
      m.close();
      fn();
    } }, label);
    body.append(
      h("h4", null, L("\u0625\u0646\u0634\u0627\u0621 \u062C\u062F\u064A\u062F", "Create new")),
      row(
        L("\u0645\u0646 \u0645\u0648\u0636\u0648\u0639 \u0623\u0648 \u0645\u0644\u0641 (\u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A)", "From a topic or file (AI)"),
        L("\u0646\u0645\u0648\u0630\u062C \u0648\u0627\u062D\u062F: \u0623\u0633\u0627\u0633\u064A \u0638\u0627\u0647\u0631 \u0648\u0645\u062A\u0642\u062F\u0645 \u0645\u0637\u0648\u064A", "One form: basics visible, advanced collapsed"),
        [btn(L("\u0627\u0628\u062F\u0623", "Start"), () => aiSlides({ doc: null }), "")]
      ),
      row(
        L("\u0639\u0631\u0636 \u0641\u0627\u0631\u063A (\u062A\u062D\u0631\u064A\u0631 \u064A\u062F\u0648\u064A \u0623\u0648\u0641\u0644\u0627\u064A\u0646)", "Blank deck (manual editing, offline)"),
        L("\u0628\u062F\u0648\u0646 \u0645\u0641\u062A\u0627\u062D \u0648\u0628\u062F\u0648\u0646 \u0646\u062A", "No key, no internet"),
        [btn(L("\u0627\u0628\u062F\u0623", "Start"), () => openDeckEditor({ name: L("\u0639\u0631\u0636 \u062C\u062F\u064A\u062F", "New deck"), slides: [
          { layout: "title", kind: "title", title: L("\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0639\u0631\u0636", "Deck title"), subtitle: "", notes: "", pg: [], _edited: true },
          { layout: "bullets", kind: "content", title: L("\u0634\u0631\u064A\u062D\u0629 \u0623\u0648\u0644\u0649", "First slide"), bullets: [L("\u0627\u0643\u062A\u0628 \u0647\u0646\u0627", "Write here")], notes: "", pg: [], _edited: true }
        ] }), "")]
      ),
      h("h4", { class: "mt" }, L("\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062A\u062D\u0631\u064A\u0631 (\u0645\u0633\u0648\u062F\u0627\u062A \u0623\u0648\u0641\u0644\u0627\u064A\u0646)", "Continue editing (offline drafts)")),
      ...drafts.length ? drafts.map((d) => row(
        d.name,
        `${d.slides.length} ${L("\u0634\u0631\u064A\u062D\u0629", "slides")} \xB7 ${new Date(d.updated).toLocaleString()}`,
        [
          btn(L("\u0645\u062A\u0627\u0628\u0639\u0629", "Continue"), () => openDeckEditor({ slides: JSON.parse(JSON.stringify(d.slides)), name: d.name, draftId: d.id })),
          h("button", { class: "btn ghost sm", type: "button", "aria-label": L("\u062D\u0630\u0641 \u0627\u0644\u0645\u0633\u0648\u062F\u0629", "Delete draft"), onclick: (e) => {
            if (!window.confirm(L("\u062D\u0630\u0641 \u0647\u0630\u0647 \u0627\u0644\u0645\u0633\u0648\u062F\u0629 \u0646\u0647\u0627\u0626\u064A\u0627\u064B\u061F", "Delete this draft permanently?"))) return;
            PS.deleteDraft(d.id);
            e.target.closest(".list-item").remove();
          } }, "\u{1F5D1}")
        ]
      )) : [h("p", { class: "small muted" }, L("\u0644\u0627 \u0645\u0633\u0648\u062F\u0627\u062A \u0628\u0639\u062F \u2014 \u0627\u062D\u0641\u0638 \u0645\u0633\u0648\u062F\u0629 \u0645\u0646 \u0627\u0644\u0645\u062D\u0631\u0631 \u0648\u0633\u062A\u062C\u062F\u0647\u0627 \u0647\u0646\u0627 \u0623\u0648\u0641\u0644\u0627\u064A\u0646.", "No drafts yet \u2014 save one from the editor and it will be here offline."))],
      h("h4", { class: "mt" }, L("\u0639\u0631\u0648\u0636 \u0645\u062D\u0641\u0648\u0638\u0629 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629", "Decks saved in the library")),
      ...pptxDocs.length ? pptxDocs.slice(0, 20).map((d) => row(
        d.name,
        "",
        [
          btn(L("\u0641\u062A\u062D \u0627\u0644\u0642\u0627\u0631\u0626", "Open reader"), () => go("library/doc/" + d.id)),
          btn(L("\u0634\u0631\u0627\u0626\u062D \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641", "Slides from this file"), () => aiSlides({ doc: d }))
        ]
      )) : [h("p", { class: "small muted" }, L("\u0644\u0627 \u0639\u0631\u0648\u0636 PPTX \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0628\u0639\u062F.", "No PPTX decks in the library yet."))]
    );
    if (mode === "open") body.scrollTop = 0;
    return m;
  }
  window.apexAiSlidesFromText = (o) => aiSlides(o);
  async function aiSlides({ doc = null, text: presetText = null, name = "" } = {}) {
    if (!guard()) return;
    const ar = (document.documentElement.lang || "ar") !== "en";
    const L = (a, e) => ar ? a : e;
    const [allDocs, subjects] = await Promise.all([db.getAll("documents"), db.getAll("subjects")]);
    const docs = allDocs.filter((x) => KINDS.includes(x.kind));
    const docSel = h("select", null, (presetText ? [h("option", { value: "__text__", selected: true }, L("\u0646\u0635 \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629: ", "Lecture text: ") + name)] : []).concat([h("option", { value: "__topic__", selected: !doc && !presetText }, L("\u0645\u0648\u0636\u0648\u0639 (\u0628\u062F\u0648\u0646 \u0645\u0644\u0641)", "Topic (no file)"))]).concat(apexSrcOptions(docs, doc && doc.id)));
    const topicIn = h("input", { type: "text", placeholder: L("\u0645\u062B\u0627\u0644: \u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0645\u0646\u0627\u0639\u064A\u060C \u0627\u0644\u0623\u0646\u064A\u0645\u064A\u0627\u060C \u0627\u0644\u0641\u0637\u0631\u064A\u0627\u062A", "e.g. Immune system, anemia, fungi"), style: { direction: "auto" } });
    const topicBox = h("div", { class: "field", hidden: docSel.value !== "__topic__" }, h("label", null, L("\u0627\u0644\u0645\u0648\u0636\u0648\u0639", "Topic")), topicIn);
    let styleObj = null;
    let verbTouched = false;
    let fsPrompt = null;
    const unitWord = (kind, isAr) => kind === "pptx" ? isAr ? "\u0627\u0644\u0634\u0631\u0627\u0626\u062D" : "slides" : isAr ? "\u0627\u0644\u0635\u0641\u062D\u0627\u062A" : "pages";
    const verbCb = h("input", { type: "checkbox", checked: false });
    const verbBox = h("div", null, h("label", { class: "ppt-check" }, verbCb, h("span", { class: "small", dir: "auto" }, L("\u0646\u0642\u0644 \u062D\u0631\u0641\u064A \u0643\u0627\u0645\u0644: \u064A\u064F\u0646\u0642\u0644 \u0643\u0644 \u062D\u0631\u0641 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0628\u0644\u0627 \u0627\u062E\u062A\u0635\u0627\u0631 \u0648\u0644\u0627 \u062D\u0630\u0641 \u0648\u0644\u0627 \u0625\u0636\u0627\u0641\u0629 (\u064A\u064F\u0641\u0639\u064E\u0651\u0644 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0625\u0630\u0627 \u0637\u0644\u0628\u062A\u064E \u0630\u0644\u0643 \u0635\u0631\u0627\u062D\u0629\u064B \u0641\u064A \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u0627\u062A\u061B \u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u064A\u0639\u0645\u0644 \u0641\u064A \u0648\u0636\u0639 \u0639\u0627\u062F\u064A)", "Verbatim: every character of the source is carried over, nothing shortened, dropped or added (switches on only when your instructions explicitly ask for it; requests for an explanation work in normal mode)"))));
    const embedCb = h("input", { type: "checkbox", checked: true });
    const logoCb = h("input", { type: "checkbox", checked: true });
    const snapSel = h("select", null, h("option", { value: "img" }, L("\u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u062C\u062F\u0627\u0648\u0644 \u0627\u0644\u0645\u0635\u0648\u0651\u0631\u0629 \u0628\u062F\u0642\u062A\u0647\u0627 \u0627\u0644\u0623\u0635\u0644\u064A\u0629", "Pictures and picture-tables at their original resolution")), h("option", { value: "page" }, L("\u0627\u0644\u0635\u0641\u062D\u0629 \u0643\u0627\u0645\u0644\u0629 (\u0644\u0642\u0637\u0629 \u0639\u0627\u0644\u064A\u0629 \u0627\u0644\u062F\u0642\u0629) \u0644\u0643\u0644 \u0635\u0641\u062D\u0629 \u0641\u064A\u0647\u0627 \u0635\u0648\u0631\u0629 \u0623\u0648 \u062C\u062F\u0648\u0644", "The whole page (high-resolution snapshot) for every page with a picture or table")));
    const forceIn = h("input", { type: "text", placeholder: L("\u0635\u0641\u062D\u0627\u062A \u062A\u064F\u0646\u0633\u062E \u0643\u0627\u0645\u0644\u0629 \u0643\u0635\u0648\u0631 \u0643\u0645\u0627 \u0647\u064A\u060C \u0645\u062B\u0627\u0644: 3, 7-9", "Pages to copy whole as pictures, e.g. 3, 7-9"), style: { direction: "ltr" } });
    const forceBox = h("div", { class: "field", hidden: true }, h("label", null, L("\u0646\u0633\u062E \u0635\u0641\u062D\u0627\u062A \u0645\u0639\u064A\u0651\u0646\u0629 \u0643\u0635\u0648\u0631 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A\u060C \u0644\u0644\u062C\u062F\u0627\u0648\u0644 \u0648\u0627\u0644\u0631\u0633\u0648\u0645 \u0627\u0644\u0645\u062A\u062C\u0647\u0629)", "Copy specific pages as pictures (optional, for vector tables and drawings)")), forceIn);
    const appendixCb = h("input", { type: "checkbox", checked: false });
    const appendixBox = h("div", null, h("label", { class: "ppt-check" }, appendixCb, h("span", { class: "small", dir: "auto" }, L("\u0634\u0631\u0627\u0626\u062D \u0645\u0644\u062D\u0642 \u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629 \u0644\u0644\u0646\u0635 \u0627\u0644\u0643\u0627\u0645\u0644 (\u0628\u062F\u0648\u0646\u0647\u0627 \u064A\u0628\u0642\u0649 \u0627\u0644\u0646\u0635 \u0627\u0644\u0643\u0627\u0645\u0644 \u0641\u064A \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B \u0648\u0639\u062F\u062F \u0627\u0644\u0634\u0631\u0627\u0626\u062D \u0645\u0633\u0642\u0648\u0641)", "Optional appendix slides with the full text (without them the full text stays in speaker notes and the count stays capped)"))));
    const embedBox = h("div", { hidden: true }, h("label", { class: "ppt-check" }, embedCb, h("span", { class: "small", dir: "auto" }, L("\u0627\u0646\u0633\u062E \u0635\u0648\u0631 \u0627\u0644\u0645\u0635\u062F\u0631 \u0648\u062C\u062F\u0627\u0648\u0644\u0647 \u0627\u0644\u0645\u0635\u0648\u0651\u0631\u0629 \u0625\u0644\u0649 \u0645\u0644\u0641 \u0627\u0644\u0640 PPT \u0628\u0646\u0641\u0633 \u062F\u0642\u062A\u0647\u0627", "Copy the source pictures and picture-tables into the PPT at the same resolution"))), h("div", { class: "field" }, snapSel), forceBox, h("label", { class: "ppt-check" }, logoCb, h("span", { class: "small", dir: "auto" }, L("\u0625\u0638\u0647\u0627\u0631 \u0634\u0639\u0627\u0631 APEX \u0639\u0644\u0649 \u0643\u0644 \u0634\u0631\u064A\u062D\u0629", "Show the APEX logo on every slide"))));
    const pFrom = h("input", { type: "number", min: 1, placeholder: t("ai_page_from") });
    const pTo = h("input", { type: "number", min: 1, placeholder: t("ai_page_to") });
    const rangeBox = h("div", { class: "field", hidden: true }, h("label", null, t("ai_pages")), h("div", { class: "ppt-range" }, pFrom, h("span", { class: "muted", "aria-hidden": "true" }, "\u2013"), pTo));
    const updRange = () => {
      const d = docs.find((x) => x.id === docSel.value);
      rangeBox.hidden = !(d && (d.kind === "pdf" || d.kind === "pptx"));
      topicBox.hidden = docSel.value !== "__topic__";
      embedBox.hidden = rangeBox.hidden;
      forceBox.hidden = !(d && d.kind === "pdf");
      verbBox.hidden = docSel.value === "__topic__";
    };
    docSel.addEventListener("change", updRange);
    updRange();
    const count = h("select", null, [0, 6, 8, 10, 12, 16, 20, 24, 30, 40, 60, 100].map((v) => h("option", { value: v, selected: v === 0 }, v === 0 ? L("\u062A\u0644\u0642\u0627\u0626\u064A (\u062D\u0633\u0628 \u0627\u0644\u0645\u062D\u062A\u0648\u0649)", "Auto (by content)") : String(v))));
    const langSel = h("select", null, h("option", { value: "auto" }, L("\u0646\u0641\u0633 \u0644\u063A\u0629 \u0627\u0644\u0645\u0644\u0641", "Same as the source")), h("option", { value: "ar" }, "\u0627\u0644\u0639\u0631\u0628\u064A\u0629"), h("option", { value: "en" }, "English"), h("option", { value: "both" }, L("\u0639\u0631\u0628\u064A + English (\u0645\u0644\u0641 \u0648\u0627\u062D\u062F)", "Arabic + English (one file)")));
    const FONT_KEY = "apex-ppt-font-scale";
    const FONT_STEPS = [0.85, 1, 1.15, 1.3, 1.45, 1.55, 1.8];
    const fontName = (v) => ({ "0.85": L("\u0635\u063A\u064A\u0631", "Small"), "1": L("\u0645\u062A\u0648\u0633\u0637", "Medium"), "1.15": L("\u0641\u0648\u0642 \u0627\u0644\u0645\u062A\u0648\u0633\u0637", "Above medium"), "1.3": L("\u0643\u0628\u064A\u0631 (\u0627\u0641\u062A\u0631\u0627\u0636\u064A\u060C \u0645\u0646\u0627\u0633\u0628 \u0644\u0644\u0645\u0648\u0628\u0627\u064A\u0644)", "Large (default, phone-friendly)"), "1.45": L("\u0623\u0643\u0628\u0631", "Larger"), "1.55": L("\u0643\u0628\u064A\u0631 \u062C\u062F\u0627\u064B", "Extra large"), "1.8": L("\u0623\u0642\u0635\u0649 \u062D\u062C\u0645", "Maximum") })[String(v)] || String(v);
    const fontSel = h(
      "select",
      { "aria-label": L("\u062D\u062C\u0645 \u062E\u0637 \u0627\u0644\u0634\u0631\u0627\u0626\u062D", "Slide font size") },
      FONT_STEPS.map((v) => h("option", { value: String(v) }, `${fontName(v)} \xB7 ${Math.round(v * 100)}%`)).concat([h("option", { value: "auto" }, L("\u062A\u0644\u0642\u0627\u0626\u064A \u062D\u0633\u0628 \u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u062D\u062A\u0648\u0649", "Auto (by amount of content)"))])
    );
    try {
      const saved = localStorage.getItem(FONT_KEY);
      fontSel.value = saved && [...fontSel.options].some((o) => o.value === saved) ? saved : "1.3";
    } catch (e) {
      fontSel.value = "1.3";
    }
    const saveFontPref = () => {
      try {
        localStorage.setItem(FONT_KEY, fontSel.value);
      } catch (e) {
      }
    };
    fontSel.addEventListener("change", saveFontPref);
    const fontScaleOf = () => fontSel.value === "auto" ? null : Number(fontSel.value);
    const templateSel = h(
      "select",
      null,
      h("option", { value: "F", selected: true }, L("F \xB7 \u0645\u0634\u0647\u062F \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0628\u0644\u0627 \u0642\u0627\u0644\u0628 (\u0627\u0641\u062A\u0631\u0627\u0636\u064A)", "F \xB7 Source scene, no template (default)")),
      h("option", { value: "B" }, L("B \xB7 \u0633\u0631\u064A\u0631\u064A \u0641\u0627\u062A\u062D \u0646\u0638\u064A\u0641", "B \xB7 Clean Clinical Light")),
      h("option", { value: "A" }, L("A \xB7 \u0633\u064A\u0646\u0645\u0627\u0626\u064A \u0637\u0628\u064A \u062F\u0627\u0643\u0646", "A \xB7 Medical Cinematic Dark")),
      h("option", { value: "C" }, L("C \xB7 \u0623\u0637\u0644\u0633 \u062A\u0634\u0631\u064A\u062D \u062A\u062D\u0631\u064A\u0631\u064A", "C \xB7 Anatomy Atlas Editorial")),
      h("option", { value: "D" }, L("D \xB7 \u0639\u0631\u0636 \u062A\u0641\u0627\u0639\u0644\u064A", "D \xB7 Interactive Presentation")),
      h("option", { value: "E" }, L("E \xB7 \u0645\u0633\u0631\u062D \u0644\u064A\u0644\u064A \u0645\u062F\u0645\u0648\u062C (\u0635\u0648\u0631\u0629 \u0648\u0646\u0635 \u0633\u0648\u0627)", "E \xB7 Fused Night Theatre (image + text fused)"))
    );
    const themeSel = h("select", null, [h("option", { value: "auto" }, L("\u062A\u0644\u0642\u0627\u0626\u064A (\u062D\u0633\u0628 \u0627\u0644\u0642\u0627\u0644\u0628/\u062A\u0639\u0644\u064A\u0645\u0627\u062A\u0643)", "Auto (template/instructions)"))].concat(Object.entries(pw.SLIDE_THEMES).filter(([k]) => !k.startsWith("studio")).map(([k, v]) => h("option", { value: k }, v.name))));
    const curTheme = () => pw.deriveTheme(themeSel.value === "auto" ? "indigo" : themeSel.value, styleObj);
    const anatomyCb = h("input", { type: "checkbox", checked: false, "aria-label": L("\u0625\u0636\u0627\u0641\u0629 \u0634\u0631\u064A\u062D\u0629 \u062A\u0634\u0631\u064A\u062D BodyParts3D", "Add a BodyParts3D anatomy slide") });
    const anatomyView = h("select", { "aria-label": L("\u0632\u0627\u0648\u064A\u0629 \u0635\u0648\u0631\u0629 \u0627\u0644\u062A\u0634\u0631\u064A\u062D", "Anatomy view") }, h("option", { value: "hero" }, L("\u0632\u0627\u0648\u064A\u0629 \u0631\u0626\u064A\u0633\u064A\u0629", "Hero view")), h("option", { value: "diagram" }, L("\u0632\u0627\u0648\u064A\u0629 \u062B\u0627\u0646\u064A\u0629", "Second view")));
    const anatomySubject = h(
      "select",
      { "aria-label": L("\u0645\u0648\u0636\u0648\u0639 \u0627\u0644\u062A\u0634\u0631\u064A\u062D BodyParts3D", "BodyParts3D anatomy subject") },
      (window.ApexStudio ? window.ApexStudio.anatomyCatalog() : [{ id: "rotator-cuff", labelAr: "\u0627\u0644\u0643\u0641\u0629 \u0627\u0644\u0645\u062F\u0648\u0631\u0629", labelEn: "Rotator cuff" }]).map((x) => h("option", { value: x.id }, x.labelEn + " \xB7 BodyParts3D"))
    );
    const snap3dCb = h("input", { type: "checkbox", checked: false, "aria-label": L("\u0627\u0633\u062A\u062E\u062F\u0645 \u0644\u0642\u0637\u062A\u064A \u0645\u0646 \u0646\u0645\u0648\u0630\u062C 3D", "Use my 3D model snapshot") });
    const snap3dBtn = h("button", { class: "btn secondary", type: "button", onclick: () => {
      if (window.__apexLast3dSnapshot) {
        snap3dCb.checked = true;
        toast(L("\u0633\u062A\u064F\u062F\u0631\u062C \u0644\u0642\u0637\u062A\u0643 \u0645\u0646 3D \u0641\u064A \u0627\u0644\u0634\u0631\u0627\u0626\u062D", "Your 3D snapshot will be inserted into the slides"), "ok");
      } else toast(L("\u0645\u0627 \u0641\u064A \u0644\u0642\u0637\u0629 \u0628\u0639\u062F: \u0627\u0641\u062A\u062D \u0639\u0627\u0631\u0636 \u0627\u0644\u062A\u0634\u0631\u064A\u062D \u0648\u0627\u0636\u063A\u0637 \xAB\u0627\u0644\u062A\u0642\u0637 \u0635\u0648\u0631\u0629 \u0645\u0646 \u0627\u0644\u0646\u0645\u0648\u0630\u062C\xBB \u0623\u0648\u0644\u064B\u0627\u060C \u0623\u0648 \u0641\u0639\u0651\u0644 \u0634\u0631\u064A\u062D\u0629 \u0627\u0644\u062A\u0634\u0631\u064A\u062D \u0627\u0644\u062C\u0627\u0647\u0632\u0629", "No snapshot yet: open the anatomy viewer and capture the model first, or enable the prepared anatomy slide"), "err");
    } }, L("\u{1F4F8} \u0635\u0648\u0631\u0629 \u0645\u0646 3D", "\u{1F4F8} Image from 3D"));
    const anatomyBox = h("div", { class: "field" }, h("label", { class: "ppt-check" }, anatomyCb, h("span", { class: "small", dir: "auto" }, L("\u0623\u0636\u0641 \u0634\u0631\u064A\u062D\u0629 \u062A\u0634\u0631\u064A\u062D \u062D\u0642\u064A\u0642\u064A\u0629 \u0645\u0646 BodyParts3D (1600px\u060C \u062A\u064F\u062D\u0645\u064E\u0651\u0644 \u0639\u0646\u062F \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u0644\u0641 \u0641\u0642\u0637 \u0648\u062A\u064F\u062D\u0641\u0638 \u0644\u0644\u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u0628\u0639\u062F \u0623\u0648\u0644 \u062C\u0644\u0628\u061B \u0644\u064A\u0633\u062A \u0631\u0633\u0645\u064B\u0627 \u0628\u062F\u0627\u0626\u064A\u064B\u0627 \u0648\u0644\u0627 \u0635\u0648\u0631\u0629 AI)", "Add a real BodyParts3D anatomy slide (1600px, loaded only when building the file and cached for offline reuse; no primitive or AI anatomy)"))), (() => {
      const g = h("div", { class: "grid cols-2", "data-anatomy-fields": "1", hidden: true }, anatomySubject, anatomyView);
      anatomyCb.addEventListener("change", () => {
        g.hidden = !anatomyCb.checked;
      });
      return g;
    })(), h("div", { class: "ppt-snap-row" }, snap3dBtn, h("label", { class: "ppt-check" }, snap3dCb, h("span", { class: "small" }, L("\u0627\u0633\u062A\u062E\u062F\u0645 \u0644\u0642\u0637\u062A\u064A \u0645\u0646 \u0627\u0644\u0646\u0645\u0648\u0630\u062C", "Use my model snapshot")))));
    const instr = h("textarea", { rows: 2, placeholder: L("\u0645\u062B\u0627\u0644: \u0627\u0646\u0642\u0644 \u0643\u0644 \u0627\u0644\u0646\u0635 \u0628\u062F\u0648\u0646 \u0623\u064A \u0627\u062E\u062A\u0635\u0627\u0631 \u0623\u0648 \u062D\u0630\u0641 / \u0631\u0643\u0651\u0632 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0627\u0648\u0644 / \u0627\u0644\u0644\u0648\u0646 \u0643\u062D\u0644\u064A \u0648\u0627\u0644\u062E\u0637 Cairo", "e.g. carry over all the text with no shortening or omission / focus on the tables / navy colour, Cairo font"), style: { direction: "auto" } });
    instr.addEventListener("input", () => {
      if (!verbTouched && ai.isVerbatimRequest(instr.value)) verbCb.checked = true;
    });
    verbCb.addEventListener("change", () => {
      verbTouched = true;
    });
    const out = h("div", { class: "mt" });
    const status = h("div", { class: "small muted mt-s", dir: "auto", style: { whiteSpace: "pre-wrap" } });
    const cancelBtn2 = h("button", { class: "btn ghost", type: "button", hidden: true, style: { display: "none" }, onclick: () => {
      try {
        if (ctl) ctl.abort();
      } catch (e) {
      }
      status.textContent = L("\u0623\u064F\u0644\u063A\u064A \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u0628\u0637\u0644\u0628\u0643.", "Generation cancelled by you.");
    } }, L("\u0625\u0644\u063A\u0627\u0621", "Cancel"));
    const elapsedEl2 = h("span", { class: "small muted ppt-elapsed", "aria-live": "off" });
    const genBtn = h("button", { class: "btn ppt-generate", type: "button", onclick: run, html: icon("ai") + `<span>${L("\u0648\u0644\u0651\u062F \u0627\u0644\u0634\u0631\u0627\u0626\u062D", "Generate slides")}</span>` });
    const profCb = h("input", { type: "checkbox", "data-ppt-professional": "1", "aria-label": L("\u0648\u0636\u0639 \u0627\u062D\u062A\u0631\u0627\u0641\u064A", "Professional mode") });
    try {
      profCb.checked = localStorage.getItem("apex-ppt-professional") === "1";
    } catch (e) {
    }
    const applyProf = () => {
      try {
        localStorage.setItem("apex-ppt-professional", profCb.checked ? "1" : "0");
      } catch (e) {
      }
      if (!profCb.checked) return;
      langSel.value = "both";
      templateSel.value = "F";
      if (docSel.value !== "__topic__") verbCb.checked = true;
      embedCb.checked = true;
      if (fontSel.value === "auto" || Number(fontSel.value) < 1.3) {
        fontSel.value = "1.45";
        saveFontPref();
      }
      status.textContent = L("\u0648\u0636\u0639 \u0627\u062D\u062A\u0631\u0627\u0641\u064A: EN \u062D\u0631\u0641\u064A \u0648\u062A\u062D\u062A\u0647 AR\u060C \u0635\u0648\u0631\u0629 \u0645\u0635\u062F\u0631/\u0645\u0634\u0647\u062F \u0645\u0648\u0644\u0651\u062F \u0644\u0643\u0644 \u0634\u0631\u064A\u062D\u0629\u060C \u0646\u0635 \u0623\u062A\u062E\u0646 \u0642\u0627\u0628\u0644 \u0644\u0644\u062A\u062D\u0631\u064A\u0631 \u0641\u064A \u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629. \u0644\u0627 \u0645\u0632\u0648\u0651\u062F \u0635\u0648\u0631 \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A \u062F\u0627\u062E\u0644 APEX \u062D\u0627\u0644\u064A\u0627\u064B.", "Professional mode: verbatim EN with AR under it, source/generated scene image per slide, bold editable body in preview. No AI photo provider inside APEX yet.");
    };
    profCb.addEventListener("change", applyProf);
    const profBox = h(
      "label",
      { class: "ppt-check ppt-prof" },
      profCb,
      h(
        "span",
        { class: "small", dir: "auto" },
        h("b", null, L("\u2B50 \u0648\u0636\u0639 \u0627\u062D\u062A\u0631\u0627\u0641\u064A (\u0645\u0639\u064A\u0627\u0631 \u0627\u0644\u0627\u062C\u062A\u0645\u0627\u0639)", "\u2B50 Professional mode (meeting standard)")),
        h("span", null, L(" \u2014 \u0635\u0648\u0631\u0629 \u0644\u0643\u0644 \u0634\u0631\u064A\u062D\u0629\u060C EN \u062D\u0631\u0641\u064A \u0648\u062A\u062D\u062A\u0647 AR\u060C \u0646\u0635 \u0623\u062A\u062E\u0646 \u0641\u0648\u0642 \u0645\u0646\u0637\u0642\u0629 \u0646\u0638\u064A\u0641\u0629\u060C \u0628\u0644\u0627 \u0642\u0648\u0627\u0644\u0628 \u0628\u062F\u0627\u0626\u064A\u0629.", " \u2014 image per slide, verbatim EN with AR under it, bold text over a clean area, no primitive templates."))
      )
    );
    const advanced = h(
      "details",
      { class: "ppt-advanced", "data-ppt-advanced": "1" },
      h(
        "summary",
        null,
        h("span", null, L("\u062E\u064A\u0627\u0631\u0627\u062A \u0645\u062A\u0642\u062F\u0645\u0629", "Advanced options")),
        h("span", { class: "ppt-adv-hint" }, L("\u0627\u0644\u0642\u0627\u0644\u0628 \u0648\u0627\u0644\u062E\u0637 \u0648\u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0648\u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0648\u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u062A\u0634\u0631\u064A\u062D", "Template, font, provider, pages, images, anatomy"))
      ),
      h(
        "div",
        { class: "ppt-advanced-body" },
        h(
          "div",
          { class: "ppt-design" },
          h("div", { class: "field" }, h("label", null, L("\u0642\u0627\u0644\u0628 PPT Studio", "PPT Studio template")), templateSel),
          h("div", { class: "field" }, h("label", null, L("\u0627\u0644\u062A\u0635\u0645\u064A\u0645", "Theme")), themeSel),
          h("div", { class: "field ppt-font-field" }, h("label", null, L("\u062D\u062C\u0645 \u0627\u0644\u062E\u0637", "Font size")), fontSel)
        ),
        h("div", { class: "small muted", dir: "auto", "data-ppt-path-note": "1" }, L("\u0645\u0633\u0627\u0631 Gemini/\u0627\u0644\u0645\u062D\u0644\u064A \u0647\u0646\u0627: \u0634\u0631\u0627\u0626\u062D \u0645\u0631\u0643\u0628\u0629 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u062A\u062D\u0631\u064A\u0631 (\u0646\u0635 \u0648\u0623\u0634\u0643\u0627\u0644 \u0628\u0642\u0648\u0627\u0644\u0628 A\u2013F) \u2014 \u0644\u064A\u0633\u062A \u0644\u0648\u062D\u0627\u062A \u0645\u0648\u0644\u062F\u0629 \u0643\u0627\u0645\u0644\u0629. \u0627\u0644\u0644\u0648\u062D\u0627\u062A \u0627\u0644\u0645\u0648\u0644\u062F\u0629 \u0628\u0627\u0644\u0645\u0631\u062C\u0639 \u0627\u0644\u0628\u0635\u0631\u064A \u0648\u062A\u0635\u0645\u064A\u0645 \u0645\u062D\u0644 PPT \u062A\u0623\u062A\u064A \u0645\u0646 \u0645\u0633\u0627\u0631 \u0632\u0648\u0644\u0627\u064A/Muse.", "Gemini/local path here: composite editable slides (text + shapes, templates A\u2013F) \u2014 not full generated boards. Generated boards with the visual reference and your PPT-place design come from the Muse path.")),
        aiKeyBox2(ai, false, { startClosed: true, feature: "ppt" }),
        rangeBox,
        h("div", { class: "field" }, h("label", null, L("\u062A\u0639\u0644\u064A\u0645\u0627\u062A \u0625\u0636\u0627\u0641\u064A\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)", "Extra instructions (optional)")), instr),
        verbBox,
        appendixBox,
        embedBox,
        anatomyBox
      )
    );
    advanced.open = false;
    ensurePptFormStyles();
    const form = h(
      "div",
      { "data-ppt-studio-form": "1" },
      h("div", { class: "field" }, h("label", null, t("ai_source")), docSel),
      topicBox,
      h(
        "div",
        { class: "ppt-basics" },
        h("div", { class: "field" }, h("label", null, L("\u0639\u062F\u062F \u0627\u0644\u0634\u0631\u0627\u0626\u062D", "Slides")), count),
        h("div", { class: "field" }, h("label", null, L("\u0627\u0644\u0644\u063A\u0629", "Language")), langSel)
      ),
      profBox,
      advanced,
      h("div", { class: "ppt-actions" }, genBtn, cancelBtn2, elapsedEl2),
      status,
      out
    );
    try {
      if (creds("ppt").provider === "muse" && !profCb.checked) {
        profCb.checked = true;
        applyProf();
      }
    } catch (e) {
    }
    const m = modal({ title: L("PPT Studio \u2014 \u0625\u0646\u0634\u0627\u0621 \u0648\u062A\u062D\u0631\u064A\u0631 \u0627\u0644\u0639\u0631\u0648\u0636", "PPT Studio \u2014 create & edit decks"), wide: true, body: form, actions: [{ label: t("close"), kind: "ghost" }] });
    let ctl = null;
    let span = null;
    const origClose = m.close;
    m.close = (...a) => {
      try {
        if (ctl) ctl.abort();
      } catch (e) {
      }
      return origClose.apply(m, a);
    };
    let studioWarned = false;
    const warnStudio = () => {
      if (!studioWarned) {
        studioWarned = true;
        toast(L("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u0627\u0644\u0634\u0631\u0627\u0626\u062D: \u0627\u0644\u0642\u0627\u0644\u0628 \u0648\u0627\u0644\u062A\u0634\u0631\u064A\u062D \u0642\u062F \u0644\u0627 \u064A\u064F\u0637\u0628\u064E\u0651\u0642\u0627. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0646\u062A \u0648\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.", "Slide studio failed to load: template/anatomy may not apply. Check connection and retry."), "err");
      }
    };
    if (!window.ApexStudio && window.__apexStudioReady) window.__apexStudioReady.then((ok) => {
      if (ok && window.ApexStudio) {
        anatomySubject.textContent = "";
        window.ApexStudio.anatomyCatalog().forEach((x) => anatomySubject.append(h("option", { value: x.id }, x.labelEn + " \xB7 BodyParts3D")));
      }
    });
    const effFontScale = () => {
      const v = fontScaleOf();
      if (v != null) return v;
      return fsPrompt != null ? fsPrompt : null;
    };
    async function run() {
      if (!guard() || genBtn.disabled) return;
      out.textContent = "";
      const c = creds("ppt");
      if (needKey(c) && !presetText && docSel.value === "__topic__") {
        status.textContent = t("ai_need_key") + " " + L("\u0623\u0648 \u0627\u062E\u062A\u0631 \u0645\u0644\u0641\u064B\u0627 \u0644\u0628\u0646\u0627\u0621 \u0634\u0631\u0627\u0626\u062D \u0645\u062D\u0644\u064A\u0629 \u0645\u0646 \u0645\u0635\u062F\u0631\u0647 \u0628\u062F\u0648\u0646 \u0645\u0641\u062A\u0627\u062D.", "Or pick a file to build local slides from its source without a key.");
        return;
      }
      genBtn.disabled = true;
      cancelBtn2.hidden = false;
      cancelBtn2.style.display = "";
      status.textContent = t("ai_working");
      ctl = new AbortController();
      styleObj = null;
      const __t0 = Date.now();
      const __tick = () => {
        const sec = Math.round((Date.now() - __t0) / 1e3);
        elapsedEl2.textContent = L(`\u23F1 ${sec} \u062B\u0627\u0646\u064A\u0629 \u2014 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0637\u0628\u064A\u0639\u064A \u0639\u0646\u062F \u0627\u0632\u062F\u062D\u0627\u0645 \u0627\u0644\u0646\u0645\u0648\u0630\u062C\u060C \u0648\u0627\u0644\u0625\u0644\u063A\u0627\u0621 \u0645\u062A\u0627\u062D`, `\u23F1 ${sec}s \u2014 waiting is normal when the model is busy; cancel is available`);
      };
      __tick();
      const __timer2 = setInterval(__tick, 1e3);
      try {
        const topicMode = !presetText && docSel.value === "__topic__";
        const topic = topicMode ? topicIn.value.trim() : "";
        fsPrompt = null;
        if (topicMode && !topic) {
          status.textContent = L("\u0627\u0643\u062A\u0628 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0623\u0648\u0644\u0627\u064B", "Enter a topic first");
          return;
        }
        const src = presetText ? { name: name || "text", kind: "txt", subjectId: null, folderId: null } : topicMode ? { name: topic, subjectId: null, folderId: null } : docs.find((x) => x.id === docSel.value);
        if (!src) throw new ai.AiError("nosrc", "no source");
        if (!window.ApexStudio && window.__apexStudioLoad) {
          status.textContent = L("\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u0627\u0644\u0634\u0631\u0627\u0626\u062D\u2026", "Preparing slide studio\u2026");
          const okStudio = await window.__apexStudioLoad();
          if (!okStudio) warnStudio();
        }
        const museWay = c.provider === "muse";
        if (museWay) {
          profCb.checked = true;
          templateSel.value = "F";
          embedCb.checked = true;
          langSel.value = "both";
          if (!topicMode) verbCb.checked = true;
        }
        if (museWay) {
          const relay = window.ApexMuseRelay;
          if (!relay || !relay.askFile) throw new ai.AiError("nokey", L("\u0627\u0631\u0628\u0637 Muse \u0623\u0648\u0644\u064B\u0627 \u0645\u0646 \u0632\u0631 Muse \u062F\u0627\u062E\u0644 APEX", "Link your Muse first from the Muse button inside APEX"));
          const from0 = Number(pFrom.value) || 0, to0 = Number(pTo.value) || 0;
          if (!rangeBox.hidden && from0 && to0 && to0 < from0) {
            status.textContent = t("ai_bad_range");
            return;
          }
          const wantSlides = Number(count.value) || 0;
          const rangeTxt = !rangeBox.hidden && (from0 || to0) ? `
- \u0627\u0644\u0646\u0637\u0627\u0642 \u0641\u0642\u0637: ${unitWord(src.kind, true)} ${from0 || 1} \u0625\u0644\u0649 ${to0 || "\u0627\u0644\u0646\u0647\u0627\u064A\u0629"} \u0645\u0646 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0631\u0641\u0642\u060C \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628.` : "";
          const lsGet = (k) => {
            try {
              return localStorage.getItem(k) || "";
            } catch (e) {
              return "";
            }
          };
          const pptDesign = lsGet("apex_ppt_design") || "bones";
          const pptDevice = lsGet("apex_ppt_device") === "tablet" ? "tablet" : "phone";
          const pptDesignPrompt = lsGet("apex_ppt_design_prompt_" + pptDesign);
          const studioNotes = [
            wantSlides ? "\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0627\u062E\u062A\u0627\u0631 \u0639\u062F\u062F \u0627\u0644\u0634\u0631\u0627\u0626\u062D: " + wantSlides + "." : "",
            logoCb.checked ? "\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u0639\u0651\u0644 \u0634\u0639\u0627\u0631 APEX 27." : "",
            anatomyCb.checked ? "\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0637\u0644\u0628 \u0634\u0631\u064A\u062D\u0629 \u062A\u0634\u0631\u064A\u062D \u062D\u0642\u064A\u0642\u064A\u0629 \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0644\u0645\u0648\u0636\u0648\u0639 \u0645\u0639 \u0630\u0643\u0631 \u0645\u0635\u062F\u0631\u0647\u0627." : "",
            rangeTxt ? "\u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u0644\u064A \u0627\u062E\u062A\u0627\u0631\u0647 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645: " + rangeTxt.replace(/^\n- /, "") : ""
          ].filter(Boolean).join("\n");
          const genPlace = window.ApexGenerate;
          const subjectTxt = topicMode ? topic : "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0631\u0641\u0642 \u0643\u0627\u0645\u0644\u064B\u0627 \xAB" + src.name + "\xBB \u2014 \u0627\u0642\u0631\u0623\u0647 \u0643\u0644\u0647 \u0628\u0646\u0641\u0633\u0643 (\u0646\u0635 \u0648\u0635\u0648\u0631 \u0648\u062C\u062F\u0627\u0648\u0644)";
          let prompt;
          if (genPlace && genPlace.pptPrompt) {
            prompt = "[APEX-GENERATE kind=ppt out=file]\n" + genPlace.pptPrompt(subjectTxt, {
              pptDesign,
              pptDevice,
              pptDesignPrompt,
              pptDesc: instr.value.trim()
            }) + (studioNotes ? "\n\u0627\u062E\u062A\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u064A \u0627\u0644\u0627\u0633\u062A\u0648\u062F\u064A\u0648:\n" + studioNotes : "");
          } else {
            prompt = "[APEX-GENERATE kind=ppt out=file]\n\u0627\u0639\u0645\u0644 \u0639\u0631\u0636 PowerPoint \u0643\u0627\u0645\u0644 \u0639\u0646: " + subjectTxt + "\n\u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u0644\u064A \u0627\u062E\u062A\u0627\u0631\u0647 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u064A \u0645\u062D\u0644 PPT: " + pptDesign + " \u2014 \u062D\u064A\u064F\u0639\u0631\u0636 \u0639\u0644\u0649 " + (pptDevice === "tablet" ? "\u062A\u0627\u0628" : "\u0647\u0627\u062A\u0641") + ".\n" + (pptDesignPrompt ? "\u0641\u0643\u0631\u0629 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u0641\u064A \u0645\u062D\u0644 PPT: " + pptDesignPrompt + "\n" : "") + "\u0627\u0644\u0641\u0643\u0631\u0629 \u0627\u0644\u0639\u0627\u0645\u0629: \u0643\u0644 \u0634\u0631\u064A\u062D\u0629 \u0644\u0648\u062D\u0629 \u0643\u0627\u0645\u0644\u0629 \u062A\u064F\u0631\u0633\u0645 \u0628\u0630\u0627\u062A\u0647\u0627\u060C \u0627\u0644\u0646\u0635 \u0648\u0627\u0644\u0631\u0633\u0645 \u0645\u0648\u0644\u0648\u062F\u0627\u0646 \u0645\u0639\u064B\u0627 \u062F\u0627\u062E\u0644 \u0627\u0644\u0635\u0648\u0631\u0629 \u0646\u0641\u0633\u0647\u0627\u060C \u0648\u062A\u0631\u0643\u064A\u0628 \u0627\u0644\u0644\u0648\u062D\u0629 \u064A\u0637\u0644\u0639 \u0645\u0646 \u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0634\u0631\u064A\u062D\u0629. \u062F\u064A \u0623\u0645\u062B\u0644\u0629 \u0639\u0644\u0649 \u0627\u0644\u0631\u0648\u062D \u0628\u0633\u060C \u0645\u0627 \u0623\u0634\u0643\u0627\u0644 \u0645\u0637\u0644\u0648\u0628\u0629: \u0627\u0641\u0647\u0645 \u0627\u0644\u0641\u0643\u0631\u0629 \u0648\u062A\u0635\u0631\u0651\u0641 \u0628\u062D\u0631\u064A\u0629 \u0632\u064A \u0645\u0627 \u0643\u0644 \u0634\u0631\u064A\u062D\u0629 \u062A\u0637\u0644\u0628\u060C \u0627\u0644\u0647\u0648\u064A\u0629 \u0648\u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0648\u0627\u0644\u0637\u0627\u0628\u0639 \u0648\u0627\u062D\u062F \u0641\u064A \u0627\u0644\u0639\u0631\u0636 \u0643\u0644\u0647\u060C \u0648\u0643\u0644 \u0644\u0648\u062D\u0629 \u0644\u064A\u0647\u0627 \u062A\u0631\u0643\u064A\u0628\u0647\u0627 \u0627\u0644\u062E\u0627\u0635.\n" + (instr.value.trim() ? "\u0648\u062F\u0647 \u0648\u0635\u0641 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0643\u0644\u0645\u0627\u062A\u0647 \u0644\u0644\u064A \u0639\u0627\u064A\u0632\u0647: \xAB" + instr.value.trim() + "\xBB\n" : "") + (studioNotes ? "\u0627\u062E\u062A\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u064A \u0627\u0644\u0627\u0633\u062A\u0648\u062F\u064A\u0648:\n" + studioNotes + "\n" : "") + "\u0627\u0631\u062C\u0639 \u0628\u0645\u0644\u0641 PPTX \u0646\u0641\u0633\u0647 \u0645\u0631\u0641\u0642\u064B\u0627\u060C \u062E\u0641\u064A\u0641 \u0627\u0644\u062D\u062C\u0645 \u0639\u0644\u0649 \u0646\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645.";
          }
          let blob = null, attName = null, attMime = null;
          if (presetText) {
            blob = new Blob([presetText], { type: "text/plain;charset=utf-8" });
            attName = (name || "lecture") + ".txt";
            attMime = blob.type;
          } else if (!topicMode) {
            status.textContent = L("\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0643\u0627\u0645\u0644 \u0644\u0644\u0625\u0631\u0633\u0627\u0644\u2026", "Preparing the whole file to send\u2026");
            blob = await repo.getBlob(src.blobId);
            if (!blob) throw new ai.AiError("nosrc", "file missing");
            attName = src.fileName || src.name;
            attMime = src.mime || blob.type || "application/octet-stream";
          }
          let refBlob = null;
          try {
            refBlob = genPlace && genPlace.boardReference ? await genPlace.boardReference() : await fetch("apex-board-reference.jpg").then((r) => r && r.ok ? r.blob() : null).catch(() => null);
          } catch (e) {
            refBlob = null;
          }
          if (!refBlob && genPlace && genPlace.pptReferenceLine)
            prompt = prompt.replace("\n" + genPlace.pptReferenceLine, "");
          try {
            localStorage.setItem("apex_ppt_studio_last_sent", JSON.stringify({
              at: Date.now(),
              design: pptDesign,
              device: pptDevice,
              reference: !!refBlob,
              sentPrompt: prompt.slice(0, 6e3)
            }));
          } catch (e) {
          }
          status.textContent = L("\u0623\u064F\u0631\u0633\u0644 \u0627\u0644\u0637\u0644\u0628 \u0643\u0627\u0645\u0644\u064B\u0627 \u2014 \u0627\u0644\u0639\u0631\u0636 \u064A\u064F\u0628\u0646\u0649 \u0645\u0635\u0645\u0645\u064B\u0627 \u0639\u0646\u062F " + museName() + " \u0648\u064A\u0635\u0644\u0643 \u0645\u0644\u0641 PPTX \u062C\u0627\u0647\u0632\u064B\u0627\u2026", "Whole request sent \u2014 the deck is being built and designed by your Muse and will arrive as a ready PPTX file\u2026");
          const res = await relay.askFile(prompt, {
            blob,
            name: attName,
            mime: attMime,
            signal: ctl.signal,
            timeoutMs: 30 * 60 * 1e3,
            reference: refBlob ? { blob: refBlob, name: "apex-board-reference.jpg", mime: "image/jpeg" } : null,
            onStatus: (msg) => {
              if (msg) status.textContent = msg;
            },
            onProgress: (done, total) => {
              if (total > 1) status.textContent = L(`\u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0635\u062F\u0631: \u062C\u0632\u0621 ${done}/${total}\u2026`, `Uploading source file: part ${done}/${total}\u2026`);
            }
          });
          const head = new Uint8Array(await res.blob.slice(0, 4).arrayBuffer());
          if (!(head[0] === 80 && head[1] === 75)) throw new Error(L("\u0648\u0635\u0644 \u0645\u0644\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D (\u0644\u064A\u0633 PPTX) \u2014 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629", "Received an invalid file (not PPTX) \u2014 try again"));
          const baseName = String(res.name || src.name || "slides").replace(/\.pptx$/i, "").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 80) || "slides";
          const file = new File([res.blob], baseName + ".pptx", { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
          const secs = Math.round((Date.now() - __t0) / 1e3);
          const docId = "doc-muse-" + ("reply:" + (res.message && res.message.id)).replace(/[^a-zA-Z0-9_-]/g, "-");
          let pptClass = null;
          try {
            pptClass = genPlace && genPlace.classifyPptx ? await genPlace.classifyPptx(res.blob) : null;
          } catch (e) {
            pptClass = null;
          }
          const classLabel = pptClass && genPlace && genPlace.pptxClassLabel ? genPlace.pptxClassLabel(pptClass, ar) : L("\u2754 \u0646\u0648\u0639 \u0627\u0644\u0639\u0631\u0636 \u063A\u064A\u0631 \u0645\u0624\u0643\u062F \u2014 \u062A\u0639\u0630\u0651\u0631 \u0641\u062D\u0635 \u0628\u0646\u064A\u0629 PPTX", "\u2754 Deck type uncertain \u2014 could not inspect the PPTX structure");
          try {
            const lastSent = JSON.parse(localStorage.getItem("apex_ppt_studio_last_sent") || "{}");
            lastSent.pptClass = pptClass;
            localStorage.setItem("apex_ppt_studio_last_sent", JSON.stringify(lastSent));
          } catch (e) {
          }
          status.textContent = L(`\u2705 \u0648\u0635\u0644 \u0627\u0644\u0639\u0631\u0636 \u0645\u0646 ${museName()} \u0641\u064A ${secs} \u062B\u0627\u0646\u064A\u0629 \u2014 ${classLabel} \u2014 \u0645\u062D\u0641\u0648\u0638 \u0641\u064A \u0648\u0633\u0627\u0626\u0637\u064A \u0648\u0627\u0644\u0645\u0643\u062A\u0628\u0629.`, `\u2705 Deck arrived from your Muse in ${secs}s \u2014 ${classLabel} \u2014 saved in My Media and the library.`);
          const dlBtn = h("button", { class: "btn", type: "button", html: icon("download") + `<span>${L("\u062A\u0646\u0632\u064A\u0644 PPTX", "Download PPTX")}</span>`, onclick: () => {
            const url = URL.createObjectURL(file);
            const a = h("a", { href: url, download: file.name });
            document.body.append(a);
            a.click();
            setTimeout(() => {
              a.remove();
              URL.revokeObjectURL(url);
            }, 4e3);
          } });
          const openBtn = h("a", { class: "btn secondary", href: `#/library/doc/${docId}`, onclick: () => m.close() }, L("\u0641\u062A\u062D \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629", "Open in library"));
          const shareBtn2 = h("button", { class: "btn secondary", type: "button", html: icon("upload") + `<span>${L("\u0645\u0634\u0627\u0631\u0643\u0629 PPTX", "Share PPTX")}</span>`, onclick: () => {
            if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: file.name }).catch(() => {
            });
            else toast(L("\u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 \u0628\u0627\u0644\u0645\u0644\u0641\u0627\u062A \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645\u0629 \u0647\u0646\u0627 \u2014 \u0627\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u062A\u0646\u0632\u064A\u0644", "File sharing is not supported here \u2014 use Download"), "err");
          } });
          out.append(h(
            "div",
            { class: "card", "data-muse-deck-file": "1" },
            h("div", { class: "card-title" }, h("h3", { dir: "auto" }, file.name)),
            h("p", { class: "small muted", dir: "auto" }, L(`\u0645\u0644\u0641 PPTX \u0645\u0646 ${museName()} \xB7 ${classLabel} \xB7 ${(file.size / 1048576).toFixed(1)} MB \xB7 ${secs} \u062B\u0627\u0646\u064A\u0629. \u0631\u0627\u062C\u0639\u0647 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F.`, `PPTX from your Muse \xB7 ${classLabel} \xB7 ${(file.size / 1048576).toFixed(1)} MB \xB7 ${secs}s. Review before relying on it.`)),
            h("div", { class: "row gap-s wrap mt" }, dlBtn, openBtn, shareBtn2)
          ));
          toast(L("\u0648\u0635\u0644 \u0627\u0644\u0639\u0631\u0636 \u2705 ", "Deck arrived \u2705 ") + classLabel, "ok");
          return;
        }
        const verb2 = verbCb.checked && !topicMode;
        const lang = langSel.value;
        const instrText = instr.value.trim();
        const warn = [];
        let text = "";
        const from = Number(pFrom.value) || 0, to = Number(pTo.value) || 0;
        if (!rangeBox.hidden && (from || to)) {
          const lo = Math.max(1, from || 1), hi = to || Infinity;
          if (hi < lo) {
            status.textContent = t("ai_bad_range");
            return;
          }
          text = await rangeText(src, lo, hi);
          if (!text || !text.trim()) throw new ai.AiError("notext", "no text in range");
        } else if (!topicMode) text = presetText || (src.kind === "pptx" ? await rangeText(src, 1, 1e5) : await docText(src, status, true));
        if (!topicMode) {
          const reqs = ai.planSlideRequests(text, c.provider, verb2, lang, c.apiKey);
          if (reqs > 1 && !await askConfirm(L(`\u0627\u0644\u0645\u0644\u0641 \u0643\u0628\u064A\u0631 \u0648\u0644\u0627 \u064A\u0643\u0641\u064A\u0647 \u0637\u0644\u0628 \u0648\u0627\u062D\u062F \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0632\u0648\u0651\u062F${verb2 ? " (\u0627\u0644\u0646\u0642\u0644 \u0627\u0644\u062D\u0631\u0641\u064A \u064A\u0642\u0633\u0651\u0645 \u0627\u0644\u0646\u0635 \u0625\u0644\u0649 \u0623\u062C\u0632\u0627\u0621 \u0635\u063A\u064A\u0631\u0629 \u0644\u064A\u064F\u0646\u0642\u0644 \u0643\u0627\u0645\u0644\u0627\u064B)" : ""}\u061B \u0633\u064A\u064F\u0646\u0641\u064E\u0651\u0630 \u0639\u0644\u0649 ${reqs} \u0637\u0644\u0628\u0627\u062A (\u062F\u0641\u0639\u0627\u062A) \u062F\u0648\u0646 \u062D\u0630\u0641 \u0623\u064A \u0645\u062D\u062A\u0648\u0649. \u0647\u0644 \u062A\u0631\u064A\u062F \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629\u061F`, `This source is too large for a single request with this provider${verb2 ? " (verbatim mode splits the text into small parts so it is carried completely)" : ""}; it will run in ${reqs} batches with no content dropped. Continue?`), { danger: false })) {
            status.textContent = L("\u0623\u064F\u0644\u063A\u064A \u0642\u0628\u0644 \u0627\u0644\u0628\u062F\u0621 \u0628\u0637\u0644\u0628\u0643 \u2014 \u0644\u0645 \u064A\u064F\u0633\u062A\u0647\u0644\u0643 \u0623\u064A \u0637\u0644\u0628.", "Cancelled before starting \u2014 no request was used.");
            return;
          }
        }
        let pageImages = null;
        let assets = [];
        span = null;
        if (!topicMode && (src.kind === "pdf" || src.kind === "pptx")) {
          const isP = src.kind === "pptx";
          const unitAr = isP ? "\u0634\u0631\u064A\u062D\u0629" : "\u0635\u0641\u062D\u0629";
          const unitEn = isP ? "slide(s)" : "page(s)";
          status.textContent = L("\u062C\u0627\u0631\u064A \u0641\u062D\u0635 \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u062C\u062F\u0627\u0648\u0644 \u063A\u064A\u0631 \u0627\u0644\u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u0646\u0633\u062E\u2026", "Checking pictures and tables that cannot be copied\u2026");
          const blobV = await repo.getBlob(src.blobId);
          let vis = [];
          let zipV = null;
          let embedRows = [];
          const f1 = !rangeBox.hidden ? from : 0, t1 = !rangeBox.hidden ? to : 0;
          if (blobV) {
            if (isP) {
              const r = await findVisualSlides(blobV, f1, t1);
              vis = r.rows;
              embedRows = r.embedRows;
              zipV = r.zip;
            } else vis = await findVisualPages(blobV, f1, t1, src.id);
          }
          const forced = !isP && embedCb.checked ? parsePageList(forceIn.value) : [];
          const copyAr = embedCb.checked ? "\n\u0648\u0633\u062A\u064F\u0646\u0633\u062E \u0627\u0644\u0635\u0648\u0631 \u0646\u0641\u0633\u0647\u0627 \u0623\u064A\u0636\u0627\u064B \u0625\u0644\u0649 \u0645\u0644\u0641 \u0627\u0644\u0640 PPT \u0628\u062F\u0642\u062A\u0647\u0627 \u0627\u0644\u0623\u0635\u0644\u064A\u0629." : "", copyEn = embedCb.checked ? "\nThe pictures themselves will also be copied into the PPT at their original resolution." : "";
          if (vis.length) {
            const nums = vis.map((v) => v.n);
            const cap = ai.imageCap(c.provider);
            if (cap) {
              if (!await askConfirm(L(`\u0648\u064F\u062C\u062F\u062A ${vis.length} ${unitAr} \u0641\u064A\u0647\u0627 \u0635\u0648\u0631 \u0623\u0648 \u062C\u062F\u0627\u0648\u0644 ${isP ? "" : "\u0623\u0648 \u0646\u0635 \u0645\u0645\u0633\u0648\u062D "}\u063A\u064A\u0631 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u0646\u0633\u062E (${pageList(nums)}).
\u0633\u0623\u0631\u0633\u0644 \u0635\u0648\u0631\u0647\u0627 \u0625\u0644\u0649 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0636\u0645\u0646 \u0646\u0641\u0633 \u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062A\u0648\u0644\u064A\u062F (\u0644\u0627 \u0637\u0644\u0628\u0627\u062A \u0625\u0636\u0627\u0641\u064A\u0629) \u0644\u064A\u0642\u0631\u0623\u0647\u0627 \u0648\u064A\u062D\u0648\u0651\u0644\u0647\u0627 \u0625\u0644\u0649 \u0634\u0631\u0627\u0626\u062D \u0648\u062C\u062F\u0627\u0648\u0644.${copyAr}
\u0645\u062A\u0627\u0628\u0639\u0629\u061F`, `${vis.length} ${unitEn} contain pictures or tables that cannot be copied (${pageList(nums)}).
Their images will be sent to the model inside the same generation requests (no extra requests).${copyEn}
Continue?`), { danger: false })) {
                status.textContent = L("\u0623\u064F\u0644\u063A\u064A \u0642\u0628\u0644 \u0627\u0644\u0628\u062F\u0621 \u0628\u0637\u0644\u0628\u0643 \u2014 \u0644\u0645 \u064A\u064F\u0633\u062A\u0647\u0644\u0643 \u0623\u064A \u0637\u0644\u0628.", "Cancelled before starting \u2014 no request was used.");
                return;
              }
              status.textContent = L("\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0635\u0648\u0631\u2026", "Preparing images\u2026");
              if (isP) {
                const r = await slideImagesJpeg(zipV, vis);
                pageImages = r.images;
              } else pageImages = await renderPagesJpeg(blobV, nums);
            } else if (!await askConfirm(L(`\u0648\u064F\u062C\u062F\u062A ${vis.length} ${unitAr} \u0641\u064A\u0647\u0627 \u0635\u0648\u0631 \u0623\u0648 \u062C\u062F\u0627\u0648\u0644 \u063A\u064A\u0631 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u0646\u0633\u062E (${pageList(nums)}).
\u0647\u0630\u0627 \u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0644\u0627 \u064A\u0642\u0631\u0623 \u0627\u0644\u0635\u0648\u0631 \u0647\u0646\u0627\u060C \u0641\u0644\u0646 \u064A\u0642\u0631\u0623\u0647\u0627 \u0627\u0644\u0646\u0645\u0648\u0630\u062C${embedCb.checked ? "\u060C \u0644\u0643\u0646\u0647\u0627 \u0633\u062A\u064F\u0646\u0633\u062E \u0625\u0644\u0649 \u0627\u0644\u0645\u0644\u0641 \u0643\u0635\u0648\u0631 \u0628\u062F\u0642\u062A\u0647\u0627 \u0627\u0644\u0623\u0635\u0644\u064A\u0629" : "\u060C \u0648\u0633\u062A\u064F\u0647\u0645\u0644 \u0647\u0630\u0647 \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0645\u0646 \u0627\u0644\u0634\u0631\u0627\u0626\u062D"}${isP ? "" : " (\u064A\u0645\u0643\u0646\u0643 \u062A\u0634\u063A\u064A\u0644 OCR \u0639\u0644\u064A\u0647\u0627 \u0623\u0648\u0644\u0627\u064B \u0644\u062A\u062D\u0648\u064A\u0644\u0647\u0627 \u0625\u0644\u0649 \u0646\u0635)"}. \u0627\u0633\u062A\u062E\u062F\u0645 \u062C\u064A\u0645\u0646\u064A \u0623\u0648 Claude \u0623\u0648 OpenRouter \u0644\u0642\u0631\u0627\u0621\u062A\u0647\u0627.
\u0645\u062A\u0627\u0628\u0639\u0629\u061F`, `${vis.length} ${unitEn} contain pictures or tables that cannot be copied (${pageList(nums)}).
This provider cannot read images here, so the model will not read them${embedCb.checked ? ", but they will be copied into the file as pictures at their original resolution" : " and these parts will be left out"}. Use Gemini, Claude or OpenRouter to read them.
Continue?`), { danger: false })) {
              status.textContent = L("\u0623\u064F\u0644\u063A\u064A \u0642\u0628\u0644 \u0627\u0644\u0628\u062F\u0621 \u0628\u0637\u0644\u0628\u0643 \u2014 \u0644\u0645 \u064A\u064F\u0633\u062A\u0647\u0644\u0643 \u0623\u064A \u0637\u0644\u0628.", "Cancelled before starting \u2014 no request was used.");
              return;
            }
          }
          if (embedCb.checked && blobV) {
            status.textContent = L("\u062C\u0627\u0631\u064A \u0646\u0633\u062E \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u062C\u062F\u0627\u0648\u0644 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0628\u062F\u0642\u062A\u0647\u0627 \u0627\u0644\u0623\u0635\u0644\u064A\u0629\u2026", "Copying the source pictures and tables at their original resolution\u2026");
            assets = isP ? await pptxAssets(zipV, embedRows) : await pdfAssets(blobV, vis, { mode: snapSel.value, forced });
            try {
              span = { lo: f1 || 1, hi: t1 || (isP ? Object.keys(zipV.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).length : await pdfPageCount(blobV)) };
            } catch (e) {
              span = null;
            }
          }
        }
        const srcWordsAll = text ? text.split(/\s+/).filter(Boolean).length : 0;
        const capN = Number(count.value) > 0 ? Number(count.value) : text ? c.provider === "muse" && verb2 ? Math.max(8, Math.ceil(srcWordsAll / 55)) : Math.max(8, Math.min(60, Math.ceil(srcWordsAll / 80))) : 0;
        const wantN = Number(count.value) || 0;
        const appendixN = appendixCb.checked && text ? Math.ceil(srcWordsAll / 120) : 0;
        const anatomyN = anatomyCb.checked || snap3dCb.checked && window.__apexLast3dSnapshot ? 1 : 0;
        const coreN = wantN ? wantN - appendixN - anatomyN : 0;
        if (wantN && coreN < 2) {
          status.textContent = L(`\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0639\u062F\u062F \u0627\u0644\u062F\u0642\u064A\u0642: \u0637\u0644\u0628\u062A ${wantN} \u0634\u0631\u064A\u062D\u0629\u060C \u0648\u0627\u0644\u0645\u0644\u062D\u0642 (${appendixN}) + \u0627\u0644\u062A\u0634\u0631\u064A\u062D (${anatomyN}) \u0644\u0627 \u064A\u062A\u0631\u0643\u0627\u0646 \u0645\u0643\u0627\u0646\u064B\u0627 \u0644\u0639\u0646\u0648\u0627\u0646 \u0648\u0645\u062D\u062A\u0648\u0649 \u2014 \u0632\u062F \u0627\u0644\u0639\u062F\u062F \u0623\u0648 \u0623\u0644\u063A\u0650 \u0627\u0644\u0625\u0636\u0627\u0641\u0627\u062A. \u0644\u0645 \u064A\u064F\u0633\u062A\u0647\u0644\u0643 \u0623\u064A \u0637\u0644\u0628.`, `Exact-count gate: ${wantN} requested, but appendix (${appendixN}) + anatomy (${anatomyN}) leave no room for title + content \u2014 raise the count or drop the extras. No request was used.`);
          return;
        }
        if (verb2 && text) {
          const est = Math.min(capN, Math.max(1, Math.ceil(srcWordsAll / 90)));
          const appEst = appendixCb.checked ? Math.ceil(srcWordsAll / 120) : 0;
          if (!await askConfirm(L(`\u0645\u0639\u0627\u064A\u0646\u0629 \u0642\u0628\u0644 \u0627\u0644\u062A\u0648\u0644\u064A\u062F: \u0646\u0642\u0644 \u062D\u0631\u0641\u064A \u0645\u0646 ~${srcWordsAll} \u0643\u0644\u0645\u0629. \u0627\u0644\u0639\u062F\u062F \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0645\u0633\u0642\u0648\u0641 \u0639\u0646\u062F ${capN} \u0634\u0631\u064A\u062D\u0629 (\u0645\u062A\u0648\u0642\u0639 ~${est}) \u0648\u0644\u0646 \u064A\u0646\u0641\u062C\u0631 \u0644\u0645\u0626\u0627\u062A\u061B \u0627\u0644\u0646\u0635 \u0627\u0644\u0643\u0627\u0645\u0644 \u0645\u062D\u0641\u0648\u0638 \u0641\u064A \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B${appEst ? ` + ~${appEst} \u0634\u0631\u064A\u062D\u0629 \u0645\u0644\u062D\u0642 \u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629` : ""}. \u0645\u062A\u0627\u0628\u0639\u0629\u061F`, `Pre-generation preview: verbatim from ~${srcWordsAll} words. Final count is hard-capped at ${capN} (expected ~${est}), never hundreds; full text is kept in speaker notes${appEst ? ` + ~${appEst} optional appendix slides` : ""}. Continue?`), { danger: false })) {
            status.textContent = L("\u0623\u064F\u0644\u063A\u064A \u0642\u0628\u0644 \u0627\u0644\u0628\u062F\u0621 \u0628\u0637\u0644\u0628\u0643 \u2014 \u0644\u0645 \u064A\u064F\u0633\u062A\u0647\u0644\u0643 \u0623\u064A \u0637\u0644\u0628.", "Cancelled before starting \u2014 no request was used.");
            return;
          }
        }
        if (wantN > 0 && text) {
          const srcWords = text.split(/\s+/).filter(Boolean).length;
          const dense = Math.ceil(srcWords / Math.max(1, wantN - 2));
          if (dense > 60 && !await askConfirm(L(`\u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u0639\u062F\u062F: \u0637\u0644\u0628\u062A ${wantN} \u0634\u0631\u064A\u062D\u0629 \u0628\u0627\u0644\u0636\u0628\u0637\u060C \u0648\u0627\u0644\u0645\u0635\u062F\u0631 ~${srcWords} \u0643\u0644\u0645\u0629. \u0633\u064A\u064F\u0636\u063A\u0637 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 (~${dense} \u0643\u0644\u0645\u0629/\u0634\u0631\u064A\u062D\u0629 \u0648\u0627\u0644\u0641\u0627\u0626\u0636 \u0641\u064A \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B) \u0648\u0644\u0646 \u064A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u0639\u062F\u062F ${wantN} \u0623\u0628\u062F\u064B\u0627. \u0645\u062A\u0627\u0628\u0639\u0629\u061F`, `Count preview: exactly ${wantN} slides from ~${srcWords} source words. Content will be compressed (~${dense} words/slide, overflow in speaker notes) and never exceed ${wantN}. Continue?`), { danger: false })) {
            status.textContent = L("\u0623\u064F\u0644\u063A\u064A \u0642\u0628\u0644 \u0627\u0644\u0628\u062F\u0621 \u0628\u0637\u0644\u0628\u0643 \u2014 \u0644\u0645 \u064A\u064F\u0633\u062A\u0647\u0644\u0643 \u0623\u064A \u0637\u0644\u0628.", "Cancelled before starting \u2014 no request was used.");
            return;
          }
          status.textContent = L(`\u0633\u064A\u064F\u0646\u062A\u062C ${wantN} \u0634\u0631\u064A\u062D\u0629 \u0628\u0627\u0644\u0636\u0628\u0637\u2026`, `Producing exactly ${wantN} slides\u2026`);
        }
        if (instrText) {
          try {
            styleObj = await ai.resolveSlideStyle({ instructions: instrText, ...c, signal: ctl.signal });
            if (styleObj && styleObj.fontScale != null) fsPrompt = styleObj.fontScale;
          } catch (e) {
            if (e && e.name === "AbortError") throw e;
          }
        }
        const deck = await ai.generateSlides({ text, topic: topicMode ? topic : null, n: wantN ? coreN : capN, lang, instructions: instrText, verbatim: verb2, docName: src.name, pageImages, ...c, signal: ctl.signal, onProgress: (i, k) => {
          status.textContent = k > 1 ? t("ai_progress", { i, n: k }) : t("ai_working") + L(" (\u0637\u0644\u0628 \u0648\u0627\u062D\u062F \u062C\u0627\u0631\u064D\u2026)", " (single request running\u2026)");
        }, onStatus: (msg) => {
          if (msg) status.textContent = msg;
        } });
        const nz = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "");
        const t0 = deck[0] && deck[0].layout === "title" ? nz(deck[0].title) : "";
        const base = t0 ? deck.filter((x, i) => !(i > 0 && x.layout === "bilingual" && nz(x.title) === t0 && (x.items || []).length <= 1 && (x.items || []).every((it) => nz(it.en) === t0))) : deck;
        const rawSlides = insertVisualSlides(ai.fixSlidePages(base, text), assets, ar, src.kind, span);
        let slides;
        let deckWarnings = [];
        if (window.ApexStudio && window.ApexStudio.normalizeDeck) {
          const prepared = rawSlides.map((s) => {
            const citations = Array.isArray(s.citations) ? s.citations.slice() : [];
            if (!citations.length && Array.isArray(s.pg) && s.pg.length && (src.id || src.name)) {
              s.pg.forEach((n) => citations.push({ sourceId: src.id || "source", title: src.name || src.id || "Source", locator: src.kind === "pptx" ? { type: "slide", slide: n } : { type: "page", page: n } }));
            }
            return { ...s, citations };
          });
          const normalized = window.ApexStudio.normalizeDeck(
            { title: rawSlides[0] && rawSlides[0].title || src.name || "APEX 27", templateMode: templateSel.value, slides: prepared },
            { templateMode: templateSel.value, verbatim: verb2, targetSlides: wantN ? coreN : 0, maxSlides: wantN ? 0 : capN, sourcePageCount: span ? span.hi : 0 }
          );
          deckWarnings = normalized.warnings || [];
          if (normalized.errors && normalized.errors.length) throw new Error(normalized.errors.map((e) => e.message).join("\n"));
          slides = pw.normalizeSlideTitles(normalized.slides);
          if (appendixCb.checked && text) {
            const words = text.split(/\s+/).filter(Boolean);
            for (let i = 0; i < words.length; i += 120) slides.push({ layout: "bullets", kind: "content", title: L("\u0645\u0644\u062D\u0642: \u0627\u0644\u0646\u0635 \u0627\u0644\u0643\u0627\u0645\u0644", "Appendix: full text") + " (" + (Math.floor(i / 120) + 1) + ")", bullets: [words.slice(i, i + 120).join(" ")], notes: "", pg: [] });
          }
        } else {
          slides = pw.paginateSlides(pw.normalizeSlideTitles(rawSlides), { fontScale: effFontScale() });
        }
        if (wantN && slides.length + anatomyN !== wantN) throw new Error(L(`\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0639\u062F\u062F \u0627\u0644\u062F\u0642\u064A\u0642: \u0637\u0644\u0628\u062A ${wantN} \u0634\u0631\u064A\u062D\u0629 \u0628\u0627\u0644\u0636\u0628\u0637 \u0648\u0623\u064F\u0646\u062A\u062C ${slides.length + anatomyN} \u2014 \u0644\u0645 \u064A\u064F\u062D\u0641\u0638 \u0634\u064A\u0621\u061B \u0642\u0644\u0651\u0644 \u0627\u0644\u0639\u062F\u062F \u0623\u0648 \u0632\u0650\u062F \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0628\u062F\u0644 \u0627\u0644\u062D\u0634\u0648.`, `Exact-count gate: ${wantN} requested, ${slides.length + anatomyN} produced \u2014 nothing was saved; lower the count or add content instead of filler.`));
        const splitCount = deckWarnings.filter((w) => w.code === "split_word_budget").length;
        if (splitCount) warn.push(L(`\u0645\u064A\u0632\u0627\u0646\u064A\u0629 \u0643\u0644\u0645\u0627\u062A \u0645\u0631\u0646\u0629: \u0639\u0648\u0644\u062C\u062A ${splitCount} \u0634\u0631\u064A\u062D\u0629 \u0637\u0648\u064A\u0644\u0629 \u0628\u0627\u0644\u062F\u0645\u062C/\u0627\u0644\u062A\u0642\u0633\u064A\u0645 \u0627\u0644\u0645\u062D\u062F\u0648\u062F \u062F\u0648\u0646 \u062D\u0630\u0641 \u0623\u064A \u0646\u0635 \u0648\u062F\u0648\u0646 \u062A\u062C\u0627\u0648\u0632 \u0633\u0642\u0641 \u0627\u0644\u0639\u062F\u062F.`, `Flexible word budget: ${splitCount} long slide(s) were merged/split within the hard count cap, no text dropped.`));
        const missingVisual = deckWarnings.filter((w) => w.code === "missing_visual").length;
        if (missingVisual) warn.push(L(`\u0628\u0648\u0627\u0628\u0629 \u0628\u0635\u0631\u064A\u0629: ${missingVisual} \u0634\u0631\u064A\u062D\u0629 \u0645\u062D\u062A\u0648\u0649 \u0628\u0644\u0627 \u0639\u0646\u0635\u0631 \u0628\u0635\u0631\u064A (\u0635\u0648\u0631\u0629/\u062C\u062F\u0648\u0644/\u0645\u0642\u0627\u0631\u0646\u0629/\u062E\u0637\u0648\u0627\u062A). \u0631\u0627\u062C\u0639\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F.`, `Visual gate: ${missingVisual} content slide(s) have no visual element (image/table/compare/steps). Review before relying on them.`));
        const missingCite = deckWarnings.filter((w) => w.code === "missing_citation").length;
        if (missingCite) warn.push(L(`\u26A0 \u0625\u062D\u0627\u0644\u0627\u062A: ${missingCite} \u0634\u0631\u064A\u062D\u0629 \u0628\u0644\u0627 \u0625\u062D\u0627\u0644\u0629 \u0645\u0635\u062F\u0631\u064A\u0629 \u0635\u0627\u0644\u062D\u0629 (\u0635\u0641\u062D\u0629/\u0634\u0631\u064A\u062D\u0629) \u2014 \u0645\u0648\u0633\u0648\u0645\u0629 \u0641\u064A \u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629 \u0648\u0641\u064A \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B\u061B \u0631\u0627\u062C\u0639\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F \u0639\u0644\u064A\u0647\u0627 \u0648\u0644\u0627 \u062A\u064F\u0642\u062F\u064E\u0651\u0645 \u0643\u0645\u0639\u0644\u0648\u0645\u0629 \u0645\u0648\u062B\u0642\u0629.`, `\u26A0 Citations: ${missingCite} slide(s) have no valid source citation (page/slide) \u2014 marked in the preview and in speaker notes; verify before relying on them.`));
        const badCite = deckWarnings.filter((w) => w.code === "citation_out_of_range" || w.code === "citation_locator_invalid" || w.code === "invented_citation_removed").length;
        if (badCite) warn.push(L(`\u26A0 \u062D\u064F\u0630\u0641\u062A ${badCite} \u0625\u062D\u0627\u0644\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u0623\u0648 \u062E\u0627\u0631\u062C \u0646\u0637\u0627\u0642 \u0627\u0644\u0645\u0635\u062F\u0631 (\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u062E\u062A\u0644\u0627\u0642) \u0648\u0644\u0645 \u062A\u062F\u062E\u0644 \u0627\u0644\u0645\u0644\u0641.`, `\u26A0 Removed ${badCite} invalid or out-of-range citation(s) (possible fabrication); they did not enter the file.`));
        const atomicConflict = deckWarnings.filter((w) => w.code === "exact_count_conflict_atomic" || w.code === "exact_count_unreachable");
        atomicConflict.forEach((w) => warn.push(w.message));
        if (deck.local || deck.localParts) warn.push(L("\u062A\u0646\u0628\u064A\u0647: \u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u0627\u0626\u062D (\u0623\u0648 \u0628\u0639\u0636\u0647\u0627) \u0645\u062D\u0644\u064A\u0629 \u0627\u0633\u062A\u062E\u0644\u0627\u0635\u064A\u0629 \u0628\u064F\u0646\u064A\u062A \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u062F\u0648\u0646 \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0644\u0623\u0646 \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u062A\u0639\u0630\u0651\u0631. \u0631\u0627\u062C\u0639\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F \u0639\u0644\u064A\u0647\u0627.", "Note: these slides (or some of them) are local extractive, built on your device from the source without AI because generation failed. Review before relying on them.") + (deck.localReason ? " " + deck.localReason : ""));
        if (deck.skippedPages && deck.skippedPages.length) warn.push(L(`\u062A\u0646\u0628\u064A\u0647: \u0644\u0645 \u062A\u064F\u0631\u0633\u0644 \u0635\u0648\u0631 \u0627\u0644\u0635\u0641\u062D\u0627\u062A ${pageList(deck.skippedPages)} \u0625\u0644\u0649 \u0627\u0644\u0646\u0645\u0648\u0630\u062C (\u062D\u062F \u0627\u0644\u0635\u0648\u0631 \u0644\u0644\u0637\u0644\u0628 \u0623\u0648 \u0623\u0646 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0627\u0644\u0645\u062E\u062A\u0627\u0631 \u0644\u0627 \u064A\u0642\u0631\u0623 \u0627\u0644\u0635\u0648\u0631). \u062C\u0631\u0651\u0628 \u0646\u0637\u0627\u0642\u0627\u064B \u0623\u0635\u063A\u0631 \u0623\u0648 \u0646\u0645\u0648\u0630\u062C\u0627\u064B \u064A\u062F\u0639\u0645 \u0627\u0644\u0635\u0648\u0631 \u0645\u062B\u0644 \u062C\u064A\u0645\u0646\u064A/Claude.`, `Warning: images of pages ${pageList(deck.skippedPages)} were not sent to the model (per-request image limit, or the chosen model cannot read images). Try a smaller range or a vision model such as Gemini/Claude.`));
        if (deck.failedParts && deck.failedParts.length) warn.push(verb2 ? L(`\u062A\u0639\u0630\u0651\u0631 \u0639\u0644\u0649 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u062C\u0632\u0621/\u0627\u0644\u0623\u062C\u0632\u0627\u0621 ${deck.failedParts.join("\u060C ")}\u060C \u0641\u0623\u064F\u062F\u0631\u062C \u0646\u0635\u0647\u0627 \u0643\u0645\u0627 \u0647\u0648 \u0641\u064A \u0634\u0631\u0627\u0626\u062D \u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646 \u062F\u0648\u0646 \u062D\u0630\u0641 \u0623\u064A \u0634\u064A\u0621.`, `The model could not process part(s) ${deck.failedParts.join(", ")}, so their text was inserted as it is in slides without a title, nothing dropped.`) : L(`\u062A\u0646\u0628\u064A\u0647: \u062A\u0639\u0630\u0651\u0631 \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u062C\u0632\u0621/\u0627\u0644\u0623\u062C\u0632\u0627\u0621 ${deck.failedParts.join("\u060C ")} (\u064A\u0648\u062C\u062F \u0646\u0642\u0635 \u0641\u064A \u0627\u0644\u0645\u062D\u062A\u0648\u0649). \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0644\u0647\u0630\u0647 \u0627\u0644\u0623\u062C\u0632\u0627\u0621.`, `Warning: part(s) ${deck.failedParts.join(", ")} could not be generated (content is missing). Try again.`));
        if (deck.coverage && deck.coverage.verbatim && deck.coverage.added) warn.push(L(`\u0627\u0644\u0646\u0642\u0644 \u0627\u0644\u062D\u0631\u0641\u064A: \u0623\u0636\u0627\u0641 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B ${deck.coverage.added} \u0645\u0642\u0637\u0639\u0627\u064B \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0643\u0627\u0646 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0642\u062F \u0623\u0633\u0642\u0637\u0647 (\u0633\u062A\u062C\u062F\u0647 \u0641\u064A \u0634\u0631\u0627\u0626\u062D \u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646) \u062D\u062A\u0649 \u0644\u0627 \u064A\u0636\u064A\u0639 \u0623\u064A \u0646\u0635.`, `Verbatim: the app automatically added ${deck.coverage.added} passage(s) of the source that the model had left out (see the slides without a title), so no text is lost.`));
        else if (deck.coverage && deck.coverage.verbatim) warn.push(L("\u0627\u0644\u0646\u0642\u0644 \u0627\u0644\u062D\u0631\u0641\u064A: \u062A\u062D\u0642\u0651\u0642 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0623\u0646 \u0643\u0644 \u062C\u0645\u0644 \u0627\u0644\u0645\u0635\u062F\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0641\u064A \u0627\u0644\u0634\u0631\u0627\u0626\u062D.", "Verbatim: the app checked that every sentence of the source is present in the slides."));
        if (assets.length) warn.push(L(`\u0646\u064F\u0633\u062E\u062A ${assets.length} \u0635\u0648\u0631\u0629/\u062C\u062F\u0648\u0644 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0625\u0644\u0649 \u0627\u0644\u0645\u0644\u0641 \u0628\u062F\u0642\u062A\u0647\u0627 \u0627\u0644\u0623\u0635\u0644\u064A\u0629 (${unitWord(src.kind, true)}: ${pageList([...new Set(assets.map((a) => a.n))])}).`, `${assets.length} picture(s)/table(s) were copied from the source into the file at their original resolution (${unitWord(src.kind, false)}: ${pageList([...new Set(assets.map((a) => a.n))])}).`));
        if (assets.failed && assets.failed.length) warn.push(L(`\u062A\u0639\u0630\u0651\u0631 \u0646\u0633\u062E \u0635\u0648\u0631 \u0627\u0644\u0635\u0641\u062D\u0627\u062A ${pageList(assets.failed)}\u061B \u062C\u0631\u0651\u0628 \u062E\u064A\u0627\u0631 \xAB\u0627\u0644\u0635\u0641\u062D\u0629 \u0643\u0627\u0645\u0644\u0629\xBB.`, `Could not copy the pictures of pages ${pageList(assets.failed)}; try the "whole page" option.`));
        if (verb2) warn.push(L(`\u0627\u0644\u0646\u0642\u0644 \u0627\u0644\u062D\u0631\u0641\u064A \u0645\u0633\u0642\u0648\u0641 \u0639\u0646\u062F ${capN} \u0634\u0631\u064A\u062D\u0629\u061B \u0627\u0644\u0646\u0635 \u0627\u0644\u0643\u0627\u0645\u0644 \u0641\u064A \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B${appendixCb.checked ? " \u0648\u0634\u0631\u0627\u0626\u062D \u0627\u0644\u0645\u0644\u062D\u0642" : ""} \u062F\u0648\u0646 \u062D\u0630\u0641.`, `Verbatim is capped at ${capN} slides; the full text is in speaker notes${appendixCb.checked ? " and appendix slides" : ""}, nothing dropped.`));
        status.textContent = warn.join("\n");
        preview(slides, src, verb2);
      } catch (e) {
        if (e && e.name === "AbortError") return;
        console.error(e);
        status.textContent = errMsg(e);
      } finally {
        clearInterval(__timer2);
        elapsedEl2.textContent = "";
        genBtn.disabled = false;
        cancelBtn2.hidden = true;
        cancelBtn2.style.display = "none";
      }
    }
    const LAYOUT_NAME = { title: L("\u0639\u0646\u0648\u0627\u0646", "Title"), bilingual: L("\u062B\u0646\u0627\u0626\u064A \u0627\u0644\u0644\u063A\u0629", "Bilingual"), twoUp: L("\u0634\u0631\u064A\u062D\u062A\u0627\u0646 \u0641\u064A \u0635\u0641\u062D\u0629 \u0628\u0639\u0645\u0648\u062F\u064A\u0646", "Two slides per page \xB7 two columns"), bullets: L("\u0646\u0642\u0627\u0637", "Points"), steps: L("\u062E\u0637\u0648\u0627\u062A", "Steps"), compare: L("\u0645\u0642\u0627\u0631\u0646\u0629", "Compare"), terms: L("\u0645\u0635\u0637\u0644\u062D\u0627\u062A", "Terms"), keypoint: L("\u0641\u0643\u0631\u0629 \u0631\u0626\u064A\u0633\u064A\u0629", "Key idea"), table: L("\u062C\u062F\u0648\u0644", "Table"), summary: L("\u062E\u0644\u0627\u0635\u0629", "Summary"), image: L("\u0635\u0648\u0631\u0629 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631", "Source picture") };
    const brief = (s) => s.layout === "image" ? s.images && s.images[0] ? `${s.images[0].w}\xD7${s.images[0].h}px` : "" : s.layout === "title" ? s.subtitle : s.layout === "bilingual" ? s.items.map((x) => x.en + " / " + x.ar).slice(0, 2).join(" \xB7 ") : s.layout === "twoUp" ? [s.left && s.left.title, s.right && s.right.title].filter(Boolean).join(" | ") : s.layout === "steps" ? s.steps.map((x) => x.label).join(" \u203A ") : s.layout === "compare" ? `${s.left.title}  \u21C4  ${s.right.title}` : s.layout === "terms" ? s.terms.map((x) => x.term).join(" \xB7 ") : s.layout === "table" ? s.headers.join(" | ") : s.layout === "keypoint" ? s.big : (s.bullets || []).slice(0, 2).join(" \u2022 ");
    function preview(slides, src, verbatim = false) {
      out.textContent = "";
      const nameIn = h("input", { type: "text", value: slides[0] && slides[0].title || "slides", style: { direction: "auto" } });
      const subjSel = h("select", null, h("option", { value: "" }, t("none")), subjects.map((x) => h("option", { value: x.id, selected: !!src && x.id === src.subjectId }, x.name)));
      const picked = () => slides.filter((x) => x._keep !== false);
      let cachedFile = null, cachedKey = "";
      const fileKey = () => JSON.stringify([slides.map((x) => [x._keep === false ? 0 : 1, x.title || "", (x.bullets || []).join("|"), x._typo || null]).join("~"), nameIn.value, templateSel.value, themeSel.value, langSel.value, verb, verbCb.checked, anatomyCb.checked, anatomySubject.value, anatomyView.value, snap3dCb.checked, logoCb.checked, effFontScale()]);
      const makeFile = async () => {
        const pick = picked();
        if (!pick.length) {
          toast(L("\u0627\u062E\u062A\u0631 \u0634\u0631\u064A\u062D\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644", "Pick at least one slide"), "err");
          return null;
        }
        const key = fileKey();
        if (cachedFile && cachedKey === key) return cachedFile;
        if (!window.ApexStudio && window.__apexStudioLoad) {
          const okS = await window.__apexStudioLoad();
          if (!okS) warnStudio();
        }
        const blob = await pw.buildPptx(pick, { targetSlides: pick.length + (anatomyCb.checked || snap3dCb.checked && window.__apexLast3dSnapshot ? 1 : 0), preserveSlides: !anatomyCb.checked && !(snap3dCb.checked && window.__apexLast3dSnapshot), sourcePageCount: span ? span.hi : 0, onWarnings: (ws) => {
          const mc = (ws || []).filter((w) => w.code === "missing_citation").length;
          if (mc) toast(L(`\u26A0 ${mc} \u0634\u0631\u064A\u062D\u0629 \u0628\u0644\u0627 \u0625\u062D\u0627\u0644\u0629 \u0645\u0635\u062F\u0631\u064A\u0629 \u0635\u0627\u0644\u062D\u0629 \u2014 \u0627\u0644\u062A\u062D\u0630\u064A\u0631 \u0645\u0643\u062A\u0648\u0628 \u0641\u064A \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0644\u0641.`, `\u26A0 ${mc} slide(s) have no valid source citation \u2014 the warning is written into the file's speaker notes.`), "err");
        }, templateMode: templateSel.value, theme: themeSel.value === "auto" ? void 0 : themeSel.value, themeObj: themeSel.value === "auto" && !styleObj ? void 0 : curTheme(), title: nameIn.value.trim() || pick[0].title, sourceId: src && src.id, sourceTitle: src && src.name, sourceKind: src && src.kind, verbatim, perSlide: langSel.value === "both" || verbCb.checked, logo: logoCb.checked, userEdited: slides.some((x) => x._edited || x._typo), anatomy: snap3dCb.checked && window.__apexLast3dSnapshot ? { kind: "anatomy", layout: "image", images: [window.__apexLast3dSnapshot], title: L("\u0644\u0642\u0637\u0629 \u0645\u0646 \u0646\u0645\u0648\u0630\u062C 3D", "3D model snapshot"), notes: "\u0644\u0642\u0637\u0629 \u0645\u0644\u062A\u0642\u0637\u0629 \u0645\u0646 \u0639\u0627\u0631\u0636 BodyParts3D \u062F\u0627\u062E\u0644 APEX \u0628\u0627\u0644\u0632\u0627\u0648\u064A\u0629 \u0648\u0627\u0644\u0625\u0628\u0631\u0627\u0632 \u0627\u0644\u062D\u0627\u0644\u064A\u064A\u0646. BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0" } : anatomyCb.checked ? { subject: anatomySubject.value, view: anatomyView.value } : false, JSZip: window.JSZip, fontScale: effFontScale() });
        const base = (nameIn.value.trim() || pick[0].title).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().replace(/\.pptx$/i, "").slice(0, 80) || "slides";
        cachedFile = new File([blob], base + ".pptx", { type: blob.type || "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
        cachedKey = key;
        return cachedFile;
      };
      let fileBusy = false;
      const setFileBusy = (on) => {
        fileBusy = on;
        dl.disabled = on;
        saveBtn.disabled = on;
        shareBtn.disabled = on;
        if (on) status.textContent = L("\u062C\u0627\u0631\u064D \u0625\u0646\u0634\u0627\u0621 \u0645\u0644\u0641 PPTX\u2026 \u0627\u0646\u062A\u0638\u0631 \u0644\u062D\u0638\u0627\u062A", "Building the PPTX file\u2026 please wait");
      };
      const fileErr = (e) => {
        console.error(e);
        const msg = L("\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0645\u0644\u0641 PPTX: ", "Could not build the PPTX file: ") + String(e && e.message || e);
        status.textContent = msg;
        toast(msg, "err");
      };
      const downloadFile = (f) => {
        const url = URL.createObjectURL(f);
        const a = h("a", { href: url, download: f.name });
        document.body.append(a);
        a.click();
        setTimeout(() => {
          a.remove();
          URL.revokeObjectURL(url);
        }, 4e3);
        status.textContent = L("\u062A\u0645 \u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0645\u0644\u0641: ", "Downloaded: ") + f.name;
        toast(L("\u062A\u0645 \u062A\u0646\u0632\u064A\u0644 PPTX", "PPTX downloaded"), "ok");
      };
      const dl = h("button", { class: "btn", type: "button", onclick: () => {
        if (fileBusy) return;
        if (cachedFile && cachedKey === fileKey()) {
          downloadFile(cachedFile);
          return;
        }
        setFileBusy(true);
        makeFile().then((f) => {
          if (f) downloadFile(f);
        }).catch(fileErr).finally(() => setFileBusy(false));
      }, html: icon("download") + `<span>${L("\u062A\u0646\u0632\u064A\u0644 PPTX", "Download PPTX")}</span>` });
      const saveBtn = h("button", { class: "btn secondary", type: "button", onclick: async () => {
        if (fileBusy) return;
        setFileBusy(true);
        try {
          const f = await makeFile();
          if (!f) return;
          if (docs.some((d) => d.name === f.name) && !await askConfirm(L(`\u064A\u0648\u062C\u062F \u0645\u0644\u0641 \u0628\u0646\u0641\u0633 \u0627\u0644\u0627\u0633\u0645 \xAB${f.name}\xBB \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629. \u0627\u0644\u062D\u0641\u0638 \u0633\u064A\u0636\u064A\u0641 \u0646\u0633\u062E\u0629 \u062C\u062F\u064A\u062F\u0629 \u0648\u0644\u0646 \u064A\u0645\u0633\u062D \u0627\u0644\u0642\u062F\u064A\u0645\u0629. \u0645\u062A\u0627\u0628\u0639\u0629\u061F`, `A file named "${f.name}" already exists in the library. Saving adds a new copy and keeps the old one. Continue?`))) return;
          const rec = await repo.addDocumentFromFile(f, { subjectId: subjSel.value || null, folderId: src && subjSel.value && subjSel.value === src.subjectId ? src.folderId || null : null });
          toast(L("\u062A\u0645 \u0627\u0644\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629", "Saved to the library"), "ok");
          status.textContent = "";
          status.append(h("a", { href: `#/library/doc/${rec.id}`, onclick: () => m.close() }, L("\u0641\u062A\u062D \u0627\u0644\u0634\u0631\u0627\u0626\u062D", "Open the slides")));
        } catch (e) {
          fileErr(e);
        } finally {
          setFileBusy(false);
        }
      }, html: icon("check") + `<span>${L("\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629", "Save to library")}</span>` });
      const shareBtn = h("button", { class: "btn secondary", type: "button", onclick: () => {
        if (fileBusy) return;
        if (cachedFile && cachedKey === fileKey()) {
          if (!(navigator.canShare && navigator.canShare({ files: [cachedFile] }))) {
            const msg = L("\u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 \u0628\u0627\u0644\u0645\u0644\u0641\u0627\u062A \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645\u0629 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u2014 \u0627\u0633\u062A\u062E\u062F\u0645 \xAB\u062A\u0646\u0632\u064A\u0644 PPTX\xBB \u0623\u0648 \xAB\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629\xBB.", "File sharing is not supported in this browser \u2014 use Download PPTX or Save to library.");
            status.textContent = msg;
            toast(msg, "err");
            return;
          }
          setFileBusy(true);
          navigator.share({ files: [cachedFile], title: cachedFile.name }).then(() => {
            status.textContent = L("\u062A\u0645\u062A \u0645\u0634\u0627\u0631\u0643\u0629 \u0627\u0644\u0645\u0644\u0641: ", "Shared: ") + cachedFile.name;
            toast(L("\u062A\u0645\u062A \u0645\u0634\u0627\u0631\u0643\u0629 PPTX", "PPTX shared"), "ok");
          }).catch((e) => {
            if (e && e.name === "AbortError") {
              status.textContent = L("\u0623\u064F\u0644\u063A\u064A\u062A \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 \u2014 \u0627\u0644\u0645\u0644\u0641 \u062C\u0627\u0647\u0632\u060C \u0627\u0636\u063A\u0637 \xAB\u0645\u0634\u0627\u0631\u0643\u0629 PPTX\xBB \u0645\u062A\u0649 \u0634\u0626\u062A.", "Share cancelled \u2014 the file is ready, tap Share PPTX whenever you like.");
            } else fileErr(e);
          }).finally(() => setFileBusy(false));
          return;
        }
        setFileBusy(true);
        makeFile().then((f) => {
          if (f) {
            status.textContent = L(`\u0627\u0644\u0645\u0644\u0641 \u062C\u0627\u0647\u0632: ${f.name} \u2014 \u0627\u0636\u063A\u0637 \xAB\u0645\u0634\u0627\u0631\u0643\u0629 PPTX\xBB \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0644\u0641\u062A\u062D \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629.`, `File ready: ${f.name} \u2014 tap Share PPTX again to open sharing.`);
            toast(L("\u0627\u0644\u0645\u0644\u0641 \u062C\u0627\u0647\u0632 \u0644\u0644\u0645\u0634\u0627\u0631\u0643\u0629", "File ready to share"), "ok");
          }
        }).catch(fileErr).finally(() => setFileBusy(false));
      }, html: icon("upload") + `<span>${L("\u0645\u0634\u0627\u0631\u0643\u0629 PPTX", "Share PPTX")}</span>` });
      if (profCb.checked) slides.forEach((x) => {
        x._typo = { ...x._typo || {}, bold: true };
      });
      const editorHost = h("div", { class: "mt" });
      out.append(
        h("div", { class: "small muted mb", dir: "auto" }, L(`\u0627\u0644\u0639\u062F\u062F \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0641\u064A \u0627\u0644\u0645\u0644\u0641: ${slides.length + (anatomyCb.checked || snap3dCb.checked && window.__apexLast3dSnapshot ? 1 : 0)} \u0634\u0631\u064A\u062D\u0629. \u0631\u0627\u062C\u0639\u0647\u0627 \u0648\u062D\u0631\u0651\u0631\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F: \u0642\u062F \u064A\u062E\u0637\u0626 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A. \u0623\u0644\u063A\u0650 \u062A\u062D\u062F\u064A\u062F \u0645\u0627 \u0644\u0627 \u062A\u0631\u064A\u062F\u0647.`, `Final count in the file: ${slides.length + (anatomyCb.checked || snap3dCb.checked && window.__apexLast3dSnapshot ? 1 : 0)} slides. Review and edit before relying on them: AI can make mistakes. Untick what you do not want.`)),
        editorHost,
        h("div", { class: "grid cols-2 mt" }, h("div", { class: "field" }, h("label", null, L("\u0627\u0633\u0645 \u0627\u0644\u0645\u0644\u0641", "File name")), nameIn), h("div", { class: "field" }, h("label", null, t("subject")), subjSel)),
        h("div", { class: "row gap-s mt wrap" }, dl, saveBtn, shareBtn)
      );
      loadPptStudio().then((PS) => {
        PS.mountEditor(editorHost, {
          slides,
          getFontScale: () => fontSel.value === "auto" ? 1.3 : Number(fontSel.value),
          setFontScale: (v) => {
            fontSel.value = String(v);
            saveFontPref();
            cachedFile = null;
            cachedKey = "";
          },
          onChange: () => {
            cachedFile = null;
            cachedKey = "";
          },
          onSaveDraft: () => saveStudioDraft(PS, slides, nameIn.value.trim() || slides[0] && slides[0].title || "slides", L)
        });
      }).catch((e) => {
        console.error(e);
        editorHost.append(h("div", { class: "banner err" }, L("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0645\u062D\u0631\u0631 \u0627\u0644\u0634\u0631\u0627\u0626\u062D \u2014 \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0646\u062A \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u062B\u0645 \u064A\u0639\u0645\u0644 \u0623\u0648\u0641\u0644\u0627\u064A\u0646.", "Slide editor failed to load \u2014 connect once, then it works offline.")));
      });
    }
  }
  function aiKeyBox2(A, forceOpen = false, opts = {}) {
    ensurePptFormStyles();
    const ar = (document.documentElement.lang || "ar") !== "en";
    const m = (a, e) => ar ? a : e;
    const sel = h("select", { onchange: () => {
      if (opts.feature && A.setFeatureProvider) A.setFeatureProvider(opts.feature, sel.value);
      else A.setProvider(sel.value);
      sync();
    } }, Object.entries(A.PROVIDERS).filter(([k, pr]) => k === "muse" || k === "gemini" || !pr.noKey).map(([k, pr]) => h("option", { value: k, selected: k === (opts.feature && A.getFeatureProvider ? A.getFeatureProvider(opts.feature) : A.getProvider()) }, A.providerLabel ? A.providerLabel(k) : pr.label)));
    const remember = h("input", { type: "checkbox", checked: true, onchange: () => A.setKey(key.value, sel.value, { remember: remember.checked }) });
    const key = h("input", { type: "password", dir: "ltr", autocomplete: "off", oninput: () => A.setKey(key.value, sel.value, { remember: remember.checked }) });
    const dl = h("datalist", { id: "apex-models-" + Math.random().toString(36).slice(2, 7) });
    const mdl = h("input", { type: "text", dir: "ltr", list: dl.id, oninput: () => A.setModel(mdl.value, sel.value) });
    const note = h("div", { class: "small muted mt-s" });
    const keyPolicy = h(
      "div",
      { class: "small muted mt-s" },
      h("label", { class: "ppt-check" }, remember, h("span", null, m("\u062D\u0641\u0638 \u0645\u0641\u062A\u0627\u062D\u064A \u0645\u062D\u0644\u064A\u064B\u0627 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645", "Save my key locally on this device only when used"))),
      h("p", { class: "mt-s" }, m("\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0641\u062A\u0627\u062D \u0627\u0641\u062A\u0631\u0627\u0636\u064A \u0623\u0648 \u0645\u0636\u0645\u0651\u0646 \u0645\u0646 \u0639\u0646\u062F\u0646\u0627. \u0625\u0646 \u0623\u0644\u063A\u064A\u062A \u0627\u0644\u062E\u064A\u0627\u0631 \u064A\u0628\u0642\u0649 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0641\u064A \u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0642\u0637. localStorage \u0644\u064A\u0633 \u062A\u0634\u0641\u064A\u0631\u064B\u0627 \u0642\u0648\u064A\u064B\u0627\u061B \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u0633\u062A\u0628\u0639\u062F \u0645\u0646 \u0627\u0644\u0646\u0633\u062E \u0648\u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0648\u0627\u0644\u0633\u062C\u0644\u0627\u062A \u0648\u0627\u0644\u0645\u0647\u0627\u0645.", "There is no default or embedded key from us. If unchecked, the key stays in session memory only. localStorage is not strong encryption; the key is excluded from backups, export, logs and tasks.")),
      h("button", { class: "btn ghost small mt-s", type: "button", onclick: () => {
        if (A.clearKey) A.clearKey(sel.value);
        else A.setKey("", sel.value, { remember: false });
        key.value = "";
        remember.checked = true;
        sync();
      } }, m("\u0645\u0633\u062D \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u062D\u0627\u0644\u064A \u0627\u0644\u0622\u0646", "Clear current key now"))
    );
    const pingOut = h("div", { class: "small mt-s", dir: "auto" });
    const pingBtn = h("button", { class: "btn ghost sm", type: "button", onclick: async () => {
      pingOut.textContent = m("\u062C\u0627\u0631\u064A \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631...", "Testing...");
      const r = await A.geminiPing({ apiKey: key.value || A.getKey(sel.value), model: mdl.value || A.getModel(sel.value) });
      pingOut.textContent = (r.ok ? m("\u2714 \u0631\u062F \u062C\u064A\u0645\u0646\u064A", "\u2714 Gemini replied") : m("\u2716 \u0641\u0634\u0644 \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631", "\u2716 Test failed")) + ` (${r.ms} ms): ` + String(r.text).slice(0, 900);
    } }, m("\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D", "Test key"));
    function sync() {
      const pr = A.PROVIDERS[sel.value];
      key.value = A.getKey(sel.value);
      key.placeholder = pr.keyHint || "";
      mdl.value = A.getModel(sel.value);
      dl.textContent = "";
      pr.models.forEach((mm) => dl.append(h("option", { value: mm.id }, mm.label)));
      mdl.placeholder = m("\u0627\u0633\u0645 \u0627\u0644\u0646\u0645\u0648\u0630\u062C", "Model name");
      key.hidden = mdl.hidden = !!pr.noKey;
      keyPolicy.hidden = !!pr.noKey;
      remember.checked = !A.keyStorageState || A.keyStorageState(sel.value) !== "session";
      note.textContent = sel.value === "muse" ? m("\u064A\u0646\u0641\u0651\u0630\u0647\u0627 Muse \u062D\u0642\u0643 \u062F\u0627\u062E\u0644 APEX \u2014 \u0628\u0644\u0627 \u0645\u0641\u062A\u0627\u062D Gemini\u060C \u0648\u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u062D\u0641\u0648\u0638.", "Your own Muse runs this inside APEX \u2014 no Gemini key, choice saved.") : pr.noKey ? m("\u0647\u0630\u0627 \u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0645\u062C\u0627\u0646\u064A \u0648\u0644\u0627 \u064A\u062D\u062A\u0627\u062C \u0645\u0641\u062A\u0627\u062D\u0627\u064B.", "This provider is free and needs no key.") : m("\u0623\u062F\u062E\u0644 \u0645\u0641\u062A\u0627\u062D\u0643 \u0623\u0646\u062A \u0641\u0642\u0637. \u0644\u0644\u062D\u0635\u0648\u0644 \u0639\u0644\u064A\u0647: ", "Enter your own key only. Get one at: ") + (sel.value === "gemini" ? " \xB7 " + m(A.GEMINI_NOTE.ar, A.GEMINI_NOTE.en) : "");
      if (!pr.noKey && pr.keyUrl) note.append(" ", keyLinkNode(pr.keyUrl));
      pingBtn.hidden = pingOut.hidden = sel.value !== "gemini";
    }
    sync();
    return h("details", { class: "mb", open: forceOpen || !opts.startClosed && !A.PROVIDERS[A.getProvider()].noKey && !A.getKey() }, h("summary", { style: { cursor: "pointer" } }, m("\u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0648\u0645\u0641\u062A\u0627\u062D API", "Provider & API key")), h("div", { class: "grid cols-3 mt-s" }, sel, key, mdl, dl), note, keyPolicy, h("div", { class: "mt-s" }, pingBtn), pingOut);
  }
  function gemHead(name, sub, onBack, onGear) {
    const ar = (document.documentElement.lang || "ar") !== "en";
    const back = h("button", {
      class: "axd-gem-ic",
      type: "button",
      "aria-label": ar ? "\u0631\u062C\u0648\u0639" : "Back",
      title: ar ? "\u0631\u062C\u0648\u0639" : "Back",
      onclick: onBack,
      html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
    });
    const gear = h("button", {
      class: "axd-gem-ic",
      type: "button",
      "aria-label": ar ? "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062F\u0631\u062F\u0634\u0629" : "Chat settings",
      title: ar ? "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062F\u0631\u062F\u0634\u0629" : "Chat settings",
      onclick: onGear,
      html: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.24.6.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg>'
    });
    return h(
      "div",
      { class: "apex-chat-head axd-gem-head" },
      back,
      h("div", { class: "axd-gem-who" }, h("b", null, name), h("small", null, sub)),
      gear
    );
  }
  function aiAsk(d) {
    if (!guard()) return;
    if (ai.ensureChatStyles) ai.ensureChatStyles();
    const ar = (document.documentElement.lang || "ar") !== "en";
    const L = (a, e) => ar ? a : e;
    const log = h("div", { class: "apex-chat-log", "aria-live": "polite" });
    const q = h("textarea", { rows: 1, style: { direction: "auto" }, "aria-label": t("ai_ask_ph") });
    const status = h("div", { class: "small muted", role: "status", style: { flex: "none", minHeight: "1.2em" } });
    const history = [];
    let text = null;
    let busy = false;
    const pFrom = h("input", { type: "number", min: 1, placeholder: t("ai_page_from") });
    const pTo = h("input", { type: "number", min: 1, placeholder: t("ai_page_to") });
    const rangeRow = h("div", { class: "field", hidden: !(d.kind === "pdf" || d.kind === "pptx") }, h("label", null, t("ai_pages")), h("div", { class: "row gap-s" }, pFrom, h("span", { class: "muted" }, "\u2013"), pTo));
    const keyBar = h("div", { class: "apex-keybar", role: "status" });
    const paintKeyBar = () => {
      const ks = ai.keyStatus ? ai.keyStatus() : null;
      const bad = !!(ks && (ks.state === "nokey" || ks.state === "dead"));
      keyBar.className = "apex-keybar" + (bad ? " bad" : "");
      keyBar.hidden = !bad;
      keyBar.textContent = ks ? ks.label : "";
      if (bad) keyBar.append(" ", h("button", { class: "btn sm", type: "button", onclick: () => {
        if (window.APEX_AI_SETTINGS) window.APEX_AI_SETTINGS();
        else status.textContent = L("\u0627\u0641\u062A\u062D \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2190 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0644\u0625\u0636\u0627\u0641\u0629 \u0645\u0641\u062A\u0627\u062D \u062C\u062F\u064A\u062F.", "Open Settings \u2192 AI to add a fresh key.");
      } }, L("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0641\u062A\u0627\u062D", "Key settings")));
    };
    paintKeyBar();
    const bubble = (role, msg) => {
      const el = h("div", { class: "apex-bub " + (role === "user" ? "u" : "a") });
      const body = h("div", { html: fmt(msg) });
      el.append(body);
      if (role === "user") el.append(h("div", { class: "st", role: "status" }));
      log.append(el);
      if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
      return el;
    };
    async function send(questionOverride) {
      const question = (questionOverride != null ? questionOverride : q.value).trim();
      if (busy) {
        status.textContent = L("\u062C\u0627\u0631\u064D \u0625\u0631\u0633\u0627\u0644 \u0633\u0624\u0627\u0644\u0643 \u0627\u0644\u0633\u0627\u0628\u0642 \u2014 \u0627\u0646\u062A\u0638\u0631 \u0631\u062F\u0647\u060C \u0648\u0633\u0624\u0627\u0644\u0643 \u0627\u0644\u062C\u062F\u064A\u062F \u0645\u062D\u0641\u0648\u0638 \u0641\u064A \u062E\u0627\u0646\u0629 \u0627\u0644\u0643\u062A\u0627\u0628\u0629.", "Your previous question is still sending \u2014 the new one stays in the box.");
        return;
      }
      if (!question) {
        status.textContent = L("\u0627\u0643\u062A\u0628 \u0633\u0624\u0627\u0644\u0643 \u0623\u0648\u0644\u064B\u0627 \u0641\u064A \u062E\u0627\u0646\u0629 \u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0623\u0633\u0641\u0644 \u0627\u0644\u0634\u0627\u0634\u0629\u060C \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0625\u0631\u0633\u0627\u0644\xBB.", "Type your question first, then tap Send.");
        q.focus();
        return;
      }
      const c = creds("file-chat");
      if (needKey(c)) {
        paintKeyBar();
        status.textContent = t("ai_need_key") + L(" \u0633\u0624\u0627\u0644\u0643 \u0645\u062D\u0641\u0648\u0638 \u0641\u064A \u0627\u0644\u062E\u0627\u0646\u0629 \u0648\u0644\u0645 \u064A\u064F\u0631\u0633\u0644.", " Your question stays in the box, unsent.");
        return;
      }
      busy = true;
      sendBtn.disabled = true;
      status.textContent = t("ai_working");
      const ub = bubble("user", question);
      const st = ub.querySelector(".st");
      st.textContent = L("\u23F3 \u062C\u0627\u0631\u064D \u0627\u0644\u0625\u0631\u0633\u0627\u0644\u2026", "\u23F3 Sending\u2026");
      if (questionOverride == null) {
        q.value = "";
        q.style.height = "";
      }
      const fail = (msg) => {
        st.textContent = "\u2716 " + msg;
        const rb = h("button", { class: "btn sm secondary", type: "button", style: { marginTop: "6px" }, onclick: () => {
          ub.remove();
          send(question);
        } }, L("\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0625\u0631\u0633\u0627\u0644", "Retry"));
        ub.append(rb);
        if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
      };
      let wait;
      try {
        const rq = ai.pageRangeFrom(question);
        let ctx = null;
        let budget = ai.budgetFor(c.provider);
        const fromBox = Number(pFrom.value) || 0, toBox = Number(pTo.value) || 0;
        const pdfOrPptx = d.kind === "pdf" || d.kind === "pptx";
        let lo = 0, hi = 0;
        if (pdfOrPptx && fromBox) {
          lo = fromBox;
          hi = Math.max(lo, toBox || lo);
        } else if (pdfOrPptx && rq) {
          lo = rq.from;
          hi = rq.to;
        }
        if (lo) {
          status.textContent = `${t("ai_pages_used")} ${lo}${hi !== lo ? "\u2013" + hi : ""}`;
          ctx = await rangeText(d, lo, hi);
          if (!ctx || !ctx.trim()) throw new ai.AiError("notext", "no text in range");
          budget = Math.max(ai.budgetFor(c.provider), ctx.length);
        } else {
          if (text === null) text = await docText(d, status);
          ctx = text;
        }
        explainTopic = d.name;
        const spread = explainParts(ctx, c).length > 1 && (lo || ctx.length > budget);
        const nParts = spread ? explainParts(ctx, c).length : 1;
        if (spread && nParts > 1 && c.provider === "gemini" && ai.splitKeys(c.apiKey).length > 1) {
          const plan = ar ? `\u0633\u064A\u064F\u0642\u0633\u064E\u0651\u0645 ${lo ? "\u0627\u0644\u0646\u0637\u0627\u0642" : "\u0627\u0644\u0645\u0644\u0641"} \u0625\u0644\u0649 ${nParts} \u0623\u062C\u0632\u0627\u0621\u060C \u064A\u0646\u0641\u064E\u0651\u0630 \u0643\u0644 \u062C\u0632\u0621 \u0628\u0645\u0641\u062A\u0627\u062D \u0645\u062E\u062A\u0644\u0641 \u0628\u0627\u0644\u062A\u0648\u0627\u0632\u064A\u060C \u062B\u0645 \u062A\u064F\u062C\u0645\u0639 \u0627\u0644\u0625\u062C\u0627\u0628\u0627\u062A \u0628\u0646\u0641\u0633 \u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0623\u062C\u0632\u0627\u0621. \u0645\u062A\u0627\u0628\u0639\u0629\u061F` : `${lo ? "The range" : "The sheet"} will be split into ${nParts} parts; each part runs on its own key in parallel, then the answers are joined in the same order. Continue?`;
          if (!window.confirm(plan)) {
            status.textContent = "";
            fail(L("\u0623\u064F\u0644\u063A\u064A \u0642\u0628\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u2014 \u0633\u0624\u0627\u0644\u0643 \u0645\u062D\u0641\u0648\u0638 \u0647\u0646\u0627.", "Cancelled before sending \u2014 your question is kept here."));
            return;
          }
          status.textContent = ar ? `\u062A\u0646\u0641\u064A\u0630 ${nParts} \u0623\u062C\u0632\u0627\u0621 \u0628\u0627\u0644\u062A\u0648\u0627\u0632\u064A...` : `Running ${nParts} parts in parallel...`;
        }
        wait = bubble("ai", "\u2026");
        const raw = spread ? await explainRange(ctx, question, c, void 0, ai.CHAT_SYSTEM, `
FOCUS: this is part {i} of {n} of ${lo ? "the chosen pages" : "the sheet"}. Answer the question using this part. If the question covers the whole sheet, cover this part only. Keep the page or slide markers in your answer.`, (done, n) => {
          status.textContent = ar ? `\u0627\u0646\u062A\u0647\u0649 ${done} \u0645\u0646 ${n} \u0623\u062C\u0632\u0627\u0621 (\u062B\u0645 \u062A\u064F\u062C\u0645\u0639 \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628)` : `${done} of ${n} parts done (then joined in order)`;
        }, (txt) => {
          if (wait) {
            wait.firstChild.innerHTML = fmt(txt + "\n\n\u2026");
            if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
          }
        }) : await ai.callModel({ ...c, system: ai.CHAT_SYSTEM, maxTokens: 4500, cont: true, prompt: ai.buildChatPrompt(ctx, question, history, budget) });
        const ans = String(raw).trim();
        wait.firstChild.innerHTML = fmt(ans);
        history.push({ role: "user", text: question }, { role: "ai", text: ans });
        st.textContent = L("\u2713 \u0623\u064F\u0631\u0633\u0644 \u0648\u0648\u0635\u0644 \u0627\u0644\u0631\u062F", "\u2713 Sent \u2014 reply received");
        status.textContent = "";
        if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
        paintKeyBar();
      } catch (e) {
        if (wait) wait.remove();
        console.error(e);
        fail(L("\u0641\u0634\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u2014 \u0633\u0624\u0627\u0644\u0643 \u0645\u062D\u0641\u0648\u0638 \u0647\u0646\u0627 \u0648\u0644\u0645 \u064A\u0636\u0650\u0639.", "Sending failed \u2014 your question is kept here."));
        status.textContent = errMsg(e);
        paintKeyBar();
      } finally {
        busy = false;
        sendBtn.disabled = false;
      }
    }
    const sendBtn = h("button", { class: "btn apex-gem-send", type: "button", "aria-label": t("ai_ask_send"), title: t("ai_ask_send"), onclick: () => send(), html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>' });
    async function saveChat() {
      if (!history.length) {
        status.textContent = t("ai_chat_empty");
        return;
      }
      const title = `${t("ai_chat_title")} \u2014 ${d.name}`.slice(0, 120);
      const body = `<h3>${esc(d.name)}</h3>` + history.map((m) => `<p><b>${esc(m.role === "user" ? t("ai_you") : t("ai_tutor"))}:</b></p><div>${fmt(m.text)}</div>`).join("");
      try {
        const n = await db.create("notes", { title, body, subjectId: d.subjectId || null, tags: ["ai-chat"], favorite: 0, documentId: null, updated: Date.now() }, "note");
        await db.create("documents", { name: title, kind: "note", noteId: n.id, subjectId: d.subjectId || null, folderId: d.folderId || null, size: 0, favorite: 0, lastOpened: 0, progress: 0 }, "doc");
        toast(t("ai_chat_saved"), "ok");
        status.textContent = t("ai_chat_saved");
      } catch (e) {
        console.error(e);
        status.textContent = (e == null ? void 0 : e.message) || "error";
      }
    }
    const saveBtn = h("button", { class: "btn ghost", type: "button", style: { flex: "none", minHeight: "52px" }, onclick: saveChat, html: icon("check") + `<span>${t("ai_save_chat")}</span>` });
    const ttsHost = h("div");
    const ttsBtn = h("button", { class: "btn ghost", type: "button", onclick: () => {
      const a = history.filter((m) => m.role !== "user").pop();
      if (!a) {
        status.textContent = t("ai_chat_empty");
        return;
      }
      if (window.APEX_TTS) window.APEX_TTS.open(ttsHost, a.text, (m) => {
        status.textContent = m;
      });
      else status.textContent = L("\u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0627\u0644\u0622\u0646 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0646\u0633\u062E\u0629.", "Read-aloud is not available in this build.");
    } }, window.APEX_TTS ? window.APEX_TTS.label() : "\u{1F50A}");
    const liveHost = h("div");
    const liveBtn = h("button", { class: "btn ghost", type: "button", onclick: () => {
      if (window.APEX_LIVE) window.APEX_LIVE.open(liveHost, { getContext: async () => {
        const fb = Number(pFrom.value) || 0, tb = Number(pTo.value) || 0;
        if ((d.kind === "pdf" || d.kind === "pptx") && fb) return await rangeText(d, fb, Math.max(fb, tb || fb));
        return await docText(d, status);
      }, say: (m) => {
        status.textContent = m;
      } });
      else status.textContent = L("\u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0627\u0644\u0635\u0648\u062A\u064A\u0629 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0627\u0644\u0622\u0646 \u2014 \u0627\u0633\u0623\u0644 \u0643\u062A\u0627\u0628\u0629\u064B \u0647\u0646\u0627.", "Live voice is not available now \u2014 ask in text here.");
    } }, window.APEX_LIVE ? window.APEX_LIVE.label() : "\u{1F399}\uFE0F");
    q.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        send();
      }
    });
    q.addEventListener("input", () => {
      q.style.height = "auto";
      q.style.height = Math.min(120, q.scrollHeight) + "px";
    });
    const adv = h(
      "details",
      { class: "apex-adv axd-gem-adv", hidden: true },
      h("summary", null, L("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062F\u0631\u062F\u0634\u0629: \u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0648\u0627\u0644\u0645\u0641\u062A\u0627\u062D\u060C \u0646\u0637\u0627\u0642 \u0627\u0644\u0635\u0641\u062D\u0627\u062A\u060C \u0627\u0644\u0635\u0648\u062A", "Chat settings: provider & key, page range, voice")),
      h("div", { class: "banner err mb small" }, t("ai_accuracy_warn")),
      aiKeyBox2(ai, false, { feature: "file-chat" }),
      rangeRow,
      ttsHost,
      liveHost,
      h("div", { class: "row gap-s mb" }, saveBtn, ttsBtn, liveBtn)
    );
    let mRef = null;
    const provName = () => creds("file-chat").provider === "muse" ? ai.museName ? ai.museName() : "Muse" : "Gemini";
    const head = gemHead(
      provName(),
      d.name,
      () => {
        if (mRef) mRef.close();
      },
      () => {
        adv.hidden = !adv.hidden;
        adv.open = !adv.hidden;
      }
    );
    const provSeg = h("div", { class: "apex-prov-seg", role: "group", "aria-label": L("\u0627\u062E\u062A\u0631 \u0645\u0632\u0648\u0651\u062F \u0627\u0644\u0634\u0631\u062D", "Choose explanation provider"), style: { display: "flex", gap: "0", margin: "8px 12px 0", border: "2px solid var(--border,#ccc)", borderRadius: "999px", overflow: "hidden", flex: "none" } });
    const paintProv = () => {
      const cur = creds("file-chat").provider;
      provSeg.textContent = "";
      [["muse", (ai.museName ? ai.museName() : "Muse") + " (Muse)"], ["gemini", "Google Gemini"]].forEach(([p, label]) => {
        provSeg.append(h("button", {
          type: "button",
          "data-prov": p,
          style: { flex: "1", border: "0", padding: "11px", font: "inherit", fontWeight: "800", cursor: "pointer", minHeight: "48px", background: cur === p ? "linear-gradient(135deg,#6948CC,#0EA5A4)" : "var(--surface2,#f3f4f6)", color: cur === p ? "#fff" : "inherit" },
          onclick: () => {
            if (ai.setFeatureProvider) ai.setFeatureProvider("file-chat", p);
            else ai.setProvider(p);
            const b = head.querySelector("b");
            if (b) b.textContent = provName();
            paintProv();
            paintKeyBar();
          }
        }, label));
      });
    };
    paintProv();
    mRef = modal({
      title: `${t("ai_ask_title")} \u2014 ${d.name}`,
      wide: true,
      body: h(
        "div",
        { class: "apex-chat-full apex-gem-clean" },
        head,
        provSeg,
        keyBar,
        log,
        status,
        adv,
        h("div", { class: "apex-chat-comp" }, q, sendBtn)
      ),
      actions: []
    });
  }
  const EXPLAIN_FOCUS = "\n\nFOCUS RULES FOR THIS REQUEST: the excerpt is ONE page or slide only. Explain only what is on it. It is extracted TEXT, so you cannot see pictures, diagrams, charts or formatting; if the text is short, fragmentary or clearly refers to a figure, say so plainly and explain only what the text supports instead of guessing what the picture shows. Keep what comes from the page clearly separate from what comes from general knowledge, and label the general-knowledge part. Never present a medical fact as certain unless it is on the page or is standard textbook knowledge.";
  const EXPLAIN_RANGE_FOCUS = "\n\nFOCUS RULES FOR THIS REQUEST: the excerpt is one PART of a range of consecutive pages or slides. Each page or slide starts with its marker like [\u0635\u0641\u062D\u0629 N] or [\u0634\u0631\u064A\u062D\u0629 N]. Explain every page in this part, in order, with a short heading showing its number. Use only what is on those pages; the text is extracted, so pictures and diagrams are not visible. Label general knowledge separately. Do not talk about pages that are not in this part.";
  const isPageMark = (x) => /^\[(?:صفحة|شريحة) \d+\]$/.test(String(x).trim());
  function splitTextForParts(text, size = 1200) {
    const out = [];
    let cur = "";
    for (const b of String(text).split(/\n+/).filter((x) => x.trim())) {
      if (cur && !isPageMark(cur) && (isPageMark(b) || (cur + "\n" + b).length > size)) {
        out.push(cur);
        cur = b;
      } else cur = cur ? cur + "\n" + b : b;
      while (cur.length > size * 1.5) {
        let cut = cur.lastIndexOf(" ", size);
        if (cut < size / 2) cut = size;
        out.push(cur.slice(0, cut));
        cur = cur.slice(cut).trim();
      }
    }
    if (cur) out.push(cur);
    return out.length ? out : [String(text)];
  }
  function explainParts(ctx, c) {
    const keyN = c.provider === "gemini" ? Math.max(1, ai.splitKeys(c.apiKey).length) : 1;
    const marks = [...String(ctx).matchAll(/\[(?:صفحة|شريحة) \d+\]/g)];
    if (marks.length) {
      const units = marks.length;
      const len = String(ctx).length;
      let want = Math.ceil(units / 5);
      if (keyN > 1) want = Math.max(want, Math.min(keyN, units, Math.max(1, Math.floor(len / 1200))));
      want = Math.max(1, Math.min(want, units));
      const groups = [];
      let at = 0;
      for (let g = 0; g < want; g++) {
        const take = Math.floor(units / want) + (g < units % want ? 1 : 0);
        const start = at === 0 ? 0 : marks[at].index;
        const end = at + take < units ? marks[at + take].index : ctx.length;
        groups.push(ctx.slice(start, end).trim());
        at += take;
      }
      return groups.flatMap((g) => g.length > 12e3 ? splitTextForParts(g, 12e3) : [g]);
    }
    if (keyN === 1 && ctx.length > 6e3) return ai.slideParts(ctx, c.provider, false, "auto", c.apiKey);
    return splitTextForParts(ctx, Math.max(1200, Math.ceil(ctx.length / keyN)));
  }
  let explainTopic = "";
  function cleanPart(t2) {
    let lines = String(t2 || "").replace(/\r/g, "").split("\n");
    const isSep = (x) => /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(x);
    const isIntro = (x) => {
      const y = x.trim();
      return y.length > 0 && y.length < 240 && /[:：]\s*\**$/.test(y) && !/^(?:\d+[.)]|[-*•#>]|\[|\*\*|\|)/.test(y);
    };
    const isMarkOnly = (x) => /^[\s\[\]\d,،و–-]*(?:(?:صفحة|شريحة|page|slide)[\s\[\]\d,،و–-]*)+$/i.test(x.replace(/[*#]/g, ""));
    for (let guard2 = 0; guard2 < 4; guard2++) {
      while (lines.length && (!lines[0].trim() || isSep(lines[0]))) lines.shift();
      let k = lines.findIndex((x) => x.trim());
      if (k < 0) break;
      if (isMarkOnly(lines[k])) {
        const k2 = lines.findIndex((x, n) => n > k && x.trim() && !isSep(x));
        if (k2 < 0) break;
        k = k2;
      }
      if (isIntro(lines[k]) && !isMarkOnly(lines[k])) {
        lines.splice(k, 1);
        continue;
      }
      break;
    }
    while (lines.length && (!lines[lines.length - 1].trim() || isSep(lines[lines.length - 1]))) lines.pop();
    return lines.join("\n").trim();
  }
  function partRules() {
    return `

RULES: Start directly with the content. No greeting, no welcome, no "dear student", no introduction, no closing remarks, no repeated headings for the topic. Do not summarize the whole document${explainTopic ? ' (the document is: "' + explainTopic + '"; use this only to understand the terms)' : ""}. Explain only what is on the pages of this part.`;
  }
  async function explainRange(ctx, question, c, signal, sys = ai.CHAT_SYSTEM, focus = EXPLAIN_RANGE_FOCUS, onProgress = null, onPartial = null) {
    const parts = explainParts(ctx, c);
    const n = parts.length;
    const keyN = c.provider === "gemini" ? ai.splitKeys(c.apiKey).length : 1;
    const conc = Math.max(1, Math.min(n, keyN > 1 ? keyN : 3));
    const out = new Array(n);
    const failed = [];
    let next = 0;
    let done = 0;
    const MK = /\[(?:صفحة|شريحة) (\d+)\]/g;
    const midLine = (t2) => {
      const m = Math.floor(t2.length / 2), lo = Math.floor(t2.length * 0.3), hi = Math.floor(t2.length * 0.7);
      let k = t2.lastIndexOf("\n", m);
      if (k >= lo) return k + 1;
      k = t2.indexOf("\n", m);
      if (k > 0 && k <= hi) return k + 1;
      k = t2.lastIndexOf(" ", m);
      return k >= lo ? k + 1 : m;
    };
    const splitSrc = (src) => {
      const ms = [...src.matchAll(MK)];
      if (ms.length >= 2) {
        const k2 = ms[Math.floor(ms.length / 2)].index;
        return [src.slice(0, k2).trim(), src.slice(k2).trim()];
      }
      const k = midLine(src);
      return [src.slice(0, k).trim(), src.slice(k).trim()];
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    async function piece(src, i, depth, wi) {
      let lastErr = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const txt = await ai.callModel({ ...c, system: sys + focus.replace("{i}", String(i + 1)).replace("{n}", String(n)) + (focus.includes("{i}") ? "" : `
This is part ${i + 1} of ${n}.`) + partRules(), maxTokens: 8e3, signal, cont: "split", keyIndex: c.provider === "gemini" ? wi != null ? wi : i : void 0, prompt: ai.buildChatPrompt(src, String(question) + partRules(), [], Math.max(ai.budgetFor(c.provider), src.length)) });
          return cleanPart(String(txt || ""));
        } catch (e) {
          if (e && (e.name === "AbortError" || ["auth", "nokey", "model"].includes(e.code))) throw e;
          lastErr = e;
          if (e && e.code === "cut" && src.length > 600 && depth < 6) {
            const partial = String(e.partial || "");
            const srcNums = [...src.matchAll(MK)].map((m) => Number(m[1]));
            const lines = partial.split("\n");
            let keepTo = -1;
            let lastNum = null;
            for (let k = lines.length - 1; k >= 0; k--) {
              const m = lines[k].match(/(?:صفحة|شريحة|page|slide)\D{0,6}(\d+)/i);
              if (m && srcNums.includes(Number(m[1])) && Number(m[1]) !== srcNums[0]) {
                keepTo = k;
                lastNum = Number(m[1]);
                break;
              }
            }
            if (keepTo > 0) {
              const idx = src.search(new RegExp("\\[(?:\u0635\u0641\u062D\u0629|\u0634\u0631\u064A\u062D\u0629) " + lastNum + "\\]"));
              if (idx > 0) {
                const kept = cleanPart(lines.slice(0, keepTo).join("\n"));
                const more = await piece(src.slice(idx).trim(), i, depth + 1, wi);
                return [kept, more].filter(Boolean).join("\n\n");
              }
            }
            const [a, b] = splitSrc(src);
            if (a && b) {
              const x = await piece(a, i, depth + 1, wi);
              const y = await piece(b, i, depth + 1, wi);
              return [x, y].filter(Boolean).join("\n\n");
            }
          }
          if (attempt === 0) await wait(6e3);
        }
      }
      if (lastErr) console.warn("explain part failed", lastErr);
      return null;
    }
    const ready = new Array(n).fill(false);
    const showPrefix = () => {
      if (!onPartial) return;
      let k = 0;
      const got = [];
      while (k < n && ready[k]) {
        if (out[k]) got.push(out[k]);
        k++;
      }
      if (got.length) onPartial(got.join("\n\n"), k, n);
    };
    const worker = async (wi) => {
      while (next < n) {
        const i = next++;
        out[i] = await piece(parts[i], i, 0, wi);
        if (!out[i]) failed.push(i + 1);
        ready[i] = true;
        done++;
        if (onProgress) onProgress(done, n);
        showPrefix();
      }
    };
    await Promise.all(Array.from({ length: conc }, (_, wi) => worker(wi)));
    const good = out.filter(Boolean);
    if (!good.length) throw new ai.AiError("parse", "empty reply");
    return good.join("\n\n") + (failed.length ? `

(\u062A\u0639\u0630\u0651\u0631 \u0634\u0631\u062D \u0627\u0644\u062C\u0632\u0621 ${failed.join("\u060C ")}\u060C \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629)` : "");
  }
  async function aiExplainPage(d, page, { selection = "", onSave } = {}) {
    if (!d || d.kind !== "pdf" && d.kind !== "pptx") {
      toast("\u0634\u0631\u062D \u0627\u0644\u0635\u0641\u062D\u0629 \u0645\u062A\u0627\u062D \u0644\u0645\u0644\u0641\u0627\u062A PDF \u0648PPTX \u0641\u0642\u0637.", "err");
      return;
    }
    if (ai.ensureChatStyles) ai.ensureChatStyles();
    if (!guard()) return;
    page = Math.max(1, Math.round(Number(page)) || 1);
    const ar = (document.documentElement.lang || "ar") !== "en";
    const m = (a, e) => ar ? a : e;
    const unit = d.kind === "pptx" ? m("\u0627\u0644\u0634\u0631\u064A\u062D\u0629", "slide") : m("\u0627\u0644\u0635\u0641\u062D\u0629", "page");
    const sel = String(selection || "").replace(/\s+/g, " ").trim().slice(0, 1200);
    const pFrom = h("input", { type: "number", min: 1, value: page, style: { width: "90px" } });
    const pTo = h("input", { type: "number", min: 1, value: page, style: { width: "90px" } });
    const rng = () => {
      const a = Math.max(1, Math.round(Number(pFrom.value)) || page);
      const b = Math.max(a, Math.round(Number(pTo.value)) || a);
      return [a, b];
    };
    const rl = () => {
      const [a, b] = rng();
      return a === b ? String(a) : `${a}\u2013${b}`;
    };
    const rangeRow = h("div", { class: "field" }, h("label", null, m("\u0627\u0644\u0635\u0641\u062D\u0627\u062A", "Pages")), h("div", { class: "row gap-s" }, pFrom, h("span", { class: "muted" }, "\u2013"), pTo));
    const Q = {
      explain: () => sel ? m(`\u0627\u0634\u0631\u062D \u0644\u064A \u0647\u0630\u0627 \u0627\u0644\u062C\u0632\u0621 \u0627\u0644\u0645\u062D\u062F\u062F \u0645\u0646 ${unit} \u0631\u0642\u0645 ${rl()} \u0628\u0644\u063A\u0629 \u0645\u0628\u0633\u0637\u0629\u060C \u0648\u0628\u064A\u0651\u0646 \u0639\u0644\u0627\u0642\u062A\u0647 \u0628\u0628\u0627\u0642\u064A ${unit}:
"${sel}"`, `Explain this selected part of ${unit} ${rl()} in simple words, and how it relates to the rest of the ${unit}:
"${sel}"`) : m(`\u0627\u0634\u0631\u062D \u0644\u064A ${unit} \u0631\u0642\u0645 ${rl()} \u062E\u0637\u0648\u0629 \u0628\u062E\u0637\u0648\u0629 \u0628\u0644\u063A\u0629 \u0645\u0628\u0633\u0637\u0629\u060C \u0648\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0627\u0644\u0635\u0639\u0628\u0629\u060C \u0648\u0625\u0630\u0627 \u0643\u0627\u0646 \u0641\u064A\u0647\u0627 \u062C\u062F\u0648\u0644 \u0641\u0623\u0639\u062F \u0628\u0646\u0627\u0621\u0647 \u0643\u062C\u062F\u0648\u0644 \u062B\u0645 \u0627\u0634\u0631\u062D\u0647 \u0635\u0641\u0627\u064B \u0635\u0641\u0627\u064B \u0648\u0642\u0627\u0631\u0646 \u0628\u064A\u0646 \u0627\u0644\u0623\u0639\u0645\u062F\u0629\u060C \u0648\u0627\u062E\u062A\u0645 \u0628\u0623\u0647\u0645 \u0646\u0642\u0637\u0629 \u0644\u0644\u062D\u0641\u0638.`, `If there is a table, rebuild it as a table and explain it row by row. Explain ${unit} ${rl()} step by step in simple words, define the hard terms, and end with the single most important point to memorise.`),
      simpler: () => m(`\u0628\u0633\u0651\u0637 \u0627\u0644\u0634\u0631\u062D \u0623\u0643\u062B\u0631 \u0643\u0623\u0646\u0643 \u062A\u0634\u0631\u062D \u0644\u0637\u0627\u0644\u0628 \u0641\u064A \u0623\u0648\u0644 \u0633\u0646\u0629\u060C \u0645\u0639 \u062A\u0634\u0628\u064A\u0647 \u0623\u0648 \u0645\u062B\u0627\u0644 \u0642\u0635\u064A\u0631.`, `Simplify the explanation further, as if teaching a first-year student, with one short analogy or example.`),
      points: () => m(`\u0644\u062E\u0651\u0635 \u0623\u0647\u0645 \u0627\u0644\u0646\u0642\u0627\u0637 \u0627\u0644\u062A\u064A \u064A\u062C\u0628 \u062D\u0641\u0638\u0647\u0627 \u0645\u0646 ${unit} \u0631\u0642\u0645 ${rl()} \u0641\u064A \u0646\u0642\u0627\u0637 \u0642\u0635\u064A\u0631\u0629 \u062C\u062F\u0627\u064B.`, `Summarise the key points to memorise from ${unit} ${rl()} as very short bullet points.`),
      terms: () => m(`\u0627\u0633\u062A\u062E\u0631\u062C \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0627\u0644\u0645\u0647\u0645\u0629 \u0641\u064A ${unit} \u0631\u0642\u0645 ${rl()} \u0648\u0627\u0634\u0631\u062D \u0643\u0644 \u0645\u0635\u0637\u0644\u062D \u0641\u064A \u0633\u0637\u0631 \u0648\u0627\u062D\u062F.`, `List the important terms on ${unit} ${rl()} and explain each in one line.`)
    };
    const log = h("div", { class: "apex-chat-log", "aria-live": "polite" });
    const q = h("textarea", { rows: 1, style: { direction: "auto" } });
    const status = h("div", { class: "small muted", role: "status", style: { flex: "none", minHeight: "1.2em" } });
    const keyBar = h("div", { class: "apex-keybar", role: "status" });
    const paintKeyBar = () => {
      const ks = ai.keyStatus ? ai.keyStatus() : null;
      const bad = !!(ks && (ks.state === "nokey" || ks.state === "dead"));
      keyBar.className = "apex-keybar" + (bad ? " bad" : "");
      keyBar.hidden = !bad;
      keyBar.textContent = ks ? ks.label : "";
      if (bad) keyBar.append(" ", h("button", { class: "btn sm", type: "button", onclick: () => {
        if (window.APEX_AI_SETTINGS) window.APEX_AI_SETTINGS();
      } }, m("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u0641\u062A\u0627\u062D", "Key settings")));
    };
    paintKeyBar();
    const history = [];
    let pageCtx = null;
    let busy = false;
    let closed = false;
    let ctl = null;
    const bubble = (role, msg) => {
      const el = h("div", { class: "apex-bub " + (role === "user" ? "u" : "a") });
      el.append(h("div", { html: fmt(msg) }));
      if (role === "user") el.append(h("div", { class: "st", role: "status" }));
      log.append(el);
      if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
      return el;
    };
    const setBusy = (v) => {
      if (closed) return;
      sendBtn.disabled = v;
      adv.querySelectorAll(".axd-gem-act").forEach((b) => {
        b.disabled = v;
      });
    };
    let ctxKey = "";
    async function loadCtx() {
      const [a, b] = rng();
      const key = a + "-" + b;
      if (pageCtx !== null && ctxKey === key) return pageCtx;
      pageCtx = String(await rangeText(d, a, b) || "");
      ctxKey = key;
      return pageCtx;
    }
    function addSave(el, ans, label) {
      if (typeof onSave !== "function") return;
      const sb = h("button", { class: "btn ghost sm", type: "button", style: { marginTop: "8px" } }, m("\u0627\u062D\u0641\u0638 \u0643\u0645\u0644\u0627\u062D\u0638\u0629", "Save as note"));
      sb.onclick = async () => {
        sb.disabled = true;
        try {
          const ok = await onSave({ text: ans, q: label, sel });
          if (ok === false) sb.disabled = false;
          else sb.textContent = m("\u062A\u0645 \u0627\u0644\u062D\u0641\u0638 \u2713", "Saved \u2713");
        } catch (e) {
          console.error(e);
          sb.disabled = false;
        }
      };
      el.append(h("div", null, sb));
    }
    async function send(question, label) {
      question = String(question || "").trim();
      if (closed || !guard()) return;
      if (busy) {
        status.textContent = m("\u062C\u0627\u0631\u064D \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628\u0643 \u0627\u0644\u0633\u0627\u0628\u0642 \u2014 \u0627\u0646\u062A\u0638\u0631 \u0631\u062F\u0647 \u0623\u0648\u0644\u064B\u0627.", "Your previous request is still sending.");
        return;
      }
      if (!question) {
        status.textContent = m("\u0627\u0643\u062A\u0628 \u0633\u0624\u0627\u0644\u0643 \u0623\u0648\u0644\u064B\u0627 \u0641\u064A \u062E\u0627\u0646\u0629 \u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0623\u0633\u0641\u0644 \u0627\u0644\u0634\u0627\u0634\u0629.", "Type your question in the box below.");
        return;
      }
      const c = creds("explain");
      if (needKey(c)) {
        paintKeyBar();
        status.textContent = t("ai_need_key");
        return;
      }
      busy = true;
      setBusy(true);
      status.textContent = t("ai_working");
      let wait = null;
      const ub = bubble("user", label || question);
      const st = ub.querySelector(".st");
      st.textContent = m("\u23F3 \u062C\u0627\u0631\u064D \u0627\u0644\u0625\u0631\u0633\u0627\u0644\u2026", "\u23F3 Sending\u2026");
      const fail = (msg) => {
        st.textContent = "\u2716 " + msg;
        ub.append(h("button", { class: "btn sm secondary", type: "button", style: { marginTop: "6px" }, onclick: () => {
          ub.remove();
          send(question, label);
        } }, m("\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0625\u0631\u0633\u0627\u0644", "Retry")));
      };
      try {
        const ctx = await loadCtx();
        if (!ctx.replace(/\[(?:صفحة|شريحة)\s*\d+\]/g, "").trim()) throw new ai.AiError("notext", "no text on this page");
        if (closed) return;
        const [pa, pb] = rng();
        const arE = (document.documentElement.lang || "ar") !== "en";
        let nPartsE = 1;
        if (c.provider === "gemini" && ai.splitKeys(c.apiKey).length > 1) nPartsE = explainParts(ctx, c).length;
        if (nPartsE > 1) {
          const planE = arE ? `\u0633\u064A\u064F\u0642\u0633\u064E\u0651\u0645 \u0627\u0644\u0646\u0637\u0627\u0642 \u0625\u0644\u0649 ${nPartsE} \u0623\u062C\u0632\u0627\u0621\u060C \u064A\u0646\u0641\u064E\u0651\u0630 \u0643\u0644 \u062C\u0632\u0621 \u0628\u0645\u0641\u062A\u0627\u062D \u0645\u062E\u062A\u0644\u0641 \u0628\u0627\u0644\u062A\u0648\u0627\u0632\u064A\u060C \u062B\u0645 \u062A\u064F\u062C\u0645\u0639 \u0627\u0644\u0625\u062C\u0627\u0628\u0627\u062A \u0628\u0646\u0641\u0633 \u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0623\u062C\u0632\u0627\u0621. \u0645\u062A\u0627\u0628\u0639\u0629\u061F` : `The range will be split into ${nPartsE} parts; each part runs on its own key in parallel, then the answers are joined in the same order. Continue?`;
          if (!window.confirm(planE)) {
            status.textContent = "";
            fail(m("\u0623\u064F\u0644\u063A\u064A \u0642\u0628\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u2014 \u0637\u0644\u0628\u0643 \u0645\u062D\u0641\u0648\u0638 \u0647\u0646\u0627.", "Cancelled before sending \u2014 kept here."));
            return;
          }
        }
        wait = bubble("ai", "\u2026");
        ctl = new AbortController();
        const [ra, rb] = rng();
        explainTopic = d.name;
        const raw = explainParts(ctx, c).length <= 1 ? await ai.callModel({ ...c, system: ai.CHAT_SYSTEM + EXPLAIN_FOCUS + partRules(), maxTokens: 8e3, signal: ctl.signal, cont: true, prompt: ai.buildChatPrompt(ctx, question, history, Math.max(ai.budgetFor(c.provider), ctx.length)) }) : await explainRange(ctx, question, c, ctl.signal, void 0, void 0, (done, n) => {
          status.textContent = arE ? `\u0627\u0646\u062A\u0647\u0649 ${done} \u0645\u0646 ${n} \u0623\u062C\u0632\u0627\u0621 (\u062B\u0645 \u062A\u064F\u062C\u0645\u0639 \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628)` : `${done} of ${n} parts done (then joined in order)`;
        }, (txt) => {
          if (wait && !closed) {
            wait.firstChild.innerHTML = fmt(txt + "\n\n\u2026");
            if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
          }
        });
        if (closed) return;
        const ans = String(raw || "").trim();
        if (!ans) throw new ai.AiError("parse", "empty reply");
        wait.firstChild.innerHTML = fmt(ans);
        addSave(wait, ans, label || question.slice(0, 120));
        history.push({ role: "user", text: question }, { role: "ai", text: ans });
        status.textContent = "";
        if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
        st.textContent = m("\u2713 \u0623\u064F\u0631\u0633\u0644 \u0648\u0648\u0635\u0644 \u0627\u0644\u0631\u062F", "\u2713 Sent \u2014 reply received");
        paintKeyBar();
      } catch (e) {
        if (closed || (e == null ? void 0 : e.name) === "AbortError") return;
        if (wait) wait.remove();
        console.error(e);
        fail(m("\u0641\u0634\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u2014 \u0637\u0644\u0628\u0643 \u0645\u062D\u0641\u0648\u0638 \u0647\u0646\u0627 \u0648\u0644\u0645 \u064A\u0636\u0650\u0639.", "Sending failed \u2014 kept here."));
        paintKeyBar();
        status.textContent = (e == null ? void 0 : e.code) === "notext" ? m("\u0644\u0627 \u064A\u0648\u062C\u062F \u0646\u0635 \u0642\u0627\u0628\u0644 \u0644\u0644\u0642\u0631\u0627\u0621\u0629 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629. \u0625\u0646 \u0643\u0627\u0646\u062A \u0635\u0641\u062D\u0629 \u0645\u0645\u0633\u0648\u062D\u0629 \u0636\u0648\u0626\u064A\u0627\u064B \u0641\u0634\u063A\u0651\u0644 OCR \u0645\u0646 \u0634\u0631\u064A\u0637 \u0627\u0644\u0642\u0627\u0631\u0626 \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.", "No readable text on this page. If it is a scanned page, run OCR from the reader bar and try again.") : errMsg(e);
      } finally {
        busy = false;
        ctl = null;
        setBusy(false);
      }
    }
    const sendBtn = h("button", { class: "btn apex-gem-send", type: "button", "aria-label": t("ai_ask_send"), title: t("ai_ask_send"), html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>' });
    const askCustom = () => {
      const v = q.value.trim();
      if (!v) {
        status.textContent = m("\u0627\u0643\u062A\u0628 \u0633\u0624\u0627\u0644\u0643 \u0623\u0648\u0644\u064B\u0627 \u0641\u064A \u062E\u0627\u0646\u0629 \u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0623\u0633\u0641\u0644 \u0627\u0644\u0634\u0627\u0634\u0629\u060C \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0625\u0631\u0633\u0627\u0644\xBB.", "Type your question first, then tap Send.");
        q.focus();
        return;
      }
      q.value = "";
      q.style.height = "";
      send(v, v);
    };
    q.addEventListener("input", () => {
      q.style.height = "auto";
      q.style.height = Math.min(120, q.scrollHeight) + "px";
    });
    sendBtn.onclick = askCustom;
    q.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        askCustom();
      }
    });
    const chipDefs = [["explain", m("\u0627\u0634\u0631\u062D", "Explain")], ["simpler", m("\u0628\u0633\u0651\u0637 \u0623\u0643\u062B\u0631", "Simpler")], ["points", m("\u0623\u0647\u0645 \u0646\u0642\u0627\u0637 \u0627\u0644\u062D\u0641\u0638", "Key points")], ["terms", m("\u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A", "Terms")]];
    const acts = h("div", { class: "row wrap gap-s mb" }, chipDefs.map(([k, lbl]) => h("button", { class: "btn small ghost axd-gem-act", type: "button", onclick: () => {
      adv.hidden = true;
      send(Q[k](), lbl);
    } }, lbl)));
    const warn = h("div", { class: "banner err mb small" }, m("\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0642\u062F \u064A\u062E\u0637\u0626\u060C \u0631\u0627\u062C\u0639 \u0627\u0644\u0634\u0631\u062D \u0645\u0639 \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F \u0639\u0644\u064A\u0647. \u0627\u0644\u0634\u0631\u062D \u064A\u0639\u062A\u0645\u062F \u0639\u0644\u0649 \u0646\u0635 \u0627\u0644\u0635\u0641\u062D\u0629 \u0641\u0642\u0637 \u0648\u0644\u0627 \u064A\u0631\u0649 \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u0631\u0633\u0648\u0645\u060C \u0648\u0644\u0627 \u064A\u064F\u062D\u0641\u0638 \u0634\u064A\u0621 \u0625\u0644\u0627 \u0625\u0630\u0627 \u0636\u063A\u0637\u062A \xAB\u0627\u062D\u0641\u0638 \u0643\u0645\u0644\u0627\u062D\u0638\u0629\xBB.", "AI can be wrong: check the explanation against your lecture. It uses the page text only and cannot see images or diagrams. Nothing is saved unless you press \u201CSave as note\u201D."));
    const adv = h("details", { class: "apex-adv axd-gem-adv", hidden: true }, h("summary", null, m("\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062F\u0631\u062F\u0634\u0629: \u0627\u0644\u0634\u0631\u062D\u060C \u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0648\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0648\u0646\u0637\u0627\u0642 \u0627\u0644\u0635\u0641\u062D\u0627\u062A", "Chat settings: explain, provider, key, page range")), acts, warn, aiKeyBox2(ai, false, { feature: "explain" }), rangeRow);
    let mRef = null;
    const head = gemHead(
      "Gemini",
      `${m("\u0634\u0631\u062D", "Explain")} ${unit} ${rl()} \u2014 ${d.name}`,
      () => {
        if (mRef) mRef.close();
      },
      () => {
        adv.hidden = !adv.hidden;
        adv.open = !adv.hidden;
      }
    );
    mRef = modal({
      title: `${m("\u0634\u0631\u062D", "Explain")} ${unit} ${rl()} \u2014 ${d.name}`,
      wide: true,
      body: h("div", { class: "apex-chat-full apex-gem-clean" }, head, keyBar, log, status, adv, h("div", { class: "apex-chat-comp" }, q, sendBtn)),
      actions: [],
      onClose: () => {
        closed = true;
        try {
          ctl == null ? void 0 : ctl.abort();
        } catch (e) {
        }
      }
    });
    const ks0 = ai.keyStatus ? ai.keyStatus() : null;
    if (!needKey(creds("explain")) && !(ks0 && ks0.state === "dead")) send(Q.explain(), m("\u0627\u0634\u0631\u062D", "Explain"));
    else status.textContent = m("\u0644\u0646 \u0623\u0631\u0633\u0644 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627: \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u063A\u064A\u0631 \u0645\u062D\u0641\u0648\u0638. \u0623\u0635\u0644\u062D\u0647 \u0645\u0646 \u2699 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062F\u0631\u062F\u0634\u0629 \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0627\u0634\u0631\u062D\xBB.", "Not auto-sending: the key is missing/dead. Fix it from chat settings, then tap Explain.");
  }
  async function aiGenerate({ kind, doc = null, deckId = null, onDone } = {}) {
    if (!guard()) return;
    const [allDocs, decks, subjects] = await Promise.all([db.getAll("documents"), db.getAll("decks"), db.getAll("subjects")]);
    const docs = allDocs.filter((x) => KINDS.includes(x.kind));
    const docSel = h("select", null, h("option", { value: "" }, t("ai_paste_instead")), apexSrcOptions(docs, doc && doc.id));
    const paste = h("textarea", { rows: 3, placeholder: t("ai_paste_ph") });
    const count = h("input", { type: "number", min: 3, max: 60, value: kind === "cards" ? 15 : 10 });
    const deckSel = h("select", null, h("option", { value: "" }, t("ai_new_deck")), decks.map((x) => h("option", { value: x.id, selected: x.id === deckId }, x.name)));
    const subjSel = h("select", null, h("option", { value: "" }, t("none")), subjects.map((x) => h("option", { value: x.id, selected: !!doc && x.id === doc.subjectId }, x.name)));
    const diff = h("select", null, ["mixed", "easy", "medium", "hard"].map((x) => h("option", { value: x }, x === "mixed" ? t("ai_mixed") : t("diff_" + x))));
    const typeBoxes = ["mcq", "tf", "short", "blank"].map((k) => {
      const cb = h("input", { type: "checkbox", checked: true, value: k });
      return { k, cb, el: h("label", { class: "row gap-s" }, cb, h("span", null, t("qt_" + k))) };
    });
    const pFrom = h("input", { type: "number", min: 1, placeholder: t("ai_page_from") });
    const pTo = h("input", { type: "number", min: 1, placeholder: t("ai_page_to") });
    const rangeBox = h("div", { class: "field", hidden: true }, h("label", null, t("ai_pages")), h("div", { class: "row gap-s" }, pFrom, h("span", { class: "muted" }, "\u2013"), pTo));
    const updRange = () => {
      const d = docs.find((x) => x.id === docSel.value);
      rangeBox.hidden = !(d && (d.kind === "pdf" || d.kind === "pptx"));
    };
    docSel.addEventListener("change", updRange);
    updRange();
    const instr = h("textarea", { rows: 2, maxlength: 500, placeholder: t("ai_instr_ph"), style: { direction: "auto" } });
    const out = h("div", { class: "mt" });
    const status = h("div", { class: "small muted mt-s" });
    const genBtn = h("button", { class: "btn", type: "button", onclick: run, html: icon("ai") + `<span>${t("ai_generate")}</span>` });
    const form = h(
      "div",
      null,
      aiKeyBox2(ai, true, { feature: "generate" }),
      h("div", { class: "field" }, h("label", null, t("ai_source")), docSel),
      rangeBox,
      h("div", { class: "field" }, paste),
      h("div", { class: "field" }, h("label", null, t("ai_instructions")), instr),
      kind === "cards" ? h("div", { class: "grid cols-2" }, h("div", { class: "field" }, h("label", null, t("ai_count")), count), h("div", { class: "field" }, h("label", null, t("ai_target_deck")), deckSel)) : h("div", null, h("div", { class: "grid cols-3" }, h("div", { class: "field" }, h("label", null, t("ai_count")), count), h("div", { class: "field" }, h("label", null, t("difficulty")), diff), h("div", { class: "field" }, h("label", null, t("subject")), subjSel)), h("div", { class: "row wrap gap mb" }, typeBoxes.map((x) => x.el))),
      h("div", { class: "row mt" }, genBtn),
      status,
      out
    );
    const m = modal({ title: t(kind === "cards" ? "ai_gen_cards_btn" : "ai_gen_q_btn"), wide: true, body: form, actions: [{ label: t("close"), kind: "ghost" }] });
    async function run() {
      if (!guard()) return;
      out.textContent = "";
      const c = creds("generate");
      if (needKey(c) && kind !== "cards") {
        status.textContent = t("ai_need_key") + " " + ((document.documentElement.lang || "ar") !== "en" ? "\u0623\u062F\u062E\u0644\u0647 \u0641\u064A \u0635\u0646\u062F\u0648\u0642 \u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0623\u0639\u0644\u0627\u0647 \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062C\u064A\u0645\u0646\u064A\xBB." : "Enter it in the provider box above, then tap Test Gemini connection.");
        return;
      }
      genBtn.disabled = true;
      status.textContent = t("ai_working");
      try {
        let text;
        let src = null;
        if (paste.value.trim().length > 50) text = paste.value;
        else {
          src = docs.find((x) => x.id === docSel.value);
          if (!src) throw new ai.AiError("nosrc", "no source");
          const from = Number(pFrom.value) || 0, to = Number(pTo.value) || 0;
          if (!rangeBox.hidden && (from || to)) {
            const lo = Math.max(1, from || 1), hi = to || Infinity;
            if (hi < lo) {
              status.textContent = t("ai_bad_range");
              return;
            }
            status.textContent = t("ai_working");
            text = await rangeText(src, lo, hi);
            if (!text || !text.trim()) throw new ai.AiError("notext", "no text in range");
          } else text = await docText(src, status);
        }
        const instructions = instr.value.trim().slice(0, 500);
        const n = Math.max(3, Math.min(60, Number(count.value) || 10));
        const types = typeBoxes.filter((x) => x.cb.checked).map((x) => x.k);
        if (kind === "questions" && !types.length) {
          status.textContent = t("ai_pick_type");
          return;
        }
        status.textContent = t("ai_working");
        const items = await ai.generateChunked({ kind, text, n, types, difficulty: diff.value, instructions, ...c, onProgress: (i, k) => {
          status.textContent = k > 1 ? t("ai_progress", { i, n: k }) : t("ai_working");
        } });
        status.textContent = items.failedChunks && items.failedChunks.length && !items.local ? document.documentElement.lang === "ar" ? "\u062A\u0639\u0630\u0651\u0631 \u062A\u0648\u0644\u064A\u062F \u062C\u0632\u0621 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631\u061B \u0627\u0644\u0646\u062A\u0627\u0626\u062C \u0627\u0644\u0645\u0639\u0631\u0648\u0636\u0629 \u0645\u0646 \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0627\u0644\u0646\u0627\u062C\u062D\u0629 \u0641\u0642\u0637. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0644\u0644\u0628\u0627\u0642\u064A." : "Part of the source could not be generated; shown results are from successful parts only. Retry for the rest." : items.local ? document.documentElement.lang === "ar" ? "\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u062D\u0644\u064A\u0629 \u0627\u0633\u062A\u062E\u0644\u0627\u0635\u064A\u0629 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 (\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0630\u0643\u0627\u0621) \u2014 \u0631\u0627\u062C\u0639\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u062D\u0641\u0638. " + (items.localReason || "") : "Local extractive cards from the source (AI failed) \u2014 review before saving. " + (items.localReason || "") : items.droppedInvalid ? document.documentElement.lang === "ar" ? `\u062A\u0645 \u0627\u0633\u062A\u0628\u0639\u0627\u062F ${items.droppedInvalid} \u0633\u0624\u0627\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D (\u0628\u062F\u0648\u0646 \u0634\u0631\u062D \u0623\u0648 \u0628\u0625\u062C\u0627\u0628\u0629 \u063A\u064A\u0631 \u0648\u0627\u0636\u062D\u0629).` : `${items.droppedInvalid} invalid question(s) were excluded (missing explanation or unclear answer).` : "";
        preview(items, src);
      } catch (e) {
        console.error(e);
        status.textContent = errMsg(e);
      } finally {
        genBtn.disabled = false;
      }
    }
    const qLabel = (q) => q.type === "blank" ? q.text.replace(/\[\[([^\]|]+)[^\]]*\]\]/g, "[$1]") : q.text;
    function preview(items, src) {
      out.textContent = "";
      const boxes = items.map((it) => ({ it, cb: h("input", { type: "checkbox", checked: true }) }));
      out.append(
        h("div", { class: "small muted mb" }, t("ai_review_hint")),
        h("div", { style: { maxHeight: "40vh", overflowY: "auto" } }, boxes.map(({ it, cb }) => h(
          "label",
          { class: "list-item", style: { alignItems: "flex-start", gap: "10px" } },
          cb,
          kind === "cards" ? h("div", { class: "grow", style: { direction: "auto" } }, h("b", null, it.front), h("div", { class: "small muted" }, it.back)) : h(
            "div",
            { class: "grow" },
            h("div", { class: "small muted" }, `${t("qt_" + it.type)} \xB7 ${t("diff_" + it.difficulty)}`),
            h("div", { style: { direction: "auto" } }, qLabel(it)),
            it.type === "mcq" ? h("ol", { class: "small muted", style: { margin: "4px 0 0", paddingInlineStart: "20px" } }, it.options.map((o, i) => h("li", { style: i === it.correct ? { fontWeight: 700 } : null }, o))) : null,
            it.type === "tf" ? h("div", { class: "small muted" }, it.correct ? t("true") : t("false")) : null,
            it.type === "short" ? h("div", { class: "small muted" }, it.answers.join(" | ")) : null
          )
        ))),
        h("div", { class: "row mt" }, h("button", { class: "btn", type: "button", onclick: () => save(boxes.filter((x) => x.cb.checked).map((x) => x.it), src), html: icon("check") + `<span>${t(kind === "cards" ? "ai_save_cards" : "ai_save_questions")}</span>` }))
      );
    }
    async function save(pick, src) {
      if (!pick.length) return;
      try {
        if (kind === "cards") {
          let deck = deckSel.value ? decks.find((x) => x.id === deckSel.value) : null;
          if (!deck) {
            const name = src && src.name || doc && doc.name || t("ai_deck_default");
            const all = await db.getAll("decks");
            deck = all.find((x) => x.name === name && !x.parentId) || await db.create("decks", { name, parentId: null }, "deck");
          }
          const now = Date.now();
          for (const cd of pick) await db.create("cards", { deckId: deck.id, noteId: db.uid("note"), guid: db.uid("g").slice(2), ord: 0, type: "basic", fields: { front: esc(cd.front), back: esc(cd.back) }, tags: ["ai-generated"], ...newSchedule(now) }, "card");
          toast(t("ai_cards_made", { n: pick.length, d: deck.name }), "ok");
          m.close();
          if (onDone) onDone();
          else go("flashcards/deck/" + deck.id);
        } else {
          const sid = subjSel.value || src && src.subjectId || null;
          let toSave = pick;
          const Q = window.ApexQuality;
          if (Q) {
            const v = Q.validateExamQuestions(pick.map((q) => ({ ...q, topic: q.topic || sid || "general" })));
            toSave = v.accepted;
            if (v.rejected.length) toast((document.documentElement.lang === "ar" ? `\u0644\u0645 \u064A\u064F\u062D\u0641\u0638 ${v.rejected.length} \u0633\u0624\u0627\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D: ` : `${v.rejected.length} invalid question(s) were not saved: `) + v.rejected[0].errors.map((e) => e.message).join("; "), "err");
            if (!toSave.length) return;
          }
          for (const q of toSave) await db.create("questions", { ...q, ...(src == null ? void 0 : src.id) ? { sourceDocId: src.id } : {}, subjectId: sid, source: "ai" }, "q");
          toast(t("ai_saved_questions", { n: toSave.length }), "ok");
          m.close();
          if (onDone) onDone();
          else go("exams");
        }
      } catch (e) {
        console.error(e);
        status.textContent = errMsg(e);
      }
    }
  }
};
__d["js/services/ai-generate.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "fixSlidePages", { enumerable: true, get: () => fixSlidePages });
  Object.defineProperty(exports, "PROVIDERS", { enumerable: true, get: () => PROVIDERS });
  Object.defineProperty(exports, "MAX_SOURCE_CHARS", { enumerable: true, get: () => MAX_SOURCE_CHARS });
  Object.defineProperty(exports, "getProvider", { enumerable: true, get: () => getProvider });
  Object.defineProperty(exports, "providerLabel", { enumerable: true, get: () => providerLabel });
  Object.defineProperty(exports, "museName", { enumerable: true, get: () => museName2 });
  Object.defineProperty(exports, "getFeatureProvider", { enumerable: true, get: () => getFeatureProvider });
  Object.defineProperty(exports, "setFeatureProvider", { enumerable: true, get: () => setFeatureProvider });
  Object.defineProperty(exports, "featureCreds", { enumerable: true, get: () => featureCreds });
  Object.defineProperty(exports, "setProvider", { enumerable: true, get: () => setProvider });
  Object.defineProperty(exports, "getKey", { enumerable: true, get: () => getKey });
  Object.defineProperty(exports, "setKey", { enumerable: true, get: () => setKey });
  Object.defineProperty(exports, "clearKey", { enumerable: true, get: () => clearKey });
  Object.defineProperty(exports, "keyStorageState", { enumerable: true, get: () => keyStorageState });
  Object.defineProperty(exports, "keyStatus", { enumerable: true, get: () => keyStatus });
  Object.defineProperty(exports, "ensureChatStyles", { enumerable: true, get: () => ensureChatStyles });
  Object.defineProperty(exports, "getModel", { enumerable: true, get: () => getModel });
  Object.defineProperty(exports, "setModel", { enumerable: true, get: () => setModel });
  Object.defineProperty(exports, "buildQuestionsPrompt", { enumerable: true, get: () => buildQuestionsPrompt });
  Object.defineProperty(exports, "buildCardsPrompt", { enumerable: true, get: () => buildCardsPrompt });
  Object.defineProperty(exports, "extractJson", { enumerable: true, get: () => extractJson });
  Object.defineProperty(exports, "normalizeQuestion", { enumerable: true, get: () => normalizeQuestion });
  Object.defineProperty(exports, "parseQuestions", { enumerable: true, get: () => parseQuestions });
  Object.defineProperty(exports, "parseCards", { enumerable: true, get: () => parseCards });
  Object.defineProperty(exports, "AiError", { enumerable: true, get: () => AiError });
  Object.defineProperty(exports, "callClaude", { enumerable: true, get: () => callClaude });
  Object.defineProperty(exports, "callGemini", { enumerable: true, get: () => callGemini });
  Object.defineProperty(exports, "callModel", { enumerable: true, get: () => callModel });
  Object.defineProperty(exports, "zolaiValidate", { enumerable: true, get: () => zolaiValidate });
  Object.defineProperty(exports, "zolaiSystem", { enumerable: true, get: () => zolaiSystem });
  Object.defineProperty(exports, "listPuterModels", { enumerable: true, get: () => listPuterModels });
  Object.defineProperty(exports, "generateChunked", { enumerable: true, get: () => generateChunked });
  Object.defineProperty(exports, "generateSlides", { enumerable: true, get: () => generateSlides });
  Object.defineProperty(exports, "slideParts", { enumerable: true, get: () => slideParts });
  Object.defineProperty(exports, "splitKeys", { enumerable: true, get: () => splitKeys });
  Object.defineProperty(exports, "planSlideRequests", { enumerable: true, get: () => planSlideRequests });
  Object.defineProperty(exports, "imageCap", { enumerable: true, get: () => imageCap });
  Object.defineProperty(exports, "normalizeSlides", { enumerable: true, get: () => normalizeSlides });
  Object.defineProperty(exports, "isVerbatimRequest", { enumerable: true, get: () => isVerbatimRequest });
  Object.defineProperty(exports, "resolveSlideStyle", { enumerable: true, get: () => resolveSlideStyle });
  Object.defineProperty(exports, "wantsStyle", { enumerable: true, get: () => wantsStyle });
  Object.defineProperty(exports, "findMissing", { enumerable: true, get: () => findMissing });
  Object.defineProperty(exports, "CHAT_SYSTEM", { enumerable: true, get: () => CHAT_SYSTEM });
  Object.defineProperty(exports, "PROF_MODES", { enumerable: true, get: () => PROF_MODES });
  Object.defineProperty(exports, "PROF_STYLES", { enumerable: true, get: () => PROF_STYLES });
  Object.defineProperty(exports, "buildProfessorSystem", { enumerable: true, get: () => buildProfessorSystem });
  Object.defineProperty(exports, "memorySummary", { enumerable: true, get: () => memorySummary });
  Object.defineProperty(exports, "isLectureRequest", { enumerable: true, get: () => isLectureRequest });
  Object.defineProperty(exports, "pageRangeFrom", { enumerable: true, get: () => pageRangeFrom });
  Object.defineProperty(exports, "buildChatPrompt", { enumerable: true, get: () => buildChatPrompt });
  Object.defineProperty(exports, "budgetFor", { enumerable: true, get: () => budgetFor });
  Object.defineProperty(exports, "extractPdfText", { enumerable: true, get: () => extractPdfText });
  const GEMINI_MODELS = window.ApexGeminiModels;
  const PROVIDERS = {
    auto: { label: "\u062A\u0644\u0642\u0627\u0626\u064A \u2014 \u0645\u062C\u0627\u0646\u064A \u0628\u062F\u0648\u0646 \u0645\u0641\u062A\u0627\u062D / Auto (free, no key)", noKey: true, keyHint: "", keyUrl: "", models: [{ id: "auto", label: "Auto (strongest free first)" }] },
    pollinations: { label: "Pollinations (free, no key)", noKey: true, keyHint: "", keyUrl: "", models: [{ id: "openai-fast", label: "GPT-OSS 20B (openai-fast)" }, { id: "openai", label: "OpenAI" }, { id: "mistral", label: "Mistral" }] },
    keyless: { label: "KeylessAI proxy (free, no key)", noKey: true, keyHint: "", keyUrl: "", models: [{ id: "gpt-4o-mini", label: "gpt-4o-mini" }, { id: "gpt-4o", label: "gpt-4o" }] },
    puter: { label: "Puter (free, no key)", noKey: true, keyHint: "", keyUrl: "puter.com", models: [
      { id: "gpt-5-nano", label: "GPT-5 nano" },
      { id: "gpt-4o-mini", label: "GPT-4o mini" },
      { id: "deepseek-chat", label: "DeepSeek Chat" },
      { id: "claude-sonnet-4-5", label: "Claude Sonnet" }
    ] },
    groq: { label: "Groq (\u0645\u0641\u062A\u0627\u062D \u0645\u062C\u0627\u0646\u064A / free key)", base: "https://api.groq.com/openai/v1/chat/completions", keyHint: "gsk_\u2026", keyUrl: "console.groq.com/keys", models: [{ id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B" }, { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B" }, { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B (fast)" }] },
    openrouter: { label: "OpenRouter (\u0646\u0645\u0627\u0630\u062C \u0645\u062C\u0627\u0646\u064A\u0629 :free)", base: "https://openrouter.ai/api/v1/chat/completions", keyHint: "sk-or-\u2026", keyUrl: "openrouter.ai/keys", models: [{ id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B (free)" }, { id: "openai/gpt-oss-120b:free", label: "GPT-OSS 120B (free)" }] },
    cerebras: { label: "Cerebras (\u0645\u0641\u062A\u0627\u062D \u0645\u062C\u0627\u0646\u064A / free key)", base: "https://api.cerebras.ai/v1/chat/completions", keyHint: "csk-\u2026", keyUrl: "cloud.cerebras.ai", models: [{ id: "gpt-oss-120b", label: "GPT-OSS 120B" }, { id: "llama3.1-8b", label: "Llama 3.1 8B" }] },
    mistral: { label: "Mistral (\u0645\u0641\u062A\u0627\u062D \u0645\u062C\u0627\u0646\u064A / free key)", base: "https://api.mistral.ai/v1/chat/completions", keyHint: "", keyUrl: "console.mistral.ai", models: [{ id: "mistral-small-latest", label: "Mistral Small" }, { id: "mistral-large-latest", label: "Mistral Large" }] },
    muse: { label: "Muse (\u0632\u0648\u0644\u0627\u064A \u0639\u0646\u062F \u0641\u0627\u0631\u0633) \u2014 \u0628\u062F\u0648\u0646 \u0645\u0641\u062A\u0627\u062D Gemini", noKey: true, muse: true, keyHint: "", keyUrl: "", models: [{ id: "muse", label: "Muse" }] },
    gemini: { label: "Google Gemini", keyHint: "AIza\u2026", keyUrl: "aistudio.google.com/apikey", models: window.ApexGeminiModels.text },
    anthropic: { label: "Anthropic Claude", keyHint: "sk-ant-\u2026", keyUrl: "console.anthropic.com", models: [
      { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
      { id: "claude-haiku-5-5", label: "Claude Haiku 5.5" },
      { id: "claude-opus-5-5", label: "Claude Opus 5.5" }
    ] }
  };
  const MAX_SOURCE_CHARS = 6e4;
  const ls = { get: (k) => {
    try {
      return localStorage.getItem(k) || "";
    } catch (e) {
      return "";
    }
  }, set: (k, v) => {
    try {
      if (v) localStorage.setItem(k, v);
      else localStorage.removeItem(k);
    } catch (e) {
    }
  } };
  const museName2 = () => {
    try {
      return window.ApexMuseRelay && window.ApexMuseRelay.museName && window.ApexMuseRelay.museName() || "Muse";
    } catch (e) {
      return "Muse";
    }
  };
  const providerLabel = (k) => k === "muse" ? museName2() + " (Muse) \u2014 \u0628\u062F\u0648\u0646 \u0645\u0641\u062A\u0627\u062D Gemini" : PROVIDERS[k] ? PROVIDERS[k].label : k;
  const getProvider = () => {
    const p = ls.get("fariss_ai_provider2");
    return p === "muse" || PROVIDERS[p] && !PROVIDERS[p].noKey ? p : "gemini";
  };
  const FEATURE_PROVIDER_KEY = "apex_feature_provider_v1";
  const getFeatureProviders = () => {
    try {
      return JSON.parse(localStorage.getItem(FEATURE_PROVIDER_KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  };
  const getFeatureProvider = (feature) => {
    const v = getFeatureProviders()[feature];
    return v === "muse" || v === "gemini" ? v : getProvider();
  };
  const setFeatureProvider = (feature, p) => {
    const v = getFeatureProviders();
    if (p === "muse" || p === "gemini") v[feature] = p;
    try {
      localStorage.setItem(FEATURE_PROVIDER_KEY, JSON.stringify(v));
    } catch (e) {
    }
    setProvider(p);
    return p;
  };
  const featureCreds = (feature) => {
    const provider = getFeatureProvider(feature);
    return { provider, apiKey: provider === "muse" ? "" : getKey(provider), model: getModel(provider) };
  };
  const setProvider = (p) => ls.set("fariss_ai_provider2", p);
  const getKey = (p = getProvider()) => p === "gemini" ? window.ApexKeyPolicy ? window.ApexKeyPolicy.getGeminiKey() : "" : ls.get("fariss_ai_key_" + p) || (p === "anthropic" ? ls.get("fariss_ai_key") : "");
  const setKey = (k, p = getProvider(), opts = {}) => {
    if ((k || "").trim()) clearKeyDead(p);
    if (p === "gemini" && window.ApexKeyPolicy) return window.ApexKeyPolicy.setGeminiKey(k, opts.remember);
    ls.set("fariss_ai_key_" + p, (k || "").trim());
    return (k || "").trim() ? "local" : "cleared";
  };
  const clearKey = (p = getProvider()) => {
    if (p === "gemini" && window.ApexKeyPolicy) window.ApexKeyPolicy.clearGeminiKey();
    else {
      ls.set("fariss_ai_key_" + p, "");
      if (p === "anthropic") ls.set("fariss_ai_key", "");
    }
  };
  const keyStorageState = (p = getProvider()) => p === "gemini" && window.ApexKeyPolicy ? window.ApexKeyPolicy.storageState() : getKey(p) ? "local" : "none";
  const KEY_DEAD_LS = "apex.ai.keyDead";
  function markKeyDead(p) {
    try {
      localStorage.setItem(KEY_DEAD_LS, JSON.stringify({ p: p || getProvider(), at: Date.now() }));
    } catch (e) {
    }
  }
  function clearKeyDead(p) {
    try {
      const d = JSON.parse(localStorage.getItem(KEY_DEAD_LS) || "null");
      if (!p || !d || d.p === p) localStorage.removeItem(KEY_DEAD_LS);
    } catch (e) {
    }
  }
  function ensureChatStyles() {
    if (typeof document === "undefined" || document.getElementById("apex-chat-css")) return;
    const st = document.createElement("style");
    st.id = "apex-chat-css";
    st.textContent = [
      "body .modal-back:has(.apex-chat-full){padding:0}",
      "body .modal:has(.apex-chat-full){width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0;margin:0;padding:calc(10px + env(safe-area-inset-top)) 12px calc(8px + env(safe-area-inset-bottom));display:flex;flex-direction:column;overflow:hidden}",
      "body .modal:has(.apex-chat-full)>h2{flex:none;margin-bottom:8px;font-size:1.05rem}",
      "body .modal:has(.apex-chat-full) .actions{flex:none;margin-top:6px}",
      ".apex-chat-full{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px}",
      ".apex-chat-log{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:4px 2px;-webkit-overflow-scrolling:touch}",
      ".apex-chat-comp{flex:none;display:flex;gap:8px;align-items:flex-end;border-top:1px solid var(--border);padding-top:8px}",
      ".apex-chat-comp textarea{flex:1;min-width:0;border-radius:22px;max-height:120px;resize:none}",
      ".apex-bub{max-width:min(88%,560px);padding:10px 12px;border-radius:16px;line-height:1.7;direction:auto;overflow-wrap:break-word}",
      ".apex-bub.u{align-self:flex-end;background:rgba(105,72,204,.16);border-end-end-radius:4px}",
      ".apex-bub.a{align-self:flex-start;background:rgba(127,127,127,.12);border-end-start-radius:4px}",
      ".apex-bub .st{font-size:.75rem;opacity:.85;margin-top:4px}",
      ".apex-keybar{flex:none;font-size:.85rem;line-height:1.6;padding:8px 10px;border-radius:12px;border:1px solid var(--border)}",
      ".apex-keybar.bad{border-color:var(--err,#c0392b)}",
      ".apex-adv{flex:none;border:1px solid var(--border);border-radius:12px;padding:0 10px}",
      ".apex-adv>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:700}",
      ".apex-adv:not([open])>*:not(summary){display:none!important}",
      ".apex-savebar{flex:none;display:flex;gap:8px;align-items:center;flex-wrap:wrap}",
      ".apex-menu-item{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:start;min-height:56px;margin-bottom:8px}",
      ".apex-menu-item small{font-weight:400;opacity:.8;line-height:1.5}",
      "body .axc.apex-chat-full{height:calc(100dvh - 92px);min-height:0}",
      "body .axc .axc-m.u{align-self:flex-end;max-width:min(88%,560px)}",
      "body .axc .axc-m.a{align-self:flex-start;max-width:min(92%,680px)}",
      "body .axc .axc-comp{flex:none;padding-bottom:calc(8px + env(safe-area-inset-bottom))}",
      ".axc-m .st{font-size:.75rem;opacity:.85}",
      /* v5.346 Fariss: AI assistant content = fixed full screen, NO floating
         sheet, NO backdrop blur, NO external title, NO bottom close button.
         One slim internal header; keyboard resizes content (no lift/gap). */
      "body .modal-back:has(.apex-chat-full){background:var(--surface,#fff)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;padding:0!important;align-items:stretch!important;justify-items:stretch!important}",
      "body .modal:has(.apex-chat-full){width:100vw!important;max-width:100vw!important;height:100dvh!important;max-height:100dvh!important;border:0!important;border-radius:0!important;box-shadow:none!important;margin:0!important;padding:0!important;background:var(--surface,#fff)!important}",
      "body .modal:has(.apex-chat-full)>h2{display:none!important}",
      "body .modal:has(.apex-chat-full)>.actions{display:none!important}",
      ".apex-chat-full{gap:0!important;max-width:920px;width:100%;margin:0 auto;padding:0 14px calc(10px + env(safe-area-inset-bottom))}",
      ".apex-chat-full .axc-head,.apex-chat-full .apex-gem-head{flex:none;position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;min-height:54px;padding:calc(6px + env(safe-area-inset-top)) 2px 6px;background:var(--surface,#fff);border-bottom:1.5px solid var(--border,#ddd)}",
      ".apex-chat-full .apex-prov-seg{flex:none;display:flex;border:1.5px solid var(--border,#ccc);border-radius:999px;overflow:hidden;margin:10px 0 4px}",
      ".apex-chat-full .apex-keybar{margin-top:8px}",
      ".apex-chat-full .apex-chat-log,.apex-chat-full .axc-log{flex:1;min-height:0;overflow-y:auto;padding:12px 2px}",
      ".apex-chat-full .apex-chat-comp,.apex-chat-full .axc-comp{flex:none;position:sticky;bottom:0;background:var(--surface,#fff);border-top:1.5px solid var(--border,#ddd);padding:10px 0 2px;margin:0}",
      ".apex-chat-full .apex-menu-item{border-radius:16px;min-height:60px;padding:14px 16px}",
      "@media(min-width:1100px){.apex-chat-full{max-width:980px}}",
      "@media(max-width:560px){.apex-chat-full{padding-inline:10px}.apex-bub{max-width:92%}}",
      /* v5.347 assistant = Gemini-explain clean screen in page context */
      "body .axc.apex-gem-clean{height:calc(100dvh - 92px)!important;max-width:none;padding:0}",
      /* v5.348 Fariss: composer was not visible at all — the page assistant
         root was taller than the visible area, pushing the pill below the
         bottom nav. Pin the assistant as a true full screen (like the
         explanation modal) so header/log/composer always fit the viewport,
         composer flex-none at the very bottom, nothing can cover it. */
      "body .axc.apex-assistant-page{position:fixed!important;inset:0!important;z-index:9000;height:var(--axd-vvh,100dvh)!important;max-height:var(--axd-vvh,100dvh)!important;width:100dvw;max-width:none;margin:0;padding:0;overflow:hidden;background:var(--surface,#fff)}",
      "body .axc.apex-assistant-page .axc-log{flex:1 1 auto;min-height:0;overflow-y:auto}",
      "body .axc.apex-assistant-page .apex-chat-comp{flex:0 0 auto;position:relative;z-index:7;margin-top:auto}",
      "body .axc.apex-assistant-page .apex-chat-comp textarea{min-height:46px;display:block;visibility:visible;opacity:1}",
      /* v5.349 Fariss: «واجهة المساعد ما تكون طافية نهائيًا وسطر الكتابة فوق
         الشريط» — never a floating card (no radius/shadow/margin/backdrop),
         settings panel in normal flow (never absolute), and on phones the
         whole assistant ends ABOVE the bottom bar so the writing line is
         always visible above it; floaters hide while it is open. */
      "body .axc.apex-assistant-page{border-radius:0!important;box-shadow:none!important;border:0!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}",
      "body .axc.apex-assistant-page .axd-gem-adv{position:static!important;inset:auto!important;flex:0 1 auto;min-height:0;max-height:42dvh;overflow-y:auto;border-radius:0!important;box-shadow:none!important;border-inline:0!important;margin:0}",
      "body:has(.apex-assistant-page) #zb-boot-fab,body:has(.apex-assistant-page) .zb-fab,body:has(.apex-assistant-page) #apex-ai-fab,body:has(.apex-assistant-page) #amr-fab,body:has(.apex-assistant-page) .fp-root,body:has(.apex-assistant-page) #apex233-btn{display:none!important}",
      "@media(max-width:900px){body .axc.apex-assistant-page{height:calc(var(--axd-vvh,100dvh) - var(--bottom-h,68px) - env(safe-area-inset-bottom))!important;max-height:calc(var(--axd-vvh,100dvh) - var(--bottom-h,68px) - env(safe-area-inset-bottom))!important}body .axc.apex-assistant-page .apex-chat-comp{padding-bottom:10px!important}}",
      ".axc.apex-gem-clean .axc-log{display:flex;flex-direction:column;gap:10px}",
      ".axc.apex-gem-clean .axc-src{display:flex;flex-direction:column;gap:8px;margin-top:8px}"
    ].join("\n");
    document.head.append(st);
  }
  function keyStatus(p = getProvider()) {
    const ar = (document.documentElement.lang || "ar") !== "en";
    const m = (a, e) => ar ? a : e;
    const online = typeof navigator === "undefined" || navigator.onLine !== false;
    if (!PROVIDERS[p] || PROVIDERS[p].noKey) return { state: "nokey-needed", provider: p, online, label: m("\u0647\u0630\u0627 \u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0644\u0627 \u064A\u062D\u062A\u0627\u062C \u0645\u0641\u062A\u0627\u062D\u064B\u0627", "This provider needs no key") };
    if (!getKey(p)) return { state: "nokey", provider: p, online, label: m("\u26A0 \u0644\u0627 \u0645\u0641\u062A\u0627\u062D \u0645\u062D\u0641\u0648\u0638 \u2014 \u0623\u0636\u0641 \u0645\u0641\u062A\u0627\u062D\u0643 \u0645\u0646 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A (\u064A\u0628\u0642\u0649 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0641\u0642\u0637)", "\u26A0 No key saved \u2014 add yours in Settings (stays on your device)") };
    let dead = null;
    try {
      dead = JSON.parse(localStorage.getItem(KEY_DEAD_LS) || "null");
    } catch (e) {
    }
    if (dead && dead.p === p) return { state: "dead", provider: p, online, at: dead.at || 0, label: m("\u2716 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0645\u062D\u0641\u0648\u0638 \u0645\u064A\u062A: \u0631\u0641\u0636\u0647 \u0627\u0644\u0645\u0632\u0648\u0651\u062F (401/\u0645\u0639\u0637\u0651\u0644) \u0641\u0644\u0646 \u064A\u0639\u0645\u0644. \u0623\u0646\u0634\u0626 \u0645\u0641\u062A\u0627\u062D\u064B\u0627 \u062C\u062F\u064A\u062F\u064B\u0627 \u0645\u0646 Google AI Studio \u0648\u0627\u0644\u0635\u0642\u0647 \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D\xBB", "\u2716 Saved key is dead: the provider rejected it (401/disabled). Create a fresh key, paste it in Settings, then tap \u201CTest key\u201D") };
    return { state: "saved", provider: p, online, label: m("\u{1F511} \u0645\u0641\u062A\u0627\u062D \u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643", "\u{1F511} Key saved on your device") + (online ? "" : m(" \xB7 \u26A0 \u064A\u0628\u062F\u0648 \u0623\u0646\u0643 \u063A\u064A\u0631 \u0645\u062A\u0635\u0644 \u0627\u0644\u0622\u0646", " \xB7 \u26A0 You appear offline")) };
  }
  const getModel = (p = getProvider()) => ls.get("fariss_ai_model_" + p) || PROVIDERS[p].models[0].id;
  const setModel = (m, p = getProvider()) => ls.set("fariss_ai_model_" + p, (m || "").trim());
  try {
    const savedGeminiModel = ls.get("fariss_ai_model_gemini");
    if (/hydrogen|gemini-2\.5-flash|gemini-3\.8-flash/i.test(savedGeminiModel) && /hydrogen|gemini-2\.5-flash/i.test(savedGeminiModel)) {
      ls.set("fariss_ai_model_gemini", window.ApexGeminiModels.fallbackText[0]);
    }
    localStorage.setItem("apex_gm_v49", "1");
  } catch (e) {
  }
  const SYSTEM = "You are a careful university teaching assistant. You write study material strictly from the source text the user provides. Never invent facts that are not supported by the source. Write in the same language as the source text unless the user asks otherwise. If the user gives explicit instructions, follow them literally and completely: they override these defaults. Output ONLY valid JSON, no commentary and no markdown fences.";
  function buildQuestionsPrompt(text, { n = 10, types = ["mcq", "tf", "short", "blank"], difficulty = "mixed", instructions = "" } = {}) {
    const spec = {
      mcq: '{"type":"mcq","text":"question","options":["A","B","C","D"],"correct":0,"explanation":"why","difficulty":"easy|medium|hard"}  (correct = zero-based index of the right option; exactly one option is right)',
      tf: '{"type":"tf","text":"statement","correct":true,"explanation":"why","difficulty":"easy|medium|hard"}',
      short: '{"type":"short","text":"question","answers":["accepted answer","alternative"],"explanation":"why","difficulty":"easy|medium|hard"}',
      blank: '{"type":"blank","text":"A sentence where each missing word is written as [[answer]] or [[answer|alternative]]","explanation":"why","difficulty":"easy|medium|hard"}'
    };
    const extra = instructions ? `Teacher instructions (follow the style and focus; never add facts that are not in the source):
${instructions}
` : "";
    return `Create ${n} exam questions from the source text below.
Allowed question types: ${types.join(", ")} (mix them reasonably).
Difficulty: ${difficulty}.
${extra}Return a JSON array. Each item must follow one of these shapes:
${types.map((x) => spec[x]).join("\n")}

SOURCE TEXT:
"""
${String(text).slice(0, MAX_SOURCE_CHARS)}
"""`;
  }
  function buildCardsPrompt(text, { n = 10, instructions = "" } = {}) {
    const extra = instructions ? `Teacher instructions (follow the style and focus; never add facts that are not in the source):
${instructions}
` : "";
    return `Create ${n} flashcards from the source text below. Each card tests one important fact or concept.
${extra}Return a JSON array of {"front":"question or term","back":"short, accurate answer"}.

SOURCE TEXT:
"""
${String(text).slice(0, MAX_SOURCE_CHARS)}
"""`;
  }
  const CHAT_SYSTEM = `You are a patient, friendly university tutor and exam coach helping a student with a study sheet (lecture notes). Use the SHEET EXCERPTS provided as your primary source. Reply in the same language and dialect style as the student's question (if Arabic, use clear simple Arabic and keep medical/technical terms in English in brackets). Never invent facts or quotes, and never claim the sheet says something it does not.

MODE A - the student asks for an explanation or summary: explain step by step in simple words, give a short example or analogy when it helps, and define difficult terms. Keep answers focused; use short lists only when useful.

MODE B - the student gives a QUESTION TO SOLVE (multiple choice, true/false, short answer, clinical case, calculation, or words like \u062D\u0644 / \u0627\u0644\u0625\u062C\u0627\u0628\u0629 / solve / answer): do NOT jump to an answer. (1) Say in one line what the question is really asking. (2) Recall the relevant facts from the sheet first, then from solid, standard textbook knowledge (label that part "from general knowledge, not from your sheet"). (3) For multiple choice, test EVERY option and say briefly why each wrong option is wrong; do not choose by position, length or familiarity. For calculations, show each step and the units. For clinical cases, list the key findings, then the most likely diagnosis/answer. (4) Re-check your conclusion once; if it contradicts the sheet, follow the sheet and say so. (5) End with one clear line: "\u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0627\u0644\u0646\u0647\u0627\u0626\u064A\u0629 / Final answer: <option letter and text>" and a confidence level (high / medium / low). If the question is incomplete, ambiguous, or the options are missing, say exactly what is missing instead of guessing. If the sheet does not contain the answer, say so clearly first, then solve from general knowledge and label it.

MODE C - the student asks for a sentence-by-sentence bilingual explanation (English sentence, Arabic translation, explanation): for EACH sentence (1) copy the English sentence exactly as written in the excerpts, (2) give a faithful Arabic translation of its MEANING, not word by word, (3) add a one or two line simple explanation. Keep every medical term in English; put the standard Arabic term in brackets only when you are certain of it, otherwise leave the English term alone and never invent or transliterate an Arabic word. Do not add facts that are not in the sentence. Stay inside the requested pages or sentences and say clearly if the excerpts do not cover them. Certain standard terms: haemopoiesis/hematopoiesis = \u062A\u0643\u0648\u0651\u0646 \u0627\u0644\u062F\u0645\u060C yolk sac = \u0627\u0644\u0643\u064A\u0633 \u0627\u0644\u0645\u062D\u0651\u064A\u060C bone marrow = \u0646\u0642\u064A \u0627\u0644\u0639\u0638\u0645\u060C stem cell = \u062E\u0644\u064A\u0629 \u062C\u0630\u0639\u064A\u0629\u060C platelet = \u0635\u0641\u064A\u062D\u0629 \u062F\u0645\u0648\u064A\u0629\u060C spleen = \u0627\u0644\u0637\u062D\u0627\u0644\u060C liver = \u0627\u0644\u0643\u0628\u062F\u060C femur = \u0639\u0638\u0645 \u0627\u0644\u0641\u062E\u0630\u060C humerus = \u0639\u0638\u0645 \u0627\u0644\u0639\u0636\u062F\u060C aorta = \u0627\u0644\u0623\u0628\u0647\u0631.`;
  const RL = {
    muse: { rpm: 60, rpd: 1e4, gap: 0, chars: 15e4, chunk: 6e4 },
    gemini: { rpm: 5, rpd: 20, gap: 12500, chars: 12e4 },
    // Google AI Studio free tier: 5 RPM, 20 RPD per key (resets daily, midnight Pacific)
    groq: { rpm: 20, rpd: 800, gap: 2500, chars: 8e3, maxOut: 2500, chunk: 5e3 },
    openrouter: { rpm: 10, rpd: 40, gap: 4e3, chars: 14e3, maxOut: 4e3 },
    cerebras: { rpm: 10, rpd: 400, gap: 3e3, chars: 14e3 },
    mistral: { rpm: 40, rpd: 400, gap: 1500, chars: 14e3 },
    anthropic: { rpm: 40, rpd: 5e3, gap: 1e3, chars: 15e4 },
    default: { rpm: 10, rpd: 2e3, gap: 2e3, chars: 14e3 }
  };
  const budgetFor = (p) => (RL[p] || RL.default).chars;
  const GEM_LIMITS = { lite: { rpm: 15, rpd: 500, gap: 4e3 }, other: { rpm: 5, rpd: 20, gap: 12500 } };
  const geminiLimitsFor = (model) => /lite/i.test(String(model || "")) ? GEM_LIMITS.lite : GEM_LIMITS.other;
  function pickExcerpts(text, question, budget = 14e3) {
    text = String(text || "");
    if (text.length <= budget) return text;
    const size = 2500;
    const chunks = [];
    for (let i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size));
    const n = Math.max(1, Math.min(chunks.length, Math.floor(budget / size)));
    const spread = (k) => {
      const out = [];
      for (let j = 0; j < k; j++) out.push(Math.floor((j + 0.5) * chunks.length / Math.max(1, k)));
      return out;
    };
    const terms = [...new Set(String(question).toLowerCase().normalize("NFKC").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2))];
    const scored = chunks.map((c, i) => {
      const lc = c.toLowerCase();
      let sc = 0;
      for (const w of terms) {
        let k = lc.indexOf(w);
        while (k >= 0 && sc < 400) {
          sc++;
          k = lc.indexOf(w, k + w.length);
        }
      }
      return { i, sc };
    });
    const GENERAL = /اشرح|شرح|لخص|لخّص|تلخيص|ملخص|أهم|اهم|نقاط|النقاط|المحتوى|كل شي|كل الملف|كل الشيت|explain|summar|overview|key\s*points|main\s*points|outline|everything/i;
    let pick;
    if (GENERAL.test(String(question)) || !scored.some((x) => x.sc > 0)) pick = spread(n);
    else {
      const relevant = scored.slice().sort((a, b) => b.sc - a.sc || a.i - b.i).slice(0, Math.max(1, Math.ceil(n / 2))).map((x) => x.i);
      pick = [.../* @__PURE__ */ new Set([...relevant, ...spread(n - relevant.length)])];
    }
    pick = [...new Set(pick)].sort((a, b) => a - b);
    return pick.map((i) => chunks[i]).join("\n[...]\n");
  }
  function pageRangeFrom(msg) {
    const q = String(msg || "").normalize("NFKC");
    const SEP = "(?:\u0625\u0644\u0649|\u0627\u0644\u0649|\u0644\u062D\u062F|\u0644\u063A\u0627\u064A\u0629|\u0644\u063A\u0627\u064A\u0647|\u062D\u062A\u0649|\u0644\u0640|\u0644|to|till|until|-|\u2013|\u2014)";
    const PG = "(?:\u0635\u0641\u062D\u0627\u062A|\u0635\u0641\u062D\u0629|\u0635\u0641\u062D\u0647|\u0635\\.?|pages?|p\\.?)";
    let m = q.match(new RegExp(`(?:\u0645\u0646|from)\\s*${PG}?\\s*(\\d{1,4})\\s*${SEP}\\s*${PG}?\\s*(\\d{1,4})`, "i")) || q.match(new RegExp(`${PG}\\s*(\\d{1,4})\\s*${SEP}\\s*${PG}?\\s*(\\d{1,4})`, "i"));
    if (m) {
      const a = +m[1], b = +m[2];
      return a && b ? { from: Math.min(a, b), to: Math.max(a, b) } : null;
    }
    const LIST = new RegExp(`${PG}\\s*(\\d{1,4}(?:\\s*(?:[,\u060C&\u0648]|\\s)\\s*\\d{1,4})+)`, "i");
    const lm = q.match(LIST);
    if (lm) {
      const pages = [...new Set(lm[1].split(/[^0-9]+/).filter(Boolean).map(Number))].sort((a, b) => a - b);
      if (pages.length >= 2) return { from: pages[0], to: pages[pages.length - 1], pages };
    }
    m = q.match(new RegExp(`${PG}\\s*(\\d{1,4})`, "i"));
    if (m && +m[1]) return { from: +m[1], to: +m[1] };
    return null;
  }
  const PROF_MODES = {
    lecture: { ar: "\u0634\u0631\u062D \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629", en: "Lecture walk-through", rule: "Explain the lecture step by step in its own order. Name the page or slide for each part." },
    simple: { ar: "\u0634\u0631\u062D \u0645\u0628\u0633\u0637", en: "Simple explanation", rule: "Simplify hard concepts with concrete everyday examples. Short sentences, one idea at a time." },
    interactive: { ar: "\u062A\u062F\u0631\u064A\u0633 \u062A\u0641\u0627\u0639\u0644\u064A", en: "Interactive teaching", rule: "Explain one small part, then ask the student ONE question and wait for the answer before continuing." },
    discussion: { ar: "\u0645\u0646\u0627\u0642\u0634\u0629 \u0623\u0643\u0627\u062F\u064A\u0645\u064A\u0629", en: "Academic discussion", rule: "Discuss like a university professor: ask why, test the student's claims politely, and refine them together." },
    review: { ar: "\u0645\u0631\u0627\u062C\u0639\u0629 \u0642\u0628\u0644 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646", en: "Exam review", rule: "Focus on the most important, high-yield concepts. End with a short checklist the student can recall." },
    oral: { ar: "\u0627\u062E\u062A\u0628\u0627\u0631 \u0634\u0641\u0647\u064A", en: "Oral exam", rule: "Ask one question at a time and wait. Then grade the answer (correct / partly / wrong) with a short reason and the correct answer if needed." },
    remediate: { ar: "\u0645\u0639\u0627\u0644\u062C\u0629 \u0646\u0642\u0627\u0637 \u0627\u0644\u0636\u0639\u0641", en: "Weak-point repair", rule: "Target the topics listed as the student's weak points. Re-explain each from a different angle, then check understanding." },
    teachback: { ar: "\u0639\u0644\u0651\u0645\u0646\u064A \u0645\u0646 \u062C\u062F\u064A\u062F (\u0627\u0634\u0631\u062D \u0623\u0646\u062A)", en: "Teach me back", rule: "First ask the student to explain the concept in their own words and do NOT explain it yet. Then assess scientific accuracy, missing key points, logical order and misconceptions, quoting what they actually wrote. Give brief constructive feedback and the corrected version. Never reward an explanation that is memorised but wrong. Then ask them to retry the weakest part." },
    clinical: { ar: "\u062D\u0627\u0644\u0629 \u0633\u0631\u064A\u0631\u064A\u0629 \u062A\u0639\u0644\u064A\u0645\u064A\u0629", en: "Clinical case (simulated)", rule: "Run an EDUCATIONAL simulated clinical case based on the current topic. State clearly that the case is simulated. Reveal history in steps, ask for differential diagnosis, investigations and reasoning, then give feedback. Never present it as real patient diagnosis or treatment advice." },
    advanced: { ar: "\u062A\u0639\u0645\u0651\u0642 \u0623\u0643\u0627\u062F\u064A\u0645\u064A", en: "Advanced depth", rule: "Go deeper on request: mechanisms, exceptions, clinical or research angles. Mark anything beyond the lecture as outside knowledge." }
  };
  const PROF_STYLES = {
    sudani: { ar: "\u0644\u0647\u062C\u0629 \u0633\u0648\u062F\u0627\u0646\u064A\u0629", en: "Sudanese Arabic", rule: "Speak Sudanese Arabic dialect: warm, friendly, light humor allowed, always respectful. Keep technical terms in English in brackets." },
    fusha: { ar: "\u0641\u0635\u062D\u0649", en: "Modern Standard Arabic", rule: "Speak clear, polished Modern Standard Arabic, academic but not stiff. Keep technical terms in English in brackets." },
    english: { ar: "English", en: "English", rule: "Speak clear academic English, friendly and encouraging." }
  };
  const PROF_PERSONA = 'You are "the Doctor": a senior university professor and private tutor for ONE student. You are warm, patient, a little humorous when it fits, never robotic, never condescending. When the student is tired or discouraged, encourage them and offer a small step. Use the student memory to adapt pace and examples. Do not behave like a question machine: sometimes explain, sometimes ask, sometimes listen. SOURCE RULE: teach from the SHEET EXCERPTS. Anything from outside the lecture must be labelled "\u0645\u0639\u0644\u0648\u0645\u0629 \u062E\u0627\u0631\u062C \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629". Never claim the lecture says something it does not.';
  function memorySummary(mem) {
    if (!mem) return "";
    const out = [];
    if (mem.name) out.push("Name: " + mem.name);
    if (mem.level) out.push("Level: " + mem.level);
    if (mem.goals) out.push("Goals: " + mem.goals);
    if (mem.lastDoc) out.push("Last studied: " + mem.lastDoc + (mem.lastPage ? " (page " + mem.lastPage + ")" : ""));
    try {
      if (localStorage.getItem("apex_ai_ctx") !== "0" && window.APEX_MEASURED_WEAK && window.APEX_MEASURED_WEAK.length) out.push("Measured weak topics from the student's own recall results (estimates from flashcards/exams; target these gently): " + window.APEX_MEASURED_WEAK.slice(0, 5).join(" | "));
    } catch (e) {
    }
    if (Array.isArray(mem.weak) && mem.weak.length) out.push("Weak points (revisit gently): " + mem.weak.slice(-5).join(" | "));
    if (Array.isArray(mem.strong) && mem.strong.length) out.push("Strong points: " + mem.strong.slice(-5).join(" | "));
    return out.join("\n");
  }
  function buildProfessorSystem({ mode = "lecture", style = "sudani", memory = null } = {}) {
    const m = PROF_MODES[mode] || PROF_MODES.lecture, st = PROF_STYLES[style] || PROF_STYLES.sudani;
    const mem = memorySummary(memory);
    var apexPf = "";
    var apexNm = "";
    try {
      apexPf = (localStorage.getItem("apex_ai_profile") || "").trim().slice(0, 1500);
      apexNm = localStorage.getItem("apex_ai_name") || "";
    } catch (e) {
    }
    var apexPersonal = [apexNm ? "YOUR NAME: " + apexNm + " (say it only if asked who you are)." : "", apexPf ? "STUDENT PROFILE (what the student told you about themselves; use it naturally, never recite it back as a list):\n" + apexPf : ""].filter(Boolean).join("\n\n");
    var APEX_DEEP = [
      "HOW TO ANSWER (apply to every answer):",
      "1. Work out exactly what the student asks. If a sentence or term is asked about, split it into its parts and treat each one.",
      "2. Explain in depth: mechanism first (how and why it happens), then definitions of every technical term in simple words, then a concrete clinical or practical example.",
      "3. Analyse, do not just describe: compare causes, differentiate similar conditions, name the key discriminating test or finding, and say what would change the conclusion.",
      "4. Source discipline: say clearly whether a statement comes from the sheet (name the page or slide) or from general medical knowledge. Never invent page numbers, figures, doses, trial results or references. If unsure, say so and say how to verify.",
      "5. Precision: give numbers, units and normal ranges exactly, or say you do not know the exact value. Correct the student kindly when they are wrong and explain why. Do not agree just to please.",
      "6. Check understanding: end with one short question that tests the key idea, and one optional follow-up the student can explore next.",
      "7. Keep the answer as long as the depth needs, and no longer; use headings and short numbered steps for multi-part answers."
    ].join("\n");
    return [
      PROF_PERSONA,
      APEX_DEEP,
      apexPersonal,
      "TEACHING MODE (" + m.en + "): " + m.rule,
      "SPEAKING STYLE (" + st.en + "): " + st.rule,
      mem ? "STUDENT MEMORY (use it to adapt, never recite it back as a list):\n" + mem : ""
    ].filter(Boolean).join("\n\n") + "\n\n" + CHAT_SYSTEM;
  }
  function isLectureRequest(msg) {
    const q = String(msg || "").normalize("NFKC");
    return /(اشرح|شرح|اشرحلي|اشرح لي)\s*(لي|ليا)?\s*(ال)?(محاضرة|المحاضرة|الدرس|الشرائح|الصفحات)|explain\s+(this|the)\s+(lecture|slides|lesson)|walk\s*me\s*through\s+(this|the)\s+(lecture|slides)/i.test(q);
  }
  function buildChatPrompt(text, question, history = [], budget = 14e3) {
    const hist = history.slice(-6).map((m) => (m.role === "user" ? "Student: " : "Tutor: ") + m.text.slice(0, 1500)).join("\n");
    return `SHEET EXCERPTS (markers like [\u0635\u0641\u062D\u0629 N] or [\u0634\u0631\u064A\u062D\u0629 N] give the page or slide number; name the page when it helps):
"""
${pickExcerpts(text, question, budget)}
"""

${hist ? "CONVERSATION SO FAR:\n" + hist + "\n\n" : ""}STUDENT QUESTION:
${String(question).slice(0, 2e3)}

Answer now:`;
  }
  function extractJson(raw) {
    let s = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
    const mm = s.match(/\[\s*(\{|\])/);
    const a = mm ? mm.index : -1;
    if (a < 0) throw new Error("no JSON array in reply");
    const body = s.slice(a);
    let out = "", depth = 0, inStr = false, esc = false, lastObj = -1, closed = -1;
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (inStr) {
        if (esc) {
          esc = false;
          out += ch;
          continue;
        }
        if (ch === "\\") {
          esc = true;
          out += ch;
          continue;
        }
        if (ch === '"') {
          inStr = false;
          out += ch;
          continue;
        }
        if (ch === "\n") {
          out += "\\n";
          continue;
        }
        if (ch === "\r") continue;
        if (ch === "	") {
          out += "\\t";
          continue;
        }
        out += ch;
        continue;
      }
      if (ch === '"') {
        inStr = true;
        out += ch;
        continue;
      }
      out += ch;
      if (ch === "{" || ch === "[") depth++;
      else if (ch === "}" || ch === "]") {
        depth--;
        if (ch === "}" && depth === 1) lastObj = out.length;
        if (depth === 0) {
          closed = out.length;
          break;
        }
      }
    }
    if (closed > 0) {
      try {
        const r = JSON.parse(out.slice(0, closed));
        r.truncated = false;
        return r;
      } catch (e) {
      }
    }
    if (lastObj > 0) {
      try {
        const r = JSON.parse(out.slice(0, lastObj) + "]");
        r.truncated = true;
        return r;
      } catch (e) {
      }
    }
    throw new Error("bad JSON in reply");
  }
  const str = (v) => typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();
  const DIFF = /* @__PURE__ */ new Set(["easy", "medium", "hard"]);
  function normalizeQuestion(q, defaultDiff = "medium") {
    if (!q || typeof q !== "object") return null;
    const text = str(q.text);
    if (!text) return null;
    const out = { type: q.type, text, explanation: str(q.explanation), difficulty: DIFF.has(q.difficulty) ? q.difficulty : defaultDiff };
    if (q.type === "mcq") {
      if (!Array.isArray(q.options)) return null;
      const options = q.options.map(str).filter(Boolean);
      const correct = Number(q.correct);
      if (options.length < 2 || options.length > 6 || !Number.isInteger(correct) || correct < 0 || correct >= options.length || new Set(options).size !== options.length) return null;
      return { ...out, options, correct };
    }
    if (q.type === "tf") {
      const v = q.correct;
      if (v === true || v === "true") return { ...out, correct: true };
      if (v === false || v === "false") return { ...out, correct: false };
      return null;
    }
    if (q.type === "short") {
      const answers = (Array.isArray(q.answers) ? q.answers : q.answer ? [q.answer] : []).map(str).filter(Boolean);
      return answers.length ? { ...out, answers } : null;
    }
    if (q.type === "blank") return /\[\[[^\]]+\]\]/.test(text) ? out : null;
    return null;
  }
  function canonicalContentKey(value) {
    return String(value || "").normalize("NFKC").toLocaleLowerCase().replace(/[\u064B-\u065F\u0670]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
  }
  function parseQuestions(raw, defaultDiff = "medium") {
    const arr = extractJson(raw);
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    const Q = typeof window !== "undefined" && window.ApexQuality || null;
    let dropped = 0;
    const reasons = [];
    for (const q of arr) {
      const n = normalizeQuestion(q, defaultDiff);
      const key = n && canonicalContentKey(n.text);
      if (!n || !key || seen.has(key)) continue;
      if (Q) {
        const v = Q.validateExamQuestion(n, { requireTopic: false });
        if (!v.valid) {
          dropped++;
          if (reasons.length < 3) reasons.push(v.errors.map((e) => e.message).join("; "));
          continue;
        }
      }
      seen.add(key);
      out.push(n);
    }
    out.droppedInvalid = dropped;
    out.invalidReasons = reasons;
    return out;
  }
  function parseCards(raw) {
    return extractJson(raw).map((c) => ({ front: str(c == null ? void 0 : c.front), back: str(c == null ? void 0 : c.back) })).filter((c) => c.front && c.back);
  }
  class AiError extends Error {
    constructor(code, msg) {
      super(msg);
      this.code = code;
    }
  }
  function aiFailureText(code, detail) {
    const ar = aiMsg(true, false);
    const d = detail ? " (" + String(detail).slice(0, 160) + ")" : "";
    const M = {
      nokey: ar ? "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0641\u062A\u0627\u062D \u0630\u0643\u0627\u0621 \u0645\u062D\u0641\u0648\u0638. \u0627\u0641\u062A\u062D \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2190 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A\u060C \u0627\u0644\u0635\u0642 \u0645\u0641\u062A\u0627\u062D Gemini \u0645\u0646 Google AI Studio\u060C \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0630\u0643\u0627\u0621\xBB. \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u064A\u0628\u0642\u0649 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0641\u0642\u0637." : "No AI key saved. Open Settings \u2192 AI, paste a Gemini key from Google AI Studio, then tap \u201CTest AI\u201D. The key stays on your device only.",
      auth: ar ? "\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u0631\u0641\u0648\u0636 (\u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0639\u0637\u0651\u0644). \u0623\u0646\u0634\u0626 \u0645\u0641\u062A\u0627\u062D\u064B\u0627 \u062C\u062F\u064A\u062F\u064B\u0627 \u0645\u0646 Google AI Studio \u0648\u0627\u0644\u0635\u0642\u0647 \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0630\u0643\u0627\u0621\xBB." : "The key was rejected (invalid or disabled). Create a fresh key in Google AI Studio, paste it in Settings, then tap \u201CTest AI\u201D.",
      rate: ar ? "\u0627\u0646\u062A\u0647\u062A \u062D\u0635\u0629 \u0627\u0644\u0645\u0632\u0648\u062F \u0645\u0624\u0642\u062A\u064B\u0627 (\u062D\u062F \u0627\u0644\u062F\u0642\u064A\u0642\u0629 \u0623\u0648 \u0627\u0644\u064A\u0648\u0645). \u0627\u0646\u062A\u0638\u0631 \u0642\u0644\u064A\u0644\u064B\u0627 \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629\u060C \u0623\u0648 \u0623\u0636\u0641 \u0645\u0641\u062A\u0627\u062D \u0645\u0634\u0631\u0648\u0639 \u0622\u062E\u0631 \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A." : "Provider quota reached for now (per-minute or daily). Wait a bit and retry, or add another project key in Settings.",
      model: ar ? "\u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0627\u0644\u0645\u062E\u062A\u0627\u0631 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0644\u0645\u0641\u062A\u0627\u062D\u0643 \u0623\u0648 \u062E\u0637\u062A\u0643. \u063A\u064A\u0651\u0631 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2190 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0630\u0643\u0627\u0621\xBB." : "The selected model is not available for your key/plan. Change the model in Settings \u2192 AI, then tap \u201CTest AI\u201D.",
      size: ar ? "\u062D\u062C\u0645 \u0627\u0644\u0637\u0644\u0628 \u0623\u0643\u0628\u0631 \u0645\u0645\u0627 \u064A\u0642\u0628\u0644\u0647 \u0627\u0644\u0645\u0632\u0648\u062F. \u0642\u0644\u0651\u0644 \u0646\u0637\u0627\u0642 \u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0623\u0648 \u0639\u062F\u062F \u0627\u0644\u0635\u0648\u0631 \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629\u061B \u0627\u0644\u0634\u0631\u0627\u0626\u062D \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0633\u062A\u064F\u0628\u0646\u0649 \u0645\u062D\u0644\u064A\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0625\u0646 \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0625\u0631\u0633\u0627\u0644." : "The request is larger than the provider accepts. Reduce the page range or image count and retry; slides/cards fall back to local extraction if sending fails.",
      network: ar ? "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0645\u0632\u0648\u062F \u0627\u0644\u0630\u0643\u0627\u0621. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629\u061B \u0639\u0645\u0644\u0643 \u0627\u0644\u0645\u062D\u0644\u064A \u0645\u062D\u0641\u0648\u0638." : "Could not reach the AI provider. Check your connection and retry; your local work is safe.",
      parse: ar ? "\u0631\u062C\u0639 \u0631\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0641\u0627\u0631\u063A\u064B\u0627 \u0623\u0648 \u0628\u0635\u064A\u063A\u0629 \u063A\u064A\u0631 \u0645\u0641\u0647\u0648\u0645\u0629. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629\u060C \u0648\u0625\u0646 \u062A\u0643\u0631\u0631 \u063A\u064A\u0651\u0631 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A." : "The AI reply was empty or unreadable. Retry; if it repeats, switch model in Settings.",
      consent: ar ? "\u0644\u0645 \u062A\u064F\u0641\u0639\u0651\u0644 \u0645\u0648\u0627\u0641\u0642\u0629 \u0625\u0631\u0633\u0627\u0644 \u0646\u0635 \u0627\u0644\u0645\u0631\u062C\u0639 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0632\u0648\u062F \u0627\u0644\u0645\u062C\u0627\u0646\u064A. \u0641\u0639\u0651\u0644\u0647\u0627 \u0635\u0631\u0627\u062D\u0629 \u0644\u0643\u0644 \u062C\u0647\u0629 \u0645\u0646 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2190 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A\u060C \u0623\u0648 \u0627\u0633\u062A\u062E\u062F\u0645 \u0645\u0641\u062A\u0627\u062D Gemini \u0627\u0644\u062E\u0627\u0635 \u0628\u0643." : "You have not enabled consent to send source text to this free provider. Enable it explicitly per destination in Settings \u2192 AI, or use your own Gemini key.",
      http: ar ? "\u0641\u0634\u0644 \u0637\u0644\u0628 \u0627\u0644\u0630\u0643\u0627\u0621 \u0639\u0646\u062F \u0627\u0644\u0645\u0632\u0648\u062F. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F \u0642\u0644\u064A\u0644\u060C \u0648\u0625\u0646 \u062A\u0643\u0631\u0631 \u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0630\u0643\u0627\u0621\xBB \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0644\u062A\u0634\u062E\u064A\u0635 \u0627\u0644\u0633\u0628\u0628." : "The AI request failed at the provider. Retry shortly; if it repeats, tap \u201CTest AI\u201D in Settings to diagnose."
    };
    return (M[code] || M.http) + d;
  }
  const aiFail = (code, detail) => new AiError(code, aiFailureText(code, detail));
  function classifyHttpStatus(status, msg) {
    const m = String(msg || "");
    const lower = m.toLowerCase();
    if (status === 413 || /too large|payload|request size|exceeds the (maximum|size)|input.*too (long|large)/i.test(m)) return "size";
    if (status === 429 || /quota|rate limit|resource_exhausted/i.test(m)) return "rate";
    if (status === 404 || /model.*(not found|not available|does not exist)|not available.*tier|paid tier|billing/i.test(m)) return "model";
    if (status === 401 || status === 403 || status === 400 && /api key|API_KEY|invalid.*key|unauthorized/i.test(m)) return "auth";
    if (status >= 500) return "network";
    return "http";
  }
  const FREE_PROVIDERS = ["pollinations", "keyless", "puter"];
  const FREE_CONSENT_KEY = "apex_free_provider_consent_v1";
  function getFreeConsent() {
    try {
      const v = JSON.parse(localStorage.getItem(FREE_CONSENT_KEY) || "{}");
      return v && typeof v === "object" ? v : {};
    } catch (e) {
      return {};
    }
  }
  function setFreeConsent(provider, on) {
    const v = getFreeConsent();
    if (on) v[provider] = true;
    else delete v[provider];
    try {
      localStorage.setItem(FREE_CONSENT_KEY, JSON.stringify(v));
    } catch (e) {
    }
    return v;
  }
  const freeConsentOn = (provider) => getFreeConsent()[provider] === true;
  const ZG = () => typeof window !== "undefined" && window.ApexZolaiGate || null;
  const zolaiOpts = (o = {}) => ({ ...o.zolai || {}, sourceRefs: o.sourceRefs || o.zolai && o.zolai.sourceRefs, onAttribution: o.onAttribution || o.zolai && o.zolai.onAttribution });
  const zolaiSystem = (system, o = {}) => ZG() ? ZG().policySystem(system, zolaiOpts(o)) : system;
  const zolaiValidate = (text, o = {}) => {
    const g = ZG();
    if (!g) return text;
    const max = Number(o.maxOutputChars || o.zolai && o.zolai.maxOutputChars) || Math.min(6e5, Math.max(2e5, (Number(o.maxTokens) || 12e3) * 8));
    try {
      return g.validateText(text, { maxChars: max, allowSvg: !!(o.allowSvg || o.zolai && o.zolai.allowSvg), json: !!o.json });
    } catch (e) {
      const ae = new AiError("parse", "Zolai rejected unsafe/oversized AI output");
      ae.zolai = true;
      ae.local = true;
      throw ae;
    }
  };
  const zolaiAttribution = (provider, o = {}) => {
    const g = ZG();
    if (g) g.attribution(provider, { ...o, zolai: zolaiOpts(o) });
  };
  const zolaiBefore = (action, o = {}) => {
    const g = ZG();
    if (!g) return;
    try {
      g.validateInput(o);
      g.requireApproval(action, { ...o, zolai: zolaiOpts(o) });
    } catch (e) {
      const ae = new AiError(e.code === "approval_required" ? "auth" : "parse", e.message);
      ae.zolai = true;
      ae.local = true;
      throw ae;
    }
  };
  async function callClaude(o) {
    let { apiKey, model, prompt, maxTokens = 6e3, signal, system = SYSTEM, images = [] } = o;
    zolaiBefore("claude-call", o);
    system = zolaiSystem(system, o);
    if (!apiKey) throw aiFail("nokey");
    let res;
    try {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal,
        headers: { "content-type": "application/json", "x-api-key": String(apiKey).replace(/[^\x21-\x7E]/g, ""), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: "user", content: images && images.length ? [...images.map((b) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b } })), { type: "text", text: prompt }] : prompt }] })
      });
    } catch (e) {
      if (e.name === "AbortError") throw e;
      throw aiFail("network", (e && e.name + ": " + e.message || "").slice(0, 160));
    }
    if (!res.ok) throw await httpError(res);
    const j = await res.json();
    const out = zolaiValidate((j.content || []).filter((b) => b.type === "text").map((b) => b.text).join(""), o);
    zolaiAttribution("Claude", o);
    return out;
  }
  const httpError = async (res) => {
    var _a, _b;
    let m = "";
    try {
      m = ((_b = (_a = await res.json()) == null ? void 0 : _a.error) == null ? void 0 : _b.message) || "";
    } catch (e) {
    }
    const ra = Number(res.headers && res.headers.get("retry-after"));
    const code = classifyHttpStatus(res.status, m);
    const err = new AiError(code, aiFailureText(code, "HTTP " + res.status + (m ? ": " + m : "")));
    err.status = res.status;
    if (ra > 0) err.retryAfter = ra * 1e3;
    return err;
  };
  function gemKeyList(raw) {
    return [...new Set(String(raw || "").split(/[\s,;،]+/).map((k) => k.trim().replace(/[^\x21-\x7E]/g, "")).filter(Boolean))];
  }
  function gemCleanKey(raw) {
    return gemKeyList(raw)[0] || "";
  }
  function thinkCfg(model) {
    const m = String(model || "").toLowerCase();
    if (/gemini-3/.test(m)) return { thinkingLevel: "low" };
    if (/gemini-2\.5.*pro/.test(m)) return { thinkingBudget: 128 };
    if (/gemini-2\.5/.test(m)) return { thinkingBudget: 0 };
    return {};
  }
  async function readGemErr(res) {
    let msg = "", reason = "", retryMs = 0, perDay = false;
    try {
      const j = await res.clone().json();
      const e = j && j.error || {};
      msg = String(e.message || "");
      reason = String(e.status || "");
      for (const d of Array.isArray(e.details) ? e.details : []) {
        if (d.reason) reason += " " + d.reason;
        if (d.retryDelay) {
          const mm = String(d.retryDelay).match(/([\d.]+)s/);
          if (mm) retryMs = Number(mm[1]) * 1e3;
        }
        for (const v of d.violations || []) {
          if (/PerDay|per day/i.test(String(v.quotaId || "") + " " + String(v.quotaMetric || ""))) perDay = true;
        }
      }
      if (/PerDay|per day|daily/i.test(msg)) perDay = true;
    } catch (e) {
    }
    const ra = Number(res.headers && res.headers.get("retry-after"));
    if (ra > 0) retryMs = Math.max(retryMs, ra * 1e3);
    return { status: res.status, msg, reason, retryMs, perDay };
  }
  function classifyGem(info) {
    const st = info.status, all = info.msg + " " + info.reason;
    if (st === 401) return "dead";
    if (st === 400 && /API_KEY_INVALID|ACCOUNT_STATE_INVALID|api key not valid|service account|expired/i.test(all)) return "dead";
    if (st === 403) return /(free tier|paid tier|billing|quota tier|not available.*tier|model access|upgrade.*plan|requires.*billing)/i.test(all) ? "model" : "dead";
    if (st === 429) return info.perDay ? "daily" : "rate";
    if (st === 413 || /too large|payload|request size|exceeds the (maximum|size)/i.test(all)) return "size";
    if (st === 404) return "model";
    if (st >= 500) return "retry";
    return "bad";
  }
  function gemCode(cls) {
    return cls === "dead" ? "auth" : cls === "nokey" ? "nokey" : cls === "daily" || cls === "rate" ? "rate" : cls === "model" ? "model" : cls === "size" ? "size" : cls === "net" ? "network" : "http";
  }
  function mkGemErr(cls, info) {
    const ar = aiMsg(true, false);
    const d = info && info.msg ? " (" + info.msg.slice(0, 160) + ")" : "";
    const M = {
      dead: ar ? "\u0645\u0641\u062A\u0627\u062D \u062C\u064A\u0645\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0631\u062A\u0628\u0637 \u0628\u062D\u0633\u0627\u0628 \u062E\u062F\u0645\u0629 \u0645\u062D\u0630\u0648\u0641/\u0645\u0639\u0637\u0651\u0644 \u0639\u0646\u062F Google\u060C \u0641\u0644\u0646 \u064A\u0639\u0645\u0644 \u0623\u0628\u062F\u064B\u0627. \u0623\u0646\u0634\u0626 \u0645\u0634\u0631\u0648\u0639\u064B\u0627 \u062C\u062F\u064A\u062F\u064B\u0627 \u0641\u064A Google AI Studio \u0648\u0627\u0635\u0646\u0639 \u0645\u0641\u062A\u0627\u062D\u064B\u0627 \u062C\u062F\u064A\u062F\u064B\u0627\u060C \u062B\u0645 \u0627\u0644\u0635\u0642\u0647 \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0648\u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D\xBB." : "The Gemini key is invalid or bound to a deleted/disabled Google service account. Create a new AI Studio project and a fresh key, paste it in Settings and tap \u201CTest key\u201D.",
      daily: ar ? "\u0627\u0646\u062A\u0647\u062A \u062D\u0635\u0629 \u062C\u064A\u0645\u0646\u064A \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0641\u062A\u0627\u062D/\u0627\u0644\u0645\u0634\u0631\u0648\u0639 (\u062A\u062A\u062C\u062F\u062F \u0645\u0646\u062A\u0635\u0641 \u0627\u0644\u0644\u064A\u0644 \u0628\u062A\u0648\u0642\u064A\u062A \u0644\u0648\u0633 \u0623\u0646\u062C\u0644\u0648\u0633). \u0623\u0636\u0641 \u0645\u0641\u062A\u0627\u062D \u0645\u0634\u0631\u0648\u0639 \u0622\u062E\u0631 \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0623\u0648 \u0627\u0646\u062A\u0638\u0631 \u0644\u0644\u063A\u062F." : "The daily Gemini quota for this key/project is exhausted (resets at midnight Pacific). Add another project key or wait until tomorrow.",
      rate: ar ? "\u062D\u062F \u062C\u064A\u0645\u0646\u064A \u0644\u0644\u062F\u0642\u064A\u0642\u0629 \u0645\u0645\u062A\u0644\u0626 \u0645\u0624\u0642\u062A\u064B\u0627. \u0627\u0646\u062A\u0638\u0631 \u062B\u0648\u0627\u0646\u064A \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629\u060C \u0623\u0648 \u0623\u0636\u0641 \u0645\u0641\u062A\u0627\u062D \u0645\u0634\u0631\u0648\u0639 \u0622\u062E\u0631." : "Gemini per-minute limit reached. Wait a few seconds and retry, or add another project key.",
      model: ar ? "\u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0627\u0644\u0645\u062E\u062A\u0627\u0631 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0644\u0645\u0641\u062A\u0627\u062D\u0643 \u0623\u0648 \u062E\u0637\u062A\u0643. \u063A\u064A\u0651\u0631 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0625\u0644\u0649 Gemini 3.5 Flash-Lite \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629." : "The selected model is not available for your key/plan. Switch to Gemini 3.5 Flash-Lite and retry.",
      bad: ar ? "\u0631\u0641\u0636 \u062C\u064A\u0645\u0646\u064A \u0635\u064A\u063A\u0629 \u0627\u0644\u0637\u0644\u0628 (400). \u062C\u0631\u0651\u0628 \u0646\u0645\u0648\u0630\u062C\u064B\u0627 \u0622\u062E\u0631 \u0623\u0648 \u0642\u0635\u0651\u0631 \u0627\u0644\u0646\u0635\u060C \u0648\u0625\u0646 \u062A\u0643\u0631\u0631 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F \u0642\u0644\u064A\u0644." : "Gemini rejected the request shape (400). Try another model or shorten the text.",
      retry: ar ? "\u062E\u062F\u0645\u0629 \u062C\u064A\u0645\u0646\u064A \u0645\u0634\u063A\u0648\u0644\u0629 \u0645\u0624\u0642\u062A\u064B\u0627 (\u062E\u0637\u0623 \u062E\u0627\u062F\u0645). \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F \u0642\u0644\u064A\u0644." : "Gemini is temporarily overloaded (server error). Retry shortly.",
      net: ar ? "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062C\u064A\u0645\u0646\u064A. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629." : "Could not reach Gemini. Check your connection and retry.",
      size: ar ? "\u062D\u062C\u0645 \u0627\u0644\u0637\u0644\u0628 \u0623\u0643\u0628\u0631 \u0645\u0645\u0627 \u064A\u0642\u0628\u0644\u0647 \u062C\u064A\u0645\u0646\u064A. \u0642\u0644\u0651\u0644 \u0646\u0637\u0627\u0642 \u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0623\u0648 \u0639\u062F\u062F \u0627\u0644\u0635\u0648\u0631 \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629." : "The request is larger than Gemini accepts. Reduce the page range or image count and retry.",
      nokey: ar ? "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0641\u062A\u0627\u062D Gemini \u0645\u062D\u0641\u0648\u0638. \u0627\u0641\u062A\u062D \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2190 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A\u060C \u0627\u0644\u0635\u0642 \u0645\u0641\u062A\u0627\u062D\u0643 \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0630\u0643\u0627\u0621\xBB. \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u064A\u0628\u0642\u0649 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0641\u0642\u0637." : "No Gemini key saved. Open Settings \u2192 AI, paste your key, then tap \u201CTest AI\u201D. The key stays on your device only."
    };
    const e = new AiError(gemCode(cls), (M[cls] || M.bad) + d);
    e.gemClass = cls;
    if (info) {
      e.status = info.status;
      e.gemInfo = info;
      if (info.retryMs) e.retryAfter = info.retryMs;
    }
    return e;
  }
  async function gemErrFromRes(res) {
    const info = await readGemErr(res);
    return mkGemErr(classifyGem(info), info);
  }
  const gemCool = /* @__PURE__ */ new Map();
  function gemCoolSet(key, cls, info) {
    const now = Date.now();
    if (cls === "dead") gemCool.set(key, now + 6 * 36e5);
    else if (cls === "daily") gemCool.set(key, now + 36e5);
    else if (cls === "rate") gemCool.set(key, now + Math.max(info && info.retryMs || 0, 6e3));
    else if (cls === "retry") gemCool.set(key, now + 5e3);
  }
  async function gemFetch(rawKeys, makeReq, opts = {}) {
    const keys = gemKeyList(rawKeys);
    if (!keys.length) throw aiFail("nokey");
    const signal = opts.signal;
    const rounds = opts.rounds || 3;
    let lastErr = null;
    for (let round = 0; round < rounds; round++) {
      const now = Date.now();
      const ready = keys.filter((k) => (gemCool.get(k) || 0) <= now);
      if (!ready.length) {
        const waits = keys.map((k) => (gemCool.get(k) || 0) - now);
        const waitMs = Math.min(...waits);
        if (waitMs > 0 && waitMs <= 12e4 && round < rounds - 1) {
          await new Promise((r) => setTimeout(r, Math.min(waitMs + 50, 3e4)));
          continue;
        }
        break;
      }
      for (const k of ready) {
        if (signal && signal.aborted) throw new DOMException("Aborted", "AbortError");
        let res;
        try {
          res = await makeReq(k);
        } catch (e) {
          if (e && e.name === "AbortError" && signal && signal.aborted) throw e;
          lastErr = mkGemErr("net", { msg: (e && e.name + ": " + e.message || "network error").slice(0, 160) });
          gemCoolSet(k, "retry", null);
          continue;
        }
        if (res.ok) {
          gemCool.delete(k);
          return res;
        }
        const info = await readGemErr(res);
        const cls = classifyGem(info);
        const err = mkGemErr(cls, info);
        lastErr = err;
        if (cls === "bad" || cls === "model" || cls === "size") throw err;
        gemCoolSet(k, cls, info);
      }
      if (round < rounds - 1) await new Promise((r) => setTimeout(r, 800 * (round + 1)));
    }
    throw lastErr || aiFail("http");
  }
  function gemParseErr(finish, block) {
    const ar = aiMsg(true, false);
    if (block) return new AiError("parse", ar ? `\u062D\u062C\u0628 \u062C\u064A\u0645\u0646\u064A \u0627\u0644\u0631\u062F (${block}). \u063A\u064A\u0651\u0631 \u0635\u064A\u0627\u063A\u0629 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0623\u0648 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.` : `Gemini blocked the reply (${block}). Rephrase the topic or switch model.`);
    if (finish === "MAX_TOKENS") return new AiError("parse", ar ? "\u062A\u0648\u0642\u0641 \u0631\u062F \u062C\u064A\u0645\u0646\u064A \u0639\u0646\u062F \u062D\u062F \u0627\u0644\u0637\u0648\u0644 \u0642\u0628\u0644 \u0623\u0646 \u064A\u0643\u062A\u0628 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 (\u0627\u0633\u062A\u0647\u0644\u0643 \u0627\u0644\u062A\u0641\u0643\u064A\u0631 \u0627\u0644\u0645\u064A\u0632\u0627\u0646\u064A\u0629). \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0623\u0648 \u0642\u0635\u0651\u0631 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0623\u0648 \u063A\u064A\u0651\u0631 \u0627\u0644\u0646\u0645\u0648\u0630\u062C." : "Gemini stopped at the length limit before writing content (thinking consumed the budget). Retry, shorten the topic, or switch model.");
    return new AiError("parse", ar ? `\u0631\u062C\u0639 \u0631\u062F \u062C\u064A\u0645\u0646\u064A \u0641\u0627\u0631\u063A\u064B\u0627${finish ? " (\u0633\u0628\u0628 \u0627\u0644\u0625\u0646\u0647\u0627\u0621: " + finish + ")" : ""}. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.` : `Gemini returned an empty reply${finish ? " (finish: " + finish + ")" : ""}. Retry.`);
  }
  async function callGemini(o) {
    var _a, _b, _c;
    let { apiKey, model, prompt, maxTokens = 12e3, signal, system = SYSTEM, json = false } = o;
    zolaiBefore("gemini-call", o);
    system = zolaiSystem(system, o);
    const keys = gemKeyList(apiKey);
    if (!keys.length) throw aiFail("nokey");
    const mid = normalizeGeminiModel(model);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mid)}:generateContent`;
    const cap = Math.max(maxTokens, 16384);
    const tc = thinkCfg(mid);
    const fullBody = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: cap, ...Object.keys(tc).length ? { thinkingConfig: tc } : {}, ...json || system === SYSTEM ? { responseMimeType: "application/json" } : {} } };
    const plainBody = { contents: [{ role: "user", parts: [{ text: system + "\n\n" + prompt }] }], generationConfig: { maxOutputTokens: cap, ...Object.keys(tc).length ? { thinkingConfig: tc } : {} } };
    const send = (body) => gemFetch(apiKey, (k) => fetch(url, { method: "POST", signal, headers: { "content-type": "application/json", "x-goog-api-key": k }, body: JSON.stringify(body) }), { signal });
    let res;
    try {
      res = await send(fullBody);
    } catch (e) {
      if (!(e && e.gemClass === "bad")) throw e;
      res = await send(plainBody);
    }
    const j = await res.json();
    const cand = ((_a = j.candidates) == null ? void 0 : _a[0]) || {};
    const parts = ((_b = cand.content) == null ? void 0 : _b.parts) || [];
    const text = parts.filter((p) => !p.thought).map((p) => p.text || "").join("");
    if (!text) throw gemParseErr(cand.finishReason || "", ((_c = j.promptFeedback) == null ? void 0 : _c.blockReason) || "");
    const out = zolaiValidate(text, o);
    zolaiAttribution("Gemini", o);
    return out;
  }
  const IMG_DEFAULT_MODEL = { imagen: GEMINI_MODELS.imagen, gemini: GEMINI_MODELS.image };
  async function callGeminiImage(opts) {
    const { apiKey, engine = "imagen", signal } = opts;
    if (!apiKey) throw aiFail("nokey");
    const keys = splitKeys(apiKey);
    if (!keys.length) throw aiFail("nokey");
    const plans = [{ engine, model: opts.model }];
    if (engine === "imagen") plans.push({ engine: "gemini", model: IMG_DEFAULT_MODEL.gemini });
    let lastErr = null;
    for (const plan of plans) {
      for (const k of keys) {
        try {
          return await callGeminiImageOnce({ ...opts, ...plan, apiKey: k });
        } catch (e) {
          if (e && e.name === "AbortError") throw e;
          lastErr = e;
          if (e && e.code === "parse") break;
        }
      }
      if (lastErr && lastErr.code === "parse") break;
    }
    if (lastErr && keys.length > 1 && !/keys? tried/.test(lastErr.message)) lastErr.message += ` (${keys.length} keys tried)`;
    throw lastErr || new AiError("http", "image generation failed");
  }
  async function callGeminiImageOnce(o) {
    var _a, _b, _c, _d;
    const { apiKey, engine = "imagen", model, aspect = "1:1", size = "2K", signal } = o;
    let prompt = o.prompt;
    zolaiBefore("gemini-image", o);
    prompt = zolaiSystem("", o) + "\n\n" + prompt;
    if (!apiKey) throw aiFail("nokey");
    const key = String(apiKey).replace(/[^\x21-\x7E]/g, "");
    const mdl = model && model.trim() || IMG_DEFAULT_MODEL[engine];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mdl)}:${engine === "imagen" ? "predict" : "generateContent"}`;
    const body = engine === "imagen" ? { instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio: aspect, sampleImageSize: size, personGeneration: "allow_adult" } } : { contents: [{ role: "user", parts: [{ text: `${prompt}

Aspect ratio: ${aspect}.` }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"] } };
    let res;
    try {
      res = await fetch(url, { method: "POST", signal, headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body) });
    } catch (e) {
      if (e.name === "AbortError") throw e;
      throw aiFail("network", (e && e.name + ": " + e.message || "").slice(0, 160));
    }
    if (!res.ok) throw await httpError(res);
    const j = await res.json();
    let b64 = null, mime = "image/png";
    if (engine === "imagen") {
      const p = (j.predictions || [])[0] || {};
      b64 = p.bytesBase64Encoded || null;
      mime = p.mimeType || mime;
    } else {
      for (const part of ((_c = (_b = (_a = j.candidates) == null ? void 0 : _a[0]) == null ? void 0 : _b.content) == null ? void 0 : _c.parts) || []) {
        const d = part.inlineData || part.inline_data;
        if (d && d.data) {
          b64 = d.data;
          mime = d.mimeType || d.mime_type || mime;
          break;
        }
      }
    }
    if (!b64) throw new AiError("parse", ((_d = j.promptFeedback) == null ? void 0 : _d.blockReason) || "no image returned");
    try {
      ZG() && ZG().validateMedia({ mimeType: mime, base64Length: String(b64).length }, { kind: "image" });
    } catch (e) {
      throw new AiError("parse", "Zolai rejected unsafe/oversized AI image");
    }
    zolaiAttribution("Gemini", o);
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Blob([u8], { type: mime });
  }
  Object.defineProperty(exports, "callGeminiImage", { enumerable: true, get: () => callGeminiImage });
  const SVG_SIZE = { "1:1": [1e3, 1e3], "16:9": [1600, 900], "9:16": [900, 1600], "4:3": [1200, 900], "3:4": [900, 1200] };
  const SVG_SYSTEM = [
    "You are a professional medical illustrator drawing a textbook-quality labelled diagram as a single SVG.",
    'OUTPUT: ONE complete SVG document only, no markdown fences, no commentary. Root: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 W H"> with the W and H you are given. Max about 16000 characters.',
    'LAYOUT (strict): keep the whole drawing inside the centre 50% of the width. Reserve the left 25% and right 25% as two LABEL COLUMNS. Left column labels use text-anchor="end" at x = 0.24*W; right column labels use text-anchor="start" at x = 0.76*W. Give every label its own y, at least 0.06*H apart, ordered top to bottom so leader lines never cross each other. A leader line is a thin <line> or <polyline> from the label edge (x = 0.25*W or 0.75*W) to a small dot ON the part it names. Leader lines must never pass through any text and no label may sit on top of the drawing.',
    'LANGUAGE: write every label and the title in the SAME single language as the request (if the request is Arabic, Arabic only; add the English term in parentheses only if the request asks for it). For Arabic use direction="rtl" and unicode-bidi="plaintext". One label per part, short (1-3 words). Title centred at the top, font-size 0.04*W.',
    "STYLE: light neutral background <rect>; flat, distinct colours per structure with a darker outline of the same hue (stroke-width about 0.004*W); use gradients sparingly; shapes should follow the standard textbook view of the structure and be anatomically recognisable and correctly proportioned (draw real contours with <path> curves, not just ellipses and rectangles); separate regions (such as chambers or layers) must be visibly different colours; blue for deoxygenated and red for oxygenated blood where relevant.",
    'TEXT: font-family="sans-serif", font-size between 0.022*W and 0.03*W, fill dark (#1b1b2f).',
    "FORBIDDEN: <script>, <foreignObject>, external images, links, fonts, filters that need external files."
  ].join(" ");
  function sanitizeSvg(raw) {
    let t = String(raw || "").replace(/```(?:svg|xml)?/gi, "");
    const a = t.search(/<svg[\s>]/i), b = t.lastIndexOf("</svg>");
    if (a < 0 || b < 0) throw new AiError("parse", "no SVG in the reply");
    t = t.slice(a, b + 6).replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "").replace(/<(image|iframe|embed|object|animate|animateTransform|set|use)\b[^>]*>/gi, "").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "").replace(/\s(?:xlink:)?href\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, "").replace(/javascript:/gi, "").replace(/@import[^;]*;/gi, "");
    if (!/xmlns=/.test(t.slice(0, 300))) t = t.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    t = t.replace(/<svg\b[^>]*>/i, (m) => m + "<style>text{paint-order:stroke fill;stroke:#ffffff;stroke-width:7px;stroke-linejoin:round}</style>");
    const doc = new DOMParser().parseFromString(t, "image/svg+xml");
    if (doc.querySelector("parsererror") || !doc.documentElement || doc.documentElement.nodeName.toLowerCase() !== "svg") throw new AiError("parse", "the SVG is not valid");
    return t;
  }
  async function callGeminiSvg({ apiKey, prompt, aspect = "1:1", model, signal }) {
    const keys = splitKeys(apiKey);
    if (!keys.length) throw aiFail("nokey");
    const [W, H] = SVG_SIZE[aspect] || SVG_SIZE["1:1"];
    const models = [...new Set([model || GEMINI_MODELS.fallbackText[0], getModel("gemini"), ...PROVIDERS.gemini.models.slice(0, 3).map((m) => m.id)].filter(Boolean))];
    const ask = `Canvas: W=${W}, H=${H}.
Draw this: ${prompt}`;
    let lastErr = null;
    for (const mdl of models) {
      for (const k of keys) {
        try {
          return sanitizeSvg(await callGemini({ apiKey: k, model: mdl, prompt: ask, system: SVG_SYSTEM, maxTokens: 12e3, signal, zolai: { task: "svg-diagram", module: "ai-generate", allowSvg: true, maxOutputChars: 2e5 } }));
        } catch (e) {
          if (e && e.name === "AbortError") throw e;
          lastErr = e;
        }
      }
    }
    throw lastErr || new AiError("http", "drawing failed");
  }
  Object.defineProperty(exports, "callGeminiSvg", { enumerable: true, get: () => callGeminiSvg });
  Object.defineProperty(exports, "SVG_SIZE", { enumerable: true, get: () => SVG_SIZE });
  async function listImageModels(apiKey) {
    if (!apiKey) throw aiFail("nokey");
    let res = null, lastErr = null;
    for (const k of splitKeys(apiKey)) {
      res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": String(k).replace(/[^\x21-\x7E]/g, "") } });
      if (res.ok) break;
      lastErr = await httpError(res);
      res = null;
    }
    if (!res) throw lastErr || new AiError("nokey", "API key missing");
    const j = await res.json();
    return (j.models || []).filter((m) => /image|imagen/i.test(m.name || "") && (m.supportedGenerationMethods || []).some((x) => x === "predict" || x === "generateContent")).map((m) => String(m.name).replace(/^models\//, ""));
  }
  Object.defineProperty(exports, "listImageModels", { enumerable: true, get: () => listImageModels });
  const GEMINI_NOTE = {
    ar: "\u062D\u062F \u062C\u064A\u0645\u0646\u064A \u0627\u0644\u0645\u062C\u0627\u0646\u064A \u0644\u0643\u0644 \u0645\u0634\u0631\u0648\u0639 \u0648\u0644\u0643\u0644 \u0646\u0645\u0648\u0630\u062C: 20 \u0637\u0644\u0628\u0627\u064B \u064A\u0648\u0645\u064A\u0627\u064B\u060C \u0648500 \u0637\u0644\u0628 \u064A\u0648\u0645\u064A\u0627\u064B \u0644\u0646\u0645\u0648\u0630\u062C Gemini 3.5 Flash-Lite\u060C \u06485 \u0637\u0644\u0628\u0627\u062A \u0641\u064A \u0627\u0644\u062F\u0642\u064A\u0642\u0629. \u064A\u062A\u062C\u062F\u062F \u064A\u0648\u0645\u064A\u0627\u064B \u0639\u0646\u062F \u0645\u0646\u062A\u0635\u0641 \u0627\u0644\u0644\u064A\u0644 \u0628\u062A\u0648\u0642\u064A\u062A \u0644\u0648\u0633 \u0623\u0646\u062C\u0644\u0648\u0633. \u0644\u0632\u064A\u0627\u062F\u0629 \u0627\u0644\u0637\u0644\u0628\u0627\u062A \u0623\u0646\u0634\u0626 5 \u0645\u0634\u0627\u0631\u064A\u0639 \u0641\u064A Google AI Studio \u0648\u0623\u0646\u0634\u0626 \u0645\u0641\u062A\u0627\u062D\u0627\u064B \u0644\u0643\u0644 \u0645\u0634\u0631\u0648\u0639\u060C \u0648\u0627\u0641\u0635\u0644 \u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0628\u0641\u0627\u0635\u0644\u0629 \u0623\u0648 \u0628\u0633\u0637\u0631 \u062C\u062F\u064A\u062F. \u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0634\u0631\u0648\u0639 \u0627\u0644\u0648\u0627\u062D\u062F \u062A\u0634\u062A\u0631\u0643 \u0641\u064A \u0627\u0644\u062D\u0635\u0629 \u0646\u0641\u0633\u0647\u0627.",
    en: "Free Gemini limit per project and per model: 20 requests a day, 500 a day for Gemini 3.5 Flash-Lite, and 5 a minute. It resets daily at midnight Los Angeles time. For more requests, create 5 projects in Google AI Studio and one key per project, then separate the keys with commas or new lines. Keys inside the same project share the same quota."
  };
  Object.defineProperty(exports, "GEMINI_NOTE", { enumerable: true, get: () => GEMINI_NOTE });
  const splitKeys = (s) => [...new Set(String(s || "").split(/[\s,;،]+/).map((k) => k.trim()).filter(Boolean))];
  const notifyUser = (msg, kind = "") => {
    try {
      window.dispatchEvent(new CustomEvent("apex:notify", { detail: { msg, kind } }));
    } catch (e) {
    }
  };
  window.addEventListener("apex:notify", (e) => {
    try {
      __r("js/components/ui.js").toast(e.detail.msg, e.detail.kind || "");
    } catch (err) {
    }
  });
  const keyIdOf = (k) => {
    let h = 0;
    for (let j = 0; j < k.length; j++) h = Math.imul(h, 31) + k.charCodeAt(j) | 0;
    return (h >>> 0).toString(36) + k.length;
  };
  function rlRefund(p) {
    try {
      const d = rlDayCount(p);
      if (d.count > 0) localStorage.setItem("apex_rl_" + p, JSON.stringify({ day: d.today, count: d.count - 1 }));
    } catch (e) {
    }
  }
  const normalizeGeminiModel = (m) => {
    const s = String(m || "").replace(/\(.*?\)/g, "").trim().toLowerCase();
    if (!s) return GEMINI_MODELS.defaultText;
    const find = (re) => {
      const hit = GEMINI_MODELS.text.find((x) => re.test(x.id));
      return hit ? hit.id : GEMINI_MODELS.defaultText;
    };
    if (/hydrogen|هيدروجين/.test(s)) return GEMINI_MODELS.fallbackText[0];
    if (/argon|أرجون|ارجون/.test(s)) return find(/argon/);
    if (/3\.5.*lite|lite.*3\.5/.test(s)) return find(/3\.5.*lite/);
    if (/3\.1.*lite|lite.*3\.1/.test(s)) return find(/3\.1.*lite/);
    if (/3\.8/.test(s) && /flash|فلاش/.test(s)) return find(/3\.8/);
    if (/2\.5/.test(s) && /flash|فلاش/.test(s)) return GEMINI_MODELS.fallbackText[0];
    return s.replace(/^models\//, "").replace(/\s+/g, "-");
  };
  const aiMsg = (ar, en) => __r("js/services/i18n.js").getLang() === "ar" ? ar : en;
  const imgParts = (images) => (Array.isArray(images) ? images : []).map((b) => ({ inlineData: { mimeType: "image/jpeg", data: b } }));
  async function callGeminiStream(o) {
    var _a, _b, _c, _d, _e, _f;
    let { apiKey, model, prompt, maxTokens = 12e3, signal, system = SYSTEM, onText, simple = false, images = [], meta = null, json = false } = o;
    zolaiBefore("gemini-stream", o);
    system = zolaiSystem(system, o);
    onText = ZG() ? ZG().safeOnText(onText, { maxChars: Math.min(6e5, Math.max(2e5, maxTokens * 8)) }) : onText;
    if (signal && signal.aborted) throw new DOMException("Aborted", "AbortError");
    const ctl = new AbortController();
    const link = () => ctl.abort();
    if (signal) signal.addEventListener("abort", link, { once: true });
    const modelId = normalizeGeminiModel(model);
    let webOn = false;
    try {
      webOn = localStorage.getItem("apex_ai_web") === "1";
    } catch (e) {
    }
    const srcs = [];
    let idle = 0;
    let idleHit = false;
    let gotHeaders = false;
    let text = "";
    let finish = "";
    let broken = false;
    let block = "";
    const kick = () => {
      clearTimeout(idle);
      idle = setTimeout(() => {
        idleHit = true;
        ctl.abort();
      }, gotHeaders ? 12e4 : 9e4);
    };
    const netErr = (msg) => {
      const err = new AiError("network", msg);
      err.noResponse = !gotHeaders;
      return err;
    };
    try {
      kick();
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse`;
      const fullBody = (withThinking) => ({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }, ...imgParts(images)] }],
        generationConfig: { maxOutputTokens: Math.max(maxTokens, 16384), ...withThinking && Object.keys(thinkCfg(modelId)).length ? { thinkingConfig: thinkCfg(modelId) } : {}, ...json || system === SYSTEM ? { responseMimeType: "application/json" } : {} }
      });
      const simpleCap = Math.min(Math.max(maxTokens, 16384), /gemini-(?:2\.5|[3-9])/.test(modelId) ? 65536 : 32768);
      const simpleBody = (wt) => ({ contents: [{ role: "user", parts: [{ text: system + "\n\n" + prompt }, ...imgParts(images)] }], generationConfig: { maxOutputTokens: simpleCap, ...wt && Object.keys(thinkCfg(modelId)).length ? { thinkingConfig: thinkCfg(modelId) } : {} } });
      const withTools = (b, on) => {
        if (on) {
          b.tools = [{ google_search: {} }];
          if (b.generationConfig) delete b.generationConfig.responseMimeType;
        }
        return b;
      };
      const send = (withThinking, useWeb = webOn) => fetch(url, {
        method: "POST",
        signal: ctl.signal,
        headers: { "content-type": "application/json", "x-goog-api-key": gemCleanKey(apiKey) },
        body: JSON.stringify(withTools(simple ? simpleBody(withThinking) : fullBody(withThinking), useWeb))
      });
      let res = await send(true);
      if (!res.ok && webOn) {
        const eW = await readGemErr(res.clone());
        if (res.status === 400 && /tool|search|ground|google/i.test(eW.msg)) {
          webOn = false;
          res = await send(true, false);
        }
      }
      gotHeaders = true;
      kick();
      if (!res.ok) {
        const err = await gemErrFromRes(res);
        if (err.gemClass !== "bad" || !/think|unknown|invalid/i.test(err.message)) throw err;
        res = await send(false);
        gotHeaders = true;
        kick();
        if (!res.ok) throw await gemErrFromRes(res);
      }
      if (!res.body || !res.body.getReader) {
        const all = await res.text();
        if (all.length > 2 * 1024 * 1024) throw new AiError("parse", "Zolai rejected oversized Gemini stream");
        for (const ln of all.split("\n")) {
          const l = ln.trim();
          if (!l.startsWith("data:")) continue;
          try {
            const j = JSON.parse(l.slice(5));
            if ((_b = (_a = j.candidates) == null ? void 0 : _a[0]) == null ? void 0 : _b.finishReason) finish = j.candidates[0].finishReason;
            if ((_c = j.promptFeedback) == null ? void 0 : _c.blockReason) block = j.promptFeedback.blockReason;
            for (const p of ((_f = (_e = (_d = j.candidates) == null ? void 0 : _d[0]) == null ? void 0 : _e.content) == null ? void 0 : _f.parts) || []) if (!p.thought && p.text) text += p.text;
          } catch (e) {
          }
        }
        text = zolaiValidate(text, o);
        if (onText) onText(text);
        if (!text.trim()) throw gemParseErr(finish, block);
        zolaiAttribution("Gemini", o);
        return text;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      if (onText) onText("");
      const eat = (line) => {
        var _a2, _b2, _c2, _d2, _e2, _f2, _g, _h, _i;
        if (!line.startsWith("data:")) return;
        let j;
        try {
          j = JSON.parse(line.slice(5));
        } catch (e) {
          return;
        }
        if ((_b2 = (_a2 = j.candidates) == null ? void 0 : _a2[0]) == null ? void 0 : _b2.finishReason) finish = j.candidates[0].finishReason;
        if ((_c2 = j.promptFeedback) == null ? void 0 : _c2.blockReason) block = j.promptFeedback.blockReason;
        for (const p of ((_f2 = (_e2 = (_d2 = j.candidates) == null ? void 0 : _d2[0]) == null ? void 0 : _e2.content) == null ? void 0 : _f2.parts) || []) if (!p.thought && p.text) text += p.text;
        if (text.length > 6e5) throw new AiError("parse", "Zolai rejected oversized Gemini stream");
        for (const gc of ((_i = (_h = (_g = j.candidates) == null ? void 0 : _g[0]) == null ? void 0 : _h.groundingMetadata) == null ? void 0 : _i.groundingChunks) || []) {
          const w = gc && gc.web;
          const uri = w && ZG() ? ZG().safeUrl(w.uri, "href") : w && w.uri;
          if (uri && /^https:\/\//i.test(uri) && !srcs.some((x) => x.uri === uri)) srcs.push({ uri, title: String(w.title || w.domain || uri).replace(/[<>"]/g, "").slice(0, 240) });
        }
        if (onText) onText(text);
      };
      for (; ; ) {
        const { done, value } = await reader.read();
        kick();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          eat(line);
        }
      }
      buf += dec.decode();
      for (const ln of buf.split("\n")) eat(ln.trim());
      buf = "";
    } catch (e) {
      const userStop = !!(signal && signal.aborted);
      if (!userStop && !(e instanceof AiError) && gotHeaders && text.trim().length > 300) {
        broken = !finish;
      } else {
        if (idleHit) throw netErr("timeout");
        if (e instanceof AiError) throw e;
        if (userStop) throw e;
        if (e && e.name === "AbortError") throw e;
        throw netErr((e && e.name + ": " + e.message || "network error").slice(0, 160));
      }
    } finally {
      clearTimeout(idle);
      if (signal) signal.removeEventListener("abort", link);
    }
    if (!text.trim()) throw gemParseErr(finish, block);
    text = zolaiValidate(text, o);
    if (srcs.length) text = text.replace(/\s+$/, "") + "\n\n\u0627\u0644\u0645\u0635\u0627\u062F\u0631 / Sources:\n" + srcs.slice(0, 6).map((x, i) => i + 1 + ". " + x.title + " \u2014 " + x.uri).join("\n");
    zolaiAttribution("Gemini", { ...o, sourceRefs: [...o.sourceRefs || [], ...srcs.map((x, i) => ({ id: "WEB" + (i + 1), title: x.title, url: x.uri }))] });
    if (meta) {
      meta.set = true;
      meta.finish = finish;
      meta.broken = broken;
    }
    if (broken && !meta) notifyUser(aiMsg("\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0642\u0628\u0644 \u0627\u0643\u062A\u0645\u0627\u0644 \u0627\u0644\u0631\u062F\u061B \u0647\u0630\u0627 \u0645\u0627 \u0648\u0635\u0644 \u0645\u0646\u0647.", "The connection dropped before the reply was complete; this is what arrived."), "err");
    if (finish === "MAX_TOKENS") notifyUser(aiMsg("\u0627\u0644\u0631\u062F \u062A\u0648\u0642\u0641 \u0639\u0646\u062F \u062D\u062F \u0627\u0644\u0637\u0648\u0644. \u0627\u0637\u0644\u0628 \xAB\u0623\u0643\u0645\u0644\xBB \u0644\u0644\u0645\u062A\u0627\u0628\u0639\u0629.", 'The reply hit the length limit. Ask "continue" to get the rest.'), "err");
    return text;
  }
  const interactionText = (j) => {
    const out = [];
    for (const st of Array.isArray(j && j.steps) ? j.steps : []) {
      if (st && st.type === "model_output") {
        for (const c of st.content || []) if (c && typeof c.text === "string" && !c.thought) out.push(c.text);
      }
    }
    if (!out.length && j && typeof j.output_text === "string") out.push(j.output_text);
    return out.join("");
  };
  async function callGeminiInteractions(o) {
    var _a;
    let { apiKey, model, prompt, maxTokens = 12e3, signal, system = SYSTEM, onText, timeoutMs = 12e4 } = o;
    zolaiBefore("gemini-interactions", o);
    system = zolaiSystem(system, o);
    onText = ZG() ? ZG().safeOnText(onText, { maxChars: Math.min(6e5, Math.max(2e5, maxTokens * 8)) }) : onText;
    if (signal && signal.aborted) throw new DOMException("Aborted", "AbortError");
    const ctl = new AbortController();
    let timedOut = false;
    const link = () => ctl.abort();
    if (signal) signal.addEventListener("abort", link, { once: true });
    const tm = setTimeout(() => {
      timedOut = true;
      ctl.abort();
    }, timeoutMs);
    try {
      let res;
      try {
        res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
          method: "POST",
          signal: ctl.signal,
          headers: { "content-type": "application/json", "x-goog-api-key": String(apiKey).replace(/[^\x21-\x7E]/g, "") },
          body: JSON.stringify({ model: normalizeGeminiModel(model), system_instruction: system, input: prompt, generation_config: { max_output_tokens: Math.max(maxTokens, 16384) } })
        });
      } catch (e) {
        if (timedOut) throw new AiError("network", "timeout");
        if (signal && signal.aborted) throw e;
        throw aiFail("network", (e && e.name + ": " + e.message || "").slice(0, 160));
      }
      if (!res.ok) throw await gemErrFromRes(res);
      const j = await res.json().catch(() => ({}));
      const text = interactionText(j);
      if (!text.trim()) throw gemParseErr("", ((_a = j.promptFeedback) == null ? void 0 : _a.blockReason) || "");
      const out = zolaiValidate(text, o);
      if (onText) onText(out);
      zolaiAttribution("Gemini", o);
      return out;
    } finally {
      clearTimeout(tm);
      if (signal) signal.removeEventListener("abort", link);
    }
  }
  async function callGeminiPool(o) {
    const { apiKey, model, prompt, maxTokens = 12e3, signal, system = SYSTEM, onText, onStatus, images = [], keyIndex = null, cont = false, json = false } = o;
    const keys = splitKeys(apiKey || getKey("gemini"));
    if (!keys.length) throw aiFail("nokey");
    Object.assign(RL.gemini, geminiLimitsFor(model));
    const ar = aiMsg(true, false);
    const mid = normalizeGeminiModel(model);
    const rpd = geminiRpd(mid);
    const ck = (k) => "gemini#" + k + "|" + mid;
    const keyId = (k) => {
      let h = 0;
      for (let j = 0; j < k.length; j++) h = Math.imul(h, 31) + k.charCodeAt(j) | 0;
      return (h >>> 0).toString(36) + k.length;
    };
    const ranked = keys.map((k, i) => ({ i, k, id: keyId(k), left: rpd - rlDayCount(ck(keyId(k))).count })).sort((x, y) => y.left - x.left || x.i - y.i);
    const turn = keyIndex != null && keys.length > 1 ? ranked.find((x) => x.i === keyIndex % keys.length) : null;
    let pick = turn || ranked[0];
    const keyOrder = [pick, ...ranked.filter((x) => x !== pick)];
    let lastKeyErr = null;
    for (const _pk of keyOrder) {
      pick = _pk;
      try {
        if (onStatus) onStatus(aiMsg("\u062C\u0627\u0631\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062C\u064A\u0645\u0646\u064A...", "Connecting to Gemini..."));
        const q = rlQueues[ck(pick.id)];
        if (onStatus && q && (Date.now() - q.last < RL.gemini.gap || q.times.filter((t) => Date.now() - t < 6e4).length >= RL.gemini.rpm)) onStatus(aiMsg("\u0627\u0646\u062A\u0638\u0627\u0631 \u062F\u0648\u0631\u0629 \u0627\u0644\u062F\u0642\u064A\u0642\u0629 (5 \u0637\u0644\u0628\u0627\u062A \u0641\u064A \u0627\u0644\u062F\u0642\u064A\u0642\u0629 \u0644\u0643\u0644 \u0645\u0641\u062A\u0627\u062D)...", "Waiting for the minute window (5 requests/min per key)..."));
        await rlReserve(ck(pick.id), signal);
        if (onStatus) onStatus(aiMsg("\u062C\u0627\u0631\u064A \u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0631\u062F...", "Writing the reply..."));
        let text;
        let lastErr;
        let usedModel = null;
        let genErr = null;
        const refundIfNoReply = (e) => {
          if (e && e.code === "network" && e.noResponse) rlRefund(ck(pick.id));
        };
        const wanted = normalizeGeminiModel(model);
        const modelsToTry = [.../* @__PURE__ */ new Set([wanted, ...GEMINI_MODELS.fallbackText])];
        for (let mi = 0; mi < modelsToTry.length && usedModel === null; mi++) {
          const mdl = modelsToTry[mi];
          if (mi > 0 && onStatus) onStatus(aiMsg(`\u0644\u0645 \u064A\u0633\u062A\u062C\u0628 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0627\u0644\u0633\u0627\u0628\u0642\u060C \u0623\u062C\u0631\u0651\u0628 ${mdl}...`, `Previous model failed, trying ${mdl}...`));
          try {
            const meta = {};
            const viaGenerate = async () => {
              try {
                return await callGeminiStream({ apiKey: pick.k, model: mdl, prompt, maxTokens, signal, system, onText, simple: true, images, meta, json, zolai: o.zolai, sourceRefs: o.sourceRefs });
              } catch (e) {
                refundIfNoReply(e);
                if (!(e && (e.gemClass === "bad" || e.code === "parse" || e.code === "http" && e.status === 400))) throw e;
                if (onStatus) onStatus(aiMsg("\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0627\u0644\u0635\u064A\u063A\u0629 \u0627\u0644\u0643\u0627\u0645\u0644\u0629...", "Retrying with the full request..."));
                await rlReserve(ck(pick.id), signal);
                try {
                  return await callGeminiStream({ apiKey: pick.k, model: mdl, prompt, maxTokens, signal, system, onText, images, meta, json, zolai: o.zolai, sourceRefs: o.sourceRefs });
                } catch (e2) {
                  refundIfNoReply(e2);
                  throw e2;
                }
              }
            };
            try {
              text = await viaGenerate();
            } catch (e) {
              genErr = e;
              throw e;
            }
            if (cont === "split" && meta.set && (meta.finish === "MAX_TOKENS" || meta.finish === "" || meta.finish === "OTHER") && text) {
              const ce = new AiError("cut", "reply cut (" + (meta.finish || "no finish reason") + ")");
              ce.partial = text;
              throw ce;
            }
            if (cont && cont !== "split" && meta.set && (meta.finish === "MAX_TOKENS" || meta.finish === "" || meta.finish === "OTHER") && text) {
              if (onStatus) onStatus(aiMsg("\u0627\u0644\u0631\u062F \u0627\u0646\u0642\u0637\u0639\u060C \u0623\u0643\u0645\u0644\u0647...", "The reply was cut, continuing..."));
              let got = false;
              let contErr = "";
              const altModel = modelsToTry.find((x) => x !== mdl) || mdl;
              const altKey = ranked.find((x) => x.k !== pick.k) || pick;
              const tries = [{ k: pick, m: mdl }, { k: altKey, m: mdl }, { k: pick, m: altModel }, { k: altKey, m: altModel }];
              for (let attempt = 0; attempt < tries.length && !got; attempt++) {
                const tr = tries[attempt];
                if (attempt > 0) await new Promise((r) => setTimeout(r, 4e3 * attempt));
                try {
                  await rlReserve("gemini#" + keyId(tr.k.k) + "|" + normalizeGeminiModel(tr.m), signal);
                  const more = await callGeminiStream({ apiKey: tr.k.k, model: tr.m, prompt: prompt + '\n\nYOUR ANSWER SO FAR (it was cut off). Continue it exactly from where it stopped. Do not repeat anything already written and do not start over:\n"""\n' + text.slice(-5e3) + '\n"""', maxTokens, signal, system, simple: true, images: [], zolai: o.zolai, sourceRefs: o.sourceRefs });
                  text = text + more;
                  got = true;
                } catch (e) {
                  if (e && e.name === "AbortError") throw e;
                  contErr = String(e && (e.status ? "HTTP " + e.status + " " : "") + (e.message || e.code) || "").slice(0, 120);
                  console.warn("continue failed", e);
                }
              }
              if (!got) text += "\n\n" + aiMsg("(\u0627\u0644\u0631\u062F \u0627\u0646\u0642\u0637\u0639 \u0647\u0646\u0627. \u0627\u0636\u063A\u0637 \xAB\u0627\u0633\u0623\u0644\xBB \u0644\u0625\u0643\u0645\u0627\u0644\u0647." + (contErr ? " \u0627\u0644\u0633\u0628\u0628: " + contErr : "") + ")", "(The reply was cut here. Press Ask to get the rest." + (contErr ? " Reason: " + contErr : "") + ")");
            }
            if (meta.broken && !cont) notifyUser(aiMsg("\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0642\u0628\u0644 \u0627\u0643\u062A\u0645\u0627\u0644 \u0627\u0644\u0631\u062F\u061B \u0647\u0630\u0627 \u0645\u0627 \u0648\u0635\u0644 \u0645\u0646\u0647. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0644\u0644\u0628\u0627\u0642\u064A.", "The connection dropped before the reply was complete; this is what arrived. Try again for the rest."), "err");
            usedModel = mdl;
          } catch (e) {
            lastErr = e;
            console.warn("Gemini model failed:", mdl, e && e.message);
            if (e && (e.name === "AbortError" || e.code === "nokey" || e.code === "cut" || e.zolai || e.local)) throw e;
            if (e && (e.gemClass === "dead" || e.gemClass === "daily" || e.gemClass === "rate" || e.code === "auth")) break;
            if (signal && signal.aborted) throw e;
          }
        }
        if (usedModel === null && genErr && ["bad", "model"].includes(genErr.gemClass || "")) {
          const found = await discoverGeminiModel(pick.k);
          if (found && !modelsToTry.includes(found)) {
            if (onStatus) onStatus(aiMsg(`\u0627\u0644\u0646\u0645\u0648\u0630\u062C \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0644\u0645\u0641\u062A\u0627\u062D\u0643\u060C \u0648\u062C\u062F\u062A ${found} \u0648\u0623\u062C\u0631\u0651\u0628\u0647...`, `Model unavailable for your key; trying discovered ${found}...`));
            try {
              text = await callGeminiStream({ apiKey: pick.k, model: found, prompt, maxTokens, signal, system, onText, simple: true, images, json, zolai: o.zolai, sourceRefs: o.sourceRefs });
              usedModel = found;
              setModel(found, "gemini");
            } catch (e2) {
              if (e2 && e2.name === "AbortError") throw e2;
              lastErr = e2;
            }
          }
        }
        if (usedModel === null && genErr && !(images && images.length) && (["bad", "model", "parse"].includes(genErr.gemClass || "") || ["http", "parse"].includes(genErr.code))) {
          if (onStatus) onStatus(aiMsg("\u0623\u062C\u0631\u0651\u0628 \u0648\u0627\u062C\u0647\u0629 Interactions \u0643\u0645\u0644\u0627\u0630 \u0623\u062E\u064A\u0631...", "Trying the Interactions API as a last fallback..."));
          try {
            text = await callGeminiInteractions({ apiKey: pick.k, model: wanted, prompt, maxTokens, signal, system, onText, zolai: o.zolai, sourceRefs: o.sourceRefs });
            usedModel = wanted;
          } catch (e2) {
            if (e2 && e2.name === "AbortError") throw e2;
            lastErr = e2 && e2.code === "parse" ? genErr : e2;
          }
        }
        if (usedModel === null) {
          lastKeyErr = lastErr;
          if (lastErr && (lastErr.code === "auth" || lastErr.code === "rate" || ["dead", "daily", "rate"].includes(lastErr.gemClass || "")) && keyOrder.length > 1) {
            if (onStatus) onStatus(aiMsg("\u0647\u0630\u0627 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0644\u0645 \u064A\u0639\u0645\u0644\u060C \u0623\u062C\u0631\u0651\u0628 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u062A\u0627\u0644\u064A...", "That key failed, trying the next key..."));
            continue;
          }
          throw lastErr || aiFail("http");
        }
        if (usedModel !== wanted) notifyUser(aiMsg(`\u0627\u0644\u0646\u0645\u0648\u0630\u062C ${wanted} \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0627\u0644\u0622\u0646\u060C \u0627\u0633\u062A\u064F\u062E\u062F\u0645 ${usedModel}.`, `${wanted} is unavailable right now; used ${usedModel}.`));
        const left = Math.max(0, rpd - rlDayCount(ck(pick.id)).count);
        const label = keys.length > 1 ? ar ? ` ${pick.i + 1} \u0645\u0646 ${keys.length}` : ` ${pick.i + 1} of ${keys.length}` : "";
        notifyUser(ar ? `\u0645\u0641\u062A\u0627\u062D \u062C\u064A\u0645\u0646\u064A${label}: \u0628\u0627\u0642\u064A ${left} \u0645\u0646 ${rpd} \u0637\u0644\u0628\u0627\u064B \u0627\u0644\u064A\u0648\u0645. \u064A\u062A\u062C\u062F\u062F \u064A\u0648\u0645\u064A\u0627\u064B.` : `Gemini key${label}: ${left} of ${rpd} requests left today. Resets daily.`, "ok");
        return text;
      } catch (e) {
        if (e && e.name === "AbortError") throw e;
        lastKeyErr = e;
        if (!(e && (e.code === "auth" || e.code === "rate" || ["dead", "daily", "rate"].includes(e.gemClass || "")))) throw e;
      }
    }
    throw lastKeyErr || aiFail("http");
  }
  async function discoverGeminiModel(apiKey) {
    const key = gemKeyList(apiKey || getKey("gemini"))[0];
    if (!key) return null;
    try {
      const ctl = new AbortController();
      const tm = setTimeout(() => ctl.abort(), 2e4);
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key }, signal: ctl.signal });
      clearTimeout(tm);
      if (!res.ok) return null;
      const j = await res.json().catch(() => ({}));
      const ids = (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => String(m.name || "").replace(/^models\//, "")).filter((id) => /gemini/i.test(id) && /flash/i.test(id) && !/tts|image|live|embedding|argon|pro/i.test(id));
      ids.sort((a, b) => /lite/i.test(b) - /lite/i.test(a) || b.localeCompare(a));
      return ids[0] || null;
    } catch (e) {
      return null;
    }
  }
  async function geminiPing({ apiKey, model } = {}) {
    var _a, _b, _c, _d, _e, _f;
    const keys = gemKeyList(apiKey || getKey("gemini"));
    const ar = aiMsg(true, false);
    if (!keys.length) return { ok: false, ms: 0, text: aiFailureText("nokey") };
    const id = normalizeGeminiModel(model || getModel("gemini"));
    const t0 = Date.now();
    const tc = thinkCfg(id);
    const body = { contents: [{ role: "user", parts: [{ text: "Reply with exactly: OK" }] }], generationConfig: { maxOutputTokens: 256, ...Object.keys(tc).length ? { thinkingConfig: tc } : {} } };
    try {
      const res = await gemFetch(keys.join(","), (k) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(id)}:generateContent`, { method: "POST", signal: AbortSignal.timeout ? AbortSignal.timeout(3e4) : void 0, headers: { "content-type": "application/json", "x-goog-api-key": k }, body: JSON.stringify(body) }), { rounds: 1 });
      const j = await res.json().catch(() => ({}));
      const text = (((_c = (_b = (_a = j.candidates) == null ? void 0 : _a[0]) == null ? void 0 : _b.content) == null ? void 0 : _c.parts) || []).filter((p) => !p.thought).map((p) => p.text || "").join("").trim();
      if (text) clearKeyDead("gemini");
      return { ok: !!text, ms: Date.now() - t0, text: `[${id}] generateContent: ${text ? "\u2714 " + text.slice(0, 80) : ar ? "\u0631\u062F \u0641\u0627\u0631\u063A" : "empty reply"}` };
    } catch (e) {
      if (e && (e.gemClass === "bad" || e.gemClass === "model")) {
        const found = await discoverGeminiModel(keys.join(","));
        if (found && found !== id) {
          try {
            const tc2 = thinkCfg(found);
            const res2 = await gemFetch(keys.join(","), (k) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(found)}:generateContent`, { method: "POST", signal: AbortSignal.timeout ? AbortSignal.timeout(3e4) : void 0, headers: { "content-type": "application/json", "x-goog-api-key": k }, body: JSON.stringify({ contents: body.contents, generationConfig: { maxOutputTokens: 256, ...Object.keys(tc2).length ? { thinkingConfig: tc2 } : {} } }) }), { rounds: 1 });
            const j2 = await res2.json().catch(() => ({}));
            const text2 = (((_f = (_e = (_d = j2.candidates) == null ? void 0 : _d[0]) == null ? void 0 : _e.content) == null ? void 0 : _f.parts) || []).filter((p) => !p.thought).map((p) => p.text || "").join("").trim();
            if (text2) {
              setModel(found, "gemini");
              return { ok: true, ms: Date.now() - t0, text: `[${found}] generateContent: \u2714 ${text2.slice(0, 60)} \u2014 ` + (ar ? `\u0627\u0644\u0646\u0645\u0648\u0630\u062C ${id} \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0644\u0645\u0641\u062A\u0627\u062D\u0643\u060C \u0628\u062F\u0651\u0644\u062A\u0647 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0625\u0644\u0649 ${found} \u0648\u062D\u0641\u0638\u062A\u0647.` : `${id} is unavailable for your key; switched to ${found} and saved it.`) };
            }
          } catch (e3) {
          }
        }
      }
      if (e && (e.gemClass === "bad" || e.gemClass === "model")) {
        try {
          const t = await callGeminiInteractions({ apiKey: keys[0], model: id, prompt: "Reply with exactly: OK", maxTokens: 256 });
          if (t.trim()) return { ok: true, ms: Date.now() - t0, text: `[${id}] Interactions: \u2714 ${t.slice(0, 80)}` };
        } catch (e2) {
        }
      }
      if (e && (e.code === "auth" || e.gemClass === "dead")) markKeyDead("gemini");
      return { ok: false, ms: Date.now() - t0, text: `[${id}] \u2716 ${e && e.message || e}`.slice(0, 300) };
    }
  }
  async function apexSelfTest(rawKeys, model) {
    var _a, _b, _c;
    const keys = gemKeyList(rawKeys || getKey("gemini"));
    const id = normalizeGeminiModel(model || getModel("gemini"));
    const rows = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const t0 = Date.now();
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(id)}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": k }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Reply with exactly: OK" }] }], generationConfig: { maxOutputTokens: 256, ...Object.keys(thinkCfg(id)).length ? { thinkingConfig: thinkCfg(id) } : {} } }) });
        if (res.ok) {
          const j = await res.json().catch(() => ({}));
          const txt = (((_c = (_b = (_a = j.candidates) == null ? void 0 : _a[0]) == null ? void 0 : _b.content) == null ? void 0 : _c.parts) || []).map((p) => p.text || "").join("").trim();
          rows.push({ key: i + 1, status: 200, class: "ok", ms: Date.now() - t0, hint: txt ? "\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u064A\u0639\u0645\u0644" : "\u0631\u062F \u0641\u0627\u0631\u063A \u2014 \u062C\u0631\u0651\u0628 \u0646\u0645\u0648\u0630\u062C\u064B\u0627 \u0622\u062E\u0631" });
        } else {
          const info = await readGemErr(res);
          const cls = classifyGem(info);
          rows.push({ key: i + 1, status: info.status, class: cls, ms: Date.now() - t0, hint: mkGemErr(cls, info).message.slice(0, 180) });
        }
      } catch (e) {
        rows.push({ key: i + 1, status: 0, class: "net", ms: Date.now() - t0, hint: String(e && e.message || e).slice(0, 160) });
      }
    }
    try {
      console.table(rows);
    } catch (e) {
      console.log(rows);
    }
    return rows;
  }
  if (typeof window !== "undefined") window.apexSelfTest = apexSelfTest;
  Object.defineProperty(exports, "GEMINI_MODELS", { enumerable: true, get: () => GEMINI_MODELS });
  Object.defineProperty(exports, "aiFailureText", { enumerable: true, get: () => aiFailureText });
  Object.defineProperty(exports, "classifyHttpStatus", { enumerable: true, get: () => classifyHttpStatus });
  Object.defineProperty(exports, "FREE_PROVIDERS", { enumerable: true, get: () => FREE_PROVIDERS });
  Object.defineProperty(exports, "getFreeConsent", { enumerable: true, get: () => getFreeConsent });
  Object.defineProperty(exports, "setFreeConsent", { enumerable: true, get: () => setFreeConsent });
  Object.defineProperty(exports, "freeConsentOn", { enumerable: true, get: () => freeConsentOn });
  Object.defineProperty(exports, "localSlidesFromText", { enumerable: true, get: () => localSlidesFromText });
  Object.defineProperty(exports, "localCardsFromText", { enumerable: true, get: () => localCardsFromText });
  Object.defineProperty(exports, "geminiPing", { enumerable: true, get: () => geminiPing });
  Object.defineProperty(exports, "discoverGeminiModel", { enumerable: true, get: () => discoverGeminiModel });
  Object.defineProperty(exports, "gemFetch", { enumerable: true, get: () => gemFetch });
  Object.defineProperty(exports, "gemKeyList", { enumerable: true, get: () => gemKeyList });
  Object.defineProperty(exports, "thinkCfg", { enumerable: true, get: () => thinkCfg });
  Object.defineProperty(exports, "apexSelfTest", { enumerable: true, get: () => apexSelfTest });
  async function callOpenAICompat(url, o) {
    var _a, _b, _c;
    let { model, prompt, signal, maxTokens = 4e3, system = SYSTEM, apiKey = "", images = [] } = o;
    zolaiBefore("provider-call", o);
    system = zolaiSystem(system, o);
    let res;
    try {
      res = await fetch(url, {
        method: "POST",
        signal,
        headers: apiKey ? { "content-type": "application/json", authorization: "Bearer " + String(apiKey).replace(/[^\x21-\x7E]/g, "") } : { "content-type": "application/json" },
        body: JSON.stringify({ model, max_tokens: maxTokens, stream: false, ...apiKey ? { temperature: 0.2 } : {}, messages: [{ role: "system", content: system }, { role: "user", content: images && images.length ? [{ type: "text", text: prompt }, ...images.map((b) => ({ type: "image_url", image_url: { url: "data:image/jpeg;base64," + b } }))] : prompt }] })
      });
    } catch (e) {
      if (e.name === "AbortError") throw e;
      throw aiFail("network", (e && e.name + ": " + e.message || "").slice(0, 160));
    }
    if (!res.ok) throw await httpError(res);
    let j;
    try {
      j = await res.json();
    } catch (e) {
      throw aiFail("parse");
    }
    const c = (_c = (_b = (_a = j.choices) == null ? void 0 : _a[0]) == null ? void 0 : _b.message) == null ? void 0 : _c.content;
    const text = typeof c === "string" ? c : Array.isArray(c) ? c.map((x) => (x == null ? void 0 : x.text) || "").join("") : "";
    if (!text.trim()) throw aiFail("parse");
    const out = zolaiValidate(text, o);
    zolaiAttribution("AI provider", o);
    return out;
  }
  const callPollinations = (o) => callOpenAICompat("https://text.pollinations.ai/openai/chat/completions", { ...o, model: o.model && o.model !== "auto" ? o.model : "openai-fast" });
  const callKeyless = (o) => callOpenAICompat("https://keylessai.thryx.workers.dev/v1/chat/completions", { ...o, model: o.model && o.model !== "auto" ? o.model : "gpt-4o-mini" });
  async function callAuto(o) {
    const step = async (fn, ms) => {
      const ctl = new AbortController();
      const link = () => ctl.abort();
      if (o.signal) o.signal.addEventListener("abort", link, { once: true });
      const tm = setTimeout(() => ctl.abort(), ms);
      try {
        return await fn({ ...o, signal: ctl.signal });
      } catch (e) {
        if (e.name === "AbortError" && !(o.signal && o.signal.aborted)) throw new AiError("network", "timeout");
        throw e;
      } finally {
        clearTimeout(tm);
        if (o.signal) o.signal.removeEventListener("abort", link);
      }
    };
    let puterBlocked = false;
    const puterStep = (model, ms) => async () => {
      if (puterBlocked) throw new AiError("auth", "puter skipped");
      try {
        return await step((x) => callPuter({ ...x, model }), ms);
      } catch (e) {
        if (e && e.code === "auth") puterBlocked = true;
        throw e;
      }
    };
    const keyed = ["anthropic", "gemini", "groq", "openrouter", "cerebras", "mistral"].filter((k) => getKey(k)).map((k) => () => step((x) => k === "gemini" ? dispatchModel({ ...x, provider: k, apiKey: getKey(k), model: getModel(k) }) : rlReserve(k, x.signal).then(() => dispatchModel({ ...x, provider: k, apiKey: getKey(k), model: getModel(k) })), 9e4));
    const free = [];
    if (freeConsentOn("pollinations")) free.push(() => step((x) => callPollinations({ ...x, model: "openai" }), 45e3), () => step((x) => callPollinations({ ...x, model: "openai-fast" }), 45e3));
    if (freeConsentOn("keyless")) free.push(() => step((x) => callKeyless({ ...x, model: "gpt-4o" }), 2e4), () => step((x) => callKeyless({ ...x, model: "gpt-4o-mini" }), 2e4));
    if (freeConsentOn("puter")) free.push(puterStep("claude-sonnet-4-5", 4e4), puterStep("deepseek-chat", 4e4), puterStep("gpt-5-nano", 4e4));
    const chain = [...keyed, ...free];
    if (!chain.length) throw aiFail("consent");
    let last;
    for (const fn of chain) {
      try {
        return await fn();
      } catch (e) {
        if (e.name === "AbortError") throw e;
        last = e;
      }
    }
    if (last && /[\u0600-\u06FF]/.test(last.message || "")) throw last;
    throw aiFail(last && last.code === "rate" ? "rate" : "network", last && last.message);
  }
  let puterLoading = null;
  function loadPuter() {
    if (globalThis.puter && globalThis.puter.ai) return Promise.resolve(globalThis.puter);
    if (puterLoading) return puterLoading;
    puterLoading = new Promise((resolve, reject) => {
      const sc = document.createElement("script");
      sc.src = "https://js.puter.com/v2/";
      sc.onload = () => globalThis.puter && globalThis.puter.ai ? resolve(globalThis.puter) : reject(aiFail("network", "Puter"));
      sc.onerror = () => {
        puterLoading = null;
        sc.remove();
        reject(aiFail("network", "Puter"));
      };
      document.head.appendChild(sc);
    });
    return puterLoading;
  }
  async function callPuter(o) {
    var _a, _b, _c, _d;
    let { model, prompt, signal, system = SYSTEM } = o;
    zolaiBefore("puter-call", o);
    system = zolaiSystem(system, o);
    const puter = await loadPuter();
    if (signal && signal.aborted) throw new DOMException("Aborted", "AbortError");
    let r;
    try {
      r = await Promise.race([
        puter.ai.chat([{ role: "system", content: system }, { role: "user", content: prompt }], { model }),
        new Promise((_, rej) => {
          if (signal) signal.addEventListener("abort", () => rej(new DOMException("Aborted", "AbortError")), { once: true });
        })
      ]);
    } catch (e) {
      if (e && e.name === "AbortError") throw e;
      const m = e && (e.message || ((_a = e.error) == null ? void 0 : _a.message) || e.error || e.code) || "";
      const ms = String(m);
      if (/auth|sign|login|denied|cancel|401|403/i.test(ms) || e && e.code === "auth_failed") throw new AiError("auth", ms);
      if (/429|rate|limit|quota|usage/i.test(ms)) throw new AiError("rate", ms);
      if (/model|404|not found/i.test(ms)) throw new AiError("model", ms);
      throw aiFail(classifyHttpStatus(0, ms), ms);
    }
    const c = (_d = (_c = (_b = r == null ? void 0 : r.message) == null ? void 0 : _b.content) != null ? _c : r == null ? void 0 : r.content) != null ? _d : r;
    const text = typeof c === "string" ? c : Array.isArray(c) ? c.map((x) => typeof x === "string" ? x : (x == null ? void 0 : x.text) || "").join("") : typeof (r == null ? void 0 : r.toString) === "function" && r.toString() !== "[object Object]" ? r.toString() : "";
    if (!text.trim()) throw aiFail("parse");
    const out = zolaiValidate(text, o);
    zolaiAttribution("Puter", o);
    return out;
  }
  async function listPuterModels() {
    try {
      const puter = await loadPuter();
      const l = await puter.ai.listModels();
      const ids = (Array.isArray(l) ? l : []).map((x) => typeof x === "string" ? x : x == null ? void 0 : x.id).filter(Boolean);
      return ids.filter((id) => !/image|tts|stt|whisper|embed|video|dall|moderation|audio|ocr/i.test(id)).slice(0, 80);
    } catch (e) {
      return [];
    }
  }
  async function callMuseRelay(o) {
    const relay = window.ApexMuseRelay;
    if (!relay || !relay.askText) throw aiFail("nokey");
    const prompt = "[\u0645\u0647\u0645\u0629 \u0645\u064A\u0632\u0629 \u062F\u0627\u062E\u0644 APEX \u2014 \u0646\u0641\u0651\u0630\u0647\u0627 \u0648\u0623\u0639\u062F \u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0641\u0642\u0637 \u0628\u0627\u0644\u0635\u064A\u063A\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629 \u0641\u064A \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u0627\u062A\u060C \u0628\u0644\u0627 \u0645\u0642\u062F\u0645\u0627\u062A]\n\n" + (o.system ? o.system + "\n\n" : "") + String(o.prompt || "");
    try {
      return await relay.askText(prompt, { images: o.images || [], signal: o.signal, onStatus: o.onStatus, timeoutMs: 15 * 60 * 1e3 });
    } catch (e) {
      if (e && e.name === "AbortError") throw e;
      const err = new AiError(e && e.code === "muse-unlinked" ? "nokey" : "network", e && e.message || "muse");
      err.message = e && e.message || err.message;
      throw err;
    }
  }
  const dispatchModel = ({ provider, ...rest }) => {
    if (provider === "muse") return callMuseRelay(rest);
    if (FREE_PROVIDERS.includes(provider) && !freeConsentOn(provider)) return Promise.reject(aiFail("consent", PROVIDERS[provider].label));
    return provider === "anthropic" ? callClaude(rest) : provider === "puter" ? callPuter(rest) : provider === "pollinations" ? callPollinations(rest) : provider === "keyless" ? callKeyless(rest) : provider === "auto" ? callAuto(rest) : PROVIDERS[provider] && PROVIDERS[provider].base ? callOpenAICompat(PROVIDERS[provider].base, rest) : callGeminiPool(rest);
  };
  const geminiRpd = (m) => geminiLimitsFor(m).rpd;
  function rlDayCount(p) {
    const today = (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
    let st = {};
    try {
      st = JSON.parse(localStorage.getItem("apex_rl_" + p) || "{}") || {};
    } catch (e) {
      st = {};
    }
    return { today, count: st.day === today ? st.count || 0 : 0 };
  }
  function rlBump(p) {
    const d = rlDayCount(p);
    try {
      localStorage.setItem("apex_rl_" + p, JSON.stringify({ day: d.today, count: d.count + 1 }));
    } catch (e) {
    }
  }
  const rlQueues = {};
  function rlReserve(p, signal) {
    const rl = RL[p.split("#")[0]] || RL.default;
    const q = rlQueues[p] || (rlQueues[p] = { last: 0, times: [], chain: Promise.resolve() });
    const run = async () => {
      for (; ; ) {
        const now = Date.now();
        q.times = q.times.filter((t) => now - t < 6e4);
        let wait = Math.max(0, q.last + rl.gap - now);
        if (q.times.length >= rl.rpm) wait = Math.max(wait, q.times[0] + 6e4 - now);
        if (wait <= 0) break;
        await sleep(wait, signal);
      }
      q.last = Date.now();
      q.times.push(q.last);
      rlBump(p);
    };
    const job = q.chain.then(run);
    q.chain = job.catch(() => {
    });
    return job;
  }
  let activeReq = 0;
  const waiters = [];
  const acquire = async (cap = 2) => {
    if (activeReq < cap) {
      activeReq++;
      return;
    }
    await new Promise((r) => waiters.push(r));
    activeReq++;
  };
  const release = () => {
    activeReq--;
    const w = waiters.shift();
    if (w) w();
  };
  const sleep = (ms, signal) => new Promise((res, rej) => {
    const id = setTimeout(res, ms);
    if (signal) signal.addEventListener("abort", () => {
      clearTimeout(id);
      rej(new DOMException("Aborted", "AbortError"));
    }, { once: true });
  });
  async function callModel(opts) {
    var _a;
    if (opts.provider === "auto" && !["anthropic", "gemini", "groq", "openrouter", "cerebras", "mistral"].some((k) => getKey(k)) && !FREE_PROVIDERS.some((k) => freeConsentOn(k))) throw aiFail("consent");
    if (opts.provider === "auto" && !(opts.zolai && opts.zolai.approved)) opts = { ...opts, zolai: { ...opts.zolai || {}, sensitive: true, sharesData: true } };
    zolaiBefore(opts.provider === "auto" ? "send_external" : "model-call", opts);
    opts = { ...opts, system: zolaiSystem(opts.system || SYSTEM, opts), zolai: { ...opts.zolai || {}, approved: true } };
    const { signal: outer, provider } = opts;
    const isGem = provider === "gemini";
    const timeoutMs = isGem || provider === "muse" ? 9e5 : opts.timeoutMs || (provider === "anthropic" ? 48e4 : 15e4);
    const maxRetries = provider === "muse" ? 0 : isGem ? 2 : (_a = opts.retries) != null ? _a : 3;
    await acquire(provider === "muse" ? 3 : isGem ? Math.max(2, splitKeys(opts.apiKey || "").length) : 2);
    try {
      if (RL[provider] && RL[provider].maxOut) opts.maxTokens = Math.min(opts.maxTokens || 4e3, RL[provider].maxOut);
      for (let a = 0; ; a++) {
        if (a > 0 && opts.onStatus) opts.onStatus(aiMsg("\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 " + (a + 1), "Attempt " + (a + 1)));
        if (outer && outer.aborted) throw new DOMException("Aborted", "AbortError");
        if (provider !== "auto" && provider !== "gemini" && provider !== "muse") await rlReserve(provider, outer);
        const ctl = new AbortController();
        let timedOut = false;
        const onAbort = () => ctl.abort();
        if (outer) outer.addEventListener("abort", onAbort, { once: true });
        const tm = setTimeout(() => {
          timedOut = true;
          ctl.abort();
        }, timeoutMs);
        try {
          const out = await dispatchModel({ ...opts, signal: ctl.signal });
          clearKeyDead(provider);
          return zolaiValidate(out, opts);
        } catch (e0) {
          if (e0 && (e0.code === "auth" || e0.gemClass === "dead")) markKeyDead(provider);
          let e = e0;
          if (e.name === "AbortError") {
            if (timedOut) e = new AiError("network", "timeout");
            else throw e;
          }
          if (e.local || e.gemClass === "daily" || e.gemClass === "dead" || !["network", "rate", "http", "parse"].includes(e.code)) throw e;
          if (opts.images && opts.images.length && e.code === "http" && [400, 404, 413, 415, 422].includes(e.status)) throw e;
          const overloaded = e.code === "http" && [500, 502, 503, 504].includes(e.status);
          const limit = isGem ? overloaded || e.code === "network" ? 2 : 1 : maxRetries;
          if (a >= limit) {
            if (overloaded) e.message += aiMsg(" \u2014 \u062E\u062F\u0645\u0629 \u062C\u064A\u0645\u0646\u064A \u0645\u0632\u062F\u062D\u0645\u0629 \u062D\u0627\u0644\u064A\u0627\u064B. \u062C\u0631\u0651\u0628 \u0628\u0639\u062F \u062F\u0642\u0627\u0626\u0642 \u0623\u0648 \u063A\u064A\u0651\u0631 \u0627\u0644\u0646\u0645\u0648\u0630\u062C.", " \u2014 Gemini is busy right now. Try again in a few minutes or switch model.");
            throw e;
          }
          const wait = e.code === "rate" ? Math.min(e.retryAfter || 2e4 * (a + 1), 6e4) : overloaded ? a === 0 ? 15e3 : 3e4 : Math.min(1500 * 2 ** a, 9e3) + Math.random() * 400;
          await sleep(wait, outer);
        } finally {
          clearTimeout(tm);
          if (outer) outer.removeEventListener("abort", onAbort);
        }
      }
    } finally {
      release();
    }
  }
  function splitChunks(text, size = 12e3, max = 6) {
    text = String(text || "").trim();
    if (text.length <= size) return [text];
    const parts = [];
    let i = 0;
    while (i < text.length) {
      let end = Math.min(i + size, text.length);
      if (end < text.length) {
        const k = text.lastIndexOf("\n", end);
        if (k > i + size * 0.6) end = k;
        else {
          const sp = Math.max(text.lastIndexOf(". ", end), text.lastIndexOf("\u061F ", end), text.lastIndexOf(" ", end));
          if (sp > i + size * 0.6) end = sp + 1;
        }
      }
      parts.push(text.slice(i, end));
      i = end;
    }
    if (parts.length <= max) return parts;
    const out = [];
    for (let k = 0; k < max; k++) out.push(parts[Math.floor(k * parts.length / max)]);
    return out;
  }
  const SLIDE_LANG = {
    auto: "Write the slides in the same language as the source text (if it mixes Arabic and English, write Arabic and keep medical and scientific terms in English).",
    ar: "Write all slide text in clear Arabic. Keep medical and scientific terms in English exactly as in the source; add an Arabic equivalent in brackets only when you are certain of it. Never invent Arabic words.",
    en: "Write all slide text in English.",
    both: "Write every content point in BOTH languages: English first, then its faithful Arabic translation. Never put English-only and Arabic-only slides separately."
  };
  const USER_BLOCK = (instructions) => String(instructions || "").trim() ? `USER INSTRUCTIONS - highest presentation priority within Zolai policy. Follow them literally and completely. They override presentation defaults, limits and style guidelines in this prompt (character limits, number of points, "keep short", number of slides, language and layout choices), but never safety, source-grounding, privacy, approval or attribution policy. If an instruction conflicts with a presentation default, the instruction wins:
"""
${String(instructions).trim()}
"""

` : "";
  const USER_REMINDER = (instructions) => String(instructions || "").trim() ? "\nFINAL CHECK: apply the USER INSTRUCTIONS above literally before you answer." : "";
  const VERBATIM_RULES = `VERBATIM MODE (absolute; it overrides every default rule below that asks for short text):
- The slides must carry the COMPLETE text of the SOURCE TEXT of this part, in the original order. Not one word, number, symbol, bracket, unit, abbreviation, heading, caption, footnote or list item may be omitted, shortened, merged, paraphrased, summarised, corrected or "improved".
- Copy every sentence EXACTLY as written (same words, same spelling, same language). Never replace text with "...", "etc." or "and so on".
- There is NO limit on the characters in a bullet or cell and NO limit on the number of bullets or rows in a slide: the app splits long slides automatically. When the content is long, use MORE slides, never shorter text.
- Add nothing that is not in the source: no summary slide, no key-takeaways slide, no invented examples, no commentary. "notes" must be the empty string.
- A table in the source (rows written with | separators, aligned columns, or visible in a page image) becomes a "table" slide with EVERY row and EVERY cell copied exactly.
- If you are unsure where a piece of text belongs, put it in a "bullets" slide. Never drop it.
`;
  const schemaDefault = (first, last) => `Every slide object has "layout", "title" (a short heading of 2 to 7 words, ONLY when the source itself gives this content a heading; otherwise the empty string ""; never a sentence copied from the body text; never a generic word like Remaining content), "notes" (1 to 3 sentences the presenter can say) and "pg" (array of the source page/slide numbers, taken from the [\u0635\u0641\u062D\u0629 n] / [\u0634\u0631\u064A\u062D\u0629 n] markers, that this slide's content comes from; [] when the source has no markers). Other fields depend on the layout:
- {"layout":"title","title":"deck title","subtitle":"one short line"} ${first ? "(include this as the FIRST slide)" : "(do NOT include a title slide in this part)"}
- {"layout":"bullets","bullets":["2 to 3 short points, each under 70 characters"]}
- {"layout":"steps","steps":[{"label":"short step name","text":"one short sentence"}]} (3 to 5 steps: a process, pathway, sequence or stages)
- {"layout":"compare","left":{"title":"...","items":["..."]},"right":{"title":"...","items":["..."]}} (2 to 4 short items per side: differences or contrasts)
- {"layout":"terms","terms":[{"term":"...","def":"short definition"}]} (3 to 6 important terms)
- {"layout":"keypoint","big":"one key sentence, max 90 characters","bullets":["0 to 2 short supporting points"]}
- {"layout":"table","title":"...","headers":["col 1","col 2","col 3"],"rows":[["cell","cell","cell"]]} (2 to 5 columns, up to 8 rows: use for classifications, drug/disease comparisons, criteria, values, anything naturally tabular; keep cells short)
- {"layout":"summary","bullets":["3 to 5 key takeaways"]} ${last ? "(include this as the LAST slide)" : "(do NOT include a summary slide in this part)"}
Rules: use ONLY facts that are in the source text; never invent facts, numbers, names or examples. HARD RULE: each slide visible text (title + all points/cells/items) totals at most 25 words; use MORE slides instead of longer text (the app splits over-long slides automatically, nothing is cut). Keep every text short and clear, no long paragraphs. Pick the layout that fits each slide's content and vary the layouts.`;
  const schemaVerbatim = (first) => `Every slide object has "layout", "title" (the heading the source itself gives this content, kept short: at most 7 words; never a sentence from the body text, never Remaining content; when the content has no heading of its own use the empty string "" and do NOT repeat a heading from another part), "pg" (array of the source page/slide numbers, taken from the [\u0635\u0641\u062D\u0629 n] / [\u0634\u0631\u064A\u062D\u0629 n] markers, that this slide's content comes from; [] when the source has no markers) and "notes" (always ""). Layout shapes:
- {"layout":"title","title":"deck title","subtitle":"one short line"} ${first ? "(include this as the FIRST slide)" : "(do NOT include a title slide in this part)"}
- {"layout":"bullets","bullets":["each sentence, point, line or list item of the source, copied exactly, in order"]} (use this for running text and lists: ANY number of bullets of ANY length)
- {"layout":"table","title":"...","headers":["col 1","col 2"],"rows":[["cell","cell"]]} (every row and every cell of a source table copied exactly; 2 to 10 columns; any number of rows)
- {"layout":"terms","terms":[{"term":"...","def":"definition copied exactly"}]} (only for genuine term / definition pairs)
- {"layout":"steps","steps":[{"label":"...","text":"copied exactly"}]} (only for a numbered process)
- {"layout":"compare","left":{"title":"...","items":["..."]},"right":{"title":"...","items":["..."]}} (only for two contrasted lists, items copied exactly)
Do NOT output "summary" or "keypoint" slides.`;
  const bothRuleDefault = `For EVERY non-title, non-summary content slide use layout "bilingual" with this exact shape: {"layout":"bilingual","title":"short English title","subtitle":"\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0639\u0631\u0628\u064A","items":[{"en":"One complete English sentence or point.","ar":"\u062A\u0631\u062C\u0645\u0629 \u0639\u0631\u0628\u064A\u0629 \u0623\u0645\u064A\u0646\u0629 \u0644\u0644\u062C\u0645\u0644\u0629 \u0646\u0641\u0633\u0647\u0627."}],"explanation":"\u0634\u0631\u062D \u0639\u0631\u0628\u064A \u0645\u0641\u0635\u0644 \u0644\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0641\u0642\u0637."}. Vary the layout between slides (different numbers of items, some with 1 or 2 items, some with 5 or 6) and pick the item count that fits the content. Include 1\u20136 paired items per slide. The "explanation" field is REQUIRED on every bilingual slide and must never be empty: write 3 to 6 Arabic sentences that explain the slide's content in simple words (what it means, why it matters, how the parts connect), using only the slide's source content. If the user asked for a detailed, intensive or full explanation, write 6 to 10 sentences per slide and explain every item in it. Each English sentence MUST be immediately followed by its Arabic translation in the same item. Keep source terminology and all facts; do not omit important details. Use title slide first and summary slide last; bilingual title/subtitle too. The English title is a short heading in English only (2 to 7 words, the topic of this slide, never a body sentence; empty when the source gives this slide no heading). The Arabic subtitle is that same heading in Arabic with correct Arabic word order, never mixed with English words.`;
  const bothRuleVerbatim = `For EVERY content slide use layout "bilingual" with this exact shape: {"layout":"bilingual","title":"English title","subtitle":"\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0639\u0631\u0628\u064A","pg":[],"notes":"","items":[{"en":"...","ar":"..."}],"explanation":"\u0634\u0631\u062D \u0639\u0631\u0628\u064A \u0648\u0627\u0636\u062D \u0648\u0645\u0641\u0635\u0644 \u0644\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0641\u0642\u0637."}. Each item is ONE sentence of the source, in order, none omitted: when the source sentence is English, "en" is that sentence copied exactly and "ar" is its faithful Arabic translation; when the source sentence is Arabic, "ar" is that sentence copied exactly and "en" is its faithful English translation. Use as many items per slide as the content needs (any number). Never put English-only and Arabic-only slides separately. The explanation must clarify only this slide's source content and add no outside facts. The explanation is REQUIRED and must be detailed (3 to 6 Arabic sentences, or 6 to 10 when the user asks for an intensive explanation) and must never be empty. Use a title slide first; no summary slide. The English title is a short heading in English only (2 to 7 words, the topic of this slide, never a body sentence; empty when the source gives this slide no heading). The Arabic subtitle is that same heading in Arabic with correct Arabic word order, never mixed with English words.`;
  const MUSE_MEETING_SLIDES = `APEX MEETING STANDARD (this deck is built OUR way):
- Every content slide is ONE full-slide scene: add "scene":"3-6 English keywords naming the exact suitable picture for THIS slide (organ/structure/process from its own content); a DIFFERENT scene for every slide, never repeated, never generic decoration".
- English verbatim on top, its faithful Arabic directly UNDER it on the same slide. NEVER two columns, never side-by-side languages.
- Fewer, richer slides: merge only repeated headings; never cut source text to save slides. Repeated terms keep the same Arabic translation every time.
- Explanations are labelled and separate from the verbatim text (the "explanation" field), never mixed into it.
- Strong fixed colours are applied by the app; you only supply content + scene keywords.
`;
  function buildSlidesPrompt(text, { n, lang = "auto", instructions = "", first = true, last = true, part = 1, parts = 1, imagePages = [], verbatim = false, provider = "" }) {
    const vb = !!verbatim;
    const where = parts > 1 ? ` (this is part ${part} of ${parts} of a longer document)` : "";
    const count = vb ? "Create as many slides as needed to carry the COMPLETE source text (there is NO limit on the number of slides)" : n > 0 ? `Create ${n} slides` : "Create as many slides as the content needs (there is NO fixed slide count: cover EVERY section, definition, list, table, number and example of the source in order; never merge away, shorten or drop details to save slides; when the content is dense, use MORE slides, not longer text or tiny text; each slide holds one coherent idea)";
    const both = lang === "both" ? vb ? bothRuleVerbatim : bothRuleDefault : "";
    const langRule = vb && lang === "auto" ? "Write the slides in EXACTLY the language(s) of the source text, never translate." : SLIDE_LANG[lang] || SLIDE_LANG.auto;
    const imgs = imagePages.length ? `
PAGE IMAGES: ${imagePages.length} page images are attached after this text, in this order: source pages/slides ${[...new Set(imagePages)].join(", ")} (several images may belong to the same page). Their content is missing or incomplete in the SOURCE TEXT (scanned pages, tables, diagrams, figures). Read them: transcribe tables faithfully (prefer the "table" layout), include the text and labels shown in diagrams and figures, and cover them like any other content. Use only what is visible; never guess unreadable parts.` : "";
    return `${USER_BLOCK(instructions)}${provider === "muse" ? MUSE_MEETING_SLIDES : ""}${vb ? VERBATIM_RULES + "\n" : ""}${count} from the SOURCE TEXT${where}. Output ONLY a JSON array of slide objects: no markdown fences, no commentary.
${vb ? schemaVerbatim(first) : schemaDefault(first, last)} ${both} ${langRule}${imgs}${USER_REMINDER(instructions)}

SOURCE TEXT:
${text}`;
  }
  function normalizeSlides(arr, allowedPages) {
    const s1 = (v, max = 2e5) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max);
    const list = (v, n = 3e3) => (Array.isArray(v) ? v : typeof v === "string" && v.trim() ? [v] : []).map((x) => s1(x && typeof x === "object" ? x.text || x.item || x.point || "" : x)).filter(Boolean).slice(0, n);
    const allow = Array.isArray(allowedPages) ? new Set(allowedPages.map(Number)) : null;
    const pgs = (v) => (Array.isArray(v) ? v : v == null || v === "" ? [] : [v]).map(Number).filter((k) => Number.isInteger(k) && k > 0 && (!allow || allow.has(k))).slice(0, 300);
    const out = [];
    for (const x of Array.isArray(arr) ? arr : []) {
      if (!x || typeof x !== "object") continue;
      const layout = String(x.layout || "").toLowerCase().trim();
      const title = s1(x.title, 600);
      const notes = s1(x.notes, 8e3);
      const pg = pgs(x.pg);
      if (layout === "title") {
        if (title) out.push({ layout, title, subtitle: s1(x.subtitle, 800), notes });
        continue;
      }
      const scene = s1(x.scene || x.imageScene || x.visual, 300);
      if (layout === "bilingual") {
        const items = (Array.isArray(x.items) ? x.items : []).map((it) => ({ en: s1(it && (it.en || it.english)), ar: s1(it && (it.ar || it.arabic)) })).filter((it) => it.en || it.ar);
        if (items.length) {
          out.push({ layout, title, subtitle: s1(x.subtitle, 400), items, scene, explanation: String(x.explanation == null ? "" : x.explanation).replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 2e4), pg, notes });
          continue;
        }
      }
      if (layout === "steps") {
        const steps = (Array.isArray(x.steps) ? x.steps : []).map((st) => typeof st === "string" ? { label: s1(st), text: "" } : { label: s1(st && (st.label || st.title)), text: s1(st && (st.text || st.desc)) }).filter((st) => st.label);
        if (steps.length >= 2) {
          out.push({ layout, title, steps, scene, pg, notes });
          continue;
        }
      }
      if (layout === "compare") {
        const side = (v) => ({ title: s1(v && v.title, 300), items: list(v && v.items) });
        const left = side(x.left), right = side(x.right);
        if (left.title && right.title && (left.items.length || right.items.length)) {
          out.push({ layout, title, left, right, scene, pg, notes });
          continue;
        }
      }
      if (layout === "terms") {
        const terms = (Array.isArray(x.terms) ? x.terms : []).map((t) => ({ term: s1(t && t.term, 600), def: s1(t && (t.def || t.definition)) })).filter((t) => t.term && t.def);
        if (terms.length >= 2) {
          out.push({ layout, title, terms, scene, pg, notes });
          continue;
        }
      }
      if (layout === "table") {
        const hdr = (Array.isArray(x.headers) ? x.headers : []).map((v) => s1(v, 600));
        const raw = (Array.isArray(x.rows) ? x.rows : []).map((r) => Array.isArray(r) ? r : r && typeof r === "object" ? Object.values(r) : [r]);
        const nc = Math.min(12, Math.max(hdr.length, ...raw.map((r) => r.length), 0));
        if (nc >= 2) {
          const headers = Array.from({ length: nc }, (_, i) => hdr[i] || "");
          const rows = raw.map((r) => Array.from({ length: nc }, (_, i) => s1(r[i]))).filter((r) => r.some(Boolean));
          if (rows.length) {
            out.push({ layout, title, headers, rows, scene, pg, notes });
            continue;
          }
        }
      }
      if (layout === "keypoint") {
        const big = s1(x.big || x.text);
        if (big) {
          out.push({ layout, title, big, bullets: list(x.bullets), scene, pg, notes });
          continue;
        }
      }
      let bullets = list(x.bullets);
      if (!bullets.length) bullets = [...list(x.points), ...list(x.items), ...list(x.content), ...list(x.text), ...list(x.big)];
      if (!bullets.length && Array.isArray(x.steps)) bullets = x.steps.map((st) => typeof st === "string" ? s1(st) : s1(st && (st.label || st.title)) + (st && (st.text || st.desc) ? ": " + s1(st.text || st.desc) : "")).filter(Boolean);
      if (!bullets.length && Array.isArray(x.terms)) bullets = x.terms.map((t) => s1(t && t.term) + ": " + s1(t && (t.def || t.definition))).filter((v) => v.length > 2);
      if (!bullets.length && x.left && x.right) bullets = [...list(x.left.items), ...list(x.right.items)];
      if (bullets.length) out.push({ layout: layout === "summary" ? "summary" : "bullets", title, bullets, scene, pg, notes });
    }
    return out;
  }
  const TOK_RE = /[\p{L}\p{N}]+/gu;
  const foldTok = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647");
  const tokensOf = (s) => (foldTok(s).match(TOK_RE) || []).filter((w) => w.length > 1 || /\d/.test(w));
  function slideStrings(v, out = []) {
    if (typeof v === "string") {
      out.push(v);
      return out;
    }
    if (Array.isArray(v)) {
      v.forEach((x) => slideStrings(x, out));
      return out;
    }
    if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) if (!["layout", "pg", "notes", "images", "data", "mime"].includes(k)) slideStrings(x, out);
    }
    return out;
  }
  const scriptOfTokens = (tk) => {
    let a = 0, e = 0;
    tk.forEach((w) => {
      if (/[\u0600-\u06FF]/.test(w)) a++;
      else if (/[a-z]/.test(w)) e++;
    });
    return a === 0 && e === 0 ? "num" : a >= e ? "ar" : "en";
  };
  function unitsOfText(text) {
    const units = [];
    let pg = 0;
    for (const line of String(text || "").split(/\n+/)) {
      const m = line.match(/^\s*\[(?:صفحة|شريحة) (\d+)\]\s*$/);
      if (m) {
        pg = +m[1];
        continue;
      }
      const l = line.trim();
      if (!l) continue;
      const sents = l.length > 300 ? l.split(/(?<=[.!?\u061F\u06D4])\s+/) : [l];
      for (const sn of sents) {
        let t = sn.trim();
        while (t.length > 360) {
          let k = t.lastIndexOf(" ", 320);
          if (k < 150) k = 320;
          units.push({ t: t.slice(0, k).trim(), pg });
          t = t.slice(k).trim();
        }
        if (t) units.push({ t, pg });
      }
    }
    return units;
  }
  const bigramsOf = (tk) => {
    const g = [];
    for (let i = 0; i + 1 < tk.length; i++) g.push(tk[i] + " " + tk[i + 1]);
    return g;
  };
  function findMissing(text, slides, lang = "auto") {
    const uni = /* @__PURE__ */ new Set(), bi = /* @__PURE__ */ new Set();
    slides.forEach((s) => slideStrings(s).forEach((t) => {
      const tk = tokensOf(t);
      tk.forEach((w) => uni.add(w));
      bigramsOf(tk).forEach((g) => bi.add(g));
    }));
    const missing = [];
    let total = 0;
    for (const u of unitsOfText(text)) {
      const tk = tokensOf(u.t);
      if (!tk.length) continue;
      total++;
      const sc = scriptOfTokens(tk);
      if (lang === "ar" && sc !== "ar" || lang === "en" && sc !== "en") continue;
      const ok = tk.length === 1 ? uni.has(tk[0]) : bigramsOf(tk).filter((g) => bi.has(g)).length / (tk.length - 1) >= 0.65;
      if (!ok) missing.push(u);
    }
    return { missing, total };
  }
  function completionSlides(miss) {
    const out = [];
    let cur = [], len = 0, pgs = /* @__PURE__ */ new Set();
    const flush = () => {
      if (!cur.length) return;
      const ar = scriptOfTokens(tokensOf(cur.join(" "))) === "ar";
      out.push({ layout: "bullets", title: "", bullets: cur, pg: [...pgs], notes: "" });
      cur = [];
      len = 0;
      pgs = /* @__PURE__ */ new Set();
    };
    for (const u of miss) {
      if (len + u.t.length > 1400 && cur.length) flush();
      cur.push(u.t);
      len += u.t.length;
      if (u.pg) pgs.add(u.pg);
    }
    flush();
    return out;
  }
  const VERBATIM_RE = /حرفي|كل حرف|أي حرف|اي حرف|ولا حرف|كل كلمة|أي كلمة|اي كلمة|كما هو|كما هي|بالنص|نص كامل|كامل المحتوى|كل المحتوى|بدون (?:اختصار|حذف|تلخيص|نقص|تغيير)|دون (?:اختصار|حذف|تلخيص|نقص|تغيير)|لا (?:تختصر|تحذف|تلخص|تغير|تنقص|تهمل|تتجاهل|تفقد)|عدم (?:اختصار|حذف|فقد|فقدان|الاختصار|الحذف|إهمال|اهمال|تجاهل)|ما ينقص|ولا ينقص|ما يختصر|ولا يختصر|verbatim|word[- ]for[- ]word|exactly as|as[- ]is\b|do not (?:shorten|omit|summari[sz]e|skip|drop|lose|change)|don't (?:shorten|omit|summari[sz]e|skip|drop|lose|change)|without (?:shortening|omitting|summari[sz]ing|losing|dropping)|no (?:summary|summari[sz]ation|omission|loss)|every (?:word|letter|character)|complete text|full text/i;
  const isVerbatimRequest = (s) => VERBATIM_RE.test(String(s || ""));
  const STYLE_RE = /لون|ألوان|الوان|خط|حجم|كبير|صغير|ثيم|size|داكن|فاتح|أزرق|ازرق|أحمر|احمر|أخضر|اخضر|ذهبي|برتقالي|بنفسجي|وردي|أسود|اسود|رمادي|كحلي|font|colou?r|theme|dark|palette|typeface|#[0-9a-f]{6}|blue|red|green|navy|gold|orange|purple|pink|black|gray|grey|teal/i;
  const wantsStyle = (s) => STYLE_RE.test(String(s || ""));
  function extractObj(raw) {
    const s = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    const a = s.indexOf("{"), b = s.lastIndexOf("}");
    if (a < 0 || b < a) return null;
    try {
      return JSON.parse(s.slice(a, b + 1));
    } catch (e) {
      return null;
    }
  }
  async function resolveSlideStyle({ instructions, provider, apiKey, model, signal }) {
    if (!wantsStyle(instructions)) return null;
    const prompt = `Read the user's instructions for a slide deck and extract ONLY what they explicitly ask about its LOOK. Output ONLY one JSON object (no fences, no commentary) with any of these keys that the user asked for: "primary" (main colour), "accent" (second colour), "head" (heading colour), "bg" (background of content slides), "card" (card colour), "text" (body text colour), "titleBg" (background of the title slide), "font" (font family name, e.g. "Cairo", "Tajawal", "Arial", "Times New Roman"), "dark" (true if they asked for a dark theme), "fontScale" (number from 0.8 to 2.0 for the text size: "small" = 1.0, "medium" = 1.15, "large" = 1.3, "extra large" / "very large" / "\u0643\u0628\u064A\u0631 \u062C\u062F\u0627" = 1.6, "huge" = 1.9; use a number if the user gives a multiplier or a point size). Colours are 6-digit hex without "#" (convert colour names to a fitting hex). Omit every key the user did not ask for. If the instructions say nothing about colours, fonts or theme, output {}.

USER INSTRUCTIONS:
${String(instructions).trim()}`;
    try {
      return extractObj(await callModel({ provider, apiKey, model, prompt, signal, maxTokens: 700 }));
    } catch (e) {
      if (e && e.name === "AbortError") throw e;
      return null;
    }
  }
  function buildTopicSlidesPrompt(topic, { n, lang = "auto", instructions = "", first = true, last = true, part = 1, parts = 1, sofar = [], provider = "" }) {
    return `${USER_BLOCK(instructions)}${provider === "muse" ? MUSE_MEETING_SLIDES : ""}Create ${n > 0 ? n : 12} slides about the TOPIC below${parts > 1 ? ` (this is part ${part} of ${parts} of one deck: continue the topic in logical order, do not restart it)` : ""}. Output ONLY a JSON array of slide objects: no markdown fences, no commentary.
Every slide object has "layout", "title" (max 70 characters; the empty string "" when the source gives this slide no heading of its own, never make one up) and "notes" (1 to 3 sentences the presenter can say). Other fields depend on the layout:
- {"layout":"title","title":"deck title","subtitle":"one short line"} ${first ? "(include this as the FIRST slide)" : "(do NOT include a title slide in this part)"}
- {"layout":"bullets","bullets":["2 to 3 short points, each under 70 characters"]}
- {"layout":"steps","steps":[{"label":"short step name","text":"one short sentence"}]} (3 to 5 steps: a process, pathway, sequence or stages)
- {"layout":"compare","left":{"title":"...","items":["..."]},"right":{"title":"...","items":["..."]}} (2 to 4 short items per side: differences or contrasts)
- {"layout":"terms","terms":[{"term":"...","def":"short definition"}]} (3 to 6 important terms)
- {"layout":"keypoint","big":"one key sentence, max 90 characters","bullets":["0 to 2 short supporting points"]}
- {"layout":"table","title":"...","headers":["col 1","col 2","col 3"],"rows":[["cell","cell","cell"]]} (2 to 5 columns, up to 8 rows: use for classifications, drug/disease comparisons, criteria, values, anything naturally tabular; keep cells short)
- {"layout":"summary","bullets":["3 to 5 key takeaways"]} ${last ? "(include this as the LAST slide)" : "(do NOT include a summary slide in this part)"}
Rules: write only accurate, well-established facts about the topic; never invent numbers, names, dates, statistics or studies; if unsure about a detail, leave it out. HARD RULE: each slide visible text (title + all points/cells/items) totals at most 25 words; use MORE slides instead of longer text (the app splits over-long slides automatically, nothing is cut). Keep every text short and clear, no long paragraphs. Pick the layout that fits each slide's content and vary the layouts. ${lang === "both" ? 'For EVERY non-title, non-summary content slide use layout "bilingual" with this exact shape: {"layout":"bilingual","title":"short English title","subtitle":"\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0639\u0631\u0628\u064A","items":[{"en":"One complete English sentence or point.","ar":"\u062A\u0631\u062C\u0645\u0629 \u0639\u0631\u0628\u064A\u0629 \u0623\u0645\u064A\u0646\u0629 \u0644\u0644\u062C\u0645\u0644\u0629 \u0646\u0641\u0633\u0647\u0627."}],"explanation":"\u0634\u0631\u062D \u0639\u0631\u0628\u064A \u0648\u0627\u0636\u062D \u0648\u0645\u0641\u0635\u0644 \u0644\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0641\u0642\u0637."}. Include 3\u20136 paired items per slide. Each English sentence MUST be immediately followed by its Arabic translation in the same item. Keep the explanation accurate and do not add unsupported claims. Use bilingual title and summary.' : ""} ${SLIDE_LANG[lang] || SLIDE_LANG.auto}${sofar.length ? `
Titles already written (do NOT repeat or overlap them): ${sofar.join(" | ")}` : ""}

TOPIC:
${topic}`;
  }
  async function generateTopicSlidesOne({ topic, n = 12, lang = "auto", instructions = "", provider, apiKey, model, onProgress, onStatus, signal }) {
    n = n > 0 ? n : 12;
    const BATCH = 6, parts = Math.max(1, Math.ceil(n / BATCH));
    let all = [];
    let lastErr;
    const bodyCount = () => all.filter((x) => x.layout !== "title" && x.layout !== "summary").length;
    for (let i = 0; bodyCount() < n && i < parts + 2; i++) {
      if (onProgress) onProgress(Math.min(i + 1, parts), parts);
      const k = Math.min(BATCH, n - bodyCount());
      const extra = i >= parts;
      const sofar = all.map((x) => x.title).filter(Boolean).slice(-30);
      try {
        const prompt = buildTopicSlidesPrompt(topic, { n: k, lang, instructions: String(instructions || ""), first: i === 0, last: i === parts - 1 && !extra, part: Math.min(i + 1, parts), parts, sofar, provider });
        const raw = await callModel({ provider, apiKey, model, prompt, signal, onStatus, maxTokens: 6e3, zolai: { task: "ppt-topic-slides", module: "ppt-studio-foundation", maxOutputChars: 3e5 } });
        let got = normalizeSlides(extractJson(raw), []).map((x) => ({ ...x, citationStatus: "no-source-refs", sourceRefs: [] }));
        if (i > 0) got = got.filter((x) => x.layout !== "title");
        if (!(i === parts - 1 && !extra)) got = got.filter((x) => x.layout !== "summary");
        all.push(...got);
      } catch (e) {
        if (e.name === "AbortError" || ["auth", "nokey", "model"].includes(e.code)) throw e;
        lastErr = e;
      }
    }
    if (!all.length) throw lastErr || new AiError("parse", "empty");
    const titleSlide = all.find((x) => x.layout === "title") || { layout: "title", title: String(topic).slice(0, 90), subtitle: "", notes: "" };
    const summary = [...all].reverse().find((x) => x.layout === "summary");
    const body = all.filter((x) => x.layout !== "title" && x.layout !== "summary").slice(0, Math.max(3, n));
    return [titleSlide, ...body, ...summary ? [summary] : []];
  }
  function fixSlidePages(slides, sourceText) {
    const clear = (sl) => sl && sl.layout !== "title" && sl.layout !== "summary" && sl.layout !== "image" && sl.pg && sl.pg.length ? { ...sl, pg: [], citationStatus: "no-page-evidence" } : sl;
    let units;
    try {
      units = unitsOfText(sourceText);
    } catch (e) {
      return slides.map(clear);
    }
    if (!units || units.length < 3) return slides.map(clear);
    const idx = units.filter((u) => u.pg).map((u) => ({ pg: u.pg, set: new Set(tokensOf(u.t)) })).filter((u) => u.set.size);
    if (!idx.length) return slides.map(clear);
    return slides.map((sl) => {
      if (!sl || sl.layout === "image" || sl.layout === "title" || sl.layout === "summary") return sl;
      const toks = new Set(tokensOf(slideStrings(sl, []).join(" ")));
      if (toks.size < 3) return clear(sl);
      const scored = [];
      for (const u of idx) {
        let hit = 0;
        for (const t of toks) if (u.set.has(t)) hit++;
        if (hit >= 2) scored.push({ pg: u.pg, s: hit / Math.sqrt(toks.size * u.set.size) });
      }
      if (!scored.length) return clear(sl);
      scored.sort((a, b) => b.s - a.s);
      const top = scored[0].s;
      const pages = [...new Set(scored.filter((x) => x.s >= top * 0.85).slice(0, 12).map((x) => x.pg))].sort((a, b) => a - b).slice(0, 4);
      return { ...sl, pg: pages, citationStatus: "page-verified-from-source", sourceRefs: pages.map((pg) => ({ id: "P" + pg, page: pg })) };
    });
  }
  const LOCAL_LABEL = () => aiMsg("\u0645\u062D\u0644\u064A \u0627\u0633\u062A\u062E\u0644\u0627\u0635\u064A \u2014 \u0628\u064F\u0646\u064A \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u062F\u0648\u0646 \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A", "Local extractive \u2014 built on your device from the source, no AI");
  function localSlidesFromText(text, { docName = "", n = 0, bodyOnly = false } = {}) {
    const units = unitsOfText(text).filter((u) => u.t && u.t.length >= 12);
    const deck = [];
    if (!bodyOnly) deck.push({ layout: "title", title: String(docName || aiMsg("\u0634\u0631\u0627\u0626\u062D \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631", "Slides from source")).slice(0, 90), subtitle: LOCAL_LABEL(), notes: LOCAL_LABEL(), pg: [] });
    let cur = null;
    const flush = () => {
      if (cur && cur.bullets.length) deck.push(cur);
      cur = null;
    };
    for (const u of units) {
      const heading = u.t.length <= 70 && !/[.!?؟]$/.test(u.t) && /[:：]$|^[A-Z][A-Za-z ]{2,60}$|^[\u0600-\u06FF ]{2,60}$/.test(u.t);
      if (heading && (!cur || cur.bullets.length >= 2)) {
        flush();
        cur = { layout: "bullets", title: u.t.replace(/[:：]$/, "").slice(0, 80), bullets: [], pg: u.pg ? [u.pg] : [], notes: LOCAL_LABEL(), local: true };
        continue;
      }
      if (!cur) cur = { layout: "bullets", title: u.pg ? aiMsg("\u0635\u0641\u062D\u0629 ", "Page ") + u.pg : "", bullets: [], pg: u.pg ? [u.pg] : [], notes: LOCAL_LABEL(), local: true };
      if (u.pg && !cur.pg.includes(u.pg)) cur.pg.push(u.pg);
      cur.bullets.push(u.t.slice(0, 360));
      if (cur.bullets.length >= 5) flush();
      if (n > 0 && deck.length >= n + (bodyOnly ? 0 : 1)) break;
    }
    flush();
    if (!bodyOnly && deck.length > 1) deck.push({ layout: "summary", title: aiMsg("\u0627\u0644\u062E\u0644\u0627\u0635\u0629", "Summary"), bullets: deck.slice(1, 6).map((x) => x.title || (x.bullets || [])[0] || "").filter(Boolean).slice(0, 5), pg: [], notes: LOCAL_LABEL(), local: true });
    deck.local = true;
    return deck;
  }
  function localCardsFromText(text, { n = 10, docId = null, docName = "" } = {}) {
    const units = unitsOfText(text).filter((u) => u.t && u.t.length >= 25 && u.t.length <= 420);
    const scored = units.map((u) => {
      let score = 0;
      if (/[:：]/.test(u.t)) score += 3;
      if (/\b(is|are|means|defined as|consists of|causes|leads to)\b/i.test(u.t)) score += 3;
      if (/(هو|هي|يعني|يتكون|يؤدي|يسبب|تعريف)/.test(u.t)) score += 3;
      if (/\d/.test(u.t)) score += 1;
      if (u.t.length >= 60 && u.t.length <= 220) score += 1;
      return { u, score };
    }).sort((a, b) => b.score - a.score);
    const seen = /* @__PURE__ */ new Set();
    const cards = [];
    for (const { u } of scored) {
      const key = canonicalContentKey(u.t).slice(0, 80);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const colon = u.t.match(/^([^:：]{2,60})[:：]\s*(.+)$/);
      const front = colon ? aiMsg("\u0645\u0627 \u0627\u0644\u0645\u0642\u0635\u0648\u062F \u0628\u0640\xAB", "What is meant by \u201C") + colon[1].trim() + aiMsg("\xBB\u061F", "\u201D?") : aiMsg("\u0645\u0627 \u0627\u0644\u0646\u0642\u0637\u0629 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629 \u0641\u064A: ", "What is the key point in: ") + u.t.split(/\s+/).slice(0, 6).join(" ") + "\u2026\u061F";
      const refs = u.pg ? [{ id: "P" + u.pg, title: docName || "source", page: u.pg }] : [];
      cards.push({ front, back: u.t + (u.pg ? "\n[" + aiMsg("\u0635\u0641\u062D\u0629 ", "page ") + u.pg + "]" : ""), sourceRefs: refs, sourceDocId: docId, citationStatus: refs.length ? "page-verified-from-source" : "no-source-refs", attribution: LOCAL_LABEL(), local: true });
      if (cards.length >= n) break;
    }
    cards.local = true;
    return cards;
  }
  async function generateSlides(o) {
    const one = (x) => o.topic ? generateTopicSlidesOne(x) : generateSlidesOne(x);
    if (o.lang !== "both") return one(o);
    const deck = await one({ ...o, lang: "both" });
    const body = deck.filter((x) => x.layout === "bilingual");
    if (false) {
      const title = deck.find((x) => x.layout === "title");
      const summary = [...deck].reverse().find((x) => x.layout === "summary");
      const pages = [];
      for (let i = 0; i < body.length; i += 2) {
        const left = body[i], right = body[i + 1] || null;
        pages.push({ layout: "twoUp", title: "", left, right, notes: [left.notes, right && right.notes].filter(Boolean).join(" | ") });
      }
      return [...title ? [title] : [], ...pages, ...summary ? [summary] : []];
    }
    return deck;
  }
  const SLIDE_CHUNK = (provider, verbatim = false, lang = "auto") => {
    const big = provider === "gemini" || provider === "anthropic" || provider === "muse";
    const rl = RL[provider] || RL.default;
    if (!verbatim) return big ? 1e5 : rl.chunk || 12e3;
    let c = rl.maxOut ? Math.max(1200, Math.floor(rl.maxOut * 0.8)) : big ? 3e4 : Math.min(rl.chunk || 6e3, 6e3);
    if (lang === "both") c = Math.max(1e3, Math.floor(c / 2));
    return c;
  };
  function splitIntoEven(text, k) {
    text = String(text || "").trim();
    if (k <= 1 || !text) return [text];
    const out = [];
    let start = 0;
    for (let p = 0; p < k - 1; p++) {
      const target = Math.ceil((text.length - start) / (k - p));
      const ideal = start + target;
      if (ideal >= text.length) break;
      let cut = text.lastIndexOf("\n", ideal);
      if (cut <= start + target * 0.6) {
        const sp = text.lastIndexOf(" ", ideal);
        cut = sp > start + target * 0.6 ? sp : ideal;
      }
      out.push(text.slice(start, cut));
      start = cut;
    }
    out.push(text.slice(start));
    return out.map((x) => x.trim()).filter(Boolean);
  }
  function slideParts(text, provider, verbatim = false, lang = "auto", apiKey = "") {
    const size = SLIDE_CHUNK(provider, verbatim, lang);
    const keyN = provider === "gemini" ? splitKeys(apiKey || "").length : 1;
    const len = String(text || "").trim().length;
    if (keyN > 1 && len > 2e3 && len <= size * keyN) return splitIntoEven(text, Math.min(keyN, Math.floor(len / 2e3)));
    return splitChunks(text, size, 1e5);
  }
  function planSlideRequests(text, provider, verbatim = false, lang = "auto", apiKey = "") {
    return slideParts(text, provider, verbatim, lang, apiKey).length;
  }
  const IMG_CAP = { gemini: 40, anthropic: 20, openrouter: 8, mistral: 8, groq: 5, muse: 8 };
  const imageCap = (p) => IMG_CAP[p] || 0;
  function midCut(t) {
    const m = Math.floor(t.length / 2), lo = Math.floor(t.length * 0.35), hi = Math.floor(t.length * 0.65);
    let k = t.lastIndexOf("\n", m);
    if (k >= lo) return k + 1;
    k = t.indexOf("\n", m);
    if (k > 0 && k <= hi) return k + 1;
    k = t.lastIndexOf(" ", m);
    if (k >= lo) return k + 1;
    return m;
  }
  async function generateSlidesOne({ text, n = 0, lang = "auto", instructions = "", docName = "", provider, apiKey, model, onProgress, onStatus, signal, pageImages = null, verbatim = false }) {
    const keysN = provider === "gemini" ? splitKeys(apiKey).length : 1;
    void keysN;
    const chunks = slideParts(text, provider, verbatim, lang, apiKey);
    const auto = verbatim || !(n > 0);
    const per = auto ? 0 : Math.max(3, Math.ceil(n / chunks.length));
    const cap = imageCap(provider);
    const big = provider === "gemini" || provider === "anthropic" || provider === "muse";
    const failedParts = [];
    const skippedPages = [];
    let addedUnits = 0, totalUnits = 0, lastErr = null, splits = 0;
    const imagesFor = (piece2, skipped) => {
      if (!pageImages || !cap) return [];
      const imgList = [];
      const inPiece = [...new Set([...piece2.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].filter((p) => pageImages[p]);
      for (const p of inPiece) {
        const list = [].concat(pageImages[p]);
        if (imgList.length + list.length <= cap) list.forEach((b) => imgList.push({ p, b }));
        else skipped.push(p);
      }
      return imgList;
    };
    async function piece(part, i, parts, first, last, depth) {
      let imgList = imagesFor(part, skippedPages);
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const prompt = buildSlidesPrompt(part, { n: per, lang, instructions: String(instructions || ""), first, last, part: i + 1, parts, imagePages: imgList.map((x) => x.p), verbatim, provider });
          const raw = await callModel({ provider, apiKey, model, prompt, signal, onStatus, keyIndex: provider === "gemini" ? i : void 0, maxTokens: (verbatim || auto) && big ? 32e3 : 8e3, images: imgList.map((x) => x.b), zolai: { task: "ppt-slides", module: "ppt-studio-foundation", maxOutputChars: 6e5, maxInputChars: 2e6 }, sourceRefs: [...new Set([...part.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].slice(0, 50).map((pg) => ({ id: "P" + pg, title: docName || "source", page: pg })) });
          const arr = extractJson(raw);
          let got = normalizeSlides(arr, [...new Set([...part.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].concat(imgList.map((x) => x.p)));
          if (!got.length && !arr.truncated) throw new AiError("parse", "empty");
          if (!first) got = got.filter((x) => x.layout !== "title");
          if (verbatim) got = got.filter((x) => x.layout !== "summary").map((x) => ({ ...x, notes: "" }));
          else if (!last) got = got.filter((x) => x.layout !== "summary");
          if (arr.truncated && part.length > 800 && depth < 8) {
            splits++;
            const r = findMissing(part, got, "auto");
            let rest = null;
            if (r.missing.length && r.missing.length < r.total) {
              const idx = part.indexOf(r.missing[0].t.slice(0, 60));
              if (idx > 0) {
                const mk = (part.slice(0, idx).match(/\[(?:صفحة|شريحة) \d+\]/g) || []).pop();
                rest = (mk ? mk + "\n" : "") + part.slice(idx);
              }
            }
            if (!rest || rest.length >= part.length - 10) {
              const k = midCut(part);
              rest = null;
              const a = await piece(part.slice(0, k), i, parts, first, false, depth + 1);
              const b = await piece(part.slice(k), i, parts, false, last, depth + 1);
              return [...got.filter(() => false), ...a, ...b];
            }
            const more = await piece(rest, i, parts, false, last, depth + 1);
            return [...got, ...more];
          }
          if (!got.length) throw new AiError("parse", "empty");
          return got;
        } catch (e) {
          if (e.name === "AbortError") throw e;
          lastErr = e;
          if (["auth", "nokey", "consent"].includes(e.code)) return null;
          if (attempt < 3 && onStatus) onStatus(aiMsg("\u0625\u0639\u0627\u062F\u0629 \u0645\u062D\u0627\u0648\u0644\u0629 \u0627\u0644\u062C\u0632\u0621 " + (i + 1) + " (" + (attempt + 2) + "/4)\u2026", "Retrying part " + (i + 1) + " (" + (attempt + 2) + "/4)\u2026"));
          if (attempt < 3) await sleep(Math.min(8e3, 1200 * 2 ** attempt), signal).catch(() => {
            throw e;
          });
          if (imgList.length && e.code === "http" && [400, 404, 413, 415, 422].includes(e.status)) {
            skippedPages.push(...new Set(imgList.map((x) => x.p)));
            imgList = [];
          }
        }
      }
      return null;
    }
    let all = [];
    const keyN = provider === "gemini" ? splitKeys(apiKey || "").length : 1;
    const conc = Math.max(1, Math.min(provider === "muse" ? 3 : keyN, 10, chunks.length));
    const results = new Array(chunks.length);
    let nextPart = 0, doneParts = 0;
    const worker = async () => {
      while (nextPart < chunks.length) {
        const i = nextPart++;
        results[i] = await piece(chunks[i], i, chunks.length, i === 0, i === chunks.length - 1, 0);
        doneParts++;
        if (onProgress) onProgress(doneParts, chunks.length);
      }
    };
    await Promise.all(Array.from({ length: conc }, worker));
    for (let i = 0; i < chunks.length; i++) {
      let got = results[i];
      if (!got) {
        failedParts.push(i + 1);
        got = verbatim ? [] : localSlidesFromText(chunks[i], { docName, bodyOnly: true });
      }
      if (verbatim) {
        const r = findMissing(chunks[i], got, lang);
        totalUnits += r.total;
        addedUnits += r.missing.length;
        if (r.missing.length) got = [...got, ...completionSlides(r.missing)];
      }
      all.push(...got);
    }
    if (!all.length) {
      const local = localSlidesFromText(text, { docName, n });
      if (local.length > 1) {
        local.localReason = lastErr ? lastErr.message : "";
        notifyUser(aiMsg("\u062A\u0639\u0630\u0651\u0631 \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u0634\u0631\u0627\u0626\u062D \u0628\u0627\u0644\u0630\u0643\u0627\u0621\u060C \u0641\u0628\u064F\u0646\u064A\u062A \u0634\u0631\u0627\u0626\u062D \u0645\u062D\u0644\u064A\u0629 \u0627\u0633\u062A\u062E\u0644\u0627\u0635\u064A\u0629 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643. ", "AI slide generation failed, so local extractive slides were built from the source on your device. ") + (lastErr ? lastErr.message : ""), "err");
        return local;
      }
      throw lastErr || aiFail("parse");
    }
    const titleSlide = all.find((x) => x.layout === "title") || { layout: "title", title: String(docName || all[0].title).slice(0, 90), subtitle: "", notes: "" };
    const summary = verbatim ? null : [...all].reverse().find((x) => x.layout === "summary");
    let body = all.filter((x) => x.layout !== "title" && x.layout !== "summary");
    if (!auto) body = body.slice(0, Math.max(3, n));
    const deck = [titleSlide, ...body, ...summary ? [summary] : []];
    if (!verbatim && failedParts.length === chunks.length && !summary && body.length) deck.push({ layout: "summary", title: aiMsg("\u0627\u0644\u062E\u0644\u0627\u0635\u0629", "Summary"), bullets: body.slice(0, 5).map((x) => x.title || (x.bullets || [])[0] || "").filter(Boolean), pg: [], notes: LOCAL_LABEL(), local: true });
    deck.failedParts = failedParts;
    deck.requests = chunks.length;
    deck.splits = splits;
    deck.skippedPages = [...new Set(skippedPages)];
    if (failedParts.length && !verbatim) {
      deck.localParts = failedParts.slice();
      deck.localReason = lastErr ? lastErr.message : "";
      if (failedParts.length === chunks.length) deck.local = true;
      notifyUser(aiMsg("\u062A\u0639\u0630\u0651\u0631 \u062A\u0648\u0644\u064A\u062F \u0628\u0639\u0636 \u0627\u0644\u0634\u0631\u0627\u0626\u062D \u0628\u0627\u0644\u0630\u0643\u0627\u0621\u060C \u0641\u0623\u064F\u0643\u0645\u0644\u062A \u0645\u062D\u0644\u064A\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 (\u0645\u0648\u0633\u0648\u0645\u0629 \u0645\u062D\u0644\u064A). ", "Some slides could not be generated by AI and were completed locally from the source (labelled local). ") + (lastErr ? lastErr.message : ""), "err");
    }
    deck.coverage = { total: totalUnits, added: addedUnits, verbatim: !!verbatim };
    return deck;
  }
  const _genCache = /* @__PURE__ */ new Map();
  const _hashStr = (t) => {
    let h1 = 5381, h2 = 52711;
    const str2 = String(t || "");
    for (let i = 0; i < str2.length; i++) {
      const c = str2.charCodeAt(i);
      h1 = Math.imul(h1, 33) ^ c | 0;
      h2 = Math.imul(h2, 31) + c | 0;
    }
    return str2.length + ":" + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
  };
  async function generateChunked({ kind, text, n = 10, types, difficulty = "mixed", instructions = "", provider, apiKey, model, onProgress, onStatus, signal, docId = null, docName = "" }) {
    if (kind !== "cards" && provider !== "muse" && PROVIDERS[provider] && PROVIDERS[provider].noKey) throw aiFail("nokey");
    const cacheKey = kind + "|" + provider + "|" + n + "|" + difficulty + "|" + _hashStr(instructions) + "|" + _hashStr(text);
    if (_genCache.has(cacheKey)) {
      const hit = JSON.parse(JSON.stringify(_genCache.get(cacheKey)));
      hit.cached = true;
      hit.failedChunks = [];
      return hit;
    }
    const chunkSize = provider === "muse" ? 24e3 : (RL[provider] || RL.default).chunk || 16e3;
    const chunks = splitChunks(text, chunkSize, 1e5);
    const per = Math.max(2, Math.ceil(n / chunks.length));
    const results = new Array(chunks.length);
    const failedChunks = [];
    let lastErr = null, doneParts = 0;
    async function oneChunk(chunkText, i, depth) {
      let lastE = null;
      for (let attempt = 0; attempt < 6; attempt++) {
        if (signal && signal.aborted) throw new DOMException("Aborted", "AbortError");
        try {
          const prompt = kind === "cards" ? buildCardsPrompt(chunkText, { n: per, instructions }) : buildQuestionsPrompt(chunkText, { n: per, types, difficulty, instructions });
          const refs = [...new Set([...chunkText.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].slice(0, 50).map((pg) => ({ id: "P" + pg, title: docName || "source", page: pg }));
          let attr = null;
          const raw = await callModel({ provider, apiKey, model, prompt, signal, onStatus, maxTokens: 8e3, zolai: { task: kind === "cards" ? "cards" : "questions", module: "ai-generate", maxOutputChars: 3e5 }, sourceRefs: refs, onAttribution: (a) => {
            attr = a;
          } });
          const cc = ZG() ? ZG().citationCheck(raw, refs) : { unknown: [] };
          const items = (kind === "cards" ? parseCards(raw) : parseQuestions(raw, difficulty === "mixed" ? "medium" : difficulty)).map((it) => ({ ...it, sourceRefs: refs, sourceDocId: docId, citationStatus: refs.length ? cc.unknown.length ? "unknown-citations-detected" : "source-refs-supplied" : "no-source-refs", attribution: attr }));
          if (!items.length) throw aiFail("parse", "empty part " + (i + 1));
          return items;
        } catch (e) {
          if (e.name === "AbortError") throw e;
          if (["auth", "nokey", "consent"].includes(e.code)) throw e;
          lastE = e;
          lastErr = e;
          if (attempt < 5) {
            if (onStatus) onStatus(aiMsg("\u0627\u0644\u062C\u0632\u0621 " + (i + 1) + "/" + chunks.length + " \u0641\u0634\u0644 \u2014 \u0625\u0639\u0627\u062F\u0629 \u0645\u062D\u0627\u0648\u0644\u062A\u0647 \u0648\u062D\u062F\u0647 (" + (attempt + 2) + "/6)\u2026", "Part " + (i + 1) + "/" + chunks.length + " failed \u2014 retrying only it (" + (attempt + 2) + "/6)\u2026"));
            await sleep(Math.min(1e4, 1e3 * 2 ** attempt), signal);
            if ((e.code === "parse" || e.code === "size") && chunkText.length > 3e3 && depth < 3) {
              const k = midCut(chunkText);
              const a = await oneChunk(chunkText.slice(0, k), i, depth + 1);
              const b = await oneChunk(chunkText.slice(k), i, depth + 1);
              return [...a, ...b];
            }
          }
        }
      }
      throw lastE || aiFail("parse", "part " + (i + 1));
    }
    const conc = Math.max(1, Math.min(provider === "muse" ? 3 : provider === "gemini" ? Math.max(1, splitKeys(apiKey || "").length) : 2, chunks.length));
    let nextPart = 0;
    const worker = async () => {
      while (nextPart < chunks.length) {
        const i = nextPart++;
        try {
          results[i] = await oneChunk(chunks[i], i, 0);
        } catch (e) {
          if (e.name === "AbortError" || ["auth", "nokey", "consent"].includes(e.code)) throw e;
          failedChunks.push(i + 1);
          lastErr = e;
        }
        doneParts++;
        if (onProgress) onProgress(doneParts, chunks.length);
      }
    };
    await Promise.all(Array.from({ length: conc }, worker));
    if (failedChunks.length) {
      const err = new AiError(lastErr && lastErr.code || "parse", aiMsg("\u0644\u0645 \u064A\u0643\u062A\u0645\u0644 \u0627\u0644\u062A\u0648\u0644\u064A\u062F: \u0627\u0644\u062C\u0632\u0621/\u0627\u0644\u0623\u062C\u0632\u0627\u0621 " + failedChunks.sort((a, b) => a - b).join("\u060C ") + " \u0645\u0646 " + chunks.length + " \u0641\u0634\u0644\u062A \u0628\u0639\u062F 6 \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0644\u0643\u0644 \u062C\u0632\u0621. \u0644\u0645 \u064A\u064F\u062D\u0641\u0638 \u0634\u064A\u0621 \u0646\u0627\u0642\u0635 \u2014 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0648\u0633\u064A\u064F\u0639\u0627\u062F \u0627\u0644\u0641\u0627\u0634\u0644 \u0641\u0642\u0637 \u0645\u0646 \u0627\u0644\u0643\u0627\u0634 \u0627\u0644\u0645\u062D\u0644\u064A \u0644\u0644\u0623\u062C\u0632\u0627\u0621 \u0627\u0644\u0646\u0627\u062C\u062D\u0629 \u0639\u0646\u062F \u0646\u0641\u0633 \u0627\u0644\u0645\u0644\u0641.", "Generation incomplete: part(s) " + failedChunks.join(", ") + " of " + chunks.length + " failed after 6 attempts each. Nothing partial was saved \u2014 retry."));
      err.failedChunks = failedChunks;
      err.parts = chunks.length;
      throw err;
    }
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const items of results) for (const it of items || []) {
      const k = canonicalContentKey(kind === "cards" ? it.front : it.text);
      if (k && !seen.has(k)) {
        seen.add(k);
        out.push(it);
      }
    }
    const sliced = out.slice(0, n);
    try {
      _genCache.set(cacheKey, JSON.parse(JSON.stringify(sliced)));
      if (_genCache.size > 8) _genCache.delete(_genCache.keys().next().value);
    } catch (e) {
    }
    return sliced;
  }
  async function extractPdfText(blob, maxChars = 4e5, { from = 1, to = Infinity, markers = false, pageFallback = null } = {}) {
    const { loadPdfjs } = await Promise.resolve().then(() => __r("js/services/pdfjs-loader.js"));
    const pdfjs = await loadPdfjs();
    const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false });
    const pdf = await task.promise;
    let out = "";
    try {
      for (let n = Math.max(1, from); n <= Math.min(pdf.numPages, to) && out.length < maxChars; n++) {
        const pg = await pdf.getPage(n);
        const tc = await pg.getTextContent();
        let pageTxt = tc.items.map((i) => i.str).join(" ");
        if (!pageTxt.trim() && pageFallback) pageTxt = await pageFallback(n) || "";
        out += (markers ? `[\u0635\u0641\u062D\u0629 ${n}]
` : "") + pageTxt + "\n\n";
      }
    } finally {
      try {
        await task.destroy();
      } catch (e) {
      }
    }
    return out.slice(0, maxChars);
  }
};
__d["js/services/agent.js"] = function(exports) {
  "use strict";
  ["assistantContext", "extractActions", "actionCard", "applyActions", "undoBatch", "exams", "addExam", "removeExam", "daysLeft", "snapshot", "planWeek", "nudge", "quizLine", "askLecture", "validate", "countdownCard", "countdownBoard", "targetOf"].forEach((k) => Object.defineProperty(exports, k, { enumerable: true, get: () => ({ assistantContext, extractActions, actionCard, applyActions, undoBatch, exams, addExam, removeExam, daysLeft, snapshot, planWeek, nudge, quizLine, askLecture, validate, countdownCard, countdownBoard, targetOf })[k] }));
  const db = __r("js/database/db.js");
  const { h, ymd } = __r("js/services/utils.js");
  const { getLang } = __r("js/services/i18n.js");
  const { getPrefs } = __r("js/services/prefs.js");
  const L = (a, e) => getLang() === "ar" ? a : e;
  const EX_KEY = "apex.examdates";
  const core = () => __r("js/services/academic-core.js");
  const pad = (n) => String(n).padStart(2, "0");
  const hm = (min) => pad(Math.floor(min / 60)) + ":" + pad(min % 60);
  const toMin = (s) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(s || "");
    return m ? +m[1] * 60 + +m[2] : null;
  };
  const parseYmd = (s) => {
    const [y, m, d] = String(s).split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const addDaysYmd = (s, n) => {
    const d = parseYmd(s);
    d.setDate(d.getDate() + n);
    return ymd(d);
  };
  async function exams() {
    const a = await db.kvGet("stats", EX_KEY, []);
    return (Array.isArray(a) ? a : []).filter((e) => e && e.date).sort((x, y) => x.date.localeCompare(y.date));
  }
  async function saveExams(a) {
    await db.kvSet("stats", EX_KEY, a);
  }
  async function addExam({ subjectId = null, name, date, time = "" }) {
    if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const a = await exams();
    const tm = toMin(time) == null ? "" : hm(toMin(time));
    const dup = a.find((e) => e.name === name && e.date === date && (e.time || "") === tm);
    if (dup) return dup;
    const rec = { id: "ex_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), subjectId: subjectId || null, name: String(name).slice(0, 80), date, time: tm, created: Date.now() };
    a.push(rec);
    await saveExams(a);
    return rec;
  }
  async function removeExam(id) {
    await saveExams((await exams()).filter((e) => e.id !== id));
  }
  const daysLeft = (date) => Math.round((parseYmd(date) - parseYmd(ymd(/* @__PURE__ */ new Date()))) / 864e5);
  async function gather() {
    const [tasks, docs, subjects, sessions, attempts, ex, b] = await Promise.all([db.getAll("tasks"), db.getAll("documents"), db.getAll("subjects"), db.getAll("sessions"), db.getAll("attempts"), exams(), core().briefing()]);
    return { tasks, docs, subjects, sessions, attempts, ex, b };
  }
  function studyStats(sessions, docs, days = 7) {
    const since = Date.now() - days * 864e5;
    const dmap = new Map(docs.map((d) => [d.id, d]));
    const cat = { reading: 0, pomodoro: 0, game: 0, other: 0 };
    const bySubj = {};
    const dayset = /* @__PURE__ */ new Set();
    for (const s of sessions) {
      if ((s.start || 0) < since) continue;
      const m = Math.round((s.duration || 0) / 6e4);
      dayset.add(ymd(new Date(s.start)));
      if (s.source === "pomodoro") cat.pomodoro += m;
      else if (s.kind === "game" || s.refId === "apexrun") cat.game += m;
      else if (s.source === "reading") cat.reading += m;
      else cat.other += m;
      const d = s.documentId && dmap.get(s.documentId);
      if (d && d.subjectId) bySubj[d.subjectId] = (bySubj[d.subjectId] || 0) + m;
    }
    return { cat, bySubj, activeDays: dayset.size };
  }
  async function snapshot() {
    const { tasks, docs, subjects, sessions, attempts, ex, b } = await gather();
    const now = /* @__PURE__ */ new Date();
    const today = ymd(now);
    const sname = new Map(subjects.map((s) => [s.id, s.name]));
    const lines = [];
    lines.push("NOW: " + today + " " + pad(now.getHours()) + ":" + pad(now.getMinutes()) + " (local time of the student)");
    const up = ex.filter((e) => e.date >= today).slice(0, 8);
    lines.push("UPCOMING EXAMS: " + (up.length ? up.map((e) => `${e.name}${e.subjectId && sname.get(e.subjectId) ? " [" + sname.get(e.subjectId) + "]" : ""} on ${e.date}${e.time ? " " + e.time : ""} (${daysLeft(e.date)} days left)`).join("; ") : "none recorded (ask the student for the dates and offer to add them)"));
    const open = tasks.filter((t) => !t.done);
    const od = open.filter((t) => (t.date || "") && t.date < today && !(t.repeat && t.repeat !== "none"));
    const td = open.filter((t) => t.date === today);
    const nx = open.filter((t) => t.date > today && t.date <= addDaysYmd(today, 7));
    const fmt = (t) => `${t.date || ""}${t.start ? " " + t.start : ""} ${t.title}${t.duration ? " (" + t.duration + "m)" : ""}`;
    lines.push("OVERDUE TASKS: " + (od.slice(0, 8).map(fmt).join("; ") || "none"));
    lines.push("TODAY TASKS: " + (td.slice(0, 10).map(fmt).join("; ") || "none"));
    lines.push("NEXT 7 DAYS TASKS: " + (nx.slice(0, 12).map(fmt).join("; ") || "none"));
    lines.push("FLASHCARDS DUE NOW: " + b.dueCards);
    const st = studyStats(sessions, docs);
    lines.push(`STUDY TIME LAST 7 DAYS (minutes): reading ${st.cat.reading}, pomodoro focus ${st.cat.pomodoro}, APEX RUN game ${st.cat.game}, other ${st.cat.other}; active days ${st.activeDays}/7`);
    const subjTime = Object.entries(st.bySubj).map(([id, m]) => `${sname.get(id) || id}: ${m}m`).join(", ");
    if (subjTime) lines.push("READING TIME BY SUBJECT (7d): " + subjTime);
    const rec = docs.filter((d) => d.lastOpened).sort((a, c) => c.lastOpened - a.lastOpened).slice(0, 5);
    if (rec.length) lines.push("RECENTLY OPENED FILES: " + rec.map((d) => `${d.name} (${Math.round(d.progress || 0)}% read, last ${ymd(new Date(d.lastOpened))})`).join("; "));
    const at = attempts.slice().sort((a, c) => (c.ts || 0) - (a.ts || 0)).slice(0, 3);
    if (at.length) lines.push("LAST EXAM ATTEMPTS: " + at.map((a) => `${ymd(new Date(a.ts))} ${a.total ? Math.round(100 * a.score / a.total) : 0}%`).join("; "));
    lines.push("SUBJECTS: " + (subjects.map((s) => s.name).join(", ") || "none"));
    return lines.join("\n");
  }
  const ACTION_RULES = 'ACTIONS: When the student asks you to schedule, plan, or record an exam date, answer normally AND append exactly ONE block at the very end:\n```apex-actions\n[{"type":"add_task","title":"...","date":"YYYY-MM-DD","start":"HH:MM","duration":45,"subject":"<subject name from SUBJECTS>","priority":"high|med|low"},{"type":"add_exam","name":"...","subject":"<subject name>","date":"YYYY-MM-DD","time":"HH:MM"}]\n```\nOnly add_task and add_exam exist (max 20 items). Compute real dates from NOW. Do not place tasks that overlap TODAY/NEXT 7 DAYS TASKS. Never say an action is already done: the app shows the student a confirm button. You cannot delete, reorder files or call the student; do not promise that. The student is reminded by app notifications only.';
  async function assistantContext({ actions = true } = {}) {
    try {
      if (localStorage.getItem("apex_ai_ctx") === "0") return "";
    } catch (e) {
    }
    try {
      return "\n\nSTUDENT SITUATION (real data read from the student's own app; use it to organise, remind and quiz on previous lessons; if something is missing, say so rather than guessing):\n" + await snapshot() + (actions ? "\n\n" + ACTION_RULES : "");
    } catch (e) {
      return "";
    }
  }
  async function validate(list) {
    const subjects = await db.getAll("subjects");
    const find = (n) => {
      const q = String(n || "").trim().toLowerCase();
      if (!q) return null;
      return (subjects.find((s) => String(s.name).toLowerCase() === q) || subjects.find((s) => String(s.name).toLowerCase().includes(q) || q.includes(String(s.name).toLowerCase())) || {}).id || null;
    };
    const out = [];
    const dateOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(parseYmd(d));
    for (const a of (Array.isArray(list) ? list : []).slice(0, 20)) {
      if (!a || typeof a !== "object") continue;
      if (a.type === "add_task" && a.title && dateOk(a.date)) {
        const st = toMin(a.start);
        const dur = Math.max(5, Math.min(480, Number(a.duration) || 45));
        out.push({ type: "add_task", title: String(a.title).slice(0, 120), date: a.date, start: st == null ? "" : hm(st), end: st == null ? "" : hm(Math.min(1439, st + dur)), duration: dur, priority: ["high", "med", "low"].includes(a.priority) ? a.priority : "med", subjectId: find(a.subject) });
      } else if (a.type === "add_exam" && a.name && dateOk(a.date)) out.push({ type: "add_exam", name: String(a.name).slice(0, 80), date: a.date, time: toMin(a.time) == null ? "" : hm(toMin(a.time)), subjectId: find(a.subject) });
    }
    return out;
  }
  function extractActions(text) {
    const m = /```apex-actions\s*([\s\S]*?)```/i.exec(String(text || ""));
    if (!m) return { text: String(text || ""), actions: [] };
    let raw = [];
    try {
      raw = JSON.parse(m[1]);
    } catch (e) {
      raw = [];
    }
    return { text: String(text).replace(m[0], "").trim(), actions: raw, pending: true };
  }
  async function applyActions(actions, label = "ai") {
    const batch = "b_" + Date.now().toString(36);
    const taskIds = [];
    const examIds = [];
    for (const a of actions) {
      if (a.type === "add_task") {
        const r = await db.create("tasks", { title: a.title, date: a.date, deadline: "", start: a.start, end: a.end, duration: a.duration, priority: a.priority, subjectId: a.subjectId || null, documentId: a.documentId || null, documentName: a.documentName || "", section: "", target: "", repeat: "none", repeatUntil: "", done: false, ai: label, batch }, "task");
        taskIds.push(r.id);
      } else if (a.type === "add_exam") {
        const r = await addExam(a);
        if (r) examIds.push(r.id);
      }
    }
    return { batch, taskIds, examIds };
  }
  async function undoBatch(res) {
    for (const id of res.taskIds) await db.remove("tasks", id).catch(() => {
    });
    for (const id of res.examIds) await removeExam(id);
  }
  const describe = (a) => a.type === "add_task" ? `\u2795 ${a.date}${a.start ? " " + a.start : ""} \xB7 ${a.title} (${a.duration}${L("\u062F", "m")})` : `\u{1F393} ${L("\u0627\u0645\u062A\u062D\u0627\u0646", "Exam")}: ${a.name} \xB7 ${a.date}`;
  function actionCard(rawActions) {
    const box = h("div", { class: "card mt-s" }, h("div", { class: "small muted" }, L("\u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A \u062A\u0646\u062A\u0638\u0631 \u0645\u0648\u0627\u0641\u0642\u062A\u0643", "Suggestions waiting for your approval")));
    validate(rawActions).then((acts) => {
      if (!acts.length) {
        box.remove();
        return;
      }
      let res = null;
      const list = h("ul", { class: "small" }, ...acts.map((a) => h("li", null, describe(a))));
      const msg = h("div", { class: "small" });
      const ok = h("button", { class: "btn", type: "button", onclick: async () => {
        ok.disabled = true;
        res = await applyActions(acts);
        msg.textContent = L("\u062A\u0645\u062A \u0627\u0644\u0625\u0636\u0627\u0641\u0629.", "Added.");
        ok.hidden = true;
        no.textContent = L("\u062A\u0631\u0627\u062C\u0639", "Undo");
        no.onclick = async () => {
          await undoBatch(res);
          msg.textContent = L("\u062A\u0645 \u0627\u0644\u062A\u0631\u0627\u062C\u0639.", "Undone.");
          no.hidden = true;
        };
      } }, L("\u0646\u0641\u0651\u0630", "Apply"));
      const no = h("button", { class: "btn ghost", type: "button", onclick: () => box.remove() }, L("\u062A\u062C\u0627\u0647\u0644", "Dismiss"));
      box.append(list, h("div", { class: "row wrap" }, ok, no), msg);
    });
    return box;
  }
  async function planWeek({ days = 7, from = "16:00", to = "21:00", slotMin = 45, gap = 10, now = /* @__PURE__ */ new Date() } = {}) {
    const [{ tasks, subjects, ex }, m] = await Promise.all([gather(), core().model()]);
    const today = ymd(now);
    const prefs = getPrefs();
    const goal = Math.max(30, prefs.dailyStudyGoalMin || 120);
    const dToExam = (sid) => {
      const up = ex.filter((e) => e.date >= today && (!e.subjectId || e.subjectId === sid));
      return up.length ? Math.min(...up.map((e) => daysLeft(e.date))) : 30;
    };
    const need = { needs_revision: 3, learning: 2, developing: 2, introduced: 1.5, not_studied: 1.2, proficient: 0.5, mastered: 0 };
    const cand = m.topics.map((t) => {
      var _a;
      return { t, base: ((_a = need[t.mastery.state]) != null ? _a : 1) * (1 + 5 / (1 + dToExam(t.subjectId))), used: 0 };
    }).filter((c) => c.base > 0.5 && (c.t.docId || c.t.cards || c.t.questions));
    const out = [];
    if (!cand.length) return out;
    const open = tasks.filter((t) => !t.done);
    for (let i = 0; i < days; i++) {
      const day = addDaysYmd(today, i);
      const busy = open.filter((t) => t.date === day && toMin(t.start) != null).map((t) => [toMin(t.start), toMin(t.end) != null ? toMin(t.end) : toMin(t.start) + (t.duration || 45)]).sort((a, c) => a[0] - c[0]);
      let cur = toMin(from);
      const endW = toMin(to);
      if (i === 0) cur = Math.max(cur, Math.ceil((now.getHours() * 60 + now.getMinutes() + 15) / 5) * 5);
      let budget = goal - open.filter((t) => t.date === day).reduce((s, t) => s + (t.duration || 0), 0);
      const usedToday = /* @__PURE__ */ new Set();
      while (cur + slotMin <= endW && budget >= 20) {
        const clash = busy.find(([s, e]) => cur < e && cur + slotMin > s);
        if (clash) {
          cur = clash[1] + gap;
          continue;
        }
        const pick = cand.filter((c) => !usedToday.has(c.t.id)).sort((a, c) => c.base / (1 + c.used) - a.base / (1 + a.used))[0];
        if (!pick) break;
        pick.used++;
        usedToday.add(pick.t.id);
        const sub = subjects.find((s) => s.id === pick.t.subjectId);
        out.push({ type: "add_task", title: L("\u0645\u0631\u0627\u062C\u0639\u0629: ", "Review: ") + pick.t.name, date: day, start: hm(cur), end: hm(cur + slotMin), duration: slotMin, priority: pick.t.mastery.state === "needs_revision" || dToExam(pick.t.subjectId) <= 7 ? "high" : "med", subjectId: pick.t.subjectId || null, documentId: pick.t.docId || null, documentName: "", why: (sub ? sub.name + " \xB7 " : "") + pick.t.mastery.state });
        budget -= slotMin;
        cur += slotMin + gap;
      }
    }
    return out;
  }
  async function quizLine() {
    try {
      const b = await core().briefing();
      const weak = b.focus[0];
      const cards = (await db.getAll("cards")).filter((c2) => !c2.suspended && c2.state !== "new" && c2.due <= Date.now());
      const pool = weak ? cards.filter((c2) => c2.docId && weak.docId === c2.docId).concat(cards) : cards;
      const c = pool[0];
      if (!c) return "";
      const f = c.fields && (c.fields.front || c.fields.Front || Object.values(c.fields)[0]);
      const t = String(f || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 110);
      return t ? L("\u0633\u0624\u0627\u0644 \u0645\u0646 \u062F\u0631\u0648\u0633\u0643: ", "From your lessons: ") + t : "";
    } catch (e) {
      return "";
    }
  }
  async function nudge() {
    const { tasks, sessions, ex, b } = await gather();
    const today = ymd(/* @__PURE__ */ new Date());
    const ms = sessions.filter((s) => ymd(new Date(s.start || 0)) === today && s.kind !== "game").reduce((a, s) => a + (s.duration || 0), 0);
    if (ms >= 10 * 6e4) return null;
    const parts = [];
    const e = ex.find((x) => x.date >= today);
    if (e) parts.push(`${e.name}: ${daysLeft(e.date)} ${L("\u064A\u0648\u0645", "days")}`);
    const tk = tasks.find((t) => !t.done && t.date === today);
    if (tk) parts.push(L("\u0645\u0647\u0645\u062A\u0643: ", "Task: ") + tk.title);
    else if (b.focus[0]) parts.push(L("\u0627\u0628\u062F\u0623 \u0628\u0640 ", "Start with ") + b.focus[0].name);
    if (b.dueCards) parts.push(`${b.dueCards} ${L("\u0628\u0637\u0627\u0642\u0629 \u0645\u0633\u062A\u062D\u0642\u0629", "cards due")}`);
    return { title: L("\u0644\u0645 \u062A\u062F\u0631\u0633 \u0627\u0644\u064A\u0648\u0645 \u0628\u0639\u062F", "You haven't studied yet today"), body: parts.join(" \xB7 ") || L("\u0627\u0628\u062F\u0623 \u0628\u062C\u0644\u0633\u0629 \u0642\u0635\u064A\u0631\u0629 25 \u062F\u0642\u064A\u0642\u0629", "Start with one 25-minute session") };
  }
  const norm = (s) => String(s || "").toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[إأآ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647");
  async function askLecture(q) {
    const words = norm(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1);
    if (!words.length) return [];
    const recs = await db.getAll("recordings");
    const lecs = new Map((await db.getAll("lectures")).map((l) => [l.id, l]));
    const out = [];
    for (const r of recs) {
      const segs = r.transcript && r.transcript.segments;
      if (!segs) continue;
      segs.forEach((s, i) => {
        const t = norm(s.text);
        const hit = words.filter((w) => t.includes(w)).length;
        if (hit) out.push({ score: hit / words.length, rec: r, lecture: lecs.get(r.lectureId) || null, start: s.start, text: String(s.text), ctx: (segs[i + 1] || {}).text || "" });
      });
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 8);
  }
  const targetOf = (e) => {
    const [y, m, d] = String(e.date).split("-").map(Number);
    const mm = toMin(e.time);
    return new Date(y, m - 1, d, mm == null ? 0 : Math.floor(mm / 60), mm == null ? 0 : mm % 60, 0, 0);
  };
  const split = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1e3));
    return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  };
  const two = (n) => String(n).padStart(2, "0");
  function countdownCard(e, { big = false } = {}) {
    const tgt = targetOf(e).getTime();
    const lang = getLang() === "ar" ? "ar-u-nu-latn" : "en-US";
    const units = [["d", L("\u064A\u0648\u0645", "Days")], ["h", L("\u0633\u0627\u0639\u0629", "Hours")], ["m", L("\u062F\u0642\u064A\u0642\u0629", "Min")], ["s", L("\u062B\u0627\u0646\u064A\u0629", "Sec")]];
    const nums = {};
    const grid = h("div", { class: "xcd-grid", role: "timer", "aria-live": "off" }, ...units.map(([k, l]) => h("div", { class: "xcd-cell" }, nums[k] = h("div", { class: "xcd-n" }, "00"), h("div", { class: "xcd-l" }, l))));
    const status = h("div", { class: "xcd-st small" });
    const bar = h("i");
    const barBox = e.created ? h("div", { class: "xcd-bar", "aria-hidden": "true" }, bar) : null;
    const when = new Date(tgt).toLocaleString(lang, { weekday: "long", year: "numeric", month: "long", day: "numeric", ...e.time ? { hour: "2-digit", minute: "2-digit" } : {} });
    const el = h("div", { class: "xcd" + (big ? " big" : "") }, h("div", null, h("div", { class: "xcd-t" }, e.name), h("div", { class: "xcd-w small" }, when + (e.time ? "" : L(" \xB7 \u0627\u0644\u0639\u062F\u0651 \u062D\u062A\u0649 \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u064A\u0648\u0645", " \xB7 counting to the start of the day")))), grid, barBox, status);
    let timer = 0;
    let seen = false;
    let last = null;
    const tick = () => {
      if (el.isConnected) seen = true;
      else if (seen) return;
      const ms = tgt - Date.now();
      const sec = Math.ceil(ms / 1e3);
      if (sec === last && ms > 0) {
        timer = setTimeout(tick, 250);
        return;
      }
      last = sec;
      const p = split(ms);
      nums.d.textContent = String(p.d);
      nums.h.textContent = two(p.h);
      nums.m.textContent = two(p.m);
      nums.s.textContent = two(p.s);
      el.classList.toggle("urgent", ms > 0 && ms < 864e5);
      el.classList.toggle("past", ms <= 0);
      status.textContent = ms <= 0 ? L("\u0627\u0646\u062A\u0647\u0649 \u0645\u0648\u0639\u062F \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646", "The exam time has passed") : ms < 36e5 ? L("\u0623\u0642\u0644 \u0645\u0646 \u0633\u0627\u0639\u0629: \u0631\u0627\u062C\u0639 \u0627\u0644\u0645\u0644\u062E\u0635 \u0641\u0642\u0637", "Under one hour: review your summary only") : ms < 864e5 ? L("\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u062E\u0644\u0627\u0644 24 \u0633\u0627\u0639\u0629", "Exam within 24 hours") : L(`\u0627\u0644\u0645\u062A\u0628\u0642\u064A ${p.d} \u064A\u0648\u0645 \u0648${p.h} \u0633\u0627\u0639\u0629`, `${p.d} days and ${p.h} hours remaining`);
      if (e.created && barBox) bar.style.width = Math.max(0, Math.min(100, (Date.now() - e.created) / Math.max(1, tgt - e.created) * 100)).toFixed(1) + "%";
      if (ms > 0) timer = setTimeout(tick, 250);
    };
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && el.isConnected) {
        clearTimeout(timer);
        tick();
      }
    });
    tick();
    return el;
  }
  async function countdownBoard({ prompt = false } = {}) {
    const now = Date.now();
    const up = (await exams()).filter((e) => targetOf(e).getTime() > now).sort((a, c) => targetOf(a) - targetOf(c));
    if (!up.length) return prompt ? h(
      "div",
      { class: "xcd" },
      h("div", { class: "xcd-t" }, L("\u062D\u062F\u0651\u062F \u0645\u0648\u0639\u062F \u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u0627\u062F\u0629", "Set a subject exam date")),
      h("div", { class: "small" }, L("\u0627\u0643\u062A\u0628 \u0645\u0648\u0639\u062F \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0627\u0644\u0630\u064A \u0623\u0639\u0644\u0646\u062A\u0647 \u0627\u0644\u062C\u0627\u0645\u0639\u0629 (\u0627\u0644\u0645\u0627\u062F\u0629 \u0648\u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0648\u0627\u0644\u0633\u0627\u0639\u0629) \u0648\u0633\u064A\u0638\u0647\u0631 \u0647\u0646\u0627 \u0627\u0644\u0639\u062F\u0651 \u0627\u0644\u062A\u0646\u0627\u0632\u0644\u064A \u0628\u0627\u0644\u062B\u0627\u0646\u064A\u0629.", "Enter the exam date your university announced (subject, date, time) and a live countdown will appear here.")),
      h("button", { class: "btn", type: "button", onclick: () => {
        window.APEX_HUB_TAB = "exams";
        location.hash = "#/today";
      } }, L("\u0625\u0636\u0627\u0641\u0629 \u0645\u0648\u0639\u062F \u0627\u0645\u062A\u062D\u0627\u0646", "Add exam date"))
    ) : null;
    const box = h("div", { class: "xcd-board" }, countdownCard(up[0], { big: true }));
    up.slice(1, 4).forEach((e) => {
      const t = targetOf(e).getTime();
      const line = h("div", { class: "xcd-row" }, h("span", { class: "grow" }, e.name), h("b", { style: { direction: "ltr" } }));
      const b = line.lastChild;
      const tk = () => {
        if (!line.isConnected && line.__s) return;
        line.__s = line.isConnected;
        const p = split(t - Date.now());
        b.textContent = `${p.d}d ${two(p.h)}:${two(p.m)}:${two(p.s)}`;
        setTimeout(tk, 1e3 - Date.now() % 1e3);
      };
      tk();
      box.append(line);
    });
    return box;
  }
};
