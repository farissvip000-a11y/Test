// v5.385 — Fariss: «افحص ابيكس تاني للتاكد ما يولد قوالب»
// Audit of every PPT generation path. The ✨ place (apex-generate.js)
// and the PPT Studio Muse path (apex-ai.js) must both carry the free
// IDEA briefing only: no conditions, no python-pptx shape suggestion,
// no fixed title bars / progress strip. The in-page studio builder
// (Gemini/local editable slides, templateSel A–F + buildPptx) still
// exists by design and is asserted here so nobody claims it is gone.
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const gen = read('apex-generate.js');
const ai = read('apex-ai.js');
const idx = read('index.html');
const sw = read('service-worker.js');
let pass = 0, fail = 0;
const t = (name, cond) => { if (cond) { pass++; } else { fail++; console.log('FAIL', name); } };

// ✨ PPT place: idea only
t('generate idea present', gen.includes('افهم الفكرة وتصرّف بحرية'));
t('generate no mandatory engine', !gen.includes('PPT_FLEX_ENGINE'));
t('generate no python-pptx', !gen.includes('python-pptx'));

// Studio Muse path: same idea, old conditional prompt gone
const museBlock = ai.slice(ai.indexOf('v5.386 restructure'), ai.indexOf('let blob = null, attName'));
t('studio muse unified marker', museBlock.includes('[APEX-GENERATE kind=ppt out=file]'));
t('studio muse same idea builder', museBlock.includes('genPlace.pptPrompt'));
t('studio muse saved design/device/idea', museBlock.includes('apex_ppt_design') && museBlock.includes('apex_ppt_device') && museBlock.includes('apex_ppt_design_prompt_'));
t('studio muse no python-pptx', !museBlock.includes('python-pptx'));
t('studio muse no binding specs', !museBlock.includes('المواصفات الملزمة'));
t('studio muse no title bars/progress strip', !museBlock.includes('أشرطة واضحة') && !museBlock.includes('شريط تقدم في كل شريحة'));
t('studio muse user words verbatim', museBlock.includes('pptDesc: instr.value.trim()'));
t('no python-pptx anywhere in ai', !ai.includes('python-pptx'));

// Honest residual: in-page builder still exists (Gemini/local)
t('studio template selector still present (documented residual)', ai.includes('templateSel') && ai.includes('قالب PPT Studio'));
t('buildPptx still present (documented residual)', ai.includes('buildPptx('));

// version
t('index 5.386', idx.includes('apex-generate.js?v=5.386'));
t('SW 5.386', sw.includes("SW_VERSION = '5.386'"));

console.log(`ppt-template-audit-v5383: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
