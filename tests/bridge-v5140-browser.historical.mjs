// HISTORICAL / NON-RUNNABLE in current checkout: references absent publish-v5140 staging and is superseded by bridge-v5141 + security + zolai-v5143 tests. Kept as evidence; do not count as passing.
// APEX Bridge v5.140 headless battery (Fetch-interception harness, no localhost).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const stage = join(dirname(fileURLToPath(import.meta.url)), '..', 'publish-v5140');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } };
const profile = `/tmp/apex-bridge-${process.pid}-${Date.now()}`; mkdirSync(profile, { recursive: true });
const chrome = spawn('/opt/meta-chromium/chrome', ['--headless=new', '--no-sandbox', `--user-data-dir=${profile}`, '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hatch-webgl-allowed-domains-file=/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt', '--hatch-webgl-allowed-domains-sha256=8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] });
let id = 0; const pending = new Map(); const errs = []; let buf = ''; let SID = null;
const send = (method, params = {}, sessionId) => new Promise((res) => { const i = ++id; pending.set(i, res); const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId; chrome.stdio[3].write(JSON.stringify(msg) + '\0'); });
const S = (m, p) => send(m, p, SID);
chrome.stdio[4].on('data', (d) => { buf += d.toString(); let i; while ((i = buf.indexOf('\0')) >= 0) { const raw = buf.slice(0, i); buf = buf.slice(i + 1); if (!raw.trim()) continue; let m; try { m = JSON.parse(raw); } catch { continue; } if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; } if (m.method === 'Runtime.exceptionThrown') errs.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || '')); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' ')); if (m.method === 'Fetch.requestPaused') { const { requestId, request } = m.params; try { const p = decodeURIComponent(new URL(request.url).pathname); const file = join(stage, normalize(p === '/' ? '/index.html' : p).replace(/^(\.\.[/\\])+/, '')); if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; } S('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }], body: readFileSync(file).toString('base64') }); } catch (e) { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); } } } });
const ev = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
try {
  await sleep(800);
  const targets = await send('Target.getTargets');
  const page = targets.result.targetInfos.find((t) => t.type === 'page');
  SID = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  await S('Page.navigate', { url: 'http://apex.test/index.html' });
  let ready = false;
  for (let i = 0; i < 40; i++) { await sleep(700); ready = await ev(`!!(window.ApexBridge && document.querySelector('.zb-fab'))`).catch(() => false); if (ready) break; }
  ok('page loaded with bridge FAB', ready === true);
  const seeded = await ev(`(async () => {
    const open = (n)=>new Promise((res,rej)=>{const r=indexedDB.open(n); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);});
    const db = await open('fariss-uni');
    const put = (store, recs)=>new Promise((res,rej)=>{const tx=db.transaction(store,'readwrite'); const os=tx.objectStore(store); recs.forEach(r=>os.put(r)); tx.oncomplete=res; tx.onerror=()=>rej(tx.error);});
    const now = Date.now();
    await put('decks', [{id:'deck_test', name:'MSK Test', parentId:null}]);
    const cards=[]; for(let i=0;i<5000;i++) cards.push({id:'card_t'+i, deckId:'deck_test', noteId:'note_t'+i, guid:'g'+i, ord:0, type:'basic', fields:{front:'Q'+i+' brachial plexus', back:'A'+i, extra:''}, tags:[], state:'review', step:0, due: now-1000, interval:1, ease:2500, reps:1, lapses:0});
    for(let i=0;i<cards.length;i+=1000) await put('cards', cards.slice(i,i+1000));
    await put('subjects', [{id:'subj_msk', name:'Musculoskeletal'}]);
    await put('attempts', [{id:'att_t1', examId:'ex1', title:'MSK quiz', subjectId:'subj_msk', ts: now-86400000, score:1, total:3,
      detail:[{qid:'q1', correct:false},{qid:'q2', correct:false},{qid:'q3', correct:true}],
      snapshot:[{id:'q1', text:'Which nerve?', subjectId:'subj_msk'},{id:'q2', text:'Which muscle?', subjectId:'subj_msk'},{id:'q3', text:'Which bone?', subjectId:'subj_msk'}]}]);
    const ymd=(t)=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
    await put('tasks', [{id:'task_y1', title:'yesterday task', date: ymd(now-86400000), done:true, duration:30},{id:'task_y2', title:'y2', date: ymd(now-86400000), done:false, duration:20}]);
    await put('exams', [{id:'exam_msk', title:'MSK Final', date: ymd(now+10*86400000), questionIds:[]}]);
    await put('reviews', [{id:'rev1', cardId:'card_t0', ts: now-86400000, rating:3}]);
    return 'seeded';
  })()`);
  ok('seed 5000 cards', seeded === 'seeded', JSON.stringify(seeded));
  const due = await ev(`window.ApexBridge.APEX.get_due_cards(50).then(r=>({n:r.length}))`);
  ok('get_due_cards returns 50', due && due.n === 50, JSON.stringify(due));
  const perf = await ev(`(async()=>{const s=performance.now(); await window.ApexBridge.APEX.get_due_cards(50); return Math.round(performance.now()-s);})()`);
  ok('get_due_cards in-page <50ms (5000 cards)', perf < 50, perf + 'ms');
  const snap2 = await ev(`window.ApexBridge.APEX.snapshot().then(s=>({bytes:new TextEncoder().encode(JSON.stringify(s)).length, due:s.due, next:s.nextExam}))`);
  ok('snapshot <=4KB live', snap2 && snap2.bytes <= 4096, JSON.stringify(snap2));
  ok('snapshot nextExam from app data', snap2 && snap2.next && snap2.next.title === 'MSK Final' && snap2.next.days === 10, JSON.stringify(snap2));
  const openMs = await ev(`(async()=>{const s=performance.now(); window.ApexBridge.open(); await new Promise(r=>setTimeout(r,50)); return Math.round(performance.now()-s);})()`);
  ok('panel opens <300ms', openMs < 300, openMs + 'ms');
  await sleep(800);
  const report = await ev(`document.querySelector('.zb-card') ? document.querySelector('.zb-card').textContent : ''`);
  ok('daily report renders seeded data', /تقرير اليوم/.test(report) && /MSK Final/.test(report), report.slice(0, 200));
  const queueTest = await ev(`(async()=>{
    const st = window.ApexBridge._state;
    st.waNumber = '249123456789';
    const env = window.ApexBridge.Pure.buildEnvelope('offline test', null);
    st.messages.push({id: env.id, kind:'msg', ts: env.ts, from:'fariss', text:'offline test', status:'queued', envelope: env});
    Object.defineProperty(navigator, 'onLine', {get:()=>false, configurable:true});
    await window.ApexBridge.flushOutbox();
    const stillQueued = st.messages.find(m=>m.id===env.id).status;
    Object.defineProperty(navigator, 'onLine', {get:()=>true, configurable:true});
    window.open = ()=>null;
    const t0 = Date.now();
    await window.ApexBridge.flushOutbox();
    return {stillQueued, after: st.messages.find(m=>m.id===env.id).status, ms: Date.now()-t0};
  })()`);
  ok('offline send queues', queueTest && queueTest.stillQueued === 'queued', JSON.stringify(queueTest));
  ok('flush <=5s after online', queueTest && queueTest.after === 'sent' && queueTest.ms < 5000, JSON.stringify(queueTest));
  const xss = await ev(`(async()=>{
    window.__xss = 0;
    const payload = '⟦APEX⟧' + JSON.stringify({v:1, from:'zolai', text:'<img src=x onerror="window.__xss=1"><script>window.__xss=2<\\/script>', proposals:[]});
    window.ApexBridge.importReplyText(payload);
    await new Promise(r=>setTimeout(r,250));
    return {xss: window.__xss, imgs: document.querySelectorAll('.zb-msg img').length, hasText: document.body.textContent.includes('<img src=x')};
  })()`);
  ok('XSS payload renders as inert text', xss && xss.xss === 0 && xss.imgs === 0 && xss.hasText, JSON.stringify(xss));
  const prop = await ev(`(async()=>{
    const payload = '⟦APEX⟧' + JSON.stringify({v:1, from:'zolai', text:'proposals', proposals:[
      {type:'create_cards', deck:'Zolai MSK', cards:[{front:'Erb point?', back:'C5-C6'}]},
      {type:'create_exam', title:'bad', items:[{q:'Q', options:['a','b'], answer_idx:0}]}
    ]});
    window.ApexBridge.importReplyText(payload);
    await new Promise(r=>setTimeout(r,300));
    const rejected = document.body.textContent.includes('مرفوض');
    const applyBtn = [...document.querySelectorAll('.zb-prop button')].find(x=>x.textContent==='طبّق');
    let applyErr = '';
    if (applyBtn) applyBtn.click(); else applyErr = 'no apply btn';
    await new Promise(r=>setTimeout(r,1200));
    const direct = await window.ApexBridge.applyProposal(window.ApexBridge.Pure.validateProposal({type:'create_cards', deck:'Direct', cards:[{front:'DirectQ?', back:'DirectA'}]}, '2026-12-19')).then(m=>'ok:'+m).catch(e=>'err:'+(e&&e.message||e));
    const db = await new Promise((res,rej)=>{const r=indexedDB.open('fariss-uni'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);});
    const cards = await new Promise((res,rej)=>{const rq=db.transaction('cards').objectStore('cards').getAll(); rq.onsuccess=()=>res(rq.result); rq.onerror=()=>rej(rq.error);});
    return {rejected, applied: cards.some(c=>c.fields && c.fields.front==='Erb point?'), direct, applyErr, bodyTail: document.body.textContent.slice(-300)};
  })()`);
  ok('invalid exam proposal rejected in UI', prop && prop.rejected, JSON.stringify(prop));
  ok('cards proposal applies to real DB', prop && prop.applied, JSON.stringify(prop));
  const local = await ev(`(async()=>{
    localStorage.removeItem('fariss_ai_key_gemini');
    const tas=[...document.querySelectorAll('.zb-row textarea')];
    tas[tas.length-1].value='ما أضعف موضوع عندي؟';
    [...document.querySelectorAll('.zb-row button')].find(x=>x.textContent.includes('المساعد المحلي')).click();
    await new Promise(r=>setTimeout(r,900));
    return document.body.textContent.includes('لا مفتاح Gemini');
  })()`);
  ok('local assistant without key graceful', local === true);
  ok('zero console errors', errs.length === 0, errs.slice(0, 4).join(' | ').slice(0, 400));
} finally { try { chrome.kill('SIGKILL'); } catch { /* gone */ } }
console.log(`\nBRIDGE BROWSER TESTS: ${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;
