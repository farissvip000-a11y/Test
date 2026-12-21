// Audit of CURRENT production exam code (v5.254 @4dc38fa) against PART 7 acceptance.
// Run: node exams-current-audit.mjs   (from team-exams/tests)
// Prints measured numbers; DEFECT lines are reproduced failures, not assertions of desired behaviour.
import fs from 'node:fs';
import assert from 'node:assert/strict';

const TEST = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const out = [];
const log = (s) => { out.push(s); console.log(s); };
let defects = 0, passes = 0;
const defect = (id, msg) => { defects++; log(`DEFECT ${id}: ${msg}`); };
const pass = (id, msg) => { passes++; log(`PASS   ${id}: ${msg}`); };

// ---------- load bundle exam-logic ----------
const bundle = fs.readFileSync(`${TEST}/index.html`, 'utf8'); // production modules are inlined in index.html; apex-bundle.js is an untracked build artifact
const mStart = bundle.indexOf("__d['js/services/exam-logic.js']");
const mEnd = bundle.indexOf('\n};', mStart);
const modBody = bundle.slice(bundle.indexOf('{', bundle.indexOf('function(exports)', mStart)) + 1, mEnd);
const exports1 = {};
new Function('exports', modBody)(exports1);
const EL = exports1;

// ---------- load apex-quality ----------
const Q = (await import(`${TEST}/apex-quality.js`)).default;

// ---------- load v5233 ----------
const A233 = (await import(`${TEST}/apex-v5233.js`)).default;

// ---------- 1) grading, bundle exam-logic ----------
const mcq = { id: 'm1', type: 'mcq', text: 'x?', options: ['a', 'b', 'c'], correct: 0 };
log(`bundle grade mcq answer=0 -> ${JSON.stringify(EL.grade(mcq, 0))}`);
log(`bundle grade mcq answer=null -> ${JSON.stringify(EL.grade(mcq, null))} (Number(null)===0)`);
if (EL.grade(mcq, null).correct === true) defect('G1', 'bundle grade: unanswered (null) MCQ with correct=0 scores CORRECT');
else pass('G1', 'bundle grade: null MCQ answer incorrect');

const tfF = { id: 't1', type: 'tf', text: 'x', correct: false };
log(`bundle grade tf(false) answer=0 -> ${JSON.stringify(EL.grade(tfF, 0))}`);
if (EL.grade(tfF, 0).correct === true) defect('G2', 'bundle grade: tf answer 0 (junk) counts as "false" and scores correct');
else pass('G2', 'bundle grade: tf junk answer incorrect');

const shortQ = { id: 's1', type: 'short', text: 'x', answers: ['0.5'] };
const gShort = EL.grade(shortQ, '٠٫٥');
const gShortQ = Q.gradeOne(shortQ, '٠٫٥');
log(`bundle grade short 0.5 vs typed ٠٫٥ (Arabic-Indic) -> ${JSON.stringify(gShort)} ; quality gradeOne -> ${JSON.stringify(gShortQ)}`);
if (gShort.correct !== gShortQ.correct) defect('G3', 'grader divergence: bundle norm lacks Arabic-Indic digit/decimal folding that apex-quality has — same answer graded differently by two engines in production');
else pass('G3', 'graders agree on digit variant');
const hamzaB = EL.grade({ id: 's9', type: 'short', answers: ['مسؤول'] }, 'مسئول');
const hamzaQ = Q.gradeOne({ id: 's9', type: 'short', answers: ['مسؤول'] }, 'مسئول');
log(`hamza-seat pair مسؤول/مسئول: bundle=${hamzaB.correct} quality=${hamzaQ.correct} (quality folds ؤ->و and ئ->ي separately, so the pair still differs)`);
if (!hamzaB.correct && !hamzaQ.correct) defect('G3b', 'both graders reject مسؤول vs مسئول (hamza-seat variants of the same word); folding seats to a common form (ء) would equate them');
else pass('G3b', 'hamza-seat variants accepted');

const shortQ2 = { id: 's2', type: 'short', text: 'x', answers: ['القلب'] };
log(`bundle grade short القلب vs قلب -> ${JSON.stringify(EL.grade(shortQ2, 'قلب'))} ; quality -> ${JSON.stringify(Q.gradeOne(shortQ2, 'قلب'))}`);
if (EL.grade(shortQ2, 'قلب').correct !== Q.gradeOne(shortQ2, 'قلب').correct) defect('G4', 'grader divergence: bundle norm lacks definite-article folding (القلب/قلب)');
else pass('G4', 'graders agree on article variant');

const blankQ = { id: 'b1', type: 'blank', text: 'The [[heart]] pumps [[blood|الدم]]' };
const gB = EL.grade(blankQ, ['heart', 'الدم']);
log(`bundle grade blank full -> ${JSON.stringify(gB)} ; partial -> ${JSON.stringify(EL.grade(blankQ, ['heart', 'x']))}`);
if (gB.correct === true && EL.grade(blankQ, ['heart', 'x']).points === 0.5) pass('G5', 'blank grading: full=1, partial credit 0.5 correct');
else defect('G5', 'blank grading wrong');

// known-answer scoreAttempt
const qs = [
  { id: 'a', type: 'mcq', options: ['x', 'y'], correct: 1 },
  { id: 'b', type: 'tf', correct: true },
  { id: 'c', type: 'short', answers: ['cerebellum'] },
  { id: 'd', type: 'blank', text: '[[a]] and [[b]]' },
];
const r = EL.scoreAttempt(qs, { a: 1, b: true, c: 'Cerebellum', d: ['a', 'zz'] });
log(`scoreAttempt known answers -> score=${r.score}/${r.total} (expected 3.5/4)`);
if (r.score === 3.5) pass('G6', 'scoreAttempt arithmetic correct on known-answer set');
else defect('G6', `scoreAttempt=${r.score}, expected 3.5`);

// ---------- 2) itemAnalysis gating ----------
function mkAttempts(nAtt, nItems, correctFn) {
  const atts = [];
  for (let a = 0; a < nAtt; a++) {
    const detail = [];
    for (let i = 0; i < nItems; i++) {
      const ok = correctFn(a, i);
      detail.push({ qid: 'q' + i, points: ok ? 1 : 0, correct: ok, topic: i < 5 ? 'T1' : 'T2' });
    }
    atts.push({ detail });
  }
  return atts;
}
// 5 attempts: pValue must NOT be published per PART 7 (>=10 only)
const an5 = Q.itemAnalysis(mkAttempts(5, 10, (a, i) => a > i % 3));
const q0at5 = an5.items.find((x) => x.qid === 'q0');
log(`itemAnalysis 5 attempts: q0 pValue=${q0at5.pValue} n=${q0at5.n} discrimination=${q0at5.discrimination} reason=${q0at5.reason}; hardest[0]=${an5.hardest[0]?.qid} p=${an5.hardest[0]?.pValue}`);
if (q0at5.pValue != null) defect('A1', 'pValue published at n=5 (PART 7: p-values only at >=10 attempts); resultView displays it as نسبة الصواب');
else pass('A1', 'pValue gated below 10 attempts');
if (an5.hardest.length && an5.hardest[0].n < 10) defect('A2', '"hardest questions" ranked from n<10 items (a question missed once becomes "hardest")');
else pass('A2', 'hardest gated to n>=10');

// exactly 10 attempts: spec allows discrimination; code requires groupSize>=3 -> floor(2.7)=2 -> null
const an10 = Q.itemAnalysis(mkAttempts(10, 10, (a, i) => a >= i));
const q5at10 = an10.items.find((x) => x.qid === 'q5');
log(`itemAnalysis 10 attempts: q5 pValue=${q5at10.pValue} discrimination=${q5at10.discrimination} reason=${q5at10.reason}`);
if (q5at10.discrimination == null) defect('A3', 'discrimination null at exactly 10 attempts (groupSize=floor(0.27*10)=2 <3); PART 7 threshold is >=10 — effective threshold is 12');
else pass('A3', 'discrimination computed at 10 attempts');

// 20 attempts: verify D-index + point-biserial against independent computation
const atts20 = mkAttempts(20, 10, (a, i) => a - i + ((a * i) % 3) >= 6);
const an20 = Q.itemAnalysis(atts20);
// independent D for q3
const totals = atts20.map((a) => a.detail.reduce((s, d) => s + d.points, 0));
const order = totals.map((t, i) => i).sort((x, y) => totals[y] - totals[x]);
const gs = Math.floor(20 * 0.27);
const up = new Set(order.slice(0, gs)), lo = new Set(order.slice(20 - gs));
const pu = [...up].reduce((s, a) => s + atts20[a].detail[3].points, 0) / gs;
const pl = [...lo].reduce((s, a) => s + atts20[a].detail[3].points, 0) / gs;
const expD = Math.round((pu - pl) * 1000) / 1000;
const gotD = an20.items.find((x) => x.qid === 'q3').discrimination;
log(`itemAnalysis 20 attempts: q3 D expected=${expD} got=${gotD} (groupSize=${gs})`);
if (gotD === expD) pass('A4', 'D-index (upper/lower 27%) matches independent computation at n=20');
else defect('A4', `D-index mismatch expected ${expD} got ${gotD}`);
// point-biserial: code correlates item with TOTAL including item (part-whole). Corrected uses rest score.
const rows = atts20.map((a, ai) => ({ p: a.detail[3].points, tot: totals[ai], rest: totals[ai] - a.detail[3].points }));
const pearson = (xs, ys) => { const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length; let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2; }); return Math.round(sxy / Math.sqrt(sxx * syy) * 1000) / 1000; };
const pbTotal = pearson(rows.map((r) => r.p), rows.map((r) => r.tot));
const pbRest = pearson(rows.map((r) => r.p), rows.map((r) => r.rest));
const gotPB = an20.items.find((x) => x.qid === 'q3').pointBiserial;
log(`pointBiserial q3: code=${gotPB} part-whole=${pbTotal} corrected(rest)=${pbRest}`);
if (gotPB === pbTotal && gotPB !== pbRest) defect('A5', 'point-biserial uses total INCLUDING the item (part-whole inflation); restTotal is computed in rows but unused');
else pass('A5', 'point-biserial corrected');

// weak topics at tiny n
const anWeak = Q.itemAnalysis(mkAttempts(2, 10, (a, i) => i >= 5));
log(`weakTopics at 2 attempts: ${JSON.stringify(anWeak.weakTopics)}`);
if (anWeak.nAttempts < 10 && anWeak.weakTopics.some((w) => w.accuracy < 0.7 && w.sufficient)) defect('A6', `weak-topic flag from only ${anWeak.nAttempts} attempts (topic n counts item-responses=${anWeak.weakTopics[0].n}, masking thin attempt count; resultView shows topics <70% with no sufficiency gate)`);
else pass('A6', 'weak topics gated');

// ---------- 3) blueprints (v5233 hub simulations) ----------
for (const [mode, q, min, sec] of [['university', 50, 60, 5], ['ospe', 20, 40, 20], ['viva', 12, 24, 4], ['rapid', 25, 20, 5], ['marathon', 100, 120, 10]]) {
  const bp = A233.examBlueprint(mode);
  if (bp.q === q && bp.min === min && bp.sections === sec) pass('B-' + mode, `blueprint ${q}q/${min}min/${sec}sec matches PART 7`);
  else defect('B-' + mode, `blueprint ${JSON.stringify(bp)} != ${q}/${min}/${sec}`);
}
const v5233 = fs.readFileSync(`${TEST}/apex-v5233.js`, 'utf8');
if (!/shuffle\(.*options|order\.map|optionsAr:order/.test(v5233.slice(v5233.indexOf('async function exams')))) defect('B2', 'v5233 simulation does NOT shuffle MCQ options — bank answer-position cue (type->position) is directly exploitable in a scored simulation');
else pass('B2', 'v5233 shuffles options');
if (/pool\[\(i\*37\+11\)%pool\.length\]/.test(v5233)) defect('B3', 'v5233 question selection is deterministic (i*37+11)%pool — identical question set on every attempt of a mode');
else pass('B3', 'v5233 selection randomized');
if (/let left=bp\.min\*60/.test(v5233) && !/endAt/.test(v5233)) defect('B4', 'v5233 resume restores answers but resets timer to full (started stored, never used); left-- tick also drifts under tab throttling');
else pass('B4', 'v5233 timer deadline-based + resume-safe');
const examsFn = v5233.slice(v5233.indexOf('async function exams'));
const secUses = (examsFn.match(/bp\.sections/g) || []).length;
log(`v5233 exams(): bp.sections referenced ${secUses}x (header text only if 1)`);
if (secUses <= 1) defect('B5', 'v5233 sections are display-only: questions are not grouped into sections/stations; OSPE has no per-station timing/locking; Viva is plain MCQ list (no oral flow)');
else pass('B5', 'v5233 sections implemented');

// ---------- 4) 39 presets (index.html) ----------
const idx = fs.readFileSync(`${TEST}/index.html`, 'utf8');
const pStart = idx.indexOf('const presets=[');
const pEnd = idx.indexOf('];', pStart);
const presets = eval(idx.slice(pStart + 'const presets='.length, pEnd + 1));
const data = JSON.parse(fs.readFileSync(`${TEST}/anatomy/lower-limb.json`, 'utf8'));
const chPools = {};
for (const l of data.lessons) chPools[l.chapter] = (chPools[l.chapter] || 0) + l.questions.length;
log(`named presets=${presets.length} (PART 7: 18) + chapter presets=${data.chapters.length} (PART 7: 21) = ${presets.length + data.chapters.length} (PART 7: 39)`);
if (presets.length === 18 && data.chapters.length === 21) pass('P1', '39 patterns present: 18 named + 21 chapter, chapter exam 15/15');
else defect('P1', `preset counts ${presets.length}+${data.chapters.length} != 18+21`);
const shortCh = data.chapters.filter((c) => chPools[c.chapter] < 15).map((c) => `ch${c.chapter}:${chPools[c.chapter]}`);
log(`chapter pools <15: ${shortCh.join(' ')}`);
if (shortCh.length) defect('P2', `${shortCh.length}/21 chapter exams cannot fill 15 questions from their bank (run silently with fewer; button still labels 15Q/15m)`);
for (const pr of presets) {
  let pool = 0;
  for (const l of data.lessons) {
    if (pr.ch && !pr.ch.includes(l.chapter)) continue;
    pool += l.questions.filter((q) => !pr.types || pr.types.includes(q.type)).length;
  }
  if (!pr.weak && pool < pr.n) defect('P3-' + pr.id, `preset ${pr.id} asks ${pr.n} but bank pool=${pool}`);
}
log(`preset paces (s/question): ${presets.map((p) => `${p.id}=${Math.round(p.mins * 60 / p.n)}s`).join(' ')}`);
log('NOTE P4: suspicious formulas per PART 7 (document, do not silently change): recall 30/20 = 40s/q (fastest in set); relations/traps/neurovasc/weak/clinical 20/25 = 75s/q. Source review pending Fariss.');
if (!/if\(done\)return;done=true;/.test(idx.slice(idx.indexOf('const finish=()=>'), idx.indexOf('const finish=()=>') + 200))) defect('P5', 'index runExam finish() has no done-guard: timer-expiry + submit click in same tick can push duplicate history records');
else pass('P5', 'finish guarded');
if (/q\.type/.test(idx.slice(idx.indexOf("lt(q.lesson.titleAr"), idx.indexOf("lt(q.lesson.titleAr") + 300))) defect('P6', 'index runExam displays question TYPE (recall/clinical/trap...) during the exam — leaks trap/clinical framing before answering');
else pass('P6', 'type hidden during exam');

// ---------- 5) bank audit (lower-limb 284) ----------
const allQ = data.lessons.flatMap((l) => l.questions.map((q) => ({ l, q })));
log(`bank: ${allQ.length} questions, types=${JSON.stringify(Object.fromEntries([...new Set(allQ.map((x) => x.q.type))].map((t) => [t, allQ.filter((x) => x.q.type === t).length])))}`);
const byTypeAns = {};
for (const { q } of allQ) { byTypeAns[q.type] = byTypeAns[q.type] || [0, 0, 0, 0]; byTypeAns[q.type][q.answer]++; }
log(`answer position by type: ${JSON.stringify(byTypeAns)}`);
const degenerate = Object.entries(byTypeAns).filter(([t, c]) => t !== 'recall' && Math.max(...c) === c.reduce((a, b) => a + b, 0));
if (degenerate.length) defect('K1', `answer position perfectly predicts type for ${degenerate.map((d) => d[0]).join(', ')} (clinical->C, neurovascular->D, relations->A, trap->B): 100% cueing in any unshuffled consumer`);
else pass('K1', 'answer positions decorrelated from type');
const dupQ = allQ.filter(({ q }) => new Set(q.optionsEn).size < q.optionsEn.length);
if (dupQ.length) defect('K2', `${dupQ.length} question(s) with duplicate options: ${dupQ.map((d) => d.l.id).join(',')} — identical correct text at two positions, one marked wrong`);
else pass('K2', 'no duplicate options');
const noDiff = allQ.filter(({ q }) => !q.difficulty).length;
if (noDiff) defect('K3', `${noDiff}/284 bank questions have NO difficulty field (PART 7 requires 3 difficulties; bundle validator silently defaults to medium)`);
else pass('K3', 'difficulty present');
const noExpl = allQ.filter(({ q }) => !q.explainAr || !q.explainEn).length;
const noSrc = data.lessons.filter((l) => !l.pages).length;
log(`explanations missing=${noExpl}/284; lessons without pages=${noSrc}/142`);
if (noExpl === 0 && noSrc === 0) pass('K4', 'every bank question has explanation (ar+en) and lesson page source');
else defect('K4', 'missing explanations/sources');
const typesPresent = new Set(allQ.map((x) => x.q.type));
log('NOTE K5: built-in bank is MCQ-only (recall/clinical/relations/neurovascular/trap are MCQ subtypes). tf/short/blank exist only in user/AI/TXT bank (bundle QTYPES) — PART 7 bank types are covered at system level, not in the 284.');

// ---------- 6) bundle takeExam resume / double-submit (static) ----------
const take = bundle.slice(bundle.indexOf('async function takeExam'), bundle.indexOf('async function resultView'));
if (!/localStorage|sessionStorage|kvSet|db\.put/.test(take.slice(0, take.indexOf('async function submit')))) defect('R1', 'bundle takeExam keeps answers only in memory: closing the app mid-exam loses ALL answers (PART 7: استئناف/حفظ بعد إغلاق/لا فقد إجابات)');
else pass('R1', 'bundle takeExam persists in-progress answers');
const sub = take.slice(take.indexOf('async function submit'));
if (sub.indexOf('await confirmDialog') < sub.indexOf('finished = true')) defect('R2', 'bundle submit: finished=true is set AFTER await confirmDialog — double-tap opens two dialogs, both can create attempts (double grading)');
else pass('R2', 'double-submit guarded before dialog');
const createIdx = sub.indexOf("await db.create('attempts'");
const guardBefore = createIdx >= 0 && /try\s*\{/.test(sub.slice(Math.max(0, createIdx - 200), createIdx));
if (!guardBefore) defect('R3', 'bundle submit: db.create(attempts) is not inside try/catch — a storage failure leaves finished=true, no attempt saved, no retry path, answers lost');
else pass('R3', 'submit failure recoverable');
if (!/documented\(q\)/.test(take)) defect('R4', 'bundle takeExam admits questions with no explanation and no source (PART 7 acceptance: مصدر أو توثيق لكل سؤال)');
else pass('R4', 'documentation gate enforced');

log(`\nTOTAL: PASS=${passes} DEFECT=${defects}`);
fs.writeFileSync(new URL('./exams-current-audit.log', import.meta.url), out.join('\n') + '\n');
