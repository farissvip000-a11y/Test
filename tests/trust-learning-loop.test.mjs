// Adversarial trust gates + closed learning loop (APEX v5.144 developer cycle).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import S from '../apex-studio.js';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dummyKey = 'AIza' + 'DUMMYTRUSTKEY'.repeat(3);
const day = (d, h=10) => Date.parse(`2026-12-${String(d).padStart(2,'0')}T${String(h).padStart(2,'0')}:00:00Z`);
const ev = (prefix, rows) => rows.map((r,i)=>({ id:`${prefix}-${i}`, kind:'recall', ok:r[0], ts:day(r[1],10+i), ref:{type:r[3]||'card',id:r[2],page:1} }));
function topic(id, evidence, mastery={}) { return { id, name:id, docId:'doc-'+id, cards:3, questions:2,
  mastery:{ state:'learning', n:evidence.length, acc:null, retention:0.5, mistakes:evidence.filter(e=>!e.ok).length, confidence:'low', ...mastery }, evidence }; }

test('learning loop: no weakness label before evidence threshold', () => {
  const a=S.analyzeLearning({ now:day(19), topics:[topic('few', ev('few',[[false,18,'c1'],[false,18,'c2'],[false,19,'c3']]))] });
  assert.equal(a.weakTopics.length,0);
  const lp=a.learningLoops[0];
  assert.equal(lp.evidence.thresholdMet,false);
  assert.equal(lp.diagnosis.label,'insufficient-evidence');
  assert.equal(lp.retest,null);
  assert.deepEqual(a.evidenceThreshold,{minAttempts:5,minDays:2,minItems:3});
});

test('learning loop: comprehension vs forgetting, unified id, retest, before/after', () => {
  const comp=topic('comp', ev('comp',[[false,10,'c1'],[false,10,'c2'],[false,11,'c3'],[true,11,'c1'],[false,12,'c2'],[false,12,'c3']]));
  const forg=topic('forg', ev('forg',[[true,1,'c1'],[true,1,'c2'],[true,2,'c3'],[true,2,'c1'],[false,12,'c2'],[false,12,'c3'],[false,13,'c1']]), {state:'needs_revision',retention:0.3});
  const improved=topic('imp', ev('imp',[[false,1,'c1'],[false,1,'c2'],[true,2,'c3'],[false,2,'c1'],[true,5,'c2'],[true,5,'c3'],[true,6,'c1'],[true,6,'c2']]));
  improved.interventionAt=day(3);
  const a=S.analyzeLearning({ now:day(19), startDate:'2026-12-19', topics:[comp,forg,improved],
    cards:[{id:'c1',docId:'doc-comp',fields:{front:'Q'},citation:{sourceId:'doc-comp',locator:{page:1},label:'Doc — p.1'}}],
    questions:[{id:'q1',text:'Q?',sourceDocId:'doc-comp',citation:{sourceId:'doc-comp',locator:{page:1},label:'Doc — p.1'}}],
    proposals:[{id:'p1',kind:'anatomy',citation:{sourceId:'doc-comp',locator:{page:1},label:'Doc — p.1'},payload:{structureId:'FJ1506'}}],
    tasks:[{id:'task-comp',title:'Repair comp',date:'2026-12-19',topicId:'comp',learningId:S.learningIdFor(comp),done:false,target:'source-whiteboard-then-retest'}] });
  const byId=Object.fromEntries(a.learningLoops.map(x=>[x.topicId,x]));
  assert.equal(byId.comp.diagnosis.cause,'comprehension');
  assert.equal(byId.forg.diagnosis.cause,'forgetting');
  assert.match(byId.comp.learningId,/^learn-[0-9a-f]{8}$/);
  assert.equal(byId.comp.planActions[0].id,'task-comp');
  assert.ok(byId.comp.cardIds.includes('c1') && byId.comp.questionIds.includes('q1'));
  assert.ok(byId.comp.anatomyStructureIds.includes('FJ1506'));
  assert.equal(byId.comp.whiteboardAction,'explain-source-then-retrieve');
  assert.equal(byId.comp.retest.requiresApproval,true);
  assert.equal(byId.comp.retest.autoExecute,false);
  assert.equal(byId.imp.beforeAfter.verdict,'improved');
  assert.ok(byId.imp.beforeAfter.delta>=0.15);
  assert.ok(byId.imp.updatedEstimate>byId.imp.beforeAfter.before.accuracy);
  assert.ok(a.weeklyPlan.flatMap(d=>d.sessions).some(x=>x.learningId===byId.comp.learningId && x.retest));
});

test('binary manifest: excluded attachments declared and warned on import preview', () => {
  const pkg=S.buildOpenExport({ stores:{
    documents:[{id:'d1',name:'Lecture',kind:'pdf',blobId:'blob-doc',coverBlobId:'blob-cover'}],
    subjects:[{id:'s1',name:'Anatomy',coverBlobId:'blob-subject'}],
    recordings:[{id:'r1',name:'Rec',blobId:'blob-rec'}],
    cards:[{id:'c1',fields:{front:'<img src=x onerror=alert(1)>',back:'safe'},citation:{sourceId:'d1',locator:{page:1},label:'Lecture — p.1'}}]
  }});
  assert.equal(pkg.valid,true,JSON.stringify(pkg.errors));
  assert.equal(pkg.stores.recordings,undefined);
  assert.equal(pkg.binaries.length,4);
  assert.ok(pkg.binaries.every(b=>b.included===false&&b.missingOnImport===true&&b.warning));
  assert.equal(pkg.manifest.missingBinaryCount,4);
  const pv=S.previewOpenImport(pkg,{});
  assert.equal(pv.missingBinaryCount,4);
  assert.ok(pv.warnings.some(w=>/Missing attachments/.test(w)));
  assert.equal(S.validateOpenExport(pkg).valid,true);
});

test('adversarial import: proto pollution, corrupt shape, huge/deep, citation mismatch rejected atomically', () => {
  const base=S.buildOpenExport({stores:{documents:[{id:'d1',name:'D'}],cards:[{id:'c1',fields:{front:'Q',back:'A'},citation:{sourceId:'d1',locator:{page:1},label:'D — p.1'}}]}});
  const polluted=JSON.parse(JSON.stringify(base).replace('"cards":[{','"cards":[{"__proto__":{"polluted":true},'));
  assert.equal({}.polluted,undefined);
  assert.equal(S.validateOpenExport(polluted).valid,false);
  const plan=S.planOpenImport(polluted,{});
  assert.equal(plan.valid,false); assert.deepEqual(plan.entries,[]); assert.deepEqual(plan.rollbackEntries,[]);
  assert.equal({}.polluted,undefined);
  const stripped=S.stripOpenSecrets(JSON.parse('{"__proto__":{"polluted":true},"constructor":{"x":1},"ok":2}'));
  assert.deepEqual(stripped,{ok:2}); assert.equal({}.polluted,undefined);
  const mismatch=structuredClone(base); mismatch.links[0].sourceId='other';
  assert.ok(S.validateOpenExport(mismatch).errors.some(e=>e.code==='open_export_citation_source_mismatch'));
  const recMismatch=structuredClone(base); recMismatch.stores.cards[0].sourceDocId='other';
  assert.ok(S.validateOpenExport(recMismatch).errors.some(e=>e.code==='open_export_record_citation_mismatch'));
  const unknown=structuredClone(base); unknown.stores.prefs=[{key:'x'}];
  assert.equal(S.validateOpenExport(unknown).valid,false);
  let deep={id:'c-deep'}; let cur=deep; for(let i=0;i<20;i++){cur.next={};cur=cur.next;}
  const deepPkg=structuredClone(base); deepPkg.stores.cards=[deep];
  assert.ok(S.validateOpenExport(deepPkg).errors.some(e=>e.code==='open_export_too_deep'));
  const huge=structuredClone(base); huge.stores.cards[0].fields.front='x'.repeat(S.OPEN_EXPORT_LIMITS.maxBytes+1);
  assert.equal(S.validateOpenExport(huge).valid,false);
  assert.equal(S.validateOpenExport(null).valid,false);
  assert.equal(S.validateOpenExport({format:'apex-open-export',version:1,stores:[]}).valid,false);
});

test('fake key never survives export/strip/errors; XSS stays inert data and gates exist', () => {
  const pkg=S.buildOpenExport({stores:{cards:[{id:'c1',apiKey:dummyKey,fields:{front:`<script>alert(1)</script> ${dummyKey}`,back:'A'}}],
    stats:[{key:'studio-output:x',value:{id:'x',kind:'summary',items:[{text:dummyKey,citation:{sourceId:'d1',label:'D — p.1'}}]}}]}});
  assert.equal(JSON.stringify(pkg).includes(dummyKey),false);
  assert.equal(JSON.stringify(S.stripOpenSecrets({note:dummyKey})).includes(dummyKey),false);
  const hostile=structuredClone(pkg); hostile.stores.cards[0].note=dummyKey;
  const errors=JSON.stringify(S.validateOpenExport(hostile).errors);
  assert.equal(errors.includes(dummyKey),false);
  const index=readFileSync(join(root,'index.html'),'utf8');
  const bridge=readFileSync(join(root,'apex-bridge.js'),'utf8');
  const sw=readFileSync(join(root,'service-worker.js'),'utf8');
  assert.match(index,/ApexZolaiGate.*redact|redact: function/);
  assert.match(index,/__zolaiRedacted/);
  assert.match(index,/k === '__proto__'/);
  assert.match(bridge,/validateGeminiOutput\(text/);
  assert.doesNotMatch(sw,/fariss_ai_key|apex_gemini_key|AIza/);
  // Imported/Gemini HTML is rendered through sanitizer/text paths, never raw html assignment in h().
  assert.match(index,/else if \(k === 'html'\) el\.innerHTML = sanitizeHtml\(v\)/);
});
