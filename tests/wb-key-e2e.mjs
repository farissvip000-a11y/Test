// E2E: whiteboard lesson generation against a MOCK Gemini endpoint.
// Reproduces the 2026-12-19 owner bug ("whiteboard explanation does not work
// with Gemini keys") with realistic imperfect model output and API errors.
// The sandbox browser cannot reach localhost, so app files are served by CDP
// Fetch interception from the publish-v5136 staging set. No real key is used.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const stage = join(dirname(fileURLToPath(import.meta.url)), '..', 'publish-v5136');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = `/tmp/apex-wbkey-${process.pid}-${Date.now()}`;
mkdirSync(profile, { recursive: true });
const chrome = spawn('/opt/meta-chromium/chrome', [
  '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
  '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hatch-webgl-allowed-domains-file=/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt', '--hatch-webgl-allowed-domains-sha256=8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6',
  '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
], { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] });

let id = 0; const pending = new Map(); const errors = []; let buf = ''; let SID = null;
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
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Fetch.requestPaused') {
      const { requestId, request } = m.params;
      try {
        const p = decodeURIComponent(new URL(request.url).pathname);
        const file = join(stage, normalize(p === '/' ? '/index.html' : p).replace(/^(\.\.[/\\])+/, ''));
        if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
        const body = readFileSync(file).toString('base64');
        S('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }, { name: 'Cache-Control', value: 'no-store' }], body });
      } catch (e) { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
    }
  }
});
const evaluate = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
  return r.result?.result?.value;
};

const MOCK = `
window.__MOCK_MODE = 'imperfect';
window.__TOASTS = [];
document.addEventListener('DOMContentLoaded', () => { try { new MutationObserver(() => { const t = [...document.querySelectorAll('#toasts *')].map(e => e.textContent).join(' '); if (t && window.__TOASTS[window.__TOASTS.length-1] !== t) window.__TOASTS.push(t); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {} });
const __origFetch = window.fetch.bind(window);
const LESSON = {
  schemaVersion: 2, title: 'القلب والدورة الدموية', subject: 'anatomy',
  scenes: [
    { title: 'حجرات القلب', templateId: 'Heart-Anatomy', visibleParts: ['Right Atrium', 'Left Ventricle', 'Aorta', 'rv'], labels: ['Right Atrium', 'Left Ventricle'], flows: ['deoxygenated'], narration: 'القلب فيه أربع حجرات. الدم غير المؤكسج يدخل الأذين الأيمن ثم يضخ إلى الرئتين.', sentenceSteps: [{ text: 'القلب فيه أربع حجرات.', parts: ['Right Atrium'], flows: [] }, { text: 'الدم يضخ إلى الرئتين.', parts: ['rv'], flows: [] }] },
    { title: 'الصمامات', templateId: 'heart', visibleParts: ['tricuspid', 'mitral'], sentenceSteps: [{ text: 'الصمامات تمنع رجوع الدم.', parts: ['tricuspid', 'mitral'], flows: [] }] }
  ],
  quiz: [{ q: 'كم عدد حجرات القلب؟', options: ['2', '3', '4', '5'], answer: 2, explain: 'أربع حجرات.' }]
};
function sse(text) {
  const chunk = JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] });
  return new Response('data: ' + chunk + '\\n\\n', { status: 200, headers: { 'content-type': 'text/event-stream' } });
}
function jsonRes(status, obj) { return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } }); }
window.fetch = async (u, opts) => {
  const url = String(u);
  if (!url.includes('generativelanguage.googleapis.com')) return __origFetch(u, opts);
  const mode = window.__MOCK_MODE;
  if (mode === 'imperfect') return sse('\\x60\\x60\\x60json\\n' + JSON.stringify(LESSON) + '\\n\\x60\\x60\\x60');
  if (mode === 'truncated') { const full = JSON.stringify(LESSON); return sse(full.slice(0, Math.floor(full.length * 0.72))); }
  if (mode === 'badkey') return jsonRes(400, { error: { message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT' } });
  if (mode === 'quota') return jsonRes(429, { error: { message: 'Quota exceeded for quota metric', status: 'RESOURCE_EXHAUSTED' } });
  if (mode === 'model404') return jsonRes(404, { error: { message: 'models/gemini-9-ultra is not found for API version v1beta', status: 'NOT_FOUND' } });
  if (mode === 'pingok') return jsonRes(200, { candidates: [{ content: { parts: [{ text: 'مرحبا' }] } }] });
  return jsonRes(200, { candidates: [{ content: { parts: [{ text: 'OK' }] } }] });
};
`;

const results = [];
const check = (name, ok, extra = '') => { results.push([name, ok]); console.log((ok ? 'PASS' : 'FAIL'), name, extra); };

try {
  await sleep(800);
  const targets = await send('Target.getTargets');
  const page = targets.result.targetInfos.find((t) => t.type === 'page');
  const att = await send('Target.attachToTarget', { targetId: page.targetId, flatten: true });
  SID = att.result.sessionId;
  await S('Page.enable'); await S('Runtime.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  await S('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: MOCK });
  await S('Page.navigate', { url: 'about:blank' }); await sleep(400); await S('Page.navigate', { url: 'http://apex.test/index.html#/wblesson' });
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    const ready = await evaluate(`(()=>{ const v=document.getElementById('view'); return v && v.children.length>0 && document.body.innerText.includes('درس جديد'); })()`).catch(() => false);
    if (ready) break;
  }
  await evaluate(`localStorage.setItem('fariss_ai_provider2','gemini'); localStorage.setItem('fariss_ai_key_gemini','AIzaTESTKEY000000000000000000000'); localStorage.setItem('fariss_ai_model_gemini','gemini-3.5-flash-lite'); location.reload();`);
  for (let i = 0; i < 30; i++) { await sleep(1000); const ok = await evaluate(`document.body.innerText.includes('درس جديد')`).catch(() => false); if (ok) break; }
  const hasCard = await evaluate(`document.body.innerText.includes('درس جديد')`);
  check('whiteboard lessons home renders', !!hasCard);
  const demoWorks = await evaluate(`document.body.innerText.includes('درس تجريبي') || document.body.innerText.includes('دروس تشريحية مرجعية')`);
  check('keyless reference/demo lessons listed', !!demoWorks);

  const runGen = async (mode) => {
    await S('Page.navigate', { url: 'about:blank' }); await sleep(400); await S('Page.navigate', { url: 'http://apex.test/index.html#/wblesson' });
    for (let i = 0; i < 30; i++) { const ready = await evaluate(`(()=>{ const b=[...document.querySelectorAll('button')].find(x => x.textContent.includes('إنشاء الدرس')); return b && !b.disabled && document.body.innerText.includes('درس جديد'); })()`).catch(() => false); if (ready) break; await sleep(1000); }
    await sleep(600);
    await evaluate(`(()=>{ window.__MOCK_MODE = ${JSON.stringify(mode)}; const inp = document.querySelector('.card input[type="text"]'); if (inp) { inp.value = 'القلب والدورة الدموية'; inp.dispatchEvent(new Event('input', {bubbles:true})); } })()`);
    await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('إنشاء الدرس'))?.click()`);
    let last = { toast: '', playing: false, status: '' }; let sawRunning = false; let sawToast = '';
    for (let i = 0; i < 110; i++) {
      await sleep(700);
      const st = await evaluate(`(()=>{ const toast=(window.__TOASTS||[]).join(' || '); const playing = document.body.innerText.includes('حجرات القلب') || document.body.innerText.includes('الصمامات'); const status = document.querySelector('[role="status"]')?.textContent || ''; const btn=[...document.querySelectorAll('button')].find(x => x.textContent.includes('إنشاء الدرس')); return { toast, playing, status, btnEnabled: btn ? !btn.disabled : false, mode: window.__MOCK_MODE }; })()`);
      last = st;
      if (!st.btnEnabled) sawRunning = true;
      if (st.toast && st.toast.trim() && !/باقي \d+ من/.test(st.toast)) sawToast = st.toast;
      if (st.playing) return { ok: true, ...st };
      if (sawToast) return { ok: false, ...st, toast: sawToast };
      if (sawRunning && st.btnEnabled) return { ok: false, ...st, toast: sawToast };
    }
    return { ok: false, ...last };
  };

  let r = await runGen('imperfect');
  check('imperfect Gemini JSON (fences + invented ids) generates a lesson', r.ok, JSON.stringify(r).slice(0, 220));
  if (r.ok) {
    const canvas = await evaluate(`!!document.querySelector('canvas')`);
    check('lesson player canvas present', !!canvas);
  }
  r = await runGen('truncated');
  check('truncated JSON salvaged into a lesson', r.ok, JSON.stringify(r).slice(0, 220));
  r = await runGen('badkey');
  check('bad key shows Arabic invalid-key message', /غير صالح/.test((r.toast || '') + (r.status || '')), ((r.toast || '') + '|' + (r.status || '')).slice(0, 220));
  r = await runGen('quota');
  check('quota shows Arabic quota message', /حصة/.test((r.toast || '') + (r.status || '')), ((r.toast || '') + '|' + (r.status || '')).slice(0, 220));
  r = await runGen('model404');
  check('model 404 shows Arabic model message', /النموذج/.test((r.toast || '') + (r.status || '')), ((r.toast || '') + '|' + (r.status || '')).slice(0, 220));

  await S('Page.navigate', { url: 'about:blank' }); await sleep(400); await S('Page.navigate', { url: 'http://apex.test/index.html#/wblesson' });
  for (let i = 0; i < 30; i++) { await sleep(1000); const ok = await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('اختبر المفتاح'))`).catch(() => false); if (ok) break; }
  await evaluate(`window.__MOCK_MODE = 'pingok'; [...document.querySelectorAll('button')].find(b => b.textContent.includes('اختبر المفتاح'))?.click()`);
  let ping = '';
  for (let i = 0; i < 20; i++) { await sleep(1000); ping = await evaluate(`document.querySelector('[role="status"]')?.textContent || ''`); if (/✔|✖|يعمل|لا يعمل/.test(ping)) break; }
  check('«اختبر المفتاح» reports a working key', /✔|يعمل/.test(ping), ping.slice(0, 180));

  const errs = errors.filter((e) => e.startsWith('EXC:')); // handled API errors are console.error-logged by the app by design
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | ').slice(0, 300));
} finally {
  try { chrome.kill('SIGKILL'); } catch { /* gone */ }
}
const failed = results.filter(([, ok]) => !ok);
console.log(`\n${results.length - failed.length}/${results.length} E2E checks passed`);
process.exit(failed.length ? 1 : 0);
