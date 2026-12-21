import assert from 'node:assert';import fs from 'node:fs';
const s=fs.readFileSync('index.html','utf8');let n=0;const ok=(c,m)=>{assert(c,m);n++;};
for(const f of ['startSexPanel','startMuscleMotion','startLabApps','startBuildOwn','startReadyExam','startLanguages'])ok(s.includes('function '+f)||s.includes('async function '+f),f);
ok(s.includes('HRA CC BY 4.0'),'HRA declared');ok(s.includes('speechSynthesis'),'educational TTS');ok(!s.includes('startPodcast'),'podcast removed (owner 2026-12-21)');
ok(s.includes('apex.anatomy.custom.v1'),'build own saved');ok(s.includes('امتحان الأوعية'),'ready exams');
ok(s.includes('Français'),'languages');ok(s.includes("'5.228'"),'version');
console.log('astra-failures-v5228',n+'/'+n);
