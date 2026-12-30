/* P1 cycle 5 — honest local performance measurement.
   Sizes from precache-manifest.json (real bytes + gzip), search
   index build/query timing in Node. NO device FPS/load claim:
   Fariss's Infinix numbers can only come from his device. */
import { readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
const root = new URL('..', import.meta.url).pathname;
const require = createRequire(import.meta.url);
const manifest = JSON.parse(readFileSync(root + 'precache-manifest.json', 'utf8'));
const entries = Array.isArray(manifest) ? manifest : (manifest.entries || manifest.files || []);
const groups = {};
for (const e of entries) {
  const g = groups[e.g] = groups[e.g] || { files: 0, bytes: 0, gzipBytes: 0 };
  g.files++; g.bytes += e.s || 0; g.gzipBytes += e.gz || 0;
}
const keyFiles = ['index.html', 'apex-vt.js', 'apex-anatomy-studio.js', 'apex-hbd-motion.js',
  'apex-identity-search.js', 'apex-library.js', 'apex-anatomy-overlay.js',
  'anatomy/names.json', 'anatomy/hbd/muscle-movements.json', 'service-worker.js'];
const files = keyFiles.map((f) => {
  const buf = readFileSync(root + f);
  return { file: f, bytes: buf.length, gzipBytes: gzipSync(buf).length };
});
const S = require(root + 'apex-identity-search.js');
const names = JSON.parse(readFileSync(root + 'anatomy/names.json', 'utf8'));
const data = JSON.parse(readFileSync(root + 'anatomy/hbd/muscle-movements.json', 'utf8'));
let t0 = performance.now();
const idx = S.buildEntries(names, data);
const buildMs = performance.now() - t0;
const queries = ['pectoralis major', 'biceps brachii', 'deltoid', 'Pec', 'عضلة صدرية', 'ذات الرأسين'];
const search = queries.map((q) => {
  const times = [];
  for (let i = 0; i < 20; i++) {
    t0 = performance.now(); S.searchEntries(idx.entries, q, 12); times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  return { q, medianMs: +times[10].toFixed(2), maxMs: +times[19].toFixed(2),
    first: S.searchEntries(idx.entries, q, 12)[0]?.entityId };
});
console.log(JSON.stringify({
  build: JSON.parse(readFileSync(root + 'build.json', 'utf8')),
  precacheGroups: groups,
  precacheTotalBytes: Object.values(groups).reduce((a, g) => a + g.bytes, 0),
  keyFiles: files,
  searchIndex: { entries: idx.entries.length, identities: idx.identityCount,
    atlas: idx.atlasCount, buildMsNode: +buildMs.toFixed(1), search },
  honesty: 'Node/headless timings only. Device FPS, load and switch latency on Fariss Infinix NOTE 50 Pro: NOT measured, not claimed.',
}, null, 1));
