// v5.309 design-consistency batch (ChatGPT atlas report 2026-12-22).
// Static + headless checks: unified tokens, 5 button types, one icon
// language, 3 card levels, floating stack, compact update pill, long-form
// bottom sheet with sticky save/cancel, states, responsiveness, and no
// regression to readers/offline/identity.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const R = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const css = R('apex-design.css'), js = R('apex-design-system.js'),
  idx = R('index.html'), core = R('apex-core.js'), sw = R('service-worker.js'),
  study = R('apex-study.js'), gen = R('scripts/gen-precache.mjs');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* version + load order + offline */
ok(sw.includes("SW_VERSION = '5.309'"), 'SW 5.309');
ok(study.includes("APP_VERSION = '5.309'"), 'APP_VERSION 5.309');
ok(idx.includes('apex-design.css?v=5.309'), 'design css v5.309');
ok(idx.includes('apex-design-system.js?v=5.309'), 'design js v5.309');
ok(idx.indexOf('apex-design.css') > idx.indexOf('apex-controls-max.css'), 'design css loads last');
ok(idx.indexOf('apex-design-system.js') > idx.indexOf('apex-features100.js'), 'design js loads last');
ok(gen.includes("'./apex-design-system.js'"), 'design js precached (offline)');
ok(sw.includes('./apex-design-system.js'), 'design js in SW precache manifest');
ok(sw.includes('./apex-design.css'), 'design css in SW precache manifest');

/* identity preserved */
for (const c of ['#6948CC', '#25334A']) ok(css.includes(c), 'identity colour ' + c);
ok(idx.includes('dir="rtl"'), 'RTL preserved');

/* tokens */
for (const t of ['--ds-sp-7', '--ds-r-pill', '--ds-elev-1', '--ds-elev-2', '--ds-elev-3',
  '--ds-z-fab', '--ds-z-update', '--ds-fab-base', '--ds-fab-slot-1', '--ds-fab-slot-2',
  '--ds-content-clear']) ok(css.includes(t), 'token ' + t);

/* five button types + aliases + sizes + states */
for (const s of ['body .btn.primary', 'body .btn.pri', 'body .btn.secondary',
  'body .btn.ghost', 'body .btn.tertiary', 'body .btn.danger', 'body .btn.icon',
  'body .btn.small', 'body .btn.lg', 'body .btn.block', 'body .btn:disabled',
  ':focus-visible']) ok(css.includes(s), 'button ' + s);
ok(css.includes('.btn.is-loading::after'), 'button loading spinner');
ok(css.includes('min-height:48px'), '48px default touch target');

/* one icon language */
for (const s of ['svg.ic{', 'svg.ic.ic-sm', 'svg.ic.ic-lg', '.ic-emoji', 'stroke-width:1.9'])
  ok(css.includes(s), 'icon ' + s);
ok(js.includes("setAttribute('aria-label'"), 'icon-only buttons named');
ok(js.includes('ic-emoji'), 'emoji icons normalized');

/* three card levels */
for (const s of ['.card.flat', '.card.level-1', '.card.level-2', '.card.raised', '.card.level-3'])
  ok(css.includes(s), 'card ' + s);

/* floating stack: every competitor has a slot, dialogs hide the stack */
for (const s of ['#zb-boot-fab', '#apex-ai-fab', '.a233-launch', '#apex-f100-btn',
  '.fp-root', '.axo-mini', 'body:has(.modal-back) #apex-f100-btn'])
  ok(css.includes(s), 'floating ' + s);
ok(css.includes('var(--ds-fab-slot-2)'), 'excellence pill slot 2');
ok(css.includes('#main{padding:28px 32px var(--ds-content-clear)'), 'content protection distance');

/* compact dismissible update pill, handshake untouched */
for (const s of ['#apex-update-banner', '#apex-updated-note', '#zb-sw-update', '.apex-update-x'])
  ok(css.includes(s), 'update pill ' + s);
ok(core.includes('apex-update-x') && core.includes('later'), 'core pill dismiss = later');
ok(core.includes("postMessage({ type: 'apex-skip-waiting' })"), 'update accept unchanged');
ok(core.includes('600000'), 'later re-show unchanged');
ok(!core.includes("bottom: '76px'"), 'big bottom update bar gone');
ok(js.includes('zb-sw-update') && js.includes('stopPropagation'), 'zb pill dismiss without reload');

/* long forms: bottom sheet + sticky save/cancel + groups */
for (const s of ['.modal .actions,.form-actions', 'position:sticky',
  '@media(max-width:640px)', 'border-radius:24px 24px 0 0', '.modal::before',
  '.field-group', 'details.field-more', '.field-row', 'max-height:92dvh'])
  ok(css.includes(s), 'sheet/form ' + s);
ok(core.includes("class: 'actions form-actions'"), 'modal actions sticky');
ok(core.includes("'aria-label': title"), 'dialog labelled');
ok(js.includes('is-long'), 'long modal marked');

/* states */
for (const s of ['.ds-state--empty', '.ds-state--error', '.ds-state--success',
  '.ds-state--loading', '.ds-skel-line::after', '@keyframes ds-shimmer'])
  ok(css.includes(s), 'state ' + s);

/* responsiveness: small phone / tablet portrait+landscape / desktop / short */
for (const s of ['@media(max-width:380px)', 'orientation:portrait',
  'max-width:1250px', '@media(min-width:1400px)', 'max-height:520px',
  'prefers-reduced-motion', '@media print'])
  ok(css.includes(s), 'responsive ' + s);

/* navigation + sections */
for (const s of ['.nav-item.active::before', '#bottomnav button.active',
  '.page-head', '.dash-sec', '.section-title', '.q-opt', '.fc-card', '.hero{'])
  ok(css.includes(s), 'nav/section ' + s);

/* readers preserved: compact toolbar exception, no canvas restyle */
ok(css.includes('body .pdf-bar .btn'), 'reader toolbar exception kept');
ok(!/\.pdf-page\s*\{[^}]*background/.test(css.split('v5.309')[1] || ''), 'pdf page untouched by v5.309 layer');

/* headless: ApexDesign state builders */
const sandbox = { window: {}, document: undefined, module: { exports: {} } };
new Function('window', 'document', 'module', js)(sandbox.window, undefined, sandbox.module);
const D = sandbox.module.exports;
ok(D.version === '5.309', 'ApexDesign version');
ok(D.emptyHTML({ title: 'فارغ' }).includes('ds-state--empty'), 'empty state');
ok(D.errorHTML({ title: 'خطأ' }).includes('role="alert"'), 'error state role');
ok(D.successHTML({ title: 'تم' }).includes('ds-state--success'), 'success state');
ok(D.loadingHTML({ title: '…' }).includes('aria-busy="true"'), 'loading state busy');
ok(D.skeletonHTML(3).match(/ds-skel-line/g).length === 3, 'skeleton lines');
ok(D.stateHTML({ title: '<script>' }).includes('&lt;script&gt;'), 'state HTML escaped');
ok(D.stateHTML({ kind: 'bogus' }).includes('ds-state--empty'), 'unknown kind falls back');

console.log('design-system-v5309: ' + n + '/' + n + ' PASS');
