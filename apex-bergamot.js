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
  var missingBytes = 0;
  function flagDone() { try { return localStorage.getItem(DONE_KEY) === '1'; } catch (e) { return false; } }
  function isDone() { return flagDone() && verified !== false; }
  var verifyP = null;
  function verifyPresent() {
    /* Fariss 2027-01-02: two sentences froze the whole phone. Root:
       this copied all 40.9MB through arrayBuffer() on EVERY card open
       and EVERY translate, on the main thread. Now: blob().size only
       (no copy), verified once per session, promise shared. */
    if (verifyP) return verifyP;
    verifyP = verifyPresentOnce();
    verifyP.then(function (ok) { if (!ok) verifyP = null; }, function () { verifyP = null; });
    return verifyP;
  }
  async function verifyPresentOnce() {
    try {
      var cache = await caches.open(CACHE), missing = 0;
      for (var i = 0; i < FILES.length; i++) {
        var f = FILES[i], hit = await cache.match(f.key);
        if (!hit || (await hit.blob()).size !== f.size) missing += f.size;
      }
      missingBytes = missing;
      verified = missing === 0;
      if (!verified && flagDone()) { try { localStorage.removeItem(DONE_KEY); } catch (e) {} }
      return verified;
    } catch (e) { return verified === true; }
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
        if (hit && (await hit.blob()).size === f.size) {
          st.whole = true; saved += f.size;
        } else {
          if (hit) await cache.delete(f.key);
          for (var j = 0; j < partCount(f); j++) {
            var ph = await cache.match(partKey(f, j));
            if (ph && (await ph.blob()).size === partSize(f, j)) {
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
  var blobUrls = [];
  var workerLoadsModel = false; /* patched worker reads model from Cache Storage itself */
  function getTranslator() {
    if (translatorP) return translatorP;
    translatorP = (async function () {
      var engineJs = await cachedText('bergamot-worker.js');
      var engineUrl = blobUrl(engineJs, 'text/javascript'); blobUrls.push(engineUrl);
      var workerJs = await cachedText('translator-worker.js');
      /* Fariss 2027-01-02 «ترجمة جملة التلفون كلو علق»: the model
         buffers (35MB) were copied into main-thread memory, kept
         resident in the backing map, structured-cloned into the
         worker, then copied again into WASM aligned memory — several
         full copies plus a 128MB workspace beside PDF/anatomy froze
         the whole phone. Now the WORKER reads model+wasm straight
         from Cache Storage; the main thread never holds them. If the
         pinned library text ever changes, patches miss and the old
         buffer path still works (workerLoadsModel stays false). */
      var wasmLine = "const response = await self.fetch(new URL('./bergamot-translator-worker.wasm', self.location));";
      var wasmPatched = workerJs.indexOf(wasmLine) > -1;
      if (wasmPatched) {
        workerJs = workerJs.replace(wasmLine,
          "const _wc = await caches.open('" + CACHE + "');" +
          "const response = await _wc.match('bergamot.wasm');" +
          "if (!response) throw new Error('bergamot.wasm missing from cache');");
      } else {
        var wasmBuf = await cachedBuf('bergamot.wasm');
        var wasmUrl = URL.createObjectURL(new Blob([wasmBuf], { type: 'application/wasm' }));
        blobUrls.push(wasmUrl);
        workerJs = workerJs.replace("new URL('./bergamot-translator-worker.wasm', self.location)", JSON.stringify(wasmUrl));
      }
      var loadSig = 'loadTranslationModel({from, to}, buffers) {';
      workerLoadsModel = workerJs.indexOf(loadSig) > -1;
      if (workerLoadsModel) {
        workerJs = workerJs.replace(loadSig,
          'async loadTranslationModel({from, to}, buffers) {' +
          'if (!buffers.model || !buffers.model.byteLength) {' +
          "const _c = await caches.open('" + CACHE + "');" +
          "const _g = async k => { const r = await _c.match(k); if (!r) throw new Error('model file missing: ' + k); return r.arrayBuffer(); };" +
          "buffers = { model: await _g('model.bin'), shortlist: await _g('lex.bin'), vocabs: [await _g('vocab.spm')], config: buffers.config };" +
          '}');
      }
      workerJs = workerJs
        .replace("importScripts('bergamot-translator-worker.js')", 'importScripts(' + JSON.stringify(engineUrl) + ')');
      var workerUrl = blobUrl(workerJs, 'text/javascript'); blobUrls.push(workerUrl);
      var mainJs = await cachedText('translator.js');
      mainJs = mainJs.replace("new URL('./worker/translator-worker.js', import.meta.url)", JSON.stringify(workerUrl));
      var mainUrl = blobUrl(mainJs, 'text/javascript'); blobUrls.push(mainUrl);
      var mod = await import(mainUrl);
      var Backing = mod.TranslatorBacking;
      class ApexBacking extends Backing {
        async loadModelRegistery() { return [{ from: 'en', to: 'ar' }]; }
        async loadTranslationModel() {
          if (workerLoadsModel) {
            /* Empty buffers: the worker fills them from cache itself,
               so no 35MB copy ever lives on the main thread. */
            return { model: new ArrayBuffer(0), shortlist: new ArrayBuffer(0),
                     vocabs: [new ArrayBuffer(0)],
                     config: { 'gemm-precision': 'int8shiftAlphaAll' } };
          }
          var parts = await Promise.all([cachedBuf('model.bin'), cachedBuf('lex.bin'), cachedBuf('vocab.spm')]);
          return { model: parts[0], shortlist: parts[1], vocabs: [parts[2]],
                   config: { 'gemm-precision': 'int8shiftAlphaAll' } };
        }
      }
      /* Fariss 2027-01-02 root fix: the library expects the backing as the
       SECOND argument; inside options it was ignored, the default backing
       fetched the registry from the network, CSP blocked it and offline
       translation hung forever. */
      return new mod.LatencyOptimisedTranslator({ pivotLanguage: null, downloadTimeout: 0 }, new ApexBacking({}));
    })();
    translatorP.catch(function () { translatorP = null; });
    return translatorP;
  }

  /* Latest-only queue: ONE active job + ONE pending job. Tapping
     word after word used to stack full sentence translations behind
     each other, saturating the CPU for minutes — the phone froze
     even after he stopped tapping. A newer request now supersedes
     the pending one (rejected with .superseded, UI stays silent). */
  var activeJob = null, pendingJob = null, idleTimer = null;
  function supersededError() {
    var e = new Error('superseded'); e.superseded = true; return e;
  }
  function releaseTranslator() {
    /* Free the resident model (~200MB with WASM workspace) when idle
       or wedged, so it never sits beside PDF/anatomy eating RAM.
       Next tap rebuilds it from cache in about a second. */
    var p = translatorP; translatorP = null;
    blobUrls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    blobUrls = [];
    if (p) p.then(function (t) {
      try { if (t.backing && t.backing.buffers) t.backing.buffers.clear(); } catch (e) {}
      try { return t.delete(); } catch (e) {}
    }).catch(function () {});
  }
  function armIdleRelease() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (!activeJob && !pendingJob) releaseTranslator();
    }, 60000);
  }
  function translate(text) {
    clearTimeout(idleTimer);
    return new Promise(function (resolve, reject) {
      var job = { text: String(text || ''), resolve: resolve, reject: reject };
      if (!activeJob) { runJob(job); return; }
      if (pendingJob) pendingJob.reject(supersededError());
      pendingJob = job;
    });
  }
  function runJob(job) {
    activeJob = job;
    translateChunked(job.text).then(job.resolve, job.reject).then(function () {
      activeJob = null;
      if (pendingJob) { var next = pendingJob; pendingJob = null; runJob(next); }
      else armIdleRelease();
    });
  }
  /* Split long text at sentence boundaries into <=220-char chunks,
     translated one by one with a breather between: one 2000-char
     batch made Marian allocate its full workspace at once. */
  function chunkText(text) {
    var clean = String(text || '').slice(0, 2000).trim();
    if (clean.length <= 220) return clean ? [clean] : [];
    var parts = clean.match(/[^.!?\n]+[.!?\n]*/g) || [clean], chunks = [], cur = '';
    parts.forEach(function (part) {
      part = part.trim();
      while (part.length > 220) {
        var cut = part.lastIndexOf(' ', 220);
        if (cut < 80) cut = 220;
        if (cur) { chunks.push(cur); cur = ''; }
        chunks.push(part.slice(0, cut).trim());
        part = part.slice(cut).trim();
      }
      if (!part) return;
      if (cur && (cur.length + 1 + part.length) > 220) { chunks.push(cur); cur = part; }
      else cur = cur ? cur + ' ' + part : part;
    });
    if (cur) chunks.push(cur);
    return chunks;
  }
  function paintFirst() {
    /* Let the card paint and the tap finish before any heavy work,
       so the phone never feels stuck on the tap itself. */
    return new Promise(function (r) {
      if (window.requestAnimationFrame) {
        requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(r, 0); }); });
      } else setTimeout(r, 0);
    });
  }
  async function translateChunked(text) {
    var chunks = chunkText(text);
    if (!chunks.length) return '';
    var ok = await verifyPresent();
    if (!ok) throw new Error('ملف النموذج غير موجود على الجهاز — اضغط زر إكمال تحميل Mozilla ويكمل الناقص فقط');
    await paintFirst();
    var out = [];
    for (var i = 0; i < chunks.length; i++) {
      out.push(await translateOnce(chunks[i], i === 0));
      if (i + 1 < chunks.length) await sleep(30); /* worker breather */
    }
    return out.join(' ');
  }
  function translateOnce(text, first) {
    return getTranslator().then(function (t) {
      return Promise.race([
        t.translate({ from: 'en', to: 'ar', text: text, html: false }),
        new Promise(function (_, reject) {
          setTimeout(function () {
            /* A wedged inference must not hold the phone hostage:
               kill the worker so CPU/RAM are freed immediately.
               The next tap rebuilds it clean from cache. */
            releaseTranslator();
            reject(new Error('انتهت مهلة ترجمة النموذج — أعد المحاولة'));
          }, first ? 20000 : 10000);
        })
      ]);
    }).then(function (r) { return r.target.text; });
  }

  /* Warm the translator in the background once the model is on the
     device, so the first tap translates instantly instead of paying
     the WASM/model load then. Idle-scheduled, never blocks boot, and
     only when already downloaded — nothing is fetched here. */
  function warmup() {
    if (!flagDone()) return Promise.resolve(false);
    return verifyPresent().then(function (ok) {
      if (!ok) return false;
      return getTranslator().then(function () { return true; });
    }).catch(function () { return false; });
  }
  /* No automatic boot warmup: loading the 35MB model in the
     background made the whole phone lag after opening (Fariss
     2027-01-02). The model loads once, on first translation tap. */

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
    var running = false;
    var run = function () {
      if (running) return; running = true;
      btn.disabled = true;
      msg.hidden = false; msg.textContent = 'جاري الترجمة بنموذج Mozilla فوراً على جهازك…';
      translate(text).then(function (ar) {
        msg.textContent = '';
        var d = document.createElement('div');
        d.className = 'atl-ar'; d.textContent = ar;
        var s = document.createElement('div');
        s.className = 'atl-src'; s.textContent = 'Mozilla Bergamot — ترجمة عصبية أوفلاين على جهازك، بدون نت';
        msg.appendChild(d); msg.appendChild(s);
        btn.disabled = false; running = false;
      }).catch(function (err) {
        if (err && err.superseded) { btn.disabled = false; running = false; return; }
        msg.textContent = 'تعذّرت ترجمة Mozilla: ' + (err && err.message || err) + ' — ترجمة القاموس فوق شغالة.';
        label();
        btn.disabled = false; running = false;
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
        label();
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
                          chunkText: chunkText, totalBytes: TOTAL };
})();
