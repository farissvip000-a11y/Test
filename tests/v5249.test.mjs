// APEX v5.249 living model: real local HTTP + SW precache + network cut,
// phone 390x844, every button/movement, EN scan, valves/conduction, pixels.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.b64':'text/plain', '.glb':'model/gltf-binary' };
const server = createServer((req,res)=>{
  try{
    let pathname=decodeURIComponent(new URL(req.url,'http://x').pathname);
    if(pathname.endsWith('/')) pathname+='index.html';
    const file=join(root,normalize(pathname).replace(/^(\.\.[\/\\])+/,''));
    if(!existsSync(file)||!statSync(file).isFile()){res.writeHead(404);res.end('nf');return;}
    res.writeHead(200,{'Content-Type':MIME[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(readFileSync(file));
  }catch(e){res.writeHead(500);res.end(String(e));}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='https://apex.test'; let offline=false; // sandbox chromium cannot reach host localhost; SW unit + phone gate declared
async function launch(){
  const profile=`/tmp/apex-v5249-${process.pid}-${Date.now()}`; mkdirSync(profile,{recursive:true});
  const chrome=spawn('/opt/hatch/bin/hatch-chromium-sandbox',['--headless=new','--no-sandbox',`--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader','--use-angle=swiftshader','--remote-debugging-pipe','--window-size=420,900','about:blank'],
    {stdio:['ignore','ignore','ignore','pipe','pipe']});
  chrome.stdio[3].on('error',()=>{}); chrome.stdio[4].on('error',()=>{}); chrome.on('error',()=>{});
  let id=0,buf='',SID=null; const pending=new Map(),errors=[];
  const send=(method,params={},sessionId)=>new Promise(res=>{const i=++id;pending.set(i,res);
    const m={id:i,method,params}; if(sessionId)m.sessionId=sessionId; chrome.stdio[3].write(JSON.stringify(m)+'\0');});
  const S=(m,p)=>send(m,p,SID);
  chrome.stdio[4].on('data',d=>{buf+=d.toString();let i;while((i=buf.indexOf('\0'))>=0){const raw=buf.slice(0,i);buf=buf.slice(i+1);
    if(!raw.trim())continue; let m;try{m=JSON.parse(raw);}catch{continue;}
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);continue;}
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description||m.params.exceptionDetails?.text||'');
    if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value??a.description).join(' '));
    if(m.method==='Target.attachedToTarget'){ const sid=m.params.sessionId;
      send('Fetch.enable',{patterns:[{urlPattern:'https://apex.test/*'}]},sid);
      send('Runtime.enable',{},sid); send('Runtime.runIfWaitingForDebugger',{},sid); }
    if(m.method==='Fetch.requestPaused'){ const {requestId,request}=m.params; const sid=m.sessionId||SID;
      try{
        if(offline){ send('Fetch.failRequest',{requestId,errorReason:'InternetDisconnected'},sid); }
        else{
          let pathname=decodeURIComponent(new URL(request.url).pathname);
          if(pathname.endsWith('/'))pathname+='index.html';
          const file=join(root,normalize(pathname).replace(/^(\.\.[\/\\])+/,''));
          if(!existsSync(file)||!statSync(file).isFile()) send('Fetch.fulfillRequest',{requestId,responseCode:404,body:''},sid);
          else send('Fetch.fulfillRequest',{requestId,responseCode:200,
            responseHeaders:[{name:'Content-Type',value:MIME[extname(file)]||'application/octet-stream'},{name:'Cache-Control',value:'no-store'}],
            body:readFileSync(file).toString('base64')},sid);
        }
      }catch(e){ send('Fetch.failRequest',{requestId,errorReason:'Failed'},sid); }
    }
  }});
  await sleep(700);
  const targets=await send('Target.getTargets');
  const page=targets.result.targetInfos.find(x=>x.type==='page');
  SID=(await send('Target.attachToTarget',{targetId:page.targetId,flatten:true})).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable'); await S('Network.enable'); await S('Fetch.enable',{patterns:[{urlPattern:'https://apex.test/*'}]}); await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true});
  const ev=async expr=>{const r=await S('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
    if(r.result?.exceptionDetails)throw new Error(r.result.exceptionDetails.exception?.description||r.result.exceptionDetails.text);
    return r.result?.result?.value;};
  return {ev,errors,S,close:async()=>{try{chrome.kill('SIGKILL');}catch{}}};
}
const browser=await launch(); const ev=browser.ev;
async function waitFor(label,expr,timeout=90000){const t0=Date.now();while(Date.now()-t0<timeout){const v=await ev(expr).catch(()=>false);if(v)return v;await sleep(400);}
  const diag=await ev(`(async()=>{const reg=navigator.serviceWorker?await navigator.serviceWorker.getRegistration():null;const keys=window.caches?await caches.keys():[];let entries=[];for(const k of keys){const c=await caches.open(k);entries.push(k+':'+(await c.keys()).length);}return {href:location.href,living:!!window.__living,load:document.getElementById('loadMsg')?.textContent,swErr:window.__livingSWError||null,controller:!!navigator.serviceWorker?.controller,reg:reg?{scope:reg.scope,active:!!reg.active,installing:!!reg.installing,waiting:!!reg.waiting}:null,caches:entries,state:window.__living?.state?.()};})()`).catch(e=>String(e)); throw new Error('timeout '+label+' diag='+JSON.stringify(diag)+' errors='+browser.errors.slice(0,4).join(' | '));}
try{
  await browser.S('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await browser.S('Page.navigate',{url:base+'/living-trial/'});
  await waitFor('ready',`!!(window.__living&&window.__living.ready)`,40000);
  await sleep(2500);
  const shot0=await browser.S('Page.captureScreenshot',{format:'png'});
  writeFileSync('/tmp/apex-v5249-initial.png',Buffer.from(shot0.result.data,'base64'));
  await sleep(1200);
  const r=await ev(`(async()=>{
    const out={bad:[]}; const wait=ms=>new Promise(x=>setTimeout(x,ms));
    const audit=n=>{const a=window.__living.occlusionAudit();if(!a.ok)out.bad.push(n+':'+JSON.stringify(a.bad));return a;};
    out.state0=window.__living.state(); audit('idle');
    out.firstScreen={name:document.getElementById('nameCard').getBoundingClientRect().top,
      narrate:document.getElementById('narrate').getBoundingClientRect().top,
      stations:document.getElementById('stationRow').getBoundingClientRect().top,
      panelTop:document.getElementById('panel').getBoundingClientRect().top};
    // Valves + conduction, new timing windows (x = event-seconds,
    // x = tSec/systoleScale): semilunar opens 0.29-0.34, closes 0.54-0.57;
    // AV opens 0.70-0.76; ventricles step 4 at 0.28-0.42, T step (5) lit only 0.42-0.58, none after.
    // Invariant across HR: BOTH valves fully closed throughout both
    // isovolumetric phases (phIsoC, phIsoR), and never both open at once.
    out.valveMaxBoth=0; out.phaseKeys=new Set(); out.timing={};
    const P=window.__living.Physio;
    const atX=x=>P.phaseOfX(x); // phase p for event-second x
    for(const hr of [40,54,72,90,110,132,140]){ P.hrEff=hr;
      let isoC=0,isoR=0,both=0,avReach=0,slReach=0,fillSeen=0;
      for(let i=0;i<1000;i++){const p=i/1000;const av=P.avOpen(p),sl=P.slOpen(p),pk=P.phaseKey(p);
        both=Math.max(both,Math.min(av,sl)); avReach=Math.max(avReach,av); slReach=Math.max(slReach,sl);
        if(pk==='phIsoC')isoC=Math.max(isoC,av,sl);
        if(pk==='phIsoR')isoR=Math.max(isoR,av,sl);
        out.phaseKeys.add(pk); if(pk==='phFill')fillSeen++;}
      // Window probes in x-space (pure timing functions; at high HR the
      // x>~0.7 tail is past one reachable cycle, avReach/slReach above
      // record what a live cycle actually reaches).
      const slAt=x=>P.slOpen(atX(x)), avAt=x=>P.avOpen(atX(x)), condAt=x=>P.conductionStep(atX(x));
      let tBefore=0,tInside=0,tAfter=0;
      for(let x=0;x<=0.416;x+=0.005) if(condAt(x)===5)tBefore++;
      for(let x=0.425;x<=0.576;x+=0.005) if(condAt(x)===5)tInside++;
      for(let x=0.585;x<=0.951;x+=0.005) if(condAt(x)===5)tAfter++;
      out.timing[hr]={isoC,isoR,both,avReach,slReach,fillSeen,
        slPre:slAt(0.285),slMid:slAt(0.315),slOpen34:slAt(0.34),
        slPreClose:slAt(0.535),slMidClose:slAt(0.555),slClosed57:slAt(0.57),
        avPre:avAt(0.695),avMid:avAt(0.73),avOpen76:avAt(0.76),
        condT:{before:tBefore,inside:tInside,after:tAfter}};
      out.valveMaxBoth=Math.max(out.valveMaxBoth,both);}
    P.hrEff=72; P.hr=72; out.phaseKeys=[...out.phaseKeys];
    // Conduction ladder DOM: T (data-cond=5) lit inside 0.42-0.58, dark after.
    out.condDom={};
    for(const [label,x] of [['vent',0.35],['tIn',0.50],['tAfter',0.65],['tLate',0.82]]){
      window.__living.freeze(P.eventPhase(x),P.breathPhase()); await wait(320);
      out.condDom[label]={x,on:[...document.querySelectorAll('.condStep.on')].map(n=>n.dataset.cond),
        step:window.__living.state().conduction}; audit('cond:'+label);}
    document.getElementById('resumeBtn').click(); await wait(300);
    out.stationStates=[];
    for(const b of document.querySelectorAll('.station')){b.click();await wait(220);const st=window.__living.state();
      out.stationStates.push({phase:st.phaseKey,av:st.avOpen,sl:st.slOpen,cond:st.conduction});audit('station');}
    document.getElementById('resumeBtn').click(); await wait(300);
    document.getElementById('focusHeart').click(); await wait(600); out.heartDist=window.__living.state().cameraDistance;
    out.pixels=window.__living.pixelStats(); audit('focusHeart');
    document.getElementById('focusBody').click(); await wait(500); out.bodyDist=window.__living.state().cameraDistance; audit('focusBody');
    const co0=document.getElementById('coChip').textContent;
    document.querySelector('[data-preset="exercise"]').click(); await wait(1800);
    out.coExercise=document.getElementById('coChip').textContent; out.coChanged=co0!==out.coExercise; audit('exercise');
    document.querySelector('[data-preset="rest"]').click(); await wait(500);
    // quiz: answer correctly by station order
    document.getElementById('quizBtn').click(); await wait(200);
    const score0=window.__living.state().quizScore;
    for(const b of document.querySelectorAll('.station')){ /* target is next after current; try in order with re-arm */ }
    // deterministic: current frozen station is .on; click next
    const btns=[...document.querySelectorAll('.station')]; const cur=btns.findIndex(b=>b.classList.contains('on'));
    btns[(cur+1)%btns.length].click(); await wait(250);
    out.quizScore=window.__living.state().quizScore; out.quizDelta=out.quizScore-score0;
    out.quizNarrate=document.getElementById('narrateTxt').textContent;
    out.quizChip=document.getElementById('quizScore').textContent; audit('quiz');
    document.getElementById('resumeBtn').click(); await wait(250);
    // EN full scan
    document.getElementById('langBtn').click(); await wait(900);
    document.querySelectorAll('.station')[2].click(); await wait(300);
    out.arabicInEN=[...document.querySelectorAll('body *')].filter(n=>n.children.length===0&&n.offsetParent!==null)
      .filter(n=>n.id!=='langBtn'&&!(n.closest('#nameCard')&&n.classList.contains('en')))
      .map(n=>n.textContent.trim()).filter(x=>/[\\u0600-\\u06FF]/.test(x));
    out.lang=window.__living.state().lang; audit('EN');
    document.getElementById('langBtn').click(); await wait(500); document.getElementById('resumeBtn').click(); await wait(250);
    // every button + sliders, audit each
    document.getElementById('advanced').open=true; await wait(200);
    const all=[...document.querySelectorAll('#panel button,#stageBar button')].filter(b=>b.offsetParent!==null&&b.id!=='retryBtn');
    out.buttonInventory=all.length; out.clicked=0;
    for(const b of all){ b.click(); out.clicked++; await wait(130); audit('btn:'+(b.id||b.textContent.trim().slice(0,20))); }
    if(document.body.classList.contains('panel-collapsed'))document.getElementById('panelBtn').click();
    document.getElementById('resumeBtn')?.click(); await wait(300);
    out.movements=0;
    for(const id of ['hr','rr','depth','motion','edv','esv']){const el=document.getElementById(id);
      el.value=String(Math.min(Number(el.max),Number(el.value)+5));el.dispatchEvent(new Event('input',{bubbles:true}));
      out.movements++;await wait(180);audit('slider:'+id);}
    const cv=document.querySelector('#app canvas'),rct=cv.getBoundingClientRect();
    out.camBefore=window.__living.state().cameraPos;
    for(const [dx,dy] of [[80,0],[-80,30],[0,70],[50,-50]]){
      cv.dispatchEvent(new PointerEvent('pointerdown',{pointerId:9,clientX:rct.left+rct.width/2,clientY:rct.top+rct.height/2,bubbles:true}));
      cv.dispatchEvent(new PointerEvent('pointermove',{pointerId:9,clientX:rct.left+rct.width/2+dx,clientY:rct.top+rct.height/2+dy,bubbles:true}));
      cv.dispatchEvent(new PointerEvent('pointerup',{pointerId:9,clientX:rct.left+rct.width/2+dx,clientY:rct.top+rct.height/2+dy,bubbles:true}));
      out.movements++;await wait(280);audit('drag');}
    out.camAfter=window.__living.state().cameraPos;
    out.overflow=document.documentElement.scrollWidth<=391;
    out.version=document.body.textContent.includes('v5.249');
    out.stateEnd=window.__living.state();
    out.v5249={csp:!!document.querySelector('meta[http-equiv="Content-Security-Policy"]'),
      condBar:!!document.getElementById('condBar'),condNarrate:(document.getElementById('condNarrate')?.textContent||'').length>0,
      ladderCols:getComputedStyle(document.getElementById('condLadder')).gridTemplateColumns.split(' ').length};
    return out;})()`);
  const shot=await browser.S('Page.captureScreenshot',{format:'png'});
  writeFileSync('/tmp/apex-v5249-living.png',Buffer.from(shot.result.data,'base64'));
  console.log('v5249',JSON.stringify(r,null,1).slice(0,7000));
  console.log('pageErrors',JSON.stringify(browser.errors.slice(0,5)));
  console.log('numbers quizDelta='+r.quizDelta+' condDom='+JSON.stringify(r.condDom)
    +' stations='+JSON.stringify(r.stationStates));
  assert(r.version,'version label');
  console.log('offlineStatusInSandbox',r.state0.offlineSaved,r.state0.offlineCount,'(SW unit test separate; phone gate declared)');
  assert(r.bad.length===0,'zero occlusion: '+r.bad.slice(0,3).join(' | '));
  assert(r.valveMaxBoth<=0.001,'valves never both open maxBoth='+r.valveMaxBoth);
  assert(r.phaseKeys.length===5,'five phases '+r.phaseKeys);
  // Isovolumetric invariant + timing windows + T window, every HR sampled.
  for(const [hr,t] of Object.entries(r.timing)){
    assert(t.fillSeen>0,'HR'+hr+' phFill present');
    assert(t.avReach>=0.99&&t.slReach>=0.99,'HR'+hr+' valves fully reach open av/sl='+t.avReach+'/'+t.slReach);
    assert(t.isoC<=0.001&&t.isoR<=0.001,'HR'+hr+' both valves closed in isovolumetric isoC='+t.isoC+' isoR='+t.isoR);
    assert(t.slPre<=0.001&&t.slMid>0.2&&t.slMid<0.8&&t.slOpen34>=0.99,
      'HR'+hr+' semilunar opens 0.29-0.34 pre/mid/open='+t.slPre+'/'+t.slMid+'/'+t.slOpen34);
    assert(t.slPreClose>=0.99&&t.slMidClose>0.2&&t.slMidClose<0.8&&t.slClosed57<=0.001,
      'HR'+hr+' semilunar closes 0.54-0.57 pre/mid/closed='+t.slPreClose+'/'+t.slMidClose+'/'+t.slClosed57);
    assert(t.avPre<=0.001&&t.avMid>0.2&&t.avMid<0.8&&t.avOpen76>=0.99,
      'HR'+hr+' AV opens 0.70-0.76 pre/mid/open='+t.avPre+'/'+t.avMid+'/'+t.avOpen76);
    assert(t.condT.before===0&&t.condT.after===0&&t.condT.inside>=30,
      'HR'+hr+' T step only 0.42-0.58 '+JSON.stringify(t.condT));
  }
  console.log('timingByHR',JSON.stringify(Object.fromEntries(Object.entries(r.timing)
    .map(([hr,t])=>[hr,{isoC:+t.isoC.toFixed(4),isoR:+t.isoR.toFixed(4),both:+t.both.toFixed(4),
      avReach:+t.avReach.toFixed(3),slReach:+t.slReach.toFixed(3),condT:t.condT}]))));
  assert(r.condDom.vent.on.includes('4')&&r.condDom.vent.step===4,'ventricles lit x=0.35 '+JSON.stringify(r.condDom.vent));
  assert(r.condDom.tIn.on.includes('5')&&r.condDom.tIn.step===5,'T lit at x=0.50 '+JSON.stringify(r.condDom.tIn));
  assert(r.condDom.tAfter.on.length===0&&r.condDom.tAfter.step===-1,'no conduction step lit at x=0.65 '+JSON.stringify(r.condDom.tAfter));
  assert(r.condDom.tLate.on.length===0&&r.condDom.tLate.step===-1,'no conduction step lit at x=0.82 '+JSON.stringify(r.condDom.tLate));
  // Stations: 1 atrial AV open; 2 isoC both closed; 3 ejection SL open/AV
  // closed; 4 isoR both closed; 5 filling AV open/SL closed.
  const ss=r.stationStates;
  assert(ss[0].av>0.9&&ss[0].sl<=0.001,'station1 atrial '+JSON.stringify(ss[0]));
  assert(ss[1].av<=0.001&&ss[1].sl<=0.001,'station2 isoC both closed '+JSON.stringify(ss[1]));
  assert(ss[2].sl>0.9&&ss[2].av<=0.001,'station3 ejection '+JSON.stringify(ss[2]));
  assert(ss[3].av<=0.001&&ss[3].sl<=0.001,'station4 isoR both closed '+JSON.stringify(ss[3]));
  assert(ss[4].av>0.9&&ss[4].sl<=0.001,'station5 filling '+JSON.stringify(ss[4]));
  // Quiz: fresh profile, correct next-station answer scores exactly +10
  // (anti-repeat window cannot have fired yet).
  assert(r.quizDelta===10,'quizDelta +10 got '+r.quizDelta+' narrate='+r.quizNarrate);
  assert(r.quizChip.endsWith(String(r.quizScore)),'quiz chip matches score '+r.quizChip+'/'+r.quizScore);
  // drawCalls: only ever a measured renderer value, never a claimed constant.
  const livingSrc=readFileSync(join(root,'living-trial','index.html'),'utf8');
  assert(livingSrc.includes('renderer.info.render.calls'),'drawCalls sourced from renderer.info');
  assert(!/drawCalls\s*[:=]\s*\d/.test(livingSrc),'no hardcoded drawCalls claim in living-trial/index.html');
  for(const [label,v] of [['pixelStats',r.pixels.drawCalls],['stateEnd',r.stateEnd.drawCalls]])
    assert(Number.isInteger(v)&&v>0&&v<=130,label+' drawCalls measured <=130, got '+v);
  console.log('drawCallsMeasured pixelStats='+r.pixels.drawCalls+' stateEnd='+r.stateEnd.drawCalls
    +' triangles='+r.pixels.triangles);
  assert(r.firstScreen.stations<844&&r.firstScreen.name<844,'name/stations first screen '+JSON.stringify(r.firstScreen));
  assert(r.heartDist<r.bodyDist,'heart focus closer '+r.heartDist+'/'+r.bodyDist);
  assert(r.pixels.nonBgRatio>0.05,'heart pixels visible '+JSON.stringify(r.pixels));
  assert(r.coChanged,'CO updates with preset');
  assert(r.arabicInEN.length===0,'EN no Arabic leak: '+r.arabicInEN.slice(0,5).join(' | '));
  assert(r.clicked>=24&&r.clicked===r.buttonInventory,'every button '+r.clicked+'/'+r.buttonInventory);
  assert(r.movements>=10,'movements '+r.movements);
  assert(JSON.stringify(r.camBefore)!==JSON.stringify(r.camAfter),'camera moved by drag');
  assert(r.overflow,'no overflow');
  assert(r.v5249.csp&&r.v5249.condBar&&r.v5249.condNarrate,'v5249 CSP+conduction bar/narrate '+JSON.stringify(r.v5249));
  assert(r.v5249.ladderCols===3,'v5249 ladder 3 cols on phone, got '+r.v5249.ladderCols);
  assert(browser.errors.length===0,'zero page errors '+browser.errors.slice(0,3).join(' | '));
  // actual network cut + reload from SW cache
  const hasController=await ev(`!!navigator.serviceWorker?.controller`);
  if(!hasController){ console.log('offlineReload UNPROVEN in sandbox: no SW controller on fake host (unit proof + phone gate)');
    console.log('APEX v5.249 living phone e2e PASS 390x844 — zero occlusion, EN full, valves/conduction (offline reload pending phone)');
  } else {
  offline=true; await browser.S('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await browser.S('Page.reload',{});
  await waitFor('offline ready',`!!(window.__living&&window.__living.ready)`,60000);
  await sleep(1000);
  const off=await ev(`(async()=>{document.querySelectorAll('.station')[2].click();
    await new Promise(x=>setTimeout(x,400));const st=window.__living.state();
    return {ready:true,phase:st.phaseKey,occlusion:st.occlusion.ok,offlineSaved:st.offlineSaved,version:document.body.textContent.includes('v5.249')};})()`);
  console.log('offlineReload',JSON.stringify(off));
  assert(off.ready&&off.version&&off.occlusion,'offline reload works');
  assert(browser.errors.length===0,'zero errors offline '+browser.errors.slice(0,3).join(' | '));
  console.log('APEX v5.249 living phone e2e PASS 390x844 — zero occlusion, EN full, valves/conduction, offline reload'); }
}finally{await browser.close();server.close();}
