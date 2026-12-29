// Fariss 2026-12-29 «التظليل وقف»: REAL long-press highlight in the REAL
// PDF and PPT readers (390x844, CDP touch), not programmatic selection.
// Root defect guarded: PPT applyScale() called clearPptSel(); the docked
// in-flow highlight bar shrinks the stage when shown, the stage
// ResizeObserver fired applyScale, and the selection+bar died ~9ms after
// the long-press. PDF survived (its RO ignores height-only changes).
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
  await waitFor('boot', `document.querySelectorAll('#bottomnav button').length>=5`);
  await ev(`(() => { const b = [...document.querySelectorAll('.modal-back button')].find(x => /إلغاء|ابدأ/.test(x.textContent)); if (b) b.click(); })()`);
  await sleep(600);
  // seed a real PDF document + blob, then open it in the real reader
  await ev(`(async () => {
    const buf = await (await fetch('media/test-lecture.pdf')).arrayBuffer();
    const blob = new Blob([buf], { type: 'application/pdf' });
    await new Promise((res, rej) => {
      const rq = indexedDB.open('fariss-uni');
      rq.onsuccess = () => {
        const db = rq.result;
        const tx = db.transaction(['documents', 'blobs'], 'readwrite');
        tx.objectStore('blobs').put({ id: 'hlprobe-blob', blob });
        tx.objectStore('documents').put({ id: 'hlprobe', name: 'test-lecture.pdf', fileName: 'test-lecture.pdf', kind: 'pdf', subjectId: null, folderId: null, blobId: 'hlprobe-blob', favorite: 0, lastOpened: 0, progress: 0, highlights: [] });
        tx.oncomplete = () => { db.close(); res(); };
        tx.onerror = () => rej(tx.error);
      };
      rq.onerror = () => rej(rq.error);
    });
    location.hash = '#/library/doc/hlprobe';
  })()`);
  await waitFor('pdf textLayer', `document.querySelectorAll('.pdf-viewer .textLayer span').length > 3`, 60000);
  await sleep(1500);
  const target = await ev(`(() => {
    const spans = [...document.querySelectorAll('.pdf-viewer .textLayer span')].filter(s => s.textContent.trim().length > 3);
    for (const s of spans) { const r = s.getBoundingClientRect();
      if (r.width > 30 && r.height > 5 && r.top > 70 && r.bottom < innerHeight - 160 && r.left > 0 && r.right < innerWidth)
        return { x: Math.round(r.left + Math.min(40, r.width / 2)), y: Math.round(r.top + r.height / 2), text: s.textContent.slice(0, 60), rect: [r.left, r.top, r.width, r.height] };
    }
    return null;
  })()`);
  console.log('target', JSON.stringify(target));
  if (!target) console.log('debug', JSON.stringify(await ev(`(() => ({ hash: location.hash, viewer: !!document.querySelector('.pdf-viewer'),
    spans: [...document.querySelectorAll('.pdf-viewer .textLayer span')].slice(0, 8).map(s => { const r = s.getBoundingClientRect(); return [s.textContent.slice(0, 30), Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }),
    viewText: document.getElementById('view')?.textContent.slice(0, 200) }))()`)));
  ok('found a visible text span to long-press', !!target);
  console.log('stack', JSON.stringify(await ev(`document.elementsFromPoint(${target.x}, ${target.y}).slice(0, 8).map(e => e.tagName + '.' + (e.className.baseVal ?? e.className))`)));
  console.log('modal', JSON.stringify(await ev(`(() => { const m = document.querySelector('.modal-back'); if (!m) return null; const cs = getComputedStyle(m); const r = m.getBoundingClientRect();
    return { text: m.textContent.slice(0, 160), display: cs.display, opacity: cs.opacity, pointerEvents: cs.pointerEvents, z: cs.zIndex, rect: [r.left, r.top, r.width, r.height], kids: m.children.length }; })()`)));
  const touch = (type, pts) => browser.S('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await touch('touchStart', [{ x: target.x, y: target.y, id: 1 }]);
  await sleep(700); // long press (> 220ms custom timer, > native ~500ms)
  const mid = await ev(`(() => { const bar = document.querySelector('.pdf-viewer .pdf-hlbar');
    const br = bar ? bar.getBoundingClientRect() : null;
    return { barHidden: bar ? bar.hidden : null, barRect: br ? [br.left, br.top, br.width, br.height] : null,
      barText: bar ? bar.textContent.slice(0, 80) : '', selRects: document.querySelectorAll('.pdf-sel-r').length,
      atlBar: !!document.querySelector('.atl-bar'), nativeSel: String(getSelection()).slice(0, 40),
      innerH: innerHeight }; })()`);
  console.log('during long-press', JSON.stringify(mid));
  await touch('touchEnd', []);
  await sleep(900);
  const after = await ev(`(() => { const bar = document.querySelector('.pdf-viewer .pdf-hlbar');
    const br = bar ? bar.getBoundingClientRect() : null;
    const cs = bar ? getComputedStyle(bar) : null;
    return { barHidden: bar ? bar.hidden : null, barRect: br ? [br.left, br.top, br.width, br.height] : null,
      display: cs ? cs.display : null, visibility: cs ? cs.visibility : null,
      colors: bar ? bar.querySelectorAll('.pdf-hlc').length : 0,
      selRects: document.querySelectorAll('.pdf-sel-r').length,
      atlBar: !!document.querySelector('.atl-bar'), innerH: innerHeight, innerW: innerWidth }; })()`);
  console.log('after release', JSON.stringify(after));
  ok('highlight colour bar appears after long-press', after.barHidden === false && after.colors >= 3);
  ok('highlight bar inside viewport', !!after.barRect && after.barRect[1] >= 0 && after.barRect[1] + after.barRect[3] <= after.innerH + 1 && after.barRect[0] >= -1 && after.barRect[0] + after.barRect[2] <= after.innerW + 1, JSON.stringify(after.barRect));
  ok('selection rect drawn', after.selRects >= 1);
  if (after.colors >= 1) {
    const c = await ev(`(() => { const b = document.querySelector('.pdf-viewer .pdf-hlbar .pdf-hlc'); const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    await touch('touchStart', [{ x: c.x, y: c.y, id: 2 }]); await sleep(120); await touch('touchEnd', []);
    await sleep(900);
    const applied = await ev(`document.querySelectorAll('.pdf-viewer .pdf-hl-r').length`);
    console.log('highlight rects after colour tap', applied);
    ok('highlight applied and drawn', applied >= 1);
  }
  // ---- PPT: same long-press highlight in the real slide viewer ----
  await ev(`(async () => {
    const buf = Uint8Array.from(atob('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'), c => c.charCodeAt(0)).buffer; // minimal 1-slide pptx fixture (Humerus)
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    await new Promise((res, rej) => {
      const rq = indexedDB.open('fariss-uni');
      rq.onsuccess = () => { const db = rq.result; const tx = db.transaction(['documents', 'blobs'], 'readwrite');
        tx.objectStore('blobs').put({ id: 'hlprobe-ppt-blob', blob });
        tx.objectStore('documents').put({ id: 'hlprobe-ppt', name: 'test-lecture.pptx', fileName: 'test-lecture.pptx', kind: 'pptx', subjectId: null, folderId: null, blobId: 'hlprobe-ppt-blob', favorite: 0, lastOpened: 0, progress: 0, highlights: [] });
        tx.oncomplete = () => { db.close(); res(); }; tx.onerror = () => rej(tx.error); };
      rq.onerror = () => rej(rq.error);
    });
    location.hash = '#/library/doc/hlprobe-ppt';
  })()`);
  await waitFor('ppt slide text', `[...document.querySelectorAll('.ppt-viewer .ppt-slide *')].some(e => e.children.length === 0 && /humerus/i.test(e.textContent))`, 60000);
  await sleep(1200);
  const pt = await ev(`(() => {
    const els = [...document.querySelectorAll('.ppt-viewer .ppt-slide *')].filter(e => e.children.length === 0 && /humerus/i.test(e.textContent));
    for (const s of els) { const r = s.getBoundingClientRect();
      if (r.width > 30 && r.height > 5 && r.top > 60 && r.bottom < innerHeight - 140 && r.left > 0 && r.right < innerWidth)
        return { x: Math.round(r.left + Math.min(50, r.width / 2)), y: Math.round(r.top + r.height / 2), text: s.textContent.slice(0, 60), rect: [r.left, r.top, r.width, r.height] };
    }
    return null;
  })()`);
  console.log('ppt target', JSON.stringify(pt));
  ok('PPT: found visible slide text', !!pt);
  if (pt) {
    console.log('ppt stack', JSON.stringify(await ev(`document.elementsFromPoint(${pt.x}, ${pt.y}).slice(0, 8).map(e => e.tagName + '.' + (e.className.baseVal ?? e.className))`)));
    console.log('ppt caret', JSON.stringify(await ev(`(() => { const p = document.caretPositionFromPoint(${pt.x}, ${pt.y});
      return p ? { node: p.offsetNode.nodeType, text: (p.offsetNode.textContent || '').slice(0, 40), off: p.offset,
        parent: p.offsetNode.parentElement?.className, page: !!p.offsetNode.parentElement?.closest('.ppt-page') } : null; })()`)));
    console.log('ppt measure-debug', JSON.stringify(await ev(`(() => {
      const p = document.caretPositionFromPoint(${pt.x}, ${pt.y});
      const node = p.offsetNode; const tx = node.textContent;
      let a = p.offset, b = a; while (a > 0 && /\\S/.test(tx[a - 1])) a--; while (b < tx.length && /\\S/.test(tx[b])) b++;
      const r = document.createRange(); r.setStart(node, a); r.setEnd(node, b);
      const sl = node.parentElement.closest('.ppt-page').querySelector(':scope > .ppt-slide');
      const sr = sl.getBoundingClientRect();
      return { word: tx.slice(a, b), rects: [...r.getClientRects()].map(q => [q.left, q.top, q.width, q.height]),
        slideRect: [sr.left, sr.top, sr.width, sr.height], intersects: r.intersectsNode(node) };
    })()`)));
    await ev(`(() => { window.__barLog = []; const bar = document.querySelector('.ppt-viewer .pdf-hlbar');
      new MutationObserver(() => window.__barLog.push([Math.round(performance.now()), bar.hidden, bar.children.length, !!document.querySelector('.ppt-viewer .ppt-slide')]))
        .observe(bar, { attributes: true, childList: true }); })()`);
    await ev(`(() => { window.__evLog = []; for (const t of ['touchstart','touchmove','touchend','touchcancel','pointerdown','pointerup','pointercancel','contextmenu','selectstart','click'])
      document.addEventListener(t, (e) => window.__evLog.push(t + ':' + (e.touches ? e.touches.length : '')), true); })()`);
    await touch('touchStart', [{ x: pt.x, y: pt.y, id: 3 }]);
    await sleep(700);
    console.log('ppt events', JSON.stringify(await ev(`window.__evLog`)));
    console.log('ppt barLog', JSON.stringify(await ev(`window.__barLog`)));
    const pmid = await ev(`(() => { const bar = document.querySelector('.ppt-viewer .pdf-hlbar');
      return { barHidden: bar ? bar.hidden : null, selRects: document.querySelectorAll('.ppt-viewer .pdf-sel-r').length,
        atlBar: !!document.querySelector('.atl-bar'), nativeSel: String(getSelection()).slice(0, 40) }; })()`);
    console.log('ppt during long-press', JSON.stringify(pmid));
    console.log('ppt bars during', JSON.stringify(await ev(`[...document.querySelectorAll('.pdf-hlbar')].map(b => ({ hidden: b.hidden, mode: b.dataset.mode || '', kids: b.children.length }))`)));
    await touch('touchEnd', []);
    await sleep(900);
    const pafter = await ev(`(() => { const bar = document.querySelector('.ppt-viewer .pdf-hlbar');
      const br = bar ? bar.getBoundingClientRect() : null;
      return { barHidden: bar ? bar.hidden : null, barRect: br ? [br.left, br.top, br.width, br.height] : null,
        colors: bar ? bar.querySelectorAll('.pdf-hlc').length : 0,
        selRects: document.querySelectorAll('.ppt-viewer .pdf-sel-r').length, innerH: innerHeight, innerW: innerWidth }; })()`);
    console.log('ppt after release', JSON.stringify(pafter));
    console.log('ppt bars', JSON.stringify(await ev(`[...document.querySelectorAll('.pdf-hlbar')].map(b => ({ hidden: b.hidden, mode: b.dataset.mode || '', kids: b.children.length, parent: b.parentElement.className }))`)));
    ok('PPT: highlight colour bar appears after long-press', pafter.barHidden === false && pafter.colors >= 3);
    ok('PPT: highlight bar inside viewport', !!pafter.barRect && pafter.barRect[1] >= 0 && pafter.barRect[1] + pafter.barRect[3] <= pafter.innerH + 1);
    ok('PPT: selection rect drawn', pafter.selRects >= 1);
    if (pafter.colors >= 1) {
      const c = await ev(`(() => { const b = document.querySelector('.ppt-viewer .pdf-hlbar .pdf-hlc'); const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
      await touch('touchStart', [{ x: c.x, y: c.y, id: 4 }]); await sleep(120); await touch('touchEnd', []);
      await sleep(900);
      const applied = await ev(`document.querySelectorAll('.ppt-viewer .pdf-hl-r').length`);
      console.log('ppt highlight rects after colour tap', applied);
      ok('PPT: highlight applied and drawn', applied >= 1);
    }
  }
  console.log('page errors', browser.errors.slice(0, 5).join(' | '));
} finally { await browser.close(); }
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
