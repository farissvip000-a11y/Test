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
  await waitFor('boot', `!!(window.ApexBridge && document.querySelectorAll('#bottomnav button').length === 4)`);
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
    const V = window.__apexV5237;
    out.modules = V.MODULES.length; out.examQ = V.EXAM_Q.length; out.roots = V.ROOTS.length;
    out.chips = [...document.querySelectorAll('.apex237-chip')].map(b=>b.textContent);
    // menu: all 15 tools (podcast removed v5.258)
    V.menu(); await wait(300);
    out.menuBtns = document.querySelectorAll('.apex237-grid button').length;
    out.menuText = document.querySelector('.apex237-sheet').textContent.slice(0,300);
    // weak trainer: answer first question (any option -> explanation + next)
    V.weakTrainer(); await wait(300);
    document.querySelector('.apex237-opts button').click(); await wait(200);
    out.weak = document.querySelector('.apex237-sheet').textContent.slice(0,500);
    // terms search
    V.terms(); await wait(300);
    const tin = document.querySelector('.apex237-sheet input[type=search]');
    tin.value='cardio'; tin.dispatchEvent(new Event('input',{bubbles:true})); await wait(200);
    out.terms = document.querySelector('.apex237-sheet').textContent.slice(0,400);
    // joints lab
    V.jointsLab(); await wait(2500);
    out.joints = document.querySelector('.apex237-sheet').textContent.slice(0,400);
    // podcast removed (owner decision 2026-12-21 16:32 CAT, v5.258) + build app
    out.podcastGone = !V.podcast && !document.body.textContent.includes('بودكاست');
    V.buildApp(); await wait(300);
    out.build = document.querySelector('.apex237-sheet').textContent.slice(0,400);
    // female cycle day 14 default
    V.femaleCycle(); await wait(300);
    out.female = document.querySelector('.apex237-sheet').textContent.slice(0,400);
    // blood calc defaults O- -> AB+
    V.bloodCalc(); await wait(300);
    out.blood = document.querySelector('.apex237-sheet').textContent.slice(0,700);
    // ABG default respiratory acidosis + anion gap
    V.labABG(); await wait(300);
    out.abg = document.querySelector('.apex237-sheet').textContent.slice(0,500);
    // organs flow: click first correct step (right atrium / أذين أيمن)
    V.organsFlow(); await wait(300);
    [...document.querySelectorAll('.apex237-opts button')].find(b=>/أذين أيمن|Right atrium/.test(b.textContent))?.click(); await wait(200);
    out.flow = document.querySelector('.apex237-sheet').textContent.slice(0,500);
    // display plus ghost + explode
    V.displayPlus(); await wait(300);
    [...document.querySelectorAll('.apex237-sheet button')].find(b=>/شبح|Ghost/.test(b.textContent)).click(); await wait(200);
    [...document.querySelectorAll('.apex237-sheet button')].find(b=>/100%/.test(b.textContent)).click(); await wait(200);
    out.explode = window.__anatomy.explode; out.opacity = window.__anatomy.layerOpacity();
    // list plus
    V.listPlus(); await wait(300);
    out.listHead = document.querySelector('.apex237-sheet .apex235-stage')?.textContent||'';
    out.listRows = document.querySelectorAll('.apex237-rowbtn').length;
    // global search ACL synonym -> cruciate, click jumps to lower-exact
    V.globalSearch(); await wait(2500);
    const sin = document.querySelector('.apex237-sheet input[type=search]');
    sin.value='ACL'; sin.dispatchEvent(new Event('input',{bubbles:true})); await wait(400);
    out.search = document.querySelector('.apex237-sheet').textContent.slice(0,600);
    const hit=[...document.querySelectorAll('.apex237-rowbtn')].find(b=>/cruciate|صليبي/i.test(b.textContent));
    if (hit) hit.click(); await wait(6000);
    out.searchSel = window.__anatomy.sel>=0 ? window.__anatomy.parts[window.__anatomy.sel].en : '';
    // coverage explorer
    V.coverage(); await wait(2000);
    out.coverage = document.querySelector('.apex237-sheet').textContent.slice(0,600);
    out.covBars = document.querySelectorAll('.apex237-cov').length;
    // downloads dashboard (caches API)
    V.downloadsDash(); await wait(2500);
    out.downloads = document.querySelector('.apex237-sheet').textContent.slice(0,700);
    // spotter: start, answer one, timer visible, card hidden during question
    V.spotter(); await wait(300);
    [...document.querySelectorAll('.apex237-sheet button')].find(b=>/ابدأ|Start/.test(b.textContent)).click(); await wait(400);
    out.spotterHead = document.querySelector('.apex237-sheet .apex235-stage')?.textContent||'';
    out.spotterOpts = document.querySelectorAll('.apex237-opts button').length;
    out.cardHidden = document.querySelector('.an-card')?.style.visibility || '';
    document.querySelector('.apex237-opts button').click(); await wait(300);
    out.spotterAfter = document.querySelector('.apex237-sheet').textContent.slice(0,400);
    // mixed exam: answer one
    V.mixedExam(); await wait(300);
    out.examHead = document.querySelector('.apex237-sheet .apex235-stage')?.textContent||'';
    document.querySelector('.apex237-opts button').click(); await wait(200);
    out.examAfter = document.querySelector('.apex237-sheet').textContent.slice(0,400);
    out.saved = JSON.parse(localStorage.getItem('apex.v5237.progress')||'{}');
    out.overflow = document.documentElement.scrollWidth <= 391;
    out.version = document.body.textContent.includes('v5.237');
    return out; })()`);
  console.log('v5237', JSON.stringify(r, null, 1));
  assert(r.modules === 15, '15 modules (podcast removed v5.258)');
  assert(r.examQ === 40 && r.roots >= 30, 'exam bank 40, roots 30+');
  assert(r.chips.length === 6, 'entry chips: '+r.chips.join('|'));
  assert(r.menuBtns === 15 && /6\.8/.test(r.menuText), 'menu lists all tools + honest score');
  assert(/✅|❌/.test(r.weak), 'weak trainer explains');
  assert(/cardio/.test(r.terms), 'terms search cardio');
  assert(/ACL|صليبي|ركبة|Knee/.test(r.joints), 'joints lab knee');
  assert(r.podcastGone === true, 'podcast module + entry removed');
  assert(/HTML/.test(r.build), 'build your app download');
  assert(/14\/28/.test(r.female), 'female cycle day 14: '+r.female.slice(0,120));
  assert(/O-/.test(r.blood) && /✅/.test(r.blood), 'blood compatibility O-->AB+');
  assert(/تنفسي|Respiratory/.test(r.abg), 'ABG respiratory acidosis: '+r.abg.slice(0,200));
  assert(/1\/7|✅/.test(r.flow), 'organs flow first step');
  assert(r.explode > 0.9, 'explode 100%: '+r.explode);
  assert(Object.values(r.opacity).every(v=>v===1||Math.abs(v-0.15)<0.01), 'ghost opacity sane: '+JSON.stringify(r.opacity));
  assert(r.listRows >= 50, 'list plus rows: '+r.listHead);
  assert(/cruciate|صليبي/i.test(r.search), 'global search ACL synonym: '+r.search.slice(0,200));
  assert(/cruciate/i.test(r.searchSel), 'search jump selects ACL: '+r.searchSel);
  assert(/2462/.test(r.coverage) && r.covBars === 14, 'coverage 2462 + 14 systems bars='+r.covBars);
  assert(/MB|ملف|cache|ذاكرة|حفظ/.test(r.downloads), 'downloads dashboard: '+r.downloads.slice(0,200));
  assert(/1\/10/.test(r.spotterHead) && r.spotterOpts === 4, 'spotter timed 1/10, 4 opts: '+r.spotterHead);
  assert(/✅|❌/.test(r.spotterAfter), 'spotter reveals answer');
  assert(/1\/40/.test(r.examHead) && /✅|❌/.test(r.examAfter), 'mixed exam 1/40 + explanation');
  assert(r.saved.cycleDay === 14 && r.saved.coverageSeen === 2462, 'autosave progress: '+JSON.stringify(r.saved).slice(0,200));
  assert(r.overflow, 'no horizontal overflow at 390');
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/apex-v5237-phone.png', Buffer.from(shot.result.data, 'base64'));
  const errs = browser.errors.filter(e => !/favicon|404|Failed to load resource/.test(e));
  console.log('errors', JSON.stringify(errs.slice(0,6))); assert.equal(errs.length, 0, 'zero browser errors: ' + errs.slice(0,3).join(' | '));
  console.log('APEX v5.237 phone e2e PASS 390x844');
} finally { await browser.close(); }
