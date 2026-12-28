import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
globalThis.ApexAnatomyLatin = require('../apex-anatomy-latin.js');
globalThis.ApexAnatomyPeel = require('../apex-anatomy-peel.js');
require('../apex-anatomy-describe.js');
const L = globalThis.ApexAnatomyLatin, D = globalThis.ApexAnatomyDescribe;
let pass=0, fail=0; const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));};
const cases=[['Rectus abdominis muscle','musculus rectus abdominis'],
['External abdominal oblique muscle','musculus externus obliquus abdominis'],
['Brachial artery','arteria brachialis'],['Median nerve','nervus medianus'],
['Anterior cruciate ligament','ligamentum anterior cruciatum'],
['Hip joint','articulatio coxae'],['Femoral vein','vena femoralis'],
['Common carotid artery','arteria communis carotis']];
cases.forEach(([en,la])=>ok(L.latinOf(en).latin===la,en+' -> '+L.latinOf(en).latin));
ok(L.latinOf('Femur').derived===false,'femur latin-origin');
const names=JSON.parse(readFileSync(new URL('../anatomy/names.json',import.meta.url)));
const vs=Object.values(names);
const cov=vs.filter(v=>L.latinOf(v.en)).length;
ok(cov===vs.length,'latin for all '+cov+'/'+vs.length);
ok(vs.filter(v=>L.latinOf(v.en).derived).length/vs.length>0.6,'derived >60%');
const desc=D.describe({en:'Rectus abdominis muscle',ar:'المستقيمة البطنية',system:'muscles',type:'عضلة',side:'right'});
ok(desc.latin && desc.latin.latin==='musculus rectus abdominis','describe latin');
ok(/طبقة العمق/.test(desc.textAr),'describe tier line');
ok(!/speak-latin/.test(D.renderHTML(desc)),'no pronunciation button (Fariss order)');
console.log(`anatomy-latin: ${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
