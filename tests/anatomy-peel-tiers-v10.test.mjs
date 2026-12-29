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
ok(trueM.length === 462, 'true muscles =462: ' + trueM.length);
ok(peel.tierOf('Tensor fasciae latae') === 1, 'tensor fasciae latae is a true superficial muscle');
ok(peel.tierOf('Extensor carpi ulnaris') === 1, 'ECU superficial dorsal forearm');
ok(peel.tierOf('Anconeus muscle') === 1, 'anconeus superficial');
ok(peel.tierOf('Quadratus plantae muscle') === 2, 'plantar layer 2');
ok(peel.tierOf('Flexor hallucis brevis') === 3, 'plantar layer 3');
ok(peel.tierOf('Adductor pollicis') === 3, 'deep palmar');
ok(peel.tierOf('Opponens pollicis muscle') === 3, 'deep thenar');
ok(peel.tierOf('Pronator teres') === 1 && peel.tierOf('Deep head of pronator teres') === 2, 'pronator heads');
const tierCounts = {}; trueM.forEach(m => tierCounts[peel.tierOf(m.en)] = (tierCounts[peel.tierOf(m.en)] || 0) + 1);
console.log('tier counts', tierCounts);
ok(trueM.every(m => peel.regionOfName(m.en)), 'region by name for all 462');
ok(peel.regionOfName('Flexor digitorum superficialis') === 'upper', 'hand flexor upper despite hanging hand');
ok(peel.regionOfName('Flexor digitorum longus') === 'lower', 'leg flexor lower');
ok(peel.tierReason('Rectus abdominis muscle').ruled, 'tier reason ruled');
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
/* تجميع شبكات بنفس الاسم + استعادة لا تعلق + معاينة غنية */
const dup = [mk('Rectus abdominis muscle', 0.9), mk('Rectus abdominis muscle', 0.9),
  mk('Transversus abdominis muscle', 0.9)];
const e2 = peel.create(dup, {});
let pv2 = e2.preview();
ok(pv2.next.length === 1 && pv2.remainingAfter === 1 && pv2.regionCounts.total.all === 2, 'preview grouped + counts');
let r2 = e2.peelLayer();
ok(r2.changed.length === 1 && dup.every(p => p.en.startsWith('Transversus') || !p.visible), 'duplicate meshes peeled together');
dup[0].visible = true; dup[1].visible = true; /* إظهار يدوي */
r2 = e2.unpeel(false);
ok(r2.ok && e2.counts().layers === 0, 'unpeel does not stick after manual re-show');
r2 = e2.peelToTier(4);
ok(r2.ok && r2.messageAr.includes('طبقات'), 'peelToTier multi-tier label: ' + r2.messageAr);
ok(e2.stack()[0].tiers.length >= 2, 'stack tiers preserved');
const restored = e2.restoreStack([{ tier: 9, region: 'bogus', names: ['Rectus abdominis muscle', 'Rectus abdominis muscle', 'Nope', 42] }]);
ok(restored === 1 && e2.stack()[0].names.length === 1 && e2.stack()[0].tier === 4, 'restoreStack validates/dedupes/clamps');
console.log(`anatomy-peel-tiers: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
