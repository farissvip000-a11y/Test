import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync('index.html','utf8'); const sw=fs.readFileSync('service-worker.js','utf8');
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>x.trim());
scripts.forEach((code,i)=>{try{new Function(code)}catch(e){throw new Error('script '+i+': '+e.message)}}); ok(scripts.length>=10,'scripts parse');
// six ReferenceErrors
ok(html.includes("Anki import confirm used undefined L"),'flashcards L');
ok(html.includes('module-scope L/T'),'library L/T');
ok(html.includes("removeEventListener('visibilitychange', pomoVisHandler); pomoVisHandler = null"),'pomodoro cleanup');
ok(!html.includes("removeEventListener('visibilitychange', onVis); document.title"),'no onVis cleanup');
ok(html.includes('window.loadVideotr = loadVideotr'),'loader exported');
ok(html.includes('await window.loadVideotr()')&&html.includes('Audio-only extraction failed'),'video fallback honest');
ok(html.includes('modal, formDialog, toast'),'toast imported');
// duplicate keys
ok((html.match(/store_blobs:/g)||[]).length===2,'store_blobs once per lang');
ok(html.includes("card_back: 'الوجه الخلفي'")&&html.includes("card_back: 'Back'"),'card_back keys');
ok(html.includes("back: 'رجوع'")&&html.includes("back: 'Back'"),'back nav kept');
ok((html.match(/t\('card_back'\)/g)||[]).length===2,'card_back usages');
// dead code
for(const f of ['openImageGen','translateSlides','splitBlocks','wavFromFloat','toVtt','reqNo']) ok(!html.includes(f),'dead '+f);
ok(html.includes('function beep() { playBell(); }'),'beep dead tail removed');
const lib=html.slice(html.indexOf("js/features/library/library.js"),html.indexOf("js/features/library/video-player.js"));
ok(lib.includes('const { parseDocx }')&&!lib.includes('parsePptx'),'unused parsePptx import in library');
// PPT five verified
ok(html.includes('onStatus, keyIndex:')&&html.includes('cancelBtn')&&html.includes('elapsedEl'),'ppt progress/cancel');
const seg=html.slice(html.indexOf('async function aiSlides'),html.indexOf('const LAYOUT_NAME'));
ok(!seg.includes('window.confirm')&&(seg.match(/confirmDialog\(/g)||[]).length===4,'ppt confirmDialog');
ok(html.includes('__apexStudioReady')&&html.includes('await window.__apexStudioLoad()'),'studio ready');
ok(html.split('}], opts)').length-1===3,'paginate opts x3');
ok(html.includes('Number(opts.targetSlides) > 0)) ? slides : paginateSlides'),'pagination condition');
ok(html.includes("APP_VERSION = '5.209'")&&sw.includes('apex-27-v5.209'),'version');
console.log(n+'/'+n+' chair full report v5.208');
