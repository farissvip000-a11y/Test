import assert from 'node:assert';import fs from 'node:fs';
const s=fs.readFileSync('index.html','utf8');let n=0;const ok=(c,m)=>{assert(c,m);n++;};
// visual smoothness
ok(s.includes('fres=pow'),'fresnel rim');ok(s.includes('wrap=pow'),'wrap diffuse');
ok(s.includes('velYaw'),'camera inertia');ok(s.includes('zoomTarget'),'smooth zoom');
ok(s.includes('easeOutQuint'),'cinematic fly-to');ok(s.includes('prefers-reduced-motion'),'reduced motion respected');
// female honest HRA
ok(s.includes('10.48539/HBM352.BTSQ.586'),'HRA DOI');ok(s.includes('humanatlas.io/3d-reference-library'),'HRA source link');
// lab expansion
ok(s.includes('chapApps')&&s.includes('lessonApps')&&s.includes('motionApps'),'lab expanded entries');
// languages 38
ok(s.includes('38 لغة'),'38 languages');ok(s.includes('বাংলা'),'38th language present');
// two-voice podcast
ok(s.includes('بودكاست درس بصوتين'),'two-voice podcast');ok(s.includes('APEX-podcast-'),'transcript download');
ok(s.includes('speechSynthesis.resume'),'podcast resume');
// official-style exams
ok(s.includes('apex.exam.history.v1'),'exam history');ok(s.includes('المحاكاة الكبرى'),'grand mock');
ok(s.includes('لا امتحان رسمي منقول')||s.includes('ليست امتحانًا رسميًا منقولًا'),'honest exam label');
ok(s.includes("'5.231'"),'version');
console.log('astra-crush-v5231',n+'/'+n);
