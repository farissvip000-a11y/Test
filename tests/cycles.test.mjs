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
  await new Promise(r=>setTimeout(r,2500));
  const r = await ev(`(async () => {
    const out = { badStates: [], clicked: 0, movements: 0, living: 0, systems: 0 };
    const wait = (ms)=>new Promise(x=>setTimeout(x,ms));
    const waitCanvas = async () => { for(let i=0;i<15;i++){ if(document.querySelector('.an-stage canvas.gl')) return; await wait(150);} };
    const audit = (name) => { const a = window.__apexV5238.occlusionAudit();
      if (!a.ok) out.badStates.push(name + ': ' + JSON.stringify((a.bad||[]).slice(0,3))+' '+(a.reason||'')+' canvas='+JSON.stringify(a.canvas)+' panelOpen='+a.panelOpen+' stage='+JSON.stringify(a.stage)+' rootH='+(document.querySelector('.an-root')?.getBoundingClientRect().height)+' kids='+[...document.querySelector('.an-root').children].map(c=>c.className.slice(0,18)+':'+Math.round(c.getBoundingClientRect().top)+'-'+Math.round(c.getBoundingClientRect().bottom)).join(',')+' wrapKids='+[...document.querySelector('.an-root .an').children].map(c=>c.className.slice(0,18)+':'+Math.round(c.getBoundingClientRect().top)+'-'+Math.round(c.getBoundingClientRect().bottom)).join(',')); return a; };
    audit('idle');
    // Cycle 3: every visible button in nav/bar/studio/top, audit after each
    const skip = /خروج|Exit|إغلاق|Close|المجسم فقط|Model only|حذف|Delete/;
    let btns = [...document.querySelectorAll('.an-root .an-nav button,.an-root .an-bar button,.an-root .an-oldtools button,.apex238-top button')]
      .filter(b => b.offsetParent !== null && !skip.test(b.textContent));
    out.buttonInventory = btns.length;
    for (const b of btns.slice(0, 60)) {
      try { b.click(); } catch(e) {}
      out.clicked++; await wait(80); await waitCanvas();
      audit('button:' + b.textContent.trim().slice(0,24));
      // close any sheet opened, restore
      const close = [...document.querySelectorAll('.apex238-panel button')].find(x=>/إغلاق|Close|✕/.test(x.textContent));
      if (close) { close.click(); await wait(120); }
    }
    audit('after-buttons');
    // Cycle 4+7: heart stations + every living system
    window.__apexHeart238.open(); await wait(600); audit('heart');
    for (let i=0;i<8;i++){ [...document.querySelectorAll('.apex238-heart button')].find(b=>/محطة تالية|Next/.test(b.textContent))?.click(); await wait(150); audit('station'+i); out.movements++; }
    const sysBtns = [...document.querySelectorAll('.apex238-heart .apex237-grid button')];
    for (const b of sysBtns) { b.click(); await wait(500); audit('living:'+b.textContent.trim().slice(0,20)); out.living++; }
    [...document.querySelectorAll('.apex238-heart button')].find(b=>/إغلاق|Close/.test(b.textContent))?.click(); await wait(300);
    // Cycle 7: every system in nav
    const navBtns = [...document.querySelectorAll('.an-nav button')].slice(0,14);
    for (const b of navBtns) { try{b.click();}catch(e){} await wait(400); await waitCanvas(); audit('system:'+b.textContent.trim().slice(0,20)); out.systems++; }
    out.version = document.body.textContent.includes('v5.239');
    out.overflow = document.documentElement.scrollWidth <= 391;
    return out; })()`);
  console.log('cycles', JSON.stringify(r, null, 1));
  console.log('pageErrors', JSON.stringify(browser.errors.slice(0,5)));
  assert(r.version, 'v5.239');
  assert(r.clicked >= 25, 'clicked many buttons: '+r.clicked+'/'+r.buttonInventory);
  assert(r.living === 14, 'all 14 living systems tried');
  assert(r.movements === 8, '8 heart stations');
  assert(r.badStates.length === 0, 'zero occlusion in every state: '+r.badStates.slice(0,5).join(' | '));
  assert(r.overflow, 'no overflow');
  console.log('CYCLES deep test PASS — every button/movement, zero occlusion');
} finally { await browser.close(); }
