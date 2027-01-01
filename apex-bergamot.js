/* APEX — Mozilla Bergamot (Firefox Translations) EN->AR, offline.
   Fariss 2027-01-01: «اعمل موزيلا بزر تحميل مرة واحدة فقط واقدر اشوف
   شريط التنزيل جاري». Nothing downloads until he presses the button.
   One press downloads engine + model (~40.9MB) with a live progress
   bar, stores every file in Cache Storage, and from then on sentence
   translation runs fully offline on-device. Engine: @browsermt/
   bergamot-translator 0.4.9 (MPL-2.0). Model: Mozilla en-ar v2.2
   (MPL-2.0) via the pinned Hugging Face mirror manifest sizes/sha256.
   The dictionary stays for instant single words; Bergamot is for
   sentences/paragraphs. No pronunciation. */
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
  function isDone() { try { return localStorage.getItem(DONE_KEY) === '1'; } catch (e) { return false; } }

  function sha256(buf) {
    return crypto.subtle.digest('SHA-256', buf).then(function (h) {
      return Array.from(new Uint8Array(h)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }

  /* One press only: sequential download, live byte progress, resume by
     skipping files already complete in cache (a Zain cut never restarts
     from zero), sha256 verified for the three model files. */
  function download(onProgress) {
    if (downloading) return downloading;
    downloading = (async function () {
      var cache = await caches.open(CACHE);
      var doneBytes = 0;
      for (var i = 0; i < FILES.length; i++) {
        var f = FILES[i];
        var hit = await cache.match(f.key);
        if (hit) {
          var hb = await hit.clone().arrayBuffer();
          if (hb.byteLength === f.size) { doneBytes += f.size; onProgress(doneBytes, TOTAL, f.key); continue; }
        }
        var res = await fetch(f.url, { credentials: 'omit' });
        if (!res.ok || !res.body) throw new Error('تعذر تحميل ' + f.key + ' (' + res.status + ')');
        var reader = res.body.getReader(), chunks = [], got = 0;
        for (;;) {
          var r = await reader.read();
          if (r.done) break;
          chunks.push(r.value); got += r.value.byteLength;
          onProgress(doneBytes + got, TOTAL, f.key);
        }
        var buf = await new Blob(chunks).arrayBuffer();
        if (buf.byteLength !== f.size) throw new Error('حجم ' + f.key + ' غير مكتمل — أعد المحاولة، المكتمل محفوظ');
        if (f.sha && (await sha256(buf)) !== f.sha) throw new Error('فحص سلامة ' + f.key + ' فشل — لم يُحفظ');
        await cache.put(f.key, new Response(buf, { headers: { 'Content-Type': f.type || 'application/octet-stream' } }));
        doneBytes += f.size; onProgress(doneBytes, TOTAL, f.key);
      }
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
      var wasmBuf = await cachedBuf('bergamot.wasm');
      var wasmUrl = URL.createObjectURL(new Blob([wasmBuf], { type: 'application/wasm' }));
      var engineJs = await cachedText('bergamot-worker.js');
      var engineUrl = blobUrl(engineJs, 'text/javascript');
      var workerJs = await cachedText('translator-worker.js');
      workerJs = workerJs
        .replace("new URL('./bergamot-translator-worker.wasm', self.location)", JSON.stringify(wasmUrl))
        .replace("importScripts('bergamot-translator-worker.js')", 'importScripts(' + JSON.stringify(engineUrl) + ')');
      var workerUrl = blobUrl(workerJs, 'text/javascript');
      var mainJs = await cachedText('translator.js');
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

  function translate(text) {
    return getTranslator().then(function (t) {
      return t.translate({ from: 'en', to: 'ar', text: String(text || ''), html: false });
    }).then(function (r) { return r.target.text; });
  }

  /* UI block mounted inside the term-lens card. */
  function mount(el, text) {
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
        ? '🌐 ترجم بـ Mozilla (أوفلاين)'
        : '⬇️ تحميل نموذج Mozilla مرة واحدة (' + mb(TOTAL) + 'MB)';
    }
    label();
    btn.addEventListener('click', function () {
      btn.disabled = true; msg.hidden = true;
      var run = function () {
        msg.hidden = false; msg.textContent = 'جاري الترجمة بنموذج Mozilla على جهازك…';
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
          btn.disabled = false;
        });
      };
      if (isDone()) { run(); return; }
      bar.hidden = false; pct.hidden = false;
      pct.textContent = 'جاري التنزيل… 0%';
      download(function (done, total) {
        var p = Math.min(100, Math.round(done / total * 100));
        fill.style.width = p + '%';
        pct.textContent = 'جاري التنزيل… ' + p + '% (' + mb(done) + ' / ' + mb(total) + 'MB)';
      }).then(function () {
        fill.style.width = '100%';
        pct.textContent = 'اكتمل التحميل ✅ النموذج محفوظ على جهازك ويشتغل أوفلاين بعد كده بدون تحميل تاني.';
        label(); run();
      }).catch(function (err) {
        pct.textContent = 'وقف التحميل: ' + (err && err.message || err) + ' — اضغط الزر تاني ويكمل من محل ما وقف، المكتمل ما بيتنزل من جديد.';
        btn.disabled = false;
      });
    });
  }

  window.ApexBergamot = { mount: mount, download: download, translate: translate,
                          isDone: isDone, totalBytes: TOTAL };
})();
