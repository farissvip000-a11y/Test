// v5.307 Fariss anatomy fixes e2e (390x844): sequential taps on different
// structures + system switches + layer toggles, zero errors, exactly one
// compact card, old studio dissolved, anatomical tray icons, no square bg.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

// Minimal real multi-page PDF with a text layer + large headings.
function makePdf(pages) {
  const objs = [];
  const add = (body) => { objs.push(body); return objs.length; };
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const pageIds = [];
  for (let n = 1; n <= pages; n++) {
    const stream = `BT /F1 22 Tf 56 760 Td (Lower Limb Chapter Page ${n}) Tj ET\nBT /F1 12 Tf 56 720 Td (Femur tibia fibula patella muscles nerves vessels page ${n} study text for the private sheet viewer.) Tj ET`;
    const contentId = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    pageIds.push(add(`<< /Type /Page /Parent PAGES /MediaBox [0 0 595 842] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`));
  }
  const pagesId = add(`<< /Type /Pages /Kids [${pageIds.map((i) => i + ' 0 R').join(' ')}] /Count ${pages} >>`);
  const catalogId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let out = '%PDF-1.4\n'; const offsets = [0];
  objs.forEach((body, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${body.replace('PAGES', pagesId + ' 0 R')}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) out += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, 'latin1');
}

async function launchBrowser() {
  const profile = `/tmp/apex-split222-${process.pid}-${Date.now()}`;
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
    evaluate, errors, navigate: (url) => S('Page.navigate', { url }),
    setViewport: (width, height = 844) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} },
  };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(label, expr, timeout = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(400); }
  throw new Error('timeout: ' + label + ' errors=' + browser.errors.slice(0,4).join(' | '));
}
let n=0; const ok=(c,m)=>{assert(c,m);n++;console.log('ok',m);};
try {
  await browser.setViewport(390, 844);
  await browser.navigate('http://apex.test/index.html');
  await waitFor('boot', `!!(window.ApexBridge && document.querySelectorAll('#bottomnav button').length === 6)`);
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
  await waitFor('anatomy+tray', `!!(document.querySelector('canvas.gl') && document.querySelector('.an-tray') && window.__anatomy?.parts?.length > 50)`);
  await sleep(1500);
  const snap = () => ev(`(() => { const root=document.querySelector('.an-root');
    const card=document.querySelector('.an-card'); const cr=card&&!card.hidden?card.getBoundingClientRect():null;
    const panel=document.querySelector('.apex238-panel'); const pr=panel?panel.getBoundingClientRect():null;
    const tray=[...document.querySelectorAll('.an-tray button')];
    return { cards: document.querySelectorAll('.an-card').length,
      oldStudio: document.querySelectorAll('.an-studio').length,
      oldTitle: /استوديو التشريح|Anatomy Studio/.test(root?root.textContent:''),
      tray: tray.map(b=>b.textContent.trim()), traySvg: tray.filter(b=>b.querySelector('svg')).length,
      trayBg: tray.map(b=>getComputedStyle(b).backgroundColor),
      labels: [...document.querySelectorAll('.an-lab')].filter(d=>!d.hidden).map(d=>d.textContent),
      cardH: cr?Math.round(cr.height):0, panelH: pr?Math.round(pr.height):0,
      cardText: card?card.textContent.slice(0,80):'',
      drawers: document.querySelectorAll('.an-drawer').length,
      colors: new Set(window.__anatomy.parts.slice(0,400).map(p=>(p.color||[]).map(v=>v.toFixed(2)).join(','))).size,
      parts: window.__anatomy.parts.length }; })()`);
  let s = await snap(); console.log(JSON.stringify(s));
  ok(s.oldStudio===0 && !s.oldTitle, 'old studio gone (no .an-studio, no title)');
  ok(s.tray.length===5 && s.traySvg===5, 'tray 5 anatomical svg icons: '+s.tray.join('/'));
  ok(s.trayBg.every(b=>/rgba\(0, 0, 0, 0\)|transparent/.test(b)), 'tray no square backgrounds');
  ok(s.colors>5, 'organs colored, distinct='+s.colors);
  // sequential taps on different structures (choose = tap path) + real canvas taps
  const names = await ev(`(async () => { const A=window.__anatomy; const out=[];
    const picks=[]; const seen=new Set();
    for (let i=0;i<A.parts.length && picks.length<6;i++){ const p=A.parts[i];
      if (p.visible && p.en && !seen.has(p.en)) { seen.add(p.en); picks.push(i); } }
    for (const i of picks) { A.choose(i,true); await new Promise(r=>setTimeout(r,450));
      out.push({en:A.parts[i].en, cards:document.querySelectorAll('.an-card').length,
        label:[...document.querySelectorAll('.an-lab')].filter(d=>!d.hidden).map(d=>d.textContent)}); }
    const cv=document.querySelector('canvas.gl'); const r=cv.getBoundingClientRect();
    for (const [fx,fy] of [[.5,.4],[.45,.55],[.55,.65]]) { A.tap(r.left+r.width*fx, r.top+r.height*fy);
      await new Promise(x=>setTimeout(x,350)); out.push({tap:true,cards:document.querySelectorAll('.an-card').length}); }
    return out; })()`);
  console.log(JSON.stringify(names));
  ok(names.every(x=>x.cards===1), 'exactly one card after sequential taps');
  ok(names.filter(x=>x.label).every(x=>x.label.length<=1), 'at most one English name label');
  s = await snap(); console.log(JSON.stringify(s));
  ok(s.panelH>0 && s.panelH<=844*0.34, 'compact card sheet panelH='+s.panelH);
  // layer toggle = the red disabled error path
  await ev(`document.querySelector('[data-tray="layers"]').click()`);
  await sleep(400);
  const layerRes = await ev(`(async () => { const btns=[...document.querySelectorAll('[data-drawer="layers"] .an-bar button')];
    const out={n:btns.length};
    for (const b of btns.slice(0,2)) { b.click(); await new Promise(r=>setTimeout(r,2500)); out[b.textContent.trim()]=b.disabled; }
    return out; })()`);
  console.log('layers',JSON.stringify(layerRes));
  ok(layerRes.n>0 && Object.values(layerRes).every(v=>v===false||typeof v==='number'), 'layer buttons re-enabled after await');
  // system switches: tray systems -> Muscles -> Sensory -> Skeleton, choose each time
  for (const sys of ['Muscles','Sensory','Skeleton']) {
    await ev(`document.querySelector('[data-tray="systems"]').click()`);
    await sleep(400);
    const clicked = await ev(`(() => { const b=[...document.querySelectorAll('.an-sysgrid button')].find(x=>x.textContent.includes('${sys}'));
      if (b) { b.click(); return true; } return false; })()`);
    ok(clicked, 'systems drawer -> '+sys);
    await waitFor(sys+' parts', `window.__anatomy?.parts?.length > 20 && !!document.querySelector('.an-tray')`, 90000);
    await sleep(1800);
    await ev(`(async () => { const A=window.__anatomy; const i=A.parts.findIndex(p=>p.visible&&p.en);
      if (i>=0) A.choose(i,true); await new Promise(r=>setTimeout(r,500)); })()`);
    s = await snap(); console.log(sys, JSON.stringify(s));
    ok(s.cards===1, sys+': single card (no accumulation)');
    ok(s.drawers===5, sys+': single drawer set after rebuild');
    ok(s.oldStudio===0 && !s.oldTitle, sys+': old studio still gone');
    ok(s.labels.length<=1, sys+': single label '+JSON.stringify(s.labels));
  }
  const errs = browser.errors.filter(e => !/favicon|404/.test(e));
  ok(errs.length===0, 'zero browser errors: '+errs.slice(0,3).join(' | '));
  console.log('anatomy-v5307: '+n+'/'+n+' PASS');
} finally { await browser.close(); }
