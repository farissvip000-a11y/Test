// v5290-platform.test.mjs — platform/offline/study/Astra slice (textual+pure).
// No claim of proven offline: airplane-mode proof is Fariss's phone test.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
const require = createRequire(import.meta.url);
const A = require('../apex-v5233.js');
const T = require('../apex-teacher-local.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('PASS', m); };

// 1) Offline: retry/timeout/honest Arabic, no eternal hang
let calls = 0;
const flaky = async () => { calls++; if (calls < 3) throw new Error('net'); return { ok: true, json: async () => ({ lessons: [] }) }; };
ok((await A.fetchJsonRetry(flaky, './x.json', { delayMs: 0 })).lessons.length === 0 && calls === 3, 'fetchJsonRetry recovers on 3rd try');
await assert.rejects(A.fetchJsonRetry(async () => { throw new Error('off'); }, './anatomy/lower-limb.json', { delayMs: 0 }),
  (e) => e.code === 'offline-missing' && /لم يُحفظ على جهازك/.test(e.message)); n++; console.log('PASS offline failure = honest Arabic + code');
const src233 = readFileSync(new URL('../apex-v5233.js', import.meta.url), 'utf8');
ok(!/dataPromise=fetch\(/.test(src233) && /dataPromise=null;throw/.test(src233), 'loadData clears rejected promise (retry possible)');
ok(/أعد المحاولة/.test(src233), 'show() error card has retry button, no eternal …');

// 2) Precache audit numbers (read-only; SW untouched by this slice)
const pm = JSON.parse(readFileSync(new URL('../precache-manifest.json', import.meta.url), 'utf8'));
const byG = {}; for (const e of pm) byG[e.g] = (byG[e.g] || 0) + 1;
ok(pm.length === 99 && byG.shell === 2 && byG.critical === 33 && byG.optional === 24 && byG.anatomy === 40,
  `precache 99 = shell2+critical33+optional24+anatomy40`);
const notPre = ['concepts.json','endocrine.glb','endocrine-lod1.glb','female-hra.glb','female-hra-lod1.glb','female-hra-audit.json',
  'muscles-head.glb','muscles-head-lod1.glb','muscles-trunk.glb','muscles-trunk-lod1.glb','sensory.glb','sensory-lod1.glb']
  .filter(f => existsSync(new URL('../anatomy/' + f, import.meta.url)) && !pm.some(e => e.u === './anatomy/' + f));
ok(notPre.length === 12, '12 anatomy files on disk NOT precached: ' + notPre.join(','));
const allCached = A.offlineReadiness(pm, pm.map(e => e.u));
ok(allCached.coldStartReady && allCached.anatomy === '40/40', 'offlineReadiness full cache -> coldStartReady, anatomy 40/40');
const noCrit = A.offlineReadiness(pm, pm.filter(e => e.g !== 'critical').map(e => e.u));
ok(!noCrit.coldStartReady && noCrit.groups.critical.missing.length === 33, 'missing critical -> cold start NOT ready (honest)');

// 3) Subjects 14/14 pipeline, content 1/14, nothing invented
ok(A.SUBJECTS.length === 14, '14 subjects named: ' + A.SUBJECTS.map(s => s.ar).join('، '));
const ll = JSON.parse(readFileSync(new URL('../anatomy/lower-limb.json', import.meta.url), 'utf8'));
const pipe = A.subjectPipeline(A.SUBJECTS, { anatomy: { lessons: ll.lessons.length,
  cards: ll.lessons.reduce((a, l) => a + l.cards.length, 0),
  questions: ll.lessons.reduce((a, l) => a + l.questions.length, 0), mastery: 0 } });
ok(pipe.filter(x => x.status === 'content-ready').length === 1, 'content-ready 1/14 (anatomy only)');
ok(pipe[0].lessons === 142 && pipe[0].cards === 284 && pipe[0].questions === 284, 'anatomy real counts 142/284/284');
ok(pipe.slice(1).every(x => x.lessons === 0 && x.status === 'awaiting-source'), '13 subjects: 0 lessons, awaiting-source (no invention)');
ok(!A.validateSubjectPack({ subjectId: 'physiology', lessons: [{ id: 'x', titleAr: 'x', sections: [{}] }] }, A.SUBJECTS.map(s => s.id)).ok,
  'pack without declared source rejected');
ok(A.validateSubjectPack({ subjectId: 'physiology', source: 'مرجع فارس', lessons: [{ id: 'p1', titleAr: 'درس', sections: [{ text: 'نص' }], cards: [{}], questions: [] }] },
  A.SUBJECTS.map(s => s.id)).ok, 'sourced pack accepted with counts');

// 4) Astra-close engines
const lesson = { title: 'درس', sections: [{ title: 'أ', text: 'نص تعليمي كافٍ الطول للاختبار هنا تمامًا.', page: 3 },
  { title: 'ب', text: 'قسم ثانٍ بنص كافٍ الطول أيضًا للاختبار هنا.', page: 4 }], questions: [{ q: 'س؟' }] };
const g = T.guidedLesson(lesson);
ok(g.ok && g.checkpoints === 3 && g.estMin >= 5, `guided lesson steps=${g.steps.length} checkpoints=${g.checkpoints} est=${g.estMin}m`);
const au = T.audioLectureScript(lesson, 200);
ok(au.ok && au.voice === 'single' && au.chunks.length >= 2, 'single-voice audio script (podcast stays removed per owner)');
ok(T.socraticSession(lesson, 0, 1, 90).done === true && T.socraticSession(lesson, 0, 1, 10).hint.revealsAnswer === false,
  'socratic: >=80% ends, level1 reveals nothing');
ok(A.focusPlan(50).workMin === 45 && A.focusState(A.focusPlan(50), 0, 26 * 60000).kind === 'break', 'focus 50m = 45 work + breaks, state machine ok');
const mm = A.masteryModel({ cards: 0.8, cardsN: 40, exam: 0.6, examN: 50 });
ok(mm.pct === 70 && mm.confidence > 90, `mastery weighted pct=${mm.pct} confidence=${mm.confidence}`);
ok(A.masteryModel({}).pct === null, 'mastery with no evidence = null, honest');
const now = Date.now();
ok(T.masteryEvidence([{ score: 1, ts: now }, { score: 0, ts: now - 28 * 86400000 }], now).pct === 80,
  'mastery evidence decays (14d half-life): 80%');
const wk = A.streakWeekly(['2026-12-22', '2026-12-21'], '2026-12-22', 5);
ok(wk.done === 2 && wk.remaining === 3 && !wk.atRisk, 'streak weekly 2/5 remaining 3');
ok(A.examWeakPlan({ 3: [1, 5], 7: [4, 5] })[0].chapter === '3', 'exam weak-chapter repair plan sorts weakest first');

// 5) Light-update measurement (numbers, no fake shrink claim)
for (const f of ['index.html', 'apex-v5233.js', 'apex-teacher-local.js']) {
  const b = readFileSync(new URL('../' + f, import.meta.url));
  console.log('SIZE', f, b.length, 'gzip', gzipSync(b, { level: 9 }).length);
}
ok(statSync(new URL('../index.html', import.meta.url)).size > 3000000, 'index.html >3MB raw (supervisor split candidate)');
console.log(`\nALL ${n} PASS — offline NOT proven until Fariss airplane-mode 3/3 on phone`);
