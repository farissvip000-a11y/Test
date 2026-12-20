// v5.222 regression guards for the emergency-meeting-3 split-sheet rebuild.
// Behaviour is proven by tests/split-sheet-phone-e2e.mjs (real PDF import +
// term taps at 390x844); these static checks stop the killer from returning.
import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const index = fs.readFileSync(root + 'index.html', 'utf8');
const sw = fs.readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(index.includes("APP_VERSION = '5.222'") && sw.includes('apex-27-v5.222'), 'version 5.222 everywhere');
ok(!index.includes('5.221') && !sw.includes('5.221'), 'no stale 5.221 shell');

// Killer: in split, jumpStructure3d layers+highlights only, never open()
const jump = index.slice(index.indexOf('const jumpStructure3d'), index.indexOf('const syncSection'));
ok(jump.indexOf('if (inSplit)') < jump.indexOf('await open('), 'split branch runs before any open()');
ok(/if \(inSplit\) \{[^}]*ensurePackLayer[^}]*highlightIds3d/.test(jump), 'split = layer + highlight');
ok(!jump.slice(jump.indexOf('if (inSplit)'), jump.indexOf('const target')).includes('await open('), 'no open() inside split branch');
const jumpLower = index.slice(index.indexOf('const jumpLower3d'), index.indexOf('const syncLowerBtn'));
ok(jumpLower.indexOf('if (inSplit)') < jumpLower.indexOf('await open('), 'jumpLower3d split branch before open()');
ok(jumpLower.includes('opts.silent') && jumpLower.includes('missing.sort'), 'silent page sync loads at most one pack');

// Page-first flex panel: no panel scroll, viewer flex:1, 38/62 default, drag handle
ok(index.includes('--an-panel-h,62dvh'), 'default panel 62dvh (anatomy 38)');
ok(index.includes('.an-sheet-host{flex:1;min-height:0'), 'PDF host flex:1 min-height:0');
ok(index.includes('.an-lower.an-sheet-mode{inset:auto 0 0 0;height:var(--an-panel-h,62dvh);overflow:hidden'), 'panel itself never scrolls');
ok(index.includes('.an-sheet .pdf-bar{display:none!important}'), 'PDF bar collapsed by default in split');
ok(index.includes('an-tools-open'), 'full PDF tools reachable via ⋯');
ok(index.includes('an-sheet-handle') && index.includes('applySplitPct'), 'drag handle resizes split');
ok(index.includes("class: 'an-terms'"), 'compact horizontal terms bar');
ok(index.includes("class: 'an-more'"), 'secondary controls in ⋯ sheet');
ok(!index.includes('57dvh') && !index.includes('43dvh'), 'old buried-sheet geometry gone');
ok(index.includes('body.an-split-on #apex-ai-fab'), 'floaters hidden during split');
ok(index.includes("document.body.classList.contains('an-split-on')"), 'timer floater respects split');
ok(index.includes('.an-sheet-mode:not([hidden])'), 'AI fab blocked during split');

// Silent debounced deduped page sync, gentle camera, hidden pack layers
ok(index.includes('setTimeout(() => { if (seq !== syncSeq'), 'page sync debounced + sequenced');
ok(index.includes('key === lastSyncKey'), 'page sync deduped');
ok(index.includes('already framed: no camera jump'), 'gentle camera on page flip');
ok(index.includes("startsWith('pack:')) part.visible = false"), 'loaded pack layers hidden except highlighted');
ok(index.includes('x.visible = false; }); // hidden until highlighted'), 'new pack layer starts hidden');

// Layer integrity: layerOn pack, in-flight, single rebuild, name rebind, dedup
ok(index.includes("layerOn[key] = true; // v5.222 pack layers"), 'pack layer registered in layerOn');
ok(index.includes('layerInflight'), 'in-flight dedup for layers');
ok(index.includes('const rebuildParts'), 'single rebuild path');
ok(index.includes('parts[i]?.name'), 'hl re-bound by name (not base index)');
ok(index.includes('seen.has(x.name)'), 'rebuild dedupes by name');
ok(index.includes('viewerAlive = false; sheetGen++'), 'dispose kills sheet/sync generation');

// Titles/fidelity/import atomicity
ok(!index.includes('titles.length < 800') && !index.includes('>= 800'), '800-title silent cap removed');
ok(index.includes('titlesOverflow'), 'title overflow counted + announced');
ok(index.includes('return { titles, fid };'), 'extraction is pure (no writes)');
ok(index.includes('commitSheetTitles(blobId, extracted.titles, extracted.fid)'), 'titles committed after save');
ok(index.includes('fidelity = extracted ? { ...extracted.fid, blobId }'), 'fidelity saved bound to file');
ok(index.includes('check.size !== file.size'), 'saved blob verified before commit');
ok(index.includes('a.blobId === m.blobId ? a.titles : []'), 'stale titles from another file never shown');
ok(index.includes('replaced mid-extract'), 'mid-extract replace cannot commit stale titles');

// Place memory + version visibility
ok(index.includes('lastLowerView'), 'return reopens last place');
ok(index.includes('ارجع للشيت صفحة'), 'lesson returns to sheet page');
ok(index.includes('· v5.222') && index.includes("'v5.222'"), 'version visible in anatomy + sheet');
ok(index.includes('openPrivateSheet(curSheetPage, fromLesson)'), 'English toggle keeps sheet page');
ok(index.includes('lowerHeader(lt(\'الطرف السفلي\', \'Lower Limb\'), () => drawLesson(lesson))'), 'English toggle redraws lesson, not index');

console.log(`split-sheet-v5222 ${n}/${n}`);
