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
import { writeFileSync } from 'node:fs';
const failures = []; const check = (c, m) => { if (!c) failures.push(m); return !!c; };
const browser = await launchBrowser(); const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 90000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(350); } throw new Error('timeout ' + label + ' ' + browser.events.errors.slice(0, 3).join(' | ')); }
try {
  await browser.setViewport(390, 844); await browser.navigate('http://apex.test/index.html');
  await waitFor('boot', `document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
  for (let i = 0; i < 6; i++) { const acted = await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`); if (!acted) break; await sleep(700); }
  await ev(`(async()=>{[...document.querySelectorAll('#bottomnav button')].pop().click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll('.more-row')].find(e=>/تشريح/.test(e.textContent))?.click();})()`);
  await waitFor('anatomy', `!!(document.querySelector('canvas.gl')&&document.querySelector('.hbd-entry')&&window.__anatomy?.parts?.length>50)`);
  await sleep(2500);
  await ev(`document.querySelector('.hbd-entry').click()`); await sleep(600);
  const head = await ev(`[...document.querySelectorAll('#apex-hbd-panel .hbd-head button')].map(b=>b.textContent.trim())`);
  console.log('head', JSON.stringify(head));
  check(head.includes('دليل عربي') && head.includes('عضلة وحركاتها'), 'guide+chooser in head');
  await ev(`[...document.querySelectorAll('#apex-hbd-panel .hbd-head button')].find(b=>b.textContent.trim()==='دليل عربي').click()`);
  await waitFor('guide movements', `document.querySelectorAll('[data-hbd-movement]').length===59`, 30000);
  const g = await ev(`(()=>{const sheet=document.querySelector('.hbd-choose');const txt=sheet.textContent;
    return {modes:document.querySelectorAll('[data-hbd-mode]').length,
      movements:document.querySelectorAll('[data-hbd-movement]').length,
      roles:['تقصير','تثبيت','إطالة متحكّمة','تمدد','راحة','Shortening','Holding','Lengthening','Stretching','Resting'].every(x=>txt.includes(x)),
      layers:['الجلد','الدهن','اللفافة','العضلات','العظام','المفاصل','الأوعية','الأعصاب','الأعضاء','اللمفي'].every(x=>txt.includes(x)),
      controls:['السرعة','الوزن','الجهة','No weight','Heavy','Left'].every(x=>txt.includes(x)),
      regions:['الرقبة','لوح الكتف','الكتف','الجسم كله'].every(x=>txt.includes(x)),
      overflow:document.documentElement.scrollWidth-innerWidth};})()`);
  console.log('guide', JSON.stringify(g));
  check(g.modes === 4 && g.movements === 59 && g.roles && g.layers && g.controls && g.regions && g.overflow <= 0, 'guide complete');
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  writeFileSync('/tmp/shot-stage3-guide.png', Buffer.from(shot.result.data, 'base64'));
  /* drive a movement from the Arabic list into the core */
  await ev(`document.querySelector('[data-hbd-movement="curl"]').scrollIntoView();document.querySelector('[data-hbd-movement="curl"]').click()`);
  await waitFor('core movement', `(()=>{const f=document.getElementById('apex-hbd-frame');if(!f||!f.contentDocument||!f.contentDocument.body)return false;return f.contentDocument.body.innerText.includes('Bend the elbow');})()`, 120000);
  await sleep(1500);
  await waitFor('sheet closed or error', `!document.querySelector('.hbd-choose')||document.querySelector('[data-hbd-play-error]')`, 60000).catch(()=>{});
  const afterMove = await ev(`({sheet:!!document.querySelector('.hbd-choose'),frame:!!document.getElementById('apex-hbd-frame'),
    stage:document.getElementById('apex-hbd-panel')?.dataset.hbdPlayStage||null,
    played:document.getElementById('apex-hbd-panel')?.dataset.hbdPlayedMovementId||null,
    sheetText:document.querySelector('.hbd-choose')?.textContent?.slice(0,200)||null})`);
  console.log('afterMove', JSON.stringify(afterMove));
  check(afterMove.frame && !afterMove.sheet, 'arabic movement drove core and sheet closed');
  /* drive a mode from the guide */
  await ev(`[...document.querySelectorAll('#apex-hbd-panel .hbd-head button')].find(b=>b.textContent.trim()==='دليل عربي').click()`);
  await waitFor('guide again', `document.querySelectorAll('[data-hbd-mode]').length===4`, 30000);
  await ev(`document.querySelector('[data-hbd-mode="Explore"]').click()`);
  await waitFor('explore mode', `!document.querySelector('.hbd-choose')`, 60000);
  console.log('mode drive ok');
  /* muscle question preserved (.46) */
  await ev(`[...document.querySelectorAll('#apex-hbd-panel .hbd-head button')].find(b=>b.textContent.trim()==='عضلة وحركاتها').click()`);
  await waitFor('chooser', `!!document.querySelector('.hbd-choose input')`, 30000);
  await ev(`(()=>{const i=document.querySelector('.hbd-choose input');i.value='Biceps brachii';i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(800);
  await ev(`[...document.querySelectorAll('.hbd-choose .hbd-item')].find(b=>b.textContent.includes('Biceps brachii'))?.click()`);
  await sleep(800);
  const ask = await ev(`document.querySelector('.hbd-choose')?.textContent.includes('عايز ياتو حركة؟')`);
  console.log('muscle question', ask);
  check(!!ask, 'muscle question preserved');
  check(browser.events.errors.length === 0, 'console errors: ' + browser.events.errors.slice(0, 3).join(' | '));
} catch (e) { failures.push(String(e && e.message || e)); }
await browser.close();
console.log(failures.length ? 'FAIL ' + JSON.stringify(failures) : 'PASS hbd-arabic-guide');
process.exit(failures.length ? 1 : 0);
