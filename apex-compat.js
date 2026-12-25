/* APEX legacy compat (Huawei Y6 / Chrome 70+): runtime polyfills only.
   Syntax (?. ?? ||=) is transpiled at build time; this file is ES5-safe
   and must load before every other APEX script. */
(function () {
  'use strict';
  if (typeof window !== 'undefined' && !window.globalThis) window.globalThis = window;
  if (!String.prototype.replaceAll) {
    String.prototype.replaceAll = function (search, replacement) {
      if (search instanceof RegExp) {
        if (!search.global) throw new TypeError('replaceAll regex must be global');
        return this.replace(search, replacement);
      }
      return this.split(String(search)).join(String(replacement));
    };
  }
  function at(n) {
    n = Math.trunc(n) || 0;
    if (n < 0) n += this.length;
    return (n < 0 || n >= this.length) ? undefined : this[n];
  }
  if (!Array.prototype.at) Array.prototype.at = at;
  if (!String.prototype.at) String.prototype.at = at;
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(Object(o), k); };
  if (!Array.prototype.flat) {
    Array.prototype.flat = function (depth) {
      depth = depth === undefined ? 1 : Math.floor(depth);
      var out = [];
      (function walk(arr, d) {
        for (var i = 0; i < arr.length; i++) {
          if (!(i in arr)) continue;
          if (Array.isArray(arr[i]) && d > 0) walk(arr[i], d - 1); else out.push(arr[i]);
        }
      })(this, depth);
      return out;
    };
  }
  if (!Array.prototype.flatMap) {
    Array.prototype.flatMap = function (fn, thisArg) {
      return this.map(fn, thisArg).flat(1);
    };
  }
  if (typeof Promise !== 'undefined' && !Promise.allSettled) {
    Promise.allSettled = function (promises) {
      return Promise.all(Array.prototype.map.call(promises, function (p) {
        return Promise.resolve(p).then(
          function (v) { return { status: 'fulfilled', value: v }; },
          function (r) { return { status: 'rejected', reason: r }; });
      }));
    };
  }
  if (typeof window !== 'undefined' && !window.structuredClone) {
    window.structuredClone = function (v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); };
  }
  try {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues && !crypto.randomUUID) {
      crypto.randomUUID = function () {
        var b = new Uint8Array(16); crypto.getRandomValues(b);
        b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
        var h = []; for (var i = 0; i < 16; i++) h.push(('0' + b[i].toString(16)).slice(-2));
        return h.slice(0,4).join('') + '-' + h.slice(4,6).join('') + '-' + h.slice(6,8).join('') + '-' + h.slice(8,10).join('') + '-' + h.slice(10).join('');
      };
    }
  } catch (e) { /* crypto may be read-only; callers already guard randomUUID */ }
  /* ResizeObserver: no-op stub so unguarded construction cannot kill boot;
     layout code must still work without resize callbacks on old WebView. */
  if (typeof window !== 'undefined' && !window.ResizeObserver) {
    window.ResizeObserver = function () {};
    window.ResizeObserver.prototype.observe = function () {};
    window.ResizeObserver.prototype.unobserve = function () {};
    window.ResizeObserver.prototype.disconnect = function () {};
  }
})();
