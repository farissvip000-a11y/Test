import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const lib = fs.readFileSync(root + 'apex-library.js', 'utf8');
const vl = fs.readFileSync(root + 'apex-video-link.js', 'utf8');
const pv = fs.readFileSync(root + 'apex-pick-video.js', 'utf8');
const ink = fs.readFileSync(root + 'apex-ink.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* Fariss 2027-01-01 «ابدأ»: MAX rebuild — video first, control on demand.
   Watch = one compact bar; study/tools sheets only when asked. */
// no permanent tool rows over the video
ok(lib.includes('.vp-tools-row{display:none}'), 'tools row hidden in watch mode');
ok(lib.includes('.vp-stage.vp-mode-study .vp-tools-row,.vp-stage.vp-mode-tools .vp-tools-row{display:flex}'), 'sheet only in study/tools mode');
ok(lib.includes(".vp-stage.vp-mode-study .vp-tools-row>#apex-ink-bar{display:none!important}"), 'ink hidden in study mode');
ok(lib.includes('.vp-stage.vp-mode-tools .vp-tools-row>.apex-vl-row2'), 'study rows hidden in tools mode');
// three modes, watch default
ok(lib.includes("let vpMode = 'watch'"), 'watch is default mode');
for (const m of ['vp-mode-study', 'vp-mode-tools', 'دراسة', 'أدوات']) ok(lib.includes(m), 'mode: ' + m);
ok(lib.includes("id: 'study'") && lib.includes("id: 'tools'"), 'mode buttons in main bar');
// main bar = play/±10/speed/mute/study/tools/fullscreen; secondary in more
for (const id of ['play', 'back10', 'fwd10', 'speed', 'mute', 'fullscreen'])
  ok(new RegExp("id: '" + id + "'[^}]*zone: 'row1'").test(lib), 'row1: ' + id);
ok(/id: 'fit'[^}]*zone: 'more'/.test(lib), 'fit moved to more');
ok(!/id: 'cc'/.test(lib) && !/id: 'aiSub'/.test(lib), 'cc/translate leave main bar');
ok(lib.includes("h('div', { class: 'vp-study-extra' }, ccBtn, aiSubBtn)"), 'cc+translate/transcribe in study sheet');
// auto-hide + tap plays/pauses (Fariss «بضغط وماف شئ بحصل»: show/hide-only
// tap read as a dead press, and the player opened with controls hidden)
ok(lib.includes("vpMode === 'watch' ? 2600 : 6000"), 'auto-hide during playback');
ok(lib.includes("tapTimer = setTimeout(() => { togglePlay(); showUI(); }, 260)"), 'single tap play/pause');
ok(lib.includes("class: 'vp-stage vp-show vp-paused'"), 'controls + paused state visible on open');
ok(lib.includes('.vp-stage.vp-paused .vp-big{opacity:1'), 'big play button visible while paused');
ok(lib.includes("gest.addEventListener('pointercancel', (e) => endPtr(e, true))"), 'pointercancel is not a tap');
ok(lib.includes("k === 'Escape'"), 'Escape closes pops/more menu');
ok(lib.includes("if (e.pointerType === 'mouse') showUI()"), 'touch drag does not summon controls');
ok(lib.includes('.vp-stage:not(.vp-show) .vp-controls{pointer-events:none}'), 'hidden controls take no touches');
// control height cap + touch size + video area
ok(lib.includes('.vp-controls{padding-top:8px;max-height:52%'), 'controls height capped');
ok(lib.includes('min-width:44px;height:44px'), 'touch targets >=44px');
ok(lib.includes('.vp-tools-row button{flex:0 0 auto;min-height:44px!important'), 'sheet buttons >=44px');
ok(lib.includes('max-height:calc(100dvh - 110px)'), 'video gets the screen');
// gestures kept: double-tap ±10, long-press 2x, swipe seek, vertical vol/bright, pinch
for (const g of ["jump(back ? -10 : 10)", 'v.playbackRate = 2', "g.type = 'seek'", "g.type = g.side === 'left' ? 'bright' : 'vol'", "g.type === 'pinch'"])
  ok(lib.includes(g), 'gesture: ' + g);
// keyboard complete + visible list
for (const k of ["k === ' ' || k === 'k'", 'ArrowRight', "k === 'f'", "k === 'm'", "k === '+'", "k === '-'", '/^[0-9]$/', "k === '?'", 'اختصارات لوحة المفاتيح', 'vp-keys'])
  ok(lib.includes(k), 'key: ' + k);
// split: stage fills pane, controls capped inside it
ok(lib.includes('.doc-split .vp-stage{height:100%'), 'split stage fills pane');
// no feature removed
for (const label of ['اربط بملف', 'ملاحظات/صفحات']) ok(vl.includes(label), 'kept: ' + label);
for (const label of ['اختصر الصمت', 'ترجمة فورية']) ok(pv.includes(label), 'kept: ' + label);
for (const label of ['المسّاحة', 'التظليل', 'القلم']) ok(ink.includes(label), 'kept: ' + label);
for (const label of ['ترجمة / تفريغ', 'تكرار مقطع', 'تحميل ملف ترجمة', 'إعدادات الترجمة', 'تصدير الترجمة SRT', 'نافذة عائمة', 'حجم المشغل', 'مقاس الفيديو'])
  ok(lib.includes(label), 'kept: ' + label);
console.log('video-player-max PASS ' + n + '/' + n);
