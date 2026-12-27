// v5.417 regression gate (Fariss, 8th+ report of «مساحة ضايعة تحت»):
// NO wasted bottom space anywhere — normal AND split, pages, players and
// slides, phone + tablet, portrait + landscape. The shared root cause was
// heights computed as viewport-minus-a-guess (calc(100dvh - 104..230px)),
// 60–96px #main bottom padding, and a hidden bottom bar leaving its grid
// row behind. The rule now: content fills its actual container.
//
// Publish gate: any bottom gap over MAX_GAP_PX fails this test.
// Run: node tests/no-wasted-space-v5417.test.mjs
// Subset while iterating: APEX_WASTED_SIZES=phone-portrait,tablet-landscape
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_GAP_PX = 8; // declared limit: bottom gap may never exceed this
const MAX_PAD_PX = 16; // #main bottom padding (scroll clearance, not a strip)
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.wasm': 'application/wasm' };
let pass = 0, fail = 0;
const t = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' :: ' + extra : '')); };

/* minimal stored-zip PPTX (2 slides) the real reader must open
   (same generator as split-players-v5414-e2e.mjs) */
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
  '_rels/.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument" Target="ppt/presentation.xml"/></Relationships>`,
  'ppt/presentation.xml': `<?xml version="1.0"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldSz cx="9144000" cy="6858000"/><p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="257" r:id="rId3"/></p:sldIdLst></p:presentation>`,
  'ppt/_rels/presentation.xml.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/></Relationships>`,
  'ppt/slides/slide1.xml': slide('Clavicle anatomy slide one'),
  'ppt/slides/slide2.xml': slide('Humerus slide two'),
}).toString('base64');

async function launchBrowser() {
  const profile = `/tmp/apex-wasted5417-${process.pid}-${Date.now()}`;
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
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          // Layout gate, not SW gate: the precache hash manifest is
          // regenerated at publish; a stale hash here would block the
          // very file under test. Serve an empty worker.
          if (pathname.endsWith('service-worker.js')) {
            S('Fetch.fulfillRequest', { requestId, responseCode: 200,
              responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }],
              body: Buffer.from('// SW disabled in layout gate').toString('base64') });
            continue;
          }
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
  return { evaluate, errors,
    navigate: (url) => S('Page.navigate', { url }),
    setViewport: (width, height) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 40000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(300); }
  throw new Error('timeout: ' + label + ' errors=' + browser.errors.slice(0, 3).join(' | '));
}

/* one measurement snapshot of the top document (+ second pane if split) */
const MEASURE = `(() => {
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
    return { y: Math.round(r.y), h: Math.round(r.height), bottom: Math.round(r.bottom), w: Math.round(r.width) }; };
  const cs = (el, p) => el ? getComputedStyle(el)[p] : null;
  const q = (s) => document.querySelector(s);
  const out = { inner: [innerWidth, innerHeight], main: R(q('#main')),
    mainPadB: parseFloat(cs(q('#main'), 'paddingBottom')) || 0,
    nav: R(q('#bottomnav')), navDisp: cs(q('#bottomnav'), 'display'),
    navBtns: q('#bottomnav') ? [...q('#bottomnav').querySelectorAll('button')].filter(b => b.getBoundingClientRect().height > 0).length : 0,
    sidebar: R(q('#sidebar')), sidebarDisp: cs(q('#sidebar'), 'display') };
  const content = q('.pdf-viewer,.ppt-viewer,.vp-stage,.reader-card .doc-body,.reader-card>input[type="range"]');
  out.content = content ? { cls: String(content.className).slice(0, 30), r: R(content) } : null;
  const bar = q('.pdf-bar,.reader-card>.apb-bar,.vp-controls');
  out.bar = bar ? { r: R(bar), disp: cs(bar, 'display') } : null;
  const first = q('.apex-split-first'), frame = q('.apex-split-frame');
  if (first) {
    out.first = R(first);
    out.firstOvY = cs(first, 'overflowY');
    out.firstKids = [...first.children].map(k => Math.round(k.getBoundingClientRect().height));
  }
  try {
    const d = frame && frame.contentDocument, w = frame && frame.contentWindow;
    if (d && w && d.querySelector('#main')) {
      const fq = (s) => d.querySelector(s);
      out.second = { inner: [w.innerWidth, w.innerHeight], main: R(fq('#main')),
        mainPadB: parseFloat(cs(fq('#main'), 'paddingBottom')) || 0,
        nav: R(fq('#bottomnav')), navDisp: cs(fq('#bottomnav'), 'display'),
        navBtns: fq('#bottomnav') ? [...fq('#bottomnav').querySelectorAll('button')].filter(b => b.getBoundingClientRect().height > 0).length : 0,
        sidebar: R(fq('#sidebar')), sidebarDisp: cs(fq('#sidebar'), 'display') };
    }
  } catch (e) { out.secondErr = String(e); }
  return out;
})()`;

const DRAG = (dx, dy) => `(async () => {
  const div = document.querySelector('.apex-split-div'); if (!div) return null;
  const c = () => { const r = div.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
  const b = c(), o = (x, y) => ({ bubbles: true, pointerId: 1, clientX: x, clientY: y, pointerType: 'touch', isPrimary: true });
  div.dispatchEvent(new PointerEvent('pointerdown', o(b[0], b[1])));
  for (let i = 1; i <= 6; i++) { dispatchEvent(new PointerEvent('pointermove', o(b[0] + ${dx} * i / 6, b[1] + ${dy} * i / 6)));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
  dispatchEvent(new PointerEvent('pointerup', o(b[0] + ${dx}, b[1] + ${dy})));
  await new Promise(r => setTimeout(r, 250));
  return { before: b, after: c(), dragged: [${dx}, ${dy}] };
})()`;

const shellGap = (m) => { // dead strip below the shell (nav/sidebar/main)
  const bottoms = [m.main && m.main.bottom];
  if (m.navDisp !== 'none' && m.nav) bottoms.push(m.nav.bottom);
  if (m.sidebarDisp !== 'none' && m.sidebar) bottoms.push(m.sidebar.bottom);
  return m.inner[1] - Math.max(...bottoms.filter((x) => x != null));
};
const mainButtonsVisible = (m) =>
  (m.navDisp !== 'none' && m.navBtns > 0 && m.nav.h > 0) ||
  (m.sidebarDisp !== 'none' && m.sidebar && m.sidebar.h > 0);

const SIZES = [
  ['phone-portrait', 390, 844], ['phone-landscape', 844, 390],
  ['tablet-portrait', 820, 1180], ['tablet-landscape', 1180, 820],
].filter(([n]) => !process.env.APEX_WASTED_SIZES || process.env.APEX_WASTED_SIZES.split(',').includes(n));
const DOCS = ['seed-txt', 'seed-pdf', 'seed-ppt', 'seed-vid', 'seed-aud'];

try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/index.html#/home');
  await waitFor('boot', `!!(window.ApexSplit && document.querySelectorAll('#bottomnav button').length === 5)`, 60000);
  await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const put = (s, rec) => new Promise((res, rej) => { const t = db.transaction(s, 'readwrite'); t.objectStore(s).put(rec); t.oncomplete = res; t.onerror = () => rej(t.error); });
    const mk = async (id, name, kind, blob, fileName) => { await put('blobs', { id: id + '-blob', blob });
      await put('documents', { id, name, kind, fileName, blobId: id + '-blob', subjectId: null, folderId: null, favorite: 0, progress: 0, created: Date.now(), updated: Date.now(), lastOpened: Date.now() }); };
    await mk('seed-txt', 'نص', 'txt', new Blob([Array(200).fill('سطر تجريبي للقياس.').join('\\n')], { type: 'text/plain' }), 'seed.txt');
    await mk('seed-pdf', 'PDF', 'pdf', await (await fetch('media/test-lecture.pdf')).blob(), 'test-lecture.pdf');
    await mk('seed-vid', 'فيديو', 'video', await (await fetch('media/test-sample.mp4')).blob(), 'test-sample.mp4');
    await mk('seed-aud', 'صوت', 'audio', await (await fetch('media/test-sample.mp3')).blob(), 'test-sample.mp3');
    const bin = atob('${pptxB64}'); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    await mk('seed-ppt', 'شرائح', 'pptx', new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }), 'slides.pptx');
    return 'seeded';
  })()`);

  for (const [name, w, h] of SIZES) {
    const portrait = h > w;
    await browser.setViewport(w, h);

    /* ---- normal page ---- */
    await browser.navigate('http://apex.test/index.html#/home');
    await waitFor(name + ' home', `!!document.querySelector('.hero')`);
    await sleep(600);
    let m = await ev(MEASURE);
    t(`${name} normal home: bottom gap <= ${MAX_GAP_PX}px`, shellGap(m) <= MAX_GAP_PX, `gap=${shellGap(m)} inner=${m.inner} mainBottom=${m.main.bottom} nav=${m.navDisp}/${m.nav.bottom} sidebar=${m.sidebarDisp}/${m.sidebar && m.sidebar.bottom}`);
    t(`${name} normal home: main buttons visible`, mainButtonsVisible(m), `navBtns=${m.navBtns} sidebar=${m.sidebarDisp}`);
    t(`${name} normal home: #main padding-bottom <= ${MAX_PAD_PX}px`, m.mainPadB <= MAX_PAD_PX, `padB=${m.mainPadB}`);

    /* ---- split page | library ---- */
    await ev(`localStorage.setItem('apex-split-tab', 'library');
      ['apex-split-ratio', 'apex-split-ratio-p', 'apex-split-ratio-l'].forEach(k => localStorage.removeItem(k));
      sessionStorage.removeItem('apex-split-state'); ApexSplit.openSection()`);
    await waitFor(name + ' split second pane', `(() => { const f = document.querySelector('.apex-split-frame');
      return f && f.contentDocument && f.contentDocument.querySelector('#bottomnav button'); })()`);
    await sleep(800);
    m = await ev(MEASURE);
    t(`${name} split home: first pane scrolls, kids natural height`,
      m.firstOvY === 'auto' && m.firstKids.some((kh) => kh > 0 && kh < m.first.h),
      `ovY=${m.firstOvY} firstH=${m.first.h} kids=${m.firstKids.join(',')}`);
    t(`${name} split second pane: main buttons visible inside bounds`,
      !!m.second && mainButtonsVisible(m.second),
      m.second ? `nav=${m.second.navDisp}/${m.second.navBtns}btn sidebar=${m.second.sidebarDisp} inner=${m.second.inner}` : 'no second');
    t(`${name} split second pane: bottom gap <= ${MAX_GAP_PX}px`,
      !!m.second && shellGap(m.second) <= MAX_GAP_PX,
      m.second ? `gap=${shellGap(m.second)} mainBottom=${m.second.main.bottom} navBottom=${m.second.nav.bottom} innerH=${m.second.inner[1]}` : 'no second');
    t(`${name} split second pane: #main padding-bottom <= ${MAX_PAD_PX}px`,
      !!m.second && m.second.mainPadB <= MAX_PAD_PX, m.second ? `padB=${m.second.mainPadB}` : 'no second');
    const drag = await ev(DRAG(portrait ? 0 : 120, portrait ? 120 : 0));
    const moved = portrait ? drag.after[1] - drag.before[1] : drag.after[0] - drag.before[0];
    t(`${name} split divider follows drag direction`, moved > 60, `dragged=${drag.dragged} moved=${moved}`);
    await ev(`document.querySelector('.apex-split-head button[title*="تبديل"]')?.click()`);
    await sleep(400);
    const drag2 = await ev(DRAG(portrait ? 0 : -120, portrait ? -120 : 0));
    const moved2 = portrait ? drag2.after[1] - drag2.before[1] : drag2.after[0] - drag2.before[0];
    t(`${name} split divider follows drag when swapped`, moved2 < -60, `dragged=${drag2.dragged} moved=${moved2}`);
    await ev(`ApexSplit.close()`);
    await sleep(300);

    /* ---- players/slides: normal, then split ---- */
    for (const doc of DOCS) {
      await browser.navigate('http://apex.test/index.html#/library/doc/' + doc);
      await waitFor(name + ' ' + doc, `!!document.querySelector('.doc-split .reader-card,.doc-split .pdf-viewer,.doc-split .ppt-viewer,.doc-split .vp-stage')`);
      await sleep(900);
      m = await ev(MEASURE);
      const gapN = m.content ? m.inner[1] - m.content.r.bottom : 9999;
      // audio seek is anchored 18px above the bottom by design
      const limitN = doc === 'seed-aud' ? 24 : MAX_GAP_PX;
      t(`${name} normal ${doc}: content bottom gap <= ${limitN}px`, gapN <= limitN && gapN >= -MAX_GAP_PX,
        `gap=${gapN} content=${m.content && m.content.cls}@${m.content && m.content.r.bottom} innerH=${m.inner[1]}`);
      if (m.bar && m.bar.disp !== 'none')
        t(`${name} normal ${doc}: bar inside viewport`, m.bar.r.bottom <= m.inner[1] + MAX_GAP_PX && m.bar.r.y >= -MAX_GAP_PX,
          `bar=${m.bar.r.y}..${m.bar.r.bottom} innerH=${m.inner[1]}`);

      await ev(`(() => { localStorage.setItem('apex-split-tab', 'library');
        ['apex-split-ratio', 'apex-split-ratio-p', 'apex-split-ratio-l'].forEach(k => localStorage.removeItem(k));
        sessionStorage.removeItem('apex-split-state');
        const host = document.querySelector('.doc-split:not(.apex-section-split)');
        if (host) ApexSplit.open(host); return ApexSplit.isOpen(); })()`);
      await waitFor(name + ' split ' + doc, `(() => { const f = document.querySelector('.apex-split-frame');
        return document.querySelector('.apex-split-first') && f && f.contentDocument && f.contentDocument.querySelector('#bottomnav button'); })()`);
      await sleep(800);
      m = await ev(MEASURE);
      const gapS = (m.content && m.first) ? m.first.bottom - m.content.r.bottom : 9999;
      const limitS = doc === 'seed-aud' ? 24 : MAX_GAP_PX;
      t(`${name} split ${doc}: content fills first pane (gap <= ${limitS}px)`, gapS <= limitS && gapS >= -MAX_GAP_PX,
        `gap=${gapS} content=${m.content && m.content.cls}@${m.content && m.content.r.bottom} firstBottom=${m.first && m.first.bottom}`);
      if (m.bar && m.bar.disp !== 'none')
        t(`${name} split ${doc}: bar inside first pane`, m.bar.r.bottom <= m.first.bottom + MAX_GAP_PX && m.bar.r.y >= m.first.y - MAX_GAP_PX,
          `bar=${m.bar.r.y}..${m.bar.r.bottom} first=${m.first.y}..${m.first.bottom}`);
      t(`${name} split ${doc}: second pane buttons + gap`,
        !!m.second && mainButtonsVisible(m.second) && shellGap(m.second) <= MAX_GAP_PX,
        m.second ? `navBtns=${m.second.navBtns} gap=${shellGap(m.second)}` : 'no second');
      await ev(`ApexSplit.close()`);
      await sleep(300);
    }
  }
} finally {
  await browser.close();
}
console.log(`\nno-wasted-space-v5417: ${pass}/${pass + fail} PASS (MAX_GAP_PX=${MAX_GAP_PX})`);
process.exit(fail ? 1 : 0);
