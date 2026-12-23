import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('staged cases and offline quiz deleted permanently',()=>{
 const d=read('apex-decisive.js'), s=read('apex-study.js'), sw=read('service-worker.js'), idx=read('index.html');
 for(const x of ['حالات متدرجة وتكامل داخل الامتحانات','اختبار أوفلاين بلا AI','caseTrainer','interleavedExam','buildOfflineQuiz','gradeOfflineQuiz','mountOfflineQuiz','mountExams','offlineQuiz']) assert.ok(!d.includes(x),x);
 assert.ok(!s.includes('decisive-exams'));
 assert.match(sw,/SW_VERSION = '5\.337'/); assert.match(idx,/apex-v5333\.css\?v=5\.337/);
 const man=JSON.parse(read('precache-manifest.json')); assert.equal(man.length,124);
});
