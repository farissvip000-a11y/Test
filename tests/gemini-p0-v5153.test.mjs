// APEX v5.154: Gemini P0 (one model registry, Arabic failures, consent-gated
// free providers, local extractive slides/cards) + honest Zolai sync status.
// Real index.html in headless Chromium; fetch is stubbed, no real keys/network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
const index = readFileSync(join(root, 'index.html'), 'utf8');
const bridge = readFileSync(join(root, 'apex-bridge.js'), 'utf8');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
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



test('one Gemini model registry: ids live only in the registry block', () => {
  const reg = index.match(/window\.ApexGeminiModels = Object\.freeze\(\{[\s\S]*?\n\}\);/)[0];
  for (const id of ['gemini-3.5-flash-lite','gemini-3.8-flash','gemini-3.1-flash-lite','gemini-4-argon','gemini-3.1-flash-tts-preview','gemini-2.5-flash-preview-tts','gemini-3.1-flash-live-preview','gemini-2.5-flash-image','imagen-4.0-generate-001']) {
    assert.ok(reg.includes(id), id + ' in registry');
    assert.equal(index.split(id).length - 1, reg.split(id).length - 1, id + ' nowhere else in index');
    assert.ok(!bridge.includes(id), id + ' not hardcoded in bridge');
  }
  assert.ok(index.includes("models: window.ApexGeminiModels.text"));
  assert.ok(index.includes('اختبر الذكاء'), 'settings test button');
  assert.ok(sw.includes('apex-27-v5.199'));
});

test('registry, Arabic failures, consent gate, local fallback in browser', async (t) => {
  const browser = await launchBrowser(); t.after(async () => { await browser.close(); });
  await bootApp(browser, 'http://apex.test/index.html');
  const r = await browser.evaluate(`(async () => {
    const AI = window.__r('js/services/ai-generate.js');
    const out = {};
    out.registry = { def: AI.GEMINI_MODELS.defaultText, text: AI.GEMINI_MODELS.text.map(m=>m.id), tts: AI.GEMINI_MODELS.tts.length, live: AI.GEMINI_MODELS.live.length };
    out.providerModels = AI.PROVIDERS.gemini.models.map(m=>m.id);
    out.failures = ['nokey','auth','rate','model','size','network','parse','consent'].map(c => AI.aiFailureText(c));
    out.classify = [AI.classifyHttpStatus(401,'bad key'), AI.classifyHttpStatus(429,'quota'), AI.classifyHttpStatus(404,'model not found'), AI.classifyHttpStatus(413,'too large'), AI.classifyHttpStatus(503,'x')];
    // consent: default off, per-destination toggle persists
    localStorage.removeItem('apex_free_provider_consent_v1');
    out.consentDefault = AI.FREE_PROVIDERS.map(p => AI.freeConsentOn(p));
    AI.setFreeConsent('pollinations', true);
    out.consentAfter = [AI.freeConsentOn('pollinations'), AI.freeConsentOn('puter')];
    AI.setFreeConsent('pollinations', false);
    // auto with no keys + no consent must refuse BEFORE any fetch
    let fetches = 0; const realFetch = window.fetch;
    window.fetch = () => { fetches++; return Promise.reject(new Error('should not fetch')); };
    try { await AI.callModel({ provider: 'auto', prompt: 'نص المرجع السري', maxTokens: 10 }); out.auto = 'no-throw'; }
    catch (e) { out.auto = e.code + '|' + e.message; }
    out.autoFetches = fetches;
    // direct free provider without consent also refused, no fetch
    try { await AI.callModel({ provider: 'puter', prompt: 'x', maxTokens: 10 }); out.direct = 'no-throw'; }
    catch (e) { out.direct = e.code; }
    out.directFetches = fetches;
    window.fetch = realFetch;
    // local extractive slides/cards from source with page markers
    const src = '[صفحة 3]\\nRotator cuff: four muscles stabilise the humeral head in the glenoid cavity during movement.\\nSupraspinatus initiates abduction of the arm for the first 15 degrees.\\n[صفحة 4]\\nInfraspinatus is the main external rotator of the shoulder joint.\\nSubscapularis produces internal rotation and protects the front of the joint.';
    const deck = AI.localSlidesFromText(src, { docName: 'Shoulder' });
    out.deck = { local: !!deck.local, n: deck.length, title: deck[0].title, sub: deck[0].subtitle, pages: deck.flatMap(x=>x.pg||[]), bullets: deck.flatMap(x=>x.bullets||[]).length };
    const cards = AI.localCardsFromText(src, { n: 3, docName: 'Shoulder' });
    out.cards = { local: !!cards.local, n: cards.length, front: cards[0].front, backHasPage: /صفحة|page/.test(cards.map(c=>c.back).join(' ')), refs: cards.flatMap(c=>c.sourceRefs||[]).map(x=>x.page) };
    // generateSlides with dead key -> local deck, labelled, reason kept
    const deck2 = await AI.generateSlides({ text: src, docName: 'Shoulder', provider: 'gemini', apiKey: '', model: AI.getModel('gemini') });
    out.deck2 = { local: !!deck2.local, n: deck2.length, reason: deck2.localReason || '' };
    const cards2 = await AI.generateChunked({ kind: 'cards', text: src, n: 3, provider: 'gemini', apiKey: '', model: AI.getModel('gemini'), docName: 'Shoulder' });
    out.cards2 = { local: !!cards2.local, n: cards2.length, reason: cards2.localReason || '' };
    // settings page renders AI section with test button + consent toggles
    location.hash = '#/settings';
    await new Promise(r2 => setTimeout(r2, 1500));
    const txt = document.body.innerText;
    out.settings = { test: txt.includes('اختبر الذكاء'), consent: txt.includes('أوافق صراحة'), model: txt.includes('إعداد واحد') };
    return out;
  })()`);
  assert.equal(r.registry.def, 'gemini-3.5-flash-lite');
  assert.deepEqual(r.providerModels, r.registry.text);
  assert.equal(r.registry.tts, 2); assert.equal(r.registry.live, 2);
  for (const f of r.failures) assert.ok(/[؀-ۿ]/.test(f) && f.length > 30, 'Arabic failure: ' + f);
  assert.deepEqual(r.classify, ['auth','rate','model','size','network']);
  assert.deepEqual(r.consentDefault, [false,false,false]);
  assert.deepEqual(r.consentAfter, [true,false]);
  assert.ok(r.auto.startsWith('consent|'), r.auto);
  assert.equal(r.autoFetches, 0, 'no fetch before consent');
  assert.equal(r.direct, 'consent'); assert.equal(r.directFetches, 0);
  assert.equal(r.deck.local, true); assert.ok(r.deck.n >= 3); assert.ok(r.deck.pages.includes(3));
  assert.ok(/محلي/.test(r.deck.sub));
  assert.equal(r.cards.local, true); assert.ok(r.cards.n >= 2); assert.ok(r.cards.refs.length >= 1);
  assert.equal(r.deck2.local, true); assert.ok(r.deck2.n >= 3); assert.ok(/[؀-ۿ]/.test(r.deck2.reason), r.deck2.reason);
  assert.equal(r.cards2.local, true); assert.ok(r.cards2.n >= 2);
  assert.deepEqual(r.settings, { test: true, consent: true, model: true });
});

test('honest Zolai status: last sync, offline, counts, no instant promise', () => {
  assert.ok(bridge.includes('lastSyncAt'));
  assert.ok(bridge.includes('غير متصل — رسائلك محفوظة هنا'));
  assert.ok(bridge.includes('شبه مباشر، ليس فوريًا'));
  assert.ok(bridge.includes('لا رسالة معلقة للفحص'));
  assert.ok(bridge.includes('فشل/يحتاج انتباهك'));
});
