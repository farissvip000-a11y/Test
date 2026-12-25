import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../apex-generate.js',import.meta.url),'utf8');
const idx=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
let n=0;const ok=(c,m)=>{if(!c)throw new Error(m);n++};
// every design has its own flexible prompt saved in the PPT place
for (const id of ['bones','onepiece','senku','dark','shonen','blueprint','apex','comic','notebook','cinematic','minimal','game','space','mindmap','custom'])
  ok(new RegExp(id+": 'فكرة المشاهد").test(s), 'flex prompt '+id);
ok(s.includes('PPT_IDEA'),'idea briefing');
ok(s.includes('رسم مركزي والنص يدور حوله'),'central composition idea');
ok(s.includes('سلسلة تعبر الشريحة'),'chain composition idea');
ok(s.includes('كل لوحة ليها تركيبها الخاص'),'each board own composition');
ok(s.includes('فكرة التصميم المحفوظة في محل PPT'),'idea in generation');
ok(s.includes("apex_ppt_design_prompt_' +"),'saved per design on device');
ok(s.includes('data-ppt-design-prompt'),'prompt box in PPT place');
ok(s.includes('استعادة فكرة التصميم الأصلية'),'reset to original');
ok(s.includes('pptDesignPrompt: promptTa.value.trim()'),'run passes prompt');
ok(!s.includes('منع القوالب نهائيًا'),'conditions removed per Fariss');
ok(idx.includes('apex-generate.js?v=5.385'),'index version');
ok(sw.includes("SW_VERSION = '5.385'"),'SW version');
console.log(`ppt-flex-prompts-v5381 ${n}/${n} PASS`);
