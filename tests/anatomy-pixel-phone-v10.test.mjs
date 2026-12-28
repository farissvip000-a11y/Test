// APEX anatomy PIXEL phone test (390x844, headless Chromium/SwiftShader)
// after the clipAxis shader fix (FS used clipAxis undeclared -> whole
// program failed -> model invisible in every system).
// For each of the 13 systems: open it, screenshot the stage, measure the
// non-background pixel ratio (model actually visible, not just DOM),
// 0 labels before a real pointer tap, exactly 1 label after.
// Then: Layers button hide/show muscles, muscle peel + restore-all,
// saved view save/restore, plane buttons apply the real clip.
// Prints one JSON line per system + a summary; exits non-zero on any
// failure but never stops early, so every number is reported honestly.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

// Same harness pattern as tests/anatomy-studio-phone-e2e.mjs: the sandboxed
// Chromium cannot reach a 127.0.0.1 server, so files are served by CDP
// Fetch interception on http://apex.test/*.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
async function launchBrowser() {
  const profile = `/tmp/apex-pixel-v10-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0, buf = '', SID = null;
  const pending = new Map(); const events = { errors: [], csp: [] };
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
      if (m.method === 'Runtime.exceptionThrown') events.errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Log.entryAdded') {
        const e = m.params.entry;
        if (/Content Security Policy|Refused to (load|execute|apply|connect)/i.test(e.text)) events.csp.push(e.text);
        else if (e.level === 'error') events.errors.push('LOG: ' + e.text);
      }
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
  return { S, evaluate, events,
    setViewport: (width, height) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}

const SYSTEMS = ['skeleton', 'muscles', 'joints', 'cardiovascular', 'nervous',
  'digestive', 'respiratory', 'urinary', 'lymphatic', 'sensory', 'endocrine',
  'skin', 'lower-exact'];
const failures = [];
const check = (cond, msg) => { if (!cond) failures.push(msg); return !!cond; };

// --- minimal PNG decoder (8-bit RGB/RGBA, no interlace: Chromium shots) ---
function decodePng(buf) {
  assert(buf.readUInt32BE(0) === 0x89504e47, 'png magic');
  let off = 8, w = 0, h = 0, depth = 0, ctype = 0; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; ctype = data[9]; }
    if (type === 'IDAT') idat.push(data);
    off += 12 + len;
  }
  assert(depth === 8 && (ctype === 6 || ctype === 2), `png depth/type ${depth}/${ctype}`);
  const ch = ctype === 6 ? 4 : 3, stride = w * ch;
  const raw = inflateSync(Buffer.concat(idat));
  const px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const prev = y ? px.subarray((y - 1) * stride, y * stride) : null;
    const out = px.subarray(y * stride, (y + 1) * stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? out[i - ch] : 0, b = prev ? prev[i] : 0, c = prev && i >= ch ? prev[i - ch] : 0;
      let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[i] = v & 0xff;
    }
  }
  return { w, h, ch, px };
}

// Non-background ratio inside the stage. The stage background is a radial
// gradient/vignette, so a per-row edge-median "background" over-counts by
// ~30 points (measured: muscles hidden still read 30.54%). Honest method:
// diff against a baseline screenshot of the EMPTY stage (all parts hidden)
// taken in the same session/geometry; overlays cancel out. Crop skips top
// overlays (view buttons / orientation cube) and the bottom load pill.
let baselinePng = null;
function stagePixels(png) {
  if (baselinePng && baselinePng.w === png.w && baselinePng.h === png.h) {
    const { w, h, ch, px } = png, bp = baselinePng.px, bch = baselinePng.ch;
    const y0 = Math.min(100, Math.floor(h * 0.25)), y1 = h - 24, x0 = 8, x1 = w - 8;
    let nonBg = 0, total = 0; const colors = new Set();
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      total++;
      const i = (y * w + x) * ch, j = (y * w + x) * bch;
      const d = Math.max(Math.abs(px[i] - bp[j]), Math.abs(px[i + 1] - bp[j + 1]), Math.abs(px[i + 2] - bp[j + 2]));
      if (d > 14) { nonBg++; colors.add((px[i] >> 4) << 8 | (px[i + 1] >> 4) << 4 | (px[i + 2] >> 4)); }
    }
    return { ratio: +(100 * nonBg / total).toFixed(2), nonBg, total, colors: colors.size, w, h };
  }
  const { w, h, ch, px } = png;
  const y0 = Math.min(100, Math.floor(h * 0.25)), y1 = h - 24, x0 = 8, x1 = w - 8;
  let nonBg = 0, total = 0; const colors = new Set();
  const at = (x, y, k) => px[(y * w + x) * ch + k];
  for (let y = y0; y < y1; y++) {
    const bg = [0, 1, 2].map((k) => {
      const s = [];
      for (let x = 2; x < 11; x++) s.push(at(x, y, k));
      for (let x = w - 11; x < w - 2; x++) s.push(at(x, y, k));
      return s.sort((a, b) => a - b)[s.length >> 1];
    });
    for (let x = x0; x < x1; x++) {
      total++;
      const d = Math.max(Math.abs(at(x, y, 0) - bg[0]), Math.abs(at(x, y, 1) - bg[1]), Math.abs(at(x, y, 2) - bg[2]));
      if (d > 14) { nonBg++; colors.add((at(x, y, 0) >> 4) << 8 | (at(x, y, 1) >> 4) << 4 | (at(x, y, 2) >> 4)); }
    }
  }
  return { ratio: +(100 * nonBg / total).toFixed(2), nonBg, total, colors: colors.size, w, h };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(350); }
  throw new Error('timeout: ' + label + ' errors=' + browser.events.errors.slice(0, 4).join(' | '));
}
async function shotStage() {
  await ev(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`).catch(() => {});
  await sleep(250);
  const rect = await ev(`(() => { const s = document.querySelector('.an-stage'); if (!s) return null;
    const r = s.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
  assert(rect && rect.width > 200 && rect.height > 200, 'stage rect ' + JSON.stringify(rect));
  const clip = { x: Math.max(0, rect.x), y: Math.max(0, rect.y),
    width: Math.min(rect.width, 390 - Math.max(0, rect.x)), height: Math.min(rect.height, 844 - Math.max(0, rect.y)), scale: 1 };
  const r = await browser.S('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: false });
  const png = decodePng(Buffer.from(r.result.data, 'base64'));
  return { rect, png, ...stagePixels(png) };
}
const openSystem = async (k) => {
  await ev(`window.__anatomy.openSystem(${JSON.stringify(k)})`);
  await waitFor('system ' + k, `window.__anatomy && window.__anatomy.curSys === ${JSON.stringify(k)} && window.__anatomy.parts.length > 0 && !!document.querySelector('canvas.gl')`);
  await sleep(1100); // first frames + LOD settle (upgrade is in-place, sel-safe)
};

const report = { viewport: '390x844', systems: [], actions: {} };
try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/index.html');
  // NOTE: reference e2e waits for ApexBridge + 6 nav buttons; current build
  // boots with 5 nav buttons and no ApexBridge (verified by probe), so boot
  // = nav rendered + home view painted.
  await waitFor('boot', `document.querySelectorAll('#bottomnav button').length >= 5 && document.getElementById('view')?.children.length > 0`);
  for (let i = 0; i < 6; i++) {
    const acted = await ev(`(() => { const m = document.querySelector('.modal-back'); if (!m) return false;
      const btns = [...m.querySelectorAll('button')];
      const b = btns.find(x => /تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent)) || btns[btns.length - 1];
      if (b) { b.click(); return true; } return false; })()`);
    if (!acted) break; await sleep(700);
  }
  await ev(`(async () => { [...document.querySelectorAll('#bottomnav button')].pop().click();
    await new Promise(r => setTimeout(r, 600));
    [...document.querySelectorAll('.more-row')].find(e => /تشريح/.test(e.textContent))?.click(); })()`);
  await waitFor('anatomy+studio', `!!(document.querySelector('canvas.gl') && document.querySelector('[data-tray="layers"]') && window.__anatomy?.parts?.length > 50)`);

  // Baseline: empty stage (hide every part of the initially-open system),
  // screenshot, restore. All pixel ratios below are diffs vs this baseline.
  await ev(`window.__anatomy.parts.forEach(p => { p.visible = false; })`);
  await sleep(700);
  const baseShot = await shotStage();
  baselinePng = baseShot.png;
  report.baseline = { emptyStageRowEdgePct: baseShot.ratio, stage: [baseShot.w, baseShot.h] };
  console.log('BASELINE ' + JSON.stringify(report.baseline));
  await ev(`window.__anatomy.parts.forEach(p => { p.visible = true; })`);
  await sleep(500);

  // ---- 13 systems: pixels + 0 labels -> tap -> 1 label ----
  for (const k of SYSTEMS) {
    const t0 = Date.now();
    await openSystem(k);
    const before = await ev(`(() => { const A = window.__anatomy; return {
      parts: A.parts.length, visible: A.parts.filter(p => p.visible).length,
      labels: A.labelCount(), labEls: [...document.querySelectorAll('.an-lab')].filter(d => !d.hidden).length,
      sel: A.sel, clip: A.clip }; })()`);
    const px = await shotStage();
    const tap = await ev(`(() => { const A = window.__anatomy, cv = document.querySelector('canvas.gl');
      const r = cv.getBoundingClientRect();
      const cand = A.parts.map((p, i) => ({ p, i })).filter(x => x.p.visible && !x.p.landmark)
        .sort((a, b) => (b.p.radius || 0) - (a.p.radius || 0)).slice(0, 60);
      for (const { i } of cand) { const pr = A.projectPart(i); if (!pr) continue;
        const x = r.left + pr.x, y = r.top + pr.y;
        if (x < r.left + 20 || x > r.right - 20 || y < r.top + 90 || y > r.bottom - 30) continue;
        const hit = A.pickHit(x, y, 14); if (!hit) continue;
        for (const type of ['pointerdown', 'pointerup'])
          cv.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true,
            clientX: x, clientY: y, bubbles: true, button: 0 }));
        return { x: Math.round(x), y: Math.round(y), hitEn: A.parts[hit.i]?.en || null }; }
      return null; })()`);
    let after = null;
    for (let i = 0; i < 12; i++) { await sleep(300);
      after = await ev(`(() => { const A = window.__anatomy; const lab = document.querySelector('.an-lab');
        return { labels: A.labelCount(), sel: A.sel, selEn: A.sel >= 0 ? A.parts[A.sel].en : null,
          labelText: lab && !lab.hidden ? lab.textContent.trim() : null }; })()`);
      if (after.labels === 1) break; }
    const row = { system: k, ms: Date.now() - t0, parts: before.parts, visible: before.visible,
      nonBgPct: px.ratio, nonBgPx: px.nonBg, stagePx: px.total, colors: px.colors,
      stage: [Math.round(px.rect.width), Math.round(px.rect.height)],
      labelsBefore: before.labels, labelsAfter: after?.labels, tapHit: tap?.hitEn || null,
      selEn: after?.selEn || null, labelText: after?.labelText || null };
    report.systems.push(row);
    console.log('SYS ' + JSON.stringify(row));
    check(px.ratio > 0.2, `${k}: model pixels ${px.ratio}% <= 0.2% (invisible?)`);
    check(before.labels === 0 && before.labEls === 0, `${k}: labels before tap = ${before.labels}/${before.labEls}, want 0`);
    check(!!tap, `${k}: no tappable point found`);
    check(after?.labels === 1, `${k}: labels after tap = ${after?.labels}, want exactly 1`);
  }

  // ---- Layers button: hide/show muscles (pixel proof) ----
  await openSystem('muscles');
  const muscVis = () => ev(`window.__anatomy.parts.filter(p => p.layer === 'muscles' && p.visible).length`);
  const lay = { visibleBefore: await muscVis() };
  lay.shownPx = (await shotStage()).ratio;
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('🧩 الطبقات'))?.click()`);
  await sleep(500);
  lay.drawerOpen = await ev(`!document.querySelector('[data-drawer="layers"]').hidden`);
  await ev(`document.querySelector('[data-layer="muscles"][data-mode="hide"]')?.click()`);
  await waitFor('muscles hidden', `window.__anatomy.parts.filter(p => p.layer === 'muscles' && p.visible).length === 0`, 20000);
  lay.visibleHidden = await muscVis();
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('🧩 الطبقات'))?.click()`); // close drawer
  await sleep(600);
  lay.hiddenPx = (await shotStage()).ratio;
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('🧩 الطبقات'))?.click()`);
  await sleep(500);
  await ev(`document.querySelector('[data-layer="muscles"][data-mode="show"]')?.click()`);
  await waitFor('muscles shown', `window.__anatomy.parts.filter(p => p.layer === 'muscles' && p.visible).length > 0`, 20000);
  lay.visibleAfterShow = await muscVis();
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('🧩 الطبقات'))?.click()`);
  await sleep(600);
  lay.reshownPx = (await shotStage()).ratio;
  report.actions.layers = lay;
  console.log('LAYERS ' + JSON.stringify(lay));
  check(lay.drawerOpen, 'layers: 🧩 button did not open drawer');
  check(lay.visibleHidden === 0 && lay.visibleAfterShow > 0, 'layers: hide/show visible counts wrong');
  check(lay.hiddenPx < 0.5 && lay.hiddenPx < lay.shownPx / 3, `layers: hidden px ${lay.hiddenPx}% not ~0 / << shown ${lay.shownPx}%`);
  check(lay.reshownPx > 0.2, `layers: reshown px ${lay.reshownPx}% too low`);

  // ---- Muscle peel + restore all ----
  const peel = { visibleBefore: await muscVis() };
  peel.beforePx = (await shotStage()).ratio;
  await ev(`document.querySelector('[data-tray="layers"]')?.click()`);
  await sleep(500);
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'قشّر طبقة عضلات سطحية')?.click()`);
  await sleep(700);
  peel.visibleAfter = await muscVis();
  peel.peeled = peel.visibleBefore - peel.visibleAfter;
  peel.countText = await ev(`document.querySelector('[data-peel-count]')?.textContent || null`);
  await ev(`document.querySelector('[data-tray="layers"]')?.click()`); // close
  await sleep(500);
  peel.afterPx = (await shotStage()).ratio;
  await ev(`document.querySelector('[data-tray="layers"]')?.click()`);
  await sleep(500);
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'استعد كل التقشير')?.click()`);
  await sleep(700);
  peel.visibleRestored = await muscVis();
  await ev(`document.querySelector('[data-tray="layers"]')?.click()`);
  await sleep(500);
  peel.restoredPx = (await shotStage()).ratio;
  report.actions.peel = peel;
  console.log('PEEL ' + JSON.stringify(peel));
  check(peel.peeled > 0, `peel: 0 muscles peeled (${peel.visibleBefore} -> ${peel.visibleAfter})`);
  check(peel.visibleRestored === peel.visibleBefore,
    `peel: restore-all ${peel.visibleRestored} != before ${peel.visibleBefore}`);

  // ---- Saved view: save (muscles, yaw 0.9) -> disturb -> restore ----
  await ev(`(() => { const A = window.__anatomy;
    A.goto({ yaw: 0.9, pitch: 0.35, dist: A.cam.dist, t: A.cam.t.slice() }, 0); })()`);
  await sleep(900);
  const viewName = 'اختبار بكسل v10';
  await ev(`document.querySelector('[data-tray="layers"]')?.click()`);
  await sleep(500);
  await ev(`(() => { const inp = document.querySelector('[data-saved-views] input, .an-viewname');
    if (inp) { inp.value = ${JSON.stringify(viewName)}; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    [...document.querySelectorAll('button')].find(b => b.textContent.includes('احفظ العرض الحالي'))?.click(); })()`);
  await sleep(600);
  const saved = await ev(`(() => { try { const v = JSON.parse(localStorage.getItem('apex.anatomy.views.v1') || '[]');
    const hit = v.find(x => x.name === ${JSON.stringify(viewName)});
    return hit ? { name: hit.name, curSys: hit.curSys, yaw: +hit.cam.yaw.toFixed(3), pitch: +hit.cam.pitch.toFixed(3) } : null;
  } catch (e) { return null; } })()`);
  await ev(`document.querySelector('[data-tray="layers"]')?.click()`); // close drawer
  await openSystem('skeleton'); // disturb: other system + default camera
  const disturbed = await ev(`({ curSys: window.__anatomy.curSys, yaw: +window.__anatomy.cam.yaw.toFixed(3) })`);
  await ev(`document.querySelector('[data-tray="layers"]')?.click()`);
  await sleep(600);
  const clickedRestore = await ev(`(() => { const rows = [...document.querySelectorAll('[data-saved-views] .an-layrow')];
    const row = rows.find(r => r.textContent.includes(${JSON.stringify(viewName)}));
    const b = row && [...row.querySelectorAll('button')].find(x => x.textContent.trim() === 'استعد');
    if (b) { b.click(); return true; } return false; })()`);
  let restored = null;
  for (let i = 0; i < 40; i++) { await sleep(400);
    restored = await ev(`({ curSys: window.__anatomy?.curSys, yaw: window.__anatomy ? +window.__anatomy.cam.yaw.toFixed(3) : null,
      pitch: window.__anatomy ? +window.__anatomy.cam.pitch.toFixed(3) : null,
      visible: window.__anatomy ? window.__anatomy.parts.filter(p => p.visible).length : 0,
      status: document.querySelector('[data-layers-status]')?.textContent || null })`);
    if (restored.curSys === 'muscles' && Math.abs(restored.yaw - 0.9) < 0.06) break; }
  await ev(`(() => { const d = document.querySelector('[data-drawer="layers"]');
    if (d && !d.hidden) document.querySelector('[data-tray="layers"]')?.click(); })()`);
  await sleep(600);
  const viewPx = (await shotStage()).ratio;
  report.actions.savedView = { saved, disturbed, clickedRestore, restored, px: viewPx };
  console.log('VIEW ' + JSON.stringify(report.actions.savedView));
  check(!!saved && saved.curSys === 'muscles' && Math.abs(saved.yaw - 0.9) < 0.06, 'view: not saved correctly ' + JSON.stringify(saved));
  check(clickedRestore, 'view: restore button not found/clicked');
  check(restored?.curSys === 'muscles' && Math.abs(restored.yaw - 0.9) < 0.06,
    'view: restore did not return to muscles/yaw0.9 ' + JSON.stringify(restored));
  check(viewPx > 0.2, `view: restored px ${viewPx}% too low`);

  // ---- Plane buttons apply the real clip ----
  const planes = { unclippedPx: viewPx, axes: [] };
  for (const [axis, name] of [[1, 'transverse'], [0, 'sagittal'], [2, 'coronal']]) {
    await ev(`document.querySelector('[data-tray="more"]')?.click()`);
    await sleep(500);
    const clicked = await ev(`(() => { const b = document.querySelector('[data-plane-axis="${axis}"]');
      if (b) { b.click(); return true; } return false; })()`);
    await sleep(800);
    const clip = await ev(`window.__anatomy.clip`);
    const px = (await shotStage()).ratio;
    planes.axes.push({ axis, name, clicked, clip, px });
    console.log('PLANE ' + JSON.stringify(planes.axes[planes.axes.length - 1]));
    check(clicked && clip.clipOn === true && clip.clipAxis === axis,
      `plane ${name}: clip not applied ${JSON.stringify(clip)}`);
    check(px > 0.2, `plane ${name}: clipped px ${px}% too low (model gone?)`);
  }
  await ev(`document.querySelector('[data-tray="more"]')?.click()`);
  await sleep(500);
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'إيقاف المقطع')?.click()`);
  await sleep(700);
  planes.offClip = await ev(`window.__anatomy.clip`);
  planes.offPx = (await shotStage()).ratio;
  report.actions.planes = planes;
  console.log('PLANE_OFF ' + JSON.stringify({ clip: planes.offClip, px: planes.offPx }));
  check(planes.offClip.clipOn === false, 'plane off: clip still on');
  check(planes.offPx > 0.2, `plane off: px ${planes.offPx}% too low`);
} catch (e) {
  failures.push('EXCEPTION: ' + (e?.message || e));
  console.log('EXCEPTION ' + (e?.stack || e));
} finally {
  const errs = browser.events.errors;
  const shaderErrs = errs.filter((e) => /shader|webgl|glsl|compile|link.*program|INVALID_OPERATION|clipAxis/i.test(e));
  const realErrs = errs.filter((e) => !/favicon/i.test(e));
  report.errors = { total: errs.length, shader: shaderErrs, real: realErrs.slice(0, 10), csp: browser.events.csp.slice(0, 5) };
  console.log('ERRORS ' + JSON.stringify(report.errors));
  check(shaderErrs.length === 0, 'shader/WebGL errors: ' + shaderErrs.join(' | '));
  check(realErrs.length === 0, 'console/page errors: ' + realErrs.slice(0, 5).join(' | '));
  await browser.close();
}
console.log('SUMMARY ' + JSON.stringify({ systems: report.systems.length,
  minNonBgPct: Math.min(...report.systems.map((s) => s.nonBgPct)),
  failures }));
assert.equal(failures.length, 0, 'FAILURES:\n' + failures.join('\n'));
console.log('anatomy-pixel-phone-v10 PASS 390x844 (13 systems, pixels+tap+layers+peel+view+planes, 0 errors)');
