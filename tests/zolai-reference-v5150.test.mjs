// APEX v5.154: send a reference to Zolai once, chunked + resumable.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const T = require('../apex-zolai-transport.js');
const bridge = fs.readFileSync(new URL('../apex-bridge.js', import.meta.url), 'utf8');
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

function fakeGitHub(opts = {}) {
  const files = new Map(Object.entries(opts.files || {}));
  const calls = []; let issue = null;
  const fetchFn = async (url, init = {}) => {
    const method = init.method || 'GET';
    calls.push({ url, method, body: init.body });
    const cm = url.match(/\/contents\/(.+)$/);
    if (cm && method === 'GET') {
      return files.has(cm[1])
        ? { ok: true, status: 200, json: async () => ({ path: cm[1] }) }
        : { ok: false, status: 404, json: async () => ({}) };
    }
    if (cm && method === 'PUT') {
      if (opts.putStatus) return { ok: false, status: opts.putStatus, json: async () => ({}) };
      if (opts.failOncePath === cm[1] && !opts._failed) { opts._failed = true; throw new Error('network down'); }
      files.set(cm[1], JSON.parse(init.body).content);
      return { ok: true, status: 201, json: async () => ({ content: { path: cm[1] } }) };
    }
    if (/\/issues\?/.test(url)) return { ok: true, status: 200, json: async () => issue ? [issue] : [] };
    if (/\/issues$/.test(url) && method === 'POST') {
      issue = { number: 77, title: JSON.parse(init.body).title };
      return { ok: true, status: 201, json: async () => ({ number: 77 }) };
    }
    return { ok: false, status: 500, json: async () => ({}) };
  };
  return { fetchFn, files, calls, get issue() { return issue; } };
}
const blobOf = (bytes) => new Blob([bytes]);

test('chunk plan: <=2MB parts, exact coverage', () => {
  const size = 5 * 1024 * 1024 + 123;
  const chunks = T.planFileChunks(size);
  assert.equal(chunks.length, 3);
  assert.ok(chunks.every(c => c.length <= 2 * 1024 * 1024));
  assert.equal(chunks.reduce((a, c) => a + c.length, 0), size);
  assert.equal(T.FILE_CHUNK_BYTES, 2 * 1024 * 1024);
});

test('upload: parts + manifest + [APEX-ZOLAI-FILE] issue, hash matches', async () => {
  const data = new Uint8Array(2500).map((_, i) => i % 251);
  const gh = fakeGitHub();
  let saved = null;
  const up = T.createReferenceUploader({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn: gh.fetchFn, chunkBytes: 1000,
    loadState: async () => saved, saveState: async (st) => { saved = JSON.parse(JSON.stringify(st)); }, sleep: async () => {} });
  const r = await up.upload({ name: 'ref.pdf', mime: 'application/pdf', blob: blobOf(data) });
  assert.equal(r.done, true); assert.equal(r.issueRef, 77);
  assert.equal(r.manifest.chunkCount, 3);
  assert.equal(r.manifest.sha256, await T.sha256Hex(data.buffer));
  const man = JSON.parse(Buffer.from(gh.files.get(r.manifest.manifestPath), 'base64').toString());
  assert.equal(man.name, 'ref.pdf'); assert.equal(man.size, 2500); assert.equal(man.sha256, r.manifest.sha256);
  const joined = Buffer.concat(r.manifest.parts.map(p => Buffer.from(gh.files.get(p), 'base64')));
  assert.deepEqual(new Uint8Array(joined), data);
  assert.match(gh.issue.title, /^\[APEX-ZOLAI-FILE\] file_[0-9a-f]{16}$/);
  assert.equal(T.idFromTitle(gh.issue.title), r.manifest.id);
});

test('resume: done parts never resent, failed part retries alone', async () => {
  const data = new Uint8Array(2500).fill(7);
  const sha = await T.sha256Hex(data.buffer);
  const man = T.fileManifest({ name: 'r.pdf', size: 2500, sha256: sha, chunkBytes: 1000 });
  const gh = fakeGitHub({ files: { [man.parts[0]]: 'AA==' }, failOncePath: man.parts[1] });
  let saved = { sha256: sha, done: [0], issueRef: null, manifestDone: false };
  const up = T.createReferenceUploader({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn: gh.fetchFn, chunkBytes: 1000,
    loadState: async () => saved, saveState: async (st) => { saved = JSON.parse(JSON.stringify(st)); }, sleep: async () => {} });
  const r = await up.upload({ name: 'r.pdf', blob: blobOf(data) });
  assert.equal(r.done, true);
  const puts = gh.calls.filter(c => c.method === 'PUT').map(c => c.url);
  assert.ok(!puts.some(u => u.includes('part-0000')), 'done part resent');
  assert.equal(puts.filter(u => u.includes('part-0001')).length, 2, 'failed attempt + retry of that part only');
  assert.deepEqual(saved.done, [0, 1, 2]);
});

test('pause stops between parts; resume completes without duplicates', async () => {
  const data = new Uint8Array(3000).fill(3);
  const gh = fakeGitHub();
  let saved = null;
  const up = T.createReferenceUploader({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn: gh.fetchFn, chunkBytes: 1000,
    loadState: async () => saved, saveState: async (st) => { saved = JSON.parse(JSON.stringify(st)); },
    onProgress: (pr) => { if (pr.doneParts === 1 && pr.phase === 'part' && !up._pausedOnce) { up._pausedOnce = true; up.pause(); } }, sleep: async () => {} });
  const r1 = await up.upload({ name: 'r.pdf', blob: blobOf(data) });
  assert.equal(r1.paused, true);
  assert.deepEqual(saved.done, [0]);
  const putsBefore = gh.calls.filter(c => c.method === 'PUT').length;
  const r2 = await up.upload({ name: 'r.pdf', blob: blobOf(data) });
  assert.equal(r2.done, true);
  const puts = gh.calls.filter(c => c.method === 'PUT').map(c => c.url);
  assert.equal(new Set(puts).size, puts.length, 'duplicate part PUT');
  assert.ok(putsBefore >= 1);
});

test('cancel: stops, state kept for later resume', async () => {
  const data = new Uint8Array(3000).fill(9);
  const gh = fakeGitHub();
  let saved = null;
  const up = T.createReferenceUploader({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn: gh.fetchFn, chunkBytes: 1000,
    loadState: async () => saved, saveState: async (st) => { saved = JSON.parse(JSON.stringify(st)); },
    onProgress: (pr) => { if (pr.doneParts === 1) up.cancel(); }, sleep: async () => {} });
  await assert.rejects(up.upload({ name: 'r.pdf', blob: blobOf(data) }), /cancelled/);
  assert.deepEqual(saved.done, [0]);
});

test('permission error: Issues-only token gets Arabic Contents upgrade steps', async () => {
  const gh = fakeGitHub({ putStatus: 403 });
  const up = T.createReferenceUploader({ repo: 'o/apex-mailbox', token: 'dummy', fetchFn: gh.fetchFn, chunkBytes: 1000,
    loadState: async () => null, saveState: async () => {}, sleep: async () => {} });
  const err = await up.upload({ name: 'r.pdf', blob: blobOf(new Uint8Array(10)) }).catch(e => e);
  assert.equal(err.code, 'contents-permission');
  const txt = T.fileErrorText(err);
  assert.match(txt, /Contents: Read and write/);
  assert.match(txt, /apex-mailbox/);
  assert.match(txt, /دون إرساله في الشات/);
  assert.match(txt, /استئناف الإرسال/);
});

test('wiring: UI button, confirm with size/data, v5.154 identity', () => {
  assert.match(bridge, /إرسال مرجع لزولاي مرة واحدة/);
  assert.match(bridge, /إرسال مرجع المكتبة المحدد لزولاي مرة واحدة/);
  assert.match(bridge, /استهلاك النت المتوقع/);
  assert.match(bridge, /startReferenceUpload/);
  assert.match(index, /apex-bridge\.js\?v=5\.167/);
  assert.match(index, /apex-zolai-transport\.js\?v=5\.167/);
  assert.match(sw, /apex-27-v5\.167/);
  assert.equal(T.version, '5.167');
});
