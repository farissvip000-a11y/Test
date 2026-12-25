(function() {
  "use strict";
  function wrap() {
    var V = window.__apexV5238;
    if (!V || V._apex244) return;
    V._apex244 = true;
    var orig = V.occlusionAudit;
    V.occlusionAudit = function() {
      var a = orig();
      var cv = document.querySelector(".an-stage canvas.gl");
      if (!cv) return a;
      var c = cv.getBoundingClientRect();
      var extra = [];
      document.querySelectorAll(".an-stage button,.an-stage input,.an-stage select,.an-stage .an-card").forEach(function(n) {
        var r = n.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden") return;
        var ix = Math.max(0, Math.min(r.right, c.right) - Math.max(r.left, c.left));
        var iy = Math.max(0, Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top));
        if (ix > 2 && iy > 2) extra.push({ el: n.className || n.tagName, text: (n.textContent || "").trim().slice(0, 40), area: Math.round(ix * iy), stageChild: true });
      });
      a.stageBad = extra;
      a.bad = (a.bad || []).concat(extra);
      a.ok = a.bad.length === 0;
      return a;
    };
    document.querySelectorAll('a[href="living-trial/"]').forEach(function(a) {
      if (a.dataset.apex244) return;
      a.dataset.apex244 = "1";
      a.textContent = "\u{1FAC0} \u0627\u0644\u0645\u062C\u0633\u0645 \u0627\u0644\u062D\u064A \u2014 \u0642\u0644\u0628 \u0648\u0631\u0626\u062A\u0627\u0646 \u0648\u0647\u064A\u0643\u0644 (\u0623\u0648\u0644 \u062A\u0646\u0632\u064A\u0644 ~4.5MB \u062B\u0645 \u0623\u0648\u0641\u0644\u0627\u064A\u0646)";
      a.setAttribute("aria-label", a.textContent);
    });
  }
  var mo = new MutationObserver(wrap);
  function boot() {
    wrap();
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot);
  else boot();
  window.__apexV5244 = { version: "5.250" };
})();
