// E2E v5.139: classified Gemini transport + bilingual whiteboard + lesson cache.
// Mock Gemini via fetch interception; app served by CDP Fetch from publish-v5139.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const stage = join(dirname(fileURLToPath(import.meta.url)), '..', 'publish-v5139');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = `/tmp/apex-wb5139-${process.pid}-${Date.now()}`;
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
window.__MOCK_MODE = 'deadfirst';
window.__CALLS = (() => { try { return JSON.parse(localStorage.getItem('mockcalls') || 'null') || { gen: 0, tts: 0, genByKey: {}, bodies: [] }; } catch (e) { return { gen: 0, tts: 0, genByKey: {}, bodies: [] }; } })();
const __saveCalls = () => { try { localStorage.setItem('mockcalls', JSON.stringify(window.__CALLS)); } catch (e) {} };
window.__TOASTS = [];
document.addEventListener('DOMContentLoaded', () => { try { new MutationObserver(() => { const t = [...document.querySelectorAll('#toasts *')].map(e => e.textContent).join(' '); if (t && window.__TOASTS[window.__TOASTS.length-1] !== t) window.__TOASTS.push(t); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {} });
const __origFetch = window.fetch.bind(window);
const LESSON = {
  schemaVersion: 2, title: 'القلب والدورة الدموية', subject: 'anatomy',
  scenes: [
    { title: 'حجرات القلب', templateId: 'heart', visibleParts: ['ra', 'lv', 'aorta'], labels: ['ra', 'lv'], flows: [],
      narration: 'القلب فيه أربع حجرات. الدم يضخ إلى الرئتين.',
      narrationEn: 'The heart has four chambers. Blood is pumped to the lungs.',
      sentenceSteps: [{ text: 'القلب فيه أربع حجرات.', parts: ['ra'], flows: [] }, { text: 'الدم يضخ إلى الرئتين.', parts: ['lv'], flows: [] }],
      sentenceStepsEn: [{ text: 'The heart has four chambers.', parts: ['ra'], flows: [] }, { text: 'Blood is pumped to the lungs.', parts: ['lv'], flows: [] }] }
  ],
  quiz: [{ q: 'كم عدد حجرات القلب؟', options: ['2', '3', '4', '5'], answer: 2, explain: 'أربع حجرات.' }]
};
function sse(obj) { return new Response('data: ' + JSON.stringify(obj) + '\\n\\n', { status: 200, headers: { 'content-type': 'text/event-stream' } }); }
function jsonRes(status, obj) { return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } }); }
window.fetch = async (u, opts) => {
  const url = String(u);
  if (!url.includes('generativelanguage.googleapis.com')) return __origFetch(u, opts);
  const key = (opts && opts.headers && (opts.headers['x-goog-api-key'] || opts.headers['X-Goog-Api-Key'])) || '';
  const body = String((opts && opts.body) || '');
  const isTts = /tts/i.test(url) || body.includes('"AUDIO"');
  const mode = window.__MOCK_MODE;
  if (isTts) { window.__CALLS.tts++; __saveCalls(); return jsonRes(500, { error: { message: 'tts down', status: 'INTERNAL' } }); }
  window.__CALLS.gen++; window.__CALLS.genByKey[key] = (window.__CALLS.genByKey[key] || 0) + 1; window.__CALLS.bodies.push(body.slice(-1500)); window.__CALLS.lastThink = { budget: body.includes('thinkingBudget'), level: body.includes('thinkingLevel') }; __saveCalls();
  if (mode === 'deadfirst' && key === 'BADKEY') return jsonRes(400, { error: { message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT', details: [{ reason: 'API_KEY_INVALID' }] } });
  if (mode === 'daily') return jsonRes(429, { error: { message: 'Quota exceeded for quota metric GenerateRequestsPerDay', status: 'RESOURCE_EXHAUSTED', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel' }] }, { retryDelay: '3600s' }] } });
  if (mode === 'maxtokens') {
    if (url.includes('interactions')) return jsonRes(200, { steps: [] });
    return sse({ candidates: [{ content: { parts: [] }, finishReason: 'MAX_TOKENS' }] });
  }
  if (url.includes('interactions')) return jsonRes(200, { steps: [{ type: 'model_output', content: [{ text: JSON.stringify(LESSON) }] }] });
  return sse({ candidates: [{ content: { parts: [{ text: JSON.stringify(LESSON) }] }, finishReason: 'STOP' }] });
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
  await S('Page.navigate', { url: 'about:blank' }); await sleep(400);
  await S('Page.navigate', { url: 'http://apex.test/index.html#/wblesson' });
  for (let i = 0; i < 40; i++) { await sleep(500); const ready = await evaluate(`document.body.innerText.includes('درس جديد')`).catch(() => false); if (ready) break; }
  await evaluate(`localStorage.setItem('fariss_ai_provider2','gemini'); localStorage.setItem('fariss_ai_key_gemini','BADKEY GOODKEY'); localStorage.setItem('fariss_ai_model_gemini','gemini-3.5-flash-lite'); localStorage.removeItem('apex_wb_gemini_tts'); location.reload();`);
  for (let i = 0; i < 30; i++) { await sleep(1000); const ok = await evaluate(`document.body.innerText.includes('درس جديد')`).catch(() => false); if (ok) break; }
  check('apexSelfTest exposed on window', await evaluate(`typeof window.apexSelfTest === 'function'`));

  const gotoHome = async () => {
    await S('Page.navigate', { url: 'about:blank' }); await sleep(400);
    await S('Page.navigate', { url: 'http://apex.test/index.html#/wblesson' });
    for (let i = 0; i < 30; i++) { const ready = await evaluate(`(()=>{ const b=[...document.querySelectorAll('button')].find(x => x.textContent.includes('إنشاء الدرس')); return b && !b.disabled && document.body.innerText.includes('درس جديد'); })()`).catch(() => false); if (ready) break; await sleep(1000); }
    await sleep(500);
  };
  const runGen = async (mode, topic) => {
    await gotoHome();
    await evaluate(`(()=>{ window.__MOCK_MODE = ${JSON.stringify(mode)}; window.__TOASTS = []; const inp = document.querySelector('.card input[type="text"]'); if (inp) { inp.value = ${JSON.stringify(topic)}; inp.dispatchEvent(new Event('input', {bubbles:true})); } })()`);
    await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('إنشاء الدرس'))?.click()`);
    let last = { toast: '', playing: false, status: '' }; let sawRunning = false; let sawToast = '';
    for (let i = 0; i < 170; i++) {
      await sleep(700);
      const st = await evaluate(`(()=>{ const toast=(window.__TOASTS||[]).join(' || '); const playing = document.body.innerText.includes('حجرات القلب'); const status = document.querySelector('[role="status"]')?.textContent || ''; const btn=[...document.querySelectorAll('button')].find(x => x.textContent.includes('إنشاء الدرس')); const cached = document.body.innerText.includes('درس محفوظ'); return { toast, playing, status, cached, btnEnabled: btn ? !btn.disabled : false }; })()`);
      last = st;
      if (!st.btnEnabled) sawRunning = true;
      if (st.toast && st.toast.trim() && !/باقي \\d+ من/.test(st.toast)) sawToast = st.toast;
      if (st.playing) return { ok: true, ...st };
      if (st.cached && st.btnEnabled) return { ok: false, cached: true, ...st };
      if (sawToast) return { ok: false, ...st, toast: sawToast };
      if (sawRunning && st.btnEnabled) return { ok: false, ...st, toast: sawToast };
    }
    return { ok: false, ...last };
  };

  // (a) dead first key (400 API_KEY_INVALID) then good key -> lesson succeeds
  let r = await runGen('deadfirst', 'القلب والدورة الدموية');
  check('(a) 400 API_KEY_INVALID first key rotates to good key, lesson plays', r.ok, JSON.stringify(r).slice(0, 200));
  let calls = await evaluate(`window.__CALLS`);
  check('(a) bad key was tried and good key used', (calls.genByKey.BADKEY || 0) >= 1 && (calls.genByKey.GOODKEY || 0) >= 1, JSON.stringify(calls.genByKey));
  check('(d-off) Gemini TTS not called by default (device voice)', calls.tts === 0, 'tts=' + calls.tts);

  // bilingual player: both mode default (Arabic UI), subtitle + toggles
  await sleep(1500);
  const bi = await evaluate(`(()=>{ const sub = document.querySelector('.wb-subtitle'); const btns = [...document.querySelectorAll('.wb-langmode button')].map(b => b.textContent.trim()); const sent = document.querySelector('.wb-sentence')?.textContent || ''; return { sub: sub ? sub.textContent : '', subHidden: sub ? sub.hidden : true, btns, sent }; })()`);
  check('bilingual: language toggle present (عربي/English/ثنائي)', bi.btns.length === 3, JSON.stringify(bi.btns));
  check('bilingual: Both mode shows English subtitle with Arabic narration', /heart has four chambers/i.test(bi.sub) && /القلب/.test(bi.sent), JSON.stringify(bi).slice(0, 220));
  await evaluate(`[...document.querySelectorAll('.wb-langmode button')].find(b => b.textContent.includes('English'))?.click()`);
  await sleep(1800);
  const en = await evaluate(`(()=>{ const sent = document.querySelector('.wb-sentence')?.textContent || ''; const tr = document.querySelector('.wb-transcript')?.textContent || ''; return { sent, tr }; })()`);
  check('bilingual: English mode switches sentence + transcript', /heart has four chambers|Blood is pumped/i.test(en.sent + en.tr), JSON.stringify(en).slice(0, 200));
  await evaluate(`[...document.querySelectorAll('.wb-langmode button')].find(b => b.textContent.includes('عربي'))?.click()`);
  await sleep(1200);
  const ar = await evaluate(`document.querySelector('.wb-sentence')?.textContent || ''`);
  check('bilingual: Arabic mode switches back', /القلب|الدم/.test(ar), ar.slice(0, 120));

  // (e) repeat topic served from IndexedDB cache with zero new Gemini calls
  const genBefore = (await evaluate(`window.__CALLS`)).gen;
  r = await runGen('deadfirst', 'القلب والدورة الدموية');
  const genAfter = (await evaluate(`window.__CALLS`)).gen;
  check('(e) repeat topic: «درس محفوظ» indicator, zero Gemini calls', r.cached && genAfter === genBefore, `gen ${genBefore}->${genAfter} cached=${r.cached}`);
  const regenVisible = await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('إعادة توليد') && b.offsetParent !== null)`);
  check('(e) regenerate option offered for cached lesson', !!regenVisible);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('إعادة توليد'))?.click()`);
  let regenPlayed = false;
  for (let i = 0; i < 60; i++) { await sleep(700); regenPlayed = await evaluate(`document.body.innerText.includes('حجرات القلب') && !!document.querySelector('canvas')`); if (regenPlayed) break; }
  const genRegen = (await evaluate(`window.__CALLS`)).gen;
  check('(e) regenerate bypasses cache and calls Gemini again', regenPlayed && genRegen > genAfter, `gen ${genAfter}->${genRegen}`);

  // (b) 429 PerDay -> Arabic daily message, bounded requests
  const callsB0 = await evaluate(`window.__CALLS`); const genB0 = callsB0.gen;
  r = await runGen('daily', 'الكلية والجهاز البولي');
  const genB1 = (await evaluate(`window.__CALLS`)).gen;
  check('(b) 429 PerDay shows Arabic daily-quota message', /حصة جيمني اليومية/.test((r.toast || '') + (r.status || '')), ((r.toast || '') + '|' + (r.status || '')).slice(0, 200));
  const callsB1 = await evaluate(`window.__CALLS`);
  check('(b) no retry storm (<=3 generation requests)', genB1 - genB0 <= 3, `requests=${genB1 - genB0} byKey=${JSON.stringify(callsB1.genByKey)}`);

  // (c) MAX_TOKENS empty -> Arabic message naming the length/thinking cause
  r = await runGen('maxtokens', 'الجهاز العصبي');
  check('(c) MAX_TOKENS empty names حد الطول/التفكير in Arabic', /حد الطول|التفكير/.test((r.toast || '') + (r.status || '')), ((r.toast || '') + '|' + (r.status || '')).slice(0, 220));

  // (d) Gemini TTS opt-in ON but TTS failing -> lesson still renders/plays (device fallback)
  await evaluate(`localStorage.setItem('apex_wb_gemini_tts','1')`);
  r = await runGen('deadfirst', 'الجهاز الهضمي');
  await sleep(2500);
  const ttsState = await evaluate(`(()=>{ const c = window.__CALLS; return { tts: c.tts, canvas: !!document.querySelector('canvas'), sent: document.querySelector('.wb-sentence')?.textContent || '' }; })()`);
  check('(d) TTS failure: Gemini TTS attempted, lesson still plays', r.ok && ttsState.tts >= 1 && ttsState.canvas && ttsState.sent.length > 0, JSON.stringify(ttsState).slice(0, 200));
  await evaluate(`localStorage.removeItem('apex_wb_gemini_tts')`);

  // (f) gemini-2.5 model request carries thinkingBudget, not thinkingLevel
  await evaluate(`localStorage.setItem('fariss_ai_model_gemini','gemini-2.5-pro')`);
  r = await runGen('deadfirst', 'البكتيريا');
  const think = await evaluate(`window.__CALLS.lastThink || {}`);
  const bodies = await evaluate(`window.__CALLS.bodies.slice(-2).join(' ')`);
  check('(f) 2.5 request uses thinkingBudget (not thinkingLevel)', r.ok && think.budget && !think.level, JSON.stringify(think) + ' ' + bodies.slice(0, 160));
  await evaluate(`localStorage.setItem('fariss_ai_model_gemini','gemini-3.5-flash-lite')`);

  // legacy Arabic-only lesson still plays; English toggle disabled
  await gotoHome();
  await evaluate(`(()=>{ window.__WB_STUB = { schemaVersion: 2, title: 'درس قديم', subject: 'anatomy', scenes: [{ title: 'مشهد', templateId: 'heart', visibleParts: ['ra'], labels: ['ra'], flows: [], narration: 'شرح عربي فقط.', sentenceSteps: [{ text: 'شرح عربي فقط.', parts: ['ra'], flows: [] }] }], quiz: [] }; const inp = document.querySelector('.card input[type="text"]'); if (inp) inp.value = 'موضوع قديم'; })()`);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('إنشاء الدرس'))?.click()`);
  let legacyOk = false;
  for (let i = 0; i < 40; i++) { await sleep(700); legacyOk = await evaluate(`document.body.innerText.includes('شرح عربي فقط') && !!document.querySelector('canvas')`); if (legacyOk) break; }
  const legacyBtns = await evaluate(`[...document.querySelectorAll('.wb-langmode button')].map(b => ({ t: b.textContent.trim(), d: b.disabled }))`);
  check('legacy Arabic-only lesson plays; EN/Both disabled', legacyOk && legacyBtns.filter(b => b.d).length === 2, JSON.stringify(legacyBtns));
  await evaluate(`delete window.__WB_STUB`);

  const errs = errors.filter((e) => e.startsWith('EXC:'));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | ').slice(0, 300));
} finally {
  try { chrome.kill('SIGKILL'); } catch { /* gone */ }
}
const failed = results.filter(([, ok]) => !ok);
console.log(`\n${results.length - failed.length}/${results.length} E2E checks passed`);
process.exit(failed.length ? 1 : 0);
