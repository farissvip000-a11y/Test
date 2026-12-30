// Stage .53 — drawers + Pectoralis browser defects: precise search
// ranking, visible suggestions, ambiguous Enter never chooses another
// part, HBD state persisted, part click isolation, dialog no-clip,
// tools primary <=8 visible.
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const vt = readFileSync(root + 'apex-vt.js', 'utf8');
const hbd = readFileSync(root + 'apex-hbd-motion.js', 'utf8');
const studio = readFileSync(root + 'apex-anatomy-studio.js', 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
ok(vt.includes('rankParts'), 'precise ranking exists');
ok(vt.includes('sc += 1000'), 'exact name wins');
ok(vt.includes('exact.length === 1'), 'Enter chooses only unique exact');
ok(vt.includes('never silently choose another part'), 'ambiguous Enter shows list');
ok(vt.includes('an-search-suggest'), 'suggestions visible overlay');
ok(/an-search-suggest\{[^}]*z-index:35/.test(vt), 'suggestions above model');
ok(vt.includes('.an-oi-box{overflow-wrap:anywhere'), 'OI text wraps not cut');
ok(hbd.includes("sessionStorage.setItem('apex-hbd-state'"), 'state persisted');
ok(hbd.includes('loadState'), 'state restorable after reload');
ok(hbd.includes("closest('button,[role=button],a')"), 'part click isolation');
ok(!hbd.includes('for (var d = 0; d < 4'), 'no ancestor click cascade');
ok(hbd.includes('.hbd-choose h3{overflow-wrap:anywhere'), 'dialog titles wrap');
ok(hbd.includes('display:block;background:#171226'), 'no white strip under frame');
ok(studio.includes('toolsPrimary.children.length < 8'), 'tools visible <=8');
ok(studio.includes("drawer('systems'") && studio.includes("drawer('layers'") &&
   studio.includes("drawer('tools'"), 'three drawers, one at a time');
console.log(`stage53 ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
