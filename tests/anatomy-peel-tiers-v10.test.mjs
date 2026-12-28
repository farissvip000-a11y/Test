/* تقشير طبقات عمق حقيقية — يتفوق على Medtastic: طبقة كاملة بتصنيف
   تشريحي، معاينة، عدّاد، منطقة، استعادة. بيانات حقيقية من names.json. */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const peel = require('../apex-anatomy-peel.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

/* تصنيف كتابي معروف */
const T = [
  ['External abdominal oblique muscle', 1], ['Internal abdominal oblique muscle', 2],
  ['Transversus abdominis muscle', 3], ['Rectus abdominis muscle', 1],
  ['Gluteus maximus muscle', 1], ['Gluteus medius muscle', 2], ['Gluteus minimus muscle', 3],
  ['Gastrocnemius', 1], ['Soleus muscle', 2], ['Tibialis posterior muscle', 3],
  ['Flexor digitorum superficialis', 2], ['Flexor digitorum profundus', 3],
  ['Multifidus lumborum muscle', 4], ['Antebrachial fascia', 0],
  ['Subacromial bursa', 0], ['Calcaneal tendon', 0],
];
T.forEach(([n, t]) => ok(peel.tierOf(n) === t, n + ' tier ' + t + ' got ' + peel.tierOf(n)));

/* تغطية المصدر الحقيقي: كل عضلة حقيقية مصنّفة بقاعدة */
const names = JSON.parse(readFileSync(new URL('../anatomy/names.json', import.meta.url)));
const mus = Object.values(names).filter(v => v.system === 'muscles');
const trueM = mus.filter(m => peel.tierOf(m.en) > 0);
ok(trueM.length >= 450, 'true muscles >=450: ' + trueM.length);
ok(trueM.every(m => peel.classifiedByRule(m.en)), '100% classified by rule');

/* محرك على أجزاء اصطناعية بمواضع */
const mk = (en, y, x = 0.1) => ({ name: en, en, ar: '', layer: 'muscles',
  visible: true, center: [x, y, 0.1], radius: 0.05, bbox: { a: [0, y - .05, 0], b: [.2, y + .05, .2] } });
const parts = [
  mk('Rectus abdominis muscle', 0.9), mk('External abdominal oblique muscle', 0.9),
  mk('Internal abdominal oblique muscle', 0.9), mk('Transversus abdominis muscle', 0.9),
  mk('Multifidus lumborum muscle', 0.9), mk('Antebrachial fascia', 0.9),
  mk('Gastrocnemius', 0.2), mk('Soleus muscle', 0.2),
];
const e = peel.create(parts, {});
let pv = e.preview();
ok(pv.tier === 1 && pv.next.length === 3, 'preview tier1 x3: ' + JSON.stringify(pv.next.map(n => n.en)));
let r = e.peelLayer();
ok(r.ok && r.changed.length === 3, 'peel layer1 removes 3');
ok(parts.find(p => p.en.startsWith('Internal')).visible, 'tier2 stays');
ok(!parts.find(p => p.en.startsWith('Rectus')).visible, 'tier1 gone');
ok(parts.find(p => p.en.includes('fascia')).visible, 'fascia never peeled');
r = e.peelLayer();
ok(r.ok && r.changed.length === 2, 'peel tier2 x2 (internal oblique+soleus)');
let st = e.status();
ok(st.layers === 2 && st.peeled === 5 && st.remaining === 2, 'counter: ' + st.textAr);
r = e.unpeel(false);
ok(r.ok && parts.find(p => p.en.startsWith('Internal')).visible, 'unpeel restores tier2');
r = e.peelToTier(4);
ok(r.ok && !parts.find(p => p.en.startsWith('Transversus')).visible, 'peelToTier4');
ok(parts.find(p => p.en.startsWith('Multifidus')).visible, 'deepest remains');
r = e.unpeel(true);
ok(r.ok && e.counts().peeled === 0 && e.counts().remaining === 7, 'unpeel all');
/* منطقة: الطرف السفلي فقط */
e.setRegion('lower');
pv = e.preview();
ok(pv.next.every(n => /Gastrocnemius/.test(n.en)), 'region lower preview: ' + pv.messageAr);
r = e.peelLayer();
ok(r.changed.length === 1 && parts.find(p => p.en.startsWith('Rectus')).visible, 'region peel only lower');
e.unpeel(true); e.setRegion('all');
r = e.peelOne();
ok(r.ok && r.changed.length === 1, 'peel one');
console.log(`anatomy-peel-tiers: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
