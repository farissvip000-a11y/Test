import {test} from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const js=fs.readFileSync(new URL('../apex-muse.js',import.meta.url),'utf8');
const idx=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sw=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
test('v5.322 detailed connect guide inside Muse button',()=>{
 assert.ok(js.includes('function connectGuide')); assert.ok(js.includes('function renderGuide'));
 assert.ok(js.includes('شرح الربط التفصيلي')); assert.ok(js.includes('/v1/muse/claim'));
 assert.ok(js.includes('/v1/muse/reply')); assert.ok(js.includes('/v1/muse/heartbeat'));
 assert.ok(js.includes('بدون كود دعوة')); assert.ok(js.includes('/wake-signal')); assert.ok(js.includes('Failed to fetch'));
});
test('v5.322 guide copy/share/download, no baked secrets',()=>{
 assert.ok(js.includes('نسخ الشرح')); assert.ok(js.includes('مشاركة الشرح'));
 assert.ok(js.includes('APEX-Muse-Connect-Guide.md')); assert.ok(js.includes('navigator.share'));
 assert.ok(!/APEX-(?!Muse-Connect-Guide)[A-Za-z0-9_-]{16,}/.test(js));
});
test('v5.322 version markers',()=>{
 assert.ok(idx.includes('apex-muse.js?v=5.324')); assert.ok(sw.includes("SW_VERSION = '5.324'"));
});
