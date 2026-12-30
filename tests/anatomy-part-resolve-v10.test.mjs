// Fariss device 2026-12-30 .23: sternocostal head said غير موجودة + card/list overlap.
import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const root = new URL('..', import.meta.url).pathname;
const src = readFileSync(root+'apex-hbd-motion.js','utf8');
const idSrc = readFileSync(root+'apex-identity-search.js','utf8');
const data = JSON.parse(readFileSync(root+'anatomy/hbd/muscle-movements.json','utf8'));
const sb = { console, Promise, Event: class {}, setInterval:()=>0, setTimeout, clearTimeout,
  MutationObserver: class{observe(){}disconnect(){}},
  document:{querySelector:()=>null,createElement:()=>({style:{},appendChild(){},setAttribute(){},classList:{add(){},remove(){}}}),head:{appendChild(){}},body:{classList:{contains:()=>false,add(){},remove(){}}}},
  localStorage:{getItem:()=>null,setItem(){}}, sessionStorage:{getItem:()=>null,setItem(){}},
  navigator:{}, location:{hash:''}, fetch:()=>Promise.reject(new Error('x')), addEventListener(){}, dispatchEvent(){} };
sb.window=sb; sb.globalThis=sb;
vm.runInNewContext(idSrc,sb); vm.runInNewContext(src,sb);
const H=sb.APEX_HBD; let p=0,f=0; const ok=(c,m)=>{c?p++:(f++,console.log('FAIL',m))};
const name='Sternocostal head of pectoralis major muscle';
for (const c of [
  {entityId:null,side:'right',name},
  {entityId:'atlas:STALE',side:'right',name},
  {entityId:'muscle:pectoralis-major',side:'right',name},
  {entityId:'muscle:lower-pectoralis-major',side:'left',name},
]) { const r=H.resolveContract(data,c);
  ok(r&&r.name==='Lower pectoralis major'&&r.moves.length>0&&r.side===c.side, JSON.stringify(c)+' -> '+(r&&r.name)); }
const g=H.matchMuscle(data,'Costal part of pectoralis major muscle');
ok(g&&(g.parts||g.moves),'generic part-of resolves to parent');
ok(H.matchMuscle(data,'nonexistent xyz')===null,'unknown still honest null');
ok(src.includes('body.apex-hbd-open .an-card'),'one-panel CSS hides atlas card');
ok(src.includes("classList.add('apex-hbd-open')")&&src.includes("classList.remove('apex-hbd-open')"),'panel class add/remove');
ok(!src.includes('rgba(18,13,32,.97)'),'chooser opaque');

// Wide sample: every atlas muscle name, stale entityId must never veto.
const names = JSON.parse(readFileSync(root+'anatomy/names.json','utf8'));
let tot=0, res=0; const un=[];
for (const k of Object.keys(names)) { const m=names[k];
  if (!m.en || !/muscle|عضل/.test((m.system||'')+' '+(m.type||''))) continue;
  tot++; const r=H.resolveContract(data,{entityId:'atlas:STALE',side:m.side||null,name:m.en});
  if (r) res++; else un.push(m.en);
}
console.log('wide atlas muscles resolved', res+'/'+tot, 'unresolved sample', un.slice(0,8));
ok(res/tot > 0.85, 'wide sample >85% resolve');
const inf=H.resolveContract(data,{entityId:'atlas:STALE',side:'right',name:'Infraspinatus muscle'});
ok(inf&&inf.name==='Infraspinatus'&&inf.moves.length>0,'Infraspinatus muscle resolves with movements');

console.log(`part-resolve ${p}/${p+f}`); process.exit(f?1:0);
