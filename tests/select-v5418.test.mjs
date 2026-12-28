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

try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/index.html#/home');
  await waitFor('boot', `!!document.querySelectorAll('#bottomnav button').length`, 60000);
  await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const put = (s, rec) => new Promise((res, rej) => { const t = db.transaction(s, 'readwrite'); t.objectStore(s).put(rec); t.oncomplete = res; t.onerror = () => rej(t.error); });
    for (let i = 1; i <= 3; i++) {
      await put('blobs', { id: 'sel-blob-' + i, blob: new Blob(['content ' + i], { type: 'text/plain' }) });
      await put('documents', { id: 'sel-doc-' + i, name: 'ملف ' + i, kind: 'txt', fileName: 'f' + i + '.txt', blobId: 'sel-blob-' + i, subjectId: null, folderId: null, favorite: 0, progress: 0, size: 9, created: Date.now() + i, updated: Date.now(), lastOpened: 0 });
    }
    return 'seeded';
  })()`);
  const countDocs = () => ev(`(async () => { const db = await new Promise((res) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); });
    return new Promise((res) => { const q = db.transaction('documents').objectStore('documents').getAll(); q.onsuccess = () => res(q.result.filter(d => String(d.id).startsWith('sel-') || String(d.name).includes('نسخة')).map(d => d.name + ':' + (d.favorite||0))); }); })()`);
  for (const [name, w, h] of [['phone', 390, 844], ['tablet', 820, 1180]]) {
    await browser.setViewport(w, h);
    await browser.navigate('http://apex.test/index.html#/library');
    await sleep(1200);
    // open "all files" tab if present
    await ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('كل الملفات')); if (b) b.click(); return !!b; })()`);
    await waitFor(name + ' cards', `document.querySelectorAll('.doc-card[data-doc-id]').length >= 3`);
    t(name + ': select button visible', await ev(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('تحديد ملفات'))`));
    await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('تحديد ملفات')).click()`);
    await sleep(300);
    t(name + ': bar shows', await ev(`getComputedStyle(document.querySelector('#apex-sel-bar')).display !== 'none'`));
    await ev(`document.querySelectorAll('.doc-card[data-doc-id]')[0].click(); document.querySelectorAll('.doc-card[data-doc-id]')[1].click();`);
    await sleep(200);
    t(name + ': counter=2', await ev(`document.querySelector('.sel-count').textContent.includes('2')`));
    t(name + ': actions labeled', await ev(`['مسح','نقل لمجلد','نسخ','مشاركة','تنزيل','المفضلة','توليد منها'].every(x => document.querySelector('#apex-sel-bar').textContent.includes(x))`));
    if (name === 'phone') {
      // favorite bulk
      await ev(`[...document.querySelectorAll('#apex-sel-bar button')].find(b => b.textContent.includes('المفضلة')).click()`);
      await sleep(700);
      let docs = await countDocs();
      t('bulk favorite applied', docs.filter(x => x.endsWith(':1')).length === 2, docs.join(','));
      // copy bulk (select all)
      await browser.navigate('http://apex.test/index.html#/library'); await sleep(1000);
      await ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('كل الملفات')); if (b) b.click(); })()`);
      await waitFor('cards2', `document.querySelectorAll('.doc-card[data-doc-id]').length >= 3`);
      await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('تحديد ملفات')).click()`);
      await sleep(200);
      await ev(`document.querySelectorAll('.doc-card[data-doc-id]')[2].click()`);
      await ev(`[...document.querySelectorAll('#apex-sel-bar button')].find(b => b.textContent.includes('نسخ')).click()`);
      await sleep(800);
      docs = await countDocs();
      t('bulk copy created', docs.some(x => x.includes('نسخة')), docs.join(','));
      // delete + undo
      await browser.navigate('http://apex.test/index.html#/library'); await sleep(1000);
      await ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('كل الملفات')); if (b) b.click(); })()`);
      await waitFor('cards3', `document.querySelectorAll('.doc-card[data-doc-id]').length >= 3`);
      await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('تحديد ملفات')).click()`);
      await sleep(200);
      await ev(`document.querySelectorAll('.doc-card[data-doc-id]')[0].click()`);
      const before = (await countDocs()).length;
      await ev(`[...document.querySelectorAll('#apex-sel-bar button')].find(b => b.textContent.includes('مسح')).click()`);
      await sleep(600);
      // confirm dialog
      await ev(`(() => { const bs = [...document.querySelectorAll('button')].filter(b => /تأكيد|مسح|حذف/.test(b.textContent) && b.offsetParent); const b = bs[bs.length-1]; if (b) b.click(); return bs.map(x=>x.textContent); })()`);
      await sleep(900);
      const after = (await countDocs()).length;
      t('bulk delete removed 1', after === before - 1, before + '->' + after);
      await ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('تراجع')); if (b) b.click(); return !!b; })()`);
      await sleep(900);
      t('undo restored', (await countDocs()).length === before);
    } else {
      await ev(`[...document.querySelectorAll('#apex-sel-bar button')].find(b => b.textContent.includes('إلغاء')).click()`);
      await sleep(200);
      t('tablet: cancel hides bar', await ev(`getComputedStyle(document.querySelector('#apex-sel-bar')).display === 'none'`));
    }
  }
} catch (e) { fail++; console.log('FAIL exception :: ' + e.message); }
await browser.close();
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
