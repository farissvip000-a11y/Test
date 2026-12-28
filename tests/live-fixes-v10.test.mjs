// v10 live-fix regression: video panel mount, Zolai destinations, cancel/timeout. No network, no Gemini.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = readFileSync(join(root, 'apex-library.js'), 'utf8');
const gen = readFileSync(join(root, 'apex-generate.js'), 'utf8');
const ai = readFileSync(join(root, 'apex-ai.js'), 'utf8');
const muse = readFileSync(join(root, 'apex-muse.js'), 'utf8');

// 1) VT panel actually mounted lazily; no dead "preparing" alert; 4 starts
assert.ok(lib.includes('mountForLibrary(vtHost'), 'panel mounted in player');
assert.ok(!lib.includes('جاري تجهيز اللوحة'), 'dead preparing alert gone');
for (const k of ['translate-gemini','translate-muse','transcribe-gemini','transcribe-muse'])
  assert.ok(lib.includes(`data-vt-start': '${k}'`), k);
assert.ok(lib.includes("api.transcribe()") && lib.includes("api.translate()"));
assert.ok(ai.includes("'video-translate'") && ai.includes("تفريغ الفيديو"), 'video card transcribe option');

// extract pure functions
function sliceFn(src, name, nextName) {
  const a = src.indexOf('function ' + name);
  const b = nextName ? src.indexOf('function ' + nextName, a + 1) : src.length;
  assert.ok(a >= 0 && b > a, name);
  return src.slice(a, b);
}
const L = (a) => a;
const parseStructuredText = new Function('L',
  sliceFn(gen, 'parseStructuredText', 'commitStructuredItems') + '\nreturn parseStructuredText;')(L);

// 2) destinations parsing: JSON + markdown cards/questions
let cards = parseStructuredText('cards', '[{"front":"Humerus head?","back":"Glenoid"}]');
assert.deepEqual(cards, [{ front: 'Humerus head?', back: 'Glenoid' }]);
cards = parseStructuredText('cards', '## بطاقة 1\nالوجه: أطول عظمة؟\nالظهر: العضد\n\n## بطاقة 2\nالوجه: العصب؟\nالظهر: الكعبري');
assert.equal(cards.length, 2); assert.equal(cards[1].back, 'الكعبري');
let qs = parseStructuredText('questions', '[{"text":"Q?","options":["a","b","c","d"],"correct":2,"explanation":"why"}]');
assert.equal(qs[0].correct, 2);
qs = parseStructuredText('questions', '1. ما العصب؟\nأ. الزندي\nب. الكعبري\nج. المتوسط\nد. الإبطي\nالإجابة الصحيحة: ب\nالشرح: في الأخدود');
assert.equal(qs.length, 1); assert.equal(qs[0].correct, 1); assert.equal(qs[0].options.length, 4);
assert.ok(gen.includes('commitStructuredItems(kind, items, spec, \'muse\')'), 'muse routed to destination');
assert.ok(gen.includes('قسم البطاقات') && gen.includes('بنك الأسئلة'));

// 3) cancel + timeout race frees the center
const raceSrc = sliceFn(gen, 'jobTimeoutMs', 'run') ;
const { raceAbortTimeout, jobTimeoutMs } = new Function('L',
  'var JOB_TIMEOUT_MS={ppt:12*60*1000};\n' + raceSrc + '\nreturn {raceAbortTimeout, jobTimeoutMs};')(L);
assert.equal(jobTimeoutMs('ppt', 'muse'), 12 * 60 * 1000);
{
  const ctl = new AbortController();
  const p = raceAbortTimeout(new Promise(() => {}), ctl, 60000, 'ppt');
  ctl.abort();
  await assert.rejects(p, (e) => e.name === 'AbortError');
}
{
  const ctl = new AbortController();
  await assert.rejects(raceAbortTimeout(new Promise(() => {}), ctl, 20, 'ppt'),
    (e) => e.code === 'job-timeout');
  assert.ok(ctl.signal.aborted, 'timeout aborts underlying work');
}
assert.ok(gen.includes("j.state = 'cancelled'"), 'cancel marks job immediately');
assert.ok(muse.includes('sleepAbort'), 'relay poll sleep abortable');
console.log('live-fixes-v10 ALL PASS');
