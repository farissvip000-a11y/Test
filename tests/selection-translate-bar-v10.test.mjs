import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
let pass = 0;
const ok = (name, cond) => { assert.ok(cond, name); pass++; console.log('PASS', name); };

ok('shared translation opener exists', src.includes('function openSelectionTranslation(text)'));
ok('opener uses offline term lens', src.includes('window.ApexTermLens.open(txt)'));
ok('PPT selection bar has translate button', src.includes("'data-selection-translate': 'ppt'") && src.includes('onpointerdown: fire(translateP)'));
ok('PDF selection bar has translate button', src.includes("'data-selection-translate': 'pdf'") && src.includes('onpointerdown: fire(translateSel)'));
ok('PPT handler uses cached selection text', /function translateP\(\) \{ const txt = selInfo/.test(src));
ok('PDF handler uses cached selection text', /function translateSel\(\) \{[\s\S]*?cachedSel \|\| readSelection\(\)/.test(src));
ok('Arabic label visible', (src.match(/ترجم المحدد/g) || []).length >= 2);
console.log(`selection-translate-bar-v10 ${pass}/${pass} PASS`);
