/* APEX v10+ — pick-video: (34) silence-skipping smart speed +
   (35) live translation under the video, Zolai/Gemini by user choice.
   Trial, DEVICE UNVERIFIED. Coordinator wires it, e.g.
   <script defer src="apex-pick-video.js?v=10"></script> after
   apex-video-link.js. Zero network until the user presses a button.
   Honesty notes baked into the UI:
   - Silence speed uses Web Audio Analyser on the player element
     ('.vp-card video, .doc-split video', same as apex-video-link.js).
     createMediaElementSource is called at most once per element
     (WeakMap) and never for a cross-origin source without CORS,
     because that would mute the video; failures say so plainly.
   - Speech recognition hears the MICROPHONE, not the video track:
     the lecture must play aloud; headphones will not be heard, and
     the browser may send mic audio to its recognition service.
   - Old video-translator.js / apex-vt.js inspected: 146KB/575KB,
     module-scoped (__d), lazy project UI, Gemini chunk upload, no
     SpeechRecognition and no global API to reuse without breaking
     lightness — only its SRT/VTT cue-parsing idea is reused here in
     miniature. Nothing of it is imported or called. */
(function () {
  'use strict';
  if (window.__apexPickVideo) return; window.__apexPickVideo = true;
  if (window.top !== window.self) return; // main pane only, never nested

  var TR_KEY = 'apex-pick-video-tr-v1';       // {videoId:[{id,t,src,ar,prov,at,error?}]}
  var LANG_KEY = 'apex-pick-video-lang';
  var MAX_ENTRIES = 400;                      // per video, oldest dropped
  var SIL_RMS = 0.008, SPEECH_RMS = 0.018;    // hysteresis band between = quiet speech, never boost
  var SIL_MS = 700, TICK_MS = 120;

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var fmtT = function (s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(x).padStart(2, '0');
  };
  var uid = function () { return 'pv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  var loadAll = function () { try { return JSON.parse(localStorage.getItem(TR_KEY) || '{}'); } catch (e) { return {}; } };
  function saveEntriesFor(vid, list) {
    if (!vid) return;
    try {
      var d = loadAll();
      if (list && list.length) d[vid] = list.slice(-MAX_ENTRIES); else delete d[vid];
      localStorage.setItem(TR_KEY, JSON.stringify(d));
    } catch (e) { /* quota: translation still shows for this session */ }
  }
  function museName() {
    try { return (window.ApexMuseRelay && window.ApexMuseRelay.museName && window.ApexMuseRelay.museName()) || 'Muse'; }
    catch (e) { return 'Muse'; }
  }
  /* Provider choice: same store/shape as apex-term-lens.js. */
  function providerChoice() {
    try {
      var f = JSON.parse(localStorage.getItem('apex_feature_provider_v1') || '{}');
      if (f['pick-video'] === 'muse' || f['pick-video'] === 'gemini') return f['pick-video'];
    } catch (e) {}
    return localStorage.getItem('fariss_ai_provider2') === 'muse' ? 'muse' : 'gemini';
  }
  function setProviderChoice(p) {
    try {
      var f = JSON.parse(localStorage.getItem('apex_feature_provider_v1') || '{}');
      f['pick-video'] = p; localStorage.setItem('apex_feature_provider_v1', JSON.stringify(f));
    } catch (e) {}
  }

  /* ---------- provider call (mimics askProvider in apex-term-lens.js) ---------- */
  function askProvider(prompt, prov, maxTokens) {
    if (prov === 'muse') {
      if (!window.ApexMuseRelay || !window.ApexMuseRelay.ask)
        return Promise.reject(new Error('اربط ' + museName() + ' أولًا من زره داخل APEX، أو اختر جيمني.'));
      return window.ApexMuseRelay.ask(prompt, {}).then(function (r) {
        var t = String((r && r.text) || '').trim();
        if (!t) throw new Error('وصل رد فارغ من ' + museName() + ' — أعد المحاولة.');
        return t;
      });
    }
    var key = '';
    try { key = (window.ApexKeyPolicy && window.ApexKeyPolicy.getGeminiKey()) || ''; } catch (e) {}
    if (!key) return Promise.reject(new Error('جيمني يحتاج مفتاحك المحفوظ في APEX — أضفه من إعدادات الذكاء، أو اختر ' + museName() + '.'));
    var model = localStorage.getItem('fariss_ai_model_gemini') || 'gemini-2.5-flash';
    return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens || 1024, temperature: 0.2 }
      })
    }).then(function (r) {
      if (!r.ok) throw new Error('جيمني رفض الطلب (' + r.status + ') — راجع المفتاح أو النموذج في الإعدادات.');
      return r.json();
    }).then(function (j) {
      var parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
      var t = parts.map(function (p) { return p.text || ''; }).join('').trim();
      if (!t) throw new Error('وصل رد فارغ من جيمني — أعد المحاولة.');
      return t;
    });
  }
  function translatePrompt(text) {
    return 'ترجم كلام محاضرة طبية إلى العربية الفصحى الواضحة لطالب طب، مع إبقاء المصطلحات الطبية الإنجليزية كما هي بين قوسين عند الحاجة. ' +
      'إن كان النص عربيًا أعد صياغته عربية واضحة مصححة. أعد الترجمة فقط بلا شرح وبلا مقدمة.\nالنص:\n"""' + text + '"""';
  }
  function batchPrompt(texts) {
    return 'ترجم كل سطر مرقم من كلام محاضرة طبية إلى العربية الفصحى الواضحة لطالب طب، مع إبقاء المصطلحات الطبية الإنجليزية كما هي عند الحاجة. ' +
      'إن كان السطر عربيًا أعد صياغته عربية واضحة مصححة. أعد نفس الترقيم فقط، سطرًا واحدًا لكل ترجمة، بالشكل: الرقم|الترجمة — بلا شرح وبلا مقدمة.\n' +
      texts.map(function (t, i) { return (i + 1) + '|' + t.replace(/\s+/g, ' '); }).join('\n');
  }

  /* ---------- styles (compact, no wasted space, calm colors) ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.apv-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:6px 2px 2px}',
    '.apv-btn{min-height:40px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(10,15,30,.55);color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}',
    '.apv-btn:active{transform:scale(.97)}',
    '.apv-btn.on{background:var(--accent,#172B3A);border-color:transparent}',
    '.apv-status{flex:1 1 100%;font-size:12.5px;line-height:1.6;color:#fff;opacity:.92}',
    '.apv-status:empty{display:none}',
    '#apv-chip{position:absolute;top:8px;inset-inline-start:8px;z-index:6;display:none;padding:4px 10px;border-radius:999px;background:rgba(10,15,30,.72);color:#fff;font-size:13px;font-weight:800;pointer-events:none;max-width:86%}',
    '#apv-chip.on{display:block}',
    '#apv-bar{margin-top:6px;padding:10px 12px;border:1px solid var(--border,#ccc);border-radius:14px;background:var(--surface,#fff);color:var(--text,#111);font-family:inherit;box-sizing:border-box;max-height:46dvh;overflow-y:auto}',
    '#apv-bar.apv-fs{position:absolute;inset-inline:8px;bottom:70px;z-index:6;margin:0;background:rgba(8,12,22,.88);color:#fff;border-color:rgba(255,255,255,.25);max-height:56%}',
    '.apv-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.apv-head b{flex:1;font-size:16px;min-width:110px}',
    '.apv-mini{min-height:40px;padding:6px 12px;border-radius:10px;border:1px solid var(--border,#ccc);background:transparent;color:inherit;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap}',
    '#apv-bar.apv-fs .apv-mini{border-color:rgba(255,255,255,.35)}',
    '.apv-mini.act{background:var(--accent,#172B3A);color:#fff;border-color:transparent}',
    '.apv-mini:disabled{opacity:.45;cursor:default}',
    '.apv-cap{font-size:19px;font-weight:800;line-height:1.75;padding:6px 2px 2px;word-break:break-word}',
    '.apv-src{font-size:13.5px;line-height:1.6;opacity:.75;word-break:break-word}',
    '.apv-src:empty{display:none}',
    '.apv-ctl{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding-top:8px}',
    '.apv-ctl select{min-height:40px;border-radius:10px;border:1px solid var(--border,#ccc);background:transparent;color:inherit;font:inherit;font-weight:700;padding:4px 8px}',
    '#apv-bar.apv-fs .apv-ctl select{background:rgba(8,12,22,.9)}',
    '.apv-note{font-size:12.5px;line-height:1.7;opacity:.8;padding-top:6px}',
    '.apv-warn{margin-top:8px;padding:8px 10px;border-radius:10px;border:1px solid var(--border,#ccc);font-size:13.5px;line-height:1.7}',
    '#apv-bar details{margin-top:8px}',
    '#apv-bar summary{cursor:pointer;font-weight:800;min-height:36px;display:flex;align-items:center}',
    '#apv-paste{width:100%;box-sizing:border-box;min-height:76px;padding:10px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--bg,#f7f6f2);color:inherit;font:inherit;resize:vertical}',
    '#apv-bar.apv-fs #apv-paste{background:rgba(255,255,255,.08)}',
    '.apv-msg{font-size:13px;line-height:1.7;padding-top:6px}',
    '.apv-msg:empty{display:none}',
    '.apv-list{display:flex;flex-direction:column;gap:6px;margin-top:8px}',
    '.apv-list:empty{display:none}',
    '.apv-ent{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border:1px solid var(--border,#ddd);border-radius:12px}',
    '#apv-bar.apv-fs .apv-ent{border-color:rgba(255,255,255,.22)}',
    '.apv-ent.act{outline:2px solid var(--accent,#172B3A);outline-offset:-2px}',
    '.apv-time{flex:0 0 auto;min-height:36px;padding:4px 10px;border-radius:999px;border:0;background:var(--accent,#172B3A);color:#fff;font:inherit;font-weight:900;cursor:pointer;direction:ltr}',
    '.apv-ent .tx{flex:1;min-width:0}',
    '.apv-ent .ar{font-weight:700;line-height:1.7;word-break:break-word}',
    '.apv-ent .sr{font-size:12.5px;opacity:.7;line-height:1.6;word-break:break-word}',
    '.apv-ent .er{font-size:12.5px;color:#b3261e;line-height:1.6}',
    '#apv-bar.apv-fs .apv-ent .er{color:#ffb4ab}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- shared state ---------- */
  var video = null, videoId = '', stage = null, row = null, chip = null, bar = null;
  var entries = [];
  var docId = function () {
    var m = location.hash.match(/library\/doc\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  };

  /* ================= 34) silence-skipping smart speed ================= */
  var graphs = (typeof WeakMap !== 'undefined') ? new WeakMap() : null; // video -> {ctx, analyser, buf}
  var sil = {
    on: false, timer: 0, userRate: 1, boosted: false, boostRate: 2.5,
    silenceSince: 0, suppress: false, ours: null, chipTimer: 0, mutedWarned: false
  };
  function setRate(v, r) {
    if (!v || Math.abs(v.playbackRate - r) < 0.001) return;
    sil.ours = r;
    try { v.playbackRate = r; } catch (e) { sil.ours = null; }
  }
  function showChip(text) {
    if (!chip) return;
    clearTimeout(sil.chipTimer);
    chip.textContent = text; chip.classList.add('on');
  }
  function flashChip(text, ms) {
    showChip(text);
    sil.chipTimer = setTimeout(function () { if (!sil.boosted && chip) chip.classList.remove('on'); }, ms || 4200);
  }
  function hideChip() { clearTimeout(sil.chipTimer); if (chip) chip.classList.remove('on'); }
  function setStatus(text) {
    if (!row) return;
    var s = row.querySelector('.apv-status');
    if (s && s.textContent !== text) s.textContent = text;
  }
  function boostFor(userRate) { return Math.min(4, Math.max(2.5, userRate * 1.6)); }
  function unboost() {
    if (sil.boosted && video) setRate(video, sil.userRate);
    sil.boosted = false; sil.silenceSince = 0; hideChip();
  }
  function silTick() {
    if (!sil.on || !video) return;
    if (video.paused || video.ended) { if (sil.boosted) unboost(); return; }
    if (video.muted || video.volume === 0) {
      if (sil.boosted) unboost();
      if (!sil.mutedWarned) { sil.mutedWarned = true; setStatus('⏩ الفيديو مكتوم — اختصار الصمت واقف لحد ما ترجّع الصوت، عشان ما يسرع على كلام ما سامعه.'); }
      return;
    }
    sil.mutedWarned = false;
    var g = graphs && graphs.get(video);
    if (!g) return;
    g.analyser.getFloatTimeDomainData(g.buf);
    var sum = 0;
    for (var i = 0; i < g.buf.length; i++) sum += g.buf[i] * g.buf[i];
    var rms = Math.sqrt(sum / g.buf.length);
    var now = performance.now();
    if (rms >= SPEECH_RMS) {                       // speech: back to the user's speed at once
      sil.silenceSince = 0; sil.suppress = false;
      if (sil.boosted) unboost();
    } else if (rms < SIL_RMS) {                    // true silence
      if (sil.suppress || sil.boosted) return;     // user overrode manually: wait for next speech
      if (!sil.silenceSince) { sil.silenceSince = now; return; }
      if (now - sil.silenceSince >= SIL_MS) {
        sil.boostRate = boostFor(sil.userRate);
        if (sil.boostRate > sil.userRate + 0.05) {
          setRate(video, sil.boostRate);
          sil.boosted = true;
          showChip('صمت… ⏩ ' + sil.boostRate.toFixed(2).replace(/0$/, '') + 'x');
        } else {
          sil.suppress = true; // already at max useful speed; nothing to gain
          setStatus('⏩ سرعتك أصلًا عالية (' + sil.userRate + 'x) — ما في تسريع فوقها لاختصار الصمت.');
        }
      }
    } else {
      sil.silenceSince = 0; // faint/quiet speech band: never treat as silence
    }
  }
  function stopSilence() {
    if (!sil.on) { hideChip(); return; }
    clearInterval(sil.timer); sil.timer = 0;
    if (video) setRate(video, sil.userRate); // always hand the user's speed back
    sil.on = false; sil.boosted = false; sil.silenceSince = 0; sil.suppress = false;
    hideChip(); setStatus(''); paintButtons();
  }
  function startSilence() {
    if (!video || sil.on) return;
    var fail = function (msg) { setStatus('⏩ ' + msg); flashChip('تعذّر اختصار الصمت', 3000); paintButtons(); };
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !graphs) { fail('متصفحك ما بيدعم تحليل الصوت (Web Audio) — اختصار الصمت غير متاح هنا، وسرعة الفيديو ما اتلمست.'); return; }
    /* A cross-origin source without CORS would be muted by
       createMediaElementSource and the analyser would read zeros:
       refuse up front instead of breaking the sound. */
    var src = video.currentSrc || video.src || '';
    if (/^https?:\/\//i.test(src)) {
      try {
        if (new URL(src).origin !== location.origin && video.crossOrigin == null) {
          fail('الفيديو ده من مصدر خارجي بدون سماح CORS — تحليل صوته حيكتمه، فما شغّلنا الاختصار. فيديوهات مكتبتك المحلية تشتغل عادي.');
          return;
        }
      } catch (e) { /* unparsable src: let the try below decide */ }
    }
    var g = graphs.get(video);
    if (!g) {
      try {
        var ctx = new AC();
        var source = ctx.createMediaElementSource(video); // once per element, ever
        var analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);
        analyser.connect(ctx.destination); // sound keeps playing through the graph
        g = { ctx: ctx, analyser: analyser, buf: new Float32Array(analyser.fftSize) };
        graphs.set(video, g);
      } catch (e) {
        fail('تعذّر ربط محلل الصوت بالفيديو (' + ((e && e.name) || 'خطأ') + ') — غالبًا عنصر الفيديو مربوط بمحلل تاني أو المتصفح رفض. السرعة ما اتغيرت.');
        return;
      }
    }
    var arm = function () {
      sil.userRate = video.playbackRate || 1;
      sil.on = true; sil.boosted = false; sil.silenceSince = 0; sil.suppress = false; sil.mutedWarned = false;
      clearInterval(sil.timer);
      sil.timer = setInterval(silTick, TICK_MS);
      setStatus('⏩ اختصار الصمت شغال: عند الصمت المستمر السرعة تطلع مؤقتًا لحد ' +
        boostFor(sil.userRate).toFixed(2).replace(/0$/, '') + 'x وترجع لسرعتك (' + sil.userRate +
        'x) أول ما الكلام يرجع. لو غيّرت السرعة يدويًا بنحفظ اختيارك ونرجع له.');
      paintButtons();
    };
    if (g.ctx.state === 'suspended') {
      g.ctx.resume().then(arm).catch(function () {
        fail('المتصفح موقّف الصوت التحليلي وما قدرنا نشغّله — جرّب تضغط تشغيل الفيديو أولًا ثم فعّل الاختصار.');
      });
    } else arm();
  }

  /* ================= 35) live translation under the video ================= */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var tr = {
    open: false, prov: providerChoice(),
    lang: localStorage.getItem(LANG_KEY) || 'en-US',
    rec: null, recOn: false, restartTimer: 0, errCount: 0,
    queue: [], busy: false, liveUntil: 0, cancelBatch: false,
    lastFinal: '', lastFinalAt: 0, capKey: ''
  };
  function barEl(sel) { return bar ? bar.querySelector(sel) : null; }
  function setMsg(text) { var m = barEl('.apv-msg'); if (m) m.textContent = text || ''; }
  function setCaption(ar, src) {
    var c = barEl('.apv-cap'), s = barEl('.apv-src');
    if (c) c.textContent = ar || 'الترجمة حتظهر هنا تحت الفيديو…';
    if (s) s.textContent = src ? 'الأصل: ' + src : '';
  }

  function renderList() {
    var list = barEl('.apv-list');
    if (!list) return;
    var sorted = entries.slice().sort(function (a, b) { return a.t - b.t; });
    list.innerHTML = sorted.map(function (e) {
      return '<div class="apv-ent' + (tr.capKey === e.id ? ' act' : '') + '" data-id="' + esc(e.id) + '">' +
        '<button type="button" class="apv-time" data-act="seek" title="انقل الفيديو لهذه اللحظة">' + fmtT(e.t) + '</button>' +
        '<div class="tx">' +
        (e.ar ? '<div class="ar">' + esc(e.ar) + '</div>'
              : e.error ? '<div class="er">تعذّرت الترجمة: ' + esc(e.error) + '</div>'
              : '<div class="sr">جارٍ الترجمة…</div>') +
        '<div class="sr" dir="auto">' + esc(e.src) + '</div>' +
        (e.error ? '<button type="button" class="apv-mini" data-act="retry">↻ أعد الترجمة</button>' : '') +
        '</div></div>';
    }).join('');
    var cnt = barEl('[data-x="count"]');
    if (cnt) cnt.textContent = entries.length ? 'محفوظة لهذا الفيديو: ' + entries.length : 'لا ترجمة محفوظة لهذا الفيديو بعد';
    paintButtons();
  }
  /* Show the saved line for the current moment when returning to a video. */
  function syncCaption() {
    if (!tr.open || !video || Date.now() < tr.liveUntil) return;
    var t = video.currentTime || 0, best = null;
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.ar && e.t <= t + 0.5 && (!best || e.t > best.t)) best = e;
    }
    if (best && t - best.t < 10) {
      if (tr.capKey !== best.id) {
        tr.capKey = best.id;
        setCaption(best.ar, best.src);
        var list = barEl('.apv-list');
        if (list) list.querySelectorAll('.apv-ent').forEach(function (el) {
          el.classList.toggle('act', el.dataset.id === best.id);
        });
      }
    } else if (tr.capKey) {
      tr.capKey = '';
      setCaption(entries.length ? 'شغّل الفيديو وحتظهر الترجمة المحفوظة في توقيتها…' : '', '');
    }
  }

  /* Serial translation queue: one provider call at a time (quota/data). */
  function enqueue(entry, vid, list) {
    tr.queue.push({ entry: entry, vid: vid, list: list });
    processQueue();
  }
  function processQueue() {
    if (tr.busy) return;
    var job = tr.queue.shift();
    if (!job) return;
    tr.busy = true;
    var e = job.entry;
    delete e.error;
    var p;
    try { p = askProvider(translatePrompt(e.src), tr.prov, 1024); }
    catch (err) { p = Promise.reject(err); }
    p.then(function (ar) {
      e.ar = ar; e.prov = tr.prov;
      if (job.vid === videoId && tr.open) {
        tr.liveUntil = Date.now() + 9000; tr.capKey = e.id;
        setCaption(e.ar, e.src);
      }
    }).catch(function (err) {
      e.error = (err && err.message) || 'تعذّر الوصول — تأكد من النت وحاول تاني.';
      if (job.vid === videoId && tr.open) {
        tr.liveUntil = Date.now() + 9000;
        setCaption('تعذّرت ترجمة الجملة دي — أصلها محفوظ تحت وتقدر تعيدها.', e.src);
      }
    }).then(function () {
      saveEntriesFor(job.vid, job.list);
      tr.busy = false;
      if (job.vid === videoId) renderList();
      processQueue();
    });
  }
  function addLiveEntry(srcText) {
    if (!video || !videoId) return;
    var words = srcText.split(/\s+/).length;
    /* Recognition finishes after the words were spoken: back-date a
       little so the saved line lands near its real moment (approx.). */
    var t = Math.max(0, (video.currentTime || 0) - Math.min(4, words * 0.35));
    var e = { id: uid(), t: Math.round(t * 10) / 10, src: srcText, ar: '', prov: tr.prov, at: Date.now() };
    entries.push(e);
    if (entries.length > MAX_ENTRIES) entries = entries.slice(-MAX_ENTRIES);
    saveEntriesFor(videoId, entries);
    renderList();
    enqueue(e, videoId, entries);
  }

  function paintRecBtn() {
    var b = barEl('[data-x="rec"]');
    if (!b) return;
    b.textContent = tr.recOn ? '⏹ أوقف الترجمة الفورية' : '🎙 ابدأ الاستماع والترجمة';
    b.classList.toggle('act', tr.recOn);
  }
  function stopRec() {
    tr.recOn = false;
    clearTimeout(tr.restartTimer);
    if (tr.rec) { var r = tr.rec; tr.rec = null; try { r.onend = null; r.stop(); } catch (e) {} }
    paintRecBtn();
  }
  function startRec() {
    if (!SR || tr.recOn) return;
    tr.recOn = true; tr.errCount = 0;
    paintRecBtn();
    setMsg('🎙 بنسمع من الميكروفون — شغّل صوت الفيديو على السماعة الخارجية (السماعات في ودنك ما حتتسمع)، وكل جملة حتترجم عند ' +
      (tr.prov === 'muse' ? museName() : 'جيمني') + ' وتتحفظ بتوقيتها.');
    spawnRec();
  }
  function spawnRec() {
    if (!tr.recOn) return;
    var rec;
    try { rec = new SR(); } catch (e) { stopRec(); setMsg('تعذّر بدء التعرف الصوتي في هذا المتصفح — استخدم بديل اللصق تحت.'); return; }
    tr.rec = rec;
    rec.lang = tr.lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = function (ev) {
      var interim = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var res = ev.results[i];
        var text = (res[0] && res[0].transcript || '').trim();
        if (!text) continue;
        if (res.isFinal) {
          var now = Date.now();
          if (text === tr.lastFinal && now - tr.lastFinalAt < 3000) continue; // restart duplicate
          tr.lastFinal = text; tr.lastFinalAt = now;
          if (text.length >= 2) addLiveEntry(text);
        } else interim += text + ' ';
      }
      if (interim.trim()) {
        var s = barEl('.apv-src');
        if (s) s.textContent = '🎙 ' + interim.trim();
      }
    };
    rec.onerror = function (ev) {
      var code = ev && ev.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        stopRec();
        setMsg('⛔ الميكروفون مرفوض — اسمح للمتصفح بالميكروفون من إعدادات الموقع ثم ابدأ تاني، أو استخدم بديل اللصق تحت.');
      } else if (code === 'audio-capture') {
        stopRec();
        setMsg('⛔ ما في ميكروفون متاح للتعرف الصوتي — استخدم بديل اللصق تحت.');
      } else if (code === 'network') {
        tr.errCount++;
        setMsg('خدمة التعرف الصوتي في المتصفح محتاجة نت وما وصلت (' + tr.errCount + ')…');
        if (tr.errCount >= 3) { stopRec(); setMsg('⛔ التعرف الصوتي وقف: خدمته ما بترد. تأكد من النت وابدأ تاني، أو الصق النص/ملف الترجمة تحت.'); }
      }
      /* no-speech / aborted: onend restarts quietly */
    };
    rec.onend = function () {
      if (tr.rec === rec) tr.rec = null;
      if (!tr.recOn) return;
      clearTimeout(tr.restartTimer);
      tr.restartTimer = setTimeout(spawnRec, 350); // Chrome stops periodically; keep listening
    };
    try { rec.start(); } catch (e) {
      if (++tr.errCount >= 10) { stopRec(); setMsg('⛔ التعرف الصوتي ما بيبدأ في المتصفح ده — استخدم بديل اللصق تحت.'); return; }
      clearTimeout(tr.restartTimer);
      tr.restartTimer = setTimeout(spawnRec, 600);
    }
  }

  /* ---- fallback: pasted text / SRT / VTT file (parse idea from the
         old video-translator, reimplemented light) ---- */
  function parseCues(text) {
    var raw = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (!raw) return [];
    var cues = [];
    if (raw.indexOf('-->') !== -1) {
      raw.split(/\n\s*\n/).forEach(function (block) {
        var lines = block.split('\n').filter(function (l) { return l.trim(); });
        var ti = -1, t = null;
        for (var i = 0; i < lines.length; i++) {
          var m = lines[i].match(/(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})\s*-->/);
          if (m) { ti = i; t = (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4].padEnd(3, '0')) / 1000; break; }
        }
        if (ti === -1) return;
        var txt = lines.slice(ti + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        if (txt) cues.push({ t: t, src: txt });
      });
      return cues;
    }
    raw.split(/\n+/).forEach(function (line) {
      var txt = line.replace(/^\s*\d+\s*[.)-]\s*/, '').trim();
      if (txt.length >= 2) cues.push({ t: null, src: txt });
    });
    return cues;
  }
  function translatePaste() {
    var ta = barEl('#apv-paste');
    var cues = parseCues(ta ? ta.value : '');
    if (!cues.length) { setMsg('الصق نصًا أو ملف ترجمة SRT/VTT أولًا.'); return; }
    if (!videoId) { setMsg('افتح فيديو من المكتبة أولًا عشان الترجمة تتحفظ مرتبطة به.'); return; }
    var startT = video ? (video.currentTime || 0) : 0;
    var timed = cues.some(function (c) { return c.t != null; });
    var fresh = [];
    cues.forEach(function (c, i) {
      var t = c.t != null ? c.t : startT + i * 5;
      var dup = entries.some(function (e) { return Math.abs(e.t - t) < 0.6 && e.src === c.src; });
      if (dup) return;
      var e = { id: uid(), t: Math.round(t * 10) / 10, src: c.src, ar: '', prov: tr.prov, at: Date.now() };
      entries.push(e); fresh.push(e);
    });
    if (!fresh.length) { setMsg('النص ده مترجم ومحفوظ لهذا الفيديو أصلًا — ما كررناه.'); return; }
    entries.sort(function (a, b) { return a.t - b.t; });
    if (entries.length > MAX_ENTRIES) entries = entries.slice(-MAX_ENTRIES);
    saveEntriesFor(videoId, entries);
    renderList();
    setMsg('جارٍ ترجمة ' + fresh.length + ' سطر عند ' + (tr.prov === 'muse' ? museName() : 'جيمني') + '…' +
      (timed ? '' : ' (النص بلا توقيت: اتوزع كل ٥ ثوانٍ من لحظة الفيديو الحالية تقريبًا)'));
    var stopBtn = barEl('[data-x="stopbatch"]');
    if (stopBtn) stopBtn.style.display = '';
    tr.cancelBatch = false;
    var vid = videoId, list = entries, done = 0, BATCH = 12;
    var step = function (idx) {
      if (tr.cancelBatch || idx >= fresh.length) {
        if (stopBtn) stopBtn.style.display = 'none';
        saveEntriesFor(vid, list);
        if (vid === videoId) {
          renderList(); syncCaption();
          setMsg(tr.cancelBatch
            ? '⏹ وقفنا الترجمة عند ' + done + '/' + fresh.length + ' — الباقي محفوظ كأصل وتقدر تعيده.'
            : '✓ خلصت ترجمة ' + fresh.length + ' سطر واتحفظت بتوقيتها لهذا الفيديو.');
        }
        return;
      }
      var slice = fresh.slice(idx, idx + BATCH);
      var p;
      try { p = askProvider(batchPrompt(slice.map(function (e) { return e.src; })), tr.prov, 4096); }
      catch (err) { p = Promise.reject(err); }
      p.then(function (reply) {
        var got = {};
        reply.split('\n').forEach(function (line) {
          var m = line.match(/^\s*(\d+)\s*[|.:-]\s*(.+)$/);
          if (m) got[+m[1]] = m[2].trim();
        });
        slice.forEach(function (e, i) {
          if (got[i + 1]) { e.ar = got[i + 1]; e.prov = tr.prov; delete e.error; }
          else e.error = 'ما وصلت ترجمة السطر ده في الرد — أعد ترجمته.';
        });
      }).catch(function (err) {
        slice.forEach(function (e) { e.error = (err && err.message) || 'تعذّر الوصول.'; });
      }).then(function () {
        done += slice.length;
        saveEntriesFor(vid, list);
        if (vid === videoId) {
          renderList();
          if (!tr.cancelBatch && done < fresh.length) setMsg('جارٍ الترجمة… ' + done + '/' + fresh.length);
        }
        step(idx + BATCH);
      });
    };
    step(0);
  }

  function buildBar() {
    bar = document.createElement('div');
    bar.id = 'apv-bar';
    bar.setAttribute('dir', 'rtl');
    bar.innerHTML =
      '<div class="apv-head"><b>🌐 ترجمة فورية تحت الفيديو</b>' +
      '<button type="button" class="apv-mini" data-x="prov-muse">زولاي (' + esc(museName()) + ')</button>' +
      '<button type="button" class="apv-mini" data-x="prov-gemini">جيمني</button>' +
      '<button type="button" class="apv-mini" data-x="close" aria-label="إغلاق الترجمة">✕ إغلاق</button></div>' +
      '<div class="apv-cap" aria-live="polite">الترجمة حتظهر هنا تحت الفيديو…</div>' +
      '<div class="apv-src" dir="auto"></div>' +
      (SR ? '' : '<div class="apv-warn">⚠️ التعرف الصوتي غير متوفر في هذا المتصفح، فالترجمة الفورية بالصوت ما حتشتغل هنا. ' +
        'البديل شغال: الصق نصًا أو ملف ترجمة SRT/VTT تحت وحيترجم ويتحفظ بتوقيته، والترجمة المحفوظة قبل كده بتظهر في توقيتها.</div>') +
      '<div class="apv-ctl">' +
      '<label>لغة الكلام <select data-x="lang" aria-label="لغة كلام الفيديو">' +
      '<option value="en-US">الإنجليزية</option><option value="ar-EG">العربية</option></select></label>' +
      '<button type="button" class="apv-mini" data-x="rec"' + (SR ? '' : ' disabled title="غير متوفر في هذا المتصفح"') + '>🎙 ابدأ الاستماع والترجمة</button>' +
      '<span class="apv-note" data-x="count" style="padding:0"></span>' +
      '<button type="button" class="apv-mini" data-x="clear">🗑 مسح ترجمة هذا الفيديو</button>' +
      '</div>' +
      '<div class="apv-note">التعرف بيسمع من <b>الميكروفون</b>، ما من ملف الفيديو مباشرة: شغّل الصوت على السماعة الخارجية، ' +
      'والمتصفح قد يرسل صوت الميكروفون لخدمة التعرف بتاعته. الجمل بتتبعت للمزود المختار فوق للترجمة للعربية بس بعد ما تضغط بدء، ' +
      'وبتتحفظ محليًا مرتبطة بالفيديو وتوقيتها التقريبي، وترجع تظهر عند الرجوع.</div>' +
      '<details data-x="pastebox"' + (SR ? '' : ' open') + '><summary>أو الصق نصًا / ملف ترجمة SRT/VTT وترجمه</summary>' +
      '<textarea id="apv-paste" placeholder="الصق هنا نص المحاضرة أو محتوى ملف ترجمة SRT/VTT…" aria-label="نص أو ترجمة للصق"></textarea>' +
      '<div class="apv-ctl">' +
      '<label class="apv-mini" style="display:inline-flex;align-items:center">📄 اختر ملف ترجمة' +
      '<input type="file" data-x="file" accept=".srt,.vtt,.txt,text/plain" style="display:none"></label>' +
      '<button type="button" class="apv-mini act" data-x="paste-go">ترجم الملصق</button>' +
      '<button type="button" class="apv-mini" data-x="stopbatch" style="display:none">⏹ أوقف الترجمة</button>' +
      '</div></details>' +
      '<div class="apv-msg" aria-live="polite"></div>' +
      '<div class="apv-list"></div>';
    bar.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    bar.addEventListener('click', function (e) {
      e.stopPropagation();
      var b = e.target.closest('button');
      if (!b) return;
      var x = b.dataset.x, act = b.dataset.act;
      if (x === 'close') closeBar();
      else if (x === 'prov-muse' || x === 'prov-gemini') {
        tr.prov = x === 'prov-muse' ? 'muse' : 'gemini';
        setProviderChoice(tr.prov);
        paintProv();
        setMsg('المزود المختار: ' + (tr.prov === 'muse' ? museName() : 'جيمني') + ' — حيترجم الجمل الجاية.');
      } else if (x === 'rec') { tr.recOn ? stopRec() : startRec(); }
      else if (x === 'paste-go') translatePaste();
      else if (x === 'stopbatch') { tr.cancelBatch = true; }
      else if (x === 'clear') {
        if (!entries.length) { setMsg('لا ترجمة محفوظة لهذا الفيديو أصلًا.'); return; }
        if (confirm('مسح كل الترجمة المحفوظة لهذا الفيديو (' + entries.length + ')؟')) {
          entries = []; tr.capKey = '';
          saveEntriesFor(videoId, entries);
          setCaption('', ''); renderList(); setMsg('اتمسحت ترجمة هذا الفيديو من الجهاز.');
        }
      } else if (act === 'seek' || act === 'retry') {
        var id = b.closest('.apv-ent').dataset.id;
        var e2 = entries.find(function (y) { return y.id === id; });
        if (!e2) return;
        if (act === 'seek') { if (video) { video.currentTime = e2.t; video.play().catch(function () {}); } }
        else { delete e2.error; renderList(); enqueue(e2, videoId, entries); }
      }
    });
    bar.addEventListener('change', function (e) {
      var x = e.target.dataset.x;
      if (x === 'lang') {
        tr.lang = e.target.value;
        try { localStorage.setItem(LANG_KEY, tr.lang); } catch (err) {}
        if (tr.recOn) { stopRec(); startRec(); } // restart listening in the new language
      } else if (x === 'file') {
        var f = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!f) return;
        if (f.size > 5 * 1024 * 1024) { setMsg('الملف أكبر من ٥ ميجا — ملفات الترجمة عادة أصغر بكتير، اختر ملف SRT/VTT صحيح.'); return; }
        var put = function (text) {
          var ta = barEl('#apv-paste');
          if (ta) ta.value = text;
          setMsg('اتحمّل «' + f.name + '» محليًا (' + Math.round(text.length / 1024) + 'KB) — اضغط «ترجم الملصق» عشان يتبعت للمزود المختار.');
        };
        if (f.text) f.text().then(put).catch(function () { setMsg('تعذّرت قراءة الملف — الصق محتواه يدويًا.'); });
        else {
          var r = new FileReader();
          r.onload = function () { put(String(r.result || '')); };
          r.onerror = function () { setMsg('تعذّرت قراءة الملف — الصق محتواه يدويًا.'); };
          r.readAsText(f);
        }
      }
    });
    var sel = bar.querySelector('[data-x="lang"]');
    if (sel) sel.value = tr.lang === 'ar-EG' ? 'ar-EG' : 'en-US';
    paintProv(); paintRecBtn();
    return bar;
  }
  function paintProv() {
    if (!bar) return;
    var m = barEl('[data-x="prov-muse"]'), g = barEl('[data-x="prov-gemini"]');
    if (m) m.classList.toggle('act', tr.prov === 'muse');
    if (g) g.classList.toggle('act', tr.prov === 'gemini');
  }
  function placeBar() {
    if (!bar || !stage) return;
    var fs = document.fullscreenElement === stage;
    bar.classList.toggle('apv-fs', !!fs);
    if (fs) { if (bar.parentElement !== stage) stage.appendChild(bar); }
    else if (bar.previousElementSibling !== stage) stage.after(bar);
  }
  function openBar() {
    if (!stage) return;
    if (!bar) buildBar();
    tr.open = true; tr.capKey = '';
    placeBar();
    renderList();
    setCaption(entries.length ? 'شغّل الفيديو وحتظهر الترجمة المحفوظة في توقيتها…' : '', '');
    syncCaption();
    paintButtons();
  }
  function closeBar() {
    stopRec();               // closing = stop listening, clearly
    tr.cancelBatch = true;
    tr.open = false;
    if (bar && bar.isConnected) bar.remove(); // zero wasted space when closed
    paintButtons();
  }
  document.addEventListener('fullscreenchange', function () { if (tr.open) placeBar(); });

  /* ---------- buttons in the player's own controls ---------- */
  function paintButtons() {
    if (!row || !row.isConnected) return;
    var sb = row.querySelector('[data-pv="sil"]');
    var tb = row.querySelector('[data-pv="tr"]');
    if (sb) {
      var st = sil.on ? '⏹ أوقف اختصار الصمت' : '⏩ اختصر الصمت';
      if (sb.textContent !== st) sb.textContent = st; /* write only on change */
      sb.classList.toggle('on', sil.on);
    }
    if (tb) {
      var tt = '🌐 ترجمة فورية' + (entries.length ? ' (' + entries.length + ')' : '');
      if (tb.textContent !== tt) tb.textContent = tt;
      tb.classList.toggle('on', tr.open);
    }
  }
  function buildRow() {
    row = document.createElement('div');
    row.className = 'apv-row';
    row.innerHTML =
      '<button type="button" class="apv-btn" data-pv="sil">⏩ اختصر الصمت</button>' +
      '<button type="button" class="apv-btn" data-pv="tr">🌐 ترجمة فورية</button>' +
      '<span class="apv-status" aria-live="polite"></span>';
    row.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pv]');
      if (!b) return;
      e.stopPropagation();
      if (b.dataset.pv === 'sil') { sil.on ? stopSilence() : startSilence(); }
      else { tr.open ? closeBar() : openBar(); }
    });
    return row;
  }

  /* ---------- per-element listeners (bound once per video element) ---------- */
  var bound = (typeof WeakSet !== 'undefined') ? new WeakSet() : null;
  function bindVideo(v) {
    if (!bound || bound.has(v)) return;
    bound.add(v);
    v.addEventListener('ratechange', function () {
      if (v !== video || !sil.on) return;
      if (sil.ours != null && Math.abs(v.playbackRate - sil.ours) < 0.001) { sil.ours = null; return; }
      /* Manual speed change while active: it becomes the speed we
         return to, and we stop boosting until speech is heard again
         so we never fight the user's hand. */
      sil.userRate = v.playbackRate || 1;
      if (sil.boosted) {
        sil.boosted = false; sil.suppress = true; sil.silenceSince = 0; hideChip();
        setStatus('⏩ سرعتك اليدوية (' + sil.userRate + 'x) محفوظة — ما حنسرّع فوقها لحد ما الكلام يرجع ويسكت تاني.');
      }
    });
    var rest = function () { if (v === video && sil.boosted) unboost(); };
    v.addEventListener('pause', rest);
    v.addEventListener('ended', rest);
    v.addEventListener('seeked', function () { if (v === video) sil.silenceSince = 0; });
    var lastSync = 0;
    v.addEventListener('timeupdate', function () {
      if (v !== video || !tr.open) return;
      var now = Date.now();
      if (now - lastSync < 400) return;
      lastSync = now;
      syncCaption();
    });
  }

  /* ---------- attach / teardown (same pattern as apex-video-link.js) ---------- */
  function teardown() {
    stopSilence();           // restores the user's speed on the old video
    stopRec();
    tr.cancelBatch = true;
    tr.open = false;
    if (bar && bar.isConnected) bar.remove();
    if (row && row.isConnected) row.remove();
    if (chip && chip.isConnected) chip.remove();
    tr.capKey = '';
  }
  function sync() {
    var v = document.querySelector('.vp-card video, .doc-split video');
    var id = docId();
    if (!v || !id) {
      if (video) { teardown(); video = null; videoId = ''; stage = null; entries = []; }
      return;
    }
    if (v === video && id === videoId && row && row.isConnected) {
      var ctl = stage && stage.querySelector('.vp-controls');
      if (ctl) { var tr1 = ctl.querySelector('.vp-tools-row'); if (!tr1) { tr1 = document.createElement('div'); tr1.className = 'vp-tools-row'; ctl.appendChild(tr1); } if (row.parentElement !== tr1) tr1.appendChild(row); } // shared compact tools row
      if (tr.open && bar && stage && document.fullscreenElement !== stage &&
          bar.previousElementSibling !== stage) placeBar(); // stage moved (split): bar follows
      return;
    }
    if (v !== video || id !== videoId) {
      teardown();
      video = v; videoId = id;
      entries = (loadAll()[id] || []).slice();
      bindVideo(v);
    }
    stage = v.closest('.vp-stage') || v.parentElement;
    if (!stage) return;
    var controls = stage.querySelector('.vp-controls');
    if (!row) buildRow();
    if (controls) { var tr2 = controls.querySelector('.vp-tools-row'); if (!tr2) { tr2 = document.createElement('div'); tr2.className = 'vp-tools-row'; controls.appendChild(tr2); } if (row.parentElement !== tr2) tr2.appendChild(row); }
    else if (row.parentElement !== stage) stage.appendChild(row);
    if (!chip) { chip = document.createElement('div'); chip.id = 'apv-chip'; }
    if (chip.parentElement !== stage) stage.appendChild(chip);
    if (tr.open) placeBar();
    paintButtons();
  }
  var ticking = false;
  var loop = function () {
    if (document.hidden || ticking) return;
    ticking = true; requestAnimationFrame(function () { ticking = false; sync(); });
  };
  addEventListener('hashchange', loop);
  /* perf: no MutationObserver on the whole DOM (v5.252 freeze lesson);
     route change + tap + return-to-tab + slow tick cover every mount. */
  document.addEventListener('click', loop, true);
  document.addEventListener('visibilitychange', loop);
  setInterval(loop, 4000); /* batt */
  sync();

  window.__apexPickVideoApi = {
    toggleSilence: function () { sil.on ? stopSilence() : startSilence(); },
    toggleTranslate: function () { tr.open ? closeBar() : openBar(); },
    get silenceOn() { return sil.on; },
    get boosted() { return sil.boosted; },
    get entries() { return entries.slice(); },
    get speechSupported() { return !!SR; }
  };
})();
