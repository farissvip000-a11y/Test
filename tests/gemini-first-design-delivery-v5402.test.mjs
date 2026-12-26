// Gemini-first design flow + Gemini PPT save/download (v5.402 local fix):
// 1) Picking Gemini first then PPT must not dead-end after review: board
//    designs (Muse path) hide, review button opens PPT Studio directly.
// 2) Six-stage delivery status updates LIVE (subscribe), retry-save/download
//    reuse the built file — generation/build never repeat, no key re-spent.
// 3) Verify uses the dynamic expected slide count in the real wiring.
// 4) Build failure is classified as build, not save, in apex-ai preview.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const gen = read('apex-generate.js'), ai = read('apex-ai.js');

/* ---- source guards: generate routing + honest design step ---- */
ok(gen.includes("curKind === 'ppt' && curProvider === 'gemini'"), 'gemini+ppt branch exists');
/* v5.405 Fariss: complete PPT is Muse-only — Gemini tile hidden, no studio routing */
ok(gen.includes("ppt: { muse: 'file', gemini: null }"), 'CAP ppt gemini null (Muse-only)');
ok(!gen.includes('افتح PPT Studio بجيمني'), 'no Gemini studio routing button');
ok(!gen.includes('PPT Studio داخل هذه الصفحة أسفل الأنواع'), 'stale directions gone');
ok(gen.includes("curProvider !== 'gemini') ? 'flex' : 'none'"), 'board designs hidden for Gemini');
ok(gen.includes('PPT الكامل لزولاي فقط'), 'review summary honest: complete PPT Muse-only');
ok(ai.includes('expectedSlides: () => picked().length'), 'dynamic expected count wired');
ok(ai.includes("dst.build.status === 'failed'"), 'phase derived from delivery state');
ok(!ai.includes("phase = 'save'; rec = await d.save()"), 'build failure no longer mislabelled save');
ok(ai.includes('savedKey = deliveryForKey'), 'saved key = built-for key, not mid-save edits');

/* ---- load pptx writer + JSZip (real PPTX bytes) ---- */
const vmod = { exports: {} };
new Function('module', 'exports', 'window', 'self', read('apex-vendor.js'))(vmod, vmod.exports, {}, {});
const JSZip = vmod.exports;
const registry = {};
new Function('__d', '__r', read('apex-pptx.js'))(registry, () => { throw new Error('unexpected __r'); });
const pw = {}; registry['js/services/pptx-writer.js'](pw);
const deck = [
  { layout: 'title', title: 'Upper Limb', subtitle: 'تشريح', notes: '' },
  { layout: 'bullets', title: 'Bones', bullets: ['Humerus', 'Radius'], notes: '', pg: [1] },
];
let genCalls = 0; const generate = async () => { genCalls++; return deck; };

/* ---- live subscribe: every stage transition reaches listeners ---- */
{
  const c = { build: 0, save: 0, download: 0 };
  const seen = [];
  const d = pw.createPptDelivery({
    fileName: 'Upper Limb - Gemini.pptx', JSZip, expectedSlides: () => deck.length,
    build: async (sl) => { c.build++; return pw.buildPptx(sl, { JSZip, allowNoStudio: true, templateMode: 'F', title: 'Upper Limb', logo: true }); },
    save: async (f) => { c.save++; if (c.save === 1) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } return { id: 'doc1', fileName: f.name }; },
    register: async (rec) => rec,
    download: async () => { c.download++; if (c.download === 1) throw new Error('gesture lost'); return true; },
  });
  const unsub = d.subscribe((snap) => seen.push(snap.done.join(',') + '|' + snap.failed.join(',')));
  d.acceptResponse(await generate(), 'Upper Limb - Gemini.pptx');
  await assert.rejects(d.save(), /quota/); n++;
  ok(seen.some((s) => s.includes('save')), 'listener saw save failure live (no manual refresh)');
  const rec = await d.retry('save');
  ok(rec.id === 'doc1' && c.build === 1 && c.save === 2, 'retry-save reused built file');
  await assert.rejects(d.download(), /gesture/); n++;
  await d.retry('download');
  ok(c.download === 2 && c.build === 1, 'retry-download reused same file');
  ok(genCalls === 1, 'generation ran once — retries never regenerated / spent key');
  ok(d.state().done.length === 6, 'all six stages done');
  const before = seen.length; unsub();
  d.invalidate();
  ok(seen.length === before, 'unsubscribe stops updates');
}

/* ---- dynamic expected count: mismatch stops at verify, never saves ---- */
{
  let saveCalls = 0, expected = 5;
  const d = pw.createPptDelivery({
    fileName: 'x.pptx', JSZip, expectedSlides: () => expected,
    build: async (sl) => pw.buildPptx(sl, { JSZip, allowNoStudio: true, templateMode: 'F', title: 't' }),
    save: async () => { saveCalls++; return { id: 'x' }; },
    register: async (r) => r,
  });
  d.acceptResponse(deck, 'x.pptx');
  await assert.rejects(d.save(), /لا يطابق المتوقع/); n++;
  ok(d.state().stages.verify.status === 'failed' && saveCalls === 0, 'count mismatch caught at verify');
  expected = 2; // user unticked slides: same delivery, retry without rebuild/regeneration
  const rec = await d.retry('save');
  ok(rec.id === 'x' && saveCalls === 1, 'retry after fixing expectation saves once');
}

/* ---- studio status box updates itself via subscribe (fake DOM) ---- */
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parent = null;
    this.className = ''; this.style = {}; this.attrs = {}; this._text = ''; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; }
  append(...nodes) { for (const x of nodes.flat()) { if (x == null || x === false) continue;
    const node = x.nodeType ? x : (() => { const t = new El('#text'); t._text = String(x); t.nodeType = 3; return t; })();
    node.parent = this; this.children.push(node); } }
  appendChild(x) { this.append(x); return x; }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(type, fn) { (this._ls ||= {})[type] = [...(this._ls[type] || []), fn]; }
  click() { (this._ls?.click || []).forEach((f) => f({ target: this })); }
  querySelectorAll() { return []; }
  querySelector() { return null; }
}
El.prototype.nodeType = 1;
const descendants = (el, out = []) => { for (const c of el.children) { out.push(c); descendants(c, out); } return out; };
const documentFake = { documentElement: { lang: 'ar' }, head: new El('head'), body: new El('body'),
  createElement: (t) => new El(t),
  createTextNode: (t) => { const e = new El('#text'); e._text = String(t); e.nodeType = 3; return e; },
  getElementById: () => null, querySelectorAll: () => [] };
const windowFake = { confirm: () => true, addEventListener() {} };
const storage = new Map();
globalThis.window = windowFake; globalThis.document = documentFake;
globalThis.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) };
globalThis.requestAnimationFrame = (fn) => fn();
globalThis.MutationObserver = class { observe() {} disconnect() {} };
new Function('window', 'document', 'localStorage', 'MutationObserver', 'requestAnimationFrame',
  read('apex-ppt-studio.js'))(windowFake, documentFake, globalThis.localStorage,
  globalThis.MutationObserver, globalThis.requestAnimationFrame);
const PS = windowFake.ApexPptStudio;
{
  const c = { build: 0, save: 0 };
  const d = pw.createPptDelivery({ fileName: 'ui.pptx', JSZip, expectedSlides: () => 2,
    build: async (sl) => { c.build++; return pw.buildPptx(sl, { JSZip, allowNoStudio: true, templateMode: 'F', title: 't' }); },
    save: async () => { c.save++; if (c.save === 1) throw new Error('quota'); return { id: 'ui1' }; },
    register: async (r) => r });
  d.acceptResponse(deck, 'ui.pptx');
  const host = new El('div'); documentFake.body.append(host);
  PS.mountDeliveryStatus(host, d); // NOTE: no manual refresh anywhere below
  await assert.rejects(d.save(), /quota/); n++;
  const retryBtn = descendants(host).find((e) => e.getAttribute && e.getAttribute('data-retry') === 'save');
  ok(retryBtn, 'retry-save button appeared by itself after failure');
  const saveRow = descendants(host).find((e) => e.getAttribute && e.getAttribute('data-stage') === 'save');
  ok(saveRow.getAttribute('data-status') === 'failed', 'save row shows failed live');
  retryBtn.click();
  await new Promise((r) => setTimeout(r, 40));
  const regRow = descendants(host).find((e) => e.getAttribute && e.getAttribute('data-stage') === 'register');
  ok(regRow.getAttribute('data-status') === 'done' && c.build === 1, 'box shows register done, no rebuild');
  ok(genCalls === 1, 'still no regeneration');
}

console.log(`gemini-first-design-delivery-v5402 PASS ${n}/${n}`);
