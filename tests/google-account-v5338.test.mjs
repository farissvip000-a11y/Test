import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createRequire } from 'node:module';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const G=createRequire(import.meta.url)('../apex-google.js');
function fakeStore(init={}){const m=new Map(Object.entries(init));return{
 get length(){return m.size}, key:i=>[...m.keys()][i]??null,
 getItem:k=>m.has(k)?m.get(k):null, setItem:(k,v)=>m.set(k,String(v)), _m:m};}
test('secret filter excludes tokens/keys/client id, keeps settings',()=>{
 for(const k of ['apex_google_token','apex_gemini_key','apex_api_key','apex_session','apex_google_client_id','apex_password','apex_auth_state'])
   assert.equal(G.isSecretKey(k),true,k);
 for(const k of ['apex_theme','apex_progress','apex_google_autobackup']) assert.equal(G.isSecretKey(k),false,k);
});
test('collectBackup: apex-only, no secrets, scope labeled, size cap',()=>{
 const st=fakeStore({apex_theme:'dark',apex_google_token:'SECRET',apex_gemini_key:'SECRET2',
   other_app:'x',apex_big:'y'.repeat(2000000),[G.SNAPSHOT_KEY]:'{"old":1}'});
 const b=G.collectBackup(st);
 assert.equal(b.kind,'apex27-google-backup');
 assert.deepEqual(Object.keys(b.data),['apex_theme']);
 assert.match(b.scope,/IndexedDB are NOT included/);
 assert.ok(!JSON.stringify(b).includes('SECRET'));
});
test('applyBackup: validates kind, skips secrets/non-strings/oversize',()=>{
 const st=fakeStore({apex_theme:'light'});
 assert.throws(()=>G.applyBackup({kind:'nope',data:{}},st),/invalid backup/);
 const n=G.applyBackup({kind:'apex27-google-backup',data:{
   apex_theme:'dark',apex_google_token:'SECRET',apex_num:42,
   apex_big:'y'.repeat(2000000),evil:'x'}},st);
 assert.equal(n,1); assert.equal(st.getItem('apex_theme'),'dark');
 assert.equal(st.getItem('apex_google_token'),null);
});
test('pre-restore snapshot round-trips and is excluded from backups',()=>{
 const st=fakeStore({apex_theme:'before',apex_progress:'10'});
 G.savePreRestoreSnapshot(st);
 assert.ok(st.getItem(G.SNAPSHOT_KEY));
 assert.ok(!(G.SNAPSHOT_KEY in G.collectBackup(st).data));
 st.setItem('apex_theme','after-restore');
 const n=G.restorePreRestoreSnapshot(st);
 assert.equal(n,2); assert.equal(st.getItem('apex_theme'),'before');
 assert.throws(()=>G.restorePreRestoreSnapshot(fakeStore()),/لا لقطة/);
});
test('honest UI labels, no MutationObserver, SW 5.338, precache includes google',()=>{
 const src=read('apex-google.js'), sw=read('service-worker.js'), idx=read('index.html');
 assert.ok(!src.includes('new MutationObserver'));
 assert.match(src,/ملفات المكتبة والبطاقات والوسائط \(IndexedDB\) لا تُنسخ بعد/);
 assert.match(src,/ليس نسخًا في الخلفية/);
 assert.ok(!src.includes('نسخ احتياطي يومي تلقائي'));
 assert.match(src,/savePreRestoreSnapshot\(localStorage\)/);
 assert.match(sw,/SW_VERSION = '5\.338'/);
 assert.match(idx,/apex-google\.js\?v=5\.338/);
 const man=JSON.parse(read('precache-manifest.json'));
 assert.ok(man.some(e=>e.u==='./apex-google.js'));
});
