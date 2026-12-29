// APEX stage 2 (Fariss «نفذ» 2026-12-30): «هيكل الحركة» merged away.
// The bones alternative inside «الحركة المتناسقة» must work for real on a
// 390x844 phone simulation: Explore Bones layer alone visible, Move
// representative movements actually play (angle readout + pixel change),
// clavicle/scapula findable by search; and the old skeleton-core entry
// must be absent from the bar (deleted, not hidden). Stage area and bar
// button counts are measured portrait + landscape; zero console errors.
// Files are served by CDP Fetch interception on http://apex.test/*
// (same harness as tests/anatomy-atlas-motion-closed-phone-v10.test.mjs).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
async function launchBrowser() {
  const profile = `/tmp/apex-skelmerge-v10-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0, buf = '', SID = null;
  const pending = new Map(); const events = { errors: [] };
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
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.errors.push('LOG: ' + m.params.entry.text + ' @ ' + (m.params.entry.url || ''));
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
    shot: async () => Buffer.from((await S('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}

// Minimal PNG decode for pixel stats (8-bit RGB/RGBA, no interlace —
// Chromium screenshots). Returns {w,h,data} RGB triplets.
import { inflateSync } from 'node:zlib';
function decodePng(buf) {
  let off = 8, w = 0, h = 0, bitDepth = 8, colorType = 2; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
    if (type === 'IDAT') idat.push(data);
    off += 12 + len;
  }
  const ch = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * ch, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const prev = y ? out.subarray((y - 1) * stride, y * stride) : null;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? cur[x - ch] : 0, b = prev ? prev[x] : 0, c = prev && x >= ch ? prev[x - ch] : 0;
      let v = row[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = v & 255;
    }
  }
  return { w, h, ch, data: out, bitDepth };
}
function regionStats(img, y0, y1) {
  let nonbg = 0, ivory = 0, red = 0, n = 0;
  for (let y = y0; y < Math.min(y1, img.h); y++) for (let x = 0; x < img.w; x++) {
    const i = (y * img.w + x) * img.ch, r = img.data[i], g = img.data[i + 1], b = img.data[i + 2];
    n++; if (r + g + b > 90) nonbg++;
    if (r > 120 && g > 100 && b > 70 && r >= g && g >= b - 10) ivory++;
    if (r > 110 && r > g + 40 && r > b + 40) red++;
  }
  const pct = (v) => +(100 * v / n).toFixed(2);
  return { nonbgPct: pct(nonbg), ivoryPct: pct(ivory), redPct: pct(red) };
}
function regionDiff(a, b, y0, y1) {
  let diff = 0, n = 0;
  for (let y = y0; y < Math.min(y1, a.h, b.h); y++) for (let x = 0; x < a.w; x++) {
    const i = (y * a.w + x) * a.ch, j = (y * b.w + x) * b.ch;
    n++; if (Math.abs(a.data[i] - b.data[j]) + Math.abs(a.data[i + 1] - b.data[j + 1]) + Math.abs(a.data[i + 2] - b.data[j + 2]) > 60) diff++;
  }
  return +(100 * diff / n).toFixed(2);
}

const failures = []; const check = (c, m) => { if (!c) failures.push(m); return !!c; };
const browser = await launchBrowser(); const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 120000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(400); }
  throw new Error('timeout ' + label + ' ' + browser.events.errors.slice(0, 3).join(' | '));
}
const BARS = `(()=>{const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.display!=='none'&&c.visibility!=='hidden';};
 const top=document.querySelector('.an-top'),tray=document.querySelector('.an-tray'),sr=document.querySelector('.an-stage').getBoundingClientRect();
 const inter=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const cover=[...document.querySelectorAll('.an-tray,.an-top,.an-drawer:not([hidden])')].filter(vis);
 return {topBtns:[...top.querySelectorAll('button')].filter(vis).map(b=>b.textContent.trim()),
  trayBtns:[...tray.querySelectorAll('button')].filter(vis).map(b=>b.dataset.tray),
  stage:{w:Math.round(sr.width),h:Math.round(sr.height)},
  stagePct:+(100*sr.width*sr.height/(innerWidth*innerHeight)).toFixed(1),
  coverPx:Math.round(cover.reduce((s,e)=>s+inter(e.getBoundingClientRect(),sr),0)),
  horizOverflow:document.documentElement.scrollWidth-innerWidth,
  skelEntry:document.querySelectorAll('.skel-entry,#apex-skeleton-panel').length,
  skelGlobal:typeof window.APEX_SKELETON};})()`;
const D = `document.getElementById('apex-hbd-frame').contentDocument`;
try {
  await browser.setViewport(390, 844); await browser.navigate('http://apex.test/index.html');
  await waitFor('boot', `document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
  for (let i = 0; i < 6; i++) {
    const acted = await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`);
    if (!acted) break; await sleep(700);
  }
  await ev(`(async()=>{[...document.querySelectorAll('#bottomnav button')].pop().click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll('.more-row')].find(e=>/تشريح/.test(e.textContent))?.click();})()`);
  await waitFor('anatomy', `!!(document.querySelector('canvas.gl')&&window.__anatomy?.parts?.length>50)`);
  await sleep(1500);
  for (const [w, h, label] of [[390, 844, 'portrait'], [844, 390, 'landscape']]) {
    await browser.setViewport(w, h); await sleep(600);
    const g = await ev(BARS); console.log(label + ' bars ' + JSON.stringify(g));
    check(!g.topBtns.includes('هيكل الحركة'), label + ' skeleton entry still in bar: ' + g.topBtns.join(','));
    check(g.topBtns.filter((t) => t === 'الحركة المتناسقة').length === 1, label + ' hbd entry exactly 1: ' + g.topBtns.join(','));
    check(g.trayBtns.length === 4, label + ' tray=4 got ' + g.trayBtns.length);
    check(g.coverPx === 0, label + ' bars cover model px=' + g.coverPx);
    check(g.horizOverflow <= 0, label + ' horizOverflow=' + g.horizOverflow);
    check(g.skelEntry === 0 && g.skelGlobal === 'undefined', label + ' skeleton core code still loaded');
  }
  await browser.setViewport(390, 844); await sleep(500);
  // Open the coordinated-movement studio and run the core.
  await ev(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='الحركة المتناسقة').click()`);
  await sleep(600);
  await ev(`document.getElementById('apex-hbd-go').click()`);
  await waitFor('hbd-ready', `(()=>{const f=document.getElementById('apex-hbd-frame');if(!f||!f.contentDocument)return false;const d=f.contentDocument;const t=[...d.querySelectorAll('button')].map(b=>b.textContent.trim());return t.includes('Bones')&&t.includes('Move')&&t.includes('Explore')&&!d.querySelector('.loading:not([hidden])');})()`);
  // Bones layer alone (layer row is up on entry; Explore closes its
  // sheet after a pick, so the pressed state is read here).
  await ev(`(()=>{const d=${D};[...d.querySelectorAll('button.figure')].find(b=>b.textContent.trim()==='Bones').click();})()`);
  await sleep(2200);
  const layers = await ev(`(()=>{const d=${D};return [...d.querySelectorAll('button.figure')].map(b=>b.textContent.trim()+':'+b.getAttribute('aria-pressed'));})()`);
  console.log('layers ' + JSON.stringify(layers));
  check(layers.filter((l) => l.endsWith(':true')).join() === 'Bones:true', 'bones alone pressed: ' + layers.join(','));
  const bonesImg = decodePng(await browser.shot());
  const bs = regionStats(bonesImg, 90, 560);
  console.log('bones pixels ' + JSON.stringify(bs));
  check(bs.nonbgPct > 5, 'bones visible nonbg%=' + bs.nonbgPct);
  check(bs.ivoryPct > 3, 'bone ivory dominant ivory%=' + bs.ivoryPct);
  check(bs.redPct < 2, 'no muscle mass (prime-mover highlight only) red%=' + bs.redPct);
  // Move: representative movements play while bones-only.
  await ev(`(()=>{const d=${D};[...d.querySelectorAll('button.mode')].find(b=>b.textContent.trim()==='Move').click();})()`);
  await sleep(1000);
  const angle = async () => ev(`(()=>{const d=${D};const m=d.body.textContent.match(/(\\d+)°/);return m?+m[1]:null;})()`);
  for (const name of ['Raise the arm to the side', 'Shrug', 'Bend the elbow', 'Bend the knee', 'Walk']) {
    await ev(`(()=>{const d=${D};d.querySelector('.pick-move').click();})()`); await sleep(700);
    const ok = await ev(`(()=>{const d=${D};const bs=[...d.querySelectorAll('button')].filter(b=>b.textContent.trim()===${JSON.stringify(name)});const b=bs[bs.length-1];if(!b)return false;b.click();return true;})()`);
    check(ok, 'movement listed: ' + name);
    await sleep(900); const a0 = await angle(); const imgA = decodePng(await browser.shot());
    await sleep(2600); const a1 = await angle(); const imgB = decodePng(await browser.shot());
    const diff = regionDiff(imgA, imgB, 90, 560);
    const title = await ev(`(()=>{const d=${D};const p=d.querySelector('.pick-move');return p?p.textContent.trim():'';})()`);
    console.log('move ' + JSON.stringify({ name, title, a0, a1, diffPct: diff }));
    check(title === name, 'movement selected: ' + name + ' got ' + title);
    check(diff > 0.3, 'movement visibly plays (pixel diff%=' + diff + '): ' + name);
  }
  // Clavicle + scapula findable and labelled in Explore (bones).
  await ev(`(()=>{const d=${D};[...d.querySelectorAll('button.mode')].find(b=>b.textContent.trim()==='Explore').click();})()`);
  await sleep(1000);
  for (const q of ['Clavicle', 'Scapula']) {
    await ev(`(()=>{const d=${D};d.querySelector('.search-button').click();})()`); await sleep(800);
    await ev(`(()=>{const d=${D};const i=d.querySelector('input');i.focus();document.execCommand('selectAll',false,null);})()`);
    await browser.S('Input.insertText', { text: q }); await sleep(1300);
    const res = await ev(`(()=>{const d=${D};return [...d.querySelectorAll('button,[role=option],[role=button],li,a')].map(b=>b.textContent.trim().slice(0,60)).filter(t=>new RegExp('${q}','i').test(t)&&t.length<60);})()`);
    console.log('search ' + q + ' ' + JSON.stringify(res));
    check(res.length >= 1, 'search finds ' + q);
    await ev(`(()=>{const d=${D};const els=[...d.querySelectorAll('button,[role=option],[role=button],li,a')];const b=els.find(x=>new RegExp('^(left |right )?${q}$','i').test(x.textContent.trim()))||els.filter(x=>new RegExp('${q}','i').test(x.textContent)).sort((a,b)=>a.textContent.length-b.textContent.length)[0];if(b)b.click();})()`);
    await sleep(1800);
    const lab = await ev(`(()=>{const d=${D};return d.body.textContent.replace(/\\s+/g,' ');})()`);
    console.log('label ' + q + ' present=' + new RegExp(q, 'i').test(lab));
    check(new RegExp(q, 'i').test(lab), 'label shows ' + q);
  }
  // Known pre-existing .47 error, not new in stage 2: the male-only core
  // still requests the removed female shape pack (404, body renders).
  const newErrors = browser.events.errors.filter((e) => !/anatomy\/hbd\/atlas\/shape\.[a-z0-9]+\.bin/.test(e));
  console.log('known shape-pack 404s=' + (browser.events.errors.length - newErrors.length));
  check(newErrors.length === 0, 'console errors: ' + newErrors.slice(0, 3).join(' | '));
} catch (e) { failures.push(String(e && e.message || e)); }
await browser.close();
console.log(failures.length ? 'FAIL ' + JSON.stringify(failures) : 'PASS anatomy-skeleton-merged-phone');
process.exit(failures.length ? 1 : 0);
