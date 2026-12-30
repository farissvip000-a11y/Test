/* APEX Anatomy Quality v10 — adaptive quality for the Z-Anatomy viewer.
   Pure, dependency-free, offline. Does NOT touch the viewer by itself:
   apex-vt.js / apex-anatomy-studio.js opt in at the integration points
   documented in INTEGRATION below. Fariss rules honoured: calm realistic
   colours (real ivory bone first), smooth on a weak phone, no neon, no
   invented structures, user choice always wins over automation.
   Source honesty: BodyParts3D geometry is the ceiling — see SOURCE_LIMITS. */
(function (root) {
  'use strict';
  var clamp = function (x, lo, hi) { return Math.max(lo, Math.min(hi, x)); };
  var fin = function (x) { return typeof x === 'number' && isFinite(x); };

  /* ---- honest source ceiling (never promise past this) ---- */
  var SOURCE_LIMITS = [
    'Z-Anatomy: 3,398 named structures in this build; absent structures are never invented to fill a layer.',
    'GLB vertex colours are pack-uniform shade steps, not tissue identity; realistic colour comes from the studio palette, not from textures (the packs ship no texture maps).',
    'LOD1 packs are decimated derivatives of the same geometry: faster, visibly softer on thin bones/vessels; LOD0 is the finest detail the source has.',
    'No female model (cancelled by Fariss); female-hra classes are recoloured, never rendered as a second body.',
    'Lighting can shape readability only: no normal maps, no subsurface scattering data in the source, so "photoreal tissue" is not claimable.'
  ];

  /* ---- device detection: signals only, no UA model guessing ---- */
  function detectDevice(env) {
    env = env || {};
    var nav = env.navigator || (typeof navigator !== 'undefined' ? navigator : {});
    var conn = env.connection || nav.connection || {};
    var cores = fin(env.hardwareConcurrency) ? env.hardwareConcurrency : nav.hardwareConcurrency;
    var mem = fin(env.deviceMemory) ? env.deviceMemory : nav.deviceMemory; /* GB, Chromium only */
    var dpr = fin(env.devicePixelRatio) ? env.devicePixelRatio
      : (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1;
    var w = fin(env.screenW) ? env.screenW : (typeof screen !== 'undefined' ? screen.width : 0);
    var h = fin(env.screenH) ? env.screenH : (typeof screen !== 'undefined' ? screen.height : 0);
    var saveData = !!(env.saveData != null ? env.saveData : conn.saveData);
    var eff = String(env.effectiveType || conn.effectiveType || '');
    var lite = !!(env.apexLite != null ? env.apexLite
      : (typeof window !== 'undefined' && window.APEX_LITE));
    var reducedMotion = !!env.reducedMotion;
    var score = 0, reasons = [];
    if (fin(mem)) { if (mem <= 2) { score -= 3; reasons.push('ذاكرة قليلة (' + mem + 'GB)'); }
      else if (mem <= 4) { score -= 1; reasons.push('ذاكرة متوسطة (' + mem + 'GB)'); }
      else { score += 2; reasons.push('ذاكرة جيدة (' + mem + 'GB)'); } }
    if (fin(cores)) { if (cores <= 4) { score -= 2; reasons.push('أنوية قليلة (' + cores + ')'); }
      else if (cores >= 8) { score += 2; reasons.push('أنوية كثيرة (' + cores + ')'); } }
    if (lite) { score -= 3; reasons.push('وضع APEX_LITE مفعّل'); }
    if (saveData) reasons.push('توفير البيانات مفعّل');
    if (/^(slow-)?2g$/.test(eff)) reasons.push('اتصال بطيء (' + eff + ')');
    var megapix = (w * h * dpr * dpr) / 1e6;
    if (megapix > 6 && score < 2) { score -= 1; reasons.push('شاشة عالية الدقة على عتاد متواضع'); }
    var tier = score <= -3 ? 'weak' : score >= 3 ? 'strong' : 'mid';
    return { tier: tier, score: score, reasons: reasons, cores: fin(cores) ? cores : null,
      deviceMemory: fin(mem) ? mem : null, dpr: dpr, saveData: saveData,
      effectiveType: eff || null, apexLite: lite, reducedMotion: reducedMotion };
  }

  /* ---- calm realistic lighting (tissue roughness, warm rim) ----
     Current FS (apex-vt.js:566): fresnel already warm vec3(0.92,0.88,0.80)
     and gamma 0.98, but spec 0.28/power 42 is identical for bone, muscle
     and cartilage, and the bone rim mixes silhouettes toward dark blue-grey
     vec3(0.106,0.141,0.188)*0.55 — the one grey/dark term left on ivory
     bone (fix belongs in apex-vt.js FS, outside this module). Preset below:
     warm-neutral rim, per-tissue roughness, exposure < 1. */
  var TISSUE_ROUGHNESS = { bone: 0.62, cartilage: 0.34, muscle: 0.42, tendon: 0.55,
    ligament: 0.58, nerve: 0.5, artery: 0.3, vein: 0.3, heart: 0.36, skin: 0.6,
    digestive: 0.45, respiratory: 0.5, urinary: 0.45, endocrine: 0.48,
    lymphatic: 0.5, sensory: 0.4, default: 0.5 };
  function lightingFor(tissue, tier) {
    var rough = TISSUE_ROUGHNESS[tissue] != null ? TISSUE_ROUGHNESS[tissue] : TISSUE_ROUGHNESS.default;
    var cheap = tier === 'weak'; /* fewer pow() terms on weak GPUs */
    return {
      ambient: 0.26, hemisphere: 0.3, wrap: 0.58, wrapPow: cheap ? 1 : 1.6,
      diffuse: 0.2, fill: 0.1,
      specStrength: +(0.34 * (1 - rough)).toFixed(3),
      specPower: Math.round(18 + 90 * (1 - rough) * (1 - rough)),
      fresnelStrength: tissue === 'bone' ? 0.05 : 0.09,
      fresnelColor: [0.96, 0.92, 0.85], /* warm neutral — never blue on ivory */
      gamma: 0.96, exposure: 0.98, roughness: rough
    };
  }
  /* GLSL drop-in for the FS lighting block; uniforms uLit = [ambient,
     hemisphere, wrap, diffuse], uSpec = [strength, power, fresnel, gamma]. */
  function lightingGLSL() {
    return 'uniform vec4 uLit;uniform vec4 uSpec;uniform vec3 uFresCol;' +
      'vec3 apexLight(vec3 vc,vec3 N,vec3 L){float ndl=dot(N,L);' +
      'float dif=max(ndl,0.0);float wrap=pow(clamp((ndl+0.55)/1.55,0.0,1.0),1.6);' +
      'float hemi=0.5+0.5*N.y;vec3 H=normalize(L+vec3(0.0,0.25,1.0));' +
      'float spec=pow(max(dot(N,H),0.0),uSpec.y)*uSpec.x;' +
      'float fres=pow(1.0-abs(N.z),3.0)*uSpec.z;' +
      'vec3 col=vc*(uLit.x+uLit.y*hemi+uLit.z*wrap+uLit.w*dif)' +
      '+vec3(spec)+uFresCol*fres;' +
      'return pow(clamp(col*0.98,0.0,1.0),vec3(uSpec.w));}';
  }

  /* ---- ONE pixel-ratio table, unified with the renderer ----
     PIXEL_RATIO mirrors apex-vt.js:23 QUALITY exactly (low 1 / med 1.5 /
     high 2, labels 8/14/18); the quality test parses apex-vt.js and fails
     if the two tables drift again. Earlier caps here (1.25/1.75/2.5) were
     HIGHER than the renderer actually used, so wiring this module in would
     have raised fragment load ~56% on a weak phone (390x636 stage:
     0.39MP at 1.25 vs 0.25MP at 1.0; native dpr 2.75 = 1.88MP).
     dprFloor is governor-only emergency headroom below the cap (vt's own
     adaptive floor is 1); only 'low' may dip to 0.85 (=28% fewer fragments
     than 1.0) under sustained slow frames, never during interaction. */
  var PIXEL_RATIO = { low: 1, med: 1.5, high: 2 };
  var LABEL_CAP = { low: 8, med: 14, high: 18 };
  var PROFILES = {
    low:  { qualityKey: 'low',  dprCap: PIXEL_RATIO.low, dprFloor: 0.85, labelCap: LABEL_CAP.low,
      antialias: false, lod: 'lod1-only', lodUpgradeDelayMs: 0,
      maxFullLayers: 3, targetFps: 30, frameBudgetMs: 26, ghostPass: true },
    med:  { qualityKey: 'med',  dprCap: PIXEL_RATIO.med, dprFloor: 1, labelCap: LABEL_CAP.med,
      antialias: true, lod: 'lod1-then-full-idle', lodUpgradeDelayMs: 2500,
      maxFullLayers: 6, targetFps: 60, frameBudgetMs: 20, ghostPass: true },
    high: { qualityKey: 'high', dprCap: PIXEL_RATIO.high, dprFloor: 1.25, labelCap: LABEL_CAP.high,
      antialias: true, lod: 'lod1-then-full-idle', lodUpgradeDelayMs: 900,
      maxFullLayers: 13, targetFps: 60, frameBudgetMs: 17, ghostPass: true }
  };
  /* Backing-store pixels for a CSS stage at a given scale — the fragment
     budget a weak GPU actually pays. fragmentSaving is vs native DPR. */
  function backingPixels(cssW, cssH, scale) {
    if (!fin(cssW) || !fin(cssH) || !fin(scale) || cssW <= 0 || cssH <= 0 || scale <= 0) return 0;
    return Math.floor(cssW * scale) * Math.floor(cssH * scale);
  }
  function fragmentSaving(cssW, cssH, scale, nativeDpr) {
    var native = backingPixels(cssW, cssH, nativeDpr), capped = backingPixels(cssW, cssH, scale);
    return native > 0 ? +(1 - capped / native).toFixed(3) : 0;
  }
  var TIER_PROFILE = { weak: 'low', mid: 'med', strong: 'high' };

  /* mode: 'auto' | 'low' | 'med' | 'high'. Explicit user mode always wins;
     saveData still blocks the LOD0 download (data consent != quality tap). */
  function resolveProfile(mode, env) {
    var dev = detectDevice(env);
    var m = ['low', 'med', 'high'].indexOf(mode) >= 0 ? mode : 'auto';
    var key = m === 'auto' ? TIER_PROFILE[dev.tier] : m;
    var p = Object.assign({}, PROFILES[key]);
    p.mode = m; p.tier = dev.tier; p.device = dev;
    p.dprCap = Math.min(p.dprCap, Math.max(1, dev.dpr));
    p.dprStart = p.dprCap;
    p.lodUpgrade = p.lod !== 'lod1-only' && !dev.saveData && !/^(slow-)?2g$/.test(dev.effectiveType || '');
    p.lighting = lightingFor('default', dev.tier);
    p.advisory = (m === 'high' && dev.tier === 'weak')
      ? 'اخترت الجودة العالية على جهاز ضعيف — قد يبطأ الدوران؛ القرار لك.'
      : (dev.saveData ? 'توفير البيانات: يبقى النموذج الخفيف دون ترقية LOD.' : null);
    return p;
  }
  function contextAttrs(profile) {
    /* perf (Fariss lag, quality kept): preserveDrawingBuffer false —
       it forced a full-frame copy every composite on his phone.
       Snapshot renders one frame synchronously before capture and
       pick reads its offscreen FBO in the same task, so neither
       needs a preserved buffer. Same pixels, lighter compositing. */
    return { antialias: !!profile.antialias, preserveDrawingBuffer: false,
      powerPreference: profile.tier === 'weak' ? 'low-power' : 'default',
      alpha: true, depth: true, stencil: false };
  }

  /* ---- WebGL context-loss guard (was absent from all app code) ----
     Weak phones drop the GL context under memory pressure / tab switch;
     without preventDefault() on webglcontextlost the browser never fires
     webglcontextrestored and the model stays black until reload. This
     guard only owns the event contract + calm Arabic status text: the
     renderer (apex-vt.js, canvas cv created ~:808, getContext ~:1982)
     must call attachContextGuard(cv, {onLost, onRestored}) and re-create
     its GL programs/buffers inside onRestored — that re-init cannot live
     here. Idempotent per canvas; returns detach() for viewer dispose. */
  var CONTEXT_LOST_AR = 'توقّف عرض النموذج لحظة لحماية ذاكرة الجهاز — يُستعاد تلقائيًا دون فقدان مكانك.';
  var CONTEXT_RESTORED_AR = 'عاد عرض النموذج.';
  function attachContextGuard(canvas, opts) {
    opts = opts || {};
    if (!canvas || typeof canvas.addEventListener !== 'function') return null;
    if (canvas.__apexContextGuard) return canvas.__apexContextGuard;
    var lost = false, losses = 0;
    var onLost = function (e) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      lost = true; losses++;
      if (typeof opts.onLost === 'function') opts.onLost({ losses: losses, message: CONTEXT_LOST_AR });
    };
    var onRestored = function () {
      lost = false;
      if (typeof opts.onRestored === 'function') opts.onRestored({ losses: losses, message: CONTEXT_RESTORED_AR });
    };
    canvas.addEventListener('webglcontextlost', onLost, false);
    canvas.addEventListener('webglcontextrestored', onRestored, false);
    var guard = {
      isLost: function () { return lost; },
      losses: function () { return losses; },
      detach: function () {
        if (typeof canvas.removeEventListener === 'function') {
          canvas.removeEventListener('webglcontextlost', onLost, false);
          canvas.removeEventListener('webglcontextrestored', onRestored, false);
        }
        if (canvas.__apexContextGuard === guard) delete canvas.__apexContextGuard;
      }
    };
    canvas.__apexContextGuard = guard;
    return guard;
  }

  /* ---- adaptive DPR governor: hysteresis, thermal lock, bone clarity ----
     Feed measured frame ms; never call during drag/anim (resize pop). */
  function createGovernor(profile) {
    var cap = profile.dprCap, floor = profile.dprFloor, scale = profile.dprStart;
    var ema = 16, slow = 0, fast = 0, cooldown = 0, downgrades = 0, thermalLock = false;
    return {
      sample: function (frameMs, opts) {
        opts = opts || {};
        if (!fin(frameMs) || frameMs < 0) return { dprScale: scale, changed: false, ema: ema };
        ema = ema * 0.85 + Math.min(frameMs, 100) * 0.15;
        if (opts.interacting || cooldown > 0) { if (cooldown > 0) cooldown--; slow = fast = 0;
          return { dprScale: scale, changed: false, ema: ema }; }
        var effFloor = opts.boneMax && ema <= 42 ? Math.min(1.75, cap) : floor;
        if (ema > profile.frameBudgetMs && scale > effFloor) {
          if (++slow >= 12) { scale = Math.max(effFloor, +(scale - 0.25).toFixed(2));
            slow = 0; cooldown = 45; downgrades++;
            if (downgrades >= 3) { thermalLock = true; cap = Math.min(cap, scale + 0.25); }
            return { dprScale: scale, changed: true, ema: ema, reason: 'slow-frames' }; }
        } else if (ema < profile.frameBudgetMs * 0.55 && scale < cap && !opts.batterySaver) {
          if (++fast >= 60) { scale = Math.min(cap, +(scale + 0.25).toFixed(2));
            fast = 0; cooldown = 45;
            return { dprScale: scale, changed: true, ema: ema, reason: 'headroom' }; }
        } else { slow = 0; fast = 0; }
        return { dprScale: scale, changed: false, ema: ema };
      },
      state: function () { return { dprScale: scale, cap: cap, floor: floor, ema: ema,
        downgrades: downgrades, thermalLock: thermalLock }; }
    };
  }

  /* ---- layer budget: advisory only, never hides a chosen layer ----
     Excess full-opacity layers become 'fade' (still visible, cheaper
     sorting/blend and clearer depth); current system always exempt. */
  function layerPlan(profile, curSys, requested) {
    var out = {}, full = 0, faded = [];
    Object.keys(requested || {}).forEach(function (k) {
      var want = requested[k];
      if (want !== 'show') { out[k] = want === 'fade' ? 'fade' : 'hide'; return; }
      if (k === curSys || full < profile.maxFullLayers) { out[k] = 'show'; if (k !== curSys) full++; }
      else { out[k] = 'fade'; faded.push(k); }
    });
    return { plan: out, fadedForBudget: faded,
      note: faded.length ? 'طبقات إضافية معتّمة لحماية السلاسة — ظاهرة ويمكن رفعها يدويًا.' : null };
  }

  /* ---- calm-colour audit (no neon in app UI; bone stays ivory) ---- */
  function hexRgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; }); }
  function saturation(rgb) { var mx = Math.max.apply(null, rgb), mn = Math.min.apply(null, rgb);
    var l = (mx + mn) / 2, d = mx - mn;
    return d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); }
  function isCalm(hex) { var rgb = hexRgb(hex), l = (Math.max.apply(null, rgb) + Math.min.apply(null, rgb)) / 2;
    /* neon = high saturation at mid lightness; pale tissue tints (nerve
       yellow #e6d28a, sat 0.65 at l 0.72) read calm, so cap relaxes as
       lightness rises and tightens near black/white extremes.
       Fariss rule «بلا رمادي/داكن»: near-grey (sat < 0.10 — plain #808080
       used to PASS this audit) and dark (l < 0.30) are never calm tissue. */
    var cap = 0.62 + Math.max(0, l - 0.65) * 0.5, s = saturation(rgb);
    return s >= 0.10 && s <= cap && l >= 0.30 && l <= 0.92; }
  function auditPalette(pal) { var bad = [];
    Object.keys(pal || {}).forEach(function (k) { if (!isCalm(pal[k])) bad.push(k); });
    return { calm: bad.length === 0, offenders: bad }; }
  /* Educational palette audit: distinct hues are allowed to be a little
     more saturated than 'calm' (edu artery #d64541 sat 0.65 teaches
     artery-vs-vein), but grey, dark and true neon still fail, with the
     reason named per tissue so a palette edit cannot silently regress. */
  function colorReport(hex) {
    var rgb = hexRgb(hex), l = (Math.max.apply(null, rgb) + Math.min.apply(null, rgb)) / 2;
    var s = saturation(rgb), reasons = [];
    if (s < 0.10) reasons.push('grey');
    if (l < 0.30) reasons.push('dark');
    if (l > 0.92) reasons.push('washed-out');
    if (s > 0.72 && l >= 0.30 && l <= 0.75) reasons.push('neon');
    return { hex: hex, lightness: +l.toFixed(3), saturation: +s.toFixed(3),
      ok: reasons.length === 0, reasons: reasons };
  }
  function auditTissuePalette(pal) { var bad = {}, reports = {};
    Object.keys(pal || {}).forEach(function (k) { var r = colorReport(pal[k]);
      reports[k] = r; if (!r.ok) bad[k] = r.reasons; });
    return { ok: Object.keys(bad).length === 0, offenders: bad, reports: reports }; }

  /* ---- saved-view quality stamp (non-destructive, sanitized) ---- */
  function sanitizeQuality(q) {
    if (!q || typeof q !== 'object') return null;
    var mode = ['auto', 'low', 'med', 'high'].indexOf(q.mode) >= 0 ? q.mode : 'auto';
    return { mode: mode, dprCap: fin(q.dprCap) ? clamp(q.dprCap, 0.85, PIXEL_RATIO.high) : null };
  }
  function withQuality(view, profile) {
    var out = Object.assign({}, view);
    out.quality = { mode: profile.mode, dprCap: profile.dprCap };
    return out;
  }

  var INTEGRATION = [
    'DONE: index.html:1564 loads apex-anatomy-quality.js?v=10 before apex-vt.js; scripts/gen-precache.mjs OPTIONAL includes it; apex-vt.js:25 already uses resolveProfile(auto) for the first-run quality key.',
    'apex-vt.js:23 QUALITY/QKEY: PIXEL_RATIO/LABEL_CAP here mirror that table (test-enforced); qBtn (~:856) cycles low→med→high and stores the key — add auto via resolveProfile(mode) so weak phones start low without a tap.',
    'DONE: apex-vt.js getContext uses ApexAnatomyQuality.contextAttrs(resolveProfile(quality)) — antialias off + low-power on low tier.',
    'DONE: apex-vt.js attachContextGuard(cv) wired; onRestored re-creates GL programs + batches + pick target, detach in dispose.',
    'apex-vt.js:~749 LOD upgrade: gate on QP.lodUpgrade and QP.lodUpgradeDelayMs instead of saveData-only check (weak phones stop paying the LOD0 parse/memory spike).',
    'apex-vt.js adaptive DPR (~:2747): replace hand-rolled EMA/step logic with createGovernor(QP).sample(ft,{interacting:dragging||anim,boneMax}) and assign dprScale when changed (adds the 0.85 emergency floor + thermal lock).',
    'DONE: apex-vt.js FS bone rim mixes toward warm ivory vec3(0.96,0.92,0.85), no dark blue-grey term. Per-tissue spec via lightingFor() remains optional.',
    'apex-anatomy-studio.js layers drawer: before applyLayer loop, run layerPlan(QP, A.curSys, requested) and show plan.note; saved views: store withQuality(view, QP), restore via sanitizeQuality.'
  ];

  var api = { SOURCE_LIMITS: SOURCE_LIMITS, INTEGRATION: INTEGRATION,
    detectDevice: detectDevice, resolveProfile: resolveProfile,
    contextAttrs: contextAttrs, createGovernor: createGovernor,
    lightingFor: lightingFor, lightingGLSL: lightingGLSL,
    TISSUE_ROUGHNESS: TISSUE_ROUGHNESS, PROFILES: PROFILES,
    PIXEL_RATIO: PIXEL_RATIO, LABEL_CAP: LABEL_CAP,
    backingPixels: backingPixels, fragmentSaving: fragmentSaving,
    attachContextGuard: attachContextGuard,
    CONTEXT_LOST_AR: CONTEXT_LOST_AR, CONTEXT_RESTORED_AR: CONTEXT_RESTORED_AR,
    layerPlan: layerPlan, isCalm: isCalm, saturation: saturation,
    auditPalette: auditPalette, colorReport: colorReport,
    auditTissuePalette: auditTissuePalette, sanitizeQuality: sanitizeQuality,
    withQuality: withQuality };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ApexAnatomyQuality = api;
})(typeof window !== 'undefined' ? window : globalThis);
