// APEX Sameh Doss audio 1-14 background player phone test (390x844).
// Fariss: «الصوت عايز يشتغل في الخلفية» + «قصدي صوت يكون شغال واطلع افتح ملف تاني»
// Real local HTTP server (range-aware) + real opus file + real SW/Cache Storage.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.opus': 'audio/ogg', '.wasm': 'application/wasm', '.pdf': 'application/pdf', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '.md': 'text/markdown', '.jpg': 'image/jpeg' };
let opusHits = 0; let blockOpus = false;
const base = 'https://apex.test';
const profile = `/tmp/apex-sameh-${process.pid}-${Date.now()}`;
mkdirSync(profile, { recursive: true });
const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
  '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
  '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
  '--autoplay-policy=no-user-gesture-required',
  '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
  '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
let id = 0, buf = '', SID = null;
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
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Fetch.requestPaused') {
      const { requestId, request } = m.params;
      try {
        const u = new URL(request.url);
        if (/pages\.dev|workers\.dev/.test(u.hostname)) {
          S('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }], body: Buffer.from('{"messages":[],"muse_online":false}').toString('base64') });
          continue;
        }
        const pathname = decodeURIComponent(u.pathname);
        const isOpus = pathname.endsWith('/audio/sameh-doss-1-14.opus');
        if (isOpus) { opusHits++; if (blockOpus) { S('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' }); continue; } }
        const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\/\\])+/, ''));
        if (!existsSync(file) || !statSync(file).isFile()) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
        const buf = readFileSync(file);
        const type = MIME[extname(file)] || 'application/octet-stream';
        const rangeH = request.headers && (request.headers.Range || request.headers.range);
        const range = rangeH && /bytes=(\d*)-(\d*)/.exec(rangeH);
        if (range) {
          let st = range[1] ? +range[1] : 0; let en = range[2] ? +range[2] : buf.length - 1;
          if (!range[1] && range[2]) { st = Math.max(0, buf.length - +range[2]); en = buf.length - 1; }
          en = Math.min(en, buf.length - 1);
          S('Fetch.fulfillRequest', { requestId, responseCode: 206, responseHeaders: [
            { name: 'Content-Type', value: type }, { name: 'Accept-Ranges', value: 'bytes' },
            { name: 'Content-Range', value: `bytes ${st}-${en}/${buf.length}` },
            { name: 'Content-Length', value: String(en - st + 1) }, { name: 'Cache-Control', value: 'no-store' }],
            body: buf.subarray(st, en + 1).toString('base64') });
          continue;
        }
        S('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [
          { name: 'Content-Type', value: type }, { name: 'Accept-Ranges', value: 'bytes' },
          { name: 'Content-Length', value: String(buf.length) }, { name: 'Cache-Control', value: 'no-store' }],
          body: buf.toString('base64') });
      } catch (e) { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
    }
  }
});
await sleep(700);
const targets = await send('Target.getTargets');
const page = targets.result.targetInfos.find((x) => x.type === 'page');
SID = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
await S('Page.enable'); await S('Runtime.enable'); await S('Network.enable'); await S('DOM.enable');
await S('Fetch.enable', { patterns: [{ urlPattern: 'https://apex.test/*' }, { urlPattern: 'https://apex-relay.pages.dev/*' }, { urlPattern: 'https://*.workers.dev/*' }] });
await S('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
const ev = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
  return r.result?.result?.value;
};
const failures = []; const check = (c, m) => { if (!c) failures.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); return !!c; };
async function waitFor(label, expr, timeout = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(350); }
  throw new Error('timeout ' + label);
}
try {
  await S('Page.navigate', { url: base + '/index.html#/home' });
  await waitFor('entry card', `!!document.querySelector('.sah-entry')`);
  await sleep(1500);
  const entry = await ev(`(()=>{const e=document.querySelector('.sah-entry');return {text:e.textContent.replace(/\\s+/g,' ').trim(),mini:document.body.classList.contains('sah-mini-on'),audioInView:!!document.querySelector('#view audio'),audioInMini:!!document.querySelector('#sah-mini audio')};})()`);
  console.log('entry', JSON.stringify(entry), 'opusHits', opusHits);
  check(entry.text.includes('سامح دوز') && entry.text.includes('24:37') && entry.text.includes('5.99MB'), 'entry card clear with duration+size');
  check(!entry.mini && entry.audioInMini && !entry.audioInView, 'audio element lives in mini bar outside #view, mini hidden before play');
  check(opusHits === 0, 'zero audio download before any press (data guard)');

  await ev(`document.querySelector('.sah-entry').click()`);
  await waitFor('full open', `document.getElementById('sah-full').classList.contains('open')`);
  const full = await ev(`(()=>{const f=document.getElementById('sah-full');return {dl:f.querySelector('[data-sah=download]').textContent,ch:[...f.querySelectorAll('[data-ch]')].map(b=>b.textContent.replace(/\\s+/g,' ').trim()),rates:[...f.querySelectorAll('[data-rate]')].map(b=>b.textContent),note:f.textContent.includes('لا يضمن الخلفية الكاملة')};})()`);
  console.log('full', JSON.stringify(full), 'opusHits', opusHits);
  check(full.dl.includes('5.99MB') && full.ch.length === 5 && full.rates.join(',') === '0.75×,1×,1.25×,1.5×,2×' && full.note, 'full player: download size, 5 chapters, 5 speeds, honest background note');
  check(opusHits === 0, 'opening player downloads nothing');

  // download on press only
  await ev(`document.querySelector('[data-sah=download]').click()`);
  await waitFor('downloaded', `window.ApexSamehAudio.state().downloaded`, 60000);
  const dl = await ev(`(async()=>{const c=await caches.open('apex-sameh-audio-v1');const hit=await c.match('audio/sameh-doss-1-14.opus');const b=hit?await hit.blob():null;return {size:b?b.size:0,btn:document.querySelector('[data-sah=download]').textContent};})()`);
  console.log('download', JSON.stringify(dl), 'opusHits', opusHits);
  check(dl.size === 5990916 && dl.btn.includes('دون اتصال'), 'download press cached exact 5,990,916 bytes');

  // play + chapter jump + speed
  await ev(`document.querySelector('[data-sah=play]').click()`);
  await waitFor('playing', `!window.ApexSamehAudio.audio.paused && window.ApexSamehAudio.audio.currentTime>0.2`, 30000);
  await ev(`document.querySelector('[data-ch="640"]').click()`);
  await waitFor('chapter seek', `window.ApexSamehAudio.audio.currentTime>638 && window.ApexSamehAudio.audio.currentTime<650`, 30000);
  await ev(`document.querySelector('[data-rate="1.5"]').click()`);
  await sleep(400);
  const st1 = await ev(`window.ApexSamehAudio.state()`);
  console.log('playing chapter', JSON.stringify(st1));
  check(!st1.paused && st1.rate === 1.5 && st1.currentTime > 638, 'play + chapter jump ص7-9 + speed 1.5');
  const ms = await ev(`(()=>({meta:navigator.mediaSession&&navigator.mediaSession.metadata?navigator.mediaSession.metadata.title:null,state:navigator.mediaSession?navigator.mediaSession.playbackState:null}))()`);
  console.log('mediaSession', JSON.stringify(ms));
  check(!!ms.meta && ms.meta.includes('سامح') && ms.state === 'playing', 'MediaSession metadata + playing state');

  // back -> mini in-flow, no cover
  await ev(`document.querySelector('[data-sah=back]').click()`);
  await sleep(600);
  const mini = await ev(`(()=>{const m=document.getElementById('sah-mini'),main=document.getElementById('main'),nav=document.getElementById('bottomnav');const r=m.getBoundingClientRect(),a=main.getBoundingClientRect(),n=nav.getBoundingClientRect();return {on:document.body.classList.contains('sah-mini-on'),h:Math.round(r.height),mainBottom:Math.round(a.bottom),miniTop:Math.round(r.top),miniBottom:Math.round(r.bottom),navTop:Math.round(n.top),paused:window.ApexSamehAudio.audio.paused,t:window.ApexSamehAudio.audio.currentTime,sub:m.querySelector('[data-sah=mini-sub]').textContent};})()`);
  console.log('mini', JSON.stringify(mini));
  check(mini.on && !mini.paused && mini.h >= 48 && mini.h <= 72, 'mini bar visible while playing');
  check(Math.abs(mini.mainBottom - mini.miniTop) <= 2 && Math.abs(mini.miniBottom - mini.navTop) <= 2, 'mini is in-flow row: main/mini/bottomnav stack with no overlap');

  // navigate inside APEX: library then flashcards — audio must continue
  const tBefore = mini.t;
  await ev(`location.hash='#/library'`);
  await sleep(2500);
  const lib = await ev(`(()=>({paused:window.ApexSamehAudio.audio.paused,t:window.ApexSamehAudio.audio.currentTime,mini:document.body.classList.contains('sah-mini-on'),entry:!!document.querySelector('.sah-entry'),hash:location.hash}))()`);
  console.log('library nav', JSON.stringify(lib));
  check(!lib.paused && lib.t > tBefore && lib.mini, 'audio continues after navigating to library, mini still shown');
  await ev(`location.hash='#/flashcards'`);
  await sleep(2500);
  const fc = await ev(`(()=>({paused:window.ApexSamehAudio.audio.paused,t:window.ApexSamehAudio.audio.currentTime,mini:document.body.classList.contains('sah-mini-on')}))()`);
  console.log('flashcards nav', JSON.stringify(fc));
  check(!fc.paused && fc.t > lib.t && fc.mini, 'audio continues after navigating to flashcards');

  // reader surfaces (PDF/PPT shells in #view): mini must not cover them
  for (const kind of ['pdf-viewer', 'ppt-viewer']) {
    const r = await ev(`(()=>{const v=document.getElementById('view');v.innerHTML='<div class="${kind}" style="height:400px;background:#fff">شيت</div>';const m=document.getElementById('sah-mini').getBoundingClientRect();const main=document.getElementById('main').getBoundingClientRect();return {paused:window.ApexSamehAudio.audio.paused,mini:document.body.classList.contains('sah-mini-on'),gap:Math.round(m.top-main.bottom)};})()`);
    console.log(kind, JSON.stringify(r));
    check(!r.paused && r.mini && Math.abs(r.gap) <= 2, `audio continues + mini in-flow with ${kind} open`);
    await sleep(800);
  }

  // pause via mini, position saved; reload -> resume position + rate restored
  await ev(`document.querySelector('[data-sah=mini-play]').click()`);
  await sleep(600);
  const saved = await ev(`(()=>({pos:localStorage.getItem('apex.sameh114.pos'),rate:localStorage.getItem('apex.sameh114.rate'),paused:window.ApexSamehAudio.audio.paused,t:window.ApexSamehAudio.audio.currentTime}))()`);
  console.log('saved', JSON.stringify(saved));
  check(saved.paused && Math.abs(+saved.pos - saved.t) <= 2 && saved.rate === '1.5', 'mini pause saves position + rate');

  await waitFor('sw controller', `!!(navigator.serviceWorker&&navigator.serviceWorker.controller)`, 60000).catch(() => null);
  // offline reload: shell from SW, audio from press-downloaded cache
  await ev(`location.hash='#/home'`); await sleep(1500);
  blockOpus = true; // audio network cut: playback must come from press-downloaded cache
  await S('Page.reload', { ignoreCache: false });
  await waitFor('entry after offline reload', `!!document.querySelector('.sah-entry')`, 60000);
  const resumeEntry = await ev(`document.querySelector('.sah-entry').textContent.replace(/\\s+/g,' ').trim()`);
  console.log('offline entry', resumeEntry);
  check(/يكمل من 1[01]:/.test(resumeEntry), 'resume point shown on entry after reload');
  await ev(`document.querySelector('.sah-entry').click()`);
  await waitFor('full open offline', `document.getElementById('sah-full').classList.contains('open')`);
  await ev(`document.querySelector('[data-sah=play]').click()`);
  await waitFor('offline playing at saved pos', `!window.ApexSamehAudio.audio.paused && window.ApexSamehAudio.audio.currentTime>630`, 30000);
  const off = await ev(`window.ApexSamehAudio.state()`);
  console.log('offline state', JSON.stringify(off));
  check(!off.paused && off.rate === 1.5 && off.downloaded, 'offline playback from downloaded cache, rate restored');
  const shot = await S('Page.captureScreenshot', { format: 'png' });
  writeFileSync('/tmp/sameh-audio-390x844.png', Buffer.from(shot.result.data, 'base64'));
  blockOpus = false;
  const sahErrors = errors.filter((e) => /sah|sameh/i.test(e));
  console.log('console errors total', errors.length, JSON.stringify(errors.slice(0, 5)));
  check(sahErrors.length === 0, 'zero console errors from sameh player');
  check(errors.length === 0, 'zero console errors overall: ' + errors.slice(0, 3).join(' | '));
} catch (e) { failures.push(String(e && e.message || e)); console.log('ERROR', e); }
try { chrome.kill('SIGKILL'); } catch {}
console.log(failures.length ? 'FAIL ' + JSON.stringify(failures) : 'PASS sameh-audio-background');
process.exit(failures.length ? 1 : 0);
