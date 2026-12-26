// Audit fixes (screens/buttons/reader/player, no feature loss):
// anatomy #view class/style leak, toast box destroyed by anatomy,
// exam.svg 404, Mind Studio CSP frame-src, player-bar off-screen buttons,
// reader slim head, page-head full-width action, offline banner size/probe.
import assert from 'node:assert'; import fs from 'node:fs';
const r = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const core = r('apex-core.js'), idx = r('index.html'), lib = r('apex-library.js'), css = r('apex-v5400.css');
assert(core.includes('function freshView(view)'));
assert(!core.includes('view.cloneNode(false); view.replaceWith'));
assert(core.includes("box = h('div', { id: 'toasts'"));
assert(core.includes("img = 'empty-generic'"));
assert(idx.includes("frame-src 'self' https:"));
assert(idx.includes('.apb-row{display:flex;align-items:center;gap:4px;flex-wrap:wrap'));
assert(lib.includes("class: 'doc-head'") && lib.includes("class: 'doc-file-only'"));
assert(css.includes('.doc-head{display:flex'));
assert(css.includes('body:has(.doc-file-only) #offline-indicator{display:none!important}'));
assert(css.includes('.page-head .grow{flex:1 1 140px'));
assert(core.includes('__apexProbeOnline();'));
console.log('audit-fix-v5402 PASS');
