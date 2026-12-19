// APEX v5.156: PDF highlight -> card reference (hlId/hlGroup/sourceKind),
// FSRS review reference chip after reveal, honest deleted-highlight message.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = readFileSync(join(root, 'index.html'), 'utf8');

function section(start, end) {
  const a = index.indexOf(start);
  assert.ok(a >= 0, `missing section start: ${start}`);
  const b = index.indexOf(end, a);
  assert.ok(b > a, `missing section end: ${end}`);
  return index.slice(a, b);
}

test('convertHighlight saves hlId/hlGroup/sourceKind on cloze, basic and question', () => {
  const conv = section('async function convertHighlight', "__d['js/features/search/search.js']");
  assert.match(conv, /const hlRef = \{ hlId: hl\.id \|\| null, hlGroup: hl\.group \|\| null, sourceKind: doc\?\.kind \|\| 'pdf' \}/);
  // all three creation paths carry the reference next to docId/page
  const creates = conv.match(/docId: doc\?\.id \|\| null, page: hl\.page, \.\.\.hlRef/g) || [];
  assert.equal(creates.length, 3, 'cloze + basic + question all save hlRef');
  assert.match(conv, /type: 'cloze'[\s\S]*?\.\.\.hlRef/);
  assert.match(conv, /type: 'basic'[\s\S]*?\.\.\.hlRef/);
});

test('highlight panel passes the group id into convertHighlight', () => {
  assert.match(index, /convertHighlight\(kind, \{ text: hlText\(hl\), page: hl\.page, id: hl\.id, group: hl\.group \|\| null \}, doc,/);
});

test('FSRS review: reference chip only after reveal, links back to the highlight', () => {
  const review = section('async function reviewView', "__d['js/features/library/library.js']");
  // documents are loaded so the chip can verify the highlight still exists
  assert.match(review, /db\.getAll\('documents'\)/);
  assert.match(review, /const hlRefChip = \(c\) =>/);
  assert.match(review, /hls\.find\(\(x\) => x\.id === c\.hlId\)/);
  assert.match(review, /x\.group === c\.hlGroup/);
  assert.match(review, /q\.set\('hl', found\.id\)/);
  assert.match(review, /library\/doc\/\$\{encodeURIComponent\(c\.docId\)\}/);
  assert.match(review, /ارجع للتظليل/);
  // chip is appended in the showing (answer revealed) branch only:
  // it must come after the show-answer button branch, never before it
  const showBtn = review.indexOf("t('show_answer')");
  const chipUse = review.indexOf('const refChip = hlRefChip(current)');
  assert.ok(showBtn >= 0 && chipUse > showBtn, 'chip renders after reveal, not on the question side');
  assert.equal((review.match(/hlRefChip\(current\)/g) || []).length, 1);
});

test('deleted highlight / deleted document: honest message, no fake link', () => {
  const review = section('async function reviewView', "__d['js/features/library/library.js']");
  assert.match(review, /حُذف التظليل الأصلي من/);
  assert.match(review, /Original highlight was deleted from/);
  assert.match(review, /المصدر الأصلي حُذف — البطاقة باقية كما هي/);
  assert.match(review, /Original source was deleted/);
  // deleted-highlight path opens the page WITHOUT an hl parameter
  assert.match(review, /open\(false\)/);
  // old cards (docId/page, no hlId) still get a source-page chip
  assert.match(review, /if \(!c \|\| !c\.docId\) return null;/);
});
