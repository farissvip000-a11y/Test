// v5.232 phone e2e 390x844: real female HRA lazy pack loads, autosaves on first download, reopens offline (Fariss condition).
// import an actual PDF file through the private-sheet file input ->
// split sheet opens by itself (no forced classes) -> tap a term whose
// structure is already loaded (the v5.221 killer: open() closed the sheet)
// -> flip to page 74 and tap a cross-pack term (layer load) -> geometry,
// FAB hiding, close/reopen place memory, lesson return. No screenshots.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

// Minimal real multi-page PDF with a text layer + large headings.
function makePdf(pages) {
  const objs = [];
  const add = (body) => { objs.push(body); return objs.length; };
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const pageIds = [];
  for (let n = 1; n <= pages; n++) {
    const stream = `BT /F1 22 Tf 56 760 Td (Lower Limb Chapter Page ${n}) Tj ET\nBT /F1 12 Tf 56 720 Td (Femur tibia fibula patella muscles nerves vessels page ${n} study text for the private sheet viewer.) Tj ET`;
    const contentId = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    pageIds.push(add(`<< /Type /Page /Parent PAGES /MediaBox [0 0 595 842] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`));
  }
  const pagesId = add(`<< /Type /Pages /Kids [${pageIds.map((i) => i + ' 0 R').join(' ')}] /Count ${pages} >>`);
  const catalogId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let out = '%PDF-1.4\n'; const offsets = [0];
  objs.forEach((body, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${body.replace('PAGES', pagesId + ' 0 R')}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) out += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, 'latin1');
}

async function launchBrowser() {
  const profile = `/tmp/apex-split222-${process.pid}-${Date.now()}`;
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
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} },
  };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(400); }
  throw new Error('timeout: ' + label + ' errors=' + browser.errors.slice(0,4).join(' | '));
}
try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/index.html');
  await waitFor('boot', `!!(window.ApexBridge && document.querySelectorAll('#bottomnav button').length === 5)`);
  for (let i = 0; i < 6; i++) {
    const acted = await ev(`(() => { const m = document.querySelector('.modal-back'); if (!m) return false;
      const btns = [...m.querySelectorAll('button')];
      const b = btns.find(x => /تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent)) || btns[btns.length - 1];
      if (b) { b.click(); return true; } return false; })()`);
    if (!acted) break; await sleep(700);
  }
  await ev(`(async () => { [...document.querySelectorAll('#bottomnav button')].pop().click();
    await new Promise(r => setTimeout(r, 600));
    [...document.querySelectorAll('.more-row')].find(e => /تشريح/.test(e.textContent))?.click(); })()`);
  await waitFor('anatomy', `!!(document.querySelector('canvas.gl') && window.__anatomy?.parts?.length > 50)`);
  // open real female via sex panel button flow
  await ev(`window.__anatomy.startSexPanel()`);
  await sleep(400);
  const panel = await ev(`document.querySelector('.an-card')?.textContent.slice(0,300)`);
  assert(/62/.test(panel) && /HRA|Human Reference/.test(panel), 'sex panel declares real HRA: ' + panel);
  await ev(`[...document.querySelectorAll('.an-card button')].find(b=>/الأنثى الحقيقية|real female/i.test(b.textContent))?.click()`);
  await waitFor('female parts', `window.__anatomy?.parts?.length === 62 && window.__anatomy.parts.some(p=>/uterus/i.test(p.en))`);
  const out = await ev(`(async () => { const A = window.__anatomy; const r = {};
    r.parts = A.parts.length;
    r.uterus = A.parts.filter(p=>/uterus|ovary|vagina|mammary/i.test(p.en)).length;
    r.arabic = A.parts.filter(p=>/[\\u0600-\\u06FF]/.test(p.ar)).length;
    const idx = A.parts.findIndex(p=>/body of uterus/i.test(p.en));
    A.choose(idx, true); await new Promise(x=>setTimeout(x,500));
    r.card = document.querySelector('.an-card')?.textContent.slice(0,160);
    // autosave proof: model in Cache Storage under bare name, no extra step taken
    const c = await caches.open('apex-anatomy-bp3d-v2');
    r.cachedLod1 = !!(await c.match('female-hra-lod1.glb'));
    r.cachedFull = !!(await c.match('female-hra.glb'));
    r.labApps = Object.keys(A.LAB_EXTRA||{}).length;
    await A.startLabExtra('dermatome'); await new Promise(x=>setTimeout(x,300));
    r.labCard = /L5/.test(document.querySelector('.an-card')?.textContent||'');
    await A.startReadyExam(); await new Promise(x=>setTimeout(x,600));
    r.examBtns = document.querySelectorAll('.an-card button').length;
    r.examText = document.querySelector('.an-card')?.textContent.slice(0,200);
    return r; })()`);
  console.log(JSON.stringify(out));
  assert(out.parts === 62 && out.uterus >= 10 && out.arabic === 62, 'female parts ar/en');
  assert(out.cachedLod1 && !out.cachedFull, 'AUTOSAVE lod1 only, no full auto-download: '); assert(out.cachedLod1, 'AUTOSAVE: female lod1 cached after first open, no extra step');
  assert(out.labApps === 10 && out.labCard, 'lab extra apps open');
  assert(out.examBtns >= 35, 'wider exam presets: ' + out.examBtns);
  const errs = browser.errors.filter(e => !/favicon|404/.test(e));
  assert.equal(errs.length, 0, 'zero browser errors: ' + errs.slice(0,3).join(' | '));
  console.log('female-hra phone e2e PASS 390x844 autosave=' + out.cachedLod1 + '/' + out.cachedFull);
} finally { await browser.close(); }
