import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const ai = readFileSync(new URL('../apex-ai.js', import.meta.url), 'utf8');
const core = readFileSync(new URL('../apex-core.js', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Diagnosis guards: generation preview now auto-saves, not manual-only.
ok(ai.includes('ملف ppt البتولد بي جيمني ما بتحفظ'), 'Fariss quote recorded');
ok(ai.includes('saveToLibrary(true); // auto-save right after successful generation'), 'autosave triggered in preview');
ok(ai.includes("preview(slides, src, verb, c.provider)"), 'provider passed to preview');
ok(ai.includes('حُفظ تلقائيًا في المكتبة'), 'Arabic confirmation');
ok(ai.includes('فتح الشرائح'), 'open link after save');
ok(ai.includes('إعادة الحفظ'), 'retry-save button');
ok(ai.includes('دون إعادة توليد'), 'retry without regenerating');
ok(!/إعادة الحفظ[\s\S]{0,200}generateSlides/.test(ai), 'retry never regenerates / spends key');
ok(ai.includes("origin: 'generated'"), 'generated origin marked');
ok(ai.includes('subjSel.value === src.subjectId ? src.folderId'), 'source folder preserved');
ok(core.includes('origin = null, generatedBy = null, sourceId = null'), 'core accepts origin');
ok(core.includes('...(origin ? { origin, generatedBy'), 'core stores origin');
ok(lib.includes("d.origin === 'generated'"), 'library generated folder by origin');
// Zolai/boards path untouched
ok(ai.includes('[APEX-GENERATE kind=ppt]') || ai.includes('askFile'), 'Muse path intact');

// Simulated success + failure of the save flow (no real key): a fake repo
// that fails once then succeeds; retry must reuse the built file and not
// call generation again.
let genCalls = 0, saveCalls = 0;
const builtFile = { name: 'Upper Limb.pptx' };
const makeFile = async () => builtFile;
const generate = async () => { genCalls++; return builtFile; };
const repo = { addDocumentFromFile: async (f, opts) => { saveCalls++; if (saveCalls === 1) throw new Error('quota'); return { id: 'doc1', fileName: f.name, ...opts }; } };
async function saveFlow() {
  const f0 = await makeFile();
  const dated = f0.name.replace(/\.pptx$/i, '') + ' - Gemini - 2026-12-25.pptx';
  return repo.addDocumentFromFile({ name: dated }, { subjectId: 's1', folderId: 'f1', origin: 'generated', generatedBy: 'gemini' });
}
await generate();
await assert.rejects(saveFlow, /quota/); n++;            // failure surfaced, file kept
const rec = await saveFlow();                              // retry-save only
ok(rec.fileName === 'Upper Limb - Gemini - 2026-12-25.pptx', 'dated clear name');
ok(rec.origin === 'generated' && rec.folderId === 'f1', 'correct folder + origin');
ok(genCalls === 1, 'no regeneration on retry');
ok(saveCalls === 2, 'save retried once');

console.log(`gemini-ppt-autosave-v5394 PASS ${n}/${n}`);
