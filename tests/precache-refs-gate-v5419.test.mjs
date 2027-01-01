// Precache reference gate (v5.419): every local file the app references
// (index.html src/href, manifest icons, dynamic script chunks, quoted
// local paths in root JS/HTML) must be either already in the precache
// manifest or listed in scripts/gen-precache.mjs for the next APPROVED
// regeneration. A reference in neither = forgotten file that will fail
// offline => FAIL. This gate never generates precache itself.
import assert from 'node:assert';
import fs from 'node:fs';
import crypto from 'node:crypto';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => fs.readFileSync(root + p, 'utf8');
const exists = (p) => fs.existsSync(root + p);

const manifest = JSON.parse(read('precache-manifest.json'));
const precached = new Set(manifest.map((e) => e.u.replace(/^\.\//, '')));

// gen-precache lists (SHELL/CRITICAL/OPTIONAL/ANATOMY_CORE string literals)
const gen = read('scripts/gen-precache.mjs');
const genList = [...gen.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
// ANATOMY_CORE also expands every anatomy/*-lod1.glb dynamically in
// gen-precache.mjs; mirror that exact rule so the gate tests reality.
if (/readdirSync\(join\(root, 'anatomy'\)\)\.filter\(\(f\) => f\.endsWith\('-lod1\.glb'\)\)/.test(gen)) {
  for (const f of fs.readdirSync(root + 'anatomy').filter((x) => x.endsWith('-lod1.glb')).sort()) {
    genList.push('anatomy/' + f);
  }
}
// gen-precache also walks anatomy/hbd recursively (HBD_ALL); mirror it.
if (/walkHbd\(join\(root, 'anatomy\/hbd'\)/.test(gen)) {
  const walk = (dir, rel) => { for (const f of fs.readdirSync(dir).sort()) { const fp = dir + '/' + f, r = rel + '/' + f; if (fs.statSync(fp).isDirectory()) walk(fp, r); else genList.push(r); } };
  walk(root + 'anatomy/hbd', 'anatomy/hbd');
}
const genSet = new Set(genList);
assert.equal(genList.length, genSet.size,
  'duplicate entries in gen-precache lists: ' +
  genList.filter((x, i) => genList.indexOf(x) !== i).join(', '));
for (const p of genSet) assert.ok(exists(p), 'gen-precache lists missing file: ' + p);
for (const p of precached) assert.ok(genSet.has(p),
  'precache-manifest entry not in gen-precache lists (would vanish on regen): ' + p);

// SW embedded PRECACHE must mirror the manifest exactly
const sw = read('service-worker.js');
const swBlock = sw.match(/const PRECACHE = (\[.*?\]);/s);
assert.ok(swBlock, 'SW PRECACHE block not found');
const swUrls = new Set(JSON.parse(swBlock[1]).map((e) => e.u.replace(/^\.\//, '')));
assert.deepEqual([...swUrls].sort(), [...precached].sort(),
  'service-worker PRECACHE != precache-manifest.json');

// collect references
const refs = new Map(); // path -> Set of referrers
const addRef = (p, from) => {
  if (!p || /^(https?:|data:|blob:|#|\/\/)/.test(p)) return;
  p = p.split(/[?#]/)[0].replace(/^\.\//, '');
  if (!p || p.endsWith('/')) return;
  if (!refs.has(p)) refs.set(p, new Set());
  refs.get(p).add(from);
};
const idx = read('index.html');
for (const m of idx.matchAll(/(?:src|href)="([^"]+)"/g)) addRef(m[1], 'index.html');
const webmanifest = JSON.parse(read('manifest.json'));
for (const icon of webmanifest.icons || []) addRef(icon.src, 'manifest.json');
addRef(webmanifest.start_url, 'manifest.json');
// quoted local paths in root JS/HTML (dynamic loads, chunks, workers)
for (const f of fs.readdirSync(root)) {
  if (!/\.(js|html)$/.test(f) || f === 'pdfjs-src.js' || f === 'service-worker.js') continue;
  const src = read(f);
  for (const m of src.matchAll(/['"`](\.?\/?[A-Za-z0-9_][A-Za-z0-9_./-]*\.(?:js|css|json|html|svg|png|jpg|wasm|glb))['"`]/g)) {
    if (exists(m[1].replace(/^\.\//, ''))) addRef(m[1], f);
  }
}
// known non-precache references, with reason
const ALLOW = new Map([
  ['service-worker.js', 'the worker itself is never precached'],
  ['living-trial/index.html', 'living trial shell is runtime-cached by SW, not precached'],
]);
// Full-quality anatomy packs are intentionally on-demand: LOD1 is the
// precached offline group, while SW runtime-caches /anatomy/*.glb after a
// successful online fetch. Require that handler to exist, not just assume it.
const anatomyRuntimeCached = sw.includes("u.pathname.indexOf('/anatomy/')") &&
  sw.includes('cache.put(bare, res.clone())');
const forgotten = [], pending = [];
for (const [p, from] of refs) {
  if (precached.has(p) || ALLOW.has(p)) continue;
  if (anatomyRuntimeCached && /^anatomy\/[^/]+\.glb$/.test(p) && !p.endsWith('-lod1.glb')) continue;
  if (genSet.has(p)) pending.push(p);
  else forgotten.push(`${p} (from ${[...from].join(', ')})`);
}
assert.deepEqual(forgotten, [],
  'referenced files in NEITHER precache nor gen-precache lists (offline break):\n' + forgotten.join('\n'));

// stale hashes are expected while teams edit pre-approval; report, don't fail
let stale = 0;
for (const e of manifest) {
  const p = e.u.replace(/^\.\//, '');
  if (!exists(p)) continue;
  const h = crypto.createHash('sha256').update(fs.readFileSync(root + p)).digest('hex');
  if (h !== e.h) stale++;
}
const pendingBytes = pending.reduce((a, p) => a + fs.statSync(root + p).size, 0);
console.log(`precache-refs-gate PASS refs=${refs.size} precached=${precached.size} ` +
  `pending-approved-regen=${pending.length} (${pendingBytes}B raw: ${pending.sort().join(', ') || 'none'}) ` +
  `stale-hashes=${stale}`);
