(function() {
  "use strict";
  if (window.ApexControls) return;
  var BUSY_SHOW_MS = 150, BAR_MS = 800, STILL_MS = 2e4, RELEASE_MS = 12e4;
  var busyMap = /* @__PURE__ */ new WeakMap();
  var longCount = 0, barEl = null, lastToast = { msg: "", at: 0 };
  var slow = [];
  var ar = function() {
    return (document.documentElement.lang || "ar") !== "en";
  };
  var L = function(a, e) {
    return ar() ? a : e;
  };
  function toastBox() {
    var box = document.getElementById("toasts");
    if (!box) {
      box = document.createElement("div");
      box.id = "toasts";
      box.setAttribute("aria-live", "polite");
      (document.body || document.documentElement).appendChild(box);
    }
    return box;
  }
  function toast(msg, kind, ms) {
    var now = Date.now();
    if (msg === lastToast.msg && now - lastToast.at < 4e3) return;
    lastToast = { msg, at: now };
    try {
      var box = toastBox();
      while (box.children.length >= 3) box.firstChild.remove();
      var el = document.createElement("div");
      el.className = "toast apex-toast " + (kind || "");
      if (kind === "err") el.setAttribute("role", "alert");
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(function() {
        try {
          el.remove();
        } catch (e) {
        }
      }, ms || (kind === "err" ? 6500 : 3600));
    } catch (e) {
    }
  }
  function errText(e) {
    var raw = String(e && e.message || e || "").trim();
    var low = raw.toLowerCase();
    if (!navigator.onLine || /failed to fetch|network|load failed|err_internet|err_network/.test(low))
      return L(
        "\u0645\u0627\u0641\u064A \u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0646\u062A \u062D\u0627\u0644\u064A\u0627\u064B\u060C \u0641\u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0645\u0627 \u0627\u0643\u062A\u0645\u0644\u062A. \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0645\u062D\u0641\u0648\u0638\u0629\u061B \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A \u0628\u0639\u062F \u0645\u0627 \u064A\u0631\u062C\u0639 \u0627\u0644\u0646\u062A.",
        "No internet connection right now, so this did not finish. Your local data is safe; retry when you are back online."
      );
    if (/quota|storage|indexeddb|database.*(full|closed)|no space/.test(low))
      return L(
        "\u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632 \u0645\u0627 \u0643\u0627\u0641\u064A\u0629 \u0623\u0648 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0634\u063A\u0648\u0644\u0629. \u062D\u0631\u0651\u0631 \u0645\u0633\u0627\u062D\u0629 \u062B\u0645 \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A\u061B \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0645\u0627 \u0627\u062A\u0645\u0633\u062D\u062A.",
        "Device storage is full or the database is busy. Free some space and retry; your current data was not deleted."
      );
    if (/notallowed|permission|denied/.test(low))
      return L(
        "\u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0631\u0641\u0636 \u0627\u0644\u0625\u0630\u0646 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 (\u0645\u064A\u0643\u0631\u0648\u0641\u0648\u0646/\u0643\u0627\u0645\u064A\u0631\u0627/\u0645\u0644\u0641\u0627\u062A). \u0641\u0639\u0651\u0644 \u0627\u0644\u0625\u0630\u0646 \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u062B\u0645 \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A.",
        "The browser denied a needed permission (mic/camera/files). Allow it in browser settings and retry."
      );
    if (/timeout|timed out|deadline/.test(low))
      return L(
        "\u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0623\u062E\u062F\u062A \u0648\u0642\u062A \u0623\u0637\u0648\u0644 \u0645\u0646 \u0627\u0644\u0644\u0627\u0632\u0645 \u0648\u0627\u062A\u0648\u0642\u0641\u062A. \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A\u060C \u0648\u0644\u0648 \u0627\u062A\u0643\u0631\u0631\u062A \u0642\u0644\u0651\u0644 \u062D\u062C\u0645 \u0627\u0644\u0645\u0644\u0641 \u0623\u0648 \u0627\u0644\u0634\u0628\u0643\u0629.",
        "This took too long and was stopped. Retry; if it repeats, try a smaller file or a better network."
      );
    if (/401|403|api.?key|unauthorized|invalid.*key/.test(low))
      return L(
        "\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0623\u0648 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0631\u0641\u0648\u0636 \u0645\u0646 \u0627\u0644\u062E\u062F\u0645\u0629. \u0631\u0627\u062C\u0639 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u062B\u0645 \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A.",
        "The service rejected the key or sign-in. Check the key saved on your device in Settings and retry."
      );
    if (/429|rate|too many/.test(low))
      return L(
        "\u0627\u0644\u062E\u062F\u0645\u0629 \u0645\u0632\u062F\u062D\u0645\u0629 \u0623\u0648 \u0648\u0635\u0644\u062A \u062D\u062F \u0627\u0644\u0637\u0644\u0628\u0627\u062A \u0645\u0624\u0642\u062A\u0627\u064B. \u0627\u0633\u062A\u0646\u0649 \u062F\u0642\u064A\u0642\u0629 \u0648\u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A.",
        "The service is busy or rate-limited for now. Wait a minute and retry."
      );
    var detail = raw && raw.length <= 110 ? " (" + raw + ")" : "";
    return L(
      "\u062D\u062F\u062B \u062E\u0637\u0623 \u0648\u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0645\u0627 \u0627\u0643\u062A\u0645\u0644\u062A. \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A\u061B \u0644\u0648 \u0627\u062A\u0643\u0631\u0631 \u0635\u0648\u0651\u0631 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u062F\u064A \u0648\u0627\u0628\u0639\u062B\u0647\u0627 \u0644\u0632\u0648\u0644\u0627\u064A.",
      "Something went wrong and this did not finish. Retry; if it repeats, screenshot this message for Zolai."
    ) + detail;
  }
  function isAbort(e) {
    return !!e && (e.name === "AbortError" || /^(abort|cancel)/i.test(String(e.message || "")));
  }
  function reportError(e, where) {
    if (isAbort(e)) return;
    try {
      console.error("[apex-controls]", where || "click", e);
    } catch (x) {
    }
    toast(errText(e), "err");
  }
  function bar(on) {
    longCount = Math.max(0, longCount + (on ? 1 : -1));
    try {
      if (longCount > 0 && !barEl) {
        barEl = document.createElement("div");
        barEl.id = "apex-controls-bar";
        barEl.setAttribute("role", "progressbar");
        barEl.setAttribute("aria-label", L("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u0646\u0641\u064A\u0630", "Working"));
        barEl.innerHTML = "<i></i>";
        (document.body || document.documentElement).appendChild(barEl);
      }
      if (barEl) barEl.classList.toggle("on", longCount > 0);
    } catch (e) {
    }
  }
  function setBusy(el) {
    if (busyMap.has(el)) return null;
    var tok = { t0: Date.now(), timers: [], barOn: false, done: false };
    busyMap.set(el, tok);
    try {
      el.setAttribute("aria-busy", "true");
    } catch (e) {
    }
    tok.timers.push(setTimeout(function() {
      try {
        el.classList.add("apex-busy-show");
        if (el.classList.contains("btn")) el.classList.add("is-loading");
      } catch (e) {
      }
    }, BUSY_SHOW_MS));
    tok.timers.push(setTimeout(function() {
      tok.barOn = true;
      bar(true);
    }, BAR_MS));
    tok.timers.push(setTimeout(function() {
      toast(L("\u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0644\u0633\u0629 \u0634\u063A\u0627\u0644\u0629\u2026 \u0627\u0633\u062A\u0646\u0649 \u0634\u0648\u064A\u0629\u060C \u0645\u0627 \u062A\u0636\u063A\u0637 \u062A\u0627\u0646\u064A.", "Still working\u2026 give it a moment, no need to tap again."), "info", 4200);
    }, STILL_MS));
    tok.timers.push(setTimeout(function() {
      clearBusy(el, tok);
      toast(L(
        "\u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0637\u0627\u0644\u062A \u0634\u062F\u064A\u062F \u0641\u0641\u0643\u0651\u064A\u0646\u0627 \u0627\u0644\u0632\u0631. \u0645\u0645\u0643\u0646 \u062A\u0643\u0648\u0646 \u0644\u0633\u0629 \u0628\u062A\u0643\u0645\u0644 \u0641\u064A \u0627\u0644\u062E\u0644\u0641\u064A\u0629\u061B \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A \u0644\u0648 \u0645\u0627 \u0638\u0647\u0631\u062A \u0646\u062A\u064A\u062C\u0629.",
        "This took very long, so the button was released. It may still finish in the background; retry if nothing appears."
      ), "warn", 6500);
    }, RELEASE_MS));
    return tok;
  }
  function clearBusy(el, tok) {
    if (!tok || tok.done) return;
    tok.done = true;
    tok.timers.forEach(clearTimeout);
    if (tok.barOn) bar(false);
    if (busyMap.get(el) === tok) busyMap.delete(el);
    try {
      el.classList.remove("apex-busy-show");
      el.classList.remove("is-loading");
      el.removeAttribute("aria-busy");
    } catch (e) {
    }
  }
  function isInteractive(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hasAttribute("data-apex-no-busy") || el.hasAttribute("data-apex-repeat")) return false;
    if (el.hasAttribute("aria-pressed")) return false;
    var tag = el.tagName;
    if (tag === "BUTTON" || tag === "SUMMARY") return true;
    if (tag === "INPUT") return /^(button|submit|image)$/i.test(el.type || "");
    if (tag === "A") return !el.getAttribute("href");
    var role = el.getAttribute && el.getAttribute("role");
    return role === "button" || role === "tab" || role === "menuitem";
  }
  function controlOf(node) {
    var el = node && node.nodeType === 1 ? node : null;
    while (el && el !== document.body) {
      if (isInteractive(el)) return el;
      if (el.tagName === "BUTTON" || el.tagName === "A") return null;
      el = el.parentElement;
    }
    return null;
  }
  function wrapHandler(fn) {
    if (fn.__apexWrapped) return fn;
    var wrapped = function(ev) {
      var el = ev && ev.currentTarget;
      if (!isInteractive(el) || el.disabled) return fn.apply(this, arguments);
      if (busyMap.has(el)) {
        if (ev.preventDefault) ev.preventDefault();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        return void 0;
      }
      var t0 = window.performance && performance.now ? performance.now() : Date.now();
      var r;
      try {
        r = fn.apply(this, arguments);
      } catch (e) {
        reportError(e, "click-sync");
        return void 0;
      }
      var dt = (window.performance && performance.now ? performance.now() : Date.now()) - t0;
      if (dt > 80) {
        slow.push({ label: (el.textContent || el.getAttribute("aria-label") || el.className || "").trim().slice(0, 40), ms: Math.round(dt), at: Date.now() });
        if (slow.length > 50) slow.shift();
      }
      if (r && typeof r.then === "function") {
        var tok = setBusy(el);
        r.then(function() {
          clearBusy(el, tok);
        }, function(e) {
          clearBusy(el, tok);
          reportError(e, "click-async");
        });
      }
      return r;
    };
    wrapped.__apexWrapped = true;
    wrapped.__apexOrig = fn;
    return wrapped;
  }
  var origAdd = EventTarget.prototype.addEventListener;
  var origRemove = EventTarget.prototype.removeEventListener;
  var wrappedByOrig = /* @__PURE__ */ new WeakMap();
  function translate(fn) {
    if (typeof fn !== "function") return fn;
    var w = wrappedByOrig.get(fn);
    if (!w) {
      w = wrapHandler(fn);
      wrappedByOrig.set(fn, w);
    }
    return w;
  }
  EventTarget.prototype.addEventListener = function(type, fn, opts) {
    if (type === "click" && this && this.nodeType === 1 && typeof fn === "function")
      return origAdd.call(this, type, translate(fn), opts);
    return origAdd.call(this, type, fn, opts);
  };
  EventTarget.prototype.removeEventListener = function(type, fn, opts) {
    if (type === "click" && typeof fn === "function" && wrappedByOrig.has(fn))
      return origRemove.call(this, type, wrappedByOrig.get(fn), opts);
    return origRemove.call(this, type, fn, opts);
  };
  try {
    var proto = window.HTMLElement && HTMLElement.prototype;
    var desc = proto && Object.getOwnPropertyDescriptor(proto, "onclick");
    if (desc && desc.configurable && desc.set && desc.get) {
      var origByEl = /* @__PURE__ */ new WeakMap();
      Object.defineProperty(proto, "onclick", {
        configurable: true,
        enumerable: desc.enumerable,
        get: function() {
          return origByEl.has(this) ? origByEl.get(this) : desc.get.call(this);
        },
        set: function(fn) {
          if (typeof fn === "function") {
            origByEl.set(this, fn);
            desc.set.call(this, translate(fn));
          } else {
            origByEl.delete(this);
            desc.set.call(this, fn);
          }
        }
      });
    }
  } catch (e) {
  }
  origAdd.call(document, "click", function(ev) {
    var el = controlOf(ev.target);
    if (el && busyMap.has(el)) {
      ev.preventDefault();
      ev.stopPropagation();
      ev.stopImmediatePropagation();
    }
  }, true);
  var pressed = null;
  function unpress() {
    if (pressed) {
      try {
        pressed.classList.remove("apex-pressed");
      } catch (e) {
      }
      pressed = null;
    }
  }
  origAdd.call(document, "pointerdown", function(ev) {
    var el = controlOf(ev.target) || ev.target && ev.target.closest && ev.target.closest('a,button,[role="button"]');
    unpress();
    if (el && !el.disabled) {
      pressed = el;
      try {
        el.classList.add("apex-pressed");
      } catch (e) {
      }
    }
  }, { capture: true, passive: true });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function(t) {
    origAdd.call(document, t, unpress, { capture: true, passive: true });
  });
  origAdd.call(document, "scroll", unpress, { capture: true, passive: true });
  var lastRej = 0;
  origAdd.call(window, "unhandledrejection", function(ev) {
    var e = ev && ev.reason;
    if (isAbort(e) || document.hidden) return;
    var now = Date.now();
    if (now - lastRej < 5e3) return;
    lastRej = now;
    reportError(e, "unhandledrejection");
  });
  function yieldPaint() {
    if (window.scheduler && scheduler.yield) return scheduler.yield();
    return new Promise(function(res) {
      requestAnimationFrame(function() {
        setTimeout(res, 0);
      });
    });
  }
  window.ApexControls = {
    version: "controls-max-1",
    isBusy: function(el) {
      return busyMap.has(el);
    },
    slowHandlers: slow,
    toast,
    toastError: function(e) {
      reportError(e, "api");
    },
    /* run fn with busy state on el; rethrows after toasting */
    busy: function(el, fn) {
      var tok = el ? setBusy(el) : null;
      return Promise.resolve().then(fn).then(
        function(v) {
          if (el) clearBusy(el, tok);
          return v;
        },
        function(e) {
          if (el) clearBusy(el, tok);
          reportError(e, "api-busy");
          throw e;
        }
      );
    },
    guard: function(fn) {
      return wrapHandler(fn);
    },
    withTimeout: function(p, ms, labelAr, labelEn) {
      return new Promise(function(res, rej) {
        var t = setTimeout(function() {
          var e = new Error(L(labelAr || "\u0627\u0646\u062A\u0647\u062A \u0645\u0647\u0644\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0629", labelEn || "Operation timed out"));
          e.name = "TimeoutError";
          rej(e);
        }, ms);
        Promise.resolve(p).then(
          function(v) {
            clearTimeout(t);
            res(v);
          },
          function(e) {
            clearTimeout(t);
            rej(e);
          }
        );
      });
    },
    yieldPaint,
    /* chunked long loop: never blocks input for more than budgetMs at a time */
    chunked: function(items, fn, opts) {
      opts = opts || {};
      var budget = opts.budgetMs || 12, i = 0;
      function step() {
        var start = Date.now();
        while (i < items.length && Date.now() - start < budget) {
          fn(items[i], i);
          i++;
        }
        if (opts.onProgress) opts.onProgress(i, items.length);
        if (i < items.length) return yieldPaint().then(step);
        return i;
      }
      return Promise.resolve().then(step);
    }
  };
})();
