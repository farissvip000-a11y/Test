// Automated input->numeric-output tests for APEX device functions.
// Run: node --test device-functions.test.mjs   (from this folder)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const F = createRequire(import.meta.url)('../apex-device-functions.js');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} ±${tol}`);

test('Hill primitives match production math (index.html:18518-18534)', () => {
  const m = F.motionMath;
  assert.equal(m.forceLength(1), 1);
  near(m.forceLength(1.45), Math.exp(-1), 1e-9, 'fL gaussian');
  assert.equal(m.forceVelocity(0), 1);
  near(m.forceVelocity(-20), 1.45, 0.01, 'eccentric plateau (asymptotic)');
  near(m.forceVelocity(-5), 1 + 0.45 * (1 - Math.exp(-2)), 1e-9, 'eccentric curve value');
  assert.ok(m.forceVelocity(5) < 0.2, 'fast shortening loses force');
  assert.equal(m.passiveForce(1), 0);
  assert.equal(m.passiveForce(0.8), 0);
  assert.ok(m.passiveForce(1.2) > 0.04 && m.passiveForce(1.2) <= 0.6, 'passive rises when stretched');
  near(m.minimumJerk(0.5), 0.5, 1e-9, 'minimum jerk midpoint');
  near(m.activationStep(0, 1, 40), 1 - Math.exp(-1), 1e-9, 'activation tau 40ms');
  near(m.activationStep(1, 0, 65), Math.exp(-1), 1e-9, 'relaxation tau 65ms');
});

test('Hill state: extension direction, units, load response', () => {
  // knee extension: as joint angle falls 90->0 the agonist must SHORTEN (fiber % falls)
  const flexed = F.hillState('knee-ext', 90, 30, 0);
  const extended = F.hillState('knee-ext', 0, 30, 0);
  assert.ok(extended.fiberLengthPct < flexed.fiberLengthPct, 'extension shortens quadriceps');
  // more load -> more activation and torque
  const light = F.hillState('knee-ext', 45, 0, 0);
  const heavy = F.hillState('knee-ext', 45, 100, 0);
  assert.ok(heavy.activationPct > light.activationPct);
  assert.ok(heavy.torqueNm > light.torqueNm);
  // absolute units: quadriceps Fmax = 90 cm2 x 25 N/cm2 = 2250 N
  assert.equal(heavy.fMaxN, 2250);
  assert.ok(heavy.tendonForceN > 0 && heavy.tendonForceN <= 2250 * 1.6);
  assert.ok(heavy.torqueNm > 0 && heavy.momentArmCm > 2 && heavy.momentArmCm <= 4.6);
  // concentric vs eccentric: shortening velocity sign
  const conc = F.hillState('knee-ext', 45, 50, -90); // angle falling = extending = shortening
  const ecc = F.hillState('knee-ext', 45, 50, 90);
  assert.equal(conc.phase, 'concentric');
  assert.equal(ecc.phase, 'eccentric');
  assert.ok(ecc.fV > conc.fV, 'eccentric force exceeds concentric');
  // elbow flexion pennation 0 -> tendon force uses cos=1
  const elb = F.hillState('elbow-flex', 90, 50, 0);
  assert.equal(elb.pennationDeg, 0);
});

test('Roles: agonist/synergist/antagonist + contralateral zeroing + colours', () => {
  assert.deepEqual(F.classifyRole('knee-ext', 'rectus femoris', 0.1, 1).label, 'agonist');
  assert.deepEqual(F.classifyRole('knee-ext', 'tensor fasciae latae', 0.1, 1).label, 'synergist');
  assert.deepEqual(F.classifyRole('knee-ext', 'biceps femoris', 0.1, 1).label, 'antagonist');
  assert.equal(F.classifyRole('knee-ext', 'tensor fasciae latae', 0.1, 1).color, 'orange');
  assert.equal(F.classifyRole('knee-ext', 'biceps femoris', 0.1, 1).color, 'blue');
  const contra = F.classifyRole('knee-ext', 'rectus femoris', -0.1, 1);
  assert.equal(contra.role, 0); assert.equal(contra.otherSide, true);
  const roster = F.roleRoster('elbow-flex', [
    { en: 'biceps brachii', x: 0.2 }, { en: 'brachioradialis', x: 0.2 },
    { en: 'triceps brachii', x: 0.2 }, { en: 'biceps brachii', x: -0.2 }], 1);
  assert.deepEqual(roster, { agonist: ['biceps brachii'], synergist: ['brachioradialis'], antagonist: ['triceps brachii'] });
});

test('Blood journey: 6 stations, resting numbers, FiO2/HR responses', () => {
  const b = F.bloodJourney({});
  assert.equal(b.stations.length, 6);
  near(b.co, 5.04, 0.01, 'CO 72x70');
  near(b.map, 93.3, 0.2, 'MAP 120/80');
  near(b.pAO2, 99.7, 1, 'PAO2 sea level'); // 0.21*713 - 50
  assert.ok(b.saO2 > 96 && b.saO2 < 99, 'SaO2 ~97-98');
  assert.ok(b.svO2 > 68 && b.svO2 < 80, 'SvO2 ~75');
  assert.ok(b.do2 > 900 && b.do2 < 1100, 'DO2 ~1000 mL/min');
  near(b.extractionPct, 25, 3, 'extraction ~25%');
  for (const s of b.stations) { assert.ok(s.values.length >= 2); assert.ok(s.part.id); }
  // raising FiO2 raises PAO2/SaO2; raising HR raises CO/DO2 and SvO2
  const o2 = F.bloodJourney({ fiO2: 1 });
  assert.ok(o2.pAO2 > 600 && o2.saO2 > 99.5);
  const tachy = F.bloodJourney({ hr: 140 });
  assert.ok(tachy.co > b.co && tachy.svO2 > b.svO2);
  // altitude (Khartoum ~380 m -> Patm ~727) lowers PAO2
  assert.ok(F.bloodJourney({ patm: 727 }).pAO2 < b.pAO2);
  // Severinghaus anchors
  near(F.severinghausSO2(40), 75, 2, 'SO2 at 40 mmHg');
  near(F.po2FromSO2(75), 40, 2, 'inverse at 75%');
});

test('Blood components: true fractions, enlargement flagged (no silent distortion)', () => {
  const t = F.componentTube();
  assert.equal(t.reduce((s, c) => s + c.truePct, 0), 100);
  assert.equal(t.find(c => c.id === 'wbc').enlargedForVisibility, true);
  assert.equal(t.find(c => c.id === 'plasma').enlargedForVisibility, false);
});

test('Kidney: GFR 125 -> 180 L/day -> ~1-2 L urine; glucose threshold emerges', () => {
  const k = F.kidneySteps({ gfr: 125 });
  assert.equal(k.steps.length, 5);
  near(k.filtrateLd, 180, 0.1, '180 L/day');
  // default path (no gfr) estimates eGFR from creatinine: Scr 0.9, age 25 -> ~122
  near(F.kidneySteps({}).gfr, 122, 3, 'default eGFR path');
  assert.ok(k.urineLd > 0.8 && k.urineLd < 2.5, `urine ${k.urineLd} L/day`);
  assert.ok(k.reabsorbedPct > 98.5, '≈99% reabsorbed');
  near(k.glucoseThresholdMgDl, 180, 5, 'clinical onset with splay (0.6x375/125*100)');
  assert.equal(k.glucoseExcretedGd, 0);
  assert.ok(F.kidneySteps({ gfr: 125, plasmaGlucose: 250 }).glucoseExcretedGd > 5, 'splay: excretion begins before sharp TmG limit');
  const diabetic = F.kidneySteps({ plasmaGlucose: 400 });
  assert.ok(diabetic.glucoseExcretedGd > 100, 'glucosuria above threshold');
  // ADH: more ADH -> less, more concentrated urine
  const dry = F.kidneySteps({ adh: 1 }), wet = F.kidneySteps({ adh: 0 });
  assert.ok(dry.urineLd < wet.urineLd && dry.urineOsm > wet.urineOsm);
  assert.ok(dry.urineOsm <= 1200 && wet.urineOsm >= 50);
  // low GFR -> less filtrate
  assert.ok(F.kidneySteps({ gfr: 30 }).filtrateLd < 50);
  // CKD-EPI 2021 sanity: young adult, Scr 0.9 -> high eGFR; Scr 3 -> low
  assert.ok(F.egfrCkdEpi2021(0.9, 25, false) > 100);
  assert.ok(F.egfrCkdEpi2021(3.0, 60, false) < 30);
});

test('14 systems x 3 stages: every stage returns numeric outputs with units', () => {
  assert.equal(F.SYSTEMS14.length, 14);
  for (const s of F.SYSTEMS14) {
    assert.equal(s.stages.length, 3, s.key);
    assert.ok(s.part.id && s.part.en, s.key + ' real part');
    for (let i = 0; i < 3; i++) {
      const r = F.systemStage(s.key, i, {});
      assert.ok(r.outputs.length >= 1, `${s.key} stage ${i + 1}`);
      for (const o of r.outputs) {
        assert.equal(typeof o.value, 'number', `${s.key}/${i} ${o.label}`);
        assert.ok(Number.isFinite(o.value), `${s.key}/${i} ${o.label} finite`);
        assert.ok(o.unit, `${s.key}/${i} ${o.label} unit`);
      }
    }
  }
});

test('Matrix spot checks: physiology responds to inputs correctly', () => {
  const va = F.systemStage('respiratory', 0, { vtMl: 500, rr: 12 });
  near(va.outputs[0].value, 4.2, 0.01, 'VA=(500-150)x12');
  const paco2 = F.systemStage('respiratory', 2, { vaLmin: 2.1 });
  near(paco2.outputs[0].value, 82.2, 1, 'halving VA doubles PaCO2');
  const nerve = F.systemStage('nervous', 0, { diameterUm: 10, myelinated: true });
  assert.equal(nerve.outputs[0].value, 60);
  const fb = F.systemStage('endocrine', 2, { glucose: 300 });
  assert.ok(fb.outputs[0].value < 300 && fb.outputs[0].value > 80, 'feedback loop settles toward fasting');
  const sweat = F.systemStage('skin', 1, { sweatMlH: 1000 });
  near(sweat.outputs[0].value, 675, 5, 'evaporative watts');
  const cyc = F.cyclePhase(14);
  assert.equal(cyc.phase, 'ovulation'); assert.ok(cyc.lhIndex > F.cyclePhase(7).lhIndex);
  assert.equal(F.lymphDuct('right arm').duct, 'right lymphatic duct');
  assert.equal(F.lymphDuct('left leg').duct, 'thoracic duct');
  assert.equal(F.burnTBSA(['head', 'armL', 'trunkAnt']).tbsaPct, 36);
  near(F.duBoisBSA(175, 70), 1.85, 0.05, 'BSA');
});

test('Declared limits stay declared (geometry honesty)', () => {
  for (const key of ['lymphatic', 'skin', 'joints', 'female-hra']) {
    assert.ok(F.systemStage(key, 0, {}).limit, key + ' limit declared');
  }
});
