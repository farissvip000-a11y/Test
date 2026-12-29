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
  movements.push({
    id: starts[i].id, name: starts[i].name, ar: AR[starts[i].name] || null,
    region: (seg.match(/region:`([^`]+)`/) || [])[1] || null,
    sides: (seg.match(/sides:`([^`]+)`/) || [])[1] || null,
    work,
  });
}
if (movements.length !== 59) throw new Error('expected 59 movements, got ' + movements.length);
const missingAr = movements.filter((v) => !v.ar).map((v) => v.name);
if (missingAr.length) throw new Error('missing Arabic labels: ' + missingAr.join(', '));

const muscles = {};
for (const mv of movements)
  for (const [mus, eff] of Object.entries(mv.work))
    (muscles[mus] = muscles[mus] || []).push({ id: mv.id, effort: eff });
for (const k of Object.keys(muscles)) muscles[k].sort((a, b) => b.effort - a.effort);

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
};
for (const [whole, parts] of Object.entries(SPLIT_WHOLES))
  if (!parts.every((p) => muscles[p])) throw new Error('split parts missing for ' + whole);
const noMovement = named.filter((n) => !muscles[n] && !SPLIT_WHOLES[n]).sort();

const out = {
  source: 'Human-Body-Diagram core bundle ' + bundleName +
    ' movement definitions (work lists); generated by scripts/build-hbd-muscle-movements.mjs',
  movements: movements.map(({ id, name, ar, region, sides }) => ({ id, name, ar, region, sides })),
  muscles, noMovement,
};
writeFileSync(join(root, 'anatomy/hbd/muscle-movements.json'), JSON.stringify(out));
const names = Object.keys(muscles);
console.log('movements', movements.length,
  'muscles with movements', names.length,
  'multi', names.filter((n) => muscles[n].length > 1).length,
  'single', names.filter((n) => muscles[n].length === 1).length,
  'named no movement', noMovement.length);
