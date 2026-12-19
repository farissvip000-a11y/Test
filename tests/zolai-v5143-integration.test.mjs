// APEX v5.145 Zolai/P0/P1 integration battery.
// Runs the real index.html + apex-bridge.js in headless Chromium. Files are
// served through CDP Fetch interception at apex.test because this sandbox
// blocks localhost navigation. Gemini is mocked at the app AI boundary; no
// network calls to Google and no real keys are used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

async function launchBrowser() {
  const profile = `/tmp/apex-zolai-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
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
  return { evaluate, errors, navigate: (url) => S('Page.navigate', { url }), close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}

async function bootApp(browser, url) {
  await browser.navigate(url);
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    const ready = await browser.evaluate(`!!(window.ApexBridge && window.ApexZolai && document.querySelector('.zb-fab'))`).catch(() => false);
    if (ready) return;
  }
  throw new Error('APEX bridge did not boot; browser errors: ' + browser.errors.slice(0, 5).join(' | '));
}

test('v5.145 Zolai wiring: validation, dedupe, idempotency, approval, recovery, links', async (t) => {
  const url = 'http://apex.test/index.html';
  const browser = await launchBrowser();
  t.after(async () => { await browser.close(); });

  await bootApp(browser, url);

  const setup = await browser.evaluate(`(() => {
    window.__confirmMessages = [];
    window.__confirmAnswer = true;
    window.confirm = (msg) => { window.__confirmMessages.push(String(msg)); return window.__confirmAnswer; };
    window.__geminiCalls = 0;
    const mockAI = {
      getKey: () => 'dummy-key-one,dummy-key-two',
      gemKeyList: (raw) => String(raw || '').split(',').map((k) => k.trim()).filter(Boolean),
      getModel: () => 'gemini-2.5-flash',
      extractJson: (text) => { try { return JSON.parse(text); } catch { return null; } },
      gemFetch: async (rawKeys, request) => request(String(rawKeys).split(',')[0].trim()),
      callGemini: async ({ prompt, json }) => {
        window.__geminiCalls++;
        await new Promise((r) => setTimeout(r, 80));
        if (String(prompt).includes('EXEC_PAYLOAD')) return '<script>window.__xss=1</' + 'script>شرح';
        if (String(prompt).includes('HUGE_PAYLOAD')) return 'x'.repeat(200001);
        if (json) return JSON.stringify([{ front: 'Integration Q?', back: 'Integration A' }]);
        return 'شرح آمن من Gemini';
      },
    };
    const originalRequire = window.__r;
    window.__r = (name) => name === 'js/services/ai-generate.js' ? mockAI : originalRequire(name);
    window.__mockAI = mockAI;
    return {
      version: window.ApexZolai.version,
      hierarchy: window.ApexZolai.policy.hierarchy,
      routeCards: window.ApexZolai.routeTask({ type: 'cards' }).route,
      routePlan: window.ApexZolai.routeTask({ op: 'set_plan' }).route,
      attribution: window.ApexZolai.attributionLabel('gemini-via-zolai'),
    };
  })()`);
  assert.equal(setup.version, '5.145');
  assert.deepEqual(setup.hierarchy, ['fariss', 'zolai', 'gemini', 'local_logic']);
  assert.equal(setup.routeCards, 'gemini');
  assert.equal(setup.routePlan, 'owner');
  assert.match(setup.attribution, /Gemini/);

  // Real runGeminiTask path rejects executable and oversized output.
  const rejected = await browser.evaluate(`(async () => {
    const out = {};
    for (const [name, prompt] of [['exec', 'EXEC_PAYLOAD'], ['huge', 'HUGE_PAYLOAD']]) {
      try {
        await window.ApexBridge.runGeminiTask({ title: name, prompt, want: 'explanation' });
        out[name] = 'accepted';
      } catch (e) { out[name] = String(e.message || e); }
    }
    out.xss = window.__xss || 0;
    return out;
  })()`);
  assert.match(rejected.exec, /قابلًا للتنفيذ|مرفوض/);
  assert.match(rejected.huge, /أكبر من الحد الآمن/);
  assert.equal(rejected.xss, 0);

  // Double executeTask invocation for the same record calls Gemini once.
  const doubleTap = await browser.evaluate(`(async () => {
    window.__geminiCalls = 0;
    const rec = { id: 'gtask_double_' + Date.now(), kind: 'gtask', ts: Date.now(), status: 'pending', from: 'fariss',
      task: { title: 'double tap', prompt: 'اشرح العصب', want: 'explanation', system: '' } };
    window.ApexBridge._state.tasks.push(rec);
    const results = await Promise.all([window.ApexBridge.executeTask(rec), window.ApexBridge.executeTask(rec)]);
    return { calls: window.__geminiCalls, status: rec.status, results };
  })()`);
  assert.equal(doubleTap.calls, 1);
  assert.equal(doubleTap.status, 'done');

  // Proposal idempotency through the real applyProposal + IndexedDB path.
  const proposal = await browser.evaluate(`(async () => {
    const unique = 'Idempotent Q ' + Date.now() + '?';
    const raw = { type: 'create_cards', deck: 'Zolai Integration', cards: [{ front: unique, back: 'A' }] };
    window.__confirmAnswer = true;
    window.__confirmMessages = [];
    const first = await window.ApexBridge.applyProposal(raw);
    const second = await window.ApexBridge.applyProposal(raw);
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const cards = await new Promise((res, rej) => { const rq = db.transaction('cards').objectStore('cards').getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
    return { first, second, count: cards.filter((c) => c.fields && c.fields.front === unique).length, confirms: window.__confirmMessages };
  })()`);
  assert.equal(proposal.count, 1);
  assert.match(String(proposal.second), /مطبق مسبقًا/);
  assert.match(proposal.confirms.join('\\n'), /1 بطاقة/);

  // set_plan confirmation shows the real block count; refusal writes nothing.
  const plan = await browser.evaluate(`(async () => {
    const topic = 'PlanTopic' + Date.now();
    const raw = { type: 'set_plan', days: [
      { offset: 0, blocks: [{ type: 'cards', min: 20, topic }, { type: 'mcq', min: 25, topic }] },
      { offset: 1, blocks: [{ type: 'read', min: 30, topic }] },
    ] };
    const countTasks = async () => {
      const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const tasks = await new Promise((res, rej) => { const rq = db.transaction('tasks').objectStore('tasks').getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
      return tasks.filter((x) => String(x.title || '').includes(topic)).length;
    };
    window.__confirmAnswer = false;
    window.__confirmMessages = [];
    const refused = await window.ApexBridge.applyProposal(raw);
    const afterRefusal = await countTasks();
    const refusalConfirm = window.__confirmMessages.join('\\n');
    window.__confirmAnswer = true;
    const applied = await window.ApexBridge.applyProposal(raw);
    const afterApply = await countTasks();
    const reapplied = await window.ApexBridge.applyProposal(raw);
    const afterReapply = await countTasks();
    return { refused, afterRefusal, refusalConfirm, applied, afterApply, reapplied, afterReapply };
  })()`);
  assert.equal(plan.refused.ok, false);
  assert.equal(plan.afterRefusal, 0);
  assert.match(plan.refusalConfirm, /3 بلوك/);
  assert.equal(plan.afterApply, 3);
  assert.equal(plan.afterReapply, 3);
  assert.match(String(plan.reapplied), /مطبق مسبقًا/);

  // Hostile media links are rejected in the real import/render path.
  const links = await browser.evaluate(`(async () => {
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', text: 'hostile links', proposals: [], media: [
      { kind: 'image', title: 'proto-relative', url: '//evil.example/x.png' },
      { kind: 'image', title: 'credentials', url: 'https://user:pass@evil.example/x.png' },
      { kind: 'file', title: 'javascript', url: 'javascript:alert(1)' },
      { kind: 'image', title: 'safe', url: 'icon-192.png' },
    ] });
    await window.ApexBridge.importReplyText(payload);
    await new Promise((r) => setTimeout(r, 300));
    const msg = window.ApexBridge._state.messages[window.ApexBridge._state.messages.length - 1];
    return {
      accepted: (msg.media || []).map((m) => m.title),
      rejected: msg.mediaRejected || [],
      safe: window.ApexBridge.Pure.safeLinkUrl('https://example.com/a.png'),
      blocked: ['//evil.example/x', 'https://user:pass@evil.example/x', 'javascript:alert(1)', 'data:text/html;base64,PHNjcmlwdD4=']
        .map((u) => window.ApexBridge.Pure.safeLinkUrl(u).ok),
    };
  })()`);
  assert.deepEqual(links.accepted, ['safe']);
  assert.equal(links.rejected.length, 3);
  assert.equal(links.safe.ok, true);
  assert.deepEqual(links.blocked, [false, false, false, false]);

  // A Gemini task left running by an app close recovers as retryable, not stuck.
  const stuck = await browser.evaluate(`(async () => {
    const id = 'gtask_stuck_' + Date.now();
    const db = await new Promise((res, rej) => { const r = indexedDB.open('apex-bridge', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => {
      const tx = db.transaction('apex_bridge', 'readwrite');
      tx.objectStore('apex_bridge').put({ id, kind: 'gtask', ts: Date.now(), status: 'running', from: 'fariss',
        task: { title: 'stuck', prompt: 'x', want: 'explanation', system: '' } });
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
    await window.ApexBridge.loadState();
    const rec = window.ApexBridge._state.tasks.find((x) => x.id === id);
    return rec ? { status: rec.status, error: rec.error } : null;
  })()`);
  assert.equal(stuck.status, 'failed');
  assert.match(stuck.error, /أعد المحاولة/);

  // Durable task recovery: register, flush, reload, and verify restoration.
  const taskId = await browser.evaluate(`(async () => {
    const id = 'recover_' + Date.now();
    const submitted = window.ApexZolai.submitTask({ id, type: 'cards', text: 'recover me' });
    await window.ApexZolai.flushTasks();
    return { id, route: submitted.route, state: submitted.task.state };
  })()`);
  assert.equal(taskId.route, 'gemini');
  assert.ok(['analyzing', 'offline_unavailable'].includes(taskId.state), taskId.state);

  await bootApp(browser, url);
  for (let i = 0; i < 40; i++) {
    const ready = await browser.evaluate(`!!(window.ApexZolai && window.ApexZolai.tasks[${JSON.stringify(taskId.id)}])`).catch(() => false);
    if (ready) break;
    await sleep(500);
  }
  const recovered = await browser.evaluate(`(() => {
    const task = window.ApexZolai.tasks[${JSON.stringify(taskId.id)}];
    return task ? { state: task.state, route: task.route, history: task.history } : null;
  })()`);
  assert.ok(recovered, 'task was not recovered after reload');
  assert.ok(['queued', 'offline_unavailable'].includes(recovered.state), recovered.state);
  assert.equal(recovered.route, 'gemini');
  assert.ok(recovered.history.some((h) => h.recovered));

  // Source-level identity and secret-name checks (values are never printed).
  const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');
  const bridge = readFileSync(join(root, 'apex-bridge.js'), 'utf8');
  const quality = readFileSync(join(root, 'apex-quality.js'), 'utf8');
  const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
  assert.match(indexHtml, /APP_VERSION = '5\.145'/);
  assert.doesNotMatch(indexHtml, /\?v=5\.139/);
  assert.match(indexHtml, /data-blocked-link/);
  assert.match(bridge, /window\.ApexZolai/);
  assert.doesNotMatch(quality, /\bLIVE_WS_KEY\b|\bLIVE_WS_TOKEN\b/);
  assert.match(sw, /apex-27-v5\.145/);
});
