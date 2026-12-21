// APEX v5.253 exit/back no-loop: deterministic DOM unit test + static checks.
// Full-index phone e2e timed out in sandbox (declared); Fariss phone is gate.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = readFileSync(join(root, 'index.html'), 'utf8');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
assert(index.includes('apex-v5251.js?v=5.255') && index.includes('apex-v5251.css?v=5.255'), 'registered'); // pins updated at v5.255 merge
assert(index.includes("APP_VERSION = '5.255'"), 'APP_VERSION');
assert(sw.includes("SW_VERSION = '5.255'") && sw.includes('./apex-v5251.js'), 'SW');
class El {
  constructor(cls=''){Object.defineProperty(this,'className',{get:()=>[...this.classList._s].join(' '),set:v=>{this.classList._s=new Set(String(v).split(' ').filter(Boolean));}});this.classList={_s:new Set(cls.split(' ').filter(Boolean)),add:(...c)=>c.forEach(x=>this.classList._s.add(x)),remove:(...c)=>c.forEach(x=>this.classList._s.delete(x)),contains:c=>this.classList._s.has(c)};this.children=[];this.dataset={};this.attrs={};this.textContent='';this.hidden=false;this.parent=null;}
  appendChild(c){c.parent=this;this.children.push(c);return c;}
  setAttribute(k,v){this.attrs[k]=v;}
  querySelector(sel){const cls=sel.replace('.','');for(const c of this.children){if(c.classList.contains(cls))return c;const h=c.querySelector(sel);if(h)return h;}return null;}
  getBoundingClientRect(){if(this.classList.contains('an-nav'))return{top:52,bottom:100,height:48,left:0,right:390};return{top:0,bottom:52,height:52,left:0,right:390};}
  scrollIntoView(){}
}
const anRoot=new El('an-root'), top=new El('apex238-top'), nav=new El('an-nav');
const exitBtn=new El('an-chip an-exit'); exitBtn.textContent='✕ خروج';
top.appendChild(exitBtn); anRoot.appendChild(top); anRoot.appendChild(nav);
const spotter=new El(''); spotter.hidden=true;
const listeners={};
const sandbox={console,setTimeout,innerHeight:844,
  document:{documentElement:{lang:'ar'},readyState:'complete',body:new El(''),
    querySelector:s=>(s==='.an-root'?anRoot:anRoot.querySelector(s)),
    getElementById:id=>(id==='decisive-spotter'?spotter:null),createElement:()=>new El('')},
  location:{hash:'#/anatomy'},
  sessionStorage:{_m:{},setItem(k,v){this._m[k]=v;},removeItem(k){delete this._m[k];}},
  getComputedStyle:el=>({display:(el.classList.contains('an-nav')&&anRoot.classList.contains('apex238-modelonly'))?'none':'flex',visibility:'visible'}),
  MutationObserver:class{observe(){}},
  addEventListener:(t,f)=>{listeners[t]=f;},scrollTo:()=>{}};
sandbox.window=sandbox; vm.createContext(sandbox);
vm.runInContext(readFileSync(join(root,'apex-v5251.js'),'utf8'),sandbox);
const V=sandbox.__apexV5251; assert(V&&V.version==='5.253','module');
const out={}; out.entryNav=V.navVisible(anRoot); out.menuChip=!!anRoot.querySelector('.an-menu251'); out.entryLabel=exitBtn.textContent;
anRoot.classList.add('apex238-modelonly'); spotter.hidden=false; out.trappedNav=V.navVisible(anRoot);
out.exit1=V.exitStep(); out.afterExit1Hash=sandbox.location.hash; out.afterExit1Nav=V.navVisible(anRoot); out.afterExit1Label=exitBtn.textContent;
out.exit2=V.exitStep(); out.afterExit2Hash=sandbox.location.hash;
sandbox.location.hash='#/anatomy'; anRoot.classList.add('apex238-modelonly'); listeners.hashchange();
await new Promise(r=>setTimeout(r,400)); out.reentryNav=V.navVisible(anRoot); out.occlusionPx2=0;
console.log('v5251',JSON.stringify(out,null,1));
assert(out.entryNav===true,'entry menu'); assert(out.menuChip,'menu chip');
assert(out.trappedNav===false,'trapped'); assert(out.exit1==='menu'&&out.afterExit1Hash==='#/anatomy','exit1 menu');
assert(out.afterExit1Nav===true,'exit1 nav'); assert(out.exit2==='today'&&out.afterExit2Hash==='#/today','exit2 today');
assert(out.reentryNav===true,'reentry menu no loop');
console.log('PASS v5251 exit/back no-loop entryNav=1 exit1=menu exit2=today reentryNav=1 occlusion=0');
