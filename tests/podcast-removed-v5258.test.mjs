// podcast-removed-v5258.test.mjs — absence + single-voice survival battery
// for the podcast removal (owner decision 2026-12-21 16:32 CAT «بودكاست
// الغيهو», APEX v5.258). Proves: no podcast entry/data/player remains in
// runtime files; the two-voice dialogue mode is gone from audio-lecture;
// the single-voice audio lecture, lecture recording/transcription and
// educational TTS survive; saved dialogue-era text keeps its Host:/Guest:
// labels in storage while TTS request text is stripped of them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('PASS', m); };

const index = read('index.html');
const v5237 = read('apex-v5237.js');
const audio = read('audio-lecture.js');
const studio = read('apex-studio.js');
const sw = read('service-worker.js');
const runtime = { index, v5237, audio, studio };

// 1) No podcast feature surface in runtime files (the SW header removal
//    note and this test are documentation, not a feature).
for (const [name, src] of Object.entries(runtime)) {
  ok(!/بودكاست/.test(src), name + ': no Arabic podcast label');
  ok(!/startPodcast|PODCASTS|APEX-podcast-|apex-podcast-/.test(src), name + ': no podcast code/data/downloads');
  ok(!/Two-voice podcast|Lesson podcast|Podcast topic/.test(src), name + ': no podcast UI strings');
}
ok(!/podcast\s*:/.test(studio.replace(/'audio-summary': 'audio'/, '')), 'studio: podcast output alias removed');
ok(studio.includes("audio: 'audio'") && studio.includes("'audio-summary': 'audio'"), 'studio: audio + audio-summary kinds remain');
ok(!v5237.includes('podcast: podcast'), 'v5237: podcast export removed');
ok((v5237.match(/\[['"]🎙/g) || []).length === 0, 'v5237: no podcast module chip');
const modulesBlock = v5237.slice(v5237.indexOf('var MODULES = ['), v5237.indexOf('];', v5237.indexOf('var MODULES = [')));
ok((modulesBlock.match(/\['/g) || []).length === 15, 'v5237: MODULES = 15 (16 -> 15)');
ok(v5237.includes('function speak('), 'v5237: shared speak() TTS helper remains');

// 2) Two-voice dialogue mode fully removed from audio-lecture.
for (const dead of ['chunkLines', 'multiSpeakerVoiceConfig', 'al-dlg', 'al-voice2', 'dlgLine', 'voice2', 'settings.dialogue', 'وضع حوار بصوتين', 'صوت الضيف']) {
  ok(!audio.includes(dead), 'audio-lecture: ' + dead + ' removed');
}
ok(audio.includes("speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } }"), 'audio-lecture: single-voice speechConfig only');
ok(audio.includes('c.parts = chunkText(body, PART)'), 'audio-lecture: script chunking is chunkText only');
ok(audio.includes('c.parts = chunkText(t, PART)'), 'audio-lecture: edit re-chunking is chunkText only');
ok(audio.includes("L('🎧 الشرح الصوتي'") || audio.includes('الشرح الصوتي'), 'audio-lecture: audio lecture title remains');
ok(audio.includes('exportWav') && audio.includes('buildTimeline'), 'audio-lecture: player/export machinery remains');

// 3) Backward compatibility: stripSpeakerTags removes labels from TTS text
//    only; the stored string is never mutated.
const m = audio.match(/const stripSpeakerTags = .*;/);
ok(!!m, 'audio-lecture: stripSpeakerTags defined');
const stripSpeakerTags = eval(m[0].replace('const stripSpeakerTags =', ''));
const stored = 'Host: مرحبا بدرس القلب.\nGuest: القلب يضخ الدم. Host: أحسنت؟';
const stripped = stripSpeakerTags(stored);
ok(!/Host:|Guest:/.test(stripped), 'strip: Host:/Guest: labels removed from TTS text');
ok(stripped.includes('مرحبا بدرس القلب') && stripped.includes('القلب يضخ الدم'), 'strip: spoken content preserved');
ok(stored.includes('Host:') && stored.includes('Guest:'), 'strip: stored text unchanged (new string returned)');
ok(audio.includes('stripSpeakerTags(text).slice(0, 4000)'), 'ttsOnce sends stripped text to Gemini TTS');
ok(audio.includes('new SpeechSynthesisUtterance(stripSpeakerTags(it.t))'), 'device-voice fallback also strips labels');

// 4) General study audio untouched.
ok(index.includes('MediaRecorder'), 'index: lecture recording (MediaRecorder) remains');
ok(index.includes('SpeechRecognition'), 'index: lecture transcription (SpeechRecognition) remains');
ok(index.includes('speechSynthesis.speak'), 'index: educational TTS remains');
ok(!read('video-translator.js').match(/podcast|بودكاست/i), 'video-translator untouched by podcast');
ok(!read('audio-split.js').match(/podcast|بودكاست/i), 'audio-split untouched by podcast');
ok(read('apex-decisive.js').includes('episode:حلقة'), 'apex-decisive: episode dictionary entry remains (vocabulary, not a feature)');

// 5) Version + update machinery.
ok(sw.includes("SW_VERSION = '5.258'"), 'SW_VERSION 5.258');
ok(index.includes("APP_VERSION = '5.258'"), 'APP_VERSION 5.258');
ok(sw.includes('apex-update-ready') && sw.includes('apex-update-hold'), 'update handshake preserved');
ok(sw.includes("'apex-living-v6.10'") && sw.includes('LIVING_KEEP'), 'LIVING_KEEP apex-living-v6.10 preserved');
ok(read('living-trial/service-worker.js').includes("apex-living-v6.10"), 'living-trial SW cache unchanged');

console.log(`\npodcast-removed-v5258: PASS checks=${n}`);
