// Headless plain-load check: zero console errors on first load of current root (repointed in v5.145 P2).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const stage = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = `/tmp/apex-load-${process.pid}-${Date.now()}`; mkdirSync(profile, { recursive: true });
const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', ['--headless=new', '--no-sandbox', `--user-data-dir=${profile}`, '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] });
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
  await sleep(7000);
  await S('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  const hub = await S('Runtime.evaluate',{expression:`(async()=>{const b=document.getElementById('apex233-btn');if(!b)return{ok:false,why:'no launch'};b.click();await new Promise(r=>setTimeout(r,1200));const tabs=[...document.querySelectorAll('#a233-tabs button')];const lab=tabs.find(x=>x.textContent.includes('168'));lab&&lab.click();await new Promise(r=>setTimeout(r,1200));const tiles=document.querySelectorAll('[data-lab]').length;const first=document.querySelector('[data-lab]');first&&first.click();await new Promise(r=>setTimeout(r,300));return{ok:tiles===168,tiles,run:document.getElementById('l-run')?.innerText.slice(0,120),version:window.APEX233&&window.APEX233.VERSION,subjects:window.APEX233&&window.APEX233.SUBJECTS.length};})()`,awaitPromise:true,returnByValue:true});
  console.log('HUB:',JSON.stringify(hub.result?.result?.value)); if(!hub.result?.result?.value?.ok)errs.push('HUB FAIL');
  const r = await S('Runtime.evaluate', { expression: `({ title: document.title, text: document.body.innerText.slice(0, 120), selfTest: typeof window.apexSelfTest })`, returnByValue: true });
  console.log('LOAD:', JSON.stringify(r.result?.result?.value));
  console.log(errs.length ? 'CONSOLE ERRORS:\n' + errs.join('\n') : 'ZERO console errors on load');
  process.exitCode = errs.length ? 1 : 0;
} finally { try { chrome.kill('SIGKILL'); } catch { /* gone */ } }
