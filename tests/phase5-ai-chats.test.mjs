// Phase5 (Fariss 2026-12-23): AI file menu never silently dead, ask-about-file
// + Zolai panel + doctor chat full-screen WhatsApp-like, send states with
// retry (no silent loss), announced 25MB file cap (none existed in code).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const T = require('../apex-zolai-transport.js');
const ai = readFileSync(new URL('../apex-ai.js', import.meta.url), 'utf8');
const bridge = readFileSync(new URL('../apex-bridge.js', import.meta.url), 'utf8');

test('file cap: announced 25MB, enforced on upload before any network', async () => {
  assert.equal(T.MAX_FILE_BYTES, 25 * 1024 * 1024);
  assert.match(T.fileLimitText(30 * 1048576), /25MB/);
  const up = T.createReferenceUploader({ repo: 'o/apex-mailbox', token: 'x', fetchFn: () => { throw new Error('must not fetch'); } });
  await assert.rejects(
    up.upload({ name: 'big.pdf', blob: { size: T.MAX_FILE_BYTES + 1, type: 'application/pdf' } }),
    (e) => e.code === 'file-too-large' && e.limit === T.MAX_FILE_BYTES);
  assert.match(T.fileErrorText({ code: 'file-too-large', size: 30 * 1048576 }), /لم يُرفع شيء/);
});

test('file cap: oversized inbox manifest rejected with Arabic reason', () => {
  const sha = 'a'.repeat(64);
  assert.throws(
    () => T.validateOutboxManifest({ from: 'zolai', name: 'x.pdf', size: T.MAX_FILE_BYTES + 1, sha256: sha, parts: [] }, sha.slice(0, 16)),
    (e) => e.reason === 'file-too-large');
  assert.match(T.inboxErrorText({ code: 'bad-manifest', reason: 'file-too-large' }), /25MB/);
  // exactly at the cap still validates (parts sum must match)
  const parts = T.planFileChunks(T.MAX_FILE_BYTES).map((c, i) => ({ name: 'part-' + String(i).padStart(4, '0') + '.bin', size: c.length }));
  const man = T.validateOutboxManifest({ from: 'zolai', name: 'x.pdf', size: T.MAX_FILE_BYTES, sha256: sha, parts }, sha.slice(0, 16));
  assert.equal(man.size, T.MAX_FILE_BYTES);
});

test('key status visible before tap: nokey/dead/saved, dead remembered', () => {
  assert.match(ai, /function keyStatus\(/);
  assert.match(ai, /المفتاح المحفوظ ميت/);
  assert.match(ai, /لا مفتاح محفوظ/);
  assert.match(ai, /markKeyDead\(provider\)/);
  assert.match(ai, /clearKeyDead\(p\)/); // new key clears dead label
  assert.match(ai, /apex-keybar/);
});

test('file AI menu: every item explains or works, no silent return', () => {
  const menu = ai.slice(ai.indexOf('function aiMenu'), ai.indexOf('// ---------- v3:'));
  assert.match(menu, /keyStatus/);
  assert.match(menu, /apex-menu-item/);
  assert.match(menu, /المحادثة الصوتية مفتوحة بالفعل/);
  assert.doesNotMatch(menu, /if \(window\.APEX_LIVE\.active\(\)\) return;/);
});

test('chats full-screen: bubbles, pinned composer, advanced folded, retry', () => {
  assert.match(ai, /apex-chat-full/);
  assert.match(ai, /apex-chat-comp/);
  assert.match(ai, /apex-adv/);
  assert.match(ai, /جارٍ الإرسال…/);
  assert.match(ai, /فشل الإرسال — سؤالك محفوظ هنا/);
  assert.match(ai, /إعادة الإرسال/);
  assert.match(bridge, /100dvh/);
  assert.match(bridge, /zb-composer/);
  assert.match(bridge, /zb-tools/);
  assert.match(bridge, /retryMessage/);
  assert.match(bridge, /فحص البريد ثم إعادة الإرسال/); // unknown: poll before resend
  assert.match(bridge, /حد حجم الملف: 25MB/);
  assert.match(bridge, /✕ خروج/);
  assert.match(bridge, /ui\.fab\.style\.display = 'none'/); // floaters never cover chat
});

test('sync always reports its result; empty send explains', () => {
  assert.match(bridge, /مزامنة الردود: وصل/);
  assert.match(bridge, /فشلت مزامنة الردود/);
  assert.match(bridge, /اكتب رسالتك أولًا/);
});
