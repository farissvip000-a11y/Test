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

/* Direction detection (lens side, mirrors ApexBergamot.detectDir). */
ok(L.detectDir('The patient has severe pain') === 'en-ar', 'detect English sentence');
ok(L.detectDir('المريض يعاني من ألم شديد') === 'ar-en', 'detect Arabic sentence');
ok(L.detectDir('كلية') === 'ar-en', 'detect Arabic word');
ok(L.detectDir('kidney') === 'en-ar', 'detect English word');

/* EN->AR regressions must not move: during, long != lung. */
ok(L.lookup('during').ar.includes('أثناء'), 'during = أثناء');
ok(L.lookup('long').ar.includes('طويل') && !L.lookup('long').ar.includes('رئة'), 'long = طويل not رئة');
ok(L.lookup('lung').ar.includes('رئة') && !L.lookup('lung').ar.includes('طويل'), 'lung = رئة not طويل');

/* Arabic phrase fallback works even before lazy chunks arrive
   (embedded medical core), labeled as dictionary, dir ar-en. */
const plexus = L.lookup('الضفيرة العضدية');
ok(!!plexus && plexus.ar === 'brachial plexus' && plexus.dir === 'ar-en',
  'Arabic phrase -> brachial plexus: ' + (plexus && plexus.ar));
ok(plexus.source.includes('قاموس محلي') && plexus.source.includes('عربي→إنجليزي'),
  'fallback labeled dictionary ar-en');
const frac = L.lookup('الكسر في عظمة العضد');
ok(!!frac && frac.ar.includes('fracture') && frac.ar.includes('humerus'),
  'Arabic sentence fallback: ' + (frac && frac.ar));

/* With the comprehensive chunks merged (the app path), Arabic words
   and sentences resolve from the same dictionary data. */
for (const f of ['apex-terms-anatomy.js','apex-terms-structures.js','apex-terms-physio.js',
  'apex-terms-pharm.js','apex-terms-path.js','apex-terms-clinical.js',
  'apex-terms-medical2.js','apex-terms-misc.js','apex-terms-general.js'])
  vm.runInContext(read(f), ctx);
L.mergeChunks(win.ApexTermChunks);
ok(L.translateSentence('During the lecture').ar.includes('أثناء المحاضرة'), 'during sentence intact');
ok(L.lookup('كلية').term === 'kidney', 'كلية = kidney');
ok(L.lookup('الكلية').term === 'kidney', 'الكلية = kidney (ال stripped)');
ok(L.lookup('والكلية').term === 'kidney', 'والكلية = kidney (و+ال stripped)');
ok(L.lookup('قلب').term === 'heart', 'قلب = heart');
ok(L.lookup('طويل').term === 'long', 'طويل = long');
ok(L.lookup('رئة').term === 'lung', 'رئة = lung');
const sent = L.lookup('ألم شديد أثناء الحركة');
ok(!!sent && sent.ar.includes('pain') && sent.ar.includes('severe') &&
   sent.ar.includes('during') && sent.ar.includes('movement'),
  'Arabic sentence words: ' + (sent && sent.ar));
ok(sent.dir === 'ar-en' && sent.known === sent.total, 'sentence fully known, dir tagged');
const unk = L.translateArSentence('ألم في بلورب');
ok(!!unk && unk.unknown.length > 0 && unk.source.includes('تقريبية'),
  'unknown Arabic words marked, labeled approximate: ' + (unk && unk.ar));
ok(L.lookup('xqzwkj') === null, 'nonsense still null');
ok(L.lookup('كلمةمخترعةجدا') === null, 'invented Arabic word -> null, never invented');

console.log(`term-lens-aren: PASS ${pass} FAIL ${fail}`);
if (fail) process.exit(1);
