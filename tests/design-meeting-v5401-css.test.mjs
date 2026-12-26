// v5.401 design-meeting colour layer in apex-v5400.css (CSS only, no JS):
// navy #172B3A, ivory #F7F6F2, muted gold #B69A68, medical green #718C7A,
// dark #111C26/#1B2A36; flat primary buttons (no purple/cyan candy fills,
// nothing garish); wide horizontal file cards, name max 2 lines;
// meeting font stack + spacing scale.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('../', import.meta.url).pathname;
const css = readFileSync(root + 'apex-v5400.css', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

const MARK = 'v5.401 design-meeting colour layer';
ok(css.includes(MARK), 'meeting layer present');
const layer = css.slice(css.indexOf(MARK));
ok(css.indexOf(MARK) > css.indexOf('--navy:#16233B'),
  'layer after v5.400 tokens (wins by cascade)');
ok((css.match(/\{/g) || []).length === (css.match(/\}/g) || []).length,
  'balanced braces');

// exact meeting palette as tokens
for (const [tok, hex] of [['--dm-navy', '#172B3A'], ['--dm-ivory', '#F7F6F2'],
  ['--dm-gold', '#B69A68'], ['--dm-green', '#718C7A'],
  ['--dm-dark', '#111C26'], ['--dm-dark2', '#1B2A36']])
  ok(layer.includes(`${tok}:${hex}`), `token ${tok}=${hex}`);
// palette actually wired into the app tokens, light + dark
for (const decl of ['--bg:#F7F6F2', '--text:#172B3A', '--accent:#172B3A',
  '--nav-bg:#172B3A', '--ds-primary:#172B3A', '--ds-bg:#F7F6F2',
  '--v33-brand2:#718C7A', '--v33-amber:#B69A68'])
  ok(layer.includes(decl), 'light wired: ' + decl);
const dark = layer.slice(layer.indexOf(':root[data-theme="dark"]'));
for (const decl of ['--bg:#111C26', '--surface:#1B2A36', '--ds-bg:#111C26',
  '--ds-surface:#1B2A36', '--text:#F7F6F2', '--accent:#B69A68',
  '--on-accent:#111C26'])
  ok(dark.includes(decl), 'dark wired: ' + decl);

// primary buttons: flat solid, no gradient anywhere in the file,
// no purple/cyan/garish fills surviving in the layer
ok(!/(linear|radial|conic)-gradient/.test(css), 'no gradients at all');
ok(/\.btn:not\(\.secondary\)[^{]*\{[^}]*background:var\(--accent\)!important;[^}]*background-image:none!important/.test(layer),
  'primary button flat solid accent');
ok(layer.includes('.btn-primary') && layer.includes('.agc-btn.primary'),
  'btn-primary + generate primary covered');
for (const banned of ['#4C3A75', '#8A3A5B', '#5EB2A0', '#7FB0DC', '#0E7C66',
  '#24507E', '#F0C75E', '#7C3AED', '#06B6D4', '#EC4899'])
  ok(!layer.includes(banned), 'garish/purple/cyan absent: ' + banned);
// gold marks active, green is progress, covers muted palette family
ok(layer.includes('#bottomnav button.active::before{background:#B69A68}'),
  'bottom bar active = gold');
ok(layer.includes('.progress>i,.bar>i{background:var(--dm-green)!important}'),
  'progress = medical green');
for (const kind of ['pdf', 'pptx', 'docx', 'video', 'audio', 'image'])
  ok(layer.includes(`.doc-card[data-kind="${kind}"] .cover`), 'cover: ' + kind);
ok(layer.includes('[data-kind="docx"] .cover{background:#172B3A}'), 'docx cover navy');
ok(layer.includes('[data-kind="audio"] .cover{background:#718C7A}'), 'audio cover green');

// file cards: wide horizontal rows, name max 2 lines, never letter-broken
ok(/grid-template-columns:minmax\(0,1fr\)!important/.test(layer),
  'phone one wide column');
ok(layer.includes('.doc-card{display:flex!important;flex-direction:row!important;width:100%'),
  'horizontal wide card');
ok(layer.includes('flex:0 0 76px'), 'cover side thumb');
ok(layer.includes('-webkit-line-clamp:2') && layer.includes('line-clamp:2'),
  'name clamp 2 lines');
ok(layer.includes('word-break:normal!important'), 'no letter breaking');
ok(!/\.doc-card[^{]*\{[^}]*overflow-wrap:anywhere/.test(layer),
  'no anywhere on doc-card');

// meeting fonts + spacing
ok(layer.includes('"IBM Plex Sans Arabic"'), 'Arabic font stack');
ok(layer.includes('body{font-family:var(--font);line-height:1.65;letter-spacing:0}'),
  'body type rhythm, no tracking on Arabic');
for (const s of ['--dm-space-1:4px', '--dm-space-2:8px', '--dm-space-3:12px',
  '--dm-space-4:16px', '--dm-space-5:24px'])
  ok(layer.includes(s), 'spacing ' + s);
ok(layer.includes('.btn,.btn-primary{min-height:48px'), 'touch target 48px');

// contrast sanity (WCAG relative luminance)
const lum = (h) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
ok(ratio('#172B3A', '#F7F6F2') > 10, 'navy text on ivory >10:1');
ok(ratio('#F7F6F2', '#172B3A') > 10, 'ivory on navy button >10:1');
ok(ratio('#F7F6F2', '#111C26') > 10, 'ivory text on dark >10:1');
ok(ratio('#B69A68', '#111C26') > 4.5, 'gold accent on dark >4.5:1');
ok(ratio('#111C26', '#B69A68') > 4.5, 'dark text on gold button >4.5:1');
ok(ratio('#4F6B58', '#F7F6F2') > 4.5, 'green-ink text on ivory >4.5:1');

console.log('design-meeting-v5401-css', n + '/' + n, 'PASS');
