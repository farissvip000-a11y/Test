// Headless plain-load check: zero console errors on first load of publish-v5139.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const stage = join(dirname(fileURLToPath(import.meta.url)), '..', 'publish-v5139');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = `/tmp/apex-load-${process.pid}-${Date.now()}`; mkdirSync(profile, { recursive: true });
const chrome = spawn('/opt/meta-chromium/chrome', ['--headless=new', '--no-sandbox', `--user-data-dir=${profile}`, '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hatch-webgl-allowed-domains-file=/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt', '--hatch-webgl-allowed-domains-sha256=8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] });
let id = 0; const pending = new Map(); const errs = []; let buf = ''; let SID = null;
const send = (method, params = {}, sessionId) => new Promise((res) => { const i = ++id; pending.set(i, res); const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId; chrome.stdio[3].write(JSON.stringify(msg) + '\0'); });
const S = (m, p) => send(m, p, SID);
chrome.stdio[4].on('data', (d) => { buf += d.toString(); let i; while ((i = buf.indexOf('\0')) >= 0) { const raw = buf.slice(0, i); buf = buf.slice(i + 1); if (!raw.trim()) continue; let m; try { m = JSON.parse(raw); } catch { continue; } if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; } if (m.method === 'Runtime.exceptionThrown') errs.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || '')); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' ')); if (m.method === 'Fetch.requestPaused') { const { requestId, request } = m.params; try { const p = decodeURIComponent(new URL(request.url).pathname); const file = join(stage, normalize(p === '/' ? '/index.html' : p).replace(/^(\.\.[/\\])+/, '')); if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; } S('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }], body: readFileSync(file).toString('base64') }); } catch (e) { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); } } } });
try {
  await sleep(800);
  const targets = await send('Target.getTargets');
  const page = targets.result.targetInfos.find((t) => t.type === 'page');
  SID = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  await S('Page.navigate', { url: 'http://apex.test/index.html' });
  await sleep(9000);
  const r = await S('Runtime.evaluate', { expression: `({ title: document.title, text: document.body.innerText.slice(0, 120), selfTest: typeof window.apexSelfTest })`, returnByValue: true });
  console.log('LOAD:', JSON.stringify(r.result?.result?.value));
  console.log(errs.length ? 'CONSOLE ERRORS:\n' + errs.join('\n') : 'ZERO console errors on load');
  process.exitCode = errs.length ? 1 : 0;
} finally { try { chrome.kill('SIGKILL'); } catch { /* gone */ } }
