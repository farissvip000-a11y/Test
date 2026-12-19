// Repeatable LOCAL Chromium performance probe for current APEX root.
// This is not a real-phone measurement. Files are served by CDP Fetch at
// apex.test (sandbox blocks localhost navigation), CPU throttling is optional.
// Usage: node tests/perf-current.mjs [runs] [cpuThrottleRate]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const runs = Math.max(1, Math.min(10, Number(process.argv[2]) || 3));
const throttle = Math.max(1, Math.min(20, Number(process.argv[3]) || 4));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

async function oneRun(run) {
  const profile = `/tmp/apex-perf-${process.pid}-${Date.now()}-${run}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0, buf = '', SID = null;
  const pending = new Map(), errors = [];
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
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || 'exception');
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\/\\])+/, ''));
          if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
          S('Fetch.fulfillRequest', { requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }, { name: 'Cache-Control', value: 'no-store' }],
            body: readFileSync(file).toString('base64') });
        } catch { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
      }
    }
  });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    return r.result?.result?.value;
  };
  try {
    await sleep(700);
    const targets = await send('Target.getTargets');
    const page = targets.result.targetInfos.find((x) => x.type === 'page');
    SID = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
    await S('Page.enable'); await S('Runtime.enable'); await S('Performance.enable');
    await S('Emulation.setCPUThrottlingRate', { rate: throttle });
    await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
    const t0 = Date.now();
    await S('Page.navigate', { url: 'http://apex.test/index.html' });
    let readyMs = null, viewMs = null;
    for (let i = 0; i < 120; i++) {
      await sleep(100);
      const st = await evaluate(`({ view: !!(document.querySelector('#view') && (document.querySelector('#view').children.length || document.querySelector('#view').textContent.trim())), fab: !!(window.ApexBridge && document.querySelector('.zb-fab')), boot: !!document.querySelector('#boot') })`).catch(() => ({}));
      if (viewMs == null && st.view) viewMs = Date.now() - t0;
      if (st.fab) { readyMs = Date.now() - t0; break; }
    }
    if (readyMs == null) throw new Error('app did not become ready; errors=' + errors.slice(0, 3).join(' | '));
    const panel = await evaluate(`(async () => {
      const times = [];
      for (let i = 0; i < 10; i++) {
        const a = performance.now(); window.ApexBridge.open();
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        times.push(performance.now() - a);
        document.querySelector('.zb-panel')?.classList.remove('open');
        await new Promise((r) => setTimeout(r, 30));
      }
      return times;
    })()`);
    const routes = {};
    for (const hash of ['#/today', '#/library', '#/ai']) {
      const a = Date.now();
      await evaluate(`location.hash = ${JSON.stringify(hash)}; true`);
      await sleep(700);
      routes[hash] = { ms: Date.now() - a, viewChildren: await evaluate(`document.querySelector('#view')?.children.length || 0`) };
    }
    const metrics = await evaluate(`(() => ({
      domNodes: document.getElementsByTagName('*').length,
      heapBytes: performance.memory ? performance.memory.usedJSHeapSize : null,
      nav: (() => { const n = performance.getEntriesByType('navigation')[0]; return n ? { domContentLoadedMs: Math.round(n.domContentLoadedEventEnd), loadMs: Math.round(n.loadEventEnd), transferBytes: n.transferSize || null } : null; })(),
      resources: performance.getEntriesByType('resource').length
    }))()`);
    return { run, viewMs, readyMs, panelOpenMedianMs: Math.round(median(panel)), panelOpenMs: panel.map(Math.round), routes, ...metrics,
      consoleErrors: errors.filter((e) => !/favicon|net::ERR|Failed to load resource/i.test(e)).slice(0, 5) };
  } finally {
    try { chrome.kill('SIGKILL'); } catch {}
  }
}

const results = [];
for (let i = 1; i <= runs; i++) results.push(await oneRun(i));
const summary = {
  environment: 'local headless Chromium via CDP Fetch; NOT a real phone',
  cpuThrottleRate: throttle,
  indexBytes: statSync(join(root, 'index.html')).size,
  runs: results,
  median: {
    viewMs: median(results.map((r) => r.viewMs)),
    readyMs: median(results.map((r) => r.readyMs)),
    panelOpenMedianMs: median(results.map((r) => r.panelOpenMedianMs)),
    domNodes: median(results.map((r) => r.domNodes)),
    heapBytes: median(results.map((r) => r.heapBytes || 0)) || null,
  },
  budgets: { note: 'warnings only until a real-phone baseline exists', readyMsTarget: 2500 },
  warnings: [],
};
if (summary.median.readyMs > summary.budgets.readyMsTarget) summary.warnings.push(`median ready ${summary.median.readyMs}ms > ${summary.budgets.readyMsTarget}ms target under ${throttle}x CPU throttle`);
console.log(JSON.stringify(summary, null, 2));
if (results.some((r) => r.consoleErrors.length)) process.exitCode = 1;
