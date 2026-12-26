// v5.410 Fariss: 8 new paired themes (light+dark) over the 11 existing +
// split button in every main section opening the existing split.
// Static checks + WCAG contrast computed from the CSS + DOM-shim behaviour
// of the extracted ensureSplitButton/openSectionSplit (device = UNVERIFIED).
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const read = (f) => readFileSync(root + f, 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

const css = read('apex-v5400.css'), core = read('apex-core.js'),
      study = read('apex-study.js'), idx = read('index.html');
const OLD = ['apex-light','apex-dark','indigo','teal','dark','forest','burgundy','slate','sand','ocean','rose'];
const NEW = ['atlas','graphite','serenity','parchment','tide','lilac','olive-stone','rosewood']
  .flatMap((t) => [t + '-light', t + '-dark']);
const AR = ['الأطلس الأكاديمي','الجرافيت النقي','السكون الطبي','الورق العتيق','المد الهادئ','الليلك الأكاديمي','الحجر الزيتوني','خشب الورد'];

// 1. old 11 untouched, new 16 registered everywhere a theme id must live
for (const id of [...OLD, ...NEW]) {
  ok(core.includes(`'${id}'`), 'core UI_THEMES ' + id);
  ok(css.includes(`data-ui-theme="${id}"`), 'css theme ' + id);
  ok(study.includes(`['${id}'`), 'settings picker ' + id);
  ok(idx.includes(`'${id}'`), 'boot whitelist ' + id);
}
for (const ar of AR) ok(study.includes(ar + ' فاتح') && study.includes(ar + ' داكن'), 'arabic pair ' + ar);
ok(core.includes("ui.endsWith('-dark')"), 'applyTheme paired dark detection');
ok(study.includes("cur.replace(/-(light|dark)$/, '-' + v)"), 'light/dark seg stays inside the pair');
ok(css.includes('"Noto Sans Arabic"') && css.includes('system-ui'), 'one harmonious font');

// 2. every new theme: two colours, pattern, high-contrast text (WCAG)
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const varsOf = (id) => {
  const blocks = [...css.matchAll(new RegExp(`:root\\[data-ui-theme="${id}"\\]\\{([^}]*)\\}`, 'g'))];
  const m = blocks.find((b) => b[1].includes('--bg:'));
  assert(m, 'css block ' + id);
  return Object.fromEntries([...m[1].matchAll(/(--[\w-]+):(#[0-9A-Fa-f]{6})/g)].map((x) => [x[1], x[2]]));
};
let worst = 99;
for (const id of NEW) {
  const v = varsOf(id);
  for (const k of ['--bg','--surface','--text','--text2','--accent','--accent2','--on-accent','--nav-bg','--nav-text'])
    ok(v[k], `${id} has ${k}`);
  ok(v['--accent'] !== v['--accent2'], id + ' two distinct colours');
  ok(css.includes(`:root[data-ui-theme="${id}"] body{background-image:`), id + ' subtle pattern');
  const pairs = [['--text','--bg'],['--text','--surface'],['--text2','--bg'],['--text2','--surface'],
                 ['--on-accent','--accent'],['--nav-text','--nav-bg']];
  for (const [a, b] of pairs) {
    const r = ratio(v[a], v[b]); worst = Math.min(worst, r);
    ok(r >= 4.5, `${id} contrast ${a}/${b} = ${r.toFixed(2)} >= 4.5`);
  }
  ok(ratio(v['--accent2'], v['--surface']) >= 3, id + ' accent2 visible on surface');
}
console.log('worst text contrast:', worst.toFixed(2));

// 3. split button: extracted code against a tiny DOM shim
const start = core.indexOf('function openSectionSplit()');
const end = core.indexOf('\nlet current = null;');
ok(start > 0 && end > start, 'split functions present in core');
ok(core.includes('ensureSplitButton(fresh);'), 'router injects after every section render');
const src = core.slice(start, end);

class El {
  constructor(tag = 'div') { this.tagName = tag.toUpperCase(); this.children = []; this.parent = null;
    this._cls = new Set(); this.attrs = {}; this.textContent = ''; this.title = ''; }
  get className() { return [...this._cls].join(' '); }
  set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get classList() { const s = this._cls; return { add: (c) => s.add(c), remove: (c) => s.delete(c),
    contains: (c) => s.has(c) }; }
  get firstChild() { return this.children[0] || null; }
  appendChild(c) { c.remove(); c.parent = this; this.children.push(c); return c; }
  insertBefore(c, ref) { c.remove(); c.parent = this;
    this.children.splice(Math.max(0, this.children.indexOf(ref)), 0, c); return c; }
  remove() { if (this.parent) { const i = this.parent.children.indexOf(this);
    if (i >= 0) this.parent.children.splice(i, 1); this.parent = null; } }
  setAttribute(k, v) { this.attrs[k] = v; }
  matches(sel) { return sel.split(',').some((s) => s.trim().startsWith('.') &&
    s.trim().slice(1).split('.').every((c) => this._cls.has(c))); }
  querySelector(sel) {
    const parts = sel.trim().split(/\s+/);
    const walk = (el) => { for (const c of el.children) {
      if (parts.length === 1 && c.matches(parts[0])) return c;
      if (parts.length > 1 && c.matches(parts[0])) {
        const inner = c.querySelector(parts.slice(1).join(' ')); if (inner) return inner; }
      const deep = walk(c); if (deep) return deep; } return null; };
    return walk(this);
  }
}
function harness({ inIframe = false } = {}) {
  const view = new El(); view.id = 'view';
  const opened = []; let moCb = null;
  const win = { ApexSplit: { open: (host) => { opened.push(host); host.classList.add('apex-split'); } },
                dispatchEvent: () => {} };
  win.self = win; win.top = inIframe ? {} : win;
  const doc = { getElementById: () => view, createElement: (t) => new El(t),
                fullscreenElement: null, head: new El('head') };
  const MO = class { constructor(cb) { moCb = cb; } observe() {} disconnect() {} };
  const fn = new Function('window', 'document', 'getLang', 'toast', 'MutationObserver', 'Event',
    src + '\nreturn { ensureSplitButton, openSectionSplit };');
  const api = fn(win, doc, () => 'ar', () => {}, MO, class {});
  return { view, opened, api, fireMo: () => moCb && moCb() };
}
const mk = (cls) => { const e = new El(); e.className = cls; return e; };

// section with page-head: button in head, click opens existing split with
// the section as first pane, close restores it untouched
{
  const { view, opened, api, fireMo } = harness();
  const head = mk('page-head'), card = mk('card');
  view.appendChild(head); view.appendChild(card);
  api.ensureSplitButton(view);
  const btn = head.querySelector('.apex-split-open');
  ok(btn && btn.textContent.includes('تقسيم'), 'button visible in page-head');
  api.ensureSplitButton(view);
  ok(head.children.filter((c) => c._cls.has('apex-split-open')).length === 1, 'never duplicated');
  btn.onclick();
  ok(opened.length === 1 && opened[0]._cls.has('doc-split'), 'opens existing ApexSplit on a doc-split host');
  const first = opened[0].children[0];
  ok(first._cls.has('apex-section-split-first') && first.children.includes(head) && first.children.includes(card),
     'current section is the first pane, DOM/state intact');
  opened[0].classList.remove('apex-split'); fireMo(); // ApexSplit.close()
  ok(view.children.includes(head) && view.children.includes(card) && !view.querySelector('.doc-split'),
     'close restores the section exactly');
}
// section without page-head (anatomy/chat): visible pill
{
  const { view, api } = harness();
  view.appendChild(mk('an-root'));
  api.ensureSplitButton(view);
  const btn = view.querySelector('.apex-split-open');
  ok(btn && btn._cls.has('apex-split-float'), 'pill fallback when no page-head');
}
// home hero row + mind-studio bar placements
for (const [wrap, inner] of [['hero', 'row'], ['', 'apex-mindstudio-bar']]) {
  const { view, api } = harness();
  const w = mk(wrap), i = mk(inner); w.appendChild(i); view.appendChild(w);
  api.ensureSplitButton(view);
  ok(i.querySelector('.apex-split-open'), 'button in ' + inner);
}
// reader/player already has its own split button: no second one
{
  const { view, api } = harness();
  view.appendChild(mk('doc-split'));
  api.ensureSplitButton(view);
  ok(!view.querySelector('.apex-split-open'), 'no duplicate over reader/player');
}
// never inside the split second-pane iframe
{
  const { view, api } = harness({ inIframe: true });
  view.appendChild(mk('page-head'));
  api.ensureSplitButton(view);
  ok(!view.querySelector('.apex-split-open'), 'no nesting inside split pane');
}
ok(css.includes('body.apex-split-on .apex-split-open') && css.includes('.apex-split-float'),
   'button hidden while split owns the screen');

console.log('themes-split-v5410 tests:', n, 'PASS');
