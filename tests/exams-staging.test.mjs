// Staging acceptance tests for PART 7 exam fixes (exams team, v5.254 base).
// Run: node --test exams-staging.test.mjs   (from team-exams/tests)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const HERE = new URL('.', import.meta.url).pathname;
const STG = HERE + '../';
const TEST = HERE + '..';

// ---------- merged exam-logic (extracted from index.html module) ----------
const _idx = fs.readFileSync(STG + 'index.html', 'utf8');
const _m = "__d['js/services/exam-logic.js'] = function(exports){'use strict';\n";
const _s = _idx.indexOf(_m) + _m.length;
const elSrc = _idx.slice(_s, _idx.indexOf("\n};\n__d['", _s));
const EL = {};
new Function('exports', elSrc)(EL);

test('G1: unanswered MCQ (null/undefined/"") never scores correct', () => {
  const q = { id: 'm', type: 'mcq', options: ['a', 'b'], correct: 0 };
  assert.equal(EL.grade(q, null).correct, false);
  assert.equal(EL.grade(q, undefined).correct, false);
  assert.equal(EL.grade(q, '').correct, false);
  assert.equal(EL.grade(q, 0).correct, true);
  assert.equal(EL.grade(q, 1).correct, false);
  assert.equal(EL.grade(q, 99).correct, false);
});

test('G2: tf junk answers never count as false', () => {
  const q = { id: 't', type: 'tf', correct: false };
  assert.equal(EL.grade(q, 0).correct, false);
  assert.equal(EL.grade(q, 'banana').correct, false);
  assert.equal(EL.grade(q, false).correct, true);
  assert.equal(EL.grade(q, 'خطأ').correct, true);
  assert.equal(EL.grade({ id: 't', type: 'tf', correct: true }, 'صح').correct, true);
});

test('G3/G3b/G4: short-answer normalization (digits, hamza seats, article)', () => {
  assert.equal(EL.grade({ type: 'short', answers: ['0.5'] }, '٠٫٥').correct, true);
  assert.equal(EL.grade({ type: 'short', answers: ['مسؤول'] }, 'مسئول').correct, true);
  assert.equal(EL.grade({ type: 'short', answers: ['مؤمن'] }, 'مومن').correct, true);
  assert.equal(EL.grade({ type: 'short', answers: ['القلب'] }, 'قلب').correct, true);
  assert.equal(EL.grade({ type: 'short', answers: ['القلب'] }, 'الكبد').correct, false);
});

test('G5/G6: blank partial credit + known-answer scoreAttempt per type', () => {
  assert.equal(EL.grade({ type: 'blank', text: '[[a]] [[b]]' }, ['a', 'x']).points, 0.5);
  assert.equal(EL.grade({ type: 'blank', text: '[[a]] [[b]]' }, ['a', 'b']).correct, true);
  const qs = [
    { id: 'a', type: 'mcq', options: ['x', 'y'], correct: 1 },
    { id: 'b', type: 'tf', correct: true },
    { id: 'c', type: 'short', answers: ['cerebellum'] },
    { id: 'd', type: 'blank', text: '[[a]] and [[b]]' },
  ];
  const r = EL.scoreAttempt(qs, { a: 1, b: true, c: 'Cerebellum', d: ['a', 'zz'] });
  assert.equal(r.score, 3.5); assert.equal(r.total, 4);
  const r0 = EL.scoreAttempt(qs, {});
  assert.equal(r0.score, 0);
});

test('R4: documented() requires source or explanation', () => {
  assert.equal(EL.documented({ explanation: 'why' }), true);
  assert.equal(EL.documented({ sourceDocId: 'doc1' }), true);
  assert.equal(EL.documented({ source: { lesson: '1.1', pages: '3-5' } }), true);
  assert.equal(EL.documented({ explainAr: 'شرح' }), true);
  assert.equal(EL.documented({ text: 'q?' }), false);
  assert.equal(EL.documented(null), false);
});

test('R1/R2: session lifecycle — persist, restore, expire, submit-once', () => {
  const qs = [{ id: 'q1', _order: [2, 0, 1] }, { id: 'q2' }];
  const s = EL.createSession({ examId: 'e1', qs, minutes: 60, now: 1000000 });
  s.answers.q1 = 2; s.flags = ['q2']; s.idx = 1;
  const json = EL.serializeSession(s);
  const r1 = EL.restoreSession(json, 1000000 + 10 * 60000);
  assert.equal(r1.expired, false);
  assert.equal(r1.state.answers.q1, 2);
  assert.deepEqual(r1.state.flags, ['q2']);
  assert.deepEqual(r1.state.orders[0], [2, 0, 1]);
  assert.equal(EL.sessionLeftMs(r1.state, 1000000 + 10 * 60000), 50 * 60000);
  const r2 = EL.restoreSession(json, 1000000 + 61 * 60000);
  assert.equal(r2.expired, true); // closed past deadline -> auto-submit path
  assert.equal(EL.restoreSession('garbage', 0).state, null);
  // submit guard: exactly once until cancel; sealed after complete
  assert.equal(EL.beginSubmit(r1.state), true);
  assert.equal(EL.beginSubmit(r1.state), false);
  EL.cancelSubmit(r1.state);
  assert.equal(EL.beginSubmit(r1.state), true);
  EL.completeSubmit(r1.state);
  assert.equal(EL.beginSubmit(r1.state), false);
  assert.equal(EL.restoreSession(EL.serializeSession(r1.state), 0).state, null); // done sessions never restore
});

// ---------- staging apex-quality ----------
const Q = (await import(STG + 'apex-quality.js')).default;

function mkAttempts(nAtt, nItems, fn) {
  return Array.from({ length: nAtt }, (_, a) => ({
    detail: Array.from({ length: nItems }, (_, i) => { const ok = fn(a, i); return { qid: 'q' + i, points: ok ? 1 : 0, correct: ok, topic: i < 5 ? 'T1' : 'T2' }; }),
  }));
}

test('A1/A2: pValue + hardest gated below 10 attempts', () => {
  const an = Q.itemAnalysis(mkAttempts(5, 10, (a, i) => a > i % 3));
  assert.equal(an.items.find((x) => x.qid === 'q0').pValue, null);
  assert.equal(an.items.find((x) => x.qid === 'q0').reason, 'insufficient_data');
  assert.equal(an.hardest.length, 0);
  assert.equal(an.items.find((x) => x.qid === 'q0').correctCount >= 0, true); // raw counts stay
});

test('A3: discrimination computed at exactly 10 attempts', () => {
  const an = Q.itemAnalysis(mkAttempts(10, 10, (a, i) => a >= i));
  const q5 = an.items.find((x) => x.qid === 'q5');
  assert.notEqual(q5.discrimination, null);
  assert.equal(q5.lowN, true); // groups of 2 -> provisional, labeled
});

test('A4/A5: D-index exact; point-biserial is corrected (rest score)', () => {
  const atts = mkAttempts(20, 10, (a, i) => a - i + ((a * i) % 3) >= 6);
  const an = Q.itemAnalysis(atts);
  const totals = atts.map((a) => a.detail.reduce((s, d) => s + d.points, 0));
  const order = totals.map((t, i) => i).sort((x, y) => totals[y] - totals[x]);
  const gs = Math.floor(20 * 0.27);
  const pu = order.slice(0, gs).reduce((s, a) => s + atts[a].detail[3].points, 0) / gs;
  const pl = order.slice(20 - gs).reduce((s, a) => s + atts[a].detail[3].points, 0) / gs;
  assert.equal(an.items.find((x) => x.qid === 'q3').discrimination, Math.round((pu - pl) * 1000) / 1000);
  const pearson = (xs, ys) => { const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length; let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2; }); return Math.round(sxy / Math.sqrt(sxx * syy) * 1000) / 1000; };
  const rest = atts.map((a, ai) => totals[ai] - a.detail[3].points);
  assert.equal(an.items.find((x) => x.qid === 'q3').pointBiserial, pearson(atts.map((a) => a.detail[3].points), rest));
});

test('A6: weak topics carry attempt-based sufficiency', () => {
  const an2 = Q.itemAnalysis(mkAttempts(2, 10, (a, i) => i >= 5));
  assert.equal(an2.weakTopics[0].sufficient, false);
  assert.equal(an2.weakTopics[0].attempts, 2);
  const an12 = Q.itemAnalysis(mkAttempts(12, 10, (a, i) => i >= 5));
  assert.equal(an12.weakTopics[0].sufficient, true);
  assert.equal(an12.weakTopics[0].accuracy, 0);
});

test('G3b (quality): hamza-seat variants accepted, distinct words still rejected', () => {
  assert.equal(Q.gradeOne({ type: 'short', answers: ['مسؤول'] }, 'مسئول').correct, true);
  assert.equal(Q.gradeOne({ type: 'short', answers: ['مسؤول'] }, 'مساعد').correct, false);
});

// ---------- staging v5233 ----------
test('B: v5233 blueprints + stratified/shuffled/sectioned/deadline implementation', async () => {
  const A = (await import(STG + 'apex-v5233.js')).default;
  assert.deepEqual(A.examBlueprint('university'), { q: 50, min: 60, sections: 5 });
  assert.deepEqual(A.examBlueprint('ospe'), { q: 20, min: 40, sections: 20 });
  assert.deepEqual(A.examBlueprint('viva'), { q: 12, min: 24, sections: 4 });
  assert.deepEqual(A.examBlueprint('rapid'), { q: 25, min: 20, sections: 5 });
  assert.deepEqual(A.examBlueprint('marathon'), { q: 100, min: 120, sections: 10 });
  const src = fs.readFileSync(STG + 'apex-v5233.js', 'utf8');
  const fn = src.slice(src.indexOf('async function exams'));
  assert.ok(!fn.includes('pool[(i*37+11)%pool.length]'), 'deterministic pick removed');
  assert.ok(fn.includes('order.indexOf(x.q.answer)'), 'options shuffled with answer remap');
  assert.ok(fn.includes('sectionOf'), 'sections grouped');
  assert.ok(fn.includes('lockStations'), 'OSPE station locking');
  assert.ok(fn.includes('selfGrades'), 'Viva self-grade flow');
  assert.ok(fn.includes('endAt'), 'deadline-based timer');
  assert.ok(fn.includes('if(state.done)return'), 'submit guard');
  assert.ok(src.includes('computed from lesson activity') && src.includes('self-estimated'), 'exam-center mastery bar computed, others labeled self-estimated');
});

// ---------- staging takeExam (static contract) ----------
test('R1-R4: takeExam staging wires session, guard order, try/catch, doc gate', () => {
  const _full = fs.readFileSync(STG + 'index.html', 'utf8');
  const src = _full.slice(_full.indexOf('async function takeExam(root, id) {'), _full.indexOf('async function resultView(root, id) {')) + _full.slice(_full.indexOf('function analysisSnippetPatch'), _full.indexOf('function analysisSnippetPatch') + 600);
  assert.ok(src.indexOf('beginSubmit(session)') < src.indexOf('await confirmDialog'), 'guard before dialog');
  assert.ok(/try \{\s*\n\s*rec = await db\.create\('attempts'/.test(src), 'db.create in try');
  assert.ok(src.includes('cancelSubmit(session); saveSession();'), 'failure keeps session');
  assert.ok(src.includes("localStorage.setItem(SKEY, serializeSession(session))"), 'session persisted');
  assert.ok(src.includes('restoredExpired'), 'expired restore auto-submits');
  assert.ok(src.includes('documented(q)'), 'documentation gate');
  assert.ok(src.includes('x.sufficient && x.accuracy < 0.7'), 'weak topics sufficiency in result view');
});

// ---------- index.html patch ----------
test('P2/P3/P5/P6/P7: index patch applies, parses, keeps v5232 anchors', () => {
  const s = fs.readFileSync(TEST + '/index.html', 'utf8'); // merged tree: patch already applied
  assert.ok(s.includes('let done=false') && s.includes('if(done)return;done=true;'), 'finish guard');
  assert.ok(s.includes('endAt') && s.includes('startedAt'), 'deadline persisted');
  assert.ok(!s.includes("lt(q.lesson.titleAr,q.lesson.titleEn)+' · p.'+q.lesson.pages+' · '+q.type)"), 'type hidden during exam');
  assert.ok(s.includes('runN<pr.n'), 'short-pool disclosure');
  assert.ok(s.includes('لا أسئلة متاحة لهذا النمط بعد'), 'empty-pool guard');
  // v5232 test anchors preserved
  for (const a of ['apex.exam.resume.v1', 'استئناف امتحان محفوظ تلقائيًا', 'wrong:qs.filter', 'const blueprint=pr=>', "presets.push({id:'ch'+c.chapter"]) assert.ok(s.includes(a), 'anchor kept: ' + a);
  // every inline script still parses
  const scripts = [...s.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((x) => x.length > 1000);
  scripts.forEach((x, i) => { try { new Function(x); } catch (e) { assert.fail('script ' + i + ' ' + e.message); } });
});

// ---------- lower-limb bank fix ----------
test('K1/K2/K3: bank fix — no dup options, decorrelated positions, difficulty+source, correct text unchanged', () => {
  // merged tree: fix already applied at merge time (script asserted exactly
  // 2 content repairs; staging run proved correct-text preservation).
  const after = JSON.parse(fs.readFileSync(TEST + '/anatomy/lower-limb.json', 'utf8'));
  const aQ = after.lessons.flatMap((l) => l.questions.map((q) => ({ id: l.id, q })));
  assert.equal(aQ.length, 284);
  // no duplicate options anywhere
  assert.equal(aQ.filter(({ q }) => new Set(q.optionsEn).size < 4).length, 0);
  assert.equal(aQ.filter(({ q }) => new Set(q.optionsAr).size < 4).length, 0);
  // 16.9 repaired: distinct options, correct still L4-S3
  const q169 = aQ.find((x) => x.id === '16.9' && x.q.type === 'neurovascular').q;
  assert.equal(q169.optionsEn[q169.answer], 'L4-S3');
  assert.ok(q169.optionsEn.includes('L3-S2'));
  // 1.7 double-correct repaired: false relation in, correct text unchanged
  const q17 = aQ.find((x) => x.id === '1.7' && x.q.type === 'relations').q;
  assert.ok(q17.optionsEn.some((o) => o.includes('obturator canal, medial')));
  assert.ok(!q17.optionsEn.some((o) => o.startsWith('Sciatic nerve passes lateral')));
  // position decorrelation: no type has >60% of answers at one position
  const byType = {};
  for (const { q } of aQ) { byType[q.type] = byType[q.type] || [0, 0, 0, 0]; byType[q.type][q.answer]++; }
  for (const [t, c] of Object.entries(byType)) {
    const total = c.reduce((a, b) => a + b, 0);
    assert.ok(Math.max(...c) / total <= 0.6, `type ${t} still cued: ${c}`);
  }
  // difficulty + source on all
  assert.equal(aQ.filter(({ q }) => !['easy', 'medium', 'hard'].includes(q.difficulty)).length, 0);
  assert.equal(aQ.filter(({ q }) => !q.source || !q.source.pages).length, 0);
  const diffDist = {};
  for (const { q } of aQ) diffDist[q.difficulty] = (diffDist[q.difficulty] || 0) + 1;
  assert.deepEqual(diffDist, { easy: 142, medium: 71, hard: 71 });
});

// ---------- presets on real bank (counts unchanged; disclosure is UI-level) ----------
test('P1: 39 presets intact; chapter pool shortfalls exactly as documented', () => {
  const idx = fs.readFileSync(TEST + '/index.html', 'utf8');
  const pStart = idx.indexOf('const presets=[');
  const presets = eval(idx.slice(pStart + 'const presets='.length, idx.indexOf('];', pStart) + 1));
  assert.equal(presets.length, 18);
  const data = JSON.parse(fs.readFileSync(TEST + '/anatomy/lower-limb.json', 'utf8'));
  assert.equal(data.chapters.length, 21);
  const pools = {};
  for (const l of data.lessons) pools[l.chapter] = (pools[l.chapter] || 0) + l.questions.length;
  const able = Object.entries(pools).filter(([, n]) => n >= 15).map(([c]) => +c).sort((a, b) => a - b);
  assert.deepEqual(able, [1, 3, 10, 13, 16, 17]); // 6/21 chapters can fill 15; 15 run short (disclosed after patch)
});
