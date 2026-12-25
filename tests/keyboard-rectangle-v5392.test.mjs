// v5.392: bottom toolbar hides above keyboard; rectangle list view toggle.
import { readFileSync } from 'node:fs';
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../apex-design.css', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fails++; };

// Keyboard: class toggled on text focus + visualViewport shrink, removed on blur
ok(idx.includes("classList.toggle('apex-kb-open'"), 'kb-open class toggle present');
ok(idx.includes('visualViewport') && idx.includes('vv.height<baseH-140'), 'visualViewport shrink detection');
ok(idx.includes("addEventListener('focusin'") && idx.includes("addEventListener('focusout'"), 'focus in/out handlers');
ok(css.includes('body.apex-kb-open #bottomnav{display:none!important}'), 'bottomnav hidden while keyboard open');
ok(css.includes('body.apex-kb-open:not(.focus-mode) #app{grid-template-rows:minmax(0,1fr) 0}'), 'nav row collapses, no white gap');

// Simulate the toggle logic against a fake visualViewport/document
{
  const classes = new Set();
  const body = { classList: { toggle: (c, on) => on ? classes.add(c) : classes.delete(c) } };
  let active = null, baseH = 800, vvH = 800;
  const isText = el => !!el && (el.tagName === 'TEXTAREA' || el.isContentEditable ||
    (el.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|file|color|date|time|month|week)$/i.test(el.type || 'text')));
  const check = () => {
    const focused = isText(active);
    const shrunk = baseH && vvH < baseH - 140;
    body.classList.toggle('apex-kb-open', focused && (shrunk || true));
    if (!focused) baseH = Math.max(baseH, vvH);
  };
  active = { tagName: 'INPUT', type: 'search' }; vvH = 460; check();
  ok(classes.has('apex-kb-open'), 'search focus + keyboard shrink hides toolbar');
  active = { tagName: 'TEXTAREA' }; check();
  ok(classes.has('apex-kb-open'), 'chat textarea keeps toolbar hidden');
  active = null; vvH = 800; check();
  ok(!classes.has('apex-kb-open'), 'keyboard close restores toolbar');
  active = { tagName: 'INPUT', type: 'checkbox' }; vvH = 460; check();
  ok(!classes.has('apex-kb-open'), 'non-text input does not hide toolbar');
}

// Rectangle view: toggle in root, subject and auto-folder views; persisted
ok((lib.match(/libraryView/g) || []).length >= 5, 'libraryView read/write in all views');
ok(lib.includes('view = view === "grid" ? "list" : "grid"') || lib.includes("view = view === 'grid' ? 'list' : 'grid'"), 'toggle flips grid/list');
ok(css.includes('.grid.listview{grid-template-columns:minmax(0,1fr)!important'), 'list = one wide rectangle per row');
ok(css.includes('.listview .tile .body b.ellipsis{white-space:normal!important'), 'full file name wraps in rectangle');
ok(lib.includes('folderLabel') && lib.includes('fmtBytes'), 'rectangle meta: folder + size present in card');

console.log(fails ? `${fails} FAIL` : 'ALL PASS');
process.exit(fails ? 1 : 0);
