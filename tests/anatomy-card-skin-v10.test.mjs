import fs from 'node:fs'; import assert from 'node:assert';
const vt=fs.readFileSync('apex-vt.js','utf8'), v238=fs.readFileSync('apex-v5238.js','utf8');
assert.match(vt,/dimOthers = false; \/\* Fariss 2026-12-29: only tapped part/);
assert.match(vt,/layerOpacity = \{ skin: 0\.15 \}/);
assert.doesNotMatch(vt,/p\.layer === 'skin' && curSys === 'skin'\s*\? 1/); /* skin never forced opaque */
assert.match(vt,/k === 'skin' \? 0\.3 : 1/); /* preset/show-all/restore skin cap */
assert.match(v238,/attributeName === 'hidden' && t\.matches/); /* card unhide inside panel triggers sync */
assert.match(v238,/cardVisible/); assert.match(v238,/an-drawer:not\(\[hidden\]\)/); /* drawer closes, card on screen */
assert.doesNotMatch(vt,/data-play-action/); assert.match(vt,/data-hbd-link/); assert.match(vt,/an-oi-box/); assert.match(vt,/data-sel-act/); assert.match(vt,/an-sel-actions/); /* 2026-12-31: actions moved to in-flow dock under stage */
assert.match(vt,/افتحها في الحركة المتناسقة/);
assert.match(v238,/explainOff && !n\.classList\.contains\('an-card'\)/);
console.log('PASS anatomy-card-skin');
