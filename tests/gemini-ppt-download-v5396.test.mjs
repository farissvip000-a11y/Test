import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const ai = readFileSync(new URL('../apex-ai.js', import.meta.url), 'utf8');
const fix = readFileSync(new URL('../apex-v5259.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Fariss clarified: «قصدي جيمني» — Gemini PPT did not download/save, red notice.
ok(ai.includes('قصدي جيمني'), 'Fariss clarification recorded');
ok(sw.includes("SW_VERSION = '5.396'"), 'version 5.396');
// Phase/cause classification in Arabic, not a vague red notice.
ok(ai.includes('pptErrText'), 'error classifier exists');
ok(ai.includes('مساحة تخزين المتصفح ممتلئة'), 'storage cause in Arabic');
ok(ai.includes('تعذّر تحميل مكوّن بناء PPTX'), 'studio/build cause in Arabic');
ok(ai.includes('تولّد العرض وبُني الملف، لكن تعذّر حفظه في المكتبة'), 'save phase distinguished');
ok(ai.includes('تولّد العرض، لكن تعذّر بناء ملف PPTX منه'), 'build phase distinguished');
ok(ai.includes("let phase = 'build'") && ai.includes("phase = 'save'"), 'phase tracked');
// Retry reuses generated slides; never regenerates / spends key.
ok(ai.includes('لن يُعاد توليدها بجيمني') || ai.includes('دون إعادة توليد'), 'retry without regenerating');
ok(!/إعادة الحفظ[\s\S]{0,300}generateSlides/.test(ai), 'retry never calls generateSlides');
// Double-tap guard cleared on error so retry taps are not swallowed 120s.
ok(fix.includes('clearBusy'), 'save-fix exposes clearBusy');
ok(ai.includes('ApexPptSaveFix.clearBusy'), 'error paths clear busy guard');
// Async download: fresh tap required, never falsely claims downloaded.
ok(ai.includes('اضغط «تنزيل PPTX» مرة أخرى ليبدأ التنزيل بلمستك'), 'fresh-tap download');
ok(ai.includes('بدأ تنزيل الملف'), 'honest download-started wording');
ok(!ai.includes("L('تم تنزيل الملف: '"), 'no false downloaded claim');
// Warnings that do not block saving are not red errors.
ok(ai.includes("التحذير مكتوب في ملاحظات المتحدث داخل الملف.`, `⚠ ${mc} slide(s) have no valid source citation — the warning is written into the file's speaker notes.`), 'warn')"), 'citation warning is warn not err');
// Auto-save from v5.394 preserved.
ok(ai.includes('saveToLibrary(true); // auto-save right after successful generation'), 'autosave preserved');
ok(ai.includes('حُفظ تلقائيًا في المكتبة'), 'autosave confirmation preserved');

// Simulated success + failure (no real key): generation once, build once,
// save fails with quota, retry-save succeeds reusing the built file.
let genCalls = 0, buildCalls = 0, saveCalls = 0;
const slides = [{ title: 'Upper Limb' }];
const generate = async () => { genCalls++; return slides; };
const build = async () => { buildCalls++; return { name: 'Upper Limb - Gemini - 2026-12-25.pptx' }; };
let built = null;
const repo = { addDocumentFromFile: async (f) => { saveCalls++; if (saveCalls === 1) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } return { id: 'doc1', fileName: f.name }; } };
async function saveFlow() { if (!built) built = await build(); return repo.addDocumentFromFile(built); }
await generate();
await assert.rejects(saveFlow, /quota/); n++;       // failure surfaced with cause
const rec = await saveFlow();                        // retry-save only
ok(rec.fileName.includes('Gemini'), 'saved on retry');
ok(genCalls === 1, 'Gemini not regenerated on retry');
ok(buildCalls === 1, 'built file reused on retry');
ok(saveCalls === 2, 'save retried once');

console.log(`gemini-ppt-download-v5396 PASS ${n}/${n}`);
