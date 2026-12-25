import assert from 'node:assert';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../apex-design.css', import.meta.url), 'utf8');
// Boot splash must not rely on inset shorthand (Chrome <87 ignores it,
// leaving a colored side strip with the logo — Huawei Y6 symptom).
assert.match(html, /id="boot" style="position:fixed;top:0;right:0;bottom:0;left:0;/);
assert.ok(html.indexOf('apex-compat.js') < html.indexOf('apex-controls-max.js'), 'compat loads first');
assert.match(html, /حدّث Chrome/, 'Arabic boot error guard present');
assert.match(css, /@supports not \(height:100dvh\)/, 'dvh fallback present');
for (const f of ['apex-core.js','apex-library.js','apex-study.js','apex-ai.js','apex-vt.js']) {
  const src = fs.readFileSync(new URL('../'+f, import.meta.url), 'utf8');
  assert.ok(!/\?\.(?!\d)|\?\?|\|\|=|&&=/.test(src), f + ' transpiled for Chrome 70');
}
console.log('y6-compat: PASS');
