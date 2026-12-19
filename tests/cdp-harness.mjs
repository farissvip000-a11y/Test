// Shared headless-Chromium harness (CDP over --remote-debugging-pipe) for the
// DOM audit and the browser security battery. No puppeteer dependency: the
// pipe transport needs only node:child_process. Serves the app over a local
// static HTTP server so service workers, CSP and module loads behave exactly
// as in production (file:// would hide CSP/SW behaviour).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

export async function startServer() {
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p === '/') p = '/index.html';
      const file = join(root, normalize(p).replace(/^(\.\.[/\\])+/, ''));
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    } catch { res.writeHead(404); res.end('not found'); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, url: `http://127.0.0.1:${server.address().port}/index.html` };
}

export async function launchBrowser() {
  const profile = `/tmp/apex-cdp-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights', '--allow-insecure-localhost',
    '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

  let id = 0; const pending = new Map(); const events = { errors: [], csp: [], logs: [] }; let buf = '';
  chrome.stdio[4].on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const raw = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!raw.trim()) continue;
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
      if (m.method === 'Runtime.exceptionThrown') events.errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Log.entryAdded') {
        const e = m.params.entry;
        events.logs.push(`${e.level}: ${e.text}`);
        if (/Content Security Policy|Refused to (load|execute|apply|connect)/i.test(e.text)) events.csp.push(e.text);
        else if (e.level === 'error') events.errors.push('LOG: ' + e.text);
      }
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((res) => {
    const i = ++id; pending.set(i, res);
    const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId;
    chrome.stdio[3].write(JSON.stringify(msg) + '\0');
  });
  await sleep(700);
  const targets = await send('Target.getTargets');
  const page = targets.result.targetInfos.find((t) => t.type === 'page');
  const att = await send('Target.attachToTarget', { targetId: page.targetId, flatten: true });
  const SID = att.result.sessionId;
  const S = (m, p) => send(m, p, SID);
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
  const evaluate = async (expression, { awaitPromise = true } = {}) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return {
    S, evaluate, events,
    async setViewport(width, height = 900) { await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 1024 }); },
    async navigate(url) { await S('Page.navigate', { url }); },
    async close() { try { chrome.kill('SIGKILL'); } catch { /* already gone */ } },
  };
}

export async function bootApp(browser, url, { width = 390 } = {}) {
  await browser.setViewport(width);
  await browser.navigate(url);
  // Wait until the boot splash is gone and the router rendered something.
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    const ready = await browser.evaluate(`(()=>{ const b=document.getElementById('boot'); const v=document.getElementById('view'); return (!b || b.style.display==='none' || !b.isConnected || getComputedStyle(b).display==='none') && v && v.children.length>0; })()`).catch(() => false);
    if (ready) break;
  }
  await sleep(800);
}
