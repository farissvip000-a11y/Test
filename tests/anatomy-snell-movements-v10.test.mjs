/* Fariss 2026-12-31: «راجع الحركات كلها بمرجع سنيل» + «لأي عضلة».
   Snell Clinical Anatomy audit of muscle-movements.json (161 muscles,
   59 movements): grip-stabilizer spread and contralateral-stabilizer
   entries that are not the muscle's Snell action must never be offered
   in the «عايز ياتو حركة؟» chooser; omitted prime actions must exist. */
import { readFileSync } from 'node:fs';
const d = JSON.parse(readFileSync(new URL('../anatomy/hbd/muscle-movements.json', import.meta.url), 'utf8'));
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
const ids = (m) => (d.muscles[m] || []).map((r) => r.id);
const has = (m, id) => ids(m).includes(id);
const lacks = (m, list) => list.every((id) => !has(m, id));

t('59 movements, every movement has prime movers', d.movements.length === 59 &&
  d.movements.every((mv) => Object.values(d.muscles).some((v) => v.some((r) => r.id === mv.id))));
t('FDP: fist/knuckles/wrist only, no grip-spread false movements',
  lacks('Flexor digitorum profundus', ['hinge', 'shrug', 'pull-down', 'press-up', 'curl', 'straighten-elbow', 'palm-up', 'palm-down']) &&
  has('Flexor digitorum profundus', 'fist') && has('Flexor digitorum profundus', 'knuckles'));
t('FDS: no grip-spread false movements, knuckles present',
  lacks('Flexor digitorum superficialis', ['hinge', 'shrug', 'pull-down', 'press-up', 'curl', 'straighten-elbow', 'palm-up', 'palm-down']) &&
  has('Flexor digitorum superficialis', 'knuckles'));
t('gluteus medius/minimus: no contralateral knee/hip false movements',
  lacks('Gluteus medius', ['knee-lift', 'kick-back', 'knee-bend']) &&
  lacks('Gluteus minimus', ['knee-lift', 'kick-back']) &&
  has('Gluteus medius', 'leg-out') && has('Gluteus medius', 'thigh-in'));
t('soleus/psoas/iliacus: no knee false movements',
  !has('Soleus', 'knee-lift') && !has('Psoas major', 'knee-straight') && !has('Iliacus', 'knee-straight'));
t('brachialis: elbow flexion only (Snell), no pull-down/supination',
  JSON.stringify(ids('Brachialis')) === JSON.stringify(['curl']));
t('biceps: no shoulder adduction', !has('Biceps brachii', 'pull-down') &&
  has('Biceps brachii', 'curl') && has('Biceps brachii', 'palm-up'));
t('infraspinatus/teres minor/subscapularis: rotation, not abduction',
  lacks('Infraspinatus', ['raise-side', 'raise-front', 'pull-down', 'press-up', 'reach']) &&
  !has('Teres minor', 'raise-side') && !has('Subscapularis', 'raise-side') &&
  has('Infraspinatus', 'turn-out') && has('Subscapularis', 'turn-in'));
t('transversus abdominis: compression/forced expiration only',
  JSON.stringify(ids('Transversus abdominis')) === JSON.stringify(['breathe-out']));
t('pyramidalis: honest no-movement (tenses linea alba only)',
  !d.muscles['Pyramidalis'] && d.noMovement.includes('Pyramidalis'));
t('biceps femoris long head: knee flexion present', has('Biceps femoris, long head', 'knee-bend'));
t('adductor magnus: hip flexion + extension present',
  has('Adductor magnus', 'knee-lift') && has('Adductor magnus', 'kick-back') && has('Adductor magnus', 'leg-in'));
t('foot intrinsics no longer falsely no-movement',
  has('Adductor hallucis', 'toe-curl') && has('Dorsal interossei of the foot', 'toe-curl') &&
  has('Opponens digiti minimi of the foot', 'toe-curl'));
t('grouped wholes not falsely no-movement',
  ['Iliopsoas muscle', 'Hamstrings', 'Erector spinae', 'Rotator cuff muscles']
    .every((n) => !d.noMovement.includes(n)));
t('yield antagonists: no EDM vs opposition, no cricothyroid vs swallow',
  !d.movements.find((m) => m.id === 'pinch').yield.includes('Extensor digiti minimi') &&
  !d.movements.find((m) => m.id === 'swallow').yield.includes('Cricothyroid'));
t('source labels Snell audit', /Snell/.test(d.source));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
