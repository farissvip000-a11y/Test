/* P0 cycle 6 gate — search suggestions + exact movement contract.
   Live failures proven by browser (ChatGPT cycle 5: search 0.5,
   execution 0.5): "pectoralis major"/"Pec" showed no suggestions;
   «تقريب الذراع عبر الجسم» ran "Lift the head forward" instead.
   This gate runs the real module over the real data (491 identities
   + 3,398 atlas structures) and drives a fake core DOM shaped like
   the real HBD core (button.pick-move, nav.moves button.move,
   aria-current, button.play). It is NOT a live-browser or device
   test and does not claim to be. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert';
const require = createRequire(import.meta.url);
const root = new URL('..', import.meta.url).pathname;
const S = require(join(root, 'apex-identity-search.js'));
const names = JSON.parse(readFileSync(join(root, 'anatomy/names.json'), 'utf8'));
const data = JSON.parse(readFileSync(join(root, 'anatomy/hbd/muscle-movements.json'), 'utf8'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

const idx = S.buildEntries(names, data);
ok(idx.identityCount === 491, '491 identities indexed, got ' + idx.identityCount);
ok(idx.atlasCount === 3398, '3398 atlas structures indexed, got ' + idx.atlasCount);
ok(idx.entries.every((e) => e.entityId && e.nameEn && 'side' in e && 'type' in e),
  'every entry carries entityId, name, side, type');

/* ---- search gate: at least 8 queries ---- */
const top = (q) => S.searchEntries(idx.entries, q, 12);
const has = (q, pred) => top(q).some(pred);
let r = top('pectoralis major');
ok(r.length > 0 && r[0].entityId === 'muscle:pectoralis-major',
  'pectoralis major -> whole-muscle identity first: ' + r.map((e) => e.nameEn).join(','));
ok(has('pectoralis major', (e) => /Clavicular head/.test(e.nameEn) && e.side === 'right'),
  'pectoralis major includes right clavicular head');
r = top('Pec');
ok(r.length > 0 && r[0].entityId === 'muscle:pectoralis-major',
  'Pec abbreviation -> pectoralis major first: ' + r.map((e) => e.nameEn).join(','));
ok(has('عضلة صدرية', (e) => e.entityId === 'muscle:pectoralis-major'),
  'عضلة صدرية finds pectoralis major identity');
r = top('Biceps');
ok(r[0].entityId === 'muscle:biceps-brachii', 'Biceps -> biceps brachii first');
ok(has('ذات الرأسين', (e) => e.entityId === 'muscle:biceps-brachii'),
  'ذات الرأسين finds biceps brachii');
r = top('clavicular head right');
ok(r.length >= 1 && /Clavicular head/.test(r[0].nameEn) && r[0].side === 'right',
  'head name + side (EN): ' + r.map((e) => e.nameEn + '/' + e.side).join(','));
ok(!r.some((e) => e.side === 'left'), 'side filter excludes left');
r = top('رأس ترقوي يمين');
ok(/Clavicular head/.test(r[0].nameEn) && r[0].side === 'right',
  'head name + side (AR): ' + r.map((e) => e.nameEn + '/' + e.side).join(','));
ok(top('major pectoralis')[0].entityId === 'muscle:pectoralis-major',
  'token order free: major pectoralis');
ok(top('PECTORALIS   MAJOR')[0].entityId === 'muscle:pectoralis-major',
  'case/spaces normalized');
ok(has('العضلة الصدريه', (e) => e.entityId === 'muscle:pectoralis-major'),
  'hamza/ة forms normalized: العضلة الصدريه');
ok(top('sternocostal head left')[0].side === 'left', 'sternocostal head left side');
ok(top('zzzznotamuscle').length === 0, 'nonsense query -> explicit empty (UI shows no-results row)');

/* ---- movement contract gate: 10 multi-action muscles ---- */
const cases = [
  ['muscle:lower-pectoralis-major', 'right', 'hug'],       // the live failure
  ['muscle:upper-pectoralis-major', 'left', 'raise-front'],
  ['muscle:biceps-brachii', 'right', 'curl'],
  ['muscle:pectoralis-major', 'right', 'hug'],             // split whole
  ['muscle:deltoid', null, null],
  ['muscle:latissimus-dorsi', null, null],
  ['muscle:trapezius', null, null],
  ['muscle:gluteus-maximus', null, null],
  ['muscle:rectus-femoris', null, null],
  ['muscle:gastrocnemius', null, null],
];
let tested = 0;
for (const [entityId, side, movementId] of cases) {
  const ent = S.entityById(data, entityId);
  if (!ent) continue;
  const driven = ent.core.flatMap((c) => (data.muscles[c] || []).map((x) => x.id));
  if (driven.length < 2) continue;
  const chosen = movementId && driven.includes(movementId) ? movementId : driven[driven.length - 1];
  const v = S.validateMovementSelection(data, { entityId, side, movementId: chosen });
  ok(v.ok && v.contract.movementId === chosen && v.contract.entityId === entityId,
    entityId + ' chosen movementId is the one validated: ' + chosen);
  tested++;
}
ok(tested >= 10, 'at least 10 multi-action muscles tested, got ' + tested);
/* wrong movement for the entity is refused, never substituted */
let v = S.validateMovementSelection(data,
  { entityId: 'muscle:lower-pectoralis-major', side: 'right', movementId: 'nod' });
ok(!v.ok && /ما حنشغّلها ولا نبدّلها/.test(v.errorAr),
  'Lift the head forward refused for pectoralis: ' + v.errorAr);
v = S.validateMovementSelection(data, { entityId: 'muscle:biceps-brachii', side: 'right' });
ok(!v.ok && /ما في|ما اخترت/.test(v.errorAr), 'no movementId -> no default movement');
v = S.validateMovementSelection(data, { entityId: 'muscle:nope', movementId: 'hug' });
ok(!v.ok, 'unknown entity refused');
v = S.validateMovementSelection(data, { entityId: null, movementId: 'hug' });
ok(v.ok && v.movement.ar === 'تقريب الذراع عبر الجسم', 'guide pick by movementId alone');

/* ---- fake core DOM shaped like the real HBD core ---- */
function fakeCore(currentName, movementNames) {
  const clicks = [];
  let current = currentName, playing = true, listOpen = false;
  const playBtn = { getAttribute: () => (playing ? 'Pause' : current + ', again and again'),
    click: () => { clicks.push('play-toggle'); playing = !playing; } };
  const pickBtn = { click: () => { clicks.push('pick-move'); listOpen = true; } };
  const h1 = { get textContent() { return current; } };
  const moveBtns = movementNames.map((name) => ({
    textContent: name,
    getAttribute: (a) => (a === 'aria-current' && name === current ? 'true' : null),
    click: () => { clicks.push('move:' + name); current = name; playing = true; listOpen = false; },
  }));
  const doc = {
    querySelector(sel) {
      if (sel === '.pick-move') return pickBtn;
      if (sel === '.pick-move h1') return h1;
      if (sel === 'button.play') return playBtn;
      if (sel === 'nav.moves button.move[aria-current]')
        return moveBtns.find((b) => b.textContent === current) || null;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === 'nav.moves button.move') return listOpen ? moveBtns : [];
      return [];
    },
  };
  return { doc, clicks, state: () => ({ current, playing }) };
}
const waitNow = (fn) => Promise.resolve(fn());
const hug = S.movementById(data, 'hug');
{
  /* default "Lift the head forward" playing; student picked hug */
  const core = fakeCore('Lift the head forward',
    data.movements.map((m) => m.name));
  const res = await S.driveCoreMovement(core.doc, hug, { side: 'right', waitFor: waitNow });
  ok(res.ok && res.verified && res.movementId === 'hug', 'hug played and verified');
  ok(res.currentBefore === 'Lift the head forward' && res.pausedDefault,
    'core default paused first');
  ok(core.state().current === 'Bring the arm across' && core.state().playing,
    'only the chosen movement is current and playing');
  ok(core.clicks.filter((c) => c.startsWith('move:')).length === 1 &&
     core.clicks.includes('move:Bring the arm across'),
    'exactly one movement click, the chosen one: ' + core.clicks.join(','));
}
{
  /* chosen movement absent from list -> nothing else starts */
  const core = fakeCore('Lift the head forward', ['Lift the head forward', 'Walk']);
  const res = await S.driveCoreMovement(core.doc, hug, { waitFor: waitNow });
  ok(!res.ok && res.stage === 'movement-not-in-list', 'absent movement fails explicitly');
  ok(!core.clicks.some((c) => c.startsWith('move:')), 'no substitute movement clicked');
  ok(core.state().playing === false, 'default left paused, not playing');
}

/* ---- phone suggestion geometry (390x844 and 360x740) ---- */
for (const [vw, vh] of [[390, 844], [360, 740]]) {
  const pos = S.suggestBoxPosition({ left: 8, bottom: 118, width: vw - 120 }, vw, vh);
  ok(pos.left >= 8 && pos.left + pos.width <= vw - 8 + 1 && pos.top === 124 &&
     pos.maxHeight <= vh - pos.top - 8 + 1,
    'suggestion box inside ' + vw + 'x' + vh + ': ' + JSON.stringify(pos));
}

/* ---- source guards: no auto/default/substitute paths remain ---- */
const hbd = readFileSync(join(root, 'apex-hbd-motion.js'), 'utf8');
const vt = readFileSync(join(root, 'apex-vt.js'), 'utf8');
const studio = readFileSync(join(root, 'apex-anatomy-studio.js'), 'utf8');
ok(!hbd.includes('بنشغّلها طوالي بدون سؤال'), 'single-movement auto-play deleted');
ok(!hbd.includes('hit.moves[0]'), 'strongest-first auto-pick deleted');
ok(hbd.includes("setAttribute('data-movement-id'"), 'movement buttons carry movementId');
ok(hbd.includes('validateMovementSelection'), 'contract validated before playing');
ok(hbd.includes('driveCoreMovement'), 'core driven precisely, not by text leaf');
ok(!hbd.includes('clickLeaf(doc(), mv.name)'), 'old first-text-leaf movement click deleted');
ok(vt.includes('an-identity-suggest') && vt.includes('searchEntries'),
  'atlas search renders identity suggestions while typing');
ok(vt.includes('hbdContractFor'), 'muscle card sends explicit contract');
ok(studio.includes('rescuedSearch'), 'studio rebuild rescues live search input');

console.log('p0-cycle6 PASS', n + '/' + n);
