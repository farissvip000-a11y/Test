// buttons-v5304.test.mjs — actual-click audit of every player toolbar
// (PDF/PPT/video/audio/image/TXT/DOCX + lecture audio) at 390x844 and
// 1280x800 landscape: max 2 rows + More, no duplicates, customize saved
// per player, landscape content fills the screen. Headless Chromium.
import { readFileSync } from 'node:fs';
import { sleep, root } from './cdp-harness.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { extname, normalize } from 'node:path';
import { join } from 'node:path';

const label = process.env.AUDIT_LABEL || 'before';
function loadJSZip() {
  const code = readFileSync(join(root, 'apex-vendor.js'), 'utf8');
  const mod = { exports: {} };
  new Function('module', 'exports', 'window', 'self', code)(mod, mod.exports, {}, {});
  return mod.exports;
}
const JSZip = loadJSZip();
const HDR = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
async function pptxB64() {
  const zip = new JSZip();
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const rels = (l) => HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + l.map(([i,t,g]) => `<Relationship Id="${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${t}" Target="${g}"/>`).join('') + '</Relationships>';
  zip.file('[Content_Types].xml', HDR + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>' + [1,2].map(i=>`<Override PartName="/ppt/slides/slide${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('') + '</Types>');
  zip.file('_rels/.rels', rels([['rId1','officeDocument','ppt/presentation.xml']]));
  zip.file('ppt/presentation.xml', HDR + `<p:presentation ${NS}><p:sldSz cx="12192000" cy="6858000"/><p:sldIdLst><p:sldId id="256" r:id="rId1"/><p:sldId id="257" r:id="rId2"/></p:sldIdLst></p:presentation>`);
  zip.file('ppt/_rels/presentation.xml.rels', rels([['rId1','slide','slides/slide1.xml'],['rId2','slide','slides/slide2.xml']]));
  for (const i of [1,2]) {
    zip.file(`ppt/slides/slide${i}.xml`, HDR + `<p:sld ${NS}><p:cSld><p:spTree><p:sp><p:nvSpPr><p:cNvPr id="2" name="T"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="457200"/><a:ext cx="11277600" cy="914400"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="2800"/><a:t>Slide ${i} Femur anatomy text for search</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`);
    zip.file(`ppt/slides/_rels/slide${i}.xml.rels`, rels([]));
  }
  return zip.generateAsync({ type: 'base64' });
}
async function docxB64() {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', HDR + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', HDR + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + Array.from({length:30},(_,i)=>`<w:p><w:r><w:t>Paragraph ${i+1} about the femur and hip joint muscles.</w:t></w:r></w:p>`).join('') + '</w:body></w:document>');
  return zip.generateAsync({ type: 'base64' });
}
function pdfB64() {
  const objs = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[2] = '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>';
  const page = (txt) => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 5 0 R /Resources << /Font << /F1 6 0 R >> >> >>`;
  objs[3] = page(); objs[4] = page();
  const stream = 'BT /F1 24 Tf 72 760 Td (Femur anatomy page text) Tj ET';
  objs[5] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  objs[6] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  let out = '%PDF-1.4\n'; const off = [0];
  for (let i = 1; i <= 6; i++) { off[i] = out.length; out += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 7\n0000000000 65535 f \n` + [1,2,3,4,5,6].map(i => String(off[i]).padStart(10,'0') + ' 00000 n ').join('\n') + `\ntrailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, 'latin1').toString('base64');
}
function wavB64() {
  const rate = 8000, n = rate * 3, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF',0); buf.writeUInt32LE(36+n*2,4); buf.write('WAVEfmt ',8);
  buf.writeUInt32LE(16,16); buf.writeUInt16LE(1,20); buf.writeUInt16LE(1,22);
  buf.writeUInt32LE(rate,24); buf.writeUInt32LE(rate*2,28); buf.writeUInt16LE(2,32); buf.writeUInt16LE(16,34);
  buf.write('data',36); buf.writeUInt32LE(n*2,40);
  for (let i=0;i<n;i++) buf.writeInt16LE(Math.round(Math.sin(i/20)*9000),44+i*2);
  return buf.toString('base64');
}
const pptTest = readFileSync(join(root,'tests/ppt-studio-v5298.test.mjs'),'utf8');
const WEBM = (pptTest.match(/WEBM_B64 = '([^']+)'/)||[])[1];
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';


const MIME = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.wav':'audio/wav','.wasm':'application/wasm' };
async function launchBrowser() {
  const profile = `/tmp/apex-audit-${process.pid}-${Date.now()}`; mkdirSync(profile,{recursive:true});
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', ['--headless=new','--no-sandbox',`--user-data-dir=${profile}`,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required','--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights','--allow-insecure-localhost','--remote-debugging-pipe','--window-size=460,920','about:blank'], {stdio:['ignore','ignore','ignore','pipe','pipe']});
  chrome.stdio[3].on('error',()=>{}); chrome.stdio[4].on('error',()=>{}); chrome.on('error',()=>{});
  let id=0, buf='', SID=null; const pending=new Map(); const errors=[];
  const send=(method,params={},sessionId)=>new Promise(res=>{const i=++id;pending.set(i,res);const m={id:i,method,params};if(sessionId)m.sessionId=sessionId;chrome.stdio[3].write(JSON.stringify(m)+'\0');});
  const S=(m,p)=>send(m,p,SID);
  chrome.stdio[4].on('data',d=>{ buf+=d.toString(); let i;
    while((i=buf.indexOf('\0'))>=0){ const raw=buf.slice(0,i); buf=buf.slice(i+1); if(!raw.trim())continue;
      let m; try{m=JSON.parse(raw);}catch{continue;}
      if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);continue;}
      if(m.method==='Runtime.exceptionThrown') errors.push('EXC: '+(m.params.exceptionDetails?.exception?.description||m.params.exceptionDetails?.text||''));
      if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') errors.push('CONSOLE: '+m.params.args.map(a=>a.value??a.description).join(' '));
      if(m.method==='Fetch.requestPaused'){ const {requestId,request}=m.params;
        try{ const pathname=decodeURIComponent(new URL(request.url).pathname);
          const file=join(root, normalize(pathname==='/'?'/index.html':pathname).replace(/^(\.\.[\/\\])+/,''));
          if(!existsSync(file)){ S('Fetch.fulfillRequest',{requestId,responseCode:404,body:''}); continue; }
          S('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:MIME[extname(file)]||'application/octet-stream'},{name:'Cache-Control',value:'no-store'}],body:readFileSync(file).toString('base64')});
        }catch{ S('Fetch.failRequest',{requestId,errorReason:'Failed'}); } }
    }});
  await sleep(700);
  const targets=await send('Target.getTargets');
  const page=targets.result.targetInfos.find(x=>x.type==='page');
  SID=(await send('Target.attachToTarget',{targetId:page.targetId,flatten:true})).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable');
  await S('Fetch.enable',{patterns:[{urlPattern:'http://apex.test/*'}]});
  const evaluate=async(expression)=>{ const r=await S('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.result?.exceptionDetails) throw new Error('evaluate failed: '+(r.result.exceptionDetails.exception?.description||r.result.exceptionDetails.text));
    return r.result?.result?.value; };
  return { S, evaluate, events:{errors},
    navigate:(url)=>S('Page.navigate',{url}),
    setViewport:(w,h=844)=>S('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<1024}),
    close:async()=>{try{chrome.kill('SIGKILL');}catch{}} };
}

const url = 'http://apex.test/'; const server = { close(){} };
const browser = await launchBrowser();
const ev = browser.evaluate;
async function waitFor(expr, timeout=30000) {
  const t0 = Date.now();
  while (Date.now()-t0 < timeout) { if (await ev(expr).catch(()=>false)) return true; await sleep(300); }
  return false;
}
const results = {};
try {
  await browser.setViewport(390, 844);
  await browser.navigate(url + '#/library');
  await waitFor(`!!document.querySelector('#view') && document.querySelector('#view').children.length>0`);
  await sleep(1500);
  await ev(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='إلغاء'); if(b)b.click(); })()`);
  const files = [
    ['pdf','audit.pdf','application/pdf', pdfB64()],
    ['pptx','audit.pptx','application/vnd.openxmlformats-officedocument.presentationml.presentation', await pptxB64()],
    ['docx','audit.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document', await docxB64()],
    ['txt','audit.txt','text/plain', Buffer.from('Femur anatomy notes. '.repeat(200)).toString('base64')],
    ['image','audit.png','image/png', PNG],
    ['video','audit.webm','video/webm', WEBM],
    ['audio','audit.wav','audio/wav', wavB64()],
  ];
  const ids = {};
  for (const [kind,name,type,b64] of files) {
    ids[kind] = await ev(`(async () => {
      const bin = atob(${JSON.stringify(b64)}); const bytes = new Uint8Array(bin.length);
      for (let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
      const f = new File([bytes], ${JSON.stringify(name)}, {type:${JSON.stringify(type)}});
      const repo = __r('js/services/repo.js');
      const rec = await repo.addDocumentFromFile(f, {});
      return rec.id + '|' + rec.kind;
    })()`).catch(e => 'ERR ' + e.message);
    console.log('seed', kind, ids[kind]);
  }
  // lecture audio player seed
  const lecId = await ev(`(async () => {
    const db = __r('js/database/db.js');
    const bin = atob(${JSON.stringify(wavB64())}); const bytes = new Uint8Array(bin.length);
    for (let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
    const blob = new Blob([bytes], {type:'audio/wav'});
    const brec = await db.put('blobs', {id: db.uid('blob'), blob, size: blob.size, type: blob.type}, {validate:false});
    const lec = await db.create('lectures', {name:'audit lecture', panes:[], layout:{mode:'split',dir:'row',active:null,sizes:{},dockOpen:true}, sync:{enabled:false,follow:true}}, 'lec');
    await db.create('recordings', {lectureId: lec.id, blobId: brec.id, name:'audit rec', duration:3, events:[], marks:[], transcript:null, created: Date.now()}, 'rec');
    return lec.id;
  })()`).catch(e => 'ERR ' + e.message);
  console.log('seed lecture', lecId);

  const roots = {
    pdf: '.pdf-viewer', pptx: '.ppt-viewer', video: '.vp-stage',
    docx: '.doc-split .card', txt: '.doc-split .card', image: '.doc-split .card', audio: '.doc-split .card',
  };
  async function openDoc(kind) {
    const id = String(ids[kind]).split('|')[0];
    await ev(`location.hash = '#/library/doc/${id}'`);
    await sleep(2400);
    // show tools if hidden
    await ev(`(() => { const v=document.querySelector('.pdf-viewer,.ppt-viewer'); if(v && v.classList.contains('tools-hidden')) document.querySelector('.pdf-tools-show')?.click(); const s=document.querySelector('.vp-stage'); if(s) s.classList.add('vp-show'); })()`);
    await sleep(400);
  }
  async function inventory(kind, vp) {
    return ev(`(() => {
      const rootEl = document.querySelector(${JSON.stringify(roots[kind])});
      if (!rootEl) return {missing:true, hash: location.hash, text: document.querySelector('#view')?.textContent.slice(0,200)};
      const btns = [...rootEl.querySelectorAll('button')].filter(b => b.offsetParent !== null || b.getClientRects().length);
      const vis = btns.filter(b => { const r=b.getBoundingClientRect(); const cs=getComputedStyle(b); return r.width>0 && r.height>0 && cs.visibility!=='hidden' && cs.display!=='none'; });
      const labels = vis.map(b => (b.dataset.btnId || '') + ':' + ((b.getAttribute('aria-label')||b.textContent||'').trim().replace(/\\s+/g,' ').slice(0,40)));
      const dup = labels.filter((x,i)=>labels.indexOf(x)!==i);
      // toolbar rows: distinct rounded tops of buttons inside bar/controls
      const bar = rootEl.querySelector('.pdf-bar,.vp-controls,.lp-ctl') || rootEl;
      const barBtns = [...bar.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(b).display!=='none';});
      const rowEls = bar.querySelectorAll('[data-player-row],[data-ppt-row]'); const tops = rowEls.length ? [...rowEls].map((r,i)=>i) : [...new Set(barBtns.map(b=>Math.round(b.getBoundingClientRect().top/10)*10))];
      const content = rootEl.querySelector('.pdf-scroll,.ppt-stage,.vp-video,.doc-body,img,video') || rootEl;
      const cr = content.getBoundingClientRect(); const rr = rootEl.getBoundingClientRect();
      return { buttons: vis.length, labels, dup, barRows: tops.length, barH: Math.round(bar.getBoundingClientRect().height),
        contentW: Math.round(cr.width), contentH: Math.round(cr.height), contentArea: Math.round(cr.width*cr.height),
        rootW: Math.round(rr.width), rootH: Math.round(rr.height), vw: innerWidth, vh: innerHeight,
        sidebarW: Math.round(document.getElementById('sidebar')?.getBoundingClientRect().width||0),
        hasMore: !!rootEl.querySelector('[data-btn-id="more"]') || [...rootEl.querySelectorAll('button')].some(b=>/المزيد|More/.test(b.textContent)),
        hasCustomize: !!rootEl.querySelector('[data-btn-id="customize"]') };
    })()`);
  }
  async function clickAll(kind) {
    // sequential actual clicks on visible buttons (re-query each time by label+occurrence)
    const inv = await inventory(kind);
    if (inv.missing) return { clicked: 0, noChange: [], errors: ['missing root'] };
    const seen = [];
    let clicked = 0; const noChange = []; const errs = [];
    for (let i = 0; i < inv.labels.length; i++) {
      const lbl = inv.labels[i];
      if (/تنزيل|Download|حفظ نسخة|تصدير|OCR|اشرح|Explain|ترجمة|Translate|حذف|Delete/.test(lbl)) { seen.push(lbl+' (skipped-external)'); continue; }
      const before = await ev(`(() => { const r=document.querySelector(${JSON.stringify(roots[kind])}); return (r?r.innerHTML.length:0)+'|'+location.hash+'|'+document.querySelectorAll('.modal-back,.aps-modal,.vp-pop.on,.ppt-more-menu:not([hidden]),details[open]').length+'|'+(document.querySelector('#toasts')?.textContent||''); })()`);
      const okClick = await ev(`(() => {
        const rootEl = document.querySelector(${JSON.stringify(roots[kind])}); if(!rootEl) return false;
        const vis = [...rootEl.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(b).display!=='none'&&getComputedStyle(b).visibility!=='hidden';});
        const want = ${JSON.stringify(lbl)};
        const b = vis.find(x => ((x.dataset.btnId||'')+':'+((x.getAttribute('aria-label')||x.textContent||'').trim().replace(/\\s+/g,' ').slice(0,40))) === want);
        if(!b) return false; b.scrollIntoView({block:'center'}); b.click(); return true;
      })()`).catch(e => { errs.push(lbl+': '+e.message); return false; });
      if (!okClick) { noChange.push(lbl+' (not-found-on-click)'); continue; }
      clicked++;
      await sleep(240);
      const after = await ev(`(() => { const r=document.querySelector(${JSON.stringify(roots[kind])}); return (r?r.innerHTML.length:0)+'|'+location.hash+'|'+document.querySelectorAll('.modal-back,.aps-modal,.vp-pop.on,.ppt-more-menu:not([hidden]),details[open]').length+'|'+(document.querySelector('#toasts')?.textContent||''); })()`).catch(()=> 'gone');
      if (after === before) noChange.push(lbl);
      // close any modal/pop opened, restore tools
      await ev(`(() => { document.querySelectorAll('.aps-modal').forEach(m=>m.remove());
        const c=[...document.querySelectorAll('.modal-back button')].find(b=>/إغلاق|Close|إلغاء|Cancel|×/.test(b.textContent)); if(c)c.click();
        const v=document.querySelector('.pdf-viewer,.ppt-viewer'); if(v&&v.classList.contains('tools-hidden')) document.querySelector('.pdf-tools-show')?.click();
        const s=document.querySelector('.vp-stage'); if(s)s.classList.add('vp-show'); })()`).catch(()=>{});
      await sleep(150);
      // if navigated away, go back to doc
      const hash = await ev(`location.hash`);
      if (!hash.includes('/library/doc/')) await openDoc(kind);
    }
    return { clicked, total: inv.labels.length, noChange, errs, skipped: seen };
  }

  for (const [w,h] of [[390,844],[1280,800]]) {
    await browser.setViewport(w,h);
    for (const kind of ['pdf','pptx','video','docx','txt','image','audio']) {
      await openDoc(kind);
      const inv = await inventory(kind);
      results[`${kind}@${w}`] = inv;
      console.log(`\n== ${label} ${kind} ${w}x${h} ==`, JSON.stringify(inv));
      if (w === 390) {
        const clicks = await clickAll(kind);
        results[`${kind}@clicks`] = clicks;
        console.log('CLICKS', kind, JSON.stringify(clicks));
      }
    }
    // lecture audio
    await ev(`location.hash = '#/lectures/${lecId}'`);
    await sleep(2000);
    const audioInv = await ev(`(() => {
      const ctl = document.querySelector('.lp-ctl');
      const btns = ctl ? [...ctl.querySelectorAll('button,select')].filter(b=>b.getBoundingClientRect().width>0) : [];
      return { found: !!ctl, buttons: btns.length, labels: btns.map(b=>(b.getAttribute('aria-label')||b.textContent||'').trim().slice(0,30)),
        text: document.querySelector('#view')?.textContent.slice(0,160) };
    })()`);
    results[`lecture-audio@${w}`] = audioInv;
    console.log(`\n== ${label} lecture-audio ${w}x${h} ==`, JSON.stringify(audioInv));
    if (w === 390 && audioInv.found) {
      let clicked = 0; const noChange = [];
      for (const lbl of audioInv.labels) {
        const before = await ev(`document.querySelector('#view').innerHTML.length + '|' + location.hash`);
        const okc = await ev(`(() => { const ctl=document.querySelector('.lp-ctl'); const b=[...ctl.querySelectorAll('button')].find(x=>((x.getAttribute('aria-label')||x.textContent||'').trim().slice(0,30))===${JSON.stringify(lbl)}); if(!b)return false; b.click(); return true; })()`);
        if (!okc) continue; clicked++; await sleep(300);
        const after = await ev(`document.querySelector('#view').innerHTML.length + '|' + location.hash`);
        if (after === before) noChange.push(lbl);
        await ev(`(() => { const c=[...document.querySelectorAll('.modal-back button')].find(b=>/إغلاق|Close|إلغاء|Cancel/.test(b.textContent)); if(c)c.click(); })()`);
        await sleep(150);
      }
      results['lecture-audio@clicks'] = { clicked, noChange };
      console.log('CLICKS lecture-audio', JSON.stringify({clicked,noChange}));
    }
  }

  /* ---- v5.304 assertions ---- */
  let pass = 0, fail = 0;
  const ok = (name, cond, extra='') => { cond ? pass++ : fail++; console.log((cond?'PASS ':'FAIL ')+name+(extra?' '+extra:'')); };
  for (const kind of ['pdf','pptx','video','docx','txt','image','audio']) {
    for (const w of [390,1280]) {
      const v = results[`${kind}@${w}`] || {};
      ok(`${kind}@${w} more+customize`, v.hasMore && v.hasCustomize, JSON.stringify({more:v.hasMore,cust:v.hasCustomize}));
      ok(`${kind}@${w} no duplicate buttons`, Array.isArray(v.dup) && v.dup.length===0, JSON.stringify(v.dup));
      ok(`${kind}@${w} toolbar rows <=2`, v.barRows<=2, 'rows='+v.barRows);
    }
    const land = results[`${kind}@1280`] || {};
    ok(`${kind}@1280 sidebar folded to rail`, land.sidebarW<=90, 'sidebar='+land.sidebarW);
  }
  ok('audio file imported as audio (not other/video)', String(ids.audio).endsWith('|audio'), ids.audio);
  ok('pdf@390 content area >=190k', results['pdf@390'].contentArea>=190000, String(results['pdf@390'].contentArea));
  ok('video@390 controls height <=110', results['video@390'].barH<=110, String(results['video@390'].barH));
  ok('video@1280 content width >=1000', results['video@1280'].contentW>=1000, String(results['video@1280'].contentW));
  ok('docx@1280 content width >=1000', results['docx@1280'].contentW>=1000, String(results['docx@1280'].contentW));
  ok('lecture audio has More', (results['lecture-audio@390'].labels||[]).some(x=>x.includes('المزيد')));
  const totalClicked = ['pdf','pptx','video','docx','txt','image','audio'].reduce((a,k)=>a+(results[k+'@clicks']?.clicked||0),0)
    + (results['lecture-audio@clicks']?.clicked||0);
  ok('actual clicks >=45 across players', totalClicked>=45, 'clicked='+totalClicked);
  // customize persistence: hide PDF outline, reopen, still hidden; reset restores
  await browser.setViewport(390,844);
  await openDoc('pdf');
  await ev(`document.querySelector('.pdf-viewer [data-btn-id="more"]').click()`);
  await sleep(400);
  await ev(`document.querySelector('.pdf-viewer [data-btn-id="customize"]').click()`);
  await sleep(900);
  const sheet = await ev(`!!document.querySelector('.aps-sheet')`);
  ok('customizer sheet opens from PDF More', sheet);
  await ev(`(() => { const row=document.querySelector('.aps-sheet .aps-brow[data-btn-id="outline"]');
    const btns=[...row.querySelectorAll('button')]; btns[btns.length-1].click(); })()`);
  await sleep(400);
  await ev(`[...document.querySelectorAll('.aps-sheet button')].find(b=>b.textContent.trim()==='تم').click()`);
  await sleep(400);
  ok('outline hidden after customize', await ev(`document.querySelector('.pdf-viewer [data-btn-id="outline"]').style.display==='none'`));
  await openDoc('pdf');
  ok('outline still hidden after reopen (saved per player)', await ev(`document.querySelector('.pdf-viewer [data-btn-id="outline"]').style.display==='none'`));
  await ev(`localStorage.removeItem('apex-btn-prefs:pdf-reader')`);
  await ev(`location.hash='#/library'`); await sleep(900);
  await openDoc('pdf');
  ok('outline back after prefs reset', await ev(`document.querySelector('.pdf-viewer [data-btn-id="outline"]').style.display!=='none'`));
  // TXT font button really changes size; audio play really toggles
  await openDoc('txt');
  const fs0 = await ev(`parseFloat(getComputedStyle(document.querySelector('.doc-body')).fontSize)`);
  await ev(`document.querySelector('[data-btn-id="fontIn"]').click()`);
  await sleep(300);
  const fs1 = await ev(`parseFloat(getComputedStyle(document.querySelector('.doc-body')).fontSize)`);
  ok('txt fontIn enlarges text', fs1>fs0, fs0+'->'+fs1);
  await openDoc('audio');
  await ev(`document.querySelector('[data-btn-id="play"]').click()`);
  await sleep(700);
  ok('audio play starts playback', await ev(`!document.querySelector('audio').paused`));
  await ev(`document.querySelector('[data-btn-id="play"]').click()`);
  await sleep(300);
  ok('audio play pauses', await ev(`document.querySelector('audio').paused`));
  console.log(`RESULT ${pass} PASS / ${fail} FAIL`);
  if (fail) process.exitCode = 1;

  console.log('\nERRORS', JSON.stringify(browser.events.errors.slice(0,10)));
  console.log('RESULT_JSON ' + JSON.stringify(results));
} finally {
  await browser.close(); server.close();
}
