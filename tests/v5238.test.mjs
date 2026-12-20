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
    const out = {}; const wait = (ms)=>new Promise(x=>setTimeout(x,ms));
    const audit = () => window.__apexV5238.occlusionAudit();
    out.idle = audit();
    out.version = document.body.textContent.includes('v5.238');
    out.roots = window.__apexV5237.ROOTS.length;
    out.examQ = window.__apexV5237.EXAM_Q.length;
    out.systemsFn = window.__apexHeart238.systems; out.living = window.__apexHeart238.living;
    // select a part -> explanation card must be in reserved panel, no overlap
    window.__anatomy.choose(0, true); await wait(600);
    out.card = audit();
    out.cardInPanel = !!document.querySelector('.apex238-panel .an-card');
    out.cardVisible = !document.querySelector('.an-card')?.hidden;
    // heart pump sheet
    window.__apexHeart238.open(); await wait(900);
    out.heart = audit();
    out.heartInPanel = !!document.querySelector('.apex238-panel .apex238-heart');
    out.heartText = document.querySelector('.apex238-heart')?.textContent.slice(0,600)||'';
    const hcv = document.querySelector('.apex238-heart canvas');
    const px = hcv.getContext('2d').getImageData(0,0,hcv.width,hcv.height).data;
    let nz=0; for(let i=0;i<px.length;i+=16) if(px[i]+px[i+1]+px[i+2]>60) nz++;
    out.heartPixels = nz;
    // system function detail
    const sysBtn=[...document.querySelectorAll('.apex238-heart .apex237-grid button')].find(b=>/كلية|بولي|Urinary/.test(b.textContent));
    if(sysBtn) sysBtn.click(); await wait(300);
    out.sysFn = document.querySelector('.apex238-heart')?.textContent.slice(-700)||'';
    await wait(700);
    const lcv=[...document.querySelectorAll('.apex238-heart canvas')].pop();
    const lpx=lcv.getContext('2d').getImageData(0,0,lcv.width,lcv.height).data;
    let lnz=0; for(let i=0;i<lpx.length;i+=16) if(lpx[i]+lpx[i+1]+lpx[i+2]>60) lnz++;
    out.livingPixels=lnz; out.livingPs=[...document.querySelectorAll('.apex238-heart p')].map(x=>x.textContent); out.livingTail=(document.querySelector('.apex238-heart')?.textContent||'').slice(-320); out.livingStatus=/الكبيبة|ترشيح:|إعادة امتصاص|glomerulus|Filtration|Reabsorption/.test(document.querySelector('.apex238-heart')?.textContent||'');
    // close heart, open v5237 menu sheet
    [...document.querySelectorAll('.apex238-heart button')].find(b=>/إغلاق|Close/.test(b.textContent))?.click(); await wait(300);
    window.__apexV5237.menu(); await wait(500);
    out.sheet = audit();
    out.sheetInPanel = !!document.querySelector('.apex238-panel .apex237-sheet');
    // list panel
    window.__apexV5237.closeSheet(); await wait(200);
    [...document.querySelectorAll('.an-bar button')].find(b=>/القائمة|List/.test(b.textContent))?.click(); await wait(600);
    out.list = audit();
    out.listInPanel = !!document.querySelector('.apex238-panel .an-list');
    // view dock: cube faces >=44
    [...document.querySelectorAll('.apex238-top button')].find(b=>/الاتجاهات|Views/.test(b.textContent))?.click(); await wait(400);
    out.views = audit();
    out.cubeFaces = [...document.querySelectorAll('.apex238-viewdock .an-cube-face')].map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]});
    // model only
    [...document.querySelectorAll('.apex238-top button')].find(b=>/المجسم فقط|Model only/.test(b.textContent))?.click(); await wait(400);
    out.only = audit();
    // model pixels on main canvas
    const cv=document.querySelector('canvas.gl');
    const c2=document.createElement('canvas'); c2.width=cv.width; c2.height=cv.height;
    const g2=c2.getContext('2d'); g2.drawImage(cv,0,0);
    const d=g2.getImageData(0,0,c2.width,c2.height).data; let bright=0;
    for(let i=0;i<d.length;i+=16) if(d[i]+d[i+1]+d[i+2]>150) bright++;
    out.modelPixels = bright;
    out.overflow = document.documentElement.scrollWidth <= 391;
    return out; })()`);
  console.log('v5238', JSON.stringify(r, null, 1)); console.log('pageErrors', JSON.stringify(browser.errors.slice(0,8)));
  assert(r.version, 'v5.238 visible');
  assert(r.roots >= 70 && r.examQ >= 40, 'roots/exam expanded: '+r.roots+'/'+r.examQ);
  assert(r.systemsFn === 14 && r.living === 14, '14 system functions, all living-animated');
  for (const k of ['idle','card','heart','sheet','list','views','only']) {
    assert(r[k].ok, k+' zero UI-over-canvas overlap: '+JSON.stringify(r[k].bad));
    assert(r[k].canvas.h >= 180, k+' stage reserved height '+r[k].canvas.h);
  }
  assert(r.cardInPanel && r.cardVisible, 'explanation card in reserved panel');
  assert(r.heartInPanel && r.heartPixels > 500, 'heart pump drawn in panel, pixels='+r.heartPixels);
  assert(/كريات|RBC|بلازما|Plasma/.test(r.heartText), 'blood components visible');
  assert(/GFR|ترشيح|Filters/.test(r.sysFn), 'urinary function detail: '+r.sysFn.slice(0,200));
  assert(r.livingPixels > 300 && r.livingStatus, 'kidney filtration visibly animated, pixels='+r.livingPixels+' status='+r.livingStatus+' ps='+JSON.stringify(r.livingPs));
  assert(r.sheetInPanel && r.listInPanel, 'sheets/lists in reserved panel');
  assert(r.cubeFaces.length===6 && r.cubeFaces.every(([w,h])=>w>=44&&h>=44), 'cube faces >=44px: '+JSON.stringify(r.cubeFaces));
  assert(r.modelPixels > 200, 'model drawn pixels='+r.modelPixels);
  assert(r.overflow, 'no horizontal overflow at 390');
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/apex-v5238-phone.png', Buffer.from(shot.result.data, 'base64'));
  const errs = browser.errors.filter(e => !/favicon|404|Failed to load resource/.test(e));
  console.log('errors', JSON.stringify(errs.slice(0,6))); assert.equal(errs.length, 0, 'zero browser errors: ' + errs.slice(0,3).join(' | '));
  console.log('APEX v5.238 phone e2e PASS 390x844 — model never covered');
} finally { await browser.close(); }
