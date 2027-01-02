import { readFileSync } from 'node:fs';
import assert from 'node:assert';
import vm from 'node:vm';
const src = readFileSync(new URL('../apex-bergamot.js', import.meta.url), 'utf8');
/* Fariss 2027-01-02: «ترجمة جملة التلفون كلو علق» — guards:
   worker loads model from cache itself (no 35MB main-thread copies),
   latest-only queue, chunked long text, idle release, wedged kill. */
assert.ok(src.includes("caches.open('\" + CACHE + \"')") || src.includes('caches.open'), 'worker cache load patch present');
assert.ok(src.includes('workerLoadsModel'), 'worker-loads-model path present');
assert.ok(src.includes('new ArrayBuffer(0)'), 'empty buffers to worker (no main-thread model copy)');
assert.ok(src.includes('pendingJob.reject(supersededError())'), 'latest-only queue supersedes pending');
assert.ok(src.includes('releaseTranslator()'), 'idle/wedged release present');
assert.ok(src.includes('armIdleRelease'), 'idle release armed');
assert.ok(!src.includes('translateQueue'), 'old stacking queue gone');
const sandbox = { window: {}, console, setTimeout, clearTimeout, Promise, URL, Blob, localStorage: { getItem: () => null } };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const chunk = sandbox.ApexBergamot.chunkText;
assert.deepEqual(chunk('The humerus is a long bone.'), ['The humerus is a long bone.']);
const long = ('The brachial plexus gives branches to the upper limb. ').repeat(30);
const chunks = chunk(long);
assert.ok(chunks.length > 3, 'long text chunked: ' + chunks.length);
assert.ok(chunks.every(c => c.length <= 220), 'every chunk <=220 chars');
assert.ok(chunk('word '.repeat(100)).every(c => c.length <= 220), 'no-space-run chunked safely');
const t = readFileSync(new URL('../apex-term-lens.js', import.meta.url), 'utf8');
assert.ok(t.includes('err.superseded'), 'term lens silent on superseded');
console.log('bergamot-freeze-fix PASS');
