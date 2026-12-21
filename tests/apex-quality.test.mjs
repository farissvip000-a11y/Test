import { test } from 'node:test';
import assert from 'node:assert/strict';
import Q from '../apex-quality.js';

const DAY = 86400000;
const goodMcq = { id: 'q1', type: 'mcq', text: 'Which chamber pumps to the body?', options: ['Right atrium', 'Left ventricle', 'Right ventricle'], correct: 1, explanation: 'Left ventricle feeds the aorta.', difficulty: 'easy', topic: 'physiology' };

test('escapeHtml / escapeAttr neutralise markup and quotes', () => {
  assert.equal(Q.escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(Q.escapeHtml("a'b"), 'a&#39;b');
  assert.equal(Q.escapeAttr('x`y"z'), 'x&#96;y&quot;z');
  assert.equal(Q.escapeHtml(null), '');
});

test('safeJsonParse never throws', () => {
  assert.deepEqual(Q.safeJsonParse('{"a":1}'), { a: 1 });
  assert.equal(Q.safeJsonParse('not json', 'fb'), 'fb');
  assert.equal(Q.safeJsonParse('', null), null);
  assert.deepEqual(Q.safeJsonParse({ b: 2 }), { b: 2 });
});

test('validateExamQuestion accepts a well-formed MCQ', () => {
  const r = Q.validateExamQuestion(goodMcq);
  assert.equal(r.valid, true, JSON.stringify(r.errors));
});

test('validateExamQuestion rejects structural defects with codes', () => {
  const codes = (q, o) => Q.validateExamQuestion(q, o).errors.map((e) => e.code);
  assert.ok(codes({ ...goodMcq, options: ['only'] }).includes('too_few_options'));
  assert.ok(codes({ ...goodMcq, correct: 9 }).includes('answer_index_out_of_range'));
  assert.ok(codes({ ...goodMcq, correct: [0, 1] }).includes('not_single_answer'));
  assert.ok(codes({ ...goodMcq, options: ['a', 'A', 'b'] }).includes('duplicate_option'));
  assert.ok(codes({ ...goodMcq, explanation: '' }).includes('missing_explanation'));
  assert.ok(codes({ ...goodMcq, difficulty: 'extreme' }).includes('missing_difficulty'));
  assert.ok(codes({ ...goodMcq, topic: '', subjectId: '' }).includes('missing_topic'));
  assert.ok(codes({ type: 'tf', text: 'The sky is blue.', explanation: 'e', difficulty: 'easy', topic: 'x' }).includes('missing_tf_answer'));
  assert.ok(codes({ type: 'short', text: 'Name it?', answers: [], explanation: 'e', difficulty: 'easy', topic: 'x' }).includes('missing_answers'));
  assert.ok(codes({ type: 'blank', text: 'No blank here.', explanation: 'e', difficulty: 'easy', topic: 'x' }).includes('missing_blank'));
  assert.equal(Q.validateExamQuestion(null).valid, false);
});

test('validateExamQuestion downgrades optional checks to warnings', () => {
  const r = Q.validateExamQuestion({ ...goodMcq, explanation: '' }, { requireExplanation: false });
  assert.equal(r.valid, true);
  assert.ok(r.warnings.some((w) => w.code === 'missing_explanation'));
});

test('repairExamQuestion fixes empty options and defaults, never invents answers', () => {
  const r = Q.repairExamQuestion({ type: 'mcq', text: ' Q? ', options: ['', 'a', 'b'], correct: 2 });
  assert.deepEqual(r.question.options, ['a', 'b']);
  assert.equal(r.question.correct, 1);
  assert.equal(r.question.difficulty, 'medium');
  assert.ok(r.repairs.length >= 2);
  const bad = Q.repairExamQuestion({ type: 'mcq', text: 'Q?', options: ['a', 'b'], correct: 7 });
  assert.equal(Q.validateExamQuestion(bad.question).valid, false);
});

test('validateExamQuestions partitions accepted / repaired / rejected', () => {
  const out = Q.validateExamQuestions([goodMcq, { ...goodMcq, id: 'q2', options: ['', 'a', 'b'], correct: 2 }, { type: 'mcq', text: 'x?', options: ['a'], correct: 0 }]);
  assert.equal(out.accepted.length, 2);
  assert.equal(out.repaired.length, 1);
  assert.equal(out.rejected.length, 1);
  assert.ok(out.rejected[0].errors.length > 0);
});

test('scoreExam is deterministic across answer shapes', () => {
  const qs = [goodMcq, { id: 'q2', type: 'tf', text: 'Femur is longest.', correct: true, explanation: 'e', difficulty: 'easy', topic: 'anatomy' }, { id: 'q3', type: 'blank', text: 'Blood is pumped by the [[heart]].', explanation: 'e', difficulty: 'easy', topic: 'physiology' }, { id: 'q4', type: 'short', text: 'Largest organ?', answers: ['skin'], explanation: 'e', difficulty: 'easy', topic: 'anatomy' }];
  const byId = Q.scoreExam(qs, { q1: 1, q2: true, q3: ['Heart'], q4: ' Skin ' });
  const byArr = Q.scoreExam(qs, [1, true, ['Heart'], 'skin']);
  assert.equal(byId.score, 4);
  assert.equal(byId.percent, 100);
  assert.deepEqual(byArr.detail.map((d) => d.points), byId.detail.map((d) => d.points));
  const partial = Q.scoreExam(qs, { q1: 0, q2: false, q3: ['lung'], q4: 'liver' });
  assert.equal(partial.score, 0);
  assert.equal(Q.scoreExam(qs, { q1: 1 }).score, 1);
});

test('itemAnalysis withholds p-values and discrimination on thin data (PART 7: >=10 attempts)', () => {
  const mk = (correctIds) => ({ detail: ['a', 'b', 'c'].map((id) => ({ qid: id, correct: correctIds.includes(id), points: correctIds.includes(id) ? 1 : 0, topic: id === 'c' ? 'hard-topic' : 'easy-topic' })) });
  const few = Q.itemAnalysis([mk(['a', 'b']), mk(['a'])]);
  const a = few.items.find((i) => i.qid === 'a');
  assert.equal(a.pValue, null); // v5.255: p-values publish only at >=10 attempts
  assert.equal(a.correctCount, 2); // raw counts stay visible
  assert.equal(a.discrimination, null);
  assert.equal(a.reason, 'insufficient_data');
  assert.equal(few.hardest.length, 0);
  assert.equal(few.weakTopics[0].topic, 'hard-topic');
  assert.equal(few.weakTopics[0].sufficient, false);
});

test('itemAnalysis discriminates when data suffices', () => {
  const attempts = [];
  for (let i = 0; i < 40; i++) {
    const strong = i < 20;
    // v5.255: rest-score items correlate with strength so the CORRECTED
    // point-biserial (item vs rest-of-test) is meaningful; the old 3-item
    // fixture only passed via part-whole inflation.
    attempts.push({ detail: [
      { qid: 'easy', correct: true, points: 1, topic: 't1' },
      { qid: 'disc', correct: strong, points: strong ? 1 : 0, topic: 't1' },
      { qid: 's1', correct: strong, points: strong ? 1 : 0, topic: 't1' },
      { qid: 's2', correct: strong || i % 4 === 0, points: strong || i % 4 === 0 ? 1 : 0, topic: 't1' },
      { qid: 'noise', correct: i % 2 === 0, points: i % 2 === 0 ? 1 : 0, topic: 't2' }
    ] });
  }
  const r = Q.itemAnalysis(attempts);
  const disc = r.items.find((i) => i.qid === 'disc');
  assert.equal(disc.pValue, 0.5);
  assert.ok(disc.discrimination > 0.8, 'D=' + disc.discrimination);
  assert.ok(disc.pointBiserial > 0.5, 'corrected PB=' + disc.pointBiserial);
  assert.equal(r.hardest[0].qid, 'disc');
});

test('fsrsSchedule is monotonic in grade and grows stability on success', () => {
  const now = Date.UTC(2026, 0, 15, 12, 0, 0);
  const card = { state: 'review', interval: 10, ease: 2500, reps: 5, lapses: 0, due: now, lastReview: now - 10 * DAY };
  const dues = [1, 2, 3, 4].map((g) => Q.fsrsSchedule(card, g, now).due);
  assert.ok(dues[0] < dues[1] && dues[1] < dues[2] && dues[2] < dues[3], dues.join(','));
  const good = Q.fsrsSchedule(card, 3, now);
  assert.ok(good.fsrs.stability > 10);
  assert.equal(good.state, 'review');
  const again = Q.fsrsSchedule(card, 1, now);
  assert.equal(again.state, 'relearning');
  assert.equal(again.lapses, 1);
  assert.ok(again.fsrs.stability < 10);
  assert.equal(card.reps, 5, 'input not mutated');
});

test('fsrsSchedule handles new cards and string grades', () => {
  const now = Date.UTC(2026, 5, 1, 8, 0, 0);
  const fresh = { state: 'new', interval: 0, ease: 2500, reps: 0, lapses: 0, due: now };
  const dues = ['again', 'hard', 'good', 'easy'].map((g) => Q.fsrsSchedule(fresh, g, now).due);
  assert.ok(dues[0] < dues[1] && dues[1] < dues[2] && dues[2] < dues[3]);
  assert.equal(Q.fsrsSchedule(fresh, 'again', now).state, 'learning');
  assert.throws(() => Q.fsrsSchedule(fresh, 9, now));
});

test('fsrsSchedule is timezone-stable (absolute ms arithmetic)', () => {
  const now = Date.UTC(2026, 0, 15, 23, 30, 0);
  const card = { state: 'review', interval: 7, ease: 2400, reps: 3, lapses: 0, due: now, lastReview: now - 7 * DAY };
  const a = Q.fsrsSchedule(card, 3, now);
  // Same instant expressed via a different local offset must give the same due.
  const sameInstant = new Date(now).getTime();
  const b = Q.fsrsSchedule(card, 3, sameInstant);
  assert.equal(a.due, b.due);
  assert.ok(Number.isInteger(a.due) && a.due > now);
  // Repeated Good reviews keep extending the interval.
  let c = a; const ivals = [c.interval];
  for (let i = 0; i < 4; i++) { c = Q.fsrsSchedule(c, 3, c.due); ivals.push(c.interval); }
  for (let i = 1; i < ivals.length; i++) assert.ok(ivals[i] > ivals[i - 1], ivals.join(','));
});

test('migrateCardToFsrs is lossless and idempotent', () => {
  const legacy = { id: 'c1', state: 'review', interval: 21, ease: 2300, reps: 9, lapses: 2, due: 123, fields: { front: 'F', back: 'B' }, tags: ['x'] };
  const m = Q.migrateCardToFsrs(legacy, 999);
  assert.equal(m.fields.front, 'F');
  assert.deepEqual(m.tags, ['x']);
  assert.equal(m.fsrs.stability, 21);
  assert.equal(m.fsrs.difficulty, Q.migrateCardToFsrs(legacy, 999).fsrs.difficulty);
  assert.deepEqual(Q.migrateCardToFsrs(m, 1000).fsrs, m.fsrs);
  assert.equal(legacy.fsrs, undefined, 'input not mutated');
});

test('plannerConflicts finds overlaps, ignores back-to-back and done', () => {
  const ev = [
    { id: '1', title: 'Anatomy', date: '2026-01-15', start: '09:00', end: '10:30' },
    { id: '2', title: 'Physio', date: '2026-01-15', start: '10:00', end: '11:00' },
    { id: '3', title: 'Break', date: '2026-01-15', start: '11:00', end: '11:30' },
    { id: '4', title: 'Done thing', date: '2026-01-15', start: '09:30', end: '10:00', done: true },
    { id: '5', title: 'Other day', date: '2026-01-16', start: '09:15', end: '09:45' },
    { id: '6', title: 'No time', date: '2026-01-15' }
  ];
  const c = Q.plannerConflicts(ev);
  assert.equal(c.length, 1);
  assert.equal(c[0].overlapMinutes, 30);
  assert.equal(c[0].overlapStart, '10:00');
  assert.equal(Q.plannerConflicts(ev, { includeDone: true }).length, 2); // done task overlaps Anatomy; it only touches Physio back-to-back
  assert.equal(Q.plannerConflicts([{ id: 'x', date: '2026-01-15', start: '09:00', duration: 60 }, { id: 'y', date: '2026-01-15', start: '09:30', end: '10:30' }]).length, 1);
});

test('carryOverTasks reschedules overdue work with priority, skips done/recurring', () => {
  const tasks = [
    { id: 'a', title: 'Old med', date: '2026-01-10', priority: 'med', done: false },
    { id: 'b', title: 'Done', date: '2026-01-10', priority: 'high', done: true },
    { id: 'c', title: 'Daily', date: '2026-01-10', priority: 'high', repeat: 'daily', done: false },
    { id: 'd', title: 'Today', date: '2026-01-15', priority: 'low', done: false },
    { id: 'e', title: 'Yesterday low', date: '2026-01-14', priority: 'low', done: false }
  ];
  const out = Q.carryOverTasks(tasks, '2026-01-15');
  assert.equal(out.length, 2);
  assert.equal(out[0].id, 'a');
  assert.equal(out[0].date, '2026-01-15');
  assert.equal(out[0].carriedFrom, '2026-01-10');
  assert.equal(out[0].priority, 'high', 'bumped after 5 days overdue');
  assert.equal(out[0].carryCount, 1);
  assert.equal(tasks[0].date, '2026-01-10', 'input not mutated');
});

test('redactSecrets removes known keys and secret shapes', () => {
  const key = 'AIzaSyDUMMYKEYVALUE1234567890abcd';
  const text = `failed with key ${key} Bearer abcdefghijklmnopqrstuvwx url https://x.test/?key=${key}&a=1 {"apiKey":"${key}"}`;
  const out = Q.redactSecrets(text, [key]);
  assert.ok(!out.includes(key));
  assert.ok(!out.includes('abcdefghijklmnopqrstuvwx'));
  assert.ok(out.includes('[REDACTED]'));
  assert.equal(Q.redactSecrets('plain study text', []), 'plain study text');
  const deep = Q.redactDeep({ note: 'hi ' + key, apiKey: key, nested: { token: 'x', keep: 1 } }, [key]);
  assert.equal(deep.apiKey, undefined);
  assert.equal(deep.nested.token, undefined);
  assert.equal(deep.nested.keep, 1);
  assert.ok(!deep.note.includes(key));
});

test('migrateKv applies versioned steps purely and rejects gaps', () => {
  const mig = { 0: (v) => ({ ...v, b: 2 }), 1: (v) => ({ ...v, c: 3 }) };
  const r = Q.migrateKv({ version: 0, values: { a: 1 } }, mig, 2);
  assert.deepEqual(r.data, { version: 2, values: { a: 1, b: 2, c: 3 } });
  assert.deepEqual(r.applied, [0, 1]);
  assert.throws(() => Q.migrateKv({ version: 0, values: {} }, { 1: (v) => v }, 2), /missing migration/);
});

test('migrateApexStores adds topic, FSRS and carryCount without losing data', () => {
  const stores = {
    questions: [{ id: 'q1', type: 'mcq', text: 'T?', subjectId: 's1' }],
    cards: [{ id: 'c1', state: 'review', interval: 5, ease: 2500, reps: 2, fields: { front: 'F' } }],
    tasks: [{ id: 't1', title: 'Read', date: '2026-01-01' }]
  };
  const out = Q.migrateApexStores(stores, 1);
  assert.equal(out.questions[0].topic, 's1');
  assert.equal(out.cards[0].fsrs.stability, 5);
  assert.equal(out.cards[0].fields.front, 'F');
  assert.equal(out.tasks[0].carryCount, 0);
  assert.equal(stores.cards[0].fsrs, undefined);
});

test('built-in sample questions are all valid', () => {
  assert.ok(Q.SAMPLE_QUESTIONS.length >= 10);
  for (const q of Q.SAMPLE_QUESTIONS) {
    const r = Q.validateExamQuestion(q);
    assert.equal(r.valid, true, q.id + ': ' + JSON.stringify(r.errors));
  }
});
