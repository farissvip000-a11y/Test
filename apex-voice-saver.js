/* APEX v10 voice data-saver (trial, DEVICE UNVERIFIED)
   Fariss: «ماف طريقة اقلل النت لي اقل شئ» — extreme data saving for voice.
   1) VAD silence gate: no audio is sent while silent (pre-roll kept locally).
   2) Low-rate mono: Live uplink stays PCM16 16kHz (Gemini Live protocol
      requirement — cannot be Opus), but silence gating cuts most bytes;
      push-to-talk uses Opus ~12kbps mono.
   3) Push-to-talk: short compressed voice note -> transcribed + answered
      as TEXT; spoken reply only on explicit tap (device TTS = zero data).
   4) Live data meter (MB up/down) before + during, user-chosen limit,
      warning at 80% and hard stop prompt at 100%.
   5) Auto-block on mobile/unknown network unless explicit per-session consent.
   6) Page/profile context sent only when needed (trimmed in saver mode).
   Honest floor: Gemini Live audio is raw PCM both ways (up 16kHz/16-bit
   = 256kbps, down 24kHz/16-bit = 384kbps, +33% base64) — speaking time
   cannot go below ~2.6MB/min up + ~3.8MB/min down while both talk.
   Push-to-talk Opus 12kbps = ~0.09MB/min up, text reply ~0. */
(function () {
  'use strict';
  if (window.ApexVoiceSaver) return;
  var LS = 'apex_voice_saver_v1';
  var def = { enabled: true, mode: 'ptt', limitMB: 5, allowMobile: false, vad: true, context: false, downText: 'off' }; /* Fariss: live in Gemini voice, least data around it; text-down opt-in only */
  function cfg() { try { var c = Object.assign({}, def, JSON.parse(localStorage.getItem(LS) || '{}')); if (c.downText === 'auto') c.downText = 'off'; return c; } catch (e) { return Object.assign({}, def); } }
  function downTextMode() { var c = cfg(); return !!(c.enabled && c.downText === 'on'); }
  function save(c) { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) {} }
  function netType() {
    var c = navigator.connection || {};
    if (c.type) return c.type; /* wifi|ethernet|cellular|... */
    if (c.effectiveType) return 'unknown-' + c.effectiveType;
    return 'unknown';
  }
  function isMetered() { var t = netType(); return t !== 'wifi' && t !== 'ethernet'; }
  /* ---- live meter ---- */
  var meter = { up: 0, down: 0, t0: 0, active: false, warned80: false, warned100: false, onLimit: null };
  var chip = null;
  function fmtMB(b) { return (b / 1048576).toFixed(2) + ' MB'; }
  function renderChip() {
    if (!chip) return;
    var c = cfg(), tot = meter.up + meter.down;
    chip.textContent = '📶 ' + fmtMB(tot) + ' (↑' + fmtMB(meter.up) + ' ↓' + fmtMB(meter.down) + ')' +
      (c.limitMB > 0 ? ' / حد ' + c.limitMB + ' MB' : '') + ' · ' + netType();
    chip.style.background = (c.limitMB > 0 && tot > c.limitMB * 1048576) ? '#8b2e2e' : 'rgba(20,30,40,.88)';
  }
  function ensureChip() {
    if (chip || !document.body) return;
    chip = document.createElement('div');
    chip.setAttribute('role', 'status');
    chip.style.cssText = 'position:fixed;inset-inline-start:8px;bottom:76px;z-index:99990;color:#fff;' +
      'font:12px system-ui;padding:5px 9px;border-radius:999px;direction:ltr;pointer-events:none';
    document.body.appendChild(chip); renderChip();
  }
  function count(dir, bytes) {
    if (!bytes) return;
    meter[dir] += bytes; renderChip();
    var c = cfg(); if (!(c.limitMB > 0)) return;
    var tot = meter.up + meter.down, lim = c.limitMB * 1048576;
    if (!meter.warned80 && tot >= lim * 0.8 && tot < lim) { meter.warned80 = true; try { alert('تنبيه توفير النت: وصلت 80% من حد الجلسة (' + fmtMB(tot) + ' من ' + c.limitMB + ' MB).'); } catch (e) {} }
    if (!meter.warned100 && tot >= lim) {
      meter.warned100 = true;
      var stop = true; try { stop = confirm('وصلت حد بيانات الجلسة ' + c.limitMB + ' MB (المستهلك ' + fmtMB(tot) + '). إيقاف الصوت الآن؟'); } catch (e) {}
      if (stop && meter.onLimit) { try { meter.onLimit(); } catch (e) {} }
    }
  }
  function beginSession(onLimit) {
    meter = { up: 0, down: 0, t0: Date.now(), active: true, warned80: false, warned100: false, onLimit: onLimit || null };
    ensureChip(); if (chip) chip.style.display = ''; renderChip();
  }
  function endSession() { meter.active = false; if (chip) chip.style.display = 'none'; return { up: meter.up, down: meter.down }; }
  /* Guard BEFORE any socket/mic: returns true if session may start. */
  function guardSession() {
    var c = cfg();
    if (!c.enabled) return true;
    if (isMetered() && !c.allowMobile) {
      var ok = false;
      try {
        ok = confirm('وضع توفير النت: الشبكة الحالية «' + netType() + '» ليست وايفاي مؤكدًا.\n' +
          'المحادثة الصوتية الحية تستهلك حتى ~6 MB/دقيقة أثناء الكلام.\n' +
          'الأوفر: «اضغط وتكلم» (~0.09 MB/دقيقة). بدء الحي على بيانات الجوال لهذه الجلسة فقط؟');
      } catch (e) {}
      if (!ok) return false;
    }
    return true;
  }
  /* ---- VAD silence gate with local pre-roll ---- */
  var vad = { speaking: false, lastLoud: 0, pre: [], preSamples: 0, floor: 0.006 };
  function vadReset() { vad = { speaking: false, lastLoud: 0, pre: [], preSamples: 0, floor: 0.006 }; }
  /* chunk: Float32Array at 16kHz already downsampled by caller path, or raw;
     rms computed by caller. Returns array of chunks that may be sent. */
  function vadGate(chunk, rms) {
    var c = cfg();
    if (!c.enabled || !c.vad) return [chunk];
    var now = Date.now(), HANG = 350; var TH = Math.max(0.02, vad.floor * 3.2); /* adaptive: echo/hiss not streamed */
    if (rms > TH) {
      vad.lastLoud = now;
      if (!vad.speaking) { vad.speaking = true; var out = vad.pre.concat([chunk]); vad.pre = []; vad.preSamples = 0; return out; }
      return [chunk];
    }
    if (!vad.speaking) vad.floor = Math.max(0.003, Math.min(0.03, vad.floor * 0.92 + rms * 0.08));
    if (vad.speaking && now - vad.lastLoud < HANG) return [chunk];
    vad.speaking = false;
    vad.pre.push(chunk); vad.preSamples += chunk.length;
    while (vad.preSamples > 3200 && vad.pre.length > 1) { vad.preSamples -= vad.pre[0].length; vad.pre.shift(); } /* ~200ms pre-roll */
    return [];
  }
  /* ---- push-to-talk: Opus ~12kbps mono, text reply ---- */
  function pickMime() {
    var list = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm', 'audio/mp4'];
    if (!window.MediaRecorder) return '';
    for (var i = 0; i < list.length; i++) { try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {} }
    return '';
  }
  function blobToB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1] || ''); };
      r.onerror = rej; r.readAsDataURL(blob);
    });
  }
  async function pttSend(blob, mime) {
    var key = '';
    try { key = String(window.ApexKeyPolicy ? window.ApexKeyPolicy.getGeminiKey() : '').split(/[\s,;،]+/)[0] || ''; } catch (e) {}
    if (!key) throw new Error('لا مفتاح Gemini محفوظ — أضفه في إعدادات الذكاء، أو استخدم محادثة زولاي النصية.');
    var model = (window.ApexGeminiModels && window.ApexGeminiModels.defaultText) || 'gemini-3.5-flash-lite';
    var b64 = await blobToB64(blob);
    count('up', Math.round(b64.length * 0.75) + 600);
    var prompt = 'فرّغ هذه الرسالة الصوتية حرفيًا ثم أجب عنها باختصار بالعربية البسيطة (المصطلحات الطبية بالإنجليزية). ' +
      'الصيغة: سطر «التفريغ: ...» ثم سطر «الجواب: ...». لا تخترع ما لم يُقل.';
    var resp = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType: mime || 'audio/webm', data: b64 } }] }] })
    });
    var txt = await resp.text();
    count('down', txt.length);
    if (!resp.ok) throw new Error('جيمني رفض (' + resp.status + '): ' + txt.slice(0, 180));
    var j = JSON.parse(txt);
    var out = '';
    try { j.candidates[0].content.parts.forEach(function (p) { if (p.text) out += p.text; }); } catch (e) {}
    return out.trim() || '(رد فارغ)';
  }
  /* ---- panel UI ---- */
  var panel = null, rec = null, recChunks = [], recStream = null, recT0 = 0;
  function el(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function openPanel() {
    if (panel) { panel.style.display = ''; return; }
    var c = cfg();
    panel = el('div', 'position:fixed;inset-inline:8px;bottom:76px;z-index:99991;background:var(--card,#fff);color:inherit;' +
      'border:1px solid rgba(0,0,0,.18);border-radius:14px;padding:12px;font:14px system-ui;box-shadow:0 8px 30px rgba(0,0,0,.25)');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'توفير نت الصوت');
    var head = el('div', 'display:flex;justify-content:space-between;align-items:center;font-weight:700', '🎙️ توفير نت قصوى للصوت');
    var x = el('button', '', '✕'); x.type = 'button'; x.onclick = function () { panel.style.display = 'none'; };
    head.appendChild(x); panel.appendChild(head);
    var info = el('div', 'margin:8px 0;line-height:1.7',
      'الأوفر: اضغط وتكلم — صوت Opus مضغوط ~0.09 MB/دقيقة والرد نصًا. ' +
      'الحي مع كشف الصمت: صفر أثناء السكوت، وحتى ~6 MB/دقيقة أثناء الكلام المتبادل (حد بروتوكول جيمني). الشبكة: ' + netType());
    panel.appendChild(info);
    var row = el('div', 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0');
    var limLbl = el('label', '', 'حد الجلسة MB:');
    var lim = el('input', 'width:70px'); lim.type = 'number'; lim.min = '0'; lim.step = '0.5'; lim.value = c.limitMB;
    lim.onchange = function () { var cc = cfg(); cc.limitMB = Math.max(0, Number(lim.value) || 0); save(cc); renderChip(); };
    var mobLbl = el('label', '', ' السماح على الجوال دائمًا');
    var mob = el('input', ''); mob.type = 'checkbox'; mob.checked = !!c.allowMobile;
    mob.onchange = function () { var cc = cfg(); cc.allowMobile = mob.checked; save(cc); };
    mobLbl.prepend(mob);
    var ctxLbl = el('label', '', ' إرسال نص الصفحة/البروفايل');
    var ctx = el('input', ''); ctx.type = 'checkbox'; ctx.checked = !!c.context;
    ctx.onchange = function () { var cc = cfg(); cc.context = ctx.checked; save(cc); };
    ctxLbl.prepend(ctx);
    var dtLbl = el('label', '', ' الرد نصًا بصوت الجهاز بدل صوت Gemini (اختياري، أوفر)');
    var dt = el('input', ''); dt.type = 'checkbox'; dt.checked = c.downText === 'on';
    dt.onchange = function () { var cc = cfg(); cc.downText = dt.checked ? 'on' : 'off'; save(cc); };
    dtLbl.prepend(dt);
    row.append(limLbl, lim, mobLbl, ctxLbl, dtLbl); panel.appendChild(row);
    var out = el('div', 'white-space:pre-wrap;line-height:1.7;max-height:32vh;overflow:auto;margin:8px 0', '');
    var ptt = el('button', 'width:100%;padding:14px;border-radius:12px;font-size:16px;font-weight:700', '🎤 اضغط مطولًا وتكلم');
    ptt.type = 'button';
    async function startRec(ev) {
      ev.preventDefault(); if (rec) return;
      if (!guardSession()) { out.textContent = 'أُلغي: بيانات جوال بلا موافقة. فعّل السماح أو استخدم الوايفاي.'; return; }
      try {
        recStream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
        var mime = pickMime();
        rec = new MediaRecorder(recStream, mime ? { mimeType: mime, audioBitsPerSecond: 12000 } : { audioBitsPerSecond: 12000 });
        recChunks = []; recT0 = Date.now(); beginSession(null);
        rec.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data); };
        rec.onstop = async function () {
          var blob = new Blob(recChunks, { type: rec.mimeType || mime || 'audio/webm' });
          var secs = Math.max(1, Math.round((Date.now() - recT0) / 1000));
          rec = null; if (recStream) recStream.getTracks().forEach(function (t) { t.stop(); });
          ptt.textContent = '🎤 اضغط مطولًا وتكلم';
          out.textContent = 'يُرسل ' + secs + ' ثانية (' + fmtMB(blob.size) + ')…';
          try {
            var ans = await pttSend(blob, blob.type);
            out.textContent = ans + '\n— استُهلك: ↑' + fmtMB(meter.up) + ' ↓' + fmtMB(meter.down);
            var sp = el('button', 'margin-top:8px;padding:8px 12px;border-radius:10px', '🔊 اسمع الجواب (صوت الجهاز، صفر نت)');
            sp.type = 'button';
            sp.onclick = function () {
              try { var u = new SpeechSynthesisUtterance(ans.replace(/^التفريغ:.*$/m, '')); u.lang = 'ar'; speechSynthesis.speak(u); } catch (e) {}
            };
            panel.appendChild(sp);
          } catch (e) { out.textContent = 'فشل: ' + String(e && e.message || e); }
        };
        rec.start(); ptt.textContent = '⏺ يسجل… اترك للإرسال';
      } catch (e) { out.textContent = 'تعذر الميكروفون: ' + String(e && e.message || e); }
    }
    function stopRec(ev) { ev.preventDefault(); if (rec && rec.state !== 'inactive') rec.stop(); }
    ptt.addEventListener('pointerdown', startRec);
    ptt.addEventListener('pointerup', stopRec);
    ptt.addEventListener('pointercancel', stopRec);
    panel.appendChild(ptt); panel.appendChild(out);
    document.body.appendChild(panel);
  }
  function mountButton() { return; /* Fariss 2026-12-29: no floating voice-saver button; panel via ApexVoiceSaver.openPanel */
    if (!document.body || document.getElementById('apex-voice-saver-btn')) return;
    var st=document.createElement('style');st.textContent='@media(min-width:901px){#apex-voice-saver-btn{bottom:70px!important}}body.apex-split-on #apex-voice-saver-btn,body:has(.doc-split) #apex-voice-saver-btn,body:has(.apex-assistant-page) #apex-voice-saver-btn{display:none!important}';document.head.appendChild(st);
    var b = el('button', 'position:fixed;inset-inline-end:8px;bottom:calc(var(--bottom-h,68px) + 64px + env(safe-area-inset-bottom));z-index:99990;border-radius:999px;' +
      'padding:8px 12px;font:13px system-ui;background:rgba(20,30,40,.88);color:#fff;border:0', '🎙 توفير النت');
    b.id = 'apex-voice-saver-btn'; b.type = 'button'; b.onclick = openPanel;
    var gate=function(){b.style.display=/^#\/(ai|audiolec|lectures)/.test(location.hash||'')?'':'none'};
    gate(); addEventListener('hashchange',gate);
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountButton);
  else mountButton();
  window.ApexVoiceSaver = {
    cfg: cfg, save: save, netType: netType, isMetered: isMetered,
    guardSession: guardSession, beginSession: beginSession, endSession: endSession,
    count: count, vadGate: vadGate, vadReset: vadReset, openPanel: openPanel, downTextMode: downTextMode,
    meter: function () { return { up: meter.up, down: meter.down }; },
    estimate: function () {
      return {
        pttMBperMin: 0.09, liveSilentMBperMin: 0,
        liveSpeakingMBperMin: 6.4, liveUpOnlyMBperMin: 2.6, liveDownOnlyMBperMin: 3.8, liveTypicalMBperMin: 2.7, liveTextDownTypicalMBperMin: 0.9
      };
    }
  };
})();
