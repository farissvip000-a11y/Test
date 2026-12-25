(function() {
  "use strict";
  var KEY = "apex.v5235.progress";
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
    if (window.__apexAutosave) window.__apexAutosave("v5235");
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
  function openSheet(title) {
    closeSheet();
    var root = document.querySelector(".an-root") || document.body;
    sheet = el("section", "apex235-sheet");
    sheet.setAttribute("role", "region");
    sheet.setAttribute("aria-label", title);
    var head = el("div", "apex235-head");
    head.append(el("b", null, title), btn(L("\u2715 \u0625\u063A\u0644\u0627\u0642", "\u2715 Close"), closeSheet));
    var body = el("div", "apex235-body");
    sheet.append(head, body);
    root.append(sheet);
    return body;
  }
  function dots(n, i, go) {
    var d = el("div", "apex235-dots");
    for (var k = 0; k < n; k++) (function(k2) {
      var b = btn(String(k2 + 1), function() {
        go(k2);
      }, k2 === i ? "on" : "");
      b.setAttribute("aria-label", L("\u0645\u062D\u0637\u0629 ", "Station ") + (k2 + 1));
      d.append(b);
    })(k);
    return d;
  }
  function nav(i, n, go, playState) {
    var row = el("div", "an-act apex235-nav");
    row.append(btn(L("\u0627\u0644\u0633\u0627\u0628\u0642", "Previous"), function() {
      go(Math.max(0, i - 1));
    }));
    var play = btn(playState.on ? L("\u0625\u064A\u0642\u0627\u0641 \u23F8", "Pause \u23F8") : L("\u062A\u0634\u063A\u064A\u0644 \u25B6", "Play \u25B6"), function() {
      playState.on = !playState.on;
      clearInterval(timer);
      if (playState.on) timer = setInterval(function() {
        if (playState.i >= n - 1) {
          clearInterval(timer);
          playState.on = false;
          go(playState.i);
          return;
        }
        go(playState.i + 1);
      }, 3200);
      go(playState.i);
    }, "pri");
    row.append(play, btn(L("\u0627\u0644\u062A\u0627\u0644\u064A", "Next"), function() {
      go(Math.min(n - 1, i + 1));
    }));
    return row;
  }
  var JOURNEY = [
    {
      icon: "\u{1FAC0}",
      ar: "\u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u062F\u0645 \u0641\u0642\u064A\u0631 \u0628\u0627\u0644\u0623\u0643\u0633\u062C\u064A\u0646",
      en: "Right heart \u2014 oxygen-poor blood",
      sys: "cardiovascular",
      pack: "heart",
      re: /wall of ventricle|cavity of ventricle/i,
      bodyAr: "\u0627\u0644\u062F\u0645 \u0627\u0644\u0648\u0631\u064A\u062F\u064A \u064A\u0635\u0644 \u0627\u0644\u0623\u0630\u064A\u0646 \u0627\u0644\u0623\u064A\u0645\u0646 \u0645\u0646 \u0627\u0644\u0623\u062C\u0648\u0641\u064A\u0646\u060C \u064A\u0639\u0628\u0631 \u0627\u0644\u0635\u0645\u0627\u0645 \u062B\u0644\u0627\u062B\u064A \u0627\u0644\u0634\u0631\u0641\u0627\u062A \u0625\u0644\u0649 \u0627\u0644\u0628\u0637\u064A\u0646 \u0627\u0644\u0623\u064A\u0645\u0646\u060C \u062B\u0645 \u064A\u064F\u0636\u062E \u0641\u064A \u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0631\u0626\u0648\u064A. \u062A\u0634\u0628\u0639 \u0627\u0644\u0623\u0643\u0633\u062C\u064A\u0646 \u0647\u0646\u0627 \u224875% \u0648\u0636\u063A\u0637 \u0627\u0644\u0628\u0637\u064A\u0646 \u0627\u0644\u0623\u064A\u0645\u0646 \u224825/5 mmHg \u2014 \u062F\u0627\u0626\u0631\u0629 \u0636\u063A\u0637 \u0645\u0646\u062E\u0641\u0636.",
      bodyEn: "Venous blood reaches the right atrium from the venae cavae, crosses the tricuspid valve to the right ventricle, then is pumped into the pulmonary artery. Saturation \u224875%, RV pressure \u224825/5 mmHg \u2014 a low-pressure circuit.",
      trapAr: "\u0641\u062E: \u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0631\u0626\u0648\u064A \u064A\u062D\u0645\u0644 \u062F\u0645\u064B\u0627 \u063A\u064A\u0631 \u0645\u0624\u0643\u0633\u062C \u2014 \xAB\u0634\u0631\u064A\u0627\u0646\xBB \u062A\u0639\u0646\u064A \u0628\u0639\u064A\u062F\u064B\u0627 \u0639\u0646 \u0627\u0644\u0642\u0644\u0628\u060C \u0644\u0627 \u0645\u0624\u0643\u0633\u062C\u064B\u0627.",
      trapEn: "Trap: the pulmonary artery carries deoxygenated blood \u2014 \u201Cartery\u201D means away from the heart, not oxygenated."
    },
    {
      icon: "\u{1FAC1}",
      ar: "\u0627\u0644\u0631\u0626\u062A\u0627\u0646 \u2014 \u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u063A\u0627\u0632\u0627\u062A",
      en: "Lungs \u2014 gas exchange",
      sys: "respiratory",
      pack: "respiratory",
      re: /bronchial tree|trachea/i,
      bodyAr: "\u0641\u064A \u0627\u0644\u0634\u0639\u064A\u0631\u0627\u062A \u062D\u0648\u0644 \u0627\u0644\u062D\u0648\u064A\u0635\u0644\u0627\u062A: O\u2082 \u064A\u062F\u062E\u0644 \u0648CO\u2082 \u064A\u062E\u0631\u062C \u0628\u0627\u0644\u0627\u0646\u062A\u0634\u0627\u0631. PaO\u2082 \u064A\u0631\u062A\u0641\u0639 \u0645\u0646 \u224840 \u0625\u0644\u0649 \u2248100 mmHg \u0648\u0627\u0644\u062A\u0634\u0628\u0639 \u0645\u0646 75% \u0625\u0644\u0649 \u224898%. \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u064A\u064F\u0638\u0647\u0631 \u0627\u0644\u0634\u062C\u0631\u0629 \u0627\u0644\u0642\u0635\u0628\u064A\u0629\u061B \u0627\u0644\u062D\u0648\u064A\u0635\u0644\u0627\u062A \u0646\u0641\u0633\u0647\u0627 \u0623\u0635\u063A\u0631 \u0645\u0646 \u0623\u0646 \u062A\u064F\u0646\u0645\u0630\u062C \u0647\u0646\u0627 (\u0645\u0639\u0644\u0646).",
      bodyEn: "In alveolar capillaries O\u2082 enters and CO\u2082 leaves by diffusion. PaO\u2082 rises \u224840\u2192100 mmHg, saturation 75%\u2192\u224898%. The model shows the bronchial tree; alveoli themselves are below model scale (declared).",
      trapAr: "\u0641\u062E: \u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u0627\u0644\u0631\u0626\u0648\u064A\u0629 \u0627\u0644\u0623\u0631\u0628\u0639\u0629 \u062A\u062D\u0645\u0644 \u062F\u0645\u064B\u0627 \u0645\u0624\u0643\u0633\u062C\u064B\u0627 \u0625\u0644\u0649 \u0627\u0644\u0623\u0630\u064A\u0646 \u0627\u0644\u0623\u064A\u0633\u0631.",
      trapEn: "Trap: the four pulmonary veins carry oxygenated blood to the left atrium."
    },
    {
      icon: "\u{1FAC0}",
      ar: "\u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 \u0648\u0627\u0644\u0623\u0628\u0647\u0631 \u2014 \u0627\u0644\u0636\u062E \u0627\u0644\u062C\u0647\u0627\u0632\u064A",
      en: "Left heart & aorta \u2014 systemic pump",
      sys: "cardiovascular",
      pack: "vessels",
      re: /^aorta|ascending aorta/i,
      bodyAr: "\u0645\u0646 \u0627\u0644\u0623\u0630\u064A\u0646 \u0627\u0644\u0623\u064A\u0633\u0631 \u0639\u0628\u0631 \u0627\u0644\u0635\u0645\u0627\u0645 \u0627\u0644\u062A\u0627\u062C\u064A \u0625\u0644\u0649 \u0627\u0644\u0628\u0637\u064A\u0646 \u0627\u0644\u0623\u064A\u0633\u0631 \u0627\u0644\u0623\u0642\u0648\u0649\u060C \u062B\u0645 \u0627\u0644\u0623\u0628\u0647\u0631 \u0628\u0636\u063A\u0637 \u2248120/80 mmHg. \u0627\u0644\u0646\u062A\u0627\u062C \u0627\u0644\u0642\u0644\u0628\u064A \u0641\u064A \u0627\u0644\u0631\u0627\u062D\u0629 \u22485 \u0644\u062A\u0631/\u062F\u0642\u064A\u0642\u0629 (70 \u0645\u0644 \xD7 72 \u0646\u0628\u0636\u0629).",
      bodyEn: "Left atrium \u2192 mitral valve \u2192 powerful left ventricle \u2192 aorta at \u2248120/80 mmHg. Resting cardiac output \u22485 L/min (70 mL \xD7 72 beats).",
      trapAr: "\u0641\u062E: \u0623\u0648\u0644 \u0641\u0631\u0648\u0639 \u0627\u0644\u0623\u0628\u0647\u0631 \u0647\u064A \u0627\u0644\u0634\u0631\u0627\u064A\u064A\u0646 \u0627\u0644\u062A\u0627\u062C\u064A\u0629 \u0627\u0644\u062A\u064A \u062A\u063A\u0630\u064A \u0627\u0644\u0642\u0644\u0628 \u0646\u0641\u0633\u0647.",
      trapEn: "Trap: the first aortic branches are the coronary arteries feeding the heart itself."
    },
    {
      icon: "\u{1F534}",
      ar: "\u0627\u0644\u0634\u0631\u0627\u064A\u064A\u0646 \u0648\u0627\u0644\u0634\u0631\u064A\u0646\u0627\u062A \u2014 \u0627\u0644\u062A\u0648\u0632\u064A\u0639 \u0648\u0627\u0644\u062A\u062D\u0643\u0645",
      en: "Arteries & arterioles \u2014 distribution & control",
      sys: "cardiovascular",
      pack: "vessels",
      re: /femoral artery/i,
      bodyAr: "\u0627\u0644\u0634\u0631\u0627\u064A\u064A\u0646 \u0627\u0644\u0639\u0636\u0644\u064A\u0629 \u062A\u0648\u0632\u0651\u0639\u060C \u0648\u0627\u0644\u0634\u0631\u064A\u0646\u0627\u062A \u0647\u064A \u0635\u0645\u0627\u0645 \u0627\u0644\u0645\u0642\u0627\u0648\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A: \u0627\u0646\u0642\u0628\u0627\u0636\u0647\u0627 \u064A\u0631\u0641\u0639 \u0627\u0644\u0636\u063A\u0637 \u0648\u064A\u0642\u0644\u0644 \u062C\u0631\u064A\u0627\u0646 \u0627\u0644\u0639\u0636\u0648. \u0647\u0646\u0627 \u064A\u0628\u062F\u0623 \u0645\u0633\u0627\u0631 \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0641\u064A \u0645\u0631\u062C\u0639\u0643 (\u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0641\u062E\u0630\u064A\u060C \u0641\u0635\u0644 13).",
      bodyEn: "Muscular arteries distribute; arterioles are the main resistance valve: constriction raises pressure and cuts organ flow. Your reference lower-limb route starts here (femoral artery, ch. 13).",
      trapAr: "\u0641\u062E: \u0623\u0643\u0628\u0631 \u0647\u0628\u0648\u0637 \u0641\u064A \u0627\u0644\u0636\u063A\u0637 \u064A\u062D\u062F\u062B \u0639\u0628\u0631 \u0627\u0644\u0634\u0631\u064A\u0646\u0627\u062A\u060C \u0644\u0627 \u0627\u0644\u0634\u0639\u064A\u0631\u0627\u062A.",
      trapEn: "Trap: the biggest pressure drop is across arterioles, not capillaries."
    },
    {
      icon: "\u{1F9EC}",
      ar: "\u0627\u0644\u0634\u0639\u064A\u0631\u0627\u062A \u2014 \u0627\u0644\u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u062D\u0642\u064A\u0642\u064A",
      en: "Capillaries \u2014 the real exchange",
      sys: "cardiovascular",
      pack: "vessels",
      re: /dorsalis pedis artery/i,
      bodyAr: "\u062C\u062F\u0627\u0631 \u0645\u0646 \u0637\u0628\u0642\u0629 \u0648\u0627\u062D\u062F\u0629\u060C \u0633\u0631\u0639\u0629 \u062C\u0631\u064A\u0627\u0646 \u0647\u064A \u0627\u0644\u0623\u0628\u0637\u0623\u060C \u0648\u0645\u0633\u0627\u062D\u0629 \u0645\u0642\u0637\u0639 \u0643\u0644\u064A\u0629 \u0647\u064A \u0627\u0644\u0623\u0643\u0628\u0631: O\u2082 \u0648\u0627\u0644\u063A\u0630\u0627\u0621 \u0644\u0644\u062E\u0644\u0627\u064A\u0627\u060C \u0648CO\u2082 \u0648\u0627\u0644\u0641\u0636\u0644\u0627\u062A \u0644\u0644\u062F\u0645. \u0627\u0644\u0634\u0639\u064A\u0631\u0627\u062A \u0646\u0641\u0633\u0647\u0627 \u062F\u0648\u0646 \u0645\u0642\u064A\u0627\u0633 \u0627\u0644\u0646\u0645\u0648\u0630\u062C (\u0645\u0639\u0644\u0646) \u2014 \u0627\u0644\u0645\u064F\u0628\u0631\u0632 \u0647\u0646\u0627 \u0634\u0631\u064A\u0627\u0646 \u0638\u0647\u0631 \u0627\u0644\u0642\u062F\u0645 \u0642\u0628\u0644 \u0634\u0628\u0643\u062A\u0647\u0627.",
      bodyEn: "One-cell wall, slowest flow velocity, largest total cross-section: O\u2082 and nutrients out, CO\u2082 and waste in. Capillaries are below model scale (declared) \u2014 highlighted is dorsalis pedis before its network.",
      trapAr: "\u0641\u062E: \u0628\u0637\u0621 \u0627\u0644\u062C\u0631\u064A\u0627\u0646 \u0627\u0644\u0634\u0639\u064A\u0631\u064A \u0645\u0642\u0635\u0648\u062F \u2014 \u064A\u0639\u0637\u064A \u0632\u0645\u0646\u064B\u0627 \u0644\u0644\u062A\u0628\u0627\u062F\u0644.",
      trapEn: "Trap: slow capillary flow is by design \u2014 it buys exchange time."
    },
    {
      icon: "\u{1F535}",
      ar: "\u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u2014 \u0627\u0644\u0639\u0648\u062F\u0629 \u0625\u0644\u0649 \u0627\u0644\u0642\u0644\u0628",
      en: "Veins \u2014 return to the heart",
      sys: "cardiovascular",
      pack: "vessels",
      re: /inferior vena cava|femoral vein/i,
      bodyAr: "\u0627\u0644\u0648\u0631\u064A\u062F\u0627\u062A \u062A\u062C\u0645\u0639 \u0627\u0644\u062F\u0645\u060C \u0648\u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u062A\u0639\u064A\u062F\u0647 \u0628\u0635\u0645\u0627\u0645\u0627\u062A \u062A\u0645\u0646\u0639 \u0627\u0644\u0631\u062C\u0648\u0639 \u0648\u0645\u0636\u062E\u0629 \u0639\u0636\u0644\u0629 \u0627\u0644\u0633\u0627\u0642 \u062A\u062F\u0641\u0639 \u0644\u0623\u0639\u0644\u0649\u060C \u062D\u062A\u0649 \u0627\u0644\u0623\u062C\u0648\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0641\u0627\u0644\u0623\u0630\u064A\u0646 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u0648\u062A\u064F\u063A\u0644\u0642 \u0627\u0644\u062F\u0627\u0626\u0631\u0629. \u0645\u0631\u062C\u0639\u0643: \u0641\u0635\u0644 14.",
      bodyEn: "Venules collect; veins return blood with valves preventing backflow and the calf muscle pump pushing upward, to the IVC and right atrium \u2014 circuit closed. Your reference: ch. 14.",
      trapAr: "\u0641\u062E: \u0645\u0639\u0638\u0645 \u062D\u062C\u0645 \u0627\u0644\u062F\u0645 (\u224864%) \u0645\u062E\u0632\u0648\u0646 \u0641\u064A \u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u2014 \u0623\u0648\u0639\u064A\u0629 \u0633\u0639\u0629.",
      trapEn: "Trap: most blood volume (\u224864%) sits in veins \u2014 capacitance vessels."
    }
  ];
  function bloodJourney(start) {
    var st = { i: Math.max(0, Math.min(JOURNEY.length - 1, start != null ? start : load().blood || 0)), on: false };
    var go = function(i) {
      st.i = i;
      save({ blood: i });
      var s = JOURNEY[i];
      var body = openSheet(L("\u{1FA78} \u0631\u062D\u0644\u0629 \u0627\u0644\u062F\u0645 \u0627\u0644\u0643\u0627\u0645\u0644\u0629 \u2014 \u0642\u0644\u0628\u060C \u0631\u0626\u062A\u0627\u0646\u060C \u0634\u0631\u0627\u064A\u064A\u0646\u060C \u0634\u0639\u064A\u0631\u0627\u062A\u060C \u0623\u0648\u0631\u062F\u0629", "\u{1FA78} Full blood journey \u2014 heart, lungs, arteries, capillaries, veins"));
      body.dataset.apex235 = "journey";
      var bar = el("div", "apex235-bar");
      bar.setAttribute("role", "progressbar");
      bar.setAttribute("aria-valuenow", String(i + 1));
      bar.setAttribute("aria-valuemax", String(JOURNEY.length));
      var fill = el("i");
      fill.style.width = Math.round((i + 1) / JOURNEY.length * 100) + "%";
      bar.append(fill);
      body.append(
        el("div", "apex235-stage", s.icon + " " + L("\u0645\u062D\u0637\u0629 ", "Station ") + (i + 1) + "/" + JOURNEY.length),
        bar,
        el("h3", null, s.en),
        el("p", null, L(s.bodyAr, s.bodyEn)),
        el("p", "apex235-trap", L(s.trapAr, s.trapEn)),
        dots(JOURNEY.length, i, go),
        nav(i, JOURNEY.length, go, st),
        el("p", "small muted", L("\u0645\u062D\u0641\u0648\u0638 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u2014 \u064A\u0639\u0645\u0644 \u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u0628\u0639\u062F \u0623\u0648\u0644 \u062A\u0646\u0632\u064A\u0644.", "Autosaved on your device \u2014 offline after first download."))
      );
      jump(s.sys, s.pack, s.re);
    };
    go(st.i);
  }
  var COMPONENTS = [
    {
      id: "plasma",
      pct: 55,
      color: "#e8c766",
      ar: "\u0627\u0644\u0628\u0644\u0627\u0632\u0645\u0627",
      en: "Plasma",
      bodyAr: "\u224855% \u0645\u0646 \u062D\u062C\u0645 \u0627\u0644\u062F\u0645: \u0645\u0627\u0621 \u224892% + \u0628\u0631\u0648\u062A\u064A\u0646\u0627\u062A (\u0623\u0644\u0628\u0648\u0645\u064A\u0646 \u0644\u0644\u0636\u063A\u0637 \u0627\u0644\u0623\u0633\u0645\u0648\u0632\u064A\u060C \u063A\u0644\u0648\u0628\u0648\u0644\u064A\u0646\u0627\u062A \u0644\u0644\u0645\u0646\u0627\u0639\u0629\u060C \u0641\u064A\u0628\u0631\u064A\u0646\u0648\u062C\u064A\u0646 \u0644\u0644\u062A\u062C\u0644\u0637) + \u0623\u0645\u0644\u0627\u062D \u0648\u063A\u0630\u0627\u0621 \u0648\u0647\u0631\u0645\u0648\u0646\u0627\u062A \u0648\u0641\u0636\u0644\u0627\u062A.",
      bodyEn: "\u224855% of blood volume: \u224892% water + proteins (albumin for oncotic pressure, globulins for immunity, fibrinogen for clotting) + salts, nutrients, hormones, waste.",
      trapAr: "\u0641\u062E: \u0627\u0644\u0645\u0635\u0644 (serum) = \u0628\u0644\u0627\u0632\u0645\u0627 \u0628\u0644\u0627 \u0641\u064A\u0628\u0631\u064A\u0646\u0648\u062C\u064A\u0646 \u0628\u0639\u062F \u0627\u0644\u062A\u062C\u0644\u0637.",
      trapEn: "Trap: serum = plasma minus fibrinogen after clotting."
    },
    {
      id: "rbc",
      pct: 44,
      color: "#c62828",
      ar: "\u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u062D\u0645\u0631\u0627\u0621",
      en: "Red blood cells",
      bodyAr: "\u0627\u0644\u0647\u064A\u0645\u0627\u062A\u0648\u0643\u0631\u064A\u062A \u224840\u201350%. \u0627\u0644\u0639\u062F\u062F \u22484.5\u20135.5 \u0645\u0644\u064A\u0648\u0646/\xB5L\u060C \u0627\u0644\u0647\u064A\u0645\u0648\u063A\u0644\u0648\u0628\u064A\u0646 \u224813\u201317 (\u0630\u0643\u0631) \u064812\u201315 (\u0623\u0646\u062B\u0649) g/dL. \u0628\u0644\u0627 \u0646\u0648\u0627\u0629\u060C \u0642\u0631\u0635 \u0645\u0642\u0639\u0631\u060C \u0639\u0645\u0631\u0647\u0627 \u2248120 \u064A\u0648\u0645\u064B\u0627 \u0648\u062A\u064F\u0643\u0633\u064E\u0651\u0631 \u0641\u064A \u0627\u0644\u0637\u062D\u0627\u0644.",
      bodyEn: "Hematocrit \u224840\u201350%. Count \u22484.5\u20135.5 million/\xB5L, hemoglobin \u224813\u201317 (male) / 12\u201315 (female) g/dL. No nucleus, biconcave disc, \u2248120-day lifespan, removed in spleen.",
      trapAr: "\u0641\u062E: \u0646\u0642\u0635\u0647\u0627 = \u0623\u0646\u064A\u0645\u064A\u0627\u061B \u0632\u064A\u0627\u062F\u062A\u0647\u0627 = \u0643\u062B\u0631\u0629 \u0627\u0644\u062D\u0645\u0631 (polycythemia).",
      trapEn: "Trap: too few = anemia; too many = polycythemia."
    },
    {
      id: "wbc",
      pct: 0.7,
      color: "#7e57c2",
      ar: "\u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u0628\u064A\u0636\u0627\u0621",
      en: "White blood cells",
      bodyAr: "\u22484,000\u201311,000/\xB5L. \u0627\u0644\u0639\u062F\u0644\u0627\u062A 40\u201370% (\u0628\u0643\u062A\u064A\u0631\u064A\u0627)\u060C \u0627\u0644\u0644\u0645\u0641\u0627\u0648\u064A\u0627\u062A 20\u201340% (\u0641\u064A\u0631\u0648\u0633\u0627\u062A \u0648\u0645\u0646\u0627\u0639\u0629)\u060C \u0627\u0644\u0648\u062D\u064A\u062F\u0627\u062A 2\u20138%\u060C \u0627\u0644\u062D\u0645\u0636\u0627\u062A 1\u20134% (\u0637\u0641\u064A\u0644\u064A\u0627\u062A \u0648\u062D\u0633\u0627\u0633\u064A\u0629)\u060C \u0627\u0644\u0642\u0639\u062F\u0627\u062A <1% (\u0647\u064A\u0633\u062A\u0627\u0645\u064A\u0646).",
      bodyEn: "\u22484,000\u201311,000/\xB5L. Neutrophils 40\u201370% (bacteria), lymphocytes 20\u201340% (viral/immune), monocytes 2\u20138%, eosinophils 1\u20134% (parasites/allergy), basophils <1% (histamine).",
      trapAr: "\u0641\u062E: \u0627\u0631\u062A\u0641\u0627\u0639 \u0627\u0644\u0639\u062F\u0644\u0627\u062A \u0628\u0643\u062A\u064A\u0631\u064A \u063A\u0627\u0644\u0628\u064B\u0627\u061B \u0627\u0644\u0644\u0645\u0641\u0627\u0648\u064A\u0627\u062A \u0641\u064A\u0631\u0648\u0633\u064A \u063A\u0627\u0644\u0628\u064B\u0627.",
      trapEn: "Trap: neutrophilia usually bacterial; lymphocytosis usually viral."
    },
    {
      id: "plt",
      pct: 0.3,
      color: "#ef8f3c",
      ar: "\u0627\u0644\u0635\u0641\u0627\u0626\u062D \u0627\u0644\u062F\u0645\u0648\u064A\u0629",
      en: "Platelets",
      bodyAr: "\u2248150,000\u2013400,000/\xB5L\u060C \u0634\u0638\u0627\u064A\u0627 \u062E\u0644\u0627\u064A\u0627 \u0646\u0648\u0627\u0621\u060C \u0639\u0645\u0631\u0647\u0627 7\u201310 \u0623\u064A\u0627\u0645. \u062A\u0635\u0646\u0639 \u0627\u0644\u0633\u062F\u0627\u062F\u0629 \u0627\u0644\u0623\u0648\u0644\u064A\u0629 \u0641\u064A \u0627\u0644\u0625\u0631\u0642\u0627\u0621 (hemostasis) \u0642\u0628\u0644 \u0634\u0628\u0643\u0629 \u0627\u0644\u0641\u064A\u0628\u0631\u064A\u0646.",
      bodyEn: "\u2248150,000\u2013400,000/\xB5L, megakaryocyte fragments, 7\u201310-day lifespan. They form the primary plug in hemostasis before the fibrin mesh.",
      trapAr: "\u0641\u062E: \u0646\u0642\u0635 \u0627\u0644\u0635\u0641\u0627\u0626\u062D = \u0646\u0632\u0641 \u0633\u0637\u062D\u064A (petechiae)\u061B \u0646\u0642\u0635 \u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062A\u062C\u0644\u0637 = \u0646\u0632\u0641 \u0639\u0645\u064A\u0642.",
      trapEn: "Trap: low platelets = superficial bleeding (petechiae); factor deficiency = deep bleeding."
    }
  ];
  function bloodComponents(selId) {
    var cur = COMPONENTS.find(function(c) {
      return c.id === (selId || load().component);
    }) || COMPONENTS[0];
    save({ component: cur.id });
    var body = openSheet(L("\u{1F9EB} \u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062F\u0645", "\u{1F9EB} Blood components"));
    body.dataset.apex235 = "components";
    var tube = el("div", "apex235-tube");
    tube.setAttribute("aria-hidden", "true");
    COMPONENTS.forEach(function(c) {
      var seg = el("i");
      seg.style.height = Math.max(2, c.pct) + "%";
      seg.style.background = c.color;
      seg.title = c.en + " " + c.pct + "%";
      tube.append(seg);
    });
    var row = el("div", "an-act");
    COMPONENTS.forEach(function(c) {
      row.append(btn(c.en + " \xB7 " + c.pct + "%", function() {
        bloodComponents(c.id);
      }, c.id === cur.id ? "pri" : "an-chip"));
    });
    var out = el("div", "small");
    var quiz = el("div", null);
    quiz.append(el("b", "small", L("\u0627\u062E\u062A\u0628\u0631 \u0646\u0641\u0633\u0643: \u0623\u064A \u0645\u0643\u0648\u0651\u0646 \u0628\u0644\u0627 \u0646\u0648\u0627\u0629 \u0648\u0639\u0645\u0631\u0647 120 \u064A\u0648\u0645\u064B\u0627\u061F", "Test yourself: which component has no nucleus and lives 120 days?")));
    var qr = el("div", "an-act");
    COMPONENTS.forEach(function(c) {
      qr.append(btn(c.en, function() {
        var ok = c.id === "rbc";
        var p = load();
        save({ score: (p.score || 0) + (ok ? 1 : 0), answered: (p.answered || 0) + 1 });
        out.textContent = ok ? L("\u2705 \u0635\u062D\u064A\u062D", "\u2705 Correct") : L("\u274C \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A", "\u274C Try again");
      }));
    });
    quiz.append(qr, out);
    body.append(
      tube,
      el("p", "small muted", L("\u0634\u0631\u064A\u062D\u0629 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0648\u0627\u0644\u0635\u0641\u0627\u0626\u062D \u0645\u0643\u0628\u0651\u0631\u0629 \u0628\u0635\u0631\u064A\u064B\u0627 \u0644\u0644\u0631\u0624\u064A\u0629\u061B \u0627\u0644\u0646\u0633\u0628 \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629 0.7% \u06480.3%.", "WBC/platelet bands are enlarged for visibility; true shares are 0.7% and 0.3%.")),
      row,
      el("h3", null, cur.en),
      el("p", null, L(cur.bodyAr, cur.bodyEn)),
      el("p", "apex235-trap", L(cur.trapAr, cur.trapEn)),
      quiz,
      el("p", "small muted", L("\u0645\u062F\u064A\u0627\u062A \u0645\u0631\u062C\u0639\u064A\u0629 \u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u2014 \u062A\u062E\u062A\u0644\u0641 \u0642\u0644\u064A\u0644\u064B\u0627 \u0628\u064A\u0646 \u0627\u0644\u0645\u062E\u062A\u0628\u0631\u0627\u062A\u060C \u0644\u064A\u0633\u062A \u062A\u0634\u062E\u064A\u0635\u064B\u0627.", "Educational reference ranges \u2014 vary slightly by lab, not diagnosis."))
    );
  }
  var ORGANS = {
    kidney: {
      icon: "\u{1FAD8}",
      ar: "\u062F\u0627\u062E\u0644 \u0627\u0644\u0643\u0644\u064A\u0629 \u2014 \u0627\u0644\u0648\u0638\u064A\u0641\u0629",
      en: "Inside the kidney \u2014 function",
      sys: "urinary",
      pack: "urinary",
      re: /^kidney$/i,
      steps: [
        ["\u0627\u0644\u062A\u0631\u0634\u064A\u062D \u0627\u0644\u0643\u0628\u064A\u0628\u064A", "Glomerular filtration", "\u0643\u0644 \u0643\u0644\u064A\u0629 \u2248\u0645\u0644\u064A\u0648\u0646 \u0646\u0641\u0631\u0648\u0646. \u0645\u0639\u062F\u0644 \u0627\u0644\u062A\u0631\u0634\u064A\u062D GFR \u2248125 \u0645\u0644/\u062F\u0642\u064A\u0642\u0629 = \u2248180 \u0644\u062A\u0631/\u064A\u0648\u0645 \u064A\u064F\u0631\u0634\u064E\u0651\u062D\u060C \u0648\u064A\u064F\u0639\u0627\u062F \u0627\u0645\u062A\u0635\u0627\u0635 \u224899% \u0645\u0646\u0647. \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u064A\u064F\u0638\u0647\u0631 \u0627\u0644\u0643\u0644\u064A\u0629 \u0643\u0627\u0645\u0644\u0629\u061B \u0627\u0644\u0646\u0641\u0631\u0648\u0646 \u0645\u062C\u0647\u0631\u064A (\u0645\u0639\u0644\u0646).", "\u22481 million nephrons per kidney. GFR \u2248125 mL/min = \u2248180 L/day filtered, \u224899% reabsorbed. Model shows the whole kidney; the nephron is microscopic (declared)."],
        ["\u0627\u0644\u0623\u0646\u0628\u0648\u0628\u0629 \u0627\u0644\u0642\u0631\u064A\u0628\u0629 PCT", "Proximal tubule (PCT)", "\u062A\u0639\u064A\u062F \u0627\u0645\u062A\u0635\u0627\u0635 \u224865% \u0645\u0646 \u0627\u0644\u0645\u0627\u0621 \u0648\u0627\u0644\u0635\u0648\u062F\u064A\u0648\u0645\u060C \u0648\u0643\u0644 \u0627\u0644\u062C\u0644\u0648\u0643\u0648\u0632 \u0648\u0627\u0644\u0623\u062D\u0645\u0627\u0636 \u0627\u0644\u0623\u0645\u064A\u0646\u064A\u0629 \u062A\u0642\u0631\u064A\u0628\u064B\u0627\u060C \u0648\u0645\u0639\u0638\u0645 \u0627\u0644\u0628\u064A\u0643\u0631\u0628\u0648\u0646\u0627\u062A.", "Reabsorbs \u224865% of water and sodium, nearly all glucose and amino acids, most bicarbonate."],
        ["\u0639\u0631\u0648\u0629 \u0647\u0646\u0644\u064A", "Loop of Henle", "\u062A\u0635\u0646\u0639 \u062A\u062F\u0631\u062C \u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0641\u064A \u0627\u0644\u0646\u062E\u0627\u0639: \u0627\u0644\u0646\u0627\u0632\u0644 \u064A\u0641\u0642\u062F \u0645\u0627\u0621\u060C \u0648\u0627\u0644\u0635\u0627\u0639\u062F \u064A\u0636\u062E NaCl \u062F\u0648\u0646 \u0645\u0627\u0621 \u2014 \u0623\u0633\u0627\u0633 \u062A\u0631\u0643\u064A\u0632 \u0627\u0644\u0628\u0648\u0644.", "Builds the medullary gradient: descending loses water, ascending pumps NaCl without water \u2014 the basis of urine concentration."],
        ["\u0627\u0644\u0623\u0646\u0628\u0648\u0628\u0629 \u0627\u0644\u0628\u0639\u064A\u062F\u0629 \u0648\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u062C\u0627\u0645\u0639\u0629", "Distal tubule & collecting duct", "ADH \u064A\u0641\u062A\u062D \u0642\u0646\u0648\u0627\u062A \u0627\u0644\u0645\u0627\u0621 (\u0628\u0648\u0644 \u0645\u0631\u0643\u0632)\u060C \u0648\u0627\u0644\u0623\u0644\u062F\u0648\u0633\u062A\u064A\u0631\u0648\u0646 \u064A\u0639\u064A\u062F Na\u207A \u0648\u064A\u0637\u0631\u062F K\u207A/H\u207A. \u0627\u0644\u0646\u0627\u062A\u062C \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0628\u0648\u0644 \u22481\u20132 \u0644\u062A\u0631/\u064A\u0648\u0645.", "ADH opens water channels (concentrated urine); aldosterone reclaims Na\u207A, excretes K\u207A/H\u207A. Final urine \u22481\u20132 L/day."],
        ["\u0648\u0638\u0627\u0626\u0641 \u0647\u0631\u0645\u0648\u0646\u064A\u0629", "Endocrine roles", "\u0625\u0631\u064A\u062B\u0631\u0648\u0628\u0648\u064A\u062A\u064A\u0646 \u0644\u0635\u0646\u0639 \u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062F\u0645\u060C \u062A\u0641\u0639\u064A\u0644 \u0641\u064A\u062A\u0627\u0645\u064A\u0646 D\u060C \u0627\u0644\u0631\u064A\u0646\u064A\u0646 \u0644\u0636\u063A\u0637 \u0627\u0644\u062F\u0645 (RAAS)\u060C \u0648\u0636\u0628\u0637 \u0627\u0644\u062D\u0645\u0636\u2013\u0627\u0644\u0642\u0627\u0639\u062F\u0629.", "Erythropoietin for red-cell production, vitamin D activation, renin for blood pressure (RAAS), acid\u2013base balance."]
      ],
      trapAr: "\u0641\u062E: \u0627\u0631\u062A\u0641\u0627\u0639 \u0627\u0644\u0643\u0631\u064A\u0627\u062A\u064A\u0646\u064A\u0646 \u064A\u0639\u0646\u064A \u0627\u0646\u062E\u0641\u0627\u0636 GFR\u061B \u0648\u0627\u0644\u0643\u0644\u064A\u0629 \u0644\u064A\u0633\u062A \xAB\u0645\u0635\u0641\u0627\u0629\xBB \u0641\u0642\u0637 \u2014 \u0647\u064A \u063A\u062F\u0629 \u0635\u0645\u0627\u0621 \u0623\u064A\u0636\u064B\u0627.",
      trapEn: "Trap: rising creatinine means falling GFR; the kidney is also an endocrine gland, not just a filter."
    },
    heart: {
      icon: "\u{1FAC0}",
      ar: "\u062F\u0627\u062E\u0644 \u0627\u0644\u0642\u0644\u0628",
      en: "Inside the heart",
      sys: "cardiovascular",
      pack: "heart",
      re: /leaflet of mitral|wall of ventricle/i,
      steps: [
        ["\u0627\u0644\u062D\u062C\u0631\u0627\u062A \u0648\u0627\u0644\u0635\u0645\u0627\u0645\u0627\u062A", "Chambers & valves", "\u0623\u0630\u064A\u0646\u0627\u0646 \u0648\u0628\u0637\u064A\u0646\u0627\u0646\u061B \u0627\u0644\u062A\u0627\u062C\u064A \u0648\u062B\u0644\u0627\u062B\u064A \u0627\u0644\u0634\u0631\u0641\u0627\u062A \u0628\u064A\u0646 \u0627\u0644\u0623\u0630\u064A\u0646 \u0648\u0627\u0644\u0628\u0637\u064A\u0646\u060C \u0648\u0627\u0644\u0623\u0628\u0647\u0631\u064A \u0648\u0627\u0644\u0631\u0626\u0648\u064A \u0639\u0646\u062F \u0627\u0644\u0645\u062E\u0631\u062C. \u0627\u0644\u0635\u0645\u0627\u0645\u0627\u062A \u062A\u0645\u0646\u0639 \u0627\u0644\u0631\u062C\u0648\u0639 \u0648\u062A\u0642\u0633\u0645 \u0627\u0644\u062F\u0648\u0631\u062A\u064A\u0646.", "Two atria, two ventricles; mitral/tricuspid between atrium and ventricle, aortic/pulmonary at the outlets. Valves prevent backflow and separate the circuits."],
        ["\u0627\u0644\u062A\u0648\u0635\u064A\u0644 \u0627\u0644\u0643\u0647\u0631\u0628\u0627\u0626\u064A", "Conduction", "\u0627\u0644\u0639\u0642\u062F\u0629 \u0627\u0644\u062C\u064A\u0628\u064A\u0629 SA (\u0627\u0644\u0646\u0627\u0638\u0645) \u2190 \u0627\u0644\u0623\u0630\u064A\u0646\u0627\u0646 \u2190 \u0639\u0642\u062F\u0629 AV (\u062A\u0623\u062E\u064A\u0631) \u2190 \u062D\u0632\u0645\u0629 His \u2190 \u0623\u0644\u064A\u0627\u0641 Purkinje. \u0627\u0644\u062A\u0623\u062E\u064A\u0631 \u064A\u0633\u0645\u062D \u0628\u0627\u0645\u062A\u0644\u0627\u0621 \u0627\u0644\u0628\u0637\u064A\u0646\u064A\u0646.", "SA node (pacemaker) \u2192 atria \u2192 AV node (delay) \u2192 bundle of His \u2192 Purkinje fibers. The delay lets ventricles fill."],
        ["\u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0642\u0644\u0628\u064A\u0629", "Cardiac cycle", "\u0627\u0646\u0642\u0628\u0627\u0636 \u0623\u0630\u064A\u0646\u064A \u062B\u0645 \u0628\u0637\u064A\u0646\u064A \u062B\u0645 \u0627\u0631\u062A\u062E\u0627\u0621\u061B \u0627\u0644\u0635\u0648\u062A \u0627\u0644\u0623\u0648\u0644 \u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u062A\u0627\u062C\u064A/\u062B\u0644\u0627\u062B\u064A\u060C \u0648\u0627\u0644\u062B\u0627\u0646\u064A \u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u0623\u0628\u0647\u0631\u064A/\u0627\u0644\u0631\u0626\u0648\u064A.", "Atrial then ventricular systole, then diastole; S1 = mitral/tricuspid closure, S2 = aortic/pulmonary closure."]
      ],
      trapAr: "\u0641\u062E: \u0627\u0644\u0628\u0637\u064A\u0646 \u0627\u0644\u0623\u064A\u0633\u0631 \u0623\u0633\u0645\u0643 \u062C\u062F\u0627\u0631\u064B\u0627 \u0644\u0623\u0646\u0647 \u064A\u0636\u062E \u0636\u062F \u0636\u063A\u0637 \u062C\u0647\u0627\u0632\u064A.",
      trapEn: "Trap: the left ventricle has the thickest wall \u2014 it pumps against systemic pressure."
    },
    lung: {
      icon: "\u{1FAC1}",
      ar: "\u062F\u0627\u062E\u0644 \u0627\u0644\u0631\u0626\u0629",
      en: "Inside the lung",
      sys: "respiratory",
      pack: "respiratory",
      re: /bronchial tree/i,
      steps: [
        ["\u0627\u0644\u0634\u062C\u0631\u0629 \u0627\u0644\u0642\u0635\u0628\u064A\u0629", "Bronchial tree", "\u0627\u0644\u0642\u0635\u0628\u0629 \u2190 \u0642\u0635\u0628\u062A\u0627\u0646 \u0631\u0626\u064A\u0633\u064A\u062A\u0627\u0646 \u2190 \u0641\u0635\u064A\u0629 \u2190 \u0642\u0637\u0639\u064A\u0629 \u2190 \u0642\u0635\u064A\u0628\u0627\u062A \u2190 \u062D\u0648\u064A\u0635\u0644\u0627\u062A (\u2248300 \u0645\u0644\u064A\u0648\u0646). \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u064A\u064F\u0638\u0647\u0631 \u0627\u0644\u0634\u062C\u0631\u0629\u061B \u0627\u0644\u062D\u0648\u064A\u0635\u0644\u0627\u062A \u0645\u062C\u0647\u0631\u064A\u0629 (\u0645\u0639\u0644\u0646).", "Trachea \u2192 main \u2192 lobar \u2192 segmental bronchi \u2192 bronchioles \u2192 \u2248300 million alveoli. Model shows the tree; alveoli are microscopic (declared)."],
        ["\u0627\u0644\u0633\u0631\u0641\u0627\u0643\u062A\u0627\u0646\u062A", "Surfactant", "\u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u0646\u0648\u0639 \u0627\u0644\u062B\u0627\u0646\u064A \u062A\u0641\u0631\u0632\u0647 \u0644\u064A\u062E\u0641\u0636 \u0627\u0644\u062A\u0648\u062A\u0631 \u0627\u0644\u0633\u0637\u062D\u064A \u0648\u064A\u0645\u0646\u0639 \u0627\u0646\u062E\u0645\u0627\u0635 \u0627\u0644\u062D\u0648\u064A\u0635\u0644\u0627\u062A \u0639\u0646\u062F \u0627\u0644\u0632\u0641\u064A\u0631.", "Type II cells secrete it to lower surface tension and stop alveoli collapsing on expiration."],
        ["\u0627\u0644\u062A\u0647\u0648\u064A\u0629/\u0627\u0644\u062A\u0631\u0648\u064A\u0629 V/Q", "Ventilation/perfusion", "\u062A\u0628\u0627\u062F\u0644 \u0641\u0639\u0627\u0644 \u064A\u062D\u062A\u0627\u062C \u0647\u0648\u0627\u0621\u064B \u0648\u062F\u0645\u064B\u0627 \u0645\u0639\u064B\u0627 \u0641\u064A \u0646\u0641\u0633 \u0627\u0644\u0648\u062D\u062F\u0629\u061B \u0627\u062E\u062A\u0644\u0627\u0644 \u0627\u0644\u0646\u0633\u0628\u0629 \u0633\u0628\u0628 \u0634\u0627\u0626\u0639 \u0644\u0646\u0642\u0635 \u0627\u0644\u0623\u0643\u0633\u062C\u064A\u0646.", "Effective exchange needs air and blood in the same unit; V/Q mismatch is a common cause of hypoxia."]
      ],
      trapAr: "\u0641\u062E: \u0627\u0644\u0642\u0635\u0628\u0629 \u0627\u0644\u064A\u0645\u0646\u0649 \u0623\u0648\u0633\u0639 \u0648\u0623\u0642\u0635\u0631 \u0648\u0623\u0643\u062B\u0631 \u0639\u0645\u0648\u062F\u064A\u0629 \u2014 \u0627\u0644\u062C\u0633\u0645 \u0627\u0644\u063A\u0631\u064A\u0628 \u064A\u062F\u062E\u0644\u0647\u0627 \u063A\u0627\u0644\u0628\u064B\u0627.",
      trapEn: "Trap: the right main bronchus is wider, shorter, more vertical \u2014 foreign bodies favor it."
    },
    liver: {
      icon: "\u{1F7E4}",
      ar: "\u062F\u0627\u062E\u0644 \u0627\u0644\u0643\u0628\u062F",
      en: "Inside the liver",
      sys: "cardiovascular",
      pack: "vessels",
      re: /hepatic vein|liver/i,
      steps: [
        ["\u0625\u0645\u062F\u0627\u062F \u0645\u0632\u062F\u0648\u062C", "Dual supply", "\u0627\u0644\u0648\u0631\u064A\u062F \u0627\u0644\u0628\u0627\u0628\u064A \u224875% \u0645\u0646 \u0627\u0644\u062F\u0645 (\u063A\u0630\u0627\u0621 \u0645\u0646 \u0627\u0644\u0623\u0645\u0639\u0627\u0621) \u0648\u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0643\u0628\u062F\u064A \u224825% (\u0623\u0643\u0633\u062C\u064A\u0646). \u0627\u0644\u0641\u0635\u064A\u0635 \u0627\u0644\u0643\u0628\u062F\u064A \u0648\u062D\u062F\u0629 \u0645\u062C\u0647\u0631\u064A\u0629 (\u0645\u0639\u0644\u0646\u0629 \u2014 \u063A\u064A\u0631 \u0645\u0646\u0645\u0630\u062C\u0629).", "Portal vein \u224875% of flow (nutrients from gut), hepatic artery \u224825% (oxygen). The lobule is microscopic (declared, not modeled)."],
        ["\u0627\u0644\u0648\u0638\u0627\u0626\u0641", "Functions", "\u0635\u0646\u0639 \u0627\u0644\u0623\u0644\u0628\u0648\u0645\u064A\u0646 \u0648\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062A\u062C\u0644\u0637\u060C \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0633\u0645\u0648\u0645\u060C \u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u062C\u0644\u064A\u0643\u0648\u062C\u064A\u0646\u060C \u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0635\u0641\u0631\u0627\u0621\u060C \u0648\u062A\u0643\u0633\u064A\u0631 \u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u0642\u062F\u064A\u0645\u0629.", "Makes albumin and clotting factors, detoxifies, stores glycogen, produces bile, breaks down old red cells."]
      ],
      trapAr: "\u0641\u062E: \u062F\u0645 \u0627\u0644\u0628\u0627\u0628\u064A \u0648\u0631\u064A\u062F\u064A \u0644\u0643\u0646\u0647 \u063A\u0646\u064A \u0628\u0627\u0644\u063A\u0630\u0627\u0621 \u2014 \xAB\u0648\u0631\u064A\u062F\u064A\xBB \u0644\u0627 \u062A\u0639\u0646\u064A \u0639\u062F\u064A\u0645 \u0627\u0644\u0641\u0627\u0626\u062F\u0629.",
      trapEn: "Trap: portal blood is venous yet nutrient-rich \u2014 \u201Cvenous\u201D does not mean useless."
    }
  };
  function insideOrgan(id, stepIdx) {
    var organ = ORGANS[id] || ORGANS.kidney;
    var st = { i: Math.max(0, Math.min(organ.steps.length - 1, stepIdx || 0)), on: false };
    var go = function(i) {
      st.i = i;
      save({ organ: id, organStep: i });
      var s = organ.steps[i];
      var body = openSheet(organ.icon + " " + organ.en);
      body.dataset.apex235 = "organ-" + id;
      var picker = el("div", "an-act");
      Object.keys(ORGANS).forEach(function(k) {
        picker.append(btn(
          ORGANS[k].icon + " " + ORGANS[k].en.replace("Inside the ", "").replace(" \u2014 function", ""),
          function() {
            insideOrgan(k, 0);
          },
          k === id ? "pri" : "an-chip"
        ));
      });
      body.append(
        picker,
        el("div", "apex235-stage", L("\u062E\u0637\u0648\u0629 ", "Step ") + (i + 1) + "/" + organ.steps.length),
        el("h3", null, L(s[0], s[1])),
        el("p", null, L(s[2], s[3])),
        el("p", "apex235-trap", L(organ.trapAr, organ.trapEn)),
        dots(organ.steps.length, i, go),
        nav(i, organ.steps.length, go, st)
      );
      jump(organ.sys, organ.pack, organ.re);
    };
    go(st.i);
  }
  function collapsedPref() {
    var v = load().panelCollapsed;
    return v == null ? window.innerWidth <= 480 : !!v;
  }
  function applyCollapsed(studio, on) {
    studio.classList.toggle("apex235-collapsed", on);
    var bar = studio.parentElement && studio.parentElement.querySelector(":scope > .an-bar");
    if (bar) bar.classList.toggle("apex235-collapsed", on);
    var t = studio.querySelector(".apex235-collapse");
    if (t) {
      t.setAttribute("aria-expanded", String(!on));
      t.textContent = on ? L("\u25B8 \u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u0644\u0648\u062D\u0629", "\u25B8 Show panel") : L("\u25BE \u0637\u064A \u0627\u0644\u0644\u0648\u062D\u0629", "\u25BE Collapse panel");
    }
  }
  function ensureTools() {
    var studio = document.querySelector(".an-root .an-oldtools");
    if (!studio || studio.dataset.apex235) return;
    studio.dataset.apex235 = "1";
    var tools = el("div", "apex235-tools");
    var collapse = btn("", function() {
      var on = !studio.classList.contains("apex235-collapsed");
      save({ panelCollapsed: on });
      applyCollapsed(studio, on);
    }, "an-chip apex235-collapse");
    tools.append(
      btn(L("\u{1FA78} \u0631\u062D\u0644\u0629 \u0627\u0644\u062F\u0645 \u0627\u0644\u0643\u0627\u0645\u0644\u0629", "\u{1FA78} Full blood journey"), function() {
        bloodJourney();
      }),
      btn(L("\u{1F9EB} \u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062F\u0645", "\u{1F9EB} Blood components"), function() {
        bloodComponents();
      }),
      btn(L("\u{1FAC0} \u062F\u0627\u062E\u0644 \u0627\u0644\u0623\u0639\u0636\u0627\u0621", "\u{1FAC0} Inside organs"), function() {
        insideOrgan(load().organ || "kidney", load().organStep || 0);
      }),
      btn(L("\u26F6 \u062A\u0623\u0637\u064A\u0631 \u0627\u0644\u0646\u0645\u0648\u0630\u062C", "\u26F6 Frame model"), function() {
        if (window.__anatomy && window.__anatomy.frameAll) window.__anatomy.frameAll();
      }),
      collapse
    );
    studio.prepend(tools);
    applyCollapsed(studio, collapsedPref());
  }
  var mo = new MutationObserver(function() {
    if (document.body.classList.contains("anatomy-route")) ensureTools();
  });
  function boot() {
    ensureTools();
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot);
  else boot();
  window.__apexV5235 = { bloodJourney, bloodComponents, insideOrgan, closeSheet, JOURNEY, COMPONENTS, ORGANS };
})();
