import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync('index.html','utf8'); const sw=fs.readFileSync('service-worker.js','utf8');
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
// syntax of inline scripts
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>x.trim());
scripts.forEach((code,i)=>{try{new Function(code)}catch(e){throw new Error('script '+i+': '+e.message)}}); ok(scripts.length>=10,'scripts parse');
// 1 progress
ok(html.includes('onStatus, keyIndex:'),'piece onStatus');
ok(html.includes("onStatus: (msg) =>"),'ui onStatus');
ok(html.includes('cancelBtn')&&html.includes('elapsedEl')&&html.includes('setInterval(__tick'),'cancel+elapsed');
ok(html.includes('single request running'),'single progress');
// 2 confirm
const seg=html.slice(html.indexOf('async function aiSlides'),html.indexOf('const LAYOUT_NAME'));
ok(!seg.includes('window.confirm'),'no window.confirm in aiSlides');
ok((seg.match(/confirmDialog\(/g)||[]).length===4,'4 confirmDialog');
ok(seg.includes('أُلغي قبل البدء'),'cancelled message');
// 3 studio
ok(html.includes('__apexStudioLoad')&&html.includes('__apexStudioReady'),'studio promise');
ok(html.includes('await window.__apexStudioLoad()'),'await studio');
ok(html.includes('anatomyCatalog().forEach'),'catalog refresh');
ok(html.includes('warnStudio'),'studio warn');
ok(html.split('}], opts)').length-1===3,'paginate opts');
ok(html.split('}], opts)').length-1===3,'paginate opts');
// 5 condition
ok(html.includes("Number(opts.targetSlides) > 0)) ? slides : paginateSlides"),'paginate condition');
ok(!html.includes('opts.targetSlides || slides.length'),'no circular target');
ok(html.includes('targetSlides: verbatim ? 0 : pick.length'),'makeFile target');
ok(html.includes("APP_VERSION = '5.210'")&&sw.includes('apex-27-v5.210'),'version');
console.log(n+'/'+n+' chair fixes v5.207');
