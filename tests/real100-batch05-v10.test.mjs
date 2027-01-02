import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const B = createRequire(import.meta.url)('./../apex-real100-b05.js');

test('61 video bookmarks dedupe/sort/remove/format', () => {
  let l = B.addVideoBookmark([], 90, 'مهم');
  l = B.addVideoBookmark(l, 10);
  l = B.addVideoBookmark(l, 90.3, 'مكررة');
  assert.deepEqual(l.map(b => b.time), [10, 90]);
  assert.equal(l[1].label, 'مهم');
  assert.deepEqual(B.removeVideoBookmark(l, 10).map(b => b.time), [90]);
  assert.equal(B.formatTime(3661), '1:01:01');
  assert.equal(B.formatTime(65), '1:05');
  assert.deepEqual(B.addVideoBookmark(l, -5), l);
});

test('62 AB loop validation + loop-back target', () => {
  assert.deepEqual(B.makeABLoop(10, 20), { a: 10, b: 20 });
  assert.equal(B.makeABLoop(20, 10), null);
  assert.equal(B.makeABLoop(10, 10), null);
  assert.equal(B.abLoopTarget({ a: 10, b: 20 }, 19.9), null);
  assert.equal(B.abLoopTarget({ a: 10, b: 20 }, 20), 10);
  assert.equal(B.abLoopTarget(null, 99), null);
});

test('63 video position save/resume/clamp/finished', () => {
  let s = B.saveVideoPosition({}, 'v1', 30, 120);
  assert.equal(s.v1.percent, 25);
  assert.equal(B.resumeVideoPosition(s, 'v1'), 30);
  s = B.saveVideoPosition(s, 'v1', 999, 120);
  assert.equal(s.v1.time, 120); assert.equal(s.v1.finished, true);
  assert.equal(B.resumeVideoPosition(s, 'v1'), 0);
  assert.equal(B.resumeVideoPosition({}, 'nope'), 0);
  assert.equal(B.resumeVideoPosition(B.saveVideoPosition({}, 'v2', 1, 100), 'v2'), 0);
});

test('64 playback speed validate + cycle wraps', () => {
  assert.equal(B.validSpeed(1.5), 1.5);
  assert.equal(B.validSpeed(3), 1);
  assert.equal(B.nextSpeed(1), 1.25);
  assert.equal(B.nextSpeed(2), 0.5);
  assert.equal(B.nextSpeed(99), 1.25);
});

const LIB = [
  { id: 'a', title: 'تشريح العظام', author: 'سنيل', type: 'pdf', addedAt: 1000, size: 50, favorite: true, tags: ['bones'] },
  { id: 'b', title: 'Upper Limb Muscles', author: 'Khanfour', type: 'video', addedAt: 3000, size: 10 },
  { id: 'c', title: 'الأعصاب الطرفية', author: 'سنيل', type: 'pdf', addedAt: 2000, size: 30 },
];

test('65 library search Arabic-normalised AND tokens', () => {
  assert.deepEqual(B.searchLibrary(LIB, 'العظام').map(i => i.id), ['a']);
  assert.deepEqual(B.searchLibrary(LIB, 'سنيل pdf').map(i => i.id), ['a', 'c']);
  assert.deepEqual(B.searchLibrary(LIB, 'upper muscles').map(i => i.id), ['b']);
  assert.deepEqual(B.searchLibrary(LIB, 'الاعصاب').map(i => i.id), ['c']); // إ/أ unified
  assert.equal(B.searchLibrary(LIB, '').length, 3);
  assert.equal(B.searchLibrary(LIB, 'غيرموجود').length, 0);
});

test('66 library sort title/date/size asc-desc stable no-mutation', () => {
  assert.deepEqual(B.sortLibrary(LIB, 'date', 'desc').map(i => i.id), ['b', 'c', 'a']);
  assert.deepEqual(B.sortLibrary(LIB, 'size', 'asc').map(i => i.id), ['b', 'c', 'a']);
  assert.deepEqual(B.sortLibrary(LIB, 'size', 'desc').map(i => i.id), ['a', 'c', 'b']);
  assert.deepEqual(LIB.map(i => i.id), ['a', 'b', 'c']); // untouched
  const same = [{ id: 'x', title: 't' }, { id: 'y', title: 't' }];
  assert.deepEqual(B.sortLibrary(same, 'title').map(i => i.id), ['x', 'y']);
});

test('67 library filter type/favorites/recent', () => {
  assert.deepEqual(B.filterLibrary(LIB, { type: 'pdf' }).map(i => i.id), ['a', 'c']);
  assert.deepEqual(B.filterLibrary(LIB, { favoritesOnly: true }).map(i => i.id), ['a']);
  const now = 3000 + 864e5;
  assert.deepEqual(B.filterLibrary(LIB, { recentDays: 1, now }).map(i => i.id), ['b']);
});

test('68 PDF position clamp/progress/resume', () => {
  let s = B.savePdfPosition({}, 'd1', 40, 160);
  assert.equal(s.d1.percent, 25); assert.equal(s.d1.finished, false);
  assert.equal(B.resumePdfPage(s, 'd1', 160), 40);
  s = B.savePdfPosition(s, 'd1', 999, 160);
  assert.equal(s.d1.page, 160); assert.equal(s.d1.finished, true);
  assert.equal(B.resumePdfPage({}, 'x', 10), 1);
  assert.equal(B.resumePdfPage(B.savePdfPosition({}, 'd', 0, 10), 'd', 10), 1);
});

test('69 PDF bookmarks dedupe-by-page/note-update/sort/remove', () => {
  let l = B.addPdfBookmark([], 12, 'مهم', 100);
  l = B.addPdfBookmark(l, 3, '', 100);
  l = B.addPdfBookmark(l, 12, 'مهم جدا', 100);
  assert.deepEqual(l, [{ page: 3, note: '' }, { page: 12, note: 'مهم جدا' }]);
  assert.deepEqual(B.addPdfBookmark(l, 500, '', 100).map(b => b.page), [3, 12, 100]);
  assert.deepEqual(B.removePdfBookmark(l, 3).map(b => b.page), [12]);
});

test('70 PDF text search hits page/index/snippet', () => {
  const hits = B.searchPdfText(['The humerus bone', 'Radius and humerus again'], 'HUMERUS');
  assert.equal(hits.length, 2);
  assert.equal(hits[0].page, 1); assert.equal(hits[1].page, 2);
  assert.match(hits[0].snippet, /humerus/);
  assert.deepEqual(B.searchPdfText(['x'], ''), []);
  assert.equal(B.searchPdfText(['العظام الطويلة'], 'العظام').length, 1);
});

test('71 continue list merges unfinished, newest first', () => {
  const v = { v1: { time: 30, percent: 25, finished: false },
              v2: { time: 100, percent: 100, finished: true } };
  const p = { d1: { page: 40, percent: 25, finished: false },
              d2: { page: 1, percent: 1, finished: false } };
  const out = B.continueList(v, p, { v1: 100, d1: 200 });
  assert.deepEqual(out.map(x => x.id), ['d1', 'v1']);
  assert.equal(out[0].kind, 'pdf'); assert.equal(out[1].resumeAt, 30);
});

test('72 favorite toggle immutable', () => {
  const out = B.toggleFavorite(LIB, 'b');
  assert.equal(out[1].favorite, true);
  assert.equal(LIB[1].favorite, undefined);
  assert.equal(B.toggleFavorite(out, 'b')[1].favorite, false);
  assert.equal(B.toggleFavorite(LIB, 'a')[0].favorite, false);
});

test('73 recents move-to-front dedupe cap', () => {
  assert.deepEqual(B.pushRecent(['a', 'b', 'c'], 'b'), ['b', 'a', 'c']);
  assert.deepEqual(B.pushRecent(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b']);
  assert.deepEqual(B.pushRecent([], ''), []);
});

test('74 chapters current/next/previous', () => {
  const ch = [{ time: 0, label: 'بداية' }, { time: 60, label: 'وسط' }, { time: 120, label: 'نهاية' }];
  const r = B.chapterAt(ch, 75);
  assert.equal(r.current.label, 'وسط');
  assert.equal(r.next.label, 'نهاية');
  assert.equal(r.previous.label, 'بداية');
  assert.equal(B.chapterAt(ch, 200).next, null);
  assert.deepEqual(B.chapterAt([], 5), { current: null, next: null, previous: null });
});

test('75 serialize/deserialize versioned + prune junk', () => {
  const json = B.serializeState({ videoPos: { v1: { time: 30 } },
    pdfPos: { d1: { page: 5 } }, recents: ['a', 'b'] });
  assert.deepEqual(B.deserializeState(json),
    { videoPos: { v1: { time: 30 } }, pdfPos: { d1: { page: 5 } }, recents: ['a', 'b'] });
  assert.deepEqual(B.deserializeState('not json'), { videoPos: {}, pdfPos: {}, recents: [] });
  assert.deepEqual(B.deserializeState('{"v":99}'), { videoPos: {}, pdfPos: {}, recents: [] });
  const pruned = B.deserializeState(JSON.stringify({ v: 1,
    videoPos: { good: { time: 5 }, bad: { time: 'x' } },
    pdfPos: { bad: { page: 0 } }, recents: ['a', null, ''] }));
  assert.deepEqual(Object.keys(pruned.videoPos), ['good']);
  assert.deepEqual(pruned.pdfPos, {}); assert.deepEqual(pruned.recents, ['a']);
});

test('DOM guards: no document in Node, fake elements safe, no overlay creation', () => {
  assert.equal(typeof document, 'undefined');
  assert.equal(B.renderBookmarks(null, [{ time: 5, label: 'x' }]), false);
  assert.equal(B.renderBookmarks({}, []), false);
  const video = { duration: 100, currentTime: 0, playbackRate: 1 };
  assert.equal(B.applySpeed(video, 1.5), true); assert.equal(video.playbackRate, 1.5);
  assert.equal(B.applySpeed(video, 9), true); assert.equal(video.playbackRate, 1);
  assert.equal(B.applySpeed(null, 1.5), false);
  assert.equal(B.seekVideo(video, 999), true); assert.equal(video.currentTime, 100);
  assert.equal(B.seekVideo(video, -5), true); assert.equal(video.currentTime, 0);
  assert.equal(B.seekVideo(null, 5), false);
  assert.equal(B.seekVideo(video, NaN), false);
});

test('global exposure APEX100B05', () => {
  assert.equal(globalThis.APEX100B05, B);
});
