/* APEX — OCR offline pack (Tesseract.js 7.0.0, Arabic + English).
   Fariss 2027-01-01: «عايزو 10/10 واضمن اوف لاين». Nothing downloads
   until he presses the one download button. The pack (main script,
   worker, plain + SIMD LSTM cores, ara + eng best_int traineddata)
   downloads in resumable 512KB parts with live progress, every file
   is size + SHA-256 verified, and all of it lives in Cache Storage
   under apex-ocr-* — a prefix the service worker never deletes on
   update (same guarantee as the Mozilla model cache). After that,
   OCR runs with ZERO network: the worker is built from cached bytes
   (chosen core concatenated with the worker script, language data
   passed as bytes), so no CDN, worker, core or language fetch can
   happen at recognition time. The done-flag is never trusted alone:
   files are re-verified and missing bytes are completed, not the
   whole pack. Licences: Tesseract.js / tesseract.js-core Apache-2.0,
   traineddata Apache-2.0 (tessdata_best_int). */
(function () {
  'use strict';
  var CACHE = 'apex-ocr-tesseract-v1';
  var DONE_KEY = 'apex_ocr_pack_done_v1';
  var JS = 'https://cdn.jsdelivr.net/npm/';
  var FILES = [
    { key: 'tesseract.min.js', url: JS + 'tesseract.js@7.0.0/dist/tesseract.min.js', size: 62961, sha: '000c27d9cd0def655f77b36c72a389c0ab13793aa31cb4d7aab56d09c0afbc7e', type: 'text/javascript' },
    { key: 'worker.min.js', url: JS + 'tesseract.js@7.0.0/dist/worker.min.js', size: 111307, sha: '576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d', type: 'text/javascript' },
    { key: 'core-lstm.js', url: JS + 'tesseract.js-core@7.0.0/tesseract-core-lstm.wasm.js', size: 3896484, sha: 'eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680', type: 'text/javascript' },
    { key: 'core-simd-lstm.js', url: JS + 'tesseract.js-core@7.0.0/tesseract-core-simd-lstm.wasm.js', size: 3899472, sha: 'c58b46a4c796c0b8afccf77591d5b875b6896b45d402bbce8caa6f5362447b38', type: 'text/javascript' },
    { key: 'ara.traineddata.gz', url: JS + '@tesseract.js-data/ara@1.0.0/4.0.0_best_int/ara.traineddata.gz', size: 1661906, sha: 'f4746c44b02342dd5b3d4f0198000f47d7c49f1a229e63e0f436c0592dcd9639', type: 'application/gzip' },
    { key: 'eng.traineddata.gz', url: JS + '@tesseract.js-data/eng@1.0.0/4.0.0_best_int/eng.traineddata.gz', size: 2952873, sha: '45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91', type: 'application/gzip' }
  ];
  var TOTAL = FILES.reduce(function (s, f) { return s + f.size; }, 0);
  var downloading = null, verified = null, missingBytes = TOTAL;

  function mb(n) { return (n / 1048576).toFixed(1); }
  function flagDone() { try { return localStorage.getItem(DONE_KEY) === '1'; } catch (e) { return false; } }
  function isDone() { return flagDone() && verified !== false; }
  function sha256(buf) {
    return crypto.subtle.digest('SHA-256', buf).then(function (h) {
      return Array.from(new Uint8Array(h)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }
  /* Verify the real files (size, and SHA-256 when deep). A surviving
     flag with wiped files clears itself and reports the missing
     bytes so the button completes only those. */
  async function verifyPresent(deep) {
    try {
      var cache = await caches.open(CACHE), missing = 0;
      for (var i = 0; i < FILES.length; i++) {
        var f = FILES[i], hit = await cache.match(f.key);
        if (!hit) { missing += f.size; continue; }
        var buf = await hit.clone().arrayBuffer();
        if (buf.byteLength !== f.size || (deep && (await sha256(buf)) !== f.sha)) {
          missing += f.size;
          if (deep) await cache.delete(f.key);
        }
      }
      missingBytes = missing;
      verified = missing === 0;
      if (!verified && flagDone()) { try { localStorage.removeItem(DONE_KEY); } catch (e) {} }
      return verified;
    } catch (e) { return verified === true; }
  }

  var PART = 524288, STALL_MS = 45000, MAX_TRIES = 10;
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function partKey(f, i) { return f.key + '.part.' + i; }
  function partCount(f) { return Math.ceil(f.size / PART); }
  function partSize(f, i) { return Math.min(PART, f.size - i * PART); }
  function cancelledError() { var e = new Error('cancelled'); e.ocrKind = 'cancelled'; return e; }

  async function fetchPart(f, i, onBytes, token) {
    var start = i * PART, end = start + partSize(f, i) - 1;
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var timer = null;
    function arm() {
      if (!ctl) return;
      clearTimeout(timer);
      timer = setTimeout(function () { ctl.abort(); }, STALL_MS);
    }
    if (token) token.abort = function () { if (ctl) ctl.abort(); };
    try {
      arm();
      var res = await fetch(f.url, {
        credentials: 'omit', cache: 'no-store',
        headers: { Range: 'bytes=' + start + '-' + end },
        signal: ctl ? ctl.signal : undefined
      });
      if (!res.ok && res.status !== 206) throw new Error('HTTP ' + res.status);
      if (!res.body) throw new Error('لا يوجد جسم رد');
      var reader = res.body.getReader(), chunks = [], got = 0, skip = res.status === 200 ? start : 0;
      for (;;) {
        if (token && token.cancelled) { try { reader.cancel(); } catch (e) {} throw cancelledError(); }
        var r = await reader.read();
        if (r.done) break;
        arm();
        var v = r.value;
        if (skip > 0) {
          if (v.byteLength <= skip) { skip -= v.byteLength; continue; }
          v = v.subarray(skip); skip = 0;
        }
        if (got + v.byteLength > partSize(f, i)) v = v.subarray(0, partSize(f, i) - got);
        if (v.byteLength) { chunks.push(v); got += v.byteLength; onBytes(got); }
        if (got >= partSize(f, i)) { try { reader.cancel(); } catch (e) {} break; }
      }
      if (got !== partSize(f, i)) throw new Error('جزء ناقص ' + got + '/' + partSize(f, i));
      return new Blob(chunks);
    } finally { clearTimeout(timer); }
  }

  /* One press, resumable, cancellable: saved parts/files are never
     re-downloaded, a cut connection retries automatically, and a
     cancel keeps everything already saved for the next press. */
  function download(onProgress, token) {
    if (downloading) return downloading;
    downloading = (async function () {
      var cache = await caches.open(CACHE);
      var state = [], saved = 0;
      for (var i = 0; i < FILES.length; i++) {
        var f = FILES[i], st = { file: f, whole: false, parts: {} };
        var hit = await cache.match(f.key);
        if (hit && (await hit.clone().arrayBuffer()).byteLength === f.size) {
          st.whole = true; saved += f.size;
        } else {
          if (hit) await cache.delete(f.key);
          for (var j = 0; j < partCount(f); j++) {
            var ph = await cache.match(partKey(f, j));
            if (ph && (await ph.clone().arrayBuffer()).byteLength === partSize(f, j)) {
              st.parts[j] = true; saved += partSize(f, j);
            } else if (ph) await cache.delete(partKey(f, j));
          }
        }
        state.push(st);
      }
      onProgress(saved, TOTAL, '', saved > 0 ? 'استئناف من المحفوظ على جهازك…' : '');
      for (var a = 0; a < state.length; a++) {
        var st2 = state[a], f2 = st2.file;
        if (st2.whole) continue;
        for (var b = 0; b < partCount(f2); b++) {
          if (st2.parts[b]) continue;
          if (token && token.cancelled) throw cancelledError();
          var base = saved, blob = null, lastErr = null;
          for (var t = 1; t <= MAX_TRIES && !blob; t++) {
            try {
              blob = await fetchPart(f2, b, function (got) {
                onProgress(base + got, TOTAL, f2.key, '');
              }, token);
            } catch (e) {
              if ((token && token.cancelled) || (e && e.ocrKind === 'cancelled')) throw cancelledError();
              lastErr = e;
              onProgress(base, TOTAL, f2.key,
                'انقطع الاتصال — إعادة محاولة تلقائية ' + t + '/' + MAX_TRIES + '، المحفوظ ما بيضيع…');
              if (t < MAX_TRIES) await sleep(Math.min(30000, 2000 * t));
            }
          }
          if (!blob) throw new Error('تعذر تحميل جزء من ' + f2.key + ' بعد ' + MAX_TRIES +
            ' محاولات (' + (lastErr && lastErr.message || lastErr) + ') — اضغط الزر ويكمل من نفس النقطة');
          await cache.put(partKey(f2, b), new Response(blob));
          saved += partSize(f2, b);
          onProgress(saved, TOTAL, f2.key, '');
        }
        var parts = [];
        for (var c = 0; c < partCount(f2); c++) {
          var pr = await cache.match(partKey(f2, c));
          if (!pr) throw new Error('جزء مفقود من ' + f2.key + ' — اضغط الزر ويكمل');
          parts.push(await pr.blob());
        }
        var buf = await new Blob(parts).arrayBuffer();
        if (buf.byteLength !== f2.size) throw new Error('حجم ' + f2.key + ' غير مكتمل — أعد المحاولة، المحفوظ باقي');
        if ((await sha256(buf)) !== f2.sha) {
          for (var d = 0; d < partCount(f2); d++) await cache.delete(partKey(f2, d));
          throw new Error('فحص سلامة ' + f2.key + ' فشل — حُذفت أجزاؤه فقط، اضغط الزر لإعادة تحميله');
        }
        await cache.put(f2.key, new Response(buf, { headers: { 'Content-Type': f2.type } }));
        for (var e2 = 0; e2 < partCount(f2); e2++) await cache.delete(partKey(f2, e2));
      }
      verified = true; missingBytes = 0;
      try { localStorage.setItem(DONE_KEY, '1'); } catch (e) {}
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      return true;
    })();
    downloading.catch(function () { downloading = null; });
    downloading.then(function () { downloading = null; }, function () {});
    return downloading;
  }

  async function cachedBuf(key) {
    var cache = await caches.open(CACHE);
    var r = await cache.match(key);
    if (!r) throw new Error('حزمة OCR غير مكتملة على الجهاز');
    return r.arrayBuffer();
  }
  async function cachedText(key) {
    var cache = await caches.open(CACHE);
    var r = await cache.match(key);
    if (!r) throw new Error('حزمة OCR غير مكتملة على الجهاز');
    return r.text();
  }
  function hasSimd() {
    try {
      return WebAssembly.validate(new Uint8Array([
        0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123,
        3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11
      ]));
    } catch (e) { return false; }
  }
  var mainP = null;
  function loadMain() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (!mainP) mainP = cachedText('tesseract.min.js').then(function (js) {
      return new Promise(function (res, rej) {
        var url = URL.createObjectURL(new Blob([js], { type: 'text/javascript' }));
        var sc = document.createElement('script');
        sc.src = url;
        sc.onload = function () { URL.revokeObjectURL(url); window.Tesseract ? res(window.Tesseract) : rej(new Error('محرك OCR لم يبدأ')); };
        sc.onerror = function () { URL.revokeObjectURL(url); mainP = null; rej(new Error('تعذر تشغيل محرك OCR من الحزمة')); };
        document.head.append(sc);
      });
    });
    mainP.catch(function () { mainP = null; });
    return mainP;
  }
  /* Build a worker purely from cached bytes — zero network.
     The chosen LSTM core is concatenated before the worker script
     (TesseractCore already defined, so the worker never importScripts
     a core URL), and language data is passed as bytes with
     cacheMethod 'none' (no IndexedDB, no fetch). One pinned patch:
     tesseract.js 7.0.0's initialize maps language objects via t.data
     while loadLanguage reads t.code/e.data; the patch makes
     initialize use t.code. Asserted, never silent. */
  async function createWorker(lang, logger) {
    var ok = await verifyPresent(true);
    if (!ok) {
      var e = new Error('حزمة OCR غير مكتملة — الناقص ' + mb(missingBytes) + 'MB، اضغط زر التحميل ويكمل الناقص فقط');
      e.ocrKind = 'pack'; throw e;
    }
    var T = await loadMain();
    var coreKey = hasSimd() ? 'core-simd-lstm.js' : 'core-lstm.js';
    var coreJs = await cachedText(coreKey);
    var workerJs = await cachedText('worker.min.js');
    var needle = 'a.map((function(t){return"string"==typeof t?t:t.data}))';
    if (workerJs.indexOf(needle) < 0) throw new Error('نسخة عامل OCR غير متوقعة — أعد تحميل الحزمة');
    workerJs = workerJs.replace(needle, 'a.map((function(t){return"string"==typeof t?t:t.code}))');
    var codes = String(lang || 'ara+eng').split('+').filter(Boolean);
    var langs = [];
    for (var i = 0; i < codes.length; i++) {
      langs.push({ code: codes[i], data: new Uint8Array(await cachedBuf(codes[i] + '.traineddata.gz')) });
    }
    var workerUrl = URL.createObjectURL(new Blob([coreJs, '\n;\n', workerJs], { type: 'text/javascript' }));
    try {
      var worker = await T.createWorker(langs, 1, {
        workerPath: workerUrl, workerBlobURL: false,
        cacheMethod: 'none', gzip: true,
        logger: logger || function () {}, errorHandler: function () {}
      });
    } catch (err) {
      URL.revokeObjectURL(workerUrl);
      throw err;
    }
    var term = worker.terminate.bind(worker);
    worker.terminate = function () {
      return Promise.resolve(term()).catch(function () {}).then(function () { URL.revokeObjectURL(workerUrl); });
    };
    return worker;
  }

  /* Speed (Fariss 2027-01-01 «سرعة OCR خارقة»): creating a worker
     re-parses the 3.9MB core, compiles WASM and loads languages
     (~0.6-0.8s measured). One shared worker stays warm between runs
     and is pre-warmed idle once the pack is on the device, so a tap
     goes straight to recognition. Cancel/error drops it. */
  var shared = null, sharedLogger = null;
  function getWorker(lang, logger) {
    sharedLogger = logger || null;
    if (shared && shared.lang === lang) return shared.promise;
    if (shared) { var old = shared; shared = null; old.promise.then(function (w) { w.terminate(); }).catch(function () {}); }
    var promise = createWorker(lang, function (m) { if (sharedLogger) sharedLogger(m); });
    shared = { lang: lang, promise: promise };
    promise.catch(function () { if (shared && shared.promise === promise) shared = null; });
    return promise;
  }
  function dropWorker() {
    if (!shared) return Promise.resolve();
    var old = shared; shared = null; sharedLogger = null;
    return old.promise.then(function (w) { return w.terminate(); }).catch(function () {});
  }
  function warmup(lang) {
    if (!flagDone()) return Promise.resolve(false);
    return verifyPresent(false).then(function (ok) {
      if (!ok) return false;
      return getWorker(lang || 'ara+eng', null).then(function () { return true; });
    }).catch(function () { return false; });
  }
  if (flagDone()) {
    verifyPresent(false);
    var scheduleWarm = function () {
      if (window.requestIdleCallback) window.requestIdleCallback(function () { warmup(); }, { timeout: 8000 });
      else setTimeout(warmup, 3000);
    };
    if (document.readyState === 'complete') scheduleWarm();
    else window.addEventListener('load', scheduleWarm);
  }

  /* ---- Handwriting mode (opt-in, same offline pack, no new download).
     Honest limit: Tesseract's LSTM is trained on printed text, so real
     handwriting (e.g. Sameh Doss notes) can still misread — this mode
     does NOT make it 10/10. What it does, measurably, inside the
     current pack: (1) gentler prep than the printed path — upscale to
     2400 (printed fast path is 1600), local-background division
     WITHOUT the hard contrast clip that erases light pencil strokes,
     percentile stretch, white quiet-zone border; (2) up to three
     attempts that differ in prep + page segmentation + Tesseract's
     own Sauvola thresholding / our Sauvola binarize with ink
     dilation for thin strokes), strongest wins by coverage-aware score,
     early stop when a read is already strong so speed is not wasted;
     (3) low-confidence words are NEVER dropped silently — they stay
     in the text and are named in lowWords for review. Dictionary
     (dawg) stays on: it helps handwritten English words and turning
     it off after worker init is unreliable in tesseract.js, so we do
     not pretend otherwise. A real Arabic handwriting model is a
     future optional pack only (see report): current open options are
     1.3-2.5GB line/VL models, far too heavy for this pack. */
  var HW_PREF_KEY = 'apex_ocr_handwriting_v1';
  var HW_LABEL = '✍️ خط يد (ملاحظات مكتوبة باليد)';
  var HW_NOTE = 'وضع خط اليد: محاولات متعددة بمعالجة ألطف واختيار الأقوى ثقة، ' +
    'والكلمات الضعيفة تبقى في النص وتُسمّى للمراجعة. المحرك مصمم للمطبوع أصلاً، ' +
    'فخط اليد قد يخطئ — راجع الكلمات الضعيفة قبل الاعتماد عليه.';
  function handwritingPref() {
    try { return localStorage.getItem(HW_PREF_KEY) === '1'; } catch (e) { return false; }
  }
  function setHandwritingPref(on) {
    try { localStorage.setItem(HW_PREF_KEY, on ? '1' : '0'); } catch (e) {}
    return !!on;
  }
  function hwCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  /* Scaled grayscale base: background-divided, percentile-stretched,
     never hard-clipped, so faint pencil survives. */
  function hwBase(src, target) {
    var scale = Math.max(0.2, Math.min(3, (target || 2400) / Math.max(src.width, src.height)));
    var c = hwCanvas(src.width * scale, src.height * scale);
    var g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true;
    g.drawImage(src, 0, 0, c.width, c.height);
    var im = g.getImageData(0, 0, c.width, c.height), d = im.data, i, sum = 0;
    for (i = 0; i < d.length; i += 4) {
      var y = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
      d[i] = d[i + 1] = d[i + 2] = y; sum += y;
    }
    var invert = sum / (c.width * c.height) < 110;
    g.putImageData(im, 0, 0);
    var tiny = hwCanvas(Math.max(8, c.width >> 5), Math.max(8, c.height >> 5));
    tiny.getContext('2d').drawImage(c, 0, 0, tiny.width, tiny.height);
    var bgc = hwCanvas(c.width, c.height);
    var bg = bgc.getContext('2d', { willReadFrequently: true });
    bg.drawImage(tiny, 0, 0, c.width, c.height);
    var B = bg.getImageData(0, 0, c.width, c.height).data;
    var hist = new Uint32Array(256);
    for (i = 0; i < d.length; i += 4) {
      var v = invert ? 255 - d[i] : Math.min(255, (d[i] * 255) / Math.max(40, B[i]));
      d[i] = d[i + 1] = d[i + 2] = v; hist[v | 0]++;
    }
    /* Percentile stretch: ink end and paper end from the real page,
       soft ends (0.5%/99.5%) so noise is not blown up. */
    var total = c.width * c.height, lo = 0, hi = 255, acc = 0;
    for (i = 0; i < 256; i++) { acc += hist[i]; if (acc >= total * 0.005) { lo = i; break; } }
    acc = 0;
    for (i = 255; i >= 0; i--) { acc += hist[i]; if (acc >= total * 0.005) { hi = i; break; } }
    if (hi - lo >= 40) {
      for (i = 0; i < d.length; i += 4) {
        var s = Math.max(0, Math.min(255, ((d[i] - lo) * 255) / (hi - lo)));
        d[i] = d[i + 1] = d[i + 2] = s;
      }
    }
    g.putImageData(im, 0, 0);
    return { canvas: c, scale: scale };
  }
  /* Sauvola adaptive binarize + 3x3 ink dilation (thin-stroke rescue).
     Integral images keep it O(n) even at 2400px. */
  function hwSauvola(gray) {
    var w = gray.width, h = gray.height;
    var g = gray.getContext('2d', { willReadFrequently: true });
    var src = g.getImageData(0, 0, w, h).data;
    var iw = w + 1, sum = new Float64Array(iw * (h + 1)), sq = new Float64Array(iw * (h + 1));
    var x, y, i;
    for (y = 0; y < h; y++) {
      var rowSum = 0, rowSq = 0;
      for (x = 0; x < w; x++) {
        var v = src[(y * w + x) * 4];
        rowSum += v; rowSq += v * v;
        sum[(y + 1) * iw + x + 1] = sum[y * iw + x + 1] + rowSum;
        sq[(y + 1) * iw + x + 1] = sq[y * iw + x + 1] + rowSq;
      }
    }
    var win = Math.max(15, Math.min(51, Math.round(Math.min(w, h) / 40) | 1));
    var half = win >> 1, bin = new Uint8Array(w * h);
    for (y = 0; y < h; y++) {
      var y0 = Math.max(0, y - half), y1 = Math.min(h, y + half + 1);
      for (x = 0; x < w; x++) {
        var x0 = Math.max(0, x - half), x1 = Math.min(w, x + half + 1);
        var n = (x1 - x0) * (y1 - y0);
        var s = sum[y1 * iw + x1] - sum[y0 * iw + x1] - sum[y1 * iw + x0] + sum[y0 * iw + x0];
        var q = sq[y1 * iw + x1] - sq[y0 * iw + x1] - sq[y1 * iw + x0] + sq[y0 * iw + x0];
        var mean = s / n, sd = Math.sqrt(Math.max(0, q / n - mean * mean));
        var thr = mean * (1 + 0.25 * (sd / 128 - 1));
        bin[y * w + x] = src[(y * w + x) * 4] < thr ? 0 : 255;
      }
    }
    /* Separable 3x3 min (ink dilation): horizontal then vertical,
       O(n) with a tiny constant — prep must not eat the speed win. */
    var tmp = new Uint8Array(w * h);
    for (y = 0; y < h; y++) {
      var row = y * w;
      for (x = 0; x < w; x++) {
        var m1 = bin[row + x];
        if (x > 0 && bin[row + x - 1] < m1) m1 = bin[row + x - 1];
        if (x < w - 1 && bin[row + x + 1] < m1) m1 = bin[row + x + 1];
        tmp[row + x] = m1;
      }
    }
    var out = hwCanvas(w, h), og = out.getContext('2d', { willReadFrequently: true });
    var im = og.createImageData ? og.createImageData(w, h) : g.getImageData(0, 0, w, h);
    var d = im.data;
    for (y = 0; y < h; y++) {
      var r0 = y * w;
      for (x = 0; x < w; x++) {
        var m = tmp[r0 + x];
        if (y > 0 && tmp[r0 - w + x] < m) m = tmp[r0 - w + x];
        if (y < h - 1 && tmp[r0 + w + x] < m) m = tmp[r0 + w + x];
        i = (r0 + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = m; d[i + 3] = 255;
      }
    }
    og.putImageData(im, 0, 0);
    return out;
  }
  function hwPad(inner, pad) {
    var c = hwCanvas(inner.width + pad * 2, inner.height + pad * 2);
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(inner, pad, pad);
    return c;
  }
  /* kind: 'gray' (soft, engine thresholds) | 'bin' (our Sauvola+dilate).
     Returns the canvas plus the mapping back to source fractions. */
  function prepHandwriting(src, kind, base) {
    var b = base || hwBase(src, 2400);
    var inner = kind === 'bin' ? hwSauvola(b.canvas) : b.canvas;
    var pad = 32;
    return {
      canvas: hwPad(inner, pad), scale: b.scale, pad: pad,
      srcW: src.width, srcH: src.height, base: b
    };
  }
  function hwLetters(x) { return String(x || '').replace(/[^\p{L}\p{N}]/gu, '').length; }
  /* Attempt score: confidence, weak-word and garbage ratios, and —
     when comparing attempts on the SAME page (maxLetters given) —
     coverage. Measured 2027-01-01: a PSM that silently drops half
     the page can report the highest confidence, so coverage must
     outweigh confidence or the "best" attempt loses text. Pure +
     exported for tests. */
  function scoreHandwriting(r, maxLetters) {
    var text = (r && r.text) || '';
    var tokens = text.split(/\s+/).filter(Boolean);
    var garbage = tokens.filter(function (t) { return !/[\p{L}\p{N}]/u.test(t); }).length;
    var words = (r && r.words) || [];
    var letterWords = words.filter(function (w) { return /[\p{L}\p{N}]/u.test(w.t || ''); });
    var low = letterWords.filter(function (w) { return (w.c == null ? 100 : w.c) < 50; }).length;
    var lowRatio = letterWords.length ? low / letterWords.length : 0;
    var garbageRatio = tokens.length ? garbage / tokens.length : 0;
    var coverage = maxLetters > 0
      ? 60 * Math.min(1, hwLetters(text) / maxLetters)
      : Math.min(15, hwLetters(text) / 20);
    return ((r && r.confidence) || 0) + coverage
      - 25 * lowRatio - 30 * garbageRatio;
  }
  function hwResult(data, prep, attemptId) {
    var raw = [];
    var push = function (w) {
      var b = w && w.bbox;
      if (!b || !w.text || !String(w.text).trim()) return;
      raw.push(w);
    };
    if (data && Array.isArray(data.words) && data.words.length) data.words.forEach(push);
    else if (data) (data.blocks || []).forEach(function (bl) {
      (bl.paragraphs || []).forEach(function (p) {
        (p.lines || []).forEach(function (ln) { (ln.words || []).forEach(push); });
      });
    });
    var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
    var words = raw.map(function (w) {
      var b = w.bbox;
      return {
        t: w.text, c: Math.round(w.confidence == null ? 100 : w.confidence), a: 0,
        x: [
          clamp(((b.x0 - prep.pad) / prep.scale) / prep.srcW),
          clamp(((b.y0 - prep.pad) / prep.scale) / prep.srcH),
          clamp(((b.x1 - prep.pad) / prep.scale) / prep.srcW),
          clamp(((b.y1 - prep.pad) / prep.scale) / prep.srcH)
        ]
      };
    });
    var lines = [];
    if (data) (data.blocks || []).forEach(function (bl) {
      (bl.paragraphs || []).forEach(function (p) {
        (p.lines || []).forEach(function (ln) {
          /* Every letter word stays, weak or not — named, not deleted. */
          var ok = (ln.words || []).filter(function (w) { return /[\p{L}\p{N}]/u.test(w.text || ''); });
          if (ok.length) lines.push(ok.map(function (w) { return w.text; }).join(' '));
        });
      });
    });
    var text = lines.join('\n') || String((data && data.text) || '').trim();
    var lowWords = words
      .filter(function (w) { return w.c < 50 && /[\p{L}\p{N}]/u.test(w.t); })
      .map(function (w) { return w.t; });
    var result = {
      words: words, text: text, angle: 0,
      confidence: (data && data.confidence) || 0,
      lowWords: lowWords, attempt: attemptId, handwriting: true
    };
    result.score = scoreHandwriting(result);
    return result;
  }
  /* Attempt order is measured, not guessed (2027-01-01, two simulated
     handwriting pages, real pack engine): bin+PSM4 was fastest and
     best on the hard page, gray+Sauvola+PSM3 best on the cleaner
     page/Arabic, bin+PSM6 the coverage fallback. Tesseract's
     thresholding_method 1 (adaptive Otsu) was catastrophic here
     (CER >3, 17-22s/page) and is deliberately never used. */
  var HW_ATTEMPTS = [
    { id: 'bin-dilate-psm4', kind: 'bin', label: 'خط يد: تقوية الخطوط الرفيعة',
      params: { tessedit_pageseg_mode: '4', thresholding_method: '0', preserve_interword_spaces: '1', user_defined_dpi: '300' } },
    { id: 'gray-sauvola-psm3', kind: 'gray', label: 'خط يد: قراءة ناعمة (Sauvola)',
      params: { tessedit_pageseg_mode: '3', thresholding_method: '2', preserve_interword_spaces: '1', user_defined_dpi: '300' } },
    { id: 'bin-dilate-psm6', kind: 'bin', label: 'خط يد: كتلة نص كاملة',
      params: { tessedit_pageseg_mode: '6', thresholding_method: '0', preserve_interword_spaces: '1', user_defined_dpi: '300' } }
  ];
  /* Multi-attempt handwriting read on an existing pack worker.
     opts: {onProgress(frac,label), isCancelled(), maxAttempts,
            restoreParams} — worker params are always restored, so the
     printed path and parallel lanes are unaffected. Return shape
     matches the library's ocrSmart ({words,text,angle,confidence,
     lowWords}) plus {attempt, attempts:[{id,confidence,letters,
     score,ms}]} so the UI can state honestly what won. */
  async function recognizeHandwriting(worker, canvas, opts) {
    opts = opts || {};
    var checkCancel = function () {
      if (opts.isCancelled && opts.isCancelled()) throw cancelledError();
    };
    var plan = HW_ATTEMPTS.slice(0, Math.max(1, Math.min(HW_ATTEMPTS.length, opts.maxAttempts || 3)));
    var base = hwBase(canvas, 2400);
    var preps = {};
    var results = [], meta = [];
    try {
      for (var i = 0; i < plan.length; i++) {
        checkCancel();
        var at = plan[i];
        if (opts.onProgress) opts.onProgress(0.15 + 0.7 * (i / plan.length), at.label);
        if (!preps[at.kind]) preps[at.kind] = prepHandwriting(canvas, at.kind, base);
        if (worker.setParameters) await worker.setParameters(at.params).catch(function () {});
        checkCancel();
        var t0 = Date.now();
        var r = await worker.recognize(preps[at.kind].canvas, {}, { blocks: true });
        var result = hwResult(r && r.data, preps[at.kind], at.id);
        results.push(result);
        meta.push({
          id: at.id, confidence: Math.round(result.confidence),
          letters: hwLetters(result.text), lowWords: result.lowWords.length,
          score: 0, ms: Date.now() - t0
        });
        /* Strong enough: do not burn his time/battery on more tries.
           Threshold is strict — a confident partial page must not
           stop the coverage attempts (measured failure mode). */
        if (result.confidence >= 85 && hwLetters(result.text) >= 30 &&
            result.lowWords.length <= Math.max(2, result.words.length * 0.15)) break;
      }
    } finally {
      if (worker.setParameters) {
        await worker.setParameters(opts.restoreParams || {
          tessedit_pageseg_mode: '3', thresholding_method: '0',
          preserve_interword_spaces: '1', user_defined_dpi: '300'
        }).catch(function () {});
      }
    }
    /* Coverage-aware pick across attempts on this page. */
    var maxLetters = results.reduce(function (m, r2) { return Math.max(m, hwLetters(r2.text)); }, 0);
    var best = null;
    results.forEach(function (r2, idx) {
      r2.score = scoreHandwriting(r2, maxLetters);
      meta[idx].score = Math.round(r2.score * 10) / 10;
      if (!best || r2.score > best.score) best = r2;
    });
    if (opts.onProgress) opts.onProgress(0.95, 'خط يد: اختيرت أقوى محاولة (' + best.attempt + ')');
    best.attempts = meta;
    return best;
  }

  window.ApexOcrOffline = {
    download: download, createWorker: createWorker,
    getWorker: getWorker, dropWorker: dropWorker, warmup: warmup,
    isDone: isDone, verifyPresent: verifyPresent,
    totalBytes: TOTAL, totalMB: mb(TOTAL),
    missingMB: function () { return mb(missingBytes); },
    cacheName: CACHE,
    handwritingLabel: HW_LABEL, handwritingNote: HW_NOTE,
    handwritingPref: handwritingPref, setHandwritingPref: setHandwritingPref,
    prepHandwriting: prepHandwriting, scoreHandwriting: scoreHandwriting,
    recognizeHandwriting: recognizeHandwriting,
    handwritingAttempts: HW_ATTEMPTS.map(function (a) { return a.id; })
  };
})();
