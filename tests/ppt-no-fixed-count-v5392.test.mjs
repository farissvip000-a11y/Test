// v5.392 — Fariss: «التوليد انت مديهو شرط 8 سلايدات»
// No fixed slide count anywhere: explicit user count wins exactly;
// no count = source content + complete coverage decide, never
// compress/delete to fit 8 (8 was one past acceptance test only).
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, cond) => { if (cond) { pass++; } else { fail++; console.log('FAIL', name); } };

const genRaw = read('apex-generate.js');
const seg = genRaw.slice(genRaw.indexOf('var PPT_DESIGNS'), genRaw.indexOf('var TASKS'));
const { pptPrompt } = new Function(seg + ';return { pptPrompt };')();

// task with NO count in the description
const noCount = pptPrompt('الملف المرفق كاملًا', { pptDesign: 'senku', pptDevice: 'tablet', pptDesc: 'نسخ حرفي شامل كل شئ' });
t('no-count: rule present', noCount.includes('ما في عدد ثابت مفروض أبدًا'));
t('no-count: 8 named as past test only', noCount.includes('8 كانت عدد تجربة قبول سابقة فقط، ما قاعدة'));
t('no-count: coverage decides', noCount.includes('العدد يحدده محتوى المصدر وتغطيته الكاملة'));
t('no-count: no compress/delete to fit', noCount.includes('بلا ضغط ولا حذف ولا اختصار لإدخاله في أي عدد جاهز'));
t('no-count: no imposed 8 slides', !/8\s*(سلايدات|شرائح|لوحات)/.test(noCount.replace('لا 8 ولا غيرها', '')));

// task WITH an explicit count in Fariss's own words
const explicit = pptPrompt('الملف المرفق كاملًا', { pptDesign: 'senku', pptDevice: 'tablet', pptDesc: 'اعملها 20 سلايد بالضبط' });
t('explicit: user words carried verbatim', explicit.includes('اعملها 20 سلايد بالضبط'));
t('explicit: exact-count rule present', explicit.includes('ذكر عددًا صريحًا التزم بيهو بالضبط'));

// studio path: count select defaults to auto (0 = by content), explicit choice carried
const ai = read('apex-ai.js');
t('studio count defaults auto', ai.includes('selected: v === 0') && ai.includes('تلقائي (حسب المحتوى)'));
t('studio explicit count carried', ai.includes("wantSlides ? 'المستخدم اختار عدد الشرائح: ' + wantSlides"));
t('studio prompt carries no-fixed-count rule', ai.includes('ما في عدد ثابت مفروض أبدًا'));
t('gemini/local prompt no fixed count when auto', ai.includes('there is NO fixed slide count'));

console.log(`ppt-no-fixed-count-v5392: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
