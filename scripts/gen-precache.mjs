// gen-precache.mjs — يولّد قائمة precache بالهاشات من ملفات Test الفعلية
// ويحقنها في service-worker.js بين العلامتين. الاستعمال:
//   node gen-precache.mjs <TestRoot> <swPath>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const [root, swPath] = process.argv.slice(2);
if (!root || !swPath) { console.error('usage: node gen-precache.mjs <TestRoot> <swPath>'); process.exit(2); }

// القوائم المرجعية من SW الحالي (v5.254): CRITICAL + FILES
const SHELL = ['./index.html', './manifest.json'];
const CRITICAL = ['./apex-design.css', './apex-v5233.css', './apex-v5233.js', './apex-v5234.css', './apex-v5234.js', './apex-v5235.css', './apex-v5235.js', './apex-v5236.css', './apex-v5236.js', './apex-v5237.css', './apex-v5237.js', './apex-v5238.css', './apex-v5238.js', './apex-v5241.css', './apex-v5241.js', './apex-v5244.css', './apex-v5244.js', './apex-v5251.css', './apex-v5251.js', './apex-v5254.js', './apex-teacher-local.js', './apex-device-functions.js', './apex-v5259.js', './apex-anatomy-overlay.js', './apex-parity.js', './apex-features100.js', './apex-design-system.js', './apex-anatomy-studio.js', './apex-controls-max.css', './apex-controls-max.js', './apex-anatomy-overlay-index.json', './sameh-overlay-map.json', './apex-core.js', './apex-library.js', './apex-study.js', './apex-ai.js', './apex-pptx.js', './apex-vendor.js', './apex-voice.js', './apex-vt.js', './assets/vendor/pdfjs/wasm/jbig2.wasm', './assets/misc/inline-1.svg', './assets/icons/icon-maskable.svg'];
const OPTIONAL = ['./living-trial/vendor/three.module.js', './living-trial/vendor/addons/loaders/GLTFLoader.js', './living-trial/vendor/addons/controls/OrbitControls.js', './living-trial/vendor/addons/libs/meshopt_decoder.module.js', './living-trial/vendor/addons/utils/BufferGeometryUtils.js', './apex-quality.js', './apex-studio.js', './apex-ppt-design.js', './apex-decisive.js', './pdfjs-src.js', './icon-192.png', './icon-512.png', './video-translator.js', './audio-lecture.js', './social.js', './social-config.js', './audio-split.js', './build-run.js', './apex-run.js', './apex-battle.js', './assets/illustrations/empty-generic.svg', './assets/illustrations/empty-library.svg', './assets/illustrations/empty-flashcards.svg', './assets/illustrations/empty-planner.svg', './assets/illustrations/achievement.svg', './assets/illustrations/pomodoro.svg', './assets/illustrations/welcome.svg', './assets/icons/icon.svg', './assets/icons/logo.svg', './apex-mindmap.js', './apex-ppt-studio.js', './mind-studio.html', './mind-parity-core.js', './apex-phase3.js', './apex-muse.js', './apex-chat-design.js', './apex-v5333.css', './apex-v5333.js', './apex-share-target.js', './apex-google.js', './apex-generate.js', './apex-split.js', './apex-board-reference.jpg', './APEX-Muse-Connect-Instructions.md',
  // v5.398 APEX MCQ 3D game (game/): optional = deferred pack. The page
  // posts apex-cache-optional with verifyOnly on cellular/unknown/saveData
  // (zero bytes auto-downloaded there); auto-download only on known
  // Wi-Fi/ethernet, or the user's own packs tap. If played before that,
  // the SW fetch handler runtime-caches each file hash-verified on demand
  // (hero + stage enemy only, lazy per stage). README.md is docs, excluded.
  './game/index.html', './game/game.js', './game/questions.js', './game/vendor/three.module.js', './game/vendor/GLTFLoader.js', './game/vendor/SkeletonUtils.js', './game/vendor/BufferGeometryUtils.js', './game/vendor/meshopt_decoder.module.js', './game/models/opt/castle-knight.glb', './game/models/opt/skeleton-warrior.glb', './game/models/opt/zombie.glb', './game/models/opt/vampire.glb', './game/models/opt/mummy.glb', './game/models/opt/ghost-knight.glb', './game/models/opt/giant-spider.glb', './game/models/opt/bone-colossus.glb'];
const ANATOMY_CORE = ['./anatomy/names.json', './anatomy/coverage.json', './anatomy/manifest.json', './anatomy/lower-limb.json', './anatomy/lower-audit.json', './anatomy/lower-page-audit.json', './anatomy/skeleton-skull-lod1.glb', './anatomy/skeleton-spine-lod1.glb', './anatomy/skeleton-thorax-lod1.glb', './anatomy/skeleton-upper-lod1.glb', './anatomy/skeleton-lower-lod1.glb', './anatomy/lower-exact-lod1.glb', './anatomy/muscles-leg-lod1.glb', './anatomy/cardio-vessels-lod1.glb', './anatomy/joints-lod1.glb', './anatomy/nervous-lod1.glb', './anatomy/lymphatic-lod1.glb', './anatomy/skin-lod1.glb', './anatomy/cardio-heart-lod1.glb', './anatomy/respiratory-lod1.glb', './anatomy/urinary-lod1.glb', './anatomy/digestive-lod1.glb', './anatomy/muscles-arm-lod1.glb',
  // v5.255 merge fix: full-res counterparts of the core LOD1 packs. The viewer
  // loads LOD1 then upgrades to full; without these precached, the upgrade
  // leaked network attempts offline (offline-e2e open 4). Idle-time download,
  // hash-reused across updates like the rest of the anatomy cache.
  './anatomy/skeleton-skull.glb', './anatomy/skeleton-spine.glb', './anatomy/skeleton-thorax.glb', './anatomy/skeleton-upper.glb', './anatomy/skeleton-lower.glb', './anatomy/lower-exact.glb', './anatomy/muscles-leg.glb', './anatomy/cardio-vessels.glb', './anatomy/joints.glb', './anatomy/nervous.glb', './anatomy/lymphatic.glb', './anatomy/skin.glb', './anatomy/cardio-heart.glb', './anatomy/respiratory.glb', './anatomy/urinary.glb', './anatomy/digestive.glb', './anatomy/muscles-arm.glb'];

function entry(u, g) {
  const p = join(root, u.replace(/^\.\//, ''));
  if (!existsSync(p)) throw new Error('missing precache file: ' + u);
  const buf = readFileSync(p);
  return { u, h: createHash('sha256').update(buf).digest('hex'), s: buf.length, gz: gzipSync(buf, { level: 9 }).length, g };
}
const manifest = [
  ...SHELL.map((u) => entry(u, 'shell')),
  ...CRITICAL.map((u) => entry(u, 'critical')),
  ...OPTIONAL.map((u) => entry(u, 'optional')),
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
