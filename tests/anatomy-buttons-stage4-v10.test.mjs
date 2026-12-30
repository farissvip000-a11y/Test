// APEX anatomy PIXEL phone test (390x844, headless Chromium/SwiftShader)
// after the clipAxis shader fix (FS used clipAxis undeclared -> whole
// program failed -> model invisible in every system).
// For each of the 13 systems: open it, screenshot the stage, measure the
// non-background pixel ratio (model actually visible, not just DOM),
// 0 labels before a real pointer tap, exactly 1 label after.
// Then: Layers button hide/show muscles, muscle peel + restore-all,
// saved view save/restore, plane buttons apply the real clip.
// Prints one JSON line per system + a summary; exits non-zero on any
// failure but never stops early, so every number is reported honestly.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// Same harness pattern as tests/anatomy-studio-phone-e2e.mjs: the sandboxed
// Chromium cannot reach a 127.0.0.1 server, so files are served by CDP
// Fetch interception on http://apex.test/*.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
async function launchBrowser() {
  const profile = `/tmp/apex-pixel-v10-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0, buf = '', SID = null;
  const pending = new Map(); const events = { errors: [], csp: [] };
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
      if (m.method === 'Runtime.exceptionThrown') events.errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Log.entryAdded') {
        const e = m.params.entry;
        if (/Content Security Policy|Refused to (load|execute|apply|connect)/i.test(e.text)) events.csp.push(e.text);
        else if (e.level === 'error') events.errors.push('LOG: ' + e.text);
      }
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
  return { S, evaluate, events,
    setViewport: (width, height) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}



// Stage 3: Arabic-first guide in the APEX wrapper around the HBD core.
// Modes + 59 movements are Arabic buttons driving the core; layers,
// roles, speed/weight/side and core messages explained Arabic-first.
// Stage 4 button cleanup: 144 -> 110, More drawer merged into Tools,
// systems classified, duplicates deleted, 7 unverified hidden in a closed
// group, one drawer open at a time, model stage measured portrait+landscape.
import { writeFileSync } from 'node:fs';
const failures = []; const check = (c, m) => { if (!c) failures.push(m); return !!c; };
const browser = await launchBrowser(); const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 90000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(350); } throw new Error('timeout ' + label); }
const MEASURE = `(()=>{const drawers={};document.querySelectorAll('.an-drawer').forEach(d=>{drawers[d.dataset.drawer]=d.querySelectorAll('button').length;});
const sr=document.querySelector('.an-stage')?.getBoundingClientRect();
return {drawers,total:Object.values(drawers).reduce((a,b)=>a+b,0),
tray:[...document.querySelectorAll('.an-tray button')].map(b=>b.textContent.replace(/\\s+/g,' ').trim()),
open:[...document.querySelectorAll('.an-drawer')].filter(d=>!d.hidden).map(d=>d.dataset.drawer),
headings:[...document.querySelectorAll('[data-drawer="systems"] h3')].map(h=>h.textContent.trim()),
unverified:(()=>{const g=document.querySelector('[data-tools-group="unverified"]');return g?{open:g.open,n:g.querySelectorAll('button').length,texts:[...g.querySelectorAll('button')].map(b=>b.textContent.replace(/\\s+/g,' ').trim())}:null;})(),
stagePct:sr?+(100*sr.width*sr.height/(innerWidth*innerHeight)).toFixed(1):null,
overflow:document.documentElement.scrollWidth-innerWidth};})()`;
try {
  await browser.setViewport(390, 844); await browser.navigate('http://apex.test/index.html');
  await waitFor('boot', `document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
  for (let i = 0; i < 6; i++) { const acted = await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`); if (!acted) break; await sleep(700); }
  await ev(`(async()=>{[...document.querySelectorAll('#bottomnav button')].pop().click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll('.more-row')].find(e=>/تشريح/.test(e.textContent))?.click();})()`);
  await waitFor('anatomy', `!!(document.querySelector('canvas.gl')&&window.__anatomy?.parts?.length>50&&document.querySelector('.an-tray'))`);
  await sleep(4000);
  const closed = await ev(MEASURE); console.log('closed', JSON.stringify(closed));
  check(closed.total === 113 && closed.drawers.systems === 29 && closed.drawers.layers === 26 && closed.drawers.tools === 58 && !closed.drawers.more, 'counts 29+26+58=113 (110 + 3 sheet-close), no more drawer');
  check(JSON.stringify(closed.tray) === JSON.stringify(['الأنظمة','الطبقات','أدوات']), 'tray 3 no المزيد');
  check(closed.headings.some(h=>h.includes('المناطق')) && closed.headings.some(h=>h.includes('المفاصل')), 'systems classified headings');
  const unvHidden = await ev(`document.querySelectorAll('[data-unverified-hidden]').length`); console.log('unverified hidden in place', unvHidden, 'group', closed.unverified?.n); check(closed.unverified && !closed.unverified.open && closed.unverified.n + unvHidden === 7, '7 unverified hidden (closed group + in place)');
  check(closed.stagePct >= 67.4 && closed.overflow <= 0, 'stage portrait >= before 67.4');
  for (const id of ['systems','layers','tools']) {
    await ev(`document.querySelector('[data-tray="${id}"]')?.click()`); await sleep(800);
    const m = await ev(MEASURE); console.log(id, JSON.stringify({open:m.open,stagePct:m.stagePct,overflow:m.overflow}));
    check(m.open.length === 1 && m.open[0] === id, 'one drawer open: '+id);
    const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`/tmp/stage4-after-${id}-390x844.png`, Buffer.from(shot.result.data, 'base64'));
  }
  await ev(`document.querySelector('[data-tray="tools"]')?.click()`); await sleep(400);
  await browser.setViewport(844, 390); await sleep(1500);
  const land = await ev(MEASURE); console.log('landscape', JSON.stringify({stagePct:land.stagePct,overflow:land.overflow,total:land.total}));
  check(land.overflow <= 0, 'landscape no overflow');
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  writeFileSync('/tmp/stage4-after-landscape.png', Buffer.from(shot.result.data, 'base64'));
  check(browser.events.errors.length === 0, 'console errors: ' + browser.events.errors.slice(0,3).join(' | '));
} catch (e) { failures.push(String(e && e.message || e)); }
await browser.close();
console.log(failures.length ? 'FAIL ' + JSON.stringify(failures) : 'PASS anatomy-buttons-stage4');
process.exit(failures.length ? 1 : 0);
