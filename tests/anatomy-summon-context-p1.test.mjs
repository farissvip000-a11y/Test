/* P1 Fariss: summon inside PDF/PPT — part+side+context accuracy,
   ambiguous -> explicit options, highlight alone never summons.
   Headless 390x844, fake reader DOM with real text; NOT device. */
/* P1 cycle 5 phone simulation (390x844 headless Chromium/SwiftShader,
   CDP Fetch on apex.test, same harness as hbd-arabic-guide).
   Headless only: not Fariss's Infinix, not live Pages. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// Same harness pattern as tests/anatomy-studio-phone-e2e.mjs: the sandboxed
// Chromium cannot reach a 127.0.0.1 server, so files are served by CDP
// Fetch interception on http://apex.test/*.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
async function launchBrowser() {
  const profile = `/tmp/apex-pixel-v10-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0, buf = '', SID = null;
  const pending = new Map(); const events = { errors: [], csp: [] };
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
      if (m.method === 'Runtime.exceptionThrown') events.errors.push('EXC: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.errors.push('CONSOLE: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Log.entryAdded') {
        const e = m.params.entry;
        if (/Content Security Policy|Refused to (load|execute|apply|connect)/i.test(e.text)) events.csp.push(e.text);
        else if (e.level === 'error') events.errors.push('LOG: ' + e.text);
      }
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
  return { S, evaluate, events,
    setViewport: (width, height) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true }),
    navigate: (url) => S('Page.navigate', { url }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} } };
}



// Stage 3: Arabic-first guide in the APEX wrapper around the HBD core.
// Modes + 59 movements are Arabic buttons driving the core; layers,
// roles, speed/weight/side and core messages explained Arabic-first.

/* P1 cycle 5 phone simulation (390x844 headless Chromium): search
   suggestions while typing + exact movement contract end to end.
   Headless only — NOT Fariss's device, NOT live Pages. */
import { writeFileSync } from 'node:fs';
/* P1 (ChatGPT cycle 5) — actual DOM press test of the 113 anatomy
   drawer buttons + defect flow (search 3 muscles, tap subparts,
   label/card/drawer geometry) + local timings.
   Headless Chromium 390x844, SwiftShader, CDP Fetch on apex.test.
   NOT Fariss's Infinix: no device FPS/load claim is made from this.
   Usage: node tests/anatomy-p1-cycle5-phone.test.mjs [--flow|--buttons]
   Default: flow only (fast). --buttons also presses all 113 and
   writes outbox/p1-buttons-113-registry.json. */

const failures=[]; const check=(c,m)=>{if(!c)failures.push(m); console.log((c?'PASS ':'FAIL ')+m); return !!c;};
const browser=await launchBrowser(); const ev=browser.evaluate;
async function waitFor(label,expr,timeout=90000){const t0=Date.now();while(Date.now()-t0<timeout){const v=await ev(expr).catch(()=>false);if(v)return v;await sleep(200);}throw new Error('timeout '+label+' '+browser.events.errors.slice(0,3).join(' | '));}
try{
  await browser.setViewport(390,844); await browser.navigate('http://apex.test/index.html');
  await waitFor('boot',`document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
  for(let i=0;i<6;i++){const acted=await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`);if(!acted)break;await sleep(500);}
  /* fake PDF reader with real text layer */
  await ev(`(()=>{const v=document.getElementById('view');v.innerHTML='';
    const pdf=document.createElement('div');pdf.className='pdf-viewer';pdf.style.cssText='position:relative;height:700px;background:#fff;color:#111';
    pdf.innerHTML='<div class="pdf-page"><div class="textLayer"><span>The femur is the longest bone. The head of femur articulates with the acetabulum on the right side.</span></div></div>';
    v.append(pdf);
    return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='apex-anatomy-overlay.js';sc.onload=res;sc.onerror=rej;document.head.append(sc);});})()`);
  await waitFor('overlay',`!!window.ApexAnatomyOverlay`);
  await sleep(1500);
  /* 1) highlight alone never summons: select text, pointerup on it */
  await ev(`(()=>{const span=document.querySelector('.textLayer span');const range=document.createRange();
    range.setStart(span.firstChild,4);range.setEnd(span.firstChild,9);
    const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
    const r=span.getBoundingClientRect();
    for(const type of ['pointerdown','pointerup']) span.dispatchEvent(new PointerEvent(type,{bubbles:true,clientX:r.left+30,clientY:r.top+8,pointerId:1,isPrimary:true}));
    return sel.toString();})()`);
  await sleep(1200);
  let st=await ev(`window.ApexAnatomyOverlay.state()`);
  check(!st.open,'PDF highlight alone does not summon (open='+st.open+')');
  await ev(`getSelection().removeAllRanges()`);
  /* 2) explicit summon, no side anywhere -> options, no guess */
  await ev(`window.ApexAnatomyOverlay.open({query:'femur',context:'The femur is the longest bone.',explicit:true,root:document.querySelector('.pdf-viewer')})`);
  await waitFor('options',`document.querySelectorAll('[data-axo-option]').length===2`);
  st=await ev(`window.ApexAnatomyOverlay.state()`);
  console.log('options',st.ambiguousOptions);
  check(st.ambiguousOptions&&st.ambiguousOptions.length===2,'ambiguous femur shows 2 explicit options');
  await ev(`[...document.querySelectorAll('[data-axo-option]')].find(b=>/يمين|Right/.test(b.textContent)).click()`);
  await waitFor('summoned right femur',`window.ApexAnatomyOverlay.state().ens.length>=1`,120000);
  st=await ev(`window.ApexAnatomyOverlay.state()`);
  console.log('after option',st.ens,st.side);
  check(st.ens.some(e=>/femur/i.test(e)),'option choice summons femur');
  await ev(`window.ApexAnatomyOverlay.close()`);
  await sleep(600);
  /* 3) PPT: context side is an unreliable hint -> options (hint first),
     explicit choice then summons the exact part (parallel merge) */
  await ev(`(()=>{const v=document.getElementById('view');v.innerHTML='';
    const ppt=document.createElement('div');ppt.className='ppt-viewer';ppt.style.cssText='position:relative;height:700px;background:#fff;color:#111';
    ppt.innerHTML='<div class="ppt-slide"><span>Right hip joint: the head of femur sits in the acetabulum.</span></div>';
    v.append(ppt);})()`);
  await sleep(800);
  await ev(`window.ApexAnatomyOverlay.open({query:'head of femur',context:'Right hip joint: the head of femur sits in the acetabulum.',explicit:true,root:document.querySelector('.ppt-viewer')})`);
  await waitFor('ppt options',`document.querySelectorAll('[data-axo-option]').length===2`);
  st=await ev(`window.ApexAnatomyOverlay.state()`);
  console.log('ppt options',st.ambiguousOptions);
  check(st.ambiguousOptions&&/يمين|Right/.test(st.ambiguousOptions[0])&&/حسب السياق/.test(st.ambiguousOptions[0]),'PPT context side = labelled hint first, not a guess');
  await ev(`document.querySelectorAll('[data-axo-option]')[0].click()`);
  await waitFor('ppt summoned',`window.ApexAnatomyOverlay.state().ens.length>=1`,120000);
  st=await ev(`window.ApexAnatomyOverlay.state()`);
  console.log('ppt',st.ens,st.side,st.explainPart,st.ambiguousOptions);
  check(st.ens.some(e=>/femur/i.test(e)),'PPT explicit option summons femur');
  check(st.explainPart==='Head','PPT exact part = Head (got '+st.explainPart+')');
  await ev(`window.ApexAnatomyOverlay.close()`);
  console.log('console errors',browser.events.errors.length,browser.events.errors.slice(0,3));
  check(browser.events.errors.length===0,'no console errors');
}catch(e){failures.push(String(e&&e.message||e));console.log('ERROR',e);}
await browser.close();
console.log(failures.length?('FAIL summon-context-p1: '+failures.join(' | ')):'PASS summon-context-p1');
process.exit(failures.length?1:0);
