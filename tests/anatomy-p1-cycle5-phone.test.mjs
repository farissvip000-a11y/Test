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
const failures = []; const check = (c, m) => { if (!c) failures.push(m); return !!c; };
const DO_BUTTONS = process.argv.includes('--buttons') || process.argv.includes('--buttons-only');
const BUTTONS_ONLY = process.argv.includes('--buttons-only');
const browser = await launchBrowser(); const ev = browser.evaluate;
const T = {}; const now = () => Date.now();
async function waitFor(label, expr, timeout = 90000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { const v = await ev(expr).catch(() => false); if (v) return v; await sleep(200); } throw new Error('timeout ' + label + ' ' + browser.events.errors.slice(0, 3).join(' | ')); }
const rectOf = (sel) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)};})()`);
try {
  const tBoot = now();
  await browser.setViewport(390, 844); await browser.navigate('http://apex.test/index.html');
  await waitFor('boot', `document.querySelectorAll('#bottomnav button').length>=5&&document.getElementById('view')?.children.length>0`);
  T.bootMs = now() - tBoot;
  for (let i = 0; i < 6; i++) { const acted = await ev(`(()=>{const m=document.querySelector('.modal-back');if(!m)return false;const btns=[...m.querySelectorAll('button')];const b=btns.find(x=>/تخطي|إغلاق|ابدأ|التالي|Skip|Close|Start|Next/.test(x.textContent))||btns[btns.length-1];if(b){b.click();return true;}return false;})()`); if (!acted) break; await sleep(500); }
  const tAn = now();
  await ev(`(async()=>{[...document.querySelectorAll('#bottomnav button')].pop().click();await new Promise(r=>setTimeout(r,500));[...document.querySelectorAll('.more-row')].find(e=>/تشريح/.test(e.textContent))?.click();})()`);
  await waitFor('anatomy', `!!(document.querySelector('canvas.gl')&&document.querySelector('.an-top input[type=search]')&&window.__anatomy?.parts?.length>50)`);
  T.anatomyOpenMs = now() - tAn;
  await sleep(3500); /* late modules file into drawers at 400/1200/3000ms */

  if (!BUTTONS_ONLY) {
  /* ---- search: real keyboard typing, 3 muscles, timing + duplicates ---- */
  const searches = [];
  for (const q of ['pectoralis major', 'biceps brachii', 'deltoid']) {
    await ev(`(()=>{const i=document.querySelector('.an-top input[type=search]');i.focus();i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    const t0 = now();
    await browser.S('Input.insertText', { text: q });
    let rows = 0;
    while (now() - t0 < 15000) {
      rows = await ev(`(()=>{const b=document.getElementById('an-identity-suggest');return b&&!b.hidden?b.querySelectorAll('.an-suggest-row').length:0;})()`).catch(() => 0);
      if (rows > 0) break; await sleep(100);
    }
    const ms = now() - t0;
    const detail = await ev(`(()=>{const b=document.getElementById('an-identity-suggest');const rs=b?[...b.querySelectorAll('.an-suggest-row')]:[];
      return {rows:rs.length,texts:rs.map(r=>r.textContent.replace(/\\s+/g,' ').trim()),
      ids:rs.map(r=>r.dataset.entityId+'|'+(r.dataset.kind||'')+'|'+(r.dataset.side||'')),
      rect:(()=>{if(!b)return null;const r=b.getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)};})()};})()`);
    const dupTexts = detail.texts.filter((t, i) => detail.texts.indexOf(t) !== i);
    searches.push({ q, ms, rows: detail.rows, dupTexts, first: detail.texts[0] || null, rect: detail.rect });
    console.log('search', JSON.stringify(searches[searches.length - 1]));
    check(detail.rows > 0, 'suggestions for ' + q);
    check(dupTexts.length === 0, 'no duplicate suggestion labels for ' + q + ': ' + dupTexts.join(' / '));
    await ev(`document.querySelector('.an-top input[type=search]')?.blur()`);
    await sleep(400);
  }
  T.searchMs = searches.map((s) => s.ms);

  /* ---- drawer geometry: clipped below screen? ---- */
  const drawers = {};
  for (const id of ['systems', 'layers', 'tools']) {
    const t0 = now();
    await ev(`document.querySelector('[data-tray="${id}"]')?.click()`);
    await sleep(600);
    const g = await ev(`(()=>{const d=document.querySelector('[data-drawer="${id}"]');const tray=document.querySelector('.an-tray');const nav=document.getElementById('bottomnav');
      const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height)};};
      return {drawer:R(d),tray:R(tray),nav:R(nav),vh:innerHeight,buttons:d?d.querySelectorAll('button').length:0,
      scrollH:d?d.scrollHeight:0,clientH:d?d.clientHeight:0,overflowY:d?getComputedStyle(d).overflowY:null,
      rootH:Math.round(document.querySelector('.an-root')?.getBoundingClientRect().height||0)};})()`);
    g.openMs = now() - t0; drawers[id] = g;
    console.log('drawer', id, JSON.stringify(g));
    check(g.drawer && g.drawer.b <= g.vh, id + ' drawer inside viewport bottom=' + (g.drawer && g.drawer.b) + ' vh=' + g.vh);
    check(g.tray && g.tray.b <= g.vh, id + ' tray inside viewport');
  }
  T.drawerOpenMs = Object.values(drawers).map((d) => d.openMs);

  /* ---- tap subparts: biceps head, deltoid part, pectoralis head ---- */
  await ev(`document.querySelector('[data-tray="systems"]')?.click()`); await sleep(400);
  await ev(`(()=>{const b=[...document.querySelectorAll('[data-drawer="systems"] button')].find(x=>/العضلات|Muscles/.test(x.textContent));b?.click();})()`);
  await waitFor('muscles system', `window.__anatomy?.curSys==='muscles'&&window.__anatomy.parts.some(p=>/biceps brachii/i.test(p.en||''))`, 60000);
  await sleep(1500);
  const taps = [];
  for (const en of ['Long head of biceps brachii', 'Acromial part of deltoid muscle', 'Clavicular head of pectoralis major muscle']) {
    const t0 = now();
    const sel = await ev(`(()=>{const A=window.__anatomy;const p=A.parts.find(x=>x.en===${JSON.stringify(en)}&&x.side==='left')||A.parts.find(x=>x.en===${JSON.stringify(en)});
      if(!p)return null;A.choose(p.i,true);return {i:p.i,en:p.en,side:p.side};})()`);
    await sleep(900);
    const card = await ev(`(()=>{const c=document.querySelector('.an-card');const lab=document.querySelector('.an-lab');
      const mv=c?[...c.querySelectorAll('button')].filter(b=>/الحركة المتناسقة|Coordinated Movement/.test(b.textContent)):[]; 
      const R=e=>{if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)};};
      return {card:R(c),cardText:c?c.textContent.replace(/\\s+/g,' ').trim().slice(0,160):null,
      label:lab&&!lab.hidden?lab.textContent.trim():null,labelRect:R(lab),
      moveButtons:mv.map(b=>({text:b.textContent.replace(/\\s+/g,' ').trim(),rect:R(b)})),
      nav:R(document.getElementById('bottomnav')),tray:R(document.querySelector('.an-tray')),vh:innerHeight};})()`);
    taps.push({ en, sel, ms: now() - t0, ...card });
    console.log('tap', JSON.stringify(taps[taps.length - 1]));
    check(!!sel, 'part found ' + en);
    check(card.moveButtons.length >= 1, 'movement button on card for ' + en);
    check(card.label && /[؀-ۿ]/.test(card.label) && /[A-Za-z]/.test(card.label), 'bilingual label for ' + en + ': ' + card.label);
    check(card.card && card.card.b <= card.vh, 'card inside viewport for ' + en);
    /* close card -> label must go too */
    await ev(`(()=>{const c=document.querySelector('.an-card');const b=c&&[...c.querySelectorAll('button')].find(x=>/إغلاق البطاقة|Close card/.test(x.textContent));b?.click();})()`);
    await sleep(600);
    const after = await ev(`(()=>{const lab=document.querySelector('.an-lab');return {labelVisible:!!(lab&&!lab.hidden),sel:window.__anatomy?.sel};})()`);
    console.log('after close', en, JSON.stringify(after));
    check(!after.labelVisible, 'label gone after card close for ' + en);
  }
  T.tapCardMs = taps.map((t) => t.ms);

  /* ---- movement flow timing: biceps -> ask movement -> curl ---- */
  const tMv = now();
  await ev(`(()=>{const A=window.__anatomy;const p=A.parts.find(x=>x.en==='Long head of biceps brachii'&&x.side==='left');A.choose(p.i,true);})()`);
  await sleep(700);
  await ev(`(()=>{const c=document.querySelector('.an-card');const b=[...c.querySelectorAll('button')].find(x=>/الحركة المتناسقة/.test(x.textContent));b?.click();})()`);
  await waitFor('ask movement', `!!document.querySelector('[data-movement-id="curl"]')`, 30000);
  T.movementAskMs = now() - tMv;
  const ask = await ev(`(()=>{const s=document.querySelector('.hbd-choose');return {text:s?s.textContent.replace(/\\s+/g,' ').trim().slice(0,300):null,
    moves:[...document.querySelectorAll('[data-movement-id]')].map(b=>b.dataset.movementId)};})()`);
  console.log('ask', JSON.stringify(ask));
  check(ask.moves.includes('curl') && ask.moves.includes('palm-up'), 'biceps movements offered: ' + ask.moves.join(','));
  const tPlay = now();
  await ev(`document.querySelector('[data-movement-id="curl"]')?.click()`);
  await waitFor('curl played', `document.getElementById('apex-hbd-panel')?.dataset.hbdPlayedMovementId==='curl'`, 150000);
  T.movementPlayMs = now() - tPlay;
  const played = await ev(`(()=>{const p=document.getElementById('apex-hbd-panel');
    return {played:p?.dataset.hbdPlayedMovementId,stage:p?.dataset.hbdPlayStage,
    arStatus:p?.querySelector('[data-hbd-ar-status]')?.textContent?.trim()||null};})()`);
  console.log('played', JSON.stringify(played));
  check(!!played.arStatus && /[؀-ۿ]/.test(played.arStatus), 'Arabic movement status in panel: ' + played.arStatus);
  /* repeated presses + multiple selections: never freeze, never race */
  await ev(`(()=>{const p=document.getElementById('apex-hbd-panel');const b=p&&[...p.querySelectorAll('button')].find(x=>x.textContent.trim()==='عضلة وحركاتها');b?.click();b?.click();b?.click();})()`);
  await sleep(1200);
  const sheets = await ev(`document.querySelectorAll('.hbd-choose').length`);
  check(sheets === 1, 'triple press on عضلة وحركاتها opens exactly one sheet, got ' + sheets);
  await ev(`(()=>{const i=document.querySelector('.hbd-choose input[type=search]');if(i){i.value='deltoid';i.dispatchEvent(new Event('input',{bubbles:true}));}})()`);
  await sleep(600);
  await ev(`document.querySelector('[data-hbd-muscle="Front deltoid"]')?.click()`);
  await waitFor('deltoid ask', `!!document.querySelector('[data-movement-id]')`, 20000);
  const dMoves = await ev(`[...document.querySelectorAll('[data-movement-id]')].map(b=>b.dataset.movementId)`);
  console.log('front deltoid moves', JSON.stringify(dMoves));
  check(dMoves.length >= 2, 'front deltoid movements offered');
  /* triple-tap the same movement: one play chain, progress or played, UI responsive */
  const tRep = now();
  await ev(`(()=>{const b=document.querySelector('[data-movement-id]');b?.click();b?.click();b?.click();})()`);
  await sleep(1500);
  const rep = await ev(`(()=>({status:document.querySelector('[data-hbd-play-status]')?.textContent||null,
    cancel:!![...document.querySelectorAll('button')].find(b=>b.textContent.includes('إلغاء التشغيل')),
    played:document.getElementById('apex-hbd-panel')?.dataset.hbdPlayedMovementId||null,
    responsive:!!document.querySelector('.hbd-head')}))()`);
  console.log('repeated movement press', JSON.stringify(rep), now() - tRep + 'ms');
  check(rep.responsive && (rep.status || rep.played), 'repeated press: progress shown or played, UI responsive');
  if (rep.cancel) {
    await ev(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('إلغاء التشغيل'))?.click()`);
    await sleep(500);
    const cancelled = await ev(`document.querySelector('.hbd-choose')?.textContent.includes('اتلغى التشغيل')`);
    check(!!cancelled, 'cancel stops the play chain with honest Arabic message');
  }
  await ev(`(()=>{const p=document.getElementById('apex-hbd-panel');const b=p&&[...p.querySelectorAll('button')].find(x=>x.textContent.trim()==='إغلاق');b?.click();})()`);
  await sleep(500);
  /* entry button after close must work again (stale-open freeze) */
  await ev(`document.querySelector('.hbd-entry')?.click()`);
  await sleep(800);
  const reopened = await ev(`!!document.getElementById('apex-hbd-panel')`);
  check(reopened, 'coordinated-movement entry reopens after close');
  await ev(`(()=>{const p=document.getElementById('apex-hbd-panel');const b=p&&[...p.querySelectorAll('button')].find(x=>x.textContent.trim()==='إغلاق');b?.click();})()`);
  await sleep(500);

  console.log('timings', JSON.stringify(T));
  } /* end flow */

  if (DO_BUTTONS) {
    /* ---- actual DOM presses: all 113 drawer buttons, full registry ---- */
    await ev(`(()=>{const b=[...document.querySelectorAll('[data-tray="systems"]')][0];})()`);
    /* back to skeleton for the canonical 113 state */
    await ev(`document.querySelector('[data-tray="systems"]')?.click()`); await sleep(500);
    await ev(`(()=>{const b=[...document.querySelectorAll('[data-drawer="systems"] button')].find(x=>/الهيكل العظمي|Skeleton/.test(x.textContent));b?.click();})()`);
    await waitFor('skeleton', `window.__anatomy?.curSys==='skeleton'`, 60000);
    await sleep(4000);
    await ev(`(()=>{ /* stub downloads + file picker: press is real, side effect recorded */
      window.__p1Side=[];const oc=HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click=function(){if(this.download){window.__p1Side.push('download:'+this.download);return;}return oc.call(this);};
      const oi=HTMLInputElement.prototype.click;
      HTMLInputElement.prototype.click=function(){if(this.type==='file'){window.__p1Side.push('file-picker');return;}return oi.call(this);};
    })()`);
    const inventory = await ev(`(()=>{const out=[];document.querySelectorAll('.an-drawer').forEach(d=>{
      [...d.querySelectorAll('button')].forEach((b,i)=>out.push({drawer:d.dataset.drawer,index:i,
        text:b.textContent.replace(/\\s+/g,' ').trim(),aria:b.getAttribute('aria-label')||'',
        disabled:!!b.disabled,hidden:!!b.closest('[hidden]')||getComputedStyle(b).display==='none'||!!b.closest('details:not([open])'),
        unverified:!!b.closest('[data-tools-group="unverified"]')||b.hasAttribute('data-unverified-hidden')}));});return out;})()`);
    console.log('inventory', inventory.length, JSON.stringify(inventory.reduce((a, x) => (a[x.drawer] = (a[x.drawer] || 0) + 1, a), {})));
    check(inventory.length === 113, '113 drawer buttons, got ' + inventory.length);
    const registry = [];
    const restore = async () => {
      await ev(`(()=>{const p=document.getElementById('apex-hbd-panel');if(p){const b=[...p.querySelectorAll('button')].find(x=>x.textContent.trim()==='إغلاق');b?.click();}
        document.querySelectorAll('.modal-back button').forEach(b=>{if(/إغلاق|تخطي|Close/.test(b.textContent))b.click();});
        const fx=document.querySelector('.an-focus-exit');if(fx&&!fx.hidden)fx.click();
        const c=document.querySelector('.an-card');if(c&&!c.hidden){const b=[...c.querySelectorAll('button')].find(x=>/إغلاق البطاقة|إنهاء|Close card|End/.test(x.textContent));b?.click();}})()`);
      await sleep(250);
    };
    /* layers + tools first (state-light), systems last (rebuilds) */
    const order = [...inventory.filter((x) => x.drawer === 'layers'),
      ...inventory.filter((x) => x.drawer === 'tools'),
      ...inventory.filter((x) => x.drawer === 'systems')];
    for (const item of order) {
      const t0 = now(); const errBefore = browser.events.errors.length;
      if (item.drawer === 'systems' && item.index >= 14) {
        const cur = await ev(`window.__anatomy?.curSys`);
        if (cur !== 'skeleton') {
          await ev(`(()=>{const d=document.querySelector('[data-drawer="systems"]');
            if(!d||d.hidden)document.querySelector('[data-tray="systems"]')?.click();})()`);
          await sleep(400);
          await ev(`(()=>{const b=[...document.querySelectorAll('[data-drawer="systems"] button')].find(x=>/الهيكل العظمي|Skeleton/.test(x.textContent));b?.click();})()`);
          await waitFor('back to skeleton', `window.__anatomy?.curSys==='skeleton'`, 60000);
          await sleep(2500);
        }
      }
      await restore();
      await ev(`(()=>{const d=document.querySelector('[data-drawer="${item.drawer}"]');
        if(!d||d.hidden)document.querySelector('[data-tray="${item.drawer}"]')?.click();})()`); await sleep(350);
      const pressed = await ev(`(()=>{const d=document.querySelector('[data-drawer="${item.drawer}"]');if(!d)return {found:false};
        const btns=[...d.querySelectorAll('button')];
        let b=btns[${item.index}];
        if(!b||b.textContent.replace(/\\s+/g,' ').trim()!==${JSON.stringify(item.text)})
          b=btns.find(x=>x.textContent.replace(/\\s+/g,' ').trim()===${JSON.stringify(item.text)});
        if(!b)return {found:false,count:btns.length};
        const before=document.body.innerHTML.length+'|'+(window.__anatomy?.curSys||'')+'|'+(window.__anatomy?.sel??'')+'|'+JSON.stringify(window.__anatomy?.cam||{});
        b.scrollIntoView({block:'center'});b.click();
        return {found:true,disabled:!!b.disabled,before,side:(window.__p1Side||[]).splice(0)};})()`);
      await sleep(450);
      const after = await ev(`(()=>({state:document.body.innerHTML.length+'|'+(window.__anatomy?.curSys||'')+'|'+(window.__anatomy?.sel??'')+'|'+JSON.stringify(window.__anatomy?.cam||{}),
        side:(window.__p1Side||[]).splice(0),
        toast:document.querySelector('.toast')?.textContent?.trim()||null,
        panel:!!document.getElementById('apex-hbd-panel'),
        card:(()=>{const c=document.querySelector('.an-card');return !!(c&&!c.hidden);})()}))()`);
      const errs = browser.events.errors.slice(errBefore);
      const rec = { ...item, pressed: !!pressed.found, ms: now() - t0,
        changed: pressed.found && pressed.before !== after.state,
        sideEffects: [...(pressed.side || []), ...after.side],
        toast: after.toast, panelOpened: after.panel, cardOpened: after.card,
        errors: errs.slice(0, 2) };
      rec.result = !rec.pressed ? 'not-found-after-state-change'
        : item.disabled ? 'disabled-in-state'
        : errs.length ? 'pressed-with-console-error'
        : (rec.changed || rec.sideEffects.length || rec.toast || rec.panelOpened || rec.cardOpened) ? 'pressed-effect-observed'
        : 'pressed-no-visible-effect';
      registry.push(rec);
      console.log('btn', registry.length + '/' + order.length, item.drawer, item.text.slice(0, 40), rec.result, rec.ms + 'ms');
    }
    await restore();
    const summary = registry.reduce((a, r) => (a[r.result] = (a[r.result] || 0) + 1, a), {});
    console.log('buttons summary', JSON.stringify(summary));
    writeFileSync(new URL('../outbox/p1-buttons-113-registry.json', import.meta.url),
      JSON.stringify({ build: JSON.parse(readFileSync(new URL('../build.json', import.meta.url), 'utf8')),
        date: new Date().toISOString(), viewport: '390x844 headless Chromium SwiftShader (not a device)',
        timingsMs: T, summary, registry }, null, 1));
    check(registry.length === 113, 'registry complete 113');
    check(!summary['pressed-with-console-error'], 'no button press console errors: ' + JSON.stringify(registry.filter((r) => r.errors.length).map((r) => r.text)));
  }
  console.log('console errors total', browser.events.errors.length, browser.events.errors.slice(0, 5));
} catch (e) { failures.push(String(e && e.message || e)); }
await browser.close();
console.log(failures.length ? 'FAIL ' + JSON.stringify(failures, null, 1) : 'PASS p1-cycle5-phone');
process.exit(failures.length ? 1 : 0);
