import assert from 'node:assert';
import fs from 'node:fs';
const core = fs.readFileSync(new URL('../apex-core.js', import.meta.url), 'utf8');
const lib = fs.readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
// pill throttled, short-lived
assert.match(core, /pill\.__shownAt \|\| 0\) < 30000/);
assert.match(core, /pill\.hidden = true; \}, 2500\)/);
// silent position/progress writes never show pill
assert.match(core, /silent: !!silent/);
assert.match(core, /if \(!silent && window\.__apexAutosave\)/);
assert.match(lib, /\{ lastTime: sec, progress: d\.progress \|\| 0 \}, \{ silent: true \}/);
assert.match(lib, /\{ lastPage: n, progress: d\.progress \|\| 0 \}, \{ silent: true \}/);
assert.match(lib, /db\.put\('lectures', lec, \{ validate: false, silent: true \}\)/);
// video position cadence 10s (was 2s), flush on pause/ended kept
assert.equal((lib.match(/now - lastSave > 10000/g) || []).length, 1);
assert.equal((lib.match(/n - lastSave > 10000/g) || []).length, 1);
assert.match(lib, /save\(true\)/);
// no per-frame loop without subtitles; seek paints on timeupdate
assert.match(lib, /if \(ccShown && cues\.length\) raf = requestAnimationFrame\(loop\)/);
assert.doesNotMatch(lib, /tickSubs\(\); paintSeek\(\); raf/);
// pill hidden in every player
assert.match(idx, /body:has\(\.pdf-viewer,\.ppt-viewer,\.vp-card,\.vp-stage,video,audio\) #apex-autosave-pill\{display:none!important\}/);
// no-op guards: unchanged progress / recent touch write nothing
assert.match(core, /d\.progress !== v/);
assert.match(core, /Date\.now\(\) - \(d\.lastOpened \|\| 0\) > 60000/);
console.log('perf-autosave-v5416: PASS');
