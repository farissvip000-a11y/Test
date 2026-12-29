// v10 old-browser conflict (Fariss 2026-12-29 «المتصفح القديم بتعارض مع
// الحالي»): one build must never mix with another build's caches/handlers.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const sw = readFileSync(root + 'service-worker.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const core = readFileSync(root + 'apex-core.js', 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Navigation serves network shell only when its build == SW_VERSION.
ok(sw.includes('m[1] === SW_VERSION'), 'nav build match gate');
ok(sw.includes('if (hit) return hit;'), 'mismatched shell falls back to consistent cache');
// No unverified any-cache serving anywhere in fetch handler.
ok(!sw.includes('caches.match(r,'), 'no caches.match(request) unverified serving');
// Activate deletes old generations unconditionally (not only if complete).
ok(!/if \(complete\) \{\s*\n\s*const keep/.test(sw), 'old-cache deletion not gated on complete');
ok(sw.includes("k.indexOf('apex2-') === 0) && !keep.has(k)"), 'old apex2 generations deleted');
// Optional stable cache pruned to current manifest.
ok(sw.includes("PRECACHE.filter((e) => e.g === 'optional')"), 'optional prune to manifest');
// Exactly one controllerchange reload owner (index head), exam deferral.
ok((idx.match(/addEventListener\('controllerchange'/g) || []).length === 1, 'one controllerchange in index');
ok(idx.includes("exams\\/take\\/"), 'exam deferral in owner');
ok(!idx.includes('zb-sw-update'), 'no floating update banner button');
ok(!core.includes('if (apexUpdateAccepted) { safeReload()'), 'core reload handler removed');
ok(core.includes('getRegistration()'), 'core reuses head registration');
// Anatomy/share/meta caches survive activation cleanup.
ok(sw.includes('ANATOMY_CACHE, SHARE_CACHE'), 'anatomy+share kept');
console.log(`old-browser-conflict-v10 PASS ${n}/${n}`);
