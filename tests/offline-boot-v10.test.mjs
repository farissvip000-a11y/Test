// .6 Fariss «أوفلاين وقف»: boot assets must be critical, install must
// precache the app boot set, stale donor must beat offline death, and
// activation must keep one previous shell generation.
import { readFileSync } from 'node:fs';
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const gen = readFileSync(new URL('../scripts/gen-precache.mjs', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL'), name); };
const precache = JSON.parse(sw.match(/const PRECACHE = (\[.*?\]);/s)[1]);
const byU = Object.fromEntries(precache.map((e) => [e.u.slice(2), e.g]));
const boot = [...idx.matchAll(/src="([^"?]+\.js)/g)].map((m) => m[1]);
t('all boot JS critical', boot.every((u) => byU[u] === 'critical'));
t('gen auto-discovers boot assets', gen.includes('BOOT') && gen.includes('OPTIONAL_EFF'));
t('install shell-only, no boot download block', sw.includes('stats.bootMissing = []') && !sw.includes('fetchVerified(e, 1);\n      await taggedPut(c, abs(e.u), res, e.h); stats.downloaded++'));
t('stale donor fallback', sw.includes('findStaleDonor(entry)'));
t('previous shell kept', sw.includes('prevShells'));
t('critical fill deferred 30s', sw.includes('deferBgMs(() => downloadMovementMissing(!!(e.data && e.data.verifyOnly)), 30000)'));
t('app before movement queue', sw.includes('isMovement(a) ? 1 : 0'));
console.log(`offline-boot ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
