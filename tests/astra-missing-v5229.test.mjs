import assert from 'node:assert';import fs from 'node:fs';
const s=fs.readFileSync('index.html','utf8');let n=0;const ok=(c,m)=>{assert(c,m);n++;};
ok(s.includes('function startChallengeHub'),'hub');ok(s.includes('apex.challenge.v1'),'streak saved');
ok(s.includes('سلسلة الدراسة'),'streak');ok(s.includes('streak-7'),'badges');ok(s.includes('لغز اليوم'),'daily puzzle');
ok(s.includes('an-focus-on'),'focus mode');ok(s.includes('مجموعة معلم'),'teacher groups');ok(s.includes('تقرير للمعلم'),'reports');
ok(s.includes('20 لغة'),'20 languages');ok(s.includes('sysApps'),'expanded lab');ok(s.includes("'5.229'"),'version');
ok(s.includes('HRA CC BY 4.0'),'female declared');console.log('astra-missing-v5229',n+'/'+n);
