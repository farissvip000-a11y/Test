import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const B = require('./../apex-real100-b02.js');

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }

/* Exposure / environment */
t('exposes API without DOM, lists updates 16-30', () => {
  assert.equal(typeof B.offlineStatus, 'function');
  assert.deepEqual(B.updates, [16,17,18,19,20,21,22,23,24,25,26,27,28,29,30]);
  assert.equal(globalThis.APEX100B02, B);
});

/* 16 */ t('16 offlineStatus online/offline/unknown', () => {
  assert.deepEqual(B.offlineStatus({ onLine: false }),
    { known: true, online: false, offline: true, label: 'offline' });
  assert.equal(B.offlineStatus({ onLine: true }).label, 'online');
  assert.equal(B.offlineStatus({}).known, false);
  assert.equal(B.offlineStatus(null).online, null);
});

/* 17 */ t('17 connectionQuality tiers + saveData', () => {
  const fast = B.connectionQuality({ effectiveType: '4g', downlink: 10, rtt: 50 });
  assert.equal(fast.tier, 'fast'); assert.ok(fast.score >= 75);
  const slow = B.connectionQuality({ effectiveType: 'slow-2g', saveData: true });
  assert.equal(slow.tier, 'very-slow'); assert.equal(slow.saveData, true);
  assert.equal(B.connectionQuality(null).effectiveType, null);
});

/* 18 */ t('18 storageSummary percent/pressure/human + formatBytes', () => {
  const s = B.storageSummary({ usage: 900, quota: 1000 });
  assert.equal(s.usedPercent, 90); assert.equal(s.pressure, 'critical');
  assert.equal(s.freeBytes, 100);
  assert.equal(B.storageSummary({}).pressure, 'unknown');
  assert.equal(B.formatBytes(1536), '1.5 KB');
  assert.equal(B.formatBytes(0), '0 B');
});

/* 19+20 */ t('19/20 safeStorage namespaced JSON round-trip, keys isolated', () => {
  const raw = {};
  const backing = {
    get length() { return Object.keys(raw).length; },
    key: i => Object.keys(raw)[i],
    getItem: k => (k in raw ? raw[k] : null),
    setItem: (k, v) => { raw[k] = String(v); },
    removeItem: k => { delete raw[k]; },
  };
  raw['unrelated'] = 'keep-me';
  const st = B.safeStorage(backing);
  assert.equal(st.persistent, true);
  assert.equal(st.set('settings', { theme: 'calm' }).ok, true);
  assert.ok('apex100b02:settings' in raw);            // namespaced (20)
  assert.deepEqual(st.get('settings'), { theme: 'calm' });
  assert.equal(st.get('missing', 'fallback'), 'fallback');
  assert.deepEqual(st.keys(), ['settings']);          // unrelated key untouched
  st.remove('settings');
  assert.equal(st.get('settings'), null);
  assert.equal(raw['unrelated'], 'keep-me');          // no wipe
});

t('19 safeStorage survives throwing/blocked localStorage (memory fallback)', () => {
  const hostile = { get length() { throw new Error('denied'); },
    key() { throw new Error('denied'); }, getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  const st = B.safeStorage(hostile);
  assert.equal(st.persistent, false);
  assert.equal(st.set('a', 1).ok, true);
  assert.equal(st.get('a'), 1);
  const none = B.safeStorage(null);                   // Node: no DOM/localStorage
  none.set('x', [1, 2]); assert.deepEqual(none.get('x'), [1, 2]);
});

/* 21 */ t('21 cacheInventory totals/byKind/largest, ignores junk', () => {
  const inv = B.cacheInventory([
    { name: 'shell', kind: 'code', bytes: 100 },
    { name: 'model', kind: 'anatomy', bytes: 900 },
    { name: 'css', kind: 'code', size: 50 }, null, 'junk',
  ]);
  assert.equal(inv.count, 3); assert.equal(inv.totalBytes, 1050);
  assert.equal(inv.byKind.code, 150); assert.equal(inv.largest.name, 'model');
  assert.equal(B.cacheInventory(null).totalBytes, 0);
});

/* 22 */ t('22 staleness fresh/stale/unknown', () => {
  assert.equal(B.staleness(1000, 5000, 3000).stale, false);
  assert.equal(B.staleness(1000, 5000, 3000).remainingMs, 3000);
  assert.equal(B.staleness(1000, 5000, 9000).stale, true);
  assert.equal(B.staleness(NaN, 5000, 9000).known, false);
});

/* 23 */ t('23 compareVersions incl. APEX build suffixes', () => {
  assert.equal(B.compareVersions('10.20270101.14', '10.20270101.9'), 1);
  assert.equal(B.compareVersions('10.0', '10.0.0'), 0);
  assert.equal(B.compareVersions('v9.5', '10'), -1);
});

/* 24 */ t('24 updateDecision update/up-to-date/downgrade-blocked', () => {
  assert.equal(B.updateDecision('10.20270101.14', '10.20270101.15').action, 'update-available');
  assert.equal(B.updateDecision('10.1', '10.1').action, 'up-to-date');
  const d = B.updateDecision('10.2', '10.1');
  assert.equal(d.action, 'downgrade-blocked'); assert.equal(d.safe, false);
});

/* 25 */ t('25 offlineQueue dedupe/FIFO/ack/fail + persistence', () => {
  const st = B.safeStorage(null);
  const q = B.offlineQueue(st);
  assert.equal(q.enqueue({ type: 'x' }).ok, false);           // id required
  q.enqueue({ id: 'a', type: 'send', payload: 1 });
  assert.equal(q.enqueue({ id: 'a', type: 'send' }).deduped, true);
  q.enqueue({ id: 'b', type: 'send' });
  assert.equal(q.size(), 2); assert.equal(q.peek().id, 'a');   // FIFO
  assert.equal(q.fail('a').attempts, 1);
  assert.equal(q.ack('a').removed, 1);
  const reopened = B.offlineQueue(st);                          // persisted
  assert.equal(reopened.size(), 1); assert.equal(reopened.peek().id, 'b');
});

/* 26 */ t('26 retryDelayMs exponential, capped, deterministic jitter', () => {
  assert.equal(B.retryDelayMs(1), 1000);
  assert.equal(B.retryDelayMs(3), 4000);
  assert.equal(B.retryDelayMs(99), 60000);                      // cap
  assert.equal(B.retryDelayMs(2, { jitterSeed: 7 }), B.retryDelayMs(2, { jitterSeed: 7 }));
  assert.ok(B.retryDelayMs(2, { jitterSeed: 7 }) <= 60000);
});

/* 27 */ t('27 downloadPolicy defer/ask/allow/user-approved (no network)', () => {
  const big = 40 * 1024 * 1024;
  assert.equal(B.downloadPolicy(big, { effectiveType: '2g' }).decision, 'defer');
  assert.equal(B.downloadPolicy(big, { effectiveType: '4g', saveData: true }).decision, 'defer');
  assert.equal(B.downloadPolicy(big, { effectiveType: '3g' }).decision, 'ask');
  assert.equal(B.downloadPolicy(1000, { effectiveType: '2g' }).decision, 'allow');
  assert.equal(B.downloadPolicy(big, { effectiveType: '2g' }, { userApproved: true }).decision, 'allow');
});

/* 28 */ t('28 chunkPlan resume ranges/percent/complete', () => {
  const p = B.chunkPlan(1000, 300, 400);
  assert.equal(p.remainingBytes, 600); assert.equal(p.percentDone, 40);
  assert.deepEqual(p.ranges.map(r => [r.start, r.end]), [[400, 699], [700, 999]]);
  assert.equal(B.chunkPlan(1000, 300, 1000).complete, true);
  assert.equal(B.chunkPlan(1000, 300, 5000).alreadyHaveBytes, 1000); // clamped
});

/* 29 */ t('29 checksum stable, detects edits, Arabic text', () => {
  const c = B.checksum('APEX عضلة');
  assert.equal(c, B.checksum('APEX عضلة'));
  assert.match(c, /^[0-9a-f]{8}$/);
  assert.equal(B.verifyChecksum('APEX عضلة', c), true);
  assert.equal(B.verifyChecksum('APEX عضلة!', c), false);
  assert.equal(B.verifyChecksum('x', null), false);
});

/* 30 */ t('30 backup envelope validate/tamper/merge preview (no overwrite)', () => {
  const env = B.backupEnvelope({ notes: ['a'], level: 2 }, { appVersion: '10', createdAt: 123 });
  assert.equal(B.validateBackup(env).valid, true);
  const tampered = { ...env, data: { notes: ['hacked'], level: 2 } };
  const v = B.validateBackup(tampered);
  assert.equal(v.valid, false); assert.ok(v.errors.join(' ').includes('checksum'));
  assert.equal(B.validateBackup({ format: 'other' }).valid, false);
  const current = { notes: ['a'], level: 1 };
  const prev = B.mergePreview(current, env.data);
  assert.deepEqual(prev.changed, ['level']); assert.deepEqual(prev.unchanged, ['notes']);
  assert.equal(current.level, 1);                               // untouched
});

console.log(`\nPASS ${passed} test groups (updates 16-30)`);
