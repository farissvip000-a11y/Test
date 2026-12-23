import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ai = read('apex-ai.js'), muse = read('apex-muse.js'), phase3 = read('apex-phase3.js'),
  lib = read('apex-library.js'), vt = read('apex-vt.js'), audio = read('audio-lecture.js'),
  voice = read('apex-voice.js'), index = read('index.html'), sw = read('service-worker.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Muse is a real provider routed through the relay, no Gemini key
ok(ai.includes("muse: { label:"), 'muse provider exists');
ok(ai.includes("if (provider === 'muse') return callMuseRelay(rest)"), 'dispatch to relay');
ok(muse.includes('api.ask = ask'), 'relay ask exposed');
ok(ai.includes("provider !== 'muse' && PROVIDERS[provider] && PROVIDERS[provider].noKey"), 'questions allowed via Muse');
// per-feature choice saved
ok(ai.includes("FEATURE_PROVIDER_KEY = 'apex_feature_provider_v1'"), 'saved per feature');
for (const f of ['chat','cards-questions','ppt','file-chat','explain','generate','audio-lecture','tts','live-voice','transcribe','video-translate','ocr','plan','anatomy-term','study-report'])
  ok(ai.includes("'" + f + "'"), 'feature listed ' + f);
// routing in previously Gemini-only features
ok(phase3.includes("featCreds('ocr')") && phase3.includes("featCreds('plan')"), 'ocr+plan routed');
ok(lib.includes("getFeatureProvider('anatomy-term') === 'muse'"), 'anatomy term routed');
ok(lib.includes("getFeatureProvider('transcribe') === 'muse'"), 'transcribe routed');
ok(vt.includes('STT_PROVIDERS[vtProvider()]') && vt.includes('TR_PROVIDERS[vtProvider()]'), 'video translate routed');
ok(audio.includes("featureCreds('audio-lecture')") && audio.includes("getFeatureProvider('tts') === 'muse'"), 'audio lecture routed');
ok(voice.includes("fv['live-voice']"), 'live voice choice');
ok(index.includes("featProv('tts') === 'muse'"), 'read aloud choice');
// naming: generic Muse, Zolai only via saved/heartbeat name
ok(muse.includes("var DEFAULT_NAME = 'Muse'"), 'default name Muse');
ok(!muse.includes("var DEFAULT_NAME = 'زولاي'"), 'no generic Zolai default');
ok(ai.includes("museName()"), 'dynamic provider label');
ok(sw.includes("SW_VERSION = '5.331'"), 'SW 5.331');
console.log('provider-choice-v5331 ' + n + '/' + n);
