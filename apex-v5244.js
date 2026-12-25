/* APEX v5.252 — emergency meeting treatment.
   1) Occlusion audit no longer blind to stage children: buttons/inputs/cards
      inside .an-stage are audited too (canvas + pointer-transparent labels excluded, declared).
   2) Living-model entry labelled with data cost + autosave promise. */
(function(){'use strict';
  function wrap(){
    var V=window.__apexV5238; if(!V||V._apex244) return; V._apex244=true;
    var orig=V.occlusionAudit;
    V.occlusionAudit=function(){
      var a=orig(); var cv=document.querySelector('.an-stage canvas.gl'); if(!cv) return a;
      var c=cv.getBoundingClientRect(); var extra=[];
      document.querySelectorAll('.an-stage button,.an-stage input,.an-stage select,.an-stage .an-card').forEach(function(n){
        var r=n.getBoundingClientRect(); if(!r.width||!r.height) return;
        var cs=getComputedStyle(n); if(cs.display==='none'||cs.visibility==='hidden') return;
        var ix=Math.max(0,Math.min(r.right,c.right)-Math.max(r.left,c.left));
        var iy=Math.max(0,Math.min(r.bottom,c.bottom)-Math.max(r.top,c.top));
        if(ix>2&&iy>2) extra.push({el:n.className||n.tagName,text:(n.textContent||'').trim().slice(0,40),area:Math.round(ix*iy),stageChild:true});
      });
      a.stageBad=extra; a.bad=(a.bad||[]).concat(extra); a.ok=a.bad.length===0; return a;
    };
    document.querySelectorAll('a[href="living-trial/"]').forEach(function(a){
      if(a.dataset.apex244) return; a.dataset.apex244='1';
      a.textContent='🫀 المجسم الحي — قلب ورئتان وهيكل (أول تنزيل ~4.5MB ثم أوفلاين)'; // v5.280: no stale version number in the label
      a.setAttribute('aria-label',a.textContent);
    });
  }
  var mo=new MutationObserver(wrap);
  function boot(){ wrap(); mo.observe(document.body,{childList:true,subtree:true}); }
  if(document.readyState==='loading') addEventListener('DOMContentLoaded',boot); else boot();
  window.__apexV5244={version:'5.250'};
})();
