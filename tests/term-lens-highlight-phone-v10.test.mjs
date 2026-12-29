// Fariss 2026-12-29: highlight in players -> translation, OFFLINE.
// Phone 390x844 literal: select English term in PDF textLayer, PPT slide,
// text doc-body; bar (عدسة/تشريح) appears, lens card shows Arabic
// translation + explanation + anatomy button. After first load every
// network request is failed+counted: highlight/translation must need 0.
// Root defects guarded: reader text was user-select:none everywhere
// (highlight impossible) and .doc-body missing from selection contexts.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' ' + x : '')); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
let offline = false, offlineRequests = [];
async function launchBrowser() {
  const profile = `/tmp/apex-lens-${process.pid}-${Date.now()}`; mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', ['--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0, buf = '', SID = null; const pending = new Map(), errors = [];
  const send = (method, params = {}, sessionId) => new Promise((res) => { const i = ++id; pending.set(i, res);
    const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId; chrome.stdio[3].write(JSON.stringify(msg) + '\0'); });
  const S = (m, p) => send(m, p, SID);
  chrome.stdio[4].on('data', (d) => { buf += d.toString(); let i;
    while ((i = buf.indexOf('\0')) >= 0) { const raw = buf.slice(0, i); buf = buf.slice(i + 1); if (!raw.trim()) continue;
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; }
      if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || ''));
      if (m.method === 'Fetch.requestPaused') { const { requestId, request } = m.params;
        if (offline) { offlineRequests.push(request.url); S('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' }); continue; }
        try { const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\/\\])+/, ''));
          if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
          S('Fetch.fulfillRequest', { requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }, { name: 'Cache-Control', value: 'no-store' }],
            body: readFileSync(file).toString('base64') });
        } catch { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); } } } });
  await sleep(700);
  const targets = await send('Target.getTargets');
  SID = (await send('Target.attachToTarget', { targetId: targets.result.targetInfos.find((x) => x.type === 'page').targetId, flatten: true })).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  const evaluate = async (expression) => { const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || ''));
    return r.result?.result?.value; };
  return { S, evaluate, errors,
    setViewport: (w, h) => S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}
const browser = await launchBrowser(); const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 90000) { const t0 = Date.now();
  while (Date.now() - t0 < timeout) { if (await ev(expr).catch(() => false)) return; await sleep(350); }
  throw new Error('timeout: ' + label + ' ' + browser.errors.slice(0, 3).join(' | ')); }
try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/index.html');
  await waitFor('boot+lens', `document.querySelectorAll('#bottomnav button').length>=5 && !!window.ApexTermLens`);
  // first explicit lens use loads dictionary packs (precached in prod)
  await ev(`window.ApexTermLens.ensureData()`);
  await sleep(500);
  ok('dictionary packs loaded', await ev(`window.ApexTermLens.dictSize > 100 || !!window.ApexTermLens.lookup('myocarditis')`));
  // OFFLINE from here: every request fails and is counted
  offline = true; offlineRequests = [];
  await browser.S('Network.enable').catch(() => {});
  await browser.S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }).catch(() => {});

  const contexts = [
    ['PDF', 'humerus', /عضد/, `<div class="pdf-viewer"><div class="pdf-page" style="position:relative;height:300px"><div class="textLayer"><span style="position:absolute;left:20px;top:60px;font-size:20px;color:#000">The humerus bone</span></div></div></div>`],
    ['PPT', 'myocarditis', /التهاب عضلة القلب/, `<div class="ppt-viewer"><div class="ppt-stage"><div class="ppt-slide" style="position:relative;width:340px;height:200px"><div style="position:absolute;left:20px;top:60px;font-size:20px">Acute myocarditis case</div></div></div></div>`],
    ['TXT', 'osteoporosis', /هشاشة العظام/, `<div class="card selectable reader-card"><div class="doc-body" style="font-size:20px;padding:20px">Severe osteoporosis risk</div></div>`],
  ];
  for (const [name, term, arRe, html] of contexts) {
    const r = await ev(`(async () => {
      document.querySelector('.atl-card')?.remove(); document.querySelector('.atl-bar')?.remove();
      const view = document.getElementById('view'); view.innerHTML = ${JSON.stringify(html)};
      const span = [...view.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent.includes(${JSON.stringify(term)}));
      const selStyle = getComputedStyle(span).userSelect;
      const node = span.firstChild, i = node.textContent.indexOf(${JSON.stringify(term)});
      const range = document.createRange(); range.setStart(node, i); range.setEnd(node, i + ${term.length});
      const s = getSelection(); s.removeAllRanges(); s.addRange(range);
      await new Promise(r => setTimeout(r, 800));
      const bar = document.querySelector('.atl-bar');
      const barText = bar ? bar.textContent : '';
      let cardText = '', anatomyBtn = false;
      if (bar) {
        bar.querySelector('[data-act="lens"]').click();
        await new Promise(r => setTimeout(r, 900));
        const card = document.querySelector('.atl-card');
        cardText = card ? card.textContent : '';
        anatomyBtn = !!(card && card.querySelector('[data-act="anatomy"]'));
      }
      return { selStyle, barText, cardText, anatomyBtn, online: navigator.onLine, dbg: {sel:String(getSelection()), rect:(()=>{const r=getSelection().rangeCount?getSelection().getRangeAt(0).getBoundingClientRect():null;return r?[r.left,r.top,r.width,r.height]:null})(), closest: span.closest('.pdf-viewer, .ppt-viewer, .textLayer, .ppt-slide, article, .atl-allow')?.className||null, viewKids: document.getElementById('view').children.length} };
    })()`);
    ok(`${name} offline: text selectable`, r.selStyle === 'text', r.selStyle);
    ok(`${name} offline: bar عدسة+تشريح`, r.barText.includes('عدسة المصطلح') && r.barText.includes('تشريح'), r.barText.slice(0, 50)+' '+JSON.stringify(r.dbg));
    ok(`${name} offline: Arabic translation+explanation`, arRe.test(r.cardText) && r.cardText.length > 40, r.cardText.slice(0, 80));
    ok(`${name} offline: anatomy button`, r.anatomyBtn);
  }
  const lensNet = offlineRequests.filter((u) => /terms|generativelanguage|relay/.test(u));
  ok('offline: zero dictionary/AI network requests', lensNet.length === 0, lensNet.join(','));
  console.log('offline requests total (app background):', offlineRequests.length, offlineRequests.slice(0, 5).join(' | '));
} finally { await browser.close(); }
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
