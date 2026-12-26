// v5.401 design meeting — generation flow rebuilt as five steps:
// النموذج (ONLY two options: the user's Muse name or Gemini) ->
// المهمة -> التصميم -> الوصف -> مراجعة. No kind, button or file tool
// lost; going back keeps every choice. Executes apex-generate.js on a
// minimal DOM stub and clicks through the real flow.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const gen = readFileSync(root + 'apex-generate.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* ---- source-level inventory: nothing dropped ---- */
ok(gen.includes("var ORDER = ['ppt', 'cards', 'questions', 'mindmap', 'audio', 'image', 'video', 'video-translate', 'transcribe']"), 'all 9 kinds in ORDER');
for (const s of ['النموذج', 'المهمة', 'التصميم', 'الوصف', 'مراجعة', 'data-gen-provider', 'data-gen-stepsec', 'data-edit-step', 'data-gen-back', 'data-gen-next'])
  ok(gen.includes(s), 'flow marker ' + s);
ok(gen.includes("museName() + ' (Muse)'") && gen.includes("'Google Gemini'"), 'two provider options: user Muse name + Gemini');
ok(gen.includes('اسأل واشرح وأدوات هذا الملف — المصدر نفسه'), 'file-tools heading kept');
ok(gen.includes('محل برومبت للوصف') && gen.includes('data-ppt-desc') && gen.includes('pptDesc: descTa.value'), 'PPT description box kept + sent');
ok(gen.includes('data-ppt-design-prompt') && gen.includes('استعادة فكرة التصميم الأصلية'), 'design-idea box + reset kept');
ok(gen.includes('أهم سؤال: الشيت لتاب أو هاتف؟'), 'PPT device question kept');
ok(gen.includes('مهام التوليد الأخيرة') && gen.includes('ولّد الآن') && gen.includes('إرفاق ملف مصدر'), 'run/jobs/attach kept');
ok(gen.includes('DEVICE UNVERIFIED'), 'honest label kept');

/* ---- minimal DOM stub ---- */
class El {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase(); this.children = []; this.parent = null;
    this.className = ''; this.style = {}; this.attrs = {}; this._text = ''; this._val = undefined;
    this.onclick = null; this.disabled = false; this.hidden = false; this.scrollTop = 0;
  }
  get classList() {
    const self = this;
    const toks = () => self.className.split(/\s+/).filter(Boolean);
    return {
      add: (c) => { if (!toks().includes(c)) self.className = toks().concat(c).join(' '); },
      remove: (c) => { self.className = toks().filter((t) => t !== c).join(' '); },
      contains: (c) => toks().includes(c),
    };
  }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  appendChild(c) {
    if (c.parent) c.parent.children = c.parent.children.filter((x) => x !== c);
    c.parent = this; this.children.push(c); return c;
  }
  append(...cs) { cs.forEach((c) => this.appendChild(c)); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this); }
  set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  set value(v) { this._val = v; }
  get value() {
    if (this._val !== undefined) return this._val;
    if (this.tagName === 'SELECT') { const o = this.children[0]; return o ? o.value : ''; }
    return '';
  }
  get options() { return this.children; }
  get selectedIndex() {
    const i = this.children.findIndex((o) => o.value === this.value);
    return i >= 0 ? i : 0;
  }
  querySelectorAll(sel) { return all(this).filter((e) => match(e, sel)); }
  click() { if (this.onclick) this.onclick(); }
}
function match(e, sel) {
  if (sel.startsWith('.')) return e.className.split(/\s+/).includes(sel.slice(1));
  return e.tagName === sel.toUpperCase();
}
function all(node, out = []) {
  for (const c of node.children || []) { out.push(c); all(c, out); }
  return out;
}
const documentStub = {
  documentElement: { lang: 'ar' }, readyState: 'complete', hidden: false,
  head: new El('head'), body: new El('body'),
  createElement: (t) => new El(t),
  createTextNode: (t) => { const e = new El('#text'); e._text = String(t); return e; },
  getElementById: (id) => all(documentStub.body).find((e) => e.id === id) || null,
  querySelectorAll: (sel) => all(documentStub.body).filter((e) => match(e, sel)),
  addEventListener: () => {},
};
const store = new Map();
const providers = {};
const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  document: documentStub,
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
  screen: { width: 400, height: 800 },
  location: { hash: '', origin: 'https://example.invalid' },
  __r: () => ({
    museName: () => 'زولاي',
    getFeatureProvider: (f) => providers[f] || 'muse',
    setFeatureProvider: (f, p) => { providers[f] = p; },
    getProvider: () => 'muse', setProvider: () => {},
  }),
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(gen, sandbox, { filename: 'apex-generate.js' });

const panel = documentStub.getElementById('agc-panel');
ok(panel, 'panel built');
const secs = () => all(panel).filter((e) => e.getAttribute('data-gen-stepsec') !== null)
  .sort((a, b) => a.getAttribute('data-gen-stepsec') - b.getAttribute('data-gen-stepsec'));
const visibleStep = () => secs().findIndex((s) => s.style.display !== 'none');
const inSec = (i, pred) => all(secs()[i]).filter(pred);
const byAttr = (name, val) => all(panel).filter((e) => e.getAttribute(name) === val);
const btnText = (t) => all(panel).filter((e) => e.tagName === 'BUTTON' && e.textContent.includes(t));

/* ---- open from a file card: starts with ONLY two options ---- */
let toolClicked = '';
const tools = ['شرح — اسأل عن الملف', 'بطاقات — معاينة وحفظ في بطاقاتي', 'أسئلة — معاينة وحفظ في الامتحانات', 'PPT Studio — شرائح من هذا الملف', 'توليد شرح صوتي']
  .map((label) => ({ label, sub: 'sub', fn: () => { toolClicked = label; } }));
sandbox.ApexGenerate.open('ppt', {
  file: { name: 'Bones.pdf', size: 2048, type: 'application/pdf' },
  fileName: 'Bones.pdf', prompt: 'من ملف: Bones.pdf', tools,
});
ok(panel.classList.contains('open'), 'panel opens');
ok(visibleStep() === 0, 'starts at step 1 النموذج');
const provBtns = inSec(0, (e) => e.getAttribute('data-gen-provider'));
ok(provBtns.length === 2, 'step 1 has exactly two provider options');
ok(provBtns[0].textContent === 'زولاي (Muse)', 'first option is the user Muse name');
ok(provBtns[1].textContent === 'Google Gemini', 'second option is Gemini');
ok(inSec(0, (e) => e.getAttribute('data-gen-kind')).length === 0, 'no kinds on step 1');
ok(secs().filter((s) => s.style.display !== 'none').length === 1, 'only one step visible');

/* ---- pick Muse -> المهمة: all kinds + file tools (v5.405: image/video/
   complete PPT are Muse-only, hidden from Gemini) ---- */
provBtns[0].click();
ok(visibleStep() === 1, 'one tap on Muse moves to المهمة');
const kindBtns = inSec(1, (e) => e.getAttribute('data-gen-kind'));
ok(kindBtns.map((b) => b.getAttribute('data-gen-kind')).join(',') ===
   'ppt,cards,questions,mindmap,audio,image,video,video-translate,transcribe', 'all 9 kind tiles present');
const toolBtns = inSec(1, (e) => e.className.split(/\s+/).includes('agc-tool'));
ok(toolBtns.length === 5, 'all 5 file tools under the kinds');
ok(secs()[1].textContent.includes('اسأل واشرح وأدوات هذا الملف'), 'tools heading visible in task step');

/* ---- choose image; provider must NOT flip; back keeps choices ---- */
kindBtns.find((b) => b.getAttribute('data-gen-kind') === 'image').click();
byAttr('data-gen-back', '1')[0].click();
ok(visibleStep() === 0, 'back returns to النموذج');
ok(inSec(0, (e) => e.getAttribute('data-gen-provider') === 'muse')[0].className.includes('on'),
   'Muse still picked after kind change + back');
byAttr('data-gen-step', '1')[0].click();
ok(visibleStep() === 1, 'stepper jumps to المهمة');
ok(inSec(1, (e) => e.getAttribute('data-gen-kind') === 'image')[0].className.includes('on'),
   'image kind still picked');

/* ---- التصميم (aspect) -> الوصف -> مراجعة, choices preserved ---- */
byAttr('data-gen-next', '1')[0].click();
ok(visibleStep() === 2, 'next to التصميم');
const aspect = all(panel).find((e) => e.tagName === 'SELECT' && e.children.some((o) => o.value === '9:16'));
ok(aspect && aspect.style.display !== 'none', 'aspect select visible for image');
aspect.value = '9:16';
byAttr('data-gen-back', '1')[0].click();
byAttr('data-gen-next', '1')[0].click();
ok(aspect.value === '9:16', 'aspect kept after back+next');
byAttr('data-gen-next', '1')[0].click();
ok(visibleStep() === 3, 'next to الوصف');
const ta = inSec(3, (e) => e.tagName === 'TEXTAREA')[0];
ok(ta.value === 'من ملف: Bones.pdf', 'preset prompt kept in description step');
ok(secs()[3].textContent.includes('Bones.pdf'), 'source file shown in description step');
ta.value = 'قلب تشريحي';
byAttr('data-gen-next', '1')[0].click();
ok(visibleStep() === 4, 'next to مراجعة');
const sum = secs()[4].textContent;
for (const s of ['زولاي (Muse)', 'صورة', '9:16', 'قلب تشريحي', 'Bones.pdf', 'ولّد الآن', 'مهام التوليد الأخيرة'])
  ok(sum.includes(s), 'review shows ' + s);
ok(byAttr('data-gen-next', '1')[0].style.display === 'none', 'no next past review');
ok(byAttr('data-edit-step', '3').length === 2, 'edit buttons for description + file rows');

/* ---- edit jump back, switch provider, everything else preserved ---- */
byAttr('data-edit-step', '0')[0].click();
ok(visibleStep() === 0, 'edit jumps to النموذج');
inSec(0, (e) => e.getAttribute('data-gen-provider') === 'gemini')[0].click();
ok(visibleStep() === 1, 'picking Gemini moves to المهمة');
/* v5.405: Gemini hides ppt/image/video tiles; kind falls back to cards */
ok(inSec(1, (e) => e.getAttribute('data-gen-kind')).map((b) => b.getAttribute('data-gen-kind')).join(',') ===
   'ppt,cards,questions,mindmap,audio,video-translate,transcribe', 'Gemini tiles show ppt, hide image/video');
byAttr('data-gen-step', '4')[0].click();
const sum2 = secs()[4].textContent;
for (const s of ['Google Gemini', 'قلب تشريحي', 'Bones.pdf'])
  ok(sum2.includes(s), 'after provider switch review keeps ' + s);
byAttr('data-gen-step', '0')[0].click();
inSec(0, (e) => e.getAttribute('data-gen-provider') === 'muse')[0].click();

/* ---- PPT design step: device + designs + idea + description box ---- */
byAttr('data-gen-step', '1')[0].click();
inSec(1, (e) => e.getAttribute('data-gen-kind') === 'ppt')[0].click();
byAttr('data-gen-next', '1')[0].click();
ok(visibleStep() === 2, 'PPT design step');
ok(inSec(2, (e) => e.getAttribute('data-ppt-device')).length === 2, 'phone/tablet question present');
ok(inSec(2, (e) => e.getAttribute('data-ppt-design')).length === 15, 'all 15 designs present');
inSec(2, (e) => e.getAttribute('data-ppt-device') === 'tablet')[0].click();
inSec(2, (e) => e.getAttribute('data-ppt-design') === 'senku')[0].click();
const promptTa = inSec(2, (e) => e.getAttribute('data-ppt-design-prompt') === '1')[0];
ok(promptTa.value.length > 20, 'design-idea box filled for senku');
ok(btnText('استعادة فكرة التصميم الأصلية').length === 1, 'design-idea reset button present');
byAttr('data-gen-next', '1')[0].click();
const descTa = inSec(3, (e) => e.getAttribute('data-ppt-desc') === '1')[0];
ok(descTa, 'PPT description box in الوصف step');
descTa.value = 'ركّز على المفاصل';
byAttr('data-gen-next', '1')[0].click();
const sum3 = secs()[4].textContent;
ok(sum3.includes('تاب') && sum3.includes('سينكو'), 'review shows tablet + senku design');
byAttr('data-gen-back', '1')[0].click();
ok(descTa.value === 'ركّز على المفاصل', 'PPT description kept after back');
byAttr('data-gen-back', '1')[0].click();
ok(inSec(2, (e) => e.getAttribute('data-ppt-device') === 'tablet')[0].className.includes('on'), 'tablet kept after back');
ok(inSec(2, (e) => e.getAttribute('data-ppt-design') === 'senku')[0].className.includes('on'), 'senku kept after back');

/* ---- validation jumps to the missing piece's step ---- */
sandbox.ApexGenerate.open('transcribe', {});
ok(visibleStep() === 0, 'reopen restarts at النموذج');
inSec(0, (e) => e.getAttribute('data-gen-provider') === 'muse')[0].click();
byAttr('data-gen-step', '4')[0].click();
btnText('ولّد الآن')[0].click();
ok(visibleStep() === 3, 'missing required file jumps to الوصف');
ok(panel.textContent.includes('أرفق الملف أولًا'), 'honest attach-first status');

/* ---- file tool still works and closes the panel ---- */
sandbox.ApexGenerate.open('ppt', { fileName: 'Bones.pdf', tools });
inSec(0, (e) => e.getAttribute('data-gen-provider') === 'muse')[0].click();
inSec(1, (e) => e.className.split(/\s+/).includes('agc-tool'))[3].click();
await new Promise((r) => setTimeout(r, 0));
ok(toolClicked.includes('PPT Studio'), 'file tool fn runs');
ok(!panel.classList.contains('open'), 'tool closes panel as before');

/* ---- full button/control inventory (no loss) ---- */
const buttons = all(panel).filter((e) => e.tagName === 'BUTTON');
ok(buttons.length >= 2 + 5 + 2 + 9 + 5 + 2 + 15 + 1 + 1 + 1 + 5,
   'button inventory: close/back/next/stepper/providers/kinds/tools/devices/designs/reset/attach/run/edit = ' + buttons.length);
ok(all(panel).filter((e) => e.tagName === 'TEXTAREA').length === 4, '4 textareas (topic/custom/idea/description)');
ok(all(panel).filter((e) => e.tagName === 'SELECT').length === 2, 'aspect + language selects');
ok(all(panel).filter((e) => e.tagName === 'INPUT' && e.type === 'file').length === 1, 'hidden file input');
ok(btnText('إغلاق').length === 1, 'close button kept');

console.log('design-meeting-v5401-generate', n + '/' + n, 'PASS');
