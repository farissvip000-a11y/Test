// movement-offline-1s-v10: Fariss 2026-12-30 «الحركات كلها دايرة نت
// عايزها أوفلاين» + «الحركة تشتغل في ثانية أقصى شيء». Every file under
// anatomy/hbd (both engines, all atlas layers .0/.1/.2, figures, names,
// lazy chunks, fonts) must be critical precache: downloaded once with
// the update, then all 59 movements work fully offline. Tap budget:
// core prewarms at chooser open, frame-rate polling, fast mode re-click.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const appDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(appDir, p), 'utf8');
const man = JSON.parse(read('precache-manifest.json'));
const byU = new Map(man.map((e) => [e.u, e]));
function walk(dir, rel) {
  const out = [];
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f), r = rel + '/' + f;
    if (statSync(p).isDirectory()) out.push(...walk(p, r));
    else out.push('./' + r);
  }
  return out;
}
const hbd = walk(join(appDir, 'anatomy/hbd'), 'anatomy/hbd');
assert.ok(hbd.length >= 98, 'hbd files discovered: ' + hbd.length);
for (const u of hbd) {
  const e = byU.get(u);
  assert.ok(e, u + ' precached (offline)');
  assert.equal(e.g, 'critical', u + ' critical (downloaded with update)');
}
const gen = read('scripts/gen-precache.mjs');
assert.match(gen, /HBD_ALL = walkHbd/, 'gen auto-discovers every hbd file');
assert.match(gen, /\.\.\.HBD_ALL/, 'all hbd files critical in gen');
const hbdJs = read('apex-hbd-motion.js');
assert.match(hbdJs, /function prewarmCore/, 'prewarm helper');
assert.match(hbdJs, /function openChooser\(panel, preselect\) \{\s*\n\s*prewarmCore\(panel\);/,
  'core prewarms when chooser opens, before movement tap');
assert.match(hbdJs, /setTimeout\(tick, 16\)/, 'frame-rate play polling (≤1s budget)');
const ident = read('apex-identity-search.js');
assert.match(ident, /lastModeClick > 250/, 'fast Move re-click (≤1s budget)');
console.log('movement-offline-1s-v10 PASS (' + hbd.length + ' hbd files critical)');
