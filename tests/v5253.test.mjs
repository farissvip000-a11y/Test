// APEX v5.253 EMERGENCY freeze regression test — version pins updated to
// v5.255 at merge (team-offline v5253-v5255); freeze-fix assertions unchanged.
// APEX v5.253 EMERGENCY freeze regression test.
// v5.252 froze Fariss's phone: body MutationObserver -> ensureChips ->
// syncExit unconditionally wrote x.textContent; that write is a childList
// mutation, so the observer re-fired forever (microtask loop).
// This test simulates a REAL observer: every textContent write enqueues a
// mutation that re-invokes the observer callback. Old code = unbounded
// writes; fixed code must converge with bounded writes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = readFileSync(join(root, 'index.html'), 'utf8');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
const src = readFileSync(join(root, 'apex-v5251.js'), 'utf8');
assert(index.includes('apex-v5251.js?v=5.255'), 'script registered v5.253');
assert(index.includes("APP_VERSION = '5.255'"), 'APP_VERSION 5.253');
assert(sw.includes("SW_VERSION = '5.255'") && sw.includes('./apex-v5251.js'), 'SW cache v5.253');
assert(!/x\.textContent = menu/.test(src), 'no unconditional textContent write remains');

let writes = 0, observerCb = null, pending = [];
class El {
  constructor(cls=''){
    Object.defineProperty(this,'className',{get:()=>[...this.classList._s].join(' '),set:v=>{this.classList._s=new Set(String(v).split(' ').filter(Boolean));}});
    this.classList={_s:new Set(cls.split(' ').filter(Boolean)),add:(...c)=>c.forEach(x=>this.classList._s.add(x)),remove:(...c)=>c.forEach(x=>this.classList._s.delete(x)),contains:c=>this.classList._s.has(c)};
    this.children=[];this.dataset={};this.attrs={};this._text='';this.hidden=false;this.parent=null;
  }
  get textContent(){return this._text;}
  set textContent(v){ writes++; this._text=String(v);
    // REAL DOM semantics: writing textContent is a childList mutation.
    pending.push({type:'childList',target:this}); }
  appendChild(c){c.parent=this;this.children.push(c);pending.push({type:'childList',target:this});return c;}
  setAttribute(k,v){this.attrs[k]=v;}
  getAttribute(k){return k in this.attrs?this.attrs[k]:null;}
  closest(sel){let n=this;while(n){for(const s of sel.split(','))if(n.classList&&n.classList.contains(s.trim().replace('.','')))return n;n=n.parent;}return null;}
  querySelector(sel){const cls=sel.replace('.','');for(const c of this.children){if(c.classList.contains(cls))return c;const h=c.querySelector(sel);if(h)return h;}return null;}
  getBoundingClientRect(){if(this.classList.contains('an-nav'))return{top:52,bottom:100,height:48,left:0,right:390};return{top:0,bottom:52,height:52,left:0,right:390};}
  scrollIntoView(){}
}
const anRoot=new El('an-root'), top=new El('apex238-top'), nav=new El('an-nav');
const exitBtn=new El('an-chip an-exit'); exitBtn._text='✕ خروج';
top.appendChild(exitBtn); anRoot.appendChild(top); anRoot.appendChild(nav);
const spotter=new El(''); spotter.hidden=true;
const listeners={};
const sandbox={console,setTimeout,innerHeight:844,
  document:{documentElement:{lang:'ar'},readyState:'complete',body:new El(''),
    querySelector:s=>(s==='.an-root'?anRoot:anRoot.querySelector(s)),
    getElementById:id=>(id==='decisive-spotter'?spotter:null),createElement:()=>new El('')},
  location:{hash:'#/anatomy'},
  sessionStorage:{_m:{},setItem(k,v){this._m[k]=v;},removeItem(k){delete this._m[k];}},
  localStorage:{_m:{},getItem(k){return this._m[k]||null;},setItem(k,v){this._m[k]=v;}},
  getComputedStyle:el=>({display:(el.classList.contains('an-nav')&&anRoot.classList.contains('apex238-modelonly'))?'none':'flex',visibility:'visible'}),
  MutationObserver:class{constructor(cb){observerCb=cb;}observe(){}disconnect(){observerCb=null;}},
  addEventListener:(t,f)=>{listeners[t]=f;},scrollTo:()=>{}};
sandbox.window=sandbox; vm.createContext(sandbox);
vm.runInContext(src,sandbox);
const V=sandbox.__apexV5251; assert(V&&V.version==='5.253','module v5.253');

// Storm simulation: deliver mutations like a browser (microtask batches),
// letting the module's 60ms coalescing run. Count total writes.
async function storm(rounds){
  for(let i=0;i<rounds;i++){
    if(pending.length&&observerCb){const batch=pending;pending=[];observerCb(batch);}
    await new Promise(r=>setTimeout(r,70));
    if(!pending.length) break;
  }
}
const w0=writes;
await storm(30);
const stormWrites=writes-w0;
console.log('v5253 stormWrites=',stormWrites,'pendingLeft=',pending.length,'label=',exitBtn.textContent);
assert(stormWrites<=5,'observer converges: bounded writes, got '+stormWrites);
assert(pending.length===0,'no perpetual mutation queue');

// Exit path still works after the fix.
anRoot.classList.add('apex238-modelonly'); spotter.hidden=false;
assert(V.navVisible(anRoot)===false,'trapped state');
assert(V.exitStep()==='menu'&&sandbox.location.hash==='#/anatomy','exit1 -> menu, stays');
assert(V.navVisible(anRoot)===true,'menu visible after exit1');
assert(V.exitStep()==='today'&&sandbox.location.hash==='#/today','exit2 -> today');
sandbox.location.hash='#/anatomy'; anRoot.classList.add('apex238-modelonly'); listeners.hashchange();
await new Promise(r=>setTimeout(r,400));
assert(V.navVisible(anRoot)===true,'reentry starts at menu, no loop');
await storm(30);
assert(pending.length===0,'still converged after reentry');
console.log('PASS v5253 freeze-fix stormWrites='+stormWrites+' exit1=menu exit2=today reentryNav=1 pending=0');
