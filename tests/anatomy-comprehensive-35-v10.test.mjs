/* .35 comprehensive gate — Fariss «اعمل فحص شامل»: autoplay medial
   rotation, hand-through-thorax penetration, update delivery.
   Fake core shaped like real HBD; lost-click races reproduced. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert';
const require = createRequire(import.meta.url);
const root = new URL('..', import.meta.url).pathname;
const S = require(join(root, 'apex-identity-search.js'));
const data = JSON.parse(readFileSync(join(root, 'anatomy/hbd/muscle-movements.json'), 'utf8'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* all 59 movements: unique ids/names, scientific names, driven muscles exist */
ok(data.movements.length === 59, '59 movements');
ok(new Set(data.movements.map(m => m.id)).size === 59, 'unique movement ids');
ok(new Set(data.movements.map(m => m.name)).size === 59, 'unique core names');
ok(data.movements.every(m => m.sci && m.arSci), 'every movement scientific EN+AR');
for (const [muscle, refs] of Object.entries(data.muscles))
  for (const r of refs)
    ok(data.movements.some(m => m.id === r.id), muscle + ' drives real movement ' + r.id);

/* medial rotation contract from Lower pectoralis major card */
const v = S.validateMovementSelection(data,
  { entityId: 'muscle:lower-pectoralis-major', side: 'right', movementId: 'turn-in' });
ok(v.ok && v.movement.name === 'Turn the arm inward', 'turn-in contract validates');
ok(v.movement.sci === 'Shoulder medial rotation', 'scientific name');

/* penetration limit in the shipped core bundle */
const bundle = readFileSync(join(root, 'anatomy/hbd/assets/index-CYUJCzh7.js'), 'utf8');
const turnIn = bundle.match(/id:`turn-in`[\s\S]{0,400}?to:\{([^}]*)\}/);
ok(turnIn, 'turn-in definition present');
const twist = Number(turnIn[1].match(/"shoulder\.twist":(-?[\d.]+)/)[1]);
ok(twist <= 45, 'medial rotation limit <=45deg, hand stops at belly, got ' + twist);
ok(/clavicle\.forward/.test(turnIn[1]), 'protraction coordination present');

/* autoplay with lost clicks: Move lost twice, pick lost once,
   movement click lost once — must still play exactly turn-in */
function flakyCore() {
  const clicks = [];
  let current = 'Raise the arm to the side', playing = true, listOpen = false;
  let moveMode = false, moveClicks = 0, pickClicks = 0, targetClicks = 0;
  const playBtn = { getAttribute: () => (playing ? 'Pause' : 'Play'),
    click: () => { clicks.push('play'); playing = !playing; } };
  const pickBtn = { textContent: current,
    click: () => { pickClicks++; clicks.push('pick'); if (pickClicks > 1) listOpen = true; } };
  const h1 = { get textContent() { return current; } };
  const modeBtns = ['Explore', 'Move', 'Blood', 'Signals'].map(name => ({
    textContent: name,
    click: () => { clicks.push('mode:' + name); if (name === 'Move' && ++moveClicks > 2) moveMode = true; },
  }));
  const moveBtns = data.movements.map(m => ({
    textContent: m.name,
    getAttribute: a => (a === 'aria-current' && m.name === current ? 'true' : null),
    scrollIntoView() {},
    click: () => { clicks.push('move:' + m.name);
      if (m.name === 'Turn the arm inward' && ++targetClicks === 1) return; /* lost */
      current = m.name; playing = true; listOpen = false; },
  }));
  const choiceBtns = ['Left', 'Right'].map(name => ({
    textContent: name, click: () => clicks.push('side:' + name) }));
  const doc = {
    querySelector(sel) {
      if (sel === '.pick-move') return moveMode ? pickBtn : null;
      if (sel === '.pick-move h1') return moveMode ? h1 : null;
      if (sel === 'button.play') return playBtn;
      if (sel === 'nav.moves button.move[aria-current]')
        return listOpen ? moveBtns.find(b => b.textContent === current) || null : null;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === 'button.mode') return modeBtns;
      if (sel === 'nav.moves button.move') return listOpen ? moveBtns : [];
      if (sel === 'button.choice-item') return choiceBtns;
      return [];
    },
  };
  return { doc, clicks, state: () => ({ current, playing }) };
}
/* waitFor that polls like the real one (60ms) */
const waitPoll = (fn, timeoutMs) => new Promise(res => {
  const t0 = Date.now();
  (function tick() { const v = fn(); if (v) return res(v);
    if (Date.now() - t0 > timeoutMs) return res(null); setTimeout(tick, 20); })();
});
{
  const core = flakyCore();
  const res = await S.driveCoreMovement(core.doc, v.movement,
    { side: 'right', waitFor: waitPoll });
  ok(res.ok && res.verified, 'medial rotation auto-plays despite lost clicks: ' + JSON.stringify(res));
  ok(core.state().current === 'Turn the arm inward' && core.state().playing,
    'exactly turn-in playing');
  ok(core.clicks.filter(c => c.startsWith('move:')).every(c => c === 'move:Turn the arm inward'),
    'no substitute movement clicked: ' + core.clicks.join(','));
  ok(core.clicks.includes('side:Right'), 'side applied');
}

/* update delivery guards */
const gen = readFileSync(join(root, 'scripts/gen-precache.mjs'), 'utf8');
for (const f of ['apex-anatomy-complete.js', 'apex-anatomy-peel.js',
                 'anatomy/hbd/move.html', 'anatomy/hbd/assets/index-CYUJCzh7.js'])
  ok(gen.indexOf(f) < gen.indexOf('const OPTIONAL'), f + ' is critical, one-update guaranteed');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
ok(sw.includes('json|js|html|css'), 'SW hash-checks untagged anatomy js/html/css');
ok(sw.includes('installError'), 'SW status carries install error');
const idx = readFileSync(join(root, 'index.html'), 'utf8');
ok(idx.includes('never swallow the reload'), 'reload guard schedules instead of dropping');
const core = readFileSync(join(root, 'apex-core.js'), 'utf8');
ok(core.includes('__apexBuildActual') && core.includes('apex-install-error'),
  'actual build exposed + install failure visible');
const hbd = readFileSync(join(root, 'apex-hbd-motion.js'), 'utf8');
ok(!hbd.includes("clickLeaf(doc(), 'Move')"), 'single lost Move click deleted');

// Buttons audit fixes: dead close/expand/drag, buried tools handle.
{
  const studio = readFileSync(join(root, 'apex-anatomy-studio.js'), 'utf8');
  ok(studio.includes('.apex238-panel.has:not([hidden])'), 'panel close ✕ actually hides');
  ok(studio.includes('.apex238-panelfull .apex238-panel{max-height:min(62dvh,560px)!important}'), 'expand wins over caps');
  ok(studio.includes("setProperty('max-height',nh+'px','important')"), 'drag wins over caps');
  ok(studio.includes("ev.key!=='ArrowUp'"), 'handle arrow keys work');
  ok(studio.includes("classList.contains('an-sheet-handle')) return"), 'tools handle never filed');
  ok(studio.includes('heldByDrawer'), 'panel hidden resets after drawer');
}
console.log('comprehensive-35 PASS', n + '/' + n);
