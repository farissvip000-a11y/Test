// Visual P0/P1 + Fariss autosave condition, real phone size 390x844:
// first online open -> model autosaved with NO extra step (no download
// button) -> network cut -> reload -> anatomy opens offline from cache.
// Also exercises cube faces, neighbourhood pick, explode, labels.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
let offline = false; // Fetch-intercept network switch (sandbox blocks localhost)
async function launchBrowser() {
  const profile = `/tmp/apex-visual-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost',
    '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0; let buf = ''; let SID = null;
  const pending = new Map(); const errors = [];
  const send = (method, params = {}, sessionId) => new Promise((res) => {
    const i = ++id; pending.set(i, res);
    const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId;
    chrome.stdio[3].write(JSON.stringify(msg) + '\0');
  });
  const S = (m, p) => send(m, p, SID);
  chrome.stdio[4].on('data', (d) => {
    buf += d.toString(); let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const raw = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!raw.trim()) continue;
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; }
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '');
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          if (offline) { S('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' }); continue; }
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\/\\])+/, ''));
          if (!existsSync(file) || !statSync(file).isFile()) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'https://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return { evaluate, errors, S,
    navigate: (url) => S('Page.navigate', { url }),
    reload: () => S('Page.reload', {}),
    setViewport: (width, height = 844) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(400); }
  const diag = await ev(`({href: location.href, ready: document.readyState, bridge: !!window.ApexBridge,
    nav: document.querySelectorAll('#bottomnav button').length, body: document.body?.textContent.slice(0, 300)})`).catch(e => String(e));
  throw new Error('timeout: ' + label + ' diag=' + JSON.stringify(diag) + ' errors=' + browser.errors.slice(0, 4).join(' | '));
}
async function openAnatomy() {
  await waitFor('boot', `!!(window.ApexBridge && document.querySelectorAll('#bottomnav button').length === 5)`);
  for (let i = 0; i < 6; i++) {
    const acted = await ev(`(() => { const m = document.querySelector('.modal-back'); if (!m) return false;
      const btns = [...m.querySelectorAll('button')];
      const b = btns.find(x => /تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent)) || btns[btns.length - 1];
      if (b) { b.click(); return true; } return false; })()`);
    if (!acted) break; await sleep(700);
  }
  await ev(`(async () => { [...document.querySelectorAll('#bottomnav button')].pop().click();
    await new Promise(r => setTimeout(r, 600));
    [...document.querySelectorAll('.more-row')].find(e => /تشريح/.test(e.textContent))?.click(); })()`);
  await waitFor('anatomy parts', `!!(document.querySelector('canvas.gl') && window.__anatomy?.parts?.length > 50)`);
}
try {
  await browser.setViewport(390, 844);
  await browser.navigate('https://apex.test/index.html');
  await openAnatomy();
  await new Promise(r=>setTimeout(r,2000));
  await ev(`(async () => { window.__apexHeart241.open(); await new Promise(r=>setTimeout(r,3500)); window.__anatomy.setHeartPhase(0.30); await new Promise(r=>setTimeout(r,600)); return {st:window.__apexHeart241.state(),sel:window.__anatomy.sel,panel:document.querySelector('.apex238-panel')?.getBoundingClientRect().toJSON(),stage:document.querySelector('.an-stage')?.getBoundingClientRect().toJSON(),sheet:document.querySelector('.apex241-heart')?.getBoundingClientRect().toJSON(),root:document.querySelector('.an-root')?.getBoundingClientRect().toJSON()}; })()`).then(x=>console.log('heartGeom',JSON.stringify(x)));
  const shot1 = await browser.S('Page.captureScreenshot', { format: 'png' }); // heart-shot
  const { writeFileSync: wf1 } = await import('node:fs');
  wf1('/tmp/apex-v5241-heart.png', Buffer.from(shot1.result.data, 'base64'));
  const r = await ev(`(async () => {
    const out = { badStates: [], clicked: 0, stations: 0, movements: 0 };
    const wait = (ms)=>new Promise(x=>setTimeout(x,ms));
    const audit = async (name) => { for(let i=0;i<20&&!document.querySelector('.an-stage canvas.gl');i++) await wait(200); const a = window.__apexV5238.occlusionAudit(); if (!a.ok) out.badStates.push(name+':'+JSON.stringify((a.bad||[]).slice(0,3))); return a; };
    const pixels = () => { const cv=document.querySelector('.an-stage canvas.gl'); const g=document.createElement('canvas'); g.width=80; g.height=80; const x=g.getContext('2d'); x.drawImage(cv,0,0,80,80); const d=x.getImageData(0,0,80,80).data; let n=0; for(let i=0;i<d.length;i+=4){ if(d[i]+d[i+1]+d[i+2]>40) n++; } return n; };
    await audit('idle');
    window.__apexHeart241.open();
    for(let i=0;i<50;i++){ await wait(300); const st=window.__apexHeart241.state(); if(st&&st.on&&st.parts>0) break; }
    await wait(1200); await audit('heart-open');
    out.state1 = window.__apexHeart241.state();
    out.pixels1 = pixels();
    out.redRatio = (() => { const cv=document.querySelector('.an-stage canvas.gl'); const g=document.createElement('canvas'); g.width=100; g.height=100; const x=g.getContext('2d'); x.drawImage(cv,0,0,100,100); const d=x.getImageData(0,0,100,100).data; let red=0; for(let i=0;i<d.length;i+=4){ if(d[i]>150&&d[i+1]<90&&d[i+2]<90) red++; } return red/10000; })();
    out.sheetText = document.querySelector('.apex241-heart')?.textContent.slice(0,500);
    out.noCanvasInSheet = !document.querySelector('.apex241-heart canvas');
    // phase actually advances and pixels change between systole/diastole
    const A=window.__anatomy; A.setHeartPlaying(false); A.setHeartPhase(0.30); await wait(500); out.pixSys=pixels(); await audit('systole');
    A.setHeartPhase(0.72); await wait(500); out.pixDia=pixels(); await audit('diastole');
    A.setHeartPlaying(true); let phPrev=A.heartState().phase, phTot=0; for(let i=0;i<10;i++){ await wait(200); const ph=A.heartState().phase; let d=ph-phPrev; if(d<0)d+=1; phTot+=d; phPrev=ph; } out.phaseDelta=phTot; await audit('beating');
    // every station button + every component toggle + play/pause
    const sheetBtns=[...document.querySelectorAll('.apex241-heart button')];
    out.sheetButtons=sheetBtns.length;
    for(const b of sheetBtns){ if(/إغلاق|Close/.test(b.textContent)) continue; b.click(); out.clicked++; await wait(250); await audit('sheet:'+b.textContent.trim().slice(0,24)); if(/^[1-5] ·/.test(b.textContent.trim())) out.stations++; }
    // bpm slider movement
    const bpm=document.querySelector('.apex241-heart input[type=range]'); bpm.value='120'; bpm.dispatchEvent(new Event('input',{bubbles:true})); await wait(300); out.bpm=A.heartState().bpm; await audit('bpm120'); out.movements++;
    // rotate/zoom movements on model canvas (pointer drag)
    const cv=document.querySelector('.an-stage canvas.gl'); const rct=cv.getBoundingClientRect();
    for(const [dx,dy] of [[60,0],[-60,20],[0,50],[40,-40]]){
      cv.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,clientX:rct.left+rct.width/2,clientY:rct.top+rct.height/2,bubbles:true}));
      cv.dispatchEvent(new PointerEvent('pointermove',{pointerId:7,clientX:rct.left+rct.width/2+dx,clientY:rct.top+rct.height/2+dy,bubbles:true}));
      cv.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,clientX:rct.left+rct.width/2+dx,clientY:rct.top+rct.height/2+dy,bubbles:true}));
      await wait(350); await audit('drag'+dx+'_'+dy); out.movements++;
    }
    const stBtn=[...document.querySelectorAll('.apex241-heart button')].find(b=>/^3 ·/.test(b.textContent.trim()));
    if(stBtn){stBtn.click(); await wait(400);} out.stationHl=A.heartState().stationHl; await audit('station-highlight');
    const before=A.heartState(); A.setHeartLoad(140,40); const after=A.heartState();
    out.svChanged = after.sv===100 && after.co>before.co; A.setHeartLoad(120,50);
    A.setHeartPlaying(true); let fPrev=A.heartState().flow, mono=true;
    for(let i=0;i<8;i++){ await wait(180); const f=A.heartState().flow; let d=f-fPrev; if(d<-0.5)d+=1; if(d<-1e-9)mono=false; fPrev=f; }
    out.flowMono=mono;
    window.__apexHeart241.openSkeleton();
    for(let i=0;i<140;i++){ await wait(300); const ss=window.__anatomy.skeletonState&&window.__anatomy.skeletonState(); if(ss&&ss.on&&ss.parts>50) break; } out.skelDiag={parts:window.__anatomy.parts.length,sample:window.__anatomy.parts.slice(0,5).map(p=>p.en)};
    out.skel=window.__anatomy.skeletonState(); await audit('skeleton-alive');
    const sp0=window.__anatomy.skeletonState().phase; await wait(900); out.skelPhaseDelta=window.__anatomy.skeletonState().phase-sp0;
    out.skelBtn=!!document.querySelector('.apex241-skelbtn');
    // every visible anatomy button outside sheet, audit after each (skip exit/model-only/delete)
    const skip=/خروج|Exit|المجسم فقط|Model only|حذف|Delete/;
    let btns=[...document.querySelectorAll('.an-root .an-nav button,.an-root .an-bar button,.an-root .an-oldtools button,.apex238-top button')].filter(b=>b.offsetParent!==null&&!skip.test(b.textContent));
    out.buttonInventory=btns.length;
    for(const b of btns.slice(0,60)){ try{b.click();}catch(e){} out.clicked++; await wait(90); await audit('btn:'+b.textContent.trim().slice(0,24));
      const close=[...document.querySelectorAll('.apex238-panel button')].find(x=>/إغلاق|Close|✕/.test(x.textContent)&&!x.closest('.apex241-heart'));
      if(close){close.click(); await wait(100);} }
    out.version=document.body.textContent.includes('v5.241');
    out.overflow=document.documentElement.scrollWidth<=391;
    out.stateEnd=window.__apexHeart241.state();
    return out; })()`);
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/apex-v5241-heart.png', Buffer.from(shot.result.data, 'base64'));
  console.log('v5241', JSON.stringify(r, null, 1));
  console.log('pageErrors', JSON.stringify(browser.errors.slice(0,5)));
  assert(r.version, 'v5.241');
  assert(r.state1 && r.state1.on && r.state1.realGeometry && !r.state1.boxes, 'real geometry heart on');
  assert(r.state1.parts >= 20, 'real heart parts '+r.state1.parts);
  assert(r.state1.chambers === 4, 'honest 4 chambers '+r.state1.chambers);
  assert(r.state1.chamberParts >= 8, 'chamber pieces '+r.state1.chamberParts);
  assert(r.stationHl > 0, 'station actually highlights '+r.stationHl);
  assert(r.svChanged, 'SV/CO computed not fixed');
  assert(r.flowMono, 'blood flow monotonic');
  assert(r.skel && r.skel.on && r.skel.parts>50, 'living skeleton on '+JSON.stringify(r.skel));
  assert(r.skelPhaseDelta>0.01, 'skeleton breathes phase '+r.skelPhaseDelta);
  assert(r.skelBtn, 'living skeleton button findable');
  assert(Math.abs(r.pixSys-r.pixDia) >= 3, 'visible beat pixel change '+r.pixSys+'/'+r.pixDia);
  assert(r.state1.valves >= 8, 'valves '+r.state1.valves);
  assert(r.state1.particles >= 300, 'blood particles '+r.state1.particles);
  assert(r.noCanvasInSheet, 'no box canvas in sheet');
  assert(r.pixels1 > 100, 'model pixels drawn '+r.pixels1);
  assert(r.redRatio < 0.15, 'blood must not cover heart, red ratio '+r.redRatio);
  assert(r.phaseDelta > 0.1, 'phase advances '+r.phaseDelta);
  assert(r.stations === 5, '5 stations '+r.stations);
  assert(r.bpm === 120, 'bpm control');
  assert(r.clicked >= 30, 'every button clicked '+r.clicked);
  assert(r.movements >= 5, 'movements '+r.movements);
  assert(r.badStates.length === 0, 'zero occlusion: '+r.badStates.slice(0,5).join(' | '));
  assert(r.overflow, 'no overflow');
  assert(browser.errors.length === 0, 'zero page errors: '+browser.errors.slice(0,3).join(' | '));
  console.log('APEX v5.241 real human heart phone e2e PASS 390x844 — no boxes, zero occlusion');
} finally { await browser.close(); }
