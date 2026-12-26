// v5.414 regions + dimming e2e (headless Chromium SwiftShader, phone size).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const profile = `/tmp/anat-e2e-${process.pid}-${Date.now()}`; mkdirSync(profile, { recursive: true });
const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', ['--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
  '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
  '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
  '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
let id = 0, buf = '', SID = null; const pending = new Map(); const errors = [];
const send = (method, params = {}, sessionId) => new Promise((res) => { const i = ++id; pending.set(i, res);
  const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId;
  chrome.stdio[3].write(JSON.stringify(msg) + '\0'); });
const S = (m, p) => send(m, p, SID);
chrome.stdio[4].on('data', (d) => { buf += d.toString(); let i;
  while ((i = buf.indexOf('\0')) >= 0) { const raw = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!raw.trim()) continue; let m; try { m = JSON.parse(raw); } catch { continue; }
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || '');
    if (m.method === 'Fetch.requestPaused') { const { requestId, request } = m.params;
      try { const pathname = decodeURIComponent(new URL(request.url).pathname);
        const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\/\\])+/, ''));
        if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
        S('Fetch.fulfillRequest', { requestId, responseCode: 200,
          responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }, { name: 'Cache-Control', value: 'no-store' }],
          body: readFileSync(file).toString('base64') });
      } catch { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); } } } });
await sleep(700);
const targets = await send('Target.getTargets');
const page = targets.result.targetInfos.find((x) => x.type === 'page');
SID = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
await S('Page.enable'); await S('Runtime.enable');
await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
await S('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await S('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('apex.anatomy.quality','low')}catch(e){}" });
const ev = async (expression) => { const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error('eval: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
  return r.result?.result?.value; };
async function waitFor(lbl, expr, timeout = 120000) { const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(500); }
  throw new Error('timeout ' + lbl + ' ' + errors.slice(0, 3).join('|')); }
let pass = 0, fail = 0;
const t = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (extra ? ' ' + extra : '')); };
try {
  await S('Page.navigate', { url: 'http://apex.test/index.html' });
  await waitFor('boot', `document.querySelectorAll('#bottomnav button').length >= 5`);
  for (let i = 0; i < 6; i++) { const acted = await ev(`(() => { const m = document.querySelector('.modal-back'); if (!m) return false;
    const btns = [...m.querySelectorAll('button')];
    const b = btns.find(x => /تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent)) || btns[btns.length - 1];
    if (b) { b.click(); return true; } return false; })()`); if (!acted) break; await sleep(700); }
  await ev(`(async () => { [...document.querySelectorAll('#bottomnav button')].pop().click();
    await new Promise(r => setTimeout(r, 600));
    [...document.querySelectorAll('.more-row')].find(e => /تشريح/.test(e.textContent))?.click(); })()`);
  await waitFor('anatomy', `!!(document.querySelector('canvas.gl') && window.__anatomy?.parts?.length > 50)`);
  await ev(`window.__anatomy.openSystem('skeleton','upper')`);
  await waitFor('upper pack', `window.__anatomy.curSys === 'skeleton' && window.__anatomy.parts.length === 34`);
  await sleep(3000);
  const counts = await ev(`window.__anatomyRegions.counts()`);
  t('region counts in browser', counts.upper === 322 && counts.lower === 475, JSON.stringify(counts));
  const btnVis = await ev(`(() => { const r = (q) => { const b = document.querySelector(q); if (!b) return null; const x = b.getBoundingClientRect(); return { w: Math.round(x.width), h: Math.round(x.height) }; };
    const b=document.querySelector('[data-anatomy-region-btn]');let a=b,chain=[];while(a&&chain.length<5){chain.push(a.tagName+'.'+a.className+':'+getComputedStyle(a).display);a=a.parentElement;}
    return { region: r('[data-anatomy-region-btn]'), split: r('.apex-split-open'), chain }; })()`);
  t('regions + split buttons visible in studio', btnVis.region && btnVis.region.w > 20 && btnVis.split && btnVis.split.w > 20, JSON.stringify(btnVis));
  // open Upper Limb region via the real button + chip
  await ev(`document.querySelector('[data-anatomy-region-btn]').click()`);
  await sleep(400);
  const panelVis = await ev(`(() => { const b = document.querySelector('[data-anatomy-regions]'); const x = b.getBoundingClientRect(); let a=b,chain=[];while(a&&chain.length<6){chain.push(a.tagName+'.'+a.className+':'+getComputedStyle(a).display);a=a.parentElement;} return { w: Math.round(x.width), h: Math.round(x.height), hidden: b.hidden, style: b.getAttribute('style'), chain }; })()`);
  t('regions panel visible in studio', panelVis.w > 100 && panelVis.h > 50, JSON.stringify(panelVis));
  const chips = await ev(`[...document.querySelectorAll('[data-region]')].map(b=>b.textContent)`);
  t('region chips with counts', chips.length === 6 && /Upper limb · 322/.test(chips[0]), chips.join(' | '));
  const t0 = Date.now();
  await ev(`document.querySelector('[data-region="upper"]').click()`);
  await waitFor('region upper visible', `window.__anatomy.regionId === 'upper' && window.__anatomy.regionState().visible >= 300`, 180000);
  const st = await ev(`window.__anatomy.regionState()`);
  const visCats = await ev(`(() => { const o={}; for (const p of window.__anatomy.parts) if (p.visible) {
    const m = window.__anatomyRegions; o[p.layer]=(o[p.layer]||0)+1; } return o; })()`);
  t('Upper Limb region shows all loaded components', st.visible === 322, JSON.stringify(st) + ' layers=' + JSON.stringify(visCats) + ' loadMs=' + (Date.now() - t0));
  const absent = await ev(`document.querySelector('[data-region-absent]')?.textContent || ''`);
  t('absent nerves declared in panel', /الأعصاب غائبة/.test(absent), absent.slice(0, 80));
  // system toggle: vessels off/on
  await ev(`document.querySelector('[data-region-sys="vessels"]').click()`);
  await sleep(300);
  let vis = await ev(`window.__anatomy.regionState().visible`);
  t('vessels toggle hides 152', vis === 322 - 152, 'visible=' + vis);
  await ev(`document.querySelector('[data-region-sys="vessels"]').click()`);
  await sleep(300);
  vis = await ev(`window.__anatomy.regionState().visible`);
  t('vessels toggle restores', vis === 322, 'visible=' + vis);
  // side toggle: right off
  await ev(`document.querySelector('[data-region-side="right"]').click()`);
  await sleep(300);
  vis = await ev(`window.__anatomy.regionState().visible`);
  const rightN = await ev(`window.__anatomyRegions.regionMembers('upper').filter(x=>x.side==='right').length`);
  t('side toggle hides right side', vis === 322 - rightN, 'visible=' + vis + ' right=' + rightN);
  await ev(`document.querySelector('[data-region-side="right"]').click()`);
  await sleep(300);
  // component toggle via filter
  await ev(`(() => { const i = document.querySelector('[data-anatomy-regions] input[type=search]');
    i.value = 'humerus'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(400);
  const rows = await ev(`[...document.querySelectorAll('[data-region-part]')].map(r=>r.textContent.trim().slice(0,40))`);
  t('component filter finds humerus x2', rows.length === 2, rows.join(' | '));
  await ev(`document.querySelector('[data-region-part] button[aria-label]').click()`);
  await sleep(300);
  vis = await ev(`window.__anatomy.regionState().visible`);
  t('component toggle hides one humerus', vis === 321, 'visible=' + vis);
  await ev(`document.querySelector('[data-region-part] button[aria-label]').click()`);
  await sleep(300);
  // hide muscles+vessels so the humerus surface is tappable (it sits under them)
  await ev(`document.querySelector('[data-region-sys="muscles"]').click()`);
  await ev(`document.querySelector('[data-region-sys="vessels"]').click()`);
  await sleep(600);
  // tap / label / pointer / repeated taps / rotate
  const tapOut = await ev(`(async () => {
    const A = window.__anatomy, cv = document.querySelector('canvas.gl');
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const r = cv.getBoundingClientRect();
    let target = null;
    for (let i = 0; i < A.parts.length; i++) { if (!/humerus/i.test(A.parts[i].en || '') || !A.parts[i].visible) continue;
      const pr = A.projectPart(i); if (!pr) continue;
      const x = r.left + pr.x, y = r.top + pr.y;
      const t0 = performance.now(); const hit = A.pickHit(x, y, 14); const pickMs = performance.now() - t0;
      if (hit && hit.i === i) { target = { i, en: A.parts[i].en, x, y, pickMs: +pickMs.toFixed(1) }; break; } }
    if (!target) return { error: 'no humerus target' };
    const sc = document.createElement('canvas'); sc.width = 98; sc.height = 140;
    const sg = sc.getContext('2d', { willReadFrequently: true });
    const sample = () => { sg.fillStyle = '#000'; sg.fillRect(0,0,98,140);
      try { sg.drawImage(cv, 0, 0, 98, 140); } catch(e) { return null; }
      const d = sg.getImageData(0,0,98,140).data; let sum=0, dark=0, n=0;
      for (let i=0;i<d.length;i+=16){ const l=(0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2])/255; sum+=l; if(l<0.04)dark++; n++; }
      return { mean:+((sum/n).toFixed(4)), nearBlack:+((dark/n).toFixed(3)) }; };
    await sleep(800);
    const before = sample(); const dprBefore = A.dpr();
    const frames = []; let last = performance.now(); const tStart = last;
    const loop = () => { const now = performance.now(); frames.push({ t: Math.round(now-tStart), gap: Math.round(now-last), ...sample() }); last = now;
      if (now - tStart < 2400) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    await sleep(120);
    const tapT0 = performance.now(); A.tap(target.x, target.y); const tapMs = performance.now() - tapT0;
    await sleep(2600);
    const lab = document.querySelector('.an-lab');
    const out = { target, before, after: sample(), tapMs: +tapMs.toFixed(1),
      selEn: A.sel >= 0 ? A.parts[A.sel].en : null, selBonePart: A.selBonePart,
      labelCount: A.labelCount(), labelText: lab ? lab.textContent : null, labelHidden: lab ? lab.hidden : null,
      anchor: A.selAnchor ? { name: A.selAnchor.name, point: A.selAnchor.point.map(v=>+v.toFixed(3)) } : null,
      dprBefore, dprAfter: A.dpr(), frameMs: +A.frameMs().toFixed(2),
      frameCount: frames.length, maxGap: Math.max(...frames.map(f=>f.gap)),
      minMean: Math.min(...frames.map(f=>f.mean)), frames: frames.filter((f,i)=>i<2||f.gap>60||i%8===0) };
    // repeated taps x10 (second tap on same bone may select a bone part: one label still)
    const rep = [];
    for (let k=0;k<10;k++){ const pr = A.sel >= 0 ? A.projectPart(A.sel) : null;
      const x = pr ? r.left + pr.x : target.x, y = pr ? r.top + pr.y : target.y;
      const t0=performance.now(); A.tap(x, y); rep.push(+(performance.now()-t0).toFixed(1)); await sleep(400); }
    await sleep(2500);
    out.repTapMs = rep; out.labelCountAfterRep = A.labelCount();
    out.labelTextAfterRep = lab ? lab.textContent : null;
    // rotate via goto then tap again
    A.goto({ yaw: A.cam.yaw + 1.2, pitch: 0.3, dist: A.cam.dist, t: A.cam.t.slice() }, 300);
    await sleep(700);
    out.afterRotateLabel = A.labelCount(); out.camYaw = +A.cam.yaw.toFixed(2);
    return out; })()`);
  console.log('TAP', JSON.stringify(tapOut));
  t('tap selects humerus, one English label', tapOut.selEn === 'humerus' && tapOut.labelCount === 1, tapOut.labelText || '');
  t('pointer anchor on pressed part', !!tapOut.anchor && /FJ(3262|3368)/.test(tapOut.anchor.name), JSON.stringify(tapOut.anchor));
  t('no DPR change on tap', tapOut.dprBefore === tapOut.dprAfter, tapOut.dprBefore + '->' + tapOut.dprAfter);
  t('repeated taps keep exactly one label', tapOut.labelCountAfterRep === 1, tapOut.labelTextAfterRep || '');
  // pin note at a point
  const pinOut = await ev(`(async () => {
    const A = window.__anatomy, cv = document.querySelector('canvas.gl');
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    A.frameAll(); await sleep(1800);
    A.togglePinMode(true);
    const r = cv.getBoundingClientRect();
    let done = false;
    for (let i = 0; i < A.parts.length && !done; i++) { if (!/humerus/i.test(A.parts[i].en || '') || !A.parts[i].visible) continue;
      const pr = A.projectPart(i); if (!pr) continue;
      A.tap(r.left + pr.x, r.top + pr.y); await sleep(300);
      const ed = document.querySelector('.an-pin-editor');
      if (ed && !ed.hidden) { done = true; } }
    const ed = document.querySelector('.an-pin-editor');
    if (!done) return { error: 'pin editor did not open' };
    const inputs = ed.querySelectorAll('input,textarea');
    inputs[0].value = 'Test pin'; inputs[1].value = 'note text';
    [...ed.querySelectorAll('button')].find(b => /حفظ|Save/.test(b.textContent)).click();
    await sleep(600);
    document.querySelector('[data-anatomy-regions]').hidden = true;
    cv.scrollIntoView({ block: 'center' });
    A.goto({ yaw: A.cam.yaw + 0.05, pitch: A.cam.pitch, dist: A.cam.dist, t: A.cam.t.slice() }, 300);
    await sleep(14000);
    return { pins: A.pins().length, pin: A.pins()[A.pins().length-1] || null,
      chips: document.querySelectorAll('.an-pin:not([hidden])').length, allChips: [...document.querySelectorAll('.an-pin')].map(e=>({hidden:e.hidden,text:e.textContent,transform:e.style.transform})), label: document.querySelector('.an-lab')?.textContent, labelHidden: document.querySelector('.an-lab')?.hidden, docHidden: document.hidden, cvRect: (()=>{const r=cv.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom),Math.round(r.height),innerHeight];})() };
  })()`);
  console.log('PIN', JSON.stringify(pinOut));
  t('point note pin saved + chip shown', pinOut.pins >= 1 && pinOut.chips >= 1, JSON.stringify(pinOut.pin || pinOut));
  // exit region restores
  await ev(`document.querySelector('[data-region-exit]')?.click()`);
  await sleep(600);
  const afterExit = await ev(`({ id: window.__anatomy.regionId, visible: window.__anatomy.parts.filter(p=>p.visible).length, parts: window.__anatomy.parts.length })`);
  t('exit region restores pre-region visibility', afterExit.id === null && afterExit.visible === 34, JSON.stringify(afterExit));
  t('no page errors', errors.length === 0, errors.slice(0, 2).join('|'));
} catch (e) { fail++; console.log('FAIL harness ' + (e && e.message)); } finally {
  console.log(`\nanatomy-regions-e2e-v5414: ${pass}/${pass + fail} PASS`);
  try { chrome.kill('SIGKILL'); } catch {}
  process.exit(fail ? 1 : 0);
}
