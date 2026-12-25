// SUPERSEDED v5.385: Fariss «ما تشرط عليهو حاجة انا عايزو يفهم الفكرة بس»
// — the v5.380 ban/gate wording is intentionally GONE from generation.
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../apex-generate.js',import.meta.url),'utf8');
const idx=readFileSync(new URL('../index.html',import.meta.url),'utf8');
let n=0;const ok=(c,m)=>{if(!c)throw new Error(m);n++};
const area=s.slice(s.indexOf('var PPT_IDEA'),s.indexOf('var TASKS'));
ok(!area.includes('منع القوالب'),'ban removed');
ok(!area.includes('بوابة رفض'),'gate removed');
ok(!area.includes('ممنوع'),'no bans');
ok(area.includes('افهم الفكرة وتصرّف بحرية'),'idea only');
ok(idx.includes('5.385'),'version');
console.log(`ppt-no-templates-v5380 superseded ${n}/${n} PASS`);
