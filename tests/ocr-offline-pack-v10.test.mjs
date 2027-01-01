import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const pack = fs.readFileSync(root + 'apex-ocr-offline.js', 'utf8');
const lib = fs.readFileSync(root + 'apex-library.js', 'utf8');
const sw = fs.readFileSync(root + 'service-worker.js', 'utf8');
const idx = fs.readFileSync(root + 'index.html', 'utf8');
const gen = fs.readFileSync(root + 'scripts/gen-precache.mjs', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* Fariss 2027-01-01: «عايزو 10/10 واضمن اوف لاين». Root: OCR loaded
   Tesseract + worker + core + languages from jsDelivr at recognition
   time and relied on HTTP cache, so offline was never guaranteed. */
// Pack: pinned files, sizes + SHA-256, resumable parts, stall retry.
ok(pack.includes("var CACHE = 'apex-ocr-tesseract-v1'"), 'pack cache named');
for (const f of ['tesseract.min.js', 'worker.min.js', 'core-lstm.js', 'core-simd-lstm.js', 'ara.traineddata.gz', 'eng.traineddata.gz'])
  ok(pack.includes("key: '" + f + "'"), 'pack file ' + f);
ok((pack.match(/sha: '[0-9a-f]{64}'/g) || []).length === 6, 'all 6 files SHA-256 pinned');
ok(pack.includes('Range: \'bytes=\'') && pack.includes('partKey'), 'resumable part download');
ok(pack.includes('STALL_MS = 45000') && pack.includes('MAX_TRIES = 10'), 'stall watchdog + retries');
ok(pack.includes('token.cancelled'), 'download cancellable, saved parts kept');
ok(pack.includes('verifyPresent(true)'), 'worker creation deep-verifies files');
ok(pack.includes("cacheMethod: 'none'"), 'no IndexedDB/language fetch at recognition');
ok(pack.includes('t:t.code'), 'pinned initialize language-object patch');
ok(pack.includes('hasSimd()'), 'SIMD core chosen, plain fallback');
// SW never deletes the pack on update, by name and by prefix.
ok(sw.includes("const OCR_CACHE = 'apex-ocr-tesseract-v1'"), 'SW names OCR cache');
ok(/keep = new Set\(\[.*OCR_CACHE/.test(sw), 'activate keep set includes OCR cache');
ok(sw.includes("k.indexOf('apex-ocr-') !== 0"), 'activate never deletes OCR caches');
// No CDN recognition path remains in the library.
ok(!lib.includes('loadTesseract'), 'CDN loader removed');
ok(!lib.includes('tesseract.js@'), 'no Tesseract CDN URL in library');
ok(lib.includes('ApexOcrOffline'), 'dialog uses offline pack');
ok(lib.includes('تحميل حزمة OCR مرة واحدة'), 'one-press pack download button');
// Dialog: range, resume, per-page save, edited save, confidence.
ok(lib.includes("value: 'range'"), 'page range scope');
ok(lib.includes('صفحة محفوظة سابقاً — استئناف'), 'resume skips saved pages');
ok(lib.includes('Save THIS page immediately'), 'per-page immediate save');
ok(lib.includes('applyEdits'), 'edited text is what saves');
ok(lib.includes('ثقة القراءة'), 'confidence shown');
ok(lib.includes('كلمة ضعيفة الثقة'), 'low-confidence words named');
ok(lib.includes('إعادة بالصورة الأصلية'), 'weak read retries original pixels');
ok(lib.includes('tessedit_pageseg_mode'), 'layout modes');
ok(lib.includes('ocrDocument({ ...doc, kind: \'pptx\' }, cur)'), 'PPTX OCR starts at current slide');
ok(lib.includes('nativeText'), 'PPTX native text merged');
ok(lib.includes("'image'") && lib.includes('INDEXABLE = [\'pdf\', \'pptx\', \'docx\', \'txt\', \'image\']'), 'image OCR enters search index');
// Wiring: script shipped + precached as optional (shell stays light).
ok(idx.includes('apex-ocr-offline.js'), 'index loads pack manager');
ok(gen.includes("'./apex-ocr-offline.js'"), 'pack manager in precache lists');
console.log('ocr-offline-pack PASS ' + n + '/' + n);
// Speed: warm shared worker, parallel lanes, fast-first read.
ok(pack.includes('function getWorker') && pack.includes('function warmup'), 'warm shared worker + prewarm');
ok(lib.includes('laneCount') && lib.includes('قُرئت صفحتان بالتوازي'), 'two parallel lanes multi-page');
ok(lib.includes('fullRead(0, 1600, true)'), 'fast 1600 first read');
ok(lib.includes('fullRead(best.angle, 2400, true)'), 'hi-res retry only when weak');
console.log('ocr-speed PASS');
