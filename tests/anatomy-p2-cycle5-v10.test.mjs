/* P2 cycle 5: search ranking/speed, region Arabic, HBD Arabic,
   dictionary Arabic/typo, clear Arabic errors, >=44px touch,
   label/card/panel defects from browser .22. Local only. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const S = require('../apex-identity-search.js');
const names = require('../anatomy/names.json');
const data = require('../anatomy/hbd/muscle-movements.json');
const idx = S.buildEntries(names, data);
const top = (q) => S.searchEntries(idx.entries, q, 12)[0];
const ids = (q) => S.searchEntries(idx.entries, q, 12).map((e) => e.entityId + '|' + e.nameEn);

// tatweel + Arabic exact: Kidney first, identical to plain spelling
assert.equal(top('كليــة').nameEn, 'Kidney');
assert.deepEqual(ids('كليــة'), ids('كلية'));
// typo: kidny -> Kidney first
assert.equal(top('kidny').nameEn, 'Kidney');
// الصدرية: Pectoralis Major first, fascia never tops
assert.equal(top('الصدرية').entityId, 'muscle:pectoralis-major');
assert.ok(!/fascia/i.test(S.searchEntries(idx.entries, 'الصدرية', 3)[0].nameEn));
assert.equal(top('اللفافة الصدرية').nameEn.toLowerCase().includes('fascia'), true,
  'explicit fascia query still finds fascia');
// region Arabic + English
assert.equal(top('الطرف العلوي').kind, 'region');
assert.equal(top('الطرف العلوي').regionId, 'upper');
assert.equal(top('shoulder').regionId, 'upper');
assert.equal(top('الكتف').nameEn, 'Scapula');
// no ambiguous duplicates (entity+side+name unique)
for (const q of ['الكتف', 'كلية', 'الصدرية', 'hand', 'neck']) {
  const r = S.searchEntries(idx.entries, q, 12);
  const keys = r.map((e) => e.entityId + '|' + (e.side || '') + '|' + e.nameEn);
  assert.equal(new Set(keys).size, keys.length, 'dupes for ' + q);
}
// speed: median keystroke search well under one frame budget on desktop
for (const q of ['كلية', 'kidny', 'الصدرية', 'pectoralis major']) {
  S.searchEntries(idx.entries, q, 12);
  const ts = [];
  for (let i = 0; i < 21; i++) { const a = performance.now(); S.searchEntries(idx.entries, q, 12); ts.push(performance.now() - a); }
  ts.sort((a, b) => a - b);
  assert.ok(ts[10] < 4, q + ' median ' + ts[10].toFixed(2) + 'ms');
}
// shared scorer: HBD/region Arabic + typo
assert.ok(S.scoreTokens('الصدرية', S.weightedTokens('Pectoralis major', ['العضلة الصدرية الكبرى'])) > 50);
assert.ok(S.scoreTokens('kidny', S.weightedTokens('Kidney', ['الكلية'])) > 50);
assert.equal(S.scoreTokens('zzzz', S.weightedTokens('Kidney', [])), -1);
// clear Arabic errors: what + next step, no bare code
for (const k of ['network', 'http', 'notfound', 'load', 'storage', 'unknown']) {
  const m = S.errorAr(k, 'x');
  assert.ok(/[؀-ۿ]/.test(m) && m.length > 30, k);
}

const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const studio = readFileSync(new URL('../apex-anatomy-studio.js', import.meta.url), 'utf8');
const hbd = readFileSync(new URL('../apex-hbd-motion.js', import.meta.url), 'utf8');
const lens = readFileSync(new URL('../apex-term-lens.js', import.meta.url), 'utf8');
// instant suggestions while index warms (no blank box)
assert.ok(vt.includes('instant results from the already-loaded names index'));
assert.ok(vt.includes("entry.kind === 'region'"));
// label: bilingual, above part, cleared with card
assert.ok(vt.includes('closeCardClear') && vt.includes('ly = s2.y - 52'));
assert.ok(vt.includes('S3.nameFor(dispName(part)')); /* pill via the one naming function */
// unified deterministic naming: short pill, fixed card formula, one side form
assert.equal(S.shortLabel('Sternocostal head of pectoralis major muscle'), 'Pectoralis major');
assert.equal(S.detailLabel('Sternocostal head of pectoralis major muscle', 'right').card,
  'Pectoralis major — Sternocostal head · يمين Right');
assert.equal(S.detailLabel('Clavicular head of pectoralis major muscle', 'left').card,
  'Pectoralis major — Clavicular head · يسار Left');
assert.equal(S.shortLabel('Long head of biceps brachii muscle'), 'Biceps brachii');
assert.equal(S.detailLabel('Kidney', 'left').card, 'Kidney · يسار Left');
{ // audit every atlas label under the one rule
  let parts = 0;
  for (const m of Object.values(names)) {
    const d = S.detailLabel(m.en, m.side);
    assert.ok(d.main && !/\bmuscle$/i.test(d.main), m.en);
    if (d.part) { parts++; assert.ok(d.card.startsWith(d.main + ' — '), m.en); }
    if (m.side === 'right') assert.ok(d.card.endsWith('يمين Right'), m.en);
    if (m.side === 'left') assert.ok(d.card.endsWith('يسار Left'), m.en);
  }
  assert.ok(parts > 100, 'part formula applied broadly: ' + parts);
  console.log('naming audit: 3398 labels, part-formula', parts);
}
// region filter RTL + Arabic fuzzy
assert.ok(vt.includes("dir: 'auto', placeholder: L('صفِّ بالعربية"));
assert.ok(vt.includes('S2.scoreTokens(q2, x._rk)'));
// transition faster than old fixed 680ms
assert.ok(!vt.includes('ms = 680') && vt.includes('Math.min(420'));
// touch targets >=44: sheet handle, rows, layer rows/presets, lens close/bar, hbd buttons
assert.ok(vt.includes('.an-sheet-handle{flex:none;min-height:44px'));
assert.ok(studio.includes('.an-layrow button{min-height:44px'));
assert.ok(studio.includes("min-height:44px;cursor:grab"));
assert.ok(lens.includes('width:44px;height:44px') && lens.includes('.atl-bar button{min-height:44px'));
assert.ok(hbd.includes('.hbd-btn{min-height:44px'));
// panels not clipped: reserved bottom-nav/safe-area, taller mode panels
assert.ok(studio.includes('100dvh - 64px - env(safe-area-inset-bottom'));
assert.ok(!studio.includes('max-height:14dvh') && !studio.includes('max-height:17dvh'));
// HBD Arabic search/display + card hidden while movement window open + fast polling
assert.ok(hbd.includes('ابحث بالعربية أو الإنجليزية'));
assert.ok(hbd.includes('hbdPrevHidden') && hbd.includes('setTimeout(tick, 60)'));
// dictionary Arabic reverse + labeled typo suggestion
assert.ok(lens.includes('بحث بالعربية') && lens.includes('هل تقصد'));
console.log('P2 cycle5 OK');
