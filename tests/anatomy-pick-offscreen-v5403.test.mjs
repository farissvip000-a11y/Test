// v5.403 Fariss: «تضليم الشاشة ثانيتين عند ضغط المجسم التشريحي»
// Root cause: tap ID pass drew black into the visible canvas + sync
// readPixels from the antialiased preserveDrawingBuffer framebuffer.
// Fix: offscreen FBO + finger-rect scissor; visible canvas untouched.
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
t('pick FBO created lazily with colour texture + depth renderbuffer',
  /pickFbo = gl\.createFramebuffer\(\)/.test(vt) &&
  /framebufferTexture2D\(gl\.FRAMEBUFFER, gl\.COLOR_ATTACHMENT0/.test(vt) &&
  /renderbufferStorage\(gl\.RENDERBUFFER, gl\.DEPTH_COMPONENT16/.test(vt) &&
  /checkFramebufferStatus\(gl\.FRAMEBUFFER\) === gl\.FRAMEBUFFER_COMPLETE/.test(vt));
t('id pass binds pick FBO, normal pass binds default framebuffer',
  /offscreen = ensurePickTarget\(\); gl\.bindFramebuffer\(gl\.FRAMEBUFFER, offscreen \? pickFbo : null\)/.test(vt) &&
  /else gl\.bindFramebuffer\(gl\.FRAMEBUFFER, null\);/.test(vt));
t('id pass scissored to the finger pick rect only',
  /pickRect = \[x0, y0, w, hgt\]/.test(vt) &&
  /gl\.enable\(gl\.SCISSOR_TEST\); gl\.scissor\(pickRect\[0\], pickRect\[1\], pickRect\[2\], pickRect\[3\]\)/.test(vt));
t('readPixels happens while FBO bound, endPick always runs (finally)',
  /try \{ offscreen = frame\(true, ghost\);\s*\n\s*gl\.readPixels\(x0, y0, w, hgt/.test(vt) &&
  /finally \{ endPick\(\); \}/.test(vt) &&
  /const endPick = \(\) => \{ pickRect = null;.*gl\.disable\(gl\.SCISSOR_TEST\); gl\.bindFramebuffer\(gl\.FRAMEBUFFER, null\)/.test(vt));
t('no forced full redraw after offscreen pick; fallback still repaints',
  /if \(!offscreen\) dirty = true;/.test(vt) &&
  !/gl\.readPixels\(x0, y0, w, hgt, gl\.RGBA, gl\.UNSIGNED_BYTE, px\); dirty = true;/.test(vt));
t('pick coords use current backing-store size',
  // v5.410: pickAt delegates to pickHit (exact hit pixel for surface anchor)
  /function pickHit\(cx, cy, radiusCss = 14\) \{ resize\(\);/.test(vt));
t('solid-first / ghost-fallback pick order preserved (v5.384)',
  /const solid = scan\(false\)/.test(vt) && /return solid \|\| scan\(true\)/.test(vt));
t('pick FBO resources freed on dispose',
  /if \(pickFbo\) gl\.deleteFramebuffer\(pickFbo\); if \(pickTex\) gl\.deleteTexture\(pickTex\); if \(pickDepth\) gl\.deleteRenderbuffer\(pickDepth\)/.test(vt));
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
