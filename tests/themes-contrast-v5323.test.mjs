import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const d = require('../apex-chat-design.js');
const src = readFileSync(new URL('../apex-chat-design.js', import.meta.url), 'utf8');
const muse = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
const ids = Object.keys(d.themes);
assert.equal(ids.length, 28, '28 themes');
let worst = 99, worstId = '';
for (const id of ids) {
  const th = d.themes[id], v = d.themeVars(th);
  const pairs = [
    ['ink on them (reply bubble/header/composer/buttons)', v['--axd-ink'], th.them],
    ['me-ink on me (own bubble/send/avatar)', v['--axd-me-ink'], th.me],
    ['bg-ink on bg (scene text)', v['--axd-bg-ink'], th.bg],
    ['danger on them', v['--axd-danger'], th.them],
  ];
  for (const [label, fg, bg] of pairs) {
    const r = d.contrast(fg, bg);
    if (r < worst) { worst = r; worstId = id + ' ' + label; }
    assert.ok(r >= 4.5, `${id} ${label}: ${fg} on ${bg} = ${r.toFixed(2)} < 4.5`);
  }
}
console.log(`all 28 themes x 4 text pairs >= 4.5 (worst ${worst.toFixed(2)}: ${worstId})`);
assert.ok(src.includes('.axd-picker{position:fixed;inset:0;width:100vw;height:100dvh;z-index:10003'),
  'theme picker is a full-screen layer, no partial overlap with chat');
assert.ok(src.includes("aria-modal") && src.includes('✕ إغلاق') && src.includes("e.key==='Escape'"),
  'picker has clear close + Esc');
assert.ok(!src.includes('backdrop-filter:blur(14px);background:color-mix'),
  'header no longer translucent over scene');
assert.ok(muse.includes('sheet.appendChild(wrap)') && muse.includes('sheet.appendChild(v)'),
  'menus/viewer render inside themed sheet so contrast vars apply');
console.log('PASS themes-contrast-v5323');
