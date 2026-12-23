import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const js=readFileSync(new URL('../apex-chat-design.js',import.meta.url),'utf8');
const idx=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
test('v5.319 theme gallery categories and previews',()=>{
 for(const x of ['مميزة','الطبيعة','خلفيات حية','بسيطة','الرسم العشوائي','سمة الدردشة','خلفية من المعرض','axd-card','pv them','pv me','prefers-reduced-motion']) assert.ok(js.includes(x),x);
 assert.ok((js.match(/T\('/g)||[]).length>=28);
 assert.ok(!/https?:\/\//.test(js.split('var THEMES')[1].split('function load')[0]),'themes offline/no downloads');
 assert.ok(js.includes("setProperty('background-image'")); assert.ok(!js.includes('background:var(--axd-bg')); assert.ok(js.includes('file.value')); assert.ok(js.includes('img.onerror')); assert.ok(!js.includes("wa:T")); assert.ok(!js.includes("tg:T")); assert.ok(js.includes('axd-theme-btn')); assert.ok(js.includes('.axd-bar{display:none')); assert.ok((js.match(/gradient/g)||[]).length>=28);
});
test('v5.319 clipping guards and version',()=>{
 for(const x of ['max-width:100vw','min-width:0','overflow-x:clip','flex-wrap:wrap','env(safe-area-inset-left)']) assert.ok(js.includes(x),x);
 assert.ok(idx.includes('apex-chat-design.js?v=5.319')); assert.ok(sw.includes("SW_VERSION = '5.319'"));
});
