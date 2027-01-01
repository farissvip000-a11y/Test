// check-source-integrity.mjs — بوابة سلامة المصدر قبل أي نشر (Test فقط).
// تفشل إن: ملف في precache-manifest.json مفقود أو حجمه/هاشه مختلف،
// أو هوية البناء متناقضة بين build.json وservice-worker.js وindex.html
// و.publish-anchor.md. لا تكتب أي ملف.
// الاستعمال: node scripts/check-source-integrity.mjs [root]
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export function checkSourceIntegrity(root) {
  const problems = [];
  const build = JSON.parse(readFileSync(join(root, 'build.json'), 'utf8')).build;
  const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
  const swBuild = (sw.match(/const SW_VERSION = '([0-9.]+)'/) || [])[1];
  const idx = readFileSync(join(root, 'index.html'), 'utf8');
  const idxBuild = (idx.match(/<meta name="apex-build" content="([0-9.]+)"/) || [])[1];
  const anchor = readFileSync(join(root, '.publish-anchor.md'), 'utf8');
  const anchorBuild = (anchor.match(/Build: ([0-9.]+)/) || [])[1];
  for (const [name, v] of [['service-worker.js', swBuild], ['index.html', idxBuild], ['.publish-anchor.md', anchorBuild]])
    if (v !== build) problems.push(`build identity mismatch: build.json=${build} but ${name}=${v || 'missing'}`);
  const manifest = JSON.parse(readFileSync(join(root, 'precache-manifest.json'), 'utf8'));
  let checked = 0;
  for (const e of manifest) {
    const p = join(root, e.u.replace(/^\.\//, ''));
    if (!existsSync(p)) { problems.push('missing precache file: ' + e.u); continue; }
    const buf = readFileSync(p);
    if (buf.length !== e.s) problems.push(`size mismatch ${e.u}: manifest=${e.s} actual=${buf.length}`);
    else if (createHash('sha256').update(buf).digest('hex') !== e.h) problems.push('hash mismatch: ' + e.u);
    else checked++;
  }
  return { build, entries: manifest.length, checked, problems };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
  const r = checkSourceIntegrity(root);
  if (r.problems.length) {
    console.error('SOURCE INTEGRITY GATE FAIL (' + r.problems.length + '):');
    for (const p of r.problems.slice(0, 50)) console.error('  ' + p);
    process.exit(1);
  }
  console.log(`SOURCE INTEGRITY GATE PASS: build ${r.build}, ${r.checked}/${r.entries} precache files present with matching size+sha256, identity consistent.`);
}
