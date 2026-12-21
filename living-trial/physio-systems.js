// physio-systems.js — Visible whole-body physiology simulation for APEX 27
// living model, Phase 2 (Fariss order 2026-12-21: full visible physiology —
// chewing, digestion, urination, flowing blood, all systems — to 10/10).
//
// Design: every subsystem is a PURE function of time t (seconds), like
// physio-clock.js. No mutable state, no build step. The viewer samples
// state(t) each frame and drives jaw/bowl/bladder/vessel meshes + colors.
//
// Integration with the existing physiology clock: pass a clock created by
// createPhysioClock() (life-layer-phase1/physio/physio-clock.js). Blood
// pulsatility then follows clock.ventricularSystole/phaseAt (72 bpm) and
// venous/oxygen modulation follows clock.breathAt (14/min). Without a clock,
// an internal fallback at the same 72/14 rates is used (labeled fallback).
//
// Time scales (honest labeling): fast systems (chewing, swallowing,
// esophageal transit, ureteral waves, blood) run in REAL seconds. Slow
// systems (gastric emptying over hours, intestinal transit, bladder filling
// at ~1 mL/min) are physiologically correct in state(t) real-time mode, and
// state(t, { timeScale }) compresses ONLY the slow systems so a viewer can
// show a full meal/bladder cycle in minutes. The compression factor is an
// educational display choice, never a physiological claim.
//
// Grounding policy (same as physio-clock.js): every numeric parameter is in
// PARAMS with a matching entry in PARAM_SOURCES: "Guyton" / "OpenStax"
// (documented textbook value or range), "schematic" (shape/timing detail
// with no direct textbook number), or "educational approx" (a mid-range
// value chosen inside a documented range). No unlabeled invented numbers.

export const PARAMS = {
  // ---- Oral: chewing & swallowing ----------------------------------------
  chewFreqHz: 1.5,            // chewing cycle ~1.5 Hz (see source)
  jawMaxAngleDeg: 18,         // schematic: visible jaw opening amplitude
  jawLateralMm: 4,            // schematic: lateral grinding excursion
  chewBoutS: 20,              // schematic: chewing bout before a swallow (demo loop)
  swallowIntervalS: 30,       // schematic: one swallow per 30 s eating loop
  bolusVolumeMl: 12.5,        // educational approx: liquid/solid bolus ~10-20 mL
  pharyngealS: 1.0,           // pharyngeal phase of swallowing ~1 s
  esophagusLengthCm: 25,      // esophagus length ~25 cm
  esophagealSpeedCmS: 3.5,    // primary peristaltic wave 3-4 cm/s

  // ---- Stomach ------------------------------------------------------------
  gastricWavePerMin: 3,       // gastric slow-wave / peristalsis 3/min
  mealVolumeMl: 600,          // educational approx: moderate meal + secretions
  mealIntakeS: 1200,          // schematic: 20 min meal intake window
  gastricHalfTimeS: 5400,     // educational approx: mixed-meal half-time ~90 min
  mealCycleS: 28800,          // schematic: 8 h meal-to-meal educational loop (fits emptying + SI transit)
  gastricRestingMl: 50,       // resting gastric volume ~50 mL

  // ---- Small intestine ------------------------------------------------------
  siLengthCm: 600,            // small intestine ~6 m (in vivo ~3-5 m; see source)
  siTransitS: 14400,          // chyme transit 3-5 h (4 h used)
  siSegDuodenumPerMin: 12,    // segmentation ~12/min in duodenum
  siSegIleumPerMin: 8,        // segmentation ~8/min in terminal ileum
  siPeristalticCmS: 1.0,      // educational approx: peristaltic wave ~0.5-2 cm/s

  // ---- Colon ----------------------------------------------------------------
  colonTransitS: 86400,       // colonic transit ~12-48 h (24 h used)
  massMovementsPerDay: 3,     // mass movements 1-3/day (3 used)
  massMovementS: 900,         // schematic: 15 min mass-movement event window
  haustralPerMin: 1.5,        // educational approx: slow haustral segmentation

  // ---- Gallbladder ------------------------------------------------------------
  gallbladderFullMl: 40,      // gallbladder capacity ~30-50 mL
  gallbladderEjectionFrac: 0.65, // post-meal ejection fraction ~50-75%
  gallbladderEmptyS: 2700,    // educational approx: empties over ~30-60 min
  gallbladderDelayS: 600,     // schematic: CCK-driven emptying starts ~10 min into meal

  // ---- Urinary ------------------------------------------------------------------
  urineRateMlMin: 1.0,        // urine production ~1 mL/min (~1500 mL/day)
  bladderFirstSensationMl: 175, // first urge sensation ~150-200 mL
  bladderVoidTriggerMl: 380,  // micturition threshold ~300-400 mL (380 used)
  bladderResidualMl: 5,       // post-void residual ~0-10 mL (5 used)
  voidFlowMlS: 20,            // peak voiding flow ~15-25 mL/s
  ureterLengthCm: 25,         // ureter length ~25 cm
  ureterPeristalsisPerMin: 2.5, // ureteral peristalsis 2-3/min
  ureterBolusCmS: 3,          // ureteral bolus speed ~2-6 cm/s

  // ---- Blood (visible flow) -------------------------------------------------------
  arterialSatPct: 97,         // arterial O2 saturation ~97%
  venousSatPct: 75,           // mixed venous O2 saturation ~75%
  satBreathSwingPct: 1.5,     // schematic: small respiratory modulation of displayed saturation
  pulseWaveMS: 5,             // aortic pulse-wave velocity ~5 m/s
  // Mean/peak velocities cm/s per vessel (educational approx within
  // documented Doppler ranges; relative pattern is the teaching point):
  aortaMeanCmS: 25, aortaPeakCmS: 120,
  carotidMeanCmS: 30, carotidPeakCmS: 100,
  femoralMeanCmS: 12, femoralPeakCmS: 60,
  pulmonaryMeanCmS: 15, pulmonaryPeakCmS: 80,
  venaCavaMeanCmS: 15,        // venous: low, respiratory-modulated (no systolic peak)
  portalMeanCmS: 18,          // portal vein ~15-20 cm/s, near-steady
  coronaryMeanCmS: 20,        // coronary: diastolic-dominant (see source)
};

export const PARAM_SOURCES = {
  chewFreqHz: 'OpenStax/Guyton: mastication rhythm ~1-2 Hz (chewing cycles); 1.5 Hz mid-range — educational approx',
  jawMaxAngleDeg: 'schematic: display amplitude for visible jaw motion',
  jawLateralMm: 'schematic: display amplitude for lateral grinding',
  chewBoutS: 'schematic: educational eating-loop timing',
  swallowIntervalS: 'schematic: educational eating-loop timing',
  bolusVolumeMl: 'educational approx: swallowed bolus commonly 5-20 mL (Guyton swallowing ch.)',
  pharyngealS: 'Guyton/OpenStax: pharyngeal stage of swallowing ~1 s',
  esophagusLengthCm: 'OpenStax: esophagus ~25 cm long',
  esophagealSpeedCmS: 'Guyton: primary esophageal peristaltic wave 3-4 cm/s; 3.5 used',
  gastricWavePerMin: 'Guyton: gastric slow waves 3/min drive antral peristalsis',
  mealVolumeMl: 'educational approx: stomach comfortably holds ~1 L; 600 mL moderate meal',
  mealIntakeS: 'schematic: 20 min meal window for the educational loop',
  gastricHalfTimeS: 'Guyton/OpenStax: mixed solid meal empties over ~2-4 h; half-time ~90 min — educational approx',
  mealCycleS: 'schematic: 8 h educational meal loop',
  gastricRestingMl: 'Guyton: fasting gastric volume ~50 mL',
  siLengthCm: 'OpenStax: small intestine ~6 m (cadaveric); in-vivo shorter — educational approx',
  siTransitS: 'Guyton: small-intestinal transit 3-5 h; 4 h used — educational approx',
  siSegDuodenumPerMin: 'Guyton: segmentation frequency ~12/min duodenum',
  siSegIleumPerMin: 'Guyton: segmentation frequency ~8/min terminal ileum',
  siPeristalticCmS: 'educational approx: SI peristaltic waves ~0.5-2 cm/s (Guyton range)',
  colonTransitS: 'Guyton/OpenStax: colonic transit 12-48 h; 24 h used — educational approx',
  massMovementsPerDay: 'Guyton: mass movements 1-3 times/day',
  massMovementS: 'schematic: event window for display',
  haustralPerMin: 'educational approx: slow haustral contractions (Guyton: minutes-long rhythm)',
  gallbladderFullMl: 'Guyton: gallbladder holds ~30-50 mL bile',
  gallbladderEjectionFrac: 'Guyton: CCK contracts gallbladder, ejecting ~50-75% post-meal',
  gallbladderEmptyS: 'educational approx: emptying over ~30-60 min after fatty meal',
  gallbladderDelayS: 'schematic: CCK rise after chyme reaches duodenum',
  urineRateMlMin: 'Guyton: urine output ~1500 mL/day ≈ 1 mL/min',
  bladderFirstSensationMl: 'Guyton: first desire to void ~150-200 mL',
  bladderVoidTriggerMl: 'Guyton: micturition reflex threshold ~300-400 mL; 380 used — educational approx',
  bladderResidualMl: 'educational approx: normal post-void residual <10 mL',
  voidFlowMlS: 'educational approx: normal peak urinary flow 15-25 mL/s',
  ureterLengthCm: 'OpenStax: ureter ~25 cm',
  ureterPeristalsisPerMin: 'Guyton: ureteral peristaltic contractions 2-3/min',
  ureterBolusCmS: 'Guyton: ureteral bolus propagates ~2-6 cm/s; 3 used',
  arterialSatPct: 'Guyton: arterial hemoglobin saturation ~97%',
  venousSatPct: 'Guyton: mixed venous saturation ~75%',
  satBreathSwingPct: 'schematic: display modulation synced to breathing',
  pulseWaveMS: 'Guyton: aortic pulse-wave velocity ~4-6 m/s',
  aortaMeanCmS: 'educational approx: aortic mean velocity (Doppler ranges)',
  aortaPeakCmS: 'educational approx: aortic peak systolic velocity ~100-150 cm/s',
  carotidMeanCmS: 'educational approx: carotid mean velocity (Doppler ranges)',
  carotidPeakCmS: 'educational approx: carotid peak systolic ~80-120 cm/s',
  femoralMeanCmS: 'educational approx: femoral mean velocity (Doppler ranges)',
  femoralPeakCmS: 'educational approx: femoral peak systolic (Doppler ranges)',
  pulmonaryMeanCmS: 'educational approx: pulmonary artery mean velocity',
  pulmonaryPeakCmS: 'educational approx: pulmonary peak systolic ~60-90 cm/s',
  venaCavaMeanCmS: 'educational approx: vena cava mean velocity, respiratory-phasic',
  portalMeanCmS: 'educational approx: portal vein ~15-20 cm/s',
  coronaryMeanCmS: 'Guyton: coronary flow is diastolic-dominant (systolic compression); mean value educational approx',
};

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mod = (a, n) => ((a % n) + n) % n;
const smooth = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };

// Internal fallback clock at the same resting rates as physio-clock.js
// (72 bpm / 14 per min, Guyton) — used ONLY when no clock is injected.
function fallbackClock() {
  const T = 60 / 72, TR = 60 / 14;
  return {
    heartRate: 72, respRate: 14, periodS: T, respPeriodS: TR,
    phaseAt(t) {
      const c = mod(t, T) / T;
      const name = c < 0.375 ? 'ejection' : c < 0.45 ? 'isovolumicRelaxation' : 'diastasis';
      return { phase: name, phaseT: c, cycleT: c, cycleTimeS: mod(t, T), periodS: T };
    },
    ventricularSystole(t) {
      const c = mod(t, T) / T;
      return c < 0.375 ? smooth(c / 0.08) * (c > 0.3 ? 1 - smooth((c - 0.3) / 0.075) : 1) : 0;
    },
    breathAt(t) {
      const tb = mod(t, TR), inh = TR / 3;
      const depth = tb < inh ? 0.5 - 0.5 * Math.cos(Math.PI * tb / inh)
        : Math.exp(-2.8 * (tb - inh) / (TR - inh));
      return { phase: tb < inh ? 'inhale' : 'exhale', depth, cycleT: tb / TR, breathTimeS: tb, periodS: TR };
    },
  };
}

export function createPhysioSystems({ clock = null, params = {} } = {}) {
  const P = { ...PARAMS, ...params };
  const clk = clock || fallbackClock();
  const usingFallbackClock = !clock;

  // Derived constants
  const esophagealTransitS = P.esophagusLengthCm / P.esophagealSpeedCmS; // ~7.14 s
  const swallowTotalS = P.pharyngealS + esophagealTransitS;              // ~8.14 s
  const gastricK = Math.LN2 / P.gastricHalfTimeS;                        // emptying rate /s
  const bladderFillS = ((P.bladderVoidTriggerMl - P.bladderResidualMl) / P.urineRateMlMin) * 60;
  const voidDurationS = (P.bladderVoidTriggerMl - P.bladderResidualMl) / P.voidFlowMlS;
  const bladderCycleS = bladderFillS + voidDurationS;
  const ureterTransitS = P.ureterLengthCm / P.ureterBolusCmS;

  // ---- Oral: chewing + swallowing (real-time) ------------------------------
  function oralAt(t) {
    const cyc = mod(t, P.swallowIntervalS);
    const chewing = cyc < P.chewBoutS;
    const chewPhase = mod(t * P.chewFreqHz, 1); // 0..1 within one chew cycle
    // Jaw opens/closes once per chew cycle; amplitude ramps in/out of bout.
    const boutEnv = chewing ? smooth(Math.min(cyc, P.chewBoutS - cyc) / 1.0) : 0;
    const jawOpen = (0.5 - 0.5 * Math.cos(2 * Math.PI * chewPhase)) * boutEnv;
    const jawAngleDeg = jawOpen * P.jawMaxAngleDeg;
    const jawLateralMm = Math.sin(2 * Math.PI * chewPhase - Math.PI / 2) * P.jawLateralMm * boutEnv;

    // Swallow starts at end of chew bout.
    const sinceSwallow = cyc - P.chewBoutS;
    let swallowPhase = 'none', swallowWave = 0, bolusCm = -1, lesOpen = 0;
    if (sinceSwallow >= 0 && sinceSwallow < swallowTotalS) {
      if (sinceSwallow < P.pharyngealS) {
        swallowPhase = 'pharyngeal';
        swallowWave = sinceSwallow / P.pharyngealS; // pharyngeal wave 0..1
        bolusCm = 0;
      } else {
        const te = sinceSwallow - P.pharyngealS;
        swallowPhase = 'esophageal';
        bolusCm = Math.min(P.esophagusLengthCm, te * P.esophagealSpeedCmS);
        swallowWave = 1 + bolusCm / P.esophagusLengthCm; // 1..2 = esophageal progress
        lesOpen = smooth((bolusCm / P.esophagusLengthCm - 0.8) / 0.2); // LES relaxes as bolus arrives
      }
    } else if (sinceSwallow >= swallowTotalS) {
      swallowPhase = 'delivered';
      swallowWave = 2;
      bolusCm = P.esophagusLengthCm;
    }
    return {
      chewing, chewPhase, jawAngleDeg, jawLateralMm, jawOpen01: jawOpen,
      swallowPhase, swallowWave, bolusPositionCm: bolusCm, lesOpen,
      secondsSinceSwallow: sinceSwallow >= 0 ? sinceSwallow : null,
    };
  }

  // ---- Stomach + gallbladder (slow; meal cycle) -----------------------------
  function stomachAt(ts) { // ts = slow time (s within meal cycle)
    const mt = mod(ts, P.mealCycleS);
    let volumeMl;
    if (mt < P.mealIntakeS) {
      volumeMl = P.gastricRestingMl + (P.mealVolumeMl - P.gastricRestingMl) * smooth(mt / P.mealIntakeS);
    } else {
      const peak = P.mealVolumeMl;
      volumeMl = P.gastricRestingMl + (peak - P.gastricRestingMl) * Math.exp(-gastricK * (mt - P.mealIntakeS));
    }
    const phase = mod(ts * P.gastricWavePerMin / 60, 1); // 3/min peristaltic wave phase
    // Contraction wave travels fundus->pylorus; amplitude scales with content.
    const content01 = clamp01((volumeMl - P.gastricRestingMl) / (P.mealVolumeMl - P.gastricRestingMl));
    const wavePosition01 = phase; // wave front position along stomach 0..1
    const antralContraction01 = Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * phase), 1.5) * (0.35 + 0.65 * content01);
    const emptyingMlMin = mt >= P.mealIntakeS ? (volumeMl - P.gastricRestingMl) * gastricK * 60 : 0;
    return {
      stomachVolumeMl: volumeMl, stomachPhase: phase, stomachWave01: wavePosition01,
      antralContraction01, gastricEmptyingMlMin: emptyingMlMin, mealCycleT: mt / P.mealCycleS,
      eating: mt < P.mealIntakeS,
    };
  }

  function gallbladderAt(ts) {
    const mt = mod(ts, P.mealCycleS);
    const start = P.gallbladderDelayS;
    const end = start + P.gallbladderEmptyS;
    const minMl = P.gallbladderFullMl * (1 - P.gallbladderEjectionFrac);
    let volumeMl;
    if (mt < start) volumeMl = P.gallbladderFullMl;
    else if (mt < end) volumeMl = P.gallbladderFullMl - (P.gallbladderFullMl - minMl) * smooth((mt - start) / P.gallbladderEmptyS);
    else { // slow refill over remaining cycle
      const u = (mt - end) / (P.mealCycleS - end);
      volumeMl = minMl + (P.gallbladderFullMl - minMl) * smooth(u);
    }
    return {
      gallbladderVolumeMl: volumeMl,
      gallbladderEjecting: mt >= start && mt < end,
      gallbladderContract01: clamp01((P.gallbladderFullMl - volumeMl) / (P.gallbladderFullMl - minMl)),
    };
  }

  // ---- Intestines (slow) ------------------------------------------------------
  function intestinesAt(ts) {
    const mt = mod(ts, P.mealCycleS);
    // Chyme front enters SI after gastric emptying begins; front advances
    // across the full SI over siTransitS, then colon phase takes over.
    const siElapsed = Math.max(0, mt - P.mealIntakeS);
    const chymeFront01 = clamp01(siElapsed / P.siTransitS);
    const chymeFrontCm = chymeFront01 * P.siLengthCm;
    // Segmentation frequency declines duodenum -> ileum (Guyton 12 -> 8/min).
    const segFreqPerMin = P.siSegDuodenumPerMin + (P.siSegIleumPerMin - P.siSegDuodenumPerMin) * chymeFront01;
    const segPhase = mod(ts * segFreqPerMin / 60, 1);
    const segmentation01 = 0.5 - 0.5 * Math.cos(2 * Math.PI * segPhase);
    const peristalticPhase = mod(ts / (P.siLengthCm / P.siPeristalticCmS) * 8, 1); // 8 visible waves along SI (schematic count)
    // Colon: haustral rhythm + mass movements 3/day.
    const haustralPhase = mod(ts * P.haustralPerMin / 60, 1);
    const massPeriodS = 86400 / P.massMovementsPerDay;
    const massT = mod(ts, massPeriodS);
    const massMovement01 = massT < P.massMovementS ? smooth(Math.min(massT, P.massMovementS - massT) / (P.massMovementS * 0.25)) : 0;
    const colonProgress01 = clamp01((mt - P.mealIntakeS - P.siTransitS) / P.colonTransitS);
    return {
      chymeFrontCm, chymeFront01, segmentationFreqPerMin: segFreqPerMin,
      segmentation01, siPeristalticPhase: peristalticPhase,
      haustralPhase, haustral01: 0.5 - 0.5 * Math.cos(2 * Math.PI * haustralPhase),
      massMovement01, colonProgress01,
    };
  }

  // ---- Urinary (slow fill; ureter waves real-time) ------------------------------
  function bladderAt(ts) {
    const bt = mod(ts, bladderCycleS);
    let volumeMl, voiding = false, flowMlS = 0;
    if (bt < bladderFillS) {
      volumeMl = P.bladderResidualMl + (P.urineRateMlMin / 60) * bt;
    } else {
      const vt = bt - bladderFillS;
      voiding = true;
      flowMlS = P.voidFlowMlS * smooth(Math.min(vt, voidDurationS - vt) / 2 + 0.5); // ramp in/out (schematic shape)
      volumeMl = Math.max(P.bladderResidualMl, P.bladderVoidTriggerMl - P.voidFlowMlS * vt);
    }
    const urge01 = clamp01((volumeMl - P.bladderFirstSensationMl) / (P.bladderVoidTriggerMl - P.bladderFirstSensationMl));
    return {
      bladderVolumeMl: volumeMl, bladderFill01: clamp01(volumeMl / P.bladderVoidTriggerMl),
      urge01, voiding, urineFlowMlS: flowMlS,
      detrusor01: voiding ? 1 : urge01 * 0.3, // detrusor contracts at voiding (schematic coupling)
      sphincterOpen: voiding ? 1 : 0,
    };
  }

  function ureterAt(t, sideOffset01) {
    const periodS = 60 / P.ureterPeristalsisPerMin;
    const phase = mod(t / periodS + sideOffset01, 1);
    const bolusCm = phase * P.ureterLengthCm; // bolus travels kidney->bladder each wave
    return { phase, bolusCm, wave01: 0.5 - 0.5 * Math.cos(2 * Math.PI * phase) };
  }

  // ---- Blood: visible flow synced to cardiac + respiratory clock -----------------
  function bloodAt(t) {
    const phase = clk.phaseAt(t);
    const vent = clk.ventricularSystole(t);            // 0..1 systolic contraction
    const breath = clk.breathAt(t);
    // Arterial flow: systolic surge during ejection, low diastolic runoff.
    const ejectPulse = phase.phase === 'ejection' ? Math.sin(Math.PI * clamp01(phase.phaseT)) : 0;
    const arterial01 = clamp01(0.18 + 0.82 * Math.max(ejectPulse, vent * 0.85));
    // Coronary: diastolic-dominant (Guyton) — peaks when ventricles relax.
    const coronary01 = clamp01(0.25 + 0.75 * (1 - vent) * (phase.phase === 'diastasis' || phase.phase === 'rapidFilling' ? 1 : 0.55));
    // Venous return: rises with inhalation (respiratory pump).
    const venous01 = clamp01(0.45 + 0.45 * breath.depth);
    const v = (mean, peak, u) => mean + (peak - mean) * u;
    // Oxygenation color factors for the renderer (0 = venous dark, 1 = arterial bright).
    const arterialSat = P.arterialSatPct + P.satBreathSwingPct * (breath.depth - 0.5);
    const venousSat = P.venousSatPct - P.satBreathSwingPct * (breath.depth - 0.5);
    return {
      cardiacPhase: phase.phase, cardiacCycleT: phase.cycleT,
      arterialFlow01: arterial01, venousFlow01: venous01, coronaryFlow01: coronary01,
      breathDepth: breath.depth, breathPhase: breath.phase,
      vessels: {
        aortaCmS: v(P.aortaMeanCmS, P.aortaPeakCmS, arterial01),
        carotidCmS: v(P.carotidMeanCmS, P.carotidPeakCmS, arterial01),
        femoralCmS: v(P.femoralMeanCmS, P.femoralPeakCmS, arterial01),
        pulmonaryCmS: v(P.pulmonaryMeanCmS, P.pulmonaryPeakCmS, arterial01),
        coronaryCmS: P.coronaryMeanCmS * (0.4 + 1.1 * coronary01),
        venaCavaCmS: P.venaCavaMeanCmS * (0.55 + 0.9 * venous01),
        portalCmS: P.portalMeanCmS * (0.9 + 0.2 * venous01),
      },
      arterialSatPct: arterialSat, venousSatPct: venousSat,
      arterialColor01: clamp01((arterialSat - 70) / 30), // renderer lerp factor
      venousColor01: clamp01((venousSat - 70) / 30),
      pulseWaveMS: P.pulseWaveMS,
    };
  }

  // ---- Unified state ---------------------------------------------------------------
  // state(t): real-time physiology. state(t, { timeScale: 120 }): slow
  // systems compressed 120x for display (educational), fast systems real-time.
  function state(t, { timeScale = 1 } = {}) {
    const ts = t * timeScale; // slow-system clock
    const oral = oralAt(t);
    const stomach = stomachAt(ts);
    const gb = gallbladderAt(ts);
    const intestines = intestinesAt(ts);
    const bladder = bladderAt(ts);
    const ureterL = ureterAt(t, 0);
    const ureterR = ureterAt(t, 0.5); // sides offset (schematic phase offset)
    const blood = bloodAt(t);
    return {
      t, timeScale,
      // Oral / swallow
      jawAngleDeg: oral.jawAngleDeg, jawLateralMm: oral.jawLateralMm, jawOpen01: oral.jawOpen01,
      chewing: oral.chewing, chewPhase: oral.chewPhase,
      swallowPhase: oral.swallowPhase, swallowWave: oral.swallowWave,
      bolusPositionCm: oral.bolusPositionCm, lesOpen: oral.lesOpen,
      // Digestion
      stomachPhase: stomach.stomachPhase, stomachVolumeMl: stomach.stomachVolumeMl,
      stomachWave01: stomach.stomachWave01, antralContraction01: stomach.antralContraction01,
      gastricEmptyingMlMin: stomach.gastricEmptyingMlMin, eating: stomach.eating,
      gallbladderVolumeMl: gb.gallbladderVolumeMl, gallbladderContract01: gb.gallbladderContract01,
      gallbladderEjecting: gb.gallbladderEjecting,
      chymeFrontCm: intestines.chymeFrontCm, chymeFront01: intestines.chymeFront01,
      segmentation01: intestines.segmentation01, segmentationFreqPerMin: intestines.segmentationFreqPerMin,
      siPeristalticPhase: intestines.siPeristalticPhase,
      haustral01: intestines.haustral01, massMovement01: intestines.massMovement01,
      colonProgress01: intestines.colonProgress01,
      // Urinary
      bladderVolumeMl: bladder.bladderVolumeMl, bladderFill01: bladder.bladderFill01,
      urge01: bladder.urge01, voiding: bladder.voiding, urineFlowMlS: bladder.urineFlowMlS,
      detrusor01: bladder.detrusor01, sphincterOpen: bladder.sphincterOpen,
      ureterLeft: ureterL, ureterRight: ureterR,
      // Blood
      blood,
      // Grouped views for the renderer
      oral, stomach, gallbladder: gb, intestines, bladder,
    };
  }

  return {
    params: P, paramSources: PARAM_SOURCES, usingFallbackClock,
    derived: { esophagealTransitS, swallowTotalS, bladderFillS, voidDurationS, bladderCycleS, ureterTransitS },
    state,
    oralAt, stomachAt, gallbladderAt, intestinesAt, bladderAt, ureterAt, bloodAt,
  };
}

export default createPhysioSystems;
