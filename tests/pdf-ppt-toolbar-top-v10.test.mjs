// Fariss 2026-12-29: «ارفع شريط الأدوات لي فوق في PDF وPPT».
// Toolbar/tools-strip/reader handle dock in flow at viewer TOP,
// content below them, highlight bar under content; split controls top too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'apex-ui-v5419.css'), 'utf8');
const split = readFileSync(join(root, 'apex-split.js'), 'utf8');
let pass = 0;
const ok = (name, cond) => { assert.ok(cond, name); pass++; console.log('PASS', name); };

const orderOf = (sel) => {
  const i = css.indexOf(sel);
  assert.ok(i >= 0, 'selector present: ' + sel);
  const m = css.slice(i, i + 400).match(/order:(\d+)/);
  assert.ok(m, 'order set: ' + sel);
  return Number(m[1]);
};

for (const v of ['.pdf-viewer', '.ppt-viewer']) {
  ok(v + ' tools strip at top', orderOf(v + '>.pdf-tools-strip') === 0);
  ok(v + ' reader handle above toolbar', orderOf(v + '>.rd-float') === 1);
  ok(v + ' toolbar above content', orderOf(v + '>.pdf-bar') === 2);
}
ok('pdf body below toolbar', orderOf('.pdf-viewer>.pdf-body') === 5);
ok('ppt body below toolbar', orderOf('.ppt-viewer>.ppt-body') === 5);
ok('highlight bar under content', orderOf('.pdf-viewer>.pdf-hlbar') === 6);
ok('toolbar border is bottom edge', /\.pdf-viewer>\.pdf-bar,\.ppt-viewer>\.pdf-bar\{[^}]*border-bottom:1px/.test(css));
ok('toolbar no bottom safe-area padding', !/\.pdf-viewer>\.pdf-bar,\.ppt-viewer>\.pdf-bar\{[^}]*safe-area-inset-bottom/.test(css));
ok('split controls fixed at top', /apex-split-controls[^\n]*position:fixed;top:0/.test(split));
ok('split controls not fixed at bottom', !/apex-split-controls[^\n]*position:fixed;bottom:0/.test(split));
ok('no floating toolbar introduced', !/\.pdf-viewer>\.pdf-bar,\.ppt-viewer>\.pdf-bar\{[^}]*position:(fixed|absolute)/.test(css));

console.log(`pdf-ppt-toolbar-top-v10: ${pass}/${pass} PASS`);
