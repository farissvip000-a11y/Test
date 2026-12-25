(function() {
  "use strict";
  var VERSION = "5.309";
  var EMOJI_RE = /^[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\s]+$/u;
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var STATE_ICON = { empty: "\u25CB", loading: "", error: "!", success: "\u2713", warning: "\u26A0", info: "i", offline: "\u25CC" };
  var STATE_ROLE = { error: "alert", loading: "status", success: "status", offline: "status" };
  function stateHTML(opts) {
    opts = opts || {};
    var kind = STATE_ICON.hasOwnProperty(opts.kind) ? opts.kind : "empty";
    var icon = kind === "loading" ? '<span class="ds-spinner" aria-hidden="true"></span>' : '<span aria-hidden="true">' + esc(opts.icon || STATE_ICON[kind]) + "</span>";
    var action = opts.actionLabel ? '<div class="ds-state__actions"><button type="button" class="btn" data-ds-action>' + esc(opts.actionLabel) + "</button></div>" : "";
    return '<div class="ds-state ds-state--' + kind + (opts.compact ? " ds-state--compact" : "") + '"' + (STATE_ROLE[kind] ? ' role="' + STATE_ROLE[kind] + '"' : "") + (kind === "loading" ? ' aria-busy="true"' : "") + '><span class="ds-state__icon">' + icon + "</span>" + (opts.title ? '<h3 class="ds-state__title">' + esc(opts.title) + "</h3>" : "") + (opts.body ? '<p class="ds-state__body">' + esc(opts.body) + "</p>" : "") + action + "</div>";
  }
  function skeletonHTML(lines) {
    var n = Math.max(1, Math.min(8, lines || 3)), out = "";
    for (var i = 0; i < n; i++) out += '<div class="ds-skel-line' + (i === n - 1 ? " short" : "") + '"></div>';
    return '<div class="ds-skeleton" aria-busy="true" role="status" style="display:grid;gap:10px">' + out + "</div>";
  }
  function normalizeButton(btn) {
    if (!btn || btn.dataset.dsNorm) return;
    btn.dataset.dsNorm = "1";
    var text = (btn.textContent || "").trim();
    var iconOnly = btn.classList.contains("icon") || text && text.length <= 3 && EMOJI_RE.test(text) || !text && btn.querySelector("svg");
    if (iconOnly && !btn.getAttribute("aria-label")) {
      var name = btn.getAttribute("title") || text;
      if (name) btn.setAttribute("aria-label", name);
    }
    if (text && text.length <= 3 && EMOJI_RE.test(text) && !btn.querySelector(".ic-emoji")) {
      btn.innerHTML = '<span class="ic-emoji" aria-hidden="true">' + esc(text) + "</span>";
    }
    btn.querySelectorAll("svg.ic").forEach(function(s) {
      s.setAttribute("aria-hidden", "true");
    });
  }
  function enhanceModal(box) {
    if (!box || box.dataset.dsSheet) return;
    box.dataset.dsSheet = "1";
    var actions = box.querySelector(":scope > .actions");
    if (actions) actions.classList.add("form-actions");
    requestAnimationFrame(function() {
      if (box.scrollHeight > box.clientHeight + 40) box.classList.add("is-long");
    });
  }
  function enhanceUpdatePill(el) {
    if (!el || el.dataset.dsPill) return;
    el.dataset.dsPill = "1";
    if (el.id === "zb-sw-update") {
      var x = document.createElement("button");
      x.type = "button";
      x.className = "apex-update-x";
      x.textContent = "\u2715";
      x.setAttribute("aria-label", "\u0625\u062E\u0641\u0627\u0621 \u062A\u0646\u0628\u064A\u0647 \u0627\u0644\u062A\u062D\u062F\u064A\u062B \xB7 Dismiss update notice");
      x.addEventListener("click", function(e) {
        e.stopPropagation();
        el.remove();
      });
      el.appendChild(x);
    }
  }
  function labelZolaiButton() {
    document.querySelectorAll("#zb-boot-fab,.zb-fab").forEach(function(fab) {
      for (var i = 0; i < fab.childNodes.length; i++) {
        var n = fab.childNodes[i];
        if (n.nodeType === 3 && n.textContent.trim() === "\u0632") {
          n.textContent = "\u0632\u0648\u0644\u0627\u064A";
          break;
        }
      }
    });
  }
  function deviceClass() {
    var w = innerWidth, h = innerHeight, land = w > h;
    if (w <= 380) return "phone-s";
    if (w <= 600) return land ? "phone-l" : "phone";
    if (!land && w <= 1100) return "tablet-p";
    if (land && w < 1200) return "tablet-l";
    return "laptop";
  }
  function paintDevice() {
    try {
      var root = document.documentElement;
      root.dataset.deviceClass = deviceClass();
      root.dataset.orientation = innerWidth > innerHeight ? "landscape" : "portrait";
    } catch (e) {
    }
  }
  function clampFloaters() {
    try {
      var nav = document.getElementById("bottomnav");
      var navH = nav && getComputedStyle(nav).display !== "none" ? nav.offsetHeight : 0;
      document.querySelectorAll(".fp-root,.zb-fab").forEach(function(el) {
        if (!el.style.left && !el.style.top) return;
        var w = el.offsetWidth || 56, h = el.offsetHeight || 56;
        var x = Math.min(Math.max(4, el.offsetLeft), Math.max(4, innerWidth - w - 4));
        var y = Math.min(Math.max(4, el.offsetTop), Math.max(4, innerHeight - navH - h - 8));
        el.style.left = x + "px";
        el.style.top = y + "px";
        el.style.right = "auto";
        el.style.bottom = "auto";
      });
    } catch (e) {
    }
  }
  var anPoll = null;
  function anatomyWait() {
    var root = document.querySelector(".an-root:not(.an-studio-root)");
    if (!root) {
      if (anPoll) {
        clearInterval(anPoll);
        anPoll = null;
      }
      return;
    }
    if (window.ApexAnatomyStudio) root.classList.add("ds-an-waiting");
    if (!anPoll) {
      var tries = 0;
      anPoll = setInterval(function() {
        tries++;
        var r = document.querySelector(".an-root:not(.an-studio-root)");
        if (!r || tries > 40) {
          clearInterval(anPoll);
          anPoll = null;
          if (r) r.classList.remove("ds-an-waiting");
          return;
        }
        if (window.ApexAnatomyStudio) r.classList.add("ds-an-waiting");
      }, 400);
    }
  }
  function scan(root) {
    try {
      labelZolaiButton();
      anatomyWait();
      clampFloaters();
      (root || document).querySelectorAll("button").forEach(normalizeButton);
      (root || document).querySelectorAll(".modal").forEach(enhanceModal);
      ["apex-update-banner", "apex-updated-note", "zb-sw-update"].forEach(function(id) {
        enhanceUpdatePill(document.getElementById(id));
      });
    } catch (e) {
    }
  }
  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function() {
      queued = false;
      scan(document);
    });
  }
  function init() {
    paintDevice();
    scan(document);
    var rzQueued = false;
    addEventListener("resize", function() {
      if (rzQueued) return;
      rzQueued = true;
      requestAnimationFrame(function() {
        rzQueued = false;
        paintDevice();
        clampFloaters();
      });
    }, { passive: true });
    addEventListener("orientationchange", function() {
      setTimeout(function() {
        paintDevice();
        clampFloaters();
      }, 60);
    }, { passive: true });
    try {
      var mo = new MutationObserver(queue);
      mo.observe(document.body, { childList: true, subtree: false });
      var view = document.getElementById("view");
      if (view) mo.observe(view, { childList: true, subtree: false });
    } catch (e) {
    }
    addEventListener("hashchange", queue, { passive: true });
    addEventListener("click", function() {
      setTimeout(queue, 80);
    }, { passive: true, capture: true });
  }
  var api = {
    version: VERSION,
    stateHTML,
    skeletonHTML,
    emptyHTML: function(o) {
      return stateHTML(Object.assign({ kind: "empty" }, o));
    },
    errorHTML: function(o) {
      return stateHTML(Object.assign({ kind: "error" }, o));
    },
    successHTML: function(o) {
      return stateHTML(Object.assign({ kind: "success" }, o));
    },
    loadingHTML: function(o) {
      return stateHTML(Object.assign({ kind: "loading" }, o));
    },
    scan,
    deviceClass,
    clampFloaters,
    _esc: esc
  };
  if (typeof window !== "undefined") {
    window.ApexDesign = api;
    if (typeof document !== "undefined" && document.body) init();
    else if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
