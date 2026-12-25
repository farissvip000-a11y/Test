/* APEX v5.333 screen tagging for the redesign layer (layout only). */
(function(){'use strict';
 function route(){var h=(location.hash||'').replace(/^#\//,'');
  var r=h.indexOf('ai')===0?'ai':h.indexOf('library')===0?'library':h.indexOf('exams')===0?'exams':'other';
  document.body.setAttribute('data-v33-route',r);}
 addEventListener('hashchange',route);route();
 window.ApexV5333={route:route};
})();
