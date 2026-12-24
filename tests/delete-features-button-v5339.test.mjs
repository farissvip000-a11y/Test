import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import crypto from 'node:crypto';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('features button deleted permanently everywhere (v5.339)',()=>{
 const core=read('apex-core.js'), f100=read('apex-features100.js'), ds=read('apex-design-system.js'),
       css=read('apex-design.css'), idx=read('index.html'), sw=read('service-worker.js');
 for(const [n,s] of [['core',core],['f100',f100],['ds',ds],['css',css],['index',idx]]){
   assert.ok(!s.includes('مركز الميزات'), n+' مركز الميزات');
   assert.ok(!s.includes('Features center'), n+' Features center');
   assert.ok(!s.includes('apex-f100-btn'), n+' apex-f100-btn');
   assert.ok(!s.includes('apex-f100-panel'), n+' apex-f100-panel');
 }
 assert.ok(!core.includes('ApexFeatures100.openPanel'));
 assert.ok(!f100.includes('openPanel'));
 assert.ok(!ds.includes('killFeaturesButton'));
 // features themselves stay: API still exported
 assert.ok(f100.includes('root.ApexFeatures100 = api'));
 assert.ok(f100.includes('pomodoro') && f100.includes('fullBackup'));
 assert.match(sw,/SW_VERSION = '5\.339'/);
 const man=JSON.parse(read('precache-manifest.json')); assert.equal(man.length,125);
 for(const e of man){
   const buf=fs.readFileSync(new URL('../'+e.u.replace('./',''),import.meta.url));
   assert.equal(crypto.createHash('sha256').update(buf).digest('hex'), e.h, e.u);
   assert.equal(buf.length, e.s, e.u);
 }
});
