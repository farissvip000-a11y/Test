/* v10 joint-motion registry: every joint movement like the real one.
   Upper limb first, then lower limb + axial. ROM AAOS where published,
   declared approx otherwise; non-joint muscles get no fake rotation. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
global.window = global;
require('../apex-muscle-oi-data.js');
const J = require('../apex-joint-motion.js');
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };

t('64 movements registered', J.MOVES.length === 64);
t('22 joint groups', Object.keys(J.coverage(global.APEX_MUSCLE_OI).joints).length === 22);
const ids = J.MOVES.map((m) => m.id);
t('unique ids', new Set(ids).size === ids.length);
t('upper limb first', ids.indexOf('shoulder-flex') < ids.indexOf('hip-flex') &&
  ids.indexOf('thumb-opp') < ids.indexOf('hip-flex'));
for (const id of ['scap-elev','scap-protract','shoulder-flex','shoulder-abd','shoulder-medrot',
  'elbow-flex','forearm-pron','forearm-sup','wrist-flex','wrist-radial','finger-mcp-flex',
  'thumb-opp','hip-abd','hip-latrot','knee-flex','ankle-dorsi','foot-inv','toe-flex',
  'neck-rot','trunk-flex','tmj-open','finger-opp','toe-tmt-flex','rib-elev','rib-depress','coccyx-flex'])
  t('has ' + id, !!J.BY_ID[id]);
t('every move has axis+sign+rom+agonist+pack', J.MOVES.every((m) =>
  Array.isArray(m.axis) && m.axis.length === 3 && Math.hypot(...m.axis) > 0.5 &&
  (m.sign === 1 || m.sign === -1) && m.rom > 0 && m.agonist && m.pack));
t('AAOS ROM spot values', J.BY_ID['shoulder-flex'].rom === 180 &&
  J.BY_ID['elbow-flex'].rom === 150 && J.BY_ID['forearm-pron'].rom === 80 &&
  J.BY_ID['wrist-flex'].rom === 80 && J.BY_ID['hip-flex'].rom === 120 &&
  J.BY_ID['knee-flex'].rom === 135 && J.BY_ID['ankle-plantar'].rom === 50);
t('approx ROM declared, not AAOS', J.BY_ID['tmj-open'].romSource === 'approx' &&
  J.BY_ID['scap-elev'].romSource === 'approx' && J.BY_ID['shoulder-flex'].romSource === 'AAOS');
t('extension moves start flexed', J.BY_ID['elbow-ext'].from === 150 && J.BY_ID['knee-ext'].from === 135);
t('gliding moves translate', !!J.BY_ID['scap-elev'].translate && !!J.BY_ID['tmj-open'].translate);
t('axial moves weight above pivot', J.BY_ID['neck-flex'].weightDir === 'above' &&
  J.BY_ID['trunk-flex'].axial === true);

const cov = J.coverage(global.APEX_MUSCLE_OI);
console.log('coverage', cov.joint + '/' + cov.total, 'joint,', cov.bellyOnly, 'belly-only');
t('OI joint coverage 198/259, 61 honest belly-only', cov.joint === 198 && cov.total === 259 && cov.bellyOnly === 61);
t('resolver: deltoid abduction action', J.moveForMuscle('deltoid', 'Abducts arm') === 'shoulder-abd');
t('resolver: pronator', J.moveForMuscle('pronator teres', 'Pronates forearm') === 'forearm-pron');
t('resolver: no fake joint for face/larynx/diaphragm',
  J.moveForMuscle('buccinator', 'Compresses cheek against teeth') === null &&
  J.moveForMuscle('diaphragm', 'Main muscle of inspiration') === null &&
  J.moveForMuscle('orbicularis oculi', 'Closes eyelids') === null);

t('flexion names English+Arabic agree', J.MOVES.every((m) =>
  /flexion/i.test(m.en) === /ثني/.test(m.ar) && m.en && m.ar && m.joint[0] && m.joint[1]));
t('flexion names carry the joint', J.BY_ID['ankle-dorsi'].en === 'Ankle dorsiflexion' &&
  J.BY_ID['finger-mcp-flex'].en === 'Finger MCP flexion' &&
  J.BY_ID['elbow-flex'].ar === 'ثني المرفق');
t('resolver: first-listed action wins', J.moveForMuscle('deltoid', 'Abducts shoulder; anterior part flexes it') === 'shoulder-abd' &&
  J.moveForMuscle('pectoralis minor', 'Protracts and depresses scapula; elevates ribs') === 'scap-protract' &&
  J.moveForMuscle('gracilis', 'Adducts hip; flexes knee') === 'hip-add');
t('resolver: lateral flexion is not forward flexion',
  J.moveForMuscle('scalenus medius', 'Elevates 1st rib; laterally flexes neck') === 'neck-latflex' &&
  J.moveForMuscle('quadratus lumborum', 'Laterally flexes trunk; fixes 12th rib') === 'trunk-latflex' &&
  J.moveForMuscle('erector spinae', 'Extends and laterally flexes spine') === 'trunk-ext');
t('resolver: flexed/extended posture is not the action',
  J.moveForMuscle('obturator internus', 'Laterally rotates extended hip; abducts flexed hip') === 'hip-latrot' &&
  J.moveForMuscle('gemellus superior', 'Laterally rotates extended thigh') === 'hip-latrot');
t('resolver: ribs, little finger, coccyx are real joint moves',
  J.moveForMuscle('external intercostal', 'Elevates ribs in inspiration') === 'rib-elev' &&
  J.moveForMuscle('internal intercostal', 'Depresses ribs in expiration') === 'rib-depress' &&
  J.moveForMuscle('opponens digiti minimi of hand', 'Opposes 5th finger toward thumb; cups palm') === 'finger-opp' &&
  J.moveForMuscle('coccygeus', 'Supports pelvic floor; flexes coccyx') === 'coccyx-flex');
t('resolver: no fake joint for eye/larynx/tendon/hyoid',
  J.moveForMuscle('superior oblique', 'Intorts, depresses and abducts eye') === null &&
  J.moveForMuscle('oblique part of cricothyroid', 'Tenses vocal ligament; raises pitch') === null &&
  J.moveForMuscle('intermediate tendon of digastric', 'Transmits digastric pull to hyoid') === null &&
  J.moveForMuscle('posterior belly of digastric', 'Elevates and retracts hyoid') === null &&
  J.moveForMuscle('quadratus plantae', 'Straightens pull of flexor digitorum longus') === null);
t('new approx ROM declared, not AAOS', ['finger-opp','toe-tmt-flex','rib-elev','rib-depress','coccyx-flex']
  .every((id) => J.BY_ID[id].romSource === 'approx'));
t('viewer does not read registry (closed 2026-12-30)', !vt.includes('window.ApexJointMotion'));
t('shader declares motTrans uniform', vt.includes('uniform vec3 motTrans;'));
t('engine sets motTrans uniform', vt.includes("U(prg, 'motTrans')"));
t('no engine2 skinning in viewer', !vt.includes('ApexMotionEngine') && !vt.includes('skinVertex'));
t('no engine2 FK in viewer', !vt.includes('poseForMove'));
t('no atlas axis mirroring left', !vt.includes('baseAx'));
t('no motion select/chips; lab entry redirects to studio', !vt.includes('data-motion-select') && vt.includes('const motionApps=[]'));
/* Fariss 2026-12-30 stage 1: registry data kept for reference but
   NOT loaded by the app; no card/select can play atlas motion. */
t('card has no atlas play resolver', !vt.includes('movesForMuscle(oi.k'));
t('no motion select/readout in viewer', !vt.includes('data-motion-select'));
t('index does NOT load registry or motion engine',
  !index.includes('apex-joint-motion.js') && !index.includes('apex-motion-engine.js'));
t('card redirects to coordinated studio', vt.includes('افتحها في الحركة المتناسقة'));
console.log(pass + '/' + (pass + fail) + ' PASS');
process.exit(fail ? 1 : 0);
