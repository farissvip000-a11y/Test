// build-hbd-muscle-movements.mjs — muscle -> movements map for the
// «عايز ياتو حركة؟» chooser, extracted ONLY from the shipped
// Human-Body-Diagram core itself: every movement definition in the app
// bundle carries work:{muscle:effort} (muscles that perform the
// movement) and yield:[...] (antagonists that let go). A muscle's
// movements here are exactly the movements whose work list names it.
// Nothing is invented: muscles named by the core with no work movement
// are listed under noMovement and the UI says so plainly.
// Usage: node scripts/build-hbd-muscle-movements.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const assets = readdirSync(join(root, 'anatomy/hbd/assets'));
const bundleName = assets.find((f) => f.startsWith('index-') && f.endsWith('.js'));
const s = readFileSync(join(root, 'anatomy/hbd/assets', bundleName), 'utf8');

// the bundle spreads a shared grip object into work lists: ...pt
const gripM = s.match(/pt=(\{"Flexor digitorum profundus":[^}]+\})/);
if (!gripM) throw new Error('grip spread object not found in bundle');
const GRIP = JSON.parse(gripM[1].replace(/:(\.\d+)/g, ':0$1'));

// Arabic labels for the 59 movement names (translation only)
const AR = {
  'Walk': 'المشي', 'Squat': 'القرفصاء', 'Hinge and lift': 'الانحناء والرفع',
  'Lift the head forward': 'رفع الرأس للأمام', 'Tip the head back': 'إمالة الرأس للخلف',
  'Turn the head': 'تدوير الرأس', 'Tilt the head': 'إمالة الرأس جانباً',
  'Shrug': 'رفع الكتفين', 'Draw the shoulder blades back': 'سحب لوحي الكتف للخلف',
  'Reach forward': 'المد للأمام', 'Press the shoulders down': 'ضغط الكتفين للأسفل',
  'Raise the arm to the side': 'رفع الذراع جانباً', 'Raise the arm forward': 'رفع الذراع للأمام',
  'Draw the arm back': 'سحب الذراع للخلف', 'Pull down from overhead': 'السحب من فوق الرأس',
  'Bring the arm across': 'تقريب الذراع عبر الجسم', 'Open the arms wide': 'فتح الذراعين واسعاً',
  'Turn the arm outward': 'تدوير الذراع للخارج', 'Turn the arm inward': 'تدوير الذراع للداخل',
  'Press overhead': 'الدفع فوق الرأس', 'Push forward': 'الدفع للأمام',
  'Bend the elbow': 'ثني المرفق', 'Straighten the elbow': 'بسط المرفق',
  'Turn the palm up': 'استلقاء الساعد', 'Turn the palm down': 'كبّ الساعد',
  'Bend the wrist': 'ثني الرسغ', 'Bend the wrist back': 'بسط الرسغ',
  'Tilt the hand toward the thumb': 'إمالة اليد نحو الإبهام',
  'Tilt the hand toward the little finger': 'إمالة اليد نحو الخنصر',
  'Make a fist': 'قبض اليد', 'Open the hand': 'فتح اليد',
  'Bend at the knuckles': 'ثني مفاصل الأصابع', 'Spread the fingers': 'تبعيد الأصابع',
  'Touch thumb to little finger': 'لمس الإبهام للخنصر', 'Press the thumb to the hand': 'ضغط الإبهام على اليد',
  'Curl the trunk forward': 'ثني الجذع للأمام', 'Straighten the back': 'بسط الظهر',
  'Bend to the side': 'الانحناء جانباً', 'Twist the trunk': 'لفّ الجذع',
  'Breathe in': 'الشهيق', 'Breathe out hard': 'الزفير القوي',
  'Lift the knee': 'رفع الركبة', 'Swing the leg back': 'أرجحة الساق للخلف',
  'Swing the leg out': 'تبعيد الساق', 'Squeeze the leg inward': 'تقريب الساق',
  'Turn the thigh outward': 'تدوير الفخذ للخارج', 'Turn the thigh inward': 'تدوير الفخذ للداخل',
  'Straighten the knee': 'بسط الركبة', 'Bend the knee': 'ثني الركبة',
  'Rise onto the toes': 'الوقوف على الأصابع', 'Pull the foot up': 'رفع القدم لأعلى',
  'Turn the sole inward': 'قلب باطن القدم للداخل', 'Turn the sole outward': 'قلب باطن القدم للخارج',
  'Curl the toes': 'ثني أصابع القدم', 'Lift the toes': 'رفع أصابع القدم',
  'Open the mouth': 'فتح الفم', 'Bite': 'العضّ', 'Swallow': 'البلع',
  'Lower the voice box': 'خفض الحنجرة',
};

/* Fariss 2026-12-30: scientific movement names on every surface.
   id -> [scientific English, Arabic]. The core's descriptive name
   stays in `name` for core-button matching only, never displayed.
   Compound movements keep an honest compound label. */
const SCI = {
  'nod': ['Neck flexion', 'ثني الرقبة'],
  'look-up': ['Neck extension', 'بسط الرقبة'],
  'turn-head': ['Cervical rotation', 'تدوير الرقبة'],
  'tilt-head': ['Cervical lateral flexion', 'الثني الجانبي للرقبة'],
  'shrug': ['Scapular elevation', 'رفع لوح الكتف'],
  'squeeze-back': ['Scapular retraction', 'سحب لوح الكتف للخلف'],
  'reach': ['Scapular protraction', 'دفع لوح الكتف للأمام'],
  'press-down': ['Scapular depression', 'خفض لوح الكتف'],
  'raise-side': ['Shoulder abduction', 'إبعاد الكتف'],
  'raise-front': ['Shoulder flexion', 'ثني الكتف'],
  'draw-back': ['Shoulder extension', 'بسط الكتف'],
  'pull-down': ['Shoulder adduction', 'تقريب الكتف'],
  'hug': ['Shoulder horizontal adduction', 'التقريب الأفقي للكتف'],
  'open-arms': ['Shoulder horizontal abduction', 'الإبعاد الأفقي للكتف'],
  'turn-out': ['Shoulder lateral rotation', 'التدوير الوحشي للكتف'],
  'turn-in': ['Shoulder medial rotation', 'التدوير الإنسي للكتف'],
  'press-up': ['Overhead press', 'الدفع فوق الرأس'],
  'push': ['Push forward', 'الدفع للأمام'],
  'curl': ['Elbow flexion', 'ثني المرفق'],
  'straighten-elbow': ['Elbow extension', 'بسط المرفق'],
  'palm-up': ['Forearm supination', 'استلقاء الساعد'],
  'palm-down': ['Forearm pronation', 'كبّ الساعد'],
  'wrist-bend': ['Wrist flexion', 'ثني الرسغ'],
  'wrist-back': ['Wrist extension', 'بسط الرسغ'],
  'wrist-thumbward': ['Radial deviation', 'الانحراف الكعبري للرسغ'],
  'wrist-outward': ['Ulnar deviation', 'الانحراف الزندي للرسغ'],
  'fist': ['Finger flexion', 'ثني الأصابع'],
  'open-hand': ['Finger extension', 'بسط الأصابع'],
  'knuckles': ['Metacarpophalangeal flexion', 'ثني المفاصل السنعية السلامية'],
  'spread': ['Finger abduction', 'تبعيد الأصابع'],
  'pinch': ['Thumb opposition', 'مقابلة الإبهام'],
  'key-grip': ['Thumb adduction', 'تقريب الإبهام'],
  'curl-up': ['Trunk flexion', 'ثني الجذع'],
  'straighten-back': ['Trunk extension', 'بسط الجذع'],
  'side-bend': ['Lateral trunk flexion', 'الثني الجانبي للجذع'],
  'twist': ['Trunk rotation', 'تدوير الجذع'],
  'breathe-in': ['Inspiration', 'الشهيق'],
  'breathe-out': ['Forced expiration', 'الزفير القسري'],
  'knee-lift': ['Hip flexion', 'ثني الورك'],
  'kick-back': ['Hip extension', 'بسط الورك'],
  'leg-out': ['Hip abduction', 'إبعاد الورك'],
  'leg-in': ['Hip adduction', 'تقريب الورك'],
  'thigh-out': ['Lateral hip rotation', 'التدوير الوحشي للورك'],
  'thigh-in': ['Medial hip rotation', 'التدوير الإنسي للورك'],
  'knee-straight': ['Knee extension', 'بسط الركبة'],
  'knee-bend': ['Knee flexion', 'ثني الركبة'],
  'heel-raise': ['Ankle plantarflexion', 'الثني الأخمصي للكاحل'],
  'foot-up': ['Ankle dorsiflexion', 'الثني الظهري للكاحل'],
  'sole-in': ['Foot inversion', 'انقلاب القدم للداخل'],
  'sole-out': ['Foot eversion', 'انقلاب القدم للخارج'],
  'toe-curl': ['Toe flexion', 'ثني أصابع القدم'],
  'toe-lift': ['Toe extension', 'بسط أصابع القدم'],
  'open-mouth': ['Mandibular depression', 'خفض الفك السفلي'],
  'bite': ['Mandibular elevation', 'رفع الفك السفلي'],
  'swallow': ['Deglutition', 'البلع'],
  'voice-low': ['Laryngeal depression', 'خفض الحنجرة'],
  'walk': ['Gait cycle', 'دورة المشي'],
  'squat': ['Squat', 'القرفصاء'],
  'hinge': ['Hip hinge', 'الانحناء من الورك'],
};

function splitTop(str) {
  const out = []; let cur = '', q = false;
  for (const ch of str) {
    if (ch === '"') q = !q;
    if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

const starts = [];
const re = /\{id:`([^`]+)`,name:`([^`]+)`/g; let m;
while ((m = re.exec(s))) starts.push({ id: m[1], name: m[2], at: m.index });

const movements = [];
for (let i = 0; i < starts.length; i++) {
  const seg = s.slice(starts[i].at, i + 1 < starts.length ? starts[i + 1].at : starts[i].at + 4000);
  const workM = seg.match(/work:\{([^}]*)\}/);
  const yieldM = seg.match(/yield:\[([^\]]*)\]/);
  if (!workM && !yieldM) continue; // joint/region entries, not movements
  const work = {};
  if (workM) for (const part of splitTop(workM[1])) {
    const t = part.trim(); if (!t) continue;
    if (t === '...pt') { Object.assign(work, GRIP); continue; }
    const mm = t.match(/^(?:"([^"]+)"|([A-Za-z][^:]*)):([\d.]+)$/);
    if (!mm) throw new Error('unparsed work entry ' + starts[i].id + ': ' + t);
    work[(mm[1] || mm[2]).trim()] = parseFloat(mm[3]);
  }
  /* .35 comprehensive audit: across (contralateral prime movers, e.g.
     Sternocleidomastoid in turn-head) and yield (antagonists) were
     dropped, so those muscles' cards missed their real movements. */
  const across = {};
  const acrossM = seg.match(/across:\{([^}]*)\}/);
  if (acrossM) for (const part of splitTop(acrossM[1])) {
    const t = part.trim(); if (!t) continue;
    const mm = t.match(/^(?:\"([^\"]+)\"|([A-Za-z][^:]*)):([\d.]+)$/);
    if (!mm) throw new Error('unparsed across entry ' + starts[i].id + ': ' + t);
    across[(mm[1] || mm[2]).trim()] = parseFloat(mm[3]);
  }
  const yieldList = yieldM ? [...yieldM[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]) : [];
  const sci = SCI[starts[i].id];
  if (!sci) throw new Error('missing scientific name: ' + starts[i].id);
  movements.push({
    id: starts[i].id, name: starts[i].name, ar: AR[starts[i].name] || null,
    sci: sci[0], arSci: sci[1],
    region: (seg.match(/region:`([^`]+)`/) || [])[1] || null,
    sides: (seg.match(/sides:`([^`]+)`/) || [])[1] || null,
    work, across, yield: yieldList,
  });
}
if (movements.length !== 59) throw new Error('expected 59 movements, got ' + movements.length);
const missingAr = movements.filter((v) => !v.ar).map((v) => v.name);
if (missingAr.length) throw new Error('missing Arabic labels: ' + missingAr.join(', '));

const muscles = {};
for (const mv of movements) {
  for (const [mus, eff] of Object.entries(mv.work))
    (muscles[mus] = muscles[mus] || []).push({ id: mv.id, effort: eff });
  for (const [mus, eff] of Object.entries(mv.across || {})) {
    const list = (muscles[mus] = muscles[mus] || []);
    const prev = list.find((r) => r.id === mv.id);
    if (prev) prev.effort = Math.max(prev.effort, eff);
    else list.push({ id: mv.id, effort: eff, across: true });
  }
}
for (const k of Object.keys(muscles)) muscles[k].sort((a, b) => b.effort - a.effort);
/* Fariss 2026-12-31 «راجع الحركات كلها بمرجع سنيل / لأي عضلة»:
   Snell Clinical Anatomy action audit of every muscle->movement entry
   above (159 muscles x 59 movements + yield antagonists). The HBD core
   work lists include grip-stabilizer spreads (...pt into hinge/shrug/
   pull-down/press-up/elbow/forearm movements) and contralateral
   stabilizers (gluteus medius/minimus, soleus in across lists) that are
   NOT the muscle's Snell action, so the «عايز ياتو حركة؟» chooser
   offered false movements. REMOVE = entries contradicting the Snell
   action table (wrong joint, opposite action, or stabilizer-only).
   ADD = prime Snell actions whose movement exists in the 59 but the
   core work list omitted (incl. 3 foot intrinsics falsely listed as
   no-movement). Functional compound movements (walk/squat/hinge/
   press-up/push) keep true synergists. Nothing else is altered. */
const SNELL_REMOVE = {
  'Sternocleidomastoid': ['curl-up'],
  'Upper trapezius': ['hinge'],
  'Longissimus': ['kick-back'],
  'Rhomboid major': ['pull-down', 'draw-back', 'turn-out'],
  'Flexor digitorum profundus': ['hinge', 'shrug', 'pull-down', 'press-up', 'curl', 'straighten-elbow', 'palm-up', 'palm-down'],
  'Flexor digitorum superficialis': ['hinge', 'shrug', 'pull-down', 'press-up', 'curl', 'straighten-elbow', 'palm-up', 'palm-down'],
  'Front deltoid': ['reach', 'curl'],
  'Lower pectoralis major': ['reach'],
  'Infraspinatus': ['raise-side', 'raise-front', 'pull-down', 'press-up', 'reach'],
  'Subscapularis': ['raise-side'],
  'Teres minor': ['raise-side'],
  'Biceps brachii': ['pull-down'],
  'Brachialis': ['pull-down', 'palm-up'],
  'Brachioradialis': ['pull-down'],
  'Flexor carpi radialis': ['palm-down'],
  'Extensor pollicis longus': ['palm-up'],
  'Abductor pollicis longus': ['spread'],
  'Extensor pollicis brevis': ['spread'],
  'Dorsal interossei of the hand': ['fist'],
  'Palmar interossei': ['fist'],
  'Opponens pollicis': ['fist'],
  'Flexor digiti minimi of the hand': ['pinch'],
  'External oblique': ['knee-lift'],
  'Transversus abdominis': ['curl-up', 'hinge', 'squat'],
  'Pyramidalis': ['curl-up'],
  'Psoas major': ['knee-straight'],
  'Iliacus': ['knee-straight'],
  'Multifidus': ['kick-back'],
  'Quadratus lumborum': ['leg-out'],
  'Gluteus medius': ['knee-lift', 'kick-back', 'knee-bend'],
  'Gluteus minimus': ['knee-lift', 'kick-back'],
  'Soleus': ['knee-lift'],
  'Obturator externus': ['leg-in'],
  'Abductor hallucis': ['heel-raise'],
  'Flexor hallucis brevis': ['heel-raise'],
  'Tibialis anterior': ['toe-lift'],
  'Sternohyoid': ['swallow'],
  'Sternothyroid': ['swallow'],
  'Omohyoid': ['swallow'],
};
const SNELL_ADD = {
  'Flexor digitorum profundus': [['knuckles', 0.8]],
  'Flexor digitorum superficialis': [['knuckles', 0.7]],
  'Flexor digiti minimi of the hand': [['fist', 0.7]],
  'Extensor pollicis longus': [['wrist-thumbward', 0.5]],
  'Biceps femoris, long head': [['knee-bend', 1]],
  'Adductor magnus': [['knee-lift', 0.35], ['kick-back', 0.6]],
  'Extensor hallucis longus': [['sole-in', 0.3]],
  'Adductor hallucis': [['toe-curl', 0.6]],
  'Dorsal interossei of the foot': [['toe-curl', 0.5]],
  'Opponens digiti minimi of the foot': [['toe-curl', 0.4]],
};
let snellRemoved = 0, snellAdded = 0;
for (const [mus, ids] of Object.entries(SNELL_REMOVE)) {
  if (!muscles[mus]) throw new Error('Snell remove: unknown muscle ' + mus);
  for (const id of ids) {
    const i = muscles[mus].findIndex((r) => r.id === id);
    if (i < 0) throw new Error('Snell remove: ' + mus + ' has no ' + id);
    muscles[mus].splice(i, 1); snellRemoved++;
  }
  if (!muscles[mus].length) delete muscles[mus]; // honest no-movement
}
for (const [mus, adds] of Object.entries(SNELL_ADD)) {
  const list = (muscles[mus] = muscles[mus] || []);
  for (const [id, effort] of adds) {
    if (!movements.some((v) => v.id === id)) throw new Error('Snell add: unknown movement ' + id);
    if (list.some((r) => r.id === id)) throw new Error('Snell add: duplicate ' + mus + ' ' + id);
    list.push({ id, effort }); snellAdded++;
  }
}
for (const k of Object.keys(muscles)) muscles[k].sort((a, b) => b.effort - a.effort);
/* Yield (antagonist) Snell fixes: extensor digiti minimi does not oppose
   thumb opposition; cricothyroid does not oppose deglutition. */
for (const mv of movements) {
  if (mv.id === 'pinch') mv.yield = mv.yield.filter((n) => n !== 'Extensor digiti minimi');
  if (mv.id === 'swallow') mv.yield = mv.yield.filter((n) => n !== 'Cricothyroid');
}
console.log('Snell audit: removed', snellRemoved, 'false entries, added', snellAdded, 'prime actions');


// every muscle the core names, so the chooser can also say honestly
// «no driven movement in this core» instead of hiding the muscle
const named = readFileSync(join(root, 'anatomy/hbd/names/muscles.txt'), 'utf8')
  .split('\n').slice(3).filter(Boolean)
  .map((l) => l.replace(/\s*\[[^\]]*\].*$/, '').replace(/:.*$/, '').trim());
// whole muscles the core drives only as named parts: listing the whole
// as «no movement» would be false, its parts are in the map above
const SPLIT_WHOLES = {
  'Deltoid': ['Front deltoid', 'Middle deltoid', 'Rear deltoid'],
  'Trapezius': ['Upper trapezius', 'Middle trapezius', 'Lower trapezius'],
  'Triceps brachii': ['Triceps, long head', 'Triceps, short heads'],
  'Pectoralis major': ['Upper pectoralis major', 'Lower pectoralis major'],
  'Iliopsoas muscle': ['Psoas major', 'Iliacus'],
  'Hamstrings': ['Biceps femoris, long head', 'Semitendinosus', 'Semimembranosus'],
  'Erector spinae': ['Longissimus', 'Iliocostalis', 'Spinalis'],
  'Rotator cuff muscles': ['Supraspinatus', 'Infraspinatus', 'Teres minor', 'Subscapularis'],
  'Rotator cuff': ['Supraspinatus', 'Infraspinatus', 'Teres minor', 'Subscapularis'],
};
for (const [whole, parts] of Object.entries(SPLIT_WHOLES))
  if (!parts.every((p) => muscles[p])) throw new Error('split parts missing for ' + whole);
const noMovement = named.filter((n) => !muscles[n] && !SPLIT_WHOLES[n]).sort();

/* Atlas OI key -> core muscle identity (Fariss 2026-12-30: «في عضلات
   بقول لي غير مطابقة بالاسم»). Every one of the 96 atlas keys that
   had no exact core name is classified, none invented:
   synonym = same muscle, different name/word order/spelling
   (e.g. bucinator=Buccinator, flexor accessorius=Quadratus plantae,
   splenius colli=Splenius cervicis, gemellus superior=Superior
   gemellus); part-of = atlas names a part, core drives the whole
   (e.g. semispinalis capitis -> Semispinalis, iliococcygeus ->
   Levator ani); split = atlas names the whole, core drives its
   parts and the UI asks which part (deltoid, trapezius,
   pectoralis major, triceps brachii, quadriceps femoris).
   The relation is shown to the student, never hidden. */
const ALIASES = {
  "pectoralis major": { core: ["Upper pectoralis major", "Lower pectoralis major"], rel: 'split' },
  "deltoid": { core: ["Front deltoid", "Middle deltoid", "Rear deltoid"], rel: 'split' },
  "trapezius": { core: ["Upper trapezius", "Middle trapezius", "Lower trapezius"], rel: 'split' },
  "descending part of trapezius": { core: ["Upper trapezius"], rel: 'synonym' },
  "transverse part of trapezius": { core: ["Middle trapezius"], rel: 'synonym' },
  "ascending part of trapezius": { core: ["Lower trapezius"], rel: 'synonym' },
  "triceps brachii": { core: ["Triceps, long head", "Triceps, short heads"], rel: 'split' },
  "abductor digiti minimi of hand": { core: ["Abductor digiti minimi of the hand"], rel: 'synonym' },
  "flexor digiti minimi brevis of hand": { core: ["Flexor digiti minimi of the hand"], rel: 'synonym' },
  "opponens digiti minimi of hand": { core: ["Opponens digiti minimi of the hand"], rel: 'synonym' },
  "lumbricals of hand": { core: ["Lumbricals of the hand"], rel: 'synonym' },
  "dorsal interossei of hand": { core: ["Dorsal interossei of the hand"], rel: 'synonym' },
  "palmar interossei of hand": { core: ["Palmar interossei"], rel: 'synonym' },
  "external intercostal": { core: ["External intercostals"], rel: 'synonym' },
  "internal intercostal": { core: ["Internal intercostals"], rel: 'synonym' },
  "innermost intercostal": { core: ["Innermost intercostals"], rel: 'synonym' },
  "semispinalis capitis": { core: ["Semispinalis"], rel: 'part-of' },
  "semispinalis cervicis": { core: ["Semispinalis"], rel: 'part-of' },
  "semispinalis thoracis": { core: ["Semispinalis"], rel: 'part-of' },
  "iliocostalis lumborum": { core: ["Iliocostalis"], rel: 'part-of' },
  "iliocostalis thoracis": { core: ["Iliocostalis"], rel: 'part-of' },
  "iliocostalis cervicis": { core: ["Iliocostalis"], rel: 'part-of' },
  "longissimus thoracis": { core: ["Longissimus"], rel: 'part-of' },
  "longissimus cervicis": { core: ["Longissimus"], rel: 'part-of' },
  "longissimus capitis": { core: ["Longissimus"], rel: 'part-of' },
  "spinalis thoracis": { core: ["Spinalis"], rel: 'part-of' },
  "cervical rotator": { core: ["Rotatores"], rel: 'part-of' },
  "thoracic rotator": { core: ["Rotatores"], rel: 'part-of' },
  "lumbar rotator": { core: ["Rotatores"], rel: 'part-of' },
  "interspinalis thoracis": { core: ["Interspinales"], rel: 'part-of' },
  "interspinales cervicis": { core: ["Interspinales"], rel: 'part-of' },
  "interspinales lumborum": { core: ["Interspinales"], rel: 'part-of' },
  "anterior cervical intertransversarii": { core: ["Intertransversarii"], rel: 'part-of' },
  "posterior cervical intertransversarii": { core: ["Intertransversarii"], rel: 'part-of' },
  "lateral lumbar intertransversarius": { core: ["Intertransversarii"], rel: 'part-of' },
  "medial lumbar intertransversarius": { core: ["Intertransversarii"], rel: 'part-of' },
  "levatores costarum breves": { core: ["Levatores costarum"], rel: 'part-of' },
  "levatores costarum longi": { core: ["Levatores costarum"], rel: 'part-of' },
  "iliococcygeus": { core: ["Levator ani"], rel: 'part-of' },
  "pubococcygeus": { core: ["Levator ani"], rel: 'part-of' },
  "puborectalis": { core: ["Levator ani"], rel: 'part-of' },
  "gemellus superior": { core: ["Superior gemellus"], rel: 'synonym' },
  "gemellus inferior": { core: ["Inferior gemellus"], rel: 'synonym' },
  "abductor digiti minimi of foot": { core: ["Abductor digiti minimi of the foot"], rel: 'synonym' },
  "flexor digiti minimi brevis of foot": { core: ["Flexor digiti minimi of the foot"], rel: 'synonym' },
  "opponens digiti minimi of foot": { core: ["Opponens digiti minimi of the foot"], rel: 'synonym' },
  "flexor accessorius": { core: ["Quadratus plantae"], rel: 'synonym' },
  "lumbrical of foot": { core: ["Lumbricals of the foot"], rel: 'synonym' },
  "plantar interosseous of foot": { core: ["Plantar interossei"], rel: 'synonym' },
  "occipitofrontalis": { core: ["Epicranius muscle"], rel: 'synonym' },
  "dorsal interossei of foot": { core: ["Dorsal interossei of the foot"], rel: 'synonym' },
  "quadriceps femoris": { core: ["Rectus femoris", "Vastus lateralis", "Vastus medialis", "Vastus intermedius"], rel: 'split' },
  "superior oblique part of longus colli": { core: ["Longus colli"], rel: 'part-of' },
  "inferior oblique part of longus colli": { core: ["Longus colli"], rel: 'part-of' },
  "vertical intermediate part of longus colli": { core: ["Longus colli"], rel: 'part-of' },
  "adductor minimus": { core: ["Adductor magnus"], rel: 'part-of' },
  "anterior belly of digastric": { core: ["Digastric"], rel: 'part-of' },
  "posterior belly of digastric": { core: ["Digastric"], rel: 'part-of' },
  "intermediate tendon of digastric": { core: ["Digastric"], rel: 'part-of' },
  "ary-epiglottic": { core: ["Arytenoid muscles"], rel: 'part-of' },
  "bucinator": { core: ["Buccinator"], rel: 'synonym' },
  "external abdominal oblique": { core: ["External oblique"], rel: 'synonym' },
  "internal abdominal oblique": { core: ["Internal oblique"], rel: 'synonym' },
  "external part of thyro-arytenoid": { core: ["Thyro-arytenoid"], rel: 'part-of' },
  "thyro-epiglottic part of thyro-arytenoid": { core: ["Thyro-arytenoid"], rel: 'part-of' },
  "transverse arytenoid": { core: ["Arytenoid muscles"], rel: 'part-of' },
  "oblique part of cricothyroid": { core: ["Cricothyroid"], rel: 'part-of' },
  "straight part of cricothyroid": { core: ["Cricothyroid"], rel: 'part-of' },
  "levator nasolabialis": { core: ["Levator labii superioris alaeque nasi"], rel: 'synonym' },
  "pubo-analis": { core: ["Levator ani"], rel: 'part-of' },
  "flexor digiti minimi of hand": { core: ["Flexor digiti minimi of the hand"], rel: 'synonym' },
  "flexor digiti minimi of foot": { core: ["Flexor digiti minimi of the foot"], rel: 'synonym' },
  "lumbricals of foot": { core: ["Lumbricals of the foot"], rel: 'synonym' },
  "iliocostalis colli": { core: ["Iliocostalis"], rel: 'part-of' },
  "longissimus colli": { core: ["Longissimus"], rel: 'part-of' },
  "semispinalis colli": { core: ["Semispinalis"], rel: 'part-of' },
  "splenius colli": { core: ["Splenius cervicis"], rel: 'synonym' },
  "obliquus inferior capitis": { core: ["Obliquus capitis inferior"], rel: 'synonym' },
  "obliquus superior capitis": { core: ["Obliquus capitis superior"], rel: 'synonym' },
  "rectus anterior capitis": { core: ["Rectus capitis anterior"], rel: 'synonym' },
  "rectus lateralis capitis": { core: ["Rectus capitis lateralis"], rel: 'synonym' },
  "rectus posterior major capitis": { core: ["Rectus capitis posterior major"], rel: 'synonym' },
  "rectus posterior minor capitis": { core: ["Rectus capitis posterior minor"], rel: 'synonym' },
  "levatores breves costarum": { core: ["Levatores costarum"], rel: 'part-of' },
  "levatores longi costarum": { core: ["Levatores costarum"], rel: 'part-of' },
  "interspinales colli": { core: ["Interspinales"], rel: 'part-of' },
  "interspinales thoracis": { core: ["Interspinales"], rel: 'part-of' },
  "dorsal parts of lateral intertransversarii lumborum": { core: ["Intertransversarii"], rel: 'part-of' },
  "ventral parts of lateral intertransversarii lumborum": { core: ["Intertransversarii"], rel: 'part-of' },
  "opponens digiti minimi muscle of foot": { core: ["Opponens digiti minimi of the foot"], rel: 'synonym' },
  "opponens digiti minimi muscle of hand": { core: ["Opponens digiti minimi of the hand"], rel: 'synonym' },
  "ary-epiglottic part of oblique arytenoid": { core: ["Arytenoid muscles"], rel: 'part-of' },
  "dorsal interossei muscles of foot": { core: ["Dorsal interossei of the foot"], rel: 'synonym' },
  "dorsal interossei muscles of hand": { core: ["Dorsal interossei of the hand"], rel: 'synonym' },
  "lumbrical muscles of foot": { core: ["Lumbricals of the foot"], rel: 'synonym' },
  "lumbrical muscles of hand": { core: ["Lumbricals of the hand"], rel: 'synonym' },
};
const normAlias = (t) => String(t || '').toLowerCase()
  .replace(/\((right|left)\)/g, '').replace(/[^a-z ]/g, ' ')
  .replace(/\s+/g, ' ').trim();
const aliases = {};
for (const [k, v] of Object.entries(ALIASES)) {
  for (const c of v.core)
    if (!muscles[c] && !noMovement.includes(c))
      throw new Error('alias target missing in core: ' + k + ' -> ' + c);
  aliases[normAlias(k)] = v;
}

/* Canonical identity (stage .51): every core muscle and every atlas
   alias resolves to one stable id, so atlas<->HBD linking is by id,
   never by display text alone. Side is carried separately. */
const canonId = (name) => 'muscle:' + normAlias(name).replace(/ /g, '-');
const identity = {};
for (const n of [...Object.keys(muscles), ...noMovement])
  identity[normAlias(n)] = { id: canonId(n), core: [n], rel: 'exact' };
for (const [k, v] of Object.entries(aliases))
  identity[k] = { id: canonId(k), core: v.core, rel: v.rel,
    coreIds: v.core.map(canonId) };

const out = {
  source: 'Human-Body-Diagram core bundle ' + bundleName +
    ' movement definitions (work lists), Snell Clinical Anatomy action audit 2026-12-31 (false stabilizer/grip entries removed, omitted prime actions added); generated by scripts/build-hbd-muscle-movements.mjs',
  movements: movements.map(({ id, name, ar, sci, arSci, region, sides, yield: y }) => ({ id, name, ar, sci, arSci, region, sides, yield: y })),
  muscles, noMovement, aliases, identity,
};
writeFileSync(join(root, 'anatomy/hbd/muscle-movements.json'), JSON.stringify(out));
const names = Object.keys(muscles);
console.log('movements', movements.length,
  'muscles with movements', names.length,
  'multi', names.filter((n) => muscles[n].length > 1).length,
  'single', names.filter((n) => muscles[n].length === 1).length,
  'named no movement', noMovement.length);
