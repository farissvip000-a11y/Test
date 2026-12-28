// v5.419 destinations + hold — regression tests (local, no Gemini, no network)
// Save destinations: no false success on partial failure, no duplicates
// on retry (cards/questions/PPT/map/audio fingerprint/idempotency),
// map/audio held as draft before any destination write until build
// complete, generation-center slide count binding + user description
// actually reaching prompt/build, generateChunked keeps successes.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const gen = readFileSync(join(root, 'apex-generate.js'), 'utf8');
const ai = readFileSync(join(root, 'apex-ai.js'), 'utf8');

function extract(src, startMark, endMark) {
  const a = src.indexOf(startMark), b = src.indexOf(endMark);
  assert.ok(a >= 0 && b > a, 'markers present: ' + startMark);
  return src.slice(a + startMark.length, b);
}
const dest = new Function(
  extract(gen, '/*__DEST_HOLD_V5419_START__*/', '/*__DEST_HOLD_V5419_END__*/') +
  '\nreturn { destNorm, destHash, destItemKey, destItemId, planDestItems, destState,' +
  ' makeHold, commitHold, parseSlideCount, slideCountLine, enforceSlideCount,' +
  ' geminiPptPrompt, mapFingerprint };')();
const chunked = new Function(
  extract(ai, '/*__CHUNKED_PARTIAL_V5419_START__*/', '/*__CHUNKED_PARTIAL_V5419_END__*/') +
  '\nreturn { assembleChunkedResults };')();

// ---- deterministic fingerprint ids: same content -> same id (retry dedupe) ----
const card = { front: 'What is the <b>Clavicle</b>?', back: 'عظمة الترقوة' };
assert.equal(dest.destItemId('cards', card, 'deck1'),
             dest.destItemId('cards', { front: 'what is the clavicle?', back: 'عظمه الترقوه' }, 'deck1'),
             'normalized same card -> same id');
assert.notEqual(dest.destItemId('cards', card, 'deck1'),
                dest.destItemId('cards', card, 'deck2'), 'scope separates decks');
const q = { text: 'Q?', options: ['a', 'b'], correct: 1 };
assert.equal(dest.destItemId('questions', q, 's1'), dest.destItemId('questions', { ...q }, 's1'));
assert.notEqual(dest.destItemId('questions', q, 's1'),
                dest.destItemId('questions', { ...q, correct: 0 }, 's1'), 'different answer -> different id');

// plan: existing + in-batch repeats are already, never rewritten
const items = [card, { front: 'F2', back: 'B2' }, card];
const plan = dest.planDestItems('cards', items, [dest.destItemId('cards', items[1], 'deck1')], 'deck1');
assert.deepEqual(plan.map((p) => p.already), [false, true, true],
  'new / already-in-store / duplicate-in-batch');

// ---- honest aggregate state ----
assert.equal(dest.destState({ saved: 3, already: 0, failed: 0 }), 'done');
assert.equal(dest.destState({ saved: 2, already: 1, failed: 0, partialGen: true }), 'partial',
  'partial generation is never done');
assert.equal(dest.destState({ saved: 2, already: 0, failed: 1 }), 'partial');
assert.equal(dest.destState({ saved: 0, already: 2, failed: 1 }), 'partial');
assert.equal(dest.destState({ saved: 0, already: 0, failed: 3 }), 'failed');
assert.equal(dest.destState({ saved: 0, already: 0, failed: 0 }), 'failed', 'nothing landed != success');

// ---- hold: NO destination write before build complete; retry completes only missing ----
{
  const writes = [];
  const hold = dest.makeHold('mindmap', { map: {} });
  const writers = [
    { name: 'mind-studio', write: async () => { writes.push('studio'); return true; } },
    { name: 'library', write: async () => { writes.push('library'); return writes.length > 2; } },
  ];
  let r = await dest.commitHold(hold, writers);
  assert.equal(r.state, 'hold');
  assert.deepEqual(writes, [], 'held draft writes nothing before build complete');
  hold.ready = true;
  r = await dest.commitHold(hold, writers);
  assert.equal(r.state, 'partial', 'one destination failed -> partial, not done');
  assert.deepEqual(writes, ['studio', 'library']);
  r = await dest.commitHold(hold, writers); // retry
  assert.equal(r.state, 'done');
  assert.deepEqual(writes, ['studio', 'library', 'library'],
    'retry writes only the missing destination (studio not duplicated)');
  assert.equal(r.results[0].already, true);
}
{
  const hold = dest.makeHold('audio', {});
  hold.ready = true;
  const r = await dest.commitHold(hold, [{ name: 'library', write: async () => false }]);
  assert.equal(r.state, 'failed', 'audio save failure is failed, never done');
  const r2 = await dest.commitHold(hold, [{ name: 'library', write: async () => { throw new Error('quota'); } }]);
  assert.equal(r2.state, 'failed');
  assert.match(r2.results[0].error, /quota/);
}

// ---- binding slide count + description reaches prompt ----
assert.equal(dest.parseSlideCount('12'), 12);
assert.equal(dest.parseSlideCount('١٢'), 12, 'Arabic digits');
assert.equal(dest.parseSlideCount(''), 0, 'empty = no imposed count');
assert.equal(dest.parseSlideCount('0'), 0);
assert.equal(dest.parseSlideCount('999'), 0);
assert.match(dest.slideCountLine(9), /9 شريحة بالضبط/);
assert.equal(dest.slideCountLine(0), '');
const gp = dest.geminiPptPrompt('موضوع العظام', 'ركّز على الترقوة بأسلوب سينكو', 9);
assert.ok(gp.includes('ركّز على الترقوة بأسلوب سينكو'), 'user description verbatim in Gemini PPT prompt');
assert.ok(gp.includes('9 شريحة بالضبط'), 'binding count in Gemini PPT prompt');
assert.ok(gp.includes('موضوع العظام'));
const gpAuto = dest.geminiPptPrompt('t', '', 0);
assert.ok(!/بالضبط/.test(gpAuto), 'no count typed -> no imposed count');
assert.deepEqual(
  (({ state, partial, slides }) => ({ state, partial, n: slides.length }))(dest.enforceSlideCount([1, 2, 3], 3)),
  { state: 'exact', partial: false, n: 3 });
assert.equal(dest.enforceSlideCount([1, 2], 5).state, 'short');
assert.equal(dest.enforceSlideCount([1, 2], 5).partial, true, 'short deck declared partial');
const trimmed = dest.enforceSlideCount([1, 2, 3, 4], 2);
assert.equal(trimmed.state, 'trimmed');
assert.equal(trimmed.slides.length, 2, 'over-count trimmed to binding count');
assert.equal(trimmed.partial, true, 'trimming declared, not silent');
assert.equal(dest.enforceSlideCount([1, 2], 0).state, 'auto');

// map fingerprint deterministic
assert.equal(dest.mapFingerprint({ title: 'x', root: { text: 'a', children: [] } }),
             dest.mapFingerprint({ title: 'x', root: { text: 'a', children: [] } }));

// ---- generateChunked assembly: successes kept, partial declared, dedupe ----
{
  const results = [[{ front: 'A' }, { front: 'B' }], null, [{ front: 'B' }, { front: 'C' }]];
  const out = chunked.assembleChunkedResults(results, [2], 10, (it) => it.front.toLowerCase());
  assert.deepEqual(out.map((x) => x.front), ['A', 'B', 'C'], 'successful chunks retained, dup removed');
  assert.equal(out.partial, true);
  assert.deepEqual(out.failedChunks, [2]);
  assert.equal(out.parts, 3);
  assert.equal(out.succeededParts, 2);
  const full = chunked.assembleChunkedResults([[{ front: 'A' }]], [], 10, (it) => it.front);
  assert.equal(full.partial, false);
  assert.deepEqual(full.failedChunks, []);
  const none = chunked.assembleChunkedResults([null, null], [2, 1], 10, (it) => it.front);
  assert.equal(none.length, 0);
  assert.deepEqual(none.failedChunks, [1, 2], 'failed parts sorted');
}

// ---- wiring: source-level regression guards ----
const must = (src, needle, why) => assert.ok(src.includes(needle), why + ' :: ' + needle.slice(0, 80));
const mustNot = (src, needle, why) => assert.ok(!src.includes(needle), why + ' :: ' + needle.slice(0, 80));

// cards/questions: real put results counted, deterministic ids, no phantom deck
must(gen, "planDestItems('cards',items", 'cards planned by fingerprint');
must(gen, "planDestItems('questions',items", 'questions planned by fingerprint');
must(gen, 'لم تُحفظ بطاقات في مجموعة وهمية', 'deck failure writes no cards');
mustNot(gen, "id:uid('card')", 'no random card ids (duplicates on retry)');
mustNot(gen, "rec.id=uid('q')", 'no random question ids');
must(ai, "const id = 'card-gen-' + hash(", 'preview save deterministic card id');
must(ai, "const id = 'q-gen-' + hash(", 'preview save deterministic question id');
must(ai, 'جزئي: حُفظ ${saved} بطاقة', 'preview save declares partial');
must(ai, 'جزئي: حُفظ ${saved} سؤالًا', 'preview question save declares partial');

// idb writes resolve on transaction commit, not request success
must(gen, 'tx.oncomplete = function () { resolve(true); };', 'idbPut/saveStudioMap commit-verified');

// library fingerprint dedupe + same-job idempotent ids
must(gen, 'genFingerprint: fp || null', 'library doc carries fingerprint');
must(gen, 'deduped: true', 'identical content dedupes instead of duplicating');
must(gen, "var docId = 'doc-gen-' + id, blobId = 'blob-gen-' + id;", 'same job -> same doc/blob ids');

// hold before destination write: finishMindMap writes nothing
{
  const a = gen.indexOf('function finishMindMap');
  const b = gen.indexOf('function announceMap');
  const body = gen.slice(a, b);
  assert.ok(!body.includes('saveStudioMap('), 'finishMindMap must not write to Mind Studio');
  assert.ok(!body.includes('apex.mindmap.openId'), 'openId only after studio commit');
  assert.ok(body.includes('makeHold'), 'map held as draft');
  assert.ok(body.includes('job.holdMap = parsed'), 'held map survives reload on the job');
}
must(gen, "writers.push({ name: 'mind-studio'", 'studio is a commit destination');
must(gen, 'hold.ready = true; /* build complete before ANY destination write */', 'hold gate in commitResult');
must(gen, 'pendingBlobs[job.id] = blob; /* hold: retry-save reuses this blob */', 'audio/blob held for retry');
must(gen, "الناتج ليس ملفًا صوتيًا صالحًا — بقي محتجَزًا", 'invalid audio held, not saved as audio');
must(gen, 'function retrySaveJob(id)', 'generalized retry-save');
must(gen, "job.kind === 'mindmap' && job.holdMap", 'map retry from hold, no regeneration');

// honest job state: partial is a state, done only when all landed
must(gen, "partial: '⚠️ جزئي'", 'partial shown in jobs list');
mustNot(gen, "job.state = 'done'; job.endedAt = Date.now(); job.outputName = name; job.saved = !!saved;",
  'old false-done assignment gone');
must(gen, "var state = primaryFailed && !saved ? 'failed'", 'commitResult honest state');

// slide count + description wiring in the center
must(gen, "slideCountIn.setAttribute('data-ppt-slide-count', '1')", 'slide count input in center');
must(gen, "if (descBox) descBox.style.display = (curKind === 'ppt') ? 'flex' : 'none';",
  'description box visible for Gemini too');
must(gen, 'var promptP=geminiPptPrompt(spec.prompt||\'\', spec.pptDesc||\'\', spec.slideCount||0);',
  'Gemini PPT prompt gets description + count');
must(gen, 'slideCountLine(o.slideCount)', 'Muse pptPrompt gets binding count');
must(gen, 'enforceSlideCount(cleanSlides,spec.slideCount||0)', 'Gemini deck count enforced on build');
must(gen, 'slideCount: parseSlideCount(spec.slideCount) || null', 'job records binding count');
must(ai, 'pptDesc: instr.value.trim(), slideCount: wantSlides || 0', 'studio count+description reach pptPrompt');
must(gen, 'User description (how they want it — do NOT read this aloud)',
  'audio description reaches TTS prompt even with a file script');

// generateChunked: partial return + per-part cache, throw only on total failure
must(ai, 'const _chunkCache = new Map();', 'per-part cache');
must(ai, 'assembleChunkedResults(results, failedChunks, n,', 'partial assembly wired');
must(ai, 'if (!sliced.length) { // total failure only', 'throw only when nothing succeeded');
mustNot(ai, 'NO partial acceptance, nothing is saved by callers on throw', 'old throw-all gone');
must(ai, '⚠️ جزئي: نجحت', 'partial declared to the user');
must(ai, 'if (!sliced.partial) { // only a COMPLETE result enters the whole-result cache',
  'partial never cached as complete');

console.log('destinations-hold-v5419: ALL PASS');
