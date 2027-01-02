import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const b = readFileSync(new URL('../apex-bergamot.js', import.meta.url), 'utf8');
assert.ok(b.includes("LatencyOptimisedTranslator({ pivotLanguage: null, downloadTimeout: 0 }, new ApexBacking({}))"), 'backing must be second argument');
assert.ok(!b.includes('backing: new ApexBacking'), 'backing must not be inside options');
assert.ok(b.includes('مهلة ترجمة النموذج'), 'hard timeout present');
const t = readFileSync(new URL('../apex-term-lens.js', import.meta.url), 'utf8');
assert.ok(!t.includes('data-prov="muse"') && !t.includes('data-prov="gemini"'), 'other models not displayed in translation card');
console.log('bergamot-backing-fix PASS');
