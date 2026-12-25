import fs from 'node:fs'; import assert from 'node:assert';
const lib=fs.readFileSync(new URL('../apex-library.js',import.meta.url),'utf8');
const gen=fs.readFileSync(new URL('../apex-generate.js',import.meta.url),'utf8');
const muse=fs.readFileSync(new URL('../apex-muse.js',import.meta.url),'utf8');
const core=fs.readFileSync(new URL('../apex-core.js',import.meta.url),'utf8');
// extract pure helpers and run them on Fariss-like data
const seg=lib.slice(lib.indexOf('const AUTO_FOLDERS'),lib.indexOf('const urls = []'));
const getLang2=()=>'ar', t=(k,o)=>o.n+' ملف', fmtBytes=n=>n+'B';
const {autoFolderKey,sortDocs,folderLabel}=eval(seg+';({autoFolderKey,sortDocs,folderLabel})');
const subjects=[{id:'anat',name:'Anatomy'},{id:'nurs',name:'Nursing'}];
const docs=[
 {id:'doc-1',name:'Upper Limb.pdf',subjectId:'anat',created:1000,size:10},
 {id:'doc-muse-z9',name:'Senku.pptx',subjectId:null,size:20},
 {id:'doc-muse-a1',name:'Anemia.pptx',subjectId:null,created:5000,size:30},
 {id:'doc-gen-m5',name:'Hema.md',subjectId:null,created:4000,size:5},
 {id:'doc-2',name:'Photo.jpg',subjectId:null,kind:'image',created:3000,size:7},
 {id:'doc-3',name:'Old.txt',subjectId:null,created:2000,size:1},
 {id:'doc-4',name:'Nurse.pptx',subjectId:'nurs',created:6000,updated:9999,size:9},
];
// every file in exactly one folder, none loose, none lost/duplicated
const buckets={}; for(const d of docs){const k=d.subjectId?'s:'+d.subjectId:'f:'+autoFolderKey(d);(buckets[k]=buckets[k]||[]).push(d.id);}
assert.equal(Object.values(buckets).flat().length,docs.length);
assert.equal(new Set(Object.values(buckets).flat()).size,docs.length);
assert.deepEqual(buckets['f:received'].sort(),['doc-muse-a1','doc-muse-z9']);
assert.deepEqual(buckets['f:generated'],['doc-gen-m5']);
assert.deepEqual(buckets['f:media'],['doc-2']);
assert.deepEqual(buckets['f:unfiled'],['doc-3']);
// stable order: newest added first, updated/progress does not reshuffle, dateless last by name
assert.deepEqual(sortDocs(docs).map(d=>d.id),['doc-4','doc-muse-a1','doc-gen-m5','doc-2','doc-3','doc-1','doc-muse-z9']);
assert.equal(folderLabel(docs[1],subjects),'ملفات مستلمة');
assert.equal(folderLabel(docs[0],subjects),'Anatomy');
// home shows folders only (no latest loose section), all-tab grouped+filtered, move+empty-delete exist
assert.ok(!lib.includes('Latest files in the APEX library'));
assert.ok(lib.includes('library/f/${f.key}')&&lib.includes('autoFolderView'));
assert.ok(lib.includes('allFolder')&&lib.includes('allKind'));
assert.ok(lib.includes('Move to folder')&&lib.includes('Delete empty folder')&&lib.includes('New folder'));
// generated/received saves now carry dates; generated inherits source folder; progress no bump
assert.ok(gen.includes('created: Date.now()')&&gen.includes('source && source.subjectId'));
assert.ok(muse.includes('created: Date.now()'));
assert.ok(!core.includes('progress: Math.max(0, Math.min(100, Math.round(pct))), updated'));
console.log('library-folders-v5390 PASS');
// Fariss: new Zolai files must not jumble the library
assert.ok(gen.includes('sourceFolder: spec.sourceFolder ?'));
assert.ok(gen.includes('job.sourceFolder || null'));
assert.ok(!gen.includes('spec.sourceFolder || null), inspectP2'));
assert.ok(!muse.includes('location.hash = "#/library"') && !gen.includes('location.hash = "#/library"'));
assert.equal(autoFolderKey({id:'doc-muse-x',kind:'image',subjectId:null}),'received');
assert.equal(autoFolderKey({id:'doc-gen-x',kind:'video',subjectId:null}),'generated');
assert.equal(autoFolderKey({id:'doc-gen-y',kind:'pptx',subjectId:'anat'}),null);
console.log('zolai-arrival PASS');
