// v10: apex-anatomy-describe.js — bilingual description from existing data
// only, device speechSynthesis on press only (no network), improved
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
new Function('window', src)(win);
const A = win.ApexAnatomyDescribe;
assert(A && A.describe && A.speak && A.mount && A.coverage, 'API exposed');

let pass = 0; const t = (name, fn) => { fn(); pass++; console.log('ok', name); };
const find = (pred) => parts.find(pred);
const biceps = find((p) => p.en === 'long head of biceps brachii' && p.side === 'right');
const femur = find((p) => p.en === 'femur' && p.side === 'left');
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
    'مشتقتان تقريبيتان', 'data-apex-desc="speak-ar"', 'data-apex-desc="speak-en"',
    'data-apex-desc="show-oi"', 'data-apex-desc="play-action"'])
    assert(html.includes(s), s);
  assert(!/onclick=/.test(html), 'no inline handlers (CSP-safe)');
});

t('non-muscle: description from names/chain/classes, no OI invented', () => {
  const d = A.describe(femur);
  assert(d.oi === null && !d.textEn.includes('Origin:'));
  assert(d.textAr.includes('عظم الفخذ') && d.textEn.includes('femur'));
  assert(d.textAr.includes('جزء من') && d.textAr.includes('رسمي من BodyParts3D'));
  assert(d.textAr.includes('تصنيف (IS-A، ليس علاقة جزء)'));
  assert(d.questionsAr.length >= 1);
});

t('muscle without verified OI data: explicit gap, never invented', () => {
  const cov = A.coverage(parts);
  console.log('coverage', JSON.stringify(cov));
  assert(cov.muscles > 0 && cov.musclesMatched > 0 && cov.oiEntries >= 80);
  const unmatched = parts.filter((p) => p.system === 'muscles' && !A.oiFor(p));
  assert.equal(unmatched.length, cov.muscles - cov.musclesMatched);
  if (unmatched.length) {
    const d = A.describe(unmatched[0]);
    assert(d.oi === null && d.textAr.includes('لا توجد في APEX بعد بيانات موثقة'));
    assert(!d.textEn.includes('Origin:'));
  }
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

t('no network surface in module source', () => {
  for (const bad of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'http://', 'https://'])
    assert(!src.includes(bad), bad);
  assert(src.includes('speechSynthesis'));
});

function fakeSynth(voices) {
  return { spoken: [], cancelled: 0, getVoices: () => voices,
    cancel() { this.cancelled++; }, speak(u) { this.spoken.push(u); } };
}
class FakeUtt { constructor(text) { this.text = text; } }

t('speak: local device voice preferred, chunked, correct lang', () => {
  const synth = fakeSynth([
    { name: 'Cloud AR', lang: 'ar-SA', localService: false },
    { name: 'Local AR', lang: 'ar-EG', localService: true }]);
  const r = A.speak('جملة أولى. ' + 'كلمة '.repeat(80) + 'نهاية.',
    { lang: 'ar', synth, Utterance: FakeUtt });
  assert(r.ok && r.voiceLocal === true && r.voiceName === 'Local AR' && r.chunks > 1);
  assert(synth.spoken.every((u) => u.lang === 'ar-SA' && u.voice.name === 'Local AR'));
  assert(synth.cancelled >= 1);
  const en = A.speak(A.describe(biceps), { lang: 'en', synth: fakeSynth([]), Utterance: FakeUtt });
  assert(en.ok && en.voiceLocal === 'unknown', 'empty voice list reported honestly');
});

t('speak: refuses cloud-only voice by default (data protection), opt-in works', () => {
  const synth = fakeSynth([{ name: 'Cloud EN', lang: 'en-US', localService: false }]);
  const r = A.speak('hello', { lang: 'en', synth, Utterance: FakeUtt });
  assert(!r.ok && r.reason === 'no-local-voice' && synth.spoken.length === 0);
  const r2 = A.speak('hello', { lang: 'en', synth, Utterance: FakeUtt, allowRemoteVoice: true });
  assert(r2.ok && r2.voiceLocal === false);
  assert(!A.speak('', { synth, Utterance: FakeUtt }).ok);
  assert(!A.speak('x', { synth: null, Utterance: null }).ok);
});

t('mount: nothing speaks until a button is pressed; callbacks wired', () => {
  const synth = fakeSynth([{ name: 'Local AR', lang: 'ar-SA', localService: true }]);
  win.speechSynthesis = synth; win.SpeechSynthesisUtterance = FakeUtt;
  const buttons = ['speak-ar', 'speak-en', 'stop', 'copy', 'show-oi', 'play-action'].map((act) => ({
    act, fn: null, getAttribute: () => act, addEventListener(ev, fn) { this.fn = fn; } }));
  const el = { innerHTML: '', querySelectorAll: () => buttons };
  let shown = 0, played = 0, speakResult = null;
  const d = A.mount(el, biceps, { onShowOI: () => shown++, onPlayAction: () => played++,
    onSpeakResult: (r) => { speakResult = r; } });
  assert(el.innerHTML.includes('Origin · المنشأ') && d.oi);
  assert.equal(synth.spoken.length, 0, 'no speech on mount');
  buttons[0].fn(); /* press speak-ar */
  assert(synth.spoken.length > 0 && speakResult && speakResult.ok);
  buttons[4].fn(); buttons[5].fn();
  assert.equal(shown, 1); assert.equal(played, 1);
  buttons[2].fn(); assert(synth.cancelled >= 2, 'stop cancels');
});

console.log('PASS', pass);
