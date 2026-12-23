import assert from 'node:assert';
import fs from 'node:fs';
import crypto from 'node:crypto';
let n=0; const ok=(c,m)=>{assert.ok(c,m); n++;};
const css=fs.readFileSync(new URL('../apex-v5333.css',import.meta.url),'utf8');
const sw=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
const idx=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
ok(!css.includes('body::after'),'no body::after overlay covering bottomnav');
ok(css.includes('#bottomnav{margin-bottom:0!important'),'bottomnav margin restored');
ok(css.includes('z-index:9991'),'bottomnav above fabs layer');
ok(css.includes('#bottomnav button{pointer-events:auto!important;min-height:56px}'),'bottom buttons tappable 56px');
ok(css.includes('--v33-card:var(--surface'),'cards follow app theme not OS');
ok(!css.includes('prefers-color-scheme:dark'),'no OS dark override');
ok(css.includes('bottom:calc(var(--bottom-h,68px) + 8px'),'fabs above bottomnav');
ok(sw.includes("SW_VERSION = '5.335'"),'SW 5.335');
ok(idx.includes('apex-v5333.css?v=5.335'),'css cache-bust 5.335');
ok(sw.includes('apex-share-inbox-v1'),'share inbox preserved');
ok(sw.includes('apex-living-v6.15'),'living cache preserved');
// precache hashes match disk for changed files
const man=JSON.parse(fs.readFileSync(new URL('../precache-manifest.json',import.meta.url),'utf8'));
const entries=Array.isArray(man)?man:(man.entries||man.files||[]);
ok(entries.length>=100,'precache entries '+entries.length);
for(const p of ['index.html','apex-v5333.css']){
  const e=entries.find(x=>(x.u||x.url||x.path||'').endsWith(p));
  ok(e,'precache has '+p);
  const buf=fs.readFileSync(new URL('../'+p,import.meta.url));
  const h=crypto.createHash('sha256').update(buf).digest('hex');
  ok((e.h||e.hash||e.sha256)===h,'precache hash matches '+p);
}
console.log(`bottomnav-v5335 ${n}/${n} PASS`);
