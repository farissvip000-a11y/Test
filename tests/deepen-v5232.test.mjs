import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import vm from 'node:vm';
const idx = fs.readFileSync('index.html', 'utf8');
const wb = fs.existsSync('whiteboard.js') ? fs.readFileSync('whiteboard.js', 'utf8') : ''; // v5.256: whiteboard removed (owner decision 2026-12-21)
const sw = fs.readFileSync('service-worker.js', 'utf8');
const lower = JSON.parse(fs.readFileSync('anatomy/lower-limb.json', 'utf8'));

test('version v5.232 visible places + SW cache', () => {
  assert.ok(idx.includes("APP_VERSION = '5.232'"));
  assert.ok(sw.includes('apex-27-v5.232'));
  assert.ok(!idx.includes('whiteboard.js?v='), 'whiteboard loader removed in v5.256');
});

test('mastery engine denominator-aware + spaced review', () => {
  for (const x of ['lessonEvidence', 'masteryBand', 'reviewIntervalDays', 'reviewDue', 'stampLesson'])
    assert.ok(idx.includes(x), x);
  assert.ok(!idx.includes('ans.filter(Boolean).length / 2'), 'no hardcoded /2 denominator');
  // every lesson really carries the evidence the engine reads
  for (const l of lower.lessons) {
    assert.ok(l.questions.length >= 1 && l.cards.length >= 1, l.id);
    assert.ok(l.pages && l.pageList.length, l.id);
  }
});

test('exam plan: quota, phase, blueprint, checklist, honest readiness', () => {
  for (const x of ['apex.exam.plan.v1', 'daily quota', 'Chapter blueprint', 'review-due first',
    'not a predicted grade', 'ليست توقعًا لدرجتك']) assert.ok(idx.includes(x), x);
});

test('mock shuffled/stratified, feeds mastery, breakdown + review links', () => {
  for (const x of ['byCh', 'apex.mock.last', 'By chapter', 'Review your misses'])
    assert.ok(idx.includes(x), x);
});

test('oral/socratic: self-grade, hint ladder from lesson sections, TTS', () => {
  for (const x of ['apex.oral.last', "['relations','neurovascular','clinical','trap']",
    'SpeechSynthesisUtterance', 'Hint from the lesson']) assert.ok(idx.includes(x), x);
  for (const l of lower.lessons)
    for (const k of ['relations', 'neurovascular', 'clinical', 'trap'])
      assert.ok(l.sections.some((s) => s.key === k), l.id + ' ' + k);
});

test('guided lesson walks reference sections then recall then questions', () => {
  for (const x of ['apex.guided.v1', "'objectives','core','components','relations'",
    'Active recall', 'Highlight in 3D']) assert.ok(idx.includes(x), x);
});

test('medical Snap tied to exact reference lessons + log + quiz', () => {
  for (const x of ['apex.snap.log.v1', 'Medical Snap', 'lowerMatch(part)', 'Quiz me on this snap'])
    assert.ok(idx.includes(x), x);
});

test('build-your-own: compose, run, validated export/import', () => {
  for (const x of ['apex-my-apps.json', 'Build your learning app — from your reference',
    "['guided','oral','socratic','case','lesson'].includes(x.type)"]) assert.ok(idx.includes(x), x);
});

test('streak/focus/groups: freeze, focus log+break, group lesson assignment', () => {
  for (const x of ['st.focusLog', 'Freeze a day', 'Assign weakest lesson', 'apex-groups.json',
    'no fake leaderboard', 'activityToday']) assert.ok(idx.includes(x), x);
});

test('audio whiteboard removed in v5.256 (owner decision 2026-12-21)', () => {
  assert.equal(wb, '', 'whiteboard.js must not exist');
  assert.ok(!idx.includes('js/features/wblesson'), 'wblesson module removed');
});

test('autosave after first download, no extra steps (Fariss condition)', () => {
  // first-install controller gap fixed: fire now + on controllerchange
  assert.ok(idx.includes("addEventListener('controllerchange', sendCacheMsgs"));
  assert.ok(idx.includes("'apex-cache-optional'") && idx.includes("'apex-cache-anatomy'"));
  // SW precaches shell; anatomy core includes lower-limb reference (whiteboard precache removed v5.256)
  assert.ok(!sw.includes('whiteboard.js') && sw.includes('"u":"./anatomy/lower-limb.json"')); // v5.255+ precache is JSON
  // every new feature state writes synchronously + visible autosave pill
  for (const k of ['apex.exam.plan.v1', 'apex.guided.v1', 'apex.oral.last', 'apex.snap.log.v1'])
    assert.ok(idx.includes(k), k);
  assert.ok(idx.includes('apex.wb.lecture.v1'), 'boot cleanup removes the old whiteboard lecture key');
  assert.ok(idx.includes('__apexAutosave'));
});

test('new feature functions compile in isolation', () => {
  const spans = [
    ['const lessonEvidence', 'const lowerMatch'],
    ['const drawExamCommand', 'const drawMock'],
    ['const drawMock', 'const drawOral'],
    ['const drawOral', 'const drawLower'],
    ['async function startGuidedLesson', 'async function startCaseGame'],
    ['async function startBuildOwn', 'async function startReadyExam'],
    ['async function startChallengeHub', 'if (window.__apexPendingMotion)'],
  ];
  for (const [a, b] of spans) {
    const i = idx.indexOf(a); assert.ok(i >= 0, a);
    const j = idx.indexOf(b, i); assert.ok(j > i, b);
    new vm.Script('async function __wrap(){' + idx.slice(i, j) + '\n}');
  }
});
