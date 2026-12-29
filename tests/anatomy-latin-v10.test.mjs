import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
globalThis.ApexAnatomyLatin = require('../apex-anatomy-latin.js');
globalThis.ApexAnatomyPeel = require('../apex-anatomy-peel.js');
require('../apex-anatomy-describe.js');
const L = globalThis.ApexAnatomyLatin, D = globalThis.ApexAnatomyDescribe;
let pass=0, fail=0; const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));};
const cases=[['Rectus abdominis muscle','musculus rectus abdominis'],
['External abdominal oblique muscle','musculus obliquus externus abdominis'],
['Internal abdominal oblique muscle','musculus obliquus internus abdominis'],
['Brachial artery','arteria brachialis'],['Median nerve','nervus medianus'],
['Anterior cruciate ligament','ligamentum cruciatum anterius'],
['Posterior cruciate ligament','ligamentum cruciatum posterius'],
['Hip joint','articulatio coxae'],['Femoral vein','vena femoralis'],
['Common carotid artery','arteria carotis communis'],
['Right atrium','atrium dextrum'],['Left ventricle','ventriculus sinister'],
['Superior vena cava','vena cava superior'],
['Abductor digiti minimi of hand','musculus abductor digiti minimi manus'],
['Flexor digitorum superficialis','musculus flexor digitorum superficialis'],
['Extensor carpi ulnaris','musculus extensor carpi ulnaris'],
['Dorsal interossei muscles of hand','musculi interossei dorsales manus'],
['Lumbrical muscles of foot','musculi lumbricales pedis'],
['Anterior branch of obturator nerve','ramus anterior nervi obturatorii'],
['Acromial part of deltoid muscle','pars acromialis musculi deltoidei'],
['Long head of biceps brachii','caput longum musculi bicipitis brachii'],
['Anterior papillary muscle of right ventricle','musculus papillaris anterior ventriculi dextri'],
['Artery of central sulcus','arteria sulci centralis'],
['Ligament of head of femur','ligamentum capitis femoris'],
['Medial meniscus','meniscus medialis'],
['Flexor retinaculum of wrist','retinaculum musculorum flexorum manus'],
['Nerve to piriformis','nervus musculi piriformis'],
['Abducens nerve (VI)','nervus abducens VI'],
['Inferior lobe of left lung','lobus inferior pulmonis sinistri'],
['Sesamoid bones of foot','ossa sesamoidea pedis'],
['External intercostal muscles','musculi intercostales externi'],
['Tensor fasciae latae','musculus tensor fasciae latae'],
['Greater trochanter','trochanter major'],
['Right coronary artery','arteria coronaria dextra'],
['Ascending colon','colon ascendens'],['Kidney','ren'],
['Subacromial bursa','bursa subacromialis'],
['Tendon sheath of extensor carpi ulnaris','vagina tendinis musculi extensoris carpi ulnaris']];
cases.forEach(([en,la])=>ok(L.latinOf(en).latin===la,en+' -> '+L.latinOf(en).latin));
ok(L.latinOf('Femur').derived===false,'femur latin-origin');
const names=JSON.parse(readFileSync(new URL('../anatomy/names.json',import.meta.url)));
const vs=Object.values(names);
const cov=vs.filter(v=>L.latinOf(v.en)).length;
ok(cov===vs.length,'latin for all '+cov+'/'+vs.length);
ok(vs.filter(v=>L.latinOf(v.en).derived).length/vs.length>0.9,'derived >90%');
ok(vs.filter(v=>L.latinOf(v.en).complete).length>=3390,'complete >=3390: '+vs.filter(v=>L.latinOf(v.en).complete).length);
ok(vs.filter(v=>!L.latinOf(v.en).complete).length<=10,'partial <=10 (garbage source names)');
ok(L.latinOf('????????').complete===false && L.latinOf('????????').unresolved.length>0,'garbage name labelled partial');
ok(L.forPart({en:'????????',system:'cardiovascular'}).noteAr.includes('جزئية'),'partial note honest');
ok(L.latinOf('Common carotid artery').basis==='exception','exception basis');
ok(L.latinOf('Femur').basis==='latin-origin','latin-origin basis');
const desc=D.describe({en:'Rectus abdominis muscle',ar:'المستقيمة البطنية',system:'muscles',type:'عضلة',side:'right'});
ok(desc.latin && desc.latin.latin==='musculus rectus abdominis','describe latin');
ok(/طبقة العمق/.test(desc.textAr),'describe tier line');
ok(!/speak-latin/.test(D.renderHTML(desc)),'no pronunciation button (Fariss order)');
console.log(`anatomy-latin: ${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
