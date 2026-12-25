(function() {
  "use strict";
  var KEY = "apex.v5236.progress";
  function lang() {
    return (document.documentElement.lang || "ar").indexOf("ar") === 0 ? "ar" : "en";
  }
  function L(ar, en) {
    return lang() === "ar" ? ar : en;
  }
  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch (e) {
      return {};
    }
  }
  function save(patch) {
    var v = Object.assign(load(), patch);
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch (e) {
    }
    if (window.__apexAutosave) window.__apexAutosave("v5236");
    return v;
  }
  function el(tag, cls, text) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (text != null) d.textContent = text;
    return d;
  }
  function btn(text, fn, cls) {
    var b = el("button", cls || "an-chip", text);
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function jump(sys, pack, re) {
    var A = window.__anatomy;
    if (!A) return Promise.resolve(false);
    var find = function() {
      var cur = window.__anatomy || A;
      var p = cur.parts.find(function(x) {
        return re.test(x.en || "");
      });
      if (p) {
        cur.choose(p.i, true);
        return true;
      }
      return false;
    };
    var keep = function() {
      var n = 0;
      var iv = setInterval(function() {
        n++;
        var cur = window.__anatomy;
        var selP = cur && cur.sel >= 0 ? cur.parts[cur.sel] : null;
        if (!selP || !re.test(selP.en || "")) find();
        if (n >= 10) clearInterval(iv);
      }, 800);
    };
    if (find()) {
      keep();
      return Promise.resolve(true);
    }
    try {
      A.openSystem(sys, pack);
    } catch (e) {
      return Promise.resolve(false);
    }
    return new Promise(function(res) {
      var t0 = Date.now();
      var iv = setInterval(function() {
        if (find() || Date.now() - t0 > 9e3) {
          clearInterval(iv);
          keep();
          res(true);
        }
      }, 350);
    });
  }
  var sheet = null, timer = 0;
  function closeSheet() {
    clearInterval(timer);
    timer = 0;
    if (sheet) {
      sheet.remove();
      sheet = null;
    }
  }
  function openSheet(title, tag) {
    closeSheet();
    var root = document.querySelector(".an-root") || document.body;
    sheet = el("section", "apex235-sheet apex236-sheet");
    sheet.setAttribute("role", "region");
    sheet.setAttribute("aria-label", title);
    if (tag) sheet.dataset.apex236 = tag;
    var head = el("div", "apex235-head");
    head.append(el("b", null, title), btn(L("\u2715 \u0625\u063A\u0644\u0627\u0642", "\u2715 Close"), closeSheet));
    var body = el("div", "apex235-body");
    sheet.append(head, body);
    root.append(sheet);
    return body;
  }
  function stationSheet(cfg, idx, saveKey) {
    var st = { i: Math.max(0, Math.min(cfg.stations.length - 1, idx || 0)) };
    var go = function(i) {
      st.i = i;
      var patch = {};
      patch[saveKey] = i;
      save(patch);
      var s = cfg.stations[i];
      var body = openSheet(cfg.icon + " " + cfg.en, saveKey);
      if (cfg.picker) body.append(cfg.picker());
      body.append(
        el("div", "apex235-stage", L("\u0645\u062D\u0637\u0629 ", "Station ") + (i + 1) + "/" + cfg.stations.length),
        el("h3", null, s.en),
        el("p", null, L(s.bodyAr, s.bodyEn))
      );
      if (s.trapAr) body.append(el("p", "apex235-trap", L(s.trapAr, s.trapEn)));
      if (cfg.limitAr) body.append(el("p", "small muted", L(cfg.limitAr, cfg.limitEn)));
      var dots = el("div", "apex235-dots");
      cfg.stations.forEach(function(_, k) {
        var b = btn(String(k + 1), function() {
          go(k);
        }, k === i ? "on" : "");
        b.setAttribute("aria-label", L("\u0645\u062D\u0637\u0629 ", "Station ") + (k + 1));
        dots.append(b);
      });
      var nav = el("div", "an-act apex235-nav");
      nav.append(
        btn(L("\u0627\u0644\u0633\u0627\u0628\u0642", "Previous"), function() {
          go(Math.max(0, i - 1));
        }),
        btn(L("\u0627\u0644\u062A\u0627\u0644\u064A", "Next"), function() {
          go(Math.min(cfg.stations.length - 1, i + 1));
        }, "pri")
      );
      body.append(dots, nav);
      if (s.sys) jump(s.sys, s.pack, s.re);
    };
    go(st.i);
  }
  var WEAK = {
    lymph: {
      icon: "\u{1F33F}",
      ar: "\u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0644\u0645\u0641\u064A \u2014 \u062F\u0631\u0627\u0633\u0629 \u0639\u0645\u064A\u0642\u0629",
      en: "Lymphatic system \u2014 deep study",
      limitAr: "\u062D\u062F \u0645\u0639\u0644\u0646: \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u062B\u0644\u0627\u062B\u064A \u0627\u0644\u0623\u0628\u0639\u0627\u062F \u0641\u064A\u0647 3 \u0639\u0646\u0627\u0635\u0631 \u0641\u0642\u0637 (\u0637\u062D\u0627\u0644 + \u0641\u0635\u0627 \u0627\u0644\u062A\u0648\u062A\u0629). \u0627\u0644\u0639\u0642\u062F \u0648\u0627\u0644\u0623\u0648\u0639\u064A\u0629 \u0627\u0644\u0644\u0645\u0641\u064A\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0641\u064A \u0627\u0644\u0645\u0635\u062F\u0631 \u0627\u0644\u0645\u0641\u062A\u0648\u062D \u2014 \u062A\u064F\u062F\u0631\u064E\u0651\u0633 \u0647\u0646\u0627 \u0646\u0635\u064A\u064B\u0627\u060C \u0648\u0627\u0644\u0645\u064F\u0628\u0631\u0632 \u0641\u064A \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0623\u0642\u0631\u0628 \u0628\u0646\u064A\u0629 \u062D\u0642\u064A\u0642\u064A\u0629.",
      limitEn: "Declared limit: the 3D model has only 3 elements (spleen + thymus lobes). Nodes and lymphatic vessels are absent from the open source \u2014 taught here as text; the highlighted 3D part is the nearest real structure.",
      stations: [
        {
          ar: "\u0648\u0638\u064A\u0641\u0629 \u0627\u0644\u0644\u0645\u0641 \u0648\u0645\u0633\u0627\u0631\u0647",
          en: "Lymph function & route",
          sys: "lymphatic",
          pack: "lymphatic",
          re: /^spleen$/i,
          bodyAr: "\u0627\u0644\u0644\u0645\u0641 \u0633\u0627\u0626\u0644 \u0628\u064A\u0646\u064A \u064A\u064F\u062C\u0645\u0639 \u0641\u064A \u0634\u0639\u064A\u0631\u0627\u062A \u0644\u0645\u0641\u064A\u0629 \u0639\u0645\u064A\u0627\u0621 \u0627\u0644\u0646\u0647\u0627\u064A\u0629\u060C \u064A\u0645\u0631 \u0628\u0639\u0642\u062F \u0644\u0645\u0641\u064A\u0629 \u0644\u0644\u062A\u0631\u0634\u064A\u062D \u0627\u0644\u0645\u0646\u0627\u0639\u064A\u060C \u062B\u0645 \u064A\u0639\u0648\u062F \u0644\u0644\u062F\u0645 \u0627\u0644\u0648\u0631\u064A\u062F\u064A. \u064A\u0648\u0645\u064A\u064B\u0627 \u064A\u0639\u0648\u062F \u22482\u20133 \u0644\u062A\u0631\u061B \u0628\u062F\u0648\u0646\u0647 \u064A\u062D\u062F\u062B \u0648\u0630\u0645\u0629 \u0648\u064A\u0641\u0642\u062F \u0627\u0644\u062C\u0633\u0645 \u0628\u0631\u0648\u062A\u064A\u0646 \u0627\u0644\u0628\u0644\u0627\u0632\u0645\u0627 \u0627\u0644\u0645\u062A\u0633\u0631\u0628.",
          bodyEn: "Lymph is interstitial fluid collected by blind-ended lymphatic capillaries, filtered through nodes, then returned to venous blood. \u22482\u20133 L/day returns; without it edema forms and leaked plasma protein is lost.",
          trapAr: "\u0641\u062E: \u0627\u0644\u0644\u0645\u0641 \u0644\u0627 \u064A\u0645\u0644\u0643 \u0645\u0636\u062E\u0629 \u0642\u0644\u0628\u064A\u0629 \u2014 \u062A\u062D\u0631\u0643\u0647 \u0627\u0644\u0639\u0636\u0644\u0627\u062A \u0648\u0627\u0644\u0635\u0645\u0627\u0645\u0627\u062A \u0648\u0627\u0644\u062A\u0646\u0641\u0633.",
          trapEn: "Trap: lymph has no heart pump \u2014 muscle contraction, valves and breathing move it."
        },
        {
          ar: "\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0635\u062F\u0631\u064A\u0629 \u0648\u0627\u0644\u064A\u0645\u064A\u0646\u064A\u0629",
          en: "Thoracic & right lymphatic ducts",
          sys: "lymphatic",
          pack: "lymphatic",
          re: /^spleen$/i,
          bodyAr: "\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0635\u062F\u0631\u064A\u0629 \u062A\u0635\u0631\u0651\u0641 \u0627\u0644\u062C\u0633\u0645 \u0643\u0644\u0647 \u0639\u062F\u0627 \u0627\u0644\u0631\u0628\u0639 \u0627\u0644\u0639\u0644\u0648\u064A \u0627\u0644\u0623\u064A\u0645\u0646\u060C \u0648\u062A\u0635\u0628 \u0639\u0646\u062F \u0645\u0644\u062A\u0642\u0649 \u0627\u0644\u0648\u0631\u064A\u062F \u0627\u0644\u0648\u062F\u0627\u062C\u064A \u0627\u0644\u0628\u0627\u0637\u0646 \u0648\u0627\u0644\u062A\u062D\u062A \u062A\u0631\u0642\u0648\u064A \u0627\u0644\u0623\u064A\u0633\u0631. \u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u064A\u0645\u064A\u0646\u064A\u0629 \u062A\u0635\u0631\u0651\u0641 \u0627\u0644\u0631\u0628\u0639 \u0627\u0644\u0639\u0644\u0648\u064A \u0627\u0644\u0623\u064A\u0645\u0646 \u0641\u0642\u0637 \u0625\u0644\u0649 \u0627\u0644\u0645\u0644\u062A\u0642\u0649 \u0627\u0644\u0623\u064A\u0645\u0646.",
          bodyEn: "The thoracic duct drains the whole body except the right upper quadrant, emptying at the left internal jugular\u2013subclavian junction. The right lymphatic duct drains only the right upper quadrant to the right junction.",
          trapAr: "\u0641\u062E \u0627\u0645\u062A\u062D\u0627\u0646: \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0627\u0644\u0623\u064A\u0633\u0631 \u0648\u0627\u0644\u0623\u064A\u0645\u0646 \u0645\u0639\u064B\u0627 \u0625\u0644\u0649 \u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0635\u062F\u0631\u064A\u0629 \u2014 \u0627\u0644\u062A\u0642\u0633\u064A\u0645 \u0628\u0627\u0644\u0631\u0628\u0639 \u0627\u0644\u0639\u0644\u0648\u064A \u0641\u0642\u0637.",
          trapEn: "Exam trap: both lower limbs drain to the thoracic duct \u2014 the split is only in the upper quadrants."
        },
        {
          ar: "\u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0627\u0644\u0639\u0642\u062F \u0627\u0644\u0645\u0647\u0645\u0629",
          en: "Key node groups",
          sys: "lower-exact",
          pack: "lower-exact",
          re: /inguinal lymph node/i,
          bodyAr: "\u0639\u0646\u0642\u064A\u0629 (\u0631\u0623\u0633 \u0648\u0631\u0642\u0628\u0629)\u060C \u0625\u0628\u0637\u064A\u0629 (\u0637\u0631\u0641 \u0639\u0644\u0648\u064A \u0648\u062B\u062F\u064A \u2014 \u0645\u0647\u0645\u0629 \u0644\u0633\u0631\u0637\u0627\u0646 \u0627\u0644\u062B\u062F\u064A)\u060C \u0623\u0631\u0628\u064A\u0629 (\u0637\u0631\u0641 \u0633\u0641\u0644\u064A \u0648\u0639\u062C\u0627\u0646)\u060C \u0648\u062D\u0648\u0644 \u0627\u0644\u0623\u0628\u0647\u0631/\u062D\u0631\u0642\u0641\u064A\u0629 (\u062D\u0648\u0636 \u0648\u0628\u0637\u0646). \u0627\u0644\u0639\u0642\u062F \u0627\u0644\u0623\u0631\u0628\u064A\u0629 \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629 \u0645\u0648\u062C\u0648\u062F\u0629 \u0641\u064A \u062D\u0632\u0645\u0629 \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0627\u0644\u062F\u0642\u064A\u0642 \u2014 \u0627\u0644\u0645\u064F\u0628\u0631\u0632\u0629 \u0627\u0644\u0622\u0646.",
          bodyEn: "Cervical (head/neck), axillary (upper limb & breast \u2014 key in breast cancer), inguinal (lower limb & perineum), para-aortic/iliac (pelvis/abdomen). Real inguinal nodes exist in the lower-exact pack \u2014 highlighted now.",
          trapAr: "\u0641\u062E: \u0639\u0642\u062F\u0629 \u0641\u064A\u0631\u0634\u0648 \u0641\u0648\u0642 \u0627\u0644\u062A\u0631\u0642\u0648\u0629 \u0627\u0644\u064A\u0633\u0631\u0649 \u0642\u062F \u062A\u0639\u0646\u064A \u0633\u0631\u0637\u0627\u0646 \u0645\u0639\u062F\u0629 \u0645\u0646\u062A\u0634\u0631\u064B\u0627.",
          trapEn: "Trap: Virchow node (left supraclavicular) can signal metastatic gastric cancer."
        },
        {
          ar: "\u0627\u0644\u0637\u062D\u0627\u0644",
          en: "Spleen",
          sys: "lymphatic",
          pack: "lymphatic",
          re: /^spleen$/i,
          bodyAr: "\u0623\u0643\u0628\u0631 \u0639\u0636\u0648 \u0644\u0645\u0641\u064A: \u0644\u0628 \u0623\u062D\u0645\u0631 \u064A\u0631\u0634\u0651\u062D \u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u0642\u062F\u064A\u0645\u0629 \u0648\u064A\u062E\u0632\u0646 \u0627\u0644\u0635\u0641\u0627\u0626\u062D (\u2248\u062B\u0644\u062B\u0647\u0627)\u060C \u0648\u0644\u0628 \u0623\u0628\u064A\u0636 \u0645\u0646\u0627\u0639\u064A. \u064A\u0642\u0639 \u062A\u062D\u062A \u0627\u0644\u0636\u0644\u0648\u0639 9\u201311 \u064A\u0633\u0627\u0631\u064B\u0627 \u2014 \u0643\u0633\u0631\u0647 \u064A\u0646\u0632\u0641 \u0628\u0634\u062F\u0629.",
          bodyEn: "Largest lymphoid organ: red pulp filters old red cells and stores \u22481/3 of platelets; white pulp is immune. Lies under left ribs 9\u201311 \u2014 rupture bleeds heavily.",
          trapAr: "\u0641\u062E: \u0628\u0639\u062F \u0627\u0633\u062A\u0626\u0635\u0627\u0644 \u0627\u0644\u0637\u062D\u0627\u0644 \u062A\u0631\u062A\u0641\u0639 \u062E\u0637\u0648\u0631\u0629 \u0639\u062F\u0648\u0649 \u0627\u0644\u0645\u0643\u0648\u0631\u0627\u062A \u0627\u0644\u0645\u063A\u0644\u0641\u0629 \u2014 \u0627\u0644\u062A\u0637\u0639\u064A\u0645 \u0623\u0633\u0627\u0633\u064A.",
          trapEn: "Trap: after splenectomy, encapsulated-bacteria infection risk rises \u2014 vaccination is essential."
        },
        {
          ar: "\u0627\u0644\u063A\u062F\u0629 \u0627\u0644\u062A\u0648\u062A\u064A\u0629 (\u0627\u0644\u062B\u0627\u064A\u0645\u0633)",
          en: "Thymus",
          sys: "lymphatic",
          pack: "lymphatic",
          re: /lobe of thymus/i,
          bodyAr: "\u0641\u064A \u0627\u0644\u0645\u0646\u0635\u0641 \u0627\u0644\u0623\u0645\u0627\u0645\u064A \u062E\u0644\u0641 \u0627\u0644\u0642\u0635\u060C \u0623\u0643\u0628\u0631 \u0641\u064A \u0627\u0644\u0637\u0641\u0648\u0644\u0629 \u0648\u062A\u0636\u0645\u0631 \u0628\u0639\u062F \u0627\u0644\u0628\u0644\u0648\u063A. \u062A\u0646\u0636\u062C \u0641\u064A\u0647\u0627 \u0627\u0644\u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u062A\u0627\u0626\u064A\u0629 \u0648\u064A\u064F\u062D\u0630\u0641 \u0630\u0627\u062A\u064A \u0627\u0644\u062A\u0641\u0627\u0639\u0644 \u0645\u0646\u0647\u0627 (\u0627\u0644\u062A\u0633\u0627\u0645\u062D \u0627\u0644\u0645\u0631\u0643\u0632\u064A).",
          bodyEn: "Anterior mediastinum behind the sternum, largest in childhood, involutes after puberty. T cells mature here and self-reactive clones are deleted (central tolerance).",
          trapAr: "\u0641\u062E: \u0648\u0631\u0645 \u0627\u0644\u062A\u0648\u062A\u0629 \u064A\u0631\u062A\u0628\u0637 \u0628\u0627\u0644\u0648\u0647\u0646 \u0627\u0644\u0639\u0636\u0644\u064A \u0627\u0644\u0648\u0628\u064A\u0644 (myasthenia gravis).",
          trapEn: "Trap: thymoma is associated with myasthenia gravis."
        }
      ]
    },
    skin: {
      icon: "\u{1F9F4}",
      ar: "\u0627\u0644\u062C\u0644\u062F \u2014 \u062F\u0631\u0627\u0633\u0629 \u0639\u0645\u064A\u0642\u0629",
      en: "Skin \u2014 deep study",
      limitAr: "\u062D\u062F \u0645\u0639\u0644\u0646: \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0633\u0637\u062D\u064A (3 \u0639\u0646\u0627\u0635\u0631: \u062C\u0644\u062F \u0648\u0634\u0639\u0631). \u0627\u0644\u0637\u0628\u0642\u0627\u062A \u0648\u0627\u0644\u063A\u062F\u062F \u0648\u0627\u0644\u0628\u0635\u064A\u0644\u0627\u062A \u0645\u062C\u0647\u0631\u064A\u0629/\u063A\u064A\u0631 \u0645\u0646\u0645\u0630\u062C\u0629 \u2014 \u062A\u064F\u062F\u0631\u064E\u0651\u0633 \u0646\u0635\u064A\u064B\u0627 \u0647\u0646\u0627\u060C \u0648\u0627\u0644\u0645\u064F\u0628\u0631\u0632 \u0633\u0637\u062D \u0627\u0644\u062C\u0644\u062F \u0627\u0644\u062D\u0642\u064A\u0642\u064A.",
      limitEn: "Declared limit: the model is surface-only (3 elements: skin + hair). Layers, glands and follicles are microscopic/not modeled \u2014 taught as text here; highlighted is the real skin surface.",
      stations: [
        {
          ar: "\u0637\u0628\u0642\u0627\u062A \u0627\u0644\u062C\u0644\u062F",
          en: "Skin layers",
          sys: "skin",
          pack: "skin",
          re: /^skin$/i,
          bodyAr: "\u0628\u0634\u0631\u0629 (epidermis) \u0631\u0642\u064A\u0642\u0629 \u0645\u062A\u0642\u0631\u0646\u0629 \u062A\u062A\u062C\u062F\u062F \u0645\u0646 \u0627\u0644\u0637\u0628\u0642\u0629 \u0627\u0644\u0642\u0627\u0639\u062F\u064A\u0629\u060C \u0648\u0623\u062F\u0645\u0629 (dermis) \u0648\u0639\u0627\u0626\u064A\u0629 \u0641\u064A\u0647\u0627 \u0627\u0644\u0643\u0648\u0644\u0627\u062C\u064A\u0646 \u0648\u0627\u0644\u063A\u062F\u062F \u0648\u0627\u0644\u0628\u0635\u064A\u0644\u0627\u062A \u0648\u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A\u060C \u062B\u0645 \u0646\u0633\u064A\u062C \u062A\u062D\u062A \u062C\u0644\u062F\u064A \u062F\u0647\u0646\u064A \u0644\u0644\u0639\u0632\u0644 \u0648\u0627\u0644\u062A\u0648\u0633\u064A\u062F.",
          bodyEn: "Epidermis: thin keratinized, renewed from the basal layer. Dermis: vascular, with collagen, glands, follicles, receptors. Subcutaneous fat insulates and cushions.",
          trapAr: "\u0641\u062E: \u0627\u0644\u0628\u0634\u0631\u0629 \u0628\u0644\u0627 \u0623\u0648\u0639\u064A\u0629 \u2014 \u062A\u062A\u063A\u0630\u0649 \u0628\u0627\u0644\u0627\u0646\u062A\u0634\u0627\u0631 \u0645\u0646 \u0627\u0644\u0623\u062F\u0645\u0629.",
          trapEn: "Trap: the epidermis is avascular \u2014 fed by diffusion from the dermis."
        },
        {
          ar: "\u0648\u0638\u0627\u0626\u0641 \u0627\u0644\u062C\u0644\u062F",
          en: "Skin functions",
          sys: "skin",
          pack: "skin",
          re: /^skin$/i,
          bodyAr: "\u062D\u0627\u062C\u0632 \u0636\u062F \u0627\u0644\u0645\u0627\u0621 \u0648\u0627\u0644\u0645\u064A\u0643\u0631\u0648\u0628\u0627\u062A\u060C \u062A\u0646\u0638\u064A\u0645 \u062D\u0631\u0627\u0631\u0629 (\u0639\u0631\u0642 \u0648\u062A\u0648\u0633\u0639 \u0623\u0648\u0639\u064A\u0629)\u060C \u0625\u062D\u0633\u0627\u0633\u060C \u0635\u0646\u0639 \u0641\u064A\u062A\u0627\u0645\u064A\u0646 D\u060C \u0648\u0645\u0646\u0627\u0639\u0629 (\u062E\u0644\u0627\u064A\u0627 \u0644\u0627\u0646\u063A\u0631\u0647\u0627\u0646\u0633). \u0623\u0643\u0628\u0631 \u0639\u0636\u0648 \u0641\u064A \u0627\u0644\u062C\u0633\u0645 (\u22482 \u0645\xB2).",
          bodyEn: "Barrier to water and microbes, thermoregulation (sweat + vasodilation), sensation, vitamin D synthesis, immunity (Langerhans cells). Largest organ (\u22482 m\xB2).",
          trapAr: "\u0641\u062E: \u062D\u0631\u0642 \u0648\u0627\u0633\u0639 = \u0641\u0642\u062F \u0633\u0648\u0627\u0626\u0644 \u0648\u0628\u0631\u0648\u062A\u064A\u0646 \u0648\u0639\u062F\u0648\u0649 \u2014 \u0627\u0644\u062C\u0644\u062F \u062D\u0627\u062C\u0632 \u062D\u064A\u0648\u064A \u0644\u0627 \u063A\u0644\u0627\u0641 \u0641\u0642\u0637.",
          trapEn: "Trap: extensive burns = fluid/protein loss and infection \u2014 skin is a vital barrier, not just wrapping."
        },
        {
          ar: "\u0627\u0644\u063A\u062F\u062F \u0648\u0627\u0644\u0634\u0639\u0631 \u0648\u0627\u0644\u0623\u0638\u0627\u0641\u0631",
          en: "Glands, hair, nails",
          sys: "skin",
          pack: "skin",
          re: /hair of head/i,
          bodyAr: "\u063A\u062F\u062F \u0639\u0631\u0642\u064A\u0629 \u0625\u0643\u0631\u064A\u0646\u064A\u0629 \u0644\u0644\u062A\u0628\u0631\u064A\u062F \u0641\u064A \u0643\u0644 \u0627\u0644\u062C\u0633\u0645\u060C \u0648\u0623\u0628\u0648\u0643\u0631\u064A\u0646\u064A\u0629 \u0641\u064A \u0627\u0644\u0625\u0628\u0637 \u0648\u0627\u0644\u0639\u062C\u0627\u0646 \u062A\u0646\u0634\u0637 \u0628\u0627\u0644\u0628\u0644\u0648\u063A\u060C \u0648\u062F\u0647\u0646\u064A\u0629 \u062A\u0641\u0631\u0632 \u0627\u0644\u0632\u0647\u0645 \u0641\u064A \u0627\u0644\u0628\u0635\u064A\u0644\u0627\u062A. \u0627\u0644\u0634\u0639\u0631 \u0648\u0627\u0644\u0623\u0638\u0627\u0641\u0631 \u0643\u064A\u0631\u0627\u062A\u064A\u0646 \u0645\u0646 \u0627\u0644\u0628\u0634\u0631\u0629.",
          bodyEn: "Eccrine sweat glands cool the whole body; apocrine glands (axilla/perineum) activate at puberty; sebaceous glands secrete sebum into follicles. Hair and nails are epidermal keratin.",
          trapAr: "\u0641\u062E: \u062D\u0628 \u0627\u0644\u0634\u0628\u0627\u0628 = \u0632\u0647\u0645 \u0632\u0627\u0626\u062F + \u0627\u0646\u0633\u062F\u0627\u062F \u0628\u0635\u064A\u0644\u0629 + \u0628\u0643\u062A\u064A\u0631\u064A\u0627 \u2014 \u0644\u0627 \xAB\u0648\u0633\u062E\xBB \u0641\u0642\u0637.",
          trapEn: "Trap: acne = excess sebum + follicle blockage + bacteria \u2014 not simply dirt."
        },
        {
          ar: "\u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0627\u0644\u062D\u0633\u064A\u0629",
          en: "Sensory receptors",
          sys: "skin",
          pack: "skin",
          re: /^skin$/i,
          bodyAr: "\u0645\u0627\u064A\u0633\u0646\u0631 \u0644\u0644\u0645\u0633 \u0627\u0644\u062E\u0641\u064A\u0641\u060C \u0628\u0627\u062A\u0634\u064A\u0646\u064A \u0644\u0644\u0627\u0647\u062A\u0632\u0627\u0632 \u0648\u0627\u0644\u0636\u063A\u0637 \u0627\u0644\u0639\u0645\u064A\u0642\u060C \u0645\u064A\u0631\u0643\u0644 \u0644\u0644\u0645\u0633 \u0627\u0644\u062F\u0642\u064A\u0642\u060C \u0631\u0648\u0641\u064A\u0646\u064A \u0644\u0644\u0634\u062F\u060C \u0648\u0646\u0647\u0627\u064A\u0627\u062A \u062D\u0631\u0629 \u0644\u0644\u0623\u0644\u0645 \u0648\u0627\u0644\u062D\u0631\u0627\u0631\u0629. \u0643\u062B\u0627\u0641\u062A\u0647\u0627 \u0623\u0639\u0644\u0649 \u0641\u064A \u0627\u0644\u0623\u0635\u0627\u0628\u0639 \u0648\u0627\u0644\u0634\u0641\u062A\u064A\u0646.",
          bodyEn: "Meissner: light touch. Pacinian: vibration/deep pressure. Merkel: fine touch. Ruffini: stretch. Free endings: pain/temperature. Densest in fingertips and lips.",
          trapAr: "\u0641\u062E: \u0627\u0644\u0623\u0644\u0645 \u0648\u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0628\u0646\u0647\u0627\u064A\u0627\u062A \u062D\u0631\u0629 \u2014 \u0644\u0630\u0644\u0643 \u0625\u062D\u0633\u0627\u0633\u0647\u0645\u0627 \u0623\u0628\u0637\u0623 \u0648\u0623\u0642\u0644 \u062A\u062D\u062F\u064A\u062F\u064B\u0627 \u0644\u0644\u0645\u0643\u0627\u0646.",
          trapEn: "Trap: pain/temperature use free endings \u2014 slower and less precisely localized."
        },
        {
          ar: "\u0627\u0644\u0642\u0637\u0627\u0639\u0627\u062A \u0627\u0644\u062C\u0644\u062F\u064A\u0629 Dermatomes",
          en: "Dermatomes",
          sys: "nervous",
          pack: "nervous",
          re: /spinal cord/i,
          bodyAr: "\u0643\u0644 \u062C\u0630\u0631 \u0634\u0648\u0643\u064A \u064A\u063A\u0630\u064A \u0642\u0637\u0627\u0639\u064B\u0627 \u062C\u0644\u062F\u064A\u064B\u0627: C6 \u0627\u0644\u0625\u0628\u0647\u0627\u0645\u060C T4 \u0627\u0644\u062D\u0644\u0645\u0629\u060C T10 \u0627\u0644\u0633\u0631\u0629\u060C L4 \u0627\u0644\u0631\u0643\u0628\u0629/\u0627\u0644\u0633\u0627\u0642 \u0627\u0644\u0625\u0646\u0633\u064A\u0629\u060C S1 \u0627\u0644\u0642\u062F\u0645 \u0627\u0644\u0648\u062D\u0634\u064A\u0629. \u062E\u0631\u064A\u0637\u0629 \u0633\u0631\u064A\u0639\u0629 \u0644\u062A\u062D\u062F\u064A\u062F \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0625\u0635\u0627\u0628\u0629.",
          bodyEn: "Each spinal root supplies a skin segment: C6 thumb, T4 nipple, T10 umbilicus, L4 knee/medial leg, S1 lateral foot. A fast map for lesion level.",
          trapAr: "\u0641\u062E: \u0623\u0644\u0645 \u0627\u0644\u0632\u0627\u0626\u062F\u0629 \u064A\u0628\u062F\u0623 \u062D\u0648\u0644 \u0627\u0644\u0633\u0631\u0629 (T10) \u0642\u0628\u0644 \u0623\u0646 \u064A\u0633\u062A\u0642\u0631 \u0628\u0627\u0644\u062D\u0641\u0631\u0629 \u0627\u0644\u062D\u0631\u0642\u0641\u064A\u0629 \u0627\u0644\u064A\u0645\u0646\u0649.",
          trapEn: "Trap: appendicitis pain starts periumbilical (T10) before localizing to the right iliac fossa."
        }
      ]
    },
    joints: {
      icon: "\u{1F9B4}",
      ar: "\u0627\u0644\u0645\u0641\u0627\u0635\u0644 \u2014 \u062F\u0631\u0627\u0633\u0629 \u0639\u0645\u064A\u0642\u0629",
      en: "Joints \u2014 deep study",
      limitAr: "\u062D\u062F \u0645\u0639\u0644\u0646: \u0642\u0633\u0645 \u0627\u0644\u0645\u0641\u0627\u0635\u0644 \u0627\u0644\u0639\u0627\u0645 35 \u0639\u0646\u0635\u0631\u064B\u0627 \u0641\u0642\u0637. \u0623\u0631\u0628\u0637\u0629 \u0627\u0644\u0631\u0643\u0628\u0629 \u0648\u0627\u0644\u0647\u0644\u0627\u0644\u0627\u062A \u062D\u0642\u064A\u0642\u064A\u0629 \u0641\u064A \xAB\u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0627\u0644\u062F\u0642\u064A\u0642\xBB \u0648\u062A\u064F\u0628\u0631\u0632 \u0645\u0646 \u0647\u0646\u0627\u0643\u061B \u0623\u0631\u0628\u0637\u0629 \u0627\u0644\u0643\u062A\u0641/\u0627\u0644\u0648\u0631\u0643 \u063A\u064A\u0631 \u0645\u0641\u0635\u0644\u0629 \u0641\u064A \u0627\u0644\u0645\u0635\u062F\u0631.",
      limitEn: "Declared limit: the general joints section has only 35 elements. Knee ligaments and menisci are real in Lower limb exact and highlighted from there; shoulder/hip ligaments are not detailed in the source.",
      stations: [
        {
          ar: "\u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u0645\u0641\u0627\u0635\u0644",
          en: "Joint classification",
          sys: "joints",
          pack: "joints",
          re: /calcaneal tendon|interosseous membrane/i,
          bodyAr: "\u0644\u064A\u0641\u064A\u0629 (\u062F\u0631\u0648\u0632 \u0627\u0644\u062C\u0645\u062C\u0645\u0629 \u2014 \u062B\u0627\u0628\u062A\u0629)\u060C \u063A\u0636\u0631\u0648\u0641\u064A\u0629 (\u0623\u0642\u0631\u0627\u0635 \u0628\u064A\u0646 \u0627\u0644\u0641\u0642\u0631\u0627\u062A\u060C \u0627\u0631\u062A\u0641\u0627\u0642 \u0627\u0644\u0639\u0627\u0646\u0629 \u2014 \u062D\u0631\u0643\u0629 \u0642\u0644\u064A\u0644\u0629)\u060C \u0648\u0632\u0644\u0627\u0644\u064A\u0629 (\u0645\u0639\u0638\u0645 \u0645\u0641\u0627\u0635\u0644 \u0627\u0644\u0623\u0637\u0631\u0627\u0641 \u2014 \u062D\u0631\u0643\u0629 \u062D\u0631\u0629).",
          bodyEn: "Fibrous (skull sutures \u2014 fixed), cartilaginous (intervertebral discs, pubic symphysis \u2014 slight movement), synovial (most limb joints \u2014 free movement).",
          trapAr: "\u0641\u062E: \u0627\u0644\u0642\u0631\u0635 \u0628\u064A\u0646 \u0627\u0644\u0641\u0642\u0631\u0627\u062A \u0645\u0641\u0635\u0644 \u063A\u0636\u0631\u0648\u0641\u064A \u062B\u0627\u0646\u0648\u064A\u060C \u0644\u0627 \u0632\u0644\u0627\u0644\u064A.",
          trapEn: "Trap: the intervertebral disc is a secondary cartilaginous joint, not synovial."
        },
        {
          ar: "\u0627\u0644\u0645\u0641\u0635\u0644 \u0627\u0644\u0632\u0644\u0627\u0644\u064A \u0645\u0646 \u0627\u0644\u062F\u0627\u062E\u0644",
          en: "Inside a synovial joint",
          sys: "lower-exact",
          pack: "lower-exact",
          re: /medial meniscus/i,
          bodyAr: "\u063A\u0636\u0631\u0648\u0641 \u0645\u0641\u0635\u0644\u064A \u0632\u062C\u0627\u062C\u064A \u064A\u0642\u0644\u0644 \u0627\u0644\u0627\u062D\u062A\u0643\u0627\u0643\u060C \u0643\u0628\u0633\u0648\u0644\u0629 \u0644\u064A\u0641\u064A\u0629\u060C \u063A\u0634\u0627\u0621 \u0632\u0644\u0627\u0644\u064A \u064A\u0641\u0631\u0632 \u0633\u0627\u0626\u0644\u064B\u0627 \u0645\u063A\u0630\u064A\u064B\u0627 \u0648\u0645\u0632\u0644\u0642\u064B\u0627\u060C \u0648\u0623\u0631\u0628\u0637\u0629 \u062A\u062B\u0628\u062A. \u0627\u0644\u0647\u0644\u0627\u0644 \u0627\u0644\u0625\u0646\u0633\u064A \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u0645\u064F\u0628\u0631\u0632 \u0627\u0644\u0622\u0646 \u0645\u0646 \u062D\u0632\u0645\u0629 \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u062F\u0642\u064A\u0642.",
          bodyEn: "Hyaline articular cartilage cuts friction; fibrous capsule; synovial membrane secretes nourishing lubricant; ligaments stabilize. The real medial meniscus is highlighted from the exact pack.",
          trapAr: "\u0641\u062E: \u0627\u0644\u063A\u0636\u0631\u0648\u0641 \u0627\u0644\u0645\u0641\u0635\u0644\u064A \u0628\u0644\u0627 \u0623\u0648\u0639\u064A\u0629 \u0648\u0644\u0627 \u0623\u0639\u0635\u0627\u0628 \u2014 \u064A\u062A\u063A\u0630\u0649 \u0645\u0646 \u0627\u0644\u0633\u0627\u0626\u0644 \u0627\u0644\u0632\u0644\u0627\u0644\u064A \u0648\u064A\u0634\u0641\u0649 \u0628\u0628\u0637\u0621.",
          trapEn: "Trap: articular cartilage has no vessels or nerves \u2014 fed by synovial fluid, heals slowly."
        },
        {
          ar: "\u0627\u0644\u0631\u0643\u0628\u0629: \u0627\u0644\u0635\u0644\u064A\u0628\u064A\u0627\u0646 \u0648\u0627\u0644\u0647\u0644\u0627\u0644\u0627\u0646",
          en: "Knee: cruciates & menisci",
          sys: "lower-exact",
          pack: "lower-exact",
          re: /anterior cruciate ligament/i,
          bodyAr: "\u0627\u0644\u0635\u0644\u064A\u0628\u064A \u0627\u0644\u0623\u0645\u0627\u0645\u064A ACL \u064A\u0645\u0646\u0639 \u0627\u0646\u0632\u0644\u0627\u0642 \u0627\u0644\u0638\u0646\u0628\u0648\u0628 \u0644\u0644\u0623\u0645\u0627\u0645\u060C \u0648\u0627\u0644\u062E\u0644\u0641\u064A PCL \u0644\u0644\u062E\u0644\u0641. \u0627\u0644\u0647\u0644\u0627\u0644\u0627\u0646 \u064A\u0648\u0632\u0639\u0627\u0646 \u0627\u0644\u062D\u0645\u0644 \u0648\u064A\u0639\u0645\u0651\u0642\u0627\u0646 \u0627\u0644\u062A\u062C\u0648\u064A\u0641. \u0625\u0635\u0627\u0628\u0629 ACL: \xAB\u0641\u0631\u0642\u0639\u0629\xBB \u0648\u062A\u0648\u0631\u0645 \u0633\u0631\u064A\u0639 \u0648\u0639\u062F\u0645 \u062B\u0628\u0627\u062A.",
          bodyEn: "ACL stops the tibia sliding forward; PCL backward. Menisci distribute load and deepen the socket. ACL tear: a \u201Cpop\u201D, rapid swelling, instability.",
          trapAr: "\u0641\u062E: \u0627\u0644\u062B\u0644\u0627\u062B\u064A \u0627\u0644\u062A\u0639\u064A\u0633 = ACL + \u0631\u0628\u0627\u0637 \u062C\u0627\u0646\u0628\u064A \u0625\u0646\u0633\u064A + \u0647\u0644\u0627\u0644 \u0625\u0646\u0633\u064A.",
          trapEn: "Trap: unhappy triad = ACL + medial collateral + medial meniscus."
        },
        {
          ar: "\u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u0645\u0641\u0627\u0635\u0644 \u0627\u0644\u0632\u0644\u0627\u0644\u064A\u0629",
          en: "Synovial joint types",
          sys: "skeleton",
          pack: "upper",
          re: /humerus/i,
          bodyAr: "\u0643\u0631\u0648\u064A (\u0643\u062A\u0641/\u0648\u0631\u0643 \u2014 \u0643\u0644 \u0627\u0644\u0627\u062A\u062C\u0627\u0647\u0627\u062A)\u060C \u0631\u0632\u064A (\u0645\u0631\u0641\u0642/\u0631\u0643\u0628\u0629 \u062A\u0642\u0631\u064A\u0628\u064B\u0627 \u2014 \u062B\u0646\u064A \u0648\u0628\u0633\u0637)\u060C \u0645\u062D\u0648\u0631\u064A (\u0623\u0637\u0644\u0633/\u0645\u062D\u0648\u0631 \u2014 \u062F\u0648\u0631\u0627\u0646 \u0627\u0644\u0631\u0623\u0633)\u060C \u0633\u0631\u062C\u064A (\u0625\u0628\u0647\u0627\u0645)\u060C \u0648\u0644\u0642\u0645\u064A \u0648\u0645\u0633\u0637\u062D.",
          bodyEn: "Ball-and-socket (shoulder/hip \u2014 all directions), hinge (elbow \u2014 flexion/extension), pivot (atlanto-axial \u2014 head rotation), saddle (thumb), condyloid and plane.",
          trapAr: "\u0641\u062E: \u0627\u0644\u0643\u062A\u0641 \u0627\u0644\u0623\u0643\u062B\u0631 \u062D\u0631\u0643\u0629 \u0648\u0627\u0644\u0623\u0642\u0644 \u062B\u0628\u0627\u062A\u064B\u0627 \u2014 \u0627\u0644\u0623\u0643\u062B\u0631 \u062E\u0644\u0639\u064B\u0627\u061B \u0627\u0644\u0648\u0631\u0643 \u0623\u062B\u0628\u062A \u0628\u0643\u0628\u0633\u0648\u0644\u0629 \u0648\u0623\u0631\u0628\u0637\u0629 \u0642\u0648\u064A\u0629.",
          trapEn: "Trap: shoulder is most mobile, least stable \u2014 dislocates most; hip is far more stable."
        },
        {
          ar: "\u062D\u0631\u0643\u0627\u062A \u0627\u0644\u0645\u0641\u0635\u0644 \u0648\u0645\u0635\u0637\u0644\u062D\u0627\u062A\u0647\u0627",
          en: "Joint movements",
          sys: "lower-exact",
          pack: "lower-exact",
          re: /posterior cruciate ligament/i,
          bodyAr: "\u062B\u0646\u064A/\u0628\u0633\u0637\u060C \u0625\u0628\u0639\u0627\u062F/\u062A\u0642\u0631\u064A\u0628\u060C \u062F\u0648\u0631\u0627\u0646 \u0625\u0646\u0633\u064A/\u0648\u062D\u0634\u064A\u060C \u0643\u0628/\u0627\u0633\u062A\u0644\u0642\u0627\u0621 (\u0633\u0627\u0639\u062F)\u060C \u062B\u0646\u064A \u0638\u0647\u0631\u064A/\u0623\u062E\u0645\u0635\u064A (\u0643\u0627\u062D\u0644). \u0627\u0644\u0645\u0635\u0637\u0644\u062D \u0627\u0644\u062F\u0642\u064A\u0642 \u0646\u0635\u0641 \u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0641\u064A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0627\u0644\u0639\u0645\u0644\u064A.",
          bodyEn: "Flexion/extension, abduction/adduction, medial/lateral rotation, pronation/supination (forearm), dorsiflexion/plantarflexion (ankle). Precise terms are half the practical-exam answer.",
          trapAr: "\u0641\u062E: \u0627\u0644\u0625\u0628\u0639\u0627\u062F \u0628\u0639\u064A\u062F \u0639\u0646 \u062E\u0637 \u0627\u0644\u0645\u0646\u062A\u0635\u0641 \u2014 \u0648\u0625\u0635\u0628\u0639 \u0627\u0644\u0642\u062F\u0645 \u0627\u0644\u062B\u0627\u0646\u064A \u0647\u0648 \u0645\u0631\u062C\u0639 \u0627\u0644\u0642\u062F\u0645 \u0644\u0627 \u062E\u0637 \u0627\u0644\u062C\u0633\u0645.",
          trapEn: "Trap: abduction is away from midline \u2014 for toes the reference is the 2nd toe, not the body midline."
        }
      ]
    }
  };
  function weakPicker(cur) {
    var row = el("div", "an-act");
    Object.keys(WEAK).forEach(function(k) {
      row.append(btn(
        WEAK[k].icon + " " + WEAK[k].en.split(" \u2014")[0],
        function() {
          weakSystem(k, 0);
        },
        k === cur ? "pri" : "an-chip"
      ));
    });
    return row;
  }
  function weakSystem(id, idx) {
    save({ weakLast: id });
    var cfg = Object.assign({}, WEAK[id] || WEAK.lymph);
    cfg.picker = function() {
      return weakPicker(id);
    };
    stationSheet(cfg, idx == null ? load()["weak-" + id] || 0 : idx, "weak-" + id);
  }
  var CBC_CASES = [
    {
      qAr: "Hb 9 g/dL\u060C MCV 68 fL (\u0645\u0646\u062E\u0641\u0636)\u060C RDW \u0645\u0631\u062A\u0641\u0639. \u0627\u0644\u062A\u0634\u062E\u064A\u0635 \u0627\u0644\u0623\u0631\u062C\u062D\u061F",
      qEn: "Hb 9 g/dL, MCV 68 fL (low), RDW high. Most likely?",
      opts: [["\u0623\u0646\u064A\u0645\u064A\u0627 \u0646\u0642\u0635 \u062D\u062F\u064A\u062F", "Iron-deficiency anemia"], ["\u0623\u0646\u064A\u0645\u064A\u0627 \u0646\u0642\u0635 B12", "B12-deficiency anemia"], ["\u0643\u062B\u0631\u0629 \u062D\u0645\u0631", "Polycythemia"]],
      ok: 0,
      whyAr: "\u0635\u063A\u0631 \u0627\u0644\u0643\u0631\u064A\u0627\u062A (MCV \u0645\u0646\u062E\u0641\u0636) + \u062A\u0641\u0627\u0648\u062A \u0623\u062D\u062C\u0627\u0645 (RDW \u0645\u0631\u062A\u0641\u0639) = \u0646\u0642\u0635 \u062D\u062F\u064A\u062F \u0643\u0644\u0627\u0633\u064A\u0643\u064A\u064B\u0627. \u0627\u0628\u062D\u062B \u0639\u0646 \u0645\u0635\u062F\u0631 \u0641\u0642\u062F \u062F\u0645.",
      whyEn: "Microcytic (low MCV) + high RDW = classic iron deficiency. Look for a blood-loss source."
    },
    {
      qAr: "Hb 10\u060C MCV 112 fL (\u0645\u0631\u062A\u0641\u0639)\u060C \u0644\u0633\u0627\u0646 \u0623\u0645\u0644\u0633 \u0645\u0624\u0644\u0645. \u0627\u0644\u0623\u0631\u062C\u062D\u061F",
      qEn: "Hb 10, MCV 112 fL (high), sore smooth tongue. Most likely?",
      opts: [["\u0646\u0642\u0635 \u062D\u062F\u064A\u062F", "Iron deficiency"], ["\u0646\u0642\u0635 B12/\u0641\u0648\u0644\u0627\u062A", "B12/folate deficiency"], ["\u0646\u0632\u0641 \u062D\u0627\u062F", "Acute bleeding"]],
      ok: 1,
      whyAr: "\u0643\u0628\u0631 \u0627\u0644\u0643\u0631\u064A\u0627\u062A (MCV \u0645\u0631\u062A\u0641\u0639) = \u062E\u0644\u0644 \u0635\u0646\u0639 DNA: \u0646\u0642\u0635 B12 \u0623\u0648 \u0641\u0648\u0644\u0627\u062A. B12 \u064A\u0636\u064A\u0641 \u0623\u0639\u0631\u0627\u0636\u064B\u0627 \u0639\u0635\u0628\u064A\u0629.",
      whyEn: "Macrocytic (high MCV) = defective DNA synthesis: B12 or folate deficiency. B12 adds neurological signs."
    },
    {
      qAr: "WBC 18,000 \u0645\u0639 \u0639\u062F\u0644\u0627\u062A 85% \u0648\u062D\u0645\u0649. \u0627\u0644\u062A\u0641\u0633\u064A\u0631\u061F",
      qEn: "WBC 18,000 with 85% neutrophils and fever. Interpretation?",
      opts: [["\u0639\u062F\u0648\u0649 \u0641\u064A\u0631\u0648\u0633\u064A\u0629", "Viral infection"], ["\u0639\u062F\u0648\u0649 \u0628\u0643\u062A\u064A\u0631\u064A\u0629 \u063A\u0627\u0644\u0628\u064B\u0627", "Likely bacterial infection"], ["\u062D\u0633\u0627\u0633\u064A\u0629", "Allergy"]],
      ok: 1,
      whyAr: "\u0643\u062B\u0631\u0629 \u0628\u064A\u0636\u0627\u0621 \u0628\u0639\u062F\u0644\u0627\u062A = \u0628\u0643\u062A\u064A\u0631\u064A \u063A\u0627\u0644\u0628\u064B\u0627. \u0627\u0644\u0644\u0645\u0641\u0627\u0648\u064A\u0627\u062A \u062A\u0631\u062A\u0641\u0639 \u0641\u064A \u0627\u0644\u0641\u064A\u0631\u0648\u0633\u064A\u060C \u0648\u0627\u0644\u062D\u0645\u0636\u0627\u062A \u0641\u064A \u0627\u0644\u0637\u0641\u064A\u0644\u064A\u0627\u062A/\u0627\u0644\u062D\u0633\u0627\u0633\u064A\u0629.",
      whyEn: "Neutrophilic leukocytosis = usually bacterial. Lymphocytes rise in viral, eosinophils in parasites/allergy."
    },
    {
      qAr: "\u0635\u0641\u0627\u0626\u062D 40,000 \u0645\u0639 \u0646\u0642\u0637 \u0646\u0632\u0641\u064A\u0629 \u062C\u0644\u062F\u064A\u0629 (petechiae). \u0627\u0644\u062E\u0637\u0631\u061F",
      qEn: "Platelets 40,000 with skin petechiae. The risk?",
      opts: [["\u062A\u062C\u0644\u0637 \u0632\u0627\u0626\u062F", "Excess clotting"], ["\u0646\u0632\u0641 \u0633\u0637\u062D\u064A/\u0645\u062E\u0627\u0637\u064A", "Superficial/mucosal bleeding"], ["\u0644\u0627 \u062E\u0637\u0631", "No risk"]],
      ok: 1,
      whyAr: "\u0646\u0642\u0635 \u0627\u0644\u0635\u0641\u0627\u0626\u062D = \u0646\u0632\u0641 \u0633\u0637\u062D\u064A (\u062C\u0644\u062F \u0648\u0644\u062B\u0629 \u0648\u0623\u0646\u0641). \u0646\u0632\u0641 \u0627\u0644\u0645\u0641\u0627\u0635\u0644 \u0627\u0644\u0639\u0645\u064A\u0642 = \u0646\u0642\u0635 \u0639\u0648\u0627\u0645\u0644 \u062A\u062C\u0644\u0637 \u0644\u0627 \u0635\u0641\u0627\u0626\u062D.",
      whyEn: "Low platelets = superficial bleeding (skin, gums, nose). Deep joint bleeding = clotting-factor deficiency, not platelets."
    },
    {
      qAr: "Hb 17.5\u060C \u0647\u064A\u0645\u0627\u062A\u0648\u0643\u0631\u064A\u062A 54% \u0639\u0646\u062F \u0645\u062F\u062E\u0646 \u064A\u0639\u064A\u0634 \u0628\u0645\u0631\u062A\u0641\u0639\u0627\u062A. \u0627\u0644\u0623\u0631\u062C\u062D\u061F",
      qEn: "Hb 17.5, hematocrit 54% in a smoker at altitude. Most likely?",
      opts: [["\u0623\u0646\u064A\u0645\u064A\u0627", "Anemia"], ["\u0643\u062B\u0631\u0629 \u062D\u0645\u0631 \u062B\u0627\u0646\u0648\u064A\u0629 \u0644\u0646\u0642\u0635 \u0627\u0644\u0623\u0643\u0633\u062C\u064A\u0646", "Secondary polycythemia from hypoxia"], ["\u062C\u0641\u0627\u0641 \u0641\u0642\u0637 \u062F\u0627\u0626\u0645\u064B\u0627", "Always just dehydration"]],
      ok: 1,
      whyAr: "\u0646\u0642\u0635 \u0623\u0643\u0633\u062C\u064A\u0646 \u0645\u0632\u0645\u0646 (\u0645\u0631\u062A\u0641\u0639\u0627\u062A/\u062A\u062F\u062E\u064A\u0646/\u0631\u0626\u0629) \u064A\u0631\u0641\u0639 \u0627\u0644\u0625\u0631\u064A\u062B\u0631\u0648\u0628\u0648\u064A\u062A\u064A\u0646 \u0641\u062A\u0632\u064A\u062F \u0627\u0644\u0643\u0631\u064A\u0627\u062A \u2014 \u062A\u0639\u0648\u064A\u0636 \u0642\u062F \u064A\u0636\u0631 \u0628\u0644\u0632\u0648\u062C\u0629 \u0627\u0644\u062F\u0645.",
      whyEn: "Chronic hypoxia (altitude/smoking/lung) raises erythropoietin and red-cell mass \u2014 compensation that can harm via viscosity."
    },
    {
      qAr: "\u0623\u064A \u0645\u0624\u0634\u0631 \u064A\u0641\u0631\u0651\u0642 \u0646\u0642\u0635 \u0627\u0644\u062D\u062F\u064A\u062F \u0639\u0646 \u0627\u0644\u062B\u0644\u0627\u0633\u064A\u0645\u064A\u0627 \u0627\u0644\u0635\u063A\u0631\u0649\u061F",
      qEn: "Which index helps separate iron deficiency from thalassemia trait?",
      opts: [["RDW \u0645\u0631\u062A\u0641\u0639 \u0641\u064A \u0646\u0642\u0635 \u0627\u0644\u062D\u062F\u064A\u062F", "RDW high in iron deficiency"], ["MCV \u0637\u0628\u064A\u0639\u064A \u0641\u064A \u0627\u0644\u0627\u062B\u0646\u064A\u0646", "MCV normal in both"], ["\u0627\u0644\u0635\u0641\u0627\u0626\u062D \u0635\u0641\u0631", "Platelets zero"]],
      ok: 0,
      whyAr: "\u0641\u064A \u0627\u0644\u062B\u0644\u0627\u0633\u064A\u0645\u064A\u0627 \u0627\u0644\u0635\u063A\u0631\u0649 \u0627\u0644\u0643\u0631\u064A\u0627\u062A \u0635\u063A\u064A\u0631\u0629 \u0644\u0643\u0646 \u0645\u062A\u062C\u0627\u0646\u0633\u0629 (RDW \u0637\u0628\u064A\u0639\u064A \u063A\u0627\u0644\u0628\u064B\u0627) \u0648\u0627\u0644\u0639\u062F\u062F \u0645\u062D\u0641\u0648\u0638 \u0646\u0633\u0628\u064A\u064B\u0627\u061B \u0646\u0642\u0635 \u0627\u0644\u062D\u062F\u064A\u062F \u0645\u062A\u0641\u0627\u0648\u062A \u0627\u0644\u0623\u062D\u062C\u0627\u0645.",
      whyEn: "In thalassemia trait cells are small but uniform (RDW usually normal) with preserved count; iron deficiency is variable-sized."
    }
  ];
  function cbcTrainer(idx) {
    var i = Math.max(0, Math.min(CBC_CASES.length - 1, idx || 0));
    var c = CBC_CASES[i];
    var body = openSheet(L("\u{1FA78} \u062A\u0641\u0633\u064A\u0631 \u0635\u0648\u0631\u0629 \u0627\u0644\u062F\u0645 CBC", "\u{1FA78} CBC interpretation"), "cbc");
    var p = load();
    body.append(
      el("div", "apex235-stage", L("\u062D\u0627\u0644\u0629 ", "Case ") + (i + 1) + "/" + CBC_CASES.length + " \xB7 " + L("\u0646\u062A\u064A\u062C\u062A\u0643 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629: ", "Saved score: ") + (p.cbcScore || 0) + "/" + (p.cbcAnswered || 0)),
      el("h3", null, L(c.qAr, c.qEn))
    );
    var out = el("div", "small");
    var row = el("div", "an-act");
    c.opts.forEach(function(o, k) {
      row.append(btn(L(o[0], o[1]), function() {
        var ok = k === c.ok;
        var cur = load();
        save({ cbcScore: (cur.cbcScore || 0) + (ok ? 1 : 0), cbcAnswered: (cur.cbcAnswered || 0) + 1, cbcCase: i });
        out.textContent = (ok ? "\u2705 " : "\u274C ") + L(c.whyAr, c.whyEn);
        row.querySelectorAll("button").forEach(function(b, bi) {
          b.disabled = true;
          if (bi === c.ok) b.classList.add("pri");
        });
      }));
    });
    var nav = el("div", "an-act apex235-nav");
    nav.append(
      btn(L("\u0627\u0644\u062D\u0627\u0644\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629", "Previous case"), function() {
        cbcTrainer(i - 1);
      }),
      btn(L("\u0627\u0644\u062D\u0627\u0644\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629", "Next case"), function() {
        cbcTrainer((i + 1) % CBC_CASES.length);
      }, "pri")
    );
    body.append(
      row,
      out,
      el("p", "small", L(
        "\u0645\u0624\u0634\u0631\u0627\u062A \u0633\u0631\u064A\u0639\u0629: MCV 80\u2013100 fL (\u062D\u062C\u0645 \u0627\u0644\u0643\u0631\u064A\u0629) \xB7 MCH 27\u201333 pg \xB7 RDW 11.5\u201314.5% (\u062A\u0641\u0627\u0648\u062A \u0627\u0644\u0623\u062D\u062C\u0627\u0645) \xB7 \u0647\u064A\u0645\u0627\u062A\u0648\u0643\u0631\u064A\u062A \u224840\u201350%. \u0627\u0644\u0625\u0631\u0642\u0627\u0621: \u0627\u0646\u0642\u0628\u0627\u0636 \u0648\u0639\u0627\u0621 \u2190 \u0633\u062F\u0627\u062F\u0629 \u0635\u0641\u0627\u0626\u062D \u2190 \u0634\u0628\u0643\u0629 \u0641\u064A\u0628\u0631\u064A\u0646 \u2190 \u0627\u0646\u062D\u0644\u0627\u0644 \u0627\u0644\u062C\u0644\u0637\u0629.",
        "Quick indices: MCV 80\u2013100 fL (cell size) \xB7 MCH 27\u201333 pg \xB7 RDW 11.5\u201314.5% (size variation) \xB7 hematocrit \u224840\u201350%. Hemostasis: vasoconstriction \u2192 platelet plug \u2192 fibrin mesh \u2192 clot dissolution."
      )),
      el("p", "small muted", L("\u0645\u062F\u064A\u0627\u062A \u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u062A\u062E\u062A\u0644\u0641 \u0628\u064A\u0646 \u0627\u0644\u0645\u062E\u062A\u0628\u0631\u0627\u062A \u2014 \u0644\u064A\u0633\u062A \u062A\u0634\u062E\u064A\u0635\u064B\u0627.", "Educational ranges vary by lab \u2014 not diagnosis.")),
      nav
    );
  }
  var ORGANS2 = {
    brain: {
      icon: "\u{1F9E0}",
      ar: "\u062F\u0627\u062E\u0644 \u0627\u0644\u062F\u0645\u0627\u063A",
      en: "Inside the brain",
      limitAr: "\u062D\u062F \u0645\u0639\u0644\u0646: \u0627\u0644\u0641\u0635\u0648\u0635 \u0648\u0627\u0644\u0628\u0646\u0649 \u0627\u0644\u0643\u0628\u064A\u0631\u0629 \u0645\u0646\u0645\u0630\u062C\u0629\u061B \u0627\u0644\u0645\u0634\u0627\u0628\u0643 \u0648\u0627\u0644\u0646\u0648\u0627\u0642\u0644 \u0645\u062C\u0647\u0631\u064A\u0629/\u0643\u064A\u0645\u064A\u0627\u0626\u064A\u0629 \u0648\u062A\u064F\u062F\u0631\u064E\u0651\u0633 \u0646\u0635\u064A\u064B\u0627.",
      limitEn: "Declared limit: lobes and large structures are modeled; synapses and transmitters are microscopic/chemical, taught as text.",
      stations: [
        {
          ar: "\u0627\u0644\u0641\u0635\u0648\u0635 \u0627\u0644\u0623\u0631\u0628\u0639\u0629",
          en: "The four lobes",
          sys: "nervous",
          pack: "nervous",
          re: /frontal lobe|cerebrum|brain/i,
          bodyAr: "\u062C\u0628\u0647\u064A: \u062D\u0631\u0643\u0629 \u0648\u062A\u062E\u0637\u064A\u0637 \u0648\u0634\u062E\u0635\u064A\u0629. \u062C\u062F\u0627\u0631\u064A: \u0625\u062D\u0633\u0627\u0633. \u0635\u062F\u063A\u064A: \u0633\u0645\u0639 \u0648\u0630\u0627\u0643\u0631\u0629. \u0642\u0630\u0627\u0644\u064A: \u0628\u0635\u0631. \u0627\u0644\u0634\u0642 \u0627\u0644\u0645\u0631\u0643\u0632\u064A \u064A\u0641\u0635\u0644 \u0627\u0644\u062D\u0631\u0643\u064A (\u0623\u0645\u0627\u0645) \u0639\u0646 \u0627\u0644\u062D\u0633\u064A (\u062E\u0644\u0641).",
          bodyEn: "Frontal: movement, planning, personality. Parietal: sensation. Temporal: hearing, memory. Occipital: vision. Central sulcus separates motor (front) from sensory (back).",
          trapAr: "\u0641\u062E: \u0625\u0635\u0627\u0628\u0629 \u0628\u0631\u0648\u0643\u0627 (\u062C\u0628\u0647\u064A) = \u0641\u0647\u0645 \u0633\u0644\u064A\u0645 \u0648\u0643\u0644\u0627\u0645 \u0645\u062A\u0639\u062B\u0631\u061B \u0641\u064A\u0631\u0646\u064A\u0643\u0647 (\u0635\u062F\u063A\u064A) = \u0643\u0644\u0627\u0645 \u0637\u0644\u064A\u0642 \u0628\u0644\u0627 \u0645\u0639\u0646\u0649.",
          trapEn: "Trap: Broca (frontal) = comprehension intact, speech broken; Wernicke (temporal) = fluent but meaningless speech."
        },
        {
          ar: "\u0627\u0644\u0633\u0627\u0626\u0644 \u0627\u0644\u062F\u0645\u0627\u063A\u064A \u0627\u0644\u0634\u0648\u0643\u064A",
          en: "Cerebrospinal fluid",
          sys: "nervous",
          pack: "nervous",
          re: /spinal cord/i,
          bodyAr: "\u064A\u064F\u0646\u062A\u062C \u0641\u064A \u0627\u0644\u0636\u0641\u0627\u0626\u0631 \u0627\u0644\u0645\u0634\u064A\u0645\u064A\u0629 \u0628\u0627\u0644\u0628\u0637\u064A\u0646\u0627\u062A (\u2248500 \u0645\u0644/\u064A\u0648\u0645\u060C \u0648\u0627\u0644\u062D\u062C\u0645 \u0627\u0644\u0643\u0644\u064A \u2248150 \u0645\u0644)\u060C \u064A\u062D\u0645\u064A \u0648\u064A\u063A\u0630\u064A\u060C \u0648\u064A\u064F\u0645\u062A\u0635 \u0641\u064A \u0627\u0644\u062C\u064A\u0648\u0628 \u0627\u0644\u0648\u0631\u064A\u062F\u064A\u0629. \u0627\u0646\u0633\u062F\u0627\u062F \u062A\u0635\u0631\u064A\u0641\u0647 = \u0627\u0633\u062A\u0633\u0642\u0627\u0621.",
          bodyEn: "Made by choroid plexus in ventricles (\u2248500 mL/day; total \u2248150 mL), cushions and nourishes, absorbed into venous sinuses. Blocked drainage = hydrocephalus.",
          trapAr: "\u0641\u062E: \u0627\u0644\u0628\u0632\u0644 \u0627\u0644\u0642\u0637\u0646\u064A \u0623\u0633\u0641\u0644 L3\u2013L4 \u0644\u0623\u0646 \u0627\u0644\u062D\u0628\u0644 \u0627\u0644\u0634\u0648\u0643\u064A \u064A\u0646\u062A\u0647\u064A \u0639\u0646\u062F L1\u2013L2.",
          trapEn: "Trap: lumbar puncture below L3\u2013L4 because the cord ends at L1\u2013L2."
        },
        {
          ar: "\u0627\u0644\u062D\u0627\u062C\u0632 \u0627\u0644\u062F\u0645\u0648\u064A \u0627\u0644\u062F\u0645\u0627\u063A\u064A",
          en: "Blood\u2013brain barrier",
          sys: "nervous",
          pack: "nervous",
          re: /brain|cerebrum/i,
          bodyAr: "\u0648\u0635\u0644\u0627\u062A \u0645\u062D\u0643\u0645\u0629 \u0628\u064A\u0646 \u062E\u0644\u0627\u064A\u0627 \u0628\u0637\u0627\u0646\u0629 \u0634\u0639\u064A\u0631\u0627\u062A \u0627\u0644\u062F\u0645\u0627\u063A \u062A\u0645\u0646\u0639 \u0645\u0639\u0638\u0645 \u0627\u0644\u0645\u0648\u0627\u062F \u0648\u0627\u0644\u0623\u062F\u0648\u064A\u0629 \u2014 \u062D\u0645\u0627\u064A\u0629 \u0648\u0639\u0628\u0621 \u0639\u0644\u0627\u062C\u064A \u0645\u0639\u064B\u0627. \u0627\u0644\u062C\u0644\u0648\u0643\u0648\u0632 \u064A\u0639\u0628\u0631 \u0628\u0646\u0627\u0642\u0644 \u062E\u0627\u0635.",
          bodyEn: "Tight junctions in brain capillary endothelium block most substances and drugs \u2014 protection and therapeutic obstacle in one. Glucose crosses by a specific transporter.",
          trapAr: "\u0641\u062E: \u0644\u064A\u0633\u062A \u0643\u0644 \u0627\u0644\u0645\u0636\u0627\u062F\u0627\u062A \u062A\u0639\u0628\u0631 \u0627\u0644\u062D\u0627\u062C\u0632 \u2014 \u0627\u062E\u062A\u064A\u0627\u0631 \u0639\u0644\u0627\u062C \u0627\u0644\u062A\u0647\u0627\u0628 \u0627\u0644\u0633\u062D\u0627\u064A\u0627 \u064A\u0631\u0627\u0639\u064A \u0630\u0644\u0643.",
          trapEn: "Trap: not all antibiotics cross the barrier \u2014 meningitis drug choice depends on it."
        }
      ]
    },
    gut: {
      icon: "\u{1F37D}",
      ar: "\u062F\u0627\u062E\u0644 \u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0647\u0636\u0645\u064A",
      en: "Inside the gut",
      limitAr: "\u062D\u062F \u0645\u0639\u0644\u0646: \u0627\u0644\u0623\u0639\u0636\u0627\u0621 \u0627\u0644\u0643\u0628\u064A\u0631\u0629 \u0645\u0646\u0645\u0630\u062C\u0629\u061B \u0627\u0644\u0632\u063A\u0627\u0628\u0627\u062A \u0648\u0627\u0644\u0625\u0646\u0632\u064A\u0645\u0627\u062A \u0645\u062C\u0647\u0631\u064A\u0629/\u0643\u064A\u0645\u064A\u0627\u0626\u064A\u0629 \u0648\u062A\u064F\u062F\u0631\u064E\u0651\u0633 \u0646\u0635\u064A\u064B\u0627.",
      limitEn: "Declared limit: large organs are modeled; villi and enzymes are microscopic/chemical, taught as text.",
      stations: [
        {
          ar: "\u0627\u0644\u0645\u0639\u062F\u0629",
          en: "Stomach",
          sys: "digestive",
          pack: "digestive",
          re: /stomach/i,
          bodyAr: "\u062D\u0645\u0636 HCl \u064A\u0646\u0634\u0651\u0637 \u0627\u0644\u0628\u0628\u0633\u064A\u0646\u0648\u062C\u064A\u0646 \u0625\u0644\u0649 \u0628\u0628\u0633\u064A\u0646 \u0648\u064A\u0642\u062A\u0644 \u0627\u0644\u0645\u064A\u0643\u0631\u0648\u0628\u0627\u062A\u061B \u0627\u0644\u0645\u062E\u0627\u0637 \u0648\u0627\u0644\u0628\u064A\u0643\u0631\u0628\u0648\u0646\u0627\u062A \u064A\u062D\u0645\u064A\u0627\u0646 \u0627\u0644\u062C\u062F\u0627\u0631. \u0627\u0644\u062E\u0644\u0637 \u064A\u062D\u0648\u0651\u0644 \u0627\u0644\u0637\u0639\u0627\u0645 \u0625\u0644\u0649 \u0643\u064A\u0645\u0648\u0633.",
          bodyEn: "HCl activates pepsinogen to pepsin and kills microbes; mucus + bicarbonate protect the wall. Churning makes chyme.",
          trapAr: "\u0641\u062E: \u0627\u0644\u0639\u0627\u0645\u0644 \u0627\u0644\u062F\u0627\u062E\u0644\u064A \u0645\u0646 \u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u0645\u0639\u062F\u0629 \u0627\u0644\u062C\u062F\u0627\u0631\u064A\u0629 \u0644\u0627\u0632\u0645 \u0644\u0627\u0645\u062A\u0635\u0627\u0635 B12 \u2014 \u0641\u0642\u062F\u0627\u0646\u0647 = \u0623\u0646\u064A\u0645\u064A\u0627 \u062E\u0628\u064A\u062B\u0629.",
          trapEn: "Trap: intrinsic factor from parietal cells is required for B12 absorption \u2014 its loss = pernicious anemia."
        },
        {
          ar: "\u0627\u0644\u0623\u0645\u0639\u0627\u0621 \u0627\u0644\u062F\u0642\u064A\u0642\u0629 \u0648\u0627\u0644\u0627\u0645\u062A\u0635\u0627\u0635",
          en: "Small intestine & absorption",
          sys: "digestive",
          pack: "digestive",
          re: /jejunum|ileum|small intestine/i,
          bodyAr: "\u0627\u0644\u0632\u063A\u0627\u0628\u0627\u062A \u0648\u0627\u0644\u062E\u0645\u0644\u0627\u062A \u0627\u0644\u062F\u0642\u064A\u0642\u0629 \u062A\u0636\u0627\u0639\u0641 \u0627\u0644\u0633\u0637\u062D \u0644\u0645\u0626\u0627\u062A \u0627\u0644\u0623\u0645\u062A\u0627\u0631 \u0627\u0644\u0645\u0631\u0628\u0639\u0629. \u0627\u0644\u062D\u062F\u064A\u062F \u0648\u0627\u0644\u0643\u0627\u0644\u0633\u064A\u0648\u0645 \u0641\u064A \u0627\u0644\u0627\u062B\u0646\u064A \u0639\u0634\u0631\u060C B12 \u0648\u0623\u0645\u0644\u0627\u062D \u0627\u0644\u0635\u0641\u0631\u0627\u0621 \u0641\u064A \u0627\u0644\u0644\u0641\u0627\u0626\u0641\u064A \u0627\u0644\u0637\u0631\u0641\u064A.",
          bodyEn: "Villi and microvilli multiply surface to hundreds of square metres. Iron/calcium in duodenum; B12 and bile salts in terminal ileum.",
          trapAr: "\u0641\u062E: \u0627\u0633\u062A\u0626\u0635\u0627\u0644 \u0627\u0644\u0644\u0641\u0627\u0626\u0641\u064A \u0627\u0644\u0637\u0631\u0641\u064A = \u0646\u0642\u0635 B12 \u0648\u0625\u0633\u0647\u0627\u0644 \u062F\u0647\u0646\u064A.",
          trapEn: "Trap: terminal ileum resection = B12 deficiency and fatty diarrhea."
        },
        {
          ar: "\u0627\u0644\u0628\u0646\u0643\u0631\u064A\u0627\u0633 \u0648\u0627\u0644\u0635\u0641\u0631\u0627\u0621",
          en: "Pancreas & bile",
          sys: "digestive",
          pack: "digestive",
          re: /pancreas/i,
          bodyAr: "\u0627\u0644\u0628\u0646\u0643\u0631\u064A\u0627\u0633 \u064A\u0641\u0631\u0632 \u0625\u0646\u0632\u064A\u0645\u0627\u062A (\u0644\u064A\u0628\u0627\u0632\u060C \u0623\u0645\u064A\u0644\u0627\u0632\u060C \u062A\u0631\u0628\u0633\u064A\u0646) \u0648\u0628\u064A\u0643\u0631\u0628\u0648\u0646\u0627\u062A \u062A\u0639\u0627\u062F\u0644 \u0627\u0644\u062D\u0645\u0636\u060C \u0648\u0647\u0631\u0645\u0648\u0646\u0627\u062A (\u0625\u0646\u0633\u0648\u0644\u064A\u0646/\u063A\u0644\u0648\u0643\u0627\u063A\u0648\u0646). \u0627\u0644\u0635\u0641\u0631\u0627\u0621 \u062A\u0633\u062A\u062D\u0644\u0628 \u0627\u0644\u062F\u0647\u0648\u0646 \u0628\u0644\u0627 \u0625\u0646\u0632\u064A\u0645\u0627\u062A.",
          bodyEn: "Pancreas secretes enzymes (lipase, amylase, trypsin), bicarbonate to neutralize acid, and hormones (insulin/glucagon). Bile emulsifies fat, with no enzymes.",
          trapAr: "\u0641\u062E: \u0627\u0644\u0635\u0641\u0631\u0627\u0621 \u0644\u064A\u0633\u062A \u0625\u0646\u0632\u064A\u0645\u064B\u0627 \u2014 \u0627\u0633\u062A\u062D\u0644\u0627\u0628 \u0641\u064A\u0632\u064A\u0627\u0626\u064A \u064A\u0632\u064A\u062F \u0633\u0637\u062D \u0627\u0644\u062F\u0647\u0646 \u0644\u0644\u064A\u0628\u0627\u0632.",
          trapEn: "Trap: bile is not an enzyme \u2014 physical emulsification increases fat surface for lipase."
        }
      ]
    },
    eye: {
      icon: "\u{1F441}",
      ar: "\u062F\u0627\u062E\u0644 \u0627\u0644\u0639\u064A\u0646",
      en: "Inside the eye",
      limitAr: "\u062D\u062F \u0645\u0639\u0644\u0646: \u0643\u0631\u0629 \u0627\u0644\u0639\u064A\u0646 \u0648\u0639\u0636\u0644\u0627\u062A\u0647\u0627 \u0645\u0646\u0645\u0630\u062C\u0629\u061B \u0627\u0644\u0634\u0628\u0643\u064A\u0629 \u0637\u0628\u0642\u064A\u064B\u0627 \u0648\u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0627\u0644\u0636\u0648\u0626\u064A\u0629 \u0645\u062C\u0647\u0631\u064A\u0629 \u0648\u062A\u064F\u062F\u0631\u064E\u0651\u0633 \u0646\u0635\u064A\u064B\u0627.",
      limitEn: "Declared limit: eyeball and muscles are modeled; retinal layers and photoreceptors are microscopic, taught as text.",
      stations: [
        {
          ar: "\u0645\u0633\u0627\u0631 \u0627\u0644\u0636\u0648\u0621 \u0648\u0627\u0644\u0627\u0646\u0643\u0633\u0627\u0631",
          en: "Light path & refraction",
          sys: "sensory",
          pack: "sensory",
          re: /eyeball|cornea|lens/i,
          bodyAr: "\u0642\u0631\u0646\u064A\u0629 (\u0623\u0642\u0648\u0649 \u0627\u0646\u0643\u0633\u0627\u0631) \u2190 \u062D\u062F\u0642\u0629 \u062A\u0646\u0638\u0645 \u0627\u0644\u0643\u0645\u064A\u0629 \u2190 \u0639\u062F\u0633\u0629 \u0644\u0644\u062A\u0631\u0643\u064A\u0632 \u0627\u0644\u062F\u0642\u064A\u0642 (\u062A\u0643\u064A\u0641) \u2190 \u0634\u0628\u0643\u064A\u0629. \u0627\u0644\u0635\u0648\u0631\u0629 \u0639\u0644\u0649 \u0627\u0644\u0634\u0628\u0643\u064A\u0629 \u0645\u0642\u0644\u0648\u0628\u0629 \u0648\u0645\u0639\u0643\u0648\u0633\u0629.",
          bodyEn: "Cornea (strongest refraction) \u2192 pupil regulates amount \u2192 lens fine-focuses (accommodation) \u2192 retina. The retinal image is inverted and reversed.",
          trapAr: "\u0641\u062E: \u0642\u0635\u0631 \u0627\u0644\u0646\u0638\u0631 \u0635\u0648\u0631\u0629 \u0623\u0645\u0627\u0645 \u0627\u0644\u0634\u0628\u0643\u064A\u0629 (\u0639\u062F\u0633\u0629 \u0645\u0642\u0639\u0631\u0629)\u061B \u0637\u0648\u0644\u0647 \u062E\u0644\u0641\u0647\u0627 (\u0645\u062D\u062F\u0628\u0629).",
          trapEn: "Trap: myopia focuses in front of the retina (concave lens); hyperopia behind it (convex)."
        },
        {
          ar: "\u0627\u0644\u0634\u0628\u0643\u064A\u0629 \u0648\u0627\u0644\u0628\u0642\u0639\u0629",
          en: "Retina & macula",
          sys: "sensory",
          pack: "sensory",
          re: /retina|eyeball/i,
          bodyAr: "\u0639\u0635\u064A \u0644\u0644\u0631\u0624\u064A\u0629 \u0627\u0644\u0644\u064A\u0644\u064A\u0629\u060C \u0648\u0645\u062E\u0627\u0631\u064A\u0637 \u0644\u0644\u0623\u0644\u0648\u0627\u0646 \u0648\u0627\u0644\u062D\u062F\u0629 \u062A\u062A\u0631\u0643\u0632 \u0641\u064A \u0627\u0644\u0628\u0642\u0639\u0629/\u0627\u0644\u0646\u0642\u0631\u0629. \u0627\u0644\u0642\u0631\u0635 \u0627\u0644\u0628\u0635\u0631\u064A \u0628\u0644\u0627 \u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A = \u0627\u0644\u0628\u0642\u0639\u0629 \u0627\u0644\u0639\u0645\u064A\u0627\u0621.",
          bodyEn: "Rods for night vision; cones for colour and acuity, concentrated in macula/fovea. The optic disc has no receptors = blind spot.",
          trapAr: "\u0641\u062E: \u0627\u0639\u062A\u0644\u0627\u0644 \u0627\u0644\u0634\u0628\u0643\u064A\u0629 \u0627\u0644\u0633\u0643\u0631\u064A \u0633\u0628\u0628 \u0631\u0626\u064A\u0633\u064A \u0644\u0644\u0639\u0645\u0649 \u2014 \u0641\u062D\u0635 \u0642\u0627\u0639 \u0627\u0644\u0639\u064A\u0646 \u062F\u0648\u0631\u064A \u0644\u0645\u0631\u0636\u0649 \u0627\u0644\u0633\u0643\u0631\u064A.",
          trapEn: "Trap: diabetic retinopathy is a leading cause of blindness \u2014 regular fundus checks in diabetes."
        },
        {
          ar: "\u0636\u063A\u0637 \u0627\u0644\u0639\u064A\u0646 \u0648\u0627\u0644\u062C\u0644\u0648\u0643\u0648\u0645\u0627",
          en: "Eye pressure & glaucoma",
          sys: "sensory",
          pack: "sensory",
          re: /eyeball/i,
          bodyAr: "\u0627\u0644\u062E\u0644\u0637 \u0627\u0644\u0645\u0627\u0626\u064A \u064A\u064F\u0646\u062A\u062C \u0648\u064A\u064F\u0635\u0631\u0651\u0641 \u0628\u062A\u0648\u0627\u0632\u0646\u061B \u0627\u0646\u0633\u062F\u0627\u062F \u0627\u0644\u062A\u0635\u0631\u064A\u0641 \u064A\u0631\u0641\u0639 \u0627\u0644\u0636\u063A\u0637 \u0648\u064A\u062F\u0645\u0631 \u0627\u0644\u0639\u0635\u0628 \u0627\u0644\u0628\u0635\u0631\u064A \u062A\u062F\u0631\u064A\u062C\u064A\u064B\u0627 \u2014 \u063A\u0627\u0644\u0628\u064B\u0627 \u0628\u0644\u0627 \u0623\u0644\u0645 \u062D\u062A\u0649 \u064A\u062A\u0642\u062F\u0645 \u0641\u0642\u062F \u0627\u0644\u0628\u0635\u0631 \u0627\u0644\u0645\u062D\u064A\u0637\u064A.",
          bodyEn: "Aqueous humour production and drainage balance; blocked drainage raises pressure and slowly destroys the optic nerve \u2014 often painless until peripheral vision is lost.",
          trapAr: "\u0641\u062E: \u0627\u0644\u062C\u0644\u0648\u0643\u0648\u0645\u0627 \xAB\u0633\u0627\u0631\u0642 \u0627\u0644\u0628\u0635\u0631 \u0627\u0644\u0635\u0627\u0645\u062A\xBB \u2014 \u0627\u0644\u0643\u0634\u0641 \u0627\u0644\u0645\u0628\u0643\u0631 \u0628\u0627\u0644\u0641\u062D\u0635 \u0644\u0627 \u0628\u0627\u0644\u0623\u0639\u0631\u0627\u0636.",
          trapEn: "Trap: glaucoma is the \u201Csilent thief of sight\u201D \u2014 detected by screening, not symptoms."
        }
      ]
    },
    bone: {
      icon: "\u{1F9B4}",
      ar: "\u062F\u0627\u062E\u0644 \u0627\u0644\u0639\u0638\u0645 \u0648\u0627\u0644\u0639\u0636\u0644\u0629",
      en: "Inside bone & muscle",
      limitAr: "\u062D\u062F \u0645\u0639\u0644\u0646: \u0627\u0644\u0639\u0638\u0627\u0645 \u0648\u0627\u0644\u0639\u0636\u0644\u0627\u062A \u0627\u0644\u0643\u0628\u064A\u0631\u0629 \u0645\u0646\u0645\u0630\u062C\u0629\u061B \u0627\u0644\u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u0639\u0638\u0645\u064A\u0629 \u0648\u0627\u0644\u0623\u0644\u064A\u0627\u0641 \u0627\u0644\u0639\u0636\u0644\u064A\u0629 \u0645\u062C\u0647\u0631\u064A\u0629 \u0648\u062A\u064F\u062F\u0631\u064E\u0651\u0633 \u0646\u0635\u064A\u064B\u0627.",
      limitEn: "Declared limit: bones and large muscles are modeled; bone cells and muscle fibres are microscopic, taught as text.",
      stations: [
        {
          ar: "\u0625\u0639\u0627\u062F\u0629 \u062A\u0634\u0643\u064A\u0644 \u0627\u0644\u0639\u0638\u0645",
          en: "Bone remodeling",
          sys: "skeleton",
          pack: "lower",
          re: /femur/i,
          bodyAr: "\u0646\u0627\u0642\u0636\u0627\u062A \u0627\u0644\u0639\u0638\u0645 \u062A\u0647\u062F\u0645\u060C \u0648\u0628\u0627\u0646\u064A\u0627\u062A \u0627\u0644\u0639\u0638\u0645 \u062A\u0628\u0646\u064A\u060C \u0648\u0627\u0644\u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u0639\u0638\u0645\u064A\u0629 \u062A\u0633\u062A\u0634\u0639\u0631 \u0627\u0644\u062D\u0645\u0644. \u0627\u0644\u062A\u0648\u0627\u0632\u0646 \u064A\u062A\u0623\u062B\u0631 \u0628\u0627\u0644\u0643\u0627\u0644\u0633\u064A\u0648\u0645 \u0648\u0641\u064A\u062A\u0627\u0645\u064A\u0646 D \u0648\u0647\u0631\u0645\u0648\u0646 \u062C\u0627\u0631 \u0627\u0644\u062F\u0631\u0642\u064A\u0629 \u0648\u0627\u0644\u062D\u0631\u0643\u0629.",
          bodyEn: "Osteoclasts resorb, osteoblasts build, osteocytes sense load. Balance is driven by calcium, vitamin D, PTH and mechanical loading.",
          trapAr: "\u0641\u062E: \u0647\u0634\u0627\u0634\u0629 \u0627\u0644\u0639\u0638\u0627\u0645 = \u0647\u062F\u0645 \u064A\u0641\u0648\u0642 \u0627\u0644\u0628\u0646\u0627\u0621\u061B \u0627\u0644\u0643\u0633\u0631 \u0642\u062F \u064A\u0643\u0648\u0646 \u0623\u0648\u0644 \u0639\u0631\u0636.",
          trapEn: "Trap: osteoporosis = resorption outpacing formation; a fracture may be the first sign."
        },
        {
          ar: "\u0627\u0646\u0642\u0628\u0627\u0636 \u0627\u0644\u0639\u0636\u0644\u0629: \u0627\u0644\u062E\u064A\u0648\u0637 \u0627\u0644\u0645\u0646\u0632\u0644\u0642\u0629",
          en: "Muscle contraction: sliding filaments",
          sys: "muscles",
          pack: "leg",
          re: /quadriceps|rectus femoris/i,
          bodyAr: "\u0643\u0627\u0644\u0633\u064A\u0648\u0645 \u064A\u0643\u0634\u0641 \u0645\u0648\u0627\u0642\u0639 \u0627\u0644\u0627\u0631\u062A\u0628\u0627\u0637 \u0639\u0644\u0649 \u0627\u0644\u0623\u0643\u062A\u064A\u0646\u060C \u0631\u0624\u0648\u0633 \u0627\u0644\u0645\u064A\u0648\u0633\u064A\u0646 \u062A\u0633\u062D\u0628\u060C \u0648ATP \u064A\u0641\u0643 \u0627\u0644\u0627\u0631\u062A\u0628\u0627\u0637 \u0648\u064A\u0639\u064A\u062F \u0627\u0644\u0634\u062D\u0646. \u0627\u0644\u0633\u0627\u0631\u0643\u0648\u0645\u064A\u0631 \u064A\u0642\u0635\u0631 \u062F\u0648\u0646 \u0623\u0646 \u062A\u0642\u0635\u0631 \u0627\u0644\u062E\u064A\u0648\u0637 \u0646\u0641\u0633\u0647\u0627.",
          bodyEn: "Calcium exposes actin binding sites, myosin heads pull, ATP detaches and re-cocks them. The sarcomere shortens; filaments themselves do not.",
          trapAr: "\u0641\u062E: \u0628\u0644\u0627 ATP \u062A\u0628\u0642\u0649 \u0627\u0644\u0631\u0624\u0648\u0633 \u0645\u0644\u062A\u0635\u0642\u0629 \u2014 \u0623\u0633\u0627\u0633 \u0627\u0644\u062A\u064A\u0628\u0633 \u0627\u0644\u0631\u0645\u064A \u0628\u0639\u062F \u0627\u0644\u0645\u0648\u062A.",
          trapEn: "Trap: without ATP heads stay attached \u2014 the basis of rigor mortis."
        },
        {
          ar: "\u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u0623\u0644\u064A\u0627\u0641 \u0627\u0644\u0639\u0636\u0644\u064A\u0629",
          en: "Muscle fibre types",
          sys: "muscles",
          pack: "leg",
          re: /soleus|gastrocnemius/i,
          bodyAr: "\u0628\u0637\u064A\u0626\u0629 \u0645\u0624\u0643\u0633\u062F\u0629 (I) \u0644\u0644\u062A\u062D\u0645\u0644 \u0648\u0627\u0644\u0648\u0636\u0639\u064A\u0629 \u0643\u0627\u0644\u0646\u0639\u0644\u064A\u0629\u060C \u0648\u0633\u0631\u064A\u0639\u0629 (II) \u0644\u0644\u0642\u0648\u0629 \u0648\u0627\u0644\u0633\u0631\u0639\u0629 \u0645\u0639 \u062A\u0639\u0628 \u0623\u0633\u0631\u0639. \u0627\u0644\u062A\u062F\u0631\u064A\u0628 \u064A\u0643\u064A\u0651\u0641 \u0627\u0644\u0646\u0633\u0628 \u062C\u0632\u0626\u064A\u064B\u0627.",
          bodyEn: "Slow oxidative (I) for endurance/posture like soleus; fast (II) for power/speed, fatiguing sooner. Training partly adapts the mix.",
          trapAr: "\u0641\u062E: \u0639\u062F\u0651\u0627\u0621 \u0627\u0644\u0645\u0627\u0631\u0627\u062B\u0648\u0646 \u0623\u0644\u064A\u0627\u0641\u0647 \u0627\u0644\u0628\u0637\u064A\u0626\u0629 \u0623\u0643\u062B\u0631\u061B \u0627\u0644\u0639\u062F\u0651\u0627\u0621 \u0627\u0644\u0633\u0631\u064A\u0639 \u0639\u0643\u0633\u0647 \u2014 \u0648\u0631\u0627\u062B\u0629 \u0648\u062A\u062F\u0631\u064A\u0628 \u0645\u0639\u064B\u0627.",
          trapEn: "Trap: marathoners carry more slow fibres, sprinters the reverse \u2014 genetics plus training."
        }
      ]
    }
  };
  function organs2Picker(cur) {
    var row = el("div", "an-act");
    Object.keys(ORGANS2).forEach(function(k) {
      row.append(btn(
        ORGANS2[k].icon + " " + ORGANS2[k].en.replace("Inside the ", "").replace("Inside ", ""),
        function() {
          organ2(k, 0);
        },
        k === cur ? "pri" : "an-chip"
      ));
    });
    return row;
  }
  function organ2(id, idx) {
    save({ organ2Last: id });
    var cfg = Object.assign({}, ORGANS2[id] || ORGANS2.brain);
    cfg.picker = function() {
      return organs2Picker(id);
    };
    stationSheet(cfg, idx == null ? load()["organ2-" + id] || 0 : idx, "organ2-" + id);
  }
  function displayTools() {
    var A = window.__anatomy;
    var body = openSheet(L("\u{1F39B} \u0623\u062F\u0648\u0627\u062A \u0627\u0644\u0639\u0631\u0636", "\u{1F39B} Display tools"), "display");
    body.append(el("p", "small", L(
      "\u062A\u0628\u0627\u0639\u062F \u0627\u0644\u0623\u062C\u0632\u0627\u0621 (Explode) \u2014 \u062A\u0646\u0641\u0635\u0644 \u0639\u0646 \u0627\u0644\u0645\u0631\u0643\u0632 \u0644\u0644\u062F\u0631\u0627\u0633\u0629\u060C \u0648\u0627\u0644\u062A\u0633\u0645\u064A\u0627\u062A \u0648\u0627\u0644\u0644\u0645\u0633 \u064A\u062A\u0628\u0639\u0627\u0646\u0647\u0627.",
      "Explode \u2014 parts spread from the centre for study; labels and tapping follow them."
    )));
    var exVal = el("b", "small", Math.round((A && A.explode || 0) * 100) + "%");
    var ex = el("input");
    ex.type = "range";
    ex.min = "0";
    ex.max = "100";
    ex.step = "1";
    ex.value = String(Math.round((A && A.explode || 0) * 100));
    ex.setAttribute("aria-label", L("\u062A\u0628\u0627\u0639\u062F \u0627\u0644\u0623\u062C\u0632\u0627\u0621", "Explode amount"));
    ex.oninput = function() {
      exVal.textContent = ex.value + "%";
      var target = Number(ex.value) / 100;
      var slider = document.querySelector('.an-bar input[aria-label*="\u062A\u0628\u0627\u0639\u062F"], .an-bar input[aria-label*="Exploded"]');
      if (slider) slider.value = ex.value;
      var cur = window.__anatomy;
      if (cur && cur.setExplode) {
        var from = cur.explode || 0, t0 = Date.now();
        var iv = setInterval(function() {
          var k = Math.min(1, (Date.now() - t0) / 320);
          if (window.__anatomy) window.__anatomy.setExplode(from + (target - from) * k);
          if (k >= 1) clearInterval(iv);
        }, 30);
      }
      save({ explode: Number(ex.value) });
    };
    var exRow = el("div", "an-act");
    exRow.append(ex, exVal);
    [0, 50, 100].forEach(function(v) {
      exRow.append(btn(v + "%", function() {
        ex.value = String(v);
        ex.oninput();
      }));
    });
    body.append(exRow);
    body.append(el("p", "small", L(
      "\u0634\u0641\u0627\u0641\u064A\u0629 \u0627\u0644\u0637\u0628\u0642\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u2014 \u0627\u062E\u062A\u0631 \u0646\u0633\u0628\u0629 \u0623\u0648 \u062D\u0631\u0651\u0643 \u0627\u0644\u0645\u0646\u0632\u0644\u0642 \u0641\u064A \u0627\u0644\u0644\u0648\u062D\u0629 (\u062E\u0637\u0648\u0627\u062A 5%).",
      "Current-layer transparency \u2014 pick a preset or use the panel slider (5% steps)."
    )));
    var opRow = el("div", "an-act");
    [15, 40, 70, 100].forEach(function(v) {
      opRow.append(btn(v + "%", function() {
        var cur = window.__anatomy;
        if (cur && cur.setLayerOpacity) cur.setLayerOpacity(cur.curSys, v / 100);
        save({ opacity: v, opacitySys: cur.curSys });
        opRow.querySelectorAll("button").forEach(function(b) {
          b.classList.remove("pri");
        });
        this.classList.add("pri");
      }));
    });
    body.append(opRow);
    var labRow = el("div", "an-act");
    var labBtn = btn("", function() {
      var cur = window.__anatomy;
      if (!cur) return;
      cur.setLabels(!cur.labelsOn);
      save({ labels: !!cur.labelsOn });
      syncLab();
    });
    function syncLab() {
      var on = !!(window.__anatomy && window.__anatomy.labelsOn);
      labBtn.textContent = on ? L("\u{1F3F7} \u0627\u0644\u0623\u0633\u0645\u0627\u0621: \u0638\u0627\u0647\u0631\u0629", "\u{1F3F7} Labels: on") : L("\u{1F3F7} \u0627\u0644\u0623\u0633\u0645\u0627\u0621: \u0645\u062E\u0641\u064A\u0629 (\u062A\u0638\u0647\u0631 \u0628\u0627\u0644\u0644\u0645\u0633)", "\u{1F3F7} Labels: off (tap to reveal)");
      labBtn.setAttribute("aria-pressed", String(on));
    }
    syncLab();
    labRow.append(labBtn, btn(L("\u26F6 \u062A\u0623\u0637\u064A\u0631 \u0627\u0644\u0646\u0645\u0648\u0630\u062C", "\u26F6 Frame model"), function() {
      if (window.__anatomy && window.__anatomy.frameAll) window.__anatomy.frameAll();
    }));
    body.append(labRow, el("p", "small muted", L("\u062A\u0641\u0636\u064A\u0644\u0627\u062A\u0643 \u062A\u064F\u062D\u0641\u0638 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627.", "Your preferences autosave on this device.")));
  }
  function ensureTools() {
    var tools = document.querySelector(".an-root .an-oldtools .apex235-tools");
    if (!tools || tools.dataset.apex236) return;
    tools.dataset.apex236 = "1";
    var collapse = tools.querySelector(".apex235-collapse");
    var mine = [
      btn(L("\u{1F33F} \u0644\u0645\u0641\u064A/\u062C\u0644\u062F/\u0645\u0641\u0627\u0635\u0644", "\u{1F33F} Lymph/skin/joints"), function() {
        weakSystem(load().weakLast || "lymph");
      }),
      btn(L("\u{1FA78} \u062A\u0641\u0633\u064A\u0631 CBC", "\u{1FA78} CBC trainer"), function() {
        cbcTrainer(load().cbcCase || 0);
      }),
      btn(L("\u{1F9E0} \u0623\u0639\u0636\u0627\u0621 \u0623\u0643\u062B\u0631", "\u{1F9E0} More organs"), function() {
        organ2(load().organ2Last || "brain");
      }),
      btn(L("\u{1F39B} \u062A\u0628\u0627\u0639\u062F/\u0634\u0641\u0627\u0641\u064A\u0629/\u0623\u0633\u0645\u0627\u0621", "\u{1F39B} Explode/opacity/labels"), function() {
        displayTools();
      })
    ];
    mine.forEach(function(b) {
      b.classList.add("apex236-chip");
      tools.insertBefore(b, collapse || null);
    });
  }
  var mo = new MutationObserver(function() {
    if (document.body.classList.contains("anatomy-route")) ensureTools();
  });
  var lastViewer = null;
  setInterval(function() {
    var A = window.__anatomy;
    if (!A || A === lastViewer) return;
    lastViewer = A;
    var p = load();
    try {
      if (p.explode != null && A.setExplode) A.setExplode(p.explode / 100);
      if (p.opacity != null && p.opacitySys && A.setLayerOpacity) A.setLayerOpacity(p.opacitySys, p.opacity / 100);
      if (p.labels != null && A.setLabels) A.setLabels(!!p.labels);
    } catch (e) {
    }
  }, 900);
  function boot() {
    ensureTools();
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot);
  else boot();
  window.__apexV5236 = {
    weakSystem,
    cbcTrainer,
    organ2,
    displayTools,
    closeSheet,
    WEAK,
    CBC_CASES,
    ORGANS2
  };
})();
