/* APEX — Mozilla Bergamot (Firefox Translations) EN<->AR, offline.
   Fariss 2027-01-01: «اعمل موزيلا بزر تحميل مرة واحدة فقط واقدر اشوف
   شريط التنزيل جاري». Nothing downloads until he presses the button.
   One press per direction downloads engine + model with a live
   progress bar, stores every file in Cache Storage, and from then on
   sentence translation runs fully offline on-device. Engine:
   @browsermt/bergamot-translator 0.4.9 (MPL-2.0), shared by both
   directions: whichever direction downloads first brings the engine,
   the other direction copies it locally from cache — the engine
   bytes are never downloaded twice. Models: Mozilla en-ar v2.2 and
   ar-en v2.2 (MPL-2.0) via the pinned Hugging Face mirror; sizes and
   sha256 cross-verified 2027-01-01 against Mozilla's official
   Remote Settings translations-models registry (identical hashes).
   Fariss 2027-01-01: «بعد انزل الحرمة حقت الترجمة برضو بترجم
   بالقاموس المحلي عايز يترجم بالنموذج ترجمة فورية» — once a model
   is downloaded it is the translator for its direction: it runs
   automatically, first, with no button press; the local dictionary
   is only the fallback if the model itself fails (and the
   pre-download path). Direction is detected from the text itself
   (Arabic letters vs Latin letters). Arabic base is الفصحى (MSA —
   what the Mozilla ar-en model is trained on); whether Sudanese
   Arabic becomes core or a later add-on is Fariss's still-open
   decision and is NOT decided here. No pronunciation. */
(function () {
  'use strict';
  var CDN = 'https://cdn.jsdelivr.net/npm/@browsermt/bergamot-translator@0.4.9/';
  var ENGINE_FILES = [
    { key: 'translator.js', url: CDN + 'translator.js', size: 30661, type: 'text/javascript' },
    { key: 'translator-worker.js', url: CDN + 'worker/translator-worker.js', size: 17191, type: 'text/javascript' },
    { key: 'bergamot-worker.js', url: CDN + 'worker/bergamot-translator-worker.js', size: 80474, type: 'text/javascript' },
    { key: 'bergamot.wasm', url: CDN + 'worker/bergamot-translator-worker.wasm', size: 5174294, type: 'application/wasm' }
  ];
  var ENGINE_BYTES = ENGINE_FILES.reduce(function (s, f) { return s + f.size; }, 0);
  var HF = 'https://huggingface.co/truonglx558597/app-translate-bergamot-models/resolve/main/models/';
  /* Each direction owns its cache + done-flag + translator, so one
     direction can never break the other. Cache names keep the
     apex-bergamot- prefix the service worker's activate guard
     already preserves across app updates (k.indexOf('apex-bergamot-')
     !== 0), so neither model is wiped by an update. */
  var DIRS = {
    'en-ar': {
      from: 'en', to: 'ar', cache: 'apex-bergamot-enar-v1',
      doneKey: 'apex_bergamot_enar_done_v1', suffix: '',
      modelFiles: [
        { key: 'lex.bin', url: HF + 'en-ar/2.2/lex.50.50.enar.s2t.bin', size: 3139692, sha: '2b7194817c5dd9225ca90c0d908cc92e1d6d1f45625781a5feb037ac568d6a61' },
        { key: 'vocab.spm', url: HF + 'en-ar/2.2/vocab.enar.spm', size: 863591, sha: '8d93c54aa5e2044c416ec680b5ff9af0227bd698521666e8b1a1ea1b041fbae8' },
        { key: 'model.bin', url: HF + 'en-ar/2.2/model.enar.intgemm.alphas.bin', size: 31561787, sha: 'ae659d7045fc2e5d6ba50583586a5d94ee4358d92c019847e37b57a0e627faa8' }
      ]
    },
    'ar-en': {
      from: 'ar', to: 'en', cache: 'apex-bergamot-aren-v1',
      doneKey: 'apex_bergamot_aren_done_v1', suffix: ' عربي→إنجليزي',
      modelFiles: [
        { key: 'lex.bin', url: HF + 'ar-en/2.2/lex.50.50.aren.s2t.bin', size: 4627200, sha: '4b45f14dbea40d368093a13563fc1ca48457ee70c1291c82b206f3baff210081' },
        { key: 'vocab.spm', url: HF + 'ar-en/2.2/vocab.aren.spm', size: 860035, sha: '51b4ee3f828d10015464523d0b4f5a6c086b0b2a9bde716a581001cf6c260366' },
        { key: 'model.bin', url: HF + 'ar-en/2.2/model.aren.intgemm.alphas.bin', size: 31561787, sha: '7b7af0282dc5f4d8805b9a298c2fa828967e3f09ca10f1942ebeea0b2cfc12fa' }
      ]
    }
  };
  Object.keys(DIRS).forEach(function (id) {
    var d = DIRS[id];
    d.id = id;
    d.files = ENGINE_FILES.concat(d.modelFiles);
    d.modelBytes = d.modelFiles.reduce(function (s, f) { return s + f.size; }, 0);
    d.total = ENGINE_BYTES + d.modelBytes;
    d.downloading = null; d.translatorP = null;
    d.verified = null; /* null=unknown, true=all files present, false=missing */
    d.missingBytes = 0;
  });
  function dirOf(id) { return DIRS[id] || DIRS['en-ar']; }
  function otherDir(d) { return d.id === 'en-ar' ? DIRS['ar-en'] : DIRS['en-ar']; }

  /* Direction from the text: Arabic-script letters vs Latin letters,
     majority wins (a medical Arabic sentence quoting one English term
     still goes ar-en; an English sentence with an Arabic gloss still
     goes en-ar). No letters at all defaults to en-ar, the original. */
  function detectDir(text) {
    var s = String(text || '');
    var ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
    var la = (s.match(/[a-z]/gi) || []).length;
    return ar > 0 && ar >= la ? 'ar-en' : 'en-ar';
  }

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
  function flagDone(d) { try { return localStorage.getItem(d.doneKey) === '1'; } catch (e) { return false; } }
  function isDone(id) { var d = dirOf(id); return flagDone(d) && d.verified !== false; }

  /* The engine is identical for both directions. If this direction's
     cache lacks an engine file but the other direction's cache has
     it (correct size), copy it locally — zero network, zero data —
     so the second direction only ever downloads its model files. */
  async function ensureEngineCopied(d) {
    var copied = 0;
    try {
      var cache = await caches.open(d.cache);
      var other = null;
      for (var i = 0; i < ENGINE_FILES.length; i++) {
        var f = ENGINE_FILES[i], hit = await cache.match(f.key);
        if (hit && (await hit.clone().arrayBuffer()).byteLength === f.size) continue;
        if (!other) other = await caches.open(otherDir(d).cache);
        var oh = await other.match(f.key);
        if (oh && (await oh.clone().arrayBuffer()).byteLength === f.size) {
          await cache.put(f.key, oh.clone());
          copied += f.size;
        }
      }
    } catch (e) {}
    return copied;
  }

  async function verifyPresent(id) {
    var d = dirOf(id);
    try {
      await ensureEngineCopied(d);
      var cache = await caches.open(d.cache), missing = 0;
      for (var i = 0; i < d.files.length; i++) {
        var f = d.files[i], hit = await cache.match(f.key);
        if (!hit || (await hit.clone().arrayBuffer()).byteLength !== f.size) missing += f.size;
      }
      d.missingBytes = missing;
      d.verified = missing === 0;
      if (!d.verified && flagDone(d)) { try { localStorage.removeItem(d.doneKey); } catch (e) {} }
      return d.verified;
    } catch (e) { return d.verified === true; }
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
     saved on the device. Same machinery serves both directions. */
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

  function download(onProgress, id) {
    var d = dirOf(id);
    if (d.downloading) return d.downloading;
    d.downloading = (async function () {
      var copied = await ensureEngineCopied(d);
      var cache = await caches.open(d.cache);
      /* First pass: count everything already saved (whole files and
         parts) so the bar resumes from the real position, not 0. */
      var state = [], saved = 0;
      for (var i = 0; i < d.files.length; i++) {
        var f = d.files[i], st = { file: f, whole: false, parts: {} };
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
      onProgress(saved, d.total, '', copied > 0 && saved === ENGINE_BYTES
        ? 'المحرك موجود على جهازك من الاتجاه التاني — بيتنزل النموذج بس…'
        : saved > 0 ? 'استئناف من المحفوظ على جهازك…' : '');
      for (var a = 0; a < state.length; a++) {
        var st2 = state[a], f2 = st2.file;
        if (st2.whole) continue;
        for (var b = 0; b < partCount(f2); b++) {
          if (st2.parts[b]) continue;
          var base = saved, blob = null, lastErr = null;
          for (var t = 1; t <= MAX_TRIES && !blob; t++) {
            try {
              blob = await fetchPart(f2, b, function (got) {
                onProgress(base + got, d.total, f2.key, '');
              });
            } catch (e) {
              lastErr = e;
              onProgress(base, d.total, f2.key,
                'انقطع الاتصال — إعادة محاولة تلقائية ' + t + '/' + MAX_TRIES + '، المحفوظ ما بيضيع…');
              if (t < MAX_TRIES) await sleep(Math.min(30000, 2000 * t));
            }
          }
          if (!blob) throw new Error('تعذر تحميل جزء من ' + f2.key + ' بعد ' + MAX_TRIES +
            ' محاولات (' + (lastErr && lastErr.message || lastErr) + ') — اضغط الزر ويكمل من نفس النقطة');
          await cache.put(partKey(f2, b), new Response(blob));
          saved += partSize(f2, b);
          onProgress(saved, d.total, f2.key, '');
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
          for (var dd = 0; dd < partCount(f2); dd++) await cache.delete(partKey(f2, dd));
          throw new Error('فحص سلامة ' + f2.key + ' فشل — حُذفت أجزاؤه فقط، اضغط الزر لإعادة تحميله');
        }
        await cache.put(f2.key, new Response(buf, { headers: { 'Content-Type': f2.type || 'application/octet-stream' } }));
        for (var e2 = 0; e2 < partCount(f2); e2++) await cache.delete(partKey(f2, e2));
      }
      d.verified = true; d.missingBytes = 0;
      try { localStorage.setItem(d.doneKey, '1'); } catch (e) {}
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      return true;
    })();
    d.downloading.catch(function () { d.downloading = null; });
    return d.downloading;
  }

  async function cachedText(d, key) {
    var cache = await caches.open(d.cache);
    var r = await cache.match(key);
    if (!r) throw new Error('ملف النموذج غير موجود على الجهاز');
    return r.text();
  }
  async function cachedBuf(d, key) {
    var cache = await caches.open(d.cache);
    var r = await cache.match(key);
    if (!r) throw new Error('ملف النموذج غير موجود على الجهاز');
    return r.arrayBuffer();
  }
  function blobUrl(text, type) { return URL.createObjectURL(new Blob([text], { type: type })); }

  /* Build the translator purely from cached files (offline): patch the
     three relative references (worker script, engine script, wasm) to
     blob URLs of the cached copies, and feed model buffers from cache.
     One translator per direction, built only when that direction is
     used or warmed — the other direction's model is never loaded. */
  function getTranslator(d) {
    if (d.translatorP) return d.translatorP;
    d.translatorP = (async function () {
      var wasmBuf = await cachedBuf(d, 'bergamot.wasm');
      var wasmUrl = URL.createObjectURL(new Blob([wasmBuf], { type: 'application/wasm' }));
      var engineJs = await cachedText(d, 'bergamot-worker.js');
      var engineUrl = blobUrl(engineJs, 'text/javascript');
      var workerJs = await cachedText(d, 'translator-worker.js');
      workerJs = workerJs
        .replace("new URL('./bergamot-translator-worker.wasm', self.location)", JSON.stringify(wasmUrl))
        .replace("importScripts('bergamot-translator-worker.js')", 'importScripts(' + JSON.stringify(engineUrl) + ')');
      var workerUrl = blobUrl(workerJs, 'text/javascript');
      var mainJs = await cachedText(d, 'translator.js');
      mainJs = mainJs.replace("new URL('./worker/translator-worker.js', import.meta.url)", JSON.stringify(workerUrl));
      var mod = await import(blobUrl(mainJs, 'text/javascript'));
      var Backing = mod.TranslatorBacking;
      class ApexBacking extends Backing {
        async loadModelRegistery() { return [{ from: d.from, to: d.to }]; }
        async loadTranslationModel() {
          var parts = await Promise.all([cachedBuf(d, 'model.bin'), cachedBuf(d, 'lex.bin'), cachedBuf(d, 'vocab.spm')]);
          return { model: parts[0], shortlist: parts[1], vocabs: [parts[2]],
                   config: { 'gemm-precision': 'int8shiftAlphaAll' } };
        }
      }
      return new mod.LatencyOptimisedTranslator({ backing: new ApexBacking({}), pivotLanguage: null, downloadTimeout: 0 });
    })();
    d.translatorP.catch(function () { d.translatorP = null; });
    return d.translatorP;
  }

  /* translate(text) detects the direction from the text; an explicit
     direction id ('en-ar' | 'ar-en') overrides detection. */
  function translate(text, id) {
    var d = dirOf(id || detectDir(text));
    return verifyPresent(d.id).then(function (ok) {
      if (!ok) throw new Error('ملف النموذج غير موجود على الجهاز — اضغط زر إكمال تحميل Mozilla ويكمل الناقص فقط');
      return getTranslator(d);
    }).then(function (t) {
      return t.translate({ from: d.from, to: d.to, text: String(text || ''), html: false });
    }).then(function (r) { return r.target.text; });
  }

  /* Warm the translator in the background once a model is on the
     device, so the first tap translates instantly instead of paying
     the WASM/model load then. Idle-scheduled, never blocks boot, and
     only when already downloaded — nothing is fetched here. With no
     argument, warms every downloaded direction, one after the other. */
  function warmup(id) {
    var list = id ? [dirOf(id)] : Object.keys(DIRS).map(dirOf);
    var chain = Promise.resolve(false);
    list.forEach(function (d) {
      chain = chain.then(function (any) {
        if (!flagDone(d)) return any;
        return verifyPresent(d.id).then(function (ok) {
          if (!ok) return any;
          return getTranslator(d).then(function () { return true; });
        }).catch(function () { return any; });
      });
    });
    return chain;
  }
  if (Object.keys(DIRS).some(function (id) { return flagDone(DIRS[id]); })) {
    Object.keys(DIRS).forEach(function (id) { if (flagDone(DIRS[id])) verifyPresent(id); });
    var scheduleWarm = function () {
      if (window.requestIdleCallback) window.requestIdleCallback(function () { warmup(); }, { timeout: 8000 });
      else setTimeout(warmup, 3000);
    };
    if (document.readyState === 'complete') scheduleWarm();
    else window.addEventListener('load', scheduleWarm);
  }

  /* UI block mounted inside the term-lens card. Direction comes from
     the text itself. When that direction's model is already
     downloaded this auto-runs immediately (no press); the button
     only exists to start the one-time download. onDownloaded lets
     the lens reopen the card model-first the moment the download
     completes, replacing the dictionary result. */
  function mount(el, text, onDownloaded) {
    if (!el || !text || (!/[a-z]/i.test(text) && !/[\u0600-\u06FF]/.test(text))) return;
    var d = dirOf(detectDir(text));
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
      /* Real bytes still to download, once verified: a second
         direction whose engine is already on the device shows only
         its model size, never the full standalone size. */
      var partial = d.verified === false && d.missingBytes > 0 && d.missingBytes < d.total;
      var resume = partial && (flagDone(d) || d.missingBytes < d.modelBytes || d.id === 'en-ar');
      btn.textContent = isDone(d.id)
        ? '🌐 Mozilla' + d.suffix + ' يترجم فوراً (أوفلاين)'
        : resume
          ? '⬇️ إكمال تحميل نموذج Mozilla' + d.suffix + ' (الناقص ' + mb(d.missingBytes) + 'MB فقط)'
          : partial
            ? '⬇️ تحميل نموذج Mozilla' + d.suffix + ' مرة واحدة (' + mb(d.missingBytes) + 'MB — المحرك موجود على جهازك)'
            : '⬇️ تحميل نموذج Mozilla' + d.suffix + ' مرة واحدة (' + mb(d.total) + 'MB)';
    }
    label();
    var run = function () {
      btn.disabled = true;
      msg.hidden = false; msg.textContent = 'جاري الترجمة بنموذج Mozilla فوراً على جهازك…';
      translate(text, d.id).then(function (out) {
        msg.textContent = '';
        var dv = document.createElement('div');
        dv.className = 'atl-ar'; dv.textContent = out;
        if (d.id === 'ar-en') { dv.style.direction = 'ltr'; dv.style.textAlign = 'left'; }
        var s = document.createElement('div');
        s.className = 'atl-src';
        s.textContent = 'Mozilla Bergamot — ترجمة عصبية أوفلاين على جهازك، بدون نت' +
          (d.id === 'ar-en' ? ' (عربي فصيح→إنجليزي)' : '');
        msg.appendChild(dv); msg.appendChild(s);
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
    var wasFlag = flagDone(d);
    verifyPresent(d.id).then(function (ok) {
      label();
      if (!ok && wasFlag) {
        msg.hidden = false;
        msg.textContent = 'النموذج كان منزّل على جهازك، لكن تحديثاً سابقاً مسح ملفاته بالغلط. اضغط زر التحميل مرة واحدة ويكمل الناقص فقط — وبعد الإصلاح ده التحديثات ما حتمسحه تاني.';
      }
      if (isDone(d.id)) { run(); }
    });
    btn.addEventListener('click', function () {
      if (isDone(d.id)) { run(); return; }
      btn.disabled = true; msg.hidden = true;
      bar.hidden = false; pct.hidden = false;
      pct.textContent = 'جاري التنزيل… 0%';
      download(function (done, total, key, note) {
        var p = Math.min(100, Math.round(done / total * 100));
        fill.style.width = p + '%';
        pct.textContent = (note ? note + ' ' : 'جاري التنزيل… ') + p + '% (' + mb(done) + ' / ' + mb(total) + 'MB)';
      }, d.id).then(function () {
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
                          detectDir: detectDir,
                          totalBytes: DIRS['en-ar'].total,
                          totals: { 'en-ar': DIRS['en-ar'].total, 'ar-en': DIRS['ar-en'].total },
                          modelBytes: { 'en-ar': DIRS['en-ar'].modelBytes, 'ar-en': DIRS['ar-en'].modelBytes },
                          caches: { 'en-ar': DIRS['en-ar'].cache, 'ar-en': DIRS['ar-en'].cache } };
})();
