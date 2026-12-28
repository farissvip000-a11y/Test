// Perf regression gate (v5.419): player add-ons must not self-trigger.
// Measured before fix (isolated Chromium, fake video player, 4s idle,
// 4x CPU throttle): 298 DOM mutations, 372 rAF, 18 long tasks/1224ms.
// After: 0 mutations, 11 rAF, 1 long task/75ms, all buttons mounted.
// Root causes locked out here: body-subtree MutationObserver sync loops
// (v5.252 freeze lesson), unconditional textContent writes retriggering
// observers, JSON.parse of stores per tick, canvas redraw per idle tick.
import assert from 'node:assert';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

for (const f of ['apex-ink.js', 'apex-video-link.js', 'apex-note-summon.js', 'apex-pick-video.js']) {
  const s = read(f);
  assert.doesNotMatch(s, /new MutationObserver\(loop\)\.observe\(document\.body/,
    f + ': body-subtree MutationObserver sync loop is back');
  assert.match(s, /document\.hidden/, f + ': sync loop must skip while hidden');
  assert.match(s, /visibilitychange/, f + ': must resync on return to tab');
}
const vl = read('apex-video-link.js');
assert.match(vl, /lb\.textContent !== lt/, 'video-link paintButtons writes only on change');
assert.match(vl, /loadCached/, 'video-link must not JSON.parse stores per tick');
const ink = read('apex-ink.js');
assert.match(ink, /sig === lastSig/, 'ink idle tick must do zero canvas work');
assert.match(ink, /mode === 'off' && !paper && !strokes\.length/,
  'ink canvas must not overlay the player when tools off and nothing drawn');
assert.match(ink, /APEX_LITE \? 1\.5 : 2/, 'ink canvas DPR capped on lite phones');
const pv = read('apex-pick-video.js');
assert.match(pv, /sb\.textContent !== st/, 'pick-video paintButtons writes only on change');
const dec = read('apex-decisive.js');
assert.match(dec, /!timer\.isConnected\) \{ clearInterval\(iv\)/,
  'presenter timer must self-clear after leaving (no per-visit leak)');
assert.match(dec, /revokeObjectURL\(url\)/, 'occlusion blob URL freed after downscale');
const idx = read('index.html');
assert.doesNotMatch(idx, /aria-label="Navigation"/, 'nav aria-label must be Arabic');
const core = read('apex-core.js');
assert.doesNotMatch(core, /requestIdleCallback[^\n]*loadQuality/,
  'apex-quality must not idle-download (Fariss: download on press only)');
console.log('perf-sync-loops-v5419 PASS');
