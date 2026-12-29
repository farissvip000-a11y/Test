// v10: register when relay unreachable from user's network — 30s timeout,
// fallback base on network failure only, periodic auto-retry ~20s with
// countdown + stop, completes with NO new press once network returns.
// Literal Chromium 390x844, network simulated at fetch layer.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
let pass=0,fail=0;const t=(name,ok,extra='')=>{ok?pass++:fail++;console.log((ok?'PASS ':'FAIL ')+name+(extra?' — '+extra:''))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.mp4':'video/mp4','.pdf':'application/pdf','.wasm':'application/wasm','.ogg':'audio/ogg','.woff2':'font/woff2'};
const profile=`/tmp/apex-muse-autoretry-${process.pid}`; mkdirSync(profile,{recursive:true});
const chrome=spawn('/opt/hatch/bin/hatch-chromium-sandbox',['--headless=new','--no-sandbox',`--user-data-dir=${profile}`,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required','--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights','--allow-insecure-localhost','--remote-debugging-pipe','--window-size=390,844','about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let id=0,buf='',SID=null; const pending=new Map(),errors=[];
const send=(method,params={},sessionId)=>new Promise(res=>{const i=++id;pending.set(i,res);const m={id:i,method,params};if(sessionId)m.sessionId=sessionId;chrome.stdio[3].write(JSON.stringify(m)+'\0')});
const S=(m,p)=>send(m,p,SID);
chrome.stdio[4].on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\0'))>=0){const raw=buf.slice(0,i);buf=buf.slice(i+1);if(!raw.trim())continue;let m;try{m=JSON.parse(raw)}catch{continue}
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);continue}
 if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description||m.params.exceptionDetails?.text||'');
 if(m.method==='Fetch.requestPaused'){const{requestId,request}=m.params;try{const pn=decodeURIComponent(new URL(request.url).pathname);
  if(pn.endsWith('service-worker.js')){S('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from('// disabled').toString('base64')});continue}
  const file=join(root,normalize(pn==='/'?'/index.html':pn).replace(/^(\.\.[\/\\])+/,'')); 
  if(!existsSync(file)){S('Fetch.fulfillRequest',{requestId,responseCode:404,body:''});continue}
  S('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:MIME[extname(file)]||'application/octet-stream'},{name:'Cache-Control',value:'no-store'}],body:readFileSync(file).toString('base64')});
 }catch{S('Fetch.failRequest',{requestId,errorReason:'Failed'})}}}});
await sleep(700);
const targets=await send('Target.getTargets');const page=targets.result.targetInfos.find(x=>x.type==='page');
SID=(await send('Target.attachToTarget',{targetId:page.targetId,flatten:true})).result.sessionId;
await S('Page.enable');await S('Runtime.enable');await S('Fetch.enable',{patterns:[{urlPattern:'http://apex.test/*'}]});
await S('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
const ev=async expr=>{const r=await S('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw new Error(r.result.exceptionDetails.exception?.description||r.result.exceptionDetails.text);return r.result?.result?.value};
const url='http://apex.test/index.html#/home';
async function boot(){await S('Page.navigate',{url});for(let i=0;i<60;i++){await sleep(500);const ok=await ev(`!!document.getElementById('amr-fab')`).catch(()=>false);if(ok)break}await sleep(800)}
async function openSetup(){
  for(let i=0;i<20;i++){const ok=await ev(`(()=>{const f=document.getElementById('amr-fab');if(!f)return 0;f.click();return document.querySelector('#amr-panel input[type=checkbox]')?1:0})()`).catch(()=>0);if(ok)break;await sleep(500)}
  await sleep(600);
}
const panelText=()=>ev(`document.querySelector('#amr-panel').innerText`);
try {
  await boot();
  await ev(`localStorage.removeItem('apex-muse-config');localStorage.removeItem('apex-muse-register-intent-v1');localStorage.removeItem('apex-muse-config-backup')`);
  await boot(); await openSetup();

  // CSP allows both relay bases
  const csp=await ev(`document.querySelector('meta[http-equiv="Content-Security-Policy"]').content`);
  t('CSP connect-src has pages+primary+fallback', csp.includes('https://apex-relay.pages.dev')&&csp.includes('https://apex-muse-relay.apex-fariss.workers.dev')&&csp.includes('https://apex-relay.apex-fariss.workers.dev'));

  // Phase 1: every relay route dead (network failure). One press only.
  await ev(`(()=>{window.__calls=[];window.__phase=1;window.__realFetch=window.fetch;
    window.fetch=(u,o)=>{const s=String(u);window.__calls.push(s);
      if(window.__phase===2 && s.startsWith('https://apex-relay.pages.dev') && s.includes('/v1/register'))
        return Promise.resolve(new Response(JSON.stringify({user_id:'u-test',apex_token:'apex-test-token',muse_token:'muse-test-token',muse_name:'زولاي'}),{status:201,headers:{'content-type':'application/json'}}));
      if(s.includes('/v1/me'))return Promise.resolve(new Response(JSON.stringify({muse_linked:false}),{status:200,headers:{'content-type':'application/json'}}));
      return Promise.reject(new TypeError('Failed to fetch'))};
    document.querySelector('#amr-panel input[type=checkbox]').click();
    [...document.querySelectorAll('#amr-panel button')].find(x=>x.textContent.includes('إنشاء صندوقي')).click();return 1})()`);
  // wait for countdown (3 tries x2 bases with backoff, then schedule)
  let txt='';for(let i=0;i<40;i++){await sleep(500);txt=await panelText();if(txt.includes('حنعيد المحاولة تلقائيًا بعد'))break}
  const calls1=await ev(`window.__calls.slice()`);
  const regPrimary=calls1.filter(c=>c.startsWith('https://apex-muse-relay.')&&c.includes('/v1/register')).length;
  const regFallback=calls1.filter(c=>c.startsWith('https://apex-relay.apex-fariss')&&c.includes('/v1/register')).length;
  const regPages=calls1.filter(c=>c.startsWith('https://apex-relay.pages.dev')&&c.includes('/v1/register')).length;
  const healthCalls=calls1.filter(c=>c.includes('/health')).length;
  console.log('phase1 calls:',JSON.stringify({regPrimary,regFallback,healthCalls}));
  t('countdown message shown', txt.includes('حنعيد المحاولة تلقائيًا بعد'), txt.slice(0,200));
  t('primary tried 1x fail-fast', regPrimary===1, String(regPrimary));
  t('pages.dev tried first', regPages===1, String(regPages));
  t('both workers.dev bases tried after pages network failure', regPrimary===1&&regFallback===1, regPrimary+'/'+regFallback);
  t('health probe ran', healthCalls>=1, String(healthCalls));
  const stopVis=await ev(`(()=>{const b=[...document.querySelectorAll('#amr-panel button')].find(x=>x.textContent.includes('إيقاف إعادة المحاولة'));if(!b)return false;const r=b.getBoundingClientRect();return r.width>0&&r.height>0})()`);
  t('stop button visible', stopVis);
  const intent=await ev(`!!localStorage.getItem('apex-muse-register-intent-v1')`);
  t('register intent saved during outage', intent);

  // Phase 2: network returns via fallback only. NO new press.
  await ev(`window.__phase=2;1`);
  let done='';for(let i=0;i<90;i++){await sleep(500);done=await panelText();if(done.includes('أُنشئ صندوقك'))break}
  const cfg=await ev(`JSON.parse(localStorage.getItem('apex-muse-config')||'null')`);
  const intentAfter=await ev(`localStorage.getItem('apex-muse-register-intent-v1')`);
  console.log('after auto-retry:',JSON.stringify({cfgBase:cfg&&cfg.base,intentAfter}));
  t('link completed automatically without new press', done.includes('أُنشئ صندوقك'));
  t('cfg saved with pages.dev base that answered', !!cfg&&cfg.base==='https://apex-relay.pages.dev');
  t('intent cleared after success', !intentAfter);

  // 429: explicit refusal — no fallback burn, no auto-retry loop
  await ev(`localStorage.removeItem('apex-muse-config');location.reload()`);
  await sleep(3000); await boot(); await openSetup();
  await ev(`(()=>{window.__calls=[];window.fetch=u=>{const s=String(u);window.__calls.push(s);
      if(s.includes('/v1/register'))return Promise.resolve(new Response(JSON.stringify({error:'rate_limited',retry_after_seconds:1800}),{status:429,headers:{'content-type':'application/json'}}));
      return Promise.reject(new TypeError('blocked'))};
    document.querySelector('#amr-panel input[type=checkbox]').click();
    [...document.querySelectorAll('#amr-panel button')].find(x=>x.textContent.includes('إنشاء صندوقي')).click();return 1})()`);
  await sleep(2500);
  const limited=await panelText(); const calls429=await ev(`window.__calls.slice()`);
  t('429 named, no countdown loop', limited.includes('كثرة إنشاء الصناديق')&&!limited.includes('حنعيد المحاولة تلقائيًا'));
  t('429 never retried on another base', calls429.filter(c=>c.includes('/v1/register')).length===1, JSON.stringify(calls429));

  // Stop button: outage -> countdown -> stop -> message, button hidden
  await ev(`localStorage.removeItem('apex-muse-config');location.reload()`);
  await sleep(3000); await boot(); await openSetup();
  await ev(`(()=>{window.fetch=()=>Promise.reject(new TypeError('Failed to fetch'));
    document.querySelector('#amr-panel input[type=checkbox]').click();
    [...document.querySelectorAll('#amr-panel button')].find(x=>x.textContent.includes('إنشاء صندوقي')).click();return 1})()`);
  let t3='';for(let i=0;i<40;i++){await sleep(500);t3=await panelText();if(t3.includes('حنعيد المحاولة تلقائيًا بعد'))break}
  await ev(`[...document.querySelectorAll('#amr-panel button')].find(x=>x.textContent.includes('إيقاف إعادة المحاولة')).click();1`);
  await sleep(500);
  const stopped=await panelText();
  t('stop button halts auto-retry with clear message', stopped.includes('أوقفت إعادة المحاولة التلقائية')&&!stopped.includes('حنعيد المحاولة تلقائيًا بعد'));

  t('no page errors', errors.length===0, errors.slice(0,3).join('|'));
} finally { chrome.kill('SIGKILL'); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
