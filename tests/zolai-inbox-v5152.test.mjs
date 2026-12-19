// APEX v5.154: receive files FROM Zolai via outbox/ in private apex-mailbox.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const T = require('../apex-zolai-transport.js');
const bridge = fs.readFileSync(new URL('../apex-bridge.js', import.meta.url), 'utf8');
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

async function manifestFor(data, chunk = 1000, name = 'notes.pdf') {
  const sha = await T.sha256Hex(data.buffer);
  const parts = [];
  for (let off = 0, i = 0; off < data.length || (data.length === 0 && i === 0); off += chunk, i++) {
    parts.push({ name: 'part-' + String(i).padStart(4, '0') + '.bin', size: Math.min(chunk, data.length - off) });
    if (data.length === 0) break;
  }
  return { name, size: data.length, sha256: sha, parts, created: '2026-12-19T19:00:00Z', from: 'zolai' };
}
function fakeGitHub(man, data, opts = {}) {
  const hash16 = man ? man.sha256.slice(0, 16) : 'aaaaaaaaaaaaaaaa';
  const calls = [];
  const fetchFn = async (url, init = {}) => {
    calls.push(url);
    const raw = init.headers && /raw/.test(init.headers.Accept || '');
    const json = (v, status = 200) => ({ ok: status < 300, status, json: async () => v, arrayBuffer: async () => new TextEncoder().encode(JSON.stringify(v)).buffer });
    const bytes = (u8) => ({ ok: true, status: 200, json: async () => ({}), arrayBuffer: async () => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) });
    if (opts.rootStatus) return json({}, opts.rootStatus);
    if (/\/contents\/$/.test(url)) return json(opts.noOutbox ? [{ name: 'refs', type: 'dir' }] : [{ name: 'outbox', type: 'dir' }]);
    if (/\/contents\/outbox$/.test(url)) return json([{ name: hash16, type: 'dir' }, { name: 'junk', type: 'dir' }]);
    if (url.endsWith('/manifest.json')) {
      assert.ok(raw, 'manifest fetched raw');
      const m = opts.corruptManifest ? { ...man, from: 'someone-else' } : man;
      return bytes(new TextEncoder().encode(JSON.stringify(m)));
    }
    const pm = url.match(/part-(\d{4})\.bin$/);
    if (pm) {
      assert.ok(raw, 'part fetched raw (no base64 inflation)');
      if (opts.failOncePart === pm[1] && !opts._failed) { opts._failed = true; throw new Error('network down'); }
      const i = Number(pm[1]);
      let off = 0; for (let k = 0; k < i; k++) off += man.parts[k].size;
      let slice = data.subarray(off, off + man.parts[i].size);
      if (opts.tamperPart === pm[1]) { slice = Uint8Array.from(slice); slice[0] ^= 0xff; }
      if (opts.shortPart === pm[1]) slice = slice.subarray(0, slice.length - 1);
      return bytes(slice);
    }
    return json({}, 404);
  };
  return { fetchFn, calls };
}
const receiver = (gh, extra = {}) => T.createInboxReceiver({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn: gh.fetchFn, sleep: async () => {}, ...extra });

test('manifest validation: contract, traversal, oversize part, sum, dir hash', async () => {
  const data = new Uint8Array(2500).map((_, i) => i % 251);
  const man = await manifestFor(data);
  const v = T.validateOutboxManifest(man, man.sha256.slice(0, 16));
  assert.equal(v.name, 'notes.pdf'); assert.equal(v.dir, 'outbox/' + man.sha256.slice(0, 16));
  assert.throws(() => T.validateOutboxManifest({ ...man, from: 'x' }), /bad-outbox/);
  assert.throws(() => T.validateOutboxManifest({ ...man, name: '../evil.pdf' }), /bad-outbox/);
  assert.throws(() => T.validateOutboxManifest({ ...man, parts: [{ name: 'part-0000.bin', size: 3 * 1024 * 1024 }] }), /bad-outbox/);
  assert.throws(() => T.validateOutboxManifest({ ...man, size: 9999 }), /bad-outbox/);
  assert.throws(() => T.validateOutboxManifest(man, 'bbbbbbbbbbbbbbbb'), /bad-outbox/);
  assert.throws(() => T.validateOutboxManifest({ ...man, parts: [...man.parts].reverse() }), /bad-outbox/);
});

test('list: finds outbox manifest, ignores junk dirs; empty when no outbox', async () => {
  const data = new Uint8Array(2500).map((_, i) => i % 251);
  const man = await manifestFor(data);
  const items = await receiver(fakeGitHub(man, data)).list();
  assert.equal(items.length, 1);
  assert.equal(items[0].manifest.name, 'notes.pdf');
  assert.equal(items[0].manifest.size, 2500);
  assert.deepEqual(await receiver(fakeGitHub(man, data, { noOutbox: true })).list(), []);
  const bad = await receiver(fakeGitHub(man, data, { corruptManifest: true })).list();
  assert.equal(bad[0].manifest, null); assert.equal(bad[0].error, 'bad-manifest');
});

test('list: token without Contents -> Arabic upgrade guidance', async () => {
  const data = new Uint8Array(10); const man = await manifestFor(data);
  await assert.rejects(receiver(fakeGitHub(man, data, { rootStatus: 404 })).list(),
    (e) => e.code === 'contents-permission' && /Contents: Read and write/.test(T.inboxErrorText(e)));
  assert.match(T.inboxErrorText({ status: 401 }), /401/);
  assert.match(T.inboxErrorText({ code: 'hash-mismatch' }), /لم يُحفظ/);
});

test('download: reassembles byte-for-byte, progress, retry failed part only', async () => {
  const data = new Uint8Array(2500).map((_, i) => (i * 7) % 251);
  const man = await manifestFor(data);
  const prog = [];
  const gh = fakeGitHub(man, data, { failOncePart: '0001' });
  const r = await receiver(gh, { onProgress: (p) => prog.push(p) }).download({ hash: man.sha256.slice(0, 16), manifest: T.validateOutboxManifest(man, man.sha256.slice(0, 16)) });
  assert.deepEqual(Buffer.from(r.bytes), Buffer.from(data));
  assert.equal(prog.at(-1).phase, 'done');
  assert.equal(prog.at(-1).bytesDone, 2500);
  assert.ok(prog.some((p) => p.doneParts === 2 && p.totalParts === 3));
});

test('download: tampered or short part saves nothing (hash/size mismatch)', async () => {
  const data = new Uint8Array(2500).map((_, i) => i % 251);
  const man = await manifestFor(data);
  const item = { manifest: T.validateOutboxManifest(man, man.sha256.slice(0, 16)) };
  await assert.rejects(receiver(fakeGitHub(man, data, { tamperPart: '0000' })).download(item),
    (e) => e.code === 'hash-mismatch');
  await assert.rejects(receiver(fakeGitHub(man, data, { shortPart: '0002' })).download(item),
    (e) => e.code === 'size-mismatch');
});

test('wiring: manual check + approval, library save, dedupe, open, v5.154', () => {
  assert.ok(bridge.includes('ملفات واردة من زولاي'));
  assert.ok(bridge.includes('فحص ملفات واردة من زولاي'));
  assert.ok(bridge.includes('inboxBtn.onclick = checkInbox'));
  assert.ok(bridge.includes('تنزيل وحفظ في المكتبة'));
  assert.ok(bridge.includes("window.confirm(warn)"), 'per-file approval before download');
  assert.ok(bridge.includes("appPut(db, 'documents', doc)") && bridge.includes("appPut(db, 'blobs'"), 'same library store');
  assert.ok(bridge.includes('zolaiSha256'), 'fingerprint dedupe record');
  assert.ok(bridge.includes('مستلم أصلًا في مكتبتك بنفس البصمة'), 'no re-download of received file');
  assert.ok(bridge.includes("'#/library/doc/'"), 'direct open button route');
  assert.ok(bridge.includes('فتح الملف'));
  const openPanel = bridge.slice(bridge.indexOf('function openPanel()'), bridge.indexOf('function closePanel()'));
  assert.ok(!openPanel.includes('checkInbox'), 'no auto check/download on panel open');
  assert.equal(T.version, '5.174');
  assert.ok(index.includes('apex-bridge.js?v=5.174') && index.includes('apex-zolai-transport.js?v=5.174'));
  assert.ok(sw.includes('apex-27-v5.174'));
  assert.ok(bridge.includes("version: '5.174'"));
});
