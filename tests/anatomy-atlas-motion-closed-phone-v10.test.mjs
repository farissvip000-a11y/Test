// APEX atlas-motion-closed + identity link + screen-use phone test (390x844
// and 844x390). Fariss 2026-12-30 stages 1+5: the wrong atlas joint
// motion must be unreachable from the student UI; a muscle card opens
// it in «الحركة المتناسقة» on the «عضلة وحركاتها» sheet; the model
// stage takes the largest possible share of the screen, one drawer
// at a time, in-flow bars never cover the model.
// Prints one JSON line per system + a summary; exits non-zero on any
// failure but never stops early, so every number is reported honestly.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// Same harness pattern as tests/anatomy-studio-phone-e2e.mjs: the sandboxed
// Chromium cannot reach a 127.0.0.1 server, so files are served by CDP
// Fetch interception on http://apex.test/*.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
async function launchBrowser() {
  const profile = `/tmp/apex-pixel-v10-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0, buf = '', SID = null;
  const pending = new Map(); const events = { errors: [], csp: [] };
  const send = (method, params = {}, sessionId) => new Promise((res) => {
    const i = ++id; pending.set(i, res);
    const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId;
    chrome.stdio[3].write(JSON.stringify(msg) + '\0');
  });
  const S = (m, p) => send(m, p, SID);
  chrome.stdio[4].on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const raw = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!raw.trim()) continue;
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; }
      if (m.method === 'Runtime.exceptionThrown') events.errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Log.entryAdded') {
        const e = m.params.entry;
        if (/Content Security Policy|Refused to (load|execute|apply|connect)/i.test(e.text)) events.csp.push(e.text);
        else if (e.level === 'error') events.errors.push('LOG: ' + e.text);
      }
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\/\\])+/, ''));
          if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
          S('Fetch.fulfillRequest', { requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }, { name: 'Cache-Control', value: 'no-store' }],
            body: readFileSync(file).toString('base64') });
        } catch { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
      }
    }
  });
  await sleep(700);
  const targets = await send('Target.getTargets');
  const page = targets.result.targetInfos.find((x) => x.type === 'page');
  SID = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return { S, evaluate, events,
    setViewport: (width, height) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}



const failures=[]; const check=(c,m)=>{if(!c)failures.push(m);return !!c;};
const browser=await launchBrowser(); const ev=browser.evaluate;
async function waitFor(label,expr,timeout=90000){const t0=Date.now();while(Date.now()-t0<timeout){const v=await ev(expr).catch(()=>false);if(v)return v;await sleep(350);}throw new Error('timeout '+label+' '+browser.events.errors.slice(0,3).join(' | '));}
const GEO=`(()=>{const stage=document.querySelector('.an-stage'),sr=stage.getBoundingClientRect();
 const vis=e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden';};
 const inter=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const coverEls=[...document.querySelectorAll('.an-tray,.an-top,.an-drawer:not([hidden]),.an-views,.an-cube-wrap,.an-region-bar,.apex238-panel')].filter(vis);
 return {vw:innerWidth,vh:innerHeight,stage:{w:Math.round(sr.width),h:Math.round(sr.height)},
  stagePct:+(100*sr.width*sr.height/(innerWidth*innerHeight)).toFixed(1),
  coverPx:Math.round(coverEls.reduce((s,e)=>s+inter(e.getBoundingClientRect(),sr),0)),
  drawersOpen:[...document.querySelectorAll('.an-drawer')].filter(e=>!e.hidden&&vis(e)).map(d=>d.dataset.drawer),
  panelOpen:(()=>{const p=document.querySelector('.apex238-panel');return !!(p&&vis(p)&&p.textContent.trim());})(),
  horizOverflow:document.documentElement.scrollWidth-innerWidth,rootCS:(()=>{const c=getComputedStyle(document.querySelector('.an-root'));return{pad:[c.paddingTop,c.paddingBottom],gap:c.gap,justify:c.justifyContent,display:c.display};})(),anCS:(()=>{const e=document.querySelector('.an-root .an'),c=getComputedStyle(e);return{flex:c.flex,maxH:c.maxHeight,h:c.height,order:c.order};})(),anKids:[...document.querySelector('.an-root .an').children].filter(vis).map(e=>e.className.split(' ')[0]+':h'+Math.round(e.getBoundingClientRect().height)),rootH:Math.round(document.querySelector('.an-root').getBoundingClientRect().height),rootY:Math.round(document.querySelector('.an-root').getBoundingClientRect().y),
  kids:[...document.querySelector('.an-root').children].map(e=>e.className.split(' ')[0]+':y'+Math.round(e.getBoundingClientRect().y)+'h'+Math.round(e.getBoundingClientRect().height)+':'+e.textContent.trim().slice(0,24))};})()`;
try{
 await browser.setViewport(390,844); await browser.navigate('http://apex.test/index.html');
 await waitFor('boot',`document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
 for(let i=0;i<6;i++){const acted=await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`);if(!acted)break;await sleep(700);}
 await ev(`(async()=>{[...document.querySelectorAll('#bottomnav button')].pop().click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll('.more-row')].find(e=>/تشريح/.test(e.textContent))?.click();})()`);
 await waitFor('anatomy',`!!(document.querySelector('canvas.gl')&&document.querySelector('[data-tray="layers"]')&&window.__anatomy?.parts?.length>50)`);
 await sleep(1200);
 // screen use: portrait + landscape, closed + each drawer (one at a time)
 for(const [w,h,label] of [[390,844,'portrait'],[844,390,'landscape']]){
   await browser.setViewport(w,h); await sleep(600);
   let g=await ev(GEO); console.log(label+' closed '+JSON.stringify(g));
   check(g.coverPx===0,label+' bars cover model px='+g.coverPx);
   check(g.horizOverflow<=0,label+' horizOverflow='+g.horizOverflow);
   for(const id of ['systems','layers','tools']){ // stage4: tray 3, المزيد deleted
     await ev(`document.querySelector('[data-tray="${id}"]').click()`); await sleep(500);
     g=await ev(GEO); console.log(label+' '+id+' '+JSON.stringify(g));
     check(g.drawersOpen.length===1&&g.drawersOpen[0]===id,label+' one drawer '+id+' got '+g.drawersOpen);
     check(g.coverPx===0,label+' '+id+' coverPx='+g.coverPx);
     await ev(`document.querySelector('[data-tray="${id}"]').click()`); await sleep(300);
   }
 }
 await browser.setViewport(390,844); await sleep(500);
 // old atlas motion unreachable: no play buttons anywhere in DOM text/attrs
 const scan=await ev(`(()=>{const vis=e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return cs.display!=='none'&&cs.visibility!=='hidden';};
   const btns=[...document.querySelectorAll('button,select')];
   return {playAction:document.querySelectorAll('[data-play-action],[data-move-id],[data-motion-select],[data-apex-desc="play-action"]').length,
     badTexts:btns.filter(b=>/شغّل الفعل|عضلات أثناء العمل|شغّل الحركة|حرّك عضلة/.test(b.textContent)).map(b=>b.textContent.trim().slice(0,40)),
     hbdEntry:[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='الحركة المتناسقة').length};})()`);
 console.log('scan '+JSON.stringify(scan));
 check(scan.playAction===0,'old motion controls present: '+scan.playAction);
 check(scan.badTexts.length===0,'old motion buttons: '+scan.badTexts.join(','));
 check(scan.hbdEntry>=1,'hbd entry button present');
 // open muscles system, choose Biceps brachii, card must offer identity link
 await ev(`window.__anatomy.openSystem('muscles','arm')`);
 await waitFor('muscles arm',`window.__anatomy.parts.some(p=>/biceps brachii/i.test(p.en||''))`);
 await sleep(800);
 await ev(`(()=>{const p=window.__anatomy.parts.find(p=>/biceps brachii/i.test(p.en||''));window.__anatomy.choose(p.i,true);})()`);
 await sleep(900);
 const card=await ev(`(()=>{const c=document.querySelector('.apex238-panel');const t=c?c.textContent:'';
   return {hasOI:/Origin/.test(t)&&/Insertion/.test(t)&&/Action/.test(t),
     link:[...document.querySelectorAll('button')].filter(b=>/افتحها في الحركة المتناسقة/.test(b.textContent)).length,
     play:[...document.querySelectorAll('button')].filter(b=>/شغّل الفعل/.test(b.textContent)).length,
     motionState:(()=>{const m=window.__anatomy.motionState();return {on:m.on,segOn:m.segOn};})()};})()`);
 console.log('card '+JSON.stringify(card));
 check(card.hasOI,'muscle card O/I/A intact');
 check(card.link===1,'identity link button exactly 1, got '+card.link);
 check(card.play===0,'no play-action on card');
 let g=await ev(GEO); console.log('portrait card-open '+JSON.stringify(g));
 check(g.coverPx===0,'card covers model px='+g.coverPx);
 // press identity link -> studio sheet with muscle + question
 await ev(`[...document.querySelectorAll('button')].find(b=>/افتحها في الحركة المتناسقة/.test(b.textContent)).click()`);
 await waitFor('hbd sheet',`!!document.querySelector('.hbd-choose')`,30000);
 await waitFor('hbd question',`/عايز ياتو حركة؟/.test(document.querySelector('.hbd-choose')?.textContent||'')`,30000);
 const sheet=await ev(`(()=>{const s=document.querySelector('.hbd-choose');return {text:s.textContent.replace(/\\s+/g,' ').slice(0,300),
   moves:[...s.querySelectorAll('.hbd-item')].map(b=>b.textContent.replace(/\\s+/g,' ').trim()),
   atlasBack:[...s.querySelectorAll('button')].filter(b=>/افتحها في الأطلس/.test(b.textContent)).length};})()`);
 console.log('sheet '+JSON.stringify(sheet));
 check(/Biceps brachii/.test(sheet.text),'sheet names the muscle');
 check(sheet.moves.length===5,'biceps 5 movements offered, got '+sheet.moves.length);
 check(sheet.atlasBack===0,'no reverse link without exact atlas match (biceps heads only)');
 // Deltoid: atlas whole, core parts -> UI asks which part
 await ev(`document.querySelector('#apex-hbd-panel .hbd-head .hbd-btn:last-child')?.click()`);
 await sleep(400);
 // reverse link where exact atlas match is proven (Brachioradialis)
 await ev(`window.APEX_HBD.openForMuscle('Brachioradialis')`);
 await waitFor('brachioradialis sheet',`/Brachioradialis/.test(document.querySelector('.hbd-choose')?.textContent||'')`,30000);
 const rev=await ev(`[...document.querySelectorAll('.hbd-choose button')].filter(b=>/افتحها في الأطلس/.test(b.textContent)).length`);
 console.log('reverse proven link='+rev);
 check(rev===1,'reverse atlas link present where proven');
 await ev(`document.querySelector('#apex-hbd-panel .hbd-head .hbd-btn:last-child')?.click()`);
 await sleep(400);
 await ev(`(()=>{const p=window.__anatomy.parts.find(p=>{const o=window.__anatomy.oiFor(p);return o&&o.k==='deltoid';});if(p)window.__anatomy.choose(p.i,true);return !!p;})()`);
 await sleep(900);
 const dcard=await ev(`(()=>({link:[...document.querySelectorAll('button')].filter(b=>/افتحها في الحركة المتناسقة/.test(b.textContent)).length}))()`);
 console.log('deltoid card '+JSON.stringify(dcard));
 if(dcard.link===1){
   await ev(`[...document.querySelectorAll('button')].find(b=>/افتحها في الحركة المتناسقة/.test(b.textContent)).click()`);
   await waitFor('hbd deltoid parts',`/عايز ياتو جزء؟/.test(document.querySelector('.hbd-choose')?.textContent||'')`,30000);
   const un=await ev(`(()=>{const s=document.querySelector('.hbd-choose');return {text:s.textContent.replace(/\\s+/g,' ').slice(0,300),parts:[...s.querySelectorAll('[data-hbd-part]')].map(b=>b.getAttribute('data-hbd-part'))};})()`);
   console.log('deltoid sheet '+JSON.stringify(un));
   check(/deltoid/i.test(un.text),'deltoid sheet names muscle');
   check(un.parts.length===3,'deltoid asks which of 3 parts, got '+un.parts.length);
   await ev(`document.querySelector('[data-hbd-part="Middle deltoid"]').click()`);
   await waitFor('hbd middle deltoid question',`/عايز ياتو حركة؟/.test(document.querySelector('.hbd-choose')?.textContent||'')`,30000);
 }
 check(browser.events.errors.length===0,'console errors: '+browser.events.errors.slice(0,3).join(' | '));
}catch(e){failures.push(String(e&&e.message||e));}
await browser.close();
console.log(failures.length?'FAIL '+JSON.stringify(failures):'PASS anatomy-atlas-motion-closed-phone');
process.exit(failures.length?1:0);
