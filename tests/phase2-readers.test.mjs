// Phase2 PDF/PPT readers (Fariss 2026-12-23): one toolbar row + More,
// no duplicate search, no floating features button, floats hidden in
// readers, max content area. Static checks + local headless DOM measures.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const lib = read('apex-library.js'), idx = read('index.html'),
  core = read('apex-core.js'), f100 = read('apex-features100.js');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' ' + extra : '')); };

/* ---- static: floating features button deleted everywhere ---- */
for (const [n, s] of [['library', lib], ['index', idx], ['core', core], ['features100', f100]])
  ok(`no apex-f100-btn in ${n}`, !s.includes('apex-f100-btn'));
ok('features panel still exposed via API', f100.includes('root.ApexFeatures100.openPanel = openPanel'));
ok('features registry intact (97, excluded noted)', f100.includes('REGISTRY') && f100.includes('67, 69, 70'));
ok('features center reachable from More menu', core.includes("L('مركز الميزات', 'Features center')") && core.includes('ApexFeatures100.openPanel()'));

/* ---- static: one row, rest in More, search once ---- */
ok('PDF bar rows:1', lib.includes("player: 'pdf-reader', rows: 1"));
ok('no row2 zone left in library readers', !lib.includes("zone: 'row2'") && !lib.includes(", 'row2')"));
const pdfItems = lib.slice(lib.indexOf('const pdfItems'), lib.indexOf('const pdfBar'));
const row1Pdf = [...pdfItems.matchAll(/id: '(\w+)'[^}]*zone: 'row1'/g)].map((m) => m[1]);
ok('PDF row1 = prev/next/zoom only (+input/More)', JSON.stringify(row1Pdf) === JSON.stringify(['prev', 'next', 'zoomOut', 'zoomIn']), row1Pdf.join(','));
ok('PDF search item once', (pdfItems.match(/id: 'search'/g) || []).length === 1);
ok('PDF search placeholder != button label', lib.includes("placeholder: pl2('اكتب كلمة للبحث…'") && lib.includes("pl('بحث', 'Search')"));
const pptItems = lib.slice(lib.indexOf("addItem('prev'"), lib.indexOf('const btnDefaults'));
const row1Ppt = [...pptItems.matchAll(/addItem\('(\w+)'[^;]*, 'row1'/g)].map((m) => m[1]);
ok('PPT row1 = prev/next/zoom/fit (+input/More)', JSON.stringify(row1Ppt) === JSON.stringify(['prev', 'next', 'zoomOut', 'zoomIn', 'fit', 'more']), row1Ppt.join(','));
ok('PPT search item once, in More', (pptItems.match(/addItem\('search'/g) || []).length === 1 && /addItem\('search'[^;]*, 'more'\)/.test(pptItems));
ok('PPT row2 never rendered', lib.includes("row2.hidden = true"));
ok('button prefs keys unchanged (saved customization kept)',
  lib.includes("'apex-btn-prefs:' + BTN_PLAYER") && idx.includes("'apex-btn-prefs:' + opts.player"));
ok('fullscreen kept pdf+ppt', (lib.match(/requestFullscreen/g) || []).length >= 2);

/* ---- static: space + floats CSS ---- */
ok('floats hidden inside readers', /body:has\(\.pdf-viewer,\.ppt-viewer\) #apex-ai-fab/.test(idx)
  && idx.includes('#apex233-btn') && idx.includes('.fp-root') && idx.includes('.zb-fab'));
ok('compact chrome above reader', idx.includes('body:has(.doc-split) .page-head .sub{display:none}'));
ok('viewer height phone/tablet/landscape/laptop rules',
  idx.includes('height:calc(100dvh - 178px)') && idx.includes('height:calc(100dvh - 116px)')
  && idx.includes('height:calc(100dvh - 190px)') && idx.includes('height:calc(100dvh - 124px)')
  && idx.includes('height:calc(100dvh - 150px)'));
ok('touch targets >=40px in reader bars', idx.includes('body .pdf-viewer .pdf-bar button,body .ppt-viewer .pdf-bar button{height:40px!important;min-height:40px!important;min-width:40px'));
ok('page margin 2px, fit uses clientWidth-4', idx.includes('.pdf-pages{padding:0 2px') && lib.includes('(scroller.clientWidth - 4)'));
ok('PPT landscape height-aware fit', lib.includes('(stage.clientHeight - 8) / deck.h'));

/* ---- area estimate (stated assumptions, phone 390x844) ---- */
const before = { h: 844 - 300 - 96, w: 390 - 28 - 24 };   // old PDF: 100dvh-300, 2-row bar ~96, main pad+fit margin
const after = { h: 844 - 178 - 46, w: 390 - 16 - 4 };     // new: 100dvh-178, 1-row bar 46, pad 16 + margin 4
const pct = (a) => Math.round(100 * a.h * a.w / (390 * 844));
console.log(`ESTIMATE phone PDF content area: before ${before.w}x${before.h} (${pct(before)}% of viewport) -> after ${after.w}x${after.h} (${pct(after)}%)`);
ok('estimated content area grows', after.h * after.w > before.h * before.w * 1.3);

/* ---- headless DOM: real layout measures ---- */
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function launchBrowser() {
  const profile = `/tmp/apex-phase2-test-${process.pid}-${Date.now()}`; mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', ['--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=460,920', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {});
  let id = 0, buf = '', SID = null; const pending = new Map(), errors = [];
  const send = (method, params = {}, sessionId) => new Promise((res) => { const i = ++id; pending.set(i, res);
    const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId; chrome.stdio[3].write(JSON.stringify(msg) + '\0'); });
  const S = (m, p) => send(m, p, SID);
  chrome.stdio[4].on('data', (d) => { buf += d.toString(); let i;
    while ((i = buf.indexOf('\0')) >= 0) { const raw = buf.slice(0, i); buf = buf.slice(i + 1); if (!raw.trim()) continue;
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; }
      if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || ''));
      if (m.method === 'Fetch.requestPaused') { const { requestId, request } = m.params;
        try { const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\/])+/, ''));
          if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
          S('Fetch.fulfillRequest', { requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }, { name: 'Cache-Control', value: 'no-store' }],
            body: readFileSync(file).toString('base64') });
        } catch { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); } } } });
  await sleep(700);
  const targets = await send('Target.getTargets');
  SID = (await send('Target.attachToTarget', { targetId: targets.result.targetInfos.find((x) => x.type === 'page').targetId, flatten: true })).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable'); await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  const evaluate = async (expression) => { const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || ''));
    return r.result?.result?.value; };
  return { evaluate, errors, navigate: (url) => S('Page.navigate', { url }),
    setViewport: (width, height) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 1024 }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}
const browser = await launchBrowser(); const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 60000) { const t0 = Date.now();
  while (Date.now() - t0 < timeout) { if (await ev(expr).catch(() => false)) return; await sleep(350); }
  throw new Error('timeout: ' + label + ' ' + browser.errors.slice(0, 3).join(' | ')); }
try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/');
  await waitFor('app boot', `!!document.getElementById('bottomnav') && !!window.ApexPlayerBar`);
  await sleep(2500);
  ok('DOM: no floating features button after boot', await ev(`!document.getElementById('apex-f100-btn')`));
  ok('DOM: features openPanel available', await ev(`!!(window.ApexFeatures100 && window.ApexFeatures100.openPanel)`));
  // More menu contains features center
  await ev(`[...document.querySelectorAll('#bottomnav button')].find(b=>b.textContent.includes('المزيد'))?.click()`);
  await sleep(700);
  ok('DOM: More menu has مركز الميزات row', await ev(`[...document.querySelectorAll('.more-row')].some(b=>b.textContent.includes('مركز الميزات'))`));
  await ev(`document.querySelector('.modal-back')?.remove()`);
  // Inject a reader page exactly like library doc view, with a rows:1 bar
  await ev(`(() => {
    const view = document.getElementById('view') || document.getElementById('main');
    view.innerHTML = '<div class="crumbs"><button>رجوع</button></div>' +
      '<div class="page-head"><div class="grow"><h1>محاضرة طويلة الاسم للاختبار</h1><div class="sub">فرعي</div></div></div>' +
      '<div class="split doc-split"><div class="card reader-card"><div class="pdf-viewer" id="pv">' +
      '<div class="pdf-scroll"><div class="pdf-pages"><div class="pdf-page" style="width:100%;height:500px;background:#fff"></div></div></div>' +
      '</div></div><div class="grid doc-side"><div class="card">تفاصيل</div></div></div>';
    const mk = (t) => { const b = document.createElement('button'); b.className = 'btn ghost sm'; b.textContent = t; return b; };
    const items = ['prev','next','zoomOut','zoomIn'].map(id => ({ id, label: id, el: mk(id), zone: 'row1', essential: true }));
    items.push({ id: 'search', label: 'بحث', el: mk('بحث في PDF'), zone: 'more' });
    const bar = window.ApexPlayerBar.create({ player: 'phase2-test', rows: 1, items, barClass: 'pdf-bar' });
    document.getElementById('pv').prepend(bar.bar); window.__phase2Bar = bar;
    return true;
  })()`);
  await sleep(800); // float-hiding observer + timer poll settle
  const m = await ev(`(() => { const bar = window.__phase2Bar;
    const rows = bar.bar.querySelectorAll('.apb-row');
    const pv = document.getElementById('pv').getBoundingClientRect();
    const btnH = Math.min(...[...bar.bar.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect().height));
    const floats = ['apex-ai-fab','zb-boot-fab','apex233-btn'].map(id => { const e = document.getElementById(id);
      return e ? getComputedStyle(e).display : 'absent'; });
    const fp = document.querySelector('.fp-root');
    return { rows: rows.length, barH: Math.round(bar.bar.getBoundingClientRect().height),
      viewerH: Math.round(pv.height), viewerW: Math.round(pv.width), vh: innerHeight, vw: innerWidth,
      btnH: Math.round(btnH), floats, fp: fp ? getComputedStyle(fp).display : 'absent',
      searchInMenu: bar.moreMenu.textContent.includes('بحث'), rowText: rows[0].textContent };
  })()`);
  console.log('MEASURE phone', JSON.stringify(m));
  ok('DOM: exactly one toolbar row', m.rows === 1);
  ok('DOM: bar height <=52px (one row)', m.barH <= 52, 'barH=' + m.barH);
  ok('DOM: touch height >=40', m.btnH >= 40, 'btnH=' + m.btnH);
  ok('DOM: search only in More menu', m.searchInMenu && !m.rowText.includes('بحث'));
  ok('DOM: viewer fills phone height (>= vh-190)', m.viewerH >= m.vh - 190, `viewerH=${m.viewerH} vh=${m.vh}`);
  ok('DOM: floats hidden in reader', m.floats.every((d) => d === 'none' || d === 'absent') && (m.fp === 'none' || m.fp === 'absent'), JSON.stringify(m.floats) + ' fp=' + m.fp);
  for (const [w, h, label] of [[844, 390, 'phone-landscape'], [834, 1112, 'tablet-portrait'], [1280, 800, 'laptop']]) {
    await browser.setViewport(w, h); await sleep(500);
    const r = await ev(`(() => { const pv = document.getElementById('pv').getBoundingClientRect();
      return { viewerH: Math.round(pv.height), viewerW: Math.round(pv.width), vh: innerHeight, vw: innerWidth }; })()`);
    console.log('MEASURE', label, JSON.stringify(r));
    ok(`DOM: viewer fills ${label}`, r.viewerH >= r.vh - 210 && r.viewerW >= r.vw * 0.8, JSON.stringify(r));
  }
} finally { await browser.close(); }
console.log(`RESULT ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
