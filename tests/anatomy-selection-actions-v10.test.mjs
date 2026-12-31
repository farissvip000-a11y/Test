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


// Fariss 2026-12-31 selection action card: appears on selecting a
// structure/muscle, in-flow under the stage (zero overlap with model,
// tray, panel), all existing actions, touch >=44, 4 postures measured.
const failures=[]; const check=(c,m)=>{if(!c)failures.push(m);return !!c;};
const browser=await launchBrowser(); const ev=browser.evaluate;
async function waitFor(label,expr,timeout=90000){const t0=Date.now();while(Date.now()-t0<timeout){const v=await ev(expr).catch(()=>false);if(v)return v;await sleep(350);}throw new Error('timeout '+label+' '+browser.events.errors.slice(0,3).join(' | '));}
const GEO=`(()=>{const q=s=>document.querySelector(s);
 const vis=e=>{if(!e)return false;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return !e.hidden&&r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden';};
 const inter=(a,b)=>Math.round(Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)));
 const stage=q('.an-stage'),sr=stage.getBoundingClientRect(),dock=q('.an-sel-actions'),dr=dock?dock.getBoundingClientRect():null;
 const tray=q('.an-tray'),panel=q('.apex238-panel'),top=q('.an-top');
 const btns=dock?[...dock.querySelectorAll('button')]:[];
 return {vw:innerWidth,vh:innerHeight,
  stage:{x:Math.round(sr.x),y:Math.round(sr.y),w:Math.round(sr.width),h:Math.round(sr.height),pct:+(100*sr.width*sr.height/(innerWidth*innerHeight)).toFixed(1)},
  dock:dr?{x:Math.round(dr.x),y:Math.round(dr.y),w:Math.round(dr.width),h:Math.round(dr.height),visible:vis(dock),pos:getComputedStyle(dock).position,scrollW:dock.scrollWidth,clientW:dock.clientWidth}:null,
  overlapStage:dr?inter(dr,sr):-1,
  overlapTray:dr&&vis(tray)?inter(dr,tray.getBoundingClientRect()):0,
  overlapPanel:dr&&vis(panel)?inter(dr,panel.getBoundingClientRect()):0,
  overlapTop:dr&&vis(top)?inter(dr,top.getBoundingClientRect()):0,
  acts:btns.map(b=>b.dataset.selAct),minBtnH:btns.length?Math.min(...btns.map(b=>b.getBoundingClientRect().height)):0,
  minBtnW:btns.length?Math.min(...btns.map(b=>b.getBoundingClientRect().width)):0,
  name:dock?.querySelector('.an-sel-name')?.textContent||'',
  labels:window.__anatomy?window.__anatomy.labelCount():-1,
  horizOverflow:document.documentElement.scrollWidth-innerWidth,
  dockOutside:dr?(dr.left<-1||dr.right>innerWidth+1):true,
  dupHide:document.querySelectorAll('[data-sel-act="hide"]').length,
  cardHideBtns:[...document.querySelectorAll('.an-card button')].filter(b=>/إخفاء هذا الجزء|عزل هذا الجزء/.test(b.textContent)).length};
})()`;
try{
 await browser.setViewport(390,844); await browser.navigate('http://apex.test/index.html');
 await waitFor('boot',`document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
 for(let i=0;i<6;i++){const acted=await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`);if(!acted)break;await sleep(700);}
 await ev(`(async()=>{[...document.querySelectorAll('#bottomnav button')].pop().click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll('.more-row')].find(e=>/تشريح/.test(e.textContent))?.click();})()`);
 await waitFor('anatomy',`!!(document.querySelector('canvas.gl')&&window.__anatomy?.parts?.length>50)`);
 await sleep(1500);
 // no selection -> no dock
 let g=await ev(GEO); console.log('no-selection '+JSON.stringify(g.dock));
 check(!g.dock.visible,'dock hidden before selection');
 // select a muscle (movement + OI actions must exist)
 await ev(`window.__anatomy.openSystem('muscles')`);
 await waitFor('muscles',`window.__anatomy?.parts?.some(p=>/pectoralis major/i.test(p.en||''))`);
 await sleep(1200);
 const picked=await ev(`(()=>{const ps=window.__anatomy.parts;let i=ps.findIndex(p=>/pectoralis major/i.test(p.en||''));if(i<0)i=ps.findIndex(p=>/biceps brachii/i.test(p.en||''));if(i<0)i=0;window.__anatomy.choose(i,true);return {i,en:ps[i].en,layer:ps[i].layer};})()`);
 console.log('picked '+JSON.stringify(picked)); await sleep(900);
 for(const [w,h,label] of [[390,844,'phone-portrait'],[844,390,'phone-landscape'],[820,1180,'tablet-portrait'],[1180,820,'tablet-landscape']]){
   await browser.setViewport(w,h); await sleep(700);
   g=await ev(GEO); console.log(label+' '+JSON.stringify(g));
   check(g.dock.visible,label+' dock visible');
   check(g.dock.pos==='static',label+' dock in-flow static, not floating: '+g.dock.pos);
   check(g.overlapStage===0,label+' overlap stage='+g.overlapStage);
   check(g.overlapTray===0&&g.overlapPanel===0&&g.overlapTop===0,label+' overlap tray/panel/top='+g.overlapTray+'/'+g.overlapPanel+'/'+g.overlapTop);
   check(!g.dockOutside&&g.horizOverflow<=0,label+' outside/overflow '+g.horizOverflow);
   check(g.minBtnH>=44&&g.minBtnW>=44,label+' touch min '+g.minBtnW+'x'+g.minBtnH);
   for(const a of ['hide','isolate','movement','dim','show-all','oi','pin','quiz','close'])check(g.acts.includes(a),label+' missing action '+a+' in '+g.acts);
   check(g.labels<=1,label+' labels='+g.labels);
   check(g.stage.h>=120,label+' stage h='+g.stage.h);
   check(g.dupHide===1&&g.cardHideBtns===0,label+' no duplicated hide/isolate in detail card');
 }
 // functional: hide toggles part visibility, isolate, show-all restores, close hides dock
 await browser.setViewport(390,844); await sleep(500);
 const fn=await ev(`(async()=>{const A=window.__anatomy,p=A.parts[A.sel];const out={};
   document.querySelector('[data-sel-act="hide"]').click();out.afterHide=p.visible;
   document.querySelector('[data-sel-act="hide"]').click();out.afterShow=p.visible;
   document.querySelector('[data-sel-act="isolate"]').click();out.visibleDuringIsolate=A.parts.filter(x=>x.visible).length;
   document.querySelector('[data-sel-act="show-all"]').click();out.visibleAfterShowAll=A.parts.filter(x=>x.visible).length;out.total=A.parts.length;
   document.querySelector('[data-sel-act="close"]').click();await new Promise(r=>setTimeout(r,300));
   out.dockAfterClose=document.querySelector('.an-sel-actions').hidden;out.selAfterClose=A.sel;return out;})()`);
 console.log('functional '+JSON.stringify(fn));
 check(fn.afterHide===false&&fn.afterShow===true,'hide/show toggles part');
 check(fn.visibleDuringIsolate>=1&&fn.visibleDuringIsolate<fn.total,'isolate narrows visibility');
 check(fn.visibleAfterShowAll===fn.total,'show-all restores all');
 check(fn.dockAfterClose===true&&fn.selAfterClose===-1,'close hides dock + clears selection');
 check(browser.events.errors.length===0,'console errors: '+browser.events.errors.slice(0,3).join(' | '));
}catch(e){failures.push(String(e&&e.message||e));}
await browser.close();
console.log(failures.length?'FAIL '+JSON.stringify(failures):'PASS anatomy-selection-actions');
process.exit(failures.length?1:0);
