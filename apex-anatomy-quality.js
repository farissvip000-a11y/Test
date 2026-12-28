/* APEX Anatomy Quality v10 — adaptive quality for the BodyParts3D viewer.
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
    'BodyParts3D: ~2,400 named structures; lymphatic and skin packs carry only 3 structures each in this build — no layer setting can invent the missing anatomy.',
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

  /* ---- calm realistic lighting (replaces blue fresnel + uniform gloss) ----
     Current FS (apex-vt.js:528): fresnel vec3(0.55,0.68,0.95)*0.16 tints
     ivory bone blue at silhouettes; spec 0.28/power 42 identical for bone,
     muscle and cartilage; gamma 0.92 washes pale tissue. Preset below:
     warm-neutral rim, tissue roughness, gentler gamma, exposure < 1. */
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

  /* ---- profiles: map onto existing QUALITY keys low/med/high ---- */
  var PROFILES = {
    low:  { qualityKey: 'low',  dprCap: 1.25, dprFloor: 0.85, labelCap: 8,
      antialias: false, lod: 'lod1-only', lodUpgradeDelayMs: 0,
      maxFullLayers: 3, targetFps: 30, frameBudgetMs: 26, ghostPass: true },
    med:  { qualityKey: 'med',  dprCap: 1.75, dprFloor: 1, labelCap: 14,
      antialias: true, lod: 'lod1-then-full-idle', lodUpgradeDelayMs: 2500,
      maxFullLayers: 6, targetFps: 60, frameBudgetMs: 20, ghostPass: true },
    high: { qualityKey: 'high', dprCap: 2.5, dprFloor: 1.25, labelCap: 18,
      antialias: true, lod: 'lod1-then-full-idle', lodUpgradeDelayMs: 900,
      maxFullLayers: 13, targetFps: 60, frameBudgetMs: 17, ghostPass: true }
  };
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
    /* preserveDrawingBuffer stays true: snapshot/pick paths rely on it. */
    return { antialias: !!profile.antialias, preserveDrawingBuffer: true,
      powerPreference: profile.tier === 'weak' ? 'low-power' : 'default',
      alpha: true, depth: true, stencil: false };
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
       lightness rises and tightens near black/white extremes. */
    var cap = 0.62 + Math.max(0, l - 0.65) * 0.5;
    return saturation(rgb) <= cap && l >= 0.18 && l <= 0.92; }
  function auditPalette(pal) { var bad = [];
    Object.keys(pal || {}).forEach(function (k) { if (!isCalm(pal[k])) bad.push(k); });
    return { calm: bad.length === 0, offenders: bad }; }

  /* ---- saved-view quality stamp (non-destructive, sanitized) ---- */
  function sanitizeQuality(q) {
    if (!q || typeof q !== 'object') return null;
    var mode = ['auto', 'low', 'med', 'high'].indexOf(q.mode) >= 0 ? q.mode : 'auto';
    return { mode: mode, dprCap: fin(q.dprCap) ? clamp(q.dprCap, 0.85, 2.5) : null };
  }
  function withQuality(view, profile) {
    var out = Object.assign({}, view);
    out.quality = { mode: profile.mode, dprCap: profile.dprCap };
    return out;
  }

  var INTEGRATION = [
    'index.html: load apex-anatomy-quality.js BEFORE apex-vt.js (line ~1564) and add it to scripts/gen-precache.mjs CRITICAL next to apex-anatomy-studio.js.',
    'apex-vt.js:23-26 QUALITY/QKEY: const QP = ApexAnatomyQuality.resolveProfile(savedMode); QUALITY values from QP (dprCap/labelCap); qBtn (line 818) cycles auto→low→med→high and stores mode, not just key.',
    'apex-vt.js:1944 getContext: use ApexAnatomyQuality.contextAttrs(QP) (antialias off + low-power only on weak tier).',
    'apex-vt.js:702-722 LOD upgrade: gate on QP.lodUpgrade and QP.lodUpgradeDelayMs instead of saveData-only check (weak phones stop paying the LOD0 parse/memory spike).',
    'apex-vt.js:2181 + loop 2704-2710: replace hand-rolled EMA/step logic with createGovernor(QP).sample(ft,{interacting:dragging||anim,boneMax}) and assign dprScale when changed.',
    'apex-vt.js:528 FS: splice lightingGLSL() in and set uLit/uSpec/uFresCol from lightingFor(tissue, QP.tier) per frame (one uniform upload; tissue from selected/layer category).',
    'apex-anatomy-studio.js layers drawer (~401-476): before applyLayer loop, run layerPlan(QP, A.curSys, requested) and show plan.note in layStatus; saved views (~536-549): store withQuality(view, QP), restore via sanitizeQuality.'
  ];

  var api = { SOURCE_LIMITS: SOURCE_LIMITS, INTEGRATION: INTEGRATION,
    detectDevice: detectDevice, resolveProfile: resolveProfile,
    contextAttrs: contextAttrs, createGovernor: createGovernor,
    lightingFor: lightingFor, lightingGLSL: lightingGLSL,
    TISSUE_ROUGHNESS: TISSUE_ROUGHNESS, PROFILES: PROFILES,
    layerPlan: layerPlan, isCalm: isCalm, saturation: saturation,
    auditPalette: auditPalette, sanitizeQuality: sanitizeQuality,
    withQuality: withQuality };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ApexAnatomyQuality = api;
})(typeof window !== 'undefined' ? window : globalThis);
