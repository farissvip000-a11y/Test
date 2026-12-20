import fs from 'node:fs'; import assert from 'node:assert';
const root=new URL('..',import.meta.url).pathname;
const data=JSON.parse(fs.readFileSync(root+'anatomy/lower-limb.json','utf8'));
const index=fs.readFileSync(root+'index.html','utf8');
const names=JSON.parse(fs.readFileSync(root+'anatomy/names.json','utf8'));
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
ok(data.modules.length===15,'15 modules');
ok(data.modules.reduce((a,m)=>a+m.questions.length,0)===30,'30 questions');
ok(new Set(data.modules.map(m=>m.id)).size===15,'unique ids');
for(const m of data.modules){
 ok(m.titleAr&&m.titleEn&&m.explainAr&&m.explainEn,m.id+' bilingual');
 ok(m.pages&&m.points.length>=3&&m.clinical.length===2,m.id+' points/clinical');
 ok(m.questions.length===2,m.id+' questions');
 for(const q of m.questions){ok(q.options.length===4&&q.answer>=0&&q.answer<4&&q.explain,m.id+' q valid');}
 ok(['skeleton','muscles','cardiovascular'].includes(m.system),m.id+' existing system');
}
const ens=Object.values(names).map(v=>(v.en||'').toLowerCase());
for(const m of data.modules) ok(m.keywords.some(k=>ens.some(en=>en.includes(k))),m.id+' has BodyParts3D match');
ok(index.includes('lower-limb.json?v=5.214'),'lazy data');
ok(index.includes('🦵 الطرف السفلي'),'button');
ok(index.includes('drawLowerModule')&&index.includes('بطاقات مراجعة'),'module+flashcards');
ok(index.includes('lowerMatch(p)'),'tap enrichment');
ok(index.includes('apex.lower.progress'),'progress');
ok(index.includes('ANATOMY_ANSWERED'),'evidence emit');
ok(!index.includes('5.212'),'version bumped');
ok(data.source.noteAr.includes('لا نسخ حرفي'),'copyright guard');
ok(data.i18n && data.i18n.fallback==='ar','i18n fallback');
ok(data.modules.every(m=>m.i18n.ar.title&&m.i18n.en.title&&m.questions.every(q=>q.i18n.ar.q)),'i18n strings');
ok(index.includes('lowerText')&&index.includes('apex.lower.lang'),'i18n UI toggle');
ok(index.includes('allowlist guard: skeleton-lower'),'contamination guard');
console.log(`lower-limb-v5213 ${n}/${n}`);
