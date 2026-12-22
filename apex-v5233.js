/* APEX v5.233 — remaining-failure hub. Arabic/English only.
   Honest scope: link-sync groups (not a cloud server), original exam-style
   questions (not copied official papers), real HRA female parts (not a
   complete openly-licensed female body). Everything autosaves locally. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.APEX233 = api;
  if (root && root.document) api.boot(root);
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const VERSION = '5.233';
  const SUBJECTS = [
    ['anatomy','التشريح','Anatomy','العلاقات والتعصيب والتطبيق السريري','Relations, innervation, clinical use'],
    ['physiology','علم وظائف الأعضاء','Physiology','الآليات والرسوم والتنظيم','Mechanisms, graphs, regulation'],
    ['biochemistry','الكيمياء الحيوية','Biochemistry','المسارات والإنزيمات والحالات','Pathways, enzymes, cases'],
    ['histology','علم الأنسجة','Histology','التعرف المجهري والوظيفة','Microscopic ID and function'],
    ['embryology','علم الأجنة','Embryology','الخط الزمني والعيوب الخلقية','Timeline and congenital defects'],
    ['pathology','علم الأمراض','Pathology','السبب والآلية والمظهر والمضاعفات','Cause, mechanism, morphology, complications'],
    ['pharmacology','علم الأدوية','Pharmacology','الآلية والاستعمال والآثار الجانبية','Mechanism, use, adverse effects'],
    ['microbiology','الأحياء الدقيقة','Microbiology','الكائن والتشخيص والعلاج','Organism, diagnosis, treatment'],
    ['immunology','علم المناعة','Immunology','الخلايا والوسائط وفرط الحساسية','Cells, mediators, hypersensitivity'],
    ['clinical','المهارات السريرية','Clinical skills','التاريخ والفحص والتواصل','History, examination, communication'],
    ['community','طب المجتمع','Community medicine','الوبائيات والوقاية والصحة العامة','Epidemiology, prevention, public health'],
    ['ethics','الأخلاقيات الطبية','Medical ethics','الموافقة والسرية واتخاذ القرار','Consent, confidentiality, decisions'],
    ['biostatistics','الإحصاء الحيوي','Biostatistics','التصميم والتحيز والاختبارات','Design, bias, statistical tests'],
    ['radiology','الأشعة','Radiology','التعرف على الصور والسلامة','Image recognition and safety']
  ].map(a=>({id:a[0],ar:a[1],en:a[2],focusAr:a[3],focusEn:a[4]}));
  const LAB_MODES = [
    ['recall','استرجاع','Recall'],['clinical','حالة سريرية','Clinical case'],['relations','علاقات','Relations'],
    ['neurovascular','عصبي وعائي','Neurovascular'],['trap','فخ امتحاني','Exam trap'],['table','جدول مقارنة','Comparison table'],
    ['cards','بطاقات سريعة','Rapid cards'],['identity','هوية ثلاثية','3D identity']
  ].map(a=>({id:a[0],ar:a[1],en:a[2]}));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const localDay=(d=new Date())=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
  const addDays=(day,n)=>{const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);return localDay(d);};
  const daysBetween=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/86400000);
  function planMath(remaining,days,cap=15){const studyDays=Math.max(1,days-2),required=remaining?Math.ceil(remaining/studyDays):0,quota=Math.min(cap,required),finishDays=quota?Math.ceil(remaining/quota):0;return{studyDays,required,quota,feasible:required<=cap,overflowDays:Math.max(0,finishDays-studyDays),finishDays};}
  function labCatalog(data){if(!data||!Array.isArray(data.chapters))return[];const out=[];for(const c of data.chapters)for(const m of LAB_MODES)out.push({id:'lab-'+c.chapter+'-'+m.id,chapter:c.chapter,mode:m.id,titleAr:m.ar+' — '+c.titleAr,titleEn:m.en+' — '+c.titleEn,pages:c.pages,lessonIds:c.lessonIds||[]});return out;}
  function tokens(s){return new Set(String(s||'').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').split(/\s+/).filter(w=>w.length>2));}
  function scoreAnswer(answer,expected){const a=tokens(answer),e=[...tokens(expected)];if(!e.length)return{score:0,hit:[],miss:[]};const hit=e.filter(w=>a.has(w));return{score:Math.round(100*hit.length/e.length),hit,miss:e.filter(w=>!a.has(w)).slice(0,12)};}
  function streakInfo(days,today=localDay(),shields=0){const set=new Set(days||[]);let cur=0,d=today,used=0;if(!set.has(d)&&!set.has(addDays(d,-1)))return{current:0,usedShields:0};if(!set.has(d))d=addDays(d,-1);while(true){if(set.has(d)){cur++;d=addDays(d,-1);}else if(used<shields&&set.has(addDays(d,-1))){used++;cur++;d=addDays(d,-1);}else break;}let best=0,run=0;for(const x of [...set].sort()){run=(run&&daysBetween(prev,x)===1)?run+1:1;best=Math.max(best,run);var prev=x;}return{current:cur,best:Math.max(best,cur),usedShields:used};}
  function encodePayload(obj){const s=JSON.stringify(obj);const b=typeof btoa!=='undefined'?btoa(unescape(encodeURIComponent(s))):Buffer.from(s,'utf8').toString('base64');return b.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
  function decodePayload(s){s=String(s||'').replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const raw=typeof atob!=='undefined'?decodeURIComponent(escape(atob(s))):Buffer.from(s,'base64').toString('utf8');return JSON.parse(raw);}
  function examBlueprint(mode){const B={university:{q:50,min:60,sections:5},ospe:{q:20,min:40,sections:20},viva:{q:12,min:24,sections:4},rapid:{q:25,min:20,sections:5},marathon:{q:100,min:120,sections:10}};return B[mode]||B.university;}

  /* v5.290 platform slice: offline honesty, 14-subject pipeline, Astra-close
     study engines. Pure + testable; no invented medical content anywhere:
     a subject with no source reports 0 lessons and status awaiting-source. */
  async function fetchJsonRetry(fetchFn,url,opts){opts=opts||{};const tries=Math.max(1,Math.min(4,opts.tries||3)),timeoutMs=opts.timeoutMs||8000;let last=null;
    for(let i=0;i<tries;i++){try{let ctrl=null,timer=null;const init={};if(typeof AbortController!=='undefined'){ctrl=new AbortController();init.signal=ctrl.signal;timer=setTimeout(()=>ctrl.abort(),timeoutMs);}
      const r=await fetchFn(url,init);if(timer)clearTimeout(timer);if(!r||!r.ok)throw new Error('HTTP '+((r&&r.status)||0)+' '+url);return await r.json();}
      catch(e){last=e;if(i<tries-1&&opts.delayMs!==0)await new Promise(res=>setTimeout(res,(opts.delayMs||400)*(i+1)));}}
    const err=new Error('تعذر تحميل البيانات بعد '+tries+' محاولات ('+url+'). إن كنت دون اتصال فهذا الملف لم يُحفظ على جهازك بعد — اتصل مرة واحدة ثم أعد المحاولة.');err.code='offline-missing';err.cause=last;throw err;}
  function offlineReadiness(entries,cachedUrls){const cached=new Set((cachedUrls||[]).map(u=>String(u).replace(/^\.\//,'')));const groups={};let ready=0;
    for(const e of entries||[]){const g=e.g||'optional';groups[g]=groups[g]||{total:0,present:0,missing:[]};groups[g].total++;
      if(cached.has(String(e.u).replace(/^\.\//,''))){groups[g].present++;ready++;}else groups[g].missing.push(e.u);}
    const cold=['shell','critical'].every(g=>!groups[g]||groups[g].missing.length===0);
    return{total:(entries||[]).length,present:ready,groups,coldStartReady:cold,
      anatomy:groups.anatomy?groups.anatomy.present+'/'+groups.anatomy.total:'0/0',
      noteAr:cold?'بداية باردة ممكنة: القشرة والحرج كاملان على الجهاز.':'بداية باردة غير مضمونة: ملفات حرجة ناقصة على الجهاز (انظر القائمة).'};}
  function validateSubjectPack(pack,subjectIds){const errs=[];if(!pack||typeof pack!=='object')return{ok:false,errors:['الحزمة ليست كائن JSON']};
    if(subjectIds&&!subjectIds.includes(pack.subjectId))errs.push('subjectId غير معروف: '+(pack.subjectId||'—'));
    if(!pack.source||!String(pack.source).trim())errs.push('source مفقود: لا محتوى بلا مصدر معلن');
    const lessons=Array.isArray(pack.lessons)?pack.lessons:[];if(!lessons.length)errs.push('lessons فارغة');
    lessons.forEach((l,i)=>{if(!l||!l.id||!(l.titleAr||l.titleEn))errs.push('درس '+(i+1)+': id/title مفقود');
      if(!Array.isArray(l.sections)||!l.sections.length)errs.push('درس '+(l&&l.id||i+1)+': sections فارغة');});
    const cards=lessons.reduce((a,l)=>a+((l.cards||[]).length),0),questions=lessons.reduce((a,l)=>a+((l.questions||[]).length),0);
    return{ok:!errs.length,errors:errs.slice(0,12),counts:{lessons:lessons.length,cards,questions}};}
  function subjectPipeline(subjects,sources){sources=sources||{};return(subjects||[]).map(s=>{const src=sources[s.id]||null;
    const lessons=src?src.lessons||0:0,cards=src?src.cards||0:0,questions=src?src.questions||0:0;
    const stages={source:!!src,lessons:lessons>0,cards:cards>0,questions:questions>0,exam:questions>=10,mastery:!!(src&&src.mastery!=null)};
    return{id:s.id,ar:s.ar,en:s.en,lessons,cards,questions,stages,
      stageCount:Object.values(stages).filter(Boolean).length,stageTotal:6,
      status:!src?'awaiting-source':lessons?'content-ready':'source-empty',
      statusAr:!src?'لا مصدر بعد — استورد حزمة المادة من مرجعك':lessons?'محتوى موجود من مصدر معلن':'مصدر بلا دروس'};});}
  function streakWeekly(days,today,goal){goal=clamp(goal||5,1,7);const set=new Set(days||[]);let done=0;
    for(let i=0;i<7;i++)if(set.has(addDays(today,-i)))done++;
    return{done,goal,remaining:Math.max(0,goal-done),pct:Math.round(100*Math.min(done,goal)/goal),
      atRisk:!set.has(today),noteAr:set.has(today)?'نشاط اليوم مسجل.':'لم يُسجل نشاط اليوم بعد — جلسة واحدة تحفظ السلسلة.'};}
  function focusPlan(totalMin){totalMin=clamp(Math.round(totalMin||50),10,240);const blocks=[];let left=totalMin;
    while(left>0){const work=Math.min(25,left);blocks.push({kind:'work',min:work});left-=work;if(left>0){const rest=Math.min(left>=25?5:left,5);blocks.push({kind:'break',min:rest});left-=rest;}}
    return{totalMin,blocks,workMin:blocks.filter(b=>b.kind==='work').reduce((a,b)=>a+b.min,0)};}
  function focusState(plan,startedAt,now){let acc=0;const elapsedMin=Math.max(0,(now-startedAt)/60000);
    for(let i=0;i<plan.blocks.length;i++){const b=plan.blocks[i];if(elapsedMin<acc+b.min)return{block:i,kind:b.kind,leftMin:Math.ceil(acc+b.min-elapsedMin),done:false};acc+=b.min;}
    return{block:plan.blocks.length,kind:'done',leftMin:0,done:true};}
  function masteryModel(ev){ev=ev||{};const parts=[['cards',ev.cards,0.4,ev.cardsN||0],['exam',ev.exam,0.4,ev.examN||0],['oral',ev.oral,0.2,ev.oralN||0]]
      .filter(p=>typeof p[1]==='number'&&isFinite(p[1]));
    if(!parts.length)return{pct:null,confidence:0,noteAr:'لا أدلة إتقان بعد — راجع بطاقات أو حل امتحانًا.'};
    const w=parts.reduce((a,p)=>a+p[2],0),pct=Math.round(100*parts.reduce((a,p)=>a+clamp(p[1],0,1)*p[2],0)/w);
    const n=parts.reduce((a,p)=>a+p[3],0),confidence=Math.round(100*(1-Math.exp(-n/30)));
    return{pct,confidence,evidence:n,sources:parts.map(p=>p[0]),
      noteAr:confidence<50?'تقدير أولي: الأدلة قليلة ('+n+') فالثقة '+confidence+'٪ فقط.':'ثقة '+confidence+'٪ من '+n+' دليلًا.'};}
  function examWeakPlan(byChapter,limit){return Object.entries(byChapter||{}).map(([c,v])=>({chapter:c,got:v[0],of:v[1],pct:v[1]?Math.round(100*v[0]/v[1]):0}))
    .filter(x=>x.of>0).sort((a,b)=>a.pct-b.pct||b.of-a.of).slice(0,limit||3)
    .map(x=>({...x,actionAr:'راجع فصل '+x.chapter+' ('+x.got+'/'+x.of+') ثم 10 أسئلة مركزة عليه.'}));}

  const api={VERSION,SUBJECTS,LAB_MODES,fetchJsonRetry,offlineReadiness,validateSubjectPack,subjectPipeline,streakWeekly,focusPlan,focusState,masteryModel,examWeakPlan,localDay,addDays,daysBetween,planMath,labCatalog,scoreAnswer,streakInfo,encodePayload,decodePayload,examBlueprint};

  api.boot=function(win){
    const doc=win.document; if(doc.getElementById('apex233-btn'))return;
    let lang='ar'; try{lang=localStorage.getItem('apex233.lang')||localStorage.getItem('apex.lower.lang')||((doc.documentElement.lang||'ar').startsWith('en')?'en':'ar');}catch(e){}
    if(lang!=='en')lang='ar';
    const L=(ar,en)=>lang==='ar'?ar:en;
    const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('apex233.'+k));return v==null?d:v;}catch(e){return d;}},set(k,v){try{localStorage.setItem('apex233.'+k,JSON.stringify(v));}catch(e){} markSaved();}};
    let data=null,dataPromise=null,installPrompt=null,lastFocus=null;
    win.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
    const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const el=(tag,cls,html)=>{const x=doc.createElement(tag);if(cls)x.className=cls;if(html!=null)x.innerHTML=html;return x;};
    const btn=(label,fn,cls)=>{const b=el('button','a233-btn '+(cls||''),esc(label));b.type='button';b.onclick=fn;return b;};
    function markSaved(){const s=doc.getElementById('a233-saved');if(s)s.textContent='✓ '+L('حُفظ تلقائيًا','Autosaved')+' '+new Date().toLocaleTimeString(lang==='ar'?'ar':'en',{hour:'2-digit',minute:'2-digit'});if(win.__apexAutosave)try{win.__apexAutosave('v5233');}catch(e){}}
    function loadData(){if(data)return Promise.resolve(data);if(!dataPromise)dataPromise=fetchJsonRetry(fetch,'./anatomy/lower-limb.json',{tries:3,timeoutMs:8000}).then(d=>data=d).catch(e=>{dataPromise=null;throw e;});return dataPromise;}
    function activity(kind){const days=store.get('activityDays',[]),today=localDay();if(!days.includes(today)){days.push(today);store.set('activityDays',days.slice(-400));}const log=store.get('activityLog',[]);log.push({kind,day:today,ts:Date.now()});store.set('activityLog',log.slice(-300));}
    const overlay=el('div','a233-overlay');overlay.id='apex233-overlay';overlay.hidden=true;
    overlay.innerHTML=`<div class="a233-sheet" role="dialog" aria-modal="true" aria-label="APEX ${VERSION}">
      <header class="a233-head"><div><b>⚡ ${L('مركز التفوق','Excellence hub')} · v${VERSION}</b><small id="a233-saved">✓ ${L('حفظ تلقائي على الجهاز','Autosave on device')}</small></div>
      <div class="a233-headbtns"><button type="button" class="a233-btn" id="a233-lang">${lang==='ar'?'English':'العربية'}</button><button type="button" class="a233-btn" id="a233-close" aria-label="${L('إغلاق','Close')}">✕</button></div></header>
      <nav class="a233-tabs" id="a233-tabs"></nav><main class="a233-main" id="a233-main" tabindex="-1"></main></div>`;
    const launch=btn('⚡ '+L('التفوق','Excellence'),openHub,'a233-launch');launch.id='apex233-btn';launch.setAttribute('aria-haspopup','dialog');
    doc.body.append(overlay,launch);
    const main=overlay.querySelector('#a233-main'),tabs=overlay.querySelector('#a233-tabs');
    const TABS=[['home','🏠 '+L('نظرة','Overview')],['plan','🎯 '+L('خطة امتحان','Exam plan')],['oral','🎙 '+L('شفوي','Oral')],['snap','📸 Snap'],['streak','🔥 Streak'],['groups','👥 '+L('مجموعات','Groups')],['builder','🛠 '+L('اصنع تطبيقك','Build yours')],['female','♀ '+L('الأنثى','Female')],['lab','🧪 '+L('مختبر 168','Lab 168')],['exams','📝 '+L('امتحانات','Exams')],['subjects','📚 '+L('14 مادة','14 subjects')],['install','📱 '+L('تثبيت ومتاجر','Install & stores')],['quality','✨ '+L('تصميم وأداء','Design & speed')]];
    TABS.forEach(([id,label])=>{const b=btn(label,()=>show(id));b.dataset.tab=id;tabs.append(b);});
    function openHub(){lastFocus=doc.activeElement;overlay.hidden=false;doc.body.classList.add('a233-open');show(store.get('tab','home'));main.focus();}
    function closeHub(){overlay.hidden=true;doc.body.classList.remove('a233-open');if(lastFocus&&lastFocus.focus)lastFocus.focus();}
    overlay.querySelector('#a233-close').onclick=closeHub;
    overlay.addEventListener('click',e=>{if(e.target===overlay)closeHub();});
    doc.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();overlay.hidden?openHub():closeHub();}if(e.key==='Escape'&&!overlay.hidden)closeHub();});
    overlay.querySelector('#a233-lang').onclick=()=>{try{localStorage.setItem('apex233.lang',lang==='ar'?'en':'ar');}catch(e){}location.reload();};
    function show(id){store.set('tab',id);tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.tab===id));main.innerHTML='<p class="a233-muted">'+L('جارٍ التحميل…','Loading…')+'</p>';Promise.resolve().then(()=>({home,plan,oral,snap,streak,groups,builder,female,lab,exams,subjects,install,quality}[id]||home)()).catch(e=>{main.innerHTML='';const box=el('div');box.append(el('p','',esc(e&&e.message||L('تعذر التحميل.','Load failed.'))),btn('↻ '+L('أعد المحاولة','Retry'),()=>show(id),'pri'));main.append(card(L('تعذر فتح هذا القسم','Could not open this section'),box));});}
    function card(title,body){const c=el('section','a233-card');c.append(el('h3','',esc(title)));if(typeof body==='string')c.insertAdjacentHTML('beforeend',body);else if(body)c.append(body);return c;}
    function note(t){return `<p class="a233-note">${esc(t)}</p>`;}
    function download(name,text,type='text/plain'){const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
    async function shareText(title,text){if(navigator.share){try{await navigator.share({title,text});return;}catch(e){}}try{await navigator.clipboard.writeText(text);alert(L('نُسخ للمشاركة','Copied for sharing'));}catch(e){prompt(L('انسخ','Copy'),text);}}
    function lessonTitle(l){return l.id+' · '+(lang==='ar'?l.titleAr:l.titleEn)+' · p.'+l.pages;}
    function weakLessons(d,n=12){let prog={};try{prog=JSON.parse(localStorage.getItem('apex.lower.progress.v2')||'{}').lessons||{};}catch(e){}return [...d.lessons].sort((a,b)=>((prog[a.id]&&prog[a.id].mastery)||0)-((prog[b.id]&&prog[b.id].mastery)||0)).slice(0,n);}

    async function home(){const d=await loadData().catch(()=>null);const days=store.get('activityDays',[]),si=streakInfo(days,localDay(),store.get('shields',1));
      main.innerHTML='';main.append(card(L('كل بنود الفشل الباقية في مكان واحد','Every remaining failure item in one place'),
      `<div class="a233-grid">${[['🎯',L('خطة بجدوى صريحة','Feasible plan'),'plan'],['🎙',L('شفوي بتقييم نصي','Scored oral'),'oral'],['📸','Snap & Solve','snap'],['🔥','Streak '+si.current,'streak'],['👥',L('مجموعات برابط','Link groups'),'groups'],['🛠',L('اصنع تطبيقك','Build yours'),'builder'],['♀','HRA 62','female'],['🧪',L('مختبر 168','Lab 168'),'lab'],['📝',L('محاكاة رسمية النمط','Official-style exams'),'exams'],['📚',L('14 مادة','14 subjects'),'subjects'],['📱',L('تثبيت PWA','Install PWA'),'install'],['✨',L('نعومة وتصميم','Smooth design'),'quality']].map(x=>`<button type="button" class="a233-tile" data-go="${x[2]}"><span>${x[0]}</span>${esc(x[1])}</button>`).join('')}</div>`+
      note(d?L(`البيانات: ${d.lessons.length} درسًا، ${d.chapters.length} فصلًا، مختبر ${labCatalog(d).length} تطبيقًا مميزًا. الحفظ تلقائي بعد أول فتح.` ,`Data: ${d.lessons.length} lessons, ${d.chapters.length} chapters, ${labCatalog(d).length} distinct lab apps. Autosave after first open.`):L('تعذر تحميل بيانات الطرف السفلي؛ بقية الأدوات تعمل.','Lower-limb data failed to load; other tools still work.'))));
      main.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));}

    async function plan(){const d=await loadData();const saved=store.get('plan',{date:'',minutes:90,cap:15,subject:'anatomy',done:{}});
      main.innerHTML='';const form=el('div','a233-form');
      form.innerHTML=`<label>${L('تاريخ الامتحان','Exam date')}<input type="date" id="p-date" value="${esc(saved.date)}"></label>
      <label>${L('دقائق يوميًا','Minutes/day')}<input type="number" id="p-min" min="15" max="600" value="${saved.minutes}"></label>
      <label>${L('أقصى دروس يوميًا','Max lessons/day')}<input type="number" id="p-cap" min="1" max="40" value="${saved.cap}"></label>
      <label>${L('المادة','Subject')}<select id="p-sub">${SUBJECTS.map(s=>`<option value="${s.id}" ${s.id===saved.subject?'selected':''}>${esc(lang==='ar'?s.ar:s.en)}</option>`).join('')}</select></label>`;
      const out=el('div');const render=()=>{const date=form.querySelector('#p-date').value,minutes=+form.querySelector('#p-min').value||90,cap=clamp(+form.querySelector('#p-cap').value||15,1,40),subject=form.querySelector('#p-sub').value;
        store.set('plan',{date,minutes,cap,subject,done:saved.done||{}});if(!date){out.innerHTML=note(L('اختر التاريخ لتظهر الجدوى والخطة اليومية.','Pick a date for feasibility and the daily plan.'));return;}
        const days=daysBetween(localDay(),date),remaining=d.lessons.length,pm=planMath(remaining,Math.max(0,days),cap),per=Math.max(5,Math.round(minutes/Math.max(1,pm.quota)));
        const weak=weakLessons(d,Math.min(remaining,pm.quota*7));let html=`<p><b>${L('متبقي','Days left')}: ${days}</b> · ${L('أيام دراسة','Study days')}: ${pm.studyDays} · ${L('المطلوب','Required')}: ${pm.required}/${L('يوم','day')} · ${L('حصتك','Your quota')}: ${pm.quota} · ~${per} ${L('دقيقة/درس','min/lesson')}</p>`;
        html+=pm.feasible?note('✅ '+L('الخطة ممكنة ضمن حصتك، وآخر يومين للمحاكاة والتهدئة.','Feasible within your quota; last 2 days are mocks/taper.')):note('⚠ '+L(`غير ممكنة بهذه الحصة: ستنتهي بعد الامتحان بنحو ${pm.overflowDays} يوم. زد الحصة أو قلّص النطاق للأضعف فقط.` ,`Not feasible at this quota: finishes about ${pm.overflowDays} days after the exam. Raise the quota or narrow scope to weakest topics.`));
        for(let i=0;i<Math.min(7,pm.studyDays);i++){const day=addDays(localDay(),i),slice=weak.slice(i*pm.quota,(i+1)*pm.quota);html+=`<h4>${day}</h4>`+slice.map(l=>`<label class="a233-check"><input type="checkbox" data-done="${esc(day+':'+l.id)}" ${(saved.done||{})[day+':'+l.id]?'checked':''}> ${esc(lessonTitle(l))}</label>`).join('');}
        out.innerHTML=html;out.querySelectorAll('[data-done]').forEach(cb=>cb.onchange=()=>{saved.done=saved.done||{};saved.done[cb.dataset.done]=cb.checked;store.set('plan',{date,minutes,cap,subject,done:saved.done});if(cb.checked)activity('plan');});
        const exp=btn('⬇ '+L('تصدير الخطة','Export plan'),()=>download('apex-exam-plan.txt',out.innerText));out.append(exp);};
      form.querySelectorAll('input,select').forEach(x=>x.onchange=render);main.append(card(L('خطة امتحان بجدوى صريحة','Exam plan with explicit feasibility'),form),card(L('المعاينة 7 أيام','7-day preview'),out));render();}

    async function oral(){const d=await loadData();const lessons=weakLessons(d,12);let i=0,revealed=false,hints=0;
      main.innerHTML='';const box=el('div');main.append(card(L('امتحان شفوي — 12 درسًا مختلفًا','Oral exam — 12 different lessons'),box));
      const draw=()=>{const l=lessons[i%lessons.length],c=l.cards[0],expected=lang==='ar'?c.backAr:c.backEn;revealed=false;hints=0;
        box.innerHTML=`<p class="a233-muted">${i+1}/12 · ${esc(lessonTitle(l))}</p><h4>${esc(lang==='ar'?c.frontAr:c.frontEn)}</h4>
        <textarea id="o-ans" rows="4" placeholder="${L('اكتب أو انطق إجابتك','Type or speak your answer')}"></textarea><div class="a233-row"></div><div id="o-out"></div>`;
        const row=box.querySelector('.a233-row'),out=box.querySelector('#o-out'),ans=box.querySelector('#o-ans');
        row.append(btn('🔊 '+L('اقرأ السؤال','Read question'),()=>{try{const u=new SpeechSynthesisUtterance(lang==='ar'?c.frontAr:c.frontEn);u.lang=lang==='ar'?'ar-SA':'en-US';speechSynthesis.speak(u);}catch(e){}}),
        btn('🎙 '+L('أجب صوتيًا','Speak answer'),()=>{const SR=win.SpeechRecognition||win.webkitSpeechRecognition;if(!SR){out.innerHTML=note(L('التعرف الصوتي غير متاح في هذا المتصفح؛ اكتب الإجابة.','Speech recognition unavailable here; type instead.'));return;}const r=new SR();r.lang=lang==='ar'?'ar-SA':'en-US';r.interimResults=true;r.onresult=e=>{ans.value=[...e.results].map(x=>x[0].transcript).join(' ');};r.onerror=e=>{out.innerHTML=note(L('فشل التعرف الصوتي: ','Speech failed: ')+e.error);};r.start();}),
        btn(L('تلميح','Hint'),()=>{const secs=l.sections.filter(s=>!['objectives'].includes(s.key));const s=secs[Math.min(hints++,secs.length-1)];out.innerHTML=note((lang==='ar'?s.titleAr:s.titleEn)+': '+String(lang==='ar'?s.ar:s.en).slice(0,180)+'…');}),
        btn(L('قيّم إجابتي','Score me'),()=>{const r=scoreAnswer(ans.value,expected);const cap=revealed?50:hints?Math.max(60,100-hints*10):100;const score=Math.min(r.score,cap);out.innerHTML=`<p><b>${score}%</b> · ${L('غطيت','Covered')}: ${esc(r.hit.slice(0,10).join('، ')||'—')}</p><p>${L('ناقص','Missing')}: ${esc(r.miss.join('، ')||'—')}</p>`;const hist=store.get('oralHistory',[]);hist.push({lesson:l.id,score,day:localDay(),answer:ans.value.slice(0,500)});store.set('oralHistory',hist.slice(-100));activity('oral');}),
        btn(L('اكشف النموذج','Reveal model'),()=>{revealed=true;out.innerHTML=note(expected);}),
        btn(L('التالي ←','Next →'),()=>{i++;draw();},'pri'));};
      draw();}

    async function snap(){const d=await loadData().catch(()=>null);main.innerHTML='';const box=el('div');
      box.innerHTML=`<label class="a233-file">📷 ${L('صوّر أو اختر صورة سؤال/تشريح','Photograph or choose a question/anatomy image')}<input type="file" accept="image/*" capture="environment" id="s-file"></label>
      <div class="a233-snapwrap"><img id="s-img" alt="" hidden><div id="s-points"></div></div>
      <div class="a233-row"><button type="button" class="a233-btn" id="s-rot">↻ ${L('تدوير','Rotate')}</button><button type="button" class="a233-btn" id="s-zoom">🔍 +</button><button type="button" class="a233-btn" id="s-contrast">◐ ${L('تباين','Contrast')}</button></div>
      <label>${L('اربطها بدرس مرجعي','Link to a reference lesson')}<input id="s-search" type="search" placeholder="${L('ابحث عربي/إنجليزي','Search Arabic/English')}"></label><div id="s-lessons"></div><div id="s-out"></div>`;
      main.append(card('Snap & Solve',box));let rot=0,zoom=1,contrast=1,thumb='';
      const img=box.querySelector('#s-img'),points=box.querySelector('#s-points');
      const paint=()=>{img.style.transform=`rotate(${rot}deg) scale(${zoom})`;img.style.filter=`contrast(${contrast})`;};
      box.querySelector('#s-rot').onclick=()=>{rot=(rot+90)%360;paint();};box.querySelector('#s-zoom').onclick=()=>{zoom=zoom>=2?1:zoom+.25;paint();};box.querySelector('#s-contrast').onclick=()=>{contrast=contrast>=1.6?1:contrast+.2;paint();};
      box.querySelector('#s-file').onchange=e=>{const f=e.target.files[0];if(!f)return;const url=URL.createObjectURL(f);img.src=url;img.hidden=false;points.innerHTML='';
        const im=new Image();im.onload=()=>{const cv=doc.createElement('canvas'),scale=Math.min(1,480/im.width);cv.width=im.width*scale;cv.height=im.height*scale;cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);thumb=cv.toDataURL('image/jpeg',.72);};im.src=url;};
      img.onclick=e=>{const r=img.getBoundingClientRect(),x=Math.round(100*(e.clientX-r.left)/r.width),y=Math.round(100*(e.clientY-r.top)/r.height);const p=el('span','a233-point',String(points.children.length+1));p.style.left=x+'%';p.style.top=y+'%';points.append(p);};
      const renderLessons=q=>{const list=d?d.lessons.filter(l=>!q||(l.titleAr+' '+l.titleEn+' '+l.id).toLowerCase().includes(q.toLowerCase())).slice(0,8):[];
        box.querySelector('#s-lessons').innerHTML=list.map(l=>`<button type="button" class="a233-list" data-lesson="${l.id}">${esc(lessonTitle(l))}</button>`).join('')||note(L('لا درس مطابق؛ جرّب كلمة أخرى.','No matching lesson; try another word.'));
        box.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{const l=d.lessons.find(x=>x.id===b.dataset.lesson);const qs=l.questions.map(q=>lang==='ar'?q.qAr:q.qEn);
          box.querySelector('#s-out').innerHTML=`<h4>${esc(lessonTitle(l))}</h4>`+qs.map(q=>`<p>• ${esc(q)}</p>`).join('')+note(L('حُلّت بربط الصورة بدرس مرجعك وصفحته، بلا تخمين هوية من الصورة.','Solved by linking the image to your reference lesson/page, without guessing identity from pixels.'));
          const log=store.get('snaps',[]);log.unshift({lesson:l.id,day:localDay(),thumb,points:points.children.length});store.set('snaps',log.slice(0,30));activity('snap');});};
      box.querySelector('#s-search').oninput=e=>renderLessons(e.target.value);renderLessons('');
      const old=store.get('snaps',[]);if(old.length)main.append(card(L('لقطات محفوظة','Saved snaps'),old.slice(0,10).map(s=>`<p>${esc(s.day)} · ${esc(s.lesson)} · ${s.points} ${L('نقاط','points')}</p>`).join('')));}

    function streak(){const days=store.get('activityDays',[]),shields=store.get('shields',1),si=streakInfo(days,localDay(),shields);
      main.innerHTML='';let cal='';for(let i=69;i>=0;i--){const day=addDays(localDay(),-i);cal+=`<span class="a233-day ${days.includes(day)?'on':''}" title="${day}">${day.slice(8)}</span>`;}
      const box=el('div',null,`<p class="a233-big">🔥 ${si.current} · ${L('الأفضل','Best')} ${si.best} · 🛡 ${shields}</p><div class="a233-cal">${cal}</div>
      <label>${L('هدف أسبوعي (أيام)','Weekly goal (days)')}<input type="number" id="st-goal" min="1" max="7" value="${store.get('weeklyGoal',5)}"></label>`);
      box.append(btn(L('سجّل نشاط دراسة حقيقي الآن','Log a real study activity now'),()=>{activity('manual-study');streak();},'pri'));
      box.querySelector('#st-goal').onchange=e=>store.set('weeklyGoal',clamp(+e.target.value||5,1,7));
      const wk=streakWeekly(days,localDay(),store.get('weeklyGoal',5));
      const fbox=el('div',null,`<p>${L('هذا الأسبوع','This week')}: <b>${wk.done}/${wk.goal}</b> (${wk.pct}٪) · ${esc(lang==='ar'?wk.noteAr:wk.done+'/'+wk.goal)}</p><p id="f-state"></p>`);
      fbox.append(btn('🎯 Focus 50'+L('د','m'),()=>{const plan=focusPlan(50),st=Date.now();store.set('focus',{plan,startedAt:st});activity('focus');
        const tick=()=>{const f=store.get('focus',null),o=fbox.querySelector('#f-state');if(!f||!o)return;const fs=focusState(f.plan,f.startedAt,Date.now());
          o.textContent=fs.done?L('انتهت جلسة التركيز ✓','Focus session done ✓'):(fs.kind==='work'?L('تركيز','Focus'):L('استراحة','Break'))+' · '+fs.leftMin+' '+L('دقيقة متبقية','min left');
          if(!fs.done)setTimeout(tick,15000);};tick();},'pri'));
      main.append(card('Streak — '+L('تاريخ محلي واحد','one local-day source'),box),card('🎯 Focus + '+L('هدف أسبوعي','weekly goal'),fbox),card(L('شارات','Badges'),[['🌱',1],['🔥',3],['⚡',7],['🏆',30]].map(x=>`<p>${x[0]} ${x[1]} ${L('أيام','days')} ${si.best>=x[1]?'✓':'—'}</p>`).join('')));}

    function groups(){let gs=store.get('groups',[]);main.innerHTML='';const box=el('div');
      box.innerHTML=`<div class="a233-form"><label>${L('اسم المجموعة','Group name')}<input id="g-name"></label><label>${L('اسمك','Your name')}<input id="g-me"></label><label>${L('المهمة','Assignment')}<input id="g-task" placeholder="${L('مثال: درس 14.4 + 10 أسئلة','e.g. lesson 14.4 + 10 questions')}"></label></div><div class="a233-row"></div><div id="g-list"></div>`;
      const render=()=>{box.querySelector('#g-list').innerHTML=gs.map((g,i)=>`<div class="a233-group"><b>${esc(g.name)}</b> · ${esc(g.code)}<p>${esc(g.task||'')}</p><p>${(g.members||[]).map(m=>esc(m.name)+' '+(m.done?'✓':'…')).join(' · ')}</p>
        <div class="a233-row"><button type="button" class="a233-btn" data-share="${i}">🔗 ${L('رابط دعوة/مزامنة','Invite/sync link')}</button><button type="button" class="a233-btn" data-done="${i}">✓ ${L('أنجزت مهمتي','I finished')}</button><button type="button" class="a233-btn" data-del="${i}">🗑</button></div></div>`).join('')||note(L('لا مجموعات بعد.','No groups yet.'));
        box.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>{const g=gs[+b.dataset.share];const url=location.href.split('#')[0]+'#apex-group='+encodePayload(g);shareText(g.name,url);});
        box.querySelectorAll('[data-done]').forEach(b=>b.onclick=()=>{const g=gs[+b.dataset.done],me=box.querySelector('#g-me').value.trim()||L('أنا','Me');let m=g.members.find(x=>x.name===me);if(!m){m={name:me};g.members.push(m);}m.done=true;m.day=localDay();store.set('groups',gs);activity('group');render();});
        box.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{gs.splice(+b.dataset.del,1);store.set('groups',gs);render();});};
      box.querySelector('.a233-row').append(btn(L('أنشئ مجموعة','Create group'),()=>{const name=box.querySelector('#g-name').value.trim();if(!name)return;gs.unshift({name,code:'APX-'+Math.random().toString(36).slice(2,7).toUpperCase(),task:box.querySelector('#g-task').value.trim(),members:[{name:box.querySelector('#g-me').value.trim()||L('أنا','Me'),done:false}]});store.set('groups',gs);render();},'pri'),
      btn(L('استورد JSON','Import JSON'),()=>{const t=prompt('JSON');if(!t)return;try{const v=JSON.parse(t);gs=Array.isArray(v)?v:[v];store.set('groups',gs);render();}catch(e){alert(L('JSON غير صالح','Invalid JSON'));}}),
      btn(L('صدّر JSON','Export JSON'),()=>download('apex-groups.json',JSON.stringify(gs,null,2),'application/json')));
      main.append(card(L('مجموعات برابط مزامنة','Link-sync groups'),box),card(L('حد الصدق','Honesty limit'),note(L('الدعوة والتقدم ينتقلان برابط/ملف يشاركه المستخدم؛ لا ندّعي خادمًا سحابيًا حيًا داخل هذه الأداة.','Invites/progress travel by a user-shared link/file; this tool does not claim a live cloud server.'))));render();}

    async function builder(){const d=await loadData();let apps=store.get('builtApps',[]);main.innerHTML='';const box=el('div');
      box.innerHTML=`<div class="a233-form"><label>${L('اسم التطبيق','App name')}<input id="b-name"></label><label>${L('الهدف','Goal')}<input id="b-goal"></label>
      <label>${L('النوع','Type')}<select id="b-type">${[['quiz',L('اختبار','Quiz')],['cards',L('بطاقات','Cards')],['oral',L('شفوي','Oral')],['case',L('حالة','Case')],['lab',L('مختبر','Lab')]].map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('')}</select></label>
      <label>${L('ابحث في 142 درسًا','Search 142 lessons')}<input id="b-search" type="search"></label><label>${L('الدرس','Lesson')}<select id="b-lesson"></select></label></div><div class="a233-row"></div><div id="b-list"></div><div id="b-run"></div>`;
      const sel=box.querySelector('#b-lesson');const fill=q=>{sel.innerHTML=d.lessons.filter(l=>!q||(l.titleAr+' '+l.titleEn+' '+l.id).toLowerCase().includes(q.toLowerCase())).map(l=>`<option value="${l.id}">${esc(lessonTitle(l))}</option>`).join('');};fill('');
      box.querySelector('#b-search').oninput=e=>fill(e.target.value);
      const run=a=>{const l=d.lessons.find(x=>x.id===a.lessonId);if(!l){alert(L('الدرس غير موجود','Lesson not found'));return;}const out=box.querySelector('#b-run');
        const content=a.type==='cards'?l.cards.map(c=>`<p><b>${esc(lang==='ar'?c.frontAr:c.frontEn)}</b><br>${esc(lang==='ar'?c.backAr:c.backEn)}</p>`).join('')
        :a.type==='oral'?`<p>${esc(lang==='ar'?l.cards[0].frontAr:l.cards[0].frontEn)}</p><textarea rows="3"></textarea>`
        :a.type==='case'?`<p>${esc(String(lang==='ar'?(l.sections.find(s=>s.key==='clinical')||{}).ar:(l.sections.find(s=>s.key==='clinical')||{}).en||''))}</p>`
        :l.questions.map(q=>`<p><b>${esc(lang==='ar'?q.qAr:q.qEn)}</b></p>`+(lang==='ar'?q.optionsAr:q.optionsEn).map(o=>`<label class="a233-check"><input type="radio" name="${a.id}"> ${esc(o)}</label>`).join('')).join('');
        out.innerHTML=`<h4>${esc(a.name)} — ${esc(a.goal||'')}</h4><p class="a233-muted">${esc(lessonTitle(l))}</p>${content}`;activity('builder');};
      const render=()=>{box.querySelector('#b-list').innerHTML=apps.map((a,i)=>`<div class="a233-group"><b>${esc(a.name)}</b> · ${esc(a.type)} · ${esc(a.lessonId)}<div class="a233-row">
        <button type="button" class="a233-btn" data-run="${i}">▶ ${L('شغّل','Run')}</button><button type="button" class="a233-btn" data-dup="${i}">⧉</button>
        <button type="button" class="a233-btn" data-html="${i}">⬇ HTML</button><button type="button" class="a233-btn" data-del="${i}">🗑</button></div></div>`).join('')||note(L('لا تطبيقات بعد.','No apps yet.'));
        box.querySelectorAll('[data-run]').forEach(b=>b.onclick=()=>run(apps[+b.dataset.run]));
        box.querySelectorAll('[data-dup]').forEach(b=>b.onclick=()=>{apps.unshift({...apps[+b.dataset.dup],id:'app'+Date.now(),name:apps[+b.dataset.dup].name+' copy'});store.set('builtApps',apps);render();});
        box.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{apps.splice(+b.dataset.del,1);store.set('builtApps',apps);render();});
        box.querySelectorAll('[data-html]').forEach(b=>b.onclick=()=>{const a=apps[+b.dataset.html],l=d.lessons.find(x=>x.id===a.lessonId);download(a.name.replace(/\W+/g,'-')+'.html',`<!doctype html><meta charset=utf-8><title>${esc(a.name)}</title><h1>${esc(a.name)}</h1><p>${esc(a.goal||'')}</p><h2>${esc(l?lessonTitle(l):a.lessonId)}</h2>${l?l.questions.map(q=>'<p>'+esc(lang==='ar'?q.qAr:q.qEn)+'</p>').join(''):''}`,'text/html');});};
      box.querySelector('.a233-row').append(btn(L('ابنِ التطبيق','Build app'),()=>{const name=box.querySelector('#b-name').value.trim();if(!name||!sel.value)return;apps.unshift({id:'app'+Date.now(),name,goal:box.querySelector('#b-goal').value.trim(),type:box.querySelector('#b-type').value,lessonId:sel.value});apps=apps.slice(0,60);store.set('builtApps',apps);render();},'pri'),
      btn(L('استورد JSON','Import JSON'),()=>{const t=prompt('JSON');if(!t)return;try{const v=JSON.parse(t),arr=Array.isArray(v)?v:[v];const bad=arr.filter(a=>!d.lessons.some(l=>l.id===a.lessonId));if(bad.length){alert(L('رُفض: درس غير موجود ','Rejected: unknown lesson ')+bad[0].lessonId);return;}apps=[...arr,...apps].slice(0,60);store.set('builtApps',apps);render();}catch(e){alert(L('JSON غير صالح','Invalid JSON'));}}));
      main.append(card(L('اصنع تطبيقك من درسك المختار فعلًا','Build yours from your actually chosen lesson'),box));render();}

    async function female(){main.innerHTML='';let audit=null;try{audit=await fetch('./anatomy/female-hra-audit.json').then(r=>r.json());}catch(e){}
      const names=audit&&audit.packs&&audit.packs[0]?audit.packs[0].names:[];
      const groupsDef=[['mammary',/mammary|nipple|areola|lactiferous|suspensory_ligaments_[LR]/],['uterus',/uterus|uterine|cervix|vagina|pouch/],['ovary-tube',/ovary|ovarian|mesovarium|uterine_tube|ampulla|fibria|infundibulum|ostium/],['ligaments-vessels',/ligament|artery|vein/],['pelvis',/sacrum|coccyx|pubis|ilium|ischium/]];
      const rows=groupsDef.map(([k,re])=>[k,names.filter(n=>re.test(n)).length]);
      main.append(card('♀ HRA — '+names.length+' '+L('جزءًا أنثويًا حقيقيًا','real female parts'),
      `<div class="a233-grid">${rows.map(r=>`<div class="a233-stat"><b>${r[1]}</b><span>${esc(r[0])}</span></div>`).join('')}</div>`+
      note(audit?(lang==='ar'?audit.scopeAr:audit.scopeEn):L('تعذر تحميل تدقيق HRA.','HRA audit failed to load.'))+
      note(L('المصدر: Human Reference Atlas/HuBMAP CC BY 4.0، DOI 10.48539/HBM352.BTSQ.586. افتح نظام ♀ الأنثى في التشريح لعرضها ثلاثيًا؛ تُنزّل مرة ثم تُحفظ تلقائيًا.','Source: Human Reference Atlas/HuBMAP CC BY 4.0, DOI 10.48539/HBM352.BTSQ.586. Open the ♀ Female system in Anatomy for 3D; downloads once, then autosaves.'))+
      `<input type="search" id="f-search" placeholder="${L('ابحث في الأجزاء الـ62','Search the 62 parts')}"><div id="f-list"></div>`));
      const list=main.querySelector('#f-list'),render=q=>{list.innerHTML=names.filter(n=>!q||n.toLowerCase().includes(q.toLowerCase())).map(n=>`<p class="a233-list">${esc(n.replace(/^VH_F_/,'').replace(/_/g,' '))}</p>`).join('');};
      main.querySelector('#f-search').oninput=e=>render(e.target.value);render('');}

    async function lab(){const d=await loadData(),catalog=labCatalog(d),done=store.get('labDone',{});main.innerHTML='';const box=el('div');
      box.innerHTML=`<p><b>${catalog.length}</b> ${L('تطبيقًا مميزًا = 21 فصلًا × 8 أهداف/نتائج مختلفة','distinct apps = 21 chapters × 8 different objectives/outcomes')} · ✓ ${Object.keys(done).length}</p>
      <input type="search" id="l-search" placeholder="${L('ابحث في المختبر','Search lab')}"><div id="l-grid" class="a233-grid"></div><div id="l-run"></div>`;
      main.append(card(L('مختبر طبي 168','Medical lab 168'),box));
      const run=app=>{const lessons=app.lessonIds.map(id=>d.lessons.find(l=>l.id===id)).filter(Boolean);const l=lessons[(done[app.id]||0)%lessons.length];const secKey={relations:'relations',neurovascular:'neurovascular',clinical:'clinical',trap:'trap'}[app.mode];const sec=l.sections.find(s=>s.key===secKey);
        let body='';if(app.mode==='cards')body=l.cards.map(c=>`<p><b>${esc(lang==='ar'?c.frontAr:c.frontEn)}</b><br>${esc(lang==='ar'?c.backAr:c.backEn)}</p>`).join('');
        else if(app.mode==='table')body='<table class="a233-table">'+(lang==='ar'?l.table.rowsAr:l.table.rowsEn).map(r=>'<tr>'+r.map(c=>`<td>${esc(c)}</td>`).join('')+'</tr>').join('')+'</table>';
        else if(app.mode==='identity')body=l.structures3d.map(s=>`<p>${esc(s.en)} · ${esc(s.elementId)} · ${esc(s.status)}</p>`).join('')||note(L('لا هوية 3D لهذا الدرس.','No 3D identity for this lesson.'));
        else if(sec)body=`<p>${esc(lang==='ar'?sec.ar:sec.en)}</p>`;
        else body=l.questions.map(q=>`<p><b>${esc(lang==='ar'?q.qAr:q.qEn)}</b></p>`+(lang==='ar'?q.optionsAr:q.optionsEn).map(o=>`<label class="a233-check"><input type="radio" name="labq"> ${esc(o)}</label>`).join('')).join('');
        box.querySelector('#l-run').innerHTML=`<h4>${esc(lang==='ar'?app.titleAr:app.titleEn)}</h4><p class="a233-muted">${esc(lessonTitle(l))}</p>${body}`;
        const b=btn('✓ '+L('أكملت هذا التطبيق','Completed this app'),()=>{done[app.id]=(done[app.id]||0)+1;store.set('labDone',done);activity('lab');lab();},'pri');box.querySelector('#l-run').append(b);};
      const render=q=>{box.querySelector('#l-grid').innerHTML=catalog.filter(a=>!q||(a.titleAr+' '+a.titleEn).toLowerCase().includes(q.toLowerCase())).map(a=>`<button type="button" class="a233-tile" data-lab="${a.id}"><span>${done[a.id]?'✓':'🧪'}</span>${esc(lang==='ar'?a.titleAr:a.titleEn)}</button>`).join('');
        box.querySelectorAll('[data-lab]').forEach(b=>b.onclick=()=>run(catalog.find(a=>a.id===b.dataset.lab)));};
      box.querySelector('#l-search').oninput=e=>render(e.target.value);render('');}

    async function exams(){const d=await loadData();main.innerHTML='';const box=el('div');
      box.innerHTML=`<label>${L('نمط الامتحان','Exam style')}<select id="e-mode">
      <option value="university">${L('جامعي شامل','University comprehensive')}</option><option value="ospe">OSPE</option><option value="viva">Viva</option>
      <option value="rapid">${L('سريع','Rapid')}</option><option value="marathon">${L('ماراثون','Marathon')}</option></select></label>
      <div class="a233-row"></div><div id="e-run"></div>`;
      main.append(card(L('محاكاة بنمط رسمي — أسئلة أصلية من مرجعك','Official-style simulation — original questions from your reference'),box),
      card(L('حد الصدق','Honesty limit'),note(L('لا ننسخ أوراق امتحانات رسمية محمية؛ النمط والمخطط والتوقيت والتحليل رسمية الأسلوب، والأسئلة من مادتك. Viva تقييم ذاتي بعد كشف النموذج، لا تصحيح آلي صوتي.','We do not copy protected official papers; blueprint, timing and analysis are official-style, questions come from your material. Viva is self-graded after revealing the model answer, not automatic voice grading.'))));
      // v5.255 (exams team): stratified random selection (round-robin by
      // chapter, max 1 per lesson first pass) + shuffled options, replacing
      // the deterministic (i*37+11)%pool pick with unshuffled options that
      // exposed the bank's type->position cue.
      const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
      const buildQs=(bp)=>{
        const byCh={};d.lessons.forEach(l=>l.questions.forEach((q,qi)=>{(byCh[l.chapter]=byCh[l.chapter]||[]).push({l,q,qi});}));
        Object.values(byCh).forEach(a=>{const sh=shuffle(a);a.length=0;a.push(...sh);});
        const chapters=Object.keys(byCh),picked=[],used=new Set();let guard=0;
        while(picked.length<bp.q&&guard++<5000){let progressed=false;for(const c of chapters){const cand=byCh[c].find(x=>!picked.includes(x)&&!used.has(x.l.id));if(cand){picked.push(cand);used.add(cand.l.id);progressed=true;if(picked.length>=bp.q)break;}}if(!progressed)break;}
        if(picked.length<bp.q){for(const x of shuffle(d.lessons.flatMap(l=>l.questions.map((q,qi)=>({l,q,qi}))))){if(picked.length>=bp.q)break;if(!picked.includes(x))picked.push(x);}}
        return shuffle(picked).map(x=>{const order=shuffle([0,1,2,3]);return{lessonId:x.l.id,chapter:x.l.chapter,pages:x.l.pages,type:x.q.type,qAr:x.q.qAr,qEn:x.q.qEn,optionsAr:order.map(i=>x.q.optionsAr[i]),optionsEn:order.map(i=>x.q.optionsEn[i]),answer:order.indexOf(x.q.answer),explainAr:x.q.explainAr,explainEn:x.q.explainEn};});
      };
      let timer=null;
      box.querySelector('.a233-row').append(btn(L('ابدأ بمراقبة ذاتية','Start proctored-style'),()=>{
        const mode=box.querySelector('#e-mode').value,bp=examBlueprint(mode);
        const saved=store.get('examResume',null);
        // Resume: same mode, unfinished, deadline not passed. Deadline is
        // absolute (endAt) so closed-app time counts; an expired saved
        // session is auto-submitted with its saved answers, never discarded.
        let state=null,expired=false;
        if(saved&&saved.mode===mode&&saved.v===2&&Array.isArray(saved.qs)&&saved.qs.length){state=saved;expired=Date.now()>=saved.endAt;}
        if(!state){const qs=buildQs(bp);const now=Date.now();state={v:2,mode,qs,answers:{},flags:{},selfGrades:{},startedAt:now,endAt:now+bp.min*60000,done:false};store.set('examResume',state);}
        const qs=state.qs;
        const perSection=Math.ceil(qs.length/bp.sections);
        const sectionOf=i=>Math.min(bp.sections-1,Math.floor(i/perSection));
        const stationMs=(bp.min*60000)/bp.sections; // OSPE: equal station time
        const out=box.querySelector('#e-run');
        const leftMs=()=>Math.max(0,state.endAt-Date.now());
        const currentStation=()=>Math.min(bp.sections-1,Math.floor((Date.now()-state.startedAt)/stationMs));
        const paintTime=()=>{const t=out.querySelector('#e-time');if(t){const left=Math.floor(leftMs()/1000);t.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');}const st=out.querySelector('#e-station');if(st&&mode==='ospe')st.textContent=L('محطة','Station')+' '+(currentStation()+1)+'/'+bp.sections;};
        const save=()=>store.set('examResume',state);
        const submit=()=>{
          if(state.done)return;state.done=true;clearInterval(timer);
          let score=0;const byChapter={};qs.forEach((x,i)=>{let pts=0;
            if(mode==='viva')pts=state.selfGrades[i]||0;else pts=state.answers[i]===x.answer?1:0;
            score+=pts;byChapter[x.chapter]=byChapter[x.chapter]||[0,0];byChapter[x.chapter][1]++;byChapter[x.chapter][0]+=pts;});
          const pct=Math.round(100*score/qs.length);
          out.querySelector('#e-result').innerHTML=`<h4>${pct}% (${score}/${qs.length})${mode==='viva'?' · '+L('تقييم ذاتي','self-graded'):''}</h4>`+Object.entries(byChapter).map(([c,v])=>`<p>${L('فصل','Chapter')} ${c}: ${v[0]}/${v[1]}</p>`).join('')+qs.map((x,i)=>`<p class="a233-small">${i+1}. ${esc(lang==='ar'?x.qAr:x.qEn)} — ${L('الصحيح','Correct')}: ${esc(lang==='ar'?x.optionsAr[x.answer]:x.optionsEn[x.answer])} · ${esc(lang==='ar'?x.explainAr:x.explainEn)} [p.${esc(x.pages)}]</p>`).join('');
          const wp=examWeakPlan(byChapter,3);if(wp.length)out.querySelector('#e-result').insertAdjacentHTML('beforeend','<h4>'+L('خطة الإصلاح','Repair plan')+'</h4>'+wp.map(x=>'<p>• '+esc(lang==='ar'?x.actionAr:'Review chapter '+x.chapter+' ('+x.got+'/'+x.of+')')+'</p>').join(''));
          const hist=store.get('examHistory',[]);hist.push({mode,pct,day:localDay()});store.set('examHistory',hist.slice(-50));store.set('examResume',null);activity('exam');};
        // Render grouped by section; OSPE locks stations already passed.
        let html=`<p><b>${qs.length} ${L('سؤالًا','questions')} · ${bp.sections} ${L('أقسام','sections')} · ⏱ <span id="e-time"></span> <span id="e-station"></span></b></p>`;
        if(qs.length<bp.q)html+=note(L(`بنك الأسئلة المتاح ${qs.length} فقط من ${bp.q} المطلوبة — الامتحان يعمل بالمتاح ومعلن هنا.` ,`Only ${qs.length} of ${bp.q} requested questions are in the bank — running with what exists, declared here.`));
        let lastSec=-1;
        qs.forEach((x,i)=>{const sec=sectionOf(i);if(sec!==lastSec){html+=`<h4>${mode==='ospe'?L('محطة','Station'):L('قسم','Section')} ${sec+1}/${bp.sections}</h4>`;lastSec=sec;}
          if(mode==='viva'){html+=`<div class="a233-q" data-q="${i}"><p><b>${i+1}.</b> ${esc(lang==='ar'?x.qAr:x.qEn)} <small>${esc(x.lessonId)} p.${esc(x.pages)}</small></p><textarea rows="3" data-viva="${i}" placeholder="${L('اكتب إجابتك الشفوية','Type your spoken answer')}"></textarea><div class="a233-row"><button type="button" class="a233-btn" data-reveal="${i}">${L('اكشف النموذج','Reveal model')}</button><span data-model="${i}" hidden>${esc(lang==='ar'?x.optionsAr[x.answer]:x.optionsEn[x.answer])} — ${esc(lang==='ar'?x.explainAr:x.explainEn)}</span></div><div class="a233-row" data-grade="${i}" hidden><button type="button" class="a233-btn" data-g="1">✅ ${L('صح','Correct')}</button><button type="button" class="a233-btn" data-g="0.5">◐ ${L('جزئي','Partial')}</button><button type="button" class="a233-btn" data-g="0">❌ ${L('خطأ','Wrong')}</button></div></div>`;}
          else{html+=`<div class="a233-q" data-q="${i}"><p><b>${i+1}.</b> ${esc(lang==='ar'?x.qAr:x.qEn)} <small>${esc(x.lessonId)} p.${esc(x.pages)}</small> <button type="button" class="a233-btn" data-flag="${i}">${state.flags[i]?'🚩✓':'🚩'}</button></p>${(lang==='ar'?x.optionsAr:x.optionsEn).map((o,oi)=>`<label class="a233-check"><input type="radio" name="eq${i}" value="${oi}" ${state.answers[i]==oi?'checked':''}> ${esc(o)}</label>`).join('')}</div>`;}
        });
        html+=`<div class="a233-row"><button type="button" class="a233-btn pri" id="e-submit">${L('سلّم وحلّل','Submit & analyse')}</button></div><div id="e-result"></div>`;
        out.innerHTML=html;paintTime();
        const lockStations=()=>{if(mode!=='ospe')return;const cur=currentStation();out.querySelectorAll('[data-q]').forEach(elq=>{const i=+elq.dataset.q;const locked=sectionOf(i)<cur;elq.querySelectorAll('input').forEach(inp=>inp.disabled=locked);elq.style.opacity=locked?'0.55':'';});};
        lockStations();
        clearInterval(timer);timer=setInterval(()=>{paintTime();lockStations();if(leftMs()<=0){clearInterval(timer);submit();}},1000);
        out.querySelectorAll('input[type=radio]').forEach(r=>r.onchange=()=>{state.answers[r.name.slice(2)]=+r.value;save();});
        out.querySelectorAll('[data-flag]').forEach(b=>b.onclick=()=>{state.flags[b.dataset.flag]=!state.flags[b.dataset.flag];b.textContent=state.flags[b.dataset.flag]?'🚩✓':'🚩';save();});
        out.querySelectorAll('[data-reveal]').forEach(b=>b.onclick=()=>{const i=b.dataset.reveal;out.querySelector(`[data-model="${i}"]`).hidden=false;out.querySelector(`[data-grade="${i}"]`).hidden=false;});
        out.querySelectorAll('[data-grade]').forEach(row=>row.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{state.selfGrades[row.dataset.grade]=+b.dataset.g;save();row.querySelectorAll('[data-g]').forEach(x=>x.classList.toggle('pri',x===b));}));
        out.querySelector('#e-submit').onclick=submit;
        if(expired)submit();
        try{out.requestFullscreen&&out.requestFullscreen();}catch(e){}
      },'pri'));}

    async function subjects(){const prog=store.get('subjectProgress',{});main.innerHTML='';
      // v5.255 (exams team, PART 7 exam center): the anatomy mastery bar is
      // computed from real lesson-mastery activity (apex.lower.progress.v2),
      // not a manual slider; other subjects stay manual and are labeled
      // self-estimated, since no activity source exists for them yet.
      let anatPct=null;try{const lp=JSON.parse(localStorage.getItem('apex.lower.progress.v2')||'{}').lessons||{};const vals=Object.values(lp).map(x=>x&&typeof x.mastery==='number'?x.mastery:null).filter(v=>v!=null);if(vals.length)anatPct=Math.round(100*vals.reduce((a,b)=>a+b,0)/vals.length);}catch(e){}
      main.append(card(L('14 مادة طبية — خطة وتقدم لكل مادة','14 medical subjects — plan and progress each'),
      `<div class="a233-grid">${SUBJECTS.map(s=>s.id==='anatomy'&&anatPct!=null?`<div class="a233-subject"><b>${esc(lang==='ar'?s.ar:s.en)}</b><small>${esc(lang==='ar'?s.focusAr:s.focusEn)}</small><div class="a233-bar"><i style="width:${anatPct}%"></i></div><span>${anatPct}% · ${L('محسوب من نشاط الدروس','computed from lesson activity')}</span></div>`:`<div class="a233-subject"><b>${esc(lang==='ar'?s.ar:s.en)}</b><small>${esc(lang==='ar'?s.focusAr:s.focusEn)}</small>
      <input type="range" min="0" max="100" value="${prog[s.id]||0}" data-sub="${s.id}" aria-label="${esc(lang==='ar'?s.ar:s.en)}"><span>${prog[s.id]||0}% · ${L('تقدير ذاتي','self-estimated')}</span></div>`).join('')}</div>`+
      note(L('التشريح مربوط بمرجع الطرف السفلي كاملًا وشريط إتقانه محسوب من نشاط الدروس الفعلي؛ بقية المواد إطار دراسة وتقدم ذاتي يربطه الطالب بمراجعه، بلا ادعاء محتوى غير موجود.','Anatomy is fully linked to the lower-limb reference and its mastery bar is computed from real lesson activity; other subjects are a self-estimated study/progress framework for the student’s own references, with no invented content claim.'))));
      const packs=store.get('subjectPacks',{});
      const dd=await loadData().catch(()=>null);const sources={anatomy:dd?{lessons:dd.lessons.length,cards:dd.lessons.reduce((a,l)=>a+(l.cards||[]).length,0),questions:dd.lessons.reduce((a,l)=>a+(l.questions||[]).length,0),mastery:anatPct}:null,...Object.fromEntries(Object.entries(packs).map(([k,v])=>[k,v.counts]))};
      const pipe=subjectPipeline(SUBJECTS,sources),ready=pipe.filter(x=>x.status==='content-ready').length;
      const pbox=el('div',null,`<p><b>${ready}/14</b> ${L('مادة بمحتوى فعلي من مصدر معلن؛ الباقي خط إنتاج جاهز بلا محتوى مختلق.','subjects with real sourced content; the rest are a ready pipeline, no invented content.')}</p>`+
        pipe.map(x=>`<p class="a233-small">${esc(lang==='ar'?x.ar:x.en)}: ${x.lessons} ${L('درس','lessons')} · ${x.cards} ${L('بطاقة','cards')} · ${x.questions} ${L('سؤال','questions')} · ${L('مراحل','stages')} ${x.stageCount}/6 — ${esc(lang==='ar'?x.statusAr:x.status)}</p>`).join('')+
        `<label class="a233-file">⬆ ${L('استورد حزمة مادة JSON من مرجعك','Import a subject pack JSON from your reference')}<input type="file" accept=".json,application/json" id="sp-file"></label><p id="sp-out"></p>`);
      pbox.querySelector('#sp-file').onchange=async e=>{const f=e.target.files[0],o=pbox.querySelector('#sp-out');if(!f)return;
        try{const pack=JSON.parse(await f.text()),v=validateSubjectPack(pack,SUBJECTS.map(x=>x.id));
          if(!v.ok){o.textContent='✕ '+L('رُفضت الحزمة: ','Pack rejected: ')+v.errors.join('؛ ');return;}
          packs[pack.subjectId]={source:String(pack.source).slice(0,120),counts:v.counts,day:localDay()};store.set('subjectPacks',packs);activity('subject-import');subjects();}
        catch(err){o.textContent='✕ '+L('ملف JSON غير صالح.','Invalid JSON file.');}};
      main.append(card(L('خط إنتاج المواد 14/14','Subject pipeline 14/14'),pbox));
      main.querySelectorAll('[data-sub]').forEach(r=>r.oninput=()=>{prog[r.dataset.sub]=+r.value;r.nextElementSibling.textContent=r.value+'% · '+L('تقدير ذاتي','self-estimated');store.set('subjectProgress',prog);});}

    function install(){const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
      main.innerHTML='';const box=el('div',null,`<p>${standalone?'✅ '+L('مثبت كتطبيق الآن','Installed as an app now'):L('قابل للتثبيت كتطبيق PWA من المتصفح، ويعمل أوفلاين بعد أول تنزيل.','Installable as a PWA from the browser; works offline after first download.')}</p>
      <ul><li>✓ manifest + icons 192/512 + shortcuts</li><li>✓ ${L('حفظ تلقائي بعد أول تنزيل','Autosave after first download')}</li><li>✓ ${L('جاهز تقنيًا لحزمة TWA لمتجر Play عند توفر حساب مطور','Technically ready for a Play Store TWA package when a developer account exists')}</li></ul>`);
      box.append(btn('📱 '+L('ثبّت APEX','Install APEX'),async()=>{if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;}else alert(L('من قائمة المتصفح اختر: تثبيت التطبيق / إضافة إلى الشاشة الرئيسية.','From the browser menu choose Install app / Add to Home screen.'));},'pri'),
      btn(L('انسخ رابط التطبيق','Copy app link'),()=>shareText('APEX 27',location.href.split('#')[0])));
      main.append(card(L('تثبيت ومتاجر','Install & stores'),box),card(L('حد الصدق','Honesty limit'),note(L('النشر الفعلي في المتاجر يحتاج حساب مطور ورسوم ومراجعة؛ لا يمكن إتمامه من داخل التطبيق وحده.','Actual store publishing needs a developer account, fees and review; it cannot be completed from inside the app alone.'))));}

    function quality(){const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;main.innerHTML='';
      main.append(card(L('تصميم ونعومة وأداء','Design, smoothness, performance'),
      `<ul><li>✓ ${L('قصور تحليلي مستقل عن معدل الإطارات + زوم أسي ناعم','Frame-rate-independent analytic inertia + exponential smooth zoom')}</li>
      <li>✓ ${L('تخطي تمرير الإبهات الفارغ وتقليل DPR أثناء الحركة','Empty ghost pass skipped; DPR lowered during motion')}</li>
      <li>✓ ${L('أهداف لمس 48px، تركيز واضح، تباين عالٍ، عربي/إنجليزي فقط','48px touch targets, clear focus, high contrast, Arabic/English only')}</li>
      <li>${reduced?'✓':'—'} ${L('تقليل الحركة محترم','Reduced motion respected')}</li>
      <li>⌨ Ctrl/⌘+K — ${L('فتح/إغلاق مركز التفوق','open/close excellence hub')}</li></ul>`+
      note(L('الحكم البصري الأخير على هاتف فارس الحقيقي؛ لا ادعاء نعومة مثبتة على جهازه قبل تجربته.','Final visual judgement is on Fariss’s real phone; no claim of proven smoothness on his device before he tries it.'))));}

    // Import a shared group link once, without executing anything from it.
    try{const m=location.hash.match(/apex-group=([A-Za-z0-9_-]+)/);if(m){const g=decodePayload(m[1]);if(g&&g.name&&g.code){const gs=store.get('groups',[]);if(!gs.some(x=>x.code===g.code)){gs.unshift(g);store.set('groups',gs);}history.replaceState(null,'',location.pathname+location.search);}}}catch(e){}
    api.open=openHub;api.close=closeHub;try{if(new URLSearchParams(location.search).get('hub')==='1')setTimeout(openHub,350);}catch(e){}
  };
  return api;
});
