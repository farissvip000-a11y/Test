// wb-removal-v5257-e2e.mjs — proof battery for the smart-whiteboard removal
// (owner decision 2026-12-21 15:54 CAT, APEX v5.257).
// Covers: clean boot (zero console errors), no whiteboard entry anywhere in
// nav, dead routes #/whiteboard + #/wblesson land on the clean unknown-route
// state, library/flashcards/exams/AI/anatomy/notes/settings still render,
// DB v5->v6 upgrade deletes whiteboards/wbdocs while cards survive,
// localStorage + apex-wb-cache cleanup, restoring a pre-removal backup that
// still carries whiteboard data succeeds and skips it, living-trial page
// still served. (SW behaviour itself is proven by tests/sw-cache.test.mjs,
// which runs the real SW in a vm; this battery uses Fetch interception.)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('PASS', m); } else { fail++; console.log('FAIL', m); } };

async function launchBrowser() {
  const profile = `/tmp/apex-wbremoval-${process.pid}-${Date.now()}`;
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
      if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '').slice(0, 200));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200));
      // SW script fetch fails under Fetch interception (env artifact; SW itself is proven by tests/sw-cache.test.mjs in a vm)
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon|404|fetching the script/.test(m.params.entry.text)) errors.push('LOG: ' + m.params.entry.text.slice(0, 200));
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[/\\])+/, ''));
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable'); await S('DOM.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  const waitFor = async (expression, label, tries = 60) => {
    for (let i = 0; i < tries; i++) { if (await evaluate(expression).catch(() => false)) return; await sleep(500); }
    throw new Error('timeout waiting for ' + label + '; errors: ' + errors.slice(0, 3).join(' | '));
  };
  return { S, evaluate, waitFor, errors,
    setWidth: (w) => S('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } } };
}

// ---- craft a pre-removal (v5.255-era) backup carrying whiteboard data ----
const STORES_ALL = ['subjects','semesters','folders','documents','tasks','sessions','pomodoros','decks','cards','reviews','exams','questions','attempts','notes','lectures','recordings','topics','evidence','search_index','prefs','stats'];
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
function craftOldBackup() {
  const files = {};
  const put = (name, obj) => { const u8 = Buffer.from(JSON.stringify(obj)); files[name] = { u8, sha256: sha(u8), size: u8.length }; };
  for (const s of STORES_ALL) put(`data/${s}.json`, []);
  put('data/decks.json', [{ id: 'deck-old', name: 'Old deck' }]);
  put('data/cards.json', [{ id: 'card-old', deckId: 'deck-old', type: 'basic' }]);
  put('data/whiteboards.json', [{ id: 'wb1', name: 'My board' }]);
  put('data/wbdocs.json', [{ id: 'wb1', doc: { els: [] } }]);
  const counts = {}; for (const [n, f] of Object.entries(files)) counts[n.slice(5, -5)] = JSON.parse(f.u8).length;
  counts.blobs = 0; counts.extras = 0;
  const manifest = { format: 'fariss-backup', version: 1, app: 'APEX 27', appVersion: '5.255', createdAt: new Date().toISOString(), scope: 'all', dbVersion: 5, counts, files: Object.fromEntries(Object.entries(files).map(([n, f]) => [n, { sha256: f.sha256, size: f.size }])) };
  files['manifest.json'] = { u8: Buffer.from(JSON.stringify(manifest)) };
  const chunks = []; const central = []; let offset = 0;
  const crcTable = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
  const crc32 = (buf) => { let c = 0xFFFFFFFF; for (const b of buf) c = crcTable[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  for (const [name, f] of Object.entries(files)) {
    const nb = Buffer.from(name); const crc = crc32(f.u8);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(f.u8.length, 18); lh.writeUInt32LE(f.u8.length, 22); lh.writeUInt16LE(nb.length, 26);
    chunks.push(lh, nb, f.u8);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(f.u8.length, 20); ch.writeUInt32LE(f.u8.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(offset, 42);
    central.push(ch, nb); offset += 30 + nb.length + f.u8.length;
  }
  const cd = Buffer.concat(central); const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  const path = join(root, 'apex-old-wb-backup-tmp.fubackup'); // repo root: visible inside the chromium sandbox (its /tmp is private)
  writeFileSync(path, Buffer.concat([...chunks, cd, end]));
  return path;
}

const browser = await launchBrowser();
const ev = browser.evaluate;
try {
  await browser.setWidth(390);
  // ---- seed a v5 database (whiteboard stores + a real card) on the app origin, pre-boot ----
  await browser.navigate('http://apex.test/wb-seed-tmp.html');
  await browser.waitFor(`location.href.includes('wb-seed-tmp')`, 'seed page');
  const seeded = await ev(`(async () => {
    const open = (name, v, up) => new Promise((res, rej) => { const r = indexedDB.open(name, v); r.onupgradeneeded = () => up(r.result); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const db = await open('fariss-uni', 5, (d) => {
      d.createObjectStore('decks', { keyPath: 'id' }); d.createObjectStore('cards', { keyPath: 'id' });
      d.createObjectStore('whiteboards', { keyPath: 'id' }); d.createObjectStore('wbdocs', { keyPath: 'id' });
      d.createObjectStore('prefs', { keyPath: 'key' });
    });
    await new Promise((res, rej) => { const tx = db.transaction(['decks','cards','whiteboards','wbdocs'], 'readwrite');
      tx.objectStore('decks').put({ id: 'deck-seed', name: 'Seed deck' });
      tx.objectStore('cards').put({ id: 'card-seed', deckId: 'deck-seed', type: 'basic' });
      tx.objectStore('whiteboards').put({ id: 'wb-seed', name: 'Seed board' });
      tx.objectStore('wbdocs').put({ id: 'wb-seed', doc: { els: [1] } });
      tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    db.close();
    const wc = await open('apex-wb-cache', 1, (d) => d.createObjectStore('lessons', { keyPath: 'k' }));
    wc.close();
    localStorage.setItem('apex.wb.lecture.v1', '{"x":1}'); localStorage.setItem('apex_wb_gemini_tts', '1');
    localStorage.setItem('apex_wb_langmode', 'ar'); localStorage.setItem('apex_wb_last', 'wb-seed');
    return 'seeded';
  })()`);
  ok(seeded === 'seeded', 'seeded v5 DB with whiteboard stores + card + wb leftovers');

  // ---- boot the app (triggers v5->v6 upgrade + boot cleanup) ----
  await browser.navigate('http://apex.test/index.html');
  await browser.waitFor(`!!(document.getElementById('view') && document.getElementById('view').children.length > 0 && !document.getElementById('boot'))`, 'APEX boot');
  await sleep(1500);
  ok(browser.errors.length === 0, 'zero console errors on boot: ' + browser.errors.join(' | '));

  const dbState = await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const stores = [...db.objectStoreNames];
    const card = await new Promise((res) => { const rq = db.transaction('cards').objectStore('cards').get('card-seed'); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => res(null); });
    const version = db.version; db.close();
    const dbs = (await indexedDB.databases()).map((d) => d.name);
    return { version, hasWb: stores.includes('whiteboards'), hasWbdocs: stores.includes('wbdocs'), cardKept: !!card, wbCacheGone: !dbs.includes('apex-wb-cache'),
      lsLeft: ['apex.wb.lecture.v1','apex_wb_gemini_tts','apex_wb_langmode','apex_wb_last'].filter((k) => localStorage.getItem(k) !== null) };
  })()`);
  ok(dbState.version === 6, 'DB upgraded to v6 (got ' + dbState.version + ')');
  ok(!dbState.hasWb && !dbState.hasWbdocs, 'whiteboards + wbdocs stores deleted');
  ok(dbState.cardKept, 'seeded card survived the upgrade');
  ok(dbState.wbCacheGone, 'apex-wb-cache database deleted at boot');
  ok(dbState.lsLeft.length === 0, 'wb localStorage keys removed: ' + JSON.stringify(dbState.lsLeft));

  // ---- nav: no whiteboard entry anywhere ----
  const nav = await ev(`(() => {
    const bottom = [...document.querySelectorAll('#bottomnav button')];
    const side = document.getElementById('sidebar');
    return { bottomCount: bottom.length, bottomText: bottom.map((b) => b.textContent).join(' '), sideText: side ? side.textContent : '' };
  })()`);
  ok(nav.bottomCount === 4, 'bottom nav = 3 main + More (got ' + nav.bottomCount + ')');
  ok(!/السبورة|Whiteboard/.test(nav.bottomText + nav.sideText), 'no whiteboard label in nav');

  await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /ابدأ|Get started|تخطي|Skip/.test(x.textContent)); if (b) b.click(); })()`);
  await sleep(600);
  await ev(`(() => { const bs = [...document.querySelectorAll('#bottomnav button')]; bs[bs.length - 1].click(); })()`);
  await sleep(700);
  const moreText = await ev(`(() => { const m = document.querySelector('.more-groups'); return m ? m.textContent : ''; })()`);
  ok(moreText.length > 20 && !/السبورة|Whiteboard/.test(moreText), 'More sheet has no whiteboard row');
  await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /إغلاق|Close/.test(x.textContent)); if (b) b.click(); })()`);
  await sleep(400);

  // ---- dead routes land cleanly ----
  for (const dead of ['#/whiteboard', '#/wblesson', '#/whiteboard/new?note=x']) {
    const before = browser.errors.length;
    await ev(`location.hash = ${JSON.stringify(dead)}`);
    await sleep(900);
    const st = await ev(`(() => { const v = document.getElementById('view'); return { text: (v.innerText || '').slice(0, 200), state: !!v.querySelector('.ds-state') }; })()`);
    ok(st.state && /غير موجود|not exist|not found/i.test(st.text), dead + ' -> clean unknown-route state: ' + st.text.slice(0, 60).replace(/\n/g, ' '));
    ok(browser.errors.length === before, dead + ' produced no console errors');
  }

  // ---- feature smoke ----
  const evRetry = async (expr) => { for (let i = 0; i < 3; i++) { try { return await ev(expr); } catch (e) { await sleep(1500); if (i === 2) throw e; } } };
  for (const route of ['home', 'library', 'flashcards', 'exams', 'ai', 'notes', 'settings', 'backup', 'anatomy']) { // anatomy last: WebGL renderer is heavy under shared-VM memory pressure
    const before = browser.errors.length;
    await evRetry(`location.hash = '#/${route}'`);
    await sleep(1400);
    const len = await evRetry(`(document.getElementById('view').innerText || '').length`);
    ok(len > 40, '#/' + route + ' renders (' + len + ' chars)');
    ok(browser.errors.length === before, '#/' + route + ' no console errors: ' + browser.errors.slice(before).join(' | '));
  }
  await ev(`location.hash = '#/settings'`);
  let settingsText = '';
  for (let i = 0; i < 10; i++) { await sleep(700); settingsText = await ev(`document.getElementById('view').innerText`); if (/v5\.257|5\.257/.test(settingsText)) break; }
  ok(!/السبورة \(رسم\)|Whiteboard \(drawing\)/.test(settingsText), 'settings offline table has no whiteboard row');
  ok(/v5\.257/.test(settingsText), 'settings shows v5.257');
  ok(browser.errors.length === 0, 'zero console errors in session A: ' + browser.errors.join(' | '));
} finally {
  await browser.close();
}

// ---- session B (fresh browser/profile): restore a pre-removal backup ----
const browser2 = await launchBrowser();
const ev2 = browser2.evaluate;
try {
  await browser2.setWidth(390);
  await browser2.navigate('http://apex.test/index.html');
  await browser2.waitFor(`!!(document.getElementById('view') && document.getElementById('view').children.length > 0 && !document.getElementById('boot'))`, 'APEX boot B');
  await sleep(1200);
  const ev = ev2; const browser = browser2;
  const backupPath = craftOldBackup();
  await ev(`location.hash = '#/backup'`);
  await sleep(1200);
  // restoreFlow uses pickFiles(): a transient input created on button click
  const clicked = await ev(`(() => { const b = [...document.querySelectorAll('#view button')].find((x) => /اختر ملف النسخة|Choose backup file/.test(x.textContent)); if (b) { b.click(); return b.textContent.trim().slice(0, 40); } return null; })()`);
  ok(!!clicked, 'restore button clicked: ' + clicked);
  await sleep(600);
  const doc = await browser.S('DOM.getDocument');
  const inputs = await browser.S('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: 'input[type=file]' });
  ok(inputs.result.nodeIds.length > 0, 'transient file input present (' + inputs.result.nodeIds.length + ')');
  // sandbox chrome cannot read host paths via setFileInputFiles; inject via DataTransfer instead
  await ev(`(async () => {
    const r = await fetch('apex-old-wb-backup-tmp.fubackup'); const buf = await r.arrayBuffer();
    const file = new File([buf], 'apex-old-wb-backup.fubackup', { type: 'application/zip' });
    const input = [...document.querySelectorAll('input[type=file]')].pop();
    const dt = new DataTransfer(); dt.items.add(file); input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(2500);
  const afterPick = await ev(`(() => document.body.innerText.slice(-700))()`);
  console.log('after file pick:', afterPick.replace(/\n/g, ' | '));
  const confirmShown = await ev(`(() => [...document.querySelectorAll('button')].some((b) => /استعادة|Restore/.test(b.textContent)))()`);
  ok(confirmShown, 'restore confirm shown for old backup (parse accepted)');
  await ev(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => /استعادة|Restore/.test(x.textContent)).pop(); if (b) b.click(); })()`);
  await sleep(4000);
  const restored = await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const card = await new Promise((res) => { const rq = db.transaction('cards').objectStore('cards').get('card-old'); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => res(null); });
    const stores = [...db.objectStoreNames]; db.close();
    return { cardRestored: !!card, wbStoreBack: stores.includes('whiteboards') };
  })()`);
  ok(restored.cardRestored, 'old backup card restored');
  ok(!restored.wbStoreBack, 'whiteboard data in old backup skipped (store not recreated)');

  // ---- living-trial still served ----
  const living = await ev(`(async () => { const r = await fetch('living-trial/index.html'); const t = await r.text(); return { status: r.status, len: t.length }; })()`);
  ok(living.status === 200 && living.len > 1000, 'living-trial page still served (' + living.status + ', ' + living.len + ' bytes)');

  ok(browser.errors.length === 0, 'zero console errors in session B: ' + browser.errors.join(' | '));
} finally {
  await browser2.close();
  try { const { rmSync } = await import('node:fs'); rmSync(join(root, 'apex-old-wb-backup-tmp.fubackup')); } catch { /* gone */ }
}
console.log(`\nwb-removal-v5257-e2e: pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
