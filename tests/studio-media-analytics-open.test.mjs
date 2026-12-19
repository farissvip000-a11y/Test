// APEX v5.144 slice: media Studio Outputs, local analytics, open
// export/import, and Fariss Gemini-key policy. Local only; no external send.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import S from '../apex-studio.js';
import { sleep, root } from './cdp-harness.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync as readFs } from 'node:fs';
import { extname, normalize } from 'node:path';
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.webp':'image/webp', '.glb':'model/gltf-binary', '.mp3':'audio/mpeg', '.wav':'audio/wav', '.wasm':'application/wasm' };
async function launchBrowser() {
  const profile = `/tmp/apex-media-${process.pid}-${Date.now()}`; mkdirSync(profile, { recursive:true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', ['--headless=new','--no-sandbox',`--user-data-dir=${profile}`,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights','--allow-insecure-localhost','--remote-debugging-pipe','--window-size=420,900','about:blank'], { stdio:['ignore','ignore','ignore','pipe','pipe'] });
  chrome.stdio[3].on('error',()=>{}); chrome.stdio[4].on('error',()=>{}); chrome.on('error',()=>{});
  let id=0, buf='', SID=null; const pending=new Map(), errors=[];
  const send=(method,params={},sessionId)=>new Promise((res)=>{const i=++id;pending.set(i,res);const msg={id:i,method,params};if(sessionId)msg.sessionId=sessionId;chrome.stdio[3].write(JSON.stringify(msg)+'\0');});
  const S=(m,p)=>send(m,p,SID);
  chrome.stdio[4].on('data',(d)=>{buf+=d.toString();let i;while((i=buf.indexOf('\0'))>=0){const raw=buf.slice(0,i);buf=buf.slice(i+1);if(!raw.trim())continue;let m;try{m=JSON.parse(raw);}catch{continue;}
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);continue;}
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description||'');
    if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value??a.description).join(' '));
    if(m.method==='Fetch.requestPaused'){const {requestId,request}=m.params;try{const pathname=decodeURIComponent(new URL(request.url).pathname);const file=join(root,normalize(pathname==='/'?'/index.html':pathname).replace(/^(\.\.[\/\\])+/,''));
      if(!existsSync(file)){S('Fetch.fulfillRequest',{requestId,responseCode:404,body:''});continue;}
      S('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:MIME[extname(file)]||'application/octet-stream'},{name:'Cache-Control',value:'no-store'}],body:readFs(file).toString('base64')});
    }catch{S('Fetch.failRequest',{requestId,errorReason:'Failed'});}}}});
  await sleep(700); const targets=await send('Target.getTargets'); const page=targets.result.targetInfos.find(x=>x.type==='page');
  SID=(await send('Target.attachToTarget',{targetId:page.targetId,flatten:true})).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable'); await S('Fetch.enable',{patterns:[{urlPattern:'http://apex.test/*'}]});
  const evaluate=async(expression)=>{const r=await S('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw new Error(r.result.exceptionDetails.exception?.description||r.result.exceptionDetails.text);return r.result?.result?.value;};
  return { evaluate, errors, navigate:(url)=>S('Page.navigate',{url}), close:async()=>{try{chrome.kill('SIGKILL');}catch{}} };
}
async function bootApp(browser,url){await browser.navigate(url);for(let i=0;i<60;i++){await sleep(500);const ready=await browser.evaluate(`!!(window.ApexBridge&&window.ApexZolai&&document.querySelector('.zb-fab'))`).catch(()=>false);if(ready)return;}throw new Error('boot failed '+browser.errors.slice(0,5).join(' | '));}

const source = {
  id: 'heart', kind: 'pdf', title: 'Heart lecture',
  pages: [
    'The left ventricle pumps blood into the aorta through the aortic valve. Its wall is thick because systemic resistance is high.',
    'The right ventricle pumps blood into the pulmonary trunk. Pulmonary pressure is lower than systemic pressure.',
    'الضفيرة العضدية تنشأ من الجذور الرقبية الخامس إلى الصدري الأول وتغذي الطرف العلوي كاملًا.',
  ],
};
const chunks = S.chunkSource(source);
const registry = { chunks };
const dummyKey = 'AIza' + 'DUMMYTESTKEY'.repeat(3);

test('media studio outputs: audio/video/infographic cited, bounded, approval-gated', () => {
  for (const kind of ['audio', 'video', 'infographic']) {
    const out = S.buildStudioOutput({ kind, chunks, registry, title: 'Heart', lang: 'ar' });
    assert.equal(out.valid, true, kind + JSON.stringify(out.errors));
    assert.equal(out.status, 'awaiting-approval');
    assert.equal(out.externalSend, false);
    assert.equal(out.mediaPlan.externalSend, false);
    assert.equal(out.mediaPlan.requiresApprovalBeforeSave, true);
    assert.equal(out.mediaPlan.requiresApprovalBeforeSend, true);
    assert.ok(out.items.length >= 1 && out.items.every((i) => i.citation?.label), kind);
    assert.ok(out.mediaPlan.estimatedBytes <= S.MEDIA_LIMITS[kind].maxBytes, kind);
    assert.ok(out.mediaPlan.limits.memoryBudgetBytes > 0, kind);
    assert.equal(S.validateStudioOutput(out, registry).valid, true, kind);
    assert.equal(S.approveStudioOutput(out).savePlan, 'media-note');
  }
  const info = S.buildStudioOutput({ kind: 'infographic', chunks, registry, title: '<Heart & aorta>', lang: 'ar' });
  assert.match(info.svg, /^<svg/);
  assert.match(info.svg, /&lt;Heart &amp; aorta&gt;/);
  assert.doesNotMatch(info.svg, /<script|foreignObject|href=|on\w+=/i);
  const hostile = structuredClone(info);
  hostile.svg += '<script>alert(1)</script>';
  assert.equal(S.validateStudioOutput(hostile, registry).valid, false);
  const invented = S.buildStudioOutput({ kind: 'audio', chunks, registry });
  invented.items[0].citation = { sourceId: 'ghost', chunkId: 'ghost#c0', title: 'Ghost', locator: { page: 99 }, label: 'Ghost — p. 99' };
  assert.equal(S.validateStudioOutput(invented, registry).valid, false);
});

test('local analytics: weak/mastery/weekly plan/source links, no tracking', () => {
  const a = S.analyzeLearning({
    now: Date.parse('2026-12-19T12:00:00Z'), startDate: '2026-12-19', dailyMinutes: 90,
    topics: [
      { id: 'heart', name: 'Heart', docId: 'heart', cards: 4, questions: 2, mastery: { state: 'needs_revision', n: 8, acc: 0.4, retention: 0.5, mistakes: 5, confidence: 'mid' },
        evidence: [0,1,2,3,4,5,6,7].map((i)=>({ id:'ev-heart-'+i, kind:'recall', ok:i<3, ts:Date.parse('2026-12-1'+(i<4?'7':'8')+'T10:00:00Z')+i*60000, ref:{type:'card',id:'c'+(i%3),page:1} })) },
      { id: 'lung', name: 'Lung', cards: 2, questions: 1, mastery: { state: 'mastered', n: 12, acc: 0.95, retention: 0.9, mistakes: 1, confidence: 'high' } },
      { id: 'new', name: 'New topic', mastery: { state: 'introduced', n: 0, acc: null, retention: null } },
    ],
    cards: [{ id: 'c1', fields: { front: 'LV?' }, citation: { sourceId: 'heart', chunkId: 'heart#c0', title: 'Heart lecture', locator: { page: 1 }, label: 'Heart lecture — p. 1' } }],
    questions: [{ id: 'q1', text: 'Aorta?', sourceDocId: 'heart', citation: { sourceId: 'heart', locator: { page: 1 }, label: 'Heart lecture — p. 1' } }],
    proposals: [{ id: 'p1', kind: 'anatomy', status: 'awaiting-approval', citation: { sourceId: 'heart', locator: { page: 1 }, label: 'Heart lecture — p. 1' }, payload: { structureId: 'bp3d-left-ventricle' } }],
  });
  assert.equal(a.localOnly, true);
  assert.equal(a.externalTracking, false);
  assert.equal(a.requiresApprovalBeforePlanSave, true);
  assert.equal(a.weakTopics[0].id, 'heart');
  assert.equal(a.totals.coveragePercent, 67);
  assert.ok(a.totals.masteryPercent > 0 && a.totals.masteryPercent < 100);
  assert.equal(a.weeklyPlan.length, 7);
  assert.ok(a.weeklyPlan.every((d) => d.sessions.length >= 1 && d.minutes >= 80));
  assert.deepEqual(a.linkCounts, { cards: 1, questions: 1, anatomy: 1 });
  assert.ok(a.sourceLinks.every((l) => l.citation?.label));
  assert.match(a.weakTopics[0].learningLoop.learningId, /^learn-/);
  assert.equal(a.weakTopics[0].learningLoop.evidence.thresholdMet, true);
  assert.equal(a.weakTopics[0].learningLoop.retest.requiresApproval, true);
});

test('open export/import: citations/links preserved, secrets excluded, idempotent plan + rollback', () => {
  const pkg = S.buildOpenExport({
    exportedAt: '2026-12-19T00:00:00.000Z',
    stores: {
      documents: [{ id: 'heart', name: 'Heart lecture', kind: 'pdf', blobId: 'blob-heart', apiKey: dummyKey }],
      cards: [{ id: 'c1', deckId: 'd1', fields: { front: 'LV?', back: 'Aorta' }, citation: { sourceId: 'heart', chunkId: 'heart#c0', title: 'Heart lecture', locator: { page: 1 }, label: 'Heart lecture — p. 1' }, geminiKey: dummyKey }],
      questions: [{ id: 'q1', text: 'Aorta?', options: ['LV', 'RV'], correct: 0, sourceDocId: 'heart', citation: { sourceId: 'heart', locator: { page: 1 }, label: 'Heart lecture — p. 1' } }],
      stats: [
        { key: 'source-link-proposal:p1', value: { id: 'p1', kind: 'anatomy', status: 'awaiting-approval', citation: { sourceId: 'heart', locator: { page: 1 }, label: 'Heart lecture — p. 1' }, payload: { structureId: 'bp3d-left-ventricle' } } },
        { key: 'private-note', value: { apiKey: dummyKey } },
      ],
      prefs: [{ key: 'settings', value: { geminiKey: dummyKey } }],
    },
  });
  assert.equal(pkg.valid, true, JSON.stringify(pkg.errors));
  assert.equal(pkg.secretFree, true);
  assert.equal(pkg.stores.prefs, undefined);
  assert.equal(pkg.stores.stats.length, 1);
  assert.equal(JSON.stringify(pkg).includes(dummyKey), false);
  assert.equal(pkg.manifest.linkCount, 3);
  assert.equal(pkg.manifest.citationCount, 3);
  assert.ok(pkg.warnings.some((w) => /Binary/.test(w)));
  assert.equal(S.validateOpenExport(pkg).valid, true);

  const empty = { documents: [], cards: [], questions: [], stats: [] };
  const preview = S.previewOpenImport(pkg, empty);
  assert.equal(preview.newRecords, 4);
  assert.equal(preview.requiresApproval, true);
  const plan = S.planOpenImport(pkg, empty);
  assert.equal(plan.entries.length, 4);
  assert.equal(plan.rollbackEntries.length, 4);
  assert.ok(plan.rollbackEntries.every((e) => e.deleteKey));
  const again = S.planOpenImport(pkg, pkg.stores);
  assert.equal(again.idempotentNoop, true);
  assert.equal(again.entries.length, 0);

  const changed = structuredClone(pkg);
  changed.stores.cards[0].fields.back = 'Changed';
  const updatePlan = S.planOpenImport(changed, pkg.stores);
  assert.equal(updatePlan.preview.updates, 1);
  assert.equal(updatePlan.rollbackEntries[0].record.fields.back, 'Aorta');

  const hostile = structuredClone(pkg);
  hostile.stores.cards[0].note = dummyKey;
  assert.equal(S.validateOpenExport(hostile).valid, false);
});

test('Gemini key policy in source: no embedded production key, consent + clear UI', () => {
  const files = ['index.html', 'apex-bridge.js', 'audio-lecture.js', 'video-translator.js', 'whiteboard.js', 'apex-studio.js'];
  for (const fn of files) {
    const text = readFileSync(join(root, fn), 'utf8');
    assert.doesNotMatch(text, /AIza[0-9A-Za-z_-]{20,}/, fn);
  }
  const index = readFileSync(join(root, 'index.html'), 'utf8');
  assert.match(index, /no default\/embedded\/our key/);
  assert.match(index, /apex_gemini_key_local_consent_v5144/);
  assert.match(index, /حفظ مفتاحي محليًا على هذا الجهاز فقط عند الاستخدام/);
  assert.match(index, /localStorage ليس تشفيرًا قويًا/);
  assert.match(index, /مسح المفتاح الحالي الآن/);
  assert.doesNotMatch(index, /مسح كل المفاتيح عدا Gemini/);
});

test('browser: media preview approval, analytics plan undo, open import rollback, key clear', async (t) => {
  const url = 'http://apex.test/index.html';
  const browser = await launchBrowser();
  t.after(async () => { await browser.close(); });
  await bootApp(browser, url + '#/home');

  const keyState = await browser.evaluate(`(async () => {
    localStorage.setItem('fariss_ai_key_gemini', ${JSON.stringify(dummyKey)});
    localStorage.removeItem('apex_gemini_key_local_consent_v5144');
    location.reload();
    return true;
  })()`);
  assert.equal(keyState, true);
  await sleep(2500);
  const clearedOnBoot = await browser.evaluate(`({
    stored: localStorage.getItem('fariss_ai_key_gemini'),
    consent: localStorage.getItem('apex_gemini_key_local_consent_v5144'),
    policy: window.ApexKeyPolicy?.storageState(),
    ai: window.__r('js/services/ai-generate.js').getKey('gemini')
  })`);
  assert.equal(clearedOnBoot.stored, null);
  assert.equal(clearedOnBoot.consent, 'cleared');
  assert.equal(clearedOnBoot.policy, 'none');
  assert.equal(clearedOnBoot.ai, '');

  const localKey = await browser.evaluate(`(() => {
    const ai = window.__r('js/services/ai-generate.js');
    ai.setKey(${JSON.stringify(dummyKey)}, 'gemini', { remember: true });
    const local = { stored: !!localStorage.getItem('fariss_ai_key_gemini'), state: ai.keyStorageState('gemini'), consent: localStorage.getItem('apex_gemini_key_local_consent_v5144') };
    ai.setKey(${JSON.stringify(dummyKey)}, 'gemini', { remember: false });
    const session = { stored: localStorage.getItem('fariss_ai_key_gemini'), state: ai.keyStorageState('gemini'), has: !!ai.getKey('gemini') };
    ai.clearKey('gemini');
    return { local, session, afterClear: ai.keyStorageState('gemini'), hasAfterClear: !!ai.getKey('gemini') };
  })()`);
  assert.deepEqual(localKey.local, { stored: true, state: 'local', consent: '1' });
  assert.deepEqual(localKey.session, { stored: null, state: 'session', has: true });
  assert.equal(localKey.afterClear, 'none');
  assert.equal(localKey.hasAfterClear, false);

  await browser.evaluate(`(async () => {
    const db = window.__r('js/database/db.js'); const now = Date.now();
    await db.put('documents', { id:'doc-heart2', name:'محاضرة القلب', kind:'pdf', subjectId:null, blobId:'blob-heart2', size:456, created:now, updated:now });
    await db.put('search_index', { id:'doc-heart2', sig:'v1|blob-heart2|456|pdf', name:'محاضرة القلب', kind:'pdf',
      pages:['البطين الأيسر: يضخ الدم إلى الشريان الأورطي عبر الصمام الأورطي. جدار البطين الأيسر أسمك من الأيمن لأنه يضخ ضد مقاومة جهازية عالية.'],
      err:false, at:now });
    await db.put('cards', { id:'card-analytics', deckId:'deck-a', type:'basic', fields:{front:'البطين الأيسر؟',back:'الأورطي'}, citation:{sourceId:'doc-heart2',chunkId:'doc-heart2:1',title:'محاضرة القلب',locator:{type:'page',page:1},label:'محاضرة القلب — ص 1'}, state:'review', due:now, created:now, updated:now });
    await db.put('questions', { id:'q-analytics', type:'mcq', text:'إلى أين يضخ البطين الأيسر؟', options:['الأورطي','الشريان الرئوي'], correct:0, sourceDocId:'doc-heart2', citation:{sourceId:'doc-heart2',locator:{type:'page',page:1},label:'محاضرة القلب — ص 1'}, created:now, updated:now });
    await db.put('stats', { key:'source-link-proposal:p-analytics', value:{ id:'p-analytics', kind:'anatomy', status:'awaiting-approval', citation:{sourceId:'doc-heart2',locator:{type:'page',page:1},label:'محاضرة القلب — ص 1'}, payload:{structureId:'bp3d-left-ventricle'} }, updated:now });
    return true;
  })()`);

  await browser.navigate(url + '#/search?q=' + encodeURIComponent('البطين'));
  await sleep(2500);
  const mediaUi = await browser.evaluate(`(async () => {
    const view = document.getElementById('view');
    const labels = [...view.querySelectorAll('button')].map((b) => b.textContent.trim());
    const db = window.__r('js/database/db.js');
    const notesBefore = (await db.getAll('notes')).length;
    const infoBtn = [...view.querySelectorAll('button')].find((b) => b.textContent.trim() === 'إنفوجرافيك');
    if (!infoBtn) return { ok:false, labels: labels.slice(0, 40), text: view.innerText.slice(0, 800) };
    infoBtn.click();
    await new Promise((r) => setTimeout(r, 700));
    const modal = [...document.querySelectorAll('.modal')].find((m) => m.innerText.includes('بانتظار موافقتك'));
    const modalText = modal?.innerText || '';
    const notesDuringPreview = (await db.getAll('notes')).length;
    const approve = [...modal.querySelectorAll('button')].find((b) => b.textContent.includes('موافقة وحفظ وتنفيذ محلي'));
    approve.click();
    await new Promise((r) => setTimeout(r, 1000));
    const notes = await db.getAll('notes'); const stats = await db.getAll('stats');
    return { ok:true, labels, modalText: modalText.slice(0, 700), notesBefore, notesDuringPreview, notesAfter: notes.length,
      studioNotes: notes.filter((n) => (n.tags || []).includes('studio-output')).length,
      mediaExecuted: stats.filter((x) => String(x.key).startsWith('studio-output:') && x.value.kind === 'infographic' && x.value.status === 'executed').length,
      overflow: document.documentElement.scrollWidth > innerWidth + 1 };
  })()`);
  assert.equal(mediaUi.ok, true, JSON.stringify(mediaUi));
  assert.ok(['صوت', 'فيديو', 'إنفوجرافيك'].every((x) => mediaUi.labels.includes(x)), JSON.stringify(mediaUi.labels));
  assert.match(mediaUi.modalText, /الحدود/);
  assert.match(mediaUi.modalText, /محاضرة القلب/);
  assert.equal(mediaUi.notesDuringPreview, mediaUi.notesBefore);
  assert.equal(mediaUi.notesAfter, mediaUi.notesBefore + 1);
  assert.equal(mediaUi.mediaExecuted, 1);
  assert.equal(mediaUi.overflow, false);

  await browser.navigate(url + '#/brain');
  await sleep(2500);
  const analyticsUi = await browser.evaluate(`(async () => {
    const panel = document.getElementById('learning-analytics');
    const db = window.__r('js/database/db.js');
    const before = (await db.getAll('tasks')).filter((x) => x.ai === 'local-analytics').length;
    const btn = [...panel.querySelectorAll('button')].find((b) => b.textContent.includes('معاينة وموافقة'));
    btn.click();
    await new Promise((r) => setTimeout(r, 500));
    const modal = [...document.querySelectorAll('.modal')].find((m) => m.innerText.includes('الخطة الأسبوعية'));
    const modalText = modal?.innerText || '';
    const approve = [...modal.querySelectorAll('button')].find((b) => b.textContent.includes('موافقة وإضافة'));
    approve.click();
    await new Promise((r) => setTimeout(r, 900));
    const after = (await db.getAll('tasks')).filter((x) => x.ai === 'local-analytics').length;
    const undo = [...document.querySelectorAll('#learning-analytics button')].find((b) => b.textContent.includes('تراجع عن الخطة'));
    if (undo) undo.click();
    await new Promise((r) => setTimeout(r, 700));
    const afterUndo = (await db.getAll('tasks')).filter((x) => x.ai === 'local-analytics').length;
    return { text: panel.innerText.slice(0, 1000), modalText: modalText.slice(0, 500), before, after, afterUndo,
      overflow: document.documentElement.scrollWidth > innerWidth + 1 };
  })()`);
  assert.match(analyticsUi.text, /تحليلات تعلم محلية/);
  assert.match(analyticsUi.text, /روابط مصدر/);
  assert.match(analyticsUi.modalText, /لن تُضاف مهام إلا بعد موافقتك/);
  assert.ok(analyticsUi.after > analyticsUi.before, JSON.stringify(analyticsUi));
  assert.equal(analyticsUi.afterUndo, analyticsUi.before);
  assert.equal(analyticsUi.overflow, false);

  await browser.navigate(url + '#/backup');
  await sleep(2000);
  const openUi = await browser.evaluate(`(async () => {
    const card = document.getElementById('open-export-card');
    const db = window.__r('js/database/db.js');
    const pkg = window.ApexStudio.buildOpenExport({ stores: {
      cards: [{ id:'card-open-import', deckId:'deck-a', type:'basic', fields:{front:'Open?',back:'Yes'}, citation:{sourceId:'doc-heart2',locator:{type:'page',page:1},label:'محاضرة القلب — ص 1'}, apiKey:${JSON.stringify(dummyKey)} }]
    }});
    const existing = { cards: await db.getAll('cards') };
    const plan = window.ApexStudio.planOpenImport(pkg, existing);
    await db.writeManyAtomic([...plan.entries, { store:'stats', record:{ key:'open-import-rollback:' + plan.fingerprint, value:{ fingerprint:plan.fingerprint, rollbackEntries:plan.rollbackEntries }, updated:Date.now() } }]);
    const imported = !!(await db.get('cards', 'card-open-import'));
    const again = window.ApexStudio.planOpenImport(pkg, { cards: await db.getAll('cards') });
    const snap = await db.get('stats', 'open-import-rollback:' + plan.fingerprint);
    await db.writeManyAtomic([...snap.value.rollbackEntries, { store:'stats', deleteKey:snap.key }]);
    const afterRollback = !!(await db.get('cards', 'card-open-import'));
    return { cardText: card?.innerText || '', pkgHasKey: JSON.stringify(pkg).includes(${JSON.stringify(dummyKey)}),
      imported, idempotent: again.idempotentNoop, afterRollback,
      overflow: document.documentElement.scrollWidth > innerWidth + 1 };
  })()`);
  assert.match(openUi.cardText, /تصدير\/استيراد مفتوح JSON/);
  assert.equal(openUi.pkgHasKey, false);
  assert.equal(openUi.imported, true);
  assert.equal(openUi.idempotent, true);
  assert.equal(openUi.afterRollback, false);
  assert.equal(openUi.overflow, false);
});
