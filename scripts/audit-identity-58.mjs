// audit-identity-58.mjs — stage .58 identity audit for APEX anatomy.
// Re-runnable, read-only: node scripts/audit-identity-58.mjs [--json]
// Audits the 491 unified identities (stage .51) in
// anatomy/hbd/muscle-movements.json against:
//   core   anatomy/hbd/names/muscles.txt (named structures + side tags)
//   atlas  anatomy/names.json (3,398 structures; muscles system)
//   OI     apex-muscle-oi-data.js (anatomical origin/insertion/action)
//   code   apex-hbd-motion.js executed in a VM with a fake DOM +
//          sessionStorage, so matchMuscle/sideOf/saveState/loadState/
//          snapshot/restore under test are the shipped functions,
//          not reimplementations. Atlas-side lookup replicates
//          apex-vt.js exactAtlasEntry (en exact, case-insensitive)
//          and oiFor (longest contained OI key) exactly.
// Errors = broken identity integrity. Gaps = documented absences that
// follow a stated design policy (exact-only return button, OI
// "confident entries only"); counted and listed, never hidden.
// Exit code 1 when errors > 0. Nothing is written.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const build = JSON.parse(read('build.json'));
const data = JSON.parse(read('anatomy/hbd/muscle-movements.json'));
const atlas = JSON.parse(read('anatomy/names.json'));
const hbdSrc = read('apex-hbd-motion.js');

const norm = (t) => String(t || '').toLowerCase()
  .replace(/\((right|left)\)/g, '').replace(/[^a-z ]/g, ' ')
  .replace(/\s+/g, ' ').trim();
const canonId = (name) => 'muscle:' + norm(name).replace(/ /g, '-');

const errors = [];   // {section, detail}
const gaps = [];     // {section, detail}
const counts = {};
const err = (section, detail) => errors.push({ section, detail });
const gap = (section, detail) => gaps.push({ section, detail });

/* ---------- sources ---------- */
const identity = data.identity;
const idKeys = Object.keys(identity);
const coreNames = [...Object.keys(data.muscles), ...data.noMovement];
const coreSet = new Set(coreNames);

// core named list + side tags, parsed as build-hbd-muscle-movements.mjs does
const namedLines = read('anatomy/hbd/names/muscles.txt')
  .split('\n').slice(3).filter(Boolean);
const namedSide = new Map(); // name -> 'both' | 'none'
for (const l of namedLines) {
  const name = l.replace(/\s*\[[^\]]*\].*$/, '').replace(/:.*$/, '').trim();
  const tag = (l.match(/\[([^\]]*)\]/) || [])[1] || '';
  namedSide.set(name, /left/.test(tag) && /right/.test(tag) ? 'both' : 'none');
}

// atlas muscles
const atlasMuscles = Object.entries(atlas)
  .filter(([, m]) => m.system === 'muscles')
  .map(([key, m]) => ({ key, en: m.en, side: m.side || '' }));
const atlasEnExact = new Set(Object.values(atlas)
  .map((m) => String(m.en || '').trim().toLowerCase())); // exactAtlasEntry
const atlasMuscleSides = new Map(); // norm en -> Set(sides)
for (const m of atlasMuscles) {
  const k = norm(m.en);
  if (!atlasMuscleSides.has(k)) atlasMuscleSides.set(k, new Set());
  atlasMuscleSides.get(k).add(m.side);
}

// OI data, executed as shipped (window.APEX_MUSCLE_OI)
const oiWin = {};
vm.runInNewContext(read('apex-muscle-oi-data.js'), { window: oiWin });
const OI = oiWin.APEX_MUSCLE_OI || {};
const oiKeys = Object.keys(OI);
// apex-vt.js oiFor containment rule, longest key wins
const oiKeyFor = (name) => {
  const n = norm(name); let best = null;
  for (const k of oiKeys)
    if (n === k || n.endsWith(' ' + k) || n.includes(k))
      if (!best || k.length > best.length) best = k;
  return best;
};

/* ---------- shipped HBD code in a VM (fake DOM + storage) ---------- */
function fakeElement(tag) {
  const e = {
    tag, children: [], style: {}, attrs: {}, className: '', id: '',
    _text: '', onclick: null, type: '', removed: false,
    appendChild(c) { e.children.push(c); return c; },
    remove() { e.removed = true; },
    setAttribute(k, v) { e.attrs[k] = v; },
    getAttribute(k) { return e.attrs[k]; },
    focus() {}, click() { if (e.onclick) e.onclick(); },
    querySelector(sel) {
      const hit = (n) => sel.startsWith('.')
        ? (n.className || '').split(' ').includes(sel.slice(1))
        : sel.startsWith('#') ? n.id === sel.slice(1) : n.tag === sel;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (hit(c)) return c;
          const r = walk(c); if (r) return r;
        }
        return null;
      };
      return walk(e);
    },
  };
  Object.defineProperty(e, 'textContent', {
    get() { return e._text; },
    set(v) { e._text = String(v); if (v === '') e.children = []; },
  });
  return e;
}
function loadHbd(storage) {
  const body = fakeElement('body');
  const document = {
    readyState: 'complete', body,
    createElement: (t) => fakeElement(t),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [], /* P1/P2 panel code hides atlas card/drawers */
    addEventListener: () => {},
  };
  document.head = fakeElement('head');
  const sandbox = {
    document, console, Promise, Date, JSON, Math, Set, Map,
    MutationObserver: class { observe() {} },
    NodeFilter: { SHOW_TEXT: 4 },
    sessionStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
    },
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(data) }),
    setTimeout, clearTimeout,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(hbdSrc, sandbox);
  return sandbox;
}
const storage = new Map();
const env = loadHbd(storage);
const HBD = env.window.APEX_HBD;
if (!HBD || !HBD.matchMuscle) err('code', 'APEX_HBD.matchMuscle not exported');

/* ---------- 1. census ---------- */
counts.build = build.build;
counts.identity = idKeys.length;
counts.identityByRel = {};
for (const v of Object.values(identity))
  counts.identityByRel[v.rel] = (counts.identityByRel[v.rel] || 0) + 1;
counts.coreWithMovements = Object.keys(data.muscles).length;
counts.coreNoMovement = data.noMovement.length;
counts.aliases = Object.keys(data.aliases).length;
counts.movements = data.movements.length;
counts.coreNamedLines = namedLines.length;
counts.atlasStructures = Object.keys(atlas).length;
counts.atlasMuscleEntries = atlasMuscles.length;
counts.atlasMuscleUniqueNames = atlasMuscleSides.size;
counts.oiKeys = oiKeys.length;

/* ---------- 2. duplicates ---------- */
const dup = (arr) => arr.filter((x, i) => arr.indexOf(x) !== i);
const dupIds = dup(idKeys.map((k) => identity[k].id));
const dupCoreNorm = dup(coreNames.map(norm));
const dupNamedNorm = dup([...namedSide.keys()].map(norm));
const dupMovementIds = dup(data.movements.map((m) => m.id));
const atlasTripleKeys = {};
for (const [k, m] of Object.entries(atlas)) {
  const t = m.system + '|' + m.en + '|' + (m.side || '');
  (atlasTripleKeys[t] = atlasTripleKeys[t] || []).push(k);
}
const dupAtlasTriple = Object.entries(atlasTripleKeys)
  .filter(([, ks]) => ks.length > 1)
  .map(([t, ks]) => t + ' keys=' + ks.join(','));
// raw OI keys (object load would hide a duplicated key)
const oiRawKeys = [...read('apex-muscle-oi-data.js')
  .matchAll(/^"([^"]+)": \{o:/gm)].map((m) => m[1]);
const dupOiRaw = dup(oiRawKeys);
const nonNormKeys = idKeys.filter((k) => norm(k) !== k);
counts.duplicates = {
  identityIds: dupIds.length, coreNamesNorm: dupCoreNorm.length,
  coreNamedNorm: dupNamedNorm.length, movementIds: dupMovementIds.length,
  atlasSystemEnSide: dupAtlasTriple.length, oiRawKeys: dupOiRaw.length,
  identityKeysNotNormalized: nonNormKeys.length,
};
for (const [what, list] of Object.entries({
  identityIds: dupIds, coreNamesNorm: dupCoreNorm, coreNamedNorm: dupNamedNorm,
  movementIds: dupMovementIds, atlasSystemEnSide: dupAtlasTriple,
  oiRawKeys: dupOiRaw, identityKeysNotNormalized: nonNormKeys,
})) for (const d of [...new Set(list)]) err('duplicates', what + ': ' + d);

/* ---------- 3. orphans + provenance (origin of the identity) ---------- */
let coreTargetMissing = 0, noProvenance = 0, badIdForm = 0, badCoreIds = 0;
for (const [k, v] of Object.entries(identity)) {
  if (!v.id || !v.rel || !Array.isArray(v.core) || !v.core.length) {
    noProvenance++; err('no-origin-provenance', k + ' lacks id/rel/core');
  }
  if (v.id !== canonId(k)) {
    badIdForm++; err('id-form', k + ' -> ' + v.id + ' != ' + canonId(k));
  }
  for (const c of v.core || [])
    if (!coreSet.has(c)) {
      coreTargetMissing++;
      err('orphan-core-target', k + ' -> core "' + c + '" not in core');
    }
  if (v.coreIds) {
    const want = (v.core || []).map(canonId);
    if (JSON.stringify(v.coreIds) !== JSON.stringify(want)) {
      badCoreIds++; err('coreIds', k + ' coreIds mismatch');
    }
    for (const cid of v.coreIds)
      if (!idKeys.some((kk) => identity[kk].id === cid)) {
        badCoreIds++; err('coreIds', k + ' coreId ' + cid + ' has no identity');
      }
  }
}
// movement references from muscles
const movementIds = new Set(data.movements.map((m) => m.id));
let brokenMoveRefs = 0;
for (const [mus, refs] of Object.entries(data.muscles))
  for (const r of refs)
    if (!movementIds.has(r.id)) {
      brokenMoveRefs++; err('movement-ref', mus + ' -> ' + r.id);
    }
// core names with no exact identity, named lines with no core entry
const coreNoIdentity = coreNames.filter((n) => !identity[norm(n)]);
const namedNoCore = [...namedSide.keys()].filter((n) => !coreSet.has(n));
const coreNotNamed = coreNames.filter((n) => !namedSide.has(n));
for (const n of coreNoIdentity) err('orphan-core-no-identity', n);
counts.orphans = {
  coreTargetMissing, noProvenance, badIdForm, badCoreIds, brokenMoveRefs,
  coreNoIdentity: coreNoIdentity.length,
  namedWholesSplitIntoParts: namedNoCore, // Deltoid etc: by design
  corePartsNotNamedLines: coreNotNamed,   // work-list parts: by design
};

/* ---------- 4. atlas -> HBD through the shipped app path ----------
   apex-vt.js card button: openHbdStudio((oiFor(p)||{}).k || p.en),
   then apex-hbd-motion.js matchMuscle(data, name). */
const atlasUnresolved = [];
let atlasViaOi = 0, atlasViaEn = 0;
for (const m of atlasMuscles) {
  const k = oiKeyFor(m.en);
  const passed = k || m.en;
  if (k) atlasViaOi++; else atlasViaEn++;
  const hit = HBD.matchMuscle(data, passed);
  if (!hit) atlasUnresolved.push({ en: m.en, side: m.side, passed });
}
const atlasUnresolvedUnique = [...new Set(atlasUnresolved.map((u) => u.en))];
counts.atlasToHbd = {
  entries: atlasMuscles.length, viaOiKey: atlasViaOi, viaEn: atlasViaEn,
  unresolvedEntries: atlasUnresolved.length,
  unresolvedUnique: atlasUnresolvedUnique.length,
};
for (const en of atlasUnresolvedUnique)
  err('orphan-atlas-to-hbd', '"' + en + '" (both sides) resolves to no identity');

/* ---------- 5. HBD -> atlas exact return (hasPartExact policy) ---------- */
/* P1: shipped exactAtlasEntry also accepts the deterministic
   '<name> muscle' atlas form (core drops the suffix). Mirror it. */
const atlasReturn = (n) => { const w = n.trim().toLowerCase();
  return atlasEnExact.has(w) || atlasEnExact.has(w + ' muscle'); };
const coreExactInAtlas = coreNames.filter(atlasReturn);
const coreNoExactInAtlas = coreNames.filter((n) => !atlasReturn(n));
counts.hbdToAtlasExact = {
  coreNames: coreNames.length,
  exactReturnAvailable: coreExactInAtlas.length,
  exactReturnAbsent: coreNoExactInAtlas.length,
};
gap('hbd-to-atlas-exact',
  coreNoExactInAtlas.length + '/' + coreNames.length +
  ' core names have no exact or \'<name> muscle\' atlas en, so the «افتحها في الأطلس» ' +
  'button is hidden for them (exact-only policy, identity intact)');

/* ---------- 6. anatomical origin (OI) ---------- */
const oiEmptyOrigin = oiKeys.filter((k) => !OI[k].o || !String(OI[k].o).trim());
for (const k of oiEmptyOrigin) err('oi-empty-origin', k);
const noOiOrigin = idKeys.filter((k) =>
  !oiKeyFor(k) && !identity[k].core.some((c) => oiKeyFor(c)));
const noOiByRel = {};
for (const k of noOiOrigin)
  noOiByRel[identity[k].rel] = (noOiByRel[identity[k].rel] || 0) + 1;
const noOiInAtlasMuscles = noOiOrigin.filter((k) => atlasMuscleSides.has(k));
counts.origin = {
  oiKeys: oiKeys.length, oiEmptyOrigin: oiEmptyOrigin.length,
  identityWithOiOrigin: idKeys.length - noOiOrigin.length,
  identityNoOiOrigin: noOiOrigin.length, noOiByRel,
  noOiButAtlasMuscleName: noOiInAtlasMuscles,
};
gap('no-anatomical-origin',
  noOiOrigin.length + '/' + idKeys.length +
  ' identities resolve to no OI origin via the shipped oiFor rule ' +
  '(OI file policy: confident entries only; list in full output)');

/* ---------- 7. bilateral: right/left for every capable muscle ---------- */
let capable = 0, bilateralPass = 0, sideCarriageAll = 0;
const bilateralFail = [], notCapable = [];
for (const k of idKeys) {
  const v = identity[k];
  const coreCapable = v.core.some((c) => namedSide.get(c) === 'both');
  const atlasCapable = atlasMuscleSides.has(k) &&
    atlasMuscleSides.get(k).has('right') && atlasMuscleSides.get(k).has('left');
  const evidenceCapable = coreCapable || atlasCapable;
  if (!evidenceCapable) notCapable.push(k);
  else capable++;
  const r = HBD.matchMuscle(data, k + ' (right)');
  const l = HBD.matchMuscle(data, k + ' (left)');
  const okSide = r && l && r.side === 'right' && l.side === 'left';
  const okId = r && l && r.id === v.id && l.id === v.id;
  const okParts = (!r.parts || r.parts.every((p) => p.side === 'right')) &&
    (!l.parts || l.parts.every((p) => p.side === 'left'));
  if (okSide && okId && okParts) {
    sideCarriageAll++;
    if (evidenceCapable) bilateralPass++;
  } else bilateralFail.push(k);
}
counts.bilateral = {
  sideCarriageAll491: sideCarriageAll,
  capable, pass: bilateralPass, fail: bilateralFail.length,
  notCapable: notCapable.length, notCapableList: notCapable,
};
for (const k of bilateralFail) err('bilateral', k + ' side/id not carried both sides');
// atlas muscle names missing one side
const atlasOneSide = [...atlasMuscleSides.entries()]
  .filter(([, s]) => !(s.has('right') && s.has('left')) && (s.has('right') || s.has('left')))
  .map(([k, s]) => k + ' [' + [...s].join(',') + ']');
const atlasNoSide = [...atlasMuscleSides.entries()]
  .filter(([, s]) => !s.has('right') && !s.has('left')).map(([k]) => k);
counts.atlasSides = {
  bothSides: atlasMuscleSides.size - atlasOneSide.length - atlasNoSide.length,
  oneSideOnly: atlasOneSide, noSide: atlasNoSide.length,
};
for (const s of atlasOneSide) gap('atlas-one-side', s);

/* ---------- 8. repeated transition atlas <-> HBD, 20 muscles ----------
   Stage .51 cases. Each cycle: atlas name(+side) -> matchMuscle ->
   canonical id + core name(s) -> exact atlas lookup of the core
   name -> back through the app path. Id and side must never drift
   or swap across 3 cycles. */
const CASES = [
  'Biceps brachii', 'Latissimus dorsi', 'Serratus anterior', 'Supraspinatus',
  'Infraspinatus', 'Subscapularis', 'Brachialis', 'Brachioradialis',
  'Sternocleidomastoid', 'Levator scapulae', 'Rhomboid major', 'Coracobrachialis',
  'Deltoid', 'Trapezius', 'Pectoralis major', 'Triceps brachii',
  'Biceps brachii (right)', 'Biceps brachii (left)',
  'Deltoid (right)', 'Latissimus dorsi (left)',
];
const transitions = [];
let transitionPass = 0;
const seenCaseIds = new Map();
for (const name of CASES) {
  const side = HBD.sideOf(name);
  let current = name, firstId = null, stable = true, atlasReturn = null;
  for (let cycle = 0; cycle < 3; cycle++) {
    const hit = HBD.matchMuscle(data, current);
    if (!hit) { stable = false; break; }
    if (firstId === null) firstId = hit.id;
    if (hit.id !== firstId) stable = false;
    if ((hit.side || null) !== side) stable = false;
    const coreName = hit.parts ? hit.parts[0].name : hit.name;
    atlasReturn = atlasEnExact.has(coreName.trim().toLowerCase());
    // back to atlas, then re-enter HBD by the atlas-side name
    current = norm(name) + (side ? ' (' + side + ')' : '');
  }
  const key = firstId + '|' + (side || '');
  const swap = seenCaseIds.has(key) && seenCaseIds.get(key) !== norm(name);
  if (swap) stable = false;
  seenCaseIds.set(key, norm(name));
  if (stable) transitionPass++;
  else err('transition', name + ' id/side drift or swap over 3 cycles');
  transitions.push({ name, id: firstId, side, cycles: 3, stable, atlasExactReturn: atlasReturn });
}
counts.transitions = { cases: CASES.length, cyclesEach: 3, pass: transitionPass, detail: transitions };

/* ---------- 9. persistence: save / reload / restore ---------- */
const persist = {};
// 9a. openForMuscle saves state + snapshots atlas; close restores it.
let chooseCalls = [], gotoCalls = [];
env.window.__anatomy = {
  sel: 7, cam: { x: 1, y: 2 },
  choose: (i, f) => chooseCalls.push([i, f]),
  goto: (c) => gotoCalls.push(c),
  hasPartExact: () => false, openPartByName: () => false,
};
storage.clear();
HBD.openForMuscle('Biceps brachii (right)');
await new Promise((r) => setTimeout(r, 30)); // chooser fetch resolves
const savedRaw = storage.get('apex-hbd-state');
persist.savedOnOpen = savedRaw ? JSON.parse(savedRaw) : null;
/* P0 cycle 6 contract: state is {entityId, side, name}, not {muscle} */
if (!persist.savedOnOpen || persist.savedOnOpen.name !== 'Biceps brachii (right)' || persist.savedOnOpen.side !== 'right')
  err('persistence', 'openForMuscle did not save muscle state');
// simulate the user changing atlas selection while HBD is open, then close
env.window.__anatomy.sel = 99;
const panel = env.document.body.querySelector('#apex-hbd-panel') ||
  env.document.body.children.find((c) => c.id === 'apex-hbd-panel');
let closeBtn = null;
const findClose = (n) => {
  for (const c of n.children || []) {
    if (c.tag === 'button' && c.textContent === 'إغلاق') closeBtn = c;
    findClose(c);
  }
};
if (panel) findClose(panel);
persist.panelFound = !!panel; persist.closeFound = !!closeBtn;
if (closeBtn) closeBtn.click();
persist.restoreChooseCalls = chooseCalls;
persist.restoreGotoCalls = gotoCalls;
if (!(chooseCalls.length === 1 && chooseCalls[0][0] === 7))
  err('persistence', 'close did not restore atlas selection 7: ' + JSON.stringify(chooseCalls));
if (!(gotoCalls.length === 1 && gotoCalls[0].x === 1))
  err('persistence', 'close did not restore atlas camera');
// 9b. reload: fresh VM, same sessionStorage backing -> loadState
const env2 = loadHbd(storage);
persist.afterReload = env2.window.APEX_HBD.loadState();
if (!persist.afterReload || persist.afterReload.name !== 'Biceps brachii (right)' || persist.afterReload.side !== 'right')
  err('persistence', 'loadState after reload lost the saved state');
// 9c. does anything call loadState on startup / after reload?
const appFiles = readdirSync(root)
  .filter((f) => /^apex-.*\.js$/.test(f) && f !== 'apex-hbd-motion.js')
  .concat(['index.html']);
const externalRestorers = [];
for (const f of appFiles) {
  const src = read(f);
  if (/apex-hbd-state/.test(src) || /APEX_HBD[^;]{0,40}loadState|HBD\.loadState/.test(src))
    externalRestorers.push(f);
}
const internalLoadCalls = (hbdSrc.match(/loadState\s*\(/g) || []).length;
persist.externalRestorers = externalRestorers;
persist.loadStateParenOccurrencesInHbdMotion = internalLoadCalls; // 1 = the definition; export has no parens
const internalRestorer = /restoreSaved\s*\(\s*\)/.test(hbdSrc) && /function restoreSaved/.test(hbdSrc);
if (!externalRestorers.length && !internalRestorer)
  err('persistence-restore-on-reload',
    'state is saved to sessionStorage and loadState() works, but no ' +
    'app code calls it on startup/reload (0 external restorers; ' +
    'apex-hbd-motion.js defines + exports it with zero call sites), so the saved ' +
    'muscle/movement is never restored after a reload');
counts.persistence = persist;

/* ---------- report ---------- */
const summary = {
  build: counts.build, counts,
  errors, gaps,
  lists: { atlasUnresolvedUnique, coreNoExactInAtlas, noOiOrigin, notCapable },
};
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  const p = (s) => console.log(s);
  p('APEX identity audit stage .58 — build ' + counts.build);
  p('identities ' + counts.identity + ' ' + JSON.stringify(counts.identityByRel) +
    ' | core ' + counts.coreWithMovements + ' with movements + ' +
    counts.coreNoMovement + ' no-movement | aliases ' + counts.aliases +
    ' | movements ' + counts.movements);
  p('atlas ' + counts.atlasStructures + ' structures, ' +
    counts.atlasMuscleEntries + ' muscle entries / ' +
    counts.atlasMuscleUniqueNames + ' unique names | OI keys ' + counts.oiKeys);
  p('duplicates ' + JSON.stringify(counts.duplicates));
  p('orphans/provenance ' + JSON.stringify(counts.orphans));
  p('atlas->HBD ' + JSON.stringify(counts.atlasToHbd));
  p('HBD->atlas exact ' + JSON.stringify(counts.hbdToAtlasExact));
  p('origin ' + JSON.stringify(counts.origin));
  p('bilateral capable ' + counts.bilateral.capable + ' pass ' +
    counts.bilateral.pass + ' fail ' + counts.bilateral.fail +
    ' not-capable ' + counts.bilateral.notCapable +
    ' ' + JSON.stringify(counts.bilateral.notCapableList));
  p('atlas sides ' + JSON.stringify(counts.atlasSides));
  p('transitions ' + counts.transitions.pass + '/' + counts.transitions.cases +
    ' stable over 3 cycles each');
  for (const t of transitions)
    p('  ' + t.name + ' -> ' + t.id + ' side=' + t.side +
      ' stable=' + t.stable + ' atlasExactReturn=' + t.atlasExactReturn);
  p('persistence ' + JSON.stringify(persist));
  p('ERRORS ' + errors.length);
  for (const e of errors) p('  [' + e.section + '] ' + e.detail);
  p('GAPS (documented policy absences) ' + gaps.length);
  for (const g of gaps) p('  [' + g.section + '] ' + g.detail);
  p('LIST atlas-unresolved-unique: ' + atlasUnresolvedUnique.join(' | '));
  p('LIST no-oi-origin (' + noOiOrigin.length + '): ' + noOiOrigin.join(', '));
  p('LIST core-no-exact-atlas-return (' + coreNoExactInAtlas.length + '): ' +
    coreNoExactInAtlas.join(', '));
}
process.exit(errors.length ? 1 : 0);
