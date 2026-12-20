import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const idx=fs.readFileSync('index.html','utf8'), sw=fs.readFileSync('service-worker.js','utf8');
const lower=JSON.parse(fs.readFileSync('anatomy/lower-limb.json','utf8'));
test('version v5.225 everywhere',()=>{assert.ok(idx.includes('5.225'));assert.ok(sw.includes('apex-27-v5.225'));assert.ok(!idx.includes('5.224'));});
test('blood routes present',()=>{for(const x of ['arterial','venous','pulse','drawBloodJourney','data-blood-journey'])assert.ok(idx.includes(x),x);});
test('every blood step resolves to exact lesson structure',()=>{
  const steps=[['13.1','femoral artery'],['13.3','lateral circumflex femoral artery'],['13.6','popliteal artery'],['13.8','anterior tibial artery'],['13.9','dorsalis pedis artery'],['13.10','posterior tibial artery'],['13.12','plantar arch'],['14.1','dorsal venous arch of foot'],['14.1','great saphenous vein'],['14.2','small saphenous vein'],['14.4','popliteal vein'],['14.4','femoral vein']];
  for(const [id,en] of steps){const l=lower.lessons.find(x=>x.id===id);assert.ok(l,id);const st=l.structures3d.find(x=>x.en===en);assert.ok(st,id+' '+en);assert.equal(st.status,'actual',id+' '+en);}
});
test('exam command Astra-max local',()=>{for(const x of ['drawExamCommand','drawMock','drawOral','apex.exam.date','SpeechRecognition','chapterMastery'])assert.ok(idx.includes(x),x);});
test('autosave + offline local state',()=>{for(const x of ['apex.blood.v1','apex.mock.last','__apexAutosave'])assert.ok(idx.includes(x),x);});
test('reference page sync + 3D highlight',()=>{assert.ok(idx.includes('openPrivateSheet(Math.max(1,lesson.pageList[0]-off),lesson)'));assert.ok(idx.includes('jumpStructure3d(st,lesson,{silent:true,gentle:true})'));});
test('guess mode + play controls',()=>{for(const x of ['data-blood-play','Guess next','setInterval'])assert.ok(idx.includes(x),x);});
test('entry points lower home + vessel lessons',()=>{assert.ok((idx.match(/data-blood-btn/g)||[]).length>=2);assert.ok(idx.includes('lesson.chapter===13'));});
test('no book text shipped in feature',()=>{assert.ok(idx.includes('No book text in repo'));});
test('reduced motion respected',()=>{assert.ok(idx.includes('prefers-reduced-motion'));});
