// mindmap-v5296.test.mjs — APEX v5.297 trial (R2; originally v5.296): Anatomy Mind Maps (خرائط التشريح).
// Real headless Chromium (390x844) with Fetch interception on http://apex.test
// (same harness pattern as tests/anatomy-studio-phone-e2e.mjs; the sandbox
// browser cannot reach a loopback server). Covers: main nav button, lazy
// load, anatomy search (femur -> FJ), 3-level branching + relations,
// IndexedDB persistence across reload, export->import round-trip, corrupt
// import rejection, duplicate-id handling, summon stub with correct FJ,
// germ-layers template node count, zero new console errors, and a
// 100/250/500-node performance probe.
// Screenshots: set MM_SHOTS=/path/dir to capture phone screenshots.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, extra); }
};
const SHOTS = process.env.MM_SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

async function launchBrowser() {
  const profile = `/tmp/apex-mindmap-test-${process.pid}-${Date.now()}`;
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
      if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\\/\\])+/, ''));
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
  return {
    S, evaluate, errors,
    navigate: (url) => S('Page.navigate', { url }),
    setViewport: (width, height = 844) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 1024 }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch { /* already gone */ } },
  };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(400); }
  throw new Error('timeout: ' + label + ' errors=' + browser.errors.slice(0, 4).join(' | '));
}
async function shot(name) {
  if (!SHOTS) return;
  const r = await browser.S('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(SHOTS, name), Buffer.from(r.result.data, 'base64'));
  console.log('SHOT', join(SHOTS, name));
}

try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/index.html');
  await waitFor('boot bottomnav', `document.querySelectorAll('#bottomnav button').length >= 5`);
  for (let i = 0; i < 6; i++) {
    const acted = await ev(`(() => { const m = document.querySelector('.modal-back'); if (!m) return false;
      const btns = [...m.querySelectorAll('button')];
      const b = btns.find(x => /تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent)) || btns[btns.length - 1];
      if (b) { b.click(); return true; } return false; })()`);
    if (!acted) break; await sleep(700);
  }
  await sleep(600);
  const baselineErrors = browser.errors.length;
  if (baselineErrors) console.log('BASELINE console errors (pre-mindmap):', browser.errors.slice(0, 5));

  // --- main nav button «خريطة» ---
  const nav = await ev(`(() => {
    const btns = [...document.querySelectorAll('#bottomnav button')];
    return btns.map(b => b.textContent.trim());
  })()`);
  console.log('bottomnav:', JSON.stringify(nav));
  ok('bottom nav has main خريطة button', nav.some((t) => t.includes('خريطة')));
  ok('mindmap module NOT loaded before first open (lazy)', await ev(`!window.ApexMindMap`));
  await shot('mindmap-a-home-nav.png');

  await ev(`(() => {
    const b = [...document.querySelectorAll('#bottomnav button')].find(x => x.textContent.includes('خريطة'));
    b.click();
  })()`);
  await sleep(1500);
  ok('route is #/mindmap', await ev(`location.hash.includes('mindmap')`));
  ok('mindmap module loaded lazily on open', await ev(`!!(window.ApexMindMap && window.ApexMindMap._test)`));
  ok('list screen shows خرائط التشريح + template', await ev(
    `document.getElementById('view').textContent.includes('خرائط التشريح') &&
     document.getElementById('view').textContent.includes('Derivatives of the three germ layers')`));

  // --- template: count + open ---
  const tplCount = await ev(`window.ApexMindMap._test.countNodes(window.ApexMindMap._test.templateGermLayers().root)`);
  console.log('template nodes:', tplCount);
  ok('germ-layers template has 71 nodes', tplCount === 71, 'got ' + tplCount);
  const tplMeta = await ev(`(() => { const t = window.ApexMindMap._test.templateGermLayers();
    return { source: t.source, objective: !!t.objective, note: !!t.note,
      rel: t.root.children[0].relation,
      names: (() => { const s = []; const w = (n) => { s.push(n.text); n.children.forEach(w); }; w(t.root); return s; })() }; })()`);
  ok('template metadata source/objective/note', /Fariss mind-map image 2026-12-22/.test(tplMeta.source) && tplMeta.objective && tplMeta.note);
  ok('template relation default Derivative of', tplMeta.rel === 'Derivative of');
  for (const name of ['Ectoderm', 'Neuroectoderm', 'Neural crest', 'Mesoderm', 'Somites', 'Sclerotome',
    'Septum transversum', 'Intraembryonic coelom', 'Endoderm', 'Epithelial lining', 'Gastrointestinal tract'])
    ok('template contains ' + name, tplMeta.names.includes(name));

  await ev(`(() => {
    const b = [...document.querySelectorAll('.amm-card-main')].find(x => x.textContent.includes('Derivatives'));
    b.click();
  })()`);
  await sleep(1800);
  const tplState = await ev(`window.ApexMindMap._test.state()`);
  console.log('template editor state:', JSON.stringify(tplState));
  ok('template opens in editor with 71 nodes', tplState && tplState.nodes === 71);
  ok('editor renders node elements', await ev(`document.querySelectorAll('.amm-node').length >= 60`));
  await shot('mindmap-b-germ-layers.png');

  // --- anatomy search femur -> FJ, bone-centered map, 3 levels, relations ---
  const bone = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const hits = await T.searchStructures('femur', 10);
    const femur = hits.find(h => h.en === 'femur');
    const tibiaHits = await T.searchStructures('tibia', 10);
    const tibia = tibiaHits.find(h => h.en === 'tibia');
    const map = T.createMap('Femur', T.createNode(femur.en,
      { fj: femur.fj, en: femur.en, side: femur.side, sys: femur.sys }));
    const head = T.addNode(map, map.root.id, 'Head', { relation: 'Part of' });
    T.addNode(map, head.id, 'Fovea capitis', { relation: 'Part of' });
    const shaft = T.addNode(map, map.root.id, 'Shaft', { relation: 'Part of' });
    T.addNode(map, shaft.id, 'Linea aspera', { relation: 'Part of' });
    const condyles = T.addNode(map, map.root.id, 'Condyles', { relation: 'Contains' });
    T.addNode(map, condyles.id, 'Medial condyle', { relation: 'Part of' });
    T.addNode(map, condyles.id, 'Lateral condyle', { relation: 'Part of' });
    if (tibia) T.addNode(map, map.root.id, tibia.en,
      { fj: tibia.fj, en: tibia.en, side: tibia.side, sys: tibia.sys, relation: 'Connected to' });
    await T.saveMap(map);
    return { mapId: map.id, femurFj: femur.fj, tibiaFj: tibia && tibia.fj,
      nodes: T.countNodes(map.root), rootLink: map.root.linkStatus,
      linkSource: map.root.linkSource, modelVersion: map.root.modelVersion };
  })()`);
  console.log('bone map:', JSON.stringify(bone));
  ok('search femur returns FJ id', /^FJ\d+$/.test(bone.femurFj), bone.femurFj);
  ok('bone map created with branches', bone.nodes >= 9, 'nodes=' + bone.nodes);
  ok('linked node carries linkSource/modelVersion/linkStatus',
    bone.linkSource === 'BodyParts3D 4.0 overlay index' && bone.modelVersion === 'BodyParts3D 4.0' && bone.rootLink === 'linked');

  await ev(`window.ApexMindMap._test.openEditor(${JSON.stringify(bone.mapId)})`);
  await sleep(1200);
  ok('bone editor open', await ev(`window.ApexMindMap._test.state().mapId === ${JSON.stringify(bone.mapId)}`));
  ok('linked node shows 3D badge', await ev(
    `[...document.querySelectorAll('.amm-node .amm-badge')].some(b => b.textContent === '3D')`));
  await shot('mindmap-c-bone-editor.png');

  // --- summon stub: correct FJ via panel button + API ---
  const summon = await ev(`(() => {
    const calls = [];
    window.__summonCalls = calls;
    if (!window.ApexAnatomyOverlay) window.ApexAnatomyOverlay = {};
    window.__origSummon = window.ApexAnatomyOverlay.summon;
    window.ApexAnatomyOverlay.summon = (fj) => calls.push(fj);
    const T = window.ApexMindMap._test;
    T.select(T.currentMap().root.id);
    const b = [...document.querySelectorAll('.amm-panel .amm-btn')].find(x => x.textContent.includes('3D'));
    if (b) b.click();
    return { calls, btnFound: !!b };
  })()`);
  ok('عرض 3D button summons overlay with correct FJ',
    summon.btnFound && summon.calls.length === 1 && summon.calls[0] === bone.femurFj,
    JSON.stringify(summon));

  // --- export -> import round-trip, corrupt, duplicate ---
  const rt = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const map = await T.getMap(${JSON.stringify(bone.mapId)});
    const json = T.exportJSON(map);
    const back = T.importJSON(json);
    const texts = (r) => { const s = []; const w = (n) => { s.push(n.text + '|' + (n.fj || '') + '|' + (n.relation || '')); n.children.forEach(w); }; w(r); return s; };
    let corrupt = '';
    try { T.importJSON('{not json'); } catch (e) { corrupt = e.message; }
    let evil = '';
    try { T.importJSON(JSON.stringify({ kind: 'apex-mindmap', schemaVersion: 1,
      map: { id: 'x', title: '<script>alert(1)</script>', root: { id: 'r', text: '<img src=x onerror=alert(1)>', children: [] } } })); }
    catch (e) { evil = 'threw:' + e.message; }
    const svg = T.exportSVG(map);
    return { same: JSON.stringify(texts(map.root)) === JSON.stringify(texts(back.root)),
      count: T.countNodes(back.root), corrupt, evil,
      svgOk: svg.startsWith('<svg') && svg.includes('Femur'),
      dupId: back.id === map.id };
  })()`);
  console.log('roundtrip:', JSON.stringify(rt));
  ok('export->import round-trip identical tree', rt.same && rt.count === bone.nodes);
  ok('corrupt import rejected with Arabic error', /رُفض|ليس/.test(rt.corrupt), rt.corrupt);
  ok('import keeps same map id (duplicate detection possible)', rt.dupId);
  ok('SVG export standalone', rt.svgOk);

  // --- persistence across reload ---
  await browser.S('Page.reload', {});
  await waitFor('boot after reload', `document.querySelectorAll('#bottomnav button').length >= 5`);
  await ev(`location.hash = '#/mindmap'`);
  await waitFor('mindmap after reload', `!!(window.ApexMindMap && document.querySelector('.amm'))`);
  const persisted = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const map = await T.getMap(${JSON.stringify(bone.mapId)});
    const maps = await T.listMaps();
    return { found: !!map, nodes: map && T.countNodes(map.root),
      rootFj: map && map.root.fj, total: maps.length };
  })()`);
  console.log('persisted:', JSON.stringify(persisted));
  ok('map persists in IndexedDB across reload',
    persisted.found && persisted.nodes === bone.nodes && persisted.rootFj === bone.femurFj);

  // --- performance probe 100/250/500 ---
  for (const size of [100, 250, 500]) {
    const perf = await ev(`(async () => {
      const T = window.ApexMindMap._test;
      const map = T.createMap('perf-${size}', T.createNode('Center'));
      let frontier = [map.root.id], made = 1;
      while (made < ${size}) {
        const next = [];
        for (const pid of frontier) {
          for (let i = 0; i < 4 && made < ${size}; i++, made++)
            next.push(T.addNode(map, pid, 'Node ' + made, { relation: 'Part of' }).id);
          if (made >= ${size}) break;
        }
        frontier = next;
      }
      let t0 = performance.now();
      await T.saveMap(map);
      const saveMs = performance.now() - t0;
      t0 = performance.now();
      await T.openEditor(map.id);
      const renderMs = performance.now() - t0;
      const someId = map.root.children[0].children[0].id;
      t0 = performance.now();
      T.select(someId);
      const selectMs = performance.now() - t0;
      const domNodes = document.querySelectorAll('.amm-node').length;
      await T.deleteMap(map.id);
      return { saveMs: Math.round(saveMs), renderMs: Math.round(renderMs),
        selectMs: Math.round(selectMs * 10) / 10, domNodes };
    })()`);
    console.log('PERF', size, JSON.stringify(perf));
    ok(`perf ${size} nodes render < 3000ms`, perf.renderMs < 3000, perf.renderMs + 'ms');
    ok(`perf ${size} nodes save < 3000ms`, perf.saveMs < 3000, perf.saveMs + 'ms');
    ok(`perf ${size} DOM nodes rendered`, perf.domNodes === size, 'dom=' + perf.domNodes);
  }

  const newErrors = browser.errors.slice(baselineErrors);
  if (newErrors.length) console.log('NEW console errors:', newErrors.slice(0, 8));
  ok('zero new console errors on mindmap open/edit', newErrors.length === 0,
    newErrors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
}
console.log(`mindmap-v5296/v5297 checks pass=${pass} fail=${fail}`);
if (fail) process.exit(1);
