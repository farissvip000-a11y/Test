// v5.414 split + players e2e (Fariss): split survives player presses and
// navigation, video play/fullscreen never hides the second pane, anatomy
// stays inside its pane, divider drags + ratio persists, player chrome
// (back/files/bar-toggle) top-right, no floating pomodoro, no wasted space
// under video, video fit/aspect control, phone back gesture closes
// Muse panel / split / player in order. Phone+tablet, portrait+landscape.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
let pass = 0, fail = 0;
const t = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' :: ' + extra : '')); };

/* minimal stored-zip PPTX (2 slides) the real reader must open */
function crc32(buf) { let c, table = crc32.t; if (!table) { table = crc32.t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; } } let crc = 0xffffffff; for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0; }
function zipStore(files) {
  const chunks = [], central = []; let off = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = Buffer.from(text, 'utf8'), nb = Buffer.from(name, 'utf8'), crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26);
    chunks.push(lh, nb, data);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(off, 42);
    central.push(ch, nb); off += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...chunks, cd, end]);
}
const slide = (txt) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:cSld><p:spTree><p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="274638"/><a:ext cx="8229600" cy="1143000"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="3200"/><a:t>${txt}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`;
const pptxB64 = zipStore({
  '[Content_Types].xml': `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/><Override PartName="/ppt/slides/slide2.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/></Types>`,
  '_rels/.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>`,
  'ppt/presentation.xml': `<?xml version="1.0"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldSz cx="9144000" cy="6858000"/><p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="257" r:id="rId3"/></p:sldIdLst></p:presentation>`,
  'ppt/_rels/presentation.xml.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/></Relationships>`,
  'ppt/slides/slide1.xml': slide('Clavicle anatomy slide one'),
  'ppt/slides/slide2.xml': slide('Humerus slide two'),
}).toString('base64');

async function launchBrowser() {
  const profile = `/tmp/apex-split414-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0, buf = '', SID = null;
  const pending = new Map(), errors = [];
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
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '');
      if (m.method === 'Runtime.consoleAPICalled') { const txt = m.params.args.map(a => a.value ?? a.description).join(' '); if (txt.includes('SPLITDBG')) console.log(txt); }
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return { evaluate, errors, S,
    navigate: (url) => S('Page.navigate', { url }),
    setViewport: (width, height) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 40000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(350); }
  throw new Error('timeout: ' + label + ' errors=' + browser.errors.slice(0, 3).join(' | '));
}
const rect = (sel) => ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null;
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
    right: Math.round(r.right), bottom: Math.round(r.bottom), display: cs.display, vis: cs.visibility }; })()`);
const overlap = (a, b) => a && b && a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;

try {
  await browser.setViewport(390, 844); // phone portrait
  await browser.navigate('http://apex.test/index.html#/home');
  await waitFor('boot', `!!(document.querySelectorAll('#bottomnav button').length === 5)`, 60000);
  for (let i = 0; i < 6; i++) {
    const acted = await ev(`(() => { const m = document.querySelector('.modal-back'); if (!m) return false;
      const btns = [...m.querySelectorAll('button')];
      const b = btns.find(x => /تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent)) || btns[btns.length - 1];
      if (b) { b.click(); return true; } return false; })()`);
    if (!acted) break; await sleep(700);
  }
  await sleep(800);
  t('no floating pomodoro after boot', await ev(`!document.querySelector('.fp-root')`));

  /* seed video/pdf/pptx/txt documents straight into the real IDB */
  await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const put = (store, rec) => new Promise((res, rej) => { const tx = db.transaction(store, 'readwrite'); tx.objectStore(store).put(rec); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    const vid = await (await fetch('/media/test-sample.mp4')).blob();
    const pdfTxt = '%PDF-1.4\\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\\n4 0 obj<</Length 90>>stream\\nBT /F1 24 Tf 56 760 Td (Femur anatomy page) Tj ET\\nBT /F1 12 Tf 56 720 Td (The femur is the longest bone.) Tj ET\\nendstream\\nendobj\\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\\ntrailer<</Root 1 0 R>>\\n%%EOF';
    const pdf = new Blob([pdfTxt], { type: 'application/pdf' });
    const bin = atob('${pptxB64}'); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const pptx = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    const txt = new Blob(['Muscle notes\\nBiceps brachii flexes the elbow.'], { type: 'text/plain' });
    const docs = [
      ['doc-vid414', 'Lecture video 414', 'video', 'lecture.mp4', vid],
      ['doc-pdf414', 'Femur PDF 414', 'pdf', 'femur.pdf', pdf],
      ['doc-ppt414', 'Clavicle PPT 414', 'pptx', 'clavicle.pptx', pptx],
      ['doc-txt414', 'Notes 414', 'txt', 'notes.txt', txt],
    ];
    for (const [id, name, kind, fileName, blob] of docs) {
      await put('blobs', { id: 'blob-' + id, blob, size: blob.size, type: blob.type });
      await put('documents', { id, name, kind, fileName, mime: blob.type, size: blob.size, subjectId: null, folderId: null,
        blobId: 'blob-' + id, favorite: 0, lastOpened: Date.now(), progress: 0, textCache: '' });
    }
    return true;
  })()`);

  await ev(`localStorage.setItem('apex-open-files', JSON.stringify([
    { id: 'doc-pdf414', title: 'Femur PDF 414' }, { id: 'doc-vid414', title: 'Lecture video 414' }]))`);
  /* ---- VIDEO PLAYER, phone portrait ---- */
  await ev(`location.hash = '#/library/doc/doc-vid414'`);
  await waitFor('video stage', `!!document.querySelector('.vp-stage video')`);
  await sleep(1200);
  const vp = await ev(`(() => { const q = (s) => document.querySelector(s);
    const r = (el) => el ? (() => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom), display: getComputedStyle(el).display }; })() : null;
    return { vh: innerHeight, vw: innerWidth, stage: r(q('.vp-stage')), sidebar: r(q('#sidebar')), bottomnav: r(q('#bottomnav')),
      docHead: r(q('.doc-head')), back: r(q('.apex-back-btn')), files: r(q('.apex-files-btn')), barBtn: r(q('.apex-bar-btn')),
      splitBtn: r(q('.apex-split-btn')), splitInControls: !!q('.vp-controls .apex-split-btn'), fp: !!q('.fp-root') }; })()`);
  console.log('video portrait', JSON.stringify(vp));
  t('video: sidebar hidden in player', !vp.sidebar || vp.sidebar.display === 'none' || vp.sidebar.w === 0);
  t('video: bottomnav hidden in player', !vp.bottomnav || vp.bottomnav.display === 'none' || vp.bottomnav.h === 0);
  t('video: extra top title bar hidden by default', !vp.docHead || vp.docHead.display === 'none' || vp.docHead.h === 0);
  t('video: no wasted space under video (stage to bottom)', vp.stage && vp.stage.bottom >= vp.vh - 2, `bottom=${vp.stage?.bottom} vh=${vp.vh}`);
  t('video: stage full width', vp.stage && vp.stage.w >= vp.vw - 2);
  t('player chrome top-right (back+files+bar)', vp.back && vp.files && vp.barBtn && vp.back.y < 60 && vp.back.right > vp.vw - 60);
  t('split button inside video controls row', vp.splitInControls);
  t('no floating pomodoro in player', !vp.fp);

  /* bar toggle restores the top bar */
  await ev(`document.querySelector('.apex-bar-btn').click()`);
  await sleep(400);
  const headShown = await rect('.doc-head');
  t('bar button restores top bar (title+menu)', headShown && headShown.display !== 'none' && headShown.h > 30, JSON.stringify(headShown));
  await ev(`document.querySelector('.apex-bar-btn').click()`); await sleep(300);

  /* play, then open split: second pane must stay, video keeps playing */
  await ev(`(async () => { const v = document.querySelector('.vp-stage video'); v.muted = true; await v.play().catch(() => {}); })()`);
  await sleep(600);
  await ev(`document.querySelector('.apex-split-btn').click()`);
  await waitFor('split pane', `!!document.querySelector('.doc-split.apex-split .apex-split-pane')`);
  await sleep(1500);
  const sp1 = await ev(`(() => { const q = (s) => document.querySelector(s);
    const r = (el) => el ? (() => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom), display: getComputedStyle(el).display }; })() : null;
    const v = q('.vp-stage video');
    return { vh: innerHeight, vw: innerWidth, first: r(q('.apex-split-first') || q('.doc-split.apex-split > *:first-child')),
      div: r(q('.apex-split-div')), pane: r(q('.apex-split-pane')), stage: r(q('.vp-stage')),
      playing: v ? !v.paused : false, head: r(q('.apex-split-head')) }; })()`);
  console.log('split portrait', JSON.stringify(sp1));
  t('split: second pane visible (portrait bottom half)', sp1.pane && sp1.pane.h > 150 && sp1.pane.display !== 'none');
  t('split: zero gap portrait (first+div+pane = vh)', sp1.first && sp1.pane && Math.abs(sp1.first.h + (sp1.div?.h || 0) + sp1.pane.h - sp1.vh) <= 3,
    `${sp1.first?.h}+${sp1.div?.h}+${sp1.pane?.h} vs ${sp1.vh}`);
  t('split: video still playing after opening split', sp1.playing);
  t('split: section tabs bar inside second pane only', sp1.head && sp1.pane && sp1.head.y >= sp1.pane.y - 2 && sp1.head.bottom <= sp1.pane.bottom + 2);

  /* fullscreen inside split stays in first pane, second pane remains */
  await ev(`(() => { const b = [...document.querySelectorAll('.vp-controls button')].find(x => /ملء|Fullscreen/.test(x.getAttribute('aria-label') || x.title || '')); if (b) b.click(); return !!b; })()`);
  await sleep(700);
  const sp2 = await ev(`(() => { const q = (s) => document.querySelector(s);
    const r = (el) => el ? (() => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom), display: getComputedStyle(el).display }; })() : null;
    return { stage: r(q('.vp-stage')), pane: r(q('.apex-split-pane')), div: r(q('.apex-split-div')),
      nativeFs: !!document.fullscreenElement, restore: r(q('.apex-fs-restore')) }; })()`);
  console.log('pane-full', JSON.stringify(sp2));
  t('pane-full: stage confined to first pane', sp2.stage && sp1.first && sp2.stage.bottom <= sp1.first.bottom + 3 && sp2.stage.h <= sp1.first.h + 3);
  t('pane-full: second pane still visible', sp2.pane && sp2.pane.h > 150 && sp2.pane.display !== 'none');
  t('pane-full: divider still visible', sp2.div && sp2.div.display !== 'none');
  t('pane-full: one restore button present', !!sp2.restore);
  await ev(`window.ApexSplit && window.ApexSplit.exitPaneFull()`); await sleep(400);

  /* video fit control cycles contain/cover/fill in split */
  const fit1 = await ev(`(async () => { const b = document.querySelector('.vp-fit-btn'); if (!b) return null;
    const v = document.querySelector('.vp-stage video'); const before = getComputedStyle(v).objectFit;
    b.click(); await new Promise(r => setTimeout(r, 300));
    document.querySelector('[data-fit="cover"]')?.click();
    const mid = getComputedStyle(v).objectFit;
    document.querySelector('[data-fit="fill"]')?.click();
    const after = getComputedStyle(v).objectFit;
    document.querySelector('[data-ar="4 / 3"]')?.click();
    await new Promise(r => setTimeout(r, 300));
    const vr = v.getBoundingClientRect();
    const ar = Math.round((vr.width / vr.height) * 100) / 100;
    document.querySelector('[data-ar=""]')?.click();
    document.querySelector('[data-fit="contain"]')?.click();
    b.click();
    return { before, mid, after, ar }; })()`);
  t('video aspect 4:3 box inside pane', fit1 && Math.abs(fit1.ar - 1.33) < 0.06, JSON.stringify(fit1));
  t('video fit control cycles object-fit', fit1 && new Set([fit1.before, fit1.mid, fit1.after]).size === 3, JSON.stringify(fit1));

  /* divider drag changes + saves ratio */
  const divR = await rect('.apex-split-div');
  const cx = divR.x + divR.w / 2, cy = divR.y + divR.h / 2;
  await browser.S('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', buttons: 1 });
  await browser.S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx, y: cy - 180, button: 'left', buttons: 1 });
  await sleep(300);
  await browser.S('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx, y: cy - 180, button: 'left', buttons: 0 });
  await sleep(500);
  const drag = await ev(`(() => { const p = document.querySelector('.apex-split-pane').getBoundingClientRect();
    return { paneH: Math.round(p.height), ratio: localStorage.getItem('apex-split-ratio'), ratioP: localStorage.getItem('apex-split-ratio-p') }; })()`);
  console.log('divider drag', JSON.stringify(drag), 'paneH before', sp1.pane.h);
  t('divider drag resizes panes', drag.paneH > sp1.pane.h + 80, `${sp1.pane.h} -> ${drag.paneH}`);
  t('divider ratio saved', !!(drag.ratio || drag.ratioP));

  /* switch second pane to library, then navigate first pane to PDF via files menu: split persists */
  await ev(`(() => { const b = [...document.querySelectorAll('.apex-split-head button')].find(x => x.dataset.route === 'library'); if (b) b.click(); })()`);
  await sleep(1800);
  await ev(`document.querySelector('.apex-files-btn').click()`); await sleep(400);
  await ev(`(() => { const tab = [...document.querySelectorAll('.apex-file-tab')].find(x => /Femur/.test(x.textContent)); if (tab) tab.click(); return !!tab; })()`);
  await waitFor('pdf viewer', `!!document.querySelector('.pdf-viewer')`, 30000).catch(() => {});
  await sleep(1500);
  const sp3 = await ev(`(() => ({ hash: location.hash, split: !!document.querySelector('.doc-split.apex-split .apex-split-pane'),
    paneH: Math.round(document.querySelector('.apex-split-pane')?.getBoundingClientRect().height || 0),
    pdf: !!document.querySelector('.pdf-viewer') }))()`);
  console.log('after navigate to pdf', JSON.stringify(sp3));
  t('pressing player/file navigation keeps split open', sp3.split && sp3.paneH > 120);
  t('pdf opened in first pane', sp3.pdf);

  /* back gesture closes split first, stays on same file */
  await ev(`history.back()`); await sleep(900);
  const g1 = await ev(`(() => ({ hash: location.hash, split: !!document.querySelector('.apex-split-pane'), pdf: !!document.querySelector('.pdf-viewer') }))()`);
  t('back gesture closes split, stays on file', !g1.split && g1.pdf && /doc-pdf414/.test(g1.hash), JSON.stringify(g1));

  /* clear back to previous file */
  const backTitle = await ev(`document.querySelector('.apex-back-btn')?.title || ''`);
  await ev(`document.querySelector('.apex-back-btn').click()`); await sleep(1200);
  const g2 = await ev(`(() => ({ hash: location.hash, video: !!document.querySelector('.vp-stage') }))()`);
  t('back button returns to previous file', /doc-vid414/.test(g2.hash) && g2.video, backTitle + ' ' + JSON.stringify(g2));

  /* ---- PPT player ---- */
  await ev(`location.hash = '#/library/doc/doc-ppt414'`);
  await waitFor('ppt viewer + chrome', `!!(document.querySelector('.ppt-viewer') && document.querySelector('.apex-back-btn'))`, 30000).catch(() => {});
  await sleep(1500);
  const ppt = await ev(`(() => ({ ppt: !!document.querySelector('.ppt-viewer'), splitBtn: !!document.querySelector('.apex-split-btn,.apex-split-fab'),
    barBtn: !!document.querySelector('.apex-bar-btn'), back: !!document.querySelector('.apex-back-btn'),
    sidebar: (() => { const el = document.querySelector('#sidebar'); return el ? getComputedStyle(el).display : 'absent'; })() }))()`);
  console.log('ppt', JSON.stringify(ppt));
  t('ppt player opens with chrome + split', ppt.ppt && ppt.splitBtn && ppt.barBtn && ppt.back && ppt.sidebar === 'none');

  /* ---- TXT player ---- */
  await ev(`location.hash = '#/library/doc/doc-txt414'`);
  await sleep(1500);
  const txt = await ev(`(() => ({ bar: !!document.querySelector('.apb-bar'), splitBtn: !!document.querySelector('.apex-split-btn,.apex-split-fab'),
    customize: [...document.querySelectorAll('.apb-menu button')].some(b => /تخصيص|Customize/.test(b.textContent)) }))()`);
  t('txt player bar + split + hide/reorder customizer kept', txt.bar && txt.splitBtn && txt.customize, JSON.stringify(txt));

  /* ---- ANATOMY section split: original must not take full screen ---- */
  await ev(`location.hash = '#/anatomy'`);
  await waitFor('anatomy', `!!document.querySelector('.an-root, canvas.gl, .an-stage')`, 60000).catch(() => {});
  await sleep(2500);
  await waitFor('anatomy split btn laid out', `(() => { const b = document.querySelector('.apex-split-open'); return b && b.getBoundingClientRect().width > 20; })()`, 15000).catch(() => {});
  const anBtn = await ev(`(() => { const bs = [...document.querySelectorAll('.apex-split-open')];
    const info = bs.map((b) => { const r = b.getBoundingClientRect(); let a = b, chain = [];
      while (a && chain.length < 6) { chain.push(a.tagName + '.' + (a.className || '') + ':' + getComputedStyle(a).display); a = a.parentElement; }
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), display: getComputedStyle(b).display, chain }; });
    console.log('SPLITDBG ' + JSON.stringify(info));
    return info.find((i) => i.w > 20) || info[0] || null; })()`);
  t('anatomy: split button visible', anBtn && anBtn.display !== 'none' && anBtn.w > 20, JSON.stringify(anBtn));
  const regBtn = await ev(`(() => { const b = document.querySelector('[data-anatomy-region-btn]'); if (!b) return null; const r = b.getBoundingClientRect(); let a=b,chain=[];while(a&&chain.length<5){chain.push(a.tagName+'.'+a.className+':'+getComputedStyle(a).display);a=a.parentElement;}
    const cssHas=[...document.styleSheets].some(sh=>{try{return [...sh.cssRules].some(r=>r.cssText.includes('an-region-bar'))}catch(e){return false}});
    return { w: Math.round(r.width), h: Math.round(r.height), chain, cssHas }; })()`);
  t('anatomy: regions button visible (studio)', regBtn && regBtn.w > 20 && regBtn.h > 10, JSON.stringify(regBtn));
  await ev(`document.querySelector('.apex-split-open')?.click()`);
  await waitFor('anatomy split', `!!document.querySelector('.apex-split-pane')`, 20000).catch(() => {});
  await sleep(2000);
  const an = await ev(`(() => { const q = (s) => document.querySelector(s);
    const r = (el) => el ? (() => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom), display: getComputedStyle(el).display }; })() : null;
    return { vh: innerHeight, stage: r(q('.an-stage')), pane: r(q('.apex-split-pane')), first: r(q('.apex-split-first')) }; })()`);
  console.log('anatomy split', JSON.stringify(an));
  t('anatomy split: stage confined to first pane', an.stage && an.first && an.stage.h <= an.first.h + 4 && an.stage.bottom <= an.first.bottom + 4);
  t('anatomy split: second pane visible', an.pane && an.pane.h > 120);
  await ev(`history.back()`); await sleep(800);
  t('anatomy: back gesture closes split only', await ev(`!document.querySelector('.apex-split-pane') && /anatomy/.test(location.hash)`));

  /* ---- LIBRARY + CHAT sections, keyboard-height viewport ---- */
  await ev(`location.hash = '#/library'`); await sleep(1500);
  const libBtn = await ev(`(() => { const b = document.querySelector('.apex-split-open'); if (!b) return null;
    const r = b.getBoundingClientRect(); return { inHead: !!b.closest('.page-head'), w: Math.round(r.width), display: getComputedStyle(b).display }; })()`);
  t('library: split button in page head', libBtn && libBtn.inHead && libBtn.display !== 'none', JSON.stringify(libBtn));
  await ev(`document.querySelector('.apex-split-open').click()`); await sleep(1800);
  await browser.setViewport(390, 520); await sleep(700); // keyboard open height
  const kb = await ev(`(() => { const p = document.querySelector('.apex-split-pane')?.getBoundingClientRect();
    const f = document.querySelector('.apex-split-first')?.getBoundingClientRect();
    return { vh: innerHeight, paneH: Math.round(p?.height || 0), firstH: Math.round(f?.height || 0) }; })()`);
  t('keyboard height: both panes still visible', kb.paneH > 80 && kb.firstH > 80, JSON.stringify(kb));
  await browser.setViewport(390, 844); await sleep(500);
  await ev(`history.back()`); await sleep(700);

  await ev(`location.hash = '#/ai'`); await sleep(2000);
  const chat = await ev(`(() => { const b = document.querySelector('.apex-split-open');
    const composer = document.querySelector('.apex-chat-comp textarea, .apex-chat-comp');
    const r = (el) => el ? (() => { const x = el.getBoundingClientRect(); return { x: Math.round(x.x), y: Math.round(x.y), right: Math.round(x.right), bottom: Math.round(x.bottom), w: Math.round(x.width), display: getComputedStyle(el).display }; })() : null;
    return { btn: r(b), composer: r(composer) }; })()`);
  console.log('chat split btn', JSON.stringify(chat));
  t('chat: split button visible, not covering composer', chat.btn && chat.btn.display !== 'none' && !overlap(chat.btn, chat.composer));

  /* ---- Muse panel back gesture ---- */
  await ev(`location.hash = '#/home'`); await sleep(1200);
  await ev(`document.querySelector('#amr-fab')?.click()`); await sleep(900);
  const museOpen = await ev(`!!document.querySelector('#amr-panel.open')`);
  t('muse panel opens', museOpen);
  const hashBefore = await ev(`location.hash`);
  await ev(`history.back()`); await sleep(900);
  const museAfter = await ev(`(() => ({ open: !!document.querySelector('#amr-panel.open'), hash: location.hash }))()`);
  t('back gesture closes Muse panel, section unchanged', !museAfter.open && museAfter.hash === hashBefore, JSON.stringify(museAfter));

  /* ---- viewports: landscape phone, tablet portrait/landscape, rotate ---- */
  for (const [name, w, h] of [['phone landscape', 844, 390], ['tablet portrait', 820, 1180], ['tablet landscape', 1180, 820]]) {
    await browser.setViewport(w, h); await sleep(400);
    await ev(`location.hash = '#/library/doc/doc-pdf414'`);
    await waitFor(name + ' pdf + split btn', `!!(document.querySelector('.pdf-viewer') && document.querySelector('.apex-split-btn,.apex-split-fab'))`, 30000).catch(() => {});
    await sleep(600);
    await ev(`(() => { const b = document.querySelector('.apex-split-btn,.apex-split-fab'); if (b && !document.querySelector('.apex-split-pane')) b.click(); })()`);
    await sleep(1800);
    const g = await ev(`(() => { const q = (s) => document.querySelector(s);
      const r = (el) => el ? (() => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }; })() : null;
      return { vw: innerWidth, vh: innerHeight, first: r(q('.apex-split-first')), div: r(q('.apex-split-div')), pane: r(q('.apex-split-pane')) }; })()`);
    console.log(name, JSON.stringify(g));
    const portrait = h > w;
    const sum = portrait ? (g.first?.h || 0) + (g.div?.h || 0) + (g.pane?.h || 0) : (g.first?.w || 0) + (g.div?.w || 0) + (g.pane?.w || 0);
    const total = portrait ? g.vh : g.vw;
    t(`${name}: split zero-gap ${portrait ? 'top/bottom' : 'side-by-side'}`, g.pane && Math.abs(sum - total) <= 3, `sum=${sum} total=${total}`);
    t(`${name}: both panes usable`, g.first && g.pane && (portrait ? g.pane.h > 150 && g.first.h > 150 : g.pane.w > 200 && g.first.w > 200));
    /* rotate */
    await browser.setViewport(h, w); await sleep(900);
    const gr = await ev(`(() => { const p = document.querySelector('.apex-split-pane')?.getBoundingClientRect();
      const f = document.querySelector('.apex-split-first')?.getBoundingClientRect();
      return { vw: innerWidth, vh: innerHeight, paneW: Math.round(p?.width || 0), paneH: Math.round(p?.height || 0), firstW: Math.round(f?.width || 0), firstH: Math.round(f?.height || 0) }; })()`);
    t(`${name}: rotate keeps both panes`, gr.paneW > 100 && gr.paneH > 100 && gr.firstW > 100 && gr.firstH > 100, JSON.stringify(gr));
    await ev(`history.back()`); await sleep(700);
  }

  /* responsiveness / hang smoke */
  const t0 = Date.now();
  await ev(`1 + 1`);
  t('app responsive (no hang)', Date.now() - t0 < 3000, (Date.now() - t0) + 'ms');
  t('no floating pomodoro anywhere at end', await ev(`!document.querySelector('.fp-root')`));
} catch (e) {
  fail++; console.log('FAIL harness: ' + e.message);
} finally {
  console.log(`\n${pass} pass, ${fail} fail`);
  if (browser.errors.length) console.log('page errors:', browser.errors.slice(0, 5).join(' | '));
  await browser.close();
  process.exit(fail ? 1 : 0);
}
