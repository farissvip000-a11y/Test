// APEX security/reliability battery (origin v5.142; repointed to current root in v5.145 P2) (deputy round-3 Phases A+B critical tests).
// Pure adversarial tests + headless browser checks (XSS non-execution, offline banner, zero console errors).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('../apex-bridge.js');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } };
const BANNED = /<\s*(script|iframe|svg|img|video|audio|object|embed|form|math|details|marquee|input|body)|<[^>]*\bon\w+\s*=|<a\b[^>]*href\s*=\s*["']?\s*javascript:/i; // tag-context vectors: bare text cannot execute when rendered as text

// ---- 100 hostile text payloads: outputs must be inert ----
const payloads = [];
const seeds = ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '"><svg onload=alert(1)>', "';alert(1);//",
  '<a href="javascript:alert(1)">x</a>', '<iframe srcdoc="<script>alert(1)</script>">', '<body onload=alert(1)>',
  '{{constructor.constructor("alert(1)")()}}', '<math><mtext><script>alert(1)</script>', 'xss" autofocus onfocus="alert(1)',
  '<details open ontoggle=alert(1)>', '<select><style></style></select><img src=x onerror=alert(1)>',
  '<isindex formaction=javascript:alert(1)>', '<object data="data:text/html,<script>alert(1)</script>">',
  '<embed src="data:text/html,<script>alert(1)</script>">', '<form><button formaction=javascript:alert(1)>x</button></form>',
  '<video><source onerror=alert(1)>', '<audio src=x onerror=alert(1)>', '<marquee onstart=alert(1)>x</marquee>',
  '<input type=image src=x:x onerror=eval(src)>'];
for (let i = 0; i < 100; i++) payloads.push(seeds[i % seeds.length] + ' #' + i);
let xssBad = 0;
for (const p of payloads) {
  const card = P.validateProposal({ type: 'create_cards', deck: p, cards: [{ front: p, back: p }] });
  const out1 = card.ok ? JSON.stringify(card.data) : '';
  const g = P.validateGeminiOutput(p, 'explanation');
  const out2 = g.ok ? g.text : '';
  const exam = P.validateProposal({ type: 'create_exam', title: p, items: [{ q: p, options: [p, p, p, p], answer_idx: 0, explanation: p }] });
  const out3 = exam.ok ? JSON.stringify(exam.data) : '';
  if (BANNED.test(out1) || BANNED.test(out2) || BANNED.test(out3)) xssBad++;
}
ok('100 hostile payloads neutralized (cards/gemini/exam outputs inert)', xssBad === 0, 'bad=' + xssBad);

// ---- 50 corrupt imports: rejected, no crash ----
const corrupt = ['', ' ', '{', '[]', 'null', '42', '"str"', '⟦APEX⟧', '⟦APEX⟧{}', '⟦APEX⟧{"v":2}',
  '⟦APEX⟧{"v":1,"from":"mallory","text":"x"}', '⟦APEX⟧{"v":1,"from":"zolai"}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":123}', '⟦APEX⟧{"v":1,"from":"zolai","text":"x","proposals":"no"}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":"x","proposals":[{"type":"delete_all"}]}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":"x","proposals":[{"type":"create_cards","cards":"x"}]}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":"x","proposals":[{"type":"create_exam","items":[{"q":"q","options":["a"],"answer_idx":0}]}]}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":"x","proposals":[{"type":"set_plan","days":[{"offset":99,"blocks":[{"type":"cards","min":30}]}]}]}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":"x","media":[{"kind":"video","url":"javascript:alert(1)"}]}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":"x","gemini_task":{"want":"cards"}}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":"x","read_request":{"tools":["rm_rf"]}}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":"' + 'x'.repeat(500000) + '"}',
  '⟦APEX⟧{"v":1,"from":"zolai","text":"x","proposals":[' + '{"type":"create_cards","cards":[{"front":"a","back":"b"}]},'.repeat(200) + ']}',
  '{"v":1,"from":"zolai","text":"no marker"}', '⟦APEX⟧{"v":1,"from":"zolai","text":"x"'];
while (corrupt.length < 50) corrupt.push('⟦APEX⟧{"v":1,"from":"zolai","text":"x","proposals":[{"type":"create_exam","items":[{"q":"q","options":["a","b","c","d"],"answer_idx":' + corrupt.length + '}]}]}');
let impBad = 0;
for (const c of corrupt.slice(0, 50)) {
  try {
    const env = P.extractEnvelope(c);
    if (env) {
      const v = P.validateEnvelope(env);
      if (v === null) { // envelope shape ok => every proposal must be individually validated/rejected safely
        for (const p of (env.proposals || [])) { const r = P.validateProposal(p); if (r.ok && BANNED.test(JSON.stringify(r.data))) impBad++; }
        if (env.gemini_task && P.validateGeminiTask(env.gemini_task).ok && !env.gemini_task.prompt) impBad++;
        if (env.read_request && P.validateReadRequest(env.read_request).ok) { const tools = P.validateReadRequest(env.read_request).data?.tools || env.read_request.tools; if ((tools || []).some((t) => !/^(get_files|get_recordings|get_lessons|get_file_text:.+|get_transcript:.+)$/.test(t))) impBad++; }
      }
    }
  } catch (e) { impBad++; }
}
ok('50 corrupt imports rejected/contained without crash', impBad === 0, 'bad=' + impBad);

// ---- 30 untrusted links ----
const links = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)', 'vbscript:msgbox',
  'data:text/html,<script>alert(1)</script>', 'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
  'file:///etc/passwd', '//evil.com/x', 'https://evil.com" onclick="alert(1)', 'https://ok.com/<script>',
  'blob:javascript:alert(1)', 'feed:https://evil.com', 'jar:https://evil.com!/', 'mXSS:alert(1)',
  'https://user:pass@github.io/x', 'http://farissvip000-a11y.github.io/Test/media/a.mp4',
  'https://evil.com/a.mp4', 'media/../secret', 'https://farissvip000-a11y.github.io/Test/media/a b.mp4',
  'livescript:alert(1)', 'mocha:alert(1)', 'data:application/x-html,<script>alert(1)</script>',
  'https://farissvip000-a11y.github.io/Test/media/a.mp4', 'media/a.mp4', 'https://raw.githubusercontent.com/x/y.mp4',
  'mailto:a@b.com', 'tel:+249123456', '#/flashcards', 'https://farissvip000-a11y.github.io/Test/'];
let linkBad = 0;
for (const l of links) {
  const r1 = P.safeLinkUrl(l);
  if (r1.ok && /^(javascript|vbscript|file|data:text|feed|jar|livescript|mocha)/i.test(r1.url.trim())) linkBad++;
  const r2 = P.validateMediaUrl(l, 'https://farissvip000-a11y.github.io/Test/');
  if (r2.ok && !/^(https:\/\/(farissvip000-a11y\.github\.io|raw\.githubusercontent\.com)\/|media\/|assets\/|http:\/\/127\.0\.0\.1)/.test(r2.url) && !r2.url.startsWith('media/')) linkBad++;
}
ok('30 untrusted links: dangerous protocols blocked, media hosts allowlisted', linkBad === 0, 'bad=' + linkBad);
ok('legit media link accepted', P.validateMediaUrl('https://farissvip000-a11y.github.io/Test/media/a.mp4', 'https://farissvip000-a11y.github.io/Test/').ok);

// ---- Phase B: task state machine ----
const t = P.createTaskRecord('t1', 'question', 'اشرح');
ok('task starts queued', t.state === 'queued');
ok('queued->analyzing ok', P.transitionTask(t, 'analyzing').ok && t.state === 'analyzing');
ok('analyzing->delegated ok', P.transitionTask(t, 'delegated').ok);
ok('delegated->executing ok', P.transitionTask(t, 'executing').ok);
ok('executing->completed ok', P.transitionTask(t, 'completed').ok);
ok('completed is terminal', !P.transitionTask(t, 'queued').ok);
const t2 = P.createTaskRecord('t2', 'x', 'y');
ok('queued->completed illegal', !P.transitionTask(t2, 'completed').ok);
ok('queued->offline_unavailable ok', P.transitionTask(t2, 'offline_unavailable').ok);
ok('offline->queued (reconnect) ok', P.transitionTask(t2, 'queued').ok);
ok('history recorded', t.history.length === 5 && t2.history.length === 3);

// ---- approval gates ----
ok('set_plan requires approval', P.requiresApproval('set_plan'));
ok('delete_card_set requires approval', P.requiresApproval('delete_card_set'));
ok('send_external requires approval', P.requiresApproval('send_external'));
ok('social_publish requires approval', P.requiresApproval('social_publish'));
ok('create_exam requires approval', P.requiresApproval('create_exam'));
ok('read stats does not', !P.requiresApproval('get_stats'));
ok('unknown op does not auto-approve-block reads', !P.requiresApproval('get_due_cards'));

// ---- Gemini output validation ----
ok('oversized gemini output rejected', !P.validateGeminiOutput('x'.repeat(200001), 'explanation').ok);
ok('script-bearing output rejected', !P.validateGeminiOutput('hi <script>alert(1)</script>', 'explanation').ok);
ok('empty output rejected', !P.validateGeminiOutput('  ', 'explanation').ok);
ok('plain explanation accepted', P.validateGeminiOutput('شرح الضفيرة العضدية…', 'explanation').ok);
ok('cards JSON validated to proposal', P.validateGeminiOutput(JSON.stringify([{ front: 'س', back: 'ج' }]), 'cards').ok);
ok('cards garbage rejected', !P.validateGeminiOutput('not json at all {{{', 'cards').ok);

// ---- 100 sequential mocked requests + 50 failure injections (pure pipeline) ----
let seqOk = 0;
for (let i = 0; i < 100; i++) {
  const rec = P.createTaskRecord('seq' + i, 'cards', 'موضوع ' + i);
  P.transitionTask(rec, 'analyzing'); P.transitionTask(rec, 'delegated'); P.transitionTask(rec, 'executing');
  const out = P.validateGeminiOutput(JSON.stringify([{ front: 'س' + i, back: 'ج' + i }]), 'cards');
  if (out.ok && P.transitionTask(rec, 'completed').ok && rec.id === 'seq' + i) seqOk++;
}
ok('100 sequential requests complete without cross-task mixups', seqOk === 100, 'ok=' + seqOk);
let failOk = 0;
const failures = ['', 'null', '{"error":{"code":429}}', '<html>502 Bad Gateway</html>', 'x'.repeat(300000), '{"candidates":[]}', 'API_KEY_INVALID', 'undefined', '[[[[', '{"front":}'];
for (let i = 0; i < 50; i++) {
  const rec = P.createTaskRecord('f' + i, 'cards', 'x');
  P.transitionTask(rec, 'analyzing'); P.transitionTask(rec, 'executing');
  const out = P.validateGeminiOutput(failures[i % failures.length], 'cards');
  if (!out.ok && P.transitionTask(rec, 'failed').ok) failOk++;
}
ok('50 failure injections handled (rejected + failed state, no crash)', failOk === 50, 'ok=' + failOk);

// ---- dedupe guard + cancel semantics ----
const dg = P.makeDedupeGuard();
let runs = 0;
const slow = () => new Promise((r) => setTimeout(() => { runs++; r('done'); }, 30));
const [r1, r2] = await Promise.all([dg.run('k', slow), dg.run('k', slow)]);
ok('double-tap deduped (one execution)', runs === 1 && (r1 === 'done' || r2 === 'done') && (r1.deduped || r2.deduped));
const t3 = P.createTaskRecord('c1', 'x', 'y');
P.transitionTask(t3, 'analyzing'); P.transitionTask(t3, 'executing');
ok('cancel from executing ok', P.transitionTask(t3, 'cancelled').ok);
ok('cancelled is terminal (no late completion)', !P.transitionTask(t3, 'completed').ok);

// ---- browser battery (Fetch-interception harness, apex.test) ----
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stage = root; // current root (was absent publish-v5142 staging)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.md': 'text/markdown' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = `/tmp/apex-sec142-${process.pid}-${Date.now()}`; mkdirSync(profile, { recursive: true });
const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', ['--headless=new', '--no-sandbox', `--user-data-dir=${profile}`, '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let bid = 0; const pending = new Map(); const errs = []; let buf = ''; let SID = null;
const send = (method, params = {}, sessionId) => new Promise((res) => { const i = ++bid; pending.set(i, res); const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId; chrome.stdio[3].write(JSON.stringify(msg) + '\0'); });
const S = (m, p) => send(m, p, SID);
chrome.stdio[4].on('data', (d) => { buf += d.toString(); let i; while ((i = buf.indexOf('\0')) >= 0) { const raw = buf.slice(0, i); buf = buf.slice(i + 1); if (!raw.trim()) continue; let m; try { m = JSON.parse(raw); } catch { continue; } if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; } if (m.method === 'Runtime.exceptionThrown') errs.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || '')); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' ')); if (m.method === 'Fetch.requestPaused') { const { requestId, request } = m.params; try { const p = decodeURIComponent(new URL(request.url).pathname); const file = join(stage, normalize(p === '/' ? '/index.html' : p).replace(/^(\.\.[/\\])+/, '')); if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; } S('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }], body: readFileSync(file).toString('base64') }); } catch (e) { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); } } } });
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
  ok('browser: page loaded with bridge FAB', await waitFab());
  const xss = await ev(`(async () => {
    window.__xss = 0;
    const env = { v: 1, id: 'sec1', ts: Date.now(), from: 'zolai', text: '<img src=x onerror="window.__xss=1"><script>window.__xss=2<\\/script>',
      proposals: [{ type: 'create_cards', deck: '<svg onload="window.__xss=3">', cards: [{ front: '<img src=x onerror="window.__xss=4">', back: 'ok' }] }],
      media: [{ kind: 'video', url: 'javascript:window.__xss=5' }] };
    await window.APEXBridge.importReplyText('⟦APEX⟧' + JSON.stringify(env));
    await new Promise(r => setTimeout(r, 800));
    return window.__xss;
  })()`);
  ok('browser: hostile reply import executes nothing', xss === 0, 'xss=' + xss);
  const reg = await ev(`(() => { const t = window.APEXBridge.registerTask({ id: 'bt1', text: 'اشرح' }); return t ? t.state : 'null'; })()`);
  ok('browser: task registry tracks state', reg === 'analyzing' || reg === 'offline_unavailable', 'state=' + reg);
  await S('Network.enable');
  await S('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await ev(`window.ApexBridge.open()`);
  await sleep(500);
  const onLine = await ev(`navigator.onLine`);
  const off = await ev(`(() => { const bar = document.querySelector('.zb-offbar'); return bar ? getComputedStyle(bar).display : 'missing'; })()`);
  // Banner must truthfully match navigator.onLine (sandbox Chromium may report offline with no interface).
  ok('browser: offline banner matches navigator.onLine', onLine ? off === 'none' : off !== 'none', 'onLine=' + onLine + ' display=' + off);
  const afterOnlineEvent = await ev(`(() => { window.dispatchEvent(new Event('online')); const bar = document.querySelector('.zb-offbar'); return bar ? getComputedStyle(bar).display : 'missing'; })()`);
  ok('browser: online event hides offline banner immediately', afterOnlineEvent === 'none', 'display=' + afterOnlineEvent);
  await S('Network.enable');
  await S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  const t0 = Date.now();
  let shownMs = -1;
  for (let i = 0; i < 30; i++) {
    const d = await ev(`(() => { const bar = document.querySelector('.zb-offbar'); return bar ? getComputedStyle(bar).display : 'missing'; })()`).catch(() => 'err');
    if (d !== 'none' && d !== 'missing' && d !== 'err') { shownMs = Date.now() - t0; break; }
    await sleep(100);
  }
  ok('browser: offline state visible ≤2s after network cut', shownMs >= 0 && shownMs <= 2000, 'ms=' + shownMs);
  await S('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  const realErrs = errs.filter((e) => !/favicon|net::ERR|Failed to load resource/i.test(e));
  ok('browser: zero console errors', realErrs.length === 0, realErrs.slice(0, 3).join(' | '));
} finally {
  try { chrome.kill('SIGKILL'); } catch { /* gone */ }
}

console.log(`\nSECURITY v5.142 TESTS: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
