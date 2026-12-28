// v5.419 UI geometry gate (Fariss: «ماف ازرار مغطية او مقصوصة او نص او
// ارقام خارج محلها»): real Chromium, phone/tablet/laptop portrait+
// landscape, light+dark, split+normal. Every visible button/input is
// checked for centre coverage (elementFromPoint), horizontal clipping,
// off-viewport placement and >35% overlap with another control; leaf
// text/numbers for clipping/out-of-place. Background controls dimmed
// under a modal/panel and the ink drawing canvas are not counted.
// Run: node tests/ui-geometry-v5419.test.mjs
// Subset: APEX_UI_SIZES=phoneP,laptop
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import {dirname,join as pjoin} from 'node:path';import {fileURLToPath} from 'node:url';
const root=pjoin(dirname(fileURLToPath(import.meta.url)),'..');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.mp4':'video/mp4','.pdf':'application/pdf','.wasm':'application/wasm','.ogg':'audio/ogg','.woff2':'font/woff2'};
const profile=`/tmp/apex-ui5419-${process.pid}`; mkdirSync(profile,{recursive:true});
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
const ev=async expr=>{const r=await S('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw new Error(r.result.exceptionDetails.exception?.description||r.result.exceptionDetails.text);return r.result?.result?.value};
const nav=url=>S('Page.navigate',{url});
const view=(w,h,mobile=true)=>S('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile});
async function waitFor(label,expr,timeout=30000){const t0=Date.now();while(Date.now()-t0<timeout){if(await ev(expr).catch(()=>false))return;await sleep(250)}throw new Error('timeout '+label+' err='+errors.slice(-3).join('|'))}

const GEO=`(doc=>{const win=doc.defaultView,W=win.innerWidth,H=win.innerHeight;
 const vis=el=>{const r=el.getBoundingClientRect(),cs=win.getComputedStyle(el);
  return r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden'&&+cs.opacity>0.05&&!el.closest('[aria-hidden="true"]')};
 const label=el=>((el.getAttribute&& (el.getAttribute('aria-label')||el.title))||el.innerText||el.value||el.className||el.tagName||'').toString().trim().replace(/\\s+/g,' ').slice(0,70);
 const desc=el=>el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(typeof el.className==='string'&&el.className?'.'+el.className.trim().split(/\\s+/).slice(0,3).join('.'):'')+' «'+label(el)+'»';
 const inView=r=>r.right>0&&r.left<W&&r.bottom>0&&r.top<H;
 const clippedByAncestor=el=>{let r=el.getBoundingClientRect(),p=el.parentElement;
  while(p&&p!==doc.body){const cs=win.getComputedStyle(p);
   if(/(hidden|clip)/.test(cs.overflowX)&&p.scrollWidth<=p.clientWidth+2){const pr=p.getBoundingClientRect();
    if(r.left<pr.left-2||r.right>pr.right+2)return desc(p)}
   p=p.parentElement}return null};
 const inOverlay=el=>!!el.closest('.modal,.modal-back,#apex-vl-panel.on,.ans,.atl-card,.anm-view,#apex-sc-help,[role="dialog"]');
 const anyOverlay=!!doc.querySelector('.modal,.modal-back,#apex-vl-panel.on,.ans,.atl-card,.anm-view,#apex-sc-help,.apex-assistant-page');
 const intentional=el=>el.classList.contains('an-cube-face')||!!el.closest('.apex-split-head,.aps-bar');
 const inter=[...doc.querySelectorAll('button,a,input,select,textarea,[role="button"]')].filter(el=>el.tagName!=='A'||el.getAttribute('href')).filter(el=>vis(el)&&inView(el.getBoundingClientRect())&&win.getComputedStyle(el).pointerEvents!=='none');
 const out={W,H,interactive:inter.length,covered:[],outside:[],clipped:[],overlap:[],textClip:[],numOut:[],small:[],vertical:[]};
 for(const el of inter){if(intentional(el))continue;const r=el.getBoundingClientRect();
  if(r.left<-2||r.right>W+2)out.outside.push(desc(el)+' ['+Math.round(r.left)+','+Math.round(r.top)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' vw='+W+']');
  const ca=win.getComputedStyle(el).position==='fixed'?null:clippedByAncestor(el); if(ca&&r.left>=-2&&r.right<=W+2)out.clipped.push(desc(el)+' clippedBy '+ca);
  if(r.width<24||r.height<24)out.small.push(desc(el)+' '+Math.round(r.width)+'x'+Math.round(r.height));
  const cx=Math.min(W-1,Math.max(0,r.left+r.width/2)),cy=Math.min(H-1,Math.max(0,r.top+r.height/2));
  if(cx>r.left+2&&cx<r.right-2&&cy>r.top+2&&cy<r.bottom-2){const top=doc.elementFromPoint(cx,cy);
   if(top&&top!==el&&!el.contains(top)&&!top.contains(el)&&top.id!=='apex-ink-cv'&&!(anyOverlay&&!inOverlay(el))&&!doc.body.classList.contains('apex-split-on')||(top&&top!==el&&!el.contains(top)&&!top.contains(el)&&top.id!=='apex-ink-cv'&&inOverlay(el)))out.covered.push(desc(el)+' coveredBy '+desc(top));}
 }
 for(let i=0;i<inter.length;i++)for(let j=i+1;j<inter.length;j++){const a=inter[i],b=inter[j];
  if(a.contains(b)||b.contains(a))continue;if(anyOverlay&&(inOverlay(a)!==inOverlay(b)))continue;if(intentional(a)||intentional(b))continue;if(doc.querySelector('.apex-assistant-page')&&!a.closest('.apex-assistant-page')&&!b.closest('.apex-assistant-page'))continue;const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();
  const ix=Math.max(0,Math.min(ra.right,rb.right)-Math.max(ra.left,rb.left)),iy=Math.max(0,Math.min(ra.bottom,rb.bottom)-Math.max(ra.top,rb.top));
  const area=ix*iy,min=Math.min(ra.width*ra.height,rb.width*rb.height);
  if(min>0&&area/min>0.35&&ix>8&&iy>8)out.overlap.push(desc(a)+' <> '+desc(b)+' '+Math.round(area/min*100)+'%');}
 const leaves=[...doc.querySelectorAll('span,b,strong,small,label,p,h1,h2,h3,h4,td,th,li,button,a')].filter(el=>vis(el)&&inView(el.getBoundingClientRect())&&(el.innerText||'').trim());
 for(const el of leaves){const cs=win.getComputedStyle(el),r=el.getBoundingClientRect(),txt=(el.innerText||'').trim();
  if(el.children.length===0&&el.scrollWidth>el.clientWidth+4&&/(hidden|clip)/.test(cs.overflowX)&&cs.textOverflow!=='ellipsis')
   out.textClip.push(desc(el)+' sw='+el.scrollWidth+' cw='+el.clientWidth);
  const fs=parseFloat(cs.fontSize)||16,lh=parseFloat(cs.lineHeight)||fs*1.4;
  if(el.children.length===0&&txt.replace(/\\s/g,'').length>3&&((r.width<fs*2.2&&r.height>lh*3)||/vertical/.test(cs.writingMode)))
   out.vertical.push(desc(el)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' fs='+fs);
  if(/[0-9٠-٩]/.test(txt)&&el.children.length===0&&(r.left<-2||r.right>W+2))
   out.numOut.push(desc(el)+' ['+Math.round(r.left)+'..'+Math.round(r.right)+' vw='+W+']');}
 for(const k of['covered','outside','clipped','overlap','textClip','numOut','small','vertical'])out[k]=[...new Set(out[k])];
 const main=doc.querySelector('#main'),nav=doc.querySelector('#bottomnav'),side=doc.querySelector('#sidebar');
 const bottoms=[main&&main.getBoundingClientRect().bottom];
 if(nav&&win.getComputedStyle(nav).display!=='none')bottoms.push(nav.getBoundingClientRect().bottom);
 if(side&&win.getComputedStyle(side).display!=='none')bottoms.push(side.getBoundingClientRect().bottom);
 out.bottomGap=Math.round(H-Math.max(...bottoms.filter(x=>x!=null)));
 out.hOverflow=Math.max(doc.documentElement.scrollWidth,doc.body?doc.body.scrollWidth:0)-W;
 return out})(document)`;

const results=[];let checks=0;
async function measure(name,expr=GEO){const m=await ev(expr);checks++;
 const bad={covered:m.covered,outside:m.outside,clipped:m.clipped,overlap:m.overlap,textClip:m.textClip,numOut:m.numOut,vertical:m.vertical||[]};
 const n=Object.values(bad).reduce((a,x)=>a+x.length,0);
 results.push({name,...m,badCount:n});
 console.log((n?'ISSUE ':'OK    ')+name+' inter='+m.interactive+' bad='+n+' gap='+m.bottomGap+' hOv='+m.hOverflow+
  Object.entries(bad).filter(([,v])=>v.length).map(([k,v])=>' '+k+'='+v.length).join(''));
 return m}

await view(390,844);
await nav('http://apex.test/index.html#/home');
await waitFor('boot',`!!(window.ApexSplit&&document.querySelectorAll('#bottomnav button').length===5)`,60000);
await ev(`(async()=>{const db=await new Promise((res,rej)=>{const r=indexedDB.open('fariss-uni');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
 const put=(s,rec)=>new Promise((res,rej)=>{const t=db.transaction(s,'readwrite');t.objectStore(s).put(rec);t.oncomplete=res;t.onerror=()=>rej(t.error)});
 const mk=async(id,name,kind,blob,fileName)=>{await put('blobs',{id:id+'-blob',blob});await put('documents',{id,name,kind,fileName,blobId:id+'-blob',subjectId:null,folderId:null,favorite:0,progress:0,created:Date.now(),updated:Date.now(),lastOpened:Date.now()})};
 await mk('seed-txt','محاضرة عظمة العضد Humerus — اسم طويل جدًا للتحقق من عدم قص النص أو خروج الأرقام 123456789','txt',new Blob([Array(80).fill('The humerus has a surgical neck. الرقم 12345 في محله.').join('\\n')],{type:'text/plain'}),'seed.txt');
 await mk('seed-pdf','PDF تشريح 2026','pdf',await(await fetch('media/test-lecture.pdf')).blob(),'test-lecture.pdf');
 await mk('seed-vid','فيديو محاضرة طويل الاسم 987654321','video',await(await fetch('media/test-sample.mp4')).blob(),'test-sample.mp4');
 await mk('seed-aud','صوت 42','audio',await(await fetch('media/test-sample.mp3')).blob(),'test-sample.mp3');
 await put('prefs',{key:'onboarded',value:true});await put('prefs',{key:'deviceType',value:'phone'});
 await put('notes',{id:'seed-note',title:'ملاحظة عظمة العضد ذات العنوان الطويل جدًا 123456789',text:'<p>محتوى <mark>مظلل</mark> 42</p>',tags:['تشريح','عضد'],subject:'',favorite:1,pinned:1,created:Date.now(),updated:Date.now(),tag:'عظمة-العضد',links:[],ink:[],attachments:[]});
 return 1})()`);

await nav('http://apex.test/index.html#/home');await sleep(1500);
const SIZES=[['phoneP',390,844,1],['phoneL',844,390,1],['tabletP',768,1024,1],['tabletL',1024,768,1],['laptop',1280,800,0],['laptopNarrow',1024,640,0]].filter(([n])=>!process.env.APEX_UI_SIZES||process.env.APEX_UI_SIZES.split(',').includes(n));
const ROUTES=['home','library','notes','settings','ai','exams','flashcards','help','planner','stats','videotr','anatomy'];
const ONLY=process.env.APEX_UI_ONLY;
for(const [sn,w,h,mob] of SIZES){await view(w,h,!!mob);
 for(const theme of ['light','dark']){
  await ev(`document.documentElement.dataset.theme='${theme}';document.documentElement.dataset.uiTheme='${theme==='dark'?'apex-dark':'apex-light'}'`);
  for(const route of ROUTES){
   await ev(`location.hash='#/${route}'`);await sleep(route==='anatomy'?1800:650);
   await measure(`${sn}/${theme}/${route}`);
  }
 }
}
/* interactions at phone + tablet + laptop, both themes */
const clickText=t=>ev(`(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>(x.innerText||'').includes(${JSON.stringify(t)})&&x.getBoundingClientRect().width>0);if(b){b.click();return 1}return 0})()`);
for(const [sn,w,h,mob] of SIZES.filter(x=>x[0]!=='laptopNarrow')){
 await view(w,h,!!mob);
 for(const theme of ['light','dark']){
  await ev(`document.documentElement.dataset.theme='${theme}'`);
  const tag=`${sn}/${theme}`;
  await ev(`location.hash='#/library'`);await sleep(800);
  if(await clickText('تحديد ملفات')){await sleep(500);await measure(tag+'/multi-select');
   await ev(`(()=>{const c=document.querySelector('input[type=checkbox]');if(c)c.click()})()`);await sleep(400);await measure(tag+'/multi-select-1');}
  await ev(`location.hash='#/notes/seed-note'`);await sleep(900);await measure(tag+'/notes-editor');
  await ev(`location.hash='#/library/doc/seed-txt'`);await sleep(1000);await measure(tag+'/reader-txt');
  await clickText('القلم');await sleep(500);await measure(tag+'/ink-pen');
  await clickText('دائرة الألوان');await sleep(500);await measure(tag+'/ink-wheel');
  await ev(`window.ApexTermLens&&ApexTermLens.open('humerus')`);await sleep(700);await measure(tag+'/term-lens');
  await ev(`window.ApexTermLens&&ApexTermLens.close()`);
  if(await clickText('استدعِ ملاحظة')){await sleep(600);await measure(tag+'/note-summon');await ev(`window.ApexNoteSummon&&ApexNoteSummon.close()`)}
  await ev(`location.hash='#/library/doc/seed-vid'`);await sleep(1300);await measure(tag+'/video');
  await clickText('القلم');await sleep(400);await measure(tag+'/video-ink');
  if(await clickText('اربط بملف')){await sleep(700);await measure(tag+'/video-link-picker');await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);await sleep(300)}
  if(await clickText('ملاحظات/صفحات')){await sleep(700);await measure(tag+'/video-notes');await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);await sleep(300)}
  await ev(`window.APEX_SHORTCUTS&&APEX_SHORTCUTS.help()`);await sleep(500);await measure(tag+'/shortcuts-help');
  await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));document.getElementById('apex-sc-help')?.remove()`);await sleep(200);
  /* split */
  await ev(`location.hash='#/library'`);await sleep(700);
  await ev(`localStorage.setItem('apex-split-tab','notes');sessionStorage.removeItem('apex-split-state');window.ApexSplit&&ApexSplit.openSection()`);await sleep(1600);
  await measure(tag+'/split-library');
  await measure(tag+'/split-second',`(()=>{const f=document.querySelector('.apex-split-frame');if(!f||!f.contentDocument)return {interactive:0,covered:[],outside:['no-frame'],clipped:[],overlap:[],textClip:[],numOut:[],small:[],vertical:[],bottomGap:999,hOverflow:0};return (${GEO.replace('(document)','(f.contentDocument)')})})()`);
  await ev(`window.ApexSplit&&ApexSplit.close()`);await sleep(400);
 }
}
writeFileSync('/tmp/ui-geometry-results.json',JSON.stringify({checks,errors:errors.slice(0,20),results},null,1));
const tot=k=>results.reduce((a,r)=>a+(r[k]?.length||0),0);
console.log('\nTOTAL checks='+checks+' covered='+tot('covered')+' outside='+tot('outside')+' clipped='+tot('clipped')+' overlap='+tot('overlap')+' textClip='+tot('textClip')+' numOut='+tot('numOut')+' small='+tot('small')+' vertical='+tot('vertical'));
console.log('errors='+errors.length,errors.slice(0,5));
chrome.kill('SIGKILL');
const badTotal=results.reduce((a,r)=>a+r.badCount,0);
console.log('ui-geometry-v5419: checks='+checks+' issues='+badTotal);
process.exit(badTotal?1:0);
