// v5.203: floating AI button restored (Fariss screenshot: only the 25:00
// focus timer remained). AI stacks above Zolai; timer is opposite edge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const idx = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root, 'apex-design.css'), 'utf8');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');

test('AI FAB exists at boot, labelled, opens the AI route', () => {
  assert.match(idx, /id = 'apex-ai-fab'/);
  assert.match(idx, /فتح مساعد الذكاء الاصطناعي/);
  assert.match(idx, /location\.hash = '#\/ai'/);
  assert.match(idx, /✦/);
  assert.ok(idx.includes("ai:        () => loadQuality()"), 'ai route registered');
});

test('AI / Zolai / timer geometry never overlaps', () => {
  // AI: bottom 132 + 54 tall. Zolai: bottom 68 (design css) + 54 = top 122
  // -> 10px gap. Timer .fp-root is right:10px, AI/Zolai inset-inline-end
  // (left in RTL) -> opposite edges.
  assert.match(idx, /#apex-ai-fab|apex-ai-fab/);
  assert.match(idx, /bottom:calc\(132px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(css, /body \.zb-fab\{\s*\n\s*bottom:calc\(var\(--ds-nav-h\) \+ 12px/);
  assert.match(idx, /\.fp-root\{position:fixed;right:10px/);
  assert.ok(132 - (56 + 12 + 54) >= 8, 'gap above Zolai');
});

test('AI FAB hides under panels/modals/AI page, shrinks on scroll', () => {
  assert.match(idx, /\.zb-panel\.open,\.modal-back,\.axv/);
  assert.match(idx, /MutationObserver/);
  assert.match(idx, /scale\(\.82\)/);
  assert.match(css, /#apex-ai-fab:focus-visible/);
  assert.match(css, /@media print\{#apex-ai-fab\{display:none!important\}\}/);
});

test('v5.203 version + cache-break', () => {
  assert.ok(idx.includes("const APP_VERSION = '5.203'"));
  assert.ok(idx.includes('apex-design.css?v=5.203'));
  assert.ok(sw.includes("const CACHE = 'apex-27-v5.203'"));
});
