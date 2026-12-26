// design-meeting-v5401-studio.test.mjs — PPT Studio organized workspace
// (4 groups, no option lost) + Gemini PPT delivery pipeline (6 separate
// stages: response/build/verify/save/register/download; retrying save or
// download never regenerates, never spends the key, never duplicates).
// Pure Node: fake DOM for the studio module, real PPTX bytes for delivery.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

/* ---------- load pptx writer + JSZip ---------- */
const vendor = readFileSync(new URL('../apex-vendor.js', import.meta.url), 'utf8');
const vmod = { exports: {} };
new Function('module', 'exports', 'window', 'self', vendor)(vmod, vmod.exports, {}, {});
const JSZip = vmod.exports;
ok(typeof JSZip === 'function', 'JSZip loaded');
const registry = {};
new Function('__d', '__r', readFileSync(new URL('../apex-pptx.js', import.meta.url), 'utf8'))(registry, () => { throw new Error('unexpected __r'); });
const pw = {}; registry['js/services/pptx-writer.js'](pw);
ok(typeof pw.createPptDelivery === 'function', 'createPptDelivery exported');
ok(pw.PPT_DELIVERY_STAGES.map((s) => s.id).join(',') === 'response,build,verify,save,register,download', 'six separate stages');

/* ---------- fake DOM (just enough for apex-ppt-studio.js) ---------- */
function matchSimple(el, sel) {
  sel = sel.trim();
  const not = sel.match(/:not\(\[([^\]]+)\]\)/);
  if (not) { if (el.getAttribute(not[1]) != null) return false; sel = sel.replace(not[0], ''); }
  const attr = sel.match(/\[([\w-]+)(?:=(?:"([^"]*)"|([^\]]+)))?\]/);
  if (attr) {
    const v = el.getAttribute(attr[1]);
    const want = attr[2] != null ? attr[2] : attr[3];
    if (v == null || (want != null && v !== want)) return false;
    sel = sel.replace(attr[0], '');
  }
  const cls = sel.match(/\.([\w-]+)/);
  if (cls) { if (!(' ' + el.className + ' ').includes(' ' + cls[1] + ' ')) return false; sel = sel.replace(cls[0], ''); }
  if (sel && el.tagName !== sel.toUpperCase()) return false;
  return true;
}
function descendants(el, out = []) { for (const c of el.children) { out.push(c); descendants(c, out); } return out; }
class El {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.children = []; this.parent = null;
    this.className = ''; this.style = {}; this.attrs = {}; this._text = '';
    this.value = ''; this.checked = false; this.disabled = false; this.hidden = false; this.open = false;
  }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; }
  append(...nodes) { for (const x of nodes.flat()) { if (x == null || x === false) continue;
    const node = x.nodeType ? x : (() => { const t = new El('#text'); t._text = String(x); t.nodeType = 3; return t; })();
    if (node.parent) node.parent.children = node.parent.children.filter((c) => c !== node);
    node.parent = this; this.children.push(node); } }
  appendChild(x) { this.append(x); return x; }
  insertBefore(node, ref) { if (node.parent) node.parent.children = node.parent.children.filter((c) => c !== node);
    node.parent = this; const i = this.children.indexOf(ref);
    if (i < 0) this.children.push(node); else this.children.splice(i, 0, node); return node; }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(type, fn) { (this._ls ||= {})[type] = [...(this._ls[type] || []), fn]; }
  click() { (this._ls?.click || []).forEach((f) => f({ target: this, stopPropagation() {} })); }
  querySelectorAll(sel) {
    const parts = sel.split(/\s+/);
    let pool = descendants(this);
    for (const part of parts) pool = pool.filter((el) => matchSimple(el, part) || descendants(el).some((d) => matchSimple(d, part)));
    // keep only elements matching the last part, in document order
    return pool.filter((el) => matchSimple(el, parts[parts.length - 1]));
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
El.prototype.nodeType = 1;
const documentFake = {
  documentElement: { lang: 'ar' }, head: new El('head'), body: new El('body'), activeElement: null,
  createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e._text = String(t); e.nodeType = 3; return e; },
  getElementById: () => null,
  querySelectorAll: (sel) => documentFake.body.querySelectorAll(sel),
};
const windowFake = { confirm: () => true, addEventListener() {} };
const storage = new Map();
globalThis.window = windowFake; globalThis.document = documentFake;
globalThis.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) };
globalThis.requestAnimationFrame = (fn) => fn();
globalThis.MutationObserver = class { observe() {} disconnect() {} };
windowFake.document = documentFake;
new Function('window', 'document', 'localStorage', 'MutationObserver', 'requestAnimationFrame',
  readFileSync(new URL('../apex-ppt-studio.js', import.meta.url), 'utf8'))(
  windowFake, documentFake, globalThis.localStorage, globalThis.MutationObserver, globalThis.requestAnimationFrame);
const PS = windowFake.ApexPptStudio;
ok(PS && PS.organizeWorkspace && PS.mountDeliveryStatus, 'studio exports workspace + delivery status');
ok(PS.WORKSPACE_GROUPS.map((g) => g.id).join(',') === 'source,design,preserve,advanced', 'four groups in order');
ok(PS.WORKSPACE_GROUPS.map((g) => g.ar).join('|').includes('المصدر والمحتوى')
  && PS.WORKSPACE_GROUPS[2].ar.includes('الحفاظ على المصدر'), 'Arabic group names');

/* ---------- editor: 4 groups, every old control present exactly once ---------- */
const slides = [
  { layout: 'title', title: 'القلب', subtitle: 'تشريح', notes: 'ملاحظة', pg: [3], citations: [{ label: 'Sameh p.3' }] },
  { layout: 'bullets', title: 'الحجرات', bullets: ['أذين', 'بطين'], notes: '' },
];
const host = new El('div'); documentFake.body.append(host);
let draftSaved = 0;
PS.mountEditor(host, { slides, getFontScale: () => 1.3, setFontScale() {}, onChange() {}, onSaveDraft: () => draftSaved++ });
const groups = host.querySelectorAll('[data-aps-group]');
ok(groups.map((g) => g.getAttribute('data-aps-group')).join(',') === 'source,design,preserve,advanced', 'editor groups');
const allText = host.textContent;
for (const label of ['تراجع', 'إعادة', 'شريحة', 'تكرار', 'حذف', 'خط العرض', 'حفظ مسودة', 'العنوان',
  'النص (سطر لكل نقطة)', 'ملاحظات المتحدث', 'خط متقدم', 'نص أتخن', 'المحاذاة', 'لون النص', 'لون العنوان'])
  ok(allText.includes(label), 'editor keeps option: ' + label);
ok(host.querySelectorAll('input[type=checkbox]').length >= slides.length + 1, 'keep checkboxes + bold kept');
ok(host.querySelectorAll('input[type=range]').length === 3, 'three font sliders kept');
ok(host.querySelectorAll('textarea').length === 2, 'body + notes textareas kept');
const srcInfo = host.querySelector('[data-aps-source-info]');
ok(srcInfo && srcInfo.textContent.includes('2 / 2') && srcInfo.textContent.includes('Sameh p.3'), 'preserve group shows source/citations honestly');
const byGroup = Object.fromEntries(groups.map((g) => [g.getAttribute('data-aps-group'), g.textContent]));
ok(byGroup.source.includes('تكرار') && byGroup.design.includes('خط العرض')
  && byGroup.preserve.includes('حفظ مسودة') && byGroup.advanced.includes('تراجع'), 'controls in their groups');
const draftBtn = descendants(host).find((e) => e.tagName === 'BUTTON' && e.textContent.includes('حفظ مسودة'));
draftBtn.click(); ok(draftSaved === 1, 'draft save still wired');

/* ---------- organizeWorkspace on an aiSlides-shaped form: nothing lost ---------- */
const h = (tag, cls, text, kids = []) => { const e = new El(tag); if (cls) e.className = cls; if (text) e._text = text; e.append(...kids); return e; };
const field = (label, control) => h('div', 'field', '', [h('label', '', label), control]);
const docSel = h('select'); const topicOpt = h('option', '', 'موضوع (بدون ملف)'); topicOpt.setAttribute('value', '__topic__');
docSel.append(topicOpt, h('option', '', 'Upper Limb.pdf')); docSel.value = '__topic__';
const sourceField = field('المصدر', docSel);
const topicBox = field('الموضوع', h('input'));
const basics = h('div', 'ppt-basics', '', [field('عدد الشرائح', h('select')), field('اللغة', h('select'))]);
const profBox = h('label', 'ppt-check ppt-prof', '⭐ وضع احترافي (معيار الاجتماع)');
const designGrid = h('div', 'ppt-design', '', [field('قالب PPT Studio', h('select')), field('التصميم', h('select')), field('حجم الخط', h('select'))]);
const pathNote = h('div', 'small muted', 'مسار Gemini/المحلي هنا: شرائح مركبة'); pathNote.setAttribute('data-ppt-path-note', '1');
const keyBox = h('details', 'mb', '', [h('summary', '', 'المزوّد ومفتاح API'), (() => { const i = h('input'); i.setAttribute('type', 'password'); return i; })()]);
const rangeBox = field('الصفحات', h('div', 'ppt-range'));
const instrField = field('تعليمات إضافية (اختياري)', h('textarea'));
const verbBox = h('div', '', 'نقل حرفي كامل: يُنقل كل حرف من المصدر');
const appendixBox = h('div', '', 'شرائح ملحق اختيارية للنص الكامل');
const embedBox = h('div', '', 'انسخ صور المصدر وجداوله المصوّرة إلى ملف الـ PPT — إظهار شعار APEX');
const anatomyBox = h('div', 'field', 'أضف شريحة تشريح حقيقية من BodyParts3D');
const mystery = h('div', '', 'خيار مستقبلي غير معروف');
const advBody = h('div', 'ppt-advanced-body', '', [designGrid, pathNote, keyBox, rangeBox, instrField, verbBox, appendixBox, embedBox, anatomyBox, mystery]);
const advanced = h('details', 'ppt-advanced', '', [h('summary', '', 'خيارات متقدمة'), advBody]);
advanced.setAttribute('data-ppt-advanced', '1');
const actions = h('div', 'ppt-actions', 'ولّد الشرائح');
const status = h('div', 'small muted'); const out = h('div', 'mt');
const form = h('div'); form.setAttribute('data-ppt-studio-form', '1');
form.append(sourceField, topicBox, basics, profBox, advanced, actions, status, out);
documentFake.body.append(form);
const optionNodes = [sourceField, topicBox, basics, profBox, designGrid, pathNote, keyBox, rangeBox,
  instrField, verbBox, appendixBox, embedBox, anatomyBox, mystery];
let clicks = 0; verbBox.addEventListener('click', () => clicks++);
const summary = PS.organizeWorkspace(form);
ok(summary.moved === optionNodes.length, 'every option node moved, none dropped');
ok(summary.unclassified === 1, 'unknown option counted, kept in advanced');
const formGroups = form.querySelectorAll('[data-aps-group]');
ok(formGroups.length === 4, 'form has four groups');
const inGroup = (id) => formGroups.find((g) => g.getAttribute('data-aps-group') === id);
ok(inGroup('source').children.includes(sourceField) && inGroup('source').children.includes(basics)
  && inGroup('source').children.includes(rangeBox) && inGroup('source').children.includes(instrField), 'source group contents');
ok(inGroup('design').children.includes(profBox) && inGroup('design').children.includes(designGrid), 'design group contents');
ok(inGroup('preserve').children.includes(verbBox) && inGroup('preserve').children.includes(embedBox)
  && inGroup('preserve').children.includes(appendixBox), 'preserve group contents');
ok(inGroup('advanced').children.includes(keyBox) && inGroup('advanced').children.includes(anatomyBox)
  && inGroup('advanced').children.includes(mystery), 'advanced group contents');
ok(docSel.value === '__topic__', 'values survive the move');
verbBox.click(); ok(clicks === 1, 'listeners survive the move');
ok(form.children.indexOf(actions) > form.children.indexOf(inGroup('advanced'))
  && form.children.includes(status) && form.children.includes(out), 'actions/status/output stay outside, after groups');
ok(PS.organizeWorkspace(form).already === true, 'organize is idempotent');

/* ---------- delivery pipeline with real PPTX bytes ---------- */
const deck = [
  { layout: 'title', title: 'Upper Limb', subtitle: 'تشريح', notes: '' },
  { layout: 'bullets', title: 'Bones', bullets: ['Humerus', 'Radius'], notes: '', pg: [1] },
];
let genCalls = 0; const generate = async () => { genCalls++; return deck; };
const realBuild = (counter) => async (sl) => { counter.build++;
  return pw.buildPptx(sl, { JSZip, allowNoStudio: true, templateMode: 'B', title: 'Upper Limb', logo: true }); };

// invalid response: honest failure, nothing built/saved
{
  const d = pw.createPptDelivery({ build: async () => { throw new Error('must not build'); } });
  assert.throws(() => d.acceptResponse([], 'x.pptx'), /لا شرائح/); n++;
  ok(d.state().stages.response.status === 'failed' && d.state().stages.build.status === 'idle', 'bad response stops at response stage');
  ok(d.state().stages.response.message.includes('لم يُبنَ ولم يُحفظ'), 'honest Arabic: nothing built/saved');
}

// save fails (quota) -> retry save only; register fails -> retry register only (no duplicate save)
{
  const c = { build: 0, save: 0, register: 0, download: 0 };
  const d = pw.createPptDelivery({
    fileName: 'Upper Limb - Gemini.pptx', JSZip, expectedSlides: 2, build: realBuild(c),
    save: async (f) => { c.save++; if (c.save === 1) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } return { stored: f.name }; },
    register: async (saved) => { c.register++; if (c.register === 1) throw new Error('index busy'); return { id: 'doc1', fileName: saved.stored }; },
    download: async () => { c.download++; if (c.download === 1) throw new Error('gesture lost'); return true; },
  });
  d.acceptResponse(await generate(), 'Upper Limb - Gemini.pptx');
  d.acceptResponse(deck, 'Upper Limb - Gemini.pptx'); // same deck: no-op, no duplicate
  await assert.rejects(d.save(), /quota/); n++;
  let st = d.state();
  ok(st.stages.response.status === 'done' && st.stages.build.status === 'done' && st.stages.verify.status === 'done'
    && st.stages.save.status === 'failed' && st.stages.register.status === 'idle', 'stages separate at save failure');
  ok(st.stages.save.message.includes('مساحة تخزين المتصفح ممتلئة') && st.stages.save.message.includes('لن تستهلك مفتاح جيمني'), 'honest Arabic quota + no key');
  await assert.rejects(d.retry('save'), /index busy/); n++;
  st = d.state();
  ok(st.stages.save.status === 'done' && st.stages.register.status === 'failed', 'register failure separate from save');
  ok(st.stages.register.message.includes('لن يُحفظ الملف من جديد'), 'register retry promises no duplicate copy');
  const rec = await d.retry('save');
  ok(rec.id === 'doc1' && c.save === 2 && c.register === 2, 'retry register did NOT re-save (no duplicate)');
  const rec2 = await d.save();
  ok(rec2.id === 'doc1' && c.save === 2 && c.register === 2, 'saved deck never saved twice');
  await assert.rejects(d.download(), /gesture/); n++;
  ok(d.state().stages.download.message.includes('إعادة التنزيل'), 'download failure offers retry-download');
  await d.retry('download');
  ok(c.download === 2 && c.build === 1, 'download retry reuses built file, no rebuild');
  ok(genCalls === 1, 'generation ran once; retries never regenerated / spent key');
  ok(d.state().done.length === 6, 'all six stages done');
}

// concurrent taps share one attempt (duplicate prevention)
{
  const c = { build: 0, save: 0, register: 0 };
  const d = pw.createPptDelivery({ fileName: 'x.pptx', JSZip, build: realBuild(c),
    save: async () => { c.save++; await new Promise((r) => setTimeout(r, 20)); return {}; },
    register: async () => { c.register++; return { id: 'd2' }; } });
  d.acceptResponse(deck, 'x.pptx');
  const [a, b, e] = await Promise.all([d.save(), d.save(), d.save()]);
  ok(a.id === 'd2' && b.id === 'd2' && e.id === 'd2' && c.save === 1 && c.register === 1 && c.build === 1,
    'triple tap = one build/save/register');
}

// corrupt build is caught at verify, never saved/downloaded
{
  let saveCalls = 0;
  const d = pw.createPptDelivery({ fileName: 'bad.pptx', JSZip,
    build: async () => new Blob(['not a pptx'], { type: 'text/plain' }),
    save: async () => { saveCalls++; return {}; }, register: async () => ({ id: 'x' }) });
  d.acceptResponse(deck, 'bad.pptx');
  await assert.rejects(d.save(), /ZIP\/PPTX/); n++;
  ok(d.state().stages.verify.status === 'failed' && saveCalls === 0, 'corrupt file stopped at verify');
  ok(d.state().stages.verify.message.includes('لم يُحفظ ولم يُنزَّل'), 'honest Arabic verify failure');
  const v = await pw.verifyPptxBlob(await pw.buildPptx(deck, { JSZip, allowNoStudio: true, templateMode: 'B', title: 't' }),
    { JSZip, expectedSlides: 2 });
  ok(v.ok && v.slides === 2 && v.size > 0, 'verifyPptxBlob accepts real deck, counts slides');
}

// delivery status UI: six rows + working retry button
{
  const c = { build: 0, save: 0 };
  const d = pw.createPptDelivery({ fileName: 'ui.pptx', JSZip, build: realBuild(c),
    save: async () => { c.save++; if (c.save === 1) throw new Error('quota'); return {}; },
    register: async () => ({ id: 'ui1' }) });
  d.acceptResponse(deck, 'ui.pptx');
  const uiHost = new El('div'); documentFake.body.append(uiHost);
  const ui = PS.mountDeliveryStatus(uiHost, d);
  ok(uiHost.querySelectorAll('[data-stage]').length === 6, 'status UI shows six stages');
  await assert.rejects(d.save(), /quota/); n++;
  ui.refresh();
  const retryBtn = descendants(uiHost).find((e) => e.getAttribute && e.getAttribute('data-retry') === 'save');
  ok(retryBtn && retryBtn.textContent.includes('دون إعادة توليد'), 'retry-save button labelled honestly');
  retryBtn.click();
  await new Promise((r) => setTimeout(r, 30));
  ok(d.state().stages.register.status === 'done' && c.build === 1, 'UI retry saved without rebuilding');
}

console.log(`design-meeting-v5401-studio PASS ${n}/${n}`);
