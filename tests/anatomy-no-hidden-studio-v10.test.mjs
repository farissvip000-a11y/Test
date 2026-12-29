// Fariss 2026-12-29: «في استوديو تشريحي كامل تحت الطبقة دي... لازم تمسحو»
// The hidden legacy studio must not exist in source or DOM: no legacy
// nav/oldtools/source bars are built, controls are handed to visible
// drawers, containers are deleted after filing, systems are data-driven.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const files = ['apex-vt.js','apex-anatomy-studio.js','apex-v5234.js','apex-v5235.js','apex-v5236.js','apex-v5237.js','apex-v5238.js','apex-v5241.js','apex-device-functions.js','apex-design-system.js','apex-design.css','apex-v5234.css','apex-v5235.css','apex-v5238.css'];
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
for (const f of files) {
  const s = read(f);
  ok(!/an-oldtools|an-tools-source|an-region-bar|apex238-viewdock|data-anatomy-studio|ds-an-waiting/.test(s), f + ' has no hidden-studio layer');
  ok(!/\.an-nav\b/.test(s), f + ' has no legacy nav');
}
const vt = read('apex-vt.js'), st = read('apex-anatomy-studio.js');
ok(vt.includes('window.__anatomyControls'), 'controls handed to drawers');
ok(vt.includes('window.__anatomyNav'), 'systems data-driven');
ok(!vt.includes("root.append(nav"), 'no nav mounted');
ok(st.includes('bar.remove()'), 'source containers deleted after filing');
ok(st.includes('apex235-tools'), 'visible tools well for late modules');
ok(!st.includes('.an-studio-root .an>.an-bar'), 'no hide-legacy CSS');
console.log('PASS anatomy-no-hidden-studio ' + n + '/' + n);
