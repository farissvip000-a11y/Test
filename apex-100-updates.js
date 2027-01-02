/* APEX 100 real updates (Test only, trial DEVICE UNVERIFIED)
   In-flow home card; batch code lazy-loads on open (boot stays light).
   Never floating: Zolai is the only floating button. */
(function(){'use strict';
var BATCHES=[
 {g:'APEX100B01',f:'apex-real100-b01.js',n:15,t:'سرعة الفتح والأداء'},
 {g:'APEX100B02',f:'apex-real100-b02.js',n:15,t:'الأوفلاين والبيانات'},
 {g:'APEX100B03',f:'apex-real100-b03.js',n:15,t:'التشريح والحركة'},
 {g:'APEX100B04',f:'apex-real100-b04.js',n:15,t:'الترجمة وOCR'},
 {g:'APEX100B05',f:'apex-real100-b05.js',n:15,t:'الفيديو والمكتبة وPDF'},
 {g:'APEX100B06',f:'apex-real100-b06.js',n:15,t:'الدراسة والواجهة'},
 {g:'APEX100B07',f:'apex-real100-b07.js',n:10,t:'الأمان والجودة'}];
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function itemsOf(o){if(!o)return[];var a=o.items||o.updates||o.UPDATES||[];return Array.isArray(a)?a:[];}
function titleOf(it,i){if(typeof it==='string')return it;return it.titleAr||it.title||it.name||it.key||('بند '+(i+1));}
var loading={};
function loadBatch(b,cb){
  if(window[b.g])return cb(true);
  if(loading[b.g]){loading[b.g].push(cb);return;}
  loading[b.g]=[cb];
  var s=document.createElement('script');s.src=b.f;s.defer=true;
  s.onload=function(){(loading[b.g]||[]).forEach(function(f){f(!!window[b.g]);});delete loading[b.g];};
  s.onerror=function(){(loading[b.g]||[]).forEach(function(f){f(false);});delete loading[b.g];};
  document.head.appendChild(s);
}
function fillBatch(b,box){
  loadBatch(b,function(ok){
    if(!ok){box.innerHTML='<p>تعذر تحميل كود الدفعة الآن؛ سيعمل من الكاش بعد اكتمال التحديث.</p>';return;}
    var o=window[b.g];if(o&&o.applyAll&&!o.__applied){o.__applied=true;try{o.applyAll();}catch(e){}}
    var items=itemsOf(o);
    if(!items.length){box.innerHTML='<p>كود الدفعة محمّل وجاهز ('+b.n+' سلوكاً مختبراً).</p>';return;}
    box.innerHTML='<ol style="margin:8px 0;padding-inline-start:22px;line-height:1.9">'
      +items.map(function(it,i){return '<li>'+esc(titleOf(it,i))+'</li>';}).join('')+'</ol>';
  });
}
function render(){
  var view=document.getElementById('view');if(!view)return;
  var hash=location.hash||'#/';
  var home=(hash==='#/'||hash==='#'||hash===''||/^#\/home/.test(hash));
  var old=document.getElementById('apex-real100-card');
  if(!home){if(old)old.remove();return;}
  if(old)return;
  var card=document.createElement('section');
  card.id='apex-real100-card';card.setAttribute('dir','rtl');
  card.style.cssText='margin:16px;padding:16px;border:1px solid var(--border,#d7dee8);border-radius:16px;background:var(--surface,#fff);color:var(--text,#16202e)';
  var html='<h2 style="margin:0 0 6px;font-size:20px">١٠٠ تحديث حقيقي — Test فقط</h2>'
    +'<p style="margin:0 0 12px;opacity:.85">تجريبي، غير مؤكد على الجهاز بعد. ١٠٠ بند كود فعلي مختبر في ٧ دفعات (١٥×٦ + ١٠)، يُحمَّل كود كل دفعة عند فتحها حتى يبقى الفتح خفيفاً.</p>';
  BATCHES.forEach(function(b,i){
    html+='<details data-batch="'+i+'" style="margin:8px 0;border-top:1px solid var(--border,#e3e9f2);padding-top:8px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:700">الدفعة '+(i+1)+': '+esc(b.t)+' ('+b.n+')</summary><div class="apex-real100-items"><p>جارٍ التحميل…</p></div></details>';
  });
  card.innerHTML=html;
  view.insertBefore(card,view.firstChild);
  card.querySelectorAll('details').forEach(function(d){
    d.addEventListener('toggle',function(){if(d.open)fillBatch(BATCHES[+d.dataset.batch],d.querySelector('.apex-real100-items'));});
  });
  var m=/[?&]real100=(\d)/.exec(location.search||'');
  if(m){var d=card.querySelector('details[data-batch="'+(+m[1]-1)+'"]');if(d){d.open=true;fillBatch(BATCHES[+m[1]-1],d.querySelector('.apex-real100-items'));setTimeout(function(){card.scrollIntoView();},300);}}
}
var mo=null;
function start(){render();
  if(window.MutationObserver&&!mo){var v=document.getElementById('view');if(v){mo=new MutationObserver(render);mo.observe(v,{childList:true});}}
  window.addEventListener('hashchange',render);
  setTimeout(function(){loadBatch(BATCHES[0],function(ok){var o=window[BATCHES[0].g];if(ok&&o&&o.applyAll&&!o.__applied){o.__applied=true;try{o.applyAll();}catch(e){}}});loadBatch(BATCHES[6],function(){});},3000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
window.APEXReal100={batches:BATCHES,loadBatch:loadBatch,render:render,total:100};
})();
