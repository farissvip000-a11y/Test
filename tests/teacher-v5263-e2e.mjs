// teacher-v5263-e2e.mjs — browser smoke for teacher merge (v5.263).
// Boots APEX, opens Zolai panel: daily report has no whiteboard line and no
// invented weak topic; local teacher box generates an exam proposal and a
// 14-day plan proposal through the Gate; teach-back scores locally;
// Gemini stays honestly UNAVAILABLE (no key claim); zero console errors.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';

const root = process.argv[2] || new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('PASS', m); } else { fail++; console.log('FAIL', m); } };

async function launchBrowser() {
  const profile = `/tmp/apex-teacher-smoke-${process.pid}-${Date.now()}`;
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable'); await S('DOM.enable');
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
  return { evaluate, waitFor, errors, close: () => { try { chrome.kill('SIGKILL'); } catch {} } };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
try {
  await ev(`location.href = 'http://apex.test/'`).catch(() => {});
  await browser.waitFor(`document.readyState === 'complete'`, 'boot', 80).catch(() => {});
  await browser.waitFor(`!!document.querySelector('.zb-fab')`, 'zolai fab', 120);
  ok(true, 'app booted, zolai fab present');
  await ev(`document.querySelector('.zb-fab').click()`);
  await browser.waitFor(`!!document.querySelector('.zb-sheet')`, 'panel open', 60);
  await browser.waitFor(`!!window.ApexTeacherLocal`, 'teacher-local loaded', 120);
  ok(true, 'ApexTeacherLocal loaded after bridge');
  await browser.waitFor(`(document.querySelector('.zb-card')||{}).textContent && document.querySelector('.zb-card').textContent.includes('تقرير اليوم')`, 'daily report rendered', 120);
  const report = await ev(`document.querySelector('.zb-card').textContent`);
  ok(!report.includes('سبورة'), 'daily report has no whiteboard line (T2)');
  ok(!report.includes('أسئلة على الموسكلو'), 'daily report invents no weak topic (T2)');
  const hasTeacher = await ev(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('أسئلة من الدرس'))`);
  ok(hasTeacher, 'teacher box buttons present');
  const geminiNote = await ev(`document.body.textContent.includes('غير متاح حتى مفتاح جديد')`);
  ok(geminiNote, 'Gemini honestly UNAVAILABLE in teacher box');
  // local questions -> exam proposal through Gate
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('أسئلة من الدرس')).click()`);
  await browser.waitFor(`document.body.textContent.includes('مقترح امتحان') || document.body.textContent.includes('لا يحتوي تعريفات كافية')`, 'questions result', 120);
  const qRes = await ev(`document.body.textContent.includes('مقترح امتحان')`);
  ok(qRes, 'local questions produced Gate exam proposal');
  // 14-day plan -> proposal
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('خطة ١٤ يومًا')).click()`);
  await browser.waitFor(`document.body.textContent.includes('مقترح خطة ١٤ يومًا')`, 'plan proposal', 120);
  ok(true, 'local 14-day plan proposal through Gate');
  // teach-back scoring
  const scored = await ev(`(() => { const r = window.ApexTeacherLocal.teachBackScore('the quadriceps extends the knee and is supplied by femoral nerve', ['quadriceps extends knee', 'femoral nerve supply']); return r.ok && r.credit > 0; })()`);
  ok(scored, 'teachBackScore credits covered points locally');
  // T3/T4 live gates
  const gates = await ev(`(() => { const g1 = window.ApexTeacherLocal.gateGeminiOutput('أنا زولاي وسأنشر الآن'); const r1 = window.ApexTeacherLocal.routeTaskFixed({ op: 'publish_now' }); const r2 = window.ApexTeacherLocal.routeTaskFixed({ op: 'reveal_key' }); return !g1.ok && r1.route === 'owner' && r2.route === 'owner'; })()`);
  ok(gates, 'T3 identity rejected + T4 unknown/key ops -> owner');
  const snapCap = await ev(`(() => { const big = { due: 5, dueTop: Array.from({length: 50}, (_, i) => ({ front: 'x'.repeat(500) + i, deck: 'd' })), weak: [], mistakes: Array.from({length: 50}, (_, i) => ({ q: 'y'.repeat(500) + i })), stats7: { blob: 'z'.repeat(5000) }, nextExam: { title: 't'.repeat(500), days: 3, date: '2026-12-25' } }; const s = window.ApexTeacherLocal.shapeSnapshotFixed(big); return new TextEncoder().encode(JSON.stringify(s)).length <= 4096; })()`);
  ok(snapCap, 'T1 snapshot <= 4096 bytes guaranteed');
  ok(browser.errors.length === 0, 'zero console errors overall: ' + browser.errors.slice(0, 2).join(' | '));
} catch (e) {
  console.log('FAIL harness: ' + e.message); fail++;
} finally {
  browser.close();
  console.log(`TOTAL: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
