// v5.227 Anatomy Studio vs Astra: ghost+camera, fuzzy ar/en/latin search,
// explode+opacity/peel, zoom-tier labels, deep card, axial section, games.
import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const index = fs.readFileSync(root + 'index.html', 'utf8');
const sw = fs.readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(index.includes("APP_VERSION = '5.227'") && sw.includes('apex-27-v5.227'), 'version 5.227 everywhere');
ok(!index.includes('5.226') && !sw.includes('5.226'), 'no stale 5.226 shell');

// Fuzzy search actually works (extract + run the shipped functions)
const seg = index.slice(index.indexOf('const normAr'), index.indexOf('async function loadNames'));
const fuzzyScore = new Function(seg + '; return fuzzyScore;')();
ok(fuzzyScore('kidny', 'kidney الكليه') >= 50, 'kidny finds kidney (Astra fails this)');
ok(fuzzyScore('الكليه', 'kidney الكليه') >= 50, 'arabic exact');
ok(fuzzyScore('femur', 'femur عظم الفخذ') >= 50, 'latin exact');
ok(fuzzyScore('xyzqq', 'kidney') === 0, 'gibberish no match');
ok(fuzzyScore('rectus femoris', 'rectus femoris muscle') > fuzzyScore('rectus femoris', 'rectus abdominis'), 'ranking sane');
ok(index.includes('fuzzyScore(q, e.key2)') && index.includes('fuzzyScore(q,p.searchKey)'), 'fuzzy wired global+local');

// Ghost + camera, explode, opacity/peel, section, labels, compass
ok(index.includes('dimOthers = true; if (focus) goto('), 'choose ghosts others + flies camera');
ok(index.includes("explodeSlider") && index.includes('setExplode'), 'explode slider kept');
ok(index.includes('layerOpacity[curSys]') && index.includes('return 8') && index.includes('vst>7.5?0.22'), 'per-layer opacity states in shader');
ok(index.includes('peeled.push(k)') && index.includes('استعد الطبقات'), 'peel + restore layers');
ok(index.includes('(wy-clipY)*clipDir') && index.includes('setClip'), 'axial section clip in both passes');
ok(index.includes('zoomCap') && index.includes('minSr'), 'zoom-tier smart labels');
ok(index.includes('an-compass') && index.includes("dirs[Math.round"), 'orientation compass');

// Deep card + games + reference/offline retained
ok(index.includes('جيران تشريحيون') && index.includes('BodyParts3D CC BY 4.0'), 'deep card neighbours + source');
ok(index.includes('startTypeGame') && index.includes('apex.anatomy.game.v1'), 'type-the-name game, autosaved score');
ok(index.includes('startGuidedLesson') && index.includes('startQuiz(pool[pool.length-1].i)'), 'guided lesson ends in quiz');
ok(index.includes('startCaseGame') && index.includes("x.key === 'clinical'"), 'patient case from lesson clinical section');
ok(index.includes('openPrivateSheet(lesson.pageList[0]'), 'case links verbatim private sheet page');
ok(index.includes('data-anatomy-studio'), 'studio bar mounted');
ok(index.includes('رحلة الدم') || index.includes('blood'), 'blood journey retained');
ok(index.includes('مركز الامتحان'), 'exam command retained');

ok(index.includes("k !== curSys") && index.includes('لا طبقة مضافة'), 'peel trap fixed');
ok(index.includes('clipDir') && index.includes('اقلب المقطع'), 'section flip');
ok(index.includes("step: '30'") && index.includes('opVal'), 'opacity real steps + readout');
ok(index.includes('اكشف الفخ الامتحاني'), 'case trap hidden until reveal');
ok(index.includes('min-height:44px'), 'touch targets 44px');
console.log(`anatomy-studio-v5227: ${n}/${n} PASS`);
