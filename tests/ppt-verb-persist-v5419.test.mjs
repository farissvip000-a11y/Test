// v5.419 regression: Fariss live trial — Gemini generated 8 slides, then
// PPTX build/save failed «verb is not defined» and re-save updated the app
// and the slides were lost. This test proves, with NO key and NO
// generation: (1) no bare `verb` anywhere in the PPT build/save/download
// scopes, (2) generated slides are persisted as an offline draft BEFORE
// any build is attempted, (3) a real 8-slide PPTX builds from ready
// slides and verifies as a valid package.
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);
const ai = fs.readFileSync(new URL('apex-ai.js', root), 'utf8');
const gen = fs.readFileSync(new URL('apex-generate.js', root), 'utf8');
const idx = fs.readFileSync(new URL('index.html', root), 'utf8');

// (1) bare verb only inside run() where it is declared; never in preview
// or in the generate-center build/save/download path.
const prev = ai.slice(ai.indexOf('function preview(slides, src, verbatim'));
assert.ok(prev.length > 1000, 'preview found');
assert.ok(!/\bverb\b/.test(prev), 'no bare verb in preview/build/save/download scope');
assert.ok(!/\bverb\b/.test(gen), 'no bare verb in apex-generate.js');
assert.match(prev, /langSel\.value, verbatim, verbCb\.checked/, 'fileKey uses verbatim param');

// stale-shell guard: the fixed files must not be served under pre-fix
// version queries (a cached pre-5.412 apex-ai.js reproduces the error).
// Query must equal current SW_VERSION (scheme moved 5.419 -> 10); derive
// it so the next bump does not stale this expectation again.
const swVer = fs.readFileSync(new URL('service-worker.js', root), 'utf8')
  .match(/const SW_VERSION = '([^']+)'/)?.[1];
assert.ok(swVer, 'SW_VERSION found');
for (const f of ['apex-ai.js', 'apex-generate.js', 'apex-pptx.js'])
  assert.ok(idx.includes(f + '?v=' + swVer), f + ' query bumped to ' + swVer);

// (2) slides persisted before build: persistSlides() runs at preview
// start and inside makeFile before buildPptxResilient, same draft store
// PPT Studio lists after a reload/update.
assert.match(prev, /apex-ppt-studio-drafts/, 'draft store key present');
const persistAt = prev.indexOf('persistSlides();');
const autoSaveAt = prev.indexOf('saveToLibrary(true)');
assert.ok(persistAt > -1 && autoSaveAt > -1 && persistAt < autoSaveAt,
  'slides persisted before auto-save/build attempt');
const makeFile = prev.slice(prev.indexOf('const makeFile'));
assert.ok(makeFile.indexOf('persistSlides()') < makeFile.indexOf('buildPptxResilient'),
  'slides persisted before every PPTX build');

// (3) real PPTX from ready slides, no key, no network.
globalThis.ApexStudio = require(new URL('apex-studio.js', root).pathname);
const jszipPath = [new URL('apex-jszip.js', root).pathname,
  '/home/hatch/workspace/projects/Test/apex-jszip.js'].find((p) => fs.existsSync(p));
assert.ok(jszipPath, 'JSZip available locally');
const JSZip = require(jszipPath);
const registry = {};
new Function('__d', '__r', 'JSZip', fs.readFileSync(new URL('apex-pptx.js', root), 'utf8'))(
  registry, () => { throw new Error('unexpected __r'); }, JSZip);
const pw = {};
registry['js/services/pptx-writer.js'](pw);
const slides = [
  { layout: 'title', title: 'عظمة العضد Humerus', subtitle: 'تشريح الطرف العلوي' },
  ...Array.from({ length: 7 }, (_, i) => ({
    layout: 'bullets', title: 'جزء ' + (i + 1),
    bullets: ['نقطة أولى ' + (i + 1), 'نقطة ثانية ' + (i + 1)],
    notes: 'ملاحظة ' + (i + 1),
  })),
];
const blob = await pw.buildPptx(slides, {
  JSZip, templateMode: 'B', title: 'Humerus',
  preserveSlides: true, userEdited: true, logo: true,
});
assert.ok(blob.size > 8000, 'PPTX blob built: ' + blob.size);
const zip = await JSZip.loadAsync(await blob.arrayBuffer());
const slideParts = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
assert.equal(slideParts.length, 8, 'exactly 8 slides in package');
assert.ok(zip.file('[Content_Types].xml') && zip.file('ppt/presentation.xml'), 'OOXML parts present');
console.log('ppt-verb-persist-v5419 PASS (8-slide PPTX built, ' + blob.size + ' bytes)');
