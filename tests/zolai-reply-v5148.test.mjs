import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const T = require('../apex-zolai-transport.js');
const bridge = fs.readFileSync(new URL('../apex-bridge.js', import.meta.url), 'utf8');

test('real marker comments #3/#4 parse as plain Zolai text, no JSON/Gemini', async () => {
  const bodies = {
    3: '<!-- apex-zolai-reply:msg_bedc4e9367264fcc -->\nألو فارس 👋 وصلتني رسالتك من داخل APEX، وأنا زولاي.',
    4: '<!-- apex-zolai-reply:msg_489ebbda870d4316 -->\nوصلت الرسالة التانية يا فارس ✅'
  };
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url: String(url), init });
    const n = String(url).match(/issues\/(\d+)\/comments/)[1];
    return { ok: true, status: 200, json: async () => [{ id: 900 + Number(n), body: bodies[n] }] };
  };
  const a = T.createGitHubIssuesAdapter({ repo: 'farissvip000-a11y/apex-mailbox', token: 'dummy', fetchFn });
  const replies = await a.poll([
    { id: 'msg_489ebbda870d4316', ref: 4 },
    { id: 'msg_bedc4e9367264fcc', ref: 3 }
  ]);
  assert.equal(replies.length, 2);
  assert.match(replies[0].text, /ألو فارس/);
  assert.match(replies[1].text, /الرسالة التانية/);
  assert.ok(replies.every(r => r.inert && !r.text.includes('apex-zolai-reply')));
  assert.ok(calls.every(c => c.init.cache === 'no-store')); // never stale HTTP cache
  assert.ok(calls.every(c => /per_page=100/.test(c.url)));
});

test('comment fetch error surfaces instead of silent empty', async () => {
  const a = T.createGitHubIssuesAdapter({ repo: 'o/apex-mailbox', token: 'dummy',
    fetchFn: async () => ({ ok: false, status: 403, json: async () => ({}) }) });
  await assert.rejects(() => a.poll([{ id: 'msg-x', ref: 3 }]), e => e.status === 403);
});

test('poller kick polls immediately, single chain', async () => {
  let polls = 0;
  const p = T.createPoller({ baseMs: 10000, maxMs: 60000, visible: () => true,
    poll: async () => { polls++; } });
  p.start(); p.kick(); p.kick();
  await new Promise(r => setTimeout(r, 30));
  p.kick();
  await new Promise(r => setTimeout(r, 30));
  p.stop();
  assert.equal(polls, 2);
});

test('bridge: manual sync, pending without envelope, system bubbles not Gemini', () => {
  assert.match(bridge, /مزامنة الردود/);
  assert.match(bridge, /function syncMailbox/);
  assert.match(bridge, /syncMailbox: syncMailbox/);
  assert.match(bridge, /نظام APEX/);
  assert.match(bridge, /by:'system',text:'تعذّر فحص ردود بريد زولاي/);
  const pollInner = bridge.slice(bridge.indexOf('function pollMailboxInner'), bridge.indexOf('var mailboxPoller'));
  assert.doesNotMatch(pollInner, /&&m\.envelope/);
  assert.match(pollInner, /slice\(\)\.reverse\(\)/);
  assert.match(bridge, /m\.replyTo===reply\.replyTo&&m\.text===reply\.text/); // dedupe bubble
});

test('diagnostics + rejected marker goes to review, never dropped', async () => {
  const fetchFn = async () => ({ ok: true, status: 200, json: async () => [
    { id: 11, body: '<!-- apex-zolai-reply:someone-else -->\nرد بمعرف خاطئ' },
    { id: 12, body: '<!-- apex-zolai-reply:msg-x -->\nالرد الصحيح' },
    { id: 13, body: 'تعليق عادي' }
  ]});
  const a = T.createGitHubIssuesAdapter({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn });
  const replies = await a.poll([{ id: 'msg-x', ref: 3 }]);
  assert.equal(replies.length, 1);
  assert.equal(replies.diagnostics.comments, 3);
  assert.equal(replies.diagnostics.markers, 2);
  assert.equal(replies.diagnostics.matched, 1);
  assert.equal(replies.rejected.length, 1);
  assert.equal(replies.rejected[0].commentId, 11);
  assert.match(bridge, /رد بريد يحتاج مراجعة/);
  assert.match(bridge, /lastMailboxDiag/);
});
