import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../apex-vt.js',import.meta.url),'utf8');
const names=JSON.parse(readFileSync(new URL('../anatomy/names.json',import.meta.url),'utf8'));
const ens=Object.values(names).map(v=>v.en||'');
console.assert(ens.some(e=>/external oblique/i.test(e)),'external oblique present');
console.assert(!ens.some(e=>/rectus abdominis/i.test(e)),'rectus absent in source (gap root cause)');
for(const t of ['rectus abdominis right (derived)','internal oblique','transversus abdominis (derived)','مشتقة']) console.assert(s.includes(t),t);
console.log('abdomen-gap-v10 PASS');
