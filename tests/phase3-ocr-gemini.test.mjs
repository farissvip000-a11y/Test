// Phase3 pure-logic tests: OCR orientation, spellcheck, Gemini error
// classification, study-plan record/plan validation (free-time hard gate).
import assert from 'node:assert';
import { createRequire } from 'node:module';
const P3 = createRequire(import.meta.url)('../apex-phase3.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// prepScale: downscale huge, upscale small, cap
ok(P3.prepScale(4400, 3000) === 0.5, 'downscale huge photo');
ok(P3.prepScale(550, 400) === 3, 'upscale cap 3');
ok(Math.abs(P3.prepScale(2200, 1000) - 1) < 1e-9, 'target size unchanged');

// orientation pick: strongest probe wins, empty text scores 0
ok(P3.pickOrientation([
  { angle: 0, conf: 20, text: 'x'.repeat(100) },
  { angle: 90, conf: 85, text: 'y'.repeat(100) },
  { angle: 180, conf: 40, text: 'z'.repeat(100) },
]).angle === 90, 'pick 90');
ok(P3.ocrScore(99, '   ') === 0, 'empty text zero');
ok(JSON.stringify(P3.orientationCandidates('v', 'auto')) === '[90,270,0,180]', 'vertical candidates');
ok(JSON.stringify(P3.orientationCandidates('h', 180)) === '[180]', 'manual wins');

// projection axis: horizontal stripes -> h, vertical stripes -> v
function stripes(vertical) {
  const w = 80, h = 80, g = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const band = vertical ? (x % 16 < 6) : (y % 16 < 6);
    if (band && (vertical ? y > 4 && y < 76 : x > 4 && x < 76)) g[y * w + x] = 0;
  }
  return P3.projectionAxis(g, w, h).axis;
}
ok(stripes(false) === 'h', 'horizontal text axis');
ok(stripes(true) === 'v', 'sideways text axis');

// rotateBoxBack round-trips
const box = [0.1, 0.2, 0.4, 0.3];
ok(JSON.stringify(P3.rotateBoxBack(box, 0)) === JSON.stringify(box), 'box 0');
ok(JSON.stringify(P3.rotateBoxBack(P3.rotateBoxBack(box, 90), 270).map(v => +v.toFixed(6))) ===
   JSON.stringify(box), 'box 90/270 inverse');
ok(JSON.stringify(P3.rotateBoxBack(box, 180)) === JSON.stringify([0.6, 0.7, 0.9, 0.8]), 'box 180');

// spellcheck EN + AR, suggestions only
const sugs = P3.spellSuggestions('The patiant has diabetis and the heart is normal. المريض عنده التهاب في القلب والمدرسه قريبه');
const froms = sugs.map(s => s.from);
ok(froms.includes('patiant'), 'en patiant flagged: ' + JSON.stringify(sugs));
ok(sugs.find(s => s.from === 'patiant').to === 'patient', 'patiant->patient');
ok(!froms.includes('heart') && !froms.includes('القلب'), 'correct words untouched');
const applied = P3.applySuggestion('patiant patiant', 'patiant', 'patient');
ok(applied.text === 'patient patiant' && applied.applied, 'apply one occurrence only');
ok(P3.applySuggestion('abc', 'zzz', 'q').applied === false, 'apply missing no-op');

// Gemini error classification: distinct Arabic kinds
ok(P3.classifyGeminiError({ code: 'nokey' }).kind === 'nokey', 'nokey');
ok(P3.classifyGeminiError({ gemClass: 'dead' }).kind === 'dead', 'dead key');
ok(/اختبر المفتاح/.test(P3.classifyGeminiError({ gemClass: 'dead' }).ar), 'dead has steps');
ok(P3.classifyGeminiError({ gemClass: 'daily' }).kind === 'quota-daily', 'daily quota');
ok(P3.classifyGeminiError({ gemClass: 'rate' }).kind === 'quota-rate', 'rate quota');
ok(P3.classifyGeminiError(null, { online: false }).kind === 'offline', 'offline');
ok(P3.classifyGeminiError(new Error('timeout')).kind === 'timeout', 'timeout');
ok(P3.classifyGeminiError({ gemClass: 'model' }).kind === 'model', 'model');

// plan record validation
const rec = { subjects: [{ name: 'تشريح', difficulty: 5, level: 'ضعيف', exam: '2027-01-10' },
                         { name: 'كيمياء', difficulty: 2, level: 'جيد', exam: '' }],
  freeHours: [2, 2, 2, 2, 2, 0, 4], sessionMin: 50, goal: 'النجاح بتفوق',
  start: '2026-12-26', weeks: 2, constraints: '' }; // 2026-12-26 = Saturday
ok(P3.validateRecord(rec).ok, 'valid record');
ok(!P3.validateRecord({ ...rec, subjects: [] }).ok, 'no subjects invalid');
ok(!P3.validateRecord({ ...rec, freeHours: [0,0,0,0,0,0,0] }).ok, 'no free time invalid');
ok(!P3.validateRecord({ ...rec, goal: '' }).ok, 'no goal invalid');
const prompt = P3.buildPlanPrompt(rec);
ok(prompt.includes('تشريح') && prompt.includes('240 دقيقة') && prompt.includes('لا يُتجاوز'), 'prompt carries record + caps');

// plan validation: free-time hard gate (Sat free=240, Fri free=0)
const good = { summary: 's', days: [
  { date: '2026-12-26', sessions: [{ subject: 'تشريح', minutes: 100, task: 'عظام', method: 'استرجاع' },
                                   { subject: 'كيمياء', minutes: 50, task: 'أحماض', method: 'أسئلة' }] },
  { date: '2027-01-01', sessions: [] }] }; // Friday rest
ok(P3.validatePlan(good, rec).ok, 'plan within free time passes');
const over = { days: [{ date: '2026-12-26', sessions: [{ subject: 'تشريح', minutes: 200, task: 'x' },
                                                        { subject: 'كيمياء', minutes: 100, task: 'y' }] }] };
const ov = P3.validatePlan(over, rec);
ok(!ov.ok && ov.violations.some(v => v.includes('يتجاوز زمنك الفاضي')), 'over free time rejected');
const fri = { days: [{ date: '2027-01-01', sessions: [{ subject: 'تشريح', minutes: 30, task: 'x' }] }] };
ok(!P3.validatePlan(fri, rec).ok, 'session on zero-free day rejected');
const alien = { days: [{ date: '2026-12-26', sessions: [{ subject: 'فيزياء', minutes: 30, task: 'x' }] }] };
ok(!P3.validatePlan(alien, rec).ok, 'invented subject rejected');
ok(P3.parsePlan('```json\n{"days":[]}\n```') !== null, 'parse fenced json');
ok(P3.parsePlan('no json here') === null, 'parse garbage null');
ok(!P3.validatePlan({ days: [] }, rec).ok, 'empty plan rejected');

console.log('phase3 tests PASS (' + n + ' assertions)');
