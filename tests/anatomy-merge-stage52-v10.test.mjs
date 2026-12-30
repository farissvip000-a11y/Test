// Stage .52 — Arabic UI gate: 59 movements + 11 layer controls
// Arabic-first, English secondary small, RTL vertical sequence,
// heading contrast, no clipping grid.
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const data = JSON.parse(readFileSync(root + 'anatomy/hbd/muscle-movements.json', 'utf8'));
const hbd = readFileSync(root + 'apex-hbd-motion.js', 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
ok(data.movements.length === 59, '59 movements');
ok(data.movements.every(m => /[\u0600-\u06FF]/.test(m.ar)), 'all 59 Arabic');
ok(data.movements.every(m => m.name && m.region), 'English kept secondary');
const layers = [...hbd.matchAll(/\['([^']*[\u0600-\u06FF][^']*)', '([A-Za-z]+)'\]/g)]
  .map(m => m[2]).filter(x => ['Skin','Fat','Fascia','Muscles','Skeleton','Joints',
    'Vessels','Nerves','Organs','Lymph','Depth'].includes(x));
ok(new Set(layers).size === 11, '11 layer controls Arabic: ' + [...new Set(layers)].join(','));
ok(hbd.includes('.hbd-guide{direction:rtl'), 'guide RTL');
ok(hbd.includes('.hbd-choose{direction:rtl}'), 'chooser RTL');
ok(/\.hbd-guide h4\{[^}]*color:#ffffff[^}]*background:#3a2f5c/.test(hbd),
  'heading contrast white on dark violet');
ok(/\.hbd-guide \.en\{[^}]*font-size:11px/.test(hbd), 'English secondary small');
ok(hbd.includes('minmax(150px,1fr)'), 'no-clip responsive chips');
ok(!hbd.includes("'Bones'"), 'core label is Skeleton not Bones');
for (const ar of ['الاستكشاف','الحركة','الدم','الإشارات','دليل عربي','عضلة وحركاتها'])
  ok(hbd.includes(ar), 'Arabic label ' + ar);
console.log(`stage52 ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
