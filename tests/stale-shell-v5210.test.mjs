import {test} from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const idx=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
test('version 5.210 everywhere',()=>{assert.match(idx,/APP_VERSION = '5.210'/);assert.match(sw,/apex-27-v5.210/);assert.ok(!idx.includes('?v=5.209'))});
test('askConfirm fallback, 4 slide confirms use it',()=>{assert.match(idx,/const askConfirm/);assert.equal((idx.match(/await askConfirm\(/g)||[]).length,4)});
test('visible version in slides modal + settings update button',()=>{assert.ok(idx.includes("'v5.210'"));assert.ok(idx.includes('تحقق من التحديث الآن'))});
test('SW critical slim, modules best-effort',()=>{assert.match(sw,/const CRITICAL = \['\.\/index\.html', '\.\/manifest\.json', '\.\/apex-design\.css'\]/);assert.ok(sw.includes("'./apex-studio.js'"))});
test('update check on online/visibility, banner top unconditional',()=>{assert.ok(idx.includes("addEventListener('online', check)"));assert.ok(idx.includes('visibilitychange'));assert.ok(idx.includes('z-index:100000'));assert.ok(!idx.includes("navigator.serviceWorker.controller) {\n      navigator.serviceWorker.addEventListener('controllerchange'"))});
