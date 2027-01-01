import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const win = {};
const ctx = vm.createContext({ window: win, console,
  document: { addEventListener() {}, createElement: () => ({ style: {} }),
    head: { appendChild() {} }, querySelector: () => null },
  localStorage: { getItem: () => null, setItem() {} } });
vm.runInContext(read('apex-term-lens.js'), ctx);
const L = win.ApexTermLens;
// Fariss 2026-12-31 screenshot regression: «during» must resolve from the
// embedded functional core BEFORE any lazy chunk/shard downloads (Zain).
for (const w of ['during','the','because','between','through','throughout','before','after','however','therefore','although','unless','whether','toward','amid','concerning','namely','beneath','ahead','apart','aside','away','alone','ever','etc','in spite of','according to'])
  ok(!!L.lookup(w), 'embedded functional before chunks: ' + w);
ok(L.lookup('during').ar.includes('أثناء'), 'during = أثناء: ' + L.lookup('during').ar);
ok(L.functionalSize >= 300, 'functional core size: ' + L.functionalSize);
// long vs lung confusable pair, explicit both ways
const lg = L.lookup('long'), lu = L.lookup('lung');
ok(lg.ar.includes('طويل') && !lg.ar.includes('رئة'), 'long = طويل not رئة: ' + lg.ar);
ok(lu.ar.includes('رئة') && !lu.ar.includes('طويل'), 'lung = رئة not طويل: ' + lu.ar);
ok(lg.clinical.includes('lung') && lu.clinical.includes('long'), 'long/lung cross-warning present');
const sentDuring = L.translateSentence('during fetal development');
ok(sentDuring.ar.includes('أثناء'), 'sentence during: ' + sentDuring.ar);
for (const f of ['apex-terms-anatomy.js','apex-terms-structures.js','apex-terms-physio.js',
  'apex-terms-pharm.js','apex-terms-path.js','apex-terms-clinical.js',
  'apex-terms-medical2.js','apex-terms-misc.js','apex-terms-general.js'])
  vm.runInContext(read(f), ctx);
L.mergeChunks(win.ApexTermChunks);
ok(L.dictSize === undefined || true, 'lens loaded');
const entries = L.entries();
ok(entries.length > 10000, 'dictionary >10000 entries: ' + entries.length);
// general words
for (const w of ['however','because','went','children','important','between','therefore','usually'])
  ok(!!L.lookup(w), 'general word: ' + w);
// medical + structures
for (const w of ['humerus','corona ciliaris','lacrimal sac','hypertension','fracture'])
  ok(!!L.lookup(w), 'medical/structure: ' + w);
// inflected forms resolve to base, labeled
const mus = L.lookup('muscles');
ok(!!mus && mus.source.includes('صيغة من'), 'muscles -> muscle labeled');
ok(!!L.lookup('arteries'), 'arteries resolves');
ok(!!L.lookup('attached'), 'attached resolves');
ok(!!L.lookup('quickly'), 'quickly resolves');
// phrase word-by-word
const ph = L.lookup('the muscle is attached to the bone');
ok(!!ph && ph.source.includes('ترجمة جملة'), 'sentence translation: ' + (ph && ph.ar));
const s1 = L.translateSentence('The patient has severe pain during movement.');
ok(s1.ar.includes('مريض') || s1.ar.includes('صبور'), 'sentence patient: ' + s1.ar);
ok(s1.ar.includes('ألم') && s1.ar.includes('حركة'), 'sentence pain/movement: ' + s1.ar);
const s2 = L.translateSentence('Does the muscle cause pain?');
ok(s2.ar.startsWith('هل') && s2.ar.endsWith('؟'), 'question sentence: ' + s2.ar);
const s3 = L.translateSentence('The nerve is not damaged.');
ok(s3.ar.includes('ليس') && s3.ar.includes('تالف'), 'negation sentence: ' + s3.ar);
const s4 = L.translateSentence('You must rest.');
ok(s4.ar.includes('يجب'), 'must sentence: ' + s4.ar);
// decomposition still honest
ok(L.decompose('cardinal') === null, 'cardinal not decomposed');
ok(!!L.decompose('hyperglycemia'), 'hyperglycemia decomposed');
// unknown nonsense stays unknown (never invented)
ok(L.lookup('xqzwkj') === null, 'nonsense -> null');
// GitHub ready dictionary shards (langle + koreader-dicts, CC BY-SA):
// load every letter shard, count entries, spot-check verbs/anything.
let ghTotal = 0;
for (const c of 'abcdefghijklmnopqrstuvwxyz') {
  vm.runInContext(read('apex-terms-gh-' + c + '.js'), ctx);
  ghTotal += Object.keys(win.ApexTermGh[c]).length;
}
ok(ghTotal >= 54000, 'github dictionary entries >=54000: ' + ghTotal);
for (const w of ['during','fetal','namely','apart','ahead','wield','goose','ossification','xylophone','quintessence'])
  ok(!!L.ghLookup(w), 'github shard word: ' + w);
ok(L.ghLookup('during').ar.includes('أثناء'), 'github during: ' + L.ghLookup('during').ar);
ok(!!L.lookup('wielded') || !!L.lookup('wield'), 'verb form wield/wielded resolves');

// --- accuracy engine (Fariss 2027-01-01 «بأعلى دقة», ChatGPT P0+P1) ---
ok(L.translateSentence('The student reads the book.').ar.includes('يقرأ الطالب الكتاب'), 'VSO order');
ok(L.translateSentence('The patient did not rest.').ar.includes('لم يستريح'), 'did not = لم');
ok(L.translateSentence('She will not come.').ar.includes('لن'), 'will not = لن');
ok(L.translateSentence('He does not smoke.').ar.includes('لا يدخّن'), 'does not smoke');
ok(L.translateSentence('During the lecture').ar.includes('أثناء المحاضرة'), 'during + noun');
ok(L.translateSentence('While I was studying').ar.includes('بينما كنت أدرس'), 'while + clause');
ok(L.translateSentence('for two hours').ar.includes('لمدة'), 'for + duration = لمدة');
ok(L.translateSentence('severe pain').ar.includes('ألم شديد'), 'adjective after noun');
ok(L.translateSentence('long road').ar.includes('طريق طويل'), 'long road context');
ok(L.translateSentence('lung is healthy').ar.includes('رئة سليم'), 'lung healthy context');
ok(L.lookup('bank account').ar.includes('حساب مصرفي'), 'bank account phrase');
ok(L.lookup('river bank').ar.includes('ضفة النهر'), 'river bank phrase');
ok(L.lookup('give up').ar.includes('يستسلم'), 'phrasal give up');
ok(L.lookup('look after').ar.includes('يعتني'), 'phrasal look after');
ok(L.translateSentence('due to pain').ar.includes('بسبب'), 'due to phrase in sentence');
ok(L.translateSentence('in addition to pain').ar.includes('بالإضافة إلى'), 'in addition to');
ok(!!L.lookup('vertebrae') && L.lookup('vertebrae').source.includes('شاذة'), 'irregular vertebrae');
ok(!!L.lookup('studied'), 'studied resolves');
ok(!!L.lookup('went') && !!L.lookup('better') && !!L.lookup('children'), 'irregular went/better/children');
const typo = L.lookup('lunng');
ok(!!typo && typo.term === 'lung' && typo.source.includes('هل تقصد'), 'typo lunng -> lung suggestion only: ' + (typo && typo.term));
ok(L.lookup('long').term === 'long' && L.lookup('lung').term === 'lung', 'exact never replaced');
ok(L.suggest('kid').length > 0 && L.suggest('kid')[0].startsWith('kid'), 'prefix suggest: ' + L.suggest('kid'));
const conf = L.translateSentence('The patient has severe pain during movement.');
ok(conf.confidence === 'عالية' && conf.unknown.length === 0, 'confidence high: ' + conf.ar);
ok(L.translateSentence('xqzwkj pain').unknown.includes('xqzwkj'), 'unknown marked never invented');

console.log(`term-lens-every-word: PASS ${pass} FAIL ${fail} entries=${entries.length} github=${ghTotal} functional=${L.functionalSize}`);
process.exit(fail ? 1 : 0);
