// v5.222 REAL phone-size e2e (390x844): anatomy -> lower limb index ->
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
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} },
  };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 45000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const v = await ev(expr).catch(() => false);
    if (v) return v;
    await sleep(400);
  }
  throw new Error('timeout waiting: ' + label + ' errors=' + browser.errors.slice(0, 4).join(' | '));
}
try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/index.html');
  await waitFor('boot', `!!(window.ApexBridge && document.querySelectorAll('#bottomnav button').length === 5)`, 60000);
  for (let i = 0; i < 6; i++) { // dismiss first-run onboarding/device modal like a real user
    const acted = await ev(`(() => { const m = document.querySelector('.modal-back'); if (!m) return false;
      const btns = [...m.querySelectorAll('button')];
      const b = btns.find(x => /تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent)) || btns[btns.length - 1];
      if (b) { b.click(); return b.textContent.trim().slice(0, 40); } return false; })()`);
    if (!acted) break; console.log('dismissed modal via', acted); await sleep(700);
  }
  await ev(`(async () => { [...document.querySelectorAll('#bottomnav button')].pop().click();
    await new Promise(r => setTimeout(r, 600));
    [...document.querySelectorAll('.more-row')].find(e => /تشريح/.test(e.textContent))?.click(); })()`);
  await waitFor('anatomy canvas + lower btn', `!!(document.querySelector('canvas.gl') && document.querySelector('[data-lower-btn]') && window.__anatomy?.parts?.length > 50)`, 60000);
  const baseParts = await ev(`window.__anatomy.parts.length`);
  await ev(`document.querySelector('[data-lower-btn]').click()`);
  await waitFor('lower index + file input', `!!document.querySelector('.an-lower input[type=file]')`, 30000);

  // Real PDF import through the real input change handler.
  const pdfB64 = makePdf(80).toString('base64');
  await ev(`(async () => {
    const bin = atob('${pdfB64}'); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const file = new File([bytes], 'sameh-doss-test.pdf', { type: 'application/pdf' });
    const input = document.querySelector('.an-lower input[type=file]');
    const dt = new DataTransfer(); dt.items.add(file); input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await waitFor('split sheet + pdf canvas', `!!(document.querySelector('.an-sheet') && document.querySelector('.an-sheet-host .pdf-page canvas'))`, 60000);
  await sleep(1200); // debounced page sync settles

  const geo = await ev(`(() => { const panel = document.querySelector('.an-lower'); const pr = panel.getBoundingClientRect();
    const host = document.querySelector('.an-sheet-host').getBoundingClientRect();
    const stage = document.querySelector('.an-stage').getBoundingClientRect();
    const bar = document.querySelector('.an-sheet .pdf-bar');
    const fab = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : 'absent'; };
    return { vh: innerHeight, panelTop: Math.round(pr.top), panelH: Math.round(pr.height), hostH: Math.round(host.height),
      hostTop: Math.round(host.top), stageH: Math.round(stage.height),
      panelScrollH: panel.scrollHeight, panelClientH: panel.clientHeight,
      barDisplay: bar ? getComputedStyle(bar).display : 'absent',
      pageLbl: document.querySelector('.an-sheet-page')?.textContent,
      aiFab: fab('#apex-ai-fab'), zbFab: fab('.zb-fab'), fp: fab('.fp-root'),
      toasts: document.querySelectorAll('.toast').length,
      meta: JSON.parse(localStorage.getItem('apex.lower.privateSheet.v1') || 'null') }; })()`);
  console.log('geometry', JSON.stringify({ ...geo, meta: geo.meta && { pageCount: geo.meta.pageCount, lastPage: geo.meta.lastPage, fidelity: geo.meta.fidelity && { pages: geo.meta.fidelity.pages, titles: geo.meta.fidelity.titles, bound: geo.meta.fidelity.blobId === geo.meta.blobId } } }));
  assert(geo.hostH >= 400, `visible PDF host >=400px, got ${geo.hostH}`);
  assert(geo.panelTop >= 300 && geo.panelTop <= 345, `panel starts ~38dvh, got top ${geo.panelTop}`);
  assert(geo.stageH >= 300 && geo.stageH <= 345, `anatomy stage ~38dvh, got ${geo.stageH}`);
  assert(geo.panelScrollH <= geo.panelClientH + 1, `panel itself must not scroll (${geo.panelScrollH} vs ${geo.panelClientH})`);
  assert.equal(geo.barDisplay, 'none', 'PDF bar collapsed by default in split');
  assert.match(geo.pageLbl, /v5\.224/, 'version visible in sheet header');
  assert.equal(geo.aiFab, 'none', 'AI fab hidden in split');
  assert(geo.zbFab === 'none' || geo.zbFab === 'absent', 'Zolai fab hidden in split: ' + geo.zbFab);
  assert(geo.fp === 'none' || geo.fp === 'absent', 'timer floater hidden in split: ' + geo.fp);
  assert(geo.meta?.fidelity?.blobId === geo.meta?.blobId, 'fidelity saved bound to imported file');
  assert(geo.meta.fidelity.titles > 0, 'titles extracted and committed');

  // Flip to page 3 (lesson 1.1, skeleton term already loaded in skeleton/all).
  for (let i = 0; i < 2; i++) { await ev(`document.querySelector('[aria-label="الصفحة التالية"]')?.click()`); await sleep(700); }
  await waitFor('page 3 terms', `!!document.querySelector('[data-sync-term="FJ3152"]')`, 20000);
  await sleep(900); // silent sync debounce
  const toastsBefore = await ev(`document.querySelectorAll('.toast').length`);
  // THE KILLER: tap loaded-structure term in split — sheet must stay.
  await ev(`document.querySelector('[data-sync-term="FJ3152"]').click()`);
  await sleep(1200);
  const afterTap = await ev(`(() => { const panel = document.querySelector('.an-lower');
    return { sheetOpen: !!document.querySelector('.an-sheet'), panelHidden: panel.hidden,
      split: panel.classList.contains('an-split-panel'),
      hl: window.__anatomy.hl, hlNames: (window.__anatomy.hl || []).map(i => window.__anatomy.parts[i]?.name),
      pageLbl: document.querySelector('.an-sheet-page')?.textContent,
      status: document.querySelector('.an-terms .an-terms-label[role=status]')?.textContent,
      toasts: document.querySelectorAll('.toast').length }; })()`);
  console.log('after loaded-term tap', JSON.stringify(afterTap));
  assert(afterTap.sheetOpen && !afterTap.panelHidden && afterTap.split, 'sheet stays open in split after term tap (killer fix)');
  assert(afterTap.hlNames.includes('FJ3152'), 'FJ3152 highlighted: ' + afterTap.hlNames);
  assert.match(afterTap.pageLbl, /3\/80/, 'still on page 3');
  assert(afterTap.toasts <= toastsBefore, 'no sync toast stacking');

  // Jump to page 74 via PDF page input inside full tools (⋯ -> tools), then cross-pack term.
  await ev(`[...document.querySelectorAll('.an-sheet-head .an-chip')].find(b => b.textContent === '⋯').click()`);
  await sleep(500);
  const moreInfo = await ev(`(() => { const more = document.querySelector('.an-more');
    return { open: !!more && !more.hidden, text: more?.innerText.slice(0, 300) }; })()`);
  console.log('more sheet', JSON.stringify(moreInfo));
  assert(moreInfo.open && /قياس الحرفية|Fidelity/.test(moreInfo.text), 'fidelity lives in ⋯ sheet');
  await ev(`[...document.querySelectorAll('.an-more button')].find(b => /أدوات PDF|Full PDF/.test(b.textContent)).click()`);
  await sleep(600);
  await ev(`(() => { const inp = document.querySelector('.an-sheet .pdf-page-input'); inp.value = '74'; inp.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor('page 74 terms', `!!document.querySelector('[data-sync-term="FJ1396"]')`, 30000);
  await sleep(1500); // silent sync may load main pack
  await ev(`document.querySelector('[data-sync-term="FJ1396"]').click()`);
  await waitFor('cross-pack highlight', `(window.__anatomy.hl || []).some(i => window.__anatomy.parts[i]?.name === 'FJ1396')`, 30000);
  const cross = await ev(`(() => { const panel = document.querySelector('.an-lower');
    const part = window.__anatomy.parts.find(p => p.name === 'FJ1396');
    const packVisible = window.__anatomy.parts.filter(p => String(p.layer).startsWith('pack:') && p.visible).length;
    const names = window.__anatomy.parts.map(p => p.name);
    return { sheetOpen: !!document.querySelector('.an-sheet'), split: panel.classList.contains('an-split-panel'),
      partVisible: part?.visible, layer: part?.layer, packVisible,
      dupNames: names.length - new Set(names).size,
      pageLbl: document.querySelector('.an-sheet-page')?.textContent,
      layers: window.__anatomy.layers() }; })()`);
  console.log('cross-pack', JSON.stringify(cross), 'baseParts', baseParts);
  assert(cross.sheetOpen && cross.split, 'sheet stays after cross-pack term tap');
  assert(cross.partVisible && String(cross.layer).startsWith('pack:'), 'cross-pack part loaded as visible layer');
  assert.equal(cross.dupNames, 0, 'no duplicate part names after layer rebuild');
  assert(cross.packVisible <= 3, 'loaded pack layers hidden except highlighted, visible=' + cross.packVisible);
  assert.match(cross.pageLbl, /74\/80/, 'on page 74');

  // Lesson chip -> lesson view -> return button restores sheet page.
  await ev(`[...document.querySelectorAll('.an-terms .an-chip')].find(b => /12\\.5/.test(b.textContent)).click()`);
  await waitFor('lesson view + return btn', `[...document.querySelectorAll('.an-lower button')].some(b => /ارجع للشيت|Back to sheet/.test(b.textContent))`, 20000);
  await ev(`[...document.querySelectorAll('.an-lower button')].find(b => /ارجع للشيت|Back to sheet/.test(b.textContent)).click()`);
  await waitFor('sheet back at 74', `/74\\/80/.test(document.querySelector('.an-sheet-page')?.textContent || '')`, 30000);
  console.log('lesson return ok');

  // Close -> reopen lower limb returns to sheet at last page.
  await sleep(800);
  await ev(`document.querySelector('.an-sheet-head [aria-label="إغلاق"]')?.click()`);
  await sleep(600);
  const closed = await ev(`({ hidden: document.querySelector('.an-lower').hidden, aiFab: getComputedStyle(document.querySelector('#apex-ai-fab')).display, blockers: [...document.querySelectorAll('.zb-panel.open,.modal-back,.axv,.an-sheet-mode:not([hidden])')].map(e=>e.className), bodyCls: document.body.className, aiInline: document.querySelector('#apex-ai-fab').style.cssText.slice(-80) })`);
  assert(closed.hidden && closed.aiFab !== 'none', 'close hides panel, FAB returns: ' + JSON.stringify(closed));
  await ev(`document.querySelector('[data-lower-btn]').click()`);
  await waitFor('reopen sheet at last page', `/74\\/80/.test(document.querySelector('.an-sheet-page')?.textContent || '')`, 30000);
  console.log('close/reopen place memory ok');

  const realErrors = browser.errors.filter((e) => !/favicon|ResizeObserver loop/.test(e));
  console.log('browser errors', JSON.stringify(realErrors.slice(0, 6)));
  assert.equal(realErrors.length, 0, 'zero browser errors');
  console.log('split-sheet-phone-e2e PASS');
} finally { await browser.close(); }
