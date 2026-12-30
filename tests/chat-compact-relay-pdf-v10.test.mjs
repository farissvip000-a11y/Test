// APEX chat compact menu/quote + relay status + PDF preview phone test
// (390x844 headless Chromium). Fariss screenshots 2026-12-30 05:51/05:54:
// long-press menu filled half the screen, quote bar ate space, banner
// «تعذر الوصول للوسيط» with no retry countdown, PDF preview grey broken.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = createRequire(import.meta.url)('../apex-muse.js');

// pure relay status: slow-but-alive must not read «تعذر», countdown visible
const pureFailures = [];
if (typeof api.relayStatusText !== 'function') pureFailures.push('relayStatusText not exported');
else {
  const now = 1000000000000;
  const slow = api.relayStatusText({ reachable: null, failStreak: 3, lastOkAt: now - 20000, nextRetryAt: now + 7000 }, now);
  if (!(slow.includes('بطيء') && slow.includes('7') && !slow.includes('تعذّر الوصول'))) pureFailures.push('slow status: ' + slow);
  const dead = api.relayStatusText({ reachable: false, failStreak: 5, lastOkAt: now - 300000, nextRetryAt: now + 12000 }, now);
  if (!(dead.includes('تعذّر الوصول') && dead.includes('12'))) pureFailures.push('dead status: ' + dead);
  if (api.relayStatusText({ reachable: true, failStreak: 0, lastOkAt: now, nextRetryAt: 0 }, now) !== '') pureFailures.push('ok status not empty');
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
const PDF = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 400]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 58>>stream\nBT /F1 24 Tf 40 340 Td (APEX PDF PAGE ONE) Tj ET\n0 0 1 rg 40 60 220 120 re f\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF';
const PDFB64 = Buffer.from(PDF).toString('base64');
const MSG = { client_id: 'm1', text: 'الو', state: 'answered', ts: Date.now() - 60000,
  attachment_name: 'Sameh-Doss-Joints-Upper-Limb-114-130-Anime-AR.pdf', attachment_mime: 'application/pdf',
  attachment_size: 2466173, attachment_b64: PDFB64,
  reply_text: 'ده الشيت', reply_ts: Date.now() - 30000 };

async function launchBrowser() {
  const profile = `/tmp/apex-chatfix-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0, buf = '', SID = null;
  const pending = new Map(); const events = { errors: [] };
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
      if (m.method === 'Runtime.exceptionThrown') events.errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const u = new URL(request.url);
          if (/pages\.dev|workers\.dev/.test(u.hostname)) {
            const body = JSON.stringify({ messages: [MSG], muse_online: true, muse_linked: true, last_muse: Date.now() });
            S('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }], body: Buffer.from(body).toString('base64') });
            continue;
          }
          const pathname = decodeURIComponent(u.pathname);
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
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }, { urlPattern: 'https://apex-relay.pages.dev/*' }, { urlPattern: 'https://*.workers.dev/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return { S, evaluate, events,
    setViewport: (width, height) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}

const failures = [...pureFailures]; const check = (c, m) => { if (!c) failures.push(m); return !!c; };
const browser = await launchBrowser(); const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 60000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(350); } throw new Error('timeout ' + label); }
try {
  await browser.setViewport(390, 844);
  await browser.S('Page.addScriptToEvaluateOnNewDocument', { source:
    `localStorage.setItem('apex-muse-config', JSON.stringify({base:'https://apex-relay.pages.dev',token:'test-token',name:'زولاي',box_fp:'test'}));
     localStorage.setItem('apex-muse-msgs', JSON.stringify([${JSON.stringify(MSG)}]));` });
  await browser.navigate('http://apex.test/index.html');
  await waitFor('fab', `!!document.getElementById('amr-fab')`);
  await sleep(2500);
  await ev(`document.getElementById('amr-fab').click()`);
  await waitFor('chat open', `document.getElementById('amr-panel')?.classList.contains('open') && document.querySelector('.amr-m')`);
  await sleep(1200);
  const pdf = await ev(`(()=>{const c=document.querySelector('.amr-filecard');const r=c?.getBoundingClientRect();
    return {card:!!c,text:c?.textContent.replace(/\\s+/g,' ').trim(),w:r?.width,h:r?.height,
    openBtn:[...document.querySelectorAll('button')].some(b=>/فتح/.test(b.textContent)),
    iframe:!!document.querySelector('.amr-media iframe'),brokenImg:[...document.querySelectorAll('.amr-media img')].some(i=>i.complete&&!i.naturalWidth)};})()`);
  console.log('pdf card', JSON.stringify(pdf));
  check(pdf.card && pdf.text.includes('Sameh-Doss-Joints') && pdf.openBtn && !pdf.iframe && !pdf.brokenImg, 'PDF clear card + open button, no broken preview');
  // long-press menu
  await ev(`document.querySelector('.amr-m').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))`);
  await sleep(500);
  const menu = await ev(`(()=>{const m=document.querySelector('.amr-menu');if(!m)return null;const r=m.getBoundingClientRect();
    const btns=[...m.querySelectorAll('button')];
    return {w:Math.round(r.width),h:Math.round(r.height),pct:+(100*r.width*r.height/(innerWidth*innerHeight)).toFixed(1),
    items:btns.map(b=>b.textContent.trim()),btnH:btns.map(b=>Math.round(b.getBoundingClientRect().height)),
    top:Math.round(r.top),bottom:Math.round(r.bottom)};})()`);
  console.log('menu', JSON.stringify(menu));
  check(menu && menu.items.length >= 7, 'menu items present');
  check(menu && menu.w <= 312 && menu.h <= 430 && menu.pct <= 38, 'menu compact by content: ' + JSON.stringify(menu));
  check(menu && menu.btnH.every(h => h >= 40 && h <= 56), 'menu button heights sane');
  check(menu && menu.bottom <= 844 && menu.top >= 0, 'menu inside viewport');
  // quote bar
  await ev(`[...document.querySelectorAll('.amr-menu button')].find(b=>b.textContent.includes('رد باقتباس'))?.click()`);
  await sleep(400);
  const quote = await ev(`(()=>{const q=document.getElementById('amr-quotebar');const r=q?.getBoundingClientRect();
    return {visible:q&&q.style.display!=='none',h:r?Math.round(r.height):0,text:q?.textContent.replace(/\\s+/g,' ').trim().slice(0,60)};})()`);
  console.log('quote', JSON.stringify(quote));
  check(quote.visible && quote.h > 0 && quote.h <= 44, 'quote bar compact <=44px: ' + JSON.stringify(quote));
  await ev(`document.querySelector('#amr-quotebar button')?.click()`);
  // open PDF viewer: real first page canvas, never grey iframe
  await ev(`(()=>{const b=[...document.querySelectorAll('.amr-filecard button')].find(x=>/فتح/.test(x.textContent));(b||document.querySelector('.amr-filecard'))?.click();})()`);
  await waitFor('pdf canvas', `(()=>{const c=document.querySelector('.amr-viewer canvas');return c&&c.width>100;})()`, 45000).catch(() => null);
  await waitFor('pdf page text', `document.querySelector('.amr-viewer')?.textContent.includes('صفحة 1 من 1')`, 45000).catch(() => null);
  await sleep(500);
  const viewer = await ev(`(()=>{const v=document.querySelector('.amr-viewer');const c=v?.querySelector('canvas');
    let nonBlank=0; if(c){try{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      for(let i=0;i<d.length;i+=400){if(d[i]<240||d[i+1]<240||d[i+2]<240)nonBlank++;}}catch(e){}}
    return {viewer:!!v,iframe:!!v?.querySelector('iframe'),canvas:c?[c.width,c.height]:null,nonBlank,
    text:v?.textContent.replace(/\\s+/g,' ').trim().slice(0,120)};})()`);
  console.log('viewer', JSON.stringify(viewer));
  check(viewer.viewer && !viewer.iframe && viewer.canvas && viewer.nonBlank > 20, 'PDF viewer renders real first page');
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/chatfix-pdf-390x844.png', Buffer.from(shot.result.data, 'base64'));
  check(browser.events.errors.length === 0, 'console errors: ' + browser.events.errors.slice(0, 3).join(' | '));
} catch (e) { failures.push(String(e && e.message || e)); }
await browser.close();
console.log(failures.length ? 'FAIL ' + JSON.stringify(failures) : 'PASS chat-compact-relay-pdf');
process.exit(failures.length ? 1 : 0);
