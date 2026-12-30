// Fariss video 2026-12-30: tray buttons highlighted but drawers never
// opened (systems ~0.5-2.5s, layers ~3-4s, tools ~4.5-6s, no drawer).
// Root: body.apex-hbd-open hid .an-drawer with display:none and the class
// stuck after the HBD panel was removed by a studio rebuild (not its close
// button). Hiding must derive from panel presence, never a stale class.
// Also: ChatGPT organisation plan caps + one-panel owner + deferred paints.
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const hbd = readFileSync(root + 'apex-hbd-motion.js', 'utf8');
const studio = readFileSync(root + 'apex-anatomy-studio.js', 'utf8');
const v238 = readFileSync(root + 'apex-v5238.js', 'utf8');
const ui = readFileSync(root + 'apex-ui-v5419.css', 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
ok(hbd.includes('body:has(#apex-hbd-panel) .an-drawer{display:none!important}'), 'drawer hiding derives from panel presence');
ok(!hbd.includes('body.apex-hbd-open .an-drawer'), 'no stuck-class drawer hiding');
ok(studio.includes("classList.remove('apex-hbd-open')"), 'tray clears stale class defensively');
ok(v238.includes("n.closest('[hidden]')"), 'card in hidden panel not counted visible');
ok(v238.includes('anyVisible && !ui.panel.hidden'), 'sync never closes drawer under hidden panel');
ok(studio.includes('requestAnimationFrame(function () { if (drawers[id].hidden) return;'), 'drawer paints before heavy painters');
ok(studio.includes('layVisCache'), 'layers paint scans parts once');
ok(ui.includes('ChatGPT organisation plan'), 'plan section present');
ok(ui.includes('max-height:20dvh!important') && ui.includes('max-height:30dvh!important') && ui.includes('max-height:22dvh!important'), 'phone portrait caps explore/study/move');
ok(ui.includes('--an-side:minmax(220px,32vw)'), 'phone landscape side panel 26-34%');
ok(ui.includes('--an-side:340px') && ui.includes('--an-side:300px'), 'tablet landscape/portrait side panels');
ok(ui.includes(':has(>.an-drawer:not([hidden]))>.apex238-panel{display:none!important}'), 'one panel owner');
console.log(`tray-stuck-hbd ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
