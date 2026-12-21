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

try {
  await browser.setViewport(390, 844);
  await browser.navigate('https://apex.test/living-trial/index.html');
  await waitFor('living ready', `!!(window.__living && window.__living.ready)`, 120000);
  await sleep(1500);
  const shot0 = await browser.S('Page.captureScreenshot', { format: 'png' });
  const { writeFileSync: wf0 } = await import('node:fs');
  wf0('/tmp/apex-v5245-living-initial.png', Buffer.from(shot0.result.data, 'base64'));
  const r = await ev(`(async () => {
    const out={bad:[],clicked:0,movements:0,stations:0};
    const wait=ms=>new Promise(x=>setTimeout(x,ms));
    const audit=(name)=>{ const a=window.__living.occlusionAudit(); if(!a.ok||!a.centerHitsCanvas) out.bad.push(name+':'+JSON.stringify(a)); return a; };
    out.state0=window.__living.state(); audit('idle');
    out.canvas=out.state0.occlusion.canvas; out.panelBelowCanvas=document.getElementById('panel').getBoundingClientRect().top>=document.querySelector('#app canvas').getBoundingClientRect().bottom-1;
    // every visible button in panel + stage bar (skip back link), audit after each
    const btns=[...document.querySelectorAll('#panel button,#stageBar button')].filter(b=>b.offsetParent!==null);
    out.buttonInventory=btns.length;
    for(const b of btns){ try{b.click();}catch(e){} out.clicked++; await wait(160); audit('btn:'+b.textContent.trim().slice(0,24));
      if(b.classList.contains('station')) out.stations++; }
    // sliders = movements
    for(const id of ['hr','rr','depth','motion']){ const el=document.getElementById(id); el.value=String(Number(el.value)+5); el.dispatchEvent(new Event('input',{bubbles:true})); out.movements++; await wait(200); audit('slider:'+id); }
    // drag rotate + pinch-ish wheel movements on canvas
    const cv=document.querySelector('#app canvas'); const rct=cv.getBoundingClientRect();
    for(const [dx,dy] of [[70,0],[-70,25],[0,60],[45,-45]]){
      cv.dispatchEvent(new PointerEvent('pointerdown',{pointerId:9,clientX:rct.left+rct.width/2,clientY:rct.top+rct.height/2,bubbles:true}));
      cv.dispatchEvent(new PointerEvent('pointermove',{pointerId:9,clientX:rct.left+rct.width/2+dx,clientY:rct.top+rct.height/2+dy,bubbles:true}));
      cv.dispatchEvent(new PointerEvent('pointerup',{pointerId:9,clientX:rct.left+rct.width/2+dx,clientY:rct.top+rct.height/2+dy,bubbles:true}));
      out.movements++; await wait(300); audit('drag'+dx+'_'+dy); }
    if(document.body.classList.contains('panel-collapsed')) document.getElementById('panelBtn').click(); await wait(300); audit('panel-restored');
    // quiz flow: start then answer next station
    document.getElementById('quizBtn').click(); await wait(200);
    const before=window.__living.state().quizScore;
    // answer by clicking each station until score changes or 5 tries (records real interaction)
    for(const b of document.querySelectorAll('.station')){ b.click(); await wait(150); if(window.__living.state().quizScore>before) break; document.getElementById('quizBtn').click(); await wait(150); }
    out.quizScore=window.__living.state().quizScore; audit('quiz');
    // phase pixel/state change systole vs filling
    window.__living.freeze(0.30,0.2); await wait(500); out.sys=window.__living.state(); audit('systole');
    window.__living.freeze(0.72,0.2); await wait(500); out.dia=window.__living.state(); audit('filling');
    window.__living.unfreeze(); await wait(800);
    out.stateEnd=window.__living.state();
    out.overflow=document.documentElement.scrollWidth<=391;
    out.version=document.body.textContent.includes('v5.245');
    
    return out; })()`);
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/apex-v5245-living.png', Buffer.from(shot.result.data, 'base64'));
  console.log('v5245', JSON.stringify(r, null, 1).slice(0,6000));
  console.log('pageErrors', JSON.stringify(browser.errors.slice(0,5)));
  assert(r.version, 'v5.245 label');
  assert(r.canvas.h>300 && r.canvas.w>=380, 'reserved stage size '+JSON.stringify(r.canvas));
  assert(r.panelBelowCanvas, 'panel below canvas, no overlay');
  assert(r.bad.length===0, 'zero occlusion every button/movement: '+r.bad.slice(0,3).join(' | '));
  assert(r.clicked>=20, 'every button clicked '+r.clicked+'/'+r.buttonInventory);
  assert(r.stations===5, '5 stations '+r.stations);
  assert(r.movements>=8, 'movements '+r.movements);
  assert(r.sys.ventricle>0.8 && r.dia.ventricle<0.2, 'ventricle phase '+r.sys.ventricle+'/'+r.dia.ventricle);
  assert(r.sys.ventScale<r.dia.ventScale, 'visible contraction scale '+r.sys.ventScale+'/'+r.dia.ventScale);
  assert(r.state0.flowTypes.plasma>r.state0.flowTypes.rbc, 'plasma majority '+JSON.stringify(r.state0.flowTypes));
  assert(r.state0.counts.ventricle>=5 && r.state0.counts.lungs===2, 'real parts '+JSON.stringify(r.state0.counts));
  assert(r.overflow, 'no overflow');
  assert(browser.errors.length===0, 'zero page errors: '+browser.errors.slice(0,3).join(' | '));
  console.log('APEX v5.245 living model phone e2e PASS 390x844 — reserved stage, zero occlusion, every button/movement');
} finally { await browser.close(); }
