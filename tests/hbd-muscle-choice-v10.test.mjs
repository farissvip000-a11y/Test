import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Fariss condition: a muscle with several movements asks
// «عايز ياتو حركة؟»; the map comes from the core's own work lists.
const data = JSON.parse(readFileSync(join(root, 'anatomy/hbd/muscle-movements.json'), 'utf8'));
ok(data.movements.length === 59, '59 movements');
ok(data.movements.every((m) => m.ar), 'every movement has an Arabic label');
const names = Object.keys(data.muscles);
ok(names.length === 159, '159 muscles with driven movements, got ' + names.length);
ok(names.filter((k) => data.muscles[k].length > 1).length === 105, '105 multi-movement');
ok(names.filter((k) => data.muscles[k].length === 1).length === 54, '54 single-movement');
ok(data.noMovement.length === 236, '236 named with no driven movement, said plainly');
const ids = new Set(data.movements.map((m) => m.id));
ok(names.every((k) => data.muscles[k].every((r) => ids.has(r.id) && r.effort > 0 && r.effort <= 1)),
  'every reference is a real core movement with a real effort');
// Biceps brachii: exactly the movements the core names it working in,
// strongest first; Straighten the elbow is antagonist-only, never offered
const biceps = data.muscles['Biceps brachii'].map((r) => r.id);
ok(JSON.stringify(biceps) === JSON.stringify(['curl', 'palm-up', 'pull-down', 'raise-front', 'hug']),
  'biceps movements exact: ' + biceps.join(','));
ok(!biceps.includes('straighten-elbow'), 'antagonist movement never offered as its action');
// no muscle is both offered and declared movement-less
ok(!data.noMovement.some((k) => data.muscles[k]), 'no overlap offered/none');

const wrapper = readFileSync(join(root, 'apex-hbd-motion.js'), 'utf8');
ok(wrapper.includes('عايز ياتو حركة؟'), 'asks which movement');
ok(wrapper.includes('عضلة وحركاتها'), 'chooser entry in panel head');
ok(wrapper.includes('anatomy/hbd/muscle-movements.json'), 'loads extracted map');
ok(wrapper.includes('ما عندها حركة مشغّلة'), 'no-movement muscle said plainly');
ok(wrapper.includes('ما في تشغيل تلقائي') && !wrapper.includes('بنشغّلها طوالي بدون سؤال'), 'single movement: student presses it, no auto-play (P0 cycle 6)');
// perf round preserved: light entry + consent honesty untouched
ok(wrapper.includes('anatomy/hbd/move.html#move'), 'phone-light entry preserved');
ok(wrapper.includes('Lighter'), 'light default text preserved');
const gen = readFileSync(join(root, 'scripts/gen-precache.mjs'), 'utf8');
ok(gen.includes("'./anatomy/hbd/muscle-movements.json'"), 'map precached for offline');
console.log('hbd-muscle-choice PASS', n + '/' + n);
