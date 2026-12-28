// v5.419 video-translation MAX — pure tests (no browser, no keys, no network)
import { createRequire } from 'node:module';
import assert from 'node:assert';
const M = createRequire(import.meta.url)('../apex-vt-max.js');

// 403 quota must be RATE, never a dead key
assert.equal(M.classify(403, 'RESOURCE_EXHAUSTED: quota per minute'), 'rate');
assert.equal(M.classify(403, 'PERMISSION_DENIED'), 'perm'); // permission != dead key (Fariss rule)
assert.equal(M.classify(400, 'API key not valid'), 'auth');
assert.equal(M.classify(429, ''), 'rate');
assert.equal(M.classify(0, '', 'daily'), 'rate');

// silence trim: 2s speech + 3s silence + 2s speech @16k
const pcm = new Float32Array(7 * 16000);
pcm.fill(0.5, 0, 2 * 16000); pcm.fill(0.5, 5 * 16000);
const r = M.trimSilence(pcm, 16000);
assert.ok(r.removedSec > 2 && r.removedSec < 3, 'removed ' + r.removedSec);
assert.ok(Math.abs(M.remapTime(0, r.map)) < 0.3);
const endT = M.remapTime(r.pcm.length / 16000 - 0.1, r.map);
assert.ok(endT > 6.5 && endT <= 7.01, 'end remap ' + endT);
const segs = M.remapSegments([{ start: 100, end: 101, text: 'x' }], r.map, 100);
assert.ok(segs[0].start >= 100 && segs[0].start < 100.3);

// honest data math
assert.equal(M.estimate(3600, 'muse', 1).mbPerHour, 5.4);    // 12kbps speech hour
assert.equal(M.estimate(3600, 'gemini', 1).mbPerHour, 7.2);  // +base64
assert.equal(M.estimate(3600, 'muse').mbPerHour, 4.3);       // 20% silence removed
assert.equal(M.estimate(10800, 'muse').chunks, 36);          // 3h = 36 requests

// SRT validation
assert.ok(M.validSrt('1\n00:00:01,000 --> 00:00:03,000\nمرحبا').ok);
assert.ok(!M.validSrt('plain text, no cues').ok);

// pacing: 6th request in a minute waits; daily budget throws before firing
let t = 0; const sleeps = [];
const now = () => t, sleep = (ms) => { sleeps.push(ms); t += ms; return Promise.resolve(); };
for (let i = 0; i < 6; i++) await M.pace('KEY-A', null, now, sleep);
assert.equal(sleeps.length, 1); assert.ok(sleeps[0] > 59000);
assert.equal(M.usage('KEY-A'), 6);
console.log('vt-max-v5419: ALL PASS');
