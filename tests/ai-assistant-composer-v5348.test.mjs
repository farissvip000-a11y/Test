// v5.348 Fariss: «السطر حق الكتابة ما ظاهر اصلا» — composer must be visible.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const sw = readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(ai.includes('apex-gem-clean apex-assistant-page'), 'assistant root pinned page class');
ok(ai.includes('body .axc.apex-assistant-page{position:fixed!important;inset:0!important'), 'true full screen, not taller than viewport');
ok(ai.includes('height:var(--axd-vvh,100dvh)!important'), 'fits visual viewport incl keyboard');
ok(ai.includes('.apex-assistant-page .apex-chat-comp{flex:0 0 auto'), 'composer never shrinks away');
ok(ai.includes('.apex-assistant-page .apex-chat-comp textarea{min-height:46px;display:block;visibility:visible'), 'writing line visible');
ok(ai.includes("class: 'apex-chat-comp axc-comp' }, q, sendBtn)"), 'composer pill + send intact');
ok(idx.includes('apex-ai.js?v=5.348'), 'cache-bust 5.348');
ok(sw.includes("SW_VERSION = '5.348'"), 'SW 5.348');
console.log('ai-assistant-composer-v5348', n + '/' + n, 'PASS');
