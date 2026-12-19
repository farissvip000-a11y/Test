import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const T = require('../apex-zolai-transport.js');
const bridge = fs.readFileSync(new URL('../apex-bridge.js', import.meta.url), 'utf8');
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

test('github issues adapter: send creates issue with unique id, no Contents API', async () => {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (init && init.method === 'POST') return { ok: true, status: 201, json: async () => ({ number: 42 }) };
    return { ok: true, status: 200, json: async () => [] };
  };
  const a = T.createGitHubIssuesAdapter({ repo: 'farissvip000-a11y/apex-mailbox', token: 'dummy', fetchFn });
  assert.equal(a.configured(), true);
  const r = await a.send({ id: 'msg-abc', text: 'سلام' });
  assert.equal(r.ref, 42);
  const post = calls.find(c => c.init && c.init.method === 'POST');
  assert.match(post.url, /\/issues$/);
  assert.doesNotMatch(JSON.stringify(calls.map(c => c.url)), /contents/);
  const body = JSON.parse(post.init.body);
  assert.equal(body.title, '[APEX-ZOLAI] msg-abc');
  assert.match(body.body, /apex-zolai-message:msg-abc/);
});

test('send reuses existing issue for same id (no duplicate)', async () => {
  let posts = 0;
  const fetchFn = async (url, init) => {
    if (init && init.method === 'POST') { posts++; return { ok: true, status: 201, json: async () => ({ number: 9 }) }; }
    return { ok: true, status: 200, json: async () => [{ number: 7, title: '[APEX-ZOLAI] msg-abc' }] };
  };
  const a = T.createGitHubIssuesAdapter({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn });
  const r = await a.send({ id: 'msg-abc', text: 'x' });
  assert.equal(r.ref, 7); assert.equal(r.reused, true); assert.equal(posts, 0);
});

test('size cap rejects oversized envelope honestly', async () => {
  const a = T.createGitHubIssuesAdapter({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn: async () => ({ ok: true, json: async () => [] }) });
  await assert.rejects(() => a.send({ id: 'msg-big', text: 'x'.repeat(60000) }), /message-too-large/);
});

test('poll returns inert reply only with matching marker; envelope stripped', async () => {
  const fetchFn = async (url) => {
    assert.match(url, /issues\/7\/comments/);
    return { ok: true, status: 200, json: async () => [
      { id: 1, body: 'تعليق عادي بلا علامة' },
      { id: 2, body: '<!-- apex-zolai-reply:other --> رد لغيرك' },
      { id: 3, body: '<!-- apex-zolai-reply:msg-abc -->\nالرد النصي\n⟦APEX⟧{"proposals":[{"type":"create_cards"}]}' }
    ] };
  };
  const a = T.createGitHubIssuesAdapter({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn });
  const replies = await a.poll([{ id: 'msg-abc', ref: 7 }]);
  assert.equal(replies.length, 1);
  assert.equal(replies[0].text, 'الرد النصي');
  assert.equal(replies[0].inert, true);
});

test('transport registry is switchable (relay later)', async () => {
  const tr = T.createTransport();
  tr.register({ name: 'relay', configured: () => true, send: async () => ({ ref: 'r1' }), poll: async () => [] });
  assert.equal(tr.use('relay'), true);
  assert.equal(tr.activeName(), 'relay');
  assert.deepEqual(await tr.send({ id: 'x' }), { ref: 'r1' });
});

test('poller: visible only + exponential backoff', async () => {
  let visible = false, polls = 0;
  const p = T.createPoller({ baseMs: 5, maxMs: 40, visible: () => visible,
    poll: async () => { polls++; throw new Error('net'); } });
  p.start();
  await new Promise(r => setTimeout(r, 30));
  assert.equal(polls, 0); // hidden panel: no polling
  visible = true;
  await new Promise(r => setTimeout(r, 60));
  p.stop();
  assert.ok(polls >= 2);
  assert.ok(p.delay() > 5); // backed off after errors
});

test('bridge wiring: Issues + reference Contents, inert import, clear token, copy fallback, no secrets', () => {
  assert.match(bridge, /createGitHubIssuesAdapter/);
  // v5.152: token = Issues + Contents (reference parts) on apex-mailbox only.
  assert.match(bridge, /Issues وContents \(Read and write\)/);
  assert.doesNotMatch(bridge, /contents\/inbox|contents\/outbox/);
  assert.match(bridge, /importInertReply/);
  assert.match(bridge, /مسح التوكن/);
  assert.match(bridge, /https:\/\/wa\.me\/hatch\/link/); // explicit fallback only
  assert.match(bridge, /Primary send NEVER opens WhatsApp or a visible GitHub page/);
  assert.match(bridge, /نسخ وفتح محادثة زولاي \(احتياطي\)/);
  const deliverInner = bridge.slice(bridge.indexOf('function deliverInner'), bridge.indexOf('function showMailboxSetup'));
  assert.doesNotMatch(deliverInner, /window\.open|wa\.me|https:\/\/github\.com/);
  assert.match(bridge, /panelVisible/);
  assert.doesNotMatch(bridge, /github_pat_[A-Za-z0-9_]{10,}|ghp_[A-Za-z0-9]{10,}/);
  assert.match(index, /apex-zolai-transport\.js\?v=5\.152/);
  assert.match(sw, /apex-27-v5\.152/);
  assert.match(sw, /apex-zolai-transport\.js/);
});

test('redact strips token shapes from errors/logs', () => {
  assert.doesNotMatch(T.redact('Bearer github_pat_ABC123xyz failed'), /github_pat_ABC/);
});

test('unknown after POST network drop; read-only check finds existing issue, no second POST', async () => {
  let created = false, posts = 0;
  const fetchFn = async (url, init) => {
    if (init && init.method === 'POST') { posts++; created = true; throw new Error('network-drop'); }
    return { ok: true, status: 200, json: async () => created ? [{ number: 55, title: '[APEX-ZOLAI] msg-unknown' }] : [] };
  };
  const a = T.createGitHubIssuesAdapter({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn });
  await assert.rejects(() => a.send({ id: 'msg-unknown', text: 'x' }), e => e.unknown === true && e.phase === 'create');
  const retry = await a.send({ id: 'msg-unknown', text: 'x' });
  assert.equal(retry.ref, 55); assert.equal(retry.reused, true); assert.equal(posts, 1);
});

test('HTTP errors carry distinct status for Arabic UI mapping', async () => {
  for (const status of [401,403,404,410,422]) {
    const a = T.createGitHubIssuesAdapter({ repo: 'o/apex-mailbox', token: 'dummy',
      fetchFn: async () => ({ ok: false, status, json: async () => ({}) }) });
    await assert.rejects(() => a.send({ id: 'msg-e'+status, text: 'x' }), e => e.status === status && !e.unknown);
  }
});

test('explicit testConnection reads repo/issues silently, write honestly unproven', async () => {
  const calls = [];
  const a = T.createGitHubIssuesAdapter({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn: async (url) => {
    calls.push(String(url));
    return { ok: true, status: 200, json: async () => String(url).includes('/issues') ? [] : { private: true, has_issues: true, permissions: { pull: true } } };
  }});
  const r = await a.testConnection();
  assert.equal(r.private, true); assert.equal(r.issuesEnabled, true); assert.equal(r.canReadIssues, true);
  assert.equal(r.writePermission, 'unproven');
  assert.ok(calls.every(u => u.startsWith('https://api.github.com/repos/o/apex-mailbox')));
});

test('v5.152 guards: CSP/SW, honest states, secret scan, polling, export strip', () => {
  assert.match(index, /connect-src[^"]*https:\/\/api\.github\.com/);
  const swText = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
  assert.match(swText, /r\.method !== 'GET' \|\| u\.origin !== location\.origin/);
  for (const st of ['draft','queued','sending','sent','replied','failed','unknown','needs_attention'])
    assert.match(bridge, new RegExp(st));
  assert.doesNotMatch(bridge, /delivered|read receipt|وصلت زولاي/);
  assert.match(bridge, /envelopeHasSecret/);
  assert.match(bridge, /اختبر الاتصال/);
  assert.match(bridge, /visibilitychange/); assert.match(bridge, /baseMs:5000,maxMs:60000/); assert.match(bridge, /سيغادر APEX ويفتح محادثة زولاي/);
  assert.match(bridge, /panelVisible/);
  assert.match(index, /mailboxToken|token\$/);
  assert.equal((bridge.match(/window\.open/g) || []).length, 1);
  assert.equal((bridge.match(/wa\.me/g) || []).length, 1);
});
