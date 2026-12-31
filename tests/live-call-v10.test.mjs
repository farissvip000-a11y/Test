// Fariss 2026-12-31: live voice like a normal call — instant streaming reply, no waiting. Test only.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const voice = readFileSync(root + 'apex-voice.js', 'utf8');
const muse = readFileSync(root + 'apex-muse.js', 'utf8');
const saver = readFileSync(root + 'apex-voice-saver.js', 'utf8');
let pass = 0; const t = (n, fn) => { fn(); pass++; console.log('ok', n); };
t('one-tap call button in Zolai panel header', () => {
  assert(muse.includes("callBtn.title = 'اتصال صوتي مباشر"));
  assert(muse.includes('window.APEX_LIVE.call({})'));
  assert(muse.includes('head.append(closeBtn, avatar, who, callBtn, searchBtn, setBtn)'));
});
t('call bypasses Muse voice-message redirect (no waiting)', () => {
  assert(voice.includes("feat === 'muse' && !o.forceLive"));
  assert(voice.includes('o.forceLive = true'));
});
t('mic and socket start in parallel', () => {
  assert(voice.includes('var micP = startMic()'));
  assert(voice.includes('var connP = connect(true)'));
});
t('streamed 40ms uplink frames + 300ms end-of-speech', () => {
  assert(voice.includes('pendLen < 640'));
  assert(voice.includes('silenceDurationMs: 300'));
});
t('local barge-in stops playback immediately', () => {
  assert(voice.includes("E.state === 'speaking' && !E.muted && rms > 0.03"));
});
t('compressed: VAD silence gate + data meter/limit still wired', () => {
  assert(voice.includes('ApexVoiceSaver.vadGate'));
  assert(voice.includes("ApexVoiceSaver.count('up'"));
  assert(voice.includes("ApexVoiceSaver.count('down'"));
  assert(saver.includes('beginSession') && saver.includes('limitMB'));
});
console.log('PASS', pass + '/6');
