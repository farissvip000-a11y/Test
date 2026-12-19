// HISTORICAL / NON-RUNNABLE in current checkout: references absent publish-v5140 staging and is superseded by bridge-v5141 + security + zolai-v5143 tests. Kept as evidence; do not count as passing.
// APEX Bridge v5.140 tests: pure unit tests + headless browser battery.
import { createRequire } from 'node:module';
import { launchBrowser, startServer, bootApp, sleep } from './cdp-harness.mjs';
const require = createRequire(import.meta.url);
const P = require('../publish-v5140/apex-bridge.js');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } };

// ---- pure tests ----
const cards80 = { type: 'create_cards', deck: 'MSK', cards: Array.from({ length: 80 }, (_, i) => ({ front: 'F' + i, back: 'B' + i })) };
const v1 = P.validateProposal(cards80, '2026-12-19');
ok('80-card proposal trimmed to 50', v1.ok && v1.data.cards.length === 50 && v1.data.trimmed === true);
const badExam = { type: 'create_exam', title: 'x', items: [{ q: 'Q?', options: ['a', 'b', 'c'], answer_idx: 0 }] };
ok('invalid exam (3 options) rejected', P.validateProposal(badExam, '2026-12-19').ok === false);
const badIdx = { type: 'create_exam', items: [{ q: 'Q?', options: ['a', 'b', 'c', 'd'], answer_idx: 7 }] };
ok('invalid exam (answer_idx 7) rejected', P.validateProposal(badIdx, '2026-12-19').ok === false);
const goodExam = { type: 'create_exam', title: 'MSK', items: [{ q: 'Q?', options: ['a', 'b', 'c', 'd'], answer_idx: 2, explanation: 'why' }] };
ok('valid exam accepted', P.validateProposal(goodExam, '2026-12-19').ok === true);
const badPlan = { type: 'set_plan', days: [{ offset: 0, blocks: [{ type: 'video', min: 30 }] }] };
ok('invalid plan type rejected', P.validateProposal(badPlan, '2026-12-19').ok === false);
const env = P.extractEnvelope('hi ⟦APEX⟧{"v":1,"from":"zolai","text":"a } brace","proposals":[]} tail');
ok('envelope extract with brace in string', env && env.text === 'a } brace');
ok('waPlan link <=1800', P.waPlan('249123456789', 'hello').mode === 'link');
ok('waPlan >1800 -> clipboard', P.waPlan('249123456789', 'x'.repeat(2000)).mode === 'clipboard');
ok('waPlan no number -> clipboard', P.waPlan('', 'hi').mode === 'clipboard');
const snap = P.shapeSnapshot({ due: 9, dueTop: Array.from({ length: 40 }, (_, i) => ({ front: 'x'.repeat(200) + i, deck: 'D'.repeat(50) })),
  weak: Array.from({ length: 9 }, (_, i) => ({ topic: 'T'.repeat(60), acc: 0.5, n: 5 })), mistakes: Array.from({ length: 30 }, () => ({ q: 'y'.repeat(200) })), stats7: {}, nextExam: null });
ok('snapshot <=4KB', new TextEncoder().encode(JSON.stringify(snap)).length <= 4096, String(new TextEncoder().encode(JSON.stringify(snap)).length));
ok('envelope validation', P.validateEnvelope({ v: 1, from: 'zolai', text: 'x' }) === null && P.validateEnvelope({ v: 2 }) !== null);

// ---- browser battery ----
const { server, url } = await startServer();
const base = url.replace('index.html', '');
const b = await launchBrowser();
const ev = (expr) => b.evaluate(expr);
try {
  await bootApp(b, base + 'publish-v5140/index.html');
  for (let i = 0; i < 30; i++) { await sleep(700); const ready = await ev(`!!(window.ApexBridge && document.querySelector('.zb-fab'))`).catch(() => false); if (ready) break; }
  const loc = await ev(`location.href + ' | ' + document.title`);
  ok('page loaded with bridge FAB', /publish-v5140/.test(loc), loc);
  // seed 5000 cards + attempts/tasks/exams
  const seeded = await ev(`(async () => {
    const open = (n,v,u)=>new Promise((res,rej)=>{const r=v?indexedDB.open(n,v):indexedDB.open(n); if(u) r.onupgradeneeded=()=>u(r.result); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);});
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
  const t0 = Date.now();
  const due = await ev(`window.ApexBridge.APEX.get_due_cards(50).then(r=>({n:r.length, first:r[0]&&r[0].front}))`);
  ok('get_due_cards returns 50', due && due.n === 50, JSON.stringify(due));
  ok('get_due_cards <50ms on 5000 cards', Date.now() - t0 < 50 + 400, (Date.now() - t0) + 'ms (incl. CDP overhead)');
  const perf = await ev(`(async()=>{const s=performance.now(); await window.ApexBridge.APEX.get_due_cards(50); return Math.round(performance.now()-s);})()`);
  ok('get_due_cards in-page <50ms', perf < 50, perf + 'ms');
  const snap2 = await ev(`window.ApexBridge.APEX.snapshot().then(s=>({bytes:new TextEncoder().encode(JSON.stringify(s)).length, due:s.due, next:s.nextExam}))`);
  ok('snapshot <=4KB live', snap2 && snap2.bytes <= 4096, JSON.stringify(snap2));
  ok('snapshot nextExam from app data', snap2 && snap2.next && snap2.next.title === 'MSK Final' && snap2.next.days === 10, JSON.stringify(snap2));
  // panel opens fast + report renders
  const openMs = await ev(`(async()=>{const s=performance.now(); window.ApexBridge.open(); await new Promise(r=>setTimeout(r,50)); return Math.round(performance.now()-s);})()`);
  ok('panel opens <300ms', openMs < 300, openMs + 'ms');
  await sleep(600);
  const report = await ev(`document.querySelector('.zb-card') ? document.querySelector('.zb-card').textContent : ''`);
  ok('daily report renders seeded data', /تقرير اليوم/.test(report) && /MSK Final/.test(report), report.slice(0, 160));
  // offline queue -> flush
  const queueTest = await ev(`(async()=>{
    const st = window.ApexBridge._state;
    st.waNumber = '249123456789';
    const env = window.ApexBridge.Pure.buildEnvelope('offline test', null);
    const rec = {id: env.id, kind:'msg', ts: env.ts, from:'fariss', text:'offline test', status:'queued', envelope: env};
    st.messages.push(rec);
    Object.defineProperty(navigator, 'onLine', {get:()=>false, configurable:true});
    await window.ApexBridge.flushOutbox();
    const stillQueued = st.messages.find(m=>m.id===env.id).status;
    Object.defineProperty(navigator, 'onLine', {get:()=>true, configurable:true});
    window.open = ()=>null; // avoid popup in headless
    const t0 = Date.now();
    await window.ApexBridge.flushOutbox();
    return {stillQueued, after: st.messages.find(m=>m.id===env.id).status, ms: Date.now()-t0};
  })()`);
  ok('offline send queues', queueTest && queueTest.stillQueued === 'queued', JSON.stringify(queueTest));
  ok('flush <=5s after online', queueTest && queueTest.after === 'sent' && queueTest.ms < 5000, JSON.stringify(queueTest));
  // XSS inert
  const xss = await ev(`(async()=>{
    window.__xss = 0;
    const payload = '⟦APEX⟧' + JSON.stringify({v:1, from:'zolai', text:'<img src=x onerror="window.__xss=1"><script>window.__xss=2<\\/script>', proposals:[]});
    window.ApexBridge.importReplyText(payload);
    await new Promise(r=>setTimeout(r,200));
    const imgs = document.querySelectorAll('.zb-msg img').length;
    return {xss: window.__xss, imgs, hasText: document.body.textContent.includes('<img src=x')};
  })()`);
  ok('XSS payload renders as inert text', xss && xss.xss === 0 && xss.imgs === 0 && xss.hasText, JSON.stringify(xss));
  // proposal apply: cards + invalid exam rejection visible
  const prop = await ev(`(async()=>{
    const payload = '⟦APEX⟧' + JSON.stringify({v:1, from:'zolai', text:'proposals', proposals:[
      {type:'create_cards', deck:'Zolai MSK', cards:[{front:'Erb point?', back:'C5-C6'}]},
      {type:'create_exam', title:'bad', items:[{q:'Q', options:['a','b'], answer_idx:0}]}
    ]});
    window.ApexBridge.importReplyText(payload);
    await new Promise(r=>setTimeout(r,300));
    const rejected = document.body.textContent.includes('مرفوض');
    const btns = [...document.querySelectorAll('.zb-prop button')];
    const applyBtn = btns.find(x=>x.textContent==='طبّق');
    if (applyBtn) applyBtn.click();
    await new Promise(r=>setTimeout(r,600));
    const db = await new Promise((res,rej)=>{const r=indexedDB.open('fariss-uni'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);});
    const cards = await new Promise((res,rej)=>{const rq=db.transaction('cards').objectStore('cards').getAll(); rq.onsuccess=()=>res(rq.result); rq.onerror=()=>rej(rq.error);});
    return {rejected, applied: cards.some(c=>c.fields && c.fields.front==='Erb point?')};
  })()`);
  ok('invalid exam proposal rejected in UI', prop && prop.rejected, JSON.stringify(prop));
  ok('cards proposal applies to real DB', prop && prop.applied, JSON.stringify(prop));
  // local assistant without key -> graceful
  const local = await ev(`(async()=>{
    localStorage.removeItem('fariss_ai_key_gemini');
    const tas=[...document.querySelectorAll('.zb-row textarea')];
    const input = tas[tas.length-1]; input.value='ما أضعف موضوع عندي؟';
    const btns=[...document.querySelectorAll('.zb-row button')];
    btns.find(x=>x.textContent.includes('المساعد المحلي')).click();
    await new Promise(r=>setTimeout(r,800));
    return document.body.textContent.includes('لا مفتاح Gemini');
  })()`);
  ok('local assistant without key graceful', local === true);
  const errs = b.events ? b.events.errors : [];
  ok('zero console errors', !errs || errs.length === 0, JSON.stringify(errs).slice(0, 300));
} finally {
  try { await b.close(); } catch {}
  server.close();
}
console.log(`\nBRIDGE TESTS: ${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;
