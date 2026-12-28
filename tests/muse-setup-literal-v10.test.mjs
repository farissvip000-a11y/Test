import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
let pass=0,fail=0;const t=(name,ok,extra='')=>{ok?pass++:fail++;console.log((ok?'PASS ':'FAIL ')+name+(extra?' — '+extra:''))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.mp4':'video/mp4','.pdf':'application/pdf','.wasm':'application/wasm','.ogg':'audio/ogg','.woff2':'font/woff2'};
const profile=`/tmp/apex-muse-setup-${process.pid}`; mkdirSync(profile,{recursive:true});
const chrome=spawn('/opt/hatch/bin/hatch-chromium-sandbox',['--headless=new','--no-sandbox',`--user-data-dir=${profile}`,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required','--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights','--allow-insecure-localhost','--remote-debugging-pipe','--window-size=420,900','about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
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
const b={evaluate:ev,navigate:u=>S('Page.navigate',{url:u}),close:async()=>chrome.kill('SIGKILL'),events:{errors}};
const url='http://apex.test/index.html#/home';
async function boot(){await b.navigate(url);for(let i=0;i<60;i++){await sleep(500);const ok=await ev(`!!document.getElementById('amr-fab')`).catch(()=>false);if(ok)break}await sleep(800)}
try {
  await boot();
  await b.evaluate(`localStorage.removeItem('apex-muse-config'); localStorage.removeItem('apex-muse-register-intent-v1')`);
  await boot();
  const opened = await b.evaluate(`(()=>{const f=document.getElementById('amr-fab'); if(!f) return 'no-fab'; f.click(); return 'clicked'})()`);
  await sleep(800);
  const view = await b.evaluate(`(()=>{const q=s=>document.querySelector(s);
    const vis=e=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0};
    const btn=[...document.querySelectorAll('#amr-panel button')].find(x=>x.textContent.includes('إنشاء صندوقي'));
    const name=[...document.querySelectorAll('#amr-panel input[type=text]')][0];
    const consent=document.querySelector('#amr-panel input[type=checkbox]');
    const details=document.querySelector('#amr-panel details');
    return {opened:${JSON.stringify('')}, panel:q('#amr-panel')?.classList.contains('open'),
      btn:!!btn, btnVis:vis(btn), nameVis:vis(name), consentVis:vis(consent),
      relayCollapsed:!!details && !details.open,
      text:q('#amr-panel')?.innerText.slice(0,300)} })()`);
  console.log('setup view:', JSON.stringify(view));
  t('panel opens', view.panel);
  t('create-mailbox button visible', view.btn && view.btnVis);
  t('name field visible', view.nameVis);
  t('consent visible', view.consentVis);
  t('relay link collapsed, not the whole screen', view.relayCollapsed);
  // press without consent -> immediate inline feedback, no silent nothing
  await b.evaluate(`[...document.querySelectorAll('#amr-panel button')].find(x=>x.textContent.includes('إنشاء صندوقي')).click()`);
  await sleep(400);
  const noConsent = await b.evaluate(`document.querySelector('#amr-panel').innerText`);
  t('press without consent explains inline', noConsent.includes('علّم على الموافقة'));
  // mock register success -> mailbox created, code screen, cfg saved isolated
  await b.evaluate(`(()=>{window.__calls=[];const real=window.fetch;window.__realFetch=real;
    window.fetch=(u,o)=>{window.__calls.push(String(u));
      if(String(u).includes('/v1/register'))return Promise.resolve(new Response(JSON.stringify({user_id:'u-test',apex_token:'apex-test-token',muse_token:'muse-test-token',muse_name:'زولاي'}),{status:201,headers:{'content-type':'application/json'}}));
      return real(u,o)};return 1})()`);
  await b.evaluate(`(()=>{document.querySelector('#amr-panel input[type=checkbox]').click();
    [...document.querySelectorAll('#amr-panel button')].find(x=>x.textContent.includes('إنشاء صندوقي')).click();return 1})()`);
  await sleep(900);
  const after = await b.evaluate(`(()=>({text:document.querySelector('#amr-panel').innerText.slice(0,400),
    cfg:JSON.parse(localStorage.getItem('apex-muse-config')||'null'),
    calls:window.__calls}))()`);
  console.log('after register:', JSON.stringify({text:after.text,calls:after.calls,hasCfg:!!after.cfg}));
  t('register called once', after.calls.filter(c=>c.includes('/v1/register')).length===1);
  t('mailbox cfg saved on device', !!(after.cfg && after.cfg.token && after.cfg.pending_muse_token));
  t('code screen says mailbox created', after.text.includes('أُنشئ صندوقك'));
  // 429 scenario: specific cause, never generic disconnect
  await b.evaluate(`localStorage.removeItem('apex-muse-config');location.reload()`);
  await sleep(3500); await boot();
  for(let i=0;i<20;i++){const ok=await b.evaluate(`(()=>{const f=document.getElementById('amr-fab');if(!f)return 0;f.click();return document.querySelector('#amr-panel input[type=checkbox]')?1:0})()`).catch(()=>0);if(ok)break;await sleep(500)} await sleep(700);
  await b.evaluate(`(()=>{window.__realFetch=window.fetch;window.fetch=u=>String(u).includes('/v1/register')
      ? Promise.resolve(new Response(JSON.stringify({error:'rate_limited',retry_after_seconds:1800}),{status:429,headers:{'content-type':'application/json'}}))
      : Promise.reject(new TypeError('blocked'));
    document.querySelector('#amr-panel input[type=checkbox]').click();
    [...document.querySelectorAll('#amr-panel button')].find(x=>x.textContent.includes('إنشاء صندوقي')).click();return 1})()`);
  await sleep(900);
  const limited = await b.evaluate(`document.querySelector('#amr-panel').innerText`);
  t('429 named specifically with minutes', limited.includes('كثرة إنشاء الصناديق') && limited.includes('30 دقيقة'));
  t('429 not mislabeled disconnect', limited.includes('ده ما انقطاع نت'));
  // real relay reachable from inside APEX page (CORS + health)
  const health = await b.evaluate(`window.__realFetch('https://apex-muse-relay.apex-fariss.workers.dev/health',{cache:'no-store'}).then(r=>r.json()).then(j=>({ok:j.ok,open:j.open_registration})).catch(e=>({err:String(e)}))`);
  console.log('real relay health from APEX:', JSON.stringify(health));
  // apex.test origin is not in relay CORS allowlist (github.io only):
  // health must either answer or fail as CORS — never hang/silent.
  t('real relay health answered or CORS-blocked explicitly', health.ok===true || /Failed to fetch/.test(health.err||''), JSON.stringify(health));
  t('no page errors', b.events.errors.length===0, b.events.errors.slice(0,3).join('|'));
} finally { await b.close(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
