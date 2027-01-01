import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const bg = fs.readFileSync(root + 'apex-bergamot.js', 'utf8');
const sw = fs.readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* Fariss 2027-01-01 screenshot: «تعذّرت ترجمة Mozilla: ملف النموذج
   غير موجود» although he had downloaded the model. Root: SW activate
   deleted every apex-* cache outside its keep set, and the Bergamot
   model cache was not in it — each update wiped the model while the
   localStorage done-flag survived. */
// SW keeps the model cache across updates, by name and by prefix.
ok(sw.includes("const BERGAMOT_CACHE = 'apex-bergamot-enar-v1'"), 'SW names bergamot cache');
ok(/keep = new Set\(\[.*BERGAMOT_CACHE/.test(sw), 'activate keep set includes bergamot');
ok(sw.includes("k.indexOf('apex-bergamot-') !== 0"), 'activate never deletes bergamot caches');
ok(bg.includes("cache: 'apex-bergamot-enar-v1'"), 'page and SW agree on en-ar cache name');
ok(bg.includes("cache: 'apex-bergamot-aren-v1'"), 'ar-en own cache under bergamot prefix');
// Flag alone never trusted: files verified, flag cleared when missing.
ok(bg.includes('async function verifyPresent(id)'), 'verifyPresent exists per direction');
ok(bg.includes('verified !== false'), 'isDone distrusts flag when files missing');
ok(bg.includes('localStorage.removeItem(d.doneKey)'), 'stale flag cleared on missing files');
ok(bg.includes('verifyPresent(d.id).then(function (ok)'), 'mount verifies before auto-run');
ok(bg.includes('إكمال تحميل نموذج Mozilla'), 'one-press completion of missing bytes');
ok(bg.includes('تحديثاً سابقاً مسح ملفاته بالغلط'), 'honest cause shown to Fariss');
ok(bg.includes('d.verified = true; d.missingBytes = 0;'), 'download completion marks verified');
console.log('bergamot-cache-survives-update PASS ' + n + '/' + n);
