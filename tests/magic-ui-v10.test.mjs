// magic-ui-v10 — Fariss 2027-01-01: Instagram reel DhVn8MOJDdI
// (Magic UI 150+ components) applied calmly on Test, CSS-only.
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../apex-ui-v5419.css', import.meta.url), 'utf8');
const sec = css.slice(css.indexOf('27) Magic UI'));
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n); };
t('section present', sec.length > 800);
t('dot pattern hero', /radial-gradient\(circle at 18% 12%/.test(sec));
t('aurora background', /apex-aurora 14s/.test(sec));
t('shine beam border', /apex-shine-beam 7s/.test(sec));
t('aurora text', /background-clip:text/.test(sec));
t('shine button', /btn\.primary::after/.test(sec));
t('magic card glow', /\.card\{background-image:radial-gradient/.test(sec));
t('animated list', /apex-list-in/.test(sec) && /nth-child\(5\)/.test(sec));
t('number ticker stat tabular', /\.stat b\{font-variant-numeric:tabular-nums/.test(sec));
t('anatomy excluded', (sec.match(/body:not\(\.anatomy-route\)/g) || []).length >= 10);
t('reduced motion respected', /prefers-reduced-motion:reduce/.test(sec));
t('no loud colors', !/#00ffff|#ff00ff/i.test(sec));
t('nothing hidden except reduced-motion shine', (sec.match(/display:none/g) || []).length === 1);
console.log(`magic-ui ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
