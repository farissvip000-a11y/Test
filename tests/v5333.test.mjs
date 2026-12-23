import assert from 'node:assert'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const ai=read('apex-ai.js'),mu=read('apex-muse.js'),idx=read('index.html'),sw=read('service-worker.js'),
 css=read('apex-v5333.css'),studio=read('apex-studio.js');
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
// 1 dead Generate button root cause fixed
ok(!ai.includes("return; // no duplicate submit out.textContent"),'c not swallowed by comment');
ok(ai.includes("out.textContent = ''; const c = creds('ppt');"),'creds ppt defined');
ok(ai.includes('MUSE_MEETING_SLIDES')&&ai.includes('NEVER two columns'),'meeting prompt');
ok(ai.includes("provider === 'muse' ? 3 : keyN"),'slides parallel muse');
ok(ai.includes('muse: 8'),'muse image cap');
ok(ai.includes("langSel.value = 'both'")&&ai.includes("templateSel.value = 'F'"),'muse way defaults');
ok(!ai.includes('if (!title) continue;'),'titleless verbatim slides kept');
ok(studio.includes("'scene', 'title'"),'scene drives picture');
// 2 internal hidden + scroll
const require=createRequire(import.meta.url); const museApi=require('../apex-muse.js');
ok(museApi.isInternalMsg({client_id:'feat-1',text:'x'}),'feat internal');
ok(museApi.isInternalMsg({client_id:'u1',text:'[مهمة ميزة داخلية] x'}),'marker internal');
ok(!museApi.isInternalMsg({client_id:'u1',text:'سلام'}),'visible stays');
ok(museApi.visibleMsgs([{client_id:'feat-1'},{client_id:'u1',text:'hi'}]).length===1,'visible filter');
ok(mu.includes('amr-jump')&&mu.includes('رسائل جديدة'),'jump button');
ok(mu.includes('montageImages'),'all page images montage');
// 4 cards complete + speed
ok(ai.includes('splitChunks(text, chunkSize, 100000)'),'whole file cards');
ok(ai.includes('NO partial acceptance'),'no partial');
ok(ai.includes('_genCache'),'cache');
ok(ai.includes("provider === 'muse' ? 24000"),'bigger muse chunks');
// design
ok(css.includes('data-v33-route="library"')&&css.includes('data-v33-route="exams"')&&css.includes('data-v33-route="ai"'),'3 screens');
ok(idx.includes('apex-v5333.css?v=5.333')&&idx.includes('apex-v5333.js?v=5.333'),'wired');
ok(sw.includes("SW_VERSION = '5.333'"),'SW 5.333');
console.log('v5333 '+n+'/'+n);
