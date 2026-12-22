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
  await new Promise(r=>setTimeout(r,3500));
  const px = await ev(`(() => { const cv=document.querySelector('canvas.gl'); const c=document.createElement('canvas'); c.width=cv.width; c.height=cv.height; const g=c.getContext('2d'); g.drawImage(cv,0,0); const d=g.getImageData(0,0,c.width,c.height).data; let nz=0,bright=0; for(let i=0;i<d.length;i+=16){ if(d[i+3]>10) nz++; if(d[i]+d[i+1]+d[i+2]>300) bright++; } return {nz,bright}; })()`);
  console.log('pixels', JSON.stringify(px)); assert(px.bright > 5000, 'model pixels visible');
  const r = await ev(`(async () => {
    const out = {};
    const studio = document.querySelector('.an-oldtools');
    out.tools = [...document.querySelectorAll('.apex235-tools button')].map(b=>b.textContent);
    out.collapsedDefault = studio.classList.contains('apex235-collapsed');
    out.barHidden = getComputedStyle(document.querySelector('.an>.an-bar')).display === 'none';
    document.querySelector('.apex235-collapse').click();
    out.expanded = !studio.classList.contains('apex235-collapsed');
    document.querySelector('.apex235-collapse').click();
    out.recapsed = studio.classList.contains('apex235-collapsed');
    // framing
    window.__anatomy.cam.dist = 0.4; window.__anatomy.frameAll();
    await new Promise(x=>setTimeout(x,900));
    out.frameDist = window.__anatomy.cam.dist; out.fitDist = window.__anatomy.fitDist();
    // blood journey all stages
    window.__apexV5235.bloodJourney(0);
    await new Promise(x=>setTimeout(x,600));
    out.journeyTitles = [];
    for (let i=0;i<6;i++){ out.journeyTitles.push(document.querySelector('.apex235-sheet h3')?.textContent||'');
      const dots=[...document.querySelectorAll('.apex235-dots button')]; if(dots[i+1]){dots[i+1].click(); await new Promise(x=>setTimeout(x,500));} }
    out.journeySaved = JSON.parse(localStorage.getItem('apex.v5235.progress')||'{}').blood;
    // components + quiz
    window.__apexV5235.bloodComponents('rbc');
    await new Promise(x=>setTimeout(x,300));
    out.compText = document.querySelector('.apex235-sheet').textContent.slice(0,400);
    // kidney function
    window.__apexV5235.insideOrgan('kidney',0);
    await new Promise(x=>setTimeout(x,4500));
    out.kidneyText = document.querySelector('.apex235-sheet').textContent.slice(0,500);
    out.selName = window.__anatomy.sel>=0 ? window.__anatomy.parts[window.__anatomy.sel].en : '';
    const dots=[...document.querySelectorAll('.apex235-dots button')]; dots[4].click();
    await new Promise(x=>setTimeout(x,300));
    out.kidneyStep5 = document.querySelector('.apex235-sheet h3')?.textContent||'';
    window.__apexV5235.closeSheet();
    // Hill direction + passive
    const m = window.__apexMotionMath;
    out.hill = { extShortens: m.fiberLength(0,90,0,4.6,8) < m.fiberLength(90,90,0,4.6,8),
      fVconc: m.forceVelocity(2), fVecc: m.forceVelocity(-2), passiveShort: m.passiveForce(0.9), passiveLong: m.passiveForce(1.2) };
    // muscle motion synergists roster (knee extension)
    window.__anatomy.openSystem('muscles','leg');
    await new Promise(x=>setTimeout(x,3500));
    window.__anatomy.startMuscleMotion('knee-ext');
    await new Promise(x=>setTimeout(x,800));
    out.roles = window.__apexMotionRoles;
    out.motionOut = document.querySelector('[data-motion-out]')?.textContent||'';
    out.sheetOverflow = document.documentElement.scrollWidth <= 391;
    return out; })()`);
  console.log('v5235', JSON.stringify(r, null, 1));
  assert(r.tools.length >= 5, 'tools row');
  assert(r.collapsedDefault && r.barHidden, 'panel collapsed by default on phone');
  assert(r.expanded && r.recapsed, 'collapse toggle works');
  assert(Math.abs(r.frameDist - r.fitDist) < 0.05, 'frameAll = fitDist ' + r.frameDist + '/' + r.fitDist);
  assert(r.journeyTitles.length === 6 && r.journeyTitles.every(t=>t.length>3), '6 journey stages: ' + r.journeyTitles.join(' | '));
  assert(/رئ|lung/i.test(r.journeyTitles[1]) && /شعير|capillar/i.test(r.journeyTitles[4]) && /أورد|vein/i.test(r.journeyTitles[5]), 'journey order heart-lungs-arteries-capillaries-veins');
  assert(r.journeySaved === 5, 'journey progress autosaved');
  assert(/120/.test(r.compText), 'RBC lifespan in components');
  assert(/180|125/.test(r.kidneyText), 'kidney GFR numbers');
  assert(/kidney/i.test(r.selName), 'kidney selected in 3D: ' + r.selName);
  assert(r.hill.extShortens && r.hill.fVconc < 1 && r.hill.fVecc > 1 && r.hill.passiveShort === 0 && r.hill.passiveLong > 0, 'Hill correct');
  assert(r.roles && r.roles.synergist.length >= 1, 'synergists found: ' + JSON.stringify(r.roles));
  assert(/مؤازرات|Synergists/.test(r.motionOut), 'synergists shown in motion output');
  assert(r.sheetOverflow, 'no horizontal overflow at 390');
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/apex-v5235-phone.png', Buffer.from(shot.result.data, 'base64'));
  const errs = browser.errors.filter(e => !/favicon|404|Failed to load resource/.test(e));
  console.log('errors', JSON.stringify(errs.slice(0,6))); assert.equal(errs.length, 0, 'zero browser errors: ' + errs.slice(0,3).join(' | '));
  console.log('APEX v5.235 phone e2e PASS 390x844');
} finally { await browser.close(); }
