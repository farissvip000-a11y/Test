(function() {
  "use strict";
  var KEY = "apex.v5238.layout";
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
  function save(p) {
    var v = Object.assign(load(), p);
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch (e) {
    }
    if (window.__apexAutosave) window.__apexAutosave("v5238");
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
  var PANEL_SEL = ".an-card,.an-list,#decisive-spotter,.apex235-sheet,.modal-back";
  var syncing = false, refitTimer = 0, lastPanelHas = false;
  function visible(n) {
    if (!n || n.hidden) return false;
    var s = getComputedStyle(n);
    return s.display !== "none" && s.visibility !== "hidden";
  }
  function refit() {
    clearTimeout(refitTimer);
    refitTimer = setTimeout(function() {
      window.dispatchEvent(new Event("resize"));
    }, 90);
  }
  function ensureChrome(root) {
    if (root.dataset.apex238 && root._apex238) return;
    root.dataset.apex238 = "1";
    var pref = load();
    var top = el("div", "apex238-top");
    top.append(el("span", "apex238-title", L("\u{1F9CD} \u0627\u0644\u0645\u062C\u0633\u0645 \u0623\u0648\u0644\u064B\u0627", "\u{1F9CD} Model first")));
    var navBtn = btn(pref.navFold ? L("\u2630 \u0627\u0644\u0623\u0646\u0638\u0645\u0629", "\u2630 Systems") : L("\u2715 \u0637\u064A \u0627\u0644\u0623\u0646\u0638\u0645\u0629", "\u2715 Fold systems"), function() {
      var on = root.classList.toggle("apex238-navfold");
      save({ navFold: on });
      navBtn.textContent = on ? L("\u2630 \u0627\u0644\u0623\u0646\u0638\u0645\u0629", "\u2630 Systems") : L("\u2715 \u0637\u064A \u0627\u0644\u0623\u0646\u0638\u0645\u0629", "\u2715 Fold systems");
      refit();
    });
    var viewBtn = btn(L("\u{1F9ED} \u0627\u0644\u0627\u062A\u062C\u0627\u0647\u0627\u062A", "\u{1F9ED} Views"), function() {
      var dock = root.querySelector(".apex238-viewdock");
      if (dock) {
        var on = dock.classList.toggle("open");
        viewBtn.setAttribute("aria-expanded", String(on));
        refit();
      }
    });
    viewBtn.setAttribute("aria-expanded", "false");
    var onlyBtn = btn(L("\u26F6 \u0627\u0644\u0645\u062C\u0633\u0645 \u0641\u0642\u0637", "\u26F6 Model only"), function() {
      var on = root.classList.toggle("apex238-modelonly");
      onlyBtn.textContent = on ? L("\u2630 \u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u0623\u0632\u0631\u0627\u0631", "\u2630 Show buttons") : L("\u26F6 \u0627\u0644\u0645\u062C\u0633\u0645 \u0641\u0642\u0637", "\u26F6 Model only");
      save({ modelOnly: on });
      refit();
    });
    var explainBtn = btn(L("\u2630 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0634\u0631\u062D", "\u2630 Show explanation"), function() {
      save({ explainOff: false });
      root.classList.remove("apex238-explainoff");
      explainBtn.hidden = true;
      sync();
      refit();
    });
    explainBtn.hidden = !pref.explainOff;
    top.append(navBtn, viewBtn, onlyBtn, explainBtn);
    root.prepend(top);
    if (pref.navFold) root.classList.add("apex238-navfold");
    if (pref.modelOnly) {
      root.classList.add("apex238-modelonly");
      onlyBtn.textContent = L("\u2630 \u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u0623\u0632\u0631\u0627\u0631", "\u2630 Show buttons");
    }
    var panel = el("section", "apex238-panel");
    panel.setAttribute("aria-label", L("\u0644\u0648\u062D\u0629 \u0627\u0644\u0634\u0631\u062D \u2014 \u062E\u0627\u0631\u062C \u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u0645\u062C\u0633\u0645", "Explanation panel \u2014 outside the model area"));
    var bar = el("div", "apex238-panelbar");
    var title = el("b", null, L("\u0627\u0644\u0634\u0631\u062D", "Explanation"));
    var expandBtn = btn(L("\u2922 \u062A\u0648\u0633\u064A\u0639", "\u2922 Expand"), function() {
      var on = root.classList.toggle("apex238-panelfull");
      expandBtn.textContent = on ? L("\u2921 \u062A\u0635\u063A\u064A\u0631", "\u2921 Shrink") : L("\u2922 \u062A\u0648\u0633\u064A\u0639", "\u2922 Expand");
      refit();
    });
    var foldBtn = btn(L("\u2715 \u0637\u064A \u0627\u0644\u0634\u0631\u062D", "\u2715 Fold panel"), function() {
      save({ explainOff: true });
      root.classList.add("apex238-explainoff");
      if (root._apex238 && root._apex238.explainBtn) root._apex238.explainBtn.hidden = false;
      sync();
      refit();
    });
    bar.append(title, expandBtn, foldBtn);
    panel.append(bar);
    var toasts = el("div", "apex238-toasts");
    root.append(panel, toasts);
    if (pref.explainOff) root.classList.add("apex238-explainoff");
    root._apex238 = { top, panel, panelTitle: title, toasts, explainBtn };
  }
  function ensureViewDock(root) {
    var wrap = root.querySelector(".an");
    if (!wrap) return null;
    var dock = wrap.querySelector(".apex238-viewdock");
    if (!dock) {
      dock = el("div", "apex238-viewdock");
      dock.setAttribute("aria-label", L("\u0623\u0632\u0631\u0627\u0631 \u0627\u0644\u0627\u062A\u062C\u0627\u0647 \u2014 \u062E\u0627\u0631\u062C \u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u0645\u062C\u0633\u0645", "View buttons \u2014 outside the model area"));
      var stage = wrap.querySelector(".an-stage");
      if (stage) stage.after(dock);
      else wrap.prepend(dock);
    }
    return dock;
  }
  function sync() {
    if (syncing) return;
    var root = document.querySelector(".an-root");
    if (!root || !document.body.classList.contains("anatomy-route")) return;
    syncing = true;
    try {
      ensureChrome(root);
      var ui = root._apex238;
      if (!ui || !ui.top || !ui.panel) return;
      var dock = ensureViewDock(root);
      if (dock) root.querySelectorAll(".an-stage .an-views,.an-stage .an-cube-wrap").forEach(function(n) {
        dock.append(n);
      });
      root.querySelectorAll(":scope > .an-exit,:scope > .an-spotter-toggle").forEach(function(n) {
        ui.top.append(n);
      });
      var pill = root.querySelector(".an-load-pill");
      if (pill && pill.parentElement !== ui.top) ui.top.append(pill);
      var toasts = document.getElementById("toasts");
      if (toasts && toasts.parentElement !== ui.toasts) ui.toasts.append(toasts);
      root.querySelectorAll(PANEL_SEL).forEach(function(n) {
        if (n.parentElement !== ui.panel) ui.panel.append(n);
      });
      document.querySelectorAll("body > .apex235-sheet,body > .modal-back").forEach(function(n) {
        ui.panel.append(n);
      });
      var winner = ui.panel.querySelector(".apex235-sheet,.modal-back");
      var explainOff = !!load().explainOff;
      if (ui.explainBtn) ui.explainBtn.hidden = !explainOff;
      root.classList.toggle("apex238-explainoff", explainOff);
      var anyVisible = false, titleText = "";
      ui.panel.querySelectorAll(PANEL_SEL).forEach(function(n) {
        var suppress = explainOff || winner && n !== winner && !n.classList.contains("apex235-sheet") && !n.classList.contains("modal-back");
        if (suppress && visible(n)) {
          n.dataset.apex238Suppressed = "1";
          n.style.display = "none";
        } else if (!suppress && n.dataset.apex238Suppressed) {
          delete n.dataset.apex238Suppressed;
          n.style.display = "";
        }
        if (visible(n)) {
          anyVisible = true;
          if (!titleText) {
            var h = n.querySelector(".apex235-head b,.an-card b,h3,h4");
            titleText = h && h.textContent.trim() || n.getAttribute("aria-label") || "";
          }
        }
      });
      ui.panel.classList.toggle("has", anyVisible);
      root.classList.toggle("apex238-panelopen", anyVisible);
      if (titleText) ui.panelTitle.textContent = titleText.slice(0, 60);
      if (anyVisible !== lastPanelHas) {
        lastPanelHas = anyVisible;
        refit();
      }
    } finally {
      syncing = false;
    }
  }
  function occlusionAudit() {
    var cv = document.querySelector(".an-stage canvas.gl");
    if (!cv) return { ok: false, reason: "no-canvas" };
    var c = cv.getBoundingClientRect();
    var bad = [];
    document.querySelectorAll(".an-root button,.an-root input,.an-root select,.an-root .an-card,.an-root .an-list,.an-root .apex235-sheet,.an-root .an-nav,.an-root .an-bar,.an-root .an-oldtools,#toasts .toast,.modal-back").forEach(function(n) {
      if (!visible(n) || n.closest(".an-stage")) return;
      var r = n.getBoundingClientRect();
      var anc = n.parentElement, clipped = false;
      while (anc && anc !== document.body) {
        var cs = getComputedStyle(anc);
        if (/(hidden|auto|scroll)/.test(cs.overflowY + cs.overflowX)) {
          var ar = anc.getBoundingClientRect();
          if (r.bottom <= ar.top + 1 || r.top >= ar.bottom - 1 || r.right <= ar.left + 1 || r.left >= ar.right - 1) {
            clipped = true;
            break;
          }
          r = {
            top: Math.max(r.top, ar.top),
            bottom: Math.min(r.bottom, ar.bottom),
            left: Math.max(r.left, ar.left),
            right: Math.min(r.right, ar.right)
          };
        }
        anc = anc.parentElement;
      }
      if (clipped) return;
      var ix = Math.max(0, Math.min(r.right, c.right) - Math.max(r.left, c.left));
      var iy = Math.max(0, Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top));
      if (ix > 2 && iy > 2) bad.push({ el: n.className || n.tagName, text: (n.textContent || "").trim().slice(0, 40), area: Math.round(ix * iy), top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) });
    });
    var stage = document.querySelector(".an-stage").getBoundingClientRect();
    return {
      ok: bad.length === 0,
      bad: bad.slice(0, 20),
      canvas: { w: Math.round(c.width), h: Math.round(c.height), top: Math.round(c.top), bottom: Math.round(c.bottom) },
      stage: { w: Math.round(stage.width), h: Math.round(stage.height) },
      panelOpen: !!document.querySelector(".apex238-panel.has")
    };
  }
  var EXTRA_ROOTS = [
    ["cardio-", "\u0642\u0644\u0628", "heart"],
    ["pulmo-", "\u0631\u0626\u0629", "lung"],
    ["reno-", "\u0643\u0644\u064A\u0629", "kidney"],
    ["spleno-", "\u0637\u062D\u0627\u0644", "spleen"],
    ["chole-", "\u0645\u0631\u0627\u0631\u0629/\u0635\u0641\u0631\u0627\u0621", "bile"],
    ["cysto-", "\u0645\u062B\u0627\u0646\u0629/\u0643\u064A\u0633", "bladder/cyst"],
    ["hystero-", "\u0631\u062D\u0645", "uterus"],
    ["oo-", "\u0628\u064A\u0636\u0629/\u0645\u0628\u064A\u0636", "egg/ovary"],
    ["orchido-", "\u062E\u0635\u064A\u0629", "testis"],
    ["procto-", "\u0645\u0633\u062A\u0642\u064A\u0645/\u0634\u0631\u062C", "rectum/anus"],
    ["glosso-", "\u0644\u0633\u0627\u0646", "tongue"],
    ["rhino-", "\u0623\u0646\u0641", "nose"],
    ["oto-", "\u0623\u0630\u0646", "ear"],
    ["blepharo-", "\u062C\u0641\u0646", "eyelid"],
    ["onycho-", "\u0638\u0641\u0631", "nail"],
    ["tricho-", "\u0634\u0639\u0631", "hair"],
    ["adeno-", "\u063A\u062F\u0629", "gland"],
    ["lipo-", "\u062F\u0647\u0646", "fat"],
    ["chondro-", "\u063A\u0636\u0631\u0648\u0641", "cartilage"],
    ["teno-", "\u0648\u062A\u0631", "tendon"],
    ["phlebo-", "\u0648\u0631\u064A\u062F", "vein"],
    ["arterio-", "\u0634\u0631\u064A\u0627\u0646", "artery"],
    ["lympho-", "\u0644\u0645\u0641", "lymph"],
    ["myelo-", "\u0646\u062E\u0627\u0639", "marrow/spinal cord"],
    ["encephalo-", "\u062F\u0645\u0627\u063A", "brain"],
    ["meningo-", "\u0633\u062D\u0627\u064A\u0627", "meninges"],
    ["-scopy", "\u062A\u0646\u0638\u064A\u0631", "visual examination"],
    ["-graphy", "\u062A\u0635\u0648\u064A\u0631/\u062A\u0633\u062C\u064A\u0644", "recording/imaging"],
    ["-stomy", "\u0641\u063A\u0631\u0629/\u0641\u062A\u062D\u0629", "opening"],
    ["-plasty", "\u0625\u0635\u0644\u0627\u062D/\u062A\u062C\u0645\u064A\u0644", "repair"],
    ["-lysis", "\u062A\u062D\u0644\u0644/\u0641\u0643", "breakdown"],
    ["-genesis", "\u062A\u0643\u0648\u0651\u0646", "formation"],
    ["-phagia", "\u0628\u0644\u0639/\u0623\u0643\u0644", "eating/swallowing"],
    ["-pnea", "\u062A\u0646\u0641\u0633", "breathing"],
    ["-uria", "\u0628\u0648\u0644", "urine"],
    ["-rrhea", "\u0633\u064A\u0644\u0627\u0646", "flow/discharge"],
    ["-rrhage", "\u0646\u0632\u0641", "bursting forth/bleeding"],
    ["oligo-", "\u0642\u0644\u064A\u0644", "few/scant"],
    ["poly-", "\u0643\u062B\u064A\u0631", "many"],
    ["hemi-", "\u0646\u0635\u0641", "half"],
    ["salpingo-", "\u0623\u0646\u0628\u0648\u0628 \u0631\u062D\u0645\u064A", "uterine tube"]
  ];
  function Q(topic, qAr, qEn, opts, ok, whyAr, whyEn) {
    return { topic, qAr, qEn, opts, ok, whyAr, whyEn };
  }
  var EXTRA_Q = [
    Q(
      "Lymph",
      "\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0635\u062F\u0631\u064A\u0629 \u062A\u0635\u0628 \u0639\u0646\u062F \u0645\u0644\u062A\u0642\u0649\u061F",
      "Thoracic duct empties at the junction of?",
      [["\u0627\u0644\u0648\u062F\u0627\u062C\u064A \u0648\u0627\u0644\u062A\u062D\u062A \u062A\u0631\u0642\u0648\u064A \u0627\u0644\u0623\u064A\u0633\u0631\u064A\u0646", "Left jugular + left subclavian"], ["\u0627\u0644\u0623\u064A\u0645\u0646\u064A\u0646", "Right side"], ["\u0627\u0644\u0628\u0627\u0628\u064A \u0648\u0627\u0644\u0637\u062D\u0627\u0644\u064A", "Portal + splenic"]],
      0,
      "\u0627\u0644\u0645\u0644\u062A\u0642\u0649 \u0627\u0644\u0648\u0631\u064A\u062F\u064A \u0627\u0644\u0623\u064A\u0633\u0631 \u2014 \u0644\u0630\u0644\u0643 \u0639\u0642\u062F\u0629 \u0641\u064A\u0631\u0634\u0648 \u064A\u0633\u0627\u0631\u064A\u0629.",
      "Left venous angle \u2014 hence Virchow node is left-sided."
    ),
    Q(
      "Lymph",
      "\u0623\u0643\u0628\u0631 \u0639\u0636\u0648 \u0644\u0645\u0641\u064A\u061F",
      "Largest lymphoid organ?",
      [["\u0627\u0644\u0644\u0648\u0632\u0629", "Tonsil"], ["\u0627\u0644\u0637\u062D\u0627\u0644", "Spleen"], ["\u0627\u0644\u0632\u0639\u062A\u0631\u064A\u0629", "Thymus"]],
      1,
      "\u0627\u0644\u0637\u062D\u0627\u0644 \u064A\u0631\u0634\u062D \u0627\u0644\u062F\u0645\u061B \u0627\u0644\u0639\u0642\u062F \u062A\u0631\u0634\u062D \u0627\u0644\u0644\u0645\u0641.",
      "Spleen filters blood; nodes filter lymph."
    ),
    Q(
      "Skin",
      "\u0642\u0637\u0627\u0639 C6 \u0627\u0644\u062C\u0644\u062F\u064A \u0639\u0646\u062F\u061F",
      "C6 dermatome is at?",
      [["\u0627\u0644\u0625\u0628\u0647\u0627\u0645", "Thumb"], ["\u0627\u0644\u062E\u0646\u0635\u0631", "Little finger"], ["\u0627\u0644\u0633\u0631\u0629", "Umbilicus"]],
      0,
      "C6 \u0625\u0628\u0647\u0627\u0645\u060C C8 \u062E\u0646\u0635\u0631\u060C T10 \u0633\u0631\u0629.",
      "C6 thumb, C8 little finger, T10 umbilicus."
    ),
    Q(
      "Skin",
      "\u062E\u0644\u0627\u064A\u0627 \u0645\u064A\u0631\u0643\u0644 \u0645\u0633\u0624\u0648\u0644\u0629 \u0639\u0646\u061F",
      "Merkel cells sense?",
      [["\u0627\u0644\u0627\u0647\u062A\u0632\u0627\u0632 \u0627\u0644\u0639\u0645\u064A\u0642", "Deep vibration"], ["\u0627\u0644\u0644\u0645\u0633 \u0627\u0644\u062F\u0642\u064A\u0642 \u0648\u0627\u0644\u0636\u063A\u0637 \u0627\u0644\u0645\u0633\u062A\u0645\u0631", "Fine touch / sustained pressure"], ["\u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0641\u0642\u0637", "Heat only"]],
      1,
      "\u0645\u064A\u0631\u0643\u0644 \u0641\u064A \u0627\u0644\u0628\u0634\u0631\u0629 \u0644\u0644\u0645\u0633 \u0627\u0644\u062F\u0642\u064A\u0642.",
      "Merkel cells in epidermis: fine touch."
    ),
    Q(
      "Joints",
      "\u0627\u0644\u063A\u0636\u0631\u0648\u0641 \u0627\u0644\u0647\u0644\u0627\u0644\u064A \u0627\u0644\u0625\u0646\u0633\u064A \u0623\u0643\u062B\u0631 \u0625\u0635\u0627\u0628\u0629 \u0644\u0623\u0646\u0647\u061F",
      "Medial meniscus tears more because it is?",
      [["\u0623\u0642\u0644 \u062D\u0631\u0643\u0629 \u0648\u0627\u0631\u062A\u0628\u0627\u0637\u064B\u0627 \u0628\u0627\u0644\u0631\u0628\u0627\u0637 \u0627\u0644\u062C\u0627\u0646\u0628\u064A \u0627\u0644\u0625\u0646\u0633\u064A", "Less mobile, attached to MCL"], ["\u0623\u0643\u0628\u0631 \u062D\u062C\u0645\u064B\u0627 \u0641\u0642\u0637", "Simply bigger"], ["\u0628\u0644\u0627 \u062F\u0645 \u0625\u0637\u0644\u0627\u0642\u064B\u0627", "Totally avascular"]],
      0,
      "\u062B\u0628\u0627\u062A\u0647 \u0627\u0644\u0646\u0633\u0628\u064A \u064A\u062C\u0639\u0644\u0647 \u064A\u064F\u062D\u0628\u0633 \u0628\u064A\u0646 \u0627\u0644\u0639\u0638\u0645\u062A\u064A\u0646.",
      "Its relative fixity traps it between the bones."
    ),
    Q(
      "Joints",
      "\u0645\u0641\u0635\u0644 \u0627\u0644\u0643\u062A\u0641 \u0646\u0648\u0639\u0647 \u0648\u0633\u0628\u0628 \u062E\u0644\u0639\u0647 \u0627\u0644\u0645\u062A\u0643\u0631\u0631\u061F",
      "Shoulder joint type and why it dislocates?",
      [["\u0643\u0631\u0648\u064A\u060C \u062A\u062C\u0648\u064A\u0641 \u0636\u062D\u0644 \u0645\u0642\u0627\u0628\u0644 \u0631\u0623\u0633 \u0643\u0628\u064A\u0631", "Ball-and-socket, shallow socket vs big head"], ["\u0631\u0632\u064A\u060C \u0623\u0631\u0628\u0637\u0629 \u0642\u0648\u064A\u0629", "Hinge, strong ligaments"], ["\u0633\u0631\u062C\u064A", "Saddle"]],
      0,
      "\u0627\u0644\u062D\u0631\u064A\u0629 \u0627\u0644\u0648\u0627\u0633\u0639\u0629 \u062B\u0645\u0646\u0647\u0627 \u0627\u0644\u062B\u0628\u0627\u062A.",
      "Wide mobility trades against stability."
    ),
    Q(
      "Female",
      "\u0647\u0631\u0645\u0648\u0646 \u0627\u0644\u0625\u0628\u0627\u0636\u0629 \u0627\u0644\u0645\u062D\u0641\u0632 LH \u064A\u0628\u0644\u063A \u0630\u0631\u0648\u062A\u0647\u061F",
      "LH surge occurs?",
      [["\u0642\u0628\u0644 \u0627\u0644\u0625\u0628\u0627\u0636\u0629 \u0628\u064A\u0648\u0645 \u062A\u0642\u0631\u064A\u0628\u064B\u0627", "About a day before ovulation"], ["\u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u062D\u064A\u0636", "During menses"], ["\u0628\u0639\u062F \u0627\u0644\u0648\u0644\u0627\u062F\u0629", "After delivery"]],
      0,
      "\u0630\u0631\u0648\u0629 LH \u062A\u0637\u0644\u0642 \u0627\u0644\u0628\u0648\u064A\u0636\u0629 \u0628\u0639\u062F 24-36 \u0633\u0627\u0639\u0629.",
      "LH surge releases the oocyte 24-36h later."
    ),
    Q(
      "Female",
      "\u0623\u0636\u064A\u0642 \u062C\u0632\u0621 \u0641\u064A \u0642\u0646\u0627\u0629 \u0627\u0644\u0648\u0644\u0627\u062F\u0629 \u0639\u0638\u0645\u064A\u064B\u0627\u061F",
      "Narrowest bony part of the birth canal?",
      [["\u0645\u062F\u062E\u0644 \u0627\u0644\u062D\u0648\u0636", "Pelvic inlet"], ["\u0645\u062E\u0631\u062C \u0627\u0644\u062D\u0648\u0636", "Pelvic outlet"], ["\u062A\u062C\u0648\u064A\u0641 \u0627\u0644\u062D\u0648\u0636", "Pelvic cavity"]],
      0,
      "\u0627\u0644\u0645\u062F\u062E\u0644 \u0623\u0636\u064A\u0642\u061B \u0631\u0623\u0633 \u0627\u0644\u062C\u0646\u064A\u0646 \u064A\u062A\u0643\u064A\u0641 \u0645\u0639\u0647.",
      "The inlet is narrowest; the fetal head moulds to it."
    ),
    Q(
      "Blood",
      "MCV \u0645\u0631\u062A\u0641\u0639 \u0645\u0639 Hb \u0645\u0646\u062E\u0641\u0636 \u0648\u0644\u0633\u0627\u0646 \u0623\u0645\u0644\u0633\u061F",
      "High MCV, low Hb, smooth tongue?",
      [["\u0646\u0642\u0635 \u062D\u062F\u064A\u062F", "Iron deficiency"], ["\u0646\u0642\u0635 B12/\u0641\u0648\u0644\u0627\u062A", "B12/folate deficiency"], ["\u062B\u0644\u0627\u0633\u064A\u0645\u064A\u0627", "Thalassemia"]],
      1,
      "\u0623\u0646\u064A\u0645\u064A\u0627 \u0643\u0628\u064A\u0631\u0629 \u0627\u0644\u0643\u0631\u064A\u0627\u062A.",
      "Macrocytic anemia."
    ),
    Q(
      "Blood",
      "\u0623\u0648\u0644 \u0645\u0627 \u064A\u0646\u0642\u0635 \u0641\u064A \u0627\u0644\u0646\u0632\u0641 \u0627\u0644\u062D\u0627\u062F \u0645\u062E\u0628\u0631\u064A\u064B\u0627\u061F",
      "First lab change in acute bleeding?",
      [["Hb \u0641\u0648\u0631\u064B\u0627", "Hb immediately"], ["\u0644\u0627 \u0634\u064A\u0621 \u0641\u0648\u0631\u064B\u0627 \u2014 Hb \u064A\u0646\u0642\u0635 \u0628\u0639\u062F \u062A\u0639\u0648\u064A\u0636 \u0627\u0644\u0633\u0648\u0627\u0626\u0644", "Nothing at once \u2014 Hb falls after fluid shift"], ["\u0627\u0644\u0635\u0641\u0627\u0626\u062D \u062A\u062E\u062A\u0641\u064A", "Platelets vanish"]],
      1,
      "\u0641\u0642\u062F \u062F\u0645 \u0643\u0627\u0645\u0644 \u0628\u0646\u0641\u0633 \u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0623\u0648\u0644\u064B\u0627.",
      "Whole blood is lost at the same concentration first."
    ),
    Q(
      "Terms",
      "\xABhepatectomy\xBB \u062A\u0639\u0646\u064A\u061F",
      "\u201CHepatectomy\u201D means?",
      [["\u0627\u0644\u062A\u0647\u0627\u0628 \u0643\u0628\u062F", "Liver inflammation"], ["\u0627\u0633\u062A\u0626\u0635\u0627\u0644 \u0643\u0628\u062F/\u062C\u0632\u0621 \u0645\u0646\u0647", "Liver resection"], ["\u062A\u0636\u062E\u0645 \u0643\u0628\u062F", "Liver enlargement"]],
      1,
      "hepato- \u0643\u0628\u062F + -ectomy \u0627\u0633\u062A\u0626\u0635\u0627\u0644.",
      "hepato- liver + -ectomy removal."
    ),
    Q(
      "Terms",
      "\xABdyspnea\xBB \u062A\u0639\u0646\u064A\u061F",
      "\u201CDyspnea\u201D means?",
      [["\u0639\u0633\u0631 \u062A\u0646\u0641\u0633", "Difficult breathing"], ["\u063A\u064A\u0627\u0628 \u062A\u0646\u0641\u0633", "Absent breathing"], ["\u062A\u0646\u0641\u0633 \u0633\u0631\u064A\u0639", "Fast breathing"]],
      0,
      "dys- \u0639\u0633\u0631 + -pnea \u062A\u0646\u0641\u0633.",
      "dys- difficult + -pnea breathing."
    ),
    Q(
      "Organs",
      "\u0627\u0644\u0646\u0641\u0631\u0648\u0646 \u064A\u0628\u062F\u0623 \u0628\u0640\u061F",
      "The nephron begins with?",
      [["\u0627\u0644\u0643\u0628\u064A\u0628\u0629 \u0648\u0645\u062D\u0641\u0638\u0629 \u0628\u0648\u0645\u0627\u0646", "Glomerulus + Bowman capsule"], ["\u062D\u0644\u0642\u0629 \u0647\u0646\u0644\u064A", "Loop of Henle"], ["\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u062C\u0627\u0645\u0639\u0629", "Collecting duct"]],
      0,
      "\u0627\u0644\u062A\u0631\u0634\u064A\u062D \u064A\u0628\u062F\u0623 \u0641\u064A \u0627\u0644\u0643\u0628\u064A\u0628\u0629.",
      "Filtration starts at the glomerulus."
    ),
    Q(
      "Organs",
      "ADH \u064A\u0639\u0645\u0644 \u0623\u0633\u0627\u0633\u064B\u0627 \u0639\u0644\u0649\u061F",
      "ADH acts mainly on?",
      [["\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u062C\u0627\u0645\u0639\u0629 \u0644\u0632\u064A\u0627\u062F\u0629 \u0625\u0639\u0627\u062F\u0629 \u0627\u0645\u062A\u0635\u0627\u0635 \u0627\u0644\u0645\u0627\u0621", "Collecting duct: more water reabsorption"], ["\u0627\u0644\u0643\u0628\u064A\u0628\u0629 \u0644\u0632\u064A\u0627\u062F\u0629 \u0627\u0644\u062A\u0631\u0634\u064A\u062D", "Glomerulus: more filtration"], ["\u0627\u0644\u0645\u062B\u0627\u0646\u0629", "Bladder"]],
      0,
      "ADH \u064A\u0631\u0643\u0632 \u0627\u0644\u0628\u0648\u0644.",
      "ADH concentrates urine."
    ),
    Q(
      "Organs",
      "\u0623\u0642\u0648\u0649 \u0639\u0636\u0644\u0629 \u062A\u0646\u0641\u0633\u064A\u0629\u061F",
      "Main muscle of inspiration?",
      [["\u0628\u064A\u0646 \u0627\u0644\u0636\u0644\u0648\u0639 \u0627\u0644\u062E\u0627\u0631\u062C\u064A\u0629", "External intercostals"], ["\u0627\u0644\u062D\u062C\u0627\u0628 \u0627\u0644\u062D\u0627\u062C\u0632", "Diaphragm"], ["\u0627\u0644\u0628\u0637\u0646\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u0642\u064A\u0645\u0629", "Rectus abdominis"]],
      1,
      "\u0627\u0644\u062D\u062C\u0627\u0628 \u064A\u0642\u0648\u0645 \u0628\u0645\u0639\u0638\u0645 \u0627\u0644\u062A\u0647\u0648\u064A\u0629 \u0627\u0644\u0647\u0627\u062F\u0626\u0629.",
      "Diaphragm does most quiet ventilation."
    ),
    Q(
      "Blood",
      "\u0641\u0635\u064A\u0644\u0629 AB+ \u062A\u0633\u062A\u0642\u0628\u0644 \u0645\u0646\u061F",
      "AB+ can receive from?",
      [["O- \u0641\u0642\u0637", "O- only"], ["\u0643\u0644 \u0627\u0644\u0641\u0635\u0627\u0626\u0644", "All groups"], ["AB+ \u0641\u0642\u0637", "AB+ only"]],
      1,
      "AB+ \u0645\u0633\u062A\u0642\u0628\u0644 \u0639\u0627\u0645 \u0644\u0644\u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062D\u0645\u0631\u0627\u0621.",
      "AB+ is the universal RBC recipient."
    ),
    Q(
      "Lymph",
      "\u0644\u0645\u0641 \u0627\u0644\u0623\u0645\u0639\u0627\u0621 \u0627\u0644\u062F\u0642\u064A\u0642\u0629 \u064A\u0633\u0645\u0649\u061F",
      "Intestinal lymph is called?",
      [["\u0643\u064A\u0644\u0648\u0633", "Chyle"], ["\u0628\u0644\u0627\u0632\u0645\u0627", "Plasma"], ["\u0645\u0635\u0644", "Serum"]],
      0,
      "\u063A\u0646\u064A \u0628\u0627\u0644\u062F\u0647\u0648\u0646 \u0641\u064A\u0628\u062F\u0648 \u062D\u0644\u064A\u0628\u064A\u064B\u0627.",
      "Fat-rich, hence milky."
    ),
    Q(
      "Joints",
      "\u0633\u0627\u0626\u0644 \u0627\u0644\u0645\u0641\u0635\u0644 \u0627\u0644\u0632\u0644\u064A\u0644\u064A \u0648\u0638\u064A\u0641\u062A\u0647\u061F",
      "Synovial fluid function?",
      [["\u062A\u0632\u064A\u064A\u062A \u0648\u062A\u063A\u0630\u064A\u0629 \u0627\u0644\u063A\u0636\u0631\u0648\u0641", "Lubrication + cartilage nutrition"], ["\u062A\u062C\u0644\u0637", "Clotting"], ["\u0646\u0642\u0644 \u0623\u0643\u0633\u062C\u064A\u0646", "Oxygen transport"]],
      0,
      "\u0627\u0644\u063A\u0636\u0631\u0648\u0641 \u0628\u0644\u0627 \u0623\u0648\u0639\u064A\u0629 \u0641\u064A\u062A\u063A\u0630\u0649 \u0645\u0646\u0647.",
      "Avascular cartilage feeds from it."
    ),
    Q(
      "Female",
      "\u062C\u0633\u0645 \u0623\u0635\u0641\u0631 \u064A\u0641\u0631\u0632 \u0623\u0633\u0627\u0633\u064B\u0627\u061F",
      "Corpus luteum secretes mainly?",
      [["\u0625\u0633\u062A\u0631\u0648\u062C\u064A\u0646 \u0641\u0642\u0637", "Estrogen only"], ["\u0628\u0631\u0648\u062C\u0633\u062A\u0631\u0648\u0646", "Progesterone"], ["LH", "LH"]],
      1,
      "\u0627\u0644\u0628\u0631\u0648\u062C\u0633\u062A\u0631\u0648\u0646 \u064A\u062C\u0647\u0632 \u0628\u0637\u0627\u0646\u0629 \u0627\u0644\u0631\u062D\u0645.",
      "Progesterone prepares the endometrium."
    ),
    Q(
      "Skin",
      "\u0623\u0633\u0645\u0643 \u062C\u0644\u062F \u0641\u064A \u0627\u0644\u062C\u0633\u0645\u061F",
      "Thickest skin is on the?",
      [["\u0627\u0644\u062C\u0641\u0646", "Eyelid"], ["\u0631\u0627\u062D\u0629 \u0627\u0644\u064A\u062F \u0648\u0628\u0627\u0637\u0646 \u0627\u0644\u0642\u062F\u0645", "Palms and soles"], ["\u0627\u0644\u0638\u0647\u0631", "Back"]],
      1,
      "\u062C\u0644\u062F \u0633\u0645\u064A\u0643 \u0628\u0644\u0627 \u0634\u0639\u0631 \u0641\u064A \u0627\u0644\u0631\u0627\u062D\u0629 \u0648\u0627\u0644\u0628\u0627\u0637\u0646.",
      "Thick hairless skin on palms/soles."
    )
  ];
  function extendEval() {
    var V = window.__apexV5237;
    if (!V || V._apex238) return;
    V._apex238 = true;
    EXTRA_ROOTS.forEach(function(r) {
      if (!V.ROOTS.some(function(x) {
        return x[0] === r[0];
      })) V.ROOTS.push(r);
    });
    EXTRA_Q.forEach(function(q) {
      V.EXAM_Q.push(q);
    });
  }
  function ensureChip() {
    var tools = document.querySelector(".an-root .an-oldtools .apex235-tools");
    if (!tools || tools.dataset.apex238) return;
    tools.dataset.apex238 = "1";
    var chip = btn(L("\u{1F9E9} \u062C\u0630\u0648\u0631 \u0648\u0623\u0633\u0626\u0644\u0629 \u0645\u0648\u0633\u0639\u0629", "\u{1F9E9} More roots & questions"), function() {
      extendEval();
      var V = window.__apexV5237;
      var root = document.querySelector(".an-root");
      var old = root.querySelector(".apex238-sheet");
      if (old) old.remove();
      var sheet = el("section", "apex235-sheet apex238-sheet");
      var head = el("div", "apex235-head");
      head.append(
        el("b", null, L("\u{1F9E9} \u0639\u0644\u0627\u062C \u0627\u0644\u062A\u0642\u064A\u064A\u0645: \u062C\u0630\u0648\u0631 \u0648\u0623\u0633\u0626\u0644\u0629", "\u{1F9E9} Evaluation treatment: roots & questions")),
        btn(L("\u2715 \u0625\u063A\u0644\u0627\u0642", "\u2715 Close"), function() {
          sheet.remove();
          sync();
        })
      );
      var body = el("div", "apex235-body");
      body.append(el("p", "small", L(
        "\u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0643\u0627\u0646\u062A 3.5 \u0648\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 6: \u0627\u0644\u062C\u0630\u0648\u0631 \u0627\u0644\u0622\u0646 " + V.ROOTS.length + " \u0648\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0645\u062E\u062A\u0644\u0637\u0629 " + V.EXAM_Q.length + "\u060C \u0648\u0627\u0644\u0634\u0631\u062D \u0641\u064A \u0644\u0648\u062D\u0629 \u0645\u062D\u062C\u0648\u0632\u0629 \u0644\u0627 \u062A\u063A\u0637\u064A \u0627\u0644\u0645\u062C\u0633\u0645.",
        "Terminology was 3.5, exams 6: roots now " + V.ROOTS.length + ", mixed questions " + V.EXAM_Q.length + ", in a reserved panel that never covers the model."
      )));
      var row = el("div", "an-act");
      row.append(
        btn(L("\u{1F524} \u0641\u0643\u0651\u0643 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A", "\u{1F524} Terminology"), function() {
          sheet.remove();
          V.terms();
          sync();
        }),
        btn(L("\u{1F4DD} \u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u062E\u062A\u0644\u0637 40", "\u{1F4DD} Mixed exam 40"), function() {
          sheet.remove();
          V.mixedExam();
          sync();
        })
      );
      body.append(row);
      sheet.append(head, body);
      root.append(sheet);
      sync();
    });
    chip.classList.add("apex237-chip");
    var collapse = tools.querySelector(".apex235-collapse");
    tools.insertBefore(chip, collapse || null);
  }
  var syncQueued = false;
  function queueSync() {
    if (syncQueued) return;
    syncQueued = true;
    setTimeout(function() {
      syncQueued = false;
      extendEval();
      ensureChip();
      sync();
    }, 60);
  }
  var mo = new MutationObserver(function(muts) {
    if (!document.body.classList.contains("anatomy-route")) return;
    var relevant = muts.some(function(m) {
      var t = m.target;
      if (t && t.closest && t.closest(".apex238-panel")) {
        return [...m.addedNodes].some(function(n) {
          return n.nodeType === 1 && n.matches && n.matches(".apex235-sheet,.modal-back");
        });
      }
      return true;
    });
    if (relevant) queueSync();
  });
  function boot() {
    extendEval();
    ensureChip();
    sync();
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
    addEventListener("hashchange", function() {
      setTimeout(sync, 80);
    });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot);
  else boot();
  window.__apexV5238 = {
    sync,
    occlusionAudit,
    refit,
    extraRoots: EXTRA_ROOTS.length,
    extraQ: EXTRA_Q.length
  };
})();
(function() {
  "use strict";
  function lang() {
    return (document.documentElement.lang || "ar").indexOf("ar") === 0 ? "ar" : "en";
  }
  function L(ar, en) {
    return lang() === "ar" ? ar : en;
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
  function sync() {
    if (window.__apexV5238) window.__apexV5238.sync();
  }
  var SYSTEMS_FN = [
    ["skeleton", "\u{1F9B4} \u0627\u0644\u0647\u064A\u0643\u0644 \u0627\u0644\u0639\u0638\u0645\u064A", "\u{1F9B4} Skeleton", "\u0627\u0644\u062F\u0639\u0645 \u0648\u0627\u0644\u062D\u0645\u0627\u064A\u0629 \u0648\u0627\u0644\u062D\u0631\u0643\u0629 \u0645\u0639 \u0627\u0644\u0639\u0636\u0644\u0627\u062A\u060C \u0625\u0646\u062A\u0627\u062C \u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u062F\u0645 \u0641\u064A \u0627\u0644\u0646\u0642\u064A\u060C \u0645\u062E\u0632\u0646 \u0643\u0627\u0644\u0633\u064A\u0648\u0645 \u0648\u0641\u0648\u0633\u0641\u0627\u062A.", "Support, protection, movement with muscles, blood-cell production in marrow, calcium store.", "206 \u0639\u0638\u0645\u0629 \u0639\u0646\u062F \u0627\u0644\u0628\u0627\u0644\u063A \xB7 \u0625\u0646\u062A\u0627\u062C \u2248200 \u0645\u0644\u064A\u0627\u0631 \u0643\u0631\u064A\u0629 \u062D\u0645\u0631\u0627\u0621/\u064A\u0648\u0645", "\u0627\u0644\u0639\u0638\u0645 \u0646\u0633\u064A\u062C \u062D\u064A \u064A\u062A\u062C\u062F\u062F\u060C \u0644\u0627 \u0647\u064A\u0643\u0644 \u0645\u064A\u062A.", "Bone is living, remodelling tissue.", "all"],
    ["muscles", "\u{1F4AA} \u0627\u0644\u0639\u0636\u0644\u0627\u062A", "\u{1F4AA} Muscles", "\u0627\u0644\u062D\u0631\u0643\u0629 \u0648\u0627\u0644\u0648\u0636\u0639\u064A\u0629 \u0648\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0648\u0636\u062E \u0627\u0644\u062F\u0645 \u0627\u0644\u0648\u0631\u064A\u062F\u064A \u0628\u0645\u0636\u062E\u0629 \u0627\u0644\u0633\u0627\u0642.", "Movement, posture, heat, venous return via calf pump.", "\u224840% \u0645\u0646 \u0648\u0632\u0646 \u0627\u0644\u062C\u0633\u0645 \xB7 \u0623\u0643\u062B\u0631 \u0645\u0646 600 \u0639\u0636\u0644\u0629 \u0647\u064A\u0643\u0644\u064A\u0629", "\u0627\u0644\u0639\u0636\u0644\u0629 \u062A\u0633\u062D\u0628 \u0641\u0642\u0637\u060C \u0644\u0627 \u062A\u062F\u0641\u0639 \u2014 \u0644\u0630\u0644\u0643 \u062A\u0648\u062C\u062F \u0645\u0636\u0627\u062F\u0627\u062A.", "Muscles only pull, never push \u2014 hence antagonists.", "all"],
    ["joints", "\u{1F9B5} \u0627\u0644\u0645\u0641\u0627\u0635\u0644", "\u{1F9B5} Joints", "\u0627\u0644\u0633\u0645\u0627\u062D \u0628\u0627\u0644\u062D\u0631\u0643\u0629 \u0628\u062F\u0631\u062C\u0627\u062A \u0645\u0636\u0628\u0648\u0637\u0629 \u0648\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u062D\u0645\u0644\u060C \u0648\u0627\u0644\u0633\u0627\u0626\u0644 \u0627\u0644\u0632\u0644\u064A\u0644\u064A \u064A\u0632\u064A\u062A \u0648\u064A\u063A\u0630\u064A \u0627\u0644\u063A\u0636\u0631\u0648\u0641.", "Controlled movement and load distribution; synovial fluid lubricates and feeds cartilage.", "\u0627\u0644\u0631\u0643\u0628\u0629 \u0623\u0643\u0628\u0631 \u0645\u0641\u0635\u0644 \xB7 \u0627\u0644\u063A\u0636\u0631\u0648\u0641 \u0628\u0644\u0627 \u0623\u0648\u0639\u064A\u0629", "ACL \u064A\u0645\u0646\u0639 \u0627\u0646\u0632\u0644\u0627\u0642 \u0627\u0644\u0638\u0646\u0628\u0648\u0628 \u0644\u0644\u0623\u0645\u0627\u0645\u060C PCL \u0644\u0644\u062E\u0644\u0641.", "ACL stops tibia sliding forward, PCL backward.", "joints"],
    ["cardiovascular", "\u2764\uFE0F \u0627\u0644\u0642\u0644\u0628 \u0648\u0627\u0644\u0623\u0648\u0639\u064A\u0629", "\u2764\uFE0F Cardiovascular", "\u0636\u062E \u0627\u0644\u062F\u0645: \u0623\u0643\u0633\u062C\u064A\u0646 \u0648\u063A\u0630\u0627\u0621 \u0648\u0647\u0631\u0645\u0648\u0646\u0627\u062A \u0644\u0644\u062E\u0644\u0627\u064A\u0627\u060C \u0648\u0641\u0636\u0644\u0627\u062A CO\u2082 \u0644\u0644\u062E\u0627\u0631\u062C\u060C \u0648\u062A\u0646\u0638\u064A\u0645 \u0627\u0644\u0636\u063A\u0637 \u0648\u0627\u0644\u062D\u0631\u0627\u0631\u0629.", "Pumps blood: O\u2082, nutrients, hormones to cells; CO\u2082 and waste out; pressure and heat regulation.", "\u0646\u062A\u0627\u062C \u22485 \u0644\u062A\u0631/\u062F\u0642\u064A\u0642\u0629 \u0631\u0627\u062D\u0629 \xB7 70 \u0645\u0644 \xD7 72 \u0646\u0628\u0636\u0629 \xB7 \u0636\u063A\u0637 120/80", "\u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0631\u0626\u0648\u064A \u064A\u062D\u0645\u0644 \u062F\u0645\u064B\u0627 \u063A\u064A\u0631 \u0645\u0624\u0643\u0633\u062C.", "Pulmonary artery carries deoxygenated blood.", "heart"],
    ["nervous", "\u{1F9E0} \u0627\u0644\u0623\u0639\u0635\u0627\u0628", "\u{1F9E0} Nervous", "\u0627\u0633\u062A\u0642\u0628\u0627\u0644 \u0627\u0644\u0645\u0646\u0628\u0647\u0627\u062A \u0648\u0645\u0639\u0627\u0644\u062C\u062A\u0647\u0627 \u0648\u0627\u0644\u0627\u0633\u062A\u062C\u0627\u0628\u0629: \u062D\u0633\u060C \u062D\u0631\u0643\u0629\u060C \u0630\u0627\u0643\u0631\u0629\u060C \u0648\u062A\u0646\u0633\u064A\u0642 \u0643\u0644 \u0627\u0644\u0623\u062C\u0647\u0632\u0629.", "Sensing, processing, responding: sensation, movement, memory, coordination.", "\u224886 \u0645\u0644\u064A\u0627\u0631 \u0639\u0635\u0628\u0648\u0646 \xB7 \u0625\u0634\u0627\u0631\u0627\u062A \u062D\u062A\u0649 120 \u0645/\u062B\u0627\u0646\u064A\u0629", "\u0627\u0644\u0645\u0627\u062F\u0629 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0623\u0644\u064A\u0627\u0641 \u0645\u063A\u0637\u0627\u0629 \u0628\u0627\u0644\u0645\u064A\u0644\u064A\u0646\u060C \u0627\u0644\u0631\u0645\u0627\u062F\u064A\u0629 \u0623\u062C\u0633\u0627\u0645 \u062E\u0644\u0627\u064A\u0627.", "White matter is myelinated fibres; grey is cell bodies.", "nervous"],
    ["digestive", "\u{1F37D} \u0627\u0644\u0647\u0636\u0645\u064A", "\u{1F37D} Digestive", "\u062A\u0641\u0643\u064A\u0643 \u0627\u0644\u0637\u0639\u0627\u0645 \u0645\u064A\u0643\u0627\u0646\u064A\u0643\u064A\u064B\u0627 \u0648\u0643\u064A\u0645\u064A\u0627\u0626\u064A\u064B\u0627 \u0648\u0627\u0645\u062A\u0635\u0627\u0635 \u0627\u0644\u063A\u0630\u0627\u0621 \u0648\u0627\u0644\u0645\u0627\u0621 \u0648\u0637\u0631\u062D \u0627\u0644\u0641\u0636\u0644\u0627\u062A.", "Mechanical and chemical breakdown, absorption of nutrients and water, waste excretion.", "\u0637\u0648\u0644 \u0627\u0644\u0642\u0646\u0627\u0629 \u22489 \u0623\u0645\u062A\u0627\u0631 \xB7 \u0627\u0645\u062A\u0635\u0627\u0635 \u0645\u0639\u0638\u0645 \u0627\u0644\u063A\u0630\u0627\u0621 \u0641\u064A \u0627\u0644\u0635\u0627\u0626\u0645", "\u0627\u0644\u0639\u0635\u0627\u0631\u0629 \u0627\u0644\u0635\u0641\u0631\u0627\u0648\u064A\u0629 \u062A\u0633\u062A\u062D\u0644\u0628 \u0627\u0644\u062F\u0647\u0646\u060C \u0644\u0627 \u062A\u0647\u0636\u0645\u0647 \u0643\u064A\u0645\u064A\u0627\u0626\u064A\u064B\u0627.", "Bile emulsifies fat; it does not chemically digest it.", "digestive"],
    ["respiratory", "\u{1FAC1} \u0627\u0644\u062A\u0646\u0641\u0633\u064A", "\u{1FAC1} Respiratory", "\u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u063A\u0627\u0632\u0627\u062A: O\u2082 \u0644\u0644\u062F\u0627\u062E\u0644 \u0648CO\u2082 \u0644\u0644\u062E\u0627\u0631\u062C\u060C \u0648\u062A\u0646\u0638\u064A\u0645 \u062D\u0645\u0648\u0636\u0629 \u0627\u0644\u062F\u0645 \u0648\u0627\u0644\u0635\u0648\u062A.", "Gas exchange: O\u2082 in, CO\u2082 out; acid-base balance and voice.", "\u062D\u062C\u0645 \u0645\u062F\u064A \u2248500 \u0645\u0644 \xB7 PaO\u2082 \u2248100 mmHg", "\u0627\u0644\u062D\u062C\u0627\u0628 \u0627\u0644\u062D\u0627\u062C\u0632 \u0639\u0636\u0644\u0629 \u0627\u0644\u0634\u0647\u064A\u0642 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629.", "Diaphragm is the main inspiratory muscle.", "respiratory"],
    ["urinary", "\u{1FAD8} \u0627\u0644\u0628\u0648\u0644\u064A", "\u{1FAD8} Urinary", "\u062A\u0631\u0634\u064A\u062D \u0627\u0644\u062F\u0645 \u0648\u062A\u0646\u0638\u064A\u0645 \u0627\u0644\u0645\u0627\u0621 \u0648\u0627\u0644\u0623\u0645\u0644\u0627\u062D \u0648\u0627\u0644\u0636\u063A\u0637 \u0648\u0627\u0644\u062D\u0645\u0648\u0636\u0629 \u0648\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0625\u0631\u064A\u062B\u0631\u0648\u0628\u0648\u064A\u062A\u064A\u0646 \u0648\u0641\u064A\u062A\u0627\u0645\u064A\u0646 D \u0627\u0644\u0646\u0634\u0637.", "Filters blood; regulates water, salts, pressure, pH; makes erythropoietin and active vitamin D.", "GFR \u2248125 \u0645\u0644/\u062F\u0642\u064A\u0642\u0629 \xB7 \u0628\u0648\u0644 \u22481.5 \u0644\u062A\u0631/\u064A\u0648\u0645", "ADH \u064A\u0631\u0643\u0632 \u0627\u0644\u0628\u0648\u0644 \u0641\u064A \u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u062C\u0627\u0645\u0639\u0629.", "ADH concentrates urine in the collecting duct.", "urinary"],
    ["lymphatic", "\u{1F33F} \u0627\u0644\u0644\u0645\u0641\u064A", "\u{1F33F} Lymphatic", "\u062A\u0635\u0631\u064A\u0641 \u0627\u0644\u0633\u0627\u0626\u0644 \u0627\u0644\u062E\u0644\u0627\u0644\u064A\u060C \u0627\u0645\u062A\u0635\u0627\u0635 \u062F\u0647\u0648\u0646 \u0627\u0644\u0623\u0645\u0639\u0627\u0621\u060C \u0648\u0627\u0644\u0645\u0646\u0627\u0639\u0629 \u0639\u0628\u0631 \u0627\u0644\u0639\u0642\u062F \u0648\u0627\u0644\u0637\u062D\u0627\u0644 \u0648\u0627\u0644\u0632\u0639\u062A\u0631\u064A\u0629.", "Drains interstitial fluid, absorbs intestinal fat, immunity via nodes, spleen, thymus.", "\u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062C 3 \u0639\u0646\u0627\u0635\u0631 \u0641\u0642\u0637 (\u0645\u0639\u0644\u0646) \xB7 \u0644\u0645\u0641 \u22482-3 \u0644\u062A\u0631/\u064A\u0648\u0645", "\u0643\u0644 \u0644\u0645\u0641 \u0645\u0627 \u062A\u062D\u062A \u0627\u0644\u062D\u062C\u0627\u0628 \u0625\u0644\u0649 \u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0635\u062F\u0631\u064A\u0629.", "All lymph below the diaphragm goes to the thoracic duct.", "lymphatic"],
    ["sensory", "\u{1F441} \u0627\u0644\u062D\u0633\u064A", "\u{1F441} Sensory", "\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0636\u0648\u0621 \u0648\u0627\u0644\u0635\u0648\u062A \u0648\u0627\u0644\u0644\u0645\u0633 \u0648\u0627\u0644\u062A\u0630\u0648\u0642 \u0648\u0627\u0644\u0634\u0645 \u0625\u0644\u0649 \u0625\u0634\u0627\u0631\u0627\u062A \u0639\u0635\u0628\u064A\u0629.", "Converts light, sound, touch, taste, smell into neural signals.", "\u0627\u0644\u0642\u0631\u0646\u064A\u0629 \u0623\u0642\u0648\u0649 \u0633\u0637\u062D \u0627\u0646\u0643\u0633\u0627\u0631 \u0641\u064A \u0627\u0644\u0639\u064A\u0646", "\u0627\u0644\u0639\u062F\u0633\u0629 \u0644\u0644\u0636\u0628\u0637 \u0627\u0644\u062F\u0642\u064A\u0642\u060C \u0644\u0627 \u0623\u0642\u0648\u0649 \u0627\u0646\u0643\u0633\u0627\u0631.", "Lens fine-tunes; cornea refracts most.", "sensory"],
    ["endocrine", "\u{1F9EA} \u0627\u0644\u0635\u0645\u0627\u0621", "\u{1F9EA} Endocrine", "\u0631\u0633\u0627\u0626\u0644 \u0647\u0631\u0645\u0648\u0646\u064A\u0629 \u0628\u0637\u064A\u0626\u0629 \u0637\u0648\u064A\u0644\u0629 \u0627\u0644\u0623\u062B\u0631: \u0646\u0645\u0648\u060C \u0623\u064A\u0636\u060C \u0633\u0643\u0631\u060C \u0636\u063A\u0637\u060C \u062A\u0643\u0627\u062B\u0631\u060C \u0628\u062A\u063A\u0630\u064A\u0629 \u0631\u0627\u062C\u0639\u0629.", "Slow, long-lasting hormonal messages: growth, metabolism, glucose, pressure, reproduction, with feedback.", "\u0627\u0644\u0625\u0646\u0633\u0648\u0644\u064A\u0646 \u064A\u062E\u0641\u0636 \u0627\u0644\u0633\u0643\u0631\u060C \u0627\u0644\u062C\u0644\u0648\u0643\u0627\u062C\u0648\u0646 \u064A\u0631\u0641\u0639\u0647", "\u0627\u0644\u0647\u0631\u0645\u0648\u0646 \u064A\u0639\u0645\u0644 \u0639\u0644\u0649 \u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A\u0647 \u0641\u0642\u0637 \u0645\u0647\u0645\u0627 \u0627\u0646\u062A\u0634\u0631.", "A hormone acts only where its receptors are.", "endocrine"],
    ["skin", "\u{1F9F4} \u0627\u0644\u062C\u0644\u062F", "\u{1F9F4} Skin", "\u062D\u0627\u062C\u0632 \u062D\u0645\u0627\u064A\u0629\u060C \u062A\u0646\u0638\u064A\u0645 \u062D\u0631\u0627\u0631\u0629\u060C \u0625\u062D\u0633\u0627\u0633\u060C \u0641\u064A\u062A\u0627\u0645\u064A\u0646 D\u060C \u0648\u0645\u0646\u0639 \u0641\u0642\u062F \u0627\u0644\u0645\u0627\u0621.", "Protective barrier, temperature regulation, sensation, vitamin D, water-loss prevention.", "\u0623\u0643\u0628\u0631 \u0639\u0636\u0648 \u22482 \u0645\xB2 \xB7 \u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062C 3 \u0639\u0646\u0627\u0635\u0631 (\u0645\u0639\u0644\u0646)", "\u0627\u0644\u0628\u0634\u0631\u0629 \u0628\u0644\u0627 \u0623\u0648\u0639\u064A\u0629 \u0648\u062A\u062A\u063A\u0630\u0649 \u0628\u0627\u0644\u0627\u0646\u062A\u0634\u0627\u0631.", "Epidermis is avascular, fed by diffusion.", "skin"],
    ["lower-exact", "\u{1F9B5} \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0627\u0644\u062F\u0642\u064A\u0642", "\u{1F9B5} Lower limb exact", "\u0623\u0639\u0635\u0627\u0628 \u0648\u0623\u0631\u0628\u0637\u0629 \u0648\u0647\u0644\u0627\u0644\u0627\u062A \u0648\u0644\u0641\u0627\u0641\u0629 \u0648\u0639\u0642\u062F \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0645\u0631\u062C\u0639 \u0633\u0627\u0645\u062D \u062F\u0648\u0632 \u0635\u0641\u062D\u0629 \u0628\u0635\u0641\u062D\u0629.", "Lower-limb nerves, ligaments, menisci, fascia, nodes linked page-by-page to the Sameh Doss reference.", "142 \u062F\u0631\u0633\u064B\u0627 \xB7 133 \u0641\u0639\u0644\u064A/8 \u0628\u062F\u064A\u0644 \u0645\u0639\u0644\u0646/1 \u063A\u0627\u0626\u0628", "\u0627\u0644\u0628\u062F\u064A\u0644 \u0627\u0644\u0645\u0639\u0644\u0646 \u0644\u064A\u0633 \u062A\u0637\u0627\u0628\u0642\u064B\u0627 \u2014 \u0627\u0642\u0631\u0623 \u0627\u0644\u062A\u0633\u0645\u064A\u0629.", "A declared proxy is not an exact match \u2014 read the label.", "lower-exact"]
  ];
  var STATIONS = [
    [0, "\u{1FA78} \u0623\u0648\u0631\u062F\u0629 \u0627\u0644\u062C\u0633\u0645 \u2014 \u062F\u0645 \u0641\u0642\u064A\u0631 \u0628\u0627\u0644\u0623\u0643\u0633\u062C\u064A\u0646 \u0639\u0627\u0626\u062F", "\u{1FA78} Body veins \u2014 oxygen-poor blood returning"],
    [0.14, "\u0627\u0644\u0623\u0630\u064A\u0646 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u064A\u0633\u062A\u0642\u0628\u0644 \u0645\u0646 \u0627\u0644\u0623\u062C\u0648\u0641\u064A\u0646", "Right atrium \u2014 receives from venae cavae"],
    [0.28, "\u0627\u0644\u0628\u0637\u064A\u0646 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u064A\u0636\u062E \u0644\u0644\u0631\u0626\u062A\u064A\u0646 (25/5)", "Right ventricle \u2014 pumps to lungs (25/5)"],
    [0.42, "\u{1FAC1} \u0627\u0644\u0631\u0626\u062A\u0627\u0646 \u2014 O\u2082 \u064A\u062F\u062E\u0644 \u0648CO\u2082 \u064A\u062E\u0631\u062C", "\u{1FAC1} Lungs \u2014 O\u2082 in, CO\u2082 out"],
    [0.58, "\u0627\u0644\u0623\u0630\u064A\u0646 \u0627\u0644\u0623\u064A\u0633\u0631 \u2014 \u062F\u0645 \u0645\u0624\u0643\u0633\u062C \u0645\u0646 \u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u0627\u0644\u0631\u0626\u0648\u064A\u0629", "Left atrium \u2014 oxygenated blood from pulmonary veins"],
    [0.7, "\u0627\u0644\u0628\u0637\u064A\u0646 \u0627\u0644\u0623\u064A\u0633\u0631 \u2014 \u0623\u0642\u0648\u0649 \u0636\u062E (120/80)", "Left ventricle \u2014 strongest pump (120/80)"],
    [0.84, "\u{1F534} \u0627\u0644\u0623\u0628\u0647\u0631 \u0648\u0627\u0644\u0634\u0631\u0627\u064A\u064A\u0646 \u2014 \u062A\u0648\u0632\u064A\u0639 \u0644\u0644\u062C\u0633\u0645", "\u{1F534} Aorta & arteries \u2014 distribution"],
    [0.94, "\u{1F9EC} \u0627\u0644\u0634\u0639\u064A\u0631\u0627\u062A \u2014 \u062A\u0628\u0627\u062F\u0644 \u0645\u0639 \u0627\u0644\u062E\u0644\u0627\u064A\u0627", "\u{1F9EC} Capillaries \u2014 exchange with cells"]
  ];
  var PATH = [
    [0.08, 0.78],
    [0.3, 0.62],
    [0.38, 0.5],
    [0.38, 0.72],
    [0.2, 0.3],
    [0.08, 0.18],
    [0.3, 0.3],
    [0.55, 0.42],
    [0.62, 0.66],
    [0.78, 0.3],
    [0.92, 0.18],
    [0.92, 0.78],
    [0.55, 0.86],
    [0.08, 0.78]
  ];
  function pathPoint(t) {
    var seg = PATH.length - 1, x = (t % 1 + 1) % 1 * seg, i = Math.floor(x), f = x - i;
    var a = PATH[i], b = PATH[Math.min(seg, i + 1)];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  function stationAt(t) {
    var s = STATIONS[0];
    STATIONS.forEach(function(x) {
      if (t >= x[0]) s = x;
    });
    return s;
  }
  var raf = 0;
  var LIVING = {
    skeleton: [["\u0646\u0642\u064A \u0627\u0644\u0639\u0638\u0645 \u064A\u0646\u062A\u062C \u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u062F\u0645", "Marrow makes blood cells"], ["\u0643\u0627\u0644\u0633\u064A\u0648\u0645 \u064A\u062F\u062E\u0644 \u0648\u064A\u062E\u0631\u062C \u0645\u0646 \u0627\u0644\u0639\u0638\u0645", "Calcium in and out of bone"], ["\u0627\u0644\u0639\u0638\u0645 \u064A\u062A\u062C\u062F\u062F \u0628\u0627\u0633\u062A\u0645\u0631\u0627\u0631", "Bone constantly remodels"]],
    muscles: [["\u0625\u0634\u0627\u0631\u0629 \u0639\u0635\u0628\u064A\u0629 \u062A\u0635\u0644 \u0627\u0644\u0639\u0636\u0644\u0629", "Nerve signal reaches muscle"], ["\u0627\u0644\u0633\u0627\u0631\u0643\u0648\u0645\u064A\u0631 \u064A\u0642\u0635\u0631 \u2014 \u0627\u0646\u0642\u0628\u0627\u0636", "Sarcomere shortens \u2014 contraction"], ["\u0627\u0633\u062A\u0631\u062E\u0627\u0621 \u0628\u0639\u0648\u062F\u0629 \u0627\u0644\u0643\u0627\u0644\u0633\u064A\u0648\u0645", "Relaxation as calcium returns"]],
    joints: [["\u0627\u0644\u0645\u0641\u0635\u0644 \u064A\u0646\u062B\u0646\u064A \u0648\u064A\u0646\u0628\u0633\u0637", "Joint flexes and extends"], ["\u0627\u0644\u0633\u0627\u0626\u0644 \u0627\u0644\u0632\u0644\u064A\u0644\u064A \u064A\u0632\u064A\u062A \u0627\u0644\u063A\u0636\u0631\u0648\u0641", "Synovial fluid lubricates cartilage"], ["\u0627\u0644\u0623\u0631\u0628\u0637\u0629 \u062A\u062B\u0628\u062A \u0648\u062A\u0645\u0646\u0639 \u0627\u0644\u062E\u0644\u0639", "Ligaments stabilise"]],
    cardiovascular: [["\u0627\u0644\u0642\u0644\u0628 \u064A\u0636\u062E \u2014 \u0645\u0648\u062C\u0629 \u0646\u0628\u0636", "Heart pumps \u2014 pulse wave"], ["\u0627\u0644\u0636\u063A\u0637 \u064A\u0646\u062A\u0642\u0644 \u0641\u064A \u0627\u0644\u0634\u0631\u0627\u064A\u064A\u0646", "Pressure travels in arteries"], ["\u0627\u0644\u062F\u0645 \u064A\u0639\u0648\u062F \u0628\u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u0648\u0627\u0644\u0635\u0645\u0627\u0645\u0627\u062A", "Veins and valves return blood"]],
    nervous: [["\u0645\u0646\u0628\u0647 \u064A\u0648\u0644\u062F \u0625\u0634\u0627\u0631\u0629", "Stimulus fires a signal"], ["\u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u062A\u0642\u0641\u0632 \u0639\u0644\u0649 \u0627\u0644\u0645\u062D\u0648\u0631", "Signal jumps along the axon"], ["\u0645\u0634\u0628\u0643 \u064A\u0646\u0642\u0644 \u0644\u0644\u062E\u0644\u064A\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629", "Synapse passes it on"]],
    digestive: [["\u0627\u0644\u0637\u0639\u0627\u0645 \u064A\u062A\u062D\u0631\u0643 \u0628\u0627\u0644\u062A\u0645\u0639\u062C", "Food moves by peristalsis"], ["\u0625\u0646\u0632\u064A\u0645\u0627\u062A \u062A\u0641\u0643\u0643 \u0627\u0644\u063A\u0630\u0627\u0621", "Enzymes break food down"], ["\u0627\u0644\u0627\u0645\u062A\u0635\u0627\u0635 \u0625\u0644\u0649 \u0627\u0644\u062F\u0645", "Absorption into blood"]],
    respiratory: [["\u0634\u0647\u064A\u0642 \u2014 \u0647\u0648\u0627\u0621 \u064A\u062F\u062E\u0644", "Inhale \u2014 air in"], ["\u062A\u0628\u0627\u062F\u0644 \u063A\u0627\u0632\u0627\u062A \u0641\u064A \u0627\u0644\u062D\u0648\u064A\u0635\u0644\u0627\u062A", "Gas exchange in alveoli"], ["\u0632\u0641\u064A\u0631 \u2014 CO\u2082 \u064A\u062E\u0631\u062C", "Exhale \u2014 CO\u2082 out"]],
    urinary: [["\u0627\u0644\u062F\u0645 \u064A\u062F\u062E\u0644 \u0627\u0644\u0643\u0628\u064A\u0628\u0629", "Blood enters the glomerulus"], ["\u062A\u0631\u0634\u064A\u062D: \u0645\u0627\u0621 \u0648\u0623\u0645\u0644\u0627\u062D \u0648\u0641\u0636\u0644\u0627\u062A", "Filtration: water, salts, waste"], ["\u0625\u0639\u0627\u062F\u0629 \u0627\u0645\u062A\u0635\u0627\u0635 \u062B\u0645 \u0628\u0648\u0644", "Reabsorption, then urine"]],
    lymphatic: [["\u0633\u0627\u0626\u0644 \u062E\u0644\u0627\u0644\u064A \u064A\u062F\u062E\u0644 \u0627\u0644\u0644\u0645\u0641", "Interstitial fluid enters lymph"], ["\u0639\u0642\u062F\u0629 \u0644\u0645\u0641\u064A\u0629 \u062A\u0631\u0634\u062D \u0648\u062A\u0641\u062D\u0635", "Node filters and inspects"], ["\u0627\u0644\u0644\u0645\u0641 \u064A\u0639\u0648\u062F \u0625\u0644\u0649 \u0627\u0644\u0648\u0631\u064A\u062F", "Lymph returns to the vein"]],
    sensory: [["\u0636\u0648\u0621 \u0648\u0635\u0648\u062A \u064A\u0635\u0644\u0627\u0646 \u0627\u0644\u062D\u0648\u0627\u0633", "Light and sound reach the senses"], ["\u062A\u062D\u0648\u064A\u0644 \u0625\u0644\u0649 \u0625\u0634\u0627\u0631\u0627\u062A \u0639\u0635\u0628\u064A\u0629", "Converted to nerve signals"], ["\u0627\u0644\u062F\u0645\u0627\u063A \u064A\u0641\u0633\u0631 \u0627\u0644\u0625\u062D\u0633\u0627\u0633", "Brain interprets sensation"]],
    endocrine: [["\u063A\u062F\u0629 \u062A\u0641\u0631\u0632 \u0647\u0631\u0645\u0648\u0646\u064B\u0627 \u0641\u064A \u0627\u0644\u062F\u0645", "Gland releases hormone into blood"], ["\u0627\u0644\u0647\u0631\u0645\u0648\u0646 \u064A\u0635\u0644 \u0647\u062F\u0641\u0647", "Hormone reaches its target"], ["\u062A\u063A\u0630\u064A\u0629 \u0631\u0627\u062C\u0639\u0629 \u062A\u0648\u0642\u0641 \u0627\u0644\u0625\u0641\u0631\u0627\u0632", "Feedback switches secretion off"]],
    skin: [["\u062D\u0627\u062C\u0632 \u064A\u0645\u0646\u0639 \u0627\u0644\u062C\u0641\u0627\u0641 \u0648\u0627\u0644\u062C\u0631\u0627\u062B\u064A\u0645", "Barrier blocks drying and germs"], ["\u0639\u0631\u0642 \u064A\u0628\u0631\u062F \u0627\u0644\u062C\u0633\u0645", "Sweat cools the body"], ["\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u062A\u062D\u0633 \u0627\u0644\u0644\u0645\u0633 \u0648\u0627\u0644\u062D\u0631\u0627\u0631\u0629", "Receptors sense touch and heat"]],
    "lower-exact": [["\u062E\u0637\u0648\u0629: \u0639\u0636\u0644\u0627\u062A \u0648\u0623\u0639\u0635\u0627\u0628 \u0648\u0645\u0641\u0627\u0635\u0644", "A step: muscles, nerves, joints"], ["\u0645\u0636\u062E\u0629 \u0627\u0644\u0633\u0627\u0642 \u062A\u0639\u064A\u062F \u0627\u0644\u062F\u0645 \u0627\u0644\u0648\u0631\u064A\u062F\u064A", "Calf pump returns venous blood"], ["\u0625\u062D\u0633\u0627\u0633 \u0627\u0644\u0642\u062F\u0645 \u064A\u0648\u0627\u0632\u0646 \u0627\u0644\u062C\u0633\u0645", "Foot sensation balances the body"]]
  };
  var livingRaf = 0;
  function livingCanvas(key) {
    cancelAnimationFrame(livingRaf);
    var wrap = el("div");
    var cv = el("canvas");
    cv.width = 680;
    cv.height = 340;
    cv.style.cssText = "width:100%;height:auto;display:block;border-radius:14px;background:#141b38";
    cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", L("\u0645\u062D\u0627\u0643\u0627\u0629 \u062D\u064A\u0629 \u0645\u062A\u062D\u0631\u0643\u0629 \u0644\u0648\u0638\u064A\u0641\u0629 \u0627\u0644\u062C\u0647\u0627\u0632", "Live animated simulation of the system function"));
    var status = el("p", "small");
    status.setAttribute("aria-live", "polite");
    var on = true;
    var play = btn(L("\u23F8 \u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u062D\u0631\u0643\u0629", "\u23F8 Pause motion"), function() {
      on = !on;
      play.textContent = on ? L("\u23F8 \u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u062D\u0631\u0643\u0629", "\u23F8 Pause motion") : L("\u25B6 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u062D\u0631\u0643\u0629", "\u25B6 Play motion");
    });
    wrap.append(cv, status, play);
    var stages = LIVING[key] || LIVING.cardiovascular;
    var g = cv.getContext("2d"), t = 0, last = performance.now();
    var dots = [];
    for (var i = 0; i < 42; i++) dots.push({ p: i / 42, off: Math.sin(i * 29.3) * 26, r: 4 + i % 4 });
    var wasConnected = false;
    function draw(now) {
      if (!cv.isConnected) {
        if (!wasConnected) livingRaf = requestAnimationFrame(draw);
        return;
      }
      wasConnected = true;
      now = typeof now === "number" && isFinite(now) ? now : performance.now();
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1e3));
      last = now;
      if (on) t = (t + dt / 9) % 1;
      var W = cv.width, H = cv.height, stage = Math.min(2, Math.floor(t * 3));
      g.clearRect(0, 0, W, H);
      var grad = g.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, "rgba(105,72,204,.22)");
      grad.addColorStop(1, "rgba(14,124,102,.20)");
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      g.lineWidth = 34;
      g.lineCap = "round";
      g.strokeStyle = "rgba(120,160,255,.28)";
      g.beginPath();
      g.moveTo(40, H * 0.55);
      g.bezierCurveTo(W * 0.3, H * (0.55 - 0.22 * Math.sin(t * 6.28)), W * 0.7, H * (0.55 + 0.22 * Math.sin(t * 6.28)), W - 40, H * 0.55);
      g.stroke();
      var pulse = 1 + 0.1 * Math.sin(now / 280);
      g.fillStyle = "rgba(255,180,90,.92)";
      g.beginPath();
      g.ellipse(W / 2, H * 0.55, 54 * pulse, 74 * pulse, 0, 0, 7);
      g.fill();
      g.fillStyle = "#241300";
      g.font = "800 30px system-ui";
      g.textAlign = "center";
      g.fillText("\u2699", W / 2, H * 0.55 + 10);
      dots.forEach(function(d, i2) {
        var p = (d.p + t) % 1;
        var x = 40 + p * (W - 80);
        var y = H * 0.55 + Math.sin(p * 6.28 + t * 6.28) * H * 0.1 + d.off * 0.5;
        g.beginPath();
        g.arc(x, y, d.r, 0, 7);
        g.fillStyle = p < 0.5 ? "#e53935" : i2 % 5 === 0 ? "#f5f5f5" : "#69f0ae";
        g.fill();
      });
      stages.forEach(function(s, i2) {
        var x = W * (0.18 + i2 * 0.32);
        g.beginPath();
        g.arc(x, H * 0.16, i2 === stage ? 17 : 12, 0, 7);
        g.fillStyle = i2 === stage ? "#ffd54f" : "rgba(255,255,255,.35)";
        g.fill();
        g.fillStyle = "#141b38";
        g.font = "800 16px system-ui";
        g.fillText(String(i2 + 1), x, H * 0.16 + 6);
      });
      var txt = L(stages[stage][0], stages[stage][1]);
      if (status.textContent !== txt) status.textContent = "\u25B6 " + txt;
      livingRaf = requestAnimationFrame(draw);
    }
    draw(performance.now());
    return wrap;
  }
  function openHeart() {
    if (window.__apexHeart240) return window.__apexHeart240.open();
    cancelAnimationFrame(raf);
    var root = document.querySelector(".an-root") || document.body;
    var old = root.querySelector(".apex238-heart");
    if (old) old.remove();
    var sheet = el("section", "apex235-sheet apex238-sheet apex238-heart");
    var head = el("div", "apex235-head");
    head.append(
      el("b", null, L("\u2764\uFE0F \u0627\u0644\u0642\u0644\u0628 \u064A\u0636\u062E \u2014 \u062A\u062A\u0628\u0639 \u0627\u0644\u062F\u0645 \u0648\u0645\u0643\u0648\u0646\u0627\u062A\u0647", "\u2764\uFE0F Beating heart \u2014 track blood & its components")),
      btn(L("\u2715 \u0625\u063A\u0644\u0627\u0642", "\u2715 Close"), function() {
        cancelAnimationFrame(raf);
        sheet.remove();
        sync();
      })
    );
    var body = el("div", "apex235-body");
    var cv = el("canvas");
    cv.width = 680;
    cv.height = 520;
    cv.style.cssText = "width:100%;height:auto;display:block;border-radius:14px;background:#141b38";
    cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", L("\u0645\u062D\u0627\u0643\u0627\u0629 \u0636\u062E \u0627\u0644\u0642\u0644\u0628 \u0648\u062A\u062F\u0641\u0642 \u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062F\u0645", "Heart pump and blood-component flow simulation"));
    var status = el("p", "small");
    status.setAttribute("aria-live", "polite");
    var st = {
      on: true,
      bpm: 72,
      t: 0,
      follow: true,
      show: { rbc: true, wbc: true, plt: true, plasma: true }
    };
    var parts = [];
    for (var i = 0; i < 96; i++) {
      var type = i < 68 ? "rbc" : i < 76 ? "wbc" : "plt";
      parts.push({ type, t: i / 96, off: Math.sin(i * 37.7) * 0.5 * 0.022, r: type === "wbc" ? 9 : type === "rbc" ? 6.5 : 3.2 });
    }
    var scrub = el("input");
    scrub.type = "range";
    scrub.min = "0";
    scrub.max = "1000";
    scrub.value = "0";
    scrub.setAttribute("aria-label", L("\u0645\u0648\u0636\u0639 \u0642\u0637\u0631\u0629 \u0627\u0644\u062F\u0645 \u0627\u0644\u0645\u062A\u062A\u0628\u0639\u0629", "Tracked drop position"));
    scrub.oninput = function() {
      st.t = Number(scrub.value) / 1e3;
      st.on = false;
      playBtn.textContent = L("\u25B6 \u062A\u0634\u063A\u064A\u0644", "\u25B6 Play");
    };
    var playBtn = btn(L("\u23F8 \u0625\u064A\u0642\u0627\u0641", "\u23F8 Pause"), function() {
      st.on = !st.on;
      playBtn.textContent = st.on ? L("\u23F8 \u0625\u064A\u0642\u0627\u0641", "\u23F8 Pause") : L("\u25B6 \u062A\u0634\u063A\u064A\u0644", "\u25B6 Play");
    }, "pri");
    var bpm = el("input");
    bpm.type = "range";
    bpm.min = "40";
    bpm.max = "140";
    bpm.value = "72";
    bpm.setAttribute("aria-label", L("\u0646\u0628\u0636 \u0627\u0644\u0642\u0644\u0628 \u0641\u064A \u0627\u0644\u062F\u0642\u064A\u0642\u0629", "Heart rate bpm"));
    var bpmVal = el("span", "small", "72 bpm");
    bpm.oninput = function() {
      st.bpm = Number(bpm.value);
      bpmVal.textContent = bpm.value + " bpm";
    };
    var row = el("div", "an-act");
    row.append(
      playBtn,
      btn(L("\u{1F3AF} \u062A\u062A\u0628\u0639 \u0642\u0637\u0631\u0629", "\u{1F3AF} Follow a drop"), function() {
        st.follow = !st.follow;
      }),
      btn(L("\u23EE \u0645\u062D\u0637\u0629 \u0633\u0627\u0628\u0642\u0629", "\u23EE Prev station"), function() {
        stepStation(-1);
      }),
      btn(L("\u23ED \u0645\u062D\u0637\u0629 \u062A\u0627\u0644\u064A\u0629", "\u23ED Next station"), function() {
        stepStation(1);
      }),
      btn(L("\u2764\uFE0F \u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u062D\u0642\u064A\u0642\u064A 3D", "\u2764\uFE0F Real heart 3D"), function() {
        var A = window.__anatomy;
        if (!A) return;
        A.openSystem("cardiovascular", "heart");
        var n = 0, iv = setInterval(function() {
          var cur = window.__anatomy;
          var p = cur && cur.parts.find(function(x) {
            return /wall of.*ventricle/i.test(x.en || "");
          });
          if (p) {
            cur.choose(p.i, true);
            clearInterval(iv);
          }
          if (++n > 24) clearInterval(iv);
        }, 350);
      })
    );
    function stepStation(d) {
      var idx = 0;
      STATIONS.forEach(function(s, i2) {
        if (st.t >= s[0]) idx = i2;
      });
      idx = (idx + d + STATIONS.length) % STATIONS.length;
      st.t = STATIONS[idx][0] + 1e-3;
      st.on = false;
      playBtn.textContent = L("\u25B6 \u062A\u0634\u063A\u064A\u0644", "\u25B6 Play");
    }
    var compRow = el("div", "an-act");
    [
      ["rbc", "\u{1F534} \u0643\u0631\u064A\u0627\u062A \u062D\u0645\u0631\u0627\u0621 45%", "\u{1F534} RBC 45%"],
      ["wbc", "\u26AA \u0643\u0631\u064A\u0627\u062A \u0628\u064A\u0636\u0627\u0621 <1%", "\u26AA WBC <1%"],
      ["plt", "\u{1F7E1} \u0635\u0641\u0627\u0626\u062D <1%", "\u{1F7E1} Platelets <1%"],
      ["plasma", "\u{1F7E0} \u0628\u0644\u0627\u0632\u0645\u0627 55%", "\u{1F7E0} Plasma 55%"]
    ].forEach(function(c) {
      var b = btn(c[2], function() {
        st.show[c[0]] = !st.show[c[0]];
        b.setAttribute("aria-pressed", String(st.show[c[0]]));
        b.style.opacity = st.show[c[0]] ? "1" : ".45";
      });
      b.setAttribute("aria-pressed", "true");
      compRow.append(b);
    });
    var legend = el("p", "small", L(
      "\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A: \u0643\u0631\u064A\u0627\u062A \u062D\u0645\u0631\u0627\u0621 \u062A\u062D\u0645\u0644 \u0627\u0644\u0623\u0643\u0633\u062C\u064A\u0646 \u0628\u0627\u0644\u0647\u064A\u0645\u0648\u063A\u0644\u0648\u0628\u064A\u0646 \xB7 \u0628\u064A\u0636\u0627\u0621 \u0644\u0644\u0645\u0646\u0627\u0639\u0629 \xB7 \u0635\u0641\u0627\u0626\u062D \u0644\u0644\u062A\u062C\u0644\u0637 \xB7 \u0628\u0644\u0627\u0632\u0645\u0627 \u0645\u0627\u0621 \u0648\u0628\u0631\u0648\u062A\u064A\u0646\u0627\u062A \u0648\u0623\u0645\u0644\u0627\u062D \u0648\u0647\u0631\u0645\u0648\u0646\u0627\u062A. \u0627\u0644\u0642\u0637\u0631\u0629 \u0627\u0644\u0630\u0647\u0628\u064A\u0629 \u0647\u064A \u0627\u0644\u0645\u062A\u062A\u0628\u0639\u0629.",
      "Components: RBC carry O\u2082 via haemoglobin \xB7 WBC immunity \xB7 platelets clotting \xB7 plasma water/proteins/salts/hormones. The gold drop is tracked."
    ));
    body.append(
      cv,
      status,
      scrub,
      row,
      el("label", "small", L("\u0627\u0644\u0646\u0628\u0636", "Heart rate")),
      bpm,
      bpmVal,
      compRow,
      legend
    );
    body.append(el("h3", null, L("\u0648\u0638\u064A\u0641\u0629 \u0643\u0644 \u062C\u0647\u0627\u0632", "Function of every system")));
    var grid = el("div", "apex237-grid");
    var detail = el("div", "apex235-body");
    SYSTEMS_FN.forEach(function(s) {
      grid.append(btn(s[2], function() {
        detail.textContent = "";
        var stageEls = [];
        if (window.ApexDeviceFn && ApexDeviceFn.systemStage) {
          try {
            stageEls = [0, 1, 2].map(function(i2) {
              var r = ApexDeviceFn.systemStage(s[0], i2, {});
              if (!r) return el("p", "small", "");
              var line = r.outputs.map(function(o) {
                return o.label + " " + o.value + " " + o.unit;
              }).join(" \xB7 ");
              return el("p", "small", "\u{1F522} " + r.en + ": " + line);
            });
          } catch (e) {
            stageEls = [];
          }
        }
        detail.append(el("h3", null, s[2]), livingCanvas(s[0]));
        stageEls.forEach(function(x) {
          detail.append(x);
        });
        detail.append(
          el("p", null, L(s[3], s[4])),
          el("p", "small", "\u{1F522} " + s[5]),
          el("p", "apex235-trap", "\u26A0 " + L(s[6], s[7])),
          btn(L("\u{1F9CD} \u0627\u0641\u062A\u062D\u0647 \u0641\u064A \u0627\u0644\u0645\u062C\u0633\u0645", "\u{1F9CD} Open in the model"), function() {
            var A = window.__anatomy;
            if (A) A.openSystem(s[0], s[8]);
          }, "pri")
        );
        detail.scrollIntoView({ block: "nearest" });
      }));
    });
    body.append(grid, detail);
    sheet.append(head, body);
    root.append(sheet);
    sync();
    var g = cv.getContext("2d"), last = performance.now(), beat = 0;
    var wasConnected = false;
    function draw(now) {
      if (!sheet.isConnected) {
        if (!wasConnected) raf = requestAnimationFrame(draw);
        return;
      }
      wasConnected = true;
      now = typeof now === "number" && isFinite(now) ? now : performance.now();
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1e3));
      last = now;
      if (st.on) {
        st.t = (st.t + dt * st.bpm / 60 / 6) % 1;
        beat = (beat + dt * st.bpm / 60) % 1;
      }
      scrub.value = String(Math.round(st.t * 1e3));
      var W = cv.width, H = cv.height;
      g.clearRect(0, 0, W, H);
      if (st.show.plasma) {
        var grad = g.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, "rgba(239,143,60,.20)");
        grad.addColorStop(1, "rgba(105,72,204,.16)");
        g.fillStyle = grad;
        g.fillRect(0, 0, W, H);
      }
      g.lineWidth = 16;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.strokeStyle = "rgba(120,160,255,.35)";
      g.beginPath();
      PATH.slice(0, 7).forEach(function(p, i2) {
        i2 ? g.lineTo(p[0] * W, p[1] * H) : g.moveTo(p[0] * W, p[1] * H);
      });
      g.stroke();
      g.strokeStyle = "rgba(255,90,90,.45)";
      g.beginPath();
      PATH.slice(6).forEach(function(p, i2) {
        i2 ? g.lineTo(p[0] * W, p[1] * H) : g.moveTo(p[0] * W, p[1] * H);
      });
      g.stroke();
      var systole = beat < 0.35, squeeze = systole ? Math.sin(beat / 0.35 * Math.PI) : 0;
      [["RA", 0.38, 0.44], ["RV", 0.38, 0.66], ["LA", 0.57, 0.44], ["LV", 0.57, 0.66]].forEach(function(c) {
        var w = 92 * (1 - 0.16 * squeeze), h = 78 * (1 - 0.12 * squeeze);
        g.fillStyle = c[0][1] === "A" ? "rgba(255,180,120,.9)" : "rgba(255,110,110,.95)";
        g.beginPath();
        g.roundRect(c[1] * W - w / 2, c[2] * H - h / 2, w, h, 16);
        g.fill();
        g.fillStyle = "#1a1030";
        g.font = "800 24px system-ui";
        g.textAlign = "center";
        g.fillText(c[0], c[1] * W, c[2] * H + 8);
      });
      g.fillStyle = "#dfe6ff";
      g.font = "700 21px system-ui";
      g.textAlign = "center";
      g.fillText(L("\u{1FAC1} \u0627\u0644\u0631\u0626\u062A\u0627\u0646", "\u{1FAC1} Lungs"), 0.16 * W, 0.12 * H);
      g.fillText(L("\u{1F9CD} \u0627\u0644\u062C\u0633\u0645", "\u{1F9CD} Body"), 0.88 * W, 0.12 * H);
      g.fillText(systole ? L("\u0627\u0646\u0642\u0628\u0627\u0636 \u2014 \u0627\u0644\u0635\u0645\u0627\u0645\u0627\u062A \u0627\u0644\u0634\u0631\u064A\u0627\u0646\u064A\u0629 \u0645\u0641\u062A\u0648\u062D\u0629", "Systole \u2014 arterial valves open") : L("\u0627\u0646\u0628\u0633\u0627\u0637 \u2014 \u0627\u0644\u0627\u0645\u062A\u0644\u0627\u0621 \u0648\u0627\u0644\u0635\u0645\u0627\u0645\u0627\u062A \u0627\u0644\u0623\u0630\u064A\u0646\u064A\u0629 \u0645\u0641\u062A\u0648\u062D\u0629", "Diastole \u2014 filling, AV valves open"), W / 2, 0.97 * H);
      parts.forEach(function(p, i2) {
        if (!st.show[p.type]) return;
        var t = (p.t + st.t) % 1, xy = pathPoint(t);
        var x2 = xy[0] * W + p.off * W, y2 = xy[1] * H + p.off * H * 0.6;
        g.beginPath();
        g.arc(x2, y2, p.r, 0, 7);
        g.fillStyle = p.type === "rbc" ? "#e53935" : p.type === "wbc" ? "#f5f5f5" : "#ffca28";
        g.fill();
        if (p.type === "rbc") {
          g.beginPath();
          g.arc(x2, y2, p.r * 0.45, 0, 7);
          g.fillStyle = "#b71c1c";
          g.fill();
        }
        if (p.type === "wbc") {
          g.beginPath();
          g.arc(x2, y2, 3.6, 0, 7);
          g.fillStyle = "#7e57c2";
          g.fill();
        }
      });
      if (st.follow) {
        var xy2 = pathPoint(st.t);
        g.beginPath();
        g.arc(xy2[0] * W, xy2[1] * H, 15 + 3 * squeeze, 0, 7);
        g.strokeStyle = "#ffd54f";
        g.lineWidth = 5;
        g.stroke();
        g.beginPath();
        g.arc(xy2[0] * W, xy2[1] * H, 7, 0, 7);
        g.fillStyle = "#ffd54f";
        g.fill();
      }
      g.strokeStyle = "#69f0ae";
      g.lineWidth = 3;
      g.beginPath();
      for (var x = 0; x <= W; x += 4) {
        var ph = (x / W + beat) % 1;
        var y = 0.06 * H - (ph < 0.08 ? Math.sin(ph / 0.08 * Math.PI) * 8 : ph < 0.12 ? -26 * Math.sin((ph - 0.08) / 0.04 * Math.PI) : ph < 0.3 ? 10 * Math.sin((ph - 0.12) / 0.18 * Math.PI) : 0);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      var s = stationAt(st.t);
      var statusText = s[2] + " \xB7 " + st.bpm + " bpm \xB7 " + L("\u0646\u062A\u0627\u062C \u0627\u0644\u0642\u0644\u0628 \u2248", "Cardiac output \u2248") + (st.bpm * 0.07).toFixed(1) + L(" \u0644\u062A\u0631/\u062F\u0642\u064A\u0642\u0629", " L/min");
      if (status.textContent !== statusText) status.textContent = statusText;
      raf = requestAnimationFrame(draw);
    }
    draw(performance.now());
    return sheet;
  }
  function ensureHeartChip() {
    var tools = document.querySelector(".an-root .an-oldtools .apex235-tools");
    if (!tools || tools.dataset.apex238heart) return;
    tools.dataset.apex238heart = "1";
    var chip = btn(L("\u2764\uFE0F \u0642\u0644\u0628 \u064A\u0636\u062E \u0648\u0648\u0638\u0627\u0626\u0641", "\u2764\uFE0F Beating heart & functions"), openHeart);
    chip.classList.add("apex237-chip");
    var collapse = tools.querySelector(".apex235-collapse");
    tools.insertBefore(chip, collapse || null);
  }
  var mo2 = new MutationObserver(function() {
    if (document.body.classList.contains("anatomy-route")) ensureHeartChip();
  });
  function boot2() {
    ensureHeartChip();
    mo2.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot2);
  else boot2();
  window.__apexHeart238 = { open: openHeart, systems: SYSTEMS_FN.length, stations: STATIONS.length, living: Object.keys(LIVING).length };
})();
