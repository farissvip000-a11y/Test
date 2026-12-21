// APEX v5.154 QA / re-evaluation slice (independent QA, 2026-12-19).
// Real index.html + apex-bridge.js in headless Chromium, served through CDP
// Fetch interception at apex.test (same pattern as design-slice.test.mjs;
// this sandbox blocks localhost navigation). Fresh profile = empty states,
// no personal data, no network calls to real services, no real keys.
// Assertions are NOT weakened to hide failures: a genuine defect fails here
// and is explained in the QA report. Diagnostics (t.diagnostic) record
// observations that have no agreed product spec yet (e.g. offline banner).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

// Generic secret shapes only; matches are counted, values are never printed.
const SECRET_PATTERNS = [
  ['google-api-key', /AIza[0-9A-Za-z_-]{20,}/],
  ['openai-style-key', /\bsk-[0-9A-Za-z_-]{20,}/],
  ['github-token', /\b(ghp|gho|github_pat)_[0-9A-Za-z_]{20,}/],
  ['jwt', /\beyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}/],
  ['bearer', /\bBearer\s+[0-9A-Za-z._-]{20,}/],
  ['private-key', /BEGIN (RSA |EC )?PRIVATE KEY/],
];
const secretHits = (text) => SECRET_PATTERNS.filter(([, re]) => re.test(text)).map(([name]) => name);

async function launchBrowser() {
  const profile = `/tmp/apex-qa-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0; let buf = ''; let SID = null;
  const pending = new Map(); const errors = []; const consoleTexts = [];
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
      if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '').slice(0, 200));
      if (m.method === 'Runtime.consoleAPICalled') {
        const txt = m.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
        consoleTexts.push(txt);
        if (m.params.type === 'error') errors.push(txt.slice(0, 200));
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  const waitFor = async (expression, label, tries = 60) => {
    for (let i = 0; i < tries; i++) {
      if (await evaluate(expression).catch(() => false)) return;
      await sleep(500);
    }
    throw new Error('timeout waiting for ' + label + '; page errors: ' + errors.slice(0, 3).join(' | '));
  };
  return {
    S, evaluate, waitFor, errors, consoleTexts,
    setWidth: (width) => S('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 2, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch { /* already gone */ } },
  };
}

let browser;
const ev = (expr) => browser.evaluate(expr);
const BOOTED = `!!(window.ApexBridge && window.ApexZolai && document.querySelector('.zb-fab') && document.getElementById('view') && document.getElementById('view').children.length > 0)`;

async function boot() {
  await browser.setWidth(390);
  await browser.navigate('http://apex.test/index.html');
  await browser.waitFor(BOOTED, 'APEX boot (bridge+zolai+fab+view)');
  await sleep(600);
}
async function goNav(index, hashPart) {
  await ev(`document.querySelectorAll('#bottomnav button')[${index}].click()`);
  if (hashPart) await browser.waitFor(`location.hash.includes(${JSON.stringify(hashPart)}) && document.getElementById('view').children.length > 0`, 'route ' + hashPart, 20);
  await sleep(700);
}
const overflow = () => ev(`(()=>({innerW:innerWidth,docW:document.documentElement.scrollWidth,bodyW:document.body.scrollWidth}))()`);

before(async () => { browser = await launchBrowser(); await boot(); });
after(async () => { await browser.close(); });

test('source contracts: v5.154 assets present and referenced', () => {
  for (const f of ['index.html', 'apex-bridge.js', 'apex-quality.js', 'apex-design.css', 'service-worker.js', 'manifest.json']) {
    assert.ok(existsSync(join(root, f)) && statSync(join(root, f)).size > 0, f + ' missing/empty');
  }
  const index = readFileSync(join(root, 'index.html'), 'utf8');
  assert.ok(index.includes('apex-bridge.js?v=5.205'), 'index does not reference bridge v5.154');
  assert.ok(index.includes('apex-design.css'), 'index does not reference design css');
  const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
  assert.ok(sw.includes('apex-27-v5.205'), 'service worker cache is not v5.154');
});

test('boot: app renders, bridge+zolai up, no page exceptions', async () => {
  const r = await ev(`(()=>({title:document.title,viewLen:(document.getElementById('view').innerText||'').length,nav:document.querySelectorAll('#bottomnav button').length}))()`);
  assert.ok(r.viewLen > 100, 'home view nearly empty: ' + JSON.stringify(r));
  assert.equal(r.nav, 4); // v5.256: whiteboard removed — 3 main + More
  assert.deepEqual(browser.errors, [], 'page exceptions/console errors: ' + browser.errors.join(' | '));
});

test('five-destination navigation reaches each route; More opens grouped sheet', async (t) => {
  const routes = [[0, '#/home'], [1, '#/library'], [2, '#/flashcards']]; // v5.256: no whiteboard destination
  for (const [i, hash] of routes) {
    await goNav(i, hash);
    const len = await ev(`(document.getElementById('view').innerText||'').length`);
    assert.ok(len > 50, hash + ' rendered only ' + len + ' chars');
  }
  await goNav(3, null);
  const more = await ev(`(()=>{const rows=[...document.querySelectorAll('.more-row')].filter(x=>x.getBoundingClientRect().height>0);
    return {visibleRows:rows.length,totalRows:document.querySelectorAll('.more-row').length,
      groups:[...document.querySelectorAll('.more-group-title')].filter(x=>x.getBoundingClientRect().height>0).length}})()`);
  assert.ok(more.visibleRows >= 14, 'More sheet visible rows: ' + JSON.stringify(more));
  assert.ok(more.groups >= 4, 'More groups: ' + JSON.stringify(more));
  if (more.totalRows > more.visibleRows) t.diagnostic(`More sheet DOM has ${more.totalRows} rows but ${more.visibleRows} visible (duplicated/hidden copy in DOM)`);
  await goNav(0, '#/home');
});

test('no horizontal overflow at 320 / 390 / 430 (home + library)', async () => {
  for (const width of [320, 390, 430]) {
    await browser.setWidth(width);
    for (const [i, hash] of [[0, '#/home'], [1, '#/library']]) {
      await goNav(i, hash);
      const o = await overflow();
      assert.ok(o.docW <= o.innerW + 1 && o.bodyW <= o.innerW + 1,
        `overflow at ${width}px on ${hash}: ` + JSON.stringify(o));
    }
  }
  await browser.setWidth(390);
  await goNav(0, '#/home');
});

test('dark theme: fu.theme=dark survives reload, dark surface, no overflow', async () => {
  await ev(`localStorage.setItem('fu.theme','dark')`);
  await boot();
  const r = await ev(`(()=>{const bg=getComputedStyle(document.body).backgroundColor.match(/\\d+/g).map(Number);
    return {theme:document.documentElement.getAttribute('data-theme'),bg,lum:(0.2126*bg[0]+0.7152*bg[1]+0.0722*bg[2])}})()`);
  assert.equal(r.theme, 'dark', JSON.stringify(r));
  assert.ok(r.lum < 60, 'dark background luminance too high: ' + JSON.stringify(r));
  const o = await overflow();
  assert.ok(o.docW <= o.innerW + 1, 'dark overflow: ' + JSON.stringify(o));
  await ev(`localStorage.removeItem('fu.theme')`);
  await boot();
  assert.notEqual(await ev(`document.documentElement.getAttribute('data-theme')`), 'dark', 'theme did not reset');
});

test('zoom ~200%: page scale factor 2 and root font 200% keep layout usable', async (t) => {
  // Approximation, documented: CDP Emulation.setPageScaleFactor mimics pinch
  // zoom (visual viewport), NOT Android font-scale/display-size settings.
  // Root font-size 200% approximates large-text reflow. Real-device text
  // scaling still needs a physical phone check.
  await browser.S('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await sleep(600);
  const z = await ev(`(()=>({scale:window.visualViewport?visualViewport.scale:null,innerW:innerWidth,docW:document.documentElement.scrollWidth}))()`);
  t.diagnostic('pageScaleFactor=2 -> ' + JSON.stringify(z));
  assert.ok(z.scale >= 1.9, 'visual scale did not reach ~2: ' + JSON.stringify(z));
  assert.ok(z.docW <= z.innerW + 1, 'layout overflow under zoom: ' + JSON.stringify(z));
  await browser.S('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
  await sleep(400);
  const f = await ev(`(async()=>{const de=document.documentElement;const prev=de.style.fontSize;
    de.style.fontSize='32px';await new Promise(r=>setTimeout(r,600));
    const out={innerW:innerWidth,docW:document.documentElement.scrollWidth,navH:Math.round(document.querySelector('#bottomnav button').getBoundingClientRect().height)};
    de.style.fontSize=prev;await new Promise(r=>setTimeout(r,400));return out})()`);
  t.diagnostic('root font 200% (32px) -> ' + JSON.stringify(f));
  assert.ok(f.docW <= f.innerW + 1, 'horizontal overflow at 200% root font: ' + JSON.stringify(f));
});

test('touch targets: nav + FAB >= 48px; visible view targets >= 24px (WCAG 2.5.8 AA floor)', async () => {
  const primary = await ev(`(()=>({nav:[...document.querySelectorAll('#bottomnav button')].map(b=>Math.round(b.getBoundingClientRect().height)),
    fab:Math.round(document.querySelector('.zb-fab').getBoundingClientRect().height)}))()`);
  assert.ok(primary.nav.every((h) => h >= 48), 'nav heights: ' + JSON.stringify(primary));
  assert.ok(primary.fab >= 48, 'FAB height: ' + primary.fab);
  const small = [];
  for (const [i, hash] of [[0, '#/home'], [1, '#/library'], [2, '#/flashcards']]) {
    await goNav(i, hash);
    const found = await ev(`[...document.querySelectorAll('#view button,#view a[href],#view input,#view select,#view [role=button]')]
      .filter(x=>{const r=x.getBoundingClientRect();const cs=getComputedStyle(x);
        return r.width>0&&r.height>0&&r.height<24&&cs.display!=='none'&&cs.visibility!=='hidden'})
      .map(x=>({label:(x.textContent||x.getAttribute('aria-label')||x.tagName).trim().slice(0,30),
        h:Math.round(x.getBoundingClientRect().height),w:Math.round(x.getBoundingClientRect().width)}))`);
    for (const s of found) small.push({ route: hash, ...s });
  }
  assert.deepEqual(small, [], 'visible targets under 24px height: ' + JSON.stringify(small));
  await goNav(0, '#/home');
});

test('last content is not covered by bottom nav / FAB after scrolling to end', async (t) => {
  let checked = 0;
  for (const [i, hash] of [[1, '#/library'], [0, '#/home'], [2, '#/flashcards']]) { // v5.256: wblesson replaced by library
    await goNav(i, hash);
    const r = await ev(`(async()=>{const scrollers=[document.documentElement,document.body];
      let n=document.getElementById('view');while(n){scrollers.push(n);n=n.parentElement}
      for(const s of scrollers){try{s.scrollTop=s.scrollHeight}catch(e){}}
      window.scrollTo(0,document.documentElement.scrollHeight);
      await new Promise(res=>setTimeout(res,600));
      for(const s of scrollers){try{s.scrollTop=s.scrollHeight}catch(e){}}
      await new Promise(res=>setTimeout(res,300));
      const nav=document.getElementById('bottomnav').getBoundingClientRect();
      const fab=document.querySelector('.zb-fab').getBoundingClientRect();
      const els=[...document.querySelectorAll('#view *')].filter(e=>{const b=e.getBoundingClientRect();
        return b.height>0&&b.width>0&&e.children.length===0&&(e.textContent||'').trim()});
      const last=els[els.length-1];const lr=last?last.getBoundingClientRect():null;
      const underFab=lr?!(lr.bottom<=fab.top||lr.top>=fab.bottom||lr.right<=fab.left||lr.left>=fab.right):false;
      return {scrollable:document.documentElement.scrollHeight>innerHeight+4,navTop:Math.round(nav.top),
        fabTop:Math.round(fab.top),lastBottom:lr?Math.round(lr.bottom):null,
        lastText:last?last.textContent.trim().slice(0,40):null,underFab}})()`);
    t.diagnostic(hash + ' occlusion -> ' + JSON.stringify(r));
    assert.ok(r.lastBottom !== null, hash + ' has no text content');
    assert.ok(r.lastBottom <= r.navTop + 2, `last content under nav on ${hash}: ` + JSON.stringify(r));
    assert.equal(r.underFab, false, `last content under FAB on ${hash}: ` + JSON.stringify(r));
    checked++;
  }
  assert.equal(checked, 3);
  await goNav(0, '#/home');
});

test('empty states (fresh profile): library + flashcards explain themselves, offer an action', async () => {
  for (const [i, hash] of [[1, '#/library'], [2, '#/flashcards']]) {
    await goNav(i, hash);
    const r = await ev(`(()=>({len:(document.getElementById('view').innerText||'').length,
      actions:[...document.querySelectorAll('#view button,#view a[href]')].filter(x=>x.getBoundingClientRect().height>0).length}))()`);
    assert.ok(r.len > 50 && r.actions >= 1, hash + ' empty state weak: ' + JSON.stringify(r));
  }
  await goNav(0, '#/home');
});

test('error state: unknown route falls back without blank screen or crash', async (t) => {
  const beforeErrors = browser.errors.length;
  await ev(`location.hash='#/definitely-not-a-route-qa'`);
  await sleep(1000);
  const r = await ev(`(()=>({hash:location.hash,len:(document.getElementById('view').innerText||'').length,
    nav:document.querySelectorAll('#bottomnav button').length,
    explicitError:/غير موجود|not found|404|خطأ/i.test(document.getElementById('view').innerText||'')}))()`);
  t.diagnostic('unknown route -> ' + JSON.stringify(r) + ' (explicit error UI present: ' + r.explicitError + ')');
  assert.ok(r.len > 50 && r.nav === 4, 'unknown route broke the shell (v5.256: 3 main + More): ' + JSON.stringify(r));
  assert.equal(browser.errors.length, beforeErrors, 'unknown route threw: ' + browser.errors.slice(beforeErrors).join(' | '));
  await goNav(0, '#/home');
});

test('offline: app stays navigable with network emulated offline', async (t) => {
  await browser.S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await ev(`window.dispatchEvent(new Event('offline'))`);
  await sleep(800);
  const indicator = await ev(`/غير متصل|أوفلاين|لا يوجد اتصال|offline/i.test(document.body.innerText||'')`);
  t.diagnostic('visible offline indicator on home: ' + indicator);
  await goNav(1, '#/library');
  const len = await ev(`(document.getElementById('view').innerText||'').length`);
  assert.ok(len > 50, 'library did not render offline, len=' + len);
  await browser.S('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await ev(`window.dispatchEvent(new Event('online'))`);
  await goNav(0, '#/home');
});

test('no secret-shaped strings in visible DOM, attributes, storage keys, or console', async () => {
  const domText = await ev(`(()=>{const parts=[document.body.innerText||''];
    for(const el of document.querySelectorAll('body *:not(script):not(style)'))
      for(const a of el.attributes||[]) parts.push(a.value);
    parts.push(Object.keys(localStorage).join(' '));
    return parts.join('\\n')})()`);
  assert.deepEqual(secretHits(domText), [], 'secret-shaped pattern in DOM (names only)');
  assert.deepEqual(secretHits(browser.consoleTexts.join('\n')), [], 'secret-shaped pattern in console (names only)');
  assert.deepEqual(browser.errors, [], 'page errors accumulated: ' + browser.errors.join(' | '));
});
