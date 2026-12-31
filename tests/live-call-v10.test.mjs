// Fariss 2026-12-31: «الاتصال بقول مفتاح جيمني وأنا عايز انت» — live voice
// call WITH Muse (Zolai) himself, never Gemini, no Gemini key. Test only.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const muse = readFileSync(root + 'apex-muse.js', 'utf8');
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
let pass = 0; const t = (n, fn) => { fn(); pass++; console.log('ok', n); };
t('call button opens Zolai/Muse call, not Gemini Live', () => {
  assert(muse.includes('callBtn.onclick = function () { startZolaiCall(); };'));
  assert(!muse.includes('window.APEX_LIVE.call({})'));
  assert(muse.includes('بلا مفتاح Gemini'));
});
t('speech recognised on-device in Arabic, text via Muse relay', () => {
  assert(muse.includes('window.SpeechRecognition || window.webkitSpeechRecognition'));
  assert(muse.includes("rec.lang = 'ar-SA'"));
  assert(muse.includes('api.askFile(prompt, { visible: true, pollMs: 400'));
  assert(muse.includes('مكالمة صوتية داخل APEX'));
});
t('reply is Zolai own voice file, never device voice, interruptible', () => {
  assert(muse.includes('APEX-VOICE-CALL'));
  assert(muse.includes('صوتك انت زولاي، لا صوت جهاز'));
  assert(muse.includes("playVoice('audio/zolai-greeting.opus'"));
  assert(muse.includes('URL.createObjectURL(r.blob)'));
  const call = muse.slice(muse.indexOf('function startZolaiCall'), muse.indexOf('api.startZolaiCall'));
  assert(!call.includes('speechSynthesis'));
  assert(muse.includes('قاطعتني'));
});
t('honest mechanics + compressed voice data meter', () => {
  assert(muse.includes('معاي أنا زولاي بصوتي أنا'));
  assert(muse.includes('بيانات المكالمة: '));
  assert(muse.includes('صوت زولاي مضغوط'));
});
t('fallbacks: no recognition / mic denied -> typed line, call stays open', () => {
  assert(muse.includes('التعرف الصوتي ما متاح في المتصفح دا'));
  assert(muse.includes('الميكروفون مرفوض'));
  assert(muse.includes('keep the call open like a real call'));
});
t('settings wording no longer sends live voice to Gemini', () => {
  assert(ai.includes('الاتصال الصوتي المباشر من لوحة زولاي بيكون مع Muse (زولاي) نفسه'));
});
console.log('PASS', pass + '/6');
