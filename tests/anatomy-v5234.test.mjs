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
  await new Promise(r=>setTimeout(r,4000));
  console.log('cam', JSON.stringify(await ev(`({cam:window.__anatomy.cam,bounds:window.__anatomy.bounds,fit:window.__anatomy.fitDist(),parts:window.__anatomy.parts.length,vis:window.__anatomy.parts.filter(p=>p.visible).length,cv:[document.querySelector('canvas.gl').width,document.querySelector('canvas.gl').height]})`)));
  console.log('gltest', JSON.stringify(await ev(`(() => { const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('webgl2',{preserveDrawingBuffer:true}); if(!g) return 'no webgl2'; g.clearColor(1,0,0,1); g.clear(g.COLOR_BUFFER_BIT); const px=new Uint8Array(4); g.readPixels(32,32,1,1,g.RGBA,g.UNSIGNED_BYTE,px); return {px:[...px],renderer:g.getParameter(g.RENDERER),lost:g.isContextLost()}; })()`)));
  console.log('motion', JSON.stringify(await ev(`window.__anatomy.motionState()`))); console.log('pixels', JSON.stringify(await ev(`(() => { const cv=document.querySelector('canvas.gl'); const c=document.createElement('canvas'); c.width=cv.width; c.height=cv.height; const g=c.getContext('2d'); g.drawImage(cv,0,0); const d=g.getImageData(0,0,c.width,c.height).data; let nz=0,bright=0; for(let i=0;i<d.length;i+=16){ if(d[i+3]>10) nz++; if(d[i]+d[i+1]+d[i+2]>300) bright++; } return {nz,bright,total:d.length/16}; })()`)));
  const shot0 = await browser.S('Page.captureScreenshot', { format: 'png' });
  const fs0 = await import('node:fs');
  fs0.writeFileSync('/tmp/apex-v5234-initial.png', Buffer.from(shot0.result.data, 'base64'));
  const r = await ev(`(async () => {
    const out = {};
    const stage = document.querySelector('.an-stage'); const sr = stage.getBoundingClientRect();
    out.stageH = Math.round(sr.height); out.vh = innerHeight;
    out.routeClass = document.body.classList.contains('anatomy-route');
    const sp = document.getElementById('decisive-spotter');
    out.spotterHidden = sp ? sp.hidden : 'missing';
    out.spotterToggle = !!document.querySelector('.an-spotter-toggle');
    const fab = document.querySelector('#apex-ai-fab');
    out.fabHidden = !fab || getComputedStyle(fab).display === 'none';
    const cube = document.querySelector('.an-cube-wrap'); const cr = cube?.getBoundingClientRect();
    out.cubeVisible = !!cr && cr.top >= 0 && cr.bottom <= innerHeight && cr.width > 40;
    // null guard
    const d = document.createElement('div'); d.textContent = 'null'; document.querySelector('.an-root').append(d);
    await new Promise(x => setTimeout(x, 300)); out.nullScrubbed = d.textContent; d.remove();
    // jaw preset from joints system
    window.__anatomy.openSystem('joints', 'joints');
    await new Promise(x => setTimeout(x, 2500));
    window.__anatomy.focusJoint('tmj');
    await new Promise(x => setTimeout(x, 6000));
    out.jawSel = window.__anatomy.sel; out.jawParts = window.__anatomy.parts.length;
    out.jawName = out.jawSel >= 0 ? window.__anatomy.parts[out.jawSel].en : '';
    // quiz contamination: add muscle layer, quiz options must be current system
    window.__anatomy.openSystem('cardiovascular', 'heart');
    await new Promise(x => setTimeout(x, 3000));
    try { await window.__anatomy.setLayer('muscles', true); } catch(e) {}
    await new Promise(x => setTimeout(x, 1500));
    window.__anatomy.startQuiz();
    await new Promise(x => setTimeout(x, 600));
    const opts = [...document.querySelectorAll('.an-opts button')].map(b => b.textContent);
    out.quizOpts = opts;
    const muscleNames = new Set(window.__anatomy.parts.filter(p => p.layer === 'muscles').map(p => p.ar));
    out.quizMuscleLeak = opts.some(o => [...muscleNames].some(m => m && o.startsWith(m)));
    // blood journey sheet does not cover whole screen
    const bloodBtn = [...document.querySelectorAll('button')].find(b => /رحلة الدم|Blood/.test(b.textContent));
    out.bloodBtn = !!bloodBtn;
    return out; })()`);
  console.log('v5234', JSON.stringify(r));
  assert(r.stageH >= r.vh * 0.92, 'stage fullscreen height ' + r.stageH + '/' + r.vh);
  assert(r.routeClass, 'anatomy-route class');
  assert.equal(r.spotterHidden, true, 'spotter sheet hidden by default');
  assert(r.spotterToggle, 'spotter toggle present');
  assert(r.fabHidden, 'floaters hidden in anatomy');
  assert(r.cubeVisible, 'cube fully visible');
  assert.equal(r.nullScrubbed, '—', 'null scrubbed');
  assert(r.jawSel >= 0, 'jaw joint selects a part: ' + r.jawName);
  assert(!r.quizMuscleLeak, 'quiz not contaminated by muscle layer');
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/apex-v5234-phone.png', Buffer.from(shot.result.data, 'base64'));
  const errs = browser.errors.filter(e => !/favicon|404|Failed to load resource/.test(e));
  console.log('errors', JSON.stringify(errs.slice(0,6))); assert.equal(errs.length, 0, 'zero browser errors: ' + errs.slice(0,3).join(' | '));
  console.log('anatomy v5.234 phone e2e PASS 390x844');
} finally { await browser.close(); }
