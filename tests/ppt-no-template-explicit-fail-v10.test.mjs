// v10 build 10.20261230.12 — Fariss 2026-12-30 explicit rule, superseding
// the v5.382/v5.385 "idea only, no conditions" wording for PPT boards:
// (1) pptPrompt forbids templates outright, demands a board-similarity
//     check with regeneration of any repeated layout, and an explicit
//     error with NO file instead of a silent template/composite fallback.
// (2) A composite/template deck arriving on the Muse boards path is
//     marked partial (rejected as success), never state done.
import { readFileSync } from 'node:fs';
const readRaw = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const gen = readRaw('apex-generate.js');
const idx = readRaw('index.html');
const build = JSON.parse(readRaw('build.json'));
let pass = 0, fail = 0;
const t = (name, cond) => { if (cond) { pass++; } else { fail++; console.log('FAIL', name); } };

// ---- (1) prompt: explicit anti-template rule inside pptPrompt ----
const seg = gen.slice(gen.indexOf('var PPT_DESIGNS'), gen.indexOf('var TASKS'));
const { pptPrompt } = new Function(seg + ';return { pptPrompt };')();
const prompt = pptPrompt('القلب', { pptDesign: 'senku', pptDevice: 'tablet' });
t('prompt: templates forbidden outright', prompt.includes('القوالب ممنوعة منعًا باتًا'));
t('prompt: no fixed frame/title bar/image box/sidebar/bottom box',
  prompt.includes('لا إطار ثابت ولا شريط عنوان ولا خانة صورة ولا شريط جانبي ولا صندوق شرح سفلي يتكرر'));
t('prompt: no text-over-background / PowerPoint shapes',
  prompt.includes('ولا تركيب نص فوق خلفية، ولا أشكال PowerPoint'));
t('prompt: similarity check + regenerate repeated layout',
  prompt.includes('افحص تشابه اللوحات وارفض أي تخطيط اتكرر وأعد توليده'));
t('prompt: explicit error, no file, honest failure over silent template',
  prompt.includes('ارجع بخطأ صريح بلا ملف') && prompt.includes('فشل صادق بدل قالب بديل صامت'));
t('prompt: composite never sent as generated boards',
  prompt.includes('ولا ترسل ملفًا مركبًا على أنه لوحات مولدة'));
t('prompt: still asks for the PPTX attachment', prompt.includes('ارجع بملف PPTX نفسه مرفقًا'));
t('prompt: no fixed slide count rule kept', prompt.includes('ما في عدد ثابت مفروض أبدًا'));

// ---- (2) composite from Muse path => partial, never done ----
t('templatePartial gate: ppt + muse + composite only',
  gen.includes("var templatePartial = !!(kind === 'ppt' && provider === 'muse' && pptClass && pptClass.kind === 'composite');"));
t('templatePartial feeds genPartial',
  gen.includes('var genPartial = !!(r.partial || countPartial || templatePartial);'));
t('done requires !genPartial',
  gen.includes("(destFailed === 0 && !genPartial && r.destState !== 'partial' && r.destState !== 'failed') ? 'done'"));
t('partial note explains rejection as success (AR)',
  gen.includes('وصل ملف مركب/قالب لا لوحات مولدة كاملة — مرفوض كنجاح'));
t('partial note explains rejection as success (EN)',
  gen.includes('Composite/template deck received, not complete generated boards — rejected as success'));

// ---- build identity ----
t('build.json is 10.20261230.12 / version 10', build.build === '10.20261230.12' && build.version === '10');
t('index apex-build matches', idx.includes('<meta name="apex-build" content="10.20261230.12">'));
t('index apex-generate pinned to build', idx.includes('apex-generate.js?v=10.20261230.12'));

console.log(`ppt-no-template-explicit-fail-v10 ${pass}/${pass + fail} ${fail ? 'FAIL' : 'PASS'}`);
if (fail) process.exit(1);
