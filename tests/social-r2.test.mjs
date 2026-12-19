// Team D round 2: social.js hardening tests with a mocked Supabase (fetch) client.
// Loads social.js in a vm sandbox with stubbed browser globals; no network, no DOM rendering.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = readFileSync(join(root, 'social.js'), 'utf8');

function jwt(sub) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return b64({ alg: 'none' }) + '.' + b64({ sub }) + '.sig';
}

function makeEnv() {
  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const calls = [];
  let handler = () => ({ status: 200, json: {} });
  const fetchMock = (url, opts) => {
    calls.push({ url, opts });
    const r = handler(url, opts, calls.length);
    if (r && r.throw) return Promise.reject(r.throw);
    return Promise.resolve({
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      headers: { get: (h) => (r.headers && r.headers[h.toLowerCase()]) || null },
      text: () => Promise.resolve(typeof r.json === 'string' ? r.json : JSON.stringify(r.json ?? {})),
    });
  };
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    URLSearchParams, TextEncoder, atob, btoa, Promise, JSON, Math, Date,
    crypto: globalThis.crypto,
    localStorage,
    navigator: { onLine: true },
    location: { search: '', pathname: '/index.html', hash: '', origin: 'https://preview.local', href: '' },
    history: { replaceState() {} },
    document: { documentElement: { lang: 'ar' }, createElement: () => ({ style: {}, appendChild() {}, addEventListener() {} }), head: { appendChild() {} }, body: { appendChild() {} } },
    fetch: fetchMock,
    addEventListener() {},
    APEX_SOCIAL_CONFIG: { url: 'https://mock.supabase.co', anonKey: 'anon-key' },
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(SRC, sandbox);
  const T = sandbox.ApexSocial._test;
  assert.ok(T, 'social.js exposes _test internals');
  const signInAs = (sub, expiresInSec = 3600) => T.store({
    access_token: jwt(sub), refresh_token: 'refresh-' + sub,
    expires_at: Math.floor(Date.now() / 1000) + expiresInSec,
  });
  return { T, calls, store, sandbox, signInAs, setHandler: (h) => { handler = h; } };
}

const rpcCalls = (calls, fn) => calls.filter((c) => c.url.includes('/rpc/' + fn));
const tokenCalls = (calls) => calls.filter((c) => c.url.includes('/auth/v1/token'));

test('401 refreshes the session once and retries the request once', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  let n = 0;
  e.setHandler((url) => {
    if (url.includes('/auth/v1/token')) return { status: 200, json: { access_token: jwt('user-a'), refresh_token: 'r2', expires_in: 3600 } };
    n++; return n === 1 ? { status: 401, json: { message: 'JWT expired' } } : { status: 200, json: [{ ok: 1 }] };
  });
  const r = await e.T.rpc('list_friends');
  assert.deepEqual(r, [{ ok: 1 }]);
  assert.equal(rpcCalls(e.calls, 'list_friends').length, 2, 'original + one retry');
  assert.equal(tokenCalls(e.calls).length, 1, 'exactly one refresh');
});

test('401 with a dead refresh token clears the session and reports session_expired', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.setHandler((url) => url.includes('/auth/v1/token')
    ? { status: 400, json: { message: 'invalid_grant' } }
    : { status: 401, json: { message: 'JWT expired' } });
  await assert.rejects(() => e.T.rpc('list_friends'), /session_expired/);
  assert.equal(e.T.session(), null, 'session cleared');
});

test('403 is not retried and maps to the friendly forbidden message', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.setHandler(() => ({ status: 403, json: { message: 'permission denied for table profiles' } }));
  const err = await e.T.rpc('update_profile', {}).catch((x) => x);
  assert.equal(rpcCalls(e.calls, 'update_profile').length, 1, 'no retry on 403');
  const txt = e.T.errText(err);
  assert.match(txt, /صلاحية/, 'Arabic forbidden message');
  assert.doesNotMatch(txt, /permission denied|profiles/, 'raw server text must not leak');
});

test('429 waits for Retry-After and retries exactly once', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  let n = 0;
  e.setHandler(() => { n++; return n === 1 ? { status: 429, json: {}, headers: { 'retry-after': '0' } } : { status: 200, json: [] }; });
  await e.T.rpc('list_friends');
  assert.equal(n, 2);
  // second scenario: persistent 429 -> throws after one retry
  const e2 = makeEnv(); e2.signInAs('user-a');
  let m = 0;
  e2.setHandler(() => { m++; return { status: 429, json: {}, headers: { 'retry-after': '0' } }; });
  const err = await e2.T.rpc('list_friends').catch((x) => x);
  assert.equal(m, 2, 'one original + one retry, never more');
  assert.equal(err.status, 429);
  assert.match(e2.T.errText(err), /طلبات كثيرة/);
});

test('503 retries once for read RPCs but never for mutations', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  let n = 0;
  e.setHandler((url) => {
    if (url.includes('list_friends')) { n++; return n === 1 ? { status: 503, json: {} } : { status: 200, json: [] }; }
    return { status: 503, json: {} };
  });
  await e.T.rpc('list_friends');
  assert.equal(n, 2, 'read retried once');
  await assert.rejects(() => e.T.rpc('send_dm', { p_user: 'b', p_body: 'hi' }));
  assert.equal(rpcCalls(e.calls, 'send_dm').length, 1, 'mutation not auto-retried');
});

test('network failure on a mutation queues it instead of losing it', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.setHandler(() => ({ throw: new TypeError('Failed to fetch') }));
  const r = await e.T.act('send_friend_request', { p_user: 'user-b' });
  assert.equal(r.queued, true);
  const q = e.T.readQueue();
  assert.equal(q.length, 1);
  assert.equal(q[0].fn, 'send_friend_request');
  assert.equal(q[0].uid, 'user-a');
  assert.ok(q[0].cid, 'queued item carries a client id');
});

test('offline actions queue and flush sends each exactly once', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.sandbox.navigator.onLine = false;
  await e.T.act('send_friend_request', { p_user: 'user-b' });
  await e.T.act('send_friend_request', { p_user: 'user-b' }); // double-tap offline
  assert.equal(e.T.readQueue().length, 1, 'dedupe: identical queued action kept once');
  e.sandbox.navigator.onLine = true;
  const sent = [];
  e.setHandler((url, opts) => { sent.push(JSON.parse(opts.body)); return { status: 200, json: {} }; });
  const done = await e.T.flush();
  assert.equal(done, 1);
  assert.equal(sent.length, 1, 'sent once');
  assert.equal(e.T.readQueue().length, 0, 'queue drained');
});

test('message queue: same client id dedupes, distinct sends do not', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.T.enqueue('send_dm', { p_user: 'b', p_body: 'سلام' }, 'cid-1');
  e.T.enqueue('send_dm', { p_user: 'b', p_body: 'سلام' }, 'cid-1'); // retry of the same send
  e.T.enqueue('send_dm', { p_user: 'b', p_body: 'سلام' }, 'cid-2'); // user really sent it twice
  assert.equal(e.T.readQueue().length, 2);
});

test('flush preserves order and stops at the first network failure', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.T.enqueue('send_dm', { p_user: 'b', p_body: 'one' }, 'c1');
  e.T.enqueue('send_dm', { p_user: 'b', p_body: 'two' }, 'c2');
  e.T.enqueue('send_dm', { p_user: 'b', p_body: 'three' }, 'c3');
  let n = 0; const sent = [];
  e.setHandler((url, opts) => { n++; if (n === 2) return { throw: new TypeError('down') }; sent.push(JSON.parse(opts.body).p_body); return { status: 200, json: {} }; });
  await e.T.flush();
  assert.deepEqual(sent, ['one'], 'third message must not jump ahead of the failed second');
  const q = e.T.readQueue();
  assert.deepEqual(q.map((x) => x.body.p_body), ['two', 'three'], 'order preserved in queue');
  assert.equal(q[0].tries, 1, 'failed item records the attempt');
});

test('cross-user isolation: flush never sends another account\u2019s queued actions', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.T.enqueue('send_friend_request', { p_user: 'user-c' });
  e.signInAs('user-b'); // different account on the same device
  let sent = 0;
  e.setHandler(() => { sent++; return { status: 200, json: {} }; });
  const done = await e.T.flush();
  assert.equal(done, 0);
  assert.equal(sent, 0, 'A\u2019s action must not be sent as B');
  assert.equal(e.T.readQueue().length, 1, 'A\u2019s item stays stored');
  e.signInAs('user-a');
  assert.equal(await e.T.flush(), 1, 'A\u2019s item sends when A returns');
});

test('flush keeps items on 429 and drops definitive 4xx rejections', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.T.enqueue('send_friend_request', { p_user: 'b' });
  e.setHandler(() => ({ status: 429, json: {}, headers: { 'retry-after': '0' } }));
  await e.T.flush();
  assert.equal(e.T.readQueue().length, 1, 'throttled item kept for later');
  e.setHandler((url) => url.includes('send_friend_request') ? { status: 400, json: { message: 'already_related' } } : { status: 200, json: {} });
  await e.T.flush();
  assert.equal(e.T.readQueue().length, 0, 'definitive rejection dropped');
});

test('concurrent fresh() calls share a single refresh request', async () => {
  const e = makeEnv(); e.signInAs('user-a', 30); // expires within the 60s margin
  e.setHandler(() => ({ status: 200, json: { access_token: jwt('user-a'), refresh_token: 'r2', expires_in: 3600 } }));
  await Promise.all([e.T.fresh(), e.T.fresh(), e.T.fresh()]);
  assert.equal(tokenCalls(e.calls).length, 1);
});

test('fresh() does not refresh a healthy session', async () => {
  const e = makeEnv(); e.signInAs('user-a', 3600);
  e.setHandler(() => ({ status: 200, json: {} }));
  await e.T.fresh();
  assert.equal(tokenCalls(e.calls).length, 0);
});

test('validateMsg enforces non-empty and the 1000-character cap', () => {
  const e = makeEnv();
  assert.throws(() => e.T.validateMsg('   '), /msg_empty/);
  assert.throws(() => e.T.validateMsg('x'.repeat(1001)), /msg_too_long/);
  assert.equal(e.T.validateMsg('  مرحبا  '), 'مرحبا');
  assert.equal(e.T.validateMsg('x'.repeat(1000)).length, 1000);
});

test('validateAvatarMeta rejects wrong types and oversized inputs', () => {
  const e = makeEnv();
  assert.throws(() => e.T.validateAvatarMeta({ type: 'image/gif', size: 100 }), /avatar_type/);
  assert.throws(() => e.T.validateAvatarMeta({ type: 'image/svg+xml', size: 100 }), /avatar_type/);
  assert.throws(() => e.T.validateAvatarMeta({ type: 'image/png', size: 11 * 1024 * 1024 }), /avatar_too_large/);
  e.T.validateAvatarMeta({ type: 'image/webp', size: 500000 }); // ok
});

test('errText never leaks raw server detail', () => {
  const e = makeEnv();
  const err = new Error('relation "public.profiles" does not exist at character 15'); err.status = 400;
  const txt = e.T.errText(err);
  assert.doesNotMatch(txt, /profiles|relation/);
  const err5 = new Error('upstream connect error'); err5.status = 502;
  assert.match(e.T.errText(err5), /الخادم مشغول/);
});

test('mute is per-account and toggles cleanly', () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.T.toggleMute('user-b');
  assert.equal(e.T.isMuted('user-b'), true);
  e.signInAs('user-c');
  assert.equal(e.T.isMuted('user-b'), false, 'B\u2019s mute list is separate');
  e.signInAs('user-a');
  assert.equal(e.T.isMuted('user-b'), true);
  e.T.toggleMute('user-b');
  assert.equal(e.T.isMuted('user-b'), false);
});

test('deleteAccount purges only the deleted account\u2019s local data', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.T.enqueue('send_friend_request', { p_user: 'x' });
  e.T.toggleMute('user-b');
  e.signInAs('user-b');
  e.T.enqueue('send_friend_request', { p_user: 'y' });
  e.signInAs('user-a');
  e.setHandler(() => ({ status: 200, json: {} }));
  await e.T.deleteAccount('DELETE');
  assert.equal(e.T.session(), null);
  const q = e.T.readQueue();
  assert.equal(q.length, 1, 'other account\u2019s queued item survives');
  assert.equal(q[0].uid, 'user-b');
  e.signInAs('user-a');
  assert.equal(e.T.isMuted('user-b'), false, 'mute list purged');
});

test('sendMsg offline queues with a pending entry that flush clears', async () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.sandbox.navigator.onLine = false;
  const r = await e.T.sendMsg('send_dm', { p_user: 'b', p_body: 'أهلا' }, 'dm:b');
  assert.equal(r.queued, true);
  assert.equal(e.T.ui.pendingMsgs[r.cid].queued, true);
  e.sandbox.navigator.onLine = true;
  e.setHandler(() => ({ status: 200, json: {} }));
  await e.T.flush();
  assert.equal(e.T.ui.pendingMsgs[r.cid], undefined, 'pending cleared after send');
  assert.equal(e.T.readQueue().length, 0);
});

test('legacy queue items are migrated with client ids and the current uid', () => {
  const e = makeEnv(); e.signInAs('user-a');
  e.store.set('apex_social_queue', JSON.stringify([{ fn: 'send_friend_request', body: { p_user: 'b' } }]));
  const q = e.T.readQueue();
  assert.equal(q.length, 1);
  assert.ok(q[0].cid);
  assert.equal(q[0].uid, 'user-a');
});

test('queue cap rejects new items beyond QUEUE_MAX', () => {
  const e = makeEnv(); e.signInAs('user-a');
  for (let i = 0; i < 100; i++) e.T.enqueue('send_dm', { p_user: 'b', p_body: 'm' + i }, 'c' + i);
  assert.throws(() => e.T.enqueue('send_dm', { p_user: 'b', p_body: 'overflow' }, 'cX'), /queue_full/);
});
