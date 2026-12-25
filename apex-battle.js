/* APEX BATTLE v5.397 — Fariss: «عايز لعبة احترافية ضخمة» (MCQs 3D).
   Lightweight pseudo-3D arena (Canvas, no assets, offline after download):
   questions from Fariss's own banks (IndexedDB questions, mcq+tf) plus a
   built-in medical bank; correct = attack, wrong = damage + instant
   explanation; energy/coins/upgrades/levels/stage map/day streak/progress;
   hero vs monsters & bosses; local save. Lazy-loaded on first tap only. */
(function () {
'use strict';
var KEY = 'apex.battle.v1';
var BANK = [
['Which bone forms the shoulder girdle anteriorly?','Clavicle',['Scapula','Humerus','Sternum'],'The clavicle connects sternum to scapula anteriorly.'],
['The surgical neck of humerus is related to which nerve?','Axillary nerve',['Radial nerve','Ulnar nerve','Median nerve'],'Axillary nerve winds around surgical neck.'],
['Which muscle is the main abductor of the arm after 15 degrees?','Deltoid',['Supraspinatus','Pectoralis major','Latissimus dorsi'],'Deltoid abducts beyond initiation by supraspinatus.'],
['Carpal tunnel contains which nerve?','Median nerve',['Ulnar nerve','Radial nerve','Axillary nerve'],'Median nerve passes under flexor retinaculum.'],
['Which artery is palpated at the wrist laterally?','Radial artery',['Ulnar artery','Brachial artery','Axillary artery'],'Radial pulse is lateral at wrist.'],
['The rotator cuff includes all EXCEPT:','Deltoid',['Supraspinatus','Infraspinatus','Subscapularis'],'Deltoid is not a rotator cuff muscle.'],
['Which nerve supplies biceps brachii?','Musculocutaneous',['Radial','Median','Ulnar'],'Musculocutaneous nerve C5-C7.'],
['Wrist drop results from injury to:','Radial nerve',['Ulnar nerve','Median nerve','Axillary nerve'],'Radial nerve extends wrist.'],
['Claw hand is classically due to:','Ulnar nerve lesion',['Radial lesion','Axillary lesion','Long thoracic lesion'],'Ulnar intrinsic loss causes clawing.'],
['Which structure passes through quadrangular space?','Axillary nerve',['Radial nerve','Median nerve','Ulnar nerve'],'Axillary nerve + posterior circumflex humeral artery.'],
['Normal resting heart rate range in adults (bpm):','60-100',['40-60','100-120','120-140'],'60-100 bpm at rest.'],
['Which chamber pumps blood to the lungs?','Right ventricle',['Left ventricle','Right atrium','Left atrium'],'RV -> pulmonary artery.'],
['SA node is located in:','Right atrium',['Left atrium','Right ventricle','Septum'],'Near opening of SVC.'],
['Which valve prevents backflow into left atrium?','Mitral valve',['Tricuspid','Aortic','Pulmonary'],'Mitral = left AV valve.'],
['Gas exchange occurs mainly in:','Alveoli',['Bronchi','Trachea','Pleura'],'Alveolar-capillary membrane.'],
['Main muscle of inspiration:','Diaphragm',['Intercostals only','Abdominals','Scalenes only'],'Diaphragm is primary.'],
['Functional unit of kidney:','Nephron',['Glomerulus only','Alveolus','Neuron'],'Nephron filters and modifies urine.'],
['Insulin is secreted by:','Beta cells',['Alpha cells','Delta cells','Acinar cells'],'Pancreatic beta cells.'],
['Which hormone lowers blood glucose?','Insulin',['Glucagon','Adrenaline','Cortisol'],'Insulin promotes uptake/storage.'],
['Largest organ of the body:','Skin',['Liver','Brain','Heart'],'Skin by surface area/weight.'],
['Which vitamin is synthesized in skin?','Vitamin D',['Vitamin C','Vitamin B12','Vitamin K'],'UV converts precursor to vitamin D.'],
['Normal blood pH range:','7.35-7.45',['7.0-7.2','7.5-7.7','6.8-7.0'],'Slightly alkaline.'],
['Oxygen is carried mainly by:','Hemoglobin',['Plasma','Platelets','Albumin'],'Bound to hemoglobin in RBCs.'],
['Which cell produces antibodies?','Plasma cells',['T cells','Neutrophils','Platelets'],'Differentiated B cells.'],
['Cerebellum mainly controls:','Coordination & balance',['Memory','Vision','Speech production'],'Fine motor coordination.'],
['Broca area is in which lobe?','Frontal',['Temporal','Occipital','Parietal'],'Speech production, frontal lobe.'],
['Which cranial nerve is for vision?','CN II',['CN III','CN V','CN VII'],'Optic nerve.'],
['Facial expression muscles supplied by:','CN VII',['CN V','CN IX','CN XII'],'Facial nerve.'],
['Longest bone in body:','Femur',['Tibia','Humerus','Fibula'],'Femur.'],
['Knee joint type:','Hinge (modified)',['Ball and socket','Pivot','Saddle'],'Modified hinge.'],
['ACL prevents:','Anterior tibial translation',['Posterior translation','Valgus only','Rotation only'],'ACL resists anterior drawer.'],
['Which muscle extends the knee?','Quadriceps femoris',['Hamstrings','Gastrocnemius','Sartorius'],'Quadriceps via patellar tendon.'],
['Achilles tendon inserts on:','Calcaneus',['Talus','Navicular','Cuboid'],'Heel bone.'],
['Portal vein is formed by splenic + :','Superior mesenteric vein',['Inferior mesenteric','Hepatic vein','Renal vein'],'SMV + splenic = portal.'],
['Bile is produced by:','Liver',['Gallbladder','Pancreas','Duodenum'],'Stored in gallbladder, made in liver.'],
['Which enzyme begins starch digestion in mouth?','Salivary amylase',['Pepsin','Lipase','Trypsin'],'Ptyalin.'],
['Intrinsic factor is needed for absorption of:','Vitamin B12',['Iron','Calcium','Folate'],'From gastric parietal cells.'],
['Appendix is attached to:','Cecum',['Ileum','Ascending colon top','Rectum'],'Posteromedial cecum.'],
['Which artery supplies most of small intestine?','Superior mesenteric',['Celiac','Inferior mesenteric','Splenic'],'SMA = midgut.'],
['Uterus lining shed in menstruation:','Endometrium',['Myometrium','Perimetrium','Cervix'],'Functional layer.'],
['Fertilization usually occurs in:','Ampulla of tube',['Uterus','Ovary','Cervix'],'Widest part of fallopian tube.'],
['Testosterone produced mainly by:','Leydig cells',['Sertoli cells','Seminiferous tubules','Prostate'],'Interstitial Leydig cells.'],
['Which blood cells lack nucleus in mammals?','Red blood cells',['WBC','Platelets are cells','Monocytes'],'Mature RBCs anucleate.'],
['Universal donor blood group:','O negative',['AB positive','O positive','A negative'],'No A/B/Rh antigens.'],
['Malaria is transmitted by:','Female Anopheles',['Aedes','Culex','Tsetse'],'Anopheles mosquito.'],
['TB is caused by:','Mycobacterium tuberculosis',['Streptococcus','E. coli','Candida'],'Acid-fast bacillus.'],
['Which immunoglobulin crosses placenta?','IgG',['IgM','IgA','IgE'],'IgG only.'],
['First heart sound (S1) is due to closure of:','AV valves',['Semilunar valves','Aortic only','Pulmonary only'],'Mitral + tricuspid closure.']
].map(function(r,i){return{id:'bank'+i,text:r[0],options:[r[1]].concat(r[2]),correct:0,explanation:r[3],src:'بنك APEX الطبي'};});

var WORLDS=[
 {n:'وادي العظام',c1:'#0b2a4a',c2:'#123f6e',g:'#1d6f5f',m:['🦴','💀','🦇','🕷️'],boss:'👹'},
 {n:'غابة الأعصاب',c1:'#06281e',c2:'#0d4a34',g:'#14532d',m:['🐍','🦎','🦂','🐸'],boss:'🐲'},
 {n:'بركان القلب',c1:'#2a0a12',c2:'#5b1220',g:'#7f1d1d',m:['🔥','👺','🦖','🐗'],boss:'🌋'},
 {n:'مدينة الدماغ',c1:'#1b1035',c2:'#37236e',g:'#4c1d95',m:['👾','🤖','👽','🦉'],boss:'🧠'},
 {n:'قمة APEX',c1:'#0a1a33',c2:'#274b8f',g:'#b45309',m:['🦅','🐺','🦁','🐯'],boss:'👑'}
];
var UPGRADES=[
 {id:'sword',n:'سيف المعرفة',ic:'🗡️',desc:'+4 ضرر لكل مستوى',base:60},
 {id:'shield',n:'درع التركيز',ic:'🛡️',desc:'+20 صحة قصوى',base:50},
 {id:'boots',n:'حذاء السرعة',ic:'🥾',desc:'+3 ثوانٍ لكل سؤال',base:45},
 {id:'potion',n:'جرعة الشفاء',ic:'🧪',desc:'اشترِ واشرب: +40 صحة',base:30,consumable:true},
 {id:'crit',n:'عين الصقر',ic:'🎯',desc:'+5% ضربة قاضية ×2',base:80}
];
function def(){return{coins:120,xp:0,level:1,hp:100,energy:5,stage:1,unlocked:1,up:{sword:0,shield:0,boots:0,crit:0},potions:1,streak:0,lastDay:'',wins:0,answered:0,correct:0,bestCombo:0};}
function load(){try{return Object.assign(def(),JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){return def();}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function maxHp(s){return 100+s.up.shield*20;}
function dmg(s){return 14+s.up.sword*4;}
function qTime(s){return 25+s.up.boots*3;}
function today(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}

var S=load(), root=null, raf=0, parts=[], shake=0, flash=0, heroAtk=0, monAtk=0, monHurt=0, heroHurt=0;
var battle=null;

function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

async function userQuestions(){
  try{
    var db=window.__r&&window.__r('js/database/db.js');
    if(!db||!db.getAll)return[];
    var qs=await db.getAll('questions');
    return qs.filter(function(q){return q&&q.text&&((q.type==='mcq'&&Array.isArray(q.options)&&q.options.filter(Boolean).length>=2)||q.type==='tf');})
      .map(function(q){
        if(q.type==='tf')return{id:q.id,text:q.text,options:['صح','خطأ'],correct:(q.correct===true||q.correct===0||q.answers&&/true|صح/i.test(String(q.answers[0])))?0:1,explanation:q.explanation||'',src:'أسئلتك'};
        var opts=q.options.map(String),ci=(q.correct!=null?q.correct:(q.correctIndex!=null?q.correctIndex:q.answerIndex))|0;
        if(ci<0||ci>=opts.length)ci=0;
        return{id:q.id,text:q.text,options:opts,correct:ci,explanation:q.explanation||'',src:'أسئلتك من ملفاتك'};
      });
  }catch(e){return[];}
}

function css(){
  if(document.getElementById('apex-battle-css'))return;
  var st=el('style');st.id='apex-battle-css';st.textContent=
  '#apex-battle{position:fixed;inset:0;z-index:9999;background:#070d1f;color:#fff;font-family:inherit;overflow:hidden;display:flex;flex-direction:column}'+
  '#apex-battle .ab-top{display:flex;gap:8px;align-items:center;padding:10px 12px;background:rgba(0,0,0,.35);flex-wrap:wrap}'+
  '#apex-battle .ab-pill{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:4px 12px;font-weight:800;font-size:.9rem}'+
  '#apex-battle .ab-x{margin-inline-start:auto;background:#dc2626;color:#fff;border:0;border-radius:12px;padding:8px 16px;font-weight:900;cursor:pointer}'+
  '#apex-battle canvas{width:100%;flex:1;min-height:0;display:block}'+
  '#apex-battle .ab-panel{padding:12px;background:linear-gradient(180deg,rgba(10,16,38,.92),#0a1026);max-height:52dvh;overflow-y:auto}'+
  '#apex-battle .ab-q{font-size:1.12rem;font-weight:800;line-height:1.6;margin:2px 0 10px}'+
  '#apex-battle .ab-opts{display:grid;grid-template-columns:1fr 1fr;gap:9px}'+
  '@media(max-width:560px){#apex-battle .ab-opts{grid-template-columns:1fr}}'+
  '#apex-battle .ab-opt{background:#1e2a52;color:#fff;border:2px solid #3b4f8f;border-radius:16px;padding:13px;font-size:1rem;font-weight:700;cursor:pointer;text-align:start}'+
  '#apex-battle .ab-opt:active{transform:scale(.98)}#apex-battle .ab-opt.right{background:#166534;border-color:#22c55e}#apex-battle .ab-opt.wrong{background:#7f1d1d;border-color:#ef4444}'+
  '#apex-battle .ab-btn{background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;border:0;border-radius:16px;padding:14px 22px;font-size:1.05rem;font-weight:900;cursor:pointer;margin:6px}'+
  '#apex-battle .ab-btn.ghost{background:rgba(255,255,255,.12)}#apex-battle .ab-btn:disabled{opacity:.45}'+
  '#apex-battle .ab-map{display:flex;gap:10px;overflow-x:auto;padding:12px 4px}'+
  '#apex-battle .ab-stage{min-width:86px;text-align:center;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.2);border-radius:18px;padding:12px 6px;cursor:pointer;color:#fff;font-weight:800}'+
  '#apex-battle .ab-stage.sel{border-color:#f59e0b;background:rgba(245,158,11,.18)}#apex-battle .ab-stage.lock{opacity:.4}'+
  '#apex-battle .ab-shop{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}'+
  '#apex-battle .ab-item{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:12px}'+
  '#apex-battle .ab-bar{height:12px;background:rgba(255,255,255,.15);border-radius:99px;overflow:hidden}#apex-battle .ab-bar>i{display:block;height:100%;transition:width .4s}'+
  '#apex-battle .ab-exp{background:rgba(34,197,94,.14);border:1px solid #22c55e;border-radius:14px;padding:10px 12px;margin-top:10px;line-height:1.7}'+
  '#apex-battle .ab-exp.bad{background:rgba(239,68,68,.14);border-color:#ef4444}';
  document.head.append(st);
}

function hud(){
  var h=root.querySelector('.ab-top');if(!h)return;
  h.innerHTML='<span class="ab-pill">⚔️ APEX BATTLE</span>'+
   '<span class="ab-pill">⭐ مستوى '+S.level+'</span>'+
   '<span class="ab-pill">🪙 '+S.coins+'</span>'+
   '<span class="ab-pill">⚡ '+S.energy+'/5</span>'+
   '<span class="ab-pill">🔥 '+S.streak+' يوم</span>'+
   '<span class="ab-pill">🏆 '+S.wins+' فوز</span>'+
   '<button class="ab-x" type="button">✕ خروج</button>';
  h.querySelector('.ab-x').onclick=close;
}
function panel(){return root.querySelector('.ab-panel');}

function drawScene(t){
  var cv=root&&root.querySelector('canvas');if(!cv)return;
  var dpr=Math.min(2,window.devicePixelRatio||1);
  var W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;
  if(cv.width!==W*dpr){cv.width=W*dpr;cv.height=H*dpr;}
  var x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);
  var world=WORLDS[Math.min(WORLDS.length-1,Math.floor(((battle?battle.stage:S.stage)-1)/5))];
  var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,world.c1);g.addColorStop(.62,world.c2);g.addColorStop(.63,world.g);g.addColorStop(1,'#052e22');
  x.fillStyle=g;x.fillRect(0,0,W,H);
  // stars / particles sky
  x.fillStyle='rgba(255,255,255,.8)';
  for(var i=0;i<50;i++){var sx=(i*97)%W,sy=(i*57)%(H*.5);x.globalAlpha=.25+.55*Math.abs(Math.sin(t/700+i));x.fillRect(sx,sy,2,2);}
  x.globalAlpha=1;
  // moon + mountains (parallax depth)
  x.font=Math.min(64,W*.12)+'px serif';x.fillText('🌕',W*.8,H*.16);
  x.fillStyle='rgba(0,0,0,.35)';
  x.beginPath();x.moveTo(0,H*.63);
  for(var m=0;m<=6;m++)x.lineTo(W*m/6,H*.63-(m%2?H*.2:H*.08));
  x.lineTo(W,H*.63);x.fill();
  // perspective ground grid
  x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=1;
  for(var r=0;r<8;r++){var yy=H*.63+Math.pow(r/7,1.7)*H*.37;x.beginPath();x.moveTo(0,yy);x.lineTo(W,yy);x.stroke();}
  for(var c=-6;c<=6;c++){x.beginPath();x.moveTo(W/2+c*W*.03,H*.63);x.lineTo(W/2+c*W*.16,H);x.stroke();}
  var shx=shake? (Math.random()-.5)*shake:0; if(shake)shake*=.85;
  x.save();x.translate(shx,0);
  var bob=Math.sin(t/320)*5;
  var heroX=W*.24+(heroAtk>0?Math.sin((1-heroAtk)*Math.PI)*W*.3:0)-(heroHurt>0?Math.sin(heroHurt*Math.PI)*18:0);
  var monX=W*.74-(monAtk>0?Math.sin((1-monAtk)*Math.PI)*W*.3:0)+(monHurt>0?Math.sin(monHurt*Math.PI)*18:0);
  if(heroAtk>0)heroAtk-=.035; if(monAtk>0)monAtk-=.035; if(monHurt>0)monHurt-=.05; if(heroHurt>0)heroHurt-=.05;
  function shadow(cx,cy,w){x.fillStyle='rgba(0,0,0,.4)';x.beginPath();x.ellipse(cx,cy,w,w*.22,0,0,7);x.fill();}
  shadow(heroX,H*.86,W*.09);shadow(monX,H*.84,W*.11);
  x.textAlign='center';
  x.font=Math.min(110,W*.24)+'px serif';
  x.fillText('🦸',heroX,H*.84+bob);
  x.font=Math.min(46,W*.1)+'px serif';x.fillText('🗡️',heroX+W*.09,H*.72+bob);
  var mon=battle?battle.monster:'👹';
  x.font=Math.min(battle&&battle.boss?150:120,W*.3)+'px serif';
  x.fillText(mon,monX,H*.82-bob);
  // slash arc
  if(heroAtk>.35){x.strokeStyle='rgba(250,204,21,.95)';x.lineWidth=7;x.beginPath();x.arc(monX,H*.66,W*.13,-2.4,-.4);x.stroke();}
  if(monAtk>.35){x.strokeStyle='rgba(248,113,113,.95)';x.lineWidth=7;x.beginPath();x.arc(heroX,H*.68,W*.12,Math.PI-.4,Math.PI+1.6);x.stroke();}
  // particles
  parts=parts.filter(function(p){return p.life>0;});
  parts.forEach(function(p){p.x+=p.vx;p.y+=p.vy;p.vy+=.25;p.life-=.03;x.globalAlpha=Math.max(0,p.life);x.font=p.s+'px serif';x.fillText(p.ic,p.x,p.y);});
  x.globalAlpha=1;x.restore();
  if(flash>0){x.fillStyle='rgba(255,255,255,'+(flash*.5)+')';x.fillRect(0,0,W,H);flash-=.06;}
  // HP bars
  function bar(cx,y,w,frac,col,label){x.fillStyle='rgba(0,0,0,.55)';x.fillRect(cx-w/2,y,w,16);x.fillStyle=col;x.fillRect(cx-w/2+2,y+2,(w-4)*Math.max(0,Math.min(1,frac)),12);x.fillStyle='#fff';x.font='bold 12px sans-serif';x.fillText(label,cx,y-5);}
  bar(heroX,H*.5,W*.3,(battle?battle.heroHp:maxHp(S))/maxHp(S),'#22c55e','أنت '+(battle?Math.max(0,battle.heroHp):maxHp(S))+'/'+maxHp(S));
  if(battle)bar(monX,H*.42,W*.34,battle.monHp/battle.monMax,battle.boss?'#f59e0b':'#ef4444',(battle.boss?'👑 زعيم ':'')+battle.monName+' '+Math.max(0,battle.monHp)+'/'+battle.monMax);
  raf=requestAnimationFrame(drawScene);
}
function burst(cxFrac,ic){var cv=root.querySelector('canvas');for(var i=0;i<16;i++)parts.push({x:cv.clientWidth*cxFrac,y:cv.clientHeight*.62,vx:(Math.random()-.5)*7,vy:-Math.random()*6,life:1,s:14+Math.random()*16,ic:ic});}

function home(){
  battle=null;hud();
  var p=panel();var acc=S.answered?Math.round(S.correct/S.answered*100):0;
  var stages='';for(var i=1;i<=25;i++){var w=WORLDS[Math.floor((i-1)/5)];var lock=i>S.unlocked;
    stages+='<button class="ab-stage'+(i===S.stage?' sel':'')+(lock?' lock':'')+'" data-stage="'+i+'" '+(lock?'disabled':'')+'>'+(lock?'🔒':(i%5===0?w.boss:w.m[i%4]))+'<br>مرحلة '+i+'<br><small>'+w.n+'</small></button>';}
  p.innerHTML='<div class="ab-q">⚔️ معركة المعرفة — إجابتك الصحيحة هجوم، والغلط ضرر عليك مع شرح فوري. أسئلة من بنوكك وملفاتك + بنك APEX الطبي.</div>'+
   '<div class="ab-bar"><i style="width:'+Math.min(100,(S.xp%200)/2)+'%;background:#f59e0b"></i></div>'+
   '<p>⭐ XP '+S.xp+' • دقة '+acc+'% • أفضل سلسلة إجابات '+S.bestCombo+' • جرعات 🧪 '+S.potions+'</p>'+
   '<div class="ab-map">'+stages+'</div>'+
   '<button class="ab-btn" id="ab-start">▶️ ابدأ معركة المرحلة '+S.stage+'</button>'+
   '<button class="ab-btn ghost" id="ab-shop">🛒 الترقيات</button>'+
   '<button class="ab-btn ghost" id="ab-potion" '+(S.potions?'':'disabled')+'>🧪 اشرب جرعة (+40)</button>'+
   (S.energy<1?'<p>⚡ طاقتك خلصت — ترجع غدًا، أو العب مرحلة مفتوحة قديمة بلا طاقة للتدريب.</p>':'');
  p.querySelectorAll('[data-stage]').forEach(function(b){b.onclick=function(){S.stage=+b.dataset.stage;save(S);home();};});
  p.querySelector('#ab-start').onclick=startBattle;
  p.querySelector('#ab-shop').onclick=shop;
  var pot=p.querySelector('#ab-potion');if(pot)pot.onclick=function(){if(S.potions>0){S.potions--;save(S);burst(.24,'💚');home();}};
}
function shop(){
  hud();var p=panel();
  p.innerHTML='<div class="ab-q">🛒 ترقيات البطل — عملاتك 🪙 '+S.coins+'</div><div class="ab-shop">'+
   UPGRADES.map(function(u){var lv=u.consumable?S.potions:S.up[u.id];var cost=u.base+ (u.consumable?0:lv*40);
     return '<div class="ab-item"><div style="font-size:2rem">'+u.ic+'</div><b>'+u.n+'</b> '+(u.consumable?'×'+lv:'مستوى '+lv)+'<br><small>'+u.desc+'</small><br><button class="ab-btn" data-up="'+u.id+'" '+(S.coins<cost?'disabled':'')+'>شراء 🪙 '+cost+'</button></div>';}).join('')+
   '</div><button class="ab-btn ghost" id="ab-back">↩️ رجوع للخريطة</button>';
  p.querySelectorAll('[data-up]').forEach(function(b){b.onclick=function(){var u=UPGRADES.find(function(z){return z.id===b.dataset.up;});var lv=u.consumable?S.potions:S.up[u.id];var cost=u.base+(u.consumable?0:lv*40);
    if(S.coins<cost)return;S.coins-=cost;if(u.consumable)S.potions++;else S.up[u.id]++;save(S);burst(.5,'✨');shop();};});
  p.querySelector('#ab-back').onclick=home;
}

async function startBattle(){
  var p=panel();p.innerHTML='<div class="ab-q">⏳ تجهيز ساحة المعركة وأسئلتك…</div>';
  var uq=await userQuestions();
  var pool=shuffle(uq.concat(BANK));
  var stage=S.stage,boss=stage%5===0;
  var world=WORLDS[Math.floor((stage-1)/5)];
  if(S.energy>0&&stage>=S.unlocked)S.energy--;
  if(S.lastDay!==today()){S.streak=(S.lastDay?S.streak+1:1);S.lastDay=today();if(S.energy<5)S.energy=5;}
  battle={stage:stage,boss:boss,monster:boss?world.boss:world.m[stage%4],
    monName:boss?'زعيم '+world.n:'وحش '+world.n,
    monMax:boss?90+stage*14:45+stage*9,monHp:0,heroHp:maxHp(S),
    pool:pool,idx:0,combo:0,locked:false,timer:0,left:qTime(S),training:stage<S.unlocked};
  battle.monHp=battle.monMax;save(S);hud();nextQ();
}
function nextQ(){
  if(!battle)return;
  if(battle.idx>=battle.pool.length)battle.pool=shuffle(battle.pool),battle.idx=0;
  var q=battle.pool[battle.idx++];battle.q=q;battle.locked=false;battle.left=qTime(S);
  var order=shuffle(q.options.map(function(_,i){return i;}));
  var p=panel();
  p.innerHTML='<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="ab-pill">مرحلة '+battle.stage+(battle.boss?' 👑 زعيم':'')+'</span>'+
   '<span class="ab-pill">🔥 سلسلة '+battle.combo+'</span><span class="ab-pill" id="ab-timer">⏱️ '+battle.left+'</span>'+
   '<span class="ab-pill">'+esc(q.src||'')+'</span></div>'+
   '<div class="ab-q" dir="auto">'+esc(q.text)+'</div><div class="ab-opts">'+
   order.map(function(oi){return '<button class="ab-opt" data-oi="'+oi+'" dir="auto">'+esc(q.options[oi])+'</button>';}).join('')+'</div><div id="ab-after"></div>';
  p.querySelectorAll('.ab-opt').forEach(function(b){b.onclick=function(){answer(+b.dataset.oi,b);};});
  clearInterval(battle.timer);
  battle.timer=setInterval(function(){if(!battle||battle.locked)return;battle.left--;
    var t=document.getElementById('ab-timer');if(t)t.textContent='⏱️ '+Math.max(0,battle.left);
    if(battle.left<=0){clearInterval(battle.timer);answer(-1,null);}},1000);
}
function answer(oi,btn){
  if(!battle||battle.locked)return;battle.locked=true;clearInterval(battle.timer);
  var q=battle.q,right=oi===q.correct;S.answered++;
  panel().querySelectorAll('.ab-opt').forEach(function(b){b.disabled=true;
    if(+b.dataset.oi===q.correct)b.classList.add('right');
    else if(b===btn)b.classList.add('wrong');});
  var msg='';
  if(right){S.correct++;battle.combo++;S.bestCombo=Math.max(S.bestCombo,battle.combo);
    var crit=Math.random()<S.up.crit*.05;var d=dmg(S)+battle.combo*2+(crit?dmg(S):0);
    battle.monHp-=d;heroAtk=1;monHurt=1;shake=10;flash=.6;burst(.74,crit?'💥':'⭐');
    var coins=8+battle.combo*2;S.coins+=coins;S.xp+=12+battle.combo*2;
    msg='✅ ضربة صحيحة! ضرر '+d+(crit?' 🎯 ضربة قاضية!':'')+' • +'+coins+' 🪙';
  }else{battle.combo=0;var hd=8+battle.stage+(battle.boss?8:0);battle.heroHp-=hd;
    monAtk=1;heroHurt=1;shake=14;burst(.24,'💔');
    msg=(oi<0?'⏱️ انتهى الوقت! ':'❌ إجابة غلط! ')+'الوحش ضربك ضرر '+hd+'. الصح: '+esc(q.options[q.correct]);}
  var nl=1+Math.floor(S.xp/200);if(nl>S.level){S.level=nl;msg+=' ⭐ ارتقيت لمستوى '+nl+'!';burst(.5,'🎉');}
  save(S);hud();
  var after=document.getElementById('ab-after');
  after.innerHTML='<div class="ab-exp'+(right?'':' bad')+'"><b>'+msg+'</b>'+(q.explanation?'<br>📖 '+esc(q.explanation):'')+'</div>'+
   '<button class="ab-btn" id="ab-next">'+(battle.monHp<=0?'🏆 انتصر!':battle.heroHp<=0?'💀 انتهت المعركة':'⚔️ السؤال التالي')+'</button>';
  after.querySelector('#ab-next').onclick=function(){
    if(battle.monHp<=0)return victory();
    if(battle.heroHp<=0)return defeat();
    nextQ();};
  after.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function victory(){
  var reward=40+battle.stage*10+(battle.boss?120:0);S.coins+=reward;S.xp+=50+battle.stage*5;S.wins++;
  if(battle.stage>=S.unlocked&&S.unlocked<25)S.unlocked=battle.stage+1;
  if(S.stage<25)S.stage=battle.stage+1;
  save(S);burst(.5,'🏆');burst(.74,'🪙');
  panel().innerHTML='<div class="ab-q">🏆 انتصرت على '+esc(battle.monName)+'!</div><p>المكافأة +'+reward+' 🪙 • فتحت مرحلة '+S.unlocked+' • مستواك ⭐ '+S.level+'</p>'+
   '<button class="ab-btn" id="ab-again">▶️ المرحلة التالية</button><button class="ab-btn ghost" id="ab-map">🗺️ الخريطة</button><button class="ab-btn ghost" id="ab-shop2">🛒 الترقيات</button>';
  battle=null;hud();
  panel().querySelector('#ab-again').onclick=startBattle;
  panel().querySelector('#ab-map').onclick=home;
  panel().querySelector('#ab-shop2').onclick=shop;
}
function defeat(){
  panel().innerHTML='<div class="ab-q">💀 هزمك الوحش هذه المرة — راجع الشروحات وارجع أقوى.</div><p>عملاتك وترقياتك محفوظة. اشترِ جرعة أو رقِّ درعك.</p>'+
   '<button class="ab-btn" id="ab-retry">🔁 حاول مجددًا</button><button class="ab-btn ghost" id="ab-map">🗺️ الخريطة</button><button class="ab-btn ghost" id="ab-shop2">🛒 الترقيات</button>';
  battle=null;hud();
  panel().querySelector('#ab-retry').onclick=startBattle;
  panel().querySelector('#ab-map').onclick=home;
  panel().querySelector('#ab-shop2').onclick=shop;
}
function close(){if(battle)clearInterval(battle.timer);battle=null;cancelAnimationFrame(raf);
  if(root)root.remove();root=null;document.body.style.overflow='';}
function open(){
  css();if(root)return;
  S=load();
  root=el('div');root.id='apex-battle';root.dir='rtl';
  root.innerHTML='<div class="ab-top"></div><canvas></canvas><div class="ab-panel"></div>';
  document.body.append(root);document.body.style.overflow='hidden';
  home();raf=requestAnimationFrame(drawScene);
}
window.apexBattleOpen=open;
window.__apexBattleTest={bank:BANK.length,worlds:WORLDS.length,upgrades:UPGRADES.length,def:def,maxHp:maxHp,dmg:dmg};
})();
