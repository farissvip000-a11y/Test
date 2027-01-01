import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const bg = fs.readFileSync(root + 'apex-bergamot.js', 'utf8');
const lens = fs.readFileSync(root + 'apex-term-lens.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* Fariss 2027-01-01 video: one word stuck >1 minute on
   «جاري الترجمة بنموذج Mozilla». */
// Verification is memoized + size-only, never copies 40.9MB per tap.
ok(bg.includes('if (verified === true) return true;'),
   'verified memoized');
ok(bg.includes('return hit ? (await hit.blob()).size : -1;'),
   'size-only verification, all files in parallel');
const verifyFn = bg.slice(bg.indexOf('async function verifyPresent'),
                          bg.indexOf('function sha256'));
ok(!verifyFn.includes('arrayBuffer()'),
   'verifyPresent never arrayBuffer-copies the model');
ok(bg.includes('if (verifyP) return verifyP;'), 'verification deduped');
// Warmup really loads the model (dummy translate), not just construct.
ok(bg.includes("rawTranslate('test')"), 'warmup dummy-translates to load model');
ok(bg.includes('warmDone = true'), 'warm state tracked');
ok(bg.includes('setTimeout(function () { warmup(); }, 250)'),
   'warmup starts right after first paint, not load+idle');
// Hard timeout -> labeled dictionary fallback, never infinite spin.
ok(bg.includes('warmDone ? 12000 : 30000'), 'translate timeout warm/cold');
ok(bg.includes('Promise.race([work,'), 'timeout race');
ok(lens.includes('ترجمة القاموس المحلي احتياطياً'),
   'dictionary fallback on timeout/failure');
ok(lens.includes('ترجمة فورية من القاموس المحلي'),
   'instant local result in same tap, model replaces in background');
ok(lens.includes('function instantHit(term)'), 'synchronous instant hit');
ok(bg.includes('apex_bergamot_tcache_v1'), 'model results cached persistently');
ok(bg.includes('function cached(text)'), 'cached model result returned synchronously');
ok(lens.includes('ensureData().catch'), 'dictionary chunks preloaded in background');
// Engine files read in parallel, model-first + download preserved.
ok(bg.includes("Promise.all([cachedBuf('bergamot.wasm')"),
   'engine files parallel read');
ok(bg.includes('تحميل نموذج Mozilla مرة واحدة'), 'one-press download preserved');
ok(lens.includes('modelReady(term)'), 'model-first preserved');
console.log('bergamot-fast PASS ' + n + '/' + n);
