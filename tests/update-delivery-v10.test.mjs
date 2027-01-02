// update-delivery-v10.test.mjs — Fariss «ما وصلني» 2026-12-29.
// Published Test updates were live on Pages but not reaching his device:
// plain SW_VERSION '10' reused the live shell/critical cache names for
// every same-day publish, the SW script check reused the HTTP cache
// (GitHub Pages max-age), checks were throttled 5 minutes, and a
// once-per-session reload flag blocked the second publish's reload.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
const core = readFileSync(join(root, 'apex-core.js'), 'utf8');
const gen = readFileSync(join(root, 'scripts/gen-precache.mjs'), 'utf8');
const idx = readFileSync(join(root, 'index.html'), 'utf8');

let pass = 0;
const ok = (c, m) => { assert.ok(c, m); pass++; };

// Unique build suffix: cache names differ per publish, app version stays 10.
const v = (sw.match(/const SW_VERSION = '([0-9.]+)'/) || [])[1];
ok(/^10\.\d{8}\.\d+$/.test(v || ''), 'SW_VERSION has unique build suffix: ' + v);
ok(sw.includes("'apex2-shell-v' + SW_VERSION"), 'shell cache name is build-versioned');
ok(sw.includes("'apex2-critical-v2'"), '.44 critical cache stable so movement core survives/resumes across publishes');
ok(sw.includes('isMovement'), '.44 movement core identified for separate status');
ok(sw.includes('downloadMovementMissing'), '.44 movement core resumable background download');
ok(sw.includes("const required = PRECACHE.filter((e) => e.g === 'shell');"), '.45 shell-only activation (Fariss التحديث 39 للآن)');
ok(sw.includes('Math.min(900000'), '.46 fetch timeout assumes ~0.5KB/s worst case');
ok(!sw.includes('caches.delete(CACHES.shell)'), '.46 failed install KEEPS shell cache so retry resumes hash-verified files');
ok(sw.includes('ONE lane'), '.46 shell downloads single-lane, never splits Zain link');
ok(sw.includes('deferBg'), '.46 background downloads deferred behind update install');
ok(core.includes('setTimeout(sendCacheMsgs, 90000)'), '.46 page delays background cache msgs 90s, update check first');
ok(sw.includes('apex-cache-critical'), '.45 page/SW critical background message');
ok(core.includes('apex-cache-critical'), '.45 page requests critical background download');

// gen-precache auto-bumps the suffix on every publish generation.
ok(gen.includes('SW_VERSION ->'), 'gen-precache auto-bumps SW build suffix');

// Update check must bypass the HTTP cache for the SW script.
ok(core.includes("register('service-worker.js', { updateViaCache: 'none' })"),
  'register uses updateViaCache none');

// Check throttle at most 60s (was 300000).
const throttle = +(core.match(/Date\.now\(\) - last < (\d+)\) return/) || [])[1];
ok(throttle > 0 && throttle <= 60000, 'update check throttle <=60s: ' + throttle);

// Reload guard is a timestamp window, not once-per-session.
ok(idx.includes("30000-(Date.now()-last)"), 'reload guard is timestamp-based (single head owner, old-browser fix)');
ok(!core.includes("sessionStorage.setItem('apex-sw-reloaded', '1')"),
  'no once-per-session reload flag in core');

// Precache entry for the changed critical file matches its real hash.
import { createHash } from 'node:crypto';
const man = JSON.parse(readFileSync(join(root, 'precache-manifest.json'), 'utf8'));
const coreEntry = man.find((e) => e.u === './apex-core.js');
const coreHash = createHash('sha256').update(readFileSync(join(root, 'apex-core.js'))).digest('hex');
assert.equal(coreEntry.h, coreHash); pass++;
ok(sw.includes(coreHash), 'SW precache carries the new apex-core hash');
assert.equal(man.length, 284); // 20270101.32 +7 apex-real100 batch files (optional, lazy) // 20270101.14 +apex-ocr-offline.js // 20270101.2 +apex-bergamot.js // .38 HBD all critical; .14 +zolai-greeting.opus; .19 +apex-audio-persistent.js; .21 +3 term chunks (structures/medical2/general); .23 +26 GitHub dictionary letter shards + attribution pass++;
assert.equal(man.filter((e) => e.g === 'anatomy').length, 26); pass++;

// Delivery fix 3 (Fariss «ما وصلني لسه»): no banner-hold deadlock.
ok(!sw.includes('waitForHold(4000)'), 'install does not hold for banner');
ok(sw.includes('await self.skipWaiting();'), 'install activates immediately');
ok(!core.includes("postMessage({ type: 'apex-update-hold' })"), 'page never holds update');
ok(core.includes('build.json?probe='), 'tiny build probe while app open');
ok(sw.includes('apex-retry='), 'hash/HTTP install failure retries cache-busted');
ok(sw.includes('netShell'), 'navigation background-stores fresh shell');
const bj = JSON.parse(readFileSync(join(root, 'build.json'), 'utf8'));
ok(bj.build === v, 'build.json matches SW_VERSION');
ok(man.some((e) => e.u === './build.json' && e.g === 'shell'), 'build.json precached in shell');

console.log('update-delivery-v10 PASS', pass, 'SW_VERSION', v);

ok(sw.includes("'apex2-optional-v2'"), 'optional cache generation changed');
ok(sw.includes("'apex2-meta-v2'"), 'meta cache generation changed');
ok(!sw.includes('Array.from({ length: 6 }'), '.46 no parallel install lanes splitting Zain');
console.log('cache-generation PASS');
