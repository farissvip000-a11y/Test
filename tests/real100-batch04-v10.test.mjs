import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Load the IIFE the way a browser would (window global), proving Node-safety.
const code = readFileSync(new URL('./../apex-real100-b04.js', import.meta.url), 'utf8');
const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const B = sandbox.window.APEX100B04;

test('batch exposes updates 46-60, no network/DOM hooks in source', () => {
  assert.deepEqual([...B.updates], [46,47,48,49,50,51,52,53,54,55,56,57,58,59,60]);
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|WebSocket|https?:\/\//);
  assert.doesNotMatch(code, /document\.|createElement|position:\s*fixed/); // no floating button
});

test('46 normalizeText: zero-width, quotes, dashes, spacing', () => {
  assert.equal(B.normalizeText('  “Blood\u200B  pressure” — high . '), '"Blood pressure" - high.');
  assert.equal(B.normalizeText(null), '');
});

test('47 segmentSentences: abbreviations and decimals are not split', () => {
  assert.deepEqual(
    [...B.segmentSentences('Dr. Ahmed measured 36.5 degrees. The patient has fever! Rest now?')],
    ['Dr. Ahmed measured 36.5 degrees.', 'The patient has fever!', 'Rest now?']);
  assert.deepEqual([...B.segmentSentences('')], []);
});

test('48 tokenizeWithOffsets: tap-word offsets are exact', () => {
  const toks = B.tokenizeWithOffsets('The heart beats');
  assert.equal(toks[1].text, 'heart');
  assert.equal('The heart beats'.slice(toks[1].start, toks[1].end), 'heart');
  assert.equal(B.tokenizeWithOffsets('dose 2.5 mg')[1].kind, 'number');
});

test('49/50 abbreviations: known, ambiguous flagged, unknown honest', () => {
  assert.deepEqual([...B.expandAbbreviation('bp').expansions], ['blood pressure']);
  const ms = B.expandAbbreviation('MS');
  assert.equal(ms.ambiguous, true);
  assert.ok(ms.expansions.length >= 3);
  assert.equal(B.expandAbbreviation('XYZQ').known, false);
  const found = B.findAbbreviations('BP and HR were normal, MS unclear');
  assert.deepEqual([...found.map(f => f.abbr)], ['BP', 'HR', 'MS']);
});

test('51 TM exact lookup is normalization-insensitive', () => {
  const tm = B.createTranslationMemory();
  assert.equal(tm.add('Blood pressure is high.', 'ضغط الدم مرتفع'), true);
  assert.equal(tm.lookupExact('blood   pressure is high').target, 'ضغط الدم مرتفع');
  assert.equal(tm.lookupExact('unseen sentence'), null);
  assert.equal(tm.add('', 'x'), false);
});

test('52 TM fuzzy lookup with threshold; similarity sane', () => {
  const tm = B.createTranslationMemory();
  tm.add('The patient has severe pain', 'المريض لديه ألم شديد');
  const hit = tm.lookupFuzzy('The patient has severe pains', 0.8);
  assert.equal(hit.match, 'fuzzy');
  assert.ok(hit.score >= 0.8 && hit.score < 1);
  assert.equal(tm.lookupFuzzy('completely different topic here', 0.9), null);
  assert.equal(B.similarity('heart', 'heart'), 1);
});

test('53 TM serialize/deserialize round-trip, LRU cap, bad data rejected', () => {
  const tm = B.createTranslationMemory({ maxEntries: 2 });
  tm.add('one', 'واحد'); tm.add('two', 'اثنان'); tm.add('three', 'ثلاثة');
  assert.equal(tm.size(), 2);
  assert.equal(tm.lookupExact('one'), null); // evicted (LRU)
  const restored = B.deserializeTranslationMemory(tm.serialize());
  assert.equal(restored.lookupExact('three').target, 'ثلاثة');
  assert.equal(B.deserializeTranslationMemory('{"app":"other"}'), null);
  assert.equal(B.deserializeTranslationMemory('not json'), null);
});

test('54 glossary enforcement reports missing required terms', () => {
  const bad = B.checkGlossary('Blood pressure and muscle pain', 'الضغط وألم');
  assert.equal(bad.pass, false);
  assert.ok(bad.missing.some(m => m.term === 'blood pressure' && m.expected === 'ضغط الدم'));
  const good = B.checkGlossary('Blood pressure', 'ضغط الدم مرتفع');
  assert.equal(good.pass, true);
});

test('55 placeholders/dosages protected, restored, loss detected', () => {
  const p = B.protectPlaceholders('Give {name} 500 mg twice, SpO2 98%');
  assert.ok(!p.text.includes('500'));
  assert.equal(B.restorePlaceholders(p.text, p.tokens), 'Give {name} 500 mg twice, SpO2 98%');
  assert.equal(B.verifyPlaceholders(p.text, p.tokens).intact, true);
  assert.equal(B.verifyPlaceholders('dropped everything', p.tokens).intact, false);
});

test('56 OCR cleanup: ligatures, hyphen join, 0/1 letter confusion', () => {
  assert.equal(B.cleanOcrText('The musc1e and bl00d ﬂow'), 'The muscle and blood flow');
  assert.equal(B.cleanOcrText('informa-\ntion'), 'information');
});

test('57 OCR quality scoring: mean, low words, grade, review flag', () => {
  const q = B.scoreOcrQuality([
    { text: 'heart', confidence: 98 }, { text: 'muscle', confidence: 92 },
    { text: 'blurry', confidence: 40 }]);
  assert.equal(q.grade, 'good');
  assert.deepEqual([...q.lowWords.map(w => w.text)], ['blurry']);
  assert.equal(B.scoreOcrQuality([{ text: 'x', confidence: 30 }]).needsReview, true);
  assert.equal(B.scoreOcrQuality([]).grade, 'empty');
});

test('58 script/direction detection for OCR output', () => {
  assert.equal(B.detectScript('ضغط الدم مرتفع').direction, 'rtl');
  assert.equal(B.detectScript('blood pressure').script, 'latin');
  assert.equal(B.detectScript('heart قلب').script, 'mixed');
  assert.equal(B.detectScript('123').script, 'none');
});

test('59 term lookup: phrase, plural normalization, longest match in text', () => {
  assert.equal(B.lookupTerm('Blood Pressure').arabic, 'ضغط الدم');
  assert.equal(B.lookupTerm('muscles').arabic, 'عضلة');
  assert.equal(B.lookupTerm('arteries').arabic, 'شريان');
  assert.equal(B.lookupTerm('zzzz').found, false);
  const found = B.findTermsInText('high blood pressure and chest pain');
  assert.deepEqual([...found.map(f => f.term)], ['high', 'blood pressure', 'chest', 'pain']);
});

test('60 EN→AR glossary fallback: coverage, unknowns, dosage kept, no model claim', () => {
  const r = B.translateEnToAr('severe chest pain 500 mg xyzzy');
  assert.equal(r.engine, 'glossary-fallback');
  assert.match(r.text, /شديد/); assert.match(r.text, /500 mg/);
  assert.deepEqual([...r.unknown], ['xyzzy']);
  assert.ok(r.coverage > 0.5 && r.coverage < 1);
  assert.match(r.note, /not a translation model/);
});

test('60 TM takes precedence over glossary fallback', () => {
  const tm = B.createTranslationMemory();
  tm.add('severe chest pain', 'ألم شديد في الصدر');
  const r = B.translateEnToAr('Severe chest pain.', tm);
  assert.equal(r.engine, 'translation-memory');
  assert.equal(r.text, 'ألم شديد في الصدر');
});

test('cancelled Arabic→English (.16) is rejected, never translated', () => {
  const r = B.translate('ضغط الدم', { from: 'ar', to: 'en' });
  assert.equal(r.error, 'arabic-to-english-cancelled');
  assert.equal(r.text, undefined);
  assert.equal(B.translate('heart', { from: 'en', to: 'fr' }).error, 'unsupported-direction');
});
