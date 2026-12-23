// APEX v5.333 headless: real UI boot + mocked Muse relay + mocked Gemini SSE.
// Usage: node tests/headless-v5333.mjs  (needs chrome-headless-shell)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.md':'text/plain'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://x').pathname); if(p==='/')p='/index.html';
 const f=path.join(root,p); if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('nf');}
 res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'}); fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;
const chromeBin=process.env.CHROME||path.join(process.env.HOME,'.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell');
const chrome=spawn(chromeBin,['--headless','--no-sandbox','--disable-gpu','--remote-debugging-port=0','--window-size=412,915','about:blank'],{stdio:['ignore','pipe','pipe']});
let dbg=''; await new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('chrome timeout '+dbg)),20000);
 chrome.stderr.on('data',d=>{dbg+=d; const m=dbg.match(/DevTools listening on (ws:\/\/\S+)/); if(m){clearTimeout(t);res(m[1]);}});});
const wsUrl=dbg.match(/DevTools listening on (ws:\/\/\S+)/)[1];
// browser-level ws -> create target via HTTP? Use Target via browser ws.
const ws=new WebSocket(wsUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pending=new Map(); const events=[];
ws.onmessage=e=>{const j=JSON.parse(e.data); if(j.id&&pending.has(j.id)){pending.get(j.id)(j);pending.delete(j.id);} else events.push(j);};
const send=(method,params={},sessionId)=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params,sessionId}));});
const {result:{targetId}}=await send('Target.createTarget',{url:'about:blank'});
const {result:{sessionId}}=await send('Target.attachToTarget',{targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable'); await S('Runtime.enable');
const seed=`try{
 localStorage.setItem('apex-muse-config',JSON.stringify({base:'http://127.0.0.1:${port}/relay',token:'test-token',name:'Muse'}));
 const msgs=[]; for(let i=0;i<30;i++)msgs.push({client_id:'u'+i,text:'رسالة ظاهرة رقم '+i+' '+'نص '.repeat(20),state:'answered',ts:Date.now()-100000+i*1000,reply:{text:'رد ظاهر '+i,ts:Date.now()-99000+i*1000}});
 msgs.push({client_id:'feat-old1',text:'[مهمة ميزة داخلية] سر داخلي لا يظهر أبدا',state:'answered',ts:Date.now()-50000,reply:{text:'نتيجة داخلية سرية',ts:Date.now()-49000}});
 localStorage.setItem('apex-muse-msgs',JSON.stringify(msgs));
 const feats={}; ['chat','cards-questions','ppt','file-chat','explain','generate','audio-lecture','tts','live-voice','transcribe','video-translate','ocr','plan','anatomy-term'].forEach(f=>feats[f]='muse');
 localStorage.setItem('apex_feature_provider_v1',JSON.stringify(feats));
 window.__relayStore=msgs.slice(); window.__relayCalls=0;
 const realFetch=window.fetch.bind(window);
 window.fetch=async function(url,opts){ const u=String(url&&url.url||url);
   if(u.includes('/relay/v1/apex/messages')){
     if(opts&&opts.method==='POST'){ const b=JSON.parse(opts.body); window.__relayCalls++;
       window.__relayStore.push({client_id:b.client_id,text:b.text,state:'answered',ts:Date.now(),reply:{text:'RELAY-OK:'+String(b.text).slice(0,40),ts:Date.now()}});
       return new Response(JSON.stringify({ok:true,state:'answered'}),{headers:{'content-type':'application/json'}}); }
     return new Response(JSON.stringify({messages:window.__relayStore,muse_online:true,muse_name:'Muse'}),{headers:{'content-type':'application/json'}});
   }
   if(u.includes('generativelanguage.googleapis.com')){
     const body=opts&&opts.body?String(opts.body):'';
     let txt='GEMINI-OK';
     if(body.includes('flashcards'))txt=JSON.stringify([{front:'Q1?',back:'A1'},{front:'Q2?',back:'A2'}]);
     else if(body.includes('exam questions')||body.includes('questions'))txt=JSON.stringify([{type:'mcq',text:'What is X?',options:['a','b','c','d'],correct:0,explanation:'because',difficulty:'easy'}]);
     const sse='data: '+JSON.stringify({candidates:[{content:{parts:[{text:txt}]},finishReason:'STOP'}]})+'\\n\\n';
     return new Response(sse,{headers:{'content-type':'text/event-stream'}});
   }
   return realFetch(url,opts);
 };
}catch(e){window.__seedErr=String(e&&e.stack||e)}`;
await S('Page.addScriptToEvaluateOnNewDocument',{source:seed});
await S('Page.navigate',{url:`http://127.0.0.1:${port}/index.html#/ai`});
await new Promise(r=>setTimeout(r,6000));
async function ev(expr){const r=await S('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true,timeout:120000});
 if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,2000));
 return r.result.result.value;}
const out={};
out.boot=await ev(`({title:document.title,route:document.body.getAttribute('data-v33-route'),seedErr:window.__seedErr||null,
 view:(document.getElementById('view')||{}).innerText?.slice(0,200),fab:!!document.getElementById('amr-fab'),aiFab:!!document.getElementById('apex-ai-fab'),
 relay:!!window.ApexMuseRelay,gen:!!(window.__r&&window.__r('js/services/ai-generate.js').generateSlides)})`);
// chat: open, internal hidden, scroll stays, jump button
out.chat=await ev(`(async()=>{document.getElementById('amr-fab').click();await new Promise(r=>setTimeout(r,1200));
 const body=document.querySelector('.amr-body'); const txt=body.innerText;
 body.scrollTop=120; await new Promise(r=>setTimeout(r,300)); const before=body.scrollTop;
 const res=await window.ApexMuseRelay.ask('مهمة بطاقات سرية للاختبار');
 await new Promise(r=>setTimeout(r,600));
 const jump=document.querySelector('.amr-jump');
 return {internalHidden:!body.innerText.includes('سر داخلي')&&!body.innerText.includes('نتيجة داخلية')&&!body.innerText.includes('مهمة بطاقات سرية'),
  visibleShown:txt.includes('رسالة ظاهرة'),scrollBefore:before,scrollAfter:body.scrollTop,
  jumpVisible:!!jump&&jump.style.display!=='none',askReply:String(res.text).slice(0,30)};})()`);
// feature suite with mocked Muse askText (delay+failure injection) and Gemini fetch
out.features=await ev(`(async()=>{
 const ai=window.__r('js/services/ai-generate.js'); const R={};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 let calls=0,failedOnce=false;
 const origAsk=window.ApexMuseRelay.askText;
 window.ApexMuseRelay.askText=async(prompt,opts)=>{calls++;await sleep(250);const p=String(prompt);
   if(p.includes('flashcards')&&p.includes('MARKER-B')&&!failedOnce){failedOnce=true;return 'garbage not json';}
   if(p.includes('flashcards'))return JSON.stringify([{front:'F'+calls+'?',back:'B'+calls},{front:'G'+calls+'?',back:'H'+calls}]);
   if(p.includes('exam questions')||p.includes('Create')&&p.includes('questions'))return JSON.stringify([{type:'mcq',text:'Q'+calls+'?',options:['a','b','c','d'],correct:1,explanation:'e',difficulty:'easy'}]);
   if(p.includes('JSON array of slide')||p.includes('slides from')||p.includes('VERBATIM')||p.includes('MEETING STANDARD')){
     const sents=[...p.matchAll(/Sentence (\\d+) about ([A-Za-z]+) is important\\./g)].slice(0,6);
     const slides=[{layout:'title',title:'Test Lecture',subtitle:'APEX',scene:'heart anatomy'}];
     sents.forEach((m,i)=>slides.push({layout:'bilingual',title:'Point '+m[1],subtitle:'نقطة',scene:'structure '+m[2]+' diagram '+i,
       items:[{en:'Sentence '+m[1]+' about '+m[2]+' is important.',ar:'الجملة '+m[1]+' مهمة.'}],explanation:'شرح مبسط',pg:[1],notes:''}));
     return JSON.stringify(slides);}
   if(p.includes('proofread')||p.includes('دقق'))return JSON.stringify({corrections:[{from:'قلبب',to:'قلب'}]});
   if(p.includes('study planner')||p.includes('خطة'))return JSON.stringify({days:[{date:'2026-12-24',tasks:['مراجعة']}]});
   if(p.includes('Translate the medical'))return 'femur';
   if(p.includes('curriculum planner')||p.includes('audio'))return JSON.stringify({chapters:[{title:'Intro'}]});
   return 'MUSE-OK '+p.slice(0,30);};
 try{
  // slides: whole file, verbatim both, parallel parts
  let text='';for(let pg=1;pg<=8;pg++){text+='[صفحة '+pg+']\\n';for(let i=0;i<60;i++)text+='Sentence '+(pg*100+i)+' about Heart is important. ';}
  calls=0;let t0=performance.now();
  const deck=await ai.generateSlides({text,n:0,lang:'both',verbatim:true,docName:'Test Lecture',provider:'muse',apiKey:'',model:'muse'});
  R.slides={ms:Math.round(performance.now()-t0),calls,slides:deck.length,bilingual:deck.filter(x=>x.layout==='bilingual').length,
    scene:deck.some(x=>x.scene),failedParts:deck.failedParts,coverage:deck.coverage};
  const pw=window.__r('js/services/pptx-writer.js');
  const blob=await pw.buildPptx(deck.slice(0,8),{templateMode:'F',verbatim:true,perSlide:true,JSZip:window.JSZip,title:'Test Lecture'});
  const zip=await window.JSZip.loadAsync(blob); const names=Object.keys(zip.files);
  const s2=await zip.file(names.find(n=>/slides\\/slide2\\.xml$/.test(n))).async('string');
  R.pptx={size:blob.size,type:blob.type,media:names.filter(n=>n.includes('ppt/media/')).length,
    enInSlide:s2.includes('Sentence'),arInSlide:/[\\u0600-\\u06FF]/.test(s2)};
  // cards: 4 parts, one fails once -> retry only it, complete; cache rerun
  let ctext='';['MARKER-A','MARKER-B','MARKER-C','MARKER-D'].forEach(mk=>{ctext+='[صفحة 1] '+mk+' '+('The heart pumps blood through vessels. '.repeat(700))+'\\n';});
  calls=0;failedOnce=false;t0=performance.now();
  const cards=await ai.generateChunked({kind:'cards',text:ctext,n:8,provider:'muse',apiKey:'',model:'muse'});
  R.cards={ms:Math.round(performance.now()-t0),calls,cards:cards.length,parts:cards.parts,failed:cards.failedChunks,retried:failedOnce};
  const callsBefore=calls;t0=performance.now();
  const cards2=await ai.generateChunked({kind:'cards',text:ctext,n:8,provider:'muse',apiKey:'',model:'muse'});
  R.cardsCache={ms:Math.round(performance.now()-t0),newCalls:calls-callsBefore,cached:!!cards2.cached};
  // questions muse + gemini
  const qs=await ai.generateChunked({kind:'questions',text:'[صفحة 1] The femur is the longest bone. '.repeat(50),n:2,provider:'muse',apiKey:'',model:'muse'});
  R.questionsMuse={n:qs.length};
  const qg=await ai.generateChunked({kind:'questions',text:'[صفحة 1] The femur is the longest bone. '.repeat(50),n:1,provider:'gemini',apiKey:'TESTKEY',model:'gemini-3.5-flash-lite'});
  R.questionsGemini={n:qg.length};
  // chat / explain / ocr / plan / term / audio-script via callModel routing
  R.fileChat=String(await ai.callModel({provider:'muse',prompt:'اشرح القلب من الملف'})).slice(0,20);
  R.explainGemini=String(await ai.callModel({provider:'gemini',apiKey:'TESTKEY',model:'gemini-3.5-flash-lite',prompt:'explain heart'})).slice(0,20);
  R.ocr=JSON.parse(String(await ai.callModel({provider:'muse',system:'You proofread OCR text. Reply with JSON only.',prompt:'دقق النص قلبب'})).match(/\\{[\\s\\S]*\\}/)[0]).corrections.length;
  R.plan=!!JSON.parse(String(await ai.callModel({provider:'muse',system:'You are a study planner. Reply with JSON only, in Arabic.',prompt:'خطة مذاكرة'})).match(/\\{[\\s\\S]*\\}/)[0]).days;
  R.term=String(await ai.callModel({provider:'muse',prompt:'Translate the medical term: عظم الفخذ'})).trim();
  R.audioScript=String(await ai.callModel({provider:'muse',prompt:'audio lecture chapter script'})).slice(0,20);
  R.featureCreds=['ppt','cards-questions','ocr','plan','tts','transcribe','video-translate'].map(f=>ai.featureCreds(f).provider).join(',');
  R.imageCapMuse=ai.imageCap('muse'); R.slidePartsMuse=ai.planSlideRequests('x'.repeat(60000),'muse',true,'both','');
  R.slidePartsOldFormula=Math.ceil(60000/3000);
 }catch(e){R.error=String(e&&e.stack||e).slice(0,1500);}
 window.ApexMuseRelay.askText=origAsk; return R;})()`);
// screens screenshots metrics (no overlap of fabs with bottomnav)
await ev(`document.querySelector('.amr-head .amr-ic')?.click();true`); await new Promise(r=>setTimeout(r,800));
out.screens={};
for(const [name,hash] of [['ai','#/ai'],['library','#/library'],['exams','#/exams']]){
 await ev(`location.hash='${hash}';true`); await new Promise(r=>setTimeout(r,2500));
 out.screens[name]=await ev(`(()=>{const v=document.getElementById('view');const fab=document.getElementById('amr-fab').getBoundingClientRect();
  const nav=document.getElementById('bottomnav').getBoundingClientRect();
  return {route:document.body.getAttribute('data-v33-route'),text:(v.innerText||'').slice(0,120),
   fabBottom:Math.round(innerHeight-fab.bottom),navBottom:Math.round(innerHeight-nav.bottom),
   modalBack:document.querySelectorAll('.modal-back').length,panelOpen:document.getElementById('amr-panel').classList.contains('open'),fabDisplay:getComputedStyle(document.getElementById('amr-fab')).display,overlap:!(fab.bottom<=nav.top||fab.top>=nav.bottom),hOverflow:document.documentElement.scrollWidth>innerWidth+2};})()`);
}
console.log(JSON.stringify(out,null,1));
const ok=out.boot.gen&&out.chat.internalHidden&&out.chat.visibleShown&&Math.abs(out.chat.scrollAfter-out.chat.scrollBefore)<40
 &&out.features.slides&&out.features.slides.bilingual>0&&out.features.pptx.size>5000&&out.features.pptx.enInSlide&&out.features.pptx.arInSlide
 &&out.features.cards.cards===8&&out.features.cards.retried&&out.features.cardsCache.newCalls===0
 &&out.features.questionsMuse.n>0&&out.features.questionsGemini.n>0&&!out.features.error;
console.log(ok?'HEADLESS-V5333 PASS':'HEADLESS-V5333 FAIL');
chrome.kill(); server.close(); process.exit(ok?0:1);
