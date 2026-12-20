import fs from 'node:fs'; import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const data = JSON.parse(fs.readFileSync(root + 'anatomy/lower-limb.json', 'utf8'));
const index = fs.readFileSync(root + 'index.html', 'utf8');
const names = JSON.parse(fs.readFileSync(root + 'anatomy/names.json', 'utf8'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Coverage: 21 chapters / 142 topics / pages 3-134 page-by-page
ok(data.chapters.length === 21, '21 chapters');
ok(data.units.length === 7, '7 learning units');
ok(data.lessons.length === 142, '142 lessons');
ok(new Set(data.lessons.map(l => l.id)).size === 142, 'unique lesson ids');
ok(data.coverageRegister.length === 132, 'register pages 3-134');
ok(data.coverageRegister.every((r, i) => r.page === i + 3 && r.lessonIds.length >= 1), 'every page 3-134 mapped');
ok(data.chapters.reduce((a, c) => a + c.lessonIds.length, 0) === 142, 'chapters cover 142');
ok(data.units.reduce((a, u) => a + u.lessonIds.length, 0) === 142, 'units cover 142');
// index error guard: popliteal 57-58, leg starts 59
ok(data.lessons.find(l => l.id === '9.1').pages === '57', 'popliteal actual page');
ok(data.lessons.find(l => l.id === '10.1').pageList.includes(59), 'leg starts p59');

// Honest provenance: rephrasing, not verbatim; supplementary labelled
ok(data.source.verbatim === false && data.source.noteAr.includes('ليست نقلًا حرفيًا'), 'honest non-verbatim label');
ok(data.lessons.every(l => l.provenance.verbatim === false && l.provenance.referencePages === l.pages), 'per-lesson page provenance');
ok(data.lessons.some(l => l.provenance.supplementary && l.provenance.supplementaryNoteAr), 'supplementary labelled');

// Depth: structured bilingual sections, tables, questions, cards
const wordsAr = data.lessons.reduce((a, l) => a + l.sections.reduce((x, s) => x + s.ar.split(/\s+/).length, 0), 0);
ok(wordsAr > 10000, 'Arabic depth >10k words (was ~647): ' + wordsAr);
for (const l of data.lessons) {
  ok(l.sections.length === 8 && l.sections.every(s => s.ar.length > 3 && s.en.length > 3), l.id + ' 8 bilingual sections');
  ok(l.table.rowsAr.length >= 5, l.id + ' table');
  ok(l.questions.length === 2 && l.cards.length === 2, l.id + ' 2q/2cards');
  for (const q of l.questions) ok(q.optionsAr.length === 4 && q.optionsEn.length === 4 && q.answer >= 0 && q.answer < 4 && q.explainAr && q.explainEn, l.id + ' question valid bilingual');
  for (const c of l.cards) ok(c.frontAr && c.backAr && c.frontAr !== c.backAr, l.id + ' retrieval card');
}
ok(data.stats.questions === 284 && data.stats.cards === 284, '284 questions/cards');
const dist = [0, 0, 0, 0];
data.lessons.forEach(l => l.questions.forEach(q => dist[q.answer]++));
ok(dist.every(d => d >= 50 && d <= 95), 'balanced answer positions ' + dist.join('/'));
ok(new Set(data.lessons.flatMap(l => l.questions.map(q => q.type))).size >= 4, 'varied question types');
ok(data.tables.length >= 10, 'comparison tables >=10');

// 3D: exact element ids in names.json, actual/proxy/absent declared
for (const l of data.lessons) {
  ok(['actual', 'proxy', 'absent'].includes(l.modelStatus), l.id + ' model status');
  if (l.modelStatus === 'absent') ok(l.structures3d.length === 0 && l.modelNoteAr.includes('غير ممثلة'), l.id + ' absent declared');
  for (const s of l.structures3d) {
    ok(names[s.elementId] && names[s.elementId].en === s.en && names[s.elementId].pack === s.pack, l.id + ' exact element ' + s.elementId);
    ok(s.allElementIds.every(id => names[id]), l.id + ' all ids exist');
  }
}
ok(data.stats.actual > 100 && data.stats.proxy > 0 && data.stats.absent > 0, 'actual/proxy/absent mix ' + JSON.stringify(data.stats));

// UI wiring: no substring matching, no name-before-tap in lower path, continue/search/progress
ok(index.includes('lower-limb.json?v=5.215'), 'lazy v5.215 data');
ok(index.includes('أكمل من حيث وقفت') && index.includes('الفصول 21 بصفحاتها') && index.includes('سجل تغطية الصفحات'), 'continue/chapters/register UI');
ok(index.includes('allElementIds.includes(part.name)'), 'exact element matching');
ok(!index.includes('mo.keywords') && !index.includes('drawLowerModule'), 'substring module matching removed');
ok(index.includes('sel = -1; card.hidden = true; // no choose()'), 'no name before tap');
ok(index.includes('apex.lower.progress.v2') && index.includes('lessonMastery'), 'mastery progress');
ok(index.includes('ليست نقلًا حرفيًا') || index.includes('data.source.noteAr'), 'honesty note in UI');
ok(index.includes('Escape') && index.includes('an-lower'), 'close/full study panel');
ok(!index.includes('5.214'), 'version bumped everywhere in shell');
console.log(`lower-limb-v5215 ${n}/${n} wordsAr=${wordsAr} answers=${dist.join('/')} stats=${JSON.stringify(data.stats)}`);
