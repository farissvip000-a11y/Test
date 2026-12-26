import fs from 'node:fs';import assert from 'node:assert';
const core=fs.readFileSync('apex-core.js','utf8'),gen=fs.readFileSync('apex-generate.js','utf8'),ai=fs.readFileSync('apex-ai.js','utf8'),css=fs.readFileSync('apex-v5400.css','utf8'),sw=fs.readFileSync('service-worker.js','utf8');
assert(core.includes("label: t('confirm')")&&core.includes('fin(true)'),'confirm button');
assert(ai.includes('d.fileName'),'fileName extension');
assert(gen.includes('notesSlides')&&gen.includes('sourceImages')&&gen.includes('realText'),'gemini source');
assert(!gen.includes('var text = (txt && txt.trim().length>20) ? txt : topic'),'no topic fallback');
assert(css.includes('card.tile:not(.doc-card)'),'folder tile');
assert(sw.includes("'5.408'"));
console.log('full-audit-v5408 PASS');
