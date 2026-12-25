// v5.362 Fariss: PPT inside APEX = text+image generated together, NO OCR,
// many designs or user describes his own, FIRST question phone-or-tablet.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../apex-generate.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };

const ids = [...src.matchAll(/\{ id: '([a-z]+)', icon:/g)].map(m => m[1]);
t('15 design options (14 + custom)', ids.length === 15 && ids.includes('custom'));
t('approved designs present', ['bones','onepiece','senku','dark','shonen','blueprint','apex'].every(i => ids.includes(i)));
t('device question first in ppt box', src.indexOf('اهم سؤال') > -1 && src.indexOf('اهم سؤال') < src.indexOf('اختر التصميم'));
t('phone + tablet specs differ', src.includes('الجهاز: هاتف') && src.includes('الجهاز: تاب') && src.includes('16:9'));
t('no-OCR method in prompt', src.includes('بدون طبقة OCR') && src.includes('النص والرسم معًا في توليد واحد'));
t('custom design description binding', src.includes('وصفه هو المواصفة الملزمة') && src.includes('pptCustom'));
t('verbatim + AR under + dense explanation', src.includes('النص الأصلي حرفيًا') && src.includes('Detailed Slide Explanation'));
t('no repeated images + zero waste', src.includes('بلا أي تكرار') && src.includes('صفر فراغات'));
t('choices saved on device', src.includes("localStorage.setItem('apex_ppt_design'") && src.includes("localStorage.setItem('apex_ppt_device'"));
t('run passes design/device', src.includes('pptDesign: curPptDesign') && src.includes('pptDevice: curPptDevice'));
t('custom requires description', src.includes("curPptDesign === 'custom' && !customTa.value.trim()"));
t('SW 5.362', sw.includes("SW_VERSION = '5.362'"));
t('description prompt box always in ppt', src.includes('محل برومبت للوصف') && src.includes('data-ppt-desc') && src.includes('pptDesc: descTa.value'));
t('description binding in prompt', src.includes('برومبت وصف المستخدم — مواصفة ملزمة'));
console.log(`ppt-designs-v5362: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
