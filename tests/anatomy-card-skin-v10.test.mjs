import fs from 'node:fs'; import assert from 'node:assert';
const vt=fs.readFileSync('apex-vt.js','utf8'), v238=fs.readFileSync('apex-v5238.js','utf8');
assert.match(vt,/dimOthers = false; \/\* Fariss 2026-12-29: only tapped part/);
assert.match(vt,/layerOpacity = \{ skin: 0\.15 \}/);
assert.match(vt,/p\.layer === 'skin' && curSys === 'skin'/);
assert.match(vt,/data-play-action/); assert.match(vt,/an-oi-box/); assert.match(vt,/ta\.after\(ob\)/);
assert.match(vt,/حرّك عضلة/);
assert.match(v238,/explainOff && !n\.classList\.contains\('an-card'\)/);
console.log('PASS anatomy-card-skin');
