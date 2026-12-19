import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const A = require('../wb-anatomy.js');

function overlaps(placements) {
  const bad = [];
  for (let i = 0; i < placements.length; i++) {
    for (let j = i + 1; j < placements.length; j++) {
      const a = placements[i], b = placements[j];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) bad.push(`${a.id}/${b.id}`);
    }
  }
  return bad;
}

test('label solver: zero overlaps for all templates at phone width scaling', () => {
  // phone canvas is ~430 CSS px wide showing the 1000-unit scene: scale 0.43.
  // The solver works in scene units; verify placements stay collision-free and
  // inside bounds when scaled to phone pixels (rounding included).
  for (const tpl of Object.values(A.TEMPLATES)) {
    const pl = A.layoutLabels(tpl.parts, { organBox: tpl.organBox });
    assert.deepEqual(pl.overflow, [], `${tpl.id}: unexpected label overflow`);
    assert.deepEqual(overlaps(pl), [], `${tpl.id}: label overlaps`);
    const s = 430 / 1000;
    const phone = pl.map((p) => ({ id: p.id, x: Math.round(p.x * s), y: Math.round(p.y * s), w: Math.max(1, Math.round(p.w * s)), h: Math.max(1, Math.round(p.h * s)) }));
    assert.deepEqual(overlaps(phone), [], `${tpl.id}: phone-scale overlaps`);
    for (const p of pl) {
      assert.ok(p.y >= A.TITLE_BAND, `${tpl.id}/${p.id}: label intrudes into title band`);
      assert.ok(p.x >= 0 && p.x + p.w <= 1000 && p.y + p.h <= 620, `${tpl.id}/${p.id}: label out of bounds`);
    }
  }
});

test('label solver: every reference-lesson scene fits without overlap', () => {
  for (const lesson of A.REFERENCE_LESSONS) {
    for (const scene of lesson.scenes) {
      const tpl = A.getTemplate(scene.templateId);
      const parts = scene.labels.map((id) => A.templatePart(tpl, id));
      const pl = A.layoutLabels(parts, { organBox: tpl.organBox });
      assert.deepEqual(pl.overflow, [], `${lesson.id}/${scene.title}: overflow`);
      assert.deepEqual(overlaps(pl), [], `${lesson.id}/${scene.title}: overlaps`);
    }
  }
});

test('validator accepts the reference lessons (anatomy + microbiology + MSK course)', () => {
  assert.equal(A.REFERENCE_LESSONS.length, 9);
  for (const lesson of A.REFERENCE_LESSONS) {
    const v = A.validateLessonV2(lesson);
    assert.deepEqual(v.errors, [], `${lesson.id} should validate`);
    assert.equal(v.ok, true);
    assert.equal(lesson.scenes.length, 4, `${lesson.id}: 4 scenes`);
    assert.equal(lesson.quiz.length, 4, `${lesson.id}: 4 quiz questions`);
  }
});

test('validator rejects a primitive-organ lesson', () => {
  const bad = {
    schemaVersion: 2, title: 'bad', subject: 'anatomy',
    scenes: [{ title: 's', templateId: 'heart', visibleParts: ['ra'], labels: ['ra'], flows: [], narration: 'نص', sentenceSteps: [{ text: 'نص', parts: ['ra'] }], els: [{ k: 'rect', x: 1, y: 2 }] }],
    quiz: [{ q: 'q', options: ['a', 'b'], answer: 0 }]
  };
  const v = A.validateLessonV2(bad);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /primitive|raw drawing/.test(e)), v.errors.join('; '));
});

test('validator rejects bad quiz, unknown ids and missing narration', () => {
  const base = JSON.parse(JSON.stringify(A.REFERENCE_LESSONS[0]));
  base.quiz[0].answer = 9;
  let v = A.validateLessonV2(base);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /answer index/.test(e)));

  const badPart = JSON.parse(JSON.stringify(A.REFERENCE_LESSONS[0]));
  badPart.scenes[0].visibleParts.push('not-a-part');
  v = A.validateLessonV2(badPart);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /unknown part id/.test(e)));

  const noNarr = JSON.parse(JSON.stringify(A.REFERENCE_LESSONS[0]));
  noNarr.scenes[1].narration = '';
  v = A.validateLessonV2(noNarr);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /missing narration/.test(e)));
});

test('every template part has Arabic and English names and a valid path', () => {
  let count = 0;
  for (const tpl of Object.values(A.TEMPLATES)) {
    assert.equal(tpl.source, 'hand-authored vector, reviewed against standard anatomy references');
    for (const part of tpl.parts) {
      count++;
      assert.ok(part.nameAr && /[؀-ۿ]/.test(part.nameAr), `${tpl.id}/${part.id}: missing Arabic name`);
      assert.ok(part.nameEn && /[A-Za-z]/.test(part.nameEn), `${tpl.id}/${part.id}: missing English name`);
      assert.ok(part.anchor && Number.isFinite(part.anchor.x) && Number.isFinite(part.anchor.y), `${tpl.id}/${part.id}: missing anchor`);
      for (const d of part.paths) {
        const s = A.samplePath(d);
        assert.ok(s.totalLength > 5, `${tpl.id}/${part.id}: degenerate path`);
        assert.ok(!/\b(rect|circle|ellipse)\b/.test(d), `${tpl.id}/${part.id}: primitive in path`);
      }
    }
    for (const flow of tpl.flows) assert.ok(A.samplePath(flow.path).totalLength > 20, `${tpl.id}/${flow.id}: degenerate flow`);
  }
  assert.ok(count >= 250, `expected a rich template library, got ${count} parts`);
});

test('path sampling: cumulative length is monotonic and pointAtLength is sane', () => {
  for (const tpl of Object.values(A.TEMPLATES)) {
    for (const part of tpl.parts) {
      for (const d of part.paths) {
        const s = A.samplePath(d);
        for (const sub of s.subpaths) {
          for (let i = 1; i < sub.cum.length; i++) {
            assert.ok(sub.cum[i] >= sub.cum[i - 1], `${tpl.id}/${part.id}: non-monotonic cumulative length`);
          }
          const mid = A.pointAtLength(sub, sub.total / 2);
          assert.ok(Number.isFinite(mid.p[0]) && Number.isFinite(mid.p[1]));
          const end = A.pointAtLength(sub, sub.total * 2);
          assert.deepEqual(end.p, sub.points[sub.points.length - 1]);
        }
      }
    }
  }
});

test('heart flow order sanity: deoxygenated path visits RA before RV before pulmonary trunk', () => {
  const heart = A.getTemplate('heart');
  const flow = heart.flows.find((f) => f.id === 'flow-deoxy');
  const sub = A.samplePath(flow.path).subpaths[0];
  const anchorOf = (id) => heart.parts.find((p) => p.id === id).anchor;
  // find the arc-length position closest to each chamber anchor along the flow path
  const nearestLen = (pt) => {
    let best = 0, bestD = Infinity;
    sub.points.forEach((p, i) => { const d = Math.hypot(p[0] - pt.x, p[1] - pt.y); if (d < bestD) { bestD = d; best = sub.cum[i]; } });
    return best;
  };
  const ra = nearestLen(anchorOf('ra')), rv = nearestLen(anchorOf('rv')), pt = nearestLen(anchorOf('pulmonary-trunk'));
  assert.ok(ra < rv && rv < pt, `expected RA(${ra}) < RV(${rv}) < pulmonary(${pt})`);
  // oxygenated flow: LA -> LV -> aorta
  const oxy = A.samplePath(heart.flows.find((f) => f.id === 'flow-oxy').path).subpaths[0];
  const nearestOxy = (pt2) => {
    let best = 0, bestD = Infinity;
    oxy.points.forEach((p, i) => { const d = Math.hypot(p[0] - pt2.x, p[1] - pt2.y); if (d < bestD) { bestD = d; best = oxy.cum[i]; } });
    return best;
  };
  assert.ok(nearestOxy(anchorOf('la')) < nearestOxy(anchorOf('lv')), 'LA before LV');
  assert.ok(nearestOxy(anchorOf('lv')) < nearestOxy(anchorOf('aorta')), 'LV before aorta');
});

test('sentence timeline: parts reveal in sentence order', () => {
  const lesson = A.REFERENCE_LESSONS[0];
  const scene = lesson.scenes[2]; // pulmonary circuit
  const early = A.stateFromSentences(scene, 0, 0.5);
  const late = A.stateFromSentences(scene, 3, 1);
  assert.equal(late.partProgress['la'], 1);
  assert.ok((early.partProgress['la'] || 0) < 1, 'LA not fully revealed in first sentence');
  assert.equal(early.flowProgress['flow-deoxy'], 0, 'flow starts in the sentence that introduces it');
  const mid = A.stateFromSentences(scene, 1, 0.5);
  assert.ok(mid.flowProgress['flow-deoxy'] > 0, 'flow animates once its sentence starts');
});

test('normalizeLessonV2 fills sentenceSteps and keeps lessons valid', () => {
  const raw = {
    schemaVersion: 2, title: 'درس', subject: 'anatomy',
    scenes: [{ title: 'مشهد', templateId: 'kidney', visibleParts: ['capsule', 'cortex', 'pelvis', 'ureter'], labels: ['cortex', 'ureter'], flows: [], narration: 'الكلية ترشح الدم. ثم يخرج البول عبر الحالب.' }],
    quiz: [{ q: 'س؟', options: ['أ', 'ب'], answer: 1 }]
  };
  const norm = A.normalizeLessonV2(raw);
  assert.equal(norm.scenes[0].sentenceSteps.length, 2);
  assert.equal(A.validateLessonV2(norm).ok, true);
  assert.equal(norm.reviewStatus, 'pending');
});

test('template families cover microbiology, MSK course and generalization diagrams', () => {
  const fams = {};
  for (const t of Object.values(A.TEMPLATES)) fams[t.family] = (fams[t.family] || 0) + 1;
  assert.ok(fams.microbiology >= 7, JSON.stringify(fams));
  assert.ok(fams.musculoskeletal >= 12, JSON.stringify(fams));
  assert.ok(fams.pharmacology >= 2 && fams.physiology >= 3 && fams.pathology >= 1 && fams.diagram >= 1, JSON.stringify(fams));
  for (const id of ['bacterium', 'gram', 'virus', 'viral-replication', 'bacterial-shapes', 'spore', 'antibiotic-sites',
    'shoulder', 'knee', 'elbow', 'hip', 'spine', 'long-bone', 'muscle-structure', 'contraction', 'fracture', 'brachial-plexus',
    'skeleton-regions', 'joint-types', 'pharma-receptor', 'dose-response', 'feedback-loop', 'action-potential', 'ecg', 'inflammation', 'diagram']) {
    assert.ok(A.getTemplate(id), `missing template ${id}`);
  }
  // MSK course lessons exist with the required titles
  const titles = A.REFERENCE_LESSONS.map((l) => l.title);
  for (const t of ['مفصل الركبة', 'انقباض العضلة', 'العظام الطويلة والكسور', 'البكتيريا: التركيب والتصنيف']) assert.ok(titles.includes(t), `missing lesson ${t}`);
});

test('generic diagram template accepts custom labels and rejects empty ones', () => {
  const lesson = {
    schemaVersion: 2, title: 'مخطط', subject: 'physiology',
    scenes: [{
      title: 'مشهد', templateId: 'diagram', visibleParts: ['node-1', 'node-2', 'node-3'], labels: ['node-1', 'node-2', 'node-3'], flows: ['flow-main'],
      customLabels: { 'node-1': { ar: 'المحفز', en: 'Stimulus' }, 'node-2': { ar: 'المستقبل', en: 'Receptor' }, 'node-3': { ar: 'الاستجابة', en: 'Response' } },
      narration: 'يبدأ المحفز. ثم يستقبله المستقبل. ثم تحدث الاستجابة.',
      sentenceSteps: [{ text: 'يبدأ المحفز.', parts: ['node-1'] }, { text: 'ثم يستقبله المستقبل.', parts: ['node-2'] }, { text: 'ثم تحدث الاستجابة.', parts: ['node-3'], flows: ['flow-main'] }]
    }],
    quiz: [{ q: 'س؟', options: ['أ', 'ب'], answer: 0 }]
  };
  assert.equal(A.validateLessonV2(lesson).ok, true);
  const bad = JSON.parse(JSON.stringify(lesson));
  bad.scenes[0].customLabels['node-1'] = { ar: '', en: '' };
  assert.equal(A.validateLessonV2(bad).ok, false);
  const norm = A.normalizeLessonV2(lesson);
  assert.equal(norm.scenes[0].customLabels['node-2'].ar, 'المستقبل');
});

test('lesson-to-board conversion preserves parts, labels, flows and steps', () => {
  const heart = A.REFERENCE_LESSONS.find((l) => l.id === 'ref-heart');
  const board = A.lessonToBoard(heart, 2); // pulmonary circuit scene
  const els = board.doc.els;
  assert.ok(els.length >= 20, `expected rich board, got ${els.length}`);
  const groups = new Set(els.map((e) => e.g).filter(Boolean));
  for (const pid of heart.scenes[2].visibleParts) assert.ok(groups.has('part-' + pid), `missing board group for ${pid}`);
  assert.ok(groups.has('flow-flow-deoxy'), 'flow group present');
  const labels = els.filter((e) => e.t === 'text' && e.g && e.g.startsWith('part-'));
  assert.equal(labels.length, heart.scenes[2].labels.length, 'one text element per label');
  assert.equal(board.doc.steps.length, heart.scenes[2].sentenceSteps.length);
  for (const e of els) {
    if (e.t === 'path') { assert.ok(e.pts.length >= 4 && e.pts.length <= 3000); for (const v of e.pts) assert.ok(Number.isFinite(v)); }
  }
  // every converted element survives the free board's own sanitiser shape rules (types/fields)
  for (const e of els) assert.ok(['path', 'text', 'line', 'arrow'].includes(e.t), `unexpected element type ${e.t}`);
});

test('boardSource collects texts, images and element summary for explain-my-board', () => {
  const src = A.boardSource({
    topic: 'القلب', steps: [{ text: 'خطوة أولى' }],
    els: [
      { t: 'text', tx: 'البطين الأيسر' }, { t: 'shape', tx: 'الأذين الأيمن' }, { t: 'arrow', tx: 'تدفق الدم' },
      { t: 'path', pts: [1, 2, 3, 4] }, { t: 'image', img: 'data:image/png;base64,iVBORw0KGgo=' }
    ]
  });
  assert.ok(src.text.includes('البطين الأيسر') && src.text.includes('الأذين الأيمن') && src.text.includes('تدفق الدم'));
  assert.equal(src.images.length, 1);
  assert.equal(src.counts.path, 1);
});

// ---- Gemini-key bug fix (2026-12-19): normalize must repair realistic model output, not reject the lesson ----
test('normalize repairs invented/case-variant template ids', () => {
  for (const tid of ['heart-anatomy', 'Heart', 'القلب', 'cardiac']) {
    const n = A.normalizeLessonV2({ schemaVersion: 2, title: 'القلب', scenes: [{ title: 'س', templateId: tid, visibleParts: ['ra'], narration: 'نص شرح. جملة ثانية.', sentenceSteps: [] }], quiz: [] });
    assert.equal(n.scenes[0].templateId, 'heart', tid);
    assert.equal(A.validateLessonV2(n).ok, true, tid);
  }
});
test('normalize resolves humanized part ids by English/Arabic name', () => {
  const n = A.normalizeLessonV2({ schemaVersion: 2, title: 'القلب', scenes: [{ title: 'س', templateId: 'heart', visibleParts: ['Right Atrium', 'Left Ventricle'], labels: ['Right Atrium'], narration: 'نص. جملة.', sentenceSteps: [] }], quiz: [] });
  assert.deepEqual(n.scenes[0].visibleParts, ['ra', 'lv']);
  assert.equal(A.validateLessonV2(n).ok, true);
});
test('normalize rebuilds narration from sentenceSteps', () => {
  const n = A.normalizeLessonV2({ schemaVersion: 2, title: 'الكلية', scenes: [{ title: 'النفرون', templateId: 'kidney', visibleParts: ['cortex'], sentenceSteps: [{ text: 'النفرون وحدة الترشيح.', parts: ['cortex'] }] }], quiz: [] });
  assert.match(n.scenes[0].narration, /النفرون/);
  assert.equal(A.validateLessonV2(n).ok, true);
});
test('unknown template becomes a labelled concept diagram, not a failure', () => {
  const n = A.normalizeLessonV2({ schemaVersion: 2, title: 'دورة كريبس', scenes: [{ title: 'الخطوات', templateId: 'krebs-cycle', visibleParts: ['Citrate', 'ATP'], narration: 'دورة كريبس تنتج الطاقة. تبدأ بالسيترات.', sentenceSteps: [] }], quiz: [] });
  assert.equal(n.scenes[0].templateId, 'diagram');
  assert.equal(n.scenes[0].customLabels['node-1'].ar, 'Citrate');
  assert.equal(A.validateLessonV2(n).ok, true);
});
test('scene with no narration and no steps is dropped, lesson survives', () => {
  const n = A.normalizeLessonV2({ schemaVersion: 2, title: 'x', scenes: [{ title: 'فارغ', templateId: 'heart', visibleParts: ['ra'] }, { title: 'س', templateId: 'heart', visibleParts: ['ra'], narration: 'نص.', sentenceSteps: [] }], quiz: [] });
  assert.equal(n.scenes.length, 1);
  assert.equal(A.validateLessonV2(n).ok, true);
});

// ---- v5.156 freeze: anatomy + musculoskeletal organ templates ----
import { readFileSync } from 'node:fs';

test('freeze: catalog excludes anatomy/musculoskeletal, library stays intact', () => {
  const catalog = A.listTemplates();
  assert.ok(catalog.length > 0);
  assert.ok(catalog.every((t) => t.family !== 'anatomy' && t.family !== 'musculoskeletal'),
    'frozen families must not reach the AI planner catalog');
  assert.ok(catalog.every((t) => !t.frozen));
  for (const fam of ['microbiology', 'pharmacology', 'physiology', 'pathology', 'diagram']) {
    assert.ok(catalog.some((t) => t.family === fam), `catalog keeps ${fam}`);
  }
  const all = A.listTemplates({ includeFrozen: true });
  assert.equal(all.length, Object.keys(A.TEMPLATES).length);
  assert.ok(all.filter((t) => t.frozen).length >= 20, 'anatomy + MSK templates flagged frozen');
  assert.ok(A.isFrozenTemplate('heart') && A.isFrozenTemplate('knee') && A.isFrozenTemplate('joint'));
  assert.ok(!A.isFrozenTemplate('bacterium') && !A.isFrozenTemplate('diagram') && !A.isFrozenTemplate('nope'));
});

test('freeze: old lessons still validate, render-convert and open (backward compat)', () => {
  // templates were not deleted
  for (const id of ['heart', 'brain', 'kidney', 'shoulder', 'knee', 'spine', 'contraction']) {
    assert.ok(A.getTemplate(id), `frozen template ${id} still resolvable for old lessons`);
  }
  for (const lesson of A.REFERENCE_LESSONS) {
    assert.equal(A.validateLessonV2(lesson).ok, true, `${lesson.id} still validates`);
    const board = A.lessonToBoard(lesson, 0);
    assert.ok(board.doc.els.length > 0, `${lesson.id} still converts to a board`);
  }
  const heart = A.REFERENCE_LESSONS.find((l) => l.id === 'ref-heart');
  assert.equal(A.lessonUsesFrozenTemplate(heart), true);
  const bacteria = A.REFERENCE_LESSONS.find((l) => l.id === 'ref-bacteria');
  assert.equal(A.lessonUsesFrozenTemplate(bacteria), false);
  // picker-visible reference lessons are exactly the non-frozen ones
  const picker = A.REFERENCE_LESSONS.filter((l) => !A.lessonUsesFrozenTemplate(l));
  assert.deepEqual(picker.map((l) => l.id), ['ref-bacteria']);
});

test('freeze wiring: picker filtered, prompt catalog frozen-aware, new-lesson guard', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /REFERENCE_LESSONS\.filter\(\(ref\) => !\(window\.ApexAnatomy\.lessonUsesFrozenTemplate/);
  assert.match(index, /Organ\/anatomy\/musculoskeletal vector templates are FROZEN/);
  assert.match(index, /isFrozenTemplate\(sc\.templateId\)/);
  assert.match(index, /templateId is frozen/);
  // direct-link opening of a frozen reference lesson is untouched
  assert.match(index, /params\.ref && window\.ApexAnatomy/);
});
