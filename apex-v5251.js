(function() {
  "use strict";
  var RESET_KEY = "apex251-anatomy-reset";
  function ar() {
    return (document.documentElement.lang || "ar").indexOf("ar") === 0;
  }
  function onAnatomy() {
    return /^#\/anatomy/.test(location.hash || "");
  }
  function root() {
    return document.querySelector(".an-root");
  }
  function navVisible(r) {
    if (!r) return false;
    if (r.classList.contains("apex238-modelonly") || r.classList.contains("apex238-navfold")) return false;
    var nav = r.querySelector(".an-nav");
    if (!nav) return false;
    var cs = getComputedStyle(nav), b = nav.getBoundingClientRect();
    return cs.display !== "none" && cs.visibility !== "hidden" && b.height > 8 && b.bottom > 0 && b.top < innerHeight;
  }
  function panelOpen(r) {
    return !!(r && (r.classList.contains("apex238-panelopen") || r.querySelector(".apex238-panel.has") || document.getElementById("decisive-spotter") && !document.getElementById("decisive-spotter").hidden));
  }
  function showMenu(r) {
    if (!r) return false;
    r.classList.remove("apex238-modelonly", "apex238-navfold", "apex238-panelopen", "apex238-panelfull");
    try {
      var lay = JSON.parse(localStorage.getItem("apex.v5238.layout") || "{}");
      if (lay.navFold || lay.modelOnly) {
        lay.navFold = false;
        lay.modelOnly = false;
        localStorage.setItem("apex.v5238.layout", JSON.stringify(lay));
      }
    } catch (e) {
    }
    var spot = document.getElementById("decisive-spotter");
    if (spot && !spot.hidden) spot.hidden = true;
    var tog = r.querySelector(".an-spotter-toggle");
    var togLabel = ar() ? "\u{1F3AF} \u0645\u062D\u0637\u0629 \u0627\u0644\u062A\u062F\u0631\u064A\u0628" : "\u{1F3AF} Training station";
    if (tog) {
      if (!tog.getAttribute || tog.getAttribute("aria-expanded") !== "false") tog.setAttribute("aria-expanded", "false");
      if (tog.textContent !== togLabel) tog.textContent = togLabel;
    }
    var nav = r.querySelector(".an-nav");
    if (nav && !navVisible(r)) {
      try {
        scrollTo(0, 0);
      } catch (e) {
      }
      nav.scrollIntoView({ block: "start" });
    }
    syncExit(r);
    return navVisible(r);
  }
  function syncExit(r) {
    r = r || root();
    if (!r) return;
    var x = r.querySelector(".an-exit");
    if (!x) return;
    var menu = navVisible(r) && !panelOpen(r);
    var label = menu ? ar() ? "\u2715 \u062E\u0631\u0648\u062C \u0645\u0646 \u0627\u0644\u062A\u0634\u0631\u064A\u062D" : "\u2715 Exit anatomy" : ar() ? "\u2B06 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u062A\u0634\u0631\u064A\u062D" : "\u2B06 Anatomy menu";
    if (x.textContent !== label) x.textContent = label;
    var state = menu ? "menu" : "model";
    if (x.dataset.apex251State !== state) x.dataset.apex251State = state;
    if (!x.getAttribute || x.getAttribute("aria-label") !== label) x.setAttribute("aria-label", label);
  }
  function exitStep() {
    var r = root();
    if (r && (!navVisible(r) || panelOpen(r))) {
      showMenu(r);
      return "menu";
    }
    try {
      sessionStorage.setItem(RESET_KEY, "1");
    } catch (e) {
    }
    location.hash = "#/today";
    return "today";
  }
  function ensureChips(r) {
    if (!r) return;
    var top = r.querySelector(".apex238-top") || r;
    var x = r.querySelector(".an-exit");
    if (!x) {
      x = document.createElement("button");
      x.type = "button";
      x.className = "an-chip an-exit";
      top.appendChild(x);
    }
    if (!x.dataset.apex251) {
      x.dataset.apex251 = "1";
      x.onclick = function(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        exitStep();
      };
    }
    if (!r.querySelector(".an-menu251")) {
      var m = document.createElement("button");
      m.type = "button";
      m.className = "an-chip an-menu251";
      m.textContent = ar() ? "\u2630 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u062A\u0634\u0631\u064A\u062D" : "\u2630 Anatomy menu";
      m.onclick = function() {
        showMenu(root());
      };
      top.appendChild(m);
    }
    syncExit(r);
  }
  var wasAnatomy = false;
  function route() {
    var now = onAnatomy();
    var r0 = now ? root() : null;
    var trapped = !!(r0 && (r0.classList.contains("apex238-modelonly") || r0.classList.contains("apex238-navfold")));
    if (now && (!wasAnatomy || trapped)) {
      var tries = 0;
      (function settle() {
        var r = root();
        if (r) {
          ensureChips(r);
          if (showMenu(r)) return;
        }
        if (++tries < 8 && onAnatomy()) setTimeout(settle, 150);
      })();
      try {
        sessionStorage.removeItem(RESET_KEY);
      } catch (e) {
      }
    }
    wasAnatomy = now;
  }
  var moScheduled = false, moFires = [], moDead = false;
  var mo = new MutationObserver(function(muts) {
    if (moDead || !onAnatomy()) return;
    var relevant = false;
    for (var i = 0; i < muts.length; i++) {
      var t = muts[i].target;
      var inChip = t && t.closest && t.closest(".an-exit,.an-menu251");
      if (!inChip) {
        relevant = true;
        break;
      }
    }
    if (!relevant || moScheduled) return;
    moScheduled = true;
    setTimeout(function() {
      moScheduled = false;
      var now = Date.now();
      moFires = moFires.filter(function(ts) {
        return now - ts < 1e3;
      });
      moFires.push(now);
      if (moFires.length > 60) {
        moDead = true;
        try {
          mo.disconnect();
        } catch (e) {
        }
        return;
      }
      if (!onAnatomy()) return;
      var r = root();
      if (r) ensureChips(r);
    }, 60);
  });
  function boot() {
    route();
    addEventListener("hashchange", route);
    addEventListener("popstate", route);
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot);
  else boot();
  window.__apexV5251 = { version: "5.253", showMenu, exitStep, navVisible, syncExit };
})();
