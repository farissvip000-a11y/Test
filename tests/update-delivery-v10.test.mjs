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

let pass = 0;
const ok = (c, m) => { assert.ok(c, m); pass++; };

// Unique build suffix: cache names differ per publish, app version stays 10.
const v = (sw.match(/const SW_VERSION = '([0-9.]+)'/) || [])[1];
ok(/^10\.\d{8}\.\d+$/.test(v || ''), 'SW_VERSION has unique build suffix: ' + v);
ok(sw.includes("'apex-shell-v' + SW_VERSION"), 'shell cache name is build-versioned');
ok(sw.includes("'apex-critical-v' + SW_VERSION"), 'critical cache name is build-versioned');

// gen-precache auto-bumps the suffix on every publish generation.
ok(gen.includes('SW_VERSION ->'), 'gen-precache auto-bumps SW build suffix');

// Update check must bypass the HTTP cache for the SW script.
ok(core.includes("register('service-worker.js', { updateViaCache: 'none' })"),
  'register uses updateViaCache none');

// Check throttle at most 60s (was 300000).
const throttle = +(core.match(/Date\.now\(\) - last < (\d+)\) return/) || [])[1];
ok(throttle > 0 && throttle <= 60000, 'update check throttle <=60s: ' + throttle);

// Reload guard is a timestamp window, not once-per-session.
ok(core.includes("Date.now() - lastReload > 30000"), 'reload guard is timestamp-based');
ok(!core.includes("sessionStorage.setItem('apex-sw-reloaded', '1')"),
  'no once-per-session reload flag in core');

// Precache entry for the changed critical file matches its real hash.
import { createHash } from 'node:crypto';
const man = JSON.parse(readFileSync(join(root, 'precache-manifest.json'), 'utf8'));
const coreEntry = man.find((e) => e.u === './apex-core.js');
const coreHash = createHash('sha256').update(readFileSync(join(root, 'apex-core.js'))).digest('hex');
assert.equal(coreEntry.h, coreHash); pass++;
ok(sw.includes(coreHash), 'SW precache carries the new apex-core hash');
assert.equal(man.length, 141); pass++;
assert.equal(man.filter((e) => e.g === 'anatomy').length, 26); pass++;

console.log('update-delivery-v10 PASS', pass, 'SW_VERSION', v);
