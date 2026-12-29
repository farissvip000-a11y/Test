// Stage 2 deletion contract (Fariss «نفذ» 2026-12-30): «هيكل الحركة»
// (apex-skeleton-core.js) is deleted from the roots — file, loader,
// precache entry and bar entry — not hidden. Bones live in the
// «الحركة المتناسقة» studio instead (Explore Bones layer + Move),
// proven in tests/anatomy-skeleton-merged-phone-v10.test.mjs.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : (fail++, console.log('FAIL', name)); };
const read = (p) => readFileSync(join(root, p), 'utf8');

ok('apex-skeleton-core.js file deleted', !existsSync(join(root, 'apex-skeleton-core.js')));
ok('index.html does not load it', !read('index.html').includes('apex-skeleton-core'));
ok('index.html has no skeleton entry label', !read('index.html').includes('هيكل الحركة'));
ok('gen-precache does not ship it', !read('scripts/gen-precache.mjs').includes('apex-skeleton-core'));
ok('service-worker precache does not ship it', !read('service-worker.js').includes('apex-skeleton-core'));
ok('precache-manifest does not ship it', !read('precache-manifest.json').includes('apex-skeleton-core'));
ok('hbd studio entry remains the one movement entry',
  read('index.html').includes('apex-hbd-motion.js') &&
  read('apex-hbd-motion.js').includes('الحركة المتناسقة'));
console.log(`skeleton-core-deleted ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
