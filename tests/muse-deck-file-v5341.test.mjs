import assert from 'node:assert'; import fs from 'node:fs'; import crypto from 'node:crypto';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const ai=read('apex-ai.js'),mu=read('apex-muse.js'),sw=read('service-worker.js');
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
ok(sw.includes("SW_VERSION = '5.341'"),'SW 5.341');
ok(mu.includes('api.askFile'),'askFile exposed');
ok(mu.includes('expectFile: true')&&mu.includes('muse-no-file'),'text-only reply is honest failure');
ok(mu.includes('ensureReplyMedia(m)'),'chunked reply download with resume');
ok(ai.includes('relay.askFile(prompt'),'studio uses askFile');
ok(ai.includes('ابنِ عرض PPTX كاملًا مصممًا بنفسك عندك'),'prompt: build complete deck at Muse');
ok(ai.includes('لا تعيد نصًا ولا JSON ولا شرائح للصقها في قوالب'),'prompt: no text into templates');
ok(ai.includes('repo.getBlob(src.blobId)'),'whole source file attached');
ok(ai.includes('data-muse-deck-file'),'result card');
ok(ai.includes('0x50 && head[1] === 0x4b'),'PK validation');
// muse branch returns before chunked JSON generation
ok(ai.indexOf('relay.askFile(prompt') < ai.indexOf('ai.generateSlides({'),'muse file path before generateSlides');
// precache hashes match
const m=sw.match(/const PRECACHE = (\[.*?\]);/s); const pre=JSON.parse(m[1]);
for(const u of ['./apex-ai.js','./apex-muse.js']){const e=pre.find(x=>x.u===u);const buf=fs.readFileSync(new URL('../'+u.slice(2),import.meta.url));ok(e&&e.h===crypto.createHash('sha256').update(buf).digest('hex')&&e.s===buf.length,'precache '+u);}
console.log('muse-deck-file-v5341 '+n+'/'+n);
