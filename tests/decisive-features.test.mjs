import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const D = require('../apex-decisive.js');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const cit = (n) => ({ id: 's:p' + n, sourceId: 's', title: 'Source', label: 'Source p.' + n, locator: { type: 'page', page: n } });
const chunks = [
  { text: 'The heart is composed of myocardium and pumps blood to tissues. Increased preload leads to increased stroke volume because fibers stretch. Therefore output rises within limits.', citation: cit(1) },
  { text: 'The left ventricle wall is thicker whereas the right ventricle faces lower pressure. This structure supports systemic function and transports blood at higher pressure.', citation: cit(2) },
  { text: 'A stimulus stimulates receptors and inhibits opposing pathways. Then the signal decreases when feedback rises.', citation: cit(3) },
];

test('1 today session inside hub: due+retest+new, progress, safe finish', () => {
  const now = Date.now();
  const s = D.buildTodaySession({ minutes: 30, now,
    cards: [{ id: 'c1', state: 'review', due: now - 1, fields: { front: 'Due' }, citation: cit(1) },
            { id: 'c2', state: 'new', due: now, fields: { front: 'New' } }],
    weakTopics: [{ id: 't1', name: 'Heart', learningLoop: { learningId: 'l1', retest: true, evidence: { attempts: 6 }, diagnosis: 'comprehension' } }] });
  assert.deepEqual(s.items.map(x => x.kind), ['fsrs-due', 'weakness-retest', 'new']);
  assert.equal(s.items[1].requiresApproval, true); assert.equal(s.items[1].autoExecute, false);
  const p = D.completeSessionItem(s, s.items[0].id, {});
  assert.equal(D.buildTodaySession({ minutes: 30, now, cards: [{ id: 'c1', state: 'review', due: now - 1, fields: { front: 'Due' } }], progress: p }).completed, 1);
});

test('2 error notebook: high-confidence first, calibration, undo', () => {
  const a = D.recordError({ refId: 'q1', title: 'A', cause: 'misread', confidence: 95, correct: false, citation: cit(1) });
  const b = D.recordError({ refId: 'q2', title: 'B', cause: 'knowledge-gap', confidence: 40, correct: false });
  assert.equal(D.rankErrors([b, a])[0].id, a.id);
  assert.equal(D.calibration([a, b]).highConfidenceErrors, 1);
  assert.equal(D.undoError([a, b], a.id).length, 1);
  assert.equal(a.medicalApproved, false);
});

test('3 curriculum/system map links source/card/question/anatomy and gaps', () => {
  const map = D.buildCurriculumMap({ subjects: [{ id: 's1', name: 'Cardiovascular heart' }],
    topics: [{ id: 't1', name: 'Heart muscle', subjectId: 's1', docId: 'd1' }],
    cards: [{ id: 'c1', docId: 'd1' }], questions: [{ id: 'q1', subjectId: 's1' }],
    proposals: [{ value: { kind: 'anatomy', citation: { sourceId: 'd1' }, payload: { structureId: 'FJ1' } } }] });
  assert.ok(map.concepts[0].systems.includes('cardiovascular'));
  assert.deepEqual(map.concepts[0].anatomyStructureIds, ['FJ1']);
  assert.equal(map.gaps.length, 0); assert.equal(map.concepts[0].medicalApproved, false);
});

test('4 mechanism lab cited steps, hide/order, no simulation claim', () => {
  const lab = D.mechanismLab(chunks);
  assert.equal(lab.valid, true); assert.ok(lab.steps.every(s => s.citation));
  assert.match(lab.disclaimer, /ليست محاكاة/);
  assert.equal(D.checkMechanismOrder(lab, lab.steps.map(s => s.id)).correct, true);
  assert.equal(D.mechanismLab([{ text: 'uncited causal claim leads to harm.' }]).valid, false);
});

test('5 integration lab cited fields or explicit missing, unreviewed', () => {
  const lab = D.integrationLab(chunks);
  assert.ok(lab.fields.some(f => f.citation));
  assert.ok(lab.fields.every(f => f.citation || f.status === 'missing-from-source'));
  assert.equal(lab.medicalApproved, false); assert.match(lab.disclaimer, /غير مراجع طبيًا/);
});

test('6 data lab units/trend/overclaim bounds', () => {
  const r = D.dataLab({ text: '120 130 125 mmHg', claim: 'هذا يثبت دائمًا السببية', citation: cit(1) });
  assert.equal(r.unit, 'mmHg'); assert.equal(r.trend, 'increasing'); assert.equal(r.overclaim, true);
  assert.match(D.dataLab({ text: '1 2' }).conclusionLimit, /أقل من 3/);
});

test('7 spotter BodyParts3D only, hidden name, FSRS grade', () => {
  const plan = D.spotterPlan([{ id: 'heart', labelAr: 'قلب', labelEn: 'Heart' }], {});
  assert.equal(plan.items[0].source, 'BodyParts3D'); assert.equal(plan.items[0].nameHiddenUntilReveal, true);
  assert.equal(plan.aiAnatomyAllowed, false); assert.equal(plan.uploadAllowed, false);
  const s = D.gradeSpotter({}, 'heart', 'good', 1000);
  assert.ok(s.heart.due > 1000); assert.equal(s.heart.reps, 1);
});

test('8 staged case rubric and inference limits', () => {
  const c = D.caseTrainer({ chunks, questions: [{ id: 'q1' }] });
  assert.equal(c.stages.length, 3); assert.ok(c.rubric.some(x => /لم يدّع/.test(x)));
  assert.match(c.disclaimer, /ليس تشخيصًا/); assert.equal(c.medicalApproved, false);
});

test('9 interleaved exam coverage, resume state, error report', () => {
  const questions = [];
  for (const topic of ['anatomy', 'physio', 'biochem']) for (let i = 0; i < 4; i++)
    questions.push({ id: topic + i, text: topic + ' ' + i, topicId: topic, options: ['a', 'b'], correct: 0, citation: cit(1) });
  const exam = D.interleavedExam({ questions, minutes: 30, seed: 'x', progress: { answers: { anatomy0: 1 }, current: 2 } });
  assert.equal(exam.topics.length, 3); assert.ok(exam.coverage.every(c => c.selected > 0));
  assert.equal(exam.current, 2); assert.match(exam.disclaimer, /لا تنبؤ/);
  const rep = D.examReport(exam); assert.equal(rep.errors.length, 1);
});

test('10 trust audit evidence states, storage honesty, export reminder', () => {
  const a = D.trustAudit({ records: [{ citation: cit(1) }, {}, { citation: cit(2), medicalApproved: true }],
    storage: { persisted: false, usage: 10, quota: 100 }, lastExportAt: 0, now: Date.now() });
  assert.equal(a.cited, 2); assert.equal(a.uncited, 1); assert.equal(a.humanReviewed, 1);
  assert.match(a.storage.honestLabel, /غير مضمون/); assert.equal(a.exportReminder, true);
  assert.equal(a.medicalApprovedByDefault, false);
});

test('integration: deepening mounts inside existing units, no new nav, v5.154 cache', () => {
  for (const id of ['decisive-today', 'decisive-brain', 'decisive-labs', 'decisive-spotter', 'decisive-exams', 'decisive-trust'])
    assert.ok(index.includes(id), id);
  assert.ok(index.includes('apex-decisive.js?v=5.190'));
  assert.ok(sw.includes("apex-27-v5.190") && sw.includes("'./apex-decisive.js'"));
  assert.ok(!index.includes("go('decisive')") && !index.includes('#/decisive'));
});
