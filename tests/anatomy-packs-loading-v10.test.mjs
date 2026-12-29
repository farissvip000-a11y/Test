// Fariss screenshot 2026-12-29: empty model, muscles don't move,
// offline completeness 1/3, manifest/coverage missing.
// Root cause: SW anatomy group held only 3 JSONs; GLB packs were never
// counted nor downloaded by «تنزيل الناقص». Fix: LOD1 packs + JSONs = 26.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('..', import.meta.url).pathname;
const sha = (b) => createHash('sha256').update(b).digest('hex');
const sw = readFileSync(root + 'service-worker.js', 'utf8');
const pre = JSON.parse(sw.match(/const PRECACHE = (\[.*?\]);\n\/\*__\/PRECACHE__\*\//s)[1]);
const anat = pre.filter((e) => e.g === 'anatomy');
assert.equal(anat.length, 26, 'anatomy group = 21 LOD1 + 5 JSON');
assert.equal(anat.filter((e) => e.u.endsWith('-lod1.glb')).length, 21);
for (const n of ['names.json','manifest.json','coverage.json','concepts.json','lower-limb.json'])
  assert.ok(anat.some((e) => e.u.endsWith(n)), n + ' in group');
for (const e of anat) {
  const f = root + e.u.replace('./', '');
  assert.ok(existsSync(f), e.u + ' exists');
  assert.equal(sha(readFileSync(f)), e.h, e.u + ' hash');
}
const vt = readFileSync(root + 'apex-vt.js', 'utf8');
const packs = JSON.parse(vt.match(/const ANAT_PACKS = (\[.*?\]);/s)[1]);
assert.equal(packs.length, 26);
assert.deepEqual(packs.map(p=>p.u).sort(), anat.map(e=>e.u).sort(), 'UI list == SW group');
assert.ok(vt.includes('…/26'), 'truthful denominator');
assert.ok(vt.includes('st.total !== ANAT_PACKS.length'), 'old-SW total guard');
assert.ok(vt.includes('__apexAutoLargeAllowed === false'), 'no cellular full-quality burn');
const gen = readFileSync(root + 'scripts/gen-precache.mjs', 'utf8');
assert.ok(gen.includes("-lod1.glb"), 'generator keeps LOD1 group');
console.log('anatomy-packs-loading-v10 PASS 26/26 group, hashes ok');
