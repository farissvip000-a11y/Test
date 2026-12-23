import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const muse=readFileSync(new URL('../apex-muse.js',import.meta.url),'utf8');
const design=readFileSync(new URL('../apex-chat-design.js',import.meta.url),'utf8');
const idx=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
const api=createRequire(import.meta.url)('../apex-muse.js');
test('v5.321 header name/status visible, no tall empty header',()=>{
 assert.ok(!design.includes('.axd-chat .amr-st{flex:1 1 120px'));
 assert.ok(design.includes('.axd-chat .amr-who b{display:block!important;color:var(--axd-ink)!important'));
 assert.ok(design.includes('.axd-chat .amr-st{display:block!important;flex:none!important'));
 assert.ok(design.includes('.axd-chat .amr-head{min-height:60px!important;max-height:76px!important'));
});
test('v5.321 composer never clipped below viewport',()=>{
 assert.ok(design.includes('height:min(var(--axd-vvh,100dvh),100dvh)!important'));
 assert.ok(design.includes('calc(10px + env(safe-area-inset-bottom))'));
 assert.ok(muse.includes("'.amr-foot{border-top:0;box-sizing:border-box;width:100%"));
});
test('v5.321 image renders inside bubble, tap opens in-app viewer',()=>{
 assert.equal(api.sniffMime('/9j/4AAQSkZJRg=='),'image/jpeg');
 assert.equal(api.sniffMime('iVBORw0KGgoAAAANSUhEUg=='),'image/png');
 assert.equal(api.sniffMime('UklGRiQAAABXRUJQ'),'image/webp');
 assert.equal(api.sniffMime('aGVsbG8='),null);
 assert.ok(muse.includes("img.src = att.url || ('data:' + mime + ';base64,' + att.b64)")) // v5.323: blob URL from وسائطي or inline data;
 assert.ok(muse.includes("'amr-viewer'"));
 const m=api.normalizeMsg({client_id:'x',text:'t',reply_text:'hi',reply_b64:'/9j/abc',reply_att_name:'a.jpg',reply_att_mime:'image/jpeg'});
 assert.equal(m.reply.att_name,'a.jpg'); assert.equal(m.reply.att_mime,'image/jpeg');
});
test('v5.321 version markers',()=>{
 assert.ok(idx.includes('apex-muse.js?v=5.323')); assert.ok(idx.includes('apex-chat-design.js?v=5.323'));
 assert.ok(sw.includes("SW_VERSION = '5.323'"));
});
test('v5.321 long-press menu: copy/edit/reply/delete/share/pin/info/select',()=>{
 for(const x of ['نسخ','تعديل','رد','حذف','مشاركة','تثبيت','معلومات','تحديد','bindLongPress','contextmenu','amr-menu','amr-pinbar','selectMode','quoteCtx']) assert.ok(muse.includes(x),x);
 const m=api.normalizeMsg({client_id:'y',text:'t',edited:true,pinned:true,quote:'q'});
 assert.equal(m.edited,true); assert.equal(m.pinned,true); assert.equal(m.quote,'q');
 const merged=api.mergeMessages([{client_id:'y',text:'edited text',edited:true,pinned:true,quote:'q',state:'pending'}],
   [{client_id:'y',text:'orig',state:'pending'}]);
 assert.equal(merged[0].text,'edited text'); assert.equal(merged[0].pinned,true);
});
