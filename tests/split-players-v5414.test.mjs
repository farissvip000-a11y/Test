// v5.414 split + players static contract (Fariss). Browser proof lives in
// split-players-v5414-e2e.mjs; this guards the root-cause fixes in source.
import { readFileSync } from 'node:fs';
const split = readFileSync(new URL('../apex-split.js', import.meta.url), 'utf8');
const core = readFileSync(new URL('../apex-core.js', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
const study = readFileSync(new URL('../apex-study.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (n, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n); };

// root cause: .doc-split wrapper restored in the file screen
t('viewDoc wraps content in .doc-split', lib.includes("class: 'doc-split doc-file-only'"));
t('player hides sidebar/bottomnav/floaters', split.includes('body:has(.doc-split) #sidebar,body:has(.doc-split) #bottomnav') && split.includes('#amr-fab{display:none!important}'));
t('extra top title bar hidden, bar button restores it', split.includes('body:has(.doc-split) .doc-head{display:none!important}') && split.includes('body.apex-player-bar .doc-head{display:flex!important;position:fixed'));
t('chrome cluster top-right (bar/files/back)', split.includes('.apex-player-chrome{position:fixed;top:calc(8px') && split.includes("barBtn.className = 'apex-bar-btn'") && split.includes("filesBtn.className = 'apex-files-btn'") && split.includes("backBtn.className = 'apex-back-btn'"));
t('back names previous file', split.includes('رجوع إلى الملف السابق: ') && split.includes('function previousFile()'));
t('no wasted space: stage flexes full height', split.includes('.doc-split .vp-stage{flex:1 1 auto;height:auto!important;min-height:0!important;max-height:none!important'));
t('split button inside player toolbar row', split.includes("host.querySelector('.vp-controls .apb-row')") && split.includes("host.querySelector('.pdf-bar .apb-row, .ppt-row')"));

// split survives navigation; only explicit close ends it
t('split state in sessionStorage, cleared on pagehide', split.includes("sessionStorage.setItem(STATE_KEY") && split.includes("addEventListener('pagehide', clearState)"));
t('split auto-restores beside new screen', split.includes('restore: true') && split.includes('openSection({ route: st.route'));
t('first pane transform confines fixed chrome', split.includes('.apex-split-first{position:relative;transform:translateZ(0);overflow:hidden'));
t('media keeps playing across pane wrap', split.includes('function keepMediaPlaying'));
t('divider keyboard + ratio per orientation', split.includes("div.setAttribute('tabindex', '0')") && split.includes('apex-split-ratio-p') && split.includes('apex-split-ratio-l'));
t('swap sides real (order)', split.includes("firstEl.style.order = swapped ? '3' : '1'"));
t('second iframe deferred past paint', split.includes('requestIdleCallback(loadFrame'));
t('mutation breaker cools down, never dies', split.includes('moCooling = true') && !split.includes('moDead'));

// fullscreen inside pane bounds, other pane stays
t('pane-full exact rect with !important size', split.includes("paneFullEl.style.setProperty('width', b.width + 'px', 'important')"));
t('fs-clean keeps divider/head in pane-full', split.includes('body.apex-fs-clean:not(.apex-pane-full-on) .apex-split-div'));
t('webkit video fullscreen guarded', split.includes('webkitEnterFullscreen') && split.includes("this.closest('.vp-stage')"));
t('second-pane iframe fullscreen guarded', split.includes('w.Element.prototype.requestFullscreen = wrapped'));

// back gesture guards
t('history guards for overlays', split.includes('function pushGuard(kind, closeFn)') && split.includes("addEventListener('popstate'"));
t('muse panel guard', split.includes("pushGuard('muse'") && split.includes("panel.querySelector('.amr-head .amr-ic')"));
t('guard release cannot undo same-tap navigation', split.includes('location.hash === g.hash'));
t('direct player entry guard', split.includes("pushGuard('player'"));

// video fit/aspect
t('video fit modes احتواء/قص/ملء', lib.includes("['contain', L('احتواء', 'Contain')], ['cover', L('قص', 'Crop')], ['fill', L('ملء', 'Fill')]"));
t('video aspect modes + container units', lib.includes("'21 / 9'") && lib.includes('100cqw') && lib.includes('container-type:size'));
t('fit in player bar (hide/reorder/pin apply)', lib.includes("{ id: 'fit', label: L('مقاس الفيديو', 'Video fit'), el: fitBtn, zone: 'row1' }"));

// floating pomodoro cancelled for good; pomodoro page sounds kept
t('no float init at boot', !core.includes("float-pomo.js').init()"));
t('no fp bubble built', !core.includes("class: 'fp-root'") && !core.includes('.fp-bubble{'));
t('pomodoro page sounds kept (bell/tick/noise)', core.includes('function playBell()') && core.includes('function tickSound(st)') && core.includes('async function syncNoise()'));
t('no float toggle in pomodoro page', !study.includes('floatBtn') && !study.includes('fl2.isOn'));
t('tick driven by page timer', study.includes('tickSound(st)'));

// split button best place per section
t('section slots: head/mind/hero/anatomy/chat', core.includes("view.querySelector('.an-nav .an-bar')") && core.includes("view.querySelector('.apex-chat-head')"));
t('section split delegates to ApexSplit.openSection', core.includes('window.ApexSplit.openSection()'));

// versions: changed scripts cache-busted, SW untouched by this team
t('changed scripts v5.414', ['apex-core.js?v=5.414', 'apex-library.js?v=5.414', 'apex-study.js?v=5.414', 'apex-split.js?v=5.414'].every((x) => index.includes(x)));
t('split script not deferred (chrome on first player)', index.includes('<script src="apex-split.js?v=5.414"></script>'));
t('SW 5.414 (publish)', sw.includes("SW_VERSION = '5.414'"));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
