/* APEX — Mozilla Bergamot (Firefox Translations) EN->AR, offline.
   Fariss 2027-01-01: «اعمل موزيلا بزر تحميل مرة واحدة فقط واقدر اشوف
   شريط التنزيل جاري». Nothing downloads until he presses the button.
   One press downloads engine + model (~40.9MB) with a live progress
   bar, stores every file in Cache Storage, and from then on sentence
   translation runs fully offline on-device. Engine: @browsermt/
   bergamot-translator 0.4.9 (MPL-2.0). Model: Mozilla en-ar v2.2
   (MPL-2.0) via the pinned Hugging Face mirror manifest sizes/sha256.
   Fariss 2027-01-01: «بعد انزل الحرمة حقت الترجمة برضو بترجم
   بالقاموس المحلي عايز يترجم بالنموذج ترجمة فورية» — once the model
   is downloaded it is the translator: it runs automatically, first,
   with no button press; the local dictionary is only the fallback if
   the model itself fails (and the pre-download path). No pronunciation. */
(function () {
  'use strict';
  var CACHE = 'apex-bergamot-enar-v1';
  var DONE_KEY = 'apex_bergamot_enar_done_v1';
  var CDN = 'https://cdn.jsdelivr.net/npm/@browsermt/bergamot-translator@0.4.9/';
  var HF = 'https://huggingface.co/truonglx558597/app-translate-bergamot-models/resolve/main/models/en-ar/2.2/';
  var FILES = [
    { key: 'translator.js', url: CDN + 'translator.js', size: 30661, type: 'text/javascript' },
    { key: 'translator-worker.js', url: CDN + 'worker/translator-worker.js', size: 17191, type: 'text/javascript' },
    { key: 'bergamot-worker.js', url: CDN + 'worker/bergamot-translator-worker.js', size: 80474, type: 'text/javascript' },
    { key: 'bergamot.wasm', url: CDN + 'worker/bergamot-translator-worker.wasm', size: 5174294, type: 'application/wasm' },
    { key: 'lex.bin', url: HF + 'lex.50.50.enar.s2t.bin', size: 3139692, sha: '2b7194817c5dd9225ca90c0d908cc92e1d6d1f45625781a5feb037ac568d6a61' },
    { key: 'vocab.spm', url: HF + 'vocab.enar.spm', size: 863591, sha: '8d93c54aa5e2044c416ec680b5ff9af0227bd698521666e8b1a1ea1b041fbae8' },
    { key: 'model.bin', url: HF + 'model.enar.intgemm.alphas.bin', size: 31561787, sha: 'ae659d7045fc2e5d6ba50583586a5d94ee4358d92c019847e37b57a0e627faa8' }
  ];
  var TOTAL = FILES.reduce(function (s, f) { return s + f.size; }, 0);
  var downloading = null, translatorP = null;

  function mb(n) { return (n / 1048576).toFixed(1); }
  /* Fariss 2027-01-01 screenshot: «تعذّرت ترجمة Mozilla: ملف النموذج
     غير موجود» although he had downloaded it. Root: the service
     worker's activate cleanup deleted every apex-* cache not in its
     keep set, and this model cache was not in it — every app update
     wiped the downloaded model while the localStorage done-flag
     survived, so isDone() claimed ready and translate dead-ended.
     Fixed in the SW keep set; here the flag is never trusted alone:
     the actual files are verified, and if any are missing the flag
     is cleared and the one-press button returns to complete only
     the missing bytes (saved parts/files are never re-downloaded). */
  var verified = null; /* null=unknown, true=all files present, false=missing */
  var missingBytes = 0, verifyP = null, warmDone = false, warmP = null;
  /* Fariss 2027-01-01 «عايزها لحظية»: a model translation he already
     got must never be computed twice. Successful results are cached
     in memory + localStorage (capped, oldest dropped) and returned
     synchronously on repeat; the lens also shows an instant local
     result while the model works, so no tap ever waits on the model. */
  var TCACHE_KEY = 'apex_bergamot_tcache_v1', TCACHE_MAX = 300, tcache = null;
  function tkey(text) { return String(text || '').trim().toLowerCase().replace(/\s+/g, ' '); }
  function tcacheLoad() {
    if (tcache) return tcache;
    try { tcache = JSON.parse(localStorage.getItem(TCACHE_KEY) || '{}') || {}; }
    catch (e) { tcache = {}; }
    return tcache;
  }
  function cached(text) {
    var v = tcacheLoad()[tkey(text)];
    return typeof v === 'string' && v ? v : null;
  }
  function tcachePut(text, ar) {
    if (!ar) return;
    var c = tcacheLoad(), k = tkey(text);
    if (c[k] === ar) return;
    delete c[k]; c[k] = ar;
    var keys = Object.keys(c);
    while (keys.length > TCACHE_MAX) delete c[keys.shift()];
    try { localStorage.setItem(TCACHE_KEY, JSON.stringify(c)); } catch (e) {}
  }
  function isWarm() { return warmDone; }
  function flagDone() { try { return localStorage.getItem(DONE_KEY) === '1'; } catch (e) { return false; } }
  function isDone() { return flagDone() && verified !== false; }
  /* Fariss 2027-01-01 video: one word, «جاري الترجمة» for over a
     minute. Root causes: (1) verifyPresent copied ALL ~40.9MB through
     arrayBuffer() on EVERY mount and EVERY translate; (2) warmup only
     constructed the translator object — Bergamot loads/compiles the
     model lazily on the first real translate, so the first tap paid
     the whole WASM+model load; (3) no timeout, so a slow/hung worker
     spun forever with no dictionary fallback. Fixes below: memoized
     size-only verification, a real dummy-translate warmup at boot,
     and a hard translate timeout that falls back honestly while the
     model keeps warming in the background. */
  async function verifyPresent() {
    if (verified === true) return true;
    if (verifyP) return verifyP;
    verifyP = (async function () {
      try {
        var cache = await caches.open(CACHE);
        var sizes = await Promise.all(FILES.map(async function (f) {
          var hit = await cache.match(f.key);
          return hit ? (await hit.blob()).size : -1;
        }));
        var missing = 0;
        for (var i = 0; i < FILES.length; i++)
          if (sizes[i] !== FILES[i].size) missing += FILES[i].size;
        missingBytes = missing;
        verified = missing === 0;
        if (!verified && flagDone()) { try { localStorage.removeItem(DONE_KEY); } catch (e) {} }
        return verified;
      } catch (e) { return verified === true; }
      finally { verifyP = null; }
    })();
    return verifyP;
  }

  function sha256(buf) {
    return crypto.subtle.digest('SHA-256', buf).then(function (h) {
      return Array.from(new Uint8Array(h)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }

  /* One press only, truly resumable (Fariss 2027-01-01: download
     stopped at 13% — exactly where the engine files end and the
     Hugging Face model files begin). Root causes fixed: (1) HF now
     redirects model files to us.aws.cdn.hf.co, which the CSP did not
     allow, so the first model fetch died at 13%; (2) resume only
     skipped WHOLE files, so a cut inside the 31.6MB model restarted
     it from zero; (3) no stall watchdog or retry, so a hung Zain
     connection froze the bar forever. Now: 512KB parts, each part
     saved to Cache Storage the moment it lands, Range requests for
     missing parts only, 45s no-bytes watchdog, automatic retries
     with backoff, and progress that starts from what is already
     saved on the device. */
  var PART = 524288, STALL_MS = 45000, MAX_TRIES = 10;
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function partKey(f, i) { return f.key + '.part.' + i; }
  function partCount(f) { return Math.ceil(f.size / PART); }
  function partSize(f, i) { return Math.min(PART, f.size - i * PART); }

  async function fetchPart(f, i, onBytes) {
    var start = i * PART, end = start + partSize(f, i) - 1;
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var timer = null;
    function arm() {
      if (!ctl) return;
      clearTimeout(timer);
      timer = setTimeout(function () { ctl.abort(); }, STALL_MS);
    }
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

  function download(onProgress) {
    if (downloading) return downloading;
    downloading = (async function () {
      var cache = await caches.open(CACHE);
      /* First pass: count everything already saved (whole files and
         parts) so the bar resumes from the real position, not 0. */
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
          var base = saved, blob = null, lastErr = null;
          for (var t = 1; t <= MAX_TRIES && !blob; t++) {
            try {
              blob = await fetchPart(f2, b, function (got) {
                onProgress(base + got, TOTAL, f2.key, '');
              });
            } catch (e) {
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
        if (f2.sha && (await sha256(buf)) !== f2.sha) {
          for (var d = 0; d < partCount(f2); d++) await cache.delete(partKey(f2, d));
          throw new Error('فحص سلامة ' + f2.key + ' فشل — حُذفت أجزاؤه فقط، اضغط الزر لإعادة تحميله');
        }
        await cache.put(f2.key, new Response(buf, { headers: { 'Content-Type': f2.type || 'application/octet-stream' } }));
        for (var e2 = 0; e2 < partCount(f2); e2++) await cache.delete(partKey(f2, e2));
      }
      verified = true; missingBytes = 0;
      try { localStorage.setItem(DONE_KEY, '1'); } catch (e) {}
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      return true;
    })();
    downloading.catch(function () { downloading = null; });
    return downloading;
  }

  async function cachedText(key) {
    var cache = await caches.open(CACHE);
    var r = await cache.match(key);
    if (!r) throw new Error('ملف النموذج غير موجود على الجهاز');
    return r.text();
  }
  async function cachedBuf(key) {
    var cache = await caches.open(CACHE);
    var r = await cache.match(key);
    if (!r) throw new Error('ملف النموذج غير موجود على الجهاز');
    return r.arrayBuffer();
  }
  function blobUrl(text, type) { return URL.createObjectURL(new Blob([text], { type: type })); }

  /* Build the translator purely from cached files (offline): patch the
     three relative references (worker script, engine script, wasm) to
     blob URLs of the cached copies, and feed model buffers from cache. */
  function getTranslator() {
    if (translatorP) return translatorP;
    translatorP = (async function () {
      var got = await Promise.all([cachedBuf('bergamot.wasm'), cachedText('bergamot-worker.js'),
                                   cachedText('translator-worker.js'), cachedText('translator.js')]);
      var wasmUrl = URL.createObjectURL(new Blob([got[0]], { type: 'application/wasm' }));
      var engineUrl = blobUrl(got[1], 'text/javascript');
      var workerJs = got[2];
      workerJs = workerJs
        .replace("new URL('./bergamot-translator-worker.wasm', self.location)", JSON.stringify(wasmUrl))
        .replace("importScripts('bergamot-translator-worker.js')", 'importScripts(' + JSON.stringify(engineUrl) + ')');
      var workerUrl = blobUrl(workerJs, 'text/javascript');
      var mainJs = got[3];
      mainJs = mainJs.replace("new URL('./worker/translator-worker.js', import.meta.url)", JSON.stringify(workerUrl));
      var mod = await import(blobUrl(mainJs, 'text/javascript'));
      var Backing = mod.TranslatorBacking;
      class ApexBacking extends Backing {
        async loadModelRegistery() { return [{ from: 'en', to: 'ar' }]; }
        async loadTranslationModel() {
          var parts = await Promise.all([cachedBuf('model.bin'), cachedBuf('lex.bin'), cachedBuf('vocab.spm')]);
          return { model: parts[0], shortlist: parts[1], vocabs: [parts[2]],
                   config: { 'gemm-precision': 'int8shiftAlphaAll' } };
        }
      }
      return new mod.LatencyOptimisedTranslator({ backing: new ApexBacking({}), pivotLanguage: null, downloadTimeout: 0 });
    })();
    translatorP.catch(function () { translatorP = null; });
    return translatorP;
  }

  function rawTranslate(text) {
    var hit = cached(text);
    if (hit) { warmDone = true; return Promise.resolve(hit); }
    return verifyPresent().then(function (ok) {
      if (!ok) throw new Error('ملف النموذج غير موجود على الجهاز — اضغط زر إكمال تحميل Mozilla ويكمل الناقص فقط');
      return getTranslator();
    }).then(function (t) {
      return t.translate({ from: 'en', to: 'ar', text: String(text || ''), html: false });
    }).then(function (r) {
      warmDone = true; tcachePut(text, r.target.text); return r.target.text;
    });
  }
  /* Never spin forever: warm model gets 12s, cold first load 30s,
     then reject so the lens shows the labeled dictionary fallback.
     The underlying load keeps running and marks warmDone, so the
     next tap is instant instead of paying the load again. */
  function translate(text) {
    var work = rawTranslate(text);
    var limit = warmDone ? 12000 : 30000;
    return Promise.race([work, sleep(limit).then(function () {
      throw new Error('نموذج Mozilla أخذ وقتاً طويلاً في التجهيز على الجهاز');
    })]);
  }

  /* Warm the translator in the background once the model is on the
     device, so the first tap translates instantly instead of paying
     the WASM/model load then. Idle-scheduled, never blocks boot, and
     only when already downloaded — nothing is fetched here. */
  function warmup() {
    if (!flagDone() || warmDone) return Promise.resolve(warmDone);
    if (warmP) return warmP;
    /* A dummy translate is the only thing that forces Bergamot to
       load + compile the model in its worker; constructing the
       translator alone left the first real tap paying everything. */
    warmP = rawTranslate('test').then(function () { return true; })
      .catch(function () { return false; })
      .then(function (ok) { warmP = null; return ok; });
    return warmP;
  }
  if (flagDone()) {
    /* «لحظية»: start loading/compiling the model in its worker right
       after first paint (deferred script, 250ms), not after window
       load + idle — by the time he opens a sheet and taps a word the
       model is already warm. Nothing downloads; files are on device.
       Returning to the app re-warms if the worker was killed. */
    verifyPresent();
    setTimeout(function () { warmup(); }, 250);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !warmDone) warmup();
    });
  }

  /* UI block mounted inside the term-lens card. When the model is
     already downloaded this auto-runs immediately (no press); the
     button only exists to start the one-time download. onDownloaded
     lets the lens reopen the card model-first the moment the
     download completes, replacing the dictionary result. */
  function mount(el, text, onDownloaded) {
    if (!el || !text || !/[a-z]/i.test(text)) return;
    var box = document.createElement('div');
    box.className = 'atl-berg';
    box.innerHTML =
      '<style>.atl-berg{margin-top:10px}.atl-berg .bar{height:12px;border-radius:7px;background:rgba(127,127,127,.25);overflow:hidden;margin-top:6px}' +
      '.atl-berg .fill{height:100%;width:0%;background:var(--accent,#2e7d5b);transition:width .25s}' +
      '.atl-berg .pct{font-size:12px;opacity:.8;margin-top:4px}</style>' +
      '<div class="atl-row"><button type="button" class="atl-btn primary"></button></div>' +
      '<div class="bar" hidden><div class="fill"></div></div><div class="pct" hidden></div>' +
      '<div class="atl-msg" hidden></div>';
    el.appendChild(box);
    var btn = box.querySelector('button'), bar = box.querySelector('.bar'),
        fill = box.querySelector('.fill'), pct = box.querySelector('.pct'),
        msg = box.querySelector('.atl-msg');
    function label() {
      btn.textContent = isDone()
        ? '🌐 Mozilla يترجم فوراً (أوفلاين)'
        : (verified === false && missingBytes > 0 && missingBytes < TOTAL)
          ? '⬇️ إكمال تحميل نموذج Mozilla (الناقص ' + mb(missingBytes) + 'MB فقط)'
          : '⬇️ تحميل نموذج Mozilla مرة واحدة (' + mb(TOTAL) + 'MB)';
    }
    label();
    var run = function () {
      btn.disabled = true;
      msg.hidden = false; msg.textContent = 'جاري الترجمة بنموذج Mozilla فوراً على جهازك…';
      translate(text).then(function (ar) {
        msg.textContent = '';
        var d = document.createElement('div');
        d.className = 'atl-ar'; d.textContent = ar;
        var s = document.createElement('div');
        s.className = 'atl-src'; s.textContent = 'Mozilla Bergamot — ترجمة عصبية أوفلاين على جهازك، بدون نت';
        msg.appendChild(d); msg.appendChild(s);
        btn.disabled = false;
      }).catch(function (err) {
        msg.textContent = 'تعذّرت ترجمة Mozilla: ' + (err && err.message || err) + ' — ترجمة القاموس فوق شغالة.';
        label();
        btn.disabled = false;
      });
    };
    /* Model already on device: translate NOW, no press needed — but
       verify the files are really there first (an old update could
       have wiped them while the flag survived). Missing files turn
       the button back into one-press completion of the missing
       bytes only, with the cause stated honestly. */
    var wasFlag = flagDone();
    verifyPresent().then(function (ok) {
      label();
      if (!ok && wasFlag) {
        msg.hidden = false;
        msg.textContent = 'النموذج كان منزّل على جهازك، لكن تحديثاً سابقاً مسح ملفاته بالغلط. اضغط زر التحميل مرة واحدة ويكمل الناقص فقط — وبعد الإصلاح ده التحديثات ما حتمسحه تاني.';
      }
      if (isDone()) { run(); }
    });
    btn.addEventListener('click', function () {
      if (isDone()) { run(); return; }
      btn.disabled = true; msg.hidden = true;
      bar.hidden = false; pct.hidden = false;
      pct.textContent = 'جاري التنزيل… 0%';
      download(function (done, total, key, note) {
        var p = Math.min(100, Math.round(done / total * 100));
        fill.style.width = p + '%';
        pct.textContent = (note ? note + ' ' : 'جاري التنزيل… ') + p + '% (' + mb(done) + ' / ' + mb(total) + 'MB)';
      }).then(function () {
        fill.style.width = '100%';
        pct.textContent = 'اكتمل التحميل ✅ النموذج محفوظ على جهازك ويشتغل أوفلاين بعد كده بدون تحميل تاني.';
        label(); warmup();
        /* Immediately retranslate with the model: the lens reopens
           this card model-first, replacing the dictionary result. */
        if (onDownloaded) onDownloaded(); else run();
      }).catch(function (err) {
        pct.textContent = 'وقف التحميل: ' + (err && err.message || err) + ' — اضغط الزر تاني ويكمل من محل ما وقف، المكتمل ما بيتنزل من جديد.';
        btn.disabled = false;
      });
    });
  }

  window.ApexBergamot = { mount: mount, download: download, translate: translate,
                          isDone: isDone, warmup: warmup, verifyPresent: verifyPresent,
                          cached: cached, isWarm: isWarm, totalBytes: TOTAL };
})();
