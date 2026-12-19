const fs = require('fs');
const path = require('path');
const ROOT = '/home/hatch/workspace/projects/Test/publish-v5138';
const SHOTS = ROOT + '/../bp3d/shots-r2'; fs.mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.md': 'text/markdown' };
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok, detail }); console.log(ok ? 'PASS' : 'FAIL', name, detail || ''); };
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
  const shot = async (name) => { for (let k = 0; k < 3; k++) { const did = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>['متابعة','إلغاء','ابدأ'].includes(x.textContent.trim())); if(b) b.click(); return !!b;})()`); await sleep(600); if (!did) break; } const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(SHOTS + '/' + name, Buffer.from(s.result.data, 'base64')); };
  const waitParts = async (min) => { for (let i = 0; i < 150; i++) { await sleep(400); if (await ev(`!!window.__anatomy && window.__anatomy.parts.length>${min}`)) return true; } return false; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 900, deviceScaleFactor: 2, mobile: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  try { await send('Storage.clearDataForOrigin', { origin: 'https://preview.local', storageTypes: 'all' }); } catch (e) {}
  await send('Page.navigate', { url: 'about:blank' }); await sleep(500);
  await send('Page.navigate', { url: 'https://preview.local/index.html#/anatomy' });
  for (let i = 0; i < 40; i++) { await sleep(400); if (await ev(`!!document.querySelector('.an-chip')`)) break; }
  for (let k = 0; k < 4; k++) { const did = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>['متابعة','إلغاء'].includes(x.textContent.trim())); if(b) b.click(); return !!b;})()`); await sleep(500); if (!did) break; }

  // CARDIO merged-batch performance
  await waitParts(10);
  await ev(`window.__anatomy.openSystem('cardiovascular','vessels')`);
  const okC = await waitParts(800);
  await sleep(2500);
  const cardio = await ev(`(()=>{const A=window.__anatomy; const st=A.stats(); return {n:A.parts.length,tris:st.tris,drawCalls:st.drawCalls,batches:st.batches,frameMs:+st.frameMs.toFixed(1),fps:+st.fps.toFixed(1)};})()`);
  console.log('CARDIO', JSON.stringify(cardio));
  check('cardio loads 858 vessel parts', okC && cardio.n >= 858, JSON.stringify(cardio));
  check('merged draw calls < 100', cardio.drawCalls < 100, 'drawCalls=' + cardio.drawCalls + ' batches=' + cardio.batches);
  await shot('r2-cardio-merged.png');

  // picking exactness on merged batches: tap via projectPart coords
  const pick = await ev(`(()=>{const A=window.__anatomy; const cv=document.querySelector('canvas.gl'); const r=cv.getBoundingClientRect();
    const targets=['celiac trunk','anterior cerebral artery','internal iliac vein'];
    const out=[];
    for(const t of targets){ const p=A.parts.find(x=>x.en.toLowerCase()===t); if(!p){out.push({t,found:false});continue;}
      A.choose(p.i,true); out.push({t,found:true,i:p.i}); }
    return out;})()`);
  console.log('PICK-TARGETS', JSON.stringify(pick));
  await sleep(1200);
  const tapTest = await ev(`(()=>{const A=window.__anatomy; const cv=document.querySelector('canvas.gl'); const r=cv.getBoundingClientRect();
    const p=A.parts.find(x=>x.en.toLowerCase()==='celiac trunk'); if(!p) return {found:false};
    A.choose(p.i,true); const s=A.projectPart(p.i); return {found:true,i:p.i,sx:s?s.x:null,sy:s?s.y:null,rl:r.left,rt:r.top};})()`);
  console.log('TAPTEST', JSON.stringify(tapTest));
  await sleep(900);
  // isolate each target (hide others) then tap its projected center: ID pass must return exactly it
  const tapRes2 = await ev(`(async()=>{const A=window.__anatomy; const cv=document.querySelector('canvas.gl'); const r=cv.getBoundingClientRect();
    const sleep=(ms)=>new Promise(rs=>setTimeout(rs,ms)); const out=[];
    for(const t of ['celiac trunk','internal iliac vein','superior vena cava','common carotid artery']){
      const p=A.parts.find(x=>x.en.toLowerCase()===t); if(!p){out.push({t,found:false});continue;}
      A.parts.forEach(x=>{x.visible=x.i===p.i;}); A.choose(p.i,true); await sleep(700);
      const s=A.projectPart(p.i); let ok=false;
      for(const [dx,dy] of [[0,0],[6,0],[-6,0],[0,6],[0,-6],[10,10],[-10,-10]]){ A.tap(r.left+s.x+dx, r.top+s.y+dy); if(A.sel===p.i){ok=true;break;} }
      out.push({t,expected:p.i,sel:A.sel,ok});
    }
    A.parts.forEach(x=>{x.visible=true;});
    const p=A.parts.find(x=>x.en.toLowerCase()==='celiac trunk'); if(p) A.choose(p.i,true);
    return out;})()`);
  console.log('TAP-RESULT', JSON.stringify(tapRes2));
  check('tap picking exact on merged batches (isolated targets)', tapRes2.every(x => x.ok), JSON.stringify(tapRes2));
  await sleep(600);
  const card = await ev(`(()=>{const c=document.querySelector('.an-card'); return {hidden:c.hidden, text:c.textContent.slice(0,400), badge:(c.querySelector('.an-badge')||{}).textContent||'', prov:[...c.querySelectorAll('.an-prov')].map(x=>x.textContent)};})()`);
  console.log('CARD', JSON.stringify(card));
  check('tap card shows review badge', !!card.badge, card.badge);
  check('tap card shows provenance markers', card.prov.length > 0, JSON.stringify(card.prov));
  await shot('r2-tap-card-badge.png');

  // MUSCLES: biceps tap + labels-off rule
  await ev(`window.__anatomy.openSystem('muscles','arm')`);
  await waitParts(50); await sleep(1500);
  const lab0 = await ev(`[...document.querySelectorAll('.an-lab')].filter(d=>!d.hidden).length`);
  check('labels hidden before tap (owner rule)', lab0 === 0, 'visible=' + lab0);
  const bic = await ev(`(()=>{const A=window.__anatomy; const p=A.parts.find(p=>/biceps brachii/i.test(p.en)); if(!p) return {found:false}; A.choose(p.i,true); return {found:true,en:p.en,ar:p.ar,fma:p.fma,review:p.review,chain:(p.chain||[]).map(c=>c.en+'|'+c.provenance)};})()`);
  console.log('BICEPS', JSON.stringify(bic));
  check('biceps found with FMA37686', bic.found && bic.fma === 'FMA37686', JSON.stringify(bic));
  await sleep(800); await shot('r2-muscles-biceps.png');

  // nervous: new FJ1752 present
  await ev(`window.__anatomy.openSystem('nervous','all')`);
  const okN = await waitParts(140); await sleep(1500);
  const nerv = await ev(`(()=>{const A=window.__anatomy; const p=A.parts.find(x=>x.name==='FJ1752'); return {n:A.parts.length, fj1752: p?{en:p.en,ar:p.ar,fma:p.fma}:null};})()`);
  console.log('NERVOUS', JSON.stringify(nerv));
  check('FJ1752 interventricular foramen published', !!nerv.fj1752, JSON.stringify(nerv));

  // coverage panel
  const cov = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('عن البيانات')); if(!b) return {found:false}; b.click(); return {found:true};})()`);
  for (let i = 0; i < 25; i++) { await sleep(400); if (await ev(`document.querySelectorAll('.an-cov tr').length>=12`)) break; }
  const covTxt = await ev(`(()=>{const p=document.querySelector('.an-cov'); return p?{rows:p.querySelectorAll('tr').length, text:p.textContent.slice(0,300)}:{rows:0};})()`);
  console.log('COVERAGE', JSON.stringify(covTxt));
  check('coverage panel renders per-system table', cov.found && covTxt.rows >= 12, JSON.stringify(covTxt));
  await shot('r2-coverage-panel.png');

  // Arabic search still works
  const srch = await ev(`window.__anatomy.searchGlobal('ذات الرأسين')`);
  console.log('SEARCH', JSON.stringify(srch).slice(0, 200));
  check('Arabic search returns hits', srch && srch.hits && srch.hits.length > 0, 'hits=' + (srch.hits || []).length);

  check('zero console errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  const failed = results.filter(r => !r.ok);
  console.log('SUMMARY', results.length - failed.length + '/' + results.length + ' passed');
  fs.writeFileSync(SHOTS + '/r2-results.json', JSON.stringify({ results, errs }, null, 2));
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error('FATAL', e); process.exit(2); });
