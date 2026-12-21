// devices-v5260-e2e.mjs — browser smoke for device-functions merge (v5.260).
// Boots APEX: ApexDeviceFn numeric core live (14x3 stages, blood journey 6,
// kidney 5), anatomy render defines __apexHeart240 and its open() starts
// the real heart pump, v5238 heart button delegates to it, zero errors.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';

const root = process.argv[2] || new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('PASS', m); } else { fail++; console.log('FAIL', m); } };

async function launchBrowser() {
  const profile = `/tmp/apex-devices-smoke-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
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
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const raw = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!raw.trim()) continue;
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; }
      if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '').slice(0, 200));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200));
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon|404/.test(m.params.entry.text)) errors.push('LOG: ' + m.params.entry.text.slice(0, 200));
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[/\\])+/, ''));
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable'); await S('DOM.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  const waitFor = async (expression, label, tries = 80) => {
    for (let i = 0; i < tries; i++) { if (await evaluate(expression).catch(() => false)) return; await sleep(500); }
    throw new Error('timeout waiting for ' + label + '; errors: ' + errors.slice(0, 3).join(' | '));
  };
  return { S, evaluate, waitFor, errors,
    setWidth: (w) => S('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } } };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
try {
  await browser.setWidth(390);
  await browser.navigate('http://apex.test/index.html');
  await browser.waitFor(`!!(document.getElementById('view') && document.getElementById('view').children.length > 0 && !document.getElementById('boot'))`, 'APEX boot');
  await sleep(1200);
  ok(browser.errors.length === 0, 'zero console errors on boot: ' + browser.errors.join(' | '));
  ok(await ev(`!!(window.ApexDeviceFn && window.ApexDeviceFnUI)`), 'ApexDeviceFn + UI binder present');

  const core = await ev(`(() => {
    const F = window.ApexDeviceFn;
    const stages = F.SYSTEMS14.reduce((a, s) => a + s.stages.length, 0);
    const cardio = F.systemStage('cardiovascular', 0, {});
    const kidney = F.kidneySteps({});
    const journey = F.bloodJourney({});
    const urineHi = F.systemStage('urinary', 1, { gfr: 125 });
    const urineLo = F.systemStage('urinary', 1, { gfr: 30 });
    return { systems: F.SYSTEMS14.length, stages,
      cardioOut: cardio.outputs.map(o => o.label + '=' + o.value + o.unit).join(','),
      kidneySteps: Array.isArray(kidney) ? kidney.length : (kidney.steps || []).length,
      journeyStations: Array.isArray(journey) ? journey.length : (journey.stations || []).length,
      urineHi: JSON.stringify(urineHi.outputs), urineLo: JSON.stringify(urineLo.outputs) };
  })()`);
  ok(core.systems === 14 && core.stages === 42, '14 systems x 3 stages numeric core');
  ok(/=/.test(core.cardioOut) && core.cardioOut.length > 5, 'cardiovascular stage numeric: ' + core.cardioOut);
  ok(core.kidneySteps === 5, 'kidney 5 steps');
  ok(core.journeyStations === 6, 'blood journey 6 stations');
  ok(core.urineHi !== core.urineLo, 'GFR input changes urine output live');

  // anatomy render defines __apexHeart240; open() starts the real heart
  await ev(`location.hash = '#/anatomy'`);
  await browser.waitFor(`!!(window.__apexHeart240 && window.__anatomy)`, 'anatomy + __apexHeart240', 120);
  await ev(`window.__apexHeart240.open()`);
  await browser.waitFor(`!!(window.__anatomy && window.__anatomy.heartState().on)`, 'heart pump on after pack load', 160);
  const heart = await ev(`(() => { const st = window.__anatomy.heartState(); return { on: st.on, playing: st.playing, bpm: st.bpm }; })()`);
  ok(heart.on && heart.playing, '__apexHeart240.open() starts real heart pump: ' + JSON.stringify(heart));

  // device panel chip appears in anatomy tools and opens numeric panel
  await browser.waitFor(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('وظائف بأرقام حية') || b.textContent.includes('Live-number'))`, 'device functions chip', 60).catch(() => {});
  const chip = await ev(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('وظائف بأرقام حية') || b.textContent.includes('Live-number'))`);
  ok(chip, '«وظائف بأرقام حية» chip present in anatomy tools');
  if (chip) {
    await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('وظائف بأرقام حية') || b.textContent.includes('Live-number')).click()`);
    await sleep(800);
    const panel = await ev(`document.body.textContent.includes('CO') || /\\d+\\.?\\d*\\s*(mL|L|mmHg|N·m|W)/.test(document.body.textContent)`);
    ok(panel, 'device panel shows live numeric readouts');
  }
  ok(browser.errors.length === 0, 'zero console errors overall: ' + browser.errors.join(' | '));
} finally {
  await browser.close();
}
console.log(`TOTAL: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
