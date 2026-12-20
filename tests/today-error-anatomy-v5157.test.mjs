// APEX v5.162: one-button today session (due FSRS + exam-weakness retest,
// offline), one-tap error notebook (cause معرفة/فهم/تسرع/تفسير + confidence
// grade, error -> referenced card), BodyParts3D tap card (name + ar/en
// explanation only after tap). Inside existing units, no new navigation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const D = require('../apex-decisive.js');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const decisive = readFileSync(new URL('../apex-decisive.js', import.meta.url), 'utf8');
const now = 1_800_000_000_000;
const cit = { id: 's:p7', sourceId: 's', title: 'Snell', label: 'Snell p.7', locator: { type: 'page', page: 7 } };
const attempts = [
  { ts: now - 2000, title: 'Anatomy 1', subjectId: 'anat',
    detail: [{ qid: 'q1', answer: 1, correct: false }, { qid: 'q2', answer: 0, correct: true },
             { qid: 'q3', answer: null, correct: false }],
    snapshot: [{ id: 'q1', text: 'Which nerve?', options: ['Axillary', 'Radial'], correct: 0,
                 explanation: 'Axillary nerve.', citation: cit, docId: 'd1', page: 7 }] },
  { ts: now - 1000, title: 'Anatomy 2', subjectId: 'anat',
    detail: [{ qid: 'q1', answer: 1, correct: false }, { qid: 'q4', answer: 2, correct: false }],
    snapshot: [{ id: 'q4', text: 'Which muscle?', options: ['A', 'B', 'C'], correct: 1 }] },
];

test('1a exam weakness: misses ranked, proven only at >=2, unanswered excluded', () => {
  const w = D.examWeakness(attempts, []);
  assert.equal(w.offline, true); assert.equal(w.provenCount, 1);
  assert.deepEqual(w.items.map(x => x.qid), ['q1', 'q4']); // q2 correct, q3 unanswered
  assert.equal(w.items[0].misses, 2); assert.equal(w.items[0].provenWeak, true);
  assert.equal(w.items[1].provenWeak, false); // one miss is not proven weakness
  assert.equal(w.items[0].question.citation.label, 'Snell p.7'); // snapshot fallback keeps reference
  assert.equal(D.examWeakness([], []).total, 0);
});

test('1b one-button today session: due FSRS + exam retest, buried excluded, offline', () => {
  const s = D.todaySessionPlan({
    cards: [{ id: 'c1', state: 'review', due: now - 1, fields: { front: 'Due' }, citation: cit },
            { id: 'c2', state: 'review', due: now - 1, buriedUntil: now + 99999, fields: { front: 'Buried' } },
            { id: 'c3', state: 'review', due: now - 1, suspended: true, fields: { front: 'Suspended' } },
            { id: 'c4', state: 'new', due: now, fields: { front: 'New' } }],
    attempts, questions: [],
  }, {}, { minutes: 30, now });
  assert.equal(s.oneButton, true); assert.equal(s.offline, true); assert.equal(s.localOnly, true);
  assert.deepEqual(s.counts, { due: 1, examRetest: 2, weaknessRetest: 0, fresh: 1 });
  assert.deepEqual(s.items.map(x => x.kind), ['fsrs-due', 'exam-retest', 'exam-retest', 'new']);
  const retest = s.items[1];
  assert.equal(retest.offline, true); assert.equal(retest.provenWeak, true);
  assert.equal(retest.question.options[retest.question.correct], 'Axillary'); // answerable offline inline
  const p = D.completeSessionItem(s, retest.id, {});
  assert.equal(D.todaySessionPlan({ cards: [], attempts, questions: [] },
    { todayProgress: p }, { minutes: 30, now }).completed, 1);
  assert.match(D.todaySessionPlan({ cards: [], attempts: [], questions: [] }, {}, { now }).emptyReason, /لا بطاقات/);
});

test('2a error notebook: one-tap Arabic causes + confidence grades, legacy mapped', () => {
  assert.deepEqual(D.ERROR_CAUSES.map(c => D.ERROR_CAUSE_AR[c]), ['معرفة', 'فهم', 'تسرع', 'تفسير']);
  for (const [ar, code] of [['معرفة', 'knowledge'], ['فهم', 'understanding'], ['تسرع', 'rush'], ['تفسير', 'interpretation']]) {
    const e = D.recordError({ refId: 'q1', title: 'T', cause: ar, confidenceGrade: 'عالية' });
    assert.equal(e.cause, code); assert.equal(e.causeAr, ar);
    assert.equal(e.confidence, 90); assert.equal(e.confidenceGrade, 'high');
    assert.equal(e.priority, 'high-confidence-error');
  }
  assert.equal(D.recordError({ refId: 'q', cause: 'misread', confidence: 40 }).cause, 'interpretation');
  assert.equal(D.recordError({ refId: 'q', cause: 'knowledge-gap', confidenceGrade: 'low' }).confidence, 30);
  assert.equal(D.recordError({ refId: 'q', cause: 'bogus' }).cause, 'knowledge');
  const list = [D.recordError({ refId: 'q1', title: 'T', cause: 'معرفة', confidenceGrade: 'low', at: 1 })];
  const next = D.classifyError(list, list[0].id, 'تفسير', 'mid');
  assert.equal(next[0].cause, 'interpretation'); assert.equal(next[0].confidence, 60);
  assert.equal(list[0].cause, 'knowledge'); // immutable
});

test('2b error -> referenced FSRS card: shape, reference, dedupe, escaping', () => {
  const q = D.examWeakness(attempts, []).items[0].question;
  const e = D.recordError({ refId: 'q1', title: q.text, cause: 'فهم', confidenceGrade: 'high',
    examTitle: 'Anatomy 2', citation: cit, docId: 'd1', page: 7 });
  const card = D.errorToCard(e, q, { deckId: 'deck-errors-x', now });
  assert.equal(card.type, 'basic'); assert.equal(card.state, 'new'); assert.equal(card.due, now);
  assert.equal(card.fields.front, 'Which nerve?');
  assert.match(card.fields.back, /Axillary/); assert.match(card.fields.back, /Axillary nerve\./);
  assert.match(card.fields.extra, /دفتر الأخطاء/); assert.match(card.fields.extra, /سبب: فهم/);
  assert.match(card.fields.extra, /ثقة: عالية \(90%\)/); assert.match(card.fields.extra, /Snell p\.7/);
  assert.equal(card.questionId, 'q1'); assert.equal(card.errorId, e.id);
  assert.equal(card.sourceKind, 'exam-error'); assert.equal(card.docId, 'd1'); assert.equal(card.page, 7);
  assert.ok(card.tags.includes('error-notebook'));
  assert.equal(card.medicalApproved, false); assert.equal(card.reviewState, 'unreviewed');
  assert.equal(D.errorToCard(e, q, { now }).dedupeKey, card.dedupeKey); // deterministic: no double card
  const evil = D.errorToCard(e, { id: 'q9', text: '<script>alert(1)</script>', options: ['<b>x</b>'], correct: 0 }, { now });
  assert.doesNotMatch(evil.fields.front, /<script>/); assert.equal(evil.fields.front, 'alert(1)'); // tags stripped, then escaped
  assert.equal(D.correctAnswerText({ type: 'tf', correct: true }), 'صح');
});

test('3 anatomy tap card: name + ar/en explanation from structured data only', () => {
  const t = D.anatomyTouchCard({ ar: 'العضلة فوق الشوكة', en: 'Supraspinatus', type: 'عضلة',
    system: 'muscles', side: 'right', parent: { ar: 'الكفة المدورة', en: 'rotator cuff' },
    classes: [{ ar: 'عضلة', en: 'muscle' }], fma: 'FMA38512', review: 'verified_dictionary' });
  assert.equal(t.valid, true); assert.equal(t.reveal, 'after-tap-only');
  assert.match(t.explainAr, /العضلة فوق الشوكة/); assert.match(t.explainAr, /جزء من الكفة المدورة/);
  assert.match(t.explainAr, /الجهاز العضلي/);
  assert.match(t.explainEn, /Supraspinatus/); assert.match(t.explainEn, /part of the rotator cuff/);
  assert.match(t.explainEn, /muscular system/);
  assert.match(t.noteAr, /ليس شرح وظيفة/); assert.match(t.attribution, /BodyParts3D © DBCLS · CC BY 4\.0/);
  assert.equal(t.medicalApproved, false);
  const bare = D.anatomyTouchCard({ ar: 'عظم', en: 'Bone' });
  assert.equal(bare.valid, true); assert.doesNotMatch(bare.explainAr, /جزء من/); // nothing invented
  assert.equal(D.anatomyTouchCard({}).valid, false);
});

test('wiring: one start button, one-tap classify + convert, tap-only card, v5.162', () => {
  assert.equal(D.VERSION, '5.202');
  assert.ok(index.includes('apex-decisive.js?v=5.202'));
  assert.ok(sw.includes('apex-27-v5.202') && sw.includes("'./apex-decisive.js'"));
  assert.ok(decisive.includes('▶ ابدأ جلسة اليوم'));
  assert.ok(decisive.includes('حوّل لبطاقة بمرجع'));
  assert.ok(decisive.includes('صنّف بنقرة سبب + نقرة ثقة'));
  assert.doesNotMatch(decisive, /\bfetch\s*\(/); // session/notebook never hit the network
  // explanation rendered inside showCard (after tap) and labels default off
  const showCard = index.slice(index.indexOf('function showCard()'), index.indexOf('function drawList()'));
  assert.ok(showCard.includes('anatomyTouchCard(p)'));
  assert.ok(showCard.includes('touch.explainAr') && showCard.includes('touch.explainEn'));
  assert.ok(index.includes('let labelsOn = false'));
  assert.ok(!index.includes("go('decisive')") && !index.includes('#/decisive')); // no new navigation
});
