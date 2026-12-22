// ppt-studio-v5298.test.mjs — APEX v5.298 PPT Studio Unified R2.
// Entry/form/editor/font/reader-2-rows/more-menu/button-customization,
// embedded audio+video+GIF, transition+entrance animation, unsupported
// labelled, offline draft, export-after-edit. Headless Chromium 390x844,
// Fetch interception on http://apex.test (same harness as mindmap R2).
// Screenshots: PPT_STUDIO_SHOTS=/path/dir
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, extra); }
};
const SHOTS = process.env.PPT_STUDIO_SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const DL = join(root, 'tests', '.ppt-studio-dl');
mkdirSync(DL, { recursive: true });

/* ---------- fixture PPTX: embedded video+audio+gif, link, notes,
   transition + entrance animation, unsupported transition + OLE ---------- */
const require = createRequire(import.meta.url);
function loadJSZip() {
  const code = readFileSync(join(root, 'apex-vendor.js'), 'utf8');
  const mod = { exports: {} };
  new Function('module', 'exports', 'window', 'self', code)(mod, mod.exports, {}, {});
  if (typeof mod.exports !== 'function') throw new Error('JSZip not loaded from apex-vendor.js');
  return mod.exports;
}
const JSZip = loadJSZip();
const WEBM_B64 = 'GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAMUEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggE0TbuMU6uEHFO7a1OsggL+7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjMuMTYuMTAwV0GNTGF2ZjYzLjE2LjEwMESJiECPQAAAAAAAFlSua9euAQAAAAAAAE7XgQFzxYid+puYIz0LgZyBACK1nIN1bmSIgQCGhVZfVlA4g4EBI+ODhAX14QDgkLCBoLqBWpqBAlWwhFW5gQFV7oEA7AEAAAAAAAACAAASVMNn/HNzoGPAgGfImkWjh0VOQ09ERVJEh41MYXZmNjMuMTYuMTAwc3PWY8CLY8WInfqbmCM9C4FnyKFFo4dFTkNPREVSRIeUTGF2YzYzLjI0LjEwMCBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QUPngQCj1YEAAIDwBQCdASqgAFoAAEcIhYWIhYSIAgICdaoD+AIGmhak569GXiOevRl4jnr0ZeI569GXiOevRl4jlAD++2iX/z0zXmD/Jz/9uR/tyP9uR/+2wgCjmIEAZAARAgABEBAAGAAYWC/0AAiAgQAAAKOYgQDIABECAAEQEAAYABhYL/QACICBAAAAo5iBASwAEQIAARAQABgAGFgv9AAIgIEAAACjmIEBkAARAgABEBAAGAAYWC/0AAiAgQAAAKOYgQH0ABECAAEQEAAYABhYL/QACICBAAAAo5iBAlgAEQIAARAQABgAGFgv9AAIgIEAAACjl4ECvADxAQABEBAUYABhYL/QACICBAAAo5iBAyAAEQIAARAQABgAGFgv9AAIgIEAAACjmIEDhAARAgABEBAAGAAYWC/0AAiAgQAAABxTu2uRu4+zgQC3iveBAfGCAbXwgQM=';
const GIF_B64 = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
function wavBytes() {
  const rate = 8000, n = rate / 2, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin(i / 20) * 9000), 44 + i * 2);
  return buf;
}
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const HDR = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const relsXml = (list) => HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
  + list.map(([id, type, target, ext]) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"${ext ? ' TargetMode="External"' : ''}/>`).join('') + '</Relationships>';
const sp = (id, name, x, y, w, hgt, text, extra = '') =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${hgt}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="ar-SA" sz="2800" b="1" ${extra}/><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp>`;
const pic = (id, name, x, y, w, hgt, embed, mediaTag, mediaRid) =>
  `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${name}"/><p:cNvPicPr/><p:nvPr>${mediaTag ? `<a:${mediaTag} r:link="${mediaRid}"/>` : ''}</p:nvPr></p:nvPicPr><p:blipFill><a:blip r:embed="${embed}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${hgt}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
async function fixturePptx() {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', HDR + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>'
    + '<Default Extension="gif" ContentType="image/gif"/><Default Extension="wav" ContentType="audio/wav"/>'
    + '<Default Extension="webm" ContentType="video/webm"/>'
    + '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>'
    + [1, 2, 3].map((i) => `<Override PartName="/ppt/slides/slide${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/><Override PartName="/ppt/notesSlides/notesSlide${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/>`).join('')
    + '</Types>');
  zip.file('_rels/.rels', relsXml([['rId1', 'officeDocument', 'ppt/presentation.xml']]));
  zip.file('ppt/presentation.xml', HDR + `<p:presentation ${NS}><p:sldSz cx="12192000" cy="6858000"/><p:sldIdLst>`
    + [1, 2, 3].map((i) => `<p:sldId id="${255 + i}" r:id="rId${i}"/>`).join('') + '</p:sldIdLst></p:presentation>');
  zip.file('ppt/_rels/presentation.xml.rels', relsXml([1, 2, 3].map((i) => ['rId' + i, 'slide', 'slides/slide' + i + '.xml'])));
  zip.file('ppt/media/poster.png', PNG_B64, { base64: true });
  zip.file('ppt/media/anim.gif', GIF_B64, { base64: true });
  zip.file('ppt/media/clip.webm', WEBM_B64, { base64: true });
  zip.file('ppt/media/voice.wav', wavBytes());
  // slide 1: media + gif + external link
  const linkSp = `<p:sp><p:nvSpPr><p:cNvPr id="9" name="Link"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="5486400"/><a:ext cx="5486400" cy="685800"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="2000"><a:hlinkClick r:id="rId9"/></a:rPr><a:t>Open example link</a:t></a:r></a:p></p:txBody></p:sp>`;
  zip.file('ppt/slides/slide1.xml', HDR + `<p:sld ${NS}><p:cSld><p:spTree>`
    + sp(2, 'Title', 457200, 274320, 11277600, 914400, 'شريحة الوسائط المضمّنة')
    + pic(3, 'Video', 457200, 1371600, 5486400, 3086100, 'rId3', 'videoFile', 'rId2')
    + pic(4, 'Audio', 6400800, 1371600, 4572000, 1371600, 'rId3', 'audioFile', 'rId4')
    + pic(5, 'Gif', 6400800, 3200400, 2743200, 1371600, 'rId5', null, null)
    + linkSp + '</p:spTree></p:cSld></p:sld>');
  zip.file('ppt/slides/_rels/slide1.xml.rels', relsXml([
    ['rId2', 'video', '../media/clip.webm'], ['rId3', 'image', '../media/poster.png'],
    ['rId4', 'audio', '../media/voice.wav'], ['rId5', 'image', '../media/anim.gif'],
    ['rId9', 'hyperlink', 'https://example.org/', true],
    ['rId10', 'notesSlide', '../notesSlides/notesSlide1.xml']]));
  // slide 2: fade transition + entrance animation on shape 5
  const timing = `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>`
    + `<p:par><p:cTn id="3" fill="hold"><p:childTnLst><p:par><p:cTn id="4" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" dur="700" nodeType="clickEffect"><p:childTnLst><p:set><p:cBhvr><p:cTn id="5" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="5"/></p:tgtEl></p:cBhvr></p:set></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`
    + `</p:childTnLst></p:cTn></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
  zip.file('ppt/slides/slide2.xml', HDR + `<p:sld ${NS}><p:transition spd="med" dur="800"><p:fade thruBlk="1"/></p:transition><p:cSld><p:spTree>`
    + sp(5, 'Animated', 914400, 1371600, 10363200, 1371600, 'عنصر يدخل بحركة')
    + sp(6, 'Body', 914400, 3200400, 10363200, 1371600, 'انتقال تلاشي من الملف نفسه')
    + '</p:spTree></p:cSld>' + timing + '</p:sld>');
  zip.file('ppt/slides/_rels/slide2.xml.rels', relsXml([['rId10', 'notesSlide', '../notesSlides/notesSlide2.xml']]));
  // slide 3: unsupported transition (blinds) + OLE object without preview
  zip.file('ppt/slides/slide3.xml', HDR + `<p:sld ${NS}><p:transition spd="slow" dur="900"><p:blinds dir="horz"/></p:transition><p:cSld><p:spTree>`
    + sp(2, 'Title', 457200, 274320, 11277600, 914400, 'عناصر غير مدعومة موسومة')
    + `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="7" name="OLE"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="914400" y="1828800"/><a:ext cx="5486400" cy="2743200"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/presentationml/2006/ole"><p:oleObj name="Sheet" r:id="rId7"/></a:graphicData></a:graphic></p:graphicFrame>`
    + '</p:spTree></p:cSld></p:sld>');
  zip.file('ppt/slides/_rels/slide3.xml.rels', relsXml([['rId10', 'notesSlide', '../notesSlides/notesSlide3.xml']]));
  for (let i = 1; i <= 3; i++) {
    zip.file(`ppt/notesSlides/notesSlide${i}.xml`, HDR + `<p:notes ${NS}><p:cSld><p:spTree>`
      + `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Notes"/><p:cNvSpPr/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="6858000" cy="4572000"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="ar-SA"/><a:t>ملاحظة متحدث للشريحة ${i}</a:t></a:r></a:p></p:txBody></p:sp>`
      + '</p:spTree></p:cSld></p:notes>');
    zip.file(`ppt/notesSlides/_rels/notesSlide${i}.xml.rels`, relsXml([['rId1', 'slide', '../slides/slide' + i + '.xml']]));
  }
  const buf = await zip.generateAsync({ type: 'nodebuffer' });
  return buf.toString('base64');
}

/* ---------- browser harness (mindmap R2 pattern) ---------- */
async function launchBrowser() {
  const profile = join(process.env.PPT_TEST_TMP || '/tmp', `apex-pptstudio-test-${process.pid}-${Date.now()}`);
  mkdirSync(profile, { recursive: true });
  const chrome = spawn(process.env.PPT_CHROME_BIN || '/opt/hatch/bin/hatch-chromium-sandbox', [
    (process.env.PPT_CHROME_BIN || '').includes('headless-shell') ? '--headless' : '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=460,920', 'about:blank',
  ], { stdio: ['ignore', 'ignore', process.env.PPT_CHROME_DEBUG ? 'inherit' : 'ignore', 'pipe', 'pipe'] });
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
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\\/])+/, ''));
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
  await S('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }).catch(() => {});
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return {
    S, evaluate, errors,
    navigate: (url) => S('Page.navigate', { url }),
    setViewport: (width, height = 844) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 1024 }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } await sleep(250); try { rmSync(profile, { recursive: true, force: true }); } catch { /* cleanup best-effort */ } },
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
const clickText = async (scope, text) => {
  const found = await ev(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(scope)} + ' button, ' + ${JSON.stringify(scope)} + ' a')]
    .find((x) => x.textContent.includes(${JSON.stringify(text)}) && x.offsetParent !== null);
    if (!b) return false; b.scrollIntoView({block:'center'}); b.click(); return true; })()`);
  if (!found) throw new Error('click target not found: ' + scope + ' ' + text);
  await sleep(450);
};

try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/#/ai');
  await waitFor('app boot', `!!document.querySelector('[data-ppt-studio-entry]')`);
  await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'إلغاء'); if (b) b.click(); })()`);
  await sleep(600);
  ok('entry: PPT Studio card visible on AI home (not buried in collapsed tools)',
    await ev(`(() => { const c = document.querySelector('[data-ppt-studio-entry]');
      return !!c && !c.closest('details') && c.textContent.includes('PPT Studio'); })()`));
  ok('entry: create + open/continue actions present',
    await ev(`(() => { const c = document.querySelector('[data-ppt-studio-entry]');
      return c.textContent.includes('إنشاء عرض جديد') && c.textContent.includes('متابعة التحرير'); })()`));
  ok('entry: no duplicate old topic card', await ev(`![...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'أنشئ عرضاً من موضوع')`));
  await shot('ppt-studio-entry-390.png');

  /* ---- creation form basic/advanced ---- */
  await clickText('[data-ppt-studio-entry]', 'إنشاء عرض جديد');
  await waitFor('studio home', `!!document.querySelector('[data-ppt-studio-home]')`);
  await clickText('[data-ppt-studio-home]', 'ابدأ');
  await waitFor('creation form', `!!document.querySelector('[data-ppt-studio-form]')`);
  ok('form v5.304: basics only first screen (source/count/lang/professional/generate)',
    await ev(`(() => { const f = document.querySelector('[data-ppt-studio-form]');
      const vis = (el) => !!el && el.offsetParent !== null;
      const basics = [...f.querySelectorAll(':scope > .ppt-basics select')];
      const gen = [...f.querySelectorAll('button')].find((b) => b.textContent.includes('ولّد الشرائح'));
      const adv = f.querySelector('[data-ppt-advanced]');
      return vis(f.querySelector(':scope > .field select')) && basics.length === 2 && basics.every(vis)
        && vis(f.querySelector('[data-ppt-professional]')) && vis(gen)
        && gen.getBoundingClientRect().bottom <= innerHeight
        && adv.getBoundingClientRect().bottom <= gen.getBoundingClientRect().top + 1; })()`));
  ok('form v5.304: advanced + provider collapsed by default, template/theme/font inside advanced',
    await ev(`(() => { const a = document.querySelector('[data-ppt-advanced]');
      const design = [...a.querySelectorAll('.ppt-design select')];
      const provider = a.querySelector('details');
      return !!a && !a.open && a.textContent.includes('API') && design.length === 3
        && design.every((x) => x.offsetParent === null) && !!provider && !provider.open; })()`));
  ok('form v5.304: no stale v5.298 version label',
    await ev(`!document.querySelector('[data-ppt-studio-form]').textContent.includes('v5.298')`));
  ok('form v5.304: professional checkbox glued beside its RTL text',
    await ev(`(() => { const cb = document.querySelector('[data-ppt-professional]');
      const tx = cb.closest('label').querySelector('span');
      const a = cb.getBoundingClientRect(), b = tx.getBoundingClientRect();
      return Math.abs(a.top - b.top) <= 8 && a.left - b.right >= -2 && a.left - b.right <= 14; })()`));
  ok('form: cancel hidden before generation (patch fix)',
    await ev(`(() => { const b = [...document.querySelectorAll('[data-ppt-studio-form] button')].find((x) => x.textContent.trim() === 'إلغاء');
      return !!b && b.offsetParent === null; })()`));
  await shot('ppt-studio-form-basic-390.png');
  await ev(`document.querySelector('[data-ppt-advanced] summary').click()`);
  await sleep(400);
  ok('form: anatomy fields hidden until enabled',
    await ev(`(() => { const g = document.querySelector('[data-anatomy-fields]'); return !!g && g.hidden; })()`));
  await ev(`(() => { const cb = document.querySelector('[data-ppt-advanced] input[type=checkbox][aria-label*="تشريح"]')
    || [...document.querySelectorAll('[data-ppt-advanced] input[type=checkbox]')].find((c) => c.closest('label')?.textContent.includes('BodyParts3D'));
    cb.click(); })()`);
  await sleep(300);
  ok('form: anatomy fields appear when enabled',
    await ev(`(() => { const g = document.querySelector('[data-anatomy-fields]'); return !!g && !g.hidden; })()`));
  await ev(`document.querySelector('[data-ppt-professional]').click()`);
  await sleep(300);
  ok('professional: toggle sets bilingual + F template + bold-ready',
    await ev(`(() => { const f = document.querySelector('[data-ppt-studio-form]');
      const sels = [...f.querySelectorAll('select')].map((x) => x.value);
      return document.querySelector('[data-ppt-professional]').checked && sels.includes('both') && sels.includes('F')
        && localStorage.getItem('apex-ppt-professional') === '1'; })()`));
  await shot('ppt-studio-form-advanced-390.png');
  await ev(`(() => { const m = document.querySelector('[data-ppt-studio-form]').closest('.modal, [role=dialog]') || document;
    const b = [...m.querySelectorAll('button')].find((x) => x.textContent.trim() === 'إغلاق'); if (b) b.click(); })()`);
  await sleep(500);

  /* ---- blank deck editor ---- */
  await ev(`window.confirm = () => true;`);
  await clickText('[data-ppt-studio-entry]', 'إنشاء عرض جديد');
  await waitFor('studio home 2', `!!document.querySelector('[data-ppt-studio-home]')`);
  await ev(`(() => { const rows = [...document.querySelectorAll('[data-ppt-studio-home] .list-item')];
    const r = rows.find((x) => x.textContent.includes('عرض فارغ')); r.querySelector('button').click(); })()`);
  await waitFor('editor', `!!document.querySelector('[data-aps-editor]')`);
  const setField = async (label, value) => {
    await ev(`(() => { const el = document.querySelector('[data-aps-editor] [aria-label="${label}"]');
      el.focus(); el.value = ${JSON.stringify(value)};
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true })); el.blur(); })()`);
    await sleep(300);
  };
  await setField('عنوان الشريحة', 'القلب — عنوان محرر');
  await clickText('[data-aps-editor]', 'شريحة');
  ok('editor: add slide', await ev(`document.querySelectorAll('[data-aps-editor] .aps-chip').length === 3`));
  await setField('عنوان الشريحة', 'شريحة مضافة');
  await setField('نص الشريحة', 'نقطة أولى محررة\nنقطة ثانية محررة');
  ok('editor: title+body edit reflected in preview',
    await ev(`(() => { const p = document.querySelector('[data-aps-editor] .aps-prev');
      return p.textContent.includes('شريحة مضافة') && p.textContent.includes('نقطة أولى محررة'); })()`));
  await clickText('[data-aps-editor]', 'تكرار');
  ok('editor: duplicate slide', await ev(`document.querySelectorAll('[data-aps-editor] .aps-chip').length === 4`));
  await ev(`[...document.querySelectorAll('[data-aps-editor] button')].find((b) => b.textContent.trim() === '↑').click()`);
  await sleep(400);
  ok('editor: reorder moves selection up',
    await ev(`document.querySelector('[data-aps-editor] .aps-chip.on').dataset.slide === '1'`));
  await clickText('[data-aps-editor]', 'حذف');
  ok('editor: delete with confirm', await ev(`document.querySelectorAll('[data-aps-editor] .aps-chip').length === 3`));
  await clickText('[data-aps-editor]', 'تراجع');
  ok('editor: undo restores deleted slide', await ev(`document.querySelectorAll('[data-aps-editor] .aps-chip').length === 4`));
  await clickText('[data-aps-editor]', 'إعادة');
  ok('editor: redo re-deletes', await ev(`document.querySelectorAll('[data-aps-editor] .aps-chip').length === 3`));
  // global font stepper persists
  await ev(`localStorage.removeItem('apex-ppt-font-scale')`);
  await clickText('[data-aps-editor]', 'A+');
  ok('font: global A+ persisted as preference',
    await ev(`Number(localStorage.getItem('apex-ppt-font-scale')) > 1.3`));
  ok('font: % shown', await ev(`/\\d+%/.test(document.querySelector('[data-aps-editor]').textContent)`));
  // per-slide typography + overflow warning
  await ev(`(() => { const d = document.querySelector('[data-aps-editor] details'); d.open = true; })()`);
  await sleep(200);
  await ev(`(() => { const r = document.querySelector('[data-aps-editor] input[type=range][aria-label="خط هذه الشريحة"]');
    r.value = 160; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(300);
  await setField('نص الشريحة', Array.from({ length: 14 }, (_, i) => 'سطر طويل للفيض رقم ' + (i + 1) + ' مع نص إضافي كثير').join('\n'));
  await sleep(600);
  ok('font: overflow warning instead of silent clipping',
    await ev(`document.querySelector('[data-aps-editor] .aps-warn').textContent.includes('فيض')`));
  await setField('نص الشريحة', 'نقطة أولى محررة\nنقطة ثانية محررة');
  await shot('ppt-studio-editor-390.png');
  // save draft offline, close, continue
  await browser.S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await clickText('[data-aps-editor]', 'حفظ مسودة');
  ok('offline: draft saved while offline',
    await ev(`(JSON.parse(localStorage.getItem('apex-ppt-studio-drafts') || '[]')).length >= 1`));
  await ev(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.trim() === 'إغلاق').pop(); if (b) b.click(); })()`);
  await sleep(500);
  await clickText('[data-ppt-studio-entry]', 'متابعة التحرير');
  await waitFor('studio home drafts', `!!document.querySelector('[data-ppt-studio-home]')`);
  ok('offline: draft listed for continue-editing',
    await ev(`document.querySelector('[data-ppt-studio-home]').textContent.includes('متابعة')`));
  await ev(`(() => { const rows = [...document.querySelectorAll('[data-ppt-studio-home] .list-item')];
    const r = rows.find((x) => x.textContent.includes('متابعة')); r.querySelector('button').click(); })()`);
  await waitFor('editor reopened', `!!document.querySelector('[data-aps-editor]')`);
  ok('offline: draft reopened with edits intact',
    await ev(`document.querySelector('[data-aps-editor]').textContent.includes('القلب')`));
  await browser.S('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await ev(`(() => { const d = document.querySelector('[data-aps-editor] details'); d.open = true;
    const cb = document.querySelector('[data-aps-editor] input[type=checkbox][aria-label="نص أتخن"]');
    if (cb && !cb.checked) cb.click(); })()`);
  await sleep(400);
  ok('professional: bold body toggle in editor typography',
    await ev(`document.querySelector('[data-aps-editor] .aps-prev .b').style.fontWeight === '700'`));
  // export after edit -> real PPTX download, unzip/XML check in node
  await clickText('[data-ppt-deck-editor]', 'تنزيل PPTX');
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    if (await ev(`document.querySelector('[data-ppt-deck-editor]').textContent.includes('تم تنزيل الملف')`)) break;
  }
  ok('export: download triggered after edit',
    await ev(`document.querySelector('[data-ppt-deck-editor]').textContent.includes('تم تنزيل الملف')`));
  // headless download dir is unreliable; prove the same built file via
  // save-to-library and unzip its bytes in node.
  await clickText('[data-ppt-deck-editor]', 'حفظ في المكتبة');
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    if (await ev(`document.querySelector('[data-ppt-deck-editor]').textContent.includes('فتح الشرائح')`)) break;
  }
  const exportedB64 = await ev(`(async () => {
    const db = __r('js/database/db.js'); const repo = __r('js/services/repo.js');
    const docs = await db.getAll('documents');
    const d = docs.filter((x) => x.kind === 'pptx').sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
    if (!d) return '';
    const blob = await repo.getBlob(d.blobId);
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode(...buf.subarray(i, i + 8192));
    return btoa(bin);
  })()`);
  ok('export: PPTX built after edit (saved to library)', !!exportedB64);
  if (exportedB64) {
    const zip = await JSZip.loadAsync(Buffer.from(exportedB64, 'base64'));
    const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    const xml = (await Promise.all(names.map((n) => zip.file(n).async('string')))).join(' ');
    ok('export: edited title+body inside PPTX XML',
      xml.includes('شريحة مضافة') && xml.includes('نقطة أولى محررة'));
    ok('export: bold body runs in PPTX XML (professional)', /b="1"/.test(xml));
    ok('export: no API secret in PPTX metadata',
      !/sk-|api[_-]?key/i.test(xml + (await zip.file('docProps/core.xml').async('string'))));
  }
  await ev(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.trim() === 'إغلاق').pop(); if (b) b.click(); })()`);
  await sleep(500);

  /* ---- reader with embedded media/motion fixture ---- */
  const fixture = await fixturePptx();
  const docId = await ev(`(async () => {
    const bin = atob(${JSON.stringify(fixture)});
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const f = new File([bytes], 'وسائط-وحركة.pptx', { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    const repo = __r('js/services/repo.js');
    const rec = await repo.addDocumentFromFile(f, {});
    return rec.id;
  })()`);
  ok('reader: fixture saved to library', !!docId);
  await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '×'); if (b) b.click(); })()`);
  await ev(`location.hash = '#/library/doc/' + ${JSON.stringify(docId)};`);
  await waitFor('ppt reader', `!!document.querySelector('.ppt-viewer .ppt-bar2')`);
  await sleep(1200);
  await ev(`(() => { const v = document.querySelector('.ppt-viewer');
    if (v.classList.contains('tools-hidden')) document.querySelector('.pdf-tools-show')?.click(); })()`);
  await sleep(500);
  ok('reader: exactly 2 toolbar rows at 390px',
    await ev(`document.querySelectorAll('.ppt-viewer [data-ppt-row]').length === 2`));
  ok('reader: row1 prev/next/zoom/fit, row2 thumbs/notes/pen/search/more',
    await ev(`(() => { const ids = (r) => [...document.querySelectorAll('[data-ppt-row="' + r + '"] [data-btn-id]')].map((b) => b.dataset.btnId);
      const r1 = ids(1), r2 = ids(2);
      return ['prev','next','zoomOut','zoomIn','fit'].every((x) => r1.includes(x))
        && JSON.stringify(r2) === JSON.stringify(['thumbs','notes','pen','search','more']); })()`));
  ok('reader: no duplicate pen/anatomy buttons',
    await ev(`(() => { const all = [...document.querySelectorAll('.ppt-viewer [data-btn-id]')].map((b) => b.dataset.btnId);
      return all.filter((x) => x === 'pen').length === 1 && all.filter((x) => x === 'anatomy').length === 1
        && !document.querySelector('.ppt-viewer .axo-summon'); })()`));
  ok('reader: every toolbar button has accessible name',
    await ev(`[...document.querySelectorAll('.ppt-viewer [data-btn-id]')].every((b) => (b.getAttribute('aria-label') || b.textContent.trim()).length > 0)`));
  await shot('ppt-studio-reader-390.png');
  // embedded media play buttons on slide 1
  await waitFor('media play buttons', `document.querySelectorAll('.ppt-media-play').length >= 2`);
  ok('media: embedded video+audio play buttons inside slide',
    await ev(`(() => { const labels = [...document.querySelectorAll('.ppt-media-play')].map((b) => b.textContent);
      return labels.some((t) => t.includes('فيديو')) && labels.some((t) => t.includes('الصوت')); })()`));
  ok('media: GIF rendered as image', await ev(`[...document.querySelectorAll('.ppt-slide img')].some((i) => i.src.startsWith('blob:'))`));
  ok('media: external hyperlink clickable', await ev(`!!document.querySelector('.ppt-slide a[href="https://example.org/"]')`));
  await shot('ppt-studio-media-slide-390.png');
  await ev(`[...document.querySelectorAll('.ppt-media-play')].find((b) => b.textContent.includes('فيديو')).click()`);
  await waitFor('video element', `!!document.querySelector('video[data-ppt-media="video"]')`);
  await sleep(900);
  ok('media: embedded video actually plays (offline bytes from PPTX)',
    await ev(`(() => { const v = document.querySelector('video[data-ppt-media="video"]');
      return !!v && v.readyState >= 2 && !v.error; })()`));
  await ev(`[...document.querySelectorAll('.ppt-media-play')].find((b) => b.textContent.includes('الصوت')).click()`);
  await waitFor('audio element', `!!document.querySelector('audio[data-ppt-media="audio"]')`);
  await sleep(700);
  ok('media: embedded audio actually plays',
    await ev(`(() => { const a = document.querySelector('audio[data-ppt-media="audio"]');
      return !!a && a.readyState >= 2 && !a.error; })()`));
  // notes
  await clickText('.ppt-viewer', 'ملاحظات');
  await sleep(500);
  ok('reader: speaker notes shown', await ev(`document.querySelector('.ppt-notes').textContent.includes('ملاحظة متحدث')`));
  // more menu
  await clickText('.ppt-viewer', 'المزيد');
  await sleep(300);
  ok('reader: More menu has explain/notes/timer/ocr/anatomy/reset/download/hide/fullscreen/customize',
    await ev(`(() => { const ids = [...document.querySelectorAll('.ppt-more-menu [data-btn-id]')].map((b) => b.dataset.btnId);
      return ['timer','ocr','anatomy','resetSlide','resetAll','download','hide','fullscreen','customize','motion'].every((x) => ids.includes(x)); })()`));
  await shot('ppt-studio-more-menu-390.png');
  await clickText('.ppt-viewer', 'المزيد');
  // slide 2 transition + entrance animation
  await ev(`(() => { const i = document.querySelector('.ppt-viewer .pdf-page-input');
    i.value = 2; i.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  let motionOk = false;
  for (let i = 0; i < 14 && !motionOk; i++) {
    await sleep(300);
    motionOk = await ev(`(() => { const page = document.querySelector('.ppt-page[data-n="2"] .ppt-slide');
      return !!page && page.getAnimations({ subtree: true }).length > 0; })()`);
  }
  ok('motion: transition/entrance animation runs on slide 2', motionOk);
  await shot('ppt-studio-motion-slide-390.png');
  // slide 3 unsupported labelled
  await ev(`(() => { const i = document.querySelector('.ppt-viewer .pdf-page-input');
    i.value = 3; i.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(1600);
  ok('motion: unsupported transition labelled, not silent',
    await ev(`document.body.textContent.includes('blinds') || !!document.querySelector('.ppt-motion-badge')`));
  ok('media: OLE object labelled unsupported',
    await ev(`document.body.textContent.includes('OLE')`));
  await shot('ppt-studio-unsupported-390.png');
  // motion toggle off stops animations
  await ev(`document.querySelector('[data-btn-id="prev"]').click()`);
  await sleep(400);
  await clickText('.ppt-viewer', 'المزيد');
  await ev(`document.querySelector('[data-btn-id="motion"]').click()`);
  await sleep(300);
  ok('motion: toggle off persisted', await ev(`localStorage.getItem('apex-ppt-motion') === '0'`));
  await ev(`document.querySelector('[data-btn-id="next"]').click()`);
  await sleep(600);
  ok('motion: no animation after toggle off + navigation',
    await ev(`(() => { const page = document.querySelector('.ppt-page[data-n="3"] .ppt-slide');
      return !page || page.getAnimations({ subtree: true }).length === 0; })()`));
  await ev(`localStorage.setItem('apex-ppt-motion', '1')`);
  // button customization: hide search, pin OCR, focus, reset; persists after reload
  await ev(`document.querySelector('[data-btn-id="prev"]').click()`);
  await sleep(400);
  await clickText('.ppt-viewer', 'المزيد');
  await ev(`document.querySelector('[data-btn-id="customize"]').click()`);
  await waitFor('customizer', `!!document.querySelector('.aps-sheet')`);
  await shot('ppt-studio-button-customize-390.png');
  const custClick = async (id, labelPart) => {
    await ev(`(() => { const row = document.querySelector('.aps-brow[data-btn-id="${id}"]');
      const b = [...row.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || '').includes(${JSON.stringify(labelPart)}));
      b.click(); })()`);
    await sleep(350);
  };
  await custClick('search', 'إخفاء');
  ok('buttons: hide search applies immediately',
    await ev(`document.querySelector('.ppt-viewer [data-btn-id="search"]').style.display === 'none'`));
  await custClick('ocr', 'تثبيت');
  ok('buttons: pin OCR moves it to row 2',
    await ev(`!!document.querySelector('[data-ppt-row="2"] [data-btn-id="ocr"]')`));
  await custClick('thumbs', 'تأخير');
  ok('buttons: reorder changes row order',
    await ev(`(() => { const ids = [...document.querySelectorAll('[data-ppt-row="2"] [data-btn-id]')].map((b) => b.dataset.btnId);
      return ids.indexOf('notes') < ids.indexOf('thumbs'); })()`));
  await ev(`(() => { const cb = [...document.querySelectorAll('.aps-sheet input[type=checkbox]')].pop(); cb.click(); })()`);
  await sleep(300);
  ok('buttons: focus mode hides floating buttons',
    await ev(`document.querySelector('.ppt-viewer').classList.contains('ppt-focus')`));
  ok('buttons: prefs saved per player',
    await ev(`(() => { const p = JSON.parse(localStorage.getItem('apex-btn-prefs:ppt-reader') || '{}');
      return p.hidden.includes('search') && p.pinned.includes('ocr') && p.focus === true; })()`));
  await ev(`[...document.querySelectorAll('.aps-sheet button')].find((b) => b.textContent.trim() === 'تم').click()`);
  await sleep(300);
  await browser.navigate('http://apex.test/#/library/doc/' + docId);
  await waitFor('reader after reload', `!!document.querySelector('.ppt-viewer .ppt-bar2')`);
  await sleep(900);
  await ev(`(() => { const v = document.querySelector('.ppt-viewer');
    if (v.classList.contains('tools-hidden')) document.querySelector('.pdf-tools-show')?.click(); })()`);
  await sleep(500);
  ok('buttons: prefs persist after reload',
    await ev(`document.querySelector('.ppt-viewer [data-btn-id="search"]').style.display === 'none'
      && !!document.querySelector('[data-ppt-row="2"] [data-btn-id="ocr"]')`));
  // reset to default
  await clickText('.ppt-viewer', 'المزيد');
  await ev(`document.querySelector('[data-btn-id="customize"]').click()`);
  await waitFor('customizer 2', `!!document.querySelector('.aps-sheet')`);
  await ev(`[...document.querySelectorAll('.aps-sheet button')].find((b) => b.textContent.includes('إعادة للافتراضي')).click()`);
  await sleep(400);
  ok('buttons: reset to default one tap',
    await ev(`document.querySelector('.ppt-viewer [data-btn-id="search"]').style.display !== 'none'
      && !document.querySelector('[data-ppt-row="2"] [data-btn-id="ocr"]')`));
  await ev(`[...document.querySelectorAll('.aps-sheet button')].find((b) => b.textContent.trim() === 'تم').click()`);
  await sleep(300);

  /* ---- v5.304 device layout with a real PPTX source ---- */
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/#/ai');
  await waitFor('ai home again', `!!document.querySelector('[data-ppt-studio-entry]')`);
  await sleep(500);
  await clickText('[data-ppt-studio-entry]', 'إنشاء عرض جديد');
  await waitFor('studio home 3', `!!document.querySelector('[data-ppt-studio-home]')`);
  await clickText('[data-ppt-studio-home]', 'ابدأ');
  await waitFor('creation form 2', `!!document.querySelector('[data-ppt-studio-form]')`);
  await ev(`(() => { const f = document.querySelector('[data-ppt-studio-form]');
    const sel = f.querySelector(':scope > .field select');
    const opt = [...sel.options].find((o) => o.textContent.includes('وسائط-وحركة'));
    sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(300);
  ok('device: PPTX source keeps basics + generate on first phone screen, advanced closed',
    await ev(`(() => { const f = document.querySelector('[data-ppt-studio-form]');
      const gen = [...f.querySelectorAll('button')].find((b) => b.textContent.includes('ولّد الشرائح'));
      return !f.querySelector('[data-ppt-advanced]').open
        && gen.getBoundingClientRect().bottom <= innerHeight; })()`));
  await shot('ppt-fix-v5304-phone-basic-390.png');
  await ev(`document.querySelector('[data-ppt-advanced] summary').click()`);
  await sleep(400);
  ok('device: every visible checkbox is beside its text (same row, RTL adjacency)',
    await ev(`(() => { const rows = [...document.querySelectorAll('[data-ppt-studio-form] .ppt-check')]
      .filter((l) => l.offsetParent !== null);
      return rows.length >= 5 && rows.every((l) => {
        const cb = l.querySelector('input[type=checkbox]'), tx = l.querySelector('span');
        if (!cb || !tx) return false;
        const a = cb.getBoundingClientRect(), b = tx.getBoundingClientRect();
        return Math.abs(a.top - b.top) <= 8 && a.left - b.right >= -2 && a.left - b.right <= 14;
      }); })()`));
  ok('device: page range is one compact row (from – to), not two stacked fields',
    await ev(`(() => { const r = document.querySelector('[data-ppt-studio-form] .ppt-range');
      const ins = [...r.querySelectorAll('input')].map((x) => x.getBoundingClientRect());
      return ins.length === 2 && Math.abs(ins[0].top - ins[1].top) <= 2
        && ins[0].width > 80 && ins[1].width > 80; })()`));
  ok('device: no horizontal overflow in form at 390px',
    await ev(`(() => { const m = document.querySelector('[data-ppt-studio-form]').closest('.modal');
      return m.scrollWidth <= m.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; })()`));
  await shot('ppt-fix-v5304-phone-advanced-390.png');
  await browser.setViewport(834, 1112);
  await sleep(400);
  ok('tablet: modal uses width, design fields in 3 columns, no overflow',
    await ev(`(() => { const f = document.querySelector('[data-ppt-studio-form]');
      const m = f.closest('.modal');
      const tops = [...f.querySelectorAll('.ppt-design .field')].map((x) => Math.round(x.getBoundingClientRect().top));
      return m.getBoundingClientRect().width > 700 && Math.max(...tops) - Math.min(...tops) <= 2
        && m.scrollWidth <= m.clientWidth + 1; })()`));
  await shot('ppt-fix-v5304-tablet-834.png');
  await browser.setViewport(320, 700);
  await sleep(400);
  ok('small phone 320px: basics stay 2-column, no horizontal overflow',
    await ev(`(() => { const f = document.querySelector('[data-ppt-studio-form]');
      const fields = [...f.querySelectorAll('.ppt-basics .field')].map((x) => x.getBoundingClientRect());
      const m = f.closest('.modal');
      return Math.abs(fields[0].top - fields[1].top) <= 2 && m.scrollWidth <= m.clientWidth + 1; })()`));
  await shot('ppt-fix-v5304-phone-320.png');
  await browser.setViewport(390, 844);

  const realErrors = browser.errors.filter((e) => !/favicon|404/.test(e));
  ok('zero new console errors', realErrors.length === 0, realErrors.slice(0, 4).join(' | '));
} catch (e) {
  fail++;
  console.log('FAIL harness', e.message);
  console.log('errors:', browser.errors.slice(0, 6).join(' | '));
} finally {
  await browser.close();
}
console.log(`\nPPT-STUDIO-V5298: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
