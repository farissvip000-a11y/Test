// APEX v5.143 P2 Zolai Gate integration battery.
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


test('PPT Studio + Source Engine integration: animated cited PPTX, question reveal, local search', async (t) => {
  const browser = await launchBrowser(); t.after(async () => { await browser.close(); });
  await bootApp(browser, 'http://apex.test/index.html');
  const r = await browser.evaluate(`(async () => {
    const pw = window.__r('js/services/pptx-writer.js');
    const slides = [
      { layout:'title', title:'القلب', subtitle:'مقدمة', notes:'هدف الشريحة' },
      { layout:'bullets', title:'الوظيفة', claim:'القلب يضخ الدم', bullets:['أذين','بطين'], pg:[10], notes:'اشرح المسار' },
      { kind:'question', layout:'bullets', title:'تحقق', question:{ text:'أي حجرة تضخ إلى الأبهر؟', options:['الأذين الأيمن','البطين الأيسر'], correct:1, explanation:'لأنه يغذي الدورة الجهازية' }, pg:[11], notes:'لا تكشف الإجابة' },
      { layout:'table', title:'مقارنة', headers:['البنية','الوظيفة'], rows:[['الأذين','استقبال'],['البطين','ضخ']], pg:[12], notes:'قارن' }
    ];
    const blob = await pw.buildPptx(slides, { templateMode:'B', title:'القلب', sourceId:'doc1', sourceTitle:'محاضرة القلب', sourceKind:'pdf', links:{ flashcards:[{id:'c1',label:'بطاقة القلب'}], exam:[{id:'q1',label:'سؤال القلب'}], anatomy:[{id:'FJ1',label:'Left ventricle'}] }, JSZip: window.JSZip });
    const zip = await window.JSZip.loadAsync(await blob.arrayBuffer());
    const names = Object.keys(zip.files).filter((n) => n.startsWith('ppt/slides/slide') && n.endsWith('.xml')).sort();
    const slideXml = await Promise.all(names.map((n) => zip.file(n).async('string')));
    const noteNames = Object.keys(zip.files).filter((n) => n.startsWith('ppt/notesSlides/notesSlide') && n.endsWith('.xml')).sort();
    const notesXml = await Promise.all(noteNames.map((n) => zip.file(n).async('string')));
    const allSlides = slideXml.join(' '), allNotes = notesXml.join(' ');
    const src = window.ApexStudio.normalizeSource({ id:'doc1', kind:'pdf', title:'محاضرة القلب', pages:['القلب يضخ الدم إلى الجسم','البطين الأيسر يضخ إلى الأبهر'] });
    const chunks = window.ApexStudio.chunkSource(src);
    const hits = window.ApexStudio.searchChunks(chunks, 'البطين الايسر');
    const proposal = window.ApexStudio.linkProposal({ kind:'flashcard', chunk: chunks.find((c) => c.id === hits[0].chunkId), payload:{ front:'ما وظيفة البطين الأيسر؟' } });
    return {
      hasStudio: !!window.ApexStudio, hasSourceAlias: window.ApexSourceEngine === window.ApexStudio,
      size: blob.size, slideCount: names.length, notesCount: noteNames.length,
      transitions: (allSlides.match(/<p:transition/g) || []).length,
      timings: (allSlides.match(/<p:timing>/g) || []).length,
      hasPush: allSlides.includes('<p:push'), hasAnswerSlide: allSlides.includes('البطين الأيسر') && allSlides.includes('الإجابة'),
      questionBeforeReveal: allSlides.indexOf('أي حجرة') < allSlides.indexOf('الإجابة'),
      notesHaveCitation: allNotes.includes('محاضرة القلب'), notesHaveLinks: allNotes.includes('بطاقة القلب') && allNotes.includes('Left ventricle'),
      placeholder: (allSlides + allNotes).includes('[S1]') || (allSlides + allNotes).includes('[S2]'),
      hitPage: hits[0] && hits[0].locator.page, proposalStatus: proposal.status, proposalAuto: proposal.autoExecute
    };
  })()`);
  assert.equal(r.hasStudio, true, JSON.stringify(r));
  assert.equal(r.hasSourceAlias, true);
  assert.ok(r.size > 10000, JSON.stringify(r));
  assert.ok(r.slideCount >= 6 && r.notesCount === r.slideCount, JSON.stringify(r));
  assert.equal(r.transitions, r.slideCount, JSON.stringify(r));
  assert.ok(r.timings >= 4 && r.hasPush, JSON.stringify(r));
  assert.ok(r.hasAnswerSlide && r.questionBeforeReveal, JSON.stringify(r));
  assert.ok(r.notesHaveCitation && r.notesHaveLinks && !r.placeholder, JSON.stringify(r));
  assert.equal(r.hitPage, 2);
  assert.equal(r.proposalStatus, 'awaiting-approval');
  assert.equal(r.proposalAuto, false);
});
