// v5.405 Fariss: themes / unified duplicate paths / Gemini-hidden kinds /
// Zolai poll+auth / chat-settings overlay / dead zb-fab removal.
// Static source checks (device behaviour remains DEVICE UNVERIFIED).
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const read = (f) => readFileSync(root + f, 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// 1 themes: old APEX + 9 slide themes, saved, picker in settings
const css = read('apex-v5400.css'), core = read('apex-core.js'), study = read('apex-study.js'), idx = read('index.html');
for (const t of ['apex-light','apex-dark','indigo','teal','dark','forest','burgundy','slate','sand','ocean','rose'])
  ok(css.includes(`data-ui-theme="${t}"`), 'theme css ' + t);
ok(css.includes('--navy:#172554') && css.includes('--accent:#7656D6'), 'old light navy/violet');
ok(css.includes('--bg:#0E1424') && css.includes('--surface:#172036') && css.includes('--accent:#9B82F0'), 'old dark palette');
ok(css.includes('"Noto Sans Arabic"') && css.includes('system-ui'), 'harmonious font');
ok(core.includes('uiTheme') && core.includes('fu.uiTheme'), 'theme saved + boot flag');
ok(study.includes('data-ui-theme-opt') && study.includes("setPref('uiTheme'"), 'settings picker');
ok(idx.includes('fu.uiTheme'), 'no-flash boot theme');

// 2 duplicate paths unified, explain kept, output switcher in tile
const ai = read('apex-ai.js'), gen = read('apex-generate.js');
ok(ai.includes('شرح — اسأل عن الملف'), 'explain tool kept');
ok(!ai.includes("item('cards', t('ai_menu_cards')"), 'legacy cards duplicate gone');
ok(!ai.includes("item('ai', L('PPT Studio"), 'legacy studio duplicate gone');
ok((ai.match(/outputTools:/g) || []).length >= 2, 'outputTools main+legacy');
for (const k of ['cards:', 'questions:', 'ppt:', 'audio:']) ok(ai.includes(k), 'output value ' + k);
ok(gen.includes('paintOutput') && gen.includes("data-output-mode', 'alt'") && gen.includes("data-output-mode', 'full'"), 'tile output switcher');
ok(!ai.includes('معاينة وحفظ في بطاقاتي\', \'preview & save into my cards\'), sub: L(\'أو بلاطة'), 'old duplicate sub gone');

// 3 Gemini cannot image/video/complete PPT; Muse keeps them
ok(gen.includes("ppt: { muse: 'file', gemini: null }"), 'CAP ppt gemini null');
ok(gen.includes("image: { muse: 'file', gemini: null }"), 'CAP image gemini null');
ok(gen.includes("video: { muse: 'file', gemini: null }"), 'CAP video gemini null');
ok(gen.includes('GEMINI_HIDDEN') && gen.includes("curProvider === 'gemini' && GEMINI_HIDDEN[k]"), 'paintKinds hides from Gemini');
ok(!gen.includes("gemini: 'studio'") && !gen.includes('callGeminiImage'), 'no Gemini studio/image path');
ok(ai.includes('PPT الكامل المصمم لزولاي/Muse فقط'), 'aiSlides complete PPT Muse-only');
ok(ai.includes("provider: (kind === 'ppt' || kind === 'image' || kind === 'video') ? 'muse'"), 'legacy guard');

// 4 Zolai poll flush + 401/403 relink + etag reset
const muse = read('apex-muse.js');
ok(muse.includes('return flushOutbox().then(function () { return fetchLightInbox(); })'), 'poll flushes outbox');
ok(muse.includes('showAuthError') && muse.includes('إعادة الربط') && muse.includes('amr-authbar'), '401/403 shown with relink');
ok((muse.match(/inboxEtag = null/g) || []).length >= 5, 'etag reset link/unlink/relink');

// 5 chat settings overlay under header, closes on typing
ok(css.includes('.apex-chat-settings-panel') && css.includes('position:absolute'), 'overlay panel css');
ok((ai.match(/apex-chat-settings-panel/g) || []).length >= 2, 'both chats use panel');
ok((ai.match(/typing closes chat settings/g) || []).length === 2, 'closes on typing both chats');

// 6 dead zb-fab gone, amr-fab fixed and stays draggable
for (const f of ['apex-ai.js','apex-core.js','apex-design.css','apex-muse.js','index.html','apex-vt.js','apex-split.js'])
  ok(!read(f).includes('zb-fab') && !read(f).includes('zb-boot-fab'), 'no zb-fab in ' + f);
ok(idx.includes("querySelectorAll('#amr-fab')") && !idx.includes("'.amr-fab'"), '.amr-fab fixed to #amr-fab');
ok(muse.includes("fab.id = 'amr-fab'") && muse.includes('initFabDrag'), 'Zolai pill stays draggable');

// whatsapp contact + version
ok(study.includes('https://wa.me/249967238949') && study.includes('0967238949'), 'whatsapp developer button');
ok(read('service-worker.js').includes("SW_VERSION = '5.405'"), 'SW 5.405');
ok(study.includes("APP_VERSION = '5.405'"), 'APP_VERSION 5.405');
console.log('v5405 tests:', n, 'PASS');
