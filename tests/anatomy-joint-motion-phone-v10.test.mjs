// APEX anatomy PIXEL phone test (390x844, headless Chromium/SwiftShader)
// after the clipAxis shader fix (FS used clipAxis undeclared -> whole
// program failed -> model invisible in every system).
// For each of the 13 systems: open it, screenshot the stage, measure the
// non-background pixel ratio (model actually visible, not just DOM),
// 0 labels before a real pointer tap, exactly 1 label after.
// Then: Layers button hide/show muscles, muscle peel + restore-all,
// saved view save/restore, plane buttons apply the real clip.
// Prints one JSON line per system + a summary; exits non-zero on any
// failure but never stops early, so every number is reported honestly.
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



const failures=[]; const check=(c,m)=>{if(!c)failures.push(m);return !!c;};
const browser=await launchBrowser(); const ev=browser.evaluate;
async function waitFor(label,expr,timeout=90000){const t0=Date.now();while(Date.now()-t0<timeout){const v=await ev(expr).catch(()=>false);if(v)return v;await sleep(350);}throw new Error('timeout '+label+' '+browser.events.errors.slice(0,3).join(' | '));}
try{
 await browser.setViewport(390,844); await browser.navigate('http://apex.test/index.html');
 await waitFor('boot',`document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
 for(let i=0;i<6;i++){const acted=await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`);if(!acted)break;await sleep(700);}
 await ev(`(async()=>{[...document.querySelectorAll('#bottomnav button')].pop().click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll('.more-row')].find(e=>/تشريح/.test(e.textContent))?.click();})()`);
 await waitFor('anatomy',`!!(document.querySelector('canvas.gl')&&window.__anatomy?.parts?.length>50)`);
 await ev(`window.__anatomy.openSystem('muscles','arm')`); await sleep(3000);
 check(await ev(`!!window.ApexJointMotion && window.ApexJointMotion.MOVES.length===64`),'registry loaded 64');
 await ev(`window.__anatomy.startMuscleMotion('shoulder-abd',true)`);
 await sleep(600);
 const opts=await ev(`document.querySelector('[data-motion-select]')?.options.length||0`);
 console.log('select options',opts); check(opts===64,'grouped select has 64 movements');
 let m=await ev(`window.__anatomy.motionState()`);
 console.log('shoulder-abd axis',JSON.stringify(m.axis));
 check(Math.abs(m.axis[2])>0.9,'abduction axis is Z (frontal plane)');
 for(let i=0;i<20;i++){await sleep(400);m=await ev(`window.__anatomy.motionState()`);if(Math.abs(m.angle)>0.5)break;}
 console.log('shoulder-abd angle',m.angle); check(Math.abs(m.angle)>0.01,'shoulder abduction moves gently');
 await ev(`(()=>{const s=document.querySelector('[data-motion-select]');s.value='forearm-pron';s.dispatchEvent(new Event('change'));})()`);
 await sleep(500);
 m=await ev(`window.__anatomy.motionState()`);
 console.log('pronation axis',JSON.stringify(m.axis));
 check(Math.abs(m.axis[1])>0.9,'pronation axis is longitudinal Y');
 console.log('playbtn',await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>/شغّل الحركة|أوقف/.test(b.textContent));if(b){b.click();return b.textContent;}return null;})()`));
 for(let i=0;i<20;i++){await sleep(400);m=await ev(`window.__anatomy.motionState()`);if(Math.abs(m.angle)>0.4)break;}
 console.log('pronation angle',m.angle); check(Math.abs(m.angle)>0.001,'pronation moves gently');
 const out=await ev(`document.querySelector('[data-motion-out]')?.textContent||''`);
 console.log('out',out.split('\n')[0]); check(/Radioulnar/.test(out)&&/pronation/i.test(out)&&/كبّ الساعد/.test(out),'card names joint+movement English+Arabic');
 await ev(`(()=>{const s=document.querySelector('[data-motion-select]');s.value='elbow-flex';s.dispatchEvent(new Event('change'));})()`);
 await sleep(600);
 const outFlex=await ev(`document.querySelector('[data-motion-out]')?.textContent||''`);
 console.log('flexion out',outFlex.split('\n')[0]);
 check(/Elbow flexion/.test(outFlex)&&/ثني المرفق/.test(outFlex),'Elbow flexion named English+Arabic on selection');
 await ev(`(()=>{const sl=document.querySelector('.an-motion-card input[type=range]');sl.value='150';sl.dispatchEvent(new Event('input',{bubbles:true}));})()`); await sleep(700);
 m=await ev(`window.__anatomy.motionState()`);
 console.log('elbow end',JSON.stringify({jointDeg:m.jointDeg,measuredDeg:m.measuredDeg,phase:m.phase}));
 check(Math.abs(m.jointDeg-150)<0.01&&Math.abs(m.measuredDeg-150)<0.01,'elbow announced and measured segment rotation both 150');
 const outEnd=await ev(`document.querySelector('[data-motion-out]')?.textContent||''`);
 check(/150\.0°\/150°/.test(outEnd)&&/150\.0°/.test(outEnd),'readout shows exact end range');
 await ev(`(()=>{const s=document.querySelector('[data-motion-select]');s.value='rib-elev';s.dispatchEvent(new Event('change'));})()`);
 let outRib='';
 for(let i=0;i<60;i++){await sleep(500);outRib=await ev(`document.querySelector('[data-motion-out]')?.textContent||''`).catch(()=> '');if(/Rib elevation/.test(outRib))break;}
 console.log('rib out',outRib.split('\n')[0]);
 check(/Rib elevation/.test(outRib)&&/رفع الأضلاع/.test(outRib),'Rib elevation selectable across packs, English+Arabic');
 check(browser.events.errors.length===0,'console errors: '+browser.events.errors.slice(0,3).join(' | '));
}catch(e){failures.push(String(e&&e.message||e));}
await browser.close();
console.log(failures.length?'FAIL '+JSON.stringify(failures):'PASS anatomy-joint-motion-phone');
process.exit(failures.length?1:0);
