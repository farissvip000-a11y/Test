// ideas batch2 headless e2e — run: node tests/ideas-batch2-e2e.mjs
// Self-contained CDP harness (Fetch interception on apex.test, same
// pattern as cards-v5259-e2e.mjs; local HTTP server is unreachable
// from the sandboxed Chromium).
import assert from 'node:assert';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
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
  return { evaluate, waitFor, errors,
    setWidth: (w) => S('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: true }),
    navigate: (u) => S('Page.navigate', { url: u }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}
const browser = await launchBrowser();
try {
  await browser.setWidth(390);
  await browser.navigate('http://apex.test/index.html#/home');
  await browser.waitFor(`!!(document.getElementById('view') && document.getElementById('view').children.length > 0 && !document.getElementById('boot'))`, 'APEX boot');
  await sleep(2000);
  const ev = (expr) => browser.evaluate(expr);

  assert.strictEqual(await ev(`!!document.querySelector('.aib2-hub')`), true, 'hub mounted in-flow on home');
  assert.strictEqual(await ev(`typeof window.ApexTeacherLocal`), 'undefined', 'teacher not eager-loaded');
  assert.strictEqual(await ev(`document.querySelectorAll('.aib2-hub [data-aib2]').length`), 11, '11 section buttons');

  // 1 quiz: open, answer, colour key + roles shown
  await ev(`document.querySelector('[data-aib2="quiz"]').click()`);
  await sleep(1200);
  assert.strictEqual(await ev(`document.querySelectorAll('[data-aib2-body] [data-opt]').length`), 4, 'quiz 4 options');
  assert.ok(await ev(`document.querySelector('[data-aib2-body]').textContent.includes('مفتاح الألوان')`), 'arabic colour key');
  await ev(`document.querySelector('[data-aib2-body] [data-opt]').click()`);
  await sleep(300);
  assert.ok(await ev(`/المحرّكات/.test(document.querySelector('[data-aib2-body]').textContent)`), 'movers listed after answer');

  // 6 groups lesson + step advance
  await ev(`document.querySelector('[data-aib2="groups"]').click()`);
  await sleep(400);
  await ev(`document.querySelector('[data-aib2-body] [data-g="arm-anterior"]').click()`);
  await sleep(300);
  assert.ok(await ev(`document.querySelector('[data-aib2-body]').textContent.includes('الأهداف')`), 'lesson objectives');
  await ev(`document.querySelector('[data-aib2-body] [data-n]').click()`);
  await sleep(200);
  assert.ok(await ev(`/biceps brachii/i.test(document.querySelector('[data-aib2-body]').textContent)`), 'muscle step with OI');

  // 8 exercises + heavy HBD button present
  await ev(`document.querySelector('[data-aib2="exercise"]').click()`);
  await sleep(300);
  assert.ok(await ev(`document.querySelectorAll('[data-aib2-body] [data-ex]').length >= 10`), 'exercise table');
  assert.ok(await ev(`document.querySelector('[data-aib2-body]').textContent.includes('وزن ثقيل')`), 'heavy load button');

  // 12 lesions case from LESIONS data
  await ev(`document.querySelector('[data-aib2="lesions"]').click()`);
  await sleep(300);
  await ev(`(()=>{const s=document.querySelector('[data-nerve]');s.value='Radial nerve';document.querySelector('[data-show]').click();})()`);
  await sleep(300);
  assert.ok(await ev(`document.querySelector('[data-case]').textContent.includes('سقوط الرسغ')`), 'radial lesion deficit from LESIONS');

  // 10 mirror: local file input + opacity slider, not AR wording
  await ev(`document.querySelector('[data-aib2="mirror"]').click()`);
  await sleep(300);
  assert.ok(await ev(`!!document.querySelector('[data-user]') && !!document.querySelector('[data-op]')`), 'mirror controls');
  assert.ok(await ev(`document.querySelector('[data-aib2-body]').textContent.includes('ليست واقعًا معززًا')`), 'not AR');

  // 11 today session
  await ev(`document.querySelector('[data-aib2="today"]').click()`);
  await sleep(800);
  assert.ok(await ev(`document.querySelector('[data-aib2-body]').textContent.includes('بطاقات مستحقة')`), 'today plan');

  // 16 qbank (empty bank is honest) + 17 playlist draft
  await ev(`document.querySelector('[data-aib2="qbank"]').click()`);
  await sleep(800);
  assert.ok(await ev(`/سؤالًا|لا أسئلة/.test(document.querySelector('[data-aib2-body]').textContent)`), 'qbank panel');
  await ev(`document.querySelector('[data-aib2="playlist"]').click()`);
  await sleep(800);
  await ev(`document.querySelector('[data-add-anatomy]').click()`);
  await sleep(200);
  assert.ok(await ev(`document.querySelector('[data-aib2-body]').textContent.includes('التشريح')`), 'playlist draft item');

  // 18 teacher lazy load + teach-back scoring
  await ev(`document.querySelector('[data-aib2="teacher"]').click()`);
  await sleep(300);
  await ev(`(()=>{document.querySelector('[data-answer]').value='biceps brachii brachialis coracobrachialis ثني المرفق';document.querySelector('[data-check]').click();})()`);
  await sleep(1500);
  assert.strictEqual(await ev(`typeof window.ApexTeacherLocal`), 'object', 'teacher lazy-loaded on press');
  assert.ok(await ev(`document.querySelector('[data-out]').textContent.includes('تغطية النقاط')`), 'teach-back score');

  // 20 calculators compute
  await ev(`document.querySelector('[data-aib2="calc"]').click()`);
  await sleep(300);
  await ev(`(()=>{document.querySelector('[data-scr]').value=1;document.querySelector('[data-age]').value=40;document.querySelector('[data-egfr]').click();
    document.querySelector('[data-w]').value=70;document.querySelector('[data-h]').value=175;document.querySelector('[data-bmi]').click();
    document.querySelector('[data-sbp]').value=120;document.querySelector('[data-dbp]').value=80;document.querySelector('[data-map]').click();})()`);
  await sleep(200);
  assert.ok(await ev(`document.querySelector('[data-egfr-out]').textContent.includes('98')`), 'eGFR computes');
  assert.ok(await ev(`document.querySelector('[data-bmi-out]').textContent.includes('22.9')`), 'BMI computes');
  assert.ok(await ev(`document.querySelector('[data-map-out]').textContent.includes('93.3')`), 'MAP computes');
  assert.ok(await ev(`!!document.querySelector('[data-blood]') && !!document.querySelector('[data-abg]')`), 'blood+ABG gathered');

  // no floating batch2 button: hub is in normal flow
  assert.strictEqual(await ev(`getComputedStyle(document.querySelector('.aib2-hub')).position`), 'static', 'hub in-flow, not floating');

  const errs = browser.errors;
  assert.deepStrictEqual(errs, [], 'zero console errors: ' + errs.join(' | '));
  console.log('E2E ALL PASS');
} finally { await browser.close(); }
