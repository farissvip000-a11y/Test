// Fariss 2026-12-31 screenshot: doctor voice screen said
// «المحادثة الصوتية تحتاج مفتاح Gemini» + correction: do NOT delete
// Gemini entirely; only the voice chat must not ask for its key and
// must stay with Zolai/Muse.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const voice = readFileSync(root + 'apex-voice.js', 'utf8');
const muse = readFileSync(root + 'apex-muse.js', 'utf8');
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
let pass = 0; const t = (n, fn) => { fn(); pass++; console.log('ok', n); };
t('voice chat never asks for a Gemini key', () => {
  assert(!voice.includes("notice(T('المحادثة الصوتية تحتاج مفتاح Gemini"));
  assert(!voice.includes("o.say(T('المحادثة الصوتية تحتاج مفتاح Gemini"));
  assert(!voice.includes('Voice chat needs a Gemini key. Add it'));
});
t('every voice entry opens the Zolai/Muse call', () => {
  assert(voice.includes('window.ApexMuseRelay.startZolaiCall({'));
  assert(voice.includes('return openZolai(o);'));
  assert(voice.includes("openZolai(o); return;"));
});
t('study context is passed to Zolai, not dropped', () => {
  assert(voice.includes('getContext: o.getContext || null'));
  assert(muse.includes('function startZolaiCall(opts)'));
  assert(muse.includes('سياق الدراسة: '));
});
t('Gemini is NOT deleted from APEX', () => {
  assert(ai.includes('Gemini'));
  assert(voice.includes('Gemini Live')); // engine kept, only voice entry rerouted
});
console.log('PASS', pass + '/4');
