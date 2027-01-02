import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const B = require('./../apex-real100-b07.js');

test('registry: exactly updates 91-100, each key is a real function', () => {
  assert.equal(B.UPDATES.length, 10);
  assert.deepEqual(B.UPDATES.map(u => u.id), [91, 92, 93, 94, 95, 96, 97, 98, 99, 100]);
  for (const u of B.UPDATES) assert.equal(typeof B[u.key], 'function', u.key);
});

test('91 escapeHtml neutralizes markup and quotes', () => {
  assert.equal(B.escapeHtml('<img src=x onerror="a">'), '&lt;img src=x onerror=&quot;a&quot;&gt;');
  assert.equal(B.escapeHtml("a & b's"), 'a &amp; b&#39;s');
  assert.equal(B.escapeHtml(null), '');
});

test('92 sanitizeUrl allows safe, blocks dangerous schemes', () => {
  assert.equal(B.sanitizeUrl('https://example.com/x'), 'https://example.com/x');
  assert.equal(B.sanitizeUrl('/lessons/1'), '/lessons/1');
  assert.equal(B.sanitizeUrl('#top'), '#top');
  assert.equal(B.sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(B.sanitizeUrl(' JaVaScRiPt:alert(1)'), null);
  assert.equal(B.sanitizeUrl('data:text/html,<script>1</script>'), null);
  assert.equal(B.sanitizeUrl(''), null);
});

test('93 sanitizeHtml keeps allowlist tags, drops scripts/handlers/attrs', () => {
  const out = B.sanitizeHtml('<p onclick="x">hi <b>bold</b><script>alert(1)</script><a href="javascript:1">link</a><img src=x onerror=y></p>');
  assert.equal(out, '<p>hi <b>bold</b>link</p>');
  assert.ok(!/script|onerror|onclick|javascript/i.test(out));
  assert.equal(B.sanitizeHtml('<style>body{}</style>ok<br>next'), 'ok<br>next');
});

test('94 validateImport enforces size, extension, safe name', () => {
  assert.equal(B.validateImport({ name: 'lesson.pdf', size: 1024 }).ok, true);
  assert.ok(B.validateImport({ name: 'big.pdf', size: 26 * 1024 * 1024 }).errors.includes('too-large'));
  assert.ok(B.validateImport({ name: 'evil.exe', size: 10 }).errors.includes('extension-not-allowed'));
  assert.ok(B.validateImport({ name: '../lesson.pdf', size: 10 }).errors.includes('unsafe-name'));
  assert.ok(B.validateImport({ name: 'empty.pdf', size: 0 }).errors.includes('empty-file'));
  const batch = B.validateImportBatch(
    [{ name: 'a.pdf', size: 10 }, { name: 'b.pdf', size: 10 }],
    { maxFiles: 1 });
  assert.equal(batch.ok, false);
  assert.ok(batch.errors.includes('too-many-files'));
  assert.equal(batch.totalBytes, 20);
});

test('95 maskSecret/redactSecrets hide keys, keep normal text', () => {
  assert.equal(B.maskSecret('abcdefgh1234'), '****1234');
  assert.equal(B.maskSecret('short'), '****');
  const r = B.redactSecrets('key=sk-abcdefgh12345678 and Bearer abcdefgh12345678, lesson about anatomy');
  assert.ok(!r.includes('abcdefgh12345678'));
  assert.ok(r.includes('lesson about anatomy'));
  assert.ok(!B.redactSecrets('api_key: AIzaSyABCDEFGHIJKLMNOP').includes('AIzaSyABCDEFGHIJKLMNOP'));
});

test('96 error log is bounded, redacted, truncated, clearable', () => {
  const log = B.createErrorLog({ capacity: 2, maxMessage: 30 });
  log.push(new Error('first'), 'boot', 1000);
  log.push('token=sk-abcdefgh12345678 failed badly here', 'sync', 2000);
  log.push('third', 'sync', 3000);
  assert.equal(log.size(), 2);
  const list = log.list();
  assert.equal(list[0].at, 2000);
  assert.ok(!list[0].message.includes('abcdefgh12345678'));
  assert.ok(list[0].message.length <= 30);
  log.clear();
  assert.equal(log.size(), 0);
});

test('97 safeJsonParse enforces size/depth and reports bad JSON', () => {
  assert.deepEqual(B.safeJsonParse('{"a":[1,2]}').value, { a: [1, 2] });
  assert.equal(B.safeJsonParse('{bad').error, 'invalid-json');
  assert.equal(B.safeJsonParse('{"a":1}', { maxBytes: 3 }).error, 'too-large');
  let deep = '1'; for (let i = 0; i < 30; i++) deep = `{"a":${deep}}`;
  assert.equal(B.safeJsonParse(deep).error, 'too-deep');
});

test('98 release gate blocks on required failures, scores honestly', () => {
  const pass = B.evaluateReleaseGate([
    { id: 'tests', required: true, passed: true },
    { id: 'offline', required: true, passed: true },
    { id: 'polish', required: false, passed: false }]);
  assert.equal(pass.ok, true);
  assert.equal(pass.score, 67);
  assert.deepEqual(pass.failedOptional, ['polish']);
  const blocked = B.evaluateReleaseGate([
    { id: 'tests', required: true, passed: false },
    { id: 'offline', required: true, passed: true }]);
  assert.equal(blocked.ok, false);
  assert.deepEqual(blocked.blockers, ['tests']);
  assert.equal(B.evaluateReleaseGate([]).ok, false);
});

test('99 scanReleaseRisks finds risky patterns and forbidden terms', () => {
  assert.equal(B.scanReleaseRisks('<p>clean lesson</p>').ok, true);
  const bad = B.scanReleaseRisks('<button onclick="x()">go</button><script>eval(y)</script>', ['whiteboard']);
  assert.ok(bad.findings.includes('inline-event-handler'));
  assert.ok(bad.findings.includes('eval'));
  assert.ok(B.scanReleaseRisks('the Whiteboard feature', ['whiteboard']).findings.includes('forbidden:whiteboard'));
});

test('100 checksum is deterministic and detects tampering', () => {
  const c = B.checksum('APEX lesson 1');
  assert.match(c, /^[0-9a-f]{8}$/);
  assert.equal(B.checksum('APEX lesson 1'), c);
  assert.equal(B.verifyChecksum('APEX lesson 1', c), true);
  assert.equal(B.verifyChecksum('APEX lesson 2', c), false);
  assert.notEqual(B.checksum('درس'), B.checksum('درس '));
});
