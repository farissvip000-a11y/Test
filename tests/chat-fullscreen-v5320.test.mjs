import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const muse=readFileSync(new URL('../apex-muse.js',import.meta.url),'utf8');
const design=readFileSync(new URL('../apex-chat-design.js',import.meta.url),'utf8');
const idx=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
test('v5.320 chat is a real full screen, not a floating sheet',()=>{
 assert.ok(muse.includes("'.amr-sheet{position:absolute;inset:0;width:100%;height:100%"));
 assert.ok(!muse.includes('top:6%')); assert.ok(!muse.includes('border-radius:22px 22px 0 0'));
 assert.ok(design.includes('.zb-sheet.axd-chat,.amr-sheet.axd-chat{position:fixed!important;inset:0!important;width:100vw!important'));
 assert.ok(design.includes('body .modal:has(.apex-chat-full){width:100vw!important'));
 assert.ok(design.includes('body:has(.axd-chat){overflow:hidden!important}'));
});
test('v5.320 slim header, integrated bubbles, no repeated replies',()=>{
 for(const x of ['amr-ava','amr-who','amr-ic','رجوع من الدردشة','إرفاق ملف','lastReply','no repeated identical replies','✓✓']) assert.ok(muse.includes(x),x);
 assert.ok(!muse.includes("'أدوات'")); assert.ok(!muse.includes("'الإعدادات'")); assert.ok(!muse.includes("'إغلاق'"));
 assert.ok(design.includes('align-self:flex-end!important'));
 assert.ok(idx.includes('apex-muse.js?v=5.323')); assert.ok(idx.includes('apex-chat-design.js?v=5.323'));
 assert.ok(sw.includes("SW_VERSION = '5.323'"));
});
