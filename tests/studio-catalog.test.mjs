// APEX v5.145 slice: BodyParts3D catalog, Studio Outputs, blind benchmark.
// Pure contracts + real headless-Chromium integration. No network to Google,
// no NotebookLM upload, no images sent anywhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import S from '../apex-studio.js';
import { spawn } from 'node:child_process';
import { existsSync as _existsSync, mkdirSync, readFileSync as _readFileSync } from 'node:fs';
import { extname, normalize } from 'node:path';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };


const root = join(dirname(fileURLToPath(import.meta.url)), '..');
async function launchBrowser() {
  const profile = `/tmp/apex-zolai-${process.pid}-${Date.now()}`;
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
          if (!_existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
          S('Fetch.fulfillRequest', { requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }, { name: 'Cache-Control', value: 'no-store' }],
            body: _readFileSync(file).toString('base64') });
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
    setMedia: (features) => S('Emulation.setEmulatedMedia', { features }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} },
  };
}

async function bootApp(browser, url) {
  await browser.navigate(url);
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    const ready = await browser.evaluate(`!!(window.ApexBridge && window.ApexZolai && document.querySelector('.zb-fab') && document.querySelectorAll('#bottomnav button').length === 5)`).catch(() => false);
    if (ready) return;
  }
  throw new Error('APEX bridge did not boot; browser errors: ' + browser.errors.slice(0, 5).join(' | '));
}


test('catalog: every offered subject has a real 1600px render on disk, size-capped', () => {
  const catalog = S.anatomyCatalog();
  assert.deepEqual(catalog.map((x) => x.id),
    ['rotator-cuff', 'heart', 'skull', 'spine', 'thorax', 'respiratory', 'digestive']);
  for (const subj of catalog) {
    for (const view of ['hero', 'diagram']) {
      const asset = S.anatomyAsset('B', view, subj.id);
      assert.equal(S.validateAnatomyImage(asset).valid, true, JSON.stringify(asset));
      assert.ok(Math.max(asset.width, asset.height) >= 1600, asset.id);
      assert.ok(asset.cropPct >= 55, asset.id);
      const file = join(root, asset.path);
      assert.ok(existsSync(file), asset.path);
      const bytes = statSync(file).size;
      assert.ok(bytes <= 700000, `${asset.id} ${bytes}`);
      if (asset.bytes) assert.equal(bytes, asset.bytes, asset.id);
      const head = readFileSync(file).subarray(0, 8);
      assert.deepEqual([...head], [137, 80, 78, 71, 13, 10, 26, 10], asset.id);
    }
    assert.ok(subj.sourceModels.every((m) => existsSync(join(root, m))), subj.id);
  }
  // Unknown subjects never invent anatomy (v5.165): no wrong-organ image.
  assert.equal(S.normalizeAnatomySubject('liver'), null);
  assert.equal(S.anatomyAsset('B', 'hero', 'liver'), null);
  assert.equal(S.anatomyAsset('B', 'hero').subject, 'rotator-cuff'); // omitted = default
  // Honest labels for packs without lung parenchyma / liver.
  assert.match(S.ANATOMY_SUBJECTS.respiratory.labelEn, /Bronchial tree/);
  assert.match(S.ANATOMY_SUBJECTS.digestive.labelEn, /Digestive tract/);
  // Manifest agrees with the catalog and stays lazy (not in SW critical shell).
  const manifest = JSON.parse(readFileSync(join(root, 'anatomy/ppt-assets/manifest.json'), 'utf8'));
  assert.equal(manifest.assets.length, 20);
  const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
  assert.ok(!/CRITICAL = \[[^\]]*ppt-assets/.test(sw), 'ppt assets must stay out of the critical shell');
  assert.match(sw, /ppt-assets/, 'SW runtime-caches fetched ppt assets for offline reuse');
});

const source = {
  id: 'shoulder', kind: 'pdf', title: 'Shoulder lecture',
  pages: [
    'The rotator cuff: supraspinatus, infraspinatus, teres minor and subscapularis stabilize the humeral head. Supraspinatus initiates abduction in the first 15 degrees.',
    'Impingement: narrowing of the subacromial space causes pain during overhead activity. The painful arc occurs between 60 and 120 degrees of abduction.',
    'الضفيرة العضدية تنشأ من الجذور الرقبية الخامس إلى الصدري الأول وتغذي الطرف العلوي كاملًا.',
  ],
};
const chunks = S.chunkSource(source);
const registry = { chunks };

test('studio outputs: five kinds, cited, approval-gated, no external send', () => {
  for (const kind of ['report', 'summary', 'flashcards', 'questions', 'mindmap']) {
    const out = S.buildStudioOutput({ kind, chunks, registry, title: 'Shoulder' });
    assert.equal(out.valid, true, kind + ' ' + JSON.stringify(out.errors));
    assert.equal(out.status, 'awaiting-approval');
    assert.equal(out.requiresApproval, true);
    assert.equal(out.autoExecute, false);
    assert.equal(out.externalSend, false);
    assert.ok(out.items.length >= 1, kind);
    assert.ok(out.items.every((i) => i.citation && i.citation.label), kind);
    assert.equal(S.validateStudioOutput(out, registry).valid, true, kind);
    const approved = S.approveStudioOutput(out);
    assert.equal(approved.status, 'approved');
    assert.ok(['deck+cards', 'questions', 'note'].includes(approved.savePlan));
    assert.equal(S.rejectStudioOutput(out).status, 'rejected');
  }
  const q = S.buildStudioOutput({ kind: 'questions', chunks, registry });
  assert.ok(q.items.every((i) => i.options.length >= 2 && i.options[i.correct]));
  // No chunks -> no invented output.
  assert.equal(S.buildStudioOutput({ kind: 'summary', chunks: [] }).valid, false);
  // Invented citation is rejected by validation.
  const bad = S.buildStudioOutput({ kind: 'summary', chunks, registry });
  bad.items[0].citation = { sourceId: 'ghost', chunkId: 'ghost#c0', title: 'Ghost', locator: { page: 99 }, label: 'Ghost — p. 99' };
  assert.equal(S.validateStudioOutput(bad, registry).valid, false);
});

test('blind benchmark: packet prepared, superiority refused until complete', () => {
  let run = S.createBenchmarkRun({ seed: 'test-seed', sourceIds: ['shoulder'] });
  assert.equal(run.externalUpload, false);
  assert.equal(run.superiorityClaim, false);
  assert.match(S.benchmarkPacket(run), /Blind benchmark/);
  let result = S.scoreBenchmark(run);
  assert.equal(result.superiorityClaim, false);
  assert.match(result.verdict, /Inconclusive/);
  // Partial scoring still refuses.
  const scores = {}; S.BENCHMARK_CRITERIA.forEach((c) => { scores[c.id] = 10; });
  run = S.recordBenchmarkScore(run, 'A', 'summary', scores, 5);
  assert.equal(S.scoreBenchmark(run).superiorityClaim, false);
  // Complete blind scoring with samples and margin allows a claim.
  for (const label of ['A', 'B']) {
    for (const task of S.BENCHMARK_TASKS) {
      const sc = {}; S.BENCHMARK_CRITERIA.forEach((c) => { sc[c.id] = label === 'A' ? 9 : 7; });
      run = S.recordBenchmarkScore(run, label, task.id, sc, task.minSamples);
    }
  }
  result = S.scoreBenchmark(run);
  assert.equal(result.superiorityClaim, true);
  assert.equal(result.winner, run.blindLabels.A);
  assert.equal(result.margin, 2);
  // Packet files on disk stay in sync with the code definitions.
  const tasks = JSON.parse(readFileSync(join(root, 'benchmarks/notebooklm-blind/tasks.json'), 'utf8'));
  assert.equal(tasks.tasks.length, S.BENCHMARK_TASKS.length);
  assert.equal(tasks.criteria.reduce((a, c) => a + c.weight, 0), 100);
  assert.match(readFileSync(join(root, 'benchmarks/notebooklm-blind/README.md'), 'utf8'), /Nothing is uploaded/);
});

test('browser: catalog PPTX embeds heart render; filled search shows studio outputs and saves only after approval', async (t) => {
  const browser = await launchBrowser();
  t.after(async () => { await browser.close(); });
  await bootApp(browser, 'http://apex.test/index.html#/home');
  const pptx = await browser.evaluate(`(async () => {
    const pw = window.__r('js/services/pptx-writer.js');
    const blob = await pw.buildPptx([
      { layout:'title', title:'القلب', subtitle:'Heart', notes:'هدف' },
      { layout:'bullets', title:'البطين', bullets:['البطين الأيسر يضخ إلى الأورطي'], pg:[1], notes:'اشرح' }
    ], { templateMode:'B', title:'القلب', anatomy:{ subject:'heart', view:'hero' }, sourceId:'docH', sourceTitle:'محاضرة القلب', sourceKind:'pdf', JSZip: window.JSZip });
    const zip = await window.JSZip.loadAsync(await blob.arrayBuffer());
    const media = [];
    for (const name of Object.keys(zip.files).filter((n) => n.startsWith('ppt/media/') && !n.endsWith('/'))) {
      const b = new Uint8Array(await zip.file(name).async('arraybuffer'));
      media.push({ name, size: b.length, width: (b[16]<<24)|(b[17]<<16)|(b[18]<<8)|b[19], height: (b[20]<<24)|(b[21]<<16)|(b[22]<<8)|b[23] });
    }
    const slides = (await Promise.all(Object.keys(zip.files).filter((n) => /^ppt\\/slides\\/slide\\d+\\.xml$/.test(n)).map((n) => zip.file(n).async('string')))).join(' ');
    return { media, hasHeartAlt: slides.includes('BodyParts3D Heart'), hasAttribution: slides.includes('BodyParts3D © DBCLS'),
      transitions: (slides.match(/<p:transition/g) || []).length };
  })()`);
  assert.ok(pptx.media.some((m) => m.width === 1600 && m.height === 1400 && m.size > 100000), JSON.stringify(pptx.media));
  assert.ok(pptx.hasHeartAlt && pptx.hasAttribution && pptx.transitions >= 3, JSON.stringify(pptx));

  // Seed a filled, indexed source and drive the real search UI.
  await browser.evaluate(`(async () => {
    const db = window.__r('js/database/db.js'); const now = Date.now();
    await db.put('documents', { id:'doc-heart', name:'محاضرة القلب', kind:'pdf', subjectId:null, blobId:'blob-heart', size:456, created:now, updated:now });
    await db.put('search_index', { id:'doc-heart', sig:'v1|blob-heart|456|pdf', name:'محاضرة القلب', kind:'pdf',
      pages:['البطين الأيسر: يضخ الدم إلى الشريان الأورطي عبر الصمام الأورطي. جدار البطين الأيسر أسمك من الأيمن لأنه يضخ ضد مقاومة جهازية عالية.'],
      err:false, at:now });
    return true;
  })()`);
  await browser.navigate('http://apex.test/index.html#/search?q=' + encodeURIComponent('البطين'));
  await sleep(2500);
  const ui = await browser.evaluate(`(async () => {
    const view = document.getElementById('view');
    const btns = [...view.querySelectorAll('button')].map((b) => b.textContent.trim());
    const summaryBtn = [...view.querySelectorAll('button')].find((b) => b.textContent.trim() === 'ملخص');
    if (!summaryBtn) return { ok:false, btns: btns.slice(0, 30), text: view.innerText.slice(0, 600) };
    summaryBtn.click();
    await new Promise((r) => setTimeout(r, 800));
    const modal = [...document.querySelectorAll('.modal')].find((m) => m.innerText.includes('بانتظار موافقتك')) || document.querySelector('.modal');
    const modalText = modal ? modal.innerText : '';
    const db = window.__r('js/database/db.js');
    const notesBefore = (await db.getAll('notes')).length;
    const approve = [...modal.querySelectorAll('button')].find((b) => b.textContent.includes('موافقة وحفظ'));
    if (!approve) return { ok:false, modalText: modalText.slice(0, 600) };
    approve.click();
    await new Promise((r) => setTimeout(r, 1000));
    const notes = await db.getAll('notes');
    const stats = await db.getAll('stats');
    return { ok:true, modalText: modalText.slice(0,400), modalHasCitation: modalText.includes('محاضرة القلب'), modalAwaiting: modalText.includes('بانتظار موافقتك'),
      notesBefore, notesAfter: notes.length,
      studioNotes: notes.filter((n) => (n.tags || []).includes('studio-output')).length,
      executed: stats.filter((x) => String(x.key).startsWith('studio-output:') && x.value.status === 'executed').length,
      overflow: document.documentElement.scrollWidth > innerWidth + 1 };
  })()`);
  assert.equal(ui.ok, true, JSON.stringify(ui));
  assert.ok(ui.modalHasCitation && ui.modalAwaiting, JSON.stringify(ui));
  assert.equal(ui.notesAfter, ui.notesBefore + 1, JSON.stringify(ui));
  assert.equal(ui.studioNotes, 1);
  assert.equal(ui.executed, 1);
  assert.equal(ui.overflow, false);
});
