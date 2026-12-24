// v5.353: Fariss «في غليتش عند الدردشة مع زولاي الرسائل بتتحرك فوق وتحت براها»
// Root cause: polling rebuilt the whole message DOM every 1.5-4s even when
// nothing changed (scrollHeight collapse -> clamp up -> restore down), plus
// rAF+60ms forced scroll restore fighting the user, fitViewport on every
// poll, and images re-decoding from 0 height.
import { readFileSync } from 'node:fs';
const muse = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
t('render signature guard exists', muse.includes('function renderSignature(vis)'));
t('unchanged poll skips DOM rebuild', muse.includes('sig === lastRenderSig && body.childNodes.length'));
t('signature excludes raw b64 (length only)', muse.includes('m.attachment_b64 ? m.attachment_b64.length : 0'));
t('atomic fragment swap, no empty intermediate', muse.includes('body.replaceChildren(frag)') && !muse.includes("var frag") === false);
t('no rAF/60ms forced scroll restore', !muse.includes('Math.abs(body.scrollTop - restoreTop) > 2'));
t('one synchronous restore to prevTop', muse.includes('body.scrollTop = prevTop'));
t('stick-to-bottom kept on rebuild at bottom', muse.includes('stickBottom && nearBottom) { body.scrollTop = body.scrollHeight'));
t('returning from sub-view forces rebuild', muse.includes('function renderChat() { pinnedView = false; lastRenderSig = null;'));
t('fitViewport deduped', muse.includes('fitViewport._h === h && fitViewport._top === top'));
t('no fitViewport per poll', !muse.includes('pollFailures = 0; fitViewport()'));
t('overflow-anchor none on chat body', muse.includes('overflow-anchor:none;overscroll-behavior:contain'));
t('image aspect ratio reserved', muse.includes('mediaDims[dimKey]') && muse.includes('img.style.aspectRatio'));
t('video aspect reserved', muse.includes('.amr-media video{display:block;width:100%;max-width:340px;aspect-ratio:16/9'));
t('avatar/status writes deduped', muse.includes('elm.dataset.amrAva === avKey') && muse.includes('status.textContent !== stText'));
t('index loads apex-muse v5.353', idx.includes('apex-muse.js?v=5.353'));
t('SW 5.353', sw.includes("SW_VERSION = '5.353'"));
console.log(`chat-scroll-glitch-v5353 ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
