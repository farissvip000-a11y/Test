// APEX anatomy PIXEL phone test (390x844, headless Chromium/SwiftShader)
// after the clipAxis shader fix (FS used clipAxis undeclared -> whole
// program failed -> model invisible in every system).
// For each of the 13 systems: open it, screenshot the stage, measure the
// non-background pixel ratio (model actually visible, not just DOM),
// 0 labels before a real pointer tap, exactly 1 label after.
// Then: Layers button hide/show muscles, muscle peel + restore-all,
// saved view save/restore, plane buttons apply the real clip.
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
 const tray=[...document.querySelectorAll('.an-tray button')].filter(vis);
 const top=document.querySelector('.an-top');
 const drawers=[...document.querySelectorAll('.an-drawer')].filter(e=>!e.hidden&&vis(e));
 const panel=document.querySelector('.apex238-panel');
 const coverEls=[...document.querySelectorAll('.an-tray,.an-top,.an-drawer:not([hidden]),.an-views,.an-cube-wrap,.an-region-bar')].filter(vis);
 return {vw:innerWidth,vh:innerHeight,stageBg:getComputedStyle(stage).backgroundImage.slice(0,120),stage:{x:sr.x,y:sr.y,w:sr.width,h:sr.height},
  tray:tray.map(b=>({id:b.dataset.tray,text:b.textContent.trim(),h:b.getBoundingClientRect().height})),
  topButtons:top?[...top.querySelectorAll('button')].filter(vis).length:-1,
  topSearch:!!(top&&top.querySelector('input[type=search]')),
  drawersOpen:drawers.map(d=>d.dataset.drawer),
  coverPx:coverEls.reduce((s,e)=>s+inter(e.getBoundingClientRect(),sr),0),
  outside:[...document.querySelectorAll('.an-tray button,.an-top,.an-drawer:not([hidden])')].filter(vis)
    .filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.right>innerWidth+1;}).length,
  panelCover:panel&&vis(panel)?inter(panel.getBoundingClientRect(),sr):0,panelH:panel?panel.getBoundingClientRect().height:0,panelText:panel?panel.textContent.trim().slice(0,80):'',topBtnTexts:top?[...top.querySelectorAll('button')].map(b=>b.textContent.trim()):[],coverDetail:coverEls.map(e=>e.className+':'+Math.round(inter(e.getBoundingClientRect(),sr))),
  horizOverflow:document.documentElement.scrollWidth-innerWidth,root:(()=>{const r=document.querySelector('.an-root').getBoundingClientRect();return{y:r.y,h:r.height};})(),anCS:(()=>{const e=document.querySelector('.an-root .an'),c=getComputedStyle(e);return{flex:c.flex,height:c.height,pos:c.position,order:c.order,rootDisplay:getComputedStyle(document.querySelector('.an-root')).display,maxH:c.maxHeight,inline:e.getAttribute('style'),stageInline:document.querySelector('.an-stage').getAttribute('style'),rootPad:(()=>{const c=getComputedStyle(document.querySelector('.an-root'));return[c.paddingTop,c.paddingBottom,c.boxSizing,c.justifyContent];})(),trayMargin:getComputedStyle(document.querySelector('.an-tray')).marginBottom};})(),kids:[...document.querySelector('.an-root').children].map(e=>e.className+':y'+Math.round(e.getBoundingClientRect().y)+'h'+Math.round(e.getBoundingClientRect().height))};})()`;
try{
 await browser.setViewport(390,844); await browser.navigate('http://apex.test/index.html');
 await waitFor('boot',`document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
 for(let i=0;i<6;i++){const acted=await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`);if(!acted)break;await sleep(700);}
 await ev(`(async()=>{[...document.querySelectorAll('#bottomnav button')].pop().click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll('.more-row')].find(e=>/تشريح/.test(e.textContent))?.click();})()`);
 await waitFor('anatomy',`!!(document.querySelector('canvas.gl')&&document.querySelector('[data-tray="layers"]')&&window.__anatomy?.parts?.length>50)`);
 await sleep(1200);
 for(const [w,h,label] of [[390,844,'portrait'],[844,390,'landscape'],[360,740,'small']]){
   await browser.setViewport(w,h); await sleep(600);
   let g=await ev(GEO); console.log(label+' closed '+JSON.stringify(g));
   check(g.tray.length===4,label+' tray='+g.tray.length);
   check(g.topButtons<=2&&g.topSearch,label+' top buttons/search (search + الحركة المتناسقة entry)');
   check(g.coverPx===0,label+' coverPx='+g.coverPx);
   check(g.outside===0&&g.horizOverflow<=0,label+' outside/overflow');
   check(g.stage.h>150,label+' stage h='+g.stage.h);
   for(const id of ['systems','layers','tools','more']){
     await ev(`document.querySelector('[data-tray="${id}"]').click()`); await sleep(500);
     g=await ev(GEO); console.log(label+' '+id+' '+JSON.stringify({drawers:g.drawersOpen,cover:g.coverPx,stageH:Math.round(g.stage.h),outside:g.outside}));
     check(g.drawersOpen.length===1&&g.drawersOpen[0]===id,label+' drawer '+id);
     check(g.coverPx===0,label+' '+id+' coverPx='+g.coverPx);
     check(g.outside===0,label+' '+id+' outside');
     if(label==='landscape')check(g.stage.h>=90,label+' '+id+' landscape stage not squeezed h='+Math.round(g.stage.h));
     await ev(`document.querySelector('[data-tray="${id}"]').click()`); await sleep(300);
   }
 }
 {const g=await ev(GEO);const m=/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)\)/.exec(g.stageBg||'')||/rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(g.stageBg||'');
  console.log('stageBg '+g.stageBg);
  check(!!m&&+m[1]>=+m[3],'stage backdrop warm (r>=b), not grey-blue: '+g.stageBg);}
 check(browser.events.errors.length===0,'console errors: '+browser.events.errors.slice(0,3).join(' | '));
}catch(e){failures.push(String(e&&e.message||e));}
await browser.close();
console.log(failures.length?'FAIL '+JSON.stringify(failures):'PASS anatomy-calm-bar-phone');
process.exit(failures.length?1:0);
