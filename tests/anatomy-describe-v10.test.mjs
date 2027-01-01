// v10: apex-anatomy-describe.js — bilingual deep description (function/
// relations/clinical, basis-labelled), NO pronunciation (Fariss order),
// Origin/Insertion/Action with Snell reference + derived-points disclaimer.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const src = readFileSync(root + 'apex-anatomy-describe.js', 'utf8');
const names = JSON.parse(readFileSync(root + 'anatomy/names.json', 'utf8'));
const parts = Object.values(names);

const win = {};
new Function('window', readFileSync(root + 'apex-muscle-oi-data.js', 'utf8'))(win);
new Function('window', readFileSync(root + 'apex-terms-anatomy.js', 'utf8'))(win);
new Function('window', readFileSync(root + 'apex-anatomy-latin.js', 'utf8'))(win);
new Function('window', readFileSync(root + 'apex-anatomy-peel.js', 'utf8'))(win);
new Function('window', src)(win);
const A = win.ApexAnatomyDescribe;
assert(A && A.describe && A.mount && A.coverage, 'API exposed');
assert(!A.speak && !A.stopSpeaking, 'no pronunciation API (Fariss order)');

let pass = 0; const t = (name, fn) => { fn(); pass++; console.log('ok', name); };
const find = (pred) => parts.find(pred);
const biceps = find((p) => p.en === 'Long head of biceps brachii' && p.side === 'right');
const femur = find((p) => p.en === 'Femur' && p.side === 'left');
assert(biceps && femur, 'fixtures exist in names.json');

t('muscle: bilingual description + OI from existing data, Snell + derived declared', () => {
  const d = A.describe(biceps);
  assert(d.textAr.includes('ذات الرأسين') && d.textAr.includes('المنشأ') && d.textAr.includes('المغرز') && d.textAr.includes('الفعل'));
  assert(d.textEn.includes('Origin:') && d.textEn.includes('Insertion:') && d.textEn.includes('Action:'));
  assert(d.oi && d.oi.key === 'biceps brachii' && d.oi.match === 'contained');
  assert(d.oi.reference.includes('Snell') && d.oi.referenceAr.includes('Snell'));
  assert(d.oi.drawnPoints === 'derived-approximate' && d.oi.drawnPointsAr.includes('مشتقتان تقريبيتان'));
  assert(d.sources.some((x) => x.includes('Snell')));
  const html = A.renderHTML(d);
  for (const s of ['Origin · المنشأ', 'Insertion · المغرز', 'Action · الفعل', 'Snell',
    'مشتقتان تقريبيتان', 'data-apex-desc="show-oi"', 'data-apex-desc="play-action"',
    'data-section="function"', 'data-section="relations"', 'data-section="clinical"'])
    assert(html.includes(s), s);
  assert(!/onclick=/.test(html), 'no inline handlers (CSP-safe)');
});

t('non-muscle: description from names/chain/classes, no OI invented', () => {
  const d = A.describe(femur);
  assert(d.oi === null && !d.textEn.includes('Origin:'));
  assert(d.textAr.includes('فخذ') && d.textEn.toLowerCase().includes('femur'));
  assert(!d.textAr.includes('المنشأ')); /* no part-of chain in Z names for femur: nothing invented */
  assert(d.questionsAr.length >= 1);
});

t('coverage: 500 true muscles all OI-matched, 221 non-muscle excluded', () => {
  /* 2027-01-01: كان 462 — عضلات ساعد FJ (38 مدخلاً) كانت مصنفة «عضو حسي» في حزمة
     sensory فلم تُحسب عضلات؛ بعد إعادة تصنيف نوعها «عضلة» صارت 500 وكلها OI-matched. */
  const cov = A.coverage(parts);
  console.log('coverage', JSON.stringify(cov));
  assert.equal(cov.parts, 3398);
  assert.equal(cov.trueMuscles, 500);
  assert.equal(cov.nonMuscleInMuscles, 221);
  assert.equal(cov.musclesMatched, 500);
  assert.equal(cov.unmatchedSample.length, 0);
  assert(cov.oiEntries >= 80);
  /* جراب لا يأخذ OI عضلة مجاورة */
  const bursa = find((p) => p.en === 'Subtendinous bursa of infraspinatus muscle');
  const bd = A.describe(bursa);
  assert(bd.oi === null && bd.textAr.includes('جزء غير عضلي'));
  assert.equal(A.oiFor(bursa), null);
  /* عضلة حقيقية بلا بيانات: فجوة صريحة لا اختراع */
  const gap = A.describe({ en: 'Imaginary muscle', ar: 'عضلة متخيلة', system: 'muscles', type: 'عضلة' });
  assert(gap.oi === null && gap.textAr.includes('لا توجد في APEX بعد بيانات موثقة'));
  assert(!gap.textEn.includes('Origin:'));
});

t('OI matching is word-boundary + longest key (no substring false hits)', () => {
  assert.equal(A.oiFor({ en: 'notbiceps brachiiish', system: 'muscles' }), null);
  const hit = A.oiFor({ en: 'short head of biceps brachii (left)', system: 'muscles' });
  assert(hit && hit.key === 'biceps brachii');
});

t('term lens: exact match only, Arabic definition labelled offline', () => {
  const bone = { en: 'bone', ar: 'عظم', system: 'skeleton', type: 'عظم' };
  const d = A.describe(bone);
  assert(d.term && d.textAr.includes('تعريف عدسة المصطلحات (أوفلاين)'));
  assert.equal(A.termFor({ en: 'bone of something else' }), null);
});

t('XSS: part fields are escaped in HTML', () => {
  const d = A.describe({ en: '<script>alert(1)</script>', ar: '<b>x</b>', system: 'skeleton' });
  const html = A.renderHTML(d);
  assert(!html.includes('<script>') && html.includes('&lt;script&gt;'));
});

t('no network, no pronunciation surface in module source or card', () => {
  for (const bad of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'http://', 'https://',
    'speechSynthesis', 'SpeechSynthesisUtterance', 'speak-ar', 'speak-en', 'انطق'])
    assert(!src.includes(bad), bad);
  const html = A.renderHTML(A.describe(biceps));
  assert(!html.includes('speak') && !html.includes('انطق'));
});

t('deep sections: function/relations/clinical bilingual with honest basis', () => {
  const d = A.describe(biceps);
  assert(d.sections.function.basis === 'specific', 'muscle function = documented action');
  assert(d.sections.relations.ar.includes('يسار') || d.sections.relations.ar.includes('يمين'));
  assert(['specific','type','system'].includes(d.sections.clinical.basis));
  for (const k of ['function','relations','clinical']) {
    assert(d.sections[k].ar.length > 10 && d.sections[k].en.length > 10, k);
  }
  assert(d.textAr.includes('الوظيفة (') && d.textAr.includes('الأهمية السريرية ('));
  assert(d.textEn.includes('Function (') && d.textEn.includes('Clinical importance ('));
  const f = A.describe(femur);
  assert(f.sections.function.basis === 'type' && f.sections.function.ar.includes('رافعة'));
  assert(f.sections.clinical.ar.includes('كسر') || f.sections.clinical.ar.includes('كسور'));
  assert(f.textAr.includes('عام لنوع التركيب'), 'general level labelled, not passed as specific');
});

t('every one of the 3398 structures gets deep sections, none empty', () => {
  let specific = 0;
  for (const p of parts) {
    const d = A.describe(p);
    for (const k of ['function','relations','clinical']) {
      assert(d.sections[k] && d.sections[k].ar && d.sections[k].en, p.en + ' ' + k);
    }
    if (d.sections.function.basis === 'specific') specific++;
  }
  console.log('deep sections parts', parts.length, 'specific-function', specific);
  assert.equal(specific, 462, 'true muscles with documented action');
});

t('mount: callbacks wired, no speech anywhere', () => {
  const buttons = ['copy', 'show-oi', 'play-action'].map((act) => ({
    act, fn: null, getAttribute: () => act, addEventListener(ev, fn) { this.fn = fn; } }));
  const el = { innerHTML: '', querySelectorAll: () => buttons };
  let shown = 0, played = 0;
  const d = A.mount(el, biceps, { onShowOI: () => shown++, onPlayAction: () => played++ });
  assert(el.innerHTML.includes('Origin · المنشأ') && d.oi);
  assert(!el.innerHTML.includes('speak'));
  buttons[1].fn(); buttons[2].fn();
  assert.equal(shown, 1); assert.equal(played, 1);
});

t('deepened specific: subtype, name position/parent, mixed basis labelled', () => {
  const atrium = A.describe(find((p) => p.en === 'Left atrium'));
  assert.equal(atrium.subtypeAr, 'أذين');
  assert.equal(atrium.sections.function.basis, 'mixed');
  assert(atrium.textAr.includes('خاص به + عام موسوم'));
  assert(!atrium.sections.function.ar.includes('وعاء ينقل الدم بعيدًا'), 'atrium is not an artery');
  const branch = A.describe(find((p) => p.en === 'Anterior branch of obturator nerve'));
  assert(branch.nameInfo.parent && branch.nameInfo.parent.parentEn === 'obturator nerve');
  assert(branch.nameInfo.positionAr.includes('أمامي'));
  assert(branch.sections.relations.ar.includes('فرع من'));
  const tensor = A.describe(find((p) => p.en === 'Tensor fasciae latae'));
  assert(tensor.oi && tensor.isTrueMuscle && tensor.textAr.includes('طبقة العمق'));
  assert.equal(tensor.sections.clinical.basis, 'specific');
  const cov = A.coverage(parts);
  assert.equal(cov.sectionBasis.function.specific, 462);
  assert(cov.sectionBasis.function.mixed > 1500, 'mixed function ' + cov.sectionBasis.function.mixed);
  assert(cov.sectionBasis.clinical.specific >= 462);
  assert.equal(cov.sectionBasis.relations.specific, 3398);
  assert(cov.latinComplete >= 3390 && cov.latinPartial <= 10);
});

console.log('PASS', pass);
