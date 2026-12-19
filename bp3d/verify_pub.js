const fs = require('fs');
const path = require('path');
const ROOT = '/home/hatch/workspace/projects/Test/publish-v5136';
const SHOTS = ROOT + '/../bp3d/shots-pub'; fs.mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
async function main() {
  const list = await (await fetch('http://127.0.0.1:9224/json')).json();
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const errs = [];
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.onmessage = async (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); return; }
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push(JSON.stringify(d.params.args).slice(0, 200));
    if (d.method === 'Runtime.exceptionThrown') errs.push('EXC ' + JSON.stringify(d.params.exceptionDetails).slice(0, 250));
    if (d.method === 'Fetch.requestPaused') {
      const { requestId, request } = d.params;
      try {
        const u = new URL(request.url); let p = decodeURIComponent(u.pathname); if (p === '/' || p === '') p = '/index.html';
        const file = path.join(ROOT, p);
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { await send('Fetch.fulfillRequest', { requestId, responseCode: 404, body: Buffer.from('nf').toString('base64') }); return; }
        const body = fs.readFileSync(file); const mime = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
        await send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: mime }, { name: 'Cache-Control', value: 'no-store' }], body: body.toString('base64') });
      } catch (e) { try { await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }); } catch (_) {} }
    }
  };
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result && r.result.result ? r.result.result.value : undefined; };
  const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(SHOTS + '/' + name, Buffer.from(s.result.data, 'base64')); };
  const waitParts = async (min) => { for (let i = 0; i < 120; i++) { await sleep(400); if (await ev(`!!window.__anatomy && window.__anatomy.parts.length>${min}`)) return true; } return false; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 900, deviceScaleFactor: 2, mobile: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  try { await send('Storage.clearDataForOrigin', { origin: 'https://preview.local', storageTypes: 'all' }); } catch (e) {}
  await send('Page.navigate', { url: 'about:blank' }); await sleep(500);
  await send('Page.navigate', { url: 'https://preview.local/index.html#/anatomy' });
  for (let i = 0; i < 40; i++) { await sleep(400); if (await ev(`!!document.querySelector('.an-chip')`)) break; }
  for (let k = 0; k < 4; k++) { const did = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>['متابعة','إلغاء'].includes(x.textContent.trim())); if(b) b.click(); return !!b;})()`); await sleep(500); if (!did) break; }

  const probe = async (label, sys, pk, min) => {
    const t0 = Date.now();
    await ev(`window.__anatomy.openSystem('${sys}','${pk}')`);
    const ok = await waitParts(min);
    await sleep(1500);
    const info = await ev(`(()=>{const A=window.__anatomy; const st=A.stats(); const lab=[...document.querySelectorAll('.an-lab')].filter(d=>!d.hidden).length; const femur=A.parts.find(p=>/femur/i.test(p.en)); const brain=A.parts.find(p=>/cerebral hemisphere|brain/i.test(p.en)); return {n:A.parts.length,tris:st.tris,drawCalls:st.drawCalls,frameMs:+st.frameMs.toFixed(1),fps:+st.fps.toFixed(1),dpr:st.dpr,labelsOn:A.labelsOn,labelsVisible:lab,bounds:{w:+A.bounds.w.toFixed(2),h:+A.bounds.h.toFixed(2)},femurY:femur?+femur.center[1].toFixed(2):null,brainY:brain?+brain.center[1].toFixed(2):null,timing:A.timing()};})()`);
    console.log(label, 'ok', ok, 'ms', Date.now() - t0, JSON.stringify(info));
    return info;
  };

  await probe('SKELETON_ALL', 'skeleton', 'all', 200);
  await shot('skeleton-all.png');
  await probe('MUSCLES_ALL', 'muscles', 'all', 300);
  await shot('muscles-all.png');

  // tap biceps brachii via projectPart + tap(); card must show AR + FMA + chain; labels were OFF before tap
  const tapRes = await ev(`(()=>{const A=window.__anatomy; const p=A.parts.find(p=>/biceps brachii/i.test(p.en))||A.parts.find(p=>/biceps/i.test(p.en)); if(!p) return {found:false}; A.choose(p.i,true); return {found:true,i:p.i,en:p.en,ar:p.ar,fma:p.fma,chain:(p.chain||[]).map(c=>c.en)};})()`);
  console.log('BICEPS', JSON.stringify(tapRes));
  await sleep(1200);
  const card = await ev(`(()=>{const c=document.querySelector('.an-card'); const lab=[...document.querySelectorAll('.an-lab')].filter(d=>!d.hidden).map(d=>d.textContent); return {hidden:c.hidden,text:c.textContent.trim().slice(0,400),labelsAfterTap:lab};})()`);
  console.log('CARD', JSON.stringify(card, null, 1));
  await shot('tap-card.png');

  // Arabic search + FMA search
  const srch = await ev(`(()=>{const A=window.__anatomy; const a=A.searchLocal('ذات الرأسين'); const g=A.searchGlobal('ذات الرأسين'); const f=A.searchGlobal('FMA37686'); const e=A.searchGlobal('biceps brachii'); return {local:a, arGlobal:g.hits.length, fmaGlobal:f.hits.length, enGlobal:e.hits.length, sample:g.hits[0]||null};})()`);
  console.log('SEARCH', JSON.stringify(srch));

  // layers: add skeleton layer over muscles
  const lay = await ev(`(async()=>{const A=window.__anatomy; const before=A.parts.length; await A.setLayer('skeleton', true); return {before, after:A.parts.length, layers:A.layers()};})()`);
  console.log('LAYERS', JSON.stringify(lay));
  await sleep(1000); await shot('layers.png');
  await ev(`window.__anatomy.setLayer('skeleton', false)`);

  await probe('CARDIO', 'cardiovascular', 'all', 500);
  await shot('cardio.png');
  await probe('NERVOUS', 'nervous', 'nervous', 100);
  await probe('RESPIRATORY', 'respiratory', 'respiratory', 200);
  await probe('DIGESTIVE', 'digestive', 'digestive', 50);
  await probe('URINARY', 'urinary', 'urinary', 10);
  await probe('SENSORY', 'sensory', 'sensory', 30);
  await probe('JOINTS', 'joints', 'joints', 20);
  await probe('SKULL', 'skeleton', 'skull', 40);
  await shot('skull.png');

  // quiz smoke
  await ev(`window.__anatomy.openSystem('muscles','arm')`); await waitParts(50); await sleep(800);
  const qz = await ev(`(()=>{const A=window.__anatomy; A.startQuiz(); const q=A.quiz; const card=document.querySelector('.an-card'); return {quiz:!!q, rel:q?q.rel:null, cardText:card?card.textContent.trim().slice(0,160):''};})()`);
  console.log('QUIZ', JSON.stringify(qz));
  await shot('quiz.png');
  console.log('ERRORS', JSON.stringify(errs.slice(0, 8)));
  process.exit(0);
}
main().catch(e => { console.error('FATAL', e); process.exit(1); });
