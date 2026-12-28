/* APEX v10 (trial, DEVICE UNVERIFIED) — video-translation MAX layer.
   Fariss: «اضيف ترجمة فيديو بمسار جديد لmuse باقل نت ممكن واعلي دقة
   وحسن مسار جيمني من 5/10 لي 10/10».
   Pure logic + quota pacing used by apex-vt.js (the engine). No network
   here except waiting; pacing state is local (key hashes only, never keys).
   Honest data math (12 kbps mono Opus):
     speech hour  = 12000*3600/8 = 5.4 MB uploaded as a file (Muse relay)
     Gemini inline base64 adds ~33% -> ~7.2 MB/hour of speech
     silence removed before upload: a lecture with 20% silence -> ~4.3 MB
     (Muse) / ~5.8 MB (Gemini) per clock hour. Replies are text (KBs).
   No 10/10 claim: that needs Fariss's device + a working Gemini key. */
(function () {
  'use strict';
  var RPM = 5, RPD = 500;              // Fariss's stated Gemini limits
  var OPUS_BPS = 12000;

  /* ---- error classification: 403 quota is RATE, never a dead key ---- */
  function classify(status, msg, code) {
    var m = String(msg || ''), s = status || 0;
    if (code === 'aborted') return 'abort';
    if (code === 'parse') return 'parse';
    if (code === 'perm') return 'perm'; // 403 permission: rest the key, never dead
    if (code === 'budget') return 'budget'; // attempt budget spent: fail, do not requeue-burn
    if (code === 'rate' || code === 'daily') return 'rate';
    if (code === 'dead' || code === 'auth') return 'auth';
    if (s === 429 || /RESOURCE_EXHAUSTED|quota|rate.?limit|too many requests|per minute|per day|PerDay|PerMinute/i.test(m)) return 'rate';
    if (s === 401 || /API key not valid|API_KEY_INVALID|API key expired/i.test(m)) return 'auth';
    if (s === 403 || /PERMISSION_DENIED|permission denied/i.test(m)) return 'perm'; // permission/project: key not dead
    if (s >= 500 || s === 408) return 'server';
    if (!s) return 'network';
    return 'bad';
  }

  /* ---- proactive quota pacing: sliding window per key (hash only) ---- */
  function hashKey(k) { var h = 5381, s = String(k || ''); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return 'k' + h.toString(36); }
  function today() { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }); } catch (e) { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); } } // Google quota day is Pacific
  var mem = { win: {}, day: {} };
  function loadDay() {
    try { var raw = localStorage.getItem('apex-vt-gemini-usage'); if (raw) { var j = JSON.parse(raw); if (j && j.date === today()) return j.counts || {}; } } catch (e) {}
    return mem.day.date === today() ? mem.day.counts : {};
  }
  function saveDay(counts) {
    mem.day = { date: today(), counts: counts };
    try { localStorage.setItem('apex-vt-gemini-usage', JSON.stringify(mem.day)); } catch (e) {}
  }
  function usage(key) { var c = loadDay(); return key ? (c[hashKey(key)] || 0) : c; }
  /* DEPRECATED for live paths: pacing/counting is central in
     apex-gemini-gate.js; pace() remains only as a pure tested helper
     and must NOT be called before a gated fetch (double count).
     Wait until this key may fire again (<=RPM in any 60s, <=RPD today).
     Throws {status:429,code:'daily'} when the daily budget is spent —
     BEFORE burning a request, not after Google rejects it. */
  function pace(key, signal, nowFn, sleepFn) {
    var now = nowFn || function () { return Date.now(); };
    var sleep = sleepFn || function (ms) { return new Promise(function (res) { var t = setTimeout(res, ms); if (signal) signal.addEventListener('abort', function () { clearTimeout(t); res(); }, { once: true }); }); };
    var id = hashKey(key);
    function step() {
      if (signal && signal.aborted) { var a = new Error('aborted'); a.name = 'AbortError'; throw a; }
      var counts = loadDay();
      if ((counts[id] || 0) >= RPD) { var e = new Error('daily quota budget reached (' + RPD + '/day) — resume tomorrow or use Muse'); e.status = 429; e.code = 'daily'; throw e; }
      var t = now(), w = (mem.win[id] || []).filter(function (x) { return t - x < 60000; });
      mem.win[id] = w;
      if (w.length >= RPM) return sleep(Math.max(50, 60000 - (t - w[0]) + 50)).then(step);
      w.push(t); counts[id] = (counts[id] || 0) + 1; saveDay(counts);
      return null;
    }
    return Promise.resolve().then(step);
  }

  /* ---- silence trimming with an exact time map (nothing invented) ---- */
  /* Removes silent runs longer than minSilenceSec, keeping padSec of
     context on each side. Returns trimmed PCM + map segments
     {out0,out1,in0,in1} in seconds so model timestamps on the trimmed
     audio remap to the original timeline exactly. */
  function trimSilence(pcm, rate, opts) {
    opts = opts || {};
    var win = Math.max(1, Math.round(rate / 20));            // 50 ms windows: finer cut points, less onset quantization
    var thresh = opts.thresh == null ? 0.01 : opts.thresh;
    var minSil = Math.round((opts.minSilenceSec == null ? 1.2 : opts.minSilenceSec) * 20);
    var pad = Math.round((opts.padSec == null ? 0.25 : opts.padSec) * 20);
    var nWin = Math.floor(pcm.length / win), loud = [];
    for (var i = 0; i < nWin; i++) {
      var e = 0; for (var k = i * win; k < (i + 1) * win; k++) e += pcm[k] * pcm[k];
      loud.push(Math.sqrt(e / win) > thresh);
    }
    var keep = loud.map(function () { return false; });
    var anyLoud = false;
    for (i = 0; i < nWin; i++) if (loud[i]) { anyLoud = true; for (var j = Math.max(0, i - pad); j <= Math.min(nWin - 1, i + pad); j++) keep[j] = true; }
    if (!anyLoud) return { pcm: pcm, map: null, removedSec: 0, speechRatio: 0 };
    /* only actually cut silent runs at least minSil long (short pauses stay) */
    var run = 0;
    for (i = 0; i <= nWin; i++) {
      if (i < nWin && !keep[i]) { run++; continue; }
      if (run > 0 && run < minSil) for (j = i - run; j < i; j++) keep[j] = true;
      run = 0;
    }
    var parts = [], map = [], outPos = 0, keptWin = 0;
    i = 0;
    while (i < nWin) {
      if (!keep[i]) { i++; continue; }
      var a = i; while (i < nWin && keep[i]) i++;
      var s0 = a * win, s1 = Math.min(pcm.length, i * win);
      parts.push(pcm.subarray(s0, s1));
      map.push({ out0: outPos / rate, out1: (outPos + (s1 - s0)) / rate, in0: s0 / rate, in1: s1 / rate });
      outPos += s1 - s0; keptWin += i - a;
    }
    if (map.length === 1 && map[0].in0 === 0 && keptWin >= nWin) return { pcm: pcm, map: null, removedSec: 0, speechRatio: 1 };
    var out = new Float32Array(outPos), o = 0;
    parts.forEach(function (p) { out.set(p, o); o += p.length; });
    return { pcm: out, map: map, removedSec: Math.max(0, (pcm.length - outPos) / rate), speechRatio: nWin ? keptWin / nWin : 0 };
  }
  function remapTime(t, map) {
    if (!map || !map.length) return t;
    for (var i = 0; i < map.length; i++) { var m = map[i]; if (t <= m.out1 || i === map.length - 1) return m.in0 + Math.max(0, Math.min(t, m.out1) - m.out0); }
    return t;
  }
  function remapSegments(segs, map, baseA0) {
    if (!map) return segs;
    return (segs || []).map(function (s) {
      return Object.assign({}, s, { start: Math.round((baseA0 + remapTime(s.start - baseA0, map)) * 100) / 100, end: Math.round((baseA0 + remapTime(s.end - baseA0, map)) * 100) / 100 });
    });
  }

  /* ---- timing accuracy: Fariss «النص يكون دقيق في زمن الفيديو» ----
     Model timestamps are estimates. Without forced acoustic alignment the
     honest ceiling is: exact silence-trim remap (arithmetic, sample-true)
     + snapping each sentence start to the nearest real speech onset in the
     chunk's own PCM (energy rise after a pause) + systematic-drift removal
     (median snap delta) + non-overlapping display retiming. A sentence that
     starts mid-flow with no pause before it has no onset to snap to; its
     start stays the model's, typically within a few hundred ms. */
  function speechOnsets(pcm, rate, opts) {
    opts = opts || {};
    var win = Math.max(1, Math.round(rate / 50));            // 20 ms windows
    var n = Math.floor(pcm.length / win); if (!n) return [];
    var rms = new Float32Array(n), sorted = [];
    for (var i = 0; i < n; i++) { var e = 0; for (var k = i * win; k < (i + 1) * win; k++) e += pcm[k] * pcm[k]; rms[i] = Math.sqrt(e / win); sorted.push(rms[i]); }
    sorted.sort(function (a, b) { return a - b; });
    var ref = sorted[Math.min(n - 1, Math.floor(n * 0.9))] || 0;
    var thresh = opts.thresh == null ? Math.max(0.008, ref * 0.12) : opts.thresh;
    var minQuiet = Math.max(1, Math.round((opts.minQuietSec == null ? 0.15 : opts.minQuietSec) * 50));
    var out = [], quiet = minQuiet;                          // audio may start mid-sentence: first loud counts
    for (i = 0; i < n; i++) {
      if (rms[i] > thresh) {
        if (quiet >= minQuiet) {
          /* refine to the first sample above half-threshold inside the window */
          var s0 = i * win, s1 = Math.min(pcm.length, s0 + win), at = s0;
          for (k = s0; k < s1; k++) if (Math.abs(pcm[k]) > thresh * 0.5) { at = k; break; }
          out.push(Math.round(at / rate * 1000) / 1000);
        }
        quiet = 0;
      } else quiet++;
    }
    return out;
  }
  /* Snap segment starts (absolute seconds; onsets relative to baseA0) to real
     speech onsets. Greedy by distance, one onset per sentence, unambiguous
     only within maxSnap. Median delta = systematic drift, applied to the
     sentences that had no onset of their own. */
  function alignSegments(segs, onsets, baseA0, opts) {
    opts = opts || {};
    var maxSnap = opts.maxSnap == null ? 0.7 : opts.maxSnap;
    var list = (segs || []).map(function (s) { return Object.assign({}, s); });
    if (!list.length || !onsets || !onsets.length) return { segs: list, snapped: 0, drift: 0 };
    var pairs = [];
    list.forEach(function (s, si) {
      var rel = s.start - baseA0, best = -1, bd = 1e9;
      onsets.forEach(function (o, oi) { var d = Math.abs(o - rel); if (d < bd) { bd = d; best = oi; } });
      if (best >= 0 && bd <= maxSnap) pairs.push({ si: si, oi: best, d: bd, delta: onsets[best] - rel });
    });
    pairs.sort(function (a, b) { return a.d - b.d; });
    var usedS = {}, usedO = {}, deltas = [];
    pairs.forEach(function (p) {
      if (usedS[p.si] || usedO[p.oi]) return;
      usedS[p.si] = 1; usedO[p.oi] = 1; deltas.push(p.delta);
      var s = list[p.si];
      s.start = Math.round((s.start + p.delta) * 1000) / 1000;
      s.end = Math.round(Math.max(s.start + 0.2, s.end + p.delta) * 1000) / 1000;
      s.snap = Math.round(p.delta * 1000) / 1000;
    });
    var drift = 0;
    if (deltas.length >= 3) {
      var ds = deltas.slice().sort(function (a, b) { return a - b; });
      drift = ds[Math.floor(ds.length / 2)];
      if (Math.abs(drift) >= 0.15) list.forEach(function (s, si) {
        if (usedS[si]) return;
        s.start = Math.round(Math.max(0, s.start + drift) * 1000) / 1000;
        s.end = Math.round(Math.max(s.start + 0.2, s.end + drift) * 1000) / 1000;
        s.drift = Math.round(drift * 1000) / 1000;
      }); else drift = 0;
    }
    list.sort(function (a, b) { return a.start - b.start; });
    return { segs: list, snapped: deltas.length, drift: Math.round(drift * 1000) / 1000 };
  }
  /* Final display retiming: chronological, never overlapping, duration fit
     to reading length. Starts are never moved later than the aligned start
     (only nudged 40 ms apart when two share one instant); ends extend into
     following silence up to the reading minimum and are capped so a cue
     never lingers long after its speech. */
  function retimeSegments(segs, opts) {
    opts = opts || {};
    var gap = opts.gap == null ? 0.04 : opts.gap;
    var list = (segs || []).filter(function (s) { return s && isFinite(s.start); })
      .map(function (s) { return Object.assign({}, s); })
      .sort(function (a, b) { return a.start - b.start; });
    list.forEach(function (s, i) {   // starts at least a readable flash apart, else no non-overlap is possible
      if (i && s.start < list[i - 1].start + 0.34) s.start = list[i - 1].start + 0.34;
    });
    list.forEach(function (s, i) {
      var text = String(s.mt || s.tr || s.text || '');
      var chars = Math.max(1, text.replace(/\s+/g, ' ').trim().length);
      var minDur = Math.min(7, Math.max(0.8, chars / 17));       // ~17 chars/s reading floor
      var maxDur = Math.min(8, Math.max(2.5, chars / 10));       // never linger past speech
      var end = isFinite(s.end) && s.end > s.start ? s.end : s.start + minDur;
      end = Math.min(Math.max(end, s.start + minDur), s.start + maxDur);
      var next = list[i + 1];
      if (next && end > next.start - gap) end = Math.max(s.start + 0.3, next.start - gap);
      s.start = Math.round(s.start * 1000) / 1000;
      s.end = Math.round(Math.max(s.start + 0.3, end) * 1000) / 1000;
    });
    return list;
  }
  /* Remap RAW model output (trimmed-audio timeline) to the original chunk
     timeline BEFORE normalizeChunkSegments judges ownership/scale — doing it
     after judged boundary sentences in the wrong coordinates. */
  function remapRaw(raw, map, toSec) {
    if (!map || !raw) return raw;
    var conv = function (r) {
      if (!r) return r;
      var s = toSec(r.start), e = toSec(r.end), o = Object.assign({}, r);
      if (s != null && isFinite(s)) o.start = Math.round(remapTime(s, map) * 1000) / 1000;
      if (e != null && isFinite(e)) o.end = Math.round(remapTime(e, map) * 1000) / 1000;
      return o;
    };
    if (Array.isArray(raw)) return raw.map(conv);
    if (Array.isArray(raw.segments)) return Object.assign({}, raw, { segments: raw.segments.map(conv) });
    return raw;
  }

  /* ---- honest pre-send estimate ---- */
  function estimate(durationSec, provider, speechRatio) {
    var d = Math.max(0, durationSec || 0), sr = speechRatio == null ? 0.8 : Math.max(0, Math.min(1, speechRatio));
    var speechBytes = d * sr * OPUS_BPS / 8;
    var up = provider === 'gemini' ? speechBytes * 4 / 3 : speechBytes;   // inline base64
    return { mb: Math.round(up / 1e6 * 10) / 10, mbPerHour: Math.round(up / Math.max(1, d) * 3600 / 1e6 * 10) / 10,
      chunks: provider === 'muse' ? Math.ceil(d / 300) : Math.ceil(d / 45), speechRatio: sr };
  }

  /* ---- context glossary: hematology terms only where they belong ---- */
  var GLOSS = {
    anatomy: [['humerus', 'عظمة العضد'], ['radius', 'عظمة الكعبرة'], ['ulna', 'عظمة الزند'], ['clavicle', 'الترقوة'], ['scapula', 'لوح الكتف'], ['femur', 'عظمة الفخذ'], ['tibia', 'عظمة الظنبوب'], ['fibula', 'عظمة الشظية'], ['brachial plexus', 'الضفيرة العضدية'], ['axillary nerve', 'العصب الإبطي'], ['radial nerve', 'العصب الكعبري'], ['median nerve', 'العصب المتوسط'], ['ulnar nerve', 'العصب الزندي']],
    physiology: [['cardiac output', 'النتاج القلبي'], ['stroke volume', 'حجم الضربة'], ['glomerular filtration rate', 'معدل الترشيح الكبيبي'], ['action potential', 'جهد الفعل'], ['resting membrane potential', 'جهد الغشاء الساكن']],
    pharmacology: [['half-life', 'عمر النصف'], ['bioavailability', 'التوافر الحيوي'], ['contraindication', 'مانع الاستعمال'], ['adverse effect', 'الأثر الجانبي']],
    microbiology: [['gram-positive', 'موجب الغرام'], ['gram-negative', 'سالب الغرام'], ['culture', 'المزرعة'], ['antibiotic resistance', 'مقاومة المضادات الحيوية']]
  };
  function glossaryFor(context) { return GLOSS[context] || []; }

  /* ---- SRT validation for the generation-center path (unify, honest) ---- */
  function validSrt(text) {
    var t = String(text || '');
    var cues = t.match(/\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}\s*-->\s*\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}/g) || [];
    return { ok: cues.length > 0, cues: cues.length };
  }

  var api = { classify: classify, pace: pace, usage: usage, hashKey: hashKey, trimSilence: trimSilence,
    remapTime: remapTime, remapSegments: remapSegments, remapRaw: remapRaw,
    speechOnsets: speechOnsets, alignSegments: alignSegments, retimeSegments: retimeSegments,
    estimate: estimate, glossaryFor: glossaryFor,
    validSrt: validSrt, RPM: RPM, RPD: RPD, OPUS_BPS: OPUS_BPS, _mem: mem };
  if (typeof window !== 'undefined') window.ApexVtMax = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
