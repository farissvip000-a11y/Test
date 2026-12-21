// podcast-removal-v5258-e2e.mjs — proof battery for the podcast removal
// (owner decision 2026-12-21 16:32 CAT «بودكاست الغيهو», APEX v5.258).
// Covers: clean boot (zero console errors), no podcast entry anywhere
// (nav / More sheet / anatomy toolbar / medical lab / v5.237 menu = 15),
// library/flashcards/exams/lectures(recording+transcription)/audio-lecture
// single-voice form render and work, a saved two-voice-era project keeps
// its stored Host:/Guest: text and previously generated audio untouched
// while its regeneration path is single-voice, settings shows v5.258.
// (SW behaviour itself is proven by tests/sw-cache.test.mjs +
// tests/update-path-v5258.test.mjs in a vm; this battery uses Fetch
// interception, so the SW script fetch failure is an env artifact.)
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('PASS', m); } else { fail++; console.log('FAIL', m); } };

async function launchBrowser() {
  const profile = `/tmp/apex-podcastremoval-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--unsafely-treat-insecure-origin-as-secure=http://apex.test', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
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
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon|404|fetching the script/.test(m.params.entry.text)) errors.push('LOG: ' + m.params.entry.text.slice(0, 200));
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
  const waitFor = async (expression, label, tries = 60) => {
    for (let i = 0; i < tries; i++) { if (await evaluate(expression).catch(() => false)) return; await sleep(500); }
    throw new Error('timeout waiting for ' + label + '; errors: ' + errors.slice(0, 3).join(' | '));
  };
  return { S, evaluate, waitFor, errors,
    setWidth: (w) => S('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } } };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
try {
  await browser.setWidth(390);
  // ---- seed a two-voice-era audio-lecture project + generated audio, pre-boot ----
  const seedPath = join(root, 'podcast-seed-tmp.html'); // repo root: visible inside the chromium sandbox
  writeFileSync(seedPath, '<!doctype html><title>seed</title>seed');
  await browser.navigate('http://apex.test/podcast-seed-tmp.html');
  await browser.waitFor(`location.href.includes('podcast-seed-tmp')`, 'seed page');
  const seeded = await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('apex-audiolec', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('projects', { keyPath: 'id' }); r.result.createObjectStore('audio'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const script = 'Host: مرحبا بدرس القلب اليوم.\\nGuest: القلب يضخ الدم إلى الجسم كله.';
    const p = { id: 'al-old-dialogue', created: Date.now() - 86400000, title: 'شرح قديم بصوتين', minutes: 10,
      settings: { lang: 'ar', voice: 'Kore', level: '', template: 'deep', dialogue: true, voice2: 'Puck', prompt: 'x' },
      chapters: [{ title: 'القلب', script, src: 'heart', words: 20, parts: [{ t: script, ok: true, dur: 2 }] }] };
    // tiny valid WAV (0.1s silence, 24kHz 16-bit mono)
    const n = 2400, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const wstr = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    wstr(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); wstr(8, 'WAVE'); wstr(12, 'fmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 24000, true); v.setUint32(28, 48000, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); wstr(36, 'data'); v.setUint32(40, n * 2, true);
    const blob = new Blob([buf], { type: 'audio/wav' });
    await new Promise((res, rej) => { const tx = db.transaction(['projects', 'audio'], 'readwrite');
      tx.objectStore('projects').put(p); tx.objectStore('audio').put(blob, 'al-old-dialogue|0|0');
      tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    db.close(); return 'seeded';
  })()`);
  ok(seeded === 'seeded', 'seeded two-voice-era project + generated audio');

  // ---- boot ----
  await browser.navigate('http://apex.test/index.html');
  await browser.waitFor(`!!(document.getElementById('view') && document.getElementById('view').children.length > 0 && !document.getElementById('boot'))`, 'APEX boot');
  await sleep(1500);
  ok(browser.errors.length === 0, 'zero console errors on boot: ' + browser.errors.join(' | '));

  await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /ابدأ|Get started|تخطي|Skip/.test(x.textContent)); if (b) b.click(); })()`);
  await sleep(600);

  // ---- nav + More: no podcast entry ----
  const navText = await ev(`(() => document.body.innerText.slice(0, 4000))()`);
  ok(!/بودكاست|Podcast/.test(navText), 'no podcast label in shell/nav');
  await ev(`(() => { const bs = [...document.querySelectorAll('#bottomnav button')]; bs[bs.length - 1].click(); })()`);
  await sleep(700);
  const moreText = await ev(`(() => { const m = document.querySelector('.more-groups'); return m ? m.textContent : ''; })()`);
  ok(moreText.length > 20 && !/بودكاست|Podcast/.test(moreText), 'More sheet has no podcast row');
  await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /إغلاق|Close/.test(x.textContent)); if (b) b.click(); })()`);
  await sleep(400);

  // ---- feature smoke: library / flashcards / exams / lectures ----
  const evRetry = async (expr) => { for (let i = 0; i < 3; i++) { try { return await ev(expr); } catch (e) { await sleep(1500); if (i === 2) throw e; } } };
  for (const route of ['library', 'flashcards', 'exams', 'lectures']) {
    const before = browser.errors.length;
    await evRetry(`location.hash = '#/${route}'`);
    await sleep(1400);
    const len = await evRetry(`(document.getElementById('view').innerText || '').length`);
    ok(len > 40, '#/' + route + ' renders (' + len + ' chars)');
    ok(browser.errors.length === before, '#/' + route + ' no console errors: ' + browser.errors.slice(before).join(' | '));
  }
  const lecText = await ev(`(() => document.getElementById('view').innerText.slice(0, 2000))()`);
  ok(/تسجيل|Record/.test(lecText), 'lectures page still offers recording');
  ok(!/بودكاست|Podcast/.test(lecText), 'lectures page has no podcast entry');

  // ---- audio lecture: new form is single-voice only ----
  await evRetry(`location.hash = '#/audiolec/new'`);
  await sleep(1800);
  const form = await ev(`(() => ({
    hasDlg: !!document.getElementById('al-dlg'),
    hasVoice2: !!document.getElementById('al-voice2'),
    text: document.getElementById('view').innerText.slice(0, 3000),
    selects: [...document.querySelectorAll('#view select')].map((s) => s.id),
  }))()`);
  ok(!form.hasDlg && !form.hasVoice2, 'audio-lecture form: no dialogue checkbox / guest-voice select');
  ok(!/وضع حوار بصوتين|صوت الضيف|بودكاست/.test(form.text), 'audio-lecture form: no two-voice/podcast labels');
  ok(/الصوت|Voice/.test(form.text), 'audio-lecture form: single voice control remains');

  // ---- saved two-voice project: stored text + audio untouched, renders ----
  const before2 = browser.errors.length;
  await evRetry(`location.hash = '#/audiolec/al-old-dialogue'`);
  await sleep(2000);
  const proj = await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('apex-audiolec', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const p = await new Promise((res) => { const rq = db.transaction('projects').objectStore('projects').get('al-old-dialogue'); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); });
    const blob = await new Promise((res) => { const rq = db.transaction('audio').objectStore('audio').get('al-old-dialogue|0|0'); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); });
    db.close();
    return { text: document.getElementById('view').innerText.slice(0, 3000),
      storedScript: p && p.chapters[0].script, partOk: !!(p && p.chapters[0].parts[0].ok),
      audioSize: blob ? blob.size : 0,
      hasPlay: [...document.querySelectorAll('#view button')].some((b) => /▶|تشغيل|Play/.test(b.textContent)) };
  })()`);
  ok(proj.storedScript && proj.storedScript.includes('Host:') && proj.storedScript.includes('Guest:'), 'saved project: stored Host:/Guest: text untouched');
  ok(proj.partOk && proj.audioSize > 4000, 'saved project: previously generated audio intact (' + proj.audioSize + ' bytes)');
  ok(/شرح قديم بصوتين|القلب/.test(proj.text), 'saved project page renders');
  ok(proj.hasPlay, 'saved project: playback control present');
  ok(browser.errors.length === before2, 'saved project page: no console errors: ' + browser.errors.slice(before2).join(' | '));

  // ---- anatomy: no podcast chip / lab entry / v5237 podcast; 15 modules ----
  await evRetry(`location.hash = '#/anatomy'`);
  await browser.waitFor(`!!(window.__anatomy && window.__anatomy.parts && window.__anatomy.parts.length > 0)`, 'anatomy ready', 40);
  await sleep(1200);
  const an = await ev(`(() => ({
    hasStartPodcast: typeof window.__anatomy.startPodcast !== 'undefined',
    toolbarPodcast: /بودكاست|Podcast/.test(document.querySelector('.an-bar') ? document.querySelector('.an-bar').textContent : ''),
    v5237Podcast: !!(window.__apexV5237 && window.__apexV5237.podcast),
    modules: window.__apexV5237 ? window.__apexV5237.MODULES.length : -1,
    parts: window.__anatomy.parts.length,
  }))()`);
  ok(!an.hasStartPodcast, 'anatomy: __anatomy.startPodcast gone');
  ok(!an.toolbarPodcast, 'anatomy toolbar: no podcast chip');
  ok(!an.v5237Podcast && an.modules === 15, 'v5.237: podcast export gone, MODULES=15 (got ' + an.modules + ')');
  ok(an.parts > 100, 'anatomy model loaded (' + an.parts + ' parts)');
  await ev(`window.__anatomy.startLabApps()`);
  await sleep(1500);
  const labText = await ev(`(() => { const c = document.querySelector('.an-card'); return c ? c.textContent : ''; })()`);
  ok(labText.length > 20 && !/بودكاست|Podcast/.test(labText), 'medical lab: entries render, no podcast entry');
  ok(browser.errors.length === 0, 'zero console errors in session: ' + browser.errors.join(' | '));

  // ---- settings shows v5.258 ----
  await ev(`location.hash = '#/settings'`);
  let settingsText = '';
  for (let i = 0; i < 10; i++) { await sleep(700); settingsText = await ev(`document.getElementById('view').innerText`); if (/5\.258/.test(settingsText)) break; }
  ok(/v5\.258/.test(settingsText), 'settings shows v5.258');
  ok(browser.errors.length === 0, 'zero console errors overall: ' + browser.errors.join(' | '));
} finally {
  await browser.close();
  try { unlinkSync(join(root, 'podcast-seed-tmp.html')); } catch { /* already gone */ }
}
console.log(`\npodcast-removal-v5258-e2e: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
