/* APEX100 Batch05 (61-75): video / library / PDF — real behaviours, DOM-guarded.
   IIFE, Node-safe. No floating button, no overlay covering the video:
   rendering happens only inside a caller-provided in-flow container. */
(function (global) {
  'use strict';

  var VERSION = 1;
  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function str(x) { return x == null ? '' : String(x); }
  function idOf(x) { return str(x && x.id != null ? x.id : x).trim(); }

  /* ---------- text normalisation (Arabic + English) ---------- */
  function normalizeText(s) {
    return str(s)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')      // diacritics + tatweel
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .toLowerCase().replace(/\s+/g, ' ').trim();
  }

  /* 61 — Video bookmarks: add (dedupe ±0.5s), remove, sorted list */
  function addVideoBookmark(list, time, label) {
    var out = (Array.isArray(list) ? list : []).slice();
    if (!isNum(time) || time < 0) return out;
    var t = Math.round(time * 10) / 10;
    for (var i = 0; i < out.length; i++)
      if (Math.abs(out[i].time - t) <= 0.5) return sortByTime(out);
    out.push({ time: t, label: str(label).trim() || ('علامة ' + formatTime(t)) });
    return sortByTime(out);
  }
  function removeVideoBookmark(list, time) {
    return sortByTime((Array.isArray(list) ? list : []).filter(function (b) {
      return Math.abs(b.time - time) > 0.5;
    }));
  }
  function sortByTime(list) {
    return list.slice().sort(function (a, b) { return a.time - b.time; });
  }
  function formatTime(sec) {
    if (!isNum(sec) || sec < 0) sec = 0;
    sec = Math.floor(sec);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var mm = (h && m < 10 ? '0' : '') + m, ss = (s < 10 ? '0' : '') + s;
    return h ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  }

  /* 62 — A-B loop: validate A<B, decide loop-back */
  function makeABLoop(a, b) {
    if (!isNum(a) || !isNum(b) || a < 0 || b <= a) return null;
    return { a: Math.round(a * 10) / 10, b: Math.round(b * 10) / 10 };
  }
  function abLoopTarget(loop, currentTime) {
    if (!loop || !isNum(currentTime)) return null;
    return currentTime >= loop.b ? loop.a : null; // seek back to A
  }

  /* 63 — Video position: save / resume (clamped, finished => restart) */
  function saveVideoPosition(store, videoId, time, duration) {
    var out = Object.assign({}, store || {});
    var id = idOf(videoId);
    if (!id || !isNum(time) || time < 0) return out;
    var d = isNum(duration) && duration > 0 ? duration : 0;
    var t = d ? clamp(time, 0, d) : time;
    out[id] = { time: Math.round(t * 10) / 10, duration: d,
                percent: d ? Math.round((t / d) * 1000) / 10 : 0,
                finished: d > 0 && t >= d - 2 };
    return out;
  }
  function resumeVideoPosition(store, videoId) {
    var e = store && store[idOf(videoId)];
    if (!e || !isNum(e.time) || e.finished || e.time < 3) return 0;
    return e.time;
  }

  /* 64 — Playback speed: validated set + cycle */
  var SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  function validSpeed(v) { return SPEEDS.indexOf(v) !== -1 ? v : 1; }
  function nextSpeed(v) {
    var i = SPEEDS.indexOf(v);
    return SPEEDS[(i === -1 ? SPEEDS.indexOf(1) : i) + 1 >= SPEEDS.length
      ? 0 : (i === -1 ? SPEEDS.indexOf(1) : i) + 1];
  }

  /* 65 — Library search: normalised, every token must match (AND) */
  function searchLibrary(items, query) {
    var list = Array.isArray(items) ? items : [];
    var q = normalizeText(query);
    if (!q) return list.slice();
    var tokens = q.split(' ');
    return list.filter(function (it) {
      var hay = normalizeText([it && it.title, it && it.author,
        it && it.type, it && it.tags && it.tags.join(' ')].join(' '));
      return tokens.every(function (tok) { return hay.indexOf(tok) !== -1; });
    });
  }

  /* 66 — Library sort: title/date/size, asc/desc, stable, no mutation */
  function sortLibrary(items, key, dir) {
    var mul = dir === 'desc' ? -1 : 1;
    return (Array.isArray(items) ? items : []).map(function (it, i) {
      return { it: it, i: i };
    }).sort(function (x, y) {
      var r = 0;
      if (key === 'date') r = (x.it.addedAt || 0) - (y.it.addedAt || 0);
      else if (key === 'size') r = (x.it.size || 0) - (y.it.size || 0);
      else r = normalizeText(x.it.title).localeCompare(normalizeText(y.it.title));
      return r !== 0 ? r * mul : x.i - y.i;
    }).map(function (w) { return w.it; });
  }

  /* 67 — Library filter: type / favourites / recent window */
  function filterLibrary(items, opts) {
    opts = opts || {};
    var now = isNum(opts.now) ? opts.now : Date.now();
    return (Array.isArray(items) ? items : []).filter(function (it) {
      if (opts.type && it.type !== opts.type) return false;
      if (opts.favoritesOnly && !it.favorite) return false;
      if (isNum(opts.recentDays) &&
          !(isNum(it.addedAt) && now - it.addedAt <= opts.recentDays * 864e5))
        return false;
      return true;
    });
  }

  /* 68 — PDF position: save / resume page, clamped, with progress */
  function savePdfPosition(store, docId, page, totalPages) {
    var out = Object.assign({}, store || {});
    var id = idOf(docId), total = Math.floor(totalPages);
    if (!id || !isNum(page) || !(total > 0)) return out;
    var p = clamp(Math.floor(page), 1, total);
    out[id] = { page: p, totalPages: total,
                percent: Math.round((p / total) * 1000) / 10,
                finished: p >= total };
    return out;
  }
  function resumePdfPage(store, docId, totalPages) {
    var e = store && store[idOf(docId)];
    if (!e || !isNum(e.page)) return 1;
    var total = Math.floor(totalPages) > 0 ? Math.floor(totalPages) : e.totalPages;
    return total > 0 ? clamp(Math.floor(e.page), 1, total) : Math.max(1, Math.floor(e.page));
  }

  /* 69 — PDF bookmarks: page + note, dedupe by page, sorted */
  function addPdfBookmark(list, page, note, totalPages) {
    var out = (Array.isArray(list) ? list : []).slice();
    if (!isNum(page)) return out;
    var total = Math.floor(totalPages);
    var p = total > 0 ? clamp(Math.floor(page), 1, total) : Math.max(1, Math.floor(page));
    var existing = null;
    out.forEach(function (b) { if (b.page === p) existing = b; });
    if (existing) { if (str(note).trim()) existing.note = str(note).trim(); }
    else out.push({ page: p, note: str(note).trim() });
    return out.sort(function (a, b) { return a.page - b.page; });
  }
  function removePdfBookmark(list, page) {
    return (Array.isArray(list) ? list : []).filter(function (b) {
      return b.page !== Math.floor(page);
    });
  }

  /* 70 — PDF text search: normalised hits with snippet + page */
  function searchPdfText(pages, query, radius) {
    var q = normalizeText(query);
    if (!q || !Array.isArray(pages)) return [];
    var r = isNum(radius) && radius >= 0 ? Math.floor(radius) : 30;
    var hits = [];
    pages.forEach(function (text, idx) {
      var raw = str(text), hay = normalizeText(raw), from = 0, at;
      while ((at = hay.indexOf(q, from)) !== -1) {
        hits.push({ page: idx + 1, index: at,
          snippet: raw.slice(Math.max(0, at - r), at + q.length + r).trim() });
        from = at + Math.max(1, q.length);
      }
    });
    return hits;
  }

  /* 71 — Continue list: unfinished video+PDF merged, newest first */
  function continueList(videoStore, pdfStore, stamps) {
    stamps = stamps || {};
    var out = [];
    Object.keys(videoStore || {}).forEach(function (id) {
      var e = videoStore[id];
      if (e && !e.finished && e.time >= 3)
        out.push({ kind: 'video', id: id, percent: e.percent || 0,
                   at: stamps[id] || 0, resumeAt: e.time });
    });
    Object.keys(pdfStore || {}).forEach(function (id) {
      var e = pdfStore[id];
      if (e && !e.finished && e.page > 1)
        out.push({ kind: 'pdf', id: id, percent: e.percent || 0,
                   at: stamps[id] || 0, resumeAt: e.page });
    });
    return out.sort(function (a, b) { return b.at - a.at; });
  }

  /* 72 — Favourite toggle (immutable) */
  function toggleFavorite(items, itemId) {
    var id = idOf(itemId);
    return (Array.isArray(items) ? items : []).map(function (it) {
      return idOf(it) === id
        ? Object.assign({}, it, { favorite: !it.favorite }) : it;
    });
  }

  /* 73 — Recents: move-to-front, dedupe, capped */
  function pushRecent(recents, itemId, cap) {
    var id = idOf(itemId), limit = Math.floor(cap) > 0 ? Math.floor(cap) : 20;
    if (!id) return (Array.isArray(recents) ? recents : []).slice(0, limit);
    var out = [id].concat((Array.isArray(recents) ? recents : [])
      .filter(function (x) { return idOf(x) !== id; }));
    return out.slice(0, limit);
  }

  /* 74 — Chapters: next / previous / current from a position */
  function chapterAt(chapters, time) {
    var list = sortByTime((Array.isArray(chapters) ? chapters : [])
      .filter(function (c) { return c && isNum(c.time); }));
    if (!list.length || !isNum(time)) return { current: null, next: null, previous: null };
    var cur = null, nxt = null, prv = null;
    list.forEach(function (c) {
      if (c.time <= time + 0.001) { prv = cur; cur = c; }
      else if (!nxt) nxt = c;
    });
    return { current: cur, next: nxt, previous: prv };
  }

  /* 75 — Persist: versioned serialize / validated deserialize (prunes junk) */
  function serializeState(state) {
    state = state || {};
    return JSON.stringify({ v: VERSION,
      videoPos: state.videoPos || {}, pdfPos: state.pdfPos || {},
      recents: Array.isArray(state.recents) ? state.recents : [] });
  }
  function deserializeState(json) {
    var empty = { videoPos: {}, pdfPos: {}, recents: [] };
    var data;
    try { data = typeof json === 'string' ? JSON.parse(json) : json; }
    catch (e) { return empty; }
    if (!data || data.v !== VERSION) return empty;
    var out = { videoPos: {}, pdfPos: {}, recents: [] };
    Object.keys(data.videoPos || {}).forEach(function (id) {
      var e = data.videoPos[id];
      if (e && isNum(e.time) && e.time >= 0) out.videoPos[id] = e;
    });
    Object.keys(data.pdfPos || {}).forEach(function (id) {
      var e = data.pdfPos[id];
      if (e && isNum(e.page) && e.page >= 1) out.pdfPos[id] = e;
    });
    out.recents = (Array.isArray(data.recents) ? data.recents : [])
      .map(idOf).filter(Boolean);
    return out;
  }

  /* DOM-guarded rendering: only into a caller-provided in-flow container.
     Never creates floating/overlay elements, never covers the video. */
  function renderBookmarks(container, bookmarks, onJump) {
    if (typeof document === 'undefined' || !container ||
        typeof container.appendChild !== 'function') return false;
    container.textContent = '';
    sortByTime(Array.isArray(bookmarks) ? bookmarks : []).forEach(function (b) {
      var row = document.createElement('button');
      row.type = 'button';
      row.textContent = formatTime(b.time) + ' — ' + str(b.label);
      row.setAttribute('data-time', String(b.time));
      if (typeof onJump === 'function')
        row.addEventListener('click', function () { onJump(b.time); });
      container.appendChild(row);
    });
    return true;
  }
  function applySpeed(videoEl, speed) {
    if (!videoEl || typeof videoEl !== 'object') return false;
    try { videoEl.playbackRate = validSpeed(speed); return true; }
    catch (e) { return false; }
  }
  function seekVideo(videoEl, time) {
    if (!videoEl || typeof videoEl !== 'object' || !isNum(time)) return false;
    try {
      var d = isNum(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : null;
      videoEl.currentTime = d ? clamp(time, 0, d) : Math.max(0, time);
      return true;
    } catch (e) { return false; }
  }

  var api = {
    VERSION: VERSION, normalizeText: normalizeText, formatTime: formatTime,
    addVideoBookmark: addVideoBookmark, removeVideoBookmark: removeVideoBookmark,
    makeABLoop: makeABLoop, abLoopTarget: abLoopTarget,
    saveVideoPosition: saveVideoPosition, resumeVideoPosition: resumeVideoPosition,
    SPEEDS: SPEEDS.slice(), validSpeed: validSpeed, nextSpeed: nextSpeed,
    searchLibrary: searchLibrary, sortLibrary: sortLibrary,
    filterLibrary: filterLibrary,
    savePdfPosition: savePdfPosition, resumePdfPage: resumePdfPage,
    addPdfBookmark: addPdfBookmark, removePdfBookmark: removePdfBookmark,
    searchPdfText: searchPdfText, continueList: continueList,
    toggleFavorite: toggleFavorite, pushRecent: pushRecent,
    chapterAt: chapterAt, serializeState: serializeState,
    deserializeState: deserializeState,
    renderBookmarks: renderBookmarks, applySpeed: applySpeed, seekVideo: seekVideo
  };

  global.APEX100B05 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
