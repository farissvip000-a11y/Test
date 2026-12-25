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
  var STATIONS = [
    [0.02, "\u0627\u0644\u0623\u0630\u064A\u0646\u0627\u0646 \u064A\u0646\u0642\u0628\u0636\u0627\u0646 \u2014 \u062F\u0641\u0639 \u0623\u062E\u064A\u0631 \u0644\u0644\u0628\u0637\u064A\u0646\u064A\u0646", "Atria contract \u2014 final push into ventricles", /cavity of atrium/i, /يمين/],
    [0.18, "\u0627\u0644\u0635\u0645\u0627\u0645\u0627\u062A \u0627\u0644\u0623\u0630\u064A\u0646\u064A\u0629 \u0627\u0644\u0628\u0637\u064A\u0646\u064A\u0629 \u062A\u063A\u0644\u0642 \u2014 \u0635\u0648\u062A \u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u0623\u0648\u0644", "AV valves close \u2014 first heart sound", /leaflet of (mitral|tricuspid)/i, null],
    [0.3, "\u0627\u0644\u0628\u0637\u064A\u0646\u0627\u0646 \u064A\u0646\u0642\u0628\u0636\u0627\u0646 \u2014 \u0627\u0644\u062F\u0645 \u064A\u062E\u0631\u062C \u0644\u0644\u0623\u0628\u0647\u0631 \u0648\u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0631\u0626\u0648\u064A", "Ventricles contract \u2014 blood ejects to aorta and pulmonary artery", /wall of ventricle/i, null],
    [0.48, "\u0627\u0644\u0635\u0645\u0627\u0645\u0627\u062A \u0627\u0644\u0634\u0631\u064A\u0627\u0646\u064A\u0629 \u062A\u063A\u0644\u0642 \u2014 \u0635\u0648\u062A \u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u062B\u0627\u0646\u064A", "Arterial valves close \u2014 second heart sound", /cusp of (aortic|pulmonary) valve/i, null],
    [0.68, "\u0627\u0646\u0628\u0633\u0627\u0637 \u0648\u0627\u0645\u062A\u0644\u0627\u0621 \u2014 \u0627\u0644\u062F\u0645 \u064A\u0639\u0648\u062F \u0645\u0646 \u0627\u0644\u0623\u062C\u0648\u0641\u064A\u0646 \u0648\u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u0627\u0644\u0631\u0626\u0648\u064A\u0629", "Relaxation and filling \u2014 blood returns from cavae and pulmonary veins", /cavity of atrium/i, /يسار/]
  ];
  var timer = 0;
  function openHeart() {
    var root = document.querySelector(".an-root") || document.body;
    var old = root.querySelector(".apex240-heart");
    if (old) old.remove();
    var sheet = el("section", "apex235-sheet apex238-sheet apex240-heart");
    var head = el("div", "apex235-head");
    head.append(
      el("b", null, L("\u2764\uFE0F \u0642\u0644\u0628 \u0628\u0634\u0631\u064A \u062D\u0642\u064A\u0642\u064A \u064A\u0646\u0628\u0636 \u0648\u064A\u0636\u062E", "\u2764\uFE0F Real human heart \u2014 beating and pumping")),
      btn(L("\u2715 \u0625\u063A\u0644\u0627\u0642", "\u2715 Close"), function() {
        clearInterval(timer);
        if (window.__anatomy && window.__anatomy.stopHeartPump) window.__anatomy.stopHeartPump();
        sheet.remove();
        sync();
      })
    );
    var body = el("div", "apex235-body");
    var status = el("p", "apex240-status", L("\u062C\u0627\u0631\u064D \u0641\u062A\u062D \u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u062C\u0633\u0645\u2026", "Opening the real heart inside the model\u2026"));
    status.setAttribute("aria-live", "polite");
    var facts = el("p", "small");
    var playBtn = btn(L("\u23F8 \u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u0646\u0628\u0636", "\u23F8 Pause beat"), function() {
      var A2 = window.__anatomy;
      if (!A2 || !A2.heartState) return;
      var st = A2.setHeartPlaying(!A2.heartState().playing);
      playBtn.textContent = st.playing ? L("\u23F8 \u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u0646\u0628\u0636", "\u23F8 Pause beat") : L("\u25B6 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0646\u0628\u0636", "\u25B6 Play beat");
    }, "pri");
    var bpm = el("input");
    bpm.type = "range";
    bpm.min = "40";
    bpm.max = "140";
    bpm.value = "72";
    bpm.setAttribute("aria-label", L("\u0646\u0628\u0636 \u0627\u0644\u0642\u0644\u0628 \u0641\u064A \u0627\u0644\u062F\u0642\u064A\u0642\u0629", "Heart rate bpm"));
    var bpmVal = el("span", "small", "72 bpm");
    bpm.oninput = function() {
      bpmVal.textContent = bpm.value + " bpm";
      if (window.__anatomy) window.__anatomy.setHeartRate(Number(bpm.value));
    };
    var row = el("div", "an-act");
    row.append(playBtn);
    var stationRow = el("div", "an-act");
    STATIONS.forEach(function(s, i) {
      stationRow.append(btn(i + 1 + " \xB7 " + s[2].split(" \u2014 ")[0], function() {
        var A2 = window.__anatomy;
        if (!A2) return;
        A2.setHeartPlaying(false);
        A2.setHeartPhase(s[0]);
        playBtn.textContent = L("\u25B6 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0646\u0628\u0636", "\u25B6 Play beat");
        status.textContent = s[2];
        sync();
      }));
    });
    var compRow = el("div", "an-act");
    [
      ["rbc", "\u{1F534} \u0643\u0631\u064A\u0627\u062A \u062D\u0645\u0631\u0627\u0621", "\u{1F534} RBC"],
      ["wbc", "\u26AA \u0643\u0631\u064A\u0627\u062A \u0628\u064A\u0636\u0627\u0621", "\u26AA WBC"],
      ["plt", "\u{1F7E1} \u0635\u0641\u0627\u0626\u062D", "\u{1F7E1} Platelets"],
      ["plasma", "\u{1F7E0} \u0628\u0644\u0627\u0632\u0645\u0627", "\u{1F7E0} Plasma"]
    ].forEach(function(c) {
      var on = true;
      var b = btn(c[2], function() {
        on = !on;
        b.setAttribute("aria-pressed", String(on));
        b.style.opacity = on ? "1" : ".45";
        if (window.__anatomy) window.__anatomy.setBloodShow(c[0], on);
      });
      b.setAttribute("aria-pressed", "true");
      compRow.append(b);
    });
    var note = el("p", "small", L(
      "\u0647\u0630\u0627 \u0642\u0644\u0628 BodyParts3D \u0627\u0644\u0628\u0634\u0631\u064A \u0627\u0644\u0645\u0631\u062E\u0635 \u0646\u0641\u0633\u0647 (CC BY 4.0) \u2014 \u062C\u062F\u0631\u0627\u0646 \u0648\u062A\u062C\u0627\u0648\u064A\u0641 \u0648\u0635\u0645\u0627\u0645\u0627\u062A \u062D\u0642\u064A\u0642\u064A\u0629 \u062A\u0646\u0642\u0628\u0636\u060C \u0644\u0627 \u0645\u0631\u0628\u0639\u0627\u062A. \u0627\u0644\u062F\u0645 \u0627\u0644\u0623\u062D\u0645\u0631 \u0645\u0624\u0643\u0633\u062C \u0648\u0627\u0644\u0623\u0632\u0631\u0642 \u0641\u0642\u064A\u0631 \u0628\u0627\u0644\u0623\u0643\u0633\u062C\u064A\u0646\u061B \u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0631\u0626\u0648\u064A \u064A\u062D\u0645\u0644 \u062F\u0645\u064B\u0627 \u063A\u064A\u0631 \u0645\u0624\u0643\u0633\u062C (\u0641\u062E \u0627\u0645\u062A\u062D\u0627\u0646). \u062C\u0647\u0627\u0632 \u0627\u0644\u062A\u0648\u0635\u064A\u0644 \u0627\u0644\u0643\u0647\u0631\u0628\u0627\u0626\u064A \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0627\u0644\u0646\u0645\u0648\u0630\u062C\u060C \u0641\u0627\u0644\u062A\u0648\u0642\u064A\u062A \u062A\u0639\u0644\u064A\u0645\u064A \u0645\u0639\u0644\u0646.",
      "This is the licensed BodyParts3D human heart itself (CC BY 4.0) \u2014 real walls, cavities and valves contracting, no boxes. Red blood is oxygenated, blue is oxygen-poor; the pulmonary artery carries deoxygenated blood (exam trap). The conduction system is absent from the model, so timing is declared educational."
    ));
    body.append(
      status,
      facts,
      row,
      el("label", "small", L("\u0627\u0644\u0646\u0628\u0636", "Heart rate")),
      bpm,
      bpmVal,
      el("h3", null, L("\u0645\u062D\u0637\u0627\u062A \u0627\u0644\u0646\u0628\u0636\u0629 \u2014 \u0627\u0636\u063A\u0637 \u0644\u062A\u0631\u0627\u0647\u0627 \u0641\u064A \u0627\u0644\u0642\u0644\u0628", "Beat stations \u2014 tap to see it in the heart")),
      stationRow,
      el("h3", null, L("\u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u0645\u062A\u062D\u0631\u0643\u0629", "Moving blood components")),
      compRow,
      note
    );
    sheet.append(head, body);
    root.append(sheet);
    sync();
    var A = window.__anatomy;
    if (A && A.openSystem) A.openSystem("cardiovascular", "all");
    var tries = 0;
    clearInterval(timer);
    timer = setInterval(function() {
      var cur = window.__anatomy;
      if (cur && cur.startHeartPump) {
        var st = cur.startHeartPump({ bpm: Number(bpm.value) });
        if (st && st.ok !== false && st.parts > 0) {
          clearInterval(timer);
          status.textContent = L(
            "\u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u064A\u0646\u0628\u0636 \u0627\u0644\u0622\u0646 \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u062C\u0633\u0645 \u2014 \u062F\u0648\u0651\u0631 \u0648\u0642\u0631\u0651\u0628 \u0628\u062D\u0631\u064A\u0629\u060C \u0644\u0627 \u0634\u064A\u0621 \u064A\u063A\u0637\u064A\u0647.",
            "The real heart is beating inside the model \u2014 rotate and zoom freely, nothing covers it."
          );
          facts.textContent = L("\u0623\u062C\u0632\u0627\u0621 \u0642\u0644\u0628 \u062D\u0642\u064A\u0642\u064A\u0629: ", "Real heart parts: ") + st.parts + L(" \xB7 \u062D\u062C\u0631\u0627\u062A: ", " \xB7 chambers: ") + st.chambers + L(" \xB7 \u0635\u0645\u0627\u0645\u0627\u062A: ", " \xB7 valves: ") + st.valves + L(" \xB7 \u062C\u0633\u064A\u0645\u0627\u062A \u062F\u0645: ", " \xB7 blood particles: ") + st.particles + " \xB7 " + st.bpm + " bpm \xB7 " + L("\u0646\u062A\u0627\u062C \u0627\u0644\u0642\u0644\u0628 \u2248", "cardiac output \u2248") + (st.bpm * 0.07).toFixed(1) + L(" \u0644\u062A\u0631/\u062F\u0642\u064A\u0642\u0629", " L/min");
          sync();
          [450, 1100].forEach(function(ms) {
            setTimeout(function() {
              if (sheet.isConnected && window.__anatomy && window.__anatomy.heartState().on)
                window.__anatomy.goto({ yaw: -0.35, pitch: 0.1, dist: 0.48, t: window.__anatomy.heartState().center });
            }, ms);
          });
          return;
        }
      }
      if (++tries > 40) {
        clearInterval(timer);
        status.textContent = L(
          "\u062A\u0639\u0630\u0651\u0631 \u0628\u062F\u0621 \u0627\u0644\u0642\u0644\u0628 \u2014 \u0627\u0641\u062A\u062D \u0646\u0638\u0627\u0645 \u0627\u0644\u0642\u0644\u0628 \u0648\u0627\u0644\u0623\u0648\u0639\u064A\u0629 \u062B\u0645 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A.",
          "Could not start the heart \u2014 open the cardiovascular system and retry."
        );
      }
    }, 300);
    return sheet;
  }
  function relabelChip() {
    document.querySelectorAll(".an-root button").forEach(function(b) {
      if (/قلب يضخ ووظائف|Beating heart & functions/.test(b.textContent) && !b.dataset.apex240) {
        b.dataset.apex240 = "1";
        b.textContent = L("\u2764\uFE0F \u0642\u0644\u0628 \u0628\u0634\u0631\u064A \u064A\u0646\u0628\u0636", "\u2764\uFE0F Human heart beating");
        b.onclick = openHeart;
      }
    });
  }
  var mo = new MutationObserver(relabelChip);
  function boot() {
    relabelChip();
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot);
  else boot();
  window.__apexHeart240 = {
    open: openHeart,
    stations: STATIONS.length,
    state: function() {
      return window.__anatomy && window.__anatomy.heartState ? window.__anatomy.heartState() : null;
    }
  };
})();
