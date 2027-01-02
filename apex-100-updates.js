/* APEX 100 real updates (Test only, trial DEVICE UNVERIFIED)
   No home card (Fariss 2027-01-02 ordered the card text removed);
   batch code lazy-loads in background only. Never floating. */
(function(){'use strict';
var BATCHES=[
 {g:'APEX100B01',f:'apex-real100-b01.js',n:15,t:'سرعة الفتح والأداء'},
 {g:'APEX100B02',f:'apex-real100-b02.js',n:15,t:'الأوفلاين والبيانات'},
 {g:'APEX100B03',f:'apex-real100-b03.js',n:15,t:'التشريح والحركة'},
 {g:'APEX100B04',f:'apex-real100-b04.js',n:15,t:'الترجمة وOCR'},
 {g:'APEX100B05',f:'apex-real100-b05.js',n:15,t:'الفيديو والمكتبة وPDF'},
 {g:'APEX100B06',f:'apex-real100-b06.js',n:15,t:'الدراسة والواجهة'},
 {g:'APEX100B07',f:'apex-real100-b07.js',n:10,t:'الأمان والجودة'}];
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
function render(){var old=document.getElementById('apex-real100-card');if(old)old.remove();}
var mo=null;
function start(){render();
  if(window.MutationObserver&&!mo){var v=document.getElementById('view');if(v){mo=new MutationObserver(render);mo.observe(v,{childList:true});}}
  window.addEventListener('hashchange',render);
  setTimeout(function(){loadBatch(BATCHES[0],function(ok){var o=window[BATCHES[0].g];if(ok&&o&&o.applyAll&&!o.__applied){o.__applied=true;try{o.applyAll();}catch(e){}}});loadBatch(BATCHES[6],function(){});},3000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
window.APEXReal100={batches:BATCHES,loadBatch:loadBatch,render:render,total:100};
})();
