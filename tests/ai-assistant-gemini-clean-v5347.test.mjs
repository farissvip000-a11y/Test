// v5.347 Fariss: «لازم المساعد يكون كدا برضو» — AI assistant identical
// clean screen to Gemini explanation: slim gem header, themed empty area,
// pill composer + round send, everything else behind the gear.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const sw = readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(ai.includes('nav.chat({});'), 'assistant opens directly as clean chat');
ok(ai.includes("class: 'axc apex-chat-full apex-gem-clean'"), 'same gem-clean root as explain');
ok(ai.includes("class: 'apex-chat-head axd-gem-head'"), 'same slim gem header');
ok(ai.includes("class: 'axd-gem-who'") && ai.includes('provName()'), 'provider name + file in header');
ok(ai.includes("class: 'apex-chat-comp axc-comp' }, q, sendBtn)"), 'composer = pill + send only');
ok(ai.includes("class: 'btn apex-gem-send'"), 'round send like explain');
ok(ai.includes("class: 'apex-adv axd-gem-adv', hidden: true"), 'source/provider/voice behind gear');
ok(ai.includes('clean empty themed area'), 'no boxed empty card');
ok(!ai.includes("class: 'axc-comp' }, attach, q, micBtn, sendBtn)"), 'old crowded composer gone');
for (const s of ['axh-hero','axh-grid','ابدأ المحادثة الصوتية','المحادثات السابقة','أدوات الذكاء الاصطناعي الإضافية','ذاكرة الدكتور','data-ppt-studio-entry'])
  ok(ai.includes(s), 'feature intact: ' + s);
ok(idx.includes('apex-ai.js?v=5.347'), 'cache-bust 5.347');
ok(sw.includes("SW_VERSION = '5.347'"), 'SW 5.347');
console.log('ai-assistant-gemini-clean-v5347', n + '/' + n, 'PASS');
