import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const bundle = readFileSync(join(root, 'apex-bundle.js'), 'utf8');

function arrayLiterals(name) {
  const m = sw.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
  assert.ok(m, `service-worker.js must declare a ${name} array`);
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}
function swFiles() {
  // FILES spreads CRITICAL in; the cached set is the union.
  return [...new Set([...arrayLiterals('CRITICAL'), ...arrayLiterals('FILES')])];
}

test('service worker cache name matches the app version', () => {
  // The coordinated release string lives in APP_VERSION (backup-format, now
  // inside apex-bundle.js after the round-2 split); the SW cache must be
  // 'apex-27-v' + that version so caches, backups and lazy-loader ?v= agree.
  const v = (html + bundle).match(/APP_VERSION = '([0-9.]+)'/);
  assert.ok(v, 'APP_VERSION must be declared');
  assert.match(sw, new RegExp(`const CACHE = 'apex-27-v${v[1].replace(/\./g, '\\.')}'`));
});

test('every FILES entry exists on disk', () => {
  const missing = [];
  for (const f of swFiles()) {
    if (f === './') continue;
    const p = join(root, f.replace(/^\.\//, ''));
    if (!existsSync(p)) missing.push(f);
  }
  assert.deepEqual(missing, [], 'FILES entries missing on disk: ' + missing.join(', '));
});

test('every shell script/style referenced by index.html is cached', () => {
  const refs = new Set();
  for (const m of html.matchAll(/(?:src|href)="([a-zA-Z0-9_.-]+\.(?:js|css))(?:\?[^"]*)?"/g)) refs.add(m[1]);
  const files = new Set(swFiles().map((f) => f.replace(/^\.\//, '')));
  const uncached = [...refs].filter((f) => !files.has(f));
  assert.deepEqual(uncached, [], 'shell files not in SW FILES: ' + uncached.join(', '));
});

test('every lazily loaded module script is cached', () => {
  // Router lazy loaders assign s.src = 'name.js?v=...'; social config is a plain script too.
  const lazy = new Set();
  for (const m of (html + bundle).matchAll(/\.src\s*=\s*'([a-zA-Z0-9_.-]+\.js)(?:\?[^']*)?'/g)) lazy.add(m[1]);
  const files = new Set(swFiles().map((f) => f.replace(/^\.\//, '')));
  const uncached = [...lazy].filter((f) => !files.has(f));
  assert.deepEqual(uncached, [], 'lazy modules not in SW FILES: ' + uncached.join(', '));
});

test('quality module is cached for offline use', () => {
  assert.ok(swFiles().includes('./apex-quality.js'));
});

test('install fails safe: critical shell must cache before skipWaiting', () => {
  const install = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('activate'"));
  assert.match(install, /addAll\(CRITICAL\)/);
  assert.ok(install.indexOf('addAll(CRITICAL)') < install.indexOf('skipWaiting'), 'skipWaiting must come after the critical cache fill');
});

test('activate deletes only old shell caches, never anatomy caches or data', () => {
  assert.match(sw, /startsWith\('apex-27-'\)/);
  assert.doesNotMatch(sw, /indexedDB/);
  const activate = sw.slice(sw.indexOf("addEventListener('activate'"), sw.indexOf('async function shellFallback'));
  assert.match(activate, /complete/, 'old caches are deleted only after the new cache is verified complete');
});
