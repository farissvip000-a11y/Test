import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '../apex-real100-b06.js'), 'utf8');
// Load exactly as a browser would (IIFE attaching to the global), in Node.
vm.runInThisContext(src, { filename: '../apex-real100-b06.js' });
const B = globalThis.APEX100B06;

const DAY = 86400000;
const T0 = Date.UTC(2027, 0, 2, 8, 0, 0);

test('exposes updates 76-90, each backed by a real function', () => {
  assert.equal(B.updates.length, 15);
  assert.deepEqual(B.updates.map((u) => u.n), [76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90]);
  for (const u of B.updates) assert.equal(typeof B[u.fn], 'function', `${u.n} ${u.fn}`);
});

test('76 scheduleCard: SM-2 growth, lapse relearn, ease clamp, immutability', () => {
  let card = { id: 'c1' };
  card = B.scheduleCard(card, 4, T0);
  assert.equal(card.reps, 1); assert.equal(card.intervalDays, 1);
  assert.equal(card.dueAt, T0 + DAY);
  card = B.scheduleCard(card, 4, T0 + DAY);
  assert.equal(card.reps, 2); assert.equal(card.intervalDays, 6);
  card = B.scheduleCard(card, 5, T0 + 7 * DAY);
  assert.equal(card.reps, 3);
  assert.ok(card.intervalDays >= 15, `interval grew: ${card.intervalDays}`); // 6 * ease(~2.6)
  assert.equal(card.state, 'review');

  const lapsed = B.scheduleCard(card, 1, T0 + 30 * DAY);
  assert.equal(lapsed.reps, 0); assert.equal(lapsed.lapses, 1);
  assert.equal(lapsed.state, 'relearning');
  assert.equal(lapsed.dueAt, T0 + 30 * DAY + 10 * 60000);
  assert.ok(lapsed.ease < card.ease);

  // Ease floor/ceiling hold under repeated extremes.
  let hard = { id: 'h', ease: 1.35, reps: 5, intervalDays: 30 };
  for (let i = 0; i < 10; i++) hard = B.scheduleCard(hard, 0, T0 + i * DAY);
  assert.equal(hard.ease, 1.3);
  let easy = { id: 'e', ease: 2.75, reps: 5, intervalDays: 30 };
  for (let i = 0; i < 10; i++) easy = B.scheduleCard(easy, 5, T0 + i * DAY);
  assert.equal(easy.ease, 2.8);
  assert.equal(easy.state, 'mature');

  const original = { id: 'x', reps: 2, intervalDays: 6, ease: 2.5 };
  B.scheduleCard(original, 4, T0);
  assert.equal(original.reps, 2, 'input card not mutated');
  assert.throws(() => B.scheduleCard({}, 6, T0), RangeError);
  assert.throws(() => B.scheduleCard({}, 2.5, T0), RangeError);
});

test('77 buildDueQueue: overdue first, new cap, suspended/future excluded', () => {
  const cards = [
    { id: 'future', dueAt: T0 + DAY, reps: 3 },
    { id: 'due-recent', dueAt: T0 - DAY, reps: 3, ease: 2.5 },
    { id: 'due-old-hard', dueAt: T0 - 5 * DAY, reps: 3, ease: 1.4 },
    { id: 'due-old-easy', dueAt: T0 - 5 * DAY, reps: 3, ease: 2.6 },
    { id: 'suspended', dueAt: T0 - 9 * DAY, reps: 3, suspended: true },
    { id: 'new1' }, { id: 'new2' }, { id: 'new3' },
  ];
  const q = B.buildDueQueue(cards, T0, { newLimit: 2 });
  assert.deepEqual(q.items.map((c) => c.id), ['due-old-hard', 'due-old-easy', 'due-recent', 'new1', 'new2']);
  assert.equal(q.dueCount, 3); assert.equal(q.newCount, 2); assert.equal(q.newAvailable, 3);
  const capped = B.buildDueQueue(cards, T0, { newLimit: 2, limit: 2 });
  assert.equal(capped.items.length, 2); assert.equal(capped.truncated, true);
});

test('78 makeCloze: whole-word, case-insensitive, Arabic, multi-term', () => {
  const r = B.makeCloze('The Brachial plexus gives branches; the brachial artery runs nearby.', 'brachial');
  assert.equal(r.count, 2);
  assert.deepEqual(r.answers, ['Brachial', 'brachial']);
  assert.equal(r.front, 'The ____ plexus gives branches; the ____ artery runs nearby.');

  // Substring inside another word must not be hidden.
  assert.equal(B.makeCloze('brachialis muscle', 'brachial').found, false);

  const ar = B.makeCloze('العصب الإبطي يمر حول عنق عظمة العضد', 'الإبطي');
  assert.equal(ar.count, 1);
  assert.equal(ar.front, 'العصب ____ يمر حول عنق عظمة العضد');

  const multi = B.makeCloze('The radial nerve and ulnar nerve supply the hand.', ['ulnar nerve', 'radial nerve']);
  assert.equal(multi.count, 2);
  assert.equal(multi.front, 'The ____ and ____ supply the hand.');
  assert.throws(() => B.makeCloze('', 'x'), TypeError);
});

test('79 checkAnswer: Arabic normalization, punctuation, typo = close not correct', () => {
  assert.equal(B.checkAnswer('  Brachial Plexus. ', 'brachial plexus').correct, true);
  assert.equal(B.checkAnswer('العَضَلَةُ ذات الرأسين', 'العضلة ذات الراسين').correct, true);
  assert.equal(B.checkAnswer('الإبطي', 'الابطي').correct, true);
  const typo = B.checkAnswer('brachial plexis', 'brachial plexus');
  assert.equal(typo.correct, false); assert.equal(typo.close, true); assert.equal(typo.distance, 1);
  const wrong = B.checkAnswer('femoral nerve', 'brachial plexus');
  assert.equal(wrong.correct, false); assert.equal(wrong.close, false);
  assert.ok(wrong.score < typo.score);
  assert.equal(B.checkAnswer('', 'humerus').correct, false);
});

test('80 exam session: answer/flag/save/resume/finish round-trip', () => {
  let s = B.createExamSession({ id: 'msk1', questionIds: ['q1', 'q2', 'q3', 'q4'], durationSec: 600, now: T0 });
  s = B.answerExamQuestion(s, 'q1', 'A', T0 + 1000);
  s = B.answerExamQuestion(s, 'q3', 'C', T0 + 2000);
  s = B.toggleExamFlag(s, 'q2');
  assert.equal(s.currentIndex, 2);

  const saved = B.serializeExam(s);
  const restored = B.deserializeExam(saved);
  const resume = B.resumeExam(restored, T0 + 60000);
  assert.equal(resume.answeredCount, 2);
  assert.equal(resume.unansweredCount, 2);
  assert.equal(resume.resumeIndex, 1, 'resumes at first unanswered (q2)');
  assert.equal(resume.flaggedCount, 1);
  assert.equal(resume.progress, 0.5);
  assert.equal(resume.remainingSec, 540);
  assert.equal(resume.expired, false);

  // Clearing an answer and stale-data cleanup on load.
  const cleared = B.answerExamQuestion(restored, 'q1', null, T0 + 3000);
  assert.equal('q1' in cleared.answers, false);
  const dirty = JSON.parse(saved); dirty.answers.ghost = 'Z'; dirty.flagged.push('ghost');
  const cleaned = B.deserializeExam(JSON.stringify(dirty));
  assert.equal('ghost' in cleaned.answers, false);
  assert.deepEqual(cleaned.flagged, ['q2']);

  const done = B.finishExam(restored, { q1: 'A', q2: 'B', q3: 'D', q4: 'A' }, T0 + 120000);
  assert.equal(done.correct, 1); assert.equal(done.total, 4);
  assert.equal(done.unanswered, 2); assert.equal(done.percent, 25);
  assert.equal(done.session.status, 'finished');
  assert.throws(() => B.answerExamQuestion(done.session, 'q2', 'B', T0), /not active/);
  assert.throws(() => B.createExamSession({ questionIds: ['a', 'a'] }), TypeError);
  assert.equal(B.goToExamQuestion(restored, 99).currentIndex, 3);
});

test('81 examTimer: pause excludes time, warning/critical/expired phases', () => {
  let s = B.createExamSession({ questionIds: ['q1'], durationSec: 600, now: T0 });
  assert.equal(B.examTimer(s, T0 + 100000).remainingSec, 500);
  assert.equal(B.examTimer(s, T0 + 100000).phase, 'ok');
  assert.equal(B.examTimer(s, T0 + 400000).phase, 'warning'); // 200s left
  assert.equal(B.examTimer(s, T0 + 570000).phase, 'critical'); // 30s left
  const expired = B.examTimer(s, T0 + 700000);
  assert.equal(expired.expired, true); assert.equal(expired.remainingSec, 0); assert.equal(expired.phase, 'expired');

  s = B.pauseExam(s, T0 + 100000);
  assert.equal(B.examTimer(s, T0 + 900000).remainingSec, 500, 'paused time does not count');
  assert.equal(B.examTimer(s, T0 + 900000).paused, true);
  s = B.resumeExamTimer(s, T0 + 900000);
  assert.equal(B.examTimer(s, T0 + 1000000).remainingSec, 400);

  const untimed = B.createExamSession({ questionIds: ['q1'], now: T0 });
  const t = B.examTimer(untimed, T0 + 3600000);
  assert.equal(t.timed, false); assert.equal(t.elapsedSec, 3600); assert.equal(t.expired, false);
});

test('82 mistake notebook: dedupe, resolve after 2 correct, reopen, summary', () => {
  let log = [];
  log = B.recordMistake(log, { questionId: 'q1', topic: 'nerves', chosen: 'A', correctAnswer: 'B', now: T0 });
  log = B.recordMistake(log, { questionId: 'q1', topic: 'nerves', chosen: 'C', correctAnswer: 'B', now: T0 + DAY });
  log = B.recordMistake(log, { questionId: 'q2', topic: 'bones', chosen: 'A', correctAnswer: 'D', now: T0 });
  assert.equal(log.length, 2, 'same question not duplicated');
  assert.equal(log[0].count, 2);

  log = B.recordMistakeReview(log, 'q1', true, T0 + 2 * DAY);
  assert.equal(log[0].status, 'open', 'one correct is not enough');
  log = B.recordMistakeReview(log, 'q1', true, T0 + 3 * DAY);
  assert.equal(log[0].status, 'resolved');
  log = B.recordMistakeReview(log, 'q1', false, T0 + 4 * DAY);
  assert.equal(log[0].status, 'open', 'fresh error reopens');
  assert.equal(log[0].count, 3);

  const sum = B.mistakeSummary(log);
  assert.equal(sum.open, 2); assert.equal(sum.resolved, 0); assert.equal(sum.totalErrors, 4);
  assert.equal(sum.topics[0].topic, 'nerves');
});

test('83 analyzeWeakness: Wilson ranking, insufficient data, recommendations', () => {
  const attempts = [];
  for (let i = 0; i < 10; i++) attempts.push({ topic: 'nerves', correct: i < 3 }); // 30%
  for (let i = 0; i < 10; i++) attempts.push({ topic: 'bones', correct: i < 9 });  // 90%
  attempts.push({ topic: 'joints', correct: false }); // too little data
  const r = B.analyzeWeakness(attempts);
  assert.equal(r.weakest.topic, 'nerves');
  assert.equal(r.topics[0].topic, 'nerves');
  assert.equal(r.topics.at(-1).topic, 'joints');
  assert.equal(r.topics.at(-1).insufficientData, true);
  const nerves = r.topics.find((t) => t.topic === 'nerves');
  const bones = r.topics.find((t) => t.topic === 'bones');
  assert.equal(nerves.accuracy, 0.3);
  assert.ok(nerves.wilsonLower < nerves.accuracy, 'lower bound below raw accuracy');
  assert.ok(nerves.recommendedQuestions > bones.recommendedQuestions);
});

test('84 focus timer: phases, long break, catch-up, pause/resume', () => {
  let s = B.createFocusSession({ workMin: 25, breakMin: 5, longBreakMin: 15, cyclesBeforeLong: 2, now: T0 });
  let tick = B.focusTick(s, T0 + 10 * 60000);
  assert.equal(tick.phase, 'work'); assert.equal(tick.remainingSec, 15 * 60);
  assert.equal(tick.progress, 0.4);

  tick = B.focusTick(s, T0 + 26 * 60000);
  assert.equal(tick.phase, 'break'); assert.equal(tick.completedPomodoros, 1);
  assert.equal(tick.totalFocusMin, 25);

  // Catch up across break+work into the long break (2nd pomodoro done at +55m).
  tick = B.focusTick(s, T0 + 56 * 60000);
  assert.equal(tick.phase, 'longBreak');
  assert.equal(tick.completedPomodoros, 2);
  assert.equal(tick.totalFocusMin, 50);
  assert.equal(tick.transitions.length, 3);

  s = B.pauseFocus(s, T0 + 5 * 60000);
  tick = B.focusTick(s, T0 + 500 * 60000);
  assert.equal(tick.phase, 'work'); assert.equal(tick.remainingSec, 20 * 60); assert.equal(tick.paused, true);
  s = B.resumeFocus(s, T0 + 500 * 60000);
  tick = B.focusTick(s, T0 + 519 * 60000);
  assert.equal(tick.phase, 'work'); assert.equal(tick.remainingSec, 60, 'pause shifted the phase end');
  tick = B.focusTick(s, T0 + 520 * 60000);
  assert.equal(tick.phase, 'break', 'exactly at phase end transitions');
});

test('85 allocateStudyPlan: exact sum, weaker/urgent topics get more', () => {
  const r = B.allocateStudyPlan([
    { name: 'nerves', weight: 2, mastery: 0.2, examInDays: 3 },
    { name: 'bones', weight: 1, mastery: 0.9, examInDays: 20 },
    { name: 'muscles', weight: 1, mastery: 0.5 },
  ], 120);
  assert.equal(r.totalMinutes, 120);
  assert.equal(r.plan[0].name, 'nerves');
  assert.ok(r.plan[0].minutes > r.plan.at(-1).minutes);
  for (const p of r.plan) assert.equal(p.minutes % 5, 0);

  const odd = B.allocateStudyPlan([{ name: 'a', mastery: 0 }, { name: 'b', mastery: 0 }], 47);
  assert.equal(odd.totalMinutes, 47, 'non-block total still exact');
  assert.throws(() => B.allocateStudyPlan([], 60), TypeError);
});

test('86 leeches + session stats', () => {
  const leeches = B.detectLeeches([
    { id: 'bad', lapses: 9, ease: 1.3, reps: 4 },
    { id: 'stuck', lapses: 5, ease: 1.3, reps: 6 },
    { id: 'fine', lapses: 1, ease: 2.5, reps: 10 },
    { id: 'off', lapses: 20, suspended: true },
  ]);
  assert.deepEqual(leeches.map((l) => l.id), ['bad', 'stuck']);
  assert.equal(leeches[0].action, 'suspend-and-rewrite');
  assert.equal(leeches[1].action, 'rewrite');

  const stats = B.sessionStats([
    { grade: 1, durationMs: 4000 }, { grade: 3, durationMs: 6000 },
    { grade: 4, durationMs: 5000 }, { grade: 5, durationMs: 3000 }, { grade: 4 },
  ]);
  assert.equal(stats.total, 5);
  assert.deepEqual(stats.counts, { again: 1, hard: 1, good: 2, easy: 1 });
  assert.equal(stats.retention, 0.8);
  assert.equal(stats.avgDurationMs, 4500);
});

test('87 seeded shuffle is reproducible; interleaving breaks topic runs', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const a = B.seededShuffle(items, 42);
  const b = B.seededShuffle(items, 42);
  assert.deepEqual(a, b, 'same seed, same order');
  assert.deepEqual([...a].sort((x, y) => x - y), items, 'permutation, nothing lost');
  assert.notDeepEqual(B.seededShuffle(items, 7), a);
  assert.deepEqual(items, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'input untouched');

  const mixed = B.interleaveByTopic([
    { id: 'n1', topic: 'nerves' }, { id: 'n2', topic: 'nerves' }, { id: 'n3', topic: 'nerves' },
    { id: 'b1', topic: 'bones' }, { id: 'b2', topic: 'bones' },
    { id: 'm1', topic: 'muscles' },
  ]);
  assert.equal(mixed.length, 6);
  for (let i = 1; i < mixed.length; i++) {
    assert.notEqual(mixed[i].topic, mixed[i - 1].topic, `no same-topic run at ${i}`);
  }
  assert.deepEqual(mixed.filter((x) => x.topic === 'nerves').map((x) => x.id), ['n1', 'n2', 'n3'], 'order kept within topic');
});

test('88 layout: phone bottom-bar, tablet/desktop side rail, never floating', () => {
  const phone = B.layoutForViewport({ width: 390, height: 844 });
  assert.equal(phone.mode, 'phone'); assert.equal(phone.navigation, 'bottom-bar');
  assert.equal(phone.columns, 1); assert.equal(phone.orientation, 'portrait');
  const tablet = B.layoutForViewport({ width: 820, height: 1180 });
  assert.equal(tablet.mode, 'tablet'); assert.equal(tablet.navigation, 'side-rail'); assert.equal(tablet.columns, 2);
  const desk = B.layoutForViewport({ width: 1440, height: 900 });
  assert.equal(desk.mode, 'desktop'); assert.equal(desk.orientation, 'landscape'); assert.equal(desk.columns, 3);
  for (const l of [phone, tablet, desk]) {
    assert.equal(l.floatingButton, false);
    assert.ok(l.touchTargetMin >= 44);
  }
});

test('89 reading progress: fraction survives relayout, page progress, ETA', () => {
  const p = B.readingProgress({ scrollTop: 500, scrollHeight: 2000, clientHeight: 1000 });
  assert.equal(p.fraction, 0.5); assert.equal(p.percent, 50); assert.equal(p.atEnd, false);
  // Same fraction on a taller layout (bigger font) lands proportionally.
  assert.equal(B.scrollTopForFraction(0.5, { scrollHeight: 3000, clientHeight: 1000 }), 1000);
  assert.equal(B.readingProgress({ scrollTop: 0, scrollHeight: 800, clientHeight: 1000 }).fraction, 1);
  assert.equal(B.readingProgress({ scrollTop: 99999, scrollHeight: 2000, clientHeight: 1000 }).atEnd, true);

  const pg = B.pageProgress(30, 120);
  assert.equal(pg.percent, 25); assert.equal(pg.pagesLeft, 90); assert.equal(pg.isLastPage, false);
  assert.equal(B.pageProgress(999, 120).page, 120);
  assert.equal(B.estimateReadingMinutes(1800), 10);
  assert.equal(B.estimateReadingMinutes(10), 1);
});

test('90 display prefs: clamps, derived sizes, css vars, motion/contrast', () => {
  const d = B.resolveDisplayPrefs({ fontScale: 3, lineHeight: 9, dark: true, highContrast: true, reduceMotion: true });
  assert.equal(d.fontScale, 1.6);
  assert.equal(d.baseFontPx, 26);
  assert.equal(d.lineHeight, 2.1);
  assert.ok(d.touchTargetMin >= 44);
  assert.equal(d.cssVars['--apex-bg'], '#000000');
  assert.equal(d.cssVars['--apex-motion'], '0ms');

  const small = B.resolveDisplayPrefs({ fontScale: 0.1 });
  assert.equal(small.fontScale, 0.85);
  assert.equal(small.touchTargetMin, 44, 'touch target never below 44px');
  const def = B.resolveDisplayPrefs();
  assert.equal(def.fontScale, 1); assert.equal(def.baseFontPx, 16); assert.equal(def.dark, false);
});

test('no DOM, no floating button, no study-motivator in source', () => {
  assert.ok(!/document\.|createElement|appendChild/.test(src), 'pure logic, no DOM');
  assert.ok(!/motivator|محفز/i.test(src.replace(/no study-motivator/, '')), 'cancelled motivator absent');
});
