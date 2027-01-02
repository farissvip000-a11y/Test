// gen-precache.mjs — يولّد قائمة precache بالهاشات من ملفات Test الفعلية
// ويحقنها في service-worker.js بين العلامتين. الاستعمال:
//   node gen-precache.mjs <TestRoot> <swPath>
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const [root, swPath] = process.argv.slice(2);
if (!root || !swPath) { console.error('usage: node gen-precache.mjs <TestRoot> <swPath>'); process.exit(2); }

// القوائم المرجعية من SW الحالي (v5.254): CRITICAL + FILES
const SHELL = ['./index.html', './manifest.json', './build.json'];
function walkHbd(dir, rel) {
  const out = [];
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f), r = rel + '/' + f;
    if (statSync(p).isDirectory()) out.push(...walkHbd(p, r));
    else out.push('./' + r);
  }
  return out;
}
const HBD_ALL = walkHbd(join(root, 'anatomy/hbd'), 'anatomy/hbd');
const CRITICAL = ['./apex-design.css', './apex-v5400.css', './apex-ui-v5419.css', './apex-v5233.css', './apex-v5233.js', './apex-v5234.css', './apex-v5234.js', './apex-v5235.css', './apex-v5235.js', './apex-v5236.css', './apex-v5236.js', './apex-v5237.css', './apex-v5237.js', './apex-v5238.css', './apex-v5238.js', './apex-v5241.css', './apex-v5241.js', './apex-v5244.css', './apex-v5244.js', './apex-v5254.js', './apex-teacher-local.js', './apex-device-functions.js', './apex-v5259.js', './apex-anatomy-overlay.js', './apex-parity.js', './apex-features100.js', './apex-design-system.js', './apex-anatomy-studio.js', './apex-controls-max.css', './apex-controls-max.js', './apex-anatomy-overlay-index.json', './sameh-overlay-map.json', './apex-gemini-gate.js', './apex-gemini-parallel.js', './apex-core.js', './apex-audio-persistent.js', './apex-library.js', './apex-study.js', './apex-ai.js', './apex-pptx.js', './apex-vendor.js', './apex-voice.js', './apex-vt.js', './apex-identity-search.js', './apex-hbd-motion.js', './apex-muscle-oi-data.js', './apex-motion-session.js', './apex-anatomy-part-tools.js', './apex-anatomy-peel.js', './apex-anatomy-latin.js', './apex-anatomy-describe.js', './apex-anatomy-quality.js', './apex-anatomy-complete.js',   /* .38 Fariss «الحركات كلها دايرة نت عايزها أوفلاين»: EVERY movement
     core asset (both engines, all atlas layers .0/.1/.2, figures, names,
     lazy chunks, fonts) is critical — downloaded once with the update
     (~19.5MiB gz extra, one time), then all 59 movements and every layer
     work fully offline. Auto-discovered so a new pack can never slip out. */
  ...HBD_ALL,
  './apex-muse.js', './audio/zolai-greeting.opus', './assets/vendor/pdfjs/wasm/jbig2.wasm', './assets/misc/inline-1.svg', './assets/icons/icon-maskable.svg'];
const OPTIONAL = ['./apex-ocr-offline.js', './apex-bergamot.js', './apex-term-lens.js', './apex-terms-anatomy.js', './apex-terms-physio.js', './apex-terms-pharm.js', './apex-terms-path.js', './apex-terms-clinical.js', './apex-terms-misc.js', './apex-terms-general.js', './apex-terms-medical2.js', './apex-terms-structures.js', './apex-terms-gh-ATTRIBUTION.md', './apex-terms-gh-a.js', './apex-terms-gh-b.js', './apex-terms-gh-c.js', './apex-terms-gh-d.js', './apex-terms-gh-e.js', './apex-terms-gh-f.js', './apex-terms-gh-g.js', './apex-terms-gh-h.js', './apex-terms-gh-i.js', './apex-terms-gh-j.js', './apex-terms-gh-k.js', './apex-terms-gh-l.js', './apex-terms-gh-m.js', './apex-terms-gh-n.js', './apex-terms-gh-o.js', './apex-terms-gh-p.js', './apex-terms-gh-q.js', './apex-terms-gh-r.js', './apex-terms-gh-s.js', './apex-terms-gh-t.js', './apex-terms-gh-u.js', './apex-terms-gh-v.js', './apex-terms-gh-w.js', './apex-terms-gh-x.js', './apex-terms-gh-y.js', './apex-terms-gh-z.js', './apex-voice-saver.js', './apex-video-link.js', './apex-notes-max.js', './apex-note-summon.js', './apex-pick-study.js', './apex-pick-video.js', './apex-vt-max.js', './apex-pick-anatomy-notes.js', './living-trial/vendor/three.module.js', './living-trial/vendor/addons/loaders/GLTFLoader.js', './living-trial/vendor/addons/controls/OrbitControls.js', './living-trial/vendor/addons/libs/meshopt_decoder.module.js', './living-trial/vendor/addons/utils/BufferGeometryUtils.js', './apex-quality.js','./apex-100-updates.js','./apex-real100-b01.js','./apex-real100-b02.js','./apex-real100-b03.js','./apex-real100-b04.js','./apex-real100-b05.js','./apex-real100-b06.js','./apex-real100-b07.js', './apex-studio.js', './apex-ppt-design.js', './apex-decisive.js', './pdfjs-src.js', './icon-192.png', './icon-512.png', './icon-splash-384.webp', './video-translator.js', './audio-lecture.js', './social.js', './social-config.js', './audio-split.js', './assets/illustrations/empty-generic.svg', './assets/illustrations/empty-library.svg', './assets/illustrations/empty-flashcards.svg', './assets/illustrations/empty-planner.svg', './assets/illustrations/achievement.svg', './assets/illustrations/pomodoro.svg', './assets/illustrations/welcome.svg', './assets/icons/icon.svg', './assets/icons/logo.svg', './apex-ppt-studio.js', './mind-studio.html', './mind-parity-core.js', './apex-phase3.js', './apex-chat-design.js', './apex-v5333.css', './apex-v5333.js', './apex-share-target.js', './apex-shortcuts.js', './apex-home-shortcuts.js', './apex-ink.js', './apex-google.js', './apex-generate.js', './apex-split.js', './apex-motivator.js', './apex-board-reference.jpg', './APEX-Muse-Connect-Instructions.md'];
// Fariss 2026-12-29 empty-model fix: LOD1 packs ARE the anatomy group
// (viewer opens LOD1 first). Auto-download stays Wi-Fi-only in the page,
// verify-only on cellular; the manual «تنزيل الناقص» button forces them.
// Full-quality packs runtime-cache on demand. Status counts these 26.
const ANATOMY_CORE = ['./anatomy/names.json', './anatomy/manifest.json', './anatomy/coverage.json', './anatomy/concepts.json', './anatomy/lower-limb.json',
  ...readdirSync(join(root, 'anatomy')).filter((f) => f.endsWith('-lod1.glb')).sort().map((f) => './anatomy/' + f)];

// v10 delivery fix (Fariss «ما وصلني» 2026-12-29): every publish MUST get a
// unique SW build suffix. Plain '10' reused the same shell/critical cache
// names for every same-day publish: installs overwrote the RUNNING caches
// in place, a failed install rolled back (deleted) the live shell, and the
// page could not tell builds apart. Displayed app version stays 10.
{
  let sw0 = readFileSync(swPath, 'utf8');
  const m = sw0.match(/const SW_VERSION = '([0-9.]+)'/);
  if (!m) throw new Error('SW_VERSION not found in SW');
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const parts = m[1].split('.');
  const next = (parts[1] === today) ? `10.${today}.${(+parts[2] || 0) + 1}` : `10.${today}.1`;
  sw0 = sw0.replace(/const SW_VERSION = '[0-9.]+'/, `const SW_VERSION = '${next}'`);
  writeFileSync(swPath, sw0);
  const idxPath = join(root, 'index.html');
  const idx = readFileSync(idxPath, 'utf8');
  if (!/<meta name="apex-build" content="[0-9.]+"/.test(idx)) throw new Error('apex-build meta not found in index.html');
  writeFileSync(idxPath, idx.replace(/<meta name="apex-build" content="[0-9.]+"/, `<meta name="apex-build" content="${next}"`).replace(/\?v=[0-9.]+(?=["'])/g, '?v=' + next));
  // v10 delivery fix 3: tiny probe file the open app polls (bytes, not
  // the 26KB SW script) to learn a new build exists.
  writeFileSync(join(root, 'build.json'), JSON.stringify({ build: next, version: '10' }) + '\n');
  console.log('SW_VERSION ->', next);
}

function entry(u, g) {
  const p = join(root, u.replace(/^\.\//, ''));
  if (!existsSync(p)) throw new Error('missing precache file: ' + u);
  const buf = readFileSync(p);
  return { u, h: createHash('sha256').update(buf).digest('hex'), s: buf.length, gz: gzipSync(buf, { level: 9 }).length, g };
}
/* .6 OFFLINE ROOT (Fariss «أوفلاين وقف»): 20 boot JS referenced by
   index.html were classified OPTIONAL, so offline boot depended on a
   deferred download that might never run. Every asset index.html
   references at boot is auto-discovered and forced CRITICAL. */
const BOOT = [...new Set([...readFileSync(join(root, 'index.html'), 'utf8')
  .matchAll(/(?:src|href)="([^"?]+\.(?:js|css|webp|png))(?:\?[^"]*)?"/g)].map((m) => './' + m[1]))]
  .filter((u) => existsSync(join(root, u.replace(/^\.\//, ''))));
for (const u of BOOT) if (!CRITICAL.includes(u) && !SHELL.includes(u)) CRITICAL.push(u);
const OPTIONAL_EFF = OPTIONAL.filter((u) => !CRITICAL.includes(u));
const manifest = [
  ...SHELL.map((u) => entry(u, 'shell')),
  ...CRITICAL.map((u) => entry(u, 'critical')),
  ...OPTIONAL_EFF.map((u) => entry(u, 'optional')),
  ...ANATOMY_CORE.map((u) => entry(u, 'anatomy')),
];
// إزالة تكرار المحتوى المتطابق: icon.svg == logo.svg — يُخزن مرة ويُربط بالثاني
const byHash = new Map();
for (const e of manifest) {
  if (byHash.has(e.h) && e.g !== 'anatomy') e.aliasOf = byHash.get(e.h);
  else byHash.set(e.h, e.u);
}
const sum = (g) => manifest.filter((e) => e.g === g).reduce((a, e) => ({ n: a.n + 1, raw: a.raw + e.s, gz: a.gz + e.gz }), { n: 0, raw: 0, gz: 0 });
for (const g of ['shell', 'critical', 'optional', 'anatomy']) console.log(g, JSON.stringify(sum(g)));
console.log('aliases:', manifest.filter((e) => e.aliasOf).map((e) => e.u + ' -> ' + e.aliasOf).join(', ') || 'none');

const pub = manifest.map(({ gz, ...e }) => e);
let sw = readFileSync(swPath, 'utf8');
const block = '/*__PRECACHE__*/\nconst PRECACHE = ' + JSON.stringify(pub) + ';\n/*__/PRECACHE__*/';
if (!/\/\*__PRECACHE__\*\/[\s\S]*?\/\*__\/PRECACHE__\*\//.test(sw)) throw new Error('precache markers not found in SW');
sw = sw.replace(/\/\*__PRECACHE__\*\/[\s\S]*?\/\*__\/PRECACHE__\*\//, block);
writeFileSync(swPath, sw);
writeFileSync(join(swPath, '..', 'precache-manifest.json'), JSON.stringify(manifest, null, 1));
console.log('injected', pub.length, 'entries into', swPath);
