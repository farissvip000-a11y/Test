import assert from 'node:assert';import fs from 'node:fs';
globalThis.window=globalThis;await import('../apex-studio.js');
const slides=[{layout:'title',title:'Blood'}];
for(let i=0;i<244;i++)slides.push({layout:'bilingual',title:'Blood Cells Overview ('+(i%23+1)+'/23)',items:[{en:Array(30).fill('cell'+i).join(' '),ar:Array(30).fill('خلية'+i).join(' ')}],bullets:[Array(40).fill('word'+i).join(' ')]});
for(const[opts,cap]of[[{verbatim:true,maxSlides:60},60],[{verbatim:true,targetSlides:12},12],[{verbatim:true,maxSlides:8},8]]){
 const n=ApexStudio.normalizeDeck({title:'x',slides:JSON.parse(JSON.stringify(slides))},{templateMode:'E',...opts});
 assert.ok(n.slides.length<=cap,opts);const all=JSON.stringify(n.slides);
 assert.ok(all.includes('cell243')&&all.includes('word243'),'no text dropped');}
const idx=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
for(const s of['معاينة قبل التوليد','appendixCb','capN','never re-paginate','v5.211'])assert.ok(idx.includes(s),s);
assert.ok(!idx.includes('targetSlides: verb ? 0'));assert.ok(!idx.includes('targetSlides: opts.verbatim ? 0'));
console.log('verbatim-cap-v5211: 12/12');
