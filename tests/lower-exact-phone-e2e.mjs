// served through CDP Fetch interception at apex.test because this sandbox
// blocks localhost navigation. Gemini is mocked at the app AI boundary; no
// network calls to Google and no real keys are used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

async function launchBrowser() {
  const profile = `/tmp/apex-zolai-${process.pid}-${Date.now()}`;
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
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '');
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
  await sleep(700);
  const targets = await send('Target.getTargets');
  const page = targets.result.targetInfos.find((x) => x.type === 'page');
  SID = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return {
    evaluate, errors, navigate: (url) => S('Page.navigate', { url }),
    setViewport: (width, height = 844) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true }),
    setMedia: (features) => S('Emulation.setEmulatedMedia', { features }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} },
  };
}

async function bootApp(browser, url) {
  await browser.navigate(url);
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    const ready = await browser.evaluate(`!!(window.ApexBridge && window.ApexZolai && document.querySelector('.zb-fab') && document.querySelectorAll('#bottomnav button').length === 5)`).catch(() => false);
    if (ready) return;
  }
  throw new Error('APEX bridge did not boot; browser errors: ' + browser.errors.slice(0, 5).join(' | '));
}



// v5.221 phone-size (390x844): anatomy -> lower limb -> exact pack + split sheet geometry
const browser = await launchBrowser();
try {
  await browser.setViewport(390, 844);
  await bootApp(browser, 'http://apex.test/index.html');
  const nav = await browser.evaluate(`(async () => {
    const more = [...document.querySelectorAll('#bottomnav button')].pop(); more.click();
    await new Promise(r => setTimeout(r, 600));
    const row = [...document.querySelectorAll('.more-row')].find(e => /تشريح/.test(e.textContent));
    if (row) row.click();
    return { found: !!row, rows: [...document.querySelectorAll('.more-row')].map(e => e.textContent.trim().slice(0,30)) };
  })()`);
  console.log('nav', JSON.stringify(nav));
  await sleep(6000);
  console.log('anatomy', JSON.stringify(await browser.evaluate(`({canvas:!!document.querySelector('canvas.gl'),lower:!!document.querySelector('[data-lower-btn]'),systems:[...document.querySelectorAll('.an-nav .an-chip')].map(e=>e.textContent.trim())})`)));
  await browser.evaluate(`document.querySelector('[data-lower-btn]')?.click()`);
  await sleep(3000);
  console.log('lower', JSON.stringify(await browser.evaluate(`(()=>{const p=document.querySelector('.an-lower');return {hidden:p?.hidden,hasSheet:!!p?.querySelector('.an-private'),text:p?.innerText.slice(0,200)}})()`)));
  // open exact system directly
  await browser.evaluate(`(()=>{const b=[...document.querySelectorAll('.an-nav .an-chip')].find(e=>/الدقيق/.test(e.textContent)); b?.click();})()`);
  await sleep(6000);
  console.log('exact', JSON.stringify(await browser.evaluate(`({canvas:!!document.querySelector('canvas.gl'),parts:window.__anatomy?.parts?.length||null,err:document.body.innerText.slice(0,200)})`)));
  await browser.evaluate(`document.querySelector('[data-lower-btn]')?.click()`);
  await sleep(1500);
  console.log('split', JSON.stringify(await browser.evaluate(`(()=>{const p=document.querySelector('.an-lower');p.hidden=false;p.classList.add('an-split-panel');document.querySelector('.an-stage').classList.add('an-split-stage');const r=p.getBoundingClientRect();const c=document.querySelector('canvas.gl').getBoundingClientRect();return {panelTop:Math.round(r.top),panelH:Math.round(r.height),vh:innerHeight,canvasTop:Math.round(c.top),canvasH:Math.round(c.height),visibleAbove:Math.round(r.top-c.top)}})()`)));
  console.log('errors', JSON.stringify(browser.errors.slice(0,8)));
} finally { await browser.close(); }
