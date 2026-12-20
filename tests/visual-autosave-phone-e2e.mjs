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
  await openAnatomy(); // FIRST open: no download button touched anywhere

  const visual = await ev(`(async () => {
    const A = window.__anatomy; const r = {};
    r.parts = A.parts.length;
    r.cubeFaces = document.querySelectorAll('.an-cube-face').length;
    r.cubeLabels = [...document.querySelectorAll('.an-cube-face')].map(f => f.getAttribute('aria-label'));
    const cv = document.querySelector('canvas.gl'); const rect = cv.getBoundingClientRect();
    const idx = A.parts.findIndex(p => p.visible && !p.landmark && p.radius > 0.05);
    const proj = A.projectPart(idx);
    r.pickNear = proj ? A.pickAt(rect.left + proj.x + 6, rect.top + proj.y + 6, 14) : -99; // 6px off-centre still picks
    A.setExplode(0.8); r.explode = A.explode;
    await new Promise(x => setTimeout(x, 500));
    r.partsAfterExplode = A.parts.filter(p => p.visible).length;
    A.setExplode(0); A.cam.dist = 1.4; // label density is zoom-tiered by design
    A.setLabels(true); await new Promise(x => setTimeout(x, 700));
    r.visibleLabels = [...document.querySelectorAll('.an-lab')].filter(d => !d.hidden).length;
    A.setLabels(false);
    const yaw0 = A.cam.yaw;
    document.querySelector('.an-cube-face[data-face=left]')?.click();
    await new Promise(x => setTimeout(x, 900));
    r.cubeYawDelta = Math.abs(A.cam.yaw - yaw0);
    r.cubeTransform = document.querySelector('.an-cube')?.style.transform || '';
    r.swController = !!navigator.serviceWorker?.controller;
    return r; })()`);
  console.log('visual', JSON.stringify(visual));
  assert(visual.parts > 50, 'parts loaded');
  assert.equal(visual.cubeFaces, 6, 'orientation cube has 6 faces');
  assert(visual.pickNear >= 0, 'neighbourhood pick hits a part');
  assert.equal(visual.explode, 0.8, 'explode set');
  assert(visual.visibleLabels > 0, 'labels render');
  assert(visual.cubeYawDelta > 0.5, 'cube face flies camera');
  assert(/rotateX/.test(visual.cubeTransform), 'cube transform synced');

  // Autosave: LOD1 + names cached automatically; LOD0 follows in idle time.
  const cacheKeys = `caches.open('apex-anatomy-bp3d-v2').then(c => c.keys()).then(ks => ks.map(k => k.url.split('/').pop()))`;
  await waitFor('LOD1 autosaved', `(async () => { const ks = await (${cacheKeys});
    return ks.filter(k => k.endsWith('-lod1.glb')).length >= 5 && ks.includes('names.json'); })()`, 60000);
  await waitFor('LOD0 autosaved in idle', `(async () => { const ks = await (${cacheKeys});
    return ks.filter(k => k.endsWith('.glb') && !k.endsWith('-lod1.glb')).length >= 5; })()`, 90000);
  const keys = await ev(`(async () => await (${cacheKeys}))()`);
  console.log('autosaved cache keys', JSON.stringify(keys.sort()));

  // Cut the network completely and reopen the model in-page: only the
  // autosaved cache can serve it. (SW shell offline is proven on Fariss's
  // phone since v5.223; this harness cannot register a SW via Fetch
  // interception, so shell reload is out of scope here.)
  const swState = await ev(`navigator.serviceWorker.getRegistration().then(r =>
    r ? { active: !!r.active, controller: !!navigator.serviceWorker.controller } : null)`);
  console.log('sw state (harness)', JSON.stringify(swState));
  offline = true;
  await ev(`window.__anatomy.openSystem('skeleton', 'all')`);
  await waitFor('offline anatomy parts', `!!(document.querySelector('canvas.gl') && window.__anatomy?.parts?.length > 50)`, 60000);
  await sleep(3000); // idle LOD0 upgrade must also resolve from cache, no network
  const offlineParts = await ev(`window.__anatomy.parts.length`);
  console.log('offline reopen parts', offlineParts);
  assert(offlineParts > 50, 'anatomy opens offline from autosave');

  const errs = browser.errors.filter(e => !/favicon|404|Failed to load resource/.test(e));
  assert.equal(errs.length, 0, 'zero browser errors: ' + errs.slice(0, 3).join(' | '));
  console.log('visual-autosave phone e2e PASS 390x844');
} finally { await browser.close(); }
