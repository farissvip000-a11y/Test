// APEX Bridge tests (origin v5.141; repointed to current root in v5.145 P2): media replies + Zolai-first hierarchy.
// Pure unit tests + headless browser battery (Fetch-interception harness).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const P = require('../apex-bridge.js');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } };

// ---- pure: media URL validation ----
const BASE = 'https://farissvip000-a11y.github.io/Test/';
ok('https github.io accepted', P.validateMediaUrl('https://farissvip000-a11y.github.io/Test/media/a.mp4', BASE).ok);
ok('raw.githubusercontent accepted', P.validateMediaUrl('https://raw.githubusercontent.com/farissvip000-a11y/Test/main/media/a.mp4', BASE).ok);
ok('same-origin relative accepted (kept relative)', P.validateMediaUrl('media/a.mp4', BASE).ok && P.validateMediaUrl('media/a.mp4', BASE).url === 'media/a.mp4');
ok('same-origin absolute accepted (stored normalized)', P.validateMediaUrl('http://apex.test/media/a.mp4', 'http://apex.test/index.html').ok);
ok('http rejected', !P.validateMediaUrl('http://farissvip000-a11y.github.io/Test/media/a.mp4', BASE).ok);
ok('javascript: rejected', !P.validateMediaUrl('javascript:alert(1)', BASE).ok);
ok('data: rejected', !P.validateMediaUrl('data:video/mp4;base64,AAAA', BASE).ok);
ok('protocol-relative rejected', !P.validateMediaUrl('//evil.com/a.mp4', BASE).ok);
ok('foreign https host rejected', !P.validateMediaUrl('https://evil.com/a.mp4', BASE).ok);
ok('url with spaces rejected', !P.validateMediaUrl('https://farissvip000-a11y.github.io/Test/media/a b.mp4', BASE).ok);
ok('credentials in url rejected', !P.validateMediaUrl('https://user:pass@farissvip000-a11y.github.io/Test/media/a.mp4', BASE).ok);

// ---- pure: media list validation ----
const ml = P.validateMediaList([
  { kind: 'video', url: 'media/a.mp4', title: 'شرح', durationSec: 65 },
  { kind: 'audio', url: 'media/a.mp3', title: 'صوت' },
  { kind: 'hologram', url: 'media/a.mp4' },
  { kind: 'video', url: 'http://evil.com/a.mp4' },
  { kind: 'image', url: 'media/a.png', title: 'x'.repeat(200), durationSec: -5 },
], BASE);
ok('valid media kept (3)', ml.items.length === 3, JSON.stringify(ml));
ok('bad kind + bad url rejected with reasons', ml.rejected.length === 2 && /نوع غير معروف/.test(ml.rejected[0]) && /https/.test(ml.rejected[1]), JSON.stringify(ml.rejected));
ok('title clipped to 120', ml.items[2].title.length === 120);
ok('negative durationSec dropped', ml.items[2].durationSec === undefined && ml.items[0].durationSec === 65);
const many = P.validateMediaList(Array.from({ length: 12 }, (_, i) => ({ kind: 'image', url: 'media/' + i + '.png' })), BASE);
ok('media capped at 10', many.items.length === 10 && many.rejected.length === 2);
ok('fmtDuration', P.fmtDuration(65) === '1:05' && P.fmtDuration(214) === '3:34');

// ---- pure: envelope (media-only + by + hierarchy) ----
ok('media-only envelope valid', P.validateEnvelope({ v: 1, from: 'zolai', media: [{ kind: 'video', url: 'media/a.mp4' }] }) === null);
ok('legacy text envelope still valid', P.validateEnvelope({ v: 1, from: 'zolai', text: 'x' }) === null);
ok('no text + no media rejected', P.validateEnvelope({ v: 1, from: 'zolai' }) !== null);
ok('media non-array rejected', P.validateEnvelope({ v: 1, from: 'zolai', text: 'x', media: 'no' }) !== null);
ok('by gemini-via-zolai valid', P.validateEnvelope({ v: 1, from: 'zolai', text: 'x', by: 'gemini-via-zolai' }) === null);
ok('unknown by rejected', P.validateEnvelope({ v: 1, from: 'zolai', text: 'x', by: 'chatgpt' }) !== null);
const env1 = P.buildEnvelope('اشرح الضفيرة العضدية', null, ['video', 'explanation', 'bogus', 'video']);
ok('request route defaults to zolai', env1.route === 'zolai');
ok('want filtered + deduped', JSON.stringify(env1.want) === JSON.stringify(['video', 'explanation']), JSON.stringify(env1.want));
ok('want labels in wa text', /المطلوب: فيديو، شرح/.test(P.envelopeToWhatsAppText(env1)));
ok('no want -> no المطلوب line', !/المطلوب:/.test(P.envelopeToWhatsAppText(P.buildEnvelope('hi', null))));
const fmt = P.describeReplyFormat();
ok('describeReplyFormat documents media + by + hierarchy', /"media"/.test(fmt) && /gemini-via-zolai/.test(fmt) && /route:"zolai"/.test(fmt) && /media\/<file>/.test(fmt));

// ---- pure: gemini_task ----
ok('gemini_task valid', P.validateGeminiTask({ prompt: 'x', want: 'cards' }).ok === true);
ok('gemini_task missing prompt rejected', P.validateGeminiTask({ want: 'cards' }).ok === false);
ok('gemini_task bad want defaults to explanation', P.validateGeminiTask({ prompt: 'x', want: 'bogus' }).data.want === 'explanation');
ok('taskResultToProposal cards array', P.taskResultToProposal('cards', [{ front: 'Q', back: 'A' }], 'T').ok === true);
ok('taskResultToProposal exam array', P.taskResultToProposal('exam', [{ q: 'Q?', options: ['a', 'b', 'c', 'd'], answer_idx: 1 }], 'T').ok === true);
ok('taskResultToProposal garbage rejected', P.taskResultToProposal('cards', null, 'T').ok === false);
ok('envelope with only gemini_task valid', P.validateEnvelope({ v: 1, from: 'zolai', gemini_task: { prompt: 'p', want: 'exam' } }) === null);
ok('salvageJson fenced array', JSON.stringify(P.salvageJson('```json\n[{"a":1}]\n```')) === '[{"a":1}]');
const venv = P.buildEnvelope('hi', null, ['voice_reply']);
ok('voice_reply want + label', venv.want[0] === 'voice_reply' && /رد صوتي/.test(P.envelopeToWhatsAppText(venv)));

// ---- pure: read tools + data saver ----
ok('read_request valid', P.validateReadRequest({ tools: ['get_files', 'get_file_text:doc1'] }).ok === true);
ok('read_request unknown tool rejected', P.validateReadRequest({ tools: ['rm_rf'] }).ok === false);
ok('transcribe task needs recordingId', P.validateGeminiTask({ want: 'transcribe' }).ok === false && P.validateGeminiTask({ want: 'transcribe', recordingId: 'r1' }).ok === true);
ok('summarize task needs fileId', P.validateGeminiTask({ want: 'summarize' }).ok === false);
const bigText = 'Brachial plexus sentence here. '.repeat(4000);
const chunks = P.chunkText(bigText, 30000);
ok('chunkText ≤30KB chunks', chunks.length >= 3 && chunks.every((c) => new TextEncoder().encode(c).length <= 30000), String(chunks.length));
ok('estimate text <3% of 100MB', P.estimateUpload('text', 100 * 1024 * 1024, 200000) / (100 * 1024 * 1024) < 0.03);
ok('estimate audio 16k mono', P.estimateUpload('audio', 100 * 1024 * 1024, 0, 1800) === 1800 * 32000);
ok('fmtMB', P.fmtMB(2.3 * 1024 * 1024) === '2.3MB' && P.fmtMB(100 * 1024 * 1024) === '100MB');
const rr = P.shapeReadResult({ transcript: { text: 'x'.repeat(200000) }, files: Array.from({ length: 50 }, (_, i) => ({ id: i, title: 't'.repeat(100) })) });
ok('readResult capped ≤60KB', new TextEncoder().encode(JSON.stringify(rr)).length <= 60000);
const cx = P.shapeCtx({ transcript: { text: 'y'.repeat(100000) }, fileText: { excerpt: 'z'.repeat(50000) } });
ok('ctx capped ≤24KB', new TextEncoder().encode(JSON.stringify(cx)).length <= 24000);
const wav = P.encodeWav16k(new Float32Array(16000).fill(0.1));
ok('encodeWav16k header+size', wav.size === 44 + 32000 && wav.type === 'audio/wav');

// ---- browser battery ----
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stage = root; // current root (was absent publish-v5141 staging)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.md': 'text/markdown' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = `/tmp/apex-bridge141-${process.pid}-${Date.now()}`; mkdirSync(profile, { recursive: true });
const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', ['--headless=new', '--no-sandbox', `--user-data-dir=${profile}`, '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] });
let id = 0; const pending = new Map(); const errs = []; let buf = ''; let SID = null;
const send = (method, params = {}, sessionId) => new Promise((res) => { const i = ++id; pending.set(i, res); const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId; chrome.stdio[3].write(JSON.stringify(msg) + '\0'); });
const S = (m, p) => send(m, p, SID);
chrome.stdio[4].on('data', (d) => { buf += d.toString(); let i; while ((i = buf.indexOf('\0')) >= 0) { const raw = buf.slice(0, i); buf = buf.slice(i + 1); if (!raw.trim()) continue; let m; try { m = JSON.parse(raw); } catch { continue; } if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; } if (m.method === 'Runtime.exceptionThrown') errs.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || '')); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' ')); if (m.method === 'Page.javascriptDialogOpening') { S('Page.handleJavaScriptDialog', { accept: true }); continue; } if (m.method === 'Fetch.requestPaused') { const { requestId, request } = m.params; try { const p = decodeURIComponent(new URL(request.url).pathname); const file = join(stage, normalize(p === '/' ? '/index.html' : p).replace(/^(\.\.[/\\])+/, '')); if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; } S('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }], body: readFileSync(file).toString('base64') }); } catch (e) { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); } } } });
const ev = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
const waitFab = async () => { for (let i = 0; i < 40; i++) { await sleep(700); const ready = await ev(`!!(window.ApexBridge && document.querySelector('.zb-fab'))`).catch(() => false); if (ready) return true; } return false; };
try {
  await sleep(800);
  const targets = await send('Target.getTargets');
  const page = targets.result.targetInfos.find((t) => t.type === 'page');
  SID = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  await S('Page.navigate', { url: 'http://apex.test/index.html' });
  ok('page loaded with bridge FAB', await waitFab());
  await ev(`window.ApexBridge.open()`);
  await sleep(500);

  // ---- hierarchy UI: primary اسأل زولاي, secondary جيمني المحلي, want chips ----
  const ui = await ev(`(() => {
    const btns = [...document.querySelectorAll('.zb-panel button')].map(b => b.textContent.trim());
    const chips = [...document.querySelectorAll('.zb-chip')].map(c => c.textContent.trim());
    return { btns, chips, sub: document.querySelector('.zb-head .zb-st')?.textContent || '' };
  })()`);
  ok('primary button «اسأل زولاي» present', ui.btns.includes('اسأل زولاي'), JSON.stringify(ui.btns));
  ok('secondary «مساعد جيمني المحلي» present', ui.btns.includes('مساعد جيمني المحلي'), JSON.stringify(ui.btns));
  ok('7 want chips (شرح/أسئلة/صوت/فيديو/بطاقات/امتحان/خطة)', ui.chips.length === 7 && ui.chips.includes('فيديو') && ui.chips.includes('خطة'), JSON.stringify(ui.chips));
  ok('hierarchy sublabel shown', /زولاي مساعدك الرئيسي/.test(ui.sub), ui.sub);

  const sent = await ev(`(async () => {
    Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
    window.__opened = null;
    window.open = (u) => { window.__opened = u; return null; }; window.__copied=null; Object.defineProperty(navigator,'clipboard',{value:{writeText:async(t)=>{window.__copied=t;}},configurable:true});
    const st = window.ApexBridge._state;
    st.waNumber = '249123456789';
    const chipByText = (t) => [...document.querySelectorAll('.zb-chip')].find(c => c.textContent.trim() === t);
    chipByText('شرح').click(); chipByText('فيديو').click();
    const tas = [...document.querySelectorAll('.zb-row textarea')];
    tas[tas.length - 1].value = 'اشرح لي الضفيرة العضدية';
    [...document.querySelectorAll('.zb-panel button')].find(b => b.textContent.trim() === 'اسأل زولاي').click();
    await new Promise(r => setTimeout(r, 1200));
    const mine = st.messages.filter(m => m.from === 'fariss').pop();
    return { want: st.want, env: mine && mine.envelope, opened: window.__opened, copied: window.__copied, status: mine && mine.status, notice: st.messages.some(m=>/محفوظة بالانتظار داخل APEX/.test(m.text||'')), settingsOpen: document.querySelector('.zb-set')?.classList.contains('open') };
  })()`);
  ok('chips toggle state.want', JSON.stringify(sent.want) === JSON.stringify(['explanation', 'video']), JSON.stringify(sent.want));
  ok('envelope route=zolai + want[]', sent.env && sent.env.route === 'zolai' && JSON.stringify(sent.env.want) === JSON.stringify(['explanation', 'video']), JSON.stringify(sent.env));
  ok('primary send without mailbox never opens WhatsApp/GitHub and stays queued', sent.opened===null && sent.copied===null && sent.status==='queued' && sent.notice && sent.settingsOpen, JSON.stringify(sent));
  const fallback = await ev(`(async () => {
    window.__opened = null; window.__copied = null; window.confirm = () => true;
    const failedMsg = window.ApexBridge._state.messages.filter(m => m.from === 'fariss' && m.envelope).pop();
    failedMsg.status = 'needs_attention'; window.ApexBridge.renderMessages();
    const fb = [...document.querySelectorAll('.zb-panel button')].find(b => b.textContent.includes('احتياطي'));
    const visible = fb.style.display !== 'none';
    fb.click();
    await new Promise(r => setTimeout(r, 500));
    return { opened: window.__opened, copied: window.__copied, visible };
  })()`);
  ok('explicit fallback alone copies المطلوب + opens Zolai chat link', fallback.visible && fallback.opened==='https://wa.me/hatch/link' && /المطلوب: شرح، فيديو/.test(fallback.copied||''), JSON.stringify(fallback));
  const mailbox = await ev(`(async () => {
    const st = window.ApexBridge._state;
    st.mailboxRepo = 'farissvip000-a11y/apex-mailbox'; st.mailboxToken = 'dummy-token-for-test';
    const calls = []; window.__opened = null;
    const oldFetch = window.fetch;
    window.fetch = async (url, init) => { calls.push({url:String(url), method:(init&&init.method)||'GET'});
      if (init && init.method === 'POST') return { ok:true, status:201, json: async()=>({number:42}) };
      return { ok:true, status:200, json: async()=>[] }; };
    const tas = [...document.querySelectorAll('.zb-row textarea')];
    tas[tas.length - 1].value = 'رسالة صندوق بريد صامتة';
    [...document.querySelectorAll('.zb-panel button')].find(b => b.textContent.trim() === 'اسأل زولاي').click();
    await new Promise(r => setTimeout(r, 1200));
    window.fetch = oldFetch;
    const mine = st.messages.filter(m => m.from === 'fariss').pop();
    return { calls, opened: window.__opened, status: mine && mine.status, ref: mine && mine.transportRef };
  })()`);
  ok('mailbox send is silent GitHub Issues API only, no visible page', mailbox.opened===null && mailbox.status==='sent' && mailbox.ref===42 && mailbox.calls.length>=2 && mailbox.calls.every(c=>c.url.startsWith('https://api.github.com/repos/farissvip000-a11y/apex-mailbox/issues')), JSON.stringify(mailbox));
  const mailboxPersisted = await ev(`(async () => {
    const st = window.ApexBridge._state;
    st.mailboxRepo = ''; st.mailboxToken = '';
    window.confirm = () => true;
    const oldFetch = window.fetch;
    window.fetch = async (url, init) => init && init.method === 'POST'
      ? { ok:true, status:201, json: async()=>({number:43}) }
      : { ok:true, status:200, json: async()=>[] };
    const inputs = [...document.querySelectorAll('.zb-set input')];
    const repo = inputs.find(i => i.placeholder.includes('owner/apex-mailbox'));
    const tok = inputs.find(i => i.type === 'password');
    repo.value = 'https://github.com/farissvip000-a11y/apex-mailbox';
    tok.value = ' dummy token with spaces ';
    [...document.querySelectorAll('.zb-set button')].find(b => b.textContent.trim() === 'حفظ البريد').click();
    await new Promise(r => setTimeout(r, 800));
    const saved = { repo: st.mailboxRepo, configured: window.ApexBridge.mailboxConfigured(), placeholder: tok.placeholder, inputCleared: tok.value === '' };
    st.mailboxRepo = ''; st.mailboxToken = '';
    await window.ApexBridge.loadState();
    window.fetch = oldFetch;
    return { ...saved, notices: st.messages.slice(-4).map(m=>m.text), reloadedRepo: st.mailboxRepo, reloadedConfigured: window.ApexBridge.mailboxConfigured() };
  })()`);
  ok('mailbox token/repo persist and reload from IndexedDB', mailboxPersisted.repo==='farissvip000-a11y/apex-mailbox' && mailboxPersisted.configured && mailboxPersisted.inputCleared && /محفوظ/.test(mailboxPersisted.placeholder) && mailboxPersisted.reloadedRepo==='farissvip000-a11y/apex-mailbox' && mailboxPersisted.reloadedConfigured, JSON.stringify(mailboxPersisted));

  // ---- media reply: video/audio/image/file render + by badge ----
  const media1 = await ev(`(async () => {
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', by: 'zolai', text: 'شرح الضفيرة العضدية 👇', media: [
      { kind: 'video', url: 'media/test-sample.mp4', title: 'الضفيرة العضدية — شرح مرئي', durationSec: 4 },
      { kind: 'audio', url: 'media/test-sample.mp3', title: 'الشرح صوتيًا', durationSec: 3 },
      { kind: 'image', url: 'icon-192.png', title: 'رسم توضيحي' },
      { kind: 'file', url: 'media/README.md', title: 'ملخص PDF' },
    ], proposals: [] });
    window.ApexBridge.importReplyText(payload);
    await new Promise(r => setTimeout(r, 600));
    const v = document.querySelector('.zb-msg .zb-media video');
    const a = document.querySelector('.zb-msg .zb-media audio');
    const img = document.querySelector('.zb-msg .zb-media img');
    const dl = document.querySelector('.zb-msg .zb-media a.zb-dl');
    return {
      video: v ? { controls: v.controls, src: v.src, playsInline: v.playsInline } : null,
      audio: a ? { controls: a.controls, src: a.src } : null,
      img: img ? img.src : null,
      dl: dl ? dl.href : null,
      badge: document.body.textContent.includes('من زولاي'),
      durationShown: document.body.textContent.includes('0:04'),
    };
  })()`);
  ok('video renders with controls + correct src', media1.video && media1.video.controls && /media\/test-sample\.mp4$/.test(media1.video.src) && media1.video.playsInline, JSON.stringify(media1.video));
  ok('audio renders with controls', media1.audio && media1.audio.controls && /test-sample\.mp3$/.test(media1.audio.src), JSON.stringify(media1.audio));
  ok('image renders', !!media1.img && /icon-192\.png$/.test(media1.img), media1.img);
  ok('file renders as download link', !!media1.dl && /media\/README\.md$/.test(media1.dl), media1.dl);
  ok('by badge «من زولاي» shown', media1.badge === true);
  ok('duration shown (0:04)', media1.durationShown === true);

  // ---- media-only reply + gemini-via-zolai badge ----
  const media2 = await ev(`(async () => {
    const before = document.querySelectorAll('.zb-msg .zb-media video').length;
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', by: 'gemini-via-zolai', media: [
      { kind: 'video', url: 'https://farissvip000-a11y.github.io/Test/media/test-sample.mp4', title: 'نسخة ثانية' },
    ] });
    window.ApexBridge.importReplyText(payload);
    await new Promise(r => setTimeout(r, 500));
    return { before, after: document.querySelectorAll('.zb-msg .zb-media video').length,
      badge: document.body.textContent.includes('نفّذه جيمني بإشراف زولاي') };
  })()`);
  ok('media-only reply renders video', media2.after === media2.before + 1, JSON.stringify(media2));
  ok('by badge «نفّذه جيمني بإشراف زولاي» shown', media2.badge === true);

  // ---- rejected media ----
  const rej = await ev(`(async () => {
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', text: 'روابط سيئة', media: [
      { kind: 'video', url: 'http://farissvip000-a11y.github.io/Test/media/x.mp4' },
      { kind: 'video', url: 'https://evil.com/x.mp4' },
      { kind: 'video', url: 'javascript:alert(1)' },
    ] });
    window.ApexBridge.importReplyText(payload);
    await new Promise(r => setTimeout(r, 400));
    const notes = [...document.querySelectorAll('.zb-msg .zb-st')].filter(n => n.textContent.includes('وسائط مرفوضة')).length;
    const evilVideo = [...document.querySelectorAll('video')].some(v => /evil|javascript/.test(v.src));
    return { notes, evilVideo };
  })()`);
  ok('3 bad media rejected with Arabic notes', rej.notes >= 3, JSON.stringify(rej));
  ok('no rejected URL reaches a player', rej.evilVideo === false);

  // ---- XSS in media title inert ----
  const xss = await ev(`(async () => {
    window.__xss = 0;
    const imgsBefore = document.querySelectorAll('.zb-media img').length;
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', text: 'xss', media: [
      { kind: 'image', url: 'icon-192.png', title: '<img src=x onerror="window.__xss=1">' },
    ] });
    window.ApexBridge.importReplyText(payload);
    await new Promise(r => setTimeout(r, 400));
    return { xss: window.__xss, imgsDelta: document.querySelectorAll('.zb-media img').length - imgsBefore,
      literal: document.body.textContent.includes('<img src=x onerror=') };
  })()`);
  ok('XSS title inert (only the legit image added)', xss.xss === 0 && xss.imgsDelta === 1 && xss.literal, JSON.stringify(xss));

  // ---- وسائطي section: list + play + delete ----
  const sec = await ev(`(async () => {
    const rows = () => document.querySelectorAll('.zb-mrow').length;
    const n0 = rows();
    const firstRow = document.querySelector('.zb-mrow');
    const playBtn = [...firstRow.querySelectorAll('button')].find(b => b.textContent.trim() === 'تشغيل');
    playBtn.click();
    await new Promise(r => setTimeout(r, 400));
    const detailMedia = document.querySelectorAll('.zb-card .zb-media').length;
    const delBtn = [...document.querySelector('.zb-mrow').querySelectorAll('button')].find(b => b.textContent.trim() === 'حذف');
    delBtn.click();
    await new Promise(r => setTimeout(r, 400));
    return { n0, detailMedia, n1: rows(), heading: document.body.textContent.includes('وسائطي') };
  })()`);
  ok('وسائطي lists received media (6)', sec.heading && sec.n0 === 6, JSON.stringify(sec));
  ok('وسائطي play expands a player', sec.detailMedia >= 1, JSON.stringify(sec));
  ok('وسائطي delete removes item', sec.n1 === 5, JSON.stringify(sec));

  // ---- persistence across reload ----
  const persisted = await ev(`(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('apex-bridge'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const rows = await new Promise((res, rej) => { const rq = db.transaction('apex_bridge').objectStore('apex_bridge').getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
    const withMedia = rows.filter(r => r.kind === 'msg' && Array.isArray(r.media) && r.media.length);
    return { msgs: withMedia.length, items: withMedia.reduce((s, r) => s + r.media.length, 0) };
  })()`);
  ok('media persisted in bridge IndexedDB', persisted.items === 5, JSON.stringify(mailboxPersisted));
  await S('Page.reload');
  ok('FAB back after reload', await waitFab());
  const afterReload = await ev(`(async () => {
    window.ApexBridge.open();
    await new Promise(r => setTimeout(r, 700));
    return { videos: document.querySelectorAll('.zb-msg .zb-media video').length, rows: document.querySelectorAll('.zb-mrow').length };
  })()`);
  ok('media survives reload (players + وسائطي)', afterReload.videos >= 1 && afterReload.rows === 5, JSON.stringify(afterReload));

  // ---- offline hint ----
  const off = await ev(`(async () => {
    Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true });
    window.dispatchEvent(new Event('offline'));
    await new Promise(r => setTimeout(r, 300));
    const hint = document.body.textContent.includes('يحتاج إنترنت');
    Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
    window.dispatchEvent(new Event('online'));
    await new Promise(r => setTimeout(r, 300));
    return hint;
  })()`);
  ok('offline «يحتاج إنترنت» hint shown', off === true);

  // ---- describeReplyFormat exposed ----
  const fmtLive = await ev(`window.APEXBridge && window.APEXBridge.describeReplyFormat()`);
  ok('window.APEXBridge.describeReplyFormat() live', typeof fmtLive === 'string' && /"media"/.test(fmtLive));

  // ---- gemini_task: stub the app ai-generate module (on-device keys) ----
  await ev(`(() => {
    window.__stubMode = 'ok';
    const origR = window.__r;
    const realAI = origR('js/services/ai-generate.js');
    window.__stubAI = {
      getKey: () => 'AIzaTESTKEY1234567890SECRET',
      getModel: () => 'gemini-test',
      gemKeyList: (r) => String(r || '').split(/\\s+/).filter(Boolean),
      extractJson: realAI.extractJson,
      extractPdfText: realAI.extractPdfText,
      thinkCfg: () => ({}),
      callGemini: async ({ json }) => {
        if (window.__stubMode === 'dead') { const e = new Error('مفتاح جيمني غير صالح أو مرتبط بحساب خدمة محذوف/معطّل عند Google'); e.gemClass = 'dead'; e.code = 'auth'; throw e; }
        return json ? '[{"front":"Erb point?","back":"C5-C6 upper trunk"}]' : 'الضفيرة العضدية شبكة أعصاب تغذي الطرف العلوي.';
      },
      gemFetch: async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'اشرح لي مفصل الركبة' }] } }] }) }),
    };
    window.__r = (p) => p === 'js/services/ai-generate.js' ? window.__stubAI : origR(p);
    return true;
  })()`);
  const task1 = await ev(`(async () => {
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', text: 'وكّلت جيمني بعمل بطاقات', gemini_task: { title: 'بطاقات الضفيرة العضدية', prompt: 'اصنع بطاقات عن الضفيرة العضدية', want: 'cards' } });
    window.ApexBridge.importReplyText(payload);
    await new Promise(r => setTimeout(r, 400));
    const card = [...document.querySelectorAll('.zb-prop')].find(c => c.textContent.includes('مهمة لجيمني من زولاي'));
    return { card: !!card, btn: card ? [...card.querySelectorAll('button')].some(b => b.textContent.trim() === 'نفّذ بجيمني المحلي') : false };
  })()`);
  ok('gemini_task card renders with execute button', task1.card && task1.btn, JSON.stringify(task1));
  const taskRun = await ev(`(async () => {
    const card = [...document.querySelectorAll('.zb-prop')].find(c => c.textContent.includes('مهمة لجيمني من زولاي'));
    [...card.querySelectorAll('button')].find(b => b.textContent.trim() === 'نفّذ بجيمني المحلي').click();
    await new Promise(r => setTimeout(r, 700));
    const prop = [...document.querySelectorAll('.zb-prop')].find(c => c.textContent.includes('مقترح: بطاقات جديدة'));
    const badge = document.body.textContent.includes('نفّذه جيمني بإشراف زولاي');
    let applied = false;
    if (prop) {
      [...prop.querySelectorAll('button')].find(b => b.textContent.trim() === 'طبّق').click();
      await new Promise(r => setTimeout(r, 700));
      const db = await new Promise((res, rej) => { const r = indexedDB.open('fariss-uni'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const cards = await new Promise((res, rej) => { const rq = db.transaction('cards').objectStore('cards').getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
      applied = cards.some(c => c.fields && c.fields.front === 'Erb point?');
    }
    return { prop: !!prop, badge, applied };
  })()`);
  ok('gemini_task executes -> proposal with طبّق', taskRun.prop === true, JSON.stringify(taskRun));
  ok('gemini_task result badged «نفّذه جيمني بإشراف زولاي»', taskRun.badge === true);
  ok('gemini_task proposal applies to real DB', taskRun.applied === true);
  const taskDead = await ev(`(async () => {
    window.__stubMode = 'dead';
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', gemini_task: { title: 'امتحان ركبة', prompt: 'اصنع امتحانًا', want: 'exam' } });
    window.ApexBridge.importReplyText(payload);
    await new Promise(r => setTimeout(r, 300));
    const card = [...document.querySelectorAll('.zb-prop')].find(c => c.textContent.includes('امتحان ركبة'));
    [...card.querySelectorAll('button')].find(b => b.textContent.trim() === 'نفّذ بجيمني المحلي').click();
    await new Promise(r => setTimeout(r, 700));
    const failed = [...document.querySelectorAll('.zb-prop')].find(c => c.textContent.includes('امتحان ركبة'));
    const cause = failed ? failed.textContent.includes('غير صالح') : false;
    const setBtn = failed ? [...failed.querySelectorAll('button')].find(b => b.textContent.trim() === 'افتح إعدادات المفاتيح') : null;
    if (setBtn) setBtn.click();
    await new Promise(r => setTimeout(r, 300));
    const hash = location.hash;
    location.hash = '#/flashcards';
    await new Promise(r => setTimeout(r, 400));
    window.ApexBridge.open();
    window.__stubMode = 'ok';
    return { cause, setBtn: !!setBtn, hash };
  })()`);
  ok('dead key -> Arabic cause named', taskDead.cause === true, JSON.stringify(taskDead));
  ok('dead key -> settings button deep-links #/settings', taskDead.setBtn && taskDead.hash === '#/settings', JSON.stringify(taskDead));
  const secrecy = await ev(`document.body.innerHTML.includes('AIzaTESTKEY')`);
  ok('Gemini key never appears in DOM', secrecy === false);
  const direct = await ev(`(async () => {
    const chip = [...document.querySelectorAll('.zb-chip')].find(c => c.textContent.trim() === 'بطاقات');
    if (chip && !chip.classList.contains('on')) chip.click();
    const tas = [...document.querySelectorAll('.zb-row textarea')];
    tas[tas.length - 1].value = 'اعمل بطاقات عن مفصل الركبة';
    [...document.querySelectorAll('.zb-panel button')].find(b => b.textContent.trim() === 'نفّذ بجيمني').click();
    await new Promise(r => setTimeout(r, 900));
    return { badge: document.body.textContent.includes('جيمني المحلي'), prop: document.body.textContent.includes('مقترح: بطاقات جديدة') };
  })()`);
  ok('Fariss direct «نفّذ بجيمني» -> badge «جيمني المحلي» + proposal', direct.badge && direct.prop, JSON.stringify(direct));
  const audioTask = await ev(`(async () => {
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', gemini_task: { title: 'نص صوتي', prompt: 'اكتب نصًا صوتيًا عن الركبة', want: 'audio_script' } });
    window.ApexBridge.importReplyText(payload);
    await new Promise(r => setTimeout(r, 300));
    const card = [...document.querySelectorAll('.zb-prop')].find(c => c.textContent.includes('نص صوتي'));
    [...card.querySelectorAll('button')].find(b => b.textContent.trim() === 'نفّذ بجيمني المحلي').click();
    await new Promise(r => setTimeout(r, 700));
    return [...document.querySelectorAll('.zb-msg button')].some(b => b.textContent.trim() === 'استمع');
  })()`);
  ok('audio_script result gets «استمع» button', audioTask === true);

  // ---- mailbox settings persist locally + poll imports reply ----
  const mb = await ev(`(async () => {
    [...document.querySelectorAll('.zb-panel button')].find(b => b.textContent.trim() === 'الإعدادات').click();
    await new Promise(r => setTimeout(r, 200));
    const inputs = [...document.querySelectorAll('.zb-set input')];
    const repoIn = inputs.find(i => i.placeholder.includes('apex-mailbox'));
    const tokIn = inputs.find(i => i.type === 'password');
    repoIn.value = 'farissvip000-a11y/apex-mailbox';
    tokIn.value = 'ghp_TESTTOKEN999';
    [...document.querySelectorAll('.zb-set button')].find(b => b.textContent.trim() === 'حفظ البريد').click();
    await new Promise(r => setTimeout(r, 400));
    const db = await new Promise((res, rej) => { const r = indexedDB.open('apex-bridge'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const meta = await new Promise((res, rej) => { const rq = db.transaction('apex_bridge').objectStore('apex_bridge').get('meta'); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
    return { repo: meta && meta.mailboxRepo, tokenStored: !!(meta && meta.mailboxToken), tokenInDom: document.body.innerHTML.includes('ghp_TESTTOKEN999') };
  })()`);
  ok('mailbox settings persist in local IDB only', mb.repo === 'farissvip000-a11y/apex-mailbox' && mb.tokenStored && !mb.tokenInDom, JSON.stringify(mb));
  const polled = await ev(`(async () => {
    window.ApexBridge._state.messages.push({ id: 'msg-test1', kind: 'msg', ts: Date.now(), from: 'fariss', text: 'سؤال', status: 'awaiting', envelope: { id: 'msg-test1' }, transportRef: 7 });
    const origFetch = window.fetch;
    window.fetch = (url, opts) => {
      const u = String(url);
      if (u.includes('api.github.com/repos/farissvip000-a11y/apex-mailbox/issues/7/comments'))
        return Promise.resolve({ ok: true, status: 200, json: async () => [{ id: 99, body: '<!-- apex-zolai-reply:msg-test1 --> رد وصل من البريد' }] });
      return origFetch(url, opts);
    };
    const n = await window.ApexBridge.voice.pollMailbox();
    window.fetch = origFetch;
    await new Promise(r => setTimeout(r, 300));
    return { n, shown: document.body.textContent.includes('رد وصل من البريد') };
  })()`);
  ok('mailbox poll imports inert Zolai reply via Issues', polled.n === 1 && polled.shown, JSON.stringify(polled));

  // ---- voice mode with Zolai (state machine + auto-play) ----
  await ev(`(() => {
    if (!navigator.mediaDevices) Object.defineProperty(navigator, 'mediaDevices', { value: {}, configurable: true });
    navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
    window.MediaRecorder = class { constructor() { this.state = 'inactive'; this.mimeType = 'audio/webm'; } start() { this.state = 'recording'; } stop() { this.state = 'inactive'; if (this.ondataavailable) this.ondataavailable({ data: new Blob(['x'], { type: 'audio/webm' }) }); if (this.onstop) this.onstop(); } };
    HTMLMediaElement.prototype.play = function () { const el = this; setTimeout(() => { if (el.onended) el.onended(); }, 250); return Promise.resolve(); };
    window.__opened = null; window.open = (u) => { window.__opened = u; return null; }; window.__copied=null; Object.defineProperty(navigator,'clipboard',{value:{writeText:async(t)=>{window.__copied=t;}},configurable:true});
    return true;
  })()`);
  const voice1 = await ev(`(async () => {
    [...document.querySelectorAll('.zb-panel button')].find(b => b.textContent.includes('محادثة صوتية مع زولاي')).click();
    await new Promise(r => setTimeout(r, 400));
    const open = document.querySelector('.zb-voice.open') !== null;
    const s0 = window.ApexBridge.voice.state();
    document.querySelector('.zb-vmic').click();
    await new Promise(r => setTimeout(r, 300));
    const s1 = window.ApexBridge.voice.state();
    document.querySelector('.zb-vmic').click();
    await new Promise(r => setTimeout(r, 900));
    const s2 = window.ApexBridge.voice.state();
    const mine = window.ApexBridge._state.messages.filter(m => m.from === 'fariss').pop();
    return { open, s0, s1, s2, text: mine && mine.text, want: mine && mine.envelope && mine.envelope.want,
      label: document.querySelector('.zb-vstate').textContent };
  })()`);
  ok('voice mode opens (idle)', voice1.open && voice1.s0 === 'idle', JSON.stringify(voice1));
  ok('voice: idle -> listening on mic tap', voice1.s1 === 'listening', JSON.stringify(voice1));
  ok('voice: listening -> thinking after stop+transcribe', voice1.s2 === 'thinking' && /زولاي بيفكر/.test(voice1.label), JSON.stringify(voice1));
  ok('voice utterance sent with want voice_reply', voice1.text === 'اشرح لي مفصل الركبة' && JSON.stringify(voice1.want) === JSON.stringify(['voice_reply']), JSON.stringify(voice1));
  const voice2 = await ev(`(async () => {
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', text: 'مفصل الركبة أكبر مفصل في الجسم', media: [{ kind: 'audio', url: 'media/test-sample.mp3', title: 'رد زولاي الصوتي', durationSec: 3 }] });
    window.ApexBridge.importReplyText(payload);
    await new Promise(r => setTimeout(r, 150));
    const speaking = window.ApexBridge.voice.state();
    await new Promise(r => setTimeout(r, 900));
    const resumed = window.ApexBridge.voice.state();
    return { speaking, resumed };
  })()`);
  ok('voice: reply import auto-plays (speaking)', voice2.speaking === 'speaking', JSON.stringify(voice2));
  ok('voice: continuous mode resumes listening', voice2.resumed === 'listening', JSON.stringify(voice2));
  const vshot = await S('Page.captureScreenshot', { format: 'png' });
  const vshotPath = join(root, '..', '..', 'your_files', 'apex-voice-mode.png');
  writeFileSync(vshotPath, Buffer.from(vshot.result.data, 'base64'));
  ok('voice screenshot written', existsSync(vshotPath) && readFileSync(vshotPath).length > 8000, vshotPath);
  const voiceClose = await ev(`(async () => {
    [...document.querySelectorAll('.zb-voice button')].find(b => b.textContent.trim() === 'إنهاء المحادثة').click();
    await new Promise(r => setTimeout(r, 300));
    return { open: document.querySelector('.zb-voice.open') !== null, state: window.ApexBridge.voice.state() };
  })()`);
  ok('voice mode closes cleanly', voiceClose.open === false && voiceClose.state === 'idle', JSON.stringify(voiceClose));
  const composerMic = await ev(`(async () => {
    window.ApexBridge.open();
    await new Promise(r => setTimeout(r, 300));
    const mic = [...document.querySelectorAll('.zb-panel button')].find(b => b.title && b.title.includes('سجّل صوتك'));
    mic.click();
    await new Promise(r => setTimeout(r, 400));
    const active1 = window.ApexBridge.voice._recorder.active;
    mic.click();
    await new Promise(r => setTimeout(r, 1500));
    const tas = [...document.querySelectorAll('.zb-row textarea')];
    const composer = tas.find(t => t.placeholder.includes('اكتب سؤالك لزولاي'));
    return { val: composer ? composer.value : '(not found)', active1, btn: mic.textContent,
      lastLocal: (window.ApexBridge._state.messages.filter(m => m.from === 'local').pop() || {}).text };
  })()`);
  ok('composer mic transcribes into composer for review', /اشرح لي مفصل الركبة/.test(composerMic.val), JSON.stringify(composerMic));

  // ---- read tools + sharing + jobs (seed files/recordings/lessons) ----
  const seeded2 = await ev(`(async () => {
    const open = (n) => new Promise((res, rej) => { const r = indexedDB.open(n); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const db = await open('fariss-uni');
    const put = (store, recs) => new Promise((res, rej) => { const tx = db.transaction(store, 'readwrite'); const os = tx.objectStore(store); recs.forEach(r => os.put(r)); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    const now = Date.now();
    const bigText = 'Brachial plexus sentence here. '.repeat(4000);
    await put('documents', [
      { id: 'doc_big', name: 'محاضرة الموسكلو.pdf', kind: 'pdf', size: 100 * 1024 * 1024, blobId: 'blob_big', subjectId: 'subj_msk', folderId: null, created: now, lastOpened: now, favorite: 0, progress: 0 },
      { id: 'doc_real', name: 'test-lecture.pdf', kind: 'pdf', size: 57575, blobId: 'blob_real', subjectId: 'subj_msk', folderId: null, created: now, lastOpened: now - 1000, favorite: 0, progress: 0 },
    ]);
    await put('search_index', [{ id: 'doc_big', sig: 'v1|blob_big|104857600|pdf', name: 'محاضرة الموسكلو.pdf', kind: 'pdf', pages: [bigText], err: false, at: now }]);
    const pdfBlob = await (await fetch('media/test-lecture.pdf')).blob();
    const mp3Blob = await (await fetch('media/test-sample.mp3')).blob();
    await put('blobs', [
      { id: 'blob_real', blob: pdfBlob, size: pdfBlob.size, type: 'application/pdf' },
      { id: 'blob_rec1', blob: mp3Blob, size: mp3Blob.size, type: 'audio/mpeg' },
    ]);
    await put('recordings', [
      { id: 'rec1', name: 'محاضرة الركبة', lectureId: '', created: now, duration: 3, blobId: 'blob_rec1', mime: 'audio/mpeg', size: mp3Blob.size, chunks: 0, events: [], marks: [], transcript: null, status: 'ready' },
      { id: 'rec2', name: 'محاضرة قديمة', lectureId: '', created: now - 86400000, duration: 120, blobId: 'blob_rec1', mime: 'audio/mpeg', size: mp3Blob.size, chunks: 0, events: [], marks: [], status: 'ready',
        transcript: { lang: 'auto', createdAt: now, approx: true, segments: [{ start: 0, text: 'مفصل الركبة أكبر مفصل' }, { start: 5, text: 'يتكون من عظم الفخذ والساق' }] } },
    ]);
    const wb = await new Promise((res, rej) => { const r = indexedDB.open('apex-wb-cache', 1); r.onupgradeneeded = () => r.result.createObjectStore('lessons', { keyPath: 'k' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => { const tx = wb.transaction('lessons', 'readwrite'); tx.objectStore('lessons').put({ k: 'wb_test1', ts: now, title: 'مفصل الركبة', hasEn: true, text: JSON.stringify({ title: 'مفصل الركبة', scenes: [{ narration: 'الركبة مفصل زلالي', narrationEn: 'The knee is a synovial joint' }] }) }); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    return 'seeded2';
  })()`);
  ok('seed files/recordings/lessons', seeded2 === 'seeded2', JSON.stringify(seeded2));
  const reads = await ev(`(async () => {
    const files = await window.ApexBridge.APEX.get_files({});
    const big = files.find(f => f.id === 'doc_big');
    const ft = await window.ApexBridge.APEX.get_file_text('doc_big', 2000);
    const recs = await window.ApexBridge.APEX.get_recordings();
    const tr = await window.ApexBridge.APEX.get_recording_transcript('rec2');
    const lessons = await window.ApexBridge.APEX.get_lessons();
    return { nFiles: files.length, bigPages: big && big.pages, bigSize: big && big.size, excerptLen: ft && ft.text.length,
      nRecs: recs.length, rec2Has: (recs.find(r => r.id === 'rec2') || {}).hasTranscript,
      trText: tr && tr.text, lessonTitle: lessons[0] && lessons[0].title, narration: lessons[0] && lessons[0].narration };
  })()`);
  ok('get_files returns seeded docs with pages/size', reads.nFiles >= 2 && reads.bigPages === 1 && reads.bigSize === 100 * 1024 * 1024, JSON.stringify(reads));
  ok('get_file_text excerpt ≤2000', reads.excerptLen > 0 && reads.excerptLen <= 2000, JSON.stringify(reads));
  ok('get_recordings + hasTranscript', reads.nRecs === 2 && reads.rec2Has === true, JSON.stringify(reads));
  ok('get_recording_transcript returns segments text', /مفصل الركبة أكبر مفصل/.test(reads.trText || ''), reads.trText);
  ok('get_lessons returns narration', reads.lessonTitle === 'مفصل الركبة' && /الركبة مفصل زلالي/.test(reads.narration || ''), JSON.stringify(reads));
  const extraction = await ev(`(async () => {
    const doc = { id: 'doc_real', name: 'test-lecture.pdf', kind: 'pdf', size: 57575, blobId: 'blob_real' };
    const text = await window.ApexBridge.extractFileText(doc);
    return { len: text.length, has: /Brachial plexus/.test(text) };
  })()`);
  ok('on-device PDF extraction (no prior index)', extraction.has && extraction.len > 5000, JSON.stringify(extraction));
  const sharing = await ev(`(async () => {
    window.ApexBridge.open();
    await new Promise(r => setTimeout(r, 500));
    const boxes = [...document.querySelectorAll('.zb-card input[type=checkbox]')];
    const filesCb = [...document.querySelectorAll('.zb-card label')].find(l => l.textContent.includes('قائمة الملفات'))?.querySelector('input');
    if (filesCb && !filesCb.checked) filesCb.click();
    await new Promise(r => setTimeout(r, 600));
    const sizeShown = document.body.textContent.includes('حجم المرفق');
    const note = document.body.textContent.includes('أنت تتحكم بما يُرسل كل مرة');
    const ctx = await window.ApexBridge.buildCtx();
    return { sizeShown, note, hasFiles: !!(ctx && ctx.files && ctx.files.length), hasSnap: !!(ctx && ctx.snapshot) };
  })()`);
  ok('sharing section: note + size shown', sharing.sizeShown && sharing.note, JSON.stringify(sharing));
  ok('sharing toggle attaches files to ctx', sharing.hasFiles && sharing.hasSnap, JSON.stringify(sharing));
  const readReq = await ev(`(async () => {
    window.__opened = null; window.open = (u) => { window.__opened = u; return null; }; window.__copied=null; Object.defineProperty(navigator,'clipboard',{value:{writeText:async(t)=>{window.__copied=t;}},configurable:true});
    const payload = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', text: 'أحتاج قائمة ملفاتك', read_request: { tools: ['get_files'] } });
    window.ApexBridge.importReplyText(payload);
    await new Promise(r => setTimeout(r, 400));
    const card = [...document.querySelectorAll('.zb-prop')].find(c => c.textContent.includes('زولاي يطلب قراءة'));
    const hasCard = !!card;
    if (card) [...card.querySelectorAll('button')].find(b => b.textContent.trim() === 'إرسال').click();
    await new Promise(r => setTimeout(r, 900));
    const sentText = document.body.textContent.includes('أرسلت البيانات المطلوبة لزولاي');
    const payload2 = '⟦APEX⟧' + JSON.stringify({ v: 1, from: 'zolai', read_request: { tools: ['get_recordings'] } });
    window.ApexBridge.importReplyText(payload2);
    await new Promise(r => setTimeout(r, 400));
    const card2 = [...document.querySelectorAll('.zb-prop')].find(c => c.textContent.includes('زولاي يطلب قراءة'));
    if (card2) [...card2.querySelectorAll('button')].find(b => b.textContent.trim() === 'رفض').click();
    await new Promise(r => setTimeout(r, 400));
    const denied = document.body.textContent.includes('رفضت طلب قراءة زولاي');
    const mine = window.ApexBridge._state.messages.filter(m => m.envelope && m.envelope.type === 'read_result').pop();
    return { hasCard, sentText, denied, envFiles: !!(mine && mine.envelope.ctx.readResult.files) };
  })()`);
  ok('read_request card renders', readReq.hasCard === true, JSON.stringify(readReq));
  ok('read_request approve sends data envelope', readReq.sentText && readReq.envFiles, JSON.stringify(readReq));
  ok('read_request deny works', readReq.denied === true);
  const jobFlow = await ev(`(async () => {
    window.__calls = 0; window.__failAfter = 2;
    const origCall = window.__stubAI.callGemini;
    window.__stubAI.callGemini = async (args) => {
      window.__calls++;
      if (window.__failAfter >= 0 && window.__calls > window.__failAfter) { const e = new Error('تعذّر الاتصال بجيمني'); e.gemClass = 'net'; throw e; }
      return origCall(args);
    };
    const job = await window.ApexBridge.createJob('summarize_file', { fileId: 'doc_big', title: 'محاضرة الموسكلو' }, 'zolai');
    await new Promise(r => setTimeout(r, 1500));
    const paused = { status: job.status, done: job.doneChunks, total: job.totalChunks, calls: window.__calls,
      est: job.estimateBytes, orig: job.originalBytes, shown: document.body.textContent.includes('سيُرفع ~') };
    window.__failAfter = -1;
    window.dispatchEvent(new Event('online'));
    await new Promise(r => setTimeout(r, 2500));
    const after = { status: job.status, calls: window.__calls, summary: document.body.textContent.includes('ملخص «محاضرة الموسكلو»') };
    window.__stubAI.callGemini = origCall;
    return { paused, after };
  })()`);
  ok('job estimate <3% of 100MB + shown', jobFlow.paused.est / jobFlow.paused.orig < 0.03 && jobFlow.paused.shown, JSON.stringify(jobFlow.paused));
  ok('job pauses offline after 2 chunks', jobFlow.paused.status === 'paused' && jobFlow.paused.done === 2, JSON.stringify(jobFlow.paused));
  ok('job resumes on online without re-sending done chunks', jobFlow.after.status === 'done' && jobFlow.after.calls === jobFlow.paused.total + 1, JSON.stringify(jobFlow));
  ok('job summary message delivered', jobFlow.after.summary === true);
  const jobCancel = await ev(`(async () => {
    const job = await window.ApexBridge.createJob('translate_file', { fileId: 'doc_big', title: 'ترجمة المحاضرة', dir: 'en-ar' }, 'fariss');
    window.ApexBridge.cancelJob(job.id);
    await new Promise(r => setTimeout(r, 600));
    return job.status;
  })()`);
  ok('job cancel works', jobCancel === 'cancelled', jobCancel);
  const transcribeJob = await ev(`(async () => {
    window.__stubAI.gemFetch = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '[{"start":0,"text":"مفصل الركبة أكبر مفصل في الجسم"}]' }] } }] }) });
    const job = await window.ApexBridge.createJob('transcribe_recording', { recordingId: 'rec1', title: 'محاضرة الركبة' }, 'zolai');
    await new Promise(r => setTimeout(r, 2000));
    const tr = await window.ApexBridge.APEX.get_recording_transcript('rec1');
    return { status: job.status, stored: !!(tr && /أكبر مفصل/.test(tr.text)) };
  })()`);
  ok('transcribe job stores transcript with recording', transcribeJob.status === 'done' && transcribeJob.stored, JSON.stringify(transcribeJob));
  const confirmGate = await ev(`(async () => {
    window.__hang = true;
    const origCall2 = window.__stubAI.callGemini;
    window.__stubAI.callGemini = (args) => window.__hang ? new Promise(() => {}) : origCall2(args);
    const job = await window.ApexBridge.createJob('summarize_file', { fileId: 'doc_big', title: 'بوابة التأكيد' }, 'zolai');
    job.status = 'queued'; job.confirmed = false; job.estimateBytes = 20 * 1024 * 1024; job.doneChunks = 0;
    job.chunks.forEach(c => { c.done = false; c.result = ''; });
    window.ApexBridge.renderJobs();
    await new Promise(r => setTimeout(r, 300));
    const hasBtn = document.body.textContent.includes('متابعة الرفع');
    window.ApexBridge.cancelJob(job.id);
    window.__hang = false; window.__stubAI.callGemini = origCall2;
    return hasBtn;
  })()`);
  ok('>5MB estimate requires confirm tap', confirmGate === true);

  // ---- screenshot: panel with a playing video reply ----
  await ev(`(async () => {
    window.ApexBridge.open();
    await new Promise(r => setTimeout(r, 400));
    const v = document.querySelector('.zb-msg .zb-media video');
    if (v) { v.muted = true; v.scrollIntoView({ block: 'center' }); try { await v.play(); } catch (e) {} }
    await new Promise(r => setTimeout(r, 1000));
    return v ? { t: v.currentTime, ready: v.readyState } : null;
  })()`);
  const shot = await S('Page.captureScreenshot', { format: 'png' });
  const shotPath = join(root, '..', '..', 'your_files', 'apex-media-reply.png');
  mkdirSync(dirname(shotPath), { recursive: true });
  writeFileSync(shotPath, Buffer.from(shot.result.data, 'base64'));
  ok('screenshot written', existsSync(shotPath) && readFileSync(shotPath).length > 10000, shotPath);

  ok('zero console errors', errs.length === 0, errs.slice(0, 3).join(' | ').slice(0, 400));
} finally {
  try { chrome.kill('SIGKILL'); } catch { /* gone */ }
}
console.log(`\nBRIDGE v5.141 TESTS: ${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;
