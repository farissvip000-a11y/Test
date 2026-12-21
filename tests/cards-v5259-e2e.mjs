// cards-smoke-e2e.mjs — browser smoke for the cards merge (v5.257) on the
// merged tree. Boots APEX, opens flashcards (triggers Sameh seed), proves:
// 284 seeded cards in IndexedDB under the Sameh deck, idempotent re-seed,
// review session: reveal shows the Sameh source chip, rating Good writes
// mastery evidence to apex.lower.progress.v2, both cards of one lesson
// Good -> cards slice = +25 by the published formula, FSRS-6 guard patched
// (ApexQuality._fsrsEngine === ApexFSRS.FSRS_ENGINE), zero console errors.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';

const root = process.argv[2] || new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('PASS', m); } else { fail++; console.log('FAIL', m); } };

async function launchBrowser() {
  const profile = `/tmp/apex-cards-smoke-${process.pid}-${Date.now()}`;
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
      if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '').slice(0, 200));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200));
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon|404/.test(m.params.entry.text)) errors.push('LOG: ' + m.params.entry.text.slice(0, 200));
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[/\\])+/, ''));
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
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable'); await S('DOM.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  const waitFor = async (expression, label, tries = 80) => {
    for (let i = 0; i < tries; i++) { if (await evaluate(expression).catch(() => false)) return; await sleep(500); }
    throw new Error('timeout waiting for ' + label + '; errors: ' + errors.slice(0, 3).join(' | '));
  };
  return { S, evaluate, waitFor, errors,
    setWidth: (w) => S('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } } };
}

const browser = await launchBrowser();
const ev = browser.evaluate;
try {
  await browser.setWidth(390);
  await browser.navigate('http://apex.test/index.html');
  await browser.waitFor(`!!(document.getElementById('view') && document.getElementById('view').children.length > 0 && !document.getElementById('boot'))`, 'APEX boot');
  await sleep(1500);
  ok(browser.errors.length === 0, 'zero console errors on boot: ' + browser.errors.join(' | '));
  ok(await ev(`!!window.ApexCardsBridge`), 'ApexCardsBridge present');

  // enter flashcards -> seed triggers
  await ev(`location.hash = '#/flashcards'`);
  await browser.waitFor(`(async () => { const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); const n = await new Promise((res) => { const rq = db.transaction('cards').objectStore('cards').getAll(); rq.onsuccess = () => res(rq.result.filter(c => c.sourceRef === 'sameh-doss-lower-limb').length); rq.onerror = () => res(0); }); db.close(); return n === 284; })()`, '284 Sameh cards seeded');
  const seedState = await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const getAll = (s) => new Promise((res) => { const rq = db.transaction(s).objectStore(s).getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => res([]); });
    const decks = await getAll('decks'); const cards = await getAll('cards'); db.close();
    const sameh = cards.filter(c => c.sourceRef === 'sameh-doss-lower-limb');
    return { deck: decks.some(d => d.id === 'deck_sameh_lower' && d.name.includes('284')), n: sameh.length,
      guids: new Set(sameh.map(c => c.guid)).size, linked: sameh.every(c => c.lessonId && c.pageList && c.pageList.length),
      docNull: sameh.every(c => c.docId === null), allNew: sameh.every(c => c.state === 'new') };
  })()`);
  ok(seedState.deck, 'Sameh deck exists with 284 name');
  ok(seedState.n === 284 && seedState.guids === 284, '284 seeded, guids unique');
  ok(seedState.linked && seedState.docNull, 'all linked to lesson+pages, docId honestly null');
  ok(seedState.allNew, 'all seeded cards state=new');

  // idempotent re-seed
  const reseed = await ev(`window.ApexCardsBridge.seedNow().then(r => r.seeded)`);
  ok(reseed === 0, 're-seed adds 0 (idempotent)');

  // F1 guard patched (quality lazy-loads; trigger via flashcards route already)
  await browser.waitFor(`!!(window.ApexQuality && window.ApexFSRS && window.ApexQuality._fsrsEngine === window.ApexFSRS.FSRS_ENGINE)`, 'FSRS-6 guard patched', 40).catch(() => {});
  const f1 = await ev(`!!(window.ApexQuality && window.ApexFSRS && window.ApexQuality._fsrsEngine === window.ApexFSRS.FSRS_ENGINE && window.ApexQuality.fsrsSchedule === window.ApexFSRS.fsrsSchedule && !!window.ApexQuality._fsrsLite)`);
  ok(f1, 'F1: FSRS-6 patched into ApexQuality with _fsrsLite rollback kept');

  // open review for the Sameh deck, reveal, chip, rate Good via UI
  await ev(`location.hash = '#/flashcards/review/deck_sameh_lower'`);
  await browser.waitFor(`!!document.querySelector('.fc-card')`, 'review card rendered');
  const qText = await ev(`document.querySelector('.fc-card').textContent.trim().length`);
  ok(qText > 0, 'review shows a card question');
  await ev(`document.querySelector('[data-primary="1"]').click()`);
  await browser.waitFor(`!!document.querySelector('.rate')`, 'rating buttons after reveal');
  const chip = await ev(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('سامح دوز'))`);
  ok(chip, 'Sameh source chip visible after reveal');
  const previews = await ev(`[...document.querySelectorAll('.rate small')].map(s => s.textContent.trim())`);
  ok(previews.length === 4 && previews.every(p => p.length > 0), 'four FSRS previews rendered: ' + previews.join(' / '));
  const firstLesson = await ev(`(async () => { const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); const cards = await new Promise((res) => { const rq = db.transaction('cards').objectStore('cards').getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => res([]); }); db.close(); const s = cards.filter(c => c.sourceRef === 'sameh-doss-lower-limb'); return s[0] ? s[0].lessonId : null; })()`);
  await ev(`document.querySelector('.rate .good').click()`);
  await sleep(800);
  const prog1 = await ev(`JSON.parse(localStorage.getItem('apex.lower.progress.v2') || '{"lessons":{}}')`);
  const evCount = Object.values(prog1.lessons || {}).reduce((a, l) => a + Object.values(l.cards || {}).filter(Boolean).length, 0);
  ok(evCount >= 1, 'rating Good via UI wrote mastery evidence (known cards: ' + evCount + ')');

  // both cards of one lesson Good -> cards slice exactly +25 by published formula
  const mastery = await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const cards = await new Promise((res) => { const rq = db.transaction('cards').objectStore('cards').getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => res([]); }); db.close();
    const s = cards.filter(c => c.sourceRef === 'sameh-doss-lower-limb');
    const byLesson = {}; s.forEach(c => { (byLesson[c.lessonId] = byLesson[c.lessonId] || []).push(c); });
    const lessonId = Object.keys(byLesson).find(id => byLesson[id].length === 2);
    byLesson[lessonId].forEach(c => window.ApexCardsBridge.onReviewed(c, 3, Date.now()));
    const p = JSON.parse(localStorage.getItem('apex.lower.progress.v2'));
    const rec = p.lessons[lessonId] || {};
    const cardOk = Object.values(rec.cards || {}).filter(Boolean).length;
    const m = Math.min(100, Math.round(100 * (0.25 * (cardOk / 2))));
    return { lessonId, cardOk, masteryCardsSlice: m };
  })()`);
  ok(mastery.cardOk === 2 && mastery.masteryCardsSlice === 25, 'both lesson cards Good -> cards slice +25 (lesson ' + mastery.lessonId + ')');

  // Again flips evidence off
  const flip = await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const cards = await new Promise((res) => { const rq = db.transaction('cards').objectStore('cards').getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => res([]); }); db.close();
    const c = cards.find(x => x.sourceRef === 'sameh-doss-lower-limb' && x.cardIndex === 0);
    window.ApexCardsBridge.onReviewed(c, 1, Date.now());
    const p = JSON.parse(localStorage.getItem('apex.lower.progress.v2'));
    return p.lessons[c.lessonId].cards[0] === false;
  })()`);
  ok(flip, 'Again flips card evidence off');

  ok(browser.errors.length === 0, 'zero console errors overall: ' + browser.errors.join(' | '));
} finally {
  await browser.close();
}
console.log(`TOTAL: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
