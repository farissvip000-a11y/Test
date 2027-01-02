import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const google = require('../apex-google.js');
function fakeStore(obj){const m=new Map(Object.entries(obj));return{get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),dump:()=>Object.fromEntries(m)};}
test('google backup never collects or restores relay/social secrets',()=>{
 const src=fakeStore({'apex-theme':'dark','apex-muse-config':JSON.stringify({base:'x',token:'SECRET'}),'apex-muse-msgs':'chat','apex-social-session':'s','apex-custom':JSON.stringify({token:'SECRET'})});
 const bundle=google.collectBackup(src);
 assert.deepEqual(Object.keys(bundle.data),['apex-theme']);
 const dst=fakeStore({});
 const n=google.applyBackup({kind:'apex27-google-backup',data:{'apex-theme':'light','apex-muse-config':JSON.stringify({token:'EVIL'}),'apex-custom':JSON.stringify({pending_muse_token:'EVIL'})}},dst);
 assert.equal(n,1); assert.deepEqual(dst.dump(),{'apex-theme':'light'});
});
test('plain text extraction uses inert template, not live div',()=>{
 for(const f of ['apex-notes-max.js','apex-pick-anatomy-notes.js','apex-pick-study.js']){
  const s=readFileSync(new URL('../'+f,import.meta.url),'utf8');
  assert.match(s,/createElement\('template'\)/,f);
  assert.doesNotMatch(s,/createElement\('div'\); [dt]\.innerHTML = String\(html/,f);
 }
});
