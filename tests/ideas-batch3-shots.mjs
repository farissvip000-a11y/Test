// ideas batch2 headless e2e — run: node tests/ideas-batch2-e2e.mjs
// Self-contained CDP harness (Fetch interception on apex.test, same
// pattern as cards-v5259-e2e.mjs; local HTTP server is unreachable
// from the sandboxed Chromium).
import assert from 'node:assert';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm', '.opus': 'audio/ogg', '.jpg': 'image/jpeg' };
async function launchBrowser() {
  const profile = `/tmp/apex-aib2-${process.pid}-${Date.now()}`;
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
    buf += d.toString(); let i;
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable');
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
  return { evaluate, waitFor, errors, capture: async () => (await S('Page.captureScreenshot', { format: 'png' })).result.data,
    setWidth: (w) => S('Emulation.setDeviceMetricsOverride', { width: w, height: w>600?1112:844, deviceScaleFactor: 1, mobile: w<=600 }),
    navigate: (u) => S('Page.navigate', { url: u }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}
// idea 26 process: before/after screenshots phone+tablet (not an app feature)
// usage: node tests/ideas-batch3-shots.mjs before|after
const phase = process.argv[2] === 'after' ? 'after' : 'before';
const browser = await launchBrowser();
try {
  for (const [name, w, h] of [['phone', 390, 844], ['tablet', 834, 1112]]) {
    await browser.setWidth(w);
    await browser.navigate('http://apex.test/index.html#/home');
    await browser.waitFor(`!!(document.getElementById('view') && document.getElementById('view').children.length > 0 && !document.getElementById('boot'))`, 'boot');
    await sleep(2500);
    const shot = await browser.evaluate(`(async()=>{return document.documentElement.outerHTML.length})()`);
    // capture via CDP through evaluate is impossible; use Page.captureScreenshot via raw send exposed below
    const data = await browser.capture();
    writeFileSync(new URL(`../screenshots-batch3/${phase}-${name}-home.png`, import.meta.url), Buffer.from(data, 'base64'));
    console.log(phase, name, 'htmlBytes', shot);
  }
} finally { await browser.close(); }
