import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const bg = fs.readFileSync(root + 'apex-bergamot.js', 'utf8');
const idx = fs.readFileSync(root + 'index.html', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* Root cause at 13%: engine files end, HF model files begin, and HF
   redirects to us.aws.cdn.hf.co which CSP must allow. */
ok(idx.includes('https://us.aws.cdn.hf.co'), 'CSP allows HF redirect host (13% stop)');
ok(bg.includes('PART = 524288') && bg.includes("'.part.'"), '512KB saved parts');
ok(bg.includes('Range:') && bg.includes('STALL_MS = 45000'), 'range + stall watchdog');
ok(bg.includes('إعادة محاولة تلقائية'), 'automatic retry note');

/* Functional harness: seed engine whole files (=13%) + 3 model parts,
   fail the first missing part twice, then succeed. Resume must start
   from saved bytes, request only missing ranges, and complete. */
const store = new Map();
const cache = {
  async match(k) { const v = store.get(k); return v ? new Response(v.slice(0)) : undefined; },
  async put(k, r) { store.set(k, await r.arrayBuffer()); },
  async delete(k) { return store.delete(k); }
};
globalThis.window = globalThis;
globalThis.caches = { open: async () => cache };
globalThis.localStorage = { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = v; } };
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});
const SHA = { 3139692: '2b7194817c5dd9225ca90c0d908cc92e1d6d1f45625781a5feb037ac568d6a61',
              863591: '8d93c54aa5e2044c416ec680b5ff9af0227bd698521666e8b1a1ea1b041fbae8',
              31561787: 'ae659d7045fc2e5d6ba50583586a5d94ee4358d92c019847e37b57a0e627faa8' };
Object.defineProperty(globalThis,'crypto',{configurable:true,value:{ subtle: { digest: async (_a, buf) => {
  const hex = SHA[buf.byteLength]; assert(hex, 'digest size ' + buf.byteLength);
  return Uint8Array.from(hex.match(/../g).map(h => parseInt(h, 16))).buffer;
} } }});
const SIZES = { 'translator.js': 30661, 'translator-worker.js': 17191, 'bergamot-worker.js': 80474,
                'bergamot.wasm': 5174294, 'lex.bin': 3139692, 'vocab.spm': 863591, 'model.bin': 31561787 };
for (const k of ['translator.js', 'translator-worker.js', 'bergamot-worker.js', 'bergamot.wasm'])
  store.set(k, new ArrayBuffer(SIZES[k]));
for (let i = 0; i < 3; i++) store.set('lex.bin.part.' + i, new ArrayBuffer(524288));
const engineBytes = 30661 + 17191 + 80474 + 5174294;
ok(Math.round(engineBytes / 40867690 * 100) === 13, 'engine end is exactly the reported 13%');

let failLeft = 2; const ranges = [];
globalThis.fetch = async (url, opt) => {
  const m = /bytes=(\d+)-(\d+)/.exec(opt.headers.Range);
  const start = +m[1], end = +m[2];
  ranges.push(url.split('/').pop() + ' ' + start + '-' + end);
  if (failLeft > 0 && url.includes('lex')) { failLeft--; throw new Error('network cut'); }
  return new Response(new Uint8Array(end - start + 1), { status: 206 });
};
eval(bg);
const progress = [];
await globalThis.ApexBergamot.download((done, total, key, note) => progress.push({ done, note }));
ok(progress[0].done === engineBytes + 3 * 524288, 'progress resumes from saved, not zero');
ok(progress.some(p => (p.note || '').includes('إعادة محاولة')), 'retry surfaced in progress');
ok(!ranges.some(r => r.includes('wasm') || r.startsWith('translator')), 'saved engine files not re-downloaded');
ok(!ranges.some(r => r.includes('lex') && / (0|524288|1048576)-/.test(r)), 'saved lex parts not re-downloaded');
ok(store.has('model.bin') && store.get('model.bin').byteLength === 31561787, 'model assembled complete');
ok(![...store.keys()].some(k => k.includes('.part.')), 'parts cleaned after assembly');
ok(globalThis.ApexBergamot.isDone(), 'done flag set');
console.log('bergamot-resume PASS ' + n + '/' + n);
