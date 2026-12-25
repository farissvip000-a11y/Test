window.apexAdultBlocked = (function() {
  var EN = ["porn", "porno", "pornhub", "pronhub", "pornography", "xxx", "nude", "nudes", "nudity", "naked", "sex", "sexual", "sexy", "sexting", "erotic", "erotica", "fuck", "fucking", "fucked", "dick", "dildo", "cock", "penis", "vagina", "pussy", "boobs", "boob", "tits", "titties", "nipple", "nipples", "nsfw", "hentai", "fetish", "bdsm", "orgy", "blowjob", "handjob", "anal", "horny", "topless", "stripper", "escort", "hooker", "prostitute", "prostitution", "masturbation", "masturbate", "onlyfans", "milf", "incest", "rape", "bukkake", "cumshot", "gangbang", "threesome", "lesbian", "genitals", "genitalia", "bondage", "camgirl", "cum"];
  var AR = ["\u0633\u0643\u0633", "\u0633\u0643\u0633\u064A", "\u0646\u0627\u0643", "\u0646\u064A\u0643", "\u0646\u064A\u0643\u0647", "\u0645\u0646\u064A\u0648\u0643", "\u0645\u0635", "\u0644\u062D\u0633", "\u0643\u0633", "\u0632\u0628", "\u0642\u0636\u064A\u0628", "\u0645\u0647\u0628\u0644", "\u0634\u0631\u062C", "\u0637\u064A\u0632", "\u0628\u0632\u0627\u0632", "\u0646\u0647\u0648\u062F", "\u062E\u0648\u0644", "\u0634\u0631\u0645\u0648\u0637\u0647", "\u0639\u0627\u0647\u0631\u0647", "\u0645\u062A\u0646\u0627\u0643", "\u0627\u063A\u062A\u0635\u0627\u0628", "\u0627\u0639\u0631\u0627\u0621", "\u0627\u0628\u0627\u062D\u064A", "\u0627\u0628\u0627\u062D\u064A\u0647", "\u0628\u0648\u0631\u0646", "\u0628\u0648\u0631\u0646\u0648", "\u062C\u0646\u0633\u064A", "\u062C\u0646\u0633\u064A\u0647", "\u062C\u0646\u0633\u0649", "\u0627\u063A\u0631\u0627\u0621", "\u0641\u0627\u0636\u062D", "\u062E\u0644\u0627\u0639\u064A", "\u0632\u0646\u0627", "\u0644\u0648\u0627\u0637", "\u0644\u0648\u0637\u064A", "\u0645\u0645\u062D\u0648\u0646\u0647", "\u0642\u062D\u0628\u0647", "\u0642\u062D\u0628\u0629", "\u062F\u064A\u0648\u062B", "\u0643\u0633\u0645\u0643", "\u0643\u0633\u062E\u062A\u0643"];
  var PIECE = /(.)\1+/g;
  var norm = function(x) {
    return String(x || "").normalize("NFKC").toLowerCase().replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2060-\u206F\u00AD]/g, "").replace(/[أإآ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/@/g, "a").replace(/\$/g, "s").replace(/[!|]/g, "i").replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/8/g, "b").replace(/9/g, "q").replace(/[^a-z\u0621-\u064a]+/g, " ");
  };
  var collapse = function(t) {
    return t.replace(PIECE, "$1");
  };
  var key = function(t) {
    return Array.from(t).sort().join("");
  };
  var INNO = { pear: 1, pare: 1, reap: 1, spear: 1, dune: 1, dunes: 1, lana: 1, nala: 1 };
  var TERMS = Array.from(new Set(EN.concat(AR).map(function(t) {
    return collapse(norm(t));
  })));
  return function(text, opts) {
    var deep = !(opts && opts.deep === false);
    var toks = norm(text).split(" ").filter(Boolean).map(collapse);
    var C = toks.join("");
    var RC = Array.from(C).reverse().join("");
    if (!C) return false;
    for (var i = 0; i < TERMS.length; i++) {
      var t = TERMS[i], L = t.length, long = L >= 5;
      if (C === t || RC === t) return true;
      for (var j = 0; j < toks.length; j++) {
        var k = toks[j];
        if (k === t || Array.from(k).reverse().join("") === t) return true;
        if ((long || L === 4) && Math.abs(k.length - L) <= (long ? 1 : 0) && !INNO[k] && key(k) === key(t)) return true;
      }
      if (long && (C.indexOf(t) >= 0 || RC.indexOf(t) >= 0)) return true;
      if (long && deep) {
        var kt = key(t);
        for (var a = 0; a < toks.length; a++) {
          var run = "";
          for (var b = a; b < toks.length && toks[b].length <= 2; b++) run += toks[b];
          for (var w = 0; w + L <= run.length; w++) if (key(run.substr(w, L)) === kt) return true;
        }
      }
    }
    return false;
  };
})();
window.apexSplitAdts = /* @__PURE__ */ (function() {
  return function splitAdts(bytes, segSec) {
    const RATES = [96e3, 88200, 64e3, 48e3, 44100, 32e3, 24e3, 22050, 16e3, 12e3, 11025, 8e3, 7350];
    const frames = [];
    let p = 0, t = 0;
    while (p + 7 <= bytes.length) {
      if (bytes[p] !== 255 || (bytes[p + 1] & 240) !== 240) {
        p++;
        continue;
      }
      const rate = RATES[bytes[p + 2] >> 2 & 15] || 44100;
      const len = (bytes[p + 3] & 3) << 11 | bytes[p + 4] << 3 | bytes[p + 5] >> 5;
      if (len < 7 || p + len > bytes.length) break;
      frames.push({ start: p, len, t });
      t += 1024 / rate;
      p += len;
    }
    const out = [];
    let cur = null;
    for (const f of frames) {
      if (!cur || f.t - cur.t0 >= segSec) {
        if (cur) out.push(cur);
        cur = { t0: f.t, from: f.start, to: f.start + f.len };
      } else cur.to = f.start + f.len;
    }
    if (cur) out.push(cur);
    return out.map((c) => ({ offset: c.t0, bytes: bytes.subarray(c.from, c.to) }));
  };
})();
(function() {
  var A = { "assets/illustrations/welcome.svg": "assets/illustrations/welcome.svg", "assets/illustrations/empty-library.svg": "assets/illustrations/empty-library.svg", "assets/illustrations/empty-generic.svg": "assets/illustrations/empty-generic.svg", "assets/illustrations/pomodoro.svg": "assets/illustrations/pomodoro.svg", "assets/illustrations/achievement.svg": "assets/illustrations/achievement.svg", "assets/illustrations/empty-flashcards.svg": "assets/illustrations/empty-flashcards.svg", "assets/illustrations/empty-planner.svg": "assets/illustrations/empty-planner.svg", "assets/misc/inline-1.svg": "assets/misc/inline-1.svg", "assets/icons/icon-maskable.svg": "assets/icons/icon-maskable.svg", "assets/icons/logo.svg": "assets/icons/logo.svg", "assets/icons/icon.svg": "assets/icons/icon.svg" };
  var m = function(v) {
    return typeof v === "string" && A[v] || v;
  };
  var d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  Object.defineProperty(HTMLImageElement.prototype, "src", { get: d.get, set: function(v) {
    d.set.call(this, m(v));
  }, configurable: true });
  var sa = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(k, v) {
    return sa.call(this, k, k === "src" && this instanceof HTMLImageElement ? m(v) : v);
  };
})();
var __d = {}, __c = {};
function __r(k) {
  if (__c[k]) return __c[k];
  if (!__d[k]) throw new Error("module not found " + k);
  var e = __c[k] = {};
  __d[k](e);
  return e;
}
window.__r = __r;
window.apexSelfTest = function() {
  return __r("js/services/ai-generate.js").apexSelfTest.apply(null, arguments);
};
__d["js/services/study-tracker.js"] = function(exports) {
  "use strict";
  const db = __r("js/database/db.js");
  const { unionMs } = __r("js/services/stats-calc.js");
  const IDLE_MS = 5 * 60 * 1e3, TICK_MS = 5e3, FLUSH_MS = 15e3, MIN_MS = 3e3;
  let lastAct = Date.now(), seg = null, timer = 0, busy = Promise.resolve();
  const live = () => !document.hidden && Date.now() - lastAct < IDLE_MS;
  const same = (a, b) => !!a && !!b && a.kind === b.kind && a.refId === b.refId;
  function ctxOf(hash) {
    const parts = (hash || location.hash || "").replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
    const [r, a] = parts, last = parts.length > 1 ? parts[parts.length - 1] : null;
    if (r === "library" && a === "doc" && parts[2]) return { kind: "doc", refId: parts[2] };
    if (r === "notes") return { kind: "note", refId: a || "all" };
    if (r === "exams") return { kind: "exam", refId: last || "all" };
    if (r === "flashcards") return { kind: "deck", refId: parts[2] || "all" };
    if (r === "ai") return { kind: "ai", refId: "ai" };
    return null;
  }
  const run = (fn) => {
    busy = busy.then(fn, fn).catch(() => {
    });
    return busy;
  };
  async function writeSeg(s) {
    const dur = s.last - s.start;
    if (dur < MIN_MS) return;
    const rec = { start: s.start, end: s.last, duration: dur, source: "reading", kind: s.ctx.kind, refId: s.ctx.refId, subjectId: null, taskId: null, documentId: s.ctx.kind === "doc" ? s.ctx.refId : null };
    if (s.id) await db.put("sessions", { ...rec, id: s.id });
    else {
      const id = "ses_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      await db.create("sessions", { ...rec, id }, "ses");
      s.id = id;
    }
    window.dispatchEvent(new Event("study-saved"));
  }
  function startTimer() {
    if (!timer) timer = setInterval(tick, TICK_MS);
  }
  function stopTimer() {
    clearInterval(timer);
    timer = 0;
  }
  function tick() {
    if (!seg) return stopTimer();
    if (!live()) return closeSeg();
    const now = Date.now();
    seg.last = Math.max(seg.last, Math.min(now, lastAct + TICK_MS));
    if (now - (seg.flushed || seg.start) >= FLUSH_MS) {
      seg.flushed = now;
      const s = seg;
      run(() => writeSeg(s));
    }
  }
  function openSeg(c) {
    const now = Date.now();
    seg = { ctx: c, start: now, last: now, id: null, flushed: now };
    startTimer();
  }
  function closeSeg() {
    const s = seg;
    seg = null;
    stopTimer();
    if (s) run(() => writeSeg(s));
  }
  function onRoute() {
    const c = ctxOf();
    if (seg && same(seg.ctx, c) && live()) return;
    closeSeg();
    if (c && live()) openSeg(c);
  }
  const act = () => {
    lastAct = Date.now();
    if (!seg && !document.hidden) {
      const c = ctxOf();
      if (c) openSeg(c);
    }
  };
  ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "touchmove", "scroll"].forEach((e) => document.addEventListener(e, act, { capture: true, passive: true }));
  window.addEventListener("hashchange", onRoute);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) closeSeg();
    else {
      lastAct = Date.now();
      onRoute();
    }
  });
  window.addEventListener("pagehide", closeSeg);
  window.addEventListener("apexrun-time", (e) => {
    const ms = Number(e.detail && e.detail.ms) || 0;
    if (ms < MIN_MS) return;
    const end = Date.now();
    run(() => db.create("sessions", { start: end - ms, end, duration: ms, source: "reading", kind: "game", refId: "apexrun", subjectId: null, taskId: null, documentId: null }, "ses").then(() => window.dispatchEvent(new Event("study-saved"))));
  });
  async function total(kind, refId) {
    const all = await db.getAll("sessions");
    return unionMs(all.filter((x) => x.source === "reading" && x.kind === kind && x.refId === refId));
  }
  window.apexStudy = { total, touch: () => act() };
  onRoute();
};
__d["js/app.js"] = function(exports) {
  "use strict";
  const L = (a, e) => document.documentElement.lang === "ar" ? a : e;
  __r("js/services/study-tracker.js");
  const { openDB } = __r("js/database/db.js");
  const db = __r("js/database/db.js");
  const { loadPrefs, getPrefs, setPref, onPrefs } = __r("js/services/prefs.js");
  const { setLang, t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { h } = __r("js/services/utils.js");
  const { startRouter, setNavListener, go, refresh, loadQuality } = __r("js/router.js");
  const { modal, formDialog, toast } = __r("js/components/ui.js");
  const { syncTaskReminders, syncReviewReminder } = __r("js/services/notify.js");
  try {
    __r("js/services/academic-core.js").init();
  } catch (e) {
    console.warn("academic-core init failed", e);
  }
  const MAIN = [
    ["home", "home", "nav_home"],
    ["library", "library", "nav_library"],
    ["flashcards", "cards", "nav_flashcards"],
    ["mindstudio", "map", "nav_mindstudio"]
  ];
  const MORE_GROUPS = [
    ["\u062A\u0639\u0644\u0651\u0645", "Learn", [["anatomy", "user", "nav_anatomy"], ["lectures", "mic", "nav_lectures"], ["audiolec", "audiolec", "nav_audiolec"], ["exams", "exam", "nav_exams"], ["ai", "ai", "nav_ai"]]],
    ["\u062A\u0646\u0638\u064A\u0645", "Organize", [["today", "target", "nav_today"], ["planner", "planner", "nav_planner"], ["notes", "note", "nav_notes"], ["pomodoro", "timer", "nav_pomodoro"], ["stats", "stats", "nav_stats"], ["search", "search", "nav_search"]]],
    ["\u0645\u062C\u062A\u0645\u0639", "Community", [["social", "target", "nav_social"]]],
    ["\u062D\u0633\u0627\u0628", "Account", [["profile", "user", "nav_profile"], ["settings", "settings", "nav_settings"], ["help", "info", "nav_help"], ["backup", "backup", "nav_backup"]]]
  ];
  const MORE = MORE_GROUPS.flatMap((g) => g[2]);
  function applyTheme() {
    var _a;
    const { theme } = getPrefs();
    document.documentElement.classList.add("theme-switching");
    document.documentElement.dataset.theme = theme;
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove("theme-switching")));
    (_a = document.querySelector('meta[name="theme-color"]')) == null ? void 0 : _a.setAttribute("content", theme === "dark" ? "#0A1020" : "#172554");
  }
  function paintOfflineIndicator(online = navigator.onLine) {
    const el = document.getElementById("offline-indicator");
    if (!el) return;
    const ar = getLang() === "ar";
    el.hidden = !!online;
    document.documentElement.classList.toggle("is-offline", !online);
    const title = el.querySelector(".ds-state__title");
    const body = el.querySelector(".ds-state__body");
    if (title) title.textContent = ar ? "\u0623\u0646\u062A \u063A\u064A\u0631 \u0645\u062A\u0635\u0644 \u0628\u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A" : "You are offline";
    if (body) body.textContent = ar ? "\u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0627\u0644\u0628\u062D\u062B \u0627\u0644\u0645\u062D\u0644\u064A \u062A\u0639\u0645\u0644\u061B \u0645\u0632\u0627\u064A\u0627 Gemini \u0648\u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u062A\u0646\u062A\u0638\u0631 \u0639\u0648\u062F\u0629 \u0627\u0644\u0627\u062A\u0635\u0627\u0644." : "Library, cards and local search still work; Gemini and sending wait for connection.";
  }
  window.__apexPaintOffline = paintOfflineIndicator;
  let __apexProbeAt = 0;
  async function __apexProbeOnline() {
    const now = Date.now();
    if (now - __apexProbeAt < 8e3) return;
    __apexProbeAt = now;
    try {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 3500);
      const r = await fetch("manifest.json?probe=" + now, { cache: "no-store", signal: ctl.signal });
      clearTimeout(to);
      if (r.ok) paintOfflineIndicator(true);
    } catch (e) {
    }
  }
  window.addEventListener("online", () => paintOfflineIndicator(true));
  window.addEventListener("offline", () => {
    paintOfflineIndicator(false);
    __apexProbeOnline();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !navigator.onLine) __apexProbeOnline();
  });
  window.__apexAutosave = (kind) => {
    try {
      localStorage.setItem("apex.autosave.at", String(Date.now()));
    } catch (e) {
    }
    let pill = document.getElementById("apex-autosave-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "apex-autosave-pill";
      pill.setAttribute("role", "status");
      pill.style.cssText = "position:fixed;inset-inline-start:10px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:60;background:var(--surface,#fff);color:var(--text,#111);border:1px solid var(--border,#ddd);border-radius:999px;padding:4px 10px;font-size:.72rem;box-shadow:0 2px 10px rgba(0,0,0,.15);pointer-events:none";
      document.body.append(pill);
    }
    const t2 = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    pill.textContent = (getLang() === "ar" ? "\u2713 \u062D\u064F\u0641\u0638 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 " : "\u2713 Autosaved on your device ") + t2;
    pill.hidden = false;
    clearTimeout(pill.__h);
    pill.__h = setTimeout(() => {
      pill.hidden = true;
    }, 6e3);
  };
  function buildNav(active) {
    const side = document.getElementById("sidebar");
    side.textContent = "";
    side.append(
      h("div", { class: "brand" }, h("img", { src: "assets/icons/icon.svg", alt: "" }), h("div", null, h("b", null, "APEX 27"), h("small", null, t("tagline")))),
      ...MAIN.map(([r, ic, k]) => navItem(r, ic, k, active)),
      runBtn("nav-item"),
      h("div", { class: "nav-sep" }),
      ...MORE.map(([r, ic, k]) => navItem(r, ic, k, active))
    );
    const bottom = document.getElementById("bottomnav");
    bottom.textContent = "";
    const SHORT = { home: ["\u0627\u0644\u064A\u0648\u0645", "Today"], library: ["\u0627\u0644\u0645\u0643\u062A\u0628\u0629", "Library"], flashcards: ["\u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629", "Review"], mindstudio: ["Mind Studio", "Mind Studio"] };
    MAIN.forEach(([r, ic, k]) => bottom.append(h("button", { class: r === active ? "active" : "", "aria-current": r === active ? "page" : null, "aria-label": t(k), onclick: () => go(r), html: icon(ic) + `<span>${L(SHORT[r][0], SHORT[r][1])}</span>` })));
    const runB = runBtn("");
    runB.id = "ax273-run";
    bottom.append(runB);
    const moreActive = MORE.some(([r]) => r === active);
    bottom.append(h("button", { class: moreActive ? "active" : "", "aria-haspopup": "dialog", "aria-label": t("nav_more"), onclick: () => openMore(), html: icon("more") + `<span>${L("\u0627\u0644\u0645\u0632\u064A\u062F", "More")}</span>` }));
  }
  const runBtn = (cls) => h("button", { class: cls + " run-launch", type: "button", "aria-label": "APEX RUN", onclick: () => {
    if (window.apexRunOpen) window.apexRunOpen();
    else toast(L("APEX RUN \u0644\u0645 \u064A\u064F\u062D\u0645\u064E\u0651\u0644 \u0628\u0639\u062F", "APEX RUN did not load"), "err");
  }, html: '<span class="run-ic" aria-hidden="true">\u{1F3AE}</span><span>APEX RUN</span>' });
  const navItem = (r, ic, k, active) => h("button", { class: "nav-item" + (r === active ? " active" : ""), "aria-current": r === active ? "page" : null, onclick: () => go(r), html: icon(ic) + `<span>${t(k)}</span>` });
  function openMore() {
    const m = modal({
      title: t("nav_more"),
      // v5.339 (Fariss 2026-12-24 «امسح زر ميزات»): no features button anywhere —
      // not floating, not in More. The features themselves stay in their places.
      body: h("div", { class: "more-groups" }, MORE_GROUPS.map(([ar, en, items]) => h("section", { class: "more-group", "aria-label": L(ar, en) }, h("h3", { class: "more-group-title" }, L(ar, en)), items.map(([r, ic, k]) => h("button", { class: "more-row", type: "button", onclick: () => {
        m.close();
        go(r);
      }, html: icon(ic) + `<span>${t(k)}</span>` }))))),
      actions: [{ label: t("close"), kind: "ghost" }]
    });
  }
  let lastActive = "home";
  setNavListener((name) => {
    lastActive = name;
    buildNav(name);
  });
  async function askDevice() {
    const ar = getLang() === "ar";
    const r = await formDialog({
      title: ar ? "\u0623\u064A \u062C\u0647\u0627\u0632 \u062A\u0633\u062A\u062E\u062F\u0645\u061F" : "Which device do you use?",
      fields: [{
        name: "device",
        label: ar ? "\u0627\u062E\u062A\u0631 \u0646\u0648\u0639 \u0627\u0644\u062C\u0647\u0627\u0632 \u0644\u062A\u062C\u0631\u0628\u0629 \u0645\u0646\u0627\u0633\u0628\u0629" : "Pick your device type for the best experience",
        type: "select",
        value: "phone",
        options: [{ value: "phone", label: ar ? "\u0647\u0627\u062A\u0641" : "Phone" }, { value: "tablet", label: ar ? "\u062A\u0627\u0628\u0644\u062A" : "Tablet" }]
      }],
      submitLabel: ar ? "\u0645\u062A\u0627\u0628\u0639\u0629" : "Continue"
    });
    await setPref("deviceType", r && r.device === "tablet" ? "tablet" : r ? "phone" : "tablet");
    document.body.dataset.device = getPrefs().deviceType;
  }
  async function onboarding() {
    await askDevice();
    const r = await formDialog({
      title: t("welcome_title"),
      fields: [
        { name: "userName", label: t("your_name"), type: "text", value: "" },
        { name: "lang", label: t("language"), type: "select", value: getLang(), options: [{ value: "ar", label: "\u0627\u0644\u0639\u0631\u0628\u064A\u0629" }, { value: "en", label: "English" }] }
      ],
      submitLabel: t("get_started"),
      extra: h("img", { src: "assets/illustrations/welcome.svg", alt: "", style: { width: "100%", borderRadius: "16px" } })
    });
    await setPref("onboarded", true);
    if (r) {
      await setPref("userName", r.userName || "");
      if (r.lang !== getLang()) await setPref("lang", r.lang);
    }
  }
  async function registerSW() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    idle(async () => {
      try {
        const reg = await navigator.serviceWorker.register("service-worker.js", { updateViaCache: "none" });
        const check = () => {
          try {
            const last = +localStorage.getItem("apex-sw-check-at") || 0;
            if (Date.now() - last < 36e5) return; /* v5.391: SW update check at most hourly, was every 10min (~22KB gz each) */
            localStorage.setItem("apex-sw-check-at", String(Date.now()));
          } catch (e) {
          }
          reg.update().catch(() => {
          });
        };
        check();
        window.addEventListener("online", check);
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden) check();
        });
        const conn = navigator.connection || {};
        const autoLargeAllowed = !conn.saveData && (conn.type === "wifi" || conn.type === "ethernet") && !/(^|-)(slow-2g|2g|3g)$/.test(conn.effectiveType || "");
        window.__apexAutoLargeAllowed = autoLargeAllowed;
        const sendCacheMsgs = () => {
          const w = navigator.serviceWorker.controller || reg.active;
          if (!w) return;
          w.postMessage({ type: "apex-cache-optional", verifyOnly: !autoLargeAllowed });
          w.postMessage({ type: "apex-cache-anatomy", verifyOnly: !autoLargeAllowed });
        };
        sendCacheMsgs();
        navigator.serviceWorker.addEventListener("controllerchange", sendCacheMsgs, { once: true });
        const hadController = !!navigator.serviceWorker.controller;
        let apexUpdateAccepted = false;
        const showUpdateBanner = (worker, ver) => {
          if (!worker || document.getElementById("apex-update-banner")) return;
          const ar = getLang() === "ar";
          const vtxt = ver ? " v" + ver : "";
          const later = () => {
            bar.remove();
            setTimeout(() => showUpdateBanner(worker, ver), 6e5);
          };
          const bar = h(
            "div",
            { id: "apex-update-banner", role: "status" },
            h("span", null, ar ? "\u0648\u0635\u0644 \u062A\u062D\u062F\u064A\u062B APEX" + vtxt + " \u2014 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0645\u062D\u0641\u0648\u0638\u0629." : "APEX update" + vtxt + " ready \u2014 data untouched."),
            h("button", { class: "btn", type: "button", onclick: () => {
              apexUpdateAccepted = true;
              worker.postMessage({ type: "apex-skip-waiting" });
            } }, ar ? "\u062D\u062F\u0651\u062B \u0627\u0644\u0622\u0646" : "Update now"),
            h("button", { class: "btn secondary", type: "button", onclick: later }, ar ? "\u0644\u0627\u062D\u0642\u064B\u0627" : "Later"),
            h("button", { class: "apex-update-x", type: "button", "aria-label": ar ? "\u0625\u062E\u0641\u0627\u0621 \u062A\u0646\u0628\u064A\u0647 \u0627\u0644\u062A\u062D\u062F\u064A\u062B" : "Dismiss update notice", onclick: later }, "\u2715")
          );
          document.body.append(bar);
        };
        navigator.serviceWorker.addEventListener("message", (e) => {
          if (e.data && e.data.type === "apex-update-ready" && e.source) {
            try {
              e.source.postMessage({ type: "apex-update-hold" });
            } catch (err) {
            }
            showUpdateBanner(e.source, e.data.version);
          }
        });
        if (reg.waiting && navigator.serviceWorker.controller) {
          showUpdateBanner(reg.waiting, null);
          const w8 = reg.waiting;
          setTimeout(() => {
            if (document.getElementById("apex-update-banner")) {
              apexUpdateAccepted = true;
              w8.postMessage({ type: "apex-skip-waiting" });
            }
          }, 8e3);
        }
        reg.addEventListener("updatefound", () => {
          const w = reg.installing;
          if (!w) return;
          w.addEventListener("statechange", () => {
            if (w.state === "installed" && navigator.serviceWorker.controller) showUpdateBanner(w, null);
          });
        });
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (apexUpdateAccepted) {
            location.reload();
            return;
          }
          if (hadController) {
            try {
              if (!sessionStorage.getItem("apex-sw-reloaded")) {
                sessionStorage.setItem("apex-sw-reloaded", "1");
                location.reload();
              }
            } catch (e) {
              location.reload();
            }
          }
        });
        try {
          const ctrl = navigator.serviceWorker.controller;
          if (ctrl) {
            const ch = new MessageChannel();
            ch.port1.onmessage = (e) => {
              const ver = e.data && e.data.version;
              if (!ver) return;
              const seen = localStorage.getItem("apex-sw-seen-version");
              localStorage.setItem("apex-sw-seen-version", ver);
              const isUpdate = seen && seen !== ver || !seen && e.data && e.data.reused > 0;
              if (isUpdate && !document.getElementById("apex-updated-note")) {
                const ar = getLang() === "ar";
                const note = h(
                  "div",
                  { id: "apex-updated-note", role: "status" },
                  h("span", null, ar ? "\u062A\u0645 \u0627\u0644\u062A\u062D\u062F\u064A\u062B \u0625\u0644\u0649 APEX v" + ver + " \u2014 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0633\u0644\u064A\u0645\u0629." : "Updated to APEX v" + ver + " \u2014 your data is intact."),
                  h("button", { class: "apex-update-x", type: "button", "aria-label": ar ? "\u0625\u063A\u0644\u0627\u0642" : "Close", onclick: () => note.remove() }, "\u2715")
                );
                document.body.append(note);
                setTimeout(() => {
                  try {
                    note.remove();
                  } catch (e2) {
                  }
                }, 12e3);
              }
            };
            ctrl.postMessage({ type: "apex-get-status" }, [ch.port2]);
          }
        } catch (e) {
        }
      } catch (e) {
        console.warn("SW registration failed", e);
      }
    }, { timeout: 1e3 });
  }
  async function boot() {
    var _a, _b;
    const msg = document.getElementById("boot-msg");
    try {
      await openDB();
      try {
        ["apex.wb.lecture.v1", "apex_wb_gemini_tts", "apex_wb_langmode", "apex_wb_last"].forEach((k) => localStorage.removeItem(k));
      } catch (e) {
      }
      try {
        indexedDB.deleteDatabase("apex-wb-cache");
      } catch (e) {
      }
      await loadPrefs();
      setLang(getPrefs().lang);
      applyTheme();
      paintOfflineIndicator();
      if (!navigator.onLine) __apexProbeOnline();
      if ((_a = navigator.storage) == null ? void 0 : _a.persist) navigator.storage.persist().catch(() => {
      });
      document.body.dataset.ready = "1";
      await startRouter();
      (_b = document.getElementById("boot")) == null ? void 0 : _b.remove();
      window.__apexBootMs = Date.now() - (window.__apexBootStart || Date.now());
      try {
        __r("js/features/float/float-pomo.js").init();
      } catch (e) {
        console.warn("float pomodoro", e);
      }
      try {
        __r("js/features/lectures/lectures.js").init();
      } catch (e) {
        console.warn("lectures", e);
      }
      registerSW();
      (window.requestIdleCallback || ((f) => setTimeout(f, 900)))(() => {
        loadQuality().catch(() => {
        });
      });
      if (!getPrefs().onboarded) {
        await onboarding();
      } else if (!getPrefs().deviceType) {
        await askDevice();
      }
      document.body.dataset.device = getPrefs().deviceType || "";
      db.getAll("tasks").then(syncTaskReminders).catch(() => {
      });
      syncReviewReminder().catch(() => {
      });
      db.onChange(({ store }) => {
        window.__apexAutosave && window.__apexAutosave(store);
        if (store === "tasks") db.getAll("tasks").then(syncTaskReminders).catch(() => {
        });
      });
    } catch (e) {
      console.error(e);
      msg.style.color = "#fecaca";
      msg.style.cssText += ";opacity:1;max-width:480px;line-height:1.8;padding:0 16px";
      if (/IDBFactory|IndexedDB|denied|SecurityError/i.test(String(e && (e.message || e)))) {
        msg.innerHTML = '<b style="color:#fbbf24">\u0627\u0644\u0645\u062A\u0635\u0641\u062D \u064A\u0645\u0646\u0639 \u062D\u0641\u0638 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0633\u064A\u0627\u0642</b><br>\u0627\u0641\u062A\u062D \u0627\u0644\u0645\u0644\u0641 \u0641\u064A <b>Chrome</b> \u0628\u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0645\u0633\u0627\u0631 \u0641\u064A \u0634\u0631\u064A\u0637 \u0627\u0644\u0639\u0646\u0648\u0627\u0646\u060C \u0645\u062B\u0644\u0627\u064B: <b dir="ltr">file:///sdcard/Download/APEX_27.html</b><br>\u0648\u0644\u0627 \u062A\u0641\u062A\u062D\u0647 \u0645\u0646 \u0645\u062F\u064A\u0631 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0623\u0648 \u0645\u0646 \u0645\u0639\u0627\u064A\u0646\u0629 \u062F\u0627\u062E\u0644 \u062A\u0637\u0628\u064A\u0642 \u0622\u062E\u0631.<br><br><span dir="ltr">Storage is blocked here. Open the file in Chrome using its file:/// address.</span>';
      } else msg.textContent = "\u062D\u062F\u062B \u062E\u0637\u0623 \u0639\u0646\u062F \u0628\u062F\u0621 APEX. \u0623\u0639\u062F \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u061B \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0645\u062D\u0641\u0648\u0638\u0629. (" + e.message + ")";
      var rb = document.createElement("button");
      rb.textContent = "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629";
      rb.onclick = function() {
        location.reload();
      };
      msg.append(document.createElement("br"), rb);
    }
  }
  onPrefs((k) => {
    if (k === "lang") {
      setLang(getPrefs().lang);
      paintOfflineIndicator();
      buildNav(lastActive);
      refresh();
    }
    if (k === "theme") applyTheme();
  });
  window.addEventListener("error", (e) => console.error("Unhandled error", e.message));
  boot();
};
__d["js/features/float/float-pomo.js"] = function(exports) {
  "use strict";
  const db = __r("js/database/db.js");
  const { h, minutesToHM } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { getPrefs, setPref } = __r("js/services/prefs.js");
  const { showNow } = __r("js/services/notify.js");
  const { toast } = __r("js/components/ui.js");
  const KEY = "pomo-state", POS_KEY = "apex_float_pos", ON_KEY = "apex_float_on";
  const floatOn = () => localStorage.getItem(ON_KEY) !== "0";
  function applyVis() {
    const off = !floatOn() || onPomoPage() || document.body.classList.contains("an-split-on") || !!document.querySelector(".pdf-viewer,.ppt-viewer");
    if (!document.getElementById("fp-hide-style")) {
      const s = document.createElement("style");
      s.id = "fp-hide-style";
      s.textContent = 'html[data-fp-hidden="1"] .fp-root{display:none!important}';
      document.head.append(s);
    }
    document.documentElement.dataset.fpHidden = off ? "1" : "";
    if (root) root.style.setProperty("display", off ? "none" : "block", "important");
  }
  const R = 30, C = 2 * Math.PI * R;
  const ar = () => getLang() === "ar";
  let st = null, root = null, bubble = null, panel = null, timeEl = null, phaseEl = null, bigEl = null, ringEl = null, playBtn = null, skipBtn = null, ackBtn = null;
  let ringing = false, ringTimer = null, busy = false, drag = null, noiseBtn = null;
  const cfg = () => getPrefs().pomo;
  const durFor = (ph) => {
    const c = cfg();
    return (ph === "focus" ? c.focus : ph === "long" ? c.long : c.short) * 6e4;
  };
  const fresh = () => ({ phase: "focus", status: "idle", remainingMs: durFor("focus"), endsAt: null, startedAt: null, cycle: 0, subjectId: null, taskId: null, documentId: null, plannedMs: durFor("focus"), elapsedMs: 0 });
  const load = async () => {
    const s = await db.kvGet("stats", KEY, null);
    return s && s.phase ? s : fresh();
  };
  const save = () => db.kvSet("stats", KEY, st).catch(() => {
  });
  const remaining = () => !st ? 0 : st.status === "running" ? Math.max(0, st.endsAt - Date.now()) : st.remainingMs;
  const onPomoPage = () => (location.hash || "").startsWith("#/pomodoro");
  function soundOn() {
    return getPrefs().pomo.sound !== false;
  }
  function playBell() {
    const ctx = ensureCtx();
    if (!ctx || !soundOn()) return;
    const now = ctx.currentTime;
    [[523.25, 1, 2.6], [1046.5, 0.35, 1.9], [1568, 0.18, 1.4], [2093, 0.08, 0.9]].forEach(([f, a, dec]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(1e-4, now);
      g.gain.exponentialRampToValueAtTime(0.5 * a, now + 6e-3);
      g.gain.exponentialRampToValueAtTime(1e-4, now + dec);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + dec + 0.05);
    });
  }
  function playTick(isTock) {
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle";
    o.frequency.value = isTock ? 1250 : 1900;
    g.gain.setValueAtTime(1e-4, now);
    g.gain.exponentialRampToValueAtTime(0.32, now + 3e-3);
    g.gain.exponentialRampToValueAtTime(1e-4, now + 0.07);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.09);
  }
  let lastTickSec = -1;
  function tickLoop() {
    const c = cfg();
    if (!st || st.status !== "running" || c.tick !== true) {
      lastTickSec = -1;
      return;
    }
    const sec = Math.ceil(remaining() / 1e3);
    if (sec !== lastTickSec) {
      lastTickSec = sec;
      if (sec > 0) playTick(sec % 2 === 0);
    }
  }
  function beep() {
    playBell();
  }
  function startRing() {
    var _a;
    if (ringTimer) return;
    beep();
    (_a = navigator.vibrate) == null ? void 0 : _a.call(navigator, [300, 150, 300]);
    ringTimer = setInterval(() => {
      var _a2;
      beep();
      (_a2 = navigator.vibrate) == null ? void 0 : _a2.call(navigator, [300, 150, 300]);
    }, 2e3);
  }
  function stopRing() {
    var _a;
    clearInterval(ringTimer);
    ringTimer = null;
    ringing = false;
    (_a = navigator.vibrate) == null ? void 0 : _a.call(navigator, 0);
  }
  async function record(ms, completed) {
    const end = Date.now(), start0 = end - ms;
    await db.create("pomodoros", { start: start0, end, duration: ms, planned: st.plannedMs, kind: "focus", completed, subjectId: st.subjectId, taskId: st.taskId, documentId: st.documentId }, "pom");
    await db.create("sessions", { start: start0, end, duration: ms, subjectId: st.subjectId, taskId: st.taskId, documentId: st.documentId, source: "pomodoro" }, "ses");
    if (st.taskId) {
      const k = await db.get("tasks", st.taskId);
      if (k) await db.put("tasks", { ...k, workLog: [...k.workLog || [], { ts: end, minutes: Math.round(ms / 6e4), note: "" }], updated: end });
    }
  }
  function advance(completedFocus, auto) {
    const c = cfg();
    let next, cycle = st.cycle;
    if (st.phase === "focus") {
      if (completedFocus) cycle++;
      next = completedFocus && cycle % c.every === 0 ? "long" : "short";
    } else next = "focus";
    st = { ...st, phase: next, cycle, status: "idle", startedAt: null, endsAt: null, remainingMs: durFor(next), plannedMs: durFor(next), elapsedMs: 0 };
    save();
    if (auto && c.autoStart) start();
  }
  function start() {
    st.status = "running";
    st.startedAt = st.startedAt || Date.now();
    st.endsAt = Date.now() + st.remainingMs;
    save();
  }
  function pause() {
    st.remainingMs = remaining();
    st.elapsedMs = st.plannedMs - st.remainingMs;
    st.status = "paused";
    st.endsAt = null;
    save();
  }
  async function complete() {
    const wasFocus = st.phase === "focus";
    if (wasFocus) await record(st.plannedMs, true);
    showNow(t(wasFocus ? "focus_done_title" : "break_over_title"), t(wasFocus ? "focus_done_body" : "break_over_body"));
    advance(wasFocus, true);
    ringing = true;
    startRing();
  }
  const NOISE = ["off", "white", "pink", "brown"];
  const NOISE_LABEL = { off: ["\u0625\u064A\u0642\u0627\u0641", "Off"], white: ["\u0636\u0648\u0636\u0627\u0621 \u0628\u064A\u0636\u0627\u0621", "White noise"], pink: ["\u0636\u0648\u0636\u0627\u0621 \u0648\u0631\u062F\u064A\u0629", "Pink noise"], brown: ["\u0636\u0648\u0636\u0627\u0621 \u0628\u0646\u064A\u0629", "Brown noise"] };
  let actx = null, nSrc = null, nGain = null, nKind = null;
  const noiseBufs = {};
  function ensureCtx() {
    if (!actx) {
      try {
        actx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        return null;
      }
    }
    if (actx.state === "suspended") actx.resume().catch(() => {
    });
    return actx;
  }
  function noiseBuffer(kind) {
    if (noiseBufs[kind]) return noiseBufs[kind];
    const len = actx.sampleRate * 4, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === "white") d[i] = w * 0.5;
      else if (kind === "pink") {
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      } else {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
    }
    return noiseBufs[kind] = buf;
  }
  function noiseOff() {
    if (nSrc) {
      try {
        nSrc.stop();
      } catch (e) {
      }
      nSrc.disconnect();
      nSrc = null;
    }
    nKind = null;
  }
  function unlockNoise() {
    ensureCtx();
  }
  function syncNoise() {
    var _a;
    const c = cfg();
    const kind = NOISE.includes(c.noise) ? c.noise : "off";
    const want = kind !== "off" && st && st.status === "running" && st.phase === "focus";
    if (!want) return noiseOff();
    const ctx = ensureCtx();
    if (!ctx) return;
    const vol = Math.min(1, Math.max(0, Number((_a = c.noiseVol) != null ? _a : 0.35)));
    if (nKind !== kind || !nSrc) {
      noiseOff();
      nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuffer(kind);
      nSrc.loop = true;
      nGain = ctx.createGain();
      nGain.gain.value = vol;
      nSrc.connect(nGain);
      nGain.connect(ctx.destination);
      nSrc.start();
      nKind = kind;
    } else nGain.gain.value = vol;
  }
  async function cycleNoise() {
    const c = cfg();
    const next = NOISE[(NOISE.indexOf(c.noise || "off") + 1) % NOISE.length];
    unlockNoise();
    await setPref("pomo", { ...getPrefs().pomo, noise: next });
    syncNoise();
  }
  function paint() {
    applyVis();
    if (!root) return;
    root.style.display = onPomoPage() ? "none" : "";
    const rem = remaining(), total = st.plannedMs || durFor(st.phase) || 1;
    const m = Math.floor(rem / 6e4), s = Math.ceil(rem % 6e4 / 1e3);
    const mm = s === 60 ? m + 1 : m, ss = s === 60 ? 0 : s;
    const txt = `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
    timeEl.textContent = txt;
    bigEl.textContent = txt;
    phaseEl.textContent = t("phase_" + st.phase);
    ringEl.setAttribute("stroke-dashoffset", String(C * (1 - Math.max(0, Math.min(1, rem / total)))));
    root.classList.toggle("is-break", st.phase !== "focus");
    root.dataset.state = ringing ? "ring" : st.status === "running" ? "running" : "idle";
    const run = st.status === "running";
    playBtn.innerHTML = ringing ? icon("check") + `<span>${ar() ? "\u062A\u0645" : "Done"}</span>` : run ? icon("pause") + `<span>${ar() ? "\u0625\u064A\u0642\u0627\u0641" : "Pause"}</span>` : icon("play") + `<span>${ar() ? "\u062A\u0634\u063A\u064A\u0644" : "Start"}</span>`;
    playBtn.className = ringing || !run ? "primary" : "";
    ackBtn.hidden = !ringing;
    skipBtn.innerHTML = icon("skip") + `<span>${ar() ? "\u062A\u062E\u0637\u064A" : "Skip"}</span>`;
    bubble.setAttribute("aria-label", `${t("nav_pomodoro")} ${txt}`);
    const nk = NOISE.includes(cfg().noise) ? cfg().noise : "off";
    noiseBtn.innerHTML = icon("bell") + `<span>${NOISE_LABEL[nk][ar() ? 0 : 1]}</span>`;
  }
  async function refresh() {
    if (busy || !root) return;
    busy = true;
    try {
      st = await load();
      if (!onPomoPage() && st.status === "running" && remaining() <= 0 && !ringing) await complete();
      paint();
      syncNoise();
    } catch (e) {
      console.warn("float pomodoro", e);
    } finally {
      busy = false;
    }
  }
  function place(x, y) {
    const w = root.offsetWidth || 70, hh = root.offsetHeight || 70;
    const nav = document.getElementById("bottomnav");
    const navH = nav && getComputedStyle(nav).display !== "none" ? nav.offsetHeight : 0;
    const nx = Math.min(Math.max(4, x), window.innerWidth - w - 4);
    const ny = Math.min(Math.max(120, y), Math.max(120, window.innerHeight - navH - hh - 8));
    root.style.left = nx + "px";
    root.style.top = ny + "px";
    root.style.right = "auto";
    root.style.bottom = "auto";
    return { x: nx, y: ny };
  }
  function restorePos() {
    dock();
  }
  function dock() {
    if (!root) return;
    root.style.left = "";
    root.style.top = "";
    root.style.right = "";
    root.style.bottom = "";
    try {
      localStorage.removeItem(POS_KEY);
    } catch (e) {
    }
  }
  window.addEventListener("resize", () => {
    if (!root || !root.style.left) return;
    const nav = document.getElementById("bottomnav");
    const navH = nav && getComputedStyle(nav).display !== "none" ? nav.offsetHeight : 0;
    const p = place(root.offsetLeft, Math.min(root.offsetTop, window.innerHeight - navH - (root.offsetHeight || 56) - 8));
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(p));
    } catch (e) {
    }
  }, { passive: true });
  function build() {
    const style = document.createElement("style");
    style.id = "fp-style";
    style.textContent = `
    .fp-root{position:fixed;right:10px;bottom:96px;width:56px;height:56px;z-index:950;touch-action:none;user-select:none;-webkit-user-select:none;opacity:.9;transition:opacity .2s ease}.fp-root:active,.fp-root:focus-within{opacity:1}
    .fp-bubble{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;cursor:grab;
      background:radial-gradient(circle at 30% 25%,#9B82F0,#6948CC 55%,#2A1B5E);
      box-shadow:0 10px 26px rgba(105,72,204,.45),inset 0 1px 0 rgba(255,255,255,.35)}
    .fp-bubble:active{cursor:grabbing}
    .fp-root.is-break .fp-bubble{background:radial-gradient(circle at 30% 25%,#2CC3A2,#0E7C66 55%,#064E3B)}
    .fp-root[data-state=running] .fp-bubble{animation:fpFloat 4s ease-in-out infinite}
    .fp-root[data-state=ring] .fp-bubble{animation:fpShake .5s ease-in-out infinite}
    .fp-bubble svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);pointer-events:none}
    .fp-track{fill:none;stroke:rgba(255,255,255,.25);stroke-width:5}
    .fp-ring{fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;stroke-dasharray:${C};transition:stroke-dashoffset .9s linear}
    .fp-time{position:relative;color:#fff;font-weight:800;font-size:.85rem;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px rgba(0,0,0,.35);pointer-events:none}
    .fp-panel{position:absolute;bottom:82px;right:0;min-width:220px;background:var(--card-bg,#fff);color:var(--text,#0f172a);border:1px solid var(--border,#e5e7eb);border-radius:18px;padding:12px 14px;box-shadow:0 16px 40px rgba(2,6,23,.28);animation:fpPop .25s ease-out}
    .fp-panel[hidden]{display:none}
    .fp-phase{font-size:.8rem;opacity:.7;text-align:center}
    .fp-big{display:block;text-align:center;font-size:1.9rem;font-weight:700;font-variant-numeric:tabular-nums;margin:2px 0 8px}
    .fp-btns{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
    .fp-btns button{display:inline-flex;align-items:center;gap:4px;border:0;border-radius:12px;padding:8px 10px;min-height:44px;font:inherit;font-size:.85rem;font-weight:700;cursor:pointer;background:var(--accent-soft,#EFEAFB);color:var(--accent,#6948CC)}
    .fp-btns button.primary{background:var(--accent,#6948CC);color:#fff}
    .fp-btns button[hidden]{display:none}
    .fp-btns button svg{width:16px;height:16px}
    @keyframes fpFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
    @keyframes fpGlow{0%,100%{box-shadow:0 10px 26px rgba(105,72,204,.45)}50%{box-shadow:0 0 0 8px rgba(105,72,204,.12),0 10px 34px rgba(105,72,204,.7)}}
    @keyframes fpShake{0%,100%{rotate:0deg}25%{rotate:-9deg}75%{rotate:9deg}}
    @keyframes fpPop{from{opacity:0;transform:scale(.9) translateY(6px)}to{opacity:1;transform:none}}
    @media(max-width:600px){.fp-root{width:44px;height:44px;right:8px;bottom:calc(84px + env(safe-area-inset-bottom,0px));opacity:.78}.fp-time{font-size:.68rem}.fp-panel{bottom:52px}}
    .fp-root.mini{width:40px;height:40px;opacity:.65}.fp-root.mini .fp-time{font-size:.62rem}
    @media (prefers-reduced-motion: reduce){.fp-bubble{animation:none!important}}
  `;
    document.head.append(style);
    const svgHtml = `<svg viewBox="0 0 80 80" aria-hidden="true"><circle class="fp-track" cx="40" cy="40" r="${R}"/><circle class="fp-ring" cx="40" cy="40" r="${R}" stroke-dashoffset="${C}"/></svg>`;
    timeEl = h("span", { class: "fp-time" });
    phaseEl = h("span");
    bigEl = h("b", { class: "fp-big" });
    ringEl = null;
    bubble = h("div", { class: "fp-bubble", role: "button", tabindex: "0", "aria-label": ar() ? "\u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632" : "Focus timer", "aria-haspopup": "dialog", html: svgHtml });
    bubble.append(timeEl);
    ringEl = bubble.querySelector(".fp-ring");
    playBtn = h("button", { onclick: () => {
      unlockNoise();
      if (ringing) {
        stopRing();
        paint();
        return;
      }
      if (st.status === "running") pause();
      else start();
      paint();
    } });
    skipBtn = h("button", { onclick: async () => {
      const spent = st.plannedMs - remaining();
      if (st.phase === "focus" && st.status !== "idle" && spent >= 6e4) await record(spent, false);
      stopRing();
      advance(false, false);
      paint();
    } });
    ackBtn = h("button", { onclick: () => {
      stopRing();
      paint();
    }, html: icon("check") + `<span>${ar() ? "\u062A\u0645" : "Done"}</span>` });
    noiseBtn = h("button", { onclick: () => cycleNoise() });
    ackBtn.hidden = true;
    const miniBtn = h("button", { onclick: () => {
      root.classList.toggle("mini");
      try {
        localStorage.setItem("apex_float_mini", root.classList.contains("mini") ? "1" : "0");
      } catch (e) {
      }
    }, html: `<span>${ar() ? "\u062A\u0635\u063A\u064A\u0631" : "Mini"}</span>` });
    const openBtn = h("button", { onclick: () => {
      location.hash = "#/pomodoro";
    }, html: icon("timer") + `<span>${t("nav_pomodoro")}</span>` });
    panel = h(
      "div",
      { class: "fp-panel", hidden: true },
      h("div", { class: "fp-phase" }, phaseEl),
      bigEl,
      h("div", { class: "fp-btns" }, playBtn, skipBtn, ackBtn, noiseBtn, miniBtn, openBtn)
    );
    root = h("div", { class: "fp-root", "data-state": "idle" }, panel, bubble);
    document.body.append(root);
    bubble.addEventListener("pointerdown", (e) => {
      var _a;
      const r = root.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, moved: false };
      (_a = bubble.setPointerCapture) == null ? void 0 : _a.call(bubble, e.pointerId);
    });
    bubble.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      place(drag.l + dx, drag.t + dy);
    });
    const endDrag = () => {
      if (!drag) return;
      if (drag.moved) {
        const r = root.getBoundingClientRect();
        localStorage.setItem(POS_KEY, JSON.stringify({ x: r.left, y: r.top }));
      } else panel.hidden = !panel.hidden;
      drag = null;
    };
    bubble.addEventListener("pointerup", endDrag);
    bubble.addEventListener("pointercancel", () => {
      drag = null;
    });
    bubble.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        panel.hidden = !panel.hidden;
      }
    });
    restorePos();
    try {
      if (localStorage.getItem("apex_float_mini") === "1" || window.innerWidth <= 430) root.classList.add("mini");
    } catch (e) {
    }
  }
  function init() {
    if (document.getElementById("fp-style")) return;
    build();
    applyVis();
    refresh();
    const poll = async () => {
      if (!document.hidden) await refresh();
      setTimeout(poll, document.hidden ? 15e3 : st && st.status === "running" ? 1e3 : 4e3);
    };
    const tickPoll = () => {
      if (!document.hidden || st && st.status === "running" && cfg().tick === true) {
        applyVis();
        tickLoop();
      }
      setTimeout(tickPoll, document.hidden ? 2e3 : st && st.status === "running" ? cfg().tick === true ? 250 : 1e3 : 3e3);
    };
    poll();
    tickPoll();
    window.addEventListener("hashchange", () => {
      dock();
      if (!st) return;
      applyVis();
      paint();
    });
    window.addEventListener("popstate", applyVis);
    window.addEventListener("pageshow", applyVis);
    window.addEventListener("resize", () => {
      const r = root.getBoundingClientRect();
      place(r.left, r.top);
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refresh();
    });
  }
  exports.init = init;
  exports.isOn = floatOn;
  exports.setOn = (on) => {
    localStorage.setItem(ON_KEY, on ? "1" : "0");
    applyVis();
  };
  exports.unlockNoise = unlockNoise;
  exports.playBell = playBell;
  exports.syncNoise = syncNoise;
  exports.NOISE = NOISE;
  exports.NOISE_LABEL = NOISE_LABEL;
};
__d["js/components/charts.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "barChart", { enumerable: true, get: () => barChart });
  Object.defineProperty(exports, "lineChart", { enumerable: true, get: () => lineChart });
  Object.defineProperty(exports, "donut", { enumerable: true, get: () => donut });
  Object.defineProperty(exports, "heatmap", { enumerable: true, get: () => heatmap });
  const NS = "http://www.w3.org/2000/svg";
  const W = 640, H = 240, PAD = { l: 38, r: 12, t: 14, b: 30 };
  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  }
  function frame(max, ticks = 4) {
    let s = "";
    for (let i = 0; i <= ticks; i++) {
      const y = PAD.t + (H - PAD.t - PAD.b) * (1 - i / ticks);
      const val = max * i / ticks;
      const lab = Number.isInteger(val) ? val : val.toFixed(1);
      s += `<line class="grid" x1="${PAD.l}" x2="${W - PAD.r}" y1="${y}" y2="${y}"/><text x="${PAD.l - 6}" y="${y + 4}" text-anchor="end">${lab}</text>`;
    }
    return s;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function wrap(inner, label) {
    const d = document.createElement("div");
    d.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label || "chart")}">${inner}</svg>`;
    return d.firstElementChild;
  }
  function barChart(data, { label = "", unit = "", color } = {}) {
    const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
    const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
    const bw = iw / data.length;
    let s = frame(max);
    data.forEach((d, i) => {
      const bh = ih * (d.value / max);
      const x = PAD.l + i * bw + bw * 0.18;
      const y = PAD.t + ih - bh;
      s += `<rect class="bar" x="${x}" y="${y}" width="${bw * 0.64}" height="${Math.max(bh, d.value > 0 ? 2 : 0)}" rx="5" ${color ? `style="fill:${esc(color)}"` : ""}><title>${esc(d.label)}: ${d.value}${unit}</title></rect>`;
      if (data.length <= 16 || i % Math.ceil(data.length / 12) === 0) s += `<text x="${x + bw * 0.32}" y="${H - 10}" text-anchor="middle">${esc(d.label)}</text>`;
    });
    return wrap(s, label);
  }
  function lineChart(data, { label = "", unit = "", max: fixedMax } = {}) {
    const max = fixedMax || niceMax(Math.max(0, ...data.map((d) => d.value)));
    const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
    const step = data.length > 1 ? iw / (data.length - 1) : 0;
    const pts = data.map((d, i) => [PAD.l + (data.length > 1 ? i * step : iw / 2), PAD.t + ih * (1 - d.value / max)]);
    let s = frame(max);
    if (pts.length) {
      s += `<path class="area" d="M${pts[0][0]} ${PAD.t + ih} L${pts.map((p) => p.join(" ")).join(" L")} L${pts[pts.length - 1][0]} ${PAD.t + ih}z"/>`;
      s += `<path class="line" d="M${pts.map((p) => p.join(" ")).join(" L")}"/>`;
      pts.forEach((p, i) => {
        s += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--accent)"><title>${esc(data[i].label)}: ${data[i].value}${unit}</title></circle>`;
      });
      data.forEach((d, i) => {
        if (data.length <= 14 || i % Math.ceil(data.length / 10) === 0) s += `<text x="${pts[i][0]}" y="${H - 10}" text-anchor="middle">${esc(d.label)}</text>`;
      });
    }
    return wrap(s, label);
  }
  function donut(segments, { size = 160, center = "" } = {}) {
    const total = segments.reduce((a, s) => a + s.value, 0);
    const r = 60, c = 2 * Math.PI * r;
    let off = 0;
    let arcs = "";
    if (total === 0) arcs = `<circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--surface2)" stroke-width="22"/>`;
    else segments.forEach((s) => {
      const len = c * s.value / total;
      arcs += `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${esc(s.color)}" stroke-width="22" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"><title>${esc(s.label)}: ${s.value}</title></circle>`;
      off += len;
    });
    const d = document.createElement("div");
    d.innerHTML = `<svg viewBox="0 0 160 160" width="${size}" height="${size}" role="img">${arcs}<text x="80" y="86" text-anchor="middle" style="font-size:1.25rem;font-weight:800;fill:var(--text)">${esc(center)}</text></svg>`;
    return d.firstElementChild;
  }
  function heatmap(days) {
    var _a;
    const max = Math.max(1, ...days.map((d) => d.value));
    const wrap2 = document.createElement("div");
    wrap2.className = "heat";
    const first = (/* @__PURE__ */ new Date(((_a = days[0]) == null ? void 0 : _a.date) + "T00:00:00")).getDay();
    for (let i = 0; i < first; i++) {
      const pad = document.createElement("i");
      pad.style.visibility = "hidden";
      wrap2.append(pad);
    }
    days.forEach((d) => {
      const i = document.createElement("i");
      const r = d.value / max;
      i.className = d.value === 0 ? "" : r > 0.66 ? "l3" : r > 0.33 ? "l2" : "l1";
      i.title = `${d.date}: ${d.value}`;
      wrap2.append(i);
    });
    return wrap2;
  }
};
__d["js/components/ui.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "toast", { enumerable: true, get: () => toast });
  Object.defineProperty(exports, "modal", { enumerable: true, get: () => modal });
  Object.defineProperty(exports, "confirmDialog", { enumerable: true, get: () => confirmDialog });
  Object.defineProperty(exports, "formDialog", { enumerable: true, get: () => formDialog });
  Object.defineProperty(exports, "emptyState", { enumerable: true, get: () => emptyState });
  Object.defineProperty(exports, "iconBtn", { enumerable: true, get: () => iconBtn });
  Object.defineProperty(exports, "btn", { enumerable: true, get: () => btn });
  Object.defineProperty(exports, "pageHead", { enumerable: true, get: () => pageHead });
  Object.defineProperty(exports, "progressBar", { enumerable: true, get: () => progressBar });
  Object.defineProperty(exports, "tabs", { enumerable: true, get: () => tabs });
  Object.defineProperty(exports, "overflowMenu", { enumerable: true, get: () => overflowMenu });
  Object.defineProperty(exports, "bottomSheet", { enumerable: true, get: () => bottomSheet });
  Object.defineProperty(exports, "segmented", { enumerable: true, get: () => segmented });
  Object.defineProperty(exports, "sectionHeader", { enumerable: true, get: () => sectionHeader });
  Object.defineProperty(exports, "searchField", { enumerable: true, get: () => searchField });
  Object.defineProperty(exports, "skeleton", { enumerable: true, get: () => skeleton });
  Object.defineProperty(exports, "errorState", { enumerable: true, get: () => errorState });
  Object.defineProperty(exports, "guardAsync", { enumerable: true, get: () => guardAsync });
  const { h } = __r("js/services/utils.js");
  const { t } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  async function apexSocialAccount() {
    const ar = (document.documentElement.lang || "ar") !== "en";
    const load = (src) => new Promise((res, rej) => {
      const el = document.createElement("script");
      el.src = src;
      el.onload = () => res();
      el.onerror = () => rej(new Error("load_failed"));
      document.head.appendChild(el);
    });
    try {
      if (!window.ApexSocial) {
        if (!window.APEX_SOCIAL_CONFIG) await load("social-config.js");
        await load("social.js");
      }
      window.ApexSocial.openPanel();
    } catch {
      toast(ar ? "\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0631\u0628\u0637 \u0627\u0644\u062D\u0633\u0627\u0628. \u062A\u0623\u0643\u062F \u0645\u0646 \u0648\u062C\u0648\u062F social.js \u0628\u062C\u0627\u0646\u0628 index.html." : "Could not load account linking.", "err");
    }
  }
  window.apexSocialAccount = apexSocialAccount;
  function toast(msg, kind = "") {
    const box = document.getElementById("toasts");
    const safeMsg = window.ApexQuality && typeof msg === "string" ? window.ApexQuality.redactSecrets(msg) : msg;
    const el = h("div", { class: "toast " + kind }, safeMsg);
    box.append(el);
    setTimeout(() => el.remove(), 3200);
  }
  const _modalStack = [];
  function _closeAllModals() {
    while (_modalStack.length) _modalStack[_modalStack.length - 1].close();
  }
  addEventListener("hashchange", () => {
    if (_modalStack.length) _closeAllModals();
    if (window.ApexRun && document.querySelector(".arun")) window.ApexRun.close();
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && _modalStack.length) {
      e.stopPropagation();
      _modalStack[_modalStack.length - 1].close();
    }
  }, true);
  function modal({ title, body, actions = [], wide = false, onClose }) {
    if (title) {
      const dup = _modalStack.find((m) => m.title === title);
      if (dup) dup.close();
    }
    const back = h("div", { class: "modal-back" });
    const entry = { title, close: null };
    const close = () => {
      const i = _modalStack.indexOf(entry);
      if (i >= 0) _modalStack.splice(i, 1);
      back.remove();
      onClose && onClose();
    };
    entry.close = close;
    _modalStack.push(entry);
    const bar = h("div", { class: "actions form-actions" }, actions.map((a) => h("button", {
      class: "btn " + (a.kind || ""),
      type: "button",
      onclick: async (ev) => {
        const b = ev.currentTarget;
        if (b.disabled) return;
        b.disabled = true;
        b.classList.add("is-loading");
        try {
          if (a.onClick) {
            const r = await a.onClick(close);
            if (r === false) return;
          }
          if (!a.keepOpen) close();
        } finally {
          b.disabled = false;
          b.classList.remove("is-loading");
        }
      }
    }, a.label)));
    const box = h("div", { class: "modal" + (wide ? " wide" : ""), role: "dialog", "aria-modal": "true", "aria-label": title || void 0 }, title ? h("h2", null, title) : null, body, bar);
    back.append(box);
    back.addEventListener("mousedown", (e) => {
      if (e.target === back) close();
    });
    document.body.append(back);
    const first = box.querySelector("input,textarea,select");
    if (first) setTimeout(() => first.focus(), 30);
    return { close, box };
  }
  function confirmDialog(message, { danger = true, title } = {}) {
    return new Promise((resolve) => {
      let done = false;
      const fin = (v) => {
        if (!done) {
          done = true;
          resolve(v);
        }
      };
      modal({
        title: title || t("confirm"),
        body: h("p", null, message),
        onClose: () => fin(false),
        actions: [
          { label: t("cancel"), kind: "ghost", onClick: () => fin(false) },
          { label: t("confirm"), kind: danger ? "danger" : "", onClick: () => fin(true) }
        ]
      });
    });
  }
  function formDialog({ title, fields, submitLabel, extra }) {
    return new Promise((resolve) => {
      let done = false;
      const fin = (v) => {
        if (!done) {
          done = true;
          resolve(v);
        }
      };
      const inputs = {};
      const body = h("div", null, fields.map((f) => {
        var _a, _b;
        let el;
        if (f.type === "select") el = h("select", { id: "f_" + f.name }, f.options.map((o) => {
          var _a2;
          return h("option", { value: o.value, selected: String(o.value) === String((_a2 = f.value) != null ? _a2 : "") }, o.label);
        }));
        else if (f.type === "textarea") el = h("textarea", { id: "f_" + f.name, placeholder: f.placeholder || "" }, (_a = f.value) != null ? _a : "");
        else if (f.type === "checkbox") el = h("input", { id: "f_" + f.name, type: "checkbox", checked: !!f.value });
        else el = h("input", { id: "f_" + f.name, type: f.type || "text", value: (_b = f.value) != null ? _b : "", placeholder: f.placeholder || "", min: f.min, max: f.max, step: f.step });
        inputs[f.name] = el;
        return h("div", { class: "field" }, f.type === "checkbox" ? h("label", { class: "row" }, el, f.label) : [h("label", { for: "f_" + f.name }, f.label), el]);
      }), extra || null);
      modal({
        title,
        body,
        onClose: () => fin(null),
        actions: [
          { label: t("cancel"), kind: "ghost", onClick: () => fin(null) },
          { label: submitLabel || t("save"), onClick: () => {
            const out = {};
            for (const f of fields) {
              const el = inputs[f.name];
              let v = f.type === "checkbox" ? el.checked : el.value;
              if (f.type === "number") v = v === "" ? null : Number(v);
              if (f.required && (v === "" || v === null)) {
                el.focus();
                toast(t("field_required", { f: f.label }), "err");
                return false;
              }
              out[f.name] = typeof v === "string" ? v.trim() : v;
            }
            fin(out);
          } }
        ]
      });
    });
  }
  function emptyState(msg, img = "empty-generic", action) {
    return h(
      "div",
      { class: "empty ds-state ds-state--empty", role: "status" },
      h("img", { src: `assets/illustrations/${img}.svg`, alt: "" }),
      h("p", null, msg),
      action ? h("div", { class: "mt" }, action) : null
    );
  }
  const iconBtn = (name, label, onclick, cls = "") => h("button", { class: "btn icon " + cls, title: label, "aria-label": label, onclick, html: icon(name) });
  const guardAsync = (fn) => async (ev) => {
    const b = ev && ev.currentTarget;
    if (b && b.disabled) return;
    const r = fn(ev);
    if (r && typeof r.then === "function" && b) {
      b.disabled = true;
      b.classList.add("is-loading");
      try {
        await r;
      } finally {
        b.disabled = false;
        b.classList.remove("is-loading");
      }
    }
    return r;
  };
  const btn = (label, onclick, { kind = "", ic } = {}) => h("button", { class: "btn " + kind, type: "button", onclick: guardAsync(onclick), html: (ic ? icon(ic) : "") + `<span>${label.replace(/[&<>]/g, "")}</span>` });
  const pageHead = (title, sub, ...actions) => h("div", { class: "page-head" }, h("div", { class: "grow" }, h("h1", null, title), sub ? h("div", { class: "sub" }, sub) : null), ...actions);
  const progressBar = (pct, cls = "") => h("div", { class: "progress " + cls }, h("i", { style: { width: `${Math.max(0, Math.min(100, pct))}%` } }));
  function tabs(items, active, onSelect) {
    return h("div", { class: "tabs" }, items.map((it) => h("button", { class: "tab" + (it.id === active ? " active" : ""), onclick: () => onSelect(it.id) }, it.label)));
  }
  function overflowMenu(items, { label } = {}) {
    const ar = (document.documentElement.lang || "ar") !== "en";
    const open = () => {
      const m = modal({ title: label || (ar ? "\u0627\u0644\u0645\u0632\u064A\u062F" : "More"), body: h("div", null, items.filter(Boolean).map((it) => h("button", {
        class: "ds-menu-item" + (it.danger ? " danger" : ""),
        type: "button",
        onclick: async () => {
          m.close();
          if (it.run) await it.run();
        },
        html: (it.icon ? icon(it.icon) : "") + `<span>${String(it.label).replace(/[&<>]/g, "")}</span>`
      }))), actions: [{ label: t("close"), kind: "ghost" }] });
    };
    return h("button", { class: "ds-overflow-btn", type: "button", "aria-label": label || t("more"), "aria-haspopup": "dialog", onclick: open, html: icon("more") });
  }
  function bottomSheet({ title, body, actions = [] }) {
    return modal({ title, body, actions });
  }
  function segmented(items, active, onSelect) {
    return h("div", { class: "ds-segmented", role: "tablist" }, items.map((it) => h("button", {
      class: "ds-seg-item",
      type: "button",
      role: "tab",
      "aria-selected": String(it.id === active),
      onclick: () => onSelect(it.id)
    }, it.label)));
  }
  function sectionHeader(title, action) {
    return h("div", { class: "ds-section-head" }, h("h2", { class: "grow" }, title), action || null);
  }
  function searchField({ value = "", placeholder = "", onInput, label } = {}) {
    const ar = (document.documentElement.lang || "ar") !== "en";
    return h("input", { type: "search", class: "ds-search", value, placeholder, "aria-label": label || placeholder || (ar ? "\u0628\u062D\u062B" : "Search"), oninput: onInput });
  }
  function skeleton(n = 3) {
    return h("div", { class: "ds-skeleton", "aria-hidden": "true", "aria-busy": "true" }, Array.from({ length: n }, () => h("div", { class: "ds-skel" })));
  }
  function errorState(msg, onRetry) {
    const ar = (document.documentElement.lang || "ar") !== "en";
    return h("div", { class: "ds-error ds-state ds-state--error card", role: "alert" }, h("p", { class: "ds-state__body" }, msg), onRetry ? h("div", { class: "mt" }, h("button", { class: "btn secondary", type: "button", onclick: onRetry }, ar ? "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629" : "Retry")) : null);
  }
};
__d["js/database/db.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "onChange", { enumerable: true, get: () => onChange });
  Object.defineProperty(exports, "uid", { enumerable: true, get: () => uid });
  Object.defineProperty(exports, "openDB", { enumerable: true, get: () => openDB });
  Object.defineProperty(exports, "closeDB", { enumerable: true, get: () => closeDB });
  Object.defineProperty(exports, "get", { enumerable: true, get: () => get });
  Object.defineProperty(exports, "getAll", { enumerable: true, get: () => getAll });
  Object.defineProperty(exports, "count", { enumerable: true, get: () => count });
  Object.defineProperty(exports, "byIndex", { enumerable: true, get: () => byIndex });
  Object.defineProperty(exports, "rangeIndex", { enumerable: true, get: () => rangeIndex });
  Object.defineProperty(exports, "put", { enumerable: true, get: () => put });
  Object.defineProperty(exports, "create", { enumerable: true, get: () => create });
  Object.defineProperty(exports, "update", { enumerable: true, get: () => update });
  Object.defineProperty(exports, "putMany", { enumerable: true, get: () => putMany });
  Object.defineProperty(exports, "writeManyAtomic", { enumerable: true, get: () => writeManyAtomic });
  Object.defineProperty(exports, "remove", { enumerable: true, get: () => remove });
  Object.defineProperty(exports, "removeMany", { enumerable: true, get: () => removeMany });
  Object.defineProperty(exports, "clearStore", { enumerable: true, get: () => clearStore });
  Object.defineProperty(exports, "kvGet", { enumerable: true, get: () => kvGet });
  Object.defineProperty(exports, "kvSet", { enumerable: true, get: () => kvSet });
  const { DB_NAME, DB_VERSION, STORES, MIGRATIONS, validateRecord } = __r("js/database/schema.js");
  let _db = null;
  const bus = new EventTarget();
  const onChange = (fn) => bus.addEventListener("change", (e) => fn(e.detail));
  const emit = (store2, op) => bus.dispatchEvent(new CustomEvent("change", { detail: { store: store2, op } }));
  function uid(prefix = "id") {
    const r = globalThis.crypto && crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "").slice(0, 16) : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    return `${prefix}_${r}`;
  }
  function openDB() {
    if (_db) return Promise.resolve(_db);
    const upgrade = (req) => (ev) => {
      const db = req.result;
      const tx = req.transaction;
      const old = ev.oldVersion;
      for (const [name, def] of Object.entries(STORES)) {
        let os;
        if (!db.objectStoreNames.contains(name)) os = db.createObjectStore(name, { keyPath: def.keyPath });
        else os = tx.objectStore(name);
        for (const [iname, path, opts] of def.indexes) {
          if (!os.indexNames.contains(iname)) os.createIndex(iname, path, opts || {});
        }
      }
      for (const v of Object.keys(MIGRATIONS).map(Number).sort((a, b) => a - b)) {
        if (v > old) MIGRATIONS[v](db, tx, old);
      }
    };
    const attempt = (version) => new Promise((resolve, reject) => {
      const req = version ? indexedDB.open(DB_NAME, version) : indexedDB.open(DB_NAME);
      if (version) req.onupgradeneeded = upgrade(req);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("Database upgrade blocked by another tab"));
    });
    const complete = (db) => Object.entries(STORES).every(([n, d]) => {
      if (!db.objectStoreNames.contains(n)) return false;
      const os = db.transaction(n, "readonly").objectStore(n);
      return d.indexes.every(([i]) => os.indexNames.contains(i));
    });
    return (async () => {
      let db;
      try {
        db = await attempt(DB_VERSION);
      } catch (e) {
        if (!e || e.name !== "VersionError") throw e;
        db = await attempt(0);
        if (!complete(db)) {
          const v = db.version + 1;
          db.close();
          db = await attempt(v);
        }
      }
      _db = db;
      _db.onversionchange = () => {
        _db.close();
        _db = null;
      };
      return _db;
    })();
  }
  function closeDB() {
    if (_db) {
      _db.close();
      _db = null;
    }
  }
  const wrap = (r) => new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  async function store(name, mode = "readonly") {
    const db = await openDB();
    return db.transaction(name, mode).objectStore(name);
  }
  async function get(name, key) {
    return wrap((await store(name)).get(key));
  }
  async function getAll(name) {
    return wrap((await store(name)).getAll());
  }
  async function count(name) {
    return wrap((await store(name)).count());
  }
  async function byIndex(name, index, value) {
    const os = await store(name);
    return wrap(os.index(index).getAll(IDBKeyRange.only(value)));
  }
  async function rangeIndex(name, index, lower, upper) {
    const os = await store(name);
    const range = lower !== void 0 && upper !== void 0 ? IDBKeyRange.bound(lower, upper) : lower !== void 0 ? IDBKeyRange.lowerBound(lower) : IDBKeyRange.upperBound(upper);
    return wrap(os.index(index).getAll(range));
  }
  async function writeOp(name, fn) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(name, "readwrite");
      let req;
      try {
        req = fn(tx.objectStore(name));
      } catch (e) {
        try {
          tx.abort();
        } catch (_) {
        }
        reject(e);
        return;
      }
      tx.oncomplete = () => resolve(req && req.result);
      tx.onerror = () => reject(tx.error || (req == null ? void 0 : req.error) || new Error("write failed"));
      tx.onabort = () => reject(tx.error || new Error("write aborted (storage may be full)"));
    });
  }
  async function put(name, rec, { validate = true } = {}) {
    if (validate) {
      const err = validateRecord(name, rec);
      if (err) throw new Error(err);
    }
    await writeOp(name, (os) => os.put(rec));
    emit(name, "put");
    return rec;
  }
  async function create(name, data, prefix) {
    const keyPath = STORES[name].keyPath;
    const now = Date.now();
    const rec = { created: now, updated: now, ...data };
    if (!rec[keyPath]) rec[keyPath] = uid(prefix || name.slice(0, 3));
    return put(name, rec);
  }
  async function update(name, id, patch) {
    const cur = await get(name, id);
    if (!cur) throw new Error(`${name}/${id} not found`);
    return put(name, { ...cur, ...patch, updated: Date.now() });
  }
  async function putMany(name, recs, { validate = true } = {}) {
    if (!recs.length) return;
    if (validate) for (const r of recs) {
      const e = validateRecord(name, r);
      if (e) throw new Error(e);
    }
    const db = await openDB();
    await new Promise((res, rej) => {
      const tx = db.transaction(name, "readwrite");
      const os = tx.objectStore(name);
      recs.forEach((r) => os.put(r));
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error);
    });
    emit(name, "putMany");
  }
  async function writeManyAtomic(entries) {
    const list = (entries || []).filter(Boolean);
    if (!list.length) return [];
    for (const e of list) {
      if (!STORES[e.store]) throw new Error("unknown store: " + e.store);
      if (e.record) {
        const err = validateRecord(e.store, e.record);
        if (err) throw new Error(err);
      } else if (!e.clearStore && e.deleteKey == null) throw new Error("atomic entry needs record, deleteKey or clearStore");
    }
    const stores = [...new Set(list.map((e) => e.store))];
    const db = await openDB();
    await new Promise((res, rej) => {
      const tx = db.transaction(stores, "readwrite");
      for (const e of list) {
        const os = tx.objectStore(e.store);
        if (e.clearStore) os.clear();
        else if (e.record) os.put(e.record);
        else os.delete(e.deleteKey);
      }
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error || new Error("atomic write failed"));
      tx.onabort = () => rej(tx.error || new Error("atomic write aborted"));
    });
    stores.forEach((store2) => emit(store2, "atomic"));
    return list;
  }
  async function remove(name, key) {
    await writeOp(name, (os) => os.delete(key));
    emit(name, "delete");
  }
  async function removeMany(name, keys) {
    if (!keys.length) return;
    const db = await openDB();
    await new Promise((res, rej) => {
      const tx = db.transaction(name, "readwrite");
      const os = tx.objectStore(name);
      keys.forEach((k) => os.delete(k));
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    emit(name, "delete");
  }
  async function clearStore(name) {
    await wrap((await store(name, "readwrite")).clear());
    emit(name, "clear");
  }
  async function kvGet(name, key, fallback = void 0) {
    const r = await get(name, key);
    return r ? r.value : fallback;
  }
  async function kvSet(name, key, value) {
    return put(name, { key, value, updated: Date.now() });
  }
};
__d["js/database/schema.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "DB_NAME", { enumerable: true, get: () => DB_NAME });
  Object.defineProperty(exports, "DB_VERSION", { enumerable: true, get: () => DB_VERSION });
  Object.defineProperty(exports, "STORES", { enumerable: true, get: () => STORES });
  Object.defineProperty(exports, "MIGRATIONS", { enumerable: true, get: () => MIGRATIONS });
  Object.defineProperty(exports, "DATA_STORES", { enumerable: true, get: () => DATA_STORES });
  Object.defineProperty(exports, "VALIDATION", { enumerable: true, get: () => VALIDATION });
  Object.defineProperty(exports, "validateRecord", { enumerable: true, get: () => validateRecord });
  const DB_NAME = "fariss-uni";
  const DB_VERSION = 6;
  const STORES = {
    subjects: { keyPath: "id", indexes: [["semesterId", "semesterId"], ["name", "name"]] },
    semesters: { keyPath: "id", indexes: [["name", "name"]] },
    folders: { keyPath: "id", indexes: [["subjectId", "subjectId"], ["parentId", "parentId"]] },
    documents: { keyPath: "id", indexes: [["subjectId", "subjectId"], ["folderId", "folderId"], ["favorite", "favorite"], ["lastOpened", "lastOpened"], ["kind", "kind"]] },
    blobs: { keyPath: "id", indexes: [] },
    tasks: { keyPath: "id", indexes: [["date", "date"], ["subjectId", "subjectId"], ["documentId", "documentId"], ["done", "done"]] },
    sessions: { keyPath: "id", indexes: [["subjectId", "subjectId"], ["taskId", "taskId"], ["documentId", "documentId"], ["start", "start"]] },
    pomodoros: { keyPath: "id", indexes: [["subjectId", "subjectId"], ["start", "start"], ["taskId", "taskId"]] },
    decks: { keyPath: "id", indexes: [["parentId", "parentId"], ["name", "name"]] },
    cards: { keyPath: "id", indexes: [["deckId", "deckId"], ["due", "due"], ["noteId", "noteId"], ["state", "state"]] },
    reviews: { keyPath: "id", indexes: [["cardId", "cardId"], ["ts", "ts"]] },
    exams: { keyPath: "id", indexes: [["subjectId", "subjectId"]] },
    questions: { keyPath: "id", indexes: [["subjectId", "subjectId"], ["examId", "examId"], ["difficulty", "difficulty"]] },
    attempts: { keyPath: "id", indexes: [["examId", "examId"], ["ts", "ts"]] },
    notes: { keyPath: "id", indexes: [["subjectId", "subjectId"], ["documentId", "documentId"], ["favorite", "favorite"], ["updated", "updated"]] },
    prefs: { keyPath: "key", indexes: [] },
    stats: { keyPath: "key", indexes: [] },
    search_index: { keyPath: "id", indexes: [] },
    lectures: { keyPath: "id", indexes: [["updated", "updated"]] },
    recordings: { keyPath: "id", indexes: [["lectureId", "lectureId"], ["created", "created"]] },
    topics: { keyPath: "id", indexes: [["subjectId", "subjectId"]] },
    evidence: { keyPath: "id", indexes: [["topicId", "topicId"], ["ts", "ts"]] }
  };
  const MIGRATIONS = {
    6: (db) => {
      for (const s of ["whiteboards", "wbdocs"]) if (db.objectStoreNames.contains(s)) db.deleteObjectStore(s);
    }
  };
  const DATA_STORES = Object.keys(STORES).filter((s) => s !== "blobs");
  const VALIDATION = {
    subjects: { id: "string", name: "string" },
    semesters: { id: "string", name: "string" },
    folders: { id: "string", name: "string", subjectId: "string" },
    documents: { id: "string", name: "string", kind: "string" },
    tasks: { id: "string", title: "string", date: "string" },
    sessions: { id: "string", start: "number" },
    pomodoros: { id: "string", start: "number" },
    decks: { id: "string", name: "string" },
    cards: { id: "string", deckId: "string", type: "string" },
    reviews: { id: "string", cardId: "string", ts: "number" },
    exams: { id: "string", title: "string" },
    questions: { id: "string", type: "string" },
    attempts: { id: "string", examId: "string", ts: "number" },
    notes: { id: "string", title: "string" },
    lectures: { id: "string", name: "string" },
    recordings: { id: "string" },
    topics: { id: "string", name: "string" },
    evidence: { id: "string", topicId: "string", ts: "number" },
    prefs: { key: "string" },
    stats: { key: "string" }
  };
  function validateRecord(store, rec) {
    const rules = VALIDATION[store];
    if (!rec || typeof rec !== "object") return `${store}: record is not an object`;
    if (!rules) return null;
    for (const [f, t] of Object.entries(rules)) {
      const v = rec[f];
      if (v === void 0 || v === null) return `${store}.${f} is required`;
      const ok = t === "array" ? Array.isArray(v) : typeof v === t;
      if (!ok) return `${store}.${f} must be ${t}`;
    }
    return null;
  }
};
__d["js/features/dashboard/dashboard.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const db = __r("js/database/db.js");
  const { h, ymd, fmtDate, addDays, minutesToHM, esc, startOfDay } = __r("js/services/utils.js");
  const { t, getLang } = __r("js/services/i18n.js");
  const { icon } = __r("js/services/icons.js");
  const { getPrefs } = __r("js/services/prefs.js");
  const { totalStudyMs, msByDate, subjectProgress, ymdOf, weeklySeries } = __r("js/services/stats-calc.js");
  const { tasksOnDate, toggleDone } = __r("js/services/planner-logic.js");
  const { buildQueue } = __r("js/services/srs.js");
  const { progressBar, emptyState, toast } = __r("js/components/ui.js");
  const { go } = __r("js/router.js");
  const { coverUri } = __r("js/services/covers.js");
  const ring = (pct, label) => h("div", { class: "ring", style: { "--p": Math.min(100, pct) } }, h("div", null, label));
  const cardLink = (route, cls, ...kids) => h("a", { class: "card " + cls, href: "#/" + route }, ...kids);
  const title = (ic, text) => h("div", { class: "card-title", html: icon(ic) + `<h3>${esc(text)}</h3>` });
  async function render(root) {
    const prefs = getPrefs();
    const lang = getLang();
    const now = /* @__PURE__ */ new Date();
    const today = ymd(now);
    const [sessions, tasks, cards, subjects, docs, reviews, attempts, pomos] = await Promise.all(
      ["sessions", "tasks", "cards", "subjects", "documents", "reviews", "attempts", "pomodoros"].map((s) => db.getAll(s))
    );
    const byDate = msByDate(sessions);
    const todayMs = byDate[today] || 0;
    const wk = weeklySeries(sessions, 1, today)[0].ms;
    const totalMs = totalStudyMs(sessions);
    const todayPct = Math.round(100 * todayMs / 6e4 / Math.max(1, prefs.dailyStudyGoalMin));
    const weekPct = Math.round(100 * wk / 6e4 / Math.max(1, prefs.weeklyStudyGoalMin));
    const hr = now.getHours();
    const greet = hr < 12 ? t("good_morning") : hr < 18 ? t("good_afternoon") : t("good_evening");
    const todayTasks = tasksOnDate(tasks, today);
    const upcoming = tasks.filter((k) => !k.done && !(k.repeat && k.repeat !== "none") && (k.deadline || k.date) >= today && (k.deadline || k.date) <= ymd(addDays(now, 14))).sort((a, b) => (a.deadline || a.date).localeCompare(b.deadline || b.date)).slice(0, 5);
    const newToday = reviews.filter((r) => ymdOf(r.ts) === today && r.prevState === "new").length;
    const q = buildQueue(cards, Date.now(), { newLimit: prefs.newPerDay, newDoneToday: newToday });
    const reviewsToday = reviews.filter((r) => ymdOf(r.ts) === today).length;
    const recentSubjects = [...subjects].filter((s) => s.lastOpened).sort((a, b) => b.lastOpened - a.lastOpened).slice(0, 4);
    const cont = docs.filter((d) => d.lastOpened && (d.progress || 0) < 100 && d.kind !== "note").sort((a, b) => b.lastOpened - a.lastOpened)[0];
    const focusToday = pomos.filter((p) => p.kind === "focus" && p.completed && ymdOf(p.start) === today).length;
    const doneTasksToday = tasks.some((k) => k.completedAt && ymdOf(k.completedAt) === today) || todayTasks.some((k) => k.done);
    const ach = [
      { id: "focus", ok: focusToday > 0, label: t("ach_focus") },
      { id: "goal", ok: todayMs / 6e4 >= prefs.dailyStudyGoalMin, label: t("ach_goal", { m: prefs.dailyStudyGoalMin }) },
      { id: "cards", ok: reviewsToday >= 20, label: t("ach_cards") },
      { id: "task", ok: doneTasksToday, label: t("ach_task") },
      { id: "exam", ok: attempts.some((a) => ymdOf(a.ts) === today), label: t("ach_exam") }
    ];
    const dueN = q.new.length + q.learning.length + q.review.length;
    const heroPrimary = cont ? h("button", { class: "btn btn-primary", "data-primary": "1", onclick: () => go(`library/doc/${cont.id}`), html: icon("play") + `<span>${lang === "ar" ? "\u062A\u0627\u0628\u0639 \u0627\u0644\u062F\u0631\u0627\u0633\u0629" : "Continue studying"}</span>` }) : dueN ? h("button", { class: "btn btn-primary", "data-primary": "1", onclick: () => go("flashcards/review/all"), html: icon("cards") + `<span>${lang === "ar" ? "\u0627\u0628\u062F\u0623 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629" : "Start review"}</span>` }) : h("button", { class: "btn btn-primary", "data-primary": "1", onclick: () => go("pomodoro"), html: icon("play") + `<span>${t("start_focus")}</span>` });
    root.append(
      h(
        "div",
        { class: "hero" },
        h(
          "div",
          { class: "grow" },
          h("p", null, fmtDate(now, lang)),
          h("h1", null, `${greet}${prefs.userName ? "\u060C " + prefs.userName : ""}`.replace("\u060C", lang === "ar" ? "\u060C" : ",")),
          h("p", { class: "mt-s" }, cont ? cont.name : dueN ? lang === "ar" ? `\u0639\u0646\u062F\u0643 ${dueN} \u0628\u0637\u0627\u0642\u0629 \u0645\u0633\u062A\u062D\u0642\u0629 \u0627\u0644\u064A\u0648\u0645` : `${dueN} cards due today` : t("hero_sub")),
          h(
            "div",
            { class: "row wrap mt" },
            heroPrimary,
            cont || dueN ? h("button", { class: "btn ghost", type: "button", "data-home-action": "review-cards", "aria-label": t("review_cards"), onclick: () => go("flashcards"), html: icon("cards") + `<span>${t("review_cards")}</span>` }) : null,
            h("button", { class: "btn ghost", type: "button", "data-home-action": "view-plan", "aria-label": lang === "ar" ? "\u0639\u0631\u0636 \u0627\u0644\u062E\u0637\u0629" : "View plan", onclick: () => go("planner"), html: icon("planner") + `<span>${lang === "ar" ? "\u0639\u0631\u0636 \u0627\u0644\u062E\u0637\u0629" : "View plan"}</span>` })
          )
        ),
        h("img", { src: "assets/illustrations/welcome.svg", alt: "" })
      )
    );
    const dash = h("div", { class: "dash" });
    const brief = h("a", { class: "card", href: "#/brain", style: { gridColumn: "1 / -1" } }, h("div", { class: "small muted" }, "\u2026"));
    const xc = h("div", { style: { margin: "14px 0" } });
    root.append(xc);
    dash.append(brief);
    __r("js/services/agent.js").countdownBoard({ prompt: true }).then((el) => {
      if (el) xc.append(el);
    }).catch(() => {
    });
    (async () => {
      try {
        const core = __r("js/services/academic-core.js");
        const [b, r] = await Promise.all([core.briefing(), core.readiness()]);
        const ar = lang !== "en";
        const chip = (txt) => h("span", { class: "chip" }, txt);
        brief.textContent = "";
        brief.append(
          h("div", { class: "card-title", html: icon("target") + `<h3>${ar ? "\u0645\u0648\u062C\u0632 \u0627\u0644\u064A\u0648\u0645" : "Today's briefing"}</h3>` }),
          h("div", { class: "row wrap" }, chip((ar ? "\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0633\u062A\u062D\u0642\u0629: " : "Cards due: ") + b.dueCards), chip((ar ? "\u0645\u0647\u0627\u0645 \u0645\u062A\u0623\u062E\u0631\u0629: " : "Overdue tasks: ") + b.overdueTasks), chip((ar ? "\u0645\u0648\u0627\u0636\u064A\u0639 \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629: " : "Topics to revise: ") + b.focus.length)),
          b.focus.length ? h("div", { class: "small mt-s" }, (ar ? "\u0627\u0628\u062F\u0623 \u0628\u0640: " : "Start with: ") + b.focus.slice(0, 3).map((x) => x.name).join(" \xB7 ")) : h("div", { class: "small muted mt-s" }, ar ? "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0648\u0627\u0636\u064A\u0639 \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629 \u062D\u0633\u0628 \u0627\u0644\u0623\u062F\u0644\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629." : "No topics need revision on current evidence."),
          h("div", { class: "small mt-s" }, r.score == null ? ar ? "\u062C\u0627\u0647\u0632\u064A\u0629 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646: \u0623\u062F\u0644\u0629 \u063A\u064A\u0631 \u0643\u0627\u0641\u064A\u0629 \u0628\u0639\u062F (\u0627\u0628\u062F\u0623 \u0628\u0645\u0631\u0627\u062C\u0639\u0629 \u0628\u0637\u0627\u0642\u0627\u062A \u0623\u0648 \u062D\u0644 \u0623\u0633\u0626\u0644\u0629)." : "Exam readiness: not enough evidence yet." : ar ? `\u062C\u0627\u0647\u0632\u064A\u0629 \u062A\u0642\u062F\u064A\u0631\u064A\u0629: ${r.score}% (\u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0645\u062D\u062A\u0645\u0644 ${r.lo}\u2013${r.hi}%) \xB7 \u062A\u063A\u0637\u064A\u0629 ${r.coverage}% \xB7 ${r.evidenceN} \u062F\u0644\u064A\u0644` : `Estimated readiness: ${r.score}% (likely ${r.lo}\u2013${r.hi}%) \xB7 coverage ${r.coverage}% \xB7 ${r.evidenceN} items`),
          h("div", { class: "small muted" }, ar ? "\u062A\u0642\u062F\u064A\u0631 \u0645\u0646 \u0623\u062F\u0644\u0629 \u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0648\u0644\u064A\u0633 \u0636\u0645\u0627\u0646\u0627\u064B \u0644\u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646." : "An estimate from retrieval evidence, not a guarantee of your exam result.")
        );
      } catch (e) {
        brief.remove();
      }
    })();
    dash.append(
      cardLink("stats", "s4", title("target", t("daily_progress")), h("div", { class: "row" }, ring(todayPct, `${Math.min(todayPct, 999)}%`), h("div", null, h("div", { class: "stat" }, h("b", null, minutesToHM(todayMs / 6e4)), h("span", null, t("of_goal", { m: prefs.dailyStudyGoalMin })))))),
      cardLink("stats", "s4", title("stats", t("weekly_progress")), h("div", { class: "row" }, ring(weekPct, `${Math.min(weekPct, 999)}%`), h("div", { class: "stat" }, h("b", null, minutesToHM(wk / 6e4)), h("span", null, t("of_goal", { m: prefs.weeklyStudyGoalMin }))))),
      cardLink("stats", "s4", title("clock", t("total_hours")), h("div", { class: "stat" }, h("b", null, (totalMs / 36e5).toFixed(1)), h("span", null, t("hours_studied"))), h("div", { class: "small muted mt-s" }, t("sessions_n", { n: sessions.length })))
    );
    const tl = h("div");
    const drawTasks = (list) => {
      tl.textContent = "";
      if (!list.length) tl.append(h("p", { class: "muted" }, t("no_tasks_today")));
      list.slice(0, 6).forEach((k) => tl.append(h(
        "label",
        { class: "list-item" },
        h("label", { class: "ds-check" }, h("input", { type: "checkbox", checked: k.done, "aria-label": k.title, onchange: async (e) => {
          const full = tasks.find((x) => x.id === k.id);
          const nt = toggleDone(full, today);
          await db.put("tasks", nt);
          k.done = !k.done;
          toast(t("saved"), "ok");
          drawTasks(list);
        } })),
        h("span", { class: "grow" + (k.done ? " muted" : ""), style: k.done ? { textDecoration: "line-through" } : null }, k.title),
        k.start ? h("span", { class: "chip" }, k.start) : null
      )));
    };
    drawTasks(todayTasks);
    dash.append(h("div", { class: "card s6" }, h("div", { class: "row" }, h("div", { class: "grow" }, title("planner", t("todays_tasks"))), h("a", { href: "#/planner", class: "small" }, t("view_all"))), tl));
    dash.append(cardLink("planner", "s6", title("flame", t("upcoming_deadlines")), upcoming.length ? upcoming.map((k) => {
      const dd = k.deadline || k.date;
      const days = Math.round((/* @__PURE__ */ new Date(dd + "T00:00:00") - startOfDay()) / 864e5);
      return h("div", { class: "list-item" }, h("div", { class: "ico", html: icon("clock") }), h("div", { class: "grow" }, h("b", null, k.title), h("div", { class: "small muted" }, dd)), h("span", { class: "chip " + (days <= 1 ? "err" : days <= 3 ? "warn" : "") }, days === 0 ? t("today") : t("in_days", { n: days })));
    }) : h("p", { class: "muted" }, t("no_deadlines"))));
    dash.append(cardLink(
      "flashcards",
      "s4",
      title("cards", t("cards_due_today")),
      h("div", { class: "row" }, h("div", { class: "stat" }, h("b", { style: { color: "#3B82F6" } }, q.new.length), h("span", null, t("new"))), h("div", { class: "stat" }, h("b", { style: { color: "var(--err)" } }, q.learning.length), h("span", null, t("learning"))), h("div", { class: "stat" }, h("b", { style: { color: "var(--ok)" } }, q.review.length), h("span", null, t("due")))),
      h("div", { class: "mt-s" }, progressBar(100 * reviewsToday / Math.max(1, prefs.dailyReviewGoal))),
      h("div", { class: "small muted" }, t("reviews_goal", { n: reviewsToday, g: prefs.dailyReviewGoal }))
    ));
    dash.append(h(
      "div",
      { class: "card s4" },
      title("timer", t("quick_pomodoro")),
      h(
        "div",
        { class: "ds-segmented", role: "group", "aria-label": t("quick_pomodoro") },
        [[prefs.pomo.focus, "focus"], [15, "f15"], [50, "f50"]].map(([m]) => h("button", { class: "ds-seg-item", type: "button", onclick: () => go(`pomodoro?min=${m}&auto=1`), html: icon("play") + `<span>${m} ${t("min")}</span>` }))
      ),
      h("p", { class: "small muted mt-s" }, t("focus_today_n", { n: focusToday }))
    ));
    dash.append(h("div", { class: "card s4" }, title("book", t("continue_studying")), cont ? h("div", null, h("b", null, cont.name), h("div", { class: "small muted mb" }, `${cont.progress || 0}%`), progressBar(cont.progress || 0), h("div", { class: "row mt" }, h("button", { class: "btn secondary", onclick: () => go(`library/doc/${cont.id}`), html: icon("eye") + `<span>${t("open")}</span>` }), h("button", { class: "btn tertiary", onclick: () => go(`pomodoro?doc=${cont.id}`), html: icon("play") + `<span>${t("start_session")}</span>` }))) : h("p", { class: "muted" }, t("nothing_to_continue"))));
    const rs = h("div", { class: "grid cols-2" });
    recentSubjects.forEach((s) => rs.append(h("a", { class: "card", style: { padding: 0, overflow: "hidden" }, href: `#/library/s/${s.id}` }, h("div", { style: { height: "54px", backgroundImage: coverUri(s.name), backgroundSize: "cover" } }), h("div", { style: { padding: "8px 12px" }, class: "ellipsis bold" }, s.name))));
    dash.append(h("div", { class: "card s4" }, title("library", t("recent_subjects")), recentSubjects.length ? rs : h("p", { class: "muted" }, t("no_recent"))));
    dash.append(h("div", { class: "card s6" }, title("trophy", t("daily_achievements")), ach.map((a) => h("div", { class: "ach" + (a.ok ? "" : " locked") }, h("img", { src: "assets/illustrations/achievement.svg", alt: "" }), h("span", { class: "grow" }, a.label), a.ok ? h("span", { class: "chip ok", html: icon("check") }) : null))));
    const sp = subjects.map((s) => ({ s, p: subjectProgress(s.id, docs, tasks) })).sort((a, b) => b.p - a.p).slice(0, 6);
    dash.append(cardLink("library", "s6", title("target", t("subject_progress")), sp.length ? sp.map(({ s, p }) => h("div", { class: "mb" }, h("div", { class: "row small" }, h("b", { class: "grow" }, s.name), h("span", { class: "muted" }, `${p}%`)), progressBar(p))) : emptyState(t("no_subjects"), "empty-library")));
    {
      const c = [...dash.children];
      const ar = lang === "ar";
      const sec = (txt) => h("div", { class: "dash-sec" }, txt);
      const w = (el, from, to) => {
        el.classList.remove(from);
        el.classList.add(to);
        return el;
      };
      dash.textContent = "";
      dash.append(
        sec(ar ? "\u0627\u0628\u062F\u0623 \u0627\u0644\u0622\u0646" : "Start now"),
        c[5],
        c[6],
        c[7],
        sec(ar ? "\u062A\u0642\u062F\u0645\u0643" : "Your progress"),
        c[0],
        c[1],
        c[2],
        sec(ar ? "\u062E\u0637\u062A\u0643" : "Your plan"),
        w(c[3], "s6", "s4"),
        w(c[4], "s6", "s4"),
        c[8],
        sec(ar ? "\u0625\u0646\u062C\u0627\u0632\u0627\u062A\u0643" : "Achievements"),
        c[9],
        c[10]
      );
    }
    root.append(dash);
  }
};
__d["js/router.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "routeNames", { enumerable: true, get: () => routeNames });
  Object.defineProperty(exports, "setNavListener", { enumerable: true, get: () => setNavListener });
  Object.defineProperty(exports, "parseHash", { enumerable: true, get: () => parseHash });
  Object.defineProperty(exports, "go", { enumerable: true, get: () => go });
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  Object.defineProperty(exports, "startRouter", { enumerable: true, get: () => startRouter });
  Object.defineProperty(exports, "currentRoute", { enumerable: true, get: () => currentRoute });
  Object.defineProperty(exports, "refresh", { enumerable: true, get: () => refresh });
  Object.defineProperty(exports, "loadQuality", { enumerable: true, get: () => loadQuality });
  let _alLoad = null;
  function loadAudiolec() {
    if (_alLoad) return _alLoad;
    if (__d["js/features/audiolec/audiolec.js"]) return _alLoad = Promise.resolve();
    _alLoad = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "audio-lecture.js?v=5.355";
      s.onload = () => res();
      s.onerror = () => {
        _alLoad = null;
        rej(new Error("audio-lecture.js failed to load"));
      };
      document.head.appendChild(s);
    });
    return _alLoad;
  }
  let _vtLoad = null;
  function loadVideotr() {
    if (_vtLoad) return _vtLoad;
    _vtLoad = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "video-translator.js?v=5.154";
      s.onload = () => res();
      s.onerror = () => {
        _vtLoad = null;
        rej(new Error("video-translator.js failed to load"));
      };
      document.head.appendChild(s);
    });
    return _vtLoad;
  }
  window.loadVideotr = loadVideotr;
  let _anLoad = null;
  function loadAnatomy() {
    if (__d["js/features/anatomy/anatomy.js"]) return Promise.resolve();
    if (_anLoad) return _anLoad;
    const once = (src) => new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => res();
      s.onerror = () => {
        s.remove();
        rej(new Error(src + " failed to load"));
      };
      document.head.append(s);
    });
    _anLoad = once("apex-vt.js?v=5.295").catch(() => once("apex-vt.js?v=5.295&retry=" + Date.now())).then(() => {
      if (!__d["js/features/anatomy/anatomy.js"]) throw new Error("anatomy module missing after apex-vt.js load");
    }).catch((e) => {
      _anLoad = null;
      throw e;
    });
    return _anLoad;
  }
  let _qLoad = null;
  function loadQuality() {
    if (_qLoad) return _qLoad;
    if (window.ApexQuality) return _qLoad = Promise.resolve(window.ApexQuality);
    _qLoad = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "apex-quality.js?v=5.227";
      s.onload = () => res(window.ApexQuality);
      s.onerror = () => {
        _qLoad = null;
        rej(new Error("apex-quality.js failed to load"));
      };
      document.head.appendChild(s);
    });
    return _qLoad;
  }
  const FLOATER_SEL = "#apex-ai-fab,#zb-boot-fab,.zb-fab,#apex233-btn,.fp-root";
  const mindStudioModule = { render(view) {
    const ar = document.documentElement.lang !== "en";
    const wrap = document.createElement("div");
    wrap.className = "apex-mindstudio-full";
    const bar = document.createElement("div");
    bar.className = "apex-mindstudio-bar";
    const back = document.createElement("button");
    back.type = "button";
    back.className = "btn secondary";
    back.textContent = ar ? "\u2192 \u0631\u062C\u0648\u0639" : "Back";
    back.onclick = () => {
      exitFs();
      go("home");
    };
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "btn ghost";
    cancel.textContent = ar ? "\u0625\u0644\u063A\u0627\u0621 \u0645\u0644\u0621 \u0627\u0644\u0634\u0627\u0634\u0629" : "Exit full screen";
    let full = true;
    const exitFs = () => {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
      } catch (e) {
      }
    };
    cancel.onclick = () => {
      full = !full;
      wrap.classList.toggle("embedded", !full);
      cancel.textContent = full ? ar ? "\u0625\u0644\u063A\u0627\u0621 \u0645\u0644\u0621 \u0627\u0644\u0634\u0627\u0634\u0629" : "Exit full screen" : ar ? "\u0645\u0644\u0621 \u0627\u0644\u0634\u0627\u0634\u0629" : "Full screen";
      if (full) enterFs();
      else exitFs();
    };
    const ttl = document.createElement("b");
    ttl.textContent = "Mind Studio";
    bar.append(back, ttl, cancel);
    const fr = document.createElement("iframe");
    fr.title = "Mind Studio";
    fr.className = "apex-mindstudio-frame";
    wrap.append(bar, fr);
    view.append(wrap);
    document.body.classList.add("apex-mindstudio-open");
    const enterFs = () => {
      try {
        const r = wrap.requestFullscreen && wrap.requestFullscreen();
        if (r && r.catch) r.catch(() => {
        });
      } catch (e) {
      }
    };
    const raf = requestAnimationFrame(() => {
      fr.src = "mind-studio.html?v=5.350";
      enterFs();
    });
    return () => {
      cancelAnimationFrame(raf);
      exitFs();
      fr.src = "about:blank";
      document.body.classList.remove("apex-mindstudio-open");
    };
  } };
  const ROUTES = {
    home: () => Promise.resolve().then(() => __r("js/features/dashboard/dashboard.js")),
    library: () => Promise.resolve().then(() => __r("js/features/library/library.js")),
    flashcards: () => loadQuality().then(() => __r("js/features/flashcards/flashcards.js")),
    planner: () => loadQuality().then(() => __r("js/features/planner/planner.js")),
    stats: () => Promise.resolve().then(() => __r("js/features/statistics/statistics.js")),
    pomodoro: () => Promise.resolve().then(() => __r("js/features/pomodoro/pomodoro.js")),
    exams: () => loadQuality().then(() => __r("js/features/exams/exams.js")),
    notes: () => Promise.resolve().then(() => __r("js/features/notes/notes.js")),
    ai: () => loadQuality().then(() => __r("js/features/ai/assistant.js")),
    settings: () => Promise.resolve().then(() => __r("js/features/settings/settings.js")),
    help: () => Promise.resolve().then(() => __r("js/features/help/help.js")),
    backup: () => loadQuality().then(() => __r("js/features/backup/backup.js")),
    lectures: () => Promise.resolve().then(() => __r("js/features/lectures/lectures.js")),
    search: () => Promise.resolve().then(() => __r("js/features/search/search.js")),
    brain: () => Promise.resolve().then(() => __r("js/features/brain/brain.js")),
    today: () => Promise.resolve().then(() => __r("js/features/today/today.js")),
    anatomy: () => loadAnatomy().then(() => __r("js/features/anatomy/anatomy.js")),
    profile: () => Promise.resolve().then(() => __r("js/features/profile/profile.js")),
    social: () => Promise.resolve().then(() => __r("js/features/social/social.js")),
    videotr: () => loadVideotr().then(() => __r("js/features/videotr/videotr.js")),
    audiolec: () => loadAudiolec().then(() => __r("js/features/audiolec/audiolec.js")),
    mindstudio: () => Promise.resolve(mindStudioModule)
  };
  const routeNames = Object.keys(ROUTES);
  let current = null;
  let cleanup = null;
  let onNav = () => {
  };
  const setNavListener = (fn) => {
    onNav = fn;
  };
  function parseHash(hash = location.hash) {
    const raw = hash.replace(/^#\/?/, "");
    const [path, query = ""] = raw.split("?");
    const parts = path.split("/").filter(Boolean);
    const name = (parts[0] === "mindmap" ? "mindstudio" : parts[0]) || "home";
    const params = Object.fromEntries(new URLSearchParams(query));
    return { name: ROUTES[name] ? name : "home", requested: name, unknown: !ROUTES[name], args: parts.slice(1), params };
  }
  function go(path) {
    const target = "#/" + path.replace(/^#?\/?/, "");
    if (location.hash === target) render();
    else location.hash = target;
  }
  function routeState(kind, title, bodyText, requested) {
    const ar = document.documentElement.lang === "ar";
    const box = document.createElement("div");
    box.className = "ds-state ds-state--" + kind;
    box.setAttribute("role", "alert");
    const icon = document.createElement("span");
    icon.className = "ds-state__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "!";
    const h = document.createElement("h2");
    h.className = "ds-state__title";
    h.textContent = title;
    const p = document.createElement("p");
    p.className = "ds-state__body";
    p.dir = "auto";
    p.textContent = bodyText;
    const actions = document.createElement("div");
    actions.className = "ds-state__actions";
    const home = document.createElement("button");
    home.className = "btn primary";
    home.type = "button";
    home.textContent = ar ? "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u064A\u0648\u0645" : "Back to Today";
    home.onclick = () => go("home");
    const back = document.createElement("button");
    back.className = "btn ghost";
    back.type = "button";
    back.textContent = ar ? "\u0631\u062C\u0648\u0639" : "Go back";
    back.onclick = () => history.back();
    const retry = document.createElement("button");
    retry.className = "btn ghost";
    retry.type = "button";
    retry.textContent = ar ? "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629" : "Retry";
    retry.onclick = () => render();
    actions.append(home, back, retry);
    box.append(icon, h, p);
    if (requested) {
      const code = document.createElement("p");
      code.className = "small muted";
      code.dir = "ltr";
      code.textContent = "#/" + requested;
      box.append(code);
    }
    box.append(actions);
    return box;
  }
  async function render() {
    const { name, requested, unknown, args, params } = parseHash();
    const view = document.getElementById("view");
    if (window.__apexPaintOffline) window.__apexPaintOffline();
    if (cleanup) {
      try {
        cleanup();
      } catch (e) {
        console.warn(e);
      }
      cleanup = null;
    }
    if (unknown) {
      current = "unknown";
      onNav("");
      const fresh = view.cloneNode(false);
      view.replaceWith(fresh);
      const ar = document.documentElement.lang === "ar";
      fresh.append(routeState("error", ar ? "\u0647\u0630\u0627 \u0627\u0644\u0642\u0633\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" : "This section does not exist", ar ? "\u0627\u0644\u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u060C \u0648\u0644\u0645 \u0646\u0646\u0642\u0644\u0643 \u0644\u0642\u0633\u0645 \u0622\u062E\u0631 \u062F\u0648\u0646 \u0639\u0644\u0645\u0643. \u0627\u062E\u062A\u0631 \u0627\u0644\u0639\u0648\u062F\u0629 \u0623\u0648 \u062C\u0631\u0651\u0628 \u0631\u0627\u0628\u0637\u064B\u0627 \u0622\u062E\u0631." : "The requested link is unknown; we did not silently move you elsewhere. Go back or choose another section.", requested));
      document.getElementById("main").scrollTop = 0;
      return;
    }
    current = name;
    onNav(name);
    try {
      const mod = await ROUTES[name]();
      if (current !== name) return;
      const fresh = view.cloneNode(false);
      view.replaceWith(fresh);
      const res = await mod.render(fresh, { args, params });
      if (typeof res === "function") cleanup = res;
      document.getElementById("main").scrollTop = 0;
    } catch (e) {
      console.error(e);
      const fresh = document.getElementById("view").cloneNode(false);
      document.getElementById("view").replaceWith(fresh);
      const ar = document.documentElement.lang === "ar";
      fresh.append(routeState("error", ar ? "\u062A\u0639\u0630\u0651\u0631 \u0641\u062A\u062D \u0647\u0630\u0627 \u0627\u0644\u0642\u0633\u0645" : "This section could not open", (ar ? "\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u062A\u062D\u0645\u064A\u0644. \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0644\u0645 \u062A\u064F\u062D\u0630\u0641. " : "A loading error occurred. Your local data was not deleted. ") + String(e && e.message || e), requested));
    }
  }
  function startRouter() {
    window.addEventListener("hashchange", render);
    return render();
  }
  const currentRoute = () => current;
  const refresh = () => render();
};
__d["js/services/i18n.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "getLang", { enumerable: true, get: () => getLang });
  Object.defineProperty(exports, "isRTL", { enumerable: true, get: () => isRTL });
  Object.defineProperty(exports, "setLang", { enumerable: true, get: () => setLang });
  Object.defineProperty(exports, "t", { enumerable: true, get: () => t });
  Object.defineProperty(exports, "dictionaries", { enumerable: true, get: () => dictionaries });
  const { EN } = __r("js/services/strings-en.js");
  const { AR } = __r("js/services/strings-ar.js");
  let lang = "ar";
  const getLang = () => lang;
  const isRTL = () => lang === "ar";
  function setLang(l) {
    lang = l === "en" ? "en" : "ar";
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    }
  }
  function t(key, vars) {
    var _a, _b;
    let s = (_b = (_a = lang === "ar" ? AR[key] : EN[key]) != null ? _a : EN[key]) != null ? _b : key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  }
  const dictionaries = { EN, AR };
};
__d["js/services/icons.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "icon", { enumerable: true, get: () => icon });
  Object.defineProperty(exports, "iconNames", { enumerable: true, get: () => iconNames });
  const P = {
    audiolec: "M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM17 15h3v5h-3z",
    mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM19 11a7 7 0 0 1-14 0M12 18v3",
    videotr: "M3 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3zM17 10l4-2v8l-4-2M7 10h6M7 14h4",
    home: "M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6",
    user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
    library: "M4 4h4v16H4zM10 4h4v16h-4zM16.5 5l3.5-.8 3 15.2-3.5.8z",
    cards: "M7 7h12a2 2 0 012 2v9a2 2 0 01-2 2H7a2 2 0 01-2-2V9a2 2 0 012-2zM3 15V6a2 2 0 012-2h11",
    planner: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2",
    stats: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    timer: "M12 8v5l3 2M9 2h6M12 4a8 8 0 100 16 8 8 0 000-16z",
    exam: "M9 3h6l1 2h3v16H5V5h3zM9 12l2 2 4-4M9 18h6",
    note: "M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6",
    ai: "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z",
    settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3h0a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5h0a1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8v0a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
    backup: "M12 3v12M7 10l5 5 5-5M4 19h16",
    plus: "M12 5v14M5 12h14",
    edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
    folder: "M3 6a2 2 0 012-2h4l2 3h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z",
    file: "M6 3h8l5 5v13H6zM14 3v5h5",
    image: "M4 5h16v14H4zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM4 17l5-5 4 4 3-3 4 4",
    star: "M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z",
    search: "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5",
    check: "M5 12l5 5 9-10",
    x: "M6 6l12 12M18 6L6 18",
    play: "M7 4l13 8-13 8z",
    pause: "M7 4h3v16H7zM14 4h3v16h-3z",
    skip: "M5 4l10 8-10 8zM19 4v16",
    reset: "M4 12a8 8 0 108-8M4 4v5h5",
    grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    more: "M5 12h.01M12 12h.01M19 12h.01",
    moon: "M20 14A8 8 0 019.5 4 8 8 0 1020 14z",
    sun: "M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5",
    globe: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
    bell: "M6 16V11a6 6 0 1112 0v5l2 2H4zM10 20a2 2 0 004 0",
    clock: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2",
    flame: "M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z",
    trophy: "M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 20h8",
    link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
    chevL: "M15 5l-7 7 7 7",
    chevR: "M9 5l7 7-7 7",
    chevD: "M5 9l7 7 7-7",
    up: "M5 15l7-7 7 7",
    move: "M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4",
    upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
    download: "M12 4v12M7 11l5 5 5-5M4 20h16",
    merge: "M6 4v6a4 4 0 004 4h4a4 4 0 014 4v2M6 4L3 7M6 4l3 3M18 20l3-3M18 20l-3-3",
    tag: "M3 12V4h8l10 10-8 8zM7.5 8.5h.01",
    repeat: "M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3",
    target: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 100 10 5 5 0 000-10zM12 11a1 1 0 100 2 1 1 0 000-2z",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z",
    focus: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
    info: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.5h.01",
    warn: "M12 3l10 18H2zM12 10v5M12 18h.01",
    book: "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 21V5M8 7h7",
    bold: "M7 4h6a3.5 3.5 0 010 7H7zM7 11h7a3.5 3.5 0 010 7H7z",
    italic: "M10 4h8M6 20h8M15 4L9 20",
    underline: "M7 4v7a5 5 0 0010 0V4M5 21h14",
    ul: "M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01",
    heading: "M5 4v16M19 4v16M5 12h14",
    menu: "M4 6h16M4 12h16M4 18h16",
    map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"
  };
  function icon(name, cls = "") {
    const d = P[name] || P.file;
    return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  const iconNames = Object.keys(P);
};
__d["js/services/notify.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "isNative", { enumerable: true, get: () => isNative });
  Object.defineProperty(exports, "requestPermission", { enumerable: true, get: () => requestPermission });
  Object.defineProperty(exports, "hasPermission", { enumerable: true, get: () => hasPermission });
  Object.defineProperty(exports, "taskTime", { enumerable: true, get: () => taskTime });
  Object.defineProperty(exports, "showNow", { enumerable: true, get: () => showNow });
  Object.defineProperty(exports, "syncTaskReminders", { enumerable: true, get: () => syncTaskReminders });
  Object.defineProperty(exports, "syncReviewReminder", { enumerable: true, get: () => syncReviewReminder });
  const { parseYmd, timeToMin } = __r("js/services/utils.js");
  const { getPrefs } = __r("js/services/prefs.js");
  const cap = () => typeof window !== "undefined" ? window.Capacitor : void 0;
  const isNative = () => !!(cap() && cap().isNativePlatform && cap().isNativePlatform());
  const plugin = () => {
    var _a, _b;
    return (_b = (_a = cap()) == null ? void 0 : _a.Plugins) == null ? void 0 : _b.LocalNotifications;
  };
  let timers = [];
  async function requestPermission() {
    try {
      if (isNative() && plugin()) {
        const r = await plugin().requestPermissions();
        return r.display === "granted";
      }
      if ("Notification" in window) {
        const r = await Notification.requestPermission();
        return r === "granted";
      }
    } catch (e) {
      console.warn(e);
    }
    return false;
  }
  async function hasPermission() {
    try {
      if (isNative() && plugin()) {
        const r = await plugin().checkPermissions();
        return r.display === "granted";
      }
      if ("Notification" in window) return Notification.permission === "granted";
    } catch {
    }
    return false;
  }
  const numId = (s) => {
    let h = 7;
    for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0;
    return Math.abs(h) % 2147483e3 + 1;
  };
  function taskTime(task) {
    if (!task.date || !task.start) return null;
    const d = parseYmd(task.date);
    const m = timeToMin(task.start);
    d.setHours(Math.floor(m / 60), m % 60, 0, 0);
    return d.getTime();
  }
  async function showNow(title, body) {
    try {
      if (isNative() && plugin()) {
        await plugin().schedule({ notifications: [{ id: numId(title + Date.now()), title, body, schedule: { at: new Date(Date.now() + 400) } }] });
      } else if ("Notification" in window && Notification.permission === "granted") {
        const opts = { body, icon: "icon-192.png", badge: "icon-192.png", dir: "rtl", lang: "ar", tag: "apex27-" + title, renotify: true, data: { url: "./" } };
        let shown = false;
        try {
          const reg = navigator.serviceWorker && await navigator.serviceWorker.ready;
          if (reg && reg.showNotification) {
            await reg.showNotification(title, opts);
            shown = true;
          }
        } catch (e) {
        }
        if (!shown) new Notification(title, opts);
      }
    } catch (e) {
      console.warn(e);
    }
  }
  async function syncTaskReminders(tasks) {
    const { notif } = getPrefs();
    timers.forEach(clearTimeout);
    timers = [];
    if (!notif.enabled) {
      await cancelAll();
      return 0;
    }
    const now = Date.now();
    const lead = (notif.leadMin || 0) * 6e4;
    const upcoming = tasks.filter((t2) => !t2.done && taskTime(t2) && taskTime(t2) - lead > now).sort((a, b) => taskTime(a) - taskTime(b)).slice(0, 60);
    if (isNative() && plugin()) {
      try {
        const pending = await plugin().getPending();
        if (pending.notifications.length) await plugin().cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
        if (upcoming.length) await plugin().schedule({ notifications: upcoming.map((t2) => ({ id: numId(t2.id), title: t2.title, body: t2.target || t2.start, schedule: { at: new Date(taskTime(t2) - lead), allowWhileIdle: true } })) });
      } catch (e) {
        console.warn("notif schedule failed", e);
      }
    } else {
      upcoming.filter((t2) => taskTime(t2) - lead - now < 864e5).forEach((t2) => {
        timers.push(setTimeout(() => showNow(t2.title, t2.target || t2.start), taskTime(t2) - lead - now));
      });
    }
    return upcoming.length;
  }
  async function cancelAll() {
    if (isNative() && plugin()) {
      try {
        const p = await plugin().getPending();
        if (p.notifications.length) await plugin().cancel({ notifications: p.notifications.map((n) => ({ id: n.id })) });
      } catch {
      }
    }
  }
  const db = __r("js/database/db.js");
  const { t } = __r("js/services/i18n.js");
  const REVIEW_DAY_KEY = "apex27.reviewNotifiedOn";
  let reviewTimer = 0;
  const dayKey = (d = /* @__PURE__ */ new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  async function dueReviewCount() {
    const now = Date.now();
    const cards = await db.getAll("cards");
    return cards.filter((c) => c.state !== "new" && c.state !== "suspended" && c.due <= now).length;
  }
  async function fireReview() {
    try {
      const n = await dueReviewCount();
      let w = 0, top = "";
      try {
        if ((getPrefs().notif || {}).topics !== false) {
          const f = ((await __r("js/services/academic-core.js").briefing()).focus || []).filter((x) => x.mastery && x.mastery.state === "needs_revision");
          w = f.length;
          top = f[0] ? f[0].name : "";
        }
      } catch (e) {
      }
      if (!n && !w) return;
      if (!isNative() && (!("Notification" in window) || Notification.permission !== "granted")) return;
      await showNow(t("review_due_title"), [n ? t("review_due_body", { n }) : "", w ? t("notif_weak_body", { w, top }) : "", await __r("js/services/agent.js").quizLine()].filter(Boolean).join(" \xB7 "));
      try {
        localStorage.setItem(REVIEW_DAY_KEY, dayKey());
      } catch (e) {
      }
    } catch (e) {
      console.warn("review reminder", e);
    }
  }
  let nudgeTimer = 0;
  async function syncNudge() {
    clearTimeout(nudgeTimer);
    nudgeTimer = 0;
    const n = getPrefs().notif || {};
    const at = n.nudgeAt || "";
    if (!n.enabled || !/^\d{2}:\d{2}$/.test(at)) return;
    const [hh, mm] = at.split(":").map(Number);
    const nx = /* @__PURE__ */ new Date();
    nx.setHours(hh, mm, 0, 0);
    if (nx <= /* @__PURE__ */ new Date()) nx.setDate(nx.getDate() + 1);
    nudgeTimer = setTimeout(async () => {
      try {
        const m = await __r("js/services/agent.js").nudge();
        if (m) await showNow(m.title, m.body);
      } catch (e) {
      }
      syncNudge();
    }, Math.min(nx - Date.now(), 2147483e3));
  }
  async function syncReviewReminder() {
    clearTimeout(reviewTimer);
    reviewTimer = 0;
    syncNudge();
    const notif = getPrefs().notif || {};
    const at = notif.reviewAt || "";
    if (!notif.enabled || !/^\d{2}:\d{2}$/.test(at)) return false;
    const [hh, mm] = at.split(":").map(Number);
    const todayAt = /* @__PURE__ */ new Date();
    todayAt.setHours(hh, mm, 0, 0);
    let sentToday = false;
    try {
      sentToday = localStorage.getItem(REVIEW_DAY_KEY) === dayKey();
    } catch (e) {
    }
    if (!sentToday && todayAt <= /* @__PURE__ */ new Date()) await fireReview();
    const next = /* @__PURE__ */ new Date();
    next.setHours(hh, mm, 0, 0);
    if (next <= /* @__PURE__ */ new Date()) next.setDate(next.getDate() + 1);
    reviewTimer = setTimeout(async () => {
      await fireReview();
      syncReviewReminder();
    }, Math.min(next - Date.now(), 2147483e3));
    return true;
  }
};
__d["js/services/prefs.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "DEFAULTS", { enumerable: true, get: () => DEFAULTS });
  Object.defineProperty(exports, "onPrefs", { enumerable: true, get: () => onPrefs });
  Object.defineProperty(exports, "bootFlags", { enumerable: true, get: () => bootFlags });
  Object.defineProperty(exports, "loadPrefs", { enumerable: true, get: () => loadPrefs });
  Object.defineProperty(exports, "getPrefs", { enumerable: true, get: () => getPrefs });
  Object.defineProperty(exports, "pref", { enumerable: true, get: () => pref });
  Object.defineProperty(exports, "setPref", { enumerable: true, get: () => setPref });
  Object.defineProperty(exports, "setPrefsBulk", { enumerable: true, get: () => setPrefsBulk });
  const db = __r("js/database/db.js");
  const DEFAULTS = {
    lang: "ar",
    theme: "light",
    userName: "",
    deviceType: "",
    dailyStudyGoalMin: 120,
    weeklyStudyGoalMin: 600,
    dailyReviewGoal: 50,
    newPerDay: 20,
    pomo: { focus: 25, short: 5, long: 15, every: 4, autoStart: false, sound: true },
    notif: { enabled: false, leadMin: 10, reviewAt: "" },
    weekStart: 6,
    libraryView: "grid",
    onboarded: false
  };
  let cache = { ...DEFAULTS, pomo: { ...DEFAULTS.pomo }, notif: { ...DEFAULTS.notif } };
  const listeners = /* @__PURE__ */ new Set();
  const onPrefs = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };
  function bootFlags() {
    try {
      return { lang: localStorage.getItem("fu.lang"), theme: localStorage.getItem("fu.theme") };
    } catch {
      return {};
    }
  }
  async function loadPrefs() {
    try {
      const rows = await db.getAll("prefs");
      _keys = new Set(rows.map((r) => r.key));
      for (const r of rows) {
        if (r.key in DEFAULTS) {
          cache[r.key] = typeof DEFAULTS[r.key] === "object" && r.value && typeof r.value === "object" ? { ...DEFAULTS[r.key], ...r.value } : r.value;
        }
      }
    } catch (e) {
      console.warn("prefs load failed, using defaults", e);
    }
    const f = bootFlags();
    if (f.lang && !_keys.has("lang")) cache.lang = f.lang;
    if (f.theme && !_keys.has("theme")) cache.theme = f.theme;
    return cache;
  }
  let _keys = /* @__PURE__ */ new Set();
  const getPrefs = () => cache;
  const pref = (k) => cache[k];
  async function setPref(key, value) {
    cache = { ...cache, [key]: value };
    _keys.add(key);
    try {
      if (key === "lang" || key === "theme") localStorage.setItem("fu." + key, value);
    } catch {
    }
    await db.kvSet("prefs", key, value);
    listeners.forEach((fn) => fn(key, value));
  }
  async function setPrefsBulk(obj) {
    for (const [k, v] of Object.entries(obj)) if (k in DEFAULTS) await setPref(k, v);
  }
};
__d["js/services/strings-ar.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "AR", { enumerable: true, get: () => AR });
  const AR = {
    tagline: "\u062A\u0637\u0628\u064A\u0642 \u062A\u0646\u0638\u064A\u0645 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0627\u0644\u062C\u0627\u0645\u0639\u064A\u0629",
    nav_home: "\u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629",
    nav_social: "APEX SOCIAL",
    nav_videotr: "\u0645\u0634\u063A\u0644 \u0627\u0644\u0641\u064A\u062F\u064A\u0648",
    nav_audiolec: "\u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0635\u0648\u062A\u064A",
    nav_library: "\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0645\u0644\u0641\u0627\u062A",
    nav_flashcards: "\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629",
    nav_planner: "\u062E\u0637\u0629 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0648\u0627\u0644\u0645\u0647\u0627\u0645",
    nav_stats: "\u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A",
    nav_pomodoro: "\u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632",
    nav_exams: "\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A",
    nav_notes: "\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A",
    nav_lectures: "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0627\u062A",
    nav_ai: "\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
    nav_settings: "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A",
    nav_help: "\u0645\u0633\u0627\u0639\u062F\u0629",
    nav_backup: "\u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A",
    nav_more: "\u0628\u0627\u0642\u064A \u0627\u0644\u0623\u0642\u0633\u0627\u0645",
    close: "\u0625\u063A\u0644\u0627\u0642",
    cancel: "\u0625\u0644\u063A\u0627\u0621",
    save: "\u062D\u0641\u0638",
    save_and_new: "\u062D\u0641\u0638 \u0648\u0625\u0636\u0627\u0641\u0629 \u0623\u062E\u0631\u0649",
    delete: "\u062D\u0630\u0641",
    edit: "\u062A\u0639\u062F\u064A\u0644",
    rename: "\u0625\u0639\u0627\u062F\u0629 \u062A\u0633\u0645\u064A\u0629",
    move: "\u0646\u0642\u0644",
    open: "\u0641\u062A\u062D",
    back: "\u0631\u062C\u0648\u0639",
    next: "\u0627\u0644\u062A\u0627\u0644\u064A",
    previous: "\u0627\u0644\u0633\u0627\u0628\u0642",
    confirm: "\u062A\u0623\u0643\u064A\u062F",
    none: "\u0628\u062F\u0648\u0646",
    saved: "\u062A\u0645 \u0627\u0644\u062D\u0641\u0638",
    deleted: "\u062A\u0645 \u0627\u0644\u062D\u0630\u0641",
    export: "\u062A\u0635\u062F\u064A\u0631",
    more: "\u0627\u0644\u0645\u0632\u064A\u062F",
    today: "\u0627\u0644\u064A\u0648\u0645",
    min: "\u062F",
    true: "\u0635\u062D",
    false: "\u062E\u0637\u0623",
    correct: "\u0635\u062D\u064A\u062D",
    wrong: "\u062E\u0637\u0623",
    partial: "\u062C\u0632\u0626\u064A",
    name: "\u0627\u0644\u0627\u0633\u0645",
    title: "\u0627\u0644\u0639\u0646\u0648\u0627\u0646",
    date: "\u0627\u0644\u062A\u0627\u0631\u064A\u062E",
    type: "\u0627\u0644\u0646\u0648\u0639",
    size: "\u0627\u0644\u062D\u062C\u0645",
    subject: "\u0627\u0644\u0645\u0627\u062F\u0629",
    subjects: "\u0627\u0644\u0645\u0648\u0627\u062F",
    folder: "\u0627\u0644\u0645\u062C\u0644\u062F",
    deck: "\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629",
    decks: "\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A",
    tags: "\u0627\u0644\u0648\u0633\u0648\u0645",
    tags_ph: "\u0648\u0633\u0648\u0645 \u0645\u0641\u0635\u0648\u0644\u0629 \u0628\u0645\u0633\u0627\u0641\u0629",
    untitled: "\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646",
    favorite: "\u0645\u0641\u0636\u0644\u0629",
    unfavorite: "\u0625\u0632\u0627\u0644\u0629 \u0645\u0646 \u0627\u0644\u0645\u0641\u0636\u0644\u0629",
    favorites: "\u0627\u0644\u0645\u0641\u0636\u0644\u0629",
    recent: "\u0627\u0644\u0623\u062E\u064A\u0631\u0629",
    field_required: "{f} \u0645\u0637\u0644\u0648\u0628",
    invalid_value: "\u0642\u064A\u0645\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629",
    please_wait: "\u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631\u2026",
    not_found: "\u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F",
    total: "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A",
    overdue: "\u0645\u062A\u0623\u062E\u0631",
    completed: "\u0645\u0643\u062A\u0645\u0644",
    planned: "\u0627\u0644\u0645\u062E\u0637\u0637",
    priority: "\u0627\u0644\u0623\u0648\u0644\u0648\u064A\u0629",
    duration_min: "\u0627\u0644\u0645\u062F\u0629 (\u062F\u0642\u064A\u0642\u0629)",
    start_time: "\u0648\u0642\u062A \u0627\u0644\u0628\u062F\u0621",
    end_time: "\u0648\u0642\u062A \u0627\u0644\u0627\u0646\u062A\u0647\u0627\u0621",
    end_after_start: "\u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0648\u0642\u062A \u0627\u0644\u0627\u0646\u062A\u0647\u0627\u0621 \u0628\u0639\u062F \u0648\u0642\u062A \u0627\u0644\u0628\u062F\u0621",
    progress_note: "\u0645\u0644\u0627\u062D\u0638\u0629",
    welcome_title: "\u0623\u0647\u0644\u0627\u064B \u0628\u0643 \u0641\u064A APEX 27",
    your_name: "\u0627\u0633\u0645\u0643",
    language: "\u0627\u0644\u0644\u063A\u0629",
    get_started: "\u0627\u0628\u062F\u0623",
    theme: "\u0627\u0644\u0645\u0638\u0647\u0631",
    light: "\u0641\u0627\u062A\u062D",
    dark: "\u062F\u0627\u0643\u0646",
    week_starts: "\u064A\u0628\u062F\u0623 \u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u064A\u0648\u0645",
    day_sat: "\u0627\u0644\u0633\u0628\u062A",
    day_sun: "\u0627\u0644\u0623\u062D\u062F",
    day_mon: "\u0627\u0644\u0627\u062B\u0646\u064A\u0646",
    works_offline: "\u064A\u0639\u0645\u0644 \u0628\u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A",
    version: "\u0627\u0644\u0625\u0635\u062F\u0627\u0631",
    db_version: "\u0625\u0635\u062F\u0627\u0631 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
    platform: "\u0627\u0644\u0645\u0646\u0635\u0629",
    about: "\u062D\u0648\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642",
    settings_sub: "\u0627\u0644\u062A\u0641\u0636\u064A\u0644\u0627\u062A \u0648\u0627\u0644\u0623\u0647\u062F\u0627\u0641 \u0648\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0648\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
    good_morning: "\u0635\u0628\u0627\u062D \u0627\u0644\u062E\u064A\u0631",
    good_afternoon: "\u0645\u0633\u0627\u0621 \u0627\u0644\u062E\u064A\u0631",
    good_evening: "\u0645\u0633\u0627\u0621 \u0627\u0644\u0646\u0648\u0631",
    hero_sub: "\u0625\u0644\u064A\u0643 \u0645\u0644\u062E\u0635 \u062F\u0631\u0627\u0633\u062A\u0643 \u0644\u0644\u064A\u0648\u0645.",
    start_focus: "\u0627\u0628\u062F\u0623 \u0627\u0644\u062A\u0631\u0643\u064A\u0632",
    review_cards: "\u0631\u0627\u062C\u0639 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A",
    daily_progress: "\u0627\u0644\u062A\u0642\u062F\u0645 \u0627\u0644\u064A\u0648\u0645\u064A",
    weekly_progress: "\u0627\u0644\u062A\u0642\u062F\u0645 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A",
    total_hours: "\u0625\u062C\u0645\u0627\u0644\u064A \u0633\u0627\u0639\u0627\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u0629",
    hours_studied: "\u0633\u0627\u0639\u0629 \u062F\u0631\u0627\u0633\u0629",
    sessions_n: "{n} \u062C\u0644\u0633\u0629 \u0645\u0633\u062C\u0644\u0629",
    of_goal: "\u0645\u0646 \u0647\u062F\u0641 {m} \u062F",
    of_n: "\u0645\u0646 {n}",
    todays_tasks: "\u0645\u0647\u0627\u0645 \u0627\u0644\u064A\u0648\u0645",
    no_tasks_today: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0647\u0627\u0645 \u0644\u0644\u064A\u0648\u0645.",
    view_all: "\u0639\u0631\u0636 \u0627\u0644\u0643\u0644",
    upcoming_deadlines: "\u0627\u0644\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0646\u0647\u0627\u0626\u064A\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
    no_deadlines: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0648\u0627\u0639\u064A\u062F \u062E\u0644\u0627\u0644 14 \u064A\u0648\u0645\u064B\u0627.",
    in_days: "\u0628\u0639\u062F {n} \u0623\u064A\u0627\u0645",
    cards_due_today: "\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0633\u062A\u062D\u0642\u0629 \u0627\u0644\u064A\u0648\u0645",
    reviews_goal: "{n} / {g} \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u064A\u0648\u0645",
    quick_pomodoro: "\u0645\u0624\u0642\u062A \u062A\u0631\u0643\u064A\u0632 \u0633\u0631\u064A\u0639",
    focus_today_n: "\u062C\u0644\u0633\u0627\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0627\u0644\u064A\u0648\u0645: {n}",
    continue_studying: "\u0648\u0627\u0635\u0644 \u0627\u0644\u062F\u0631\u0627\u0633\u0629",
    nothing_to_continue: "\u0627\u0641\u062A\u062D \u0645\u0633\u062A\u0646\u062F\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0644\u064A\u0638\u0647\u0631 \u0647\u0646\u0627.",
    recent_subjects: "\u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u0645\u0641\u062A\u0648\u062D\u0629 \u0645\u0624\u062E\u0631\u064B\u0627",
    daily_achievements: "\u0625\u0646\u062C\u0627\u0632\u0627\u062A \u0627\u0644\u064A\u0648\u0645",
    ach_focus: "\u0623\u0643\u0645\u0644 \u062C\u0644\u0633\u0629 \u062A\u0631\u0643\u064A\u0632",
    ach_goal: "\u062D\u0642\u0642 {m} \u062F\u0642\u064A\u0642\u0629 \u062F\u0631\u0627\u0633\u0629",
    ach_cards: "\u0631\u0627\u062C\u0639 20 \u0628\u0637\u0627\u0642\u0629",
    ach_task: "\u0623\u0646\u062C\u0632 \u0645\u0647\u0645\u0629",
    ach_exam: "\u0623\u062F\u0650\u0651 \u0627\u0645\u062A\u062D\u0627\u0646\u064B\u0627",
    subject_progress: "\u062A\u0642\u062F\u0645 \u0627\u0644\u0645\u0648\u0627\u062F",
    learned_pct: "{p}% \u0645\u062A\u0639\u0644\u0645",
    ai_pages: "\u0627\u0644\u0635\u0641\u062D\u0627\u062A (\u0645\u0646 \u2013 \u0625\u0644\u0649)",
    ai_page_from: "\u0645\u0646 \u0635\u0641\u062D\u0629",
    ai_page_to: "\u0625\u0644\u0649 \u0635\u0641\u062D\u0629",
    ai_bad_range: "\u0631\u0642\u0645 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0623\u062E\u064A\u0631\u0629 \u0623\u0635\u063A\u0631 \u0645\u0646 \u0627\u0644\u0623\u0648\u0644\u0649",
    ai_instructions: "\u0643\u064A\u0641 \u062A\u0631\u064A\u062F \u0635\u064A\u0627\u063A\u0629 \u0627\u0644\u0623\u0633\u0626\u0644\u0629\u061F (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
    ai_instr_ph: "\u0645\u062B\u0627\u0644: \u0623\u0633\u0626\u0644\u0629 \u062A\u0637\u0628\u064A\u0642\u064A\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0639\u0631\u0627\u0636 \u0648\u0627\u0644\u0639\u0644\u0627\u062C\u060C \u0648\u0631\u0643\u0651\u0632 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 \u0627\u0644\u062B\u0627\u0646\u064A\u060C \u0648\u0627\u0643\u062A\u0628 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0642\u0635\u064A\u0631\u0629",
    ai_save_chat: "\u062D\u0641\u0638 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0643\u0645\u0644\u0627\u062D\u0638\u0629",
    ai_chat_empty: "\u0627\u0628\u062F\u0623 \u0645\u062D\u0627\u062F\u062B\u0629 \u0623\u0648\u0644\u0627\u064B \u062B\u0645 \u0627\u062D\u0641\u0638\u0647\u0627",
    ai_chat_saved: "\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629 (\u064A\u0645\u0643\u0646\u0643 \u0642\u0631\u0627\u0621\u062A\u0647\u0627 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644)",
    ai_chat_title: "\u0634\u0631\u062D",
    ai_you: "\u0623\u0646\u062A",
    ai_tutor: "\u0627\u0644\u0645\u062F\u0631\u0633",
    ocr_btn: "\u0627\u0633\u062A\u062E\u0631\u0627\u062C \u0627\u0644\u0646\u0635 (OCR)",
    ocr_page: "\u0635\u0641\u062D\u0629",
    ocr_all: "\u0643\u0644 \u0627\u0644\u0635\u0641\u062D\u0627\u062A",
    ocr_lang: "\u0627\u0644\u0644\u063A\u0629",
    ocr_scope: "\u0627\u0644\u0635\u0641\u062D\u0627\u062A",
    ocr_start: "\u0627\u0628\u062F\u0623",
    ocr_copy: "\u0646\u0633\u062E",
    ocr_copied: "\u062A\u0645 \u0627\u0644\u0646\u0633\u062E",
    ocr_save: "\u062D\u0641\u0638 \u0643\u0645\u0644\u0627\u062D\u0638\u0629",
    ocr_saved: "\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0646\u0635 \u0643\u0645\u0644\u0627\u062D\u0638\u0629",
    ocr_running: "\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0646\u0635...",
    ocr_done: "\u062A\u0645 \u0627\u0644\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0646\u0635",
    ocr_empty: "\u0644\u0645 \u064A\u064F\u0639\u062B\u0631 \u0639\u0644\u0649 \u0623\u064A \u0646\u0635",
    ocr_err: "\u0641\u0634\u0644 \u0627\u0644\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0646\u0635:",
    ocr_need_net: "\u064A\u0644\u0632\u0645 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u0641\u064A \u0623\u0648\u0644 \u0645\u0631\u0629 \u0644\u062A\u062D\u0645\u064A\u0644 \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0644\u063A\u0629",
    ocr_first: "\u064A\u0644\u0632\u0645 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u0641\u064A \u0623\u0648\u0644 \u0645\u0631\u0629 \u0644\u062A\u062D\u0645\u064A\u0644 \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0644\u063A\u0629 (\u062D\u0648\u0627\u0644\u064A 20 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A)\u060C \u062B\u0645 \u062A\u064F\u062E\u0632\u064E\u0651\u0646 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632",
    ocr_note_title: "\u0646\u0635 \u0645\u0633\u062A\u062E\u0631\u062C",
    ocr_result_ph: "\u0633\u064A\u0638\u0647\u0631 \u0627\u0644\u0646\u0635 \u0647\u0646\u0627",
    ocr_save_doc: "\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u0644\u0641 (\u064A\u0638\u0647\u0631 \u0641\u0648\u0642 \u0627\u0644\u0635\u0641\u062D\u0629)",
    ocr_saved_doc: "\u062A\u0645 \u0627\u0644\u062D\u0641\u0638: \u0627\u0644\u0646\u0635 \u0638\u0627\u0647\u0631 \u0641\u0648\u0642 \u0627\u0644\u0635\u0641\u062D\u0629\u060C \u0648\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u064A\u0642\u062F\u0631 \u064A\u0642\u0631\u0627\u0647",
    ocr_nothing: "\u0634\u063A\u0651\u0644 \u0627\u0644\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0646\u0635 \u0623\u0648\u0644\u0627\u064B",
    ai_pages_used: "\u0642\u0631\u0623\u062A \u0627\u0644\u0635\u0641\u062D\u0627\u062A",
    sheet_btn: "\u0648\u0631\u0642\u0629 \u0645\u0644\u0627\u062D\u0638\u0627\u062A",
    sheet_title: "\u0648\u0631\u0642\u0629 \u0645\u0644\u0627\u062D\u0638\u0627\u062A",
    sheet_after: "\u0628\u0639\u062F \u0635\u0641\u062D\u0629",
    sheet_ph: "\u0627\u0643\u062A\u0628 \u0647\u0646\u0627\u2026",
    sheet_new: "+ \u0648\u0631\u0642\u0629",
    sheet_del: "\u062D\u0630\u0641 \u0627\u0644\u0648\u0631\u0642\u0629",
    sheet_confirm: "\u0647\u0644 \u062A\u0631\u064A\u062F \u062D\u0630\u0641 \u0647\u0630\u0647 \u0627\u0644\u0648\u0631\u0642\u0629 \u0648\u0643\u0644 \u0645\u0627 \u0641\u064A\u0647\u0627\u061F",
    ink_btn: "\u0631\u0633\u0645 \u0628\u0627\u0644\u0642\u0644\u0645",
    ink_undo: "\u062A\u0631\u0627\u062C\u0639",
    ink_clear: "\u0645\u0633\u062D \u0627\u0644\u0635\u0641\u062D\u0629",
    ink_confirm: "\u0647\u0644 \u062A\u0631\u064A\u062F \u0645\u0633\u062D \u0643\u0644 \u0627\u0644\u0631\u0633\u0645 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629\u061F",
    ink_pen: "\u0642\u0644\u0645 \u062D\u0628\u0631",
    ink_hl: "\u0642\u0644\u0645 \u062A\u0638\u0644\u064A\u0644",
    ink_pencil: "\u0642\u0644\u0645 \u0631\u0635\u0627\u0635",
    ink_eraser: "\u0645\u0645\u062D\u0627\u0629",
    ink_size: "\u0627\u0644\u0645\u0642\u0627\u0633",
    read_label: "\u0648\u0642\u062A \u0627\u0644\u0642\u0631\u0627\u0621\u0629",
    read_page: "\u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629",
    prof_mem_title: "\u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u062F\u0643\u062A\u0648\u0631",
    prof_mem_empty: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0630\u0627\u0643\u0631\u0629 \u0628\u0639\u062F. \u062A\u0628\u062F\u0623 \u062A\u062A\u0643\u0648\u0651\u0646 \u0645\u0646 \u0623\u0648\u0644 \u0633\u0624\u0627\u0644 \u062A\u0633\u0623\u0644\u0647.",
    prof_mem_note: "\u0627\u0644\u0630\u0627\u0643\u0631\u0629 \u0645\u062D\u0641\u0648\u0638\u0629 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0641\u0642\u0637. \u062A\u0642\u062F\u0631 \u062A\u062D\u0630\u0641\u0647\u0627 \u0641\u064A \u0623\u064A \u0648\u0642\u062A.",
    prof_mem_delete: "\u062D\u0630\u0641 \u0627\u0644\u0630\u0627\u0643\u0631\u0629",
    prof_mem_confirm: "\u062A\u062D\u0630\u0641 \u0643\u0644 \u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u062F\u0643\u062A\u0648\u0631\u061F",
    prof_mem_deleted: "\u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u0630\u0627\u0643\u0631\u0629",
    pdf_outline: "\u0627\u0644\u0641\u0647\u0631\u0633",
    pdf_no_outline: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0641\u0647\u0631\u0633 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641",
    pdf_no_text: "\u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0644\u0627 \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0646\u0635 \u0642\u0627\u0628\u0644 \u0644\u0644\u0628\u062D\u062B (\u0631\u0628\u0645\u0627 \u0635\u0641\u062D\u0627\u062A \u0645\u0645\u0633\u0648\u062D\u0629 \u0636\u0648\u0626\u064A\u0627\u064B)",
    library_sub: "\u0645\u0633\u062A\u0646\u062F\u0627\u062A\u0643 \u0648\u0645\u0644\u0627\u062D\u0638\u0627\u062A\u0643 \u0648\u0645\u0648\u0627\u0631\u062F\u0643 \u0628\u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A",
    add_semester: "\u0625\u0636\u0627\u0641\u0629 \u0641\u0635\u0644",
    add_subject: "\u0625\u0636\u0627\u0641\u0629 \u0645\u0627\u062F\u0629",
    add_folder: "\u0625\u0636\u0627\u0641\u0629 \u0645\u062C\u0644\u062F",
    add_note: "\u0645\u0644\u0627\u062D\u0638\u0629 \u062C\u062F\u064A\u062F\u0629",
    add_files: "\u0625\u0636\u0627\u0641\u0629 \u0645\u0644\u0641\u0627\u062A",
    add_study_task: "\u062A\u062E\u0637\u064A\u0637 \u062F\u0631\u0627\u0633\u0629",
    all_semesters: "\u0643\u0644 \u0627\u0644\u0641\u0635\u0648\u0644",
    all_subjects: "\u0643\u0644 \u0627\u0644\u0645\u0648\u0627\u062F",
    view_toggle: "\u062A\u0628\u062F\u064A\u0644 \u0627\u0644\u0634\u0628\u0643\u0629 / \u0627\u0644\u0642\u0627\u0626\u0645\u0629",
    search_library: "\u0627\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u0633\u062A\u0646\u062F\u0627\u062A \u0648\u0627\u0644\u0646\u0635\u0648\u0635\u2026",
    search_in_subject: "\u0627\u0628\u062D\u062B \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0645\u0627\u062F\u0629\u2026",
    search_results: "{n} \u0646\u062A\u064A\u062C\u0629",
    no_results: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0646\u062A\u0627\u0626\u062C",
    no_favorites: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0641\u0636\u0644\u0629 \u0628\u0639\u062F. \u0627\u0636\u063A\u0637 \u0627\u0644\u0646\u062C\u0645\u0629 \u0639\u0644\u0649 \u0645\u0633\u062A\u0646\u062F.",
    no_recent: "\u0644\u0645 \u062A\u0641\u062A\u062D \u0634\u064A\u0626\u064B\u0627 \u0628\u0639\u062F.",
    no_subjects: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0648\u0627\u062F \u0628\u0639\u062F. \u0623\u0646\u0634\u0626 \u0623\u0648\u0644 \u0645\u0627\u062F\u0629.",
    n_documents: "{n} \u0645\u0633\u062A\u0646\u062F",
    n_items: "{n} \u0639\u0646\u0635\u0631",
    folder_empty: "\u0627\u0644\u0645\u062C\u0644\u062F \u0641\u0627\u0631\u063A. \u0623\u0636\u0641 \u0645\u0644\u0641\u0627\u062A \u0623\u0648 \u0645\u0644\u0627\u062D\u0638\u0627\u062A.",
    semester: "\u0627\u0644\u0641\u0635\u0644",
    semester_name: "\u0627\u0633\u0645 \u0627\u0644\u0641\u0635\u0644",
    semester_ph: "\u0645\u062B\u0627\u0644: \u062E\u0631\u064A\u0641 2026",
    default_cover: "\u0627\u0644\u063A\u0644\u0627\u0641 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A",
    custom_cover: "\u063A\u0644\u0627\u0641 \u0645\u062E\u0635\u0635",
    choose_image: "\u0627\u062E\u062A\u0631 \u0635\u0648\u0631\u0629",
    folder_name: "\u0627\u0633\u0645 \u0627\u0644\u0645\u062C\u0644\u062F",
    move_to: "\u0646\u0642\u0644 \u0625\u0644\u0649\u2026",
    destination: "\u0627\u0644\u0648\u062C\u0647\u0629",
    imported_n: "\u062A\u0645 \u0627\u0633\u062A\u064A\u0631\u0627\u062F {n} \u0645\u0644\u0641",
    metadata: "\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644",
    study_progress: "\u062A\u0642\u062F\u0645 \u0627\u0644\u062F\u0631\u0627\u0633\u0629",
    start_session: "\u0627\u0628\u062F\u0623 \u062C\u0644\u0633\u0629 \u062F\u0631\u0627\u0633\u0629",
    linked_tasks: "\u0645\u0647\u0627\u0645 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0627\u0644\u0645\u0631\u062A\u0628\u0637\u0629",
    no_linked_tasks: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0647\u0627\u0645 \u062F\u0631\u0627\u0633\u0629 \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u0646\u062F.",
    file_missing: "\u0627\u0644\u0645\u0644\u0641 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0627\u0644\u062A\u062E\u0632\u064A\u0646.",
    parse_failed: "\u062A\u0639\u0630\u0651\u0631 \u0642\u0631\u0627\u0621\u0629 \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641: {msg}",
    save_copy: "\u062D\u0641\u0638 \u0646\u0633\u062E\u0629",
    pdf_stored_only: "\u0645\u0644\u0641\u0627\u062A PDF \u062A\u064F\u062D\u0641\u0638 \u0648\u062A\u064F\u0646\u0638\u0651\u0645 \u0647\u0646\u0627. \u0641\u062A\u062D\u0647\u0627 \u0648\u062A\u0639\u0644\u064A\u0642\u0647\u0627 \u062E\u0627\u0631\u062C \u0646\u0637\u0627\u0642 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u2014 \u0627\u0633\u062A\u062E\u062F\u0645 \xAB\u062D\u0641\u0638 \u0646\u0633\u062E\u0629\xBB \u0644\u0641\u062A\u062D\u0647\u0627 \u0641\u064A \u062A\u0637\u0628\u064A\u0642 \u0622\u062E\u0631.",
    no_preview: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0639\u0627\u064A\u0646\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0646\u0648\u0639 \u0645\u0646 \u0627\u0644\u0645\u0644\u0641\u0627\u062A.",
    empty_document: "\u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u0646\u062F \u0641\u0627\u0631\u063A.",
    slide_n: "\u0627\u0644\u0634\u0631\u064A\u062D\u0629 {n}",
    pptx_note: "\u064A\u064F\u0639\u0631\u0636 \u0646\u0635 \u0643\u0644 \u0634\u0631\u064A\u062D\u0629\u061B \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u062A\u062E\u0637\u064A\u0637\u0627\u062A \u0644\u0627 \u062A\u064F\u0639\u0631\u0636.",
    confirm_delete_subject: "\u062D\u0630\u0641 \xAB{name}\xBB\u061F \u0633\u064A\u062A\u0645 \u062D\u0630\u0641 {docs} \u0645\u0633\u062A\u0646\u062F\u0627\u062A \u0648{folders} \u0645\u062C\u0644\u062F\u0627\u062A \u0648\u0645\u0644\u0641\u0627\u062A\u0647\u0627. \u062A\u0628\u0642\u0649 \u0627\u0644\u0645\u0647\u0627\u0645 ({tasks}) \u0648\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A ({notes}) \u0645\u062D\u0641\u0648\u0638\u0629 \u062F\u0648\u0646 \u0631\u0628\u0637 \u0628\u0647\u0630\u0647 \u0627\u0644\u0645\u0627\u062F\u0629.",
    confirm_delete_folder: "\u062D\u0630\u0641 \xAB{name}\xBB \u0645\u0639 {folders} \u0645\u062C\u0644\u062F\u0627\u062A \u0641\u0631\u0639\u064A\u0629 \u0648{docs} \u0645\u0633\u062A\u0646\u062F\u0627\u062A\u061F \u0633\u064A\u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u0645\u0644\u0641\u0627\u062A.",
    confirm_delete_doc: "\u062D\u0630\u0641 \xAB{name}\xBB\u061F \u0633\u064A\u064F\u062D\u0630\u0641 \u0645\u0644\u0641\u0647. \u062A\u0628\u0642\u0649 \u0627\u0644\u0645\u0647\u0627\u0645 \u0627\u0644\u0645\u0631\u062A\u0628\u0637\u0629.",
    linked_task: "\u0645\u0647\u0645\u0629 \u0645\u0631\u062A\u0628\u0637\u0629",
    browse: "\u0627\u0633\u062A\u0639\u0631\u0627\u0636",
    import: "\u0627\u0633\u062A\u064A\u0631\u0627\u062F",
    new_deck: "\u0645\u062C\u0645\u0648\u0639\u0629 \u062C\u062F\u064A\u062F\u0629",
    deck_name: "\u0627\u0633\u0645 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629",
    parent_deck: "\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 \u0627\u0644\u0623\u0645",
    study: "\u062F\u0631\u0627\u0633\u0629",
    study_all: "\u0627\u062F\u0631\u0633 \u0643\u0644 \u0627\u0644\u0645\u0633\u062A\u062D\u0642",
    n_cards: "{n} \u0628\u0637\u0627\u0642\u0629",
    learning: "\u0642\u064A\u062F \u0627\u0644\u062A\u0639\u0644\u0645",
    due: "\u0645\u0633\u062A\u062D\u0642\u0629",
    new: "\u062C\u062F\u064A\u062F\u0629",
    mature: "\u0646\u0627\u0636\u062C\u0629",
    young: "\u062D\u062F\u064A\u062B\u0629",
    retention: "\u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638",
    retention_30d: "\u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 (30 \u064A\u0648\u0645\u064B\u0627)",
    daily_review_goal: "\u0647\u062F\u0641 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u064A\u0648\u0645\u064A",
    no_decks: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0628\u0639\u062F. \u0623\u0646\u0634\u0626 \u0645\u062C\u0645\u0648\u0639\u0629 \u0623\u0648 \u0627\u0633\u062A\u0648\u0631\u062F \u062D\u0632\u0645\u0629 Anki.",
    flashcards_sub: "\u062A\u0643\u0631\u0627\u0631 \u0645\u062A\u0628\u0627\u0639\u062F \u0628\u0623\u0633\u0644\u0648\u0628 Anki\u060C \u0628\u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A",
    manage: "\u0625\u062F\u0627\u0631\u0629",
    add_subdeck: "\u0625\u0636\u0627\u0641\u0629 \u0645\u062C\u0645\u0648\u0639\u0629 \u0641\u0631\u0639\u064A\u0629",
    merge_into: "\u062F\u0645\u062C \u0641\u064A\u2026",
    move_deck: "\u0646\u0642\u0644 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 \u0625\u0644\u0649\u2026",
    export_apkg: "\u062A\u0635\u062F\u064A\u0631 .apkg (Anki)",
    export_json: "\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 (.json)",
    export_tsv: "\u062A\u0635\u062F\u064A\u0631 \u0643\u0646\u0635 (.txt)",
    confirm_merge: "\u062F\u0645\u062C \xAB{a}\xBB \u0648\u0645\u062C\u0645\u0648\u0639\u0627\u062A\u0647\u0627 \u0627\u0644\u0641\u0631\u0639\u064A\u0629 \u0641\u064A \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629\u061F \u0633\u062A\u064F\u0646\u0642\u0644 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u062A\u064F\u062D\u0630\u0641 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 \u0627\u0644\u0623\u0635\u0644\u064A\u0629.",
    merged: "\u062A\u0645 \u0627\u0644\u062F\u0645\u062C",
    no_other_decks: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u062C\u0645\u0648\u0639\u0629 \u0623\u062E\u0631\u0649 \u0644\u0644\u0627\u062E\u062A\u064A\u0627\u0631.",
    confirm_delete_deck: "\u062D\u0630\u0641 \xAB{name}\xBB \u0645\u0639 {n} \u0628\u0637\u0627\u0642\u0629 \u0648{s} \u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0641\u0631\u0639\u064A\u0629\u061F \u064A\u064F\u062D\u0630\u0641 \u0633\u062C\u0644 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0623\u064A\u0636\u064B\u0627.",
    deck_empty: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0628\u0637\u0627\u0642\u0627\u062A \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 \u0628\u0639\u062F.",
    add_card: "\u0625\u0636\u0627\u0641\u0629 \u0628\u0637\u0627\u0642\u0629",
    edit_card: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0628\u0637\u0627\u0642\u0629",
    card_added: "\u062A\u0645\u062A \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0628\u0637\u0627\u0642\u0629",
    card_type: "\u0646\u0648\u0639 \u0627\u0644\u0628\u0637\u0627\u0642\u0629",
    type_basic: "\u0623\u0633\u0627\u0633\u064A\u0629 (\u0633\u0624\u0627\u0644 \u0648\u062C\u0648\u0627\u0628)",
    type_reversed: "\u0623\u0633\u0627\u0633\u064A\u0629 (\u0648\u0639\u0643\u0633\u064A\u0629)",
    type_cloze: "\u0645\u0644\u0621 \u0627\u0644\u0641\u0631\u0627\u063A",
    type_image: "\u0628\u0637\u0627\u0642\u0629 \u0635\u0648\u0631\u0629",
    front: "\u0627\u0644\u0648\u062C\u0647 \u0627\u0644\u0623\u0645\u0627\u0645\u064A",
    card_back: "\u0627\u0644\u0648\u062C\u0647 \u0627\u0644\u062E\u0644\u0641\u064A",
    extra: "\u0625\u0636\u0627\u0641\u064A (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
    front_required: "\u0627\u0644\u0648\u062C\u0647 \u0627\u0644\u0623\u0645\u0627\u0645\u064A \u0645\u0637\u0644\u0648\u0628",
    back_required: "\u0627\u0644\u0648\u062C\u0647 \u0627\u0644\u062E\u0644\u0641\u064A \u0645\u0637\u0644\u0648\u0628",
    cloze_text: "\u0627\u0644\u0646\u0635 \u0645\u0639 \u0627\u0644\u0641\u0631\u0627\u063A\u0627\u062A",
    cloze_hint: "\u062D\u062F\u0651\u062F \u0646\u0635\u064B\u0627 \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0625\u0646\u0634\u0627\u0621 \u0641\u0631\u0627\u063A\xBB.",
    make_cloze: "\u0625\u0646\u0634\u0627\u0621 \u0641\u0631\u0627\u063A",
    select_text_first: "\u062D\u062F\u0651\u062F \u0646\u0635\u064B\u0627 \u0623\u0648\u0644\u064B\u0627",
    cloze_required: "\u0623\u0636\u0641 \u0641\u0631\u0627\u063A\u064B\u0627 \u0648\u0627\u062D\u062F\u064B\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644\u060C \u0645\u062B\u0644 {{c1::\u0627\u0644\u0625\u062C\u0627\u0628\u0629}}",
    confirm_cloze_orphans: "\u062D\u0630\u0641 \u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0641\u0631\u0627\u063A\u0627\u062A \u0633\u064A\u062D\u0630\u0641 {n} \u0628\u0637\u0627\u0642\u0629 \u0648\u0633\u062C\u0644\u0647\u0627. \u0647\u0644 \u062A\u0631\u064A\u062F \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629\u061F",
    add_field: "\u0625\u0636\u0627\u0641\u0629 \u062D\u0642\u0644",
    create_deck_first: "\u0623\u0646\u0634\u0626 \u0645\u062C\u0645\u0648\u0639\u0629 \u0623\u0648\u0644\u064B\u0627",
    suspended: "\u0645\u0648\u0642\u0648\u0641\u0629",
    relearning: "\u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u0644\u0645",
    review: "\u0645\u0631\u0627\u062C\u0639\u0629",
    state: "\u0627\u0644\u062D\u0627\u0644\u0629",
    question: "\u0627\u0644\u0633\u0624\u0627\u0644",
    showing_first: "\u0639\u0631\u0636 \u0623\u0648\u0644 {n} \u0645\u0646 {t}",
    n_selected: "\u062A\u0645 \u062A\u062D\u062F\u064A\u062F {n}",
    add_tag: "\u0625\u0636\u0627\u0641\u0629 \u0648\u0633\u0645",
    suspend_toggle: "\u0625\u064A\u0642\u0627\u0641 / \u0627\u0633\u062A\u0626\u0646\u0627\u0641",
    confirm_delete_cards: "\u062D\u0630\u0641 {n} \u0628\u0637\u0627\u0642\u0629 \u0648\u0633\u062C\u0644\u0647\u0627\u061F",
    all_states: "\u0643\u0644 \u0627\u0644\u062D\u0627\u0644\u0627\u062A",
    all_decks: "\u0643\u0644 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A",
    search_cards: "\u0627\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A\u2026",
    reviews_14d: "\u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0627\u062A\u060C \u0622\u062E\u0631 14 \u064A\u0648\u0645\u064B\u0627",
    forecast_14d: "\u062A\u0648\u0642\u0639 \u0627\u0644\u0627\u0633\u062A\u062D\u0642\u0627\u0642\u060C 14 \u064A\u0648\u0645\u064B\u0627 \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
    browse_cards: "\u0627\u0633\u062A\u0639\u0631\u0627\u0636 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A",
    check_again: "\u062A\u062D\u0642\u0642 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649",
    wait_learning: "\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u062A\u0639\u0644\u0645 \u0644\u064A\u0633\u062A \u0645\u0633\u062A\u062D\u0642\u0629 \u0628\u0639\u062F",
    next_card_in: "\u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629 \u0628\u0639\u062F \u0646\u062D\u0648 {m} \u062F\u0642\u064A\u0642\u0629",
    nothing_due: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0627 \u0647\u0648 \u0645\u0633\u062A\u062D\u0642 \u0627\u0644\u0622\u0646",
    nothing_due_sub: "\u0639\u064F\u062F \u0644\u0627\u062D\u0642\u064B\u0627\u060C \u0623\u0648 \u0623\u0636\u0641 \u0628\u0637\u0627\u0642\u0627\u062A \u062C\u062F\u064A\u062F\u0629.",
    finish: "\u0625\u0646\u0647\u0627\u0621",
    session_done: "\u0627\u0643\u062A\u0645\u0644\u062A \u0627\u0644\u062C\u0644\u0633\u0629!",
    session_summary: "\u0631\u0627\u062C\u0639\u062A {n} \u0628\u0637\u0627\u0642\u0629 \u0641\u064A \u0646\u062D\u0648 {m} \u062F\u0642\u064A\u0642\u0629.",
    show_answer: "\u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u0625\u062C\u0627\u0628\u0629",
    rate_again: "\u0645\u062C\u062F\u062F\u064B\u0627",
    rate_hard: "\u0635\u0639\u0628",
    rate_good: "\u062C\u064A\u062F",
    rate_easy: "\u0633\u0647\u0644",
    import_done: "\u0627\u0643\u062A\u0645\u0644 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F",
    import_failed: "\u0641\u0634\u0644 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F",
    import_summary: "\u062A\u0645 \u0627\u0633\u062A\u064A\u0631\u0627\u062F {c} \u0628\u0637\u0627\u0642\u0629 \u0625\u0644\u0649 {d} \u0645\u062C\u0645\u0648\u0639\u0629.",
    import_skipped: "\u062A\u0645 \u062A\u062E\u0637\u064A {n} \u0628\u0637\u0627\u0642\u0629 \u0645\u0643\u0631\u0631\u0629.",
    importing: "\u062C\u0627\u0631\u064D \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F\u2026",
    exporting: "\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u0635\u062F\u064A\u0631\u2026",
    export_done: "\u062A\u0645 \u062A\u0635\u062F\u064A\u0631 {n} \u0639\u0646\u0635\u0631.",
    no_rows_found: "\u0644\u0645 \u064A\u064F\u0639\u062B\u0631 \u0639\u0644\u0649 \u0628\u0637\u0627\u0642\u0627\u062A \u0641\u064A \u0627\u0644\u0645\u0644\u0641. \u0627\u0644\u0635\u064A\u063A\u0629: \u0627\u0644\u0648\u062C\u0647 \u0627\u0644\u0623\u0645\u0627\u0645\u064A TAB \u0627\u0644\u0648\u062C\u0647 \u0627\u0644\u062E\u0644\u0641\u064A TAB \u0627\u0644\u0648\u0633\u0648\u0645.",
    mode_merge: "\u062F\u0645\u062C (\u0625\u0636\u0627\u0641\u0629 \u0625\u0644\u0649 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0627\u0644\u064A\u0629)",
    mode_merge_desc: "\u064A\u062D\u062A\u0641\u0638 \u0628\u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0648\u064A\u0636\u064A\u0641 \u0639\u0646\u0627\u0635\u0631 \u0627\u0644\u0646\u0633\u062E\u0629. \u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0630\u0627\u062A \u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0646\u0641\u0633\u0647 \u062A\u064F\u062D\u062F\u064E\u0651\u062B.",
    mode_replace: "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0643\u0644 \u0634\u064A\u0621",
    mode_replace_desc: "\u064A\u0645\u0633\u062D \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0648\u064A\u062D\u0645\u0651\u0644 \u0627\u0644\u0646\u0633\u062E\u0629. \u064A\u062A\u0645 \u062A\u0646\u0632\u064A\u0644 \u0646\u0633\u062E\u0629 \u0623\u0645\u0627\u0646 \u0645\u0646 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0623\u0648\u0644\u064B\u0627.",
    partial_merge_only: "\u0647\u0630\u0647 \u0646\u0633\u062E\u0629 \u062C\u0632\u0626\u064A\u0629\u060C \u0644\u0630\u0644\u0643 \u0627\u0644\u062F\u0645\u062C \u0641\u0642\u0637 \u0645\u062A\u0627\u062D.",
    mode_random: "\u0627\u062E\u062A\u064A\u0627\u0631 \u0639\u0634\u0648\u0627\u0626\u064A",
    mode_manual: "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0623\u0633\u0626\u0644\u0629",
    exams: "\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A",
    exams_sub: "\u0623\u0646\u0634\u0626 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0648\u0628\u0646\u0648\u0643 \u0623\u0633\u0626\u0644\u0629 \u0648\u062A\u0627\u0628\u0639 \u0623\u062F\u0627\u0621\u0643 \u2014 \u0628\u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A",
    create_exam: "\u0625\u0646\u0634\u0627\u0621 \u0627\u0645\u062A\u062D\u0627\u0646",
    edit_exam: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646",
    start_exam: "\u0627\u0628\u062F\u0623 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646",
    add_question: "\u0625\u0636\u0627\u0641\u0629 \u0633\u0624\u0627\u0644",
    edit_question: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0633\u0624\u0627\u0644",
    question_bank: "\u0628\u0646\u0643 \u0627\u0644\u0623\u0633\u0626\u0644\u0629",
    exam_history: "\u0627\u0644\u0633\u062C\u0644",
    no_exams: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0628\u0639\u062F.",
    no_questions: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0623\u0633\u0626\u0644\u0629 \u0628\u0639\u062F.",
    no_attempts: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0628\u0639\u062F.",
    question_count: "\u0639\u062F\u062F \u0627\u0644\u0623\u0633\u0626\u0644\u0629",
    question_text: "\u0646\u0635 \u0627\u0644\u0633\u0624\u0627\u0644",
    explanation: "\u0627\u0644\u0634\u0631\u062D (\u064A\u0638\u0647\u0631 \u0628\u0639\u062F \u0627\u0644\u062A\u0635\u062D\u064A\u062D)",
    option: "\u062E\u064A\u0627\u0631",
    add_option: "\u0625\u0636\u0627\u0641\u0629 \u062E\u064A\u0627\u0631",
    blank_hint: "\u0627\u0643\u062A\u0628 \u0646\u0635 \u0627\u0644\u0633\u0624\u0627\u0644 \u0648\u0636\u0639 \u0643\u0644 \u0641\u0631\u0627\u063A \u0628\u064A\u0646 \u0642\u0648\u0633\u064A\u0646 \u0645\u0632\u062F\u0648\u062C\u064A\u0646\u060C \u0645\u062B\u0644: \u064A\u0636\u062E [[\u0627\u0644\u0642\u0644\u0628]] \u0627\u0644\u062F\u0645. \u0627\u0633\u062A\u062E\u062F\u0645 [[\u0625\u062C\u0627\u0628\u0629|\u0628\u062F\u064A\u0644]] \u0644\u0642\u0628\u0648\u0644 \u0625\u062C\u0627\u0628\u062A\u064A\u0646.",
    blank_required: "\u0623\u0636\u0641 \u0641\u0631\u0627\u063A\u064B\u0627 \u0648\u0627\u062D\u062F\u064B\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0628\u064A\u0646 [[\u0642\u0648\u0633\u064A\u0646 \u0645\u0632\u062F\u0648\u062C\u064A\u0646]]",
    mcq_invalid: "\u0623\u0636\u0641 \u062E\u064A\u0627\u0631\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0648\u062D\u062F\u0651\u062F \u0627\u0644\u0635\u062D\u064A\u062D",
    answer_required: "\u0623\u062F\u062E\u0644 \u0625\u062C\u0627\u0628\u0629 \u0645\u0642\u0628\u0648\u0644\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644",
    accepted_answers: "\u0627\u0644\u0625\u062C\u0627\u0628\u0627\u062A \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629 (\u0627\u0641\u0635\u0644 \u0628\u0640 |)",
    answers_ph: "\u0645\u062B\u0627\u0644: \u0627\u0644\u0645\u062E\u064A\u062E | \u0645\u062E\u064A\u062E",
    selection: "\u0637\u0631\u064A\u0642\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631",
    time_limit_min: "\u0627\u0644\u0645\u062F\u0629 \u0627\u0644\u0632\u0645\u0646\u064A\u0629 (\u062F\u0642\u064A\u0642\u0629)",
    no_limit: "\u0628\u062F\u0648\u0646 \u062D\u062F",
    random_n: "{n} \u0623\u0633\u0626\u0644\u0629 \u0639\u0634\u0648\u0627\u0626\u064A\u0629",
    attempts_n: "{n} \u0645\u062D\u0627\u0648\u0644\u0629",
    best_score: "\u0627\u0644\u0623\u0641\u0636\u0644: {p}%",
    pick_questions: "\u0627\u062E\u062A\u0631 \u0633\u0624\u0627\u0644\u064B\u0627 \u0648\u0627\u062D\u062F\u064B\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644",
    difficulty: "\u0627\u0644\u0635\u0639\u0648\u0628\u0629",
    submit_exam: "\u062A\u0633\u0644\u064A\u0645",
    confirm_submit: "\u0647\u0646\u0627\u0643 {n} \u0633\u0624\u0627\u0644 \u0628\u0644\u0627 \u0625\u062C\u0627\u0628\u0629. \u0647\u0644 \u062A\u0633\u0644\u0651\u0645 \u0639\u0644\u0649 \u0623\u064A \u062D\u0627\u0644\u061F",
    time_up: "\u0627\u0646\u062A\u0647\u0649 \u0627\u0644\u0648\u0642\u062A \u2014 \u062A\u0645 \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646.",
    auto_submitted: "\u0633\u064F\u0644\u0651\u0645 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 (\u0627\u0646\u062A\u0647\u0649 \u0627\u0644\u0648\u0642\u062A)",
    your_answer: "\u0625\u062C\u0627\u0628\u062A\u0643",
    no_answer: "\u2014",
    correct_answer: "\u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629",
    confirm_delete_exam: "\u062D\u0630\u0641 \xAB{name}\xBB\u061F \u062A\u0628\u0642\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0641\u064A \u0627\u0644\u0633\u062C\u0644.",
    confirm_delete_question: "\u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u0633\u0624\u0627\u0644\u061F \u0633\u064A\u064F\u0632\u0627\u0644 \u0645\u0646 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0633\u062A\u062E\u062F\u0645\u0647.",
    performance: "\u0627\u0644\u0623\u062F\u0627\u0621",
    avg_exam_score: "\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u062F\u0631\u062C\u0627\u062A",
    time_taken: "\u0627\u0644\u0648\u0642\u062A \u0627\u0644\u0645\u0633\u062A\u063A\u0631\u0642",
    only_incorrect: "\u0639\u0631\u0636 \u0627\u0644\u0625\u062C\u0627\u0628\u0627\u062A \u0627\u0644\u062E\u0627\u0637\u0626\u0629 \u0641\u0642\u0637",
    all_correct: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0627 \u064A\u064F\u0639\u0631\u0636 \u2014 \u0643\u0644 \u0627\u0644\u0625\u062C\u0627\u0628\u0627\u062A \u0635\u062D\u064A\u062D\u0629.",
    notes_sub: "\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0628\u0644\u0627 \u062A\u0634\u062A\u064A\u062A\u060C \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0627\u0644\u0645\u0648\u0627\u062F \u0648\u0627\u0644\u0645\u0633\u062A\u0646\u062F\u0627\u062A",
    new_note: "\u0645\u0644\u0627\u062D\u0638\u0629 \u062C\u062F\u064A\u062F\u0629",
    search_notes: "\u0627\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A\u2026",
    favorites_only: "\u0627\u0644\u0645\u0641\u0636\u0644\u0629 \u0641\u0642\u0637",
    export_notes: "\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0643\u0644 (.md)",
    focus_mode: "\u0648\u0636\u0639 \u0627\u0644\u062A\u0631\u0643\u064A\u0632",
    attach_to_document: "\u0627\u0644\u0645\u0633\u062A\u0646\u062F \u0627\u0644\u0645\u0631\u0641\u0642",
    confirm_delete_note: "\u062D\u0630\u0641 \xAB{name}\xBB\u061F \u0633\u062A\u064F\u062D\u0630\u0641 \u0623\u064A\u0636\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629.",
    pomodoro_sub: "\u0645\u0624\u0642\u062A \u062A\u0631\u0643\u064A\u0632 \u064A\u0633\u062A\u0645\u0631 \u062D\u062A\u0649 \u0628\u0639\u062F \u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u062A\u0637\u0628\u064A\u0642",
    focus_min: "\u0627\u0644\u062A\u0631\u0643\u064A\u0632 (\u062F\u0642\u064A\u0642\u0629)",
    short_min: "\u0627\u0633\u062A\u0631\u0627\u062D\u0629 \u0642\u0635\u064A\u0631\u0629 (\u062F\u0642\u064A\u0642\u0629)",
    long_min: "\u0627\u0633\u062A\u0631\u0627\u062D\u0629 \u0637\u0648\u064A\u0644\u0629 (\u062F\u0642\u064A\u0642\u0629)",
    long_every: "\u0627\u0633\u062A\u0631\u0627\u062D\u0629 \u0637\u0648\u064A\u0644\u0629 \u0643\u0644 N \u062C\u0644\u0633\u0627\u062A",
    customize: "\u062A\u062E\u0635\u064A\u0635",
    pomo_settings: "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632",
    start: "\u0627\u0628\u062F\u0623",
    pause: "\u0625\u064A\u0642\u0627\u0641 \u0645\u0624\u0642\u062A",
    resume: "\u0645\u062A\u0627\u0628\u0639\u0629",
    reset: "\u0625\u0639\u0627\u062F\u0629 \u0636\u0628\u0637",
    skip: "\u062A\u062E\u0637\u064D\u0651",
    no_subject: "\u0628\u062F\u0648\u0646 \u0645\u0627\u062F\u0629",
    no_task: "\u0628\u062F\u0648\u0646 \u0645\u0647\u0645\u0629",
    focus_today: "\u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0627\u0644\u064A\u0648\u0645",
    focus_week: "\u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639",
    sessions_completed: "\u0627\u0644\u062C\u0644\u0633\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0645\u0644\u0629",
    stopped_early: "\u0623\u064F\u0648\u0642\u0641 \u0645\u0628\u0643\u0631\u064B\u0627",
    session_history: "\u0633\u062C\u0644 \u0627\u0644\u062C\u0644\u0633\u0627\u062A",
    no_sessions_yet: "\u0644\u0627 \u062A\u0648\u062C\u062F \u062C\u0644\u0633\u0627\u062A \u0628\u0639\u062F.",
    auto_start_next: "\u0627\u0628\u062F\u0623 \u0627\u0644\u0645\u0631\u062D\u0644\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627",
    focus_done_title: "\u0627\u0643\u062A\u0645\u0644\u062A \u062C\u0644\u0633\u0629 \u0627\u0644\u062A\u0631\u0643\u064A\u0632",
    focus_done_body: "\u062D\u0627\u0646 \u0648\u0642\u062A \u0627\u0644\u0627\u0633\u062A\u0631\u0627\u062D\u0629.",
    break_over_title: "\u0627\u0646\u062A\u0647\u062A \u0627\u0644\u0627\u0633\u062A\u0631\u0627\u062D\u0629",
    break_over_body: "\u0647\u0644 \u0623\u0646\u062A \u062C\u0627\u0647\u0632 \u0644\u062C\u0644\u0633\u0629 \u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0627\u0644\u062A\u0627\u0644\u064A\u0629\u061F",
    total_focus_time: "\u0625\u062C\u0645\u0627\u0644\u064A \u0648\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632",
    phase_focus: "\u062A\u0631\u0643\u064A\u0632",
    phase_short: "\u0627\u0633\u062A\u0631\u0627\u062D\u0629 \u0642\u0635\u064A\u0631\u0629",
    phase_long: "\u0627\u0633\u062A\u0631\u0627\u062D\u0629 \u0637\u0648\u064A\u0644\u0629",
    planner_sub: "\u062E\u0637\u0637 \u0645\u0647\u0627\u0645\u0643\u060C \u0648\u0627\u0631\u0628\u0637\u0647\u0627 \u0628\u0645\u0633\u062A\u0646\u062F\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0628\u0629\u060C \u0648\u062A\u0627\u0628\u0639 \u0627\u0644\u0625\u0646\u062C\u0627\u0632",
    add_task: "\u0625\u0636\u0627\u0641\u0629 \u0645\u0647\u0645\u0629",
    edit_task: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0647\u0645\u0629",
    daily: "\u064A\u0648\u0645\u064A",
    weekly: "\u0623\u0633\u0628\u0648\u0639\u064A",
    monthly: "\u0634\u0647\u0631\u064A",
    no_tasks_day: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0647\u0627\u0645 \u0645\u062E\u0637\u0637\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u064A\u0648\u0645.",
    n_tasks: "{n} \u0645\u0647\u0627\u0645",
    prio_high: "\u0639\u0627\u0644\u064A\u0629",
    prio_med: "\u0645\u062A\u0648\u0633\u0637\u0629",
    prio_low: "\u0645\u0646\u062E\u0641\u0636\u0629",
    due_on: "\u0645\u0648\u0639\u062F {d}",
    confirm_delete_task: "\u062D\u0630\u0641 \xAB{name}\xBB\u061F",
    mark_done: "\u062A\u062D\u062F\u064A\u062F \u0643\u0645\u0646\u062C\u0632",
    task_completed: "\u062A\u0645 \u0625\u0646\u062C\u0627\u0632 \u0627\u0644\u0645\u0647\u0645\u0629",
    library_document: "\u0645\u0633\u062A\u0646\u062F \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629",
    study_section: "\u0627\u0644\u0642\u0633\u0645",
    section_ph: "\u0645\u062B\u0627\u0644: \u0627\u0644\u0641\u0635\u0644 2",
    target: "\u0627\u0644\u0647\u062F\u0641",
    target_ph: "\u0645\u062B\u0627\u0644: \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0645\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u062F\u062F\u0629",
    repeat: "\u0627\u0644\u062A\u0643\u0631\u0627\u0631",
    repeat_until: "\u0627\u0644\u062A\u0643\u0631\u0627\u0631 \u062D\u062A\u0649",
    rep_none: "\u0628\u062F\u0648\u0646 \u062A\u0643\u0631\u0627\u0631",
    rep_daily: "\u064A\u0648\u0645\u064A",
    rep_weekly: "\u0623\u0633\u0628\u0648\u0639\u064A",
    rep_monthly: "\u0634\u0647\u0631\u064A",
    deadline: "\u0627\u0644\u0645\u0648\u0639\u062F \u0627\u0644\u0646\u0647\u0627\u0626\u064A",
    logged_minutes: "\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 {m} \u062F",
    record_work: "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0639\u0645\u0644",
    minutes_done: "\u062F\u0642\u0627\u0626\u0642 \u0627\u0644\u062F\u0631\u0627\u0633\u0629",
    doc_progress_pct: "\u062A\u0642\u062F\u0645 \u0627\u0644\u0645\u0633\u062A\u0646\u062F (%)",
    enable_task_reminders: "\u0630\u0643\u0651\u0631\u0646\u064A \u0642\u0628\u0644 \u0627\u0644\u0645\u0647\u0627\u0645",
    remind_before_min: "\u062F\u0642\u0627\u0626\u0642 \u0642\u0628\u0644 \u0627\u0644\u0645\u0647\u0645\u0629",
    stats_sub: "\u0643\u0644 \u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0647\u0646\u0627 \u0645\u062D\u0633\u0648\u0628\u0629 \u0645\u0646 \u0633\u062C\u0644\u0627\u062A\u0643 \u0623\u0646\u062A",
    this_week: "\u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639",
    this_month: "\u0647\u0630\u0627 \u0627\u0644\u0634\u0647\u0631",
    completed_tasks: "\u0627\u0644\u0645\u0647\u0627\u0645 \u0627\u0644\u0645\u0646\u062C\u0632\u0629",
    cards_reviewed: "\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0645\u0631\u0627\u062C\u064E\u0639\u0629",
    no_retention_yet: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u062D\u062A\u0641\u0627\u0638 \u0628\u0639\u062F",
    study_streak: "\u0633\u0644\u0633\u0644\u0629 \u0627\u0644\u062F\u0631\u0627\u0633\u0629",
    best_streak: "\u0627\u0644\u0623\u0641\u0636\u0644: {n} \u0623\u064A\u0627\u0645",
    stats_empty: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0639\u062F. \u0627\u062F\u0631\u0633 \u0623\u0648 \u0631\u0627\u062C\u0639 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0623\u0648 \u0623\u062F\u0650\u0651 \u0627\u0645\u062A\u062D\u0627\u0646\u064B\u0627 \u0644\u062A\u0638\u0647\u0631 \u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A.",
    daily_hours: "\u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 (\u0622\u062E\u0631 14 \u064A\u0648\u0645\u064B\u0627)",
    weekly_hours: "\u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A\u0629 (\u0622\u062E\u0631 8 \u0623\u0633\u0627\u0628\u064A\u0639)",
    monthly_hours: "\u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0627\u0644\u0634\u0647\u0631\u064A\u0629 (\u0622\u062E\u0631 6 \u0623\u0634\u0647\u0631)",
    time_by_subject: "\u0627\u0644\u0648\u0642\u062A \u062D\u0633\u0628 \u0627\u0644\u0645\u0627\u062F\u0629",
    exam_scores: "\u062F\u0631\u062C\u0627\u062A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A",
    flashcards_reviewed: "\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0645\u0631\u0627\u062C\u064E\u0639\u0629 (14 \u064A\u0648\u0645\u064B\u0627)",
    no_reviews_yet: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0631\u0627\u062C\u0639\u0627\u062A \u0628\u0639\u062F.",
    activity: "\u0627\u0644\u0646\u0634\u0627\u0637 (\u0622\u062E\u0631 120 \u064A\u0648\u0645\u064B\u0627)",
    activity_note: "\u0643\u0644\u0645\u0627 \u0643\u0627\u0646 \u0627\u0644\u0644\u0648\u0646 \u0623\u063A\u0645\u0642 \u0632\u0627\u062F\u062A \u0627\u0644\u062F\u0642\u0627\u0626\u0642 \u0627\u0644\u0645\u062F\u0631\u0648\u0633\u0629 \u0623\u0648 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0645\u0631\u0627\u062C\u064E\u0639\u0629.",
    export_stats_csv: "\u062A\u0635\u062F\u064A\u0631 CSV",
    backup_sub: "\u0635\u062F\u0651\u0631 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0625\u0644\u0649 \u0645\u0644\u0641 \u062A\u0645\u0644\u0643\u0647\u060C \u0648\u0627\u0633\u062A\u0639\u062F\u0647\u0627 \u0644\u0627\u062D\u0642\u064B\u0627",
    backup_warning: "\u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629\u061B \u0627\u062D\u0641\u0638\u0647\u0627 \u0628\u0623\u0645\u0627\u0646. \u0635\u062F\u0651\u0631 \u0646\u0633\u062E\u0629 \u0628\u0627\u0646\u062A\u0638\u0627\u0645 \u2014 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0642\u062F \u062A\u0633\u062A\u0628\u062F\u0644 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629.",
    bk_all: "\u0646\u0633\u062E\u0629 \u0643\u0627\u0645\u0644\u0629",
    bk_all_desc: "\u0643\u0644 \u0634\u064A\u0621: \u0627\u0644\u0645\u0648\u0627\u062F \u0648\u0627\u0644\u0645\u0633\u062A\u0646\u062F\u0627\u062A \u0648\u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0648\u0627\u0644\u0645\u0647\u0627\u0645 \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0627\u062A \u0648\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0648\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0648\u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0648\u0631\u0633\u0627\u0626\u0644 \u0632\u0648\u0644\u0627\u064A \u0648\u0645\u0634\u0627\u0631\u064A\u0639 \u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0635\u0648\u062A\u064A \u0648\u062A\u0631\u062C\u0645\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0648\u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u0648\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A. \u0627\u0644\u0623\u0633\u0631\u0627\u0631 \u0648\u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0644\u0627 \u062A\u064F\u0636\u0645\u064E\u0651\u0646 \u0623\u0628\u062F\u0627\u064B.",
    bk_notes: "\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A",
    bk_notes_desc: "\u0643\u0644 \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0641\u0642\u0637.",
    bk_stats: "\u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A",
    bk_stats_desc: "\u062C\u0644\u0633\u0627\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0648\u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0648\u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0627\u062A \u0648\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0648\u0627\u0644\u0645\u0647\u0627\u0645.",
    bk_settings: "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A",
    bk_settings_desc: "\u0627\u0644\u062A\u0641\u0636\u064A\u0644\u0627\u062A \u0648\u0627\u0644\u0623\u0647\u062F\u0627\u0641 \u0641\u0642\u0637.",
    restore: "\u0627\u0633\u062A\u0639\u0627\u062F\u0629",
    restore_desc: "\u0627\u062E\u062A\u0631 \u0645\u0644\u0641 .fubackup. \u064A\u064F\u0641\u062D\u0635 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u0642\u0628\u0644 \u0623\u064A \u062A\u063A\u064A\u064A\u0631\u061B \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u062A\u0627\u0644\u0641 \u064A\u064F\u0631\u0641\u0636 \u0648\u062A\u0628\u0642\u0649 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0643\u0645\u0627 \u0647\u064A.",
    choose_backup: "\u0627\u062E\u062A\u0631 \u0645\u0644\u0641 \u0627\u0644\u0646\u0633\u062E\u0629",
    validating: "\u062C\u0627\u0631\u064D \u0641\u062D\u0635 \u0627\u0644\u0646\u0633\u062E\u0629\u2026",
    restore_failed: "\u062A\u0639\u0630\u0651\u0631\u062A \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629",
    nothing_changed: "\u0644\u0645 \u064A\u062A\u063A\u064A\u0631 \u0634\u064A\u0621.",
    restore_confirm_title: "\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0647\u0630\u0647 \u0627\u0644\u0646\u0633\u062E\u0629\u061F",
    backup_from: "\u0623\u064F\u0646\u0634\u0626\u062A \u0641\u064A {d} \u0628\u0627\u0644\u0625\u0635\u062F\u0627\u0631 {v}",
    restore_done: "\u0627\u0643\u062A\u0645\u0644\u062A \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629. \u062C\u0627\u0631\u064D \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026",
    restoring: "\u062C\u0627\u0631\u064D \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629\u2026",
    restore_partial_hint: "\u0625\u0630\u0627 \u062D\u062F\u062B \u062E\u0637\u0623\u060C \u0627\u0633\u062A\u0639\u062F \u0646\u0633\u062E\u0629 \u0627\u0644\u0623\u0645\u0627\u0646 \u0627\u0644\u062A\u064A \u0646\u064F\u0632\u0651\u0644\u062A \u0642\u0628\u0644 \u0627\u0644\u0627\u0633\u062A\u0628\u062F\u0627\u0644.",
    backup_progress: "\u062C\u0627\u0631\u064D \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0646\u0633\u062E\u0629",
    backup_saved: "\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0646\u0633\u062E\u0629 ({s})",
    erase_all: "\u0645\u0633\u062D \u0643\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
    erase_warning: "\u0633\u064A\u062A\u0645 \u062D\u0630\u0641 \u0643\u0644 \u0628\u064A\u0627\u0646\u0627\u062A APEX 27 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0646\u0647\u0627\u0626\u064A\u064B\u0627 (\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u062A\u0628\u0642\u0649). \u0635\u062F\u0651\u0631 \u0646\u0633\u062E\u0629 \u0623\u0648\u0644\u064B\u0627 \u0625\u0646 \u0627\u062D\u062A\u062C\u062A\u0647\u0627. \u0647\u0644 \u062A\u0631\u064A\u062F \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629\u061F",
    erase_type: "\u0627\u0643\u062A\u0628 {w} \u0644\u0644\u062A\u0623\u0643\u064A\u062F.",
    erase_mismatch: "\u0646\u0635 \u0627\u0644\u062A\u0623\u0643\u064A\u062F \u063A\u064A\u0631 \u0645\u0637\u0627\u0628\u0642.",
    erased: "\u062A\u0645 \u0645\u0633\u062D \u0643\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.",
    data_management: "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
    no_data_yet: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0628\u064A\u0627\u0646\u0627\u062A \u0645\u062E\u0632\u0646\u0629 \u0628\u0639\u062F",
    storage_used: "\u0627\u0644\u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u0629: {u} \u0645\u0646 {q} \u0627\u0644\u0645\u062A\u0627\u062D\u0629",
    notifications: "\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A",
    notif_on: "\u0627\u0644\u062A\u0630\u0643\u064A\u0631\u0627\u062A \u0645\u0641\u0639\u0651\u0644\u0629.",
    notif_off: "\u0627\u0644\u062A\u0630\u0643\u064A\u0631\u0627\u062A \u0645\u062A\u0648\u0642\u0641\u0629.",
    notif_perm_missing: "\u0627\u0644\u062A\u0630\u0643\u064A\u0631\u0627\u062A \u0645\u0641\u0639\u0651\u0644\u0629\u060C \u0644\u0643\u0646 \u0625\u0630\u0646 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u063A\u064A\u0631 \u0645\u0645\u0646\u0648\u062D.",
    notif_denied: "\u062A\u0645 \u0631\u0641\u0636 \u0625\u0630\u0646 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A.",
    notif_test_body: "\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u062A\u0639\u0645\u0644.",
    notif_web_note: "\u0641\u064A \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A\u0629 \u062A\u0638\u0647\u0631 \u0627\u0644\u062A\u0630\u0643\u064A\u0631\u0627\u062A \u0623\u062B\u0646\u0627\u0621 \u0641\u062A\u062D \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0641\u0642\u0637. \u062A\u0637\u0628\u064A\u0642 \u0623\u0646\u062F\u0631\u0648\u064A\u062F \u064A\u0631\u0633\u0644\u0647\u0627 \u0641\u064A \u0627\u0644\u062E\u0644\u0641\u064A\u0629.",
    send_test: "\u0625\u0631\u0633\u0627\u0644 \u0625\u0634\u0639\u0627\u0631 \u062A\u062C\u0631\u064A\u0628\u064A",
    daily_goal_min: "\u0647\u062F\u0641 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0627\u0644\u064A\u0648\u0645\u064A (\u062F\u0642\u064A\u0642\u0629)",
    weekly_goal_min: "\u0647\u062F\u0641 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A (\u062F\u0642\u064A\u0642\u0629)",
    study_goals: "\u0623\u0647\u062F\u0627\u0641 \u0627\u0644\u062F\u0631\u0627\u0633\u0629",
    flashcard_goals: "\u0623\u0647\u062F\u0627\u0641 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A",
    new_per_day: "\u0628\u0637\u0627\u0642\u0627\u062A \u062C\u062F\u064A\u062F\u0629 \u064A\u0648\u0645\u064A\u064B\u0627",
    ai_title: "\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
    ai_sub: "\u064A\u0639\u0645\u0644 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643. \u064A\u0639\u0645\u0644 \u0628\u062F\u0648\u0646 \u0623\u064A \u0646\u0645\u0648\u0630\u062C \u0645\u062B\u0628\u0651\u062A.",
    ai_no_model: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0646\u0645\u0648\u0630\u062C \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0645\u062D\u0644\u064A \u0645\u062B\u0628\u0651\u062A. \u0627\u0644\u0645\u064A\u0632\u0627\u062A \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629 \u062A\u0639\u0645\u0644 \u0628\u0634\u0643\u0644 \u0637\u0628\u064A\u0639\u064A \u062F\u0648\u0646\u0647. \u062F\u0639\u0645 \u0627\u0644\u0646\u0645\u0627\u0630\u062C (llama.cpp / GGUF) \u0645\u064F\u0647\u064A\u0651\u0623 \u0641\u064A \u0627\u0644\u0628\u0646\u064A\u0629 \u0648\u0633\u064A\u064F\u0641\u0639\u064E\u0651\u0644 \u0641\u064A \u062A\u062D\u062F\u064A\u062B \u0644\u0627\u062D\u0642.",
    ai_offline_tools: "\u0623\u062F\u0648\u0627\u062A \u062F\u0631\u0627\u0633\u0629 \u0628\u062F\u0648\u0646 \u0646\u0645\u0648\u0630\u062C",
    ai_keywords: "\u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629 \u0645\u0646 \u0645\u0633\u062A\u0646\u062F",
    ai_keywords_desc: "\u064A\u0639\u0631\u0636 \u0623\u0643\u062B\u0631 \u0627\u0644\u0643\u0644\u0645\u0627\u062A \u062A\u0643\u0631\u0627\u0631\u064B\u0627 \u0630\u0627\u062A \u0627\u0644\u0645\u0639\u0646\u0649 \u0641\u064A \u0646\u0635 \u0627\u0644\u0645\u0633\u062A\u0646\u062F.",
    ai_pick_doc: "\u0627\u062E\u062A\u0631 \u0645\u0633\u062A\u0646\u062F\u064B\u0627",
    ai_run: "\u062A\u062D\u0644\u064A\u0644",
    ai_no_text: "\u0644\u0627 \u064A\u062D\u062A\u0648\u064A \u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u0646\u062F \u0639\u0644\u0649 \u0646\u0635 \u0642\u0627\u0628\u0644 \u0644\u0644\u0627\u0633\u062A\u062E\u0631\u0627\u062C (\u0627\u0644\u0635\u0648\u0631 \u0648PDF \u0644\u0627 \u062A\u064F\u062D\u0644\u064E\u0651\u0644).",
    ai_make_cards: "\u0625\u0646\u0634\u0627\u0621 \u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A",
    ai_cards_made: "\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 {n} \u0628\u0637\u0627\u0642\u0629 \u0641\u064A \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 \xAB{d}\xBB. \u0639\u062F\u0651\u0644\u0647\u0627 \u0644\u0643\u062A\u0627\u0628\u0629 \u062A\u0639\u0631\u064A\u0641\u0627\u062A \u062D\u0642\u064A\u0642\u064A\u0629.",
    ai_cards_hint: "\u0643\u0644 \u0628\u0637\u0627\u0642\u0629 \u0645\u0624\u0642\u062A\u0629 (\u0627\u0644\u0645\u0635\u0637\u0644\u062D \u2190 \xAB\u0639\u0631\u0651\u0641\u0647\xBB). \u0627\u0633\u062A\u0628\u062F\u0644 \u0627\u0644\u0625\u062C\u0627\u0628\u0627\u062A \u0628\u0643\u0644\u0645\u0627\u062A\u0643.",
    ai_model_status: "\u062D\u0627\u0644\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062C",
    ai_model_none: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0646\u0645\u0648\u0630\u062C \u0645\u062B\u0628\u0651\u062A",
    subject_name: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0627\u062F\u0629",
    added: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0625\u0636\u0627\u0641\u0629",
    no_notes: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0628\u0639\u062F.",
    n_questions: "{n} \u0633\u0624\u0627\u0644",
    total_reviews: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0627\u062A",
    field: "\u062D\u0642\u0644",
    field_name: "\u0627\u0633\u0645 \u0627\u0644\u062D\u0642\u0644",
    field_value: "\u0627\u0644\u0642\u064A\u0645\u0629",
    pomodoro: "\u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632",
    diff_easy: "\u0633\u0647\u0644",
    diff_medium: "\u0645\u062A\u0648\u0633\u0637",
    diff_hard: "\u0635\u0639\u0628",
    diff_any: "\u0623\u064A \u0645\u0633\u062A\u0648\u0649",
    qt_mcq: "\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0646 \u0645\u062A\u0639\u062F\u062F",
    qt_tf: "\u0635\u062D / \u062E\u0637\u0623",
    qt_short: "\u0625\u062C\u0627\u0628\u0629 \u0642\u0635\u064A\u0631\u0629",
    qt_blank: "\u0645\u0644\u0621 \u0627\u0644\u0641\u0631\u0627\u063A\u0627\u062A",
    store_subjects: "\u0627\u0644\u0645\u0648\u0627\u062F",
    store_semesters: "\u0627\u0644\u0641\u0635\u0648\u0644",
    store_folders: "\u0627\u0644\u0645\u062C\u0644\u062F\u0627\u062A",
    store_documents: "\u0627\u0644\u0645\u0633\u062A\u0646\u062F\u0627\u062A",
    store_blobs: "\u0627\u0644\u0645\u0644\u0641\u0627\u062A",
    store_tasks: "\u0627\u0644\u0645\u0647\u0627\u0645",
    store_sessions: "\u062C\u0644\u0633\u0627\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u0629",
    store_pomodoros: "\u062C\u0644\u0633\u0627\u062A \u0645\u0624\u0642\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632",
    store_decks: "\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A",
    store_cards: "\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A",
    store_reviews: "\u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0627\u062A",
    store_exams: "\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A",
    store_questions: "\u0627\u0644\u0623\u0633\u0626\u0644\u0629",
    store_attempts: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A",
    store_notes: "\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A",
    store_lectures: "\u0645\u0633\u0627\u062D\u0627\u062A \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0627\u062A",
    store_recordings: "\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0627\u062A",
    store_extras: "\u0632\u0648\u0644\u0627\u064A/\u0635\u0648\u062A/\u0641\u064A\u062F\u064A\u0648/\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062C\u0647\u0627\u0632",
    store_prefs: "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A",
    store_stats: "\u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A",
    notif_nudge_at: "\u062A\u0630\u0643\u064A\u0631 \u0625\u0646 \u0644\u0645 \u0623\u062F\u0631\u0633 \u0627\u0644\u064A\u0648\u0645 (\u0627\u0644\u0633\u0627\u0639\u0629)",
    notif_topics: "\u0636\u0645\u0651\u0646 \u0627\u0644\u0645\u0648\u0627\u0636\u064A\u0639 \u0627\u0644\u062A\u064A \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629 \u0641\u064A \u0627\u0644\u062A\u0630\u0643\u064A\u0631 \u0627\u0644\u064A\u0648\u0645\u064A",
    notif_weak_body: "\u0645\u0648\u0627\u0636\u064A\u0639 \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629: {w} (\u0623\u0648\u0644\u0647\u0627: {top})",
    store_topics: "\u0627\u0644\u0645\u0648\u0627\u0636\u064A\u0639",
    store_evidence: "\u0623\u062F\u0644\u0629 \u0627\u0644\u062A\u0639\u0644\u0645",
    nav_brain: "\u0627\u0644\u062E\u0631\u064A\u0637\u0629 \u0627\u0644\u0645\u0639\u0631\u0641\u064A\u0629",
    nav_today: "\u0627\u0644\u064A\u0648\u0645",
    nav_anatomy: "\u0627\u0644\u062A\u0634\u0631\u064A\u062D \u062B\u0644\u0627\u062B\u064A \u0627\u0644\u0623\u0628\u0639\u0627\u062F",
    nav_mindstudio: "Mind Studio",
    pdf_page: "\u0635\u0641\u062D\u0629",
    pdf_prev: "\u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629",
    pdf_next: "\u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629",
    pdf_zoom_in: "\u062A\u0643\u0628\u064A\u0631",
    pdf_zoom_out: "\u062A\u0635\u063A\u064A\u0631",
    pdf_fit: "\u0645\u0644\u0627\u0621\u0645\u0629 \u0627\u0644\u0639\u0631\u0636",
    pdf_search: "\u0628\u062D\u062B \u0641\u064A PDF",
    pdf_searching: "\u062C\u0627\u0631\u064D \u0627\u0644\u0628\u062D\u062B\u2026",
    pdf_results: "{n} \u0635\u0641\u062D\u0629 \u0645\u0637\u0627\u0628\u0642\u0629",
    pdf_no_results: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0646\u062A\u0627\u0626\u062C",
    pdf_fullscreen: "\u0645\u0644\u0621 \u0627\u0644\u0634\u0627\u0634\u0629",
    pdf_highlight: "\u062A\u0638\u0644\u064A\u0644",
    pdf_copy: "\u0646\u0633\u062E",
    pdf_remove_hl: "\u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u062A\u0638\u0644\u064A\u0644",
    convert_to: "\u062A\u062D\u0648\u064A\u0644 \u0625\u0644\u0649",
    hl_front_ph: "\u0627\u0644\u0633\u0624\u0627\u0644 (\u0627\u0644\u0648\u062C\u0647 \u0627\u0644\u0623\u0645\u0627\u0645\u064A)",
    hl_new_deck: '\u0633\u064A\u064F\u0646\u0634\u0623 \u0645\u062C\u0645\u0648\u0639\u0629 \u0628\u0627\u0633\u0645 "{n}" \u0639\u0646\u062F \u0627\u0644\u062D\u0641\u0638',
    hl_source: "\u0627\u0644\u0645\u0635\u062F\u0631",
    make_blank: "\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u062A\u062D\u062F\u064A\u062F \u0625\u0644\u0649 \u0641\u0631\u0627\u063A",
    nav_search: "\u0628\u062D\u062B",
    nav_profile: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A",
    pdf_hl_basic: "\u0628\u0637\u0627\u0642\u0629 \u0633\u0624\u0627\u0644 \u0648\u062C\u0648\u0627\u0628",
    pdf_hl_cloze: "\u0628\u0637\u0627\u0642\u0629 \u0641\u0631\u0627\u063A (Cloze)",
    pdf_hl_copy_all: "\u0646\u0633\u062E \u0627\u0644\u0643\u0644",
    pdf_hl_empty: "\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0638\u0644\u064A\u0644\u0627\u062A \u0628\u0639\u062F. \u062D\u062F\u0651\u062F \u0646\u0635\u0627\u064B \u0641\u064A \u0627\u0644\u0645\u0644\u0641 \u062B\u0645 \u0627\u062E\u062A\u0631 \u0644\u0648\u0646\u0627\u064B.",
    pdf_hl_list: "\u0627\u0644\u062A\u0638\u0644\u064A\u0644\u0627\u062A",
    pdf_hl_question: "\u0633\u0624\u0627\u0644 \u0627\u0645\u062A\u062D\u0627\u0646",
    pdf_hl_to_card: "\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u062A\u0638\u0644\u064A\u0644",
    review_due_body: "{n} \u0628\u0637\u0627\u0642\u0629 \u062C\u0627\u0647\u0632\u0629 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0622\u0646",
    review_due_title: "\u0648\u0642\u062A \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629",
    review_reminder_at: "\u0648\u0642\u062A \u062A\u0630\u0643\u064A\u0631 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u064A\u0648\u0645\u064A",
    srch_cards: "\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A",
    srch_content: "\u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0644\u0641\u0627\u062A",
    srch_docs: "\u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0648\u0627\u0644\u0645\u0648\u0627\u062F",
    srch_hint: "\u0627\u0643\u062A\u0628 \u0643\u0644\u0645\u0629 \u0644\u0644\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0648\u0627\u0644\u062A\u0638\u0644\u064A\u0644\u0627\u062A \u0648\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u0627\u0644\u0645\u0647\u0627\u0645.",
    srch_hl: "\u0627\u0644\u062A\u0638\u0644\u064A\u0644\u0627\u062A",
    srch_indexed: "\u062A\u0645\u062A \u0641\u0647\u0631\u0633\u0629 {n} \u0645\u0644\u0641",
    srch_indexing: "\u062C\u0627\u0631\u064D \u0641\u0647\u0631\u0633\u0629 \u0627\u0644\u0645\u0644\u0641\u0627\u062A\u2026 {i} \u0645\u0646 {n}",
    srch_more: "\u0648{n} \u0646\u062A\u064A\u062C\u0629 \u0623\u062E\u0631\u0649\u060C \u0636\u064A\u0651\u0642 \u0627\u0644\u0628\u062D\u062B",
    srch_none: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0646\u062A\u0627\u0626\u062C.",
    srch_notes: "\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A",
    srch_ph: "\u0627\u0628\u062D\u062B \u0641\u064A \u0643\u0644 \u0634\u064A\u0621\u2026",
    srch_questions: "\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A",
    srch_slide: "\u0634\u0631\u064A\u062D\u0629",
    srch_sub: "\u064A\u0628\u062D\u062B \u0641\u064A \u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0648\u0627\u0644\u062A\u0638\u0644\u064A\u0644\u0627\u062A \u0648\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u0627\u0644\u0645\u0647\u0627\u0645\u060C \u0648\u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A.",
    srch_subject: "\u0645\u0627\u062F\u0629",
    srch_tasks: "\u0627\u0644\u0645\u0647\u0627\u0645",
    store_search_index: "\u0641\u0647\u0631\u0633 \u0627\u0644\u0628\u062D\u062B",
    srch_all: "\u0627\u0644\u0643\u0644",
    srch_pagenotes: "\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0635\u0641\u062D\u0627\u062A",
    srch_sheets: "\u0627\u0644\u0623\u0648\u0631\u0627\u0642",
    srch_mind: "\u0639\u0642\u062F \u0627\u0644\u062E\u0631\u0627\u0626\u0637",
    pdf_password: "\u0645\u0644\u0641 PDF \u0647\u0630\u0627 \u0645\u062D\u0645\u064A \u0628\u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631. \u0623\u062F\u062E\u0644 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631:",
    pdf_wrong_password: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u062E\u0627\u0637\u0626\u0629. \u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649:",
    ai_gen_title: "\u062A\u0648\u0644\u064A\u062F \u0623\u0633\u0626\u0644\u0629 \u0648\u0628\u0637\u0627\u0642\u0627\u062A \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
    ai_btn: "\u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A",
    ai_offline: "\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u064A\u062D\u062A\u0627\u062C \u0625\u0646\u062A\u0631\u0646\u062A. \u0628\u0627\u0642\u064A \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u064A\u0639\u0645\u0644 \u0628\u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A \u0643\u0627\u0644\u0645\u0639\u062A\u0627\u062F.",
    ai_menu_ask: "\u0627\u0633\u0623\u0644 \u0639\u0646 \u0627\u0644\u0645\u0644\u0641 \u0648\u0627\u0637\u0644\u0628 \u0627\u0644\u0634\u0631\u062D",
    ai_menu_cards: "\u062A\u0648\u0644\u064A\u062F \u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0631\u0627\u062C\u0639\u0629",
    ai_menu_questions: "\u062A\u0648\u0644\u064A\u062F \u0623\u0633\u0626\u0644\u0629 \u0627\u0645\u062A\u062D\u0627\u0646",
    ai_gen_cards_btn: "\u062A\u0648\u0644\u064A\u062F \u0628\u0637\u0627\u0642\u0627\u062A \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
    ai_gen_q_btn: "\u062A\u0648\u0644\u064A\u062F \u0623\u0633\u0626\u0644\u0629 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
    ai_target_deck: "\u062D\u0641\u0638 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0641\u064A",
    ai_new_deck: "\u2014 \u0645\u062C\u0645\u0648\u0639\u0629 \u062C\u062F\u064A\u062F\u0629 \u0628\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u0646\u062F \u2014",
    ai_progress: "\u062C\u0627\u0631\u064D \u0627\u0644\u0645\u0639\u0627\u0644\u062C\u0629: \u0627\u0644\u062C\u0632\u0621 {i} \u0645\u0646 {n}\u2026",
    ai_sugg_sum: "\u0644\u062E\u0651\u0635 \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641",
    ai_sugg_key: "\u0627\u0634\u0631\u062D \u0644\u064A \u0623\u0647\u0645 \u0627\u0644\u0646\u0642\u0627\u0637",
    ai_sugg_terms: "\u0645\u0627 \u0623\u0647\u0645 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0648\u0645\u0627 \u0645\u0639\u0646\u0627\u0647\u0627\u061F",
    ai_sugg_quiz: "\u0627\u0633\u0623\u0644\u0646\u064A 3 \u0623\u0633\u0626\u0644\u0629 \u0644\u0627\u062E\u062A\u0628\u0627\u0631 \u0641\u0647\u0645\u064A",
    ai_ask_title: "\u0627\u0633\u0623\u0644 \u0639\u0646 \u0627\u0644\u0645\u0644\u0641 \u0648\u0627\u0637\u0644\u0628 \u0627\u0644\u0634\u0631\u062D",
    ai_ask_desc: "\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0633\u062A\u0646\u062F (\u0623\u0648 \u0627\u0644\u0635\u0642 \u0646\u0635\u0627\u064B) \u062B\u0645 \u0627\u0633\u0623\u0644 \u0639\u0646 \u0623\u064A \u0646\u0642\u0637\u0629 \u0641\u064A\u0647\u060C \u0648\u0633\u064A\u0634\u0631\u062D\u0647\u0627 \u0644\u0643 \u062E\u0637\u0648\u0629 \u0628\u062E\u0637\u0648\u0629 \u0627\u0639\u062A\u0645\u0627\u062F\u0627\u064B \u0639\u0644\u0649 \u0646\u0635 \u0627\u0644\u0645\u0644\u0641. \u0627\u0636\u063A\u0637 Ctrl+Enter \u0644\u0644\u0625\u0631\u0633\u0627\u0644.",
    ai_ask_ph: "\u0645\u062B\u0627\u0644: \u0627\u0634\u0631\u062D \u0644\u064A \u0645\u0627 \u0645\u0639\u0646\u0649 \u0647\u0630\u0647 \u0627\u0644\u0641\u0642\u0631\u0629\u061F \u0623\u0648: \u0645\u0627 \u0627\u0644\u0641\u0631\u0642 \u0628\u064A\u0646 ... \u0648 ...\u061F",
    ai_ask_send: "\u0627\u0633\u0623\u0644",
    ai_ask_clear: "\u0645\u0633\u062D \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629",
    ai_no_key_needed: "\u0644\u0627 \u064A\u062D\u062A\u0627\u062C \u0645\u0641\u062A\u0627\u062D API \u0648\u0644\u0627 \u0627\u0634\u062A\u0631\u0627\u0643. \u064A\u062C\u0631\u0651\u0628 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0645\u0632\u0648\u0651\u062F\u064A\u0646 \u0645\u062C\u0627\u0646\u064A\u064A\u0646 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B (Pollinations \u062B\u0645 KeylessAI \u062B\u0645 Puter) \u0648\u064A\u062D\u062A\u0627\u062C \u0625\u0646\u062A\u0631\u0646\u062A \u0641\u0642\u0637.",
    ai_accuracy_warn: "\u062A\u0646\u0628\u064A\u0647 \u0645\u0647\u0645: \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0642\u062F \u064A\u0634\u0631\u062D \u0628\u0634\u0643\u0644 \u063A\u064A\u0631 \u062F\u0642\u064A\u0642\u060C \u0648\u0642\u062F \u062A\u0643\u0648\u0646 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u0627\u0644\u0625\u062C\u0627\u0628\u0627\u062A \u0627\u0644\u0646\u0627\u062A\u062C\u0629 \u0645\u0646\u0647 \u062E\u0627\u0637\u0626\u0629. \u0631\u0627\u062C\u0639 \u0643\u0644 \u0634\u0631\u062D \u0648\u0643\u0644 \u0633\u0624\u0627\u0644 \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0646\u062F \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F \u0639\u0644\u064A\u0647 \u0641\u064A \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629 \u0623\u0648 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646.",
    ai_online_note: "\u0647\u0630\u0647 \u0627\u0644\u0645\u064A\u0632\u0629 \u0627\u0644\u0648\u062D\u064A\u062F\u0629 \u0627\u0644\u062A\u064A \u062A\u062D\u062A\u0627\u062C \u0625\u0646\u062A\u0631\u0646\u062A. \u064A\u064F\u0631\u0633\u0644 \u0646\u0635 \u0627\u0644\u0645\u0633\u062A\u0646\u062F \u0627\u0644\u0630\u064A \u062A\u062E\u062A\u0627\u0631\u0647 \u0625\u0644\u0649 \u0627\u0644\u0645\u0632\u0648\u0651\u062F \u0627\u0644\u0630\u064A \u062A\u062E\u062A\u0627\u0631\u0647 (Puter \u0627\u0644\u0645\u062C\u0627\u0646\u064A \u0628\u0644\u0627 \u0645\u0641\u062A\u0627\u062D\u060C \u0623\u0648 Google Gemini\u060C \u0623\u0648 Anthropic) \u0644\u062A\u0648\u0644\u064A\u062F \u0627\u0644\u0623\u0633\u0626\u0644\u0629\u060C \u0648\u0645\u0641\u062A\u0627\u062D\u0643 (\u0625\u0646 \u0627\u0633\u062A\u062E\u062F\u0645\u062A \u0648\u0627\u062D\u062F\u0627\u064B) \u064A\u064F\u062D\u0641\u0638 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637 \u0648\u0644\u0627 \u064A\u062F\u062E\u0644 \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A.",
    ai_api_key: "\u0645\u0641\u062A\u0627\u062D API",
    ai_model: "\u0627\u0644\u0646\u0645\u0648\u0630\u062C",
    ai_source: "\u0627\u0644\u0645\u0635\u062F\u0631",
    ai_paste_instead: "\u2014 \u0623\u0648 \u0627\u0644\u0635\u0642 \u0646\u0635\u0627\u064B \u0623\u062F\u0646\u0627\u0647 \u2014",
    ai_paste_ph: "\u0627\u0644\u0635\u0642 \u0647\u0646\u0627 \u0627\u0644\u0646\u0635 \u0627\u0644\u0630\u064A \u062A\u0631\u064A\u062F \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0645\u0646\u0647 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A \u0625\u0646 \u0627\u062E\u062A\u0631\u062A \u0645\u0633\u062A\u0646\u062F\u0627\u064B)",
    ai_what: "\u0645\u0627\u0630\u0627 \u062A\u0631\u064A\u062F\u061F",
    ai_gen_questions: "\u0623\u0633\u0626\u0644\u0629 \u0627\u0645\u062A\u062D\u0627\u0646",
    ai_gen_cards: "\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0631\u0627\u062C\u0639\u0629",
    ai_count: "\u0627\u0644\u0639\u062F\u062F",
    ai_mixed: "\u0645\u062A\u0646\u0648\u0639",
    ai_generate: "\u0648\u0644\u0651\u062F",
    ai_working: "\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u0648\u0644\u064A\u062F\u2026 \u0642\u062F \u064A\u0633\u062A\u063A\u0631\u0642 \u062F\u0642\u064A\u0642\u0629",
    ai_reading_pdf: "\u062C\u0627\u0631\u064D \u0642\u0631\u0627\u0621\u0629 \u0646\u0635 \u0645\u0644\u0641 PDF\u2026",
    ai_need_key: "\u0623\u062F\u062E\u0644 \u0645\u0641\u062A\u0627\u062D API \u0623\u0648\u0644\u0627\u064B.",
    ai_pick_type: "\u0627\u062E\u062A\u0631 \u0646\u0648\u0639 \u0633\u0624\u0627\u0644 \u0648\u0627\u062D\u062F\u0627\u064B \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.",
    ai_review_hint: "\u0631\u0627\u062C\u0639 \u0627\u0644\u0646\u062A\u0627\u0626\u062C \u0648\u0623\u0644\u063A\u0650 \u062A\u062D\u062F\u064A\u062F \u0645\u0627 \u0644\u0627 \u062A\u0631\u064A\u062F\u0647 \u0642\u0628\u0644 \u0627\u0644\u062D\u0641\u0638.",
    ai_save_questions: "\u062D\u0641\u0638 \u0641\u064A \u0628\u0646\u0643 \u0627\u0644\u0623\u0633\u0626\u0644\u0629",
    ai_save_cards: "\u062D\u0641\u0638 \u0643\u0628\u0637\u0627\u0642\u0627\u062A",
    ai_saved_questions: "\u062A\u0645 \u062D\u0641\u0638 {n} \u0633\u0624\u0627\u0644\u0627\u064B \u0641\u064A \u0628\u0646\u0643 \u0627\u0644\u0623\u0633\u0626\u0644\u0629",
    ai_deck_default: "\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
    ai_err_network: "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644. \u062A\u062D\u062A\u0627\u062C \u0625\u0646\u062A\u0631\u0646\u062A \u0644\u0647\u0630\u0647 \u0627\u0644\u0645\u064A\u0632\u0629. ({msg})",
    ai_err_auth: "\u0645\u0641\u062A\u0627\u062D API \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u063A\u064A\u0631 \u0645\u0635\u0631\u0651\u062D \u0644\u0647.",
    ai_err_rate: "\u062A\u062C\u0627\u0648\u0632\u062A \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0645\u0624\u0642\u062A\u0627\u064B. \u062D\u0627\u0648\u0644 \u0628\u0639\u062F \u0642\u0644\u064A\u0644.",
    ai_err_nosrc: "\u0627\u062E\u062A\u0631 \u0645\u0633\u062A\u0646\u062F\u0627\u064B \u0623\u0648 \u0627\u0644\u0635\u0642 \u0646\u0635\u0627\u064B.",
    ai_err_notext: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0646\u0635 \u0642\u0627\u0628\u0644 \u0644\u0644\u0642\u0631\u0627\u0621\u0629 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u0646\u062F (\u0642\u062F \u064A\u0643\u0648\u0646 PDF \u0645\u0645\u0633\u0648\u062D\u0627\u064B \u0636\u0648\u0626\u064A\u0627\u064B).",
    ai_err_parse: "\u0644\u0645 \u064A\u0631\u062C\u0639 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0623\u0633\u0626\u0644\u0629 \u0635\u0627\u0644\u062D\u0629. \u062C\u0631\u0651\u0628 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0623\u0648 \u0642\u0644\u0651\u0644 \u0627\u0644\u0639\u062F\u062F.",
    ai_err_generic: "\u062D\u062F\u062B \u062E\u0637\u0623: {msg}",
    ai_provider: "\u0627\u0644\u0645\u0632\u0648\u0651\u062F",
    ai_custom_model: "\u0623\u0648 \u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0646\u0645\u0648\u0630\u062C \u0622\u062E\u0631 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)",
    ai_get_key: "\u0627\u062D\u0635\u0644 \u0639\u0644\u0649 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u0646 {url}",
    ai_err_model: "\u0627\u0633\u0645 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u063A\u064A\u0631 \u0635\u062D\u064A\u062D \u0623\u0648 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0644\u062D\u0633\u0627\u0628\u0643. \u062C\u0631\u0651\u0628 \u0646\u0645\u0648\u0630\u062C\u0627\u064B \u0622\u062E\u0631.",
    weak_title: "\u0646\u0642\u0627\u0637 \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629",
    weak_none: "\u0644\u0627 \u0646\u0642\u0627\u0637 \u0636\u0639\u0641 \u062D\u0627\u0644\u064A\u064B\u0627 \u2014 \u0623\u062D\u0633\u0646\u062A!",
    weak_due_n: "{n} \u0628\u0637\u0627\u0642\u0629 \u0645\u0633\u062A\u062D\u0642\u0629 \u0641\u064A \u0645\u0648\u0627\u0636\u064A\u0639 \u0636\u0639\u064A\u0641\u0629",
    weak_review_now: "\u0631\u0627\u062C\u0639 \u0627\u0644\u0622\u0646",
    weak_remind_btn: "\u0630\u0643\u0651\u0631\u0646\u064A",
    weak_remind_on: "\u062A\u0645 \u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u062A\u0630\u0643\u064A\u0631",
    weak_remind_denied: "\u0627\u0644\u062A\u0630\u0643\u064A\u0631 \u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D \u0641\u064A \u0627\u0644\u0645\u062A\u0635\u0641\u062D",
    xp_title: "\u0646\u0642\u0627\u0637 \u0627\u0644\u062E\u0628\u0631\u0629",
    xp_today: "\u0627\u0644\u064A\u0648\u0645",
    xp_week: "\u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639",
    xp_prev_week: "\u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0627\u0644\u0645\u0627\u0636\u064A",
    xp_streak: "\u0623\u064A\u0627\u0645 \u0645\u062A\u062A\u0627\u0644\u064A\u0629",
    xp_how: "\u062A\u0643\u0633\u0628 \u0627\u0644\u0646\u0642\u0627\u0637 \u0645\u0646 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0648\u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0645\u0647\u0627\u0645",
    exam_plan: "\u062E\u0637\u0629 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646",
    exam_add: "\u0625\u0636\u0627\u0641\u0629 \u0627\u0645\u062A\u062D\u0627\u0646",
    exam_title: "\u0627\u0633\u0645 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646",
    exam_date: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646",
    exam_today_word: "\u0627\u0644\u064A\u0648\u0645",
    exam_soon: "\u0642\u0631\u064A\u0628",
    exam_days_left: "\u0645\u062A\u0628\u0642\u064A {n} \u064A\u0648\u0645",
    exam_delete_confirm: "\u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u061F",
    exam_none: "\u0644\u0627 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0642\u0627\u062F\u0645\u0629",
    plan_for: "\u062E\u0637\u0629 \u0644\u0640",
    plan_due_cards: "\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0633\u062A\u062D\u0642\u0629",
    plan_new_cards: "\u0628\u0637\u0627\u0642\u0627\u062A \u062C\u062F\u064A\u062F\u0629",
    plan_weak_topic: "\u0645\u0648\u0636\u0648\u0639 \u0636\u0639\u064A\u0641",
    plan_weak_task: "\u0645\u0631\u0627\u062C\u0639\u0629 \u0645\u0648\u0636\u0648\u0639 \u0636\u0639\u064A\u0641",
    plan_review_task: "\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062D\u0642\u0629",
    plan_minutes: "\u062F\u0642\u064A\u0642\u0629",
    plan_rest: "\u0631\u0627\u062D\u0629",
    plan_make_tasks: "\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u0647\u0627\u0645",
    plan_tasks_made: "\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 {n} \u0645\u0647\u0645\u0629"
  };
};
__d["js/services/strings-en.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "EN", { enumerable: true, get: () => EN });
  const EN = {
    tagline: "University Study Organizer",
    nav_home: "Home",
    nav_social: "APEX SOCIAL",
    nav_videotr: "Video Player",
    nav_audiolec: "Audio Lectures",
    nav_library: "Library",
    nav_flashcards: "Flashcards",
    nav_planner: "Study Plan & Tasks",
    nav_stats: "Statistics",
    nav_pomodoro: "Focus Timer",
    nav_exams: "Exams",
    nav_notes: "Notes",
    nav_lectures: "Lecture Recorder",
    nav_ai: "AI Assistant",
    nav_settings: "Settings",
    nav_help: "Help",
    nav_backup: "Backup & Restore",
    nav_more: "More sections",
    close: "Close",
    cancel: "Cancel",
    save: "Save",
    save_and_new: "Save & add another",
    delete: "Delete",
    edit: "Edit",
    rename: "Rename",
    move: "Move",
    open: "Open",
    back: "Back",
    next: "Next",
    previous: "Previous",
    confirm: "Confirm",
    none: "None",
    saved: "Saved",
    deleted: "Deleted",
    export: "Export",
    more: "More",
    today: "Today",
    min: "min",
    true: "True",
    false: "False",
    correct: "Correct",
    wrong: "Wrong",
    partial: "Partial",
    name: "Name",
    title: "Title",
    date: "Date",
    type: "Type",
    size: "Size",
    subject: "Subject",
    subjects: "Subjects",
    folder: "Folder",
    deck: "Deck",
    decks: "Decks",
    tags: "Tags",
    tags_ph: "Space-separated tags",
    untitled: "Untitled",
    favorite: "Favorite",
    unfavorite: "Remove favorite",
    favorites: "Favorites",
    recent: "Recent",
    field: "Field",
    field_name: "Field name",
    field_value: "Value",
    field_required: "{f} is required",
    invalid_value: "Invalid value",
    please_wait: "Please wait\u2026",
    not_found: "Not found",
    total: "Total",
    overdue: "Overdue",
    completed: "Completed",
    planned: "Planned",
    priority: "Priority",
    duration_min: "Duration (min)",
    start_time: "Start time",
    end_time: "End time",
    end_after_start: "End time must be after start time",
    progress_note: "Note",
    welcome_title: "Welcome to APEX 27",
    your_name: "Your name",
    language: "Language",
    get_started: "Get started",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    week_starts: "Week starts on",
    day_sat: "Saturday",
    day_sun: "Sunday",
    day_mon: "Monday",
    works_offline: "Works offline",
    version: "Version",
    db_version: "Database version",
    platform: "Platform",
    about: "About",
    settings_sub: "Preferences, goals, notifications and data",
    good_morning: "Good morning",
    good_afternoon: "Good afternoon",
    good_evening: "Good evening",
    hero_sub: "Here is your study overview for today.",
    start_focus: "Start focus",
    review_cards: "Review cards",
    daily_progress: "Daily progress",
    weekly_progress: "Weekly progress",
    total_hours: "Total study hours",
    hours_studied: "hours studied",
    sessions_n: "{n} sessions recorded",
    of_goal: "of {m} min goal",
    of_n: "of {n}",
    todays_tasks: "Today's tasks",
    no_tasks_today: "No tasks for today.",
    view_all: "View all",
    upcoming_deadlines: "Upcoming deadlines",
    no_deadlines: "No deadlines in the next 14 days.",
    in_days: "in {n} days",
    cards_due_today: "Flashcards due today",
    reviews_goal: "{n} / {g} reviews today",
    quick_pomodoro: "Quick Focus Timer",
    focus_today_n: "Focus sessions today: {n}",
    continue_studying: "Continue studying",
    nothing_to_continue: "Open a document in the library to continue here.",
    recent_subjects: "Recently opened subjects",
    daily_achievements: "Daily achievements",
    ach_focus: "Complete a focus session",
    ach_goal: "Reach {m} minutes of study",
    ach_cards: "Review 20 flashcards",
    ach_task: "Complete a task",
    ach_exam: "Take an exam",
    subject_progress: "Subject progress",
    learned_pct: "{p}% learned",
    ai_pages: "Pages (from \u2013 to)",
    ai_page_from: "From page",
    ai_page_to: "To page",
    ai_bad_range: "The last page is before the first one",
    ai_instructions: "How should the questions be? (optional)",
    ai_instr_ph: "e.g. clinical application questions on symptoms and treatment, focus on table 2, keep questions short",
    ai_save_chat: "Save chat as note",
    ai_chat_empty: "Start a conversation first, then save it",
    ai_chat_saved: "Chat saved to your library (readable offline)",
    ai_chat_title: "Explanation",
    ai_you: "You",
    ai_tutor: "Tutor",
    ocr_btn: "Extract text (OCR)",
    ocr_page: "Page",
    ocr_all: "All pages",
    ocr_lang: "Language",
    ocr_scope: "Pages",
    ocr_start: "Start",
    ocr_copy: "Copy",
    ocr_copied: "Copied",
    ocr_save: "Save as note",
    ocr_saved: "Text saved as a note",
    ocr_running: "Recognizing text...",
    ocr_done: "Text recognized",
    ocr_empty: "No text recognized",
    ocr_err: "OCR failed:",
    ocr_need_net: "Needs internet the first time to download language files",
    ocr_first: "First use needs internet to download the language files (about 20 MB), then they stay on the device",
    ocr_note_title: "Extracted text",
    ocr_result_ph: "Text will appear here",
    ocr_save_doc: "Save to file (shows over the page)",
    ocr_saved_doc: "Saved: text shows over the page and AI can read it",
    ocr_nothing: "Run text recognition first",
    ai_pages_used: "Reading pages",
    sheet_btn: "Notes sheet",
    sheet_title: "Notes sheet",
    sheet_after: "after page",
    sheet_ph: "Write here\u2026",
    sheet_new: "+ Sheet",
    sheet_del: "Delete sheet",
    sheet_confirm: "Delete this sheet and its content?",
    ink_btn: "Draw",
    ink_undo: "Undo",
    ink_clear: "Clear page",
    ink_confirm: "Clear all drawing on this page?",
    ink_pen: "Pen",
    ink_hl: "Highlight",
    ink_pencil: "Pencil",
    ink_eraser: "Eraser",
    ink_size: "Size",
    read_label: "Reading time",
    read_page: "this page",
    pdf_outline: "Outline",
    pdf_no_outline: "This file has no outline",
    pdf_no_text: "This file has no searchable text (it may be scanned images)",
    library_sub: "Your offline documents, notes and subjects",
    add_semester: "Add semester",
    add_subject: "Add subject",
    add_folder: "Add folder",
    add_note: "New note",
    add_files: "Add files",
    add_study_task: "Plan study",
    all_semesters: "All semesters",
    all_subjects: "All subjects",
    view_toggle: "Switch grid / list",
    search_library: "Search documents and text\u2026",
    search_in_subject: "Search in this subject\u2026",
    search_results: "{n} results",
    no_results: "No results",
    no_favorites: "No favorites yet. Tap the star on a document.",
    no_recent: "Nothing opened yet.",
    no_subjects: "No subjects yet. Create your first subject.",
    n_documents: "{n} documents",
    n_items: "{n} items",
    folder_empty: "This folder is empty. Add files or notes.",
    semester: "Semester",
    semester_name: "Semester name",
    semester_ph: "e.g. Fall 2026",
    default_cover: "Default cover",
    custom_cover: "Custom cover",
    choose_image: "Choose image",
    folder_name: "Folder name",
    move_to: "Move to\u2026",
    destination: "Destination",
    imported_n: "{n} file(s) imported",
    metadata: "Details",
    study_progress: "Study progress",
    start_session: "Start study session",
    linked_tasks: "Linked study tasks",
    no_linked_tasks: "No study tasks linked to this document yet.",
    file_missing: "The file is missing from storage.",
    parse_failed: "Could not read this file: {msg}",
    save_copy: "Save a copy",
    pdf_stored_only: "PDF files are stored and organized here. Opening and annotating PDFs is outside this app\u2019s scope \u2014 use \u201CSave a copy\u201D to open it in another app.",
    no_preview: "No preview available for this file type.",
    empty_document: "This document is empty.",
    slide_n: "Slide {n}",
    pptx_note: "Text is shown from each slide; images and layouts are not rendered.",
    confirm_delete_subject: "Delete \u201C{name}\u201D? This removes its {docs} documents, {folders} folders and their files. Tasks ({tasks}) and notes ({notes}) are kept but unlinked from this subject.",
    confirm_delete_folder: "Delete \u201C{name}\u201D with its {folders} sub-folders and {docs} documents? Files will be removed.",
    confirm_delete_doc: "Delete \u201C{name}\u201D? Its file will be removed. Linked tasks are kept.",
    linked_task: "Linked task",
    browse: "Browse",
    import: "Import",
    new_deck: "New deck",
    deck_name: "Deck name",
    parent_deck: "Parent deck",
    study: "Study",
    study_all: "Study all due",
    n_cards: "{n} cards",
    learning: "Learning",
    due: "Due",
    new: "New",
    mature: "Mature",
    young: "Young",
    retention: "Retention",
    retention_30d: "Retention (30 days)",
    daily_review_goal: "Daily review goal",
    no_decks: "No decks yet. Create a deck or import an Anki package.",
    flashcards_sub: "Anki-style spaced repetition, fully offline",
    manage: "Manage",
    add_subdeck: "Add subdeck",
    merge_into: "Merge into\u2026",
    move_deck: "Move deck under\u2026",
    export_apkg: "Export as .apkg (Anki)",
    export_json: "Export deck (.json)",
    export_tsv: "Export as text (.txt)",
    confirm_merge: "Merge \u201C{a}\u201D and its subdecks into the chosen deck? The deck and its subdecks will be deleted, their cards moved.",
    merged: "Merged",
    no_other_decks: "There is no other deck to choose.",
    confirm_delete_deck: "Delete \u201C{name}\u201D with {n} cards and {s} subdecks? Review history is deleted too.",
    deck_empty: "This deck has no cards yet.",
    add_card: "Add card",
    edit_card: "Edit card",
    card_added: "Card added",
    card_type: "Card type",
    type_basic: "Basic (question & answer)",
    type_reversed: "Basic (and reversed)",
    type_cloze: "Cloze deletion",
    type_image: "Image card",
    front: "Front",
    card_back: "Back",
    extra: "Extra (optional)",
    front_required: "The front of the card is required",
    back_required: "The back of the card is required",
    cloze_text: "Text with cloze deletions",
    cloze_hint: "Select text, then \u201CMake cloze\u201D.",
    make_cloze: "Make cloze",
    select_text_first: "Select some text first",
    cloze_required: "Add at least one cloze, e.g. {{c1::answer}}",
    confirm_cloze_orphans: "Removing cloze numbers will delete {n} card(s) and their history. Continue?",
    add_field: "Add field",
    create_deck_first: "Create a deck first",
    phase_focus: "Focus",
    phase_short: "Short break",
    phase_long: "Long break",
    diff_easy: "Easy",
    diff_medium: "Medium",
    diff_hard: "Hard",
    diff_any: "Any",
    qt_mcq: "Multiple choice",
    qt_tf: "True / False",
    qt_short: "Short answer",
    qt_blank: "Fill in the blanks",
    rate_again: "Again",
    rate_hard: "Hard",
    rate_good: "Good",
    rate_easy: "Easy",
    show_answer: "Show answer",
    session_done: "Session complete!",
    session_summary: "You reviewed {n} cards in about {m} min.",
    finish: "Finish",
    nothing_due: "Nothing due right now",
    nothing_due_sub: "Come back later, or add new cards.",
    wait_learning: "Learning cards are not due yet",
    next_card_in: "Next learning card in about {m} min",
    check_again: "Check again",
    reviews_14d: "Reviews, last 14 days",
    forecast_14d: "Due forecast, next 14 days",
    browse_cards: "Browse cards",
    search_cards: "Search cards\u2026",
    all_decks: "All decks",
    all_states: "All states",
    suspended: "Suspended",
    relearning: "Relearning",
    review: "Review",
    state: "State",
    question: "Question",
    showing_first: "Showing first {n} of {t}",
    n_selected: "{n} selected",
    add_tag: "Add tag",
    suspend_toggle: "Suspend / resume",
    confirm_delete_cards: "Delete {n} card(s) and their history?",
    import_done: "Import complete",
    import_failed: "Import failed",
    import_summary: "Imported {c} cards into {d} deck(s).",
    import_skipped: "{n} duplicate cards were skipped.",
    importing: "Importing\u2026",
    exporting: "Exporting\u2026",
    export_done: "Exported {n} item(s).",
    no_rows_found: "No cards found in this file. Use: front TAB back TAB tags.",
    mode_merge: "Merge (add to existing data)",
    mode_merge_desc: "Keeps your current data; adds items from the backup. Existing items with the same id are updated.",
    mode_replace: "Replace everything",
    mode_replace_desc: "Erases current data and loads the backup. A safety backup of your current data is downloaded first.",
    partial_merge_only: "This is a partial backup, so only merge is available.",
    mode_random: "Random selection",
    mode_manual: "Choose questions",
    exams: "Exams",
    exams_sub: "Create exams, question banks and track your performance \u2014 offline",
    create_exam: "Create exam",
    edit_exam: "Edit exam",
    start_exam: "Start exam",
    add_question: "Add question",
    edit_question: "Edit question",
    question_bank: "Question bank",
    exam_history: "History",
    no_exams: "No exams yet.",
    no_questions: "No questions yet.",
    no_attempts: "No attempts yet.",
    question_count: "Number of questions",
    question_text: "Question",
    explanation: "Explanation (shown after grading)",
    option: "Option",
    add_option: "Add option",
    blank_hint: "Write the question text and wrap each blank in double brackets, e.g. The [[heart]] pumps [[blood]]. Use [[answer|alternative]] to accept two answers.",
    blank_required: "Add at least one blank in [[double brackets]]",
    mcq_invalid: "Add at least two options and mark the correct one",
    answer_required: "Enter at least one accepted answer",
    accepted_answers: "Accepted answers (separate with |)",
    answers_ph: "e.g. Cerebellum | cerebellum",
    selection: "Selection",
    time_limit_min: "Time limit (min)",
    no_limit: "No limit",
    random_n: "{n} random questions",
    attempts_n: "{n} attempts",
    best_score: "Best: {p}%",
    pick_questions: "Pick at least one question",
    difficulty: "Difficulty",
    submit_exam: "Submit",
    confirm_submit: "{n} question(s) are unanswered. Submit anyway?",
    time_up: "Time is up \u2014 your exam was submitted.",
    auto_submitted: "Auto-submitted (time up)",
    your_answer: "Your answer",
    no_answer: "\u2014",
    correct_answer: "Correct answer",
    confirm_delete_exam: "Delete \u201C{name}\u201D? Past attempts stay in history.",
    confirm_delete_question: "Delete this question? It is removed from exams that use it.",
    performance: "Performance",
    avg_exam_score: "Average score",
    time_taken: "Time taken",
    only_incorrect: "Only show incorrect answers",
    all_correct: "Nothing to show \u2014 every answer was correct.",
    notes_sub: "Distraction-free notes, linked to subjects and documents",
    new_note: "New note",
    search_notes: "Search notes\u2026",
    favorites_only: "Favorites only",
    export_notes: "Export all (.md)",
    focus_mode: "Focus mode",
    attach_to_document: "Attached document",
    confirm_delete_note: "Delete \u201C{name}\u201D? Its library entry is removed too.",
    pomodoro_sub: "Focus timer that survives closing the app",
    focus_min: "Focus (min)",
    short_min: "Short break (min)",
    long_min: "Long break (min)",
    long_every: "Long break every N sessions",
    customize: "Customize",
    pomo_settings: "Focus timer settings",
    start: "Start",
    pause: "Pause",
    resume: "Resume",
    reset: "Reset",
    skip: "Skip",
    no_subject: "No subject",
    no_task: "No task",
    focus_today: "Focus today",
    focus_week: "Focus this week",
    sessions_completed: "Completed sessions",
    stopped_early: "Stopped early",
    session_history: "Session history",
    no_sessions_yet: "No sessions yet.",
    auto_start_next: "Start the next phase automatically",
    focus_done_title: "Focus session complete",
    focus_done_body: "Time for a break.",
    break_over_title: "Break is over",
    break_over_body: "Ready for the next focus session?",
    total_focus_time: "Total focus time",
    planner_sub: "Plan tasks, link them to library documents and track completion",
    add_task: "Add task",
    edit_task: "Edit task",
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
    no_tasks_day: "No tasks planned for this day.",
    n_tasks: "{n} tasks",
    prio_high: "High",
    prio_med: "Medium",
    prio_low: "Low",
    due_on: "Due {d}",
    confirm_delete_task: "Delete \u201C{name}\u201D?",
    mark_done: "Mark done",
    task_completed: "Task completed",
    library_document: "Library document",
    study_section: "Section",
    section_ph: "e.g. Chapter 2",
    target: "Target",
    target_ph: "e.g. Complete the selected study material",
    repeat: "Repeat",
    repeat_until: "Repeat until",
    rep_none: "Does not repeat",
    rep_daily: "Daily",
    rep_weekly: "Weekly",
    rep_monthly: "Monthly",
    deadline: "Deadline",
    logged_minutes: "{m} min logged",
    record_work: "Record work",
    minutes_done: "Minutes studied",
    doc_progress_pct: "Document progress (%)",
    enable_task_reminders: "Remind me before tasks",
    remind_before_min: "Minutes before the task",
    stats_sub: "Everything here is calculated from your own records",
    this_week: "This week",
    this_month: "This month",
    completed_tasks: "Completed tasks",
    cards_reviewed: "Cards reviewed",
    no_retention_yet: "No retention data yet",
    study_streak: "Study streak",
    best_streak: "Best: {n} days",
    stats_empty: "No data yet. Study, review cards or take an exam to see statistics.",
    daily_hours: "Daily study (last 14 days)",
    weekly_hours: "Weekly study (last 8 weeks)",
    monthly_hours: "Monthly study (last 6 months)",
    time_by_subject: "Time by subject",
    exam_scores: "Exam scores",
    flashcards_reviewed: "Flashcards reviewed (14 days)",
    no_reviews_yet: "No reviews yet.",
    activity: "Activity (last 120 days)",
    activity_note: "Darker = more minutes studied or cards reviewed.",
    pomodoro: "Focus Timer",
    export_stats_csv: "Export CSV",
    backup_sub: "Export your data to a file you own, and restore it later",
    backup_warning: "Backups contain your personal study data. Store them safely. Export regularly \u2014 restoring from a backup can replace your current data.",
    bk_all: "Full backup",
    bk_all_desc: "Everything: subjects, documents and files, tasks, flashcards, reviews, exams, notes, recordings, Zolai messages, audio-lecture and video-translator projects, statistics and settings. Secrets and keys are never included.",
    bk_notes: "Notes",
    bk_notes_desc: "All notes only.",
    bk_stats: "Statistics",
    bk_stats_desc: "Study sessions, focus timer sessions, reviews, exam attempts and tasks.",
    bk_settings: "Settings",
    bk_settings_desc: "Preferences and goals only.",
    restore: "Restore",
    restore_desc: "Choose a .fubackup file. It is fully checked before anything changes; a corrupted file is rejected and your data stays untouched.",
    choose_backup: "Choose backup file",
    validating: "Checking backup\u2026",
    restore_failed: "Restore not possible",
    nothing_changed: "Nothing was changed.",
    restore_confirm_title: "Restore this backup?",
    backup_from: "Created {d} with version {v}",
    restore_done: "Restore complete. Reloading\u2026",
    restoring: "Restoring\u2026",
    restore_partial_hint: "If something went wrong, restore the safety backup downloaded before replacing.",
    backup_progress: "Preparing backup",
    backup_saved: "Backup saved ({s})",
    erase_all: "Erase all data",
    erase_warning: "This permanently deletes all APEX 27 data on this device (settings are kept). Export a backup first if you might need it. Continue?",
    erase_type: "Type {w} to confirm.",
    erase_mismatch: "Confirmation text does not match.",
    erased: "All data erased.",
    data_management: "Data management",
    no_data_yet: "No data stored yet",
    storage_used: "Storage used: {u} of {q} available",
    notifications: "Notifications",
    notif_on: "Reminders are on.",
    notif_off: "Reminders are off.",
    notif_perm_missing: "Reminders are on, but notification permission is not granted.",
    notif_denied: "Notification permission was denied.",
    notif_test_body: "Notifications are working.",
    notif_web_note: "In the web version, reminders show only while the app is open. The Android app delivers them in the background.",
    send_test: "Send test notification",
    daily_goal_min: "Daily study goal (min)",
    weekly_goal_min: "Weekly study goal (min)",
    study_goals: "Study goals",
    flashcard_goals: "Flashcard goals",
    new_per_day: "New cards per day",
    ai_title: "AI Assistant",
    ai_sub: "Runs on your device. Works without any model installed.",
    ai_no_model: "No local AI model is installed. Core features work normally without one. Model support (llama.cpp / GGUF) is prepared in the architecture and will be enabled in a future update.",
    ai_offline_tools: "Offline study tools (no model needed)",
    ai_keywords: "Key terms from a document",
    ai_keywords_desc: "Lists the most frequent meaningful words in a document\u2019s text.",
    ai_pick_doc: "Choose a document",
    ai_run: "Analyze",
    ai_no_text: "This document has no extractable text (images and PDFs are not analyzed).",
    ai_make_cards: "Create flashcards from key terms",
    ai_cards_made: "{n} flashcards created in deck \u201C{d}\u201D. Edit them to write real definitions.",
    ai_cards_hint: "Each card is a placeholder (term \u2192 \u201Cdefine this\u201D). Replace the answers with your own words.",
    ai_model_status: "Model status",
    ai_model_none: "None installed",
    subject_name: "Subject name",
    added: "Added",
    no_notes: "No notes yet.",
    n_questions: "{n} questions",
    total_reviews: "Total reviews",
    store_subjects: "subjects",
    store_semesters: "semesters",
    store_folders: "folders",
    store_documents: "documents",
    store_blobs: "files",
    store_tasks: "tasks",
    store_sessions: "study sessions",
    store_pomodoros: "focus timer sessions",
    store_decks: "decks",
    store_cards: "cards",
    store_reviews: "reviews",
    store_exams: "exams",
    store_questions: "questions",
    store_attempts: "exam attempts",
    store_notes: "notes",
    store_lectures: "lecture workspaces",
    store_recordings: "lecture recordings",
    store_extras: "Zolai/audio/video/device settings",
    store_prefs: "settings",
    store_stats: "statistics",
    notif_nudge_at: "Nudge if I have not studied today (time)",
    notif_topics: "Include topics that need revision in the daily reminder",
    notif_weak_body: "Topics needing revision: {w} (first: {top})",
    store_topics: "Topics",
    store_evidence: "Learning evidence",
    nav_brain: "Knowledge Map",
    nav_today: "Today",
    nav_anatomy: "3D Anatomy",
    nav_mindstudio: "Mind Studio",
    pdf_page: "Page",
    pdf_prev: "Previous page",
    pdf_next: "Next page",
    pdf_zoom_in: "Zoom in",
    pdf_zoom_out: "Zoom out",
    pdf_fit: "Fit width",
    pdf_search: "Search in PDF",
    pdf_searching: "Searching\u2026",
    pdf_results: "{n} page(s) match",
    pdf_no_results: "No results",
    pdf_fullscreen: "Full screen",
    pdf_highlight: "Highlight",
    pdf_copy: "Copy",
    pdf_remove_hl: "Remove highlight",
    convert_to: "Convert to",
    hl_front_ph: "Question (front)",
    hl_new_deck: 'A deck named "{n}" will be created on save',
    hl_source: "Source",
    make_blank: "Turn selection into a blank",
    nav_search: "Search",
    nav_profile: "My profile",
    pdf_hl_basic: "Question & answer card",
    pdf_hl_cloze: "Cloze card",
    pdf_hl_copy_all: "Copy all",
    pdf_hl_empty: "No highlights yet. Select text in the file, then pick a colour.",
    pdf_hl_list: "Highlights",
    pdf_hl_question: "Exam question",
    pdf_hl_to_card: "Convert highlight",
    review_due_body: "{n} cards are due for review now",
    review_due_title: "Review time",
    review_reminder_at: "Daily review reminder time",
    srch_cards: "Cards",
    srch_content: "Inside files",
    srch_docs: "Files & subjects",
    srch_hint: "Type a word to search files, highlights, notes, cards, questions and tasks.",
    srch_hl: "Highlights",
    srch_indexed: "{n} files indexed",
    srch_indexing: "Indexing files\u2026 {i} of {n}",
    srch_more: "{n} more results, narrow your search",
    srch_none: "No results.",
    srch_notes: "Notes",
    srch_ph: "Search everything\u2026",
    srch_questions: "Exam questions",
    srch_slide: "Slide",
    srch_sub: "Searches file contents, highlights, notes, cards, questions and tasks. Works offline.",
    srch_subject: "Subject",
    srch_tasks: "Tasks",
    store_search_index: "Search index",
    srch_all: "All",
    srch_pagenotes: "Page notes",
    srch_sheets: "Sheets",
    srch_mind: "Mind-map nodes",
    pdf_password: "This PDF is password protected. Enter the password:",
    pdf_wrong_password: "Wrong password. Try again:",
    ai_gen_title: "Generate questions & flashcards with AI",
    ai_btn: "AI",
    ai_offline: "AI needs internet. The rest of the app works offline as usual.",
    ai_menu_ask: "Ask about this sheet & get explanations",
    ai_menu_cards: "Generate flashcards",
    ai_menu_questions: "Generate exam questions",
    ai_gen_cards_btn: "Generate cards with AI",
    ai_gen_q_btn: "Generate questions with AI",
    ai_target_deck: "Save cards to",
    ai_new_deck: "\u2014 New deck named after the document \u2014",
    ai_progress: "Processing part {i} of {n}\u2026",
    ai_sugg_sum: "Summarize this sheet for me",
    ai_sugg_key: "Explain the key points",
    ai_sugg_terms: "What are the key terms and what do they mean?",
    ai_sugg_quiz: "Ask me 3 questions to test my understanding",
    ai_ask_title: "Ask your sheet & get explanations",
    ai_ask_desc: "Pick a document (or paste text), then ask about any point and get a step-by-step explanation based on the sheet. Press Ctrl+Enter to send.",
    ai_ask_ph: "e.g. Explain this paragraph in simple words, or: what is the difference between ... and ...?",
    ai_ask_send: "Ask",
    ai_ask_clear: "Clear chat",
    ai_no_key_needed: "No API key and no subscription needed. The app tries free providers automatically (Pollinations, then KeylessAI, then Puter); internet required.",
    ai_accuracy_warn: "Important: AI can explain things inaccurately, and the questions and answers it produces may be wrong. Check every explanation and question against your document before relying on it for study or exams.",
    ai_online_note: "This is the only feature that needs internet. The text of the document you pick is sent to the AI provider you choose (free keyless Puter, Google Gemini or Anthropic); your key stays on this device only and is never part of backups.",
    ai_api_key: "API key",
    ai_model: "Model",
    ai_source: "Source",
    ai_paste_instead: "\u2014 or paste text below \u2014",
    ai_paste_ph: "Paste the text to generate from (optional if you pick a document)",
    ai_what: "What to create",
    ai_gen_questions: "Exam questions",
    ai_gen_cards: "Flashcards",
    ai_count: "Count",
    ai_mixed: "Mixed",
    ai_generate: "Generate",
    ai_working: "Generating\u2026 this can take a minute",
    ai_reading_pdf: "Reading PDF text\u2026",
    ai_need_key: "Enter your API key first.",
    ai_pick_type: "Pick at least one question type.",
    ai_review_hint: "Review the results and untick anything you do not want before saving.",
    ai_save_questions: "Save to question bank",
    ai_save_cards: "Save as flashcards",
    ai_saved_questions: "Saved {n} questions to the question bank",
    ai_deck_default: "AI cards",
    ai_err_network: "Could not connect. This feature needs internet. ({msg})",
    ai_err_auth: "The API key is invalid or not authorized.",
    ai_err_rate: "Rate limit reached for now. Try again shortly.",
    ai_err_nosrc: "Pick a document or paste text.",
    ai_err_notext: "No readable text in this document (it may be a scanned PDF).",
    ai_err_parse: "The model did not return valid questions. Try again or lower the count.",
    ai_err_generic: "Something went wrong: {msg}",
    ai_provider: "Provider",
    ai_custom_model: "or type another model ID (optional)",
    ai_get_key: "Get a key at {url}",
    ai_err_model: "Model name not found or not available to your account. Try another model.",
    weak_title: "Needs review",
    weak_none: "No weak spots right now \u2014 well done!",
    weak_due_n: "{n} due cards in weak topics",
    weak_review_now: "Review now",
    weak_remind_btn: "Remind me",
    weak_remind_on: "Reminder on",
    weak_remind_denied: "Notifications are blocked in the browser",
    xp_title: "Experience points",
    xp_today: "Today",
    xp_week: "This week",
    xp_prev_week: "Last week",
    xp_streak: "Day streak",
    xp_how: "Earn points from reviews, exams and finished tasks",
    exam_plan: "Exam plan",
    exam_add: "Add exam",
    exam_title: "Exam name",
    exam_date: "Exam date",
    exam_today_word: "Today",
    exam_soon: "Soon",
    exam_days_left: "{n} days left",
    exam_delete_confirm: "Delete this exam?",
    exam_none: "No upcoming exams",
    plan_for: "Plan for",
    plan_due_cards: "Due cards",
    plan_new_cards: "New cards",
    plan_weak_topic: "Weak topic",
    plan_weak_task: "Review a weak topic",
    plan_review_task: "Review due cards",
    plan_minutes: "minutes",
    plan_rest: "Rest",
    plan_make_tasks: "Create tasks",
    plan_tasks_made: "{n} tasks created"
  };
};
__d["js/services/utils.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "h", { enumerable: true, get: () => h });
  Object.defineProperty(exports, "apexSrcOptions", { enumerable: true, get: () => apexSrcOptions });
  Object.defineProperty(exports, "apexSrcLabel", { enumerable: true, get: () => apexSrcLabel });
  Object.defineProperty(exports, "esc", { enumerable: true, get: () => esc });
  Object.defineProperty(exports, "pad", { enumerable: true, get: () => pad });
  Object.defineProperty(exports, "ymd", { enumerable: true, get: () => ymd });
  Object.defineProperty(exports, "parseYmd", { enumerable: true, get: () => parseYmd });
  Object.defineProperty(exports, "startOfDay", { enumerable: true, get: () => startOfDay });
  Object.defineProperty(exports, "endOfDay", { enumerable: true, get: () => endOfDay });
  Object.defineProperty(exports, "addDays", { enumerable: true, get: () => addDays });
  Object.defineProperty(exports, "startOfWeek", { enumerable: true, get: () => startOfWeek });
  Object.defineProperty(exports, "minutesToHM", { enumerable: true, get: () => minutesToHM });
  Object.defineProperty(exports, "hoursFmt", { enumerable: true, get: () => hoursFmt });
  Object.defineProperty(exports, "hhmm", { enumerable: true, get: () => hhmm });
  Object.defineProperty(exports, "timeToMin", { enumerable: true, get: () => timeToMin });
  Object.defineProperty(exports, "minToTime", { enumerable: true, get: () => minToTime });
  Object.defineProperty(exports, "clamp", { enumerable: true, get: () => clamp });
  Object.defineProperty(exports, "sum", { enumerable: true, get: () => sum });
  Object.defineProperty(exports, "uniq", { enumerable: true, get: () => uniq });
  Object.defineProperty(exports, "shuffle", { enumerable: true, get: () => shuffle });
  Object.defineProperty(exports, "fmtBytes", { enumerable: true, get: () => fmtBytes });
  Object.defineProperty(exports, "debounce", { enumerable: true, get: () => debounce });
  Object.defineProperty(exports, "fmtDate", { enumerable: true, get: () => fmtDate });
  Object.defineProperty(exports, "download", { enumerable: true, get: () => download });
  Object.defineProperty(exports, "readFileAsText", { enumerable: true, get: () => readFileAsText });
  Object.defineProperty(exports, "readFileAsBuffer", { enumerable: true, get: () => readFileAsBuffer });
  Object.defineProperty(exports, "pickFiles", { enumerable: true, get: () => pickFiles });
  Object.defineProperty(exports, "stripHtml", { enumerable: true, get: () => stripHtml });
  Object.defineProperty(exports, "safeFileName", { enumerable: true, get: () => safeFileName });
  Object.defineProperty(exports, "sanitizeHtml", { enumerable: true, get: () => sanitizeHtml });
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    const gate = typeof window !== "undefined" && window.ApexZolaiGate || null;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === void 0 || v === null || v === false) continue;
        const lk = String(k).toLowerCase();
        if (k === "class") el.className = v;
        else if (k === "html") el.innerHTML = sanitizeHtml(v);
        else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
        else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (/^on/.test(lk) || lk === "srcdoc" || lk === "innerhtml" || lk === "outerhtml") {
        } else if (k === "value") el.value = v;
        else if (k === "checked" || k === "selected" || k === "disabled") el[k] = !!v;
        else if (lk === "srcset" && typeof v === "string") {
          const safe = gate ? gate.safeSrcset(v) : "";
          if (safe) el.setAttribute("srcset", safe);
          else el.setAttribute("data-blocked-link", "1");
        } else if (["href", "src", "poster", "cite", "action", "formaction", "background", "longdesc", "xlink:href"].includes(lk) && typeof v === "string") {
          const attr = lk === "action" || lk === "formaction" || lk === "cite" || lk === "longdesc" || lk === "xlink:href" ? "href" : lk;
          const safe = gate ? gate.safeUrl(v, attr) : "";
          if (safe) el.setAttribute(lk, safe);
          else {
            if (lk === "href" || lk === "src") el.setAttribute(lk, "#blocked");
            el.setAttribute("data-blocked-link", "1");
          }
        } else el.setAttribute(k, v === true ? "" : v);
      }
    }
    for (const c of children.flat(Infinity)) {
      if (c === null || c === void 0 || c === false) continue;
      if (!c.nodeType && typeof c === "string" && c.trimStart().startsWith("<svg")) {
        if (/<\s*(script|foreignObject|image|a|iframe|object|embed|use)\b|\son\w+\s*=|(?:xlink:)?href\s*=\s*["'](?!#)/i.test(c)) {
          el.append(document.createTextNode(c));
          continue;
        }
        const tpl = document.createElement("template");
        tpl.innerHTML = sanitizeHtml(c);
        el.append(tpl.content);
        continue;
      }
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  function apexSrcLabel(d) {
    const clean = String(d.name || "").replace(/_+/g, " ").replace(/\s+/g, " ").trim();
    return clean + " (" + String(d.kind || "").toUpperCase() + ")";
  }
  function apexSrcOptions(docs, selectedId) {
    return [...docs].sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""))).map((d) => h("option", { value: d.id, selected: !!selectedId && d.id === selectedId }, apexSrcLabel(d)));
  }
  const esc = (s) => String(s != null ? s : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d = /* @__PURE__ */ new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const startOfDay = (d = /* @__PURE__ */ new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const endOfDay = (d = /* @__PURE__ */ new Date()) => startOfDay(d) + 864e5 - 1;
  const addDays = (d, n) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  };
  const startOfWeek = (d = /* @__PURE__ */ new Date(), weekStart = 6) => {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diff = (x.getDay() - weekStart + 7) % 7;
    x.setDate(x.getDate() - diff);
    return x;
  };
  const minutesToHM = (m) => {
    m = Math.round(m);
    const hh = Math.floor(m / 60), mm = m % 60;
    return hh ? `${hh}h ${mm}m` : `${mm}m`;
  };
  const hoursFmt = (ms) => (ms / 36e5).toFixed(1);
  const hhmm = (s) => s;
  const timeToMin = (s) => {
    if (!s) return null;
    const [a, b] = s.split(":").map(Number);
    return a * 60 + b;
  };
  const minToTime = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const uniq = (a) => [...new Set(a)];
  const shuffle = (arr, rnd = Math.random) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const fmtBytes = (n) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
  const debounce = (fn, ms = 250) => {
    let t;
    return (...a) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...a), ms);
    };
  };
  function fmtDate(d, lang = "en", opts = { weekday: "long", year: "numeric", month: "long", day: "numeric" }) {
    const loc = lang === "ar" ? "ar-u-nu-latn-ca-gregory" : "en-US";
    try {
      return new Intl.DateTimeFormat(loc, opts).format(d);
    } catch {
      return d.toDateString();
    }
  }
  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 2e3);
  }
  const readFileAsText = (f) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsText(f);
  });
  const readFileAsBuffer = (f) => f.arrayBuffer();
  function pickFiles({ accept = "*/*", multiple = false } = {}) {
    return new Promise((resolve) => {
      const i = document.createElement("input");
      i.type = "file";
      i.accept = accept;
      i.multiple = multiple;
      i.style.display = "none";
      i.onchange = () => {
        resolve([...i.files]);
        i.remove();
      };
      i.oncancel = () => {
        resolve([]);
        i.remove();
      };
      document.body.append(i);
      i.click();
    });
  }
  const stripHtml = (html) => {
    const tpl = document.createElement("template");
    tpl.innerHTML = String(html != null ? html : "");
    return tpl.content.textContent || "";
  };
  const safeFileName = (s) => String(s || "file").replace(/[\\/:*?"<>|]+/g, "_").slice(0, 80);
  const OK_TAGS = /* @__PURE__ */ new Set(["B", "STRONG", "I", "EM", "U", "S", "STRIKE", "BR", "P", "DIV", "SPAN", "UL", "OL", "LI", "H1", "H2", "H3", "H4", "BLOCKQUOTE", "CODE", "PRE", "IMG", "SUB", "SUP", "HR", "SVG", "PATH", "CIRCLE", "RECT", "LINE", "POLYLINE", "POLYGON", "ELLIPSE", "TEXT", "G", "DEFS", "LINEARGRADIENT", "RADIALGRADIENT", "STOP", "TITLE", "DESC"]);
  function sanitizeHtml(html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = String(html != null ? html : "");
    const walk = (node) => {
      for (const el of [...node.childNodes]) {
        if (el.nodeType !== 1) {
          if (el.nodeType !== 3) el.remove();
          continue;
        }
        walk(el);
        if (!OK_TAGS.has(String(el.tagName).toUpperCase())) {
          el.replaceWith(...el.childNodes);
          continue;
        }
        for (const a of [...el.attributes]) {
          const n = a.name.toLowerCase();
          const svgAttr = ["viewbox", "xmlns", "d", "cx", "cy", "r", "x", "y", "x1", "y1", "x2", "y2", "rx", "ry", "width", "height", "points", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity", "transform", "text-anchor", "font-size", "font-family", "offset", "stop-color", "stop-opacity", "id", "class", "aria-hidden", "role"].includes(n) && !/url\s*\(|javascript:|expression\s*\(/i.test(a.value);
          const keep = el.tagName === "IMG" && (n === "src" || n === "alt") && (n !== "src" || /^(data:image\/(jpeg|png|webp|gif);base64,|blob:https?:\/\/|assets\/)/i.test(a.value)) || n === "dir" || n === "class" || svgAttr;
          if (!keep) el.removeAttribute(a.name);
        }
      }
    };
    walk(tpl.content);
    tpl.content.querySelectorAll("img:not([src])").forEach((i) => i.remove());
    return tpl.innerHTML;
  }
};
__d["js/services/stats-calc.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "ymdOf", { enumerable: true, get: () => ymdOf });
  Object.defineProperty(exports, "totalStudyMs", { enumerable: true, get: () => totalStudyMs });
  Object.defineProperty(exports, "unionMs", { enumerable: true, get: () => unionMs });
  Object.defineProperty(exports, "msByDate", { enumerable: true, get: () => msByDate });
  Object.defineProperty(exports, "lastNDays", { enumerable: true, get: () => lastNDays });
  Object.defineProperty(exports, "dailySeries", { enumerable: true, get: () => dailySeries });
  Object.defineProperty(exports, "weeklySeries", { enumerable: true, get: () => weeklySeries });
  Object.defineProperty(exports, "activeDates", { enumerable: true, get: () => activeDates });
  Object.defineProperty(exports, "streaks", { enumerable: true, get: () => streaks });
  Object.defineProperty(exports, "subjectStudyMs", { enumerable: true, get: () => subjectStudyMs });
  Object.defineProperty(exports, "subjectProgress", { enumerable: true, get: () => subjectProgress });
  Object.defineProperty(exports, "examSeries", { enumerable: true, get: () => examSeries });
  Object.defineProperty(exports, "avg", { enumerable: true, get: () => avg });
  Object.defineProperty(exports, "reviewsByDate", { enumerable: true, get: () => reviewsByDate });
  const pad = (n) => String(n).padStart(2, "0");
  const ymdOf = (ms) => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const addDaysYmd = (s, n) => {
    const [y, m, d] = s.split("-").map(Number);
    return ymdOf(new Date(y, m - 1, d + n).getTime());
  };
  function unionMs(list) {
    const iv = list.filter((s) => (s.duration || 0) > 0).map((s) => [s.start || 0, s.end != null ? s.end : (s.start || 0) + s.duration]).sort((a, b) => a[0] - b[0]);
    let tot = 0, cs = null, ce = null;
    for (const [a, b] of iv) {
      if (cs === null) {
        cs = a;
        ce = b;
      } else if (a <= ce) {
        if (b > ce) ce = b;
      } else {
        tot += ce - cs;
        cs = a;
        ce = b;
      }
    }
    if (cs !== null) tot += ce - cs;
    return tot;
  }
  const totalStudyMs = (sessions) => unionMs(sessions);
  function msByDate(sessions) {
    const map = {};
    const groups = {};
    for (const s of sessions) {
      const k = ymdOf(s.start);
      (groups[k] || (groups[k] = [])).push(s);
    }
    for (const k in groups) map[k] = unionMs(groups[k]);
    return map;
  }
  function lastNDays(n, today = ymdOf(Date.now())) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) out.push(addDaysYmd(today, -i));
    return out;
  }
  function dailySeries(sessions, n, today) {
    const map = msByDate(sessions);
    return lastNDays(n, today).map((d) => ({ date: d, ms: map[d] || 0 }));
  }
  function weeklySeries(sessions, weeks = 8, today = ymdOf(Date.now())) {
    const map = msByDate(sessions);
    const out = [];
    for (let w = weeks - 1; w >= 0; w--) {
      let ms = 0;
      const end = addDaysYmd(today, -7 * w);
      for (let i = 0; i < 7; i++) ms += map[addDaysYmd(end, -i)] || 0;
      out.push({ end, ms });
    }
    return out;
  }
  function activeDates(sessions, reviews = [], attempts = []) {
    const set = /* @__PURE__ */ new Set();
    sessions.forEach((s) => {
      if ((s.duration || 0) >= 6e4) set.add(ymdOf(s.start));
    });
    reviews.forEach((r) => set.add(ymdOf(r.ts)));
    attempts.forEach((a) => set.add(ymdOf(a.ts)));
    return set;
  }
  function streaks(dates, today = ymdOf(Date.now())) {
    let cur = 0;
    let d = dates.has(today) ? today : addDaysYmd(today, -1);
    while (dates.has(d)) {
      cur++;
      d = addDaysYmd(d, -1);
    }
    const sorted = [...dates].sort();
    let best = 0, run = 0, prev = null;
    for (const x of sorted) {
      run = prev && addDaysYmd(prev, 1) === x ? run + 1 : 1;
      best = Math.max(best, run);
      prev = x;
    }
    return { current: cur, best };
  }
  function subjectStudyMs(sessions) {
    const groups = {};
    for (const s of sessions) {
      const k = s.subjectId || "_none";
      (groups[k] || (groups[k] = [])).push(s);
    }
    const map = {};
    for (const k in groups) map[k] = unionMs(groups[k]);
    return map;
  }
  function subjectProgress(subjectId, docs, tasks) {
    const d = docs.filter((x) => x.subjectId === subjectId && x.kind !== "cover");
    if (d.length) return Math.round(d.reduce((a, x) => a + (x.progress || 0), 0) / d.length);
    const t = tasks.filter((x) => x.subjectId === subjectId);
    if (!t.length) return 0;
    return Math.round(100 * t.filter((x) => x.done).length / t.length);
  }
  function examSeries(attempts) {
    return [...attempts].sort((a, b) => a.ts - b.ts).map((a) => ({ ts: a.ts, pct: a.total ? Math.round(100 * a.score / a.total) : 0, examId: a.examId }));
  }
  const avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  function reviewsByDate(reviews) {
    const m = {};
    reviews.forEach((r) => {
      const k = ymdOf(r.ts);
      m[k] = (m[k] || 0) + 1;
    });
    return m;
  }
};
__d["js/services/srs.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "RATING", { enumerable: true, get: () => RATING });
  Object.defineProperty(exports, "DEFAULT_CFG", { enumerable: true, get: () => DEFAULT_CFG });
  Object.defineProperty(exports, "dayStartAfter", { enumerable: true, get: () => dayStartAfter });
  Object.defineProperty(exports, "newSchedule", { enumerable: true, get: () => newSchedule });
  Object.defineProperty(exports, "answer", { enumerable: true, get: () => answer });
  Object.defineProperty(exports, "isDue", { enumerable: true, get: () => isDue });
  Object.defineProperty(exports, "intervalLabel", { enumerable: true, get: () => intervalLabel });
  Object.defineProperty(exports, "isMature", { enumerable: true, get: () => isMature });
  Object.defineProperty(exports, "buildQueue", { enumerable: true, get: () => buildQueue });
  Object.defineProperty(exports, "deckCounts", { enumerable: true, get: () => deckCounts });
  Object.defineProperty(exports, "retention", { enumerable: true, get: () => retention });
  const RATING = { AGAIN: 1, HARD: 2, GOOD: 3, EASY: 4 };
  const DEFAULT_CFG = {
    learningSteps: [1, 10],
    relearnSteps: [10],
    graduatingInterval: 1,
    easyInterval: 4,
    startEase: 2500,
    minEase: 1300,
    easyBonus: 1.3,
    hardFactor: 1.2,
    intervalModifier: 1,
    maxInterval: 36500,
    matureDays: 21
  };
  const MIN = 6e4, DAY = 864e5;
  const sod = (ms) => {
    const d = new Date(ms);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  };
  const eod = (ms) => sod(ms) + DAY - 1;
  const dayStartAfter = (ms, days) => {
    const d = new Date(sod(ms));
    d.setDate(d.getDate() + days);
    return d.getTime();
  };
  function newSchedule(now = Date.now(), cfg = DEFAULT_CFG) {
    return { state: "new", step: 0, due: now, interval: 0, ease: cfg.startEase, reps: 0, lapses: 0 };
  }
  const graduate = (c, ivl, now, cfg) => ({ ...c, state: "review", step: 0, interval: Math.min(ivl, cfg.maxInterval), due: now + ivl * DAY });
  function answer(card, rating, now = Date.now(), cfg = DEFAULT_CFG) {
    const c = { ...card, reps: (card.reps || 0) + 1 };
    const isRelearn = c.state === "relearning";
    if (c.state === "new" || c.state === "learning" || isRelearn) {
      const steps = isRelearn ? cfg.relearnSteps : cfg.learningSteps;
      const step = c.state === "new" ? 0 : c.step || 0;
      const inLearn = (s, due) => ({ ...c, state: isRelearn ? "relearning" : "learning", step: s, due: now + due * MIN });
      if (rating === RATING.AGAIN) return inLearn(0, steps[0]);
      if (rating === RATING.HARD) {
        const d = step === 0 && steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[Math.min(step, steps.length - 1)];
        return inLearn(step, d);
      }
      if (rating === RATING.GOOD) {
        if (step + 1 < steps.length) return inLearn(step + 1, steps[step + 1]);
        return graduate(c, isRelearn ? Math.max(1, c.interval) : cfg.graduatingInterval, now, cfg);
      }
      return graduate(c, isRelearn ? Math.max(1, c.interval) + 1 : cfg.easyInterval, now, cfg);
    }
    const ivl = Math.max(1, c.interval || 1);
    let ease = c.ease || cfg.startEase;
    const m = cfg.intervalModifier;
    if (rating === RATING.AGAIN) {
      ease = Math.max(cfg.minEase, ease - 200);
      return { ...c, state: "relearning", step: 0, lapses: (c.lapses || 0) + 1, ease, interval: 1, due: now + cfg.relearnSteps[0] * MIN };
    }
    const hard = Math.max(ivl + 1, Math.round(ivl * cfg.hardFactor * m));
    const good = Math.max(hard + 1, Math.round(ivl * (ease / 1e3) * m));
    const easy = Math.max(good + 1, Math.round(ivl * (ease / 1e3) * cfg.easyBonus * m));
    if (rating === RATING.HARD) {
      ease = Math.max(cfg.minEase, ease - 150);
      return graduate({ ...c, ease }, hard, now, cfg);
    }
    if (rating === RATING.GOOD) return graduate({ ...c, ease }, good, now, cfg);
    ease += 150;
    return graduate({ ...c, ease }, easy, now, cfg);
  }
  function isDue(card, now = Date.now()) {
    if (card.state === "new") return false;
    if (card.state === "review") return card.due <= eod(now);
    return card.due <= now;
  }
  function intervalLabel(card, rating, now = Date.now(), cfg = DEFAULT_CFG, lang = "en") {
    const n = answer(card, rating, now, cfg);
    const diff = n.due - now;
    const u = lang === "ar" ? { m: "\u062F", h: "\u0633", d: "\u064A", mo: "\u0634", y: "\u0633\u0646\u0629" } : { m: "m", h: "h", d: "d", mo: "mo", y: "y" };
    const mins = Math.max(1, Math.round(diff / MIN));
    if (mins < 60) return `${mins}${u.m}`;
    const hrs = diff / (60 * MIN);
    if (hrs < 24) return `${Math.round(hrs)}${u.h}`;
    const days = Math.round(diff / DAY);
    return days < 30 ? `${days}${u.d}` : days < 365 ? `${(days / 30).toFixed(1).replace(".0", "")}${u.mo}` : `${(days / 365).toFixed(1).replace(".0", "")}${u.y}`;
  }
  const isMature = (c, cfg = DEFAULT_CFG) => c.state === "review" && c.interval >= cfg.matureDays;
  function buildQueue(cards, now = Date.now(), { newLimit = 20, newDoneToday = 0 } = {}) {
    const learning = cards.filter((c) => (c.state === "learning" || c.state === "relearning") && c.due <= eod(now)).sort((a, b) => a.due - b.due);
    const review = cards.filter((c) => c.state === "review" && c.due <= eod(now)).sort((a, b) => a.due - b.due);
    const news = cards.filter((c) => c.state === "new").sort((a, b) => (a.created || 0) - (b.created || 0)).slice(0, Math.max(0, newLimit - newDoneToday));
    return { learning, review, new: news, all: [...learning, ...review, ...news] };
  }
  function deckCounts(cards, now = Date.now(), opts) {
    const q = buildQueue(cards, now, opts);
    return { new: q.new.length, learning: q.learning.length, due: q.review.length, total: cards.length, mature: cards.filter((c) => isMature(c)).length, young: cards.filter((c) => c.state === "review" && !isMature(c)).length };
  }
  function retention(reviews) {
    const rv = reviews.filter((r) => r.prevState === "review");
    if (!rv.length) return null;
    return rv.filter((r) => r.rating > 1).length / rv.length;
  }
};
__d["js/services/cloze.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "escHtml", { enumerable: true, get: () => escHtml });
  Object.defineProperty(exports, "clozeNumbers", { enumerable: true, get: () => clozeNumbers });
  Object.defineProperty(exports, "renderCloze", { enumerable: true, get: () => renderCloze });
  Object.defineProperty(exports, "expandNote", { enumerable: true, get: () => expandNote });
  Object.defineProperty(exports, "renderCard", { enumerable: true, get: () => renderCard });
  const escHtml = (s) => String(s != null ? s : "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const RE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;
  function clozeNumbers(text) {
    const set = /* @__PURE__ */ new Set();
    let m;
    const re = new RegExp(RE.source, "g");
    while (m = re.exec(text || "")) set.add(Number(m[1]));
    return [...set].sort((a, b) => a - b);
  }
  function renderCloze(text, active, allowHtml = false) {
    const clean = (s) => allowHtml ? s : escHtml(s);
    let q = "", a = "", last = 0, m;
    const re = new RegExp(RE.source, "g");
    const src = text || "";
    while (m = re.exec(src)) {
      const pre = clean(src.slice(last, m.index));
      q += pre;
      a += pre;
      const n = Number(m[1]);
      const ans = clean(m[2]);
      const hint = m[3] ? clean(m[3]) : "";
      if (n === active) {
        q += `<span class="cloze-gap">[${hint || "..."}]</span>`;
        a += `<span class="cloze-gap">${ans}</span>`;
      } else {
        q += ans;
        a += ans;
      }
      last = m.index + m[0].length;
    }
    const tail = clean(src.slice(last));
    q += tail;
    a += tail;
    return { question: q, answer: a };
  }
  function expandNote(note) {
    const f = note.fields || {};
    switch (note.type) {
      case "reversed":
        return [{ ord: 0 }, { ord: 1 }];
      case "cloze": {
        const ns = clozeNumbers(f.cloze || f.front || "");
        return (ns.length ? ns : [1]).map((n) => ({ ord: n }));
      }
      case "occlusion": {
        const rs = f.occlusion && f.occlusion.rects || [];
        return (rs.length ? rs : [{}]).map((r, i) => ({ ord: i }));
      }
      default:
        return [{ ord: 0 }];
    }
  }
  function renderCard(card, { allowHtml = true } = {}) {
    const f = card.fields || {};
    const c = (s) => allowHtml ? s != null ? s : "" : escHtml(s);
    const more = (f.more || []).map((m) => `<div class="muted small mt-s"><b>${escHtml(m.name)}:</b> ${c(m.value)}</div>`).join("");
    const extra = (f.extra ? `<div class="muted small mt-s">${c(f.extra)}</div>` : "") + more;
    if (card.type === "occlusion") {
      const O = typeof window !== "undefined" && window.ApexOcclusion || typeof globalThis !== "undefined" && globalThis.ApexOcclusion;
      if (O && O.renderHtml) {
        const r = O.renderHtml(card, false);
        const a = O.renderHtml(card, true);
        return { question: r.question, answer: a.answer + extra };
      }
      return { question: c(f.front) || "\u{1F5BC}", answer: c(f.back) + extra };
    }
    if (card.type === "cloze") {
      const r = renderCloze(f.cloze || f.front || "", card.ord || 1, allowHtml);
      return { question: r.question, answer: r.answer + extra };
    }
    if (card.type === "reversed" && card.ord === 1) return { question: c(f.back), answer: c(f.front) + extra };
    return { question: c(f.front), answer: c(f.back) + extra };
  }
};
__d["js/services/covers.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "coverSvg", { enumerable: true, get: () => coverSvg });
  Object.defineProperty(exports, "coverUri", { enumerable: true, get: () => coverUri });
  Object.defineProperty(exports, "PALETTE_COUNT", { enumerable: true, get: () => PALETTE_COUNT });
  Object.defineProperty(exports, "subjectColor", { enumerable: true, get: () => subjectColor });
  const PALETTES = [
    ["#172554", "#7656D6"],
    ["#243B64", "#22A06B"],
    ["#7656D6", "#E9A23B"],
    ["#172554", "#DC5555"],
    ["#243B64", "#7656D6"],
    ["#0F766E", "#172554"],
    ["#9333EA", "#172554"],
    ["#B45309", "#243B64"]
  ];
  const hash = (s) => {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0;
    return Math.abs(h);
  };
  function coverSvg(seed = "", kind = "subject", letter = "") {
    const [a, b] = PALETTES[hash(seed) % PALETTES.length];
    const v = hash(seed + "v") % 3;
    const ch = (letter || seed.trim()[0] || "F").toUpperCase().replace(/[<>&"']/g, "");
    const deco = v === 0 ? `<circle cx="300" cy="30" r="90" fill="#fff" opacity=".10"/><circle cx="40" cy="170" r="70" fill="#fff" opacity=".08"/>` : v === 1 ? `<path d="M0 140 Q100 90 200 130 T400 100 V200 H0z" fill="#fff" opacity=".10"/>` : `<g fill="#fff" opacity=".10"><rect x="250" y="20" width="22" height="70" rx="4"/><rect x="278" y="36" width="22" height="54" rx="4"/><rect x="306" y="10" width="22" height="80" rx="4"/></g>`;
    const book = kind === "book" ? `<rect x="0" y="0" width="18" height="200" fill="#000" opacity=".18"/>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="200" fill="url(#g)"/>${deco}${book}<text x="200" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-size="96" font-weight="800" fill="#fff" opacity=".92">${ch}</text></svg>`;
  }
  const coverUri = (seed, kind, letter) => `url("data:image/svg+xml,${encodeURIComponent(coverSvg(seed, kind, letter))}")`;
  const PALETTE_COUNT = PALETTES.length;
  const subjectColor = (seed) => PALETTES[hash(seed || "") % PALETTES.length][1];
};
__d["js/services/academic-core.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "emit", { enumerable: true, get: () => emit });
  Object.defineProperty(exports, "on", { enumerable: true, get: () => on });
  Object.defineProperty(exports, "init", { enumerable: true, get: () => init });
  Object.defineProperty(exports, "model", { enumerable: true, get: () => model });
  Object.defineProperty(exports, "briefing", { enumerable: true, get: () => briefing });
  Object.defineProperty(exports, "readiness", { enumerable: true, get: () => readiness });
  Object.defineProperty(exports, "masteryOf", { enumerable: true, get: () => masteryOf });
  Object.defineProperty(exports, "STATES", { enumerable: true, get: () => STATES });
  const db = __r("js/database/db.js");
  const handlers = {};
  const seen = /* @__PURE__ */ new Map();
  let chain = Promise.resolve();
  const on = (type, fn) => {
    (handlers[type] = handlers[type] || []).push(fn);
  };
  function run(type, payload, depth) {
    if (depth > 3) return Promise.resolve(false);
    const key = payload && payload.eventId ? type + ":" + payload.eventId : null;
    if (key) {
      if (seen.has(key)) return Promise.resolve(false);
      seen.set(key, 1);
      if (seen.size > 3e3) seen.delete(seen.keys().next().value);
    }
    const api = { emit: (t, p) => run(t, p || {}, depth + 1) };
    return (async () => {
      for (const fn of handlers[type] || []) {
        try {
          await fn(payload || {}, api);
        } catch (e) {
          console.warn("[core]", type, e && e.message);
        }
      }
      return true;
    })();
  }
  function emit(type, payload) {
    const p = chain.then(() => run(type, payload || {}, 0));
    chain = p.catch(() => {
    });
    return p;
  }
  const slug = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[ً-ٰٟـ]/g, "").replace(/[أإآ]/g, "\u0627").replace(/\s+/g, " ").trim().slice(0, 80);
  const topicId = (subjectId, name) => "t:" + (subjectId || "-") + ":" + slug(name);
  const TXT = "\u0639\u0627\u0645";
  async function load() {
    const [docs, decks, subjects] = await Promise.all([db.getAll("documents"), db.getAll("decks"), db.getAll("subjects")]);
    return { docs: new Map(docs.map((d) => [d.id, d])), decks: new Map(decks.map((d) => [d.id, d])), subjects: new Map(subjects.map((s) => [s.id, s])) };
  }
  const READABLE = /* @__PURE__ */ new Set(["pdf", "pptx", "docx", "txt"]);
  function ofDoc(d) {
    return { subjectId: d.subjectId || null, name: d.name || "document", docId: d.id };
  }
  function ofCard(c, x) {
    const d = c.docId && x.docs.get(c.docId);
    if (d) return ofDoc(d);
    const k = x.decks.get(c.deckId);
    return { subjectId: k && k.subjectId || null, name: k && k.name || TXT };
  }
  function ofQuestion(q, x) {
    const d = q.sourceDocId && x.docs.get(q.sourceDocId);
    if (d) return ofDoc(d);
    return { subjectId: q.subjectId || null, name: "\u0623\u0633\u0626\u0644\u0629 \u0639\u0627\u0645\u0629" };
  }
  async function ensureTopic(info) {
    const id = topicId(info.subjectId, info.name);
    const have = await db.get("topics", id);
    if (!have) await db.put("topics", { id, subjectId: info.subjectId, name: info.name, docId: info.docId || null, created: Date.now(), updated: Date.now() });
    return id;
  }
  async function addEvidence(info, kind, ok, ref, ts) {
    const tid = await ensureTopic(info);
    await db.put("evidence", { id: `ev:${kind}:${ref.type}:${ref.id}:${ts}`, topicId: tid, kind, ok, ts, ref });
    return tid;
  }
  on("CARD_REVIEWED", async (p, api) => {
    const c = p.card;
    if (!c) return;
    const x = await load();
    const tid = await addEvidence(ofCard(c, x), "recall", Number(p.rating) >= 3, { type: "card", id: c.id, page: c.page || null }, p.ts || Date.now());
    await api.emit("TOPIC_UPDATED", { topicId: tid });
    if (Number(p.rating) === 1 && tid) {
      try {
        const tp = await db.get("topics", tid);
        const ar = (document.documentElement.lang || "ar") !== "en";
        __r("js/components/ui.js").toast((ar ? "\u0623\u062E\u0637\u0623\u062A \u0641\u064A \xAB" : 'Missed in "') + (tp ? tp.name : "") + (ar ? "\xBB" : '"') + (c.page ? (ar ? " \u2014 \u0631\u0627\u062C\u0639 \u0627\u0644\u0645\u0635\u062F\u0631 \u0635" : " \u2014 see source p.") + c.page : "") + (ar ? " \xB7 \u0633\u064A\u0639\u0627\u062F \u062C\u062F\u0648\u0644\u062A\u0647\u0627" : " \xB7 rescheduled"));
      } catch (e) {
      }
    }
  });
  on("EXAM_COMPLETED", async (p, api) => {
    const snap = new Map((p.snapshot || []).map((q) => [q.id, q]));
    for (const d of p.detail || []) {
      const q = snap.get(d.qid);
      if (q) await api.emit("QUESTION_ANSWERED", { question: q, correct: !!d.correct, ts: p.ts, attemptId: p.attemptId, eventId: `${p.attemptId}:${q.id}` });
    }
  });
  on("QUESTION_ANSWERED", async (p, api) => {
    const q = p.question;
    if (!q) return;
    const x = await load();
    const tid = await addEvidence(ofQuestion(q, x), "question", !!p.correct, { type: "question", id: q.id, page: q.sourcePage || null, attemptId: p.attemptId || null }, p.ts || Date.now());
    await api.emit("TOPIC_UPDATED", { topicId: tid });
  });
  on("ANATOMY_ANSWERED", async (p, api) => {
    if (!p || !p.part) return;
    const x = await load();
    let subjectId = null;
    for (const s of x.subjects.values()) if (/تشريح|anatomy/i.test(s.name || "")) {
      subjectId = s.id;
      break;
    }
    const tid = await addEvidence({ subjectId, name: "\u062A\u0634\u0631\u064A\u062D \u2014 " + (p.section || "\u0639\u0627\u0645") }, "recall", !!p.correct, { type: "anatomy", id: p.part }, p.ts || Date.now());
    await api.emit("TOPIC_UPDATED", { topicId: tid });
  });
  on("DOCUMENT_PAGE_VIEWED", async (p) => {
    const x = await load();
    const d = x.docs.get(p.docId);
    if (!d) return;
    const day = new Date(p.ts || Date.now()).toISOString().slice(0, 10);
    const id = `ev:read:doc:${p.docId}:${p.page}:${day}`;
    if (await db.get("evidence", id)) return;
    const tid = await ensureTopic(ofDoc(d));
    await db.put("evidence", { id, topicId: tid, kind: "read", ok: null, ts: p.ts || Date.now(), ref: { type: "doc", id: p.docId, page: p.page } });
  });
  let inited = false;
  const timers = {};
  function init() {
    if (inited) return;
    inited = true;
    window.addEventListener("apex:nav", (e) => {
      const d = e && e.detail;
      if (!d || !d.docId || !d.page) return;
      clearTimeout(timers[d.docId]);
      timers[d.docId] = setTimeout(() => emit("DOCUMENT_PAGE_VIEWED", { docId: d.docId, page: d.page, ts: Date.now(), eventId: `${d.docId}:${d.page}:${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}` }), 5e3);
    });
    window.APEX_CORE = exports;
    setTimeout(refreshMeasured, 3e3);
  }
  const STATES = ["not_studied", "introduced", "learning", "developing", "proficient", "mastered", "needs_revision"];
  function masteryOf(evs, now) {
    now = now || Date.now();
    const rec = evs.filter((e) => e.kind !== "read").sort((a, b) => a.ts - b.ts);
    const reads = evs.length - rec.length;
    if (!rec.length) return { state: reads ? "introduced" : "not_studied", n: 0, reads, acc: null, retention: null, confidence: "low", predicted: false };
    const last = rec.slice(-10);
    let ws = 0, s = 0;
    last.forEach((e, i) => {
      const w = 1 + i * 0.15;
      ws += w;
      s += w * (e.ok ? 1 : 0);
    });
    const acc = s / ws;
    const n = rec.length;
    const days = new Set(rec.map((e) => new Date(e.ts).toDateString())).size;
    let streak = 0;
    for (let i = n - 1; i >= 0 && rec[i].ok; i--) streak++;
    const half = Math.min(180, Math.pow(2, Math.min(streak, 8)));
    const retention = Math.pow(0.5, (now - rec[n - 1].ts) / 864e5 / half);
    let state = n < 3 ? "learning" : acc >= 0.9 && n >= 10 && days >= 3 ? "mastered" : acc >= 0.8 && n >= 5 ? "proficient" : acc >= 0.6 ? "developing" : "learning";
    const lastThreeWrong = n >= 3 && rec.slice(-3).every((e) => !e.ok);
    if (lastThreeWrong || n >= 3 && ["developing", "proficient", "mastered"].includes(state) && retention < 0.6) state = "needs_revision";
    return { state, n, reads, acc, retention, confidence: n >= 10 ? "high" : n >= 4 ? "mid" : "low", predicted: true, lastTs: rec[n - 1].ts, mistakes: rec.filter((e) => !e.ok).length };
  }
  async function model() {
    const [x, cards, questions, notes, evidence, topics] = await Promise.all([load(), db.getAll("cards"), db.getAll("questions"), db.getAll("notes"), db.getAll("evidence"), db.getAll("topics")]);
    const map = /* @__PURE__ */ new Map();
    const get = (info) => {
      const id = topicId(info.subjectId, info.name);
      let t = map.get(id);
      if (!t) {
        t = { id, subjectId: info.subjectId, name: info.name, docId: info.docId || null, cards: 0, questions: 0, notes: 0, docs: /* @__PURE__ */ new Set(), evidence: [] };
        map.set(id, t);
      }
      if (info.docId) {
        t.docId = t.docId || info.docId;
        t.docs.add(info.docId);
      }
      return t;
    };
    for (const d of x.docs.values()) if (READABLE.has(d.kind)) get(ofDoc(d));
    for (const c of cards) get(ofCard(c, x)).cards++;
    for (const q of questions) get(ofQuestion(q, x)).questions++;
    for (const n of notes) {
      const d = n.documentId && x.docs.get(n.documentId);
      if (d) get(ofDoc(d)).notes++;
    }
    for (const t of topics) if (!map.has(t.id)) get({ subjectId: t.subjectId, name: t.name, docId: t.docId });
    for (const e of evidence) {
      const t = map.get(e.topicId);
      if (t) t.evidence.push(e);
    }
    const now = Date.now();
    const list = [...map.values()].map((t) => ({ ...t, docs: [...t.docs], subjectName: (x.subjects.get(t.subjectId) || {}).name || null, mastery: masteryOf(t.evidence, now) }));
    return { topics: list, subjects: [...x.subjects.values()] };
  }
  async function briefing() {
    const [cards, tasks, m] = await Promise.all([db.getAll("cards"), db.getAll("tasks"), model()]);
    const now = Date.now();
    const dn = /* @__PURE__ */ new Date();
    const today = `${dn.getFullYear()}-${String(dn.getMonth() + 1).padStart(2, "0")}-${String(dn.getDate()).padStart(2, "0")}`;
    const needs = m.topics.filter((t) => t.mastery.state === "needs_revision" || t.mastery.n >= 3 && t.mastery.acc < 0.6).sort((a, b) => (a.mastery.retention || 0) - (b.mastery.retention || 0)).slice(0, 5);
    return { dueCards: cards.filter((c) => !c.suspended && c.state !== "new" && c.due <= now).length, overdueTasks: tasks.filter((t) => !t.done && t.date < today).length, focus: needs };
  }
  async function readiness(subjectId) {
    const m = await model();
    let ts = m.topics.filter((t) => !subjectId || t.subjectId === subjectId);
    const N = ts.reduce((a, t) => a + (t.mastery.n || 0), 0);
    if (!ts.length || N < 10) return { score: null, reason: "insufficient", evidenceN: N, topics: ts.length };
    const per = ts.map((t) => t.mastery.n ? Math.max(0, Math.min(1, (t.mastery.acc || 0) * (t.mastery.retention == null ? 1 : t.mastery.retention))) : 0);
    const p = per.reduce((a, b) => a + b, 0) / per.length;
    const covered = ts.filter((t) => t.mastery.n >= 3).length / ts.length;
    const margin = Math.min(0.5, 1.96 * Math.sqrt(Math.max(0.01, p * (1 - p)) / Math.max(1, N)) + 0.15 * (1 - covered));
    return { score: Math.round(p * 100), lo: Math.max(0, Math.round((p - margin) * 100)), hi: Math.min(100, Math.round((p + margin) * 100)), coverage: Math.round(covered * 100), evidenceN: N, topics: ts.length };
  }
  let rmT = 0;
  async function refreshMeasured() {
    try {
      const b = await briefing();
      window.APEX_MEASURED_WEAK = b.focus.map((f) => f.name + " (recall accuracy " + Math.round((f.mastery.acc || 0) * 100) + "% over " + f.mastery.n + " items)");
    } catch (e) {
    }
  }
  on("TOPIC_UPDATED", async () => {
    clearTimeout(rmT);
    rmT = setTimeout(refreshMeasured, 1500);
  });
};
__d["js/services/background.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "recordingSession", { enumerable: true, get: () => recordingSession });
  Object.defineProperty(exports, "playbackSession", { enumerable: true, get: () => playbackSession });
  Object.defineProperty(exports, "refresh", { enumerable: true, get: () => refresh });
  const { getLang } = __r("js/services/i18n.js");
  const L = (a, e) => getLang() === "ar" ? a : e;
  const ms = () => "mediaSession" in navigator ? navigator.mediaSession : null;
  const setH = (name, fn) => {
    try {
      const s = ms();
      if (s) s.setActionHandler(name, fn);
    } catch (e) {
    }
  };
  const ART = [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }, { src: "icon-512.png", sizes: "512x512", type: "image/png" }];
  const setMeta = (title, artist) => {
    try {
      const s = ms();
      if (s && window.MediaMetadata) s.metadata = new MediaMetadata({ title: title || "APEX 27", artist: artist || "APEX 27", album: "APEX 27", artwork: ART });
    } catch (e) {
    }
  };
  const setState = (st) => {
    try {
      const s = ms();
      if (s) s.playbackState = st;
    } catch (e) {
    }
  };
  let silentUrlCache = null, silent = null, holds = 0;
  function silentUrl() {
    if (silentUrlCache) return silentUrlCache;
    const rate = 8e3, n = rate * 6;
    const buf = new ArrayBuffer(44 + n);
    const dv = new DataView(buf);
    const w = (o, str) => {
      for (let i = 0; i < str.length; i++) dv.setUint8(o + i, str.charCodeAt(i));
    };
    w(0, "RIFF");
    dv.setUint32(4, 36 + n, true);
    w(8, "WAVE");
    w(12, "fmt ");
    dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true);
    dv.setUint16(22, 1, true);
    dv.setUint32(24, rate, true);
    dv.setUint32(28, rate, true);
    dv.setUint16(32, 1, true);
    dv.setUint16(34, 8, true);
    w(36, "data");
    dv.setUint32(40, n, true);
    new Uint8Array(buf, 44).fill(128);
    silentUrlCache = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
    return silentUrlCache;
  }
  function hold() {
    holds++;
    try {
      if (!silent) {
        silent = new Audio();
        silent.src = silentUrl();
        silent.loop = true;
        silent.volume = 0.02;
      }
      const p = silent.play();
      if (p && p.catch) p.catch(() => {
      });
    } catch (e) {
    }
    let done = false;
    return () => {
      if (done) return;
      done = true;
      holds = Math.max(0, holds - 1);
      if (!holds && silent) {
        try {
          silent.pause();
        } catch (e) {
        }
      }
    };
  }
  function refresh() {
    try {
      if (holds && silent && silent.paused) {
        const p = silent.play();
        if (p && p.catch) p.catch(() => {
        });
      }
    } catch (e) {
    }
  }
  function recordingSession({ title, onPause, onResume, onStop, onMark } = {}) {
    const release = hold();
    let ended = false;
    setMeta(L("\u062C\u0627\u0631\u064D \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629", "Recording lecture"), title || "APEX 27");
    setState("playing");
    setH("pause", () => {
      if (onPause) onPause();
    });
    setH("play", () => {
      if (onResume) onResume();
    });
    setH("stop", () => {
      if (onStop) onStop();
    });
    setH("nexttrack", onMark ? () => onMark() : null);
    return {
      setPaused(p) {
        if (ended) return;
        setState(p ? "paused" : "playing");
        setMeta(p ? L("\u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0645\u062A\u0648\u0642\u0641 \u0645\u0624\u0642\u062A\u0627\u064B", "Recording paused") : L("\u062C\u0627\u0631\u064D \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629", "Recording lecture"), title || "APEX 27");
      },
      refresh() {
        if (!ended) refresh();
      },
      end() {
        if (ended) return;
        ended = true;
        release();
        ["pause", "play", "stop", "nexttrack"].forEach((n) => setH(n, null));
        try {
          const s = ms();
          if (s) {
            s.metadata = null;
            s.playbackState = "none";
          }
        } catch (e) {
        }
      }
    };
  }
  function playbackSession(el, { title = "", artist = "APEX 27" } = {}) {
    const s = ms();
    let active = el, own = false, tickAt = 0;
    const els = /* @__PURE__ */ new Set();
    const pos = () => {
      try {
        if (s && s.setPositionState && isFinite(active.duration) && active.duration > 0) s.setPositionState({ duration: active.duration, playbackRate: active.playbackRate || 1, position: Math.min(Math.max(active.currentTime || 0, 0), active.duration) });
      } catch (e) {
      }
    };
    const claim = () => {
      own = true;
      setMeta(title, artist);
      setH("play", () => {
        const p = active.play();
        if (p && p.catch) p.catch(() => {
        });
      });
      setH("pause", () => active.pause());
      setH("stop", () => active.pause());
      setH("seekbackward", (d) => {
        active.currentTime = Math.max(0, (active.currentTime || 0) - (d && d.seekOffset || 10));
        pos();
      });
      setH("seekforward", (d) => {
        active.currentTime = Math.min(active.duration || 1e9, (active.currentTime || 0) + (d && d.seekOffset || 10));
        pos();
      });
      setH("seekto", (d) => {
        if (d && d.seekTime != null) active.currentTime = d.seekTime;
        pos();
      });
    };
    const onPlay = (e) => {
      active = e.target;
      claim();
      setState("playing");
      pos();
    };
    const onPause = (e) => {
      if (e.target === active) setState("paused");
    };
    const onTime = () => {
      const n = Date.now();
      if (n - tickAt > 1e3) {
        tickAt = n;
        pos();
      }
    };
    const follow = (x) => {
      if (!x || els.has(x)) return;
      els.add(x);
      x.addEventListener("play", onPlay);
      x.addEventListener("pause", onPause);
      x.addEventListener("timeupdate", onTime);
      x.addEventListener("ratechange", pos);
    };
    const unfollow = (x) => {
      els.delete(x);
      x.removeEventListener("play", onPlay);
      x.removeEventListener("pause", onPause);
      x.removeEventListener("timeupdate", onTime);
      x.removeEventListener("ratechange", pos);
    };
    follow(el);
    return {
      follow,
      unfollow,
      end() {
        [...els].forEach(unfollow);
        if (own) {
          ["play", "pause", "stop", "seekbackward", "seekforward", "seekto"].forEach((n) => setH(n, null));
          try {
            if (s) {
              s.metadata = null;
              s.playbackState = "none";
            }
          } catch (e) {
          }
        }
      }
    };
  }
};
__d["js/services/repo.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "listSubjects", { enumerable: true, get: () => listSubjects });
  Object.defineProperty(exports, "listSemesters", { enumerable: true, get: () => listSemesters });
  Object.defineProperty(exports, "saveBlob", { enumerable: true, get: () => saveBlob });
  Object.defineProperty(exports, "getBlob", { enumerable: true, get: () => getBlob });
  Object.defineProperty(exports, "blobUrl", { enumerable: true, get: () => blobUrl });
  Object.defineProperty(exports, "addSemester", { enumerable: true, get: () => addSemester });
  Object.defineProperty(exports, "addSubject", { enumerable: true, get: () => addSubject });
  Object.defineProperty(exports, "folderPath", { enumerable: true, get: () => folderPath });
  Object.defineProperty(exports, "descendantFolderIds", { enumerable: true, get: () => descendantFolderIds });
  Object.defineProperty(exports, "addDocumentFromFile", { enumerable: true, get: () => addDocumentFromFile });
  Object.defineProperty(exports, "deleteDocument", { enumerable: true, get: () => deleteDocument });
  Object.defineProperty(exports, "deleteFolder", { enumerable: true, get: () => deleteFolder });
  Object.defineProperty(exports, "deleteSubject", { enumerable: true, get: () => deleteSubject });
  Object.defineProperty(exports, "subjectCounts", { enumerable: true, get: () => subjectCounts });
  Object.defineProperty(exports, "moveDocument", { enumerable: true, get: () => moveDocument });
  Object.defineProperty(exports, "moveFolder", { enumerable: true, get: () => moveFolder });
  Object.defineProperty(exports, "touchDoc", { enumerable: true, get: () => touchDoc });
  Object.defineProperty(exports, "touchSubject", { enumerable: true, get: () => touchSubject });
  Object.defineProperty(exports, "setDocProgress", { enumerable: true, get: () => setDocProgress });
  const db = __r("js/database/db.js");
  const { kindFromFile, parseDocx, parsePptx } = __r("js/services/docparse.js");
  const { readFileAsText } = __r("js/services/utils.js");
  const listSubjects = async () => (await db.getAll("subjects")).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  const listSemesters = async () => (await db.getAll("semesters")).sort((a, b) => (a.order || 0) - (b.order || 0));
  async function saveBlob(blob, opts) {
    const rec = await db.put("blobs", { id: db.uid("blob"), blob, size: blob.size, type: blob.type, ...(opts == null ? void 0 : opts.private) ? { private: true } : {} }, { validate: false });
    return rec.id;
  }
  async function getBlob(id) {
    if (!id) return null;
    const r = await db.get("blobs", id);
    return r ? r.blob : null;
  }
  async function blobUrl(id) {
    const b = await getBlob(id);
    return b ? URL.createObjectURL(b) : null;
  }
  async function addSemester(name) {
    const all = await db.getAll("semesters");
    return db.create("semesters", { name, order: all.length }, "sem");
  }
  async function addSubject({ name, semesterId = null, coverFile = null }) {
    let coverBlobId = null;
    if (coverFile) coverBlobId = await saveBlob(coverFile);
    return db.create("subjects", { name, semesterId, coverBlobId, lastOpened: 0 }, "sub");
  }
  async function folderPath(folderId) {
    const out = [];
    let id = folderId;
    while (id) {
      const f = await db.get("folders", id);
      if (!f) break;
      out.unshift(f);
      id = f.parentId;
    }
    return out;
  }
  async function descendantFolderIds(folderId) {
    const all = await db.getAll("folders");
    const ids = /* @__PURE__ */ new Set([folderId]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const f of all) if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) {
        ids.add(f.id);
        grew = true;
      }
    }
    return ids;
  }
  async function addDocumentFromFile(file, { subjectId, folderId = null }) {
    let kind = kindFromFile(file.name, file.type);
    const LARGE_FILE_BYTES = 25 * 1024 * 1024;
    const isLarge = file.size > LARGE_FILE_BYTES;
    if (kind === "other" || /\.(ppt|doc|pps|ppsx|potx)$/i.test(file.name)) {
      const bytes = new Uint8Array(await file.slice(0, isLarge ? 65536 : file.size).arrayBuffer());
      if (bytes[0] === 80 && bytes[1] === 75) {
        const txt = new TextDecoder("latin1").decode(bytes);
        if (txt.includes("ppt/presentation.xml")) kind = "pptx";
        else if (txt.includes("word/document.xml")) kind = "docx";
      }
    }
    let textCache = "";
    let textStatus = "ok";
    let textChars = 0;
    try {
      if (isLarge && kind !== "txt") {
        textStatus = "deferred-large";
      } else if (kind === "txt") {
        const raw = await readFileAsText(isLarge ? file.slice(0, 12e5) : file);
        textChars = raw.length;
        textCache = raw.slice(0, 4e5);
        if (isLarge || raw.length > 4e5) textStatus = "truncated";
      } else if (kind === "docx") {
        const raw = (await parseDocx(await file.arrayBuffer())).text;
        textChars = raw.length;
        textCache = raw.slice(0, 4e5);
        if (raw.length > 4e5) textStatus = "truncated";
      } else if (kind === "pptx") {
        const raw = (await parsePptx(await file.arrayBuffer())).text;
        textChars = raw.length;
        textCache = raw.slice(0, 4e5);
        if (raw.length > 4e5) textStatus = "truncated";
      }
    } catch (e) {
      textStatus = "failed";
      console.warn("text extraction failed for", file.name, e);
    }
    const blobId = await saveBlob(file);
    return db.create("documents", {
      name: file.name.replace(/\.[^.]+$/, "") || file.name,
      fileName: file.name,
      kind,
      mime: file.type || "",
      size: file.size,
      subjectId: subjectId || null,
      folderId: folderId || null,
      blobId,
      favorite: 0,
      lastOpened: 0,
      progress: 0,
      textCache,
      textStatus,
      textChars
    }, "doc");
  }
  async function deleteDocument(id) {
    const d = await db.get("documents", id);
    if (!d) return;
    if (d.blobId) await db.remove("blobs", d.blobId);
    if (d.coverBlobId) await db.remove("blobs", d.coverBlobId);
    for (const t of await db.byIndex("tasks", "documentId", id)) await db.put("tasks", { ...t, documentId: null, documentName: d.name });
    for (const n of await db.byIndex("notes", "documentId", id)) await db.put("notes", { ...n, documentId: null });
    await db.remove("documents", id);
  }
  async function deleteFolder(id) {
    const ids = await descendantFolderIds(id);
    const docs = (await db.getAll("documents")).filter((d) => ids.has(d.folderId));
    for (const d of docs) await deleteDocument(d.id);
    await db.removeMany("folders", [...ids]);
  }
  async function deleteSubject(id) {
    const docs = await db.byIndex("documents", "subjectId", id);
    for (const d of docs) await deleteDocument(d.id);
    await db.removeMany("folders", (await db.byIndex("folders", "subjectId", id)).map((f) => f.id));
    for (const store of ["tasks", "sessions", "pomodoros", "notes", "questions", "exams"]) {
      for (const r of await db.byIndex(store, "subjectId", id)) await db.put(store, { ...r, subjectId: null }, { validate: false });
    }
    const s = await db.get("subjects", id);
    if (s == null ? void 0 : s.coverBlobId) await db.remove("blobs", s.coverBlobId);
    await db.remove("subjects", id);
  }
  async function subjectCounts(id) {
    const [docs, folders, tasks, notes] = await Promise.all(["documents", "folders", "tasks", "notes"].map((s) => db.byIndex(s, "subjectId", id)));
    return { docs: docs.length, folders: folders.length, tasks: tasks.length, notes: notes.length };
  }
  async function moveDocument(id, { subjectId, folderId }) {
    return db.update("documents", id, { subjectId, folderId: folderId || null });
  }
  async function moveFolder(id, { subjectId, parentId }) {
    if (parentId) {
      const ids2 = await descendantFolderIds(id);
      if (ids2.has(parentId)) throw new Error("Cannot move a folder into itself");
    }
    const ids = await descendantFolderIds(id);
    await db.update("folders", id, { subjectId, parentId: parentId || null });
    if (subjectId) {
      for (const fid of ids) if (fid !== id) await db.update("folders", fid, { subjectId });
      for (const d of (await db.getAll("documents")).filter((d2) => ids.has(d2.folderId))) await db.update("documents", d.id, { subjectId });
    }
  }
  async function touchDoc(id) {
    const d = await db.get("documents", id);
    if (!d) return;
    await db.put("documents", { ...d, lastOpened: Date.now() });
    if (d.subjectId) {
      const s = await db.get("subjects", d.subjectId);
      if (s) await db.put("subjects", { ...s, lastOpened: Date.now() });
    }
  }
  async function touchSubject(id) {
    const s = await db.get("subjects", id);
    if (s) await db.put("subjects", { ...s, lastOpened: Date.now() });
  }
  async function setDocProgress(id, pct) {
    const d = await db.get("documents", id);
    if (d) await db.put("documents", { ...d, progress: Math.max(0, Math.min(100, Math.round(pct))) }); // v5.390: reading progress must not bump library order
  }
};
__d["js/services/planner-logic.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "REPEATS", { enumerable: true, get: () => REPEATS });
  Object.defineProperty(exports, "occursOn", { enumerable: true, get: () => occursOn });
  Object.defineProperty(exports, "tasksOnDate", { enumerable: true, get: () => tasksOnDate });
  Object.defineProperty(exports, "toggleDone", { enumerable: true, get: () => toggleDone });
  Object.defineProperty(exports, "monthGrid", { enumerable: true, get: () => monthGrid });
  Object.defineProperty(exports, "durationFrom", { enumerable: true, get: () => durationFrom });
  Object.defineProperty(exports, "endFrom", { enumerable: true, get: () => endFrom });
  Object.defineProperty(exports, "isOverdue", { enumerable: true, get: () => isOverdue });
  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const REPEATS = ["none", "daily", "weekly", "monthly"];
  function occursOn(t, date) {
    if (t.date === date) return true;
    if (!t.repeat || t.repeat === "none") return false;
    if (date < t.date) return false;
    if (t.repeatUntil && date > t.repeatUntil) return false;
    const a = parse(t.date), b = parse(date);
    if (t.repeat === "daily") return true;
    if (t.repeat === "weekly") return Math.round((b - a) / 864e5) % 7 === 0;
    if (t.repeat === "monthly") return a.getDate() === b.getDate();
    return false;
  }
  function tasksOnDate(tasks, date) {
    return tasks.filter((t) => occursOn(t, date)).map((t) => ({
      ...t,
      occDate: date,
      done: t.repeat && t.repeat !== "none" ? (t.doneDates || []).includes(date) : !!t.done
    })).sort((a, b) => (a.start || "99:99").localeCompare(b.start || "99:99"));
  }
  function toggleDone(t, date) {
    if (t.repeat && t.repeat !== "none") {
      const s = new Set(t.doneDates || []);
      s.has(date) ? s.delete(date) : s.add(date);
      return { ...t, doneDates: [...s] };
    }
    return { ...t, done: !t.done, completedAt: !t.done ? Date.now() : null };
  }
  function monthGrid(year, month, weekStart = 6) {
    const first = new Date(year, month, 1);
    const lead = (first.getDay() - weekStart + 7) % 7;
    const start = new Date(year, month, 1 - lead);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push({ date: fmt(d), day: d.getDate(), inMonth: d.getMonth() === month });
    }
    return cells;
  }
  function durationFrom(start, end) {
    if (!start || !end) return null;
    const [a, b] = start.split(":").map(Number), [c, d] = end.split(":").map(Number);
    const m = c * 60 + d - (a * 60 + b);
    return m > 0 ? m : null;
  }
  function endFrom(start, minutes) {
    if (!start || !minutes) return "";
    const [a, b] = start.split(":").map(Number);
    const t = a * 60 + b + Number(minutes);
    return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
  }
  const isOverdue = (t, today) => !t.done && !(t.repeat && t.repeat !== "none") && (t.deadline || t.date) < today;
};
__d["js/services/exam-logic.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "QTYPES", { enumerable: true, get: () => QTYPES });
  Object.defineProperty(exports, "DIFFS", { enumerable: true, get: () => DIFFS });
  Object.defineProperty(exports, "norm", { enumerable: true, get: () => norm });
  Object.defineProperty(exports, "answerMatch", { enumerable: true, get: () => answerMatch });
  Object.defineProperty(exports, "blanksOf", { enumerable: true, get: () => blanksOf });
  Object.defineProperty(exports, "blankPrompt", { enumerable: true, get: () => blankPrompt });
  Object.defineProperty(exports, "grade", { enumerable: true, get: () => grade });
  Object.defineProperty(exports, "pickQuestions", { enumerable: true, get: () => pickQuestions });
  Object.defineProperty(exports, "scoreAttempt", { enumerable: true, get: () => scoreAttempt });
  Object.defineProperty(exports, "documented", { enumerable: true, get: () => documented });
  Object.defineProperty(exports, "createSession", { enumerable: true, get: () => createSession });
  Object.defineProperty(exports, "serializeSession", { enumerable: true, get: () => serializeSession });
  Object.defineProperty(exports, "restoreSession", { enumerable: true, get: () => restoreSession });
  Object.defineProperty(exports, "sessionLeftMs", { enumerable: true, get: () => sessionLeftMs });
  Object.defineProperty(exports, "beginSubmit", { enumerable: true, get: () => beginSubmit });
  Object.defineProperty(exports, "cancelSubmit", { enumerable: true, get: () => cancelSubmit });
  Object.defineProperty(exports, "completeSubmit", { enumerable: true, get: () => completeSubmit });
  const QTYPES = ["mcq", "tf", "short", "blank"];
  const DIFFS = ["easy", "medium", "hard"];
  function norm(s) {
    let out = String(s != null ? s : "").normalize("NFKC").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/ؤ/g, "\u0648").replace(/ئ/g, "\u064A").replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 1632)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 1776)).replace(/\u066B/g, ".").replace(/(\d)\u066C(?=\d)/g, "$1").replace(/\u066A/g, "%").replace(/(\d),(?=\d{3}(?!\d))/g, "$1").replace(/(\d)\.(?=\d)/g, "$1").replace(/[.,;:!?؟،؛"'()\[\]{}]/g, " ").replace(/\u0001/g, ".").replace(/\s+/g, " ").trim();
    const KEEP = { "\u0627\u0644\u0644\u0647": 1, "\u0627\u0644\u0630\u064A": 1, "\u0627\u0644\u062A\u064A": 1, "\u0627\u0644\u0627\u0646": 1, "\u0627\u0644\u0644\u0630\u0627\u0646": 1, "\u0627\u0644\u0644\u062A\u0627\u0646": 1, "\u0627\u0644\u0630\u064A\u0646": 1 };
    out = out.split(" ").map((t) => {
      if (KEEP[t]) return t;
      if (t.startsWith("\u0648\u0627\u0644") && t.length >= 6) return t.slice(3);
      if (t.startsWith("\u0627\u0644") && t.length >= 5) return t.slice(2);
      return t;
    }).join(" ");
    return out;
  }
  function answerVariants(v) {
    const raw = String(v != null ? v : "");
    const a = norm(raw);
    const b = norm(raw.replace(/ؤ/g, "\u0621").replace(/ئ/g, "\u0621"));
    return a === b ? [a] : [a, b];
  }
  function answerMatch(given, accepted) {
    const gv = answerVariants(given);
    if (!gv[0] && !gv[1]) return false;
    return (accepted || []).some((acc) => {
      const av = answerVariants(acc);
      return gv.some((g) => g && av.includes(g));
    });
  }
  function blanksOf(text) {
    const out = [];
    const re = /\[\[([\s\S]*?)\]\]/g;
    let m;
    while (m = re.exec(text || "")) out.push(m[1].split("|").map((x) => x.trim()));
    return out;
  }
  const blankPrompt = (text) => String(text || "").replace(/\[\[[\s\S]*?\]\]/g, "_____");
  function tfValue(v) {
    if (v === true || v === false) return v;
    if (typeof v === "string") {
      const t = norm(v);
      if (["true", "\u0635\u062D", "\u0635\u062D\u064A\u062D", "\u0635\u0648\u0627\u0628", "\u0646\u0639\u0645", "yes"].includes(t)) return true;
      if (["false", "\u062E\u0637\u0627", "\u062E\u0627\u0637\u064A", "\u063A\u0644\u0637", "\u0644\u0627", "no"].includes(t)) return false;
    }
    return null;
  }
  function grade(q, answer) {
    if (q.type === "mcq") {
      const nOpts = Array.isArray(q.options) ? q.options.length : 0;
      const given = typeof answer === "number" && Number.isInteger(answer) ? answer : typeof answer === "string" && /^-?\d+$/.test(answer.trim()) ? parseInt(answer, 10) : null;
      const want = typeof q.correct === "number" && Number.isInteger(q.correct) ? q.correct : null;
      const ok = given != null && want != null && given === want && want >= 0 && (nOpts === 0 || want < nOpts) && given >= 0 && (nOpts === 0 || given < nOpts);
      return { correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    if (q.type === "tf") {
      const want = tfValue(q.correct != null ? q.correct : q.answer);
      const got = tfValue(answer);
      const ok = want != null && got != null && got === want;
      return { correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    if (q.type === "short") {
      const accepted = (q.answers || [q.answer]).filter(Boolean);
      const ok = answerMatch(answer, accepted);
      return { correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    if (q.type === "blank") {
      const bl = blanksOf(q.text);
      const given = Array.isArray(answer) ? answer : [answer];
      let pts = 0;
      bl.forEach((alts, i) => {
        if (answerMatch(given[i], alts)) pts++;
      });
      return { correct: bl.length > 0 && pts === bl.length, points: bl.length ? pts / bl.length : 0, max: 1 };
    }
    return { correct: null, points: 0, max: 1 };
  }
  function pickQuestions(bank, { count, difficulty, subjectId, rnd = Math.random } = {}) {
    let pool = bank.filter((q) => (!subjectId || q.subjectId === subjectId) && (!difficulty || difficulty === "any" || q.difficulty === difficulty));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return count ? pool.slice(0, count) : pool;
  }
  function scoreAttempt(questions, answers) {
    let score = 0;
    const detail = questions.map((q) => {
      var _a;
      const g = grade(q, answers[q.id]);
      score += g.points;
      return { qid: q.id, answer: (_a = answers[q.id]) != null ? _a : null, ...g };
    });
    return { score: Math.round(score * 100) / 100, total: questions.length, detail };
  }
  function documented(q) {
    if (!q) return false;
    if (String(q.explanation || "").trim()) return true;
    if (q.sourceDocId) return true;
    if (q.source && (q.source.lesson || q.source.pages || q.source.docId)) return true;
    if (String(q.explainAr || "").trim() || String(q.explainEn || "").trim()) return true;
    return false;
  }
  function createSession({ examId, qs, minutes, now }) {
    const startedAt = now;
    return {
      v: 1,
      examId,
      qids: qs.map((q) => q.id),
      orders: qs.map((q) => Array.isArray(q._order) ? q._order.slice() : null),
      answers: {},
      flags: [],
      idx: 0,
      startedAt,
      endAt: minutes > 0 ? startedAt + minutes * 6e4 : null,
      submitting: false,
      done: false
    };
  }
  function serializeSession(s) {
    return JSON.stringify(s);
  }
  function restoreSession(json, now) {
    let s = null;
    try {
      s = JSON.parse(json);
    } catch (e) {
      return { state: null, expired: false };
    }
    if (!s || s.v !== 1 || !Array.isArray(s.qids) || s.done) return { state: null, expired: false };
    s.submitting = false;
    return { state: s, expired: s.endAt != null && now >= s.endAt };
  }
  function sessionLeftMs(s, now) {
    return s && s.endAt != null ? Math.max(0, s.endAt - now) : null;
  }
  function beginSubmit(s) {
    if (!s || s.done || s.submitting) return false;
    s.submitting = true;
    return true;
  }
  function cancelSubmit(s) {
    if (s && !s.done) s.submitting = false;
  }
  function completeSubmit(s) {
    if (s) {
      s.done = true;
      s.submitting = false;
    }
  }
};
__d["js/features/today/today.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const core = __r("js/services/academic-core.js");
  const agent = __r("js/services/agent.js");
  const db = __r("js/database/db.js");
  const { h, ymd } = __r("js/services/utils.js");
  const { getLang } = __r("js/services/i18n.js");
  const { pageHead, toast } = __r("js/components/ui.js");
  const { tasksOnDate, toggleDone } = __r("js/services/planner-logic.js");
  const { go } = __r("js/router.js");
  const L = (a, e) => getLang() === "ar" ? a : e;
  const btn = (txt, fn, cls) => h("button", { class: "btn" + (cls ? " " + cls : ""), type: "button", onclick: fn }, txt);
  const fmtT = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };
  let TAB = "today";
  async function render(root) {
    root.textContent = "";
    const body = h("div", null);
    if (window.APEX_HUB_TAB) {
      TAB = window.APEX_HUB_TAB;
      window.APEX_HUB_TAB = null;
    }
    const TABS = [["today", L("\u0627\u0644\u064A\u0648\u0645", "Today")], ["plan", L("\u0627\u0644\u062E\u0637\u0629", "Plan")], ["exams", L("\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A", "Exams")], ["lecture", L("\u0627\u0633\u0623\u0644 \u0645\u062D\u0627\u0636\u0631\u062A\u064A", "Ask my lecture")]];
    const bar = h("div", { class: "row wrap mb", role: "tablist" });
    const draw = async () => {
      bar.textContent = "";
      TABS.forEach(([k, l]) => bar.append(h("button", { class: "btn" + (TAB === k ? "" : " ghost"), type: "button", role: "tab", "aria-selected": String(TAB === k), onclick: () => {
        TAB = k;
        draw();
      } }, l)));
      bar.append(h("button", { class: "btn ghost", type: "button", onclick: () => go("brain") }, L("\u0627\u0644\u062E\u0631\u064A\u0637\u0629 \u0627\u0644\u0645\u0639\u0631\u0641\u064A\u0629", "Knowledge map")));
      body.textContent = "";
      try {
        await { today: tToday, plan: tPlan, exams: tExams, lecture: tLecture }[TAB](body);
      } catch (e) {
        console.error(e);
        body.append(h("p", { class: "muted" }, L("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0647\u0630\u0627 \u0627\u0644\u0642\u0633\u0645.", "Could not load this section.")));
      }
    };
    root.append(pageHead(L("\u0645\u0631\u0643\u0632 \u0627\u0644\u062F\u0631\u0627\u0633\u0629", "Study hub"), L("\u0645\u0647\u0627\u0645\u0643 \u0648\u062E\u0637\u062A\u0643 \u0648\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A\u0643 \u0648\u0645\u062D\u0627\u0636\u0631\u0627\u062A\u0643 \u0641\u064A \u0645\u0643\u0627\u0646 \u0648\u0627\u062D\u062F", "Tasks, plan, exams and lectures in one place")), bar, body);
    draw();
  }
  async function tToday(root) {
    const today = ymd(/* @__PURE__ */ new Date());
    const [tasksAll, b, r, board] = await Promise.all([db.getAll("tasks"), core.briefing(), core.readiness(), agent.countdownBoard({ prompt: true })]);
    const tasks = tasksOnDate(tasksAll, today).sort((a, c) => (a.start || "99").localeCompare(c.start || "99"));
    const list = h("div", null);
    const drawTasks = () => {
      list.textContent = "";
      if (!tasks.length) list.append(h("p", { class: "muted" }, L("\u0644\u0627 \u0645\u0647\u0627\u0645 \u0644\u0644\u064A\u0648\u0645.", "No tasks today.")));
      tasks.forEach((t) => list.append(h("label", { class: "row field" }, h("input", { type: "checkbox", checked: !!t.done, onchange: async (e) => {
        const orig = tasksAll.find((x) => x.id === t.id);
        if (!orig) return;
        const nt = toggleDone(orig, today);
        await db.put("tasks", nt);
        t.done = e.target.checked;
        Object.assign(orig, nt);
      } }), h("span", null, (t.start ? t.start + "  " : "") + (t.title || "")))));
    };
    drawTasks();
    const consent = (() => {
      let on = true;
      try {
        on = localStorage.getItem("apex_ai_ctx") !== "0";
      } catch (e) {
      }
      return h(
        "label",
        { class: "row small" },
        h("input", { type: "checkbox", checked: on, onchange: (e) => {
          try {
            localStorage.setItem("apex_ai_ctx", e.target.checked ? "1" : "0");
          } catch (x) {
          }
          toast(L("\u062A\u0645 \u0627\u0644\u062D\u0641\u0638", "Saved"), "ok");
        } }),
        L("\u0627\u0633\u0645\u062D \u0644\u0644\u062F\u0643\u062A\u0648\u0631 \u0627\u0644\u0630\u0643\u064A \u0628\u0645\u0639\u0631\u0641\u0629 \u0648\u0636\u0639\u064A \u0627\u0644\u062F\u0631\u0627\u0633\u064A (\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A\u060C \u0627\u0644\u0645\u0647\u0627\u0645\u060C \u0648\u0642\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u0629\u060C \u0646\u0642\u0627\u0637 \u0627\u0644\u0636\u0639\u0641) \u0644\u064A\u062E\u0637\u0637 \u0648\u064A\u0630\u0643\u0651\u0631\u0646\u064A. \u062A\u064F\u0631\u0633\u0644 \u0647\u0630\u0647 \u0627\u0644\u0645\u0644\u062E\u0635\u0627\u062A \u0644\u0645\u0632\u0648\u0651\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0645\u0639 \u0623\u0633\u0626\u0644\u062A\u064A.", "Let the AI Doctor see my study situation (exam dates, tasks, study time, weak topics) so it can plan and remind me. These summaries are sent to the AI provider with my questions.")
      );
    })();
    const decisiveToday = h("div", { id: "decisive-today" });
    if (window.ApexDecisive) window.ApexDecisive.mount("today", decisiveToday);
    root.append(
      decisiveToday,
      board ? h("div", { class: "mb" }, board) : "",
      h("div", { class: "card mb" }, h("h3", null, L("\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A", "Cards")), h("p", null, L("\u0645\u0633\u062A\u062D\u0642\u0629 \u0627\u0644\u0622\u0646: ", "Due now: ") + b.dueCards), h("div", { class: "row wrap" }, btn(L("\u0627\u0628\u062F\u0623 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629", "Start review"), () => go("flashcards/review/all")), btn(L("\u0644\u0639\u0628\u0629 APEX RUN", "APEX RUN"), () => {
        if (window.apexRunOpen) window.apexRunOpen();
      }, "ghost"))),
      h("div", { class: "card mb" }, h("h3", null, L("\u0645\u0647\u0627\u0645 \u0627\u0644\u064A\u0648\u0645", "Today's tasks")), list, b.overdueTasks ? h("p", { class: "small" }, L("\u0645\u0647\u0627\u0645 \u0645\u062A\u0623\u062E\u0631\u0629: ", "Overdue: ") + b.overdueTasks) : ""),
      h(
        "div",
        { class: "card mb" },
        h("h3", null, L("\u0646\u0642\u0627\u0637 \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629", "Needs revision")),
        b.focus.length ? h("ul", null, ...b.focus.map((x) => h("li", null, h("a", { href: "#/brain" }, x.name)))) : h("p", { class: "muted" }, L("\u0644\u0627 \u0634\u064A\u0621 \u062D\u0633\u0628 \u0627\u0644\u0623\u062F\u0644\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629.", "Nothing on current evidence.")),
        h("p", { class: "small muted" }, r.score == null ? L("\u0627\u0644\u062C\u0627\u0647\u0632\u064A\u0629: \u0623\u062F\u0644\u0629 \u063A\u064A\u0631 \u0643\u0627\u0641\u064A\u0629 \u0628\u0639\u062F.", "Readiness: not enough evidence yet.") : L(`\u062C\u0627\u0647\u0632\u064A\u0629 \u062A\u0642\u062F\u064A\u0631\u064A\u0629 ${r.score}% (\u0627\u0644\u0645\u062F\u0649 ${r.lo}\u2013${r.hi}%). \u062A\u0642\u062F\u064A\u0631 \u0648\u0644\u064A\u0633 \u0636\u0645\u0627\u0646\u0627\u064B.`, `Estimated readiness ${r.score}% (range ${r.lo}\u2013${r.hi}%). An estimate, not a guarantee.`))
      ),
      h("div", { class: "card" }, consent)
    );
  }
  async function tPlan(root) {
    let win = { from: "16:00", to: "21:00" };
    try {
      win = Object.assign(win, JSON.parse(localStorage.getItem("apex_plan_win") || "{}"));
    } catch (e) {
    }
    const from = h("input", { type: "time", value: win.from });
    const to = h("input", { type: "time", value: win.to });
    const out = h("div", null);
    let applied = null;
    root.append(h(
      "div",
      { class: "card" },
      h("p", { class: "small muted" }, L("\u064A\u0628\u0646\u064A \u062C\u062F\u0648\u0644\u0627\u064B \u0644\u0644\u0623\u0633\u0628\u0648\u0639 \u0645\u0646 \u0646\u0642\u0627\u0637 \u0636\u0639\u0641\u0643 \u0627\u0644\u0645\u0642\u0627\u0633\u0629 \u0648\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A\u0643 \u0648\u0628\u062F\u0648\u0646 \u062A\u0639\u0627\u0631\u0636 \u0645\u0639 \u0645\u0647\u0627\u0645\u0643. \u0644\u0627 \u064A\u062D\u0630\u0641 \u0634\u064A\u0626\u0627\u064B\u060C \u0648\u062A\u0631\u0627\u062C\u0639 \u0628\u0646\u0642\u0631\u0629.", "Builds a week plan from your measured weak topics and exam dates, avoiding clashes with your tasks. It never deletes anything; undo in one tap.")),
      h("div", { class: "row wrap" }, h("label", null, L("\u0645\u0646 ", "From "), from), h("label", null, L("\u0625\u0644\u0649 ", "To "), to), btn(L("\u0648\u0644\u0651\u062F \u062E\u0637\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639", "Generate week plan"), async () => {
        try {
          localStorage.setItem("apex_plan_win", JSON.stringify({ from: from.value, to: to.value }));
        } catch (e) {
        }
        out.textContent = "";
        applied = null;
        const plan = await agent.planWeek({ from: from.value || "16:00", to: to.value || "21:00" });
        if (!plan.length) {
          out.append(h("p", { class: "muted" }, L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0648\u0627\u0636\u064A\u0639 \u0643\u0627\u0641\u064A\u0629 \u0644\u0644\u062A\u062E\u0637\u064A\u0637 \u0628\u0639\u062F: \u0623\u0636\u0641 \u0645\u0644\u0641\u0627\u062A \u0623\u0648 \u0631\u0627\u062C\u0639 \u0628\u0637\u0627\u0642\u0627\u062A \u0623\u0648 \u0633\u062C\u0651\u0644 \u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A.", "Not enough topics to plan yet: add files, review cards, or record exam dates.")));
          return;
        }
        const by = {};
        plan.forEach((p) => {
          (by[p.date] = by[p.date] || []).push(p);
        });
        const msg = h("div", { class: "small" });
        const ok = btn(L("\u0627\u0639\u062A\u0645\u062F \u0627\u0644\u062E\u0637\u0629", "Apply plan"), async () => {
          ok.disabled = true;
          applied = await agent.applyActions(plan, "plan");
          msg.textContent = L(`\u0623\u064F\u0636\u064A\u0641\u062A ${applied.taskIds.length} \u0645\u0647\u0645\u0629 \u0625\u0644\u0649 \u0627\u0644\u0645\u062E\u0637\u0637.`, `${applied.taskIds.length} tasks added to the planner.`);
          ok.hidden = true;
          undo.hidden = false;
        });
        const undo = btn(L("\u062A\u0631\u0627\u062C\u0639 \u0639\u0646 \u0627\u0644\u062E\u0637\u0629", "Undo plan"), async () => {
          if (applied) await agent.undoBatch(applied);
          msg.textContent = L("\u062A\u0645 \u0627\u0644\u062A\u0631\u0627\u062C\u0639.", "Undone.");
          undo.hidden = true;
        }, "ghost");
        undo.hidden = true;
        out.append(...Object.keys(by).map((d) => h("div", { class: "card mt-s" }, h("b", null, d), h("ul", { class: "small" }, ...by[d].map((p) => h("li", null, `${p.start}\u2013${p.end} \xB7 ${p.title}  (${p.why})`))))), h("div", { class: "row wrap mt-s" }, ok, undo), msg);
      }))
    ), out);
  }
  async function tExams(root) {
    const subjects = await db.getAll("subjects");
    const list = h("div", null);
    const boardBox = h("div", { class: "mb" });
    const drawList = async () => {
      list.textContent = "";
      const a = await agent.exams();
      if (!a.length) list.append(h("p", { class: "muted" }, L("\u0644\u0627 \u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0645\u0633\u062C\u0651\u0644\u0629.", "No exam dates recorded.")));
      a.forEach((e) => {
        const d = agent.daysLeft(e.date);
        list.append(h("div", { class: "row field" }, h("span", { class: "grow" }, `${e.name} \xB7 ${e.date}${e.time ? " " + e.time : ""} \xB7 ` + (d < 0 ? L("\u0627\u0646\u062A\u0647\u0649", "past") : `${d} ${L("\u064A\u0648\u0645", "days")}`)), btn(L("\u062D\u0630\u0641", "Delete"), async () => {
          await agent.removeExam(e.id);
          drawList();
        }, "ghost")));
      });
      boardBox.textContent = "";
      const bd = await agent.countdownBoard();
      if (bd) boardBox.append(bd);
    };
    const name = h("input", { type: "text", placeholder: L("\u0627\u0633\u0645 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)", "Exam name (optional)") });
    const date = h("input", { type: "date" });
    const time = h("input", { type: "time", value: "08:00", "aria-label": L("\u0648\u0642\u062A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646", "Exam time") });
    const sub = h("select", null, h("option", { value: "" }, L("\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0627\u062F\u0629\u2026", "Choose subject\u2026")), ...subjects.map((s) => h("option", { value: s.id }, s.name)));
    root.append(boardBox, h("div", { class: "card mb" }, h("div", { class: "row wrap" }, name, sub, date, time, btn(L("\u0625\u0636\u0627\u0641\u0629", "Add"), async () => {
      const sname = (subjects.find((x) => x.id === sub.value) || {}).name || "";
      const nm = name.value.trim() || (sname ? L("\u0627\u0645\u062A\u062D\u0627\u0646 ", "Exam: ") + sname : "");
      if (!nm || !date.value) {
        toast(L("\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0627\u062F\u0629 (\u0623\u0648 \u0627\u0643\u062A\u0628 \u0627\u0633\u0645\u0627\u064B) \u0648\u062D\u062F\u0651\u062F \u0627\u0644\u062A\u0627\u0631\u064A\u062E", "Choose a subject (or type a name) and a date"), "err");
        return;
      }
      await agent.addExam({ name: nm, date: date.value, time: time.value, subjectId: sub.value || null });
      name.value = "";
      drawList();
    }))), h("div", { class: "card" }, list));
    drawList();
  }
  async function tLecture(root) {
    const q = h("input", { type: "text", placeholder: L("\u0645\u0627\u0630\u0627 \u0642\u0627\u0644 \u0627\u0644\u0645\u062D\u0627\u0636\u0631 \u0639\u0646 \u2026\u061F", "What did the lecturer say about \u2026?"), style: { flex: "1" } });
    const out = h("div", null);
    const run = async () => {
      out.textContent = "";
      const res = await agent.askLecture(q.value);
      if (!res.length) {
        out.append(h("p", { class: "muted" }, L("\u0644\u0627 \u0646\u062A\u0627\u0626\u062C \u0641\u064A \u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0645\u0641\u0631\u0651\u063A\u0629. \u0641\u0631\u0651\u063A \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0623\u0648\u0644\u0627\u064B \u0645\u0646 \u0634\u0627\u0634\u0629 \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629.", "No matches in transcribed lectures. Transcribe recordings first in the lecture screen.")));
        return;
      }
      out.append(h("p", { class: "small muted" }, L("\u0627\u0644\u062A\u0648\u0642\u064A\u062A\u0627\u062A \u062A\u0642\u0631\u064A\u0628\u064A\u0629 \u0643\u0645\u0627 \u062E\u064F\u0632\u0651\u0646\u062A \u0639\u0646\u062F \u0627\u0644\u062A\u0641\u0631\u064A\u063A.", "Timestamps are approximate, as stored at transcription.")), ...res.map((x) => h("div", { class: "card mt-s" }, h("div", { class: "small muted" }, `${x.lecture && x.lecture.name || x.rec.name} \xB7 \u2248 ${fmtT(x.start)}`), h("div", null, x.text), x.ctx ? h("div", { class: "small muted" }, "\u2026 " + x.ctx) : "", x.rec.lectureId ? btn(L("\u0641\u062A\u062D \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629", "Open lecture"), () => go(`lectures/${x.rec.lectureId}`), "ghost") : "")));
    };
    q.addEventListener("keydown", (e) => {
      if (e.key === "Enter") run();
    });
    root.append(h("div", { class: "card mb" }, h("div", { class: "row wrap" }, q, btn(L("\u0627\u0628\u062D\u062B", "Search"), run))), out);
  }
};
__d["js/features/brain/brain.js"] = function(exports) {
  "use strict";
  Object.defineProperty(exports, "render", { enumerable: true, get: () => render });
  const core = __r("js/services/academic-core.js");
  const db = __r("js/database/db.js");
  const { h } = __r("js/services/utils.js");
  const { getLang } = __r("js/services/i18n.js");
  const { pageHead, emptyState, modal, toast } = __r("js/components/ui.js");
  const L = (a, e) => getLang() === "ar" ? a : e;
  const NAME = { not_studied: ["\u0644\u0645 \u064A\u064F\u062F\u0631\u0633", "Not studied"], introduced: ["\u062A\u0639\u0631\u064A\u0641", "Introduced"], learning: ["\u0642\u064A\u062F \u0627\u0644\u062A\u0639\u0644\u0645", "Learning"], developing: ["\u064A\u062A\u0637\u0648\u0631", "Developing"], proficient: ["\u0645\u062A\u0645\u0643\u0651\u0646", "Proficient"], mastered: ["\u0645\u062A\u0642\u0646", "Mastered"], needs_revision: ["\u064A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629", "Needs revision"] };
  const CHIP = { not_studied: "", introduced: "", learning: "warn", developing: "warn", proficient: "ok", mastered: "ok", needs_revision: "err" };
  const CONF = { low: ["\u062B\u0642\u0629 \u0645\u0646\u062E\u0641\u0636\u0629 (\u0623\u062F\u0644\u0629 \u0642\u0644\u064A\u0644\u0629)", "Low confidence (little evidence)"], mid: ["\u062B\u0642\u0629 \u0645\u062A\u0648\u0633\u0637\u0629", "Medium confidence"], high: ["\u062B\u0642\u0629 \u062C\u064A\u062F\u0629", "Good confidence"] };
  async function render(root) {
    var _a;
    const body = h("div");
    let q = "", fs = "", fst = "";
    root.append(pageHead(L("\u0627\u0644\u062E\u0631\u064A\u0637\u0629 \u0627\u0644\u0645\u0639\u0631\u0641\u064A\u0629", "Knowledge Map"), L("\u0643\u0644 \u0645\u0648\u0636\u0648\u0639 \u0645\u0631\u062A\u0628\u0637 \u0628\u0645\u0635\u0627\u062F\u0631\u0647 \u0648\u0623\u062F\u0644\u0629 \u0625\u062A\u0642\u0627\u0646\u0647 \u0627\u0644\u0641\u0639\u0644\u064A\u0629 (\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0623\u0633\u0626\u0644\u0629)\u060C \u0644\u0627 \u0628\u0648\u0642\u062A \u0627\u0644\u0642\u0631\u0627\u0621\u0629", "Every topic linked to its sources and real mastery evidence, not reading time")), body);
    const [m, br, cards, questions, stats, tasks] = await Promise.all([core.model(), core.briefing(), db.getAll("cards"), db.getAll("questions"), db.getAll("stats"), db.getAll("tasks")]);
    const proposals = stats.filter((r) => String(r.key).startsWith("source-link-proposal:")).map((r) => r.value).filter(Boolean);
    const analytics = (_a = window.ApexStudio) == null ? void 0 : _a.analyzeLearning({ topics: m.topics, cards, questions, proposals, tasks, dailyMinutes: 90 });
    let savedPlanIds = [];
    const state = (s) => L(NAME[s][0], NAME[s][1]);
    function draw() {
      body.textContent = "";
      const counts = {};
      m.topics.forEach((t) => {
        counts[t.mastery.state] = (counts[t.mastery.state] || 0) + 1;
      });
      body.append(h(
        "div",
        { class: "card mb", id: "brain-brief" },
        h("div", { class: "card-title" }, L("\u0645\u0648\u062C\u0632 \u0627\u0644\u064A\u0648\u0645", "Today's briefing")),
        h(
          "div",
          { class: "row wrap", style: { gap: "10px" } },
          h("span", { class: "chip" + (br.dueCards ? " warn" : "") }, L(`\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0633\u062A\u062D\u0642\u0629: ${br.dueCards}`, `Cards due: ${br.dueCards}`)),
          h("span", { class: "chip" + (br.overdueTasks ? " err" : "") }, L(`\u0645\u0647\u0627\u0645 \u0645\u062A\u0623\u062E\u0631\u0629: ${br.overdueTasks}`, `Overdue tasks: ${br.overdueTasks}`)),
          ...core.STATES.filter((s) => counts[s]).map((s) => h("span", { class: "chip " + CHIP[s] }, `${state(s)}: ${counts[s]}`))
        ),
        br.focus.length ? h("div", { class: "mt-s" }, h("b", null, L("\u0631\u0643\u0651\u0632 \u0627\u0644\u064A\u0648\u0645 \u0639\u0644\u0649:", "Focus today on:")), h("ol", { style: { margin: "6px 0 0", paddingInlineStart: "20px" } }, ...br.focus.map((t) => h("li", null, t.name, " ", h("span", { class: "small muted" }, L(`(\u062F\u0642\u0629 \u062D\u062F\u064A\u062B\u0629 ${Math.round(t.mastery.acc * 100)}%)`, `(recent accuracy ${Math.round(t.mastery.acc * 100)}%)`)))))) : h("p", { class: "small muted" }, L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0648\u0627\u0636\u064A\u0639 \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629 \u062D\u0633\u0628 \u0627\u0644\u0623\u062F\u0644\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629.", "No topic needs revision according to current evidence."))
      ));
      const inp = h("input", { type: "search", placeholder: L("\u0627\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u0648\u0627\u0636\u064A\u0639\u2026", "Search topics\u2026"), value: q, "aria-label": L("\u0628\u062D\u062B", "Search"), oninput: (e) => {
        q = e.target.value;
        list();
      } });
      const sSel = h("select", { "aria-label": L("\u0627\u0644\u0645\u0627\u062F\u0629", "Subject"), onchange: (e) => {
        fs = e.target.value;
        list();
      } }, h("option", { value: "" }, L("\u0643\u0644 \u0627\u0644\u0645\u0648\u0627\u062F", "All subjects")), ...m.subjects.map((s) => h("option", { value: s.id }, s.name)));
      const stSel = h("select", { "aria-label": L("\u0627\u0644\u062D\u0627\u0644\u0629", "State"), onchange: (e) => {
        fst = e.target.value;
        list();
      } }, h("option", { value: "" }, L("\u0643\u0644 \u0627\u0644\u062D\u0627\u0644\u0627\u062A", "All states")), ...core.STATES.map((s) => h("option", { value: s }, state(s))));
      if (analytics) {
        const planRows = analytics.weeklyPlan.map((day) => h(
          "div",
          { class: "small", dir: "auto" },
          h("b", null, day.date + " \xB7 " + day.minutes + L("\u062F", "m") + ": "),
          day.sessions.length ? day.sessions.map((x) => x.title + " (" + x.minutes + L("\u062F", "m") + ")").join(" \xB7 ") : L("\u0644\u0627 \u062C\u0644\u0633\u0627\u062A", "No sessions")
        ));
        const causeLabel = (c) => c === "forgetting" ? L("\u0646\u0633\u064A\u0627\u0646", "forgetting") : c === "comprehension" ? L("\u0639\u062F\u0645 \u0641\u0647\u0645", "comprehension") : c === "mixed" ? L("\u0645\u062E\u062A\u0644\u0637", "mixed") : L("\u063A\u064A\u0631 \u0645\u062D\u0633\u0648\u0645", "unknown");
        const weakRows = analytics.weakTopics.slice(0, 5).map((t) => {
          const lp = t.learningLoop;
          return h(
            "span",
            { class: "chip err" },
            t.name + " \xB7 " + causeLabel(lp.diagnosis.cause) + " \xB7 " + L("\u0645\u062D\u0627\u0648\u0644\u0627\u062A", "attempts") + " " + lp.evidence.attempts + " \xB7 " + L("\u0623\u064A\u0627\u0645", "days") + " " + lp.evidence.days + " \xB7 " + L("\u062B\u0642\u0629", "confidence") + " " + lp.evidence.confidence + " \xB7 " + (lp.sourceId || L("\u0628\u0644\u0627 \u0645\u0635\u062F\u0631", "no source"))
          );
        });
        const loopRows = analytics.learningLoops.filter((lp) => lp.evidence.attempts || lp.diagnosis.isWeak).slice(0, 5).map((lp) => h(
          "div",
          { class: "small muted", dir: "auto" },
          lp.learningId + " \xB7 " + lp.objective + " \xB7 " + lp.stage + " \xB7 " + L("\u0642\u0628\u0644/\u0628\u0639\u062F", "before/after") + ": " + (lp.beforeAfter.delta == null ? lp.beforeAfter.verdict : Math.round(lp.beforeAfter.before.accuracy * 100) + "% \u2190 " + Math.round(lp.beforeAfter.after.accuracy * 100) + "% (" + lp.beforeAfter.verdict + ")") + (lp.retest ? " \xB7 " + L("\u0625\u0639\u0627\u062F\u0629 \u0627\u062E\u062A\u0628\u0627\u0631 \u0628\u0639\u062F", "retest in") + " " + lp.retest.dueInDays + L(" \u064A\u0648\u0645 (\u0628\u0645\u0648\u0627\u0641\u0642\u0629)", "d (approval)") : "")
        ));
        const linkRows = analytics.sourceLinks.slice(0, 8).map((l) => {
          var _a2;
          return h(
            "div",
            { class: "small muted", dir: "auto" },
            L("\u0631\u0627\u0628\u0637", "Link") + ": " + l.kind + " \xB7 " + (((_a2 = l.citation) == null ? void 0 : _a2.label) || l.structureId || l.sourceId || l.recordId)
          );
        });
        const saveBtn = h("button", { class: "btn sm", type: "button", onclick: async () => {
          const sessions = analytics.weeklyPlan.flatMap((d) => d.sessions);
          if (!sessions.length) {
            toast(L("\u0644\u0627 \u062A\u0648\u062C\u062F \u062C\u0644\u0633\u0627\u062A \u0645\u0642\u062A\u0631\u062D\u0629 \u062D\u0627\u0644\u064A\u064B\u0627.", "No sessions are currently proposed."), "err");
            return;
          }
          modal({
            title: L("\u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u062E\u0637\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A\u0629 \u0627\u0644\u0645\u062D\u0644\u064A\u0629", "Preview local weekly plan"),
            body: h("div", null, h("p", { class: "small muted" }, L("\u0644\u0646 \u062A\u064F\u0636\u0627\u0641 \u0645\u0647\u0627\u0645 \u0625\u0644\u0627 \u0628\u0639\u062F \u0645\u0648\u0627\u0641\u0642\u062A\u0643. \u0627\u0644\u0645\u0639\u0631\u0641\u0627\u062A \u062B\u0627\u0628\u062A\u0629 \u0644\u0645\u0646\u0639 \u0627\u0644\u062A\u0643\u0631\u0627\u0631\u060C \u0648\u064A\u0645\u0643\u0646 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0628\u0639\u062F \u0627\u0644\u062D\u0641\u0638.", "No tasks will be added before your approval. Deterministic ids prevent duplicates, and you can undo after saving.")), ...planRows),
            actions: [{ label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), kind: "ghost" }, { label: L("\u0645\u0648\u0627\u0641\u0642\u0629 \u0648\u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0645\u0647\u0627\u0645", "Approve and add tasks"), kind: "primary", onClick: async (btn) => {
              btn.disabled = true;
              try {
                if (window.ApexZolaiGate) window.ApexZolaiGate.requireApproval("save weekly analytics plan", { approved: true, sensitive: true });
                const existing = new Set((await db.getAll("tasks")).map((t) => t.id));
                const now = Date.now();
                const entries = [];
                sessions.forEach((x) => {
                  const id = "task_" + x.id;
                  if (!existing.has(id)) entries.push({ store: "tasks", record: { id, title: L("\u0645\u0631\u0627\u062C\u0639\u0629: ", "Review: ") + x.title, date: x.date, deadline: "", start: "", end: "", duration: x.minutes, priority: x.priority, subjectId: x.subjectId || null, documentId: x.documentId || null, documentName: "", section: "", target: x.action, learningId: x.learningId || null, topicId: x.topicId, loopStage: x.loopStage, retest: x.retest || null, repeat: "none", repeatUntil: "", done: false, ai: "local-analytics", created: now, updated: now } });
                });
                if (entries.length) await db.writeManyAtomic(entries);
                savedPlanIds = entries.map((e) => e.record.id);
                toast(entries.length ? L(`\u0623\u064F\u0636\u064A\u0641\u062A ${entries.length} \u0645\u0647\u0645\u0629 \u0628\u0639\u062F \u0645\u0648\u0627\u0641\u0642\u062A\u0643.`, `${entries.length} tasks added after your approval.`) : L("\u0627\u0644\u062E\u0637\u0629 \u0645\u0648\u062C\u0648\u062F\u0629 \u0645\u0633\u0628\u0642\u064B\u0627\u061B \u0644\u0627 \u062A\u0643\u0631\u0627\u0631.", "Plan already exists; no duplicates."), "ok");
                draw();
              } catch (e) {
                toast(e.message, "err");
                btn.disabled = false;
                return false;
              }
            } }]
          });
        } }, L("\u0645\u0639\u0627\u064A\u0646\u0629 \u0648\u0645\u0648\u0627\u0641\u0642\u0629 \u0639\u0644\u0649 \u0627\u0644\u062E\u0637\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A\u0629", "Preview and approve weekly plan"));
        const undoBtn = savedPlanIds.length ? h("button", { class: "btn sm danger", type: "button", onclick: async () => {
          await db.writeManyAtomic(savedPlanIds.map((id) => ({ store: "tasks", deleteKey: id })));
          savedPlanIds = [];
          toast(L("\u062A\u0645 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0639\u0646 \u0645\u0647\u0627\u0645 \u0627\u0644\u062E\u0637\u0629.", "Weekly plan tasks undone."), "ok");
          draw();
        } }, L("\u062A\u0631\u0627\u062C\u0639 \u0639\u0646 \u0627\u0644\u062E\u0637\u0629", "Undo plan")) : null;
        body.append(h(
          "div",
          { class: "card mb", id: "learning-analytics" },
          h("div", { class: "card-title" }, L("\u062A\u062D\u0644\u064A\u0644\u0627\u062A \u062A\u0639\u0644\u0645 \u0645\u062D\u0644\u064A\u0629", "Local learning analytics")),
          h("p", { class: "small muted" }, L("\u0645\u062D\u0633\u0648\u0628\u0629 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637 \u0645\u0646 \u0623\u062F\u0644\u0629 \u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0645\u0635\u062F\u0631\u061B \u0644\u0627 \u062A\u062A\u0628\u0639 \u062E\u0627\u0631\u062C\u064A\u060C \u0648\u0627\u0644\u0625\u062A\u0642\u0627\u0646 \u062A\u0642\u062F\u064A\u0631 \u0644\u0627 \u0636\u0645\u0627\u0646.", "Computed on-device only from retrieval evidence, cards, questions and source links; no external tracking, and mastery is an estimate, not a guarantee.")),
          h(
            "div",
            { class: "row wrap", style: { gap: "10px" } },
            h("span", { class: "chip" }, L("\u0625\u062A\u0642\u0627\u0646 \u062A\u0642\u062F\u064A\u0631\u064A", "Estimated mastery") + ": " + analytics.totals.masteryPercent + "%"),
            h("span", { class: "chip" }, L("\u062A\u063A\u0637\u064A\u0629 \u0627\u0644\u0623\u062F\u0644\u0629", "Evidence coverage") + ": " + analytics.totals.coveragePercent + "%"),
            h("span", { class: "chip" }, L("\u0631\u0648\u0627\u0628\u0637 \u0645\u0635\u062F\u0631", "Source links") + ": " + analytics.totals.links),
            h("span", { class: "chip" }, L("\u0628\u0637\u0627\u0642\u0627\u062A/\u0623\u0633\u0626\u0644\u0629/\u062A\u0634\u0631\u064A\u062D", "Cards/questions/anatomy") + ": " + analytics.linkCounts.cards + "/" + analytics.linkCounts.questions + "/" + analytics.linkCounts.anatomy)
          ),
          weakRows.length ? h("div", { class: "mt-s" }, h("b", null, L("\u0646\u0642\u0627\u0637 \u0627\u0644\u0636\u0639\u0641 \u0627\u0644\u0645\u062B\u0628\u062A\u0629 (\u062D\u062F \u0623\u062F\u0644\u0629: 5 \u0645\u062D\u0627\u0648\u0644\u0627\u062A/\u064A\u0648\u0645\u0627\u0646/3 \u0639\u0646\u0627\u0635\u0631): ", "Evidence-backed weak points (threshold: 5 attempts/2 days/3 items): ")), h("div", { class: "row wrap gap-s" }, ...weakRows)) : h("p", { class: "small muted mt-s" }, L("\u0644\u0627 \u0646\u0642\u0627\u0637 \u0636\u0639\u0641 \u0645\u062B\u0628\u062A\u0629\u061B \u0644\u0627 \u0648\u0635\u0641 \u0636\u0639\u0641 \u0642\u0628\u0644 \u062D\u062F \u0627\u0644\u0623\u062F\u0644\u0629.", "No proven weak points; no weakness label before the evidence threshold.")),
          loopRows.length ? h("div", { class: "mt-s" }, h("b", null, L("\u062D\u0644\u0642\u0629 \u0627\u0644\u062A\u0639\u0644\u0645 \u0627\u0644\u0645\u0648\u062D\u062F\u0629", "Unified learning loop")), ...loopRows) : null,
          h("div", { class: "mt-s" }, h("b", null, L("\u062E\u0637\u0629 \u0623\u0633\u0628\u0648\u0639\u064A\u0629 \u0645\u0642\u062A\u0631\u062D\u0629", "Proposed weekly plan")), ...planRows),
          linkRows.length ? h("div", { class: "mt-s" }, h("b", null, L("\u0631\u0648\u0627\u0628\u0637 \u0645\u0635\u062F\u0631 \u0628\u0628\u0637\u0627\u0642\u0629/\u0633\u0624\u0627\u0644/\u062A\u0634\u0631\u064A\u062D", "Source links to card/question/anatomy")), ...linkRows) : null,
          h("div", { class: "row wrap gap-s mt-s" }, saveBtn, undoBtn)
        ));
      }
      const decisiveBrain = h("div", { id: "decisive-brain" });
      body.append(decisiveBrain);
      if (window.ApexDecisive) window.ApexDecisive.mount("brain", decisiveBrain);
      body.append(h("div", { class: "toolbar mb" }, inp, sSel, stSel));
      const out = h("div", { id: "brain-list" });
      body.append(out);
      function list() {
        out.textContent = "";
        const k = q.trim().toLowerCase();
        const rows = m.topics.filter((t) => (!fs || t.subjectId === fs) && (!fst || t.mastery.state === fst) && (!k || t.name.toLowerCase().includes(k)));
        if (!rows.length) return out.append(emptyState(L("\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0648\u0627\u0636\u064A\u0639 \u0645\u0637\u0627\u0628\u0642\u0629. \u0623\u0636\u0641 \u0645\u0633\u062A\u0646\u062F\u0627\u062A \u0623\u0648 \u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0633\u062A\u0638\u0647\u0631 \u0647\u0646\u0627.", "No matching topics. Add documents or cards and they appear here."), "empty-generic"));
        const by = /* @__PURE__ */ new Map();
        rows.forEach((t) => {
          const key = t.subjectId || "";
          if (!by.has(key)) by.set(key, []);
          by.get(key).push(t);
        });
        for (const [sid, ts] of by) {
          const sname = (m.subjects.find((s) => s.id === sid) || {}).name || L("\u0628\u062F\u0648\u0646 \u0645\u0627\u062F\u0629", "No subject");
          out.append(h("h3", { class: "mt" }, sname));
          ts.sort((a, b) => core.STATES.indexOf(b.mastery.state === "needs_revision" ? "needs_revision" : "x") - core.STATES.indexOf(a.mastery.state === "needs_revision" ? "needs_revision" : "x") || a.name.localeCompare(b.name)).forEach((t) => {
            const ms = t.mastery;
            const det = h(
              "div",
              { class: "small muted", style: { display: "none", paddingTop: "8px" } },
              ms.n ? h("div", null, L(`\u0623\u062F\u0644\u0629 \u0627\u0633\u062A\u0631\u062C\u0627\u0639: ${ms.n} \xB7 \u0623\u062E\u0637\u0627\u0621: ${ms.mistakes} \xB7 \u062F\u0642\u0629 \u062D\u062F\u064A\u062B\u0629: ${Math.round(ms.acc * 100)}% \xB7 `, `Retrieval evidence: ${ms.n} \xB7 mistakes: ${ms.mistakes} \xB7 recent accuracy: ${Math.round(ms.acc * 100)}% \xB7 `), L(CONF[ms.confidence][0], CONF[ms.confidence][1])) : h("div", null, L("\u0644\u0627 \u0623\u062F\u0644\u0629 \u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0628\u0639\u062F: \u0627\u0644\u0625\u062A\u0642\u0627\u0646 \u0644\u0627 \u064A\u064F\u062D\u0633\u0628 \u0645\u0646 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0648\u062D\u062F\u0647\u0627.", "No retrieval evidence yet: mastery is never computed from reading alone.")),
              ms.predicted ? h("div", null, L(`\u062A\u0642\u062F\u064A\u0631 (\u0648\u0644\u064A\u0633 \u0642\u064A\u0627\u0633\u0627\u064B): \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u062A\u0630\u0643\u0631 \u0627\u0644\u0622\u0646 \u2248 ${Math.round(ms.retention * 100)}%`, `Estimate (not a measurement): chance of recall now \u2248 ${Math.round(ms.retention * 100)}%`)) : null,
              h("div", null, L(`\u0642\u0631\u0627\u0621\u0627\u062A \u0645\u0633\u062C\u0644\u0629: ${ms.reads}`, `Reading events: ${ms.reads}`)),
              ...t.docs.map((id) => h("div", null, h("a", { href: `#/library/doc/${encodeURIComponent(id)}` }, L("\u0641\u062A\u062D \u0627\u0644\u0645\u0635\u062F\u0631 \u0627\u0644\u0623\u0635\u0644\u064A", "Open original source"))))
            );
            out.append(h(
              "div",
              { class: "card mb", style: { padding: "12px 16px" } },
              h(
                "div",
                { class: "row wrap", style: { gap: "8px", cursor: "pointer" }, role: "button", tabindex: "0", onclick: () => {
                  det.style.display = det.style.display === "none" ? "block" : "none";
                }, onkeydown: (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.currentTarget.click();
                  }
                } },
                h("b", { class: "grow" }, t.name),
                h("span", { class: "chip " + CHIP[ms.state], "data-state": ms.state }, state(ms.state)),
                h("span", { class: "chip" }, L(`\u0628\u0637\u0627\u0642\u0627\u062A ${t.cards}`, `${t.cards} cards`)),
                h("span", { class: "chip" }, L(`\u0623\u0633\u0626\u0644\u0629 ${t.questions}`, `${t.questions} questions`)),
                t.notes ? h("span", { class: "chip" }, L(`\u0645\u0644\u0627\u062D\u0638\u0627\u062A ${t.notes}`, `${t.notes} notes`)) : null
              ),
              det
            ));
          });
        }
      }
      list();
    }
    draw();
  }
};
