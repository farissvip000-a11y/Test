// APEX v5.144 next slice: BodyParts3D PPTX assets, source-link approval UI,
// explicit offline/unknown-route states, filled-screen internal review.
// Runs the real index.html + apex-bridge.js in headless Chromium. Files are
// served through CDP Fetch interception at apex.test because this sandbox
// blocks localhost navigation. Gemini is mocked at the app AI boundary; no
// network calls to Google and no real keys are used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

async function launchBrowser() {
  const profile = `/tmp/apex-zolai-${process.pid}-${Date.now()}`;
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
    setMedia: (features) => S('Emulation.setEmulatedMedia', { features }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} },
  };
}

async function bootApp(browser, url) {
  await browser.navigate(url);
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    const ready = await browser.evaluate(`!!(window.ApexBridge && window.ApexZolai && document.querySelector('.zb-fab') && document.querySelectorAll('#bottomnav button').length === 5)`).catch(() => false);
    if (ready) return;
  }
  throw new Error('APEX bridge did not boot; browser errors: ' + browser.errors.slice(0, 5).join(' | '));
}


test('BodyParts3D PPTX pipeline embeds real 1600px media with attribution, transition and timing', async (t) => {
  const browser = await launchBrowser(); t.after(async () => { await browser.close(); });
  await bootApp(browser, 'http://apex.test/index.html');
  const r = await browser.evaluate(`(async () => {
    const pw = window.__r('js/services/pptx-writer.js');
    const asset = window.ApexStudio.anatomyAsset('B', 'hero');
    const blob = await pw.buildPptx([
      { layout:'title', title:'الكفة المدورة', subtitle:'Rotator cuff', notes:'هدف' },
      { layout:'bullets', title:'الوظيفة', claim:'تثبيت رأس العضد', bullets:['Supraspinatus يبدأ الإبعاد'], pg:[3], notes:'اشرح' }
    ], { templateMode:'B', title:'الكفة المدورة', anatomy:'hero', sourceId:'docA', sourceTitle:'محاضرة الكتف', sourceKind:'pdf', JSZip: window.JSZip });
    const zip = await window.JSZip.loadAsync(await blob.arrayBuffer());
    const media = Object.keys(zip.files).filter((n) => n.startsWith('ppt/media/') && !n.endsWith('/'));
    const mediaBytes = [];
    for (const name of media) { const b = new Uint8Array(await zip.file(name).async('arraybuffer')); mediaBytes.push({ name, size: b.length, png: [...b.slice(0,8)], width: (b[16]<<24)|(b[17]<<16)|(b[18]<<8)|b[19], height: (b[20]<<24)|(b[21]<<16)|(b[22]<<8)|b[23] }); }
    const slideNames = Object.keys(zip.files).filter((n) => /^ppt\\/slides\\/slide\\d+\\.xml$/.test(n)).sort();
    const slideXml = (await Promise.all(slideNames.map((n) => zip.file(n).async('string')))).join(' ');
    const noteNames = Object.keys(zip.files).filter((n) => /^ppt\\/notesSlides\\/notesSlide\\d+\\.xml$/.test(n)).sort();
    const notesXml = (await Promise.all(noteNames.map((n) => zip.file(n).async('string')))).join(' ');
    let rejected = '';
    try { await pw.buildPptx([{ layout:'title', title:'x' }], { templateMode:'B', anatomy:{ layout:'image', title:'bad', images:[{ kind:'anatomy', provider:'AI', attribution:'AI', assetId:'rotator-cuff-B-hero', path:asset.path, width:1600, height:1400, cropPct:100 }] }, JSZip: window.JSZip }); }
    catch (e) { rejected = e.message; }
    return { asset, blobSize: blob.size, mediaBytes, slideCount: slideNames.length, notesCount: noteNames.length,
      transitions: (slideXml.match(/<p:transition/g)||[]).length, timings: (slideXml.match(/<p:timing>/g)||[]).length,
      hasPicName: slideXml.includes('BodyParts3D anatomy image'), hasAttributionSlide: slideXml.includes('BodyParts3D © DBCLS'),
      hasAttributionNotes: notesXml.includes('BodyParts3D © DBCLS'), hasAlt: slideXml.includes('posterior-lateral'), rejected };
  })()`);
  assert.equal(r.asset.width, 1600, JSON.stringify(r));
  assert.ok(r.asset.cropPct >= 55);
  assert.ok(r.mediaBytes.some((m) => m.width === 1600 && m.height === 1400 && m.size > 400000 && m.png.join(',') === '137,80,78,71,13,10,26,10'), JSON.stringify(r.mediaBytes));
  assert.equal(r.transitions, r.slideCount, JSON.stringify(r));
  assert.ok(r.timings >= 3, JSON.stringify(r));
  assert.ok(r.hasPicName && r.hasAttributionSlide && r.hasAttributionNotes && r.hasAlt, JSON.stringify(r));
  assert.match(r.rejected, /rejected/);
});

test('source-link proposals: inert creation, atomic approval, idempotency, reject and undo', async (t) => {
  const browser = await launchBrowser(); t.after(async () => { await browser.close(); });
  await bootApp(browser, 'http://apex.test/index.html#/search');
  await sleep(1500);
  await browser.evaluate(`(async () => {
    for (let i = 0; i < 4; i++) {
      const btn = [...document.querySelectorAll('.modal button')].find((b) => ['متابعة','إلغاء','ابدأ','Continue','Cancel'].includes(b.textContent.trim()));
      if (!btn) break;
      btn.click();
      await new Promise((r) => setTimeout(r, 500));
    }
    document.querySelectorAll('.modal-back').forEach((m) => m.remove());
    return true;
  })()`);
  const seeded = await browser.evaluate(`(async () => {
    const db = window.__r('js/database/db.js');
    const now = Date.now();
    await db.put('documents', { id:'doc-src-1', name:'محاضرة الكتف', kind:'pdf', subjectId:null, blobId:'blob-src-1', size:123, created:now, updated:now });
    await db.put('search_index', { id:'doc-src-1', sig:'v1|blob-src-1|123|pdf', name:'محاضرة الكتف', kind:'pdf', pages:['Supraspinatus يبدأ إبعاد الذراع ويثبت رأس العضد في التجويف الحقاني'], err:false, at:now });
    return true;
  })()`);
  assert.equal(seeded, true);
  await browser.navigate('http://apex.test/index.html#/search?q=' + encodeURIComponent('Supraspinatus'));
  await sleep(1800);
  const created = await browser.evaluate(`(async () => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'مقترح بطاقة');
    if (!btn) return { ok:false, text: document.body.innerText.slice(0, 800) };
    btn.click();
    await new Promise((r) => setTimeout(r, 700));
    const db = window.__r('js/database/db.js');
    const stats = await db.getAll('stats');
    const proposals = stats.filter((x) => String(x.key).startsWith('source-proposal:'));
    return { ok:true, proposals: proposals.length, status: proposals[0]?.value?.status, cards: (await db.getAll('cards')).length,
      modal: !!document.querySelector('.modal'), modalText: document.querySelector('.modal')?.innerText.slice(0, 500) };
  })()`);
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(created.proposals, 1, JSON.stringify(created));
  assert.equal(created.status, 'awaiting-approval');
  assert.equal(created.cards, 0, 'proposal creation must not execute');
  assert.equal(created.modal, true);

  const approved = await browser.evaluate(`(async () => {
    const approve = [...document.querySelectorAll('.modal button')].find((b) => b.textContent.includes('موافقة وتنفيذ'));
    approve.click(); approve.click();
    await new Promise((r) => setTimeout(r, 900));
    const db = window.__r('js/database/db.js');
    const cards = await db.getAll('cards');
    const proposals = (await db.getAll('stats')).filter((x) => String(x.key).startsWith('source-proposal:'));
    return { cards: cards.length, card: cards[0] && { sourceProposalId: cards[0].sourceProposalId, sourcePage: cards[0].sourcePage }, status: proposals[0]?.value?.status, audit: proposals[0]?.value?.audit?.map((a) => a.action) };
  })()`);
  assert.equal(approved.cards, 1, JSON.stringify(approved));
  assert.equal(approved.status, 'executed');
  assert.deepEqual(approved.audit, ['approved']);

  // Re-creating the same proposal must not duplicate the card.
  const again = await browser.evaluate(`(async () => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'مقترح بطاقة');
    if (btn) btn.click();
    await new Promise((r) => setTimeout(r, 700));
    const db = window.__r('js/database/db.js');
    return { cards: (await db.getAll('cards')).length, proposals: (await db.getAll('stats')).filter((x) => String(x.key).startsWith('source-proposal:')).length };
  })()`);
  assert.equal(again.cards, 1, JSON.stringify(again));
  assert.equal(again.proposals, 1);

  // Undo through the review modal removes only the untouched created card.
  const undone = await browser.evaluate(`(async () => {
    const review = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'مراجعة');
    if (!review) return { ok:false, text: document.body.innerText.slice(0, 800) };
    review.click();
    await new Promise((r) => setTimeout(r, 300));
    const undo = [...document.querySelectorAll('.modal button')].find((b) => b.textContent.includes('تراجع'));
    if (!undo) return { ok:false, modal: document.querySelector('.modal')?.innerText.slice(0, 500) };
    undo.click();
    await new Promise((r) => setTimeout(r, 800));
    const db = window.__r('js/database/db.js');
    const proposals = (await db.getAll('stats')).filter((x) => String(x.key).startsWith('source-proposal:'));
    return { ok:true, cards: (await db.getAll('cards')).length, status: proposals[0]?.value?.status, audit: proposals[0]?.value?.audit?.map((a) => a.action) };
  })()`);
  assert.equal(undone.ok, true, JSON.stringify(undone));
  assert.equal(undone.cards, 0);
  assert.equal(undone.status, 'undone');
  assert.deepEqual(undone.audit, ['approved', 'undone']);

  // Question proposal rejection creates no question.
  const rejected = await browser.evaluate(`(async () => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'مقترح سؤال');
    if (!btn) return { ok:false, buttons:[...document.querySelectorAll('button')].map((b)=>b.textContent.trim()).slice(0,40), text: document.body.innerText.slice(0, 800) };
    btn.click();
    await new Promise((r) => setTimeout(r, 700));
    const reject = [...document.querySelectorAll('.modal button')].find((b) => b.textContent.includes('رفض'));
    if (!reject) return { ok:false, modals:[...document.querySelectorAll('.modal')].map((m)=>m.innerText.slice(0,300)), buttons:[...document.querySelectorAll('button')].map((b)=>b.textContent.trim()).slice(0,50), text:document.body.innerText.slice(0,800) };
    reject.click();
    await new Promise((r) => setTimeout(r, 800));
    const db = window.__r('js/database/db.js');
    const proposals = (await db.getAll('stats')).filter((x) => String(x.key).startsWith('source-proposal:')).map((x) => x.value);
    return { ok:true, questions: (await db.getAll('questions')).length, statuses: proposals.map((p) => p.kind + ':' + p.status).sort(), buttons:[...document.querySelectorAll('button')].map((b)=>b.textContent.trim()).slice(0,40) };
  })()`);
  assert.equal(rejected.ok, true, JSON.stringify(rejected));
  assert.equal(rejected.questions, 0);
  assert.ok(rejected.statuses.includes('exam-question:rejected'), JSON.stringify(rejected));
  // Anatomy proposal: approval requires a real BodyParts3D structure id and
  // writes the source link atomically with the proposal audit.
  const anatomy = await browser.evaluate(`(async () => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'مقترح تشريح');
    if (!btn) return { ok:false, text: document.body.innerText.slice(0, 800) };
    btn.click();
    await new Promise((r) => setTimeout(r, 700));
    const input = document.querySelector('.modal input[placeholder="FJ1506"]');
    if (!input) return { ok:false, modal: document.querySelector('.modal')?.innerText.slice(0, 500) };
    input.value = 'FJ1506'; input.dispatchEvent(new Event('input', { bubbles:true }));
    const approve = [...document.querySelectorAll('.modal button')].find((b) => b.textContent.includes('موافقة وتنفيذ'));
    approve.click();
    await new Promise((r) => setTimeout(r, 900));
    const db = window.__r('js/database/db.js');
    const stats = await db.getAll('stats');
    const links = stats.filter((x) => String(x.key).startsWith('anatomy-source-link:'));
    const proposals = stats.filter((x) => String(x.key).startsWith('source-proposal:')).map((x) => x.value);
    return { ok:true, links: links.length, structureId: links[0]?.value?.structureId, statuses: proposals.map((p) => p.kind + ':' + p.status).sort() };
  })()`);
  assert.equal(anatomy.ok, true, JSON.stringify(anatomy));
  assert.equal(anatomy.links, 1);
  assert.equal(anatomy.structureId, 'FJ1506');
  assert.ok(anatomy.statuses.includes('anatomy:executed'), JSON.stringify(anatomy));
});

test('explicit offline indicator, unknown route ds-state, accessible Zolai button', async (t) => {
  const browser = await launchBrowser(); t.after(async () => { await browser.close(); });
  await bootApp(browser, 'http://apex.test/index.html#/home');
  const r = await browser.evaluate(`(async () => {
    const fab = document.querySelector('.zb-fab');
    const before = { label: fab?.getAttribute('aria-label'), haspopup: fab?.getAttribute('aria-haspopup'), expanded: fab?.getAttribute('aria-expanded') };
    fab.click();
    await new Promise((res) => setTimeout(res, 300));
    const afterOpen = fab.getAttribute('aria-expanded');
    const close = [...document.querySelectorAll('.zb-panel button')].find((b) => b.textContent.trim() === 'إغلاق');
    if (close) close.click();
    await new Promise((res) => setTimeout(res, 200));
    window.dispatchEvent(new Event('offline'));
    await new Promise((res) => setTimeout(res, 100));
    const ind = document.getElementById('offline-indicator');
    const offline = { hidden: ind.hidden, cls: ind.className, text: ind.innerText, role: ind.getAttribute('role') };
    window.dispatchEvent(new Event('online'));
    await new Promise((res) => setTimeout(res, 100));
    const onlineHidden = ind.hidden;
    location.hash = '#/definitely-unknown-route';
    await new Promise((res) => setTimeout(res, 700));
    const view = document.getElementById('view');
    return { before, afterOpen, afterClose: fab.getAttribute('aria-expanded'), offline, onlineHidden,
      unknownText: view.innerText.slice(0, 600), unknownClass: view.querySelector('.ds-state')?.className || '',
      navActive: document.querySelectorAll('#bottomnav button.active').length };
  })()`);
  assert.match(r.before.label, /فتح مساعد زولاي/);
  assert.equal(r.before.haspopup, 'dialog');
  assert.equal(r.before.expanded, 'false');
  assert.equal(r.afterOpen, 'true');
  assert.equal(r.afterClose, 'false');
  assert.equal(r.offline.hidden, false, JSON.stringify(r.offline));
  assert.match(r.offline.cls, /ds-state--offline/);
  assert.match(r.offline.text, /غير متصل/);
  assert.equal(r.onlineHidden, true);
  assert.match(r.unknownClass, /ds-state--error/);
  assert.match(r.unknownText, /غير موجود|does not exist/);
  assert.match(r.unknownText, /definitely-unknown-route/);
  assert.equal(r.navActive, 0);
});

test('filled screens internal review: seeded routes render without horizontal overflow', async (t) => {
  const browser = await launchBrowser(); t.after(async () => { await browser.close(); });
  await browser.setViewport(390, 844);
  await bootApp(browser, 'http://apex.test/index.html#/home');
  await browser.evaluate(`(async () => {
    const db = window.__r('js/database/db.js'); const now = Date.now();
    await db.put('subjects', { id:'sub1', name:'Anatomy', created:now, updated:now });
    await db.put('decks', { id:'deck1', name:'Upper limb', parentId:null, created:now, updated:now });
    await db.put('cards', { id:'card1', deckId:'deck1', noteId:null, guid:'card1', ord:0, type:'basic', fields:{ front:'Supraspinatus action?', back:'Initiates abduction' }, tags:[], state:'new', step:0, due:now, interval:0, ease:2500, reps:0, lapses:0, created:now, updated:now });
    await db.put('questions', { id:'q1', type:'mcq', text:'Which muscle initiates abduction?', options:['Supraspinatus','Deltoid'], correct:0, answers:[], explanation:'First 15 degrees', difficulty:'medium', subjectId:'sub1', created:now, updated:now });
    await db.put('documents', { id:'doc1', name:'Upper limb lecture.pdf', kind:'pdf', subjectId:'sub1', blobId:'missing-blob', size:1000, created:now, updated:now });
    await db.put('tasks', { id:'task1', title:'Review rotator cuff', date:new Date(now).toISOString().slice(0,10), start:'09:00', created:now, updated:now });
    await db.put('notes', { id:'note1', title:'Rotator cuff notes', body:'<p>Supraspinatus, infraspinatus, teres minor, subscapularis.</p>', created:now, updated:now });
    return true;
  })()`);
  const routes = ['home', 'library', 'flashcards', 'exams', 'planner', 'search?q=Supraspinatus', 'settings'];
  const results = [];
  for (const route of routes) {
    await browser.navigate('http://apex.test/index.html#/' + route);
    await sleep(1400);
    results.push(await browser.evaluate(`(() => {
      const view = document.getElementById('view');
      return { route: location.hash, textLen: view.innerText.trim().length,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        viewOverflow: view.scrollWidth > view.clientWidth + 1,
        dsStates: view.querySelectorAll('.ds-state').length };
    })()`));
  }
  for (const r of results) {
    assert.ok(r.textLen > 20, JSON.stringify(r));
    assert.equal(r.overflow, false, JSON.stringify(r));
  }
});
