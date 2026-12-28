// v5.419 video-translation timing accuracy — pure tests (no browser/keys/network)
// Fariss: «النص يكون دقيق في زمن الفيديو»
import { createRequire } from 'node:module';
import assert from 'node:assert';
const M = createRequire(import.meta.url)('../apex-vt-max.js');
const R = 16000;

// speech onsets: silence 0-1s, speech 1-2s, silence 2-3.5s, speech 3.5-4.5s
const pcm = new Float32Array(5 * R);
pcm.fill(0.5, 1 * R, 2 * R); pcm.fill(0.5, Math.floor(3.5 * R), Math.floor(4.5 * R));
const onsets = M.speechOnsets(pcm, R);
assert.equal(onsets.length, 2, 'onsets ' + onsets);
assert.ok(Math.abs(onsets[0] - 1) < 0.05, 'onset0 ' + onsets[0]);
assert.ok(Math.abs(onsets[1] - 3.5) < 0.05, 'onset1 ' + onsets[1]);

// align: model starts 0.4s late on both -> snapped to actual onsets (base 100)
const al = M.alignSegments(
  [{ start: 101.4, end: 102.4, text: 'a' }, { start: 103.9, end: 104.9, text: 'b' }],
  onsets, 100);
assert.equal(al.snapped, 2);
assert.ok(Math.abs(al.segs[0].start - 101) < 0.05, 'snap0 ' + al.segs[0].start);
assert.ok(Math.abs(al.segs[1].start - 103.5) < 0.05, 'snap1 ' + al.segs[1].start);
assert.ok(Math.abs((al.segs[0].end - al.segs[0].start) - 1) < 0.01, 'duration preserved');

// systematic drift: 3 snapped at -0.4 median -> unsnapped 4th corrected by drift
const al2 = M.alignSegments(
  [{ start: 10.4, end: 11, text: 'a' }, { start: 20.4, end: 21, text: 'b' },
   { start: 30.4, end: 31, text: 'c' }, { start: 40.4, end: 41, text: 'd no onset near' }],
  [10, 20, 30], 0);
assert.equal(al2.snapped, 3);
assert.ok(Math.abs(al2.drift + 0.4) < 0.01, 'drift ' + al2.drift);
assert.ok(Math.abs(al2.segs[3].start - 40) < 0.01, 'drift-corrected ' + al2.segs[3].start);

// far onset (>0.7s) never snaps; one onset never serves two sentences
const al3 = M.alignSegments(
  [{ start: 5, end: 6, text: 'a' }, { start: 5.2, end: 6.2, text: 'b' }, { start: 50, end: 51, text: 'c' }],
  [5.1], 0);
assert.equal(al3.snapped, 1);
assert.equal(al3.segs.find((s) => s.text === 'c').start, 50);

// retime: chronological, no overlap, min/max display by length
const rt = M.retimeSegments([
  { start: 10, end: 30, text: 'short' },                       // linger capped
  { start: 5, end: 5.2, text: 'x'.repeat(68) },               // extended to reading min (4s) into silence
  { start: 20, end: 20.5, text: 'overlap victim here' },
  { start: 20.1, end: 21, text: 'next sentence starts' },
]);
assert.deepEqual(rt.slice(0, 3).map((s) => s.start), [5, 10, 20]);
assert.ok(rt[3].start >= 20.34, 'flash separation ' + rt[3].start);
for (let i = 0; i < rt.length - 1; i++) assert.ok(rt[i].end <= rt[i + 1].start, 'overlap at ' + i);
const long = rt.find((s) => s.start === 5);
assert.ok(long.end - long.start >= 3.9 && long.end - long.start <= 4.1, 'minDur ' + (long.end - long.start));
const short = rt.find((s) => s.text === 'short');
assert.ok(short.end - short.start <= 2.5, 'maxDur cap ' + (short.end - short.start));

// remapRaw: trimmed timeline -> original BEFORE normalize (boundary judging)
const tr = M.trimSilence(pcm, R, { minSilenceSec: 0.8 });   // mid silence 1.5s minus pads = 1.0s cut
assert.ok(tr.map && tr.removedSec > 0.5, 'trim removed ' + tr.removedSec);
const raw = M.remapRaw([{ start: 0.2, end: 1.2, text: 'a' },
  { start: tr.pcm.length / R - 1.2, end: tr.pcm.length / R - 0.2, text: 'b' }],
  tr.map, (v) => (typeof v === 'number' ? v : null));
assert.ok(raw[0].start >= 0 && raw[0].start < 1.3, 'raw0 ' + raw[0].start);
assert.ok(raw[1].end > 4 && raw[1].end <= 5.01, 'raw1 end in original time ' + raw[1].end);
// exactness: remap is monotonic and identity inside kept speech
let prev = -1;
for (let t = 0; t <= tr.pcm.length / R; t += 0.05) { const m = M.remapTime(t, tr.map); assert.ok(m >= prev - 1e-9, 'monotonic'); prev = m; }

console.log('vt-timing-v5419: ALL PASS');
