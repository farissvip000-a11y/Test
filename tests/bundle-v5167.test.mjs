// v5.167 bundle: transport redact leak, redactDeep field names, Arabic-digit
// planner/carry-over, completed-task resurrection, searchSnippet unbounded
// snap, searchChunks limit 0, Infinity time formats, anatomy folded subjects,
// clip invalid cap, stripHtml unclosed script/hex entities, safeId Arabic
// collisions, Arabic-digit timestamps, chunkText O(n) byte walk, version/cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Q = require('../apex-quality.js');
const D = require('../apex-decisive.js');
const S = require('../apex-studio.js');
const B = require('../apex-bridge.js');
const T = require('../apex-zolai-transport.js');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

test('transport redact: AIza/sk/JWT/api-key shapes no longer leak', () => {
  const secrets = ['AIza' + 'A'.repeat(35), 'sk-' + 'b'.repeat(30),
    'eyJ' + 'a'.repeat(15) + '.' + 'b'.repeat(15) + '.' + 'c'.repeat(15),
    'ghp_' + 'd'.repeat(36)];
  for (const secret of secrets) {
    const out = T.redact('prefix ' + secret + ' suffix');
    assert.ok(!out.includes(secret), 'leaked ' + secret.slice(0, 5));
    assert.ok(out.startsWith('prefix ') && out.endsWith(' suffix'), out);
  }
  assert.ok(!T.redact('https://x.test/?key=abc123secret&y=1').includes('abc123secret'));
  assert.ok(!T.redact('x-goog-api-key: abc123secret').includes('abc123secret'));
  assert.equal(T.redact('plain study text'), 'plain study text');
});

test('redactDeep: geminiKey/clientSecret/privateKey/auth dropped', () => {
  const out = Q.redactDeep({ geminiKey: 'xyz', clientSecret: 's', privateKey: 'p',
    auth: 'a', credentials: 'c', nested: { gemini_key: 'g', keep: 1 }, keep: 2 });
  assert.deepEqual(out, { nested: { keep: 1 }, keep: 2 });
});

test('planner/carryOver: Arabic-Indic digits parsed, dates normalised', () => {
  const r = Q.plannerConflicts([
    { id: 1, date: '٢٠٢٦-١٢-١٩', start: '١٠:٠٠', end: '١١:٠٠' },
    { id: 2, date: '2026-12-19', start: '10:30', end: '11:30' }]);
  assert.equal(r.length, 1);
  assert.equal(r[0].date, '2026-12-19');
  // non-padded and padded are the same bucket; impossible date ignored
  assert.equal(Q.plannerConflicts([
    { id: 1, date: '2026-12-9', start: '10:00', end: '11:00' },
    { id: 2, date: '2026-12-09', start: '10:30', end: '11:30' }]).length, 1);
  assert.equal(Q.plannerConflicts([
    { id: 1, date: '2026-13-01', start: '10:00', end: '11:00' },
    { id: 2, date: '2026-13-01', start: '10:30', end: '11:30' }]).length, 0);
  const carried = Q.carryOverTasks([{ id: 1, date: '٢٠٢٦-١٢-٠٩' }], '2026-12-19');
  assert.equal(carried.length, 1);
  assert.equal(carried[0].carriedFrom, '2026-12-09');
});

test('carryOverTasks: done/completed/cancelled tasks are not resurrected', () => {
  const r = Q.carryOverTasks([
    { id: 1, date: '2026-12-01', status: 'done' },
    { id: 2, date: '2026-12-01', status: 'Completed' },
    { id: 3, date: '2026-12-01', completedAt: 123 },
    { id: 4, date: '2026-12-01', status: 'cancelled' },
    { id: 5, date: '2026-12-01', status: 'pending' }], '2026-12-19');
  assert.deepEqual(r.map((x) => x.id), [5]);
});

test('searchSnippet: spaceless long token cannot blow up the excerpt', () => {
  const r = Q.searchSnippet('x'.repeat(30000) + 'heart' + 'y'.repeat(30000), 'heart');
  assert.equal(r.found, true);
  assert.ok(r.text.length < 400, 'snippet length ' + r.text.length);
  assert.ok(r.text.includes('heart'));
  const normal = Q.searchSnippet('the heart pumps blood through the body', 'heart');
  assert.ok(normal.text.includes('heart pumps'));
});

test('searchChunks: explicit limit 0/negative returns nothing', () => {
  const chunks = [{ id: '1', text: 'heart pumps blood' }];
  assert.deepEqual(S.searchChunks(chunks, 'heart', { limit: 0 }), []);
  assert.deepEqual(S.searchChunks(chunks, 'heart', { limit: -3 }), []);
  assert.equal(S.searchChunks(chunks, 'heart', { limit: 1 }).length, 1);
  assert.equal(S.searchChunks(chunks, 'heart').length, 1);
});

test('time formats: Infinity no longer renders Infinity:NaN', () => {
  assert.equal(S.formatTime(Infinity), '0:00');
  assert.equal(D.formatTimestamp(Infinity), '00:00');
  assert.equal(B.fmtDuration(Infinity), '0:00');
  assert.equal(S.formatTime(3725), '1:02:05');
  assert.equal(D.formatTimestamp(3723), '1:02:03');
});

test('anatomy: vocalised/tatweel/ى spellings resolve, unknown still null', () => {
  assert.equal(S.normalizeAnatomySubject('القَلْب'), 'heart');
  assert.equal(S.normalizeAnatomySubject('القــلب'), 'heart');
  assert.equal(S.normalizeAnatomySubject('الجهاز التنفسى'), 'respiratory');
  assert.equal(S.normalizeAnatomySubject('القلب'), 'heart');
  assert.equal(S.normalizeAnatomySubject('liver'), null); // v5.165 rule kept
});

test('clip: negative/NaN cap clips to empty instead of returning full text', () => {
  assert.equal(B.clip('abcdef', -1), '');
  assert.equal(B.clip('abcdef', NaN), '');
  assert.equal(B.clip('abcdef', Infinity), 'abcdef');
  assert.equal(B.clip('a😀b', 2), 'a');
});

test('stripHtml: unclosed script dropped, hex entities decoded', () => {
  assert.equal(B.stripHtml('hello <script>evil()'), 'hello');
  assert.equal(B.stripHtml('hello <style>.x{color:red}'), 'hello');
  assert.equal(B.stripHtml('&#x627;&#x644; &amp; x'), 'ال & x');
  assert.equal(B.stripHtml('<script>evil()</script>القلب'), 'القلب');
});

test('safeId: Arabic ids are distinct and stable, punctuation still empty', () => {
  const a = T.safeId('القلب-١'), b = T.safeId('الكبد-١');
  assert.ok(a && b && a !== b, a + ' vs ' + b);
  assert.equal(T.safeId('القلب-١'), a); // deterministic: replies still match
  assert.match(a, /^[A-Za-z0-9_.-]+$/); // marker/title safe
  assert.equal(T.safeId('..'), '');
  assert.equal(T.safeId('msg-1'), 'msg-1');
});

test('timestamps: Arabic-Indic digits parse in transcript + retime', () => {
  assert.equal(D.parseTimestamp('١:٠٢:٠٣'), 3723);
  const r = D.parseTranscript('[٠٠:٣٠] القلب\n[٠١:٠٠] الدم');
  assert.equal(r.valid, true);
  assert.deepEqual(r.segments.map((s) => s.startSec), [30, 60]);
  assert.equal(D.parseTimestamp('99:99'), null);
});

test('chunkText: byte budget + content preserved for Arabic/emoji', () => {
  const t = 'القلب يضخ الدم إلى الجسم '.repeat(4437); // ~115k chars, one sentence
  const chunks = B.chunkText(t, 30000);
  assert.ok(chunks.length >= 3);
  assert.ok(chunks.every((c) => Buffer.byteLength(c) <= 30000));
  assert.equal(chunks.join('').replace(/\s+/g, ''), t.replace(/\s+/g, ''));
  const emoji = B.chunkText('😀'.repeat(5000), 3000);
  assert.ok(emoji.every((c) => Buffer.byteLength(c) <= 3000));
  assert.equal(emoji.join(''), '😀'.repeat(5000)); // no split pairs
});

test('version 5.168 wiring + changed modules cache-busted, unchanged kept', () => {
  assert.equal(D.VERSION, '5.168');
  assert.equal(T.version, '5.167'); // transport changed this cycle
  for (const m of ['apex-decisive', 'apex-studio', 'apex-quality', 'apex-bridge'])
    assert.ok(idx.includes(m + '.js?v=5.168'), m);
  assert.ok(idx.includes('apex-zolai-transport.js?v=5.167')); // unchanged in v5.168
  assert.ok(idx.includes("const APP_VERSION = '5.168'"));
  assert.match(sw, /const CACHE = 'apex-27-v5\.168'/);
  assert.ok(idx.includes('wb-anatomy.js?v=5.164'));
  assert.ok(idx.includes('./pdfjs-src.js?v=5.163'));
  assert.ok(idx.includes('apex-design.css?v=5.163'));
  assert.ok(idx.includes('audio-lecture.js?v=5.162'));
});
