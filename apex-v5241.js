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
  var KINDS = ["atria", "avvalves", "ventricles", "semilunar", "filling"];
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
    var old = root.querySelector(".apex241-heart");
    if (old) old.remove();
    var sheet = el("section", "apex235-sheet apex238-sheet apex241-heart");
    var head = el("div", "apex235-head");
    head.append(
      el("b", null, L("\u2764\uFE0F \u0642\u0644\u0628 \u0628\u0634\u0631\u064A \u062D\u0642\u064A\u0642\u064A \u064A\u0646\u0628\u0636 \u0648\u064A\u0636\u062E", "\u2764\uFE0F Real human heart \u2014 beating and pumping")),
      btn(L("\u2715 \u0625\u063A\u0644\u0627\u0642", "\u2715 Close"), function() {
        clearInterval(timer);
        if (window.__anatomy && window.__anatomy.stopHeartPump) {
          window.__anatomy.stopHeartPump();
          if (window.__anatomy.clearHeartHighlight) window.__anatomy.clearHeartHighlight();
        }
        sheet.remove();
        sync();
      })
    );
    var body = el("div", "apex235-body");
    var status = el("p", "apex241-status", L("\u062C\u0627\u0631\u064D \u0641\u062A\u062D \u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u062C\u0633\u0645\u2026", "Opening the real heart inside the model\u2026"));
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
      if (window.__anatomy) updateFacts(window.__anatomy.setHeartRate(Number(bpm.value)));
    };
    var row = el("div", "an-act");
    row.append(playBtn);
    var ecg = el("div", "apex241-ecg");
    ecg.innerHTML = '<svg viewBox="0 0 300 60" width="100%" height="54" aria-hidden="true"><polyline fill="none" stroke="#e11d48" stroke-width="2.5" points="0,42 40,42 52,34 64,42 92,42 100,50 108,8 116,54 124,42 160,42 176,30 196,42 300,42"/><line class="apex241-ecgmark" x1="0" y1="2" x2="0" y2="58" stroke="#2563eb" stroke-width="2"/></svg>';
    var cond = el("p", "small", L(
      "\u0627\u0644\u062A\u0648\u0635\u064A\u0644 (\u062A\u0639\u0644\u064A\u0645\u064A\u060C \u0627\u0644\u062C\u0647\u0627\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0627\u0644\u0646\u0645\u0648\u0630\u062C): SA \u2190 AV \u2190 \u0623\u0630\u064A\u0646\u0627\u0646 \u2190 \u0628\u0637\u064A\u0646\u0627\u0646 \xB7 P \u062B\u0645 QRS \u062B\u0645 T",
      "Conduction (educational, system absent from model): SA \u2192 AV \u2192 atria \u2192 ventricles \xB7 P, QRS, T"
    ));
    function updateFacts(st) {
      if (!st) return;
      facts.textContent = L("\u0623\u062C\u0632\u0627\u0621 \u0642\u0644\u0628 \u062D\u0642\u064A\u0642\u064A\u0629: ", "Real heart parts: ") + st.parts + L(" \xB7 4 \u062D\u062C\u0631\u0627\u062A (", " \xB7 4 chambers (") + st.chamberParts + L(" \u062C\u0632\u0621 \u062C\u062F\u0627\u0631/\u062A\u062C\u0648\u064A\u0641)", " wall/cavity pieces)") + L(" \xB7 4 \u0635\u0645\u0627\u0645\u0627\u062A (", " \xB7 4 valves (") + st.valves + L(" \u0648\u0631\u064A\u0642\u0629)", " leaflets)") + L(" \xB7 \u062C\u0633\u064A\u0645\u0627\u062A \u062F\u0645: ", " \xB7 blood particles: ") + st.particles + " \xB7 " + st.bpm + " bpm \xB7 SV " + st.sv + " mL \xB7 EF " + Math.round(st.sv / st.edv * 100) + "% \xB7 " + L("\u0646\u062A\u0627\u062C \u0627\u0644\u0642\u0644\u0628 \u2248", "cardiac output \u2248") + st.co.toFixed(1) + L(" \u0644\u062A\u0631/\u062F\u0642\u064A\u0642\u0629", " L/min");
    }
    var stationRow = el("div", "an-act");
    STATIONS.forEach(function(s, i) {
      stationRow.append(btn(i + 1 + " \xB7 " + s[2].split(" \u2014 ")[0], function() {
        var A2 = window.__anatomy;
        if (!A2) return;
        A2.setHeartPlaying(false);
        A2.setHeartPhase(s[0]);
        var hl = A2.highlightHeartStation ? A2.highlightHeartStation(KINDS[i]) : 0;
        stationRow.querySelectorAll("button").forEach(function(x) {
          x.setAttribute("aria-pressed", "false");
        });
        this.setAttribute("aria-pressed", "true");
        playBtn.textContent = L("\u25B6 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0646\u0628\u0636", "\u25B6 Play beat");
        status.textContent = s[2] + L(" \u2014 \u0623\u062C\u0632\u0627\u0621 \u0645\u0628\u0631\u0632\u0629 \u0641\u0639\u0644\u064A\u064B\u0627: ", " \u2014 parts actually highlighted: ") + hl;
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
    var details = el("details", "apex241-details");
    var sum = el("summary", null, L("\u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062F\u0645 \u0648\u062D\u062C\u0645 \u0627\u0644\u0636\u0631\u0628\u0629", "Blood components & stroke volume"));
    var edv = el("input");
    edv.type = "range";
    edv.min = "80";
    edv.max = "160";
    edv.value = "120";
    edv.setAttribute("aria-label", "EDV mL");
    var esv = el("input");
    esv.type = "range";
    esv.min = "30";
    esv.max = "90";
    esv.value = "50";
    esv.setAttribute("aria-label", "ESV mL");
    var loadVal = el("span", "small", "EDV 120 \xB7 ESV 50 \xB7 SV 70 mL");
    function onLoad() {
      loadVal.textContent = "EDV " + edv.value + " \xB7 ESV " + esv.value + " \xB7 SV " + (edv.value - esv.value) + " mL";
      if (window.__anatomy) updateFacts(window.__anatomy.setHeartLoad(Number(edv.value), Number(esv.value)));
    }
    edv.oninput = onLoad;
    esv.oninput = onLoad;
    details.append(
      sum,
      el("h3", null, L("\u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u0645\u062A\u062D\u0631\u0643\u0629", "Moving blood components")),
      compRow,
      el("label", "small", "EDV"),
      edv,
      el("label", "small", "ESV"),
      esv,
      loadVal
    );
    body.append(
      status,
      facts,
      ecg,
      cond,
      row,
      el("label", "small", L("\u0627\u0644\u0646\u0628\u0636", "Heart rate")),
      bpm,
      bpmVal,
      el("h3", null, L("\u0645\u062D\u0637\u0627\u062A \u0627\u0644\u0646\u0628\u0636\u0629 \u2014 \u0627\u0636\u063A\u0637 \u0644\u062A\u0631\u0627\u0647\u0627 \u0645\u0628\u0631\u0632\u0629 \u0641\u064A \u0627\u0644\u0642\u0644\u0628", "Beat stations \u2014 tap to see it highlighted in the heart")),
      stationRow,
      details,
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
          updateFacts(st);
          var mark = ecg.querySelector(".apex241-ecgmark");
          var ecgTimer = setInterval(function() {
            if (!sheet.isConnected) {
              clearInterval(ecgTimer);
              return;
            }
            var hs = window.__anatomy && window.__anatomy.heartState();
            if (hs && mark) {
              var x = String(Math.round(hs.phase * 300));
              mark.setAttribute("x1", x);
              mark.setAttribute("x2", x);
            }
          }, 120);
          sync();
          var touched = false;
          var cv = document.querySelector(".an-stage canvas.gl");
          if (cv) cv.addEventListener("pointerdown", function() {
            touched = true;
          }, { once: true });
          setTimeout(function() {
            if (!touched && sheet.isConnected && window.__anatomy && window.__anatomy.heartState().on)
              window.__anatomy.goto({ yaw: -0.35, pitch: 0.1, dist: 0.48, t: window.__anatomy.heartState().center });
          }, 600);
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
  function openSkeleton() {
    var root = document.querySelector(".an-root") || document.body;
    var old = root.querySelector(".apex241-skel");
    if (old) old.remove();
    var sheet = el("section", "apex235-sheet apex238-sheet apex241-skel");
    var head = el("div", "apex235-head");
    head.append(
      el("b", null, L("\u{1F9B4} \u0647\u064A\u0643\u0644 \u0639\u0638\u0645\u064A \u062D\u064A", "\u{1F9B4} Living skeleton")),
      btn(L("\u2715 \u0625\u063A\u0644\u0627\u0642", "\u2715 Close"), function() {
        if (window.__anatomy && window.__anatomy.stopSkeletonAlive) window.__anatomy.stopSkeletonAlive();
        sheet.remove();
        sync();
      })
    );
    var body = el("div", "apex235-body");
    var status = el("p", "apex241-status", L("\u062C\u0627\u0631\u064D \u0625\u062D\u064A\u0627\u0621 \u0627\u0644\u0647\u064A\u0643\u0644\u2026", "Bringing the skeleton to life\u2026"));
    status.setAttribute("aria-live", "polite");
    body.append(status, el("p", "small", L(
      "\u0647\u0646\u062F\u0633\u0629 BodyParts3D \u0627\u0644\u0645\u0631\u062E\u0635\u0629 \u0646\u0641\u0633\u0647\u0627 (CC BY 4.0) \u062A\u062A\u0646\u0641\u0633: \u0627\u0644\u0642\u0641\u0635 \u0627\u0644\u0635\u062F\u0631\u064A \u064A\u062A\u0633\u0639 12 \u0645\u0631\u0629/\u062F\u0642\u064A\u0642\u0629\u060C \u0627\u0644\u0643\u062A\u0641\u0627\u0646 \u064A\u0631\u062A\u0641\u0639\u0627\u0646\u060C \u0627\u0644\u0639\u0645\u0648\u062F \u064A\u062A\u0645\u0627\u064A\u0644\u060C \u0627\u0644\u062C\u0645\u062C\u0645\u0629 \u062A\u0648\u0645\u0626 \u0648\u0627\u0644\u0641\u0643 \u064A\u062A\u062D\u0631\u0643 \u2014 \u0644\u0627 \u0631\u0633\u0645 \u0628\u062F\u064A\u0644 \u0648\u0644\u0627 \u0634\u064A\u0621 \u064A\u063A\u0637\u064A \u0627\u0644\u0645\u062C\u0633\u0645.",
      "The licensed BodyParts3D geometry itself breathes: ribcage expands 12/min, shoulders rise, spine sways, skull nods and jaw moves \u2014 no substitute drawing, nothing covers the model."
    )));
    sheet.append(head, body);
    root.append(sheet);
    sync();
    var A = window.__anatomy;
    if (A && A.openSystem) A.openSystem("skeleton", "all");
    var tries = 0;
    var iv = setInterval(function() {
      var cur = window.__anatomy;
      var isSkel = cur && cur.parts && cur.parts.length > 50 && cur.parts.some(function(p) {
        return /rib|vertebra|femur|humerus/i.test(p.en || "");
      }) && !cur.parts.some(function(p) {
        return /cavity of ventricle/i.test(p.en || "");
      });
      if (isSkel && cur.startSkeletonAlive) {
        var st = cur.startSkeletonAlive();
        if (st && st.on) {
          status.textContent = L("\u0627\u0644\u0647\u064A\u0643\u0644 \u062D\u064A \u0627\u0644\u0622\u0646: \u064A\u062A\u0646\u0641\u0633 \u0648\u064A\u062A\u0645\u0627\u064A\u0644 \u2014 \u062F\u0648\u0651\u0631 \u0648\u0642\u0631\u0651\u0628 \u0628\u062D\u0631\u064A\u0629.", "The skeleton is alive now: breathing and swaying \u2014 rotate and zoom freely.");
          sync();
          if (++tries > 25) clearInterval(iv);
          return;
        }
      }
      if (++tries > 90) {
        clearInterval(iv);
        status.textContent = L("\u062A\u0639\u0630\u0651\u0631 \u0628\u062F\u0621 \u0627\u0644\u0647\u064A\u0643\u0644 \u0627\u0644\u062D\u064A \u2014 \u0627\u0641\u062A\u062D \u0627\u0644\u0647\u064A\u0643\u0644 \u0627\u0644\u0639\u0638\u0645\u064A \u062B\u0645 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A.", "Could not start \u2014 open the skeleton and retry.");
      }
    }, 300);
    return sheet;
  }
  function addSkelChip() {
    var bar = document.querySelector(".an-root .an-oldtools");
    if (!bar || bar.querySelector(".apex241-skelbtn")) return;
    var b = btn(L("\u{1F9B4} \u0647\u064A\u0643\u0644 \u062D\u064A", "\u{1F9B4} Living skeleton"), openSkeleton, "an-chip apex241-skelbtn");
    bar.append(b);
  }
  function relabelChip() {
    addSkelChip();
    document.querySelectorAll(".an-root button").forEach(function(b) {
      if (/قلب يضخ ووظائف|Beating heart & functions/.test(b.textContent) && !b.dataset.apex241) {
        b.dataset.apex241 = "1";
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
  window.__apexHeart240 = window.__apexHeart241 = {
    open: openHeart,
    stations: STATIONS.length,
    state: function() {
      return window.__anatomy && window.__anatomy.heartState ? window.__anatomy.heartState() : null;
    },
    openSkeleton
  };
})();
