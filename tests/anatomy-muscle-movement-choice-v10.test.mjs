/* Fariss 2026-12-29: «عند اختيار عضلة فيها كم حركة يسالني عايز ياتو حركة»
   A muscle with several movements must ask which one — since 2026-12-30
   in «الحركة المتناسقة» (atlas motion closed as proven wrong); the
   registry data below stays as reference, unreachable from the UI. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
global.window = global;
require('../apex-muscle-oi-data.js');
const J = require('../apex-joint-motion.js');
const D = global.APEX_MUSCLE_OI;
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
const moves = (k) => J.movesForMuscle(k, D[k] && D[k].a, D[k] && D[k].move);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

t('biceps: elbow flex, supination, shoulder flex — in action order',
  eq(moves('biceps brachii'), ['elbow-flex', 'forearm-sup', 'shoulder-flex']));
t('latissimus: extension, adduction, medial rotation',
  eq(moves('latissimus dorsi'), ['shoulder-ext', 'shoulder-add', 'shoulder-medrot']));
t('pectoralis major: verb list sharing one object yields all three',
  eq(moves('pectoralis major'), ['shoulder-add', 'shoulder-medrot', 'shoulder-flex']));
t('trapezius: elevate, depress, retract, upward rotate',
  eq(moves('trapezius'), ['scap-elev', 'scap-depress', 'scap-retract', 'scap-uprot']));
t('descending trapezius part: elevate + upward rotate (its own two)',
  eq(moves('descending part of trapezius'), ['scap-elev', 'scap-uprot']));
t('sartorius: three hip movements + knee flexion',
  eq(moves('sartorius'), ['hip-flex', 'hip-abd', 'hip-latrot', 'knee-flex']));
t('one verb, two joints keeps both (flexes fingers and wrist)',
  eq(moves('flexor digitorum superficialis'), ['finger-mcp-flex', 'wrist-flex']));
t('lateral flexion is not also forward flexion',
  eq(moves('scalenus medius'), ['neck-latflex']) &&
  eq(moves('quadratus lumborum'), ['trunk-latflex']));
t('pronator teres: pronation + assisted elbow flexion',
  eq(moves('pronator teres'), ['forearm-pron', 'elbow-flex']));
t('single-movement muscle stays single (plays at once, no question)',
  eq(moves('brachialis'), ['elbow-flex']));
t('non-joint muscle: no fake movement to choose from',
  eq(moves('buccinator'), []));
t('every listed movement exists in the registry, no duplicates',
  Object.keys(D).every((k) => { const m = moves(k);
    return m.every((id) => J.BY_ID[id]) && new Set(m).size === m.length; }));
let multi = 0, one = 0, zero = 0;
for (const k in D) { const n = moves(k).length; n > 1 ? multi++ : n === 1 ? one++ : zero++; }
console.log('multi', multi, 'one', one, 'belly-only', zero, 'total', Object.keys(D).length);
t('coverage: 96 multi / 102 single / 61 belly-only of 259',
  multi === 96 && one === 102 && zero === 61);
t('first movement still matches the old single resolver',
  Object.keys(D).every((k) => { const m = moves(k);
    const single = D[k].move || J.moveForMuscle(k, D[k].a);
    return !single || m.includes(single); }));

/* Fariss 2026-12-30 stage 1: atlas motion closed (proven wrong);
   the question now lives in «الحركة المتناسقة» via identity link. */
t('card offers identity link, no atlas play/choice controls',
  vt.includes('افتحها في الحركة المتناسقة') && vt.includes('data-hbd-link') &&
  !vt.includes('data-move-choice') && !vt.includes('data-play-action') &&
  !vt.includes('askOrPlay'));
t('identity link sends explicit entityId/side contract', vt.includes('hbdContractFor(p, p.en)'));
t('startMuscleMotion only redirects to studio',
  vt.includes('function startMuscleMotion() { return openHbdStudio(); }'));
t('describe play opens studio with same muscle',
  vt.includes('onPlayAction: async () => openHbdStudio(await hbdContractFor(p, (oiFor(p) || {}).k || p.en))'));

console.log(pass + '/' + (pass + fail) + ' PASS');
process.exit(fail ? 1 : 0);
