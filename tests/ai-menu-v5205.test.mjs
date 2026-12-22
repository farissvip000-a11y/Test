// v5.205: library AI menu options must all work (ask/cards/exam/slides/audio)
// + Gemini generation end-to-end with a mocked Gemini endpoint.
// backup collect race (recovery finalizing mid-collect), version/boot gate.
// Headless: real index.html via Fetch interception (apex.test) + mocked
// GitHub Issues API — opens the panel, sends, syncs a reply for real.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../apex-decisive.js');
const T = require('../apex-zolai-transport.js');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const idx = readFileSync(join(root, 'index.html'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

const gh = { issues: [], comments: {}, posts: 0, next: 7 };
async function launchBrowser() {
  const profile = join(process.env.PPT_TEST_TMP || '/tmp', `apex-zolai202-${process.pid}-${Date.now()}`);
  mkdirSync(profile, { recursive: true });
  const chrome = spawn(process.env.PPT_CHROME_BIN || '/opt/hatch/bin/hatch-chromium-sandbox', [
    (process.env.PPT_CHROME_BIN || '').includes('headless-shell') ? '--headless' : '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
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
  const fulfill = (requestId, code, body, type) => S('Fetch.fulfillRequest', {
    requestId, responseCode: code,
    responseHeaders: [{ name: 'Content-Type', value: type || 'application/json' }, { name: 'Cache-Control', value: 'no-store' },
      { name: 'Access-Control-Allow-Origin', value: '*' },
      { name: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,PATCH,DELETE,OPTIONS' },
      { name: 'Access-Control-Allow-Headers', value: 'Authorization,Content-Type,Accept,X-GitHub-Api-Version' }],
    body: Buffer.from(body).toString('base64'),
  });
  chrome.stdio[4].on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const raw = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!raw.trim()) continue;
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; }
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '');
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const u = new URL(request.url);
          if (u.hostname === 'generativelanguage.googleapis.com') {
            const pd = request.postData || '';
            let text = 'إجابة تجريبية من جيمني عن الملف.';
            if (/flashcards/i.test(pd)) text = JSON.stringify([{front:'ما وظيفة كريات الدم الحمراء؟',back:'نقل الأكسجين'},{front:'أين يتكون الدم؟',back:'نقي العظم'},{front:'ما عمر كرية الدم؟',back:'120 يومًا'}]);
            else if (/exam questions/i.test(pd)) text = JSON.stringify([{type:'mcq',text:'أين يتكون الدم؟',options:['نقي العظم','الجلد','الرئة','القلب'],correct:0,explanation:'لأنه مصنع الدم',difficulty:'easy'}]);
            else if (/slides|شرائح/i.test(pd)) text = JSON.stringify([{layout:'title',title:'تكوّن الدم',subtitle:'Haematopoiesis',notes:'مقدمة',pg:[1]},{layout:'bullets',title:'النقي',bullets:['يصنع خلايا الدم','في العظام'],notes:'شرح',pg:[1]}]);
            if (u.pathname.includes('streamGenerateContent')) {
              const sse = 'data: ' + JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text}]}}]}) + '\n\n';
              fulfill(requestId, 200, sse, 'text/event-stream');
            } else fulfill(requestId, 200, JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'OK'}]}}]}));
            continue;
          }
          if (u.hostname === 'api.github.com') {
            const path = u.pathname;
            if (request.method === 'POST' && /\/issues$/.test(path)) {
              const data = JSON.parse(request.postData || '{}');
              const issue = { number: gh.next++, title: data.title, body: data.body };
              gh.issues.push(issue); gh.posts++;
              fulfill(requestId, 201, JSON.stringify(issue));
            } else if (/\/issues\/(\d+)\/comments$/.test(path)) {
              fulfill(requestId, 200, JSON.stringify(gh.comments[path.match(/\/issues\/(\d+)\//)[1]] || []));
            } else if (/\/issues$/.test(path)) {
              fulfill(requestId, 200, JSON.stringify(gh.issues));
            } else if (/\/repos\/[^/]+\/[^/]+$/.test(path)) {
              fulfill(requestId, 200, JSON.stringify({ private: true, has_issues: true, permissions: { push: true } }));
            } else fulfill(requestId, 404, JSON.stringify({ message: 'mock 404' }));
            continue;
          }
          const pathname = decodeURIComponent(u.pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[/\\])+/, ''));
          if (!existsSync(file)) { fulfill(requestId, 404, '', 'text/plain'); continue; }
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
  await S('Fetch.enable', { patterns: [{ urlPattern: 'https://apex.test/*' }, { urlPattern: 'https://api.github.com/*' }, { urlPattern: 'https://generativelanguage.googleapis.com/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return { evaluate, errors, send: S, navigate: (url) => S('Page.navigate', { url }),
    // v5.205: leaked ~5MB profiles filled the 512MB /tmp tmpfs (138 dirs),
    // IDB puts then failed with UnknownError and the queued send never
    // flushed — always remove the profile after the browser exits.
    close: async () => {
      try { chrome.kill('SIGKILL'); } catch {}
      await Promise.race([new Promise((r) => chrome.once('exit', r)), sleep(2000)]);
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
    } };
}
const SRC = '[صفحة 1]\nHaematopoiesis is the formation of blood cells in the bone marrow. Red blood cells carry oxygen and live about 120 days. Platelets help clotting. White blood cells defend against infection. '.repeat(24);
async function seedAndOpen(browser) {
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: "Object.defineProperty(navigator,'onLine',{get:()=>true}); window.__gemCalls=[]; const __of=window.fetch.bind(window); window.fetch=async(u,o={})=>{ const url=String(u&&u.url||u); if(!url.includes('generativelanguage.googleapis.com')) return __of(u,o); window.__gemCalls.push(url); const pd=String(o.body||''); let text='إجابة تجريبية من جيمني عن الملف.'; if(/flashcards/i.test(pd)) text=JSON.stringify([{front:'ما وظيفة كريات الدم الحمراء؟',back:'نقل الأكسجين'},{front:'أين يتكون الدم؟',back:'نقي العظم'},{front:'ما عمر كرية الدم؟',back:'120 يومًا'}]); else if(/exam questions/i.test(pd)) text=JSON.stringify([{type:'mcq',text:'أين يتكون الدم؟',options:['نقي العظم','الجلد','الرئة','القلب'],correct:0,explanation:'لأنه مصنع الدم',difficulty:'easy'}]); else if(/slides/i.test(pd)) text=JSON.stringify([{layout:'title',title:'تكوّن الدم',subtitle:'Haematopoiesis',notes:'مقدمة',pg:[1]},{layout:'bullets',title:'النقي',bullets:['يصنع خلايا الدم','في العظام'],notes:'شرح',pg:[1]}]); if(url.includes('streamGenerateContent')) return new Response('data: '+JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text}]}}]})+'\\n\\n',{status:200,headers:{'Content-Type':'text/event-stream'}}); return new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'OK'}]}}]}),{status:200,headers:{'Content-Type':'application/json'}}); }; try{Object.defineProperty(navigator,'serviceWorker',{value:{register:async()=>({update:async()=>{}}),controller:null,addEventListener:()=>{},getRegistrations:async()=>[]},configurable:true});}catch(e){}" });
  await browser.navigate('https://apex.test/index.html');
  for (let i=0;i<50;i++){ await sleep(300); const ok=await browser.evaluate(`!!document.querySelector('#view') && !document.getElementById('boot') && document.body.dataset.ready==='1'`).catch(()=>false); if(ok) break; }
  await browser.evaluate(`(async () => {
    window.__errs = []; addEventListener('unhandledrejection', e => window.__errs.push(String(e.reason && e.reason.message || e.reason)));
    addEventListener('error', e => window.__errs.push(String(e.message || e.error)));
    window.confirm = () => true;
    try{const regs=await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r=>r.unregister())); const ks=await caches.keys(); await Promise.all(ks.map(k=>caches.delete(k)));}catch(e){}
    localStorage.setItem('apex_gemini_key_local_consent_v5144','1');
    localStorage.setItem('fariss_ai_key_gemini','AIzaTESTKEYTESTKEYTESTKEYTESTKEY12');
    localStorage.setItem('fariss_ai_provider2','gemini');
    const db = await new Promise((res,rej)=>{const r=indexedDB.open('fariss-uni');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}); window.__stores=[...db.objectStoreNames];
    await new Promise((res,rej)=>{const tx=db.transaction(['subjects','documents'],'readwrite');
      tx.objectStore('subjects').put({id:'subj1',name:'هيما',color:'#6948CC',icon:'book',order:0,created:Date.now()});
      tx.objectStore('documents').put({id:'doc1',name:'Hema_1',kind:'pdf',subjectId:'subj1',folderId:null,size:1000,favorite:0,lastOpened:Date.now(),progress:0,textCache:${JSON.stringify(SRC)},blobId:null,order:0,created:Date.now()});
      tx.oncomplete=res; tx.onerror=()=>rej(tx.error);});
    location.hash = '#/library/s/subj1'; return window.__stores;
  })()`);
  await browser.evaluate(`[...document.querySelectorAll('.modal-back button')].find(b=>b.textContent.trim()==='متابعة')?.click()`);
  await sleep(800);
  await browser.evaluate(`[...document.querySelectorAll('.modal-back button')].find(b=>/ابدأ|متابعة|حفظ/.test(b.textContent))?.click()`);
  await sleep(800);
  for (let i=0;i<40;i++){ await sleep(300); const ok=await browser.evaluate(`!!document.querySelector('.aibtn, .ds-overflow-btn') && !document.querySelector('.modal-back')`).catch(()=>false); if(ok) return; }
  const dbg=await browser.evaluate(`({hash:location.hash,view:(document.querySelector('#view')||{}).textContent?.slice(0,400),modal:(document.querySelector('.modal-back')||{}).textContent?.slice(0,200),errs:window.__errs})`).catch(e=>String(e)); throw new Error('library AI button never appeared '+JSON.stringify(dbg));
}
async function openMenu(browser) {
  const direct = await browser.evaluate(`!!document.querySelector('.aibtn')`);
  if (direct) { await browser.evaluate(`document.querySelector('.aibtn').click()`); }
  else {
    await browser.evaluate(`[...document.querySelectorAll('.tile')].find(t=>t.textContent.includes('Hema_1')).querySelector('.ds-overflow-btn').click()`);
    await sleep(600);
    await browser.evaluate(`[...document.querySelectorAll('.modal-back button')].find(b=>b.textContent.includes('ذكاء اصطناعي'))?.click()`);
  }
  await sleep(600);
  return browser.evaluate(`[...document.querySelectorAll('.modal-back button')].map(b=>b.textContent.trim())`);
}
async function clickMenuItem(browser, match) {
  const items = await openMenu(browser);
  const ok = await browser.evaluate(`(() => { const b=[...document.querySelectorAll('.modal-back button')].find(x=>x.textContent.includes(${JSON.stringify('MATCH')})); if(!b) return false; b.click(); return true; })()`.replace('MATCH', match));
  assert.ok(ok, 'menu item exists: ' + match + ' in ' + JSON.stringify(items));
  await sleep(1200);
}
async function modalText(browser){ return browser.evaluate(`(document.querySelector('.modal-back')||{}).textContent || ''`); }
async function closeModal(browser){ await browser.evaluate(`[...document.querySelectorAll('.modal-back button')].filter(b=>/إغلاق|Close/.test(b.textContent)).pop()?.click()`); await sleep(400); }

test('static: ai-actions defines its own helpers (no cross-module refs)', () => {
  const mod = idx.slice(idx.indexOf("js/features/ai/ai-actions.js"), idx.indexOf("js/features/backup/backup.js"));
  assert.ok(idx.includes('function apexSrcOptions'), 'apexSrcOptions defined once (utils)'); assert.ok(mod.includes('apexSrcOptions } = __r'), 'ai-actions imports apexSrcOptions');
  assert.ok(!mod.includes('appGo('), 'no undefined appGo in ai-actions');
  assert.match(mod, /Promise\.resolve\(\)\.then\(fn\)\.catch/, 'menu item failures are caught and shown');
});

test('headless: every library AI menu option works + Gemini generation', async () => {
  const browser = await launchBrowser();
  try {
    await seedAndOpen(browser);
    // 1) Ask
    await clickMenuItem(browser, 'اسأل عن الملف');
    let txt = await modalText(browser);
    assert.match(txt, /اسأل/, 'ask modal opens: ' + txt.slice(0,120));
    await browser.evaluate(`(() => { const q=document.querySelector('.modal-back textarea'); q.value='اشرح تكوّن الدم'; [...document.querySelectorAll('.modal-back button')].find(b=>b.textContent.trim()==='اسأل').click(); })()`);
    for(let i=0;i<30;i++){ await sleep(500); txt=await modalText(browser); if(txt.includes('إجابة تجريبية')) break; }
    assert.match(txt, /إجابة تجريبية/, 'ask returns Gemini answer');
    await closeModal(browser);
    // 2) Cards
    await clickMenuItem(browser, 'بطاقات مراجعة');
    txt = await modalText(browser);
    assert.match(txt, /توليد بطاقات/, 'cards modal opens: ' + txt.slice(0,120));
    await browser.evaluate(`[...document.querySelectorAll('.modal-back button')].find(b=>b.textContent.trim()==='ولّد').click()`);
    for(let i=0;i<40;i++){ await sleep(500); txt=await modalText(browser); if(txt.includes('حفظ كبطاقات')) break; }
    assert.match(txt, /حفظ كبطاقات/, 'cards generated: ' + txt.slice(0,200));
    await closeModal(browser);
    // 3) Exam questions
    await clickMenuItem(browser, 'أسئلة');
    txt = await modalText(browser);
    assert.match(txt, /توليد أسئلة/, 'questions modal opens: ' + txt.slice(0,120));
    await browser.evaluate(`[...document.querySelectorAll('.modal-back button')].find(b=>b.textContent.trim()==='ولّد').click()`);
    for(let i=0;i<40;i++){ await sleep(500); txt=await modalText(browser); if(txt.includes('حفظ في بنك الأسئلة')) break; }
    assert.match(txt, /حفظ في بنك الأسئلة/, 'questions generated: ' + txt.slice(0,200));
    await closeModal(browser);
    // 4) Slides
    await clickMenuItem(browser, 'شرائح');
    txt = await modalText(browser);
    assert.match(txt, /توليد شرائح/, 'slides modal opens: ' + txt.slice(0,120));
    // v5.210 regression: count=6 on a big source must show the in-app
    // confirmDialog (dense preview / batches) — it used to crash with
    // "confirmDialog is not defined" on Fariss's phone.
    await browser.evaluate(`(() => { const sels=[...document.querySelectorAll('.modal-back select')]; const count=sels.find(s=>[...s.options].some(o=>o.value==='6') && [...s.options].some(o=>o.value==='100')); count.value='6'; [...document.querySelectorAll('.modal-back button')].find(b=>b.textContent.includes('ولّد الشرائح')).click(); })()`);
    let confirmSeen=false;
    for(let i=0;i<80;i++){ await sleep(500); txt=await browser.evaluate(`[...document.querySelectorAll('.modal-back')].map(m=>m.textContent).join(' | ')`);
      if(/معاينة العدد|دفعات/.test(txt) && !/راجع الشرائح/.test(txt)){ confirmSeen=true;
        await browser.evaluate(`(() => { const backs=[...document.querySelectorAll('.modal-back')]; const top=backs[backs.length-1]; [...top.querySelectorAll('button')].find(b=>/تأكيد|Confirm/.test(b.textContent))?.click(); })()`); continue; }
      if(/تنزيل|PPTX|راجع الشرائح/.test(txt) && !txt.includes('جارٍ')) break; }
    assert.ok(confirmSeen, 'confirmDialog shown during slide generation');
    assert.ok(!/not defined/.test(txt), 'no confirmDialog ReferenceError: ' + txt.slice(0,200));
    assert.match(txt, /راجع الشرائح|تنزيل/, 'slides generated: ' + txt.slice(0,300));
    await closeModal(browser);
    // 5) Audio
    await clickMenuItem(browser, 'شرح صوتي');
    await sleep(1500);
    const hash = await browser.evaluate(`location.hash`);
    assert.match(hash, /audiolec/, 'audio option navigates: ' + hash);
    const errs = await browser.evaluate(`window.__errs || []`);
    assert.deepEqual(errs.filter(e=>/not defined|ReferenceError/.test(e)), [], 'no ReferenceErrors: ' + JSON.stringify(errs));
  } finally { await browser.close(); }
});
