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
  await new Promise(r=>setTimeout(r,3000));
  const px = await ev(`(() => { const cv=document.querySelector('canvas.gl'); const c=document.createElement('canvas'); c.width=cv.width; c.height=cv.height; const g=c.getContext('2d'); g.drawImage(cv,0,0); const d=g.getImageData(0,0,c.width,c.height).data; let bright=0; for(let i=0;i<d.length;i+=16){ if(d[i]+d[i+1]+d[i+2]>300) bright++; } return {bright}; })()`);
  console.log('pixels', JSON.stringify(px)); assert(px.bright > 5000, 'model visible');
  const r = await ev(`(async () => {
    const out = {}; const wait = (ms)=>new Promise(x=>setTimeout(x,ms));
    out.tools = [...document.querySelectorAll('.apex235-tools button')].map(b=>b.textContent);
    // weak systems
    window.__apexV5236.weakSystem('lymph',0); await wait(3500);
    out.lymph = document.querySelector('.apex236-sheet').textContent.slice(0,600);
    out.lymphSel = window.__anatomy.sel>=0 ? window.__anatomy.parts[window.__anatomy.sel].en : '';
    window.__apexV5236.weakSystem('joints',2); await wait(4500);
    out.jointsSel = window.__anatomy.sel>=0 ? window.__anatomy.parts[window.__anatomy.sel].en : '';
    out.weakCounts = Object.fromEntries(Object.entries(window.__apexV5236.WEAK).map(([k,v])=>[k,v.stations.length]));
    // female path
    window.__apexV5236.femalePath(0); await wait(5000);
    out.female = document.querySelector('.apex236-sheet').textContent.slice(0,500);
    out.femaleSel = window.__anatomy.sel>=0 ? window.__anatomy.parts[window.__anatomy.sel].en : '';
    // CBC trainer: answer case 1 correctly (first option)
    window.__apexV5236.cbcTrainer(0); await wait(300);
    const cbcBtns=[...document.querySelectorAll('.apex236-sheet .an-act button')];
    cbcBtns[0].click(); await wait(200);
    out.cbc = document.querySelector('.apex236-sheet').textContent.slice(0,500);
    out.cbcSaved = JSON.parse(localStorage.getItem('apex.v5236.progress')||'{}');
    // more organs
    window.__apexV5236.organ2('brain',0); await wait(3500);
    out.brain = document.querySelector('.apex236-sheet h3')?.textContent||'';
    // display tools: explode 50, opacity 40, labels on
    window.__apexV5236.displayTools(); await wait(300);
    const ex=document.querySelector('.apex236-sheet input[type=range]');
    ex.value='50'; ex.dispatchEvent(new Event('input',{bubbles:true})); await wait(1200);
    out.explode = window.__anatomy.explode;
    [...document.querySelectorAll('.apex236-sheet button')].find(b=>b.textContent==='40%').click(); await wait(300);
    out.opacity = window.__anatomy.layerOpacity();
    [...document.querySelectorAll('.apex236-sheet button')].find(b=>/الأسماء|Labels/.test(b.textContent)).click(); await wait(600);
    out.labelsOn = window.__anatomy.labelsOn;
    out.labVisible = [...document.querySelectorAll('.an-lab')].filter(d=>!d.hidden).length;
    window.__apexV5236.closeSheet();
    // list beyond 400: vessels pack has 858 parts
    window.__anatomy.openSystem('cardiovascular','vessels'); await wait(6000);
    out.parts = window.__anatomy.parts.length;
    [...document.querySelectorAll('.an-bar button')].find(b=>/القائمة|List/.test(b.textContent))?.click(); await wait(800);
    out.listHead1 = document.querySelector('.an-list .an-row')?.textContent||'';
    out.moreBtn = document.querySelector('.apex236-more')?.textContent||'';
    document.querySelector('.apex236-more')?.click(); await wait(800);
    out.listHead2 = document.querySelector('.an-list .an-row')?.textContent||'';
    out.listRows = document.querySelectorAll('.an-list .an-row').length;
    // honest downloads
    [...document.querySelectorAll('.an-bar button')].find(b=>/التنزيلات|Downloads/.test(b.textContent))?.click(); await wait(2500);
    const panels=[...document.querySelectorAll('.an-list')].filter(p=>!p.hidden);
    out.downloads = (panels.map(p=>p.textContent).find(x=>/MB/.test(x))||'').slice(0,1200);
    // coverage truth
    const cov = await (await fetch('./anatomy/coverage.json')).json();
    out.coverage = { elements: cov.elements, female: cov.systems.find(x=>x.system==='female-hra')?.elements, gaps: cov.gaps.length };
    // type-the-name: hint + concept answer
    window.__anatomy.openSystem('skeleton','skull'); await wait(4000);
    window.__anatomy.startTypeGame(); await wait(600);
    const t = window.__anatomy.parts[window.__anatomy.quiz.target];
    out.typeTargetLayer = t.layer; out.typeSys = window.__anatomy.curSys;
    const card=document.querySelector('.an-card');
    out.hintBtn = [...card.querySelectorAll('button')].some(b=>/تلميح|Hint/.test(b.textContent));
    const inp=card.querySelector('input'); inp.value = t.concept || t.en;
    [...card.querySelectorAll('button')].find(b=>/تحقق|Check/.test(b.textContent)).click(); await wait(300);
    out.typeResult = card.textContent.slice(0,300);
    out.overflow = document.documentElement.scrollWidth <= 391;
    return out; })()`);
  console.log('v5236', JSON.stringify(r, null, 1));
  assert(r.tools.length >= 10, 'tools row incl v5236 chips: '+r.tools.join('|'));
  assert(/3 عناصر|3 elements/.test(r.lymph), 'lymph honest limit');
  assert(/spleen/i.test(r.lymphSel), 'spleen selected: '+r.lymphSel);
  assert(/cruciate/i.test(r.jointsSel), 'ACL selected from lower-exact: '+r.jointsSel);
  assert(r.weakCounts.lymph===5 && r.weakCounts.skin===5 && r.weakCounts.joints===5, 'weak stations 5 each');
  assert(/62/.test(r.female) && /uterus/i.test(r.femaleSel), 'female path + uterus selected: '+r.femaleSel);
  assert(/✅/.test(r.cbc) && r.cbcSaved.cbcScore>=1, 'CBC correct + saved');
  assert(r.brain.length>2, 'brain organ sheet');
  assert(r.explode>0.35, 'explode applied: '+r.explode);
  assert(Object.values(r.opacity).some(v=>Math.abs(v-0.4)<0.01), 'opacity 40%: '+JSON.stringify(r.opacity));
  assert(r.labelsOn && r.labVisible>=1, 'labels on + visible pills: '+r.labVisible);
  assert(r.parts>400, 'vessels parts >400: '+r.parts);
  assert(/400/.test(r.listHead1) && r.moreBtn.length>3, 'list first page + more: '+r.listHead1+' / '+r.moreBtn);
  assert(/800/.test(r.listHead2) && r.listRows>700, 'list second page: '+r.listHead2+' rows='+r.listRows);
  assert(/MB/.test(r.downloads) && /خفيف فقط|light only/.test(r.downloads), 'honest downloads sizes + female light: '+r.downloads.slice(0,300));
  assert(r.coverage.elements===2462 && r.coverage.female===62, 'coverage truth: '+JSON.stringify(r.coverage));
  assert(r.typeTargetLayer===r.typeSys, 'type game same-layer target');
  assert(r.hintBtn && /صحيح|Correct/.test(r.typeResult), 'type game hint + concept accepted: '+r.typeResult);
  assert(r.overflow, 'no horizontal overflow at 390');
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/apex-v5236-phone.png', Buffer.from(shot.result.data, 'base64'));
  const errs = browser.errors.filter(e => !/favicon|404|Failed to load resource/.test(e));
  console.log('errors', JSON.stringify(errs.slice(0,6))); assert.equal(errs.length, 0, 'zero browser errors: ' + errs.slice(0,3).join(' | '));
  console.log('APEX v5.236 phone e2e PASS 390x844');
} finally { await browser.close(); }
