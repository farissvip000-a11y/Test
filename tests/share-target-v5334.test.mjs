import assert from 'node:assert';
import fs from 'node:fs';
import crypto from 'node:crypto';
const root = new URL('..', import.meta.url).pathname;
const read = p => fs.readFileSync(root + p, 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const manifest = JSON.parse(read('manifest.json'));
ok(manifest.share_target, 'share_target present');
ok(manifest.share_target.action === './share-target', 'action');
ok(manifest.share_target.method === 'POST', 'POST');
ok(manifest.share_target.enctype === 'multipart/form-data', 'enctype');
const accept = manifest.share_target.params.files[0].accept;
for (const a of ['image/*','video/*','audio/*','.pdf','.pptx','.docx','.zip']) ok(accept.includes(a), 'accept ' + a);
ok(manifest.share_target.params.title === 'title' && manifest.share_target.params.text === 'text' && manifest.share_target.params.url === 'url', 'text params');

const sw = read('service-worker.js');
ok(sw.includes("SW_VERSION = '5.334'"), 'SW 5.334');
ok(sw.includes("SHARE_CACHE = 'apex-share-inbox-v1'"), 'share cache');
ok(/keep = new Set\(\[\.\.\.Object\.values\(CACHES\), ANATOMY_CACHE, SHARE_CACHE/.test(sw), 'share cache survives activate cleanup');
ok(sw.includes("r.method === 'POST'") && sw.includes('/share-target$/'), 'POST handler');
ok(sw.includes('form.getAll(\'files\')'), 'reads files');
ok(sw.includes('303'), '303 redirect');
ok(sw.includes('shared=error'), 'error redirect');

const recv = read('apex-share-target.js');
ok(recv.includes('addDocumentFromFile'), 'imports into library');
ok(recv.includes('f.done'), 'dedupe done flag');
ok(recv.includes('textDone'), 'text dedupe');
ok(read('index.html').includes('apex-share-target.js?v=5.334'), 'index loads receiver');

// precache hashes for changed files must match disk
const pre = JSON.parse(read('precache-manifest.json'));
const entries = Array.isArray(pre) ? pre : (pre.entries || pre.files || []);
ok(entries.length > 100, 'precache entries ' + entries.length);
for (const p of ['index.html','manifest.json','apex-share-target.js']) {
  const e = entries.find(x => (x.u || x.url || '').endsWith(p));
  ok(e, 'precache has ' + p);
  const h = crypto.createHash('sha256').update(fs.readFileSync(root + p)).digest('hex');
  ok((e.h || e.hash) === h, 'precache hash ' + p);
}
console.log('share-target-v5334: ' + n + '/' + n + ' PASS');
