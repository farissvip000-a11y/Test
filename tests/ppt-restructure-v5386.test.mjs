// v5.386 — PPT restructure: ONE Muse PPT path (✨ + Studio same
// [APEX-GENERATE kind=ppt] marker/idea/saved design+device+idea),
// visual board reference as second attachment (once, then
// fingerprint-only reference_* + 409 resend-full-once), honest PPTX
// acceptance inspection (boards/composite/unknown, display only),
// sent-prompt snapshot, curFile reset on open.
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const readRaw = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const norm = (x) => x.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/"/g, "'");
const read = (f) => norm(readRaw(f));
const gen = read('apex-generate.js');
const ai = read('apex-ai.js');
const muse = read('apex-muse.js');
const idx = read('index.html');
const sw = read('service-worker.js');
let pass = 0, fail = 0;
const t = (name, cond) => { if (cond) { pass++; } else { fail++; console.log('FAIL', name); } };

// ---- unified marker + structure in both paths ----
t('✨ marker', gen.includes("'[APEX-GENERATE kind=' + kind + ' out=' + TASKS[kind].out + ']\\n'"));
t('studio same marker', ai.includes("'[APEX-GENERATE kind=ppt out=file]\\n'"));
t('studio old marker gone', !ai.includes('[مهمة ميزة داخل APEX — توليد PPT كامل مصمم]'));
t('studio uses same idea builder', ai.includes('genPlace.pptPrompt'));
t('studio reads saved design', ai.includes("lsGet('apex_ppt_design')"));
t('studio reads saved device', ai.includes("lsGet('apex_ppt_device')"));
t('studio reads saved design idea', ai.includes("lsGet('apex_ppt_design_prompt_' + pptDesign)"));
t('studio keeps count/logo/anatomy/range/instr',
  ai.includes('wantSlides') && ai.includes('logoCb.checked') && ai.includes('anatomyCb.checked')
  && ai.includes('rangeTxt') && ai.includes('pptDesc: instr.value.trim()'));
t('gemini/local clarified composite', ai.includes('data-ppt-path-note') && ai.includes('شرائح مركبة قابلة للتحرير'));

// ---- pptPrompt carries design/device/idea/reference line, no bans ----
const genRaw = readRaw('apex-generate.js'); const seg = genRaw.slice(genRaw.indexOf('var PPT_DESIGNS'), genRaw.indexOf('var TASKS'));
const { pptPrompt, PPT_REFERENCE_LINE } = new Function(seg + ';return { pptPrompt, PPT_REFERENCE_LINE };')();
const prompt = pptPrompt('القلب', { pptDesign: 'senku', pptDevice: 'tablet',
  pptDesignPrompt: 'فكرتي المحفوظة', pptDesc: 'ركّز على الصمامات' });
t('prompt design name', prompt.includes('سينكو مختبر'));
t('prompt saved idea', prompt.includes('فكرتي المحفوظة'));
t('prompt device tablet', prompt.includes('تاب'));
t('prompt user words', prompt.includes('ركّز على الصمامات'));
t('prompt reference line', prompt.includes(PPT_REFERENCE_LINE) && prompt.includes('المرفق المرجعي'));
t('prompt identity from design not reference', prompt.includes('الهوية والألوان والطابع من التصميم المختار'));
t('prompt no bans', !prompt.includes('ممنوع') && !prompt.includes('بوابة رفض'));

// ---- reference asset ----
const assetUrl = new URL('../apex-board-reference.jpg', import.meta.url);
const asset = readFileSync(assetUrl);
t('reference asset exists ≤80KB', statSync(assetUrl).size <= 80000 && asset.length > 10000);
t('reference asset is JPEG', asset[0] === 0xFF && asset[1] === 0xD8);
let dims = null;
for (let i = 2; i < asset.length - 9; i++) {
  if (asset[i] === 0xFF && (asset[i + 1] === 0xC0 || asset[i + 1] === 0xC2)) {
    dims = { h: asset.readUInt16BE(i + 5), w: asset.readUInt16BE(i + 7) }; break;
  }
}
t('reference ~1000px wide', dims && dims.w === 1000);
const manifest = JSON.parse(readFileSync(new URL('../precache-manifest.json', import.meta.url), 'utf8'));
t('precache 128 entries (compat removed)', manifest.length === 128);
t('precache has reference', manifest.some((e) => e.u === './apex-board-reference.jpg'));
t('precache anatomy preserved (40)', manifest.filter((e) => e.g === 'anatomy').length === 40);

// ---- reference transport contract in apex-muse.js ----
for (const f of ['reference_b64', 'reference_name', 'reference_mime', 'reference_size', 'reference_sha', 'reference_ref_only'])
  t('field ' + f, muse.includes(f));
t('409 reference retry', muse.includes("r.error === 'reference_ref_not_found'") && muse.includes('_referenceRetried'));
t('reference rides light-source branch', muse.slice(muse.indexOf('function tryFileRef'), muse.indexOf('function b64ToBytes')).includes('reference_ref_only'));
t('reference rides chunked head (copies msg)', /var head\d* = Object\.assign\(\{\}, m, \{ attachment_b64: null/.test(muse));
t('prepareReference fingerprint-first', muse.includes('function prepareReference') && muse.includes('knownFileRef(sha)'));
t('both callers attach reference',
  gen.includes("opts.reference = { blob: refBlob, name: 'apex-board-reference.jpg'")
  && ai.includes("reference: refBlob ? { blob: refBlob, name: 'apex-board-reference.jpg'"));
const api = require('../apex-muse.js');
const knownPlan = api.referencePlan('abc', true, 'apex-board-reference.jpg', 'image/jpeg', 75826);
t('known reference = ref_only, zero bytes', knownPlan.reference_ref_only === true && knownPlan.reference_b64 === null && knownPlan.reference_sha === 'abc');
const newPlan = api.referencePlan('abc', false, 'apex-board-reference.jpg', 'image/jpeg', 75826);
t('new reference = full inline once', newPlan.reference_ref_only === false);

// ---- classifier on fabricated PPTX samples ----
const JSZip = require('../apex-vendor.js');
const cStart = genRaw.indexOf('function pptxSlideStats'); const cEnd = genRaw.indexOf('function boardReference', cStart); const cseg = genRaw.slice(cStart, cEnd > cStart ? cEnd : genRaw.length);
const { inspectPptx, classifyPptxStats, pptxClassLabel } =
  new Function(cseg + ';return { inspectPptx, classifyPptxStats, pptxClassLabel };')();
const CX = 12192000, CY = 6858000;
async function makePptx(slidesXml, mediaCount) {
  const zip = new JSZip();
  zip.file('ppt/presentation.xml', `<p:presentation xmlns:p="x"><p:sldSz cx="${CX}" cy="${CY}"/></p:presentation>`);
  slidesXml.forEach((x, i) => zip.file(`ppt/slides/slide${i + 1}.xml`, x));
  for (let i = 0; i < mediaCount; i++) zip.file(`ppt/media/image${i + 1}.jpg`, 'x'.repeat(100));
  const buf = await zip.generateAsync({ type: 'nodebuffer' });
  return new Blob([buf]);
}
const boardSlide = `<p:sld xmlns:p="x" xmlns:a="y"><p:cSld><p:spTree><p:pic><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${CX}" cy="${CY}"/></a:xfrm></p:spPr></p:pic></p:spTree></p:cSld></p:sld>`;
const shapeSlide = '<p:sld xmlns:p="x" xmlns:a="y"><p:cSld><p:spTree>'
  + Array.from({ length: 6 }, (_, i) => `<p:sp><p:txBody><a:p><a:r><a:t>نص ${i}</a:t></a:r></a:p></p:txBody></p:sp>`).join('')
  + '</p:spTree></p:cSld></p:sld>';
const boards = await inspectPptx(await makePptx([boardSlide, boardSlide], 2), JSZip);
t('boards classified', boards.kind === 'boards' && boards.slides === 2 && boards.media === 2 && boards.fullPicSlides === 2);
t('boards label honest', pptxClassLabel(boards, true).includes('لوحات مولدة'));
const composite = await inspectPptx(await makePptx([shapeSlide, shapeSlide, shapeSlide], 0), JSZip);
t('composite classified', composite.kind === 'composite' && composite.textShapes === 18 && composite.media === 0);
t('composite label honest', pptxClassLabel(composite, true).includes('ليست لوحات مولدة كاملة'));
const unknown = await inspectPptx(new Blob(['not a zip at all']), JSZip);
t('garbage = unknown, never throws', unknown.kind === 'unknown');
t('stats ambiguous = unknown', classifyPptxStats({ slides: 2, media: 2, pics: 2, fullPicSlides: 0, textShapes: 0 }).kind === 'unknown');
t('acceptance display-only in ✨', gen.includes('job.pptClass = pptClass') && gen.includes('pptxClassLabel(pptClass, ar())'));
t('acceptance display-only in studio', ai.includes('classifyPptx(res.blob)') && !ai.includes('وصل العرض كاملًا مصممًا'));
t('blind ✅ designed claim gone in ✨', !gen.includes("status(L('تم ✅ حُفظ في مكتبة APEX: ', 'Done ✅ saved to APEX library: ') + name);"));

// ---- sent snapshot + curFile reset ----
t('sentPrompt snapshot', /job\.sentPrompt = prompt\.slice\(0, (6000|6e3)\)/.test(gen));
t('job keeps design/device/custom/desc',
  gen.includes('pptCustom: String(spec.pptCustom') && gen.includes('pptDesignPrompt: String(spec.pptDesignPrompt'));
t('sentPrompt slimmed in storage', gen.includes('i < 5 || !x.sentPrompt'));
t('studio sent snapshot', ai.includes('apex_ppt_studio_last_sent'));
t('curFile reset on open without file', gen.includes('curFile = opts.file || null'));
t('file input cleared too', gen.includes('_clearFileInput'));

// ---- version ----
t('index 5.392 generate+ai+muse', idx.includes('apex-generate.js?v=5.392') && idx.includes('apex-ai.js?v=5.392') && idx.includes('apex-muse.js?v=5.392'));
t('SW 5.392', sw.includes("SW_VERSION = '5.392'"));

// ---- P0 meeting hardening ----
t('reference quality-not-copy', gen.includes('ما تركيب يتنسخ ولا شخصية تتكرر'));
t('boards classifier strict', gen.includes('pics === slides && textShapes === 0'));
t('composite never تم success', (gen.match(/لا يُحسب نجاحًا/g) || []).length === 2);

console.log(`ppt-restructure-v5386: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
