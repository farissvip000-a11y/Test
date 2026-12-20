// v5.202 bundle: Zolai-in-APEX must work now. Instant boot FAB (was: lazy
// load after window load + idle, invisible for seconds/forever on failure),
// eager bridge load with honest tap-to-retry, init without waiting on IDB,
// reader shrinks instead of hiding the FAB, first-open token setup, unread
// reply badge + one poll/flush on return, transport-missing vs token-missing
// honesty, SW shell cache bypassing HTTP cache, SW-update reload banner,
// backup collect race (recovery finalizing mid-collect), version/boot gate.
// Headless: real index.html via Fetch interception (apex.test) + mocked
// GitHub Issues API — opens the panel, sends, syncs a reply for real.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../apex-decisive.js');
const T = require('../apex-zolai-transport.js');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const idx = readFileSync(join(root, 'index.html'), 'utf8');
const bridge = readFileSync(join(root, 'apex-bridge.js'), 'utf8');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

const gh = { issues: [], comments: {}, posts: 0, next: 7 };
async function launchBrowser() {
  const profile = `/tmp/apex-zolai202-${process.pid}-${Date.now()}`;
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
  const fulfill = (requestId, code, body, type) => S('Fetch.fulfillRequest', {
    requestId, responseCode: code,
    responseHeaders: [{ name: 'Content-Type', value: type || 'application/json' }, { name: 'Cache-Control', value: 'no-store' },
      { name: 'Access-Control-Allow-Origin', value: '*' },
      { name: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,PATCH,DELETE,OPTIONS' },
      { name: 'Access-Control-Allow-Headers', value: 'Authorization,Content-Type,Accept,X-GitHub-Api-Version' }],
    body: Buffer.from(body).toString('base64'),
  });
  chrome.stdio[4].on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const raw = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!raw.trim()) continue;
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; }
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '');
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const u = new URL(request.url);
          if (u.hostname === 'api.github.com') {
            const path = u.pathname;
            if (request.method === 'POST' && /\/issues$/.test(path)) {
              const data = JSON.parse(request.postData || '{}');
              const issue = { number: gh.next++, title: data.title, body: data.body };
              gh.issues.push(issue); gh.posts++;
              fulfill(requestId, 201, JSON.stringify(issue));
            } else if (/\/issues\/(\d+)\/comments$/.test(path)) {
              fulfill(requestId, 200, JSON.stringify(gh.comments[path.match(/\/issues\/(\d+)\//)[1]] || []));
            } else if (/\/issues$/.test(path)) {
              fulfill(requestId, 200, JSON.stringify(gh.issues));
            } else if (/\/repos\/[^/]+\/[^/]+$/.test(path)) {
              fulfill(requestId, 200, JSON.stringify({ private: true, has_issues: true, permissions: { push: true } }));
            } else fulfill(requestId, 404, JSON.stringify({ message: 'mock 404' }));
            continue;
          }
          const pathname = decodeURIComponent(u.pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[/\\])+/, ''));
          if (!existsSync(file)) { fulfill(requestId, 404, '', 'text/plain'); continue; }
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
  await S('Fetch.enable', { patterns: [{ urlPattern: 'https://apex.test/*' }, { urlPattern: 'https://api.github.com/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return { evaluate, errors, navigate: (url) => S('Page.navigate', { url }),
    // v5.202b: leaked ~5MB profiles filled the 512MB /tmp tmpfs (138 dirs),
    // IDB puts then failed with UnknownError and the queued send never
    // flushed — always remove the profile after the browser exits.
    close: async () => {
      try { chrome.kill('SIGKILL'); } catch {}
      await Promise.race([new Promise((r) => chrome.once('exit', r)), sleep(2000)]);
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
    } };
}

test('static: instant FAB, eager load, honest retry, SW freshness', () => {
  assert.ok(idx.includes("fab.id = 'zb-boot-fab'"), 'boot FAB in index');
  assert.ok(!idx.includes("addEventListener('load', schedule"), 'no window-load wait');
  assert.ok(idx.includes('timeout: 800'), 'idle bounded 800ms');
  assert.ok(idx.includes('&retry='), 'cache-busting retry');
  assert.ok(idx.includes('تعذّر تحميل مساعد زولاي'), 'honest FAB failure');
  assert.ok(idx.includes('zb-sw-update'), 'SW update reload banner');
  assert.ok(bridge.includes("getElementById('zb-boot-fab')"), 'bridge replaces boot FAB');
  assert.ok(bridge.includes('indexeddb-blocked'), 'IDB blocked rejects');
  assert.ok(bridge.includes('setTimeout(build, 1200)'), 'UI not hostage to IDB');
  assert.ok(!bridge.includes('requestIdleCallback(init'), 'init not idle-deferred');
  assert.ok(bridge.includes("fab.classList.toggle('zb-mini', reader"), 'reader shrinks FAB');
  assert.ok(bridge.includes('unreadReplies'), 'unread reply badge');
  assert.ok(bridge.includes('وحدة نقل زولاي لم تُحمّل'), 'transport-missing honesty');
  assert.ok(sw.includes("cache: 'reload'"), 'SW shell bypasses HTTP cache');
  assert.ok(idx.includes('sig(fresh) !== sig(stores.recordings)'), 'backup collect race re-read');
});

test('headless: FAB fast, panel opens, queued w/o token, mock send + sync reply', async () => {
  const browser = await launchBrowser();
  try {
    const t0 = Date.now();
    await browser.navigate('https://apex.test/index.html');
    let bootFabAt = null, fabAt = null;
    for (let i = 0; i < 80; i++) {
      await sleep(200);
      const s = await browser.evaluate(`({boot: !!document.getElementById('zb-boot-fab'), fab: !!document.querySelector('.zb-fab'), panel: !!document.querySelector('.zb-panel')})`).catch(() => ({}));
      if ((s.boot || s.fab) && bootFabAt === null) bootFabAt = Date.now() - t0;
      if (s.fab && s.panel) { fabAt = Date.now() - t0; break; }
    }
    assert.ok(bootFabAt !== null && bootFabAt < 6000, 'visible Zolai FAB fast: ' + bootFabAt + 'ms');
    assert.ok(fabAt !== null, 'bridge FAB+panel built');
    const out = await browser.evaluate(`(async () => {
      const r = { bootFabGone: !document.getElementById('zb-boot-fab') };
      window.confirm = () => true;
      document.querySelector('.zb-fab').click();
      await new Promise(x => setTimeout(x, 700));
      r.panelOpen = document.querySelector('.zb-panel').classList.contains('open');
      r.setupOpen = document.querySelector('.zb-set').classList.contains('open');
      r.configured0 = window.ApexBridge.mailboxConfigured();
      const ta = [...document.querySelectorAll('.zb-panel textarea')].find(t => t.placeholder.includes('سؤالك'));
      ta.value = 'سؤال اختبار زولاي 202';
      [...document.querySelectorAll('.zb-panel button')].find(x => x.textContent.trim() === 'اسأل زولاي').click();
      await new Promise(x => setTimeout(x, 1800));
      r.statusNoToken = window.ApexBridge._state.messages.filter(m => m.from === 'fariss').map(m => m.status);
      const tok = document.querySelector('.zb-set input[type=password]');
      tok.value = 'github_pat_TESTTOKEN202';
      [...document.querySelectorAll('.zb-set button')].find(x => x.textContent.trim() === 'حفظ البريد').click();
      await new Promise(x => setTimeout(x, 2500));
      r.configured1 = window.ApexBridge.mailboxConfigured();
      r.statusAfterSave = window.ApexBridge._state.messages.filter(m => m.from === 'fariss').map(m => m.status + ':' + (m.transportRef || ''));
      r.onLine=navigator.onLine; r.msgId = window.ApexBridge._state.messages.filter(m => m.from === 'fariss')[0].id;
      return r;
    })()`);
    // Condition wait, not a fixed sleep: the send must really happen, but
    // slow headless IDB/fetch must not flake the exactly-one assertion.
    for (let i = 0; i < 40 && gh.posts < 1; i++) await sleep(200);
    if (gh.posts >= 1 && !/^sent:/.test(out.statusAfterSave[0] || '')) {
      const again = await browser.evaluate(`({ configured1: window.ApexBridge.mailboxConfigured(),
        statusAfterSave: window.ApexBridge._state.messages.filter(m => m.from === 'fariss').map(m => m.status + ':' + (m.transportRef || '')) })`);
      out.configured1 = again.configured1; out.statusAfterSave = again.statusAfterSave;
    }
    await sleep(500); // duplicate-send window before the exactly-one check
    assert.equal(out.bootFabGone, true);
    assert.equal(out.panelOpen, true, 'panel opens on FAB click');
    assert.equal(out.setupOpen, true, 'setup auto-opens without token');
    assert.equal(out.configured0, false);
    assert.deepEqual(out.statusNoToken, ['queued'], 'honest queued without token');
    assert.equal(gh.posts, 1, 'exactly one mock Issue created after token save');
    assert.equal(out.configured1, true);
    assert.match(out.statusAfterSave[0], /^sent:7$/, 'sent with transport ref');
    assert.ok(!JSON.stringify(gh.issues).includes('TESTTOKEN202'), 'token never in Issue body');
    // Zolai replies as a marker comment; sync from the panel button.
    gh.comments['7'] = [{ id: 99, body: '<!-- apex-zolai-reply:' + out.msgId + ' -->\nرد زولاي التجريبي وصل داخل APEX' }];
    const out2 = await browser.evaluate(`(async () => {
      [...document.querySelectorAll('.zb-panel button')].find(x => x.textContent.trim() === 'مزامنة الردود').click();
      await new Promise(x => setTimeout(x, 2000));
      const st = window.ApexBridge._state;
      return { reply: st.messages.filter(m => m.from === 'zolai').map(m => m.text),
        orig: st.messages.filter(m => m.from === 'fariss').map(m => m.status),
        panelText: document.querySelector('.zb-panel').textContent.includes('رد زولاي التجريبي') };
    })()`);
    assert.deepEqual(out2.reply, ['رد زولاي التجريبي وصل داخل APEX']);
    assert.deepEqual(out2.orig, ['replied']);
    assert.equal(out2.panelText, true, 'reply rendered in panel');
    assert.deepEqual(browser.errors.filter(e => !/serviceWorker|SW registration/i.test(e)), [], 'zero page errors: ' + browser.errors.join(' | '));
    console.log('bootFabAt', bootFabAt, 'fabAt', fabAt);
  } finally { await browser.close(); }
});

test('version 5.202 + boot gate <300KB raw and gzip', () => {
  assert.equal(D.VERSION, '5.202');
  assert.equal(T.version, '5.202');
  assert.ok(idx.includes("APP_VERSION = '5.202'"));
  assert.ok(sw.includes('apex-27-v5.202'));
  // v5.202b hotfix cache-break (version stays 5.202): bridge + SW cache.
  assert.ok(idx.includes('apex-bridge.js?v=5.202b'), 'bridge cache-break');
  assert.ok(sw.includes("const CACHE = 'apex-27-v5.202b'"), 'SW cache-break');
  for (const m of ['apex-quality', 'apex-studio', 'apex-decisive',
    'apex-bridge', 'apex-zolai-transport', 'wb-anatomy'])
    assert.ok(idx.includes(m + '.js?v=5.202'), m);
  const size = (f) => statSync(join(root, f)).size;
  const raw = size('apex-studio.js') + size('apex-decisive.js');
  const gz = gzipSync(Buffer.concat([
    readFileSync(join(root, 'apex-studio.js')),
    readFileSync(join(root, 'apex-decisive.js'))])).length;
  assert.ok(raw < 300000, 'raw boot ' + raw);
  assert.ok(gz < 300000, 'gzip boot ' + gz);
  console.log('boot raw', raw, 'gzip', gz);
});
