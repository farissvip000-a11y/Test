// v5.346 Fariss: internal AI assistant redesigned, fixed full screen,
// NO floating sheet / backdrop blur / external title / bottom close.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
const css = readFileSync(root + 'apex-v5333.css', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(ai.includes('NO floating') && ai.includes('backdrop-filter:none!important'), 'no floating sheet, no blur');
ok(ai.includes('body .modal:has(.apex-chat-full)>h2{display:none!important}'), 'no external title');
ok(ai.includes('body .modal:has(.apex-chat-full)>.actions{display:none!important}'), 'no bottom close bar');
ok(ai.includes('height:100dvh!important') && ai.includes('border-radius:0!important'), 'fixed full screen');
ok(ai.includes('min-height:54px') && ai.includes('position:sticky;top:0'), 'one slim sticky header');
ok(idx.includes('interactive-widget=resizes-content'), 'keyboard resizes, no lift/gap');
ok(ai.includes('.apex-prov-seg') && ai.includes("setFeatureProvider('file-chat', p)"), 'provider choice kept');
// no AI feature removed: home tiles + tools + chat paths intact
for (const s of ['axh-hero', 'axh-grid', 'axh-list', 'ابدأ المحادثة الصوتية', 'اسأل الذكاء الاصطناعي', 'اشرح لي محاضرة', 'اختبرني', 'راجع معي', 'المحادثات السابقة', 'أدوات الذكاء الاصطناعي الإضافية'])
  ok(ai.includes(s), 'AI feature intact: ' + s);
ok(css.includes('internal AI assistant home') && css.includes('linear-gradient(135deg,#4C2FB3,#6948CC 45%,#0EA5A4)'), 'unified APEX identity');
ok(css.includes('@media(max-width:560px)') && css.includes('@media(min-width:1100px)'), 'phone + laptop adaptation');
ok(!/axh-[^{]*\{[^}]*display:none/.test(css), 'no AI button hidden');
console.log('ai-assistant-fullscreen-v5346', n + '/' + n, 'PASS');
