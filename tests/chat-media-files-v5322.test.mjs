import {test} from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const js=fs.readFileSync(new URL('../apex-muse.js',import.meta.url),'utf8');
const hub=fs.readFileSync(new URL('../apex-v5233.js',import.meta.url),'utf8');
test('v5.322 several files together from device',()=>{
 assert.ok(js.includes('fileInput.multiple = true')); assert.ok(js.includes('pendingFiles'));
 assert.ok(js.includes('عدة ملفات سوا')); assert.ok(js.includes('renderChips'));
 assert.ok(js.includes('attachment-chunk')); assert.ok(js.includes('attachment-complete'));
});
test('v5.322 choose files from APEX library itself',()=>{
 assert.ok(js.includes('من مكتبة APEX نفسها')); assert.ok(js.includes("idbAll('documents')"));
 assert.ok(js.includes("idbGet('blobs'")); assert.ok(js.includes('fariss-uni'));
});
test('v5.322 elegant media bubbles image/video/audio/file with size + full open',()=>{
 assert.ok(js.includes('function renderMedia')); assert.ok(js.includes('function openViewer'));
 assert.ok(js.includes("kind === 'video'")); assert.ok(js.includes("kind === 'audio'"));
 assert.ok(js.includes('formatSize')); assert.ok(js.includes('اضغط للفتح الكامل'));
 assert.ok(js.includes('amr-filecard'));
});
test('v5.322 excellence button hidden',()=>{
 assert.ok(hub.includes("launch.hidden=true")); assert.ok(hub.includes("launch.style.display='none'"));
});
test('v5.322 bottom icons: excellence hidden, zolai not covering AI, timer opposite',()=>{
 const css=fs.readFileSync(new URL('../apex-design.css',import.meta.url),'utf8');
 assert.ok(css.includes('body #apex233-btn,body .a233-launch{display:none!important}'));
 assert.ok(css.includes('body #amr-fab{'));
 assert.ok(css.includes('body #apex-ai-fab{inset-inline-end:100px!important}'));
 assert.ok(css.includes('body .fp-root{inset-inline-start:12px!important'));
});
test('v5.322 muse pill alone, auto-renames to user Muse name',()=>{
 const css=fs.readFileSync(new URL('../apex-design.css',import.meta.url),'utf8');
 assert.ok(css.includes('body #zb-boot-fab,body .zb-fab{display:none!important}'));
 assert.ok(js.includes('museButtonLabel(name()')); assert.ok(js.includes('cfg.name = cleanName(j.muse_name)'));
 assert.ok(js.includes('renames itself automatically'));
});
