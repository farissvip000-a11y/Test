// v5.300: reader-route boot classList fix + landscape tablet reader width.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
const DL = join(root, 'tests', '.v5300-dl'); mkdirSync(DL, { recursive: true });
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' ' + extra : '')); };
async function launchBrowser() {
  const profile = `/tmp/apex-pptstudio-test-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=460,920', 'about:blank',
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
      if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\\/])+/, ''));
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
  await S('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }).catch(() => {});
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return {
    S, evaluate, errors,
    navigate: (url) => S('Page.navigate', { url }),
    setViewport: (width, height = 844) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 1024 }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } },
  };
}


const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(350); }
  throw new Error('timeout: ' + label + ' errors=' + browser.errors.slice(0, 4).join(' | '));
}
try {
  await browser.setViewport(1280, 800);
  await browser.navigate('http://apex.test/#/library/doc/nonexistent-v5300');
  await waitFor('fab on reader boot', `!!document.querySelector('.zb-fab')`);
  await sleep(1200);
  ok('fab exists on reader boot', await ev(`!!document.querySelector('.zb-fab')`));
  ok('panel built', await ev(`!!document.querySelector('.zb-panel')`));
  await ev(`document.querySelector('.zb-fab').click()`);
  await sleep(800);
  ok('panel opens', await ev(`document.querySelector('.zb-panel')?.classList.contains('open') === true`));
  ok('no classList error', !browser.errors.join(' ').includes('classList'), browser.errors.slice(0, 2).join(' | '));
  const m = await ev(`(() => {
    const view = document.getElementById('view');
    view.innerHTML = '<div class="split doc-split"><div class="card ppt-card" style="padding:0"><div style="aspect-ratio:16/9;background:#123"></div></div>' +
      '<div class="grid doc-side"><div class="card">details</div><div class="card">progress</div><div class="card">tasks</div></div></div>';
    const card = view.querySelector('.ppt-card').getBoundingClientRect();
    const side = view.querySelector('.doc-side').getBoundingClientRect();
    const sb = document.getElementById('sidebar').getBoundingClientRect();
    return { cardW: Math.round(card.width), cardH: Math.round(card.height), area: Math.round(card.width * card.height),
      sideTop: Math.round(side.top), cardBottom: Math.round(card.bottom), sidebarW: Math.round(sb.width), vw: innerWidth, vh: innerHeight };
  })()`);
  console.log('MEASURE', JSON.stringify(m));
  ok('slide width >= 1000px at 1280 landscape', m.cardW >= 1000, 'cardW=' + m.cardW);
  ok('details below slide, not beside', m.sideTop >= m.cardBottom - 2);
  ok('sidebar collapsed to rail', m.sidebarW <= 90, 'sidebarW=' + m.sidebarW);
} finally { await browser.close(); }
console.log(`RESULT ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
