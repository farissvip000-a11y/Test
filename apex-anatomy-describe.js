/* APEX 27 v10 — anatomy description card (Arabic/English), device speech,
   improved Origin/Insertion/Action display. NEW standalone module; it does
   not touch or replace any existing file. Integration (coordinator):
     <script defer src="apex-muscle-oi-data.js?v=10"></script>  (existing)
     <script defer src="apex-anatomy-describe.js?v=10"></script> (after it)
   then, where a part card is built (apex-vt.js card / studio):
     ApexAnatomyDescribe.mount(hostEl, part, {
       neighbours: nearParts,                 // optional [{en, ar}]
       onShowOI:  () => { ...existing oiEndpoints/oiShow toggle... },
       onPlayAction: () => { ...existing startMuscleMotion/oiContract... } });
   Pure API (Node-testable): describe(part, opts), oiFor(part, oiData?),
   renderHTML(desc, opts), speak(textOrDesc, opts), stopSpeaking(opts),
   coverage(parts, oiData?).
   HONESTY / SOURCE LIMITS (Fariss rule: never invent, never distort):
   - Every fact below comes from data already in APEX: part fields from
     anatomy/names.json (BodyParts3D 4.0, CC BY 4.0 — names, system, type,
     side, FMA, part-of chain with its provenance, IS-A classes, aliases),
     window.APEX_MUSCLE_OI (Origin/Insertion/Action, Snell's Clinical
     Anatomy as reference standard, APEX own wording, confident entries
     only), and window.ApexTermChunks when loaded (offline term lens:
     Arabic definition + optional clinical association, exact term match
     only). Nothing else is asserted: no function, innervation, blood
     supply or clinical claim is generated for a part whose data lacks it.
   - A muscle with no OI entry says so explicitly instead of guessing.
   - The two drawn Origin/Insertion points stay DERIVED from the muscle
     geometry (existing oiEndpoints) and are labelled approximate here;
     they are not measured attachment sites.
   - Speech runs ONLY from speak(), which mount() calls ONLY inside a
     button click handler. No network call is made by this module and no
     audio file is loaded. It prefers a device-local voice
     (localService) and, when the browser lists voices for the language
     but none is local, refuses unless opts.allowRemoteVoice is set —
     because some browsers' "voices" are cloud-backed and would spend
     Fariss's mobile data. If the voice list is still empty (not loaded
     yet) it speaks with the device default and reports voiceLocal:
     'unknown' honestly rather than claiming offline. */
(function (global) {
  'use strict';

  var VERSION = '10-describe-1';
  var SYSTEM_LABEL = {
    muscles: ['الجهاز العضلي', 'Muscular system'],
    skeleton: ['الجهاز الهيكلي', 'Skeletal system'],
    'lower-exact': ['الطرف السفلي (دقيق)', 'Lower limb (exact)'],
    cardiovascular: ['الجهاز القلبي الوعائي', 'Cardiovascular system'],
    respiratory: ['الجهاز التنفسي', 'Respiratory system'],
    nervous: ['الجهاز العصبي', 'Nervous system'],
    digestive: ['الجهاز الهضمي', 'Digestive system'],
    sensory: ['أعضاء الحس', 'Sensory organs'],
    joints: ['المفاصل والأربطة', 'Joints & ligaments'],
    urinary: ['الجهاز البولي', 'Urinary system'],
    endocrine: ['الغدد الصماء', 'Endocrine system'],
    lymphatic: ['الجهاز اللمفي', 'Lymphatic system'],
    skin: ['الجلد', 'Skin']
  };
  var SIDE_LABEL = { right: ['يمين', 'right'], left: ['يسار', 'left'] };
  var PROV_LABEL = {
    official_partof: ['رسمي من BodyParts3D', 'official BodyParts3D part-of'],
    derived_transitive: ['مشتق بالعبور من علاقات رسمية', 'derived transitively from official relations'],
    browsing_derived: ['تجميع تصفحي للعرض، ليس علاقة رسمية', 'browsing grouping for display, not an official relation']
  };
  var LIMITS = [
    'الوصف مركّب فقط من بيانات موجودة في APEX (أسماء وعلاقات BodyParts3D، وبيانات المنشأ/المغرز/الفعل، وعدسة المصطلحات عند تحميلها) — لا وظيفة ولا تعصيب ولا إمداد دموي يُخترع لجزء لا توجد له بيانات.',
    'نقطتا المنشأ والمغرز المرسومتان على المجسم مشتقتان تقريبيتان من هندسة العضلة نفسها، وليستا موقعي ارتكاز مقاسين.',
    'النطق بصوت جهاز المستخدم عند الضغط فقط، دون أي طلب شبكة من APEX؛ إن لم يوجد صوت محلي للغة يرفض النطق بدل استخدام صوت سحابي يستهلك البيانات، ما لم يُسمح به صراحة.'
  ];

  function s(v) { return v == null ? '' : String(v).trim(); }
  function esc(v) {
    return s(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /* Normalize an English anatomical name for matching: lowercase, drop
     side words/parentheticals and punctuation. Word-boundary matching in
     oiFor prevents false hits like "teres" inside another word. */
  function normEn(t) {
    return s(t).toLowerCase()
      .replace(/\((right|left)\)/g, ' ')
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\b(right|left)\b/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function candidates(part) {
    var out = [], seen = {};
    [part && part.en, part && part.concept, part && part.name]
      .concat((part && part.aliases_en) || [])
      .forEach(function (n) { var k = normEn(n); if (k && !seen[k]) { seen[k] = 1; out.push(k); } });
    return out;
  }

  /* Longest OI key that equals, or appears as whole words inside, one of
     the part's names (a parent entry covers its heads/parts, per the data
     file's contract). Returns {key, data, match:'exact'|'contained'}|null. */
  function oiFor(part, oiData) {
    var D = oiData || global.APEX_MUSCLE_OI;
    if (!D || !part) return null;
    var names = candidates(part), best = null;
    Object.keys(D).forEach(function (k) {
      var key = normEn(k); if (!key) return;
      names.forEach(function (n) {
        var exact = n === key;
        if (exact || (' ' + n + ' ').indexOf(' ' + key + ' ') >= 0) {
          if (!best || key.length > best.key.length ||
              (key.length === best.key.length && exact && best.match !== 'exact'))
            best = { key: k, data: D[k], match: exact ? 'exact' : 'contained' };
        }
      });
    });
    return best;
  }

  /* Exact-match term-lens lookup only (en/concept, side stripped). A
     contained/fuzzy hit could attach another structure's definition, so
     it is deliberately not done. Returns {term, ar, defAr, clinicalAr}. */
  function termFor(part, termsOpt) {
    var chunks = termsOpt || global.ApexTermChunks;
    if (!chunks || !part) return null;
    var want = {};
    [part.en, part.concept].forEach(function (n) { var k = normEn(n); if (k) want[k] = 1; });
    var maps = Array.isArray(chunks) ? chunks.map(function (c) { return c && c.terms; }) : [chunks];
    for (var i = 0; i < maps.length; i++) {
      var m = maps[i]; if (!m) continue;
      for (var t in m) {
        if (Object.prototype.hasOwnProperty.call(m, t) && want[normEn(t)]) {
          var v = m[t] || [];
          return { term: t, ar: s(v[0]), defAr: s(v[1]), clinicalAr: s(v[2]) };
        }
      }
    }
    return null;
  }

  function describe(part, opts) {
    opts = opts || {};
    part = part || {};
    var en = s(part.en || part.name || part.concept);
    var ar = s(part.ar || part.concept_ar);
    var sys = SYSTEM_LABEL[part.system] || [s(part.system), s(part.system)];
    var side = SIDE_LABEL[part.side] || null;
    var typeAr = s(part.type);
    var chain = (Array.isArray(part.chain) ? part.chain : [])
      .filter(function (c) { return c && s(c.en) && normEn(c.en) !== 'human body'; }).slice(0, 3);
    if (!chain.length && part.parent && s(part.parent.en)) chain = [part.parent];
    var classes = (Array.isArray(part.classes) ? part.classes : [])
      .filter(function (c) { return c && s(c.en) && normEn(c.en) !== normEn(en); }).slice(0, 3);
    var aliasesEn = (part.aliases_en || []).filter(function (a) { return normEn(a) && normEn(a) !== normEn(en); }).slice(0, 4);
    var aliasesAr = (part.aliases_ar || []).filter(Boolean).slice(0, 4);
    var term = termFor(part, opts.terms);
    var isMuscle = part.system === 'muscles' || typeAr === 'عضلة';
    var oi = isMuscle ? oiFor(part, opts.oiData) : null;
    var neighbours = (opts.neighbours || []).filter(function (n) { return n && (s(n.en) || s(n.ar)); }).slice(0, 6);

    var linesAr = [], linesEn = [], sources = [];
    if (ar || en) {
      linesAr.push((ar || en) + (en && ar ? ' (' + en + ')' : '') +
        (side ? ' — جهة ال' + side[0] : '') + '.');
      linesEn.push((en || ar) + (side ? ' — ' + side[1] + ' side' : '') + '.');
    }
    if (typeAr || sys[0]) {
      linesAr.push('النوع: ' + (typeAr || '—') + ' · الجهاز: ' + (sys[0] || '—') +
        (part.fma ? ' · ' + part.fma : '') + '.');
      linesEn.push('System: ' + (sys[1] || '—') + (part.fma ? ' · ' + part.fma : '') + '.');
    }
    if (chain.length) {
      linesAr.push('جزء من: ' + chain.map(function (c) {
        return (s(c.ar) || s(c.en)) + ' (' + ((PROV_LABEL[c.provenance] || [])[0] || 'مصدر العلاقة غير مذكور') + ')';
      }).join(' ← ') + '.');
      linesEn.push('Part of: ' + chain.map(function (c) {
        return s(c.en) + ' (' + ((PROV_LABEL[c.provenance] || [])[1] || 'relation source not stated') + ')';
      }).join(' ← ') + '.');
      sources.push('علاقات «جزء من» من BodyParts3D 4.0 (CC BY 4.0) مع إعلان مصدر كل علاقة.');
    }
    if (classes.length) {
      linesAr.push('تصنيف (IS-A، ليس علاقة جزء): ' +
        classes.map(function (c) { return s(c.ar) || s(c.en); }).join(' · ') + '.');
      linesEn.push('Class (IS-A, not part-of): ' +
        classes.map(function (c) { return s(c.en); }).join(' · ') + '.');
    }
    if (aliasesEn.length || aliasesAr.length) {
      linesAr.push('أسماء أخرى مذكورة في البيانات: ' +
        aliasesAr.concat(aliasesEn).join(' · ') + '.');
      linesEn.push('Other names in the data: ' + aliasesEn.concat(aliasesAr).join(' · ') + '.');
    }
    if (term && term.defAr) {
      linesAr.push('تعريف عدسة المصطلحات (أوفلاين): ' + term.defAr);
      linesEn.push('Term-lens definition is stored in Arabic: ' + term.defAr);
      sources.push('تعريف المصطلح من عدسة مصطلحات APEX الأوفلاين (مطابقة تامة للاسم).');
      if (term.clinicalAr) {
        linesAr.push('ارتباط سريري مذكور في عدسة المصطلحات: ' + term.clinicalAr + '.');
        linesEn.push('Clinical association noted in the term lens (Arabic): ' + term.clinicalAr + '.');
      }
    }
    if (neighbours.length) {
      linesAr.push('جيران تشريحيون (قرب مكاني في المجسم): ' +
        neighbours.map(function (n) { return s(n.ar) || s(n.en); }).join(' · ') + '.');
      linesEn.push('Anatomical neighbours (spatial proximity in the model): ' +
        neighbours.map(function (n) { return s(n.en) || s(n.ar); }).join(' · ') + '.');
    }

    var oiOut = null;
    if (isMuscle && oi) {
      var d = oi.data;
      oiOut = {
        key: oi.key, match: oi.match, move: d.move || null,
        origin: { en: s(d.o), ar: s(d.oAr) },
        insertion: { en: s(d.i), ar: s(d.iAr) },
        action: { en: s(d.a), ar: s(d.aAr) },
        reference: "Snell's Clinical Anatomy (reference standard; APEX own wording, no copied text)",
        referenceAr: 'مرجع Snell للتشريح السريري — بصياغة APEX، دون نسخ حرفي',
        drawnPoints: 'derived-approximate',
        drawnPointsAr: 'النقطتان المرسومتان على المجسم مشتقتان تقريبيتان من هندسة العضلة نفسها، وليستا موقعي ارتكاز مقاسين.'
      };
      linesAr.push('المنشأ (Origin): ' + (oiOut.origin.ar || oiOut.origin.en) + '.');
      linesAr.push('المغرز (Insertion): ' + (oiOut.insertion.ar || oiOut.insertion.en) + '.');
      linesAr.push('الفعل (Action): ' + (oiOut.action.ar || oiOut.action.en) + '.');
      linesEn.push('Origin: ' + oiOut.origin.en + '.');
      linesEn.push('Insertion: ' + oiOut.insertion.en + '.');
      linesEn.push('Action: ' + oiOut.action.en + '.');
      sources.push(oiOut.referenceAr + '.');
    } else if (isMuscle) {
      linesAr.push('لا توجد في APEX بعد بيانات موثقة للمنشأ والمغرز والفعل لهذه العضلة — لا تُعرض معلومة مخترعة.');
      linesEn.push('APEX has no verified Origin/Insertion/Action data for this muscle yet — nothing is invented.');
    }

    /* Study prompts derived only from fields above (questions, not facts). */
    var questionsAr = [], questionsEn = [];
    if (chain.length) {
      questionsAr.push('جزء من ماذا يُعدّ «' + (ar || en) + '»؟');
      questionsEn.push('What is "' + (en || ar) + '" part of?');
    }
    if (oiOut) {
      questionsAr.push('ما منشأ «' + (ar || en) + '»؟ وما مغرزه؟ وما فعله؟');
      questionsEn.push('What are the origin, insertion and action of "' + (en || ar) + '"?');
    }
    if (term && term.defAr) {
      questionsAr.push('عرّف «' + (ar || en) + '» بجملة واحدة من ذاكرتك.');
      questionsEn.push('Define "' + (en || ar) + '" in one sentence from memory.');
    }

    return {
      version: VERSION, en: en, ar: ar, system: s(part.system),
      systemAr: sys[0], systemEn: sys[1], typeAr: typeAr,
      side: s(part.side), fma: s(part.fma), isMuscle: isMuscle,
      chain: chain, classes: classes, term: term, oi: oiOut,
      linesAr: linesAr, linesEn: linesEn,
      textAr: linesAr.join(' '), textEn: linesEn.join(' '),
      questionsAr: questionsAr, questionsEn: questionsEn,
      sources: sources, limits: LIMITS.slice()
    };
  }

  function oiRow(label, v) {
    return '<div style="margin:4px 0"><b>' + esc(label) + ':</b> ' +
      '<span dir="ltr" lang="en">' + esc(v.en) + '</span>' +
      (v.ar ? '<br><span dir="rtl" lang="ar">' + esc(v.ar) + '</span>' : '') + '</div>';
  }

  /* Bilingual card HTML. Buttons carry data-apex-desc only (no inline
     handlers, CSP-safe); mount() wires them. Calm colours, no neon. */
  function renderHTML(desc, opts) {
    opts = opts || {};
    var btn = function (act, label, pri) {
      return '<button type="button" data-apex-desc="' + act + '"' +
        (pri ? ' class="pri"' : '') + '>' + esc(label) + '</button>';
    };
    var h = '<div class="apex-desc" dir="rtl" lang="ar">';
    h += '<div style="font-weight:700">' + esc(desc.ar || desc.en) +
      (desc.en && desc.ar ? ' <span dir="ltr" lang="en" style="font-weight:400">(' + esc(desc.en) + ')</span>' : '') + '</div>';
    desc.linesAr.slice(1).forEach(function (l) {
      if (desc.oi && /^(المنشأ|المغرز|الفعل) /.test(l)) return; /* OI block below */
      h += '<div class="small" style="margin:3px 0">' + esc(l) + '</div>';
    });
    if (desc.oi) {
      h += '<div class="small" data-oi="' + esc(desc.oi.key) + '" style="margin-top:6px">' +
        oiRow('🟢 Origin · المنشأ', desc.oi.origin) +
        oiRow('🔴 Insertion · المغرز', desc.oi.insertion) +
        oiRow('💪 Action · الفعل', desc.oi.action) +
        '<div class="muted">' + esc(desc.oi.referenceAr) + '. ' + esc(desc.oi.drawnPointsAr) + '</div>' +
        '<div class="an-act">' +
        btn('show-oi', '🎯 أظهر المنشأ والمغرز على المجسم', true) +
        btn('play-action', '▶ شغّل الفعل — العضلة تتحرك', true) +
        '</div></div>';
    }
    if (desc.questionsAr.length)
      h += '<div class="small muted" style="margin-top:6px">اسأل نفسك: ' +
        desc.questionsAr.map(esc).join(' ') + '</div>';
    h += '<div class="an-act">' +
      btn('speak-ar', '🔊 انطق الوصف عربي') +
      btn('speak-en', '🔊 Speak English') +
      btn('stop', '⏹ إيقاف النطق') +
      btn('copy', 'نسخ الوصف') +
      '</div>';
    h += '<div class="small muted" style="margin-top:4px">' +
      desc.limits.map(esc).join(' ') + '</div>';
    return h + '</div>';
  }

  function chunkText(text, max) {
    var parts = s(text).replace(/([.!؟?؛;])\s+/g, '$1\n').split('\n'), out = [], cur = '';
    parts.forEach(function (p) {
      while (p.length > max) { if (cur) { out.push(cur); cur = ''; } out.push(p.slice(0, max)); p = p.slice(max); }
      if ((cur + ' ' + p).trim().length > max) { if (cur) out.push(cur); cur = p; }
      else cur = (cur + ' ' + p).trim();
    });
    if (cur) out.push(cur);
    return out.filter(Boolean);
  }

  /* Device speech. Call ONLY from a user press (mount does). Injectable
     synth/Utterance for tests. Returns {ok, reason?, lang, voiceLocal,
     chunks}. Makes no network request itself. */
  function speak(input, opts) {
    opts = opts || {};
    var lang = opts.lang === 'en' ? 'en-US' : 'ar-SA';
    var text = typeof input === 'string' ? input
      : (opts.lang === 'en' ? (input && input.textEn) : (input && input.textAr));
    text = s(text).slice(0, 1800);
    var synth = opts.synth || global.speechSynthesis;
    var Utt = opts.Utterance || global.SpeechSynthesisUtterance;
    if (!text) return { ok: false, reason: 'empty-text', lang: lang };
    if (!synth || typeof synth.speak !== 'function' || typeof Utt !== 'function')
      return { ok: false, reason: 'speech-unavailable', lang: lang };
    var voices = [];
    try { voices = (synth.getVoices && synth.getVoices()) || []; } catch (e) { voices = []; }
    var prefix = lang.slice(0, 2).toLowerCase();
    var forLang = voices.filter(function (v) {
      return s(v && v.lang).toLowerCase().indexOf(prefix) === 0;
    });
    var local = forLang.filter(function (v) { return v && v.localService; })[0] || null;
    if (forLang.length && !local && !opts.allowRemoteVoice)
      return { ok: false, reason: 'no-local-voice', lang: lang, voiceLocal: false };
    var voice = local || forLang[0] || null;
    try { if (synth.cancel) synth.cancel(); } catch (e) { /* ignore */ }
    var chunks = chunkText(text, 180);
    chunks.forEach(function (c, i) {
      var u = new Utt(c);
      u.lang = lang;
      u.rate = Math.max(0.5, Math.min(1.5, Number(opts.rate) || 0.95));
      if (voice) u.voice = voice;
      if (i === chunks.length - 1 && typeof opts.onend === 'function') u.onend = opts.onend;
      synth.speak(u);
    });
    return { ok: true, lang: lang, chunks: chunks.length,
      voiceLocal: voice ? !!voice.localService : 'unknown',
      voiceName: voice ? s(voice.name) : '' };
  }

  function stopSpeaking(opts) {
    opts = opts || {};
    var synth = opts.synth || global.speechSynthesis;
    if (!synth || typeof synth.cancel !== 'function') return { ok: false, reason: 'speech-unavailable' };
    try { synth.cancel(); } catch (e) { return { ok: false, reason: 'cancel-failed' }; }
    return { ok: true };
  }

  /* Honest coverage report for the coordinator/Fariss: how many loaded
     muscle parts actually have verified OI data, and which do not. */
  function coverage(parts, oiData) {
    var D = oiData || global.APEX_MUSCLE_OI || {};
    var muscles = (parts || []).filter(function (p) {
      return p && (p.system === 'muscles' || s(p.type) === 'عضلة');
    });
    var unmatched = muscles.filter(function (p) { return !oiFor(p, D); });
    return {
      parts: (parts || []).length, muscles: muscles.length,
      musclesMatched: muscles.length - unmatched.length,
      oiEntries: Object.keys(D).length,
      unmatchedSample: unmatched.slice(0, 20).map(function (p) { return s(p.en || p.concept); })
    };
  }

  /* Render into el and wire buttons. Speech/show/play fire only on click.
     opts: describe opts + {onShowOI(desc), onPlayAction(desc),
     onSpeakResult(result), allowRemoteVoice}. Returns the description. */
  function mount(el, part, opts) {
    opts = opts || {};
    var desc = describe(part, opts);
    if (!el) return desc;
    el.innerHTML = renderHTML(desc, opts);
    var buttons = el.querySelectorAll ? el.querySelectorAll('[data-apex-desc]') : [];
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute ? b.getAttribute('data-apex-desc')
          : (b.dataset && b.dataset.apexDesc);
        if (act === 'speak-ar' || act === 'speak-en') {
          var r = speak(desc, { lang: act === 'speak-en' ? 'en' : 'ar',
            allowRemoteVoice: !!opts.allowRemoteVoice });
          if (typeof opts.onSpeakResult === 'function') opts.onSpeakResult(r);
          else if (!r.ok && typeof opts.onError === 'function') opts.onError(r);
        } else if (act === 'stop') stopSpeaking();
        else if (act === 'show-oi' && typeof opts.onShowOI === 'function') opts.onShowOI(desc);
        else if (act === 'play-action' && typeof opts.onPlayAction === 'function') opts.onPlayAction(desc);
        else if (act === 'copy') {
          try {
            if (global.navigator && global.navigator.clipboard)
              global.navigator.clipboard.writeText(desc.textAr + '\n' + desc.textEn);
          } catch (e) { /* clipboard is best-effort */ }
        }
      });
    });
    return desc;
  }

  global.ApexAnatomyDescribe = {
    version: VERSION, describe: describe, oiFor: oiFor, termFor: termFor,
    renderHTML: renderHTML, speak: speak, stopSpeaking: stopSpeaking,
    coverage: coverage, mount: mount, limits: LIMITS.slice()
  };
})(typeof window !== 'undefined' ? window : globalThis);
