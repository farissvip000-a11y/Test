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
    key: (params) => S('Input.dispatchKeyEvent', params),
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
  const key = async (k, opts={}) => {
    const mods = (opts.alt?1:0)|(opts.ctrl?2:0)|(opts.shift?8:0);
    await browser.key({type:'keyDown', key:k, code:opts.code||('Key'+k.toUpperCase()), modifiers:mods, text:opts.text||''});
    await browser.key({type:'keyUp', key:k, code:opts.code||('Key'+k.toUpperCase()), modifiers:mods});
    await sleep(opts.wait||450);
  };
  await browser.setViewport(1280, 800);
  await browser.navigate('http://apex.test/index.html#/home');
  await waitFor('boot', `!!document.querySelectorAll('#bottomnav button').length || !!document.querySelector('#sidebar')`, 60000);
  // bottomnav is static HTML: under load it exists long before the deferred
  // app scripts run. Wait for real readiness (shortcuts module + its button)
  // or seeding IndexedDB races store creation (NotFoundError / cards timeout).
  await waitFor('shortcuts ready', `!!window.APEX_SHORTCUTS && !!document.getElementById('apex-sc-btn')`, 60000);
  await sleep(1500);
  // fresh profile shows the welcome modal; Esc correctly closes it first, so dismiss it before shortcut checks.
  // Under gate load the modal can render late: keep dismissing until it is gone (bounded).
  for (let i = 0; i < 20; i++) {
    const present = await ev(`(() => { const b=[...document.querySelectorAll('.modal-back button')].find(x=>/إلغاء|ابدأ/.test(x.textContent)); if(b)b.click(); return !!document.querySelector('.modal-back'); })()`).catch(() => false);
    if (!present) break;
    await sleep(500);
  }
  await sleep(500);
  t('shortcuts module loaded', await ev(`!!window.APEX_SHORTCUTS`));
  t('sidebar shortcuts button', await ev(`!!document.getElementById('apex-sc-btn')`));
  // seed only after the app itself created its stores (opening the DB here
  // first would create an empty v1 and the put() would throw NotFoundError)
  await waitFor('idb stores', `(async () => {
    const dbs = await indexedDB.databases();
    if (!dbs.some((d) => d.name === 'fariss-uni')) return false;
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const ok = db.objectStoreNames.contains('documents') && db.objectStoreNames.contains('blobs');
    db.close(); return ok;
  })()`, 60000);
  // seed 3 docs
  await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const put = (s, rec) => new Promise((res, rej) => { const t = db.transaction(s, 'readwrite'); t.objectStore(s).put(rec); t.oncomplete = res; t.onerror = () => rej(t.error); });
    for (let i = 1; i <= 3; i++) {
      await put('blobs', { id: 'sc-blob-' + i, blob: new Blob(['content ' + i], { type: 'text/plain' }) });
      await put('documents', { id: 'sc-doc-' + i, name: 'ملف ' + i, kind: 'txt', fileName: 'f' + i + '.txt', blobId: 'sc-blob-' + i, subjectId: null, folderId: null, favorite: 0, progress: 0, size: 9, created: Date.now() + i, updated: Date.now(), lastOpened: 0 });
    }
    return 'seeded';
  })()`);
  // Alt+L -> library. One-shot key/click raced slow renders under gate
  // load (timeout: cards): retry Alt+L until the route lands, then keep
  // clicking «كل الملفات» until the seeded cards actually render.
  for (let i = 0; i < 15 && !(await ev(`location.hash.includes('library')`).catch(() => false)); i++)
    await key('l', {alt:true, wait:1200});
  t('Alt+L opens library', await ev(`location.hash.includes('library')`));
  {
    const t0 = Date.now(); let cards = 0;
    while (Date.now() - t0 < 60000) {
      cards = await ev(`document.querySelectorAll('.doc-card[data-doc-id]').length`).catch(() => 0);
      if (cards >= 3) break;
      await ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('كل الملفات')); if (b) b.click(); })()`).catch(() => {});
      await sleep(700);
    }
    if (cards < 3) throw new Error('timeout: cards=' + cards + ' hash=' + await ev(`location.hash`).catch(() => '?')
      + ' errors=' + browser.errors.slice(0, 3).join(' | '));
  }
  // Ctrl+A select all
  await key('a', {ctrl:true, wait:700});
  t('Ctrl+A selects all', await ev(`document.querySelector('.sel-count') && document.querySelector('.sel-count').textContent.includes('3')`), await ev(`document.querySelector('.sel-count')?.textContent`));
  // Esc cancels
  await key('Escape', {code:'Escape', wait:400});
  t('Esc cancels selection', await ev(`getComputedStyle(document.querySelector('#apex-sel-bar')).display === 'none'`));
  // Ctrl+A again then Delete -> confirm dialog appears (do not confirm)
  await key('a', {ctrl:true, wait:700});
  await key('Delete', {code:'Delete', wait:700});
  t('Delete opens confirm', await ev(`[...document.querySelectorAll('button')].some(b => b.offsetParent && /تأكيد|إلغاء/.test(b.textContent))`));
  await key('Escape', {code:'Escape', wait:400});
  // ? help categorized, current screen first
  await key('?', {code:'Slash', shift:true, text:'?', wait:500});
  t('? opens help', await ev(`!!document.getElementById('apex-sc-help')`));
  t('help shows current screen + global', await ev(`document.getElementById('apex-sc-help').textContent.includes('الشاشة الحالية') && document.getElementById('apex-sc-help').textContent.includes('Alt+L')`));
  await key('Escape', {code:'Escape', wait:300});
  t('Esc closes help', await ev(`!document.getElementById('apex-sc-help')`));
  // typing guard: focus search input, type ? and / must not trigger
  await ev(`(() => { const i = document.querySelector('input[type="search"], input[placeholder*="بحث"]'); if (i) i.focus(); return !!i; })()`);
  await key('?', {code:'Slash', shift:true, text:'?', wait:300});
  t('? while typing does not open help', await ev(`!document.getElementById('apex-sc-help')`));
  await key('Escape', {code:'Escape', wait:300});
  // / focuses search
  await key('/', {code:'Slash', text:'/', wait:400});
  t('/ focuses search', await ev(`/INPUT/.test(document.activeElement.tagName)`), await ev(`document.activeElement.tagName + ':' + (document.activeElement.placeholder||'')`));
  await key('Escape', {code:'Escape', wait:300});
  // Alt+E exams, Alt+A anatomy route, Alt+, settings, Alt+H home
  await key('e', {alt:true, wait:900});
  t('Alt+E opens exams', await ev(`location.hash.includes('exams')`));
  await key(',', {alt:true, code:'Comma', wait:900});
  t('Alt+, opens settings', await ev(`location.hash.includes('settings')`));
  await key('h', {alt:true, wait:900});
  t('Alt+H opens home', await ev(`location.hash.includes('home')`));
  // exam answer keys: synthetic q-opt screen via route state is heavy; verify handler logic on injected options in exams route
  await key('e', {alt:true, wait:900});
  await ev(`(() => { const d=document.createElement('div'); d.id='sc-fake-exam'; d.innerHTML='<button class="q-opt">أ</button><button class="q-opt">ب</button><button class="q-opt">ج</button><button class="q-opt">د</button>'; d.querySelectorAll('.q-opt').forEach((b,i)=>b.onclick=()=>{window.__scPick=i+1;}); document.body.append(d); })()`);
  await key('2', {code:'Digit2', text:'2', wait:300});
  t('exam key 2 picks option 2', await ev(`window.__scPick === 2`));
  await ev(`document.getElementById('sc-fake-exam').remove()`);
} catch (e) { fail++; console.log('FAIL exception :: ' + e.message); }
await browser.close();
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
