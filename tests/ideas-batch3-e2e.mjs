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
// ideas batch3 headless e2e — run: node tests/ideas-batch3-e2e.mjs
const browser = await launchBrowser();
try {
  await browser.setWidth(390);
  await browser.navigate('http://apex.test/index.html#/home');
  await browser.waitFor(`!!(document.getElementById('view') && document.getElementById('view').children.length > 0 && !document.getElementById('boot'))`, 'APEX boot');
  await sleep(2500);
  const ev = (expr) => browser.evaluate(expr);
  // 28 timeline + 24 course + 30 summary on home top, in-flow
  assert.strictEqual(await ev(`!!document.querySelector('.aib3-home')`), true, 'home mounts');
  assert.ok(await ev(`document.querySelector('.aib3-home').textContent.includes('جدول اليوم')`), '28 timeline');
  assert.ok(await ev(`document.querySelector('.aib3-home').textContent.includes('ملخص المقرر')`), '24 course strip');
  assert.ok(await ev(`document.querySelector('.aib3-home').textContent.includes('آخر ملفاتك')`), '30 summary card');
  assert.ok(await ev(`document.querySelector('.aib3-home').textContent.includes('لا تنزيل تلقائي')`), '30 no auto-download stated');
  assert.strictEqual(await ev(`getComputedStyle(document.querySelector('.aib3-home')).position`), 'static', 'in-flow not floating');
  // hub sections
  assert.strictEqual(await ev(`document.querySelectorAll('.aib3-hub [data-aib3]').length`), 6, '6 hub buttons');
  await ev(`document.querySelector('[data-aib3="gaps"]').click()`); await sleep(400);
  assert.ok(await ev(`document.querySelector('[data-aib3-body]').textContent.includes('--apex-space-2')`), '21 tokens shown');
  assert.ok(await ev(`/فجوات مقاسة/.test(document.querySelector('[data-aib3-body]').textContent)`), '21 gaps measured');
  await ev(`document.querySelector('[data-aib3="anatomy"]').click()`); await sleep(300);
  assert.ok(await ev(`document.querySelectorAll('[data-aib3-body] .aib3-badge').length >= 7`), '25 badges');
  await ev(`document.querySelector('[data-aib3="packs"]').click()`); await sleep(800);
  assert.ok(await ev(`document.querySelector('[data-aib3-body]').textContent.includes('لا زرع تلقائي')`), '33 no auto-seed');
  await ev(`document.querySelector('[data-aib3="case"]').click()`); await sleep(300);
  await ev(`(()=>{const set=(k,v)=>document.querySelector('[data-case="'+k+'"]').value=v;
    set('complaint','wrist drop'); set('diagnosis','radial nerve palsy');
    document.querySelector('[data-aib3-body] [data-preview]').click();})()`); await sleep(300);
  assert.ok(await ev(`document.querySelector('[data-aib3-body]').textContent.includes('radial nerve palsy')`), '37 case preview');
  await ev(`document.querySelector('[data-aib3="make"]').click()`); await sleep(300);
  await ev(`(()=>{document.querySelector('[data-aib3-body] [data-text]').value='Radial nerve injury causes wrist drop.';
    document.querySelector('[data-aib3-body] [data-draft]').click();})()`); await sleep(300);
  assert.ok(await ev(`!!document.querySelector('[data-aib3-body] [data-save]')`), '39 preview with save');
  // 22 sidebar heads: hidden on phone CSS, visible tablet, items not hidden
  const navCount = await ev(`document.querySelectorAll('#sidebar .nav-item').length`);
  assert.ok(navCount >= 10, 'sidebar items present: ' + navCount);
  await browser.setWidth(834); await sleep(600);
  const heads = await ev(`document.querySelectorAll('#sidebar .aib3-nav-head').length`);
  assert.ok(heads >= 2, '22 group headings on tablet: ' + heads);
  assert.strictEqual(await ev(`[...document.querySelectorAll('#sidebar .nav-item')].every(e=>getComputedStyle(e).display!=='none')`), true, '22 no nav item hidden');
  await browser.setWidth(390); await sleep(400);
  // 27 flashcards due-first, original content still present
  await ev(`location.hash='#/flashcards'`); await sleep(1800);
  assert.ok(await ev(`!!document.querySelector('.aib3-cards')`), '27 due bar mounted');
  assert.ok(await ev(`document.querySelector('.aib3-cards').textContent.includes('المستحق الآن')`), '27 due now');
  assert.ok(await ev(`document.getElementById('view').children.length > 1`), '27 original flashcards content not hidden');
  // 29 library strips
  await ev(`location.hash='#/library'`); await sleep(1800);
  assert.ok(await ev(`!!document.querySelector('.aib3-lib')`), '29 strips mounted');
  assert.ok(await ev(`document.querySelector('.aib3-lib').textContent.includes('جديد وصل')`), '29 fresh strip');
  assert.ok(await ev(`document.querySelector('.aib3-lib').textContent.includes('تابع دروسي')`), '29 continue strip');
  // button regression: bottomnav routes still work
  const bottom = await ev(`document.querySelectorAll('#bottomnav button').length`);
  assert.ok(bottom >= 5, 'bottomnav buttons: ' + bottom);
  await ev(`location.hash='#/home'`); await sleep(1200);
  assert.ok(await ev(`document.getElementById('view').children.length > 0`), 'home returns cleanly');
  // no new floating element from batch3
  assert.strictEqual(await ev(`[...document.querySelectorAll('.aib3,.aib3-home,.aib3-cards,.aib3-lib')].every(e=>getComputedStyle(e).position!=='fixed')`), true, 'no floating batch3');
  const errs = browser.errors;
  assert.deepStrictEqual(errs, [], 'zero console errors: ' + errs.join(' | '));
  console.log('BATCH3 E2E ALL PASS');
} finally { await browser.close(); }
