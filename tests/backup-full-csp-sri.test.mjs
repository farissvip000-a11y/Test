// Full backup completeness (Zolai / audio / video / recordings / localStorage,
// secrets excluded) + tightened CSP + pinned SRI for Tesseract.
// Real index.html in headless Chromium via the shared CDP harness.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
// Fetch-intercept harness (apex.test), same pattern as gemini-p0-v5153:
// the sandboxed Chromium cannot reach a host HTTP server.
async function launchBrowser() {
  const profile = `/tmp/apex-backup-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0; let buf = ''; let SID = null;
  const pending = new Map(); const errors = []; const csp = [];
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
      if (m.method === 'Log.entryAdded' && /Content Security Policy|Refused to (load|execute|apply|connect)/i.test(m.params.entry.text)) csp.push(m.params.entry.text);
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
  await S('Fetch.enable', { patterns: [{ urlPattern: 'https://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return { evaluate, errors, csp, navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}
async function bootApp(browser) {
  await browser.navigate('https://apex.test/index.html');
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    const ready = await browser.evaluate(`typeof window.__r === 'function' && !!document.querySelector('#view')`).catch(() => false);
    if (ready) return;
  }
  throw new Error('APEX did not boot; errors: ' + browser.errors.slice(0, 5).join(' | '));
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = readFileSync(join(root, 'index.html'), 'utf8');

test('CSP: no wildcard script/connect, explicit origins only', () => {
  const csp = index.match(/Content-Security-Policy" content="([^"]*)"/)[1];
  const dir = (n) => (csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(n + ' ')) || '');
  assert.ok(!/(^|\s)https:(\s|$)/.test(dir('script-src')), 'script-src must not allow any https origin');
  assert.ok(!/(^|\s)https:(\s|$)/.test(dir('connect-src')), 'connect-src must not allow any https origin');
  assert.ok(!/(^|\s)wss:(\s|$)/.test(dir('connect-src')), 'connect-src must not allow any wss origin');
  assert.ok(!dir('script-src').includes("'unsafe-eval'"), 'unsafe-eval removed (wasm-unsafe-eval only)');
  for (const o of ['https://cdn.jsdelivr.net', 'https://js.puter.com', 'https://www.youtube.com'])
    assert.ok(dir('script-src').includes(o), 'script-src allows ' + o);
  for (const o of ['https://api.github.com', 'https://generativelanguage.googleapis.com', 'wss://generativelanguage.googleapis.com',
    'https://api.anthropic.com', 'https://openrouter.ai', 'https://text.pollinations.ai',
    'https://wobaxnxmjudswpsuxpcg.supabase.co', 'https://api.puter.com', 'https://cdn.jsdelivr.net'])
    assert.ok(dir('connect-src').includes(o), 'connect-src allows ' + o);
  assert.ok(dir('worker-src').includes('https://cdn.jsdelivr.net'), 'tesseract worker origin');
  assert.ok(dir('object-src').includes("'none'") && dir('base-uri').includes("'self'"));
});

test('SRI: Tesseract pinned to exact versions with sha384 integrity', () => {
  assert.ok(index.includes("tesseract.js@6.0.1/dist/tesseract.min.js"));
  assert.ok(index.includes("integrity: 'sha384-r1ru3tcf6FhnCFR4B7pIFG+BhFF9LlFtz/P1y4pblWn3AGs9y3lBx5SKLNf4+rED'"));
  assert.ok(index.includes("tesseract.js@5.1.1/dist/tesseract.min.js"));
  assert.ok(index.includes("integrity: 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F'"));
  assert.ok(index.includes('sc.integrity = src.integrity') && index.includes("sc.crossOrigin = 'anonymous'"));
  assert.ok(!index.includes('tesseract.js@6/dist'), 'unpinned @6 range gone');
});

test('full backup round-trip: side DBs + recording chunks + LS, secrets out', async () => {
  const browser = await launchBrowser();
  try {
    await bootApp(browser);
    const out = await browser.evaluate(`(async () => {
      const db = window.__r('js/database/db.js');
      const backup = window.__r('js/features/backup/backup.js');
      const fmt = window.__r('js/services/backup-format.js');
      const open = (name, stores) => new Promise((res, rej) => { const r = indexedDB.open(name, 1);
        r.onupgradeneeded = () => { for (const [s, o] of Object.entries(stores)) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, o.keyPath ? { keyPath: o.keyPath } : undefined); };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const put = (d, s, v, k) => new Promise((res, rej) => { const tx = d.transaction(s, 'readwrite'); k === undefined ? tx.objectStore(s).put(v) : tx.objectStore(s).put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
      const all = (d, s) => new Promise((res, rej) => { const rq = d.transaction(s, 'readonly').objectStore(s).getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
      const clear = (d, s) => new Promise((res, rej) => { const tx = d.transaction(s, 'readwrite'); tx.objectStore(s).clear(); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });

      // seed main DB: unfinished recording (chunks only, no blobId yet)
      await db.put('recordings', { id: 'rec_t1', status: 'unfinished', chunks: 2, name: 'lec' }, { validate: false });
      await db.put('blobs', { id: 'rc_rec_t1_c0', blob: new Blob(['chunk0'], { type: 'audio/webm' }), size: 6, type: 'audio/webm' }, { validate: false });
      await db.put('blobs', { id: 'rc_rec_t1_c1', blob: new Blob(['chunk1'], { type: 'audio/webm' }), size: 6, type: 'audio/webm' }, { validate: false });
      await db.put('blobs', { id: 'orphan_blob', blob: new Blob(['x']), size: 1, type: '' }, { validate: false });
      // seed side DBs
      const zb = await open('apex-bridge', { apex_bridge: { keyPath: 'id' } });
      await put(zb, 'apex_bridge', { id: 'msg1', kind: 'msg', from: 'zolai', text: 'رد زولاي', ts: 1 });
      await put(zb, 'apex_bridge', { id: 'meta', kind: 'meta', mailboxToken: 'ghp_SECRETSECRETSECRETSECRET', waNumber: '249000000000', mailboxRepo: 'farissvip000-a11y/apex-mailbox', seenReplies: ['a'] });
      const al = await open('apex-audiolec', { projects: { keyPath: 'id' }, audio: {} });
      await put(al, 'projects', { id: 'alp1', title: 'شرح', chapters: [{ title: 'c', script: 's', parts: [{ t: 'x', ok: true }] }] });
      await put(al, 'audio', new Blob(['AUDIOBYTES'], { type: 'audio/wav' }), 'alp1|0|0');
      const vt = await open('apex-videotr', { projects: { keyPath: 'id' }, terms: { keyPath: 'key' } });
      await put(vt, 'projects', { id: 'vt1', title: 'vid', segments: [{ id: 's1', text: 'hello', mt: 'مرحبا' }] });
      await put(vt, 'terms', { key: 'muscle', en: 'muscle', tr: 'عضلة' });
      localStorage.setItem('apex_ai_name', 'ابن سينا');
      localStorage.setItem('fariss_ai_key', 'AIzaSECRETSECRETSECRETSECRETSECRET');
      localStorage.setItem('apex_social_session', '{"access_token":"SECRET"}');
      localStorage.setItem('apex_social_verifier', 'VERIFIERSECRET');

      const collected = await backup.collect('all');
      const built = await fmt.buildBackup(collected, { scope: 'all' });
      const parsed = await fmt.parseBackup(built.bytes.buffer.slice(built.bytes.byteOffset, built.bytes.byteOffset + built.bytes.byteLength));
      const r = {};
      r.blobIds = parsed.blobIds.map((b) => b.id).sort();
    const recRow = (parsed.stores.recordings || []).find((x) => x.id === 'rec_t1');
    r.recStatus = recRow && recRow.status; r.recBlobId = recRow && recRow.blobId;
    r.collectedBlobs = collected.blobs.map((b) => b.id);
    r.dbBlobs = (await db.getAll('blobs')).map((b) => b.id);
    r.dbRec = (await db.getAll('recordings')).map((x) => x.id + ':' + x.status + ':' + (x.blobId || ''));
      r.zolai = parsed.extras.zolai;
      r.alProjects = parsed.extras['audiolec-projects'].length;
      r.vtProjects = parsed.extras['videotr-projects'].length;
      r.vtTerms = parsed.extras['videotr-terms'].length;
      r.ls = parsed.extras.localstorage;
      r.extraBlobs = parsed.extraBlobs.map((b) => b.key);
      r.audioText = await (await parsed.readExtraBlob(parsed.extraBlobs[0].path, 'audio/wav')).text();
      r.countsExtras = parsed.manifest.counts.extras;
      const everything = JSON.stringify(parsed.extras) + JSON.stringify(parsed.stores);
      r.secretLeak = /ghp_SECRET|AIzaSECRET|VERIFIERSECRET|249000000000|access_token/.test(everything);

      // wipe side data + LS, then restore extras (merge)
      await clear(zb, 'apex_bridge'); await clear(al, 'projects'); await clear(al, 'audio');
      await clear(vt, 'projects'); await clear(vt, 'terms');
      localStorage.removeItem('apex_ai_name');
      await backup.applyExtras(parsed, 'merge');
      r.afterZolai = (await all(zb, 'apex_bridge')).map((x) => x.id).sort();
      r.afterMeta = (await all(zb, 'apex_bridge')).find((x) => x.kind === 'meta');
      r.afterAl = (await all(al, 'projects')).length;
      r.afterAudio = await new Promise((res) => { const rq = al.transaction('audio', 'readonly').objectStore('audio').get('alp1|0|0'); rq.onsuccess = async () => res(rq.result ? await rq.result.text() : null); rq.onerror = () => res(null); });
      r.afterVt = (await all(vt, 'projects')).length;
      r.afterLsName = localStorage.getItem('apex_ai_name');
      r.afterLsKeyKept = localStorage.getItem('fariss_ai_key') !== null; // restore must not delete device secrets

      // old-format backup (no extras): replace must NOT wipe side data
      const oldBuilt = await fmt.buildBackup({ stores: { notes: [] }, blobs: [] }, { scope: 'notes' });
      const oldParsed = await fmt.parseBackup(oldBuilt.bytes.buffer.slice(oldBuilt.bytes.byteOffset, oldBuilt.bytes.byteOffset + oldBuilt.bytes.byteLength));
      await backup.applyExtras(oldParsed, 'replace');
      r.oldBackupKeptZolai = (await all(zb, 'apex_bridge')).length;
      zb.close(); al.close(); vt.close();
      return r;
    })()`);
    // v5.202: startup recovery may finalize the seeded recording before/during
    // collect — then chunks legitimately become one referenced blob. Either
    // form proves the audio is in the backup; neither form is data loss.
    assert.ok((out.blobIds.includes('rc_rec_t1_c0') && out.blobIds.includes('rc_rec_t1_c1'))
      || (out.recBlobId && out.blobIds.includes(out.recBlobId)),
      'unfinished recording audio backed up (chunks or finalized blob): ' + out.blobIds + ' rec=' + out.recStatus + '/' + out.recBlobId + ' collected=' + out.collectedBlobs + ' dbBlobs=' + out.dbBlobs + ' dbRec=' + out.dbRec);
    assert.ok(!out.blobIds.includes('orphan_blob'), 'orphan blobs still excluded');
    assert.equal(out.zolai.length, 2);
    assert.equal(out.alProjects, 1); assert.equal(out.vtProjects, 1); assert.equal(out.vtTerms, 1);
    assert.deepEqual(out.extraBlobs, ['alp1|0|0']);
    assert.equal(out.audioText, 'AUDIOBYTES');
    assert.ok(out.countsExtras >= 5, 'extras counted in manifest');
    assert.equal(out.ls.apex_ai_name, 'ابن سينا');
    assert.ok(!('fariss_ai_key' in out.ls) && !('apex_social_session' in out.ls) && !('apex_social_verifier' in out.ls), 'secret LS keys excluded');
    assert.equal(out.secretLeak, false, 'no secret value anywhere in backup payload');
    assert.deepEqual(out.afterZolai, ['meta', 'msg1']);
    assert.ok(!out.afterMeta.mailboxToken && !out.afterMeta.waNumber, 'meta restored without token/number');
    assert.equal(out.afterMeta.mailboxRepo, 'farissvip000-a11y/apex-mailbox');
    assert.equal(out.afterAl, 1); assert.equal(out.afterAudio, 'AUDIOBYTES'); assert.equal(out.afterVt, 1);
    assert.equal(out.afterLsName, 'ابن سينا');
    assert.equal(out.afterLsKeyKept, true);
    assert.equal(out.oldBackupKeptZolai, 2, 'old backup replace leaves side data untouched');
    assert.deepEqual(browser.csp, [], 'zero CSP violations on load: ' + browser.csp.join(' | '));
  } finally {
    await browser.close();
  }
});
