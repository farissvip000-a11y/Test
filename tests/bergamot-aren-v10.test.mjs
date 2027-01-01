import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const bg = fs.readFileSync(root + 'apex-bergamot.js', 'utf8');
const sw = fs.readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* AR->EN package verified 2027-01-01 from two independent sources
   that agree exactly: Mozilla Remote Settings translations-models
   registry (official) and the same pinned HF mirror en-ar uses.
   ar-en v2.2: model 31561787 / lex 4627200 / vocab 860035. */
ok(bg.includes('ar-en/2.2/model.aren.intgemm.alphas.bin'), 'ar-en model path');
ok(bg.includes('7b7af0282dc5f4d8805b9a298c2fa828967e3f09ca10f1942ebeea0b2cfc12fa'), 'ar-en model sha');
ok(bg.includes('4b45f14dbea40d368093a13563fc1ca48457ee70c1291c82b206f3baff210081'), 'ar-en lex sha');
ok(bg.includes('51b4ee3f828d10015464523d0b4f5a6c086b0b2a9bde716a581001cf6c260366'), 'ar-en vocab sha');
ok(bg.includes("cache: 'apex-bergamot-aren-v1'"), 'ar-en separate cache');
ok(sw.includes("k.indexOf('apex-bergamot-') !== 0"), 'SW guard preserves aren cache across updates');
ok(bg.includes('عربي فصيح→إنجليزي'), 'MSA base labeled, Sudanese decision not taken here');

/* Functional harness: per-name caches, fetch recorder, sha by size. */
const ENGINE = { 'translator.js': 30661, 'translator-worker.js': 17191,
  'bergamot-worker.js': 80474, 'bergamot.wasm': 5174294 };
const ENGINE_BYTES = Object.values(ENGINE).reduce((a, b) => a + b, 0);
const SHA = { 3139692: '2b7194817c5dd9225ca90c0d908cc92e1d6d1f45625781a5feb037ac568d6a61',
  863591: '8d93c54aa5e2044c416ec680b5ff9af0227bd698521666e8b1a1ea1b041fbae8',
  4627200: '4b45f14dbea40d368093a13563fc1ca48457ee70c1291c82b206f3baff210081',
  860035: '51b4ee3f828d10015464523d0b4f5a6c086b0b2a9bde716a581001cf6c260366' };
let modelSha = '7b7af0282dc5f4d8805b9a298c2fa828967e3f09ca10f1942ebeea0b2cfc12fa';
function setup(seed) {
  const stores = new Map();
  const storeFor = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    return stores.get(name);
  };
  globalThis.window = globalThis;
  globalThis.document = { readyState: 'complete', addEventListener() {} };
  globalThis.requestIdleCallback = () => {};
  globalThis.caches = { open: async (name) => {
    const store = storeFor(name);
    return {
      async match(k) { const v = store.get(k); return v ? new Response(v.slice(0)) : undefined; },
      async put(k, r) { store.set(k, await r.arrayBuffer()); },
      async delete(k) { return store.delete(k); }
    };
  } };
  globalThis.localStorage = { _m: {}, getItem(k) { return this._m[k] || null; },
    setItem(k, v) { this._m[k] = v; }, removeItem(k) { delete this._m[k]; } };
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { subtle: {
    digest: async (_a, buf) => {
      const hex = buf.byteLength === 31561787 ? modelSha : SHA[buf.byteLength];
      assert(hex, 'digest size ' + buf.byteLength);
      return Uint8Array.from(hex.match(/../g).map(h => parseInt(h, 16))).buffer;
    } } } });
  const fetched = [];
  globalThis.fetch = async (url, opt) => {
    const m = /bytes=(\d+)-(\d+)/.exec(opt.headers.Range);
    fetched.push(url);
    return new Response(new Uint8Array(+m[2] - +m[1] + 1), { status: 206 });
  };
  if (seed) seed(storeFor, globalThis.localStorage);
  eval(bg);
  return { stores, fetched, B: globalThis.ApexBergamot };
}

/* A: en-ar already downloaded (Fariss's device) -> ar-en press must
   copy the engine locally and download ONLY the ar-en model files. */
modelSha = '7b7af0282dc5f4d8805b9a298c2fa828967e3f09ca10f1942ebeea0b2cfc12fa';
let A = setup((storeFor, ls) => {
  const en = storeFor('apex-bergamot-enar-v1');
  for (const [k, s] of Object.entries(ENGINE)) en.set(k, new ArrayBuffer(s));
  en.set('lex.bin', new ArrayBuffer(3139692));
  en.set('vocab.spm', new ArrayBuffer(863591));
  en.set('model.bin', new ArrayBuffer(31561787));
  ls.setItem('apex_bergamot_enar_done_v1', '1');
});
ok(A.B.totals['en-ar'] === 40867690 && A.B.totals['ar-en'] === 42351642, 'real totals both directions');
ok(A.B.modelBytes['ar-en'] === 37049022, 'ar-en incremental model bytes 35.3MB');
ok(A.B.detectDir('The patient has severe pain') === 'en-ar', 'detect English');
ok(A.B.detectDir('المريض يعاني من ألم شديد') === 'ar-en', 'detect Arabic');
ok(A.B.detectDir('الضفيرة العضدية brachial') === 'ar-en', 'Arabic majority with English term');
ok(A.B.isDone() && !A.B.isDone('ar-en'), 'en-ar done, ar-en not yet');
const progA = [];
await A.B.download((done, total, key, note) => progA.push({ done, total, note }), 'ar-en');
ok(progA[0].done === ENGINE_BYTES, 'progress starts at copied engine, not zero');
ok(progA[0].note.includes('المحرك موجود'), 'engine-copy note shown honestly');
ok(A.fetched.length > 0 && A.fetched.every(u => u.includes('models/ar-en/2.2/')),
  'only ar-en model files fetched, engine never re-downloaded: ' + A.fetched[0]);
ok(A.B.isDone('ar-en') && A.B.isDone('en-ar'), 'both directions done independently');
ok(A.stores.get('apex-bergamot-aren-v1').get('model.bin').byteLength === 31561787, 'ar-en model assembled');
ok(![...A.stores.get('apex-bergamot-aren-v1').keys()].some(k => k.includes('.part.')), 'parts cleaned');
/* translate routing: files verified present for Arabic (node harness
   cannot run the WASM worker, so success is device proof; here the
   error must NOT be the missing-model error). */
let errA = null;
try { await A.B.translate('المريض يعاني من ألم شديد أثناء الحركة'); } catch (e) { errA = e; }
ok(errA && !String(errA.message).includes('غير موجود على الجهاز'),
  'Arabic translate routes to ar-en cache, model found: ' + (errA && errA.message));

/* B: nothing downloaded -> ar-en standalone brings engine+model,
   then en-ar press copies engine and fetches only en-ar model. */
let B = setup(null);
let errB = null;
try { await B.B.translate('المريض يعاني من ألم'); } catch (e) { errB = e; }
ok(errB && String(errB.message).includes('غير موجود على الجهاز'), 'missing ar-en model stated honestly');
ok(B.fetched.length === 0, 'translate never auto-downloads');
await B.B.download(() => {}, 'ar-en');
ok(B.fetched.some(u => u.includes('cdn.jsdelivr.net')), 'standalone ar-en downloads engine once');
ok(B.B.isDone('ar-en') && !B.B.isDone('en-ar'), 'ar-en done alone');
B.fetched.length = 0;
modelSha = 'ae659d7045fc2e5d6ba50583586a5d94ee4358d92c019847e37b57a0e627faa8';
await B.B.download(() => {}, 'en-ar');
ok(B.fetched.length > 0 && B.fetched.every(u => u.includes('models/en-ar/2.2/')),
  'en-ar second: engine copied, only en-ar model fetched');
ok(B.B.isDone() && B.B.isDone('ar-en'), 'both done after second press');

/* C: corrupted ar-en model (sha mismatch) -> honest failure, no
   done-flag, only that file's parts deleted. */
modelSha = '00'.repeat(32);
let C = setup(null);
let errC = null;
try { await C.B.download(() => {}, 'ar-en'); } catch (e) { errC = e; }
ok(errC && String(errC.message).includes('فحص سلامة'), 'sha failure stated: ' + (errC && errC.message));
ok(!C.B.isDone('ar-en'), 'no done flag on sha failure');
ok(![...C.stores.get('apex-bergamot-aren-v1').keys()].some(k => k.startsWith('model.bin')),
  'corrupt model parts deleted, retry possible');

console.log('bergamot-aren PASS ' + n + '/' + n);
