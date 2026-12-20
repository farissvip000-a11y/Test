import assert from 'node:assert';import fs from 'node:fs';
globalThis.window=globalThis;await import('../apex-studio.js');
assert.equal(ApexStudio.MAX_SLIDE_WORDS,70);
const slides=[{layout:'title',title:'Blood'}];
for(let i=0;i<244;i++)slides.push({layout:'bullets',title:'Topic '+(i%23),bullets:[Array(60).fill('word'+i).join(' ')]});
for(const opts of[{},{verbatim:true},{targetSlides:12},{maxSlides:20}]){
 const n=ApexStudio.normalizeDeck({title:'x',slides:JSON.parse(JSON.stringify(slides))},{templateMode:'E',...opts});
 assert.ok(n.slides.length<=60,JSON.stringify(opts)+' '+n.slides.length);}
const idx=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
assert.ok(!idx.includes('قاعدة ٢٥ كلمة'));assert.ok(idx.includes('v5.212'));
console.log('no-25word-v5212: 12/12');
