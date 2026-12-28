// check-precache.mjs — بوابة فحص فقط: تفشل إن وُجد مرجع ملف محلي في
// index.html أو تحميل كسول (lazy) في ملفات الجذر غير مدرج في قوائم
// precache داخل scripts/gen-precache.mjs. لا تولّد precache ولا تكتب أي
// ملف (gen-precache.mjs نفسه لا يُنفَّذ هنا، تُقرأ قوائمه نصيًا فقط).
// الاستعمال: node scripts/check-precache.mjs [root]   (الافتراضي: جذر المشروع)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE_EXT = /\.(?:js|css|json|html|wasm|svg|png|jpe?g|md)$/i;

/** Precache list entries ('./x.js') parsed from gen-precache.mjs text. */
export function precacheEntries(genText) {
  const out = new Set();
  for (const name of ['SHELL', 'CRITICAL', 'OPTIONAL', 'ANATOMY_CORE']) {
    const m = genText.match(new RegExp('const ' + name + ' = \\[([\\s\\S]*?)\\];'));
    if (!m) throw new Error('precache list not found in gen-precache.mjs: ' + name);
    for (const q of m[1].matchAll(/'(\.\/[^']+)'/g)) out.add(q[1].slice(2));
  }
  return out;
}

function normalize(u) {
  u = String(u || '').split('?')[0].split('#')[0].trim();
  if (!u || /^(?:https?:|data:|blob:|mailto:|#)/i.test(u)) return null;
  u = u.replace(/^\.\//, '').replace(/^\//, '');
  return FILE_EXT.test(u) ? u : null;
}

/** Local file references that must be precached, from one source text.
 *  kind: 'index' (src/href attrs + inline lazy loads) or 'js' (lazy loads).
 *  Deliberately contextual: download filenames ('apex-groups.json'),
 *  export names and virtual module ids ('js/app.js' via __r) are not loads. */
export function fileRefs(text, kind) {
  const refs = new Map(); // path -> how
  const add = (u, how) => { const n = normalize(u); if (n && !refs.has(n)) refs.set(n, how); };
  if (kind === 'index') {
    for (const m of text.matchAll(/(?:src|href)="([^"]+)"/g)) add(m[1], 'index.html src/href');
  }
  // script/link element lazy loads: el.src = 'apex-x.js?v=…'
  for (const m of text.matchAll(/\.src\s*=\s*['"`]([^'"`]+)['"`]/g)) add(m[1], 'lazy .src=');
  // versioned module strings in loader arrays: 'apex-studio.js?v=10'+bust
  for (const m of text.matchAll(/['"`]([A-Za-z0-9_./-]+\.(?:js|css))\?v=[^'"`]*['"`]/g)) add(m[1], 'lazy versioned module');
  // named chunk arrays: var CHUNKS = ['apex-terms-anatomy.js', …]
  for (const m of text.matchAll(/\bCHUNKS\s*=\s*\[([^\]]+)\]/g))
    for (const q of m[1].matchAll(/['"`]([^'"`]+)['"`]/g)) add(q[1], 'lazy CHUNKS array');
  // explicit loaders: loadScript('…') / load('social.js') / once('apex-vt.js?v=…')
  for (const m of text.matchAll(/\b(?:loadScript|loadJs|ensureScript|injectScript|load|once)\s*\(\s*['"`]([^'"`]+)['"`]/g)) {
    if (/\.(?:js|css)(?:\?|$)/.test(m[1])) add(m[1], 'lazy loader call');
  }
  // fetch of a local data/engine file: fetch('./anatomy/names.json')
  for (const m of text.matchAll(/\bfetch\s*\(\s*['"`](\.?\/?[A-Za-z0-9_./-]+\.(?:js|css|json|html|wasm|svg))['"`]/g))
    add(m[1], 'fetch local file');
  // dynamic import: import('three') / import('three/addons/…') resolve
  // through the anatomy overlay importmap to living-trial/vendor/…;
  // other relative paths are taken as-is.
  for (const m of text.matchAll(/\bimport\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g)) {
    const spec = m[1];
    if (spec === 'three') add('living-trial/vendor/three.module.js', 'importmap three');
    else if (spec.startsWith('three/addons/')) add('living-trial/vendor/addons/' + spec.slice('three/addons/'.length), 'importmap three/addons');
    else if (spec.startsWith('.') || spec.includes('/')) add(spec, 'dynamic import');
  }
  return refs;
}

/** All refs across index.html, root *.js (except the service worker, whose
 *  file lists are cache-cleanup names, not loads) and manifest.json icons. */
export function collectRefs(root) {
  const all = new Map(); // path -> Set of "file (how)"
  const merge = (refs, file) => {
    for (const [path, how] of refs) {
      if (!all.has(path)) all.set(path, new Set());
      all.get(path).add(file + ' (' + how + ')');
    }
  };
  merge(fileRefs(readFileSync(join(root, 'index.html'), 'utf8'), 'index'), 'index.html');
  for (const f of readdirSync(root).filter((f) => f.endsWith('.js') && f !== 'service-worker.js').sort())
    merge(fileRefs(readFileSync(join(root, f), 'utf8'), 'js'), f);
  const manifestPath = join(root, 'manifest.json');
  if (existsSync(manifestPath)) {
    const man = JSON.parse(readFileSync(manifestPath, 'utf8'));
    for (const icon of man.icons || []) merge(new Map([[normalize(icon.src), 'manifest icon']].filter(([p]) => p)), 'manifest.json');
    if (man.start_url) merge(new Map([[normalize(man.start_url), 'manifest start_url']].filter(([p]) => p)), 'manifest.json');
  }
  return all;
}

export function checkPrecache(root) {
  const listed = precacheEntries(readFileSync(join(root, 'scripts', 'gen-precache.mjs'), 'utf8'));
  const refs = collectRefs(root);
  const missing = [...refs.entries()]
    .filter(([path]) => !listed.has(path))
    .map(([path, from]) => ({ path, from: [...from].sort() }))
    .sort((a, b) => a.path.localeCompare(b.path));
  return { listed: listed.size, referenced: refs.size, missing };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
  const { listed, referenced, missing } = checkPrecache(root);
  if (missing.length) {
    console.error('PRECACHE GATE FAIL: ' + missing.length + ' referenced file(s) not in gen-precache.mjs lists:');
    for (const m of missing) console.error('  ./' + m.path + '  <- ' + m.from.join(', '));
    console.error('Add them to SHELL/CRITICAL/OPTIONAL/ANATOMY_CORE in scripts/gen-precache.mjs (this checker never generates precache).');
    process.exit(1);
  }
  console.log('PRECACHE GATE PASS: ' + referenced + ' referenced files all listed (' + listed + ' precache entries).');
}
