// v5.376 functional DOM-stub test: fullscreen hides everything, one button restores.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const src = readFileSync(new URL('../apex-split.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); ok ? pass++ : fail++; };

class El {
  constructor(tag) { this.tagName = (tag || 'div').toUpperCase(); this.children = []; this.parentElement = null;
    this.className = ''; this.dataset = {}; this.style = {}; this.attrs = {};
    const self = this;
    this.classList = { _s: new Set(),
      add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
      contains(c) { return this._s.has(c); },
      toggle(c, force) { if (force === undefined) force = !this._s.has(c); force ? this._s.add(c) : this._s.delete(c); return force; } };
  }
  appendChild(c) { c.parentElement = this; this.children.push(c); return c; }
  append(...cs) { cs.forEach((c) => this.appendChild(c)); }
  remove() { if (this.parentElement) { const i = this.parentElement.children.indexOf(this); if (i >= 0) this.parentElement.children.splice(i, 1); this.parentElement = null; } }
  setAttribute(k, v) { this.attrs[k] = v; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
}
const handlers = {};
const body = new El('body');
const documentStub = {
  documentElement: { lang: 'ar' }, head: new El('head'), body,
  fullscreenElement: null,
  createElement: (tag) => new El(tag),
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: (ev, fn) => { handlers[ev] = fn; },
};
const windowStub = { innerHeight: 800, innerWidth: 400, dispatchEvent: () => true };
windowStub.top = windowStub; windowStub.self = windowStub;
const ctx = vm.createContext({
  window: windowStub, document: documentStub, Element: El,
  MutationObserver: class { observe() {} disconnect() {} },
  localStorage: { getItem: () => null, setItem: () => {} },
  addEventListener: () => {}, requestAnimationFrame: (fn) => fn(),
  Event: class { constructor(type) { this.type = type; } },
  console, setTimeout, clearTimeout,
});
vm.runInContext(src, ctx);
t('script loads, ApexSplit exported', !!windowStub.ApexSplit && typeof windowStub.ApexSplit.syncFsClean === 'function');
t('no clean class before fullscreen', !body.classList.contains('apex-fs-clean'));

// enter fullscreen on a reader host
const host = new El('div');
documentStub.fullscreenElement = host;
handlers.fullscreenchange();
t('entering fullscreen hides everything (clean class)', body.classList.contains('apex-fs-clean'));
const btn = host.children.find((c) => c.className === 'apex-fs-restore');
t('exactly one restore button inside fullscreen element', !!btn && host.children.filter((c) => c.className === 'apex-fs-restore').length === 1);
t('button labelled show-buttons', btn && btn.title === 'إظهار الأزرار');

// tap it: buttons come back, still fullscreen
btn.onclick({ stopPropagation() {} });
t('tap brings buttons back', !body.classList.contains('apex-fs-clean'));
t('button now labelled hide-buttons', btn.title === 'إخفاء الأزرار');
// tap again: clean again
btn.onclick({ stopPropagation() {} });
t('second tap hides again', body.classList.contains('apex-fs-clean'));

// leave fullscreen: everything restored, button gone
documentStub.fullscreenElement = null;
handlers.fullscreenchange();
t('leaving fullscreen removes clean class', !body.classList.contains('apex-fs-clean'));
t('leaving fullscreen removes restore button', !host.children.some((c) => c.className === 'apex-fs-restore'));

// re-enter: starts clean again even though last state was clean-shown toggling
documentStub.fullscreenElement = host;
handlers.fullscreenchange();
t('re-entering fullscreen starts clean', body.classList.contains('apex-fs-clean'));

console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
