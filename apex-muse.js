(function() {
  "use strict";
  var CFG_KEY = "apex-muse-config", OUT_KEY = "apex-muse-outbox", MSG_KEY = "apex-muse-msgs", SEEN_KEY = "apex-muse-seen", AVA_KEY = "apex-avatars-v1";
  var DEFAULT_NAME = "Muse";
  var MAX_FILE = 100 * 1024 * 1024, MAX_TEXT = 2e4;
  var POLL_FAST_MS = 4e3, POLL_IDLE_MS = 6e4, POLL_BACKOFF_MS = 6e4, POLL_BG_MS = 9e5; /* v5.391 data-quiet: waiting 4s, panel idle 60s, background 15min */
  function cleanName(n) {
    return String(n || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 24) || DEFAULT_NAME;
  }
  function museButtonLabel(name2, online) {
    return cleanName(name2) + (online === false ? " \u2022 \u0623\u0648\u0641\u0644\u0627\u064A\u0646" : "");
  }
  function normalizeBase(url) {
    var u = String(url || "").trim().replace(/\/+$/, "");
    if (!/^https:\/\/[^\s]+$/i.test(u) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(u)) return null;
    return u;
  }
  function stateLabel(state, name2) {
    if (state === "queued_offline") return "\u0641\u064A \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u2014 \u062A\u064F\u0631\u0633\u0644 \u0639\u0646\u062F \u0639\u0648\u062F\u0629 \u0627\u0644\u0646\u062A";
    if (state === "uploading") return "\u062C\u0627\u0631\u064D \u0627\u0644\u0631\u0641\u0639\u2026";
    if (state === "pending" || state === "claimed") return "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 " + cleanName(name2);
    if (state === "answered") return "\u0631\u062F\u0651 " + cleanName(name2);
    return state || "";
  }
  function lastSeenLabel(museOnline2, lastMuseTs2, now) {
    now = now || Date.now();
    if (museOnline2) return "\u0645\u062A\u0635\u0644 \u0627\u0644\u0622\u0646";
    if (lastMuseTs2) {
      var mins = Math.max(1, Math.round((now - lastMuseTs2) / 6e4));
      if (mins < 60) return "\u0622\u062E\u0631 \u0638\u0647\u0648\u0631 \u0642\u0628\u0644 " + mins + " \u062F\u0642\u064A\u0642\u0629";
      var hrs = Math.round(mins / 60);
      if (hrs < 24) return "\u0622\u062E\u0631 \u0638\u0647\u0648\u0631 \u0642\u0628\u0644 " + hrs + " \u0633\u0627\u0639\u0629";
      return "\u0622\u062E\u0631 \u0638\u0647\u0648\u0631 \u0642\u0628\u0644 " + Math.round(hrs / 24) + " \u064A\u0648\u0645";
    }
    return "\u0622\u062E\u0631 \u0638\u0647\u0648\u0631 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0645\u0646 \u0627\u0644\u062E\u0627\u062F\u0645 \u0628\u0639\u062F";
  }
  function normalizeMsg(m) {
    var reply = null;
    if (m.reply && (m.reply.text || m.reply.attachment || m.reply.b64)) reply = { text: m.reply.text || "", ts: m.reply.ts || null, b64: m.reply.b64 || null, has_b64: !!(m.reply.b64 || m.reply.has_b64), att_name: m.reply.att_name || m.reply.attachment && m.reply.attachment.name || null, att_mime: m.reply.att_mime || m.reply.attachment && m.reply.attachment.mime || null };
    else if (m.reply_text || m.reply_b64 || m.reply_has_b64 || m.reply_parts) reply = { text: m.reply_text || "", ts: null, b64: m.reply_b64 || null, has_b64: !!(m.reply_b64 || m.reply_has_b64 || m.reply_parts), att_name: m.reply_name || m.reply_att_name || null, att_mime: m.reply_mime || m.reply_att_mime || null, att_size: m.reply_size || null, parts: m.reply_parts || null, quote: m.reply_quote || null };
    return {
      id: m.id || null,
      client_id: m.client_id,
      text: m.text || "",
      attachment_name: m.attachment_name || m.attachment && m.attachment.name || null,
      attachment_b64: m.attachment_b64 || null,
      attachment_mime: m.attachment_mime || m.att_mime || m.attachment && m.attachment.mime || null,
      attachment_size: m.attachment_size || m.att_size || m.attachment && m.attachment.size || null,
      att_has_b64: !!(m.attachment_b64 || m.att_has_b64),
      att_parts: m.att_parts || m.attachment_parts || null,
      state: m.state || "pending",
      reply,
      ts: m.ts || null,
      edited: !!m.edited,
      pinned: !!m.pinned,
      quote: m.quote || null,
      reply_edited: !!m.reply_edited,
      reply_pinned: !!m.reply_pinned,
      /* v5.333 Fariss: internal feature tasks NEVER appear in chat */
      internal: !!(m.internal || /^feat-/.test(String(m.client_id || "")) || /^\[مهمة ميزة/.test(String(m.text || "")))
    };
  }
  function mergeMessages(local, server) {
    var byClient = {}, out = [], cached = {};
    (local || []).forEach(function(m) {
      cached[m.client_id] = normalizeMsg(m);
    });
    (server || []).map(normalizeMsg).forEach(function(m) {
      var old = cached[m.client_id];
      if (m.reply && !m.reply.b64 && old && old.reply && old.reply.b64) m.reply.b64 = old.reply.b64;
      if (!m.attachment_b64 && old && old.attachment_b64) m.attachment_b64 = old.attachment_b64;
      if (old) {
        m.edited = old.edited;
        m.pinned = old.pinned;
        m.quote = old.quote;
        m.reply_edited = old.reply_edited;
        m.reply_pinned = old.reply_pinned;
        m.internal = !!(m.internal || old.internal);
        if (old.edited) m.text = old.text;
      }
      byClient[m.client_id] = m;
      out.push(m);
    });
    (local || []).forEach(function(m) {
      if (!byClient[m.client_id] && m.state === "queued_offline") out.push(normalizeMsg(m));
    });
    return out.sort(function(a, b) {
      return (a.ts || 0) - (b.ts || 0);
    });
  }
  function isInternalMsg(m) {
    return !!(m && (m.internal || /^feat-/.test(String(m.client_id || "")) || /^\[مهمة ميزة/.test(String(m.text || ""))));
  }
  function visibleMsgs(list) {
    return (list || []).filter(function(m) {
      return !isInternalMsg(m);
    });
  }
  function pollDelay(list, failures) {
    if (failures > 0) return Math.min(POLL_BACKOFF_MS, 3e3 * Math.pow(2, Math.min(failures - 1, 3)));
    var waiting = (list || []).some(function(m) {
      return m.state === "pending" || m.state === "claimed" || m.state === "queued_offline";
    });
    return waiting ? POLL_FAST_MS : POLL_IDLE_MS;
  }
  function sniffMime(b64, declared, name2) {
    if (declared && /^(image|video|audio)\//.test(declared)) return declared;
    var h = String(b64 || "").slice(0, 24);
    if (h.indexOf("iVBORw0KGgo") === 0) return "image/png";
    if (h.indexOf("/9j/") === 0) return "image/jpeg";
    if (h.indexOf("R0lGOD") === 0) return "image/gif";
    if (h.indexOf("UklGR") === 0 && (h.indexOf("V0VC") > 0 || h.indexOf("RUJQ") > 0)) return "image/webp";
    if (h.indexOf("UklGR") === 0) return "audio/wav";
    if (h.indexOf("JVBERi") === 0) return "application/pdf";
    if (h.indexOf("SUQz") === 0 || h.indexOf("//u") === 0) return "audio/mpeg";
    if (h.indexOf("T2dnUw") === 0) return "audio/ogg";
    if (h.indexOf("GkXfo") === 0) return "video/webm";
    if (h.indexOf("ZnR5c") > 0) return "video/mp4";
    if (h.indexOf("UEsDB") === 0) {
      var ext = String(name2 || "").toLowerCase();
      if (/\.pptx$/.test(ext)) return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
      if (/\.docx$/.test(ext)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      if (/\.xlsx$/.test(ext)) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      return "application/zip";
    }
    return declared || null;
  }
  var FILE_REF_FULL_MAX = 64 * 1024 * 1024, FILE_REF_SAMPLE = 2 * 1024 * 1024;
  function fingerprintPlan(size) {
    size = Number(size) || 0;
    if (size <= FILE_REF_FULL_MAX) return { mode: "full", ranges: [[0, size]] };
    var mid = Math.floor(size / 2) - Math.floor(FILE_REF_SAMPLE / 2);
    return { mode: "sample", ranges: [[0, FILE_REF_SAMPLE], [mid, mid + FILE_REF_SAMPLE], [size - FILE_REF_SAMPLE, size]] };
  }
  function referencePlan(sha, known, name2, mime, size) {
    return {
      reference_name: name2 || "apex-board-reference.jpg",
      reference_mime: mime || "image/jpeg",
      reference_size: Number(size) || null,
      reference_sha: sha || null,
      reference_ref_only: !!(sha && known),
      reference_b64: null
    };
  }
  function fileRefMarker(sha, name2, size, refOnly) {
    return "[APEX-FILE" + (refOnly ? "-REF" : "") + " sha256=" + sha + ' name="' + String(name2 || "file").replace(/"/g, "") + '" size=' + (Number(size) || 0) + "]";
  }
  function formatSize(bytes) {
    var n = Number(bytes) || 0;
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
    return (n / 1048576).toFixed(1) + " MB";
  }
  function b64Bytes(b64) {
    var l = String(b64 || "").length;
    return Math.floor(l * 3 / 4);
  }
  var CHUNK_CHARS = 7e5;
  var CHUNK_BYTES = 525e3;
  function chunkPlan(b64) {
    var str = String(b64 || ""), parts = [];
    for (var i = 0; i < str.length; i += CHUNK_CHARS) parts.push(str.slice(i, i + CHUNK_CHARS));
    return parts;
  }
  function uploadParts(size) {
    return Math.max(1, Math.ceil((Number(size) || 0) / CHUNK_BYTES));
  }
  function missingParts(total, received) {
    var have = {};
    (received || []).forEach(function(i2) {
      have[i2] = true;
    });
    var out = [];
    for (var i = 0; i < total; i++) if (!have[i]) out.push(i);
    return out;
  }
  function progressPct(done, total) {
    return total ? Math.min(100, Math.floor(done * 100 / total)) : 100;
  }
  function avatarHue(n) {
    var h = 0, str = cleanName(n);
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return h;
  }
  function avatarGradient(n) {
    var h = avatarHue(n);
    return "linear-gradient(145deg,hsl(" + h + ",72%,52%),hsl(" + (h + 70) % 360 + ",78%,42%))";
  }
  function validAvatar(v) {
    return typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 4e5;
  }
  function avatarCropPlan(w, h, size) {
    w = Math.max(1, Math.round(Number(w) || 1));
    h = Math.max(1, Math.round(Number(h) || 1));
    var side = Math.min(w, h);
    return {
      sx: Math.round((w - side) / 2),
      sy: Math.round((h - side) / 2),
      side,
      out: Math.max(64, Math.min(256, Math.round(Number(size) || 256)))
    };
  }
  function sniffImageMime(b) {
    if (!b || b.length < 4) return null;
    var s = function(i, n) {
      var t = "";
      for (var j = 0; j < n; j++) t += String.fromCharCode(b[i + j] || 0);
      return t;
    };
    if (b[0] === 255 && b[1] === 216 && b[2] === 255) return "image/jpeg";
    if (b[0] === 137 && s(1, 3) === "PNG") return "image/png";
    if (s(0, 4) === "GIF8") return "image/gif";
    if (s(0, 4) === "RIFF" && s(8, 4) === "WEBP") return "image/webp";
    if (s(0, 2) === "BM") return "image/bmp";
    if (s(4, 4) === "ftyp") {
      var brand = s(8, 4);
      if (/^(heic|heix|hevc|heim|heis|hevm|hevs|mif1|mif2|msf1)$/.test(brand)) return "image/heic";
      if (/^(avif|avis)$/.test(brand)) return "image/avif";
    }
    var head2 = s(0, Math.min(256, b.length)).replace(/^\s+/, "");
    if (head2.indexOf("<svg") === 0 || head2.indexOf("<?xml") === 0 && head2.indexOf("<svg") > 0) return "image/svg+xml";
    return null;
  }
  function mediaKind(mime, name2) {
    var m = String(mime || "");
    if (m.indexOf("image/") === 0) return "image";
    if (m.indexOf("video/") === 0) return "video";
    if (m.indexOf("audio/") === 0) return "audio";
    if (m === "application/pdf") return "pdf";
    var ext = String(name2 || "").toLowerCase();
    if (/\.(png|jpe?g|webp|gif)$/.test(ext)) return "image";
    if (/\.(mp4|webm|mov)$/.test(ext)) return "video";
    if (/\.(mp3|wav|ogg|m4a)$/.test(ext)) return "audio";
    if (/\.pdf$/.test(ext)) return "pdf";
    return "file";
  }
  var api = {
    sniffMime,
    cleanName,
    museButtonLabel,
    normalizeBase,
    stateLabel,
    lastSeenLabel,
    mergeMessages,
    pollDelay,
    normalizeMsg,
    isInternalMsg,
    visibleMsgs,
    formatSize,
    chunkPlan,
    mediaKind,
    DEFAULT_NAME,
    MAX_FILE,
    CHUNK_BYTES,
    uploadParts,
    missingParts,
    progressPct,
    avatarHue,
    avatarGradient,
    validAvatar,
    avatarCropPlan,
    sniffImageMime,
    fingerprintPlan,
    fileRefMarker,
    FILE_REF_FULL_MAX,
    referencePlan
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  if (typeof window === "undefined" || !window.document) return;
  window.ApexMuseRelay = api;
  function load(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || "null");
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function save(key, v) {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch (e) {
    }
  }
  var cfg = load(CFG_KEY, null);
  var outbox = load(OUT_KEY, []);
  var msgs = load(MSG_KEY, []);
  var museOnline = null, lastMuseTs = null, pollTimer = null, pendingFiles = [], quoteCtx = null, selectMode = false, selected = {}, inboxEtag = null, pollFailures = 0, refreshing = false;
  function name() {
    return cleanName(cfg && cfg.name);
  }
  function configured() {
    return !!(cfg && cfg.base && cfg.token);
  }
  function avatars() {
    var a = load(AVA_KEY, {});
    return a && typeof a === "object" ? a : {};
  }
  function avatarPhoto(kind) {
    var v = avatars()[kind];
    return validAvatar(v) ? v : null;
  }
  function applyAvatar(elm, kind, letter, gradient) {
    if (!elm) return;
    var photo = avatarPhoto(kind);
    var avKey = kind + "|" + (photo ? photo.length + ":" + photo.slice(-24) : letter + "|" + gradient);
    if (elm.dataset && elm.dataset.amrAva === avKey) return;
    if (elm.dataset) elm.dataset.amrAva = avKey;
    if (photo) {
      elm.textContent = "";
      elm.style.background = 'center/cover no-repeat url("' + photo + '")';
    } else {
      elm.textContent = letter;
      elm.style.background = gradient;
    }
  }
  function saveAvatar(kind, dataUrl) {
    var a = avatars();
    if (dataUrl) a[kind] = dataUrl;
    else delete a[kind];
    try {
      localStorage.setItem(AVA_KEY, JSON.stringify(a));
    } catch (e) {
      return false;
    }
    var ok = (avatars()[kind] || null) === (dataUrl || null);
    if (ok) {
      try {
        window.dispatchEvent(new CustomEvent("apex-avatar-changed", { detail: { kind } }));
      } catch (e) {
      }
    }
    return ok;
  }
  function decodeGalleryImage(file, maxDim) {
    maxDim = maxDim || 512;
    function imgFromSrc(src, revoke) {
      return new Promise(function(resolve, reject) {
        var img = new Image();
        img.onload = function() {
          resolve({ src: img, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height, close: function() {
            if (revoke) URL.revokeObjectURL(src);
          } });
        };
        img.onerror = function() {
          if (revoke) URL.revokeObjectURL(src);
          reject(new Error("img"));
        };
        img.src = src;
      });
    }
    return file.slice(0, 512).arrayBuffer().then(function(buf) {
      var mime = sniffImageMime(new Uint8Array(buf));
      var blob = mime && file.type !== mime ? new Blob([file], { type: mime }) : file;
      var attempts = [];
      if (typeof createImageBitmap === "function") {
        attempts.push(function() {
          return createImageBitmap(blob, { imageOrientation: "from-image", resizeWidth: maxDim, resizeQuality: "high" }).then(function(bm) {
            return { src: bm, w: bm.width, h: bm.height, close: function() {
              if (bm.close) bm.close();
            } };
          });
        });
        attempts.push(function() {
          return createImageBitmap(blob, { imageOrientation: "from-image" }).then(function(bm) {
            return { src: bm, w: bm.width, h: bm.height, close: function() {
              if (bm.close) bm.close();
            } };
          });
        });
      }
      attempts.push(function() {
        return imgFromSrc(URL.createObjectURL(blob), true);
      });
      attempts.push(function() {
        return new Promise(function(resolve, reject) {
          var r = new FileReader();
          r.onload = function() {
            var url = String(r.result || "");
            if (mime) url = url.replace(/^data:[^;,]*/, "data:" + mime);
            imgFromSrc(url, false).then(resolve, reject);
          };
          r.onerror = function() {
            reject(new Error("reader"));
          };
          r.readAsDataURL(blob);
        });
      });
      var chain = Promise.reject(new Error("start"));
      attempts.forEach(function(fn) {
        chain = chain.catch(fn);
      });
      return chain.catch(function() {
        var e = new Error("unreadable");
        e.format = mime ? mime.replace("image/", "").toUpperCase() : "";
        throw e;
      });
    });
  }
  function galleryError(e) {
    alert("\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629" + (e && e.format ? " (" + e.format + ")" : "") + "\u060C \u062C\u0631\u0651\u0628 \u0635\u0648\u0631\u0629 \u0623\u062E\u0631\u0649");
  }
  function pickAvatar(kind, done) {
    var inp = document.createElement("input");
    inp.type = "file";
    inp.accept = "image/*,.heic,.heif,.avif,.webp,.bmp";
    inp.setAttribute("aria-label", "\u0627\u062E\u062A\u064A\u0627\u0631 \u0635\u0648\u0631\u0629 \u0623\u0641\u0627\u062A\u0627\u0631 \u0645\u0646 \u0627\u0644\u0645\u0639\u0631\u0636");
    inp.style.cssText = "position:fixed;inset:auto 12px 12px auto;width:52px;height:52px;opacity:.01;z-index:2147483647";
    document.body.appendChild(inp);
    inp.onchange = function() {
      var f = inp.files && inp.files[0];
      if (!f) {
        inp.remove();
        return;
      }
      decodeGalleryImage(f, 512).then(function(d) {
        inp.remove();
        var tries = [[256, 0.82], [192, 0.72], [128, 0.6]], saved = false;
        for (var i = 0; i < tries.length && !saved; i++) {
          var plan = avatarCropPlan(d.w, d.h, tries[i][0]);
          var c = document.createElement("canvas");
          c.width = plan.out;
          c.height = plan.out;
          var cx = c.getContext("2d");
          cx.fillStyle = "#fff";
          cx.fillRect(0, 0, plan.out, plan.out);
          cx.drawImage(d.src, plan.sx, plan.sy, plan.side, plan.side, 0, 0, plan.out, plan.out);
          saved = saveAvatar(kind, c.toDataURL("image/jpeg", tries[i][1]));
        }
        d.close();
        if (!saved) {
          alert("\u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0645\u0645\u062A\u0644\u0626\u0629\u060C \u062C\u0631\u0651\u0628 \u0635\u0648\u0631\u0629 \u0623\u0635\u063A\u0631");
          return;
        }
        renderStatus("\u062A\u0645 \u062D\u0641\u0638 \u0635\u0648\u0631\u0629 \u0627\u0644\u0623\u0641\u0627\u062A\u0627\u0631 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643");
        if (done) done();
      }).catch(function(e) {
        inp.remove();
        galleryError(e);
      });
    };
    inp.click();
  }
  function countRelayBytes(txt, dir) {
    try {
      if (!txt) return;
      var bytes = typeof TextEncoder !== "undefined" ? new TextEncoder().encode(txt).length : txt.length;
      var d = /* @__PURE__ */ new Date();
      var k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      var u = JSON.parse(localStorage.getItem("apex-data-usage-v1") || "{}");
      if (!u.days) u.days = {};
      if (!u.days[k]) u.days[k] = { relay: 0, relay_up: 0, relay_down: 0 };
      u.days[k].relay = (u.days[k].relay || 0) + bytes;
      if (dir === "up") u.days[k].relay_up = (u.days[k].relay_up || 0) + bytes;
      else u.days[k].relay_down = (u.days[k].relay_down || 0) + bytes;
      var keys = Object.keys(u.days).sort();
      while (keys.length > 31) delete u.days[keys.shift()];
      localStorage.setItem("apex-data-usage-v1", JSON.stringify(u));
    } catch (e) {
    }
  }
  function callOnce(path, opts) {
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function() {
      try {
        ctl.abort();
      } catch (e) {
      }
    }, opts.timeoutMs || 6e4) : null;
    if (opts.body) countRelayBytes(JSON.stringify(opts.body), "up");
    return fetch(cfg.base + path, {
      method: opts.method || "GET",
      headers: Object.assign(
        { "content-type": "application/json" },
        cfg.token ? { authorization: "Bearer " + cfg.token } : {},
        opts.headers || {}
      ),
      body: opts.body ? JSON.stringify(opts.body) : void 0,
      signal: ctl ? ctl.signal : void 0
    }).then(function(r) {
      if (r.status === 304) {
        if (timer) clearTimeout(timer);
        return { notModified: true };
      }
      var etag = r.headers && r.headers.get ? r.headers.get("etag") : null;
      return r.text().then(function(txt) {
        countRelayBytes(txt, "down");
        try {
          return JSON.parse(txt || "{}");
        } catch (e) {
          return {};
        }
      }).then(function(j) {
        if (timer) clearTimeout(timer);
        if (!r.ok && r.status !== 409) {
          var e = new Error(j.error || "http_" + r.status);
          e.status = r.status; e.message_ar = j.message_ar || null;
          throw e;
        }
        if (etag) j.__etag = etag;
        return j;
      });
    }, function(e) {
      if (timer) clearTimeout(timer);
      throw e;
    });
  }
  function call(path, opts) {
    opts = opts || {};
    var tries = opts.tries || 5, attempt = 0;
    function go() {
      attempt++;
      return callOnce(path, opts).catch(function(e) {
        var status2 = e && e.status;
        var retryable = !status2 || status2 >= 500 || status2 === 429;
        if (!retryable || attempt >= tries) {
          if (!status2) {
            var ne = new Error("\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0634\u0628\u0643\u0629 \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u2014 \u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0646\u062A \u0648\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629\u060C \u0648\u0633\u064A\u064F\u0633\u062A\u0623\u0646\u0641 \u0627\u0644\u0631\u0641\u0639 \u0645\u0646 \u062D\u064A\u062B \u0648\u0642\u0641");
            ne.code = "network";
            ne.cause = e;
            throw ne;
          }
          throw e;
        }
        var wait = Math.min(15e3, 1e3 * Math.pow(2, attempt - 1)) + Math.random() * 500;
        return new Promise(function(r) {
          setTimeout(r, wait);
        }).then(go);
      });
    }
    return go();
  }
  function wireBody(m) {
    var body2 = {};
    Object.keys(m || {}).forEach(function(k) {
      if (k.charAt(0) !== "_") body2[k] = m[k];
    });
    return body2;
  }
  function postMessage(m) {
    return call("/v1/apex/messages", { method: "POST", body: wireBody(m) }).then(function(r) {
      if (r && r.error === "reference_ref_not_found" && m.reference_ref_only && m._referenceBlob && !m._referenceRetried) {
        m._referenceRetried = true;
        return blobToB64(m._referenceBlob).then(function(b64) {
          m.reference_b64 = b64;
          m.reference_ref_only = false;
          return call("/v1/apex/messages", { method: "POST", body: wireBody(m) });
        }).then(function(r2) {
          if (r2 && !r2.error && m.reference_sha)
            rememberFileRef(m.reference_sha, m.reference_name, m.reference_size);
          return r2;
        });
      }
      if (r && (!r.error || r.error === "file_ref_not_found") && m.reference_b64 && m.reference_sha)
        rememberFileRef(m.reference_sha, m.reference_name, m.reference_size);
      return r;
    });
  }
  function prepareReference(ref) {
    if (!ref || !ref.blob) return Promise.resolve(null);
    return fileFingerprint(ref.blob).then(function(sha) {
      var fields = referencePlan(
        sha,
        sha ? knownFileRef(sha) : false,
        ref.name,
        ref.mime || ref.blob.type,
        ref.blob.size
      );
      fields._referenceBlob = ref.blob;
      if (fields.reference_ref_only) return fields;
      return blobToB64(ref.blob).then(function(b64) {
        fields.reference_b64 = b64;
        return fields;
      });
    }).catch(function() {
      return null;
    });
  }
  var pushBusy = false;
  function b64uToBytes(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function ensurePush() {
    if (pushBusy || !configured()) return Promise.resolve(false);
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return Promise.resolve(false);
    if (Notification.permission !== "granted") return Promise.resolve(false);
    pushBusy = true;
    return navigator.serviceWorker.ready.then(function(reg) {
      return reg.pushManager.getSubscription().then(function(sub) {
        if (sub) return sub;
        return call("/v1/push/key", { tries: 2 }).then(function(j) {
          if (!j || !j.key) throw new Error("no_vapid_key");
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(j.key) });
        });
      });
    }).then(function(sub) {
      var subJson = JSON.stringify(sub.toJSON());
      try {
        var prev = JSON.parse(localStorage.getItem("apex-push-sent-v1") || "null");
        if (prev && prev.json === subJson && Date.now() - prev.ts < 7 * 24 * 36e5) return true;
      } catch (e) {}
      return call("/v1/push", { method: "PUT", body: { sub: sub.toJSON() }, tries: 2 }).then(function() {
        try { localStorage.setItem("apex-push-sent-v1", JSON.stringify({ json: subJson, ts: Date.now() })); } catch (e) {}
        return true;
      });
    }).catch(function() {
      return false;
    }).then(function(ok) {
      pushBusy = false;
      return ok;
    });
  }
  window.__apexPushSubscribe = ensurePush;
  try {
    navigator.serviceWorker && navigator.serviceWorker.addEventListener("message", function(e) {
      if (e.data && e.data.type === "apex-push-resubscribe") ensurePush();
    });
  } catch (e) {
  }
  setTimeout(function() {
    ensurePush();
  }, 4e3);
  function postMessageChunked(m, onProgress) {
    var b64 = m.attachment_b64 || "";
    if (b64.length <= CHUNK_CHARS) return postMessage(m);
    var parts = chunkPlan(b64);
    var head2 = Object.assign({}, m, { attachment_b64: null, attachment_parts: parts.length });
    return postMessage(head2).then(function() {
      return call("/v1/apex/attachment-status?client_id=" + encodeURIComponent(m.client_id), { tries: 2 }).catch(function() {
        return { received: [] };
      });
    }).then(function(st) {
      var have = {};
      (st.received || []).forEach(function(i) {
        have[i] = 1;
      });
      var missing = parts.map(function(data, idx) {
        return idx;
      }).filter(function(idx) {
        return !have[idx];
      });
      var done = parts.length - missing.length;
      if (onProgress && done) onProgress(done, parts.length);
      return missing.reduce(function(p, idx) {
        return p.then(function() {
          return call("/v1/apex/attachment-chunk", { method: "POST", body: { client_id: m.client_id, idx, data: parts[idx] } }).then(function() {
            done++;
            if (onProgress) onProgress(done, parts.length);
          });
        });
      }, Promise.resolve());
    }).then(function() {
      return call("/v1/apex/attachment-complete", { method: "POST", body: { client_id: m.client_id, parts: parts.length } });
    });
  }
  var mediaCache = {};
  var dlProgress = {};
  var upProgress = {};
  var transferring = {};
  function tdb() {
    return new Promise(function(resolve, reject) {
      var req = indexedDB.open("apex-muse-transfer", 1);
      req.onupgradeneeded = function() {
        var db = req.result;
        if (!db.objectStoreNames.contains("uploads")) db.createObjectStore("uploads", { keyPath: "client_id" });
        if (!db.objectStoreNames.contains("media")) db.createObjectStore("media", { keyPath: "id" });
        if (!db.objectStoreNames.contains("dlchunks")) db.createObjectStore("dlchunks", { keyPath: "key" });
      };
      req.onsuccess = function() {
        resolve(req.result);
      };
      req.onerror = function() {
        reject(req.error);
      };
    });
  }
  function tStore(store, mode, fn) {
    return tdb().then(function(db) {
      return new Promise(function(resolve, reject) {
        var tx = db.transaction(store, mode), rq = fn(tx.objectStore(store));
        rq.onsuccess = function() {
          resolve(rq.result);
        };
        rq.onerror = function() {
          reject(rq.error);
        };
      });
    });
  }
  function tPut(store, rec) {
    return tStore(store, "readwrite", function(os) {
      return os.put(rec);
    });
  }
  function tGet(store, key) {
    return tStore(store, "readonly", function(os) {
      return os.get(key);
    });
  }
  function tDel(store, key) {
    return tStore(store, "readwrite", function(os) {
      return os.delete(key);
    });
  }
  function tAll(store) {
    return tStore(store, "readonly", function(os) {
      return os.getAll();
    });
  }
  function sleep(ms) {
    return new Promise(function(r) {
      setTimeout(r, ms);
    });
  }
  function withRetry(fn, tries) {
    var attempt = 0;
    function go() {
      return fn().catch(function(e) {
        attempt++;
        if (attempt >= (tries || 6) || e.status >= 400 && e.status < 500 && e.status !== 409) throw e;
        return sleep(Math.min(3e4, 1e3 * Math.pow(2, attempt - 1))).then(go);
      });
    }
    return go();
  }
  function blobToB64(blob) {
    return blob.arrayBuffer().then(function(buf) {
      var bytes = new Uint8Array(buf), bin = "";
      for (var i = 0; i < bytes.length; i += 32768)
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      return btoa(bin);
    });
  }
  function hexOf(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function(b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }
  function fileFingerprint(blob) {
    if (!blob || !(window.crypto && crypto.subtle && crypto.subtle.digest))
      return Promise.resolve(null);
    var plan = fingerprintPlan(blob.size);
    var reads = plan.ranges.map(function(r) {
      return blob.slice(r[0], r[1]).arrayBuffer();
    });
    return Promise.all(reads).then(function(bufs) {
      var total = bufs.reduce(function(a, b) {
        return a + b.byteLength;
      }, 0) + 16;
      var all = new Uint8Array(total), off = 0;
      var head2 = new TextEncoder().encode("apex-file:" + blob.size + ":" + plan.mode + ":");
      all.set(head2.subarray(0, Math.min(16, head2.length)), 0);
      off = 16;
      bufs.forEach(function(b) {
        all.set(new Uint8Array(b), off);
        off += b.byteLength;
      });
      return crypto.subtle.digest("SHA-256", all);
    }).then(function(d) {
      return (plan.mode === "sample" ? "s" : "") + hexOf(d);
    }).catch(function() {
      return null;
    });
  }
  var FILE_REFS_KEY = "apex-muse-file-refs-v1";
  function rememberFileRef(sha, name2, size) {
    if (!sha) return;
    try {
      var refs = load(FILE_REFS_KEY, {});
      if (!refs || typeof refs !== "object") refs = {};
      refs[sha] = { name: name2 || null, size: Number(size) || 0, ts: Date.now() };
      var keys = Object.keys(refs);
      if (keys.length > 300) keys.sort(function(a, b) {
        return (refs[a].ts || 0) - (refs[b].ts || 0);
      }).slice(0, keys.length - 300).forEach(function(k) {
        delete refs[k];
      });
      save(FILE_REFS_KEY, refs);
    } catch (e) {
    }
  }
  function knownFileRef(sha) {
    try {
      var refs = load(FILE_REFS_KEY, {});
      return !!(sha && refs && refs[sha]);
    } catch (e) {
      return false;
    }
  }
  function tryFileRef(msg, sha) {
    if (!sha) return Promise.resolve(false);
    var ref = {
      client_id: msg.client_id,
      text: msg.text,
      attachment_name: msg.attachment_name || null,
      attachment_mime: msg.attachment_mime || null,
      attachment_size: msg.attachment_size || null,
      attachment_sha: sha,
      attachment_ref_only: true,
      quote: msg.quote || null,
      /* v5.386: reference fields ride the light-source branch too */
      reference_b64: msg.reference_b64 || null,
      reference_name: msg.reference_name || null,
      reference_mime: msg.reference_mime || null,
      reference_size: msg.reference_size || null,
      reference_sha: msg.reference_sha || null,
      reference_ref_only: !!msg.reference_ref_only,
      _referenceBlob: msg._referenceBlob || null,
      _referenceRetried: !!msg._referenceRetried
    };
    return postMessage(ref).then(function(r) {
      if (r && r.file_ref_only) {
        rememberFileRef(sha, msg.attachment_name, msg.attachment_size);
        return "ref";
      }
      if (r && r.error === "file_ref_not_found") return "notfound";
      if (r && r.duplicate) {
        rememberFileRef(sha, msg.attachment_name, msg.attachment_size);
        return "ref";
      }
      var e = new Error("file_ref_check_failed");
      e.code = "network";
      throw e;
    });
  }
  function b64ToBytes(b64) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function cacheMedia(rec) {
    if (mediaCache[rec.id]) URL.revokeObjectURL(mediaCache[rec.id].url);
    mediaCache[rec.id] = {
      url: URL.createObjectURL(rec.blob),
      name: rec.name,
      mime: rec.mime,
      size: rec.size,
      blob: rec.blob
    };
  }
  function loadMediaCache() {
    return tAll("media").then(function(recs) {
      (recs || []).forEach(cacheMedia);
    }).catch(function() {
    });
  }
  function saveToMedia(id, name2, mime, blob) {
    var rec = {
      id,
      name: name2 || "\u0645\u0644\u0641",
      mime: mime || blob.type || null,
      size: blob.size,
      blob,
      ts: Date.now()
    };
    cacheMedia(rec);
    return tPut("media", rec).catch(function() {
      renderStatus("\u0627\u062A\u0646\u0632\u0651\u0644 \u0627\u0644\u0645\u0644\u0641 \u0644\u0643\u0646 \u0627\u0644\u062D\u0641\u0638 \u0641\u064A \u0648\u0633\u0627\u0626\u0637\u064A \u0641\u0634\u0644 \u2014 \u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u062C\u0647\u0627\u0632\u061F");
    }).then(function() {
      return saveToLibrary(id, rec.name, rec.mime, blob);
    });
  }
  function libraryKind(mime, name2) {
    var k = mediaKind(mime, name2), ext = String(name2 || "").toLowerCase();
    if (k !== "file") return k;
    if (/\.(pptx?|ppsx?|potx?|pptm|ppsm|potm|odp)$/.test(ext)) return "pptx";
    if (/\.docx$/.test(ext)) return "docx";
    if (/\.txt$/.test(ext)) return "txt";
    return "other";
  }
  function idbPut(store, rec) {
    return new Promise(function(resolve) {
      var req = indexedDB.open("fariss-uni");
      req.onerror = function() {
        resolve(false);
      };
      req.onsuccess = function() {
        var db = req.result;
        if (!db.objectStoreNames.contains(store)) {
          resolve(false);
          return;
        }
        var rq = db.transaction(store, "readwrite").objectStore(store).put(rec);
        rq.onsuccess = function() {
          resolve(true);
        };
        rq.onerror = function() {
          resolve(false);
        };
      };
    });
  }
  function saveToLibrary(id, name2, mime, blob) {
    var safe = String(id).replace(/[^a-zA-Z0-9_-]/g, "-");
    var docId = "doc-muse-" + safe, blobId = "blob-muse-" + safe;
    return idbGet("documents", docId).then(function(existing) {
      if (existing && existing.blobId) return true;
      return idbPut("blobs", { id: blobId, blob, size: blob.size, type: mime || blob.type || "" }).then(function(okBlob) {
        if (!okBlob) return false;
        return idbPut("documents", {
          id: docId,
          name: name2,
          fileName: name2,
          kind: libraryKind(mime, name2),
          mime: mime || blob.type || null,
          size: blob.size,
          subjectId: null,
          folderId: null,
          blobId,
          favorite: 0,
          lastOpened: 0,
          progress: 0,
          created: Date.now(),
          updated: Date.now(),
          textCache: "\u0645\u0646 \u062F\u0631\u062F\u0634\u0629 " + cleanName(cfg && cfg.name) + " \u2014 \u0645\u062D\u0641\u0648\u0638 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627"
        });
      });
    }).catch(function() {
      return false;
    });
  }
  function showProgress(label, done, total) {
    var bar = document.getElementById("amr-progress");
    if (!bar) return;
    if (!label) {
      bar.style.display = "none";
      return;
    }
    bar.style.display = "flex";
    bar.querySelector(".amr-prog-label").textContent = label + " \u2014 " + progressPct(done, total) + "% (\u062C\u0632\u0621 " + done + "/" + total + ")";
    bar.querySelector(".amr-prog-fill").style.width = progressPct(done, total) + "%";
  }
  function refreshProgressBar() {
    var k;
    for (k in upProgress) return showProgress("\u2B06\uFE0F \u0631\u0641\u0639 " + upProgress[k].name, upProgress[k].done, upProgress[k].total);
    for (k in dlProgress) return showProgress("\u2B07\uFE0F \u062A\u0646\u0632\u064A\u0644 " + dlProgress[k].name, dlProgress[k].done, dlProgress[k].total);
    showProgress(null);
  }
  function runUpload(job) {
    if (transferring["up:" + job.client_id] || !configured()) return Promise.resolve();
    transferring["up:" + job.client_id] = true;
    var head2 = {
      client_id: job.client_id,
      text: job.text || "(\u0645\u0644\u0641)",
      attachment_name: job.name,
      attachment_mime: job.mime,
      attachment_size: job.size,
      attachment_parts: job.parts,
      quote: job.quote || null,
      attachment_sha: job.sha || null
    };
    var shaP = job.sha ? Promise.resolve(job.sha) : fileFingerprint(job.blob).then(function(sha) {
      job.sha = sha;
      head2.attachment_sha = sha;
      return sha;
    });
    return shaP.then(function(sha) {
      if (!sha) {
        renderStatus("\u062A\u0639\u0630\u0651\u0631 \u062D\u0633\u0627\u0628 \u0628\u0635\u0645\u0629 " + job.name + " \u2014 \u0645\u0627 \u0623\u0631\u0633\u0644\u062A \u0627\u0644\u0645\u0644\u0641 \u0639\u0634\u0627\u0646 \u0645\u0627 \u064A\u062A\u0631\u0633\u0644 \u0645\u0631\u062A\u064A\u0646. \u062C\u0631\u0651\u0628 \u0645\u0646 \u0645\u062A\u0635\u0641\u062D \u0622\u0645\u0646 (HTTPS).");
        delete transferring["up:" + job.client_id];
        return null;
      }
      return tryFileRef(head2, sha);
    }).then(function(viaRef) {
      if (viaRef === null) return;
      if (viaRef === "notfound" && knownFileRef(job.sha)) {
        renderStatus("\u0627\u0644\u0645\u0644\u0641 " + job.name + " \u0627\u062A\u0631\u0633\u0644 \u0642\u0628\u0644 \u0643\u062F\u0647 \u2014 \u0645\u0627 \u062D\u0623\u0631\u0641\u0639\u0647 \u062A\u0627\u0646\u064A \u0623\u0628\u062F\u064B\u0627. \u0627\u0644\u0645\u0631\u062C\u0639 \u0627\u0644\u062E\u0641\u064A\u0641 \u0641\u064A \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0648\u062D\u064A\u064F\u0639\u0627\u062F \u0641\u062D\u0635\u0647 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627.");
        delete transferring["up:" + job.client_id];
        setTimeout(function() {
          resumeUploads();
        }, 6e4);
        return;
      }
      if (viaRef === "ref") {
        renderStatus("\u0627\u0644\u0645\u0644\u0641 \u062F\u0647 \u0639\u0646\u062F " + name() + " \u0645\u0646 \u0642\u0628\u0644 \u2014 \u0623\u0631\u0633\u0644\u062A \u0645\u0631\u062C\u0639\u064B\u0627 \u062E\u0641\u064A\u0641\u064B\u0627 \u0628\u0633\u060C \u0628\u062F\u0648\u0646 \u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641 \u2705");
        return finishUpload(job, "pending").then(function() {
          delete transferring["up:" + job.client_id];
          delete upProgress[job.client_id];
          refreshProgressBar();
        });
      }
      return runUploadFull(job, head2);
    }).catch(function(e) {
      renderStatus("\u062A\u0639\u0630\u0651\u0631 \u0641\u062D\u0635 \u0645\u0631\u062C\u0639 " + job.name + " \u2014 \u0645\u0627 \u0631\u0641\u0639\u062A \u0627\u0644\u0645\u0644\u0641 \u0639\u0634\u0627\u0646 \u0645\u0627 \u064A\u062A\u0631\u0633\u0644 \u0645\u0631\u062A\u064A\u0646. \u0625\u0639\u0627\u062F\u0629 \u0641\u062D\u0635 \u062A\u0644\u0642\u0627\u0626\u064A\u0629 \u0628\u0639\u062F \u062B\u0648\u0627\u0646\u064D.");
      delete transferring["up:" + job.client_id];
      setTimeout(function() {
        resumeUploads();
      }, 15e3);
    });
  }
  function runUploadFull(job, head2) {
    if (job.size <= 4194304 && job.blob) {
      return blobToB64(job.blob).then(function(b64) {
        var one = Object.assign({}, head2, { attachment_parts: 0, attachment_b64: b64 });
        return withRetry(function() {
          return postMessage(one);
        });
      }).then(function(r) {
        if (r.state === "pending" || r.state === "claimed" || r.state === "answered")
          return finishUpload(job, r.state);
        throw new Error("upload_not_completed");
      }).catch(function(e) {
        renderStatus("\u0648\u0642\u0641 \u0631\u0641\u0639 " + job.name + " (" + (e.message || e) + ") \u2014 \u0625\u0639\u0627\u062F\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0629 \u0628\u0639\u062F \u062B\u0648\u0627\u0646\u064D");
        setTimeout(function() {
          resumeUploads();
        }, 8e3);
      }).then(function() {
        delete transferring["up:" + job.client_id];
        delete upProgress[job.client_id];
        refreshProgressBar();
      });
    }
    return withRetry(function() {
      return postMessage(head2);
    }).then(function(r) {
      if (r.state && r.state !== "uploading") return finishUpload(job, r.state);
      return call("/v1/apex/attachment-status?client_id=" + encodeURIComponent(job.client_id)).catch(function() {
        return { received: job.sent || [] };
      }).then(function(st) {
        var received = st.received && st.received.length ? st.received : job.sent || [];
        var missing = missingParts(job.parts, received);
        var done = job.parts - missing.length;
        upProgress[job.client_id] = { done, total: job.parts, name: job.name };
        refreshProgressBar();
        if (done > 0 && missing.length) renderStatus("\u0627\u0633\u062A\u0626\u0646\u0627\u0641 \u0631\u0641\u0639 " + job.name + " \u0645\u0646 \u062C\u0632\u0621 " + (done + 1) + "/" + job.parts);
        return missing.reduce(function(p, idx) {
          return p.then(function() {
            var slice = job.blob.slice(idx * CHUNK_BYTES, (idx + 1) * CHUNK_BYTES);
            return blobToB64(slice).then(function(data) {
              return withRetry(function() {
                return call(
                  "/v1/apex/attachment-chunk",
                  { method: "POST", body: { client_id: job.client_id, idx, data } }
                );
              });
            }).then(function() {
              done++;
              job.sent = (job.sent || []).concat(idx);
              upProgress[job.client_id] = { done, total: job.parts, name: job.name };
              refreshProgressBar();
              return tPut("uploads", job).catch(function() {
              });
            });
          });
        }, Promise.resolve()).then(function() {
          return withRetry(function() {
            return call(
              "/v1/apex/attachment-complete",
              { method: "POST", body: { client_id: job.client_id, parts: job.parts } }
            );
          });
        }).then(function() {
          return finishUpload(job, "pending");
        });
      });
    }).catch(function(e) {
      renderStatus("\u0648\u0642\u0641 \u0631\u0641\u0639 " + job.name + " (" + (e.message || e) + ") \u2014 \u0625\u0639\u0627\u062F\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0629 \u0628\u0639\u062F \u062B\u0648\u0627\u0646\u064D \u0645\u0646 \u0645\u062D\u0644 \u0645\u0627 \u0648\u0642\u0641");
      setTimeout(function() {
        resumeUploads();
      }, 8e3);
    }).then(function() {
      delete transferring["up:" + job.client_id];
      delete upProgress[job.client_id];
      refreshProgressBar();
    });
  }
  function finishUpload(job, state) {
    if (job.sha) rememberFileRef(job.sha, job.name, job.size);
    var m = msgs.filter(function(x) {
      return x.client_id === job.client_id;
    })[0];
    if (m) {
      m.state = state === "uploading" ? "pending" : state;
      saveMsgs();
    }
    return saveToMedia("att:" + job.client_id, job.name, job.mime, job.blob).then(function() {
      return tDel("uploads", job.client_id).catch(function() {
      });
    }).then(function() {
      render();
      refreshInbox();
    });
  }
  function resumeUploads() {
    if (!configured()) return Promise.resolve();
    return tAll("uploads").then(function(jobs) {
      return (jobs || []).reduce(function(p, job) {
        return p.then(function() {
          return runUpload(job);
        });
      }, Promise.resolve());
    }).catch(function() {
    });
  }
  function ensureReplyMedia(m) {
    if (!m || !m.id || !m.reply || !m.reply.parts) return Promise.resolve();
    var mediaId = "reply:" + m.id;
    if (mediaCache[mediaId] || transferring["dl:" + m.id] || !configured()) return Promise.resolve();
    transferring["dl:" + m.id] = true;
    var total = m.reply.parts, name2 = m.reply.att_name || "\u0645\u0631\u0641\u0642 \u0645\u0646 " + cleanName(cfg && cfg.name);
    return tAll("dlchunks").then(function(recs) {
      var have = {};
      (recs || []).forEach(function(r) {
        if (r.msg === m.id) have[r.idx] = r.bytes;
      });
      var missing = missingParts(total, Object.keys(have).map(Number));
      var done = total - missing.length;
      dlProgress[m.id] = { done, total, name: name2 };
      refreshProgressBar();
      return missing.reduce(function(p, idx) {
        return p.then(function() {
          return withRetry(function() {
            return call("/v1/apex/reply-chunk?message_id=" + encodeURIComponent(m.id) + "&idx=" + idx, { timeoutMs: 12e4 });
          }).then(function(j) {
            var bytes = b64ToBytes(j.data);
            have[idx] = bytes;
            done++;
            dlProgress[m.id] = { done, total, name: name2 };
            refreshProgressBar();
            return tPut("dlchunks", { key: m.id + ":" + idx, msg: m.id, idx, bytes }).catch(function() {
            });
          });
        });
      }, Promise.resolve()).then(function() {
        var ordered = [];
        for (var i = 0; i < total; i++) ordered.push(have[i]);
        var blob = new Blob(ordered, m.reply.att_mime ? { type: m.reply.att_mime } : void 0);
        return saveToMedia(mediaId, name2, m.reply.att_mime, blob).then(function() {
          return Promise.all(ordered.map(function(_, i2) {
            return tDel("dlchunks", m.id + ":" + i2).catch(function() {
            });
          }));
        }).then(function() {
          renderStatus("\u0627\u062A\u062D\u0641\u0638 " + name2 + " \u0641\u064A \u0648\u0633\u0627\u0626\u0637\u064A \u0648\u0645\u0643\u062A\u0628\u0629 APEX \u2014 \u0645\u062A\u0627\u062D \u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u2705");
          render();
        });
      });
    }).catch(function(e) {
      renderStatus("\u0648\u0642\u0641 \u062A\u0646\u0632\u064A\u0644 " + name2 + " (" + (e.message || e) + ") \u2014 \u062D\u064A\u0643\u0645\u0644 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627");
    }).then(function() {
      delete transferring["dl:" + m.id];
      delete dlProgress[m.id];
      refreshProgressBar();
    });
  }
  function ensureAllReplyMedia() {
  }
  function downloadReplyMedia(m) {
    var mediaId = "reply:" + m.id;
    if (mediaCache[mediaId]) {
      render();
      return Promise.resolve();
    }
    if (m.reply && m.reply.parts) return ensureReplyMedia(m);
    if (m.reply && m.reply.b64) {
      var mime = sniffMime(m.reply.b64, m.reply.att_mime, m.reply.att_name);
      return saveToMedia(
        mediaId,
        m.reply.att_name || "\u0645\u0631\u0641\u0642 \u0645\u0646 " + name(),
        mime,
        base64Blob(m.reply.b64, mime)
      ).then(function() {
        render();
      });
    }
    return fetchSingleMessage(m).then(function(m2) {
      if (m2 && m2.reply && m2.reply.parts) return ensureReplyMedia(m2);
      if (m2 && m2.reply && m2.reply.b64) {
        var mime2 = sniffMime(m2.reply.b64, m2.reply.att_mime, m2.reply.att_name);
        return saveToMedia(
          mediaId,
          m2.reply.att_name || "\u0645\u0631\u0641\u0642 \u0645\u0646 " + name(),
          mime2,
          base64Blob(m2.reply.b64, mime2)
        ).then(function() {
          render();
        });
      }
      renderStatus("\u062A\u0639\u0630\u0651\u0631 \u062A\u0646\u0632\u064A\u0644 \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0648\u062D\u062F\u0647 \u2014 \u062A\u0623\u0643\u062F \u0623\u0646 \u0627\u0644\u0648\u0633\u064A\u0637 \u0645\u062D\u062F\u0651\u062B \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0636\u063A\u0637");
    }).catch(function() {
      renderStatus("\u062A\u0639\u0630\u0651\u0631 \u062A\u0646\u0632\u064A\u0644 \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0648\u062D\u062F\u0647 \u2014 \u062A\u0623\u0643\u062F \u0623\u0646 \u0627\u0644\u0648\u0633\u064A\u0637 \u0645\u062D\u062F\u0651\u062B \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0636\u063A\u0637");
    });
  }
  function fetchSingleMessage(m) {
    var q = m && m.id ? "id=" + encodeURIComponent(m.id) : "client_id=" + encodeURIComponent(m && m.client_id || "");
    return call("/v1/apex/message?" + q, { tries: 2, timeoutMs: 12e4 }).then(function(j) {
      if (!j || !j.message) throw new Error("single_message_missing");
      msgs = mergeMessages(msgs, [j.message]);
      saveMsgs();
      render();
      return msgs.filter(function(x) {
        return x.client_id === j.message.client_id;
      })[0] || normalizeMsg(j.message);
    });
  }
  function saveMsgs() {
    save(MSG_KEY, msgs.map(function(m) {
      var c = Object.assign({}, m, { attachment_b64: null });
      if (c.reply) c.reply = Object.assign({}, c.reply, { b64: null, has_b64: !!(c.reply.b64 || c.reply.has_b64) });
      return c;
    }));
  }
  function flushOutbox() {
    if (!configured() || !navigator.onLine || !outbox.length) return Promise.resolve();
    var q = outbox.slice();
    outbox = [];
    return q.reduce(function(p, m) {
      return p.then(function() {
        return postMessageChunked(m).catch(function() {
          outbox.push(m);
        });
      });
    }, Promise.resolve()).then(function() {
      save(OUT_KEY, outbox);
      render();
    });
  }
  var lightInFlight = null;
  function fetchLightInbox() {
    if (lightInFlight) return lightInFlight;
    lightInFlight = call("/v1/apex/messages?light=1", {
      tries: 2,
      timeoutMs: 2e4,
      headers: inboxEtag ? { "if-none-match": inboxEtag } : {}
    }).then(function(j) {
      if (j.__etag) inboxEtag = j.__etag;
      if (!j.notModified) {
        if (j.muse_name && cfg.name !== j.muse_name) {
          cfg.name = cleanName(j.muse_name);
          save(CFG_KEY, cfg);
        }
        museOnline = !!j.muse_online;
        if (j.last_muse) lastMuseTs = j.last_muse;
        msgs = mergeMessages(msgs, j.messages || []);
        saveMsgs();
        render();
      }
      return j;
    }).finally(function() {
      lightInFlight = null;
    });
    return lightInFlight;
  }
  function refreshInbox() {
    if (!configured() || refreshing) return Promise.resolve();
    refreshing = true;
    return fetchLightInbox().then(function() {
      pollFailures = 0;
      ensureAllReplyMedia();
    }).catch(function() {
      pollFailures++;
      renderStatus("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0648\u0633\u064A\u0637 \u2014 \u0631\u0633\u0627\u0626\u0644\u0643 \u0645\u062D\u0641\u0648\u0638\u0629 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643");
    }).then(function() {
      refreshing = false;
      schedulePoll();
    });
  }
  function montageImages(images) {
    var list = (images || []).map(function(b) {
      return String(b || "").replace(/^data:[^,]+,/, "");
    }).filter(Boolean);
    if (list.length <= 1) return Promise.resolve(list[0] || "");
    return Promise.all(list.map(function(b64) {
      return new Promise(function(res) {
        var im = new Image();
        im.onload = function() {
          res(im);
        };
        im.onerror = function() {
          res(null);
        };
        im.src = "data:image/jpeg;base64," + b64;
      });
    })).then(function(ims) {
      ims = ims.filter(Boolean);
      if (!ims.length) return list[0];
      var W = 1e3, gap = 12, hs = ims.map(function(im) {
        return Math.max(1, Math.round(im.height * W / Math.max(1, im.width)));
      });
      var H = hs.reduce(function(a, b) {
        return a + b;
      }, 0) + gap * (ims.length - 1);
      var scale = H > 12e3 ? 12e3 / H : 1;
      var cv = document.createElement("canvas");
      cv.width = Math.round(W * scale);
      cv.height = Math.round(H * scale);
      var cx = cv.getContext("2d");
      cx.fillStyle = "#fff";
      cx.fillRect(0, 0, cv.width, cv.height);
      var y = 0;
      ims.forEach(function(im, i) {
        cx.drawImage(im, 0, y * scale, W * scale, hs[i] * scale);
        y += hs[i] + gap;
      });
      return cv.toDataURL("image/jpeg", 0.82).replace(/^data:[^,]+,/, "");
    }).catch(function() {
      return list[0];
    });
  }
  function ask(prompt, opts) {
    opts = opts || {};
    if (!configured()) {
      var e0 = new Error("\u0627\u0631\u0628\u0637 Muse \u0623\u0648\u0644\u064B\u0627 \u0645\u0646 \u0632\u0631 Muse \u062F\u0627\u062E\u0644 APEX");
      e0.code = "muse-unlinked";
      return Promise.reject(e0);
    }
    var clientId = opts.clientId || "feat-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
    var text = String(prompt || "");
    if (!opts.visible && text.indexOf("[\u0645\u0647\u0645\u0629 \u0645\u064A\u0632\u0629") !== 0) text = "[\u0645\u0647\u0645\u0629 \u0645\u064A\u0632\u0629 \u062F\u0627\u062E\u0644\u064A\u0629 \u062F\u0627\u062E\u0644 APEX \u2014 \u0646\u0641\u0651\u0630\u0647\u0627 \u0648\u0623\u0639\u062F \u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0641\u0642\u0637 \u0628\u0627\u0644\u0635\u064A\u063A\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629\u060C \u0628\u0644\u0627 \u0645\u0642\u062F\u0645\u0627\u062A]\n\n" + text;
    var msg = { client_id: clientId, text };
    var refP = prepareReference(opts.reference).then(function(fields) {
      if (fields) Object.assign(msg, fields);
    });
    var send2;
    if (opts.resumeOnly) {
      send2 = Promise.resolve({ resumed: true });
    } else if (opts.blob) {
      msg.attachment_name = opts.name || "file";
      msg.attachment_mime = opts.mime || opts.blob && opts.blob.type || "application/octet-stream";
      msg.attachment_size = opts.blob.size || null;
      var sendBlob = function() {
        return fileFingerprint(opts.blob).then(function(sha) {
          msg.attachment_sha = sha || null;
          if (!sha) {
            var efp = new Error("\u062A\u0639\u0630\u0651\u0631 \u062D\u0633\u0627\u0628 \u0628\u0635\u0645\u0629 \u0627\u0644\u0645\u0644\u0641 \u2014 \u0645\u0627 \u0623\u0631\u0633\u0644\u062A\u0647 \u0639\u0634\u0627\u0646 \u0645\u0627 \u064A\u062A\u0631\u0633\u0644 \u0645\u0631\u062A\u064A\u0646 \u0623\u0628\u062F\u064B\u0627");
            efp.code = "file-fingerprint";
            throw efp;
          }
          var refMsg = Object.assign({}, msg, { text: text + "\n\n" + fileRefMarker(sha, msg.attachment_name, msg.attachment_size, true) + "\n\u0627\u0644\u0645\u0644\u0641 \u062F\u0647 \u0648\u0635\u0644\u0643 \u0642\u0628\u0644 \u0643\u062F\u0647 \u0648\u0645\u062D\u0641\u0648\u0638 \u0639\u0646\u062F\u0643 \u0628\u0646\u0641\u0633 \u0627\u0644\u0628\u0635\u0645\u0629 \u2014 \u0627\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u0639\u0646\u062F\u0643 \u0644\u0644\u0645\u0647\u0645\u0629 \u062F\u064A\u060C \u0648\u0645\u0627 \u062A\u0637\u0644\u0628 \u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644\u0647. \u062F\u064A \u0645\u0631\u062C\u0639 \u062E\u0641\u064A\u0641 \u0628\u0633 \u0639\u0634\u0627\u0646 \u0645\u0627 \u064A\u0633\u062A\u0647\u0644\u0643 \u0646\u062A." });
          return tryFileRef(refMsg, sha).then(function(viaRef) {
            if (viaRef === "notfound" && knownFileRef(sha)) {
              var ek = new Error("\u0627\u0644\u0645\u0644\u0641 \u062F\u0647 \u0627\u062A\u0631\u0633\u0644 \u0642\u0628\u0644 \u0643\u062F\u0647 \u0648\u0645\u062D\u0641\u0648\u0638 \u0628\u0628\u0635\u0645\u062A\u0647 \u2014 \u0645\u0627 \u062D\u0623\u0631\u0641\u0639\u0647 \u062A\u0627\u0646\u064A \u0623\u0628\u062F\u064B\u0627\u060C \u0648\u0627\u0644\u0645\u0631\u062C\u0639 \u0627\u0644\u062E\u0641\u064A\u0641 \u0645\u0627 \u0644\u0642\u0627\u0647 \u0627\u0644\u0648\u0633\u064A\u0637 \u062D\u0627\u0644\u064A\u064B\u0627. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0644\u0627\u062D\u0642\u064B\u0627.");
              ek.code = "file-ref-known-missing";
              throw ek;
            }
            if (viaRef === "ref") {
              msg.text = refMsg.text;
              if (opts.onStatus) opts.onStatus("\u0627\u0644\u0645\u0644\u0641 \u0639\u0646\u062F " + name() + " \u0645\u0646 \u0642\u0628\u0644 \u2014 \u0623\u0631\u0633\u0644\u062A \u0645\u0631\u062C\u0639\u064B\u0627 \u062E\u0641\u064A\u0641\u064B\u0627 \u0628\u0633\u060C \u0635\u0641\u0631 \u0631\u0641\u0639 \u0644\u0644\u0645\u0644\u0641 \u2705");
              return { file_ref_only: true };
            }
            if (msg.reference_sha && knownFileRef(msg.reference_sha)) {
              msg.reference_b64 = null;
              msg.reference_ref_only = true;
            }
            msg.text = text + "\n\n" + fileRefMarker(sha, msg.attachment_name, msg.attachment_size, false) + "\n\u0627\u062D\u0641\u0638 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0631\u0641\u0642 \u062F\u0647 \u0639\u0646\u062F\u0643 \u0628\u0628\u0635\u0645\u062A\u0647\u061B \u0627\u0644\u0645\u0631\u0627\u062A \u0627\u0644\u062C\u0627\u064A\u0629 \u062D\u064A\u0648\u0635\u0644\u0643 \u0645\u0631\u062C\u0639 \u062E\u0641\u064A\u0641 \u0628\u0646\u0641\u0633 \u0627\u0644\u0628\u0635\u0645\u0629 \u0628\u0633\u060C \u0628\u062F\u0648\u0646 \u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0645\u0644\u0641.";
            if (opts.onStatus) opts.onStatus("\u0623\u0648\u0644 \u0645\u0631\u0629 \u064A\u0648\u0635\u0644 \u0627\u0644\u0645\u0644\u0641 \u062F\u0647 \u2014 \u0631\u0641\u0639 \u0643\u0627\u0645\u0644 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0648\u064A\u062A\u062D\u0641\u0638 \u0639\u0646\u062F " + name() + " \u0644\u0644\u0645\u0631\u0627\u062A \u0627\u0644\u062C\u0627\u064A\u0629\u2026");
            return blobToB64(opts.blob).then(function(b64) {
              msg.attachment_b64 = b64;
              return postMessageChunked(msg, opts.onProgress);
            }).then(function(r) {
              rememberFileRef(sha, msg.attachment_name, msg.attachment_size);
              return r;
            });
          });
        });
      };
      msg._sendBlob = function() {
        return prepareReference(opts.reference).then(function(fields) {
          if (fields) Object.assign(msg, fields);
          return sendBlob();
        });
      };
      send2 = msg._sendBlob();
    } else if (opts.images && opts.images.length) {
      send2 = refP.then(function() {
        return montageImages(opts.images);
      }).then(function(b64) {
        msg.attachment_b64 = b64;
        msg.attachment_name = "page-images.jpg";
        msg.attachment_mime = "image/jpeg";
        if (opts.images.length > 1) msg.text += "\n\n[\u0627\u0644\u0645\u0631\u0641\u0642 \u0635\u0648\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0645\u0631\u0643\u0651\u0628\u0629 \u0645\u0646 " + opts.images.length + " \u0635\u0648\u0631 \u0635\u0641\u062D\u0627\u062A \u0645\u0631\u062A\u0628\u0629 \u0645\u0646 \u0627\u0644\u0623\u0639\u0644\u0649 \u0625\u0644\u0649 \u0627\u0644\u0623\u0633\u0641\u0644 \u0628\u0646\u0641\u0633 \u062A\u0631\u062A\u064A\u0628 \u0630\u0643\u0631\u0647\u0627\u061B \u0627\u0642\u0631\u0623\u0647\u0627 \u0643\u0644\u0647\u0627]";
        return postMessageChunked(msg, opts.onProgress);
      });
    } else {
      send2 = refP.then(function() {
        return postMessage(msg);
      });
    }
    if (opts.onStatus) opts.onStatus(opts.resumeOnly ? "\u0627\u0633\u062A\u0626\u0646\u0627\u0641 \u0627\u0646\u062A\u0638\u0627\u0631 \u0631\u062F " + name() + " \u2014 \u0627\u0644\u0637\u0644\u0628 \u0645\u062D\u0641\u0648\u0638 \u0648\u0645\u0627 \u0627\u062A\u0631\u0633\u0644 \u0645\u0646 \u062C\u062F\u064A\u062F\u2026" : "\u0623\u064F\u0631\u0633\u0644 \u0627\u0644\u0637\u0644\u0628 \u0625\u0644\u0649 " + name() + "\u2026 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0631\u062F \u062F\u0627\u062E\u0644 APEX");
    var local = normalizeMsg({
      client_id: clientId,
      text,
      state: "pending",
      ts: Date.now(),
      internal: !opts.visible,
      attachment_name: msg.attachment_name || null,
      attachment_mime: msg.attachment_mime || null
    });
    if (!opts.resumeOnly) {
      msgs = mergeMessages(msgs, [local]);
      saveMsgs();
      render();
    }
    var askStarted = Date.now();
    var deadline = Date.now() + (opts.timeoutMs || 15 * 60 * 1e3);
    send2 = send2.catch(function(e) {
      if (!e || e.code !== "network" || opts.signal && opts.signal.aborted) throw e;
      if (opts.onStatus) opts.onStatus("\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0631\u0641\u0639 \u2014 \u0627\u0633\u062A\u0626\u0646\u0627\u0641 \u062A\u0644\u0642\u0627\u0626\u064A \u0645\u0646 \u062D\u064A\u062B \u0648\u0642\u0641\u2026");
      return sleep(4e3).then(function() {
        if (msg._sendBlob) {
          msg.attachment_b64 = null;
          return msg._sendBlob();
        }
        if (msg.attachment_b64) return postMessageChunked(msg, opts.onProgress);
        return postMessage(msg);
      });
    });
    return send2.then(function poll() {
      if (opts.signal && opts.signal.aborted) {
        var ea = new Error("Aborted");
        ea.name = "AbortError";
        throw ea;
      }
      return fetchLightInbox().then(function(j) {
        var mine = msgs.filter(function(m) {
          return m.client_id === clientId;
        })[0];
        if (mine && mine.reply && (mine.reply.text || mine.reply.b64 || mine.reply.has_b64)) {
          if (opts.expectFile && !(mine.reply.b64 || mine.reply.has_b64 || mine.reply.parts)) {
            var ef = new Error("\u0631\u062F " + name() + " \u0646\u0635\u064B\u0627 \u0628\u0644\u0627 \u0645\u0644\u0641 \u2014 \u0644\u0645 \u064A\u064F\u0628\u0646\u064E \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.");
            ef.code = "muse-no-file";
            throw ef;
          }
          return { text: mine.reply.text || "", reply: mine.reply, message: mine };
        }
        if (Date.now() > deadline) {
          var et = new Error("\u062A\u0623\u062E\u0631 \u0631\u062F " + name() + " \u2014 \u0627\u0644\u0637\u0644\u0628 \u0645\u062D\u0641\u0648\u0638 \u0641\u064A \u062F\u0631\u062F\u0634\u0629 Muse \u0648\u0633\u064A\u0638\u0647\u0631 \u0627\u0644\u0631\u062F \u0647\u0646\u0627\u0643");
          et.code = "muse-timeout";
          throw et;
        }
        if (opts.onStatus) opts.onStatus("\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0631\u062F " + name() + " \u062F\u0627\u062E\u0644 APEX\u2026");
        return sleep(Date.now() - askStarted < 6e4 ? POLL_FAST_MS : Date.now() - askStarted < 3e5 ? 8e3 : 15e3).then(poll);
      }).catch(function(e) {
        if (e && (e.code === "muse-no-file" || e.code === "muse-timeout" || e.name === "AbortError")) throw e;
        if (opts.signal && opts.signal.aborted) {
          var ea2 = new Error("Aborted");
          ea2.name = "AbortError";
          throw ea2;
        }
        if (Date.now() > deadline) {
          var et2 = new Error("\u062A\u0623\u062E\u0631 \u0631\u062F " + name() + " \u2014 \u0627\u0644\u0637\u0644\u0628 \u0645\u062D\u0641\u0648\u0638 \u0641\u064A \u062F\u0631\u062F\u0634\u0629 Muse \u0648\u0633\u064A\u0638\u0647\u0631 \u0627\u0644\u0631\u062F \u0647\u0646\u0627\u0643");
          et2.code = "muse-timeout";
          throw et2;
        }
        if (opts.onStatus) opts.onStatus("\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0644\u062D\u0638\u0629 \u2014 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627\u2026");
        return sleep(3e3).then(poll);
      });
    });
  }
  api.ask = ask;
  api.askText = function(prompt, opts) {
    return ask(prompt, opts).then(function(r) {
      return r.text;
    });
  };
  api.askFile = function(prompt, opts) {
    opts = Object.assign({}, opts || {}, { expectFile: true });
    return ask(prompt, opts).then(function(r) {
      var m = r.message, rep = r.reply || {};
      var finish = function(blob) {
        var mime = sniffMime(rep.b64, rep.att_mime, rep.att_name) || blob && blob.type || "application/octet-stream";
        var out = blob && blob.type === mime ? blob : new Blob([blob], { type: mime });
        return { blob: out, name: rep.att_name || "apex-muse-file", mime, text: r.text || "", message: m };
      };
      if (opts.onStatus) opts.onStatus("\u0648\u0635\u0644 \u0631\u062F " + name() + " \u2705 \u2014 \u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0645\u0644\u0641 \u062F\u0627\u062E\u0644 APEX\u2026");
      if (rep.b64) {
        var mime0 = sniffMime(rep.b64, rep.att_mime, rep.att_name) || "application/octet-stream";
        var blob0 = base64Blob(rep.b64, mime0);
        return saveToMedia("reply:" + m.id, rep.att_name || "apex-muse-file", mime0, blob0).then(function() {
          return finish(blob0);
        });
      }
      var dlDeadline = Date.now() + (opts.timeoutMs || 15 * 60 * 1e3);
      var waitMedia = function() {
        return ensureReplyMedia(m).then(function() {
          var got = mediaCache["reply:" + m.id];
          if (got && got.blob) return finish(got.blob);
          if (opts.signal && opts.signal.aborted) {
            var ea = new Error("Aborted");
            ea.name = "AbortError";
            throw ea;
          }
          if (Date.now() > dlDeadline) throw new Error("\u062A\u0639\u0630\u0651\u0631 \u062A\u0646\u0632\u064A\u0644 \u0645\u0644\u0641 " + name() + " \u0643\u0627\u0645\u0644\u064B\u0627 \u2014 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0648\u0633\u064A\u064F\u0633\u062A\u0623\u0646\u0641 \u0627\u0644\u062A\u0646\u0632\u064A\u0644 \u0645\u0646 \u062D\u064A\u062B \u0648\u0642\u0641");
          var pr = dlProgress[m.id];
          if (opts.onStatus && pr) opts.onStatus("\u062A\u0646\u0632\u064A\u0644 \u0645\u0644\u0641 " + name() + " \u062F\u0627\u062E\u0644 APEX\u2026 " + pr.done + "/" + pr.total);
          return sleep(1e3).then(waitMedia);
        });
      };
      if (rep.parts) return waitMedia();
      return fetchSingleMessage(m).then(function(mine2) {
        if (mine2 && mine2.reply) {
          m = mine2;
          rep = mine2.reply;
        }
        if (rep.b64) {
          var mime1 = sniffMime(rep.b64, rep.att_mime, rep.att_name) || "application/octet-stream";
          var blob1 = base64Blob(rep.b64, mime1);
          return saveToMedia("reply:" + m.id, rep.att_name || "apex-muse-file", mime1, blob1).then(function() {
            return finish(blob1);
          });
        }
        if (rep.parts) return waitMedia();
        throw new Error("\u0648\u0635\u0644 \u0631\u062F " + name() + " \u0628\u0644\u0627 \u0645\u0644\u0641 \u0645\u0631\u0641\u0642 \u2014 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629");
      });
    });
  };
  api.resume = function(clientId, opts) {
    return ask("", Object.assign({}, opts || {}, { clientId, resumeOnly: true }));
  };
  api.resumeFile = function(clientId, opts) {
    return api.askFile("", Object.assign({}, opts || {}, { clientId, resumeOnly: true }));
  };
  api.fileFingerprint = fileFingerprint;
  api.knownFileRef = knownFileRef;
  api.configured = configured;
  api.museName = name;
  function schedulePoll() {
    clearTimeout(pollTimer);
    pollTimer = null;
    if (!panel.classList.contains("open") || document.hidden || !configured()) return;
    pollTimer = setTimeout(function() {
      refreshInbox();
    }, pollDelay(msgs, pollFailures));
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var css = [
    /* v5.349 Fariss: Zolai button = small floating pill, draggable, and it
       can never enter the bottom-bar zone in any interface (clamped in JS,
       default above the bar, hidden over full screens/readers/studio). */
    "#amr-fab{position:fixed;inset-inline-end:12px;bottom:calc(var(--bottom-h,68px) + 10px + env(safe-area-inset-bottom));z-index:9990;background:#5838B5;color:#fff;border:2px solid rgba(255,255,255,.35);border-radius:999px;min-width:0;min-height:44px;height:44px;padding:0 12px 0 8px;font-weight:900;font-size:13px;box-shadow:0 6px 18px rgba(40,20,90,.35);font-family:inherit;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}",
    "#amr-fab:active{cursor:grabbing}",
    "@media(min-width:901px){#amr-fab{bottom:16px}}",
    "#amr-fab .amr-badge{position:absolute;top:-6px;inset-inline-end:-6px;background:#DC2626;color:#fff;border-radius:999px;min-width:22px;height:22px;display:grid;place-items:center;font-size:12px;padding:0 6px}",
    "#amr-panel{position:fixed;inset:0;z-index:10000;background:#0B0918;display:none}",
    "#amr-panel.open{display:block}",
    ".amr-sheet{position:absolute;inset:0;width:100%;height:100%;max-width:none;margin:0;background:var(--surface,#fff);color:var(--text,#111);border-radius:0;display:flex;flex-direction:column;overflow:hidden;font-family:inherit}",
    "@media(min-width:1100px){.amr-sheet{max-width:980px;margin:0 auto;box-shadow:0 0 0 1px rgba(127,127,160,.25)}}",
    ".amr-head{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;border-bottom:1px solid var(--border,#ddd);flex-wrap:nowrap;flex:none}",
    ".amr-ava-mini{flex:0 0 30px;width:30px;height:30px;border-radius:50%;color:#fff;display:grid;place-items:center;font-weight:900;font-size:14px;align-self:flex-end;box-shadow:0 1px 4px rgba(10,8,40,.3)}",
    ".amr-row-a{display:flex;gap:7px;align-items:flex-end;align-self:flex-end;max-width:min(94%,680px)}",
    ".amr-row-a .amr-m.a{max-width:100%}",
    "#amr-fab{display:inline-flex;align-items:center;gap:6px}",
    "#amr-fab .amr-ava-mini{flex-basis:28px;width:28px;height:28px;border:2px solid rgba(255,255,255,.5);font-size:12px}",
    ".amr-ava{flex:0 0 42px;width:42px;height:42px;border-radius:50%;background:linear-gradient(145deg,#8B5CF6,#0EA5A4);background-size:cover;background-position:center;color:#fff;display:grid;place-items:center;font-weight:900;font-size:18px;border:2px solid rgba(255,255,255,.45);padding:0;cursor:pointer;font-family:inherit}",
    ".amr-ava-mini{background-size:cover;background-position:center}",
    '.amr-ava{position:relative}.amr-ava::after{content:"\u270E";position:absolute;inset:auto -3px -3px auto;width:17px;height:17px;border-radius:50%;background:#5838B5;color:#fff;font-size:10px;display:grid;place-items:center;border:1.5px solid #fff}',
    ".amr-ava-row{display:flex;align-items:center;gap:10px}",
    ".amr-ava-prev{flex:0 0 48px;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:900;font-size:20px;background-size:cover;background-position:center;border:2px solid rgba(255,255,255,.45)}",
    ".amr-who{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;justify-content:center;line-height:1.3;color:inherit}.amr-head b{font-size:1.05rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.amr-st{font-size:.8rem;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".amr-ic{flex:0 0 42px;width:42px;height:42px;border-radius:50%;border:0;background:transparent;color:inherit;font-size:19px;cursor:pointer;display:grid;place-items:center}",
    ".amr-btn{border:1px solid var(--border,#ccc);background:var(--surface2,#f3f4f6);color:inherit;border-radius:12px;padding:8px 12px;min-height:44px;font:inherit;font-weight:700;cursor:pointer}",
    ".amr-btn.primary{background:#6948CC;color:#fff;border-color:#6948CC}.amr-btn.danger{color:#DC2626}",
    ".amr-body{flex:1;min-height:0;overflow:auto;padding:14px 12px;display:flex;flex-direction:column;gap:6px;overflow-anchor:none;overscroll-behavior:contain}",
    ".amr-m{max-width:min(82%,560px);padding:8px 11px 6px;border-radius:14px;line-height:1.65;white-space:pre-wrap;word-break:break-word;box-shadow:0 1px 2px rgba(10,8,40,.18)}",
    ".amr-m.u{align-self:flex-start;background:linear-gradient(135deg,#6948CC,#4B3A9A);color:#fff;border-start-start-radius:4px}",
    ".amr-m.a{align-self:flex-end;max-width:min(88%,640px);background:var(--surface2,#f3f4f6);border:0;border-start-end-radius:4px}",
    ".amr-meta{font-size:.72rem;opacity:.8;margin-top:2px;text-align:end;direction:ltr}",
    ".amr-foot{border-top:0;box-sizing:border-box;width:100%;padding:6px 8px calc(10px + env(safe-area-inset-bottom));display:flex;gap:6px;align-items:flex-end;flex:none}",
    ".amr-img{display:block;width:100%;max-width:320px;height:auto;border-radius:12px;margin:4px 0;cursor:zoom-in;background:rgba(127,127,160,.15)}",
    ".amr-media{margin:4px 0}.amr-media video{display:block;width:100%;max-width:340px;aspect-ratio:16/9;border-radius:12px;background:#000}.amr-media audio{width:min(300px,100%);height:44px}",
    ".amr-filecard{display:flex;gap:10px;align-items:center;background:rgba(127,127,160,.16);border-radius:12px;padding:10px;cursor:pointer;min-width:min(260px,100%)}",
    ".amr-filecard .ic{font-size:26px}.amr-filecard .nm{font-weight:800;word-break:break-all}.amr-filecard .sz{font-size:.78rem;opacity:.8}",
    ".amr-progress{flex:none;display:none;flex-direction:column;gap:5px;padding:8px 12px;border-top:1px solid rgba(127,127,160,.25);font-size:.85rem;font-weight:800}",
    ".amr-prog-track{height:10px;border-radius:999px;background:rgba(127,127,160,.25);overflow:hidden}",
    ".amr-prog-fill{height:100%;width:0;background:linear-gradient(90deg,#0EA5A4,#6948CC);border-radius:999px;transition:width .3s}",
    ".amr-quotebar{flex:none;display:flex;gap:8px;align-items:center;padding:6px 12px;border-top:1px solid rgba(127,127,160,.25)}",
    ".amr-quote-text{flex:1;min-width:0;border-inline-start:3px solid #F59E0B;padding:4px 8px;font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".amr-chipbar{flex:none;display:flex;gap:8px;flex-wrap:wrap;padding:8px 10px;border-top:1px solid rgba(127,127,160,.25)}",
    ".amr-chip{display:flex;gap:8px;align-items:center;background:rgba(127,127,160,.16);border-radius:999px;padding:6px 10px;font-size:.85rem;font-weight:700;max-width:100%}",
    ".amr-chip img{width:34px;height:34px;object-fit:cover;border-radius:8px}.amr-chip button{border:0;background:transparent;color:inherit;font-weight:900;cursor:pointer}",
    ".amr-viewer .box{max-width:min(960px,100%);max-height:100%;display:flex;flex-direction:column;gap:10px;align-items:center}",
    ".amr-viewer video,.amr-viewer iframe{max-width:100%;max-height:78dvh;border:0;border-radius:12px;background:#000}.amr-viewer iframe{width:min(900px,94vw);height:78dvh;background:#fff}",
    ".amr-librow{display:flex;gap:10px;align-items:center;padding:10px;border:1px solid rgba(127,127,160,.3);border-radius:12px;cursor:pointer}",
    ".amr-viewer{position:fixed;inset:0;z-index:10001;background:rgba(5,4,16,.96);display:grid;place-items:center;padding:16px;box-sizing:border-box}",
    ".amr-viewer img{max-width:100%;max-height:100%;border-radius:10px}",
    ".amr-send{flex:0 0 46px;width:46px;height:46px;border-radius:50%;border:0;display:grid;place-items:center;background:#6948CC;color:#fff;cursor:pointer;box-shadow:0 2px 8px rgba(80,50,180,.4)}",
    ".amr-send:disabled{opacity:.55}",
    ".amr-foot{align-items:center}",
    ".amr-foot textarea{flex:1;min-width:0;min-height:42px;height:42px;max-height:120px;border:0;border-radius:22px;padding:10px 15px;line-height:1.45;overflow-y:auto;font:inherit;background:var(--surface2,#fff);color:inherit;resize:none;box-shadow:0 1px 3px rgba(10,8,40,.2)}",
    ".amr-form{display:flex;flex-direction:column;gap:10px}.amr-form label{font-weight:700;font-size:.9rem}",
    ".amr-form input[type=text],.amr-form input[type=url]{width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;background:inherit;color:inherit}",
    ".amr-note{font-size:.85rem;line-height:1.8;opacity:.85}.amr-err{color:#DC2626;font-weight:700}",
    ".amr-m{cursor:pointer;-webkit-touch-callout:none;user-select:none}.amr-m.sel{outline:3px solid #F59E0B}",
    ".amr-quote{border-inline-start:3px solid #F59E0B;background:rgba(127,127,160,.18);border-radius:8px;padding:4px 8px;margin-bottom:5px;font-size:.85rem;opacity:.92}",
    ".amr-pinbar{flex:none;display:flex;gap:8px;align-items:center;padding:7px 12px;background:rgba(245,158,11,.16);border-bottom:1px solid rgba(245,158,11,.4);font-size:.88rem;cursor:pointer}",
    ".amr-menu-wrap{position:fixed;inset:0;z-index:10002;background:rgba(5,4,16,.55);display:flex;align-items:flex-end;justify-content:center}",
    ".amr-menu{width:min(480px,100%);background:var(--surface,#fff);color:var(--text,#111);border-radius:20px 20px 0 0;padding:10px 10px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;max-height:82dvh;overflow:auto}",
    ".amr-menu h4{margin:4px 8px 10px;font-size:.95rem;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".amr-menu button{display:flex;width:100%;gap:12px;align-items:center;border:0;background:transparent;color:inherit;font:inherit;font-weight:700;padding:13px 10px;border-radius:12px;cursor:pointer;text-align:start}",
    ".amr-menu button:active{background:rgba(127,127,160,.18)}.amr-menu button.danger{color:#DC2626}",
    ".amr-selbar{flex:none;display:flex;gap:8px;align-items:center;padding:8px 10px;background:rgba(245,158,11,.16)}",
    ".amr-searchbar{flex:none;display:flex;gap:4px;align-items:center;padding:6px 10px;border-bottom:1px solid var(--border,#ddd)}",
    ".amr-searchbar input{flex:1;min-width:0;min-height:42px;border:1.5px solid var(--border,#ccc);border-radius:999px;padding:6px 14px;font:inherit;background:var(--surface2,#f3f4f6);color:inherit}",
    ".amr-searchcount{font-size:.82rem;font-weight:800;white-space:nowrap;opacity:.8}",
    ".amr-m.hit{outline:3px solid #F59E0B;outline-offset:2px}",
    ".amr-ic svg{display:block}.amr-ic:active{background:rgba(127,127,160,.18)}",
    ".amr-filecard{border:1px solid rgba(127,127,160,.3);background:linear-gradient(135deg,rgba(105,72,204,.14),rgba(14,165,164,.12))}",
    ".amr-filecard .ic{display:grid;place-items:center;width:46px;height:46px;flex:0 0 46px;border-radius:13px;background:linear-gradient(145deg,#6948CC,#0EA5A4);color:#fff}",
    ".amr-dlbtn{display:inline-flex;gap:7px;align-items:center;border:0;border-radius:999px;padding:9px 16px;font:inherit;font-weight:900;cursor:pointer;background:linear-gradient(135deg,#6948CC,#0EA5A4);color:#fff;box-shadow:0 4px 14px rgba(75,58,154,.35)}",
    ".amr-jump{position:absolute;inset-inline-end:14px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:5;border:0;border-radius:999px;padding:10px 16px;font:inherit;font-weight:900;cursor:pointer;background:#5838B5;color:#fff;box-shadow:0 8px 24px rgba(40,20,90,.45)}",
    ".amr-editbox{width:100%;box-sizing:border-box;min-height:90px;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;background:inherit;color:inherit}"
  ].join("");
  var style = el("style");
  style.textContent = css;
  document.head.appendChild(style);
  var fab = el("button");
  fab.id = "amr-fab";
  fab.type = "button";
  var badge = el("span", "amr-badge", "");
  badge.style.display = "none";
  var fabAva = el("span", "amr-ava-mini", "\u0632");
  fabAva.setAttribute("aria-hidden", "true");
  var fabLabel = el("span");
  fab.append(fabAva, fabLabel, badge);
  document.body.appendChild(fab);
  var FAB_POS_KEY = "apex.muse.fabPos";
  var fabDraggedAt = 0;
  function fabBottomLimit() {
    var bar = window.innerWidth <= 900 ? 68 : 0;
    return window.innerHeight - bar - 8;
  }
  var FAB_TOP_LIMIT = 76;
  function fabClamp(x, y) {
    var w = fab.offsetWidth || 92, h = fab.offsetHeight || 44;
    var maxY = Math.max(FAB_TOP_LIMIT, fabBottomLimit() - h);
    return {
      x: Math.max(8, Math.min(x, window.innerWidth - w - 8)),
      y: Math.max(FAB_TOP_LIMIT, Math.min(y, maxY))
    };
  }
  function fabReset() {
    try {
      localStorage.removeItem(FAB_POS_KEY);
    } catch (e) {
    }
    fab.style.left = "";
    fab.style.top = "";
    fab.style.right = "";
    fab.style.bottom = "";
    fab.style.insetInlineEnd = "";
  }
  function fabPlace(x, y, save2) {
    var p = fabClamp(x, y);
    fab.style.left = p.x + "px";
    fab.style.top = p.y + "px";
    fab.style.right = "auto";
    fab.style.bottom = "auto";
    fab.style.insetInlineEnd = "auto";
    if (save2) {
      try {
        localStorage.setItem(FAB_POS_KEY, JSON.stringify(p));
      } catch (e) {
      }
    }
    return p;
  }
  (function initFabDrag() {
    try {
      var saved = JSON.parse(localStorage.getItem(FAB_POS_KEY) || "null");
      if (saved && isFinite(saved.x) && isFinite(saved.y)) {
        if (saved.y < FAB_TOP_LIMIT) fabReset();
        else requestAnimationFrame(function() {
          fabPlace(saved.x, saved.y, false);
        });
      }
    } catch (e) {
    }
    var start = null;
    fab.addEventListener("pointerdown", function(e) {
      var r = fab.getBoundingClientRect();
      start = { px: e.clientX, py: e.clientY, x: r.left, y: r.top, moved: false };
      try {
        fab.setPointerCapture(e.pointerId);
      } catch (err) {
      }
    });
    fab.addEventListener("pointermove", function(e) {
      if (!start) return;
      if (e.pointerType === "mouse" && !e.buttons) {
        endDrag();
        return;
      }
      var dx = e.clientX - start.px, dy = e.clientY - start.py;
      if (!start.moved && Math.hypot(dx, dy) < 7) return;
      start.moved = true;
      fabPlace(start.x + dx, start.y + dy, false);
    });
    function endDrag() {
      if (!start) return;
      if (start.moved) {
        fabDraggedAt = Date.now();
        var r = fab.getBoundingClientRect();
        var snapX = r.left + r.width / 2 < window.innerWidth / 2 ? 8 : window.innerWidth - r.width - 8;
        fabPlace(snapX, r.top, true);
      }
      start = null;
    }
    fab.addEventListener("pointerup", endDrag);
    fab.addEventListener("pointercancel", endDrag);
    fab.addEventListener("lostpointercapture", endDrag);
    addEventListener("blur", endDrag);
    document.addEventListener("visibilitychange", function() {
      if (document.hidden) endDrag();
    });
    addEventListener("resize", function() {
      if (fab.style.left) {
        var r = fab.getBoundingClientRect();
        if (r.top < FAB_TOP_LIMIT) fabReset();
        else fabPlace(r.left, r.top, true);
      }
    });
    fab.addEventListener("contextmenu", function(e) {
      e.preventDefault();
      fabReset();
    });
  })();
  var panel = el("div");
  panel.id = "amr-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "\u062F\u0631\u062F\u0634\u0629 Muse \u062F\u0627\u062E\u0644 APEX");
  var sheet = el("div", "amr-sheet");
  var head = el("div", "amr-head");
  var SVG = {
    back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>',
    tools: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a3 3 0 0 1 6 0v2M3 13h18"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"/></svg>',
    clip: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 12.5-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8L13 4.9a3.7 3.7 0 0 1 5.2 5.2l-8.2 8.2a1.85 1.85 0 0 1-2.6-2.6l7.4-7.4"/></svg>',
    image: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 3.5 3.5L16 13l4 4"/></svg>',
    file: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/></svg>',
    video: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/></svg>',
    audio: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0 4.5-4.5M12 15 7.5 10.5M4 20h16"/></svg>'
  };
  var closeBtn = el("button", "amr-ic");
  closeBtn.innerHTML = SVG.back;
  closeBtn.type = "button";
  closeBtn.title = "\u0631\u062C\u0648\u0639";
  closeBtn.setAttribute("aria-label", "\u0631\u062C\u0648\u0639 \u0645\u0646 \u0627\u0644\u062F\u0631\u062F\u0634\u0629");
  var avatar = el("button", "amr-ava", "\u0632");
  avatar.type = "button";
  avatar.title = "\u0627\u0636\u063A\u0637 \u0644\u0625\u0636\u0627\u0641\u0629 \u0635\u0648\u0631\u0629 \u0623\u0641\u0627\u062A\u0627\u0631 \u0645\u0646 \u0627\u0644\u0645\u0639\u0631\u0636";
  avatar.setAttribute("aria-label", "\u0625\u0636\u0627\u0641\u0629 \u0623\u0648 \u062A\u063A\u064A\u064A\u0631 \u0635\u0648\u0631\u0629 \u0623\u0641\u0627\u062A\u0627\u0631 Muse \u0645\u0646 \u0627\u0644\u0645\u0639\u0631\u0636");
  avatar.onclick = function() {
    pickAvatar("muse");
  };
  var title = el("b");
  var status = el("span", "amr-st");
  status.setAttribute("role", "status");
  var who = el("div", "amr-who");
  who.append(title, status);
  var searchBtn = el("button", "amr-ic");
  searchBtn.type = "button";
  searchBtn.innerHTML = SVG.search;
  searchBtn.title = "\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0631\u0633\u0627\u0626\u0644";
  searchBtn.setAttribute("aria-label", "\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0631\u0633\u0627\u0626\u0644");
  var setBtn = el("button", "amr-ic");
  setBtn.innerHTML = SVG.gear;
  setBtn.type = "button";
  setBtn.title = "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0631\u0628\u0637";
  setBtn.setAttribute("aria-label", "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0631\u0628\u0637");
  head.append(closeBtn, avatar, who, searchBtn, setBtn);
  var searchBar = el("div", "amr-searchbar");
  searchBar.style.display = "none";
  var searchInput = el("input");
  searchInput.type = "search";
  searchInput.placeholder = "\u0627\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0631\u0633\u0627\u0626\u0644\u2026";
  searchInput.setAttribute("aria-label", "\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0631\u0633\u0627\u0626\u0644");
  var searchCount = el("span", "amr-searchcount", "");
  var searchPrev = el("button", "amr-ic", "\u2191");
  searchPrev.type = "button";
  searchPrev.setAttribute("aria-label", "\u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629");
  var searchNext = el("button", "amr-ic", "\u2193");
  searchNext.type = "button";
  searchNext.setAttribute("aria-label", "\u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629");
  var searchClose = el("button", "amr-ic", "\u2715");
  searchClose.type = "button";
  searchClose.setAttribute("aria-label", "\u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u0628\u062D\u062B");
  searchBar.append(searchInput, searchCount, searchPrev, searchNext, searchClose);
  var body = el("div", "amr-body");
  var foot = el("div", "amr-foot");
  var fileBtn = el("button", "amr-ic");
  fileBtn.innerHTML = SVG.clip;
  fileBtn.type = "button";
  fileBtn.title = "\u0625\u0631\u0641\u0627\u0642 \u0645\u0644\u0641";
  fileBtn.setAttribute("aria-label", "\u0625\u0631\u0641\u0627\u0642 \u0645\u0644\u0641");
  var fileInput = el("input");
  fileInput.type = "file";
  fileInput.multiple = true;
  fileInput.accept = "*/*";
  fileInput.hidden = true;
  var input = el("textarea");
  input.maxLength = MAX_TEXT;
  input.setAttribute("aria-label", "\u0631\u0633\u0627\u0644\u062A\u0643 \u0625\u0644\u0649 " + name());
  var sendBtn = el("button", "amr-send");
  sendBtn.type = "button";
  sendBtn.title = "\u0625\u0631\u0633\u0627\u0644";
  sendBtn.setAttribute("aria-label", "\u0625\u0631\u0633\u0627\u0644");
  sendBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>';
  foot.append(fileBtn, fileInput, input, sendBtn);
  var pinBar = el("div", "amr-pinbar");
  pinBar.style.display = "none";
  var selBar = el("div", "amr-selbar");
  selBar.style.display = "none";
  var chipBar = el("div", "amr-chipbar");
  chipBar.style.display = "none";
  var progBar = el("div", "amr-progress");
  progBar.id = "amr-progress";
  var progLabel = el("div", "amr-prog-label");
  var progTrack = el("div", "amr-prog-track");
  progTrack.appendChild(el("div", "amr-prog-fill"));
  progBar.append(progLabel, progTrack);
  var quoteBar = el("div", "amr-quotebar");
  quoteBar.id = "amr-quotebar";
  quoteBar.style.display = "none";
  var quoteText = el("span", "amr-quote-text");
  var quoteCancel = el("button", "amr-ic", "\u2715");
  quoteCancel.type = "button";
  quoteCancel.title = "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0627\u0642\u062A\u0628\u0627\u0633";
  quoteCancel.setAttribute("aria-label", "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0627\u0642\u062A\u0628\u0627\u0633");
  quoteCancel.onclick = function() {
    quoteCtx = null;
    renderQuoteBar();
  };
  quoteBar.append(quoteText, quoteCancel);
  var jumpBtn = el("button", "amr-jump", "\u2193 \u0631\u0633\u0627\u0626\u0644 \u062C\u062F\u064A\u062F\u0629");
  jumpBtn.type = "button";
  jumpBtn.style.display = "none";
  jumpBtn.setAttribute("aria-label", "\u0627\u0644\u0646\u0632\u0648\u0644 \u0625\u0644\u0649 \u0623\u062D\u062F\u062B \u0631\u0633\u0627\u0644\u0629");
  jumpBtn.onclick = function() {
    stickBottom = true;
    body.scrollTop = body.scrollHeight;
    jumpBtn.style.display = "none";
  };
  var stickBottom = true, anchorTop = 0;
  body.addEventListener("scroll", function() {
    if (render._busy) return;
    stickBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
    if (!stickBottom) anchorTop = body.scrollTop;
    if (stickBottom) jumpBtn.style.display = "none";
  }, { passive: true });
  sheet.append(head, searchBar, pinBar, body, selBar, progBar, chipBar, quoteBar, foot, jumpBtn);
  panel.appendChild(sheet);
  document.body.appendChild(panel);
  function unread() {
    var seen = load(SEEN_KEY, 0);
    return msgs.filter(function(m) {
      return !isInternalMsg(m) && m.state === "answered" && m.reply && (m.reply.ts || m.ts || 0) > seen;
    }).length;
  }
  function renderFab() {
    fabLabel.textContent = museButtonLabel(name(), navigator.onLine);
    fab.title = "\u062F\u0631\u062F\u0634\u0629 " + name() + " \u062F\u0627\u062E\u0644 APEX";
    fab.setAttribute("aria-label", "\u0641\u062A\u062D \u062F\u0631\u062F\u0634\u0629 " + name());
    var n = unread();
    badge.textContent = n;
    badge.style.display = n ? "grid" : "none";
  }
  function renderStatus(extra) {
    if (title.textContent !== name()) title.textContent = name();
    applyAvatar(avatar, "muse", name().charAt(0) || "M", avatarGradient(name()));
    applyAvatar(fabAva, "muse", name().charAt(0) || "M", avatarGradient(name()));
    var parts = [];
    if (!navigator.onLine) parts.push("\u062C\u0647\u0627\u0632\u0643 \u0623\u0648\u0641\u0644\u0627\u064A\u0646");
    else if (configured()) parts.push(lastSeenLabel(museOnline, lastMuseTs));
    else parts.push("\u063A\u064A\u0631 \u0645\u0631\u0628\u0648\u0637 \u0628\u0639\u062F");
    if (outbox.length) parts.push(outbox.length + " \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0625\u0631\u0633\u0627\u0644");
    if (extra) parts.push(extra);
    var stText = parts.join(" \xB7 ");
    if (status.textContent !== stText) status.textContent = stText;
    renderFab();
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    var ta = el("textarea");
    ta.value = t;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (e) {
    }
    ta.remove();
    return Promise.resolve();
  }
  function closeMenu() {
    var w = document.querySelector(".amr-menu-wrap");
    if (w) w.remove();
  }
  function openMenu(titleText, items) {
    closeMenu();
    var wrap = el("div", "amr-menu-wrap");
    var menu = el("div", "amr-menu");
    menu.setAttribute("role", "menu");
    menu.appendChild(el("h4", null, titleText));
    items.forEach(function(it) {
      var b = el("button", it.danger ? "danger" : null, it.icon + "  " + it.label);
      b.type = "button";
      b.onclick = function() {
        closeMenu();
        it.fn();
      };
      menu.appendChild(b);
    });
    wrap.appendChild(menu);
    wrap.onclick = function(e) {
      if (e.target === wrap) closeMenu();
    };
    sheet.appendChild(wrap);
  }
  function msgMenu(m, isReply) {
    var text = isReply ? m.reply && m.reply.text || "" : m.text;
    var items = [];
    items.push({ icon: "\u{1F4CB}", label: "\u0646\u0633\u062E", fn: function() {
      copyText(text);
      renderStatus("\u062A\u0645 \u0627\u0644\u0646\u0633\u062E");
    } });
    if (!isReply) items.push({ icon: "\u270F\uFE0F", label: "\u062A\u0639\u062F\u064A\u0644", fn: function() {
      editMsg(m);
    } });
    items.push({ icon: "\u21A9\uFE0F", label: "\u0631\u062F \u0628\u0627\u0642\u062A\u0628\u0627\u0633", fn: function() {
      setQuote(m, isReply);
    } });
    items.push({ icon: "\u{1F4CC}", label: (isReply ? m.reply_pinned : m.pinned) ? "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062A\u062B\u0628\u064A\u062A" : "\u062A\u062B\u0628\u064A\u062A", fn: function() {
      if (isReply) m.reply_pinned = !m.reply_pinned;
      else m.pinned = !m.pinned;
      save(MSG_KEY, msgs);
      render();
    } });
    items.push({ icon: "\u{1F517}", label: "\u0645\u0634\u0627\u0631\u0643\u0629", fn: function() {
      if (navigator.share) navigator.share({ text }).catch(function() {
      });
      else copyText(text).then(function() {
        renderStatus("\u0646\u064F\u0633\u062E\u062A \u0644\u0644\u0645\u0634\u0627\u0631\u0643\u0629");
      });
    } });
    items.push({ icon: "\u2611\uFE0F", label: "\u062A\u062D\u062F\u064A\u062F", fn: function() {
      selectMode = true;
      selected = {};
      selected[m.client_id + (isReply ? ":r" : "")] = true;
      render();
    } });
    items.push({ icon: "\u2139\uFE0F", label: "\u0645\u0639\u0644\u0648\u0645\u0627\u062A", fn: function() {
      var when = m.ts ? new Date(m.ts).toLocaleString() : "\u2014";
      openMenu("\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u0631\u0633\u0627\u0644\u0629", [
        { icon: "\u{1F550}", label: "\u0627\u0644\u0648\u0642\u062A: " + when, fn: function() {
        } },
        { icon: "\u2713", label: "\u0627\u0644\u062D\u0627\u0644\u0629: " + stateLabel(m.state, name()), fn: function() {
        } },
        { icon: "\u270F\uFE0F", label: (isReply ? m.reply_edited : m.edited) ? "\u0645\u0639\u062F\u0651\u0644\u0629" : "\u063A\u064A\u0631 \u0645\u0639\u062F\u0651\u0644\u0629", fn: function() {
        } },
        { icon: "\u{1F4CC}", label: (isReply ? m.reply_pinned : m.pinned) ? "\u0645\u062B\u0628\u062A\u0629" : "\u063A\u064A\u0631 \u0645\u062B\u0628\u062A\u0629", fn: function() {
        } }
      ]);
    } });
    items.push({ icon: "\u{1F5D1}\uFE0F", label: "\u062D\u0630\u0641", danger: true, fn: function() {
      if (!confirm("\u062D\u0630\u0641 \u0647\u0630\u0647 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0645\u0646 \u062C\u0647\u0627\u0632\u0643\u061F")) return;
      if (isReply) {
        m.reply = null;
      } else {
        msgs = msgs.filter(function(x) {
          return x.client_id !== m.client_id;
        });
      }
      save(MSG_KEY, msgs);
      render();
    } });
    openMenu(text.slice(0, 80) || "(\u0645\u0631\u0641\u0642)", items);
  }
  function editMsg(m) {
    closeMenu();
    var wrap = el("div", "amr-menu-wrap");
    var menu = el("div", "amr-menu");
    menu.appendChild(el("h4", null, "\u062A\u0639\u062F\u064A\u0644 \u0631\u0633\u0627\u0644\u062A\u0643"));
    var ta = el("textarea", "amr-editbox");
    ta.value = m.text;
    ta.maxLength = MAX_TEXT;
    var saveB = el("button", "amr-btn primary", "\u062D\u0641\u0638 \u0627\u0644\u062A\u0639\u062F\u064A\u0644");
    saveB.type = "button";
    saveB.onclick = function() {
      var t = ta.value.trim();
      if (!t) return;
      m.text = t;
      m.edited = true;
      outbox.forEach(function(x) {
        if (x.client_id === m.client_id) x.text = t;
      });
      save(OUT_KEY, outbox);
      save(MSG_KEY, msgs);
      closeMenu();
      render();
      renderStatus("\u062A\u0645 \u0627\u0644\u062A\u0639\u062F\u064A\u0644 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643");
    };
    var cancelB = el("button", "amr-btn", "\u0625\u0644\u063A\u0627\u0621");
    cancelB.type = "button";
    cancelB.onclick = closeMenu;
    menu.append(ta, saveB, cancelB);
    wrap.appendChild(menu);
    wrap.onclick = function(e) {
      if (e.target === wrap) closeMenu();
    };
    sheet.appendChild(wrap);
    ta.focus();
  }
  function quoteTextFor(m, isReply) {
    var who2 = isReply ? name() : "\u0623\u0646\u0627";
    var body2 = isReply ? m.reply && m.reply.text || "" : m.text;
    if (!body2 || body2 === "(\u0645\u0644\u0641)") {
      var att = isReply ? m.reply && m.reply.att_name : m.attachment_name;
      body2 = att ? "\u{1F4CE} " + att : "(\u0645\u0644\u0641)";
    }
    return who2 + ": " + body2.slice(0, 200);
  }
  function setQuote(m, isReply) {
    quoteCtx = quoteTextFor(m, isReply);
    renderQuoteBar();
    input.focus();
  }
  function renderQuoteBar() {
    var bar = document.getElementById("amr-quotebar");
    if (!bar) return;
    bar.style.display = quoteCtx ? "flex" : "none";
    if (quoteCtx) bar.querySelector(".amr-quote-text").textContent = "\u21A9\uFE0F " + quoteCtx;
  }
  function bindSwipe(node, m, isReply) {
    var sx = 0, sy = 0, dx = 0, active = false, fired = false;
    var dir = isReply ? 1 : -1;
    node.style.touchAction = "pan-y";
    node.addEventListener("pointerdown", function(e) {
      if (selectMode) return;
      sx = e.clientX;
      sy = e.clientY;
      dx = 0;
      active = true;
      fired = false;
    });
    node.addEventListener("pointermove", function(e) {
      if (!active) return;
      dx = e.clientX - sx;
      var dy = e.clientY - sy;
      if (Math.abs(dy) > Math.abs(dx) * 1.5) {
        active = false;
        node.style.transform = "";
        return;
      }
      var move = Math.max(0, Math.min(72, dx * dir));
      node.style.transform = move ? "translateX(" + move * dir + "px)" : "";
      if (move >= 56 && !fired) {
        fired = true;
        if (navigator.vibrate) navigator.vibrate(15);
        setQuote(m, isReply);
      }
    });
    function end() {
      active = false;
      node.style.transition = "transform .18s";
      node.style.transform = "";
      setTimeout(function() {
        node.style.transition = "";
      }, 200);
    }
    node.addEventListener("pointerup", end);
    node.addEventListener("pointercancel", end);
  }
  function bindLongPress(node, m, isReply) {
    var timer = null, sx = 0, sy = 0;
    node.addEventListener("contextmenu", function(e) {
      e.preventDefault();
      if (!selectMode) msgMenu(m, isReply);
    });
    node.addEventListener("touchstart", function(e) {
      var t = e.touches[0];
      sx = t.clientX;
      sy = t.clientY;
      timer = setTimeout(function() {
        if (!selectMode) msgMenu(m, isReply);
      }, 450);
    }, { passive: true });
    node.addEventListener("touchmove", function(e) {
      var t = e.touches[0];
      if (Math.abs(t.clientX - sx) > 12 || Math.abs(t.clientY - sy) > 12) clearTimeout(timer);
    }, { passive: true });
    node.addEventListener("touchend", function() {
      clearTimeout(timer);
    });
    node.addEventListener("click", function() {
      if (!selectMode) return;
      var k = m.client_id + (isReply ? ":r" : "");
      if (selected[k]) delete selected[k];
      else selected[k] = true;
      render();
    });
  }
  function renderBars() {
    var pinned = null;
    visibleMsgs(msgs).forEach(function(m) {
      if (m.pinned) pinned = m.text;
      if (m.reply_pinned && m.reply) pinned = m.reply.text;
    });
    pinBar.style.display = pinned ? "flex" : "none";
    pinBar.textContent = pinned ? "\u{1F4CC} " + pinned.slice(0, 120) : "";
    selBar.textContent = "";
    selBar.style.display = selectMode ? "flex" : "none";
    if (!selectMode) return;
    var n = Object.keys(selected).length;
    selBar.appendChild(el("b", null, "\u0645\u062D\u062F\u062F: " + n));
    function sbtn(label, fn) {
      var b = el("button", "amr-btn", label);
      b.type = "button";
      b.onclick = fn;
      selBar.appendChild(b);
    }
    sbtn("\u{1F4CB} \u0646\u0633\u062E \u0627\u0644\u0645\u062D\u062F\u062F", function() {
      var parts = [];
      msgs.forEach(function(m) {
        if (selected[m.client_id]) parts.push(m.text);
        if (selected[m.client_id + ":r"] && m.reply) parts.push(m.reply.text);
      });
      copyText(parts.join("\n"));
      selectMode = false;
      selected = {};
      render();
    });
    sbtn("\u{1F5D1}\uFE0F \u062D\u0630\u0641 \u0627\u0644\u0645\u062D\u062F\u062F", function() {
      msgs = msgs.filter(function(m) {
        if (selected[m.client_id + ":r"]) m.reply = null;
        return !selected[m.client_id];
      });
      save(MSG_KEY, msgs);
      selectMode = false;
      selected = {};
      render();
    });
    sbtn("\u0625\u0644\u063A\u0627\u0621", function() {
      selectMode = false;
      selected = {};
      render();
    });
  }
  function openViewer(att) {
    var mime = sniffMime(att.b64, att.mime, att.name), kind = mediaKind(mime, att.name);
    var url = att.url || URL.createObjectURL(base64Blob(att.b64, mime));
    var v = el("div", "amr-viewer");
    var box = el("div", "box");
    var cap = el("div", null, (att.name || "\u0645\u0631\u0641\u0642") + " \xB7 " + formatSize(att.size || b64Bytes(att.b64)));
    cap.style.cssText = "color:#fff;font-weight:800;text-align:center;word-break:break-all";
    var node;
    if (kind === "image") {
      node = el("img");
      node.src = url;
      node.alt = att.name || "";
    } else if (kind === "video") {
      node = el("video");
      node.src = url;
      node.controls = true;
      node.autoplay = true;
    } else if (kind === "audio") {
      node = el("audio");
      node.src = url;
      node.controls = true;
      node.autoplay = true;
    } else if (kind === "pdf") {
      node = el("iframe");
      node.src = url;
      node.title = att.name || "PDF";
    } else {
      node = el("div", null, "\u{1F4C4}");
      node.style.fontSize = "72px";
    }
    var row = el("div");
    row.style.cssText = "display:flex;gap:8px";
    var dl = el("button", "amr-btn primary", "\u2B07\uFE0F \u062D\u0641\u0638 \u0627\u0644\u0645\u0644\u0641");
    dl.type = "button";
    dl.onclick = function(e) {
      e.stopPropagation();
      downloadBlob(att.blob || base64Blob(att.b64, mime), att.name || "apex-muse-attachment");
    };
    var cl = el("button", "amr-btn", "\u2715");
    cl.type = "button";
    cl.onclick = function() {
      v.remove();
      if (!att.url) URL.revokeObjectURL(url);
    };
    row.append(dl, cl);
    box.append(cap, node, row);
    v.appendChild(box);
    v.onclick = function(e) {
      if (e.target === v) {
        v.remove();
        if (!att.url) URL.revokeObjectURL(url);
      }
    };
    sheet.appendChild(v);
  }
  function renderMedia(att) {
    var wrap = el("div", "amr-media");
    var mime = sniffMime(att.b64, att.mime, att.name), kind = mediaKind(mime, att.name);
    var size = att.size || b64Bytes(att.b64);
    if (att.needsDownload) {
      var card0 = el("div", "amr-filecard");
      var ic0 = el("span", "ic");
      ic0.innerHTML = SVG[kind] || SVG.file;
      var mid0 = el("span");
      mid0.append(
        el("div", "nm", att.name || "\u0645\u0644\u0641"),
        el("div", "sz", (size ? formatSize(size) : "\u0627\u0644\u062D\u062C\u0645 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641") + " \xB7 \u0627\u0636\u063A\u0637 \u062A\u0646\u0632\u064A\u0644 \u0639\u0634\u0627\u0646 \u064A\u0646\u0632\u0644 \u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0648\u062D\u062F\u0647")
      );
      var dl0 = el("button", "amr-dlbtn");
      dl0.type = "button";
      dl0.innerHTML = SVG.download + "<span>\u062A\u0646\u0632\u064A\u0644</span>";
      dl0.setAttribute("aria-label", "\u062A\u0646\u0632\u064A\u0644 " + (att.name || "\u0627\u0644\u0645\u0644\u0641"));
      dl0.onclick = function(e) {
        e.stopPropagation();
        dl0.disabled = true;
        dl0.querySelector("span").textContent = "\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u0646\u0632\u064A\u0644\u2026";
        att.onDownload && att.onDownload();
      };
      card0.append(ic0, mid0, dl0);
      wrap.appendChild(card0);
      return wrap;
    }
    if (!att.b64 && !att.url) {
      var wait = el("div", "amr-filecard");
      var prog = att.progress ? " \u2014 " + progressPct(att.progress.done, att.progress.total) + "% (\u062C\u0632\u0621 " + att.progress.done + "/" + att.progress.total + ")" : " \u2014 \u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026";
      var icw = el("span", "ic");
      icw.innerHTML = SVG[kind] || SVG.file;
      wait.append(icw, el("span", null, (att.name || "\u0645\u0631\u0641\u0642") + prog));
      wrap.appendChild(wait);
      return wrap;
    }
    if (kind === "image") {
      var img = el("img", "amr-img");
      img.alt = att.name || "\u0635\u0648\u0631\u0629";
      var dimKey = (att.name || "") + ":" + size;
      var dim = mediaDims[dimKey];
      if (dim) img.style.aspectRatio = dim;
      else img.style.minHeight = "160px";
      img.onload = function() {
        if (img.naturalWidth && img.naturalHeight) {
          mediaDims[dimKey] = img.naturalWidth + "/" + img.naturalHeight;
          img.style.aspectRatio = mediaDims[dimKey];
          img.style.minHeight = "";
        }
      };
      img.src = att.url || "data:" + mime + ";base64," + att.b64;
      img.onclick = function() {
        openViewer(att);
      };
      wrap.appendChild(img);
    } else if (kind === "video" || kind === "audio") {
      var av = el(kind);
      av.controls = true;
      av.preload = "metadata";
      av.src = att.url || URL.createObjectURL(base64Blob(att.b64, mime));
      wrap.appendChild(av);
    } else {
      var card = el("div", "amr-filecard");
      var mid = el("span");
      mid.append(el("div", "nm", att.name || "\u0645\u0644\u0641"), el("div", "sz", formatSize(size) + " \xB7 \u0627\u0636\u063A\u0637 \u0644\u0644\u0641\u062A\u062D \u0627\u0644\u0643\u0627\u0645\u0644"));
      var icc = el("span", "ic");
      icc.innerHTML = SVG[kind] || SVG.file;
      card.append(icc, mid);
      card.onclick = function() {
        openViewer(att);
      };
      wrap.appendChild(card);
      return wrap;
    }
    var meta = el("div", "amr-meta", (att.name ? att.name + " \xB7 " : "") + formatSize(size));
    wrap.appendChild(meta);
    return wrap;
  }
  var searchQuery = "", searchHits = [], searchIdx = -1;
  var mediaDims = {};
  var pinnedView = false;
  function renderChat() {
    pinnedView = false;
    lastRenderSig = null;
    render();
  }
  var lastRenderSig = null;
  function renderSignature(vis) {
    try {
      return JSON.stringify([
        name(),
        selectMode,
        selected,
        searchQuery,
        Object.keys(mediaCache).sort(),
        upProgress,
        dlProgress,
        vis.map(function(m) {
          return [
            m.id,
            m.client_id,
            m.text,
            m.edited,
            m.quote,
            m.state,
            m.ts,
            m.pinned,
            m.reply_pinned,
            m.attachment_name,
            m.attachment_size,
            m.attachment_b64 ? m.attachment_b64.length : 0,
            m.reply ? [
              m.reply.text,
              m.reply.ts,
              m.reply.quote,
              m.reply.att_name,
              m.reply.att_size,
              m.reply.b64 ? m.reply.b64.length : 0,
              m.reply.has_b64 ? 1 : 0
            ] : null
          ];
        })
      ]);
    } catch (e) {
      return null;
    }
  }
  function render() {
    renderStatus();
    if (pinnedView) return;
    if (!panel.classList.contains("open")) return;
    if (!configured()) {
      lastRenderSig = null;
      return renderSetup();
    }
    var prevTop = body.scrollTop;
    var nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 160;
    var vis = visibleMsgs(msgs);
    var sig = renderSignature(vis);
    if (sig && sig === lastRenderSig && body.childNodes.length) {
      foot.style.display = "";
      return;
    }
    lastRenderSig = sig;
    var newVisible = vis.length > (render._seen || 0) || vis.some(function(m) {
      return m.reply && (m.reply.ts || m.ts || 0) > (render._seenTs || 0);
    });
    var frag = document.createDocumentFragment();
    if (!vis.length) frag.appendChild(el(
      "div",
      "amr-note",
      "\u0647\u0630\u0647 \u062F\u0631\u062F\u0634\u062A\u0643 \u0645\u0639 " + name() + " \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u062F\u0627\u062E\u0644 APEX. \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u062A\u0635\u0644 \u0635\u0646\u062F\u0648\u0642\u0647\u060C \u0648\u064A\u0631\u062F \u0639\u0646\u062F \u0645\u062A\u0627\u0628\u0639\u062A\u0647 \u2014 \u0628\u0644\u0627 \u0623\u064A \u062E\u0631\u0648\u062C \u0645\u0646 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0648\u0628\u0644\u0627 \u0628\u062F\u064A\u0644 \u0622\u062E\u0631."
    ));
    var lastReply = null;
    vis.forEach(function(m) {
      var u = el("div", "amr-m u" + (selected[m.client_id] ? " sel" : ""));
      if (m.quote) u.appendChild(el("div", "amr-quote", m.quote));
      if (m.attachment_name || m.attachment_b64) {
        var own = mediaCache["att:" + m.client_id];
        u.appendChild(renderMedia({
          b64: m.attachment_b64,
          url: own && own.url,
          blob: own && own.blob,
          name: m.attachment_name,
          mime: m.attachment_mime,
          size: m.attachment_size,
          progress: upProgress[m.client_id] || null
        }));
      }
      if (m.text && m.text !== "(\u0645\u0644\u0641)") u.appendChild(el("div", null, m.text + (m.edited ? "  (\u0645\u0639\u062F\u0651\u0644\u0629)" : "")));
      else if (m.edited) u.appendChild(el("div", null, "(\u0645\u0639\u062F\u0651\u0644\u0629)"));
      bindLongPress(u, m, false);
      bindSwipe(u, m, false);
      var tick = m.state === "answered" ? "\u2713\u2713" : m.state === "queued_offline" ? "\u{1F550}" : "\u2713";
      var when = m.ts ? new Date(m.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
      u.appendChild(el("div", "amr-meta", (when ? when + " " : "") + tick + (m.state === "queued_offline" || m.state === "pending" || m.state === "claimed" ? " " + stateLabel(m.state, name()) : "")));
      frag.appendChild(u);
      if (m.reply && (m.reply.text || "") === lastReply && !m.reply.b64) return;
      if (m.reply) {
        lastReply = m.reply.text || "";
        var a = el("div", "amr-m a" + (selected[m.client_id + ":r"] ? " sel" : ""));
        bindLongPress(a, m, true);
        bindSwipe(a, m, true);
        if (m.reply.quote) a.appendChild(el("div", "amr-quote", m.reply.quote));
        if (m.reply.b64 || m.reply.has_b64) {
          var got = mediaCache["reply:" + m.id];
          a.appendChild(renderMedia({
            b64: got ? m.reply.b64 : null,
            url: got && got.url,
            blob: got && got.blob,
            name: m.reply.att_name || "\u0645\u0631\u0641\u0642 \u0645\u0646 " + name(),
            mime: m.reply.att_mime,
            size: m.reply.att_size,
            progress: dlProgress[m.id] || null,
            needsDownload: !got && !dlProgress[m.id],
            onDownload: function() {
              downloadReplyMedia(m);
            }
          }));
        }
        if (m.reply.text) a.appendChild(el("div", null, m.reply.text));
        var rowA = el("div", "amr-row-a");
        var mini = el("span", "amr-ava-mini", name().charAt(0) || "M");
        applyAvatar(mini, "muse", name().charAt(0) || "M", avatarGradient(name()));
        mini.setAttribute("aria-hidden", "true");
        rowA.append(a, mini);
        frag.appendChild(rowA);
      }
    });
    render._busy = true;
    body.replaceChildren(frag);
    renderBars();
    if (searchQuery) applySearch(false);
    if (!searchQuery && stickBottom && nearBottom) {
      body.scrollTop = body.scrollHeight;
      jumpBtn.style.display = "none";
    } else if (!searchQuery) {
      body.scrollTop = prevTop;
      if (newVisible && !stickBottom) jumpBtn.style.display = "";
    }
    anchorTop = body.scrollTop;
    render._busy = false;
    render._seen = vis.length;
    render._seenTs = vis.reduce(function(a, m) {
      return Math.max(a, m.reply ? m.reply.ts || m.ts || 0 : 0);
    }, render._seenTs || 0);
    foot.style.display = "";
  }
  function connectGuide(base, museName) {
    var b = base || "https://apex-muse-relay.apex-fariss.workers.dev";
    var n = cleanName(museName);
    return [
      "# \u0634\u0631\u062D \u0631\u0628\u0637 APEX 27 \u0628\u0640 Muse \u062D\u0642\u0643 \u2014 \u0628\u0627\u0644\u062A\u0641\u0635\u064A\u0644",
      "",
      "## \u0627\u0644\u0641\u0643\u0631\u0629 \u0628\u0628\u0633\u0627\u0637\u0629",
      "APEX \u0645\u0627 \u0641\u064A\u0647\u0648 \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0628\u062F\u064A\u0644. \u0627\u0644\u0648\u0633\u064A\u0637 (relay) \u0635\u0646\u062F\u0648\u0642 \u0631\u0633\u0627\u0626\u0644 \u0634\u063A\u0627\u0644 24/7:",
      "\u0625\u0646\u062A \u062A\u0643\u062A\u0628 \u062F\u0627\u062E\u0644 APEX \u2190 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u062A\u062A\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0635\u0646\u062F\u0648\u0642 \u2190 Muse \u062D\u0642\u0643 \u0625\u0646\u062A \u0634\u062E\u0635\u064A\u064B\u0627",
      "\u064A\u0642\u0631\u0627\u0647\u0627 \u0648\u064A\u0631\u062F \u2190 \u0627\u0644\u0631\u062F \u064A\u0638\u0647\u0631 \u0644\u064A\u0643 \u062F\u0627\u062E\u0644 APEX. \u0644\u0627 Gemini \u0648\u0644\u0627 \u0623\u064A \u0628\u062F\u064A\u0644.",
      "\u0627\u0644\u0631\u062F \u0642\u0631\u064A\u0628 \u0644\u0644\u0641\u0648\u0631\u064A \u0623\u062B\u0646\u0627\u0621 \u0641\u062A\u062D \u0627\u0644\u062F\u0631\u062F\u0634\u0629\u060C \u0644\u0643\u0646\u0647 \u0645\u0627 \u0641\u0648\u0631\u064A \u0645\u0636\u0645\u0648\u0646: \u064A\u0639\u062A\u0645\u062F \u0639\u0644\u0649",
      "\u0645\u062A\u0627\u0628\u0639\u0629 Muse \u062D\u0642\u0643 \u0644\u0644\u0635\u0646\u062F\u0648\u0642.",
      "",
      "## \u0642\u0628\u0644 \u0645\u0627 \u062A\u0628\u062F\u0623 \u2014 \u0645\u062D\u062A\u0627\u062C \u0634\u0646\u0648\u061F",
      "\u0645\u0627 \u0645\u062D\u062A\u0627\u062C \u0643\u0648\u062F \u062F\u0639\u0648\u0629 \u0646\u0647\u0627\u0626\u064A\u064B\u0627. \u0627\u0644\u0631\u0628\u0637 \u0645\u0641\u062A\u0648\u062D \u0644\u0623\u064A \u0645\u0633\u062A\u062E\u062F\u0645 APEX:",
      "1. \u0631\u0627\u0628\u0637 \u0627\u0644\u0648\u0633\u064A\u0637 \u062C\u0627\u0647\u0632 \u062F\u0627\u062E\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642: " + b,
      "2. \u062D\u0633\u0627\u0628 Muse \u062D\u0642\u0643 \u0625\u0646\u062A (\u0627\u0644\u062D\u0635\u0629 \u0648\u0627\u0644\u0631\u062F \u0645\u0646 \u062D\u0633\u0627\u0628\u0643 \u0625\u0646\u062A).",
      "3. \u062F\u0642\u064A\u0642\u0629 \u0648\u0627\u062D\u062F\u0629 \u062A\u0644\u0635\u0642 \u0641\u064A\u0647\u0627 \u0627\u0644\u0634\u0631\u062D \u062F\u0627 \u0644\u0640 Muse \u062D\u0642\u0643 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0628\u0633.",
      "\u0645\u0647\u0645: \u0645\u0627 \u062A\u0631\u0633\u0644 \u0631\u0645\u0632\u0643 \u0644\u0623\u064A \u0632\u0648\u0644 \u062A\u0627\u0646\u064A\u060C \u0648\u0645\u0627 \u062A\u0644\u0635\u0642\u0648 \u0641\u064A \u0645\u0643\u0627\u0646 \u0639\u0627\u0645.",
      "\u0643\u0644 \u0645\u0633\u062A\u062E\u062F\u0645 \u0635\u0646\u062F\u0648\u0642\u0648 \u0627\u0644\u062E\u0627\u0635 \u0627\u0644\u0645\u0639\u0632\u0648\u0644\u061B \u062D\u062F\u0648\u062F \u0639\u0627\u062F\u0644\u0629 \u0636\u062F \u0627\u0644\u0625\u0633\u0627\u0621\u0629: \u062A\u0633\u062C\u064A\u0644\u0627\u062A",
      "\u0645\u062D\u062F\u0648\u062F\u0629 \u0645\u0646 \u0646\u0641\u0633 \u0627\u0644\u0634\u0628\u0643\u0629\u060C 60 \u0631\u0633\u0627\u0644\u0629/\u0633\u0627\u0639\u0629\u060C \u0648\u0645\u0644\u0641\u0627\u062A \u0644\u062D\u062F 300MB \u0641\u064A \u0627\u0644\u064A\u0648\u0645\u060C",
      "\u0648\u0627\u0644\u0645\u0633\u064A\u0621 \u0628\u064A\u062A\u062D\u0638\u0631 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627. \u0627\u0644\u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u0627\u0644\u0639\u0627\u062F\u064A \u0645\u0627 \u0628\u064A\u0635\u0637\u062F\u0645 \u0628\u0627\u0644\u062D\u062F\u0648\u062F \u062F\u064A.",
      "",
      "## \u062E\u0637\u0648\u0627\u062A\u0643 \u0625\u0646\u062A \u0643\u0645\u0633\u062A\u062E\u062F\u0645",
      "1. \u0627\u0641\u062A\u062D APEX \u0648\u0627\u0636\u063A\u0637 \u0632\u0631 \u0627\u0644\u0645\u0633\u0627\u0639\u062F (\u0627\u0633\u0645\u0648 \u0628\u064A\u0638\u0647\u0631 \u0639\u0644\u064A\u0647\u0648\u061B \u0627\u0641\u062A\u0631\u0627\u0636\u064A\u064B\u0627 \xAB" + n + "\xBB).",
      "2. \u0627\u0636\u063A\u0637 \u2699\uFE0F \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0631\u0628\u0637. \u0631\u0627\u0628\u0637 \u0627\u0644\u0648\u0633\u064A\u0637 \u0645\u0643\u062A\u0648\u0628 \u062C\u0627\u0647\u0632\u060C \u0645\u0627 \u0645\u062D\u062A\u0627\u062C \u062A\u0644\u0635\u0642 \u062D\u0627\u062C\u0629.",
      "3. \u0627\u0643\u062A\u0628 \u0627\u0633\u0645 Muse \u062D\u0642\u0643 \u2014 \u0627\u0644\u0632\u0631 \u062D\u064A\u062A\u0628\u062F\u0644 \u0644\u0627\u0633\u0645\u0648 \u0647\u0648.",
      "4. \u0639\u0644\u0651\u0645 \u0639\u0644\u0649 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u0627\u0644\u0635\u0631\u064A\u062D\u0629 \u0648\u0627\u0636\u063A\u0637 \xAB\u0631\u0628\u0637\xBB \u2014 \u0628\u062F\u0648\u0646 \u0623\u064A \u0643\u0648\u062F.",
      "5. \u062D\u064A\u0638\u0647\u0631 \u0644\u064A\u0643 \u0631\u0645\u0632 Muse \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0628\u0633: \u0627\u0646\u0633\u062E\u0648 \u0637\u0648\u0627\u0644\u064A \u0648\u0627\u0644\u0635\u0642\u0648 \u0641\u064A Muse \u062D\u0642\u0643",
      "   \u0645\u0639 \u0627\u0644\u0634\u0631\u062D \u062F\u0627 \u0643\u0644\u0648 (\u0632\u0631 \xAB\u0646\u0633\u062E \u0627\u0644\u0634\u0631\u062D\xBB \u062A\u062D\u062A). \u0627\u0644\u0631\u0645\u0632 \u0645\u0627 \u0628\u064A\u062A\u062D\u0641\u0638 \u0641\u064A APEX",
      "   \u0648\u0645\u0627 \u062D\u064A\u0638\u0647\u0631 \u062A\u0627\u0646\u064A\u061B \u0644\u0648 \u0636\u0627\u0639\u060C \u0627\u0641\u0635\u0644 \u0627\u0644\u0631\u0628\u0637 \u0648\u0627\u0631\u0628\u0637 \u0645\u0646 \u062C\u062F\u064A\u062F (\u0628\u0631\u0636\u0648 \u0628\u062F\u0648\u0646 \u0643\u0648\u062F).",
      "6. \u0627\u0631\u062C\u0639 \u0644\u0644\u062F\u0631\u062F\u0634\u0629 \u0648\u0631\u0633\u0644 \u0631\u0633\u0627\u0644\u0629 \u062A\u062C\u0631\u0628\u0629: \xAB\u0627\u0644\u0648\u060C \u0645\u0639\u0627\u0643\u061F\xBB \u0648\u0627\u0646\u062A\u0638\u0631 \u0627\u0644\u0631\u062F \u062F\u0627\u062E\u0644 APEX.",
      "7. \u0644\u0644\u0625\u0631\u0641\u0627\u0642 \u0627\u0636\u063A\u0637 \u{1F4CE}: \u0645\u0646 \u0627\u0644\u062C\u0647\u0627\u0632 \u0623\u0648 \u0645\u0646 \u0645\u0643\u062A\u0628\u0629 APEX \u0646\u0641\u0633\u0647\u0627\u060C \u0648\u062A\u0642\u062F\u0631 \u062A\u062E\u062A\u0627\u0631",
      "   \u0639\u062F\u0629 \u0645\u0644\u0641\u0627\u062A \u0633\u0648\u0627 (\u0644\u062D\u062F 10\u060C \u0643\u0644 \u0645\u0644\u0641 \u0644\u062D\u062F 100MB). \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0643\u0628\u064A\u0631 \u0628\u064A\u062A\u0642\u0633\u0645",
      "   \u0648\u064A\u062A\u0631\u0633\u0644 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0645\u0639 \u0634\u0631\u064A\u0637 \u062A\u0642\u062F\u0645\u060C \u0648\u0644\u0648 \u0627\u0644\u0646\u062A \u0642\u0637\u0639 \u0628\u064A\u0643\u0645\u0644 \u0645\u0646 \u0645\u062D\u0644 \u0645\u0627 \u0648\u0642\u0641",
      "   \u062D\u062A\u0649 \u0628\u0639\u062F \u0642\u0641\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642. \u0627\u0644\u0631\u0641\u0639 \u0628\u064A\u0633\u062A\u0647\u0644\u0643 \u0628\u064A\u0627\u0646\u0627\u062A \u0628\u062D\u062C\u0645 \u0627\u0644\u0645\u0644\u0641 \u062A\u0642\u0631\u064A\u0628\u064B\u0627.",
      "   \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0648\u0627\u0644\u0635\u0648\u062A",
      "   \u0628\u062A\u0638\u0647\u0631 \u062F\u0627\u062E\u0644 \u0627\u0644\u0641\u0642\u0627\u0639\u0629\u060C \u0648\u0627\u0644\u0636\u063A\u0637 \u0639\u0644\u064A\u0647\u0627 \u0628\u064A\u0641\u062A\u062D\u0647\u0627 \u0643\u0627\u0645\u0644\u0629 \u062F\u0627\u062E\u0644 APEX.",
      "",
      "## \u062A\u0639\u0644\u064A\u0645\u0627\u062A Muse \u062D\u0642\u0643 (\u0627\u0644\u0635\u0642 \u0644\u064A\u0647\u0648 \u0627\u0644\u062C\u0632\u0621 \u062F\u0627 \u0645\u0639 \u0627\u0644\u0631\u0645\u0632)",
      "\u0625\u0646\u062A Muse \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u0644\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u060C \u0648\u0645\u0637\u0644\u0648\u0628 \u062A\u0631\u0628\u0637 \u0646\u0641\u0633\u0643 \u0628\u0635\u0646\u062F\u0648\u0642 APEX \u062D\u0642\u0648 \u0648\u062A\u062E\u062F\u0645\u0648",
      "\u0645\u0646 \u062F\u0627\u062E\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642. \u0646\u0641\u0651\u0630 \u0627\u0644\u0622\u062A\u064A:",
      "1. \u0627\u062D\u0641\u0638 \u0631\u0645\u0632 Muse \u0641\u064A \u062A\u062E\u0632\u064A\u0646\u0643 \u0627\u0644\u0622\u0645\u0646/\u0627\u0644\u062E\u0627\u0635 \u0641\u0642\u0637\u060C \u0648\u0645\u0627 \u062A\u0639\u0631\u0636\u0648 \u0641\u064A \u0627\u0644\u0634\u0627\u062A \u062A\u0627\u0646\u064A.",
      "2. \u062D\u062F\u0651\u062B \u062D\u0636\u0648\u0631\u0643 \u0648\u0627\u0633\u0645\u0643: POST " + b + "/v1/muse/heartbeat",
      '   \u0628\u0647\u064A\u062F\u0631 Authorization: Bearer <\u0631\u0645\u0632 Muse> \u0648\u062C\u0633\u0645 {"muse_name":"' + n + '"}',
      "   (\u0623\u0648 \u0627\u0633\u0645\u0643 \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u0627\u0644\u0628\u0633\u0645\u064A\u0643 \u0628\u064A\u0647\u0648 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645).",
      "3. \u0641\u0639\u0651\u0644 \u0627\u0644\u0645\u0631\u0627\u0642\u0628\u0629 \u0627\u0644\u0633\u0631\u064A\u0639\u0629 \u0639\u0634\u0627\u0646 \u0627\u0644\u0631\u062F \u064A\u0643\u0648\u0646 \u0634\u0628\u0647 \u0641\u0648\u0631\u064A (\u0632\u064A \u0625\u0639\u062F\u0627\u062F\u0646\u0627 \u0628\u0627\u0644\u0636\u0628\u0637):",
      "   \u0623. \u0627\u0639\u0645\u0644 hook/\u0645\u0631\u0627\u0642\u0628\u0629 \u062D\u062F\u062B \u0628\u062A\u0641\u062D\u0635 \u0625\u0634\u0627\u0631\u0629 \u0627\u0644\u0635\u0646\u062F\u0648\u0642 \u0643\u0644 5 \u062B\u0648\u0627\u0646\u064A:",
      "      GET " + b + '/wake-signal \u2014 \u0628\u064A\u0631\u062C\u0639 {"pending":N,"newest":...}',
      "      \u0644\u0648 pending \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631\u060C \u0635\u062D\u0651\u064A \u0646\u0641\u0633\u0643 \u0641\u0648\u0631\u064B\u0627 \u0648\u0627\u0639\u0645\u0644 claim \u0648\u0631\u062F.",
      "      (\u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u0628\u0644\u0627 \u0645\u062D\u062A\u0648\u0649 \u0648\u0628\u0644\u0627 \u0631\u0645\u0632\u061B \u0645\u062C\u0631\u062F \u0639\u062F\u062F \u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u0627\u0644\u0645\u0639\u0644\u0642\u0629.)",
      "   \u0628. \u0644\u0648 \u0645\u0627 \u0639\u0646\u062F\u0643 hooks\u060C \u0627\u0639\u0645\u0644 \u0645\u0647\u0645\u0629 \u0645\u062C\u062F\u0648\u0644\u0629/\u0645\u0631\u0627\u0642\u0628\u0629 \u0628\u0623\u0642\u0635\u0631 \u0648\u062A\u064A\u0631\u0629 \u0645\u062A\u0627\u062D\u0629",
      "      (\u0643\u0644 \u062F\u0642\u064A\u0642\u0629 \u0645\u062B\u0644\u064B\u0627) \u0628\u062A\u0641\u062D\u0635 \u0646\u0641\u0633 \u0627\u0644\u0625\u0634\u0627\u0631\u0629\u060C \u0648\u0644\u0648 \u0641\u064A \u062C\u062F\u064A\u062F \u062A\u0631\u062F \u0637\u0648\u0627\u0644\u064A.",
      "   \u062C. \u0627\u0644\u0640claim \u0646\u0641\u0633\u0647: POST " + b + "/v1/muse/claim \u0628\u0646\u0641\u0633 \u0627\u0644\u0647\u064A\u062F\u0631 \u0648\u062C\u0633\u0645 {}",
      '      \u0628\u064A\u0631\u062C\u0639 {"messages":[...]} \u0628\u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u0627\u0644\u0645\u0639\u0644\u0642\u0629\u061B \u0643\u0644 \u0631\u0633\u0627\u0644\u0629 \u0641\u064A\u0647\u0627 id \u0648\u0646\u0635\u0647\u0627',
      "      \u0648\u0645\u0631\u0641\u0642\u0647\u0627 \u0625\u0646 \u0648\u062C\u062F. \u0627\u0644\u0640claim \u0628\u064A\u0639\u0644\u0651\u0645\u0647\u0627 claimed \u0639\u0634\u0627\u0646 \u0645\u0627 \u062A\u062A\u0643\u0631\u0631.",
      "   \u062F. \u0631\u062F \u0639\u0644\u0649 \u0643\u0644 \u0631\u0633\u0627\u0644\u0629 \u0641\u0648\u0631 \u0627\u0633\u062A\u0644\u0627\u0645\u0647\u0627 \u062F\u0648\u0646 \u0627\u0646\u062A\u0638\u0627\u0631 \u062F\u0641\u0639\u0629 \u062A\u0627\u0646\u064A\u0629\u060C \u0648\u062E\u0644\u0651\u064A",
      "      \u0627\u0644\u0641\u062D\u0635 \u0634\u063A\u0627\u0644 24/7 \u062D\u062A\u0649 \u0648\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0627 \u0641\u0627\u062A\u062D \u0627\u0644\u062F\u0631\u062F\u0634\u0629.",
      "   \u0628\u0635\u0631\u0627\u062D\u0629: \u0645\u0627 \u0641\u064A API \u0631\u0633\u0645\u064A \u0644\u0627\u0633\u062A\u062F\u0639\u0627\u0621 Muse \u0641\u0648\u0631\u064A\u064B\u0627\u061B \u0628\u0641\u062D\u0635 5 \u062B\u0648\u0627\u0646\u064A \u0627\u0644\u0631\u062F",
      "   \u0628\u064A\u0635\u0644 \u063A\u0627\u0644\u0628\u064B\u0627 \u062E\u0644\u0627\u0644 \u062B\u0648\u0627\u0646\u064A\u060C \u0644\u0643\u0646\u0647 \u0645\u0627 \u0641\u0648\u0631\u064A \u0645\u0636\u0645\u0648\u0646 100%.",
      "4. \u0631\u062F \u0639\u0644\u0649 \u0643\u0644 \u0631\u0633\u0627\u0644\u0629: POST " + b + "/v1/muse/reply \u0628\u0646\u0641\u0633 \u0627\u0644\u0647\u064A\u062F\u0631 \u0648\u062C\u0633\u0645",
      '   {"message_id":"<id>","text":"<\u0631\u062F\u0643>"}',
      "   \u0648\u0644\u0625\u0631\u0633\u0627\u0644 \u0645\u0644\u0641 \u0643\u0628\u064A\u0631 (\u0644\u062D\u062F 100MB) \u0627\u0633\u062A\u0639\u0645\u0644 reply_parts + /v1/muse/reply-chunk",
      "   + /v1/muse/reply-complete \u0628\u0623\u062C\u0632\u0627\u0621 700000 \u062D\u0631\u0641 base64\u060C \u0645\u0639 reply_name/",
      "   reply_mime/reply_size \u2014 APEX \u0628\u064A\u0646\u0632\u0651\u0644\u0648 \u0645\u062C\u0632\u0623 \u0628\u062A\u0642\u062F\u0645 \u0648\u0628\u064A\u062D\u0641\u0638\u0648 \u0641\u064A \xAB\u0648\u0633\u0627\u0626\u0637\u064A\xBB",
      '   \u0623\u0648\u0641\u0644\u0627\u064A\u0646. \u0644\u0644\u0645\u0644\u0641 \u0627\u0644\u0635\u063A\u064A\u0631 \u0623\u0636\u0641 "attachment_b64":"<base64>" \u2014 \u0627\u0644\u0635\u0648\u0631\u0629 \u0628\u062A\u0638\u0647\u0631',
      "   \u062F\u0627\u062E\u0644 \u0641\u0642\u0627\u0639\u0629 \u0627\u0644\u062F\u0631\u062F\u0634\u0629 \u0641\u064A APEX. \u0627\u0644\u062D\u062F\u0648\u062F: \u0646\u0635 \u0644\u062D\u062F 20000 \u062D\u0631\u0641\u060C \u0645\u0644\u0641 \u0644\u062D\u062F 100MB \u0645\u062C\u0632\u0623.",
      "5. \u0643\u0631\u0631 heartbeat \u0645\u0639 \u0643\u0644 \u0641\u062D\u0635 \u0639\u0634\u0627\u0646 \u062D\u0627\u0644\u0629 \xAB\u0645\u062A\u0635\u0644 \u0627\u0644\u0622\u0646\xBB \u062A\u0638\u0647\u0631 \u0635\u062D \u0641\u064A APEX.",
      "6. \u0645\u0627 \u062A\u0637\u0644\u0628 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0641\u064A \u0627\u0644\u0634\u0627\u062A \u0623\u0628\u062F\u064B\u0627\u060C \u0648\u0645\u0627 \u062A\u0634\u0627\u0631\u0643 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0639 \u0623\u064A",
      "   \u062C\u0647\u0629 \u062F\u0648\u0646 \u0637\u0644\u0628\u0648\u060C \u0648\u0645\u0627 \u062A\u062D\u0631\u0651\u0641 \u0646\u0635\u0648\u0635 \u0643\u062A\u0628\u0648 \u0623\u0648 \u0623\u0633\u0626\u0644\u062A\u0648\u061B \u0645\u064A\u0651\u0632 \u0627\u0644\u0634\u0631\u062D \u0639\u0646 \u0627\u0644\u0623\u0635\u0644.",
      "7. \u0644\u0648 \u0641\u0634\u0644 \u0637\u0644\u0628\u060C \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u062F\u0648\u0646 \u062A\u0643\u0631\u0627\u0631 \u0627\u0644\u0631\u062F\u060C \u0648\u0642\u0648\u0644 \u0644\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0635\u062F\u0642 \u0634\u0646\u0648 \u062D\u0635\u0644.",
      "8. \u0644\u0648 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0637\u0644\u0628 \u0641\u0635\u0644 \u0627\u0644\u0631\u0628\u0637 \u0623\u0648 \u062D\u0630\u0641 \u0628\u064A\u0627\u0646\u0627\u062A\u0648\u060C \u0623\u0648\u0642\u0641 \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0641\u0648\u0631\u064B\u0627",
      "   \u0648\u0646\u0641\u0651\u0630 \u0637\u0644\u0628\u0648 \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0631\u0628\u0637 \u062F\u0627\u062E\u0644 APEX (\u2699\uFE0F).",
      "",
      "## \u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629 \u0648\u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D",
      "- \u0645\u0641\u0627\u062A\u064A\u062D \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A (\u0632\u064A Gemini) \u0628\u062A\u0641\u0636\u0644 \u0645\u062D\u0644\u064A\u0629 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0633\u060C",
      "  \u0645\u0627 \u0628\u062A\u062A\u0631\u0633\u0644 \u0644\u0644\u0648\u0633\u064A\u0637 \u0648\u0644\u0627 \u0644\u0623\u064A \u062E\u0627\u062F\u0645.",
      "- \u0643\u0644 \u0645\u0633\u062A\u062E\u062F\u0645 \u0635\u0646\u062F\u0648\u0642\u0648 \u0628\u0631\u0627\u0647\u0648 \u0645\u0639\u0632\u0648\u0644\u061B \u0631\u0633\u0627\u064A\u0644\u0643 \u0645\u0627 \u0628\u062A\u0635\u0644 Muse \u0628\u062A\u0627\u0639 \u0632\u0648\u0644 \u062A\u0627\u0646\u064A.",
      "- \u0645\u0646 \u2699\uFE0F \u062A\u0642\u062F\u0631: \u062A\u0635\u062F\u0651\u0631 \u0631\u0633\u0627\u064A\u0644\u0643 JSON\u060C \u062A\u0641\u0635\u0644 \u0627\u0644\u0631\u0628\u0637 \u0641\u0648\u0631\u064B\u0627\u060C \u0623\u0648 \u062A\u062D\u0630\u0641 \u0643\u0644 \u0628\u064A\u0627\u0646\u0627\u062A\u0643",
      "  \u0646\u0647\u0627\u0626\u064A\u064B\u0627 \u0645\u0646 \u0627\u0644\u0648\u0633\u064A\u0637 \u0648\u0627\u0644\u062C\u0647\u0627\u0632.",
      "",
      "## \u0644\u0648 \u062D\u0627\u062C\u0629 \u0648\u0642\u0641\u062A",
      "- \xABFailed to fetch\xBB: \u062D\u062F\u0651\u062B APEX \u0644\u0622\u062E\u0631 \u0646\u0633\u062E\u0629 \u0623\u0648\u0644\u064B\u0627\u060C \u0648\u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0646\u062A \u0648\u0645\u0646 \u0644\u0635\u0642",
      "  \u0627\u0644\u0631\u0627\u0628\u0637 \u0643\u0627\u0645\u0644\u064B\u0627 \u0628\u0640https. \u0627\u0644\u062E\u0627\u0646\u0627\u062A \u0628\u062A\u062A\u062D\u0641\u0638 \u0639\u0646\u062F \u0627\u0644\u0641\u0634\u0644\u060C \u0645\u0627 \u062D\u062A\u0639\u064A\u062F \u0645\u0646 \u0627\u0644\u0635\u0641\u0631.",
      "- \xABrate_limited\xBB: \u0648\u0635\u0644\u062A \u062D\u062F \u0627\u0644\u0625\u0633\u0627\u0621\u0629 \u0627\u0644\u0645\u0624\u0642\u062A (\u062A\u0633\u062C\u064A\u0644\u0627\u062A/\u0631\u0633\u0627\u0626\u0644/\u0645\u0644\u0641\u0627\u062A \u0643\u062A\u064A\u0631\u0629",
      "  \u0641\u064A \u0648\u0642\u062A \u0642\u0635\u064A\u0631)\u061B \u0627\u0646\u062A\u0638\u0631 \u0627\u0644\u0645\u062F\u0629 \u0627\u0644\u0645\u0643\u062A\u0648\u0628\u0629 \u0648\u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A. \u0645\u0627 \u0645\u062D\u062A\u0627\u062C \u0643\u0648\u062F.",
      "- \xABuser_blocked\xBB: \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u062D\u0638\u0648\u0631 \u0644\u0625\u0633\u0627\u0621\u0629 \u0645\u062A\u0643\u0631\u0631\u0629\u061B \u062A\u0648\u0627\u0635\u0644 \u0645\u0639 \u0645\u0634\u0631\u0641 APEX.",
      "- \u0627\u0644\u0631\u062F \u0627\u062A\u0623\u062E\u0631: \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0645\u062D\u0641\u0648\u0638\u0629 \u0641\u064A \u0627\u0644\u0635\u0646\u062F\u0648\u0642 \u0648\u0645\u0627 \u0628\u062A\u0636\u064A\u0639\u061B \u0627\u0644\u062A\u0623\u062E\u064A\u0631 \u0645\u0646 \u0645\u062A\u0627\u0628\u0639\u0629",
      "  Muse \u0644\u0644\u0635\u0646\u062F\u0648\u0642\u060C \u062E\u0644\u064A \u0627\u0644\u062F\u0631\u062F\u0634\u0629 \u0645\u0641\u062A\u0648\u062D\u0629 \u0639\u0634\u0627\u0646 \u0627\u0644\u0641\u062D\u0635 \u0627\u0644\u0633\u0631\u064A\u0639 \u064A\u0634\u062A\u063A\u0644.",
      "- \u0627\u0644\u0635\u0648\u0631\u0629 \u0638\u0647\u0631\u062A \u0635\u0646\u062F\u0648\u0642 \u0623\u0628\u064A\u0636: \u062D\u062F\u0651\u062B APEX\u061B \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0628\u062A\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631\u0629 \u062F\u0627\u062E\u0644",
      "  \u0627\u0644\u0641\u0642\u0627\u0639\u0629 \u0648\u0627\u0644\u0636\u063A\u0637 \u0639\u0644\u064A\u0647\u0627 \u0628\u064A\u0641\u062A\u062D\u0647\u0627 \u0634\u0627\u0634\u0629 \u0643\u0627\u0645\u0644\u0629 \u062F\u0627\u062E\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642.",
      "",
      "## \u0644\u0635\u062D\u0628\u0643 \u0627\u0644\u0639\u0627\u064A\u0632 \u064A\u062F\u062E\u0644 \u0628\u062D\u0633\u0627\u0628\u0648",
      "\u0645\u0627 \u0628\u064A\u062F\u062E\u0644 \u0628\u062D\u0633\u0627\u0628\u0643 \u0625\u0646\u062A\u060C \u0648\u0645\u0627 \u0645\u062D\u062A\u0627\u062C \u0643\u0648\u062F \u0645\u0646 \u0623\u064A \u0632\u0648\u0644. \u064A\u0641\u062A\u062D APEX \u0641\u064A \u062A\u0644\u0641\u0648\u0646\u0648\u060C",
      "\u064A\u0636\u063A\u0637 \u0632\u0631 Muse\u060C \u064A\u0643\u062A\u0628 \u0627\u0633\u0645 Muse \u062D\u0642\u0648\u060C \u064A\u0648\u0627\u0641\u0642 \u0648\u064A\u0631\u0628\u0637\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u064A\u0644\u0635\u0642 \u0627\u0644\u0631\u0645\u0632",
      "\u0648\u0627\u0644\u0634\u0631\u062D \u062F\u0627 \u0644\u0640 Muse \u062D\u0642\u0648 \u0647\u0648. \u0643\u062F\u0627 \u0643\u0644 \u0632\u0648\u0644 \u0648Muse \u062D\u0642\u0648 \u0648\u0635\u0646\u062F\u0648\u0642\u0648 \u0628\u0631\u0627\u0647\u0648\u060C",
      "\u0648\u0627\u0644\u062D\u0635\u0629 \u0645\u0646 \u062D\u0633\u0627\u0628 \u0643\u0644 \u0632\u0648\u0644\u060C \u0648\u0627\u0644\u062D\u062F\u0648\u062F \u0628\u062A\u062D\u0645\u064A \u0627\u0644\u0648\u0633\u064A\u0637 \u0627\u0644\u0645\u0634\u062A\u0631\u0643 \u0645\u0646 \u0627\u0644\u0625\u0633\u0627\u0621\u0629."
    ].join("\n");
  }
  function renderGuide(backFn) {
    pinnedView = true;
    foot.style.display = "none";
    body.textContent = "";
    var f = el("div", "amr-form");
    f.appendChild(el(
      "div",
      "amr-note",
      "\u0634\u0631\u062D \u0627\u0644\u0631\u0628\u0637 \u0627\u0644\u062A\u0641\u0635\u064A\u0644\u064A \u2014 \u0644\u064A\u0643 \u0648\u0644\u0640" + name() + " \u062D\u0642\u0643. \u0627\u0646\u0633\u062E\u0648 \u0623\u0648 \u0634\u0627\u0631\u0643\u0648 \u0623\u0648 \u0646\u0632\u0651\u0644\u0648 \u0645\u0644\u0641. \u0627\u0644\u0631\u0628\u0637 \u0628\u062F\u0648\u0646 \u0643\u0648\u062F \u062F\u0639\u0648\u0629\u061B \u0627\u0644\u0631\u0645\u0632 \u0633\u0631 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0628\u064A\u062A\u0633\u0644\u0645 \u0628\u0631\u0627\u0647\u0648."
    ));
    var ta = el("textarea");
    ta.readOnly = true;
    ta.rows = 18;
    ta.value = connectGuide(cfg && cfg.base, name());
    ta.setAttribute("aria-label", "\u0634\u0631\u062D \u0631\u0628\u0637 APEX \u0628\u0640 Muse \u0628\u0627\u0644\u062A\u0641\u0635\u064A\u0644");
    ta.style.cssText = "width:100%;box-sizing:border-box;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;line-height:1.8;resize:vertical";
    f.appendChild(ta);
    function action(label, cls, fn) {
      var b = el("button", "amr-btn" + (cls ? " " + cls : ""), label);
      b.type = "button";
      b.onclick = fn;
      f.appendChild(b);
      return b;
    }
    action("\u{1F4CB} \u0646\u0633\u062E \u0627\u0644\u0634\u0631\u062D", "primary", function() {
      copyText(ta.value).then(function() {
        renderStatus("\u062A\u0645 \u0646\u0633\u062E \u0627\u0644\u0634\u0631\u062D");
      });
    });
    action("\u{1F517} \u0645\u0634\u0627\u0631\u0643\u0629 \u0627\u0644\u0634\u0631\u062D", "", function() {
      if (navigator.share) navigator.share({ title: "\u0634\u0631\u062D \u0631\u0628\u0637 APEX \u0628\u0640 Muse", text: ta.value }).catch(function() {
      });
      else copyText(ta.value).then(function() {
        renderStatus("\u0646\u064F\u0633\u062E \u0627\u0644\u0634\u0631\u062D \u0644\u0644\u0645\u0634\u0627\u0631\u0643\u0629");
      });
    });
    action("\u2B07\uFE0F \u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0634\u0631\u062D \u0645\u0644\u0641 (.md)", "", function() {
      downloadBlob(new Blob([ta.value], { type: "text/markdown;charset=utf-8" }), "APEX-Muse-Connect-Guide.md");
    });
    action("\u0631\u062C\u0648\u0639", "", backFn || renderChat);
    body.appendChild(f);
    body.scrollTop = 0;
    renderStatus();
  }
  function renderSetup(errText, keep) {
    pinnedView = true;
    foot.style.display = "none";
    body.textContent = "";
    var f = el("div", "amr-form");
    f.appendChild(el(
      "div",
      "amr-note",
      "\u0627\u0631\u0628\u0637 APEX \u0628\u0640Claude \u062D\u0642\u0643 \u0623\u0646\u062A \u0634\u062E\u0635\u064A\u064B\u0627 \u2014 \u0628\u062F\u0648\u0646 \u0643\u0648\u062F \u062F\u0639\u0648\u0629. \u0627\u0644\u0648\u0633\u064A\u0637 \u0635\u0646\u062F\u0648\u0642 \u0631\u0633\u0627\u0626\u0644 \u0641\u0642\u0637: \u0644\u0627 \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0628\u062F\u064A\u0644\u060C \u0648\u0644\u0627 Gemini. \u0627\u0643\u062A\u0628 \u0627\u0633\u0645 Muse \u062D\u0642\u0643\u060C \u0648\u0627\u0641\u0642\u060C \u0648\u0627\u0636\u063A\u0637 \u0631\u0628\u0637."
    ));
    function field(labelText, type, ph, val) {
      var l = el("label", null, labelText);
      var i = el("input");
      i.type = type;
      i.placeholder = ph;
      i.value = val || "";
      i.autocomplete = "off";
      f.append(l, i);
      return i;
    }
    var urlI = field("\u0631\u0627\u0628\u0637 \u0627\u0644\u0648\u0633\u064A\u0637 (\u062C\u0627\u0647\u0632 \u2014 \u0645\u0627 \u0645\u062D\u062A\u0627\u062C \u062A\u063A\u064A\u0631\u0648)", "url", "https://\u2026workers.dev", keep && keep.base || cfg && cfg.base || "https://apex-muse-relay.apex-fariss.workers.dev");
    var nameI = field("\u0627\u0633\u0645 Muse \u062D\u0642\u0643", "text", "\u0633\u0645\u0650\u0651 Muse \u0643\u0645\u0627 \u062A\u0631\u064A\u062F", keep && keep.name || name());
    var consentL = el("label");
    var consent = el("input");
    consent.type = "checkbox";
    consent.checked = !!(keep && keep.consent);
    consentL.append(consent, document.createTextNode(" \u0623\u0648\u0627\u0641\u0642 \u0635\u0631\u0627\u062D\u0629 \u0639\u0644\u0649 \u0631\u0628\u0637 APEX \u0628\u0635\u0646\u062F\u0648\u0642 \u0631\u0633\u0627\u0626\u0644 Muse \u062D\u0642\u064A\u060C \u0648\u0623\u0641\u0647\u0645 \u0623\u0646 \u0627\u0644\u0631\u062F \u064A\u0623\u062A\u064A \u0639\u0646\u062F \u0645\u062A\u0627\u0628\u0639\u062A\u0647 \u0644\u0644\u0635\u0646\u062F\u0648\u0642 \u0648\u0644\u064A\u0633 \u0641\u0648\u0631\u064A\u064B\u0627 \u0645\u0636\u0645\u0648\u0646\u064B\u0627."));
    f.appendChild(consentL);
    if (errText) f.appendChild(el("div", "amr-err", errText));
    var go = el("button", "amr-btn primary", "\u0631\u0628\u0637");
    go.type = "button";
    go.onclick = function() {
      var base = normalizeBase(urlI.value);
      var keep2 = { base: urlI.value, name: nameI.value, consent: consent.checked };
      if (!base) return renderSetup("\u0631\u0627\u0628\u0637 \u0627\u0644\u0648\u0633\u064A\u0637 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u2014 \u064A\u0644\u0632\u0645 https.", keep2);
      if (!consent.checked) return renderSetup("\u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u0627\u0644\u0635\u0631\u064A\u062D\u0629 \u0645\u0637\u0644\u0648\u0628\u0629 \u0644\u0644\u0631\u0628\u0637.", keep2);
      go.disabled = true;
      go.textContent = "\u062C\u0627\u0631\u064D \u0627\u0644\u0631\u0628\u0637\u2026";
      cfg = { base, token: null, name: cleanName(nameI.value) };
      call("/v1/register", { method: "POST", body: { consent: true, muse_name: cfg.name } }).then(function(j) {
        cfg.token = j.apex_token;
        cfg.name = cleanName(j.muse_name || cfg.name);
        save(CFG_KEY, cfg);
        renderLinked(j.muse_token);
      }).catch(function(e) {
        cfg = null;
        renderSetup("\u0641\u0634\u0644 \u0627\u0644\u0631\u0628\u0637: " + (e.message === "rate_limited" ? "\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0643\u062A\u064A\u0631\u0629 \u0645\u0646 \u0634\u0628\u0643\u062A\u0643 \u0641\u064A \u0648\u0642\u062A \u0642\u0635\u064A\u0631 \u2014 \u0627\u0646\u062A\u0638\u0631 \u0634\u0648\u064A\u0629 \u0648\u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A" : e.message === "ip_blocked" ? "\u0634\u0628\u0643\u062A\u0643 \u0645\u062D\u0638\u0648\u0631\u0629 \u0645\u0624\u0642\u062A\u064B\u0627 \u0644\u0643\u062B\u0631\u0629 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u2014 \u062D\u0627\u0648\u0644 \u0628\u0639\u062F \u0633\u0627\u0639\u0629" : e.message), keep2);
      });
    };
    f.appendChild(go);
    /* v5.389 FRIEND SHARING: friend enters host's one-time code; own
       account/mailbox, answered by host's Muse on the shared quota with
       the SAME limits as the host, no expiry. Privacy both ways. */
    f.appendChild(el('div', 'amr-note',
      '🤝 عندك كود مشاركة صديق؟ ادخله هنا: حسابك منفصل وخصوصيتك محفوظة، ورسائلك يرد عليها Muse صديقك من حصته المشتركة وبنفس حدوده، بلا انتهاء.'));
    var famI = field('كود مشاركة الصديق', 'text', 'XXXX-XXXX', '');
    var famGo = el('button', 'amr-btn', 'دخول بمشاركة الصديق'); famGo.type = 'button';
    famGo.onclick = function () {
      var base = normalizeBase(urlI.value);
      if (!base) return renderSetup('رابط الوسيط غير صالح — يلزم https.', keep);
      if (!consent.checked) return renderSetup('علّم على الموافقة الصريحة أولًا.', keep);
      famGo.disabled = true; famGo.textContent = 'جارٍ الدخول…';
      cfg = { base: base, token: null, name: 'Muse' };
      call('/v1/family/redeem', { method: 'POST', body: { consent: true, code: famI.value } })
        .then(function (j) {
          cfg.token = j.apex_token; cfg.name = 'Muse'; cfg.family_member = true; cfg.family_label = j.label || 'صديق';
          save(CFG_KEY, cfg); renderChat(); refreshInbox();
        })
        .catch(function (e) { cfg = null; renderSetup('فشل الدخول: ' + (e.message_ar || e.message), keep); });
    };
    f.appendChild(famGo);
    var guideBtn = el("button", "amr-btn", "\u{1F4D6} \u0634\u0631\u062D \u0627\u0644\u0631\u0628\u0637 \u0627\u0644\u062A\u0641\u0635\u064A\u0644\u064A (\u0646\u0633\u062E/\u0645\u0634\u0627\u0631\u0643\u0629)");
    guideBtn.type = "button";
    guideBtn.onclick = function() {
      renderGuide(function() {
        renderSetup(errText, { base: urlI.value, name: nameI.value, consent: consent.checked });
      });
    };
    f.appendChild(guideBtn);
    body.appendChild(f);
    renderStatus();
  }
  function renderLinked(museToken) {
    pinnedView = true;
    foot.style.display = "none";
    body.textContent = "";
    var f = el("div", "amr-form");
    f.appendChild(el(
      "div",
      "amr-note",
      "\u062A\u0645 \u0627\u0644\u0631\u0628\u0637. \u0627\u0646\u0633\u062E \u0631\u0645\u0632 Muse \u0627\u0644\u062A\u0627\u0644\u064A \u0648\u0627\u0644\u0635\u0642\u0647 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0641\u064A Muse \u062D\u0642\u0643 \u0645\u0639 \u0637\u0644\u0628 \u0645\u0631\u0627\u0642\u0628\u0629 \u0635\u0646\u062F\u0648\u0642\u0643 \u0648\u0627\u0644\u0631\u062F \u0645\u0646\u0647. \u0644\u0646 \u064A\u064F\u062D\u0641\u0638 \u0627\u0644\u0631\u0645\u0632 \u0647\u0646\u0627 \u0648\u0644\u0646 \u064A\u0638\u0647\u0631 \u0645\u062C\u062F\u062F\u064B\u0627."
    ));
    var ta = el("textarea");
    ta.readOnly = true;
    ta.rows = 3;
    ta.value = "\u0627\u0631\u0628\u0637\u0646\u064A \u0628\u0640APEX: \u0631\u0627\u0642\u0628 \u0635\u0646\u062F\u0648\u0642\u064A \u0639\u0644\u0649 " + cfg.base + "/v1/muse/claim \u0628\u0631\u0645\u0632\u064A " + museToken + " \u0648\u0631\u062F \u0639\u0644\u0649 \u0643\u0644 \u0631\u0633\u0627\u0644\u0629 \u0639\u0628\u0631 /v1/muse/reply \u0648\u062D\u062F\u0651\u062B \u0627\u0633\u0645\u064A (" + name() + ") \u0628\u0640/v1/muse/heartbeat";
    ta.style.cssText = "width:100%;box-sizing:border-box;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit";
    var copy = el("button", "amr-btn", "\u0646\u0633\u062E");
    copy.type = "button";
    copy.onclick = function() {
      ta.select();
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value);
      copy.textContent = "\u062A\u0645 \u0627\u0644\u0646\u0633\u062E";
    };
    var done = el("button", "amr-btn primary", "\u062A\u0645 \u2014 \u0627\u0641\u062A\u062D \u0627\u0644\u062F\u0631\u062F\u0634\u0629");
    done.type = "button";
    done.onclick = function() {
      renderChat();
      refreshInbox();
    };
    var guideBtn2 = el("button", "amr-btn", "\u{1F4D6} \u0634\u0631\u062D \u0627\u0644\u0631\u0628\u0637 \u0627\u0644\u062A\u0641\u0635\u064A\u0644\u064A (\u0627\u0646\u0633\u062E\u0648 \u0645\u0639 \u0627\u0644\u0631\u0645\u0632 \u0644\u0640" + name() + ")");
    guideBtn2.type = "button";
    guideBtn2.onclick = function() {
      renderGuide(function() {
        renderLinked(museToken);
      });
    };
    f.append(ta, copy, guideBtn2, done);
    body.appendChild(f);
    renderStatus();
  }
  function renderSettings() {
    pinnedView = true;
    foot.style.display = "none";
    body.textContent = "";
    var f = el("div", "amr-form");
    f.appendChild(el("div", "amr-note", "\u0627\u0644\u0648\u0633\u064A\u0637: " + (cfg ? cfg.base : "\u2014") + " \xB7 \u0627\u0644\u0627\u0633\u0645: " + name()));
    function action(label, cls, fn) {
      var b = el("button", "amr-btn" + (cls ? " " + cls : ""), label);
      b.type = "button";
      b.onclick = fn;
      f.appendChild(b);
      return b;
    }
    action("\u{1F4D6} \u0634\u0631\u062D \u0627\u0644\u0631\u0628\u0637 \u0627\u0644\u062A\u0641\u0635\u064A\u0644\u064A (\u0646\u0633\u062E/\u0645\u0634\u0627\u0631\u0643\u0629)", "", function() {
      renderGuide(renderSettings);
    });
    [
      ["muse", "\u{1F5BC} \u0635\u0648\u0631\u0629 \u0623\u0641\u0627\u062A\u0627\u0631 " + name() + " \u0645\u0646 \u0627\u0644\u0645\u0639\u0631\u0636", name().charAt(0) || "M", avatarGradient(name())],
      ["gemini", "\u{1F5BC} \u0635\u0648\u0631\u0629 \u0623\u0641\u0627\u062A\u0627\u0631 Gemini \u0645\u0646 \u0627\u0644\u0645\u0639\u0631\u0636", "\u2726", "linear-gradient(145deg,#4285F4,#9B72CB,#D96570)"]
    ].forEach(function(row) {
      var wrap = el("div", "amr-ava-row");
      var prev = el("span", "amr-ava-prev", row[2]);
      applyAvatar(prev, row[0], row[2], row[3]);
      var pick = el("button", "amr-btn", row[1]);
      pick.type = "button";
      pick.style.flex = "1";
      pick.onclick = function() {
        pickAvatar(row[0], renderSettings);
      };
      wrap.append(prev, pick);
      if (avatarPhoto(row[0])) {
        var rm = el("button", "amr-btn danger", "\u0625\u0632\u0627\u0644\u0629");
        rm.type = "button";
        rm.onclick = function() {
          saveAvatar(row[0], null);
          renderStatus("\u0623\u064F\u0632\u064A\u0644\u062A \u0635\u0648\u0631\u0629 \u0627\u0644\u0623\u0641\u0627\u062A\u0627\u0631");
          renderSettings();
        };
        wrap.appendChild(rm);
      }
      f.appendChild(wrap);
    });
    /* v5.389 FRIEND SHARING management */
    if (cfg && cfg.family_member) {
      f.appendChild(el('div', 'amr-note',
        '🤝 أنت داخل بمشاركة صديق: رسائلك يرد عليها Muse صديقك من حصته المشتركة وبنفس حدوده، بلا انتهاء. حسابك منفصل: لا ترى رسائله ولا ملفاته، وهو لا يرى محتوى رسائلك — عدّاد استعمال فقط عنده.'));
    } else if (cfg && cfg.token) {
      var famBox = el('div', 'amr-form');
      famBox.appendChild(el('div', 'amr-note',
        '🤝 مشاركة صديق: ولّد كودًا لمرة واحدة وشاركه مع صديقك. حسابه منفصل وخصوصيتكما محفوظة، ويستعمل حصتك المشتركة بنفس حدودك تمامًا وبلا انتهاء؛ استهلاكه ينقص المتاح لك. ترى عدّاد استعماله فقط، لا محتوى رسائله، وتقدر توقفه فورًا.'));
      var famList = el('div', 'amr-form'); famBox.appendChild(famList);
      var famMsg = el('div', 'amr-note', ''); famBox.appendChild(famMsg);
      function famRefresh() {
        call('/v1/family/list').then(function (j) {
          famList.textContent = '';
          (j.members || []).forEach(function (m) {
            var row = el('div', 'amr-librow');
            var mid = el('span');
            mid.append(el('div', null, '🤝 ' + (m.label || 'صديق') + (m.revoked ? ' — موقوف' : '')),
              el('div', 'amr-note', 'اليوم: ' + m.msgs_today + ' رسالة · ' + m.gens_today + ' توليد · ' + formatSize(m.bytes_today) + ' ملفات'));
            var btn = el('button', 'amr-btn' + (m.revoked ? '' : ' danger'), m.revoked ? 'إعادة تفعيل' : 'إيقاف فوري');
            btn.type = 'button';
            btn.onclick = function () {
              if (!m.revoked && !confirm('إيقاف مشاركة صديقك فورًا؟ تتوقف رسائله الجديدة وتبقى القديمة عنده.')) return;
              call('/v1/family/revoke', { method: 'POST', body: { member_id: m.member_id, revoked: !m.revoked } })
                .then(famRefresh).catch(function () { famMsg.textContent = 'فشل — حاول تاني.'; });
            };
            row.append(mid, btn); famList.appendChild(row);
          });
          if (!(j.members || []).length) famList.appendChild(el('div', 'amr-note', 'لا مشاركة صديق بعد.'));
          if (j.pending_invites) famList.appendChild(el('div', 'amr-note', 'أكواد مولّدة لم تُستعمل بعد: ' + j.pending_invites));
        }).catch(function () { famMsg.textContent = 'تعذّر جلب عدّاد المشاركة — تأكد من النت.'; });
      }
      var famInvite = el('button', 'amr-btn primary', '🤝 توليد كود مشاركة لصديق'); famInvite.type = 'button';
      famInvite.onclick = function () {
        famInvite.disabled = true;
        call('/v1/family/invite', { method: 'POST', body: { label: 'صديق' } }).then(function (j) {
          famMsg.textContent = '';
          var ta = el('textarea'); ta.readOnly = true; ta.rows = 3;
          ta.value = 'كود مشاركة صديق في APEX: ' + j.code + '\nافتح APEX ← زر Muse ← إعدادات الربط/الربط ← «كود مشاركة الصديق» والصقه. الكود لمرة واحدة وينتهي بعد 48 ساعة إن لم يُستعمل.';
          ta.style.cssText = 'width:100%;box-sizing:border-box;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit';
          var copy = el('button', 'amr-btn', 'نسخ الكود'); copy.type = 'button';
          copy.onclick = function () { ta.select(); if (navigator.clipboard) navigator.clipboard.writeText(ta.value); copy.textContent = 'تم النسخ'; };
          famBox.append(ta, copy); famInvite.disabled = false; famRefresh();
        }).catch(function (e) { famInvite.disabled = false; famMsg.textContent = 'فشل توليد الكود: ' + (e.message_ar || e.message); });
      };
      famBox.appendChild(famInvite);
      f.appendChild(famBox);
      famRefresh();
    }
    action("\u{1F4C1} \u0648\u0633\u0627\u0626\u0637\u064A \u2014 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 (\u062A\u0634\u062A\u063A\u0644 \u0623\u0648\u0641\u0644\u0627\u064A\u0646)", "", renderMediaLibrary);
    action("\u062A\u0635\u062F\u064A\u0631 \u0631\u0633\u0627\u0626\u0644\u064A (JSON)", "", function() {
      call("/v1/export").then(function(j) {
        downloadBlob(new Blob([JSON.stringify(j, null, 2)], { type: "application/json" }), "apex-muse-export.json");
      }).catch(function() {
        renderStatus("\u0641\u0634\u0644 \u0627\u0644\u062A\u0635\u062F\u064A\u0631");
      });
    });
    action("\u0641\u0635\u0644 \u0627\u0644\u0631\u0628\u0637 \u0641\u0648\u0631\u064B\u0627", "danger", function() {
      if (!confirm("\u0641\u0635\u0644 \u0627\u0644\u0631\u0628\u0637\u061F \u062A\u062A\u0648\u0642\u0641 \u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u0641\u0648\u0631\u064B\u0627 \u0648\u064A\u0628\u0642\u0649 \u062A\u0627\u0631\u064A\u062E\u0643 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645 \u062D\u062A\u0649 \u0627\u0644\u062D\u0630\u0641.")) return;
      call("/v1/unlink", { method: "POST", body: {} }).catch(function() {
      }).then(function() {
        cfg = null;
        outbox = [];
        save(CFG_KEY, null);
        save(OUT_KEY, []);
        pinnedView = false;
        render();
      });
    });
    action("\u062D\u0630\u0641 \u0643\u0644 \u0628\u064A\u0627\u0646\u0627\u062A\u064A \u0646\u0647\u0627\u0626\u064A\u064B\u0627", "danger", function() {
      if (!confirm("\u062D\u0630\u0641 \u0646\u0647\u0627\u0626\u064A \u0644\u0643\u0644 \u0631\u0633\u0627\u0626\u0644\u0643 \u0648\u0631\u0628\u0637\u0643 \u0645\u0646 \u0627\u0644\u0648\u0633\u064A\u0637 \u0648\u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632\u061F \u0644\u0627 \u062A\u0631\u0627\u062C\u0639.")) return;
      call("/v1/me", { method: "DELETE" }).catch(function() {
      }).then(function() {
        cfg = null;
        outbox = [];
        msgs = [];
        [CFG_KEY, OUT_KEY, MSG_KEY, SEEN_KEY, AVA_KEY].forEach(function(k) {
          try {
            localStorage.removeItem(k);
          } catch (e) {
          }
        });
        ["uploads", "media", "dlchunks"].forEach(function(store) {
          tAll(store).then(function(recs) {
            (recs || []).forEach(function(r) {
              tDel(store, r.client_id || r.id || r.key);
            });
          }).catch(function() {
          });
        });
        mediaCache = {};
        pinnedView = false;
        render();
      });
    });
    action("\u0631\u062C\u0648\u0639 \u0644\u0644\u062F\u0631\u062F\u0634\u0629", "", renderChat);
    body.appendChild(f);
  }
  function renderMediaLibrary() {
    pinnedView = true;
    foot.style.display = "none";
    body.textContent = "";
    var f = el("div", "amr-form");
    f.appendChild(el(
      "div",
      "amr-note",
      "\u0648\u0633\u0627\u0626\u0637\u064A: \u0643\u0644 \u0645\u0644\u0641 \u0648\u0635\u0644\u0643 \u0645\u0646 " + name() + " \u0623\u0648 \u0631\u0633\u0644\u062A\u0648 \u0628\u064A\u062A\u062D\u0641\u0638 \u0647\u0646\u0627 \u0648\u0641\u064A \u0645\u0643\u062A\u0628\u0629 APEX \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0648\u0628\u064A\u0634\u062A\u063A\u0644 \u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u062F\u0627\u062E\u0644 APEX."
    ));
    var list = el("div", "amr-form");
    f.appendChild(list);
    var back = el("button", "amr-btn", "\u0631\u062C\u0648\u0639 \u0644\u0644\u062F\u0631\u062F\u0634\u0629");
    back.type = "button";
    back.onclick = renderChat;
    f.appendChild(back);
    body.appendChild(f);
    renderStatus("\u062C\u0627\u0631\u064D \u0642\u0631\u0627\u0621\u0629 \u0648\u0633\u0627\u0626\u0637\u064A\u2026");
    tAll("media").then(function(recs) {
      recs = (recs || []).sort(function(a, b) {
        return (b.ts || 0) - (a.ts || 0);
      });
      renderStatus(recs.length ? recs.length + " \u0645\u0644\u0641 \u0641\u064A \u0648\u0633\u0627\u0626\u0637\u064A" : "\u0648\u0633\u0627\u0626\u0637\u064A \u0641\u0627\u0636\u064A\u0629 \u0644\u0633\u0647");
      if (!recs.length) list.appendChild(el("div", "amr-note", "\u0644\u0627 \u0648\u0633\u0627\u0626\u0637 \u0628\u0639\u062F \u2014 \u0627\u0637\u0644\u0628 \u0645\u0646 " + name() + " \u0641\u064A\u062F\u064A\u0648 \u0623\u0648 \u0645\u0644\u0641 \u0648\u062D\u064A\u062A\u062D\u0641\u0638 \u0647\u0646\u0627."));
      recs.forEach(function(rec) {
        cacheMedia(rec);
        var row = el("div", "amr-librow");
        var kind = mediaKind(rec.mime, rec.name);
        var mid = el("span");
        mid.append(
          el("div", null, (kind === "video" ? "\u{1F3AC} " : kind === "audio" ? "\u{1F3B5} " : kind === "image" ? "\u{1F5BC}\uFE0F " : "\u{1F4C4} ") + rec.name),
          el("div", "amr-note", formatSize(rec.size) + " \xB7 " + new Date(rec.ts).toLocaleString())
        );
        var play = el("button", "amr-btn primary", "\u062A\u0634\u063A\u064A\u0644");
        play.type = "button";
        play.onclick = function() {
          openViewer({ url: mediaCache[rec.id].url, blob: rec.blob, name: rec.name, mime: rec.mime, size: rec.size });
        };
        var del = el("button", "amr-btn danger", "\u062D\u0630\u0641");
        del.type = "button";
        del.onclick = function() {
          if (!confirm("\u062D\u0630\u0641 " + rec.name + " \u0645\u0646 \u0648\u0633\u0627\u0626\u0637\u064A \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643\u061F")) return;
          tDel("media", rec.id).then(function() {
            delete mediaCache[rec.id];
            renderMediaLibrary();
          });
        };
        row.append(mid, play, del);
        list.appendChild(row);
      });
    }).catch(function() {
      renderStatus("\u062A\u0639\u0630\u0651\u0631\u062A \u0642\u0631\u0627\u0621\u0629 \u0648\u0633\u0627\u0626\u0637\u064A");
    });
  }
  function base64Blob(b64, mime) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], mime ? { type: mime } : void 0);
  }
  function downloadBlob(blob, filename) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() {
      URL.revokeObjectURL(a.href);
    }, 4e3);
  }
  function renderChips() {
    chipBar.textContent = "";
    chipBar.style.display = pendingFiles.length ? "flex" : "none";
    pendingFiles.forEach(function(f, i) {
      var chip = el("span", "amr-chip");
      if (f.type && f.type.indexOf("image/") === 0) {
        var th = el("img");
        th.alt = "";
        th.src = URL.createObjectURL(f);
        chip.appendChild(th);
      } else chip.appendChild(el("span", null, mediaKind(f.type, f.name) === "video" ? "\u{1F3AC}" : mediaKind(f.type, f.name) === "audio" ? "\u{1F3B5}" : mediaKind(f.type, f.name) === "pdf" ? "\u{1F4D5}" : "\u{1F4C4}"));
      chip.appendChild(el("span", null, f.name + " \xB7 " + formatSize(f.size)));
      var x = el("button", null, "\u2715");
      x.type = "button";
      x.setAttribute("aria-label", "\u0625\u0632\u0627\u0644\u0629 " + f.name);
      x.onclick = function() {
        pendingFiles.splice(i, 1);
        renderChips();
      };
      chip.appendChild(x);
      chipBar.appendChild(chip);
    });
    if (pendingFiles.length) {
      var total = pendingFiles.reduce(function(a, f) {
        return a + f.size;
      }, 0);
      chipBar.appendChild(el("span", "amr-chip", pendingFiles.length + " \u0645\u0644\u0641 \xB7 " + formatSize(total)));
    }
  }
  function addFiles(list) {
    var added = 0, rejected = [];
    Array.prototype.forEach.call(list || [], function(f) {
      if (!f) return;
      if (f.size > MAX_FILE) {
        rejected.push(f.name + " \u0623\u0643\u0628\u0631 \u0645\u0646 100MB");
        return;
      }
      if (pendingFiles.length >= 10) {
        rejected.push("\u0627\u0644\u062D\u062F 10 \u0645\u0644\u0641\u0627\u062A \u0641\u064A \u0627\u0644\u0645\u0631\u0629");
        return;
      }
      pendingFiles.push(f);
      added++;
    });
    renderChips();
    if (rejected.length) renderStatus("\u0645\u0627 \u0627\u062A\u0636\u0627\u0641: " + rejected.join("\u060C "));
    else if (added) renderStatus("\u0627\u062A\u0636\u0627\u0641 " + added + " \u0645\u0644\u0641 \u2014 \u0627\u0636\u063A\u0637 \u0625\u0631\u0633\u0627\u0644");
    return added;
  }
  function idbAll(store) {
    return new Promise(function(resolve) {
      var req = indexedDB.open("fariss-uni");
      req.onerror = function() {
        resolve([]);
      };
      req.onsuccess = function() {
        var db = req.result;
        if (!db.objectStoreNames.contains(store)) {
          resolve([]);
          return;
        }
        var rq = db.transaction(store, "readonly").objectStore(store).getAll();
        rq.onsuccess = function() {
          resolve(rq.result || []);
        };
        rq.onerror = function() {
          resolve([]);
        };
      };
    });
  }
  function idbGet(store, id) {
    return new Promise(function(resolve) {
      var req = indexedDB.open("fariss-uni");
      req.onerror = function() {
        resolve(null);
      };
      req.onsuccess = function() {
        var db = req.result;
        if (!db.objectStoreNames.contains(store)) {
          resolve(null);
          return;
        }
        var rq = db.transaction(store, "readonly").objectStore(store).get(id);
        rq.onsuccess = function() {
          resolve(rq.result || null);
        };
        rq.onerror = function() {
          resolve(null);
        };
      };
    });
  }
  function renderLibraryPicker() {
    pinnedView = true;
    foot.style.display = "none";
    chipBar.style.display = "none";
    body.textContent = "";
    var f = el("div", "amr-form");
    f.appendChild(el("div", "amr-note", "\u0627\u062E\u062A\u0631 \u0645\u0644\u0641\u0627\u062A \u0645\u0646 \u0645\u0643\u062A\u0628\u0629 APEX \u0646\u0641\u0633\u0647\u0627 \u2014 \u062A\u0642\u062F\u0631 \u062A\u062E\u062A\u0627\u0631 \u0639\u062F\u0629 \u0645\u0644\u0641\u0627\u062A \u0633\u0648\u0627\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u062A\u0631\u062C\u0639 \u0644\u0644\u062F\u0631\u062F\u0634\u0629 \u0648\u062A\u0631\u0633\u0644\u0647\u0627."));
    var search = el("input");
    search.type = "text";
    search.placeholder = "\u0627\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629\u2026";
    search.style.cssText = "width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid var(--border,#ccc);border-radius:12px;padding:10px;font:inherit;background:inherit;color:inherit";
    var list = el("div", "amr-form");
    var chosen = {};
    f.append(search, list);
    var add = el("button", "amr-btn primary", "\u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631 \u0644\u0644\u062F\u0631\u062F\u0634\u0629");
    add.type = "button";
    var back = el("button", "amr-btn", "\u0631\u062C\u0648\u0639 \u0644\u0644\u062F\u0631\u062F\u0634\u0629");
    back.type = "button";
    back.onclick = function() {
      renderChat();
      renderChips();
    };
    f.append(add, back);
    body.appendChild(f);
    renderStatus("\u062C\u0627\u0631\u064D \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0645\u0643\u062A\u0628\u0629\u2026");
    idbAll("documents").then(function(docs) {
      docs = docs.filter(function(d) {
        return d && d.blobId;
      }).sort(function(a, b) {
        return String(a.name || "").localeCompare(String(b.name || ""), "ar");
      });
      renderStatus(docs.length ? docs.length + " \u0645\u0644\u0641 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629" : "\u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0641\u0627\u0636\u064A\u0629");
      function draw() {
        list.textContent = "";
        var q = search.value.trim().toLowerCase();
        docs.filter(function(d) {
          return !q || String(d.name || "").toLowerCase().indexOf(q) >= 0;
        }).slice(0, 200).forEach(function(d) {
          var row = el("label", "amr-librow");
          var cb = el("input");
          cb.type = "checkbox";
          cb.checked = !!chosen[d.id];
          cb.onchange = function() {
            chosen[d.id] = cb.checked ? d : null;
            if (!cb.checked) delete chosen[d.id];
          };
          var mid = el("span");
          mid.append(
            el("div", null, d.name || "\u0628\u062F\u0648\u0646 \u0627\u0633\u0645"),
            el("div", "amr-note", (d.kind || "\u0645\u0644\u0641") + (d.size ? " \xB7 " + formatSize(d.size) : ""))
          );
          row.append(cb, mid);
          list.appendChild(row);
        });
        if (!list.children.length) list.appendChild(el("div", "amr-note", "\u0644\u0627 \u0646\u062A\u0627\u0626\u062C."));
      }
      search.oninput = draw;
      draw();
      add.onclick = function() {
        var sel = Object.keys(chosen).map(function(k) {
          return chosen[k];
        });
        if (!sel.length) {
          renderStatus("\u0627\u062E\u062A\u0631 \u0645\u0644\u0641\u064B\u0627 \u0648\u0627\u062D\u062F\u064B\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644");
          return;
        }
        add.disabled = true;
        add.textContent = "\u062C\u0627\u0631\u064D \u0627\u0644\u0625\u0636\u0627\u0641\u0629\u2026";
        Promise.all(sel.map(function(d) {
          return idbGet("blobs", d.blobId).then(function(rec) {
            var blob = rec && (rec.blob || rec);
            if (!blob || typeof blob.size !== "number") return null;
            return new File([blob], d.name || "apex-library-file", { type: blob.type || d.mime || "" });
          });
        })).then(function(files) {
          var ok = files.filter(Boolean);
          addFiles(ok);
          renderChat();
          renderChips();
          if (ok.length < sel.length) renderStatus("\u0627\u062A\u0636\u0627\u0641 " + ok.length + " \u0645\u0646 " + sel.length + " \u2014 \u0627\u0644\u0628\u0627\u0642\u064A \u0645\u0644\u0641\u0647 \u0645\u0641\u0642\u0648\u062F \u0645\u0646 \u0627\u0644\u062A\u062E\u0632\u064A\u0646");
        });
      };
    });
  }
  function compressImage(file) {
    if (!file.type || file.type.indexOf("image/") !== 0 || file.type === "image/gif" || file.size <= 900 * 1024)
      return Promise.resolve(file);
    return new Promise(function(resolve) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function() {
        try {
          var scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement("canvas");
          c.width = Math.round(img.naturalWidth * scale);
          c.height = Math.round(img.naturalHeight * scale);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function(b) {
            URL.revokeObjectURL(url);
            resolve(b && b.size < file.size ? new File([b], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : file);
          }, "image/jpeg", 0.82);
        } catch (e) {
          URL.revokeObjectURL(url);
          resolve(file);
        }
      };
      img.onerror = function() {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  }
  function fileToB64(file) {
    return compressImage(file).then(function(f) {
      return new Promise(function(resolve, reject) {
        var r = new FileReader();
        r.onload = function() {
          resolve({ file: f, b64: String(r.result).split(",")[1] || "" });
        };
        r.onerror = function() {
          reject(new Error("\u062A\u0639\u0630\u0651\u0631\u062A \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0645\u0644\u0641 " + f.name));
        };
        r.readAsDataURL(f);
      });
    });
  }
  var sending = false;
  function send() {
    if (sending) return;
    var text = input.value.trim();
    if (!text && !pendingFiles.length) return;
    if (text.length > MAX_TEXT) {
      renderStatus("\u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0623\u0637\u0648\u0644 \u0645\u0646 20000 \u062D\u0631\u0641");
      return;
    }
    if (!configured()) {
      renderSetup();
      return;
    }
    sending = true;
    sendBtn.disabled = true;
    sendBtn.setAttribute("aria-label", "\u062C\u0627\u0631\u064D \u0627\u0644\u0625\u0631\u0633\u0627\u0644");
    var files = pendingFiles.slice();
    var totalBytes = files.reduce(function(a, f) {
      return a + f.size;
    }, 0);
    function done() {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.setAttribute("aria-label", "\u0625\u0631\u0633\u0627\u0644");
    }
    if (!files.length) {
      var m0 = {
        client_id: crypto.randomUUID ? crypto.randomUUID() : "c" + Date.now() + Math.random(),
        text,
        ts: Date.now(),
        quote: quoteCtx || null,
        state: "queued_offline"
      };
      msgs.push(m0);
      saveMsgs();
      render();
      postMessage(m0).then(function() {
        m0.state = "pending";
      }).catch(function() {
        outbox.push(m0);
        save(OUT_KEY, outbox);
        renderStatus("\u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u2014 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0641\u064A \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643");
      }).then(function() {
        input.value = "";
        autoGrow();
        quoteCtx = null;
        renderQuoteBar();
        saveMsgs();
        render();
        done();
        refreshInbox();
        schedulePoll();
      });
      return;
    }
    var jobsP = files.reduce(function(p, file, i) {
      return p.then(function(jobs) {
        return compressImage(file).then(function(f) {
          var m = {
            client_id: crypto.randomUUID ? crypto.randomUUID() : "c" + Date.now() + Math.random() + i,
            text: i === 0 && text ? text : "(\u0645\u0644\u0641)",
            ts: Date.now(),
            quote: i === 0 ? quoteCtx || null : null,
            state: "queued_offline",
            attachment_name: f.name,
            attachment_mime: f.type || null,
            attachment_size: f.size,
            att_parts: uploadParts(f.size),
            att_has_b64: true
          };
          msgs.push(m);
          var job = {
            client_id: m.client_id,
            text: m.text,
            name: f.name,
            mime: f.type || null,
            size: f.size,
            parts: uploadParts(f.size),
            blob: f,
            sent: [],
            ts: Date.now(),
            quote: m.quote || null
          };
          jobs.push(job);
          return fileFingerprint(f).then(function(sha) {
            job.sha = sha;
            return tPut("uploads", job);
          }).then(function() {
            return jobs;
          });
        });
      });
    }, Promise.resolve([]));
    jobsP.then(function(jobs) {
      input.value = "";
      autoGrow();
      pendingFiles = [];
      quoteCtx = null;
      renderQuoteBar();
      renderChips();
      saveMsgs();
      render();
      done();
      if (totalBytes > 10 * 1024 * 1024)
        renderStatus("\u0631\u0641\u0639 " + formatSize(totalBytes) + " \u2014 \u0628\u064A\u0633\u062A\u0647\u0644\u0643 \u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0646\u0641\u0633 \u0627\u0644\u062D\u062C\u0645 \u062A\u0642\u0631\u064A\u0628\u064B\u0627\u060C \u0648\u0628\u064A\u0643\u0645\u0644 \u0644\u0648 \u0627\u0644\u0646\u062A \u0642\u0637\u0639");
      return jobs.reduce(function(p, job) {
        return p.then(function() {
          return runUpload(job);
        });
      }, Promise.resolve());
    }).catch(function(e) {
      done();
      renderStatus("\u062A\u0639\u0630\u0651\u0631 \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0645\u0644\u0641: " + (e.message || e) + " \u2014 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0644\u0633\u0647 \u0645\u062E\u062A\u0627\u0631\u0629\u060C \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A");
    });
  }
  function applySearch(jump) {
    searchHits = [];
    var q = searchQuery.trim().toLowerCase();
    Array.prototype.forEach.call(body.querySelectorAll(".amr-m"), function(node) {
      node.classList.remove("hit");
      if (q && node.textContent.toLowerCase().indexOf(q) >= 0) searchHits.push(node);
    });
    searchCount.textContent = q ? searchHits.length ? Math.max(searchIdx, 0) + 1 + "/" + searchHits.length : "\u0644\u0627 \u0646\u062A\u0627\u0626\u062C" : "";
    if (jump && searchHits.length) {
      searchIdx = (searchIdx % searchHits.length + searchHits.length) % searchHits.length;
      searchHits[searchIdx].classList.add("hit");
      searchHits[searchIdx].scrollIntoView({ block: "center" });
      searchCount.textContent = searchIdx + 1 + "/" + searchHits.length;
    }
  }
  searchBtn.onclick = function() {
    var show = searchBar.style.display === "none";
    searchBar.style.display = show ? "flex" : "none";
    if (show) searchInput.focus();
    else {
      searchQuery = "";
      searchInput.value = "";
      searchIdx = -1;
      applySearch(false);
    }
  };
  searchInput.addEventListener("input", function() {
    searchQuery = searchInput.value;
    searchIdx = 0;
    applySearch(true);
  });
  searchNext.onclick = function() {
    searchIdx++;
    applySearch(true);
  };
  searchPrev.onclick = function() {
    searchIdx--;
    applySearch(true);
  };
  searchClose.onclick = function() {
    searchBtn.onclick();
  };
  function fitViewport() {
    if (!window.visualViewport) return;
    var vv = window.visualViewport;
    var h = Math.round(vv.height), top = Math.round(vv.offsetTop);
    if (fitViewport._h === h && fitViewport._top === top) return;
    fitViewport._h = h;
    fitViewport._top = top;
    sheet.style.height = h + "px";
    sheet.style.transform = top ? "translateY(" + top + "px)" : "";
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fitViewport);
    window.visualViewport.addEventListener("scroll", fitViewport);
  }
  function open() {
    panel.classList.add("open");
    save(SEEN_KEY, Date.now());
    pinnedView = false;
    render();
    renderChips();
    pollFailures = 0;
    flushOutbox().then(function() {
      return resumeUploads();
    }).then(function() {
      return refreshInbox();
    });
    schedulePoll();
    if (configured()) input.focus();
  }
  function close() {
    panel.classList.remove("open");
    clearTimeout(pollTimer);
    pollTimer = null;
    renderFab();
  }
  fab.onclick = function() {
    if (Date.now() - fabDraggedAt < 350) return;
    open();
  };
  closeBtn.onclick = close;
  api.open = open;
  panel.addEventListener("click", function(e) {
    if (e.target === panel) close();
  });
  document.addEventListener("keydown", function(e) {
    if (e.key === "Escape" && panel.classList.contains("open")) close();
  });
  setBtn.onclick = function() {
    if (configured()) renderSettings();
    else renderSetup();
  };
  sendBtn.onclick = send;
  input.rows = 1;
  function autoGrow() {
    input.style.height = "42px";
    input.style.height = Math.min(120, Math.max(42, input.scrollHeight)) + "px";
  }
  input.addEventListener("input", autoGrow);
  input.addEventListener("keydown", function(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });
  fileBtn.onclick = function() {
    openMenu("\u0625\u0631\u0641\u0627\u0642", [
      { icon: "\u{1F5BC}\uFE0F", label: "\u0635\u0648\u0631\u0629", fn: function() {
        fileInput.accept = "image/*";
        fileInput.click();
      } },
      { icon: "\u{1F3AC}", label: "\u0641\u064A\u062F\u064A\u0648", fn: function() {
        fileInput.accept = "video/*";
        fileInput.click();
      } },
      { icon: "\u{1F4C4}", label: "\u0645\u0644\u0641\u0627\u062A \u0645\u0646 \u0627\u0644\u062C\u0647\u0627\u0632 (\u0639\u062F\u0629 \u0633\u0648\u0627)", fn: function() {
        fileInput.accept = "*/*";
        fileInput.click();
      } },
      { icon: "\u{1F4DA}", label: "\u0645\u0646 \u0645\u0643\u062A\u0628\u0629 APEX \u0646\u0641\u0633\u0647\u0627", fn: renderLibraryPicker }
    ]);
  };
  fileInput.onchange = function() {
    addFiles(fileInput.files);
    fileInput.value = "";
  };
  addEventListener("online", function() {
    renderStatus();
    pollFailures = 0;
    flushOutbox().then(function() {
      return resumeUploads();
    }).then(function() {
      return refreshInbox();
    });
  });
  document.addEventListener("visibilitychange", function() {
    if (document.hidden) {
      clearTimeout(pollTimer);
      pollTimer = null;
    } else if (panel.classList.contains("open")) refreshInbox();
  });
  addEventListener("focus", function() {
    if (panel.classList.contains("open") && !document.hidden) refreshInbox();
  });
  addEventListener("offline", function() {
    renderStatus();
  });
  window.__apexMuse = { flush: flushOutbox, open, refresh: refreshInbox };
  renderFab();
  setInterval(function() {
    if (configured() && navigator.onLine && !document.hidden && !panel.classList.contains("open")) refreshInbox();
  }, POLL_BG_MS);
  loadMediaCache().then(function() {
    render();
  });
  if (configured()) {
    flushOutbox();
    resumeUploads();
  }
})();
