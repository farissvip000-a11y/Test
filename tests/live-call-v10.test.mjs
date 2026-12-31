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
  assert(muse.includes('api.ask(prompt, { visible: true, pollMs: 1200'));
  assert(muse.includes('مكالمة صوتية مباشرة داخل APEX'));
});
t('reply spoken by device voice, sentence by sentence, interruptible', () => {
  assert(muse.includes('new SpeechSynthesisUtterance'));
  assert(muse.includes("u.lang = 'ar-SA'"));
  assert(muse.includes('stopSpeaking()'));
  assert(muse.includes('قاطعتني'));
});
t('honest mechanics + tiny data meter (text only)', () => {
  assert(muse.includes('كلامك بيتحول نص في جهازك وبيصلني، وردي بيتنطق بصوت جهازك'));
  assert(muse.includes('بيانات المكالمة: '));
  assert(muse.includes('نص بس، بلا صوت خام'));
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
