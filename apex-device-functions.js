(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ApexDeviceFn = factory();
})(typeof self !== "undefined" ? self : this, function() {
  "use strict";
  var clamp = function(x, a, b) {
    return Math.max(a, Math.min(b, x));
  };
  var clamp01 = function(x) {
    return clamp(x, 0, 1);
  };
  var round = function(x, d) {
    var f = Math.pow(10, d || 0);
    return Math.round(x * f) / f;
  };
  var motionMath = /* @__PURE__ */ (function() {
    var activationStep = function(a, target, dtMs) {
      var tau = target > a ? 40 : 65;
      return a + (target - a) * (1 - Math.exp(-Math.max(0, dtMs) / tau));
    };
    var forceLength = function(l) {
      return Math.exp(-Math.pow((l - 1) / 0.45, 2));
    };
    var forceVelocity = function(vNorm) {
      var v = vNorm / 10;
      if (v >= 0) return Math.max(0.05, (1 - v) / (1 + v / 0.25));
      return Math.min(1.45, 1 + 0.45 * (1 - Math.exp(v * 4)));
    };
    var pennationDeg = function(alpha0Deg, l) {
      return Math.asin(Math.min(0.95, Math.sin(alpha0Deg * Math.PI / 180) / Math.max(0.4, l))) * 180 / Math.PI;
    };
    var bulgeMeters = function(radiusM, l, act) {
      return Math.min(0.014, radiusM * (Math.sqrt(1 / Math.max(0.55, Math.min(1.15, l))) - 1) * clamp01(act) * 1.6);
    };
    var momentArmCm = function(peakCm, frac) {
      return peakCm * (0.5 + 0.5 * Math.sin(Math.PI * clamp01(frac)));
    };
    var minimumJerk = function(t) {
      t = clamp01(t);
      return t * t * t * (10 - 15 * t + 6 * t * t);
    };
    var passiveForce = function(l) {
      return l <= 1 ? 0 : Math.min(0.6, 0.02 * (Math.exp(6 * (l - 1)) - 1));
    };
    var fiberLength = function(jointDeg, fromDeg, toDeg, armCm, fiberCm) {
      var dir = Math.sign((toDeg == null ? jointDeg : toDeg) - fromDeg) || 1;
      var shortenDeg = (jointDeg - fromDeg) * dir;
      return Math.max(0.55, Math.min(1.3, 1 - 0.55 * armCm * (shortenDeg * Math.PI / 180) / fiberCm));
    };
    var hillForce = function(act, l, vNorm) {
      return act * forceLength(l) * forceVelocity(vNorm) + passiveForce(l);
    };
    var smoothWeight = function(y, pivotY, band) {
      var t = clamp01((pivotY + band - y) / (2 * band));
      return t * t * (3 - 2 * t);
    };
    return {
      activationStep,
      forceLength,
      forceVelocity,
      pennationDeg,
      bulgeMeters,
      momentArmCm,
      minimumJerk,
      passiveForce,
      fiberLength,
      hillForce,
      smoothWeight
    };
  })();
  var SPECIFIC_TENSION_N_PER_CM2 = 25;
  var MOVES = [
    {
      id: "knee-flex",
      ar: "\u062B\u0646\u064A \u0627\u0644\u0631\u0643\u0628\u0629",
      en: "Knee flexion",
      pack: "leg",
      rom: 135,
      from: 0,
      fiberCm: 9,
      penn: 12,
      armCm: 3.8,
      pcsaCm2: 45,
      agonist: /biceps femoris|semitendinosus|semimembranosus/i,
      synergist: /gastrocnemius|sartorius|gracilis/i,
      antagonist: /quadriceps|rectus femoris|vastus/i
    },
    {
      id: "knee-ext",
      ar: "\u0628\u0633\u0637 \u0627\u0644\u0631\u0643\u0628\u0629",
      en: "Knee extension",
      pack: "leg",
      rom: 90,
      from: 90,
      to: 0,
      fiberCm: 8,
      penn: 15,
      armCm: 4.6,
      pcsaCm2: 90,
      agonist: /quadriceps|rectus femoris|vastus/i,
      synergist: /tensor fasciae/i,
      antagonist: /biceps femoris|semitendinosus|semimembranosus/i
    },
    {
      id: "hip-flex",
      ar: "\u062B\u0646\u064A \u0627\u0644\u0648\u0631\u0643",
      en: "Hip flexion",
      pack: "leg",
      rom: 120,
      from: 0,
      fiberCm: 10,
      penn: 8,
      armCm: 5.5,
      pcsaCm2: 18,
      agonist: /iliopsoas|psoas major|iliacus/i,
      synergist: /rectus femoris|sartorius|tensor fasciae|pectineus/i,
      antagonist: /gluteus maximus|biceps femoris|semitendinosus/i
    },
    {
      id: "hip-ext",
      ar: "\u0628\u0633\u0637 \u0627\u0644\u0648\u0631\u0643",
      en: "Hip extension",
      pack: "leg",
      rom: 25,
      from: 0,
      fiberCm: 13,
      penn: 5,
      armCm: 6.5,
      pcsaCm2: 40,
      agonist: /gluteus maximus/i,
      synergist: /biceps femoris|semitendinosus|semimembranosus|adductor magnus/i,
      antagonist: /iliopsoas|psoas|rectus femoris/i
    },
    {
      id: "ankle-dorsi",
      ar: "\u0631\u0641\u0639 \u0627\u0644\u0642\u062F\u0645 (\u062B\u0646\u064A \u0638\u0647\u0631\u064A)",
      en: "Dorsiflexion",
      pack: "leg",
      rom: 20,
      from: 0,
      fiberCm: 7,
      penn: 10,
      armCm: 3.5,
      pcsaCm2: 8,
      agonist: /tibialis anterior/i,
      synergist: /extensor hallucis|extensor digitorum longus|fibularis tertius/i,
      antagonist: /gastrocnemius|soleus/i
    },
    {
      id: "ankle-plantar",
      ar: "\u062F\u0641\u0639 \u0627\u0644\u0642\u062F\u0645 (\u062B\u0646\u064A \u0623\u062E\u0645\u0635\u064A)",
      en: "Plantarflexion",
      pack: "leg",
      rom: 50,
      from: 0,
      fiberCm: 5,
      penn: 25,
      armCm: 5,
      pcsaCm2: 55,
      agonist: /gastrocnemius|soleus/i,
      synergist: /fibularis longus|fibularis brevis|tibialis posterior/i,
      antagonist: /tibialis anterior/i
    },
    {
      id: "elbow-flex",
      ar: "\u062B\u0646\u064A \u0627\u0644\u0645\u0631\u0641\u0642",
      en: "Elbow flexion",
      pack: "arm",
      rom: 145,
      from: 0,
      fiberCm: 12,
      penn: 0,
      armCm: 4.5,
      pcsaCm2: 12,
      agonist: /biceps brachii|brachialis/i,
      synergist: /brachioradialis/i,
      antagonist: /triceps brachii/i
    },
    {
      id: "elbow-ext",
      ar: "\u0628\u0633\u0637 \u0627\u0644\u0645\u0631\u0641\u0642",
      en: "Elbow extension",
      pack: "arm",
      rom: 120,
      from: 120,
      to: 0,
      fiberCm: 9,
      penn: 15,
      armCm: 2.5,
      pcsaCm2: 20,
      agonist: /triceps brachii/i,
      synergist: /anconeus/i,
      antagonist: /biceps brachii|brachialis/i
    }
  ];
  function moveById(id) {
    return MOVES.find(function(m) {
      return m.id === id;
    }) || MOVES[0];
  }
  function hillState(moveId, jointDeg, loadPct, velDegS, actPrev, dtMs) {
    var mv = moveById(moveId);
    var from = mv.from || 0, to = mv.to == null ? mv.rom : mv.to;
    var joint = clamp(Number(jointDeg) || 0, Math.min(from, to), Math.max(from, to));
    var frac = clamp01((joint - Math.min(from, to)) / Math.max(1, Math.abs(to - from)));
    var arm = motionMath.momentArmCm(mv.armCm, frac);
    var dir = Math.sign(to - from) || 1;
    var l = motionMath.fiberLength(joint, from, to, arm, mv.fiberCm);
    var load = clamp(Number(loadPct) || 0, 0, 100);
    var target = clamp(0.18 + load / 130 + 0.35 * Math.sin(Math.PI * frac), 0.08, 1);
    var act = actPrev == null ? target : motionMath.activationStep(clamp01(actPrev), target, dtMs == null ? 50 : dtMs);
    var vel = Number(velDegS) || 0;
    var fiberVel = vel * dir * Math.PI / 180 * arm / mv.fiberCm;
    var fL = motionMath.forceLength(l), fV = motionMath.forceVelocity(fiberVel);
    var fP = motionMath.passiveForce(l), fTot = motionMath.hillForce(act, l, fiberVel);
    var penn = motionMath.pennationDeg(mv.penn, l);
    var cosPenn = Math.cos(penn * Math.PI / 180);
    var fMaxN = mv.pcsaCm2 * SPECIFIC_TENSION_N_PER_CM2;
    var tendonForceN = fMaxN * fTot * cosPenn;
    var torqueNm = tendonForceN * (arm / 100);
    var maxTorqueNm = fMaxN * cosPenn * (arm / 100);
    var phase = Math.abs(vel) < 2 ? "isometric" : fiberVel > 0 ? "concentric" : "eccentric";
    return {
      move: mv.id,
      jointDeg: joint,
      romDeg: mv.rom,
      frac: round(frac, 3),
      activation: round(act, 3),
      activationPct: round(act * 100, 1),
      fiberLengthRatio: round(l, 3),
      fiberLengthPct: round(l * 100, 1),
      fL: round(fL, 3),
      fV: round(fV, 3),
      passiveForce: round(fP, 3),
      totalForceRatio: round(fTot, 3),
      totalForcePct: round(fTot * 100, 1),
      pennationDeg: round(penn, 1),
      momentArmCm: round(arm, 2),
      fMaxN,
      tendonForceN: round(tendonForceN, 1),
      torqueNm: round(torqueNm, 2),
      torquePctOfMax: maxTorqueNm > 0 ? round(torqueNm / maxTorqueNm * 100, 1) : 0,
      fiberVelLoS: round(fiberVel, 3),
      phase,
      bulgeMm: round(motionMath.bulgeMeters(0.04, l, act) * 1e3, 2)
    };
  }
  function classifyRole(moveId, partEn, partCenterX, sideSign) {
    var mv = moveById(moveId), en = String(partEn || "");
    var raw = mv.agonist.test(en) ? 1 : mv.antagonist.test(en) ? -1 : mv.synergist.test(en) ? 0.5 : 0;
    var otherSide = Math.sign(partCenterX || 0) !== 0 && Math.sign(partCenterX || 0) !== (sideSign || 1);
    var role = otherSide ? 0 : raw;
    return {
      role,
      otherSide,
      label: role === 1 ? "agonist" : role === 0.5 ? "synergist" : role === -1 ? "antagonist" : "none",
      color: role === 1 ? "red" : role === 0.5 ? "orange" : role === -1 ? "blue" : "none"
    };
  }
  function roleRoster(moveId, parts, sideSign) {
    var out = { agonist: [], synergist: [], antagonist: [] };
    (parts || []).forEach(function(p) {
      var c = classifyRole(moveId, p.en, p.center ? p.center[0] : p.x, sideSign);
      if (c.label !== "none" && out[c.label].indexOf(p.en) < 0) out[c.label].push(p.en);
    });
    return out;
  }
  function severinghausSO2(pO2mmHg) {
    var p = Math.max(1, Number(pO2mmHg) || 0);
    return 100 / (1 + 23400 / (Math.pow(p, 3) + 150 * p));
  }
  function po2FromSO2(so2pct) {
    var lo = 1, hi = 600;
    for (var i = 0; i < 40; i++) {
      var mid = (lo + hi) / 2;
      if (severinghausSO2(mid) < so2pct) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function bloodJourney(inp) {
    inp = inp || {};
    var hr = clamp(inp.hr == null ? 72 : inp.hr, 30, 200);
    var sv = clamp(inp.sv == null ? 70 : inp.sv, 20, 160);
    var hb = clamp(inp.hb == null ? 15 : inp.hb, 5, 22);
    var fiO2 = clamp(inp.fiO2 == null ? 0.21 : inp.fiO2, 0.21, 1);
    var paCO2 = clamp(inp.paCO2 == null ? 40 : inp.paCO2, 15, 90);
    var patm = clamp(inp.patm == null ? 760 : inp.patm, 380, 800);
    var aa = clamp(inp.aaGradient == null ? 10 : inp.aaGradient, 0, 60);
    var vo2 = clamp(inp.vo2 == null ? 250 : inp.vo2, 80, 3e3);
    var sbp = clamp(inp.sbp == null ? 120 : inp.sbp, 60, 240);
    var dbp = clamp(inp.dbp == null ? 80 : inp.dbp, 30, 160);
    var co = hr * sv / 1e3;
    var map = (sbp + 2 * dbp) / 3;
    var pAO2 = fiO2 * (patm - 47) - paCO2 / 0.8;
    var paO2 = Math.max(20, pAO2 - aa);
    var saO2 = severinghausSO2(paO2);
    var caO2 = 1.34 * hb * saO2 / 100 + 31e-4 * paO2;
    var do2 = co * caO2 * 10;
    var cvO2 = Math.max(1, caO2 - vo2 / (co * 10));
    var svO2 = clamp(cvO2 / (1.34 * hb) * 100, 5, 99);
    var pvO2 = po2FromSO2(svO2);
    var tpr = map / co;
    var extraction = do2 > 0 ? vo2 / do2 : 0;
    var V = function(label, value, unit, formula) {
      return { label, value: round(value, 2), unit, formula };
    };
    var stations = [
      {
        id: "right-heart",
        ar: "\u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u0623\u064A\u0645\u0646 \u2014 \u062F\u0645 \u0641\u0642\u064A\u0631 \u0628\u0627\u0644\u0623\u0643\u0633\u062C\u064A\u0646",
        en: "Right heart \u2014 oxygen-poor blood",
        sys: "cardiovascular",
        pack: "heart",
        part: { id: "FJ3413", en: "ascending aorta (outflow reference)", fma: "FMA3736" },
        partNote: "3D highlight: ventricular wall/cavity of the real heart pack (regex /wall of ventricle|cavity of ventricle/i, as production JOURNEY station 1).",
        values: [
          V("SvO2", svO2, "%", "from CvO2 = CaO2 \u2212 VO2/(CO\xD710)"),
          V("PvO2", pvO2, "mmHg", "inverse Severinghaus"),
          V("RV pressure", 25, "mmHg systolic (teaching constant)", "low-pressure circuit"),
          V("Flow = CO", co, "L/min", "HR\xD7SV/1000")
        ]
      },
      {
        id: "lungs",
        ar: "\u0627\u0644\u0631\u0626\u062A\u0627\u0646 \u2014 \u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u063A\u0627\u0632\u0627\u062A",
        en: "Lungs \u2014 gas exchange",
        sys: "respiratory",
        pack: "respiratory",
        part: { id: "FJ2541", en: "trachea", fma: "FMA7394" },
        partNote: "Model shows bronchial tree/trachea; alveoli are below model scale (declared, as production).",
        values: [
          V("PAO2", pAO2, "mmHg", "FiO2\xD7(Patm\u221247) \u2212 PaCO2/0.8"),
          V("PaO2", paO2, "mmHg", "PAO2 \u2212 A-a gradient"),
          V("SaO2", saO2, "%", "Severinghaus(PaO2)"),
          V("CaO2", caO2, "mL/dL", "1.34\xD7Hb\xD7SaO2 + 0.0031\xD7PaO2")
        ]
      },
      {
        id: "left-heart-aorta",
        ar: "\u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u0623\u064A\u0633\u0631 \u0648\u0627\u0644\u0623\u0628\u0647\u0631 \u2014 \u0627\u0644\u0636\u062E \u0627\u0644\u062C\u0647\u0627\u0632\u064A",
        en: "Left heart & aorta \u2014 systemic pump",
        sys: "cardiovascular",
        pack: "vessels",
        part: { id: "FJ3413", en: "ascending aorta", fma: "FMA3736" },
        values: [
          V("CO", co, "L/min", "HR\xD7SV/1000"),
          V("MAP", map, "mmHg", "(SBP+2\xD7DBP)/3"),
          V("Pulse pressure", sbp - dbp, "mmHg", "SBP\u2212DBP"),
          V("DO2", do2, "mL/min", "CO\xD7CaO2\xD710")
        ]
      },
      {
        id: "arteries-arterioles",
        ar: "\u0627\u0644\u0634\u0631\u0627\u064A\u064A\u0646 \u0648\u0627\u0644\u0634\u0631\u064A\u0646\u0627\u062A \u2014 \u0627\u0644\u062A\u0648\u0632\u064A\u0639 \u0648\u0627\u0644\u062A\u062D\u0643\u0645",
        en: "Arteries & arterioles \u2014 distribution & control",
        sys: "cardiovascular",
        pack: "vessels",
        part: { id: "FJ2074", en: "femoral artery", fma: "FMA70250" },
        values: [
          V("TPR", tpr, "Wood units (mmHg\xB7min/L)", "MAP/CO (CVP neglected, declared)"),
          V("MAP at arteriole inlet", map, "mmHg", "largest pressure drop is across arterioles")
        ]
      },
      {
        id: "capillaries",
        ar: "\u0627\u0644\u0634\u0639\u064A\u0631\u0627\u062A \u2014 \u0627\u0644\u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u062D\u0642\u064A\u0642\u064A",
        en: "Capillaries \u2014 the real exchange",
        sys: "cardiovascular",
        pack: "vessels",
        part: { id: "FJ2055", en: "dorsalis pedis artery", fma: "FMA43916" },
        partNote: "Capillaries are below model scale (declared); highlighted part is the feeding artery, as production.",
        values: [
          V("DO2 delivered", do2, "mL/min", "CO\xD7CaO2\xD710"),
          V("VO2 consumed", vo2, "mL/min", "input"),
          V("Extraction ratio", extraction * 100, "%", "VO2/DO2")
        ]
      },
      {
        id: "veins",
        ar: "\u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u2014 \u0627\u0644\u0639\u0648\u062F\u0629 \u0625\u0644\u0649 \u0627\u0644\u0642\u0644\u0628",
        en: "Veins \u2014 return to the heart",
        sys: "cardiovascular",
        pack: "vessels",
        part: { id: "FJ3441", en: "inferior vena cava", fma: "FMA10951" },
        values: [
          V("Venous return", co, "L/min", "= CO in steady state"),
          V("CvO2", cvO2, "mL/dL", "CaO2 \u2212 VO2/(CO\xD710)"),
          V("Venous volume share", 64, "% of blood volume (teaching constant)", "capacitance vessels")
        ]
      }
    ];
    return {
      inputs: { hr, sv, hb, fiO2, paCO2, patm, aaGradient: aa, vo2, sbp, dbp },
      co: round(co, 3),
      map: round(map, 1),
      pAO2: round(pAO2, 1),
      paO2: round(paO2, 1),
      saO2: round(saO2, 1),
      svO2: round(svO2, 1),
      caO2: round(caO2, 2),
      cvO2: round(cvO2, 2),
      do2: round(do2, 1),
      tpr: round(tpr, 2),
      extractionPct: round(extraction * 100, 1),
      stations
    };
  }
  var COMPONENTS = [
    { id: "plasma", pct: 55, ar: "\u0627\u0644\u0628\u0644\u0627\u0632\u0645\u0627", en: "Plasma" },
    { id: "rbc", pct: 44, ar: "\u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u062D\u0645\u0631\u0627\u0621", en: "Red blood cells" },
    { id: "wbc", pct: 0.7, ar: "\u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u0628\u064A\u0636\u0627\u0621", en: "White blood cells" },
    { id: "plt", pct: 0.3, ar: "\u0627\u0644\u0635\u0641\u0627\u0626\u062D \u0627\u0644\u062F\u0645\u0648\u064A\u0629", en: "Platelets" }
  ];
  function componentTube() {
    return COMPONENTS.map(function(c) {
      var display = Math.max(2, c.pct);
      return { id: c.id, truePct: c.pct, displayPct: display, enlargedForVisibility: display !== c.pct };
    });
  }
  function egfrCkdEpi2021(creatinineMgDl, ageYears, female) {
    var scr = Math.max(0.2, Number(creatinineMgDl) || 1), age = clamp(Number(ageYears) || 30, 18, 100);
    var k = female ? 0.7 : 0.9, a = female ? -0.241 : -0.302;
    var v = 142 * Math.pow(Math.min(scr / k, 1), a) * Math.pow(Math.max(scr / k, 1), -1.2) * Math.pow(0.9938, age);
    return round(female ? v * 1.012 : v, 1);
  }
  function kidneySteps(inp) {
    inp = inp || {};
    var gfr = inp.gfr != null ? clamp(inp.gfr, 2, 200) : egfrCkdEpi2021(inp.creatinine == null ? 0.9 : inp.creatinine, inp.age == null ? 25 : inp.age, !!inp.female);
    var pGlu = clamp(inp.plasmaGlucose == null ? 90 : inp.plasmaGlucose, 40, 600);
    var adh = clamp01(inp.adh == null ? 0.5 : inp.adh);
    var solute = clamp(inp.soluteLoad == null ? 600 : inp.soluteLoad, 200, 1200);
    var hb = clamp(inp.hb == null ? 15 : inp.hb, 5, 22);
    var map = clamp(inp.map == null ? 93 : inp.map, 40, 180);
    var TMG = 375;
    var filtrateLd = gfr * 1.44;
    var gluLoad = gfr * pGlu / 100;
    var onsetLoad = 0.6 * TMG;
    var gluExcretedMgMin = gluLoad <= onsetLoad ? 0 : gluLoad >= TMG ? gluLoad - TMG : Math.pow(gluLoad - onsetLoad, 2) / (2 * (TMG - onsetLoad));
    var gluReabs = gluLoad - gluExcretedMgMin;
    var gluThreshold = onsetLoad / gfr * 100;
    var gluSharpLimit = TMG / gfr * 100;
    var naFiltered = filtrateLd * 140;
    var afterPctL = filtrateLd * 0.35;
    var afterLoopL = filtrateLd * 0.2;
    var collectReabsFrac = 0.9 + 0.09 * adh;
    var urineL = afterLoopL * (1 - collectReabsFrac);
    var urineOsm = urineL > 0 ? solute / urineL : 1200;
    if (urineOsm > 1200) {
      urineL = solute / 1200;
      urineOsm = 1200;
    }
    if (urineOsm < 50) {
      urineL = solute / 50;
      urineOsm = 50;
    }
    var reabsorbedPct = (1 - urineL / filtrateLd) * 100;
    var epoIndex = clamp((15 - hb) / 5, 0, 2);
    var reninIndex = clamp((93 - map) / 30 + 0.5, 0, 2);
    var V = function(label, value, unit, formula) {
      return { label, value: round(value, 2), unit, formula };
    };
    var steps = [
      {
        id: "filtration",
        ar: "\u0627\u0644\u062A\u0631\u0634\u064A\u062D \u0627\u0644\u0643\u0628\u064A\u0628\u064A",
        en: "Glomerular filtration",
        part: { id: "FJ3145", en: "kidney", fma: "FMA7205" },
        partNote: "Whole kidney is the real 3D part; the nephron is microscopic (declared).",
        values: [
          V("GFR", gfr, "mL/min", inp.gfr != null ? "input" : "CKD-EPI 2021 from creatinine"),
          V("Filtrate", filtrateLd, "L/day", "GFR\xD71.44"),
          V("Filtered glucose", gluLoad, "mg/min", "GFR\xD7Pglu/100"),
          V("Filtered Na+", naFiltered, "mmol/day", "filtrate\xD7140 mmol/L")
        ]
      },
      {
        id: "pct",
        ar: "\u0627\u0644\u0623\u0646\u0628\u0648\u0628\u0629 \u0627\u0644\u0642\u0631\u064A\u0628\u0629 PCT",
        en: "Proximal tubule (PCT)",
        values: [
          V("Water/Na reabsorbed", 65, "% of filtered (teaching fraction)", "PCT bulk reabsorption"),
          V("Volume leaving PCT", afterPctL, "L/day", "filtrate\xD70.35"),
          V("Glucose reabsorbed", gluReabs, "mg/min", "load \u2212 excreted (splay model, TmG 375 mg/min)"),
          V("Glucose threshold (onset, splay)", gluThreshold, "mg/dL plasma", "0.6\xD7TmG/GFR\xD7100"),
          V("Sharp TmG limit", gluSharpLimit, "mg/dL plasma", "TmG/GFR\xD7100 (no-splay limit)")
        ]
      },
      {
        id: "loop",
        ar: "\u0639\u0631\u0648\u0629 \u0647\u0646\u0644\u064A",
        en: "Loop of Henle",
        values: [
          V("Water reabsorbed in loop", 15, "% of filtered (teaching fraction)", "descending limb"),
          V("Volume reaching DCT", afterLoopL, "L/day", "filtrate\xD70.20"),
          V("NaCl reabsorbed (thick ascending)", 25, "% of filtered Na (teaching fraction)", "diluting segment, water-impermeable")
        ]
      },
      {
        id: "dct-collecting",
        ar: "\u0627\u0644\u0623\u0646\u0628\u0648\u0628\u0629 \u0627\u0644\u0628\u0639\u064A\u062F\u0629 \u0648\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u062C\u0627\u0645\u0639\u0629",
        en: "Distal tubule & collecting duct",
        values: [
          V("Collecting water reabsorption", collectReabsFrac * 100, "%", "90% + 9%\xD7ADH (0..1)"),
          V("Urine output", urineL, "L/day", "volume to DCT \xD7 (1\u2212reabsorbed), osmolarity-clamped"),
          V("Urine osmolarity", urineOsm, "mOsm/kg", "solute load / urine volume, clamped 50-1200"),
          V("Total reabsorbed", reabsorbedPct, "% of filtrate", "1 \u2212 urine/filtrate"),
          V("Glucose excreted", gluExcretedMgMin * 1.44, "g/day", "max(0, load\u2212TmG)\xD71.44")
        ]
      },
      {
        id: "endocrine",
        ar: "\u0648\u0638\u0627\u0626\u0641 \u0647\u0631\u0645\u0648\u0646\u064A\u0629",
        en: "Endocrine roles",
        values: [
          V("EPO stimulus index", epoIndex, "teaching index 0-2 (not a lab value)", "rises as Hb falls below 15 g/dL"),
          V("Renin stimulus index", reninIndex, "teaching index 0-2 (not a lab value)", "rises as MAP falls below 93 mmHg")
        ]
      }
    ];
    return {
      gfr: round(gfr, 1),
      filtrateLd: round(filtrateLd, 1),
      urineLd: round(urineL, 2),
      urineOsm: round(urineOsm, 0),
      reabsorbedPct: round(reabsorbedPct, 1),
      glucoseExcretedGd: round(gluExcretedMgMin * 1.44, 2),
      glucoseThresholdMgDl: round(gluThreshold, 0),
      steps
    };
  }
  function duBoisBSA(heightCm, weightKg) {
    return 7184e-6 * Math.pow(heightCm, 0.725) * Math.pow(weightKg, 0.425);
  }
  function cyclePhase(day) {
    var d = clamp(Math.round(Number(day) || 14), 1, 28);
    var gauss = function(x, mu, sig) {
      return Math.exp(-Math.pow(x - mu, 2) / (2 * sig * sig));
    };
    var e2 = round(0.25 + gauss(d, 13, 3.2), 2);
    var lh = round(0.15 + gauss(d, 14, 0.8) * 1.6, 2);
    var p4 = round(0.1 + (d >= 15 ? gauss(d, 21, 3.4) * 1.2 : 0), 2);
    var phase = d <= 5 ? "menstruation" : d <= 13 ? "follicular" : d === 14 ? "ovulation" : "luteal";
    return {
      day: d,
      phase,
      estrogenIndex: e2,
      lhIndex: lh,
      progesteroneIndex: p4,
      fertileWindow: d >= 10 && d <= 16,
      indicesAreTeachingOnly: true
    };
  }
  function lymphDuct(region) {
    var r = String(region || "").toLowerCase();
    var rightUpper = /right (arm|upper|head|neck|thorax|chest|breast)|arm right/.test(r);
    return {
      region,
      duct: rightUpper ? "right lymphatic duct" : "thoracic duct",
      junction: rightUpper ? "right internal jugular-subclavian junction" : "left internal jugular-subclavian junction",
      trap: "Both lower limbs drain to the thoracic duct; the split is upper-quadrant only."
    };
  }
  function burnTBSA(parts) {
    var W = { head: 9, armL: 9, armR: 9, legL: 18, legR: 18, trunkAnt: 18, trunkPost: 18, perineum: 1 };
    var total = (parts || []).reduce(function(s, p) {
      return s + (W[p] || 0);
    }, 0);
    return { tbsaPct: total, parkland24hMl: 4 * 70 * total, note: "Parkland shown for a 70 kg adult: 4 mL x kg x %TBSA (teaching estimate, not a prescription)." };
  }
  var SYSTEMS14 = [
    {
      key: "skeleton",
      ar: "\u0627\u0644\u0647\u064A\u0643\u0644 \u0627\u0644\u0639\u0638\u0645\u064A",
      en: "Skeleton",
      pack: "all",
      part: { id: "FJ3259", en: "femur", fma: "FMA24475" },
      stages: [
        { ar: "\u0646\u0642\u064A \u0627\u0644\u0639\u0638\u0645 \u064A\u0646\u062A\u062C \u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u062F\u0645", en: "Marrow makes blood cells", compute: function(i) {
          var prod = 200;
          var life = clamp(i.rbcLifespanDays == null ? 120 : i.rbcLifespanDays, 30, 200);
          return [{ label: "RBC production", value: prod, unit: "billion/day (teaching constant)" }, { label: "Circulating RBC pool", value: round(prod * life / 1e3, 1), unit: "trillion cells", formula: "production x lifespan" }];
        } },
        { ar: "\u0643\u0627\u0644\u0633\u064A\u0648\u0645 \u064A\u062F\u062E\u0644 \u0648\u064A\u062E\u0631\u062C \u0645\u0646 \u0627\u0644\u0639\u0638\u0645", en: "Calcium in and out of bone", compute: function(i) {
          var intake = clamp(i.caIntakeMg == null ? 1e3 : i.caIntakeMg, 0, 3e3);
          var abs = intake * 0.3;
          return [{ label: "Absorbed Ca", value: round(abs, 0), unit: "mg/day", formula: "intake x 30% absorption" }, { label: "Balance vs 250 mg/day losses", value: round(abs - 250, 0), unit: "mg/day" }];
        } },
        { ar: "\u0627\u0644\u0639\u0638\u0645 \u064A\u062A\u062C\u062F\u062F \u0628\u0627\u0633\u062A\u0645\u0631\u0627\u0631", en: "Bone constantly remodels", compute: function(i) {
          var age = clamp(i.age == null ? 25 : i.age, 5, 90);
          return [{ label: "Bone mass trend index", value: round(age <= 30 ? 100 : 100 - (age - 30) * 0.5, 1), unit: "% of peak (teaching index)" }];
        } }
      ]
    },
    {
      key: "muscles",
      ar: "\u0627\u0644\u0639\u0636\u0644\u0627\u062A",
      en: "Muscles",
      pack: "all",
      part: { id: "FJ1433", en: "rectus femoris", fma: "FMA38928" },
      stages: [
        { ar: "\u0625\u0634\u0627\u0631\u0629 \u0639\u0635\u0628\u064A\u0629 \u062A\u0635\u0644 \u0627\u0644\u0639\u0636\u0644\u0629", en: "Nerve signal reaches muscle", compute: function(i) {
          var s = hillState(i.move || "knee-ext", i.jointDeg == null ? 45 : i.jointDeg, i.loadPct == null ? 30 : i.loadPct, 0);
          return [{ label: "Activation", value: s.activationPct, unit: "%" }];
        } },
        { ar: "\u0627\u0644\u0633\u0627\u0631\u0643\u0648\u0645\u064A\u0631 \u064A\u0642\u0635\u0631 \u2014 \u0627\u0646\u0642\u0628\u0627\u0636", en: "Sarcomere shortens \u2014 contraction", compute: function(i) {
          var s = hillState(i.move || "knee-ext", i.jointDeg == null ? 45 : i.jointDeg, i.loadPct == null ? 30 : i.loadPct, i.velDegS == null ? 60 : i.velDegS);
          return [{ label: "Fiber length", value: s.fiberLengthPct, unit: "% of optimal" }, { label: "fL x fV", value: round(s.fL * s.fV, 3), unit: "ratio" }, { label: "Tendon force", value: s.tendonForceN, unit: "N (PCSA estimate)" }];
        } },
        { ar: "\u0627\u0633\u062A\u0631\u062E\u0627\u0621 \u0628\u0639\u0648\u062F\u0629 \u0627\u0644\u0643\u0627\u0644\u0633\u064A\u0648\u0645", en: "Relaxation as calcium returns", compute: function(i) {
          var s = hillState(i.move || "knee-ext", i.jointDeg == null ? 45 : i.jointDeg, 0, 0, 0.8, 200);
          return [{ label: "Activation after 200 ms relaxation", value: s.activationPct, unit: "%", formula: "first-order, tau 65 ms" }, { label: "Joint torque", value: s.torqueNm, unit: "N\xB7m" }];
        } }
      ]
    },
    {
      key: "joints",
      ar: "\u0627\u0644\u0645\u0641\u0627\u0635\u0644",
      en: "Joints",
      pack: "joints",
      part: { id: "ZA135", en: "anterior cruciate ligament", fma: "" },
      limit: "General joints geometry = 35 elements (declared); knee ligaments/menisci are real in lower-exact.",
      stages: [
        { ar: "\u0627\u0644\u0645\u0641\u0635\u0644 \u064A\u0646\u062B\u0646\u064A \u0648\u064A\u0646\u0628\u0633\u0637", en: "Joint flexes and extends", compute: function(i) {
          var s = hillState(i.move || "knee-flex", i.jointDeg == null ? 90 : i.jointDeg, 30, 0);
          return [{ label: "Angle", value: s.jointDeg, unit: "deg" }, { label: "ROM cap (AAOS)", value: s.romDeg, unit: "deg" }, { label: "Within ROM", value: s.jointDeg <= s.romDeg ? 1 : 0, unit: "1=yes" }];
        } },
        { ar: "\u0627\u0644\u0633\u0627\u0626\u0644 \u0627\u0644\u0632\u0644\u064A\u0644\u064A \u064A\u0632\u064A\u062A \u0627\u0644\u063A\u0636\u0631\u0648\u0641", en: "Synovial fluid lubricates cartilage", compute: function(i) {
          var load = clamp(i.loadN == null ? 700 : i.loadN, 0, 5e3);
          var area = clamp(i.contactCm2 == null ? 12 : i.contactCm2, 1, 40);
          return [{ label: "Contact stress", value: round(load / area / 100, 2), unit: "MPa", formula: "load / contact area" }];
        } },
        { ar: "\u0627\u0644\u0623\u0631\u0628\u0637\u0629 \u062A\u062B\u0628\u062A \u0648\u062A\u0645\u0646\u0639 \u0627\u0644\u062E\u0644\u0639", en: "Ligaments stabilise", compute: function(i) {
          var s = hillState(i.move || "knee-flex", i.jointDeg == null ? 90 : i.jointDeg, 30, 0);
          return [{ label: "Moment arm", value: s.momentArmCm, unit: "cm" }, { label: "Torque capacity", value: s.torqueNm, unit: "N\xB7m" }];
        } }
      ]
    },
    {
      key: "cardiovascular",
      ar: "\u0627\u0644\u0642\u0644\u0628 \u0648\u0627\u0644\u0623\u0648\u0639\u064A\u0629",
      en: "Cardiovascular",
      pack: "heart",
      part: { id: "FJ3413", en: "ascending aorta", fma: "FMA3736" },
      stages: [
        { ar: "\u0627\u0644\u0642\u0644\u0628 \u064A\u0636\u062E \u2014 \u0645\u0648\u062C\u0629 \u0646\u0628\u0636", en: "Heart pumps \u2014 pulse wave", compute: function(i) {
          var b = bloodJourney(i);
          return [{ label: "CO", value: b.co, unit: "L/min" }, { label: "MAP", value: b.map, unit: "mmHg" }];
        } },
        { ar: "\u0627\u0644\u0636\u063A\u0637 \u064A\u0646\u062A\u0642\u0644 \u0641\u064A \u0627\u0644\u0634\u0631\u0627\u064A\u064A\u0646", en: "Pressure travels in arteries", compute: function(i) {
          var b = bloodJourney(i);
          return [{ label: "TPR", value: b.tpr, unit: "Wood units" }, { label: "DO2", value: b.do2, unit: "mL/min" }];
        } },
        { ar: "\u0627\u0644\u062F\u0645 \u064A\u0639\u0648\u062F \u0628\u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u0648\u0627\u0644\u0635\u0645\u0627\u0645\u0627\u062A", en: "Veins and valves return blood", compute: function(i) {
          var b = bloodJourney(i);
          return [{ label: "Venous return", value: b.co, unit: "L/min" }, { label: "SvO2", value: b.svO2, unit: "%" }];
        } }
      ]
    },
    {
      key: "nervous",
      ar: "\u0627\u0644\u0623\u0639\u0635\u0627\u0628",
      en: "Nervous",
      pack: "nervous",
      part: { id: "FJ2541", en: "trachea (airway reference)", fma: "FMA7394" },
      partNote: "Representative highlight uses the nervous pack; pick the loaded nerve part at runtime.",
      stages: [
        { ar: "\u0645\u0646\u0628\u0647 \u064A\u0648\u0644\u062F \u0625\u0634\u0627\u0631\u0629", en: "Stimulus fires a signal", compute: function(i) {
          var d = clamp(i.diameterUm == null ? 10 : i.diameterUm, 0.5, 20);
          var myel = i.myelinated !== false;
          var v = myel ? 6 * d : 1.7 * Math.sqrt(d);
          return [{ label: "Conduction velocity", value: round(v, 1), unit: "m/s", formula: myel ? "Hursh: ~6 x diameter(\xB5m)" : "unmyelinated ~1.7\u221Ad (teaching approx.)" }];
        } },
        { ar: "\u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u062A\u0642\u0641\u0632 \u0639\u0644\u0649 \u0627\u0644\u0645\u062D\u0648\u0631", en: "Signal jumps along the axon", compute: function(i) {
          var d = clamp(i.diameterUm == null ? 10 : i.diameterUm, 0.5, 20);
          var dist = clamp(i.distanceM == null ? 1 : i.distanceM, 0.05, 2);
          var v = i.myelinated === false ? 1.7 * Math.sqrt(d) : 6 * d;
          return [{ label: "Latency over distance", value: round(dist / v * 1e3, 1), unit: "ms", formula: "distance / velocity" }];
        } },
        { ar: "\u0645\u0634\u0628\u0643 \u064A\u0646\u0642\u0644 \u0644\u0644\u062E\u0644\u064A\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629", en: "Synapse passes it on", compute: function(i) {
          var n = clamp(i.synapses == null ? 3 : i.synapses, 0, 10);
          return [{ label: "Synaptic delay total", value: round(n * 0.5, 1), unit: "ms", formula: "0.5 ms per chemical synapse (teaching value)" }];
        } }
      ]
    },
    {
      key: "digestive",
      ar: "\u0627\u0644\u0647\u0636\u0645\u064A",
      en: "Digestive",
      pack: "digestive",
      part: { id: "FJ2564", en: "stomach", fma: "FMA7148" },
      stages: [
        { ar: "\u0627\u0644\u0637\u0639\u0627\u0645 \u064A\u062A\u062D\u0631\u0643 \u0628\u0627\u0644\u062A\u0645\u0639\u062C", en: "Food moves by peristalsis", compute: function(i) {
          var t = clamp(i.minutes == null ? 60 : i.minutes, 0, 480);
          return [{ label: "Gastric contents remaining", value: round(100 * Math.pow(0.5, t / 90), 1), unit: "%", formula: "half-time 90 min (teaching value)" }];
        } },
        { ar: "\u0625\u0646\u0632\u064A\u0645\u0627\u062A \u062A\u0641\u0643\u0643 \u0627\u0644\u063A\u0630\u0627\u0621", en: "Enzymes break food down", compute: function(i) {
          var r = clamp(i.dropletUm == null ? 10 : i.dropletUm, 0.5, 500);
          return [{ label: "Fat surface area factor vs 500 \xB5m", value: round(500 / r, 1), unit: "x", formula: "area \u221D 1/radius (bile emulsification)" }];
        } },
        { ar: "\u0627\u0644\u0627\u0645\u062A\u0635\u0627\u0635 \u0625\u0644\u0649 \u0627\u0644\u062F\u0645", en: "Absorption into blood", compute: function(i) {
          var water = clamp(i.intakeLd == null ? 2 : i.intakeLd, 0, 6);
          return [{ label: "Water absorbed (GI total ~9 L/day incl. secretions)", value: round((water + 7) * 0.99, 2), unit: "L/day", formula: "99% absorbed; ~0.1 L in stool" }];
        } }
      ]
    },
    {
      key: "respiratory",
      ar: "\u0627\u0644\u062A\u0646\u0641\u0633\u064A",
      en: "Respiratory",
      pack: "respiratory",
      part: { id: "FJ3131", en: "diaphragm", fma: "FMA13295" },
      stages: [
        { ar: "\u0634\u0647\u064A\u0642 \u2014 \u0647\u0648\u0627\u0621 \u064A\u062F\u062E\u0644", en: "Inhale \u2014 air in", compute: function(i) {
          var vt = clamp(i.vtMl == null ? 500 : i.vtMl, 100, 3e3), vd = 150, rr = clamp(i.rr == null ? 12 : i.rr, 4, 40);
          return [{ label: "Alveolar ventilation", value: round((vt - vd) * rr / 1e3, 2), unit: "L/min", formula: "(VT\u2212VD)\xD7RR, VD=150 mL" }];
        } },
        { ar: "\u062A\u0628\u0627\u062F\u0644 \u063A\u0627\u0632\u0627\u062A \u0641\u064A \u0627\u0644\u062D\u0648\u064A\u0635\u0644\u0627\u062A", en: "Gas exchange in alveoli", compute: function(i) {
          var b = bloodJourney(i);
          return [{ label: "PAO2", value: b.pAO2, unit: "mmHg" }, { label: "SaO2", value: b.saO2, unit: "%" }];
        } },
        { ar: "\u0632\u0641\u064A\u0631 \u2014 CO\u2082 \u064A\u062E\u0631\u062C", en: "Exhale \u2014 CO\u2082 out", compute: function(i) {
          var va = clamp(i.vaLmin == null ? 4.2 : i.vaLmin, 1, 20);
          return [{ label: "PaCO2 at constant VCO2 200 mL/min", value: round(0.863 * 200 / va, 1), unit: "mmHg", formula: "PaCO2 = 0.863\xD7VCO2/VA" }];
        } }
      ]
    },
    {
      key: "urinary",
      ar: "\u0627\u0644\u0628\u0648\u0644\u064A",
      en: "Urinary",
      pack: "urinary",
      part: { id: "FJ3145", en: "kidney", fma: "FMA7205" },
      stages: [
        { ar: "\u0627\u0644\u062F\u0645 \u064A\u062F\u062E\u0644 \u0627\u0644\u0643\u0628\u064A\u0628\u0629", en: "Blood enters the glomerulus", compute: function(i) {
          var k = kidneySteps(i);
          return [{ label: "GFR", value: k.gfr, unit: "mL/min" }, { label: "Filtrate", value: k.filtrateLd, unit: "L/day" }];
        } },
        { ar: "\u062A\u0631\u0634\u064A\u062D: \u0645\u0627\u0621 \u0648\u0623\u0645\u0644\u0627\u062D \u0648\u0641\u0636\u0644\u0627\u062A", en: "Filtration: water, salts, waste", compute: function(i) {
          var k = kidneySteps(i);
          return [{ label: "Reabsorbed", value: k.reabsorbedPct, unit: "%" }, { label: "Glucose threshold", value: k.glucoseThresholdMgDl, unit: "mg/dL" }];
        } },
        { ar: "\u0625\u0639\u0627\u062F\u0629 \u0627\u0645\u062A\u0635\u0627\u0635 \u062B\u0645 \u0628\u0648\u0644", en: "Reabsorption, then urine", compute: function(i) {
          var k = kidneySteps(i);
          return [{ label: "Urine output", value: k.urineLd, unit: "L/day" }, { label: "Urine osmolarity", value: k.urineOsm, unit: "mOsm/kg" }];
        } }
      ]
    },
    {
      key: "lymphatic",
      ar: "\u0627\u0644\u0644\u0645\u0641\u064A",
      en: "Lymphatic",
      pack: "lymphatic",
      part: { id: "FJ2561", en: "spleen", fma: "FMA7196" },
      limit: "3D geometry = 3 elements only (spleen + thymus lobes), declared. Nodes/vessels taught as text + classifier below.",
      stages: [
        { ar: "\u0633\u0627\u0626\u0644 \u062E\u0644\u0627\u0644\u064A \u064A\u062F\u062E\u0644 \u0627\u0644\u0644\u0645\u0641", en: "Interstitial fluid enters lymph", compute: function(i) {
          var pc = clamp(i.pc == null ? 25 : i.pc, 5, 60);
          var net = pc - 0 - 0.9 * (25 - 5);
          return [{ label: "Net filtration pressure (Starling, teaching values)", value: round(net, 1), unit: "mmHg", formula: "(Pc\u2212Pi) \u2212 \u03C3(\u03C0c\u2212\u03C0i), Pi=0, \u03C0c=25, \u03C0i=5, \u03C3=0.9" }];
        } },
        { ar: "\u0639\u0642\u062F\u0629 \u0644\u0645\u0641\u064A\u0629 \u062A\u0631\u0634\u062D \u0648\u062A\u0641\u062D\u0635", en: "Node filters and inspects", compute: function(i) {
          var d = lymphDuct(i.region || "left leg");
          return [{ label: "Draining duct (1=thoracic)", value: d.duct === "thoracic duct" ? 1 : 0, unit: "classifier", formula: d.duct + " -> " + d.junction }];
        } },
        { ar: "\u0627\u0644\u0644\u0645\u0641 \u064A\u0639\u0648\u062F \u0625\u0644\u0649 \u0627\u0644\u0648\u0631\u064A\u062F", en: "Lymph returns to the vein", compute: function(i) {
          var filt = clamp(i.filtrationLd == null ? 2.5 : i.filtrationLd, 0, 20);
          var cap = 4;
          return [{ label: "Lymph return", value: round(Math.min(filt, cap), 2), unit: "L/day" }, { label: "Edema risk flag", value: filt > cap ? 1 : 0, unit: "1=filtration exceeds drainage capacity 4 L/day (teaching cap)" }];
        } }
      ]
    },
    {
      key: "sensory",
      ar: "\u0627\u0644\u062D\u0633\u064A",
      en: "Sensory",
      pack: "sensory",
      part: { id: "FJ1282", en: "anterior chamber of eyeball", fma: "FMA58082" },
      stages: [
        { ar: "\u0636\u0648\u0621 \u0648\u0635\u0648\u062A \u064A\u0635\u0644\u0627\u0646 \u0627\u0644\u062D\u0648\u0627\u0633", en: "Light and sound reach the senses", compute: function(i) {
          var f = clamp(i.focalCm == null ? 1.7 : i.focalCm, 0.5, 10);
          return [{ label: "Eye power at this focal length", value: round(100 / f, 1), unit: "diopters", formula: "P = 1/f(m); cornea ~43 D + lens ~20 D" }];
        } },
        { ar: "\u062A\u062D\u0648\u064A\u0644 \u0625\u0644\u0649 \u0625\u0634\u0627\u0631\u0627\u062A \u0639\u0635\u0628\u064A\u0629", en: "Converted to nerve signals", compute: function(i) {
          var age = clamp(i.age == null ? 25 : i.age, 5, 90);
          var amp = Math.max(0.5, 15 - 0.25 * age);
          return [{ label: "Accommodation amplitude (Hofstetter)", value: round(amp, 1), unit: "diopters" }, { label: "Near point", value: round(100 / amp, 0), unit: "cm" }];
        } },
        { ar: "\u0627\u0644\u062F\u0645\u0627\u063A \u064A\u0641\u0633\u0631 \u0627\u0644\u0625\u062D\u0633\u0627\u0633", en: "Brain interprets sensation", compute: function(i) {
          var ratio = clamp(i.intensityRatio == null ? 1e3 : i.intensityRatio, 1, 1e12);
          return [{ label: "Sound level change", value: round(10 * Math.log10(ratio), 1), unit: "dB", formula: "10\xB7log10(I2/I1)" }];
        } }
      ]
    },
    {
      key: "endocrine",
      ar: "\u0627\u0644\u0635\u0645\u0627\u0621",
      en: "Endocrine",
      pack: "endocrine",
      part: { id: "FJ1895", en: "pancreas", fma: "FMA7198" },
      stages: [
        { ar: "\u063A\u062F\u0629 \u062A\u0641\u0631\u0632 \u0647\u0631\u0645\u0648\u0646\u064B\u0627 \u0641\u064A \u0627\u0644\u062F\u0645", en: "Gland releases hormone into blood", compute: function(i) {
          var g = clamp(i.glucose == null ? 180 : i.glucose, 40, 500);
          return [{ label: "Insulin response index", value: round(clamp((g - 90) / 60, 0, 3), 2), unit: "teaching index", formula: "rises above fasting 90 mg/dL" }];
        } },
        { ar: "\u0627\u0644\u0647\u0631\u0645\u0648\u0646 \u064A\u0635\u0644 \u0647\u062F\u0641\u0647", en: "Hormone reaches its target", compute: function(i) {
          var g = clamp(i.glucose == null ? 180 : i.glucose, 40, 500);
          var ins = clamp((g - 90) / 60, 0, 3);
          return [{ label: "Glucose after 30 min uptake", value: round(g - ins * 25, 0), unit: "mg/dL", formula: "uptake \u221D insulin index (teaching loop)" }];
        } },
        { ar: "\u062A\u063A\u0630\u064A\u0629 \u0631\u0627\u062C\u0639\u0629 \u062A\u0648\u0642\u0641 \u0627\u0644\u0625\u0641\u0631\u0627\u0632", en: "Feedback switches secretion off", compute: function(i) {
          var g = clamp(i.glucose == null ? 180 : i.glucose, 40, 500);
          for (var n = 0; n < 6; n++) {
            var ins = clamp((g - 90) / 60, 0, 3);
            g = g - ins * 25 + 4;
          }
          return [{ label: "Glucose after 6 feedback steps", value: round(g, 0), unit: "mg/dL", formula: "iterated negative-feedback loop" }];
        } }
      ]
    },
    {
      key: "skin",
      ar: "\u0627\u0644\u062C\u0644\u062F",
      en: "Skin",
      pack: "skin",
      part: { id: "FJ2810", en: "skin", fma: "FMA7163" },
      limit: "3D geometry = 3 surface elements (declared); layers/glands are microscopic, taught as text.",
      stages: [
        { ar: "\u062D\u0627\u062C\u0632 \u064A\u0645\u0646\u0639 \u0627\u0644\u062C\u0641\u0627\u0641 \u0648\u0627\u0644\u062C\u0631\u0627\u062B\u064A\u0645", en: "Barrier blocks drying and germs", compute: function(i) {
          var b = burnTBSA(i.burnParts || ["armL"]);
          return [{ label: "Burn area (rule of nines)", value: b.tbsaPct, unit: "% TBSA" }, { label: "Parkland 24h (70 kg)", value: b.parkland24hMl, unit: "mL (teaching estimate)" }];
        } },
        { ar: "\u0639\u0631\u0642 \u064A\u0628\u0631\u062F \u0627\u0644\u062C\u0633\u0645", en: "Sweat cools the body", compute: function(i) {
          var ml = clamp(i.sweatMlH == null ? 500 : i.sweatMlH, 0, 2e3);
          return [{ label: "Evaporative cooling", value: round(ml * 0.58 * 1.163, 0), unit: "W", formula: "0.58 kcal/mL evaporated" }];
        } },
        { ar: "\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u062A\u062D\u0633 \u0627\u0644\u0644\u0645\u0633 \u0648\u0627\u0644\u062D\u0631\u0627\u0631\u0629", en: "Receptors sense touch and heat", compute: function(i) {
          var h = clamp(i.heightCm == null ? 175 : i.heightCm, 100, 220), w = clamp(i.weightKg == null ? 70 : i.weightKg, 30, 200);
          return [{ label: "Body surface area (Du Bois)", value: round(duBoisBSA(h, w), 2), unit: "m\xB2" }];
        } }
      ]
    },
    {
      key: "lower-exact",
      ar: "\u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0627\u0644\u062F\u0642\u064A\u0642",
      en: "Lower limb exact",
      pack: "lower-exact",
      part: { id: "ZA123", en: "medial meniscus", fma: "" },
      stages: [
        { ar: "\u062E\u0637\u0648\u0629: \u0639\u0636\u0644\u0627\u062A \u0648\u0623\u0639\u0635\u0627\u0628 \u0648\u0645\u0641\u0627\u0635\u0644", en: "A step: muscles, nerves, joints", compute: function(i) {
          var stride = clamp(i.strideM == null ? 1.4 : i.strideM, 0.4, 2.5), cad = clamp(i.cadence == null ? 110 : i.cadence, 40, 180);
          return [{ label: "Walking speed", value: round(stride * cad / 2 / 60, 2), unit: "m/s", formula: "stride x cadence/2 (steps/min)" }, { label: "Stance share", value: 60, unit: "% of cycle (teaching constant)" }];
        } },
        { ar: "\u0645\u0636\u062E\u0629 \u0627\u0644\u0633\u0627\u0642 \u062A\u0639\u064A\u062F \u0627\u0644\u062F\u0645 \u0627\u0644\u0648\u0631\u064A\u062F\u064A", en: "Calf pump returns venous blood", compute: function(i) {
          var steps = clamp(i.stepsPerMin == null ? 110 : i.stepsPerMin, 0, 180);
          return [{ label: "Calf ejections", value: steps, unit: "/min" }, { label: "Venous pressure falls with walking", value: steps > 0 ? 1 : 0, unit: "1=yes (valves + pump)" }];
        } },
        { ar: "\u0625\u062D\u0633\u0627\u0633 \u0627\u0644\u0642\u062F\u0645 \u064A\u0648\u0627\u0632\u0646 \u0627\u0644\u062C\u0633\u0645", en: "Foot sensation balances the body", compute: function(i) {
          var s = hillState("ankle-plantar", i.jointDeg == null ? 20 : i.jointDeg, 50, 0);
          return [{ label: "Plantarflexor torque", value: s.torqueNm, unit: "N\xB7m" }];
        } }
      ]
    }
  ];
  function systemStage(key, stageIdx, inputs) {
    var s = SYSTEMS14.find(function(x) {
      return x.key === key;
    });
    if (!s) return null;
    var st = s.stages[clamp(stageIdx || 0, 0, 2)];
    return {
      system: s.key,
      stage: clamp(stageIdx || 0, 0, 2) + 1,
      ar: st.ar,
      en: st.en,
      part: s.part,
      pack: s.pack,
      limit: s.limit || null,
      outputs: st.compute(inputs || {})
    };
  }
  return {
    motionMath,
    MOVES,
    hillState,
    classifyRole,
    roleRoster,
    severinghausSO2,
    po2FromSO2,
    bloodJourney,
    COMPONENTS,
    componentTube,
    egfrCkdEpi2021,
    kidneySteps,
    SYSTEMS14,
    systemStage,
    cyclePhase,
    lymphDuct,
    burnTBSA,
    duBoisBSA
  };
});
(function() {
  if (typeof document === "undefined") return;
  var F = window.ApexDeviceFn;
  if (!F) return;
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
  function jump(sys, pack, enRe) {
    var A = window.__anatomy;
    if (!A) return;
    var find = function() {
      var cur = window.__anatomy || A;
      var p = cur.parts.find(function(x) {
        return enRe.test(x.en || "");
      });
      if (p) {
        cur.choose(p.i, true);
        return true;
      }
      return false;
    };
    if (find()) return;
    try {
      A.openSystem(sys, pack);
    } catch (e) {
      return;
    }
    var n = 0, iv = setInterval(function() {
      if (find() || ++n > 25) clearInterval(iv);
    }, 350);
  }
  function slider(label, min, max, val, step, oninput) {
    var wrap = el("label", "small", label + " ");
    var inp = el("input");
    inp.type = "range";
    inp.min = min;
    inp.max = max;
    inp.value = val;
    inp.step = step || 1;
    inp.style.minHeight = "48px";
    inp.setAttribute("aria-label", label);
    var valEl = el("b", null, String(val));
    inp.oninput = function() {
      valEl.textContent = inp.value;
      oninput(Number(inp.value));
    };
    wrap.append(inp, valEl);
    return wrap;
  }
  function outLines(out, lines) {
    out.textContent = "";
    lines.forEach(function(s) {
      out.append(el("div", "small", s));
    });
  }
  function open() {
    var root = document.querySelector(".an-root") || document.body;
    var old = root.querySelector(".apex-devfn-sheet");
    if (old) old.remove();
    var sheet = el("section", "apex235-sheet apex-devfn-sheet");
    sheet.setAttribute("role", "region");
    sheet.setAttribute("aria-label", L("\u0648\u0638\u0627\u0626\u0641 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u2014 \u062D\u0633\u0627\u0628 \u062D\u064A", "Device functions \u2014 live calculation"));
    var head = el("div", "apex235-head");
    head.append(el("b", null, L("\u2699 \u0648\u0638\u0627\u0626\u0641 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u2014 \u0623\u0631\u0642\u0627\u0645 \u062D\u064A\u0629", "\u2699 Device functions \u2014 live numbers")));
    var close = el("button", "an-chip", L("\u2715 \u0625\u063A\u0644\u0627\u0642", "\u2715 Close"));
    close.type = "button";
    close.onclick = function() {
      sheet.remove();
      if (window.__apexV5238) window.__apexV5238.sync();
    };
    head.append(close);
    var body = el("div", "apex235-body");
    var mode = "blood", st = { hr: 72, sv: 70, hb: 15, gfr: 125, glucose: 90, adh: 0.5, joint: 45, load: 30 };
    var out = el("div");
    out.setAttribute("aria-live", "polite");
    function render() {
      if (mode === "blood") {
        var b = F.bloodJourney({ hr: st.hr, sv: st.sv, hb: st.hb });
        outLines(out, b.stations.map(function(s, i) {
          return i + 1 + "/6 " + L(s.ar, s.en) + " \u2014 " + s.values.map(function(v) {
            return v.label + " " + v.value + " " + v.unit;
          }).join(" \xB7 ");
        }));
        jump("cardiovascular", "vessels", /ascending aorta/i);
      } else if (mode === "kidney") {
        var k = F.kidneySteps({ gfr: st.gfr, plasmaGlucose: st.glucose, adh: st.adh });
        outLines(out, k.steps.map(function(s, i) {
          return i + 1 + "/5 " + L(s.ar, s.en) + " \u2014 " + s.values.map(function(v) {
            return v.label + " " + v.value + " " + v.unit;
          }).join(" \xB7 ");
        }));
        jump("urinary", "urinary", /^kidney$/i);
      } else {
        var h = F.hillState("knee-ext", st.joint, st.load, 0);
        outLines(out, [
          L("\u0628\u0633\u0637 \u0627\u0644\u0631\u0643\u0628\u0629 \u2014 \u0646\u0645\u0648\u0630\u062C Hill", "Knee extension \u2014 Hill model"),
          L("\u0632\u0627\u0648\u064A\u0629 ", "Angle ") + h.jointDeg + "\xB0 \xB7 " + L("\u062A\u0641\u0639\u064A\u0644 ", "Activation ") + h.activationPct + "% \xB7 " + L("\u0637\u0648\u0644 \u0627\u0644\u0644\u064A\u0641 ", "Fiber ") + h.fiberLengthPct + "%",
          "fL " + h.fL + " \xB7 fV " + h.fV + " \xB7 " + L("\u0633\u0644\u0628\u064A ", "Passive ") + h.passiveForce + " \xB7 " + L("\u0642\u0648\u0629 \u0627\u0644\u0648\u062A\u0631 ", "Tendon force ") + h.tendonForceN + " N",
          L("\u0630\u0631\u0627\u0639 \u0627\u0644\u0639\u0632\u0645 ", "Moment arm ") + h.momentArmCm + " cm \xB7 " + L("\u0639\u0632\u0645 ", "Torque ") + h.torqueNm + " N\xB7m (" + h.torquePctOfMax + "%) \xB7 " + h.phase
        ]);
        jump("muscles", "leg", /rectus femoris/i);
      }
    }
    var tabs = el("div", "an-act");
    [["blood", L("\u{1FA78} \u0631\u062D\u0644\u0629 \u0627\u0644\u062F\u0645 6", "\u{1FA78} Blood 6")], ["kidney", L("\u{1FAD8} \u0627\u0644\u0643\u0644\u064A\u0629 5", "\u{1FAD8} Kidney 5")], ["hill", L("\u{1F4AA} Hill", "\u{1F4AA} Hill")]].forEach(function(t) {
      var b = el("button", "an-chip", t[1]);
      b.type = "button";
      b.onclick = function() {
        mode = t[0];
        render();
      };
      tabs.append(b);
    });
    body.append(
      tabs,
      slider(L("\u0627\u0644\u0646\u0628\u0636 bpm", "HR bpm"), 40, 160, st.hr, 1, function(v) {
        st.hr = v;
        if (mode === "blood") render();
      }),
      slider(L("\u062D\u062C\u0645 \u0627\u0644\u0636\u0631\u0628\u0629 mL", "SV mL"), 30, 120, st.sv, 1, function(v) {
        st.sv = v;
        if (mode === "blood") render();
      }),
      slider("GFR mL/min", 10, 160, st.gfr, 1, function(v) {
        st.gfr = v;
        if (mode === "kidney") render();
      }),
      slider(L("\u062C\u0644\u0648\u0643\u0648\u0632 mg/dL", "Glucose mg/dL"), 60, 400, st.glucose, 5, function(v) {
        st.glucose = v;
        if (mode === "kidney") render();
      }),
      slider(L("\u0632\u0627\u0648\u064A\u0629 \u0627\u0644\u0631\u0643\u0628\u0629 \xB0", "Knee angle \xB0"), 0, 90, st.joint, 1, function(v) {
        st.joint = v;
        if (mode === "hill") render();
      }),
      slider(L("\u0627\u0644\u062D\u0645\u0644 %", "Load %"), 0, 100, st.load, 5, function(v) {
        st.load = v;
        if (mode === "hill") render();
      }),
      out,
      el("p", "small muted", L(
        "\u0643\u0644 \u0631\u0642\u0645 \u0645\u062D\u0633\u0648\u0628 \u0645\u0646 \u0645\u062F\u062E\u0644\u0627\u062A\u0643 \u0628\u0627\u0644\u0645\u0639\u0627\u062F\u0644\u0629 \u0627\u0644\u0645\u0639\u0631\u0648\u0636\u0629 \u0641\u064A \u0627\u0644\u062A\u0648\u062B\u064A\u0642 \u2014 \u0644\u0627 \u0642\u0631\u0627\u0621\u0627\u062A \u0634\u0643\u0644\u064A\u0629. \u062A\u0642\u062F\u064A\u0631\u0627\u062A PCSA \u0645\u0648\u062B\u0642\u0629 \u0643\u062A\u0642\u062F\u064A\u0631\u0627\u062A \u062A\u0639\u0644\u064A\u0645\u064A\u0629.",
        "Every number is computed from your inputs by the documented equation \u2014 no decorative readouts. PCSA values are documented teaching estimates."
      ))
    );
    sheet.append(head, body);
    root.append(sheet);
    if (window.__apexV5238) window.__apexV5238.sync();
    render();
  }
  function ensureChip() {
    var tools = document.querySelector(".an-root .an-oldtools .apex235-tools");
    if (!tools || tools.dataset.apexDevFn) return;
    tools.dataset.apexDevFn = "1";
    var chip = el("button", "an-chip apex237-chip", L("\u2699 \u0648\u0638\u0627\u0626\u0641 \u0628\u0623\u0631\u0642\u0627\u0645 \u062D\u064A\u0629", "\u2699 Functions with live numbers"));
    chip.type = "button";
    chip.onclick = open;
    var collapse = tools.querySelector(".apex235-collapse");
    tools.insertBefore(chip, collapse || null);
  }
  var mo = new MutationObserver(function() {
    if (document.body.classList.contains("anatomy-route")) ensureChip();
  });
  function boot() {
    ensureChip();
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot);
  else boot();
  window.ApexDeviceFnUI = { open };
})();
