import assert from 'node:assert';import fs from 'node:fs';import crypto from 'node:crypto';
const s=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('service-worker.js','utf8');let n=0;const ok=(c,m)=>{assert(c,m);n++;};
// --- real female HRA pack: licensed, small, lazy, declared ---
for(const [f,maxB] of [['anatomy/female-hra-lod1.glb',400000],['anatomy/female-hra.glb',900000]]){
  const b=fs.readFileSync(f);ok(b.length<maxB,f+' small '+b.length);
  ok(b.toString('ascii',0,4)==='glTF',f+' glb magic');
  const jl=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+jl).toString('utf8'));
  ok(g.nodes.length===62&&g.meshes.length===62,f+' 62 real parts');
  ok(g.extensionsUsed.includes('EXT_meshopt_compression'),f+' meshopt');
  ok(JSON.stringify(g.asset.extras).includes('CC BY 4.0'),f+' licence in file');
  ok(g.nodes.some(x=>x.name==='VH_F_body_of_uterus')&&g.nodes.some(x=>x.name==='VH_F_left_ovary'),f+' uterus+ovary');
}
const audit=JSON.parse(fs.readFileSync('anatomy/female-hra-audit.json','utf8'));
ok(audit.doi==='10.48539/HBM352.BTSQ.586'&&audit.license.includes('CC BY 4.0'),'audit doi+licence');
ok(audit.scopeEn.includes('Not a complete female body'),'honest scope declared');
const names=JSON.parse(fs.readFileSync('anatomy/names.json','utf8'));
const fem=Object.values(names).filter(v=>v.system==='female-hra');
ok(fem.length===62&&fem.every(v=>v.ar&&v.en),'62 ar/en names');
const man=JSON.parse(fs.readFileSync('anatomy/manifest.json','utf8'));
for(const f of ['female-hra.glb','female-hra-lod1.glb']){const e=man.packs.find(p=>p.file===f);
  ok(e&&e.lazy&&e.license==='CC BY 4.0','manifest lazy+licence '+f);
  ok(e.sha256===crypto.createHash('sha256').update(fs.readFileSync('anatomy/'+f)).digest('hex'),'manifest sha '+f);}
ok(fs.readFileSync('anatomy/LICENSES.md','utf8').includes('Human Reference Atlas female pack'),'LICENSES entry');
ok(s.includes("{ k: 'female-hra'")&&s.includes("open('female-hra','female-hra')"),'female system wired');
ok(s.includes('ليست جسم أنثى كاملًا'),'in-app honest limit');
// --- autosave after first download, no extra step (Fariss condition) ---
ok(!sw.includes('female-hra'),'female pack NOT in SW core (lazy)');
ok(sw.includes("u.pathname.indexOf('/anatomy/')")&&sw.includes('cache.put(bare'),'SW anatomy cache-first autosave');
ok(s.includes('await c.put(n, new Response(buf.slice(0)))'),'viewer autosaves fetched model');
ok(s.includes("window.__apexAutosave && window.__apexAutosave('model')"),'visible autosave proof');
ok(s.includes('تُحفظ تلقائيًا على جهازك وتعمل أوفلاين بلا أي خطوة إضافية'),'autosave declared in UI');
// --- distinctive lab apps ---
ok((s.match(/quiz:\{qAr:/g)||[]).length>=10,'10 lab apps with quizzes');
for(const k of ['dermatome','reflex','compartment','gait','nerveLesion','lymph','surface','rom','venous','arches'])
  ok(s.includes(k+':{ar:'),'lab app '+k);
ok(s.includes('startLabExtra')&&s.includes('extraApps'),'lab extra wired');
// --- wider official-style exams ---
for(const id of ['bones','gluteal-thigh','leg-foot','lymph','gait','recall','relations','traps','neurovasc','marathon','weak'])
  ok(s.includes("{id:'"+id+"'"),'exam preset '+id);
ok(s.includes("presets.push({id:'ch'+c.chapter"),'21 chapter exams');
ok(s.includes('apex.exam.resume.v1')&&s.includes('استئناف امتحان محفوظ تلقائيًا'),'exam autosave resume');
ok(s.includes('wrong:qs.filter'),'weak-spot history recorded');
ok(s.includes('const blueprint=pr=>'),'blueprint preview');
// --- Arabic/English only ---
ok(s.includes('عربي/إنجليزي فقط')&&!s.includes('38 لغة')&&!s.includes('Français'),'ar/en only');
// --- syntax: every inline script parses ---
const scripts=[...s.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>x.length>1000);
scripts.forEach((x,i)=>{try{new Function(x)}catch(e){assert.fail('script '+i+' '+e.message)}});n++;
console.log('female-lab-exam-v5232',n+'/'+n);
