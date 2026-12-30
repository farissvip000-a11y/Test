/* .42 regression: wide layout has no .pick-move (nav.moves always open).
   driveCoreMovement must play every movement there; card buttons must
   enable on nav alone; SW install failure must keep downloaded core. */
import fs from 'node:fs';
import assert from 'node:assert';
const S = (await import('../apex-identity-search.js')).default || globalThis.ApexIdentitySearch;
const api = S && S.driveCoreMovement ? S : (await import('node:module')).createRequire(import.meta.url)('../apex-identity-search.js');
const data = JSON.parse(fs.readFileSync(new URL('../anatomy/hbd/muscle-movements.json', import.meta.url), 'utf8'));
assert.equal(data.movements.length, 59);

function fakeDoc() {
  let current = data.movements[0].name;
  const btns = data.movements.map(mv => ({
    textContent: mv.name,
    getAttribute: (k) => (k === 'aria-current' && current === mv.name ? 'true' : null),
    click() { current = mv.name; },
    scrollIntoView() {}
  }));
  const play = { getAttribute: () => 'Pause', click() {} };
  return {
    querySelector(sel) {
      if (sel === '.pick-move' || sel === '.pick-move h1') return null; /* wide layout */
      if (sel === 'button.play') return play;
      if (sel === 'nav.moves button.move[aria-current]') return btns.find(b => b.textContent === current) || null;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === 'nav.moves button.move') return btns;
      return [];
    }
  };
}
const waitFor = (fn, ms) => new Promise(res => { const t0 = Date.now(); (function tick() { let v = null; try { v = fn(); } catch (e) {} if (v) return res(v); if (Date.now() - t0 > ms) return res(null); setTimeout(tick, 5); })(); });
const doc = fakeDoc();
let ok = 0;
for (const mv of data.movements) {
  const r = await api.driveCoreMovement(doc, mv, { waitFor });
  assert.equal(r.ok, true, mv.id + ' stage=' + r.stage);
  assert.equal(api.currentMovementName(doc), mv.name, mv.id);
  ok++;
}
assert.equal(ok, 59);
const hbd = fs.readFileSync(new URL('../apex-hbd-motion.js', import.meta.url), 'utf8');
assert.ok(hbd.includes("ready = !!(d && d.querySelector('nav.moves button.move'))"), 'card gate nav-only');
assert.ok(!hbd.includes('ready = !!(pickEl &&'), 'old pick gate gone');
const sw = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
assert.ok(!sw.includes('[CACHES.shell, CACHES.critical].map'), 'critical rollback gone');
assert.ok(sw.includes('await caches.delete(CACHES.shell)'), 'shell rollback kept');
console.log('movement-wide-offline-v10 PASS 59/59 wide-layout + card gate + resumable core download');
