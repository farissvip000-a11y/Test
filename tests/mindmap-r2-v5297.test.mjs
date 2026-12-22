// mindmap-r2-v5297.test.mjs — APEX v5.297 R2 stabilization (deputy prompt):
// overview viewport at 360/390/430, touch-only editing, relation audit,
// 10 linked 3D nodes + unavailable/corrupt/duplicate, viewer «＋ خريطة»
// before visiting maps, offline edit/save/export/import, round-trip
// hardening, 100/250/500 perf with numbers. Headless Chromium, Fetch
// interception on http://apex.test (same harness as mindmap-v5296).
// Screenshots: MM_R2_SHOTS=/path/dir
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
const SHOTS = process.env.MM_R2_SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

async function launchBrowser() {
  const profile = `/tmp/apex-mm-r2-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=460,920', 'about:blank',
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
    close: async () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } },
  };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(350); }
  throw new Error('timeout: ' + label + ' errors=' + browser.errors.slice(0, 4).join(' | '));
}
async function shot(name) {
  if (!SHOTS) return;
  const r = await browser.S('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(SHOTS, name), Buffer.from(r.result.data, 'base64'));
  console.log('SHOT', join(SHOTS, name));
}
// Real touch tap (CDP touch events) at the center of the element matched
// by a JS expression returning an element.
async function tapExpr(expr, label) {
  const pt = await ev(`(() => { const e = (${expr}); if (!e) return null;
    if (e.classList && e.classList.contains('amm-node'))
      document.querySelector('.amm-canvas').scrollIntoView({ block: 'start' });
    else e.scrollIntoView({ block: 'center' });
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; })()`);
  if (!pt) throw new Error('tap target not found: ' + label);
  await sleep(550);
  const pt2 = await ev(`(() => { const e = (${expr}); if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const p = pt2 || pt;
  await browser.S('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
  await sleep(80);
  await browser.S('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(350);
  return pt;
}
const tapBtn = (scope, text) => tapExpr(
  `[...document.querySelectorAll('${scope} button')].find(b => b.textContent.includes(${JSON.stringify(text)}))`,
  scope + ' ' + text);

try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/index.html');
  await waitFor('boot', `document.querySelectorAll('#bottomnav button').length === 6`);
  for (let i = 0; i < 6; i++) {
    const acted = await ev(`(() => { const m = document.querySelector('.modal-back'); if (!m) return false;
      const btns = [...m.querySelectorAll('button')];
      const b = btns.find(x => /تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent)) || btns[btns.length - 1];
      if (b) { b.click(); return true; } return false; })()`);
    if (!acted) break; await sleep(700);
  }
  await sleep(600);
  await ev(`document.documentElement.style.scrollBehavior = 'auto';
    document.body.style.scrollBehavior = 'auto';`);
  const baselineErrors = browser.errors.length;
  if (baselineErrors) console.log('BASELINE errors:', browser.errors.slice(0, 5));

  // ===== 4b. Viewer «＋ خريطة» BEFORE visiting maps section =====
  ok('mindmap module not loaded at boot (lazy, initial +0)', await ev(`!window.ApexMindMap`));
  await ev(`(() => {
    if (!window.ApexAnatomyOverlay) window.ApexAnatomyOverlay = {};
    window.__origState = window.ApexAnatomyOverlay.state;
    window.ApexAnatomyOverlay.state = () => ({ fjs: ['FJ3259'], ens: ['femur'] });
    const head = document.createElement('div');
    head.className = 'axo-head'; head.id = 'fake-axo-head';
    head.style.cssText = 'position:fixed;top:60px;left:10px;z-index:99999;background:#fff;padding:6px';
    document.body.append(head);
  })()`);
  await waitFor('bootstrap button injected', `!!document.querySelector('#fake-axo-head .amm-axo-btn')`, 10000);
  ok('«＋ خريطة» injected into viewer header without visiting maps', true);
  ok('module still not loaded before tap', await ev(`!window.ApexMindMap`));
  await tapExpr(`document.querySelector('#fake-axo-head .amm-axo-btn')`, 'axo map btn');
  await waitFor('add-to-map dialog', `!!document.querySelector('.amm-dialog')`, 20000);
  ok('tap lazily loads module + opens add dialog', await ev(`!!window.ApexMindMap`));
  await tapBtn('.amm-dialog', 'إنشاء خريطة');
  await sleep(1200);
  const fromViewer = await ev(`(async () => {
    const maps = await window.ApexMindMap._test.listMaps();
    const m = maps.find(x => x.root.fj === 'FJ3259');
    document.getElementById('fake-axo-head')?.remove();
    return { count: maps.length, found: !!m, title: m && m.title };
  })()`);
  console.log('fromViewer:', JSON.stringify(fromViewer));
  ok('structure added from viewer as new map center (FJ3259)', fromViewer.found);

  // go to maps list
  await ev(`location.hash = '#/mindmap'`);
  await waitFor('maps list', `!!document.querySelector('.amm-card-main')`);

  // ===== 1. Template overview at 360/390/430 =====
  await tapExpr(`[...document.querySelectorAll('.amm-card-main')].find(x => x.textContent.includes('Derivatives'))`, 'template card');
  await waitFor('template editor', `window.ApexMindMap._test.state() && window.ApexMindMap._test.state().nodes === 71`);
  await sleep(800);
  for (const w of [360, 390, 430]) {
    await browser.setViewport(w, 844);
    await sleep(300);
    await ev(`window.ApexMindMap._test.overviewFit()`);
    await sleep(500);
    const view = await ev(`(() => {
      const canvas = document.querySelector('.amm-canvas').getBoundingClientRect();
      const node = (t) => [...document.querySelectorAll('.amm-node')].find(e => e.getAttribute('aria-label') === t);
      const rect = (t) => { const r = node(t).getBoundingClientRect();
        return { l: r.left, r: r.right, t: r.top, b: r.bottom, cx: r.left + r.width / 2, cy: r.top + r.height / 2, h: r.height }; };
      const inside = (x) => x.l >= canvas.left - 1 && x.r <= canvas.right + 1 && x.t >= canvas.top - 1 && x.b <= canvas.bottom + 1;
      const rootR = rect('Derivatives of the three germ layers');
      return {
        scale: window.ApexMindMap._test.state().scale,
        labeled: document.querySelectorAll('.amm-node:not(.dot)').length,
        dots: document.querySelectorAll('.amm-node.dot').length,
        ectoIn: inside(rect('Ectoderm')), mesoIn: inside(rect('Mesoderm')), endoIn: inside(rect('Endoderm')),
        rootIn: inside(rootR),
        rootOffX: Math.abs(rootR.cx - (canvas.left + canvas.width / 2)) / canvas.width,
        rootOffY: Math.abs(rootR.cy - (canvas.top + canvas.height / 2)) / canvas.height,
        branchH: rect('Ectoderm').h,
        hOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        hint: document.querySelector('.amm-hint').textContent
      };
    })()`);
    console.log('OVERVIEW', w, JSON.stringify(view));
    ok(`overview ${w}px root+3 branches fully inside canvas`, view.rootIn && view.ectoIn && view.mesoIn && view.endoIn);
    ok(`overview ${w}px center near middle`, view.rootOffX < 0.15 && view.rootOffY < 0.2,
      `offX=${view.rootOffX} offY=${view.rootOffY}`);
    ok(`overview ${w}px only root+branches labeled (LOD), rest dots`, view.labeled === 4 && view.dots === 67,
      `labeled=${view.labeled} dots=${view.dots}`);
    ok(`overview ${w}px no horizontal overflow`, !view.hOverflow);
    await shot(`mindmap-r2-template-${w}.png`);
  }
  await browser.setViewport(390, 844);
  await ev(`window.ApexMindMap._test.overviewFit()`);
  await sleep(500);

  // fit-all + center-on-selected reliability after random pan/zoom
  await ev(`window.ApexMindMap._test.setViewport(2.5, -1400, 900)`);
  await sleep(300);
  await tapExpr(`document.querySelector('.amm-tools button[aria-label="عرض الخريطة كلها"]')`, 'fit all');
  await sleep(600);
  const fitAll = await ev(`(() => {
    const canvas = document.querySelector('.amm-canvas').getBoundingClientRect();
    const centers = [...document.querySelectorAll('.amm-node')].map(e => {
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    const inside = centers.filter(c => c.x >= canvas.left - 2 && c.x <= canvas.right + 2 &&
      c.y >= canvas.top - 2 && c.y <= canvas.bottom + 2).length;
    return { scale: window.ApexMindMap._test.state().scale, inside, total: centers.length };
  })()`);
  console.log('FITALL', JSON.stringify(fitAll));
  ok('fit-to-screen shows all 71 node centers', fitAll.inside === 71 && fitAll.total === 71);
  await ev(`(() => { const T = window.ApexMindMap._test;
    const meso = T.currentMap().root.children.find(c => c.text === 'Mesoderm');
    T.select(meso.id); })()`);
  await tapExpr(`document.querySelector('.amm-tools button[aria-label="توسيط العقدة المحددة"]')`, 'center selected');
  await sleep(500);
  const centered = await ev(`(() => {
    const canvas = document.querySelector('.amm-canvas').getBoundingClientRect();
    const e = [...document.querySelectorAll('.amm-node')].find(x => x.getAttribute('aria-label') === 'Mesoderm');
    const r = e.getBoundingClientRect();
    return { dx: Math.abs(r.left + r.width / 2 - (canvas.left + canvas.width / 2)),
             dy: Math.abs(r.top + r.height / 2 - (canvas.top + canvas.height / 2)),
             scale: window.ApexMindMap._test.state().scale,
             labeled: document.querySelectorAll('.amm-node:not(.dot)').length };
  })()`);
  console.log('CENTERED', JSON.stringify(centered));
  ok('center-on-selected centers Mesoderm + zooms to readable', centered.dx < 30 && centered.dy < 30 && centered.scale >= 0.9);
  ok('zoom reveals deeper labels progressively (LOD)', centered.labeled > 4, 'labeled=' + centered.labeled);

  // ===== 3. Relation audit: template =====
  const audit = await ev(`(() => {
    const T = window.ApexMindMap._test;
    const tpl = T.templateGermLayers();
    let rel = 0, src = 0, unv = 0, total = 0;
    const w = (n, d) => { if (d > 0) { total++;
      if (n.relation === 'Derivative of') rel++;
      if (n.relSource && n.relSource.includes('student notes')) src++;
      if (T.relStatusOf(n) === 'unverified') unv++; }
      n.children.forEach(c => w(c, d + 1)); };
    w(tpl.root, 0);
    return { total, rel, src, unv };
  })()`);
  console.log('TEMPLATE AUDIT', JSON.stringify(audit));
  ok('template: all 70 relations typed Derivative of + source + unverified',
    audit.total === 70 && audit.rel === 70 && audit.src === 70 && audit.unv === 70);
  const panelAudit = await ev(`(() => {
    const T = window.ApexMindMap._test;
    const ecto = T.currentMap().root.children.find(c => c.text === 'Ectoderm');
    T.select(ecto.id);
    return document.querySelector('.amm-panel').textContent;
  })()`);
  ok('panel shows ⚠ unverified + source for template relation',
    panelAudit.includes('غير موثّقة') && panelAudit.includes('student notes'));
  ok('unverified badge visible on branch node', await ev(
    `[...document.querySelectorAll('.amm-node')].some(e => e.getAttribute('aria-label') === 'Ectoderm' && e.querySelector('.amm-badge.warn'))`));

  // ===== 2. Touch-only editing on a small map =====
  const smallId = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const map = T.createMap('Touch test', T.createNode('Femur'));
    T.addNode(map, map.root.id, 'Head', { relation: 'Part of', relSource: 'my notes', relStatus: 'student-notes' });
    await T.saveMap(map);
    await T.openEditor(map.id);
    return map.id;
  })()`);
  await sleep(700);
  // tap Head node to select (touch)
  await tapExpr(`[...document.querySelectorAll('.amm-node')].find(e => e.getAttribute('aria-label') === 'Head')`, 'head node');
  ok('touch tap selects node', await ev(
    `document.querySelector('.amm-panel h3').textContent === 'Head'`));
  const vpBefore = await ev(`window.ApexMindMap._test.state()`);
  // add child via panel (touch) + fill form
  await tapBtn('.amm-panel', '＋ ابن');
  await waitFor('child dialog', `!!document.querySelector('.amm-dialog')`);
  await ev(`(() => {
    const d = document.querySelector('.amm-dialog');
    const inputs = d.querySelectorAll('input');
    inputs[0].value = 'Fovea capitis';
    d.querySelector('textarea').value = 'Pit for ligamentum teres';
    const sels = d.querySelectorAll('select');
    sels[0].value = 'Part of';
    inputs[2].value = 'Sameh Doss lower limb';
    sels[1].value = 'checked';
  })()`);
  await tapBtn('.amm-dialog', 'حفظ');
  await sleep(600);
  let touchState = await ev(`(() => { const T = window.ApexMindMap._test;
    const m = T.currentMap(); const head = m.root.children[0];
    const fov = head.children[0];
    return { nodes: T.countNodes(m.root), fov: fov && { text: fov.text, desc: fov.desc, rel: fov.relation,
      src: fov.relSource, status: fov.relStatus }, log: (m.changeLog || []).length,
      save: document.querySelector('.amm-save').textContent }; })()`);
  console.log('TOUCH ADD', JSON.stringify(touchState));
  ok('touch add child with desc/relation/source/checked status',
    touchState.nodes === 3 && touchState.fov?.desc.includes('ligamentum') &&
    touchState.fov?.src.includes('Sameh') && touchState.fov?.status === 'checked');
  const vpAfter = await ev(`window.ApexMindMap._test.state()`);
  ok('viewport NOT reset after node edit',
    Math.abs(vpAfter.scale - vpBefore.scale) < 0.001 &&
    Math.abs(vpAfter.tx - vpBefore.tx) < 1 && Math.abs(vpAfter.ty - vpBefore.ty) < 1,
    JSON.stringify({ vpBefore, vpAfter }));
  // sibling via touch (Fovea selected after add)
  await tapBtn('.amm-panel', '＋ أخ');
  await waitFor('sibling dialog', `!!document.querySelector('.amm-dialog')`);
  await ev(`document.querySelector('.amm-dialog input').value = 'Neck'`);
  await tapBtn('.amm-dialog', 'حفظ');
  await sleep(500);
  // edit Neck: rename + desc via touch
  await tapBtn('.amm-panel', '✎ تحرير');
  await waitFor('edit dialog', `!!document.querySelector('.amm-dialog')`);
  await ev(`(() => { const d = document.querySelector('.amm-dialog');
    d.querySelector('input').value = 'Neck of femur';
    d.querySelector('textarea').value = 'Between head and shaft'; })()`);
  await tapBtn('.amm-dialog', 'حفظ');
  await sleep(500);
  // change relation via panel select to Custom + custom text
  await ev(`(() => { const sel = document.querySelector('.amm-panel select');
    sel.value = 'Custom'; sel.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(400);
  await ev(`(() => { const inp = [...document.querySelectorAll('.amm-panel input')]
    .find(i => i.getAttribute('aria-label') === 'علاقة مخصصة');
    inp.value = 'Connects head to shaft';
    inp.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(400);
  touchState = await ev(`(() => { const T = window.ApexMindMap._test; const m = T.currentMap();
    const head = m.root.children[0];
    return { kids: head.children.map(c => c.text),
      neck: head.children.find(c => c.text === 'Neck of femur'),
      log: m.changeLog.map(c => c.field) }; })()`);
  console.log('TOUCH EDIT', JSON.stringify(touchState));
  ok('touch sibling + edit name/desc + custom relation',
    touchState.kids.includes('Neck of femur') &&
    touchState.neck.desc.includes('Between') &&
    touchState.neck.relation === 'Custom' &&
    touchState.neck.relationCustom === 'Connects head to shaft');
  ok('change log records add/text/relation changes',
    touchState.log.includes('add') && touchState.log.includes('text') && touchState.log.includes('relation'));
  // collapse / expand Head via touch
  await tapExpr(`[...document.querySelectorAll('.amm-node')].find(e => e.getAttribute('aria-label') === 'Head')`, 'head again');
  await tapBtn('.amm-panel', 'طي الفرع');
  await sleep(400);
  const collapsedCount = await ev(`document.querySelectorAll('.amm-node').length`);
  await tapBtn('.amm-panel', 'فرد الفرع');
  await sleep(400);
  const expandedCount = await ev(`document.querySelectorAll('.amm-node').length`);
  ok('touch collapse/expand branch', collapsedCount === 2 && expandedCount === 4,
    `collapsed=${collapsedCount} expanded=${expandedCount}`);
  // delete Neck with confirm (touch), then undo/redo via bar
  await ev(`(() => { const T = window.ApexMindMap._test;
    const neck = T.currentMap().root.children[0].children.find(c => c.text === 'Neck of femur');
    T.select(neck.id); T.centerOn(neck.id); })()`);
  await sleep(600);
  await tapExpr(`[...document.querySelectorAll('.amm-node')].find(e => e.getAttribute('aria-label') === 'Neck of femur')`, 'neck node');
  await ev(`document.querySelector('.amm-canvas').scrollIntoView({ block: 'start' })`);
  await sleep(400);
  await shot('mindmap-r2-touch-edit-390.png');
  await tapBtn('.amm-panel', '🗑 حذف');
  await waitFor('delete confirm', `!!document.querySelector('.amm-dialog')`);
  ok('delete asks confirmation even for leaf', await ev(
    `document.querySelector('.amm-dialog').textContent.includes('Neck of femur')`));
  await tapBtn('.amm-dialog', 'حذف');
  await sleep(500);
  ok('touch delete removes node', await ev(`window.ApexMindMap._test.state().nodes === 3`));
  await tapExpr(`document.querySelector('.amm-tools button[aria-label="تراجع"]')`, 'undo');
  await sleep(400);
  ok('undo restores deleted node', await ev(`window.ApexMindMap._test.state().nodes === 4`));
  await tapExpr(`document.querySelector('.amm-tools button[aria-label="إعادة"]')`, 'redo');
  await sleep(400);
  ok('redo deletes again', await ev(`window.ApexMindMap._test.state().nodes === 3`));
  await tapExpr(`document.querySelector('.amm-tools button[aria-label="تراجع"]')`, 'undo2');
  await sleep(400);
  // touch targets + overflow at widths
  for (const w of [360, 390, 430]) {
    await browser.setViewport(w, 844);
    await sleep(250);
    const layout = await ev(`(() => ({
      hOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      smallBtns: [...document.querySelectorAll('.amm-panel .amm-btn, .amm-tools .amm-icon-btn')]
        .filter(b => b.getBoundingClientRect().height < 40).length
    }))()`);
    ok(`editor ${w}px no h-overflow, touch targets >=40px`, !layout.hOverflow && layout.smallBtns === 0,
      JSON.stringify(layout));
  }
  await browser.setViewport(390, 844);
  await sleep(300);
  // viewport persistence: center on Head (saves), reopen, restored
  await ev(`(() => { const T = window.ApexMindMap._test;
    const head = T.currentMap().root.children[0];
    T.select(head.id); T.centerOn(head.id); })()`);
  await sleep(1600); // viewport save debounce + flush
  const vpSaved = await ev(`window.ApexMindMap._test.state()`);
  await ev(`window.ApexMindMap._test.openEditor(${JSON.stringify(smallId)})`);
  await sleep(900);
  const vpRestored = await ev(`window.ApexMindMap._test.state()`);
  console.log('VP', JSON.stringify({ vpSaved, vpRestored }));
  ok('manual pan/zoom viewport restored on reopen',
    Math.abs(vpRestored.scale - vpSaved.scale) < 0.02 &&
    Math.abs(vpRestored.tx - vpSaved.tx) < 3 && Math.abs(vpRestored.ty - vpSaved.ty) < 3);

  // ===== 3b. Femur fixture audit (tibia classified) =====
  const femurAudit = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const find = async (q) => (await T.searchStructures(q, 10)).find(h => h.en === q);
    const femur = await find('femur'); const tibia = await find('tibia');
    const src = 'BodyParts3D 4.0 overlay index (identity); relation from student notes';
    const map = T.createMap('Femur', T.createNode(femur.en,
      { fj: femur.fj, en: femur.en, side: femur.side, sys: femur.sys }));
    const head = T.addNode(map, map.root.id, 'Head', { relation: 'Part of', relSource: src, relStatus: 'unverified' });
    T.addNode(map, head.id, 'Fovea capitis', { relation: 'Part of', relSource: src, relStatus: 'unverified' });
    const shaft = T.addNode(map, map.root.id, 'Shaft', { relation: 'Part of', relSource: src, relStatus: 'unverified' });
    T.addNode(map, shaft.id, 'Linea aspera', { relation: 'Part of', relSource: src, relStatus: 'unverified' });
    const cond = T.addNode(map, map.root.id, 'Condyles', { relation: 'Part of', relSource: src, relStatus: 'unverified' });
    T.addNode(map, cond.id, 'Medial condyle', { relation: 'Part of', relSource: src, relStatus: 'unverified' });
    T.addNode(map, cond.id, 'Lateral condyle', { relation: 'Part of', relSource: src, relStatus: 'unverified' });
    const tib = T.addNode(map, map.root.id, tibia.en,
      { fj: tibia.fj, en: tibia.en, side: tibia.side, sys: tibia.sys,
        relation: 'Connected to', relSource: src, relStatus: 'unverified',
        relNote: 'Articulates with femur at the knee joint — NOT part of the femur' });
    await T.saveMap(map);
    let typed = 0, sourced = 0, total = 0;
    const w = (n, d) => { if (d > 0) { total++; if (n.relation) typed++; if (n.relSource) sourced++; }
      n.children.forEach(c => w(c, d + 1)); };
    w(map.root, 0);
    return { mapId: map.id, total, typed, sourced, tibiaRel: tib.relation, tibiaNote: tib.relNote };
  })()`);
  console.log('FEMUR AUDIT', JSON.stringify(femurAudit));
  ok('femur map: every relation typed + sourced; tibia = Connected to (not Part of) with note',
    femurAudit.typed === femurAudit.total && femurAudit.sourced === femurAudit.total &&
    femurAudit.tibiaRel === 'Connected to' && /NOT part/.test(femurAudit.tibiaNote));

  // ===== 4. Ten linked 3D nodes =====
  const ten = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const names = ['femur','tibia','fibula','patella','humerus','radius','ulna','scapula','clavicle','sacrum'];
    const structs = [];
    for (const q of names) structs.push((await T.searchStructures(q, 10)).find(h => h.en === q));
    const map = T.createMap('Ten bones', T.createNode(structs[0].en,
      { fj: structs[0].fj, en: structs[0].en, side: structs[0].side, sys: structs[0].sys }));
    for (const st of structs.slice(1))
      T.addNode(map, map.root.id, st.en,
        { fj: st.fj, en: st.en, side: st.side, sys: st.sys, relation: 'Connected to', relStatus: 'unverified' });
    await T.saveMap(map);
    await T.openEditor(map.id);
    return { mapId: map.id, fjs: structs.map(x => x.fj), names: structs.map(x => x.en) };
  })()`);
  await sleep(800);
  console.log('TEN', JSON.stringify(ten));
  ok('10 structures resolved to stable FJ ids', ten.fjs.every(f => /^FJ\d+$/.test(f)) && new Set(ten.fjs).size === 10);
  await ev(`(() => { window.__summonCalls = [];
    if (!window.ApexAnatomyOverlay) window.ApexAnatomyOverlay = {};
    window.__origSummon = window.ApexAnatomyOverlay.summon;
    window.ApexAnatomyOverlay.summon = (fj) => window.__summonCalls.push(fj); })()`);
  for (let i = 0; i < 10; i++) {
    await ev(`(() => { const T = window.ApexMindMap._test;
      const nodes = []; const w = (n) => { nodes.push(n); n.children.forEach(w); };
      w(T.currentMap().root); T.select(nodes[${i}].id); })()`);
    await sleep(150);
    await tapBtn('.amm-panel', 'عرض 3D');
    await sleep(150);
  }
  const summonCalls = await ev(`window.__summonCalls`);
  console.log('SUMMON', JSON.stringify(summonCalls));
  ok('10/10 nodes summon viewer with correct FJ in order',
    JSON.stringify(summonCalls) === JSON.stringify(ten.fjs));
  const beforeLastSummon = await ev(`window.ApexMindMap._test.state()`);
  await tapBtn('.amm-panel', 'عرض 3D');
  await sleep(300);
  const afterSummon = await ev(`window.ApexMindMap._test.state()`);
  ok('return from viewer: selection + viewport + map preserved',
    afterSummon.nodes === 10 && afterSummon.selectedId === beforeLastSummon.selectedId &&
    Math.abs(afterSummon.scale - beforeLastSummon.scale) < 0.001 &&
    Math.abs(afterSummon.tx - beforeLastSummon.tx) < 1 &&
    Math.abs(afterSummon.ty - beforeLastSummon.ty) < 1,
    JSON.stringify({ beforeLastSummon, afterSummon }));
  // unavailable + corrupt + duplicate link
  const unavail = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const map = T.currentMap();
    const ghost = T.addNode(map, map.root.id, 'Ghost structure',
      { fj: 'FJ999999', en: 'Ghost structure', relation: 'Part of' });
    T.refreshLinkStatus(map);
    T.select(ghost.id);
    const panel = document.querySelector('.amm-panel').textContent;
    const hasSummon = [...document.querySelectorAll('.amm-panel .amm-btn')]
      .some(b => b.textContent.includes('عرض 3D'));
    let corruptErr = '';
    try { T.importJSON(JSON.stringify({ kind: 'apex-mindmap', schemaVersion: 1,
      map: { id: 'bad-fj', title: 'x', root: { id: 'r', text: 'Root', fj: '!!bad!!', children: [] } } })); }
    catch (e) { corruptErr = e.message; }
    return { status: ghost.linkStatus, panel, hasSummon, corruptErr };
  })()`);
  console.log('UNAVAIL', JSON.stringify(unavail));
  ok('absent structure: kept + "3D structure unavailable", no summon, no silent substitute',
    unavail.status === 'unavailable' && unavail.panel.includes('3D structure unavailable') && !unavail.hasSummon);
  ok('corrupt FJ import rejected in Arabic', /فاسد|رُفض/.test(unavail.corruptErr), unavail.corruptErr);
  // duplicate link via editor dialog (explicit second tap)
  await ev(`(() => { const T = window.ApexMindMap._test;
    const free = T.addNode(T.currentMap(), T.currentMap().root.id, 'Free node', { relation: 'Part of' });
    window.__freeId = free.id; T.select(free.id); })()`);
  await sleep(300);
  await tapBtn('.amm-panel', 'ربط ببنية 3D');
  await waitFor('link dialog', `!!document.querySelector('.amm-dialog')`);
  await ev(`(() => { const inp = document.querySelector('.amm-dialog input[type="search"]');
    inp.value = 'tibia'; inp.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor('tibia result', `[...document.querySelectorAll('.amm-dialog .amm-result')].some(b => b.textContent.includes('tibia'))`, 15000);
  await tapExpr(`[...document.querySelectorAll('.amm-dialog .amm-result')].find(b => b.textContent.startsWith('tibia'))`, 'tibia result');
  await tapBtn('.amm-dialog', 'ربط');
  await sleep(400);
  const dupWarn = await ev(`document.querySelector('.amm-dialog') ?
    document.querySelector('.amm-dialog').textContent : ''`);
  ok('duplicate 3D link warns before linking', dupWarn.includes('مرتبطة أصلًا'), dupWarn.slice(0, 120));
  await tapBtn('.amm-dialog', 'ربط');
  await sleep(500);
  ok('explicit second tap links duplicate', await ev(
    `window.ApexMindMap._test.findNode(window.ApexMindMap._test.currentMap().root, window.__freeId).node.fj === ${JSON.stringify(ten.fjs[1])}`));

  // ===== 5+6. Offline edit/save/export/import + hardening + round-trip =====
  const offline = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const before = (await T.listMaps()).length;
    let fetchCalls = 0;
    const origFetch = window.fetch;
    window.fetch = () => { fetchCalls++; return Promise.reject(new Error('offline')); };
    const out = { before };
    try {
      const map = T.createMap('Offline map', T.createNode('Offline center',
        { desc: 'made offline', color: '#e4572e' }));
      const kid = T.addNode(map, map.root.id, 'Offline kid',
        { relation: 'Custom', relationCustom: 'Feeds into', desc: 'kid desc',
          color: '#17a398', relSource: 'offline notes', relStatus: 'student-notes',
          relNote: 'note here', fj: 'FJ3259', en: 'femur', side: 'left', sys: 'skeleton' });
      map.viewport = { cx: 12, cy: -34, scale: 1.1 };
      T.logChange(map, kid.id, 'add', '', 'Offline kid', 'offline notes');
      await T.saveMap(map);
      out.mapId = map.id;
      const json = T.exportJSON(map);
      const back = T.importJSON(json);
      const bk = back.root.children[0];
      out.roundTrip = back.title === 'Offline map' && bk.desc === 'kid desc' &&
        bk.color === '#17a398' && bk.relation === 'Custom' &&
        bk.relationCustom === 'Feeds into' && bk.relSource === 'offline notes' &&
        bk.relStatus === 'student-notes' && bk.relNote === 'note here' &&
        bk.fj === 'FJ3259' && back.root.desc === 'made offline' &&
        back.viewport && back.viewport.scale === 1.1 &&
        back.changeLog.length === 1;
      const svg = T.exportSVG(back);
      out.svgOk = svg.startsWith('<svg') && svg.includes('Offline center') && svg.includes('Offline kid');
      const png = await T.exportPNG(back);
      out.png = { type: png.type, size: png.size };
      // failures: corrupt / missing text / dup id / unsupported schema / huge
      out.errors = {};
      const tryImport = (label, text) => {
        try { T.importJSON(text); out.errors[label] = 'NO-ERROR'; }
        catch (e) { out.errors[label] = e.message; }
      };
      tryImport('corrupt', '{broken json');
      tryImport('missingText', JSON.stringify({ kind: 'apex-mindmap', schemaVersion: 1,
        map: { id: 'm1', title: 'x', root: { id: 'r', children: [] } } }));
      tryImport('dupId', JSON.stringify({ kind: 'apex-mindmap', schemaVersion: 1,
        map: { id: 'm2', title: 'x', root: { id: 'r', text: 'Root', children: [
          { id: 'r', text: 'Kid', children: [] }] } } }));
      tryImport('schema99', JSON.stringify({ kind: 'apex-mindmap', schemaVersion: 99,
        map: { id: 'm3', title: 'x', root: { id: 'r', text: 'Root', children: [] } } }));
      const bigKids = Array.from({ length: 2001 }, (_, i) => ({ id: 'k' + i, text: 'K' + i, children: [] }));
      tryImport('huge', JSON.stringify({ kind: 'apex-mindmap', schemaVersion: 1,
        map: { id: 'm4', title: 'x', root: { id: 'r', text: 'Root', children: bigKids } } }));
      out.after = (await T.listMaps()).length;
    } finally {
      window.fetch = origFetch;
    }
    out.fetchCalls = fetchCalls;
    return out;
  })()`);
  console.log('OFFLINE', JSON.stringify(offline));
  ok('offline: create/edit/save with zero network requests', offline.fetchCalls === 0 && !!offline.mapId);
  ok('round-trip JSON preserves desc/color/relation/custom/source/status/note/3D/viewport/log',
    offline.roundTrip === true);
  ok('SVG exports full map; PNG blob produced', offline.svgOk && offline.png.type === 'image/png' && offline.png.size > 1000,
    JSON.stringify(offline.png));
  ok('import failures are safe Arabic errors (corrupt/missing/dup/schema/huge)',
    Object.values(offline.errors).every(m => /رُفض|أكبر|أحدث/.test(m)),
    JSON.stringify(offline.errors));
  ok('failed imports never touch existing maps', offline.after === offline.before + 1,
    `before=${offline.before} after=${offline.after}`);

  // v5.296 legacy map (no desc/relSource/viewport/changeLog) opens + edits
  const legacy = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const legacyMap = { id: 'map-legacy-v5296', title: 'Legacy v5.296', schemaVersion: 1,
      createdAt: '2026-12-22T00:00:00.000Z', updatedAt: '2026-12-22T00:00:00.000Z',
      source: '', objective: '', note: '',
      root: { id: 'lr', text: 'Legacy center', children: [
        { id: 'lk', text: 'Legacy kid', relation: 'Part of', fj: 'FJ3259', en: 'femur',
          linkSource: 'BodyParts3D 4.0 overlay index', modelVersion: 'BodyParts3D 4.0',
          linkStatus: 'linked', children: [] }] } };
    await T.saveMap(JSON.parse(JSON.stringify(legacyMap)));
    await T.openEditor('map-legacy-v5296');
    const m = T.currentMap();
    return { nodes: T.countNodes(m.root), kidRel: m.root.children[0].relation,
      kidStatus: T.relStatusOf(m.root.children[0]) };
  })()`);
  await sleep(700);
  console.log('LEGACY', JSON.stringify(legacy));
  ok('v5.296 saved map opens losslessly (relation kept, status defaults unverified)',
    legacy.nodes === 2 && legacy.kidRel === 'Part of' && legacy.kidStatus === 'unverified');

  // reload (app close/reopen equivalent in harness; files = SW cache) + reopen offline map
  await browser.S('Page.reload', {});
  await waitFor('boot after reload', `document.querySelectorAll('#bottomnav button').length === 6`);
  await ev(`location.hash = '#/mindmap'`);
  await waitFor('mindmap after reload', `!!(window.ApexMindMap && document.querySelector('.amm'))`);
  const persisted = await ev(`(async () => {
    const T = window.ApexMindMap._test;
    const maps = await T.listMaps();
    const off = maps.find(m => m.title === 'Offline map');
    const leg = maps.find(m => m.id === 'map-legacy-v5296');
    return { total: maps.length, offNodes: off && T.countNodes(off.root),
      offKid: off && off.root.children[0].text, legNodes: leg && T.countNodes(leg.root) };
  })()`);
  console.log('PERSISTED', JSON.stringify(persisted));
  ok('offline-created + legacy maps survive app reopen, zero loss',
    persisted.offNodes === 2 && persisted.offKid === 'Offline kid' && persisted.legNodes === 2);

  // ===== 7. Performance 100/250/500 with numbers =====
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
      const ids = [];
      const w = (n) => { ids.push(n.id); n.children.forEach(w); };
      w(map.root);
      t0 = performance.now();
      for (let i = 0; i < 20; i++) T.select(ids[(i * 37) % ids.length]);
      const selectMs = (performance.now() - t0) / 20;
      t0 = performance.now();
      const json = T.exportJSON(map);
      const exportJsonMs = performance.now() - t0;
      t0 = performance.now();
      const svg = T.exportSVG(map);
      const exportSvgMs = performance.now() - t0;
      // pan/zoom frame stability: 45 rAF transform updates
      const world = document.querySelector('.amm-world');
      const frames = await new Promise((resolve) => {
        const deltas = []; let last = performance.now(); let i = 0;
        const step = (now) => {
          deltas.push(now - last); last = now;
          world.style.transform = 'translate(' + (100 + i * 3) + 'px,' + (80 + i) + 'px) scale(' + (0.5 + i * 0.01) + ')';
          if (++i < 45) requestAnimationFrame(step);
          else resolve(deltas.slice(1));
        };
        requestAnimationFrame(step);
      });
      t0 = performance.now();
      for (let i = 0; i < 120; i++) {
        world.style.transform = 'translate(' + i + 'px,' + i + 'px) scale(0.6)';
        void world.getBoundingClientRect().width;
      }
      const transformMs = (performance.now() - t0) / 120;
      frames.sort((a, b) => a - b);
      const frameAvg = frames.reduce((a, b) => a + b, 0) / frames.length;
      const frameP95 = frames[Math.floor(frames.length * 0.95)];
      const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null;
      const domNodes = document.querySelectorAll('.amm-node').length;
      await T.deleteMap(map.id);
      return { saveMs: Math.round(saveMs), renderMs: Math.round(renderMs),
        selectMs: Math.round(selectMs * 10) / 10,
        exportJsonMs: Math.round(exportJsonMs), exportSvgMs: Math.round(exportSvgMs),
        jsonKB: Math.round(json.length / 1024), svgKB: Math.round(svg.length / 1024),
        frameAvgMs: Math.round(frameAvg * 10) / 10, frameP95Ms: Math.round(frameP95 * 10) / 10,
        transformMs: Math.round(transformMs * 100) / 100,
        heapMB: mem, domNodes };
    })()`);
    console.log('PERF', size, JSON.stringify(perf));
    ok(`perf ${size}: render<3000ms select<100ms save<3000ms dom=${size}`,
      perf.renderMs < 3000 && perf.selectMs < 100 && perf.saveMs < 3000 && perf.domNodes === size,
      JSON.stringify(perf));
    ok(`perf ${size}: pan/zoom transform update < 16ms (frame deltas are headless-capped)`,
      perf.transformMs < 16, 'transformMs=' + perf.transformMs + ' frameP95=' + perf.frameP95Ms);
  }

  const newErrors = browser.errors.slice(baselineErrors);
  if (newErrors.length) console.log('NEW console errors:', newErrors.slice(0, 8));
  ok('zero new console errors', newErrors.length === 0, newErrors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
}
console.log(`mindmap-r2-v5297 checks pass=${pass} fail=${fail}`);
if (fail) process.exit(1);
