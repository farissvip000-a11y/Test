// Fariss 2026-12-29: «زر هاتف او تاب بعد اضغطه في حاجة بتحصل ولا ساي»
// Audit: Settings phone/tablet only changed the PDF highlight bar and
// the pressed chip never repainted as selected. Regression gate:
// 1) seg() repaints sel/aria-selected on press, 2) device choice sets
// body[data-device] and persists, 3) CSS gives phone/tablet a real
// visible difference (touch size, font, card padding, grid columns),
// 4) boot restores the saved choice.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'apex-ui-v5419.css'), 'utf8');
const study = readFileSync(join(root, 'apex-study.js'), 'utf8');
const core = readFileSync(join(root, 'apex-core.js'), 'utf8');
let pass = 0;
const ok = (name, cond) => { assert.ok(cond, name); pass++; console.log('PASS', name); };

ok('seg repaints selected chip on press', study.includes("b.classList.toggle('sel', sel)"));
ok('seg updates aria-selected', study.includes("b.setAttribute('aria-selected', String(sel))"));
ok('device choice persists pref', study.includes("await setPref('deviceType', v)"));
ok('device choice sets body dataset', study.includes('document.body.dataset.device = v'));
ok('toast explains the effect', study.includes('وضع الهاتف: أزرار وخط أكبر'));
ok('boot restores saved device', core.includes('document.body.dataset.device = getPrefs().deviceType'));
ok('phone touch 52px', css.includes('body[data-device="phone"]{--device-touch:52px'));
ok('tablet touch 44px', css.includes('body[data-device="tablet"]{--device-touch:44px'));
ok('phone larger font', css.includes('body[data-device="phone"] #view{font-size:17px}'));
ok('tablet denser font', css.includes('body[data-device="tablet"] #view{font-size:15.5px}'));
ok('phone one-column grid on wide', css.includes('body[data-device="phone"] #view .grid{grid-template-columns:1fr!important}'));
ok('tablet multi-column grid on wide', css.includes('repeat(auto-fill,minmax(260px,1fr))'));
console.log(`device-choice-v10: ${pass}/12 PASS`);
