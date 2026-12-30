/* P0 cycle 6 phone simulation (390x844 headless Chromium/SwiftShader,
   CDP Fetch on apex.test, same harness as hbd-arabic-guide).
   Headless only: not Fariss's Infinix, not live Pages. */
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

/* P0 cycle 6 phone simulation (390x844 headless Chromium): search
   suggestions while typing + exact movement contract end to end.
   Headless only — NOT Fariss's device, NOT live Pages. */
import { writeFileSync } from 'node:fs';
const failures = []; const check = (c, m) => { if (!c) failures.push(m); return !!c; };
const browser = await launchBrowser(); const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 90000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(350); } throw new Error('timeout ' + label + ' ' + browser.events.errors.slice(0, 3).join(' | ')); }
const typeSearch = async (q) => {
  await ev(`(()=>{const i=document.querySelector('.an-top input[type=search]');i.focus();i.value=${JSON.stringify('')};i.dispatchEvent(new Event('input',{bubbles:true}));i.value=${JSON.stringify('Q')};i.dispatchEvent(new Event('input',{bubbles:true}));})()`.replace('"Q"', JSON.stringify(q)));
  await sleep(900);
  return ev(`(()=>{const b=document.getElementById('an-identity-suggest');if(!b)return {box:false};
    const rows=[...b.querySelectorAll('.an-suggest-row')];
    return {box:true,hidden:b.hidden,rows:rows.length,
      first:rows[0]?.dataset.entityId||null,
      ids:rows.map(r=>r.dataset.entityId),
      rect:(()=>{const r=b.getBoundingClientRect();return {l:r.left,t:r.top,w:r.width,h:r.height};})(),
      text:rows.slice(0,3).map(r=>r.textContent.trim().slice(0,90))};})()`);
};
try {
  await browser.setViewport(390, 844); await browser.navigate('http://apex.test/index.html');
  await waitFor('boot', `document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
  for (let i = 0; i < 6; i++) { const acted = await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`); if (!acted) break; await sleep(700); }
  await ev(`(async()=>{[...document.querySelectorAll('#bottomnav button')].pop().click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll('.more-row')].find(e=>/تشريح/.test(e.textContent))?.click();})()`);
  await waitFor('anatomy', `!!(document.querySelector('canvas.gl')&&document.querySelector('.an-top input[type=search]')&&window.__anatomy?.parts?.length>50)`);
  await sleep(2500);

  let s = await typeSearch('pectoralis major');
  console.log('search pectoralis major', JSON.stringify(s));
  check(s.box && !s.hidden && s.rows > 0 && s.first === 'muscle:pectoralis-major',
    'pectoralis major suggestions visible, identity first');
  check(s.rect.l >= 0 && s.rect.l + s.rect.w <= 391 && s.rect.t > 0, 'suggestion box inside phone viewport');
  const shot = await browser.S('Page.captureScreenshot', { format: 'png' });
  writeFileSync('/tmp/shot-cycle6-search.png', Buffer.from(shot.result.data, 'base64'));

  s = await typeSearch('Pec');
  console.log('search Pec', JSON.stringify(s));
  check(s.rows > 0 && s.first === 'muscle:pectoralis-major', 'Pec suggestions visible');

  s = await typeSearch('عضلة صدرية');
  console.log('search ar', JSON.stringify(s));
  check(s.rows > 0 && s.ids.includes('muscle:pectoralis-major'), 'Arabic query finds pectoralis major');

  s = await typeSearch('Biceps');
  check(s.rows > 0 && s.first === 'muscle:biceps-brachii', 'Biceps suggestions');

  /* exact movement: identity -> part -> movementId hug */
  s = await typeSearch('pectoralis major');
  await ev(`document.querySelector('#an-identity-suggest .an-suggest-row[data-entity-id="muscle:pectoralis-major"]').click()`);
  await waitFor('ask part', `!!document.querySelector('[data-hbd-part="Lower pectoralis major"]')`, 30000);
  console.log('ask part ok');
  await ev(`document.querySelector('[data-hbd-part="Lower pectoralis major"]').click()`);
  await waitFor('ask movement', `!!document.querySelector('[data-movement-id="hug"]')`, 30000);
  const ask = await ev(`(()=>{const b=document.querySelector('[data-movement-id="hug"]');
    return {entity:b.dataset.entityId,movement:b.dataset.movementId,
      question:document.querySelector('.hbd-choose').textContent.includes('عايز ياتو حركة؟')};})()`);
  console.log('ask movement', JSON.stringify(ask));
  check(ask.question && ask.movement === 'hug', 'asks which movement, hug carries movementId');
  await ev(`document.querySelector('[data-movement-id="hug"]').click()`);
  await waitFor('hug played verified',
    `document.getElementById('apex-hbd-panel')?.dataset.hbdPlayedMovementId==='hug'`, 150000);
  const played = await ev(`(()=>{const p=document.getElementById('apex-hbd-panel');
    const f=document.getElementById('apex-hbd-frame');
    const cur=f?.contentDocument?.querySelector('.pick-move h1')?.textContent?.trim()||null;
    const play=f?.contentDocument?.querySelector('button.play')?.getAttribute('aria-label')||null;
    return {played:p.dataset.hbdPlayedMovementId,stage:p.dataset.hbdPlayStage,
      sheet:!!document.querySelector('.hbd-choose'),current:cur,playLabel:play};})()`);
  console.log('played', JSON.stringify(played));
  check(played.played === 'hug' && played.current === 'Bring the arm across' && !played.sheet,
    'chosen movement is the current movement in core');
  check(browser.events.errors.length === 0, 'console errors: ' + browser.events.errors.slice(0, 3).join(' | '));
} catch (e) {
  failures.push(String(e && e.message || e));
  const diag = await ev(`(()=>{const p=document.getElementById('apex-hbd-panel');
    return {stage:p?.dataset.hbdPlayStage||null,played:p?.dataset.hbdPlayedMovementId||null,
      sheet:document.querySelector('.hbd-choose')?.textContent?.slice(0,300)||null};})()`).catch(() => null);
  console.log('diag', JSON.stringify(diag));
}
await browser.close();
console.log(failures.length ? 'FAIL ' + JSON.stringify(failures) : 'PASS p0-cycle6-phone');
process.exit(failures.length ? 1 : 0);
